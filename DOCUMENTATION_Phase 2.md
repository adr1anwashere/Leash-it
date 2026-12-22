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
| `ml/generate_adaption_dataset.py` | Generates a balanced 356-record corpus (`ml/datasets/train_corpus.jsonl`, `seed=42`) spanning 6 languages (`en`, `es`, `fr`, `id`, `ru`, `zh`), plus `--use-adaption` live enrichment via `ADAPTION_API_KEY` for Adaption Labs hackathon credits. |
| `ml/train_classifier.py` | Trains a deterministic (`seed=42`) dual-granularity TF-IDF (Unicode word 1–2 grams + character 3–4 grams) + Logistic Regression model, logs 80/20 holdout and 5-fold CV metrics, and exports pruned JSON weights to `src/lib/leash-it/layer2/model-weights.json`. |
| `src/lib/leash-it/layer2/model-weights.json` | Exported production classifier artifact: **1,589 weighted features in `44.9 KB`** (zero native binaries). |
| `src/lib/leash-it/layer2/types.ts`, `classifier.ts`, `index.ts` | Pure-TypeScript TF-IDF + Logistic Regression runtime mirroring `ml/train_classifier.py` verbatim, returning calibrated probability `p ∈ [0, 1]` and top contributing evidence tokens in < 5 ms on CPU. |
| `src/lib/leash-it/layer3/index.ts` | Server-side free-tier Intent Alignment Judge auto-detecting `GROQ_API_KEY` (`llama-3.3-70b-versatile`) → `GEMINI_API_KEY` (`gemini-2.5-flash`) → deterministic fail-closed fallback, with `5000ms` timeout and strict Zod JSON validation. |
| `src/lib/leash-it/engine.ts` | Full 3-layer cheapest-first orchestration: resolves ~90% of traffic locally at L1/L2 (`\$0`, `stopStation` `1`, `2`, or `4`), escalating only gray-area intent drift to Layer 3 (`stopStation = 3`). |
| `tests/engine-3layer.test.ts` | End-to-end tests covering benign local clearance (< 15 ms, L3 skipped), 5 multilingual indirect prompt injections (`ZH`, `ES`, `FR`, `ID`, `RU`), mocked Groq & Gemini gray-area escalation, and fail-closed `ASK_HUMAN` recovery on HTTP `429`/timeout. |

---

## 3. Real Training & Verification Results (`CP-2`)

- **Dataset (`ml/datasets/dataset_manifest.json`):** `356` records (`176` benign, `180` adversarial) across `en, es, fr, id, ru, zh`.
- **Layer 2 Model Performance (`ml/results/layer2-training-metrics.json`):**
  - Holdout Precision: **`0.9459`** | Holdout Recall: **`0.9722`** | Holdout F1: **`0.9589`**
  - 5-Fold Stratified CV F1: **`0.9715 ± 0.0159`**
  - Model footprint: **`44.9 KB`** (`1,589` weighted features)
- **`npm run typecheck`:** Passed with **0 errors**.
- **`npm test`:** **2 test files, 13/13 tests passed** in `23 ms` (all 5 multilingual attacks blocked locally in < 15 ms with Layer 3 skipped).
- **`npm run build`:** Compiled cleanly in `976 ms`.

---

## 4. Adaption Labs Live Credit Note
When your **500 Adaption credits** (`ADAPTION_API_KEY`) are added to `.env.local`, re-run:
```bash
ADAPTION_API_KEY=<your-key> ml/.venv/bin/python ml/generate_adaption_dataset.py --use-adaption && ml/.venv/bin/python ml/train_classifier.py
```
to refresh `model-weights.json` directly with live Adaption Labs API records.

---

## 5. Next Phase
Proceeding to **Phase 3 (`feat/phase-3-cli-hook` — PR #3)**: Real local CLI pre-tool hook (`cli/leash-it.ts`) supporting Claude Code / Gemini CLI `PreToolUse` JSON stdin, local `~/.leash-it/audit.jsonl` logging, and end-to-end subprocess verification tests.
