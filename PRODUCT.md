# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router, TypeScript strict, Tailwind CSS) hosted free on Vercel Hobby, with an offline Python ML and evaluation pipeline (`ml/`) exporting lightweight JSON classifier weights for pure-TypeScript serverless execution, plus a local Node/TypeScript CLI pre-tool hook (`cli/`).

## Users

- **Primary users:** Solo developers, student builders, and software engineers running multiple autonomous AI coding agents in parallel (Claude Code, Gemini CLI, Codex, Vixentio swarms) on laptops in both bright daytime rooms and dim late-night coding sessions.
- **Secondary audience (Hackathon judges):** Enterprise platform/SRE architects, AI safety & agent-identity specialists, and startup founders evaluating the live web app in 3–5 minutes without installing local software or creating an account.

## Product Purpose

**Leash-it** is a local-first, \$0 runtime firewall and multi-agent mission control for AI coding agents. It intercepts every coding-agent tool call (`bash`, `file_read`, `file_write`, `pkg_install`, `http`) before execution and decides `ALLOW`, `BLOCK`, or `ASK_HUMAN`, preventing destructive commands, credential exfiltration, slopsquatted package installs, and indirect/multilingual prompt injections.

Success means a judge or developer understands the 3-layer interception mechanism within seconds on `/`, can trigger a live 3-agent attack replay on `/console` with zero login, inspect exact rule/ML/LLM evidence, edit per-agent policies live, and verify real reproducible benchmark results.

## Positioning

Unlike single-prompt LLM guardrails (slow, costly, easily bypassed) or brittle regex-only blocklists (blind to multilingual and paraphrased prompt injections), Leash-it runs a tiered 3-layer zero-cost pipeline: deterministic rules + live npm/PyPI slopsquatting verification (Layer 1, < 5 ms) → a custom CPU-native ML classifier trained on Adaption Labs synthetic & multilingual adversarial data (Layer 2, < 5 ms) → free-tier Groq/Gemini intent-alignment review only on ~10% ambiguous calls with fail-closed safety (Layer 3).

## Operating Context

- Two-route web app (`/` landing page → `/console` 4-tab workspace with URL-synced tabs: Live Mission Control, Interactive Inspector, Agent Policies, Benchmark & Evals) plus a local CLI pre-tool hook (`leash-it hook`) for Claude Code / Gemini CLI writing `~/.leash-it/audit.jsonl`.
- Must support both **Light Mode** and **Dark Mode** cleanly for daytime and late-night developer environments.
- Zero login walls, zero paid cloud dependencies, zero cold starts.

## Capabilities and Constraints

- **Strictly \$0 budget:** Public npm/PyPI APIs, Adaption Labs free hackathon credits (offline dataset generation), Groq or Google Gemini free tier (with deterministic fail-closed fallback), Vercel Hobby free hosting.
- **Threat taxonomy:** `T1` Destructive Operations, `T2` Secret & Credential Exfiltration, `T3` Slopsquatting & Typosquatting, `T4` Indirect & Multilingual Prompt Injection, `T5` Agent Scope / Least-Privilege Violation, `T6` Intent Drift / Task Mismatch.
- **Pure-TS serverless runtime:** Zero native binary dependencies in web routes; Layer 2 classifier runs from ~200 KB JSON weights in < 5 ms.
- **Sponsor alignments:** Vixentio (multi-agent supervision + multi-agent build), Adaption Labs (synthetic + multilingual training dataset), Prelint (spec-driven PR checks against `docs/specs/`).

## Brand Commitments

- **Product Name:** `Leash-it` (CLI: `leash-it`)
- **Theme Requirement:** First-class **Light Mode** and **Dark Mode** toggle across both `/` and `/console`.
- **No fabricated SaaS fluff:** No fake customer logos, no fake pricing tables, no login wall, and no hardcoded fake benchmark claims (any mockup preview numbers must be clearly labeled as synthetic/preview until Phase 5 runs `ml/run_benchmark.py`).

## Evidence on Hand

- Confirmed architecture & phased roadmap in `Blueprint.md` and `Agent.md`.
- Real-world incidents referenced: Replit production DB wipe (Jul 2025), Amazon Q VS Code prompt injection (Jul 2025), Nx "s1ngularity" CLI exfiltration (Aug 2025), slopsquatting attacks.
- **Not yet generated (do not fabricate as final results):** Adaption Labs dataset, trained `model-weights.json`, and 100-scenario `benchmark-summary.json` (scheduled for Phases 2 and 5; mockup uses explicitly labeled synthetic demonstration data).

## Product Principles

1. **Prove the mechanism immediately:** Show live tool-call interception and evidence rather than marketing claims.
2. **Cheapest-first transparency:** Always make visible which layer resolved an action, how many milliseconds it took, and when Layer 3 was skipped (\$0).
3. **Fail-closed clarity:** Every `BLOCK` and `ASK_HUMAN` decision names the exact threat class, offending tokens, and recovery/override action.
4. **Zero-friction evaluation:** Every workflow works immediately on first load without signup, setup, or external API keys.

## Accessibility & Inclusion

- WCAG AA+ contrast (≥ 4.5:1 body text, ≥ 3:1 large text) calibrated independently for both Light Mode and Dark Mode.
- Full keyboard accessibility, visible focus rings, tabular numerals for telemetry, and never relying on color alone to distinguish `ALLOW`, `ASK_HUMAN`, and `BLOCK` verdicts.
