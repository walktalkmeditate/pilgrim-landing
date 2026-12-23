/* =============================================
   Draw a walk: the page around the sheet

   Run via:  node js/draw-page.test.js
   ============================================= */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let passed = 0, failed = 0;
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; console.log('  ✗ ' + l); } };
const page = read('draw.html'), script = read('js/draw.js'), worker = read('js/draw-worker.js');

console.log('\n=== nothing leaves ===\n');
ok(![script, worker, read('js/sheet.js'), read('js/draw-paint.js'), read('js/draw-core.js')].some((s) => /fetch\(|XMLHttpRequest|sendBeacon|WebSocket|umami|localStorage|geolocation/.test(s)), 'no script on this page sends, stores or locates');
ok(/Nothing you draw leaves/.test(page), 'and the page says so');
const mail = read('letter.html');
ok([page, mail].every((h) => /analytics[^>]*data-exclude-hash="true"/.test(h)), 'the visitor count is never told what is in a letter');

console.log('\n=== a letter ===\n');
ok(/<body[^>]*data-letter/.test(mail) && ['sealed', 'open', 'torn', 'said'].every((id) => mail.includes(`id="${id}"`)), 'the page that opens one is there');
ok([...script.matchAll(/getElementById\('([^']+)'\)/g)].map((m) => m[1]).filter((id) => !['open', 'said'].includes(id)).every((id) => page.includes(`id="${id}"`) && mail.includes(`id="${id}"`)), 'and has everything the script looks for');
ok(/said\.textContent = letter\.words/.test(script) && !/innerHTML/.test(script), 'the words are only ever words');
ok(/name="robots" content="noindex"/.test(mail) && !read('sitemap.xml').includes('/letter'), 'a letter is not for searching');
ok(fs.existsSync(path.join(ROOT, 'assets/og-letter.png')) && /og-letter\.png/.test(mail), 'and its link card exists');
ok(!/—/.test(mail), 'no em dash there either');

console.log('\n=== everything is there ===\n');
const wanted = [...worker.matchAll(/'([^']+\.js)'/g)].map((m) => 'js/' + m[1]);
ok(wanted.length === 6 && wanted.every((f) => fs.existsSync(path.join(ROOT, f))), 'the worker finds its brush');
ok(['sheet', 'painting', 'wet', 'sheet-words', 'hint', 'undo', 'again', 'save', 'for-me'].every((id) => page.includes(`id="${id}"`)), 'the script finds its page');
ok(fs.existsSync(path.join(ROOT, 'assets/og-draw.png')), 'the link card exists');
ok(read('sitemap.xml').includes('https://pilgrimapp.org/draw<') && read('llms.txt').includes('https://pilgrimapp.org/draw)'), 'the sitemap and llms.txt know it');
ok(/href="\/draw"/.test(read('year.html')) && /href="\/year"/.test(page), 'the year and the sheet lead to each other');
ok(/href="\/draw"/.test(read('index.html')), 'and the homepage leads here');
ok(!/<script[^>]*brush/.test(page), 'the brush is not loaded until someone draws');

console.log('\n=== for everyone ===\n');
ok(/id="painting"[^>]*role="img"[^>]*aria-label=/.test(page) && /id="hint" role="status"/.test(page), 'the painting is described, and the hint announced');
ok(/id="for-me">/.test(page), 'a walk can be drawn without a hand');
ok(/prefers-reduced-motion/.test(script) && /prefers-reduced-motion/.test(read('css/draw.css')), 'less motion is honored');
ok(!/—/.test(page), 'no em dash in the words');

console.log('\n=== the brush paints what was drawn ===\n');
const seen = [], K = { murmur: () => seen.push('birds') };
const p = { spec: {}, ridge: (o) => seen.push(['ridge', o]), render: () => 'sheet' };
const X = { begin: (m, o) => { seen.begin = [m, o]; return p; }, lake: (_, w, cx, cy, wide, o) => seen.push(['lake', cx, cy, wide, o]), flow: (_, pts) => seen.push(['river', pts]), islet: (_, x, y) => seen.push(['tree', x, y]), pilgrim: () => seen.push('pilgrim') };
const ctx = vm.createContext({ Math, Object, Array, Infinity, Number, Date, Scenes: { kit: X }, Compose: { kit: K }, Marks: { animal: (_, k) => seen.push('animal ' + k) } });
ctx.self = ctx;
vm.runInContext(read('js/brush/engine.js').replace('const Emaki', 'var Emaki'), ctx);
vm.runInContext(read('js/draw-core.js'), ctx);
vm.runInContext(read('js/draw-paint.js'), ctx);
const ring = (cx, cy, r) => Array.from({ length: 60 }, (_, i) => [cx + r * Math.cos((i / 59) * 6.283), cy + r * Math.sin((i / 59) * 6.283)]);
const across = Array.from({ length: 60 }, (_, i) => [100 + i * 13.5, 800 - 250 * Math.sin((i / 59) * 3.14159)]);
const sheet = ctx.drawPaint([ring(600, 1000, 150), across, ring(300, 250, 90), [[800, 1200]]], { doy: 20, sun: 10, temp: 0 }, 5);
ok(sheet === 'sheet', 'a sheet comes back');
const moon = seen.begin[1].moon;
ok(Math.abs(moon.x - 0.3) < 0.01 && Math.abs(moon.r - 0.09) < 0.003, 'the moon is where and as big as it was drawn');
const lake = seen.find((s) => s[0] === 'lake');
ok(Math.abs(lake[1] - 600) < 6 && Math.abs(lake[3] - 300) < 12 && Math.abs(lake[4].tilt - 1) < 0.05, 'so is the lake');
ok(seen.indexOf(seen.find((s) => s[0] === 'ridge' && s[1].rough === 0)) < seen.indexOf(lake), 'what is farther is painted first, whatever was drawn first');
ok(seen.includes('pilgrim') && seen.includes('animal fox'), 'someone walks it, and after a few walks there is company');

console.log('\n=== a part at a time ===\n');
const shown = []; ctx.drawPaint([ring(600, 1000, 150), across, ring(300, 250, 90), [[800, 1200]]], { doy: 20, sun: 10, temp: 0 }, 5, (_, of) => shown.push([...of]));
ok(JSON.stringify(shown) === '[[2],[1],[0],[3]]' || JSON.stringify(shown) === '[[2],[1],[3],[0]]', 'the sky with its moon, then each walk from the farthest');
const many = []; ctx.drawPaint(Array.from({ length: 30 }, (_, i) => [[100 + i * 25, 900]]), { doy: 20, sun: 10, temp: 0 }, 5, (_, of) => many.push(of.length));
ok(many.length <= 8 && many.reduce((a, b) => a + b) === 30, 'and a full sheet does not take all day');
const bare = []; ctx.drawPaint([ring(300, 250, 90)], { doy: 20, sun: 10, temp: 0 }, 5, (_, of) => bare.push([...of]));
ok(JSON.stringify(bare) === '[[0]]', 'a moon alone is enough');

console.log('\n=== another sheet, another place ===\n');
const now = { doy: 357, sun: -2, temp: 0 }, lands = Array.from({ length: 60 }, (_, i) => ctx.countryOf(i + 1, now));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
ok(same(ctx.countryOf(9, now), ctx.countryOf(9, now)), 'one sheet stays the same place while it is drawn on');
ok(new Set(lands.map((l) => JSON.stringify(l.hills))).size >= 10 && new Set(lands.map((l) => l.weather)).size === 3, 'new sheets differ in their hills and their weather');
ok(lands.every((l) => Math.abs(l.sun - now.sun) <= 3.5), 'but the hour stays the visitor\'s own');
ok(Array.from({ length: 60 }, (_, i) => ctx.countryOf(i + 1, { doy: 190, sun: 40, temp: 25 })).every((l) => l.weather !== 'snow'), 'and it does not snow in summer');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
process.exit(failed ? 1 : 0);
