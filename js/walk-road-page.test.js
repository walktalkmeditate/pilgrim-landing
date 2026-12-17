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
ok(/a\.target = '_blank'/.test(road) && /'The duck’s own site, chiefrubberduck\.org'/.test(road), 'the duck at the head of the road is a named link');
ok(/--sway/.test(road) && /var\(--sway, 0px\)/.test(css), 'each station\'s dot sits on the brush, wherever it sways');
ok(!/walk-road|WalkRoad/.test(read('css/styles.css') + read('js/main.js')), 'nothing lands in the shared files');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
