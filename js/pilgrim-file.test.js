/* =============================================
   Opening a .pilgrim file in the browser

   Run via:  node js/pilgrim-file.test.js
   ============================================= */
'use strict';
const zlib = require('zlib'), fs = require('fs'), path = require('path');
const F = require('./pilgrim-file.js'), W = require('./within-core.js');
let passed = 0, failed = 0;
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; console.log('  ✗ ' + l); } };

// A zip as the apps write one. It remembers which parts of it were read.
function zip(files) {
  const parts = [], list = []; let at = 0;
  for (const [name, body, stored] of files) {
    const n = Buffer.from(name), raw = Buffer.from(body), data = stored ? raw : zlib.deflateRawSync(raw), h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(stored ? 0 : 8, 8); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(n.length, 26); h.writeUInt16LE(4, 28);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(stored ? 0 : 8, 10); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42);
    parts.push(h, n, Buffer.alloc(4), data); list.push(c, n); at += 30 + n.length + 4 + data.length;
  }
  const dir = Buffer.concat(list), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(at, 16);
  const all = new Blob([...parts, dir, end]), read = [];
  return { size: all.size, slice: (a, b) => { read.push([a, b]); return all.slice(a, b); }, read };
}
const START = 1790000000;
const walk = (o = {}) => JSON.stringify({ type: 'walking', startDate: o.at || START, endDate: (o.at || START) + 3000,
  route: { type: 'FeatureCollection', features: [
    { type: 'Feature', geometry: { type: 'LineString', coordinates: Array.from({ length: 101 }, (_, i) => [135 + 0.0002 * i * (o.long || 1), (o.lat || 34) + 0.0005 * Math.sin(i / 9), 10]) }, properties: { timestamps: Array.from({ length: 101 }, (_, i) => (o.at || START) + i * 30) } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: [135.004, 34] }, properties: { markerType: 'waypoint', label: 'Grateful', timestamp: (o.at || START) + 600 } }] },
  pauses: [{ startDate: (o.at || START) + 1500, endDate: (o.at || START) + 1560, type: 'manual' }], activities: [{ type: 'meditation', startDate: (o.at || START) + 9000, endDate: (o.at || START) + 9900 }], voiceRecordings: [{ startDate: (o.at || START) + 2100, endDate: (o.at || START) + 2150, transcription: 'a secret' }], reflection: { text: 'another secret' } });
const manifest = JSON.stringify({ schemaVersion: '1.0', walkCount: 2, preferences: { distanceUnit: 'mi' } });

(async () => {
  console.log('\n=== the file ===\n');
  const photo = 'x'.repeat(200000), f = zip([['manifest.json', manifest], ['walks/b.json', walk({ at: START + 86400 * 90, long: 3 })], ['photos/one.jpg', photo, true], ['walks/a.json', walk(), true], ['walks/', '', true]]);
  const got = await F.open(f);
  ok(got.walks.length === 2 && got.walks[0].when < got.walks[1].when, 'its walks come out, oldest first');
  ok(got.unit === 'mi', 'in the unit they are counted in');
  ok(f.read.reduce((a, r) => a + r[1] - r[0], 0) < 90000, 'and its photographs are never read');
  const w = got.walks[0];
  ok(w.points.length === 101 && w.points[1][2] - w.points[0][2] === 30000 && Math.abs(w.km - 1.85) < 0.1, 'a walk is its points, their times, and how far it went');
  ok(w.stops.map((s) => s.name).join() === 'Grateful,Paused,Talked,Sat still', 'its stops are where someone marked, paused, talked or sat still, in order');
  ok(Math.abs(w.stops[0].at - 0.2) < 0.03 && Math.abs(w.stops[1].at - 0.5) < 0.03 && w.stops[3].at <= 0.99, 'each where it happened, and what came after the end at the end');
  ok(!/secret/.test(JSON.stringify(got)), 'and nothing anyone said or wrote is kept');
  const say = async (file) => { try { await F.open(file); return ''; } catch (e) { return e.message; } };
  ok(await say(new Blob(['hello there, this is not a zip'])) === 'not a pilgrim file', 'something else is turned away');
  ok(await say(zip([['manifest.json', manifest]])) === 'no walks', 'so is a file with no walks');
  const odd = await F.open(zip([['manifest.json', manifest], ['walks/a.json', walk()], ['walks/c.json', '{ broken'], ['walks/d.json', JSON.stringify({ route: { features: [] } })]]));
  ok(odd.walks.length === 1, 'one bad walk does not spoil the others');

  console.log('\n=== many walks, one shell ===\n');
  const season = (month, lat) => W.season(Date.UTC(2026, month, 15), lat);
  ok([3, 6, 9, 0].map((m) => season(m, 34)).join() === '0,1,2,3' && season(0, -33) === 1, 'each is dyed by the season it was walked in, on its own half of the world');
  const J = W.journal((await F.open(zip([['manifest.json', manifest], ...Array.from({ length: 7 }, (_, i) => ['walks/' + i + '.json', walk({ at: START + i * 86400 * 40, long: 1 + i })])]))).walks);
  ok(J.many.length === 7 && J.walkOf(0) === J.many[6] && J.walkOf(-1) === J.many[5] && J.walkOf(1) === J.many[0], 'the newest is at the rim, each older one is behind it, and then the first again');
  ok(J.many.every((r) => W.size(r.on(0)) < 1e-9 && Math.abs(Math.atan2(r.tip[1], r.tip[0])) < 1e-9), 'every walk leaves from one place and points one way');
  ok(W.size(J.many[6].tip) > W.size(J.many[0].tip) * 1.2 && W.size(J.many[0].tip) > 0.5, 'a longer walk is larger, and a short one can still be seen');
  for (const name of W.FOLDS.filter((n) => n !== 'fall')) {
    const P = W.fold(name, J); let jump = 0;
    for (let k = 0; k < 4; k++) for (let i = 1; i < 6000; i++) jump = Math.max(jump, Math.hypot(...W.pen(P, J, 9.3 - i / 1500, 9.3, k).map((v, q) => v - W.pen(P, J, 9.3 - (i - 1) / 1500, 9.3, k)[q])));
    ok(jump < 0.09, name + ' goes from one walk to the next without lifting (' + jump.toFixed(3) + ')');
  }
  const one = J.many[3], flat = one.north([one.tip[0], one.tip[1]]), east = one.north(one.on(0.25));
  ok(flat[0] > 0 && Math.abs(flat[1]) < Math.abs(flat[0]) && east[0] > 0, 'a walk remembers which way north was');
  ok(one.tally.talked === 1 && one.tally.sat === 1 && one.tally.paused === 1 && one.marks.join() === 'Grateful', 'and what was done on it');
  const bench = JSON.parse(walk()); bench.voiceRecordings = [-20, -8, 0].map((s) => ({ startDate: bench.voiceRecordings[0].startDate + s, endDate: bench.voiceRecordings[0].startDate + s + 5 }));
  const sat = W.journal((await F.open(zip([['manifest.json', manifest], ['walks/a.json', JSON.stringify(bench)]]))).walks).many[0];
  ok(sat.tally.talked === 3 && sat.stops.length === one.stops.length, 'three recordings on one bench are one stop, and still three times');
  const years = W.years((await F.open(zip([['manifest.json', manifest], ...Array.from({ length: 5 }, (_, i) => ['walks/' + i + '.json', walk({ at: START + i * 86400 * 150 })])]))).walks);
  ok(years.length === 3 && years[0] > years[1], 'the years walked can be told apart, the latest first');

  console.log('\n=== two people ===\n');
  const theirs = W.journal((await F.open(zip([['manifest.json', manifest], ...Array.from({ length: 4 }, (_, i) => ['walks/' + i + '.json', walk({ at: START + 1000 + i * 86400 * 55, long: 2 })])]))).walks), two = W.pair(J, theirs), V = W.fold('whirlpool', two);
  ok(two.many.length === 11 && two.sides[0](0) === J.many[6] && two.sides[1](0) === theirs.many[3], 'each keeps their own, the newest at the middle');
  const L0 = W.laps(V, two, 0.5, 900, 900, 1), L1 = W.laps(V, two, 0.5, 900, 900, 1, { side: 1 });
  const eye = (L, z) => [z[0] * L.unit + L.mid[0], z[1] * L.unit + L.mid[1]], hub = W.bend(V, V.hub), a0 = eye(L0, hub), a1 = eye(L1, hub), e0 = eye(L0, [0, 0]), e1 = eye(L1, [0, 0]);
  ok(Math.hypot(a0[0] - a1[0], a0[1] - a1[1]) < 1e-6 && Math.abs(a0[0] - (e0[0] + e1[0]) / 2) < 1e-6 && Math.hypot(e0[0] - e1[0], e0[1] - e1[1]) > 100, 'they meet at today, and each winds into an eye of their own');
  ok(Math.hypot(...a0) < 1 && Math.hypot(e0[0] - e1[0], e0[1] - e1[1]) > 160, 'in the middle of the sheet, and not in a corner of it');
  ok(Object.keys(L0.laps).every((k) => (k >> 2) < 7) && Object.keys(L1.laps).every((k) => (k >> 2) >= 7), 'and neither walks on the other’s side');
  const mixed = Array.from({ length: 11 }, (_, i) => two.walkOf(-i).when); ok(mixed.every((v, i) => !i || v <= mixed[i - 1]), 'elsewhere the two are woven together by date');

  console.log('\n=== the inks and the stops ===\n');
  const inks = J.many[0].stops.slice(0, 4).map((s) => J.many[0].at(s.from + J.many[0].each / 2).part);
  ok(inks.join() === '0,3,1,2' && J.many[0].at(0.001).part === W.season(J.many[0].when, 34), 'a road is in the ink of its season, and each stop in the ink of what was done there');
  const R = W.fold('ripple', J); let step = 0; for (let i = 1; i < 3000; i++) step = Math.max(step, Math.abs(W.size(W.pen(R, J, 5.02 + (i - 1) / 3200, 8, 0)) - W.size(W.pen(R, J, 5.02 + i / 3200, 8, 0))));
  ok(step < 0.004, 'a ripple does not stumble where someone stopped (' + step.toFixed(4) + ')');
  const bare = W.journal([{ points: w.points, stops: [], when: w.when, km: w.km, lat: 34 }]);
  ok(bare.many[0].stops.length === 1 && bare.many[0].stops[0].name === 'The far end' && W.size(bare.many[0].on(bare.many[0].stops[0].at)) > W.size(bare.many[0].tip) * 0.98, 'a walk with no stops has one all the same, where it turned for home');
  const c = W.child(J.many[2], 1, J.many[3]), q = [0.2, 0.1], end = W.apply(W.falling(c, 1), W.apply(c, q));
  ok(Math.hypot(end[0] - q[0], end[1] - q[1]) < 1e-9, 'and one can fall from a walk into another');

  const busy = W.journal(Array.from({ length: 3 }, (_, i) => ({ points: w.points, stops: Array.from({ length: 88 }, (_, n) => ({ at: 0.01 + n * 0.011, name: 'Talked', kind: 1 })), when: w.when, km: 1 + i * 5, lat: 34 })));
  const kids = (J, r) => r.stops.map((_, i) => W.size(W.child(r, i, J.many[0]).a)), of = busy.many[2], calm = kids(J, J.many[6]);
  ok(of.stops.length === 176 && kids(busy, of).every((a) => of.stops.length * a * a < 0.8), 'the more stops a walk has, the smaller what stands at them, so the fall never fills the page with thousands');
  ok(calm.every((a) => a > 0.15 && a < 0.241), 'and a walk with few has them large enough to see');

  const samples = path.join(__dirname, '../../pilgrim-viewer/samples');
  if (fs.existsSync(samples)) for (const name of fs.readdirSync(samples).filter((n) => n.endsWith('.pilgrim'))) {
    const s = await F.open(new Blob([fs.readFileSync(path.join(samples, name))])), j = W.journal(s.walks);
    ok(s.walks.length >= 4 && j.many.every((r) => r.stops.length >= 2 && [0, 0.3, 0.9].every((u) => r.at(u).p.every(Number.isFinite))), name + ' opens (' + s.walks.length + ' walks)');
  } else console.log('  (skipped: no pilgrim-viewer beside this checkout)');

  console.log(`\n${passed} passed, ${failed} failed\n`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
