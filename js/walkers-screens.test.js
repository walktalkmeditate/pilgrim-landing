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
      if (entry && entry.file && fs.existsSync(IOS)) {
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

  console.log('\n=== walk screen variants and options ===\n');
  const A = (slug, p, scr) => reg.SCREENS.active.render(ctxFor(slug, scr), p);
  ok(A('sarah', []) === reg.SCREENS.active.render(ctx, []), 'active with no params is unchanged');
  ok(A('maya', ['meditating']) !== A('maya', []), 'active meditating differs from the plain walk screen');
  ok(/ph-medcol is-act/.test(A('maya', ['meditating'])) && !/ph-walkcol is-act/.test(A('maya', ['meditating'])), 'meditating: the Meditate column is the active one');
  ok(A('john', ['honor']).includes('Bluebells'), 'active honor names the way being walked');
  ok(A('john', ['honor']).includes('Remaining') && A('john', ['honor']).includes('you walked their way'), 'honor: the third stat is Remaining, the arrival card says the way was walked');
  ok(A('tomas', ['honor']).includes('stage 33 of 33') && A('tomas', ['honor']).includes('you walked the stage'), 'honor on a pilgrimage stage: the stage label, not a way title');
  ok(A('amara', ['seek']).includes('Seeking under shifting skies'), 'seek: the greeting for her weather');
  ok(A('amara', ['seek', 'kanji']) !== A('amara', ['seek']), 'kanji adds to seek');
  ok(A('amara', ['kanji']).includes('秋分') && A('walter', ['kanji']).includes('冬至'), 'kanji: the turning of the walk\'s own day');
  let bad = ''; try { A('maya', ['kanji']); } catch (e) { bad = e.message; }
  ok(/maya/.test(bad) && /kanji/.test(bad), 'kanji on a day that is no turning throws');
  bad = ''; try { A('sarah', ['meditatin']); } catch (e) { bad = e.message; }
  ok(/sarah/.test(bad) && /active/.test(bad) && /meditatin/.test(bad), 'an unknown active variant throws, naming slug, screen and param');
  const O = (slug, p, scr) => reg.SCREENS.options.render(ctxFor(slug, scr), p);
  ok(O('ben', []).includes('Leave a Whisper') && O('ben', []).includes('Place a Stone'), 'options lists the traces');
  ok(O('ben', []).includes('Unlocks at 7 min') && O('ben', []).includes('Unlocks at 12 min') && O('ben', []).includes('Drop Waypoint'), 'options: unlock times and Drop Waypoint');
  ok(!O('ben', []).includes('Seek Anew'), 'a wander walk has no Seek section');
  ok(O('rosa', ['stone', 'new']).includes('Start a new cairn here'), 'stone: new cairn');
  ok(O('ben', ['stone', 'add']).includes('Add your stone to this cairn'), 'stone: add to a cairn');
  ok(O('ben', ['whisper']).includes('Choose an energy') && O('ben', ['whisper']).includes('Stillness'), 'whisper: the energies to choose from');
  ok(O('rosa', ['waypoint'], { options: { waypoint: 'Grateful' } }).includes('Grateful'), 'waypoint shows the chosen label');
  ok(/ph-chip is-sel[^>]*>(?:(?!<\/div>).)*Grateful/.test(O('rosa', ['waypoint'], { options: { waypoint: 'Grateful' } })) && !/is-sel/.test(O('rosa', ['waypoint'])), 'waypoint: only the chosen chip is selected');
  ok(/Seek Anew/.test(O('amara', ['seek-anew'])) && /Sonar/.test(O('amara', ['seek-anew'])), 'options seek-anew');
  bad = ''; try { O('ben', ['stone', 'nope']); } catch (e) { bad = e.message; }
  ok(/ben/.test(bad) && /options/.test(bad) && /nope/.test(bad), 'an unknown options variant throws, naming slug, screen and param');
  bad = ''; try { O('ben', ['seek-anew']); } catch (e) { bad = e.message; }
  ok(/ben/.test(bad) && /seek-anew/.test(bad), 'seek-anew on a walk that is not a Seek throws');

  console.log('\n=== meditation ===\n');
  const M = (slug, p) => reg.SCREENS.meditate.render(ctxFor(slug), p);
  ok(/Done/.test(M('maya', [])), 'the meditation screen has Done');
  ok(/♪ Silence/.test(M('maya', [])) && /0:00/.test(M('maya', [])), 'the meditation screen: timer and soundscape label');
  ok(/BREATH RHYTHM/.test(M('maya', ['options'])) && /VOICE GUIDE/.test(M('maya', ['options'])), 'Meditation Options sections');
  ok(/Meditation Options/.test(M('maya', ['options'])) && /Meditate in silence/.test(M('maya', ['options'])), 'Meditation Options title and the Off guide');
  ok(M('daniel', ['options', 'rhythm:none']) !== M('daniel', ['options']), 'a selected rhythm changes the sheet');
  ok(/is-sel[^>]*>(?:(?!<\/div>).)*Box/.test(M('maya', ['options', 'rhythm:box'])) && (M('maya', ['options', 'rhythm:box']).match(/ph-mrow is-sel/g) || []).length === 2, 'rhythm:box selects Box, with Off still the guide');
  ok(/Calm[\s\S]*is-sel|is-sel[\s\S]*Calm/.test(M('maya', ['options'])), 'Calm is the default rhythm');
  ok(/ph-mrow is-sel[^>]*>(?:(?!<\/div>).)*Breeze/.test(M('maya', ['options', 'voice:breeze'])), 'voice:breeze selects Breeze');
  ok(['Breeze', 'Drift', 'Dusk', 'Ember', 'River', 'Sage', 'Stone'].every((n) => M('maya', ['options']).includes('>' + n)) && /Not downloaded/.test(M('maya', ['options'])), 'all seven voice guides, the unfetched ones marked Not downloaded');
  bad = ''; try { M('maya', ['options', 'voice:sage']); } catch (e) { bad = e.message; }
  ok(/maya/.test(bad) && /not downloaded/.test(bad), 'a pack that is not downloaded cannot be selected');
  ok(/is-scrolled/.test(M('maya', ['options', 'rhythm:box'])) && !/is-scrolled/.test(M('maya', ['options'])), 'a chosen rhythm scrolls the list to it, as the ScrollView would')
  ok(/ph-mmore/.test(M('maya', [])), 'the ellipsis under the orb');
  ok(/Deep calm/.test(M('maya', ['options', 'rhythm:deep-calm'])), 'hyphenated rhythm names');
  bad = ''; try { M('maya', ['options', 'rhythm:nope']); } catch (e) { bad = e.message; }
  ok(/maya/.test(bad) && /nope/.test(bad), 'an unknown rhythm throws');
  bad = ''; try { M('maya', ['options', 'voice:nope']); } catch (e) { bad = e.message; }
  ok(/nope/.test(bad), 'an unknown voice throws');
  bad = ''; try { M('maya', ['rhythm:box']); } catch (e) { bad = e.message; }
  ok(/rhythm:box/.test(bad), 'rhythm without options throws');

  console.log('\n=== honor and seek ===\n');
  const H = (slug, p) => reg.SCREENS.honor.render(ctxFor(slug), p);
  const S = (slug, p) => reg.SCREENS.seek.render(ctxFor(slug), p);
  const throwsWith = (fn) => { try { fn(); } catch (e) { return e.message; } return ''; };
  ok(['Choose a way', 'Shared with you', 'Walk one of yours again', 'Walk a pilgrimage', 'paste a walk link'].every((t) => H('john', []).includes(t)), 'the chooser lists its ways');
  ok(H('john', ['shared']).includes('Bluebells'), 'shared with you lists her walk');
  ok(!H('tomas', []).includes('Bluebells') && H('tomas', []).includes('no ways yet'), 'a walker with no shared way sees the empty line');
  ok(/shared/.test(throwsWith(() => H('tomas', ['shared']))), 'shared needs a walk that chose a shared way');
  ok(H('rosa', ['mine']).includes('for the dog') && H('rosa', ['mine']).includes('Walk again'), 'walk again lists the walk by its own title');
  ok(/mode-honor-again/.test(throwsWith(() => H('john', ['mine']))), 'mine needs a walk that chose one of its own');
  ok(H('tomas', ['pilgrimage']).includes('Camino de Santiago (Frances)'), 'the pilgrimage route by the name the app shows');
  ok(H('tomas', ['pilgrimage']).includes('Save maps for the way · ~248 MB'), 'the route page offers to save maps');
  ok(H('tomas', ['pilgrimage']).includes('15.04 mi · 4,655.51 ft up · 7 to 9 hours · hard'), 'a stage line in the walker\'s own units');
  ok(H('tomas', ['pilgrimage']).includes('few places marked yet') && H('tomas', ['pilgrimage']).includes('start with stage 1'), 'the route page notes sparse coverage and the next stage');
  ok(H('john', ['pilgrimage']).includes('Gudbrandsdalsleden') && !H('john', ['pilgrimage']).includes('Save maps'), 'without a route the pilgrimage is the catalog');
  ok(H('tomas', ['morning']).includes('Arrival') && H('tomas', ['morning']).includes('foggy, 52°F') && H('tomas', ['morning']).includes('maps saved for today') && H('tomas', ['morning']).includes('>walk<'), 'the morning card with its weather line');
  ok(H('tomas', ['morning']).includes('12.05 mi · 1,043.31 ft up · 5 to 6 hours · moderate'), 'the morning card facts line');
  ok(/morning/.test(throwsWith(() => H('john', ['morning']))), 'morning needs a pilgrimage stage');
  ok(/How long do you have\?/.test(S('amara', ['duration'])), 'seek asks how long');
  ok(['30 minutes', '1 hour', '2 hours', '3 hours', 'Begin', 'Cancel', 'Never trespass'].every((t) => S('amara', ['duration']).includes(t)), 'seek lists the four lengths and the first-seek line');
  ok((S('amara', ['duration']).match(/ph-dur is-sel/g) || []).length === 1, 'one length is chosen');
  ok(S('amara', ['map']).includes('#s-base'), 'the seek map draws over the real streets');
  ok((S('amara', ['map']).match(/class="ph-clearing"/g) || []).length === 2, 'one clearing for each arrival');
  ok(/needs walk\.seek/.test(throwsWith(() => S('john', ['map']))), 'seek needs a Seek walk');
  bad = throwsWith(() => H('john', ['nope']));
  ok(/john/.test(bad) && /honor/.test(bad) && /nope/.test(bad), 'an unknown honor variant throws');
  ok(/amara/.test(throwsWith(() => S('amara', ['nope']))) && /seek/.test(throwsWith(() => S('amara', ['nope']))), 'an unknown seek variant throws');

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
