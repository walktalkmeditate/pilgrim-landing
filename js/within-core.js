/* Within: the walk inside the walk. A road is one closed line with places to stop, and
 * at every stop the whole of it is walked again, small. Four walkers go round it a
 * quarter of the way apart while the paper beneath them moves, and how the paper moves
 * is the pattern. DOM-free, so js/within-core.test.js runs it under node.
 *
 * Points are [x, y] and also complex numbers: turning and shrinking is one multiply.
 */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, GOLDEN = Math.PI * (3 - Math.sqrt(5)), BEARING = 0.72;
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const div = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)], angle = (z) => Math.atan2(z[1], z[0]), size = (z) => Math.hypot(z[0], z[1]);
  const wrap = (u) => ((u % 1) + 1) % 1, lerp = (a, b, e) => a + (b - a) * e;
  const turnBetween = (a, b, e) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * e;

  // ---- the road ----

  function road(data) {
    const line = [], flat = data.line;
    for (let i = 0, x = 0, y = 0; i < flat.length; i += 2) { x += flat[i]; y += flat[i + 1]; line.push([x / 4000, y / 4000]); }
    const n = line.length, loop = data.loop;
    function on(f) {
      f = wrap(f);
      const s = loop ? f * n : (f < 0.5 ? f * 2 : 2 - f * 2) * (n - 1), i = Math.min(Math.floor(s), n - 1), a = line[i], b = line[loop ? (i + 1) % n : Math.min(i + 1, n - 1)], g = s - i;
      return [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g];
    }
    let marks = data.stops.map((s) => ({ at: loop ? s[0] : s[0] / 2, name: s[1] }));
    if (!loop) marks = marks.concat(data.stops.filter((s) => s[0] < 0.995).reverse().map((s) => ({ at: 1 - s[0] / 2, name: s[1] })));

    const start = on(0), count = marks.length, share = count > 40 ? 0.5 : 0.36, each = share / count;
    const small = 0.095 * Math.pow(88 / count, 0.3) * (loop ? 1 : 1.35);
    let tip = start, xx = 0, yy = 0, xy = 0;
    line.forEach((p) => { if (size(sub(p, start)) > size(sub(tip, start))) tip = p; xx += p[0] * p[0]; yy += p[1] * p[1]; xy += p[0] * p[1]; });
    const reach = angle(sub(tip, start)), axis = 0.5 * Math.atan2(2 * xy, xx - yy);

    // The place inside a loop that is farthest from its road. Ripples start there.
    let heart = [0, 0], room = 0;
    if (loop) {
      const ring = Array.from({ length: 240 }, (_, i) => on(i / 240));
      for (let x = -0.98; x < 1; x += 0.04) for (let y = -0.98; y < 1; y += 0.04) {
        let within = false, near = Infinity;
        ring.forEach((a, i) => { const b = ring[(i + 1) % 240]; near = Math.min(near, size([a[0] - x, a[1] - y])); if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) within = !within; });
        if (within && near > room) { room = near; heart = [x, y]; }
      }
    }

    // A road with two ends would hide its small self if they ran the same way, so there it leans out, to one side and then the other.
    const stops = marks.map((m, i) => {
      const lean = loop ? 0 : angle(sub(on(m.at + 0.006), on(m.at - 0.006))) + (i % 2 ? 1 : -1) * 1.25 - reach;
      return { i: i, at: m.at, name: m.name, from: m.at * (1 - share) + i * each, lean: lean };
    });
    const parts = data.parts || [[0, ''], [0.25, ''], [0.5, ''], [0.75, '']];
    function partOf(f) { let p = 0; for (let i = 0; i < parts.length; i++) if (f >= parts[i][0]) p = i; return p; }

    function at(u) {
      u = wrap(u);
      let lo = 0, hi = count;
      while (lo < hi) { const m = (lo + hi) >> 1; if (stops[m].from <= u) lo = m + 1; else hi = m; }
      const stop = stops[lo - 1] || stops[count - 1], inside = lo > 0 && u < stop.from + each;
      if (!inside) { const f = (u - lo * each) / (1 - share), q = on(f); return { p: q, arm: q, f: f, stop: stop, small: false, part: partOf(f) }; }
      const v = (u - stop.from) / each, arm = on(stop.at), d = loop ? sub(on(stop.at + v), arm) : mul(sub(on(v), start), polar(1, stop.lean));
      return { p: [arm[0] + d[0] * small, arm[1] + d[1] * small], arm: arm, f: stop.at, stop: stop, small: true, part: partOf(stop.at) };
    }
    return { id: data.id, name: data.name, km: data.km, loop: loop, on: on, at: at, stops: stops, parts: parts, partOf: partOf, each: each, share: share, small: small, start: start, heart: heart, round: loop && turning(line) < 0 ? -1 : 1, reach: reach, axis: axis };
  }

  // Which way a loop is walked: 1 against the clock, -1 with it.
  function turning(line) { return line.reduce((a, p, i) => { const q = line[(i + 1) % line.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0); }

  // One lap as points for the graphics card: x, y, how far through the lap, and a last number that carries three things:
  // which part of the road, a half more inside a stop, and how far along the road (0 to 1) in what is left under the half.
  const pack = (part, inStop, f) => part + (inStop ? 0.5 : 0) + Math.min(f, 0.9999) * 0.49;
  function lap(r, along, inStop) {
    const us = [];
    for (let i = 0, j = 0; i < along; i++) { const f = i / along; while (j < r.stops.length && r.stops[j].at <= f) j++; us.push(f * (1 - r.share) + j * r.each); }
    r.stops.forEach((s) => { for (let i = 0; i <= inStop; i++) us.push(s.from + (r.each * i / Math.max(1, inStop)) * 0.9999); });
    us.sort((a, b) => a - b);
    const out = [];
    us.forEach((u) => { const q = r.at(u); out.push(q.p[0], q.p[1], u, pack(q.part, q.small, q.f)); });
    out.push(r.start[0], r.start[1], 1, pack(3, false, 1));
    return out;
  }
  function bare(r, along) {
    const out = [];
    for (let i = 0; i <= along; i++) { const f = i / along, p = r.on(f); out.push(p[0], p[1], f, pack(r.partOf(Math.min(f, 0.9999)), false, f)); }
    return out;
  }
  function beads(r, still) {
    const out = [];
    r.stops.forEach((s) => { const p = r.on(s.at); const u = still ? s.at : s.from, w = pack(0, false, s.at); out.push(p[0], p[1], u, w, p[0], p[1], u, w); });
    return out;
  }

  // ---- how the paper moves ----

  const FOLDS = ['shell', 'whirlpool', 'bloom', 'fern', 'ripple', 'fall'];
  // hub: where the walkers stand. shrink and turn: what the paper does in one lap. big: how large a lap is walked.
  // ring 1: with age, a lap forgets its road and becomes a circle, which edge and round say how to go about.
  // plain 1: the road alone, without the small walks at its stops.
  // from: the place on the road's own map that stands on the hub. petal, spread: how much further round, or to which side, the next one goes.
  function fold(name, r) {
    const long = r.loop ? 1 : 0.86, radial = BEARING - r.axis;
    const P = { hub: polar(0.66, BEARING), big: 0.245, shrink: 0.146, turn: 0.95, from: [0, 0], petal: 0, spread: 0, face: radial, bend: 0, ahead: 0, plain: 0, ring: 0, edge: r.loop ? angle(sub(r.start, r.heart)) : 0, round: r.round };
    if (name === 'whirlpool') Object.assign(P, { big: 0.15, shrink: 0.2, bend: 1, ahead: 1 });
    if (name === 'bloom') Object.assign(P, { hub: [0, 0], big: 0.5 * long, shrink: 0.23, turn: 0.02, from: r.start, petal: GOLDEN, face: -r.reach });
    if (name === 'fern') Object.assign(P, { hub: polar(1, -1.75), big: 0.3 * long, shrink: 0.27, turn: -0.2, from: r.start, spread: 0.98 });
    if (name === 'fern') P.face = angle(mul(P.hub, [-P.shrink, P.turn])) - r.reach;
    if (name === 'ripple') Object.assign(P, { hub: [0, 0], big: 0.36, shrink: -0.34, turn: 0, from: r.heart, face: -r.axis, plain: 1, ring: 1 });
    P.box = name === 'ripple' ? [-1, -1, 1, 1] : reachOf(P, r);
    return P;
  }
  function mix(a, b, e) {
    const m = { old: a, next: b, e: e, edge: b.edge, round: b.round };
    ['big', 'shrink', 'turn', 'plain', 'ring'].forEach((k) => { m[k] = lerp(a[k], b[k], e); });
    // The second eye closes before the hub moves and opens after it has, since it stands where the hub is.
    ['bend', 'ahead'].forEach((k) => { m[k] = lerp(a[k], b[k], a[k] > b[k] ? Math.min(1, e * 2) : Math.max(0, e * 2 - 1)); });
    ['hub', 'from', 'box'].forEach((k) => { m[k] = a[k].map((v, i) => lerp(v, b[k][i], e)); });
    return m;
  }
  // Laps begin one after another, a quarter lap apart, whoever walks them. j counts them.
  function facing(P, j) {
    if (P.old) return turnBetween(facing(P.old, j), facing(P.next, j), P.e);
    return (P.face + P.petal * j + P.spread * (j % 2 ? 1 : -1)) % TAU;
  }
  function bend(P, z) {
    if (!P.bend) return z;
    const h = size(P.hub) || 1, away = div([P.bend, 0], size(P.hub) ? P.hub : [h, 0]);
    return div(z, add([1, 0], mul(away, z)));
  }
  function place(P, p, age, j, f) {
    let q = sub(p, P.from);
    if (P.ring && age > 0) { const c = polar(0.8, P.edge + P.round * f * TAU), e = P.ring * (1 - Math.exp(-0.9 * age)); q = [lerp(q[0], c[0], e), lerp(q[1], c[1], e)]; }
    const z = add(P.hub, mul(q, polar(P.big, facing(P, j))));
    return bend(P, mul(z, polar(Math.exp(-P.shrink * age), P.turn * age)));
  }
  // Where the mark walker k made at time s is by time t.
  function pen(P, r, s, t, k) {
    const n = Math.floor(s + k / 4 + 1e-9), q = r.at(s + k / 4 - n);
    return place(P, q.p, t - s, 4 * n - k, q.f);
  }

  // Everything the drawing can touch, so any road sits in the middle of its paper.
  function reachOf(P, r) {
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    const see = (z) => { b[0] = Math.min(b[0], z[0]); b[1] = Math.min(b[1], z[1]); b[2] = Math.max(b[2], z[0]); b[3] = Math.max(b[3], z[1]); };
    const pts = Array.from({ length: 90 }, (_, i) => r.on(i / 90)), ages = P.turn > 0.5 ? 70 : 24, long = P.turn > 0.5 ? TAU / P.turn : 6;
    for (let g = 0; g < ages; g++) for (const p of pts) for (let j = 0; j < (P.petal ? 13 : P.spread ? 2 : 1); j++) {
      see(place(P, p, g / ages * long, j));
      if (P.ahead) see(place(P, p, -g / ages * long, j));
    }
    const room = P.big * r.small * (1 - P.plain) * 0.8;
    return [b[0] - room, b[1] - room, b[2] + room, b[3] + room];
  }

  // ---- the fall: at each stop stands the whole road, and in it each stop again ----

  // A move is { a, b }: z goes to a z + b.
  const apply = (m, z) => add(mul(m.a, z), m.b);
  const then = (m, n) => ({ a: mul(m.a, n.a), b: apply(m, n.b) }); // n first, then m
  const back = (m) => ({ a: div([1, 0], m.a), b: div([-m.b[0], -m.b[1]], m.a) });
  function child(r, i) {
    const s = r.stops[i], c = r.on(s.at);
    if (r.loop) return { a: [r.stops.length > 40 ? 0.1 : 0.15, 0], b: c };
    const a = polar(r.stops.length > 40 ? 0.17 : 0.2, s.lean);
    return { a: a, b: sub(c, mul(a, r.start)) };
  }
  // Part of the way into a child: about the one point both share, so the last step lands exactly.
  function falling(c, f) {
    const still = div(c.b, sub([1, 0], c.a)), a = polar(Math.pow(size(c.a), -f), -angle(c.a) * f);
    return { a: a, b: sub(still, mul(a, still)) };
  }

  // ---- a walk of your own: points are [x, y, milliseconds] ----

  // A recorded walk, in kilometers. Read on this device, and only here.
  function gpx(text) {
    const all = (tag) => text.match(new RegExp('<' + tag + '\\b[^>]*?(/>|>[\\s\\S]*?</' + tag + '>)', 'g')) || [];
    const walked = all('trkpt'), found = walked.length > 1 ? walked : all('rtept'), step = Math.max(1, Math.floor(found.length / 6000)), out = [];
    let k = 0;
    for (let i = 0; i < found.length; i += step) {
      const lat = parseFloat((found[i].match(/\blat=["']([^"']+)/) || [])[1]), lon = parseFloat((found[i].match(/\blon=["']([^"']+)/) || [])[1]);
      if (!isFinite(lat) || !isFinite(lon)) continue;
      k = k || Math.cos(lat * Math.PI / 180);
      out.push([lon * k * 111.32, lat * 111.32, Date.parse((found[i].match(/<time>([^<]+)/) || [])[1])]);
    }
    // A point without a time gets one between its neighbors'.
    const known = out.map((p, i) => i).filter((i) => isFinite(out[i][2]));
    out.forEach((p, i) => {
      if (isFinite(p[2])) return;
      const b = known.find((n) => n > i), a = known[(b === undefined ? known.length : known.indexOf(b)) - 1];
      p[2] = a === undefined || b === undefined ? (known.length ? out[a === undefined ? b : a][2] : 0) : lerp(out[a][2], out[b][2], (i - a) / (b - a));
    });
    return out;
  }

  function own(points, linger) {
    const s = [0], xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
    for (let i = 1; i < points.length; i++) s.push(s[i - 1] + size(sub(points[i], points[i - 1])));
    const total = s[s.length - 1], half = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2;
    if (!(total > linger.near * 4) || !half) return null;
    const loop = size(sub(points[0], points[points.length - 1])) < total * 0.14;
    // The last step out of a place is part rest and part walking. The usual pace says how much is walking.
    const paces = points.slice(1).map((p, i) => (s[i + 1] - s[i]) / (p[2] - points[i][2])).filter((v) => v > 0 && isFinite(v)).sort((a, b) => a - b), pace = paces[paces.length >> 1] || Infinity;
    let stops = [];
    for (let i = 0; i < points.length - 1; i++) {
      let j = i;
      while (j + 1 < points.length && size(sub(points[j + 1], points[i])) < linger.near) j++;
      const out = Math.min(j + 1, points.length - 1), rest = points[j][2] - points[i][2] + Math.max(0, points[out][2] - points[j][2] - (s[out] - s[j]) / pace);
      if (rest >= linger.ms) { stops.push([s[i] / total, rest]); i = j; }
    }
    stops = stops.filter((v) => v[0] > 0.004 && v[0] < 0.996).sort((a, b) => b[1] - a[1]).slice(0, 88).map((v) => v[0]).sort((a, b) => a - b);
    if (!stops.length) stops = [0.07, 0.21, 0.34, 0.45, 0.58, 0.72, 0.88];
    const c = [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...ys) + Math.min(...ys)) / 2], closed = loop ? points.concat([points[0]]) : points;
    const S = loop ? s.concat(total + size(sub(points[0], points[points.length - 1]))) : s, end = S[S.length - 1], N = 1200, line = [];
    for (let i = 0, j = 0, px = 0, py = 0; i < N; i++) {
      const want = end * i / (loop ? N : N - 1);
      while (j < S.length - 2 && S[j + 1] < want) j++;
      const g = S[j + 1] > S[j] ? Math.min(1, (want - S[j]) / (S[j + 1] - S[j])) : 0;
      const x = Math.round((lerp(closed[j][0], closed[j + 1][0], g) - c[0]) / half * 4000), y = Math.round((lerp(closed[j][1], closed[j + 1][1], g) - c[1]) / half * 4000);
      line.push(x - px, y - py); px = x; py = y;
    }
    return { id: 'own', name: 'Your walk', loop: loop, line: line, stops: stops.map((v) => [v * total / end, '']) };
  }

  // ---- the inks: hue and strength from the places, lightness from the paper ----

  const PAPER = { dark: '#13110E', light: '#F5F0E8' };
  const DYES = {
    'shikoku-88': [[158, 0.085], [88, 0.115], [12, 0.115], [238, 0.095]],
    'camino-frances': [[28, 0.13], [86, 0.115], [146, 0.085], [305, 0.085]],
    'camino-norte': [[236, 0.1], [100, 0.115], [285, 0.085], [150, 0.09]],
    'camino-primitivo': [[62, 0.095], [132, 0.095], [245, 0.085], [350, 0.105]],
    'camino-portugues': [[262, 0.12], [5, 0.12], [125, 0.09], [78, 0.115]],
    'camino-ingles': [[222, 0.08], [185, 0.075], [36, 0.115], [82, 0.09]],
    'kumano-nakahechi': [[48, 0.105], [142, 0.09], [212, 0.06], [32, 0.145]],
    'kumano-kohechi': [[165, 0.08], [55, 0.085], [278, 0.09], [22, 0.13]],
    'st-olav': [[248, 0.095], [95, 0.095], [328, 0.095], [168, 0.075]],
    own: [[158, 0.085], [88, 0.115], [12, 0.115], [238, 0.095]],
  };
  function inks(id, dark) {
    return DYES[id].map((d) => {
      const L = dark ? 0.77 : 0.5, a = d[1] * Math.cos(d[0] * TAU / 360), b = d[1] * Math.sin(d[0] * TAU / 360);
      const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3), m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3), s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
      return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
        .map((v) => Math.max(0, Math.min(1, v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)));
    });
  }

  const api = { FOLDS, PAPER, road, lap, bare, beads, fold, mix, facing, bend, place, pen, apply, then, back, child, falling, gpx, own, inks, mul, polar, size, angle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WithinCore = api;
})(typeof self !== 'undefined' ? self : this);
