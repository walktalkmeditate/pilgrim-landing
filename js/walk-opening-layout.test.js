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
ok(/isDark:/.test(opening) && /darkSky/.test(opening), 'the moon is shaded for the sky it is drawn on, not only the theme');
ok(/moonPlacement\([^)]*moonBand\(/.test(opening), 'the moon keeps to the sky above the words');
ok(/<div class="walk-opening-moon" id="walk-opening-moon" role="img"/.test(html), 'the moon is an image named by its phase, so its label is read');

console.log('\n=== the door, leaving ===\n');
ok(/addEventListener\('pageswap'/.test(opening) && /'traverse'/.test(opening), 'only going back flies the duck home; a link to the homepage lands far from its horizon');
ok(/addEventListener\('pageshow'/.test(opening), 'a duck that stayed behind is named again when the page comes back');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
