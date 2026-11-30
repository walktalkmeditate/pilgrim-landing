# Walkers Story: All Twelve Chapters. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the other eleven chapters into scroll stories like Sarah's. Each
gets its real streets, every event on the map, its weather and light, and a
phone that shows the right screen on every card.

**Architecture:**
- Plan 1 built the engine: `scripts/walkers/story-page.mjs`,
  `js/walkers-story-core.js`, `js/walkers-story.js` and
  `css/walkers-story.css`.
- Plan 2 built the screen library in `scripts/walkers/screens/`. Chapter
  authors read `docs/walkers/redesign/screens-reference.md` for every screen
  param and `screens.json` key.
- A chapter becomes a story page when `walkers/_src/<slug>/basemap.json`
  exists (`scripts/walkers/build.mjs`). Each chapter task therefore fetches
  the basemap and annotates the chapter in the same commit, so no chapter is
  ever live half-done.
- Tasks 1–3 extend the engine: map events, weather, Honor and Seek on the map,
  live hooks, and the minors deferred from Plan 1. Tasks 4–7 convert the
  chapters in batches. Task 8 is the whole-book pass.

**Tech Stack:** Node 22 ESM build, UMD browser JS, plain `ok()` node tests,
static GitHub Pages. No dependencies.

**Spec:** `docs/superpowers/specs/2026-11-29-walkers-story-redesign-design.md`
covers Stage 3, and Surface 1 for the stage, events, weather, cards and
guards.

## Global Constraints

- **Never edit chapter prose.** The only changes to `walkers/_src/*/chapter.html`
  are `screen="…"` attributes on `<note>`. Content a screen needs goes in
  `walkers/_src/<slug>/screens.json`, and it must come from the chapter's prose
  or `walk.json`. Only two keys are prose-guarded: `home.prose` and `honor.prose`
  quote the chapter line that gives the number, and `js/walkers-story.test.js`
  asserts each quote is in `chapter.html` (and that `honor.prose` agrees with
  `honor.after`). The other keys are checked for shape by
  `scripts/walkers/screens/validate.mjs`; their content is not matched against
  the prose by any test, so review it by hand. `custom` falls back to
  `walk.prompt.custom`, so it is only written when it differs.
- **Every note resolves to a library screen or `screen="none"`.** A note about
  something the library has no screen for (the lock screen, the home-screen
  widget, the Journal, "everywhere in the app") gets `screen="none"`, and the
  phone steps aside.
- **No network at build or page time.** Only `node scripts/walkers/basemap.mjs <slug>`
  touches the network, and only when run by hand. Basemaps are committed.
  The per-chapter budget is **≤ 60 KB** for `basemap.json`.
- **Map data attribution** ("Map data © OpenStreetMap contributors") stays on
  every story page, on the stage and in the close.
- **Never put new code in `css/styles.css` or `js/main.js`.**
- **Each layer stays small.** Every weather layer is under 2 KB of CSS/JS. Under
  reduced motion, every layer is static and every effect shows its finished
  state.
- **The stage, map and phone are `aria-hidden`.** Everything they show is also
  in the text. Without JS, the stage is a static plate with the whole route
  and every event pin.
- **Page weight.** Raise a walker's baseline once, deliberately, in the commit
  that converts it. State the real cost in that commit message. No shared
  page's baseline moves.
- **Phone accuracy rules from Plan 2 still bind:**
  - Every phone string is traced in `ui-strings.json`.
  - Never invent data.
  - Numbers that only the prose carries enter as explicit screen params
    (Rulings E, F, G and I in `screens-reference.md`).
- **The approved look is Sarah's page.** Every chapter matches its quality. The
  user has approved `/walkers/sarah/`.
- **Commits.** Never use `--no-verify`. Every commit message ends with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Subagents use this
  line, not their own model's.
- **The full gate:** run
  `for f in js/*.test.js scripts/walkers/*.test.mjs; do node $f >/dev/null 2>&1 || echo FAIL $f; done`
  plus `node scripts/walkers/build.mjs --check`.

## Review Focus

1. **Long routes.** Tomás walks 19.6 km. Expect the basemap to stay under
   60 KB, the follow camera to stay at ~1.5 km width, the overview to frame
   the whole stage, and the timer to read past 5:00:00 correctly.
2. **Two events in one card.** Walter has three recordings. Ben has a whisper,
   a cairn and a recording. Every event in a card's time span appears on the
   map, and every recording gets its bubble, not only the first one in a
   moment. This is a deferred minor from Plan 1.
3. **en-GB.** Grace's hero meta line, summary date and units follow `en-GB`
   and metric, the way the phone does.
4. **Night pages.** Ben and Daniel walk at night. Expect stars and the real
   moon phase, snow for Ben, and contrast that passes on the dark palette.
5. **Reduced motion, read live.** Toggling the OS setting mid-page switches to
   finished states without a reload. This is a deferred minor from Plan 1.

---

## Shared reference

- **Event schemas** (`walk.json`):
  - `meditations[]`: `{at, seconds, rhythm, guide}`
  - `whispers[]`: `{at, action, energy, clipId, lifetimeDays}`
  - `cairn`: `{at, action: started|added}`
  - `waypoints[]`: `{at, label}`
  - `photos[]`: `{index, lat, lon, time, distanceIntoWalk, …}`
  - `recordings[]`: `{at, seconds, text}`
  - `honor`: `{wayTitle, arrived, routeName, stageLabel}`
  - `seek`: `{arrivals: [seconds]}`
- **Positions** are index-proportional along `walk.route`, using the same `at()`
  as `story-page.mjs`, which matches `prompt-input.mjs`.
- **Glyphs:**
  - Cairns: `assets/traces/cairn-*.svg`.
  - Whispers: the wisp the site already uses. Find it with
    `grep -rn "wisp" js css index.html`.
  - Seek clearings: `assets/walkers/seek-clearing.svg`.
- **Screens:** `docs/walkers/redesign/screens-reference.md` (params,
  `screens.json` keys, rulings) and the gallery
  `docs/walkers/redesign/screen-gallery.html`.
- **Screenshots:** headless Chrome over a node static server, as in Plan 2.
  The DevTools protocol is needed for scroll positions. Look at desktop
  1440×900 and phone 390×844 at the hero, each moment, the summary, the
  letter and the close.
- **Chapter batches:**

  | Task | Chapters | What they exercise |
  |---|---|---|
  | 4 | John, Rosa, Tomás | Honor (shared, own walk, pilgrimage), cairns, a waypoint, keepsakes, a 19.6 km route |
  | 5 | Amara, Maya, Daniel | Seek, meditation, night sky, settings, the kanji |
  | 6 | Ben, Priya, Walter | whispers, cairns, snow, overcast, custom prompts, three recordings |
  | 7 | Elijah, Grace | share journey, photos, reliquary, en-GB, golden light |

---

### Task 1: Every event on the map

**Files:** `scripts/walkers/story-page.mjs`, `js/walkers-story-core.js`,
`js/walkers-story.js`, `css/walkers-story.css`,
`js/walkers-story-core.test.js`, `js/walkers-story.test.js`

**Interfaces:**
- Produces in the core:
  - `meditateSeconds(meditations, t)`, which returns the meditation time
    accrued by `t`
  - `eventsBy(t, events)`, which returns how many events have occurred by `t`
- Produces in the page data: `events: [{kind, at, i, x, y, …}]`.

**Requirements:**
- **Pins.** Each event kind gets a pin, which appears once the time passes it:
  - Meditations: a slow breathing ring in dawn.
  - Whispers: the site's wisp glyph, tinted by `energy` with the Swift
    `borderColor`s that `options.mjs` already uses.
  - Cairn: the `assets/traces/cairn-*` tier image. Use `cairn-small` when
    started and `cairn-medium` when added.
  - Waypoints: a dot with the label in the bubble style.
  - Photos: a small framed thumbnail. There are no real photos, so draw a
    neutral frame tinted with the photo's `dominantColor`.
- **Route segments.** Meditation segments of the walked route draw in dawn,
  as talk segments draw in rust.
- **Phone counters.** The phone's Meditate counter counts during
  meditations, from `meditateSeconds`.
- **Every recording gets its bubble.** A moment that spans several
  recordings shows each recording's bubble in turn, keyed by scroll progress
  through the card. Fix `buildCards` so it no longer attaches only the
  first.
- **The no-JS plate** shows every pin.
- **Tests:**
  - Core: `meditateSeconds` at the edges.
  - `walkers-story.test.js`: for every story page, the pin count equals
    recordings + meditations + whispers + (cairn ? 1 : 0) + waypoints +
    photos. Assert on the built HTML.
  - A Walter-shaped fixture with two recordings in one moment gets two
    bubbles.
- Sarah's page changes only where events she has are concerned. She has
  recordings and no other events, so expect zero visual change there. Prove
  it with before/after screenshots.

- [ ] Write failing tests, implement, run the gate, take screenshots, commit:
  `feat(walkers): every event on the story map`.

### Task 2: Weather and light

**Files:** `css/walkers-story.css`, `scripts/walkers/story-page.mjs`,
`js/walkers-story.js` (only if a layer needs JS), `js/walkers-contrast.test.js`

**Requirements:**
- **Weather layers,** keyed by `weather.condition` and `light`:
  - fog: exists already; keep it.
  - snow: sparse, slow flakes made in CSS.
  - overcast: a flat veil.
  - partly cloudy: slow cloud shadows drifting across the map.
  - clear night: stars, plus the moon in its real phase at the walk's start.
    Reuse the site's moon phase code; find it with `grep -rn "phase" js/moon*.js`.
  - golden: a warm wash.
  - clear day: nothing.
- **Size.** Each layer is under 2 KB, measured gzipped, and the test checks it.
- **Light tints.** Make sure `body.walker-story--{dawn,day,golden,dusk,night}`
  each tint the map and accent. Add `golden` and `dusk` if they are missing.
- **Contrast.** `js/walkers-contrast.test.js` passes on every light's
  palette.
- **Reduced motion.** Every layer is static.
- **Tests:**
  - Each chapter's built page carries exactly the layer class for its
    weather.
  - The layer CSS stays within budget.

- [ ] Write failing tests, implement, run the gate, check screenshots of each
  layer (you can force a layer in a scratch copy of a page), commit:
  `feat(walkers): weather and light on the story map`.

### Task 3: Honor, Seek, live hooks, and the deferred minors

**Files:** `story-page.mjs`, the core, the driver, CSS, `story-cards.mjs`,
`template.mjs` (dates), tests

**Requirements:**
- **Honor.** A second light (stone, softer) walks the same route at the
  sharer's pace.
  - John's sharer arrives later, which `summary honor after:N` will state.
    The light's pace is `total / (total + after*60)` of the walker's, but only
    when the chapter's `screens.json` or note gives `after:`. Otherwise it
    keeps the walker's pace.
  - Rosa walks her own earlier walk.
  - Tomás's pilgrimage stage uses `walk.honor.stageLabel` in the hero meta.
- **Seek.** The clearings (`assets/walkers/seek-clearing.svg`) sit at
  `walk.seek.arrivals` positions and appear as time passes them.
- **Live hooks.** Wire every `data-live` hook the Plan 2 screens emit into
  `js/walkers-story.js`. List them with `grep -o 'data-live="[^"]*"' scripts/walkers/screens/*.mjs | sort -u`.
  The wiring test (`js/walkers-story-wiring.test.js`) must cover each one.
- **Deferred minors from Plan 1:**
  - Non-finite guards in the core: a NaN input gives 0 or the last good
    value, never "NaN".
  - Reduced motion is read live (`matchMedia(...).addEventListener('change')`).
  - Entity decoding in `replyLineRange`.
  - Degenerate water rings (fewer than 3 points) are dropped in
    `basemap.mjs`.
  - `.w-sound` and crossing-link styles exist in `walkers-story.css`.
    Chapters with sound buttons and crossings use them.
  - Dates follow `walk.locale` in the hero meta and in the summary screen.
    Grace is `en-GB`.
  - The HUD clock and the card labels both use H:MM for walks over an hour,
    and m:ss under it. Rule: the HUD keeps m:ss under one hour and moves to
    H:MM:SS past it; cards stay H:MM. Document this in the core.
- **Tests** for each item above.

- [ ] Write failing tests, implement, run the gate, take screenshots, commit
  (one commit per group is fine).

### Tasks 4–7: Convert a batch of chapters

The same steps apply to every chapter in the batch:

- [ ] **Fetch the basemap.** Run `node scripts/walkers/basemap.mjs <slug>`.
  - If it fails on every mirror, wait and retry with backoff. Never commit a
    partial file.
  - If the file is over 60 KB, scale RDP tolerance with route extent in
    `basemap.mjs`, for example `max(1.5, extent / 4000)` m for roads, and drop
    residential ways more than 2 km from the route for very long walks. Test
    any change in `basemap.test.mjs`, and re-check Sarah stays byte-identical.
- [ ] **Place 3–6 labels by hand** in `basemap.json` `labels`. Use the river,
  parks, and streets or landmarks named in the prose, at OSM coordinates. Use
  only names that appear in the chapter or that OSM gives at that spot.
- [ ] **Annotate every `<note>`** with `screen="…"`, using
  `screens-reference.md`. Choose the screen the note's path names. Use
  `screen="none"` where the library has none. Never change any other text in
  `chapter.html`.
- [ ] **Write `screens.json`** for any screen that needs content. Every value
  must come from the prose or `walk.json`. Say in the report where each one
  came from.
- [ ] **Build and check:** run `node scripts/walkers/build.mjs`, then the gate.
  The claims, coverage and crossings guards must pass.
- [ ] **Take screenshots** at desktop and phone width: the hero, each moment,
  the summary, the letter and the close. Fix layout problems: cards over the
  phone, clipped bubbles, labels under cards, an overview that doesn't frame
  the route. Compare against Sarah's quality.
- [ ] **Raise only that page's page-weight baseline** to the measured value,
  and state the cost.
- [ ] **Commit per chapter:** `feat(walkers): <Name>'s walk as a story`.

**Task 4 (John, Rosa, Tomás):**
- Honor everywhere.
  - John: `honor shared`, `summary honor after:9 replies:1`, the stone placed
    (`options stone new`).
  - Rosa: `honor mine`, `options stone new`, `options waypoint` with
    `{"options": {"waypoint": "Grateful"}}` from her prose, and `keepsake
    goshuin ringed nth:270`.
  - Tomás: `honor pilgrimage`, `honor morning`, `keepsake etegami`. He has the
    long route.

**Task 5 (Amara, Maya, Daniel):**
- Amara: `seek duration`, `seek map`, `active seek kanji`, `options
  seek-anew`, `summary seek`.
- Maya: `settings voice-guide:guide-packs`, `meditate`, `meditate options
  rhythm:box`, `meditate options voice:off`, `summary insights`.
- Daniel: night sky, `settings appearance:constellation`, `settings
  practice:celestial-awareness`, `settings practice:auto-play-whispers`,
  `meditate options rhythm:none`, `settings sounds:soundscape` with
  `{"settings": {"soundscape": "evening-crickets"}}`. The lock-screen note
  is `none`.

**Task 6 (Ben, Priya, Walter):**
- Ben: snow and night, `options whisper`, `options stone add` (stones from
  prose or the default), `summary mark`, `custom filled`.
- Priya: the widget note is `none`, `options whisper`, `settings
  voice:auto-transcribe`, End.
- Walter: the Journal note is `none`, `intent`, `active kanji`, three
  recordings, `search …`, `custom filled`, `settings data:view-journey`,
  `settings data:export`.

**Task 7 (Elijah, Grace):**
- Elijah: `summary mark`, `summary elevation`, `share interactive
  expires:<from prose>`, `summary shared expires:<…>`.
- Grace: `settings practice:gather-photos`, `summary reliquary`, `share`,
  `share interactive`, `share trim`, `custom filled`, en-GB, golden light.

### Task 8: The whole book

**Files:** `js/walkers-story.test.js`, `js/page-weight.test.js`,
`docs/walkers/redesign/screen-check.md`

- [ ] Run `walkers-story.test.js` across all twelve built pages. Every
  spec guard must pass:
  - the basemap is in the SVG
  - the route has the walk's point count
  - the pin count is right
  - every card has a library screen id
  - the embedded JSON matches `walk.json`
  - the OSM attribution is present
- [ ] Check that the contents page (`/walkers/`) and the homepage fan still
  link and render correctly.
- [ ] Take desktop and phone screenshots of every chapter at the hero, the
  midpoint, Home and the close. List them in the report.
- [ ] Do a reduced-motion pass and a no-JS pass on two chapters, one night
  and one day.
- [ ] Add each chapter's screens to `screen-check.md`.
- [ ] Commit: `test(walkers): the whole book as stories`.
