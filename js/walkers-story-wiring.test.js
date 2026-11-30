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
const page = fs.readdirSync(path.join(ROOT, 'walkers')).map((d) => path.join(ROOT, 'walkers', d, 'index.html')).filter((f) => fs.existsSync(f)).map((f) => fs.readFileSync(f, 'utf8')).filter((h) => /walker-story/.test(h)).join('\n');
const css = fs.readFileSync(path.join(ROOT, 'css/walkers-story.css'), 'utf8');

const lives = [...js.matchAll(/(?:setText|live)\('([\w-]+)'/g)].map((m) => m[1]);
ok(lives.length >= 10, 'the driver names its live hooks (' + lives.length + ')');
const detailScreen = fs.readFileSync(path.join(ROOT, 'scripts/walkers/screens/detail.mjs'), 'utf8');
const LIBRARY_ONLY = [];
lives.forEach((h) => (LIBRARY_ONLY.includes(h)
  ? ok(!page.includes(`data-live="${h}"`) && detailScreen.includes(`data-live="${h}"`), 'the driver\'s "' + h + '" is emitted by the prompt-detail screen, which no chapter shows now that every note shows the screen its path names')
  : ok(page.includes(`data-live="${h}"`), 'a story page emits data-live="' + h + '"')));
const emitters = {};
const sources = fs.readdirSync(path.join(ROOT, 'scripts/walkers/screens')).filter((f) => f.endsWith('.mjs')).map((f) => 'scripts/walkers/screens/' + f).concat('scripts/walkers/story-page.mjs');
sources.forEach((f) => [...fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(/data-live="([\w-]+)"/g)].forEach((m) => { (emitters[m[1]] = emitters[m[1]] || []).push(f); }));
const driven = new Set(lives);
const HOOKS = Object.keys(emitters);
ok(HOOKS.length >= 19, 'the screen modules and the page emit ' + HOOKS.length + ' hooks');
lives.forEach((h) => ok(!!emitters[h], 'the driver\'s "' + h + '" is emitted by ' + (emitters[h] || ['nothing']).join(', ')));
HOOKS.forEach((h) => ok(driven.has(h), 'the hook "' + h + '" (' + emitters[h][0].split('/').pop() + ') is driven, none left dead'));
ok(/matchMedia\('\(prefers-reduced-motion: reduce\)'\)/.test(js) && /motion\.addEventListener\('change'/.test(js), 'reduced motion is read live, not once at load');
ok(/lightFraction\(frac, D\.light\.pace\)/.test(js) && /\.s-light/.test(js), 'the driver walks the Honor light at its own pace');
ok(/live\('hcard'\)[^\n]*card\.end \|\| frac >= 1/.test(js) && /setText\('remaining', C\.fmtDistance\(\(1 - frac\)/.test(js), 'the Honor arrival card waits for the last moment of the walk, and Remaining counts down');
ok(/live\('clearing'\)[^\n]*t >= Number\(g\.getAttribute\('data-at'\)\)/.test(js) && /live\('seek-line'\)[^\n]*drawnFraction\(prep, frac\)/.test(js), 'the Seek map draws the walk so far and each clearing once it is reached');
ok(/\.s-light\s*\{[^}]*var\(--stone\)/.test(css) && /\.s-pin--seek/.test(css), 'css styles the Honor light and the Seek clearing');
ok(/\.s-c \.w-sound/.test(css) && /\.s-c \.w-note--cross a/.test(css), 'css styles sound buttons and crossing links in the cards');
ok(/IntersectionObserver/.test(js) && /visibilitychange/.test(js), 'the loop pauses off screen and in a hidden tab');
ok(/prefers-reduced-motion/.test(js), 'the driver checks reduced motion');
ok(/classList\.add\('is-live'\)/.test(js), 'JS marks the stage live; without it the page is an article');
ok(/setAttribute\('preserveAspectRatio', 'xMidYMid slice'\)[\s\S]{0,80}classList\.add\('is-live'\)|classList\.add\('is-live'\)[\s\S]{0,80}setAttribute\('preserveAspectRatio', 'xMidYMid slice'\)/.test(js), 'JS fills the stage (slice) once live; the static plate fits the whole route (meet)');
ok(!/getBoundingClientRect\(\)[\s\S]{0,40}requestAnimationFrame/.test(js) && /function measure/.test(js), 'card positions are measured on resize, not every frame');
['.s-stage', '.s-map', '.s-phone', '.s-card', '.s-bubble', '.s-letter', '.ph-sc', '.s-close', '.app-store-badge'].forEach((sel) => ok(css.includes(sel), 'css styles ' + sel));
ok(!/walkers-story/.test(fs.readFileSync(path.join(ROOT, 'css/styles.css'), 'utf8')) && !/WalkersStory/.test(fs.readFileSync(path.join(ROOT, 'js/main.js'), 'utf8')), 'nothing added to the shared styles.css or main.js');

console.log('\n=== the story on a phone ===\n');
const narrowCss = (css.match(/@media \(max-width: 819\.98px\) \{\n[\s\S]*?\n\}/) || [''])[0];
ok(/view\.w < 820/.test(js) && narrowCss.length > 0 && !/max-width: 820px/.test(css), 'the CSS phone layout starts exactly where the driver\'s narrow mode does (under 820 px)');
ok(/\.s-card \{[^}]*min-height: 100svh;[^}]*padding: 12svh 16px 55svh;/.test(narrowCss), 'under 820 px each card leaves 55svh after its text (67svh to the next), sized in svh so Safari\'s toolbar never moves it');
ok(!/\.s-c \{[^}]*(max-height|overflow-y)/.test(narrowCss), 'a long card is never a scroll box inside the page (the gap was chosen over a cap)');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
