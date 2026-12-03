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

console.log('\n=== this month\'s branch, and a walk day ===\n');
const rows = [
  { slug: 'rosa', month: '1', walkDate: '2026-01-14', name: 'Rosa' },
  { slug: 'elijah', month: '11', walkDate: '2026-11-08', name: 'Elijah' },
  { slug: 'walter', month: '12', walkDate: '2026-12-02', name: 'Walter' }
];
ok(S.currentRow(rows, new Date(2026, 10, 29)).slug === 'elijah', 'November finds the walker whose branch says month 11');
ok(S.currentRow(rows, new Date(2026, 10, 29)).today === false, 'another day in the month is just this month');
ok(S.currentRow(rows, new Date(2026, 10, 8, 23, 59)).today === true, 'the walk\'s own day, late in the evening, is today');
ok(S.currentRow(rows, new Date(2027, 10, 8)).today === true, 'a walk day comes round again each year');
ok(S.currentRow(rows, new Date(2026, 10, 9)).today === false, 'the day after is not');
ok(S.currentRow(rows, new Date(2026, 4, 8)) === null, 'a month nobody walked finds no one');
ok(S.currentRow([], new Date(2026, 0, 1)) === null, 'no rows finds no one');
ok(S.captionText({ today: true, name: 'Elijah' }, 'It began') === 'Today, Elijah walks. · “It began”', 'on the walk day the caption names the walker');
ok(S.captionText({ today: false, name: 'Elijah' }, 'It began') === 'this month · “It began”', 'otherwise it says this month');
ok(S.captionText({ today: false, name: 'Elijah' }, '') === 'this month', 'no first line, no quote');

const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const homepage = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const fanRows = [...homepage.matchAll(/class="wf-row" data-slug="([^"]+)" data-month="(\d+)" data-walk-date="([^"]+)" data-name="([^"]+)"/g)]
  .map(([, slug, month, walkDate, name]) => ({ slug, month, walkDate, name }));
for (let month = 0; month < 12; month++) {
  const visitorMonth = S.currentRow(fanRows, new Date(2027, month, 1));
  const note = S.whisperFor(visitorMonth);
  const chapter = fs.readFileSync(path.join(root, 'walkers', '_src', visitorMonth.slug, 'chapter.html'), 'utf8');
  ok(note && chapter.includes(note.quote) && note.href === 'walkers/' + visitorMonth.slug + '/'
    && note.label === visitorMonth.name + '’s walk', `month ${month + 1} has a line and link from ${visitorMonth.name}’s chapter`);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) { console.log(failures.join('\n')); process.exit(1); }
