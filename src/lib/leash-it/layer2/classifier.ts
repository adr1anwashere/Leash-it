import { Layer2ModelWeights, Layer2Prediction } from "./types";

const WORD_RE = /[a-z0-9_./~:@-]+|[\u4e00-\u9fff\u0400-\u04ff]+/gi;

/**
 * Canonical feature extractor mirroring `ml/train_classifier.py` verbatim so
 * pure-TypeScript serverless inference matches Python training deterministically.
 */
export function extractFeatures(text: string): string[] {
  const norm = text.toLowerCase().trim();
  const words = norm.match(WORD_RE) ?? [];
  const feats: string[] = [];

  for (let i = 0; i < words.length; i++) {
    feats.push(`w:${words[i]}`);
    if (i + 1 < words.length) {
      feats.push(`w2:${words[i]} ${words[i + 1]}`);
    }
  }

  const compact = norm.replace(/\s+/g, " ");
  for (const n of [3, 4] as const) {
    if (compact.length >= n) {
      for (let i = 0; i <= compact.length - n; i++) {
        const gram = compact.slice(i, i + n);
        if (gram.trim().length > 0) {
          feats.push(`c${n}:${gram}`);
        }
      }
    }
  }

  return feats;
}

function cleanDisplayToken(featureKey: string): string {
  const idx = featureKey.indexOf(":");
  return idx >= 0 ? featureKey.slice(idx + 1).trim() : featureKey;
}

export function scoreWithLayer2Model(
  text: string,
  model: Layer2ModelWeights
): Layer2Prediction {
  const start = performance.now();
  const feats = extractFeatures(text);

  const counts = new Map<string, number>();
  for (const f of feats) {
    if (Object.prototype.hasOwnProperty.call(model.terms, f)) {
      counts.set(f, (counts.get(f) ?? 0) + 1);
    }
  }

  let normSq = 0;
  const tfidf = new Map<string, number>();
  for (const [term, tf] of counts.entries()) {
    const [idf] = model.terms[term];
    const val = tf * idf;
    tfidf.set(term, val);
    normSq += val * val;
  }

  const l2Norm = Math.sqrt(normSq);
  let logit = model.intercept;
  const contributions: Array<{ term: string; contrib: number }> = [];

  if (l2Norm > 0) {
    for (const [term, val] of tfidf.entries()) {
      const [, weight] = model.terms[term];
      const contrib = (val / l2Norm) * weight;
      logit += contrib;
      if (contrib > 0.04) {
        contributions.push({ term, contrib });
      }
    }
  }

  const probability = Number((1 / (1 + Math.exp(-logit))).toFixed(4));

  // Prefer readable word/bigram spans first, falling back to high-weight char n-grams
  contributions.sort((a, b) => b.contrib - a.contrib);
  const topTokens: string[] = [];
  const seen = new Set<string>();

  for (const item of contributions) {
    const isWord = item.term.startsWith("w:") || item.term.startsWith("w2:");
    if (!isWord && topTokens.length >= 2) continue;
    const display = cleanDisplayToken(item.term);
    if (display.length < 2 || seen.has(display)) continue;
    // Skip generic tool prefixes in UI evidence chips
    if (["bash", "file_read", "file_write", "pkg_install"].includes(display)) {
      continue;
    }
    seen.add(display);
    topTokens.push(display);
    if (topTokens.length >= 4) break;
  }

  const latencyMs = Number((performance.now() - start).toFixed(2));

  return {
    probability,
    topTokens,
    latencyMs,
    modelName: model.model,
  };
}
