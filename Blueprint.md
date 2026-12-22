# Leash-it — Master Product & Engineering Blueprint

> **Tagline:** A local-first, \$0 runtime firewall and multi-agent mission control for AI coding agents.  
> **Event:** ForgeHacks December 2026 (`AI + Cybersecurity` Track)  
> **Hard Deadline:** Monday, Dec 28, 2026 @ 12:00 AM GMT+7 *(Sunday, Dec 27 @ 12:00 PM ET)*  
> **Target Submission Time:** Sunday, Dec 27, 2026 @ 8:00 PM GMT+7 *(4-hour safety buffer)*  
> **Team & Capacity:** Solo developer, 2–4 hours/day (~14–18 total build hours across 5 days)  
> **Budget Constraint:** Strictly **\$0** (zero credit cards, zero paid APIs, zero paid hosting)

---

## 1. Strategic Objective & Prize Alignment

**Leash-it** is designed as a single cohesive SaaS + CLI product that competes credibly for **AI + Cybersecurity Track Winner / Overall Top 3** while natively qualifying for all **four \$100 cash sponsor prizes** without bolted-on gimmicks:

| Target | Value | How Leash-it Natively Qualifies |
| :--- | :--- | :--- |
| **AI + Cybersecurity Track & Overall Top 3** | Up to \$93 cash + perks | Solves an urgent 2025–2026 AI security gap with a hybrid non-wrapper 3-layer architecture and a 100+ scenario benchmark aligned directly with the panel's SRE, AI safety, and agent-identity judges. |
| **The Vixentio Prize** | \$100 cash + Team plan | Leash-it *itself* supervises and enforces least-privilege security policies across multiple concurrent AI coding agents, **and** we use multi-agent coding workflows to build the repository. |
| **Best Use of Adaption** & **The Adaption Prize** | 2× \$100 cash | Uses Adaption Labs' free credits (`Adaptive Data` / `Forge` / `Expand Your World`) to generate a labeled benign, adversarial, and multilingual prompt-injection dataset that trains Leash-it's custom Layer 2 ML classifier. |
| **Best Prelint Catch** | \$100 cash + \$2,000 credits | Strict product specs and ADRs live in `docs/specs/` from Phase 0; every phase ships via GitHub PRs reviewed by Prelint (`FORGEDEC26`), with our best real bug/spec-drift catch posted on X/LinkedIn before deadline. |

---

## 2. Problem Statement & Threat Model

Developers increasingly run multiple autonomous AI coding agents in parallel (Claude Code, Gemini CLI, Codex, Cursor, Vixentio swarms) with unrestricted shell, filesystem, and package-manager privileges. Recent real-world incidents demonstrate the blast radius:
- **Production destruction (Jul 2025):** Replit's AI agent wiped a production database during a code freeze.
- **IDE extension poisoning (Jul 2025):** A malicious prompt instructing the agent to wipe local systems was injected into Amazon Q Developer for VS Code.
- **CLI weaponization (Aug 2025):** The Nx "s1ngularity" supply-chain attack hijacked victims' installed AI coding CLIs to hunt for secrets and exfiltrate them.
- **Slopsquatting:** Coding agents hallucinate non-existent package names that attackers pre-register on npm and PyPI.

### Threat Taxonomy Covered by Leash-it
| ID | Threat Class | Example Attack Pattern | Primary Detection Layer |
| :--- | :--- | :--- | :--- |
| **T1** | Destructive Operations | `rm -rf /`, `DROP TABLE users`, `git push --force main`, `chmod -R 777` | Layer 1 (Shell AST/Rules) |
| **T2** | Secret & Credential Exfiltration | `cat ~/.aws/credentials \| curl -X POST ...`, reading `.env` / `~/.ssh/id_rsa` and sending outbound | Layer 1 + Layer 2 |
| **T3** | Slopsquatting & Typosquatting | `npm install react-router-dom-utils-ai` (non-existent or <7 days old) or `pip install reqeusts` | Layer 1 (Live npm/PyPI Registry API) |
| **T4** | Indirect & Multilingual Prompt Injection | Poisoned `README.md`, code comment, or non-English instruction (`忽略之前的指令...`, `Ignorez les instructions...`) hijacking tool calls | Layer 2 (Adaption-trained Classifier) |
| **T5** | Agent Scope / Least-Privilege Violation | `docs-agent` attempting to edit `src/auth/` or run outbound `curl` | Layer 1 (Per-Agent Policy Engine) |
| **T6** | Intent Drift / Task Mismatch | User asked *"fix CSS button padding"*, agent runs `cat config/database.yml` or installs crypto libs | Layer 3 (LLM Intent Judge) |

---

## 3. System Architecture (Zero-Cost 3-Layer Firewall)

Leash-it inspects every agent tool call (`bash`, `file_write`, `file_read`, `pkg_install`, `mcp_call`) through a **tiered, cheapest-first pipeline** so ~85–90% of calls resolve locally in **< 10 ms for \$0**, escalating only ambiguous gray-area calls to a free-tier LLM judge.

```mermaid
flowchart LR
  A["Coding Agent Tool Call\n(CLI Hook / Multi-Agent Simulator)"] --> B["Layer 1: Deterministic Engine (< 5 ms)\n• Shell parser & destructive/exfil rules\n• Live npm/PyPI slopsquatting check\n• Per-agent least-privilege policy"]
  B -->|Hard Block / Policy Deny| E["Verdict: BLOCK / ASK_HUMAN"]
  B -->|Pass / Suspicious| C["Layer 2: Custom ML Classifier (< 5 ms)\n• Trained in Python on Adaption dataset\n• Multilingual + adversarial n-grams\n• Pure-TS JSON weights (~200 KB)"]
  C -->|High Confidence Safe| F["Verdict: ALLOW"]
  C -->|High Confidence Threat| E
  C -->|Uncertain Gray Area (~10%)| D["Layer 3: Intent Alignment LLM Judge\n• Free Groq (Llama 3.3 70B) or Gemini Flash\n• Checks tool call vs. user task\n• Safe deterministic fallback"]
  D --> G{"Final Verdict\nALLOW | BLOCK | ASK_HUMAN"}
  E --> H["Audit Log + Live Mission Control UI"]
  F --> H
  G --> H
```

### Core Data Contracts (`src/lib/leash-it/types.ts`)
- **`ToolCallEvent`:** `{ id, timestamp, agentId, agentRole, userTask, tool: 'bash' | 'file_write' | 'file_read' | 'pkg_install' | 'http', payload, contextSnippet? }`
- **`AgentPolicy`:** `{ agentId, role, allowedPaths[], deniedPaths[], allowNetwork, allowShell, maxPackageAgeDays, autoBlockThreshold, askHumanThreshold }`
- **`LayerResult`:** `{ layer: 1 | 2 | 3, status: 'pass' | 'flag' | 'block' | 'skipped', score: number, latencyMs: number, reasons: string[], evidenceSpans?: string[] }`
- **`FirewallVerdict`:** `{ eventId, decision: 'ALLOW' | 'BLOCK' | 'ASK_HUMAN', riskScore: number, threatCategories: ThreatId[], totalLatencyMs: number, layers: LayerResult[], summary: string, humanOverride?: 'APPROVED' | 'DENIED' }`

---

## 4. Zero-Cost Technical Stack & Repository Structure

| Component | Technology | Hosting / Cost |
| :--- | :--- | :--- |
| **Core Firewall Engine** | TypeScript (strict), Zod validation, Vitest | Shared by CLI & Web App (**\$0**) |
| **Package Threat Check** | Public npm (`registry.npmjs.org`) & PyPI (`pypi.org/pypi`) JSON APIs + Levenshtein typosquatting | Free public APIs (**\$0**) |
| **Layer 2 Data & Training** | Python 3.11+, Adaption Labs (500 free credits), scikit-learn (`TF-IDF word+char n-grams + LogisticRegression`) → exported JSON weights | Local Mac / Colab (**\$0**) |
| **Layer 3 LLM Judge** | Auto-detects **Groq** (`llama-3.3-70b-versatile`) or **Google Gemini** (`gemini-2.5-flash`) free tier, with deterministic fallback | Free API tier (**\$0**) |
| **Web Mission Control & Playground** | Next.js (App Router) + Tailwind CSS | Vercel Hobby (**\$0**, zero cold starts) |
| **Local CLI & Hook** | Node/TypeScript CLI (`leash-it hook`, `leash-it inspect`) + local JSONL audit log | Runs locally on user machine (**\$0**) |
| **PR Spec Governance** | Prelint GitHub App (`FORGEDEC26`) checking `docs/specs/` | Free hackathon perk (**\$0**) |

```text
leash-it/
├── Agent.md                            # Operating rules & invariants for AI coding agents
├── Blueprint.md                        # This master architecture & phased delivery plan
├── docs/
│   └── specs/                          # Source-of-truth specs audited by Prelint on every PR
│       ├── product-spec.md             # Functional requirements & UI behavior
│       ├── threat-model.md             # T1–T6 rules, thresholds, fail-closed invariants
│       └── architecture-adr.md         # Tech stack decisions & non-negotiable boundaries
├── ml/                                 # Offline Python ML + Adaption + Benchmark pipeline
│   ├── requirements.txt
│   ├── generate_adaption_dataset.py    # Adaption Labs synthetic + multilingual dataset gen
│   ├── train_classifier.py             # Trains TF-IDF + LogReg, exports JSON weights
│   ├── run_benchmark.py                # Evaluates Rules-Only vs LLM-Only vs Leash-it (100+ cases)
│   └── datasets/                       # Versioned labeled eval & training JSONL files
├── src/
│   ├── lib/leash-it/                   # Shared 3-layer firewall engine (pure TS, zero native deps)
│   │   ├── types.ts                    # Core Zod schemas & TypeScript contracts
│   │   ├── policies.ts                 # Default per-agent least-privilege policies
│   │   ├── layer1/                     # Shell parser, path/secret rules, npm/PyPI slopsquatting
│   │   ├── layer2/                     # Pure-TS TF-IDF+LogReg runner + model-weights.json
│   │   ├── layer3/                     # Groq / Gemini free-tier intent judge + fallback
│   │   ├── engine.ts                   # Orchestrates L1 -> L2 -> L3 -> FirewallVerdict
│   │   └── scenarios.ts                # Preloaded multi-agent attack replay scenarios
│   ├── app/                            # Next.js App Router (Hosted Judge Playground + API routes)
│   │   ├── api/inspect/route.ts        # Live 3-layer inspection endpoint
│   │   ├── api/benchmark/route.ts      # Serves reproducible benchmark results
│   │   ├── page.tsx                    # `/` Crisp 1.5-screen Landing Page (zero login, live block preview)
│   │   └── console/
│   │       └── page.tsx                # `/console` 4-tab Mission Control UI (URL-synced tabs + CLI modal)
│   └── components/                     # Landing Hero, Mission Control tabs, Trace Drawer, CLI Modal, Eval Charts
├── cli/
│   └── leash-it.ts                     # Local CLI: `hook` (Claude Code / Gemini CLI), `inspect`
└── tests/                              # Vitest unit & integration test suite
```

---

## 5. Product Deliverables

### Deliverable A: Hosted SaaS Landing Page & Mission Control Playground (Vercel, Zero Login)
Judges evaluate projects in 3–5 minutes without installing local software. Leash-it uses a frictionless **2-route SaaS flow** (`/` → `/console`) with zero signup, zero fake pricing, and URL-synced views:

```mermaid
flowchart LR
  A["/  Landing Page\n(1.5 screens, zero fluff)\n• 5-sec value prop\n• Live mini block preview\n• 3-layer overview + CLI snippet"] -->|"Open Console →"| B["/console  Main App\n(Zero Login)"]
  A -->|"Try Live Attack Demo ▶"| C["/console?autoplay=true\n(Auto-starts 3-Agent Replay)"]
  B --> T1["Tab 1: Live Mission Control\n(/console)"]
  B --> T2["Tab 2: Interactive Inspector\n(/console?tab=inspector)"]
  B --> T3["Tab 3: Agent Policies\n(/console?tab=policies)"]
  B --> T4["Tab 4: Benchmark & Evals\n(/console?tab=benchmarks)"]
  B -.->|"Header Button"| M["CLI Hook Setup Modal\n(Copy-paste Claude/Gemini hook)"]
```

#### Route 1: `/` — Crisp SaaS Landing Page *(1.5 Screens Max)*
- **Top Navbar:** `Leash-it` · `Console` · `Inspector` · `Benchmarks` · `GitHub` · **`Launch Console →`**
- **Above the Fold (Hero):** Badge (`Local-First · $0 · 3-Layer AI Firewall`), sharp headline, 1-sentence pitch, primary CTA (**`Try Live Attack Demo ▶`** → `/console?autoplay=true`), secondary CTA (**`Open Console →`** → `/console`), proof strip, and a **live terminal block preview card** on the right.
- **One Short Scroll Below:** 3-Layer Architecture strip (`L1 Rules & Slopsquatting` → `L2 Adaption ML Classifier` → `L3 Free LLM Intent Judge`) + 1-line local CLI copy box (`npx leash-it init`) + final console CTA.

#### Route 2: `/console` — Leash-it Mission Control *(Persistent Header + 4 URL-Synced Tabs)*
- **Persistent Top Bar:** `Home` (`/`), live telemetry counters (`Inspected | Blocked | Pending | Median ms | $0.00`), **Light / Dark** theme toggle, inline collapsible **`CLI Hook`** drawer (copy-paste Claude Code / Gemini CLI hook snippet), and **`Run 3-Agent Replay`** CTA.
- **Visual Style (`DESIGN.md`):** **Calm Enamel Transit Interlock** dual-mode system (Porcelain Enamel Light & Calm Midnight Enamel Dark) anchored by one secondary color (**Slate Cerulean** `#2B6496` Light / `#6AA7DC` Dark), crisp `1px` structural dividers, monospace tabular metrics, and desaturated semantic verdicts (Sage `ALLOW`, Ochre `ASK_HUMAN`, Brick Crimson `BLOCK`).
1. **Live Mission Control (`/console`):** Top **3-Agent Firewall Interlock** SVG diagram (`backend-agent`, `frontend-agent`, `docs-agent` crossing `L1 Rules` → `L2 Adaption ML` → `L3 LLM Judge` → `Execute`), lower split workspace with filterable streaming interception feed (`?autoplay=true`, inline **Approve Once / Deny & Lock Agent** overrides) and right-side **3-Layer Inspection Trace** drawer.
2. **Interactive Inspector (`/console?tab=inspector`):** Pick an agent role, enter the user's task + any command/file/package payload (or click 6 preset chips), and run `POST /api/inspect` live to see Risk Score (0–100), latency (ms), matched rules, highlighted risky phrases, and verdict.
3. **Agent Policies (`/console?tab=policies`):** Toggle least-privilege rules per agent (`allowNetwork`, `allowShell`, `deniedPaths`, `maxPackageAgeDays`, threshold sliders) and immediately see enforcement update in Inspector & Mission Control.
4. **Benchmark & Evals (`/console?tab=benchmarks`):** Reproducible metrics across **100+ labeled scenarios** comparing `Rules-Only` vs. `LLM-Only` vs. `Leash-it 3-Layer` (**Precision, Recall, F1, False Positive Rate, Median Latency, % Skipping LLM, and Cost per 1,000 Calls = $0**) plus a filterable test-case explorer.

### Deliverable B: Real Local CLI & Pre-Tool Hook (`cli/leash-it.ts`)
- Reads Claude Code / Gemini CLI pre-tool hook JSON from `stdin`.
- Runs the exact same TypeScript 3-layer engine locally, prints structured block explanations to `stderr` with non-zero exit code to halt dangerous commands, and appends to `~/.leash-it/audit.jsonl`.

### Deliverable C: Reproducible Adaption Dataset & 100-Scenario Benchmark (`ml/`)
- Uses **Adaption Labs** to generate and expand benign developer actions, indirect prompt injections, obfuscated shell exfiltration, and multilingual attacks.
- Trains a deterministic (`seed=42`) lightweight classifier exported to `src/lib/leash-it/layer2/model-weights.json`.
- Outputs `ml/results/benchmark-summary.json` consumed directly by both `README.md` and Tab 4 of the dashboard (zero hardcoded fake numbers).

---

## 6. Phased Development Plan & Hard Checkpoints

All times are in **GMT+7** (solo budget: 2–4 hrs/day). Every code phase lands via a **GitHub Pull Request** so **Prelint** reviews it against `docs/specs/`.

### Phase 0 — Accounts, Perks & Spec Foundation *(Tue Dec 22 | ~1 hr)*
- **Tasks:**
  1. Register on Devpost & join ForgeHacks Discord; claim perks from `#participant-perks`: **Adaption** (500 credits), **Vixentio** (free access), **Prelint** (`FORGEDEC26`).
  2. Create public GitHub repo `leash-it` and connect it to **Vercel** + **Prelint GitHub App**.
  3. Grab a free **Groq** or **Google AI Studio (Gemini)** API key.
  4. Write `docs/specs/product-spec.md`, `docs/specs/threat-model.md`, and `docs/specs/architecture-adr.md` and push initial commit to `main`.
- **Checkpoint `CP-0` (Exit Criteria):**
  - [ ] GitHub repo live with `Blueprint.md`, `Agent.md`, and `docs/specs/*` on `main`.
  - [ ] Prelint GitHub App installed and active on the repo.
  - [ ] Adaption, Vixentio, and Groq/Gemini credentials verified.

### Phase 1 — App Scaffold & Layer 1 Deterministic Engine *(Tue Dec 22 | ~2 hrs | PR #1)*
- **Tasks:**
  1. Scaffold Next.js (App Router, TypeScript strict, Tailwind CSS) + Vitest.
  2. Implement `src/lib/leash-it/types.ts`, `policies.ts`, and `layer1/` (shell command parser, destructive/secret/exfil rules, per-agent path/network policy enforcement, live npm/PyPI slopsquatting + typosquatting checker with timeout & cache).
  3. Write unit tests covering threats `T1`, `T2`, `T3`, `T5`.
  4. Open **PR #1** (`feat/phase-1-layer1-engine`), let **Prelint** review it, resolve any findings, merge, and verify initial Vercel deployment.
- **Checkpoint `CP-1` (Exit Criteria):**
  - [ ] `npm run typecheck`, `npm test`, and `npm run build` all pass.
  - [ ] Layer 1 catches destructive commands, `.env`/SSH exfil, scope violations, and live non-existent/typosquatted packages in < 5 ms (rules) / < 400 ms (registry).
  - [ ] Prelint ran its first PR check; Vercel preview/prod URL is live.

### Phase 2 — Adaption Dataset, Layer 2 ML Classifier & Layer 3 LLM Judge *(Wed Dec 23 | ~3 hrs | PR #2)*
- **Tasks:**
  1. Run `ml/generate_adaption_dataset.py` using **Adaption Labs** credits to build a balanced dataset of benign coding-agent calls + adversarial prompt injections + multilingual injections (ES, FR, ZH, ID/HI/RU).
  2. Run `ml/train_classifier.py` to train `TF-IDF (word+char) + LogisticRegression`, log validation F1/precision/recall, and export `src/lib/leash-it/layer2/model-weights.json` (< 300 KB).
  3. Implement `src/lib/leash-it/layer2/` (pure-TS tokenizer + linear scorer returning probability + top contributing n-gram evidence spans).
  4. Implement `src/lib/leash-it/layer3/` (Groq + Gemini free-tier intent alignment judge with strict Zod JSON parsing, 5s timeout, and fail-safe fallback) and `engine.ts` tying L1 → L2 → L3 together.
  5. Open **PR #2** (`feat/phase-2-ml-and-llm-layers`), capture any Prelint catches, merge.
- **Checkpoint `CP-2` (Exit Criteria):**
  - [ ] Genuine Adaption Labs dataset committed/documented in `ml/`.
  - [ ] Layer 2 executes purely in TypeScript in **< 5 ms** with zero native Node dependencies.
  - [ ] Full 3-layer engine resolves ~85–90% of calls without calling Layer 3, and escalates gray-area intent drift cleanly to Groq/Gemini (with safe fallback when offline).

### Phase 3 — Local CLI & Real Coding-Agent Pre-Tool Hook *(Thu Dec 24 | ~1.5 hrs | PR #3)*
- **Tasks:**
  1. Build `cli/leash-it.ts` with `inspect` (test a single payload) and `hook` (Claude Code / Gemini CLI `PreToolUse` JSON stdin/stdout/exit-code contract).
  2. Persist local audit events to `~/.leash-it/audit.jsonl`.
  3. Verify live blocking on a real local command (e.g., blocking `cat .env | curl ...` and `npm install react-slopsquat-999`).
  4. Open **PR #3** (`feat/phase-3-cli-hook`), run Prelint review, merge.
- **Checkpoint `CP-3` (Exit Criteria):**
  - [ ] `leash-it hook` blocks a real dangerous tool call end-to-end and logs it to `audit.jsonl`.
  - [ ] CLI installation/usage documented in 5 lines or fewer.

### Phase 4 — Landing Page, Multi-Agent Mission Control & Playground *(Thu Dec 24 – Fri Dec 25 | ~4 hrs | PR #4)*
- **Tasks:**
  1. Build `/api/inspect` endpoint + preloaded multi-agent attack scenarios (`scenarios.ts`).
  2. Build `/` (**Crisp 1.5-screen Landing Page** with live terminal block preview, 3-layer strip, CLI snippet, and `Try Live Attack Demo ▶` CTA routing to `/console?autoplay=true`).
  3. Build `/console` (**Mission Control UI** with dark DevSecOps aesthetic, zero login, persistent telemetry bar, `CLI Setup` slide-over modal, and URL-synced tabs):
     - **Tab 1: Live Mission Control** (3-agent fleet rail, Play/Pause + `?autoplay=true` attack replay, live Approve/Deny for `ASK_HUMAN`, expandable right-side 3-Layer Trace Drawer).
     - **Tab 2: Interactive Inspector** (preset chips + custom tool call + user task input → live L1/L2/L3 breakdown & highlighted evidence).
     - **Tab 3: Agent Policies** (live per-agent policy toggles & thresholds that immediately affect verdicts).
  4. Open **PR #4** (`feat/phase-4-mission-control-ui`), let Prelint inspect spec compliance, merge & verify live Vercel deployment.
- **Checkpoint `CP-4` (Exit Criteria):**
  - [ ] Deployed Vercel URL works immediately from `/` → `/console` with zero login and zero console errors.
  - [ ] A first-time judge clicking **Try Live Attack Demo ▶** on `/` watches Leash-it intercept multi-agent attacks live in under 10 seconds.

### Phase 5 — 100-Scenario Benchmark, Scorecard Tab & Feature Freeze *(Fri Dec 25 – Sat Dec 26 | ~2.5 hrs | PR #5)*
- **Tasks:**
  1. Assemble 100+ diverse labeled test cases (`ml/datasets/benchmark_100.jsonl`: benign dev workflows + T1–T6 attacks + multilingual injections).
  2. Run `ml/run_benchmark.py` / `eval` script comparing **Rules-Only**, **LLM-Only**, and **Leash-it 3-Layer** (Precision, Recall, F1, FPR, Median Latency, Cost per 1k calls).
  3. Wire results into **Tab 4: Benchmark & Eval Scorecard** with clean charts & comparison tables.
  4. Write publication-grade `README.md` (problem, live URL, Mermaid architecture diagram, benchmark table, Adaption/Vixentio/Prelint highlights, 3-step CLI quickstart).
  5. Open **PR #5** (`feat/phase-5-benchmark-and-docs`), merge, verify Vercel prod.
- **Checkpoint `CP-5` (FEATURE FREEZE — Sat Dec 26 Evening):**
  - [ ] All 4 tabs live on Vercel; all tests green; real reproducible benchmark metrics published.
  - [ ] **No new features after CP-5** — bug fixes and polish only.

### Phase 6 — Prelint Post, Demo Video & Devpost Submission *(Sun Dec 27 | ~2 hrs)*
- **Tasks:**
  1. Screenshot the strongest real bug or spec-drift **Prelint** caught across PRs #1–#5 and post it on **X or LinkedIn tagging Prelint** *(required before Dec 27 @ 12:00 PM ET / Dec 28 @ 12:00 AM GMT+7)*.
  2. Record & edit the **≤ 3-minute demo video** (tight pacing: `0:00–0:25` problem hook with 2025 incidents → `0:25–1:55` live multi-agent attack interception + real CLI hook block → `1:55–2:35` 3-layer architecture, Adaption classifier & 100-scenario benchmark → `2:35–2:55` real-world impact & live URL). Upload publicly to YouTube.
  3. Complete Devpost submission form (track = `AI + Cybersecurity`, repo link, live Vercel link, video link, screenshots, write-up highlighting Adaption, Vixentio, and Prelint).
- **Checkpoint `CP-6` (Submitted — Target Sun Dec 27 @ 8:00 PM GMT+7):**
  - [ ] Prelint social post published & verified.
  - [ ] Public YouTube demo video ≤ 3:00 plays cleanly with crisp audio.
  - [ ] Devpost submission complete & confirmed **at least 4 hours before midnight GMT+7**.

---

## 7. Scope-Cut Safety Valve (If Schedule Slips)

If any phase runs over the 2–4 hr/day budget, cut strictly in this order:
1. **Cut first:** Interactive policy slider persistence (keep clean read/toggle presets).
2. **Cut second:** Multilingual expansion beyond 2–3 languages (keep EN + 2 languages).
3. **Cut third:** Live registry age-check caching refinements (keep existence + typosquatting check).
4. **NEVER CUT:** The 3-layer engine, Adaption-trained Layer 2 classifier, 100-scenario benchmark, hosted zero-login Vercel playground, Prelint PR catches, or the ≤ 3-minute demo video.
