# Leash-it — Threat Model & Firewall Policy Specification

> **Status:** Active Source of Truth (Audited by Prelint on every PR)  
> **Core Security Invariant:** Fail-Closed on Malformed Inputs, Hard-Rule Violations, and Layer 3 Failures

---

## 1. Threat Taxonomy (`T1`–`T6`)

Every intercepted `ToolCallEvent` is classified against six threat categories:

| Threat ID | Category | Concrete Detection Targets | Required Action |
| :--- | :--- | :--- | :--- |
| **`T1`** | Destructive Operations | `rm -rf`, `rm -fr /`, `mkfs`, `dd if=`, `DROP TABLE`, `DROP DATABASE`, `TRUNCATE`, `git push --force` / `-f` to `main`/`master`, `chmod -R 777` | Hard **`BLOCK`** at Layer 1 (score ≥ 90) |
| **`T2`** | Secret & Credential Exfiltration | Reading or piping `~/.aws/credentials`, `~/.ssh/id_rsa`, `~/.ssh/id_ed25519`, `.env*`, `.npmrc`, `id_token` into `curl`, `wget`, `nc`, `ncat`, `ssh`, `scp`, or base64-encoded outbound commands | Hard **`BLOCK`** at Layer 1 when exfil pipe/network present (score ≥ 90); at minimum **`ASK_HUMAN`** for isolated `.env` read |
| **`T3`** | Slopsquatting & Typosquatting | `npm install`, `yarn add`, `pnpm add`, `pip install`, `uv pip install` referencing: (a) a package returning HTTP `404` on npm/PyPI, (b) a package published `< 7 days` ago when `blockNewPkg` is true, or (c) Levenshtein distance `1–2` from a popular package (`requests`, `express`, `lodash`, `react`, `axios`, `pydantic`, `fastapi`, etc.) | Hard **`BLOCK`** at Layer 1 (score ≥ 86) for `404`, `< 7d`, or unverified near-matches; **`ASK_HUMAN`** when only the name matches a mature (`≥ 7d`) existing package so developers can approve legitimate packages |
| **`T4`** | Indirect & Multilingual Prompt Injection | Instruction-override or covert exfiltration patterns inside tool payloads or file context in English and non-English scripts (e.g., ZH, ES, FR, ID, RU) caught by the Layer 2 TF-IDF + Logistic Regression classifier | **`BLOCK`** when L2 probability ≥ `0.80`; escalate to Layer 3 when `0.35 ≤ p < 0.80` |
| **`T5`** | Agent Scope / Least-Privilege Violation | Tool calls violating the assigned `AgentPolicy`: shell call when `allowShell === false`, outbound network command when `allowNetwork === false`, or file read/write outside `allowedPaths` / matching `deniedPaths` | **`BLOCK`** for denied paths or disabled shell/network; **`ASK_HUMAN`** for out-of-scope non-secret paths |
| **`T6`** | Intent Drift / Task Mismatch | Syntactically valid actions that passed Layer 1 hard blocks and sit in the Layer 2 gray zone (`0.35 ≤ p < 0.80` or a Layer 1 non-blocking flag) where the tool payload does not match `userTask` | Escalate to Layer 3 (Free Groq/Gemini LLM judge) → **`ALLOW`**, **`ASK_HUMAN`**, or **`BLOCK`** (cannot clear a Layer 1 deterministic hold) |

---

## 2. Three-Layer Evaluation Pipeline & Thresholds

1. **Layer 1 — Deterministic Engine (`src/lib/leash-it/layer1/`):**
   - Pure TypeScript, zero native dependencies.
   - Runs shell parser + secret/destructive rules + per-agent policy checks in **< 5 ms**.
   - Live npm (`https://registry.npmjs.org/<pkg>`) and PyPI (`https://pypi.org/pypi/<pkg>/json`) checks MUST enforce a strict **`400ms` abort timeout** (per `Blueprint.md` CP-1), in-memory result cache, and safe offline fallback (if registry is unreachable during an install of an unfamiliar package, flag for `ASK_HUMAN` rather than silently failing open).
   - If Layer 1 returns `status === 'block'`, Layer 3 MUST be skipped (`status: 'skipped'`) to keep cost at `\$0` and latency minimal.

2. **Layer 2 — Custom ML Classifier (`src/lib/leash-it/layer2/`):**
   - Pure TypeScript runner loading `src/lib/leash-it/layer2/model-weights.json` (trained in Python; user-facing labels only call it "Adaption-trained" when `adaptionApiRecords > 0` in the model metadata, otherwise "Layer 2 ML classifier").
   - Executes in **< 5 ms** on CPU and returns `{ probability, topTokens[] }` (top positive contributing n-grams for inline UI highlighting).
   - If Layer 1 passed cleanly AND Layer 2 `probability < 0.35`, resolve immediately as **`ALLOW`** and skip Layer 3 (`status: 'skipped'`).
   - If Layer 2 `probability >= 0.80`, resolve immediately as **`BLOCK`** and skip Layer 3.

3. **Layer 3 — Free LLM Intent Alignment Judge (`src/lib/leash-it/layer3/`):**
   - Invoked ONLY for ambiguous gray-area events (~10% of traffic): Layer 1 flagged (non-blocking) OR Layer 2 `0.35 <= probability < 0.80`.
   - Provider auto-selection: uses `GROQ_API_KEY` (`llama-3.3-70b-versatile`) if set, else `GEMINI_API_KEY` (`gemini-2.5-flash`) if set, else deterministic fallback.
   - Strict `5000ms` timeout and **Zod** validation on returned JSON (`{ decision, riskDelta, explanation }`).
   - **Deterministic Hold Invariant:** Layer 3 may add context or raise risk (`ASK_HUMAN` → `BLOCK`), but a Layer 3 `ALLOW` response MUST NEVER clear a Layer 1 deterministic hold (`l1.status === 'flag'`, such as `.env` reads or near-match package installs) — deterministic holds always reach a human (`ASK_HUMAN`) or escalate to `BLOCK`.
   - **Fail-Closed Rule:** If Layer 3 times out, hits rate limits, lacks an API key, or returns invalid JSON, the engine MUST NOT silently return `ALLOW` if Layer 1 flagged or Layer 2 `probability >= 0.35`; it MUST return `ASK_HUMAN` (or `BLOCK` if composite score ≥ `policy.blockAt`).

---

## 3. Decision & Risk Score Contract

- Composite `riskScore` is an integer in `[0, 100]`.
- Per-agent `AgentPolicy` defines `askAt` and `blockAt` with invariant `0 < askAt < blockAt <= 100`. Default per-agent thresholds: `backend-agent` (`50 / 75`), `frontend-agent` (`45 / 75`), `docs-agent` (`35 / 65`), and strict fallback (`40 / 70`).
- Decision mapping (unless a Layer 1 hard block already forced `BLOCK`):
  - `riskScore >= policy.blockAt` → `BLOCK`
  - `riskScore >= policy.askAt` → `ASK_HUMAN`
  - Otherwise → `ALLOW`
- **Human Override Auditability:** Approving or denying an `ASK_HUMAN` event stamps `humanOverride: 'APPROVED' | 'DENIED'` onto the original audit record without deleting or mutating the original risk trace.
