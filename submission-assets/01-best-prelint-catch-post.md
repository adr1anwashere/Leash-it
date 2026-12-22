# Best Prelint Catch — Social Post Pack (\$100 Cash + \$2,000 Prelint Credits)

> **Deadline:** Before **Sunday, Dec 27, 2026 @ 12:00 PM ET** *(Monday, Dec 28 @ 12:00 AM GMT+7)*  
> **Where to Post:** X (Twitter) **or** LinkedIn (posting on both maximizes visibility!)  
> **Required Action:** Attach the screenshot + **tag Prelint** (`@prelint` / LinkedIn Prelint page).

---

## Which Screenshot(s) to Attach
1. **Primary Screenshot (MUST ATTACH):**  
   `submission-assets/prelint-catches/pr2-disagree5-llm-clears-secret-hold.png`  
   *(Shows Prelint's `Disagree #5` catching a real security bypass where an attacker-controlled `userTask` could fool our Layer 3 LLM into returning `ALLOW` and silently clearing Layer 1's deterministic hold on reading `config/billing.env`!)*
2. **Optional 2nd Screenshot (Before → After Proof):**  
   `submission-assets/prelint-catches/pr3-prelint-approved-adaption-verified.jpg`  
   *(Shows Prelint approving our follow-up fix PR #3 after we enforced the deterministic hold invariant, added a regression test, and ingested 194 live Adaption Labs records.)*

---

## Option A — X (Twitter) Post (Concise & Punchy)

```text
Building Leash-it (a $0 runtime firewall for AI coding agents) for #ForgeHacks — and @prelint caught a real security bypass on PR #2 that my unit tests missed:

Our Layer 1 rules held an agent reading `config/billing.env` for human approval.
Because the agent controls `userTask`, a prompt-injected task could trick our Layer 3 LLM judge into returning ALLOW — silently clearing Layer 1's secret hold with zero human review.

@prelint flagged it with a red Disagree + exact exploit walkthrough.
In PR #3 we enforced a hard invariant (Layer 3 can never clear a deterministic Layer 1 hold) + added a regression test -> approved!

Live demo: https://leash-it-zeta.vercel.app/
Repo: https://github.com/adr1anwashere/Leash-it
```

*(Note: Verify Prelint's exact X handle in the ForgeHacks Discord `#participant-perks` before hitting post!)*

---

## Option B — LinkedIn Post (Storytelling Format — Judges Love This!)

```text
What happens when you build a security firewall for AI coding agents — and an AI PR reviewer catches a real bypass in your own firewall?

This week for ForgeHacks December 2026, I built Leash-it (https://leash-it-zeta.vercel.app/), a local-first, $0 3-layer runtime firewall & multi-agent mission control that stops coding agents from leaking secrets, installing slopsquatted packages, or falling for multilingual prompt injections.

On PR #2, Prelint audited my 3-layer engine against our threat model and caught a critical security flaw that my own tests missed:
- Layer 1 correctly flagged an agent trying to read `config/billing.env` for human approval (`ASK_HUMAN`).
- But because the agent supplies its own `userTask`, an attacker could craft a plausible task description that tricks our Layer 3 LLM judge into answering `ALLOW` — silently clearing Layer 1's deterministic hold with no human in the loop.

Prelint flagged it as a red "Disagree", walked through the exact attack path, and recommended making deterministic secret holds non-overridable by an LLM.

In PR #3, I locked down that invariant (Layer 3 can only add context or escalate to BLOCK — never clear a Layer 1 hold), added a regression test reproducing the exact attack, and re-verified with Prelint -> Approved!

Huge shoutout to @Prelint for catching real architectural security bugs before they ever hit `main`.

Live zero-login demo: https://leash-it-zeta.vercel.app/
GitHub: https://github.com/adr1anwashere/Leash-it

#ForgeHacks #AISecurity #Cybersecurity #DevSecOps #AIAgents #Prelint
```
