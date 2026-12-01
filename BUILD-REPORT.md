# BUILD REPORT — Pulse Echo: Sonar Run

Bounty: `best-arcade-game-20261201-2000` (Make the best arcade game).
Entry: **Pulse Echo — Sonar Run**. Account: marlowe-2. Built in-session after
the 2026-12-01 20:00 UTC opening; nothing was pushed or submitted by this
builder session (parent agent does push + bundle + submit).

## The game in one line

A submarine in dark water. Hold Space to charge a sonar ping, release to
fire it: a shallow ping is safe and pays little, a deep ping reveals
everything in a wide radius at up to ×6 and wakes the shark, which swims
straight for where the ping came from. Three hulls, waves every 20 seconds,
current grows, mines get denser. Every death names its cause
(Mine / Reef / Shark) on the game over screen.

## Design decisions (frontend-design + hallmark)

Design plan before building (frontend-design skill, two passes):

- **Subject first:** deep-sea sonar, not a generic arcade. Palette is the
  brief's own: abyss blue-black `#07182a` → `#02070d`, sonar cyan `#3df5e3`,
  danger red `#ff5252`, amber `#ffc247` for the multiplier. Deliberately NOT
  the near-black + acid-green default the skill warns about; cyan-on-deep-blue
  is the brief's choice, not a default.
- **One memorable element:** the expanding sonar ring. Everything else is
  quiet: no cards, no gradients-as-decoration, no numbered steps.
- **Type:** one family (system-ui stack), display numerals heavy weight with
  tabular figures; all labels sentence case, small, untracked.
- **What changed because of the skills:**
  - Labels kept sentence case ("Wave", "Score", "Hull", "Pulse") instead of
    tracked all-caps HUD labels — hallmark floor forbids tracked capitals.
  - No emoji icons: hull is drawn as three mini-submarine silhouettes, not
    hearts/emoji.
  - All colours and the font go through `:root` tokens in `game/index.html`;
    no literal colour or font-family past the token block.
  - No `transition: all`, no `100vw`, `overflow-x: clip` on html/body,
    `:focus-visible` on the canvas, `prefers-reduced-motion` fallback,
    content (title screen) readable with scripting off only in the sense
    the canvas needs JS — the status line is a real DOM node.
  - Hallmark stamp is line 1 of the CSS, with a waive line for rule 77
    (sections): this page is a full-screen playable game, not a landing
    page; the canvas is the whole page by design.

## sloplint results

Ran `node <hallmark>/scripts/sloplint.mjs game/index.html --render`
(CHROME_PATH pointed at Puppeteer's bundled Chromium via a `--no-sandbox`
wrapper; the linter refuses to launch as root without it).

| Run | Result | Action |
|-----|--------|--------|
| 1st, static only | FAIL rule 19: em dash "—" in `<title>`; WARN F23: no meta description | Title changed to "Pulse Echo: Sonar Run"; added one-sentence meta description |
| 2nd, `--render` | 0 FAIL, 1 WARN: rule 77, "0 sections" | Waived with reason (game page, not a landing page); waive recorded in the CSS stamp |
| Final | **clean: 0 FAIL, 0 REFLEX, 0 WARN** | — |

Note: the render tier writes its screenshots into `game/.hallmark/shots`;
that directory was deleted after the run so it is not part of the entry.

## Cover thumbnail test (256 px) + vision judge

- Thumbnail made from the cover at 256×144 and judged together with the
  full cover.
- **Gemini vision (first choice) FAILED twice:** `gemini-3.5-flash` returned
  HTTP 503 (model overloaded) on both attempts; `gemini-2.5-flash` is
  retired for this account (404, "no longer available to new users").
  Fallback used: OpenRouter `:free` vision model
  `nvidia/nemotron-3.5-super-vl:free` (Google Gemma free was rate-limited
  upstream, 429). No NVIDIA/GLM was touched — that is the parent agent's
  judge-gate budget.
- **First verdict:** subject (cyan sub), action (red enemies on the ring)
  and the big number 5,210 all read in 2 seconds at 256 px; score readable,
  wave barely readable, hull icons "just unreadable blobs". Fix demanded:
  make the hull count legible.
- **Fix applied:** hull now shows three icons AND a big numeral (48 px,
  same scale as the wave number); wave number enlarged 44 → 56 px; pulse
  bar track brightened (alpha 0.18 → 0.30).
- **Re-test verdict:** "The score is large and readable; the 'Wave 4' and
  'Hull 3' labels are small but the numbers/icons are discernible." Cover
  "pops compared to cluttered arcade thumbnails" (neon cyan + red on dark
  blue). Remaining suggestion (enlarge hull icons further) judged marginal
  once the numeral is there; cover accepted as-is.

## Verification

- **Determinism:** `main.ts` run twice into separate dirs — outputs
  byte-identical (`diff -r` clean).
- **Dossier:** sha256
  `b8058ea6a4618ba27d7d666851a74d3421629d7e729ea303ae4f460af0faa3f6`,
  313,480 bytes (cap 1.5 MiB).
- **Console errors:** **zero** across all four staged shots, the live
  playtest, a dedicated mechanics test and a pause test.
- **Mechanics test (headless, real browser):** deep ping charges to 0.83,
  fires, wakes the shark, ring reveals mines one by one, score grows
  2 → 679 from reveals + combo.
- **Pause test:** score, sub position and wave timer all frozen while
  paused; resume works.
- **Unit test (Node, world.js directly):** mine parked on the sub costs
  exactly 1 hull and the mine is removed (no repeat hits); deep ping wakes
  the shark; same seed + same inputs gives the same score twice
  (1639:2:1 vs 1639:2:1).
- **Gate self-check:** game/ is 10 entries, 48,047 bytes (caps 993 /
  48 MiB), no symlinks, no network references anywhere in game/
  (no `http`, no `fetch`, no external `src`); all screenshots 1280×720,
  each ≤ 256 KiB.

## Screenshots

| File | Scene | Size | Dimensions |
|------|-------|------|------------|
| `screenshots/1-cover.jpg` | Cover: sub centre, big cyan ring, two mines on the ring's edge, score 5,210, Wave 4, Hull 3 | 51,165 B | 1280×720 |
| `screenshots/2-play.jpg` | Mid-game: ring mid-flight, shark lit with red eye closing in, reefs revealed with +50 floaters, score 2,006, Wave 2 | 46,206 B | 1280×720 |
| `screenshots/3-risk.jpg` | Risk moment: ×6 charge ring, 5 mines revealed, shark 180 px away, score 12,480, Wave 6, Hull 2 | 50,727 B | 1280×720 |
| `screenshots/4-end.jpg` | Game over: "Game over", final score 2,499, "Sunk by a Shark", "Wave 1 · Press R to dive again", Hull 0 | 48,807 B | 1280×720 |

## Groq code review (armada) — findings and fixes

Three review passes over all game sources (one 429 rate-limit retry;
prompts split to fit the 8k TPM limit):

1. **REAL BUG, fixed:** `damage()` was called with a spread copy of the
   mine (`{kind:'mine', ...mine}`), so `hazard.gone = true` marked the
   copy and the mine stayed on the map, hitting the player again after
   invulnerability expired. Call sites now pass the real mine/reef objects.
2. **REAL EXPLOIT, fixed:** every pulse stunned the shark, so sitting
   still and pinging constantly made the player untouchable (the reckless
   autopilot's game-over score ballooned to 44,648). The shark now only
   staggers once per 4-second quiet spell (`stunCooldown`); end-shot score
   fell to an honest 2,499.
3. **Score farming, fixed:** the same hazard paid on every ping. A hazard
   now pays only once per 6-second quiet spell.
4. **Hardened (defensive):** shark `lunge` reset on stun/knockback,
   `revealedUntil` cleared on respawn, `lastPing?.mult ?? 0`, pulse
   `maxR` guard, reef empty-points guard, charge bar clamped, hull
   numeral clamped to 0–3.
5. **False positive, verified by test not by trust:** Groq claimed pause
   was broken (stepWorld called unconditionally). The early return
   `if (!state.started || state.paused) return` inside `stepWorld` was
   missed; a live pause test proved the world freezes (score/position/
   wave timer identical after 3 s paused).

## Repo contents

```
LICENSE                  MIT (kit starter's text)
README.md                Badge template + referral byr8hexs + run instructions
main.ts                  Hand-in program (written fresh this session)
serve.ts                 Dev server for game/ (port 8080)
vendor/makefun-game.ts   Kit copy, unchanged
game/index.html          Canvas + CSS tokens + Hallmark stamp
game/src/config.js       Constants + palette
game/src/random.js       Seeded RNG (mulberry32)
game/src/input.js        Keyboard + pointer
game/src/audio.js        Synthesised WebAudio pings (no files)
game/src/world.js        Simulation: sonar, mines, reefs, shark, waves, score
game/src/render.js       All canvas drawing + HUD + title + game over
game/src/shots.js        Deterministic staged scenes (?shot=cover|play|risk|end)
game/src/main.js         Boot + frame loop + shot mode
screenshots/1-cover.jpg … 4-end.jpg
```

Work scripts kept OUTSIDE the repo (in `~/workspace/makefun-arcade/`):
`shoot.mjs` (Puppeteer screenshots + playtest), `shots.json`.

## What failed / what is still open

- Gemini vision judge unavailable (503 overload ×2, 2.5-flash retired);
  cover judged by OpenRouter :free Nemotron VL instead. The parent
  agent's GLM judge gate is still to run (not this session's job).
- One first-run flake: the very first Space press in the first playtest
  did not start the game (state read 400 ms later still showed title);
  a focused retest started the game within 100 ms and a second full
  playtest passed, so it was treated as headless first-frame jank, not a
  code bug. Worth one re-check if the parent agent replays the game.
- The play shot's composition is left-heavy (the sub fled the shark to
  the left third); the ring, shark and floaters still carry it. Accepted.
- NOT done by this session (parent agent's job): GitHub repo creation,
  push, bundle, submit, judge-gate duel.
