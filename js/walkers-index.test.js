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
const d = W.threadPath({ x: 4, y: 20 }, { x: 4, y: 220 });
ok(/^M 4,20 C /.test(d) && /4,220$/.test(d), 'curve runs from the first end to the second');
ok(W.threadPath({ x: 4, y: 20 }, { x: 4, y: 220 }).split(' ').some((t) => /^-?\d/.test(t) && Number(t.split(',')[0]) < 0), 'curve bows left of the spine');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
