# Walkers Story: The Index as a Year of Plates. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `/walkers` as the approved "year of plates". There are
twelve cards in month order. Each card shows the walker's real route over a
faint crop of their own streets, then the month, the sentence, the first
line and a detail line.

**Architecture:**
- A new `scripts/walkers/plates.mjs` turns each chapter's committed
  `basemap.json` and `walk.json` into a small 4:3 SVG plate. It reprojects to
  the plate, clips to the plate box, and simplifies at 0.6 px. It never
  touches the network.
- `scripts/walkers/contents.mjs` renders the new page.
- The browser script `js/walkers-index.js` keeps its two state jobs: the
  "this month" plate (by local date) and "read" seals (from localStorage,
  never sent). It drops the crossing threads.
- The page gets its own stylesheet, `css/walkers-index.css`, rewritten. It
  stops loading `css/walkers.css`, `css/styles.css`, `js/main.js` and
  `js/moon.js`, like the story pages. It becomes one dark design.

**Tech Stack:** Node 22 ESM build, UMD browser JS, plain `ok()` node tests,
static GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-11-29-walkers-story-redesign-design.md`.
This plan covers "Surface 2: the contents page" and Stage 4. The approved
mockup is `docs/walkers/redesign/index-mockup.html` (generator:
`docs/walkers/redesign/index-mockup-generator.mjs`). Open it in a browser.

## Global Constraints

- **Weight:** the built `walkers/index.html` is **≤ 160 KB raw**, and its gz
  page-weight baseline is pinned in `js/page-weight.test.js`. The mockup's
  inline maps weigh 2 MB. That is the failure to avoid.
- **No network** at build or page time. Plates come only from committed
  `basemap.json`.
- **No new code** in `css/styles.css` or `js/main.js`. Index styles go in
  `css/walkers-index.css`. Do not put index-plate CSS in
  `css/walkers-story.css`.
- **Keep what the page already promises:**
  - the title, description, canonical, OG/Twitter tags and JSON-LD
  - the `walkers-index-open` Umami event on each chapter link
  - the store badges with `data-umami-event` and
    `data-umami-event-placement="walkers-index"`
  - the almanac footer and its `footer-instrument-*` events
  - "← pilgrimapp.org" as the back link
- **No underlines.** Hover and focus are shown by lift, border tint and
  route redraw. All of it is off under reduced motion.
- **Read state is private.** It lives in localStorage, is never sent, and
  the page renders correctly when storage is blocked.
- **No pulse and no moving dot** on "this month" (the user decided this for the
  homepage fan; the same rule holds here).
- **Never use `--no-verify`.** Every commit ends with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- **The full gate:**
  `for f in js/*.test.js scripts/walkers/*.test.mjs; do node $f >/dev/null 2>&1 || echo FAIL $f; done`
  plus `node scripts/walkers/build.mjs --check`.

## Review Focus

1. **Tomás's long route** keeps only major roads, rivers and water on its
   plate, so it stays legible, and its route is centred.
2. **A plate frame wider than the basemap.** Where the 4:3 frame would pass the
   basemap's coverage, frame the plate inside the coverage. Don't show an
   empty margin; the mockup did this and the spec calls it out.
3. **Blocked or corrupt localStorage.** No seals show, nothing throws, and
   "this month" still works.
4. **The page with JS off.** All twelve plates show as plain links. No plate
   is hidden, and no seal shows.
5. **Narrow phones (360–390 px).** One column of plates. The cover stacks,
   and no text overflows.

---

### Task 1: Plates from basemaps

**Files:** create `scripts/walkers/plates.mjs` and `scripts/walkers/plates.test.mjs`.

**Interfaces:**
- Produces `renderPlateSvg(walk, basemap, { w = 400, h = 300 })`. It returns
  `{ svg, bytes }`. `svg` is an `<svg viewBox="0 0 400 300">` string with:
  - `<g class="bm">` holding paths classed `wa` (water), `rv` (rivers and
    streams), `mj` (major roads), `rs` (residential) and `ft` (footpaths)
  - the route as `<path class="glow">` and
    `<path class="rt" pathLength="1">`
  - a start dot `<circle class="st">`
- Produces `PLATE_TINTS` (twelve month tints, from the mockup generator) and
  `PLATE_GROUNDS` (by `light`).

**Requirements:**
- Project with `projector(basemap.origin)` from `basemap.mjs` (metres). Fit
  the route's bounds into the plate with 22% padding and centre it.
- If the padded 4:3 frame would extend past the basemap's coverage, shrink
  it toward the route until it fits. The coverage is the bounds of the
  basemap's own geometry. The route must stay fully inside the frame, so if
  coverage is smaller than the route, the route wins.
- Clip every basemap path to the plate box plus a 4 px margin. Drop paths
  wholly outside. Simplify at 0.6 px with `rdp` from `basemap.mjs`.
- **Long routes** (extent over 6 km, which is Tomás) keep only `mj`, `rv` and
  `wa`.
- Round coordinates to 1 decimal place.
- **Budget:** at most 9 KB of SVG per plate, so twelve plates fit well
  inside the 160 KB page.
- Output must be deterministic.

**Tests (`plates.test.mjs`), run on every chapter's real `basemap.json` and
`walk.json`:**
- No coordinate falls outside −4…404 × −4…304.
- The route's bounding box is inside the plate and roughly centred, within
  15% of the centre.
- Each plate is under 9 KB.
- Tomás's plate has no `rs` and no `ft`.
- A synthetic case: a basemap smaller than the padded frame still gives a
  plate where every path lies within the coverage. Assert that the frame was
  shrunk.
- The same input rendered twice gives identical output.

- [ ] Write failing tests, implement, pass the gate, commit:
  `feat(walkers): plates cut from each walk's own streets`.

### Task 2: The contents page

**Files:** `scripts/walkers/contents.mjs`, `css/walkers-index.css` (rewrite),
`js/walkers-index.js`, `scripts/walkers/contents.test.mjs`,
`js/walkers-index.test.js`, `js/walkers-crossings.test.js` (where it asserts
index threads), `js/page-weight.test.js`, `walkers/index.html` (built).

**Requirements:**
- **The markup follows the mockup:**
  - **Cover:**
    - "TWELVE WALKERS" in small caps.
    - The H1: "A year of walks, one person at a time."
    - The italic lede: "Twelve people, one year. What each one carried, and how
      they walked with it."
    - The small line: "Every line below is a real route, on its real streets."
  - **The year:** a `<main>` holding an ordered list of twelve plates in
    month order. Each plate is one `<a class="plate">` linking to
    `/walkers/<slug>`, and its accessible name is the sentence. Inside each
    plate:
    - the plate SVG, `aria-hidden`
    - the month in small caps
    - the sentence
    - the first line, in italic, clamped to 3 lines
    - the detail line: place · local start time (`localClock`) · distance
      (the chapter's own units)
  - **Foot:**
    - the composite note
    - the real `.app-store-badge` / `.google-play-badge` markup, as on the
      story page close, with `placement=walkers-index`
    - "Map data © OpenStreetMap contributors"
    - the almanac footer
- **States, driven by `js/walkers-index.js`:**
  - **This month:** the plate gets `.now`. That adds the radial light, the
    warm hairline, and "· this month" after the month. Keep the existing
    `currentRowState` logic, renamed if needed.
  - **Read:** the plate gets `.read`, and its seal shows top-right. The seal
    is server-rendered with `sealSvg(walk, { idPrefix, size: 40 })` and kept
    `hidden` until JS reveals it. Read plates draw the route at full
    strength. Unread plates draw it at 0.8.
  - **Crossing threads:** delete `threadsToShow`, the thread SVG, the spine,
    and their tests. Keep `readSet` and `addRead`, which story pages use
    through `js/walkers.js`.
- **CSS:** port the mockup's CSS into `css/walkers-index.css`.
  - Use the existing token names where they exist.
  - Grid: 4 columns, then 3 below 1080 px, 2 below 780 px, 1 below 480 px.
  - Hover or focus: lift 4 px, a tinted border, and a 2.4 s route redraw.
  - Reduced motion: no transition and no redraw.
  - The page is dark only. Drop the moon toggle.
- **Head:** keep everything except the stylesheet and script list.
  - Stylesheets: `walkers-base.css`, then `walkers-index.css`.
  - Scripts: `walkers.js` (if `readSet` lives there) and `walkers-index.js`.
  - Keep fonts and analytics.
- **Tests:**
  - Twelve plates in month order, and each links to its chapter.
  - Each plate's accessible name is its sentence.
  - Each detail line holds place, time and distance.
  - The badges carry the placement.
  - The OSM line is present.
  - No `wi-thread`, `wi-spine` or `moon-toggle` anywhere in the built page.
  - The built page is ≤ 160 KB raw.
  - `walkers-index.test.js` keeps covering this-month and read-set, including
    blocked and corrupt storage.
- **Page weight:** pin the new gz baseline for `walkers/index.html` with a
  cost comment. It may go up from 37.69. State the real number.

- [ ] Write failing tests, implement, rebuild, pass the gate, commit:
  `feat(walkers): the index as a year of plates`.

### Task 3: Check it like a reader

- [ ] Take screenshots at 1440, 1080, 780, 480 and 375 widths, with:
  - no read state
  - three chapters read (seed localStorage `pilgrim.walkers.read` through
    CDP)
  - a forced "this month" (December, Walter: override `Date` in the page
    through CDP, or use the function's `now` parameter)

  Compare against the mockup and fix real differences.
- [ ] Run reduced motion and JS off, through CDP emulation, and check both.
- [ ] Check that the homepage fan and every chapter's "All twelve walkers"
  link still reach `/walkers/`.
- [ ] Commit any fixes:
  `fix(walkers): the plates, checked at every width`.
