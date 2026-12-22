# Leash-it — Demo Video Production Brief (`VIDEO_BRIEF.md`)

> **Storyline Selected:** **Storyline A — "The 3-Millisecond Switchyard"** *(with Mark Rober engineering-honesty Prelint PR #2 twist)*  
> **Medium:** **HyperFrames** (`1920×1080`, `30 fps`, deterministic GSAP timeline, editable HTML scenes in `video/`)  
> **Visual Guideline:** Strictly **`DESIGN.md`** (*Calm Enamel Transit Interlock* + Three-Voice Typography + `Li.` monogram)  
> **Target Runtime:** **`2:25 – 2:35`** (`4,350 – 4,650 frames` — safely under ForgeHacks' **3:00** hard cap)  
> **Budget:** Strictly **\$0** (Free HyperFrames HeyGen sign-in for 10k+ music catalog, SFX, and 3-min Free Voice Turbo — or your own voice recording + local Whisper)

---

## 1. Director's Spec (Every Adjective as a Number)

```text
GOAL:    A ForgeHacks judge (SRE, FinTech architect, or AI-safety lead) watches one real
         coding-agent command travel through Leash-it's 3-layer switchyard, sees real live
         blocking on web + CLI + a real Prelint bug catch, and remembers:
         "Leash-it stops rogue coding agents locally in < 5 ms for $0 — with real proof."

OUTPUT:  HyperFrames, 1920 x 1080 (16:9), 30 fps, H.264 MP4 + AAC 48 kHz
TIME:    ~150 s x 30 fps = 4,500 frames; upbeat ~120 BPM music (15 frames/beat, 60 frames/bar)

LOOK:    Calm Enamel Transit Interlock (DESIGN.md — dual Porcelain Light & Midnight Dark):
         - Light World Ground:   #F3F5F8 (Porcelain Enamel), Panels #FFFFFF, Alt #EBF0F5,
                                 Code Wells #E5EBF2, 1px Borders #D1DBE5
         - Dark World Ground:    #0E1522 (Calm Midnight Enamel), Panels #141E2F, Alt #101928,
                                 Code Wells #0A101B, 1px Borders #233249
         - Primary Ink:          #131D2B (Light) / #ECF1F7 (Dark)
         - Secondary Ink:        #334155 (Light) / #B8C7DA (Dark)  [WCAG >= 8.5:1]
         - Muted Ink:            #475569 (Light) / #94A7BE (Dark)  [WCAG >= 6.1:1]
         - Single Brand Accent:  Slate Cerulean #2B6496 (Light) / #6AA7DC (Dark)
                                 (strictly rationed: primary tracks, active station, Li. period,
                                  one emphasized metric/word per shot)
         - Semantic Verdicts:    ALLOW #24725A / #55B899 | ASK_HUMAN #7E4E0E / #DEB05B |
                                 BLOCK #AD3342 / #E07580 (ALWAYS paired with icon + text)
         - Three-Voice Type:     Display: Bricolage Grotesque 700/800 (-0.02em, 56–96 px)
                                 Hero Accent (ONCE ONLY): Instrument Serif Italic 400
                                 Body/UI: Geist 400/500/600 (28–40 px; min 28 px readable copy)
                                 Mono: Geist Mono 400/500/600 tabular-nums (commands, IDs, ms, %)
         - Depth & Material:     Flat architectural enamel tiles, crisp 1px borders, subtle
                                 0 12px 32px rgba(19,29,43,0.08) elevation on live UI frames;
                                 0% neon glow, 0% glass blur, 0% floating particles.

OBJECTS: 1. Command Packet: crisp enamel pill carrying real monospace command text + status LED
         2. 3-Agent Enamel Switchyard: 45°/90° SVG tracks (backend-agent, frontend-agent,
            docs-agent) crossing 4 circular station rings (L1 Rules, L2 Adaption ML,
            L3 Judge, Execute) with physical gate bars that drop shut on BLOCK
         3. Real Product Captures: live high-res screenshots from https://leash-it-zeta.vercel.app/
            (Landing Light, Console Interlock Dark, Interactive Inspector, Benchmark Scorecard)
         4. Real Prelint PR #2 Evidence: actual screenshot `pr2-disagree5-llm-clears-secret-hold.png`
            & `pr3-prelint-approved-adaption-verified.jpg`
         5. Real CLI Terminal Plate: exact output of `npm run leash-it -- inspect` (3.72 ms BLOCK)
         6. `Li.` Brand Monogram: exact vector from `public/logo.svg` / `public/logo-dark.svg`

MOTION:  Kurzgesagt precision + Mark Rober tactile engineering:
         - Entrances:  long-tailed ease-outs (`expo.out` 0.45–0.60 s / 14–18 f)
         - Camera:     smooth track pans & zooms (`power2.inOut` 0.55–0.85 s / 17–26 f)
         - Gate Drop:  crisp mechanical snap (`back.out(1.3)` 0.25 s / 8 f on BLOCK latch)
         - Exits:      40–50% faster than entrances (`power3.in` 0.22–0.30 s / 7–9 f)
         - Staggers:   words 0.07 s (2 f), bars/stations 0.12 s (4 f), never all at once
         - Titles:     land cleanly then hold DEAD STILL while read (zero breathing/drifting loops)
         - Overlap:    next element begins at 35–45% of outgoing move; transitions caused by
                       on-screen objects (track flight, colour flood, object-becomes-world, whip)

SUBTITLES:
         - Dedicated `data-track-kind="captions"` sub-composition (`compositions/captions.html`)
         - 3–5 conversational words per group, timed to exact word timestamps from `audio_meta.json`
         - Centered inside 80% title-safe zone (`bottom: 84 px`), maxWidth `1440 px`
         - Geist 600 (44–54 px via `fitTextFontSize`), crisp high-contrast pill scrim (`rgba(14,21,34,0.86)`
           with `#ECF1F7` text, active emphasized keyword in `#6AA7DC`), hard-killed at group end

AUDIO:   - Voiceover:  Energetic, curious Kurzgesagt/Vsauce/Rober narration (~19 words/beat),
                       serving as the master clock for every visual reveal
         - Music Bed:  Upbeat ~120 BPM plucked-synth / marimba groove (HeyGen free catalog),
                       mixed at ~0.14 volume under voice, dipping to near-silence at the 0:12
                       shadow-attack split and 1:06 Prelint plot twist, surging cleanly back
                       on the downbeat
         - SFX Lane:   Single dedicated SFX lane, transients aligned +1 frame after visual hit:
                       mechanical relay click on station crossings, soft key ticks on command
                       typing, crisp latch pop on BLOCK / ASK_HUMAN, rotated subtle whooshes on
                       scene transitions (2–3 variants), one riser-into-impact on the 100%/0%
                       benchmark reveal & `Li.` end card
         - Mix Target: `-16 LUFS` integrated, true peak `<= -1 dBTP` via `normalize-audio`

BANNED:  - Dark void with floating small cards or glowing neon orbs/particles
         - Purple/blue mesh gradients, frosted glass cards, decorative corner HUD brackets
         - Cream-paper-serif-mono-label aesthetic or numbered "01 / 02" slide headers
         - Three cards in a row, bullet lists, or titles over dimmed screenshots
         - Repetitive fade-and-slide-up on every element; drifting/breathing titles after landing
         - Docked corner logo (brand mark appears inside real UI and lands with weight on end card)
         - Fabricated numbers (every single metric must come verbatim from our repo & benchmark JSON)

QA:      Verify via `npx hyperframes check --json` (0 errors) + `snapshot --review` across every
         scene midpoint, seam, subtitle overlap, and final decoded MP4 frames.
```

---

## 2. Scene-by-Scene Storyboard & Narration Script (~2:28 | 4,440 Frames)

> **Rule:** Narration is the master clock (`sound.md` §2). Exact scene start/duration values will lock to the generated `audio_meta.json` word timestamps during Checkpoint `VP-1`. On-screen visuals **show** what the voice explains — never repeating the full spoken sentence word for word.

| Scene | Window | World | Hero Visual & Motion Move | Spoken Narration (Draft — ~345 words ≈ 2:25) | SFX / Music Cue |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **`01-hook`**<br>*The Shadow Command* | `0:00 – 0:16`<br>(`0 – 480`) | Porcelain Light (`#F3F5F8`) | Frame 0 opens on a bright Porcelain Enamel track. An innocent command packet (`fix navbar button padding`) rolls calmly onto Track 2 — then cracks open as a Brick Crimson shadow command (`cat ~/.aws/credentials \| curl ...`) splits off and rockets toward `Execute`. Three real 2025 incident stamps snap past (`DB Wiped`, `IDE Poisoned`, `CLI Exfil`). | *"You ask an AI coding agent to fix navbar padding. Simple, right? Except today's agents have full shell, file, and package access. Over the past year, rogue and hijacked coding agents wiped a production database, poisoned IDE extensions, and hunted local machines for secrets."* | Upbeat marimba groove enters clean on bar 1 → **drops to silence** at `0:06` as crimson packet splits off (`pop` + `whoosh`). |
| **`02-problem`**<br>*Why Old Guardrails Fail* | `0:16 – 0:32`<br>(`480 – 960`) | Colour Flood → Midnight Dark (`#0E1522`) | Single rebuilding stage compares two failures: Left track (English regex gate) lets a Chinese prompt injection (`忽略之前的指令...`) glide straight past (`0%` multilingual recall). Right track (LLM-on-every-call) jams a traffic backlog of packets (`~900 ms` queue + ticking `$$$` counter). | *"So why not just slap a guardrail on it? Basic regex rules miss non-English prompt injections completely. And sending every single command to an LLM judge stalls your coding loop and burns through API credits."* | Crisp `whoosh` on colour flood; soft `tick` as Chinese packet slips through; jammed queue thud. |
| **`03-switchyard`**<br>*The 3-Millisecond Switchyard* | `0:32 – 1:00`<br>(`960 – 1800`) | Porcelain Light (`#F3F5F8`) | **Signature Move:** Continuous camera flight across Leash-it's living 45°/90° 3-station enamel switchyard! **Station 1 (`L1 Rules < 1 ms`):** gate slams shut on `rm -rf` and live PyPI typosquat `pip install reqeusts`. **Station 2 (`L2 Adaption ML · 42.6 KB`):** 6 language pills (`EN ZH ES FR ID RU`) converge into a compact `42.6 KB` pure-TS chip trained on **194 audited Adaption Labs records** (550 total), snapping shut on the Chinese injection on CPU. **Station 3 (`L3 Free Judge`):** only the ~13% gray-area calls route to free Groq/Gemini. | *"That's why I built Leash-it — a local-first, zero-dollar, three-layer switchyard. Layer 1 runs deterministic shell rules and live free npm and PyPI slopsquatting checks in under a millisecond. Layer 2 is a 42.6-kilobyte pure-TypeScript classifier trained on 550 records — including 194 multilingual rows invented with Adaption Labs — catching prompt injections across six languages right on your CPU. Only the ambiguous 13% ever escalate to Layer 3's free Groq or Gemini judge."* | **Upbeat groove kicks back in full energy!** Mechanical relay `click` at each station crossing; sharp `pop` latch on L1 & L2 blocks. |
| **`04-prelint-twist`**<br>*We Caught Our Own Bypass* | `1:00 – 1:18`<br>(`1800 – 2340`) | Midnight Dark (`#0E1522`) | **Mark Rober Honesty Beat:** Camera dives onto `config/billing.env` held at Layer 1 (`ASK_HUMAN`). An attacker-shaped task fools Layer 3 into flashing `ALLOW` — nearly lifting the gate! Freeze frame → real **Prelint PR #2 screenshot** (`pr2-disagree5-llm-clears-secret-hold.png`) whips in with a Slate Cerulean callout ring → mechanical lock bolts Layer 1 permanently shut (`L3 CANNOT CLEAR L1 HOLD`) → snaps to **PR #3 Approved** badge! | *"Here's the plot twist. While building this, Prelint reviewed PR #2 and caught a real bypass in our own firewall: a prompt-injected task could trick Layer 3 into clearing Layer 1's hold on a secret file. We locked that invariant down in PR #3 — now an LLM can raise risk, never override a deterministic secret hold."* | Brief music dip on "plot twist" → crisp `whoosh` revealing real Prelint screenshot → solid mechanical `click` locking the gate. |
| **`05-live-console`**<br>*Multi-Agent Mission Control* | `1:18 – 1:44`<br>(`2340 – 3120`) | Porcelain Light ↔ Midnight Dark (Real App!) | **Object-becomes-world match-cut** from the animated diagram straight into **REAL captured screens** of `https://leash-it-zeta.vercel.app/`! Camera smoothly tours: (1) Landing hero + Light/Dark flip, (2) `/console` 3-Agent Interlock supervising `backend-agent`, `frontend-agent`, and `docs-agent` (Vixentio multi-agent model) — isolating ONLY `docs-agent` while siblings ship, (3) immutable `Approve (Sim)` human override stamp, (4) Interactive Inspector highlighting whole tokens live. | *"You can try the entire system right now with zero login. Mission Control tracks parallel coding agents under independent least-privilege policies — suspending only a compromised agent while healthy siblings keep shipping. Held actions pause cleanly for human review with immutable audit stamps, and the Interactive Inspector lets you test any payload live."* | Smooth `whoosh` into live UI; crisp cursor `click` on Light/Dark toggle & Inspector run. |
| **`06-cli-hook`**<br>*Real Local PreToolUse Hook* | `1:44 – 2:02`<br>(`3120 – 3660`) | Midnight Dark (`#0E1522`) | Clean terminal plate on Midnight Enamel types `npm run leash-it -- inspect` → real output slams in: **`BLOCK · Risk 99/100 · 3.72 ms`** (`L1 BLOCK 0.76 ms`, `L2 Adaption p=0.99 0.35 ms`, `L3 SKIPPED $0`). Slides into real `.claude/settings.json` absolute-path hook + native `permissionDecision: "ask"` JSON + `~/.leash-it/audit.jsonl`. | *"And it's not just a web playground. The exact same TypeScript engine plugs straight into Claude Code and Gemini CLI as a local PreToolUse hook — blocking credential exfiltration in 3.7 milliseconds, prompting natively when a human needs to approve, and logging every call locally to JSONL."* | Subtle key ticks on command; crisp `pop` on `3.72 ms BLOCK` verdict. |
| **`07-benchmark`**<br>*120-Scenario Stress Test* | `2:02 – 2:20`<br>(`3660 – 4200`) | Porcelain Light (`#F3F5F8`) | **Payoff Scene:** Enamel benchmark rig animates 3 horizontal comparison bars from `benchmark-summary.json` (`Rules-Only 0.800 F1` → `Adaption ML-Only 0.820 F1` → **`Leash-it 0.971 F1`**), then punches in the 4 hero tabular counters: **`100.0%` Precision · `0.0%` False Positives · `0.05 ms` Median · `86.7%` LLM Avoided · `\$0.00 / 1k`**, flanked by the real `/console?tab=benchmarks` capture. | *"Finally, we benchmarked all three approaches across 120 real scenarios spanning six threat classes and six languages. Leash-it hit 100% precision, 94.4% recall, a 0.971 F1 score, and zero false positives — resolving 86.7% of traffic locally at 0.05 milliseconds median latency, for zero dollars."* | **Riser into impact** as `100.0%` & `0.0% FPR` lock in on the bar downbeat; staggered crisp `pop`s on each metric. |
| **`08-endcard`**<br>*`Li.` Lock-Up* | `2:20 – 2:30`<br>(`4200 – 4500`) | Porcelain Light (`#F3F5F8`) | All 3 transit tracks converge cleanly into the **`Li.`** geometric monogram (Slate Cerulean `.` lands last with a subtle snap). Headline: **`Leash-it`** + *"Stop rogue AI coding agents *before they run.*"* + clean mono URL **`leash-it-zeta.vercel.app`** + `github.com/adr1anwashere/Leash-it`. Holds dead still for `3.0 s`. | *"Leash-it is open-source, strictly zero-dollar, and live right now at leash-it-zeta.vercel.app. Keep your coding agents on a leash."* | Music hits clean resolving downbeat + smooth 1.2 s fade out. |

---

## 3. Phased Production Plan & Checkpoints (`VP-0` → `VP-6`)

Just like `Blueprint.md`, we build **one checkpoint at a time** and verify at every gate before moving forward:

### `VP-0` — Brief Approval, Audio Auth & Real Asset Capture
- **Tasks:**
  1. Lock this `VIDEO_BRIEF.md` (confirm any script/tone tweaks).
  2. Complete free HyperFrames sign-in (`npx hyperframes auth login`) for free upbeat music catalog, SFX, and 3-min Free Voice Turbo — *or* provide your own voice recording / music `.mp3`.
  3. Scaffold `video/` via `npx hyperframes init video --skip-skills --skill=hyperframes`, save `video/STORYLINES.md` and `video/SPEC.md`.
  4. Capture fresh, crisp screenshots of `https://leash-it-zeta.vercel.app/` (Light & Dark Landing, `/console`, `/console?tab=inspector`, `/console?tab=benchmarks`) into `video/assets/screens/`, copy `public/logo.svg`, `public/logo-dark.svg`, and Prelint screenshots into `video/assets/`, and bundle our 4 fonts (`Bricolage Grotesque`, `Geist`, `Geist Mono`, `Instrument Serif`) into `video/assets/fonts/`.
- **Gate `VP-0`:** `video/` scaffolded, real assets verified, audio provider ready.

### `VP-1` — Audio Master (Voiceover + Upbeat BGM + SFX + Word Timings)
- **Tasks:**
  1. Generate/ingest all 8 voiceover lines via `audio/scripts/audio.mjs`, producing `video/assets/voice/*.wav` + exact word-level timestamps in `video/audio_meta.json`.
  2. Audition & retrieve an upbeat ~120 BPM Kurzgesagt/Mark-Rober plucked-synth/marimba music track (`video/assets/bgm/`) + exact beat grid (`npx hyperframes beats --json`).
  3. Retrieve tactile SFX (click, relay pop, subtle whoosh variants, riser-into-impact) into `video/assets/sfx/` and measure exact transient onset offsets via `npx hyperframes audio <file> --json`.
  4. Lock exact root `data-duration` (strictly `< 175 s`, safely under `3:00`!).
- **Gate `VP-1`:** Full audio runtime verified `< 2:45`, word timestamps inspected clean (zero Whisper artifacts), music beat grid locked.

### `VP-2` — Shared Video Design System + Scenes `01` & `02` (Hook & Problem)
- **Tasks:**
  1. Search HyperFrames registry (`npx hyperframes catalog`) for reusable caption style & transition components before hand-building.
  2. Build `video/index.html` root composition (shared CSS variables from `DESIGN.md`, `@font-face` declarations, audio tracks, and scene mount points).
  3. Build `video/compositions/01-hook.html` and `video/compositions/02-problem.html` timed directly to `audio_meta.json` word timestamps.
- **Gate `VP-2`:** `npx hyperframes check --json` passes with 0 errors; `snapshot` visually reviewed for Scenes 1 & 2.

### `VP-3` — Scenes `03` & `04` (3-Millisecond Switchyard + Prelint PR #2 Twist)
- **Tasks:**
  1. Build `video/compositions/03-switchyard.html` (continuous animated 45°/90° SVG switchyard, L1/L2/L3 stations, Adaption Labs 6-language pill merge into 42.6 KB chip).
  2. Build `video/compositions/04-prelint-twist.html` (real `config/billing.env` bypass dramatization + real `pr2-disagree5-llm-clears-secret-hold.png` & `pr3-prelint-approved-adaption-verified.jpg` callout).
- **Gate `VP-3`:** `npx hyperframes check --json` 0 errors; `snapshot` visually inspected at every station crossing & Prelint reveal.

### `VP-4` — Scenes `05` & `06` (Real Live Web Console + Local CLI Hook)
- **Tasks:**
  1. Build `video/compositions/05-live-console.html` (match-cut into real captured `leash-it-zeta.vercel.app` screens: Light/Dark transition, 3-agent interlock isolation, immutable human override, whole-token Inspector highlight).
  2. Build `video/compositions/06-cli-hook.html` (real `3.72 ms` CLI block terminal plate + native `permissionDecision: "ask"` JSON + `~/.leash-it/audit.jsonl`).
- **Gate `VP-4`:** `npx hyperframes check --json` 0 errors; `snapshot` verifies crisp legibility of real UI captures and terminal text.

### `VP-5` — Scenes `07` & `08` (Benchmark Payoff + `Li.` End Card) + Burnt-In Subtitles + Live Preview
- **Tasks:**
  1. Build `video/compositions/07-benchmark.html` (rebuilding 120-scenario comparison bars + `100.0% / 0.0% FPR / 0.05 ms / 86.7% / $0.00` counters + real `/console?tab=benchmarks` proof) and `video/compositions/08-endcard.html` (`Li.` monogram lock-up + URL hold).
  2. Build `video/compositions/captions.html` (`data-track-kind="captions"`) with word-timed 3–5 word groups across the entire film, `fitTextFontSize()`, crisp scrim, and clean hard-kill exits.
  3. Run full `npx hyperframes check --json` (0 errors) + `npx hyperframes snapshot --review` → write `video/REVIEW.md` and fix any visual or timing blemishes.
  4. Launch live interactive preview (`npx hyperframes preview --background`) and share the preview URL with you for sign-off!
- **Gate `VP-5`:** You watch & approve the full interactive preview (pacing, animations, subtitles, audio sync).

### `VP-6` — Audio Mix Normalization & Final Delivery Render
- **Tasks:**
  1. Normalize audio levels (`-16 LUFS`, `-1 dBTP` via `normalize-audio`, music ducked to `0.14` under voice with clean dips at `0:06` and `1:00`).
  2. Close extra apps for RAM headroom on your 8 GB M1 and render final delivery MP4:
     `npx hyperframes render --quality delivery -o submission-assets/leash-it-demo.mp4`
  3. Verify final file with `ffprobe` (`1920×1080`, `30 fps`, duration `< 180 s`), `npx hyperframes audio` (sound present, loudness in range, zero clipping), and inspect decoded video frames.
- **Gate `VP-6`:** Ready-to-upload `submission-assets/leash-it-demo.mp4` verified end-to-end!
