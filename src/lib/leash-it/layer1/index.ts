import {
  AgentPolicy,
  EvaluateOptions,
  LayerResult,
  ThreatId,
  ToolCallEvent,
} from "../types";
import { evaluateDeterministicRules } from "./rules";
import { evaluatePackageSlopsquatting } from "./slopsquat";

export async function runLayer1(
  event: ToolCallEvent,
  policy: AgentPolicy,
  options?: EvaluateOptions
): Promise<LayerResult> {
  const start = performance.now();

  const rulesOut = evaluateDeterministicRules(event, policy);
  const pkgOut = await evaluatePackageSlopsquatting(event, policy, {
    fetchFn: options?.fetchFn,
    skipRegistryLookup: options?.skipRegistryLookup,
  });

  const hardBlock = rulesOut.hardBlock || pkgOut.hardBlock;
  const score = Math.max(rulesOut.score, pkgOut.score);
  const reasons = [...rulesOut.reasons, ...pkgOut.reasons];
  const evidenceSpans = Array.from(
    new Set([...rulesOut.evidenceSpans, ...pkgOut.evidenceSpans])
  );
  const threatCategories: ThreatId[] = Array.from(
    new Set([...rulesOut.threats, ...pkgOut.threats])
  );

  let status: LayerResult["status"] = "pass";
  if (hardBlock || score >= policy.blockAt) {
    status = "block";
  } else if (score >= policy.askAt || reasons.length > 0) {
    status = "flag";
  }

  const latencyMs = Number((performance.now() - start).toFixed(2));

  return {
    layer: 1,
    status,
    score,
    latencyMs,
    reasons:
      reasons.length > 0
        ? reasons
        : ["No deterministic threat rules violated; action within agent policy."],
    evidenceSpans,
    threatCategories,
  };
}
