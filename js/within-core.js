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

  // reach: for one walk among many, how far its far end stands from its start. The start is then at 0, 0 and the far end
  // straight along x, so that every walk leaves from one place. tint: the one ink it is drawn in.
  function road(data, reach_, tint) {
    let line = [];
    const flat = data.line, loop = data.loop;
    for (let i = 0, x = 0, y = 0; i < flat.length; i += 2) { x += flat[i]; y += flat[i + 1]; line.push([x / 4000, y / 4000]); }
    const n = line.length;
    let north = (p) => p;
    if (reach_) {
      const o = line[0], far = line.reduce((a, p) => (size(sub(p, o)) > size(sub(a, o)) ? p : a), line[1]), m = div([reach_, 0], sub(far, o));
      north = (p) => div(p, m);
      line = line.map((p) => mul(sub(p, o), m));
    }
    function on(f) {
      f = wrap(f);
      const s = loop ? f * n : (f < 0.5 ? f * 2 : 2 - f * 2) * (n - 1), i = Math.min(Math.floor(s), n - 1), a = line[i], b = line[loop ? (i + 1) % n : Math.min(i + 1, n - 1)], g = s - i;
      return [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g];
    }
    // A stop of ours is [at, name, question, Japanese name, story]; of a recorded walk, [at, name, what was done there].
    const mark = (s, at) => ({ at: at, name: s[1], tint: typeof s[2] === 'number' ? s[2] : undefined, ask: typeof s[2] === 'string' ? s[2] : '', ja: s[3] || '', note: s[4] || '' });
    let marks = data.stops.map((s) => mark(s, loop ? s[0] : s[0] / 2));
    if (!loop) marks = marks.concat(data.stops.filter((s) => s[0] < 0.995).reverse().map((s) => mark(s, 1 - s[0] / 2)));

    const start = on(0), count = marks.length, share = count > 40 ? 0.5 : Math.min(0.36, count * 0.12), each = share / count;
    const small = 0.095 * Math.pow(88 / count, 0.3) * (loop ? 1 : 1.35);
    let tip = start, xx = 0, yy = 0, xy = 0;
    line.forEach((p) => { if (size(sub(p, start)) > size(sub(tip, start))) tip = p; xx += p[0] * p[0]; yy += p[1] * p[1]; xy += p[0] * p[1]; });
    const reach = angle(sub(tip, start)), axis = 0.5 * Math.atan2(2 * xy, xx - yy);

    // The place inside a loop that is farthest from its road. Ripples start there.
    let heart = [0, 0], room = 0;
    if (loop) {
      const ring = Array.from({ length: 240 }, (_, i) => on(i / 240));
      const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, fine = reach_ ? 16 : 50;
      for (let i = 0.5; i < fine; i++) for (let j = 0.5; j < fine; j++) {
        const x = x0 + w * i / fine, y = y0 + h * j / fine;
        let within = false, near = Infinity;
        ring.forEach((a, i) => { const b = ring[(i + 1) % 240]; near = Math.min(near, size([a[0] - x, a[1] - y])); if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) within = !within; });
        if (within && near > room) { room = near; heart = [x, y]; }
      }
    }

    // How it hangs in the fall, where it is met alone: in the middle of the page, as large as any other.
    const box = [0, 1].map((i) => [Math.min(...line.map((p) => p[i])), Math.max(...line.map((p) => p[i]))]), half = Math.max(box[0][1] - box[0][0], box[1][1] - box[1][0]) / 2;
    const hang = reach_ ? { a: [1 / half, 0], b: [-(box[0][0] + box[0][1]) / 2 / half, -(box[1][0] + box[1][1]) / 2 / half] } : { a: [1, 0], b: [0, 0] };

    // A road with two ends would hide its small self if they ran the same way, so there it leans out, to one side and then the other.
    const stops = marks.map((m, i) => {
      const lean = loop ? 0 : angle(sub(on(m.at + 0.006), on(m.at - 0.006))) + (i % 2 ? 1 : -1) * 1.25 - reach;
      return Object.assign(m, { i: i, from: m.at * (1 - share) + i * each, lean: lean });
    });
    const parts = data.parts || [[0, ''], [0.25, ''], [0.5, ''], [0.75, '']];
    function partOf(f) { if (tint !== undefined) return tint; let p = 0; for (let i = 0; i < parts.length; i++) if (f >= parts[i][0]) p = i; return p; }

    function at(u) {
      u = wrap(u);
      let lo = 0, hi = count;
      while (lo < hi) { const m = (lo + hi) >> 1; if (stops[m].from <= u) lo = m + 1; else hi = m; }
      const stop = stops[lo - 1] || stops[count - 1], inside = lo > 0 && u < stop.from + each;
      if (!inside) { const f = (u - lo * each) / (1 - share), q = on(f); return { p: q, arm: q, f: f, stop: stop, small: false, part: partOf(f) }; }
      const v = (u - stop.from) / each, arm = on(stop.at), d = loop ? sub(on(stop.at + v), arm) : mul(sub(on(v), start), polar(1, stop.lean));
      return { p: [arm[0] + d[0] * small, arm[1] + d[1] * small], arm: arm, f: stop.at, stop: stop, small: true, part: stop.tint === undefined ? partOf(stop.at) : stop.tint };
    }
    // How far through a lap a walker passes a place on the road.
    const clock = (f) => { let k = 0; while (k < count && stops[k].at < f) k++; return f * (1 - share) + k * each; };
    const self = { data: data, north: north, clock: clock, whose: 0, id: data.id, name: data.name, km: data.km, when: data.when, loop: loop, tip: tip, middle: [0, 0], hang: hang, on: on, at: at, stops: stops, parts: parts, partOf: partOf, each: each, share: share, small: small, start: start, heart: heart, round: loop && turning(line) < 0 ? -1 : 1, reach: reach, axis: axis };
    self.many = [self]; self.walkOf = () => self;
    return self;
  }

  // Which way a loop is walked: 1 against the clock, -1 with it.
  function turning(line) { return line.reduce((a, p, i) => { const q = line[(i + 1) % line.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0); }

  // Many walks, wound together: each lap is another one, and the newest is at the rim. walks are PilgrimFile's, oldest first.
  function journal(walks) {
    const MOST = 240, latest = walks.slice(-MOST), long = Math.max(...latest.map((w) => w.km)), many = [];
    latest.forEach((w) => {
      const s = shape(w.points, w.stops.map((m) => [m.at, m.name, m.kind])); if (!s) return;
      if (!s.stops.length) { const o = w.points[0]; let far = 0, go = 0, at = 0; w.points.forEach((p, i) => { if (i) go += size(sub(p, w.points[i - 1])); if (size(sub(p, o)) > far) { far = size(sub(p, o)); at = go; } }); s.stops = [[s.loop ? at / go * s.open : at / go, 'The far end']]; }
      const r = road(Object.assign(s, { id: 'own', name: 'Your walks', km: w.km, when: w.when }), REACH * Math.max(0.55, Math.pow(w.km / long, 0.28)), season(w.when, w.lat));
      r.tally = Object.assign({ talked: 0, sat: 0, paused: 0 }, w.done); r.marks = w.stops.filter((m) => m.kind === 0).map((m) => m.name);
      many.push(r);
    });
    if (!many.length) return null;
    return wind(many, { id: 'own', ends: true, name: many.length === 1 ? 'One walk' : many.length + ' walks', latest: walks.length > MOST });
  }
  const REACH = 1.5, turnOf = (many) => (j) => many[(((j - 1) % many.length) + many.length) % many.length];
  // ends: they begin with someone's first walk, where a road of ours is gone round for ever.
  // What walks wound together have in common with one road, so that they can be folded like one.
  function wind(many, more) {
    return Object.assign({ mixed: true, loop: true, many: many, km: many.reduce((a, r) => a + r.km, 0), start: [0, 0], heart: [REACH / 2, 0], middle: [REACH / 2, 0], reach: 0, axis: 0, small: Math.max(...many.map((r) => r.small)) * REACH, walkOf: turnOf(many) }, more);
  }
  function years(walks) { return Array.from(new Set(walks.map((w) => new Date(w.when).getFullYear()))).sort((a, b) => b - a); }
  // Two journals. In the whirlpool each winds into an eye of its own; anywhere else they are woven by date.
  function pair(a, b) {
    b.many.forEach((r) => { r.whose = 1; });
    const both = a.many.concat(b.many), woven = both.slice().sort((p, q) => p.when - q.when);
    return wind(both, { id: 'own', ends: true, name: a.name + ' and ' + b.name, latest: a.latest || b.latest, counts: [a.many.length, b.many.length], sides: [turnOf(a.many), turnOf(b.many)], walkOf: turnOf(woven), parts: [a, b] });
  }
  // Our own nine roads, one after another, each in one ink.
  function together(roads) {
    const long = Math.max(...roads.map((r) => r.km));
    return wind(roads.map((r, i) => road(r.data, REACH * Math.max(0.6, Math.pow(r.km / long, 0.16)), i)), { id: 'all', name: 'Nine roads' });
  }
  // 0 spring, 1 summer, 2 autumn, 3 winter, on the half of the world it was walked in.
  function season(when, lat) { const s = [3, 3, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3][new Date(when).getUTCMonth()]; return lat < 0 ? (s + 2) % 4 : s; }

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

  const PAPER_FOLDS = ['shell', 'whirlpool', 'bloom', 'fern', 'ripple'], FOLDS = PAPER_FOLDS.concat('snow', 'fall');
  // hub: where the walkers stand. shrink and turn: what the paper does in one lap. big: how large a lap is walked.
  // ring 1: with age, a lap forgets its road and becomes a circle, begun at edge and gone about the way the road is.
  // plain 1: the road alone, without the small walks at its stops.
  // from: the place on the road's own map that stands on the hub. petal, spread: how much further round, or to which side, the next one goes.
  function fold(name, r) {
    const long = r.loop ? 1 : 0.86, radial = BEARING - r.axis;
    const P = { hub: polar(0.66, BEARING), big: 0.245, shrink: 0.146, turn: 0.95, from: r.middle, petal: 0, spread: 0, face: radial, bend: 0, ahead: 0, plain: 0, ring: 0, edge: r.loop ? angle(sub(r.start, r.heart)) : 0 };
    if (name === 'whirlpool') Object.assign(P, { big: 0.15, shrink: 0.2, bend: 1, ahead: 1 });
    if (name === 'bloom') Object.assign(P, { hub: [0, 0], big: 0.5 * long, shrink: 0.23, turn: 0.02, from: r.start, petal: GOLDEN, face: -r.reach });
    if (name === 'fern') Object.assign(P, { hub: polar(1, -1.75), big: 0.3 * long, shrink: 0.27, turn: -0.2, from: r.start, spread: 0.98 });
    if (name === 'fern') P.face = angle(mul(P.hub, [-P.shrink, P.turn])) - r.reach;
    if (name === 'ripple') Object.assign(P, { hub: [0, 0], big: 0.36, shrink: -0.34, turn: 0, from: r.heart, face: -r.axis, plain: 1, ring: 1 });
    // Many walks are wound closer, so a year of them can be seen at once.
    if (r.many.length > 1 && name !== 'ripple') { P.shrink *= 0.62; P.turn *= 0.62; }
    P.box = name === 'ripple' ? [-1, -1, 1, 1] : reachOf(P, r);
    if (name === 'whirlpool' && r.sides) { P.ahead = 0; P.two = 1; }
    return P;
  }
  function mix(a, b, e) {
    const m = { old: a, next: b, e: e, edge: b.edge };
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
  function place(P, p, age, j, f, round) { return put(P, p, age, facing(P, j), f, round); }
  function put(P, p, age, face, f, round) {
    let q = sub(p, P.from);
    if (P.ring && age > 0) { const c = polar(0.8, P.edge + round * f * TAU), e = P.ring * (1 - Math.exp(-0.9 * age)); q = [lerp(q[0], c[0], e), lerp(q[1], c[1], e)]; }
    const z = add(P.hub, mul(q, polar(P.big, face)));
    return bend(P, mul(z, polar(Math.exp(-P.shrink * age), P.turn * age)));
  }
  // Where a walker is, some way through a lap. Where only the road is drawn, no one stops on it.
  function stand(P, walk, u) {
    const q = walk.at(u); if (!P.plain) return q;
    const on = walk.on(u), e = P.plain, near = (p) => [lerp(p[0], on[0], e), lerp(p[1], on[1], e)];
    return Object.assign({}, q, { p: near(q.p), arm: near(q.arm), f: lerp(q.f, wrap(u), e) });
  }
  // Where the mark walker k made at time s is by time t.
  function pen(P, r, s, t, k) {
    const n = Math.floor(s + k / 4 + 1e-9), w = r.walkOf(4 * n - k), q = stand(P, w, s + k / 4 - n);
    return place(P, q.p, t - s, 4 * n - k, q.f, w.round);
  }

  // Everything the drawing can touch, so any road sits in the middle of its paper.
  function reachOf(P, r) {
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    const see = (z) => { b[0] = Math.min(b[0], z[0]); b[1] = Math.min(b[1], z[1]); b[2] = Math.max(b[2], z[0]); b[3] = Math.max(b[3], z[1]); };
    const some = r.many.length < 9 ? r.many : Array.from({ length: 9 }, (_, i) => r.many[Math.floor(i * r.many.length / 9)]), pts = some.flatMap((w) => Array.from({ length: some.length > 1 ? 40 : 90 }, (_, i, a) => w.on(i / (some.length > 1 ? 40 : 90)))), ages = P.turn > 0.5 ? 70 : 24, long = P.turn > 0.5 ? TAU / P.turn : 6;
    see([0, 0]); // where it all winds in to, however many laps away
    for (let g = 0; g < ages; g++) for (const p of pts) for (let j = 0; j < (P.petal ? 13 : P.spread ? 2 : 1); j++) {
      const z = place(P, p, g / ages * long, j); see(z);
      if (P.bend) see(sub(P.hub, z)); // a whirlpool is the same turned halfway round
    }
    const room = P.big * r.small * (1 - P.plain) * 0.8;
    return [b[0] - room, b[1] - room, b[2] + room, b[3] + room];
  }

  // The laps to be drawn: which walk each is, when it began, which way it faces and how strongly it shows, by walk and by size.
  // laps[walk * 4 + size] is a flat list of [begun, facing, 0, 0, strength, way round]; a strength below 0 is a lap still to come.
  // first: no lap begun before that one. side: 1 for the second of two people, who is the same drawing turned about the middle.
  function laps(P, r, t, w, h, fade, how) {
    const first = how && how.first !== undefined ? how.first : -Infinity, side_ = (how && how.side) || 0, walkOf = P.two ? r.sides[side_] : r.walkOf;
    const b = P.box, unit = Math.min(w / (b[2] - b[0]), h / (b[3] - b[1])) * 0.9, out = [], beads = [], full = P.big * unit;
    const centered = size(P.hub) < 0.14; // where every lap crosses the same middle, old ones step back
    const thin = (s, from, to) => Math.max(0, Math.min(1, (s - from) / (to - from)));
    for (let k = 0; k < 4; k++) for (let side = -1; side <= (P.ahead > 0.01 ? 1 : 0); side += 2) for (let i = 0; i < 110; i++) {
      const n = Math.floor(t + k / 4) + (side < 0 ? -i : i), rel = n - k / 4 - t, age = side < 0 ? Math.max(0, -rel - 1) : Math.max(0, rel), s = full * Math.exp(-P.shrink * age);
      if (s < 1.5 || s > w + h || (side < 0 && 4 * n - k < first)) break;
      const walk = walkOf(4 * n - k), at = r.many.indexOf(walk), px = P.bend > 0.01 && age < 7 ? full * 2 : s;
      const show = thin(s, 1.5, 5) * (P.shrink < 0 ? Math.pow(1 - thin(s, full, (w + h) * 0.42), 1.4) : centered ? Math.pow(s / full, 0.55) : 1);
      const one = [rel, facing(P, 4 * n - k), 0, 0, (side < 0 ? 1 : -P.ahead) * show, walk.round], key = at * 4 + (px > 95 ? 0 : px > 38 ? 1 : px > 14 ? 2 : 3);
      (out[key] = out[key] || []).push(...one);
      if (s * (P.bend > 0.5 ? 0.3 : 1) > 26 && side < 0 && P.plain < 0.5) (beads[at] = beads[at] || []).push(...one);
    }
    const mid = [-(b[0] + b[2]) / 2 * unit, -(b[1] + b[3]) / 2 * unit];
    if (side_) { mid[0] += P.hub[0] * unit; mid[1] += P.hub[1] * unit; }
    return { P: P, falling: false, fade: fade, now: t, unit: side_ ? -unit : unit, mid: mid, walkOf: walkOf, laps: out, beads: beads };
  }

  // ---- snow: a road from the middle, six ways round and in a mirror, and at its stops the road again ----

  // A road's flake number seed, grown as far as g (0 to 1). Each piece is a move { a, b } of the road, in a mirror first
  // if flip, drawn as far along as upTo (0 to 1, of the way out). An arm is 1 long.
  function flake(r, seed, g) {
    const dice = (n) => { let h = Math.imul(seed * 7919 + n * 104729 + 13, 0x45d9f3b); h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const D = size(sub(r.tip, r.start)), end = r.loop ? 1 : 0.5, sixth = TAU / 6, one = [], open = (v) => Math.max(0, Math.min(1, v));
    const at = (long, turn, where) => { const a = polar(long / D, turn - angle(sub(r.tip, r.start))); return { a: a, b: sub(where, mul(a, r.start)) }; };
    const pick = (n, salt) => {
      const some = r.stops.filter((s) => s.at > end * 0.05 && s.at < end * 0.96), got = [];
      for (let i = 0; i < n && some.length; i++) { const want = end * (i + 0.35 + 0.6 * dice(salt + i)) / n, s = some.reduce((a, b) => (Math.abs(b.at - want) < Math.abs(a.at - want) ? b : a)); if (got.indexOf(s) < 0) got.push(s); }
      return got;
    };
    const arm = at(1, 0, [0, 0]);
    one.push({ m: arm, upTo: open(g * 1.25), heavy: 1 });
    pick(8, 1).forEach((s, i) => {
      const c = apply(arm, r.on(s.at)), long = Math.max(0.1, 0.56 - 0.42 * c[0]) * (0.62 + 0.62 * dice(40 + i)), up = open((g * 1.25 - s.at / end) * 2.1), limb = at(long, sixth, c);
      one.push({ m: limb, upTo: up, heavy: 0.95 });
      pick(4, 60 + i * 5).forEach((q, k) => [0, 2 * sixth].forEach((turn) => one.push({ m: at(long * (0.46 - 0.24 * q.at / end) * (0.75 + 0.5 * dice(200 + i * 9 + k)), turn, apply(limb, r.on(q.at))), upTo: open((up - q.at / end) * 2), heavy: 0.8 })));
    });
    const out = [];
    one.filter((q) => q.upTo > 0).forEach((q) => { for (let k = 0; k < 6; k++) [false, true].forEach((flip) => {
      const go = polar(1, k * sixth), turn = (z) => mul(go, flip ? [z[0], -z[1]] : z);
      out.push({ m: { a: turn(q.m.a), b: turn(q.m.b) }, flip: flip, upTo: q.upTo, heavy: q.heavy });
    }); });
    return out;
  }

  // ---- the fall: at each stop stands the whole road, and in it each stop again ----

  // A move is { a, b }: z goes to a z + b.
  const apply = (m, z) => add(mul(m.a, z), m.b);
  const then = (m, n) => ({ a: mul(m.a, n.a), b: apply(m, n.b) }); // n first, then m
  const back = (m) => ({ a: div([1, 0], m.a), b: div([-m.b[0], -m.b[1]], m.a) });
  // What stands at stop i of a road: the road itself, or in a journal another walk, begun where the stop is.
  function child(r, i, kid) {
    const s = r.stops[i], c = r.on(s.at);
    // The more stops a walk has, the smaller what stands at each, so that together they never outgrow the page.
    if (kid) { const big = 0.24 * Math.min(1, Math.sqrt(9 / r.stops.length)) * size(kid.hang.a) / size(r.hang.a), m = { a: polar(big, r.loop ? angle(sub(c, r.heart)) : s.lean + r.reach), b: c }; return then(then(r.hang, m), back(kid.hang)); }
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

  const steps = (points) => { const s = [0]; for (let i = 1; i < points.length; i++) s.push(s[i - 1] + size(sub(points[i], points[i - 1]))); return s; };
  function own(points, linger) {
    const s = steps(points), total = s[s.length - 1];
    if (!(total > linger.near * 4)) return null;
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
    return Object.assign({ id: 'own', name: 'Your walk' }, shape(points, stops.map((v) => [v, ''])));
  }
  // The line itself: closed if it came back to where it began, and in the same whole numbers as a baked road.
  function shape(points, stops) {
    const s = steps(points), total = s[s.length - 1], least = (i) => points.reduce((a, p) => Math.min(a, p[i]), Infinity), most = (i) => points.reduce((a, p) => Math.max(a, p[i]), -Infinity);
    const x0 = least(0), x1 = most(0), y0 = least(1), y1 = most(1), half = Math.max(x1 - x0, y1 - y0) / 2;
    if (!half) return null;
    const loop = size(sub(points[0], points[points.length - 1])) < total * 0.14;
    const c = [(x0 + x1) / 2, (y0 + y1) / 2], closed = loop ? points.concat([points[0]]) : points;
    const S = loop ? s.concat(total + size(sub(points[0], points[points.length - 1]))) : s, end = S[S.length - 1], N = 1200, line = [];
    for (let i = 0, j = 0, px = 0, py = 0; i < N; i++) {
      const want = end * i / (loop ? N : N - 1);
      while (j < S.length - 2 && S[j + 1] < want) j++;
      const g = S[j + 1] > S[j] ? Math.min(1, (want - S[j]) / (S[j + 1] - S[j])) : 0;
      const x = Math.round((lerp(closed[j][0], closed[j + 1][0], g) - c[0]) / half * 4000), y = Math.round((lerp(closed[j][1], closed[j + 1][1], g) - c[1]) / half * 4000);
      line.push(x - px, y - py); px = x; py = y;
    }
    return { loop: loop, open: total / end, line: line, stops: stops.map((v) => [v[0] * total / end].concat(v.slice(1))) };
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
    all: [[88, 0.115], [50, 0.115], [232, 0.1], [268, 0.11], [128, 0.095], [168, 0.08], [28, 0.13], [350, 0.115], [312, 0.1]],
  };
  function inks(id, dark) {
    return DYES[id].map((d) => {
      const L = dark ? 0.77 : 0.5, a = d[1] * Math.cos(d[0] * TAU / 360), b = d[1] * Math.sin(d[0] * TAU / 360);
      const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3), m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3), s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
      return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
        .map((v) => Math.max(0, Math.min(1, v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)));
    });
  }

  // Everything the brush needs to know about color. clear: for a drawing with no paper of its own.
  function tone(id, night, clear) {
    const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), four = inks(id, night);
    return { night: night, paper: clear ? (night ? [0, 0, 0] : [1, 1, 1]) : hex(PAPER[night ? 'dark' : 'light']), wet: hex(night ? '#FFF6E4' : '#2C241E'), seal: hex(night ? '#E0694A' : '#B8412A'), ink: four.flat(),
      line: night ? '255,246,228' : '44,36,30', css: four.map((c) => 'rgb(' + c.map((v) => Math.round(v * 255)) + ')') };
  }

  const api = { FOLDS, PAPER_FOLDS, PAPER, road, lap, bare, beads, fold, mix, facing, bend, place, put, stand, flake, pen, apply, then, back, child, falling, gpx, own, journal, pair, together, years, season, inks, tone, laps, mul, polar, size, angle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WithinCore = api;
})(typeof self !== 'undefined' ? self : this);
