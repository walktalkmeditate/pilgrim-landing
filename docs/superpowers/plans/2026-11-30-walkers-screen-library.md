# Walkers Story: Screen Library. Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build every phone screen the other eleven chapters need. Each one is
copied from the real iOS app (`../pilgrim-ios/Pilgrim`), traced string by
string, and visible side by side with the app's own screenshots in a gallery
page.

**Architecture:**
- Each screen is one ES module in `scripts/walkers/screens/`. It exports
  `STRINGS` (every UI string it emits) and `render(ctx, params)`, which returns
  static HTML. This is the pattern Stage 1 set with `start`, `search`,
  `intent`, `active`, `summary`, `voice`, `prompts` and `detail`.
- Variants are space-separated params, as in `screen="active meditating"`. A
  module throws `Error('<slug>: unknown <id> variant "<p>"')` for a param it
  does not know.
- Live hooks (`data-live="…"`) are optional. A new screen adds one only where
  the spec names live behaviour. Wiring those hooks into
  `js/walkers-story.js` is **Plan 3's** job: Plan 2 renders the static first
  state and nothing more.
- Content that a screen shows but the walk data lacks (a whisper's category,
  the list of shared walks, toggle states) comes from
  `walkers/_src/<slug>/screens.json`, keyed by screen id. Sarah's `search`
  entry set this pattern. Plan 2 writes test fixtures inline in the test, not
  in chapter sources.
- `scripts/walkers/screen-gallery.mjs` writes
  `docs/walkers/redesign/screen-gallery.html`. Every screen and variant
  appears in a phone frame, with the matching app screenshot beside it where
  one exists. It is a developer page: it is not in `build.mjs`'s outputs and
  is not deployed.

**Tech Stack:** Node 22 ESM, no dependencies, the repo's plain `ok()` test
harness.

**Spec:** `docs/superpowers/specs/2026-11-29-walkers-story-redesign-design.md`,
the sections "The phone" and "The screen library", and Stage 2. Plan 1
(`docs/superpowers/plans/2026-11-30-walkers-story-pilot.md`) built the engine.

## Global Constraints

- Never put new code in `css/styles.css` or `js/main.js`. Phone CSS goes in
  `css/walkers-story.css`.
- No npm dependencies, and no network access at build or page time.
- `node scripts/walkers/build.mjs --check` must stay offline and
  deterministic, and must still pass.
- Never commit with `--no-verify`. Every commit message ends with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- No chapter source changes in this plan (`walkers/_src/**` is untouched).
  Sarah's page must build byte-identical, so `build.mjs --check` stays green
  without regenerating anything.
- Never show the intention suggestion chips ("Recent", "Suggested") or the
  podcast, anywhere.
- **Every UI string a screen emits is copied verbatim from `pilgrim-ios`**,
  listed in that module's `STRINGS` and recorded in
  `docs/walkers/redesign/ui-strings.json` as
  `{"text", "file", "match"?}`. `file` is relative to `../pilgrim-ios/Pilgrim`.
  `match` is used only when the source writes the string differently (escapes,
  interpolation). `js/walkers-screens.test.js` checks every entry against the
  source file automatically.
- Strings that come from walk data (names, intentions, transcripts, place
  names) are not UI strings and are not listed.
- Never invent UI. If the app does not show something, the screen does not
  show it. If a chapter note describes something the app cannot show, write it
  down in the task report. Do not draw it.
- Phone palette (iOS dark asset catalog): parchment `#1C1914`,
  parchmentSecondary `#262118`, parchmentTertiary `#30291F`, ink `#F0EBE1`,
  stone `#B8976E`, fog `#948E88`, dawn `#D4A87A`, rust `#C47E63`, moss
  `#95A888`. These already exist as CSS variables on `.ph-scr` in
  `css/walkers-story.css`; reuse them.
- Fonts: Cormorant Garamond (display) and Lato (UI), at the sizes in
  `Pilgrim/Support Files/Constants.swift` → `Constants.Typography`, scaled the
  way the existing screens scale them.
- Reuse the existing phone classes (`.ph-sheet`, `.ph-grab`, `.ph-card`,
  `.ph-hdr`, `.ph-done`, `.ph-row`, `.ph-btn-q`, `.ph-btn-p`…) before adding
  new ones. New classes keep the `ph-` prefix.

## Review Focus

1. **An unknown variant param** (`screen="active meditatin"`). Expect a
   thrown error that names the slug, the screen and the bad param, so a typo in
   a chapter fails the build instead of silently showing the base screen.
2. **A walk with no intention, no weather, no recordings or no photos**,
   rendered on any screen that shows those things. Expect the section to be
   absent, not to read "null", "undefined" or "NaN".
3. **en-GB walks** (Grace). Expect metric units and the iOS date style for
   that locale, where the screen shows units or dates.
4. **Strings with HTML characters** in walk data (an ampersand in a place
   name or a quote in a whisper). Expect them escaped with `htmlText` or
   `htmlAttr` from `scripts/sunpath/escape.mjs`.
5. **The gallery renders every registered screen.** A screen added to
   `SCREENS` but missing from `GALLERY` fails a test, so nothing is left
   unchecked by eye.

---

## Shared reference for every task

**Existing files to read first:**
- `scripts/walkers/screens/index.mjs`: the registry (`SCREENS`,
  `renderScreens`, `journeyQuote`).
- `scripts/walkers/screens/intent.mjs`, `active.mjs`, `summary.mjs`: the module
  pattern.
- `scripts/walkers/story-cards.mjs`: `SCREEN_IDS` and `parseScreen`.
- `js/walkers-screens.test.js`: the strings guard and the per-screen
  assertions.
- `css/walkers-story.css`, the `.ph-*` rules: the phone's CSS.
- `docs/walkers/redesign/story-sarah-mockup.html`: the approved look.

**Reference screenshots** (real app, iOS):
`assets/screenshots/01_walk_start.png`, `02_active_walk.png`,
`03_meditation.png`, `04_walk_summary.png`, `05_walk_stats.png`,
`06_walk_activity.png`, `07_journal.png`, `08_goshuin.png`,
`09_settings.png`.

**Adding a screen id.** When a task adds a new id, it appends that id to
`SCREEN_IDS` in `story-cards.mjs` **in the same commit** as the module and its
registry entry. The test "every screen id has a module" enforces this.

**Test context helper.** Task 1 adds `ctxFor(slug, screens = {})` to
`js/walkers-screens.test.js`. It loads `walkers/_src/<slug>/walk.json` and
returns `{ walk, screens, prompt: 'PROMPT TEXT', imperial: walk.locale ===
'en-US', journeyQuote: reg.journeyQuote(walk) }`. Every later task uses it.

**Fixture chapters by screen:**

| Screen | Chapter |
|---|---|
| honor | john, rosa, tomas |
| seek | amara |
| meditate | maya, daniel |
| options | ben, priya, john, rosa, amara |
| summary variants | maya, ben, elijah, grace, john, amara |
| keepsake | tomas, rosa |
| share | elijah, grace |
| custom | ben, grace, walter |
| settings | sarah, daniel, maya, priya, grace, walter, tomas |

**Commit rhythm:** one commit per task, or two if the gallery entries are
separate. The pre-commit hook runs the sunpath check, `validate-metadata` and
`build.mjs --check`.

---

### Task 1: The gallery and the test context

**Files:**
- Create: `scripts/walkers/screen-gallery.mjs`
- Create (generated): `docs/walkers/redesign/screen-gallery.html`
- Modify: `js/walkers-screens.test.js`

**Interfaces:**
- Produces: `export const GALLERY` in `screen-gallery.mjs`. This is an array
  of `{ label, slug, screen, ref? }`. `screen` is the same string a chapter
  writes in `screen="…"`. `ref` is an optional repo-relative screenshot path.
- Produces: `export function renderGallery(entries, { screensFor })`, which
  returns the full HTML string. `screensFor(slug)` returns that chapter's
  screens fixture (default `{}`).
- Produces: `ctxFor(slug, screens)` in the test file.

- [ ] **Step 1: Write the failing test.** Add the following to
  `js/walkers-screens.test.js` before the summary block. Then move the existing
  `ctx` construction to use `ctxFor('sarah', screens)`.

```js
  function ctxFor(slug, scr = {}) {
    const w = JSON.parse(fs.readFileSync(path.join(ROOT, 'walkers/_src', slug, 'walk.json'), 'utf8'));
    return { walk: w, screens: scr, prompt: 'PROMPT TEXT', imperial: w.locale === 'en-US', journeyQuote: reg.journeyQuote(w) };
  }

  console.log('\n=== the gallery shows every screen ===\n');
  const gal = await import(path.join(ROOT, 'scripts/walkers/screen-gallery.mjs'));
  const inGallery = new Set(gal.GALLERY.map((g) => g.screen.split(/\s+/)[0]));
  Object.keys(reg.SCREENS).forEach((id) => ok(inGallery.has(id), id + ' appears in the gallery'));
  gal.GALLERY.forEach((g) => ok(!g.ref || fs.existsSync(path.join(ROOT, g.ref)), g.label + ': its reference screenshot exists'));
  const html = gal.renderGallery(gal.GALLERY, { screensFor: () => ({}) });
  ok((html.match(/class="ph-scr"/g) || []).length === gal.GALLERY.length, 'one phone per gallery entry');
  ok(html.includes('/css/walkers-story.css') || html.includes('walkers-story.css'), 'the gallery uses the real phone CSS');
```

- [ ] **Step 2: Run** `node js/walkers-screens.test.js`. Expect a failure:
  the module is not found.

- [ ] **Step 3: Write `scripts/walkers/screen-gallery.mjs`.**

```js
// A developer page: every phone screen and variant, beside the app's own
// screenshot where one exists. Not deployed; run by hand:
//   node scripts/walkers/screen-gallery.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { SCREENS, journeyQuote } from './screens/index.mjs';
import { phoneFrame } from './screens/phone.mjs';
import { parseScreen } from './story-cards.mjs';
import { htmlText } from '../sunpath/escape.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export const GALLERY = [
  { label: 'Start: Wander', slug: 'sarah', screen: 'start', ref: 'assets/screenshots/01_walk_start.png' },
  { label: 'Search transcriptions', slug: 'sarah', screen: 'search hands' },
  { label: 'Set Your Intention', slug: 'sarah', screen: 'intent' },
  { label: 'Active walk', slug: 'sarah', screen: 'active', ref: 'assets/screenshots/02_active_walk.png' },
  { label: 'Walk summary', slug: 'sarah', screen: 'summary', ref: 'assets/screenshots/04_walk_summary.png' },
  { label: 'Voice Recordings', slug: 'sarah', screen: 'voice' },
  { label: 'AI Prompts', slug: 'sarah', screen: 'prompts' },
  { label: 'Prompt detail', slug: 'sarah', screen: 'detail' },
];

const load = (slug, file) => {
  const f = path.join(ROOT, 'walkers/_src', slug, file);
  return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null;
};

function phone(entry, screensFor) {
  const walk = load(entry.slug, 'walk.json');
  const s = parseScreen(entry.screen);
  const ctx = { walk, screens: screensFor(entry.slug) || {}, prompt: 'Your prompt text appears here, exactly as the app writes it.', imperial: walk.locale === 'en-US', journeyQuote: journeyQuote(walk) };
  const body = SCREENS[s.id].render(ctx, s.params);
  const ref = entry.ref ? `<img class="g-ref" src="/${entry.ref}" alt="App screenshot: ${htmlText(entry.label)}">` : '<p class="g-noref">No screenshot: check in the Simulator</p>';
  return `<section class="g-item"><h2>${htmlText(entry.label)} <code>${htmlText(entry.slug)} · ${htmlText(entry.screen)}</code></h2>`
    + `<div class="g-pair"><div class="g-slot">${phoneFrame(`<div class="ph-sc is-on" data-screen="${s.key}">${body}</div>`, { clock: '9:41' })}</div>${ref}</div></section>`;
}

export function renderGallery(entries, { screensFor = () => ({}) } = {}) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Phone screen gallery</title>
<link rel="stylesheet" href="/css/styles.css"><link rel="stylesheet" href="/css/walkers-base.css"><link rel="stylesheet" href="/css/walkers-story.css">
<style>body{background:#15130F;color:#F0EBE1;padding:32px;font-family:Lato,sans-serif}.g-item{margin:0 0 56px}.g-item h2{font:600 15px Lato,sans-serif;margin:0 0 12px}.g-item code{color:#948E88;font-weight:400}
.g-pair{display:flex;gap:32px;align-items:flex-start;flex-wrap:wrap}.g-slot{position:relative;width:322px;height:690px}.g-slot .s-phone{position:relative;right:auto;top:auto;bottom:auto;transform:none;opacity:1}.g-ref{width:300px;border-radius:24px}.g-noref{color:#948E88;font-size:13px;width:300px}</style>
</head><body class="walker walker-story"><svg width="0" height="0" style="position:absolute"><defs><g id="s-base"></g><path id="s-walked" d=""></path></defs></svg>
<h1>Phone screen gallery</h1>${entries.map((e) => phone(e, screensFor)).join('\n')}</body></html>\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = path.join(ROOT, 'docs/walkers/redesign/screen-gallery.html');
  writeFileSync(out, renderGallery(GALLERY, { screensFor: (slug) => load(slug, 'screens.json') || {} }));
  console.log('wrote', path.relative(ROOT, out));
}
```

- [ ] **Step 4: Run the test** and expect it to pass. Then run
  `node scripts/walkers/screen-gallery.mjs`. Serve the repo root
  (`python3 -m http.server 8766`), open
  `http://localhost:8766/docs/walkers/redesign/screen-gallery.html` and check
  that each phone looks like the matching phone on `/walkers/sarah/`. If the
  `.s-phone` rules depend on stage-only ancestors, override only in the
  gallery's inline `<style>`, never in `walkers-story.css`.

- [ ] **Step 5: Commit** the script, the generated HTML and the test:
  `feat(walkers): a phone screen gallery beside the app's own screenshots`.

---

### Task 2: The walk screen's variants and Walk Options

**Files:**
- Modify: `scripts/walkers/screens/active.mjs`
- Create: `scripts/walkers/screens/options.mjs`
- Modify: `scripts/walkers/screens/index.mjs`, `scripts/walkers/story-cards.mjs`
  (add `options` to `SCREEN_IDS`), `scripts/walkers/screen-gallery.mjs`,
  `docs/walkers/redesign/ui-strings.json`, `css/walkers-story.css`,
  `js/walkers-screens.test.js`

**iOS sources to read:**
- `Scenes/ActiveWalk/WalkStatsSheet.swift`
- `ActiveWalkView.swift`, `ActiveWalkSubviews.swift`
- `ActiveWalkView+Honor.swift`, `ActiveWalkViewModel+Honor.swift`
- `ActiveWalkViewModel+Seek.swift`
- `TurningRitualCard.swift`
- `WalkOptionsSheet.swift`, `WhisperPlacementSheet.swift`,
  `StonePlacementSheet.swift`, `WaypointMarkingSheet.swift`

**Variants:**
- `active` (no params) must render exactly as today. Sarah's page must not
  change.
- `active meditating`: the sheet in its meditating state, as the app shows it
  while a meditation runs.
- `active honor`: the honor companion. Use whatever the app puts on the walk
  screen for an Honor walk (the companion light and the way's title from
  `walk.honor.wayTitle`, or the stage label for a pilgrimage).
- `active seek`: the walk screen during Seek, as the app draws it.
- `active kanji`: the faint turning kanji the app shows on a turning day
  (Amara's equinox, Walter's solstice). Take the kanji and its line from
  `TurningRitualCard.swift` and the turning model, keyed by
  `walk.celestial`. If you cannot tell which turning a walk falls on from its
  data, ask in your report; do not guess.
- Params combine: `active seek kanji` is valid.
- `options`: the Walk Options sheet over the dimmed walk screen, listing what
  the app lists, including the Traces rows (Leave a Whisper, Place a Stone,
  with their unlock times) and Drop Waypoint.
- `options whisper`, `options stone new`, `options stone add`,
  `options waypoint`: the placement sheets. "Start a new cairn here" and "Add
  your stone to this cairn" are the two stone states. The waypoint sheet's
  selected label comes from the chapter's `screens.json` as
  `{"options": {"waypoint": "Grateful"}}`; in the test, pass it inline.
- `options seek-anew`: the Seek row in Walk Options (Amara's "Options → Seek →
  Seek Anew").

- [ ] **Step 1: Write the failing tests** in `js/walkers-screens.test.js`:

```js
  console.log('\n=== walk screen variants and options ===\n');
  const A = (slug, p, scr) => reg.SCREENS.active.render(ctxFor(slug, scr), p);
  ok(A('sarah', []) === reg.SCREENS.active.render(ctx, []), 'active with no params is unchanged');
  ok(A('maya', ['meditating']) !== A('maya', []), 'active meditating differs from the plain walk screen');
  ok(A('john', ['honor']).includes('Bluebells'), 'active honor names the way being walked');
  ok(A('amara', ['seek', 'kanji']) !== A('amara', ['seek']), 'kanji adds to seek');
  let bad = ''; try { A('sarah', ['meditatin']); } catch (e) { bad = e.message; }
  ok(/sarah/.test(bad) && /active/.test(bad) && /meditatin/.test(bad), 'an unknown active variant throws, naming slug, screen and param');
  const O = (slug, p, scr) => reg.SCREENS.options.render(ctxFor(slug, scr), p);
  ok(O('ben', []).includes('Leave a Whisper') && O('ben', []).includes('Place a Stone'), 'options lists the traces');
  ok(O('rosa', ['stone', 'new']).includes('Start a new cairn here'), 'stone: new cairn');
  ok(O('ben', ['stone', 'add']).includes('Add your stone to this cairn'), 'stone: add to a cairn');
  ok(O('rosa', ['waypoint'], { options: { waypoint: 'Grateful' } }).includes('Grateful'), 'waypoint shows the chosen label');
  ok(/Seek Anew/.test(O('amara', ['seek-anew'])), 'options seek-anew');
```

  Adjust a string assertion only if the iOS source spells it differently. If
  you do, quote the Swift line in your report.

- [ ] **Step 2: Run them and see them fail.**
- [ ] **Step 3: Implement.** Read the Swift first, then write markup that
  copies its layout. Add every string to `STRINGS` and `ui-strings.json`. Add
  gallery entries for each variant, with `ref: 'assets/screenshots/02_active_walk.png'`
  on the plain `active` entry and `03_meditation.png` on `active meditating` if
  that screenshot shows the walk screen. Add an `options` entry to
  `SCREEN_IDS`.
- [ ] **Step 4: Run** `node js/walkers-screens.test.js`, every other test, and
  `node scripts/walkers/build.mjs --check`. All must pass. Regenerate the
  gallery and look at each new phone beside its Swift layout.
- [ ] **Step 5: Commit:**
  `feat(walkers): walk screen variants and Walk Options, from the app`.

---

### Task 3: Meditation

**Files:**
- Create: `scripts/walkers/screens/meditate.mjs`
- Modify: index, `SCREEN_IDS` (add `meditate`), gallery, `ui-strings.json`,
  CSS, test

**iOS sources to read:** `Scenes/ActiveWalk/MeditationView.swift`, and
whatever it presents for Meditation Options (search for "BREATH RHYTHM" and
"VOICE GUIDE" under `Pilgrim/`).

**Variants:**
- `meditate`: the orb, the timer and Done, as `03_meditation.png` shows.
- `meditate options`: the Meditation Options sheet with its BREATH RHYTHM
  and VOICE GUIDE sections.
- `meditate options rhythm:<name>` and `meditate options voice:<name>`: the
  same sheet with that row selected. Names are the app's option names,
  lowercased and hyphenated (Daniel uses `rhythm:none`, Maya uses
  `voice:off`). An unknown name throws.

- [ ] **Step 1: Failing tests:**

```js
  console.log('\n=== meditation ===\n');
  const M = (slug, p) => reg.SCREENS.meditate.render(ctxFor(slug), p);
  ok(/Done/.test(M('maya', [])), 'the meditation screen has Done');
  ok(/BREATH RHYTHM/.test(M('maya', ['options'])) && /VOICE GUIDE/.test(M('maya', ['options'])), 'Meditation Options sections');
  ok(M('daniel', ['options', 'rhythm:none']) !== M('daniel', ['options']), 'a selected rhythm changes the sheet');
  let bad = ''; try { M('maya', ['options', 'rhythm:nope']); } catch (e) { bad = e.message; }
  ok(/nope/.test(bad), 'an unknown rhythm throws');
```

- [ ] **Step 2: Run them and see them fail.**
- [ ] **Step 3: Implement**, with gallery entries
  (`ref: 'assets/screenshots/03_meditation.png'` on `meditate`).
- [ ] **Step 4: Run** all tests and `--check`.
- [ ] **Step 5: Commit:** `feat(walkers): the meditation screen and its options`.

---

### Task 4: Honor and Seek

**Files:**
- Create: `scripts/walkers/screens/honor.mjs`, `scripts/walkers/screens/seek.mjs`
- Modify: index, `SCREEN_IDS` (add `honor` and `seek`), gallery,
  `ui-strings.json`, CSS, test

**iOS sources to read:**
- `Scenes/Honor/HonorOverviewView.swift`, `HonorWaysSheet.swift`,
  `PilgrimageCatalogView.swift`, `PilgrimageRouteView.swift`,
  `PilgrimageMapsRow.swift`, `StageMorningCard.swift`,
  `WayMomentHeader.swift`, `WayMomentPreview.swift`
- `Scenes/ActiveWalk/SeekDurationView.swift`, `SeekGatewayView.swift`,
  `SeekSetupFlowModifier.swift`
- `Models/Walk/WalkMode.swift`

**Variants:**
- `honor`: Honor's chooser ("Choose a way"), with its three ways: shared with
  you, one of your own walks again, a pilgrimage.
- `honor shared`: the "Shared with you" list. It shows the walk named by
  `walk.honor.wayTitle`.
- `honor mine`: walk one of yours again.
- `honor pilgrimage`: the pilgrimage catalog, or the route page if
  `walk.honor.routeName` is set (Tomás: Camino Francés, with "Save maps for
  the way").
- `honor morning`: the stage's morning card, with its weather line. Weather
  text comes from `walk.weather`, formatted the way `StageMorningCard.swift`
  formats it.
- `seek duration`: "How long do you have?" and its choices.
- `seek map`: the Seek map with its clearings. Draw the clearings from
  `walk.seek.arrivals` over `#s-base`, the way the active screen draws the
  mini-map.

- [ ] **Step 1: Failing tests:**

```js
  console.log('\n=== honor and seek ===\n');
  const H = (slug, p) => reg.SCREENS.honor.render(ctxFor(slug), p);
  const S = (slug, p) => reg.SCREENS.seek.render(ctxFor(slug), p);
  ok(H('john', ['shared']).includes('Bluebells'), 'shared with you lists her walk');
  ok(H('tomas', ['pilgrimage']).includes('Camino Francés'), 'the pilgrimage route by name');
  ok(H('tomas', ['morning']).length > 0, 'the morning card renders');
  ok(/How long do you have\?/.test(S('amara', ['duration'])), 'seek asks how long');
  ok(S('amara', ['map']).includes('#s-base'), 'the seek map draws over the real streets');
  let bad = ''; try { H('john', ['nope']); } catch (e) { bad = e.message; }
  ok(/john/.test(bad) && /honor/.test(bad), 'an unknown honor variant throws');
```

  If `walk.honor.routeName` is null for Tomás, read his `walk.json` and use
  the field that names the route. Quote it in your report.

- [ ] **Steps 2–5:** Same as Task 3. Commit:
  `feat(walkers): Honor's ways and Seek's question, from the app`.

---

### Task 5: Summary variants and keepsakes

**Files:**
- Modify: `scripts/walkers/screens/summary.mjs`
- Create: `scripts/walkers/screens/keepsake.mjs`
- Modify: index, `SCREEN_IDS` (add `keepsake`), gallery, `ui-strings.json`,
  CSS, test

**iOS sources to read:**
- `Scenes/WalkSummary/WalkSummaryView.swift` (search the folder; it may be
  split into extensions), `ActivityInsightsView.swift`,
  `HonorSummarySection.swift`, `SeekSummarySection.swift`,
  `ElevationProfileView.swift`, `Reliquary/`
- `Scenes/WalkShare/ShareStatusSection.swift`
- `Scenes/SealReveal/SealRevealView.swift`
- `Scenes/Goshuin/GoshuinView.swift`, `GoshuinPageView.swift`,
  `GoshuinFAB.swift`
- `assets/screenshots/04_walk_summary.png`, `05_walk_stats.png`,
  `06_walk_activity.png`, `08_goshuin.png`

**Variants:**
- `summary` (no params) is unchanged, so Sarah's page stays byte-identical.
- `summary insights`: the insights section (`ActivityInsightsView`).
- `summary mark`: "Mark this walk" and its choices (Ben, Elijah).
- `summary reliquary`: the Reliquary with the walk's photos from
  `walk.photos`, and the long-press pin action (Grace).
- `summary honor`: "in their steps" and "they arrived N minutes after you"
  (John), from `HonorSummarySection.swift`, with N taken from the walk data.
- `summary seek`: the Seek section (Amara).
- `summary shared`: after sharing, the share status section (Elijah).
- `summary elevation`: scrolled to the elevation profile (Elijah).
- `keepsake etegami`: the etegami postcard and "Share as postcard" (Tomás).
- `keepsake goshuin`: the seal book (`08_goshuin.png`). `keepsake goshuin
  ringed` shows a ringed seal (Rosa).

- [ ] **Step 1: Failing tests:**

```js
  console.log('\n=== summary variants and keepsakes ===\n');
  const U = (slug, p) => reg.SCREENS.summary.render(ctxFor(slug), p);
  const K = (slug, p) => reg.SCREENS.keepsake.render(ctxFor(slug), p);
  ok(U('sarah', []) === reg.SCREENS.summary.render(ctx, []), 'summary with no params is unchanged');
  ok(/in their steps/.test(U('john', ['honor'])), 'honor summary: in their steps');
  ok(/after you/.test(U('john', ['honor'])), 'honor summary: they arrived after you');
  ok(/Mark this walk/.test(U('ben', ['mark'])), 'mark this walk');
  ok(U('grace', ['reliquary']).length > U('grace', []).length, 'the reliquary adds to the summary');
  ok(!/undefined|NaN|null/.test(U('maya', ['insights'])), 'insights never prints undefined, NaN or null');
  ok(/Share as postcard/.test(K('tomas', ['etegami'])), 'etegami: Share as postcard');
  ok(K('rosa', ['goshuin', 'ringed']) !== K('rosa', ['goshuin']), 'a ringed seal differs');
```

- [ ] **Steps 2–5:** Same as Task 3. Commit:
  `feat(walkers): summary sections, the etegami and the seal book, from the app`.

---

### Task 6: Share Journey and Create Your Own

**Files:**
- Create: `scripts/walkers/screens/share.mjs`, `scripts/walkers/screens/custom.mjs`
- Modify: index, `SCREEN_IDS` (add `share` and `custom`), gallery,
  `ui-strings.json`, CSS, test

**iOS sources to read:**
- `Scenes/WalkShare/WalkShareView.swift`, `InteractiveShareSection.swift`,
  `WalkSharePreviewView.swift`, `RouteShapeView.swift`,
  `WalkShareViewModel.swift`
- `Scenes/Prompts/CustomPromptEditorView.swift`,
  `Models/…/PromptStyle.swift` (search for it)

**Variants:**
- `share`: Share Journey.
- `share interactive`: "Walk with me" with Interactive chosen, and how long it
  lasts. "This walk lives for 1 cycle" is the 365-day choice.
- `share trim`: Trim start & end.
- `custom`: the Create Your Own editor, empty, with its placeholder and its
  limits (custom styles max out at 3).
- `custom filled`: the editor filled with the chapter's custom style, read
  from `screens.json` as `{"custom": {"title": "…", "instruction": "…"}}`.
  Pass it inline in the test.

- [ ] **Step 1: Failing tests:**

```js
  console.log('\n=== share and custom ===\n');
  const SH = (slug, p) => reg.SCREENS.share.render(ctxFor(slug), p);
  const C = (slug, p, scr) => reg.SCREENS.custom.render(ctxFor(slug, scr), p);
  ok(/Walk with me/.test(SH('grace', ['interactive'])), 'share: Walk with me');
  ok(SH('grace', ['trim']) !== SH('grace', ['interactive']), 'trim is its own state');
  ok(C('ben', ['filled'], { custom: { title: 'Step Nine', instruction: 'Ask me who I owe.' } }).includes('Ask me who I owe.'), 'custom filled shows the instruction');
  ok(!C('ben', []).includes('undefined'), 'custom empty has no undefined');
  let threw = false; try { C('ben', ['filled']); } catch (e) { threw = /custom/.test(e.message); }
  ok(threw, 'custom filled with no screens.json entry throws, naming the screen');
```

- [ ] **Steps 2–5:** Same as Task 3. Commit:
  `feat(walkers): Share Journey and Create Your Own, from the app`.

---

### Task 7: Settings

**Files:**
- Create: `scripts/walkers/screens/settings.mjs`
- Modify: index, `SCREEN_IDS` (add `settings`), gallery, `ui-strings.json`,
  CSS, test

**iOS sources to read:**
- `Scenes/Settings/SettingsView.swift`, `SettingsCards/`,
  `SoundSettingsView.swift`, `VoiceGuideSettingsView.swift`,
  `AppearanceView.swift`, `DataSettingsView.swift`,
  `RecordingsListView.swift`, `JourneyViewerView.swift`
- `assets/screenshots/09_settings.png`

**Shape:** `settings <section>:<row>`. The module holds one table, copied
from the Swift, of the settings the chapters visit:

| Chapter note | Param |
|---|---|
| Settings → Voice → Dynamic Voice (Sarah) | `voice:dynamic-voice` |
| Settings → Voice → Thought Threads (Sarah) | `voice:thought-threads` |
| Settings → Voice → Auto-transcribe (Priya) | `voice:auto-transcribe` |
| Settings → Voice → Voice Guide → Guide Packs (Maya) | `voice-guide:guide-packs` |
| Settings → Practice → Celestial awareness (Daniel) | `practice:celestial-awareness` |
| Settings → Practice → Auto-play nearby whispers (Daniel) | `practice:auto-play-whispers` |
| Settings → Practice → Gather walk photos (Grace) | `practice:gather-photos` |
| Settings → Practice → Begin with intention (Tomás) | `practice:begin-with-intention` |
| Settings → Atmosphere → Appearance → Constellation (Daniel) | `appearance:constellation` |
| Settings → Atmosphere → Bells & Soundscapes → Soundscape / Meditation (Daniel, Maya) | `sounds:soundscape`, `sounds:meditation` |
| Settings → Data → Export & Import → View My Journey / Export My Data (Walter) | `data:view-journey`, `data:export` |
| Settings, at the top (Rosa) | `settings` with no params: the top of Settings, as `09_settings.png` shows |

Each param renders the section the app shows, with its header, its real rows
in the app's order, and the named row highlighted (a soft dawn wash, the same
treatment `.ph-pr.is-sel` uses). Use toggle states the app would plausibly
show; where the chapter says a toggle is on, render it on. Toggle states come
from `screens.json` as `{"settings": {"<row>": true}}` when a chapter needs
something other than the app's default. The default is the `@AppStorage`
default in the Swift.

- [ ] **Step 1: Failing tests:**

```js
  console.log('\n=== settings ===\n');
  const T = (slug, p) => reg.SCREENS.settings.render(ctxFor(slug), p);
  ok(/Dynamic Voice/.test(T('sarah', ['voice:dynamic-voice'])), 'voice: Dynamic Voice');
  ok(/is-sel/.test(T('sarah', ['voice:dynamic-voice'])), 'the named row is highlighted');
  ok(/Celestial/.test(T('daniel', ['practice:celestial-awareness'])), 'practice: celestial awareness');
  ok(T('rosa', []).length > 0, 'the top of Settings renders');
  ['voice:dynamic-voice', 'voice:thought-threads', 'voice:auto-transcribe', 'voice-guide:guide-packs', 'practice:celestial-awareness', 'practice:auto-play-whispers', 'practice:gather-photos', 'practice:begin-with-intention', 'appearance:constellation', 'sounds:soundscape', 'sounds:meditation', 'data:view-journey', 'data:export']
    .forEach((p) => { let e = null; try { T('sarah', [p]); } catch (x) { e = x; } ok(!e, 'settings ' + p + ' renders'); });
  let bad = ''; try { T('sarah', ['voice:nope']); } catch (e) { bad = e.message; }
  ok(/voice:nope/.test(bad), 'an unknown settings row throws');
```

- [ ] **Steps 2–5:** Same as Task 3, with
  `ref: 'assets/screenshots/09_settings.png'` on the top-of-Settings entry.
  Commit: `feat(walkers): Settings, row by row, from the app`.

---

### Task 8: Visual check against the app

**Files:**
- Modify: whichever screen modules and CSS rules the check shows are wrong
- Create: `docs/walkers/redesign/screen-check.md`

- [ ] **Step 1:** Regenerate the gallery and screenshot it in headless Chrome
  at 1400 px wide (`/Applications/Google Chrome.app/Contents/MacOS/Google
  Chrome --headless=new --screenshot=… --window-size=1400,…`, or the
  DevTools protocol).
- [ ] **Step 2:** For each gallery entry with a `ref`, compare the phone and
  the screenshot. Check layout order, spacing rhythm, type sizes and weights,
  colours and copy. Fix every difference you can see that the phone frame's
  smaller scale does not explain.
- [ ] **Step 3:** For each entry without a `ref`, re-read its Swift view and
  compare the structure (order of elements, which font each uses, which
  colour token). Fix differences.
- [ ] **Step 4:** Write `docs/walkers/redesign/screen-check.md`. It has one
  table row per gallery entry: the screen, how it was checked (screenshot or
  Swift), what was fixed, and "Simulator check: pending" for each entry
  without a screenshot. The spec requires a Simulator check before merge; that
  happens in Stage 5 with the user.
- [ ] **Step 5:** Run all tests and `--check`. Commit:
  `fix(walkers): phone screens checked against the app`.
