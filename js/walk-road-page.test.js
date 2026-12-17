/* =============================================
   /walk — the road: its module's safety rules and the page that mounts it

   Run via:  node js/walk-road-page.test.js
   ============================================= */
'use strict';
const fs = require('fs');
const path = require('path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const road = read('js/walk-road.js');
const css = read('css/walk-road.css');
const html = read('walk.html');
const walk = read('js/walk.js');
const gone = (f) => !fs.existsSync(path.join(__dirname, '..', f));
const CDN = 'https://cdn.jsdelivr.net/gh/walktalkmeditate/rubberduck-walk@main/';

let passed = 0, failed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}

console.log('\n=== the road module ===\n');
ok(!/innerHTML|insertAdjacentHTML|outerHTML/.test(road), 'feed text only ever reaches the page as text');
const tick = (road.match(/function tick\(s, force\) \{[\s\S]*?\n  \}\n/) || [''])[0];
ok(tick.length > 0 && !/getBoundingClientRect|offset(Top|Height|Width|Left)|client(Width|Height)|getComputedStyle/.test(tick), 'a scroll frame never reads a box');
ok(/s\.reduce \? Infinity/.test(road), 'with motion reduced the whole road is inked at once');
ok(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?\.walk-station-body \{[^}]*opacity: 0/.test(css), 'stations wait for the ink only when motion is allowed');
ok(/addEventListener\('focusin'/.test(road), 'a keyboard reader who tabs ahead of the ink brings it along');
ok(/filterUnits: 'userSpaceOnUse'/.test(road) && /TILE = 1600/.test(road), 'the ink is drawn in bands, each filtered over its whole band');
ok(/sizeOf\(s\) !== s\.size/.test(road), 'a resize that leaves the road\'s size alone (iOS showing its bar) redraws nothing');
ok(/function readingPlace\(\)[\s\S]*?seen\.y/.test(road), 'the reader\'s place is judged from the page before the resize');
ok(/overflow-x: clip/.test(css), 'drifting mist never scrolls the page sideways');
ok(/'An earlier day of rest'/.test(road) && /aria-disabled/.test(road), 'a rest\'s buttons are named, and say when they are at an end');
ok(/\.walk-rest-step \{[^}]*width: 2\.75rem;[^}]*height: 2\.75rem/.test(css), 'and are big enough to touch');
ok(/'watching ' \+ watch\.name/.test(road) && /line\.heard/.test(road), 'a rest names what the duck watches, and keeps what it heard');
ok(/kmSinceLastEntry/.test(road) && /e\.author/.test(road), 'a station keeps the old journal\'s weather, distance and a letter\'s author');
ok(/--sway/.test(road) && /var\(--sway, 0px\)/.test(css), 'each station\'s dot sits on the brush, wherever it sways');
ok(!/walk-road|WalkRoad/.test(read('css/styles.css') + read('js/main.js')), 'nothing lands in the shared files');

console.log('\n=== the page ===\n');
ok(/<link rel="stylesheet" href="css\/walk-road\.css">/.test(html), 'its stylesheet is linked');
const order = ['js/walk-core.js', 'js/walk-road-core.js', 'js/walk-opening.js', 'js/walk-road.js', 'js/walk.js'].map((f) => html.indexOf('src="' + f + '"'));
ok(order.every((i, k) => i > 0 && (k === 0 || i > order[k - 1])), 'scripts load the cores first and the page last');
ok(/<section class="walk-road-section" aria-label="The duck’s road">\s*<div class="walk-roads" id="walk-road"><\/div>/.test(html), 'the road mounts into its own section');
ok(!/walk-unroll|walk-scroll|WalkScroll/.test(html + walk), 'the hand-scroll is gone from the page');
ok(['js/walk-scroll.js', 'js/walk-scroll-core.js', 'css/walk-scroll.css', 'js/walk-scroll-core.test.js', 'js/walk-scroll-page.test.js', 'scripts/walk/check-unroll.mjs'].every(gone), 'and so are its files');
ok(!/walk-journey|walk-stage-seal|walk-goshuin-row/.test(html) && !/renderJourney|renderStageSeal|renderSealBook|buildPathSvg/.test(walk), 'the old journal, its corner seal and the seal book are gone');
ok(/id="sumi-dot"/.test(html) && /id="brush-fiber"/.test(html) && !/id="(walk-fiber|walk-bleed|sumi-dot-2|sumi-dot-3|paper-grain)"/.test(html), 'only the filters still drawn with are defined');
ok(/<noscript><style>\.walk-opening-words \{ opacity: 1 !important; \} #walk-state-line \{ display: none; \}<\/style><\/noscript>/.test(html), 'without script the opening\'s words still show');
ok(/<noscript><p class="walk-state-line">The duck’s road is drawn by script\.<\/p><\/noscript>/.test(html), 'and say why the road is missing');
ok(!/walk-entry|walk-dot-|walk-path-|walk-journey|walk-still|walk-stage-seal|walk-duck-marker/.test(read('css/walk.css')), 'the journal\'s rules are gone from walk.css');

console.log('\n=== the page mounts it ===\n');
ok(/try \{\s*window\.WalkRoad\.mount\(/.test(walk), 'walk.js mounts the road; a failed road cannot take the opening down');
ok(/placeDays\(items, profile\)/.test(walk) && /kms,/.test(walk), 'the days are placed once, for the opening and the road');
ok(/almanac\.ics/.test(walk) && /departureDate\(/.test(walk), 'the page reads the almanac for the day the duck may set out');

console.log('\n=== following the duck quietly (rubberduck-walk) ===\n');
ok(html.includes('<link rel="alternate" type="application/atom+xml" title="duck tabi" href="' + CDN + 'feed.xml">'), 'a feed reader finds the duck\'s words from the page');
const follow = (html.match(/<p class="walk-follow">[\s\S]*?<\/p>/) || [''])[0];
ok(follow.includes('href="' + CDN + 'feed.xml"') && follow.includes('href="' + CDN + 'thresholds.xml"'), 'the footer offers its words and its arrivals and departures');
ok(follow.includes('href="webcal://cdn.jsdelivr.net/gh/walktalkmeditate/rubberduck-walk@main/almanac.ics"'), 'and its calendar');

console.log('\n=== the shelf ===\n');
ok(/<div class="walk-shelf" id="walk-shelf" role="group" aria-label="Finished pilgrimages" hidden><\/div>\s*<div class="walk-unfurled" id="walk-unfurled" hidden><\/div>/.test(html), 'the shelf and the place a road unfurls sit below the road');
ok(/p\.route !== feed\.duck\.route && p\.archive/.test(walk), 'it holds every finished road but the one the duck is on');
ok(/setAttribute\("aria-expanded", "true"\)/.test(walk) && /aria-controls", "walk-unfurled"/.test(walk), 'a seal says whether its road is open, and which box it opens');
ok(/"The road could not be unfurled just now\."/.test(walk) && /"Unfurling…"/.test(walk), 'loading and failing are said, in sentences');
ok(/mine !== unfurlToken/.test(walk), 'a slow archive cannot unfurl over a later tap');
ok(/\.walk-shelf-seal \{[^}]*min-height: 44px/.test(css), 'a seal is big enough to touch');

console.log('\n=== typography ===\n');
ok(/\.walk-station-text \{[^}]*text-wrap: pretty/.test(css), 'a day\'s words never end on a lone word');
ok(/\.walk-opening-offering p \{[^}]*text-wrap: pretty/.test(read('css/walk.css')), 'nor does the offering in the opening');
ok(/\.walk-station-place \{[^}]*text-wrap: balance/.test(css), 'and a long place name wraps evenly');


console.log('\n=== the critique\'s pass ===\n');
ok(/el\(i === 0 \? 'h2' : 'p', i === 0 \? 'walk-road-plate-title' : ''/.test(road), 'a finished road\'s name is a heading, so a reader can jump to it');
ok(/when\.setAttribute\('aria-live', 'polite'\)/.test(road), 'stepping through a rest announces the day as well as its words');
ok(/5: \[\[27, 12\.5\]/.test(road) && /slice\(0, 6\)/.test(road), 'a place of five or six kanji is sealed whole, in two columns');
ok(/\.walk-station-body \{[^}]*max-width: 31rem/.test(css), 'a day\'s words stop short of the region\'s name in the margin');
ok(/max-width: 640px\)[\s\S]*\.walk-station-rain \{ display: none; \}/.test(css), 'on a phone the margin\'s rain no longer crosses the words; the stroke\'s bleed says it');
ok(/\.walk-shelf-seal span \{[^}]*text-decoration: underline dotted/.test(css) && /\.walk-shelf-seal-mark \{[^}]*rotate\(-2deg\)/.test(css), 'a shelf seal looks like something to open, even without hover');
ok(/:root \{[^}]*--road-mist-gold: rgba\(236, 220, 182, 0\.4\)/.test(css), 'the light gold mist is a haze, not a highlighter');
ok(/window\.scrollTo\(\{ top: [^}]*behavior: 'instant' \}\)/.test(road), 'keeping the reader\'s place is a jump cut, never the site\'s smooth scroll (review)');

console.log('\n=== the deferred pass ===\n');
ok(/\.walk-station-glyph \{[^}]*filter: grayscale\(1\)/.test(css), 'the duck\'s glyphs are set in the ink\'s own tone, not full color');
ok(/@media \(prefers-reduced-motion: reduce\) \{[^@]*\.walk-shelf-seal-mark,\s*\.walk-station-rain \{ transition: none; \}/.test(css), 'with motion reduced, the shelf seal and the margin rain do not ease either');
ok(/try \{\s*unfurled = window\.WalkRoad\.mount\(/.test(walk), 'an archive that cannot be drawn says so like one that cannot be fetched');
ok(!/walk-road|WalkRoad/.test(read('css/styles.css')) && !/Shikoku Henro/.test(html), 'the page no longer says the duck is on the Shikoku Henro: its road changes');
console.log('\n=== the road, a brush ===\n');
ok(/R\.brushWidths\(/.test(road) && /R\.ribbonPath\(/.test(road), 'the road is a brush ribbon, widened by the core');
ok(/walk-road-ribbon/.test(road) && /walk-road-bristle/.test(road) && /walk-road-glow/.test(road), 'with dry-brush edges, faint bristles and a glow for the dark');
ok(/baseFrequency: '0\.35 0\.05'/.test(road), 'its edges are displaced like a dry brush');
ok(/walk-road-bead/.test(road) && /R\.BASE_W/.test(road), 'a wet bead rides the tip, as wide as the brush there');
ok(!/duckLink|walk-duck-link|chiefrubberduck\.org/.test(road + css) && !/duck: \{ still/.test(walk), 'the road no longer carries its own duck link; the hero\'s duck is the link');
ok(/\[data-theme="dark"\][^{]*\.walk-road-ribbon \{[^}]*fill:/.test(css), 'in the dark the brush is a pale moonlit line');
ok(/<svg class="walk-trail" id="walk-trail" aria-hidden="true"><\/svg>/.test(html), 'one path runs from the duck into the road');
ok(/WalkOpening\.path\(\)/.test(walk) && /fonts\.ready\.then/.test(walk), 'drawn after the road mounts, and again once the fonts settle');
const pathAt = read('js/walk-opening.js').indexOf('function drawPath(');
ok(pathAt > 0 && /R\.ribbonPath\(/.test(read('js/walk-opening.js').slice(pathAt, pathAt + 2600)), 'the path is the same brush as the road');

console.log('\n=== the walker and a day\'s ceremony ===\n');
ok(/WalkDuck\.create\(\{ pose: 'walking' \}\)/.test(road) && /o\.walker && window\.WalkDuck && !o\.reduce/.test(road), 'a small henro duck walks the road, never with motion reduced');
ok(/s\.walkerBox = hidden\(/.test(road), 'the walker is decoration');
ok(/a\.item\.kind === 'stillness' && Math\.abs\(y - a\.y\) < REST_REACH/.test(road), 'it sits in gassho inside each rest\'s ensō');
ok(/s\.walker\.bow\(\)/.test(road), 'and bows at the road\'s foot');
const stampAt = road.indexOf('function stamp(');
const stampBody = road.slice(stampAt, road.indexOf('\n  }\n', stampAt));
ok(stampAt > 0 && !/getBoundingClientRect|offset(Top|Left|Width|Height)/.test(stampBody), 'a stamp\'s halo is drawn inside its seal, never measured');
ok(/insertBefore\(halo, el\.firstChild\)/.test(stampBody) && /url\(#seal-halo\)/.test(stampBody) && /<radialGradient id="seal-halo"/.test(html), 'the halo blooms from the seal\'s own center');
ok(/crossed > BURST/.test(road), 'a jump past many days inks them at once, without the show');
ok(/running \|\| crossed > BURST/.test(road) && /JUMP = \{ screens: 1\.5, ms: 400 \}/.test(road), 'and a smooth jump, judged by distance over time, is a jump too (review)');
const walkAt = road.indexOf('function walk(');
const walkBody = road.slice(walkAt, road.indexOf('\n  }\n', walkAt));
ok(walkAt > 0 && !/getBoundingClientRect|offset(Top|Height|Width|Left)|client(Width|Height)|getComputedStyle/.test(walkBody), 'a walker frame never reads a box');
ok(/@media \(prefers-reduced-motion: no-preference\) \{[\s\S]*?walk-write-in/.test(css) && /\.walk-station\.is-quiet \.walk-station-body \{[^}]*animation: none/.test(css), 'the words write themselves in only when motion is allowed, and not on a jump');
ok(!/\.walk-station-body \{[^}]*mask-image/.test(css.replace(/@keyframes walk-write-in \{[\s\S]*?\n\}/, '')), 'a written day keeps no mask: the mask lives only in the write-in (review)');
ok(/function crossbar\(/.test(road) && /pathLength: 1/.test(road) && /\.walk-road-cross path \{[^}]*stroke-dashoffset: 1/.test(css), 'sacred places cross the road as small bars, drawn as the ink reaches them');

console.log('\n=== time passing, and the road\'s end ===\n');
ok(/C\.gapNote\(s\.items\[i\], s\.items\[i \+ 1\]\)/.test(road) && /walk-road-gap/.test(road), 'between days with a gap, a quiet note of what passed');
ok(/SEASON_KANJI/.test(road) && /walk-road-season/.test(road) && /\.lang = 'ja'/.test(road), 'where the season turns, its kanji faint beside the stroke');
const endAt = road.indexOf('function ending(');
const endBody = road.slice(endAt, road.indexOf('\n  }\n', endAt));
ok(endAt > 0 && /walk-road-ending-enso/.test(endBody) && /line\.insertBefore\(ring, line\.firstChild\)/.test(endBody) && /press\(mark, 0\)/.test(endBody), 'at the oldest day an ensō draws at the road\'s foot, and 鴨 beside it is pressed');
ok(/s\.originAt/.test(road) && /s\.homing/.test(road), 'and the walker settles inside it before it bows');
ok(/WalkRoadCore\.regionTint\(/.test(walk) && /walk-wash/.test(walk) && /onRegion: washFor/.test(walk), 'the province the ink is crossing washes faintly over the page');
ok(/<div class="walk-wash" id="walk-wash" aria-hidden="true"><\/div>/.test(html), 'the wash is decoration');
ok(/\.walk-region span \{[^}]*white-space: nowrap/.test(css), 'a region\'s name is one column, never wrapped');
ok(/chars \* REGION_CHAR \+ REGION_PAD/.test(road), 'in a box at least as tall as the name');
ok(/@media \(prefers-reduced-motion: reduce\) \{[^}]*\.walk-road-gap \{ opacity: 1; \}/.test(css), 'with motion reduced the notes simply show');
ok(!/alive-|pduck|ProtoDuck|AliveSound/.test(road + css + html + walk + read('js/walk-opening.js') + read('css/walk.css') + read('js/walk-sky-life.js') + read('css/walk-duck.css') + read('js/walk-duck.js')), 'no prototype names remain anywhere');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
