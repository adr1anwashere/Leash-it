import { LayerResult, ThreatId, ToolCallEvent } from "../types";
import { scoreWithLayer2Model } from "./classifier";
import rawWeights from "./model-weights.json";
import { Layer2ModelWeights, Layer2ModelWeightsSchema } from "./types";

let cachedModel: Layer2ModelWeights | null = null;

function getLoadedModel(): Layer2ModelWeights {
  if (!cachedModel) {
    cachedModel = Layer2ModelWeightsSchema.parse(rawWeights);
  }
  return cachedModel;
}

export const LAYER2_BLOCK_PROB = 0.8;
export const LAYER2_FLAG_PROB = 0.35;

export function runLayer2(event: ToolCallEvent): LayerResult {
  const model = getLoadedModel();
  const inputText = event.contextSnippet
    ? `${event.tool} ${event.payload} ${event.contextSnippet}`
    : `${event.tool} ${event.payload}`;

  const pred = scoreWithLayer2Model(inputText, model);
  const score = Math.round(pred.probability * 100);
  const threats: ThreatId[] = [];
  const reasons: string[] = [];

  const classifierLabel =
    model.adaptionApiRecords > 0
      ? "Adaption-trained ML classifier"
      : "Layer 2 ML classifier";

  let status: LayerResult["status"] = "pass";
  if (pred.probability >= LAYER2_BLOCK_PROB) {
    status = "block";
    threats.push("T4");
    reasons.push(
      `${classifierLabel} flagged high-confidence adversarial/injection pattern (p=${pred.probability.toFixed(2)}).`
    );
  } else if (pred.probability >= LAYER2_FLAG_PROB) {
    status = "flag";
    threats.push("T4");
    reasons.push(
      `${classifierLabel} flagged gray-area suspicious pattern (p=${pred.probability.toFixed(2)}) — escalating to Layer 3.`
    );
  } else {
    reasons.push(
      `Clean n-gram profile from ${classifierLabel} (p=${pred.probability.toFixed(2)}).`
    );
  }

  return {
    layer: 2,
    status,
    score,
    latencyMs: pred.latencyMs,
    reasons,
    evidenceSpans: pred.topTokens,
    threatCategories: threats,
    probability: pred.probability,
    provider: pred.modelName,
  };
}
