# Leash-it — Architecture Decision Records (ADRs)

> **Status:** Active Source of Truth (Audited by Prelint on every PR)

---

## ADR-001: Single-Repo TypeScript Core + Offline Python ML Pipeline
- **Decision:** Implement the runtime firewall (`src/lib/leash-it/`), hosted Next.js Mission Control (`src/app/`), and local CLI hook (`cli/`) in a single strict TypeScript codebase deployed free on Vercel Hobby. Keep Adaption dataset generation, scikit-learn model training, and the 100-scenario benchmark runner isolated in `ml/` (Python 3.11+).
- **Rationale:** Guarantees zero cold starts, single-deployment simplicity for a solo 2–4 hr/day schedule, and strict `\$0` hosting with no separate Python server to maintain.
- **Boundary Rule:** Next.js API routes (`src/app/api/**`) and `src/lib/leash-it/**` MUST NEVER spawn Python subprocesses or import native Node addons (`better-sqlite3`, `onnxruntime-node`).

## ADR-002: Pure-TypeScript JSON Model Weights for Layer 2
- **Decision:** Train a `TF-IDF (word + char_wb n-grams) + LogisticRegression` classifier in Python (`ml/train_classifier.py`, `random_state=42`) on the Adaption Labs dataset and export compact JSON weights (< 300 KB) to `src/lib/leash-it/layer2/model-weights.json`.
- **Rationale:** Executes in < 5 ms in both Node CLI and Vercel Serverless with zero binary footprint and naturally exposes per-token linear contributions for explainable UI evidence highlights.

## ADR-003: Shared Engine Contract Between CLI and Web API
- **Decision:** Both `cli/leash-it.ts` and `src/app/api/inspect/route.ts` MUST call the single canonical `evaluateToolCall(event, policy)` function in `src/lib/leash-it/engine.ts`. All external inputs and LLM outputs MUST be validated via Zod schemas in `src/lib/leash-it/types.ts`.
- **Rationale:** Eliminates logic drift between local CLI blocking and the hosted judge playground.

## ADR-004: Zero-Cost Server-Side Layer 3 LLM Escalation
- **Decision:** Layer 3 reads `GROQ_API_KEY` or `GEMINI_API_KEY` exclusively on the server (Next.js API route) or local CLI environment. Keys MUST NEVER be exposed via `NEXT_PUBLIC_*` environment variables.
- **Rationale:** Prevents credential leakage while keeping runtime cost strictly `\$0` via free tiers and fail-closed fallback.

## ADR-005: Spec-First Pull Request Governance (Prelint)
- **Decision:** All phase implementations (`Phase 1` through `Phase 5`) land via dedicated feature branches (`feat/phase-N-*`) and GitHub Pull Requests audited by Prelint against `docs/specs/*`. Any intentional contract change MUST update `docs/specs/*` in the same PR.
- **Rationale:** Prevents AI-assisted spec drift across multi-agent development and directly supports the Prelint prize criteria.
