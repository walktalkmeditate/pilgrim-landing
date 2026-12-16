# /walk hand-scroll — Plan 1: the bake, the core and the opening

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bake every road's scroll data from open-pilgrimages, and give `/walk` its new opening: the duck where it is right now, under its own sky, reached through a door from the homepage's horizon-duck.

**Architecture:** A hand-run Node bake (`scripts/walk/`) turns open-pilgrimages tracks plus OpenTopoData elevations into committed JSON files under `assets/walk/scrolls/`. A pure core (`js/walk-core.js`) decides the sky, pose, weather and opening line from the feed, the scroll file and the astronomy in `js/sunpath-math.js`; a thin DOM layer (`js/walk-opening.js`) writes that into a new full-screen `.walk-opening` above today's journal. Cross-document view transitions carry the duck in from the homepage.

**Tech Stack:** Static HTML/CSS/JS (no build step, no npm dependencies), Node 26 for scripts and tests (`node file.test.js`, the repo's own `ok`/`eq` harness), headless Chrome over the DevTools protocol for screenshots.

**Spec:** `docs/superpowers/specs/2026-12-16-walk-emaki-design.md`. This plan covers the spec's Stages 1 and 2. Plan 2 (the unroll, Stage 3) and Plan 3 (the shelf, Stage 4) are written after this one lands.

**Deviations from the spec, decided while planning (tell the user in the hand-off):**
- The km layout and colophon functions move to Plan 2, so they arrive with the drawing code that first uses them.
- Profile points carry their position: `[km, m, lon, lat]`, not `[km, m]`. Plan 2 can then place a day by its coordinates if the duck's km and the track's ever disagree (Shikoku's snapshot route is the duck's own).
- Sacred sites are always placed by projecting them onto the track. open-pilgrimages' `kmFromStart` for Kumano's oji are rounded guidebook figures (Chikatsuyu-oji: 17 listed, 12.9 on the track, 12.6 in the duck's stages); projection keeps sites and days on one scale.
- The opening waits for the small same-origin scroll file before painting, so the hour is in the first paint instead of arriving a moment later (and announcing twice).
- The companions table lives in `scripts/walk/roads.json` beside each road's site kinds, instead of a separate `companions.json`: both are per-pilgrimage choices about what the scroll draws.

## Global Constraints

- Repos: change `pilgrim-landing` only. Read `../open-pilgrimages` and the duck's feed; never edit `rubberduck-walk` or `open-pilgrimages`.
- No new runtime network requests except same-origin `assets/walk/scrolls/<route>.json`. The feed stays on jsDelivr. No third-party scripts.
- `css/styles.css` and `js/main.js` are shared by many pages: put nothing page-specific there.
- Every page-weight increase is written into `js/page-weight.test.js` in the same diff, with the reason beside the number.
- Reduced motion: no animation and no view transition.
- Pinned/stacked logic is Plan 2's; this plan keeps today's journal below the opening untouched apart from the header fix and the removals listed in Task 8.
- Copy: American English. The opening line's phrasing must be signed off by the user before the branch is called done (Task 11).
- Comments explain why, never what. No commented-out code.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never `--no-verify`; the pre-commit hook runs the metadata and permalink validators.
- Tests are plain Node files run one by one; each must print `N passed, 0 failed`.

## Review Focus

1. **A stale feed** (`generatedAt` 10+ days old) must not show a confident "11 at night at X": the line falls back to "the duck is resting elsewhere". Pinned in Task 6 (`openingState` stale test).
2. **A road with no scroll file** (the duck picks a road added to open-pilgrimages after this bake) must still paint: the line drops the hour ("At X. …") and nothing throws. Pinned in Task 6 (scroll `null` test) and Task 7 (the `route` shot).
3. **No entries yet on the current road** (departure morning before the day's entry) must paint with no offering, default weather and a pose from the mode. Pinned in Task 6.
4. **Daylight saving on European roads**: the hour must follow the zone's real offset in summer and winter. Pinned in Task 6 (`localHour` Madrid tests).
5. **Text on every sky in every theme** must stay readable (AA). Pinned in Task 8 (`js/walk-opening-contrast.test.js`).

---

### Task 1: Scroll geometry core

**Files:**
- Create: `scripts/walk/scroll-core.mjs`
- Test: `scripts/walk/scroll-core.test.mjs`

**Interfaces:**
- Produces (all exported from `scripts/walk/scroll-core.mjs`):
  - `STEP_KM = 1`, `SITE_SNAP_KM = 0.5`
  - `round(v: number, digits: number): number`
  - `haversineKm(a: [lon, lat], b: [lon, lat]): number`
  - `cumulativeKm(coords: [lon, lat][]): number[]` — same length as `coords`, starts at 0
  - `resample(coords, cum, stepKm): [trackKm, lon, lat][]` — every `stepKm` from 0, plus the end
  - `nearestKm(coords, cum, point: [lon, lat, ...], maxOffKm): number | null` — track km of the nearest vertex, or null if farther than `maxOffKm`
  - `profileFrom(samples, heights: number[], scale): [km, m, lon, lat][]` — km scaled and rounded to 0.1, m rounded, lon/lat to 4 places
  - `pickSites(features, rule: { kinds: string[], numbered?: boolean }, coords, cum, scale): { km, name, kind, ja?, n? }[]` — sorted by km
  - `zonesFor(stages: { index, distanceKm }[], zoneOf: (index) => string): [fromKm, tz][]` — throws when a stage has no zone
  - `joinLegs(legs: { km, profile, sites, zones }[]): { km, profile, sites, zones }`

- [ ] **Step 1: Write the failing test**

Create `scripts/walk/scroll-core.test.mjs`:

```js
// Run via: node scripts/walk/scroll-core.test.mjs
import {
  STEP_KM, SITE_SNAP_KM, round, haversineKm, cumulativeKm, resample, nearestKm,
  profileFrom, pickSites, zonesFor, joinLegs,
} from './scroll-core.mjs';

let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };
const eq = (a, b, l) => ok(JSON.stringify(a) === JSON.stringify(b), l + '  (' + JSON.stringify(a) + ' vs ' + JSON.stringify(b) + ')');
const near = (a, b, tol, l) => ok(Math.abs(a - b) <= tol, l + '  (' + a + ' vs ' + b + ')');

// A straight track along the equator: 0.01° of longitude is 1.11195 km.
const track = [[0, 0], [0.01, 0], [0.02, 0], [0.03, 0]];
const cum = cumulativeKm(track);

console.log('\n=== distance ===\n');
ok(STEP_KM === 1 && SITE_SNAP_KM === 0.5, 'constants');
near(haversineKm([0, 0], [0.01, 0]), 1.11195, 1e-4, '0.01° at the equator');
eq(cum.length, 4, 'one cumulative km per vertex');
near(cum[3], 3.33585, 1e-4, 'cumulative total');
eq(round(1.25, 1), 1.3, 'round');

console.log('\n=== resample ===\n');
const samples = resample(track, cum, 1);
eq(samples.map((s) => round(s[0], 4)), [0, 1, 2, 3, 3.3359], 'every km from 0, then the end');
near(samples[1][1], 0.0089932, 1e-6, 'interpolated longitude at km 1');
eq(samples[samples.length - 1].slice(1), [0.03, 0], 'ends on the last vertex');
eq(resample([[5, 5]], [0], 1), [[0, 5, 5]], 'a one-point track is one sample');

console.log('\n=== profileFrom ===\n');
const scale = 3 / cum[3];
const profile = profileFrom(samples, [10.4, 20.6, 30, 40, 51], scale);
eq(profile.map((p) => p[0]), [0, 0.9, 1.8, 2.7, 3], 'km scaled to the stage total and rounded');
eq(profile.map((p) => p[1]), [10, 21, 30, 40, 51], 'elevation rounded to whole meters');
eq(profile[1].slice(2), [0.009, 0], 'position rounded to 4 places');

console.log('\n=== nearestKm ===\n');
near(nearestKm(track, cum, [0.0201, 0.001], 0.5), cum[2], 1e-9, 'a point 0.11 km off snaps to the nearest vertex');
eq(nearestKm(track, cum, [0.02, 0.01], 0.5), null, 'a point 1.1 km off is not on the road');

console.log('\n=== pickSites ===\n');
const site = (lon, lat, props) => ({ geometry: { coordinates: [lon, lat, 100] }, properties: Object.assign({ type: 'sacred_site' }, props) });
const features = [
  site(0.03, 0, { name: 'Far End', subtype: 'temple', templeNumber: 2, nameLocalized: { ja: '終' } }),
  site(0, 0, { name: 'Start', subtype: 'temple', templeNumber: 1 }),
  site(0.01, 0, { name: 'Unnumbered', subtype: 'temple' }),
  site(0.02, 0, { name: 'A Church', subtype: 'church', templeNumber: 9 }),
  site(0.02, 0.05, { name: 'Off Road', subtype: 'temple', templeNumber: 3 }),
  { geometry: { coordinates: [0.01, 0] }, properties: { type: 'supply', subtype: 'temple', name: 'Shop' } },
];
eq(pickSites(features, { kinds: ['temple'], numbered: true }, track, cum, scale), [
  { km: 0, name: 'Start', kind: 'temple', n: 1 },
  { km: 3, name: 'Far End', kind: 'temple', ja: '終', n: 2 },
], 'numbered temples on the road, by km, with kanji and number');
eq(pickSites(features, { kinds: ['temple'] }, track, cum, scale).map((s) => s.name), ['Start', 'Unnumbered', 'Far End'],
  'without numbered, unnumbered temples stay');

console.log('\n=== zonesFor ===\n');
const stages = [{ index: 0, distanceKm: 10 }, { index: 1, distanceKm: 5 }, { index: 2, distanceKm: 7.25 }];
eq(zonesFor(stages, (i) => (i < 2 ? 'Europe/Lisbon' : 'Europe/Madrid')), [[0, 'Europe/Lisbon'], [15, 'Europe/Madrid']], 'a zone starts where its first stage starts');
eq(zonesFor(stages, () => 'Asia/Tokyo'), [[0, 'Asia/Tokyo']], 'one zone for a road in one zone');
let threw = false;
try { zonesFor(stages, () => undefined); } catch (e) { threw = /stage 0/.test(e.message); }
ok(threw, 'a stage with no zone fails loudly');

console.log('\n=== joinLegs ===\n');
const legA = { km: 3, profile: [[0, 1, 0, 0], [1, 2, 0, 0], [2, 3, 0, 0], [3, 4, 0, 0]], sites: [{ km: 3, name: 'Gate', kind: 'temple', n: 23 }], zones: [[0, 'Asia/Tokyo']] };
const legB = { km: 2, profile: [[0, 4, 0, 0], [1, 5, 0, 0], [2, 6, 0, 0]], sites: [{ km: 0, name: 'Gate', kind: 'temple', n: 23 }, { km: 1.5, name: 'Pine', kind: 'temple', n: 24 }], zones: [[0, 'Asia/Tokyo']] };
const joined = joinLegs([legA, legB]);
eq(joined.km, 5, 'legs add up');
eq(joined.profile.map((p) => p[0]), [0, 1, 2, 3, 4, 5], 'a leg starts where the last ended: no repeated km');
eq(joined.sites, [{ km: 3, name: 'Gate', kind: 'temple', n: 23 }, { km: 4.5, name: 'Pine', kind: 'temple', n: 24 }], 'a site shared at the seam appears once');
eq(joined.zones, [[0, 'Asia/Tokyo']], 'zones merge');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node scripts/walk/scroll-core.test.mjs`
Expected: FAIL with `Cannot find module` for `scroll-core.mjs`.

- [ ] **Step 3: Write the implementation**

Create `scripts/walk/scroll-core.mjs`:

```js
// The /walk scroll bake's pure geometry. A road's track becomes an elevation
// profile on the duck's km scale (the stage distances, which the duck's own
// kmFromStart uses), its sacred sites snap onto the track, and a pilgrimage
// walked in legs joins into one scroll. No IO: bake-scrolls.mjs feeds it.

const R_KM = 6371.0088;
export const STEP_KM = 1;
// open-pilgrimages lists some sites off the track (Kumano's Nachi and
// Hayatama, 20+ km away); those belong to the duck's closure legs, not here.
export const SITE_SNAP_KM = 0.5;

const rad = (d) => (d * Math.PI) / 180;

export function round(v, digits) {
  const k = 10 ** digits;
  return Math.round(v * k) / k;
}

export function haversineKm(a, b) {
  const dLat = rad(b[1] - a[1]);
  const dLon = rad(b[0] - a[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 2 * R_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function cumulativeKm(coords) {
  const out = [0];
  for (let i = 1; i < coords.length; i++) out.push(out[i - 1] + haversineKm(coords[i - 1], coords[i]));
  return out;
}

export function resample(coords, cum, stepKm) {
  const total = cum[cum.length - 1];
  const out = [];
  let j = 0;
  for (let i = 0; i * stepKm < total; i++) {
    const km = i * stepKm;
    while (cum[j + 1] < km) j++;
    const span = cum[j + 1] - cum[j];
    const t = span > 0 ? (km - cum[j]) / span : 0;
    out.push([km, coords[j][0] + t * (coords[j + 1][0] - coords[j][0]), coords[j][1] + t * (coords[j + 1][1] - coords[j][1])]);
  }
  const last = coords[coords.length - 1];
  out.push([total, last[0], last[1]]);
  return out;
}

export function nearestKm(coords, cum, point, maxOffKm) {
  let best = Infinity;
  let at = -1;
  for (let i = 0; i < coords.length; i++) {
    const d = haversineKm(point, coords[i]);
    if (d < best) { best = d; at = i; }
  }
  return best <= maxOffKm ? cum[at] : null;
}

export function profileFrom(samples, heights, scale) {
  return samples.map((s, i) => [round(s[0] * scale, 1), Math.round(heights[i]), round(s[1], 4), round(s[2], 4)]);
}

export function pickSites(features, rule, coords, cum, scale) {
  const sites = [];
  for (const f of features) {
    const p = f.properties || {};
    if (p.type !== 'sacred_site' || !rule.kinds.includes(p.subtype)) continue;
    if (rule.numbered && typeof p.templeNumber !== 'number') continue;
    const along = nearestKm(coords, cum, f.geometry.coordinates, SITE_SNAP_KM);
    if (along === null) continue;
    const site = { km: round(along * scale, 1), name: p.name, kind: p.subtype };
    const ja = p.nameLocalized && p.nameLocalized.ja;
    if (ja) site.ja = ja;
    if (typeof p.templeNumber === 'number') site.n = p.templeNumber;
    sites.push(site);
  }
  return sites.sort((a, b) => a.km - b.km);
}

export function zonesFor(stages, zoneOf) {
  const zones = [];
  let km = 0;
  for (const stage of stages) {
    const tz = zoneOf(stage.index);
    if (!tz) throw new Error('no time zone for stage ' + stage.index);
    if (!zones.length || zones[zones.length - 1][1] !== tz) zones.push([round(km, 1), tz]);
    km += stage.distanceKm;
  }
  return zones;
}

export function joinLegs(legs) {
  const out = { km: 0, profile: [], sites: [], zones: [] };
  for (const leg of legs) {
    const offset = out.km;
    const shift = (km) => round(km + offset, 1);
    leg.profile.forEach((p, i) => {
      if (i === 0 && out.profile.length) return;
      out.profile.push([shift(p[0]), p[1], p[2], p[3]]);
    });
    for (const s of leg.sites) {
      const km = shift(s.km);
      const last = out.sites[out.sites.length - 1];
      if (last && last.name === s.name && Math.abs(last.km - km) < 1) continue;
      out.sites.push(Object.assign({}, s, { km }));
    }
    for (const [from, tz] of leg.zones) {
      if (!out.zones.length || out.zones[out.zones.length - 1][1] !== tz) out.zones.push([shift(from), tz]);
    }
    out.km = shift(leg.km);
  }
  return out;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node scripts/walk/scroll-core.test.mjs`
Expected: `NN passed, 0 failed`.

- [ ] **Step 5: Commit**

```bash
git add scripts/walk/scroll-core.mjs scripts/walk/scroll-core.test.mjs
git commit -m "feat(walk): the scroll bake's geometry — profile, sites, zones, legs

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Elevation reader with a cache

**Files:**
- Create: `scripts/walk/elevation.mjs`
- Test: `scripts/walk/elevation.test.mjs`

**Interfaces:**
- Produces (exported from `scripts/walk/elevation.mjs`):
  - `BASE = 'https://api.opentopodata.org/v1'`, `BATCH = 100`, `DELAY_MS = 1000`, `DATASETS: Set<string>` (`srtm30m`, `eudem25m`)
  - `keyOf(point: [lon, lat]): string` — `"lat,lon"` to 5 places, the form OpenTopoData's `locations` takes
  - `elevations(points: [lon, lat][], { dataset, cache, fetchJson, sleep }): Promise<number[]>` — `cache` is a plain object `{ [dataset]: { [key]: number | null } }`, mutated in place; `fetchJson(url)` returns parsed JSON; `sleep(ms)` waits. Sleeps `DELAY_MS` before every request.
  - `fillVoids(values: (number | null)[]): number[]` — linear between known neighbors, nearest at the ends; throws when nothing is known

- [ ] **Step 1: Write the failing test**

Create `scripts/walk/elevation.test.mjs`:

```js
// Run via: node scripts/walk/elevation.test.mjs
import { BASE, BATCH, DELAY_MS, DATASETS, keyOf, elevations, fillVoids } from './elevation.mjs';

let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };
const eq = (a, b, l) => ok(JSON.stringify(a) === JSON.stringify(b), l + '  (' + JSON.stringify(a) + ' vs ' + JSON.stringify(b) + ')');

function fakeServer(elevationOf) {
  const urls = [];
  const fetchJson = async (url) => {
    urls.push(url);
    const keys = decodeURIComponent(url.split('locations=')[1]).split('|');
    return { status: 'OK', results: keys.map((k) => ({ elevation: elevationOf(k) })) };
  };
  return { urls, fetchJson };
}

console.log('\n=== limits ===\n');
ok(BASE === 'https://api.opentopodata.org/v1' && BATCH === 100 && DELAY_MS === 1000, 'OpenTopoData public limits');
ok(DATASETS.has('srtm30m') && DATASETS.has('eudem25m') && DATASETS.size === 2, 'the two datasets open-pilgrimages allows');
eq(keyOf([135.5, 33.25]), '33.25000,135.50000', 'lat,lon to five places');

console.log('\n=== elevations ===\n');
const points = Array.from({ length: 250 }, (_, i) => [135 + i / 1000, 33]);
const server = fakeServer(() => 42);
const slept = [];
const cache = {};
const got = await elevations(points, { dataset: 'srtm30m', cache, fetchJson: server.fetchJson, sleep: async (ms) => { slept.push(ms); } });
eq(got.length, 250, 'one reading per point');
eq(server.urls.length, 3, '250 points ask in three batches');
eq(slept, [1000, 1000, 1000], 'one second before every request');
ok(server.urls.every((u) => u.startsWith(BASE + '/srtm30m?locations=')), 'asks the requested dataset');
ok(Object.keys(cache.srtm30m).length === 250, 'every reading is cached');

const again = fakeServer(() => 7);
await elevations(points.slice(0, 10).concat([[140, 35]]), { dataset: 'srtm30m', cache, fetchJson: again.fetchJson, sleep: async () => {} });
eq(again.urls.length, 1, 'a rerun asks only for points it has not seen');
ok(again.urls[0].endsWith('locations=' + encodeURIComponent('35.00000,140.00000')) || again.urls[0].endsWith('locations=35.00000,140.00000'), 'and only for those points');

const voids = fakeServer((k) => (k.startsWith('33.00000,135.001') ? null : 100));
const filled = await elevations([[135.0, 33], [135.001, 33], [135.002, 33]], { dataset: 'eudem25m', cache: {}, fetchJson: voids.fetchJson, sleep: async () => {} });
eq(filled, [100, 100, 100], 'a void is filled from its neighbors');

let refused = false;
try { await elevations(points, { dataset: 'mapbox', cache: {}, fetchJson: server.fetchJson, sleep: async () => {} }); } catch (e) { refused = /mapbox/.test(e.message); }
ok(refused, 'an unlisted dataset is refused, not passed through');

let failedLoudly = false;
try {
  await elevations([[1, 1]], { dataset: 'srtm30m', cache: {}, fetchJson: async () => ({ status: 'INVALID_REQUEST', error: 'too many' }), sleep: async () => {} });
} catch (e) { failedLoudly = /INVALID_REQUEST/.test(e.message); }
ok(failedLoudly, 'a refused request fails with the server status');

console.log('\n=== fillVoids ===\n');
eq(fillVoids([null, 10, null, 30, null]), [10, 10, 20, 30, 30], 'linear inside, nearest at the ends');
eq(fillVoids([5]), [5], 'nothing to fill');
let empty = false;
try { fillVoids([null, null]); } catch (e) { empty = /no elevation/.test(e.message); }
ok(empty, 'no readings at all fails loudly');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node scripts/walk/elevation.test.mjs`
Expected: FAIL with `Cannot find module` for `elevation.mjs`.

- [ ] **Step 3: Write the implementation**

Create `scripts/walk/elevation.mjs`:

```js
// Elevations for the /walk scroll bake, from the source open-pilgrimages
// itself uses (scripts/fetch-elevation.ts there): OpenTopoData's public
// instance, SRTM 30 m (public domain) unless a section declares EU-DEM.
// Its published limits are 100 locations per request, one request a second
// and 1,000 a day; every reading is cached so a rerun asks only for points
// it has never seen.

export const BASE = 'https://api.opentopodata.org/v1';
export const BATCH = 100;
export const DELAY_MS = 1000;
export const DATASETS = new Set(['srtm30m', 'eudem25m']);

export const keyOf = ([lon, lat]) => lat.toFixed(5) + ',' + lon.toFixed(5);

export async function elevations(points, { dataset, cache, fetchJson, sleep }) {
  if (!DATASETS.has(dataset)) throw new Error('unknown elevation dataset ' + JSON.stringify(dataset));
  const bucket = cache[dataset] || (cache[dataset] = {});
  const missing = [...new Set(points.map(keyOf))].filter((k) => !(k in bucket));
  for (let i = 0; i < missing.length; i += BATCH) {
    const batch = missing.slice(i, i + BATCH);
    await sleep(DELAY_MS);
    const body = await fetchJson(BASE + '/' + dataset + '?locations=' + batch.join('|'));
    if (!body || body.status !== 'OK' || !Array.isArray(body.results) || body.results.length !== batch.length) {
      throw new Error('OpenTopoData ' + dataset + ' answered ' + JSON.stringify(body && (body.status || body.error)) + ' for ' + batch.length + ' points');
    }
    batch.forEach((k, j) => { bucket[k] = body.results[j].elevation; });
  }
  return fillVoids(points.map((p) => bucket[keyOf(p)]));
}

const isReading = (v) => typeof v === 'number' && Number.isFinite(v);

export function fillVoids(values) {
  const known = [];
  values.forEach((v, i) => { if (isReading(v)) known.push(i); });
  if (!known.length) throw new Error('no elevation readings at all');
  return values.map((v, i) => {
    if (isReading(v)) return v;
    const after = known.find((k) => k > i);
    let before;
    for (const k of known) { if (k < i) before = k; else break; }
    if (before === undefined) return values[after];
    if (after === undefined) return values[before];
    return values[before] + ((i - before) / (after - before)) * (values[after] - values[before]);
  });
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node scripts/walk/elevation.test.mjs`
Expected: `NN passed, 0 failed`.

- [ ] **Step 5: Commit**

```bash
git add scripts/walk/elevation.mjs scripts/walk/elevation.test.mjs
git commit -m "feat(walk): read the scroll's elevations from SRTM, cached, within the public limits

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: The bake

**Files:**
- Create: `scripts/walk/bake-scrolls.mjs`, `scripts/walk/roads.json`
- Modify: `scripts/bake-daylight-routes` (export `getStageTz`), `.gitignore` (add `.cache/`)
- Test: `scripts/walk/bake-scrolls.test.mjs`

**Interfaces:**
- Consumes: everything Task 1 and Task 2 export.
- Produces:
  - `readTrack(dir): [lon, lat][] | null` — `route.main.geojson`'s single LineString, else `route.geojson`'s single feature with `properties.type === 'main'`, else null
  - `bakeAll({ opRoot, roads, elevate, zoneOf, log }): Promise<{ files: { [id]: Scroll }, skipped: { id, reason }[] }>` where `elevate(points, dataset) → Promise<number[]>` and `zoneOf(sectionId, pilgrimageId, stageIndex) → string | undefined`
  - The scroll file shape every later task reads:
    ```json
    { "id": "kumano-kodo-nakahechi", "route": "Nakahechi", "name": "Kumano Kodō", "nameJa": "熊野古道",
      "companion": "yatagarasu", "source": "open-pilgrimages v1.13.1", "km": 36,
      "profile": [[0, 100, 135.5037, 33.7755]], "sites": [{ "km": 0, "name": "Takijiri-oji", "kind": "oji", "ja": "滝尻王子" }],
      "zones": [[0, "Asia/Tokyo"]] }
    ```
  - `scripts/bake-daylight-routes` additionally exports `getStageTz(routeId, stageIndex)`.

- [ ] **Step 1: Export the daylight bake's zone lookup**

In `scripts/bake-daylight-routes`, the `module.exports` block (around line 526) gains one entry:

```js
module.exports = {
  ROUTE_IDS: ROUTE_IDS,
  ROUTE_TZ: ROUTE_TZ,
  getStageTz: getStageTz,
  bakeRoute: bakeRoute,
  buildRouteMeta: buildRouteMeta,
  parseOnly: parseOnly,
  decimate: decimate
};
```

Run: `node scripts/bake-daylight-routes.test.js`
Expected: `28 passed, 0 failed` (unchanged).

- [ ] **Step 2: Write the roads table**

Create `scripts/walk/roads.json`. Keys are open-pilgrimages pilgrimage ids. `kinds` are the `sacred_site` subtypes drawn on the scroll; `numbered` keeps only sites with a `templeNumber` (Shikoku's data tags many shrines "church"); `companion.practice` must name an entry in the road's `metadata.cultural.practices`.

```json
{
  "camino-de-santiago": { "kinds": ["cathedral", "church", "cross", "wayside_cross"] },
  "kumano-kodo": { "kinds": ["oji", "taisha", "shrine", "waterfall"], "companion": { "id": "yatagarasu", "practice": "Yatagarasu" } },
  "shikoku-88": { "kinds": ["temple"], "numbered": true, "companion": { "id": "dogyo-ninin", "practice": "Dōgyō Ninin" } },
  "st-olav-ways": { "kinds": ["cathedral", "church", "stave_church", "church_ruins", "chapel"] }
}
```

- [ ] **Step 3: Write the failing test**

Create `scripts/walk/bake-scrolls.test.mjs`. It builds a small open-pilgrimages tree in a temp folder (one alternatives pilgrimage with a stub, one legs pilgrimage) and fakes elevation and zones.

```js
// Run via: node scripts/walk/bake-scrolls.test.mjs
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { readTrack, bakeAll } from './bake-scrolls.mjs';

let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };
const eq = (a, b, l) => ok(JSON.stringify(a) === JSON.stringify(b), l + '  (' + JSON.stringify(a) + ' vs ' + JSON.stringify(b) + ')');

const root = mkdtempSync(join(tmpdir(), 'walk-bake-'));
const put = (rel, data) => { const p = join(root, rel); mkdirSync(join(p, '..'), { recursive: true }); writeFileSync(p, JSON.stringify(data)); };
const line = (coords, props) => ({ type: 'Feature', properties: props || {}, geometry: { type: 'LineString', coordinates: coords } });
const site = (lon, lat, props) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat, 50] }, properties: Object.assign({ type: 'sacred_site' }, props) });

put('index.json', { release: 'v9.9.9', pilgrimages: [
  { id: 'alt', kind: 'alternatives', name: { en: 'Alt Way', ja: '代道' }, sections: ['alt-a', 'alt-stub'] },
  { id: 'legs', kind: 'legs', name: { en: 'Leg Way' }, sections: ['leg-1', 'leg-2'] },
] });
put('routes/alt-a/route.main.geojson', { type: 'FeatureCollection', features: [line([[0, 0], [0.01, 0], [0.02, 0], [0.03, 0]], { type: 'main' })] });
put('routes/alt-a/stages.json', { stages: [{ index: 0, distanceKm: 3 }] });
put('routes/alt-a/metadata.json', { name: { en: 'Alt A' }, cultural: { practices: [{ name: { en: 'Crow' } }] } });
put('routes/alt-a/waypoints.geojson', { features: [
  site(0.0101, 0.0005, { name: 'Gate', subtype: 'oji', nameLocalized: { ja: '門' } }),
  site(0.02, 0, { name: 'A Church', subtype: 'church' }),
  site(0.02, 0.05, { name: 'Off Road', subtype: 'oji' }),
] });
put('routes/alt-stub/metadata.json', { name: { en: 'Stub' } });
put('routes/leg-1/route.geojson', { features: [line([[0, 0], [0.01, 0], [0.02, 0]], { type: 'main' }), line([[9, 9], [9.1, 9]], { type: 'variant' })] });
put('routes/leg-1/stages.json', { stages: [{ index: 0, distanceKm: 2 }] });
put('routes/leg-1/metadata.json', { name: { en: 'Leg 1' }, overview: { elevationRange: { dataset: 'eudem25m' } } });
put('routes/leg-1/waypoints.geojson', { features: [site(0, 0, { name: 'One', subtype: 'temple', templeNumber: 1 })] });
put('routes/leg-2/route.main.geojson', { features: [line([[0.02, 0], [0.03, 0], [0.04, 0]])] });
put('routes/leg-2/stages.json', { stages: [{ index: 0, distanceKm: 2 }] });
put('routes/leg-2/metadata.json', { name: { en: 'Leg 2' } });
put('routes/leg-2/waypoints.geojson', { features: [site(0.04, 0, { name: 'Two', subtype: 'temple', templeNumber: 2 })] });
put('routes/multi/route.geojson', { features: [line([[0, 0], [1, 0]], { type: 'main' }), line([[1, 0], [2, 0]], { type: 'main' })] });

const roads = { alt: { kinds: ['oji'], companion: { id: 'crow', practice: 'Crow' } }, legs: { kinds: ['temple'], numbered: true } };
const datasets = [];
const elevate = async (points, dataset) => { datasets.push(dataset); return points.map((_, i) => 100 + i); };
const zoneOf = () => 'Asia/Tokyo';
const logs = [];

console.log('\n=== readTrack ===\n');
eq(readTrack(join(root, 'routes/leg-1')), [[0, 0], [0.01, 0], [0.02, 0]], 'route.geojson: the one main line, variants ignored');
eq(readTrack(join(root, 'routes/multi')), null, 'two main lines and no route.main.geojson: no track');
eq(readTrack(join(root, 'routes/alt-stub')), null, 'a stub has no track');

console.log('\n=== bakeAll ===\n');
const { files, skipped } = await bakeAll({ opRoot: root, roads, elevate, zoneOf, log: (m) => logs.push(m) });
eq(Object.keys(files).sort(), ['alt-a', 'leg-1', 'leg-2', 'legs'], 'every section with a track, and the legs pilgrimage');
eq(skipped.map((s) => s.id), ['alt-stub'], 'the stub is skipped');
ok(/track/.test(skipped[0].reason), 'with a reason');
const a = files['alt-a'];
eq([a.id, a.route, a.name, a.nameJa, a.companion, a.source, a.km], ['alt-a', 'Alt A', 'Alt Way', '代道', 'crow', 'open-pilgrimages v9.9.9', 3], 'names, companion, source and km');
eq(a.profile[0], [0, 100, 0, 0], 'the profile starts at km 0 with the first reading');
eq(a.profile[a.profile.length - 1][0], 3, 'and ends at the stage total');
eq(a.sites, [{ km: 1, name: 'Gate', kind: 'oji', ja: '門' }], 'only listed kinds near the road, projected');
eq(a.zones, [[0, 'Asia/Tokyo']], 'zones');
eq(datasets, ['srtm30m', 'eudem25m', 'srtm30m'], 'SRTM unless the section declares another dataset');
const legs = files.legs;
eq([legs.id, legs.name, legs.companion, legs.km], ['legs', 'Leg Way', null, 4], 'legs join into one scroll');
eq(legs.sites.map((s) => [s.km, s.n]), [[0, 1], [4, 2]], 'with every leg\'s sites on one scale');
ok(legs.profile.every((p, i) => i === 0 || p[0] > legs.profile[i - 1][0]), 'km strictly increasing across the seam');

console.log('\n=== loud failures ===\n');
let noRoad = false;
try { await bakeAll({ opRoot: root, roads: { alt: roads.alt }, elevate, zoneOf, log: () => {} }); } catch (e) { noRoad = /roads\.json/.test(e.message) && /legs/.test(e.message); }
ok(noRoad, 'a pilgrimage missing from roads.json fails and names it');
let noPractice = false;
try { await bakeAll({ opRoot: root, roads: { alt: { kinds: ['oji'], companion: { id: 'fox', practice: 'Fox' } }, legs: roads.legs }, elevate, zoneOf, log: () => {} }); } catch (e) { noPractice = /Fox/.test(e.message); }
ok(noPractice, 'a companion whose practice is not in the road\'s metadata fails');

rmSync(root, { recursive: true, force: true });
console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
```

- [ ] **Step 4: Run test to verify it fails**

Run: `node scripts/walk/bake-scrolls.test.mjs`
Expected: FAIL with `Cannot find module` for `bake-scrolls.mjs`.

- [ ] **Step 5: Write the bake**

Create `scripts/walk/bake-scrolls.mjs`:

```js
#!/usr/bin/env node
// Bakes /walk's scroll files from open-pilgrimages, by hand, once per release:
//   node scripts/walk/bake-scrolls.mjs [path/to/open-pilgrimages]
// Writes assets/walk/scrolls/<id>.json for every section with a track, and for
// every pilgrimage walked in legs (Shikoku 88), so whichever road the duck
// chooses next already has its landscape. The page never fetches
// open-pilgrimages or OpenTopoData; it reads these files.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { STEP_KM, round, cumulativeKm, resample, profileFrom, pickSites, zonesFor, joinLegs } from './scroll-core.mjs';
import { elevations } from './elevation.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

export function readTrack(dir) {
  const main = join(dir, 'route.main.geojson');
  const full = join(dir, 'route.geojson');
  const file = existsSync(main) ? main : existsSync(full) ? full : null;
  if (!file) return null;
  const lines = (readJson(file).features || []).filter((f) =>
    f.geometry && f.geometry.type === 'LineString' && (file === main || (f.properties || {}).type === 'main'));
  if (lines.length !== 1) return null;
  return lines[0].geometry.coordinates.map((c) => [c[0], c[1]]);
}

const nameOf = (meta, fallback) => (typeof meta.name === 'string' ? meta.name : (meta.name && meta.name.en) || fallback);
const datasetOf = (meta) => (meta.overview && meta.overview.elevationRange && meta.overview.elevationRange.dataset) || 'srtm30m';
const practicesOf = (meta) => ((meta.cultural && meta.cultural.practices) || []).map((p) => p.name && p.name.en);

async function bakeSection({ dir, id, pilgrimage, road, elevate, zoneOf }) {
  const track = readTrack(dir);
  if (!track) return { skipped: 'no single main track in route.main.geojson or route.geojson' };
  const stagesFile = join(dir, 'stages.json');
  const stages = existsSync(stagesFile) ? readJson(stagesFile).stages || [] : [];
  if (!stages.length) return { skipped: 'no stages' };
  const meta = readJson(join(dir, 'metadata.json'));
  const waypointsFile = join(dir, 'waypoints.geojson');
  const features = existsSync(waypointsFile) ? readJson(waypointsFile).features || [] : [];
  const cum = cumulativeKm(track);
  const km = round(stages.reduce((sum, s) => sum + s.distanceKm, 0), 1);
  const scale = km / cum[cum.length - 1];
  const samples = resample(track, cum, STEP_KM);
  const heights = await elevate(samples.map((s) => [s[1], s[2]]), datasetOf(meta));
  return {
    meta,
    scroll: {
      km,
      profile: profileFrom(samples, heights, scale),
      sites: pickSites(features, road, track, cum, scale),
      zones: zonesFor(stages, (i) => zoneOf(id, pilgrimage.id, i)),
    },
  };
}

export async function bakeAll({ opRoot, roads, elevate, zoneOf, log }) {
  const index = readJson(join(opRoot, 'index.json'));
  const source = 'open-pilgrimages ' + (index.release || 'unknown');
  const files = {};
  const skipped = [];
  for (const pilgrimage of index.pilgrimages) {
    const road = roads[pilgrimage.id];
    if (!road) throw new Error('scripts/walk/roads.json has no entry for pilgrimage ' + pilgrimage.id);
    const head = { name: pilgrimage.name.en, nameJa: pilgrimage.name.ja || null, companion: road.companion ? road.companion.id : null, source };
    const legs = [];
    const practices = new Set();
    for (const id of pilgrimage.sections) {
      const result = await bakeSection({ dir: join(opRoot, 'routes', id), id, pilgrimage, road, elevate, zoneOf });
      if (result.skipped) {
        skipped.push({ id, reason: result.skipped });
        log(id + ': skipped, ' + result.skipped);
        continue;
      }
      practicesOf(result.meta).forEach((p) => practices.add(p));
      files[id] = Object.assign({ id, route: nameOf(result.meta, id) }, head, result.scroll);
      legs.push(result.scroll);
      log(id + ': ' + result.scroll.km + ' km, ' + result.scroll.sites.length + ' sites');
    }
    if (road.companion && legs.length && !practices.has(road.companion.practice)) {
      throw new Error(pilgrimage.id + ': companion practice "' + road.companion.practice + '" is not in any section\'s metadata.cultural.practices');
    }
    if (pilgrimage.kind === 'legs') {
      if (legs.length === pilgrimage.sections.length) {
        files[pilgrimage.id] = Object.assign({ id: pilgrimage.id, route: pilgrimage.name.en }, head, joinLegs(legs));
        log(pilgrimage.id + ': ' + legs.length + ' legs joined');
      } else {
        skipped.push({ id: pilgrimage.id, reason: 'a leg has no track' });
      }
    }
  }
  return { files, skipped };
}

async function main() {
  const require = createRequire(import.meta.url);
  const { getStageTz } = require('../bake-daylight-routes');
  const opRoot = process.argv[2] || join(ROOT, '..', 'open-pilgrimages');
  const roads = readJson(join(HERE, 'roads.json'));
  const cacheFile = join(ROOT, '.cache', 'walk-elevation.json');
  const cache = existsSync(cacheFile) ? readJson(cacheFile) : {};
  const fetchJson = async (url) => {
    const res = await fetch(url, { headers: { 'User-Agent': 'pilgrim-landing scroll bake' } });
    if (!res.ok) throw new Error('OpenTopoData HTTP ' + res.status + ' for ' + url.slice(0, 80));
    return res.json();
  };
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const elevate = async (points, dataset) => {
    try {
      return await elevations(points, { dataset, cache, fetchJson, sleep });
    } finally {
      mkdirSync(dirname(cacheFile), { recursive: true });
      writeFileSync(cacheFile, JSON.stringify(cache));
    }
  };
  const zoneOf = (sectionId, pilgrimageId, i) => getStageTz(sectionId, i) || getStageTz(pilgrimageId, i);
  const { files, skipped } = await bakeAll({ opRoot, roads, elevate, zoneOf, log: (m) => console.log('  ' + m) });
  const outDir = join(ROOT, 'assets', 'walk', 'scrolls');
  mkdirSync(outDir, { recursive: true });
  for (const [id, scroll] of Object.entries(files)) writeFileSync(join(outDir, id + '.json'), JSON.stringify(scroll) + '\n');
  console.log('wrote ' + Object.keys(files).length + ' scrolls to assets/walk/scrolls; skipped: ' + (skipped.map((s) => s.id).join(', ') || 'none'));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error('bake-scrolls: ' + e.message); process.exit(1); });
}
```

- [ ] **Step 6: Run test to verify it passes**

Run: `node scripts/walk/bake-scrolls.test.mjs`
Expected: `NN passed, 0 failed`.

- [ ] **Step 7: Ignore the elevation cache**

Append to `.gitignore`:

```
# Elevation readings cached by scripts/walk/bake-scrolls.mjs
.cache/
```

- [ ] **Step 8: Commit**

```bash
git add scripts/walk/bake-scrolls.mjs scripts/walk/bake-scrolls.test.mjs scripts/walk/roads.json scripts/bake-daylight-routes .gitignore
git commit -m "feat(walk): bake every road's scroll from open-pilgrimages

Each section with a track gets its elevation profile, its sacred sites and
its time zones; Shikoku's legs join into one scroll. The daylight bake's
zone table is shared rather than copied.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Run the bake and commit the scrolls

**Files:**
- Create: `assets/walk/scrolls/*.json` (written by the bake)
- Test: `js/walk-scrolls.test.js`

**Interfaces:**
- Consumes: `scripts/walk/bake-scrolls.mjs` (Task 3).
- Produces: committed scroll files, at least `assets/walk/scrolls/shikoku-88.json` and `assets/walk/scrolls/kumano-kodo-nakahechi.json`, in the Task 3 shape.

- [ ] **Step 1: Write the failing contract test**

Create `js/walk-scrolls.test.js`:

```js
/* =============================================
   /walk — the committed scroll files keep their contract

   Run via:  node js/walk-scrolls.test.js
   ============================================= */
'use strict';
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'assets', 'walk', 'scrolls');
const COMPANIONS = [null, 'yatagarasu', 'dogyo-ninin'];

let passed = 0, failed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}
const validZone = (tz) => { try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch (e) { return false; } };

const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => f.endsWith('.json')) : [];
ok(files.includes('shikoku-88.json'), 'Shikoku 88 has a scroll');
ok(files.includes('kumano-kodo-nakahechi.json'), 'the Nakahechi has a scroll');

const read = (f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));

for (const f of files) {
  const s = read(f);
  const p = s.profile || [];
  console.log('\n=== ' + f + ' ===\n');
  ok(s.id + '.json' === f, 'id matches the file name');
  ok(typeof s.name === 'string' && typeof s.route === 'string' && /^open-pilgrimages v/.test(s.source), 'name, route and source');
  ok(COMPANIONS.includes(s.companion), 'companion is known: ' + s.companion);
  ok(s.km > 0 && p.length >= 2 && p[0][0] === 0 && p[p.length - 1][0] === s.km, 'profile runs from 0 to ' + s.km + ' km');
  ok(p.every((x, i) => i === 0 || x[0] > p[i - 1][0]), 'profile km strictly increasing');
  ok(p.every((x) => Number.isInteger(x[1]) && x[1] > -100 && x[1] < 9000), 'elevations are whole meters on Earth');
  ok(p.every((x) => Math.abs(x[2]) <= 180 && Math.abs(x[3]) <= 90), 'positions are on Earth');
  ok(s.sites.every((x, i) => x.km >= 0 && x.km <= s.km && typeof x.name === 'string' && (i === 0 || x.km >= s.sites[i - 1].km)), 'sites on the road, in order');
  ok(s.zones.length > 0 && s.zones[0][0] === 0 && s.zones.every((z) => validZone(z[1])), 'zones start at 0 and are real IANA zones');
}

console.log('\n=== the duck\'s roads so far ===\n');
const shikoku = read('shikoku-88.json');
const numbers = new Set(shikoku.sites.filter((x) => typeof x.n === 'number').map((x) => x.n));
const missing = [];
for (let n = 1; n <= 88; n++) if (!numbers.has(n)) missing.push(n);
ok(missing.length === 0, 'all 88 temples are on the Shikoku scroll' + (missing.length ? ' (missing ' + missing.join(', ') + ')' : ''));
ok(shikoku.companion === 'dogyo-ninin' && shikoku.zones.length === 1 && shikoku.zones[0][1] === 'Asia/Tokyo', 'Shikoku walks with a companion, on Tokyo time');
const naka = read('kumano-kodo-nakahechi.json');
const at = (name) => (naka.sites.find((x) => x.name === name) || {}).km;
ok(at('Takijiri-oji') <= 0.2, 'Takijiri-oji opens the Nakahechi (the track starts ~100 m before it)');
ok(at('Chikatsuyu-oji') >= 12 && at('Chikatsuyu-oji') <= 14, 'Chikatsuyu-oji sits where the duck\'s stages put it (12.6), not at the guidebook\'s 17');
ok(Math.abs(at('Kumano Hongu Taisha') - naka.km) <= 0.5, 'Hongū closes it');
ok(naka.companion === 'yatagarasu', 'Kumano\'s crow');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
```

- [ ] **Step 2: Run it to verify it fails**

Run: `node js/walk-scrolls.test.js`
Expected: FAIL — `Shikoku 88 has a scroll` and `the Nakahechi has a scroll` fail (no files yet), then a crash reading `shikoku-88.json` is acceptable at this point.

- [ ] **Step 3: Run the bake**

Run (needs network; about 45 requests at one a second): `node scripts/walk/bake-scrolls.mjs`
Expected: one line per section with its km and site count, `shikoku-88: 4 legs joined`, and `skipped: kumano-kodo-iseji, kumano-kodo-ohechi` (stubs). If OpenTopoData refuses, rerun later: the cache keeps every reading already fetched.

- [ ] **Step 4: Run the contract test**

Run: `node js/walk-scrolls.test.js`
Expected: `NN passed, 0 failed`.

If `all 88 temples` fails, do not weaken the test. List each missing temple's distance from the track (its coordinates are in `../open-pilgrimages/routes/shikoku-88-*/waypoints.geojson`) and report them to the controller, who decides whether numbered sites get a wider snap.

- [ ] **Step 5: Look at the files' size**

Run: `ls -la assets/walk/scrolls && gzip -9c assets/walk/scrolls/shikoku-88.json | wc -c`
Expected: Shikoku under ~15 KB gzipped. Note the figure in the commit message; it is fetched only while the duck is on that road.

- [ ] **Step 6: Commit**

```bash
git add assets/walk/scrolls js/walk-scrolls.test.js
git commit -m "feat(walk): the scrolls for every road the duck can walk

Baked from open-pilgrimages <release> with SRTM/EU-DEM elevations.
Shikoku is <N> KB gzipped. Iseji and Ōhechi are stubs upstream and get none.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

(Fill `<release>` and `<N>` from Steps 3 and 5.)

---

### Task 5: Core — weather, the latest entry, and the stats line fix

**Files:**
- Modify: `js/walk-core.js`, `js/walk.js` (lines 22–35, 130–153, 346)
- Test: `js/walk-core.test.js`

**Interfaces:**
- Produces (on `WalkCore` / `module.exports`):
  - `STALE_DAYS = 10`
  - `isStale(feed, staleDays, nowMs): boolean`
  - `latestEntry(entries): entry | null` — the newest date; on a tie, threshold > letter > meditation/stillness > offering
  - `weatherCondition(weather?: string): 'snow' | 'rain' | 'fog' | 'cloud' | 'clear' | 'unknown'`
  - `formatKm(km: number): string`
  - `statsParts(duck): string[]`
  - `lineText(entry): string` (already internal; now exported)

- [ ] **Step 1: Write the failing tests**

Append to `js/walk-core.test.js`, before the final `console.log('\n' + passed …` line:

```js
console.log('\n=== latestEntry ===\n');

eq(C.latestEntry([]), null, 'no entries, no latest');
eq(C.latestEntry([e('2026-12-16', 'offering', 'A'), e('2026-12-15', 'threshold', 'B')]).kind, 'offering', 'the newest date wins');
eq(C.latestEntry([e('2026-12-16', 'meditation', 'A'), e('2026-12-16', 'threshold', 'A')]).kind, 'threshold', 'a threshold outranks a meditation on the same day');

console.log('\n=== weatherCondition ===\n');

eq(['clear', 'overcast', 'fog', 'light rain', 'rain', 'showers', 'thunderstorm', 'snow', 'snow showers'].map((w) => C.weatherCondition(w + ', 3°C')),
  ['clear', 'cloud', 'fog', 'rain', 'rain', 'rain', 'rain', 'snow', 'snow'], 'every word the duck\'s weather script writes');
eq(C.weatherCondition('Light Rain, 3°C'), 'rain', 'case does not matter');
eq(C.weatherCondition('unknown'), 'unknown', 'the pipeline\'s fallback');
eq(C.weatherCondition(undefined), 'unknown', 'no weather');
eq(C.weatherCondition('hail, 1°C'), 'unknown', 'a word not in the set');

console.log('\n=== statsParts ===\n');

eq(C.statsParts({ mode: 'resting', kmFromStart: 36, totalKm: 36, daysOnRoute: 0 }), ['36 km walked'], 'resting: km walked, no day count');
eq(C.statsParts({ mode: 'walking', kmFromStart: 12.6, totalKm: 36, daysOnRoute: 3 }), ['day 3', '13 of 36 km'], 'walking: day and km');
eq(C.statsParts({ mode: 'walking', kmFromStart: 3.6, totalKm: 36, daysOnRoute: 1 }), ['day 1', '3.6 of 36 km'], 'under 10 km keeps a decimal');
eq(C.statsParts({ mode: 'beginning', kmFromStart: 0, totalKm: 36, daysOnRoute: 0 }), ['day 1', '0 of 36 km'], 'departure day is day 1');
eq(C.statsParts({ mode: 'walking', daysOnRoute: 2 }), ['day 2'], 'no km, day only');

console.log('\n=== isStale ===\n');

const DAY = 86400000;
ok(C.STALE_DAYS === 10, 'ten days');
ok(!C.isStale({ generatedAt: '2026-12-16T07:00:00Z' }, 10, Date.parse('2026-12-16T07:00:00Z') + 9 * DAY), 'nine days old is fresh');
ok(C.isStale({ generatedAt: '2026-12-16T07:00:00Z' }, 10, Date.parse('2026-12-16T07:00:00Z') + 10 * DAY), 'ten days old is stale');
ok(!C.isStale({}, 10, Date.now()), 'no generatedAt is not stale');
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node js/walk-core.test.js`
Expected: FAIL with `C.latestEntry is not a function`.

- [ ] **Step 3: Implement in the core**

In `js/walk-core.js`, after `var DAY_MS = 86400000;` add:

```js
  var STALE_DAYS = 10;
  var KIND_PRIORITY = { threshold: 4, letter: 3, meditation: 2, stillness: 2, offering: 1 };
  // The duck's weather script (rubberduck-walk src/weather.ts) writes one of
  // these words before the comma; anything else paints as plain ink.
  var WEATHER = {
    clear: 'clear', overcast: 'cloud', fog: 'fog',
    'light rain': 'rain', rain: 'rain', showers: 'rain', thunderstorm: 'rain',
    snow: 'snow', 'snow showers': 'snow'
  };
```

Replace `stateLine`'s first three lines with a call to a new `isStale`, and add the other functions after `lineText`:

```js
  function isStale(feed, staleDays, nowMs) {
    var generated = Date.parse(feed.generatedAt || '');
    return !isNaN(generated) && Math.floor((nowMs - generated) / DAY_MS) >= staleDays;
  }

  function latestEntry(entries) {
    if (!entries || !entries.length) return null;
    var top = entries[0];
    var sameDate = entries.filter(function (x) { return x.date === top.date; });
    if (sameDate.length === 1) return top;
    return sameDate.slice().sort(function (a, b) {
      return (KIND_PRIORITY[b.kind] || 0) - (KIND_PRIORITY[a.kind] || 0);
    })[0];
  }

  function weatherCondition(weather) {
    var word = String(weather || '').split(',')[0].trim().toLowerCase();
    return Object.prototype.hasOwnProperty.call(WEATHER, word) ? WEATHER[word] : 'unknown';
  }

  function formatKm(v) {
    if (v >= 10) return String(Math.round(v));
    return v.toFixed(1).replace(/\.0$/, '');
  }

  // Resting, the road is done: the km walked says it, and "day N" would
  // count a rest as a day on the road.
  function statsParts(duck) {
    var km = duck.kmFromStart;
    if (duck.mode === 'resting') return typeof km === 'number' ? [formatKm(km) + ' km walked'] : [];
    var parts = [];
    if (typeof duck.daysOnRoute === 'number') parts.push('day ' + Math.max(1, duck.daysOnRoute));
    if (typeof km === 'number' && typeof duck.totalKm === 'number') parts.push(formatKm(km) + ' of ' + duck.totalKm + ' km');
    else if (typeof km === 'number') parts.push(formatKm(km) + ' km');
    return parts;
  }
```

`stateLine` becomes:

```js
  function stateLine(feed, staleDays, nowMs) {
    if (isStale(feed, staleDays, nowMs)) return 'the duck is resting elsewhere';
    var d = feed.duck;
    if (d.mode === 'resting') return 'the duck is resting at ' + d.stageName;
    if (d.mode === 'completing') return 'walking toward closure, near ' + d.stageName;
    if (d.mode === 'beginning') return 'setting out from ' + d.stageName + ' on the ' + d.routeName;
    return 'at ' + d.stageName + ' · stage ' + d.stage + ' of the ' + d.routeName;
  }
```

Add to `api`: `STALE_DAYS: STALE_DAYS, isStale: isStale, latestEntry: latestEntry, weatherCondition: weatherCondition, formatKm: formatKm, statsParts: statsParts, lineText: lineText`.

- [ ] **Step 4: Use them from the page**

In `js/walk.js`:
- Delete `KIND_PRIORITY` and `function latestEntry` (lines 22–35); in `duckMarkerSrc` call `Core.latestEntry(entries)`.
- Replace `const STALE_FEED_DAYS = 10;` with `const STALE_FEED_DAYS = Core.STALE_DAYS;`.
- Delete `function formatKm`; at its use in `buildEntryCard` (`${formatKm(entry.kmSinceLastEntry)} km from the last offering`) call `Core.formatKm`.
- Replace the body of `renderStatsLine` so the parts come from the core:

```js
  function renderStatsLine(feed) {
    const el = document.getElementById("walk-stats-line");
    if (!el) return;
    el.textContent = "";
    Core.statsParts(feed.duck).forEach((p, i) => {
      if (i > 0) {
        const sep = document.createElement("span");
        sep.className = "walk-stats-sep";
        sep.setAttribute("aria-hidden", "true");
        sep.textContent = "·";
        el.append(sep);
      }
      const span = document.createElement("span");
      span.textContent = p;
      el.append(span);
    });
  }
```

Run: `grep -n "formatKm\|latestEntry\|KIND_PRIORITY" js/walk.js`
Expected: only `Core.formatKm` and `Core.latestEntry`.

- [ ] **Step 5: Run tests to verify they pass**

Run: `node js/walk-core.test.js`
Expected: `NN passed, 0 failed` (the 32 existing plus the new ones).

- [ ] **Step 6: Commit**

```bash
git add js/walk-core.js js/walk-core.test.js js/walk.js
git commit -m "fix(walk): a resting duck's header says the km walked, not day 1

The core now owns the latest entry, the weather's condition and the
stats line, so the opening can share them.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Core — the duck's hours

**Files:**
- Modify: `js/walk-core.js`
- Test: `js/walk-core.test.js`

**Interfaces:**
- Consumes: Task 5's `isStale`, `stateLine`, `latestEntry`, `weatherCondition`, `lineText`, `STALE_DAYS`. `M` is `js/sunpath-math.js`'s API (`declination(date)`, `equationOfTime(date)`, `moonAltAzAt(date, lat, lon) → { altitude, azimuth }`).
- Produces (on `WalkCore`):
  - `sunAltitude(date: Date, lat, lon, M): number` (degrees)
  - `isMorning(date: Date, lon, M): boolean` (before local solar noon)
  - `skyPhase(altDeg, morning): 'night' | 'dawn' | 'day' | 'golden' | 'dusk'`
  - `duckPose(mode, sky, latestKind?): 'asleep' | 'walking' | 'sitting'`
  - `zoneAt(zones: [fromKm, tz][], km): string | null`
  - `localHour(date: Date, tz): number` (0–23)
  - `hourPhrase(hour): string`
  - `openingLine({ hour: number | null, place, weather?, pose, mode }): string`
  - `moonPlacement(altDeg, azDeg): { x: number, y: number } | null` (percent of the opening's box; null below the horizon)
  - `openingState(feed, nowMs, scroll | null, M): { sky, weather, pose, line, offering: { text, heard } | null, moon: { x, y } | null }`

- [ ] **Step 1: Write the failing tests**

Append to `js/walk-core.test.js`, before the final summary line:

```js
const M = require('./sunpath-math.js');
const Leaf = require('./turning-leaf-core.js');
const NACHI = [135.89017, 33.66858];

console.log('\n=== sunAltitude, isMorning ===\n');

['2026-12-16T03:00:00Z', '2026-12-16T15:00:00Z', '2027-06-21T22:30:00Z'].forEach((iso) => {
  const d = new Date(iso);
  ok(Math.abs(C.sunAltitude(d, NACHI[1], NACHI[0], M) - Leaf.sunAltAz(d, NACHI[1], NACHI[0]).alt) < 1e-9, 'the turning leaf\'s sun at ' + iso);
});
ok(C.sunAltitude(new Date('2026-12-16T03:00:00Z'), NACHI[1], NACHI[0], M) > 30, 'Nachi at noon in December: about 33° up');
ok(C.sunAltitude(new Date('2026-12-16T15:00:00Z'), NACHI[1], NACHI[0], M) < -70, 'Nachi at midnight: far below');
ok(C.isMorning(new Date('2026-12-16T02:00:00Z'), NACHI[0], M), '11:00 in Japan is morning');
ok(!C.isMorning(new Date('2026-12-16T06:00:00Z'), NACHI[0], M), '15:00 in Japan is not');

console.log('\n=== skyPhase ===\n');

eq([-7, -6, 5.9, 6, 40].map((a) => C.skyPhase(a, true)), ['night', 'dawn', 'dawn', 'day', 'day'], 'morning');
eq([40, 15, 14.9, 6, 5.9, -6, -6.1].map((a) => C.skyPhase(a, false)), ['day', 'day', 'golden', 'golden', 'dusk', 'dusk', 'night'], 'afternoon');

console.log('\n=== duckPose ===\n');

eq(C.duckPose('walking', 'night'), 'asleep', 'every duck sleeps at night');
eq(C.duckPose('resting', 'night'), 'asleep', 'a resting duck too');
eq(C.duckPose('walking', 'day'), 'walking', 'walking by day');
eq(C.duckPose('beginning', 'dawn'), 'walking', 'setting out at dawn');
eq(C.duckPose('walking', 'dusk'), 'sitting', 'sitting at dusk');
eq(C.duckPose('resting', 'day'), 'sitting', 'resting by day');
eq(C.duckPose('walking', 'golden', 'meditation'), 'sitting', 'a meditation day sits');

console.log('\n=== zoneAt, localHour, hourPhrase ===\n');

const portugues = [[0, 'Europe/Lisbon'], [120, 'Europe/Madrid']];
eq([0, 119.9, 120, 300].map((km) => C.zoneAt(portugues, km)), ['Europe/Lisbon', 'Europe/Lisbon', 'Europe/Madrid', 'Europe/Madrid'], 'the zone at a km');
eq(C.zoneAt([], 5), null, 'no zones');
eq(C.localHour(new Date('2026-12-16T14:00:00Z'), 'Asia/Tokyo'), 23, '11 pm in Japan');
eq(C.localHour(new Date('2027-07-01T12:00:00Z'), 'Europe/Madrid'), 14, 'Madrid in summer is UTC+2');
eq(C.localHour(new Date('2027-01-15T12:00:00Z'), 'Europe/Madrid'), 13, 'Madrid in winter is UTC+1');
eq([0, 1, 11, 12, 13, 17, 18, 20, 21, 23].map(C.hourPhrase),
  ['midnight', '1 in the morning', '11 in the morning', 'noon', '1 in the afternoon', '5 in the afternoon',
   '6 in the evening', '8 in the evening', '9 at night', '11 at night'], 'hours as said aloud');

console.log('\n=== openingLine ===\n');

eq(C.openingLine({ hour: 23, place: 'Kumano Nachi Taisha', weather: 'overcast, 10°C', pose: 'asleep', mode: 'resting' }),
  '11 at night at Kumano Nachi Taisha. Overcast, 10°C. The duck is asleep.', 'the example in the spec');
eq(C.openingLine({ hour: 12, place: 'Takahara', weather: 'clear, 6°C', pose: 'walking', mode: 'walking' }),
  'Noon at Takahara. Clear, 6°C. The duck is walking.', 'noon');
eq(C.openingLine({ hour: 0, place: 'X', weather: 'rain, 4°C', pose: 'asleep', mode: 'walking' }),
  'Midnight at X. Rain, 4°C. The duck is asleep.', 'midnight');
eq(C.openingLine({ hour: null, place: 'X', weather: 'unknown', pose: 'sitting', mode: 'walking' }),
  'At X. The duck is sitting.', 'no hour and no weather');
eq(C.openingLine({ hour: 17, place: 'X', pose: 'sitting', mode: 'resting' }),
  '5 in the afternoon at X. The duck is resting.', 'a sitting duck that is resting says so');

console.log('\n=== moonPlacement ===\n');

eq(C.moonPlacement(-1, 180), null, 'below the horizon: no moon');
eq(C.moonPlacement(0, 180), null, 'on the horizon: no moon');
eq(C.moonPlacement(30, 180), { x: 50, y: 50 }, 'due south, 30° up');
eq(C.moonPlacement(30, 90).x, 27.5, 'east is on the left, facing south');
eq(C.moonPlacement(30, 0).x, 6, 'due north, behind the viewer, is kept on the page');
eq(C.moonPlacement(30, 359).x, 94, 'and on the other side too');
eq(C.moonPlacement(90, 180).y, 10, 'overhead is near the top');

console.log('\n=== openingState ===\n');

const nachiFeed = {
  generatedAt: '2026-12-16T07:03:00Z',
  duck: { route: 'kumano-kodo-nakahechi', routeName: 'Nakahechi (Central Route)', stage: 2, stageName: 'Kumano Nachi Taisha',
    coords: NACHI, mode: 'resting', kmFromStart: 36, totalKm: 36, daysOnRoute: 0 },
  entries: [
    { date: '2026-12-16', route: 'kumano-kodo-nakahechi', kind: 'threshold', stageName: 'Kumano Nachi Taisha',
      paragraphs: ['White water falls behind the red pagoda.'], weather: 'overcast, 10°C', heard: 'dharma changes as consciousness changes' },
    { date: '2026-12-15', route: 'kumano-kodo-nakahechi', kind: 'meditation', stageName: 'Kumano Hayatama Taisha',
      paragraphs: ['allow me to be me'], weather: 'overcast, 12°C' }
  ]
};
const tokyo = { zones: [[0, 'Asia/Tokyo']] };
const at23 = Date.parse('2026-12-16T14:00:00Z');
const night = C.openingState(nachiFeed, at23, tokyo, M);
eq([night.sky, night.pose, night.weather], ['night', 'asleep', 'cloud'], 'Nachi at 11 pm: night, asleep, cloud');
eq(night.line, '11 at night at Kumano Nachi Taisha. Overcast, 10°C. The duck is asleep.', 'its line');
eq(night.offering, { text: 'White water falls behind the red pagoda.', heard: 'dharma changes as consciousness changes' }, 'today\'s offering and what was heard');
ok(night.moon === null || (typeof night.moon.x === 'number' && typeof night.moon.y === 'number'), 'a moon placement or none');
const morning = C.openingState(nachiFeed, Date.parse('2026-12-16T02:00:00Z'), tokyo, M);
eq([morning.sky, morning.pose, morning.line], ['day', 'sitting', '11 in the morning at Kumano Nachi Taisha. Overcast, 10°C. The duck is resting.'], 'Nachi at 11 am');
eq(C.openingState(nachiFeed, at23, null, M).line, 'At Kumano Nachi Taisha. Overcast, 10°C. The duck is asleep.', 'no scroll file: no hour, still a line');
eq(C.openingState(Object.assign({}, nachiFeed, { generatedAt: '2026-12-01T07:00:00Z' }), at23, tokyo, M).line,
  'the duck is resting elsewhere', 'a stale feed promises nothing about tonight');
const bare = C.openingState(Object.assign({}, nachiFeed, { entries: [Object.assign({}, nachiFeed.entries[0], { route: 'shikoku-88' })] }), at23, tokyo, M);
eq([bare.offering, bare.weather, bare.line], [null, 'unknown', '11 at night at Kumano Nachi Taisha. The duck is asleep.'], 'no entries on this road yet');
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node js/walk-core.test.js`
Expected: FAIL with `C.sunAltitude is not a function`.

- [ ] **Step 3: Implement**

In `js/walk-core.js`, after the Task 5 additions, add:

```js
  var RAD = Math.PI / 180;

  // Local solar time in minutes: the same hour angle js/turning-leaf-core.js
  // uses, so the opening's sun and the turning leaf's agree.
  function solarMinutes(date, lon, M) {
    var utcMin = (((date.getTime() % DAY_MS) + DAY_MS) % DAY_MS) / 60000;
    return (((utcMin + M.equationOfTime(date) + 4 * lon) % 1440) + 1440) % 1440;
  }

  function sunAltitude(date, lat, lon, M) {
    var decl = M.declination(date) * RAD;
    var H = (solarMinutes(date, lon, M) / 4 - 180) * RAD;
    var phi = lat * RAD;
    return Math.asin(Math.sin(phi) * Math.sin(decl) + Math.cos(phi) * Math.cos(decl) * Math.cos(H)) / RAD;
  }

  function isMorning(date, lon, M) {
    return solarMinutes(date, lon, M) < 720;
  }

  // The homepage story's five skies, chosen by the sun's height where the
  // duck is: civil twilight (−6°) bounds the night; golden light is the
  // afternoon's last 15°.
  function skyPhase(alt, morning) {
    if (alt < -6) return 'night';
    if (morning) return alt < 6 ? 'dawn' : 'day';
    if (alt < 6) return 'dusk';
    return alt < 15 ? 'golden' : 'day';
  }

  function duckPose(mode, sky, latestKind) {
    if (sky === 'night') return 'asleep';
    if (mode === 'resting' || sky === 'dusk' || latestKind === 'meditation') return 'sitting';
    return 'walking';
  }

  function zoneAt(zones, km) {
    var tz = null;
    (zones || []).forEach(function (z) { if (z[0] <= km) tz = z[1]; });
    return tz;
  }

  function localHour(date, tz) {
    return Number(new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' }).format(date));
  }

  function hourPhrase(h) {
    if (h === 0) return 'midnight';
    if (h === 12) return 'noon';
    if (h < 12) return h + ' in the morning';
    if (h < 18) return (h - 12) + ' in the afternoon';
    if (h < 21) return (h - 12) + ' in the evening';
    return (h - 12) + ' at night';
  }

  function capitalize(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function openingLine(o) {
    var parts = [o.hour === null || o.hour === undefined
      ? 'At ' + o.place + '.'
      : capitalize(hourPhrase(o.hour)) + ' at ' + o.place + '.'];
    if (weatherCondition(o.weather) !== 'unknown') parts.push(capitalize(String(o.weather).trim()) + '.');
    var doing = o.pose === 'sitting' && o.mode === 'resting' ? 'resting' : o.pose;
    parts.push('The duck is ' + doing + '.');
    return parts.join(' ');
  }

  // Facing south, as a viewer in the northern hemisphere watches the moon
  // cross: east on the left. Height runs from the horizon (70% down the
  // opening, above the ground) to the zenith (10%).
  function moonPlacement(alt, az) {
    if (!(alt > 0)) return null;
    var x = Math.min(94, Math.max(6, 50 + (az - 180) * 0.25));
    return { x: Math.round(x * 10) / 10, y: Math.round((70 - alt * 60 / 90) * 10) / 10 };
  }

  function openingState(feed, nowMs, scroll, M) {
    var duck = feed.duck;
    var now = new Date(nowMs);
    var lon = duck.coords[0];
    var lat = duck.coords[1];
    var sky = skyPhase(sunAltitude(now, lat, lon, M), isMorning(now, lon, M));
    var latest = latestEntry((feed.entries || []).filter(function (x) { return x.route === duck.route; }));
    var pose = duckPose(duck.mode, sky, latest && latest.kind);
    var tz = scroll ? zoneAt(scroll.zones, duck.kmFromStart || 0) : null;
    var moon = M.moonAltAzAt(now, lat, lon);
    return {
      sky: sky,
      weather: weatherCondition(latest && latest.weather),
      pose: pose,
      line: isStale(feed, STALE_DAYS, nowMs)
        ? stateLine(feed, STALE_DAYS, nowMs)
        : openingLine({ hour: tz ? localHour(now, tz) : null, place: duck.stageName, weather: latest && latest.weather, pose: pose, mode: duck.mode }),
      offering: latest ? { text: lineText(latest), heard: latest.heard || null } : null,
      moon: moonPlacement(moon.altitude, moon.azimuth)
    };
  }
```

Add every function in this task's Interfaces list to `api`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node js/walk-core.test.js`
Expected: `NN passed, 0 failed`.

- [ ] **Step 5: Commit**

```bash
git add js/walk-core.js js/walk-core.test.js
git commit -m "feat(walk): the duck keeps its own hours

The core decides the sky, the duck's pose, the moon's place and the
opening line from the duck's real position, its road's time zone and the
site's own astronomy.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: A camera for review

**Files:**
- Create: `scripts/walk/shoot.mjs`
- Modify: `scripts/fixtures/walk/README.md`

**Interfaces:**
- Consumes: `walk.html?feed=…&at=…` (the `at` override arrives in Task 9; until then the page ignores it).
- Produces: `node scripts/walk/shoot.mjs <outDir> [--only <substring>]` — one PNG per shot in `outDir`, and per shot a printed line with the opening line text, any horizontal overflow, and any page errors. A fixture route `/__fixture/<name>.json?mode=&weather=&route=&generated=` serves a committed fixture with those fields patched in memory.

- [ ] **Step 1: Write the camera**

Create `scripts/walk/shoot.mjs`:

```js
#!/usr/bin/env node
// Photographs /walk for review: a static server and headless Chrome driven
// over the DevTools protocol, so each shot sets its theme cookie, viewport,
// reduced motion and moment. Nothing stays running.
//   node scripts/walk/shoot.mjs <outDir> [--only <substring>]
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, dirname, normalize } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const SIZES = { phone: [390, 844, true], laptop: [1280, 720, false], desktop: [1440, 900, false] };
const JST = (date, hm) => date + 'T' + hm + ':00+09:00';
const DAY = '2026-11-29';

// The Nakahechi fixture puts the duck at Takahara; these are its hours on
// the fixture's own day, so the feed is never stale.
export const SHOTS = [
  { name: 'walking-dawn', at: JST(DAY, '06:35') },
  { name: 'walking-day', at: JST(DAY, '11:00') },
  { name: 'walking-golden', at: JST(DAY, '15:50') },
  { name: 'walking-dusk', at: JST(DAY, '16:55') },
  { name: 'walking-night', at: JST(DAY, '23:00') },
  { name: 'walking-day-phone', at: JST(DAY, '11:00'), size: 'phone' },
  { name: 'walking-night-phone-dark', at: JST(DAY, '23:00'), size: 'phone', theme: 'dark' },
  { name: 'resting-night-star', at: JST(DAY, '23:00'), mode: 'resting', theme: 'star' },
  { name: 'resting-day-dark', at: JST(DAY, '11:00'), mode: 'resting', theme: 'dark' },
  { name: 'weather-rain', at: JST(DAY, '11:00'), weather: 'light rain, 9°C' },
  { name: 'weather-snow', at: JST(DAY, '11:00'), weather: 'snow, -1°C' },
  { name: 'weather-fog', at: JST(DAY, '11:00'), weather: 'fog, 7°C' },
  { name: 'weather-cloud-dusk', at: JST(DAY, '16:55'), weather: 'overcast, 8°C' },
  { name: 'reduced-motion-phone', at: JST(DAY, '11:00'), size: 'phone', reduce: true, weather: 'rain, 9°C' },
  { name: 'stale', at: JST(DAY, '11:00'), stale: true },
  { name: 'no-scroll-file', at: JST(DAY, '11:00'), route: 'a-road-not-baked' },
].map((s) => Object.assign({ fixture: 'feed-nakahechi', size: 'laptop', theme: 'light' }, s));

async function fixture(name, params) {
  const feed = JSON.parse(await readFile(join(ROOT, 'scripts/fixtures/walk', name + '.json'), 'utf8'));
  if (params.get('mode')) feed.duck.mode = params.get('mode');
  if (params.get('weather') && feed.entries[0]) feed.entries[0].weather = params.get('weather');
  if (params.get('route')) {
    const from = feed.duck.route;
    feed.duck.route = params.get('route');
    feed.entries.forEach((e) => { if (e.route === from) e.route = params.get('route'); });
  }
  if (params.get('generated')) feed.generatedAt = params.get('generated');
  return JSON.stringify(feed);
}

function serve() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    try {
      if (url.pathname.startsWith('/__fixture/')) {
        const body = await fixture(url.pathname.slice('/__fixture/'.length).replace(/\.json$/, ''), url.searchParams);
        res.writeHead(200, { 'content-type': TYPES['.json'] });
        res.end(body);
        return;
      }
      let rel = decodeURIComponent(url.pathname);
      if (rel.endsWith('/')) rel += 'index.html';
      const file = normalize(join(ROOT, rel));
      if (!file.startsWith(ROOT) || !existsSync(file)) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
      res.end(await readFile(file));
    } catch (e) {
      res.writeHead(500);
      res.end(String(e));
    }
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function launch() {
  const dir = await mkdtemp(join(tmpdir(), 'walk-shoot-'));
  const proc = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=0',
    '--user-data-dir=' + dir, 'about:blank'], { stdio: 'ignore' });
  const portFile = join(dir, 'DevToolsActivePort');
  for (let i = 0; i < 100; i++) {
    if (existsSync(portFile)) {
      const lines = (await readFile(portFile, 'utf8')).trim().split('\n');
      if (lines.length === 2) return { proc, dir, ws: 'ws://127.0.0.1:' + lines[0] + lines[1] };
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  proc.kill();
  throw new Error('Chrome did not open its DevTools port; set CHROME to its binary');
}

function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  const listeners = new Set();
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message)); else resolve(msg.result);
    } else {
      listeners.forEach((fn) => fn(msg));
    }
  };
  const opened = new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  const send = (method, params, sessionId) => new Promise((resolve, reject) => {
    const msgId = ++id;
    pending.set(msgId, { resolve, reject });
    ws.send(JSON.stringify({ id: msgId, method, params: params || {}, sessionId }));
  });
  return { opened, send, listen: (fn) => { listeners.add(fn); return () => listeners.delete(fn); }, close: () => ws.close() };
}

function pageUrl(base, shot) {
  const p = new URLSearchParams();
  if (shot.mode) p.set('mode', shot.mode);
  if (shot.weather) p.set('weather', shot.weather);
  if (shot.route) p.set('route', shot.route);
  p.set('generated', shot.stale ? new Date(Date.parse(shot.at) - 12 * 86400000).toISOString() : new Date(Date.parse(shot.at)).toISOString());
  const feed = '/__fixture/' + shot.fixture + '.json?' + p;
  return base + '/walk.html?' + new URLSearchParams({ feed, at: shot.at });
}

async function shoot(c, base, shot, outDir) {
  const { targetId } = await c.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await c.send('Target.attachToTarget', { targetId, flatten: true });
  const s = (method, params) => c.send(method, params, sessionId);
  const errors = [];
  const stop = c.listen((m) => {
    if (m.sessionId !== sessionId) return;
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value || a.description).join(' '));
  });
  const [w, h, mobile] = SIZES[shot.size];
  await s('Runtime.enable');
  await s('Network.enable');
  await s('Network.setBlockedURLs', { urls: ['*analytics.walktalkmeditate.org*'] });
  await s('Network.setCookie', { name: 'theme', value: shot.theme, url: base });
  await s('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  await s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: shot.reduce ? 'reduce' : 'no-preference' }] });
  await s('Page.enable');
  const loaded = new Promise((resolve) => { const off = c.listen((m) => { if (m.sessionId === sessionId && m.method === 'Page.loadEventFired') { off(); resolve(); } }); });
  await s('Page.navigate', { url: pageUrl(base, shot) });
  await loaded;
  await new Promise((r) => setTimeout(r, 1800));
  const probe = await s('Runtime.evaluate', { returnByValue: true, expression:
    '({ line: (document.getElementById("walk-state-line") || {}).textContent, overflow: document.documentElement.scrollWidth - innerWidth })' });
  const { data } = await s('Page.captureScreenshot', { format: 'png' });
  await writeFile(join(outDir, shot.name + '.png'), Buffer.from(data, 'base64'));
  stop();
  await c.send('Target.closeTarget', { targetId });
  const v = probe.result.value || {};
  console.log('  ' + shot.name.padEnd(28) + ' ' + JSON.stringify(v.line) + (v.overflow > 0 ? '  OVERFLOW ' + v.overflow + 'px' : '') + (errors.length ? '  ERRORS ' + errors.join(' | ') : ''));
}

async function main() {
  const outDir = process.argv[2];
  if (!outDir) { console.error('usage: node scripts/walk/shoot.mjs <outDir> [--only <substring>]'); process.exit(1); }
  const i = process.argv.indexOf('--only');
  const only = i > 0 ? process.argv[i + 1] : '';
  await mkdir(outDir, { recursive: true });
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port;
  const chrome = await launch();
  const c = connect(chrome.ws);
  try {
    await c.opened;
    for (const shot of SHOTS.filter((x) => x.name.includes(only))) await shoot(c, base, shot, outDir);
  } finally {
    c.close();
    chrome.proc.kill();
    server.close();
    await rm(chrome.dir, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error('shoot: ' + e.message); process.exit(1); });
}
```

- [ ] **Step 2: Run it against today's page**

Run: `node scripts/walk/shoot.mjs "$SCRATCH/walk-shots-before"` (where `$SCRATCH` is the session scratchpad directory).
Expected: 16 lines, each with the page's current state line (the opening does not exist yet), no `ERRORS`. Open two of the PNGs to confirm the page rendered with the fixture (Takahara entries visible). Note whether `walking-day-phone` reports `OVERFLOW`; this is the phone overflow the spec asks to check, and Task 11 fixes it if real.

- [ ] **Step 3: Document it**

Append to `scripts/fixtures/walk/README.md`:

```markdown

## Screenshots

`node scripts/walk/shoot.mjs <outDir> [--only <name>]` serves the repo, opens
headless Chrome and photographs every shot in its `SHOTS` list: the opening's
five skies, phone sizes, dark and star themes, each weather, reduced motion, a
stale feed and a road with no scroll file. Fixtures are patched in memory
through `/__fixture/<name>.json?mode=&weather=&route=&generated=`; the files
here never change. Each shot prints the opening line, any horizontal overflow
and any page error. Analytics are blocked.
```

- [ ] **Step 4: Commit**

```bash
git add scripts/walk/shoot.mjs scripts/fixtures/walk/README.md
git commit -m "chore(walk): a one-command camera for reviewing /walk's states

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: The opening's markup and paint

**Files:**
- Modify: `walk.html` (lines 133–160), `css/walk.css`, `js/walk.js` (remove the watermark and the drift)
- Test: `js/walk-opening-contrast.test.js`

**Interfaces:**
- Produces, in `walk.html` (static, so the door can capture the duck before any script runs):
  - `section#walk-opening.walk-opening[data-sky][data-weather]` containing `.walk-opening-sky`, `.walk-opening-weather`, `#walk-opening-moon.walk-opening-moon[hidden]`, `svg.walk-opening-ground`, `img#walk-opening-duck.walk-opening-duck[data-pose]`, `.walk-opening-words` with `h1#walk-title`, `p#walk-state-line`, `p#walk-stats-line`, `blockquote#walk-opening-offering[hidden]` (`<p>` + `<footer>`).
  - CSS custom properties `--walk-sky-{dawn,day,golden,dusk,night}-{base,glow}`, `--walk-sky-{ink,muted}-{light,dark}` in both themes, values copied from `css/walk-story.css` lines 12–54 so the two pages share one palette.
  - `body[data-sky]` and `body[data-topbar-on-sky]` hooks for the top bar's ink (set in Task 9).

- [ ] **Step 1: Write the failing contrast test**

Create `js/walk-opening-contrast.test.js`:

```js
/* =============================================
   /walk — the opening's text is readable on every sky, in both themes

   Run via:  node js/walk-opening-contrast.test.js
   ============================================= */
'use strict';
const fs = require('fs');
const path = require('path');

const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'walk.css'), 'utf8');
let passed = 0, failed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}

function block(selector) {
  const start = css.indexOf(selector + ' {');
  if (start < 0) throw new Error('no ' + selector + ' block in css/walk.css');
  return css.slice(start, css.indexOf('}', start));
}
function vars(text) {
  const out = {};
  text.replace(/(--walk-sky-[a-z-]+):\s*(#[0-9a-fA-F]{6})/g, (_, k, v) => { out[k] = v; });
  return out;
}
const light = vars(block(':root'));
const dark = Object.assign({}, light, vars(block('[data-theme="dark"]')));

function luminance(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const SKIES = ['dawn', 'day', 'golden', 'dusk', 'night'];
const DARK_SKIES = ['dusk', 'night'];
[['light', light], ['dark', dark]].forEach(([theme, v]) => {
  SKIES.forEach((sky) => {
    const onDark = theme === 'dark' || DARK_SKIES.includes(sky);
    const base = v['--walk-sky-' + sky + '-base'];
    const ink = v['--walk-sky-ink-' + (onDark ? 'dark' : 'light')];
    const muted = v['--walk-sky-muted-' + (onDark ? 'dark' : 'light')];
    ok(base && contrast(ink, base) >= 4.5, theme + ' / ' + sky + ': ink ' + (base && contrast(ink, base).toFixed(2)));
    ok(base && contrast(muted, base) >= 4.5, theme + ' / ' + sky + ': muted ' + (base && contrast(muted, base).toFixed(2)));
  });
});

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
```

- [ ] **Step 2: Run it to verify it fails**

Run: `node js/walk-opening-contrast.test.js`
Expected: FAIL — `walk-sky` variables are not defined yet (every check fails).

- [ ] **Step 3: Add the sky palette**

In `css/walk.css`, add inside the existing `:root {` block (line 7):

```css
  /* The homepage story's five skies (css/walk-story.css), so the duck's
     opening and the story share one palette. */
  --walk-sky-dawn-base: #F2E4D3;
  --walk-sky-dawn-glow: rgba(244, 195, 161, 0.5);
  --walk-sky-day-base: #F5F0E8;
  --walk-sky-day-glow: rgba(251, 243, 220, 0.6);
  --walk-sky-golden-base: #EEDAB8;
  --walk-sky-golden-glow: rgba(230, 178, 106, 0.45);
  --walk-sky-dusk-base: #3B2F40;
  --walk-sky-dusk-glow: rgba(169, 96, 79, 0.35);
  --walk-sky-night-base: #121521;
  --walk-sky-night-glow: rgba(40, 48, 82, 0.6);
  --walk-sky-ink-light: #2C241E;
  --walk-sky-muted-light: #4F4943;
  --walk-sky-ink-dark: #F0EBE1;
  --walk-sky-muted-dark: #C9C1B6;
```

and inside the existing `[data-theme="dark"] {` block (line 22):

```css
  --walk-sky-dawn-base: #2A2119;
  --walk-sky-dawn-glow: rgba(90, 58, 42, 0.5);
  --walk-sky-day-base: #1C1914;
  --walk-sky-day-glow: rgba(46, 42, 34, 0.6);
  --walk-sky-golden-base: #2A1F12;
  --walk-sky-golden-glow: rgba(92, 64, 32, 0.45);
  --walk-sky-dusk-base: #1D1725;
  --walk-sky-dusk-glow: rgba(74, 42, 48, 0.4);
  --walk-sky-night-base: #0C0E16;
  --walk-sky-night-glow: rgba(28, 34, 56, 0.6);
```

Run: `node js/walk-opening-contrast.test.js`
Expected: `20 passed, 0 failed`.

- [ ] **Step 4: Replace the header with the opening, and drop what it replaces**

In `walk.html`, delete the breathing overlay and the watermark (the two comments and two `div`s at lines 133–137), delete the corner flourishes (the comment and both `svg.walk-corner` elements), and replace `<main class="walk-main">` plus its `<header class="walk-header">…</header>` with:

```html
  <section class="walk-opening" id="walk-opening" data-sky="day" data-weather="unknown" aria-labelledby="walk-title">
    <div class="walk-opening-sky" aria-hidden="true"></div>
    <div class="walk-opening-weather" aria-hidden="true"></div>
    <div class="walk-opening-moon" id="walk-opening-moon" hidden></div>
    <svg class="walk-opening-ground" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path class="walk-opening-ridge" d="M0 58 C 160 40, 300 70, 470 48 S 820 30, 1000 52 S 1150 46, 1200 40 L1200 120 L0 120 Z"/>
      <path class="walk-opening-line" d="M0 86 C 200 72, 380 96, 600 82 S 960 70, 1200 80"/>
    </svg>
    <img class="walk-opening-duck" id="walk-opening-duck" data-pose="sitting" src="assets/duck/duck-still.png" width="56" height="56" alt="">
    <div class="walk-opening-words">
      <h1 class="walk-header-title" id="walk-title">duck tabi</h1>
      <p class="walk-state-line" id="walk-state-line" aria-live="polite">…</p>
      <p class="walk-stats-line" id="walk-stats-line"></p>
      <blockquote class="walk-opening-offering" id="walk-opening-offering" hidden>
        <p></p>
        <footer></footer>
      </blockquote>
    </div>
  </section>

  <main class="walk-main">
```

In `js/walk.js`, delete `renderBgMap` (the function and its call in `main`), and delete `DRIFT_SYMBOLS`, `currentSeason`, `spawnDriftParticle`, `startSeasonalDrift` and the `startSeasonalDrift();` call.

Run: `grep -n "renderBgMap\|Drift\|currentSeason\|walk-bgmap\|walk-breathe\|walk-corner" js/walk.js walk.html`
Expected: no output.

In `css/walk.css`, delete the rule blocks for `.walk-bgmap` and every `.walk-bgmap-*` selector (including the `[data-theme="dark"]` and `body.constellation` variants), `.walk-breathe` (and its keyframes and reduced-motion rule), `.walk-drift*` (and its keyframes and reduced-motion rule), `.walk-corner*` (and its media query), `.walk-header` and `.walk-header-duck`. In the shared transition list at lines 66–73, the list now ends at `.walk-dot-pool {`:

```css
.walk-path-stroke,
.walk-path-fiber,
.walk-dot-bleed,
.walk-dot-body,
.walk-dot-pool {
```

Run: `grep -n "bgmap\|breathe\|walk-drift\|walk-corner\|\.walk-header {\|walk-header-duck" css/walk.css`
Expected: no output.

- [ ] **Step 5: Paint the opening**

Append to `css/walk.css`:

```css
/* ---- The opening: the duck where it is right now ----
   js/walk-opening.js sets data-sky (the real hour where the duck is),
   data-weather (the latest entry's) and the duck's data-pose. Text keeps
   one ink per sky, as the homepage story does. */

.walk-opening {
  --op-ink: var(--walk-sky-ink-light);
  --op-muted: var(--walk-sky-muted-light);
  position: relative;
  z-index: 1;
  isolation: isolate;
  min-height: 100svh;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 5.5rem 1.5rem calc(24svh + 2rem);
  overflow: hidden;
  color: var(--op-ink);
}
.walk-opening[data-sky="dusk"],
.walk-opening[data-sky="night"],
[data-theme="dark"] .walk-opening {
  --op-ink: var(--walk-sky-ink-dark);
  --op-muted: var(--walk-sky-muted-dark);
}

.walk-opening-sky { position: absolute; inset: 0; z-index: -3; background: var(--walk-sky-day-base); }
.walk-opening[data-sky="dawn"] .walk-opening-sky { background: radial-gradient(120% 85% at 18% 105%, var(--walk-sky-dawn-glow), transparent 62%), var(--walk-sky-dawn-base); }
.walk-opening[data-sky="day"] .walk-opening-sky { background: radial-gradient(120% 85% at 50% 108%, var(--walk-sky-day-glow), transparent 62%), var(--walk-sky-day-base); }
.walk-opening[data-sky="golden"] .walk-opening-sky { background: radial-gradient(120% 85% at 82% 108%, var(--walk-sky-golden-glow), transparent 64%), var(--walk-sky-golden-base); }
.walk-opening[data-sky="dusk"] .walk-opening-sky { background: radial-gradient(120% 80% at 70% 110%, var(--walk-sky-dusk-glow), transparent 66%), var(--walk-sky-dusk-base); }
.walk-opening[data-sky="night"] .walk-opening-sky { background: radial-gradient(90% 70% at 80% 12%, var(--walk-sky-night-glow), transparent 60%), var(--walk-sky-night-base); }
body.constellation .walk-opening-sky { background: transparent; }
.walk-opening-sky::after {
  content: "";
  position: absolute;
  inset: auto 0 0;
  height: 12svh;
  background: linear-gradient(to bottom, transparent, var(--walk-parchment));
}
body.constellation .walk-opening-sky::after { display: none; }

.walk-opening-weather { position: absolute; inset: 0; z-index: -2; pointer-events: none; overflow: hidden; }
.walk-opening[data-weather="cloud"] .walk-opening-weather {
  background: linear-gradient(to bottom, color-mix(in srgb, var(--op-muted) 20%, transparent), transparent 55%);
}
.walk-opening[data-weather="fog"] .walk-opening-weather {
  background: linear-gradient(to top, color-mix(in srgb, var(--walk-parchment) 85%, transparent), transparent 75%);
}
.walk-opening-weather::before {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  top: -96px;
  bottom: 0;
  opacity: 0;
}
/* One 96px tile, moved exactly one tile per loop, so the fall never jumps. */
.walk-opening[data-weather="rain"] .walk-opening-weather::before {
  opacity: 0.3;
  background: var(--op-ink);
  -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='96'%3E%3Cpath d='M12 4l-4 18M36 52l-4 18' stroke='%23000' stroke-width='1' stroke-linecap='round'/%3E%3C/svg%3E") 0 0 / 48px 96px repeat;
          mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='96'%3E%3Cpath d='M12 4l-4 18M36 52l-4 18' stroke='%23000' stroke-width='1' stroke-linecap='round'/%3E%3C/svg%3E") 0 0 / 48px 96px repeat;
}
.walk-opening[data-weather="snow"] .walk-opening-weather::before {
  opacity: 0.45;
  background: var(--op-muted);
  -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96'%3E%3Cg fill='%23000'%3E%3Ccircle cx='14' cy='10' r='1.6'/%3E%3Ccircle cx='61' cy='37' r='1.2'/%3E%3Ccircle cx='33' cy='71' r='1.4'/%3E%3Ccircle cx='83' cy='84' r='1.1'/%3E%3C/g%3E%3C/svg%3E") 0 0 / 96px 96px repeat;
          mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96'%3E%3Cg fill='%23000'%3E%3Ccircle cx='14' cy='10' r='1.6'/%3E%3Ccircle cx='61' cy='37' r='1.2'/%3E%3Ccircle cx='33' cy='71' r='1.4'/%3E%3Ccircle cx='83' cy='84' r='1.1'/%3E%3C/g%3E%3C/svg%3E") 0 0 / 96px 96px repeat;
}
@media (prefers-reduced-motion: no-preference) {
  .walk-opening[data-weather="rain"] .walk-opening-weather::before { animation: walk-fall 0.7s linear infinite; }
  .walk-opening[data-weather="snow"] .walk-opening-weather::before { animation: walk-fall 8s linear infinite; }
}
@keyframes walk-fall { to { transform: translateY(96px); } }

.walk-opening-moon {
  position: absolute;
  left: var(--moon-x, 70%);
  top: var(--moon-y, 20%);
  transform: translate(-50%, -50%) scale(1.4);
  z-index: -1;
  opacity: 0.92;
}
.walk-opening-moon[hidden] { display: none; }

.walk-opening-ground {
  position: absolute;
  left: 0;
  bottom: 10svh;
  width: 100%;
  height: 12svh;
  z-index: -1;
  overflow: visible;
}
.walk-opening-ridge { fill: var(--op-ink); opacity: 0.06; }
.walk-opening-line {
  fill: none;
  stroke: var(--op-ink);
  stroke-width: 2.2;
  stroke-linecap: round;
  opacity: 0.55;
  vector-effect: non-scaling-stroke;
  filter: url(#brush-fiber);
}

/* The duck stands on the ground line where it crosses the middle
   (y 82 of 120 in the ground's viewBox). */
.walk-opening-duck {
  position: absolute;
  left: 50%;
  bottom: calc(10svh + 12svh * 38 / 120 - 6px);
  width: 56px;
  height: 56px;
  margin-left: -28px;
  transform-origin: 50% 100%;
}
.walk-opening-duck[data-pose="asleep"] { filter: saturate(0.75) brightness(0.9); }
@media (prefers-reduced-motion: no-preference) {
  .walk-opening-duck[data-pose="asleep"] { animation: walk-duck-breathe 6s ease-in-out infinite; }
}
@keyframes walk-duck-breathe { 50% { transform: scaleY(1.04); } }

.walk-opening-words { width: min(100%, 34rem); margin: 0 auto; }
.walk-opening .walk-header-title { color: var(--op-ink); margin: 0 0 1.4rem; font-size: 1.05rem; }
.walk-opening .walk-state-line {
  color: var(--op-ink);
  font-style: normal;
  font-size: clamp(1.15rem, 2.6vw, 1.45rem);
  line-height: 1.5;
}
.walk-opening .walk-stats-line { color: var(--op-muted); }
.walk-opening-offering { margin: 2.4rem 0 0; padding: 0; border: 0; }
.walk-opening-offering[hidden] { display: none; }
.walk-opening-offering p {
  margin: 0;
  font-style: italic;
  font-size: clamp(1.35rem, 3.4vw, 2rem);
  line-height: 1.45;
  color: var(--op-ink);
}
.walk-opening-offering footer {
  margin-top: 0.9rem;
  font-style: italic;
  font-size: 0.92rem;
  color: var(--op-muted);
}
.walk-opening-offering footer:empty { display: none; }

/* The fixed top bar sits over the opening's sky until the paper scrolls
   under it (js/walk-opening.js sets data-topbar-on-sky). */
body[data-topbar-on-sky][data-sky="dusk"] .walk-topbar,
body[data-topbar-on-sky][data-sky="night"] .walk-topbar {
  --walk-ink: var(--walk-sky-ink-dark);
  --walk-ink-soft: rgba(240, 235, 225, 0.62);
}

@media (max-width: 640px) {
  .walk-opening { padding: 4.5rem 1.25rem calc(22svh + 2rem); }
}
```

Reduce `.walk-main`'s top padding now that the opening carries the title: change `padding: 5rem 1.5rem 5rem;` to `padding: 3rem 1.5rem 5rem;` and, in its 640px media query, `padding: 4rem 1rem 4rem;` to `padding: 2rem 1rem 4rem;`.

- [ ] **Step 6: Look at it**

Run: `node scripts/walk/shoot.mjs "$SCRATCH/walk-shots-8" --only walking-day`
Expected: the opening fills the first screen with the day sky, the ground line, the still duck on it, the title and "…" (the renderer arrives in Task 9), and the journal below. No `ERRORS`.

- [ ] **Step 7: Run the walk tests**

Run: `node js/walk-core.test.js && node js/walk-opening-contrast.test.js`
Expected: both `0 failed`.

- [ ] **Step 8: Commit**

```bash
git add walk.html css/walk.css js/walk.js js/walk-opening-contrast.test.js
git commit -m "feat(walk): the opening's sky, weather, ground and duck

It replaces the header, the faint map watermark, the drifting leaves, the
breathing overlay and the corner marks.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: The opening renderer

**Files:**
- Create: `js/walk-opening.js`
- Modify: `walk.html` (scripts), `js/walk.js` (`main`, new `nowMs` and `loadScroll`, remove `renderStateLine`)

**Interfaces:**
- Consumes: `WalkCore.openingState` (Task 6), `window.SunPathMath`, `window.Moon` (`renderMoon(container, phase)`, `getMoonPhase(date)`), the Task 8 markup.
- Produces: `window.WalkOpening.render(feed, { now: number, scroll: object | null })`.

- [ ] **Step 1: Write the renderer**

Create `js/walk-opening.js`:

```js
/* /walk — the opening: the duck where it is right now, under its own sky.
 * Everything shown comes from WalkCore.openingState; this file only writes
 * it into walk.html's #walk-opening. Loaded after js/walk-core.js and
 * js/sunpath-math.js, before js/walk.js.
 */
(function () {
  'use strict';

  var DUCK_SRC = {
    walking: 'assets/duck/duck.gif',
    sitting: 'assets/duck/duck-still.png',
    asleep: 'assets/duck/duck-still.png'
  };

  function renderOffering(offering) {
    var el = document.getElementById('walk-opening-offering');
    if (!el) return;
    el.hidden = !offering;
    if (!offering) return;
    el.querySelector('p').textContent = offering.text;
    el.querySelector('footer').textContent = offering.heard ? '— ' + offering.heard : '';
  }

  function renderMoon(placement, nowMs) {
    var el = document.getElementById('walk-opening-moon');
    if (!el || !window.Moon) return;
    el.hidden = !placement;
    if (!placement) return;
    el.style.setProperty('--moon-x', placement.x + '%');
    el.style.setProperty('--moon-y', placement.y + '%');
    var paint = function () { window.Moon.renderMoon(el, window.Moon.getMoonPhase(new Date(nowMs))); };
    paint();
    // The moon's shading reads the theme; repaint when the toggle changes it.
    new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  function watchTopbar(opening) {
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (entries) {
      document.body.toggleAttribute('data-topbar-on-sky', entries[0].isIntersecting);
    }, { rootMargin: '0px 0px -95% 0px' }).observe(opening);
  }

  function render(feed, opts) {
    var opening = document.getElementById('walk-opening');
    var Core = window.WalkCore;
    if (!opening || !Core || !window.SunPathMath) return;
    var state = Core.openingState(feed, opts.now, opts.scroll, window.SunPathMath);
    opening.dataset.sky = state.sky;
    opening.dataset.weather = state.weather;
    document.body.dataset.sky = state.sky;
    var duck = document.getElementById('walk-opening-duck');
    duck.dataset.pose = state.pose;
    if (duck.getAttribute('src') !== DUCK_SRC[state.pose]) duck.setAttribute('src', DUCK_SRC[state.pose]);
    document.getElementById('walk-state-line').textContent = state.line;
    renderOffering(state.offering);
    renderMoon(state.moon, opts.now);
    watchTopbar(opening);
  }

  window.WalkOpening = { render: render };
})();
```

- [ ] **Step 2: Load it**

In `walk.html`, the script list at the end of `<body>` becomes:

```html
  <script src="js/moon.js"></script>
  <script src="js/universe.js"></script>
  <script src="js/main.js"></script>
  <script src="js/sunpath-math.js" defer></script>
  <script src="js/walk-core.js" defer></script>
  <script src="js/walk-opening.js" defer></script>
  <script src="js/walk.js" defer></script>
```

- [ ] **Step 3: Wire it into the page**

In `js/walk.js`, next to `feedUrl()` add:

```js
  // Lets a local server photograph any hour; production always uses now.
  function nowMs() {
    const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    const at = Date.parse(new URLSearchParams(location.search).get("at") || "");
    return local && !Number.isNaN(at) ? at : Date.now();
  }

  // A road baked after this page shipped may have no scroll yet; the opening
  // then drops the hour rather than guessing the time zone.
  async function loadScroll(route) {
    try {
      const res = await fetch(`assets/walk/scrolls/${encodeURIComponent(route)}.json`);
      if (res.ok) return await res.json();
      if (res.status !== 404) console.warn(`scroll for ${route}: HTTP ${res.status}`);
    } catch (err) {
      console.warn(`scroll for ${route}:`, err);
    }
    return null;
  }
```

Delete `renderStateLine` (the function). In `main`, replace the `renderStateLine(feed);` call with:

```js
    const scroll = await loadScroll(feed.duck.route);
    window.WalkOpening.render(feed, { now: nowMs(), scroll });
```

Run: `grep -n "renderStateLine" js/walk.js`
Expected: no output.

- [ ] **Step 4: Photograph every state**

Run: `node scripts/walk/shoot.mjs "$SCRATCH/walk-shots-9"`
Expected, per line printed:
- `walking-dawn` … `walking-night`: the five skies in order, lines such as `"6 in the morning at Takahara. …The duck is walking."` and `"11 at night at Takahara. … The duck is asleep."` (the fixture's weather decides the middle sentence).
- `resting-*`: `"… The duck is resting."` by day, `asleep` by night; star mode shows the constellation through the sky.
- `weather-*`: rain strokes, snow flecks, fog veil, a cloud wash over dusk.
- `stale`: `"the duck is resting elsewhere"`.
- `no-scroll-file`: a line starting `"At Takahara."`.
- No `ERRORS` on any line.

Open every PNG. Check by eye: the duck stands on the ground line; the moon (when shown) sits in the sky and not behind the words; the top bar's "← pilgrim" is readable over the night sky in light theme; the offering is large and left-aligned. Adjust `css/walk.css` values from Task 8 Step 5 where something reads wrong, and re-shoot that state with `--only`.

- [ ] **Step 5: Run the walk tests**

Run: `node js/walk-core.test.js && node js/walk-opening-contrast.test.js && node js/walk-scrolls.test.js`
Expected: all `0 failed`.

- [ ] **Step 6: Commit**

```bash
git add js/walk-opening.js walk.html js/walk.js css/walk.css
git commit -m "feat(walk): the opening shows the duck where it is right now

Real sky for the hour at the duck's place, the moon where it stands,
the latest weather, the duck asleep, walking or sitting, and today's
offering.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 10: The door

**Files:**
- Modify: `css/walk-story.css` (loaded by `index.html` only), `css/walk.css`
- Test: `js/walk-door.test.js`

**Interfaces:**
- Consumes: `.horizon-duck` (`index.html` line 2140), `#walk-opening-duck` (Task 8).
- Produces: both pages opt into cross-document view transitions, and name the duck `walk-duck` on each side, only when motion is allowed.

- [ ] **Step 1: Write the failing test**

Create `js/walk-door.test.js`:

```js
/* =============================================
   /walk — the door: the horizon-duck carries across into the opening

   Run via:  node js/walk-door.test.js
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

function motionBlock(css) {
  const start = css.indexOf('@media (prefers-reduced-motion: no-preference)');
  if (start < 0) return '';
  let depth = 0;
  for (let i = css.indexOf('{', start); i < css.length; i++) {
    if (css[i] === '{') depth++;
    if (css[i] === '}' && --depth === 0) return css.slice(start, i + 1);
  }
  return '';
}
function doorBlock(css) {
  let from = 0;
  for (;;) {
    const at = css.indexOf('@media (prefers-reduced-motion: no-preference)', from);
    if (at < 0) return '';
    const block = motionBlock(css.slice(at));
    if (block.includes('@view-transition')) return block;
    from = at + 1;
  }
}

const home = doorBlock(read('css/walk-story.css'));
const walk = doorBlock(read('css/walk.css'));
ok(/@view-transition\s*\{\s*navigation:\s*auto;?\s*\}/.test(home), 'the homepage opts in, only when motion is allowed');
ok(/@view-transition\s*\{\s*navigation:\s*auto;?\s*\}/.test(walk), '/walk opts in, only when motion is allowed');
ok(/\.horizon-duck\s*\{[^}]*view-transition-name:\s*walk-duck/.test(home), 'the horizon-duck is named walk-duck');
ok(/\.walk-opening-duck\s*\{[^}]*view-transition-name:\s*walk-duck/.test(walk), 'the opening duck is named walk-duck');
ok(!/@view-transition/.test(read('css/styles.css')), 'the shared stylesheet opts no page in');
ok(/<img class="walk-opening-duck" id="walk-opening-duck"/.test(read('walk.html')), 'the opening duck is in the HTML, ready before any script');
ok(/<link rel="stylesheet" href="css\/walk-story\.css">/.test(read('index.html')), 'the homepage loads walk-story.css');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
```

- [ ] **Step 2: Run it to verify it fails**

Run: `node js/walk-door.test.js`
Expected: FAIL on the four door checks.

- [ ] **Step 3: Open the door on both sides**

Append to `css/walk-story.css`:

```css
/* The door to /walk: the horizon-duck carries across the load into the
   duck tabi opening, which names the other end in css/walk.css. Only
   pages that both opt in transition, and only /walk does. */
@media (prefers-reduced-motion: no-preference) {
  @view-transition { navigation: auto; }
  .horizon-duck { view-transition-name: walk-duck; }
}
```

Append to `css/walk.css`:

```css
/* The door from the homepage's horizon-duck (css/walk-story.css). */
@media (prefers-reduced-motion: no-preference) {
  @view-transition { navigation: auto; }
  .walk-opening-duck { view-transition-name: walk-duck; }
  ::view-transition-group(walk-duck) {
    animation-duration: 900ms;
    animation-timing-function: cubic-bezier(0.2, 0.7, 0.2, 1);
  }
}
```

- [ ] **Step 4: Run it to verify it passes**

Run: `node js/walk-door.test.js`
Expected: `7 passed, 0 failed`.

- [ ] **Step 5: Ask the user to walk through it**

Headless screenshots cannot show a transition. Ask the user to run, in their own terminal, `python3 -m http.server 8787 --bind 0.0.0.0` from the repo root, then:
- In Chrome on the Mac: open `http://localhost:8787/`, scroll to the horizon-duck, click it; the duck should fly into the opening. Press back; it should fly home.
- On an iPhone on the same network: open `http://<mac's LAN address>:8787/` and do the same. Either the duck carries across, or the page loads cleanly without it.
- With Reduce Motion on: no transition at all.

Record what the user reports in the task report. If the back navigation's flight looks wrong (the horizon-duck far off-screen), tell the controller; do not add scripts to suppress it without the user's say.

- [ ] **Step 6: Commit**

```bash
git add css/walk-story.css css/walk.css js/walk-door.test.js
git commit -m "feat(walk): the horizon-duck is a door into the duck's opening

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 11: Weight, the phone, and the user's sign-off

**Files:**
- Modify: `js/page-weight.test.js` (`walk.html`, `index.html` entries), and `css/walk.css` only if the phone overflow is real

**Interfaces:**
- Consumes: everything above.
- Produces: a branch whose every test passes, with the weight increase recorded and the opening line approved.

- [ ] **Step 1: Measure the weight**

Run: `node js/page-weight.test.js`
Expected: FAIL on `walk.html` (sunpath-math.js alone is about +14 KB gzipped; the removals take some back) and on `index.html` (a few hundredths for the door). Note both reported figures.

- [ ] **Step 2: Record it**

In `js/page-weight.test.js`, set `'walk.html'` and `'index.html'` to the measured figures, each with a comment line above in the file's existing style, for example:

```js
  // +<delta> (<new>): the opening — the duck's own sky, moon, weather and pose (js/sunpath-math.js +13.96 for the sun and moon, js/walk-opening.js, js/walk-core.js and css/walk.css for the opening; the watermark, drift and breathing overlay removed from js/walk.js and css/walk.css).
  'walk.html':                                  <new>,
```

```js
  // +<delta> (<new>): the door to /walk — the horizon-duck's view transition (css/walk-story.css).
  'index.html':                                 <new>,
```

Run: `node js/page-weight.test.js`
Expected: `all green`.

- [ ] **Step 3: The phone overflow**

Run: `node scripts/walk/shoot.mjs "$SCRATCH/walk-shots-11"`
If any shot prints `OVERFLOW`, find the element with this expression in a shot (add it temporarily to `shoot.mjs`'s probe, then revert):

```js
[...document.querySelectorAll('body *')].filter((el) => el.getBoundingClientRect().right > innerWidth + 1).slice(0, 5).map((el) => el.className || el.tagName)
```

Fix it in `css/walk.css` at the element it names (typically `min-width: 0` on a grid child, or `overflow-wrap: anywhere` on a long unbroken name), re-shoot, and confirm no shot prints `OVERFLOW`. If no shot overflowed, record that the 2026-12-16 headless clipping was a screenshot artifact (Chrome's `--window-size` minimum), not a page bug.

- [ ] **Step 4: Every test**

Run:
```bash
node scripts/walk/scroll-core.test.mjs && node scripts/walk/elevation.test.mjs && node scripts/walk/bake-scrolls.test.mjs \
  && node js/walk-scrolls.test.js && node js/walk-core.test.js && node js/walk-opening-contrast.test.js \
  && node js/walk-door.test.js && node js/page-weight.test.js && node scripts/bake-daylight-routes.test.js \
  && node js/walk-story-contrast.test.js
```
Expected: every file reports `0 failed` (page-weight: `all green`).

- [ ] **Step 5: The user's sign-off on the opening line**

Show the user the printed opening lines from Step 3's run (one per shot), and the five sky screenshots plus `resting-night-star` and `weather-rain`. Ask them to approve the phrasing pattern (`<hour> at <place>. <Weather>. The duck is <asleep | walking | sitting | resting>.`) or give changes. Apply any wording change in `hourPhrase`/`openingLine` with its tests updated first, re-run Step 4, and show the changed lines again.

- [ ] **Step 6: Commit**

```bash
git add js/page-weight.test.js css/walk.css
git commit -m "chore(walk): record the opening's weight

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

Do not push or open a PR; the controller asks the user.
