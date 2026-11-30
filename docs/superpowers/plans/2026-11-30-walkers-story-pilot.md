# Walkers Story: Engine and Sarah Pilot. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn `/walkers/sarah` into a scroll story. Her chapter's prose
scrolls in cards over a sticky stage. The stage holds her route drawn live on
the real Stillwater streets, plus a phone whose screens copy the iOS app. Also
fix the walker back link and underlines on every walker page.

**Architecture:**
- A chapter becomes a story page when `walkers/_src/<slug>/basemap.json`
  exists. The other eleven keep the current template until Plan 3.
- At build time, node does the following:
  - parses the chapter into sections
  - chunks the sections into cards
  - renders the stage (an SVG basemap with the route and pins), the phone
    screens and the close
  - embeds the walk's story data as JSON
- In the browser, a small DOM driver (`js/walkers-story.js`) scrolls time
  forward through a pure core (`js/walkers-story-core.js`).

**Tech Stack:**
- Node 22 ESM build scripts, with no npm dependencies.
- Vanilla browser JS in the UMD pattern (the core runs under node).
- Plain node test files using the repo's `ok()` harness.
- Static GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-11-29-walkers-story-redesign-design.md`.
This plan covers the spec's **Stage 1** ("Engine and Sarah (pilot)"). Plans 2–5
cover the rest of the screen library, the other eleven chapters, the index and
the polish.

**Approved mockups:** `docs/walkers/redesign/story-sarah-mockup.html` is the
visual reference. Open it in a browser and compare it against your output.

## Global Constraints

- Never put new code in `css/styles.css` or `js/main.js`. Both are shared
  site-wide, and the page-weight ratchet would fail on pages this work never
  touched.
- No npm dependencies, no map library, no tiles, and no network access at
  build or page time. Only `scripts/walkers/basemap.mjs` touches the network,
  and only when run by hand.
- `node scripts/walkers/build.mjs --check` must stay offline and
  deterministic. The pre-commit hook runs it, along with the sunpath check
  and `scripts/validate-metadata.mjs`.
- Never commit with `--no-verify`. Every commit message ends with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- The chapter prose is not edited. The only change to
  `walkers/_src/sarah/chapter.html` is adding `screen="…"` attributes to
  `<note>` tags.
- Never show the intention suggestion chips ("Recent", "Suggested") or the
  podcast, anywhere.
- Every UI string a phone screen shows is copied verbatim from `pilgrim-ios`
  and recorded in `docs/walkers/redesign/ui-strings.json` with its source
  file.
- Phone palette: the iOS dark asset catalog.

  | Token | Hex |
  |---|---|
  | parchment | `#1C1914` |
  | parchmentSecondary | `#262118` |
  | parchmentTertiary | `#30291F` |
  | ink | `#F0EBE1` |
  | stone | `#B8976E` |
  | fog | `#948E88` |
  | dawn | `#D4A87A` |
  | rust | `#C47E63` |
  | moss | `#95A888` |

- Phone fonts: Cormorant Garamond and Lato. `Constants.Typography`:
  - timer: Lato 48
  - statValue: Lato 20
  - heading: Cormorant SemiBold 17
  - body: Cormorant 17
  - caption: Lato 12
  - displayMedium: Cormorant Light 28
- Story pages are dark whatever the site theme is. They load
  `/css/styles.css`, `/css/walkers-base.css` and `/css/walkers-story.css`.
  They do NOT load `js/main.js`, `js/moon.js` or the moon toggle.
- Under `prefers-reduced-motion: reduce`, nothing animates:
  - the camera jumps instead of easing
  - the fog is static
  - the bubbles and the typed intention show their full text at once
- With JS off, the page is a complete article:
  - The stage shows the whole route and every pin.
  - The cards flow as an article.
  - The phone is hidden.
- The map attribution "Map data © OpenStreetMap contributors" appears on the
  stage and in the close.
- Positions along the route use the **index-proportional** mapping that
  `scripts/walkers/prompt-input.mjs` uses. The point at time `t` is
  `route[(t / active) * (n - 1)]`, interpolated, where
  `active = durations.walk + durations.talk + durations.meditate`. The pins
  then land where the prompt's GPS lines say they do.
- Units: `walk.locale === 'en-US'` gets miles and feet, matching the iOS
  `%.2f mi` / `%.0f ft`. Any other locale gets km and m.

## Review Focus

1. **A chapter with no basemap.json** (the other eleven) must still build
   with the old template, byte-identical to today. Task 6 adds a test that
   John's page is unchanged.
2. **The time at the edges.** At t = 0, at t = total, past the last card, and
   before the first card, the core must never produce NaN or out-of-range
   positions or clocks. That was the old seal-tooltip bug. Task 3 tests it.
3. **A `screen=` value that isn't in the library** (a typo) must fail the
   build with the line number, not render a blank phone. Task 4 tests it.
4. **The claims guard and the phone.** The phone's prompt screen holds the
   Creative prompt, which mentions "haiku". The claims test must exclude it
   the way it excludes `<details class="w-prompt-full">`, or it fails falsely.
   Task 6 tests it.
5. **Storage blocked or JS off.** Reading state and chapter-end tracking
   (`js/walkers.js`) must still work on the story page. The page must read
   fully without JS. Task 6 tests the markup hooks; Task 8 checks it in the
   browser.

---

## File Structure

| File | Responsibility |
|---|---|
| `css/walkers-base.css` (new) | `.walkers-back` link, and no block underlines, for every walker page |
| `scripts/walkers/basemap.mjs` (new) | Overpass fetch (CLI only), projection, simplification, ring assembly; writes `basemap.json` |
| `walkers/_src/sarah/basemap.json` (new, generated then committed) | Sarah's streets, water and labels in metres around an origin |
| `js/walkers-story-core.js` (new, UMD) | Pure maths: route prep, position and ascent at a fraction, time from scroll, talk seconds, camera targets, formatting |
| `scripts/walkers/chapter.mjs` (modify) | Allow `screen` on `<note>`; also return `sections` |
| `scripts/walkers/story-cards.mjs` (new) | Sections → cards (time, camera, screen, recording, end) and the reply-line finder |
| `scripts/walkers/screens/*.mjs` (new) | The phone frame and eight screens; each exports `STRINGS` and `render(ctx)` |
| `docs/walkers/redesign/ui-strings.json` (new) | Every phone UI string with its iOS source file |
| `walkers/_src/sarah/screens.json` (new) | Screen content the walk data lacks (search results) |
| `scripts/walkers/story-page.mjs` (new) | The whole story page HTML |
| `scripts/walkers/template.mjs` (modify) | Route to `renderStoryPage` when a basemap is given; back-link class and base CSS |
| `scripts/walkers/build.mjs` (modify) | Load `basemap.json` and `screens.json` when present |
| `scripts/walkers/contents.mjs` (modify) | Back link and base CSS |
| `css/walkers-story.css` (new) | Stage, cards, phone, close |
| `js/walkers-story.js` (new) | DOM driver (scroll → core → DOM), paused off screen |
| `js/walkers-claims.test.js`, `js/walkers-contrast.test.js`, `js/page-weight.test.js` (modify) | Exclude the phone prompt; story palette contrast; re-pin Sarah |

Tests: `scripts/walkers/basemap.test.mjs`, `js/walkers-story-core.test.js`,
`scripts/walkers/story-cards.test.mjs`, `js/walkers-screens.test.js`,
`js/walkers-story.test.js`, plus additions to the existing chapter, template
and contents tests.

Run any single test with `node <file>`. Every test file exits non-zero on
failure.

---

### Task 1: Back link and underlines on every walker page

**Files:**
- Create: `css/walkers-base.css`
- Modify: `scripts/walkers/template.mjs` (head `<link>`s; `class="guide-back"` → `class="walkers-back"`)
- Modify: `scripts/walkers/contents.mjs` (same, and the link text "← pilgrimapp.org" with `href="/"`)
- Test: `scripts/walkers/template.test.mjs`, `scripts/walkers/contents.test.mjs`

**Interfaces:**
- Produces: the CSS classes `.walkers-back` and `body.walker` link reset.
  Every later page loads `/css/walkers-base.css`.

- [ ] **Step 1: Write the failing tests.** Append the following to
  `scripts/walkers/template.test.mjs`, before its summary lines:

```js
console.log('\n=== back link and underlines ===\n');
ok(/<a href="\/walkers" class="walkers-back">&larr; Twelve Walkers<\/a>/.test(page), 'chapter back link uses the shared walkers-back style');
ok(/<link rel="stylesheet" href="\/css\/walkers-base.css">/.test(page), 'chapter loads walkers-base.css');
const baseCss = readFileSync(new URL('../../css/walkers-base.css', import.meta.url), 'utf8');
ok(/\.walkers-back\s*\{[^}]*position:\s*fixed[^}]*font-size:\s*0\.75rem/.test(baseCss), 'walkers-back matches guide: fixed, 0.75rem');
ok(/body\.walker a\s*\{[^}]*border-bottom:\s*0/.test(baseCss), 'no full-width underlines on walker links');
```

Then append this to `scripts/walkers/contents.test.mjs`:

```js
console.log('\n=== back link ===\n');
ok(/<a href="\/" class="walkers-back">&larr; pilgrimapp\.org<\/a>/.test(page), 'index back link reads ← pilgrimapp.org');
ok(/<link rel="stylesheet" href="\/css\/walkers-base.css">/.test(page), 'index loads walkers-base.css');
```

- [ ] **Step 2: Run both tests and confirm they fail.**
  - `node scripts/walkers/template.test.mjs`: FAIL on "shared walkers-back style".
  - `node scripts/walkers/contents.test.mjs`: FAIL on "← pilgrimapp.org".

- [ ] **Step 3: Create `css/walkers-base.css`.**

```css
/* Twelve Walkers: shared by every walker page. The back link matches
   guide.html's .guide-back; links never draw the site's block underline. */
.walkers-back {
  position: fixed;
  top: 1.5rem;
  left: 1.5rem;
  z-index: 30;
  font-family: var(--font-ui, 'Lato', sans-serif);
  font-size: 0.75rem;
  letter-spacing: 0.05em;
  color: var(--fog, #948E88);
  text-decoration: none;
  border-bottom: none;
  transition: color 0.2s ease;
}
.walkers-back:hover,
.walkers-back:focus-visible { color: var(--stone, #B8976E); }

body.walker a { border-bottom: 0; text-decoration: none; }
body.walker a:hover { border-bottom: 0; }
```

- [ ] **Step 4: Make the edits.**
  - In `template.mjs` (old chapter page): after
    `<link rel="stylesheet" href="/css/styles.css">`, add
    `<link rel="stylesheet" href="/css/walkers-base.css">`.
  - In `template.mjs`: replace `<a href="/walkers" class="guide-back">` with
    `<a href="/walkers" class="walkers-back">`.
  - In `contents.mjs`: add the same `<link>` after styles.css.
  - In `contents.mjs`: replace its back link with
    `<a href="/" class="walkers-back">&larr; pilgrimapp.org</a>`. Find the
    current one with `grep -n guide-back scripts/walkers/contents.mjs`.
  - `css/walkers.css` and `css/walkers-index.css` may give row and sentence
    links their own hover colour, but never `border-bottom` across a block.
    Remove any `border-bottom` hover rule on `.wi-sentence` if one exists.

- [ ] **Step 5: Rebuild and run the tests.**

Run:
```
node scripts/walkers/build.mjs
node scripts/walkers/template.test.mjs
node scripts/walkers/contents.test.mjs
node js/page-weight.test.js
```

Expected:
- PASS for all three test files.
- Page weight: every walker page grows by the size of `walkers-base.css`
  (≈0.3 KB gzipped). Re-pin the 13 walker baselines in
  `js/page-weight.test.js` to the printed values, with the comment
  `// +0.3 (2026-11-30): css/walkers-base.css — the shared back link and no block underlines.`
  No other baseline may move.

- [ ] **Step 6: Commit.**

```bash
git add css/walkers-base.css scripts/walkers/template.mjs scripts/walkers/contents.mjs scripts/walkers/*.test.mjs js/page-weight.test.js walkers/
git commit -m "fix(walkers): the back link matches the site, and links stop underlining whole rows

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Basemaps from OpenStreetMap

**Files:**
- Create: `scripts/walkers/basemap.mjs`
- Create: `scripts/walkers/basemap.test.mjs`
- Create (generated): `walkers/_src/sarah/basemap.json`

**Interfaces:**
- Produces, all exported from `basemap.mjs`:
  - `routeOrigin(route) → {lat, lon}`: the mean of the route points.
  - `projector(origin) → (lat, lon) => [x, y]`: metres. x is east, y is
    south (SVG down).
  - `rdp(points, eps) → points`
  - `assembleRings(segments) → rings`. Segments are `[[x, y], …]` arrays;
    they are joined end to end, reversing where needed, with a 0.5 m
    tolerance.
  - `pathD(points, close = false) → 'M x yLx y…[Z]'`, with integer metres.
  - `basemapFromOsm(osm, { origin, radius }) → { major: string[], res: string[], foot: string[], water: string[], river: string[] }`
  - `frameFor(route) → { south, west, north, east, radius }`: the route
    bounds plus a margin (`max(600 m, 0.6 × extent)`), widened to at least
    16:9 so the stage has no empty edges.
  - `basemap.json` shape:
    `{ "origin": {lat, lon}, "radius": number, "labels": [{text, lat, lon, kind}], "major": [...], "res": [...], "foot": [...], "water": [...], "river": [...] }`.
    `kind` is `water`, `park` or `street`.

- [ ] **Step 1: Write the failing test** in `scripts/walkers/basemap.test.mjs`.

```js
// Run via: node scripts/walkers/basemap.test.mjs
import { readFileSync, existsSync } from 'node:fs';
import { routeOrigin, projector, rdp, assembleRings, pathD, basemapFromOsm, frameFor } from './basemap.mjs';
let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };

console.log('\n=== projection ===\n');
const o = { lat: 45, lon: -93 };
const P = projector(o);
ok(P(45, -93)[0] === 0 && P(45, -93)[1] === 0, 'origin projects to 0,0');
ok(Math.abs(P(45.001, -93)[1] + 111.32) < 0.01, 'north is up (negative y), 111.32 m per millidegree');
ok(Math.abs(P(45, -92.999)[0] - 111.32 * Math.cos(Math.PI / 4)) < 0.01, 'east is +x, scaled by cos(lat)');
const route = [{ lat: 45, lon: -93 }, { lat: 45.002, lon: -93.002 }];
ok(routeOrigin(route).lat === 45.001 && routeOrigin(route).lon === -93.001, 'origin is the mean point');

console.log('\n=== simplification and rings ===\n');
ok(rdp([[0, 0], [5, 0.2], [10, 0]], 1).length === 2, 'a near-straight line drops its middle');
ok(rdp([[0, 0], [5, 4], [10, 0]], 1).length === 3, 'a real bend is kept');
const rings = assembleRings([[[0, 0], [10, 0]], [[10, 10], [10, 0]], [[10, 10], [0, 0]]]);
ok(rings.length === 1 && rings[0].length === 4, 'three outer segments, one reversed, join into one ring');
ok(pathD([[0.4, 1.6], [10, 0]], true) === 'M0 2L10 0Z', 'path data in whole metres, closed with Z');

console.log('\n=== OSM elements ===\n');
const g = (pts) => pts.map(([lat, lon]) => ({ lat, lon }));
const osm = { elements: [
  { type: 'way', tags: { highway: 'primary' }, geometry: g([[45, -93], [45.001, -93]]) },
  { type: 'way', tags: { highway: 'residential' }, geometry: g([[45, -93.001], [45.001, -93.001]]) },
  { type: 'way', tags: { highway: 'footway' }, geometry: g([[45, -93.0005], [45.0005, -93.0005]]) },
  { type: 'way', tags: { highway: 'motorway' }, geometry: g([[46, -93], [46.001, -93]]) },
  { type: 'way', tags: { waterway: 'river' }, geometry: g([[45, -92.999], [45.002, -92.999]]) },
  { type: 'relation', tags: { natural: 'water' }, members: [
    { role: 'outer', geometry: g([[45, -93], [45, -92.998]]) },
    { role: 'outer', geometry: g([[45.001, -92.998], [45, -92.998]]) },
    { role: 'outer', geometry: g([[45.001, -92.998], [45, -93]]) },
    { role: 'inner', geometry: g([[45.0004, -92.9994], [45.0006, -92.9994]]) }
  ] }
] };
const bm = basemapFromOsm(osm, { origin: o, radius: 2000 });
ok(bm.major.length === 1, 'primary is a major road; a motorway 111 km away is outside the radius');
ok(bm.res.length === 1 && bm.foot.length === 1, 'residential and footway sorted');
ok(bm.river.length === 1, 'a river line is kept');
ok(bm.water.length === 1 && bm.water[0].endsWith('Z'), 'the water relation becomes one closed ring; inner members are skipped');

console.log('\n=== frame ===\n');
const f = frameFor([{ lat: 45, lon: -93 }, { lat: 45.01, lon: -93 }]);
const wM = (f.east - f.west) * 111320 * Math.cos(45 * Math.PI / 180), hM = (f.north - f.south) * 111320;
ok(f.south < 45 && f.north > 45.01, 'frame contains the route with margin');
ok(wM / hM >= 16 / 9 - 0.01, 'frame is at least 16:9 so the stage never shows empty edges (' + (wM / hM).toFixed(2) + ')');

console.log('\n=== Sarah\'s committed basemap ===\n');
const file = new URL('../../walkers/_src/sarah/basemap.json', import.meta.url);
ok(existsSync(file), 'sarah/basemap.json exists');
if (existsSync(file)) {
  const raw = readFileSync(file, 'utf8');
  const b = JSON.parse(raw);
  ok(raw.length <= 60 * 1024, 'within the 60 KB budget (' + (raw.length / 1024).toFixed(1) + ' KB)');
  ok(b.water.length > 0 && b.res.length > 50, 'has the river and the town\'s streets');
  ok(b.labels.some((l) => l.text === 'St. Croix River' && l.kind === 'water'), 'labels the river');
  ok(Math.abs(b.origin.lat - 45.0581) < 0.01, 'origin sits in Stillwater');
}

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((x) => console.log('  - ' + x)); }
process.exit(failed ? 1 : 0);
```

- [ ] **Step 2: Run the test and confirm it fails.**

Run: `node scripts/walkers/basemap.test.mjs`
Expected: it crashes with `Cannot find module … basemap.mjs`.

- [ ] **Step 3: Implement `scripts/walkers/basemap.mjs`.**

```js
#!/usr/bin/env node
// A walker's real streets and water, from OpenStreetMap, baked once by hand:
//   node scripts/walkers/basemap.mjs sarah
// The build never fetches; it reads the committed basemap.json.
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const M_PER_DEG = 111320;
const MAJOR = /^(motorway|trunk|primary|secondary|tertiary)(_link)?$/;
const RES = /^(residential|unclassified|living_street|service)$/;
const FOOT = /^(footway|path|steps|pedestrian|cycleway|track|bridleway)$/;
const MIRRORS = [
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter'
];

export function routeOrigin(route) {
  const n = route.length;
  const r6 = (v) => Math.round(v * 1e6) / 1e6;
  return { lat: r6(route.reduce((a, p) => a + p.lat, 0) / n), lon: r6(route.reduce((a, p) => a + p.lon, 0) / n) };
}

export function projector(origin) {
  const k = Math.cos(origin.lat * Math.PI / 180);
  return (lat, lon) => [(lon - origin.lon) * k * M_PER_DEG, -(lat - origin.lat) * M_PER_DEG];
}

export function rdp(pts, eps) {
  if (pts.length < 3) return pts;
  const a = pts[0], b = pts[pts.length - 1];
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  let dmax = 0, idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / len;
    if (d > dmax) { dmax = d; idx = i; }
  }
  if (dmax <= eps) return [a, b];
  return [...rdp(pts.slice(0, idx + 1), eps).slice(0, -1), ...rdp(pts.slice(idx), eps)];
}

const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.5;

export function assembleRings(segments) {
  const todo = segments.map((s) => s.slice());
  const rings = [];
  while (todo.length) {
    let ring = todo.shift();
    for (let grew = true; grew;) {
      grew = false;
      for (let i = 0; i < todo.length; i++) {
        const s = todo[i], end = ring[ring.length - 1];
        if (same(end, s[0])) ring = ring.concat(s.slice(1));
        else if (same(end, s[s.length - 1])) ring = ring.concat(s.slice(0, -1).reverse());
        else continue;
        todo.splice(i, 1); grew = true; break;
      }
    }
    rings.push(ring);
  }
  return rings;
}

export function pathD(pts, close = false) {
  return 'M' + pts.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`).join('L') + (close ? 'Z' : '');
}

export function basemapFromOsm(osm, { origin, radius }) {
  const P = projector(origin);
  const proj = (geom) => geom.filter(Boolean).map((g) => P(g.lat, g.lon));
  const near = (pts) => pts.some(([x, y]) => Math.abs(x) < radius && Math.abs(y) < radius);
  const out = { major: [], res: [], foot: [], water: [], river: [] };
  for (const e of osm.elements) {
    const t = e.tags || {};
    if (e.type === 'way' && t.highway && e.geometry) {
      const pts = rdp(proj(e.geometry), 1.5);
      if (!near(pts)) continue;
      const key = MAJOR.test(t.highway) ? 'major' : RES.test(t.highway) ? 'res' : FOOT.test(t.highway) ? 'foot' : null;
      if (key) out[key].push(pathD(pts));
    } else if (e.type === 'way' && t.waterway && e.geometry) {
      const pts = rdp(proj(e.geometry), 3);
      if (near(pts)) out.river.push(pathD(pts));
    } else if (e.type === 'way' && t.natural === 'water' && e.geometry) {
      const pts = rdp(proj(e.geometry), 3);
      if (near(pts)) out.water.push(pathD(pts, true));
    } else if (e.type === 'relation' && t.natural === 'water' && e.members) {
      const outer = e.members.filter((m) => m.role === 'outer' && m.geometry).map((m) => proj(m.geometry));
      for (const ring of assembleRings(outer)) {
        const pts = rdp(ring, 3);
        if (near(pts)) out.water.push(pathD(pts, true));
      }
    }
  }
  return out;
}

export function frameFor(route) {
  const lats = route.map((p) => p.lat), lons = route.map((p) => p.lon);
  const s = Math.min(...lats), n = Math.max(...lats), w = Math.min(...lons), e = Math.max(...lons);
  const k = Math.cos(((s + n) / 2) * Math.PI / 180);
  const hM = (n - s) * M_PER_DEG, wM = (e - w) * M_PER_DEG * k;
  const margin = Math.max(600, 0.6 * Math.max(hM, wM));
  let H = hM + 2 * margin, W = wM + 2 * margin;
  if (W / H < 16 / 9) W = H * 16 / 9;
  const cy = (s + n) / 2, cx = (w + e) / 2;
  const dLat = H / 2 / M_PER_DEG, dLon = W / 2 / (M_PER_DEG * k);
  return { south: cy - dLat, west: cx - dLon, north: cy + dLat, east: cx + dLon, radius: Math.ceil(Math.max(W, H) / 2) };
}

async function fetchOverpass({ south, west, north, east }) {
  const b = [south, west, north, east].map((v) => v.toFixed(5)).join(',');
  const q = `[out:json][timeout:60];(way["highway"](${b});way["natural"="water"](${b});relation["natural"="water"](${b});way["waterway"~"river|stream|canal"](${b}););out geom(${b});`;
  for (const url of MIRRORS) {
    for (let attempt = 0, wait = 4000; attempt < 3; attempt++, wait *= 2) {
      const res = await fetch(url, { method: 'POST', body: new URLSearchParams({ data: q }), headers: { 'User-Agent': 'pilgrim-landing-basemap' } }).catch(() => null);
      if (res && res.ok) return res.json();
      console.error(`${url}: ${res ? res.status : 'network error'}; retrying in ${wait / 1000}s`);
      await new Promise((r) => setTimeout(r, wait));
    }
  }
  throw new Error('every Overpass mirror failed; try again later');
}

async function main(slug) {
  if (!slug) throw new Error('usage: node scripts/walkers/basemap.mjs <slug>');
  const dir = resolve(dirname(fileURLToPath(import.meta.url)), '../../walkers/_src', slug);
  const walk = JSON.parse(await readFile(resolve(dir, 'walk.json'), 'utf8'));
  const outFile = resolve(dir, 'basemap.json');
  const labels = existsSync(outFile) ? JSON.parse(await readFile(outFile, 'utf8')).labels : [];
  const frame = frameFor(walk.route);
  const origin = routeOrigin(walk.route);
  const osm = await fetchOverpass(frame);
  const bm = basemapFromOsm(osm, { origin, radius: frame.radius });
  const json = JSON.stringify({ origin, radius: frame.radius, labels, ...bm });
  await writeFile(outFile, json + '\n');
  console.log(`wrote ${outFile} (${(json.length / 1024).toFixed(1)} KB; ${bm.res.length} streets, ${bm.water.length} water)`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main(process.argv[2]);
```

- [ ] **Step 4: Run the unit sections of the test.**

Run: `node scripts/walkers/basemap.test.mjs`
Expected: everything passes except the four "Sarah's committed basemap"
checks.

- [ ] **Step 5: Fetch Sarah's basemap and add her labels.**

Run: `node scripts/walkers/basemap.mjs sarah`. This needs the network. On
failure it retries the mirrors.
Expected: `wrote …/sarah/basemap.json (… KB; … streets, … water)`.

Then edit the file's `"labels"` (it starts as `[]`) to exactly:

```json
[{"text":"St. Croix River","lat":45.056,"lon":-92.7995,"kind":"water"},
 {"text":"Lowell Park","lat":45.0563,"lon":-92.8027,"kind":"park"},
 {"text":"Pioneer Park","lat":45.0612,"lon":-92.8092,"kind":"park"},
 {"text":"Main St","lat":45.0548,"lon":-92.8058,"kind":"street"},
 {"text":"Lift Bridge","lat":45.0589,"lon":-92.8022,"kind":"street"}]
```

The labels are the places Sarah's prose names. A later re-fetch keeps them.
If the file is over 60 KB, raise the road RDP eps from 1.5 to 2.5 and
re-run.

- [ ] **Step 6: Run the test and confirm it passes.**

Run: `node scripts/walkers/basemap.test.mjs`
Expected: PASS, with every check ticked.

- [ ] **Step 7: Commit.**

```bash
git add scripts/walkers/basemap.mjs scripts/walkers/basemap.test.mjs walkers/_src/sarah/basemap.json
git commit -m "feat(walkers): bake each walk's real streets and water from OpenStreetMap

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: The story core

**Files:**
- Create: `js/walkers-story-core.js`
- Create: `js/walkers-story-core.test.js`

**Interfaces:**
- Produces: the global `WalkersStoryCore` (and `module.exports`) with:
  - `prepare(route) → { pts: [[x, y]], alt: number[], ascent: number[], bounds: {x, y, w, h} }`.
    `route` is `[[x, y, altMetres], …]`. `ascent[i]` is the cumulative
    positive climb in metres up to point i.
  - `positionAt(prep, frac) → { x, y, ascent }`. `frac` is clamped to
    [0, 1], and the point is interpolated by index.
  - `timeFromScroll(centers, times, probe) → { index, t }`. `centers` are
    the card centres in viewport px, ascending. `index` is the last card
    whose centre is at or above the probe (0 if none). `t` is interpolated
    toward the next card's time.
  - `localProgress(top, height, probe) → 0..1`
  - `talkSeconds(recordings, t) → seconds`. Each `{at, seconds}` counts
    `clamp(t - at, 0, seconds)`.
  - `cameraTarget(mode, ctx) → { x, y, w }`. `mode` is `'overview'`,
    `'start'` or `'follow'`. `ctx = { pos: {x, y}, start: {x, y}, bounds, aspect, narrow }`,
    where `aspect` is viewport height / width.
  - `ease(cam, target, k) → cam` (it mutates and returns `cam`)
  - `fmtClock(s)`: `'m:ss'`, or `'h:mm:ss'` when ≥ 3600, as iOS
    `formatDuration` does. NaN and negatives read `'0:00'`.
  - `fmtWall(startMinutes, t) → 'h:mm'`: 12-hour, no am/pm, like the iOS
    status bar.
  - `fmtDistance(m, imperial) → '0.61 mi' | '0.98 km'`
  - `fmtElevation(m, imperial) → '151 ft' | '46 m'`
  - `revealCount(n, local) → Math.ceil(Math.min(1, local * 1.5) * n)`

- [ ] **Step 1: Write the failing test** in `js/walkers-story-core.test.js`.

```js
/* Run via: node js/walkers-story-core.test.js */
'use strict';
const C = require('./walkers-story-core.js');
let passed = 0, failed = 0; const failures = [];
function ok(c, l) { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } }
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;

console.log('\n=== route ===\n');
const prep = C.prepare([[0, 0, 200], [100, 0, 210], [100, 100, 205], [0, 100, 220]]);
ok(near(prep.ascent[3], 25), 'ascent counts climbs only (10 + 15)');
ok(prep.bounds.x === 0 && prep.bounds.w === 100 && prep.bounds.h === 100, 'bounds');
let p = C.positionAt(prep, 0); ok(p.x === 0 && p.y === 0, 'start at frac 0');
p = C.positionAt(prep, 1); ok(p.x === 0 && p.y === 100, 'end at frac 1');
p = C.positionAt(prep, 0.5); ok(near(p.x, 100) && near(p.y, 50), 'index-proportional: half way is mid second leg');
p = C.positionAt(prep, 1.7); ok(p.x === 0 && p.y === 100, 'frac past 1 clamps');
p = C.positionAt(prep, NaN); ok(p.x === 0 && p.y === 0 && !Number.isNaN(p.ascent), 'NaN frac reads as the start, never NaN');

console.log('\n=== time from scroll ===\n');
const centers = [100, 600, 1100], times = [0, 420, 900];
ok(C.timeFromScroll(centers, times, 50).t === 0 && C.timeFromScroll(centers, times, 50).index === 0, 'above the first card: t = 0');
ok(C.timeFromScroll(centers, times, 350).t === 210, 'half way between cards 0 and 1');
ok(C.timeFromScroll(centers, times, 600).index === 1, 'on a card centre, that card');
ok(C.timeFromScroll(centers, times, 5000).t === 900, 'past the last card: its time');
ok(C.localProgress(100, 200, 200) === 0.5 && C.localProgress(100, 200, 0) === 0 && C.localProgress(100, 200, 900) === 1, 'local progress clamps');

console.log('\n=== talk ===\n');
const recs = [{ at: 420, seconds: 14 }, { at: 900, seconds: 21 }];
ok(C.talkSeconds(recs, 419) === 0, 'before the first recording');
ok(C.talkSeconds(recs, 427) === 7, 'mid recording');
ok(C.talkSeconds(recs, 2700) === 35, 'after both: their sum');

console.log('\n=== camera ===\n');
const bounds = { x: -300, y: -500, w: 600, h: 1000 };
const ov = C.cameraTarget('overview', { pos: { x: 0, y: 0 }, start: { x: 0, y: 0 }, bounds, aspect: 900 / 1440, narrow: false });
ok(ov.w * (900 / 1440) >= bounds.h * 1.2, 'overview shows the whole route height');
ok(ov.w >= bounds.w * 2, 'overview leaves room either side for the cards and phone');
const fo = C.cameraTarget('follow', { pos: { x: 50, y: 60 }, start: { x: 0, y: 0 }, bounds, aspect: 0.6, narrow: false });
ok(fo.w === 1500 && near(fo.x, 110) && near(fo.y, 0), 'follow frames ~1500 m around the puck');
ok(C.cameraTarget('follow', { pos: { x: 0, y: 0 }, start: { x: 0, y: 0 }, bounds, aspect: 2, narrow: true }).w === 900, 'follow is closer on a phone');
const cam = { x: 0, y: 0, w: 100 }; C.ease(cam, { x: 10, y: 0, w: 100 }, 0.5); ok(cam.x === 5, 'ease moves part way');

console.log('\n=== formatting ===\n');
ok(C.fmtClock(0) === '0:00' && C.fmtClock(684) === '11:24' && C.fmtClock(2700) === '45:00' && C.fmtClock(11700) === '3:15:00', 'clock like iOS formatDuration');
ok(C.fmtClock(NaN) === '0:00' && C.fmtClock(-5) === '0:00', 'never NaN or negative');
ok(C.fmtWall(400, 0) === '6:40' && C.fmtWall(400, 2700) === '7:25' && C.fmtWall(770, 0) === '12:50' && C.fmtWall(10, 0) === '12:10', 'status bar, 12-hour');
ok(C.fmtDistance(2400, true) === '1.49 mi' && C.fmtDistance(2400, false) === '2.40 km', 'distance like iOS');
ok(C.fmtElevation(46, true) === '151 ft' && C.fmtElevation(46, false) === '46 m', 'elevation like iOS');
ok(C.revealCount(10, 0) === 0 && C.revealCount(10, 0.4) === 6 && C.revealCount(10, 1) === 10, 'words reveal by two thirds of the card');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
```

- [ ] **Step 2: Run the test and confirm it fails.**

Run: `node js/walkers-story-core.test.js`
Expected: `Cannot find module './walkers-story-core.js'`.

- [ ] **Step 3: Implement `js/walkers-story-core.js`.**

```js
/* Twelve Walkers, the story page's arithmetic. DOM-free, so
 * js/walkers-story-core.test.js runs it under node. Positions follow the
 * route by index, the same mapping the prompt's GPS lines use. */
(function (root) {
  'use strict';
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var finite = function (v, d) { return typeof v === 'number' && isFinite(v) ? v : d; };

  function prepare(route) {
    var pts = [], alt = [], ascent = [0];
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (var i = 0; i < route.length; i++) {
      var r = route[i];
      pts.push([r[0], r[1]]); alt.push(r[2]);
      if (i > 0) ascent.push(ascent[i - 1] + Math.max(0, r[2] - route[i - 1][2]));
      minX = Math.min(minX, r[0]); maxX = Math.max(maxX, r[0]);
      minY = Math.min(minY, r[1]); maxY = Math.max(maxY, r[1]);
    }
    return { pts: pts, alt: alt, ascent: ascent, bounds: { x: minX, y: minY, w: maxX - minX, h: maxY - minY } };
  }

  function positionAt(prep, frac) {
    var n = prep.pts.length - 1;
    var f = clamp(finite(frac, 0), 0, 1) * n;
    var i = Math.min(n - 1, Math.floor(f)), k = f - i;
    if (n === 0) return { x: prep.pts[0][0], y: prep.pts[0][1], ascent: 0 };
    var a = prep.pts[i], b = prep.pts[i + 1];
    return {
      x: a[0] + (b[0] - a[0]) * k,
      y: a[1] + (b[1] - a[1]) * k,
      ascent: prep.ascent[i] + (prep.ascent[i + 1] - prep.ascent[i]) * k
    };
  }

  function timeFromScroll(centers, times, probe) {
    var index = 0;
    for (var i = 0; i < centers.length; i++) if (centers[i] <= probe) index = i;
    var next = Math.min(index + 1, centers.length - 1);
    if (next === index || probe <= centers[index]) return { index: index, t: times[index] };
    var f = clamp((probe - centers[index]) / (centers[next] - centers[index]), 0, 1);
    return { index: index, t: times[index] + (times[next] - times[index]) * f };
  }

  function localProgress(top, height, probe) {
    return height > 0 ? clamp((probe - top) / height, 0, 1) : 0;
  }

  function talkSeconds(recordings, t) {
    var sum = 0;
    for (var i = 0; i < recordings.length; i++) sum += clamp(t - recordings[i].at, 0, recordings[i].seconds);
    return sum;
  }

  function cameraTarget(mode, ctx) {
    var b = ctx.bounds, narrow = ctx.narrow;
    if (mode === 'follow') {
      return { x: ctx.pos.x + (narrow ? 0 : 60), y: ctx.pos.y + (narrow ? 120 : -60), w: narrow ? 900 : 1500 };
    }
    if (mode === 'start') {
      return { x: ctx.start.x - 80, y: ctx.start.y, w: narrow ? 1400 : 2200 };
    }
    var w = Math.max(b.w * (narrow ? 1.6 : 3.0), (b.h * (narrow ? 1.6 : 1.3)) / ctx.aspect, narrow ? 1200 : 2200);
    return { x: b.x + b.w / 2 - (narrow ? 0 : w * 0.06), y: b.y + b.h / 2 + (narrow ? b.h * 0.2 : 0), w: w };
  }

  function ease(cam, target, k) {
    cam.x += (target.x - cam.x) * k; cam.y += (target.y - cam.y) * k; cam.w += (target.w - cam.w) * k;
    return cam;
  }

  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  function fmtClock(s) {
    s = Math.max(0, Math.floor(finite(s, 0)));
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    return h > 0 ? h + ':' + pad(m) + ':' + pad(sec) : m + ':' + pad(sec);
  }
  function fmtWall(startMinutes, t) {
    var total = (startMinutes + Math.floor(Math.max(0, finite(t, 0)) / 60)) % 1440;
    var h = Math.floor(total / 60) % 12;
    return (h === 0 ? 12 : h) + ':' + pad(total % 60);
  }
  function fmtDistance(m, imperial) {
    return imperial ? (m / 1609.344).toFixed(2) + ' mi' : (m / 1000).toFixed(2) + ' km';
  }
  function fmtElevation(m, imperial) {
    return imperial ? Math.round(m * 3.28084) + ' ft' : Math.round(m) + ' m';
  }
  function revealCount(n, local) { return Math.ceil(Math.min(1, Math.max(0, local) * 1.5) * n); }

  var api = {
    prepare: prepare, positionAt: positionAt, timeFromScroll: timeFromScroll, localProgress: localProgress,
    talkSeconds: talkSeconds, cameraTarget: cameraTarget, ease: ease, fmtClock: fmtClock, fmtWall: fmtWall,
    fmtDistance: fmtDistance, fmtElevation: fmtElevation, revealCount: revealCount
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WalkersStoryCore = api;
})(this);
```

- [ ] **Step 4: Run the test and confirm it passes.**

Run: `node js/walkers-story-core.test.js`
Expected: PASS, with every check ticked. If the overview assertions fail,
adjust only the multipliers in `cameraTarget`'s overview branch until they
pass. The test pins the behaviour.

- [ ] **Step 5: Commit.**

```bash
git add js/walkers-story-core.js js/walkers-story-core.test.js
git commit -m "feat(walkers): the story core — time from scroll, position on the route, camera, iOS formatting

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Sections, cards and `screen=`

**Files:**
- Modify: `scripts/walkers/chapter.mjs`
  - `TAG_ATTRS.note` becomes `['path', 'android', 'screen']`.
  - Collect `sections`.
- Create: `scripts/walkers/story-cards.mjs`
- Create: `scripts/walkers/story-cards.test.mjs`
- Modify: `scripts/walkers/chapter.test.mjs` (add the sections check)

**Interfaces:**
- Consumes: `renderChapterBody(sourceHtml, walk)`.
- Produces:
  - `renderChapterBody` additionally returns
    `sections: [{ kind: 'portrait'|'moment', at: string|null, blocks: [{ kind: 'p'|'note'|'cross'|'sound', html: string, words: number, screen: string|null }] }]`.
    - `html` is each block's rendered HTML, exactly as it appears in `.html`
      today.
    - `words` counts prose words for `p` blocks, and is 0 for the others.
    - `screen` is the note's raw `screen` attribute, or null.
  - `SCREEN_IDS` in `story-cards.mjs`:
    `['start','search','intent','active','summary','voice','prompts','detail','none']`.
    Plan 2 extends this list.
  - `parseScreen(raw) → { id, params: string[], key }`
    - `key` is `id` plus `'-' + params.join('-')` when there are params.
    - It throws `unknown screen "x" (allowed: …)` for an id not in the list.
  - `buildCards(sections, walk) → cards`. Each card is
    `{ kind: 'portrait'|'moment', at, time, camera: 'overview'|'start'|'follow', screen: {id, params, key}|null, rec: number, end: boolean, html: string }`.
    - `rec` is the recording index, or -1.
  - `replyLineRange(replyText, sourceHtml) → { first, last } | null`. It
    finds the longest run of consecutive reply lines that, joined with
    spaces, appears verbatim in the chapter's text (tags stripped, and quotes
    and whitespace normalised).

**Card rules** (the spec's *Cards* section, made exact):
- **Time:**
  - `portrait` and `Before` are 0.
  - A clock moment `M:SS` or `H:MM:SS` is that many seconds.
  - `Home` is `durations.walk + durations.talk + durations.meditate`.
- **Camera:** `portrait` → overview, `Before` → start, clock → follow,
  `Home` → overview.
- **Default screen:** `portrait` → null (phone hidden), `Before` →
  `start`, clock → `active`, `Home` → `summary`.
- **Inheritance.** Inside a section, a card inherits the screen of the card
  before it.
- **A note's `screen`** applies to the card the note is in.
- **When a card closes:**
  - after each `note` block
  - before a `p` block when the open card already has more than 130 words
    and at least one `p`
- **`rec`:** the first card of a clock section gets the index of the
  recording whose `at` falls in `[sectionTime, nextSectionTime)`, if any.
  All other cards get -1.
- **`end`:** true on the last card of the last clock section.

- [ ] **Step 1: Write the failing tests.** Append to `scripts/walkers/chapter.test.mjs`:

```js
console.log('\n=== sections for the story page ===\n');
{
  const src = '<moment at="0:07"><p>One two three.</p><note path="During a walk → Record" screen="active">Pinned.</note><p>Four.</p></moment>';
  const r = renderChapterBody(src, { slug: 't' });
  ok(r.sections.length === 1 && r.sections[0].kind === 'moment' && r.sections[0].at === '0:07', 'one moment section with its clock');
  ok(r.sections[0].blocks.map((b) => b.kind).join(',') === 'p,note,p', 'blocks in order');
  ok(r.sections[0].blocks[1].screen === 'active' && r.sections[0].blocks[0].screen === null, 'a note carries its screen');
  ok(r.sections[0].blocks[0].words === 3 && r.sections[0].blocks[1].words === 0, 'words count prose only');
  ok(r.html.includes('<aside class="w-note"'), 'the old html output is unchanged');
}
```

(Check the existing import of `renderChapterBody` at the top of
`chapter.test.mjs`. Add it if it's missing.)

Create `scripts/walkers/story-cards.test.mjs`:

```js
// Run via: node scripts/walkers/story-cards.test.mjs
import { readFileSync } from 'node:fs';
import { renderChapterBody } from './chapter.mjs';
import { buildCards, parseScreen, replyLineRange } from './story-cards.mjs';
let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };

const walk = { slug: 't', durations: { walk: 2640, talk: 60, meditate: 0 }, recordings: [{ at: 420, seconds: 14, text: 'x' }, { at: 900, seconds: 21, text: 'y' }] };
const long = '<p>' + Array(140).fill('word').join(' ') + '.</p>';
const src = `<portrait><p>Life.</p></portrait>
<moment at="Before"><p>Car.</p><note path="Settings → Voice → Recordings → “Search transcriptions”" screen="search hands">Search.</note><p>Then.</p><note path="Set Your Intention" screen="intent">Set.</note></moment>
<moment at="0:00"><p>Walk.</p></moment>
<moment at="0:07"><p>Rail.</p>${long}<p>After.</p></moment>
<moment at="0:15"><p>Dog.</p></moment>
<moment at="Home"><p>Table.</p><note path="Walk summary">S.</note><p>Pressed.</p><note path="Walk summary → Voice Recordings → Transcribe" screen="voice">T.</note><p>More.</p></moment>`;
const cards = buildCards(renderChapterBody(src, walk).sections, walk);

console.log('\n=== cards ===\n');
ok(cards[0].kind === 'portrait' && cards[0].screen === null && cards[0].camera === 'overview' && cards[0].time === 0, 'portrait: no phone, overview, t=0');
const before = cards.filter((c) => c.at === 'Before');
ok(before.length === 2, 'Before splits after each note (2 cards)');
ok(before[0].screen.key === 'search-hands' && before[0].screen.params[0] === 'hands', 'a note sets its card\'s screen with params');
ok(before[1].screen.id === 'intent', 'the second Before card takes the intent note\'s screen');
const c0 = cards.find((c) => c.at === '0:00');
ok(c0.screen.id === 'active' && c0.camera === 'follow' && c0.time === 0, '0:00 defaults to the walk screen and follows');
const c7 = cards.filter((c) => c.at === '0:07');
ok(c7.length === 2, 'a card over 130 words splits at the next paragraph');
ok(c7[0].rec === 0 && c7[1].rec === -1 && c7[0].time === 420, 'the recording belongs to the first card of its moment');
ok(cards.find((c) => c.at === '0:15').rec === 1, '0:15 holds the second recording');
ok(cards.find((c) => c.at === '0:15').end === true && c7.every((c) => !c.end), 'the last clock card ends the walk');
const home = cards.filter((c) => c.at === 'Home');
ok(home[0].time === 2700 && home[0].screen.id === 'summary' && home[0].camera === 'overview', 'Home: total time, summary, overview');
ok(home[1].screen.id === 'voice' && home[2].screen.id === 'voice', 'the Transcribe note switches to the voice screen, and later cards keep it');

console.log('\n=== screen names ===\n');
let msg = ''; try { parseScreen('serach hands'); } catch (e) { msg = e.message; }
ok(/unknown screen "serach"/.test(msg), 'a typo fails loudly: ' + msg);
ok(parseScreen('none').id === 'none', 'none is allowed (the phone steps aside)');

console.log('\n=== the reply line the walker quotes ===\n');
const reply = readFileSync(new URL('../../walkers/_src/sarah/reply.md', import.meta.url), 'utf8');
const sarahSrc = readFileSync(new URL('../../walkers/_src/sarah/chapter.html', import.meta.url), 'utf8');
const range = replyLineRange(reply, sarahSrc);
const lines = reply.trim().split('\n');
ok(range && lines[range.first] === 'Just the cold room, the empty hook,' && lines[range.last] === 'and the long walk toward it.', 'Sarah quotes two lines of the poem');
ok(replyLineRange('Nothing here.', sarahSrc) === null, 'no quoted line: null');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((x) => console.log('  - ' + x)); }
process.exit(failed ? 1 : 0);
```

- [ ] **Step 2: Run both tests and confirm they fail.**
  - `node scripts/walkers/chapter.test.mjs`: FAIL on the sections checks, or
    a throw on the unknown attribute `screen`.
  - `node scripts/walkers/story-cards.test.mjs`: `Cannot find module`.

- [ ] **Step 3: Collect sections in `chapter.mjs`.**
  - Change `note: ['path', 'android']` to `note: ['path', 'android', 'screen']`.
  - Add `const sections = [];` next to `notes`.
  - In `open()`, when `tag` is `portrait` or `moment`, the pushed frame gets
    `blocks: []`.
  - In `close()`, just before `parent.html += out;`, add:

```js
    if (SECTIONS.has(parent.tag) && (tag === 'p' || MARGINS.has(tag))) {
      parent.blocks.push({
        kind: tag,
        html: out,
        words: tag === 'p' ? (html.replace(/<[^>]+>/g, ' ').match(/\S+/g) || []).length : 0,
        screen: tag === 'note' ? (attrs.screen || null) : null
      });
    }
    if (SECTIONS.has(tag)) sections.push({ kind: tag, at: tag === 'moment' ? attrs.at : null, blocks: frame.blocks });
```

  - Change the return to `return { html: root.html, words, notes, crosses, sounds, sections };`.

- [ ] **Step 4: Implement `scripts/walkers/story-cards.mjs`.**

```js
// A chapter's sections become the story page's cards: what time it is,
// where the camera looks, and which screen the phone shows.
export const SCREEN_IDS = ['start', 'search', 'intent', 'active', 'summary', 'voice', 'prompts', 'detail', 'none'];
const SPLIT_WORDS = 130;

export function parseScreen(raw) {
  const [id, ...params] = String(raw).trim().split(/\s+/);
  if (!SCREEN_IDS.includes(id)) throw new Error(`unknown screen "${id}" (allowed: ${SCREEN_IDS.join(', ')})`);
  return { id, params, key: params.length ? `${id}-${params.join('-')}` : id };
}

const clockSeconds = (at) => at.split(':').map(Number).reduce((a, n) => a * 60 + n, 0);

export function buildCards(sections, walk) {
  const total = walk.durations.walk + walk.durations.talk + walk.durations.meditate;
  const timeOf = (s) => (s.kind === 'portrait' || s.at === 'Before' ? 0 : s.at === 'Home' ? total : clockSeconds(s.at));
  const cameraOf = (s) => (s.kind === 'portrait' || s.at === 'Home' ? 'overview' : s.at === 'Before' ? 'start' : 'follow');
  const defaultScreen = (s) => (s.kind === 'portrait' ? null : parseScreen(s.at === 'Before' ? 'start' : s.at === 'Home' ? 'summary' : 'active'));
  const isClock = (s) => s.kind === 'moment' && s.at !== 'Before' && s.at !== 'Home';
  const lastClock = sections.reduce((acc, s, i) => (isClock(s) ? i : acc), -1);

  const cards = [];
  sections.forEach((s, si) => {
    const time = timeOf(s);
    const nextClock = sections.slice(si + 1).find(isClock);
    const until = nextClock ? timeOf(nextClock) : Infinity;
    const recIndex = isClock(s) ? walk.recordings.findIndex((r) => r.at >= time && r.at < until) : -1;
    let screen = defaultScreen(s);
    let card = null;
    const open = () => {
      card = { kind: s.kind, at: s.at, time, camera: cameraOf(s), screen, rec: -1, end: false, html: '', words: 0, ps: 0 };
      cards.push(card);
    };
    const firstOfSection = cards.length;
    for (const b of s.blocks) {
      if (!card || (b.kind === 'p' && card.words > SPLIT_WORDS && card.ps > 0)) open();
      if (b.kind === 'note' && b.screen) { screen = parseScreen(b.screen); card.screen = screen; }
      card.html += b.html; card.words += b.words; if (b.kind === 'p') card.ps++;
      if (b.kind === 'note') card = null;
    }
    if (cards.length > firstOfSection && recIndex >= 0) cards[firstOfSection].rec = recIndex;
    if (si === lastClock && cards.length > firstOfSection) cards[cards.length - 1].end = true;
  });
  return cards.map(({ words, ps, ...c }) => c);
}

const plain = (s) => String(s).replace(/<[^>]+>/g, ' ').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();

export function replyLineRange(replyText, sourceHtml) {
  const text = plain(sourceHtml);
  const lines = String(replyText).trim().split('\n');
  let best = null;
  for (let i = 0; i < lines.length; i++) {
    if (plain(lines[i]).length < 12) continue;
    for (let j = i; j < lines.length && plain(lines[j]); j++) {
      if (!text.includes(plain(lines.slice(i, j + 1).join(' ')))) break;
      if (!best || j - i > best.last - best.first) best = { first: i, last: j };
    }
  }
  return best;
}
```

- [ ] **Step 5: Run the tests and confirm they pass.**

Run:
```
node scripts/walkers/chapter.test.mjs
node scripts/walkers/story-cards.test.mjs
node scripts/walkers/build.mjs --check
```

Expected:
- PASS for both tests.
- `✓ walkers OK`: the pages are unchanged, because no chapter uses
  `screen=` yet.

- [ ] **Step 6: Commit.**

```bash
git add scripts/walkers/chapter.mjs scripts/walkers/chapter.test.mjs scripts/walkers/story-cards.mjs scripts/walkers/story-cards.test.mjs
git commit -m "feat(walkers): chapters chunk into story cards with a time, a camera and a phone screen

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: The phone and its first eight screens

**Files:**
- Create in `scripts/walkers/screens/`: `phone.mjs`, `start.mjs`,
  `search.mjs`, `intent.mjs`, `active.mjs`, `summary.mjs`, `voice.mjs`,
  `prompts.mjs`, `detail.mjs`, `index.mjs`
- Create: `docs/walkers/redesign/ui-strings.json`
- Create: `walkers/_src/sarah/screens.json`
- Test: `js/walkers-screens.test.js`

**Interfaces:**
- Consumes: `parseScreen`/`SCREEN_IDS` (Task 4), and `htmlText` and
  `htmlAttr` from `scripts/sunpath/escape.mjs`.
- Produces:
  - Each screen module exports `STRINGS: string[]` (its verbatim iOS UI
    strings) and `render(ctx, params) → html`. The html is the screen's inner
    markup.
  - `ctx` is
    `{ walk, screens /* screens.json or {} */, prompt /* assembled prompt text */, imperial: boolean, journeyQuote: string }`.
  - `screens/index.mjs` exports:
    - `SCREENS` (id → module)
    - `renderScreens(cards, ctx) → html`: one
      `<div class="ph-sc" data-screen="KEY">…</div>` per distinct
      `card.screen.key`, skipping `none`.
    - `journeyQuote(walk) → string`, a verbatim port of iOS
      `generateJourneyQuote`.
  - `screens/phone.mjs` exports
    `phoneFrame(innerHtml, { clock }) → '<div class="s-phone" aria-hidden="true">…</div>'`.
  - **Live hooks.** The DOM driver (Task 7) updates every element carrying
    one of these `data-live` values: `clock`, `timer`, `distance`, `steps`,
    `ascent`, `walk-time`, `talk-time`, `intent-text`, `intent-count`,
    `rec-label`, `transcriptions`, `copy-label`.
  - **Live classes.** The driver toggles: `.ph-rec` gets `is-live`,
    `.ph-end` gets `is-pressed`, `[data-tx]` gets `hidden`, and
    `[data-tb]` gets `is-done`.
  - The mini-map and summary vignette reference `#s-base` and `#s-walked`
    (Task 6) through `<use>`, plus an element `data-live="mini"` whose
    viewBox the driver sets.

**Markup source.** Each screen's markup and its `ph-` classes are ported from
`docs/walkers/redesign/story-sarah-mockup.html`. The mockup's `st-`, `aw`,
`row` and similar classes are renamed with a `ph-` prefix as shown below.
Task 7 ports the matching CSS.

- [ ] **Step 1: Write the failing test** in `js/walkers-screens.test.js`.

```js
/* Run via: node js/walkers-screens.test.js
   Every phone string is the app's own: listed in ui-strings.json with the
   iOS file it comes from, and — when ../pilgrim-ios is checked out — found
   in that file. */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
let passed = 0, failed = 0; const failures = [];
function ok(c, l) { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } }

(async function () {
  const reg = await import(path.join(ROOT, 'scripts/walkers/screens/index.mjs'));
  const { SCREEN_IDS } = await import(path.join(ROOT, 'scripts/walkers/story-cards.mjs'));
  const list = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/walkers/redesign/ui-strings.json'), 'utf8'));
  const IOS = path.join(ROOT, '..', 'pilgrim-ios', 'Pilgrim');
  const walk = JSON.parse(fs.readFileSync(path.join(ROOT, 'walkers/_src/sarah/walk.json'), 'utf8'));
  const screens = JSON.parse(fs.readFileSync(path.join(ROOT, 'walkers/_src/sarah/screens.json'), 'utf8'));
  const ctx = { walk, screens, prompt: 'PROMPT TEXT', imperial: true, journeyQuote: reg.journeyQuote(walk) };

  console.log('\n=== every screen id has a module ===\n');
  SCREEN_IDS.filter((id) => id !== 'none').forEach((id) => ok(reg.SCREENS[id] && typeof reg.SCREENS[id].render === 'function', id + ' renders'));

  console.log('\n=== strings are the app\'s ===\n');
  Object.entries(reg.SCREENS).forEach(([id, mod]) => {
    mod.STRINGS.forEach((s) => {
      const entry = list.find((e) => e.text === s);
      ok(!!entry, id + ': "' + s + '" is listed in ui-strings.json');
      if (entry && fs.existsSync(IOS)) {
        const src = fs.readFileSync(path.join(IOS, entry.file), 'utf8');
        ok(src.includes(entry.match || s), id + ': "' + s + '" is in ' + entry.file);
      }
    });
  });
  if (!fs.existsSync(IOS)) console.log('  (../pilgrim-ios not checked out — source lookups skipped)');

  console.log('\n=== what the screens say ===\n');
  const r = (id, p = []) => reg.SCREENS[id].render(ctx, p);
  ok(!/Recent|Suggested/.test(r('intent')), 'the intention sheet never shows the suggestion chips');
  ok(r('intent').includes('data-intent="not the shore"'), 'the intention to type is hers');
  ok(r('start').includes('>WANDER<') && r('start').includes('walk · talk · meditate'), 'start screen: Wander selected, its subtitle');
  ok(r('active').includes('not the shore') && !r('active').includes('every step is enough'), 'under the timer: her intention, not the default');
  ok(r('summary').includes('You walked and gave voice to your thoughts.'), 'the journey quote iOS picks for a walk with talk');
  ok(r('summary').includes('March 15, 2026') && r('summary').includes('45:00') && r('summary').includes('1.49 mi'), 'date, duration, distance like iOS');
  ok(r('search', ['hands']).includes('<mark>hands</mark>'), 'search highlights the query');
  ok((r('voice').match(/data-tx=/g) || []).length === 3, 'one transcript per recording');
  ok(r('prompts').includes('class="ph-pr is-sel"') && /is-sel[\s\S]*Creative/.test(r('prompts')), 'Creative is the chosen style');
  ok(r('detail').includes('PROMPT TEXT') && !/<h3/.test(r('detail')), 'the prompt, with no style title above it');
  ok(r('detail').includes('Paste in your favorite AI'), 'the AI links line');
  ok(reg.journeyQuote({ ...walk, durations: { walk: 100, talk: 0, meditate: 0 }, distance: 3000 }) === 'Every step, a small arrival.', 'journey quote: > 1 km, no talk');
  ok(reg.journeyQuote({ ...walk, durations: { walk: 100, talk: 5, meditate: 60 } }) === 'You walked, spoke your mind, and found stillness.', 'journey quote: talk and stillness');

  console.log(`\npassed: ${passed}\nfailed: ${failed}`);
  if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
  process.exit(failed ? 1 : 0);
})();
```

- [ ] **Step 2: Run the test and confirm it fails.**

Run: `node js/walkers-screens.test.js`
Expected: it crashes on the missing `screens/index.mjs`.

- [ ] **Step 3: Write `docs/walkers/redesign/ui-strings.json`.**
  - Paths are relative to `pilgrim-ios/Pilgrim/`.
  - `match` is given where the Swift source writes the string differently
    (escapes, interpolation, or a newline).

```json
[
  {"text":"Solvitur ambulando —","file":"Support Files/Base.lproj/Localizable.strings","match":"Solvitur ambulando —\\nit is solved by walking"},
  {"text":"it is solved by walking","file":"Support Files/Base.lproj/Localizable.strings"},
  {"text":"Wander","file":"Models/Walk/WalkMode.swift"},
  {"text":"Honor","file":"Models/Walk/WalkMode.swift"},
  {"text":"Seek","file":"Models/Walk/WalkMode.swift"},
  {"text":"walk · talk · meditate","file":"Models/Walk/WalkMode.swift"},
  {"text":"walk in their steps","file":"Models/Walk/WalkMode.swift"},
  {"text":"follow the unknown","file":"Models/Walk/WalkMode.swift"},
  {"text":"Path","file":"Scenes/Root/MainTabView.swift"},
  {"text":"Journal","file":"Scenes/Root/MainTabView.swift"},
  {"text":"Settings","file":"Scenes/Root/MainTabView.swift"},
  {"text":"Recordings","file":"Scenes/Settings/RecordingsListView.swift"},
  {"text":"Set Your Intention","file":"Scenes/ActiveWalk/IntentionSettingView.swift"},
  {"text":"Voice","file":"Scenes/ActiveWalk/IntentionSettingView.swift"},
  {"text":"Cancel","file":"Scenes/ActiveWalk/IntentionSettingView.swift"},
  {"text":"Set","file":"Scenes/ActiveWalk/IntentionSettingView.swift","match":"Button(\"Set\")"},
  {"text":"every step is enough","file":"Scenes/ActiveWalk/WalkStatsSheet.swift"},
  {"text":"Distance","file":"Scenes/ActiveWalk/WalkStatsSheet.swift"},
  {"text":"Steps","file":"Scenes/ActiveWalk/WalkStatsSheet.swift"},
  {"text":"Ascent","file":"Scenes/ActiveWalk/WalkStatsSheet.swift"},
  {"text":"Walk","file":"Scenes/ActiveWalk/WalkStatsSheet.swift","match":"label: \"Walk\""},
  {"text":"Talk","file":"Scenes/ActiveWalk/WalkStatsSheet.swift","match":"label: \"Talk\""},
  {"text":"Meditate","file":"Scenes/ActiveWalk/WalkStatsSheet.swift"},
  {"text":"Record","file":"Scenes/ActiveWalk/WalkStatsSheet.swift","match":"\"Stop\" : \"Record\""},
  {"text":"Stop","file":"Scenes/ActiveWalk/WalkStatsSheet.swift","match":"\"Stop\" : \"Record\""},
  {"text":"End","file":"Scenes/ActiveWalk/WalkStatsSheet.swift","match":"actionButton(\"End\""},
  {"text":"Done","file":"Scenes/WalkSummary/WalkSummaryView.swift"},
  {"text":"Elevation","file":"Scenes/WalkSummary/WalkSummaryView.swift"},
  {"text":"You walked, spoke your mind, and found stillness.","file":"Scenes/WalkSummary/WalkSummaryView.swift"},
  {"text":"A moment of stillness, right where you are.","file":"Scenes/WalkSummary/WalkSummaryView.swift"},
  {"text":"A journey inward,","file":"Scenes/WalkSummary/WalkSummaryView.swift"},
  {"text":"along the way.","file":"Scenes/WalkSummary/WalkSummaryView.swift"},
  {"text":"You walked and gave voice to your thoughts.","file":"Scenes/WalkSummary/WalkSummaryView.swift"},
  {"text":"A long road, well traveled.","file":"Scenes/WalkSummary/WalkSummaryView.swift"},
  {"text":"Every step, a small arrival.","file":"Scenes/WalkSummary/WalkSummaryView.swift"},
  {"text":"A quiet walk, a gentle return.","file":"Scenes/WalkSummary/WalkSummaryView.swift"},
  {"text":"Voice Recordings","file":"Scenes/WalkSummary/WalkSummaryRecordingsSection.swift"},
  {"text":"Transcribe","file":"Scenes/WalkSummary/WalkSummaryRecordingsSection.swift"},
  {"text":"Generate AI Prompts","file":"Scenes/WalkSummary/WalkSummaryView.swift"},
  {"text":"Reflect on your walk","file":"Scenes/WalkSummary/WalkSummaryView.swift"},
  {"text":"available","file":"Scenes/WalkSummary/WalkSummaryView.swift","match":"transcription\\(transcriptions.count == 1 ? \"\" : \"s\") available"},
  {"text":"AI Prompts","file":"Scenes/Prompts/PromptListView.swift"},
  {"text":"Contemplative","file":"Models/Prompt/PromptStyle.swift"},
  {"text":"Reflective","file":"Models/Prompt/PromptStyle.swift"},
  {"text":"Creative","file":"Models/Prompt/PromptStyle.swift"},
  {"text":"Gratitude","file":"Models/Prompt/PromptStyle.swift"},
  {"text":"Philosophical","file":"Models/Prompt/PromptStyle.swift"},
  {"text":"Journaling","file":"Models/Prompt/PromptStyle.swift"},
  {"text":"Sit with what emerged from movement","file":"Models/Prompt/PromptStyle.swift"},
  {"text":"Identify patterns and emotional undercurrents","file":"Models/Prompt/PromptStyle.swift"},
  {"text":"Transform thoughts into poetry or metaphor","file":"Models/Prompt/PromptStyle.swift"},
  {"text":"Find thanksgiving in observations","file":"Models/Prompt/PromptStyle.swift"},
  {"text":"Explore deeper meaning and wisdom","file":"Models/Prompt/PromptStyle.swift"},
  {"text":"Structure raw thoughts into a journal entry","file":"Models/Prompt/PromptStyle.swift"},
  {"text":"Create Your Own","file":"Scenes/Prompts/PromptListView.swift"},
  {"text":"custom styles","file":"Scenes/Prompts/PromptListView.swift"},
  {"text":"Copy","file":"Scenes/Prompts/PromptDetailView.swift"},
  {"text":"Copied!","file":"Scenes/Prompts/PromptDetailView.swift"},
  {"text":"Share","file":"Scenes/Prompts/PromptDetailView.swift"},
  {"text":"Paste in your favorite AI","file":"Scenes/Prompts/PromptDetailView.swift"},
  {"text":"ChatGPT","file":"Scenes/Prompts/PromptDetailView.swift"},
  {"text":"Claude","file":"Scenes/Prompts/PromptDetailView.swift"}
]
```

Before relying on this list, run
`grep -n 'maxStyles' -r ../pilgrim-ios/Pilgrim/Models` and record the
custom-style limit. It feeds "0 of N custom styles" in `prompts.mjs`, and
`MAX_CUSTOM` there must equal it.

- [ ] **Step 4: Write `walkers/_src/sarah/screens.json`.** The results are
  the two that the prose describes for "hands" (*Before*) and the three for
  "door" (*Home*). Their dates are chapter facts: February, on the bridge.

```json
{
  "search": {
    "hands": [
      {"date":"February 22","place":"Stillwater","length":"0:09","text":"Nell left her mittens on the bus again, cold hands all the way home—"},
      {"date":"February 14","place":"Lift Bridge","length":"0:16","text":"cold hands, cold hands"}
    ],
    "door": [
      {"date":"March 8","place":"Stillwater","length":"0:11","text":"Dave left the back door open for the cat again"},
      {"date":"March 1","place":"Myrtle Street","length":"0:07","text":"a storm door banging somewhere on Myrtle"},
      {"date":"February 26","place":"Stillwater","length":"0:05","text":"leave it open a crack, Nell said"}
    ]
  }
}
```

- [ ] **Step 5: Implement the screens.** `phone.mjs`:

```js
const SIGNAL = '<svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor"><rect x="0" y="7" width="3" height="4" rx="1"/><rect x="4.5" y="5" width="3" height="6" rx="1"/><rect x="9" y="2.5" width="3" height="8.5" rx="1"/><rect x="13.5" y="0" width="3" height="11" rx="1"/></svg>';
export function phoneFrame(inner, { clock }) {
  return `<div class="s-phone" aria-hidden="true"><div class="ph-scr"><div class="ph-island"></div>`
    + `<div class="ph-sb"><span data-live="clock">${clock}</span><span class="ph-sb-ic">${SIGNAL}<span class="ph-bat"></span></span></div>`
    + inner + `<div class="ph-homebar"></div></div></div><!-- /s-phone -->`;
}
```

`start.mjs`, whose tab icons are copied from the mockup's `.tabbar` SVGs:

```js
import { htmlText } from '../../sunpath/escape.mjs';
export const STRINGS = ['Solvitur ambulando —', 'it is solved by walking', 'Wander', 'Honor', 'Seek',
  'walk · talk · meditate', 'walk in their steps', 'follow the unknown', 'Path', 'Journal', 'Settings'];
const MODES = [['wander', 'Wander', 'walk · talk · meditate'], ['honor', 'Honor', 'walk in their steps'], ['seek', 'Seek', 'follow the unknown']];
const ICON = {
  Path: '<svg viewBox="0 0 16 16"><circle cx="9" cy="2.5" r="1.7"/><path d="M8 5l-3 3 1 1 2-2v3l-2 4h1.6l1.6-3.4L11 14h1.6l-2-4.5V6.5l1.6 1.5 1-1z"/></svg>',
  Journal: '<svg viewBox="0 0 16 16"><path d="M2 3c2-1 4-1 6 1v10c-2-2-4-2-6-1zM14 3c-2-1-4-1-6 1v10c2-2 4-2 6-1z"/></svg>',
  Settings: '<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="2.4"/><path d="M8 1v2.2M8 12.8V15M1 8h2.2M12.8 8H15M3 3l1.6 1.6M11.4 11.4L13 13M3 13l1.6-1.6M11.4 4.6L13 3" stroke="currentColor" stroke-width="1.6"/></svg>'
};
export function home() {
  return '<div class="ph-logo">p</div><div class="ph-quote">Solvitur ambulando —<br>it is solved by walking</div><div class="ph-moon"></div>';
}
export function render({ walk }) {
  const mode = MODES.find((m) => m[0] === walk.mode) || MODES[0];
  const tabs = MODES.map(([key, label]) => `<span${key === mode[0] ? ' class="is-on"' : ''}>${label.toUpperCase()}</span>`).join('');
  const bar = ['Path', 'Journal', 'Settings'].map((t, i) => `<span${i === 0 ? ' class="is-on"' : ''}>${ICON[t]}${t}</span>`).join('');
  return home() + `<div class="ph-tabs">${tabs}</div><div class="ph-modesub">${htmlText(mode[2])}</div>`
    + `<div class="ph-go">${mode[1]}</div><div class="ph-tabbar">${bar}</div>`;
}
```

`search.mjs`:

```js
import { htmlText } from '../../sunpath/escape.mjs';
export const STRINGS = ['Recordings'];
export function render({ screens }, [query]) {
  const results = ((screens.search || {})[query]);
  if (!results) throw new Error(`screens.json has no search results for "${query}"`);
  const mark = (t) => htmlText(t).replace(new RegExp(`\\b(${query})\\b`, 'gi'), '<mark>$1</mark>');
  return `<div class="ph-navtitle">Recordings</div><div class="ph-search">${htmlText(query)}<span class="ph-caret"></span></div>`
    + results.map((r, i) => `<div class="ph-res" style="top:${156 + i * 86}px"><div class="ph-res-d"><span>${htmlText(r.date)} · ${htmlText(r.place)}</span><span>${htmlText(r.length)}</span></div><div class="ph-res-t">${mark(r.text)}</div></div>`).join('');
}
```

`intent.mjs`:

```js
import { htmlAttr } from '../../sunpath/escape.mjs';
import { home } from './start.mjs';
export const STRINGS = ['Set Your Intention', 'Voice', 'Cancel', 'Set'];
export function render({ walk }) {
  if (!walk.intention) throw new Error(`${walk.slug}: the intent screen needs walk.intention`);
  return `<div class="ph-dimmed">${home()}</div><div class="ph-dim"></div>`
    + `<div class="ph-sheet"><div class="ph-grab"></div><div class="ph-sheet-t">Set Your Intention</div>`
    + `<div class="ph-field" data-intent="${htmlAttr(walk.intention)}"><span data-live="intent-text"></span><span class="ph-caret"></span></div>`
    + `<div class="ph-field-m"><span>Voice</span><span data-live="intent-count">0/140</span></div>`
    + `<div class="ph-sheet-b"><span class="ph-btn-q">Cancel</span><span class="ph-btn-p">Set</span></div></div>`;
}
```

`active.mjs`, whose button SVGs are copied from the mockup's `.ab` buttons:

```js
import { htmlText } from '../../sunpath/escape.mjs';
export const STRINGS = ['every step is enough', 'Distance', 'Steps', 'Ascent', 'Walk', 'Talk', 'Meditate', 'Record', 'End'];
export function render({ walk, imperial }) {
  const zero = imperial ? ['0.00 mi', '0 ft'] : ['0.00 km', '0 m'];
  return `<svg class="ph-mini" data-live="mini" viewBox="-170 -170 340 340" preserveAspectRatio="xMidYMid slice"><rect x="-50000" y="-50000" width="100000" height="100000" class="ph-mini-bg"/><use href="#s-base"/><use href="#s-walked"/><circle data-live="mini-puck" r="7" class="ph-mini-puck"/></svg>`
    + `<div class="ph-mbtn ph-mbtn--l">···</div><div class="ph-mbtn ph-mbtn--r">✕</div>`
    + `<div class="ph-walk"><div class="ph-grab"></div><div class="ph-timer" data-live="timer">0:00</div>`
    + `<div class="ph-under">${htmlText(walk.intention || 'every step is enough')}</div>`
    + `<div class="ph-row"><div><b data-live="distance">${zero[0]}</b><span>Distance</span></div><div><b data-live="steps">0</b><span>Steps</span></div><div><b data-live="ascent">${zero[1]}</b><span>Ascent</span></div></div>`
    + `<div class="ph-row ph-row--t"><div class="ph-walkcol is-act"><i>🚶</i><b data-live="walk-time">0:00</b><span>Walk</span></div><div class="ph-talkcol"><i>𝄃𝄃</i><b data-live="talk-time">0:00</b><span>Talk</span></div><div><i>◌</i><b>0:00</b><span>Meditate</span></div></div>`
    + `<div class="ph-btns"><div class="ph-ab ph-med"><svg viewBox="0 0 20 20"><path d="M10 3a5 5 0 0 0-5 5c0 2 1 3 2 4v4h6v-2h2v-3l1.5-.5L15 8a5 5 0 0 0-5-5z"/></svg>Meditate</div>`
    + `<div class="ph-ab ph-rec"><svg viewBox="0 0 20 20"><rect x="7.5" y="2.5" width="5" height="9" rx="2.5"/><path d="M4.5 9a5.5 5.5 0 0 0 11 0M10 14.5V17"/></svg><span data-live="rec-label">Record</span></div>`
    + `<div class="ph-ab ph-end"><svg viewBox="0 0 20 20"><rect x="5" y="5" width="10" height="10" rx="1.5"/></svg>End</div></div></div>`;
}
```

`summary.mjs`:

```js
import { htmlText } from '../../sunpath/escape.mjs';
import { WEATHER_LABELS as WEATHER } from '../prompt.mjs';
import { createRequire } from 'node:module';
const Core = createRequire(import.meta.url)('../../../js/walkers-story-core.js');
export const STRINGS = ['Done', 'Distance', 'Steps', 'Elevation'];
const LEAF = '<svg viewBox="0 0 14 14"><path d="M3 11c0-5 3-8 8-8 0 5-3 8-8 8zM3 11l5-5"/></svg>';
export function render({ walk, imperial, journeyQuote }) {
  const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: walk.place.timeZone }).format(new Date(walk.start));
  const total = walk.durations.walk + walk.durations.talk + walk.durations.meditate;
  const alts = walk.route.map((p) => p.alt);
  const lo = Math.min(...alts), hi = Math.max(...alts);
  const n = alts.length - 1;
  const line = alts.map((a, i) => `${(i / n * 300).toFixed(1)} ${(36 - (a - lo) / ((hi - lo) || 1) * 30).toFixed(1)}`).join('L');
  const wx = walk.weather ? `<div class="ph-wx">${htmlText(WEATHER[walk.weather.condition] || '')}, ${imperial ? Math.round(walk.weather.tempC * 9 / 5 + 32) + '°F' : Math.round(walk.weather.tempC) + '°C'}</div>` : '';
  return `<div class="ph-hdr">${htmlText(date)}</div><div class="ph-done">Done</div><div class="ph-sum">`
    + `<svg class="ph-vignette" data-live="vignette" viewBox="0 0 10 10"><rect x="-50000" y="-50000" width="100000" height="100000" class="ph-mini-bg"/><use href="#s-base"/><use href="#s-walked"/></svg>`
    + (walk.intention ? `<div class="ph-card ph-intent">${LEAF}${htmlText(walk.intention)}</div>` : '')
    + `<div class="ph-elev"><svg viewBox="0 0 300 40" preserveAspectRatio="none"><path d="M${line}L300 40L0 40Z" class="ph-elev-f"/><path d="M${line}" class="ph-elev-l"/></svg><div><span>${Core.fmtElevation(lo, imperial)}</span><span>△</span><span>${Core.fmtElevation(hi, imperial)}</span></div></div>`
    + `<div class="ph-quote2">${htmlText(journeyQuote)}</div><div class="ph-big">${Core.fmtClock(total)}</div>`
    + `<div class="ph-stats3"><div><b>${Core.fmtDistance(walk.distance, imperial)}</b><span>Distance</span></div><div><b>${walk.steps}</b><span>Steps</span></div><div><b>${Core.fmtElevation(walk.ascent, imperial)}</b><span>Elevation</span></div></div>${wx}</div>`;
}
```

For `WEATHER`, `summary.mjs` imports the labels the prompt port already
uses (`WEATHER_LABELS`). First confirm that `WEATHER_LABELS.fog` prints the display word iOS shows
("Fog"). If its values are lower-case, capitalise the first letter here.

`voice.mjs`:

```js
import { htmlText } from '../../sunpath/escape.mjs';
export const STRINGS = ['Done', 'Voice Recordings', 'Transcribe', 'Generate AI Prompts', 'Reflect on your walk', 'available'];
export function render({ walk }) {
  const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: walk.place.timeZone }).format(new Date(walk.start));
  const rows = walk.recordings.map((r, i) => `<div class="ph-vr"><div class="ph-vr-top"><span class="ph-play">▶</span><span class="ph-wave"></span><span>0:${String(r.seconds).padStart(2, '0')}</span><span class="ph-tb" data-tb="${i}">Transcribe</span></div><div class="ph-tx" data-tx="${i}" hidden>${htmlText(r.text)}</div></div>`).join('');
  return `<div class="ph-hdr">${htmlText(date)}</div><div class="ph-done">Done</div><div class="ph-sum ph-sum--top">`
    + `<div class="ph-card"><div class="ph-vh">Voice Recordings<em>${walk.recordings.length}</em></div>${rows}</div>`
    + `<div class="ph-card ph-gen"><span class="ph-gen-q">❝</span><div><b>Generate AI Prompts</b><span data-live="transcriptions">Reflect on your walk</span></div><i>›</i></div></div>`;
}
```

`prompts.mjs`. Set `MAX_CUSTOM` from the grep in Step 3.

```js
import { STYLE_META } from '../prompt.mjs';
import { htmlText } from '../../sunpath/escape.mjs';
const ORDER = ['contemplative', 'reflective', 'creative', 'gratitude', 'philosophical', 'journaling'];
const MAX_CUSTOM = 3;
export const STRINGS = ['AI Prompts', 'Done', 'Contemplative', 'Reflective', 'Creative', 'Gratitude', 'Philosophical', 'Journaling',
  'Sit with what emerged from movement', 'Identify patterns and emotional undercurrents', 'Transform thoughts into poetry or metaphor',
  'Find thanksgiving in observations', 'Explore deeper meaning and wisdom', 'Structure raw thoughts into a journal entry', 'Create Your Own', 'custom styles'];
export function render({ walk }) {
  const chosen = walk.prompt.custom ? null : walk.prompt.style;
  const rows = ORDER.map((k) => `<div class="ph-pr${k === chosen ? ' is-sel' : ''}"><span class="ph-ico"></span><div><b>${htmlText(STYLE_META[k].title)}</b><span>${htmlText(STYLE_META[k].description)}</span></div><i>›</i></div>`).join('');
  return `<div class="ph-hdr">AI Prompts</div><div class="ph-done">Done</div><div class="ph-pl">${rows}`
    + `<div class="ph-pr ph-pr--own${walk.prompt.custom ? ' is-sel' : ''}"><span class="ph-ico">⊕</span><div><b>Create Your Own</b><span>0 of ${MAX_CUSTOM} custom styles</span></div></div></div>`;
}
```

First confirm that `STYLE_META[k].title` and `.description` equal the iOS
strings above. `prompt.test.mjs` already pins `STYLE_META` to `PromptStyle`;
re-read it if it doesn't.

`detail.mjs`:

```js
import { htmlText } from '../../sunpath/escape.mjs';
export const STRINGS = ['Done', 'Copy', 'Share', 'Paste in your favorite AI', 'ChatGPT', 'Claude'];
export function render({ prompt }) {
  return `<div class="ph-done">Done</div><div class="ph-pd"><pre class="ph-prompt">${htmlText(prompt)}</pre></div>`
    + `<div class="ph-pact"><div class="ph-two"><span class="ph-btn-p" data-live="copy-label">Copy</span><span class="ph-btn-q">Share</span></div>`
    + `<div class="ph-paste">Paste in your favorite AI</div><div class="ph-pills"><span>ChatGPT ↗</span><span class="is-hl">Claude ↗</span></div></div>`;
}
```

`index.mjs`:

```js
import * as start from './start.mjs';
import * as search from './search.mjs';
import * as intent from './intent.mjs';
import * as active from './active.mjs';
import * as summary from './summary.mjs';
import * as voice from './voice.mjs';
import * as prompts from './prompts.mjs';
import * as detail from './detail.mjs';
export const SCREENS = { start, search, intent, active, summary, voice, prompts, detail };

export function journeyQuote(walk) {
  const { talk, meditate } = walk.durations;
  const km = walk.distance / 1000;
  if (talk > 0 && meditate > 0) return 'You walked, spoke your mind, and found stillness.';
  if (meditate > 0) {
    if (km < 0.1) return 'A moment of stillness, right where you are.';
    const d = walk.locale === 'en-US' ? (walk.distance / 1609.344).toFixed(2) + ' mi' : km.toFixed(2) + ' km';
    return `A journey inward, ${d} along the way.`;
  }
  if (talk > 0) return 'You walked and gave voice to your thoughts.';
  if (km > 5) return 'A long road, well traveled.';
  if (km > 1) return 'Every step, a small arrival.';
  return 'A quiet walk, a gentle return.';
}

export function renderScreens(cards, ctx) {
  const seen = new Map();
  for (const c of cards) if (c.screen && c.screen.id !== 'none' && !seen.has(c.screen.key)) seen.set(c.screen.key, c.screen);
  return [...seen.values()].map((s) => `<div class="ph-sc" data-screen="${s.key}">${SCREENS[s.id].render(ctx, s.params)}</div>`).join('');
}
```

- [ ] **Step 6: Run the test and confirm it passes.**

Run: `node js/walkers-screens.test.js`
Expected: PASS. With `../pilgrim-ios` present, every string is found in its
file. A miss means the string or its `match` is wrong. Fix the JSON or the
screen to the iOS source; never edit the test to suit.

- [ ] **Step 7: Commit.**

```bash
git add scripts/walkers/screens docs/walkers/redesign/ui-strings.json walkers/_src/sarah/screens.json js/walkers-screens.test.js
git commit -m "feat(walkers): the phone — eight screens built from the iOS source, every string traced to its file

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: The story page markup, and Sarah on it

**Files:**
- Create: `scripts/walkers/story-page.mjs`
- Modify: `scripts/walkers/template.mjs`
  - Export `sealSvg`, `styleLine`, `replyParagraphs` and `jsonLd` for reuse
    (`sealSvg` is already exported).
  - At the top of `renderChapterPage`, add
    `if (basemap) return renderStoryPage(args)`.
- Modify: `scripts/walkers/build.mjs`. When they exist, read
  `walkers/_src/<slug>/basemap.json` and `screens.json` into the chapter as
  `basemap` and `screens`.
- Modify: `walkers/_src/sarah/chapter.html`. Add `screen=` to these notes,
  and touch nothing else:
  - the note at path `Settings → Voice → Recordings → “Search transcriptions”` → `screen="search hands"`
  - `Path → Wander` → `screen="start"`
  - `Set Your Intention` → `screen="intent"`
  - `During a walk → Record` → `screen="active"`
  - `Walk summary → Voice Recordings → Transcribe` → `screen="voice"`
  - `Settings → Voice → Dynamic Voice` → `screen="voice"`
  - `Walk summary → Generate AI Prompts` → `screen="prompts"`
  - `Settings → Voice → Thought Threads` → `screen="detail"`
  - The *Home* search for "door" is in plain prose with no note. It stays
    on `detail`; Plan 3 may revisit it.
- Modify: `js/walkers-claims.test.js`. Inside `claimText`, strip the phone
  and the embedded story data. Add this line next to the `w-prompt-full`
  replace:
  `.replace(/<div class="s-phone"[\s\S]*?<!-- \/s-phone -->/g, ' ')`.
  Add `.replace(/<div class="s-letter">[\s\S]*?<\/div>/g, ' ')` too. The
  letter is the AI's reply: quoted output, like `.w-reply`. `phoneFrame`
  already ends with `<!-- /s-phone -->` (Task 5).
- Test: `js/walkers-story.test.js`

**Interfaces:**
- Consumes:
  - `buildCards`, `replyLineRange` (Task 4)
  - `renderScreens`, `journeyQuote`, `phoneFrame` (Task 5)
  - `projector` (Task 2)
  - `promptInputFromWalk`, `assemblePrompt`, `promptIngredients`
  - `localTime` from `walk-schema.mjs`
- Produces: `renderStoryPage({ walk, sourceHtml, replyText, prev, next, datePublished, basemap, screens }) → html`.
  The DOM contract Task 7 relies on:
  - `<body class="walker walker-story walker-story--<light>" data-walker-name="…">`
  - `<div class="s-stage" aria-hidden="true">` containing:
    - `<svg class="s-map" viewBox="…" preserveAspectRatio="xMidYMid slice">`,
      which holds `<defs><g id="s-base">…</g></defs><use href="#s-base"/>`,
      then `<path class="s-ghost" d="…">`, then
      `<g id="s-walked"><path class="s-walk" d="…" pathLength="1000"/><g class="s-talks">…</g></g>`,
      then `<g class="s-pins">` with one `<g class="s-pin" data-rec="i" transform="translate(x y)">` per recording,
      then `<circle class="s-puck-h"/><circle class="s-puck"/>`
    - `<div class="s-fog"><i></i><i></i><i></i></div>`
    - `<div class="s-bubble"><small>VOICE NOTE</small><span class="s-btext"></span></div>`
    - `<div class="s-letter">…</div>`
    - `<div class="s-hud">…</div>`
    - `<p class="s-osm">Map data © OpenStreetMap contributors</p>`
    - the phone from `phoneFrame`
  - `<main class="s-cards">` with
    `<section class="s-card s-card--hero" data-card="0">` and then one
    `<section class="s-card" data-card="i">` per built card. Each holds
    `<div class="s-c">`, plus `<p class="s-k">` with the clock (`BEFORE`,
    `0:07` or `HOME`) when the card is the first of its section.
  - A final `<section class="s-card s-card--letter" data-card="n">` whose
    `.s-c` holds `<p class="s-k">What Claude returned · <Style title></p>`.
  - `<script type="application/json" id="s-data">`, holding:

    ```
    {slug, imperial, total, startMinutes, distance, steps, route: [[x, y, alt]], start: [x, y],
     recordings: [{at, seconds, words: [...]}],
     cards: [{time, camera, screen: key|null, rec, end, letter, ghost, phone: boolean}]}
    ```

    - `cards[0]` is the hero: time 0, overview, `ghost: true`,
      `phone: false`.
    - Portrait cards have `ghost: true` and `phone: false`.
    - The letter card has `letter: true` and `phone: false`.
  - After `</main>`: the `<section class="w-ritual-full">` with the
    ingredients and `<details class="w-prompt-full">`, kept for readers and
    SEO.
  - Then the close, `<section class="s-close">`, which holds:
    - the seal
    - the `.w-tomorrow`-equivalent list
    - the real `.app-store-badge` and `.google-play-badge` anchors with
      `data-umami-event` and `data-umami-event-placement="walker-<slug>"`
    - the prev/next `.s-tc` cards with `inkPath` routes and their
      `walker-prev`/`walker-next` events
    - "All twelve walkers"
    - the composite line, then the care block
    - `<span class="w-end" data-walker="<slug>"></span>`
    - the attribution
  - Scripts: `/js/walkers-story-core.js`, `/js/walkers-story.js` and
    `/js/walkers.js`, all `defer`.
  - CSS: `/css/styles.css`, `/css/walkers-base.css` and
    `/css/walkers-story.css`.

- [ ] **Step 1: Write the failing test** in `js/walkers-story.test.js`.
  It asserts on the built page, which is the emitted output.

```js
/* Run via: node js/walkers-story.test.js — checks the BUILT pages. */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
let passed = 0, failed = 0; const failures = [];
function ok(c, l) { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } }
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

const slugs = fs.readdirSync(path.join(ROOT, 'walkers/_src')).filter((s) => fs.existsSync(path.join(ROOT, 'walkers/_src', s, 'basemap.json')));
ok(slugs.includes('sarah'), 'Sarah is a story page');

slugs.forEach((slug) => {
  console.log('\n=== ' + slug + ' ===\n');
  const page = read(`walkers/${slug}/index.html`);
  const walk = JSON.parse(read(`walkers/_src/${slug}/walk.json`));
  const data = JSON.parse(page.match(/<script type="application\/json" id="s-data">([\s\S]*?)<\/script>/)[1]);
  ok(/<body class="walker walker-story walker-story--/.test(page), 'story body classes');
  ok(/<g id="s-base">[\s\S]*<path class="bm-water"/.test(page) && (page.match(/class="bm-res"/g) || []).length > 50, 'the real streets and water are drawn in the page');
  ok(data.route.length === walk.route.length, 'the route keeps every point (' + data.route.length + ')');
  ok((page.match(/<g class="s-pin"/g) || []).length === walk.recordings.length, 'one pin per recording');
  ok(data.recordings.every((r, i) => r.words.join(' ') === walk.recordings[i].text), 'bubble words are the recordings, verbatim');
  ok(data.cards.length === (page.match(/<section class="s-card[ "]/g) || []).length, 'one data entry per card section');
  ok(data.cards[0].ghost && !data.cards[0].phone, 'the hero shows the ghost route, no phone');
  ok(data.cards[data.cards.length - 1].letter, 'the story ends on the letter');
  ok(data.cards.some((c) => c.end && c.after === 'summary') && page.includes('data-screen="summary"'), 'pressing End brings up the walk summary, as the app does');
  ok(data.cards.every((c) => !c.phone || page.includes(`data-screen="${c.screen}"`)), 'every card\'s screen is in the phone');
  ok(!page.includes('NaN') && !page.includes('undefined'), 'no NaN or undefined anywhere');
  ok(page.includes('Map data © OpenStreetMap contributors'), 'OSM attribution');
  ok(/class="app-store-badge"[^>]*data-umami-event="click-app-store"[^>]*data-umami-event-placement="walker-/.test(page) || /class="app-store-badge"[\s\S]{0,300}placement="walker-/.test(page), 'the App Store badge, placed');
  ok(/class="google-play-badge"[\s\S]{0,300}placement="walker-/.test(page), 'the Google Play badge, placed');
  ok(/<span class="w-end" data-walker="/.test(page), 'chapter-end hook for reading state');
  ok(/<details class="w-prompt-full">[\s\S]*<pre>/.test(page), 'the whole prompt is in the text, for readers and search');
  ok(!/id="moon-toggle"/.test(page) && !/\/js\/main\.js/.test(page), 'one dark design: no theme toggle, no main.js');
  ok(/<a href="\/walkers" class="walkers-back">/.test(page), 'the shared back link');
  const proseWords = (s) => (s.replace(/<[^>]+>/g, ' ').match(/\S+/g) || []).length;
  const chapterText = read(`walkers/_src/${slug}/chapter.html`).match(/<p>[\s\S]*?<\/p>/g).map((p) => p.replace(/<[^>]+>/g, '')).join(' ');
  const cardsText = (page.match(/<main class="s-cards">([\s\S]*?)<\/main>/) || ['', ''])[1];
  ok(proseWords(cardsText) >= proseWords(chapterText), 'every word of the prose is on the page');
});

console.log('\n=== chapters without a basemap are untouched ===\n');
const john = read('walkers/john/index.html');
ok(/<main class="w-body">/.test(john) && !/walker-story/.test(john), 'John still uses the article template');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
```

- [ ] **Step 2: Run the test and confirm it fails.**

Run: `node js/walkers-story.test.js`
Expected: FAIL on "Sarah is a story page", or on the `s-data` match.

- [ ] **Step 3: Implement `scripts/walkers/story-page.mjs`.**

```js
import { renderChapterBody } from './chapter.mjs';
import { buildCards, replyLineRange } from './story-cards.mjs';
import { renderScreens, journeyQuote } from './screens/index.mjs';
import { phoneFrame } from './screens/phone.mjs';
import { projector } from './basemap.mjs';
import { inkPath } from './ink-line.mjs';
import { assemblePrompt, promptIngredients, STYLE_META } from './prompt.mjs';
import { promptInputFromWalk } from './prompt-input.mjs';
import { NUMBERS, localTime, localDate, localClock } from './walk-schema.mjs';
import { parseScreen } from './story-cards.mjs';
import { sealSvg, headFor, storeUrls } from './template.mjs';
import { htmlText, htmlAttr } from '../sunpath/escape.mjs';

const SITE = 'https://pilgrimapp.org';
const spelled = (n) => NUMBERS[n][0].toUpperCase() + NUMBERS[n].slice(1);
const MONTH = (walk) => new Intl.DateTimeFormat('en-US', { timeZone: walk.place.timeZone, month: 'long' }).format(new Date(walk.start));
const OBJ = { she: 'her', he: 'him', they: 'them' };
const r1 = (v) => Math.round(v * 10) / 10;

function baseSvg(bm, P) {
  const g = (cls, list) => list.map((d) => `<path class="${cls}" d="${d}"/>`).join('');
  const labels = bm.labels.map((l) => { const [x, y] = P(l.lat, l.lon); return `<text class="bm-lb bm-lb--${l.kind}" x="${Math.round(x)}" y="${Math.round(y)}">${htmlText(l.text)}</text>`; }).join('');
  return g('bm-water', bm.water) + g('bm-river', bm.river) + g('bm-res', bm.res) + g('bm-major', bm.major) + g('bm-foot', bm.foot) + labels;
}

export function renderStoryPage({ walk, sourceHtml, replyText, prev, next, datePublished, basemap, screens = {} }) {
  const { slug, name, sentence, description, light, place, start, care } = walk;
  const P = projector(basemap.origin);
  const route = walk.route.map((p) => { const [x, y] = P(p.lat, p.lon); return [r1(x), r1(y), p.alt]; });
  const routeD = 'M' + route.map(([x, y]) => `${x} ${y}`).join('L');
  const total = walk.durations.walk + walk.durations.talk + walk.durations.meditate;
  const imperial = walk.locale === 'en-US';
  const body = renderChapterBody(sourceHtml, walk);
  const cards = buildCards(body.sections, walk);
  const input = promptInputFromWalk(walk);
  const prompt = assemblePrompt(input, walk.prompt.custom ? { custom: walk.prompt.custom } : walk.prompt.style);
  const ctx = { walk, screens, prompt, imperial, journeyQuote: journeyQuote(walk) };
  const [hh, mm] = localTime(start, place.timeZone).split(':').map(Number);
  const startMinutes = hh * 60 + mm;
  const seal = sealSvg(walk, { size: 220 });
  const styleTitle = walk.prompt.custom ? walk.prompt.custom.title : STYLE_META[walk.prompt.style].title;

  const at = (sec) => { const f = Math.min(1, sec / total) * (route.length - 1); const i = Math.min(route.length - 2, Math.floor(f)), k = f - i; return [route[i][0] + (route[i + 1][0] - route[i][0]) * k, route[i][1] + (route[i + 1][1] - route[i][1]) * k]; };
  const talks = walk.recordings.map((r) => { const pts = []; for (let s = 0; s <= 8; s++) pts.push(at(r.at + r.seconds * s / 8).map(r1).join(' ')); return `<path class="s-talk" d="M${pts.join('L')}"/>`; }).join('');
  const pins = walk.recordings.map((r, i) => { const [x, y] = at(r.at).map(r1); return `<g class="s-pin" data-rec="${i}" transform="translate(${x} ${y})"><circle class="s-pin-pulse" r="16"/><circle class="s-pin-r" r="16"/><path d="M-3.5 -7v6a3.5 3.5 0 0 0 7 0v-6a3.5 3.5 0 0 0-7 0M-6.5 -1a6.5 6.5 0 0 0 13 0M0 5.5v3"/></g>`; }).join('');

  const range = replyLineRange(replyText, sourceHtml);
  const letter = String(replyText).trim().split('\n').map((l, i) => (range && i >= range.first && i <= range.last ? `<mark>${htmlText(l)}</mark>` : htmlText(l))).join('<br>');

  const xs = route.map((p) => p[0]), ys = route.map((p) => p[1]);
  const vb = `${Math.min(...xs) - 600} ${Math.min(...ys) - 400} ${Math.max(...xs) - Math.min(...xs) + 1200} ${Math.max(...ys) - Math.min(...ys) + 800}`;

  let lastSection = null;
  const cardHtml = cards.map((c, i) => {
    const sectionKey = c.kind + (c.at || '');
    const k = sectionKey !== lastSection && c.kind === 'moment' ? `<p class="s-k">${htmlText(c.at === 'Before' ? 'BEFORE' : c.at === 'Home' ? 'HOME' : c.at)}</p>` : '';
    lastSection = sectionKey;
    return `<section class="s-card" data-card="${i + 1}"><div class="s-c">${k}${c.html}</div></section>`;
  }).join('\n');
  const data = {
    slug, imperial, total, startMinutes, distance: walk.distance, steps: walk.steps, route,
    start: route[0].slice(0, 2),
    recordings: walk.recordings.map((r) => ({ at: r.at, seconds: r.seconds, words: r.text.split(' ') })),
    cards: [{ time: 0, camera: 'overview', screen: null, rec: -1, end: false, letter: false, ghost: true, phone: false }]
      .concat(cards.map((c) => ({ time: c.time, camera: c.camera, screen: c.screen && c.screen.id !== 'none' ? c.screen.key : null, rec: c.rec, end: c.end, after: c.end ? 'summary' : null, letter: false, ghost: c.kind === 'portrait', phone: !!(c.screen && c.screen.id !== 'none') })))
      .concat([{ time: total, camera: 'overview', screen: null, rec: -1, end: false, letter: true, ghost: false, phone: false }])
  };
  const { appStore, googlePlay } = storeUrls();
  const store = `data-umami-event-placement="walker-${htmlAttr(slug)}"`;
  const turn = (x, dir) => (x ? `<a class="s-tc" href="/walkers/${htmlAttr(x.slug)}" data-umami-event="walker-${dir}" data-umami-event-walker="${htmlAttr(slug)}"><span class="s-tc-d">${dir === 'prev' ? '← ' : ''}${htmlText(x.month.toUpperCase())}${dir === 'next' ? ' →' : ''}</span><svg viewBox="0 0 220 70" aria-hidden="true"><path d="${htmlAttr(x.ink)}"/></svg><span class="s-tc-t">${htmlText(x.sentence)}</span></a>` : '');
  const meta = `<b>${htmlText(place.name)}</b> · ${htmlText(new Intl.DateTimeFormat('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: place.timeZone }).format(new Date(start)))}, ${htmlText(localClock(start, place.timeZone))}`;

  return `<!DOCTYPE html>\n<html lang="en">\n<head>\n${headFor(walk, datePublished, ['/css/styles.css', '/css/walkers-base.css', '/css/walkers-story.css'])}\n</head>
<body class="walker walker-story walker-story--${htmlAttr(light)}" data-walker-name="${htmlAttr(name)}">
<a href="/walkers" class="walkers-back">&larr; Twelve Walkers</a>
<div class="s-stage" aria-hidden="true">
<svg class="s-map" viewBox="${vb}" preserveAspectRatio="xMidYMid slice"><defs><g id="s-base">${baseSvg(basemap, P)}</g></defs><use href="#s-base"/><path class="s-ghost" d="${routeD}"/><g id="s-walked"><path class="s-walk" d="${routeD}" pathLength="1000"/><g class="s-talks">${talks}</g></g><g class="s-pins">${pins}</g><circle class="s-puck-h" r="22" cx="${route[0][0]}" cy="${route[0][1]}"/><circle class="s-puck" r="9" cx="${route[0][0]}" cy="${route[0][1]}"/></svg>
<div class="s-fog s-fog--${htmlAttr(walk.weather ? walk.weather.condition : 'clear')}"><i></i><i></i><i></i></div><div class="s-vignette"></div>
<div class="s-bubble"><small>VOICE NOTE</small><span class="s-btext"></span></div>
<div class="s-letter"><p class="s-letter-fr">WHAT CLAUDE WROTE BACK · ${htmlText(styleTitle.toUpperCase())}</p><p>${letter}</p></div>
<div class="s-hud"><span class="s-clk" data-live="hud-clock">BEFORE</span><div class="s-bar"><b data-live="hud-bar"></b>${walk.recordings.map((r) => `<i style="left:${(r.at / total * 100).toFixed(1)}%"></i>`).join('')}</div><span class="s-hmeta" data-live="hud-meta"></span></div>
<p class="s-osm">Map data © OpenStreetMap contributors</p>
${phoneFrame(renderScreens(cards.concat([{ screen: parseScreen('summary') }]), ctx), { clock: `${((Math.floor(startMinutes / 60) + 11) % 12) + 1}:${String(startMinutes % 60).padStart(2, '0')}` })}
</div>
<main class="s-cards">
<section class="s-card s-card--hero" data-card="0"><div class="s-c"><p class="s-k">CHAPTER ${htmlText(spelled(walk.chapter).toUpperCase())} · ${htmlText(MONTH(walk).toUpperCase())}</p><h1>${htmlText(sentence)}</h1><p class="s-meta">${meta}</p><p class="w-walk-day" data-walk-date="${htmlAttr(localDate(start, place.timeZone))}" hidden></p><p class="s-cue">Scroll to walk with ${OBJ[walk.pronoun]} ↓</p></div></section>
${cardHtml}
<section class="s-card s-card--letter" data-card="${cards.length + 1}"><div class="s-c"><p class="s-k">What Claude returned · ${htmlText(styleTitle)}</p></div></section>
</main>
<section class="w-ritual-full"><h2>The prompt</h2><ul class="w-ingredients">${promptIngredients(input).map((i) => `<li>${htmlText(i)}</li>`).join('')}</ul><details class="w-prompt-full"><summary>Read the whole prompt, as the app wrote it</summary><pre>${htmlText(prompt)}</pre></details></section>
<section class="s-close">
 <div class="s-seal">${seal.svg}<p>${htmlText(name)}’s seal, pressed from this walk alone.</p></div>
 <div class="s-tom"><h2>Walk it tomorrow</h2><ol>${walk.tomorrow.map((s) => `<li>${htmlText(s)}</li>`).join('')}</ol>
  <div class="s-badges"><a href="${appStore}" class="app-store-badge" aria-label="Download on the App Store" data-umami-event="click-app-store" ${store}><span class="app-store-badge-icon" aria-hidden="true">&#63743;</span><span class="app-store-badge-text"><span class="app-store-badge-sub">Download on the</span><span class="app-store-badge-name">App Store</span></span></a><a href="${googlePlay}" class="google-play-badge" aria-label="Get it on Google Play" data-umami-event="click-google-play" ${store}><svg class="google-play-badge-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 22V2l18 10L3 22z"/></svg><span class="google-play-badge-text"><span class="google-play-badge-sub">Get it on</span><span class="google-play-badge-name">Google Play</span></span></a></div></div>
 <nav class="s-turn" aria-label="Twelve Walkers">${turn(prev, 'prev')}${turn(next, 'next')}<a class="s-all" href="/walkers">All twelve walkers</a></nav>
 <p class="w-composite">${htmlText(name)} is a composite, written from the ways people walk with Pilgrim.</p>
 ${care ? `<p class="w-care">${htmlText(care.line)} <a href="${htmlAttr(care.resource.url)}" rel="noopener">${htmlText(care.resource.name)}</a>: ${htmlText(care.resource.text)}</p>` : ''}
 <span class="w-end" data-walker="${htmlAttr(slug)}"></span>
 <p class="s-osm-close">Map data © OpenStreetMap contributors</p>
</section>
<script type="application/json" id="s-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<script defer src="/js/walkers-story-core.js"></script>
<script defer src="/js/walkers-story.js"></script>
<script defer src="/js/walkers.js"></script>
</body>
</html>
`;
}
```

**Supporting changes:**
- **`headFor` in `template.mjs`.** Move the head markup of
  `renderChapterPage` (from `<script>(function () { var p = location…` to
  the Umami `<script defer …>`) into an exported
  `headFor(walk, datePublished, stylesheets)`. Both pages call it.
  - The old page passes `['/css/styles.css', '/css/walkers-base.css', '/css/walkers.css']`.
  - The story page passes `['/css/styles.css', '/css/walkers-base.css', '/css/walkers-story.css']`.
  - Import it in `story-page.mjs` and call
    `headFor(walk, datePublished, [...])`.
  - The old page's bytes must stay identical. The final test checks John.
- **`storeUrls()` in `template.mjs`.** Export
  `storeUrls() → { appStore: APP_STORE, googlePlay: GOOGLE_PLAY }`.
- **The `prev` and `next` links in `build.mjs`.** Extend the `link()`
  helper to add `month: monthName(x.walk)` (from `shared.mjs`) and
  `ink: inkPath(x.walk.route, { width: 220, height: 70, pad: 8 })`. The old
  template ignores the extra fields.
- **The branch in `template.mjs`.**
  - Add `basemap = null, screens = {}` to `renderChapterPage`'s destructured
    arguments.
  - Its first line becomes:
    `if (basemap) return renderStoryPage({ walk, sourceHtml, replyText, prev, next, datePublished, basemap, screens });`
  - Import `renderStoryPage` from `./story-page.mjs`.
  - The two modules import each other. That's safe because both only use
    each other's functions at call time.
- **`loadChapters` in `build.mjs`.** Read the optional files:

```js
    const basemapFile = resolve(dir, 'basemap.json'), screensFile = resolve(dir, 'screens.json');
    const basemap = existsSync(basemapFile) ? JSON.parse(await readFile(basemapFile, 'utf8')) : null;
    const screens = existsSync(screensFile) ? JSON.parse(await readFile(screensFile, 'utf8')) : {};
```

  Add `basemap, screens` to the pushed chapter object.

- [ ] **Step 4: Add the `screen=` attributes to Sarah's chapter, then build.**

Run:
```
node scripts/walkers/build.mjs
node js/walkers-story.test.js
node js/walkers-claims.test.js
node scripts/walkers/template.test.mjs
node scripts/walkers/story-cards.test.mjs
git diff --stat walkers/
```

Expected:
- PASS for every test.
- `git diff --stat` shows only `walkers/sarah/index.html` and
  `walkers/_src/sarah/chapter.html` changed among the pages. The other
  eleven chapter pages and `walkers/index.html` are untouched.
- If `template.test.mjs` (which renders Sarah without a basemap) fails
  because it expects the old markup: keep that test on the old path. It
  calls `renderChapterPage` without `basemap`, so it still renders the
  article. It should pass unchanged.

- [ ] **Step 5: Commit.**

```bash
git add scripts/walkers/story-page.mjs scripts/walkers/template.mjs scripts/walkers/build.mjs scripts/walkers/screens/phone.mjs walkers/_src/sarah/chapter.html walkers/sarah/index.html js/walkers-story.test.js js/walkers-claims.test.js
git commit -m "feat(walkers): Sarah's chapter becomes a story page — stage, cards, phone, letter and close

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: The look and the motion

**Files:**
- Create: `css/walkers-story.css`
- Create: `js/walkers-story.js`
- Modify: `js/walkers-contrast.test.js` (story palettes)
- Test: `js/walkers-story-wiring.test.js`

**Interfaces:**
- Consumes: the DOM contract (Task 6), the `data-live` hooks (Task 5), and
  `WalkersStoryCore` (Task 3).
- Produces: the finished page behaviour. Nothing downstream consumes it.

**CSS source.** Port every rule from
`docs/walkers/redesign/story-sarah-mockup.html`'s `<style>`, with these
renames:

| Mockup | Plan |
|---|---|
| `.stage` | `.s-stage` |
| `#map` | `.s-map` |
| `.water`, `.rd-major`, `.rd-res`, `.rd-foot`, `.lb*` | `.bm-water`, `.bm-major`, `.bm-res`, `.bm-foot`, `.bm-lb*` |
| `.rt-ghost`, `.rt-walk`, `.rt-talk` | `.s-ghost`, `.s-walk`, `.s-talk` |
| `.pin*` | `.s-pin*` |
| `.puck`, `.puck-h` | `.s-puck`, `.s-puck-h` |
| `.fog` | `.s-fog` |
| `.vignette` | `.s-vignette` |
| `.bubble` | `.s-bubble` |
| `.hud` | `.s-hud` |
| `.letter` | `.s-letter` |
| `.phone`, `.scr`, `.island`, `.sb`, `.sc` | `.s-phone`, `.ph-scr`, `.ph-island`, `.ph-sb`, `.ph-sc` |
| the screen classes (`st-logo`, `aw`, `row`, `ab`, `pr`, `pd`, `pact`, …) | the `ph-` names used in Task 5's markup |
| `.steps`, `.step`, `.c` | `.s-cards`, `.s-card`, `.s-c` |
| `.close` and its children | `.s-close`, `.s-seal`, `.s-tom`, `.s-badges`, `.s-turn`, `.s-tc*` |

Keep every value and both media blocks (`max-width: 820px`, and
`prefers-reduced-motion`).

Add these rules, which the mockup lacked:

```css
/* One dark design (spec: Theme). The tint follows the walk's light. */
body.walker-story { --w-bg: #15130F; --w-ink: #F0EBE1; --w-muted: #C9C1B6; --w-accent: #D4A87A; background: var(--w-bg); color: var(--w-ink); margin: 0; padding: 0; }
body.walker-story--dawn   { --w-bg: #16151A; --w-ink: #F0EBE1; --w-muted: #C9C1B6; --w-accent: #D9A27F; }
body.walker-story--day    { --w-bg: #15140F; --w-ink: #F0EBE1; --w-muted: #C9C1B6; --w-accent: #A3B596; }
body.walker-story--golden { --w-bg: #18130D; --w-ink: #F0EBE1; --w-muted: #C9C1B6; --w-accent: #D4A261; }
body.walker-story--dusk   { --w-bg: #17131A; --w-ink: #F0EBE1; --w-muted: #C9C1B6; --w-accent: #E8A87C; }
body.walker-story--night  { --w-bg: #0E1015; --w-ink: #F0EBE1; --w-muted: #C9C1B6; --w-accent: #E8A87C; }

/* No JS: the whole route and every pin, the phone hidden, cards as an article. */
.s-stage:not(.is-live) .s-walk { stroke-dasharray: none; }
.s-stage:not(.is-live) .s-pin,
.s-stage:not(.is-live) .s-talk { opacity: 1; }
.s-stage:not(.is-live) .s-phone,
.s-stage:not(.is-live) .s-bubble,
.s-stage:not(.is-live) .s-letter,
.s-stage:not(.is-live) .s-hud,
.s-stage:not(.is-live) .s-puck,
.s-stage:not(.is-live) .s-puck-h { display: none; }

.ph-sc { position: absolute; inset: 0; opacity: 0; transition: opacity .45s; }
.ph-sc.is-on { opacity: 1; }
.s-phone.is-off { opacity: 0; transform: translateY(-46%) scale(var(--ps, 1)); }
.ph-rec.is-live { background: rgba(196,126,99,.18); box-shadow: 0 0 0 7px rgba(196,126,99,.12); }
.ph-end.is-pressed { background: rgba(148,142,136,.25); }
.ph-tb.is-done { visibility: hidden; }
.s-osm { position: absolute; right: 14px; bottom: 6px; margin: 0; font: 400 10px var(--font-ui, Lato, sans-serif); color: #5f5850; }
.w-ritual-full { max-width: 40rem; margin: 0 auto; padding: 60px 16px 0; color: var(--w-muted); }
.w-ritual-full h2 { font: 400 1.4rem 'Cormorant Garamond', serif; color: var(--w-ink); }
.w-ritual-full pre { white-space: pre-wrap; font: 400 .9rem/1.5 'Cormorant Garamond', serif; }
@media (prefers-reduced-motion: reduce) {
  .s-fog i, .s-pin.is-live .s-pin-pulse, .ph-caret { animation: none; }
  .s-phone, .ph-sc, .s-letter { transition: none; }
}
```

- [ ] **Step 1: Write the failing tests.** In `js/walkers-contrast.test.js`,
  before the summary lines, add the story palettes:

```js
const storyCss = fs.readFileSync(require('path').join(__dirname, '../css/walkers-story.css'), 'utf8');
const storyBlocks = [...storyCss.matchAll(/body\.walker-story--(dawn|day|golden|dusk|night)\s*\{([^}]*)\}/g)];
ok(storyBlocks.length === 5, 'five story palettes (' + storyBlocks.length + ')');
storyBlocks.forEach(([, name, body]) => {
  const v = (k) => (body.match(new RegExp('--w-' + k + ':\\s*(#[0-9A-Fa-f]{6})')) || [])[1];
  ok(ratio(v('ink'), v('bg')) >= 7, 'story ' + name + ': ink on bg ≥ 7');
  ok(ratio(v('muted'), v('bg')) >= 4.5, 'story ' + name + ': muted on bg ≥ 4.5');
  ok(ratio(v('accent'), v('bg')) >= 3, 'story ' + name + ': accent on bg ≥ 3');
});
```

Create `js/walkers-story-wiring.test.js`:

```js
/* Run via: node js/walkers-story-wiring.test.js — the driver keeps its promises
   without a browser: it reads only hooks the page emits, pauses off screen,
   honours reduced motion, and never touches shared files. */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
let passed = 0, failed = 0; const failures = [];
function ok(c, l) { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } }
const js = fs.readFileSync(path.join(ROOT, 'js/walkers-story.js'), 'utf8');
const page = fs.readFileSync(path.join(ROOT, 'walkers/sarah/index.html'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'css/walkers-story.css'), 'utf8');

const lives = [...js.matchAll(/data-live="([\w-]+)"/g)].map((m) => m[1]);
ok(lives.length >= 10, 'the driver names its live hooks (' + lives.length + ')');
lives.forEach((h) => ok(page.includes(`data-live="${h}"`), 'the page emits data-live="' + h + '"'));
ok(/IntersectionObserver/.test(js) && /visibilitychange/.test(js), 'the loop pauses off screen and in a hidden tab');
ok(/prefers-reduced-motion/.test(js), 'the driver checks reduced motion');
ok(/classList\.add\('is-live'\)/.test(js), 'JS marks the stage live; without it the page is an article');
ok(!/getBoundingClientRect\(\)[\s\S]{0,40}requestAnimationFrame/.test(js) && /function measure/.test(js), 'card positions are measured on resize, not every frame');
['.s-stage', '.s-map', '.s-phone', '.s-card', '.s-bubble', '.s-letter', '.ph-sc', '.s-close', '.app-store-badge'].forEach((sel) => ok(css.includes(sel), 'css styles ' + sel));
ok(!/walkers-story/.test(fs.readFileSync(path.join(ROOT, 'css/styles.css'), 'utf8')) && !/WalkersStory/.test(fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8')), 'nothing added to the shared styles.css or main.js');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
```

- [ ] **Step 2: Run the tests and confirm they fail.**
  - `node js/walkers-contrast.test.js`: FAIL, because walkers-story.css is
    missing.
  - `node js/walkers-story-wiring.test.js`: crashes on the missing
    `js/walkers-story.js`.

- [ ] **Step 3: Write `css/walkers-story.css`** as the port described above,
  plus the added rules.

- [ ] **Step 4: Write `js/walkers-story.js`.**

```js
/* Twelve Walkers, the story page. Scroll moves time; time moves the walker,
 * the phone and the map. Positions come from WalkersStoryCore. */
(function (root) {
  'use strict';
  var C = root.WalkersStoryCore;
  var doc = root.document;
  var stage = doc.querySelector('.s-stage');
  var dataEl = doc.getElementById('s-data');
  if (!C || !stage || !dataEl) return;
  var D = JSON.parse(dataEl.textContent);
  var reduce = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var prep = C.prepare(D.route);
  var startPt = { x: D.start[0], y: D.start[1] };
  var $ = function (s) { return stage.querySelector(s); };
  var all = function (s) { return Array.prototype.slice.call(doc.querySelectorAll(s)); };
  var live = function (name) { return all('[data-live="' + name + '"]'); };
  var setText = function (name, text) { live(name).forEach(function (el) { if (el.textContent !== text) el.textContent = text; }); };

  var map = $('.s-map'), walkPath = $('.s-walk'), ghost = $('.s-ghost'), puck = $('.s-puck'), puckH = $('.s-puck-h');
  var phone = $('.s-phone'), bubble = $('.s-bubble'), btext = $('.s-btext'), letter = $('.s-letter'), hud = $('.s-hud');
  var talks = all('.s-talk'), pins = all('.s-pin');
  var cards = all('.s-card');
  var screens = all('.ph-sc');
  var centers = [], tops = [], heights = [];
  var cam = null, running = false, visible = true, curRec = -1, curScreen = null;
  var firstVoice = -1;
  for (var fv = 0; fv < D.cards.length; fv++) if (D.cards[fv].screen && D.cards[fv].screen.indexOf('voice') === 0) { firstVoice = fv; break; }

  function measure() {
    var y = root.scrollY;
    centers = []; tops = []; heights = [];
    cards.forEach(function (c) { var r = c.getBoundingClientRect(); tops.push(r.top + y); heights.push(r.height); centers.push(r.top + y + r.height / 2); });
    var s = Math.min(1, (root.innerHeight * 0.84) / 690);
    doc.documentElement.style.setProperty('--ps', String(s));
  }

  function showScreen(key) {
    if (key === curScreen) return;
    curScreen = key;
    screens.forEach(function (s) { s.classList.toggle('is-on', s.getAttribute('data-screen') === key); });
  }

  function frame() {
    if (!running) return;
    var probe = root.scrollY + root.innerHeight * 0.55;
    var times = D.cards.map(function (c) { return c.time; });
    var st = C.timeFromScroll(centers, times, probe);
    var card = D.cards[st.index];
    var t = st.t;
    var local = C.localProgress(tops[st.index], heights[st.index], probe);
    var frac = Math.min(1, t / D.total);
    var pos = C.positionAt(prep, frac);

    walkPath.style.strokeDasharray = (frac * 1000) + ' 1000';
    ghost.style.opacity = card.ghost ? '0.55' : '0';
    [puck, puckH].forEach(function (c) { c.setAttribute('cx', pos.x); c.setAttribute('cy', pos.y); c.style.opacity = t > 0 || card.camera === 'follow' ? '1' : '0'; });
    D.recordings.forEach(function (r, i) {
      pins[i].classList.toggle('is-on', t >= r.at);
      pins[i].classList.toggle('is-live', card.rec === i);
      talks[i].style.opacity = t >= r.at + r.seconds * 0.5 ? '1' : '0';
    });

    var narrow = root.innerWidth < 820, aspect = root.innerHeight / root.innerWidth;
    var target = C.cameraTarget(card.camera, { pos: pos, start: startPt, bounds: prep.bounds, aspect: aspect, narrow: narrow });
    if (!cam || reduce) cam = { x: target.x, y: target.y, w: target.w }; else C.ease(cam, target, 0.08);
    map.setAttribute('viewBox', (cam.x - cam.w / 2) + ' ' + (cam.y - cam.w * aspect / 2) + ' ' + cam.w + ' ' + (cam.w * aspect));
    live('mini').forEach(function (m) { m.setAttribute('viewBox', (pos.x - 170) + ' ' + (pos.y - 150) + ' 340 340'); });
    live('mini-puck').forEach(function (p) { p.setAttribute('cx', pos.x); p.setAttribute('cy', pos.y); });
    var b = prep.bounds, side = Math.max(b.w, b.h) * 1.3;
    live('vignette').forEach(function (v) { v.setAttribute('viewBox', (b.x + b.w / 2 - side / 2) + ' ' + (b.y + b.h / 2 - side / 2) + ' ' + side + ' ' + side); });

    var sun = Math.min(1, Math.max(0, (t - D.total * 0.66) / (D.total * 0.34)));
    stage.style.setProperty('--sun', sun.toFixed(3));
    stage.classList.toggle('is-home', card.time >= D.total && card.camera === 'overview');

    phone.classList.toggle('is-off', !card.phone);
    if (card.phone) showScreen(card.after && local > 0.8 ? card.after : card.screen);
    var talk = C.talkSeconds(D.recordings, t);
    var recording = card.rec >= 0 && local < 0.75;
    setText('clock', C.fmtWall(D.startMinutes, t));
    setText('timer', C.fmtClock(t));
    setText('distance', C.fmtDistance(frac * D.distance, D.imperial));
    setText('steps', String(Math.round(frac * D.steps)));
    setText('ascent', C.fmtElevation(pos.ascent, D.imperial));
    setText('walk-time', C.fmtClock(t - talk));
    setText('talk-time', C.fmtClock(talk));
    setText('rec-label', recording ? 'Stop' : 'Record');
    all('.ph-rec').forEach(function (e) { e.classList.toggle('is-live', recording); });
    all('.ph-walkcol').forEach(function (e) { e.classList.toggle('is-act', !recording); });
    all('.ph-talkcol').forEach(function (e) { e.classList.toggle('is-act', recording); });
    all('.ph-end').forEach(function (e) { e.classList.toggle('is-pressed', !!card.end && local > 0.6); });

    var field = doc.querySelector('[data-intent]');
    if (field && card.screen && card.screen.indexOf('intent') === 0) {
      var it = field.getAttribute('data-intent'), n = reduce ? it.length : Math.round(Math.min(1, local * 1.8) * it.length);
      setText('intent-text', it.slice(0, n)); setText('intent-count', n + '/140');
    }
    if (card.screen && card.screen.indexOf('voice') === 0) {
      var shown = 0, pastFirst = st.index > firstVoice;
      D.recordings.forEach(function (r, i) {
        var on = reduce || pastFirst || local > 0.15 + i * 0.18;
        var tx = doc.querySelector('[data-tx="' + i + '"]'), tb = doc.querySelector('[data-tb="' + i + '"]');
        if (tx) tx.hidden = !on; if (tb) tb.classList.toggle('is-done', on); if (on) shown++;
      });
      setText('transcriptions', shown ? shown + ' transcription' + (shown === 1 ? '' : 's') + ' available' : 'Reflect on your walk');
    }
    if (card.screen && card.screen.indexOf('detail') === 0) {
      var pre = doc.querySelector('.ph-prompt');
      if (pre) pre.style.transform = 'translateY(' + (-local * Math.max(0, pre.scrollHeight - 380)) + 'px)';
      setText('copy-label', local > 0.7 ? 'Copied!' : 'Copy');
    }

    if (card.rec >= 0) {
      var r = D.recordings[card.rec];
      if (curRec !== card.rec) { btext.innerHTML = r.words.map(function (w) { return '<span class="s-w">' + w.replace(/</g, '&lt;') + '</span>'; }).join(' '); curRec = card.rec; }
      var shownWords = reduce ? r.words.length : C.revealCount(r.words.length, local);
      Array.prototype.forEach.call(btext.children, function (e, k) { e.classList.toggle('is-said', k < shownWords); });
      var pin = C.positionAt(prep, Math.min(1, r.at / D.total));
      var pt = new DOMPoint(pin.x, pin.y).matrixTransform(map.getScreenCTM());
      bubble.style.left = pt.x + 'px'; bubble.style.top = pt.y + 'px';
      bubble.classList.add('is-on');
    } else bubble.classList.remove('is-on');

    letter.classList.toggle('is-on', !!card.letter);
    hud.style.opacity = st.index === 0 || card.letter ? '0' : '1';
    setText('hud-clock', card.camera === 'follow' ? C.fmtClock(t) : (card.time >= D.total ? 'HOME' : 'BEFORE'));
    live('hud-bar').forEach(function (e) { e.style.width = (frac * 100) + '%'; });
    setText('hud-meta', card.camera === 'follow'
      ? C.fmtDistance(frac * D.distance, D.imperial) + ' · ' + C.fmtElevation(pos.ascent, D.imperial) + ' climbed'
      : card.time >= D.total ? C.fmtDistance(D.distance, D.imperial) + ' · ' + C.fmtClock(D.total) + ' · ' + D.recordings.length + ' voice notes' : '');

    root.requestAnimationFrame(frame);
  }

  function start() { if (!running && visible && !doc.hidden) { running = true; root.requestAnimationFrame(frame); } }
  function stop() { running = false; }

  stage.classList.add('is-live');
  measure();
  root.addEventListener('resize', measure);
  root.addEventListener('load', measure);
  doc.addEventListener('visibilitychange', function () { if (doc.hidden) stop(); else start(); });
  if ('IntersectionObserver' in root) {
    new IntersectionObserver(function (entries) {
      visible = entries.some(function (e) { return e.isIntersecting; });
      if (visible) start(); else stop();
    }).observe(doc.querySelector('.s-cards'));
  }
  start();
})(this);
```

**Notes for the implementer:**
- The fog colour comes from CSS:
  `.s-fog i { background: radial-gradient(closest-side, rgba(calc(170 + var(--sun,0) * 60) …)) }`
  is not valid CSS. Instead, use two stacked layers, `.s-fog i` (grey) and
  `.s-fog::after` (white), with `opacity: var(--sun)` on the white layer.
- `.s-stage.is-home .s-fog` gets `opacity: .35`.

- [ ] **Step 5: Run the tests and confirm they pass.**

Run:
```
node js/walkers-contrast.test.js
node js/walkers-story-wiring.test.js
node js/walkers-story.test.js
```
Expected: PASS for all three.

- [ ] **Step 6: Check it in the browser.**
  - Start a static server from the repo root:
    `node -e "require('http').createServer((q,s)=>{const f=require('path').join(process.cwd(),decodeURIComponent(q.url.split('?')[0]));const p=require('fs').existsSync(f)&&require('fs').statSync(f).isDirectory()?f+'/index.html':(require('fs').existsSync(f)?f:f+'.html');require('fs').readFile(p,(e,b)=>{s.writeHead(e?404:200,{'content-type':p.endsWith('.css')?'text/css':p.endsWith('.js')?'text/javascript':'text/html'});s.end(b)})}).listen(8765)"`
  - Run it in the background, then open `http://localhost:8765/walkers/sarah/`.
  - Compare the page against `docs/walkers/redesign/story-sarah-mockup.html`
    at 1440×900 and 390×844, at the same scroll positions:
    - the hero
    - Before / search
    - intention typing
    - 0:07 with the bubble
    - the End press
    - the summary
    - Transcribe
    - the prompt
    - the letter
    - the close
  - Also check with JS disabled: a readable article over a static map with
    the full route.
  - Also check with reduced motion emulated: no easing, full text shown.
  - The console must stay clean.

- [ ] **Step 7: Commit.**

```bash
git add css/walkers-story.css js/walkers-story.js js/walkers-contrast.test.js js/walkers-story-wiring.test.js
git commit -m "feat(walkers): the story moves — camera, fog, voice-note bubbles and a phone that keeps time

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Weight, the whole suite, and the pilot handoff

**Files:**
- Modify: `js/page-weight.test.js` (re-pin `walkers/sarah/index.html` only)

- [ ] **Step 1: Run the full suite.**

```bash
for f in js/*.test.js; do node "$f" >/dev/null 2>&1 || echo "FAIL $f"; done
for f in scripts/walkers/*.test.mjs; do node "$f" >/dev/null 2>&1 || echo "FAIL $f"; done
node scripts/walkers/build.mjs --check && node scripts/validate-metadata.mjs && node scripts/sunpath/build-permalinks.mjs --check
```

Expected: no `FAIL` lines except `js/page-weight.test.js`. That one fails
on `walkers/sarah/index.html` alone. Note the printed KB.

- [ ] **Step 2: Re-pin Sarah.**
  - In `BASELINE_KB`, replace Sarah's line with the measured value and a
    comment that states the real cost per file. Run
    `node js/page-weight.test.js` and copy the per-file parts it prints:

```js
  // Sarah is the first story page (2026-11-30): the document carries her
  // basemap (Stillwater's streets and the St. Croix, ~N KB gz) and the
  // phone's eight screens; css/walkers-story.css (+N) and
  // js/walkers-story.js + walkers-story-core.js (+N) replace
  // css/walkers.css; js/main.js and moon.js are no longer loaded (−N).
  'walkers/sarah/index.html':                   NN.NN,
```

  - Replace every `N` with the printed numbers before committing. A
    comment with letters in place of numbers is a plan failure.
  - No other baseline may move. If one does, a shared asset changed.
    Find it and revert that change rather than re-pinning.

- [ ] **Step 3: Run the suite again.**
  - Expected: no `FAIL` lines at all.

- [ ] **Step 4: Commit.**

```bash
git add js/page-weight.test.js
git commit -m "chore(walkers): pin Sarah's story page weight

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Step 5: Hand the pilot to the user.** Keep the local server
  running. Send the user:
  - `http://localhost:8765/walkers/sarah/`
  - desktop and phone screenshots of the hero, 0:07, the summary, the
    letter and the close

  The spec's Stage 1 ends with the user's review of Sarah in the browser.
  Plan 2 (the screen library) does not start until they sign off.
