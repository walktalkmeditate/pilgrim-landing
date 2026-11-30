/* =============================================
   Homepage fan — the local month, the chapters already read, and this
   month's slug from the branches' own data-month

   Run via:  node js/walkers-scene.test.js
   ============================================= */
'use strict';
const S = require('./walkers-scene.js');
let passed = 0, failed = 0; const failures = [];
function ok(c, l) { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } }

function memStore(v) { return { getItem: (k) => (k === 'pilgrim.walkers.read' ? v : null) }; }
const throwing = { getItem() { throw new Error('SecurityError'); } };

console.log('\n=== the month ===\n');
ok(S.currentMonth(new Date(2026, 0, 1, 0, 0, 0)) === 1, 'midnight on 1 January is month 1');
ok(S.currentMonth(new Date(2026, 0, 31, 23, 59, 59)) === 1, 'the last second of January is still 1');
ok(S.currentMonth(new Date(2026, 1, 1, 0, 0, 0)) === 2, 'the first of February is 2');
ok(S.currentMonth(new Date(2026, 10, 30, 23, 59, 59)) === 11, 'the last of November is 11');
ok(S.currentMonth(new Date(2026, 11, 31, 12)) === 12, 'New Year\'s Eve is 12');

console.log('\n=== the chapters already read ===\n');
ok(JSON.stringify(S.inkedSlugs(memStore('["rosa","daniel"]'))) === '["rosa","daniel"]', 'a good list comes back as it was');
ok(S.inkedSlugs(memStore(null)).length === 0, 'nothing stored reads as nothing');
ok(S.inkedSlugs(memStore('{not json')).length === 0, 'corrupt storage reads as nothing');
ok(S.inkedSlugs(memStore('{"a":1}')).length === 0, 'a stored object is not a list');
ok(JSON.stringify(S.inkedSlugs(memStore('["rosa",4,null]'))) === '["rosa"]', 'only strings survive');
ok(S.inkedSlugs(throwing).length === 0, 'blocked storage reads as nothing, without throwing');

console.log('\n=== this month\'s branch ===\n');
const rows = [{ slug: 'rosa', month: '1' }, { slug: 'elijah', month: '11' }, { slug: 'walter', month: '12' }];
ok(S.slugForMonth(rows, 11) === 'elijah', 'November finds the walker whose branch says month 11');
ok(S.slugForMonth(rows, 6) === null, 'a month nobody walked finds no one');
ok(S.slugForMonth([], 1) === null, 'no rows finds no one');

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) { console.log(failures.join('\n')); process.exit(1); }
