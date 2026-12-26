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
const roads = [...page.matchAll(/<option value="([^"]+)">([^<]+)</g)].map((m) => [m[1], m[2]]).filter((r) => r[0] !== 'own');

console.log('\n=== nothing leaves ===\n');
ok(![script, read('js/within-core.js'), read('js/within-gl.js'), read('js/pilgrim-file.js')].some((s) => /XMLHttpRequest|sendBeacon|WebSocket|umami|geolocation|localStorage|indexedDB|FormData|document\.cookie/.test(s)) && (script.match(/fetch\(/g) || []).length === 1 && /fetch\('\/assets\/within\//.test(script), 'the one thing fetched is a road of ours');
ok(!/fetch\(/.test(read('js/pilgrim-file.js') + read('js/within-core.js') + read('js/within-gl.js')), 'and what reads a file cannot fetch at all');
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

console.log('\n=== everything is there ===\n');
ok([...page.matchAll(/(?:src|href)="\/((?:js|css|assets)\/[^"]+)"/g)].every((m) => has(m[1])), 'the page finds its files');
ok([...script.matchAll(/\$\('([^']+)'\)/g)].every((m) => page.includes(`id="${m[1]}"`)), 'the script finds its page');
ok(has('assets/og-within.png') && page.includes('https://pilgrimapp.org/assets/og-within.png'), 'the link card exists');
ok(read('sitemap.xml').includes('https://pilgrimapp.org/within<') && read('llms.txt').includes('https://pilgrimapp.org/within)'), 'the sitemap and llms.txt know it');
ok(/href="\/within"/.test(read('index.html')), 'and the homepage leads here');
ok(css.includes(core.PAPER.light) && css.includes(core.PAPER.dark), 'the page and the drawing are on the same paper');

ok(/webglcontextrestored/.test(script) && /mine === wanted/.test(script), 'the ink comes back when a phone has let it go, and the last road asked for is the one drawn');

console.log('\n=== for everyone ===\n');
ok(/id="stage"[^>]*role="img"[^>]*aria-label=/.test(page) && /id="tell" role="status"/.test(page), 'the drawing is described, and trouble is announced');
ok(/prefers-reduced-motion/.test(script) && /prefers-reduced-motion/.test(css), 'less motion is honored');
ok(/ArrowLeft/.test(script) && /tabindex="0"/.test(page), 'it can be walked back with the keys');
ok(/\.two \{ display: inline-grid/.test(css) && /\.two span \{ grid-area: 1 \/ 1; \}/.test(css), 'Pause and Walk on share one place, so nothing moves');
ok(!/—/.test(page) && !/—/.test(script), 'no em dash in the words');

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
