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

  // The outlines, as how far out the rim lies in each direction, the door being below. All of them are drawn with a compass and a
  // straightedge, except the lotus.
  const AROUND = 720, sides = (n, at) => (a) => { const w = PI / n, d = ((a - at) % (2 * w) + 2 * w) % (2 * w); return 1 / cos(d - w); }, from = (n, at, f) => (a) => { let m = 0; for (let i = 0; i < n; i++) m = max(m, f(a - at - i * 2 * PI / n)); return m; };
  const flat = (n) => -PI / 2 - PI / n, RIMS = {
    round: () => 1, octagon: sides(8, flat(8)), hexagon: sides(6, flat(6)), pentagon: sides(5, flat(5)), diamond: sides(4, -PI / 2),
    // Two squares, one turned an eighth of the way around.
    star: (a) => max(sides(4, -PI / 2)(a), sides(4, flat(4))(a)),
    lotus: (a) => { const d = ((a + PI / 2) / (2 * PI) * 12 % 1 + 1) % 1; return 1 + 0.17 * (1 - abs(d * 2 - 1)) ** 0.72; },
    quatrefoil: from(4, PI / 4, (d) => { const c = 0.5 * cos(d), q = 0.62 * 0.62 - 0.25 * sin(d) ** 2; return q < 0 ? 0 : c + sqrt(q); }),
    // Six circles through the middle of a seventh.
    seed: from(6, PI / 6, (d) => 2 * cos(d)),
    // Where two circles cross, each through the other's middle.
    vesica: (a) => sqrt(1 - 0.25 * sin(a) ** 2) - 0.5 * abs(cos(a)),
  };
  const SHAPED = { octagon: 'an octagon', hexagon: 'a hexagon', pentagon: 'a pentagon', diamond: 'a square', star: 'an eight-pointed star', lotus: 'a lotus', quatrefoil: 'a quatrefoil', seed: 'the Seed of Life', vesica: 'a vesica' };
  const SHAPES = Object.keys(RIMS), GENTLE = ['round', 'octagon', 'hexagon', 'lotus', 'seed'];
  // The rim all the way around, its corners a little rounded as a rake would leave them, holding as much sand as a circle of 1.
  function rimOf(shape) {
    const raw = Float64Array.from({ length: AROUND }, (_, i) => RIMS[shape](i / AROUND * 2 * PI)), soft = raw.map((_, i) => { let s = 0, w = 0; for (let k = -9; k <= 9; k++) { const g = exp(-k * k / 24); s += g * raw[(i + k + AROUND) % AROUND]; w += g; } return s / w; });
    const even = sqrt(soft.reduce((a, v) => a + v * v, 0) / AROUND); return soft.map((v) => v / even);
  }
  const rimAt = (g, a) => { const x = (a / (2 * PI) % 1 + 1) % 1 * AROUND, i = floor(x) % AROUND, f = x - floor(x); return g.rim[i] * (1 - f) + g.rim[(i + 1) % AROUND] * f; };
  // Every ring is the rim drawn smaller, so the path is worked out on a circle and then bent to the shape. Outside, the bend wears off.
  const held = (g, r) => smooth(2.6 * g.R, g.R + 1, r);
  function bend(g, x, y) { const k = 1 + (rimAt(g, Math.atan2(y, x)) - 1) * held(g, long(x, y)); return [x * k, y * k]; }
  function unbend(g, x, y) {
    const d = long(x, y); if (!d || g.shape === 'round') return [x, y]; const rim = rimAt(g, Math.atan2(y, x)); let r = d / rim;
    if (r > g.R + 1 && d > 2.6 * g.R) return [x, y]; if (r > g.R + 1) for (let i = 0; i < 7; i++) r += (d / (1 + (rim - 1) * held(g, r)) - r) * 0.8;
    return [x * r / d, y * r / d];
  }

  // What is in view on a screen of this shape (its width over its height): the labyrinth, its door and the stones beside it in the
  // middle, and however much bare sand there is room for around them.
  function frame(g, aspect) {
    const tall = g.base * TALL; g.W = max(g.base, tall * aspect); g.H = g.W / aspect;
    g.left = -g.W / 2; g.top = g.up + (g.H - g.up - g.foot) / 2; return g;
  }
  // How much room it needs: above and below the middle, and across.
  function measure(g) {
    const R = g.R, near = (g.groups || []).slice(0, 2).flatMap((q) => q.stones); let across = 0; g.up = 0; g.foot = 0;
    g.rim.forEach((k, i) => { const a = i / AROUND * 2 * PI, x = abs(cos(a)) * k * R + 1.3, y = sin(a) * k * R; across = max(across, x); g.up = max(g.up, y + 1.3); g.foot = max(g.foot, 1.5 + 0.1 * R - y); });
    for (const s of near) { across = max(across, abs(s.x) + s.r + 0.1); g.up = max(g.up, s.y + s.r + 0.1); g.foot = max(g.foot, s.r + 0.1 - s.y); }
    g.base = max(2 * across, (g.up + g.foot) / TALL); frame(g, 1 / TALL);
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
    const R = g.R, side = roll() < 0.5 ? 1 : -1; g.groups = [];
    // Clear of the labyrinth, whatever its outline.
    const clear = (x, y, r) => { const a = Math.atan2(y, x); let k = 0; for (let i = -8; i <= 8; i++) k = max(k, rimAt(g, a + i * 0.035)); const d = long(x, y), want = (R + 0.3) * k + r; return d < want ? [x * want / d, y * want / d] : [x, y]; };
    const group = (x, y, r, more, away, apart, near) => {
      const stones = [quarry(x, y, r, roll)];
      for (let j = 0; j < more; j++) {
        const t = away + (more > 1 ? j - (more - 1) / 2 : roll() < 0.5 ? 0.5 : -0.5) * apart + (roll() - 0.5) * 0.4, small = r * (0.42 + roll() * 0.25), d = r + small * (0.75 + roll() * 0.3), at = [x + d * cos(t), y + d * sin(t)], [a, b] = near ? clear(at[0], at[1], small) : at;
        stones.push(quarry(a, b, small, roll));
      }
      const moss = r * (0.22 + roll() * 0.14), mx = stones.reduce((m, s) => m + s.x, 0) / stones.length, my = stones.reduce((m, s) => m + s.y, 0) / stones.length;
      g.groups.push({ x: mx, y: my, moss, r: max(...stones.map((s) => long(s.x - mx, s.y - my) + s.r)) + moss, stones });
    };
    // One group low on one side of the door, and a smaller one high on the other side.
    const corner = (a, r, more) => { const [x, y] = clear(cos(a) * R * 0.5, sin(a) * R * 0.5, r * 1.1); group(x, y, r, more, a, 3.7, true); };
    corner(-PI / 2 + side * (0.74 + roll() * 0.12), (0.145 + roll() * 0.03) * R, 1 + floor(roll() * 2)); corner(PI / 2 + side * 0.8, (0.08 + roll() * 0.04) * R, floor(roll() * 2));
    measure(g);
    for (const [x, y] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) {
      const far = (1.58 + roll() * 0.3) * R, by = (roll() - 0.5) * 1.1 * R, aside = (roll() < 0.5 ? -1 : 1) * (0.72 + roll() * 0.2) * R; group(x ? x * far : aside, y ? y * far : by, (0.12 + roll() * 0.07) * R, 1 + floor(roll() * 3), roll() * 2 * PI, 1.7);
      // Far enough out not to peek into the ordinary picture.
      const q = g.groups[g.groups.length - 1], dx = x * max(0, g.W / 2 + 0.2 - (abs(q.x) - q.r)), dy = y > 0 ? max(0, g.top + 0.2 - (q.y - q.r)) : y < 0 ? -max(0, q.y + q.r - (g.top - g.H) + 0.2) : 0;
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
      if (long(...unbend(g, x, y)) < g.R + 0.45) continue; out.push({ x, y, turn: roll() * 2 * PI, size: 0.8 + roll() * 0.45, tone: floor(roll() * 3) });
    }
    return out;
  }

  // One garden: the labyrinth, its stones, its colors, its tune, and the road that is wound into it.
  // `plan` is its path on a circle, and `path` the same path on its shape.
  function garden(n, seed, index, shape) {
    const roll = dice(seed), all = windings(n), pick = (list) => list[floor(roll() * list.length)], first = floor(roll() * all.length), seq = all[index === undefined ? first : index];
    const g = Object.assign(wind(seq, roll() < 0.5), { seq, seed, index, of: all.length, old: seq.join() === '3,2,1,4,7,6,5' });
    g.road = g.born = pick(ROADS); g.colors = pick(PALETTES); g.tuning = pick(TUNINGS); g.fold = 4 + floor(roll() * 6);
    // Many rings make a narrow path, and only the gentler outlines leave room on it for a finger.
    const chance = pick(n > 8 ? GENTLE : SHAPES); g.shape = shape || chance; g.rim = rimOf(g.shape);
    g.plan = g.path; g.path = g.plan.map(([x, y]) => bend(g, x, y)); g.L = (g.path.length - 1) * STEP;
    plant(g, roll); g.tint = floor(roll() * SANDS); g.runs = roll() * PI;
    g.figures = FIGURES.slice(); for (let i = g.figures.length - 1; i > 0; i--) { const k = floor(roll() * (i + 1)); [g.figures[i], g.figures[k]] = [g.figures[k], g.figures[i]]; }
    return g;
  }
  // The path at a part of its length: where its middle is, and which way and how far its width reaches there.
  function lane(g, f) {
    const last = g.plan.length - 1, x = f * last, j = min(last - 1, floor(x)), e = x - j, p = g.plan[j], q = g.plan[j + 1], a = g.plan[max(0, j - 2)], b = g.plan[min(last, j + 3)], d = long(b[0] - a[0], b[1] - a[1]) || 1, X = p[0] + (q[0] - p[0]) * e, Y = p[1] + (q[1] - p[1]) * e, nx = -(b[1] - a[1]) / d * 0.4, ny = (b[0] - a[0]) / d * 0.4;
    const at = bend(g, X, Y), l = bend(g, X + nx, Y + ny), r = bend(g, X - nx, Y - ny); return [at[0], at[1], (l[0] - r[0]) / 0.8, (l[1] - r[1]) / 0.8];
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
  // [lines across, how fine, how loud, turned] for the graphics card, which has room for four. They are Bessel functions, from a table.
  const ORDERS = 25, REACH = 52, FINE = 1024;
  function bessel() {
    const t = new Float32Array(ORDERS * FINE), m = 90;
    for (let n = 0; n < ORDERS; n++) for (let i = 0; i < FINE; i++) { const x = i / (FINE - 1) * REACH; let s = 0; for (let j = 0; j < m; j++) { const a = PI * (j + 0.5) / m; s += cos(n * a - x * sin(a)); } t[n * FINE + i] = s / m; }
    return t;
  }
  function chord(g, i) {
    const roll = dice(g.seed + 901 * (i + 1)), fold = i % 3 === 1 ? 4 + floor(roll() * 8) : g.fold, fine = min(ORDERS - 1, 2 * fold), turned = roll() < 0.5 ? PI : 0;
    return [0, 11 + roll() * 9, 0.55 + roll() * 0.6, 0, fold, fold + 10 + roll() * 13, 1, 0, fine, fine + 6 + roll() * 15, 0.6 + roll() * 0.8, turned, 0, 0, 0, 0];
  }

  // The figures that the sand gathers into between those of the drum: circles, polygons and solids, all inside a circle of 1. Each is
  // GRAINS points on closed lines, [x, y, z, 0], and then for each point [where its line begins, how many points it has, its length, 0].
  const GRAINS = 4096, GOLD = (1 + sqrt(5)) / 2, FIGURES = ['seed', 'flower', 'fruit', 'vesica', 'torus', 'sunflower', 'star', 'tetrahedron', 'cube', 'icosahedron'], SOLIDS = ['tetrahedron', 'cube', 'icosahedron'];
  const CALLED = {
    seed: 'The Seed of Life', flower: 'The Flower of Life', fruit: 'Metatron’s Cube', vesica: 'The vesica, where two circles meet', torus: 'A torus', sunflower: 'The golden angle, as a sunflower keeps it',
    star: 'A star of twelve points', tetrahedron: 'Two tetrahedra, one in the other', cube: 'An octahedron in a cube', icosahedron: 'A dodecahedron in an icosahedron',
  };
  const ringOf = (x, y, r) => Array.from({ length: 73 }, (_, i) => [x + r * cos(i * PI / 36), y + r * sin(i * PI / 36), 0]), six = (d, turn) => Array.from({ length: 6 }, (_, i) => [d * cos(i * PI / 3 + turn), d * sin(i * PI / 3 + turn)]);
  // A straight line is walked there and back.
  const bar = (a, b) => [a, b, a].map((p) => [p[0], p[1], p[2] || 0]), gon = (n, step, r, turn) => { const out = []; let i = 0; do { const a = i * 2 * PI / n + turn; out.push([r * cos(a), r * sin(a), 0]); i = (i + step) % n; } while (i); out.push(out[0]); return out; };
  // All the edges of a solid, from its corners set on a ball of this size: the pairs that stand closest together.
  function solid(corners, size) {
    const c = corners.map((p) => { const d = Math.hypot(...p); return p.map((v) => v / d * size); }), gapOf = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); let least = 9; const out = [];
    for (let i = 0; i < c.length; i++) for (let j = 0; j < i; j++) least = min(least, gapOf(c[i], c[j])); for (let i = 0; i < c.length; i++) for (let j = 0; j < i; j++) if (gapOf(c[i], c[j]) < least * 1.01) out.push(bar(c[i], c[j])); return out;
  }
  const signs = (f) => [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => f(a, b))), BOX = signs((a, b) => [[a, b, -1], [a, b, 1]]), EIGHT = [0, 1, 2].flatMap((k) => [-1, 1].map((s) => [0, 1, 2].map((i) => i === k ? s : 0)));
  const TWENTY = signs((a, b) => [[0, a, b * GOLD], [a, b * GOLD, 0], [b * GOLD, 0, a]]), TWELVE = BOX.concat(signs((a, b) => [[a / GOLD, 0, b * GOLD], [0, b * GOLD, a / GOLD], [b * GOLD, a / GOLD, 0]])), FOUR = BOX.filter((p) => p[0] * p[1] * p[2] > 0);
  const DRAWN = {
    seed: () => [[0, 0], ...six(0.5, PI / 6)].map(([x, y]) => ringOf(x, y, 0.5)).concat([ringOf(0, 0, 1)]),
    flower: () => [[0, 0], ...six(0.313, PI / 6), ...six(0.626, PI / 6), ...six(0.313 * sqrt(3), 0)].map(([x, y]) => ringOf(x, y, 0.313)).concat([ringOf(0, 0, 0.945), ringOf(0, 0, 1)]),
    fruit: () => { const at = [[0, 0], ...six(0.4, PI / 2), ...six(0.8, PI / 2)]; return at.map(([x, y]) => ringOf(x, y, 0.2)).concat(at.flatMap((a, i) => at.slice(0, i).map((b) => bar(a, b)))); },
    vesica: () => [1, 0.72, 0.44].flatMap((k) => [-1, 1].map((s) => ringOf(s * k / 3, 0, k * 2 / 3))).concat([ringOf(0, 0, 1)]),
    torus: () => Array.from({ length: 16 }, (_, i) => ringOf(0.5 * cos(i * PI / 8), 0.5 * sin(i * PI / 8), 0.5)),
    sunflower: () => Array.from({ length: 144 }, (_, i) => { const r = 0.965 * sqrt((i + 0.5) / 144), a = i * PI * (3 - sqrt(5)); return ringOf(r * cos(a), r * sin(a), 0.016 + 0.017 * r); }),
    star: () => [gon(12, 5, 1, PI / 12), ...[0, 1, 2, 3].map((i) => gon(4, 1, 0.72, i * PI / 8)), ringOf(0, 0, 1), ringOf(0, 0, 0.26)],
    tetrahedron: () => solid(FOUR, 1).concat(solid(FOUR.map((p) => p.map((v) => -v)), 1)),
    // The cube and the eight faces inside it, and the icosahedron with its dodecahedron.
    cube: () => solid(BOX, 1).concat(solid(EIGHT, 1 / sqrt(3))),
    icosahedron: () => solid(TWENTY, 1).concat(solid(TWELVE, 0.795)),
  };
  function figure(name) {
    // A line walked there and back has its grains twice over, so beside one of those a circle is given more.
    const lines = DRAWN[name](), much = (l) => name === 'fruit' && l.length > 3 ? 2.6 : 1, lengths = lines.map((l) => l.reduce((s, p, i) => i ? s + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1], p[2] - l[i - 1][2]) : 0, 0)), all = lines.reduce((s, l, k) => s + lengths[k] * much(l), 0), data = new Float32Array(GRAINS * 8); let from = 0, past = 0;
    lines.forEach((l, k) => {
      past += lengths[k] * much(l); const end = k === lines.length - 1 ? GRAINS : round(past / all * GRAINS), n = end - from; let i = 1, before = 0, step = Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1], l[1][2] - l[0][2]);
      for (let j = 0; j < n; j++) {
        const at = j / n * lengths[k]; while (before + step < at && i < l.length - 1) { before += step; i++; step = Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1], l[i][2] - l[i - 1][2]); }
        const f = step ? (at - before) / step : 0; data.set([0, 1, 2].map((c) => l[i - 1][c] + (l[i][c] - l[i - 1][c]) * f), (from + j) * 4); data.set([from, n, lengths[k], 0], (GRAINS + from + j) * 4);
      }
      from = end;
    });
    return { data, solid: SOLIDS.includes(name) };
  }

  // What the middle holds at one turn of the breath after another: a figure first, and then always one of the drum's in between.
  // `drawn` is how much of it is the figure, when so much of the turn to the next has been made.
  const middle = (g, i, turn) => ({ figure: g.figures[ceil(i / 2) % g.figures.length], chord: chord(g, floor(i / 2)), drawn: i % 2 ? turn : 1 - turn });

  // A voice in the middle. First its note, as McLeod's method finds it: how well the sound fits itself a little later, for every
  // little later, and then the first of the best fits, since twice as late fits as well. `hz` is 0 when there is no note in it.
  // A microphone that listens more finely than 48,000 times a second is asked for more, and its sound is thinned out first.
  const HELD = 1024, finer = (rate) => rate > 130000 ? 4 : rate > 65000 ? 2 : 1, listens = (rate) => 2048 * finer(rate);
  function pitch(wave, rate) {
    const by = finer(rate); if (by > 1) { wave = Float32Array.from({ length: floor(wave.length / by) }, (_, i) => { let s = 0; for (let j = 0; j < by; j++) s += wave[i * by + j]; return s / by; }); rate /= by; }
    let loud = 0; for (let i = 0; i < wave.length; i++) loud += wave[i] * wave[i]; loud = sqrt(loud / wave.length); if (loud < 0.002) return { hz: 0, loud };
    const last = min(wave.length - HELD - 1, ceil(rate / 68)), fit = new Float32Array(last + 1); let best = 0, crossed = 0;
    for (let k = 0; k <= last; k++) { let s = 0, m = 0; for (let i = 0; i < HELD; i++) { const a = wave[i], b = wave[i + k]; s += a * b; m += a * a + b * b; } fit[k] = m ? 2 * s / m : 0; if (!crossed && fit[k] < 0) crossed = k; if (crossed) best = max(best, fit[k]); }
    if (!crossed || best < 0.82) return { hz: 0, loud };
    for (let k = crossed + 1; k < last; k++) if (fit[k] > best * 0.92 && fit[k] >= fit[k - 1] && fit[k] > fit[k + 1]) { const a = fit[k - 1], b = fit[k], c = fit[k + 1]; return { hz: rate / (k + (a - c) / (2 * (a - 2 * b + c))), loud }; }
    return { hz: 0, loud };
  }
  // Then what the sand makes of it, `dt` after what it made of it before. `note` is in half steps from a low C, and `exact` is
  // where in it the voice is. `level` is how loud, next to the loudest lately; `gust` a breath blown on it, which leaves the sand
  // `strewn`; `quiet` how long since the last note.
  const EAR = { note: null, exact: 0, next: null, held: 0, top: 0.008, level: 0, gust: 0, strewn: false, quiet: 0 }, LOWEST = 440 * 2 ** (-33 / 12), SLACK = 0.7;
  function attend(was, heard, dt) {
    const sung = heard.hz > 0 && heard.loud > max(0.003, was.top * 0.1), blown = !heard.hz && heard.loud > max(0.03, was.top * 0.4), top = max(0.008, was.top * exp(-dt * 0.1), sung ? heard.loud : 0), ease = (a, b, pace) => a + (b - a) * (1 - exp(-dt * pace));
    const s = Object.assign({}, was, { top, level: ease(was.level, sung ? min(1, heard.loud / top) : 0, sung ? 9 : 4), gust: !blown && was.gust < 0.01 ? 0 : ease(was.gust, blown ? 1 : 0, blown ? 6 : 3), quiet: sung ? 0 : was.quiet + dt }); s.strewn = was.strewn || s.gust > 0.5; if (!sung) { s.next = null; return s; }
    const at = 12 * Math.log2(heard.hz / LOWEST); if (s.note !== null && abs(at - s.note) < SLACK) { s.exact = ease(s.exact, at, 12); s.next = null; s.strewn = false; return s; }
    s.held = s.next !== null && abs(at - s.next) < SLACK ? s.held + dt : 0; s.next = at; if (s.held > 0.08) { s.note = round(at); s.exact = at; s.next = null; s.strewn = false; } return s;
  }
  // The figure of a note on the drum. All its waves are of one length, as they are when a skin sounds one note, and each of the twelve
  // notes has its own, with twice the petals farther out: six symmetries, each with the middle rising or falling. Turning that one
  // wave over and no other is what keeps the two apart. The higher it is sung, the finer it is.
  function voiced(exact, note) {
    const k = ((note % 12) + 12) % 12, fold = 4 + floor(k / 2), fine = max(fold + 7, min(46, 13 + exact * 0.55)), most = fold * 4 < ORDERS ? fold * 4 : 0;
    return [0, fine, k % 2 ? -0.9 : 0.9, 0, fold, fine, 1.3, 0, 2 * fold, fine, 1.3, 0, most, fine, most ? 2 : 0, 0];
  }
  const noted = (note) => ['C', 'C sharp', 'D', 'E flat', 'E', 'F', 'F sharp', 'G', 'A flat', 'A', 'B flat', 'B'][((note % 12) + 12) % 12] + ', ' + round(LOWEST * 2 ** (note / 12)) + ' Hz';

  // The sand of a garden, w by h dots, in three pictures. `slopes`: which way each dot faces, with the labyrinth raked and with the sand
  // bare. `facts`: in two bytes how far along the path it lies, then how much of a wall it is, and how much of it is the labyrinth's
  // and not the open sand's. `rocks`: which way the stone there faces, how high it is out of g.peak, and how much moss.
  function sand(g, w, h) {
    frame(g, w / h);
    const N = w * h, q = w / g.W, P = g.plan, last = P.length - 1, half = g.R + 2.6, G = ceil(2 * half * q) + 2, near = new Float32Array(G * G).fill(9), other = new Float32Array(G * G).fill(9), when = new Uint16Array(G * G);
    // How near the path is to each place, on the circle; the picture looks each of its dots up there.
    const stamp = (by, act) => {
      for (let i = 0; i < P.length; i += by) {
        // Across one wall, and from the outermost ring as far as its ripples go.
        const reach = (long(P[i][0], P[i][1]) > g.R - 0.9 ? 1.5 : 1.05) * q, X = (P[i][0] + half) * q, Y = (half - P[i][1]) * q, foot = min(G - 1, floor(Y + reach));
        for (let y = max(0, ceil(Y - reach)); y <= foot; y++) { const dy = y - Y, e = sqrt(reach * reach - dy * dy), end = min(G - 1, floor(X + e)); for (let x = max(0, ceil(X - e)), j = y * G + x; x <= end; x++, j++) act(j, long(x - X, dy) / q, i); }
      }
    };
    stamp(2, (j, d, i) => { if (d < near[j]) { near[j] = d; when[j] = i; } });
    stamp(3, (j, d, i) => { if (d < other[j] && abs(i - when[j]) > 1.7 / STEP) other[j] = d; });
    // The open sand is raked as the outermost ring passes it: for each direction, where on that ring.
    const by = new Int32Array(AROUND).fill(-1), turnOf = (x, y) => floor((Math.atan2(y, x) / (2 * PI) + 1) * AROUND) % AROUND;
    P.forEach(([x, y], i) => { const r = long(x, y); if (r > g.R - 0.9 && r < g.R) by[turnOf(x, y)] = i; });
    for (let k = 0; k < AROUND; k++) for (let d = 1; by[k] < 0 && d < AROUND; d++) { const a = by[(k + d) % AROUND], b = by[(k - d + AROUND) % AROUND]; if (d < 60 && a >= 0) by[k] = a; else if (b >= 0) by[k] = b; }

    const row = g.R * 0.047, cs = cos(g.runs), sn = sin(g.runs), alone = g.groups.map((e) => [e.x * cs + e.y * sn, e.y * cs - e.x * sn, e.r + row * 2.2]), all = g.groups.map((e) => { const [x, y] = unbend(g, e.x, e.y); return [x * cs + y * sn, y * cs - x * sn, e.r + row * 2.2]; }).concat([[0, 0, g.R + 0.25]]), peak = g.peak = max(...g.stones.map((s) => s.high)) * 1.25;
    const line = (v) => (0.5 + 0.5 * cos(2 * PI * v / row)) ** 1.5 * 2 - 1;
    const raked = new Float32Array(N), bare = new Float32Array(N), high = new Float32Array(N), wall = new Uint8Array(N), ours = new Uint8Array(N), moss = new Uint8Array(N), order = new Uint16Array(N);
    for (let y = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, j++) {
      const X = g.left + x / q, Y = g.top - y / q, [cx, cy] = unbend(g, X, Y), r = long(cx, cy), out = r - g.R, hand = row * 0.5 * (noise(X / row / 9, Y / row / 9) - 0.5), crumb = row * 0.05 * (noise(X / row * 4.5, Y / row * 4.5) - 0.5);
      // Lines that spread apart are cut deeper, so that they still show.
      const deep = (c) => line(c[0] + hand) / max(0.42, min(1.9, c[1])); let still = deep(current(alone, X * cs + Y * sn, Y * cs - X * sn)), open = deep(current(all, cx * cs + cy * sn, cy * cs - cx * sn)), ring = 9, bed = 0, about = 0;
      for (const e of g.groups) {
        const off = long(X - e.x, Y - e.y) - e.r - row * 2.2; if (off > row * 2) continue; about = max(about, smooth(row * 0.5, -row * 0.5, off));
        let edge = 9; for (const s of e.stones) { const a = X - s.x, b = Y - s.y; edge = min(edge, long(a, b) - s.r * 0.86); high[j] = max(high[j], rock(s, a, b)); }
        const grown = e.moss * (0.45 + 1.1 * noise(X / e.moss * 1.3 + 7, Y / e.moss * 1.3)); bed = max(bed, smooth(grown, grown * 0.7, edge)); ring = min(ring, (edge - e.moss) / row);
      }
      // Rings follow the outline of the stones, out to where the water begins.
      if (about || ring < 2.6) { const k = max(about, smooth(2.6, 1.9, ring)), v = (0.5 + 0.5 * cos(2 * PI * ring)) ** 1.5 * 2 - 1; still += (v - still) * k; open += (v - open) * k; }
      const fuzz = bed ? 0.07 * bed * (0.6 + noise(X / row * 6, Y / row * 6)) : 0; moss[j] = bed * 255;
      bare[j] = still * row * 0.115 * (1 - bed) + crumb + fuzz; open = open * row * 0.115 * (1 - bed) + crumb + fuzz;
      if (out > 0.98) { raked[j] = open; order[j] = by[turnOf(cx, cy)]; continue; }
      const gx = (cx + half) * q, gy = (half - cy) * q, ix = floor(gx), iy = floor(gy), fx = gx - ix, fy = gy - iy, c = iy * G + ix, between = (a) => (a[c] * (1 - fx) + a[c + 1] * fx) * (1 - fy) + (a[c + G] * (1 - fx) + a[c + G + 1] * fx) * fy, d = between(near), when1 = when[round(gy) * G + round(gx)]; order[j] = when1;
      if (d > 8) { raked[j] = open; continue; }
      // A wall stands half a path from the middle of this one, or halfway to the next if that is nearer.
      const edge = min(abs(d - 0.5), (between(other) - d) / 2), keep = 1 - smooth(0, 0.5, out - 0.14), core = r < CORE * 0.92; let mine = 1;
      let v = core ? cos(2 * PI * r / 0.3) * 0.045 : d < 0.5 ? cos(2 * PI * d / 0.2) * 0.03 : 0.03;
      if (out > 0.06) {
        const far = smooth(0.55, 0.95, out), lane = smooth(0.5, 0.42, d), door = smooth(0.9, 0.15, when1 * STEP);
        v = (cos(2 * PI * out / 0.3) * 0.04 * (1 - lane) + v * lane) * (1 - far) + open * far; v += (open - v) * door; mine = (1 - far) * (1 - door);
      }
      raked[j] = v + crumb + exp(-((edge / 0.085) ** 2)) * 0.13 * keep; ours[j] = mine * 255;
      wall[j] = min(255, exp(-((edge / 0.066) ** 2)) * keep * (core ? smooth(CORE * 0.7, CORE * 0.92, r) : 1) * 255);
    }
    const slopes = new Uint8Array(N * 4), facts = new Uint8Array(N * 4), rocks = new Uint8Array(N * 4), steep = q * 0.42, byte = (v) => max(0, min(255, (v * 0.5 + 0.5) * 255));
    for (let y = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, j++) {
      const l = x ? j - 1 : j, r = x < w - 1 ? j + 1 : j, u = y ? j - w : j, d = y < h - 1 ? j + w : j, k = j * 4, s = floor(order[j] / last * 65535);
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

  const api = { FEW, MANY, WAYS, CORE, STEP, TALL, EDGE, SANDS, SHAPES, SHAPED, FIGURES, CALLED, ROADS, TUNINGS, LOW, ORDERS, REACH, FINE, GROUND, smooth, hash, dice, windings, wind, reach, edge, bend, unbend, frame, lane, figure, middle, EAR, listens, pitch, attend, voiced, noted, rock, flow, season, litter, garden, name, named, moon, daily, anew, rings, note, bessel, chord, sand };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LabyrinthCore = api;
})(typeof self !== 'undefined' ? self : this);
