/* =============================================
   /walk — the unroll's page wiring and its safety rules

   Run via:  node js/walk-scroll-page.test.js
   ============================================= */
'use strict';
const fs = require('fs');
const path = require('path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const html = read('walk.html');
const js = read('js/walk-scroll.js');
const css = read('css/walk-scroll.css');
const walk = read('js/walk.js');

let passed = 0, failed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}

console.log('\n=== the page ===\n');
ok(/<section class="walk-unroll" id="walk-unroll"[^>]*hidden>/.test(html), 'the scroll starts hidden: without its script the journal is the page');
ok(html.indexOf('id="walk-unroll"') > html.indexOf('class="walk-opening-after"') && html.indexOf('id="walk-unroll"') < html.indexOf('<main class="walk-main">'), 'between the opening and the journal');
const order = ['js/walk-core.js', 'js/walk-scroll-core.js', 'js/walk-opening.js', 'js/walk-scroll.js', 'js/walk.js'].map((f) => html.indexOf('src="' + f + '"'));
ok(order.every((i, k) => i > 0 && (k === 0 || i > order[k - 1])), 'scripts load core first, page last');
ok(/<link rel="stylesheet" href="css\/walk-scroll\.css">/.test(html), 'its stylesheet is linked');
ok(['walk-fiber', 'walk-bleed'].every((id) => html.includes('id="' + id + '"')), 'its ink filters are defined');
ok(/linearGradient', \{ id: [^}]*gradientUnits: 'userSpaceOnUse'[^}]*y2: s\.H/.test(js) && !/walk-ridge-wash|walk-ground-wash/.test(html), 'each tile carries its own washes, sized in pixels to the stage, so tiles join without a seam');
ok(['walk-fiber', 'walk-bleed'].every((id) => new RegExp('<filter id="' + id + '" filterUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%"').test(html)), 'the ink filters cover the whole tile: a level stretch of ground has no height to size them by');
ok(/viewBox: '0 0 '/.test(js) && /url\(#walk-fiber\)/.test(css), 'each tile draws in its own space from 0, so a tile-sized filter fits it');

console.log('\n=== safety ===\n');
ok(!/innerHTML|insertAdjacentHTML|outerHTML/.test(js), 'feed text only ever reaches the page as text');
ok(/prefers-reduced-motion: reduce/.test(js) && /CSS\.supports\('position', 'sticky'\)/.test(js) && /MIN_PINNED_H = 560/.test(js), 'pinned only with motion allowed, sticky and svh, and a tall enough screen');
ok(/function apply\(\)[\s\S]*root\.hidden = true[\s\S]*classList\.remove\('walk-unrolled'\)/.test(js), 'unpinning hides the scroll and gives the journal back');
ok(/body\.walk-unrolled \.walk-journey/.test(css), 'the journal steps aside only while the scroll is pinned');
ok(/body\.walk-unrolled \.walk-stage-seal/.test(css), 'and so does the corner seal, which would sit on the scroll\'s ground');
ok(/w\.condition === 'cloud'/.test(js) &&/Math\.min\(h, s\.H \* 0\.14\)/.test(js), 'overcast is a low band of cloud, not a gray blot over the sky');
ok(!/walk-unroll|walk-scroll/.test(read('css/styles.css')) && !/WalkScroll/.test(read('js/main.js')), 'nothing lands in the shared files');

console.log('\n=== the page mounts it ===\n');
ok(/window\.WalkScroll\.mount\(/.test(walk) && /Core\.groupRest\(entries\)\.slice\(\)\.reverse\(\)/.test(walk), 'walk.js hands over the days, oldest first');
ok(/try \{\s*window\.WalkScroll\.mount/.test(walk), 'a failed scroll cannot take the journal down');

console.log('\n=== following the duck quietly (rubberduck-walk) ===\n');
const CDN = 'https://cdn.jsdelivr.net/gh/walktalkmeditate/rubberduck-walk@main/';
ok(html.includes('<link rel="alternate" type="application/atom+xml" title="duck tabi" href="' + CDN + 'feed.xml">'), 'a feed reader finds the duck\'s words from the page');
const follow = (html.match(/<p class="walk-follow">[\s\S]*?<\/p>/) || [''])[0];
ok(follow.includes('href="' + CDN + 'feed.xml"') && follow.includes('href="' + CDN + 'thresholds.xml"'), 'the footer offers its words and its arrivals and departures');
ok(follow.includes('href="webcal://cdn.jsdelivr.net/gh/walktalkmeditate/rubberduck-walk@main/almanac.ics"') && follow.includes('calendar.google.com/calendar/render?cid=webcal%3A%2F%2Fcdn.jsdelivr.net%2Fgh%2Fwalktalkmeditate%2Frubberduck-walk%40main%2Falmanac.ics'), 'and its calendar, for Apple and Outlook or Google');
ok(/almanac\.ics/.test(walk) && /departureDate\(/.test(walk), 'the page reads the almanac for the day the duck may set out');
ok(/The duck may set out on /.test(js) && /quarterMoons\(/.test(js), 'the blank paper counts the moons to that day');
ok(/watching /.test(js) && /line\.heard/.test(js), 'a rest names what the duck watches, and keeps what it heard');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
