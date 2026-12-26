/* =============================================
   The bake behind /within: one walked road, as long as the route says

   Run via:  node scripts/bake-within.test.js
   ============================================= */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { ROADS, bake, walked } = require('./bake-within.js');
let passed = 0, failed = 0;
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; console.log('  ✗ ' + l); } };
const long = (l) => l.slice(1).reduce((a, p, i) => a + Math.hypot((p[0] - l[i][0]) * Math.cos((42 * Math.PI) / 180), p[1] - l[i][1]) * 111.32, 0);
const row = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

// A straight road east, then a leap back to its first third and a side way north that rejoins at two thirds.
const road = row(200, (t) => [-8 + 0.3 * t, 42]), side = row(100, (t) => [-7.9 + 0.1 * t, 42 + 0.06 * Math.sin(t * Math.PI)]);
const both = road.concat(side), rests = [[-8, 42], [-7.85, 42.0005], [-7.7, 42]];
const line = walked(both, rests);
ok(long(both) > long(road) * 1.5 && Math.abs(long(line) / long(road) - 1) < 0.001, 'the side way and the leap back are left out');
ok(line.every((p) => p[1] === 42) && line[0][0] === -8 && Math.abs(line[line.length - 1][0] + 7.7) < 1e-9, 'and it runs from the first place to the last');
ok(Math.max(...walked(both, [[-8, 42], [-7.85, 42.06], [-7.7, 42]]).map((p) => p[1])) > 42.05, 'unless a night is spent on the side way');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bake-within-')), put = (km) => {
  fs.mkdirSync(path.join(dir, 'r'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'r/route.main.geojson'), JSON.stringify({ features: [{ geometry: { coordinates: road } }] }));
  fs.writeFileSync(path.join(dir, 'r/stages.json'), JSON.stringify({ stages: [{ distanceKm: km, start: { coordinates: road[0] }, end: { name: { en: 'There' }, coordinates: road[200] } }] }));
};
put(24.8);
const { out } = bake({ id: 'r', name: 'R', from: ['r'], stops: 'nights' }, dir);
ok(out.km === 25 && out.stops.length === 1 && out.stops[0][0] === 1 && out.line.length === 4000, 'a road is baked with its rests and its own figure');
const two = { stages: [{ distanceKm: 8, start: { coordinates: road[0] }, end: { name: { en: 'First' }, coordinates: road[60] } }, { distanceKm: 16.8, start: { coordinates: road[60] }, end: { name: { en: 'Second' }, coordinates: road[200] } }] };
fs.writeFileSync(path.join(dir, 'r/stages.json'), JSON.stringify(two));
const asked = bake({ id: 'r', name: 'R', from: ['r'], stops: 'nights' }, dir, [{ km: 6, q: 'One?' }, { km: 20, q: 'Two?' }]).out.stops.map((s) => s[2]);
ok(asked.join() === 'One?,Two?', 'a night’s rest asks the question of the day that led to it');
put(40);
let said = ''; try { bake({ id: 'r', name: 'R', from: ['r'], stops: 'nights' }, dir); } catch (e) { said = e.message; }
ok(/measures 25 km and the route says 40/.test(said), 'a line that is not as long as its route is refused');
fs.rmSync(dir, { recursive: true });

const site = JSON.parse(fs.readFileSync(path.join(__dirname, '../assets/collective-routes.json'), 'utf8')).pilgrimages, same = { 'kumano-kodo': 'kumano-nakahechi', 'st-olav-ways': 'st-olav' };
ok(site.every((p) => JSON.parse(fs.readFileSync(path.join(__dirname, '../assets/within', (same[p.id] || p.id) + '.json'), 'utf8')).km === p.km), 'every road is as long here as under the collective trail');
ok(ROADS.every((r) => fs.existsSync(path.join(__dirname, '../assets/within', r.id + '.json'))), 'and all of them are baked');

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
