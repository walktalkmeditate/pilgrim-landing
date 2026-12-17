/* =============================================
   /walk — the drawn duck: a layered SVG with poses, and the hero's link

   Run via:  node js/walk-duck.test.js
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
function outsideMotion(text) {
  let out = text, at;
  while ((at = out.indexOf('@media (prefers-reduced-motion: no-preference)')) >= 0) {
    let depth = 0, i = out.indexOf('{', at);
    for (; i < out.length; i++) { if (out[i] === '{') depth++; if (out[i] === '}' && --depth === 0) break; }
    out = out.slice(0, at) + out.slice(i + 1);
  }
  return out;
}

const duck = read('js/walk-duck.js');
const css = read('css/walk-duck.css');
const html = read('walk.html');
const opening = read('js/walk-opening.js');

ok(/window\.WalkDuck = \{ create: create \}/.test(duck), 'the duck is drawn by one module');
ok(/viewBox: '0 0 594 594'/.test(duck), 'on the PNG\'s own 594-unit grid');
ok(/'aria-hidden': 'true'/.test(duck), 'and is decoration to assistive technology; the link carries the name');
['gassho', 'walking', 'asleep'].forEach((p) => ok(new RegExp("'" + p + "'").test(duck + opening), 'it has the ' + p + ' pose'));
['peek', 'bow', 'step', 'still', 'wind', 'set'].forEach((m) => ok(new RegExp('\\b' + m + ': function').test(duck), 'it can ' + m));
ok(!/innerHTML|insertAdjacentHTML|outerHTML/.test(duck), 'it writes no markup');
ok(!/getBoundingClientRect|offsetWidth|offsetHeight/.test(duck), 'a bow restarts without reading a box');
ok(!/pduck|ProtoDuck/.test(duck + css), 'no prototype names remain');
ok(/@media \(prefers-reduced-motion: no-preference\)/.test(css) && !/animation:|transition:[^;]*transform/.test(outsideMotion(css)), 'the duck moves only when motion is allowed');

ok(/<a class="walk-opening-duck" id="walk-opening-duck" href="https:\/\/chiefrubberduck\.com" target="_blank" rel="noopener" aria-label="The duck’s own site, chiefrubberduck\.com \(opens in a new tab\)"><img src="assets\/duck\/duck-still\.png" width="128" height="128" alt=""><\/a>/.test(html), 'the hero\'s duck is a link to chiefrubberduck.com, with a still duck before any script');
ok(html.indexOf('src="js/walk-duck.js"') > 0 && html.indexOf('src="js/walk-duck.js"') < html.indexOf('src="js/walk-opening.js"'), 'drawn before the opening needs it');
ok(/<link rel="stylesheet" href="css\/walk-duck\.css">/.test(html), 'its stylesheet is linked');
ok(/WalkDuck\.create\(/.test(opening) && /replaceChildren\(duck\.el\)/.test(opening), 'the opening draws the duck in place of the still one');
ok(/getPointAtLength/.test(opening) && /function placeDuck\(/.test(opening), 'the duck stands where the road meets the ground line, measured from the line');
ok(/addEventListener\('click'[\s\S]{0,200}?\.bow\(\)/.test(opening), 'a tap on the duck bows as the site opens');
ok(!/data-pose|duck-still\.png|duck\.gif|DUCK_SRC/.test(opening), 'the PNG\'s poses are gone from the opening');
ok(/function keepDoorForBack\(/.test(opening) && /keepDoorForBack\(/.test(opening.replace(/function keepDoorForBack\(/, '')), 'going back still flies the duck home');
ok(/\.walk-opening-duck:focus-visible \{[^}]*outline: 2px solid/.test(read('css/walk.css')), 'the duck\'s link shows its focus ring');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
