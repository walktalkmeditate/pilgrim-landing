/* =============================================
   Walkers contents page — this month, read seals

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

console.log('\n=== storage ===\n');
ok(W.readSet(throwing).length === 0, 'blocked storage reads as empty');
ok(W.readSet(null).length === 0, 'missing storage reads as empty');
ok(W.readSet(memStore('{not json')).length === 0, 'corrupt storage reads as empty');
ok(W.readSet(memStore('{"a":1}')).length === 0, 'non-array storage reads as empty');
ok(JSON.stringify(W.readSet(memStore('["rosa"]'))) === '["rosa"]', 'a valid list reads back');

ok(W.drawsOnView({ hoverNone: true, hasObserver: true, reducedMotion: false }) === true, 'a touch screen draws each route as its plate comes into view');
ok(W.drawsOnView({ hoverNone: false, hasObserver: true, reducedMotion: false }) === false, 'a hover screen keeps the redraw on hover');
ok(W.drawsOnView({ hoverNone: true, hasObserver: true, reducedMotion: true }) === false, 'reduced motion: no draw on view');
ok(W.drawsOnView({ hoverNone: true, hasObserver: false, reducedMotion: false }) === false, 'without IntersectionObserver, nothing is observed');
const idxCss = require('fs').readFileSync(require('path').join(__dirname, '..', 'css/walkers-index.css'), 'utf8');
ok(/\.plate\.is-drawing \.rt \{ animation: draw/.test(idxCss), 'the in-view class runs the same draw');
ok(/prefers-reduced-motion[\s\S]*\.plate\.is-drawing \.rt[^}]*animation: none/.test(idxCss), 'and reduced motion stills it');

console.log(`\npassed: ${passed}\nfailed: ${failed}`);
if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(failed ? 1 : 0);
