/* =============================================
   Draw a walk: what a drawn line means

   Run via:  node js/draw-core.test.js
   ============================================= */
'use strict';
const C = require('./draw-core.js');
let passed = 0, failed = 0;
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; console.log('  ✗ ' + l); } };
const ring = (cx, cy, r, part = 1, flat = 1) => Array.from({ length: 50 }, (_, i) => { const a = (i / 49) * 6.283 * part; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r * flat]; });
const line = (a, b, n = 30) => Array.from({ length: n }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / (n - 1), a[1] + ((b[1] - a[1]) * i) / (n - 1)]);

console.log('\n=== what it is ===\n');
ok(C.kindOf(line([100, 700], [900, 640])) === 'ridge', 'a line across is a mountain');
ok(C.kindOf(line([900, 640], [100, 700])) === 'ridge', 'from the right as well');
ok(C.kindOf(line([500, 600], [560, 1300])) === 'river', 'a line down is a river');
ok(C.kindOf(line([560, 1300], [500, 600])) === 'river', 'and drawn upward');
ok(C.kindOf(ring(500, 1000, 180)) === 'lake', 'a loop is a lake');
ok(C.kindOf(ring(500, 1000, 180, 0.93)) === 'lake', 'a loop not quite closed is still a lake');
ok(C.kindOf(ring(500, 1000, 180, 0.5)) === 'ridge', 'half a loop is not');
ok(C.kindOf(ring(300, 250, 90)) === 'moon', 'a loop in the sky is the moon');
ok(C.kindOf([[400, 900]]) === 'tree' && C.kindOf([[400, 900], [406, 903]]) === 'tree', 'a tap is a pine, even from an unsteady finger');
ok(C.kindOf([[400, 200]]) === 'birds', 'a tap in the sky is a flock');
ok(C.kindOf(line([300, 900], [700, 900]).concat(line([700, 900], [300, 905]))) === 'ridge', 'there and back again on one line holds no water');

console.log('\n=== the mountain is the line ===\n');
const peak = line([200, 800], [480, 500]).concat(line([480, 500], [820, 760]));
const c = C.crest(peak);
ok([260, 400, 480, 700].every((x) => { const want = x < 480 ? 800 - ((x - 200) / 280) * 300 : 500 + ((x - 480) / 340) * 260; return Math.abs(c.base - c.at(x) - want) < 14; }), 'its top is where the line was drawn');
ok(c.at(c.x0) === 0 && c.at(c.x1) === 0 && c.x0 < 200 && c.x1 > 820, 'it comes down to nothing past both ends');
const back = C.crest(line([200, 700], [800, 700]).concat(line([800, 700], [300, 900])));
ok(Math.abs(back.base - back.at(500) - 700) < 14, 'where a line doubles back the higher one is the top');
let gaps = 0; const steep = C.crest(line([200, 900], [230, 700], 4).concat(line([230, 700], [900, 720], 5))); for (let x = 200; x <= 900; x++) if (!Number.isFinite(steep.at(x))) gaps++;
ok(gaps === 0, 'a quick hand leaves no holes');
ok(C.crest(line([0, 1490], [1000, 1495])).base <= C.H + 60, 'a line at the foot of the page keeps its ground near the page');

console.log('\n=== where the water goes ===\n');
const end = (l) => l[l.length - 1];
const lakeAt = ring(500, 1200, 150, 1, 0.4);
ok(end(C.runOut(line([400, 700], [500, 1200]), []))[1] > 1500, 'a river low on the page runs off it');
ok(end(C.runOut(line([500, 1200], [400, 700]), []))[1] > 1500, 'whichever end was drawn first');
ok(end(C.runOut(line([400, 700], [500, 1160]), [lakeAt]))[1] === 1160, 'unless it has come to a lake');
ok(end(C.runOut(line([400, 500], [500, 900]), []))[1] === 900, 'a high stream stays a stream');

console.log('\n=== lines ===\n');
const r = C.resample(peak, 100);
ok(r.length === 100 && r[0][0] === 200 && r[99][0] === 820, 'even steps keep both ends');
ok(C.resample([[5, 5]], 10).length === 10, 'a single point does not hang');
ok(C.depth('ridge', peak) < C.depth('lake', ring(500, 1200, 100)), 'the lower on the page, the nearer');

console.log('\n=== the sky outside ===\n');
const at = (m, d, h) => C.when(new Date(2026, m - 1, d, h), false);
ok(at(6, 21, 12).sun > 60 && at(12, 21, 12).sun < 35 && at(12, 21, 12).sun > 15, 'noon is higher in June than in December');
ok(at(3, 20, 1).sun === -24, 'the middle of the night is night');
ok(Math.abs(at(3, 20, 18).sun) < 12, 'evening is near the horizon in March');
ok(at(6, 21, 5).sun > at(12, 21, 5).sun, 'June wakes earlier');
ok(C.when(new Date(2026, 0, 15, 12), true).doy > 190 && C.when(new Date(2026, 0, 15, 12), true).doy < 205, 'January is July in the south');

console.log('\n=== words ===\n');
ok(C.describe([]) === 'A blank sheet of paper to draw on', 'blank paper');
ok(C.describe(['ridge']) === 'An ink painting with a mountain, and a walker in a red hat', 'one thing');
ok(C.describe(['lake', 'ridge', 'ridge', 'moon']) === 'An ink painting with two mountains, a lake and the moon where you put it, and a walker in a red hat', 'several');
ok(C.hint(['ridge']) === 'A loop holds water.' && C.hint(['ridge', 'lake']) === 'A line coming down is a river.', 'the hint is something not tried yet');
ok(C.hint(['ridge', 'lake', 'river', 'moon', 'tree', 'birds']) === 'Every line you add is one more walk.', 'and then it stops teaching');

console.log('\n=== one drawn for you ===\n');
let seed = 1; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
let kinds = [], wrong = 0;
for (let i = 0; i < 300; i++) { const had = i % 9 ? kinds : []; const s = C.invent(had, rand), k = C.kindOf(s); if (had.length < 6 && had.includes(k)) wrong++; if (s.some(([x, y]) => x < 0 || x > 1000 || y < 0 || y > 1500)) wrong++; kinds = had.concat(k); }
ok(wrong === 0, 'each kind once before any comes again, and always on the page');

console.log('\n=== a letter ===\n');
const drawn = [peak, ring(500, 1100, 160), ring(300, 250, 90), [[800, 1200]]].map((s) => C.tidy(s.map((q) => q.map(Math.round))));
const sent = { strokes: drawn, seed: 417, when: { doy: 357, sun: -7.3, temp: -1 }, words: 'For Mika. The hill behind your house 山 🌙' };
const link = C.seal(sent), got = C.open(link);
ok(JSON.stringify(got) === JSON.stringify(sent), 'opens as exactly what was sealed: lines, place, hour and words');
ok(/^[A-Za-z0-9_-]+$/.test(link) && link.length < 900, 'and is a short, plain piece of a link  (' + link.length + ' characters)');
ok(drawn.every((s, i) => C.kindOf(s) === ['ridge', 'lake', 'moon', 'tree'][i]), 'tidying a line does not change what it is');
const far = (q, s) => Math.min(...s.slice(1).map((b, i) => { const a = s[i], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(q[0] - a[0] - t * dx, q[1] - a[1] - t * dy); }));
ok(Math.max(...peak.map((q) => far(q, drawn[0]))) < 5, 'nor where it runs');
ok(drawn[0].length < peak.length, 'only how much there is to carry');
ok([...Array(link.length).keys()].every((n) => C.open(link.slice(0, n)) === null), 'a link cut short anywhere is known to be');
let odd = 0; for (let i = 0; i < link.length; i++) { const x = link.slice(0, i) + (link[i] === 'A' ? 'B' : 'A') + link.slice(i + 1); let r = null; try { r = C.open(x); } catch (e) { odd++; } if (r && r.strokes.some((s) => s.some(([a, b]) => !(a >= 0 && a <= 1000 && b >= 0 && b <= 1500)))) odd++; }
ok(odd === 0, 'a damaged one never breaks the page');
ok(C.open('') === null && C.open('%%%') === null && C.open('top') === null, 'and neither does something else entirely');
ok(C.open(C.seal({ ...sent, words: 'a'.repeat(500) })).words.length === C.WORDS_MAX, 'the words are few');
ok(C.open(C.seal({ ...sent, words: '  two\n\nlines\u0007 ' })).words === 'two lines', 'and stay on their line');
ok(C.open(C.seal({ ...sent, words: '' })).words === '', 'or are left out');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
process.exit(failed ? 1 : 0);
