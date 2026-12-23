/* =============================================
   The moon we all walked: the page around the painting

   Run via:  node js/moon-page.test.js
   ============================================= */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let passed = 0, failed = 0;
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; console.log('  ✗ ' + l); } };
const page = read('moon.html'), script = read('js/moon-page.js'), worker = read('js/moon-worker.js'), home = read('index.html');

console.log('\n=== everything is there ===\n');
const wanted = [...worker.matchAll(/'([^']+\.js)'/g)].map((m) => 'js/' + m[1]);
ok(wanted.length === 6 && wanted.every((f) => fs.existsSync(path.join(ROOT, f))), 'the worker finds its brush');
ok([...page.matchAll(/(?:src|href)="\/((?:js|css|assets)\/[^"]+)"/g)].every((m) => fs.existsSync(path.join(ROOT, m[1]))), 'the page finds its files');
ok([...script.matchAll(/getElementById\('([^']+)'\)/g)].every((m) => page.includes(`id="${m[1]}"`)), 'the script finds its page');
ok(/window\.Sheet = \{ brush: brush, keep: keep \}/.test(read('js/sheet.js')) && page.indexOf('/js/sheet.js') < page.indexOf('/js/moon-page.js'), 'and the brush before it');
ok(!/<script[^>]*brush/.test(page), 'the brush does not hold up the page');
ok(fs.existsSync(path.join(ROOT, 'assets/og-moon.png')) && page.includes('/assets/og-moon.png'), 'the link card exists');
ok(read('sitemap.xml').includes('https://pilgrimapp.org/moon<') && read('llms.txt').includes('https://pilgrimapp.org/moon)'), 'the sitemap and llms.txt know it');
ok(/href="\/moon"/.test(home), 'the homepage leads here');

console.log('\n=== nobody in particular ===\n');
ok((script.match(/https?:\/\/[^'"]+/g) || []).join() === 'https://walk.pilgrimapp.org/api/moon', 'it asks one place, for the notes');
ok(!/localStorage|geolocation|sendBeacon|POST/.test(script + read('js/moon-core.js') + read('js/moon-paint.js')), 'and tells no one anything');
ok(/at least three/.test(page) && /at least three walks/.test(read('privacy.html')), 'the page and the policy both say how many walks it waits for');

console.log('\n=== for everyone ===\n');
ok(/id="painting"[^>]*role="img"[^>]*aria-label=/.test(page) && /setAttribute\('aria-label', C\.describe/.test(script), 'the painting is described');
ok(/id="hint" role="status"/.test(page), 'the hint is announced');
ok(/prefers-reduced-motion/.test(script) && /prefers-reduced-motion/.test(read('css/moon.css')), 'less motion is honored');
ok(/<noscript>/.test(page), 'and no script is answered');
ok(!/—/.test(page.replace(/<script[\s\S]*?<\/script>/g, '')) && !/—/.test(script), 'no em dash in the words');
ok(!/innerHTML/.test(script), 'what the counter says is only ever words');

console.log('\npassed: ' + passed + '\nfailed: ' + failed);
process.exit(failed ? 1 : 0);
