/* A .pilgrim file, opened where it is. The apps write one from Settings, Export & Import:
 * a zip with a manifest and one JSON per walk, and sometimes photographs. Only the manifest
 * and the walks are read, and of a walk only its route, its times and where it stopped.
 * Nothing here can send anything. PilgrimFile.open(file) → { unit, walks: [{ points: [x, y in
 * kilometers, milliseconds], stops: [{ at: 0 to 1, name, kind }], when, km, lat }] }, oldest first.
 */
(function (root) {
  'use strict';
  const END = 0x06054b50, ENTRY = 0x02014b50;

  function part(file, from, to) { return file.slice(from, to).arrayBuffer().then((b) => new DataView(b)); }

  async function entries(file) {
    const from = Math.max(0, file.size - 65557), tail = await part(file, from, file.size);
    let e = tail.byteLength - 22;
    while (e >= 0 && tail.getUint32(e, true) !== END) e--;
    if (e < 0) throw new Error('not a pilgrim file');
    const start = tail.getUint32(e + 16, true), long = tail.getUint32(e + 12, true), dir = await part(file, start, start + long), found = [];
    for (let i = 0; i + 46 <= dir.byteLength && dir.getUint32(i, true) === ENTRY;) {
      const name = dir.getUint16(i + 28, true), extra = dir.getUint16(i + 30, true), note = dir.getUint16(i + 32, true);
      found.push({ name: new TextDecoder().decode(new Uint8Array(dir.buffer, i + 46, name)), packed: dir.getUint16(i + 10, true) === 8, size: dir.getUint32(i + 20, true), at: dir.getUint32(i + 42, true) });
      i += 46 + name + extra + note;
    }
    return found;
  }
  async function read(file, entry) {
    const head = await part(file, entry.at, entry.at + 30), from = entry.at + 30 + head.getUint16(26, true) + head.getUint16(28, true), body = file.slice(from, from + entry.size);
    return JSON.parse(await new Response(entry.packed ? body.stream().pipeThrough(new DecompressionStream('deflate-raw')) : body).text());
  }

  function walk(raw) {
    const features = (raw.route && raw.route.features) || [], points = [], marks = [];
    let k = 0, lat = 0, km = 0;
    features.filter((f) => f.geometry && f.geometry.type === 'LineString').forEach((f) => {
      const times = (f.properties && f.properties.timestamps) || [];
      f.geometry.coordinates.forEach((c, i) => {
        if (!isFinite(c[0]) || !isFinite(c[1])) return;
        if (!k) { lat = c[1]; k = Math.cos(lat * Math.PI / 180); }
        points.push([c[0] * k * 111.32, c[1] * 111.32, (times[i] || 0) * 1000]);
      });
    });
    const s = [0];
    for (let i = 1; i < points.length; i++) s.push(km += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    if (points.length < 5 || km < 0.05) return null;

    const mark = (sec, name, kind) => { if (isFinite(sec)) marks.push({ ms: sec * 1000, name: name, kind: kind }); }; // 0 marked, 1 talked, 2 sat still, 3 paused
    (raw.pauses || []).forEach((p) => mark(p.startDate, 'Paused', 3));
    (raw.activities || []).filter((a) => a.type === 'meditation').forEach((a) => mark(a.startDate, 'Sat still', 2));
    (raw.voiceRecordings || []).forEach((v) => mark(v.startDate, 'Talked', 1));
    features.filter((f) => f.geometry && f.geometry.type === 'Point' && f.properties && f.properties.markerType === 'waypoint').forEach((f) => mark(f.properties.timestamp, String(f.properties.label || 'Marked').slice(0, 40), 0));
    const done = function (kind) { return marks.filter((m) => m.kind === kind).length; }, stops = [];
    marks.sort((a, b) => a.ms - b.ms).forEach((m) => {
      let i = points.findIndex((p) => p[2] >= m.ms); if (i < 0) i = points.length - 1;
      const at = Math.min(0.99, Math.max(0.01, s[i] / km)), last = stops[stops.length - 1];
      if (stops.length < 88 && !(last && at - last.at < 0.004 && last.name === m.name)) stops.push({ at: last ? Math.max(at, last.at) : at, name: m.name, kind: m.kind });
    });
    return { points: points, stops: stops, done: { talked: done(1), sat: done(2), paused: done(3) }, when: (raw.startDate || 0) * 1000, km: km, lat: lat };
  }

  async function open(file) {
    const all = await entries(file), manifest = all.find((e) => e.name === 'manifest.json'), walks = [];
    if (!manifest) throw new Error('not a pilgrim file');
    const about = await read(file, manifest);
    for (const e of all) if (/^walks\/[^/]+\.json$/.test(e.name)) {
      let w = null;
      try { w = walk(await read(file, e)); } catch (err) { console.warn('One walk could not be read.'); }
      if (w) walks.push(w);
    }
    if (!walks.length) throw new Error('no walks');
    walks.sort((a, b) => a.when - b.when);
    return { unit: about.preferences && about.preferences.distanceUnit === 'mi' ? 'mi' : 'km', walks: walks };
  }

  const api = { open: open };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PilgrimFile = api;
})(typeof self !== 'undefined' ? self : this);
