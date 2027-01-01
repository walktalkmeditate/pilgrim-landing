/* Labyrinth: which one it is, how its path runs, how its sand lies, and the one to draw on the ground. Nothing here touches the
 * page, so a worker (js/labyrinth-worker.js) and the tests use it too. Lengths are in widths of the path; the middle is 0,0 and
 * the door is below. Written for /labyrinth after Olivier Giulieri's Labyrinth Maker, Zen Garden and Cymatics.
 */
(function (root) {
  'use strict';
  const { PI, sin, cos, min, max, floor, ceil, round, abs, exp, sqrt } = Math, long = (x, y) => sqrt(x * x + y * y);
  const FEW = 5, MANY = 11, WAYS = 2773, CORE = 1.5, STEP = 0.05, TALL = 1.08;
  // The roads of assets/within/ that have a question at every stop.
  const ROADS = ['camino-frances', 'shikoku-88', 'kumano-nakahechi', 'camino-norte', 'camino-portugues', 'camino-primitivo', 'camino-ingles', 'st-olav'];
  const PALETTES = [
    [[233, 176, 140], [222, 140, 116], [222, 172, 84], [140, 168, 124], [88, 142, 150], [84, 102, 152], [112, 84, 126]],
    [[150, 176, 196], [112, 150, 184], [82, 118, 166], [88, 92, 150], [128, 86, 140], [184, 96, 120], [218, 142, 118]],
    [[228, 180, 92], [222, 146, 66], [200, 98, 54], [166, 66, 58], [122, 58, 78], [84, 64, 102], [52, 72, 108]],
    [[206, 186, 104], [164, 176, 96], [110, 150, 88], [66, 124, 100], [52, 104, 118], [70, 74, 132], [110, 94, 148]],
    [[240, 176, 168], [226, 136, 148], [198, 104, 134], [154, 84, 136], [108, 82, 146], [74, 90, 152], [64, 120, 160]],
    [[222, 190, 120], [146, 184, 158], [88, 162, 168], [46, 126, 156], [42, 88, 138], [60, 62, 118], [122, 74, 116]],
  ];
  // Five notes to the octave, in half steps.
  const TUNINGS = [[0, 2, 3, 7, 8], [0, 1, 5, 7, 10], [0, 2, 5, 7, 9], [0, 2, 4, 7, 9], [0, 3, 5, 7, 10]], LOW = 146.83;

  const smooth = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const hash = (text) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  // All that is left to chance comes from one number, so the same number always gives the same sand.
  const dice = (seed) => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // Every labyrinth of n rings with one path, as the order its rings are walked in, 1 being the outermost. The path turns beside
  // the axis, on one side and then the other. Two turns on the same side may nest or stand apart, but never cross.
  const known = {};
  function windings(n) {
    if (known[n]) return known[n];
    const out = [], order = [], sides = [[], []], walked = Array(n + 2).fill(false);
    const clear = (side, a, b) => { const lo = min(a, b), hi = max(a, b); return !side.some(([x, y]) => (x < lo && lo < y && y < hi) || (lo < x && x < hi && hi < y)); };
    (function go(at, turn) {
      const side = sides[turn % 2];
      if (order.length === n) { if (clear(side, at, n + 1)) out.push(order.slice()); return; }
      for (let r = 1; r <= n; r++) {
        if (walked[r] || !clear(side, at, r)) continue;
        walked[r] = true; order.push(r); side.push([min(at, r), max(at, r)]);
        go(r, turn + 1);
        side.pop(); order.pop(); walked[r] = false;
      }
    })(0, 0);
    return (known[n] = out);
  }

  // A point every STEP along the middle of the path, and where along it each ring begins.
  function wind(seq, flip) {
    const n = seq.length, R = CORE + n, stops = [0, ...seq, n + 1], sides = [[], []], radius = (ring) => CORE + n - ring + 0.5;
    for (let i = 0; i <= n; i++) sides[i % 2].push([min(stops[i], stops[i + 1]), max(stops[i], stops[i + 1])]);
    // How far from the axis a turn is made: past every turn that goes around it.
    const off = (i) => { const a = min(stops[i], stops[i + 1]), b = max(stops[i], stops[i + 1]); return 0.5 + sides[i % 2].filter(([x, y]) => x < a && b < y).length; };
    const pts = [[-0.5, -(R + 1)]], marks = [];
    for (let i = 1; i <= n; i++) {
      const r = radius(stops[i]), e = i % 2 ? -1 : 1, a = Math.asin(off(i - 1) / r), b = 2 * PI - Math.asin(off(i) / r), m = ceil(r * (b - a) / 0.04);
      marks.push([pts.length, stops[i]]);
      for (let j = 0; j <= m; j++) { const t = a + (b - a) * j / m; pts.push([e * r * sin(t), -r * cos(t)]); }
    }
    pts.push([pts[pts.length - 1][0] < 0 ? -0.5 : 0.5, -CORE * 0.8], [0, -0.2], [0, 0]);
    const line = [pts[0]], turns = []; let left = STEP, k = 0;
    for (let i = 1; i < pts.length; i++) {
      while (k < marks.length && marks[k][0] <= i) { turns.push([line.length, marks[k][1]]); k++; }
      let [x, y] = pts[i - 1]; const [X, Y] = pts[i]; let d = long(X - x, Y - y);
      while (d >= left) { x += (X - x) * left / d; y += (Y - y) * left / d; d -= left; line.push([x, y]); left = STEP; }
      left -= d;
    }
    // Two passes of a short average round every corner.
    let path = line;
    for (let pass = 0; pass < 2; pass++) {
      const was = path;
      path = was.map((v, i) => { const w = min(6, i, was.length - 1 - i); let x = 0, y = 0; for (let j = -w; j <= w; j++) { x += was[i + j][0]; y += was[i + j][1]; } return [x / (2 * w + 1), y / (2 * w + 1)]; });
    }
    if (flip) for (const p of path) p[0] = -p[0];
    return { path, turns, R, n };
  }

  // Where on the path a finger is that was last at point `i`, looking only a little way along so that it cannot step over a wall. Off
  // the path, it is still where it was. Close to where the walk is going (`way` 1 in, -1 home) it is there, and stays there.
  function reach(path, i, [x, y], way) {
    const end = path.length - 1, goal = way > 0 ? end : 0, far = 2.5 / STEP; let best = i, near = 1.3;
    for (let j = max(0, i - far); j <= min(end, i + far); j++) { const d = long(path[j][0] - x, path[j][1] - y); if (d < near) { near = d; best = j; } }
    return i === goal || abs(goal - best) < 0.9 / STEP ? goal : best;
  }

  // What is in view on a screen of this shape (its width over its height): the labyrinth and its door in the middle, and however much
  // bare sand there is room for around them.
  function frame(g, aspect) {
    const tall = g.base * TALL; g.W = max(g.base, tall * aspect); g.H = g.W / aspect;
    g.left = -g.W / 2; g.top = g.R + 1.35 + (g.H - tall) / 2; return g;
  }

  // One garden: the labyrinth, its stones, its colors, its tune, and the road that is wound into it.
  function garden(n, seed, index) {
    const roll = dice(seed), all = windings(n), pick = (list) => list[floor(roll() * list.length)], first = floor(roll() * all.length), seq = all[index === undefined ? first : index];
    const g = Object.assign(wind(seq, roll() < 0.5), { seq, seed, index, of: all.length, old: seq.join() === '3,2,1,4,7,6,5' });
    g.road = pick(ROADS); g.colors = pick(PALETTES); g.tuning = pick(TUNINGS); g.fold = 4 + floor(roll() * 6);
    g.L = (g.path.length - 1) * STEP; g.base = 2 * g.R + 2.7; frame(g, 1 / TALL);
    const side = roll() < 0.5 ? 1 : -1, big = (0.075 + roll() * 0.035) * g.R, a = 0.74 + roll() * 0.12, x = side * (g.R + 0.25) * sin(a) * 1.16, y = -(g.R + 0.25) * cos(a) * 1.2;
    g.stones = [{ x, y, r: big }];
    for (let j = 0, more = 1 + floor(roll() * 2); j < more; j++) { const t = (side > 0 ? 0 : PI) + side * (-0.9 + j * 1.5 + roll() * 0.4), d = big * (1.75 + roll() * 0.4); g.stones.push({ x: x + d * cos(t), y: y + d * sin(t) * 0.8, r: big * (0.32 + roll() * 0.25) }); }
    if (roll() < 0.6) g.stones.push({ x: -side * (g.R + 0.3) * sin(0.8) * 1.16, y: (g.R + 0.3) * cos(0.8) * 1.12, r: g.R * (0.035 + roll() * 0.03) });
    for (const s of g.stones) s.shape = Array.from({ length: 9 }, () => 0.84 + roll() * 0.3);
    return g;
  }

  // A garden's name, short enough for a link, and the garden a name belongs to as [rings, number], or null.
  const name = (g) => g.n + '-' + g.seed.toString(36);
  function named(text) {
    const m = /^(\d{1,2})-([0-9a-z]{1,7})$/.exec(text), n = m ? +m[1] : 0, seed = m ? parseInt(m[2], 36) : -1;
    return n >= FEW && n <= MANY && seed >= 0 && seed <= 0xFFFFFFFF ? [n, seed] : null;
  }
  // How much of the moon is lit, 0 to 1, counted as js/moon.js and js/moon-lux.js do.
  function moon(date) { const month = 29.53059, days = (date - Date.UTC(2000, 0, 6, 18, 14)) / 86400000; return (1 - cos(2 * PI * days / month)) / 2; }

  // Today's, by the visitor's own calendar: how many rings, and the number everything else comes from.
  function daily(date) { const seed = hash(date.getFullYear() + '-' + (date.getMonth() + 1) + '-' + date.getDate()); return [7 + floor(dice(seed ^ 9)() * 4), seed]; }
  // How many rings a breath of so many seconds has made so far.
  const rings = (t) => t < 0.9 ? FEW * smooth(0, 0.9, t) : min(MANY + 0.99, FEW + (t - 0.9) / 0.5);

  // The bell of a ring, in Hz. The outermost is the lowest, and fewer rings sit in the middle of the scale.
  function note(g, ring) { const i = ring - 1 + floor((MANY - g.n) / 2); return LOW * 2 ** (g.tuning[i % 5] / 12 + floor(i / 5)); }

  // The middle: the still lines of a drumhead. Each figure is three ways a round skin can ring at once, all in one symmetry, as
  // [lines across, how fine, how loud, turned] for the graphics card. They are Bessel functions, from a table.
  const ORDERS = 25, REACH = 52, FINE = 1024;
  function bessel() {
    const t = new Float32Array(ORDERS * FINE), m = 90;
    for (let n = 0; n < ORDERS; n++) for (let i = 0; i < FINE; i++) { const x = i / (FINE - 1) * REACH; let s = 0; for (let j = 0; j < m; j++) { const a = PI * (j + 0.5) / m; s += cos(n * a - x * sin(a)); } t[n * FINE + i] = s / m; }
    return t;
  }
  function chord(g, i) {
    const roll = dice(g.seed + 901 * (i + 1)), fold = i % 3 === 1 ? 4 + floor(roll() * 8) : g.fold, fine = min(ORDERS - 1, 2 * fold), turned = roll() < 0.5 ? PI : 0;
    return [0, 11 + roll() * 9, 0.55 + roll() * 0.6, 0, fold, fold + 10 + roll() * 13, 1, 0, fine, fine + 6 + roll() * 15, 0.6 + roll() * 0.8, turned];
  }

  // The sand of a garden, w by h dots, raked and bare. Each dot of `lab` holds its slope and, in two bytes, how far along the path
  // it lies; each dot of `bare` holds its slope, how much of a wall it is, and how much of it is the labyrinth's: it runs out softly into the bare sand around it.
  function sand(g, w, h) {
    frame(g, w / h);
    const N = w * h, q = w / g.W, P = g.path, near = new Float32Array(N).fill(9), other = new Float32Array(N).fill(9), when = new Uint16Array(N);
    const stamp = (by, act) => {
      for (let i = 0; i < P.length; i += by) {
        // Across one wall, and from the outermost ring as far as its ripples go.
        const reach = (long(P[i][0], P[i][1]) > g.R - 0.9 ? 1.5 : 1.05) * q, X = (P[i][0] - g.left) * q, Y = (g.top - P[i][1]) * q, last = min(h - 1, floor(Y + reach));
        for (let y = max(0, ceil(Y - reach)); y <= last; y++) { const dy = y - Y, e = sqrt(reach * reach - dy * dy), end = min(w - 1, floor(X + e)); for (let x = max(0, ceil(X - e)), j = y * w + x; x <= end; x++, j++) act(j, long(x - X, dy) / q, i); }
      }
    };
    stamp(2, (j, d, i) => { if (d < near[j]) { near[j] = d; when[j] = i; } });
    stamp(3, (j, d, i) => { if (d < other[j] && abs(i - when[j]) > 1.7 / STEP) other[j] = d; });
    const raked = new Float32Array(N), bare = new Float32Array(N), wall = new Float32Array(N), on = new Float32Array(N), row = g.R * 0.047;
    for (let y = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, j++) {
      const X = g.left + x / q, Y = g.top - y / q, r = long(X, Y), d = near[j], out = r - g.R;
      let b = cos(2 * PI * (Y / row + 0.06 * sin(X * 0.252 / row))) * 0.5;
      for (const s of g.stones) { const e = (long(X - s.x, (Y - s.y) * 1.08) - s.r) / row; if (e < 3.2) b += (cos(2 * PI * e) * 0.55 - b) * smooth(3.2, 2.9, e); }
      bare[j] = b * row * 0.2;
      if (d > 8 || out > 0.98) { raked[j] = bare[j]; continue; }
      // A wall stands half a path from the middle of this one, or halfway to the next if that is nearer.
      const edge = min(abs(d - 0.5), (other[j] - d) / 2), keep = 1 - smooth(0, 0.5, out - 0.14), core = r < CORE * 0.92; on[j] = 1;
      let v = core ? cos(2 * PI * r / 0.3) * 0.045 : d < 0.5 ? cos(2 * PI * d / 0.2) * 0.03 : 0.03;
      if (out > 0.06) {
        const far = smooth(0.55, 0.95, out), lane = smooth(0.5, 0.42, d), door = smooth(0.9, 0.15, when[j] * STEP);
        v = (cos(2 * PI * out / 0.3) * 0.04 * (1 - lane) + v * lane) * (1 - far) + bare[j] * far; v += (bare[j] - v) * door; on[j] = (1 - far) * (1 - door);
      }
      raked[j] = v + exp(-((edge / 0.085) ** 2)) * 0.13 * keep;
      wall[j] = exp(-((edge / 0.066) ** 2)) * keep * (core ? smooth(CORE * 0.7, CORE * 0.92, r) : 1);
    }
    const A = new Uint8Array(N * 4), B = new Uint8Array(N * 4), slope = q * 0.42, byte = (v) => max(0, min(255, (v * slope * 0.5 + 0.5) * 255));
    for (let y = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, j++) {
      const l = x ? j - 1 : j, r = x < w - 1 ? j + 1 : j, u = y ? j - w : j, d = y < h - 1 ? j + w : j, k = j * 4, s = floor(when[j] / (P.length - 1) * 65535);
      A[k] = byte(raked[l] - raked[r]); A[k + 1] = byte(raked[d] - raked[u]); A[k + 2] = s >> 8; A[k + 3] = s & 255;
      B[k] = byte(bare[l] - bare[r]); B[k + 1] = byte(bare[d] - bare[u]); B[k + 2] = min(255, wall[j] * 255); B[k + 3] = on[j] * 255;
    }
    return { lab: A, bare: B, w, h };
  }

  // The classical labyrinth, as it is drawn by hand: a cross, four corners and four dots, and then eight lines that join their
  // sixteen ends from the top outward. Here the lines stand 2 apart, the middle of the cross is 0,0, and the rings turn around 1,4.
  const arc = (cx, cy, r, from, to) => { const n = max(4, ceil(abs(to - from) * PI / 180 * r / 0.12)), out = []; for (let i = 0; i <= n; i++) { const t = (from + (to - from) * i / n) * PI / 180; out.push([cx + r * cos(t), cy + r * sin(t)]); } return out; };
  const even = (pts, step) => { const out = [pts[0]]; let left = step; for (let i = 1; i < pts.length; i++) { let [x, y] = pts[i - 1]; const [X, Y] = pts[i]; let d = long(X - x, Y - y); while (d >= left) { x += (X - x) * left / d; y += (Y - y) * left / d; d -= left; out.push([x, y]); left = step; } left -= d; } out.push(pts[pts.length - 1]); return out; };
  const over = (r) => arc(1, 4, r, 180, 0), back = (r) => arc(1, 4, r, 0, 180), up = (r) => arc(-4, 4, r, 270, 180), down = (r) => arc(4, 4, r, 0, -90), CORNERS = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  const ARMS = [[[0, 4], [0, -4]], [[-4, 0], [4, 0]]], ELBOWS = CORNERS.map(([a, b]) => [[2 * a, 4 * b], [2 * a, 2 * b], [4 * a, 2 * b]]);
  const LINES = [
    ARMS, ELBOWS, CORNERS.map(([a, b]) => arc(4 * a, 4 * b, 0.12, 0, 360)),
    [over(1)], [over(3)], [[...over(5), ...down(2)]], [[...up(2), ...over(7), ...down(4)]], [[...up(4), ...over(9), ...down(6)]], [[...up(6), ...over(11), ...down(8)]],
    [[...up(8), ...over(13), ...down(10), ...arc(4, -4, 2, -90, -180)]],
    [[...arc(-4, -4, 2, 0, -90), ...up(10), ...over(15), ...down(12), ...arc(4, -4, 4, -90, -180)]],
  ];
  const INWARD = [
    [-1, -9.4], [-1, -2], ...arc(-2, -2, 1, 0, 90), [-4, -1], ...up(5), ...over(10), ...down(7),
    ...arc(4, -4, 1, 90, 270), ...arc(4, 4, 9, -90, 0), ...back(12), ...arc(-4, 4, 7, 180, 270),
    ...arc(-4, -4, 1, 90, -90), ...up(9), ...over(14), ...down(11),
    ...arc(4, -4, 3, -90, -180), ...arc(2, -2, 1, 180, 90), ...arc(4, 4, 5, -90, 0), ...back(8), ...arc(-4, 4, 3, 180, 270),
    ...arc(-2, 2, 1, -90, 0), ...over(2), ...arc(4, 4, 1, 180, 360), ...back(4), ...arc(-4, 4, 1, 0, -180), ...over(6), ...down(3),
    ...arc(2, 2, 1, -90, -180), [1, 3.7],
  ];
  const path = even(INWARD, 0.1), length = (path.length - 1) * 0.1 / 2;
  const GROUND = {
    lines: LINES.map((g) => g.map((l) => even(l, 0.15))), path, length,
    seedEnds: [...ARMS, ...ELBOWS].flatMap((l) => [l[0], l[l.length - 1]]).concat(CORNERS.map(([a, b]) => [4 * a, 4 * b])),
    // With a path this many meters wide: how much room, how far to the middle, and how long there and back at a slow walk.
    size: (w) => ({ across: ceil(w * 15), meters: round(length * w), minutes: max(1, round(2 * length * w / 0.6 / 60)) }),
  };

  const api = { FEW, MANY, WAYS, CORE, STEP, TALL, ROADS, TUNINGS, LOW, ORDERS, REACH, FINE, GROUND, smooth, hash, dice, windings, wind, reach, frame, garden, name, named, moon, daily, rings, note, bessel, chord, sand };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LabyrinthCore = api;
})(typeof self !== 'undefined' ? self : this);
