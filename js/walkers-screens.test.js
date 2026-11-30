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
  ok(!A('amara', ['seek']).includes('Seeking under shifting skies') && /ph-fog/.test(A('amara', ['seek'])), 'seek: fog and crescent, no greeting (it clears after 3.5 s)');
  ok(A('amara', ['seek', 'greeting']).includes('Seeking under shifting skies'), 'seek greeting: the greeting for her weather');
  ok(A('ben', ['greeting']).includes('Snow on the path') && !A('ben', ['greeting']).includes('Snow over the hidden way'), 'greeting on a Wander walk: the walk greeting for its weather (ActiveWalkView.triggerWeatherGreeting)');
  ok(A('priya', ['greeting']).includes('Soft light on the path'), 'greeting: overcast reads "Soft light on the path"');
  ok(!A('ben', []).includes('Snow on the path'), 'no greeting without the greeting variant');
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
  ok(O('ben', ['whisper']).includes('>Play<') || /Play/.test(O('ben', ['whisper'])), 'whisper: Play is offered, as the live manifest has play whispers');
  ok(/ph-en is-sel[^>]*>(?:(?!<\/div>).)*Courage/.test(O('ben', ['whisper'])) && (O('ben', ['whisper']).match(/ph-en is-sel/g) || []).length === 1, 'whisper: the energy of the walk\'s placed whisper is the one selected');
  ok(/is-sel"><i>週<\/i>1 week/.test(O('ben', ['whisper'])) && /is-sel"><i>月<\/i>1 month/.test(O('priya', ['whisper'])), 'whisper: the duration is the placed whisper\'s lifetime (7 days a week, 30 a month)');
  ok(!/ph-obtn is-off">Leave Whisper/.test(O('ben', ['whisper'])), 'whisper: with an energy chosen, Leave Whisper is enabled');
  ok(/ph-obtn is-off">Leave Whisper/.test(O('sarah', ['whisper'])) && !/ph-en is-sel/.test(O('sarah', ['whisper'])) && /is-sel"><i>週/.test(O('sarah', ['whisper'])), 'whisper on a walk that placed none: nothing chosen, a week (the app default), Leave Whisper off');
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
  ok(/♪ Gentle Stream/.test(M('maya', [])) && /0:00/.test(M('maya', [])), 'the meditation screen: timer and the app\'s seeded soundscape (gentle-stream, AppDelegate)');
  ok(reg.SCREENS.meditate.render({ ...ctxFor('daniel'), screens: { settings: { soundscape: 'evening-crickets' } } }, ['options', 'rhythm:none']).includes('♪ Evening Crickets'), 'a soundscape chosen in screens.json is named under the circle, as the app does');
  ok(/Constellation<\/b><span>[^<]*<\/span><\/div><svg class="ph-tick/.test(reg.SCREENS.settings.render(ctxFor('daniel', { settings: { appearance: 'constellation' } }), ['appearance:constellation'])), 'the chosen appearance carries the check');
  ok(/Auto<\/b><span>Match the system setting<\/span><\/div><svg class="ph-tick/.test(reg.SCREENS.settings.render(ctxFor('daniel', {}), ['appearance:constellation'])), 'without a chosen appearance, Auto (the app default) carries the check');
  ok(/ph-mscroll is-scrolled/.test(M('maya', ['options', 'rhythm:box', 'voice:breeze'])) && !/ph-mscroll is-scrolled/.test(M('maya', ['options', 'voice:off', 'rhythm:box'])), 'the options sheet shows the section of the first choice: rhythm scrolls to BREATH RHYTHM, voice stays on VOICE GUIDE');
  ok(/Breath rhythm<\/b><\/div><span class="ph-stv">None</.test(reg.SCREENS.settings.render(ctxFor('daniel', { settings: { breathRhythm: 'none' } }), ['sounds:soundscape'])) && /Breath rhythm<\/b><\/div><span class="ph-stv">Calm</.test(reg.SCREENS.settings.render(ctxFor('daniel', {}), ['sounds:soundscape'])), 'Sounds names the breath rhythm the walker chose (one preference with Meditation Options), Calm by default');
  ok(/♪ Gentle Stream/.test(reg.SCREENS.meditate.render({ ...ctxFor('daniel'), screens: {} }, [])) && !/♪ Silence/.test(reg.SCREENS.meditate.render({ ...ctxFor('daniel'), screens: {} }, [])), 'without a chosen soundscape the circle names the seeded default, never Silence');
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
  ok((S('amara', ['map']).match(/data-live="clearing" data-at="\d+"/g) || []).length === 2 && /data-live="seek-line" pathLength="1000"/.test(S('amara', ['map'])) && /data-live="mini-puck"/.test(S('amara', ['map'])) && /data-live="timer"/.test(S('amara', ['map'])), 'the seek map is live: the walk so far, the puck, the stats and each clearing by its arrival');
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

  console.log('\n=== summary variants and keepsakes ===\n');
  const U = (slug, p) => reg.SCREENS.summary.render(ctxFor(slug), p);
  const K = (slug, p) => reg.SCREENS.keepsake.render(ctxFor(slug), p);
  ok(U('sarah', []) === reg.SCREENS.summary.render(ctx, []), 'summary with no params is unchanged');
  ok(/in their steps/.test(U('john', ['honor'])) && /Bluebells/.test(U('john', ['honor'])), 'honor summary: in their steps, the way walked');
  ok(!/repl|voice/.test(U('john', ['honor'])), 'honor summary: no counts without replies: and voices:');
  ok(/1 voice along the way · 1 reply/.test(U('john', ['honor', 'voices:1', 'replies:1'])) && /3 voices along the way/.test(U('john', ['honor', 'voices:3'])) && /2 replies/.test(U('john', ['honor', 'replies:2'])), 'honor summary: the counts line, as HonorSummarySection writes it');
  ['replies:0', 'voices:-1', 'replies:1.5', 'voices:', 'replies:1 replies:2'].forEach((p) => ok(/john/.test(throwsWith(() => U('john', ['honor', ...p.split(' ')]))) && /summary/.test(throwsWith(() => U('john', ['honor', ...p.split(' ')]))), 'honor: bad param "' + p + '" throws'));
  ok(!/after you|before you/.test(U('john', ['honor'])), 'honor summary: no arrival line without the number');
  ok(/they arrived 9 minutes after you/.test(U('john', ['honor', 'after:9'])), 'honor summary: they arrived after you');
  ok(/they arrived 1 minute before you/.test(U('john', ['honor', 'after:-1'])) && /you arrived together/.test(U('john', ['honor', 'after:0'])), 'honor summary: before, and together');
  ok(/the stage you walked/.test(U('tomas', ['honor'])) && !/in their steps/.test(U('tomas', ['honor'])), 'honor summary on a pilgrimage stage names the stage');
  ok(/Mark this walk/.test(U('ben', ['mark'])) && /Transformative/.test(U('ben', ['mark'])) && /Peaceful/.test(U('ben', ['mark'])) && /Extraordinary/.test(U('ben', ['mark'])), 'mark this walk: the three marks');
  ok((U('ben', ['mark']).match(/ph-mk is-sel/g) || []).length === 1 && /is-sel[^>]*>(?:(?!<\/div>).)*Transformative/.test(U('ben', ['mark'])), 'mark: only the walk\'s own mark is chosen');
  ok(/is-sel[^>]*>(?:(?!<\/div>).)*Peaceful/.test(U('elijah', ['mark'])), 'mark: Elijah chose Peaceful');
  ok(!/is-sel/.test(U('rosa', ['mark'])), 'mark: an unmarked walk has none chosen');
  ok(U('grace', ['reliquary']).length > U('grace', []).length, 'the reliquary adds to the summary');
  ok(/Reliquary/.test(U('grace', ['reliquary'])) && (U('grace', ['reliquary']).match(/class="ph-tile/g) || []).length === 3, 'reliquary: a tile for each of her photos');
  ok(!/<img/.test(U('grace', ['reliquary'])), 'reliquary: no real photograph is shipped');
  ok((U('grace', ['reliquary']).match(/ph-tile is-act/g) || []).length === 1 && /Pin to map|ph-pinbtn/.test(U('grace', ['reliquary'])), 'reliquary: one photo long-pressed, with the pin button');
  ok(/needs photos/.test(throwsWith(() => U('ben', ['reliquary']))), 'reliquary needs a walk with photos');
  ok(!/undefined|NaN|null/.test(U('maya', ['insights'])), 'insights never prints undefined, NaN or null');
  ok(/Insights/.test(U('maya', ['insights'])) && /Meditated 3 times \(longest: 6 min 40 sec\)/.test(U('maya', ['insights'])), 'insights: the meditations and the longest');
  ok(/Talked for 2% of the walk/.test(U('grace', ['insights'])) && !/Meditated/.test(U('grace', ['insights'])), 'insights: talk only, as a whole percent');
  ok(/insights/.test(throwsWith(() => U('rosa', ['insights']))), 'insights needs talk or meditation');
  ok(/The Seeking/.test(U('amara', ['seek'])) && /Two unknowns found/.test(U('amara', ['seek'])), 'seek summary: The Seeking and its count');
  ok(/First clearing/.test(U('amara', ['seek'])) && /Second clearing/.test(U('amara', ['seek'])) && /5:48 PM/.test(U('amara', ['seek'])) && /6:15 PM/.test(U('amara', ['seek'])), 'seek summary: each clearing at its arrival time');
  ok((U('amara', ['seek']).match(/Found in broad daylight/g) || []).length === 2, 'seek summary: the light each was found in, from the sun');
  ok(/The way was shaped by your intention and the moment you set out — 5:10 PM\./.test(U('amara', ['seek'])), 'seek summary: the seed line, with the intention voiced');
  ok(/Along the way/.test(U('amara', ['seek'])) && /a voice note/.test(U('amara', ['seek'])), 'seek summary: signs along the way');
  ok(/needs a Seek walk/.test(throwsWith(() => U('john', ['seek']))), 'seek summary needs a Seek walk');
  const SH = (p, slug = 'elijah') => U(slug, ['shared', ...p]);
  ok(/Returns to the trail on December 8, 2026/.test(SH(['expires:moon', 'on:2026-11-08'])), 'shared: moon is 30 days after the given date');
  ok(/Returns to the trail on February 6, 2027/.test(SH(['expires:season', 'on:2026-11-08'])) && /Returns to the trail on November 8, 2027/.test(SH(['expires:cycle', 'on:2026-11-08'])), 'shared: season 90 days, cycle 365');
  ok(!/Returns to the trail/.test(SH(['expires:moon'])), 'shared: no return date without on:');
  ok(/1 MOON/.test(SH(['expires:moon'])) && /1 SEASON/.test(SH(['expires:season'])) && /1 CYCLE/.test(SH(['expires:cycle'])) && /月/.test(SH(['expires:moon'])) && /季/.test(SH(['expires:season'])) && /巡/.test(SH(['expires:cycle'])), 'shared: the app\'s labels and kanji');
  ok(/>Copy</.test(SH(['expires:moon'])) && />Share</.test(SH(['expires:moon'])) && /walk\.pilgrimapp\.org\/…/.test(SH(['expires:moon'])), 'shared: Copy, Share, and an unnumbered URL');
  ok(/You walked on Samhain\./.test(SH(['expires:moon'])) && /— a light reading/.test(SH(['expires:moon'])), 'shared: the light reading that appears once shared');
  ok(!/a light reading/.test(SH(['expires:moon'], 'maya')), 'shared: no reading on a day with none');
  [[], ['expires:year'], ['expires:moon', 'bad'], ['expires:moon', 'on:soon'], ['expires:moon', 'on:2026-13-40']].forEach((p) => ok(/elijah/.test(throwsWith(() => SH(p))) && /summary/.test(throwsWith(() => SH(p))) && /shared/.test(throwsWith(() => SH(p))), 'shared: bad params ' + JSON.stringify(p) + ' throw'));
  ok(/26 ft/.test(U('elijah', ['elevation'])) && /ph-elev/.test(U('elijah', ['elevation'])) && !/ph-vignette/.test(U('elijah', ['elevation'])), 'elevation: scrolled past the map to the profile and its climb');
  bad = throwsWith(() => U('sarah', ['nope']));
  ok(/sarah/.test(bad) && /summary/.test(bad) && /nope/.test(bad), 'an unknown summary variant throws, naming slug, screen and param');
  ok(/Share as postcard/.test(K('tomas', ['etegami'])) && /Esperanza/.test(K('tomas', ['etegami'])) && /pilgrimapp\.org/.test(K('tomas', ['etegami'])), 'etegami: the postcard, her intention, Share as postcard');
  ok(/12\.2 mi · 5h 24m · 1014ft ↑/.test(K('tomas', ['etegami'])), 'etegami: the stats whisper, as the app writes it');
  ok(/needs an intention/.test(throwsWith(() => K('maya', ['etegami']))), 'etegami needs an intention (the app writes a haiku otherwise)');
  ok(/Goshuin/.test(K('rosa', ['goshuin'])) && /Share Goshuin/.test(K('rosa', ['goshuin'])) && />All</.test(K('rosa', ['goshuin'])), 'goshuin: the seal book');
  ok(K('rosa', ['goshuin', 'ringed']) !== K('rosa', ['goshuin']), 'a ringed seal differs');
  ok(/ph-ringed/.test(K('rosa', ['goshuin', 'ringed'])) && !/ph-ringed/.test(K('rosa', ['goshuin'])), 'the ring is only on the milestone');
  ok(/270th Walk/.test(K('rosa', ['goshuin', 'ringed', 'nth:270'])) && !/th Walk/.test(K('rosa', ['goshuin', 'ringed'])), 'the milestone words come only from the number given');
  ['nth:', 'nth:0', 'nth:-3', 'nth:1.5'].forEach((p) => ok(/rosa/.test(throwsWith(() => K('rosa', ['goshuin', 'ringed', p]))) && /keepsake/.test(throwsWith(() => K('rosa', ['goshuin', 'ringed', p]))), 'goshuin: ' + p + ' throws'));
  ['after:', 'after:1.5', 'after:x'].forEach((p) => ok(/john/.test(throwsWith(() => U('john', ['honor', p]))) && /summary/.test(throwsWith(() => U('john', ['honor', p]))), 'honor: ' + p + ' throws'));
  ok(/keepsake/.test(throwsWith(() => K('rosa', ['nope']))) && /rosa/.test(throwsWith(() => K('rosa', ['nope']))), 'an unknown keepsake variant throws');

  console.log('\n=== share and custom ===\n');
  const SHR = (slug, p) => reg.SCREENS.share.render(ctxFor(slug), p);
  const CUS = (slug, p, scr) => reg.SCREENS.custom.render(ctxFor(slug, scr), p);
  const selected = (html) => (html.match(/<span class="is-sel"><i>[^<]*<\/i>([^<]*)<\/span>/) || [])[1];
  ok(/Walk with me/.test(SHR('grace', ['interactive'])), 'share: Walk with me');
  ok(SHR('grace', ['trim']) !== SHR('grace', ['interactive']), 'trim is its own state');
  ok(/Share Walk/.test(SHR('grace', [])) && /Share these details/.test(SHR('grace', [])) && />Distance</.test(SHR('grace', [])), 'share: the title, the details to share');
  ok(/2\.7 km/.test(SHR('grace', [])) && /50m/.test(SHR('grace', [])), 'share: distance and duration as the app writes them');
  ok(/Interactive/.test(SHR('grace', [])) && !/Trim start/.test(SHR('grace', [])), 'share: Interactive is off, so no trim control');
  ok(/Trim start &amp; end/.test(SHR('grace', ['interactive'])) && /Keeps the first and last 150 m/.test(SHR('grace', ['interactive'])), 'interactive: the trim control and its promise');
  ok(/Trim start &amp; end/.test(SHR('grace', ['trim'])) && /Keeps the first and last 150 m/.test(SHR('grace', ['trim'])), 'trim: the trim control and its promise');
  ok(selected(SHR('grace', ['interactive', 'expires:cycle'])) === '1 cycle', 'interactive: the 365-day choice is chosen');
  ok(selected(SHR('grace', ['interactive'])) === '1 season', 'interactive: the app defaults to 1 season');
  ok((SHR('grace', ['interactive', 'expires:moon']).match(/class="is-sel"/g) || []).length === 1, 'only one expiry is chosen');
  ok(/This walk lives for/.test(SHR('grace', ['interactive'])), 'interactive: how long it lasts');
  ok(!/Expires /.test(SHR('grace', ['interactive', 'expires:moon'])), 'no Expires date without the day it was shared');
  ok(/Expires 8 December 2026/.test(SHR('grace', ['interactive', 'expires:moon', 'on:2026-11-08'])), 'Expires is the share day plus the choice, in Grace\'s en-GB');
  ok(/Expires December 8, 2026/.test(SHR('john', ['interactive', 'expires:moon', 'on:2026-11-08'])), 'and in en-US for a US walker');
  ok(/Reliquary Photos/.test(SHR('grace', [])) && /3 photos/.test(SHR('grace', [])) && !/Reliquary Photos/.test(SHR('sarah', [])), 'reliquary row only for a walk with pinned photos');
  const CAPTION = /Photos will be visible to anyone with the link\./;
  ok(CAPTION.test(SHR('grace', ['photos'])) && /Reliquary Photos<\/b><span>3 photos you pinned<\/span><\/div><u class="ph-switch ph-switch--moss"><\/u>/.test(SHR('grace', ['photos'])), 'share photos: Reliquary Photos on, with its caption');
  ok(!CAPTION.test(SHR('grace', [])), 'share: Reliquary Photos starts off, so no caption');
  ok(/elijah/.test(throwsWith(() => SHR('elijah', ['photos']))) && /photos/.test(throwsWith(() => SHR('elijah', ['photos']))), 'share photos throws on a walk with no photos');
  ok(selected(SHR('grace', ['photos', 'expires:moon'])) === '1 moon', 'share photos takes the expiry too');
  ok(/1 place/.test(SHR('rosa', [])) && /2 places/.test(SHR('amara', [])) && !/Waypoints/.test(SHR('sarah', [])), 'waypoints row only for a walk with waypoints');
  ok(/No recordings on this walk/.test(SHR('rosa', ['interactive'])), 'a walk with no recordings says so');
  const shortCtx = ctxFor('grace'); shortCtx.walk = { ...shortCtx.walk, route: shortCtx.walk.route.slice(0, 3) };
  ok(/too short to trim/.test(reg.SCREENS.share.render(shortCtx, ['trim'])) && !/Keeps the first and last/.test(reg.SCREENS.share.render(shortCtx, ['trim'])), 'a route too short to trim says so, as the app does');
  ['grace', 'rosa', 'amara', 'sarah', 'tomas', 'maya'].forEach((slug) => [[], ['interactive'], ['trim'], ['interactive', 'expires:cycle', 'on:2026-11-08']].forEach((p) => {
    const out = SHR(slug, p);
    ok(!/undefined|NaN|null|walk\.pilgrimapp\.org\/[a-z0-9]/i.test(out), 'share ' + slug + ' ' + p.join(' ') + ': nothing undefined, no invented link');
  }));
  [['nope'], ['interactive', 'bad'], ['interactive', 'expires:year'], ['interactive', 'expires:moon', 'expires:cycle'], ['trim', 'on:soon'], ['trim', 'on:2026-13-40'], ['interactive', 'expires:']].forEach((p) => {
    const msg = throwsWith(() => SHR('grace', p));
    ok(/grace/.test(msg) && /share/.test(msg) && msg.includes(p[p.length - 1]), 'share: ' + JSON.stringify(p) + ' throws, naming slug, screen and param');
  });
  const filledScr = { custom: { title: 'Step Nine', instruction: 'Ask me who I owe.' } };
  const C = CUS;
  ok(C('ben', ['filled'], filledScr).includes('Ask me who I owe.'), 'custom filled shows the instruction');
  ok(C('ben', ['filled'], filledScr).includes('Step Nine') && /Edit Prompt Style/.test(C('ben', ['filled'], filledScr)), 'custom filled: the title, in the editor for an existing style');
  ok(/New Prompt Style/.test(C('ben', ['typed'], filledScr)) && C('ben', ['typed'], filledScr).includes('Ask me who I owe.') && !/ph-save is-off/.test(C('ben', ['typed'], filledScr)), 'custom typed: a new style with its title and instruction typed in (editingStyle nil), Save enabled');
  ok(/>1 of 3</.test(C('ben', ['typed'], filledScr)) && />3 of 3</.test(C('ben', ['typed', 'styles:2'], filledScr)), 'custom typed: counts the new style with those already saved');
  ok(/typed/.test(throwsWith(() => C('sarah', ['typed']))) && /styles:3/.test(throwsWith(() => C('ben', ['typed', 'styles:3'], filledScr))), 'custom typed: needs screens.json custom, and at most two saved before');
  ok(!C('ben', []).includes('undefined'), 'custom empty has no undefined');
  ok(/New Prompt Style/.test(C('ben', [])) && /e\.g\., Letter to Future Self/.test(C('ben', [])) && /Tell the AI what to do with your walking thoughts\.\.\./.test(C('ben', [])), 'custom empty: its placeholders');
  ok(/>1 of 3</.test(C('ben', [])) && />1 of 3</.test(C('ben', ['filled'], filledScr)) && />3 of 3</.test(C('ben', ['styles:2'])) && />3 of 3</.test(C('ben', ['filled', 'styles:3'], filledScr)), 'custom: the limit of three');
  ok(/ph-save is-off/.test(C('ben', [])) && !/ph-save is-off/.test(C('ben', ['filled'], filledScr)), 'Save waits for a title and an instruction');
  ok((C('ben', []).match(/class="ph-ibtn/g) || []).length === 20 && (C('ben', []).match(/ph-ibtn is-sel/g) || []).length === 1, 'twenty icons, one chosen');
  ok(C('ben', ['filled'], { custom: { title: 'a <b>', instruction: 'x & <i>y</i>' } }).includes('a &lt;b&gt;') && C('ben', ['filled'], { custom: { title: 'a', instruction: 'x & <i>y</i>' } }).includes('x &amp; &lt;i&gt;y'), 'custom filled escapes what the walker wrote');
  ok(/custom/.test(throwsWith(() => C('sarah', ['filled']))), 'custom filled with no screens.json entry and no walk.prompt.custom throws, naming the screen');
  ok(C('ben', ['filled']).includes('Letter to day one') && C('ben', ['filled']).includes('Ninety days ago at intake'), 'custom filled falls back to the walk\'s own saved style when screens.json has none');
  ok(C('ben', ['filled'], filledScr).includes('Step Nine') && !C('ben', ['filled'], filledScr).includes('Letter to day one'), 'a screens.json custom still wins over the walk\'s');
  [{ custom: { title: '', instruction: 'x' } }, { custom: { title: 'x' } }, { custom: { title: 'x', instruction: 'y', icon: 'nope' } }].forEach((scr) => ok(/ben/.test(throwsWith(() => C('ben', ['filled'], scr))) && /custom/.test(throwsWith(() => C('ben', ['filled'], scr))), 'custom filled: a bad entry throws ' + JSON.stringify(scr)));
  [['nope'], ['filled', 'styles:0'], ['filled', 'styles:4'], ['styles:3'], ['styles:x'], ['styles:1', 'styles:2']].forEach((p) => {
    const msg = throwsWith(() => C('ben', p, filledScr));
    ok(/ben/.test(msg) && /custom/.test(msg) && msg.includes(p[p.length - 1]), 'custom: ' + JSON.stringify(p) + ' throws, naming slug, screen and param');
  });

  const PR = (slug, p) => reg.SCREENS.prompts.render(ctxFor(slug), p);
  ok(/>0 of 3 custom styles</.test(PR('sarah', [])) && />2 of 3 custom styles</.test(PR('sarah', ['styles:2'])) && />3 of 3 custom styles</.test(PR('sarah', ['styles:3'])), 'prompts: the count of custom styles, 0 by default');
  ['styles:4', 'styles:-1', 'styles:x', 'styles:', 'nope'].forEach((p) => ok(/sarah/.test(throwsWith(() => PR('sarah', [p]))) && /prompts/.test(throwsWith(() => PR('sarah', [p]))) && throwsWith(() => PR('sarah', [p])).includes(p), 'prompts: ' + p + ' throws, naming slug, screen and param'));
  ok(/sarah/.test(throwsWith(() => PR('sarah', ['styles:1', 'styles:2']))), 'prompts: styles given twice throws');
  ok(!/ph-pr--own is-sel/.test(PR('grace', [])), 'Create Your Own is never highlighted: the app\'s row has no selected state');

  console.log('\n=== settings ===\n');
  const T = (slug, p, scr) => reg.SCREENS.settings.render(ctxFor(slug, scr), p);
  const ROWS = ['voice:dynamic-voice', 'voice:thought-threads', 'voice:auto-transcribe', 'voice-guide:guide-packs', 'practice:celestial-awareness', 'practice:auto-play-whispers', 'practice:gather-photos', 'practice:begin-with-intention', 'appearance:constellation', 'sounds:soundscape', 'sounds:meditation', 'data:view-journey', 'data:export'];
  ok(/Dynamic Voice/.test(T('sarah', ['voice:dynamic-voice'])), 'voice: Dynamic Voice');
  ok(/is-sel/.test(T('sarah', ['voice:dynamic-voice'])), 'the named row is highlighted');
  ok(/Celestial/.test(T('daniel', ['practice:celestial-awareness'])), 'practice: celestial awareness');
  ok(T('rosa', []).length > 0, 'the top of Settings renders');
  ROWS.forEach((p) => { let e = null; try { T('sarah', [p]); } catch (x) { e = x; } ok(!e, 'settings ' + p + ' renders'); });
  ROWS.forEach((p) => ok((T('sarah', [p]).match(/is-sel/g) || []).length >= 1, 'settings ' + p + ' highlights a row'));
  ok(!/is-sel/.test(T('rosa', [])), 'the top of Settings highlights nothing');
  const badRow = throwsWith(() => T('sarah', ['voice:nope']));
  ok(/voice:nope/.test(badRow) && /sarah/.test(badRow) && /settings/.test(badRow), 'an unknown settings row throws, naming slug, screen and param');
  ['nope', 'voice', 'voice:', ':dynamic-voice', 'voice:dynamic-voice:x'].forEach((p) => ok(throwsWith(() => T('sarah', [p])).includes(p), 'settings: "' + p + '" throws, naming the param'));
  ok(/sarah/.test(throwsWith(() => T('sarah', ['voice:dynamic-voice', 'voice:auto-transcribe']))), 'settings: two rows throw');
  const sw = (html, label) => { const m = html.match(new RegExp('<b>' + label + '</b>[\\s\\S]*?<u class="ph-switch([^"]*)"')); return m ? !/is-off/.test(m[1]) : null; };
  const V = T('sarah', ['voice:dynamic-voice']);
  ok(sw(V, 'Dynamic Voice') === true && sw(V, 'Thought Threads') === true && sw(V, 'Auto-transcribe') === false && sw(V, 'Voice Guide') === false, 'voice toggles are the app defaults: Dynamic Voice and Thought Threads on, the rest off');
  ok(!/Guide Packs/.test(V), 'Guide Packs shows only when Voice Guide is on');
  const V2 = T('sarah', ['voice:auto-transcribe'], { settings: { 'auto-transcribe': true, 'voice-guide': true } });
  ok(sw(V2, 'Auto-transcribe') === true && /Guide Packs/.test(V2), 'screens.json turns a toggle on, and Voice Guide reveals Guide Packs');
  ok(sw(T('sarah', ['practice:auto-play-whispers']), 'Auto-play nearby whispers') === true && sw(T('sarah', ['practice:gather-photos']), 'Gather walk photos') === false, 'practice defaults: whispers on, photos off');
  ok(!/Zodiac system/.test(T('daniel', ['practice:celestial-awareness'])) && /Zodiac system/.test(T('daniel', ['practice:celestial-awareness'], { settings: { 'celestial-awareness': true } })), 'Zodiac system shows only with Celestial awareness on');
  ok(/mi · min\/mi · ft · °F/.test(T('sarah', ['practice:gather-photos'])) && /km · min\/km · m · °C/.test(T('grace', ['practice:gather-photos'])), 'units follow the walker\'s locale');
  ok(/Gentle Stream/.test(T('daniel', ['sounds:soundscape'])) && /Temple Bell/.test(T('maya', ['sounds:meditation'])) && /Yoga Chime/.test(T('maya', ['sounds:meditation'])), 'sounds: the app\'s seeded bells and soundscape');
  ok(/Packs/.test(T('maya', ['voice-guide:guide-packs'])) && /Breeze/.test(T('maya', ['voice-guide:guide-packs'])), 'voice guide: the packs');
  ok(/A quiet night sky, with drifting stars/.test(T('daniel', ['appearance:constellation'])), 'appearance: Constellation\'s description');
  ok(/View My Journey/.test(T('walter', ['data:view-journey'])) && /Export My Data/.test(T('walter', ['data:export'])), 'data: both rows');
  ['nope', 'x'].forEach((k) => ok(/sarah/.test(throwsWith(() => T('sarah', ['voice:dynamic-voice'], { settings: { [k]: true } }))) && throwsWith(() => T('sarah', ['voice:dynamic-voice'], { settings: { [k]: true } })).includes(k), 'settings: unknown toggle "' + k + '" in screens.json throws'));
  ok(/dynamic-voice/.test(throwsWith(() => T('sarah', ['voice:dynamic-voice'], { settings: { 'dynamic-voice': 'yes' } }))), 'settings: a toggle must be true or false');
  ok(sw(T('sarah', ['voice:dynamic-voice'], { settings: { 'dynamic-voice': false } }), 'Dynamic Voice') === false, 'screens.json can turn a default-on toggle off');

  ok(/Recordings<\/b>[\s\S]*?<i>›<\/i>/.test(V) && !/ph-stv/.test(V.slice(V.indexOf('Recordings'))), 'voice: the Recordings row, with its chevron and no invented detail');
  ok(/Recordings<\/b>/.test(T('priya', ['voice:auto-transcribe'])) && /Recordings<\/b>/.test(T('rosa', [])), 'Recordings shows on every voice screen and the top');
  const rec = T('priya', ['voice:auto-transcribe'], { settings: { recordings: 12, recordingsMB: 3.25 } });
  ok(rec.includes('12 recordings • 3.3 MB') || rec.includes('12 recordings • 3.2 MB'), 'Recordings detail is the Swift format from explicit values');
  ok(T('priya', ['voice:auto-transcribe'], { settings: { recordings: 1, recordingsMB: 0.5 } }).includes('1 recording • 0.5 MB'), 'one recording is singular');
  [{ recordings: -1, recordingsMB: 1 }, { recordings: 1.5, recordingsMB: 1 }, { recordings: 2 }, { recordings: 2, recordingsMB: 0 }, { recordingsMB: 2 }, { recordings: '2', recordingsMB: 1 }].forEach((o) => ok(/priya/.test(throwsWith(() => T('priya', ['voice:auto-transcribe'], { settings: o }))), 'recordings override ' + JSON.stringify(o) + ' throws'));
  ok(/Evening Crickets/.test(T('daniel', ['sounds:soundscape'], { settings: { soundscape: 'evening-crickets' } })) && !/Gentle Stream/.test(T('daniel', ['sounds:soundscape'], { settings: { soundscape: 'evening-crickets' } })), 'soundscape override renders the manifest display name');
  const sm = T('maya', ['sounds:meditation'], { settings: { meditationStartBell: 'burma-bell', meditationEndBell: 'clear-ring', walkStartBell: 'warm-guitar', walkEndBell: 'yoga-chime' } });
  ok(/Burma Bell/.test(sm) && /Clear Ring/.test(sm) && /Warm Guitar/.test(sm) && !/Temple Bell/.test(sm), 'bell overrides render');
  const badSound = throwsWith(() => T('daniel', ['sounds:soundscape'], { settings: { soundscape: 'x' } }));
  ok(/daniel/.test(badSound) && /unknown soundscape "x"/.test(badSound) && /evening-crickets/.test(badSound), 'an unknown soundscape id throws, listing the allowed ids');
  ok(/unknown bell "gentle-stream"/.test(throwsWith(() => T('maya', ['sounds:meditation'], { settings: { walkStartBell: 'gentle-stream' } }))), 'a soundscape id is not a bell');

  console.log('\n=== stray params, uniform errors, screens.json ===\n');
  const { parseScreen } = await import(path.join(ROOT, 'scripts/walkers/story-cards.mjs'));
  const { validateScreens } = await import(path.join(ROOT, 'scripts/walkers/screens/validate.mjs'));
  const { validateChapters } = await import(path.join(ROOT, 'scripts/walkers/validate-chapters.mjs'));
  ['start', 'intent', 'voice', 'detail'].forEach((id) => {
    const message = throwsWith(() => reg.SCREENS[id].render(ctx, ['honr']));
    ok(/^sarah: /.test(message) && message.includes(id) && message.includes('honr'), id + ': a stray param throws, naming the walk and the param');
    ok(throwsWith(() => reg.SCREENS[id].render(ctx, [])) === '', id + ': no params still renders');
  });
  ok(/sarah/.test(throwsWith(() => reg.SCREENS.search.render(ctx, []))) && /exactly one/.test(throwsWith(() => reg.SCREENS.search.render(ctx, []))), 'search: no query throws, naming the walk');
  ok(/exactly one/.test(throwsWith(() => reg.SCREENS.search.render(ctx, ['hands', 'extra']))), 'search: a second param is rejected, not ignored');
  ok(/sarah/.test(throwsWith(() => reg.SCREENS.search.render(ctx, ['nope']))) && /has: hands, door/.test(throwsWith(() => reg.SCREENS.search.render(ctx, ['nope']))), 'search: an unknown query names the walk and lists the queries it has');
  const through = (slug, raw, scr = {}) => reg.renderScreens([{ screen: parseScreen(raw) }], ctxFor(slug, scr));
  ['honor pilgrimage', 'honor', 'active honor', 'summary honor', 'seek map', 'start honr', 'keepsake', 'seek'].forEach((raw) => {
    const message = throwsWith(() => through('sarah', raw));
    ok(message.startsWith(`sarah · screen="${raw}": `) && !/TypeError|undefined|Cannot read/.test(message), `renderScreens: "${raw}" fails as sarah · screen="${raw}": … (${message.slice(0, 90)})`);
  });
  ok(/needs a variant \(allowed: etegami, goshuin/.test(throwsWith(() => through('rosa', 'keepsake'))) && !/variant ""/.test(throwsWith(() => through('rosa', 'keepsake'))), 'keepsake with no variant says what is required');
  ok(/needs a variant \(allowed: duration, map\)/.test(throwsWith(() => through('amara', 'seek'))), 'seek with no variant says what is required');
  ok(/allowed: .*kanji/.test(throwsWith(() => through('sarah', 'active nope'))) && /allowed: .*whisper/.test(throwsWith(() => through('ben', 'options nope'))), 'unknown variants list the allowed values');
  ok(/^sarah · screen="nope": unknown screen/.test(throwsWith(() => parseScreen('nope', 'sarah'))) && /unknown screen "nope"/.test(throwsWith(() => parseScreen('nope'))), 'parseScreen carries the slug when the caller knows it');
  ok(throwsWith(() => through('amara', 'summary seek')) === '', 'a Seek walk with every arrival marked renders its summary');
  const amara = ctxFor('amara').walk;
  const unmarked = { ...ctxFor('amara'), walk: { ...amara, waypoints: amara.waypoints.map((w) => ({ ...w, at: w.at + 1 })) } };
  ok(/arrival at \d+s has no waypoint/.test(throwsWith(() => reg.renderScreens([{ screen: parseScreen('summary seek') }], unmarked))), 'summary seek fails clearly when an arrival has no waypoint, instead of printing "undefined"');
  const book = reg.SCREENS.keepsake.render(ctxFor('rosa'), ['goshuin']) + reg.SCREENS.keepsake.render(ctxFor('rosa'), ['goshuin', 'ringed']) + reg.SCREENS.keepsake.render(ctxFor('rosa'), ['goshuin', 'ringed', 'nth:270']);
  const ids = book.match(/\sid="[^"]+"/g) || [];
  ok(ids.length > 0 && new Set(ids).size === ids.length, 'goshuin, goshuin ringed and goshuin ringed nth:270 on one page share no svg id');

  const badScreens = (screens) => throwsWith(() => validateScreens('sarah', screens));
  ok(badScreens(screens) === '' && badScreens({}) === '' && badScreens(undefined) === '', 'validateScreens accepts Sarah\'s screens.json and an empty one');
  ok(/sarah/.test(badScreens({ nope: {} })) && /nope/.test(badScreens({ nope: {} })), 'an unknown screen id throws, naming the walk and the key');
  ok(/options\.stones/.test(badScreens({ options: { stones: '4' } })) && /options\.stones/.test(badScreens({ options: { stones: -2 } })) && /options\.stones/.test(badScreens({ options: { stones: 1.5 } })) && /options\.stones/.test(badScreens({ options: { stones: 0 } })), 'options.stones must be a positive whole number');
  ok(badScreens({ options: { stones: 4, waypoint: 'Grateful' } }) === '' && badScreens({ options: { waypoint: 'x'.repeat(50) } }) === '', 'options: a chip name, a note of 50 characters, and stones pass');
  ok(/options\.waypoint/.test(badScreens({ options: { waypoint: 'x'.repeat(51) } })) && /options\.waypoint/.test(badScreens({ options: { waypoint: 3 } })), 'options.waypoint is a chip name or a note of 50 characters or fewer');
  ok(/options\.nope/.test(badScreens({ options: { nope: 1 } })), 'an unknown options key throws, with its path');
  ok(/breathRhythm/.test(badScreens({ settings: { breathRhythm: 'fast' } })) && badScreens({ settings: { breathRhythm: 'deep-calm' } }) === '', 'settings.breathRhythm is one of the app\'s rhythms');
  ok(/appearance/.test(badScreens({ settings: { appearance: 'neon' } })) && badScreens({ settings: { appearance: 'constellation' } }) === '', 'settings.appearance is one of the app\'s modes');
  ok(badScreens({ custom: { title: 'T', instruction: 'I', icon: 'leaf.fill' } }) === '' && /custom\.title/.test(badScreens({ custom: { instruction: 'I' } })) && /custom\.icon/.test(badScreens({ custom: { title: 'T', instruction: 'I', icon: 'x' } })) && /custom\.extra/.test(badScreens({ custom: { title: 'T', instruction: 'I', extra: 1 } })), 'custom is {title, instruction, icon?}');
  ok(badScreens({ settings: { 'dynamic-voice': false, soundscape: 'evening-crickets', recordings: 3, recordingsMB: 1.5 } }) === '', 'settings accepts toggles, sound ids, recordings and recordingsMB');
  ok(/settings\.dynamic-voice/.test(badScreens({ settings: { 'dynamic-voice': 'yes' } })) && /settings\.soundscape/.test(badScreens({ settings: { soundscape: 'x' } })) && /settings\.recordings/.test(badScreens({ settings: { recordings: 1.5 } })) && /settings\.recordingsMB/.test(badScreens({ settings: { recordingsMB: 0 } })) && /settings\.zzz/.test(badScreens({ settings: { zzz: true } })), 'settings keys and values are checked');
  ok(badScreens({ honor: { after: -7, prose: 'x' } }) === '' && badScreens({ honor: { after: 9, replies: 1, voices: 2, prose: 'x' } }) === '' && badScreens({ honor: { after: 0, prose: 'x' } }) === '' && /prose/.test(badScreens({ honor: { after: 9 } })) && badScreens({ honor: { replies: 1 } }) === '', 'honor: after is a whole number (negative allowed), replies and voices positive');
  ok(/honor\.after/.test(badScreens({ honor: { after: 1.5 } })) && /honor\.after/.test(badScreens({ honor: { after: '9' } })) && /honor\.replies/.test(badScreens({ honor: { replies: 0 } })) && /honor\.voices/.test(badScreens({ honor: { voices: -1 } })) && /honor\.nope/.test(badScreens({ honor: { nope: 1 } })), 'honor keys and values are checked');
  ok(badScreens({ home: { clock: '21:00', prose: 'at nine' } }) === '' && badScreens({ home: { clock: '08:50', prose: 'by ten to nine' } }) === '', 'home: a 24-hour clock and the prose that sets it');
  ok(/home\.clock/.test(badScreens({ home: { clock: '9:00', prose: 'at nine' } })) && /home\.clock/.test(badScreens({ home: { clock: '24:00', prose: 'x' } })) && /home\.prose/.test(badScreens({ home: { clock: '21:00' } })) && /home\.nope/.test(badScreens({ home: { clock: '21:00', prose: 'x', nope: 1 } })), 'home keys and values are checked');
  {
    const S = (scr, p) => reg.SCREENS.summary.render(ctxFor('john', scr), p);
    ok(/they arrived 9 minutes after you/.test(S({ honor: { after: 9, replies: 1 } }, ['honor'])) && /1 reply/.test(S({ honor: { after: 9, replies: 1 } }, ['honor'])), 'summary honor with no params reads its numbers from screens.json');
    ok(/they arrived 3 minutes after you/.test(S({ honor: { after: 9 } }, ['honor', 'after:3'])), 'an explicit after: overrides screens.json');
    ok(!/they arrived/.test(S({}, ['honor'])), 'with neither, the arrival line is left out');
  }
  ok(/search\.x\[0\]\.text/.test(badScreens({ search: { x: [{ date: 'd', place: 'p', length: '0:01' }] } })) && /search\.x\[0\]\.extra/.test(badScreens({ search: { x: [{ date: 'd', place: 'p', length: '0:01', text: 't', extra: 1 }] } })) && /search\.x must be an array/.test(badScreens({ search: { x: 'no' } })), 'search.<query> is an array of {date, place, length, text}');
  const chapterErrors = validateChapters([{ walk: ctxFor('sarah').walk, sourceHtml: fs.readFileSync(path.join(ROOT, 'walkers/_src/sarah/chapter.html'), 'utf8'), screens: { options: { stones: '4' } } }]);
  ok(chapterErrors.some((e) => /sarah: screens\.json options\.stones/.test(e)), 'validateChapters reports a bad screens.json, naming the slug and the key path');

  console.log('\n=== every phone text is the app\'s, or the walk\'s ===\n');
  {
    const SealCore = require('./seal-core.js');
    const { WEATHER_LABELS } = await import(path.join(ROOT, 'scripts/walkers/prompt.mjs'));
    const pilgrimages = await import(path.join(ROOT, 'scripts/walkers/screens/pilgrimages.mjs'));
    const gal0 = await import(path.join(ROOT, 'scripts/walkers/screen-gallery.mjs'));
    const strings = (v, out = []) => { if (typeof v === 'string') out.push(v); else if (v && typeof v === 'object') Object.values(v).forEach((x) => strings(x, out)); return out; };
    const decode = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
    const appStrings = [...reg.STRINGS, ...Object.values(reg.SCREENS).flatMap((m) => m.STRINGS)]
      .flatMap((s) => s.split(/%@|%d/)).filter((s) => s.trim());
    const fromData = [...strings(pilgrimages), ...Object.values(WEATHER_LABELS), ...['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']];
    const UNITS = /\b(mi|km|ft|m|min|sec|MB|am|pm|AM|PM|KM|MI|st|nd|rd|th)\b/g;
    // What is left once every known string, digit and unit is taken out. A lone letter (an initial, °F, 5h) is not a word,
    // but a letter stuck to a known word is ("Walk" + "s" is "Walks", which the app never says).
    const KNOWN = '\u0001';
    const leftover = (text, words) => {
      let rest = text;
      for (const w of words) rest = rest.split(w).join(KNOWN);
      return rest.replace(/\d+/g, ' ').replace(UNITS, ' ').split(/[^\p{L}\u0001]+/u)
        .filter((chunk) => chunk.replace(/\u0001/g, '') && (chunk.replace(/\u0001/g, '').length > 1 || chunk.includes(KNOWN)))
        .map((chunk) => chunk.replace(/\u0001/g, '')).join(' ');
    };
    const unlisted = [];
    gal0.GALLERY.forEach((entry) => {
      const w = ctxFor(entry.slug).walk;
      const sf = path.join(ROOT, 'walkers/_src', entry.slug, 'screens.json');
      const fixture = entry.screens || (fs.existsSync(sf) ? JSON.parse(fs.readFileSync(sf, 'utf8')) : {});
      const c = { walk: w, screens: fixture, prompt: 'PROMPT TEXT', imperial: w.locale === 'en-US', journeyQuote: reg.journeyQuote(w) };
      const s = parseScreen(entry.screen);
      const { top, bottom } = SealCore.labels(w.start, w.place.timeZone);
      const known = [...appStrings, ...appStrings.map((a) => a.toUpperCase()), ...strings(w), ...strings(fixture), 'PROMPT TEXT', ...s.params, top, bottom, ...fromData, ...fromData.map((d) => d.toLowerCase())]
        .filter((x) => x.trim()).sort((a, b) => b.length - a.length);
      const html = reg.SCREENS[s.id].render(c, s.params).replace(/<\/?mark>/g, '');
      html.split(/<[^>]*>/).map((t) => decode(t).trim()).filter(Boolean).forEach((t) => {
        const rest = leftover(t, known);
        if (rest) unlisted.push(`${entry.slug} · ${entry.screen}: "${t}" (unexplained: ${rest})`);
      });
    });
    ok(unlisted.length === 0, 'every text on every gallery phone is in a STRINGS list or comes from the walk: ' + unlisted.slice(0, 5).join(' | '));
  }

  console.log('\n=== Sarah\'s phone CSS is frozen ===\n');
  {
    const { createHash } = require('crypto');
    const sarahHtml = fs.readFileSync(path.join(ROOT, 'walkers/sarah/index.html'), 'utf8');
    const sarahClasses = new Set((sarahHtml.match(/class="[^"]*"/g) || []).flatMap((c) => c.slice(7, -1).split(/\s+/)));
    const css = fs.readFileSync(path.join(ROOT, 'css/walkers-story.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const normalize = (s) => s.replace(/\s+/g, ' ').replace(/\s*([{};:,])\s*/g, '$1').trim();
    // Top-level rules, and the rules inside @media; @keyframes name no class, so they are not part of the freeze.
    const rules = [];
    (function walk(text, wrap) {
      let depth = 0, head = '', body = '';
      for (const ch of text) {
        if (ch === '{') { depth++; if (depth === 1) continue; }
        if (ch === '}') { depth--; if (depth === 0) { const h = normalize(head); if (/^@media/.test(h)) walk(body, h + ' '); else if (!h.startsWith('@')) rules.push(wrap + h + '{' + normalize(body) + '}'); head = ''; body = ''; continue; } }
        if (depth === 0) head += ch; else body += ch;
      }
    })(css, '');
    const phoneClasses = (rule) => (rule.split('{')[0].match(/\.ph-[\w-]+/g) || []).map((c) => c.slice(1));
    const frozen = rules.filter((r) => { const cls = phoneClasses(r); return cls.length > 0 && cls.every((c) => sarahClasses.has(c)); });
    const snapshot = frozen.map((r) => createHash('sha256').update(r).digest('hex').slice(0, 10) + ' ' + r.split('{')[0]).join('\n') + '\n';
    const snapFile = path.join(ROOT, 'js/fixtures/sarah-phone-css.txt');
    if (process.env.UPDATE_SARAH_CSS) fs.writeFileSync(snapFile, snapshot);
    const saved = fs.existsSync(snapFile) ? fs.readFileSync(snapFile, 'utf8') : '';
    const savedLines = new Set(saved.split('\n')), nowLines = new Set(snapshot.split('\n'));
    const changed = [...nowLines].filter((l) => !savedLines.has(l)).concat([...savedLines].filter((l) => !nowLines.has(l))).map((l) => l.slice(11)).filter(Boolean);
    ok(frozen.length > 60, 'the freeze covers the rules Sarah\'s phone uses (' + frozen.length + ')');
    ok(saved === snapshot, 'no CSS rule on Sarah\'s phone changed. If one did on purpose, look at /walkers/sarah/ again, then run UPDATE_SARAH_CSS=1 node js/walkers-screens.test.js. Changed: ' + [...new Set(changed)].join(', '));
  }

  console.log('\n=== the gallery shows every screen ===\n');
  const gal = await import(path.join(ROOT, 'scripts/walkers/screen-gallery.mjs'));
  const inGallery = new Set(gal.GALLERY.map((g) => g.screen.split(/\s+/)[0]));
  Object.keys(reg.SCREENS).forEach((id) => ok(inGallery.has(id), id + ' appears in the gallery'));
  gal.GALLERY.forEach((g) => ok(!g.ref || fs.existsSync(path.join(ROOT, g.ref)), g.label + ': its reference screenshot exists'));
  const html = gal.renderGallery(gal.GALLERY, { screensFor: () => ({}) });
  ok((html.match(/class="ph-scr"/g) || []).length === gal.GALLERY.length, 'one phone per gallery entry');
  ok(html.includes('/css/walkers-story.css') || html.includes('walkers-story.css'), 'the gallery uses the real phone CSS');

  console.log('\n=== each phone class is defined once ===\n');
  const storyCss = fs.readFileSync(path.join(ROOT, 'css/walkers-story.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const baseRules = {}; let depth = 0, sel = '';
  for (const ch of storyCss) {
    if (ch === '{') { if (depth === 0 && /^\.ph-[\w-]+$/.test(sel.trim())) baseRules[sel.trim()] = (baseRules[sel.trim()] || 0) + 1; depth++; sel = ''; }
    else if (ch === '}') { depth--; sel = ''; } else if (depth === 0) sel += ch;
  }
  const twice = Object.keys(baseRules).filter((k) => baseRules[k] > 1);
  ok(twice.length === 0, 'no bare .ph-* rule is declared twice (a later screen would restyle an earlier one): ' + twice.join(', '));

  console.log(`\npassed: ${passed}\nfailed: ${failed}`);
  if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
  process.exit(failed ? 1 : 0);
})();
