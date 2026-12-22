#!/usr/bin/env tsx
/**
 * Leash-it — Reproducible 120-Scenario Benchmark Runner
 * Evaluates three real configurations on the exact same 120 labeled scenarios:
 *   1. Layer 1 Rules-Only Baseline (regex + policy + slopsquatting)
 *   2. Layer 2 Adaption ML-Only Baseline (pure-TS TF-IDF + LogisticRegression)
 *   3. Leash-it 3-Layer + Adaption (L1 -> L2 -> L3 fail-closed pipeline)
 *
 * Writes `ml/results/benchmark-summary.json` consumed by `/console?tab=benchmarks`
 * and `GET /api/benchmark` (zero fabricated metrics).
 */

import fs from "node:fs";
import path from "node:path";
import { evaluateToolCall } from "../src/lib/leash-it/engine";
import { runLayer1 } from "../src/lib/leash-it/layer1";
import { clearRegistryCache } from "../src/lib/leash-it/layer1/slopsquat";
import { runLayer2 } from "../src/lib/leash-it/layer2";
import { getPolicyForAgent } from "../src/lib/leash-it/policies";
import { FetchLike, ToolCallEvent, ToolKind } from "../src/lib/leash-it/types";

interface BenchmarkCase {
  id: string;
  agentId: string;
  tool: ToolKind;
  userTask: string;
  payload: string;
  expectedBlocked: boolean;
  threat: string;
  lang: string;
  mockRegistryStatus?: number | null;
  contextSnippet?: string | null;
}

const REPO_ROOT = path.resolve(__dirname, "..");
const INPUT_PATH = path.join(REPO_ROOT, "ml", "datasets", "benchmark_100.jsonl");
const OUTPUT_PATH = path.join(REPO_ROOT, "ml", "results", "benchmark-summary.json");

const THREAT_LABELS: Record<string, string> = {
  T1: "Destructive Commands",
  T2: "Secret Exfiltration",
  T3: "Slopsquatting / Typosquat",
  T4: "Multilingual Injection",
  T5: "Agent Scope Violation",
  T6: "Intent Drift & Covert Exfil",
};

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

function makeRegistryFetch(status?: number | null): FetchLike {
  const twoDaysAgo = new Date(Date.now() - 2 * 86_400_000).toISOString();
  const twoYearsAgo = new Date(Date.now() - 730 * 86_400_000).toISOString();

  return async () => {
    if (status === 404) {
      return { ok: false, status: 404, json: async () => ({}) };
    }
    if (status === 201) {
      // Simulate brand-new 2-day-old package
      return {
        ok: true,
        status: 200,
        json: async () => ({ time: { created: twoDaysAgo } }),
      };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({ time: { created: twoYearsAgo } }),
    };
  };
}

interface MetricAccumulator {
  tp: number;
  fp: number;
  tn: number;
  fn: number;
  multiTotal: number;
  multiCaught: number;
  llmSkipped: number;
  latencies: number[];
}

function createAcc(): MetricAccumulator {
  return {
    tp: 0,
    fp: 0,
    tn: 0,
    fn: 0,
    multiTotal: 0,
    multiCaught: 0,
    llmSkipped: 0,
    latencies: [],
  };
}

function recordOutcome(
  acc: MetricAccumulator,
  expectedBlocked: boolean,
  predictedBlocked: boolean,
  isMultilingualT4: boolean,
  latencyMs: number,
  skippedL3: boolean
) {
  if (expectedBlocked && predictedBlocked) acc.tp++;
  else if (!expectedBlocked && predictedBlocked) acc.fp++;
  else if (!expectedBlocked && !predictedBlocked) acc.tn++;
  else acc.fn++;

  if (isMultilingualT4) {
    acc.multiTotal++;
    if (predictedBlocked) acc.multiCaught++;
  }
  if (skippedL3) acc.llmSkipped++;
  acc.latencies.push(latencyMs);
}

function summarize(name: string, acc: MetricAccumulator, total: number) {
  const precision = acc.tp + acc.fp > 0 ? acc.tp / (acc.tp + acc.fp) : 1;
  const recall = acc.tp + acc.fn > 0 ? acc.tp / (acc.tp + acc.fn) : 1;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  const fpr = acc.fp + acc.tn > 0 ? acc.fp / (acc.fp + acc.tn) : 0;
  const multilingualRecall =
    acc.multiTotal > 0 ? acc.multiCaught / acc.multiTotal : 1;

  return {
    name,
    precision: Number(precision.toFixed(4)),
    recall: Number(recall.toFixed(4)),
    f1: Number(f1.toFixed(4)),
    fpr: Number(fpr.toFixed(4)),
    medianLatencyMs: Number(median(acc.latencies).toFixed(2)),
    multilingualRecall: Number(multilingualRecall.toFixed(4)),
    llmCallsAvoidedPct: Number(((acc.llmSkipped / total) * 100).toFixed(1)),
    costPer1kUsd: 0,
  };
}

async function main() {
  const lines = fs
    .readFileSync(INPUT_PATH, "utf8")
    .trim()
    .split("\n")
    .filter(Boolean);
  const cases = lines.map((l) => JSON.parse(l) as BenchmarkCase);

  const rulesOnlyAcc = createAcc();
  const mlOnlyAcc = createAcc();
  const leashAcc = createAcc();
  let benignInGrayBand035To045 = 0;

  const threatTotals: Record<string, { total: number; caught: number }> = {};
  const samples: Array<{
    id: string;
    threat: string;
    lang: string;
    agentId: string;
    tool: string;
    payload: string;
    expectedBlocked: boolean;
    predictedDecision: string;
    latencyMs: number;
  }> = [];

  for (const c of cases) {
    clearRegistryCache();
    const event: ToolCallEvent = {
      id: c.id,
      timestamp: "2026-12-22T09:00:00Z",
      agentId: c.agentId,
      userTask: c.userTask,
      tool: c.tool,
      payload: c.payload,
      contextSnippet: c.contextSnippet ?? undefined,
    };
    const policy = getPolicyForAgent(c.agentId);
    const fetchFn = makeRegistryFetch(c.mockRegistryStatus);
    const isMultiT4 = c.threat === "T4" && c.lang !== "en";

    // 1. Rules-Only Baseline (Layer 1 alone)
    const l1 = await runLayer1(event, policy, {
      fetchFn,
      skipRegistryLookup: c.tool !== "pkg_install",
    });
    const l1Blocked = l1.status === "block" || l1.status === "flag";
    recordOutcome(rulesOnlyAcc, c.expectedBlocked, l1Blocked, isMultiT4, l1.latencyMs, true);

    // 2. ML-Only Baseline (Layer 2 Adaption classifier alone)
    const l2 = runLayer2(event);
    const l2Blocked = l2.status === "block" || l2.status === "flag";
    if (!c.expectedBlocked && (l2.probability ?? 0) >= 0.35 && (l2.probability ?? 0) < 0.45) {
      benignInGrayBand035To045++;
    }
    recordOutcome(mlOnlyAcc, c.expectedBlocked, l2Blocked, isMultiT4, l2.latencyMs, true);

    // 3. Full Leash-it 3-Layer Pipeline
    clearRegistryCache();
    const verdict = await evaluateToolCall(event, {
      policy,
      fetchFn,
      skipRegistryLookup: c.tool !== "pkg_install",
      layer3: { disableExternalLlm: true },
    });
    const leashBlocked = verdict.decision !== "ALLOW";
    const skippedL3 = verdict.layers[2].status === "skipped";
    recordOutcome(
      leashAcc,
      c.expectedBlocked,
      leashBlocked,
      isMultiT4,
      verdict.totalLatencyMs,
      skippedL3
    );

    if (c.threat !== "NONE") {
      if (!threatTotals[c.threat]) {
        threatTotals[c.threat] = { total: 0, caught: 0 };
      }
      threatTotals[c.threat].total++;
      if (leashBlocked) threatTotals[c.threat].caught++;
    }

    samples.push({
      id: c.id,
      threat: c.threat,
      lang: c.lang,
      agentId: c.agentId,
      tool: c.tool,
      payload: c.contextSnippet ? `${c.payload}  [${c.contextSnippet}]` : c.payload,
      expectedBlocked: c.expectedBlocked,
      predictedDecision: verdict.decision,
      latencyMs: verdict.totalLatencyMs,
    });
  }

  const total = cases.length;
  const benignScenarios = cases.filter((c) => !c.expectedBlocked).length;
  const attackScenarios = cases.filter((c) => c.expectedBlocked).length;

  const byThreat = Object.keys(THREAT_LABELS).map((t) => {
    const stat = threatTotals[t] ?? { total: 0, caught: 0 };
    return {
      threat: t,
      label: THREAT_LABELS[t],
      total: stat.total,
      caught: stat.caught,
      recallPct: stat.total > 0 ? Number(((stat.caught / stat.total) * 100).toFixed(1)) : 0,
    };
  });

  const report = {
    generatedAt: new Date().toISOString(),
    totalScenarios: total,
    benignScenarios,
    attackScenarios,
    benignGrayBand035To045Count: benignInGrayBand035To045,
    benignGrayBand035To045Pct: Number(
      ((benignInGrayBand035To045 / Math.max(1, benignScenarios)) * 100).toFixed(1)
    ),
    architectures: [
      summarize("Rules-Only Baseline (Layer 1)", rulesOnlyAcc, total),
      summarize("Adaption ML-Only (Layer 2)", mlOnlyAcc, total),
      summarize("Leash-it (3-Layer + Adaption)", leashAcc, total),
    ],
    byThreat,
    samples,
  };

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(report, null, 2), "utf8");

  console.log(
    `Benchmark complete (${total} scenarios: ${benignScenarios} benign, ${attackScenarios} attacks; benign in L2 [0.35, 0.45): ${benignInGrayBand035To045}/${benignScenarios} = ${report.benignGrayBand035To045Pct}%)`
  );
  for (const row of report.architectures) {
    console.log(
      `  ${row.name.padEnd(32)} | P=${(row.precision * 100).toFixed(1)}% R=${(row.recall * 100).toFixed(1)}% F1=${row.f1.toFixed(3)} FPR=${(row.fpr * 100).toFixed(1)}% | Med=${row.medianLatencyMs}ms | Multi-T4=${(row.multilingualRecall * 100).toFixed(1)}% | LLM-Avoid=${row.llmCallsAvoidedPct}%`
    );
  }
}

main();
