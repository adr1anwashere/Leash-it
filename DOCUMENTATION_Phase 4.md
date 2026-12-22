# Documentation — Phase 4: Landing Page, Mission Control UI & Live Judge Playground

> **Phase:** Phase 4 (`CP-4` / PR #5)  
> **Date:** December 22, 2026 (GMT+7)  
> **Branch:** `feat/phase-4-mission-control-ui`  
> **Status:** Complete & Verified (All Phase Gate Checks Passing)

---

## 1. Objective
Implement the production Next.js two-route SaaS experience (`/` Landing Page → `/console` 4-tab Mission Control Playground) in our locked **Calm Enamel Transit Interlock** dual-mode Light & Dark design system (`DESIGN.md`), backed by live `POST /api/inspect` execution through the real 3-layer firewall engine (`evaluateToolCall()`).

---

## 2. Deliverables Created

| File | Responsibility |
| :--- | :--- |
| `src/app/api/inspect/route.ts` | Live serverless `POST /api/inspect` endpoint validating `{ event, policy? }` via Zod and running the shared 3-layer `evaluateToolCall()` engine with fail-closed HTTP `400` handling on malformed payloads. |
| `src/lib/leash-it/scenarios.ts` | Preloaded initial 3-agent console events (`INITIAL_CONSOLE_EVENTS`), live 6-step multi-agent attack replay script (`REPLAY_SCRIPT`), and 6 Interactive Inspector presets (`INSPECTOR_PRESETS`). |
| `src/components/Icons.tsx` & `VerdictBadge.tsx` | Uniform-stroke inline SVG icon library (zero Unicode icon glyphs), semantic `VerdictBadge` pills pairing icon + color + text, and safe React `HighlightedPayload` evidence token highlighter. |
| `src/components/ThemeToggle.tsx` | Calibrated Light Mode (Porcelain Enamel) / Dark Mode (Calm Midnight Enamel) switcher persisting to `localStorage` across `/` and `/console`. |
| `src/components/TransitInterlockMap.tsx` | Live 45°/90° **3-Agent Firewall Interlock** SVG diagram (`backend-agent`, `frontend-agent`, `docs-agent` across `L1 Rules` → `L2 Adaption ML` → `L3 LLM Judge` → `Execute`) with masked status pills (`CLEARED`, `HOLD · APPROVAL`, `SUSPENDED`) and click-to-inspect interactivity. |
| `src/components/LandingView.tsx` & `src/app/page.tsx` | Crisp 1.5-screen `/` Landing Page with interactive Live Interlock Preview (`Secret Exfil`, `Slopsquat`, `Chinese Injection`), `Try Live Attack Demo` CTA routing to `/console?autoplay=true`, 3-layer hairline breakdown, and 1-line CLI strip. |
| `src/components/MissionControlClient.tsx` & `src/app/console/page.tsx` | Zero-login `/console` Mission Control with SSR pre-evaluated initial events, URL-synced tabs (`monitor`, `inspector`, `policies`, `benchmarks`), `?autoplay=true` live replay, inline collapsible **CLI Hook** panel (zero blocking modal), live **Approve Once / Deny & Lock Agent** overrides, **Audit JSONL Export**, live Policy → Inspector reactivity, and Phase 5 Benchmark Scorecard renderer. |

---

## 3. Verification Output (Phase Gate `CP-4`)

- **`npm run typecheck`:** Passed with **0 errors**.
- **`npm test`:** **3 test files, 20/20 tests passed** (including Prelint PR #4 CLI fixes: native `permissionDecision: "ask"` prompt for `ASK_HUMAN` holds and absolute-path `leash-it init` config).
- **`npm run build`:** Compiled cleanly; `/` (Landing), `/console` (Mission Control), and `/api/inspect` (Serverless API) all built cleanly with zero native binaries.

---

## 4. Next Phase
Proceeding to **Phase 5 (`feat/phase-5-benchmark-and-docs` — PR #6)**:
- Build `ml/datasets/benchmark_100.jsonl` (120 diverse labeled benign + `T1`–`T6` + multilingual test cases).
- Run a real reproducible evaluation harness (`scripts/run-benchmark.ts`) executing the actual TypeScript 3-layer engine against **Rules-Only Baseline**, **LLM-Only Baseline (calibrated latency/recall comparison)**, and **Leash-it 3-Layer + Adaption**, writing `ml/results/benchmark-summary.json` directly consumed by `/console?tab=benchmarks` and `/api/benchmark`.
- Write publication-grade `README.md` with Mermaid architecture diagram, real benchmark tables, Adaption/Vixentio/Prelint highlights, and 3-step CLI quickstart.
