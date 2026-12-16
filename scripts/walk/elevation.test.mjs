// Run via: node scripts/walk/elevation.test.mjs
import { BASE, BATCH, DELAY_MS, DATASETS, keyOf, elevations, fillVoids } from './elevation.mjs';

let passed = 0, failed = 0; const failures = [];
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } };
const eq = (a, b, l) => ok(JSON.stringify(a) === JSON.stringify(b), l + '  (' + JSON.stringify(a) + ' vs ' + JSON.stringify(b) + ')');

function fakeServer(elevationOf) {
  const urls = [];
  const fetchJson = async (url) => {
    urls.push(url);
    const keys = decodeURIComponent(url.split('locations=')[1]).split('|');
    return { status: 'OK', results: keys.map((k) => ({ elevation: elevationOf(k) })) };
  };
  return { urls, fetchJson };
}

console.log('\n=== limits ===\n');
ok(BASE === 'https://api.opentopodata.org/v1' && BATCH === 100 && DELAY_MS === 1000, 'OpenTopoData public limits');
ok(DATASETS.has('srtm30m') && DATASETS.has('eudem25m') && DATASETS.size === 2, 'the two datasets open-pilgrimages allows');
eq(keyOf([135.5, 33.25]), '33.25000,135.50000', 'lat,lon to five places');

console.log('\n=== elevations ===\n');
const points = Array.from({ length: 250 }, (_, i) => [135 + i / 1000, 33]);
const server = fakeServer(() => 42);
const slept = [];
const cache = {};
const got = await elevations(points, { dataset: 'srtm30m', cache, fetchJson: server.fetchJson, sleep: async (ms) => { slept.push(ms); } });
eq(got.length, 250, 'one reading per point');
eq(server.urls.length, 3, '250 points ask in three batches');
eq(slept, [1000, 1000, 1000], 'one second before every request');
ok(server.urls.every((u) => u.startsWith(BASE + '/srtm30m?locations=')), 'asks the requested dataset');
ok(Object.keys(cache.srtm30m).length === 250, 'every reading is cached');

const again = fakeServer(() => 7);
await elevations(points.slice(0, 10).concat([[140, 35]]), { dataset: 'srtm30m', cache, fetchJson: again.fetchJson, sleep: async () => {} });
eq(again.urls.length, 1, 'a rerun asks only for points it has not seen');
ok(again.urls[0].endsWith('locations=' + encodeURIComponent('35.00000,140.00000')) || again.urls[0].endsWith('locations=35.00000,140.00000'), 'and only for those points');

const voids = fakeServer((k) => (k.startsWith('33.00000,135.001') ? null : 100));
const filled = await elevations([[135.0, 33], [135.001, 33], [135.002, 33]], { dataset: 'eudem25m', cache: {}, fetchJson: voids.fetchJson, sleep: async () => {} });
eq(filled, [100, 100, 100], 'a void is filled from its neighbors');

let refused = false;
try { await elevations(points, { dataset: 'mapbox', cache: {}, fetchJson: server.fetchJson, sleep: async () => {} }); } catch (e) { refused = /mapbox/.test(e.message); }
ok(refused, 'an unlisted dataset is refused, not passed through');

let failedLoudly = false;
try {
  await elevations([[1, 1]], { dataset: 'srtm30m', cache: {}, fetchJson: async () => ({ status: 'INVALID_REQUEST', error: 'too many' }), sleep: async () => {} });
} catch (e) { failedLoudly = /INVALID_REQUEST/.test(e.message); }
ok(failedLoudly, 'a refused request fails with the server status');

console.log('\n=== fillVoids ===\n');
eq(fillVoids([null, 10, null, 30, null]), [10, 10, 20, 30, 30], 'linear inside, nearest at the ends');
eq(fillVoids([5]), [5], 'nothing to fill');
let empty = false;
try { fillVoids([null, null]); } catch (e) { empty = /no elevation/.test(e.message); }
ok(empty, 'no readings at all fails loudly');

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
