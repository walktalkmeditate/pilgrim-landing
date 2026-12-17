/* =============================================
   /walk — the door: the horizon-duck carries across into the opening

   Run via:  node js/walk-door.test.js
   ============================================= */
'use strict';
const fs = require('fs');
const path = require('path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let passed = 0, failed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}

function motionBlock(css) {
  const start = css.indexOf('@media (prefers-reduced-motion: no-preference)');
  if (start < 0) return '';
  let depth = 0;
  for (let i = css.indexOf('{', start); i < css.length; i++) {
    if (css[i] === '{') depth++;
    if (css[i] === '}' && --depth === 0) return css.slice(start, i + 1);
  }
  return '';
}
function doorBlock(css) {
  let from = 0;
  for (;;) {
    const at = css.indexOf('@media (prefers-reduced-motion: no-preference)', from);
    if (at < 0) return '';
    const block = motionBlock(css.slice(at));
    if (block.includes('@view-transition')) return block;
    from = at + 1;
  }
}

const home = doorBlock(read('css/walk-story.css'));
const walk = doorBlock(read('css/walk.css'));
ok(/@view-transition\s*\{\s*navigation:\s*auto;?\s*\}/.test(home), 'the homepage opts in, only when motion is allowed');
ok(/@view-transition\s*\{\s*navigation:\s*auto;?\s*\}/.test(walk), '/walk opts in, only when motion is allowed');
ok(/\.horizon-duck\s*\{[^}]*view-transition-name:\s*walk-duck/.test(home), 'the horizon-duck is named walk-duck');
ok(/\.walk-opening-duck\s*\{[^}]*view-transition-name:\s*walk-duck/.test(walk), 'the opening duck is named walk-duck');
ok(!/@view-transition/.test(read('css/styles.css')), 'the shared stylesheet opts no page in');
ok(/<a class="walk-opening-duck" id="walk-opening-duck" href="https:\/\/chiefrubberduck\.com"/.test(read('walk.html')), 'the opening duck is in the HTML, ready before any script');
ok(/<a class="walk-opening-duck"[^>]*target="_blank"[^>]*aria-label="[^"]*\(opens in a new tab\)"/.test(read('walk.html')), 'the duck opens its site in a new tab, and says so (review)');
ok(/<link rel="stylesheet" href="css\/walk-story\.css">/.test(read('index.html')), 'the homepage loads walk-story.css');
ok(/addEventListener\('pagereveal', function \(e\) \{\s*if \(e\.viewTransition\) document\.documentElement\.setAttribute\('data-door', ''\);/.test(read('walk.html')), 'a page entered through the door knows it, before any deferred script (review)');
ok(/cameBack\(\) \|\| document\.documentElement\.hasAttribute\('data-door'\)\) return;/.test(read('js/walk-opening.js')), 'and the door is the arrival: the hero does not arrive again over it (review)');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
