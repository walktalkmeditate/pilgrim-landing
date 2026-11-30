# Twelve Walkers, Plan 4: the homepage scene

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Add a new walk-story scene, **09 · Others**, between **08 · Give** and
**09 · Yours alone** (which becomes 10). In it, the walk's ink line splits into
twelve branches, one per walker, January to December.

**The approved design:** round four of the brainstorm. The mockup is
`docs/walkers/design/fan-mockup-v4.html` and its generator is
`docs/walkers/design/fan-mockup-v4.mjs`. Spec section: *Surface 3: the homepage
scene*. The user's locked decisions:

- **Text is left-aligned, in three columns: moon · month · sentence.** Every
  branch ends on one shared vertical edge, and each branch's tip curls into a
  tiny version of that walker's own route first.
- **The current month gets a slow, moonlit, blurred halo** on its branch and
  sentence: about a 9 s cycle, opacity about 0.16 to 0.34. There is no moving
  dot and no pulsing. A caption under it reads *this month* and gives the
  chapter's first line.
- **Read chapters show as a fully inked branch,** thicker and opaque. There are
  no seals on the homepage. The read state comes from the localStorage key
  `pilgrim.walkers.read`.
- **A whisper crosses:** a faint dotted thread joins Priya's and Daniel's
  branches, with one small mote of light drifting along it.
- **"and yours —"** is a thirteenth path with no name: faint ember footprints
  heading down beneath the fan into scene 10. They light one after another,
  ahead of the reader, then settle.
- **Reduced motion:** there's no halo cycle, no mote and no footstep
  animation, and the fan is shown already drawn.

**Architecture:**
- The scene markup lives in `index.html`. Its generated part (the fan) is
  written by `scripts/walkers/build.mjs` between the markers
  `<!-- walkers-scene:start -->` and `<!-- walkers-scene:end -->`, and it is
  covered by `--check`. Use a new `scripts/walkers/fan.mjs` for the fan's markup
  and geometry. It reuses `inkPath`, `lunarPhase` and the walk data.
- The fan draws with scroll through the walk-story's own `--hold` custom
  property, which `js/walk-story.js` already sets per scene. Use CSS
  stroke-dashoffset, so no new scroll JS is needed.
- A new `js/walkers-scene.js`, deferred and loaded on `index.html` only, handles
  three things: marking this month, inking the branches of chapters already
  read, and starting the mote and footsteps. It is UMD and its core is tested in
  node.
- Styles go in a new `css/walkers-scene.css`, linked from `index.html` only.
  Nothing goes into `css/styles.css` or `js/main.js`, or into
  `css/walk-story.css` beyond the one height constant.

**Walk-story facts (mapped 2026-11-30, file:line):**
- **Scene list.** The scene list is `js/walk-story-core.js:40-50`
  (`SCENES = [{id,name,sky}]`). `js/walk-story.js` stays stacked unless
  `scenes.length === C.SCENES.length`.
- **Pinned height.** `css/walk-story.css:646` hard-codes it as
  `calc(9 * 1.4 * 100svh)`. Change it to 10.
- **Rail.** The rail is hard-coded in `index.html:1083-1093` (`aria-label="Scene N of 9: Name"`). Add a link and change every label to "of 10".
- **Line continuity.** It is enforced by `js/walk-story-markup.test.js:232-257`:
  each scene's `.ws-line` must start within 0.5 units of the previous scene's
  end, and its `.ws-dot` must sit at the line's end.
  - Scene 8 ends at (280,790) landscape and (40,836) portrait.
  - Scene 10 (the old 9) currently starts at `M280 790` / `M40 836`. Its starts
    must move to the new scene's ends.
- **Story end event.** `story-reach-end` fires on the last scene, so it moves to
  scene 10 automatically.
- **Tests with scene-count literals that need updating:**
  - `js/walk-story-core.test.js` (lines 37-42)
  - `js/walk-story-markup.test.js` (49, 76-77, 238, 270-277)
  - `js/walk-story-pill.test.js` (443, 697, 775)
  - `js/walk-story-wiring.test.js` (255, 306, 327, 336-373, 427, 437, "scene 09"
    at 338)
  - `js/walk-story-contrast.test.js` (the label at 171)
- **Night palette.** Ink and muted on dark skies are `--ws-ink-darksky`
  `#F0EBE1` and `--ws-muted-darksky` `#C9C1B6`. Contrast must be at least 4.5:1
  on the night base and glow.
- **Page weight.** The baseline is `'index.html': 150.32` in
  `js/page-weight.test.js:228`, with a drift allowance of 0.50 KB. Raise it once,
  deliberately, with a comment that states the real cost.

## Global Constraints

- The new scene's id is `others`, its name is `Others`, and its sky is `night`.
  - Kicker: `09 · Others`.
  - H2: `Everyone walks it <em>differently</em>.`
  - Body: *Twelve people, one year of walks. What each one carried, and how they
    walked with it.*
  - Link: *Read their walks →* to `/walkers`, with
    `data-umami-event="walkers-scene-click"` and
    `data-umami-event-walker="index"`.
- Each of the twelve sentences is a real `<a href="/walkers/<slug>">` with
  `data-umami-event="walkers-scene-click"` and
  `data-umami-event-walker="<slug>"`. It is focusable and labelled, and the
  fan's decorative SVG parts are `aria-hidden`.
- Behaviour with no JS or no storage: the fan is drawn, all twelve links work,
  there is no current-month halo and no inked branches, and nothing errors.
- `localStorage` access goes in try/catch.
- `prefers-reduced-motion: reduce` gives static, finished drawing.
- Contrast: the sentences and month marks meet 4.5:1 on the night sky. Branch
  tints are decorative.
- Phones: the portrait geometry is ≤720px. The fan must fit, stay readable and
  stay tappable at 390px wide (sentences at least 15px). Stack the copy above
  the fan, as other scenes stack copy above the phone.
- Never push. Commits end with the harness's Co-Authored-By trailer. Never use
  `--no-verify`.

## Review Focus

1. **Scene count drift.** Any place still assuming nine scenes (tests, CSS
   height, rail labels, comments that tests read). The story must pin, which
   requires `n === C.SCENES.length`.
2. **Continuity break.** Scene 9's line must start at scene 8's end, and scene
   10's at scene 9's end, in both geometries. The markup test proves it.
3. **The fan on a phone.** At 390px nothing may overlap the copy or the next
   scene, and the links must be tappable.
4. **Renders to nothing.** Assert on the emitted output: twelve branch paths
   with non-empty `d`, twelve links, one crossing path, footprints present.
   Proxies don't count.
5. **The homepage stays fast.** The fan's SVG weight is stated in the PR. No new
   work runs on scroll beyond the existing `--hold`.

---

### Task 1: Insert the scene and renumber (no fan yet)

**Files:**
- `index.html` (the new section, rail link, renumbering, the old scene 9's line
  starts, comments)
- `js/walk-story-core.js` (the `SCENES` entry)
- `css/walk-story.css:646` (9 → 10)
- the walk-story tests listed above

**What to build:** the new `<section class="walk-story-scene" id="scene-9" data-scene="others" data-sky="night" aria-labelledby="scene-9-title">`.
- It has both line SVGs, copying scene 8's attributes. Each `.ws-line`
  (`pathLength="1"`) runs from scene 8's end and ends at a new point. Choose the
  end so that scene 10's line still reads well. Scene 10 then starts at this
  scene's end. Each SVG has a `.ws-dot` at the line's end.
- A `.walk-story-front` holds the copy column from the Global Constraints, plus
  an empty `<div class="walkers-fan"><!-- walkers-scene:start --><!-- walkers-scene:end --></div>`
  where the phone mockup would be.
- Renumber the old scene 9 to scene 10 throughout: id, title id, the kicker
  "10 · Yours alone", and every rail label "of 10".

**Tests:** update every literal; add `others` to the core id list; the markup
continuity loop now covers ten scenes. Run every `js/walk-story-*.test.js`,
`js/path-line-*.test.js`, `js/page-weight.test.js` (re-pin index only if the
drift exceeds 0.50, and say why) and `scripts/validate-metadata.mjs`.

**Visual check:** take a headless-Chrome screenshot at 1280×800 and at 500px
wide, scrolled to the new scene. Run a one-command node static server and drive
Chrome over CDP to scroll: compute the scroll position from
`js/walk-story-core.js`'s `holdStartProgress`, or scroll the `#scene-9`
element. Confirm that the story still pins and that the new scene shows its copy
and the line continuing.

**Commit:** "feat(home): an Others scene in the walk-story, ten scenes now".

### Task 2: The fan (generated)

**Files:**
- Create `scripts/walkers/fan.mjs` and `scripts/walkers/fan.test.mjs`.
- Modify `scripts/walkers/build.mjs` so it writes the fan between the markers in
  `index.html` and adds the file to `outputs` (`--check` must cover it).
- Create `css/walkers-scene.css` and link it from `index.html`.

**What to build:** one responsive SVG inside `.walkers-fan`, following the
mockup. Use `fan-mockup-v4.mjs` for geometry and proportions only; rewrite the
code properly.
- **Split and branches.** The split point is on the left. There are twelve
  branches in chapter order, top to bottom. Each is tinted by its walk's month
  light: compute a palette from the walk's `light`/month, as the mockup's `W`
  table does.
- **Route curl.** Each branch tip curls into a small version of that walker's
  route, using `inkPath(route, {width: ~90, height: ~16})` placed just before
  the shared edge.
- **Columns.** After the shared edge come three left-aligned columns: a moon
  (`lunarPhase(start)`, with its phase name as a `<title>`), the month name in
  small caps, and the sentence as an SVG `<a href>` with a `<text>`.
- **Crossing.** Priya's and Daniel's branch tips are joined by a dotted
  crossing path, plus a `<circle class="wf-mote">`. Read the pairs from the
  walks' `crossings`. Only whisper crossings get a mote; the cairn crossing
  (Rosa and Ben) gets a faint dotted thread with no mote.
- **Footprints.** A footprint trail of about 20 small ellipses, alternating left
  and right, runs from the split point down past the fan's bottom edge, with the
  label *and yours —*. Give each print a `--i` index for staggering.
- **Scroll drawing.** Branches draw with scroll through
  `stroke-dashoffset: calc(1 - clamp(0, var(--hold,1)/0.85, 1))`, as `.ws-line`
  does, with `pathLength="1"`. Text fades in after its branch.

**Portrait (≤720px):** the same SVG, wider viewBox crop, larger type. Or a
second, simpler layout: any approach that meets the phone constraint, verified
by screenshot.

**Tests:** these check the emitted markup:
- twelve `<a>` in chapter order, with correct hrefs and umami attributes
- twelve branch paths with non-empty `d` and `pathLength="1"`
- each moon's title equals `lunarPhase().name`
- one whisper mote, two crossing threads, at least 15 footprints
- deterministic output, also under `TZ=Asia/Tokyo`
- escaping of hostile sentence strings

**Visual check:** take a screenshot of the scene at 1280×800, 1024×768 and
500px. It should match the approved mockup's look: left-aligned columns, even
spacing, branch tips curling, nothing overlapping.

**Commit:** "feat(home): the fan of twelve walkers".

### Task 3: Fan behaviour (`js/walkers-scene.js`)

**Interfaces:** a UMD core `WalkersScene` with:
- `currentMonth(now) -> 1..12`, the local month;
- `inkedSlugs(storage) -> string[]`, a try/catch read of `pilgrim.walkers.read`.

**Browser wiring:**
- **Current month.** The current month's branch and sentence get `wf--now`.
  The CSS gives `wf--now` a blurred halo (an SVG filter `feGaussianBlur` on a
  duplicate stroke), animating opacity from 0.16 to 0.34 over 9 s with
  ease-in-out. Add the caption `this month · "<firstLine>"` (keep it short; clamp
  it).
- **Read chapters.** Branches of read slugs get `wf--read`: full opacity,
  stroke 1.7.
- **Mote.** The mote moves along the crossing path with SMIL `animateMotion`,
  or with CSS `offset-path` (works in Safari 16+). It loops every 8 s.
- **Footprints.** The prints light in sequence with CSS animation delays
  `calc(var(--i) * 0.32s)`, cycling every 7 s at low peak brightness.
- **Reduced motion:** no animation; the halo is static at about 0.25; the mote
  is hidden.
- **Analytics:** every umami call is guarded.

**Tests (`js/walkers-scene.test.js`):**
- month boundaries in local time
- inked slugs from good, corrupt and blocked storage
- the current-month slug is computed from the walks' months, which are present
  as `data-month` on the branches

**Visual check:** a CDP screenshot with storage seeded with
`["rosa","daniel"]`, taken while scrolled to the scene. It should show
November's halo, two inked branches, the mote on the Priya–Daniel thread, and
the footprints.

**Commit:** "feat(home): this month's halo, inked branches, the whisper and your
footsteps".

### Task 4: Weight, final checks

- Re-pin `index.html` in `js/page-weight.test.js` once, with a comment that
  states the real cost: SVG bytes, `css/walkers-scene.css` and
  `js/walkers-scene.js`.
- Run every walk-story test, every walkers test, the build checks, metadata and
  the sunpath budget.
- Take one final set of screenshots: light and dark theme at 1280, and 500px.

**Commit:** "chore(home): weigh the Others scene".

## Hand-off

After Plan 4, the whole Twelve Walkers project is complete on
`feat/twelve-walkers`. The remaining steps are the user's: a real-device
iPhone/Safari pass, a launch date in `walkers/_src/published.json`, merging PR
#39 after a live Umami check, then pushing or opening a PR for this branch when
they choose.
