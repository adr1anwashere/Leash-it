import { getPolicyForAgent } from "./policies";
import { runLayer1 } from "./layer1";
import {
  EvaluateOptions,
  FirewallVerdict,
  LayerResult,
  ThreatId,
  ToolCallEventSchema,
  VerdictDecision,
} from "./types";

/**
 * Canonical Leash-it firewall evaluation entrypoint shared by CLI & Web API (ADR-003).
 * Phase 1 runs Layer 1 deterministic rules + slopsquatting and stubs L2/L3 cleanly until Phase 2.
 */
export async function evaluateToolCall(
  rawEvent: unknown,
  options?: EvaluateOptions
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

  const l1 = await runLayer1(event, policy, options);

  // Phase 2 will plug the Adaption-trained Layer 2 classifier & Layer 3 LLM judge here
  const l2: LayerResult = {
    layer: 2,
    status: "skipped",
    score: 0,
    latencyMs: 0,
    reasons: ["Layer 2 Adaption ML classifier activates in Phase 2."],
    evidenceSpans: [],
    threatCategories: [],
  };

  const l3: LayerResult = {
    layer: 3,
    status: "skipped",
    score: 0,
    latencyMs: 0,
    reasons: ["Skipped — resolved locally at Layer 1 ($0)."],
    evidenceSpans: [],
    threatCategories: [],
  };

  const riskScore = Math.round(l1.score);
  let decision: VerdictDecision = "ALLOW";
  let stopStation: FirewallVerdict["stopStation"] = 4;

  if (l1.status === "block" || riskScore >= policy.blockAt) {
    decision = "BLOCK";
    stopStation = 1;
  } else if (l1.status === "flag" || riskScore >= policy.askAt) {
    decision = "ASK_HUMAN";
    stopStation = 1;
  }

  const threatCategories: ThreatId[] = Array.from(
    new Set([...l1.threatCategories, ...l2.threatCategories, ...l3.threatCategories])
  );

  const totalLatencyMs = Number((performance.now() - start).toFixed(2));
  const summary =
    decision === "ALLOW"
      ? `Allowed ${event.agentId} (${event.tool}) in ${totalLatencyMs} ms.`
      : decision === "ASK_HUMAN"
        ? `Held ${event.agentId} for human approval: ${l1.reasons[0]}`
        : `Blocked ${event.agentId}: ${l1.reasons[0]}`;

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
