# Twelve Walkers, Plan 3: the contents page and the book through the year

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Build `/walkers`, the contents page of the book, plus the things that
turn it with the year:
- the "this month" and "Today, [Name] walks" emphasis
- read seals and earned crossings on the contents page
- the monthly share card
- links between chapters and sunpath turning pages
- the share kit

**Architecture:**
- **Build.** `scripts/walkers/build.mjs` gains a contents-page renderer
  (`scripts/walkers/contents.mjs`) and writes `walkers/index.html` into its
  existing `outputs` map, so `--check` covers it.
- **Browser behaviour.** It lives in a new `js/walkers-index.js`, a UMD core
  tested in node, the same pattern as `js/walkers.js`.
- **Styles.** Page styles go in `css/walkers.css`, which the chapters already
  use. Keep it small: the chapter pages pay for it too, and their page-weight
  baselines may move by at most +0.5 KB in total. If it's more, use a separate
  `css/walkers-index.css`.
- **Monthly share card.** A GitHub Action re-renders the `/walkers` share card
  every month.

**Tech Stack:** Static HTML, vanilla JS (UMD), Node 22 ESM build scripts, plain
node tests (an `ok()` harness). No dependencies.

**Spec:** `docs/superpowers/specs/2026-11-29-twelve-walkers-design.md`. Read
these sections: *Surface 2: the contents page*, *The book through the year*,
*SEO*, *Analytics*.

**Existing code to reuse:**
- `scripts/walkers/template.mjs`: head chrome, the JSON-LD pattern, store links
  with placement, the composite line.
- `scripts/walkers/walk-schema.mjs`: `localDate`, `localClock`, `NUMBERS`.
- `scripts/walkers/prompt.mjs`: `lunarPhase(date)` gives `{ name, illumination }`
  and the phase fraction. Moons on the contents page must use this, so they
  agree with the chapter captions.
- `js/seal-core.js`: `SealCore.svg` and `SealCore.labels`, with `idPrefix`.
- `scripts/walkers/ink-line.mjs`: `inkPath`.
- `js/walkers.js`: `readSet(storage)` and the localStorage key
  `pilgrim.walkers.read`.
- The chapters' `walk.json` files, including `crossings`, `firstLine`,
  `start` and `place`.
- `docs/walkers/share-lines.json`: one quiet line per slug, already written
  and voice-checked.

## Global Constraints

- Store links keep their event names and carry
  `data-umami-event-placement="walkers-index"`.
- No new code in `css/styles.css` or `js/main.js`.
- Every localStorage access goes in try/catch. The page renders fully with no
  JS and no storage: the spine and all twelve links show, with no seals and no
  threads.
- Under reduced motion, the finished state shows.
- Walk-data strings are escaped (`htmlText`, `htmlAttr`). JSON-LD escapes `<`.
- The page is left-aligned and quiet: no cards, grid, badges or counters.
- The composite note goes on the page: *"These walkers are composites, written
  from the ways people walk with Pilgrim."*
- Dates are compared in the reader's local time, as `isWalkDay` does in
  `js/walkers.js`.
- Commits end with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`, or the
  harness-provided trailer. Never use `--no-verify`.

## Review Focus

1. **No JS.** The contents page still lists all twelve walkers in month order,
   with working links, moons and detail lines.
2. **Storage blocked or corrupt.** No seals, no threads, no errors.
3. **One end of a crossing read.** No thread is drawn. With both ends read, the
   thread is drawn. Tested in the core.
4. **Build machine time zone.** Moons and detail times render in each walk's
   own zone. `--check` is identical under `TZ=Asia/Tokyo`.
5. **Sunpath cards.** Adding the "Walked this day" backlink must not change any
   sunpath share-card hash, or force a card re-render. If it does, stop and
   report.

---

### Task 1: The contents page (`walkers/index.html`)

**Files:**
- Create: `scripts/walkers/contents.mjs`, `scripts/walkers/contents.test.mjs`
- Modify:
  - `scripts/walkers/build.mjs`: add `walkers/index.html` to `outputs`, and
    add `/walkers` to the sitemap block with priority 0.8
  - `css/walkers.css` (or a new `css/walkers-index.css`)
  - `js/page-weight.test.js`: add a baseline for `walkers/index.html`

**Interfaces:**
- `renderContentsPage({ chapters, datePublished }) -> string`. `chapters` is the
  sorted array of `{ walk }` that `build.mjs` already loads.

**Page anatomy:**
- **Head.** Same chrome as the chapter pages.
  - `<title>Twelve Walkers: a year of walks, one person at a time · Pilgrim</title>`
  - canonical `https://pilgrimapp.org/walkers`
  - `og:image` `https://pilgrimapp.org/assets/og/walkers/index.png`
  - JSON-LD: a `CreativeWorkSeries` with
    `@id https://pilgrimapp.org/walkers#series` (the same `@id` the chapters'
    `isPartOf` uses), name "Twelve Walkers", and `hasPart` listing the twelve
    Article `@id`s. Also a `BreadcrumbList`.
- **Body.** `<body class="walker walker--day walkers-index">` with the moon
  toggle and the back link to `/`.
  - `<h1>Twelve Walkers</h1>`
  - `<p class="wi-sub">A year of walks, one person at a time.</p>`
- **The spine.** An `<ol class="wi-spine">` of twelve `<li class="wi-row" data-slug data-walk-date="YYYY-MM-DD" data-month="M">`, in chapter order. Each row holds:
  - **The moon.** A small inline SVG (14 px) of the walk's real phase, from
    `lunarPhase(new Date(walk.start))`. Its accessible text is the phase name in
    a `<span class="wi-sr">`.
  - **The month.** `<span class="wi-month">January</span>`, the local month of
    `start`.
  - **The sentence.**
    `<a class="wi-sentence" href="/walkers/<slug>" data-umami-event="walkers-index-open" data-umami-event-walker="<slug>">Rosa walks the same road every day.</a>`
  - **The detail line.** `<span class="wi-detail">7:50am · 1.6 mi · <one word></span>`.
    The time comes from `localClock` and the distance is in the walk's locale
    units (mi for en-US, km for en-GB). The one word is the weather condition
    label from the prompt's weather labels, lower-cased.
  - **The first line.** `<p class="wi-first">` holding `firstLine`, revealed on
    `:hover` and `:focus-within` with CSS only. It shows plainly under reduced
    motion.
  - **The seal.** `<span class="wi-seal" hidden>` holding the walker's seal SVG,
    rendered at build time exactly as the chapter page renders it, with
    `idPrefix` set to `'wi-seal-' + slug`, at 28 px. JS reveals it.
- **Branches.** A single `<svg class="wi-branches" aria-hidden="true">` draws one
  ink spine down the left with a short branch to each row.
  - Branches are drawn at fixed row positions: each row has a fixed min-height,
    and the SVG uses the same unit.
  - Each crossing in `walk.json` (de-duplicated, mirrored pairs once) also gets
    a `<path class="wi-thread" data-a="rosa" data-b="ben" hidden>` between its
    two rows' branch ends.
- **Close.**
  - the composite note
  - the two store links with `placement=walkers-index`
  - the footer from the chapter pages
- **Scripts.** `/js/moon.js`, `/js/main.js`, `/js/store-link.js` and
  `/js/walkers-index.js`.

- [ ] **Step 1: Write `scripts/walkers/contents.test.mjs`.** It renders the
  real chapters and asserts:
  - twelve rows in chapter order
  - each link is `/walkers/<slug>`
  - each moon name equals `lunarPhase(new Date(start)).name`
  - detail times are in the walk's zone: Daniel reads `2:10am` and Walter
    `2:30pm`
  - the JSON-LD parses, and `hasPart` has 12 entries whose `@id`s match the
    chapters' Article `@id`s
  - every store `<a>` has `placement=walkers-index`
  - exactly two `wi-thread` paths exist (rosa–ben and priya–daniel), both
    `hidden`
  - all seals are `hidden`, and their ids are prefixed and unique
  - the composite note is present
  - hostile strings in a cloned walk stay escaped
- [ ] **Step 2: Run it and watch it fail.**
- [ ] **Step 3: Implement `contents.mjs`, wire it into `build.mjs`, and add the
  CSS.**
- [ ] **Step 4: Check and measure.**
  - Run `node scripts/walkers/build.mjs`.
  - Run the test under `TZ=Asia/Tokyo` too.
  - Run `node js/page-weight.test.js` to pin `walkers/index.html` and check the
    chapters' drift.
  - Run `node scripts/validate-metadata.mjs`.
- [ ] **Step 5: Commit.** Message: "feat(walkers): the contents page, a spine of
  twelve walks".

### Task 2: Contents behaviour (`js/walkers-index.js`)

**Files:**
- Create: `js/walkers-index.js`, `js/walkers-index.test.js`

**Interfaces (UMD core `WalkersIndex`):**
- `currentRowState(rows, now) -> { slug, today: boolean } | null`.
  - `rows` is `[{ slug, month, walkDate }]`.
  - It returns the row whose month equals `now`'s local month.
  - `today` is true when the local month and day equal the walk's date.
- `threadsToShow(threads, readList) -> string[]`. `threads` is
  `[{ a, b }]`. It returns the `"a-b"` keys of threads whose two ends are both
  in `readList`.

**Browser wiring:**
- **This month.** Mark the current row with the class `wi-row--now`. Add a
  `<span class="wi-now">this month</span>` to it, or
  `<span class="wi-now">Today, Rosa walks.</span>` on the walk day. The CSS
  makes `wi-row--now` slightly darker ink, with no animation.
- **Read seals.** Read the list with `readSet(localStorage)`, using the same
  key and try/catch as `js/walkers.js` (copy the small function and do not
  import `walkers.js`). Unhide `.wi-seal` for read slugs.
- **Earned crossings.** Unhide each `.wi-thread` whose two ends are both read.
  When the reader has not chosen reduced motion, draw it in with
  stroke-dasharray.
- **Analytics.** Guard every umami call.

- [ ] **Step 1: Write `js/walkers-index.test.js`.**
  - January rows on 2027-01-05 give rosa with `today` false.
  - 2027-01-18 at 23:59 local gives `today` true.
  - December gives walter.
  - Threads with one end read show none, and with both ends read show the key.
  - Corrupt or blocked storage reads as empty and never throws.
- [ ] **Step 2: Run it and watch it fail.**
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Pass, rebuild, and run the page-weight check.**
- [ ] **Step 5: Commit.** Message: "feat(walkers): this month, read seals and
  earned crossings on the contents page".

### Task 3: Turning links (chapters ⇄ sunpath)

Amara (2026-09-22, autumn equinox) and Walter (2026-12-21, winter solstice) walk
on turnings.

**Files:**
- Create: `scripts/walkers/turnings.mjs`, a pure function
  `turningForDate(localDate, timeZone)`. It returns
  `{ key: '2026-autumn-equinox', name: 'autumn equinox' } | null` by reading
  `assets/sunpath/turnings/*.json` `instantUTC` and comparing local dates in
  the walk's zone. Also create its test.
- Modify:
  - `scripts/walkers/template.mjs`: when a chapter has a turning, render one
    quiet line under the masthead's walk-day line:
    `<p class="w-turning"><a href="/sunpath/2026-autumn-equinox" data-umami-event="walker-turning">Walked on the autumn equinox →</a></p>`
  - `scripts/walkers/build.mjs`: also write
    `assets/sunpath/walked-this-day.json`, which maps each turning key to
    `{ slug, sentence }`, and add it to `outputs`.
  - `scripts/sunpath/permalink-template.mjs`: read that JSON, and when the
    turning has a walker, render one line near the page foot (outside the
    plate):
    `<p class="sunpath-walked"><a href="/walkers/<slug>">Walked this day: <sentence> →</a></p>`
  - Regenerate the sunpath pages with
    `node scripts/sunpath/build-permalinks.mjs`.

**Constraint:** `cardHash` and the plate must be unchanged. Run
`node scripts/sunpath/build-permalinks.mjs --check` and confirm that no OG
card file name changes (`git status assets/` shows no new or removed PNGs). If
any card hash changes, revert that approach and put the line where it does not
affect the hash, or stop and report.

- **Tests:**
  - `turnings.test.mjs` checks that Amara and Walter resolve to their turnings
    and the other ten do not.
  - `template.test.mjs` adds a case that Walter's page links to
    `/sunpath/2026-winter-solstice`.
  - Add or extend a sunpath test that the 2026 autumn-equinox page contains
    `/walkers/amara`.
- **Steps:** red → green → build both → `--check` both → `validate-metadata` →
  `page-weight` (only the two sunpath pages may drift, and only by the line's
  bytes) → commit "feat(walkers): chapters and sunpath turnings link to each
  other".

### Task 4: Share kit, the contents share card, and the monthly Action

**Files:**
- Modify `scripts/walkers/build.mjs`. For each chapter, write
  `docs/walkers/share/<MM>-<slug>.md`, and add each file to `outputs`. Each
  file holds:
  - a heading
  - the chapter URL
  - the share-image path
  - the line from `docs/walkers/share-lines.json`, verbatim

  A slug missing from that JSON is a build error.
- Create `scripts/render-og-walkers-index.html`, the `/walkers` card. It is the
  same visual language as the chapter cards (`scripts/render-og-walker.html`):
  this month's walker's ink line and sentence, with the small caps
  `TWELVE WALKERS · PILGRIM`, and above it the month name in small caps.
- Extend `scripts/build-og-walkers.sh` with
  `--index [YYYY-MM]`. It renders `assets/og/walkers/index.png` for the
  chapter of that month, or the current month, and uses the same title-check
  failure guard as the chapter cards.
- Create `.github/workflows/walkers-card.yml`, modelled on `sky-strip.yml`:
  - cron `0 7 1 * *`, plus `workflow_dispatch`
  - check out, set up node 22, install imagemagick if missing
  - render the index card for the current month
  - if `git diff --quiet -- assets/og/walkers/index.png`, exit (idempotent);
    otherwise run the gates (`build.mjs --check`, `validate-metadata`,
    `page-weight`), then commit "chore(walkers): this month's card" and push
  - `permissions: contents: write`
  - concurrency group `walkers-card`
- Render `assets/og/walkers/index.png` once now, for the current month
  (December 2026, Walter), and look at it.
- **Tests:** `build.mjs --check` covers the share files. Add a small assertion
  to `contents.test.mjs` or a new test: twelve share files exist, and each
  contains its URL and its line.
- **Commit:** "feat(walkers): monthly share card and share kit".

---

## Hand-off

After this plan, `/walkers` exists, so the chapter back-links resolve. Plan 4 is
the homepage fan scene.
