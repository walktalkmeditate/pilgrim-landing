# The duck walks on

**Date:** 2026-11-28
**Status:** Design approved in conversation, spec awaiting review
**Repos:** `walktalkmeditate/rubberduck-walk` (engine, part A) · `pilgrim-landing` (`/walk`, part B)

## Summary

The duck finished the Shikoku Henro and arrived at Kōya-san Okunoin on
2026-07-29. It has not moved since. `advance()` treats `resting` as "frozen
until beginRoute()", and nothing ever calls `beginRoute()`. Every day since, the
cron has written a meditation entry at Okunoin: 110 of them, stacked at the top
of `/walk`, so a visitor scrolls through four months of one place before
reaching the walk.

After this change the duck rests one lunar cycle after each pilgrimage, sets out
on the new moon, and chooses its next route itself from open-pilgrimages,
including routes added there in the future. `/walk` becomes a book: the route
the duck is on is the open page, its rest is one still place on the path, and
each finished pilgrimage closes into a seal you can tap to unfold.

## Facts this design rests on

- open-pilgrimages `index.json` (release v1.13.0) lists 4 pilgrimages and 14
  sections. Camino de Santiago (5) and Kumano Kodō (4) are `kind: alternatives`:
  any one section completes the pilgrimage. Shikoku 88 (4) is `kind: legs`:
  the sections in order make one walk. St Olav Ways has 1 section.
- Kumano's Iseji and Ōhechi are stubs: metadata, no stages, no geometry.
- Each route's `metadata.json` carries `overview.startPoint`,
  `logistics.seasonalAvailability.openMonths` and names in `en`/`ja`.
  Kohechi: `openMonths` 3–11 (passes above 1,000 m). Nakahechi: all twelve.
- Kohechi runs Kōyasan → Kumano Hongū Taisha. Nakahechi runs Takijiri-ōji →
  Hongū. Both end at Hongū.
- `rubberduck-walk/src/feed.ts` drops entries older than 365 days. The first
  Shikoku entries (2026-04-22) leave the feed in April 2027 unless they get a
  permanent home.
- `/walk` already filters entries to `feed.duck.route`, hardcodes a 12-temple
  kanji table, draws the background map from `routePath[duck.route]`, and has
  an empty `#walk-goshuin-row` labelled "Completed pilgrimage seals".

## Part A — the engine (`rubberduck-walk`)

### A1. Rest and departure

A resting duck departs on the **first new moon whose UTC date is at least
29.53 days after `modeEnteredAt`**. On every other day `advance` leaves a
resting duck where it is, exactly as today.

- `src/moon.ts`: `newMoonDates(fromIso, toIso): string[]` returns the UTC dates
  of new moons in a range, computed with Meeus's lunar-phase series (accurate
  to minutes). Tested against published new-moon dates for 2026–2027,
  including 2026-12-09.
- `src/depart.ts`: `departureDue(state, today): boolean`. Pure, tested.
- On the current state (resting since 2026-07-29) the first departure day is
  the 2026-12-09 new moon.

### A2. Choosing the next route

`src/choose.ts`: `chooseNextRoute(catalog, history, here, today): Choice | null`.
Pure and deterministic. Inputs are a parsed catalog (index plus each section's
metadata and stage count), the duck's walk history, its coordinates, and today.

1. **Walkable only.** A section is a candidate if its `stages.json` holds at
   least one stage with coordinates. Stubs are skipped until their data lands.
2. **Tiers, first non-empty wins:**
   1. sections of pilgrimages the duck has never completed;
   2. sections it has never walked, of pilgrimages it has completed;
   3. every walkable section.
3. **In season.** Drop sections whose `openMonths` exclude the departure month.
   A section with no `openMonths` counts as open.
4. **Nearest start.** Of what remains, take the section whose `startPoint` is
   nearest the duck by great-circle distance. Exact ties break by a hash of
   `today`, so the choice is reproducible.
5. **`legs` pilgrimages** are chosen as one unit. Their sections are joined in
   index order into a single route, and the first leg's start is the distance
   point.
6. If nothing is open, return `null`. The duck rests until the next new moon
   and tries again.

**History** is derived from what is committed: every `routes/<id>.json` the
duck has begun, plus `archive/` (A5). The legacy `shikoku-88` route counts as
the completed `shikoku-88` pilgrimage. No new state file.

**Worked example (the test fixture):** at Okunoin on 2026-12-09, Shikoku is
complete; Kumano, Camino and St Olav are not. Kohechi is closed in December,
Iseji and Ōhechi are stubs, so the nearest open start is Takijiri-ōji: the duck
walks the **Nakahechi**.

### A3. Importing a route

`src/import-route.ts`: `importRoute(metadata, stages, closure?) → Route`
converts open-pilgrimages data into the duck's existing `Route` shape:

- stage points: the start of stage 0, then the end of every stage;
- `name` from `name.en`, `nameJa` from `name.ja` when present;
- `kmFromStart` as the running sum of `distanceKm`;
- `distanceKm` from `overview.distanceKm`;
- `pilgrimage` id and the source release recorded on the route.

`./duck advance`, on a departure day, fetches the catalog from open-pilgrimages
at its latest release tag, chooses, imports, writes `routes/<id>.json`, and
calls the existing `beginRoute()`. The committed route file means every walk
can be replayed later even if upstream changes. If the fetch fails, the duck
stays resting and the log says why; the next day retries. A failed fetch never
throws the cron.

`./duck next <id>` stays as a manual override, now importing on demand.
`routes/queue.json` is deleted.

### A4. Closures become optional and curated

- A route without a closure goes straight from its last stage to `resting`.
  `advance()` no longer throws.
- Closures live in `closures/<pilgrimage-id>.json` and attach to whichever
  section of that pilgrimage the duck walks. Shikoku's existing closure moves
  there unchanged.
- **New: `closures/kumano-kodo.json`, the Kumano Sanzan.** Transit stages:
  Kumano Hongū Taisha → down the Kumano-gawa to Kumano Hayatama Taisha
  (熊野速玉大社, Shingū) → Kumano Nachi Taisha (熊野那智大社). The duck rests
  under Nachi. Coordinates are taken from the shrines' OpenStreetMap nodes
  during implementation and cited in the file.

### A5. The feed gets chapters

- When a pilgrimage reaches `resting`, `./duck build-feed` writes
  `archive/<route-id>.json` once: route id, names, `nameJa` of the closure
  site, start and rest dates, km, the full route path, and all its entries.
  The 365-day window no longer applies to archived entries.
- `feed.json` gains:
  - `pilgrimages[]`, oldest first: `{ route, name, sealJa, startedAt, restedAt, km, archive }`,
    where `archive` is the jsDelivr URL of its archive file;
  - `stageNameJa` on `duck` and on each entry, when the route has one.
- The existing fields keep their meaning. `routePath` keeps the current route.
- `scripts/purge.sh` also purges the new archive URL on the day it is written.

### A6. The playbook (`CLAUDE.md`)

- Step 1 notes that `./duck advance` may depart.
- **Departure day** (`mode == "beginning"` and `modeEnteredAt == today`): always
  write `kind: threshold`, the counterpart to the arrival threshold. It obeys
  the voice rules and lint like any threshold.
- Voice list "What the duck notices" stays Shikoku-flavoured but stops being
  Shikoku-only: the playbook names the current route and says to notice what
  that country holds.
- Glyph palette unchanged.
- README "the route" section becomes "the routes", pointing at
  open-pilgrimages.

### A7. Tests (`node --test`, existing pattern in `test/`)

- `moon.test.ts`: known new moons 2026–2027; 2026-12-09 is in the list.
- `depart.test.ts`: not due before 29.53 days; not due on a non-new-moon day;
  due on the first new moon after; walking modes never due.
- `choose.test.ts`: the worked example picks Nakahechi; Kohechi wins on the
  same date in May; stubs never chosen; tiers fall through in order; ties are
  stable for a date; `legs` joined in order; all closed returns `null`.
- `import-route.test.ts`: Kohechi fixture gives 5 points ending at Hongū with
  `kmFromStart` 63.2.
- `advance.test.ts` additions: route without closure goes walking → resting;
  Kumano closure ends resting at Nachi.
- `feed.test.ts` additions: archive written once at rest; `pilgrimages[]`
  ordering; `stageNameJa` passed through; entries over 365 days survive in the
  archive.
- Fixtures are trimmed copies of the real open-pilgrimages files, not invented.

## Part B — `/walk` (`pilgrim-landing`)

### B1. Rest becomes one still place

Consecutive `meditation` entries at the same resting `stageName`, at the end of
a pilgrimage, render as **one stillness card** instead of one card each.

- One dot on the path: a ring, larger than an entry dot, drawn with the same
  sumi filter.
- The card shows the place, "rested from July 29 to December 9" (or "resting
  since July 29" while ongoing), and one carried line at a time. The line
  changes on a slow crossfade (opacity only), and the visitor can step through
  the lines. Reduced motion: no auto-advance, step only.
- No count of days or lines on the card.
- Single meditation days while walking stay ordinary entries.

### B2. The open page is the current route

- The stage seal reads `stageNameJa` from the feed. The hardcoded
  `SHIKOKU_KANJI` table is deleted. If a stage has no Japanese name (the
  Caminos, St Olav), the seal is hidden, as it already is for unknown names.
- The background map, path and stats already follow `duck.route`. The state
  line gains a `beginning` wording: "setting out from {stageName}".
- While the duck is `beginning` or early in a new route, the open page holds
  few entries. That emptiness is honest and stays.

### B3. The seal book

- `#walk-goshuin-row` renders one circular vermilion seal per entry in
  `pilgrimages[]`, using `sealJa` (高野山 for Shikoku). A pilgrimage without a
  Japanese name gets a seal with its name in small caps.
- Under each seal: the pilgrimage name and its month-year span.
- Tapping a seal fetches its `archive` once and unfolds that pilgrimage's ink
  path below the row, drawn by the same `buildPathSvg` used for the open page,
  with its own stillness card. Tapping again folds it. Only one is unfolded at a time.
- Seals are buttons with `aria-expanded` and an accessible name.

### B4. Old feeds keep working

With no `pilgrimages[]` or `stageNameJa`, the page behaves exactly as it does
today, except for B1, which needs only the existing entries. The page can ship
before the engine.

### B5. Code shape

`js/walk.js` is 981 lines with no tests. Pure logic moves into a new
`js/walk-core.js`, tested in `js/walk-core.test.js` like `walk-story-core.js`:

- `groupRest(entries)` → entries with consecutive resting meditations folded
  into one stillness item;
- `stateLine(feed)` → the header wording for every mode;
- `sealFor(pilgrimage)` → kanji or small-caps label.

Rendering stays in `walk.js`. Nothing is added to the shared `styles.css` or
`main.js` (they are weighed on other pages); new styles go in `css/walk.css`.

### B6. Verification

- `node --test js/walk-core.test.js` green.
- Chrome against three feeds served locally: today's live feed, a fixture
  where the duck is on day 2 of the Nakahechi with Shikoku archived, and a
  fixture with two archived pilgrimages. Screenshots at 1440×900 and 390×844,
  light, dark and star modes.
- Safari/iOS is unverified unless checked on a device; the PR says so.

## Order and timing

1. Part B ships first (it is backward-compatible).
2. Part A ships and is run once by hand with `./duck preview` against the
   2026-12-09 date before the cron reaches it.
3. If either is not ready by 2026-12-08, the departure waits: A1's rule simply
   finds the following new moon (early January 2027) once the code lands. Nothing needs
   flipping.

## Out of scope

- Route variants (Portugués coastal, Lisboa, Espiritual, Inglés A Coruña).
- Country-specific voice beyond the playbook note in A6.
- The apps and chiefrubberduck.com `/now`. The OG card (`og/template.html`) is
  rendered against a Nakahechi and a Camino state and fixed only if it breaks
  (e.g. a missing kanji); its layout is not redesigned.
- Any count, badge or "dual pilgrim" claim on the page.
