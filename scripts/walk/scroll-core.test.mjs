// Run via: node scripts/walk/scroll-core.test.mjs
import {
  STEP_KM, SITE_SNAP_KM, round, haversineKm, cumulativeKm, resample, nearestKm,
  profileFrom, pickSites, zonesFor, joinLegs, stepFor, FOLD_RATIO,
} from './scroll-core.mjs';

let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };
const eq = (a, b, l) => ok(JSON.stringify(a) === JSON.stringify(b), l + '  (' + JSON.stringify(a) + ' vs ' + JSON.stringify(b) + ')');
const near = (a, b, tol, l) => ok(Math.abs(a - b) <= tol, l + '  (' + a + ' vs ' + b + ')');

// A straight track along the equator: 0.01° of longitude is 1.11195 km.
const track = [[0, 0], [0.01, 0], [0.02, 0], [0.03, 0]];
const cum = cumulativeKm(track);

console.log('\n=== distance ===\n');
ok(STEP_KM === 1 && SITE_SNAP_KM === 0.5, 'constants');
near(haversineKm([0, 0], [0.01, 0]), 1.11195, 1e-4, '0.01° at the equator');
eq(cum.length, 4, 'one cumulative km per vertex');
near(cum[3], 3.33585, 1e-4, 'cumulative total');
eq(round(1.25, 1), 1.3, 'round');

console.log('\n=== resample ===\n');
const samples = resample(track, cum, 1);
eq(samples.map((s) => round(s[0], 4)), [0, 1, 2, 3, 3.3359], 'every km from 0, then the end');
near(samples[1][1], 0.0089932, 1e-6, 'interpolated longitude at km 1');
eq(samples[samples.length - 1].slice(1), [0.03, 0], 'ends on the last vertex');
eq(resample([[5, 5]], [0], 1), [[0, 5, 5]], 'a one-point track is one sample');

console.log('\n=== profileFrom ===\n');
const scale = 3 / cum[3];
const profile = profileFrom(samples, [10.4, 20.6, 30, 40, 51], scale);
eq(profile.map((p) => p[0]), [0, 0.9, 1.8, 2.7, 3], 'km scaled to the stage total and rounded');
eq(profile.map((p) => p[1]), [10, 21, 30, 40, 51], 'elevation rounded to whole meters');
eq(profile[1].slice(2), [0.009, 0], 'position rounded to 4 places');

console.log('\n=== nearestKm ===\n');
near(nearestKm(track, cum, [0.0201, 0.001], 0.5), cum[2], 1e-9, 'a point 0.11 km off snaps to the nearest vertex');
eq(nearestKm(track, cum, [0.02, 0.01], 0.5), null, 'a point 1.1 km off is not on the road');

console.log('\n=== pickSites ===\n');
const site = (lon, lat, props) => ({ geometry: { coordinates: [lon, lat, 100] }, properties: Object.assign({ type: 'sacred_site' }, props) });
const features = [
  site(0.03, 0, { name: 'Far End', subtype: 'temple', templeNumber: 2, nameLocalized: { ja: '終' } }),
  site(0, 0, { name: 'Start', subtype: 'temple', templeNumber: 1 }),
  site(0.01, 0, { name: 'Unnumbered', subtype: 'temple' }),
  site(0.02, 0, { name: 'A Church', subtype: 'church', templeNumber: 9 }),
  site(0.02, 0.05, { name: 'Off Road', subtype: 'temple', templeNumber: 3 }),
  { geometry: { coordinates: [0.01, 0] }, properties: { type: 'supply', subtype: 'temple', name: 'Shop' } },
];
eq(pickSites(features, { kinds: ['temple'], numbered: true }, track, cum, scale), [
  { km: 0, name: 'Start', kind: 'temple', n: 1 },
  { km: 3, name: 'Far End', kind: 'temple', ja: '終', n: 2 },
], 'numbered temples on the road, by km, with kanji and number');
eq(pickSites(features, { kinds: ['temple'] }, track, cum, scale).map((s) => s.name), ['Start', 'Unnumbered', 'Far End'],
  'without numbered, unnumbered temples stay');

console.log('\n=== zonesFor ===\n');
const stages = [{ index: 0, distanceKm: 10 }, { index: 1, distanceKm: 5 }, { index: 2, distanceKm: 7.25 }];
eq(zonesFor(stages, (i) => (i < 2 ? 'Europe/Lisbon' : 'Europe/Madrid')), [[0, 'Europe/Lisbon'], [15, 'Europe/Madrid']], 'a zone starts where its first stage starts');
eq(zonesFor(stages, () => 'Asia/Tokyo'), [[0, 'Asia/Tokyo']], 'one zone for a road in one zone');
let threw = false;
try { zonesFor(stages, () => undefined); } catch (e) { threw = /stage 0/.test(e.message); }
ok(threw, 'a stage with no zone fails loudly');

console.log('\n=== joinLegs ===\n');
const legA = { km: 3, profile: [[0, 1, 0, 0], [1, 2, 0, 0], [2, 3, 0, 0], [3, 4, 0, 0]], sites: [{ km: 3, name: 'Gate', kind: 'temple', n: 23 }], zones: [[0, 'Asia/Tokyo']], regions: [[0, '阿波']] };
const legB = { km: 2, profile: [[0, 4, 0, 0], [1, 5, 0, 0], [2, 6, 0, 0]], sites: [{ km: 0, name: 'Gate', kind: 'temple', n: 23 }, { km: 1.5, name: 'Pine', kind: 'temple', n: 24 }], zones: [[0, 'Asia/Tokyo']], regions: [[0, '土佐']] };
const joined = joinLegs([legA, legB]);
eq(joined.km, 5, 'legs add up');
eq(joined.profile.map((p) => p[0]), [0, 1, 2, 3, 4, 5], 'a leg starts where the last ended: no repeated km');
eq(joined.sites, [{ km: 3, name: 'Gate', kind: 'temple', n: 23 }, { km: 4.5, name: 'Pine', kind: 'temple', n: 24 }], 'a site shared at the seam appears once');
eq(joined.zones, [[0, 'Asia/Tokyo']], 'zones merge');
eq(joined.regions, [[0, '阿波'], [3, '土佐']], 'each leg names its ground from where it starts');
eq(joinLegs([{ km: 2, profile: [], sites: [], zones: [[0, 'UTC']] }]).regions, [], 'a leg with no name adds none');

console.log('\n=== stepFor ===\n');
eq([36, 63.2, 111.6, 150, 763.7].map(stepFor), [0.25, 0.5, 0.75, 1, 1], 'short roads are sampled finer, in quarter kilometers');
ok(FOLD_RATIO === 1.2, 'a track more than 20% longer than its stages folds back on itself (real folds are 1.56–1.72×; true tracks within 1%)');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
