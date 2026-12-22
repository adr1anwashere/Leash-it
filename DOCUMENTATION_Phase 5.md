# Documentation — Phase 5: 120-Scenario Security Benchmark, Bug Fix & Feature Freeze

> **Phase:** Phase 5 (`CP-5` / PR #6 — **FEATURE FREEZE**)  
> **Date:** December 22, 2026 (GMT+7)  
> **Branch:** `feat/phase-5-benchmark-and-docs`  
> **Status:** Complete & Verified (All Phase Gate Checks Passing)

---

## 1. Objective
Build a reproducible **120-scenario security benchmark** (`48` benign + `72` attacks spanning `T1`–`T6` and 6 languages), run head-to-head evaluations comparing **Rules-Only Baseline (Layer 1)** vs. **Adaption ML-Only (Layer 2)** vs. **Leash-it (3-Layer + Adaption)**, expose real results via `GET /api/benchmark` and `/console?tab=benchmarks`, and publish the final `README.md`.

---

## 2. Real Bug Caught & Fixed by the Benchmark
Running our initial 120-scenario benchmark caught a genuine glob-matching bug in `src/lib/leash-it/layer1/rules.ts` (`matchesGlob()`):
- **Root cause:** `.replace(/\*\*/g, ".*")` ran immediately before `.replace(/\*/g, "[^/]*")`, turning `src/lib/**` into `src/lib/.[^/]*` and falsely flagging nested paths like `src/lib/leash-it/engine.ts` (`18.8%` FPR). Additionally, splitting file paths on whitespace truncated filenames with spaces (`DOCUMENTATION_Phase 5.md`).
- **Fix:** Replaced `**/` and `**` with sentinel tokens before expanding single `*`, and used full trimmed file paths for `file_read`/`file_write`.
- **Measured Impact:** Combined with our 194 hand-audited live Adaption Labs records, False Positive Rate dropped from **`20.8%` → `0.0%`**, Precision reached **`100.0%`**, and Leash-it F1 reached **`0.971`** (with `0/48 = 0.0%` benign calls landing in the Layer 2 `[0.35, 0.45)` gray band)!

---

## 3. Deliverables Created

| File | Responsibility |
| :--- | :--- |
| `ml/build_benchmark_suite.py` & `ml/datasets/benchmark_100.jsonl` | Deterministic 120-scenario holdout benchmark (`48` benign + `72` attacks across `T1`–`T6` and `en, es, fr, id, ru, zh`). |
| `scripts/run-benchmark.ts` | Executes the real TypeScript Layer 1, Layer 2, and full 3-layer engine over all 120 scenarios, writing `ml/results/benchmark-summary.json`. |
| `ml/results/benchmark-summary.json` | Committed real benchmark output directly rendered by `/console?tab=benchmarks` and `/api/benchmark`. |
| `src/app/api/benchmark/route.ts` | Serverless `GET /api/benchmark` JSON endpoint. |
| `README.md` | Publication-grade ForgeHacks README with problem statement, Mermaid architecture diagram, real 120-scenario benchmark table, sponsor highlights (Adaption, Vixentio, Prelint), and 3-step quickstart. |

---

## 4. Real Benchmark Results (`CP-5` — Live Adaption-Trained Model)

| Architecture | Precision | Recall | F1 | FPR | Median Latency | Multilingual T4 | LLM Avoided | Cost / 1k |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Rules-Only Baseline (Layer 1) | 100.0% | 66.7% | 0.800 | 0.0% | 0.01 ms | 0.0% | 100.0% | \$0.00 |
| Adaption ML-Only (Layer 2) | 100.0% | 69.4% | 0.820 | 0.0% | 0.03 ms | 69.2% | 100.0% | \$0.00 |
| **Leash-it (3-Layer + Adaption)** | **100.0%** | **94.4%** | **0.971** | **0.0%** | **0.05 ms** | **69.2%** *(offline)* | **86.7%** | **\$0.00** |

*Benign gray-band `[0.35, 0.45)` share on the 48 held-out benign scenarios: **`0/48` (`0.0%`)**.*

---

## 5. Verification Output (Phase Gate `CP-5` — Feature Freeze)
- **PR #5 Prelint UI Fixes Included:** Removed the mocked SSR 404 override in `src/app/console/page.tsx` (now evaluates real `pip install reqeusts`), kept `verdict.decision` immutable when stamping `humanOverride` in `MissionControlClient.tsx`, and clarified simulation button/policy labels (`Approve (Sim)`, `Deny (Sim)`, `Session Policy`).
- **`npm run benchmark`:** 120 scenarios evaluated cleanly -> `ml/results/benchmark-summary.json`.
- **`npm run typecheck`:** Passed with **0 errors**.
- **`npm test`:** **3 test files, 20/20 tests passed**.
- **`npm run build`:** Production build verified for `/`, `/console`, `/api/inspect`, and `/api/benchmark`.

---

## 6. Next Phase (Phase 6 — Submission & Demo Day)
Feature freeze is now in effect! Remaining Phase 6 items:
1. Post our strongest **Prelint** catch (`submission-assets/prelint-catches/pr2-disagree5-llm-clears-secret-hold.png`) on **X or LinkedIn tagging Prelint** before **Mon Dec 28, 12:00 AM GMT+7**.
2. Verify live production **Vercel** URL once PR #6 merges to `main` (and optionally add free `GROQ_API_KEY` or `GEMINI_API_KEY` in Vercel Environment Variables).
3. Record & upload the **≤ 3-minute YouTube demo video** and submit on **Devpost** by **Sun Dec 27, 8:00 PM GMT+7**.
