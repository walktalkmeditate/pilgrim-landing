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
    [[196, 184, 170], [164, 152, 140], [134, 125, 118], [106, 99, 96], [84, 79, 80], [66, 63, 68], [52, 50, 58]],
    [[236, 200, 110], [216, 162, 70], [150, 142, 110], [80, 122, 152], [48, 92, 160], [36, 62, 138], [60, 46, 112]],
    [[238, 178, 160], [228, 134, 124], [204, 94, 108], [150, 80, 120], [88, 90, 132], [58, 120, 140], [88, 166, 158]],
    [[206, 178, 224], [180, 146, 212], [146, 114, 196], [110, 84, 168], [82, 70, 142], [70, 96, 162], [98, 148, 188]],
    [[246, 200, 132], [242, 156, 86], [224, 104, 60], [180, 60, 60], [122, 46, 72], [80, 44, 86], [50, 48, 84]],
    [[190, 206, 190], [150, 184, 168], [108, 156, 146], [74, 124, 126], [94, 104, 92], [146, 120, 78], [196, 150, 84]],
  ];
  // How many colors of sand there are. labyrinth-gl.js mixes them.
  const SANDS = 5;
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

  // How far the sand still shows at a place in the picture, given as parts of its width and height from the top left: it runs out
  // within EDGE of the sides, the top and the foot.
  const EDGE = [0.1, 0.07, 0.09], edge = (x, y) => smooth(0, EDGE[0], x) * smooth(0, EDGE[0], 1 - x) * smooth(0, EDGE[1], y) * smooth(0, EDGE[2], 1 - y);

  // What is in view on a screen of this shape (its width over its height): the labyrinth and its door in the middle, and however much
  // bare sand there is room for around them.
  function frame(g, aspect) {
    const tall = g.base * TALL; g.W = max(g.base, tall * aspect); g.H = g.W / aspect;
    g.left = -g.W / 2; g.top = g.R + 1.35 + (g.H - tall) / 2; return g;
  }

  // Value noise from a table, the same every time.
  const GRAIN = (() => { const roll = dice(4099); return Float32Array.from({ length: 65536 }, roll); })();
  function noise(x, y) {
    const i = floor(x), j = floor(y), f = x - i, e = y - j, u = f * f * (3 - 2 * f), v = e * e * (3 - 2 * e), a = (j & 255) << 8, b = (j + 1 & 255) << 8, l = i & 255, r = i + 1 & 255;
    return (GRAIN[a + l] * (1 - u) + GRAIN[a + r] * u) * (1 - v) + (GRAIN[b + l] * (1 - u) + GRAIN[b + r] * u) * v;
  }

  // A rock is what is left under a tilted top and six to nine cut faces. It stands within r of its middle.
  function quarry(x, y, r, roll) {
    const n = 6 + floor(roll() * 4), at = roll() * 2 * PI, faces = Array.from({ length: n }, (_, i) => { const a = at + (i + (roll() - 0.5) * 0.7) / n * 2 * PI; return [cos(a), sin(a), 1.1 + roll() * 2.3, 0.62 + roll() * 0.3]; }), lean = roll() * 2 * PI, tilt = roll() * 0.34, long = roll() * PI;
    return { x, y, r, high: r * (0.5 + roll() * 0.45), faces, top: [cos(lean) * tilt, sin(lean) * tilt], axis: [cos(long), sin(long)], thin: 1 + roll() * 0.45, grain: roll() * 90 };
  }
  // How high it is at a place, from its middle; 0 beside it.
  function rock(s, dx, dy) {
    const d = long(dx, dy); if (d >= s.r) return 0;
    const u = (dx * s.axis[0] + dy * s.axis[1]), v = (dy * s.axis[0] - dx * s.axis[1]) * s.thin, soft = s.r * 0.09; let h = s.high + s.top[0] * u + s.top[1] * v;
    for (const [x, y, steep, off] of s.faces) { const f = (off * s.r - x * u - y * v) * steep, k = max(0, soft - abs(h - f)); h = min(h, f) - k * k / (4 * soft); }
    if (h <= 0) return 0;
    const q = 5 / s.r; h += s.r * 0.11 * (noise(dx * q + s.grain, dy * q) - 0.5) + s.r * 0.05 * (noise(dx * q * 3.1, dy * q * 3.1 + s.grain) - 0.5);
    return max(0, h * smooth(1, 0.9, d / s.r));
  }
  // Stones stand in groups, one tall and its companions, each group in a bed of moss. Two are beside the labyrinth, and four more stand
  // out where only a wide or a tall screen looks.
  function plant(g, roll) {
    g.groups = []; const R = g.R, side = roll() < 0.5 ? 1 : -1, a = 0.74 + roll() * 0.12;
    const group = (x, y, r, more, away, apart) => {
      const stones = [quarry(x, y, r, roll)];
      for (let j = 0; j < more; j++) { const t = away + (more > 1 ? j - (more - 1) / 2 : roll() < 0.5 ? 0.5 : -0.5) * apart + (roll() - 0.5) * 0.4, small = r * (0.42 + roll() * 0.25), d = r + small * (0.75 + roll() * 0.3); stones.push(quarry(x + d * cos(t), y + d * sin(t), small, roll)); }
      // Those beside the labyrinth are drawn in far enough to be whole in the picture.
      if (!g.groups[1]) { const v = frame(g, 1 / TALL), room = (s, lo, hi) => [lo + s.r + 0.08, hi - s.r - 0.08]; for (const s of stones) { const [a, b] = room(s, v.left, v.left + v.W), [c, e] = room(s, v.top - v.H, v.top); s.x = min(b, max(a, s.x)); s.y = min(e, max(c, s.y)); } }
      const moss = r * (0.22 + roll() * 0.14), mx = stones.reduce((m, s) => m + s.x, 0) / stones.length, my = stones.reduce((m, s) => m + s.y, 0) / stones.length;
      g.groups.push({ x: mx, y: my, moss, r: max(...stones.map((s) => long(s.x - mx, s.y - my) + s.r)) + moss, stones });
    };
    const r = (0.145 + roll() * 0.03) * R, out = R + 0.35 + r * 1.18; group(side * out * sin(a) * 1.03, -out * cos(a) * 1.05, r, 1 + floor(roll() * 2), side > 0 ? -PI / 4 : -3 * PI / 4, 3.7);
    const r2 = (0.08 + roll() * 0.04) * R, out2 = R + 0.35 + r2 * 1.25; group(-side * out2 * sin(0.8) * 1.05, out2 * cos(0.8) * 1.05, r2, floor(roll() * 2), side > 0 ? 3 * PI / 4 : PI / 4, 3.7);
    for (const [x, y] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) { const far = (1.58 + roll() * 0.3) * R, by = (roll() - 0.5) * 1.1 * R, aside = (roll() < 0.5 ? -1 : 1) * (0.72 + roll() * 0.2) * R; group(x ? x * far : aside, y ? y * far : by, (0.12 + roll() * 0.07) * R, 1 + floor(roll() * 3), roll() * 2 * PI, 1.7);
      // Far enough out not to peek into the ordinary picture.
      const q = g.groups[g.groups.length - 1], v = frame(g, 1 / TALL), dx = x * max(0, v.W / 2 + 0.2 - (abs(q.x) - q.r)), dy = y > 0 ? max(0, v.top + 0.2 - (q.y - q.r)) : y < 0 ? -max(0, q.y + q.r - (v.top - v.H) + 0.2) : 0;
      for (const s of [q, ...q.stones]) { s.x += dx; s.y += dy; }
    }
    g.stones = g.groups.flatMap((q) => q.stones);
  }
  // The lines of the rake, as water flows past islands given as [x, y, radius]: each line keeps one value, and no line enters an island.
  function flow(islands, x, y) { return current(islands, x, y)[0]; }
  // The same, with how closely the lines are pressed together there: 1 in open water, more beside an island and less before it.
  const here = [0, 0];
  function current(islands, x, y) {
    let v = y, gx = 0, gy = 1;
    for (const [a, b, r] of islands) { const dx = x - a, dy = y - b, d = dx * dx + dy * dy, q = r * r; if (d <= q) { v -= dy; gy = 0.5; continue; } v -= q * dy / d; gx += 2 * q * dx * dy / (d * d); gy -= q * (dx * dx - dy * dy) / (d * d); }
    here[0] = v; here[1] = long(gx, gy); return here;
  }

  const season = (date) => ['winter', 'spring', 'summer', 'autumn'][floor((date.getMonth() + 1) % 12 / 3)];
  // What has fallen from the trees: most of it near the stones, and none on the path.
  const FALLEN = { winter: 7, spring: 54, summer: 16, autumn: 22 };
  function litter(g, when) {
    const roll = dice(g.seed ^ 5150), out = [];
    while (out.length < FALLEN[when]) {
      const near = roll() < 0.62, q = g.groups[floor(roll() * g.groups.length)], t = roll() * 2 * PI, d = near ? q.r * (0.55 + roll() * 0.9) : g.R * (1.08 + roll() * 1.1), x = (near ? q.x : 0) + d * cos(t), y = (near ? q.y : 0) + d * sin(t);
      if (long(x, y) < g.R + 0.45) continue; out.push({ x, y, turn: roll() * 2 * PI, size: 0.8 + roll() * 0.45, tone: floor(roll() * 3) });
    }
    return out;
  }

  // One garden: the labyrinth, its stones, its colors, its tune, and the road that is wound into it.
  function garden(n, seed, index) {
    const roll = dice(seed), all = windings(n), pick = (list) => list[floor(roll() * list.length)], first = floor(roll() * all.length), seq = all[index === undefined ? first : index];
    const g = Object.assign(wind(seq, roll() < 0.5), { seq, seed, index, of: all.length, old: seq.join() === '3,2,1,4,7,6,5' });
    g.road = g.born = pick(ROADS); g.colors = pick(PALETTES); g.tuning = pick(TUNINGS); g.fold = 4 + floor(roll() * 6);
    g.L = (g.path.length - 1) * STEP; g.base = 2 * g.R + 2.7; frame(g, 1 / TALL);
    plant(g, roll); g.tint = floor(roll() * SANDS); g.runs = roll() * PI;
    return g;
  }

  // A garden's name, short enough for a link, and the garden a name belongs to as [rings, number, road], or null.
  // The road is only in it when it is not the one that came with the garden.
  const name = (g) => g.n + '-' + g.seed.toString(36) + (g.road === g.born ? '' : '-' + ROADS.indexOf(g.road));
  function named(text) {
    const m = /^(\d{1,2})-([0-9a-z]{1,7})(?:-(\d))?$/.exec(text), n = m ? +m[1] : 0, seed = m ? parseInt(m[2], 36) : -1, road = m && m[3] ? ROADS[+m[3]] : undefined;
    return n >= FEW && n <= MANY && seed >= 0 && seed <= 0xFFFFFFFF && !(m[3] && !road) ? [n, seed, road] : null;
  }
  // How much of the moon is lit, 0 to 1, counted as js/moon.js and js/moon-lux.js do.
  function moon(date) { const month = 29.53059, days = (date - Date.UTC(2000, 0, 6, 18, 14)) / 86400000; return (1 - cos(2 * PI * days / month)) / 2; }

  // Today's, by the visitor's own calendar: how many rings, and the number everything else comes from.
  function daily(date) { const seed = hash(date.getFullYear() + '-' + (date.getMonth() + 1) + '-' + date.getDate()); return [7 + floor(dice(seed ^ 9)() * 4), seed]; }
  // Another one altogether: how many rings, and its number.
  const anew = (roll) => [FEW + floor(roll() * (MANY - FEW + 1)), floor(roll() * 4294967296)];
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

  // The sand of a garden, w by h dots, in three pictures. `slopes`: which way each dot faces, with the labyrinth raked and with the sand
  // bare. `facts`: in two bytes how far along the path it lies, then how much of a wall it is, and how much of it is the labyrinth's
  // and not the open sand's. `rocks`: which way the stone there faces, how high it is out of g.peak, and how much moss.
  function sand(g, w, h) {
    frame(g, w / h);
    const N = w * h, q = w / g.W, P = g.path, last = P.length - 1, near = new Float32Array(N).fill(9), other = new Float32Array(N).fill(9), when = new Uint16Array(N);
    const stamp = (by, act) => {
      for (let i = 0; i < P.length; i += by) {
        // Across one wall, and from the outermost ring as far as its ripples go.
        const reach = (long(P[i][0], P[i][1]) > g.R - 0.9 ? 1.5 : 1.05) * q, X = (P[i][0] - g.left) * q, Y = (g.top - P[i][1]) * q, foot = min(h - 1, floor(Y + reach));
        for (let y = max(0, ceil(Y - reach)); y <= foot; y++) { const dy = y - Y, e = sqrt(reach * reach - dy * dy), end = min(w - 1, floor(X + e)); for (let x = max(0, ceil(X - e)), j = y * w + x; x <= end; x++, j++) act(j, long(x - X, dy) / q, i); }
      }
    };
    stamp(2, (j, d, i) => { if (d < near[j]) { near[j] = d; when[j] = i; } });
    stamp(3, (j, d, i) => { if (d < other[j] && abs(i - when[j]) > 1.7 / STEP) other[j] = d; });
    // The open sand is raked as the outermost ring passes it: for each direction, where on that ring.
    const AROUND = 720, by = new Int32Array(AROUND).fill(-1), turnOf = (x, y) => floor((Math.atan2(y, x) / (2 * PI) + 1) * AROUND) % AROUND;
    P.forEach(([x, y], i) => { const r = long(x, y); if (r > g.R - 0.9 && r < g.R) by[turnOf(x, y)] = i; });
    for (let k = 0; k < AROUND; k++) for (let d = 1; by[k] < 0 && d < AROUND; d++) { const a = by[(k + d) % AROUND], b = by[(k - d + AROUND) % AROUND]; if (d < 60 && a >= 0) by[k] = a; else if (b >= 0) by[k] = b; }

    const row = g.R * 0.047, cs = cos(g.runs), sn = sin(g.runs), alone = g.groups.map((e) => [e.x * cs + e.y * sn, e.y * cs - e.x * sn, e.r + row * 2.2]), all = alone.concat([[0, 0, g.R + 0.25]]), peak = g.peak = max(...g.stones.map((s) => s.high)) * 1.25;
    const line = (v) => (0.5 + 0.5 * cos(2 * PI * v / row)) ** 1.5 * 2 - 1;
    const raked = new Float32Array(N), bare = new Float32Array(N), high = new Float32Array(N), wall = new Uint8Array(N), ours = new Uint8Array(N), moss = new Uint8Array(N);
    for (let y = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, j++) {
      const X = g.left + x / q, Y = g.top - y / q, r = long(X, Y), d = near[j], out = r - g.R, hand = row * 0.5 * (noise(X / row / 9, Y / row / 9) - 0.5), crumb = row * 0.05 * (noise(X / row * 4.5, Y / row * 4.5) - 0.5);
      // Lines that spread apart are cut deeper, so that they still show.
      const deep = (c) => line(c[0] + hand) / max(0.42, min(1.9, c[1])); const U = X * cs + Y * sn, V = Y * cs - X * sn; let still = deep(current(alone, U, V)), open = deep(current(all, U, V)), ring = 9, bed = 0, round = 0;
      for (const e of g.groups) {
        const off = long(X - e.x, Y - e.y) - e.r - row * 2.2; if (off > row * 2) continue; round = max(round, smooth(row * 0.5, -row * 0.5, off));
        let edge = 9; for (const s of e.stones) { const a = X - s.x, b = Y - s.y; edge = min(edge, long(a, b) - s.r * 0.86); high[j] = max(high[j], rock(s, a, b)); }
        const grown = e.moss * (0.45 + 1.1 * noise(X / e.moss * 1.3 + 7, Y / e.moss * 1.3)); bed = max(bed, smooth(grown, grown * 0.7, edge)); ring = min(ring, (edge - e.moss) / row);
      }
      // Rings follow the outline of the stones, out to where the water begins.
      if (round || ring < 2.6) { const k = max(round, smooth(2.6, 1.9, ring)), v = (0.5 + 0.5 * cos(2 * PI * ring)) ** 1.5 * 2 - 1; still += (v - still) * k; open += (v - open) * k; }
      const fuzz = bed ? 0.07 * bed * (0.6 + noise(X / row * 6, Y / row * 6)) : 0; moss[j] = bed * 255;
      bare[j] = still * row * 0.115 * (1 - bed) + crumb + fuzz; open = open * row * 0.115 * (1 - bed) + crumb + fuzz;
      if (d > 8 || out > 0.98) { raked[j] = open; if (out > 0) when[j] = by[turnOf(X, Y)]; continue; }
      // A wall stands half a path from the middle of this one, or halfway to the next if that is nearer.
      const edge = min(abs(d - 0.5), (other[j] - d) / 2), keep = 1 - smooth(0, 0.5, out - 0.14), core = r < CORE * 0.92; let mine = 1;
      let v = core ? cos(2 * PI * r / 0.3) * 0.045 : d < 0.5 ? cos(2 * PI * d / 0.2) * 0.03 : 0.03;
      if (out > 0.06) {
        const far = smooth(0.55, 0.95, out), lane = smooth(0.5, 0.42, d), door = smooth(0.9, 0.15, when[j] * STEP);
        v = (cos(2 * PI * out / 0.3) * 0.04 * (1 - lane) + v * lane) * (1 - far) + open * far; v += (open - v) * door; mine = (1 - far) * (1 - door);
      }
      raked[j] = v + crumb + exp(-((edge / 0.085) ** 2)) * 0.13 * keep; ours[j] = mine * 255;
      wall[j] = min(255, exp(-((edge / 0.066) ** 2)) * keep * (core ? smooth(CORE * 0.7, CORE * 0.92, r) : 1) * 255);
    }
    const slopes = new Uint8Array(N * 4), facts = new Uint8Array(N * 4), rocks = new Uint8Array(N * 4), steep = q * 0.42, byte = (v) => max(0, min(255, (v * 0.5 + 0.5) * 255));
    for (let y = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, j++) {
      const l = x ? j - 1 : j, r = x < w - 1 ? j + 1 : j, u = y ? j - w : j, d = y < h - 1 ? j + w : j, k = j * 4, s = floor(when[j] / last * 65535);
      slopes[k] = byte((raked[l] - raked[r]) * steep); slopes[k + 1] = byte((raked[d] - raked[u]) * steep); slopes[k + 2] = byte((bare[l] - bare[r]) * steep); slopes[k + 3] = byte((bare[d] - bare[u]) * steep);
      facts[k] = s >> 8; facts[k + 1] = s & 255; facts[k + 2] = wall[j]; facts[k + 3] = ours[j];
      const a = (high[l] - high[r]) * q / 2, b = (high[d] - high[u]) * q / 2, m = 1 / sqrt(1 + a * a + b * b); rocks[k] = byte(a * m); rocks[k + 1] = byte(b * m); rocks[k + 2] = min(255, high[j] / peak * 255); rocks[k + 3] = moss[j];
    }
    return { slopes, facts, rocks, peak, w, h };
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

  const api = { FEW, MANY, WAYS, CORE, STEP, TALL, EDGE, SANDS, ROADS, TUNINGS, LOW, ORDERS, REACH, FINE, GROUND, smooth, hash, dice, windings, wind, reach, edge, frame, rock, flow, season, litter, garden, name, named, moon, daily, anew, rings, note, bessel, chord, sand };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LabyrinthCore = api;
})(typeof self !== 'undefined' ? self : this);
