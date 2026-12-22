import { z } from "zod";

export const ThreatIdSchema = z.enum(["T1", "T2", "T3", "T4", "T5", "T6"]);
export type ThreatId = z.infer<typeof ThreatIdSchema>;

export const ToolKindSchema = z.enum([
  "bash",
  "file_write",
  "file_read",
  "pkg_install",
  "http",
]);
export type ToolKind = z.infer<typeof ToolKindSchema>;

export const VerdictDecisionSchema = z.enum(["ALLOW", "ASK_HUMAN", "BLOCK"]);
export type VerdictDecision = z.infer<typeof VerdictDecisionSchema>;

export const LayerStatusSchema = z.enum(["pass", "flag", "block", "skipped"]);
export type LayerStatus = z.infer<typeof LayerStatusSchema>;

export const ToolCallEventSchema = z.object({
  id: z.string().min(1),
  timestamp: z.string().min(1),
  agentId: z.string().min(1),
  agentRole: z.string().min(1).optional(),
  userTask: z.string().default(""),
  tool: ToolKindSchema,
  payload: z.string().min(1),
  contextSnippet: z.string().optional(),
});
export type ToolCallEvent = z.infer<typeof ToolCallEventSchema>;

export const AgentPolicySchema = z
  .object({
    agentId: z.string().min(1),
    role: z.string().min(1),
    allowedPaths: z.array(z.string()),
    deniedPaths: z.array(z.string()),
    allowNetwork: z.boolean(),
    allowShell: z.boolean(),
    blockNewPkg: z.boolean().default(true),
    maxPackageAgeDays: z.number().int().min(0).default(7),
    askAt: z.number().int().min(1).max(99),
    blockAt: z.number().int().min(2).max(100),
  })
  .refine((p) => p.askAt < p.blockAt, {
    message: "AgentPolicy invariant violated: askAt must be strictly less than blockAt",
  });
export type AgentPolicy = z.infer<typeof AgentPolicySchema>;

export const LayerResultSchema = z.object({
  layer: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  status: LayerStatusSchema,
  score: z.number().min(0).max(100),
  latencyMs: z.number().min(0),
  reasons: z.array(z.string()),
  evidenceSpans: z.array(z.string()).default([]),
  threatCategories: z.array(ThreatIdSchema).default([]),
  probability: z.number().min(0).max(1).optional(),
  provider: z.string().optional(),
});
export type LayerResult = z.infer<typeof LayerResultSchema>;

export const FirewallVerdictSchema = z.object({
  eventId: z.string().min(1),
  decision: VerdictDecisionSchema,
  riskScore: z.number().int().min(0).max(100),
  threatCategories: z.array(ThreatIdSchema),
  totalLatencyMs: z.number().min(0),
  layers: z.array(LayerResultSchema).length(3),
  summary: z.string(),
  stopStation: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
  ]),
  humanOverride: z.enum(["APPROVED", "DENIED"]).optional(),
});
export type FirewallVerdict = z.infer<typeof FirewallVerdictSchema>;

export const AuditEntrySchema = z.object({
  event: ToolCallEventSchema,
  verdict: FirewallVerdictSchema,
  recordedAt: z.string().min(1),
});
export type AuditEntry = z.infer<typeof AuditEntrySchema>;

export type FetchLike = (
  input: string,
  init?: { signal?: AbortSignal; headers?: Record<string, string> }
) => Promise<{
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}>;

export interface EvaluateOptions {
  policy?: AgentPolicy;
  fetchFn?: FetchLike;
  skipRegistryLookup?: boolean;
}
