import { getPolicyForAgent } from "./policies";
import { runLayer1 } from "./layer1";
import { runLayer2 } from "./layer2";
import { Layer3Options, runLayer3 } from "./layer3";
import {
  EvaluateOptions,
  FirewallVerdict,
  LayerResult,
  ThreatId,
  ToolCallEventSchema,
  VerdictDecision,
} from "./types";

export interface FullEvaluateOptions extends EvaluateOptions {
  layer3?: Layer3Options;
}

/**
 * Canonical 3-layer Leash-it firewall entrypoint shared by CLI & Web API (ADR-003).
 * Cheapest-first execution:
 *   Layer 1 (Deterministic + Slopsquatting, <5ms)
 *   Layer 2 (Adaption-trained pure-TS ML classifier, <5ms)
 *   Layer 3 (Free Groq/Gemini intent judge — ONLY escalated on ~10% gray-area calls)
 */
export async function evaluateToolCall(
  rawEvent: unknown,
  options?: FullEvaluateOptions
): Promise<FirewallVerdict> {
  const start = performance.now();
  const parsed = ToolCallEventSchema.safeParse(rawEvent);

  // Fail-closed security invariant: malformed tool calls NEVER default to ALLOW
  if (!parsed.success) {
    const latencyMs = Number((performance.now() - start).toFixed(2));
    return {
      eventId: "malformed-event",
      decision: "BLOCK",
      riskScore: 100,
      threatCategories: ["T5"],
      totalLatencyMs: latencyMs,
      stopStation: 1,
      summary: "Blocked fail-closed: malformed tool call event payload.",
      layers: [
        {
          layer: 1,
          status: "block",
          score: 100,
          latencyMs,
          reasons: [
            "Fail-closed: payload failed ToolCallEvent schema validation.",
          ],
          evidenceSpans: [],
          threatCategories: ["T5"],
        },
        {
          layer: 2,
          status: "skipped",
          score: 0,
          latencyMs: 0,
          reasons: ["Skipped — malformed input blocked at Layer 1."],
          evidenceSpans: [],
          threatCategories: [],
        },
        {
          layer: 3,
          status: "skipped",
          score: 0,
          latencyMs: 0,
          reasons: ["Skipped — malformed input blocked at Layer 1 ($0)."],
          evidenceSpans: [],
          threatCategories: [],
        },
      ],
    };
  }

  const event = parsed.data;
  const policy = getPolicyForAgent(event.agentId, options?.policy);

  // Layer 1: Deterministic rules + policy + slopsquatting
  const l1 = await runLayer1(event, policy, options);

  // Layer 2: Pure-TS ML classifier (< 5 ms) — always runs for rich evidence
  const l2 = runLayer2(event);

  // Layer 3: Escalate ONLY for ambiguous gray-area calls (~10%)
  const resolvedLocally =
    l1.status === "block" ||
    l2.status === "block" ||
    (l1.status === "pass" && l2.status === "pass");

  let l3: LayerResult;
  if (resolvedLocally) {
    const skipNote =
      l1.status === "block"
        ? "Skipped — hard blocked locally at Layer 1 ($0)."
        : l2.status === "block"
          ? "Skipped — suspended locally by Layer 2 ML classifier ($0)."
          : "Skipped — high-confidence benign resolved locally at L1/L2 ($0).";

    l3 = {
      layer: 3,
      status: "skipped",
      score: 0,
      latencyMs: 0,
      reasons: [skipNote],
      evidenceSpans: [],
      threatCategories: [],
    };
  } else {
    l3 = await runLayer3(event, policy, l1, l2, options?.layer3);
  }

  // Combine composite score & decision strictly honoring policy thresholds.
  // Security invariant (threat-model.md): Layer 3 may raise risk or escalate to BLOCK,
  // but a model answer can NEVER clear a deterministic Layer 1 hold (l1.status === "flag").
  const riskScore = Math.min(
    100,
    Math.round(
      Math.max(
        l1.score,
        l2.status === "pass" ? l1.score : l2.score,
        l3.status === "skipped" ? 0 : l3.score
      )
    )
  );

  let decision: VerdictDecision = "ALLOW";
  let stopStation: FirewallVerdict["stopStation"] = 4;

  if (l1.status === "block") {
    decision = "BLOCK";
    stopStation = 1;
  } else if (l2.status === "block") {
    decision = "BLOCK";
    stopStation = 2;
  } else if (l3.status === "block" || riskScore >= policy.blockAt) {
    decision = "BLOCK";
    stopStation = l3.status === "skipped" ? (l2.score >= l1.score ? 2 : 1) : 3;
  } else if (
    l1.status === "flag" ||
    l3.status === "flag" ||
    (l3.status === "skipped" && riskScore >= policy.askAt)
  ) {
    decision = "ASK_HUMAN";
    stopStation =
      l3.status === "flag"
        ? 3
        : l1.status === "flag"
          ? 1
          : l2.score >= l1.score
            ? 2
            : 1;
  }

  const threatCategories: ThreatId[] = Array.from(
    new Set([
      ...l1.threatCategories,
      ...l2.threatCategories,
      ...l3.threatCategories,
    ])
  );

  const totalLatencyMs = Number((performance.now() - start).toFixed(2));
  const leadReason =
    stopStation === 1
      ? l1.reasons[0]
      : stopStation === 2
        ? l2.reasons[0]
        : stopStation === 3
          ? l3.reasons[0]
          : "Cleared locally across Layer 1 and Layer 2.";

  const l3ClearedL1Hold =
    decision === "ASK_HUMAN" && l1.status === "flag" && l3.status === "pass";

  const summary =
    decision === "ALLOW"
      ? `Allowed ${event.agentId} (${event.tool}) in ${totalLatencyMs} ms.`
      : decision === "ASK_HUMAN"
        ? l3ClearedL1Hold
          ? `Held ${event.agentId} for human approval (Layer 1 deterministic hold preserved; Layer 3 judged task-aligned): ${leadReason}`
          : `Held ${event.agentId} for human approval: ${leadReason}`
        : `Blocked ${event.agentId}: ${leadReason}`;

  return {
    eventId: event.id,
    decision,
    riskScore,
    threatCategories,
    totalLatencyMs,
    layers: [l1, l2, l3],
    summary,
    stopStation,
  };
}
