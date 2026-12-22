# Documentation — Phase 2: Adaption Dataset, Layer 2 ML Classifier & Layer 3 Free LLM Judge

> **Phase:** Phase 2 (`CP-2` / PR #2)  
> **Date:** December 22, 2026 (GMT+7)  
> **Branch:** `feat/phase-2-ml-and-llm-layers`  
> **Status:** Complete & Verified (All Phase Gate Checks Passing)

---

## 1. Objective
Implement the offline **Adaption Labs** dataset & Python ML training pipeline (`ml/`), export compact pure-JSON model weights (< 300 KB) for < 5 ms serverless execution (`ADR-002`), wire the **Layer 2 Pure-TypeScript ML Classifier**, implement the **Layer 3 Free-Tier Groq / Gemini Intent Alignment Judge** with fail-closed fallback (`ADR-004`), and integrate all three layers inside `src/lib/leash-it/engine.ts`.

---

## 2. Deliverables Created

| File | Responsibility |
| :--- | :--- |
| `ml/requirements.txt` | Pinned offline Python ML dependencies (`scikit-learn`, `numpy`, `requests`), isolated inside gitignored `ml/.venv/`. |
| `ml/generate_adaption_dataset.py` | Generates a 550-record corpus (`ml/datasets/train_corpus.jsonl`, `seed=42`, `258` benign, `292` adversarial, `178` families) spanning 6 languages (`en`, `es`, `fr`, `id`, `ru`, `zh`), combining `356` local templates with `194` hand-audited live Adaption Labs records (`--use-adaption` / `--dataset-id <id>` / `--local-adaption-json`). |
| `ml/train_classifier.py` | Trains a deterministic (`seed=42`) dual-granularity TF-IDF (Unicode word 1–2 grams + character 3–4 grams) + Logistic Regression model, evaluates via `StratifiedGroupKFold` grouped by template family to prevent template leakage, and exports pruned JSON weights to `src/lib/leash-it/layer2/model-weights.json`. |
| `src/lib/leash-it/layer2/model-weights.json` | Exported production classifier artifact: **1,555 weighted features in `42.6 KB`** (zero native binaries), carrying `datasetMode: "adaption_sdk_invented"` and `adaptionApiRecords: 194` provenance metadata. |
| `src/lib/leash-it/layer2/types.ts`, `classifier.ts`, `index.ts` | Pure-TypeScript TF-IDF + Logistic Regression runtime mirroring `ml/train_classifier.py` verbatim, returning calibrated probability `p ∈ [0, 1]` and top contributing evidence tokens in < 5 ms on CPU. Dynamically labels verdicts `"Adaption-trained ML classifier"` only when `adaptionApiRecords > 0` (otherwise `"Layer 2 ML classifier"`). |
| `src/lib/leash-it/layer3/index.ts` | Server-side free-tier Intent Alignment Judge auto-detecting `GROQ_API_KEY` (`llama-3.3-70b-versatile`) → `GEMINI_API_KEY` (`gemini-2.5-flash`) → deterministic fail-closed fallback (`p >= 0.35` or L1 flag), with `5000ms` timeout and strict Zod JSON validation. |
| `src/lib/leash-it/engine.ts` | Full 3-layer cheapest-first orchestration: resolves ~90% of traffic locally at L1/L2 (`\$0`, `stopStation` `1`, `2`, or `4`), escalating only gray-area intent drift to Layer 3 (`stopStation = 3`), while enforcing the deterministic hold invariant (a Layer 3 `ALLOW` can never clear a Layer 1 hold). |
| `tests/engine-3layer.test.ts` | End-to-end tests covering benign local clearance (< 15 ms, L3 skipped), 5 multilingual indirect prompt injections (`ZH`, `ES`, `FR`, `ID`, `RU`), mocked Groq & Gemini gray-area escalation, fail-closed `ASK_HUMAN` recovery on HTTP `429`/timeout, and a regression test proving a fooled Layer 3 `ALLOW` cannot clear a Layer 1 `.env` hold. |

---

## 3. Real Training & Verification Results (`CP-2` + Live Adaption Labs Ingestion)

- **Dataset (`ml/datasets/dataset_manifest.json`):** `550` total records (`258` benign, `292` adversarial, `178` unique families, `mode: "adaption_sdk_invented"`), including **`194` hand-audited live Adaption Labs records** (dataset ID `45b50961-a740-4707-8f32-a7b9a9c2f1b8`, filtered from `330` raw invented/translated rows across `en, es, fr, id, ru, zh` after removing multi-record meta-prompts and validating localized verdict headers).
- **Layer 2 Model Performance (`ml/results/layer2-training-metrics.json`, template-family grouped):**
  - Grouped Holdout (`StratifiedGroupKFold`, `valSize: 110`): Precision **`0.9808`** | Recall **`0.8793`** | F1 **`0.9273`**
  - 5-Fold Grouped CV F1: **`0.9588 ± 0.0225`**
  - Model footprint: **`42.6 KB`** (`1,555` weighted features)
- **`npm run typecheck`:** Passed with **0 errors**.
- **`npm test`:** **2 test files, 14/14 tests passed** (including Prelint PR #2 regression test proving Layer 3 `ALLOW` never clears Layer 1 secret holds).
- **`npm run build`:** Compiled cleanly in `2.6 s`.

---

## 4. Adaption Labs Live Credit Note
Raw Adaption Labs output is committed at `ml/datasets/adaption_invented_raw.json` (dataset ID `45b50961-a740-4707-8f32-a7b9a9c2f1b8`) for full judge reproducibility. To refresh with any additional Adaption dataset job:
```bash
set -a && source .env.local && set +a && ml/.venv/bin/python ml/generate_adaption_dataset.py --dataset-id <completed-id> && ml/.venv/bin/python ml/train_classifier.py
```
Because `adaptionApiRecords === 194 > 0`, `model-weights.json` legitimately enables `"Adaption-trained ML classifier"` attribution in Layer 2 verdicts.

---

## 5. Next Phase
Proceeding to **Phase 3 (`feat/phase-3-cli-hook` — PR #3)**: Real local CLI pre-tool hook (`cli/leash-it.ts`) supporting Claude Code / Gemini CLI `PreToolUse` JSON stdin, local `~/.leash-it/audit.jsonl` logging, and end-to-end subprocess verification tests.
