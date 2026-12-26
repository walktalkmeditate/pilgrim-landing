/* =============================================
   Today's road as a fractal, on the homepage

   Run via:  node js/home-spiral.test.js
   ============================================= */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let passed = 0, failed = 0;
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; console.log('  ✗ ' + l); } };
const home = read('index.html'), script = read('js/home-spiral.js'), routes = JSON.parse(read('assets/collective-routes.json'));

console.log('\n=== the way to /within ===\n');
ok(/<a href="\/within"[^>]*><canvas id="home-spiral"[^>]*aria-hidden="true"><\/canvas><span id="home-spiral-words">[^<]+</.test(home), 'without a script the words still lead there');
const same = JSON.parse(script.match(/SAME = (\{[^}]+\})/)[1].replace(/'/g, '"'));
ok(routes.pilgrimages.every((p) => fs.existsSync(path.join(ROOT, 'assets/within', (same[p.id] || p.id) + '.json'))), 'every road the trail can walk today can be drawn');
ok(/window\.PilgrimRoad = /.test(read('js/collective-trail-view.js')) && /pilgrim:road/.test(read('js/collective-trail-view.js')), 'and the trail says which it is');
ok(!/within-(core|gl)\.js/.test(home), 'none of the drawing is loaded before it is near');
ok(/prefers-reduced-motion/.test(script) && /IntersectionObserver/.test(script), 'it holds still for those who ask, and rests out of sight');

console.log('\n=== what it replaced ===\n');
ok(!/home-sunpath|sunpath-teaser/.test(home + read('css/styles.css')) && !fs.existsSync(path.join(ROOT, 'js/home-sunpath-teaser.js')), 'the little globe is gone, with everything that drew it');
ok(/href="\/sunpath"[^>]*click-sunpath-index/.test(home), 'the Sun Path is still in the almanac');
ok(!/trail-credit|route data:/.test(home), 'so is the credit line under the trail');
const terms = read('terms.html');
ok(/open-pilgrimages/.test(terms) && /openstreetmap\.org\/copyright/.test(terms) && /opendatacommons\.org\/licenses\/odbl/.test(terms) && /ig\.fz\.ax/.test(terms) && /href="\/terms"/.test(home), 'and what the map data asks for is said in the terms, one link away');

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
