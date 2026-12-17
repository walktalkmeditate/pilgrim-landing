/* =============================================
   Kintsugi — the 404's broken bowl, and its mend

   Run via:  node js/kintsugi.test.js

   js/kintsugi.js breaks a tea bowl along cracks drawn from a key (the
   broken address), so every broken link mends its own way. Checked:
   - the bowl: its outline holds its mouth, foot and walls;
   - the same address breaks the same way; other addresses, other ways;
   - two or three cracks run rim to foot and never cross; the pieces
     between them tile the box, and drift apart outward before they join;
   - a hairline branches off one crack and stays inside the bowl, between
     its neighbors; a chip is missing from the front rim, clear of cracks;
   - gold dust settles only on seams, inside the bowl;
   - 404.html carries the mend, its scripts and a still state.
   ============================================= */

'use strict';

var fs = require('fs');
var path = require('path');
var K = require('./kintsugi.js');

var ROOT = path.join(__dirname, '..');
var passed = 0, failed = 0, failures = [];
function ok(c, label) { if (c) { passed++; console.log('  ✓ ' + label); } else { failed++; failures.push(label); console.log('  ✗ ' + label); } }

function area(poly) {
  var a = 0;
  for (var i = 0; i < poly.length; i++) {
    var p = poly[i], q = poly[(i + 1) % poly.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return Math.abs(a) / 2;
}
function near(line, p) {
  var best = Infinity;
  for (var i = 1; i < line.length; i++) {
    var a = line[i - 1], b = line[i], dx = b[0] - a[0], dy = b[1] - a[1];
    var t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    best = Math.min(best, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy));
  }
  return best;
}

var KEYS = ['/', '/walks', '/sunpath/2031', '/found/a-letter', '/press-kit.zip', '/WALK', '/seek?word=x', '/a/b/c/d', '/kintsugi', '/old-blog/2019/03/on-walking'];
for (var n = 0; n < 40; n++) KEYS.push('/lost-' + n);
var mends = KEYS.map(K.mend);
var bowl = K.bowl();

console.log('\n=== the bowl ===\n');

ok(K.inside(bowl.outline, bowl.mouth.cx, bowl.mouth.cy), 'its outline holds its mouth');
ok(K.inside(bowl.outline, 120, 148) && !K.inside(bowl.outline, 120, 160) && !K.inside(bowl.outline, 10, 90), 'and its foot, and nothing beside it');
var wide = K.spanAt(bowl.outline, bowl.mouth.cy), low = K.spanAt(bowl.outline, 140);
ok(wide[1] - wide[0] > 180 && low[1] - low[0] < 110, 'wide at the rim, narrow at the foot  (' + Math.round(wide[1] - wide[0]) + ', ' + Math.round(low[1] - low[0]) + ')');
ok(/^M[\d. ]+A/.test(bowl.d) && /Z$/.test(bowl.d), 'drawn as one closed path');

console.log('\n=== broken by its address ===\n');

ok(JSON.stringify(K.mend('/walks')) === JSON.stringify(K.mend('/walks')), 'the same address breaks the same way');
var shapes = {};
mends.forEach(function (m) { shapes[JSON.stringify(m.cracks)] = true; });
ok(Object.keys(shapes).length === KEYS.length, 'and no two of ' + KEYS.length + ' addresses alike');
var counts = {};
mends.forEach(function (m) { counts[m.cracks.length] = (counts[m.cracks.length] || 0) + 1; });
ok(Object.keys(counts).every(function (c) { return c === '2' || c === '3'; }) && counts[2] && counts[3], 'two cracks or three, both seen  (' + JSON.stringify(counts) + ')');

console.log('\n=== the cracks and the pieces ===\n');

var crossed = 0, unspanned = 0, gapMin = Infinity;
mends.forEach(function (m) {
  m.cracks.forEach(function (c, i) {
    if (!(c[0][1] <= bowl.top && c[c.length - 1][1] >= bowl.bottom)) unspanned++;
    if (i === 0) return;
    for (var y = -20; y <= 200; y += 2) {
      var g = K.xAt(c, y) - K.xAt(m.cracks[i - 1], y);
      gapMin = Math.min(gapMin, g);
      if (g <= 0) crossed++;
    }
  });
});
ok(unspanned === 0, 'every crack runs from above the rim to below the foot');
ok(crossed === 0 && gapMin >= 6, 'no two cracks cross or touch  (closest ' + gapMin.toFixed(1) + ')');
ok(mends.every(function (m) { return m.shards.length === m.cracks.length + 1; }), 'the pieces are the spaces between them');
var box = (K.BOX.w + 40) * (K.BOX.h + 40);
ok(mends.every(function (m) { return Math.abs(m.shards.reduce(function (s, sh) { return s + area(sh.poly); }, 0) - box) < 0.01; }), 'and together tile the whole box');
ok(mends.every(function (m) { var a = m.shards[0], z = m.shards[m.shards.length - 1]; return a.dx < 0 && z.dx > 0; }), 'apart, the outer pieces lie outward');
ok(mends.every(function (m) { return m.shards.every(function (s) { return Math.hypot(s.dx, s.dy) >= 4 && Math.hypot(s.dx, s.dy) <= 24 && Math.abs(s.rot) >= 1 && Math.abs(s.rot) <= 8; }); }), 'every piece moved a little and turned a little, none far');
ok(mends.every(function (m) { return m.shards.every(function (s) { return K.inside(bowl.outline, s.center[0], s.center[1]); }); }), 'each turns about a point on the bowl');

console.log('\n=== the hairline and the chip ===\n');

ok(mends.every(function (m) { return m.cracks.some(function (c) { return near(c, m.hairline[0]) < 0.1; }); }), 'a hairline starts on a crack');
ok(mends.every(function (m) { return m.hairline.every(function (p) { return K.inside(bowl.outline, p[0], p[1]); }); }), 'and stays inside the bowl');
ok(mends.every(function (m) {
  var len = 0;
  for (var i = 1; i < m.hairline.length; i++) len += Math.hypot(m.hairline[i][0] - m.hairline[i - 1][0], m.hairline[i][1] - m.hairline[i - 1][1]);
  return len >= 14 && len <= 46 && m.hairline.slice(1).every(function (p) { return m.cracks.every(function (c) { return near(c, p) >= 4; }); });
}), 'short, and never reaching another crack');

function rimY(x) { var u = (x - bowl.mouth.cx) / bowl.mouth.rx; return bowl.mouth.cy + bowl.mouth.ry * Math.sqrt(Math.max(0, 1 - u * u)); }
ok(mends.every(function (m) { return m.chip.every(function (p) { return Math.abs(p[1] - rimY(p[0])) <= 10; }); }), 'a chip is missing from the front rim');
ok(mends.every(function (m) {
  var cx = m.chip.reduce(function (s, p) { return s + p[0]; }, 0) / m.chip.length;
  return m.cracks.every(function (c) { return Math.abs(K.xAt(c, rimY(cx)) - cx) >= 12; });
}), 'clear of the cracks');
ok(mends.every(function (m) { return area(m.chip) >= 40 && area(m.chip) <= 160; }), 'about a fingernail of it');

console.log('\n=== the gold dust ===\n');

ok(mends.every(function (m) { return m.dust.length >= 12 && m.dust.length <= 40; }), 'a pinch, not a cloud');
ok(mends.every(function (m) { return m.dust.every(function (p) { return K.inside(bowl.outline, p[0], p[1]); }); }), 'all of it inside the bowl');
ok(mends.every(function (m) { return m.dust.every(function (p) { return m.cracks.concat([m.hairline]).some(function (c) { return near(c, p) < 1.5; }); }); }), 'and on a seam');

console.log('\n=== on the 404 ===\n');

var page = fs.readFileSync(path.join(ROOT, '404.html'), 'utf8');
var css = fs.readFileSync(path.join(ROOT, 'css/404.css'), 'utf8');
ok(/<div class="mend" id="mend"><\/div>/.test(page) && page.indexOf('id="mend"') < page.indexOf('class="prose"'), 'the bowl stands above the words');
ok(/<script src="\/js\/kintsugi\.js" defer><\/script>\s*<script src="\/js\/kintsugi-view\.js" defer><\/script>/.test(page), 'its geometry, then its drawing');
ok(/prefers-reduced-motion: reduce[\s\S]*\.kin[\s\S]*animation: none/.test(css), 'and still, for those who ask for less motion');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) {
  console.log('\nFailures:');
  failures.forEach(function (f) { console.log('  - ' + f); });
  process.exit(1);
}
