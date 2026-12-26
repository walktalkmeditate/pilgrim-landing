/* =============================================
   Within: the page around the drawing

   Run via:  node js/within-page.test.js
   ============================================= */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), has = (p) => fs.existsSync(path.join(ROOT, p));
let passed = 0, failed = 0;
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; console.log('  ✗ ' + l); } };
const page = read('within.html'), script = read('js/within.js'), css = read('css/within.css'), core = require('./within-core.js');
const roads = [...page.matchAll(/<option value="([^"]+)">([^<]+)</g)].map((m) => [m[1], m[2]]).filter((r) => !['own', 'all'].includes(r[0]));

console.log('\n=== nothing leaves ===\n');
ok(![script, read('js/within-core.js'), read('js/within-gl.js'), read('js/within-scene.js'), read('js/within-keep.js'), read('js/pilgrim-file.js')].some((s) => /XMLHttpRequest|sendBeacon|WebSocket|umami|geolocation|localStorage|indexedDB|FormData|document\.cookie/.test(s)) && (script.match(/fetch\(/g) || []).length === (script.match(/fetch\('\/assets\/within\//g) || []).length, 'nothing is fetched but our own roads and our own made-up year');
ok(!/fetch\(/.test(['pilgrim-file', 'within-core', 'within-gl', 'within-scene', 'within-keep'].map((n) => read('js/' + n + '.js')).join()), 'and what reads a file cannot fetch at all');
ok(/Drop your \.pilgrim file/.test(page) && (page.match(/Nothing is uploaded/g) || []).length >= 2 && /data-exclude-hash="true"/.test(page), 'the page says so where a file is asked for, and again where it is let go');
ok(!/<input[^>]*accept=/.test(page), 'a phone that does not know what a .pilgrim is can still choose one');
ok(!/innerHTML/.test(script), 'a file’s words are never markup');

console.log('\n=== every road, every pattern ===\n');
ok(roads.length === 9 && roads.every((r) => has('assets/within/' + r[0] + '.json')), 'nine roads can be chosen, and are there');
for (const [id, name] of roads) {
  const d = JSON.parse(read('assets/within/' + id + '.json')), about = (script.match(new RegExp("'" + id + "': '([^']+)'")) || [])[1] || '';
  ok(d.id === id && d.name === name && about.startsWith(d.km.toLocaleString('en-US') + ' km'), name + ' is called what it is, and is as long as we say');
}
const folds = [...page.matchAll(/data-fold="([^"]+)"/g)].map((m) => m[1]);
ok(folds.join() === core.FOLDS.join() && folds.every((f) => new RegExp('\\b' + f + ': [\'"]').test(script)), 'each pattern has a button and a line about it');

ok(/value="all"/.test(page) && /\ball: '/.test(script), 'and all nine can be wound together');
ok(/anyone who has the file can/.test(page) && /id="file-two"/.test(page), 'whoever is asked for a second file is told what else is in it');
const year = require('../scripts/bake-a-year.js').make();
ok(year.equals(fs.readFileSync(path.join(ROOT, 'assets/within/a-year.pilgrim'))) && /made-up year/.test(page) && /A made-up year: /.test(script), 'the year for those who have none is made up, and says so');

console.log('\n=== everything is there ===\n');
ok([...page.matchAll(/(?:src|href)="\/((?:js|css|assets)\/[^"]+)"/g)].every((m) => has(m[1])), 'the page finds its files');
ok([...script.matchAll(/\$\('([^']+)'\)/g)].every((m) => page.includes(`id="${m[1]}"`)), 'the script finds its page');
ok(has('assets/og-within.png') && page.includes('https://pilgrimapp.org/assets/og-within.png'), 'the link card exists');
ok(read('sitemap.xml').includes('https://pilgrimapp.org/within<') && read('llms.txt').includes('https://pilgrimapp.org/within)'), 'the sitemap and llms.txt know it');
ok(/href="\/within"/.test(read('index.html')), 'and the homepage leads here');
ok(css.includes(core.PAPER.light) && css.includes(core.PAPER.dark), 'the page and the drawing are on the same paper');

ok(/webglcontextrestored/.test(script) && /now === wanted/.test(script), 'the ink comes back when a phone has let it go, and the last road asked for is the one drawn');

console.log('\n=== for everyone ===\n');
ok(/<canvas id="ink" role="img" aria-label=/.test(page) && /id="tell" role="status"/.test(page), 'the drawing is described, and trouble is announced');
ok(/id="stage" tabindex="0" role="group"/.test(page) && /id="card"[^>]*aria-labelledby="card-name"[^>]*aria-describedby="card-said card-ask"/.test(page), 'and a place that opens is not inside a picture, where no one could hear it');
ok(/prefers-reduced-motion/.test(script) && /prefers-reduced-motion/.test(css), 'less motion is honored');
ok(/ArrowLeft/.test(script) && /tabindex="0"/.test(page), 'it can be walked back with the keys');
ok(/\.two \{ display: inline-grid/.test(css) && /\.two span \{ grid-area: 1 \/ 1; \}/.test(css), 'Pause and Walk on share one place, so nothing moves');
ok(!/—/.test(page) && !/—/.test(script), 'no em dash in the words');
const drawn = [...page.matchAll(/<button type="button"[^>]*(data-fold|data-keep|id="(?:again|sound|still|wander)")[^>]*>(.*?)<\/button>/g)].map((m) => m[2]);
ok(drawn.length === 14 && drawn.every((b) => (b.match(/<svg[^>]*aria-hidden="true"/g) || []).length === (b.match(/<\/svg>[A-Z][a-z ]+/g) || []).length && /<svg/.test(b)), 'every drawing on a button has its word beneath it, since a phone has nowhere to hover');
ok(['Watch it grow', 'Let it wander', 'Keep a picture', 'Keep a print', 'Keep a film'].every((l) => page.includes(`aria-label="${l}"`)), 'and says in full what it does to whoever cannot see it');
ok(/again'\)\.disabled/.test(script) && !/again'\)\.hidden/.test(script), 'what cannot be done just now is dimmed, and nothing moves to fill its place');

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
