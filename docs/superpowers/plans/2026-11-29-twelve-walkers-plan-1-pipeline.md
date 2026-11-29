# Twelve Walkers, Plan 1: store placements and the chapter pipeline

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Do two things.

1. Tag every App Store and Google Play link on the site with where it sits, and
   ship that on its own.
2. Build the generator that turns one chapter's sources (prose plus walk data)
   into a finished, SEO-complete chapter page. The page includes the walker's
   real seal, assembled prompt, ink line, sounds and tracked store links. This
   is proven end to end with Sarah's chapter, using placeholder prose.

**Architecture:** This follows the `/sunpath` permalink pattern.

- **Pure, DOM-free cores** that node tests can run:
  - `js/seal-core.js`
  - `scripts/walkers/ink-line.mjs`
  - `scripts/walkers/prompt.mjs`
  - `scripts/walkers/walk-schema.mjs`
- **A template** (`scripts/walkers/template.mjs`) renders a chapter's HTML from
  its walk data and its prose.
- **A build script** (`scripts/walkers/build.mjs`) writes
  `walkers/<slug>/index.html` and has a `--check` mode, which the pre-commit
  hook runs.
- **Page-only CSS and JS** in `css/walkers.css` and `js/walkers.js`. Neither
  `css/styles.css` nor `js/main.js` is touched.

**Tech Stack:** Static HTML, vanilla JS (browser IIFE/UMD), Node 22 ESM build
scripts, node test files run directly (`node js/x.test.js`). There is no test
framework and no new dependencies.

**Spec:** `docs/superpowers/specs/2026-11-29-twelve-walkers-design.md`

**Later plans** are written when each stage begins, against the data format this
plan sets:
- Plan 2: the twelve chapters through the writing pipeline
- Plan 3: the `/walkers` contents page, the monthly card and the share kit
- Plan 4: the homepage scene

## Global Constraints

- Store links keep their existing event names (`click-app-store`,
  `click-google-play`, `seek-*`). Each gains `data-umami-event-placement`.
- New page code goes only in `css/walkers.css`, `js/walkers.js` and
  `scripts/walkers/*`. Never in `css/styles.css` or `js/main.js` (they are
  shared by 10 and 8 pages and governed by the page-weight ratchet).
- No new npm dependencies. Node 22 built-ins only (`node:crypto`, `node:fs`,
  `node:path`, `node:url`).
- Escape every data-derived string with `scripts/sunpath/escape.mjs`:
  `htmlText`, `htmlAttr`, and `jsonStr` for JSON-LD.
- Every `localStorage` access goes in try/catch. Pages must render fully with
  storage missing and with JS disabled.
- Under `prefers-reduced-motion: reduce`, animations show their finished state.
- The composite line goes on every chapter: *"[Name] is a composite, written
  from the ways people walk with Pilgrim."*
- App facts follow the spec's *Facts this design rests on*. Never show:
  - pausing
  - circles or group walks
  - an in-app haiku feature
  - standalone meditation
  - Apple Watch, HealthKit, Siri or iCloud
  - the podcast submission
  - intention suggestion chips
- A whisper is a random pre-recorded clip from a chosen energy, never the
  walker's own voice.
- Canonical URLs are `https://pilgrimapp.org/walkers/<slug>`, with no trailing
  `.html`.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
  Never use `--no-verify`.

## Review Focus

1. **Storage is blocked** (Safari private mode, cookies off). The chapter still
   renders and plays audio, there are no console errors, and the reading state
   just isn't saved. Tested in Task 8 (`js/walkers.test.js`, throwing-storage
   case).
2. **JS is disabled.** The whole chapter is readable, the ink line is visible
   fully drawn, the store links work, and the sound buttons are hidden instead
   of dead. Tested in Task 8 (the template emits a drawn line by default, and
   the sound buttons carry `hidden` until JS removes it).
3. **An audio clip fails to load** (offline, codec, CDN). The button says it
   couldn't play and nothing throws. Tested in Task 8 (`js/walkers.test.js`,
   rejected-play case).
4. **Data strings contain `&`, `<`, `"` or `'`.** Title, meta, JSON-LD and body
   stay valid. Tested in Task 7 (template test with a hostile fixture).
5. **The build machine's time zone differs from the walk's place.** Times and
   dates render in the walk's own zone, identically under `TZ=UTC` and
   `TZ=Asia/Tokyo`. Tested in Task 3 (`walk-schema` time helpers) and Task 9
   (`--check` run under two TZ values).

---

### Task 1: Store-link placements (ships alone)

Do this on its own branch from `main`, so it can merge before the rest:

```bash
git switch main && git pull && git switch -c feat/store-placements
```

**Files:**
- Create: `js/store-placement.test.js`
- Modify:
  - `index.html:1532` and `:1539` (story end)
  - `index.html:2038` and `:2045` (footer)
  - `guide.html:501`
  - `compare.html:434`
  - `seek.html:225`, `:227`, `:284`, `:286`
  - `js/sunpath-turnings.js:164-168`

**Interfaces:**
- Produces: the attribute `data-umami-event-placement="<placement>"` on every
  store `<a>`. Placement vocabulary:
  - `story-end`, `footer` (homepage)
  - `guide`, `compare`, `seek-bridge`, `seek-end`, `sunpath-turning`
  - later: `walkers-index`, `walker-<slug>`

- [ ] **Step 1: Write the failing test**

Create `js/store-placement.test.js`:

```js
/* =============================================
   Store placements — every App Store / Google Play link says where it sits

   Run via:  node js/store-placement.test.js

   The event names (click-app-store, click-google-play, seek-*) carry two
   years of history, so they stay. Where the click happened rides along as
   an Umami event property, data-umami-event-placement. Without it the
   homepage's two badge pairs and /guide and /compare all report as one.
   ============================================= */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const STORE = /(apps\.apple\.com\/app\/pilgrim|play\.google\.com\/store\/apps\/details\?id=org\.walktalkmeditate\.pilgrim)/;
const SKIP = ['node_modules', 'assets', 'scripts', 'docs', '.git', '.superpowers', '.claude', '.kaijutsu', '.venv'];

let passed = 0, failed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}

function walk(dir, ext, acc) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) {
    if (e.name.startsWith('.') || SKIP.indexOf(e.name) !== -1) return;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, ext, acc);
    else if (e.name.endsWith(ext) && !e.name.endsWith('.test.js')) acc.push(p);
  });
  return acc;
}

console.log('\n=== Every store <a> in every page names its placement ===\n');

walk(ROOT, '.html', []).forEach(function (file) {
  const html = fs.readFileSync(file, 'utf8');
  const anchors = html.match(/<a\b[^>]*>/g) || [];
  anchors.filter(function (a) { return STORE.test(a); }).forEach(function (a) {
    const rel = path.relative(ROOT, file);
    const placement = (a.match(/data-umami-event-placement="([a-z0-9-]+)"/) || [])[1];
    ok(/data-umami-event="[a-z0-9-]+"/.test(a), rel + ': store link has an event — ' + a.slice(0, 90));
    ok(!!placement, rel + ': store link has a placement — ' + a.slice(0, 90));
  });
});

console.log('\n=== Scripts that build store links set a placement too ===\n');

walk(path.join(ROOT, 'js'), '.js', []).forEach(function (file) {
  const src = fs.readFileSync(file, 'utf8');
  const assigns = src.match(/\.href\s*=\s*'https:\/\/(apps\.apple\.com|play\.google\.com)[^']*'/g) || [];
  if (!assigns.length) return;
  const rel = path.relative(ROOT, file);
  ok(/dataset\.umamiEvent\s*=/.test(src), rel + ': sets dataset.umamiEvent');
  ok(/dataset\.umamiEventPlacement\s*=/.test(src), rel + ': sets dataset.umamiEventPlacement');
});

console.log('\n=== Summary ===\n');
console.log('passed: ' + passed);
console.log('failed: ' + failed);
if (failures.length) { console.log('\nfailures:'); failures.forEach(function (f) { console.log('  - ' + f); }); }
process.exit(failed ? 1 : 0);
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node js/store-placement.test.js`
Expected: FAIL. Every store `<a>` reports "has a placement ✗", and
`js/sunpath-turnings.js` fails both checks.

- [ ] **Step 3: Add the placements**

Add the attribute after the existing `data-umami-event` on each tag:
- `index.html` line 1532 (App Store) and 1539 (Google Play), inside
  `#scene-9`: `data-umami-event-placement="story-end"`
- `index.html` lines 2038 and 2045, the footer badges:
  `data-umami-event-placement="footer"`
- `guide.html:501`: `data-umami-event-placement="guide"`
- `compare.html:434`: `data-umami-event-placement="compare"`
- `seek.html:225` and `:227`: `data-umami-event-placement="seek-bridge"`
- `seek.html:284` and `:286`: `data-umami-event-placement="seek-end"`

`js/store-link.js` swaps only `href` and `umamiEvent` on Android, so the
placement carries over to the Google Play event without any change there.

In `js/sunpath-turnings.js`, after `appLink.rel = 'noopener';`, add:

```js
    appLink.dataset.umamiEvent = 'click-app-store';
    appLink.dataset.umamiEventPlacement = 'sunpath-turning';
```

- [ ] **Step 4: Run the test and the existing gates**

Run: `node js/store-placement.test.js && node js/page-weight.test.js && node scripts/validate-metadata.mjs`
Expected: all pass. The page-weight drift is under its tolerance. If
`index.html` exceeds it, the bytes come from four attributes (about 0.01 KB
gzipped) and need no baseline change.

- [ ] **Step 5: Check it in the browser**

Serve the site (`python3 -m http.server 8080`), open `/`, and scroll to the
story's end. In DevTools → Network, filter for `api/send` and click the App
Store badge. The payload carries `"name":"click-app-store"` and
`"data":{"placement":"story-end"}`. Cancel the navigation.

- [ ] **Step 6: Commit and open a PR**

```bash
git add js/store-placement.test.js index.html guide.html compare.html seek.html js/sunpath-turnings.js
git commit -m "feat(analytics): name where every store link sits

Event names keep their history; a placement property now tells the
homepage's story-end and footer badges apart, and /guide, /compare and
/seek from each other. The sunpath turning link gains its first event.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push -u origin feat/store-placements
gh pr create --fill
```

Then return to the feature branch, bringing the test along:

```bash
git switch feat/twelve-walkers && git cherry-pick feat/store-placements
```

---

### Task 2: Seal core, the same seal in node and the browser

**Files:**
- Create:
  - `js/seal-core.js`
  - `js/seal-core.test.js`
  - `js/fixtures/seal-home.svg`
  - `scripts/walkers/capture-home-seal.mjs` (one-off golden capture, kept for
    re-capture)
- Modify: `js/seal.js` (render through the core); `index.html` (load
  `js/seal-core.js` before `js/seal.js`, line 2130)

**Interfaces:**
- Produces, as a UMD global `SealCore` in the browser or `module.exports` in
  node:
  - `SealCore.hashInput(walk) -> string`. `walk` is `{ route: [{lat, lon, alt}],
    distance, activeDuration, meditateDuration, talkDuration, startDate }`,
    with durations in seconds, distance in metres, and `startDate` as an ISO
    string.
  - `SealCore.svg(walk, hashHex, opts) -> string`. `opts` is `{ idPrefix =
    'seal', moon = null | { phase: 0..1, shadow: '#EDE6D8' }, top = 'PILGRIM
    · SPRING 2026', bottom = 'MORNING WALK', size = 240 }`. It returns the
    `<svg>…</svg>` markup with no `<p class="seal-hash">`. It is byte-identical
    to the current homepage seal when called with
    `{ idPrefix: 'seal', moon: null }` and the homepage `walkData`.
  - `SealCore.labels(startDateIso, timeZone) -> { top, bottom }`.
    `top = 'PILGRIM · ' + SEASON + ' ' + YEAR` (northern-hemisphere
    meteorological season by month in `timeZone`).
    `bottom = MORNING|AFTERNOON|EVENING|NIGHT + ' WALK'` by local hour:
    05–11 morning, 12–16 afternoon, 17–20 evening, otherwise night.

- [ ] **Step 1: Capture the golden from the current seal.js**

Create `scripts/walkers/capture-home-seal.mjs`:

```js
// Runs today's js/seal.js under a minimal DOM shim and writes the seal SVG it
// renders to js/fixtures/seal-home.svg. Re-run only if the homepage seal is
// changed on purpose. Moon mark is off (window.Moon absent), so the golden is
// date-independent.
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
import { webcrypto } from 'node:crypto';

const src = readFileSync(new URL('../../js/seal.js', import.meta.url), 'utf8');
let captured = '';
const stub = () => ({ style: {}, classList: { add() {}, remove() {} }, appendChild() {}, addEventListener() {}, querySelectorAll: () => [], querySelector: () => null, getAttribute: () => null });
const container = {
  style: {}, appendChild() {},
  set innerHTML(v) { captured = v; }, get innerHTML() { return captured; },
  querySelector: (sel) => (sel === '.seal-svg' ? stub() : null),
};
const ctx = {
  window: {}, crypto: webcrypto, TextEncoder,
  document: { querySelector: (s) => (s === '.goshuin-visual' ? container : null), createElement: stub, body: {} },
  getComputedStyle: () => ({ getPropertyValue: () => '' }),
  IntersectionObserver: function () { return { observe() {}, disconnect() {} }; },
};
vm.runInNewContext(src, ctx);
await new Promise((r) => setTimeout(r, 50));
const svg = captured.slice(0, captured.indexOf('</svg>') + '</svg>'.length);
if (!svg.startsWith('<svg')) throw new Error('capture failed: ' + captured.slice(0, 80));
writeFileSync(new URL('../../js/fixtures/seal-home.svg', import.meta.url), svg + '\n');
console.log('wrote js/fixtures/seal-home.svg (' + svg.length + ' chars)');
```

Run: `mkdir -p js/fixtures && node scripts/walkers/capture-home-seal.mjs`
Expected: `wrote js/fixtures/seal-home.svg (… chars)`. The file starts with
`<svg class="seal-svg"`.

- [ ] **Step 2: Write the failing test**

Create `js/seal-core.test.js`:

```js
/* =============================================
   Seal core — one seal, drawn the same in node and in the browser

   Run via:  node js/seal-core.test.js

   Each walker's chapter carries the seal its walk would press. The build
   draws it in node; the homepage draws its own in the browser. Both must
   come from one function, and that function must still draw today's
   homepage seal to the byte (js/fixtures/seal-home.svg was captured from
   the seal.js that shipped before the split).
   ============================================= */

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const S = require('./seal-core.js');

let passed = 0, failed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}
function eq(a, e, label) { ok(a === e, label + '  (' + JSON.stringify(a) + ' vs ' + JSON.stringify(e) + ')'); }

const HOME = {
  route: [
    {lat:42.8782,lon:-8.5448,alt:280},{lat:42.8810,lon:-8.5405,alt:310},
    {lat:42.8835,lon:-8.5380,alt:340},{lat:42.8860,lon:-8.5355,alt:370},
    {lat:42.8880,lon:-8.5330,alt:395},{lat:42.8895,lon:-8.5300,alt:410},
    {lat:42.8910,lon:-8.5270,alt:390},{lat:42.8930,lon:-8.5240,alt:365},
    {lat:42.8950,lon:-8.5210,alt:345},{lat:42.8970,lon:-8.5185,alt:330},
    {lat:42.8985,lon:-8.5160,alt:310},{lat:42.8806,lon:-8.5446,alt:235}
  ],
  distance: 8200, activeDuration: 6300, meditateDuration: 900, talkDuration: 480,
  startDate: '2026-03-20T07:00:00Z'
};
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

console.log('\n=== hashInput is the string the homepage has always hashed ===\n');
eq(sha(S.hashInput(HOME)), 'df3dfefdd4260f3d9da2e4671e593a1a4545e6e71cd834ab6b3e241c490df2aa', 'homepage walk hashes to its published fingerprint');

console.log('\n=== svg() draws today\'s homepage seal to the byte ===\n');
const golden = fs.readFileSync(path.join(__dirname, 'fixtures/seal-home.svg'), 'utf8').trim();
eq(S.svg(HOME, sha(S.hashInput(HOME)), { idPrefix: 'seal', moon: null }), golden, 'svg matches the captured golden');

console.log('\n=== two seals on one page never share an id ===\n');
const a = S.svg(HOME, sha(S.hashInput(HOME)), { idPrefix: 'seal-sarah', moon: null });
ok(a.indexOf('id="seal-sarah-rough"') !== -1 && a.indexOf('url(#seal-sarah-rough)') !== -1, 'filter id is prefixed and referenced');
ok(a.indexOf('id="seal-sarah-top"') !== -1 && a.indexOf('href="#seal-sarah-top"') !== -1, 'arc ids are prefixed and referenced');

console.log('\n=== the moon is the walk\'s moon, when asked for ===\n');
const m = S.svg(HOME, sha(S.hashInput(HOME)), { idPrefix: 'seal', moon: { phase: 0.25, shadow: '#EDE6D8' } });
ok(/<circle cx="120" cy="120" r="10.8" fill="#[0-9A-F]{6}" opacity="0.55"\/>/.test(m), 'moon mark drawn at the centre with the given phase');

console.log('\n=== labels follow the walk\'s own clock ===\n');
const l1 = S.labels('2027-03-14T06:40:00-04:00', 'America/Chicago');
eq(l1.top, 'PILGRIM · SPRING 2027', 'March is spring');
eq(l1.bottom, 'MORNING WALK', '05:40 local is morning');
eq(S.labels('2027-08-12T07:10:00Z', 'America/Chicago').bottom, 'NIGHT WALK', '02:10 local is night, whatever the build TZ');
eq(S.labels('2027-12-21T15:00:00Z', 'America/Chicago').top, 'PILGRIM · WINTER 2027', 'December is winter of that year');

console.log('\n=== Summary ===\n');
console.log('passed: ' + passed + '\nfailed: ' + failed);
if (failures.length) { console.log('\nfailures:'); failures.forEach(function (f) { console.log('  - ' + f); }); }
process.exit(failed ? 1 : 0);
```

- [ ] **Step 3: Run it and watch it fail**

Run: `node js/seal-core.test.js`
Expected: FAIL with `Cannot find module './seal-core.js'`.

- [ ] **Step 4: Write `js/seal-core.js`**

Move the drawing code out of `js/seal.js` without changing any arithmetic:
`hexToBytes`, the rings, lines, dots, elevation polygon, arcs and text. Then
parameterise only what the interface names. These must stay byte-identical:
- The default `top` and `bottom` strings.
- The filter id `seal-rough`, built as `idPrefix + '-rough'`.
- The arc ids `seal-top` and `seal-bottom`, built as `idPrefix + '-top'` and
  `idPrefix + '-bottom'`.
- The order of attributes.

```js
/* The goshuin seal — pure core, DOM-free.
 * js/seal.js draws the homepage's seal through it; scripts/walkers/build.mjs
 * draws each walker's seal through it at build time. One function, so a
 * walker's seal is the seal its walk would press.
 */
(function (root) {
  'use strict';

  function hashInput(walk) {
    var parts = walk.route.map(function (p) { return p.lat.toFixed(5) + ',' + p.lon.toFixed(5); });
    parts.push(String(walk.distance), String(walk.activeDuration), String(walk.meditateDuration),
               String(walk.talkDuration), walk.startDate);
    return parts.join('|');
  }

  function hexToBytes(hex) {
    var bytes = new Uint8Array(hex.length / 2);
    for (var i = 0; i < hex.length; i += 2) bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
    return bytes;
  }

  function moonMark(mx, my, mr, phase, sealColor, shadow) {
    var path;
    if (phase < 0.5) {
      var s1 = 1 - phase * 4;
      path = 'M ' + mx + ',' + (my - mr) + ' A ' + mr + ',' + mr + ' 0 0,1 ' + mx + ',' + (my + mr) +
             ' C ' + (mx + mr * s1) + ',' + (my + mr * 0.55) + ' ' + (mx + mr * s1) + ',' + (my - mr * 0.55) + ' ' + mx + ',' + (my - mr) + ' Z';
    } else {
      var s2 = (phase - 0.5) * 4 - 1;
      path = 'M ' + mx + ',' + (my + mr) + ' A ' + mr + ',' + mr + ' 0 0,1 ' + mx + ',' + (my - mr) +
             ' C ' + (mx - mr * s2) + ',' + (my - mr * 0.55) + ' ' + (mx - mr * s2) + ',' + (my + mr * 0.55) + ' ' + mx + ',' + (my + mr) + ' Z';
    }
    return '<circle cx="' + mx + '" cy="' + my + '" r="' + mr + '" fill="' + sealColor + '" opacity="0.55"/>' +
           '<path d="' + path + '" fill="' + shadow + '" opacity="0.95"/>';
  }

  function svg(walk, hashHex, opts) {
    opts = opts || {};
    var idp = opts.idPrefix || 'seal';
    var size = opts.size || 240;
    var top = opts.top || 'PILGRIM · SPRING 2026';
    var bottom = opts.bottom || 'MORNING WALK';
    var bytes = hexToBytes(hashHex);
    // … the body of renderSeal() from js/seal.js, verbatim, with:
    //   walkData            -> walk
    //   'seal-rough'        -> idp + '-rough'   (both the id and the url(#…))
    //   'seal-top'          -> idp + '-top'     (id and href)
    //   'seal-bottom'       -> idp + '-bottom'  (id and href)
    //   the literal top/bottom label strings -> top / bottom
    //   buildMoonMark(cx, cy, size*0.045) ->
    //     (opts.moon ? moonMark(cx, cy, size * 0.045, opts.moon.phase, sealColor, opts.moon.shadow) : '')
    // and ending at the closing '</svg>' (no seal-hash paragraph, no DOM).
    return svgString;
  }

  var SEASONS = ['WINTER', 'WINTER', 'SPRING', 'SPRING', 'SPRING', 'SUMMER', 'SUMMER', 'SUMMER', 'AUTUMN', 'AUTUMN', 'AUTUMN', 'WINTER'];
  function labels(startDateIso, timeZone) {
    var parts = new Intl.DateTimeFormat('en-US', { timeZone: timeZone, year: 'numeric', month: 'numeric', hour: 'numeric', hourCycle: 'h23' })
      .formatToParts(new Date(startDateIso));
    var get = function (t) { return Number(parts.find(function (p) { return p.type === t; }).value); };
    var month = get('month'), year = get('year'), hour = get('hour');
    var tod = hour >= 5 && hour <= 11 ? 'MORNING' : hour >= 12 && hour <= 16 ? 'AFTERNOON' : hour >= 17 && hour <= 20 ? 'EVENING' : 'NIGHT';
    return { top: 'PILGRIM · ' + SEASONS[month - 1] + ' ' + year, bottom: tod + ' WALK' };
  }

  var api = { hashInput: hashInput, svg: svg, labels: labels };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SealCore = api;
})(this);
```

The comment block inside `svg()` names the exact mechanical edits. The body
itself is the existing code (`js/seal.js` lines 44–153), pasted in, not
retyped.

- [ ] **Step 5: Run the test**

Run: `node js/seal-core.test.js`
Expected: all ✓. If the golden check fails, diff the two strings (write both to
the scratchpad and run `diff`). The usual cause is a changed attribute order or
a `toFixed` that got lost.

- [ ] **Step 6: Point js/seal.js at the core**

Replace `js/seal.js`'s `computeHash` and the SVG-building part of `renderSeal`
with calls into `window.SealCore`. Keep the async SHA-256 (`crypto.subtle`) and
all DOM behaviour: draw-in, tooltip, observer, and the hash paragraph.

```js
  async function computeHash(data) {
    var encoded = new TextEncoder().encode(window.SealCore.hashInput(data));
    var hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(hashBuffer)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }

  async function renderSeal() {
    var hash = await computeHash(walkData);
    var shadow = getComputedStyle(document.body).getPropertyValue('--parchment-secondary').trim() || '#EDE6D8';
    var moon = (window.Moon && typeof window.Moon.getMoonPhase === 'function')
      ? { phase: window.Moon.getMoonPhase(new Date()), shadow: shadow } : null;
    var svg = window.SealCore.svg(walkData, hash, { idPrefix: 'seal', moon: moon });
    container.innerHTML = svg + '<p class="seal-hash"><span class="seal-hash-label">SHA-256</span> <span class="seal-hash-value">' + hash + '</span></p>';
    // … unchanged from here: svgEl, strokes/dots draw-in, hashEl, observer, tooltip
  }
```

In `index.html`, add `<script src="js/seal-core.js"></script>` on the line
before `<script src="js/seal.js"></script>`. Then add `js/seal-core.js`
to the `index.html` weight. The ratchet counts it automatically. Expect about
+0.1 KB, since the code moved rather than grew.

- [ ] **Step 7: Verify the homepage seal is unchanged**

Run: `node js/seal-core.test.js && node js/page-weight.test.js`
Then serve the site and scroll to the goshuin section on `/`. The seal draws in
as before, the tooltip works, and the hash reads `df3dfefd…f2aa`.

- [ ] **Step 8: Commit**

```bash
git add js/seal-core.js js/seal-core.test.js js/fixtures/seal-home.svg scripts/walkers/capture-home-seal.mjs js/seal.js index.html js/page-weight.test.js
git commit -m "refactor(seal): draw the seal through a DOM-free core

So the walker build can press each walker's seal in node, the same way
the homepage presses its own. The homepage seal is unchanged to the byte
(golden captured from the old seal.js).

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Walk data schema, the feature list and the places

**Files:**
- Create:
  - `scripts/walkers/walk-schema.mjs`
  - `scripts/walkers/walk-schema.test.mjs`
  - `scripts/walkers/features.mjs`
  - `docs/walkers/places.md`
  - `walkers/_src/sarah/walk.json`

**Interfaces:**
- Produces:
  - `validateWalk(walk) -> string[]`: error messages, empty if valid. Each
    message names the slug and the field.
  - `localTime(iso, timeZone) -> 'H:MM'` (24h)
  - `localDate(iso, timeZone) -> 'YYYY-MM-DD'`
  - `localClock(iso, timeZone) -> '6:40am'`
  - `walkMinutesSpelled(words) -> 'A fourteen-minute walk'`, with the reading
    pace fixed at 200 words per minute
  - `FEATURES`: an array of `{ id, label }` (the coverage vocabulary) from
    `features.mjs`
  - The `walk.json` shape below. Every later task reads it.

```json
{
  "slug": "sarah",
  "name": "Sarah",
  "pronoun": "she",
  "chapter": 3,
  "sentence": "Sarah has something to write.",
  "seoTitle": "Walking through writer's block: Sarah's morning walk",
  "description": "A novelist stuck on chapter four walks at dawn and talks the chapter out loud. How Pilgrim records, transcribes on her phone, and turns the walk into a prompt.",
  "firstLine": "Placeholder first line.",
  "place": { "name": "Stillwater, Minnesota", "landmark": "Lowell Park, Stillwater", "lat": 45.0566, "lon": -92.8063, "timeZone": "America/Chicago" },
  "locale": "en-US",
  "start": "2027-03-14T06:40:00-05:00",
  "light": "dawn",
  "mode": "wander",
  "intention": "Let the chapter speak.",
  "distance": 4180,
  "ascent": 31,
  "steps": 5720,
  "durations": { "walk": 2460, "talk": 410, "meditate": 0 },
  "weather": { "condition": "fog", "tempC": 3, "humidity": 0.9, "windMps": 1.2 },
  "celestial": null,
  "seek": null,
  "honor": null,
  "photos": [],
  "narrativeArc": null,
  "recentWalks": [],
  "threadsDossier": null,
  "directives": null,
  "route": [ { "lat": 45.0566, "lon": -92.8063, "alt": 210 } ],
  "recordings": [ { "at": 1140, "seconds": 38, "text": "Placeholder transcript line." } ],
  "meditations": [],
  "waypoints": [ { "at": 1500, "label": "Inspired" } ],
  "whispers": [],
  "cairn": null,
  "mark": "extraordinary",
  "sounds": [],
  "prompt": { "style": "creative" },
  "tomorrow": ["Choose Wander.", "Set one line: what you're stuck on.", "When a sentence arrives, tap Record and say it."],
  "features": ["mode-wander", "intention", "voice-record", "transcription-on-device", "dynamic-voice", "thought-threads", "recordings-search", "ai-prompt-style", "seal-reveal"],
  "crossings": [],
  "care": null
}
```

Field rules (these are exactly what `validateWalk` enforces):
- `slug`: `/^[a-z]+$/`.
- `chapter`: 1–12.
- `start`: ISO 8601 with an offset.
- `place`: `{ name, landmark, endLandmark?, lat, lon, timeZone }`.
  `endLandmark` is required when the route's last point is more than 500 m
  from its first. The app geocodes the end only then.
  - `landmark` is what the app's reverse geocoder would print
    (`"{place}, {town}"`). It is used in the prompt's Location line.
  - `timeZone` is an IANA zone accepted by `Intl.DateTimeFormat`.
- `locale`: one of `en-US | en-GB`. It decides the prompt's units and clock
  (en-US: mi/ft, min/mi, °F, 12-hour; en-GB: km/m, min/km, °C, 24-hour).
- `weather`: `{ condition, tempC, humidity?, windMps? }`. `condition` is one of
  `clear | partlyCloudy | overcast | lightRain | heavyRain | thunderstorm | snow | fog | wind | haze`.
- `celestial`: null, or the precomputed object described in
  `docs/walkers/prompt-assembly.md` (system, positions, planetaryHour,
  dominantElement, seasonalMarker).
- `seek`: null, or `{ arrivals: [seconds from start] }`. Required when `mode`
  is `seek`.
- `honor`: null, or `{ wayTitle, arrived, routeName, stageLabel }`. Required
  when `mode` is `honor`.
- `photos`: pinned photos as the prompt input expects them (see the reference
  doc), plus `narrativeArc` on the first entry's sibling key
  `walk.narrativeArc` when photos are present. Add `narrativeArc` to `KEYS`.
- `recentWalks`: at most 3, each `{ date, weatherCondition, preview }`.
- `threadsDossier`: null or a string beginning
  `**Thought threads (on-device linguistic analysis):**`.
- `directives`: null, meaning compute the portable ones, or an array of at most
  4 strings in the templates' wording.
- `recordings[]`: `{ at, seconds, text }`. `seconds` > 0, and wpm is derived as
  `words / (seconds / 60)`.
- `light`: one of `dawn | day | golden | dusk | night`.
- `mode`: one of `wander | honor | seek`. `intention` is required when `mode`
  is `seek`.
- `durations.walk`, `.talk` and `.meditate` are integers ≥ 0 (seconds).
  `activeDuration` = their sum.
- `route`: ≥ 8 points, each with numeric `lat` (−90..90), `lon` (−180..180)
  and `alt`.
- `recordings[].at`, `meditations[].at`, `waypoints[].at` and
  `whispers[].at`: seconds from start, < active duration.
- `meditations[]`: `{ at, seconds, rhythm: calm|equal|relaxing|box|coherent|deepCalm|none, guide: null|'Breeze'|'Drift'|'Dusk'|'Ember'|'River'|'Sage'|'Stone' }`.
- `whispers[]`:
  - `{ at, action: placed|heard, energy, clipId, lifetimeDays: 1|7|30 }`
  - `energy` is one of: presence, lightness, wonder, gratitude, compassion,
    courage, stillness, play
  - `clipId` starts with `energy + '-'`
  - `lifetimeDays` is required when `action` is `placed`
  - whispers unlock at 7 minutes, so `at ≥ 420` and at most 7 per walk
- `cairn`: null, or `{ at, action: started|added }`. Cairns unlock at
  12 minutes, so `at ≥ 720`. At most one per walk.
- `mark`: null or one of `transformative | peaceful | extraordinary`.
- `sounds[]`: `{ kind: whisper|bell|soundscape, id, label }`. `id` is a
  manifest id (for example `stillness-3`, `temple-bell`).
- `prompt`: `{ style: contemplative|reflective|creative|gratitude|philosophical|journaling }`
  or `{ custom: { title ≤ 40 chars, instruction ≤ 500 chars } }`.
- `features`: every id is in `FEATURES`.
- `crossings[]`: `{ with: slug, kind: whisper|cairn, note }`.
- `care`: null or `{ line, resource: { name, url, text } }`.
- Missing or unknown top-level keys are errors, so a typo can't pass silently.

- [ ] **Step 1: Choose the places**

Write `docs/walkers/places.md` as a table with these columns: walker, place,
lat/lon, IANA zone, why it fits, and the route's starting landmark (a park, a
river path or a corner, never a doorstep). The proposed shared town for Priya,
Daniel, Rosa and Ben is **Stillwater, Minnesota**: on the St. Croix River,
ordinary, with real seasons, summer crickets and winter solstice dark. Propose
one real place for each of the others:
- Sarah
- John
- Maya
- Amara
- Elijah
- Grace (a UK or US university city, with her mother in Lagos)
- Walter
- Tomás: a real Camino Francés stage id from open-pilgrimages

**Stop and ask the user to approve or veto the places** before Step 2. Sarah's
`walk.json` uses the approved place.

- [ ] **Step 2: Write `features.mjs`**

```js
// The coverage vocabulary: every app feature the book promises to show
// somewhere. js/walkers-coverage.test.js checks each id appears in at least
// one chapter. Labels are for humans reading test output.
export const FEATURES = [
  ['mode-wander', 'Wander mode'], ['mode-honor-shared', 'Honor: a shared walk'],
  ['mode-honor-again', 'Honor: walk this again'], ['mode-honor-pilgrimage', 'Honor: a pilgrimage stage'],
  ['mode-seek', 'Seek mode'], ['intention', 'Set Your Intention'], ['intention-voice', 'Speak the intention'],
  ['voice-record', 'Record a voice note'], ['transcription-on-device', 'On-device transcription'],
  ['auto-transcribe', 'Auto-transcribe'], ['dynamic-voice', 'Dynamic Voice'],
  ['recordings-search', 'Recordings library search'], ['thought-threads', 'Thought Threads'],
  ['meditate', 'Meditate'], ['breath-rhythm', 'Breath rhythm'], ['meditate-open', 'Open meditation (None)'],
  ['voice-guide', 'Voice guide pack'], ['bells', 'Bells'], ['soundscape', 'Soundscape'],
  ['whisper-place', 'Leave a whisper'], ['whisper-hear', 'Hear a whisper nearby'],
  ['cairn-start', 'Start a cairn'], ['cairn-add', 'Add a stone'], ['waypoint', 'Drop a waypoint'],
  ['seek-clearings', 'Seek clearings and sonar'], ['honor-reply', 'Record a reply in their steps'],
  ['honor-ghost', 'Walk beside their pace'], ['stage-card', 'Morning stage card'], ['offline-maps', 'Offline maps'],
  ['seal-reveal', 'Seal reveal'], ['goshuin-book', 'Goshuin seal book'], ['milestone', 'Milestones'],
  ['mark-walk', 'Mark this walk'], ['insights', 'Insights'], ['elevation', 'Elevation profile'],
  ['etegami', 'Etegami postcard'], ['share-journey', 'Share Journey web page'],
  ['share-interactive', 'Walk with me (Interactive)'], ['reliquary', 'Photo reliquary'],
  ['light-reading', 'Light reading'], ['ai-prompt-style', 'AI prompt (built-in style)'],
  ['ai-prompt-custom', 'AI prompt (custom style)'], ['collective-trail', 'Collective trail'],
  ['streak', 'Streak flame'], ['journal-scroll', 'Journal ink scroll'], ['export', 'Export My Data'],
  ['view-journey', 'View My Journey'], ['widget', 'Mantra widget'], ['live-activity', 'Live Activity'],
  ['constellation', 'Constellation appearance'], ['celestial', 'Celestial awareness'],
  ['seasonal-colour', 'Seasonal colour'], ['weather', 'Weather'], ['turning-kanji', 'Turning-day kanji'],
  ['walk-again', 'Walk this again'], ['privacy', 'No account, on-device']
].map(([id, label]) => ({ id, label }));
```

- [ ] **Step 3: Write the failing test**

Create `scripts/walkers/walk-schema.test.mjs`:

```js
// Run via: node scripts/walkers/walk-schema.test.mjs
import { readFileSync } from 'node:fs';
import { validateWalk, localTime, localDate, localClock, walkMinutesSpelled } from './walk-schema.mjs';

let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };
const eq = (a, e, l) => ok(a === e, `${l}  (${JSON.stringify(a)} vs ${JSON.stringify(e)})`);

const sarah = JSON.parse(readFileSync(new URL('../../walkers/_src/sarah/walk.json', import.meta.url), 'utf8'));
const clone = () => JSON.parse(JSON.stringify(sarah));

console.log('\n=== a well-formed walk passes ===\n');
eq(validateWalk(sarah).length, 0, 'sarah/walk.json is valid: ' + validateWalk(sarah).join('; '));

console.log('\n=== the app\'s rules are the schema\'s rules ===\n');
let w = clone(); w.whispers = [{ at: 300, action: 'placed', energy: 'stillness', clipId: 'stillness-3', lifetimeDays: 30 }];
ok(validateWalk(w).some((e) => /whispers\[0\].at.*7 min/.test(e)), 'a whisper before 7 minutes is refused');
w = clone(); w.cairn = { at: 600, action: 'started' };
ok(validateWalk(w).some((e) => /cairn.at.*12 min/.test(e)), 'a stone before 12 minutes is refused');
w = clone(); w.whispers = [{ at: 900, action: 'placed', energy: 'stillness', clipId: 'courage-1', lifetimeDays: 30 }];
ok(validateWalk(w).some((e) => /clipId.*stillness/.test(e)), 'a clip from another energy is refused');
w = clone(); w.mode = 'seek'; w.intention = null;
ok(validateWalk(w).some((e) => /intention.*seek/.test(e)), 'seek without an intention is refused');
w = clone(); w.features.push('pause-walk');
ok(validateWalk(w).some((e) => /features.*pause-walk/.test(e)), 'an unknown feature id is refused');
w = clone(); w.pauses = [];
ok(validateWalk(w).some((e) => /unknown key.*pauses/.test(e)), 'an unknown top-level key is refused');
w = clone(); w.meditations = [{ at: 600, seconds: 240, rhythm: 'box', guide: 'Narrator' }];
ok(validateWalk(w).some((e) => /guide/.test(e)), 'a voice guide that does not exist is refused');

console.log('\n=== time is the walk\'s own, not the build machine\'s ===\n');
eq(localTime('2027-08-12T07:10:00Z', 'America/Chicago'), '2:10', '07:10Z is 2:10 in Stillwater in August');
eq(localDate('2027-08-12T03:10:00Z', 'America/Chicago'), '2027-08-11', 'the local date, not the UTC date');
eq(localClock('2027-03-14T06:40:00-05:00', 'America/Chicago'), '6:40am', 'clock reads like a person');

console.log('\n=== reading time is a walk ===\n');
eq(walkMinutesSpelled(2800), 'A fourteen-minute walk', '2,800 words at 200/min');
eq(walkMinutesSpelled(150), 'A one-minute walk', 'never zero');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
```

- [ ] **Step 4: Run it and watch it fail**

Run: `node scripts/walkers/walk-schema.test.mjs`
Expected: FAIL. Either the module or `walkers/_src/sarah/walk.json` is missing.

- [ ] **Step 5: Write Sarah's walk.json and the schema**

Write `walkers/_src/sarah/walk.json` using the example shape above, with the
approved place. The route is 20–40 points along a believable 4.2 km dawn loop
from the approved starting landmark. Get points by tracing a real public path
in a map tool and rounding to 4 decimals. Prose fields stay as placeholders
until Plan 2.

Write `scripts/walkers/walk-schema.mjs`. It exports `validateWalk`, the time
helpers and `walkMinutesSpelled`, and imports `FEATURES` from
`./features.mjs`. Implementation notes:

```js
import { FEATURES } from './features.mjs';

const KEYS = ['slug','name','pronoun','chapter','sentence','seoTitle','description','firstLine','place','locale','start','light','mode',
  'intention','distance','ascent','steps','durations','weather','celestial','seek','honor','photos','narrativeArc',
  'recentWalks','threadsDossier','directives','route','recordings','meditations','waypoints',
  'whispers','cairn','mark','sounds','prompt','tomorrow','features','crossings','care'];
const ENERGIES = ['presence','lightness','wonder','gratitude','compassion','courage','stillness','play'];
const RHYTHMS = ['calm','equal','relaxing','box','coherent','deepCalm','none'];
const GUIDES = [null,'Breeze','Drift','Dusk','Ember','River','Sage','Stone'];
const STYLES = ['contemplative','reflective','creative','gratitude','philosophical','journaling'];
const FEATURE_IDS = new Set(FEATURES.map((f) => f.id));
const NUMBERS = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve',
  'thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen','twenty'];

export function validateWalk(w) {
  const e = []; const s = w && w.slug ? w.slug : '?';
  const err = (field, msg) => e.push(`${s}: ${field} ${msg}`);
  for (const k of Object.keys(w)) if (!KEYS.includes(k)) err('', `unknown key "${k}"`);
  for (const k of KEYS) if (!(k in w)) err(k, 'is missing');
  // … one check per field rule listed above, each calling err(field, message).
  // Messages must contain the field path (e.g. "whispers[0].at") and the rule
  // ("must be ≥ 420 s (whispers unlock at 7 min)"), as the tests match on both.
  return e;
}

function parts(iso, timeZone, opts) {
  return Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, ...opts }).formatToParts(new Date(iso))
    .map((p) => [p.type, p.value]));
}
export function localTime(iso, tz) { const p = parts(iso, tz, { hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }); return `${Number(p.hour)}:${p.minute}`; }
export function localDate(iso, tz) { const p = parts(iso, tz, { year: 'numeric', month: '2-digit', day: '2-digit' }); return `${p.year}-${p.month}-${p.day}`; }
export function localClock(iso, tz) { const p = parts(iso, tz, { hour: 'numeric', minute: '2-digit', hour12: true }); return `${p.hour}:${p.minute}${p.dayPeriod.toLowerCase()}`; }
export function walkMinutesSpelled(words) {
  const m = Math.max(1, Math.round(words / 200));
  return `A ${m <= 20 ? NUMBERS[m] : m}-minute walk`;
}
```

The `// …` line above stands for the field checks. Write one `if` per rule in
the *Field rules* list, in that order. The test file pins the message shapes.

- [ ] **Step 6: Run it under two time zones**

Run: `node scripts/walkers/walk-schema.test.mjs && TZ=Asia/Tokyo node scripts/walkers/walk-schema.test.mjs`
Expected: both all ✓.

- [ ] **Step 7: Commit**

```bash
git add scripts/walkers/walk-schema.mjs scripts/walkers/walk-schema.test.mjs scripts/walkers/features.mjs docs/walkers/places.md walkers/_src/sarah/walk.json
git commit -m "feat(walkers): walk data schema that enforces the app's own rules

Whispers unlock at 7 min, stones at 12, Seek needs an intention, clips
belong to their energy: a chapter that breaks a rule of the app can't
build. Times render in the walk's own zone.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Ink line from a route

**Files:**
- Create: `scripts/walkers/ink-line.mjs`, `scripts/walkers/ink-line.test.mjs`

**Interfaces:**
- Consumes: `walk.route` (Task 3).
- Produces: `inkPath(route, { width, height, pad = 8, tolerance = 1.2 }) -> string`.
  This is an SVG path `d` of cubic segments: the route is projected
  equirectangularly (x scaled by `cos(mean lat)`), fitted and centred in the
  box keeping its aspect ratio, simplified with Ramer–Douglas–Peucker at
  `tolerance` px, and smoothed with Catmull–Rom → Bézier. Numbers are rounded
  to 1 decimal, and the output is deterministic.

- [ ] **Step 1: Write the failing test**

```js
// Run via: node scripts/walkers/ink-line.test.mjs
import { inkPath } from './ink-line.mjs';
let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };

const square = [[0,0],[0,0.01],[0.01,0.01],[0.01,0],[0,0]].map(([a,b]) => ({ lat: 45 + a, lon: -92 + b, alt: 0 }));
const d = inkPath(square, { width: 200, height: 100 });
const nums = d.match(/-?\d+(\.\d+)?/g).map(Number);
const xs = nums.filter((_, i) => i % 2 === 0), ys = nums.filter((_, i) => i % 2 === 1);

ok(d.startsWith('M') && /C/.test(d), 'starts with M and is drawn in cubic curves');
ok(Math.min(...xs) >= 8 - 1e-9 && Math.max(...xs) <= 192 + 1e-9, 'stays inside the box horizontally, honouring pad');
ok(Math.min(...ys) >= 8 - 1e-9 && Math.max(...ys) <= 92 + 1e-9, 'stays inside the box vertically');
ok(!/\.\d\d/.test(d), 'numbers rounded to one decimal');
ok(inkPath(square, { width: 200, height: 100 }) === d, 'deterministic');
const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
ok(w < 100, 'a square at 45°N is drawn narrower than the box: aspect kept, cos(lat) applied');
ok(Math.abs(nums[1] - nums[nums.length - 1]) < 2 && Math.abs(nums[0] - nums[nums.length - 2]) < 2, 'a loop closes where it began');
const north = inkPath([{lat:45,lon:-92,alt:0},{lat:45.01,lon:-92,alt:0},{lat:45.02,lon:-92,alt:0},{lat:45.03,lon:-92,alt:0}], { width: 100, height: 100 });
const ny = north.match(/-?\d+(\.\d+)?/g).map(Number);
ok(ny[1] > ny[ny.length - 1], 'north is up: walking north draws upward');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node scripts/walkers/ink-line.test.mjs`
Expected: FAIL. The module is not found.

- [ ] **Step 3: Implement**

```js
// A walk's route as one line of ink, fitted to a box. Used for the chapter
// masthead and (Plan 4) each branch tip of the homepage fan.
const r1 = (n) => Math.round(n * 10) / 10;

function project(route) {
  const lat0 = route.reduce((s, p) => s + p.lat, 0) / route.length;
  const k = Math.cos((lat0 * Math.PI) / 180);
  return route.map((p) => [p.lon * k, -p.lat]);
}

function rdp(pts, eps) {
  if (pts.length < 3) return pts;
  const [ax, ay] = pts[0], [bx, by] = pts[pts.length - 1];
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
  let max = -1, idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / len;
    if (d > max) { max = d; idx = i; }
  }
  if (max <= eps) return [pts[0], pts[pts.length - 1]];
  return rdp(pts.slice(0, idx + 1), eps).slice(0, -1).concat(rdp(pts.slice(idx), eps));
}

export function inkPath(route, { width, height, pad = 8, tolerance = 1.2 }) {
  const p = project(route);
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const spanX = Math.max(...xs) - minX || 1e-9, spanY = Math.max(...ys) - minY || 1e-9;
  const s = Math.min((width - 2 * pad) / spanX, (height - 2 * pad) / spanY);
  const ox = pad + ((width - 2 * pad) - spanX * s) / 2, oy = pad + ((height - 2 * pad) - spanY * s) / 2;
  const fitted = rdp(p.map(([x, y]) => [ox + (x - minX) * s, oy + (y - minY) * s]), tolerance);
  if (fitted.length < 2) return `M${r1(fitted[0][0])} ${r1(fitted[0][1])}`;
  let d = `M${r1(fitted[0][0])} ${r1(fitted[0][1])}`;
  for (let i = 0; i < fitted.length - 1; i++) {
    const p0 = fitted[i - 1] || fitted[i], p1 = fitted[i], p2 = fitted[i + 1], p3 = fitted[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${r1(c1[0])} ${r1(c1[1])} ${r1(c2[0])} ${r1(c2[1])} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return d;
}
```

Control points can overshoot the box slightly. If the bounds test fails, clamp
control points into `[pad, width - pad] × [pad, height - pad]` before
rounding.

- [ ] **Step 4: Run the test**

Run: `node scripts/walkers/ink-line.test.mjs`
Expected: all ✓.

- [ ] **Step 5: Commit**

```bash
git add scripts/walkers/ink-line.mjs scripts/walkers/ink-line.test.mjs
git commit -m "feat(walkers): draw a walk's route as one line of ink

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: The prompt, assembled as the app assembles it

**Files:**
- Create:
  - `scripts/walkers/prompt.mjs`
  - `scripts/walkers/prompt.test.mjs`
  - `scripts/walkers/prompt-input.mjs`
  - `scripts/walkers/prompt-input.test.mjs`
- Reference: `docs/walkers/prompt-assembly.md`. Every literal string comes
  from there; copy, never retype.

**Interfaces:**
- Produces from `prompt.mjs`:
  - `assemblePrompt(input, style) -> string`, where `style` is one of
    `'contemplative'|'reflective'|'creative'|'gratitude'|'philosophical'|'journaling'`
    or `{ custom: { title, instruction } }`. The result is the exact text the
    app would copy, with no trailing newline.
  - `STYLE_META`: `{ [style]: { title, description } }`. The descriptions are:
    - Contemplative: "Sit with what emerged from movement"
    - Reflective: "Identify patterns and emotional undercurrents"
    - Creative: "Transform thoughts into poetry or metaphor"
    - Gratitude: "Find thanksgiving in observations"
    - Philosophical: "Explore deeper meaning and wisdom"
    - Journaling: "Structure raw thoughts into a journal entry"
  - `promptIngredients(input) -> string[]`: human labels for the sections
    present, in prompt order. Labels:
    - `Celestial positions`
    - `The way she walked` (practice)
    - `Her intention`
    - `Where she was`
    - `Her pace`
    - `Her pauses`
    - `Elevation`
    - `Waypoints she marked`
    - `Photos she pinned`
    - `What she said, transcribed`
    - `Her stillness`
    - `Her recent walks`
    - `Thought threads`
    - `What to attend to`

    The label always includes the weather and moon (`Weather and moon`) and
    goes first. Pronouns come from `input.pronoun` (`'she'|'he'|'they'`), so
    `her` becomes `his` or `their`.
  - `lunarPhase(date) -> { name, illumination }`, the app's formula.
- Produces from `prompt-input.mjs`:
  `promptInputFromWalk(walk, pronoun) -> input`. It maps `walk.json` (Task 3) to
  the input shape below. Add a `pronoun` field to `walk.json` and to `KEYS`
  (`she | he | they`) in Task 3's schema.

Input shape (from the reference doc's schema):
`{ locale, timeZone, startDate, durationSec, distanceM, weather?, celestial?, mode, seekStory?, honorStory?, intention?, placeNames: { start?, end? }, routeSpeeds, pauses, ascentM, descentM, waypoints, photos, narrativeArc?, recordings, meditations, recentWalks, threadsDossier?, directives?, detectedLanguageName?, pronoun }`.

- [ ] **Step 1: Write the failing prompt test**

The golden below was assembled by hand from the reference doc, for a walk in
Durham with locale `en-GB`. Using en-GB avoids the unverified en-US U+202F
time separator.

```js
// Run via: node scripts/walkers/prompt.test.mjs   (and again under TZ=Pacific/Auckland)
import { assemblePrompt, lunarPhase, promptIngredients } from './prompt.mjs';
let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };
const eq = (a, e, l) => {
  if (a === e) return ok(true, l);
  const i = [...a].findIndex((ch, k) => ch !== e[k]);
  ok(false, `${l}\n      first difference at ${i}:\n      got:      ${JSON.stringify(a.slice(Math.max(0, i - 40), i + 60))}\n      expected: ${JSON.stringify(e.slice(Math.max(0, i - 40), i + 60))}`);
};

const durham = {
  locale: 'en-GB', timeZone: 'Europe/London', pronoun: 'she',
  startDate: '2027-03-14T06:40:00Z', durationSec: 2460, distanceM: 4180,
  weather: { condition: 'fog', temperatureC: 3, humidity: 0.9, windSpeedMps: 1.2 },
  mode: 'wander', intention: 'Let the chapter speak.',
  placeNames: { start: 'Prebends Bridge, Durham' },
  routeSpeeds: [], pauses: [], ascentM: 31, descentM: 29,
  waypoints: [{ label: 'Inspired', timestamp: '2027-03-14T07:05:00Z', lat: 54.77412, lon: -1.57943 }],
  photos: [],
  recordings: [{ text: 'the chapter starts at the river, not the kitchen', timestamp: '2027-03-14T06:59:00Z',
                 startCoordinate: { lat: 54.7753, lon: -1.5849 }, wordsPerMinute: 112.4 }],
  meditations: [{ startDate: '2027-03-14T07:10:00Z', endDate: '2027-03-14T07:14:00Z', durationSec: 240 }],
  recentWalks: [], threadsDossier: null, directives: [], detectedLanguageName: 'English'
};

const GOLDEN = [
  "A walker spoke these words into the open air while moving through the world. They are raw material — fragments of observation, feeling, and thought gathered by a body in motion. This was a walk begun before the day claimed its shape, with stillness folded into it.",
  "\n\n---\n\n**Context:** Walk duration: 41 minutes | Distance: 4.2 km | Time: early morning on 14 Mar 2027 at 06:40 | Moon: Waxing Crescent (38% illumination) | Weather: Foggy, 3°C, humidity 90%, calm",
  "\n\n**About this practice:** This walk was a wander — no destination, no goal; the path chose itself.",
  "\n\n**The walker's intention:** \"Let the chapter speak.\"\nThis intention was set deliberately before the walk began. It represents what the walker chose to carry with them. Let it be the lens through which you interpret everything below.",
  "\n\n**Location:** Near Prebends Bridge, Durham",
  "\n\n**Elevation:** climbed 31 m, descended 29 m.",
  "\n\n**Waypoints marked during walk:**\n[07:05, GPS: 54.77412, -1.57943] Inspired",
  "\n\n**Walking Transcription:**\n\n[06:59] [GPS: 54.77530, -1.58490] [~112 wpm, measured] the chapter starts at the river, not the kitchen",
  "\n\n**Detected language:** English",
  "\n\n**Meditation Sessions:**\n\n[07:10 – 07:14] Meditated for 4 min 0 sec",
  "\n\n---\n\nTransform these walking fragments into something creative. You might compose a poem, write a short prose piece, create a series of haiku, or craft a brief narrative. Let the rhythm of the walk inform the rhythm of the writing. Preserve the essence but elevate the expression. Ground your response in the walker's stated intention: 'Let the chapter speak.'. Return to it. Help them see how their walk — its pace, its pauses, its moments — spoke to this purpose.",
  "\n\n**How to respond:**\n- Reply with the piece itself — no introduction, no explanation of your choices.\n- Let the walk's rhythm shape the form; brevity is welcome.\n- Respond in the language the walker speaks in the transcription.\n- If more than one voice appears in the transcription, honor it as a conversation — attend to what happened between the speakers, and never guess at names.\n- Draw only on what this walk actually holds — never invent details, events, or memories that are not in the context above."
].join('');

console.log('\n=== the whole prompt, as the app would copy it ===\n');
eq(assemblePrompt(durham, 'creative'), GOLDEN, 'Durham creative walk matches the hand-assembled golden');

console.log('\n=== moon is the app\'s moon ===\n');
const m = lunarPhase(new Date('2027-03-14T06:40:00Z'));
ok(m.name === 'Waxing Crescent' && Math.round(m.illumination * 100) === 38, 'waxing crescent, 38%');

console.log('\n=== silence changes every voice ===\n');
const silent = { ...durham, recordings: [], detectedLanguageName: null };
const s = assemblePrompt(silent, 'journaling');
ok(s.startsWith('The following is a walk taken without voice recordings.'), 'silent preamble');
ok(s.includes("written in second person ('You walked...')"), 'silent instruction');
ok(s.includes('- Keep the entry in second person, as a witness would write it.'), 'silent journaling rule');
ok(!s.includes('Respond in the language'), 'no language rule without speech');
ok(!s.includes('**Walking Transcription:**') && !s.includes('**Detected language:**'), 'no transcript sections');

console.log('\n=== a custom style is the standard preamble and the walker\'s own words ===\n');
const c = assemblePrompt(durham, { custom: { title: 'Letter home', instruction: '  Write this walk as a letter to my mother.\t' } });
ok(c.startsWith('These are voice recordings captured during a walk, transcribed as spoken.'), 'standard speech preamble');
ok(c.includes("\n\n---\n\nWrite this walk as a letter to my mother. Ground your response"), 'instruction trimmed of spaces and tabs, intention suffix kept');
ok(!c.includes('Letter home'), 'the title never enters the prompt');
ok(c.includes('**How to respond:**\n- Respond in the language'), 'no style rules, shared lines only');

console.log('\n=== the walk\'s character ===\n');
const night = { ...durham, startDate: '2027-08-12T07:10:00Z', timeZone: 'America/Chicago', durationSec: 3900, meditations: [] };
ok(assemblePrompt(night, 'contemplative').includes('This was a long walk into the night — the kind where thought thins out and something quieter takes over'), 'long, into the night (2:10am in Stillwater)');
const brief = { ...durham, startDate: '2027-03-14T13:00:00Z', durationSec: 600, meditations: [] };
ok(assemblePrompt(brief, 'gratitude').includes('This was a brief walk, taken anyway — brevity is not smallness.'), 'brief walk at midday');
const plain = { ...durham, startDate: '2027-03-14T13:00:00Z', durationSec: 1800, meditations: [] };
ok(!/This was/.test(assemblePrompt(plain, 'gratitude')), 'no note when nothing is notable');

console.log('\n=== practices ===\n');
const seek = { ...durham, mode: 'seek', seekStory: { arrivalTimes: ['2027-03-14T07:00:00Z', '2027-03-14T09:30:00Z'] } };
ok(assemblePrompt(seek, 'reflective').includes(' 2 clearings were found — the first in the early morning, the last in the morning.'), 'seek with two clearings');
const stage = { ...durham, mode: 'honor', honorStory: { wayTitle: null, arrived: true, routeName: 'Camino Francés', stageLabel: 'stage 12 of 33' } };
ok(assemblePrompt(stage, 'contemplative').includes(' The route: Camino Francés. The stage: stage 12 of 33. The end of the stage was reached.'), 'pilgrimage stage');

console.log('\n=== en-US formats ===\n');
const us = { ...durham, locale: 'en-US', timeZone: 'America/Chicago', startDate: '2027-03-14T11:40:00Z', distanceM: 4180, weather: { condition: 'clear', temperatureC: 3 } };
const u = assemblePrompt(us, 'creative');
ok(u.includes('Distance: 2.6 mi'), 'miles for en-US');
ok(u.includes('on Mar 14, 2027 at 6:40 AM'), 'US medium date, " at ", narrow no-break space before AM');
ok(u.includes('Weather: Clear, 37°F'), 'Fahrenheit for en-US');
ok(u.includes('**Elevation:** climbed 102 ft, descended 95 ft.'), 'feet for en-US');

console.log('\n=== what went in, for the page ===\n');
const ing = promptIngredients(durham);
ok(ing[0] === 'Weather and moon' && ing.includes('What she said, transcribed') && ing.includes('Her intention'), 'ingredients name what is present: ' + ing.join(' · '));
ok(!ing.includes('Her pace'), 'and not what is absent');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node scripts/walkers/prompt.test.mjs`
Expected: FAIL. The module is not found.

- [ ] **Step 3: Implement `prompt.mjs`**

Structure it as small functions, one per section in the reference doc, each
returning `''` when its condition fails. `assemblePrompt` concatenates them in
the skeleton's order. Implementation requirements:

- **Local time parts.** Read them with
  `Intl.DateTimeFormat(locale, { timeZone, …, hourCycle })` and
  `formatToParts`, never `Date#getHours`, which is the build machine's zone.
- **Short time.**
  - en-GB: `HH:mm`.
  - en-US: `h:mm` + `' '` + `AM|PM`, assembled from parts.
- **Medium date and time.**
  - en-GB: `d MMM yyyy at HH:mm`.
  - en-US: `MMM d, yyyy at h:mm AM`.
  - Build both from parts. Node's `dateStyle` output differs from Apple's.
- **Distance:**
  ```js
  function naturalDistance(m, locale) {
    const trim = (n) => String(Math.round(n * 10) / 10);
    if (locale === 'en-US') { const mi = m / 1609.344; return mi < 0.1 ? `${Math.round(m * 3.28084)} ft` : `${trim(mi)} mi`; }
    return m < 1000 ? `${Math.round(m)} m` : `${trim(m / 1000)} km`;
  }
  ```
- **Rounding.** Truncation is `Math.trunc`. Swift `.rounded()` (half away
  from zero) is `Math.sign(x) * Math.round(Math.abs(x))`. `%.0f` and `%.1f`
  use the same half-away rule.
- **Coordinates:** `lat.toFixed(5) + ', ' + lon.toFixed(5)`.
- **Moon:** the reference doc's formula, octant by `Math.floor(age / (synodic / 8))`.
- **Portable directives,** used only when `input.directives` is null or
  undefined: stillness, then paceShift, then the speaking-rate shift, capped at
  4. The templates come from the reference doc.
- **Style strings:** a `VOICES` table keyed by style, `{ preamble: [speech,
  silent], instruction: [speech, silent], rules: [speechRules, silentRules] }`,
  copied from the reference doc.

- [ ] **Step 4: Run under two time zones**

Run: `node scripts/walkers/prompt.test.mjs && TZ=Pacific/Auckland node scripts/walkers/prompt.test.mjs`
Expected: all ✓ both times. On a golden failure, the test prints the first
differing character with context. Fix the section that owns it.

- [ ] **Step 5: Confirm against a real prompt from the app (user)**

Ask the user to:
1. Open any recent walk in Pilgrim (iOS).
2. Tap Generate AI Prompts → Creative → Copy, and paste the text into
   `scripts/walkers/fixtures/real-creative.txt`.
3. Export that walk with Settings → Data → Export My Data, placing the
   `.pilgrim` file beside it.

Then write `scripts/walkers/fixtures/real-input.json` by mapping that walk's
exported fields to the input shape. Pass `directives` and
`detectedLanguageName` exactly as they appear in the copied prompt. Add a test
case asserting `assemblePrompt(realInput, 'creative') === realText`.

Any difference is a fact about the app the reference doc got wrong: the
` at ` joiner, U+202F, or distance formatting. Fix the port and correct
`docs/walkers/prompt-assembly.md` in the same commit. If the user can't do
this now, record the gap in the reference doc's header ("unverified: en-US
time separator and the date joiner") and continue.

- [ ] **Step 6: Write the failing adapter test**

```js
// Run via: node scripts/walkers/prompt-input.test.mjs
import { readFileSync } from 'node:fs';
import { promptInputFromWalk } from './prompt-input.mjs';
import { assemblePrompt } from './prompt.mjs';
let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };

const walk = JSON.parse(readFileSync(new URL('../../walkers/_src/sarah/walk.json', import.meta.url), 'utf8'));
const input = promptInputFromWalk(walk);
const active = walk.durations.walk + walk.durations.talk + walk.durations.meditate;

ok(input.durationSec === active, 'duration is the active total');
ok(input.placeNames.start === walk.place.landmark, 'start place is the landmark the geocoder would print');
ok(input.recordings.length === walk.recordings.length, 'every recording is carried');
ok(new Date(input.recordings[0].timestamp).getTime() === new Date(walk.start).getTime() + walk.recordings[0].at * 1000, 'recording time = start + at');
const words = walk.recordings[0].text.match(/\S+/g).length;
ok(Math.abs(input.recordings[0].wordsPerMinute - words / (walk.recordings[0].seconds / 60)) < 1e-9, 'wpm from words and seconds');
ok(input.routeSpeeds.length === walk.route.length - 1 && input.routeSpeeds.every((v) => v >= 0), 'a speed between each pair of route points');
ok(input.detectedLanguageName === (walk.recordings.length ? 'English' : null), 'English when she spoke');
ok(input.pronoun === walk.pronoun, 'pronoun carried for ingredient labels');
ok(typeof assemblePrompt(input, walk.prompt.style || { custom: walk.prompt.custom }) === 'string', 'the assembled prompt builds from real walk data');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
```

- [ ] **Step 7: Implement `prompt-input.mjs`**

The mapping rules:
- `startDate` is `walk.start`.
- `timeZone` is `place.timeZone` and `locale` is `walk.locale`.
- `durationSec` is the sum of the durations, and `distanceM` is
  `walk.distance`.
- `weather` is `{ condition, temperatureC: tempC, humidity, windSpeedMps: windMps }`.
- `placeNames` is
  `{ start: place.landmark, end: haversine(route[0], route.at(-1)) > 500 ? place.endLandmark : undefined }`.
- Route points are spread evenly in time over the active duration.
  - `routeSpeeds[i]` is `haversine(p[i], p[i+1]) / (active / (n - 1))`.
  - A timestamp at `at` seconds maps to route index
    `Math.round(at / active * (n - 1))` for coordinates.
- `recordings` are `{ text, timestamp: start + at, startCoordinate: route point at at, endCoordinate: route point at at + seconds, wordsPerMinute: words / (seconds / 60) }`.
- `meditations` are `{ startDate: start + at, endDate: start + at + seconds, durationSec: seconds }`.
- `waypoints` are `{ label, timestamp: start + at, lat, lon }` at the mapped
  route point.
- `ascentM` is `walk.ascent`. `descentM` is the sum of the drops between
  consecutive route `alt`s.
- `pauses` is `[]`. The app has no pause control, and chapters never contain
  pauses.
- `seekStory` is `{ arrivalTimes: walk.seek.arrivals.map(at => start + at) }`.
- `honorStory` is `walk.honor`.
- `celestial`, `photos`, `narrativeArc`, `recentWalks` (mapped to
  `{ date, placeName: null, weatherCondition, transcriptionPreview: preview, celestialSummary: null }`),
  `threadsDossier`, `directives` and `intention` are passed through.
- `detectedLanguageName` is `'English'` when there are recordings, otherwise
  `null`.
- `pronoun` is `walk.pronoun`.

Haversine uses R = 6371008.8 m.

- [ ] **Step 8: Run both tests**

Run: `node scripts/walkers/prompt.test.mjs && node scripts/walkers/prompt-input.test.mjs`
Expected: all ✓.

- [ ] **Step 9: Commit**

```bash
git add scripts/walkers/prompt.mjs scripts/walkers/prompt.test.mjs scripts/walkers/prompt-input.mjs scripts/walkers/prompt-input.test.mjs scripts/walkers/walk-schema.mjs walkers/_src/sarah/walk.json docs/walkers/prompt-assembly.md
git commit -m "feat(walkers): assemble each walker's prompt exactly as the app does

Ported from pilgrim-ios PromptAssembler at b76e640, string for string,
with the walk's own time zone and locale pinned. Each chapter shows the
prompt its walk would really produce.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Chapter source format and its renderer

**Files:**
- Create:
  - `scripts/walkers/chapter.mjs`
  - `scripts/walkers/chapter.test.mjs`
  - `walkers/_src/sarah/chapter.html`
  - `walkers/_src/sarah/reply.md`

**Interfaces:**
- Consumes: `walk` (Task 3), and `localClock` from `walk-schema.mjs`.
- Produces: `renderChapterBody(sourceHtml, walk) -> { html, words, notes }`.
  - `html` is the body markup with clock headings and margin notes resolved.
  - `words` is the prose word count, excluding notes. It feeds
    `walkMinutesSpelled`.
  - `notes` is an array of `{ path, android }` for the claims test.

Source conventions. The writer authors these, and nothing else is allowed:
- `<portrait> … </portrait>` wraps the opening portrait paragraphs.
- `<moment at="0:07"> … </moment>` is a section of the walk. `at` is
  `Before`, `Home`, or `M:SS` (or `H:MM:SS`) from the walk's start. It renders
  as `<section class="w-moment"><h2 class="w-clock">0:07</h2>…</section>`.
- `<note path="Options → Traces → Leave a Whisper" android="…optional…">One
  sentence.</note>`, placed right after a `<p>`. It renders as
  `<aside class="w-note" aria-label="In the app"><p class="w-note-path">…</p><p>…</p><p class="w-note-android">On Android: …</p></aside>`.
- `<cross to="daniel">The whisper she left was found in Chapter N.</cross>`
  renders as an `<aside class="w-note w-note--cross">` holding a link to
  `/walkers/daniel`.
- `<sound id="stillness-3" kind="whisper">Play the whisper Daniel
  heard</sound>` renders as
  `<button type="button" class="w-sound" data-src="https://cdn.pilgrimapp.org/audio/whisper/whisper-stillness-3.aac" data-walker="daniel" hidden>Play the whisper Daniel heard</button>`.
  Bells use `https://cdn.pilgrimapp.org/audio/bell/<id>.aac` and soundscapes use
  `https://cdn.pilgrimapp.org/audio/soundscape/<id>.aac`. Before writing the
  first soundscape `<sound>`, confirm that soundscape URL against
  `https://cdn.pilgrimapp.org/audio/manifest.json` (its `r2Key`).
- Plain `<p>`, `<em>` and `<q>` are allowed inside these. Any other tag is a
  build error naming the line.

- [ ] **Step 1: Write the failing test**

```js
// Run via: node scripts/walkers/chapter.test.mjs
import { renderChapterBody } from './chapter.mjs';
let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };
const walk = { slug: 'daniel', start: '2027-08-12T07:10:00Z', place: { timeZone: 'America/Chicago' } };

const src = `<portrait><p>He counts the streetlights.</p></portrait>
<moment at="Before"><p>Two in the morning.</p></moment>
<moment at="0:19"><p>A voice, from nowhere.</p>
<note path="Settings → Practice → Auto-play nearby whispers" android="Settings → Practice">Whispers within 42 m play on their own.</note>
<sound id="stillness-3" kind="whisper">Play the whisper Daniel heard</sound>
<cross to="priya">Left at dawn, in Chapter Ten.</cross></moment>`;
const out = renderChapterBody(src, walk);

ok(/<h2 class="w-clock">0:19<\/h2>/.test(out.html), 'a moment is headed by its clock');
ok(/<h2 class="w-clock">Before<\/h2>/.test(out.html), 'Before stays a word');
ok(/<aside class="w-note" aria-label="In the app"><p class="w-note-path">Settings → Practice → Auto-play nearby whispers<\/p>/.test(out.html), 'a note becomes an aside that leads with its app path');
ok(/On Android: Settings → Practice/.test(out.html), 'the Android variant is printed');
ok(/data-src="https:\/\/cdn\.pilgrimapp\.org\/audio\/whisper\/whisper-stillness-3\.aac"/.test(out.html), 'a whisper sound points at the real clip');
ok(/<button[^>]*hidden>Play the whisper Daniel heard<\/button>/.test(out.html), 'sound buttons start hidden (no-JS readers never see a dead button)');
ok(/href="\/walkers\/priya"/.test(out.html), 'a crossing links to the other chapter');
ok(out.words === 12, 'words count prose only, not notes (' + out.words + ')');
ok(out.notes.length === 1 && out.notes[0].android === 'Settings → Practice', 'notes are returned for the claims test');
let threw = ''; try { renderChapterBody('<moment at="0:01"><div>x</div></moment>', walk); } catch (e) { threw = e.message; }
ok(/unknown tag <div>/.test(threw), 'an unknown tag fails the build with its name');
threw = ''; try { renderChapterBody('<moment at="later"><p>x</p></moment>', walk); } catch (e) { threw = e.message; }
ok(/at="later"/.test(threw), 'a malformed clock fails the build');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node scripts/walkers/chapter.test.mjs`
Expected: FAIL. The module is not found.

- [ ] **Step 3: Implement `chapter.mjs`**

Use a small tag tokenizer (a regex over `<\/?([a-z]+)([^>]*)>`), not an HTML
library.
- Check every tag name against the allow-list
  `portrait|moment|note|cross|sound|p|em|q`. Throw
  `unknown tag <x> near: "…40 chars…"` otherwise.
- Parse attributes with `/(\w+)="([^"]*)"/g`.
- Escape attribute values written back out with `htmlAttr`.
- Validate `at` against `/^(Before|Home|\d{1,2}:\d{2}(:\d{2})?)$/`.
- Strip tags to count words, using `/\S+/g` on the text of `portrait` and
  `moment`, excluding the text inside `note`, `cross` and `sound`.

- [ ] **Step 4: Write Sarah's placeholder sources**

`walkers/_src/sarah/chapter.html` is a placeholder in the real structure:
- one `<portrait>` with two short paragraphs
- `<moment>`s at `Before`, `0:00`, `0:19`, `0:41` and `Home`
- notes for each feature in her `features` list, with real app paths taken
  from the spec's facts (for example `Path → Wander`,
  `Record (the microphone)`, `Settings → Voice → Dynamic Voice`,
  `Settings → Voice → Recordings`, `Walk summary → Generate AI Prompts`)

Each paragraph begins `[placeholder]`, so it can't be mistaken for final copy.
`walkers/_src/sarah/reply.md` is one paragraph beginning `[placeholder]`.

- [ ] **Step 5: Run the test**

Run: `node scripts/walkers/chapter.test.mjs`
Expected: all ✓.

- [ ] **Step 6: Commit**

```bash
git add scripts/walkers/chapter.mjs scripts/walkers/chapter.test.mjs walkers/_src/sarah/chapter.html walkers/_src/sarah/reply.md
git commit -m "feat(walkers): chapter source format with clock moments and margin notes

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: The chapter page template

**Files:**
- Create:
  - `scripts/walkers/template.mjs`
  - `scripts/walkers/template.test.mjs`
  - `css/walkers.css`

**Interfaces:**
- Consumes:
  - `walk` (Task 3)
  - `renderChapterBody` (Task 6)
  - `inkPath` (Task 4)
  - `SealCore` via `createRequire('../../js/seal-core.js')` (Task 2)
  - `assemblePrompt`, `STYLE_META` and `promptIngredients` from `prompt.mjs`, and
    `promptInputFromWalk` from `prompt-input.mjs` (Task 5)
  - `htmlText`, `htmlAttr` and `jsonStr` from `../sunpath/escape.mjs`
  - `getMoonPhase` and `getMoonPhaseName` from `js/moon.js` via
    `createRequire`
- Produces:
  `renderChapterPage({ walk, sourceHtml, replyText, prev, next }) -> string`,
  a full HTML document. `prev` and `next` are `{ slug, sentence, chapter }` or
  null. Page anatomy, in order:
  1. The `<head>`:
     - the `.html`-stripping script from `guide.html` lines 4–13
     - charset and viewport
     - `<title>${seoTitle} · Pilgrim</title>`
     - `meta description`
     - canonical `https://pilgrimapp.org/walkers/${slug}`
     - Open Graph: `og:type` `article`, `og:title` = `sentence`,
       `og:description`, `og:url`, `og:site_name` `Pilgrim`,
       `og:image` `https://pilgrimapp.org/assets/og/walkers/${slug}.png`
       (1200×630), and `og:image:alt`
     - Twitter `summary_large_image` with the same title, description and
       image
     - favicon, apple-touch-icon and fonts, copied from `guide.html`
     - JSON-LD `@graph`: the `Organization` node copied from `guide.html`, an
       `Article` (described below) and a `BreadcrumbList` (Pilgrim →
       Twelve Walkers → sentence)
     - the analytics script tag copied from `guide.html` line 91
     - `<link rel="stylesheet" href="/css/styles.css">` and
       `<link rel="stylesheet" href="/css/walkers.css">`
  2. `<body class="walker walker--${light}">` with the moon toggle and back
     link, copied from `guide.html` lines 374–375 and pointing to `/walkers`
     with text `← Twelve Walkers`.
  3. `<header class="w-masthead">`:
     - `<p class="w-chapter">Chapter ${spelled}</p>`
     - `<h1>${sentence}</h1>`
     - `<svg class="w-ink" viewBox="0 0 600 160" aria-hidden="true"><path class="w-ink-path" d="${inkPath(route,{width:600,height:160})}"/></svg>`
     - `<p class="w-walk-time">${walkMinutesSpelled(words)}.</p>`
     - `<p class="w-walk-day" data-walk-date="${localDate(start, tz)}" hidden></p>`
       (`js/walkers.js` fills in "Today, Sarah walks." on the day)
  4. `<main class="w-body">${body.html}</main>`.
  5. `<section class="w-ritual" aria-labelledby="w-ritual-h">`:
     - `<h2 id="w-ritual-h">After the walk</h2>`
     - the style line: real name and description from `STYLE_META`, or, for a
       custom style, `Her own: ${custom.title}` (with `His` or `Their` from
       `pronoun`)
     - `<ul class="w-ingredients">` listing `promptIngredients(input)`, where
       `input = promptInputFromWalk(walk)`
     - `<details class="w-prompt-full"><summary>The whole prompt, as the app wrote it</summary><pre>${htmlText(prompt)}</pre></details>`
     - `<figure class="w-reply"><blockquote>${replyText}</blockquote><figcaption>What Claude returned</figcaption></figure>`
  6. `<section class="w-left">`:
     - `<h2>What the walk left</h2>`
     - the seal SVG. `idPrefix` is `'seal-' + slug`; `moon` is
       `{ phase: getMoonPhase(new Date(start)), shadow: '#EDE6D8' }`; `top`
       and `bottom` come from `SealCore.labels(start, tz)`
     - `<p class="w-seal-moon">${moon name} · ${place.name}</p>`
  7. `<section class="w-tomorrow">`:
     - `<h2>Walk it tomorrow</h2>`
     - `<ol>` from `tomorrow`
     - App Store and Google Play links in `guide.html`'s single-CTA pattern,
       plus plain links to both stores so no-JS readers get both. Every store
       `<a>` carries `data-umami-event="click-app-store"|"click-google-play"`
       and `data-umami-event-placement="walker-${slug}"`.
  8. `<nav class="w-turn">`:
     - when `next` is set, a link
       `<a href="/walkers/${next.slug}" data-umami-event="walker-next" data-umami-event-walker="${slug}">Chapter ${spelled(next.chapter)}: ${next.sentence} →</a>`
     - `<a href="/walkers">All twelve walkers</a>`
     - `<p class="w-composite">${name} is a composite, written from the ways people walk with Pilgrim.</p>`
     - `care.line` and its resource, when `care` is set
     - `<span class="w-end" data-walker="${slug}"></span>`, the sentinel for
       `walker-chapter-end`
  9. The footer, copied from `guide.html` lines 516–522. Then the scripts:
     `/js/moon.js`, `/js/main.js` (the moon toggle depends on it),
     `/js/store-link.js` and `/js/walkers.js`, all `defer` except where the
     source page loads them plainly.

  The `Article` JSON-LD:
  ```json
  { "@type": "Article",
    "@id": "https://pilgrimapp.org/walkers/<slug>#article",
    "headline": "<sentence>", "description": "<description>",
    "url": "https://pilgrimapp.org/walkers/<slug>", "mainEntityOfPage": "https://pilgrimapp.org/walkers/<slug>",
    "image": "https://pilgrimapp.org/assets/og/walkers/<slug>.png",
    "datePublished": "<publish date passed to build>", "author": {"@id": "https://pilgrimapp.org#org"},
    "publisher": {"@id": "https://pilgrimapp.org#org"}, "genre": "Composite fiction",
    "isPartOf": { "@type": "CreativeWorkSeries", "@id": "https://pilgrimapp.org/walkers#series", "name": "Twelve Walkers" },
    "about": { "@type": "MobileApplication", "name": "Pilgrim", "url": "https://pilgrimapp.org" } }
  ```
  Every string passes through `jsonStr`.

- [ ] **Step 1: Write the failing test**

```js
// Run via: node scripts/walkers/template.test.mjs
import { readFileSync } from 'node:fs';
import { renderChapterPage } from './template.mjs';
let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };

const walk = JSON.parse(readFileSync(new URL('../../walkers/_src/sarah/walk.json', import.meta.url), 'utf8'));
const sourceHtml = readFileSync(new URL('../../walkers/_src/sarah/chapter.html', import.meta.url), 'utf8');
const page = renderChapterPage({ walk, sourceHtml, replyText: '[placeholder] reply.', prev: null, next: { slug: 'john', sentence: 'John lost his wife.', chapter: 4 } });

console.log('\n=== SEO ===\n');
ok(page.includes('<link rel="canonical" href="https://pilgrimapp.org/walkers/sarah">'), 'canonical, no .html');
ok(/<title>Walking through writer's block: Sarah's morning walk · Pilgrim<\/title>/.test(page), 'title carries the search intent');
ok(/<h1>Sarah has something to write\.<\/h1>/.test(page), 'the H1 is the sentence');
ok(/property="og:image" content="https:\/\/pilgrimapp.org\/assets\/og\/walkers\/sarah.png"/.test(page), 'a card of its own');
const ld = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
const art = ld['@graph'].find((n) => n['@type'] === 'Article');
ok(art && art.isPartOf && art.isPartOf.name === 'Twelve Walkers', 'Article is part of the series');

console.log('\n=== what a reader needs ===\n');
ok(/data-umami-event-placement="walker-sarah"/.test(page), 'store links name the chapter');
ok(!/data-umami-event="click-app-store"(?![^>]*placement)/.test(page), 'no store link without a placement');
ok(/Sarah is a composite, written from the ways people walk with Pilgrim\./.test(page), 'the composite line is there');
ok(/<svg class="seal-svg"[^>]*>[\s\S]*id="seal-sarah-rough"/.test(page), 'her own seal, with ids of its own');
ok(/<details class="w-prompt-full">[\s\S]*<pre>[\s\S]+<\/pre>/.test(page), 'the whole prompt is there to open');
ok(/What Claude returned/.test(page), 'the reply is labelled for what it is');
ok(/href="\/walkers\/john"[^>]*data-umami-event="walker-next"/.test(page), 'the page turns to the next chapter');
ok(/class="w-ink-path" d="M/.test(page), 'the ink line is drawn in the markup (visible with JS off)');

console.log('\n=== hostile strings stay inert ===\n');
const bad = JSON.parse(JSON.stringify(walk));
bad.sentence = 'Sarah\'s "draft" & <notes>.'; bad.description = 'a </script><script>alert(1)</script> b';
const p2 = renderChapterPage({ walk: bad, sourceHtml, replyText: 'x & <y>', prev: null, next: null });
ok(p2.includes('<h1>Sarah&#39;s &quot;draft&quot; &amp; &lt;notes&gt;.</h1>') || p2.includes('<h1>Sarah\'s "draft" &amp; &lt;notes&gt;.</h1>'), 'sentence escaped in the H1');
ok(!/<\/script><script>alert/.test(p2), 'no script break-out from the description');
ok((() => { try { JSON.parse(p2.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]); return true; } catch { return false; } })(), 'JSON-LD still parses');
ok(/x &amp; &lt;y&gt;/.test(p2), 'the reply is escaped');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node scripts/walkers/template.test.mjs`
Expected: FAIL. The module is not found.

- [ ] **Step 3: Implement `template.mjs`**

Build the page from template literals in the anatomy order above. Every
interpolation of walk data goes through `htmlText` (text) or `htmlAttr`
(attributes). JSON-LD is built as a JS object and serialised with
`JSON.stringify(obj, null, 2).replace(/</g, '\\u003c')`. Spell chapter numbers
with the `NUMBERS` list: export it from `walk-schema.mjs` and capitalise
(`'Three'`). The `replyText` is plain text from `reply.md`. Split it on blank
lines into `<p>`s, escaping each.

- [ ] **Step 4: Write `css/walkers.css`**

This is page-scoped. Every rule hangs off `body.walker`.
- **Measure.** `.w-body` and the masthead are at most 38rem wide, with an
  `.w-note` column beside the body from `min-width: 62rem`. Use a grid with
  `grid-template-columns: minmax(0, 38rem) 15rem; column-gap: 3rem`. Notes sit
  in `grid-column: 2` and moments' paragraphs in `grid-column: 1`. Below
  62rem, notes flow inline: one column, a left border of 2px in `--w-accent`
  and `padding-left: 1rem`.
- **Gutter.** Body side padding of at least `1rem` (16px) at all widths. No
  element is wider than the viewport, and `pre` gets `overflow-x: auto` and
  `white-space: pre-wrap`.
- **Palettes.** Each of `body.walker--dawn`, `--day`, `--golden`, `--dusk` and
  `--night` sets `--w-bg`, `--w-ink`, `--w-muted` and `--w-accent`. Light
  values:

  | Palette | bg | ink | muted | accent |
  |---|---|---|---|---|
  | dawn | `#F2E4D3` | `#2C241E` | `#4F4943` | `#A9604F` |
  | day | `#F5F0E8` | `#2C241E` | `#4F4943` | `#7A8B6F` |
  | golden | `#EEDAB8` | `#2C241E` | `#4F4943` | `#8A5A2B` |
  | dusk | `#3B2F40` | `#F0EBE1` | `#C9C1B6` | `#E8A87C` |
  | night | `#121521` | `#F0EBE1` | `#C9C1B6` | `#E8A87C` |

  The base colours come from `css/walk-story.css` lines 13–26. Dark-theme
  overrides live under the same `[data-theme="dark"]` hook `css/styles.css`
  uses. Read the hook from `styles.css` before writing.
- **Ink line.** `.w-ink-path { fill: none; stroke: var(--w-ink); stroke-width: 1.6; stroke-linecap: round; }`.
  Under `.w-ink--animate` (added by JS) it uses
  `stroke-dasharray: 1; stroke-dashoffset: var(--w-ink-progress, 0)` with
  `pathLength="1"`, which the template sets on the path. With JS off the line
  is simply drawn.
- **Type.** Headings in Cormorant Garamond. `.w-clock` in Lato small caps, at
  `0.75rem` with `letter-spacing: .18em`. Body text at 1.0625rem with a
  line-height of 1.7.
- `@media (prefers-reduced-motion: reduce)` sets
  `.w-ink--animate .w-ink-path { stroke-dashoffset: 0 !important; }`.

- [ ] **Step 5: Guard the palettes' contrast**

Create `js/walkers-contrast.test.js`. It reads `css/walkers.css`, extracts each
`body.walker--<light>` block's `--w-bg`, `--w-ink`, `--w-muted` and
`--w-accent` (light theme, plus the dark-theme overrides block), and computes
the WCAG 2 contrast ratio. Required ratios:
- ink on bg ≥ 7
- muted on bg ≥ 4.5
- accent on bg ≥ 3 (accent is used only for rules and non-text marks)

```js
'use strict';
// Run via: node js/walkers-contrast.test.js
const fs = require('fs');
const css = fs.readFileSync(require('path').join(__dirname, '../css/walkers.css'), 'utf8');
let passed = 0, failed = 0; const failures = [];
function ok(c, l) { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } }
function lum(hex) {
  const c = hex.replace('#', '').match(/../g).map((h) => parseInt(h, 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a, b) { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }
const blocks = [...css.matchAll(/([^{}]*body\.walker--(dawn|day|golden|dusk|night)[^{}]*)\{([^}]*)\}/g)];
ok(blocks.length >= 5, 'five palettes found (' + blocks.length + ' blocks)');
blocks.forEach(([, sel, name, body]) => {
  const v = (k) => (body.match(new RegExp('--w-' + k + ':\\s*(#[0-9A-Fa-f]{6})')) || [])[1];
  const bg = v('bg'), ink = v('ink'), muted = v('muted'), accent = v('accent');
  if (!bg) return;
  const where = sel.includes('dark') ? name + ' (dark)' : name;
  ok(ratio(ink, bg) >= 7, where + ': ink on bg ' + ratio(ink, bg).toFixed(2) + ' ≥ 7');
  ok(ratio(muted, bg) >= 4.5, where + ': muted on bg ' + ratio(muted, bg).toFixed(2) + ' ≥ 4.5');
  ok(ratio(accent, bg) >= 3, where + ': accent on bg ' + ratio(accent, bg).toFixed(2) + ' ≥ 3');
});
console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
```

Run: `node js/walkers-contrast.test.js`
Expected: all ✓. If a palette fails, darken (light) or lighten (dark) that
token until it passes, and keep the hue.

- [ ] **Step 6: Run the test**

Run: `node scripts/walkers/template.test.mjs`
Expected: all ✓.

- [ ] **Step 7: Commit**

```bash
git add scripts/walkers/template.mjs scripts/walkers/template.test.mjs scripts/walkers/walk-schema.mjs css/walkers.css js/walkers-contrast.test.js
git commit -m "feat(walkers): chapter page template with seal, prompt, SEO and tracked links

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Chapter page behaviour (`js/walkers.js`)

**Files:**
- Create: `js/walkers.js`, `js/walkers.test.js`

**Interfaces:**
- Consumes: the template's markup: `.w-ink`, `.w-ink-path`, `.w-sound[data-src]`,
  `.w-end[data-walker]`, `.w-walk-day[data-walk-date]`, and `walk.name` via
  `document.body.dataset.walkerName`. The template sets
  `data-walker-name="${name}"` on `<body>`; add that to Task 7's body tag.
- Produces, as a UMD `WalkersPage` core exported for tests:
  - `readSet(storage) -> string[]`
  - `addRead(storage, slug) -> string[]`. Key `pilgrim.walkers.read`, value a
    JSON array. Both swallow storage errors and return `[]` or the
    unchanged list.
  - `isWalkDay(walkDate 'YYYY-MM-DD', now Date) -> boolean`, comparing the
    reader's local date.
  - `playSound(button, AudioCtor) -> Promise<'playing'|'stopped'|'failed'>`.
    The first press plays and labels the button `Stop`. A second press stops
    and restores the label. A rejected `play()` or an `error` event sets the
    text to `Couldn't play this clip` and `data-state="failed"`. It never
    throws.
- Browser wiring: unhide `.w-sound` buttons. Add `.w-ink--animate` and drive
  `--w-ink-progress` (1 → 0) from scroll progress over the masthead's first
  viewport, unless reduced motion is on. Fire `umami.track('walker-chapter-end', { walker })`
  and `addRead` once when `.w-end` intersects. Fire
  `umami.track('walker-whisper-play', { walker })` on the first play of each
  button. Fill `.w-walk-day` with `Today, ${name} walks.` and unhide it when
  `isWalkDay`. Guard every `umami` call with
  `typeof umami !== 'undefined'`.

- [ ] **Step 1: Write the failing test**

```js
/* =============================================
   Walkers page — reading state, the walk's own day, and sounds that fail
   politely

   Run via:  node js/walkers.test.js
   ============================================= */
'use strict';
const W = require('./walkers.js');
let passed = 0, failed = 0; const failures = [];
function ok(c, l) { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } }

function memStore() { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; }
const throwing = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('QuotaExceeded'); } };

console.log('\n=== reading state ===\n');
const s = memStore();
ok(W.readSet(s).length === 0, 'nothing read yet');
W.addRead(s, 'sarah'); W.addRead(s, 'sarah'); W.addRead(s, 'daniel');
ok(JSON.stringify(W.readSet(s)) === '["sarah","daniel"]', 'each chapter recorded once, in order');
ok(W.readSet(throwing).length === 0, 'blocked storage reads as nothing read');
let threw = false; try { W.addRead(throwing, 'sarah'); } catch (e) { threw = true; }
ok(!threw, 'blocked storage never throws on write');
const junk = memStore(); junk.setItem('pilgrim.walkers.read', '{not json');
ok(W.readSet(junk).length === 0, 'corrupt storage reads as nothing read');

console.log('\n=== the walk\'s own day ===\n');
ok(W.isWalkDay('2027-12-21', new Date(2027, 11, 21, 23, 59)), 'late on the day, it is the day');
ok(!W.isWalkDay('2027-12-21', new Date(2027, 11, 22, 0, 1)), 'just after midnight, it is not');
ok(W.isWalkDay('2027-12-21', new Date(2031, 11, 21, 9, 0)), 'the same day in a later year counts');

console.log('\n=== sounds ===\n');
function button() { return { textContent: 'Play the whisper', dataset: { src: 'x.aac' }, setAttribute(k, v) { this[k] = v; } }; }
function GoodAudio() { this.play = () => Promise.resolve(); this.pause = () => {}; this.addEventListener = () => {}; }
function BadAudio() { this.play = () => Promise.reject(new Error('NotSupportedError')); this.pause = () => {}; this.addEventListener = () => {}; }
(async () => {
  const b1 = button();
  ok(await W.playSound(b1, GoodAudio) === 'playing' && b1.textContent === 'Stop', 'plays, and offers to stop');
  ok(await W.playSound(b1, GoodAudio) === 'stopped' && b1.textContent === 'Play the whisper', 'stops, and restores its label');
  const b2 = button();
  ok(await W.playSound(b2, BadAudio) === 'failed' && /Couldn.t play/.test(b2.textContent), 'a clip that will not play says so');
  console.log(`\npassed: ${passed}\nfailed: ${failed}`);
  if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
  process.exit(failed ? 1 : 0);
})();
```

- [ ] **Step 2: Run it and watch it fail**

Run: `node js/walkers.test.js`
Expected: FAIL with `Cannot find module './walkers.js'`.

- [ ] **Step 3: Implement `js/walkers.js`**

```js
/* Twelve Walkers, the chapter page. Reading state stays in this browser
 * (localStorage, never sent); sounds load only when pressed. The core is
 * DOM-free so js/walkers.test.js can run it under node.
 */
(function (root) {
  'use strict';
  var KEY = 'pilgrim.walkers.read';

  function readSet(storage) {
    try { var v = JSON.parse(storage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  }
  function addRead(storage, slug) {
    var list = readSet(storage);
    if (list.indexOf(slug) === -1) list.push(slug);
    try { storage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* storage blocked: reading still works */ }
    return list;
  }
  function isWalkDay(walkDate, now) {
    var p = walkDate.split('-');
    return now.getMonth() + 1 === Number(p[1]) && now.getDate() === Number(p[2]);
  }
  var playing = new WeakMap();
  function playSound(button, AudioCtor) {
    var current = playing.get(button);
    if (current) {
      current.audio.pause(); playing.delete(button);
      button.textContent = current.label; button.setAttribute('data-state', 'stopped');
      return Promise.resolve('stopped');
    }
    var label = button.textContent;
    var fail = function () { playing.delete(button); button.textContent = 'Couldn’t play this clip'; button.setAttribute('data-state', 'failed'); return 'failed'; };
    try {
      var audio = new AudioCtor(button.dataset.src);
      audio.addEventListener('ended', function () { playing.delete(button); button.textContent = label; button.setAttribute('data-state', 'stopped'); });
      audio.addEventListener('error', fail);
      playing.set(button, { audio: audio, label: label });
      return audio.play().then(function () { button.textContent = 'Stop'; button.setAttribute('data-state', 'playing'); return 'playing'; }, fail);
    } catch (e) { return Promise.resolve(fail()); }
  }

  var api = { readSet: readSet, addRead: addRead, isWalkDay: isWalkDay, playSound: playSound };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.WalkersPage = api;

  function track(name, data) { if (typeof umami !== 'undefined') umami.track(name, data); }
  function storage() { try { return root.localStorage; } catch (e) { return null; } }

  document.addEventListener('DOMContentLoaded', function () {
    var walker = (document.querySelector('.w-end') || {}).dataset;
    var slug = walker && walker.walker;
    var name = document.body.dataset.walkerName;

    var day = document.querySelector('.w-walk-day');
    if (day && isWalkDay(day.dataset.walkDate, new Date())) { day.textContent = 'Today, ' + name + ' walks.'; day.hidden = false; }

    var played = {};
    document.querySelectorAll('.w-sound').forEach(function (b) {
      b.hidden = false;
      b.addEventListener('click', function () {
        playSound(b, root.Audio).then(function (state) {
          if (state === 'playing' && !played[b.dataset.src]) { played[b.dataset.src] = true; track('walker-whisper-play', { walker: slug }); }
        });
      });
    });

    var ink = document.querySelector('.w-ink');
    if (ink && !root.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      ink.classList.add('w-ink--animate');
      var update = function () {
        var p = Math.min(1, Math.max(0, root.scrollY / (root.innerHeight * 0.6)));
        ink.style.setProperty('--w-ink-progress', String(1 - (0.35 + 0.65 * p)));
      };
      update(); root.addEventListener('scroll', update, { passive: true });
    }

    var end = document.querySelector('.w-end');
    if (end && 'IntersectionObserver' in root) {
      var io = new IntersectionObserver(function (entries) {
        if (!entries.some(function (e) { return e.isIntersecting; })) return;
        io.disconnect();
        var st = storage(); if (st) addRead(st, slug);
        track('walker-chapter-end', { walker: slug });
      });
      io.observe(end);
    }
  });
})(this);
```

The line starts 35% drawn, so the masthead never opens empty, and finishes as
the reader scrolls 60% of a viewport.

- [ ] **Step 4: Run the test**

Run: `node js/walkers.test.js`
Expected: all ✓.

- [ ] **Step 5: Commit**

```bash
git add js/walkers.js js/walkers.test.js scripts/walkers/template.mjs
git commit -m "feat(walkers): reading state, walk-day line, sounds that fail politely

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: Build script, `--check`, the hook and page weight

**Files:**
- Create:
  - `scripts/walkers/build.mjs`
  - `walkers/sarah/index.html` (generated)
  - `docs/walkers/feature-inventory.md`
- Modify:
  - `.githooks/pre-commit`
  - `js/page-weight.test.js` (`BASELINE_KB`)
  - `sitemap.xml`
  - `llms.txt`

**Interfaces:**
- Consumes: every module above.
- Produces: the CLI.
  - `node scripts/walkers/build.mjs` writes `walkers/<slug>/index.html` for
    every `walkers/_src/<slug>/`, ordered by `chapter`, with `prev`/`next`
    linked.
  - `--check` renders in memory and exits 1, listing the files, if any
    generated page differs from disk or any `walk.json` fails `validateWalk`.
  - The publish date comes from `walkers/_src/published.json`
    (`{ "datePublished": "YYYY-MM-DD" }`), so a rebuild is reproducible.
  - The build also rewrites the walker block in `sitemap.xml` and `llms.txt`
    between `<!-- walkers:start -->` and `<!-- walkers:end -->` markers
    (sitemap) and `<!-- walkers:start -->` / `<!-- walkers:end -->` (llms.txt
    accepts HTML comments as plain text lines).

- [ ] **Step 1: Write the feature inventory doc**

Write `docs/walkers/feature-inventory.md` from the verified iOS inventory (the
spec's *Facts* section is its summary). Record `pilgrim-ios` and
`pilgrim-android` HEAD SHAs (`git -C ../pilgrim-ios rev-parse --short HEAD`, and
the same for android). For every feature in `FEATURES`:
- the iOS path or strings
- the Android path or strings, checked by grepping
  `../pilgrim-android/app/src/main/res/values/strings.xml` and the Compose
  screens for the same labels
- a "differs" column (Live Activity → ongoing notification; widget → Glance
  widget, latest walk or mantra; and any label that differs)

- [ ] **Step 2: Write `build.mjs`**

```js
#!/usr/bin/env node
// Build the Twelve Walkers chapter pages from walkers/_src/<slug>/.
//   node scripts/walkers/build.mjs           # write pages, sitemap and llms.txt blocks
//   node scripts/walkers/build.mjs --check   # non-zero if anything on disk is stale or invalid
import { readFile, writeFile, readdir, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateWalk } from './walk-schema.mjs';
import { renderChapterPage } from './template.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = resolve(ROOT, 'walkers/_src');
const CHECK = process.argv.includes('--check');

async function loadChapters() {
  const slugs = (await readdir(SRC, { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
  const chapters = [];
  for (const slug of slugs) {
    const dir = resolve(SRC, slug);
    const walk = JSON.parse(await readFile(resolve(dir, 'walk.json'), 'utf8'));
    const errors = validateWalk(walk);
    if (walk.slug !== slug) errors.push(`${slug}: walk.json slug "${walk.slug}" does not match its folder`);
    if (errors.length) throw new Error('invalid walk data:\n  ' + errors.join('\n  '));
    chapters.push({ walk, sourceHtml: await readFile(resolve(dir, 'chapter.html'), 'utf8'),
                    replyText: (await readFile(resolve(dir, 'reply.md'), 'utf8')).trim() });
  }
  return chapters.sort((a, b) => a.walk.chapter - b.walk.chapter);
}

function replaceBlock(text, start, end, body, file) {
  const i = text.indexOf(start), j = text.indexOf(end);
  if (i === -1 || j === -1 || j < i) throw new Error(`${file}: missing ${start} … ${end} markers`);
  return text.slice(0, i + start.length) + '\n' + body + '\n' + text.slice(j);
}

const { datePublished } = JSON.parse(await readFile(resolve(SRC, 'published.json'), 'utf8'));
const chapters = await loadChapters();
const outputs = new Map();
chapters.forEach((c, i) => {
  const link = (x) => (x ? { slug: x.walk.slug, sentence: x.walk.sentence, chapter: x.walk.chapter } : null);
  outputs.set(`walkers/${c.walk.slug}/index.html`,
    renderChapterPage({ ...c, datePublished, prev: link(chapters[i - 1]), next: link(chapters[i + 1]) }));
});

const sitemapPath = resolve(ROOT, 'sitemap.xml');
const sitemapBody = chapters.map((c) => `  <url>\n    <loc>https://pilgrimapp.org/walkers/${c.walk.slug}</loc>\n    <lastmod>${datePublished}</lastmod>\n    <changefreq>yearly</changefreq>\n    <priority>0.7</priority>\n  </url>`).join('\n');
outputs.set('sitemap.xml', replaceBlock(await readFile(sitemapPath, 'utf8'), '<!-- walkers:start -->', '<!-- walkers:end -->', sitemapBody, 'sitemap.xml'));
const llmsPath = resolve(ROOT, 'llms.txt');
const llmsBody = chapters.map((c) => `- [${c.walk.sentence}](https://pilgrimapp.org/walkers/${c.walk.slug}): ${c.walk.description}`).join('\n');
outputs.set('llms.txt', replaceBlock(await readFile(llmsPath, 'utf8'), '<!-- walkers:start -->', '<!-- walkers:end -->', llmsBody, 'llms.txt'));

const stale = [];
for (const [rel, html] of outputs) {
  const abs = resolve(ROOT, rel);
  const onDisk = existsSync(abs) ? await readFile(abs, 'utf8') : null;
  if (onDisk === html) continue;
  if (CHECK) { stale.push(rel); continue; }
  await mkdir(dirname(abs), { recursive: true });
  await writeFile(abs, html);
  console.log('wrote ' + rel);
}
if (CHECK && stale.length) {
  console.error('Walker pages are stale — run node scripts/walkers/build.mjs:\n  ' + stale.join('\n  '));
  process.exit(1);
}
if (CHECK) console.log('✓ walkers OK — ' + chapters.length + ' chapter(s) match their sources.');
```

`renderChapterPage` takes `datePublished` (add it to Task 7's signature and
JSON-LD).

- [ ] **Step 3: Add the markers, then build**

In `sitemap.xml`, before `</urlset>`, add:

```xml
  <!-- walkers:start -->
  <!-- walkers:end -->
```

In `llms.txt`, under `## Related Pilgrim resources`, add a line
`Twelve Walkers, a year of walks, one person at a time:` followed by the two
marker lines. Create `walkers/_src/published.json` with
`{ "datePublished": "2026-12-01" }`. Plan 2 sets the real launch date.

Run: `node scripts/walkers/build.mjs`
Expected: `wrote walkers/sarah/index.html`, `wrote sitemap.xml`, `wrote llms.txt`.

- [ ] **Step 4: Check under two time zones and with the gates**

Run:

```bash
node scripts/walkers/build.mjs --check \
&& TZ=Asia/Tokyo node scripts/walkers/build.mjs --check \
&& TZ=UTC node scripts/walkers/build.mjs --check \
&& node scripts/validate-metadata.mjs
```

Expected: `✓ walkers OK — 1 chapter(s)…` three times, and `✓ metadata OK`.

- [ ] **Step 5: Weigh the new page**

Run: `node js/page-weight.test.js`
Expected: FAIL. `unweighed: walkers/sarah/index.html`.

Add to `BASELINE_KB`, after the `'404.html'` line, with a comment in the file's
style:

```js
  // Twelve Walkers (2026-11-29): a chapter is its prose, margin notes, the
  // walker's seal and assembled prompt inline, plus css/walkers.css and
  // js/walkers.js shared by the twelve. Sarah's prose is placeholder until
  // Plan 2; its baseline is re-pinned then.
  'walkers/sarah/index.html':                   <measured KB>,
```

Write the number the test prints as `now` for this page.

Run: `node js/page-weight.test.js`
Expected: all green.

- [ ] **Step 6: Hook the check into pre-commit**

In `.githooks/pre-commit`, after the sunpath line, add:

```sh
node scripts/walkers/build.mjs --check
```

- [ ] **Step 7: Look at it**

Serve with `python3 -m http.server 8080` and open
`http://localhost:8080/walkers/sarah/`. Check:
- at desktop width, the margin notes sit beside their paragraphs
- at 375px, the notes sit inline and nothing scrolls sideways
- the seal draws
- the prompt opens
- with JS disabled (DevTools → Settings → Debugger), the page reads fully, the
  line is drawn and there are no sound buttons
- dark theme (moon toggle) keeps text readable

- [ ] **Step 8: Commit**

```bash
git add scripts/walkers/build.mjs walkers/ docs/walkers/feature-inventory.md .githooks/pre-commit js/page-weight.test.js sitemap.xml llms.txt
git commit -m "feat(walkers): build chapter pages from their sources, checked on commit

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 10: Claims and coverage guards

**Files:**
- Create: `js/walkers-claims.test.js`, `js/walkers-coverage.test.js`

**Interfaces:**
- Consumes:
  - the generated `walkers/*/index.html`
  - `walkers/_src/*/walk.json` and `chapter.html`
  - `scripts/walkers/features.mjs`, loaded with dynamic `import()` from the
    CommonJS test

- [ ] **Step 1: Write the claims test**

```js
/* =============================================
   Walkers claims — nothing on these pages that the app doesn't do

   Run via:  node js/walkers-claims.test.js

   Checked against pilgrim-ios (docs/walkers/feature-inventory.md). Prose
   may have a person pause at a corner; it may not have the app pause a
   walk. So each pattern names the app doing the thing. The assembled
   prompt (<details class="w-prompt-full">) and the AI's reply are quoted
   output, not claims, and are excluded: the Creative style itself asks
   for "a series of haiku".
   ============================================= */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
let passed = 0, failed = 0; const failures = [];
function ok(c, l) { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } }

const FORBIDDEN = [
  [/\b(tap(s|ped)?|press(es|ed)?|hit)\s+pause\b|\bpause(s|d)?\s+(the|her|his|their|your)\s+walk\b|\bpause button\b|\bresume(s|d)?\s+(the|her|his|their|your)\s+walk\b/i, 'pausing a walk (there is no pause)'],
  [/\b(walking|walk)\s+circle|\bjoin(s|ed)?\s+a\s+circle|\bgroup walk|\bfriends? list|\bfeed\b/i, 'circles, groups, friends or feeds'],
  [/\bhaiku\b/i, 'haiku as an app feature'],
  [/\bmeditat\w*\s+(without|before starting|outside)\s+(a\s+|the\s+)?walk|\bopen(s|ed)? the app (just )?to meditate/i, 'standalone meditation'],
  [/\bapple watch\b|\bhealthkit\b|\bhealth app\b|\bsiri\b|\bshortcuts\b|\bicloud\b/i, 'Watch, Health, Siri, Shortcuts or iCloud'],
  [/\bpodcast\b/i, 'the podcast (intentionally hidden)'],
  [/\bsuggested\b[^.]{0,40}\bintention|\bintention (chip|suggestion)s?\b|\brecurring chip/i, 'intention suggestion chips'],
  [/whisper[^.]{0,60}\b(her|his|their|your|my) own (voice|words)\b|\brecord(s|ed)? (a|her|his|their) whisper\b/i, 'a whisper as the walker\'s own voice'],
];

function claimText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<details class="w-prompt-full">[\s\S]*?<\/details>/g, ' ')
    .replace(/<figure class="w-reply">[\s\S]*?<\/figure>/g, ' ')
    .replace(/<[^>]+>/g, ' ');
}

const dir = path.join(ROOT, 'walkers');
const slugs = fs.readdirSync(dir).filter((s) => !s.startsWith('_') && fs.existsSync(path.join(dir, s, 'index.html')));
ok(slugs.length > 0, 'there are chapters to check (' + slugs.join(', ') + ')');

slugs.forEach(function (slug) {
  console.log('\n=== ' + slug + ' ===\n');
  const text = claimText(fs.readFileSync(path.join(dir, slug, 'index.html'), 'utf8'));
  const sentences = text.split(/(?<=[.!?])\s+/);
  FORBIDDEN.forEach(function ([re, what]) {
    const hit = sentences.find((s) => re.test(s));
    ok(!hit, slug + ': never claims ' + what + (hit ? ' — "' + hit.trim().slice(0, 120) + '"' : ''));
  });
});

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
```

- [ ] **Step 2: Prove the claims test bites**

Temporarily add `<p>[placeholder] She tapped pause and listened.</p>` inside a
`<moment>` in `walkers/_src/sarah/chapter.html`, then run
`node scripts/walkers/build.mjs && node js/walkers-claims.test.js`.
Expected: FAIL naming "pausing a walk" and quoting the sentence. Remove the
line and rebuild. Expected: PASS.

- [ ] **Step 3: Write the coverage test (report mode until Plan 2)**

```js
/* =============================================
   Walkers coverage — across the book, every feature appears somewhere

   Run via:  node js/walkers-coverage.test.js           (report)
             node js/walkers-coverage.test.js --strict  (fail on gaps; Plan 2 turns this on)
   ============================================= */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const STRICT = process.argv.includes('--strict');
(async () => {
  const { FEATURES } = await import(path.join(ROOT, 'scripts/walkers/features.mjs'));
  const src = path.join(ROOT, 'walkers/_src');
  const walks = fs.readdirSync(src).filter((s) => fs.existsSync(path.join(src, s, 'walk.json')))
    .map((s) => JSON.parse(fs.readFileSync(path.join(src, s, 'walk.json'), 'utf8')));
  const seen = new Set(walks.flatMap((w) => w.features));
  const styles = new Set(walks.map((w) => w.prompt.style).filter(Boolean));
  const missing = FEATURES.filter((f) => !seen.has(f.id));
  const missingStyles = ['contemplative', 'reflective', 'creative', 'gratitude', 'philosophical', 'journaling'].filter((s) => !styles.has(s));
  console.log(`\n${walks.length} chapter(s); ${FEATURES.length - missing.length}/${FEATURES.length} features shown; styles used: ${[...styles].join(', ') || 'none'}`);
  if (missing.length) console.log('not yet shown:\n  ' + missing.map((f) => `${f.id} (${f.label})`).join('\n  '));
  if (missingStyles.length) console.log('styles not yet used: ' + missingStyles.join(', '));
  const gaps = missing.length + missingStyles.length;
  if (STRICT && gaps) { console.log('\nFAIL: coverage gaps'); process.exit(1); }
  console.log(STRICT ? '\nall green' : '\n(report mode)');
})();
```

Run: `node js/walkers-coverage.test.js`
Expected: exits 0 and prints Sarah's coverage and the list still missing.

- [ ] **Step 4: Commit**

```bash
git add js/walkers-claims.test.js js/walkers-coverage.test.js
git commit -m "test(walkers): guard against claims the app can't keep; report feature coverage

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 11: The chapter's link card

**Files:**
- Create:
  - `scripts/render-og-walker.html`
  - `scripts/build-og-walkers.sh`
  - `assets/og/walkers/sarah.png` (generated)

**Interfaces:**
- Consumes: `walk.json` (sentence, route, light) via the page's query string,
  and `inkPath` output written by `build.mjs` into
  `walkers/_src/<slug>/card.json` (`{ sentence, d, light }`). Add that write to
  `build.mjs`, guarded by `--check` like the pages.
- Produces: `assets/og/walkers/<slug>.png` at 1200×630, as the template's
  `og:image` names it.

- [ ] **Step 1: Write the render page**

`scripts/render-og-walker.html` takes `?card=../walkers/_src/sarah/card.json`.
It fetches the JSON from `file://` (Chrome with
`--allow-file-access-from-files`) and draws on a 1200×630 SVG:
- the palette's `--w-bg` as the background
- the ink path at stroke 3 in `--w-ink`, fitted to the left 640×420 area
- the sentence in Cormorant Garamond italic at 64px on the right, wrapped to
  three lines
- `TWELVE WALKERS · PILGRIM` in Lato at 18px with letter-spacing .2em, along
  the bottom

The header comment follows `scripts/render-og-press.html`'s instructions
format.

- [ ] **Step 2: Write the build script**

`scripts/build-og-walkers.sh` follows `scripts/build-og-sunpath.sh`:
- the same Chrome discovery (`$CHROME`, the macOS app, `google-chrome`,
  `chromium`)
- for each `walkers/_src/*/card.json`:
  - `--headless --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,670 --allow-file-access-from-files --virtual-time-budget=5000 --screenshot=…`
  - then `convert … -crop 1200x630+0+0 +repage assets/og/walkers/<slug>.png`
- a card already on disk whose `card.json` is older is kept; `--force`
  re-renders

- [ ] **Step 3: Render and look**

Run: `node scripts/walkers/build.mjs && bash scripts/build-og-walkers.sh`
Expected: `assets/og/walkers/sarah.png` exists. Open it: 1200×630, the ink line
on the left, the sentence readable on the right, nothing clipped.

- [ ] **Step 4: Run every gate**

```bash
for t in js/store-placement.test.js js/seal-core.test.js js/walkers.test.js js/walkers-contrast.test.js js/walkers-claims.test.js js/walkers-coverage.test.js js/page-weight.test.js; do node "$t" || exit 1; done
for t in scripts/walkers/*.test.mjs; do node "$t" || exit 1; done
node scripts/walkers/build.mjs --check && node scripts/validate-metadata.mjs
```

Expected: every file passes.

- [ ] **Step 5: Commit**

```bash
git add scripts/render-og-walker.html scripts/build-og-walkers.sh scripts/walkers/build.mjs walkers/_src/sarah/card.json assets/og/walkers/sarah.png
git commit -m "feat(walkers): a link card for each chapter: its ink line and its sentence

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

## Deviations from the spec, on purpose

- **The chapter's ink line** is drawn with a scroll-linked dash offset in
  `js/walkers.js`, not with `js/path-line-core.js`. That core is built around
  the homepage's specific geometry: margin lanes and the trailhead pin.
- **The Compound Writing home** is set up at the start of Plan 2 rather than
  here, since no real prose is written in this plan.

## Hand-off to Plan 2

When this plan is done:
- the store placements are merged
- the pipeline builds Sarah's placeholder chapter with:
  - her real seal
  - her assembled prompt
  - her ink line and card
  - tracked links
  - claims guarded

Plan 2 covers:
- setting up the Compound Writing home
- writing John first for sign-off, then the other eleven
- fixing the calendar and crossings, plus the crossing test
- generating each reply from its real prompt
- adding the care lines
- re-pinning page weights
- turning `walkers-coverage.test.js --strict` on
