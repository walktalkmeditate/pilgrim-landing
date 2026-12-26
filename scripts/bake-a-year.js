#!/usr/bin/env node
/* Makes assets/within/a-year.pilgrim: a year of walks by nobody, for visitors to /within
 * who have none of their own yet. Evening loops from one door, longer days as the year
 * warms, and a week on a long road in September. The page says it is made up. The place is
 * in the open ocean, and the file is the same every time: node scripts/bake-a-year.js
 */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
let seed = 20260101; const dice = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }, one = (list) => list[Math.floor(dice() * list.length)];
const DAY = 86400, NEW_YEAR = Date.UTC(2026, 0, 1) / 1000, LAT = 45, LON = -30, KX = 111.32 * Math.cos((LAT * Math.PI) / 180);

function walk(day, hour, km, out, home) {
  const n = Math.max(40, Math.round(km * 26)), a0 = dice() * 6.283, ph = Array.from({ length: 6 }, () => dice() * 6.283), r = km / 6.9, start = NEW_YEAR + day * DAY + Math.round(hour * 3600), pts = [], times = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n; let x, y;
    if (out) { x = u * km * 0.86; y = 0.3 * Math.sin(u * 7 + ph[0]) + 0.12 * Math.sin(u * 23 + ph[1]) + 0.04 * Math.sin(u * 61 + ph[2]); const c = Math.cos(a0), s = Math.sin(a0); [x, y] = [x * c - y * s, x * s + y * c]; } else {
      const a = a0 + u * 6.283, q = r * (1 + 0.3 * Math.sin(2 * a + ph[0]) + 0.2 * Math.sin(3 * a + ph[1]) + 0.08 * Math.sin(8 * a + ph[2]) + 0.035 * Math.sin(19 * a + ph[3]));
      x = q * Math.cos(a) - r * Math.cos(a0); y = q * Math.sin(a) - r * Math.sin(a0);
    }
    const g = 0.05; x = Math.round(x / g) * g * 0.55 + x * 0.45; y = Math.round(y / g) * g * 0.55 + y * 0.45;
    pts.push([+(LON + (home[0] + x) / KX).toFixed(5), +(LAT + (home[1] + y) / 111.32).toFixed(5)]); times.push(start + Math.round((u * km * 3600) / 4.4));
  }
  const at = () => times[2 + Math.floor(dice() * (times.length - 4))], some = (odds) => Array.from({ length: one(odds) }, at).sort();
  return { type: 'walking', startDate: start, endDate: times[n], route: { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: pts }, properties: { timestamps: times } }].concat(some([0, 0, 1, 1, 2]).map((t) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: pts[times.indexOf(t)] }, properties: { markerType: 'waypoint', label: one(['Grateful', 'Quiet', 'Rain', 'Heron', 'Home', 'First snow', 'Blossom', 'Long light']), timestamp: t } }))) },
    pauses: some([0, 1, 1, 2]).map((t) => ({ startDate: t, endDate: t + 90 })), activities: some([0, 0, 1]).map((t) => ({ type: 'meditation', startDate: t, endDate: t + 600 })), voiceRecordings: some([0, 1, 1, 2, 3]).map((t) => ({ startDate: t, endDate: t + 50 })) };
}

function year() {
  const all = [];
  for (let day = 3; day < 358; day += 3 + Math.floor(dice() * 7)) {
    if (day > 250 && day < 262) continue;
    const warm = Math.sin(((day - 80) / 365) * 6.283), far = dice() < 0.16 + 0.1 * warm;
    all.push(walk(day, 17 + warm * 2 - (far ? 8 : 0), far ? 8 + dice() * 9 : 1.6 + dice() * 3.2 + warm, dice() < 0.12, [0, 0]));
  }
  for (let i = 0; i < 7; i++) all.push(walk(252 + i, 7.5, 17 + dice() * 9, true, [40 + i * 18, 25]));
  return all.sort((a, b) => a.startDate - b.startDate);
}

function zip(files) {
  const parts = [], list = []; let at = 0;
  for (const [name, body] of files) {
    const n = Buffer.from(name), raw = Buffer.from(body), data = zlib.deflateRawSync(raw, { level: 9 }), h = Buffer.alloc(30), c = Buffer.alloc(46), crc = zlib.crc32(raw);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(8, 8); h.writeUInt16LE(0x5c21, 12); h.writeUInt32LE(crc, 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(8, 10); c.writeUInt16LE(0x5c21, 14); c.writeUInt32LE(crc, 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42);
    parts.push(h, n, data); list.push(c, n); at += 30 + n.length + data.length;
  }
  const dir = Buffer.concat(list), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, dir, end]);
}
function make() { seed = 20260101; const walks = year(); return zip([['manifest.json', JSON.stringify({ schemaVersion: '1.0', walkCount: walks.length, preferences: { distanceUnit: 'km' }, note: 'A made-up year.' })]].concat(walks.map((w, i) => ['walks/' + String(i + 1).padStart(2, '0') + '.json', JSON.stringify(w)]))); }

module.exports = { make };
if (require.main === module) { const b = make(), to = path.join(__dirname, '..', 'assets', 'within', 'a-year.pilgrim'); fs.writeFileSync(to, b); console.log(to.split('/').slice(-3).join('/'), (b.length / 1024).toFixed(0) + ' KB'); }
