# Leash-it — Devpost Submission Copy-Paste Pack

- **Project Title:** `Leash-it`
- **Short Tagline (≤ 100 chars):** `A local-first, $0 3-layer runtime firewall & multi-agent mission control for AI coding agents.`
- **Official Track:** `AI + Cybersecurity`
- **Sponsor Prizes to Select (if checkboxes appear):**
  - `Best Use of Adaption` / `The Adaption Prize`
  - `The Vixentio Prize`
  - `Best Prelint Catch` *(after posting on X/LinkedIn!)*
- **Live Demo URL:** `https://leash-it-zeta.vercel.app/`
- **GitHub Repository URL:** `https://github.com/adr1anwashere/Leash-it`
- **Built With Tags:** `Next.js`, `TypeScript`, `Tailwind CSS`, `Python`, `scikit-learn`, `Adaption Labs`, `Prelint`, `Vixentio`, `Groq`, `Google Gemini`, `Vitest`, `Zod`, `Vercel`

---T

## Inspiration
Autonomous AI coding agents (Claude Code, Gemini CLI, Codex, Cursor, Vixentio multi-agent teams) now execute shell commands, edit files, and install packages with minimal friction. Real-world incidents in 2025–2026 proved how dangerous unrestricted agents are: an AI agent wiped a production database during a code freeze, malicious prompt injections were smuggled into IDE extensions, supply-chain attacks weaponized installed coding CLIs to hunt for secrets, and attackers began registering hallucinated "slopsquatted" npm/PyPI package names.

Wrapping every tool call in a paid LLM judge is too slow and expensive for real developer loops, while English-only regex rules miss multilingual prompt injections and intent drift. We built **Leash-it** to bring deterministic, sub-5ms, strictly **\$0** runtime security to multi-agent coding workflows.

---

## What It Does
**Leash-it** is a local-first, strictly **\$0** 3-layer runtime firewall and multi-agent Mission Control that inspects every agent tool call (`bash`, `file_read`, `file_write`, `pkg_install`, `http`) *before* it runs:

1. **Layer 1 — Deterministic Engine & Live Slopsquatting (< 1 ms local / 400 ms registry cap):** Parses chained shell pipes, destructive commands (`T1`), secret/credential exfiltration (`T2`), per-agent least-privilege path & network boundaries (`T5`), and queries public npm/PyPI registries + Levenshtein typosquatting checks (`T3`).
2. **Layer 2 — Custom Adaption-Trained Multilingual ML Classifier (< 1 ms on CPU):** A pure-TypeScript TF-IDF (Unicode word 1–2 grams + character 3–4 grams) + Logistic Regression classifier exported as **42.6 KB** of pure JSON weights (zero native binaries). Trained on **550 records** including **194 hand-audited 6-language records** (`en, es, fr, id, ru, zh`) invented and translated via the official **Adaption Labs** Python SDK (`dataset_id: 45b50961-a740-4707-8f32-a7b9a9c2f1b8`) to catch indirect & multilingual prompt injections (`T4`) with inline token evidence highlighting.
3. **Layer 3 — Free-Tier LLM Intent Alignment Judge (~13% gray-area calls):** Escalates only ambiguous calls to free **Groq** (`llama-3.3-70b-versatile`) or **Google Gemini** (`gemini-2.5-flash`) with strict Zod JSON validation, a `5000ms` timeout, and a fail-closed deterministic fallback (`T6`). Crucially, Layer 3 can **never** clear a deterministic Layer 1 secret hold.
4. **Hosted Zero-Login Mission Control (`https://leash-it-zeta.vercel.app/`):** Features a calibrated Light & Dark **Calm Enamel Transit Interlock** UI with a live 3-agent SVG interlock map (`backend-agent`, `frontend-agent`, `docs-agent`), one-click multi-agent attack replay, interactive live `POST /api/inspect` playground, live session policy editor, and a reproducible 120-scenario benchmark tab.
5. **Real Local CLI & `PreToolUse` Hook (`cli/leash-it.ts`):** Plugs directly into Claude Code / Gemini CLI hooks (`npm run leash-it -- init`), emitting native `permissionDecision: "ask"` prompts on `ASK_HUMAN`, hard-blocking (`exit 2`) on `BLOCK` or malformed input, and logging every event to `~/.leash-it/audit.jsonl`.

---

## How We Built It
- **Shared Pure-TS Core (`src/lib/leash-it/`):** One canonical `evaluateToolCall()` engine shared identically between the local CLI hook and Vercel serverless routes (`/api/inspect`, `/api/benchmark`) with zero native dependencies.
- **Adaption Labs Data Pipeline (`ml/`):** Used the official `adaption` Python SDK (`client.datasets.invent` with 5-language translation) to generate 330 multilingual security records, hand-audited localized verdict headers across all 6 languages to filter out batch meta-prompts (`194` clean Adaption records), merged with our structured corpus (`550` total), validated with zero-leakage **`StratifiedGroupKFold`** by template family (5-fold grouped CV F1 **`0.9588 ± 0.0225`**), and exported pruned weights (`42.6 KB`, `1,555` features).
- **Spec-Driven PR Governance with Prelint:** Authored `docs/specs/{product-spec.md,threat-model.md,architecture-adr.md}` in Phase 0 and shipped every phase through GitHub PRs #1–#6 audited by **Prelint** (`FORGEDEC26`), fixing every real security and spec-drift catch along the way.
- **Multi-Agent Architecture (Vixentio Alignment):** Designed from day one to supervise concurrent specialized coding agents (`backend-agent`, `frontend-agent`, `docs-agent`) with independent least-privilege scopes so holding or suspending one compromised agent never halts healthy sibling agents.

---

## Challenges We Ran Into (and Real Bugs Caught!)
- **Prelint Caught a Real Layer 3 Security Bypass on PR #2:** When Layer 1 flagged an agent reading `config/billing.env` for human approval, an attacker-controlled `userTask` could trick Layer 3 into returning `ALLOW` and silently clearing the Layer 1 hold. We locked down the deterministic hold invariant in `engine.ts` and added a regression test proving a fooled LLM can never bypass a Layer 1 secret hold.
- **Prelint Caught a Silent-Failure CLI Bug & Registry Timeout Drift:** Prelint flagged `REGISTRY_TIMEOUT_MS = 2000ms` violating our `400ms` budget (PR #1), caught hard-blocking legitimate packages like `preact`/`redux`/`pinia` (PR #1), and caught `leash-it init` emitting relative paths and `ASK_HUMAN` exiting `2` without letting Claude Code users approve once (PR #4).
- **Our 120-Scenario Benchmark Caught a Real Glob Bug:** Running our initial benchmark exposed a `matchesGlob()` regex ordering bug in `rules.ts` causing 20.8% FPR on nested `src/lib/**` paths. Fixing it + adding our 194 live Adaption Labs records dropped FPR to **`0.0%`** and lifted Precision to **`100.0%`**.
- **Hand-Auditing Multilingual Adaption Outputs:** Adaption translated verdict headers into Chinese (`裁决：阻止`), Indonesian (`KEPUTUSAN: BLOKIR`), Russian (`ВЕРДИКТ: БЛОКИРОВАТЬ`), Spanish, and French — inspecting the data by hand caught this so our multilingual parser achieved 100% clean labeling.

---

## Accomplishments That We're Proud Of
- **120-Scenario Benchmark Results (`npm run benchmark`, zero fabricated numbers):**
  - **Leash-it (3-Layer + Adaption):** **`100.0%` Precision**, **`94.4%` Recall**, **`0.971` F1**, **`0.0%` False Positive Rate**, **`0.05 ms` median latency**, **`86.7%` LLM calls avoided**, **`\$0.00` per 1,000 calls** (vs. `0.800` F1 for Rules-Only and `0.820` F1 for ML-Only).
  - **Zero-Cost, Zero-Login Production Deployment:** Full Light/Dark Mission Control UI + serverless APIs + real local CLI hook running cleanly at **\$0**.
  - **20/20 Automated Tests Passing:** Unit tests (`layer1.test.ts`), 3-layer integration & regression tests (`engine-3layer.test.ts`), and real subprocess CLI hook tests (`cli-hook.test.ts`).

---

## What We Learned
- Defense-in-depth requires strict authority boundaries: probabilistic LLM judges should **escalate** risk or explain gray-area intent, never override deterministic security holds.
- Combining live multilingual synthetic data (**Adaption Labs**) with zero-leakage grouped cross-validation (`StratifiedGroupKFold`) dramatically cuts false positives across non-English developer workflows.
- Spec-driven PR review (**Prelint**) catches subtle architectural security flaws that green unit tests completely miss.

---

## What's Next
- Publish `leash-it` as a standalone npm CLI package (`npx leash-it init`) with native adapters for Gemini CLI, Codex CLI, Cursor, and Vixentio multi-agent swarms.
- Stream live local `~/.leash-it/audit.jsonl` hook events over localhost WebSockets into Mission Control for real-time desktop human-in-the-loop approvals.
- Expand Layer 2 multilingual coverage to Arabic, Japanese, Korean, and Hindi using additional Adaption Labs translation pipelines.
