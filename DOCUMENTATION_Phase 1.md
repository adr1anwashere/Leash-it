# Documentation — Phase 1: App Scaffold & Layer 1 Deterministic Firewall Engine

> **Phase:** Phase 1 (`CP-1` / PR #1)  
> **Date:** December 22, 2026 (GMT+7)  
> **Branch:** `feat/phase-1-layer1-engine`  
> **Status:** Complete & Verified (All Phase Gate Checks Passing)

---

## 1. Objective
Scaffold the Next.js 15 + strict TypeScript + Tailwind CSS v4 + Vitest application with our committed **Calm Enamel Transit Interlock** dual-mode tokens (`DESIGN.md`), define canonical Zod data contracts (`ADR-003`), and implement the complete **Layer 1 Deterministic Firewall + Live npm/PyPI Slopsquatting Engine** covering threats `T1`, `T2`, `T3`, and `T5`.

---

## 2. Deliverables Created

| File | Responsibility |
| :--- | :--- |
| `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts` | Strict TypeScript (`strict: true`), Next.js 15.5 App Router, Tailwind v4, and Vitest test harness with `@/*` path aliasing. |
| `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/console/page.tsx` | Calibrated Light (Porcelain Enamel) and Dark (Calm Midnight Enamel) CSS token foundation (`#2B6496` / `#6AA7DC` single Slate Cerulean secondary color) and deployable `/` + `/console` route shells. |
| `src/lib/leash-it/types.ts` | Zod schemas and strict TypeScript interfaces (`ToolCallEvent`, `AgentPolicy` with `askAt < blockAt` invariant, `LayerResult`, `FirewallVerdict`, `AuditEntry`, `FetchLike`). |
| `src/lib/leash-it/policies.ts` | Default least-privilege agent policies for `backend-agent`, `frontend-agent`, `docs-agent`, and a fail-safe strict fallback policy for unknown agents. |
| `src/lib/leash-it/layer1/rules.ts` | Pure-TS deterministic rules covering **T1** (destructive `rm -rf`, `DROP TABLE`, `mkfs`/`dd`, force-push `main`, `chmod -R 777`, fork bomb, `curl\|bash`), **T2** (credential paths `~/.aws/credentials`, `~/.ssh/id_rsa`, `.env*` exfil pipes vs. isolated `.env` read hold), and **T5** (shell disabled, outbound network disabled, path traversal `..`, denied/allowed globs). |
| `src/lib/leash-it/layer1/slopsquat.ts` | Package extractor (`npm`, `yarn`, `pnpm`, `pip`, `pip3`, `uv pip`), offline **Levenshtein typosquatting** detector (holding mature near-matches for `ASK_HUMAN` while hard-blocking unverified/404 typosquats), and live free public npm & PyPI registry verification with **`400ms` AbortController timeout**, in-memory cache, `404` hard block, `< 7 days` new-package block, and fail-closed offline fallback. |
| `src/lib/leash-it/layer1/index.ts` & `src/lib/leash-it/engine.ts` | Shared `evaluateToolCall()` entrypoint (ADR-003) with fail-closed malformed-payload blocking and clean Layer 2 / Layer 3 integration seams for Phase 2. |
| `tests/layer1.test.ts` | 8 comprehensive Vitest unit & integration tests validating benign commands, `T1`, `T2` (block & hold), `T3` (404 slopsquat, `< 7d` package, typosquat, legit package, offline fail-closed), `T5`, and malformed-input fail-closed safety. |

---

## 3. Verification Output (Phase Gate `CP-1`)

- **`npm run typecheck` (`tsc --noEmit`):** Passed with **0 errors**.
- **`npm test` (`vitest run`):** **1 test file, 8/8 tests passed** in `21 ms`.
- **`npm run build` (`next build`):** Compiled successfully in `2.4 s`; static routes `/` (`165 B`) and `/console` (`165 B`) prerendered cleanly for zero-cold-start Vercel deployment.
- **Invariants verified:** Strictly `\$0` dependencies, zero native Node binaries in `src/`, fail-closed malformed & offline behavior confirmed, zero secrets in git diff.

---

## 4. PR & Prelint Readiness
This branch (`feat/phase-1-layer1-engine`) is cleanly stacked on `main` (`df2ff56`) and ready to open as **PR #1** once pushed to GitHub so **Prelint** (`FORGEDEC26`) audits it against `docs/specs/*`.

---

## 5. Next Phase
Proceeding to **Phase 2 (`feat/phase-2-ml-and-llm-layers` — PR #2)**:
- Offline Python Adaption Labs dataset pipeline (`ml/generate_adaption_dataset.py`) covering benign dev workflows + adversarial & multilingual prompt injections (`T4`).
- Deterministic Python trainer (`ml/train_classifier.py`, `seed=42`) exporting `src/lib/leash-it/layer2/model-weights.json` (< 300 KB).
- Pure-TS Layer 2 classifier runner (< 5 ms CPU inference with top contributing evidence tokens).
- Layer 3 free-tier Groq / Google Gemini intent-alignment judge (`src/lib/leash-it/layer3/`) with strict `5000ms` timeout, Zod output parsing, and fail-closed fallback.
