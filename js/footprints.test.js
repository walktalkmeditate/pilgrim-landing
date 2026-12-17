/* =============================================
   Footprints — someone walked past, heading on

   Run via:  node js/footprints.test.js

   The homepage's two footprint dividers, into the walk story and out of
   it, are a trail of bare soles pressed in ink. Checked on the page:
   - two trails, six prints each, left and right in turn;
   - one sole, drawn once and pressed by every print, each through an
     ink-grain filter that exists, the grain varying from print to print;
   - a walker's gait: the left foot is the right one mirrored, on its own
     side of the line, and both toe out by the same angle;
   - each print lands dark and settles, older ones fainter, and stands
     still under reduced motion;
   - the shared stylesheet carries none of it: only this page has them.
   ============================================= */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const shared = fs.readFileSync(path.join(ROOT, 'css', 'styles.css'), 'utf8');

let passed = 0, failed = 0;
const failures = [];

function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}

function rule(selector) {
  const at = html.indexOf(selector + ' {');
  return at === -1 ? '' : html.slice(at, html.indexOf('}', at));
}

console.log('\n=== two trails, left and right in turn ===\n');

const trails = html.match(/<div class="divider-footprints" aria-hidden="true">[\s\S]*?\n    <\/div>/g) || [];
ok(trails.length === 2, 'two trails: into the walk story and out of it  (' + trails.length + ')');
const ids = (html.match(/<filter id="(print-ink-[a-z])"/g) || []).map(function (f) { return f.slice(12, -1); });
trails.forEach(function (trail, t) {
  const prints = trail.match(/<svg class="footprint footprint--[lr]"[^>]*>[\s\S]*?<\/svg>/g) || [];
  ok(prints.length === 6, 'trail ' + (t + 1) + ' has six prints  (' + prints.length + ')');
  const feet = prints.map(function (p) { return /footprint--([lr])/.exec(p)[1]; }).join('');
  ok(feet === 'lrlrlr', 'trail ' + (t + 1) + ' steps left, right, left…  (' + feet + ')');
  const order = prints.map(function (p) { return +(/--i:(\d+)/.exec(p) || [0, -1])[1]; }).join();
  ok(order === '0,1,2,3,4,5', 'and numbers its steps in the order they land');
  ok(prints.every(function (p) { return /<use href="#print-sole" filter="url\(#(print-ink-[a-z])\)"\/>/.test(p); }),
    'every print presses the one sole through an ink filter');
  const used = prints.map(function (p) { return /url\(#(print-ink-[a-z])\)/.exec(p)[1]; });
  ok(used.every(function (u) { return ids.indexOf(u) !== -1; }), 'and every filter it names is on the page');
  ok(used.every(function (u, i) { return i === 0 || u !== used[i - 1]; }), 'no two prints in a row share their grain');
});
ok((html.match(/<symbol id="print-sole"/g) || []).length === 1, 'the sole is drawn once');
ok(ids.length >= 3 && new Set(ids.map(function (id) {
  return (new RegExp('<filter id="' + id + '"[\\s\\S]*?seed="(\\d+)"').exec(html) || [])[1];
})).size === ids.length, 'its grain comes in three or more seeds  (' + ids.join(', ') + ')');

console.log('\n=== a walker\'s gait ===\n');

const left = rule('.footprint--l');
const right = rule('.footprint--r');
const turn = function (r) { return +(/rotate\(([\d.]+)deg\)/.exec(r) || [0, NaN])[1]; };
const side = function (r) { return (/translateY\((-?[\d.]+)px\)/.exec(r) || [0, NaN])[1]; };
ok(/scaleX\(-1\)\s*;/.test(left) && !/scaleX/.test(right), 'the left foot is the right one, mirrored');
ok(+side(left) < 0 && +side(right) > 0 && +side(left) === -side(right), 'each foot keeps its side of the line, as far out as the other');
ok(turn(left) < 90 && turn(right) > 90 && 90 - turn(left) === turn(right) - 90,
  'both toe out from the way they walk, by the same angle  (' + (turn(right) - 90) + '°)');

console.log('\n=== pressed, then settling ===\n');

const press = (html.match(/@keyframes print-press \{[\s\S]*?\n    \}/) || [''])[0];
const spread = (html.match(/@keyframes print-spread \{[\s\S]*?\n    \}/) || [''])[0];
ok(/0%\s*\{[^}]*opacity:\s*0/.test(press) && /0%\s*\{[^}]*scale\(1\.\d+\)/.test(spread),
  'a print lands from nothing, a touch large, as ink spreads');
ok(/\.footprint\.visible use \{[^}]*animation:\s*print-spread/.test(html),
  'the spread scales the sole inside the print, so the print keeps its turn and its side');
ok(/100%\s*\{[^}]*opacity:\s*var\(--rest\)/.test(press), 'and settles to its own rest');
ok(/--rest:\s*calc\([\d.]+ \+ [\d.]+ \* var\(--i\)\)/.test(rule('.footprint')), 'the older the step, the fainter it rests');
ok(/\.footprint\.visible \{[^}]*animation:\s*print-press/.test(html), 'each presses in, one by one, as the trail comes into view');
const still = (html.match(/@media \(prefers-reduced-motion: reduce\) \{\s*\.footprint[\s\S]*?\n    \}/) || [''])[0];
ok(/animation:\s*none/.test(still) && /opacity:\s*var\(--rest\)/.test(still), 'under reduced motion they stand at rest, unanimated');

console.log('\n=== only this page ===\n');

ok(!/\.footprint\b|divider-footprints/.test(shared), 'the shared stylesheet carries no footprint rules');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) {
  console.log('\nFailures:');
  failures.forEach(function (f) { console.log('  - ' + f); });
  process.exit(1);
}
