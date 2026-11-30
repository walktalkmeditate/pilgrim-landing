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
  function ctxFor(slug, scr = {}) {
    const w = JSON.parse(fs.readFileSync(path.join(ROOT, 'walkers/_src', slug, 'walk.json'), 'utf8'));
    return { walk: w, screens: scr, prompt: 'PROMPT TEXT', imperial: w.locale === 'en-US', journeyQuote: reg.journeyQuote(w) };
  }
  const ctx = ctxFor('sarah', screens);

  console.log('\n=== every screen id has a module ===\n');
  SCREEN_IDS.filter((id) => id !== 'none').forEach((id) => ok(reg.SCREENS[id] && typeof reg.SCREENS[id].render === 'function', id + ' renders'));

  console.log('\n=== strings are the app\'s ===\n');
  Object.entries({ ...reg.SCREENS, journeyQuote: { STRINGS: reg.STRINGS } }).forEach(([id, mod]) => {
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
  const longCtx = { ...ctx, walk: { ...walk, recordings: [{ ...walk.recordings[0], seconds: 62 }] } };
  ok(reg.SCREENS.voice.render(longCtx, []).includes('>1:02<'), 'a 62-second recording reads 1:02, not 0:62');
  ok(r('prompts').includes('class="ph-pr is-sel"') && /is-sel[\s\S]*Creative/.test(r('prompts')), 'Creative is the chosen style');
  ok(r('detail').includes('PROMPT TEXT') && !/<h3/.test(r('detail')), 'the prompt, with no style title above it');
  ok(r('detail').includes('Paste in your favorite AI'), 'the AI links line');
  ok(reg.journeyQuote({ ...walk, durations: { walk: 100, talk: 0, meditate: 0 }, distance: 3000 }) === 'Every step, a small arrival.', 'journey quote: > 1 km, no talk');
  ok(reg.journeyQuote({ ...walk, durations: { walk: 100, talk: 5, meditate: 60 } }) === 'You walked, spoke your mind, and found stillness.', 'journey quote: talk and stillness');

  const fx = { ...ctx, screens: { search: { 'a.b': [{ date: 'd', place: 'p', length: '0:01', text: 'axb and a.b & a.b' }], 'x(': [{ date: 'd', place: 'p', length: '0:01', text: 'x( ok' }] } } };
  const lit = reg.SCREENS.search.render(fx, ['a.b']);
  ok(lit.includes('<mark>a.b</mark> &amp; <mark>a.b</mark>') && !lit.includes('<mark>axb'), 'search: "a.b" highlights only the literal');
  let threw = false; try { reg.SCREENS.search.render(fx, ['x(']); } catch (e) { threw = true; }
  ok(!threw, 'search: a query with ( does not throw');

  console.log('\n=== the gallery shows every screen ===\n');
  const gal = await import(path.join(ROOT, 'scripts/walkers/screen-gallery.mjs'));
  const inGallery = new Set(gal.GALLERY.map((g) => g.screen.split(/\s+/)[0]));
  Object.keys(reg.SCREENS).forEach((id) => ok(inGallery.has(id), id + ' appears in the gallery'));
  gal.GALLERY.forEach((g) => ok(!g.ref || fs.existsSync(path.join(ROOT, g.ref)), g.label + ': its reference screenshot exists'));
  const html = gal.renderGallery(gal.GALLERY, { screensFor: () => ({}) });
  ok((html.match(/class="ph-scr"/g) || []).length === gal.GALLERY.length, 'one phone per gallery entry');
  ok(html.includes('/css/walkers-story.css') || html.includes('walkers-story.css'), 'the gallery uses the real phone CSS');

  console.log(`\npassed: ${passed}\nfailed: ${failed}`);
  if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
  process.exit(failed ? 1 : 0);
})();
