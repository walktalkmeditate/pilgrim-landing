/* =============================================
   /walk — the opening's layout and lifecycle

   Run via:  node js/walk-opening-layout.test.js
   ============================================= */
'use strict';
const fs = require('fs');
const path = require('path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const html = read('walk.html');
const css = read('css/walk.css');
const opening = read('js/walk-opening.js');
const walk = read('js/walk.js');
const lifeFile = path.join(__dirname, '..', 'js', 'walk-sky-life.js');
const life = fs.existsSync(lifeFile) ? fs.readFileSync(lifeFile, 'utf8') : '';

let passed = 0, failed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}

console.log('\n=== before the feed arrives ===\n');
const tag = (html.match(/<section class="walk-opening"[^>]*>/) || [''])[0];
ok(tag && !/data-sky/.test(tag), 'the opening starts with no sky: no hour is claimed before the feed says where the duck is');
ok(/\.walk-opening:not\(\[data-sky\]\) \.walk-opening-sky,\s*\.walk-opening:not\(\[data-sky\]\) \.walk-opening-words\s*\{\s*opacity:\s*0;?\s*\}/.test(css),
  'until then the sky is unpainted and the words wait');
ok((walk.match(/dataset\.sky = "day"/g) || []).length >= 2, 'a failed feed or a failed opening still shows the words');
ok(/try \{\s*window\.WalkOpening\.render\(/.test(walk), 'a failed opening cannot take the journal down with it');
ok(/"The duck is somewhere\."/.test(walk), 'a failed feed says so in the opening\'s own sentence style');

console.log('\n=== the sky meets the paper ===\n');
const after = (css.match(/\.walk-opening-after\s*\{[^}]*\}/) || [''])[0];
ok(after && !/margin/.test(after), 'the fade into the paper never runs under the journal');
ok(/in oklab/.test(after) && /var\(--walk-parchment\)\)/.test(after), 'and it blends to the paper itself, not through grey');

console.log('\n=== the moon ===\n');
ok(/darkSky \? MOON_GLOW\.dark : MOON_GLOW\.light/.test(opening), 'the moon is lit for the sky it is drawn on, not only the theme');
ok(/moonPlacement\(body\.altitude, body\.azimuth, \{ top: MOON_CLEAR_TOP/.test(opening) && /Math\.max\(MOON_MIN_X, spot\.x\)/.test(opening) && /MOON_PHONE_X/.test(opening),
  'the moon keeps to the sky the words leave free: upper right on a wide screen, beside the title on a phone');
ok(/<div class="walk-opening-moon" id="walk-opening-moon" role="img"/.test(html), 'the moon is an image named by its phase, so its label is read');

console.log('\n=== the door, leaving ===\n');
ok(/addEventListener\('pageswap'/.test(opening) && /'traverse'/.test(opening), 'only going back flies the duck home; a link to the homepage lands far from its horizon');
ok(/addEventListener\('pageshow'/.test(opening), 'a duck that stayed behind is named again when the page comes back');

console.log('\n=== the hero: the road\'s real hills ===\n');
ok(/<svg class="walk-opening-ridges" id="walk-opening-ridges" viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true" focusable="false"><\/svg>/.test(html), 'the ridges are drawn into the opening, stretched to it');
ok(/C\.ridgeLine\(height, 0, scroll\.km, STEPS\)/.test(opening), 'the far ridge is the whole road');
ok(/C\.ridgeSpan\(scroll\.km/.test(opening), 'the middle ridge is the stretch walked last');
ok(/if \(darkSky\) hero\.lamps\.push\(node\('span', 'walk-scene-lamp'/.test(opening), 'a lamp burns beside each sacred place at dusk and night');
ok(/C\.watchKind\(state\.stale \? null : feed\.duck\.watch\)/.test(opening) && /getPointAtLength/.test(opening), 'what the duck watches stands on the ground line, measured, and only when the feed is fresh');
ok(!/innerHTML|insertAdjacentHTML|outerHTML/.test(opening), 'feed text only ever reaches the opening as text');

console.log('\n=== the hero: its words ===\n');
ok(/<p class="walk-place-ja" id="walk-place-ja" lang="ja" hidden><\/p>/.test(html), 'the place in kanji has its own line');
ok(html.indexOf('id="walk-stats-line"') > html.indexOf('id="walk-next"') && !/renderStatsLine/.test(walk), 'the stats live in Next on the road, written by the opening');
ok(/C\.departureLine\(/.test(opening) && /quarterMoons\(/.test(opening), 'resting: the day it may set out, and the moons until it');
ok(/C\.nextSite\(/.test(opening), 'walking: the next sacred place ahead');
ok(/!state\.stale && duck\.mode === 'resting'/.test(opening), 'a stale feed promises nothing next');
ok(/\.walk-opening \{[^}]*justify-content: flex-start/.test(css) && /\.walk-opening-words \{ width: min\(100%, 36rem\); margin: 0; \}/.test(css), 'the words stand at the left, under the sky');

console.log('\n=== the hero: its living sky ===\n');
ok(/<canvas class="walk-opening-life" id="walk-opening-life" aria-hidden="true"><\/canvas>/.test(html), 'one canvas for the sky\'s life');
ok(html.indexOf('src="js/walk-sky-life.js"') > 0 && html.indexOf('src="js/walk-sky-life.js"') < html.indexOf('src="js/walk-opening.js"'), 'loaded before the opening');
ok(/MAX_DPR = 2/.test(life) && /Math\.min\(MAX_DPR/.test(life), 'drawn at no more than twice the screen\'s density');
ok(/IntersectionObserver/.test(life) && /visibilitychange/.test(life) && /document\.hidden/.test(life), 'it runs only while the opening is on screen and the tab is seen');
ok(/if \(o\.reduce\) draw\(/.test(life) && /if \(o\.reduce \|\| raf/.test(life), 'with motion reduced it draws one still frame and never loops');
ok(/STAR_BAND/.test(life), 'stars keep to the sky above the highest crest');
ok(/C\.skyLife\(/.test(opening) && /fallsBox\(watch, opening\)/.test(opening), 'the opening asks the core what lives in its sky, and where the falls are');
ok(!/innerHTML/.test(life), 'it writes no markup');

console.log('\n=== night follows the duck ===\n');
ok(!/followsNight|followNight|giveBack/.test(opening), 'night never takes the page from the visitor\'s theme');
ok(!/writeThemeCookie|localStorage|document\.cookie/.test(opening), 'and nothing is saved: the visitor\'s theme is theirs');
ok(/new MutationObserver\(function \(\) \{[\s\S]*?star\(\)[\s\S]*?sky\.set\(lifeOf\(\)\)/.test(opening), 'switching to star mode stops the opening\'s own stars');

ok(/C\.moonVeil\(state\.weather\)/.test(opening) && /\.walk-opening-moon\[data-veil="veiled"\]/.test(css), 'the moon is veiled by cloud and not drawn in fog, rain or snow');
ok(/toggleAttribute\('data-topbar-on-paper', !entries\[0\]\.isIntersecting\)/.test(opening) && /body\[data-topbar-on-paper\] \.walk-topbar::before \{[^}]*opacity: 1/.test(css), 'past the opening, the top bar rests on paper, so the road\'s words never run under it');
ok(/\.walk-back:focus-visible,\s*\.walk-moon:focus-visible,\s*\.walk-source a:focus-visible \{[^}]*outline: 2px solid/.test(css), 'the back link, the theme toggle and the source link show a ring when the keyboard reaches them');

ok(/dark: function \(\) \{ return state\.darkSky \|\| document\.documentElement\.getAttribute\('data-theme'\) === 'dark'; \}/.test(opening) && /o\.dark\(\)/.test(life), 'the falls\' water is drawn for the dark it is on, sky or theme');
ok(/\.walk-moon \{[^}]*width: 44px;[^}]*height: 44px/.test(css), 'the theme toggle is big enough to touch');
ok(/\.walk-opening-ridges,\s*\.walk-opening-scene \{[^}]*mask-image: linear-gradient/.test(css), 'the hills fade into the paper at the opening\'s foot');

ok(/var MOON_PHONE_X = 58;/.test(opening), 'on a phone the moon stands in the title\'s row, well clear of the toggle\'s own moon');
ok(/renderStats\(state\.stale \|\| duck\.mode === 'resting' \? \{\} : duck\)/.test(opening), 'resting, Next on the road holds only what is next; the plate below says how far the road was');
ok(/opts\.departure >= today/.test(opening), 'a departure day already past is not promised as one to come');
ok(!/data-walk-night/.test(opening), 'no attribute set that nothing reads');
function outsideMotion(text) {
  let out = text, at;
  while ((at = out.indexOf('@media (prefers-reduced-motion: no-preference)')) >= 0) {
    let depth = 0, i = out.indexOf('{', at);
    for (; i < out.length; i++) { if (out[i] === '{') depth++; if (out[i] === '}' && --depth === 0) break; }
    out = out.slice(0, at) + out.slice(i + 1);
  }
  return out;
}
console.log('\n=== the hero, alive ===\n');
ok(/C\.meteorShower\(/.test(opening) && /C\.sunAltAz\(/.test(opening), 'the sky asks the core for tonight\'s shower and the sun\'s bearing');
ok(/'the ' \+ shower \+ ' are falling'/.test(opening) && /'tonight · '/.test(opening), 'the note under the moon says the phase, or that a shower is falling');
ok(/<p class="walk-opening-note" id="walk-opening-note" aria-hidden="true"><\/p>/.test(html), 'the note is decoration; the moon\'s own label is read');
ok(/max-width: 640px\)[\s\S]*?\.walk-opening-note \{ display: none; \}/.test(css), 'on a phone the note gives way to the title\'s row');
ok(/walk-ridge-haze/.test(opening) && /\.walk-ridge-haze/.test(css), 'haze lies between the ranges');
ok(/--hx/.test(opening) && /pointerType !== 'mouse'/.test(opening), 'a mouse parts the mist; a finger does not');
const arriveAt = opening.indexOf('function arrive(');
ok(arriveAt > 0 && /is-arriving/.test(opening) && /reduced\(\)/.test(opening.slice(arriveAt, arriveAt + 400)), 'the hero arrives far to near, never with motion reduced');
ok(/e\.persisted/.test(opening) && /getEntriesByType\('navigation'\)/.test(opening), 'a page come back to does not arrive again (review focus 5)');
ok(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\.walk-opening\.is-arriving/.test(css), 'arrival is motion-only CSS');
ok(/is-before/.test(css) && !/is-before|is-arriving|animation:[^;]*walk-sky-mist-drift/.test(outsideMotion(css)), 'nothing is hidden, moved or drifted for arrival outside the motion block');
ok(/function renderLight\(/.test(opening) && /walk-light--/.test(opening) && /R\.moonPath\(/.test(opening), 'by night the moon at its phase, by day the sun, each with a bloom');
ok(/C\.moonVeil\(state\.weather\)/.test(opening), 'the light is veiled by cloud and hidden in fog, rain and snow');
const depthAt = opening.indexOf('function depth(');
ok(depthAt > 0 && /passive: true/.test(opening.slice(depthAt, depthAt + 2400)), 'the ranges sink at their own rates as the page scrolls, on passive listeners');
const applyAt = opening.indexOf('function apply(');
ok(applyAt > 0 && !/getBoundingClientRect/.test(opening.slice(applyAt, opening.indexOf('\n    }\n', applyAt))), 'a depth frame never reads a box');

console.log('\n=== the sky\'s life ===\n');
ok(/WalkCore\.gust\(/.test(life) && !/function gust\(/.test(life), 'one wind for the whole sky, from the core');
ok(/o\.onWind\(/.test(life) && /\.wind\(/.test(opening), 'the duck\'s lantern answers the same gust');
ok(/o\.shower\(\) \? SHOWER_EVERY\[0\] \+ E\(\) \* \(SHOWER_EVERY\[1\] - SHOWER_EVERY\[0\]\) : SHOOT_EVERY\[0\] \+ E\(\) \* \(SHOOT_EVERY\[1\] - SHOOT_EVERY\[0\]\)/.test(life) && /SHOOT_EVERY = \[9, 18\]/.test(life) && /SHOWER_EVERY = \[3, 9\]/.test(life), 'a shooting star every 9–18 s, every 3–9 s on a shower\'s nights');
ok(/FLOCK_EVERY = \[28, 60\]/.test(life) && /'autumn' \|\| o\.season === 'winter'/.test(life), 'a flock every 28–60 s: geese in autumn and winter, swallows otherwise');
ok(/o\.onCloud\(/.test(life), 'a cloud crossing the light dims the scene');
ok(/o\.onEvent\(/.test(life) && /\.peek\(/.test(opening), 'the duck peeks at each event');
ok(/o\.host\.addEventListener\('click'/.test(life) && /rings\.push/.test(life) && /if \(!o\.reduce\) rings\.push/.test(life), 'tapping the sky leaves a spreading ring, and scrolling a finger leaves none; with motion reduced, no ring');
ok(/light: function \(\) \{ return hero\.lightAt; \}/.test(opening) && /lantern: function \(\) \{ return hero\.lanternAt; \}/.test(opening), 'a sky frame never reads a box: the light and the lantern are cached by the opening');
ok(!/getComputedStyle/.test(life) && (life.match(/getBoundingClientRect/g) || []).length <= 1, 'the life reads a box only when tapped');
ok(/o\.onFrame\(/.test(life) && !/function waddle|setInterval/.test(opening), 'the duck waddles from the sky\'s own loop, so it rests when the sky does');

console.log('\n=== the camera read ===\n');
ok(/if \(!useSun && body && state\.darkSky\)/.test(opening) && /note\.hidden = !spot \|\| useSun \|\| !state\.darkSky/.test(opening), 'the note says "tonight" only under the duck\'s dusk and night, never at dawn');
ok(/ctx\.clip\('evenodd'\)/.test(life) && /function outsideWords\(/.test(life), 'a shooting star, a flock or a cloud never crosses the words');
ok(/body\.constellation \.walk-opening\[data-sky\] \.walk-opening-sky \{ background: transparent; \}/.test(css), 'in star mode the universe stands behind the hero\'s silhouettes at every hour');

ok(/\.walk-opening\.is-before \.walk-opening-duck:focus-visible,[\s\S]*?\{ animation: none; opacity: 1; \}/.test(css), 'a keyboard reader who tabs in during arrival finds the duck and Listen already there');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
