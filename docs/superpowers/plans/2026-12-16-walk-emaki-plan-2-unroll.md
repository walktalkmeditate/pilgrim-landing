# /walk hand-scroll — Plan 2: the unroll

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Below the opening, the duck's current pilgrimage unrolls right to left as the page scrolls down: the road's real ground in ink, its sacred sites, each day written above its place, the weather in the brush, mist between days, long rests held still, the road's companion, and at the end the colophon and the blank paper.

**Architecture:** A pure core (`js/walk-scroll-core.js`) turns the duck's days and the baked scroll file into reading distances on the paper, a scroll-to-pan map with holds for long rests, and the figures the scroll closes with. A DOM module (`js/walk-scroll.js`) draws that onto a pinned stage in tiled SVG and absolutely placed HTML, and moves it with transforms only. When motion is reduced or the screen is short, nothing pins and today's journal reads every day, stacked.

**Tech Stack:** Static HTML/CSS/JS (no build step, no npm dependencies), Node 26 for scripts and tests (`node file.test.js`, the repo's `ok`/`eq` harness), headless Chrome over the DevTools protocol (`scripts/walk/shoot.mjs`) for screenshots and frame timing.

**Spec:** `docs/superpowers/specs/2026-12-16-walk-emaki-design.md`, Stage 3. Plan 1 (`docs/superpowers/plans/2026-12-16-walk-emaki-plan-1-opening.md`) is merged (PR #47, #48). The approved prototype is `.superpowers/proto/unroll.html` (git-ignored); it settled the feel this plan builds.

**Deviations from the spec, decided while planning (tell the user in the hand-off):**
- **Close days** are pushed along the paper by one column, with a slanted thread down to their true place, instead of staggered upward in tiers. The prototype the user approved does this, and it keeps all the writing in one band.
- **Folded tracks drawn flat.** The three Camino tracks that fold back on themselves (1.56–1.72× their stage km) are baked with an empty profile and a `note`, and drawn on a gentle flat ground. Their time zones still come from the stages.
- **Finer sampling for short roads:** 0.25 km for the Nakahechi instead of 1 km, so its passes survive.
- **Days are placed by coordinates.** Each day is found on the road by its coordinates, searching forward from the previous day, instead of by its `kmFromStart`. Shikoku's snapshot km (1200) and the baked track (1141) disagree.
- **Not in this plan:** Kohechi's missing sites, and the shelf (Plan 3). The footer's seal book is unchanged.

## Global Constraints

- Repos: change `pilgrim-landing` only. Never edit `rubberduck-walk` or `open-pilgrimages`.
- No new runtime network requests. The scroll reads `feed.json` (jsDelivr, as today) and the same-origin `assets/walk/scrolls/<route>.json` the opening already fetches.
- `css/styles.css` and `js/main.js` are shared: put nothing page-specific there.
- Feed text reaches the page only through `textContent`. `js/walk-scroll.js` uses no `innerHTML`.
- Pinned only when all of these hold: reduced motion is off, `position: sticky` and `100svh` are supported, and the small viewport is at least 560 px tall. Otherwise the scroll stays hidden and the journal shows every day.
- A frame reads the scroll position, then writes transforms and visibility. It never reads a box.
- Every page-weight increase is written into `js/page-weight.test.js` in the same diff, with its reason.
- Copy is American English. Sentences on the page are capitalized and end with a period, matching the opening.
- Comments explain why, never what. No commented-out code.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never use `--no-verify`.
- Tests are plain Node files; each must print `N passed, 0 failed`.

## Review Focus

1. **A road that passes near itself** (Shikoku crosses its own path; the duck can pass within 1.5 km of a temple before reaching it). A day must land on its real arrival, not an earlier pass. Pinned in Task 3 (`kmOnRoad` loop and pass-by tests).
2. **A road with no profile** (folded, or not baked) must still lay out every day, in order, on flat ground. Pinned in Task 3 (`layout` with an empty profile) and Task 5 (the `unroll-flat` shot).
3. **Turning a phone sideways or resizing below 560 px** must unpin and show the journal; growing again re-pins at the same place. Pinned in Task 4 (structural test of `apply`) and Task 5 (the `stacked-short` shot).
4. **Feed text containing markup** must render as text. Pinned in Task 4 (no `innerHTML` in `js/walk-scroll.js`).
5. **A rest of a hundred days or more** must hold at most 6 screens, with every line reachable by the buttons. Pinned in Task 3 (`holdScreens`, `restIndex`) and Task 5 (the `unroll-shikoku-hold` shot).

---

### Task 1: Bake — finer short roads, flat folded tracks

**Files:**
- Modify: `scripts/walk/scroll-core.mjs`, `scripts/walk/bake-scrolls.mjs`, `scripts/walk/scroll-core.test.mjs`, `scripts/walk/bake-scrolls.test.mjs`, `js/walk-scrolls.test.js`
- Regenerate: `assets/walk/scrolls/*.json`

**Interfaces:**
- Produces: `stepFor(km: number): number` (0.25–1, in quarters) and `FOLD_RATIO = 1.1`, exported from `scripts/walk/scroll-core.mjs`.
- A scroll file may now carry `"profile": [], "sites": [], "note": "<why>"`. Everything else in its shape is unchanged.

- [ ] **Step 1: Write the failing tests**

Append to `scripts/walk/scroll-core.test.mjs`, before the final summary line, and add `stepFor, FOLD_RATIO` to its import list:

```js
console.log('\n=== stepFor ===\n');
eq([36, 63.2, 111.6, 150, 763.7].map(stepFor), [0.25, 0.5, 0.75, 1, 1], 'short roads are sampled finer, in quarter kilometres');
ok(FOLD_RATIO === 1.1, 'a track more than 10% longer than its stages folds back on itself');
```

In `scripts/walk/bake-scrolls.test.mjs`:
- Add a folded section to the fixture tree, after the `put('routes/alt-stub/…')` line.
- Change the `alt` pilgrimage's sections to `['alt-a', 'alt-stub', 'alt-fold']`.

```js
put('routes/alt-fold/route.main.geojson', { features: [line([[0, 0], [0.03, 0], [0, 0], [0.03, 0]])] });
put('routes/alt-fold/stages.json', { stages: [{ index: 0, distanceKm: 3 }] });
put('routes/alt-fold/metadata.json', { name: { en: 'Alt Fold' }, cultural: { practices: [{ name: { en: 'Crow' } }] } });
```

Then add these assertions after the `legs` checks:

```js
const fold = files['alt-fold'];
eq([fold.profile, fold.sites, fold.zones], [[], [], [[0, 'Asia/Tokyo']]], 'a folded track is drawn flat, keeping its zones');
ok(/folds back/.test(fold.note) && /3\.\d\d×/.test(fold.note), 'and says why, with its ratio');
eq(datasets.length, 3, 'a folded track asks for no elevations');
```

Replace the existing `eq(Object.keys(files).sort(), ['alt-a', 'leg-1', 'leg-2', 'legs'], …)` with:

```js
eq(Object.keys(files).sort(), ['alt-a', 'alt-fold', 'leg-1', 'leg-2', 'legs'], 'every section with a track, and the legs pilgrimage');
```

In `js/walk-scrolls.test.js`:
- Replace the five profile and site checks inside the `for (const f of files)` loop with the block below.
- Then add the Nakahechi high-point check after Kumano's crow.

```js
  if (!p.length) {
    ok(/folds back/.test(s.note || '') && s.sites.length === 0, 'drawn flat, with the reason: ' + s.note);
  } else {
    ok(s.km > 0 && p[0][0] === 0 && p[p.length - 1][0] === s.km, 'profile runs from 0 to ' + s.km + ' km');
    ok(p.every((x, i) => i === 0 || x[0] > p[i - 1][0]), 'profile km strictly increasing');
    ok(p.every((x) => Number.isInteger(x[1]) && x[1] > -100 && x[1] < 9000), 'elevations are whole meters on Earth');
    ok(p.every((x) => Math.abs(x[2]) <= 180 && Math.abs(x[3]) <= 90), 'positions are on Earth');
    ok(s.sites.every((x, i) => x.km >= 0 && x.km <= s.km && typeof x.name === 'string' && (i === 0 || x.km >= s.sites[i - 1].km)), 'sites on the road, in order');
  }
```

```js
ok(Math.max(...naka.profile.map((x) => x[1])) >= 800, 'the Nakahechi keeps its high passes (sampled every 250 m)');
ok(['camino-portugues', 'camino-primitivo', 'camino-ingles'].every((id) => read(id + '.json').profile.length === 0), 'the three folded Camino tracks are drawn flat');
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `node scripts/walk/scroll-core.test.mjs; node scripts/walk/bake-scrolls.test.mjs; node js/walk-scrolls.test.js`
Expected: `stepFor` is missing (scroll-core), there is no `alt-fold` file (bake), and the folded-Camino and high-pass checks fail (contract).

- [ ] **Step 3: Implement**

In `scripts/walk/scroll-core.mjs`, after `SITE_SNAP_KM`:

```js
// Short roads are sampled finer, so a 36 km mountain road keeps its passes.
export function stepFor(km) {
  return Math.max(0.25, Math.min(1, Math.ceil((km / 150) * 4) / 4));
}

// A track much longer than its stages is an unordered set of ways folding
// back on itself; its profile and positions cannot be trusted.
export const FOLD_RATIO = 1.1;
```

In `scripts/walk/bake-scrolls.mjs`, import `stepFor, FOLD_RATIO` instead of `STEP_KM`, and in `bakeSection` replace the lines from `const scale = …` to the `return { meta, scroll: { … } };` with:

```js
  const length = cum[cum.length - 1];
  const zones = zonesFor(stages, (i) => zoneOf(id, pilgrimage.id, i));
  if (length / km > FOLD_RATIO) {
    const note = 'track is ' + (length / km).toFixed(2) + '× its stages and folds back on itself; drawn flat';
    return { meta, scroll: { km, profile: [], sites: [], zones, note } };
  }
  const scale = km / length;
  const samples = resample(track, cum, stepFor(km));
  const heights = await elevate(samples.map((s) => [s[1], s[2]]), datasetOf(meta));
  return {
    meta,
    scroll: { km, profile: profileFrom(samples, heights, scale), sites: pickSites(features, road, track, cum, scale), zones },
  };
```

- [ ] **Step 4: Run the unit tests**

Run: `node scripts/walk/scroll-core.test.mjs && node scripts/walk/bake-scrolls.test.mjs`
Expected: both `0 failed`.

- [ ] **Step 5: Re-bake**

Run (network; only the new 0.25 and 0.5 km points are fetched): `node scripts/walk/bake-scrolls.mjs`
Expected:
- `camino-portugues`, `camino-primitivo` and `camino-ingles` log `0 sites`.
- The other roads log as before.
- `wrote 13 scrolls`.

Then run: `node js/walk-scrolls.test.js`
Expected: `0 failed`. If the Nakahechi's high point comes in under 800 m, report the figure (open-pilgrimages' own profile says 870 m). Do not lower the threshold without a ruling.

- [ ] **Step 6: Commit**

```bash
git add scripts/walk assets/walk/scrolls js/walk-scrolls.test.js
git commit -m "feat(walk): short roads keep their passes; folded tracks are drawn flat

The Nakahechi is sampled every 250 m. Three Camino tracks are sets of
ways folding back on themselves (1.56–1.72× their stages); their scrolls
keep their time zones and say why their ground is flat.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: A rest knows where it is, and a fixture of the real Kumano scroll

**Files:**
- Modify: `js/walk-core.js` (`groupRest`), `js/walk-core.test.js`, `scripts/fixtures/walk/README.md`
- Create: `scripts/fixtures/walk/feed-kumano-resting.json`

**Interfaces:**
- Produces: `groupRest`'s `stillness` items gain `coords` (the rest's place, taken from its run).
- Produces: a committed snapshot of the live feed, with the duck resting at Nachi after its eight Kumano days.

- [ ] **Step 1: Write the failing test**

Append to `js/walk-core.test.js` before the summary line:

```js
console.log('\n=== a rest knows where it is ===\n');

const nachi = [135.89017, 33.66858];
const restAt = C.groupRest([
  e('2026-12-18', 'meditation', 'Kumano Nachi Taisha', { coords: nachi }),
  e('2026-12-17', 'meditation', 'Kumano Nachi Taisha', { coords: nachi }),
  e('2026-12-16', 'threshold', 'Kumano Nachi Taisha', { coords: nachi }),
])[0];
eq([restAt.kind, restAt.coords], ['stillness', nachi], 'a still place carries its coordinates');
```

- [ ] **Step 2: Run it to verify it fails**

Run: `node js/walk-core.test.js`
Expected: FAIL — `["stillness",null] vs ["stillness",[135.89017,33.66858]]` (the item has no `coords`).

- [ ] **Step 3: Implement**

In `js/walk-core.js` `groupRest`, the stillness object gains one field after `stageNameJa: e.stageNameJa,`:

```js
            coords: e.coords,
```

- [ ] **Step 4: Run it to verify it passes**

Run: `node js/walk-core.test.js`
Expected: `0 failed`.

- [ ] **Step 5: Snapshot the live feed**

Run: `curl -s https://cdn.jsdelivr.net/gh/walktalkmeditate/rubberduck-walk@main/feed.json > scripts/fixtures/walk/feed-kumano-resting.json && node -e "const f=require('./scripts/fixtures/walk/feed-kumano-resting.json');console.log(f.duck.mode, f.duck.stageName, f.entries.filter(e=>e.route===f.duck.route).length)"`
Expected: `resting Kumano Nachi Taisha 8` (more if days have passed at Nachi since 2026-12-16).

Append to `scripts/fixtures/walk/README.md`:

```markdown

`feed-kumano-resting.json` is a verbatim snapshot of the live feed taken on
2026-12-16. It is real data, not fixture copy: the duck resting at Nachi after
its eight Kumano days, and every earlier Shikoku entry.
```

- [ ] **Step 6: Commit**

```bash
git add js/walk-core.js js/walk-core.test.js scripts/fixtures/walk/feed-kumano-resting.json scripts/fixtures/walk/README.md
git commit -m "feat(walk): a long rest knows where it is; the real Kumano scroll as a fixture

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: The scroll's pure core

**Files:**
- Create: `js/walk-scroll-core.js`
- Test: `js/walk-scroll-core.test.js`

**Interfaces:**
- Consumes: `WalkCore.weatherCondition` (Plan 1), loaded first in the browser and `require`d in Node.
- Produces (`window.WalkScrollCore` / `module.exports`):
  - `NEAR_ROAD_KM = 1.5`, `CLOSE_KM = 0.5`, `LOOKAHEAD_KM = 150`
  - `kmOnRoad(coords, profile, fromKm): number | null` — the first pass of the road that comes within 0.5 km of `coords` from `fromKm − 2` onward and no more than 150 km ahead; else the closest pass within 1.5 km; else null
  - `elevationAt(profile, km): number` — Catmull-Rom through the samples, clamped at both ends
  - `columnWidth(W): number` — 230–300 px, 26% of the width
  - `holdScreens(days): number` — `min(6, 1 + log2(days))`
  - `restIndex(n, frac): number` — `0 … n−1`
  - `layout({ items, profile, km, W, H, finished }): Layout` where `Layout` is `{ W, H, colW, ppk, pre, trackEnd, paperW, today, colophon: number|null, blank: {from,to}|null, days: [{ item, at, d, onRoad }], holds: [{ pan, px, item }], stretches: [{ from, to, condition }], profile, minM, maxM }`
  - `heightAt(layout, d): number` — 0 (lowest) … 1 (highest) ground height at reading distance `d`
  - `scrollMap(layout): { span, total, holds: [{ start, end }], at(scrollPx): { pan, hold: { item, frac } | null } }`
  - `duckState(layout, pan, hold): { d, still }`
  - `dateSpan(fromIso, toIso): string`, `colophonLines(pilgrimage): string[]`, `prefaceLine(name, firstItem): string`
  - `moonsToDark(nowMs, phaseOf, every): Date[]`

- [ ] **Step 1: Write the failing test**

Create `js/walk-scroll-core.test.js`:

```js
/* =============================================
   /walk — the scroll's pure core

   Run via:  node js/walk-scroll-core.test.js
   ============================================= */
const S = require('./walk-scroll-core.js');

let passed = 0, failed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}
function eq(actual, expected, label) {
  ok(JSON.stringify(actual) === JSON.stringify(expected),
    label + '  (' + JSON.stringify(actual) + ' vs ' + JSON.stringify(expected) + ')');
}
const near = (a, b, tol, label) => ok(Math.abs(a - b) <= tol, label + '  (' + a + ' vs ' + b + ')');

// A road east along the equator, 1 km a sample: 0.01° of longitude ≈ 1.112 km.
const road = (n, m) => Array.from({ length: n }, (_, i) => [i, m ? m(i) : 100, i * 0.009, 0]);

console.log('\n=== kmOnRoad ===\n');
const straight = road(40);
eq(S.kmOnRoad([0.0905, 0.001], straight, 0), 10, 'a place on the road is found at its km');
eq(S.kmOnRoad([0.09, 0.05], straight, 0), null, 'a place 5 km off the road is not on it');
eq(S.kmOnRoad(null, straight, 0), null, 'no coordinates, no place');
eq(S.kmOnRoad([0.09, 0], [], 0), null, 'no road, no place');
// Out 20 km east, then back west 0.5 km to the north: the road passes the same spot twice.
const loop = road(21).concat(Array.from({ length: 20 }, (_, i) => [21 + i, 100, (19 - i) * 0.009, 0.0045]));
eq(S.kmOnRoad([0.045, 0.002], loop, 0), 5, 'on the way out, the first pass');
eq(S.kmOnRoad([0.045, 0.002], loop, 18), 35, 'on the way back, the pass after the last day');
// East to km 6, then back west 1.2 km to the north: the road passes 1.2 km
// below the temple at km 3, and reaches it at km 9.
const side = road(7).concat([7, 8, 9, 10, 11].map((k) => [k, 100, (12 - k) * 0.009, 0.0108]));
eq(S.kmOnRoad([0.027, 0.0108], side, 0), 9, 'a pass within 1.5 km does not beat a real arrival further on');

console.log('\n=== elevationAt ===\n');
const hill = road(5, (i) => [0, 100, 200, 100, 0][i]);
eq([0, 1, 2, 4].map((k) => S.elevationAt(hill, k)), [0, 100, 200, 0], 'exact at every sample');
ok(S.elevationAt(hill, 1.5) > 150 && S.elevationAt(hill, 1.5) < 200, 'curved between samples, rising to the top');
eq([S.elevationAt(hill, -3), S.elevationAt(hill, 99)], [0, 0], 'clamped at both ends');

console.log('\n=== small pieces ===\n');
eq([320, 1280, 1440].map(S.columnWidth), [230, 300, 300], 'a column is 230–300 px');
eq(S.columnWidth(1000), 260, 'a quarter of the width between');
eq([1, 2, 8, 130].map(S.holdScreens), [1, 2, 4, 6], 'a rest of n days holds 1 + log2 n screens, at most 6');
eq([[10, 0], [10, 0.55], [10, 1], [130, 0.999]].map(([n, f]) => S.restIndex(n, f)), [0, 5, 9, 129], 'the line a rest shows as it is read');

console.log('\n=== layout ===\n');
const day = (date, coords, kind, extra) => Object.assign({ date, coords, kind: kind || 'offering', stageName: date, paragraphs: [date], weather: 'clear, 5°C' }, extra);
const kumano = road(37, (i) => 100 + 20 * Math.sin(i / 3));
const items = [
  day('2026-12-09', [0, 0], 'threshold'),
  day('2026-12-10', [0, 0], 'offering', { weather: 'light rain, 14°C' }),
  day('2026-12-11', [0.0324, 0]),
  day('2026-12-12', [0.1134, 0], 'meditation'),
  day('2026-12-13', [0.2565, 0], 'offering', { weather: 'light rain, 10°C' }),
  day('2026-12-14', [0.324, 0], 'meditation'),
  day('2026-12-15', [0.9, 0.3], 'meditation'),
  day('2026-12-16', [0.9, 0.31], 'threshold'),
];
const lay = S.layout({ items, profile: kumano, km: 36, W: 1280, H: 720, finished: true });
eq(lay.colW, 300, 'a laptop column');
eq(lay.days.map((p) => p.onRoad), [true, true, true, true, true, true, false, false], 'six days on the road, two off it');
ok(lay.days.every((p, i) => i === 0 || p.d >= lay.days[i - 1].d + lay.colW), 'columns never overlap: each at least a column after the last');
eq(lay.days[1].at, lay.days[0].at, 'two days at one place share their place');
ok(lay.days[1].d > lay.days[1].at, 'the second is written a column further along');
near(lay.ppk, 300 * 1.05 / 9, 1e-9, 'a typical day of walking spans one column (the days snap to whole-km samples: 0, 4, 13, 28, 36; median gap 9)');
ok(lay.days[6].at > lay.trackEnd && lay.days[7].at > lay.days[6].at, 'off the road, the days continue past the end of the track');
eq(lay.today, lay.days[7].at, 'today is the last day\'s place');
ok(lay.colophon > lay.days[7].d && lay.blank.from > lay.colophon && lay.paperW >= lay.blank.to, 'a finished scroll ends in its colophon, then blank paper');
ok(lay.paperW >= 3 * 1280, 'the paper is at least three screens long');
eq(lay.stretches.filter((w) => w.condition === 'rain').length, 1, 'the day it rained on the way is painted as rain (the first rain day had no distance)');
eq(lay.holds, [], 'no long rest, no hold');

const walking = S.layout({ items: items.slice(0, 3), profile: kumano, km: 36, W: 1280, H: 720, finished: false });
eq([walking.colophon, walking.blank], [null, null], 'a road still being walked has no colophon');
ok(walking.paperW > walking.trackEnd, 'and its paper runs past the end of the road');

const flat = S.layout({ items, profile: [], km: 0, W: 390, H: 844, finished: true });
eq(flat.colW, 230, 'a phone column');
eq(flat.days.map((p) => p.onRoad), Array(8).fill(false), 'with no profile every day is off the road');
ok(flat.days.every((p, i) => i === 0 || p.at > flat.days[i - 1].at), 'and they still read in order');
ok(flat.days[0].at >= flat.pre, 'after the preface');

const rest = { kind: 'stillness', date: '2026-11-28', coords: [0.9, 0.31], stageName: 'Okunoin', lines: Array.from({ length: 130 }, (_, i) => ({ text: 'line ' + i, date: '2026-07-' + (i % 28 + 1) })) };
const held = S.layout({ items: items.concat([rest]), profile: kumano, km: 36, W: 1280, H: 720, finished: true });
eq(held.holds.length, 1, 'a long rest holds the paper');
eq(held.holds[0].px, 6 * 720, 'for six screens at most');
eq(held.holds[0].item, rest, 'holding the rest');

console.log('\n=== heightAt ===\n');
ok([0, lay.pre / 2, lay.pre, lay.trackEnd, lay.paperW].every((d) => S.heightAt(lay, d) >= 0 && S.heightAt(lay, d) <= 1), 'between 0 and 1 everywhere');
eq(S.heightAt(lay, 10), S.heightAt(lay, lay.pre), 'the preface is level with the road\'s start');
ok(S.heightAt(lay, lay.paperW) < 0.1, 'after the road the ground settles low');
ok(S.heightAt(flat, 100) > 0 && S.heightAt(flat, 100) < 0.2, 'a flat road is low and gentle');

console.log('\n=== scrollMap ===\n');
const toy = { W: 1000, paperW: 3000, holds: [{ pan: 500, px: 800, item: 'R' }] };
const map = S.scrollMap(toy);
eq([map.span, map.total], [2000, 2800], 'the pan, plus the hold');
eq(map.holds, [{ start: 500, end: 1300 }], 'the hold\'s place in the page scroll');
eq(map.at(0), { pan: 0, hold: null }, 'starts at the right edge');
eq(map.at(500), { pan: 500, hold: null }, 'pans to the rest');
eq(map.at(900), { pan: 500, hold: { item: 'R', frac: 0.5 } }, 'then holds still while the scroll goes on');
eq(map.at(1400), { pan: 600, hold: null }, 'then pans on');
eq(map.at(99999), { pan: 2000, hold: null }, 'and stops at the end');

console.log('\n=== duckState ===\n');
const toyLay = { W: 1000, colW: 300, today: 2000, days: [{ item: { kind: 'meditation' }, at: 900 }, { item: { kind: 'offering' }, at: 1400 }] };
eq(S.duckState(toyLay, 0, null), { d: 500, still: false }, 'walks at the middle of the screen');
eq(S.duckState(toyLay, 400, null), { d: 900, still: true }, 'sits at a meditation');
eq(S.duckState(toyLay, 900, null), { d: 1400, still: false }, 'walks past an offering');
eq(S.duckState(toyLay, 1800, null), { d: 2000, still: true }, 'stops at today');
eq(S.duckState(toyLay, 200, { item: 'R', frac: 0.3 }).still, true, 'sits through a rest');

console.log('\n=== words ===\n');
eq(S.dateSpan('2026-12-09', '2026-12-16'), 'December 9 – 16, 2026', 'one month');
eq(S.dateSpan('2026-04-22', '2026-12-08'), 'April 22 – December 8, 2026', 'one year');
eq(S.dateSpan('2026-12-09', '2027-02-05'), 'December 9, 2026 – February 5, 2027', 'two years');
eq(S.dateSpan('2026-12-09', '2026-12-09'), 'December 9, 2026', 'one day');
eq(S.colophonLines({ name: 'Kumano Kodō', nameJa: '熊野古道', startedAt: '2026-12-09', restedAt: '2026-12-16', lastDate: '2026-12-16', km: 36 }),
  ['熊野古道 · Kumano Kodō', 'December 9 – 16, 2026', '36 km · 8 days on the road'], 'Kumano\'s colophon');
eq(S.colophonLines({ name: 'Shikoku Henro', startedAt: '2026-04-22', restedAt: '2026-07-29', lastDate: '2026-12-08', km: 1200 }),
  ['Shikoku Henro', 'April 22 – December 8, 2026', '1200 km · 99 days on the road · 132 days at rest'], 'Shikoku\'s, with its rest');
eq(S.prefaceLine('Kumano Kodō', { date: '2026-12-09', stageName: 'Takijiri-oji' }), 'Kumano Kodō · set out December 9, 2026, from Takijiri-oji.', 'the preface');
eq(S.prefaceLine('Kumano Kodō', undefined), 'Kumano Kodō.', 'a preface with no days yet');

console.log('\n=== moonsToDark ===\n');
const base = Date.parse('2026-12-16T12:00:00Z');
const synthetic = (date) => ((0.5 + (date - base) / 86400000 / 29.53) % 1 + 1) % 1;
const moons = S.moonsToDark(base, synthetic, 3);
eq(moons.map((d) => (d - base) / 86400000), [3, 6, 9, 12], 'every third night until the dark moon');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
```

- [ ] **Step 2: Run it to verify it fails**

Run: `node js/walk-scroll-core.test.js`
Expected: FAIL with `Cannot find module './walk-scroll-core.js'`.

- [ ] **Step 3: Write the core**

Create `js/walk-scroll-core.js`:

```js
/* /walk — the scroll's pure core: where each day sits on the paper, how long
 * the paper is, where scrolling holds still for a long rest, and the words
 * a finished scroll closes with. No DOM.
 *
 * Reading distance d runs from the scroll's right edge (0) leftward, the way
 * an emaki is unrolled. Loaded by walk.html after js/walk-core.js, and by its
 * test in Node.
 */
(function (root) {
  'use strict';

  var Core = root.WalkCore || (typeof require === 'function' ? require('./walk-core.js') : null);
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  var DAY_MS = 86400000;
  var NEAR_ROAD_KM = 1.5;
  var CLOSE_KM = 0.5;
  var LOOKAHEAD_KM = 150;
  var BACKTRACK_KM = 2;
  var MAX_HOLD_SCREENS = 6;

  function rad(d) { return d * Math.PI / 180; }

  function haversineKm(a, b) {
    var dLat = rad(b[1] - a[1]), dLon = rad(b[0] - a[0]);
    var h = Math.pow(Math.sin(dLat / 2), 2) + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.pow(Math.sin(dLon / 2), 2);
    return 12742.0176 * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  // The road can pass near a place before it arrives (a side path to a
  // temple) and cross its own path (Shikoku is a loop), so a day is looked
  // for only ahead of the last one: the first pass that truly reaches it,
  // else the closest pass within reach.
  function kmOnRoad(coords, profile, fromKm) {
    if (!Array.isArray(coords) || !profile || !profile.length) return null;
    var start = (fromKm || 0) - BACKTRACK_KM;
    var passes = [], cur = null;
    for (var i = 0; i < profile.length; i++) {
      var p = profile[i];
      if (p[0] < start) continue;
      if (p[0] > (fromKm || 0) + LOOKAHEAD_KM && !cur) break;
      var dist = haversineKm(coords, [p[2], p[3]]);
      if (dist <= NEAR_ROAD_KM) {
        if (!cur) { cur = { km: p[0], dist: dist }; passes.push(cur); }
        else if (dist < cur.dist) { cur.km = p[0]; cur.dist = dist; }
      } else {
        cur = null;
      }
    }
    if (!passes.length) return null;
    for (var k = 0; k < passes.length; k++) if (passes[k].dist <= CLOSE_KM) return passes[k].km;
    return passes.reduce(function (a, b) { return b.dist < a.dist ? b : a; }).km;
  }

  function elevationAt(profile, km) {
    var n = profile.length;
    if (km <= profile[0][0]) return profile[0][1];
    if (km >= profile[n - 1][0]) return profile[n - 1][1];
    var lo = 0, hi = n - 1;
    while (hi - lo > 1) { var mid = (lo + hi) >> 1; if (profile[mid][0] <= km) lo = mid; else hi = mid; }
    var p0 = profile[Math.max(0, lo - 1)][1], p1 = profile[lo][1], p2 = profile[hi][1], p3 = profile[Math.min(n - 1, hi + 1)][1];
    var t = (km - profile[lo][0]) / (profile[hi][0] - profile[lo][0]);
    return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
  }

  function columnWidth(W) {
    return Math.round(Math.max(230, Math.min(300, W * 0.26)));
  }

  function holdScreens(days) {
    return Math.min(MAX_HOLD_SCREENS, 1 + Math.log2(Math.max(1, days)));
  }

  function restIndex(n, frac) {
    return Math.min(n - 1, Math.max(0, Math.floor(frac * n)));
  }

  function median(xs) {
    var s = xs.slice().sort(function (a, b) { return a - b; });
    return s[Math.floor(s.length / 2)];
  }

  // Each day sits at its place on the road (at), and is written a column
  // after the last one if it would overlap it (d): the thread from its words
  // to its place then leans. A typical day of walking spans one column.
  function layout(o) {
    var W = o.W, H = o.H, profile = o.profile || [];
    var colW = columnWidth(W);
    var fromKm = 0;
    var placed = o.items.map(function (item) {
      var km = kmOnRoad(item.coords, profile, fromKm);
      if (km !== null) fromKm = km;
      return { item: item, km: km };
    });
    var kms = placed.filter(function (p) { return p.km !== null; }).map(function (p) { return p.km; })
      .filter(function (k, i, all) { return all.indexOf(k) === i; }).sort(function (a, b) { return a - b; });
    var gaps = kms.slice(1).map(function (k, i) { return k - kms[i]; });
    var ppk = gaps.length ? colW * 1.05 / median(gaps) : colW / 10;
    var pre = Math.max(W * 0.62, colW + 160);
    var trackEnd = pre + (profile.length ? (o.km || 0) * ppk : 0);

    var days = [], last = -Infinity, passage = null;
    placed.forEach(function (p) {
      var at;
      if (p.km !== null) at = pre + p.km * ppk;
      else {
        at = passage === null ? Math.max(trackEnd + colW * 0.9, last + colW) : Math.max(passage + colW * 1.15, last + colW);
        passage = at;
      }
      var d = Math.max(at, last + colW);
      days.push({ item: p.item, at: at, d: d, onRoad: p.km !== null });
      last = d;
    });

    var today = days.length ? days[days.length - 1].at : pre;
    var lastD = days.length ? days[days.length - 1].d : pre;
    var colophon = null, blank = null, end;
    if (o.finished) {
      colophon = lastD + colW * 1.3;
      blank = { from: colophon + colW * 0.8, to: colophon + colW * 0.8 + W };
      end = blank.to;
    } else {
      end = Math.max(lastD + colW, trackEnd) + W * 0.6;
    }
    var paperW = Math.max(end, 3 * W);
    var span = paperW - W;

    var holds = days.filter(function (p) { return p.item.kind === 'stillness'; }).map(function (p) {
      return { pan: Math.max(0, Math.min(span, p.at - W / 2)), px: Math.round(holdScreens(p.item.lines.length) * H), item: p.item };
    });

    var stretches = [];
    days.forEach(function (p, i) {
      var from = i ? days[i - 1].at : Math.max(0, p.at - colW * 0.6);
      if (p.at > from) stretches.push({ from: from, to: p.at, condition: Core.weatherCondition(p.item.weather) });
    });

    var ms = profile.map(function (q) { return q[1]; });
    return {
      W: W, H: H, colW: colW, ppk: ppk, pre: pre, trackEnd: trackEnd, paperW: paperW,
      today: today, colophon: colophon, blank: blank, days: days, holds: holds, stretches: stretches,
      profile: profile, minM: ms.length ? Math.min.apply(null, ms) : 0, maxM: ms.length ? Math.max.apply(null, ms) : 1
    };
  }

  function heightAt(lay, d) {
    var profile = lay.profile;
    if (!profile.length) return 0.12 + 0.05 * Math.sin(d / 520);
    var norm = function (m) { return (m - lay.minM) / ((lay.maxM - lay.minM) || 1); };
    if (d <= lay.pre) return norm(profile[0][1]);
    if (d <= lay.trackEnd) return norm(elevationAt(profile, (d - lay.pre) / lay.ppk));
    var t = Math.min(1, (d - lay.trackEnd) / (lay.colW * 1.2));
    return norm(profile[profile.length - 1][1]) * (1 - t) + 0.04 * t;
  }

  // Page scroll → pan. The paper pans one pixel per pixel scrolled, except
  // through a long rest, where it holds still while the scroll goes on.
  function scrollMap(lay) {
    var span = Math.max(0, lay.paperW - lay.W);
    var holds = lay.holds.slice().sort(function (a, b) { return a.pan - b.pan; });
    var total = span + holds.reduce(function (sum, h) { return sum + h.px; }, 0);
    var spans = [], used = 0, pan = 0;
    holds.forEach(function (h) { used += h.pan - pan; pan = h.pan; spans.push({ start: used, end: used + h.px }); used += h.px; });
    function at(s) {
      s = Math.max(0, Math.min(total, s));
      var used = 0, pan = 0;
      for (var i = 0; i < holds.length; i++) {
        var h = holds[i];
        if (s - used <= h.pan - pan) return { pan: pan + (s - used), hold: null };
        used += h.pan - pan; pan = h.pan;
        if (s - used < h.px) return { pan: pan, hold: { item: h.item, frac: (s - used) / h.px } };
        used += h.px;
      }
      return { pan: Math.min(span, pan + (s - used)), hold: null };
    }
    return { span: span, total: total, holds: spans, at: at };
  }

  // The duck walks at the middle of the screen, sits at a meditation and
  // through a rest, and stops at today's place.
  function duckState(lay, pan, hold) {
    var center = pan + lay.W / 2;
    var d = Math.min(center, lay.today);
    var still = !!hold || center >= lay.today || lay.days.some(function (p) {
      return p.item.kind === 'meditation' && Math.abs(p.at - center) < lay.colW * 0.35;
    });
    return { d: d, still: still };
  }

  function parts(iso) { return { y: iso.slice(0, 4), m: MONTHS[Number(iso.slice(5, 7)) - 1], d: Number(iso.slice(8, 10)) }; }

  function dateSpan(a, b) {
    var x = parts(a), y = parts(b);
    if (x.y !== y.y) return x.m + ' ' + x.d + ', ' + x.y + ' – ' + y.m + ' ' + y.d + ', ' + y.y;
    if (x.m !== y.m) return x.m + ' ' + x.d + ' – ' + y.m + ' ' + y.d + ', ' + x.y;
    if (x.d !== y.d) return x.m + ' ' + x.d + ' – ' + y.d + ', ' + x.y;
    return x.m + ' ' + x.d + ', ' + x.y;
  }

  function daysBetween(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / DAY_MS); }

  function colophonLines(p) {
    var walked = daysBetween(p.startedAt, p.restedAt || p.lastDate) + 1;
    var rested = p.restedAt ? daysBetween(p.restedAt, p.lastDate) : 0;
    var figures = p.km + ' km · ' + walked + ' days on the road' + (rested > 0 ? ' · ' + rested + ' days at rest' : '');
    return [(p.nameJa ? p.nameJa + ' · ' : '') + p.name, dateSpan(p.startedAt, p.lastDate), figures];
  }

  function prefaceLine(name, first) {
    if (!first) return name + '.';
    var x = parts(first.date);
    return name + ' · set out ' + x.m + ' ' + x.d + ', ' + x.y + ', from ' + first.stageName + '.';
  }

  // The nights from tomorrow until the moon goes dark, every few nights.
  function moonsToDark(nowMs, phaseOf, every) {
    var out = [], prev = phaseOf(new Date(nowMs));
    for (var k = 1; k <= 31; k++) {
      var date = new Date(nowMs + k * DAY_MS);
      var phase = phaseOf(date);
      if (phase < prev) break;
      if (k % every === 0) out.push(date);
      prev = phase;
    }
    return out;
  }

  var api = {
    NEAR_ROAD_KM: NEAR_ROAD_KM,
    CLOSE_KM: CLOSE_KM,
    LOOKAHEAD_KM: LOOKAHEAD_KM,
    kmOnRoad: kmOnRoad,
    elevationAt: elevationAt,
    columnWidth: columnWidth,
    holdScreens: holdScreens,
    restIndex: restIndex,
    layout: layout,
    heightAt: heightAt,
    scrollMap: scrollMap,
    duckState: duckState,
    dateSpan: dateSpan,
    colophonLines: colophonLines,
    prefaceLine: prefaceLine,
    moonsToDark: moonsToDark
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WalkScrollCore = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
```

- [ ] **Step 4: Run it to verify it passes**

Run: `node js/walk-scroll-core.test.js`
Expected: `NN passed, 0 failed`.

If a `layout` expectation built from the synthetic Kumano disagrees with the code, check the arithmetic in the test first. The day coordinates are on a road of 1 km samples at 0.009° steps, so km = lon / 0.009. Record any corrected expectation as a ruling. Never bend the code to a wrong number.

- [ ] **Step 5: Commit**

```bash
git add js/walk-scroll-core.js js/walk-scroll-core.test.js
git commit -m "feat(walk): the scroll's core — where each day sits, and where the paper holds still

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: The unroll on the page

**Files:**
- Create: `js/walk-scroll.js`, `css/walk-scroll.css`
- Modify: `walk.html` (defs, the section, the stylesheet, the scripts), `js/walk.js` (`main` mounts the scroll)
- Test: `js/walk-scroll-page.test.js`

**Interfaces:**
- Consumes: everything Task 3 exports. Also `WalkCore.formatDate`, `kanjiFor`, `lineText`, `stillnessSpan`, `sealFor`, `groupRest`; `Moon.renderMoon(el, phase, { isDark })` and `Moon.getMoonPhase(date)`.
- Produces: `window.WalkScroll.mount({ items, scroll, pilgrimage, finished, now, companion, routeName }): boolean` (true when pinned) and `window.WalkScroll.debug(): { top, total, holds }` (the camera uses this).

- [ ] **Step 1: Write the failing structural test**

Create `js/walk-scroll-page.test.js`:

```js
/* =============================================
   /walk — the unroll's page wiring and its safety rules

   Run via:  node js/walk-scroll-page.test.js
   ============================================= */
'use strict';
const fs = require('fs');
const path = require('path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const html = read('walk.html');
const js = read('js/walk-scroll.js');
const css = read('css/walk-scroll.css');
const walk = read('js/walk.js');

let passed = 0, failed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}

console.log('\n=== the page ===\n');
ok(/<section class="walk-unroll" id="walk-unroll"[^>]*hidden>/.test(html), 'the scroll starts hidden: without its script the journal is the page');
ok(html.indexOf('id="walk-unroll"') > html.indexOf('class="walk-opening-after"') && html.indexOf('id="walk-unroll"') < html.indexOf('<main class="walk-main">'), 'between the opening and the journal');
const order = ['js/walk-core.js', 'js/walk-scroll-core.js', 'js/walk-opening.js', 'js/walk-scroll.js', 'js/walk.js'].map((f) => html.indexOf('src="' + f + '"'));
ok(order.every((i, k) => i > 0 && (k === 0 || i > order[k - 1])), 'scripts load core first, page last');
ok(/<link rel="stylesheet" href="css\/walk-scroll\.css">/.test(html), 'its stylesheet is linked');
ok(['walk-ridge-wash', 'walk-ground-wash', 'walk-bleed'].every((id) => html.includes('id="' + id + '"')), 'its gradients and ink-bleed filter are defined');

console.log('\n=== safety ===\n');
ok(!/innerHTML|insertAdjacentHTML|outerHTML/.test(js), 'feed text only ever reaches the page as text');
ok(/prefers-reduced-motion: reduce/.test(js) && /CSS\.supports\('position', 'sticky'\)/.test(js) && /MIN_PINNED_H = 560/.test(js), 'pinned only with motion allowed, sticky and svh, and a tall enough screen');
ok(/function apply\(\)[\s\S]*root\.hidden = true[\s\S]*classList\.remove\('walk-unrolled'\)/.test(js), 'unpinning hides the scroll and gives the journal back');
ok(/body\.walk-unrolled \.walk-journey/.test(css), 'the journal steps aside only while the scroll is pinned');
ok(!/walk-unroll|walk-scroll/.test(read('css/styles.css')) && !/WalkScroll/.test(read('js/main.js')), 'nothing lands in the shared files');

console.log('\n=== the page mounts it ===\n');
ok(/window\.WalkScroll\.mount\(/.test(walk) && /Core\.groupRest\(entries\)\.slice\(\)\.reverse\(\)/.test(walk), 'walk.js hands over the days, oldest first');
ok(/try \{\s*window\.WalkScroll\.mount/.test(walk), 'a failed scroll cannot take the journal down');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
```

- [ ] **Step 2: Run it to verify it fails**

Run: `node js/walk-scroll-page.test.js`
Expected: FAIL with `ENOENT` for `js/walk-scroll.js`.

- [ ] **Step 3: The page's markup**

In `walk.html`:

1. In the hidden `<svg class="walk-defs">`'s `<defs>`, after the `paper-grain` filter, add:

```html
      <!-- The unroll's washes (js/walk-scroll.js): ridges and ground fade downward -->
      <linearGradient id="walk-ridge-wash" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0.3" stop-color="currentColor" stop-opacity="0.16"/>
        <stop offset="0.9" stop-color="currentColor" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="walk-ground-wash" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="currentColor" stop-opacity="0.07"/>
        <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
      </linearGradient>
      <!-- Rain: the ground's ink bleeds as on wet paper -->
      <filter id="walk-bleed" x="-5%" y="-60%" width="110%" height="220%">
        <feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="2" seed="5" result="noise"/>
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="4"/>
        <feGaussianBlur stdDeviation="1.4"/>
      </filter>
```

2. After `<div class="walk-opening-after" aria-hidden="true"></div>`, add:

```html
  <section class="walk-unroll" id="walk-unroll" aria-label="The duck's days, as a scroll" hidden>
    <div class="walk-unroll-stage">
      <div class="walk-unroll-layer" data-depth="far" aria-hidden="true"></div>
      <div class="walk-unroll-layer" data-depth="near" aria-hidden="true"></div>
      <div class="walk-unroll-layer walk-unroll-paper"></div>
      <img class="walk-unroll-duck" src="assets/duck/duck-still.png" width="44" height="44" alt="">
    </div>
    <p class="walk-visually-hidden" id="walk-unroll-live" aria-live="polite"></p>
  </section>
```

3. After `<link rel="stylesheet" href="css/walk.css">`, add `<link rel="stylesheet" href="css/walk-scroll.css">`.

4. The script list becomes:

```html
  <script src="js/moon.js"></script>
  <script src="js/universe.js"></script>
  <script src="js/main.js"></script>
  <script src="js/sunpath-math.js" defer></script>
  <script src="js/walk-core.js" defer></script>
  <script src="js/walk-scroll-core.js" defer></script>
  <script src="js/walk-opening.js" defer></script>
  <script src="js/walk-scroll.js" defer></script>
  <script src="js/walk.js" defer></script>
```

In `css/walk.css`, give the defs their ink so the gradients follow the theme. Add after the existing `.walk-defs { … }` rule:

```css
.walk-defs { color: var(--walk-ink); }
```

- [ ] **Step 4: The stylesheet**

Create `css/walk-scroll.css`:

```css
/* /walk — the unroll (js/walk-scroll.js). Loaded by walk.html only.
   Paper, ink and theme come from css/walk.css's --walk-* properties. */

:root {
  --walk-mist: rgba(248, 243, 232, 0.95);
  --walk-mist-gold: rgba(236, 220, 182, 0.7);
  --walk-scroll-edge: rgba(60, 40, 20, 0.18);
}
[data-theme="dark"] {
  --walk-mist: rgba(34, 30, 25, 0.92);
  --walk-mist-gold: rgba(96, 78, 46, 0.45);
  --walk-scroll-edge: rgba(240, 235, 225, 0.14);
}

body.walk-unrolled .walk-journey,
body.walk-unrolled .walk-empty { display: none; }

.walk-visually-hidden {
  position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0;
  overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0;
}
.walk-unroll-probe { position: absolute; top: 0; left: -9999px; width: 1px; height: 100svh; visibility: hidden; pointer-events: none; }

.walk-unroll { position: relative; z-index: 1; }
.walk-unroll[hidden] { display: none; }
.walk-unroll-stage {
  position: sticky;
  top: 0;
  height: 100svh;
  overflow: hidden;
  background: var(--walk-parchment);
  color: var(--walk-ink);
}
body.constellation .walk-unroll-stage { background: transparent; }
/* The scroll's mounting: a fine line near each edge of the paper. */
.walk-unroll-stage::before,
.walk-unroll-stage::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  height: 1px;
  background: var(--walk-scroll-edge);
  z-index: 3;
}
.walk-unroll-stage::before { top: 5svh; }
.walk-unroll-stage::after { bottom: 5svh; }

.walk-unroll-layer { position: absolute; top: 0; left: 0; height: 100%; will-change: transform; }
.walk-unroll-layer > svg { position: absolute; top: 0; overflow: visible; }
.walk-ridge { fill: url(#walk-ridge-wash); }
.walk-ground-fill { fill: url(#walk-ground-wash); }
.walk-ground {
  fill: none;
  stroke: var(--walk-ink);
  stroke-width: 2.3;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0.78;
  filter: url(#brush-fiber);
}
.walk-ground.is-ahead { stroke-dasharray: 1.5 7; opacity: 0.4; filter: none; }
.walk-ground-over { fill: none; stroke-linecap: round; }
.walk-ground-over.is-rain { stroke: var(--walk-ink); stroke-width: 4.5; opacity: 0.16; filter: url(#walk-bleed); }
.walk-ground-over.is-snow,
.walk-ground-over.is-fog { stroke: var(--walk-parchment); stroke-width: 3.2; opacity: 0.55; }

.walk-site { position: absolute; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; color: var(--walk-ink-soft); }
.walk-site small { font-family: var(--font-ui, "Lato"), sans-serif; font-size: 9px; letter-spacing: 0.08em; color: var(--walk-ink-softer); margin-bottom: 2px; }
.walk-site span { writing-mode: vertical-rl; font-size: 12px; letter-spacing: 0.12em; white-space: nowrap; }
.walk-site i { display: block; width: 1px; height: 12px; background: var(--walk-ink-faintest); margin-top: 3px; }
.walk-site.is-ahead { opacity: 0.45; }

.walk-scroll-day { position: absolute; top: 9svh; box-sizing: border-box; padding: 0 14px; }
.walk-scroll-date {
  font-family: var(--font-ui, "Lato"), sans-serif;
  font-size: 0.64rem;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--walk-ink-softer);
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.walk-scroll-moon canvas { width: 14px !important; height: 14px !important; display: block; }
.walk-scroll-place { font-style: italic; font-size: 0.92rem; color: var(--walk-ink-soft); margin: 0.25rem 0 0.5rem; }
.walk-scroll-place b { font-style: normal; font-weight: 400; margin-left: 0.35rem; color: var(--walk-ink-softer); }
.walk-scroll-glyph { font-size: 1.15rem; margin-bottom: 0.35rem; }
.walk-scroll-text { font-size: 1.12rem; line-height: 1.45; margin: 0; }
.walk-scroll-day--threshold .walk-scroll-text { font-style: italic; font-size: 1.2rem; }
.walk-scroll-heard { font-style: italic; font-size: 0.82rem; color: var(--walk-ink-soft); margin-top: 0.55rem; }
.walk-scroll-steps { display: flex; align-items: center; gap: 0.6rem; margin-top: 0.7rem; }
.walk-scroll-steps button {
  font: inherit;
  font-size: 1rem;
  line-height: 1;
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  border: 1px solid var(--walk-ink-faintest);
  background: transparent;
  color: var(--walk-ink-soft);
  cursor: pointer;
}
.walk-scroll-steps button:focus-visible { outline: 1px solid var(--walk-ink-soft); outline-offset: 2px; }
.walk-scroll-steps span {
  font-family: var(--font-ui, "Lato"), sans-serif;
  font-size: 0.62rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--walk-ink-softer);
}

.walk-thread { position: absolute; overflow: visible; pointer-events: none; }
.walk-thread line { stroke: var(--walk-ink-faintest); stroke-width: 1; }

.walk-scroll-stamp {
  position: absolute;
  top: calc(5svh + 6px);
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: 1.6px solid var(--walk-red-seal);
  color: var(--walk-red-seal);
  display: grid;
  place-items: center;
  font-size: 11px;
  line-height: 1.05;
  writing-mode: vertical-rl;
  opacity: 0.85;
  transform: rotate(-6deg);
}

.walk-scroll-wash {
  position: absolute;
  pointer-events: none;
  -webkit-mask-image: linear-gradient(to right, transparent, #000 18%, #000 82%, transparent);
          mask-image: linear-gradient(to right, transparent, #000 18%, #000 82%, transparent);
}
.walk-scroll-wash.is-rain { background: repeating-linear-gradient(104deg, transparent 0 13px, color-mix(in srgb, var(--walk-ink) 13%, transparent) 13px 14px, transparent 14px 29px); }
.walk-scroll-wash.is-snow { background-image: radial-gradient(circle, color-mix(in srgb, var(--walk-ink) 30%, transparent) 1px, transparent 1.7px); background-size: 23px 29px; }
.walk-scroll-wash.is-fog { background: linear-gradient(transparent, var(--walk-mist) 75%); }
.walk-scroll-wash.is-cloud { background: radial-gradient(closest-side, color-mix(in srgb, var(--walk-ink) 9%, transparent), transparent); -webkit-mask-image: none; mask-image: none; }

/* Mist between days, as emaki divide their scenes. */
.walk-mist {
  position: absolute;
  pointer-events: none;
  border-radius: 999px;
  filter: blur(3px);
  background: linear-gradient(to right, transparent, var(--walk-mist) 22%, var(--walk-mist) 78%, transparent);
}
.walk-mist.is-gold { background: linear-gradient(to right, transparent, var(--walk-mist-gold) 22%, var(--walk-mist-gold) 78%, transparent); }

.walk-scroll-preface { position: absolute; top: 12svh; display: flex; flex-direction: row-reverse; gap: 1.4rem; align-items: flex-start; }
.walk-scroll-title { writing-mode: vertical-rl; font-size: 2.6rem; letter-spacing: 0.3em; color: var(--walk-ink); }
.walk-scroll-subtitle { writing-mode: vertical-rl; font-size: 1rem; line-height: 1.9; color: var(--walk-ink-soft); font-style: italic; max-height: 60svh; }

.walk-scroll-colophon { position: absolute; top: 12svh; display: flex; flex-direction: row-reverse; gap: 1.1rem; }
.walk-scroll-colophon-line { writing-mode: vertical-rl; font-size: 0.98rem; line-height: 1.8; color: var(--walk-ink-soft); }
.walk-scroll-seal {
  width: 54px;
  height: 54px;
  border-radius: 50%;
  border: 2px solid var(--walk-red-seal);
  color: var(--walk-red-seal);
  display: grid;
  place-items: center;
  font-size: 15px;
  letter-spacing: 0.05em;
  transform: rotate(-8deg);
  opacity: 0.85;
}
.walk-scroll-seal.is-name { font-size: 11px; font-style: italic; }

.walk-scroll-moons { position: absolute; display: flex; flex-direction: row-reverse; gap: 22px; align-items: center; }
.walk-scroll-moons canvas { width: 16px !important; height: 16px !important; opacity: 0.7; display: block; }
.walk-scroll-fog { position: absolute; margin: 0; font-style: italic; color: var(--walk-ink-softer); font-size: 1rem; }

.walk-unroll-duck,
.walk-unroll-companion { position: absolute; top: 0; left: 0; width: 44px; height: 44px; z-index: 2; will-change: transform; }
/* Dōgyō Ninin: a second, inkless walker beside the duck. */
.walk-unroll-companion { filter: brightness(0); opacity: 0.12; z-index: 1; }
[data-theme="dark"] .walk-unroll-companion { filter: brightness(0) invert(1); opacity: 0.1; }
.walk-unroll-crow { position: absolute; top: 0; left: 0; color: var(--walk-ink); fill: currentColor; opacity: 0.82; z-index: 2; will-change: transform; }
.walk-crow-legs { fill: none; stroke: currentColor; stroke-width: 1.1; stroke-linecap: round; }
```

- [ ] **Step 5: The module**

Create `js/walk-scroll.js`:

```js
/* /walk — the unroll: the current pilgrimage as a hand-scroll, read right to
 * left as the page scrolls down. js/walk-scroll-core.js decides where every
 * day sits; this file draws the paper and moves it.
 *
 * Pinned only when motion is allowed, sticky and svh exist, and the small
 * viewport is at least 560px tall; otherwise the journal below reads every
 * day, stacked. A frame reads the scroll position, then writes transforms:
 * the paper, the two ridges at slower speeds, the duck and its companion.
 * Boxes are measured only when the scroll is built, on load and on resize.
 */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var TILE = 2048;
  var STEP_PX = 6;
  var MIN_PINNED_H = 560;
  var EASE = 0.14;
  var DUCK_SRC = { walking: 'assets/duck/duck.gif', still: 'assets/duck/duck-still.png' };
  var LAYERS = { far: { speed: 0.78, lift: 0.15, smooth: 2.4 }, near: { speed: 0.9, lift: 0.07, smooth: 1.1 } };
  var WEATHER_WASH = ['rain', 'snow', 'fog', 'cloud'];
  var WEATHER_GROUND = ['rain', 'snow', 'fog'];

  var root, stage, paper, far, near, duck, live, probe, companion, crow;
  var opts = null, s = null, resizeTimer = 0, lastW = 0, lastH = 0;

  function make(tag, cls, parent) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (parent) parent.appendChild(el);
    return el;
  }

  function svg(tag, attrs, parent) {
    var el = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(el);
    return el;
  }

  function capable() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    if (!window.CSS || !CSS.supports('position', 'sticky') || !CSS.supports('height', '100svh')) return false;
    return probe.offsetHeight >= MIN_PINNED_H;
  }

  function dark() { return document.documentElement.getAttribute('data-theme') === 'dark'; }

  function moonInto(el, date) {
    if (window.Moon) window.Moon.renderMoon(el, window.Moon.getMoonPhase(date), { isDark: dark() });
  }

  function noon(iso) { return new Date(iso + 'T12:00:00Z'); }

  // --- geometry ---

  function xOf(d) { return s.lay.paperW - d; }

  function yAt(d, lift, smooth) {
    var C = window.WalkScrollCore, h = 0;
    if (smooth) {
      for (var k = -4; k <= 4; k++) h += C.heightAt(s.lay, d + k * smooth / 4);
      h /= 9;
    } else {
      h = C.heightAt(s.lay, d);
    }
    return s.base - (lift || 0) - h * s.relief;
  }

  function linePath(d0, d1, lift, smooth) {
    var p = '';
    for (var d = d1; d > d0; d -= STEP_PX) p += (p ? 'L' : 'M') + xOf(d).toFixed(1) + ' ' + yAt(d, lift, smooth).toFixed(1);
    return p + (p ? 'L' : 'M') + xOf(d0).toFixed(1) + ' ' + yAt(d0, lift, smooth).toFixed(1);
  }

  function closeBelow(path, d0, d1) {
    return path + 'L' + xOf(d0).toFixed(1) + ' ' + s.H + 'L' + xOf(d1).toFixed(1) + ' ' + s.H + 'Z';
  }

  // --- the ground and the ridges, in tiles so only those near the screen draw ---

  function tiles(layer, draw) {
    var list = [];
    for (var x0 = 0; x0 < s.lay.paperW; x0 += TILE) {
      var x1 = Math.min(s.lay.paperW, x0 + TILE);
      var t = svg('svg', { width: x1 - x0 + 2, height: s.H, viewBox: x0 + ' 0 ' + (x1 - x0 + 2) + ' ' + s.H, 'aria-hidden': 'true' }, layer);
      t.style.left = x0 + 'px';
      draw(t, s.lay.paperW - x1, s.lay.paperW - x0);
      list.push({ el: t, x0: x0, x1: x1, shown: true });
    }
    return list;
  }

  function drawRidge(cfg) {
    return function (t, d0, d1) {
      var lift = s.H * cfg.lift, smooth = s.lay.colW * cfg.smooth;
      svg('path', { class: 'walk-ridge', d: closeBelow(linePath(d0, d1, lift, smooth), d0, d1) }, t);
    };
  }

  function piece(t, d0, d1, from, to, cls) {
    var a = Math.max(d0, from), b = Math.min(d1, to);
    if (b - a >= 1) svg('path', { class: cls, d: linePath(a, b) }, t);
  }

  function drawGround(t, d0, d1) {
    var lay = s.lay, walked = s.opts.finished ? lay.paperW : lay.today;
    svg('path', { class: 'walk-ground-fill', d: closeBelow(linePath(d0, d1), d0, d1) }, t);
    piece(t, d0, d1, 0, walked, 'walk-ground');
    if (!s.opts.finished) piece(t, d0, d1, walked, lay.paperW, 'walk-ground is-ahead');
    lay.stretches.forEach(function (w) {
      if (WEATHER_GROUND.indexOf(w.condition) >= 0) piece(t, d0, d1, w.from, w.to, 'walk-ground-over is-' + w.condition);
    });
  }

  // --- what is written and placed on the paper ---

  function drawWeather() {
    var lay = s.lay, top = s.H * 0.44;
    lay.stretches.forEach(function (w) {
      if (WEATHER_WASH.indexOf(w.condition) < 0) return;
      var h = yAt(w.to) - top;
      if (h < 20) return;
      var el = make('div', 'walk-scroll-wash is-' + w.condition, paper);
      el.style.left = xOf(w.to + lay.colW * 0.35) + 'px';
      el.style.width = (w.to - w.from + lay.colW * 0.7) + 'px';
      el.style.top = top + 'px';
      el.style.height = h + 'px';
    });
    lay.days.forEach(function (p, i) {
      if (!i) return;
      var a = lay.days[i - 1].at;
      if (p.at - a < lay.colW * 0.5) return;
      var mid = (a + p.at) / 2, y = yAt(mid, s.H * 0.05, lay.colW);
      band(mid, y - s.H * 0.06, lay.colW * 1.8, s.H * 0.045, i % 2 ? '' : ' is-gold');
      band(mid, y + s.H * 0.015, lay.colW * 1.3, s.H * 0.03, '');
    });
  }

  function band(d, top, w, h, cls) {
    var el = make('div', 'walk-mist' + cls, paper);
    el.style.left = (xOf(d) - w / 2) + 'px';
    el.style.top = top + 'px';
    el.style.width = w + 'px';
    el.style.height = h + 'px';
  }

  function drawPreface() {
    var o = s.opts, p = o.pilgrimage || {}, sc = o.scroll || {};
    var name = p.name || sc.name || o.routeName || '';
    var first = s.lay.days.length ? s.lay.days[0].item : undefined;
    var pre = make('div', 'walk-scroll-preface', paper);
    make('div', 'walk-scroll-title', pre).textContent = p.nameJa || sc.nameJa || name;
    make('div', 'walk-scroll-subtitle', pre).textContent = window.WalkScrollCore.prefaceLine(name, first);
    pre.style.left = xOf(s.lay.pre * 0.55) + 'px';
  }

  function drawSites() {
    var sc = s.opts.scroll, lay = s.lay;
    if (!sc || !sc.profile || !sc.profile.length) return;
    var made = sc.sites.map(function (site) {
      var d = lay.pre + site.km * lay.ppk;
      var el = make('div', 'walk-site' + (!s.opts.finished && d > lay.today ? ' is-ahead' : ''), paper);
      if (typeof site.n === 'number') make('small', '', el).textContent = String(site.n);
      make('span', '', el).textContent = site.ja || site.name;
      make('i', '', el);
      el.style.left = xOf(d) + 'px';
      return { el: el, d: d };
    });
    made.forEach(function (m) { m.h = m.el.offsetHeight; });
    made.forEach(function (m) { m.el.style.top = (yAt(m.d) - m.h - 4) + 'px'; });
  }

  function drawDays() {
    var lay = s.lay, C = window.WalkCore, last = lay.days.length - 1;
    s.cols = lay.days.map(function (p, i) {
      var e = p.item, ja = C.kanjiFor(e), ongoing = i === last && s.opts.finished;
      var col = make('div', 'walk-scroll-day walk-scroll-day--' + e.kind, paper);
      col.style.left = (xOf(p.d) - lay.colW / 2) + 'px';
      col.style.width = lay.colW + 'px';
      var date = make('div', 'walk-scroll-date', col);
      var moon = make('span', 'walk-scroll-moon', date);
      make('span', '', date).textContent = e.kind === 'stillness' ? C.stillnessSpan(e, ongoing) : C.formatDate(e.date);
      var place = make('div', 'walk-scroll-place', col);
      place.textContent = e.stageName;
      if (ja) make('b', '', place).textContent = ja;
      make('div', 'walk-scroll-glyph', col).textContent = e.glyph || '';
      var c = { p: p, col: col, moon: moon, rest: null };
      if (e.kind === 'stillness') {
        c.rest = drawRest(col, e, moon);
      } else {
        make('p', 'walk-scroll-text', col).textContent = C.lineText(e);
        if (e.heard) make('div', 'walk-scroll-heard', col).textContent = '— ' + e.heard;
        moonInto(moon, noon(e.date));
      }
      if (e.kind === 'threshold' && ja) {
        var stamp = make('div', 'walk-scroll-stamp', paper);
        stamp.textContent = ja.slice(0, 4);
        stamp.style.left = (xOf(p.d) + lay.colW / 2 - 44) + 'px';
      }
      return c;
    });
    s.cols.forEach(function (c) { c.bottom = c.col.offsetTop + c.col.offsetHeight; });
    s.cols.forEach(thread);
  }

  // A fine line from a day's words down to its place; it leans when the
  // words were pushed along to make room.
  function thread(c) {
    var x1 = xOf(c.p.d), y1 = c.bottom + 10, x2 = xOf(c.p.at), y2 = yAt(c.p.at) - 8;
    if (y2 - y1 < 12) return;
    var left = Math.min(x1, x2) - 2, w = Math.abs(x2 - x1) + 4;
    var t = svg('svg', { class: 'walk-thread', width: w, height: y2 - y1, 'aria-hidden': 'true' }, paper);
    t.style.left = left + 'px';
    t.style.top = y1 + 'px';
    svg('line', { x1: x1 - left, y1: 0, x2: x2 - left, y2: y2 - y1 }, t);
  }

  // A long rest shows one line at a time: the scroll moves through them
  // while the paper holds still, and the buttons reach every one.
  function drawRest(col, item, moon) {
    var rest = { item: item, lines: item.lines.slice().reverse(), moon: moon, idx: -1, scrollIdx: -1 };
    rest.text = make('p', 'walk-scroll-text', col);
    var steps = make('div', 'walk-scroll-steps', col);
    var earlier = make('button', '', steps);
    rest.when = make('span', '', steps);
    var later = make('button', '', steps);
    earlier.type = later.type = 'button';
    earlier.textContent = '‹';
    later.textContent = '›';
    earlier.setAttribute('aria-label', 'An earlier day of rest');
    later.setAttribute('aria-label', 'A later day of rest');
    earlier.addEventListener('click', function () { showLine(rest, rest.idx - 1, true); });
    later.addEventListener('click', function () { showLine(rest, rest.idx + 1, true); });
    showLine(rest, 0, false);
    return rest;
  }

  function showLine(rest, i, announce) {
    i = Math.max(0, Math.min(rest.lines.length - 1, i));
    if (i === rest.idx) return;
    rest.idx = i;
    var line = rest.lines[i], C = window.WalkCore;
    rest.text.textContent = line.text;
    rest.when.textContent = C.formatDate(line.date);
    moonInto(rest.moon, noon(line.date));
    if (announce) live.textContent = C.formatDate(line.date) + '. ' + line.text;
  }

  function drawColophon() {
    var lay = s.lay, p = s.opts.pilgrimage;
    if (lay.colophon === null || !p) return;
    var seal = window.WalkCore.sealFor(p);
    var el = make('div', 'walk-scroll-colophon', paper);
    make('div', 'walk-scroll-seal is-' + seal.kind, el).textContent = seal.text;
    window.WalkScrollCore.colophonLines(p).forEach(function (line) {
      make('div', 'walk-scroll-colophon-line', el).textContent = line;
    });
    el.style.left = (xOf(lay.colophon) - 30) + 'px';
  }

  function drawBlank() {
    var lay = s.lay;
    if (!lay.blank || !window.Moon) return;
    var row = make('div', 'walk-scroll-moons', paper);
    window.WalkScrollCore.moonsToDark(s.opts.now, window.Moon.getMoonPhase, 3).forEach(function (date) {
      var m = make('span', '', row);
      moonInto(m, date);
      s.blankMoons.push({ el: m, date: date });
    });
    row.style.left = xOf(lay.blank.from + lay.W * 0.55) + 'px';
    row.style.top = s.H * 0.32 + 'px';
    var fog = make('p', 'walk-scroll-fog', paper);
    fog.textContent = 'The next road is not chosen yet.';
    fog.style.left = xOf(lay.blank.from + lay.W * 0.5) + 'px';
    fog.style.top = s.H * 0.42 + 'px';
  }

  // Each road's companion, never captioned: on Shikoku a second, inkless
  // walker beside the duck (Dōgyō Ninin); on Kumano the three-legged crow,
  // flying ahead once at the start (Yatagarasu).
  function drawCompanion() {
    var id = s.opts.companion;
    if (id === 'dogyo-ninin') {
      companion = make('img', 'walk-unroll-companion', stage);
      companion.alt = '';
      companion.width = companion.height = 44;
      companion.src = DUCK_SRC.still;
    } else if (id === 'yatagarasu') {
      crow = svg('svg', { class: 'walk-unroll-crow', viewBox: '0 0 64 40', width: 58, height: 36, 'aria-hidden': 'true' }, stage);
      svg('path', { d: 'M6 22C14 14 22 12 30 16C36 8 46 4 58 6C50 10 44 14 40 19C46 19 52 21 56 25C48 25 42 24 36 24C32 28 24 30 16 28C12 27 8 25 6 22Z' }, crow);
      svg('path', { d: 'M8 21L1 19.5L8 23.5Z' }, crow);
      svg('path', { class: 'walk-crow-legs', d: 'M23 28.5l-2 6M27 29l-1 6M31 28.5l0 6' }, crow);
    }
  }

  // --- building and moving ---

  function clear() {
    [paper, far, near].forEach(function (l) { while (l.firstChild) l.removeChild(l.firstChild); });
    if (companion) { companion.remove(); companion = null; }
    if (crow) { crow.remove(); crow = null; }
    if (s && s.raf) cancelAnimationFrame(s.raf);
    s = null;
  }

  function build() {
    clear();
    var W = stage.clientWidth, H = stage.clientHeight, sc = opts.scroll;
    var C = window.WalkScrollCore;
    var lay = C.layout({ items: opts.items, profile: sc && sc.profile ? sc.profile : [], km: sc ? sc.km : 0, W: W, H: H, finished: opts.finished });
    s = { opts: opts, lay: lay, map: C.scrollMap(lay), W: W, H: H, base: H * 0.84, relief: H * 0.26, cols: [], blankMoons: [], shown: 0, target: 0, last: 0, raf: 0, top: 0 };
    root.style.height = (s.map.total + H) + 'px';
    [paper, far, near].forEach(function (l) { l.style.width = lay.paperW + 'px'; });
    s.tiles = { far: tiles(far, drawRidge(LAYERS.far)), near: tiles(near, drawRidge(LAYERS.near)), paper: tiles(paper, drawGround) };
    drawWeather();
    drawPreface();
    drawSites();
    drawDays();
    drawColophon();
    drawBlank();
    drawCompanion();
    measure();
    s.shown = s.target = readTarget();
    render();
  }

  function measure() { if (s) s.top = root.getBoundingClientRect().top + window.scrollY; }

  function readTarget() { return Math.max(0, Math.min(s.map.total, window.scrollY - s.top)); }

  function show(list, tx) {
    var from = -tx - s.W * 0.5, to = -tx + s.W * 1.5;
    list.forEach(function (t) {
      var vis = t.x1 > from && t.x0 < to;
      if (vis !== t.shown) { t.shown = vis; t.el.style.display = vis ? '' : 'none'; }
    });
  }

  function place(el, x, y) { el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)'; }

  function render() {
    var C = window.WalkScrollCore, lay = s.lay;
    var at = s.map.at(s.shown);
    var tx = -s.map.span + at.pan;
    var tFar = tx * LAYERS.far.speed - s.map.span * (1 - LAYERS.far.speed);
    var tNear = tx * LAYERS.near.speed - s.map.span * (1 - LAYERS.near.speed);
    paper.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,0,0)';
    far.style.transform = 'translate3d(' + tFar.toFixed(1) + 'px,0,0)';
    near.style.transform = 'translate3d(' + tNear.toFixed(1) + 'px,0,0)';
    show(s.tiles.paper, tx);
    show(s.tiles.near, tNear);
    show(s.tiles.far, tFar);

    var ds = C.duckState(lay, at.pan, at.hold);
    var src = ds.still ? DUCK_SRC.still : DUCK_SRC.walking;
    if (duck.getAttribute('src') !== src) duck.setAttribute('src', src);
    place(duck, tx + xOf(ds.d) - 22, yAt(ds.d) - 42);
    if (companion) {
      var cd = Math.max(0, ds.d - 34);
      if (companion.getAttribute('src') !== src) companion.setAttribute('src', src);
      place(companion, tx + xOf(cd) - 22, yAt(cd) - 44);
    }
    if (crow) {
      var cx = s.W - lay.pre * 0.8 - 0.6 * at.pan;
      crow.style.visibility = cx < -90 ? 'hidden' : 'visible';
      place(crow, cx, s.H * 0.26 + Math.sin(at.pan / 80) * 5);
    }
    if (at.hold) {
      s.cols.forEach(function (c) {
        if (!c.rest || c.rest.item !== at.hold.item) return;
        var i = C.restIndex(c.rest.lines.length, at.hold.frac);
        if (i !== c.rest.scrollIdx) { c.rest.scrollIdx = i; showLine(c.rest, i, false); }
      });
    }
  }

  function frame(now) {
    s.raf = 0;
    var dt = s.last ? Math.min(64, now - s.last) : 16.7;
    s.last = now;
    s.target = readTarget();
    s.shown += (s.target - s.shown) * (1 - Math.pow(1 - EASE, dt / 16.7));
    if (Math.abs(s.target - s.shown) < 0.5) s.shown = s.target;
    render();
    if (s.shown !== s.target) s.raf = requestAnimationFrame(frame);
    else s.last = 0;
  }

  function onScroll() { if (s && !s.raf) s.raf = requestAnimationFrame(frame); }

  function apply() {
    if (capable()) {
      root.hidden = false;
      document.body.classList.add('walk-unrolled');
      build();
    } else {
      clear();
      root.hidden = true;
      document.body.classList.remove('walk-unrolled');
    }
  }

  // iOS fires resize as its toolbar moves; only a new width or a new 100svh
  // is a new layout. A reader inside the scroll keeps their place in it.
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      var w = window.innerWidth, h = probe.offsetHeight;
      if (w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      var frac = s ? s.shown / (s.map.total || 1) : 0;
      var inside = !!s && window.scrollY >= s.top && window.scrollY <= s.top + s.map.total;
      apply();
      if (s && inside) window.scrollTo({ top: s.top + frac * s.map.total, behavior: 'instant' });
    }, 200);
  }

  function repaint() {
    if (!s) return;
    s.cols.forEach(function (c) {
      if (c.rest) moonInto(c.rest.moon, noon(c.rest.lines[c.rest.idx].date));
      else moonInto(c.moon, noon(c.p.item.date));
    });
    s.blankMoons.forEach(function (m) { moonInto(m.el, m.date); });
  }

  function mount(o) {
    root = document.getElementById('walk-unroll');
    if (!root || !window.WalkScrollCore || !window.WalkCore) return false;
    stage = root.querySelector('.walk-unroll-stage');
    paper = root.querySelector('.walk-unroll-paper');
    far = root.querySelector('[data-depth="far"]');
    near = root.querySelector('[data-depth="near"]');
    duck = root.querySelector('.walk-unroll-duck');
    live = document.getElementById('walk-unroll-live');
    probe = make('div', 'walk-unroll-probe', document.body);
    opts = o;
    lastW = window.innerWidth;
    lastH = probe.offsetHeight;
    apply();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('load', function () { measure(); onScroll(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); onScroll(); });
    new MutationObserver(repaint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return !root.hidden;
  }

  function debug() {
    return s ? { top: s.top, total: s.map.total, holds: s.map.holds } : null;
  }

  window.WalkScroll = { mount: mount, debug: debug };
})();
```

- [ ] **Step 6: Mount it from the page**

In `js/walk.js` `main`, immediately before `await renderJourney(journey, Core.groupRest(entries), {`, add:

```js
    try {
      window.WalkScroll.mount({
        items: Core.groupRest(entries).slice().reverse(),
        scroll,
        pilgrimage: (feed.pilgrimages || []).find((p) => p.route === feed.duck.route) || null,
        finished: feed.duck.mode === "resting",
        now: nowMs(),
        companion: scroll ? scroll.companion : null,
        routeName: feed.duck.routeName,
      });
    } catch (err) {
      console.error(err);
      document.getElementById("walk-unroll").hidden = true;
      document.body.classList.remove("walk-unrolled");
    }
```

- [ ] **Step 7: Run the structural test**

Run: `node js/walk-scroll-page.test.js`
Expected: `12 passed, 0 failed`.

- [ ] **Step 8: Look at it**

Add to the `SHOTS` list in `scripts/walk/shoot.mjs`, after the last entry:

```js
  { name: 'unroll-kumano-start', fixture: 'feed-kumano-resting', at: JST('2026-12-16', '11:00'), unroll: 0 },
  { name: 'unroll-kumano-mid', fixture: 'feed-kumano-resting', at: JST('2026-12-16', '11:00'), unroll: 0.45 },
  { name: 'unroll-kumano-end', fixture: 'feed-kumano-resting', at: JST('2026-12-16', '11:00'), unroll: 1 },
```

In `shoot()`, right after the existing `if (shot.scrollY) { … }` block, add:

```js
  if (shot.unroll !== undefined) {
    await s('Runtime.evaluate', { expression: `(() => {
      const d = window.WalkScroll && window.WalkScroll.debug();
      if (!d) return;
      const h = d.holds[0];
      const at = ${JSON.stringify(shot.unroll)} === 'hold' && h ? (h.start + h.end) / 2 : d.total * ${typeof shot.unroll === 'number' ? shot.unroll : 0};
      scrollTo({ top: d.top + at, behavior: 'instant' });
    })()` });
    await new Promise((r) => setTimeout(r, 1500));
  }
```

Run: `node scripts/walk/shoot.mjs "$SCRATCH/unroll-4" --only unroll`
Expected: three shots with no `ERRORS`. Open them:
- **start:** the preface title 熊野古道, December 9 at Takijiri-oji, the duck on the ground at mid-screen, the crow in the sky.
- **mid:** days above the ridges, threads down to their places, rain on December 10 and 13, mist bands between days.
- **end:** the colophon with the 那智 seal, then blank paper with moons and "The next road is not chosen yet."

Compare against the prototype stills in the scratchpad (`proto/sheet-laptop4.png`) and fix anything that reads worse. Record each fix as a ruling.

- [ ] **Step 9: Run the walk tests**

Run: `node js/walk-scroll-core.test.js && node js/walk-scroll-page.test.js && node js/walk-core.test.js && node js/walk-opening-layout.test.js && node js/walk-door.test.js`
Expected: all `0 failed`.

- [ ] **Step 10: Commit**

```bash
git add walk.html css/walk.css css/walk-scroll.css js/walk-scroll.js js/walk.js js/walk-scroll-page.test.js scripts/walk/shoot.mjs
git commit -m "feat(walk): the current pilgrimage unrolls as a hand-scroll

Right to left as the page scrolls down: the road's ground in ink with
ridges behind, its sacred sites in vertical kanji, each day written above
its place with a thread down to it, rain and snow in the brush, mist
between days, long rests held still, the road's companion, and at the
end the colophon and blank paper. The journal stays as the stacked
reading when motion is reduced or the screen is short.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Every state, on every screen, smoothly

**Files:**
- Modify: `scripts/walk/shoot.mjs` (more shots, sizes, a frame-timing probe), and `css/walk-scroll.css` / `js/walk-scroll.js` where the shots show a fault
- Test: the camera's own output, read and recorded

**Interfaces:**
- Consumes: `window.WalkScroll.debug()` (Task 4).
- Produces: `node scripts/walk/shoot.mjs <dir> --only perf` prints frame timings (p50, p95, max).

- [ ] **Step 1: The shots and sizes**

In `scripts/walk/shoot.mjs`, add to `SIZES`:

```js
  short: [1280, 540, false],
  'phone-landscape': [844, 390, true],
```

and append to `SHOTS`:

```js
  { name: 'unroll-kumano-phone-mid', fixture: 'feed-kumano-resting', at: JST('2026-12-16', '11:00'), unroll: 0.45, size: 'phone' },
  { name: 'unroll-kumano-dark-mid', fixture: 'feed-kumano-resting', at: JST('2026-12-16', '11:00'), unroll: 0.45, theme: 'dark' },
  { name: 'unroll-kumano-star-mid', fixture: 'feed-kumano-resting', at: JST('2026-12-16', '23:00'), unroll: 0.45, theme: 'star' },
  { name: 'unroll-walking-mid', fixture: 'feed-nakahechi', at: JST(DAY, '11:00'), unroll: 0.5 },
  { name: 'unroll-flat', fixture: 'feed-kumano-resting', at: JST('2026-12-16', '11:00'), unroll: 0.4, route: 'a-road-not-baked' },
  { name: 'unroll-shikoku-start', fixture: 'feed-resting-with-seal', at: JST(DAY, '11:00'), unroll: 0.02 },
  { name: 'unroll-shikoku-mid', fixture: 'feed-resting-with-seal', at: JST(DAY, '11:00'), unroll: 0.3 },
  { name: 'unroll-shikoku-hold', fixture: 'feed-resting-with-seal', at: JST(DAY, '11:00'), unroll: 'hold' },
  { name: 'unroll-shikoku-end', fixture: 'feed-resting-with-seal', at: JST(DAY, '11:00'), unroll: 1 },
  { name: 'unroll-shikoku-phone-mid', fixture: 'feed-resting-with-seal', at: JST(DAY, '11:00'), unroll: 0.3, size: 'phone' },
  { name: 'stacked-short', fixture: 'feed-kumano-resting', at: JST('2026-12-16', '11:00'), size: 'short', scrollY: 900 },
  { name: 'stacked-phone-landscape', fixture: 'feed-kumano-resting', at: JST('2026-12-16', '11:00'), size: 'phone-landscape', scrollY: 700 },
  { name: 'stacked-reduced', fixture: 'feed-kumano-resting', at: JST('2026-12-16', '11:00'), reduce: true, scrollY: 900 },
  { name: 'perf-shikoku-laptop', fixture: 'feed-resting-with-seal', at: JST(DAY, '11:00'), perf: true },
  { name: 'perf-shikoku-phone-4x', fixture: 'feed-resting-with-seal', at: JST(DAY, '11:00'), size: 'phone', perf: true, throttle: 4 },
```

- [ ] **Step 2: The frame-timing probe and the pinned state**

In `shoot()`, before `await s('Page.enable');`, add:

```js
  if (shot.throttle) await s('Emulation.setCPUThrottlingRate', { rate: shot.throttle });
```

Extend the probe's expression so every line also says whether the scroll pinned. Replace the `probe` evaluate with:

```js
  const probe = await s('Runtime.evaluate', { returnByValue: true, expression:
    '({ line: (document.getElementById("walk-state-line") || {}).textContent, overflow: document.documentElement.scrollWidth - innerWidth, pinned: document.body.classList.contains("walk-unrolled") })' });
```

and the printed line's tail with `+ (v.pinned ? '  pinned' : '  stacked')`.

Then, after the screenshot is written, add:

```js
  if (shot.perf) {
    const timing = await s('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression: `(async () => {
      const d = window.WalkScroll && window.WalkScroll.debug();
      if (!d) return null;
      const times = [];
      let last = performance.now();
      for (let i = 0; i <= 240; i++) {
        scrollTo(0, d.top + d.total * i / 240);
        await new Promise((r) => requestAnimationFrame(r));
        const now = performance.now();
        times.push(now - last);
        last = now;
      }
      times.sort((a, b) => a - b);
      return { p50: times[120].toFixed(1), p95: times[228].toFixed(1), max: times[times.length - 1].toFixed(1) };
    })()` });
    console.log('    frames: ' + JSON.stringify(timing.result.value));
  }
```

- [ ] **Step 3: Photograph everything**

Run: `node scripts/walk/shoot.mjs "$SCRATCH/unroll-5" > "$SCRATCH/unroll-5.txt" 2>&1; cat "$SCRATCH/unroll-5.txt"`
Expected:
- Every `unroll-*` line ends `pinned`.
- Every `stacked-*` line ends `stacked`.
- No `OVERFLOW` and no `ERRORS` anywhere.
- `perf-shikoku-laptop` reports p95 at or under 20 ms.
- `perf-shikoku-phone-4x` reports p95 at or under 40 ms.

- [ ] **Step 4: Read every shot, and fix what reads wrong**

Build contact sheets with `magick montage` (as in Plan 1) and check:
- **Kumano:** matches the approved prototype; dark and star are readable; the phone preface doesn't overlap the first day.
- **Walking:** the road ahead of Takahara is dotted, its oji are faint, and there's no colophon.
- **Flat:** gentle ground, every day in order, no sites, and the opening says "At …" with no hour.
- **Shikoku:**
  - the numbered temples stand on the road;
  - the hold shows the Kōya-san rest with one line and its buttons, the paper still, the duck sitting, and the second inkless walker beside it;
  - the end shows the 高野山 seal and the colophon "1200 km · 99 days on the road · 132 days at rest".
- **Stacked shots:** the journal is shown and the scroll is not.
- **Keyboard:** in a pinned Shikoku shot, Tab reaches the rest's two buttons. Check it with a one-off `Runtime.evaluate` that focuses them and reads `document.activeElement`.

For each fault: fix it in `css/walk-scroll.css` or `js/walk-scroll.js`, then re-shoot with `--only <name>`.
- If a fix changes a value the core decides, change it in `js/walk-scroll-core.js` with its test first.
- If a frame-timing target is missed, profile the heaviest layer first (the ink filters on the ground tiles) before touching anything else.
- Record each fix as a ruling.

- [ ] **Step 5: Run the walk tests**

Run: `node js/walk-scroll-core.test.js && node js/walk-scroll-page.test.js && node js/walk-core.test.js && node js/walk-scrolls.test.js`
Expected: all `0 failed`.

- [ ] **Step 6: Commit**

```bash
git add scripts/walk/shoot.mjs css/walk-scroll.css js/walk-scroll.js js/walk-scroll-core.js js/walk-scroll-core.test.js
git commit -m "chore(walk): the camera sees every state of the unroll, and times its frames

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

(Name the fixes in the message body, if Step 4 made any.)

---

### Task 6: Weight, the whole suite, and the user's eyes

**Files:**
- Modify: `js/page-weight.test.js` (`walk.html`)

**Interfaces:**
- Consumes: everything above.
- Produces: a branch whose tests all pass, with the weight recorded, ready for the user's look.

- [ ] **Step 1: Measure and record the weight**

Run: `node js/page-weight.test.js`
Expected: FAIL on `walk.html`. Measure each new or changed file's gzip size against `main`, the way Plan 1 did, and record the new figure with a comment line in the file's style. For example:

```js
  // +<delta> (<new>): the unroll — the current pilgrimage as a hand-scroll (js/walk-scroll.js +…, js/walk-scroll-core.js +…, css/walk-scroll.css +…, js/walk.js +…, walk.html +…).
  'walk.html':                                  <new>,
```

Run: `node js/page-weight.test.js`
Expected: `all green`.

- [ ] **Step 2: The whole suite**

Run every test file in the repo (`js/*.test.js scripts/*.test.js scripts/*/*.test.mjs scripts/*/*.test.js`), one node process each, and list the failures.
Expected: only `scripts/sunpath/walked-this-day.test.js` fails, as it does on `main`.

- [ ] **Step 3: Commit**

```bash
git add js/page-weight.test.js
git commit -m "chore(walk): record the unroll's weight

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Step 4: The user's eyes**

Ask the user to scroll the real thing on their Mac and phone (the same local server as before, at `/walk`, which reads the live feed), and send the contact sheets. Do not push or open a PR until they say so.
