/* =============================================
   Seal core — one seal, drawn the same in node and in the browser

   Run via:  node js/seal-core.test.js

   Each walker's chapter carries the seal its walk would press, and the
   homepage's walk story presses its own; both are drawn in node (the
   walkers' build, scripts/bake-story-seal.js) by one function, and that
   function must still draw the homepage's original seal to the byte
   (js/fixtures/seal-home.svg was captured from the seal.js that shipped
   before the split).
   ============================================= */

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const S = require('./seal-core.js');

let passed = 0, failed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}
function eq(a, e, label) { ok(a === e, label + '  (' + JSON.stringify(a) + ' vs ' + JSON.stringify(e) + ')'); }

const HOME = {
  route: [
    {lat:42.8782,lon:-8.5448,alt:280},{lat:42.8810,lon:-8.5405,alt:310},
    {lat:42.8835,lon:-8.5380,alt:340},{lat:42.8860,lon:-8.5355,alt:370},
    {lat:42.8880,lon:-8.5330,alt:395},{lat:42.8895,lon:-8.5300,alt:410},
    {lat:42.8910,lon:-8.5270,alt:390},{lat:42.8930,lon:-8.5240,alt:365},
    {lat:42.8950,lon:-8.5210,alt:345},{lat:42.8970,lon:-8.5185,alt:330},
    {lat:42.8985,lon:-8.5160,alt:310},{lat:42.8806,lon:-8.5446,alt:235}
  ],
  distance: 8200, activeDuration: 6300, meditateDuration: 900, talkDuration: 480,
  startDate: '2026-03-20T07:00:00Z'
};
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

console.log('\n=== hashInput is the string the homepage has always hashed ===\n');
eq(sha(S.hashInput(HOME)), 'df3dfefdd4260f3d9da2e4671e593a1a4545e6e71cd834ab6b3e241c490df2aa', 'homepage walk hashes to its published fingerprint');

console.log('\n=== svg() draws today\'s homepage seal to the byte ===\n');
const golden = fs.readFileSync(path.join(__dirname, 'fixtures/seal-home.svg'), 'utf8').trim();
eq(S.svg(HOME, sha(S.hashInput(HOME)), { idPrefix: 'seal', moon: null }), golden, 'svg matches the captured golden');

console.log('\n=== two seals on one page never share an id ===\n');
const a = S.svg(HOME, sha(S.hashInput(HOME)), { idPrefix: 'seal-sarah', moon: null });
ok(a.indexOf('id="seal-sarah-rough"') !== -1 && a.indexOf('url(#seal-sarah-rough)') !== -1, 'filter id is prefixed and referenced');
ok(a.indexOf('id="seal-sarah-top"') !== -1 && a.indexOf('href="#seal-sarah-top"') !== -1, 'arc ids are prefixed and referenced');

console.log('\n=== the moon is the walk\'s moon, when asked for ===\n');
const m = S.svg(HOME, sha(S.hashInput(HOME)), { idPrefix: 'seal', moon: { phase: 0.25, shadow: '#EDE6D8' } });
ok(/<circle cx="120" cy="120" r="(?:10\.8|10\.7999\d+)" fill="#[0-9A-F]{6}" opacity="0.55"\/>/.test(m), 'moon mark drawn at the centre with the given phase');

console.log('\n=== labels follow the walk\'s own clock ===\n');
const l1 = S.labels('2027-03-14T06:40:00-04:00', 'America/Chicago');
eq(l1.top, 'PILGRIM · SPRING 2027', 'March is spring');
eq(l1.bottom, 'MORNING WALK', '05:40 local is morning');
eq(S.labels('2027-08-12T07:10:00Z', 'America/Chicago').bottom, 'NIGHT WALK', '02:10 local is night, whatever the build TZ');
eq(S.labels('2027-12-21T15:00:00Z', 'America/Chicago').top, 'PILGRIM · WINTER 2027', 'December is winter of that year');

console.log('\n=== Summary ===\n');
console.log('passed: ' + passed + '\nfailed: ' + failed);
if (failures.length) { console.log('\nfailures:'); failures.forEach(function (f) { console.log('  - ' + f); }); }
process.exit(failed ? 1 : 0);
