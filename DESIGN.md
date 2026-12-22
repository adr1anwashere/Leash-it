# Design System — Leash-it

> **Visual World:** Calm Enamel Transit Interlock (`wayfinding-cartography-signage-midnight-transit-diagram`, calibrated to calmer architectural neutrals, 1 secondary color, and dual Light & Dark modes)  
> **Seed Reference:** `seed:217924d2c13be444`

---

## 1. Visual Thesis & Signature Move

Leash-it visualizes multi-agent runtime security as a **calm enamel transit interlock**: three concurrent coding agents (`backend-agent`, `frontend-agent`, `docs-agent`) travel along disciplined 45°/90° tracks through four clearance stations (`L1 Rules` → `L2 Adaption ML` → `L3 LLM Judge` → `Execute`).

- **Cleared lines** express straight through L1 and L2 (bypassing L3 at \$0) to `Execute`.
- **Held lines** pause cleanly at `L3 LLM Judge` (`HOLD · APPROVAL`) until an operator clicks `Approve Once` or `Deny & Lock Agent`.
- **Suspended lines** halt deterministically at `L1` or `L2` (`SUSPENDED`) with dashed unreached track ahead.

The world contributes four things only: **type discipline, calm enamel palette, information density, and the live Transit Interlock diagram**. All navigation, filters, forms, switches, and tables remain standard, high-trust web controls.

---

## 2. Dual-Mode Color Tokens (WCAG AA+ Calibrated)

Exactly **one secondary brand color** (**Slate Cerulean**) carries primary actions, active tabs, active filters, focus rings, and selected trace highlights. Semantic verdict hues appear **strictly** for firewall decisions (`ALLOW`, `ASK_HUMAN`, `BLOCK`).

| Token | Light Mode (Porcelain Enamel) | Dark Mode (Calm Midnight Enamel) | Usage |
| :--- | :--- | :--- | :--- |
| `--bg` | `#F3F5F8` | `#0E1522` | Page canvas |
| `--surface` | `#FFFFFF` | `#141E2F` | Primary panels, headers, cards |
| `--surface-alt` | `#EBF0F5` | `#101928` | Transit diagram band, trace inspector, subheaders |
| `--well` | `#E5EBF2` | `#0A101B` | Shell command wells, inputs, segmented controls |
| `--border` | `#D1DBE5` | `#233249` | `1px` structural dividers |
| `--border-strong` | `#B0C0D1` | `#354A6B` | Outlined buttons, track ticks |
| `--ink` | `#131D2B` | `#ECF1F7` | Primary text & headings |
| `--ink-2` | `#334155` | `#B8C7DA` | Secondary copy & labels (≥ 8.5:1) |
| `--ink-3` | `#475569` | `#94A7BE` | Timestamps, IDs, skipped L3 indicators (≥ 6.1:1) |
| **`--secondary`** | **`#2B6496`** | **`#6AA7DC`** | **Single secondary color:** CTAs, active tabs, links, focus rings |
| `--allow` | `#24725A` | `#55B899` | `ALLOW` verdict & cleared transit lines |
| `--ask` | `#7E4E0E` | `#DEB05B` | `ASK_HUMAN` verdict & held transit lines |
| `--block` | `#AD3342` | `#E07580` | `BLOCK` verdict, suspended lines, flagged payload tokens |

---

## 3. Typography, Spacing & Craft Rules

- **Typography (Three-Voice System):**
  - **Display:** `Bricolage Grotesque` (`700`–`800`, `-0.02em` tracking) for hero headline, section titles, and large UI headings; once-only italic `Instrument Serif` on `"before they run."` in the hero.
  - **Body/UI:** `Geist` (`400`/`500`/`600`) for paragraphs, navigation, buttons, stat labels, layer titles, lane labels, and table headers.
  - **Mono:** `Geist Mono` (`tabular-nums`) strictly for commands, payloads, IDs (`LSH-005`), timestamps, latency/metric values, and code chips. Minimum text size `12px` everywhere.
- **Icons:** Consistent `1.75px`–`2px` stroke inline SVGs across all controls and verdict pills (never Unicode arrows/triangles or emoji). Verdicts pair icon + text + color so status never depends on hue alone.
- **Layout:** Two-route zero-login flow (`/` Landing Page with live Transit Interlock preview → `/console` 4-tab workspace). Non-interrupting helpers like **CLI Hook** use an inline collapsible drawer rather than a blocking modal.
- **Forbidden anti-patterns:** No eyebrows/kickers above headings, no one-sided colored border bars on boxes, no nested card soup, no glowing neon gradients, no fake unlabelled benchmark claims.
