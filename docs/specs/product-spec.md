# Leash-it — Product Specification

> **Status:** Active Source of Truth (Audited by Prelint on every PR)  
> **Project:** Leash-it — Local-First, \$0 Runtime Firewall & Multi-Agent Mission Control for AI Coding Agents  
> **Track:** ForgeHacks December 2026 (`AI + Cybersecurity`)

---

## 1. Core Functional Requirements

### FR-1: Two-Route Zero-Login Web Experience (`/` and `/console`)
- **Zero Login Invariant:** Both `/` and `/console` MUST load immediately with full interactivity, preloaded multi-agent scenarios, and zero authentication wall or required API key prompt.
- **Route 1 (`/` — Landing Page):**
  - Displays the core headline, 1-sentence value proposition, two clear CTAs (**`Try Live Attack Demo`** routing to `/console?autoplay=true` and **`Open Console`** routing to `/console`), an interactive **Live Interlock Preview** (45°/90° 3-agent transit diagram switching across `Secret Exfil`, `Slopsquat`, and `Chinese Injection`), a 3-layer architectural breakdown (`Layer 1`, `Layer 2`, `Layer 3`), and a 1-line local CLI hook snippet.
  - MUST NOT include fake pricing tables, fake customer logos, or login forms.
- **Route 2 (`/console` — Mission Control Console):**
  - Persistent header with `Home` link, live tabular telemetry (`Inspected`, `Blocked`, `Pending`, `Median ms`, `Cost $0.00`), **Light / Dark** theme toggle, inline collapsible **CLI Hook** configuration panel (NOT a blocking modal), and **`Run 3-Agent Replay`** button.
  - Four URL-synced tabs (`?tab=monitor|inspector|policies|benchmarks`):
    1. **Live Mission Control (`monitor`):** Top **3-Agent Firewall Interlock** SVG diagram (`backend-agent`, `frontend-agent`, `docs-agent` moving across `L1 Rules` → `L2 Adaption ML` → `L3 LLM Judge` → `Execute`), lower split workspace with filterable **Interception Stream** (including inline `Approve Once` / `Deny & Lock Agent` buttons for `ASK_HUMAN` events and immutable human-override audit stamps) and right-side **3-Layer Inspection Trace** drawer.
    2. **Interactive Inspector (`inspector`):** Agent role selector, tool type selector, user task input, payload textarea, 6 one-click preset scenarios, and live `POST /api/inspect` execution rendering composite risk score (`0–100`), verdict pill, matched L1 rules, L2 Adaption ML token highlights, and L3 judge status.
    3. **Agent Policies (`policies`):** Per-agent policy cards (`backend-agent`, `frontend-agent`, `docs-agent`) with accessible toggle switches (`allowShell`, `allowNetwork`, `blockNewPkg`) and risk threshold sliders (`askAt`, `blockAt`) that immediately update active inspection behavior.
    4. **Benchmark & Evals (`benchmarks`):** Reproducible scorecard reading `ml/results/benchmark-summary.json` comparing `Rules-Only`, `LLM-Only`, and `Leash-it 3-Layer` across F1, Attack Recall, False Positive Rate, Median Latency, % LLM Calls Avoided, and Cost/1k Calls (`$0.00`), plus per-threat-class coverage (`T1`–`T6`).

### FR-2: Dual-Mode Visual System (`DESIGN.md`)
- Must support calibrated **Light Mode (Porcelain Enamel)** and **Dark Mode (Calm Midnight Enamel)** with a persistent switcher on both `/` and `/console`.
- Single secondary brand color (**Slate Cerulean**: `#2B6496` Light / `#6AA7DC` Dark); semantic verdict colors (`ALLOW`, `ASK_HUMAN`, `BLOCK`) reserved strictly for firewall states and always paired with an inline SVG icon + text label (never color alone).
- Zero eyebrows/kickers above headings, zero one-sided border bars on boxes, zero Unicode glyphs standing in for icons, minimum text size `12px`, and WCAG AA+ (`≥ 4.5:1`) contrast in both themes.

### FR-3: Local CLI & Coding-Agent Pre-Tool Hook (`cli/leash-it.ts`)
- `leash-it hook` reads Claude Code / Gemini CLI `PreToolUse` JSON from `stdin`, invokes the shared `evaluateToolCall()` engine from `src/lib/leash-it/engine.ts`, writes an append-only audit entry to `~/.leash-it/audit.jsonl`, exits `0` on `ALLOW`, and exits non-zero (`2`) with a structured block reason on `stderr` for `BLOCK` / unapproved `ASK_HUMAN`.
- `leash-it inspect` evaluates a single CLI command/payload directly from flags and prints the 3-layer trace.

### FR-4: No Fabricated Metrics
- Any benchmark numbers displayed before `ml/run_benchmark.py` runs MUST be explicitly marked as a synthetic preview. Final Tab 4 and `README.md` metrics MUST come directly from `ml/results/benchmark-summary.json`.
