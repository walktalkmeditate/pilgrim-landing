/* =============================================
   /walk — the committed scroll files keep their contract

   Run via:  node js/walk-scrolls.test.js
   ============================================= */
'use strict';
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'assets', 'walk', 'scrolls');
const COMPANIONS = [null, 'yatagarasu', 'dogyo-ninin'];

let passed = 0, failed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}
const validZone = (tz) => { try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch (e) { return false; } };

const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => f.endsWith('.json')) : [];
ok(files.includes('shikoku-88.json'), 'Shikoku 88 has a scroll');
ok(files.includes('kumano-kodo-nakahechi.json'), 'the Nakahechi has a scroll');

const read = (f) => JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));

for (const f of files) {
  const s = read(f);
  const p = s.profile || [];
  console.log('\n=== ' + f + ' ===\n');
  ok(s.id + '.json' === f, 'id matches the file name');
  ok(typeof s.name === 'string' && typeof s.route === 'string' && /^open-pilgrimages v/.test(s.source), 'name, route and source');
  ok(COMPANIONS.includes(s.companion), 'companion is known: ' + s.companion);
  if (!p.length) {
    ok(/folds back/.test(s.note || '') && s.sites.length === 0, 'drawn flat, with the reason: ' + s.note);
  } else {
    ok(s.km > 0 && p[0][0] === 0 && p[p.length - 1][0] === s.km, 'profile runs from 0 to ' + s.km + ' km');
    ok(p.every((x, i) => i === 0 || x[0] > p[i - 1][0]), 'profile km strictly increasing');
    ok(p.every((x) => Number.isInteger(x[1]) && x[1] > -100 && x[1] < 9000), 'elevations are whole meters on Earth');
    ok(p.every((x) => Math.abs(x[2]) <= 180 && Math.abs(x[3]) <= 90), 'positions are on Earth');
    ok(s.sites.every((x, i) => x.km >= 0 && x.km <= s.km && typeof x.name === 'string' && (i === 0 || x.km >= s.sites[i - 1].km)), 'sites on the road, in order');
  }
  ok(s.zones.length > 0 && s.zones[0][0] === 0 && s.zones.every((z) => validZone(z[1])), 'zones start at 0 and are real IANA zones');
  ok(Array.isArray(s.regions) && s.regions.every((r, i) => r[0] >= 0 && r[0] <= s.km && typeof r[1] === 'string' && [...r[1]].length >= 1 && [...r[1]].length <= 4 && (i === 0 || r[0] > s.regions[i - 1][0])),
    'regions: short names, in order along the road');
}

console.log('\n=== the duck\'s roads so far ===\n');
const shikoku = read('shikoku-88.json');
const numbers = new Set(shikoku.sites.filter((x) => typeof x.n === 'number').map((x) => x.n));
const missing = [];
for (let n = 1; n <= 88; n++) if (!numbers.has(n)) missing.push(n);
ok(missing.length === 0, 'all 88 temples are on the Shikoku scroll' + (missing.length ? ' (missing ' + missing.join(', ') + ')' : ''));
ok(shikoku.companion === 'dogyo-ninin' && shikoku.zones.length === 1 && shikoku.zones[0][1] === 'Asia/Tokyo', 'Shikoku walks with a companion, on Tokyo time');
const naka = read('kumano-kodo-nakahechi.json');
ok(JSON.stringify(shikoku.regions.map((r) => r[1])) === JSON.stringify(['阿波', '土佐', '伊予', '讃岐']) && shikoku.regions[0][0] === 0, 'Shikoku crosses its four provinces in order');
ok(JSON.stringify(naka.regions) === JSON.stringify([[0, '中辺路']]), 'the Nakahechi is one stretch, 中辺路');
const at = (name) => (naka.sites.find((x) => x.name === name) || {}).km;
ok(at('Takijiri-oji') <= 0.2, 'Takijiri-oji opens the Nakahechi (the track starts ~100 m before it)');
ok(at('Chikatsuyu-oji') >= 12 && at('Chikatsuyu-oji') <= 14, 'Chikatsuyu-oji sits where the duck\'s stages put it (12.6), not at the guidebook\'s 17');
ok(Math.abs(at('Kumano Hongu Taisha') - naka.km) <= 0.5, 'Hongū closes it');
ok(naka.companion === 'yatagarasu', 'Kumano\'s crow');
ok(naka.profile.length >= 140 && Math.max(...naka.profile.map((x) => x[1])) >= 600, 'the Nakahechi is sampled every 250 m and reaches its high oji (Kobiro-oji, 600 m)');
ok(['camino-portugues', 'camino-primitivo', 'camino-ingles'].every((id) => read(id + '.json').profile.length === 0), 'the three folded Camino tracks are drawn flat');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
