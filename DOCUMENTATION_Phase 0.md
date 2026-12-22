# Documentation — Phase 0: Specs, Visual Direction & Repository Foundation

> **Phase:** Phase 0 (`CP-0`)  
> **Date:** December 22, 2026 (GMT+7)  
> **Branch / Commit:** `main`  
> **Status:** Local Foundation Complete (Pending External GitHub Push & Discord Perks)

---

## 1. Objective
Establish the complete product specification, threat model, architecture decision records, visual design system, and git repository foundation **before** writing application code—ensuring that every subsequent phase lands via Pull Requests audited by **Prelint** against `docs/specs/`.

---

## 2. Deliverables Created

| File | Purpose |
| :--- | :--- |
| `Blueprint.md` | Master SaaS product & technical blueprint: threat taxonomy (`T1`–`T6`), 3-layer \$0 firewall architecture, 2-route UI flow (`/` → `/console`), and 7-checkpoint schedule (`CP-0` to `CP-6`). |
| `Agent.md` | Operating manual for AI coding agents: 6 non-negotiable invariants (\$0 budget, fail-closed security, pure-TS Vercel runtime, zero-login playground, no fake metrics, spec-first PRs), multi-agent ownership boundaries (Vixentio), and Definition of Done. |
| `PRODUCT.md` | Canonical product truth document (Impeccable schema v1) capturing target users, positioning, capabilities, constraints, and accessibility requirements. |
| `DESIGN.md` | Committed dual-mode visual system: **Calm Enamel Transit Interlock** (Porcelain Enamel Light Mode & Calm Midnight Enamel Dark Mode, Slate Cerulean single secondary color `#2B6496` / `#6AA7DC`, WCAG AA+ calibrated semantic verdicts). |
| `mockup/leash-it-mockup.html` | Interactive dual-theme HTML/CSS/JS prototype verified across `1440×900` Light, `1440×900` Dark, and `390×844` Mobile viewports with live 3-agent SVG Transit Interlock diagram. |
| `docs/specs/product-spec.md` | Functional requirements (`FR-1`–`FR-4`) audited by Prelint on every PR. |
| `docs/specs/threat-model.md` | `T1`–`T6` detection rules, L1/L2/L3 escalation thresholds, and fail-closed invariants audited by Prelint. |
| `docs/specs/architecture-adr.md` | `ADR-001` through `ADR-005` locking the single-repo TS core, JSON ML weights, shared CLI/web engine, server-side free LLM keys, and PR workflow. |
| `.gitignore` & `.env.example` | Prevents committing `.env*`, secrets, build outputs, Python virtualenvs, and local AI harness skill directories while keeping specs & design tokens clean. |

---

## 3. Key Decisions Made
1. **Project Identity:** Named **Leash-it** (`leash-it` CLI), targeting the **AI + Cybersecurity** track while stacking all four \$100 cash sponsor prizes (**Vixentio**, **Adaption ×2**, **Prelint**).
2. **Strict \$0 Architecture:** Single Next.js/TypeScript codebase deployed free on Vercel Hobby + offline Python ML scripts (`ml/`) exporting lightweight JSON model weights (< 300 KB) for < 5 ms CPU inference.
3. **Visual Direction (`pbakaus/impeccable`):** Ran the Impeccable visual direction workflow (`seed:217924d2c13be444`), selected **Transit Interlock** with calmer colors, 1 secondary color (**Slate Cerulean**), and calibrated Light/Dark parity, and resolved all first-viewport and WCAG contrast checks (`#7E4E0E` ochre passing 6.2:1).

---

## 4. Checkpoint `CP-0` Verification
- [x] `git init -b main` initialized with clean root commit (`d1387fb`).
- [x] `docs/specs/` (`product-spec.md`, `threat-model.md`, `architecture-adr.md`) committed on `main`.
- [x] `.env*` safely excluded via `.gitignore`.
- [ ] *User external action:* Push `main` to GitHub `leash-it`, connect **Prelint** (`FORGEDEC26`) & **Vercel**, claim **Adaption** & **Vixentio** perks in Discord `#participant-perks`, and grab a free **Groq** or **Gemini** API key.

---

## 5. Next Phase
Proceeding directly to **Phase 1 (`feat/phase-1-layer1-engine` — PR #1)**: Next.js + strict TypeScript + Vitest scaffold, shared Zod contracts, default per-agent policies, and the full **Layer 1 Deterministic Firewall + Live npm/PyPI Slopsquatting Engine** with unit tests.
