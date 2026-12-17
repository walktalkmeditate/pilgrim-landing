# /walk, alive — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Port the approved /walk prototype (drawn duck, alive hero, brush road) into production with tests, so the page follows the visitor's theme, the duck is drawn and moves, and the road is a brush the duck walks.

**Architecture:** Plain-JS IIFEs with no build step. Pure logic lives in `js/walk-core.js` and `js/walk-road-core.js` and is tested in Node. Page modules (`walk-opening.js`, `walk-sky-life.js`, `walk-road.js`, `walk.js`) are tested structurally, and in headless Chrome by `scripts/walk/check-road.mjs`. Two new page modules split out of the prototype's opening: `js/walk-duck.js` (the drawing, and `css/walk-duck.css`) and `js/walk-sound.js` (the opt-in bells).

**Tech Stack:** Vanilla JS (ES5 style in IIFEs, `const`/arrows only where the file already uses them), SVG, Canvas 2D, WAAPI, WebAudio, CSS. Tests: `node file.test.js` with the repo's `ok`/`eq` harness; CDP checks in `.mjs`.

**Spec:** `docs/superpowers/specs/2026-12-17-walk-alive-design.md`

**Source to port:** the approved prototype is in this working tree, git-ignored, under `.superpowers/proto/`:
- `duck.js` (157 lines)
- `alive/opening.js` (576)
- `alive/life.js` (260)
- `alive/road.js` (670)
- `alive/page.js` (a copy of `js/walk.js` plus `washFor`)
- `alive/alive.css` (275; an overlay loaded after `walk.css` and `walk-road.css`)
- `alive.html`

A port step names the prototype lines it moves and the exact changes it makes. Everything a step does not change moves verbatim.

## Global Constraints

- The visitor's theme is the page's palette everywhere. Night never forces the page dark: `followNight`, `followsNight`, `giveBack` and the toggle relabeling are removed.
- The duck's link is exactly `https://chiefrubberduck.com`, with `target="_blank"` and `rel="noopener"`.
- No third-party requests, no audio files, no new libraries, and no analytics changes. `walk.html` keeps its analytics tag as it is.
- No `innerHTML`, `insertAdjacentHTML` or `outerHTML` in any walk module. Feed text reaches the page only as text.
- Shared files stay untouched: `css/styles.css`, `js/main.js`, `js/moon.js`, `js/universe.js`, `js/sunpath-math.js`.
- Asset paths in `walk.html` and the modules stay relative (`assets/…`, `js/…`). The prototype's leading `/` is not ported.
- Reduced motion:
  - the duck is still;
  - there is no arrival, walker, stamp or write-in;
  - the road is fully inked;
  - the sky is one still frame;
  - the mist doesn't drift.
- Text contrast is at least 4.5:1 at every hour in light, dark and star.
- Frame time: the hero and the road each hold a 95th-percentile frame of at most 20 ms on a laptop and at most 50 ms on a phone throttled 4×.
- The canvas runs only while the hero is seen and the tab is visible, at a density of at most 2. The same size always gives the same sky.
- A scroll frame (`tick`, `walk`, the life loop) never reads a box. Boxes are read on mount and on resize and cached.
- American English. Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never use `--no-verify`.
- Never touch the rubberduck-walk repo. Never merge to main: this lands on `feat/walk-road` (PR #49).
- Class names: `alive-*` → `walk-*` and `pduck-*` → `walk-duck-*`, per the rename table under Task 3. `window.ProtoDuck` → `window.WalkDuck`. `window.AliveSound` → `window.WalkSound`.
- Suite commands:
  - **WALK** = `for t in js/walk*.test.js js/page-weight.test.js; do node "$t" > /dev/null 2>&1 || echo "FAIL $t"; done; echo walk-done`
  - **FULL** = `for t in js/*.test.js scripts/*/*.test.mjs; do node "$t" > /dev/null 2>&1 || echo "FAIL $t"; done; echo full-done`, which is green at 11 s on the base commit.
  - **CHECK** = `node scripts/walk/check-road.mjs`, which needs Chrome.
- The page-weight ratchet (`js/page-weight.test.js`) allows 0.5 KB of drift. When `walk.html` grows past it, raise `'walk.html'` to the measured figure. Add one comment line in the file's format, `// +X.XX (NN.NN): what — (file +a.aa, …)`, under the last walk line (line 270 today).

## Review Focus

These inputs are implied by the spec but no feature test exercises them. Each has a test added to the task that owns its code.

1. **A theme switch mid-visit** (light → dark → star after arrival). Expected:
   - the hero and the road recolor in place;
   - arrival does not replay;
   - the brush becomes the pale moonlit line;
   - star mode drops the hero's own stars.

   Test: Task 7, Step 6, CHECK "theme switch mid-visit".
2. **A resize or rotation after arrival.** Expected:
   - the duck stays on the road's axis at the ground line;
   - the path still runs from its feet to the first station;
   - the reader keeps their day.

   Test: Task 7, Step 6, CHECK "path joins duck and road after resize".
3. **A jump past many days** (End key or the footer link). Expected:
   - the days ink at once with no stamp storm and no burst of bells;
   - the walker arrives at the foot and bows once.

   Test: Task 8, Step 7, CHECK "a jump inks without the show".
4. **A road of one day** (a pilgrimage's first morning). Expected:
   - the path ends at the only station;
   - there are no gap notes;
   - the ending ensō still draws at the origin;
   - nothing throws.

   Test: Task 9, Step 7, CHECK on the new `feed-first-day.json`.
5. **Coming back** (back from chiefrubberduck.com in the same tab, or bfcache restore). Expected:
   - arrival does not replay over a page already seen;
   - the door's view-transition name is restored;
   - the duck is not frozen mid-bow.

   Test: Task 4, Step 6, structural, plus Task 3, Step 5 (keepDoorForBack kept).

---

### Task 1: The pure cores

**Files:**
- Modify: `js/walk-core.js` (add `meteorShower`, `sunAltAz`, `gust`, `numberWord`, `gapNote`; remove `followsNight`)
- Modify: `js/walk-road-core.js` (add `brushWidths`, `ribbonPath`, `regionTint`)
- Test: `js/walk-core.test.js`, `js/walk-road-core.test.js`

**Interfaces:**
- Produces:
  - `WalkCore.meteorShower(ms: number) → string|null`: the shower name if the JST night of `ms` is within 3 nights of a peak. The small hours count as the night before.
  - `WalkCore.sunAltAz(date: Date, lat: number, lon: number, M: SunPathMath) → { altitude: deg, azimuth: deg east of north }`
  - `WalkCore.gust(t: seconds) → number in [-1, 1]`
  - `WalkCore.numberWord(n: int) → 'one'…'twelve' | String(n)`
  - `WalkCore.gapNote(newer: item, older: item) → { text: string, season: string|null } | null`. An item is a road item: a day `{ kind, date }` or a rest `{ kind: 'stillness', from, to }`.
  - `WalkRoadCore.brushWidths(pts: [x,y][], stationYs: number[], offTrack: (y)→bool, narrow: bool) → number[]`
  - `WalkRoadCore.ribbonPath(pts: [x,y][], widths: number[]) → string` (a closed SVG path)
  - `WalkRoadCore.regionTint(name: string|null) → 'r, g, b' | null`

- [ ] **Step 1: Write the failing core tests.** Append to `js/walk-core.test.js`, before its final summary lines:

```js
console.log('\n=== meteorShower ===\n');
const jst = (iso) => Date.parse(iso + ':00+09:00');
eq(C.meteorShower(jst('2026-12-14T21:00')), 'Geminids', 'the Geminids on their peak night');
eq(C.meteorShower(jst('2026-12-11T21:00')), 'Geminids', 'three nights before the peak');
eq(C.meteorShower(jst('2026-12-17T21:00')), 'Geminids', 'three nights after');
eq(C.meteorShower(jst('2026-12-18T02:00')), 'Geminids', 'the small hours belong to the night before');
eq(C.meteorShower(jst('2026-12-18T21:00')), null, 'four nights after, and none between showers');
eq(C.meteorShower(jst('2026-12-19T21:00')), 'Ursids', 'the Ursids three nights before theirs');
eq(C.meteorShower(jst('2026-12-31T21:00')), 'Quadrantids', 'across the new year');
eq(C.meteorShower(jst('2026-03-10T21:00')), null, 'a March night has no shower');

console.log('\n=== sunAltAz ===\n');
['2026-12-16T03:00:00Z', '2026-12-16T07:30:00Z', '2027-06-21T22:30:00Z'].forEach((iso) => {
  const d = new Date(iso), mine = C.sunAltAz(d, NACHI[1], NACHI[0], M), leaf = Leaf.sunAltAz(d, NACHI[1], NACHI[0]);
  ok(Math.abs(mine.altitude - leaf.alt) < 1e-9 && Math.abs(mine.azimuth - leaf.az) < 1e-9, 'the turning leaf\'s sun at ' + iso + ': ' + JSON.stringify(mine));
});
ok(Math.abs(C.sunAltAz(new Date('2026-12-16T03:00:00Z'), NACHI[1], NACHI[0], M).azimuth - 180) < 5, 'Nachi at noon: the sun stands in the south');
ok(C.sunAltAz(new Date('2026-12-16T07:30:00Z'), NACHI[1], NACHI[0], M).azimuth > 200, 'mid-afternoon: in the south-west');
ok(Math.abs(C.sunAltAz(new Date('2026-12-16T03:00:00Z'), NACHI[1], NACHI[0], M).altitude - C.sunAltitude(new Date('2026-12-16T03:00:00Z'), NACHI[1], NACHI[0], M)) < 1e-9, 'the same altitude the skies are chosen by');

console.log('\n=== gust ===\n');
let gMax = 0, gJump = 0;
for (let t = 0; t < 600; t += 0.016) { gMax = Math.max(gMax, Math.abs(C.gust(t))); gJump = Math.max(gJump, Math.abs(C.gust(t + 0.016) - C.gust(t))); }
ok(gMax <= 1, 'the wind never blows past one: ' + gMax.toFixed(3));
ok(gJump < 0.05, 'and never jumps between frames: ' + gJump.toFixed(4));
ok(Math.abs(C.gust(0) - (0.3 * Math.sin(1) + 0.2 * Math.sin(2))) < 1e-12, 'the same wind for every visitor at the same moment');

console.log('\n=== numberWord, gapNote ===\n');
eq([1, 3, 12, 13].map(C.numberWord), ['one', 'three', 'twelve', '13'], 'small numbers are words');
const day = (date) => ({ kind: 'walking', date: date });
eq(C.gapNote(day('2026-12-14'), day('2026-12-13')), null, 'the next day, in the same season: nothing to say');
eq(C.gapNote(day('2026-12-14'), day('2026-12-10')), { text: 'Three days passed.', season: null }, 'days missing');
eq(C.gapNote(day('2026-12-02'), day('2026-11-30')), { text: 'One day passed, and winter began.', season: 'winter' }, 'days missing and the season turning');
eq(C.gapNote(day('2026-12-01'), day('2026-11-30')), { text: 'Winter began.', season: 'winter' }, 'only the season turning');
eq(C.gapNote(day('2026-12-20'), { kind: 'stillness', from: '2026-12-15', to: '2026-12-18' }), { text: 'One day passed.', season: null }, 'a rest ends on its last day');
eq(C.gapNote({ kind: 'stillness', from: '2026-12-15', to: '2026-12-18' }, day('2026-12-14')), null, 'a rest begins on its first day');
eq(C.gapNote(day('2027-01-20'), day('2026-12-20')), { text: '30 days passed.', season: null }, 'a long gap is a figure, in the same winter');
ok(!('followsNight' in C), 'night no longer darkens the page: followsNight is gone');
```

Then delete the old `followsNight` assertion (the `eq([[true, 'light'], …].map(([d, t]) => C.followsNight…` line near line 315).

Append to `js/walk-road-core.test.js`, before its summary:

```js
console.log('\n=== brushWidths, ribbonPath ===\n');
const straight = Array.from({ length: 41 }, (_, i) => [100, i * 6]);
const flat = R.brushWidths(straight, [0, 240], () => false, false);
ok(flat[0] > flat[20] * 1.6, 'ink pools where a day begins: ' + flat[0].toFixed(2) + ' vs ' + flat[20].toFixed(2));
const climb = Array.from({ length: 41 }, (_, i) => [100 + i * 3, i * 6]);
const climbW = R.brushWidths(climb, [0, 240], () => false, false);
ok(climbW[20] > flat[20] * 1.5, 'and swells where the road climbs: ' + climbW[20].toFixed(2));
const off = R.brushWidths(straight, [0, 240], () => true, false);
ok(Math.abs(off[20] / flat[20] - 0.72) < 1e-9, 'off the track it runs lighter');
const narrowW = R.brushWidths(straight, [0, 240], () => false, true);
ok(Math.abs(narrowW[20] / flat[20] - 0.82) < 1e-9, 'and thinner on a phone');
eq(R.brushWidths([], [0], () => false, false), [], 'no points, no widths');
const rib = R.ribbonPath([[100, 0], [100, 10], [100, 20]], [10, 10, 10]);
ok(/^M/.test(rib) && /Z$/.test(rib), 'the ribbon is one closed shape');
eq(rib.match(/-?\d+\.\d/g).length, 12, 'both edges, three points each');
ok(rib.includes('95.0 10.0') && rib.includes('105.0 10.0'), 'half the width either side of the line');

console.log('\n=== regionTint ===\n');
ok(R.regionTint('阿波') === R.regionTint('阿波'), 'a region keeps its tint');
eq(R.regionTint(null), null, 'no region, no wash');
const walked = ['阿波', '土佐', '伊予', '讃岐'].map(R.regionTint);
ok(walked.every((t, i) => i === 0 || t !== walked[i - 1]), 'each province of Shikoku washes differently from the one before: ' + walked.join(' / '));
const kumano = ['中辺路', '小辺路', '大辺路', '伊勢路'].map(R.regionTint);
ok(new Set(kumano).size === 4, 'and each road of Kumano from the others');
ok(/^\d+, \d+, \d+$/.test(R.regionTint('Camino Francés')), 'an unknown name still gets a tint');
```

- [ ] **Step 2: Run them to verify they fail.** Run `node js/walk-core.test.js; node js/walk-road-core.test.js`. Expected: FAIL with `C.meteorShower is not a function`, then `R.brushWidths is not a function`.

- [ ] **Step 3: Implement in `js/walk-core.js`.**
  - Add the constants by the other constants at the top:

```js
  // The year's meteor showers by their peak (month, day), seen for a few
  // nights either side.
  var SHOWERS = [['Quadrantids', 1, 3], ['Lyrids', 4, 22], ['Eta Aquariids', 5, 6], ['Perseids', 8, 12],
    ['Orionids', 10, 21], ['Leonids', 11, 17], ['Geminids', 12, 14], ['Ursids', 12, 22]];
  var SHOWER_NIGHTS = 3;
  var NIGHT_SHIFT_H = 9 - 12;
  var NUMBER_WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
```

  - Add these functions near `sunAltitude`:

```js
  // The night a moment belongs to, in Japan: its small hours count as the
  // evening before, the way a shower is watched.
  function meteorShower(ms) {
    var night = new Date(ms + NIGHT_SHIFT_H * 3600000);
    var y = night.getUTCFullYear();
    var day = Date.UTC(y, night.getUTCMonth(), night.getUTCDate());
    for (var i = 0; i < SHOWERS.length; i++) {
      for (var yy = y - 1; yy <= y + 1; yy++) {
        if (Math.abs(day - Date.UTC(yy, SHOWERS[i][1] - 1, SHOWERS[i][2])) <= SHOWER_NIGHTS * DAY_MS) return SHOWERS[i][0];
      }
    }
    return null;
  }

  function sunAltAz(date, lat, lon, M) {
    var decl = M.declination(date) * RAD;
    var H = (solarMinutes(date, lon, M) / 4 - 180) * RAD;
    var phi = lat * RAD;
    var alt = Math.asin(Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(H));
    var az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(decl) * Math.cos(phi));
    return { altitude: alt / RAD, azimuth: ((az / RAD + 180) % 360 + 360) % 360 };
  }

  // One wind for the whole sky: slow sines summed, so the lantern, the
  // cedars and the drifting motes all answer the same gust.
  function gust(t) {
    return Math.sin(0.31 * t) * 0.5 + Math.sin(0.73 * t + 1) * 0.3 + Math.sin(1.7 * t + 2) * 0.2;
  }

  function numberWord(n) {
    return NUMBER_WORDS[n] || String(n);
  }

  // What passed between two days on the road: days unwalked, a season turned.
  function gapNote(newer, older) {
    var olderEnd = older.kind === 'stillness' ? older.to : older.date;
    var newerStart = newer.kind === 'stillness' ? newer.from : newer.date;
    var gap = Math.round((Date.parse(newerStart) - Date.parse(olderEnd)) / DAY_MS) - 1;
    var turned = seasonOf(newerStart) !== seasonOf(olderEnd) ? seasonOf(newerStart) : null;
    var parts = [];
    if (gap >= 1) parts.push(numberWord(gap) + (gap === 1 ? ' day passed' : ' days passed'));
    if (turned) parts.push(turned + ' began');
    if (!parts.length) return null;
    var text = parts.join(', and ');
    return { text: text.charAt(0).toUpperCase() + text.slice(1) + '.', season: turned };
  }
```

  - Make `sunAltitude` return `sunAltAz(date, lat, lon, M).altitude`, so there is one formula.
  - Delete `followsNight` and its export.
  - Export `meteorShower`, `sunAltAz`, `gust`, `numberWord` and `gapNote`.
  - Check that `DAY_MS` and `RAD` already exist at the top. They are used by `solarMinutes` and `sunAltitude`.

- [ ] **Step 4: Implement in `js/walk-road-core.js`.** Add before the export block:

```js
  var BASE_W = 5.2;
  var POOL = { gain: 0.9, reach: 30 };
  var CLIMB = { gain: 1.7, most: 0.9, span: 3 };
  var OFF_TRACK = 0.72;
  var NARROW_W = 0.82;
  // Five quiet washes; the provinces and roads the duck has walked are
  // given ones that differ from their neighbors, any other name is hashed.
  var TINTS = ['122, 139, 111', '112, 134, 168', '196, 149, 106', '150, 120, 160', '160, 104, 78'];
  var REGION_TINT = { '阿波': 0, '土佐': 1, '伊予': 2, '讃岐': 3, '中辺路': 0, '小辺路': 1, '大辺路': 2, '伊勢路': 3, '高野山': 4 };

  // Ink pools where a day begins and thins between, swells where the road
  // climbs, runs lighter off the track, and wobbles like a held brush.
  function brushWidths(pts, stationYs, offTrack, narrow) {
    return pts.map(function (p, i) {
      var y = p[1], near = Infinity;
      for (var k = 0; k < stationYs.length; k++) near = Math.min(near, Math.abs(y - stationYs[k]));
      var a = pts[Math.max(0, i - CLIMB.span)], b = pts[Math.min(pts.length - 1, i + CLIMB.span)];
      var slope = Math.abs((b[0] - a[0]) / Math.max(1, b[1] - a[1]));
      var wobble = 1 + Math.sin(y / 13.7) * 0.1 + Math.sin(y / 5.3) * 0.05;
      return BASE_W * (1 + POOL.gain * Math.exp(-near / POOL.reach)) * (1 + Math.min(CLIMB.most, slope * CLIMB.gain)) *
        (offTrack(y) ? OFF_TRACK : 1) * wobble * (narrow ? NARROW_W : 1);
    });
  }

  function pointList(pts) {
    return pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L');
  }

  // The brush's ribbon: the center line widened along its normals.
  function ribbonPath(pts, widths) {
    var left = [], right = [];
    for (var i = 0; i < pts.length; i++) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
      var nx = -dy / len, ny = dx / len, w = widths[i] / 2;
      left.push([pts[i][0] + nx * w, pts[i][1] + ny * w]);
      right.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
    }
    return 'M' + pointList(left) + 'L' + pointList(right.reverse()) + 'Z';
  }

  function regionTint(name) {
    if (!name) return null;
    if (name in REGION_TINT) return TINTS[REGION_TINT[name]];
    var h = 0;
    for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    return TINTS[h % TINTS.length];
  }
```

  Export `brushWidths`, `ribbonPath`, `regionTint` and `BASE_W`. The road scales its bead by `width / BASE_W`.

- [ ] **Step 5: Run them to verify they pass.** Run `node js/walk-core.test.js | tail -1; node js/walk-road-core.test.js | tail -1`. Expected: `N passed, 0 failed` for both. Run WALK. Expected: `FAIL js/walk-opening-layout.test.js` only, because it still pins `followsNight`. Task 2 rewrites that assertion. Everything else is silent.

- [ ] **Step 6: Commit.** `walk-opening.js` still calls `C.followsNight`, so make the page safe first. In `js/walk-opening.js`, delete the `followNight` function and its call (`followNight(state.darkSky);`), and the `giveBack` capture listener if it lives inside `followNight`. In `js/walk-opening-layout.test.js`, replace the four night assertions (the `followsNight`, `giveBack`, `redrawToggle` and "nothing is saved" lines, 76–78 and 88) with:

```js
ok(!/followsNight|followNight|giveBack/.test(opening), 'night never takes the page from the visitor\'s theme');
ok(!/writeThemeCookie|localStorage|document\.cookie/.test(opening), 'and nothing is saved: the visitor\'s theme is theirs');
```

  Run WALK. Expected: only `walk-done`. Then:

```bash
git add js/walk-core.js js/walk-road-core.js js/walk-core.test.js js/walk-road-core.test.js js/walk-opening.js js/walk-opening-layout.test.js
git commit -m "feat(walk): the alive round's cores — showers, the sun's bearing, one wind, gap notes, the brush

Night no longer takes the page from the visitor's theme: followsNight goes.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: The theme model — the hour is a wash on the visitor's own theme

**Files:**
- Modify: `css/walk.css` (light-theme dusk and night skies, ink rules, ridge vars, `--walk-sky-now`, topbar)
- Modify: `js/walk-opening-contrast.test.js`
- Modify: `scripts/walk/check-road.mjs` (the night section)
- Modify: `js/page-weight.test.js` if needed

**Interfaces:**
- Consumes: Task 1 (`followsNight` removed; `walk-opening.js` no longer flips the theme).
- Produces:
  - CSS custom properties `--walk-sky-dusk-wash` and `--walk-sky-night-wash`: light-theme wash gradients over parchment.
  - `.walk-opening` keeps `--op-ink: var(--walk-sky-ink-light)` in light theme at every hour.

- [ ] **Step 1: Write the failing contrast test.** In `js/walk-opening-contrast.test.js`, change the model:
  - Remove `DARK_SKIES`.
  - Ink follows the theme alone: `const onDark = theme === 'dark';`.
  - In light theme, dusk and night are measured against the darkest stop of their wash, composited over parchment.

  Replace the loop with:

```js
const SKIES = ['dawn', 'day', 'golden', 'dusk', 'night'];
function over(rgba, paperHex) {
  const m = rgba.match(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/);
  const p = [1, 3, 5].map((i) => parseInt(paperHex.slice(i, i + 2), 16));
  const a = Number(m[4]);
  return '#' + [1, 2, 3].map((k, j) => Math.round(Number(m[k]) * a + p[j] * (1 - a)).toString(16).padStart(2, '0')).join('');
}
function washTop(name) {
  const m = css.match(new RegExp('--walk-sky-' + name + '-wash:\\s*linear-gradient\\(to bottom,\\s*(rgba\\([^)]*\\))'));
  return m && m[1];
}
const parchment = light['--walk-parchment'] || '#F5F0E8';
[['light', light], ['dark', dark]].forEach(([theme, v]) => {
  SKIES.forEach((sky) => {
    const onDark = theme === 'dark';
    const wash = theme === 'light' && (sky === 'dusk' || sky === 'night') ? washTop(sky) : null;
    const base = wash ? over(wash, parchment) : v['--walk-sky-' + sky + '-base'];
    const ink = v['--walk-sky-ink-' + (onDark ? 'dark' : 'light')];
    const muted = v['--walk-sky-muted-' + (onDark ? 'dark' : 'light')];
    ok(base && contrast(ink, base) >= 4.5, theme + ' / ' + sky + ': ink ' + (base && contrast(ink, base).toFixed(2)));
    ok(base && contrast(muted, base) >= 4.5, theme + ' / ' + sky + ': muted ' + (base && contrast(muted, base).toFixed(2)));
  });
});
const bare = css.replace(/\/\*[\s\S]*?\*\//g, '');
const darkInk = [...bare.matchAll(/([^{}]+)\{[^}]*--op-ink:\s*var\(--walk-sky-ink-dark\)/g)].map((m) => m[1].trim());
ok(darkInk.length > 0 && darkInk.every((sel) => sel.split(',').every((s) => s.trim().startsWith('[data-theme="dark"]'))), 'only the dark theme turns the words to the dark ink, never the duck\'s hour: ' + JSON.stringify(darkInk));
```

  Also check `vars()`: it collects only `--walk-sky-*` hex values. Extend the regex to `/(--walk-[a-z-]+):\s*(#[0-9a-fA-F]{6})/g` so `--walk-parchment` is read.

- [ ] **Step 2: Run it to verify it fails.** Run `node js/walk-opening-contrast.test.js | tail -3`. Expected: FAIL. `washTop('dusk')` is null, so the dusk and night lines fail, and the last assertion fails on the current ink rule.

- [ ] **Step 3: Implement in `css/walk.css`.** Port `.superpowers/proto/alive/alive.css` lines 4–40 ("Theme-true sky") into `walk.css`, in place of the rules they override. Do not add them as an overlay.
  - In `:root`, add:

```css
  --walk-sky-dusk-wash: linear-gradient(to bottom, rgba(58, 44, 72, 0.34), rgba(58, 44, 72, 0.12) 52%, rgba(58, 44, 72, 0.02) 84%);
  --walk-sky-night-wash: linear-gradient(to bottom, rgba(24, 30, 50, 0.42), rgba(24, 30, 50, 0.18) 48%, rgba(24, 30, 50, 0.04) 82%);
```

    Use the prototype's exact dusk values if they differ: take them from alive.css lines 4–40.
  - Change the ink rule at lines 466–471 to `[data-theme="dark"] .walk-opening { --op-ink: …dark; --op-muted: …dark; }` only. Drop the two `data-sky` selectors.
  - Make the same change to the mist rule at lines 509–511.
  - Light-theme dusk and night sky backgrounds become `:root:not([data-theme="dark"]) .walk-opening[data-sky="dusk"] .walk-opening-sky { background: var(--walk-sky-dusk-wash), var(--walk-parchment); }`, and the same for night with `--walk-sky-night-wash`. The dark theme keeps the existing dark gradients through `[data-theme="dark"] .walk-opening[data-sky=…]`.
  - Ridge vars (lines 636–637): scope the dark dusk/night ridge values to `[data-theme="dark"]`. Add the light dusk/night values from the prototype: `:root:not([data-theme="dark"]) .walk-opening[data-sky="dusk"], …[data-sky="night"] { --ridge: 26, 28, 40; --ridge-far: .32; --ridge-mid: .52; --scene: .72; }`.
  - `body[data-sky="dusk"|"night"] { --walk-sky-now: … }` (lines 494–495): scope to `[data-theme="dark"] body[data-sky=…]`. In light theme the page below the hero stays parchment.
  - Port the topbar fix from alive.css's theme section: the topbar reads in light theme over a night wash.
  - Any `.walk-opening[data-sky="dusk"] .walk-scene-rock` style rules (line 662 on) that assume a dark sky in light theme get the same `[data-theme="dark"]` scoping, or the light equivalents from the prototype.

- [ ] **Step 4: Run it to verify it passes.** Run `node js/walk-opening-contrast.test.js | tail -1`. Expected: `N passed, 0 failed`. If a light dusk/night ratio is below 4.5, deepen the wash's top alpha until it passes. Do not lighten the ink.

- [ ] **Step 5: Rewrite the CHECK night section.** In `scripts/walk/check-road.mjs`, replace everything from `console.log('\n=== night follows the duck…` down to `await night.close();` with:

```js
    console.log('\n=== the visitor\'s theme is the page\'s, at any hour ===\n');
    const night = await page(c, base, NIGHT, 1280, 800, false, { theme: 'light' });
    const kept = await night.run(`({ theme: document.documentElement.getAttribute('data-theme'), cookie: document.cookie, sky: document.querySelector('.walk-opening').dataset.sky, bar: document.querySelector('meta[name="theme-color"]').content, label: document.getElementById('moon-toggle').getAttribute('aria-label') })`);
    ok(kept.theme === 'light' && kept.sky === 'night' && /theme=light/.test(kept.cookie), 'at the duck\'s night a light visitor keeps a light page: ' + JSON.stringify(kept));
    ok(kept.label === 'Switch to dark mode' && kept.bar.toLowerCase() === '#f5f0e8', 'and the toggle and the bar say light');
    const ink = await night.run(`getComputedStyle(document.querySelector('.walk-opening-words')).color`);
    ok(ink === 'rgb(44, 36, 30)', 'the words keep the light theme\'s ink under a night wash: ' + ink);
    const seedsBefore = await night.run(`window.WalkSkyLife.debug().seeds`);
    await night.run(`dispatchEvent(new Event('resize'))`);
    await sleep(600);
    const seedsAfter = await night.run(`window.WalkSkyLife.debug().seeds`);
    ok(typeof seedsBefore === 'number' && seedsAfter === seedsBefore, 'a resize that changes nothing (iOS hiding its bar) leaves every star where it was (review): ' + seedsBefore + ' → ' + seedsAfter);
    await night.run(`document.getElementById('moon-toggle').click()`);
    await sleep(300);
    ok(await night.run(`document.documentElement.getAttribute('data-theme')`) === 'dark', 'the toggle cycles as on every page');
    await night.run(`document.getElementById('moon-toggle').click()`);
    await sleep(600);
    const starred = await night.run(`({ star: document.body.classList.contains('constellation'), life: window.WalkSkyLife.debug() })`);
    ok(starred.star && starred.life.stars === 0, 'in star mode the opening draws no stars of its own: ' + JSON.stringify(starred));
    await night.close();
```

  Keep the `daylight` block after it unchanged.

- [ ] **Step 6: Run CHECK.** Run `node scripts/walk/check-road.mjs 2>&1 | tail -4`. Expected: `N passed, 0 failed`. Then run WALK; if page weight fails, apply the ratchet rule from Global Constraints. Expected: `walk-done` only.

- [ ] **Step 7: Commit.**

```bash
git add css/walk.css js/walk-opening-contrast.test.js scripts/walk/check-road.mjs js/page-weight.test.js
git commit -m "feat(walk): the visitor's theme is the page's at every hour — the duck's night is a wash

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: The drawn duck, and the duck in the hero as the link

**Files:**
- Create: `js/walk-duck.js` (port of `.superpowers/proto/duck.js`)
- Create: `css/walk-duck.css` (port of alive.css "The duck", lines 123–178)
- Create: `js/walk-duck.test.js`
- Modify: `walk.html` (the duck `<a>` with a fallback image, its stylesheet and script)
- Modify: `js/walk-opening.js` (`placeDuck`, `renderDuck`; the PNG pose code goes; `keepDoorForBack` stays)
- Modify: `css/walk.css` (drop the PNG pose rules at lines 590–601; size the `<a>`)
- Modify: `js/walk-door.test.js`, `js/walk-opening-layout.test.js`

**Interfaces:**
- Consumes: Task 2's theme model, which decides the lantern by the duck's sky, not by the palette.
- Produces: `window.WalkDuck.create(opts: { pose?: 'gassho'|'walking'|'asleep' }) → api`, where:
  - `api.el: SVGSVGElement` (`aria-hidden="true"`, class `walk-duck`)
  - `api.pose(name) → api`
  - `api.set(key: 'hat'|'staff'|'lantern'|'snow', on: bool) → api`
  - `api.peek(dx, dy, ms?) → api`
  - `api.bow() → api`
  - `api.step(phase: radians) → api`
  - `api.still() → api`
  - `api.wind(g: [-1, 1]) → api`

**Rename table** (applies here and in every later task):

| Prototype | Production |
|---|---|
| `pduck`, `pduck-*` | `walk-duck`, `walk-duck-*` |
| `window.ProtoDuck` | `window.WalkDuck` |
| `window.AliveSound` | `window.WalkSound` |
| `alive-pre` / `alive-arrive` (on `.walk-opening`) | `is-before` / `is-arriving` |
| `alive-haze`, `alive-haze--near` | `walk-ridge-haze`, `walk-ridge-haze--near` |
| `alive-depth` | `walk-opening-depth` |
| `alive-light`, `alive-light--sun`, `--moon` | `walk-light`, `walk-light--sun`, `walk-light--moon` |
| `alive-bloom`, `alive-rays`, `alive-sun-disc` | `walk-light-bloom`, `walk-light-rays`, `walk-light-sun` |
| `alive-moon-dark`, `alive-moon-lit`, id `alive-halo-*` | `walk-light-moon-dark`, `walk-light-moon-lit`, id `walk-light-halo-*` |
| `alive-note` | `walk-opening-note` |
| `alive-stub`, `-glow`, `-ink`, `-mask`, `-reveal` | `walk-path`, `walk-path-glow`, `walk-path-ink`, `walk-path-mask`, `is-revealed` |
| `alive-sound` | `walk-listen` |
| `alive-wash` | `walk-wash` |
| `alive-road-glow`, `alive-road-ink`, `alive-road-bristle(--r)` | `walk-road-glow`, `walk-road-ribbon`, `walk-road-bristle(--r)` |
| `alive-bead`, `alive-walker` | `walk-road-bead`, `walk-road-walker` |
| `alive-halo` | `walk-seal-halo` |
| `alive-cross` | `walk-road-cross` |
| `alive-gapnote`, `alive-season` | `walk-road-gap`, `walk-road-season` |
| `alive-ending`, `alive-end-enso`, `alive-end-stroke` | `walk-road-ending`, `walk-road-ending-enso`, `walk-road-ending-stroke` |
| `alive-host` | dropped; its rules move to `.walk-roads` |
| keyframes `alive-ink`, `-write`, `-fade`, `-rise`, `-drift`, `-breathe`, `-rayfade`, `-turn`, `-duck-in` | `walk-ink-in`, `walk-write-in`, `walk-fade-in`, `walk-rise`, `walk-mist-drift`, `walk-light-breathe`, `walk-ray-fade`, `walk-ray-turn`, `walk-duck-in` |

`walk-road-ink` already exists: it is the old stroke. Task 7 removes it, and `walk-road-ribbon` is the new name, so nothing collides.

- [ ] **Step 1: Write the failing tests.** Create `js/walk-duck.test.js`:

```js
/* =============================================
   /walk — the drawn duck: a layered SVG with poses, and the hero's link

   Run via:  node js/walk-duck.test.js
   ============================================= */
'use strict';
const fs = require('fs');
const path = require('path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let passed = 0, failed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}

const duck = read('js/walk-duck.js');
const css = read('css/walk-duck.css');
const html = read('walk.html');
const opening = read('js/walk-opening.js');

ok(/window\.WalkDuck = \{ create: create \}/.test(duck), 'the duck is drawn by one module');
ok(/viewBox: '0 0 594 594'/.test(duck), 'on the PNG\'s own 594-unit grid');
ok(/'aria-hidden': 'true'/.test(duck), 'and is decoration to assistive technology; the link carries the name');
['gassho', 'walking', 'asleep'].forEach((p) => ok(new RegExp("'" + p + "'").test(duck), 'it has the ' + p + ' pose'));
['peek', 'bow', 'step', 'still', 'wind', 'set'].forEach((m) => ok(new RegExp('\\b' + m + ': function').test(duck), 'it can ' + m));
ok(!/innerHTML|insertAdjacentHTML|outerHTML/.test(duck), 'it writes no markup');
ok(!/pduck|ProtoDuck/.test(duck + css), 'no prototype names remain');
function outsideMotion(text) {
  let out = text, at;
  while ((at = out.indexOf('@media (prefers-reduced-motion: no-preference)')) >= 0) {
    let depth = 0, i = out.indexOf('{', at);
    for (; i < out.length; i++) { if (out[i] === '{') depth++; if (out[i] === '}' && --depth === 0) break; }
    out = out.slice(0, at) + out.slice(i + 1);
  }
  return out;
}
ok(/@media \(prefers-reduced-motion: no-preference\)/.test(css) && !/animation:/.test(outsideMotion(css)), 'the duck moves only when motion is allowed');
ok(/<a class="walk-opening-duck" id="walk-opening-duck" href="https:\/\/chiefrubberduck\.com" target="_blank" rel="noopener" aria-label="The duck’s own site, chiefrubberduck\.com"><img src="assets\/duck\/duck-still\.png" width="128" height="128" alt=""><\/a>/.test(html), 'the hero\'s duck is a link to chiefrubberduck.com, with a still duck before any script');
ok(html.indexOf('src="js/walk-duck.js"') > 0 && html.indexOf('src="js/walk-duck.js"') < html.indexOf('src="js/walk-opening.js"'), 'drawn before the opening needs it');
ok(/<link rel="stylesheet" href="css\/walk-duck\.css">/.test(html), 'its stylesheet is linked');
ok(/WalkDuck\.create\(/.test(opening) && /replaceChildren\(duck\.el\)/.test(opening), 'the opening draws the duck in place of the still one');
ok(/getPointAtLength/.test(opening) && /function placeDuck\(/.test(opening), 'the duck stands where the road meets the ground line, measured from the line');
ok(/addEventListener\('click'[\s\S]{0,200}?\.bow\(\)/.test(opening), 'a tap on the duck bows as the site opens');
ok(!/data-pose|duck-still\.png|duck\.gif/.test(opening), 'the PNG\'s poses are gone from the opening');
ok(/function keepDoorForBack\(/.test(opening) && /keepDoorForBack\(/.test(opening.replace(/function keepDoorForBack\(/, '')), 'going back still flies the duck home');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
```

  In `js/walk-door.test.js`, replace the `<img class="walk-opening-duck"…` assertion with:

```js
ok(/<a class="walk-opening-duck" id="walk-opening-duck" href="https:\/\/chiefrubberduck\.com"/.test(read('walk.html')), 'the opening duck is in the HTML, ready before any script');
```

  The view-transition-name assertions stay as they are: the name is on `.walk-opening-duck`, whatever element carries it.

- [ ] **Step 2: Run them to verify they fail.** Run `node js/walk-duck.test.js | tail -3; node js/walk-door.test.js | tail -1`. Expected: `ENOENT` for `js/walk-duck.js`, then a door failure.

- [ ] **Step 3: Create `js/walk-duck.js`.** Port `.superpowers/proto/duck.js`, all 157 lines, with these changes:
  1. Header: a doc comment in the repo's style, `/* /walk — the duck, drawn … window.WalkDuck.create(opts) → { el, pose, set, peek, bow, step, still, wind } */`.
  2. Rename every `pduck` to `walk-duck` and the id prefix `'pd'` to `'wd'`.
  3. Export `window.WalkDuck = { create: create };`.
  4. `bow()`: replace the forced-reflow restart (`void svg.getBoundingClientRect()`) with a WAAPI animation on the bow group. Animate the bow keyframes from alive.css (`pduck-bow` rule) over 1700 ms, and cancel any running bow first. Then no layout read happens.
  5. `pose(name)`: return early when the pose is unchanged, so a per-frame call costs nothing.

- [ ] **Step 4: Create `css/walk-duck.css`.** Port alive.css lines 123–178 ("The duck") with the renames. Keep its `@media (prefers-reduced-motion: no-preference)` wrapper around every `animation:`. At the top, add `.walk-duck { display: block; width: 100%; height: 100%; overflow: visible; }`.

- [ ] **Step 5: Put the duck in the hero.**
  - In `walk.html`:
    - Replace the `<img class="walk-opening-duck" …>` with exactly the `<a …><img src="assets/duck/duck-still.png" width="128" height="128" alt=""></a>` from the test.
    - Add `<link rel="stylesheet" href="css/walk-duck.css">` after `css/walk-road.css`.
    - Add `<script src="js/walk-duck.js" defer></script>` before `js/walk-sky-life.js`.
  - In `js/walk-opening.js`:
    - Port `placeDuck` (opening.js 350–364) and `renderDuck` (365–381) with the renames. The duck's mount is `holder.replaceChildren(duck.el)`, which also removes the fallback image.
    - Remove the old pose code, all of it: the `data-pose` writes and the gif/still choice.
    - Keep `keepDoorForBack(duck)` and its call. Pass it the `<a>`.
    - The lantern shows when `state.darkSky`, never by theme. The snow cap shows when `C.weatherCondition(state.weather) === 'snow'`.
    - On click, call `duck.bow()`, then `window.WalkSound && WalkSound.bell(2, false)`. Task 6 makes `WalkSound` exist. Until then the guard keeps the call safe. Do not call `preventDefault`: the link opens.
  - In `css/walk.css`:
    - Delete the `.walk-opening-duck[data-pose…]` rules and `@keyframes walk-duck-breathe` (lines 590–601).
    - Size `.walk-opening-duck` to `width: 128px; height: 128px; display: block;` (96px under `max-width: 640px`), as in alive.css's duck box.
    - Give it a focus ring: `.walk-opening-duck:focus-visible { outline: 2px solid var(--op-ink); outline-offset: 4px; border-radius: 50%; }`.
    - `.walk-opening-duck img { width: 100%; height: 100%; }`.
  - In `js/walk-opening-layout.test.js`, update any assertion that names the old pose or the `<img>`. Search it for `data-pose|duck-still|<img`. Each replacement asserts the drawn duck's equivalent.

- [ ] **Step 6: Run them to verify they pass.** Run `node js/walk-duck.test.js | tail -1; node js/walk-door.test.js | tail -1`, then WALK and CHECK. Expected: `0 failed` for both, `walk-done` only, and CHECK green. Raise the ratchet if needed.

- [ ] **Step 7: Look at it.** Run `node scripts/walk/shoot.mjs "$SCRATCH/t3"`, where `SCRATCH` is the session scratchpad. Read the opening shots (day, night, dark and star, phone). Expected:
  - the drawn duck stands on the ridge line at the road axis;
  - its lantern shows at dusk and night;
  - no PNG duck remains once script has run.

- [ ] **Step 8: Commit.**

```bash
git add js/walk-duck.js css/walk-duck.css js/walk-duck.test.js walk.html js/walk-opening.js css/walk.css js/walk-door.test.js js/walk-opening-layout.test.js js/page-weight.test.js
git commit -m "feat(walk): the duck, drawn — poses, a bow, a lantern; in the hero it is the link to chiefrubberduck.com

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: The hero alive I — arrival, haze and mist, the lights and the note, depth

**Files:**
- Modify: `walk.html` (`<p class="walk-opening-note" id="walk-opening-note" aria-hidden="true"></p>` where alive.html has `#alive-note`)
- Modify: `js/walk-opening.js`
- Modify: `css/walk.css`
- Modify: `js/walk-opening-layout.test.js`

**Interfaces:**
- Consumes:
  - `C.meteorShower(ms)` and `C.sunAltAz(date, lat, lon, M)` from Task 1;
  - `WalkDuck` from Task 3;
  - `R.moonPath(phase, cx, cy, r)`, which already exists.
- Produces:
  - `.walk-opening` carries `is-before` and then `is-arriving`, and neither after `ARRIVAL_MS`. The class is never set under reduced motion or on a bfcache return.
  - `#walk-opening-note` text is either `tonight · <phase name>` or `the <Shower> are falling`.
  - The light element `.walk-opening-light` holds `svg.walk-light`.

- [ ] **Step 1: Write the failing structural tests.** Append to `js/walk-opening-layout.test.js`, before the summary:

```js
console.log('\n=== the hero, alive ===\n');
ok(/C\.meteorShower\(/.test(opening) && /C\.sunAltAz\(/.test(opening), 'the sky asks the core for tonight\'s shower and the sun\'s bearing');
ok(/'the ' \+ shower \+ ' are falling'/.test(opening) && /'tonight · '/.test(opening), 'the note under the moon says the phase, or that a shower is falling');
ok(/<p class="walk-opening-note" id="walk-opening-note" aria-hidden="true"><\/p>/.test(html), 'the note is decoration; the moon\'s own label is read');
ok(/max-width: 640px\)[\s\S]*?\.walk-opening-note \{ display: none; \}/.test(css), 'on a phone the note gives way to the title\'s row');
ok(/walk-ridge-haze/.test(opening) && /\.walk-ridge-haze/.test(css), 'haze lies between the ranges');
ok(/--hx/.test(opening) && /pointerType === 'mouse'/.test(opening), 'a mouse parts the mist; a finger does not');
ok(/function arrive\(/.test(opening) && /is-arriving/.test(opening) && /reduced\(\)/.test(opening.slice(opening.indexOf('function arrive('), opening.indexOf('function arrive(') + 400)), 'the hero arrives far to near, never with motion reduced');
ok(/e\.persisted/.test(opening) || /performance\.getEntriesByType\('navigation'\)/.test(opening), 'a page come back to does not arrive again (review focus 5)');
ok(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\.walk-opening\.is-arriving/.test(css), 'arrival is motion-only CSS');
function outsideMotion(text) {
  let out = text, at;
  while ((at = out.indexOf('@media (prefers-reduced-motion: no-preference)')) >= 0) {
    let depth = 0, i = out.indexOf('{', at);
    for (; i < out.length; i++) { if (out[i] === '{') depth++; if (out[i] === '}' && --depth === 0) break; }
    out = out.slice(0, at) + out.slice(i + 1);
  }
  return out;
}
ok(/is-before/.test(css) && !/is-before|is-arriving|walk-mist-drift/.test(outsideMotion(css)), 'nothing is hidden, moved or drifted for arrival outside the motion block');
ok(/function renderLight\(/.test(opening) && /walk-light--/.test(opening) && /R\.moonPath\(/.test(opening), 'by night the moon at its phase, by day the sun, each with a bloom');
ok(/C\.moonVeil\(state\.weather\)/.test(opening), 'the light is veiled by cloud and hidden in fog, rain and snow');
ok(/function depth\(/.test(opening) && /passive: true/.test(opening.slice(opening.indexOf('function depth('))), 'the ranges sink at their own rates as the page scrolls, on passive listeners');
```

- [ ] **Step 2: Run them to verify they fail.** Run `node js/walk-opening-layout.test.js | tail -3`. Expected: about 12 failures. The old 'moonPlacement…MOON_PHONE_X' assertion still passes.

- [ ] **Step 3: Port into `js/walk-opening.js`.** Port in this order from `.superpowers/proto/alive/opening.js`, with the renames:
  1. Constants 10–37 that the production file lacks: `GROUND`, `DUCK_BOX`, `FALLS` and the like. Do not port `SHOWERS`/`SHOWER_NIGHTS`; they live in the core now.
  2. `renderRidges` (163–191, haze rects and depth groups), `groundPct` and `groundY` (192–216). These replace the production ridge renderer. Keep the production assertions' anchors intact:
     - `C.ridgeLine(height, 0, scroll.km, STEPS)`
     - `C.ridgeSpan(scroll.km`
     - `if (darkSky) node('span', 'walk-scene-lamp'`
     - `C.watchKind(state.stale ? null : feed.duck.watch)`
  3. `renderWatch` and `layoutWatch` (217–250): the cliff is right-anchored at `max(34%, 210px)`. `fallsBox` and `wordsBox` (251–264).
  4. `skySpot` and `renderLight` (273–304):
     - Replace the prototype's local `sunAltAz` with `C.sunAltAz(now, lat, lon, window.SunPathMath)`.
     - Keep `moonPlacement(moon.altitude, moon.azimuth, { top: MOON_CLEAR_TOP`, `Math.max(MOON_MIN_X, spot.x)` and `MOON_PHONE_X`, so those assertions hold.
     - Keep the moon `<div role="img">` and its phase label. The SVG light is drawn inside it, `aria-hidden`.
     - Keep the production moon.js canvas as a no-SVG fallback only if the SVG path is unavailable. Otherwise drop the canvas moon from the hero and keep `drawMoons` for the toggle only. Check `isDark:`/`darkSky` stays true for the layout test's moon-shade assertion, or update that assertion to the SVG equivalent (`darkSky ? '243, 236, 216'`).
  5. `renderSky` (314–349): replace `showerTonight(now)` with `C.meteorShower(now)`. Write the note through `textContent`.
  6. `depth` (434–465):
     - pointer parallax only for `e.pointerType === 'mouse'`;
     - mist parting sets `--hx`/`--hy` on the opening;
     - scroll sink;
     - all listeners `{ passive: true }`;
     - read the opening's box only on resize (cache `box`), never in the pointer or scroll handler.
  7. `arrive` (466–480), with the classes renamed to `is-before`/`is-arriving`. Gate it:

```js
  function arrive(opening) {
    if (reduced() || arrived()) return;
    opening.classList.add('is-before');
    requestAnimationFrame(function () {
      opening.classList.replace('is-before', 'is-arriving');
      setTimeout(function () { opening.classList.remove('is-arriving'); }, ARRIVAL_MS);
    });
  }
  function arrived() {
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    return !!nav && nav.type === 'back_forward';
  }
```

     Set `var ARRIVAL_MS = 4200;` with the constants. Also handle `pageshow` with `e.persisted`: remove both classes, so a restored page is whole.
  8. `watchTopbar` (481–488): keep the production version if it is equal. Diff it.
  9. In `render` (489–576), wire the calls in the prototype's order. Skip `drawStub` (Task 7), Sound and Listen (Task 6), and life events (Task 5).

- [ ] **Step 4: Port the CSS into `css/walk.css`.** Port alive.css "Haze, mist and depth" (41–55), "Arrival" (56–89) and "The sky's lights" (90–122), with the renames.
  - Every `animation:` and every pre-arrival `opacity: 0` goes inside `@media (prefers-reduced-motion: no-preference)`.
  - Add the note's rules from alive.css (search `.alive-note`) and the phone rule `@media (max-width: 640px) { .walk-opening-note { display: none; } }`.
  - Keep `.walk-opening:not([data-sky]) …{ opacity: 0 }` exactly as it is (layout test line 28).

- [ ] **Step 5: Run the tests.** Run `node js/walk-opening-layout.test.js | tail -1`, WALK, then CHECK. Expected: `0 failed`, `walk-done`, CHECK green. Raise the ratchet if needed.

- [ ] **Step 6: Look at it, and pin the return.** Run shoot with arrival frames: add a `delay` option to shoot's SHOTS entries if absent, and shoot `night-arrive-0.5`, `-1.5` and `-3` at 500/1500/3000 ms after load. Read the frames. Expected:
  - paper, then sky;
  - ridges staggered through haze;
  - words inking in;
  - duck settled;
  - lamps one by one.

  Then confirm Review Focus 5 by hand in CHECK. Append to the daylight block:

```js
    const back = await page(c, base, KUMANO, 1280, 800, false, { theme: 'light' });
    await sleep(800);
    await back.run(`location.href = '/press.html'`);
    await sleep(1200);
    await back.run(`history.back()`);
    await sleep(400);
    const again = await back.run(`({ before: document.querySelector('.walk-opening').classList.contains('is-before'), arriving: document.querySelector('.walk-opening').classList.contains('is-arriving') })`);
    ok(!again.before, 'a page come back to is whole, never hidden for an arrival: ' + JSON.stringify(again));
    await back.close();
```

- [ ] **Step 7: Commit.**

```bash
git add walk.html js/walk-opening.js css/walk.css js/walk-opening-layout.test.js scripts/walk/check-road.mjs scripts/walk/shoot.mjs js/page-weight.test.js
git commit -m "feat(walk): the hero arrives — haze between the ranges, a mist the cursor parts, the sun and moon as lights, tonight's note

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: The hero alive II — one wind, rare events, warm motes, tapping the sky

**Files:**
- Modify: `js/walk-sky-life.js` (port of `.superpowers/proto/alive/life.js`)
- Modify: `js/walk-opening.js` (start options, the waddle and peeks)
- Modify: `js/walk-opening-layout.test.js`

**Interfaces:**
- Consumes: `C.gust(t)` and `C.meteorShower` (Task 1); the duck api (Task 3).
- Produces: `WalkSkyLife.start(canvas, o)`, where `o` is:
  - the existing `life`, `reduce`, `dark()`, `falls`, `clear`, `season`;
  - `shower: () → bool`;
  - `light: () → {x, y}|null` and `lantern: () → {x, y}|null`, which return cached points in canvas pixels, refreshed by the opening on resize, never measured per frame;
  - `onEvent(kind: 'shoot'|'flock'|'cloud', x, y)`, `onWind(g)`, `onCloud(dim: 0..1)`, `onFrame(t)`.

  It returns the existing `{ resize, set }` plus `debug()` → `{ seeds, stars, frames }`.

- [ ] **Step 1: Write the failing structural tests.** Append to `js/walk-opening-layout.test.js`:

```js
console.log('\n=== the sky\'s life ===\n');
ok(/C\.gust\(|WalkCore\.gust\(/.test(life), 'one wind for the whole sky, from the core');
ok(/o\.onWind\(/.test(life) && /\.wind\(/.test(opening), 'the duck\'s lantern answers the same gust');
ok(/o\.shower\(\) \? 3 \+ E\(\) \* 6 : 9 \+ E\(\) \* 9/.test(life), 'a shooting star every 9–18 s, every 3–9 s on a shower\'s nights');
ok(/28 \+ E\(\) \* 32/.test(life) && /autumn|winter/.test(life), 'a flock every 28–60 s: geese in autumn and winter, swallows otherwise');
ok(/o\.onCloud\(/.test(life), 'a cloud crossing the light dims the scene');
ok(/o\.onEvent\(/.test(life) && /\.peek\(/.test(opening), 'the duck peeks at each event');
ok(/addEventListener\('pointerdown'/.test(life) && /rings\.push/.test(life), 'tapping the sky leaves a spreading ring');
ok(/light: function \(\) \{ return lightAt; \}/.test(opening) && /lantern: function \(\) \{ return lanternAt; \}/.test(opening), 'a sky frame never reads a box: the light and the lantern are cached by the opening');
ok(!/getComputedStyle/.test(life) && (life.match(/getBoundingClientRect/g) || []).length <= 1, 'the life reads a box only when tapped');
ok(/o\.onFrame\(/.test(life) && !/function waddle|setInterval/.test(opening), 'the duck waddles from the sky\'s own loop, so it rests when the sky does');
```

- [ ] **Step 2: Run them to verify they fail.** Run `node js/walk-opening-layout.test.js | tail -3`. Expected: 9 failures.

- [ ] **Step 3: Port `js/walk-sky-life.js`.** Replace its body with `.superpowers/proto/alive/life.js`, keeping the production file's header comment updated. Changes:
  1. The prototype's local gust becomes `window.WalkCore.gust(t)`.
  2. Per frame, `o.light()` and `o.lantern()` must return cached values. The opening passes `light: function () { return lightAt; }` and `lantern: function () { return lanternAt; }`. Those two variables are canvas-pixel points (or null), recomputed only in its resize relayout and after `placeDuck`. The prototype's measuring functions (opening.js 521–530) become a `measureLights()` that runs there.
  3. Call `o.onFrame && o.onFrame(t)` once per drawn frame in `draw`, where `t` is seconds since start, not on the still frame.
  4. Keep the production anchors the existing tests read:
     - `MAX_DPR = 2` and `Math.min(MAX_DPR`;
     - `IntersectionObserver`, `visibilitychange`, `document.hidden`;
     - `if (o.reduce) draw(` and `if (o.reduce || raf`;
     - `STAR_BAND`;
     - `o.dark()`;
     - `debug()` with `seeds` and `stars`.
  5. The tap rings' bell goes through `window.WalkSound && window.WalkSound.bell(…)`. Task 6 adds it.
  6. Rare-event timers use the seeded `E` rng, as in the prototype.

- [ ] **Step 4: Wire it in `js/walk-opening.js`.** Port the `WalkSkyLife.start({...})` call from opening.js `render`.
  - Pass `shower: function () { return !!C.meteorShower(now) && state.darkSky && C.moonVeil(state.weather) === 'clear'; }`. Check the production `moonVeil` return values and use its clear value.
  - `onEvent` → `duck.peek(dx, dy)`, with `dx`/`dy` computed from the cached duck point.
  - `onWind` → `duck.wind(g)` and the cedars' `--gust` custom property.
  - `onCloud` → the opening's `--cloud` dim.
  - `onFrame` → the waddle: `duck.step(t * 4.6)` only when the pose is `walking`. This is the prototype's speed.
  - Delete the prototype's separate waddle loop (opening.js 550).
  - Keep the star `MutationObserver` that matches the existing assertion: `new MutationObserver(function () {…star()…sky.set(lifeOf())`.

- [ ] **Step 5: Run the tests.** Run `node js/walk-opening-layout.test.js | tail -1`, WALK, CHECK. Expected: all green. Raise the ratchet if needed.

- [ ] **Step 6: Frame time.** Run shoot's frame-timing shot on the night hero at 1280×800 and at a phone size with CPU 4× throttling. Shoot already times frames for a long road: add a `hero` timing shot that idles 5 s on the hero. Expected: p95 ≤ 20 ms laptop, ≤ 50 ms phone. If over budget, halve `STAR_COUNT` on phones first.

- [ ] **Step 7: Commit.**

```bash
git add js/walk-sky-life.js js/walk-opening.js js/walk-opening-layout.test.js scripts/walk/shoot.mjs js/page-weight.test.js
git commit -m "feat(walk): one wind through the sky, shooting stars and flocks the duck looks up at, a tap's ink ring

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Listen — synthesized bells, off until asked

**Files:**
- Create: `js/walk-sound.js` (port of opening.js lines 56–100)
- Create: `js/walk-sound.test.js`
- Modify: `walk.html` (the button, where alive.html has `#alive-sound`; the script tag)
- Modify: `js/walk-opening.js` (the button's wiring), `css/walk.css` (alive.css "Listen", lines 255–275)

**Interfaces:**
- Produces: `window.WalkSound`:
  - `bell(i: int, soft?: bool)`, a no-op unless on;
  - `water(on: bool)`, the falls' hiss;
  - `toggle() → bool`;
  - `get on → bool`.
- Consumers already guarded: Task 3 (duck click), Task 5 (tap rings), Task 8 (stamps).

- [ ] **Step 1: Write the failing test.** Create `js/walk-sound.test.js`:

```js
/* =============================================
   /walk — Listen: bells synthesized on request, never a file, never unasked

   Run via:  node js/walk-sound.test.js
   ============================================= */
'use strict';
const fs = require('fs');
const path = require('path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let passed = 0, failed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}

const sound = read('js/walk-sound.js');
const html = read('walk.html');
const opening = read('js/walk-opening.js');

ok(/window\.WalkSound = /.test(sound), 'one module makes the page\'s sounds');
ok(/var on = false/.test(sound), 'off until asked');
ok(/new \(window\.AudioContext \|\| window\.webkitAudioContext\)/.test(sound) && sound.indexOf('new (window.AudioContext') > sound.indexOf('function toggle('), 'no audio context exists until the visitor presses Listen');
ok(!/\.(mp3|ogg|wav|m4a)\b|new Audio\(/.test(sound), 'every sound is synthesized; no file is fetched');
ok(/if \(!on \|\| !ctx\) return;/.test(sound), 'a bell asked for while off is silent');
ok(/<button type="button" class="walk-listen" id="walk-listen" aria-pressed="false">Listen<\/button>/.test(html), 'Listen is a real button that says whether it is on');
ok(/setAttribute\('aria-pressed', String\(/.test(opening), 'and pressing it says so');
ok(html.indexOf('src="js/walk-sound.js"') > 0 && html.indexOf('src="js/walk-sound.js"') < html.indexOf('src="js/walk-opening.js"'), 'loaded before the opening');
ok(/\.walk-listen:focus-visible \{[^}]*outline: 2px solid/.test(read('css/walk.css')), 'its focus ring shows');
ok(/\.walk-listen \{[^}]*min-height: 44px/.test(read('css/walk.css')), 'and it is big enough to touch');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
```

- [ ] **Step 2: Run it to verify it fails.** Run `node js/walk-sound.test.js | tail -3`. Expected: `ENOENT` for `js/walk-sound.js`.

- [ ] **Step 3: Implement.**
  - Create `js/walk-sound.js` as an IIFE from opening.js 56–100:
    - `var on = false`;
    - the context is created lazily inside `toggle()` on the first press;
    - `ctx.suspend()` when toggled off, `ctx.resume()` when on;
    - the export is `window.WalkSound = { bell: bell, water: water, toggle: toggle, get on() { return on; } }`.
  - Delete the Sound IIFE from the opening's port.
  - Add the button to `walk.html` where alive.html line 156 has it, plus `<script src="js/walk-sound.js" defer></script>` before `js/walk-opening.js`.
  - In the opening, the wiring:
    - click → `var now = WalkSound.toggle(); btn.setAttribute('aria-pressed', String(now));`
    - when on, with `watch === 'falls'` and the hero seen → `WalkSound.water(true)`, and false when the hero leaves view (the same IntersectionObserver the life uses, or the opening's own).
  - Port alive.css 255–275 with the renames, plus a focus ring and `min-height: 44px`.

- [ ] **Step 4: Run the tests.** Run `node js/walk-sound.test.js | tail -1`, WALK, CHECK. Expected: green. Raise the ratchet if needed.

- [ ] **Step 5: Commit.**

```bash
git add js/walk-sound.js js/walk-sound.test.js walk.html js/walk-opening.js css/walk.css js/page-weight.test.js
git commit -m "feat(walk): Listen — bells synthesized on request, the falls' hiss, no files and nothing unasked

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: The road, a brush — the path from the duck, the ribbon, the bead

**Files:**
- Modify: `js/walk-road.js` (`tiles` → ribbon, glow and bristles; the bead; `duckLink` removed; host class dropped)
- Modify: `js/walk-opening.js` (`drawStub` → `drawPath`; exported as `WalkOpening.path`)
- Modify: `js/walk.js` (call `WalkOpening.path()` after the road mounts and when fonts are ready)
- Modify: `walk.html` (`<svg class="walk-path" id="walk-path" aria-hidden="true"></svg>` where alive.html has `#alive-stub`)
- Modify: `css/walk-road.css` (alive.css 179–203: path and brush), `css/walk.css` if the path's z-index lives there
- Modify: `js/walk-road-page.test.js`, `scripts/walk/check-road.mjs`

**Interfaces:**
- Consumes: `R.brushWidths`, `R.ribbonPath`, `R.BASE_W` (Task 1); the duck's cached foot point (Task 3).
- Produces:
  - `WalkOpening.path()`: redraws the path from the duck's feet to the first station's dot. It is idempotent, safe before the road exists, and called on resize.
  - In the road: `s.widths` is the per-point brush width, `s.head` is the bead.

- [ ] **Step 1: Write the failing tests.** In `js/walk-road-page.test.js`:
  - delete the two `duckLink` assertions (line 40, `chiefrubberduck.org`; line 89, `.walk-duck-link::before`);
  - delete `walk-duck-marker` from line 55's list only if it breaks; it is a "gone" list, so leave it;
  - append:

```js
console.log('\n=== the road, a brush ===\n');
ok(/R\.brushWidths\(/.test(road) && /R\.ribbonPath\(/.test(road), 'the road is a brush ribbon, widened by the core');
ok(/walk-road-ribbon/.test(road) && /walk-road-bristle/.test(road) && /walk-road-glow/.test(road), 'with dry-brush edges, faint bristles and a glow for the dark');
ok(/baseFrequency: '0\.35 0\.05'/.test(road), 'its edges are displaced like a dry brush');
ok(/walk-road-bead/.test(road) && /R\.BASE_W/.test(road), 'a wet bead rides the tip, as wide as the brush there');
ok(!/duckLink|walk-duck-link|chiefrubberduck\.org/.test(road + css), 'the road no longer carries its own duck link; the hero\'s duck is the link');
ok(/\[data-theme="dark"\][^{]*\.walk-road-ribbon \{[^}]*fill:/.test(css), 'in the dark the brush is a pale moonlit line');
ok(/<svg class="walk-path" id="walk-path" aria-hidden="true"><\/svg>/.test(html), 'one path runs from the duck into the road');
ok(/WalkOpening\.path\(\)/.test(walk) && /fonts\.ready\.then/.test(walk), 'drawn after the road mounts, and again once the fonts settle');
```

  The "no prototype names remain" assertion belongs to Task 9, once every ported name has landed.

- [ ] **Step 2: Run them to verify they fail.** Run `node js/walk-road-page.test.js | tail -3`. Expected: 7–8 failures.

- [ ] **Step 3: Port the brush into `js/walk-road.js`.**
  - Replace `tiles(s, pts, width)` with road.js 292–328, renamed:
    - `widthsFor` (279–291) becomes `s.widths = R.brushWidths(pts, s.anchors.map(function (a) { return a.y; }), function (y) { return !!s.height && R.kmAtY(s.anchors, y) === null; }, s.narrow);`
    - the local `ribbonPath`/`line` use `R.ribbonPath`; keep a local `line()` only for the glow, bristle and bleed center lines.
  - Keep `filterUnits: 'userSpaceOnUse'` and `TILE = 1600`; a test reads them.
  - The bead: port the head's creation from the prototype's `draw` (407–439) and its transform from `tick`, scaled by `s.widths[k] / R.BASE_W`.
  - Delete `duckLink` (124–142 in the prototype; the same function in production) and its call. Delete `DUCK_LINK`, `DUCK_GIF` and `DUCK_STILL` if nothing else uses them. `walk-origin-duck` (the origin glyph) stays.
  - Drop `host.classList.add('alive-host')`.

- [ ] **Step 4: Port the path.** In `js/walk-opening.js`, port `ribbon` and `drawStub` (382–433) as `drawPath`:
  - Use `R.ribbonPath` and `R.brushWidths`'s taper: widths from `0.4 × BASE_W` at the duck to `BASE_W` at the station, a plain linear map, so no core change.
  - Measure the duck foot and the first `.walk-station-dot` only in `drawPath`. It runs on mount, on fonts ready and on resize, never per frame.
  - The mask reveal on arrival: `is-revealed` added after `ARRIVAL_MS × 0.6`, or immediately when reduced or returning.
  - Export `window.WalkOpening = { render: render, path: drawPath };`.
  - In `js/walk.js`, after the road mounts inside its `try`, add `window.WalkOpening.path(); if (document.fonts) document.fonts.ready.then(function () { window.WalkOpening.path(); });`, using the file's existing function style.
  - Port page.js's two lines exactly, with `path` in place of `stub`.

- [ ] **Step 5: Port the CSS.** Port alive.css 179–203 into `css/walk-road.css` (brush) and `css/walk.css` (path), renamed.
  - Replace the old `.walk-road-ink` stroke rules, which are now unused: delete them.
  - Add the dark/star rule `[data-theme="dark"] .walk-road-ribbon { fill: rgba(240, 235, 225, 0.78); }` and the glow `[data-theme="dark"] .walk-road-glow { stroke: rgba(240, 235, 225, 0.16); }`, using the prototype's exact values.
  - The light-theme glow is `display: none`.
  - `.walk-path` sits at z-index 3 over the hero's foot, as the prototype needed.

- [ ] **Step 6: Write the CHECK for Review Focus 1 and 2, and run everything.** Append to `scripts/walk/check-road.mjs`, before the theme section:

```js
    console.log('\n=== one road from the duck, through a resize and a theme switch ===\n');
    const joined = `(() => {
      const duck = document.getElementById('walk-opening-duck').getBoundingClientRect();
      const path = document.querySelector('#walk-path .walk-path-ink');
      const dot = document.querySelector('#walk-road .walk-station-dot');
      if (!path || !dot) return null;
      const len = path.getTotalLength(), a = path.getPointAtLength(0), b = path.getPointAtLength(len);
      const m = path.getScreenCTM(), at = (p) => ({ x: p.x * m.a + m.e, y: p.y * m.d + m.f });
      const A = at(a), B = at(b), d = dot.getBoundingClientRect();
      return { fromDuck: Math.round(Math.hypot(A.x - (duck.left + duck.width / 2), A.y - duck.bottom)), toDot: Math.round(Math.hypot(B.x - (d.left + d.width / 2), B.y - (d.top + d.height / 2))) };
    })()`;
    const brush = await page(c, base, KUMANO, 1280, 800, false, { theme: 'light' });
    await sleep(800);
    const wide = await brush.run(joined);
    ok(wide && wide.fromDuck <= 24 && wide.toDot <= 6, 'the path leaves the duck\'s feet and meets the first station: ' + JSON.stringify(wide));
    await brush.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await sleep(900);
    const narrowJ = await brush.run(joined);
    ok(narrowJ && narrowJ.fromDuck <= 24 && narrowJ.toDot <= 6, 'and still does after the screen narrows (review focus 2): ' + JSON.stringify(narrowJ));
    const fillLight = await brush.run(`getComputedStyle(document.querySelector('.walk-road-ribbon')).fill`);
    await brush.run(`document.getElementById('moon-toggle').click()`);
    await sleep(400);
    const after = await brush.run(`({ fill: getComputedStyle(document.querySelector('.walk-road-ribbon')).fill, arriving: document.querySelector('.walk-opening').classList.contains('is-arriving') || document.querySelector('.walk-opening').classList.contains('is-before') })`);
    ok(after.fill !== fillLight && !after.arriving, 'a theme switch recolors the brush in place, and the hero does not arrive again (review focus 1): ' + fillLight + ' → ' + after.fill);
    await brush.close();
```

  `page()` returns a helper with `.run` and `.close`. If it does not expose `.send` for the session, add `send: (m, p) => c.send(m, p, sessionId)` to the object `page()` returns. Read `page()` at line 74 first.

  Then run `node js/walk-road-page.test.js | tail -1`, WALK and CHECK. Expected: all green. Raise the ratchet if needed. Shoot the road top, middle and foot in light, dark and star. Expected:
  - the ribbon pools at stations;
  - it reads as a brush, not a hairline;
  - it is pale in the dark;
  - the path visibly continues from the duck into the road.

- [ ] **Step 7: Commit.**

```bash
git add js/walk-road.js js/walk-opening.js js/walk.js walk.html css/walk-road.css css/walk.css js/walk-road-page.test.js scripts/walk/check-road.mjs js/page-weight.test.js
git commit -m "feat(walk): the road is a brush from the duck's feet — pooling, swelling, dry-edged, a wet bead at its tip

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: The walker, a day's ceremony, sacred places across the road

**Files:**
- Modify: `js/walk-road.js` (`walk()`, `stamp()`, the write-in, `crossbar()`, `frameLoop`)
- Modify: `js/walk.js` (`mount` options: `walker: true`)
- Modify: `css/walk-road.css` (alive.css 204–227: ceremony and crossbars; the walker's rules)
- Modify: `js/walk-road-page.test.js`, `scripts/walk/check-road.mjs`

**Interfaces:**
- Consumes: `WalkDuck.create` (Task 3); `WalkSound.bell` (Task 6, guarded).
- Produces:
  - `WalkRoad.mount(host, o)` accepts `o.walker: bool`.
  - `WalkRoad.debug()` is extended with `{ walker: { y, sitting, bowed } | null, stamps: number }`. `stamps` counts the ceremonies run since mount.

- [ ] **Step 1: Write the failing structural tests.** Append to `js/walk-road-page.test.js`:

```js
console.log('\n=== the walker and a day\'s ceremony ===\n');
ok(/WalkDuck\.create\(\{ pose: 'walking' \}\)/.test(road) && /o\.walker && !o\.reduce/.test(road), 'a small henro duck walks the road, never with motion reduced');
ok(/aria-hidden/.test(road.slice(road.indexOf('walkerBox'), road.indexOf('walkerBox') + 600)), 'the walker is decoration');
ok(/a\.item\.kind === 'stillness' && Math\.abs\(y - a\.y\) < REST_REACH/.test(road), 'it sits in gassho inside each rest\'s ensō');
ok(/s\.walker\.bow\(\)/.test(road), 'and bows at the road\'s foot');
const stampBody = road.slice(road.indexOf('function stamp('), road.indexOf('function stamp(') + 1400);
ok(stampBody.length > 100 && !/getBoundingClientRect|offset(Top|Left|Width|Height)/.test(stampBody), 'a stamp\'s halo is placed by CSS, never measured');
ok(/\.walk-seal-halo \{[^}]*inset:/.test(css), 'the halo sits around its seal by its own inset');
ok(/crossed > BURST/.test(road), 'a jump past many days inks them at once, without the show');
const walkBody = road.slice(road.indexOf('function walk('), road.indexOf('function walk(') + 2400);
ok(walkBody.length > 100 && !/getBoundingClientRect|offset(Top|Height|Width|Left)|client(Width|Height)|getComputedStyle/.test(walkBody), 'a walker frame never reads a box');
ok(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?walk-write-in/.test(css), 'the words write themselves in only when motion is allowed');
ok(/function crossbar\(/.test(road) && /pathLength: 1/.test(road) && /\.walk-road-cross path \{[^}]*stroke-dashoffset: 1/.test(css), 'sacred places cross the road as small bars, drawn as the ink reaches them');
```

  The existing "a scroll frame never reads a box" (tick) assertion stays.

- [ ] **Step 2: Run them to verify they fail.** Run `node js/walk-road-page.test.js | tail -3`. Expected: about 10 failures.

- [ ] **Step 3: Port the walker and ceremony into `js/walk-road.js`.** Port from road.js:
  - `onScreen` (440–444)
  - `stamp` (447–465)
  - `tick` (483–520)
  - `walk` (521–543)
  - `frameLoop` (545–554)
  - `crossbar` (329–339)
  - the walker's creation in `mount` (636–645)

  Make these changes:
  1. `stamp(el, bellIndex, soft)` keeps the WAAPI drop, overshoot and settle unchanged. The halo:

```js
    var halo = el.ownerDocument.createElement('span');
    halo.className = 'walk-seal-halo';
    halo.setAttribute('aria-hidden', 'true');
    el.appendChild(halo);
    halo.animate([{ transform: 'scale(.4)', opacity: 0.55 }, { transform: 'scale(1.9)', opacity: 0 }],
      { duration: 1400, easing: 'cubic-bezier(.16,1,.3,1)' }).onfinish = function () { halo.remove(); };
```

     In CSS, `.walk-seal, .walk-site-seal { position: relative; }` (check the seals aren't already positioned some other way) and `.walk-seal-halo { position: absolute; inset: -40%; border-radius: 50%; background: radial-gradient(circle, rgba(196, 72, 48, 0.35), transparent 70%); pointer-events: none; }`, using alive.css's halo color. Increment `stampCount` on each stamp.
  2. In `tick`, count the anchors crossed this frame first. Run ceremonies only when `crossed <= BURST`, with `var BURST = 2;` at the top:

```js
    var from = s.next;
    while (s.next < s.anchors.length && s.anchors[s.next].y < front + 8) s.next++;
    var crossed = s.next - from;
    for (var i = from; i < s.next; i++) {
      var a = s.anchors[i];
      a.li.classList.add('is-inked');
      if (!force && !(crossed > BURST) && onScreen(s, a.y)) stamp(a.li.querySelector('.walk-seal'), i, false);
      else a.li.classList.add('is-quiet');
    }
```

     `is-quiet` skips the write-in animation in CSS. Apply the same burst rule to `marks`. Keep `s.reduce ? Infinity` in tick; a test reads it.
  3. `walk`:
     - `var REST_REACH = 70;` replaces the literal.
     - `s.walker.pose(…)` runs only on change, which Task 3 made free anyway.
     - **Gait polish:** a lean into the slope. `s.walkerBox` gets an extra `rotate(` of `(xAt(y + 6) - xAt(y - 6)) / 12 * 20` degrees, clamped to ±8.
     - **A pause before it sits:** keep `walking` for 6 frames after `restAt` first becomes true. Hold the count in `s.settle`.
     - Mark the walker box `aria-hidden="true"`.
  4. `debug()` is extended with `walker` and `stamps`.
  5. In `js/walk.js`, add `walker: true` to the current road's `mount` options only. Unfurled shelf roads get no walker.

- [ ] **Step 4: Port the CSS.** Port alive.css 204–227 (write-in, crossbars) and the walker and halo rules (search `.alive-walker`, `.alive-halo`) into `css/walk-road.css`, renamed.
  - Add `.walk-station.is-quiet .walk-station-body { animation: none; }` inside the motion block.
  - Keep the reduced-motion rule `.walk-road-cross path { stroke-dashoffset: 0; }`.

- [ ] **Step 5: Run the tests.** Run `node js/walk-road-page.test.js | tail -1`, WALK, CHECK. Expected: green.

- [ ] **Step 6: Look at it.** Shoot the road middle mid-scroll and the foot. Expected:
  - the walker stands on the brush at the reader's front, leaning into slopes;
  - it sits inside a rest's ensō;
  - it bows at the foot;
  - a seal shows its halo centered.

- [ ] **Step 7: Write the CHECK for Review Focus 3 and the walker, and run it.** Append to `scripts/walk/check-road.mjs` after the ink section:

```js
    console.log('\n=== the walker, and a jump without the show ===\n');
    const walker = await page(c, base, SHIKOKU, 1280, 800, false, { theme: 'light' });
    await walker.run(`scrollTo({ top: document.getElementById('walk-road').offsetTop + 600, behavior: 'instant' })`);
    await sleep(900);
    const mid = await walker.run(`window.WalkRoad.debug().walker`);
    await walker.run(`scrollBy({ top: 500, behavior: 'instant' })`);
    await sleep(900);
    const moved = await walker.run(`window.WalkRoad.debug().walker`);
    ok(mid && moved && moved.y > mid.y + 300, 'the walker walks with the reader: ' + JSON.stringify([mid, moved]));
    const stampsBefore = await walker.run(`window.WalkRoad.debug().stamps`);
    await walker.run(`scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })`);
    await sleep(1500);
    const foot = await walker.run(`({ w: window.WalkRoad.debug().walker, stamps: window.WalkRoad.debug().stamps })`);
    ok(foot.stamps - stampsBefore <= 2, 'a jump to the foot inks every day without a stamp storm (review focus 3): ' + (foot.stamps - stampsBefore));
    ok(foot.w && foot.w.sitting && foot.w.bowed, 'and the walker sits at the foot and bows: ' + JSON.stringify(foot.w));
    await walker.close();
```

  Then run CHECK. Expected: green. Commit:

```bash
git add js/walk-road.js js/walk.js css/walk-road.css js/walk-road-page.test.js scripts/walk/check-road.mjs js/page-weight.test.js
git commit -m "feat(walk): the duck walks the road with the reader — seals stamp as the ink arrives, sacred places cross the stroke

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: Time and endings — gap notes, season kanji, the ending, the province wash, region names

**Files:**
- Modify: `js/walk-road.js` (`margins` with notes and season kanji, `ending()`, region runs → `onRegion`)
- Modify: `js/walk.js` (`washFor` via `R.regionTint`, the `onRegion` option)
- Modify: `walk.html` (`<div class="walk-wash" id="walk-wash" aria-hidden="true"></div>` first in `<body>`, as alive.html line 91 has it)
- Modify: `css/walk-road.css` (alive.css 228–254: time, region names, ending, wash)
- Create: `scripts/fixtures/walk/feed-first-day.json`; add a README line for it
- Modify: `js/walk-road-page.test.js`, `scripts/walk/check-road.mjs`

**Interfaces:**
- Consumes: `C.gapNote`, `C.numberWord` (Task 1); `R.regionTint` (Task 1); the walker's `bow` (Task 8).
- Produces: `WalkRoad.mount` accepts `o.onRegion(name|null)`. `debug()` adds `{ notes: number, ended: bool }`.

- [ ] **Step 1: Write the failing tests.** Append to `js/walk-road-page.test.js`, including the assertion moved here from Task 7:

```js
console.log('\n=== time passing, and the road\'s end ===\n');
ok(/C\.gapNote\(/.test(road) && /walk-road-gap/.test(road), 'between days with a gap, a quiet note of what passed');
ok(/SEASON_KANJI/.test(road) && /walk-road-season/.test(road) && /lang', 'ja'|lang: 'ja'/.test(road), 'where the season turns, its kanji faint beside the stroke');
ok(/function ending\(/.test(road) && /walk-road-ending-enso/.test(road) && /s\.walker\.bow\(\)|bow\(\)/.test(road.slice(road.indexOf('function ending('))), 'at the oldest day an ensō draws round 鴨, it stamps, and the walker bows');
ok(/R\.regionTint\(/.test(walk) && /walk-wash/.test(walk), 'the province the ink is crossing washes faintly over the page');
ok(/<div class="walk-wash" id="walk-wash" aria-hidden="true"><\/div>/.test(html), 'the wash is decoration');
ok(/\.walk-road-region \{[^}]*white-space: nowrap/.test(css), 'a region\'s name is one column, never wrapped');
ok(/minHeight = \(chars \* 100 \+ 60\)|min-height/.test(road), 'in a box at least as tall as the name');
ok(/@media \(prefers-reduced-motion: reduce\) \{[^}]*\.walk-road-gap \{ opacity: 1; \}/.test(css), 'with motion reduced the notes simply show');
ok(!/alive-|pduck|ProtoDuck|AliveSound/.test(road + css + html + walk + read('js/walk-opening.js') + read('css/walk.css') + read('js/walk-sky-life.js') + read('css/walk-duck.css') + read('js/walk-duck.js')), 'no prototype names remain anywhere');
```

  Check the region label's real class in `walk-road.js` first: `grep -n "region" js/walk-road.js`. Use that class in the nowrap assertion if it differs from `walk-road-region`.

- [ ] **Step 2: Run them to verify they fail.** Run `node js/walk-road-page.test.js | tail -3`. Expected: about 9 failures.

- [ ] **Step 3: Port into `js/walk-road.js`.**
  - Port `margins` (353–402): sites, crossbars, regions with nowrap and `height ≥ chars × 100 + 60`, notes, season kanji, and mist skipping noted gaps.
  - The prototype's local `gapNote` becomes `C.gapNote(newer, older)`. Check the argument order matches Task 1: the newer item first, which is the earlier anchor on the road, since the road runs newest to oldest down the page.
  - Port `ending` (468–482): the ensō centered on the origin's 鴨 glyph, with radius from `ENSO`.
  - **Polish:** size the ensō to the origin line's width, `Math.min(ENSO.r, originWidth / 2 - 8)`, measured once in `draw()`, never in `tick`. The walker's resting y at the foot is the ensō's center.
  - `tick` calls `ending(s)` once, `front >= s.H && !s.ended && !s.reduce`. Under reduced motion, draw the ensō already complete in `draw()`, with no animation.
  - Region runs → `s.onRegion(here)` in `tick`, as the prototype does. `here` is computed from cached `s.runs`.
  - `debug()` adds `notes` and `ended`.

- [ ] **Step 4: Port the wash into `js/walk.js` and `walk.html`.** Port page.js's `washFor`:

```js
  function washFor(region) {
    const wash = document.getElementById("walk-wash");
    if (!wash) return;
    const tint = window.WalkRoadCore.regionTint(region);
    if (!tint) { wash.style.opacity = "0"; return; }
    wash.style.backgroundColor = `rgba(${tint}, 0.08)`;
    wash.style.opacity = "1";
  }
```

  Pass `onRegion: washFor` with `walker: true` in the current road's mount. `walk.js` uses `const` and template strings, so match it. Add the wash div to `walk.html`.

- [ ] **Step 5: Port the CSS.** Port alive.css 228–254, renamed:
  - the gap note;
  - the season kanji at `opacity .07`;
  - region nowrap;
  - the ending;
  - the wash: `position: fixed; inset: 0; pointer-events: none; z-index: 0; transition: background-color 2.4s, opacity 2.4s;` with the transition inside the motion block.

  Port the reduced-motion line at 240.

- [ ] **Step 6: The one-day fixture.** Run:

```bash
node -e "const f=require('./scripts/fixtures/walk/feed-nakahechi.json'); f.entries=f.entries.slice(0,1); f.duck.daysOnRoute=1; require('fs').writeFileSync('scripts/fixtures/walk/feed-first-day.json', JSON.stringify(f, null, 2)+'\n');"
```

  Add a README line: "`feed-first-day.json` — feed-nakahechi.json with only its newest entry: a road of one day (review focus 4)."

- [ ] **Step 7: Write the CHECK for Review Focus 4, and run everything.** Append to `scripts/walk/check-road.mjs`:

```js
    console.log('\n=== a road of one day ===\n');
    const one = await page(c, base, '/walk.html?feed=/scripts/fixtures/walk/feed-first-day.json&at=2026-12-10T11:00:00%2B09:00', 1280, 800, false, { theme: 'light' });
    await one.run(`scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })`);
    await sleep(2200);
    const lone = await one.run(`({ errors: window.__errors || [], stations: document.querySelectorAll('#walk-road .walk-station').length, notes: window.WalkRoad.debug().notes, ended: window.WalkRoad.debug().ended, path: !!document.querySelector('#walk-path .walk-path-ink') })`);
    ok(lone.stations === 1 && lone.notes === 0 && lone.ended && lone.path && !lone.errors.length, 'one day: one station, no notes, the ending drawn, the path joined, nothing thrown: ' + JSON.stringify(lone));
    await one.close();
```

  `window.__errors` must be collected. If `page()` doesn't already install an error collector, add one in `page()`: `Page.addScriptToEvaluateOnNewDocument` with `window.__errors = []; addEventListener('error', e => __errors.push(String(e.message)));`. Read `page()` first; shoot.mjs already does this and can be copied.

  Then run `node js/walk-road-page.test.js | tail -1`, WALK, CHECK and FULL. Expected: all green. Raise the ratchet if needed.

- [ ] **Step 8: Commit.**

```bash
git add js/walk-road.js js/walk.js walk.html css/walk-road.css scripts/fixtures/walk/feed-first-day.json scripts/fixtures/walk/README.md js/walk-road-page.test.js scripts/walk/check-road.mjs js/page-weight.test.js
git commit -m "feat(walk): what passed between days, the season's kanji, an ensō where the road began, the province's wash

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 10: Polish, the camera read, frame time

**Files:**
- Modify: whatever the read finds, for each finding: a test first where it is behavioral, a shot where it is visual.
- Modify: `scripts/walk/shoot.mjs` (the matrix), `docs/superpowers/specs/2026-12-17-walk-alive-design.md` (status line)
- Modify: memory `walk_emaki.md` (status)

**Interfaces:** none new.

- [ ] **Step 1: The matrix.** Extend shoot's SHOTS to cover:
  - every hour (dawn, day, golden, dusk, night) × theme (light, dark, star) × phone (390×844) and laptop (1280×800): 30 shots;
  - arrival frames at 0.5, 1.5 and 3 s (night, light);
  - road top, middle and foot (Kumano, Shikoku);
  - the ending;
  - reduced motion (hero and road);
  - frame timing for the hero idle and the long-road scroll, laptop and phone at 4×.

  Use the existing `--only` filter for re-runs. Run `node scripts/walk/shoot.mjs "$SCRATCH/final"`.

- [ ] **Step 2: Read every shot.** Open each image with the Read tool. For each, check:
  - text contrast (the contrast test covers the tokens; the shots catch overlaps);
  - the ridges visible but quiet;
  - nothing sitting on the words;
  - the duck legible at 96 and 128 px, its lantern visible at dusk and night;
  - the path continuous from the duck into the road;
  - the region names whole.

  Record each finding as a one-line list in the ledger. Fix them all. Re-shoot only the affected `--only` names.

- [ ] **Step 3: The spec's polish targets.** Confirm each, with a shot or a test:
  - the walker's alternating steps and lean (Task 8) and the pause before it sits;
  - the ending's ensō centered and sized on phone and laptop, with the walker settled inside it (Task 9);
  - the duck at 52 px: render `WalkDuck.create()` into a 52 px box in a shoot fixture page, or shoot the walker, which is about 52 px;
  - keyboard: Tab from the top reaches the duck link, then Listen, each with a visible ring. Shoot with focus forced, `el.focus()`, then capture.

- [ ] **Step 4: Frame time.** Read the timing shots. Expected: hero and road p95 ≤ 20 ms laptop, ≤ 50 ms phone 4×. If over budget, profile one frame (Performance trace via CDP in shoot, or Chrome DevTools if available), fix the hottest cost, and re-time.

- [ ] **Step 5: Run everything.** Run FULL, then CHECK, and `git status` for strays. Expected: `full-done` only, CHECK green, a clean tree apart from intended files.

- [ ] **Step 6: Commit the polish.** Set the spec's status line to `**Status:** Built on feat/walk-road (PR #49)`, then:

```bash
git add -A -- js css walk.html scripts docs
git commit -m "fix(walk): the alive round's polish — every hour in every theme read, frame time held

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

  Then the executing skill's final whole-branch review and fix pass. Then push to `feat/walk-road`; PR #49 updates. Never merge.

---

## Self-review notes

- **Spec coverage:**
  - Theme model: Task 2.
  - Drawn duck and link: Task 3.
  - Arrival, haze, mist parting, lights, note and depth: Task 4.
  - Wind, rare events, peeks, warm motes and tap rings: Task 5.
  - Listen: Task 6.
  - Path from the duck, ribbon and bead: Task 7. Bleeding where it rained is kept from production's `walk-road-bleed` inside the ribbon tiles.
  - Walker, ceremony, write-in, jumps and crossbars: Task 8.
  - Gap notes, season kanji, ending, wash and region fix: Task 9.
  - Polish targets, camera, frame time and keyboard: Task 10.
  - Canvas density and seeded sky: kept by Task 5's anchors.
  - The iPhone pass is owed by the user, outside this plan.
- **Carried over unchanged:** stations, rest ensō and steps, shelf, place-keeping and stale-feed rules are untouched. Their tests (road-page, check-road) run in every task.
- **Known judgment calls:**
  - The "no prototype names" assertion lives in Task 9.
  - The halo is CSS-placed, where the prototype measured it.
  - The waddle runs from the life loop, where the prototype had its own loop.
  - `gapNote`, `numberWord` and `sunAltAz` live in `walk-core.js`, beside `seasonOf` and `sunAltitude` which they use.
