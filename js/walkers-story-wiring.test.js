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

ok(/setStyle\(fogs\[f\], '--sun'/.test(js) && !/setStyle\(stage, '--sun'/.test(js), 'the sunrise opacity is written on the fog layers, never on the stage, so a scroll frame does not restyle the 2 400 map elements');

const base = fs.readFileSync(path.join(ROOT, 'css/walkers-base.css'), 'utf8');
ok(/@media \(prefers-reduced-motion: reduce\) \{\s*html \{ scroll-behavior: auto; \}/.test(base), 'under reduced motion the page jumps to an anchor or a scroll, because the walker pages do not load animations.css, which carries the site\'s opt-out of styles.css\'s smooth scroll');

console.log('\n=== the story on a phone ===\n');
const narrowCss = (css.match(/@media \(max-width: 819\.98px\) \{\n[\s\S]*?\n\}/) || [''])[0];
ok(/view\.w < 820/.test(js) && narrowCss.length > 0 && !/max-width: 820px/.test(css), 'the CSS phone layout starts exactly where the driver\'s narrow mode does (under 820 px)');
ok(/\.s-card \{[^}]*min-height: 100svh;[^}]*padding: 12svh 16px 55svh;/.test(narrowCss), 'under 820 px each card leaves 55svh after its text (67svh to the next), sized in svh so Safari\'s toolbar never moves it');
ok(!/\.s-c \{[^}]*(max-height|overflow-y)/.test(narrowCss), 'a long card is never a scroll box inside the page (the gap was chosen over a cap)');
ok(/D\.recordings\.forEach\(function \(r, i\) \{ fillWords\(r\.words\); bubbleW\[i\] = bubble\.offsetWidth; bubbleH\[i\] = bubble\.offsetHeight; \}\)/.test(js.match(/function measure\(\) \{[\s\S]*?\n  \}/)[0]), 'each voice bubble is measured in measure(), never per frame');
ok(/written\.delete\(bubble\); bubble\.style\.left = '0px';/.test(js), 'it is measured at left 0, so its wrap matches where it is drawn, and its cached writes are dropped');
ok(/\.s-bubble \{ width: max-content; max-width: 220px;/.test(narrowCss), 'on a phone the bubble\'s width does not shrink near the edge, so the measured height holds wherever it is placed');
ok(/C\.bubbleY\(pt\.y, textBottom, floor, box, GUTTER\)/.test(js) && /textBottom = narrow \? view\.boxes\[st\.index\]\.bottom - \(probe - view\.h \* 0\.55\)/.test(js), 'the bubble sits between the card\'s text and the phone, from cached rects and the scroll probe');
const fade = (js.match(/function fadeLabels[\s\S]*?\n  \}/) || [''])[0];
ok(/C\.labelCovered\(/.test(fade) && !/getBoundingClientRect|getBBox|offset(Width|Height)/.test(fade), 'labels fade by projection with the frame\'s camera, no layout read');
ok(/if \(hide !== l\.hidden\)/.test(fade) && !/\{\s*\w+:|\[\s*\]|\bnew\b|\.map\(|\.concat\(/.test(fade), 'label writes are diffed and the loop allocates nothing');
ok(/fadeLabels\(vb, .*, narrow \|\| card\.camera === 'follow', narrow \? 0 : view\.cardsRight \+ GUTTER\);/.test(js), 'a name cut by the edge fades on a phone; under the cards too on a desktop, but only while following (the approved desktop overviews are untouched)');
ok(/\.bm-lb\.is-under, \.s-pin\.is-under \.s-wp-tag, \.s-pin\.is-under \.s-wp-label \{ opacity: 0; \}/.test(css), 'css fades a covered name or waypoint tag');
ok(/watch\.observe\(cardsEl\);\s*if \(close\) watch\.observe\(close\);/.test(js) && /e\.target === close && back\) back\.classList\.toggle\('is-away', e\.isIntersecting\)/.test(js), 'the stage\'s observer also watches the close and sends the back link away');
ok(/e\.target === cardsEl\) visible = e\.isIntersecting/.test(js), 'the loop still runs on the cards alone, whatever the close does');
ok(/\.walkers-back\.is-away \{[^}]*opacity: 0;[^}]*visibility: hidden;/.test(narrowCss), 'on a phone the away pill fades and leaves the tab order; on a desktop it stays');
ok(/setStyle\(ghostHalo, 'opacity', card\.ghost/.test(js) && /\.s-ghost-halo \{[^}]*stroke: #1A1815;/.test(css), 'the ghost route has a halo in the ground colour, shown with it');
ok(/\.s-ghost-halo \{[^}]*vector-effect: non-scaling-stroke;/.test(css) && /\.s-ghost \{[^}]*vector-effect: non-scaling-stroke;/.test(narrowCss) && !/\.s-ghost \{[^}]*vector-effect/.test(css.replace(narrowCss, '')), 'the halo, and on a phone the ghost itself, keep a screen width; the desktop ghost is untouched');
ok(/right: vw - 16 - LABEL_ROOM/.test(js), 'a phone overview leaves room right of the route for its last place name');

ok(/fonts\.ready\.then\(remeasure\)/.test(js) && /function remeasure\(\) \{ bubbleMeasuredAt = -1; measure\(\); \}/.test(js), 'when the web fonts arrive, the bubbles are measured again at the same width');
ok(/view\.w < 820 \? phone\.offsetHeight \* 0\.5/.test(js), 'on a phone, the phone\'s top comes from its untransformed height, not a mid-transition rect');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
