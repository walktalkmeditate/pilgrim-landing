/* Run via: node js/walkers-story-wiring.test.js — the driver keeps its promises
   without a browser: it reads only hooks the page emits, pauses off screen,
   honours reduced motion, and never touches shared files. */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
let passed = 0, failed = 0; const failures = [];
function ok(c, l) { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } }
const js = fs.readFileSync(path.join(ROOT, 'js/walkers-story.js'), 'utf8');
const page = fs.readFileSync(path.join(ROOT, 'walkers/sarah/index.html'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'css/walkers-story.css'), 'utf8');

const lives = [...js.matchAll(/(?:setText|live)\('([\w-]+)'/g)].map((m) => m[1]);
ok(lives.length >= 10, 'the driver names its live hooks (' + lives.length + ')');
lives.forEach((h) => ok(page.includes(`data-live="${h}"`), 'the page emits data-live="' + h + '"'));
ok(/IntersectionObserver/.test(js) && /visibilitychange/.test(js), 'the loop pauses off screen and in a hidden tab');
ok(/prefers-reduced-motion/.test(js), 'the driver checks reduced motion');
ok(/classList\.add\('is-live'\)/.test(js), 'JS marks the stage live; without it the page is an article');
ok(!/getBoundingClientRect\(\)[\s\S]{0,40}requestAnimationFrame/.test(js) && /function measure/.test(js), 'card positions are measured on resize, not every frame');
['.s-stage', '.s-map', '.s-phone', '.s-card', '.s-bubble', '.s-letter', '.ph-sc', '.s-close', '.app-store-badge'].forEach((sel) => ok(css.includes(sel), 'css styles ' + sel));
ok(!/walkers-story/.test(fs.readFileSync(path.join(ROOT, 'css/styles.css'), 'utf8')) && !/WalkersStory/.test(fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8')), 'nothing added to the shared styles.css or main.js');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
