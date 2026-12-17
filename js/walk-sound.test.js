/* =============================================
   /walk — Listen: bells synthesized on request, never a file, never unasked

   Run via:  node js/walk-sound.test.js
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

const sound = read('js/walk-sound.js');
const html = read('walk.html');
const opening = read('js/walk-opening.js');
const css = read('css/walk.css');

ok(/window\.WalkSound = /.test(sound), 'one module makes the page\'s sounds');
ok(/var on = false/.test(sound), 'off until asked');
ok(/new \(window\.AudioContext \|\| window\.webkitAudioContext\)/.test(sound) && sound.indexOf('new (window.AudioContext') > sound.indexOf('function toggle('), 'no audio context exists until the visitor presses Listen');
ok(!/\.(mp3|ogg|wav|m4a)\b|new Audio\(/.test(sound), 'every sound is synthesized; no file is fetched');
ok(/if \(!on \|\| !ctx\) return;/.test(sound), 'a bell asked for while off is silent');
ok(/ctx\.suspend\(\)/.test(sound), 'turned off, the audio stops rather than idling');
ok(/<button type="button" class="walk-listen" id="walk-listen" aria-pressed="false">Listen<\/button>/.test(html), 'Listen is a real button that says whether it is on');
ok(/setAttribute\('aria-pressed', String\(/.test(opening) && !/textContent = on \?/.test(opening), 'pressing it says so, and its name stays the same');
ok(html.indexOf('src="js/walk-sound.js"') > 0 && html.indexOf('src="js/walk-sound.js"') < html.indexOf('src="js/walk-opening.js"'), 'loaded before the opening');
ok(/\.walk-listen:focus-visible \{[^}]*outline: 2px solid/.test(css), 'its focus ring shows');
ok(/\.walk-listen \{[^}]*min-height: 44px/.test(css), 'and it is big enough to touch');
ok(/WalkSound\.water\(/.test(opening), 'by the falls it adds the water, while the hero is seen');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
