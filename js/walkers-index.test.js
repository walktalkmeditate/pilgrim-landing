/* =============================================
   Walkers contents page — this month, read seals, earned crossings

   Run via:  node js/walkers-index.test.js
   ============================================= */
'use strict';
const W = require('./walkers-index.js');
let passed = 0, failed = 0; const failures = [];
function ok(c, l) { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } }

const rows = [
  { slug: 'rosa', month: 1, walkDate: '2026-01-18' },
  { slug: 'sarah', month: 6, walkDate: '2026-06-03' },
  { slug: 'walter', month: 12, walkDate: '2026-12-21' }
];
const memStore = (v) => ({ getItem: () => v });
const throwing = { getItem() { throw new Error('SecurityError'); } };

console.log('\n=== this month ===\n');
const jan5 = W.currentRowState(rows, new Date(2027, 0, 5, 9, 0));
ok(jan5 && jan5.slug === 'rosa' && jan5.today === false, 'January 5th marks rosa, not today');
const jan18 = W.currentRowState(rows, new Date(2027, 0, 18, 23, 59));
ok(jan18 && jan18.slug === 'rosa' && jan18.today === true, 'January 18th at 23:59 local is rosa\'s walk day');
ok(W.currentRowState(rows, new Date(2026, 11, 2)).slug === 'walter', 'December marks walter');
ok(W.currentRowState(rows, new Date(2026, 2, 2)) === null, 'a month with no row marks nothing');

console.log('\n=== earned crossings ===\n');
const threads = [{ a: 'rosa', b: 'sarah' }, { a: 'sarah', b: 'walter' }];
ok(W.threadsToShow(threads, ['rosa']).length === 0, 'one end read shows no thread');
ok(JSON.stringify(W.threadsToShow(threads, ['rosa', 'sarah'])) === '["rosa-sarah"]', 'both ends read shows the key');
ok(W.threadsToShow(threads, []).length === 0, 'nothing read shows nothing');

console.log('\n=== storage ===\n');
ok(W.readSet(throwing).length === 0, 'blocked storage reads as empty');
ok(W.readSet(null).length === 0, 'missing storage reads as empty');
ok(W.readSet(memStore('{not json')).length === 0, 'corrupt storage reads as empty');
ok(W.readSet(memStore('{"a":1}')).length === 0, 'non-array storage reads as empty');
ok(JSON.stringify(W.readSet(memStore('["rosa"]'))) === '["rosa"]', 'a valid list reads back');

console.log('\n=== thread curve ===\n');
function minCurveX(path) {
  const n = path.match(/-?\d+(\.\d+)?/g).map(Number);
  const [x0, y0, x1, , x2, , x3] = [n[0], n[1], n[2], n[3], n[4], n[5], n[6]];
  let min = Infinity;
  for (let t = 0; t <= 1; t += 0.01) {
    const m = 1 - t;
    min = Math.min(min, m * m * m * x0 + 3 * m * m * t * x1 + 3 * m * t * t * x2 + t * t * t * x3);
  }
  return min;
}
[170, 60].forEach((dy) => {
  const d = W.threadPath({ x: W.SPINE_X, y: 20 }, { x: W.SPINE_X, y: 20 + dy });
  ok(/^M 4,20 C /.test(d) && d.endsWith(',' + (20 + dy)), 'curve runs from the first end to the second (dy ' + dy + ')');
  ok(minCurveX(d) < W.SPINE_X - 8, 'the drawn curve bows clear of the spine (dy ' + dy + ', extreme x ' + minCurveX(d).toFixed(1) + ')');
});

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
