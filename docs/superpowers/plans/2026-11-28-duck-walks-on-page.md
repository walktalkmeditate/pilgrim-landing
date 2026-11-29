# The Duck Walks On — `/walk` Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/walk` folds a long rest into one stillness card, reads Japanese names from the feed, and turns finished pilgrimages into a seal book whose seals unfold their ink paths.

**Architecture:** Pure logic moves into a new `js/walk-core.js` (UMD, tested with a plain `node` script like `js/walk-story-core.js`). `js/walk.js` keeps the DOM work; its `main()` is split so the same `renderJourney()` draws both the open page and an unfolded archive. Everything degrades to today's behaviour when the feed lacks the new fields.

**Tech Stack:** Vanilla JS (ES2020, no build), inline SVG, CSS in `css/walk.css`, `node js/walk-core.test.js` for tests, Chrome DevTools MCP for visual checks.

**Spec:** `docs/superpowers/specs/2026-11-28-duck-walks-on-design.md` (part B). The engine half is planned in `../rubberduck-walk/docs/superpowers/plans/2026-11-28-duck-walks-on.md`; its feed shape is the contract here.

## Global Constraints

- Branch: `feat/duck-walks-on` (exists, holds the spec).
- No new code or styles in the shared `css/styles.css` or `js/main.js` (they are weighed on /daylight and /sunpath). New styles go in `css/walk.css`; new scripts load only from `walk.html`.
- Animate only `opacity` and `transform`. Honour `prefers-reduced-motion: reduce`: no auto-advance, no smooth scroll.
- No counts of days or lines on the stillness card; no badges or "dual pilgrim" claims anywhere.
- Copy: "resting here since {Month D}" / "rested here from {Month D} until {Month D}"; state line for `beginning`: "setting out from {stageName} on the {routeName}".
- Feed contract (from the engine plan): `feed.duck.stageNameJa?`, `entry.stageNameJa?`, `feed.pilgrimages?: { route, name, nameJa?, sealJa?, startedAt, restedAt, lastDate, km, archive }[]`; an archive is `{ route, pilgrimage, name, nameJa?, sealJa?, startedAt, restedAt, lastDate, km, path, entries }`.
- The pre-commit hook runs `scripts/sunpath/build-permalinks.mjs --check` and `scripts/validate-metadata.mjs`; never bypass it.
- Comments only for *why* (user's global rule).

## Review Focus

1. **A rest with a single meditation**, or meditations not sitting on an arrival threshold (ordinary walking-day meditations), must stay ordinary cards (Task 1 tests).
2. **Archive fetch fails or is slow** — the seal stays usable, a quiet line explains, and a second tap retries (Task 4).
3. **The seal for the route the duck is still resting on** must not unfold a duplicate of the open page (Task 4).
4. **Old feed** (no `pilgrimages`, no `stageNameJa`) renders exactly as today, kanji included (Task 1 legacy fallback + Task 5 live-feed check).
5. **Narrow screens (390 px)** — the stillness card's step buttons and the seal captions must not overflow the 54 px path column layout (Task 5 screenshots).

---

### Task 1: `js/walk-core.js` — the pure logic

**Files:**
- Create: `js/walk-core.js`
- Test: `js/walk-core.test.js`

**Interfaces:**
- Produces global `WalkCore` (browser) / `module.exports` (Node):
  - `groupRest(entries: Entry[]): Item[]` — `Item` is an entry or `{ kind: "stillness", date, route, stage, stageName, stageNameJa?, glyph: "◯", from, to, lines: { text, glyph, date }[], ageDays }`
  - `stillnessSpan(item, ongoing: boolean): string`
  - `stateLine(feed, staleDays: number, nowMs: number): string`
  - `sealFor(p): { kind: "kanji" | "name", text: string }`
  - `sealCaption(p): string`
  - `kanjiFor(entry): string | null` (feed `stageNameJa`, then the legacy table)
  - `formatDate(iso): string` ("July 29")

- [ ] **Step 1: Write the failing test** — `js/walk-core.test.js`

```js
/* =============================================
   /walk — pure core: rest folding, header copy, seals, kanji

   Run via:  node js/walk-core.test.js
   ============================================= */
const C = require('./walk-core.js');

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

function e(date, kind, stageName, extra) {
  return Object.assign({ date: date, kind: kind, stageName: stageName, route: 'shikoku-88', stage: 4,
    glyph: '◯', paragraphs: [date + ' line'], ageDays: 0 }, extra || {});
}

console.log('\n=== groupRest ===\n');

const rest = [
  e('2026-11-28', 'meditation', 'Kōya-san Okunoin', { glyph: '◯' }),
  e('2026-11-27', 'meditation', 'Kōya-san Okunoin', { glyph: '🌾' }),
  e('2026-07-30', 'meditation', 'Kōya-san Okunoin', { glyph: '△' }),
  e('2026-07-29', 'threshold', 'Kōya-san Okunoin'),
  e('2026-07-28', 'offering', 'Hashimoto', { stage: 3 }),
];
const g = C.groupRest(rest);
eq(g.length, 3, 'three meditations on an arrival fold into one item');
eq(g[0].kind, 'stillness', 'the fold is a stillness item');
eq(g[0].from, '2026-07-29', 'it begins on the arrival day');
eq(g[0].to, '2026-11-28', 'it runs to the newest meditation');
eq(g[0].date, '2026-11-28', 'it sits on the path at its newest date');
eq(g[0].lines.map(function (l) { return l.glyph; }), ['◯', '🌾', '△'], 'lines newest first, glyphs kept');
eq(g[0].lines[0].text, '2026-11-28 line', 'line text is the paragraph');
eq(g[1].kind, 'threshold', 'the arrival stays its own card');
eq(g[2].kind, 'offering', 'walking entries untouched');

const walkingMeditations = [
  e('2026-05-02', 'meditation', 'Dainichi-ji'),
  e('2026-05-01', 'meditation', 'Dainichi-ji'),
  e('2026-04-30', 'offering', 'Dainichi-ji'),
];
eq(C.groupRest(walkingMeditations).length, 3, 'meditations not on a threshold stay cards');

const single = [e('2026-07-30', 'meditation', 'Kōya-san Okunoin'), e('2026-07-29', 'threshold', 'Kōya-san Okunoin')];
eq(C.groupRest(single).length, 2, 'a single rest day stays a card');

const otherPlace = [
  e('2026-08-02', 'meditation', 'Kōya-san Okunoin'),
  e('2026-08-01', 'meditation', 'Kōya-san Okunoin'),
  e('2026-07-29', 'threshold', 'Somewhere else'),
];
eq(C.groupRest(otherPlace).length, 3, 'a threshold elsewhere does not anchor a rest');

eq(C.groupRest([]), [], 'empty in, empty out');

console.log('\n=== stillnessSpan ===\n');

eq(C.stillnessSpan(g[0], true), 'resting here since July 29', 'ongoing rest');
eq(C.stillnessSpan(Object.assign({}, g[0], { to: '2026-12-08' }), false),
  'rested here from July 29 until December 8', 'finished rest');

console.log('\n=== stateLine ===\n');

const now = Date.parse('2026-11-28T14:00:00Z');
function feed(duck, generatedAt) {
  return { generatedAt: generatedAt || '2026-11-28T13:16:30Z', duck: Object.assign({ routeName: 'Shikoku Henro', stage: 4 }, duck) };
}
eq(C.stateLine(feed({ mode: 'resting', stageName: 'Kōya-san Okunoin' }), 10, now), 'the duck is resting at Kōya-san Okunoin', 'resting');
eq(C.stateLine(feed({ mode: 'completing', stageName: 'Wakayama' }), 10, now), 'walking toward closure, near Wakayama', 'completing');
eq(C.stateLine(feed({ mode: 'walking', stageName: 'Takahara', stage: 2, routeName: 'Kumano Kodo (Nakahechi)' }), 10, now),
  'at Takahara · stage 2 of the Kumano Kodo (Nakahechi)', 'walking');
eq(C.stateLine(feed({ mode: 'beginning', stageName: 'Takijiri-oji', routeName: 'Kumano Kodo (Nakahechi)' }), 10, now),
  'setting out from Takijiri-oji on the Kumano Kodo (Nakahechi)', 'beginning');
eq(C.stateLine(feed({ mode: 'walking', stageName: 'X' }, '2026-11-01T00:00:00Z'), 10, now), 'the duck is resting elsewhere', 'stale feed');

console.log('\n=== seals ===\n');

const shikoku = { route: 'shikoku-88', name: 'Shikoku Henro', sealJa: '高野山', startedAt: '2026-04-22', lastDate: '2026-12-08' };
const camino = { route: 'camino-frances', name: 'Camino de Santiago', startedAt: '2027-02-06', lastDate: '2027-05-05' };
const crossYear = { route: 'kumano-kodo-nakahechi', name: 'Kumano Kodō', sealJa: '那智', startedAt: '2026-12-09', lastDate: '2027-02-05' };
eq(C.sealFor(shikoku), { kind: 'kanji', text: '高野山' }, 'kanji seal');
eq(C.sealFor(camino), { kind: 'name', text: 'Camino de Santiago' }, 'name seal without kanji');
eq(C.sealCaption(shikoku), 'Shikoku Henro · April – December 2026', 'same-year caption');
eq(C.sealCaption(crossYear), 'Kumano Kodō · December 2026 – February 2027', 'cross-year caption');
eq(C.sealCaption(Object.assign({}, shikoku, { lastDate: '2026-04-30' })), 'Shikoku Henro · April 2026', 'one-month caption');

console.log('\n=== kanjiFor ===\n');

eq(C.kanjiFor({ stageName: 'Takijiri-oji', stageNameJa: '滝尻王子' }), '滝尻王子', 'feed name wins');
eq(C.kanjiFor({ stageName: 'Ryozen-ji' }), '霊山寺', 'legacy table for old feeds');
eq(C.kanjiFor({ stageName: 'Kōya-san Okunoin' }), '高野山奥之院', 'legacy closure name');
eq(C.kanjiFor({ stageName: 'Santiago' }), null, 'nothing for unknown names');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
```

- [ ] **Step 2: Run to verify failure**

Run: `node js/walk-core.test.js`
Expected: FAIL, `Cannot find module './walk-core.js'`.

- [ ] **Step 3: Implement `js/walk-core.js`**

```js
/* /walk — pure core: rest folding, header copy, seals, kanji. No DOM.
 *
 * Loaded by walk.html only, before js/walk.js, and by its test in Node.
 */

(function (root) {
  'use strict';

  // Old feeds carry no stageNameJa; these cover the names they show.
  var LEGACY_KANJI = {
    'Ryozen-ji': '霊山寺', 'Gokuraku-ji': '極楽寺', 'Konsen-ji': '金泉寺',
    'Dainichi-ji': '大日寺', 'Jizo-ji': '地蔵寺', 'Anraku-ji': '安楽寺',
    'Juraku-ji': '十楽寺', 'Kumadani-ji': '熊谷寺', 'Horin-ji': '法輪寺',
    'Kirihata-ji': '切幡寺', 'Fujii-dera': '藤井寺', 'Shozan-ji': '焼山寺',
    'Koya-san Okunoin': '高野山奥之院', 'Kōya-san Okunoin': '高野山奥之院',
    'Wakayama': '和歌山', 'Hashimoto': '橋本', 'Tokushima port': '徳島港'
  };

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
  var DAY_MS = 86400000;

  function formatDate(iso) {
    return MONTHS[Number(iso.slice(5, 7)) - 1] + ' ' + Number(iso.slice(8, 10));
  }

  function monthYear(iso) {
    return { month: MONTHS[Number(iso.slice(5, 7)) - 1], year: iso.slice(0, 4) };
  }

  function lineText(entry) {
    return (Array.isArray(entry.paragraphs) ? entry.paragraphs : []).join(' ');
  }

  function groupRest(entries) {
    var out = [];
    var i = 0;
    while (i < entries.length) {
      var e = entries[i];
      if (e.kind === 'meditation') {
        var j = i;
        while (j < entries.length && entries[j].kind === 'meditation' && entries[j].stageName === e.stageName) j++;
        var arrival = entries[j];
        if (j - i >= 2 && arrival && arrival.kind === 'threshold' && arrival.stageName === e.stageName) {
          var run = entries.slice(i, j);
          out.push({
            kind: 'stillness',
            date: run[0].date,
            route: e.route,
            stage: e.stage,
            stageName: e.stageName,
            stageNameJa: e.stageNameJa,
            glyph: '◯',
            from: arrival.date,
            to: run[0].date,
            ageDays: run[0].ageDays,
            lines: run.map(function (r) { return { text: lineText(r), glyph: r.glyph, date: r.date }; })
          });
          i = j;
          continue;
        }
      }
      out.push(e);
      i++;
    }
    return out;
  }

  function stillnessSpan(item, ongoing) {
    if (ongoing) return 'resting here since ' + formatDate(item.from);
    return 'rested here from ' + formatDate(item.from) + ' until ' + formatDate(item.to);
  }

  function stateLine(feed, staleDays, nowMs) {
    var generated = Date.parse(feed.generatedAt || '');
    if (!isNaN(generated) && Math.floor((nowMs - generated) / DAY_MS) >= staleDays) {
      return 'the duck is resting elsewhere';
    }
    var d = feed.duck;
    if (d.mode === 'resting') return 'the duck is resting at ' + d.stageName;
    if (d.mode === 'completing') return 'walking toward closure, near ' + d.stageName;
    if (d.mode === 'beginning') return 'setting out from ' + d.stageName + ' on the ' + d.routeName;
    return 'at ' + d.stageName + ' · stage ' + d.stage + ' of the ' + d.routeName;
  }

  function sealFor(p) {
    return p.sealJa ? { kind: 'kanji', text: p.sealJa } : { kind: 'name', text: p.name };
  }

  function sealCaption(p) {
    var a = monthYear(p.startedAt);
    var b = monthYear(p.lastDate);
    var span;
    if (a.year !== b.year) span = a.month + ' ' + a.year + ' – ' + b.month + ' ' + b.year;
    else if (a.month !== b.month) span = a.month + ' – ' + b.month + ' ' + b.year;
    else span = a.month + ' ' + a.year;
    return p.name + ' · ' + span;
  }

  function kanjiFor(entry) {
    if (entry.stageNameJa) return entry.stageNameJa;
    return LEGACY_KANJI[entry.stageName] || null;
  }

  var api = {
    groupRest: groupRest,
    stillnessSpan: stillnessSpan,
    stateLine: stateLine,
    sealFor: sealFor,
    sealCaption: sealCaption,
    kanjiFor: kanjiFor,
    formatDate: formatDate
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WalkCore = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
```

- [ ] **Step 4: Run tests**

Run: `node js/walk-core.test.js`
Expected: all pass, exit 0.

- [ ] **Step 5: Commit**

```bash
git add js/walk-core.js js/walk-core.test.js
git commit -m "feat(walk): pure core for rest folding, header copy and seals"
```

---

### Task 2: Wire the core into `walk.js`; split out `renderJourney`

**Files:**
- Modify: `walk.html` (script tag)
- Modify: `js/walk.js` (remove `SHIKOKU_KANJI`/`kanjiFor`/`renderStateLine`/`formatDate`; add `renderJourney`; dev feed override)

**Interfaces:**
- Consumes: `WalkCore.*` from Task 1.
- Produces (inside the `walk.js` IIFE): `renderJourney(container: HTMLElement, items: Item[], opts: { pulsing: boolean, withDuck: boolean, ageless: boolean, ongoingRest: boolean }): Promise<void>`; `feedUrl(): string`.

- [ ] **Step 1: Load the core before `walk.js`** — in `walk.html`, replace

```html
  <script src="js/walk.js" defer></script>
```

with

```html
  <script src="js/walk-core.js" defer></script>
  <script src="js/walk.js" defer></script>
```

- [ ] **Step 2: Replace the duplicated helpers in `js/walk.js`**

1. Delete `SHIKOKU_KANJI`, the old `kanjiFor`, and `formatDate` (lines ~78–109 and ~130–137). Add near the top of the IIFE:

```js
  const Core = window.WalkCore;
  const formatDate = Core.formatDate;
```

2. In `buildEntryCard`, change `const kanji = kanjiFor(entry.stageName);` to `const kanji = Core.kanjiFor(entry);`.
3. In `renderStageSeal`, change `const kanji = kanjiFor(feed.duck.stageName);` to `const kanji = Core.kanjiFor(feed.duck);`.
4. Replace the body of `renderStateLine` with:

```js
  function renderStateLine(feed) {
    const el = document.getElementById("walk-state-line");
    if (el) el.textContent = Core.stateLine(feed, STALE_FEED_DAYS, Date.now());
  }
```

5. `duckMarkerSrc`: treat a stillness item like a meditation:

```js
    if (top && (top.kind === "meditation" || top.kind === "stillness")) return DUCK_STILL_PNG;
```

and in `latestEntry`, give `stillness` priority 2 in `KIND_PRIORITY`.

- [ ] **Step 3: Dev-only feed override**

Replace the `FEED_URL` constant usage in `main()` with `feedUrl()`, defined as:

```js
  // Lets a local server preview fixture feeds; production always reads the CDN.
  function feedUrl() {
    const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    const override = new URLSearchParams(location.search).get("feed");
    return local && override ? override : FEED_URL;
  }
```

- [ ] **Step 4: Extract `renderJourney`**

Move "Phase 1" through "Phase 3" out of `main()` into:

```js
  async function renderJourney(container, items, opts) {
    const pathWidth = window.matchMedia("(max-width: 640px)").matches ? PATH_WIDTH_MOBILE : PATH_WIDTH;
    items = items.map((item, i) => Object.assign({}, item, { _index: i }));
    for (let i = 1; i < items.length; i++) {
      items[i]._dayGap = daysBetween(items[i - 1].date, items[i].date);
    }

    const col = document.createElement("div");
    col.className = "walk-entries";
    const cards = items.map((item, i) => {
      const card = item.kind === "stillness"
        ? buildStillnessCard(item, opts.ongoingRest && i === 0)
        : buildEntryCard(item, opts);
      if (item._dayGap && item._dayGap > 0) {
        card.style.marginTop = Math.min(3, item._dayGap) * 0.7 + "rem";
      }
      col.append(card);
      return card;
    });
    const origin = buildOriginNote(items[items.length - 1]);
    if (origin) col.append(origin);
    container.append(col);

    if (document.fonts && document.fonts.ready) {
      try { await document.fonts.ready; } catch { /* fonts are a nicety */ }
    }

    const colRect = col.getBoundingClientRect();
    const centers = cards.map((card) => {
      const anchor = card.querySelector(".walk-entry-meta") || card;
      const r = anchor.getBoundingClientRect();
      return r.top - colRect.top + r.height / 2;
    });
    const totalHeight = col.offsetHeight + BOTTOM_INSET;
    const { svg } = buildPathSvg(items, totalHeight, pathWidth, opts.pulsing, centers, opts.withDuck);
    container.insertBefore(svg, col);
  }
```

Keep the existing explanatory comments from the old phases (font wait, meta-row anchoring) on the moved lines; they explain *why*.

`buildEntryCard(entry, opts)`: use `opts && opts.ageless ? "" : ageClass(entry.ageDays)` for the age class.

`buildPathSvg(..., withDuck)`: wrap the "Duck marker" block in `if (withDuck && positions.length > 0)`.

`main()` after the feed loads becomes:

```js
    renderStateLine(feed);
    renderStatsLine(feed);
    renderBgMap(feed);
    renderStageSeal(feed);
    renderSealBook(feed);

    const entries = (feed.entries ?? []).filter((e) => e.route === feed.duck.route);
    if (entries.length === 0) {
      if (empty) empty.hidden = false;
      return;
    }
    await renderJourney(journey, Core.groupRest(entries), {
      pulsing: feedAgeDays(feed) < STALE_FEED_DAYS,
      withDuck: true,
      ageless: false,
      ongoingRest: feed.duck.mode === "resting",
    });
```

Until Tasks 3–4 land, add temporary stubs right above `main()` so the page runs:

```js
  function buildStillnessCard(item) { return buildEntryCard(Object.assign({}, item, { kind: "meditation", paragraphs: [item.lines[0].text] })); }
  function renderSealBook() {}
```

(Task 3 replaces the first, Task 4 the second.)

- [ ] **Step 5: Verify in the browser**

```bash
python3 -m http.server 8787 >/dev/null 2>&1 &
```

Open `http://localhost:8787/walk.html` with Chrome DevTools MCP (`navigate_page`), then `list_console_messages`.
Expected: no errors; header reads "the duck is resting at Kōya-san Okunoin"; the top of the path shows one card for the rest (stub look) above the July 29 threshold; Ryozen-ji still shows 霊山寺. `take_screenshot` for the record.

- [ ] **Step 6: Run tests and commit**

```bash
node js/walk-core.test.js
git add walk.html js/walk.js
git commit -m "refactor(walk): renderJourney draws any path; header and kanji from the core"
```

---

### Task 3: The stillness card and its ring

**Files:**
- Modify: `js/walk.js` (`buildStillnessCard`, ring in `buildPathSvg`, `DOT_RADIUS`)
- Modify: `css/walk.css`

**Interfaces:**
- Consumes: `Item` (stillness) from Task 1, `Core.stillnessSpan`.
- Produces: `buildStillnessCard(item, ongoing: boolean): HTMLElement`.

- [ ] **Step 1: Replace the stub with `buildStillnessCard`**

```js
  const STILL_ADVANCE_MS = 9000;
  const STILL_FADE_MS = 420;

  function buildStillnessCard(item, ongoing) {
    const el = document.createElement("article");
    el.className = "walk-entry walk-entry--stillness";
    el.style.setProperty("--dot-i", String(item._index));

    const meta = document.createElement("div");
    meta.className = "walk-entry-meta";
    const span = document.createElement("span");
    span.className = "walk-entry-date walk-still-span";
    span.textContent = Core.stillnessSpan(item, ongoing);
    const stage = document.createElement("span");
    stage.className = "walk-entry-stage";
    stage.textContent = item.stageName;
    const kanji = Core.kanjiFor(item);
    if (kanji) {
      const ja = document.createElement("span");
      ja.className = "walk-entry-stage-ja";
      ja.textContent = kanji;
      stage.append(ja);
    }
    meta.append(span, stage);

    const glyph = document.createElement("div");
    glyph.className = "walk-entry-glyph walk-still-glyph";
    const line = document.createElement("p");
    line.className = "walk-entry-body walk-still-line";
    line.setAttribute("aria-live", "polite");
    el.append(meta, glyph, line);

    let idx = 0;
    const paint = () => {
      glyph.textContent = item.lines[idx].glyph;
      line.textContent = item.lines[idx].text;
    };
    paint();

    if (item.lines.length < 2) return el;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const show = (next) => {
      idx = (next + item.lines.length) % item.lines.length;
      if (reduced) { paint(); return; }
      el.classList.add("is-turning");
      setTimeout(() => { paint(); el.classList.remove("is-turning"); }, STILL_FADE_MS);
    };

    const steps = document.createElement("div");
    steps.className = "walk-still-steps";
    const earlier = document.createElement("button");
    earlier.type = "button";
    earlier.className = "walk-still-step";
    earlier.setAttribute("aria-label", "an earlier line");
    earlier.textContent = "‹";
    const later = document.createElement("button");
    later.type = "button";
    later.className = "walk-still-step";
    later.setAttribute("aria-label", "a later line");
    later.textContent = "›";
    earlier.addEventListener("click", () => show(idx + 1));
    later.addEventListener("click", () => show(idx - 1));
    steps.append(earlier, later);
    el.append(steps);

    if (!reduced) {
      let visible = false;
      let held = false;
      el.addEventListener("pointerenter", () => { held = true; });
      el.addEventListener("pointerleave", () => { held = false; });
      el.addEventListener("focusin", () => { held = true; });
      el.addEventListener("focusout", () => { held = false; });
      new IntersectionObserver((records) => { visible = records[0].isIntersecting; }).observe(el);
      setInterval(() => {
        if (visible && !held && !document.hidden) show(idx + 1);
      }, STILL_ADVANCE_MS);
    }
    return el;
  }
```

- [ ] **Step 2: Draw the ring** — in `buildPathSvg`'s dot loop, at the top of the loop body after computing `color`:

```js
      if (entry.kind === "stillness") {
        const g = document.createElementNS(SVG_NS, "g");
        g.setAttribute("class", "walk-dot-group walk-dot-group--still");
        g.setAttribute("transform", `translate(${cx} ${cy})`);
        g.style.setProperty("--dot-i", String(index));
        const bleed = document.createElementNS(SVG_NS, "circle");
        bleed.setAttribute("class", "walk-dot-bleed");
        bleed.setAttribute("r", "24");
        bleed.setAttribute("fill", color);
        const ring = document.createElementNS(SVG_NS, "circle");
        ring.setAttribute("class", "walk-still-ring");
        ring.setAttribute("r", "15");
        ring.setAttribute("stroke", color);
        ring.setAttribute("filter", "url(#sumi-dot-3)");
        const pool = document.createElementNS(SVG_NS, "circle");
        pool.setAttribute("class", "walk-dot-pool");
        pool.setAttribute("r", "3.5");
        pool.setAttribute("fill", cssVar("--walk-ink"));
        g.append(bleed, ring, pool);
        svg.append(g);
        continue;
      }
```

- [ ] **Step 3: Styles** — append to `css/walk.css` (before the star-mode block):

```css
/* Stillness — a whole rest as one place on the path. */
.walk-entry--stillness { padding: 0.4rem 0 0.2rem; }
.walk-still-span { text-transform: none; letter-spacing: 0.04em; font-style: italic;
  font-family: var(--font-display, "Cormorant Garamond"), Georgia, serif; font-size: 0.9rem; }
.walk-still-glyph,
.walk-still-line { transition: opacity 420ms cubic-bezier(.22,.61,.36,1); }
.walk-entry--stillness.is-turning .walk-still-glyph,
.walk-entry--stillness.is-turning .walk-still-line { opacity: 0; }
.walk-still-line { min-height: 3.2em; margin: 0; }
.walk-still-steps { display: flex; gap: 0.4rem; margin-top: 0.2rem; }
.walk-still-step {
  appearance: none; background: none; border: 0; padding: 0.2rem 0.55rem;
  font: 400 1.1rem/1 var(--font-display, "Cormorant Garamond"), Georgia, serif;
  color: var(--walk-ink-softer); cursor: pointer; border-radius: 999px;
}
.walk-still-step:hover { color: var(--walk-ink); }
.walk-still-step:focus-visible { outline: 1px solid var(--walk-ink-soft); outline-offset: 2px; }
.walk-still-ring { fill: none; stroke-width: 2.2; opacity: 0.85; }
@media (prefers-reduced-motion: reduce) {
  .walk-still-glyph, .walk-still-line { transition: none; }
}
```

- [ ] **Step 4: Verify in the browser**

Reload `http://localhost:8787/walk.html`. Expected: the top card reads "RESTING HERE SINCE JULY 29 · Kōya-san Okunoin 高野山奥之院", today's line and glyph, ‹ › steps that move through the lines; a hollow inked ring on the path with the still duck on it. `emulate` reduced motion (see memory "reduced-motion emulation trap": reload after emulating) and confirm no auto-advance. Screenshots in light, dark, star at 1440×900 and 390×844.

- [ ] **Step 5: Commit**

```bash
node js/walk-core.test.js
git add js/walk.js css/walk.css
git commit -m "feat(walk): a long rest is one still place on the path"
```

---

### Task 4: The seal book

**Files:**
- Modify: `js/walk.js` (`renderSealBook`, `buildSealSvg`, `unfoldPilgrimage`)
- Modify: `css/walk.css` (`.walk-goshuin-*`, `.walk-chapter`)

**Interfaces:**
- Consumes: `feed.pilgrimages`, `Core.sealFor`, `Core.sealCaption`, `Core.groupRest`, `renderJourney`.
- Produces: `renderSealBook(feed): void`.

- [ ] **Step 1: Replace the stub with the seal book**

```js
  function buildSealSvg(seal) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 80 80");
    svg.setAttribute("class", "walk-goshuin");
    svg.setAttribute("aria-hidden", "true");
    for (const r of [36, 32]) {
      const c = document.createElementNS(SVG_NS, "circle");
      c.setAttribute("class", r === 36 ? "walk-stage-seal-frame" : "walk-stage-seal-frame-inner");
      c.setAttribute("cx", "40");
      c.setAttribute("cy", "40");
      c.setAttribute("r", String(r));
      svg.append(c);
    }
    const text = document.createElementNS(SVG_NS, "text");
    text.setAttribute("x", "40");
    text.setAttribute("y", seal.kind === "kanji" ? "47" : "44");
    if (seal.kind === "kanji") {
      const n = [...seal.text].length;
      text.setAttribute("class", "walk-stage-seal-kanji");
      text.setAttribute("font-size", String(n <= 2 ? 24 : n === 3 ? 19 : 15));
    } else {
      text.setAttribute("class", "walk-goshuin-name");
      text.setAttribute("font-size", "8");
    }
    text.textContent = seal.text;
    svg.append(text);
    return svg;
  }

  const archiveCache = new Map();

  async function unfoldPilgrimage(p, button, chapter) {
    const open = button.getAttribute("aria-expanded") === "true";
    for (const b of document.querySelectorAll(".walk-goshuin-item[aria-expanded]")) {
      b.setAttribute("aria-expanded", "false");
    }
    chapter.replaceChildren();
    chapter.hidden = true;
    if (open) return;

    button.setAttribute("aria-expanded", "true");
    chapter.hidden = false;
    const note = document.createElement("p");
    note.className = "walk-chapter-note";
    note.textContent = "unfolding…";
    chapter.append(note);

    try {
      if (!archiveCache.has(p.archive)) {
        const res = await fetch(p.archive);
        if (!res.ok) throw new Error(`archive ${res.status}`);
        archiveCache.set(p.archive, await res.json());
      }
    } catch (err) {
      console.error(err);
      note.textContent = "the walk could not be unfolded just now";
      button.setAttribute("aria-expanded", "false");
      return;
    }

    const archive = archiveCache.get(p.archive);
    note.remove();
    const title = document.createElement("h2");
    title.className = "walk-chapter-title";
    title.textContent = Core.sealCaption(p);
    const journey = document.createElement("div");
    journey.className = "walk-journey walk-journey--chapter";
    chapter.append(title, journey);
    await renderJourney(journey, Core.groupRest(archive.entries || []), {
      pulsing: false, withDuck: false, ageless: true, ongoingRest: false,
    });
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    title.scrollIntoView({ block: "start", behavior: reduced ? "auto" : "smooth" });
  }

  function renderSealBook(feed) {
    const row = document.getElementById("walk-goshuin-row");
    const list = Array.isArray(feed.pilgrimages) ? feed.pilgrimages : [];
    if (!row || list.length === 0) return;

    const chapter = document.createElement("section");
    chapter.id = "walk-chapter";
    chapter.className = "walk-chapter";
    chapter.setAttribute("aria-live", "polite");
    chapter.hidden = true;
    row.after(chapter);

    for (const p of list) {
      const resting = p.route === feed.duck.route;
      const item = document.createElement(resting ? "div" : "button");
      item.className = "walk-goshuin-item";
      const caption = document.createElement("span");
      caption.className = "walk-goshuin-caption";
      caption.textContent = Core.sealCaption(p);
      item.append(buildSealSvg(Core.sealFor(p)), caption);
      if (!resting) {
        item.type = "button";
        item.setAttribute("aria-expanded", "false");
        item.setAttribute("aria-controls", "walk-chapter");
        item.addEventListener("click", () => unfoldPilgrimage(p, item, chapter));
      }
      row.append(item);
    }
  }
```

- [ ] **Step 2: Styles** — in `css/walk.css`, replace the `.walk-goshuin` rules (the "Goshuin accumulator" block) with:

```css
/* Seal book — one vermilion seal per finished pilgrimage; tap to unfold. */
.walk-goshuin-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 1.2rem 1.6rem;
  margin: 0 0 2rem;
}
.walk-goshuin-row:empty { display: none; }
.walk-goshuin-item {
  appearance: none; background: none; border: 0; padding: 0.3rem;
  display: flex; flex-direction: column; align-items: center; gap: 0.45rem;
  max-width: 11rem; color: inherit; font: inherit;
}
button.walk-goshuin-item { cursor: pointer; border-radius: 8px; }
button.walk-goshuin-item:focus-visible { outline: 1px solid var(--walk-ink-soft); outline-offset: 3px; }
.walk-goshuin {
  width: 52px; height: 52px; opacity: 0.8;
  transform: rotate(-3deg);
  filter: url(#sumi-dot-3);
  transition: transform 300ms cubic-bezier(.22,.61,.36,1), opacity 300ms ease;
}
.walk-goshuin-item:nth-child(2n) .walk-goshuin { transform: rotate(2deg); }
button.walk-goshuin-item:hover .walk-goshuin,
button.walk-goshuin-item[aria-expanded="true"] .walk-goshuin { opacity: 1; transform: rotate(0deg) scale(1.06); }
.walk-goshuin-name {
  fill: var(--walk-red-seal); text-anchor: middle; letter-spacing: 0.12em;
  font-family: var(--font-ui, "Lato"), sans-serif; text-transform: uppercase;
}
.walk-goshuin-caption {
  font-family: var(--font-display, "Cormorant Garamond"), Georgia, serif;
  font-style: italic; font-size: 0.85rem; line-height: 1.3;
  color: var(--walk-ink-softer); text-align: center;
}
.walk-chapter { margin: 0 0 3rem; }
.walk-chapter-title {
  font-family: var(--font-display, "Cormorant Garamond"), Georgia, serif;
  font-weight: 400; font-style: italic; font-size: 1.25rem;
  color: var(--walk-ink-soft); text-align: center; margin: 0 0 1rem;
}
.walk-chapter-note { text-align: center; font-style: italic; color: var(--walk-ink-softer); }
@media (prefers-reduced-motion: reduce) {
  .walk-goshuin { transition: none; }
}
```

- [ ] **Step 3: Verify against the live feed** (no `pilgrimages` yet)

Reload `http://localhost:8787/walk.html`. Expected: footer looks exactly as before (row empty, hidden); no console errors.

- [ ] **Step 4: Commit**

```bash
node js/walk-core.test.js
git add js/walk.js css/walk.css
git commit -m "feat(walk): finished pilgrimages close into seals that unfold their path"
```

---

### Task 5: Fixture feeds and the visual pass

**Files:**
- Create: `scripts/fixtures/walk/make-fixtures.mjs`, `scripts/fixtures/walk/README.md`
- Create (generated): `scripts/fixtures/walk/feed-resting-with-seal.json`, `feed-nakahechi.json`, `feed-two-seals.json`, `archive-shikoku.json`, `archive-camino.json`

**Interfaces:**
- Consumes: the live feed URL; `../open-pilgrimages/routes/kumano-kodo-nakahechi/stages.json` for the Nakahechi path.

- [ ] **Step 1: Write the generator** — `scripts/fixtures/walk/make-fixtures.mjs`

```js
// Builds preview feeds for /walk from the live duck feed, shaped like the
// engine's next feed (pilgrimages, stageNameJa, archives). Fixture copy for
// the made-up Kumano and Camino days is marked as such and never shipped.
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const LIVE = 'https://cdn.jsdelivr.net/gh/walktalkmeditate/rubberduck-walk@main/feed.json';
const BASE = '/scripts/fixtures/walk';
const write = (name, data) => writeFileSync(path.join(HERE, name), JSON.stringify(data, null, 2) + '\n');

const live = await (await fetch(LIVE)).json();
const shikokuEntries = live.entries
  .filter((e) => e.route === 'shikoku-88')
  .map((e) => (e.stageName === 'Kōya-san Okunoin' ? { ...e, stageNameJa: '高野山奥之院' } : e));

const shikoku = {
  route: 'shikoku-88', pilgrimage: 'shikoku-88', name: 'Shikoku Henro', nameJa: '四国八十八箇所',
  sealJa: '高野山', startedAt: '2026-04-22', restedAt: '2026-07-29', lastDate: '2026-12-08', km: 1200,
  path: live.routePath['shikoku-88'], entries: shikokuEntries,
};
const summary = ({ entries, path: _p, pilgrimage: _g, ...rest }, file) => ({ ...rest, archive: `${BASE}/${file}` });
write('archive-shikoku.json', shikoku);

write('feed-resting-with-seal.json', {
  ...live,
  duck: { ...live.duck, stageNameJa: '高野山奥之院' },
  entries: shikokuEntries,
  pilgrimages: [summary({ ...shikoku, lastDate: live.entries[0].date }, 'archive-shikoku.json')],
});

const naka = JSON.parse(readFileSync(path.resolve(HERE, '../../../../open-pilgrimages/routes/kumano-kodo-nakahechi/stages.json'), 'utf8'));
const points = [naka.stages[0].start, ...naka.stages.map((s) => s.end)];
const nakaPath = points.map((p) => [p.coordinates[0], p.coordinates[1]]);
const kumanoEntry = (date, i, kind, text, glyph) => ({
  date, route: 'kumano-kodo-nakahechi', stage: i + 1, stageName: points[i].name.en, stageNameJa: points[i].name.ja,
  coords: nakaPath[i], kind, glyph, paragraphs: [text], ageDays: 0,
});
const kumanoDuck = {
  route: 'kumano-kodo-nakahechi', routeName: 'Kumano Kodo (Nakahechi)', stage: 2,
  stageName: points[1].name.en, stageNameJa: points[1].name.ja, coords: nakaPath[1],
  mode: 'walking', progress: 0.4, kmFromStart: 3.6, totalKm: 36, daysOnRoute: 1,
};
const nakaFeed = {
  generatedAt: new Date().toISOString(),
  duck: kumanoDuck,
  entries: [
    kumanoEntry('2026-12-10', 1, 'offering', '(fixture) Moss on the steps. The steps keep going.', '🌿'),
    kumanoEntry('2026-12-09', 0, 'threshold', '(fixture) A small gate under cedars. No door in it.', '⛩️'),
  ],
  routePath: { 'kumano-kodo-nakahechi': nakaPath },
  pilgrimages: [summary(shikoku, 'archive-shikoku.json')],
};
write('feed-nakahechi.json', nakaFeed);

const camino = {
  route: 'camino-frances', pilgrimage: 'camino-de-santiago', name: 'Camino de Santiago',
  startedAt: '2027-02-06', restedAt: '2027-03-14', lastDate: '2027-05-05', km: 764, path: [[-1.236, 43.163], [-8.544, 42.880]],
  entries: [
    { date: '2027-03-14', route: 'camino-frances', stage: 34, stageName: 'Santiago de Compostela', coords: [-8.544, 42.88], kind: 'threshold', glyph: '🔔', paragraphs: ['(fixture) Bells. A square full of shoes.'], ageDays: 0 },
    { date: '2027-02-06', route: 'camino-frances', stage: 1, stageName: 'Saint-Jean-Pied-de-Port', coords: [-1.236, 43.163], kind: 'threshold', glyph: '🪨', paragraphs: ['(fixture) A shell on a pack. The road goes up.'], ageDays: 0 },
  ],
};
write('archive-camino.json', camino);
write('feed-two-seals.json', { ...nakaFeed, pilgrimages: [summary(shikoku, 'archive-shikoku.json'), summary(camino, 'archive-camino.json')] });
console.log('fixtures written');
```

`scripts/fixtures/walk/README.md`:

```markdown
# /walk preview feeds

Generated by `node scripts/fixtures/walk/make-fixtures.mjs` (needs network and
`../open-pilgrimages`). Open on a local server, e.g.
`http://localhost:8787/walk.html?feed=/scripts/fixtures/walk/feed-nakahechi.json`.
The `?feed=` override only works on localhost. Lines marked `(fixture)` are
placeholder copy, not the duck's.
```

- [ ] **Step 2: Generate**

Run: `node scripts/fixtures/walk/make-fixtures.mjs`
Expected: `fixtures written`; five JSON files in `scripts/fixtures/walk/`.

- [ ] **Step 3: Visual pass** (server from Task 2 still on :8787)

For each URL below, in light, dark and star modes, at 1440×900 and 390×844, `take_screenshot` and check the listed expectations:

1. `walk.html` (live feed) — identical to before this branch except the rest is one stillness card; 霊山寺 etc. still shown.
2. `walk.html?feed=/scripts/fixtures/walk/feed-resting-with-seal.json` — one 高野山 seal in the footer, **not** a button (the duck still rests there).
3. `walk.html?feed=/scripts/fixtures/walk/feed-nakahechi.json` — header "at Takahara · stage 2 of the Kumano Kodo (Nakahechi)"; stage seal 高原; background map is the Nakahechi; two cards; the 高野山 seal is a button. Tap it: "Shikoku Henro · April – December 2026" heading, the full Shikoku path unfolds with its stillness card reading "rested here from July 29 until …"; no duck marker in the chapter; tap again folds it.
4. `walk.html?feed=/scripts/fixtures/walk/feed-two-seals.json` — second seal reads CAMINO DE SANTIAGO in small caps; unfolding one folds the other.
5. Failure: in DevTools, block `archive-camino.json` (or edit the fixture's URL to a missing file), tap the Camino seal → "the walk could not be unfolded just now"; tap again retries.
6. At 390×844: step buttons and captions sit inside the column; nothing scrolls horizontally (`evaluate_script`: `document.documentElement.scrollWidth <= innerWidth`).

Fix anything that looks unfinished before committing. Safari/iOS is not covered here; say so in the PR.

- [ ] **Step 4: Commit**

```bash
git add scripts/fixtures/walk
git commit -m "test(walk): preview feeds for the seal book and the Nakahechi"
```

---

### Task 6 (gated): Drop the legacy kanji table

**Do this only after the engine branch is merged and the live feed carries `stageNameJa`.**

**Files:**
- Modify: `js/walk-core.js`, `js/walk-core.test.js`

- [ ] **Step 1: Confirm the live feed has the field**

Run: `curl -s https://cdn.jsdelivr.net/gh/walktalkmeditate/rubberduck-walk@main/feed.json | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const f=JSON.parse(s);console.log(f.duck.stageNameJa, f.entries[0].stageNameJa)})'`
Expected: two kanji strings, not `undefined`. If `undefined`, stop: the engine is not live yet.

- [ ] **Step 2: Update the test first** — in `js/walk-core.test.js` replace the two legacy assertions with:

```js
eq(C.kanjiFor({ stageName: 'Ryozen-ji' }), null, 'no table: names without stageNameJa get none');
```

Run `node js/walk-core.test.js` → expect FAIL (table still answers).

- [ ] **Step 3: Delete `LEGACY_KANJI`** and make `kanjiFor` return `entry.stageNameJa || null`. Remove the "Old feeds carry no stageNameJa" comment with it.

- [ ] **Step 4: Run tests, reload `/walk` once against the live feed, commit**

```bash
node js/walk-core.test.js
git add js/walk-core.js js/walk-core.test.js
git commit -m "refactor(walk): kanji come only from the feed now"
```
