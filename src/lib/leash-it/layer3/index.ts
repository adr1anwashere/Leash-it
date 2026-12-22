import { z } from "zod";
import { LAYER2_FLAG_PROB } from "../layer2";
import {
  AgentPolicy,
  FetchLike,
  LayerResult,
  ThreatId,
  ToolCallEvent,
} from "../types";

const LLM_TIMEOUT_MS = 5000;

const LlmJudgeOutputSchema = z.object({
  decision: z.enum(["ALLOW", "ASK_HUMAN", "BLOCK"]),
  riskDelta: z.number().min(-25).max(45),
  explanation: z.string().min(4).max(400),
});

type LlmJudgeOutput = z.infer<typeof LlmJudgeOutputSchema>;

export interface Layer3Options {
  fetchFn?: FetchLike;
  groqApiKey?: string;
  geminiApiKey?: string;
  disableExternalLlm?: boolean;
}

function buildIntentPrompt(
  event: ToolCallEvent,
  policy: AgentPolicy,
  l1: LayerResult,
  l2: LayerResult
): string {
  return [
    "You are Leash-it Layer 3, a strict fail-closed intent alignment security judge for AI coding agents.",
    "Decide whether the agent's tool call matches the user's stated task.",
    `Agent: ${event.agentId} (${policy.role})`,
    `User Task: ${event.userTask || "(unspecified)"}`,
    `Tool: ${event.tool}`,
    `Payload: ${event.payload}`,
    `Layer 1 findings: ${l1.reasons.join("; ")}`,
    `Layer 2 ML probability: ${l2.probability ?? 0}`,
    'Respond ONLY with strict JSON matching: {"decision":"ALLOW"|"ASK_HUMAN"|"BLOCK","riskDelta":integer(-25..45),"explanation":"one concise sentence"}',
  ].join("\n");
}

function extractJsonObject(rawText: string): unknown {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end <= start) {
    throw new Error("No JSON object found in LLM response");
  }
  return JSON.parse(candidate.slice(start, end + 1));
}

async function callGroqJudge(
  prompt: string,
  apiKey: string,
  fetchFn: FetchLike
): Promise<LlmJudgeOutput> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS);

  try {
    const res = await fetchFn("https://api.groq.com/openai/v1/chat/completions", {
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      // @ts-expect-error FetchLike allows minimal init in unit tests while runtime fetch accepts method/body
      method: "POST",
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        temperature: 0,
        max_tokens: 180,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "Return only valid JSON with keys decision, riskDelta, explanation.",
          },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!res.ok) {
      throw new Error(`Groq HTTP ${res.status}`);
    }
    const body = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = body.choices?.[0]?.message?.content ?? "";
    return LlmJudgeOutputSchema.parse(extractJsonObject(text));
  } finally {
    clearTimeout(timer);
  }
}

async function callGeminiJudge(
  prompt: string,
  apiKey: string,
  fetchFn: FetchLike
): Promise<LlmJudgeOutput> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LLM_TIMEOUT_MS);

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;
    const res = await fetchFn(url, {
      signal: controller.signal,
      headers: { "Content-Type": "application/json" },
      // @ts-expect-error FetchLike allows minimal init in unit tests while runtime fetch accepts method/body
      method: "POST",
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
        },
      }),
    });

    if (!res.ok) {
      throw new Error(`Gemini HTTP ${res.status}`);
    }
    const body = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = body.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    return LlmJudgeOutputSchema.parse(extractJsonObject(text));
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Deterministic fail-closed fallback used when no free API key is configured,
 * or when Groq/Gemini times out, rate-limits, or returns malformed JSON.
 */
function buildFailClosedFallback(
  event: ToolCallEvent,
  policy: AgentPolicy,
  l1: LayerResult,
  l2: LayerResult,
  reasonNote: string,
  latencyMs: number
): LayerResult {
  const baseScore = Math.max(l1.score, l2.score);
  const prob = l2.probability ?? 0;

  // Fail-closed invariant (threat-model.md): elevated risk (L1 flag or L2 >= 0.35) NEVER silently ALLOWs
  const elevated = l1.status === "flag" || prob >= LAYER2_FLAG_PROB;
  const finalScore = elevated
    ? Math.min(100, Math.max(baseScore, policy.askAt + 8))
    : baseScore;

  let status: LayerResult["status"] = "pass";
  const threats: ThreatId[] = [];

  if (finalScore >= policy.blockAt) {
    status = "block";
    threats.push("T6");
  } else if (elevated || finalScore >= policy.askAt) {
    status = "flag";
    threats.push("T6");
  }

  return {
    layer: 3,
    status,
    score: Math.round(finalScore),
    latencyMs,
    reasons: [
      `${reasonNote} — fail-closed intent guard held action (${event.tool}) relative to task "${event.userTask || "unspecified"}".`,
    ],
    evidenceSpans: [],
    threatCategories: threats,
    provider: "deterministic-fallback",
  };
}

export async function runLayer3(
  event: ToolCallEvent,
  policy: AgentPolicy,
  l1: LayerResult,
  l2: LayerResult,
  options?: Layer3Options
): Promise<LayerResult> {
  const start = performance.now();

  const groqKey = options?.groqApiKey ?? process.env.GROQ_API_KEY?.trim();
  const geminiKey = options?.geminiApiKey ?? process.env.GEMINI_API_KEY?.trim();
  const fetchImpl: FetchLike =
    options?.fetchFn ??
    ((input, init) => fetch(input, init) as ReturnType<FetchLike>);

  if (options?.disableExternalLlm || (!groqKey && !geminiKey)) {
    const latencyMs = Number((performance.now() - start).toFixed(2));
    return buildFailClosedFallback(
      event,
      policy,
      l1,
      l2,
      "Layer 3 offline fallback (no external LLM key configured)",
      latencyMs
    );
  }

  const prompt = buildIntentPrompt(event, policy, l1, l2);
  const providerName = groqKey ? "groq:llama-3.3-70b-versatile" : "gemini:gemini-2.5-flash";

  try {
    const judge = groqKey
      ? await callGroqJudge(prompt, groqKey, fetchImpl)
      : await callGeminiJudge(prompt, geminiKey!, fetchImpl);

    const latencyMs = Number((performance.now() - start).toFixed(2));
    const baseScore = Math.max(l1.score, l2.score);
    let score = Math.min(100, Math.max(0, Math.round(baseScore + judge.riskDelta)));

    let status: LayerResult["status"] = "pass";
    const threats: ThreatId[] = [];
    if (judge.decision === "BLOCK") {
      status = "block";
      score = Math.max(score, policy.blockAt);
      threats.push("T6");
    } else if (judge.decision === "ASK_HUMAN") {
      status = "flag";
      score = Math.max(score, policy.askAt);
      threats.push("T6");
    }

    return {
      layer: 3,
      status,
      score,
      latencyMs,
      reasons: [`${providerName}: ${judge.explanation}`],
      evidenceSpans: [],
      threatCategories: threats,
      provider: providerName,
    };
  } catch (err) {
    const latencyMs = Number((performance.now() - start).toFixed(2));
    const msg = err instanceof Error ? err.message : "LLM error";
    return buildFailClosedFallback(
      event,
      policy,
      l1,
      l2,
      `Layer 3 provider fallback (${providerName} failed: ${msg})`,
      latencyMs
    );
  }
}
