/* Within: what is on the paper. A scene holds one road (or many walks wound together), the
 * pattern it is folded in, and the hour; and says what there is to draw. The page has one,
 * and a picture, a print or a moving picture is given a copy. window.WithinScene() and
 * window.WithinPaint(sheet, scene, tone, now, d). The scene is DOM-free: js/within-scene.test.js.
 */
(function (root) {
  'use strict';
  const C = typeof module !== 'undefined' && module.exports ? require('./within-core.js') : root.WithinCore;
  const LAP = 84, TURNING = 2600, FALL = 15, FLAKE = 30, TAU = Math.PI * 2, PLAIN = 9, END = 0.85; // seconds, but for TURNING
  const FEW = 30, DEEP = 160; // laps: how many a road grows by at least, and how many more wind in behind it
  const thin = (s, from, to) => Math.max(0, Math.min(1, (s - from) / (to - from)));

  // The bells of a place, each [seconds from now, note, soft]. Marking a place rings high, talking twice, sitting still low and
  // long, a pause in between. A temple rings its province.
  Scene.bells = function (q) {
    if (q.stop.tint === undefined) return [[0, q.part + q.stop.i, true]];
    return [[[0, 4, false]], [[0, 2, true], [0.19, 3, true]], [[0, 0, true]], [[0, 1, true]]][q.stop.tint];
  };
  function Scene() {
    const self = { road: null, t: 0.4, first: undefined, roll: 0 };
    let look = { name: 'shell', P: null }, going = null, growing = null, doors = [], last = [];
    const fall = { way: [], i: 0, x: 0 };
    Object.defineProperty(self, 'name', { get: () => (going ? going.b.name : look.name) });
    Object.defineProperty(self, 'busy', { get: () => !!(going || growing) });
    Object.defineProperty(self, 'growing', { get: () => !!growing });

    const lookOf = (name) => ({ name: name, P: C.PAPER_FOLDS.includes(name) ? C.fold(name, self.road) : null });
    self.lay = function (road) { const name = self.name; self.road = road; self.first = undefined; going = growing = null; doors = []; look = lookOf(name); startFall(); };
    // How many laps there are of someone's own walks. In the whirlpool of two people it is the longer of the two.
    const long = () => (self.road.sides && self.name === 'whirlpool' ? Math.max.apply(null, self.road.counts) : self.road.many.length);
    // No further back than the first of them.
    const earliest = () => (self.road.ends && long() >= FEW ? (1 - long()) / 4 + 0.3 : -Infinity);
    self.fold = function (name) {
      if (!self.road) { look = { name: name, P: null }; return; }
      if (name === self.name) return;
      if (name === 'fall') startFall();
      const b = lookOf(name); let a = going ? (going.now ? { name: going.b.name, P: going.now } : going.b) : look;
      // What was still growing is left as it is while it fades, and what comes has the hour to itself.
      const was = { t: self.t, first: self.first };
      if (growing && !b.P) { a = Object.assign({}, a, was); grown(); }
      // Two people stand on their own sides only in the whirlpool, so there the drawing cannot simply turn into it.
      going = { a: a, b: b, since: null, now: null, whole: !!(a.P && b.P) && !(self.road.sides && (a.name === 'whirlpool' || name === 'whirlpool')) };
      if (!growing && self.t < earliest()) { going.a = Object.assign({}, was, a); self.t = earliest(); }
    };
    function grown() { self.t = END; self.first = undefined; growing = null; }
    self.settle = function () { if (going) { look = going.b; going = null; } if (growing) grown(); };

    // ---- the hour ----

    self.move = function (by) {
      self.t += by; if (self.name === 'fall') sink(by * LAP / FALL);
      if (by < 0) self.t = Math.max(self.t, earliest());
    };
    // From the first lap to this one, quickly and then at a walk.
    self.grow = function (seconds) {
      if (!C.PAPER_FOLDS.includes(self.name)) return;
      growing = { since: null, n: Math.max(FEW, long()), seconds: seconds }; self.grownTo(0, growing.n);
    };
    // The newest lap comes nearer, and behind the first of them the road winds on inward.
    self.grownTo = function (e, n) { self.first = 1 - n - DEEP * Math.pow(thin(e, 0.35, 1), 1.5); self.t = END - n / 4 * Math.pow(1 - e, 2.4); };
    self.tick = function (now, by) {
      if (!growing) { if (by) self.move(by); return; }
      if (growing.since === null) growing.since = now;
      const e = Math.min(1, (now - growing.since) / 1000 / growing.seconds); self.grownTo(e, growing.n);
      if (e >= 1) grown();
    };
    // The walk that is being added, while someone's walks are growing. Where they are gone round more than once, only the last time.
    self.passing = function () { const j = 4 * Math.floor(self.t); return growing && self.road.ends && !(self.road.sides && self.name === 'whirlpool') && j > -self.road.many.length ? self.road.walkOf(j) : null; };
    // Where nothing moves, a flake is shown whole.
    self.ripen = function () { const c = self.t * LAP / FLAKE, e = c - Math.floor(c); if (self.name === 'snow' && (e < 0.56 || e > 0.8)) self.t = (Math.floor(c) + 0.62) * FLAKE / LAP; };
    // Where the k-th of the four walkers is. With two people in the whirlpool, two walk for each.
    self.walker = function (k) {
      const two = self.road.sides && self.name === 'whirlpool', at = two ? (k % 2) * 2 : k, n = Math.floor(self.t + at / 4), walk = (two ? self.road.sides[k >> 1] : self.road.walkOf)(4 * n - at), u = self.t + at / 4 - n;
      return { walk: walk, u: u, q: walk.at(u) };
    };
    self.walkNow = function () { return self.road.walkOf(4 * Math.floor(self.t)); };

    // ---- the fall ----

    // What stands at each stop of a walk: the road again, or where many are wound together, another of them.
    function doorsOf(w) {
      const many = self.road.many;
      if (!doors[w]) doors[w] = many[w].stops.map(function (_, i) {
        const kid = self.road.mixed ? (w + 1 + i) % many.length : w, d = self.road.mixed ? C.child(many[w], i, many[kid]) : C.child(many[w], i);
        d.size = C.size(d.a); d.i = i; d.of = w; d.kid = kid; return d;
      });
      return doors[w];
    }
    // Which stop to fall into next: the one the walker there is coming to, so it is never the same way down.
    const nextDoor = (w) => doorsOf(w)[self.road.many[w].at(self.t).stop.i];
    function startFall() { fall.way = [nextDoor(self.road.many.indexOf(self.walkNow()))]; fall.i = 0; fall.x = 0; }
    function sink(by) {
      fall.x += by;
      while (fall.x >= 1) { fall.x -= 1; fall.i++; if (!fall.way[fall.i]) fall.way.push(nextDoor(fall.way[fall.i - 1].kid)); if (fall.i > 40) { fall.way.shift(); fall.i--; } }
      while (fall.x < 0) { if (!fall.i) { fall.x = 0; break; } fall.x += 1; fall.i--; }
    }
    // Fall by the stops given, and be at the i-th of them, x of the way in.
    self.fallBy = function (way, i, x, from) { let w = from || 0; fall.way = way.map(function (n) { const d = doorsOf(w)[n]; w = d.kid; return d; }); fall.i = i; fall.x = x; };

    function layer(S, fade) { return { falling: true, fade: fade, now: self.t, unit: 1, whole: S, mid: [0, 0], laps: [], beads: [], copies: [] }; }
    function stand(L, which, m, flip, heavy, upTo, bead) {
      const s = C.size(m.a) * L.whole, S = L.whole, one = [m.b[0] * S, m.b[1] * S, flip ? -s : s, C.angle(m.a), heavy, upTo], key = which * 4 + (s > S * 2.4 ? 0 : s > S * 0.5 ? 1 : s > S * 0.09 ? 2 : 3);
      (L.laps[key] = L.laps[key] || []).push.apply(L.laps[key], one);
      if (bead) { (L.beads[which] = L.beads[which] || []).push.apply(L.beads[which], one); L.copies.push({ m: m, flip: flip, heavy: heavy, s: s, walk: self.road.many[which], upTo: upTo }); }
    }
    function fallOf(w, h, fade) {
      const S = Math.min(w, h) * 0.45, away = Math.hypot(w, h) / 2, into = fall.way[fall.i], f = fall.x - Math.sin(fall.x * TAU) / TAU * 0.94, L = layer(S, fade);
      // The neighbors of the stop you are falling into step back as you arrive, so it is met alone.
      const alone = 1 - 0.75 * thin(f, 0.45, 0.95), before = fall.i ? fall.way[fall.i - 1] : null, first = before ? -1 : 0;
      let drawn = 0;
      (function sow(m, deep, shy, which) {
        const s = C.size(m.a) * S;
        const least = S * (shy < 1 ? 0.07 : 0.012); // what is stepping back need not be drawn to its last leaf
        if (s < least || Math.hypot(m.b[0], m.b[1]) * S - s * 1.45 > away) return;
        const heavy = shy * thin(s, least, least * 2.8) * (1 - thin(s, S * 2.6, S * 9));
        if (heavy > 0.004) { if (++drawn > 12000) return; stand(L, which, C.then(m, self.road.many[which].hang), false, heavy, PLAIN, s > S * 0.12); }
        if (deep > 3) return;
        const a = m.a[0], b = m.a[1], list = doorsOf(which);
        for (let i = 0; i < list.length; i++) {
          const d = list[i], next = s * d.size; if (next < least) continue;
          const shyer = deep === -1 && i !== before.i ? 0.25 : deep === 0 && i !== into.i && shy === 1 ? alone : shy, room = away + next * 1.45;
          const cx = (a * d.b[0] - b * d.b[1] + m.b[0]) * S, cy = (a * d.b[1] + b * d.b[0] + m.b[1]) * S;
          if (cx * cx + cy * cy < room * room && (shyer === shy || next >= S * 0.07 || shyer === 1)) sow(C.then(m, d), deep + 1, shyer, d.kid);
        }
      })(before ? C.then(C.falling(into, f), C.back(before)) : C.falling(into, f), first, 1, before ? before.of : into.of);
      return L;
    }

    // ---- snow: a flake grows, is whole for a while, and falls out of sight as the next begins ----
    // Each has a number, and is drawn from it. With a seed they are all that one.

    function flakeOf(w, h, fade, c) {
      const e = c - Math.floor(c), S = Math.min(w, h) * 0.45, many = self.road.many, number = self.seed === undefined ? Math.floor(c) : self.seed, at = ((number % many.length) + many.length) % many.length, walk = self.road.mixed ? self.road.walkOf(-at) : many[0];
      const g = 1 - Math.pow(1 - thin(e, 0, 0.55), 1.7), go = thin(e, 0.82, 1), L = layer(S, fade * (1 - go * go)), turn = C.polar(1, c * TAU / 6), low = -0.5 * go * go;
      C.flake(walk, number + 5, g).forEach(function (q) { stand(L, many.indexOf(walk), { a: C.mul(turn, q.m.a), b: [C.mul(turn, q.m.b)[0], C.mul(turn, q.m.b)[1] + low] }, q.flip, q.heavy, q.upTo * (walk.loop ? 1 : 0.5), true); });
      return L;
    }

    // ---- everything ----

    function show(k, w, h, fade) {
      if (fade < 0.004) return [];
      if (k.name === 'fall') return [fallOf(w, h, fade)];
      if (k.name === 'snow') return [flakeOf(w, h, fade, (k.t === undefined ? self.t : k.t) * LAP / FLAKE)];
      const P = self.roll ? Object.assign({}, k.P, { face: k.P.face + self.roll }) : k.P, r = self.road, t = k.t === undefined ? self.t : k.t, first = k.t === undefined ? self.first : k.first;
      return (P.two ? [0, 1] : [0]).map(function (side) {
        const n = P.two ? r.counts[side] : r.many.length;
        return C.laps(P, r, t, w, h, fade, { side: side, first: Math.max(first === undefined ? -Infinity : first, r.ends && n >= FEW ? 1 - n : -Infinity) });
      });
    }
    self.layers = function (w, h, now) {
      if (going) {
        if (going.since === null) going.since = now;
        const e = Math.min(1, (now - going.since) / TURNING), ease = e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2;
        if (e >= 1) { look = going.b; going = null; } else {
          if (going.whole) { going.now = C.mix(going.a.P, going.b.P, ease); return (last = show({ name: going.b.name, P: going.now }, w, h, 1)); }
          return (last = show(going.a, w, h, 1 - ease).concat(show(going.b, w, h, ease)));
        }
      }
      return (last = show(look, w, h, 1));
    };

    // What is nearest to a place on the paper (from its middle, up being up): which walk, how far along it, which of its stops,
    // and where every part of it shows.
    self.near = function (x, y, reach) {
      const hits = [], from = (p) => Math.hypot(p[0] - x, p[1] - y);
      // wide: how large the walk is drawn, so that a line can be touched anywhere and not only where it was measured.
      const see = function (walk, where, end, wide) {
        const n = Math.round(Math.max(40, Math.min(700, wide * 1.75))); let a = where(0), least = reach, hit = null;
        for (let i = 1; i <= n; i++) {
          const b = where(i / n * end), dx = b[0] - a[0], dy = b[1] - a[1], g = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))), d = from([a[0] + dx * g, a[1] + dy * g]);
          if (d < least) { least = d; hit = { walk: walk, f: (i - 1 + g) / n * end, where: where, off: d }; }
          a = b;
        }
        if (!hit) return;
        walk.stops.forEach(function (s) { const d = s.at <= end ? from(where(s.at)) : Infinity; if (d < (hit.stop ? hit.mark : reach)) { hit.mark = d; hit.stop = s; } });
        hits.push(hit);
      };
      last.forEach(function (L) {
        if (L.falling) { L.copies.forEach(function (c) { if (c.heavy * L.fade < 0.2) return; see(c.walk, (f) => { const p = c.walk.on(f), z = C.apply(c.m, c.flip ? [p[0], -p[1]] : p); return [z[0] * L.whole, z[1] * L.whole]; }, Math.min(1, c.upTo), c.s); }); return; }
        const P = L.P, many = self.road.many;
        L.laps.forEach(function (list, key) {
          const walk = many[key >> 2];
          for (let i = 0; i < list.length; i += 6) {
            const rel = list[i], face = list[i + 1], wide = Math.abs(P.big * L.unit * Math.exp(-P.shrink * Math.max(0, -rel - 1)));
            if (list[i + 4] < 0.15 || wide < 9) continue;
            see(walk, (f) => { const u = P.plain > 0.5 ? f : walk.clock(f), z = C.put(P, walk.on(f), Math.max(0, -(rel + u)), face, f, walk.round); return [z[0] * L.unit + L.mid[0], z[1] * L.unit + L.mid[1]]; }, Math.min(1, -rel), wide);
          }
        });
      });
      if (!hits.length) return null;
      // A stop's own mark under the finger comes first, on whichever lap it is. But where every lap is another walk, the line does.
      const marked = self.road.mixed ? [] : hits.filter((h) => h.stop), best = (marked.length ? marked : hits).reduce((a, h) => ((marked.length ? h.mark < a.mark : h.off < a.off) ? h : a));
      if (!best.stop) best.stop = best.walk.stops.reduce((a, s) => (Math.abs(s.at - best.f) < Math.abs(a.at - best.f) ? s : a));
      return best;
    };

    self.copy = function () { const s = Scene(); s.fold(self.name); s.lay(self.road); s.t = self.t; s.first = self.first; if (self.name === 'fall') s.fallBy(fall.way.map((d) => d.i), fall.i, fall.x, fall.way[0].of); return s; };

    // One turn that ends exactly as it began, or for many walks the whole of their growing: { seconds, at(e) }, e from 0 to 1.
    self.loop = function () {
      const s = self.copy(), t0 = s.t, one = !self.road.mixed, name = self.name;
      if (name === 'snow') { const c = s.seed = Math.floor(t0 * LAP / FLAKE); return { scene: s, seconds: 16, at: (e) => { s.t = (c + 0.62 + e) * FLAKE / LAP; } }; }
      if (name === 'fall') { const w = s.road.many.indexOf(s.walkNow()), i = nextDoor(w).i, way = s.road.mixed ? null : [i, i, i]; return { scene: s, seconds: 14, at: (e) => { if (way) { s.t = t0 + e; s.fallBy(way, 1, e * 0.99999, w); } else { s.t = t0 + e * 0.17; s.fallBy([i, 0, 0], 0, e * 0.99999, w); } } }; }
      if (!one) { const n = Math.max(FEW, long()), grow = Math.min(18, 8 + n * 0.09); return { scene: s, seconds: grow + 2.5, at: (e) => { const g = e * (grow + 2.5) / grow; s.grownTo(Math.min(1, g), n); if (g > 1) s.t += (g - 1) * grow / LAP; } }; }
      const laps = 0.5, P = C.fold(name, self.road);
      s.first = undefined;
      return { scene: s, seconds: 14, at: (e) => { s.t = t0 + laps * e; s.roll = -P.petal * laps * 4 * e; } };
    };
    // What is heard while a loop plays, in seconds from its start: the first walker's bells, as on the page; and while walks are
    // still being added, one as each comes, for what was done on it.
    self.chimes = function (loop) {
      const s = loop.scene, grows = s.road.mixed && C.PAPER_FOLDS.includes(s.name), all = [], frames = Math.round(loop.seconds * 60); let was = grows ? null : undefined, last = -1;
      for (let i = 0; i <= frames; i++) {
        loop.at(i / frames);
        const coming = grows && s.t < 0, q = s.walker(0).q, now = coming ? Math.floor(s.t) : q.small ? q.stop : null, at = i / 60;
        if (now && now !== was && was !== undefined && at - last >= (coming ? 0.28 : 0.45)) {
          const stop = coming ? s.walkNow().stops[0] : now;
          Scene.bells({ part: coming ? s.walkNow().partOf(stop.at) : q.part, stop: stop }).forEach(function (b) { all.push([at + b[0], b[1], b[2]]); }); last = at;
        }
        was = now;
      }
      return all;
    };
    return self;
  }

  // sheet: { ink, hands, pen, brush }, two canvases of one size and what draws on them. d: how many of its dots make one of the screen's.
  function paint(sheet, scene, tone, now, d) {
    const w = sheet.ink.width, h = sheet.ink.height, pen = sheet.pen, layers = scene.road ? scene.layers(w, h, now) : [];
    sheet.brush.draw({ width: Math.max(1.15 * d, Math.min(2.6 * d, Math.min(w, h) / 400)), layers: layers, larger: sheet.larger });
    pen.clearRect(0, 0, w, h);
    layers.forEach(function (L) {
      if (!L.falling) { root.WithinHands(pen, L, scene.road, L.now, d, tone); return; }
      L.copies.forEach(function (c) {
        const snow = c.upTo < 2, end = c.walk.loop ? 1 : 0.5;
        if (snow && (c.upTo >= end || c.s < L.whole * 0.2)) return;
        const p = c.walk.on(snow ? c.upTo : scene.t), z = C.apply(c.m, c.flip ? [p[0], -p[1]] : p), r = Math.min(1, c.s / (L.whole * 0.4)) * d, g = scene.t * TAU * 280, x = w / 2 + z[0] * L.whole, y = h / 2 - z[1] * L.whole;
        pen.fillStyle = 'rgba(' + tone.line + ',' + c.heavy * L.fade + ')';
        [1, -1].forEach(function (foot) { pen.beginPath(); pen.arc(x + Math.cos(g) * 3 * r * foot, y + Math.sin(g) * 2.4 * r * foot, 1.8 * r, 0, TAU); pen.fill(); });
      });
    });
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = Scene;
  else { root.WithinScene = Scene; root.WithinPaint = paint; }
})(typeof self !== 'undefined' ? self : this);
