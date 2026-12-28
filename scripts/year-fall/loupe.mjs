// The app's brush paints one page, 1000 by 1500. This lets the same brush paint any part of that page at any
// size, by rewriting its loops over pixels to walk a window. Every mark stays where it was; only the grid changes.
// A patch that no longer matches the brush stops the bake, so the two cannot drift apart quietly.
import { readFileSync } from 'node:fs';

const LENS = `const { x0: LX0, y0: LY0, z: LZ, bw: LBW, bh: LBH } = globalThis.LENS, LD = 1 / LZ, LX1 = LX0 + LBW * LD, LY1 = LY0 + LBH * LD;
const LI = (x, y) => Math.round((y - LY0) * LZ) * LBW + Math.round((x - LX0) * LZ);
const lensBox = (b) => { if (!b.every(isFinite)) return [0, 0, 0, 0]; const x = Math.max(0, Math.floor((b[0] - LX0) * LZ)), y = Math.max(0, Math.floor((b[1] - LY0) * LZ)); return [x, y, Math.min(LBW, Math.ceil((b[2] - LX0) * LZ)) - x, Math.min(LBH, Math.ceil((b[3] - LY0) * LZ)) - y]; };
// Past the page: a wide screen sees 900 more on either side. Marks out there have a chance of their own, so none on the page moves.
const LWIDE = !!globalThis.LENS.still, beyond = (u) => (u < 0.5 ? u * 1800 - 900 : 1000 + (u - 0.5) * 1800);
const lensPage = (b) => [b[0] <= 0 ? LX0 : b[0], b[1] <= 0 ? LY0 : b[1], b[2] >= 1000 ? LX1 : b[2], b[3] >= 1500 ? LY1 : b[3]];
`;

// Loops of the plain kind, over the whole page or a box on it.
const LOOPS = [
  [/for \(let ([xX]) = 0; \1 < W; \1\+\+\)/g, 'for (let $1 = LX0; $1 < LX1; $1 += LD)'],
  [/for \(let ([yY]) = 0; \1 < H; \1\+\+\)/g, 'for (let $1 = LY0; $1 < LY1; $1 += LD)'],
  [/for \(let ([xX]) = Math\.max\(0, (.+?) \| 0\); \1 < Math\.min\(W, (.+?)\); \1\+\+\)/g, 'for (let $1 = Math.max(LX0, $2 | 0), e_ = Math.min(LX1, $3); $1 < e_; $1 += LD)'],
  [/for \(let ([yY]) = Math\.max\(0, (.+?) \| 0\); \1 < Math\.min\(H, (.+?)\); \1\+\+\)/g, 'for (let $1 = Math.max(LY0, $2 | 0), e_ = Math.min(LY1, $3); $1 < e_; $1 += LD)'],
  [/for \(let y = Math\.max\(0, T \| 0\); y < H; y\+\+\)/g, 'for (let y = Math.max(LY0, T | 0); y < LY1; y += LD)'],
  [/\b([yY]) \* W \+ ([xX])\b/g, 'LI($2, $1)'],
  [/clearRect\(0, 0, W, H\)/g, 'clearRect(LX0, LY0, LBW * LD, LBH * LD)'],
];

function swap(src, from, to, where) {
  if (src.split(from).length !== 2) throw new Error(`loupe: ${where} has changed: ${from.slice(0, 70)}`);
  return src.replace(from, () => to);
}
// Replace a whole method or function, from its first line to the line that closes it.
function redo(src, first, last, to, where) {
  const a = src.indexOf(first), b = src.indexOf(last, a);
  if (a < 0 || b < 0) throw new Error(`loupe: ${where} has changed: ${first}`);
  return src.slice(0, a) + to + src.slice(b + last.length);
}

const PRESS = `    press(pig, strength, bbox, gran = 0.5) {
      const [x0, y0, w, h] = lensBox(lensPage(bbox));
      if (w <= 0 || h <= 0) { this.g.clearRect(LX0, LY0, LBW * LD, LBH * LD); return; }
      const a = this.g.getImageData(x0, y0, w, h).data;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const v = a[(y * w + x) * 4 + 3];
          if (!v) continue;
          const X = x + x0, Y = y + y0, wet = noise((LX0 * LZ + X) * 0.4, (LY0 * LZ + Y) * 0.4), pool = LZ > 1 ? noise((LX0 + X * LD) * 0.4, (LY0 + Y * LD) * 0.4) : wet;
          this.ink(Y * LBW + X, (v / 255) * strength * (1 - gran + 2 * gran * (wet * 0.6 + pool * 0.4)), pig);
        }
      this.g.clearRect(LX0, LY0, LBW * LD, LBH * LD);
    }
`;

const WIPE = `  function wipe(p, col, a, b) {
    const [x0, y0, w, h] = lensBox(lensPage(b));
    if (w > 0 && h > 0) {
      const d = p.g.getImageData(x0, y0, w, h).data;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const v = d[(y * w + x) * 4 + 3];
          if (v) p.lift((y + y0) * LBW + x + x0, (v / 255) * a, col);
        }
    }
    p.g.clearRect(LX0, LY0, LBW * LD, LBH * LD);
  }
`;

const POOL = `  function pool(p, pig, a, b) {
    const [x0, y0, w, h] = lensBox(b), s = 110 / (b[3] - b[1]), bx = Math.max(0, b[0] | 0), by = Math.max(0, b[1] | 0);
    if (w > 0 && h > 0) {
      const d = p.g.getImageData(x0, y0, w, h).data;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const v = d[(y * w + x) * 4 + 3], X = LX0 + (x + x0) * LD, Y = LY0 + (y + y0) * LD;
          if (v) p.ink((y + y0) * LBW + x + x0, (v / 255) * a * (0.55 + 0.95 * fbm((X - bx) * 0.07 * s * 1.4 + 3, (Y - by) * 0.1 * s * 1.4, 3)) * (0.86 + 0.28 * noise(X * LZ * 0.4, Y * LZ * 0.4)), pig);
        }
    }
    p.g.clearRect(LX0, LY0, LBW * LD, LBH * LD);
  }
`;

const LAKE = `  function lake(p, w, cx, cy, wide, o = {}) {
    const R = w.route, xs = R.map((q) => q[0]), ys = R.map((q) => q[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys), tilt = o.tilt || 0.36, s = o.s || wide / 420,
      L = R.map(([x, y]) => [cx + ((x - a) / (b - a) - 0.5) * wide, cy + ((y - c) / (d - c) - 0.5) * wide * tilt]);
    globalThis.DOORS.push({ kind: 'lake', x: cx, y: cy, wide, tilt, line: L.filter((_, i) => i % 4 === 0).map((q) => q.map((v) => Math.round(v * 10) / 10)) });
    const m = 30 * s + 8, top = Math.max(0, (cy - (wide * tilt) / 2 - m) | 0), deep = Math.min(H, (cy + (wide * tilt) / 2 + m) | 0) - top,
      x0 = Math.max(LWIDE ? LX0 : 0, LX0, (cx - wide / 2 - m) | 0), x1 = Math.min(LX1, LWIDE ? LX1 : W, (cx + wide / 2 + m) | 0), y0 = Math.max(LY0, top), y1 = Math.min(LY1, top + deep), g = p.g, RR = 70 * s + 10, F = new Float32Array(LBW * LBH).fill(1e3);
    for (let i = 0; i < L.length; i++) {
      const [ax, ay] = L[i], [bx, by] = L[(i + 1) % L.length], dx = bx - ax, dy = (by - ay) * 2.3, l2 = dx * dx + dy * dy || 1, xe = Math.min(x1, Math.max(ax, bx) + RR), ye = Math.min(y1, Math.max(ay, by) + RR / 2.3);
      for (let y = Math.max(y0, (Math.min(ay, by) - RR / 2.3) | 0); y < ye; y += LD)
        for (let x = Math.max(x0, (Math.min(ax, bx) - RR) | 0); x < xe; x += LD) {
          const px = x - ax, py = (y - ay) * 2.3, u = clamp((px * dx + py * dy) / l2), D = Math.hypot(px - u * dx, py - u * dy), q = LI(x, y);
          if (D < F[q]) F[q] = D;
        }
    }
    g.globalAlpha = 1; g.beginPath(); L.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.closePath(); g.fill();
    const M = g.getImageData(0, 0, LBW, LBH).data;
    g.clearRect(LX0, LY0, LBW * LD, LBH * LD);
    const pc = o.under || p.spec.paper, wp = o.pig || p.spec.water, T = o.tone ?? 1, N = o.deep ?? 0.5;
    for (let Y = y0; Y < y1; Y += LD)
      for (let X = x0; X < x1; X += LD) {
        const i = LI(X, Y), D = ((M[i * 4 + 3] > 127 ? -1 : 1) * F[i]) / s + (fbm(X * 0.03, Y * 0.08, 3) - 0.5) * 9;
        if (D > 22) continue;
        const inn = 1 - ss(-1.2, 1.2, D);
        if (inn < 1) p.ink(i, (1 - inn) * T * (0.16 * Math.exp(-D / 7) + 0.42 * Math.exp(-D / 1.6) * ss(0.3, 0.75, noise(X * 0.04 + 7, Y * 0.12))), p.spec.pig);
        if (inn > 0) {
          const near = Math.exp(D / 15), dn = clamp((Y - top) / deep), rip = ss(0.58, 0.76, fbm(X * 0.007, Y * 0.15, 3)) * ss(4, 16, -D);
          p.lift(i, inn * 0.9, pc);
          p.ink(i, inn * T * (0.4 * near + mix(0.12, 0.34, dn) * N * 1.6 + rip * 0.2 * (0.5 + N)), wp);
        }
      }
    return { L, cx, cy, wide, tilt, s, inside: () => { throw new Error('loupe: a returning lake is not one of the twelve'); } };
  }
`;

const MIRROR = `  function mirror(p, y0, a, pig) {
    const b = p.buf, D = H * mix(0.05, 0.15, a), src = b.slice(), pc = p.spec.paper, foot = (y0 + D) | 0;
    for (let Y = Math.max(LY0, y0 | 0); Y < Math.min(LY1, foot + 1); Y += LD)
      for (let x = LX0; x < LX1; x += LD) {
        const d = Y - (y0 | 0), q = d / D;
        if (q >= 1) continue;
        const rip = (fbm(x * 0.012, Y * 0.3, 2) - 0.5) * (4 + 34 * q), sy = clamp((y0 - 3 - d * 1.55 + (noise(x * 0.02, Y * 0.8) - 0.5) * 9) | 0, LY0, (y0 - 1) | 0), sx = clamp((x + rip) | 0, LWIDE ? LX0 : 0, (LWIDE ? LX1 : W) - 1),
          k = LI(sx, sy) * 3, al = (0.34 + 0.38 * a) * Math.pow(1 - q, 1.2) * ss(0, 0.06, q + 0.02), i = LI(x, Y) * 3;
        if (sy < LY0) continue;
        for (let c = 0; c < 3; c++) b[i + c] = mix(b[i + c], src[k + c] * 0.5 + pc[c] * 0.5 * (b[i + c] / pc[c]), al);
        p.ink(i / 3, 0.1 * al + ss(0.62, 0.78, fbm(x * 0.006, Y * 0.26, 3)) * 0.13 * a * (1 - q), pig);
      }
  }
`;

export function brush(dir) {
  const read = (f) => readFileSync(`${dir}/${f}.js`, 'utf8');
  let engine = read('engine'), compose = read('compose'), scenes = read('scenes'), dress = read('dress'), marks = read('marks');

  engine = redo(engine, '  const paper = (() => {', '  })();\n', '', 'engine paper');
  engine = redo(engine, '    press(pig, strength, bbox, gran = 0.5) {', '\n    }\n', PRESS, 'engine press');
  // The paper itself is not baked: on the page it lies still while the picture grows under it.
  engine = redo(engine, "    render(ctx = this.cv.getContext('2d')) {", '\n    }\n', `    render(ctx = this.cv.getContext('2d')) {
      const im = ctx.createImageData(LBW, LBH), d = im.data, b = this.buf;
      for (let i = 0; i < LBW * LBH; i++) { for (let c = 0; c < 3; c++) d[i * 4 + c] = 255 * clamp(b[i * 3 + c]); d[i * 4 + 3] = 255; }
      ctx.putImageData(im, 0, 0);
      return this.cv;
    }
`, 'engine render');
  engine = swap(engine, 'new Float32Array(W * H * 3)', 'new Float32Array(LBW * LBH * 3)', 'engine buffer');
  engine = swap(engine, 'new OffscreenCanvas(W, H)', 'new OffscreenCanvas(LBW, LBH)', 'engine sheet');
  engine = swap(engine, "this.g = this.sc.getContext('2d', { willReadFrequently: true });", "this.g = this.sc.getContext('2d', { willReadFrequently: true });\n      this.g.setTransform(LZ, 0, 0, LZ, -LX0 * LZ, -LY0 * LZ);", 'engine scratch');
  engine = swap(engine, 'const x0 = Math.max(0, (cx - w) | 0),\n        x1 = Math.min(W - 1, (cx + w) | 0),\n        top = new Float32Array(x1 - x0 + 1);',
    'const x0 = (cx - w) | 0,\n        x1 = (cx + w) | 0,\n        top = new Float32Array(Math.round((x1 - x0) * LZ) + 1), T_ = (x) => top[Math.round((x - x0) * LZ)];', 'ridge edges');
  engine = swap(engine, 'for (let x = x0; x <= x1; x++) {\n        const u = (x - cx) / w,\n          a = Math.abs(u);', 'for (let x = x0; x <= x1; x += LD) {\n        const u = (x - cx) / w,\n          a = Math.min(1, Math.abs(u));', 'ridge crest');
  engine = swap(engine, 'top[x - x0] = h *', 'top[Math.round((x - x0) * LZ)] = h *', 'ridge crest');
  engine = swap(engine, 'for (let x = x0; x <= x1; x++) {\n        const hh = top[x - x0],', 'for (let x = Math.max(x0, LX0), e_ = Math.min(x1, LX1 - LD); x <= e_; x += LD) {\n        const hh = T_(x),', 'ridge body');
  engine = swap(engine, '(top[x - x0 + 6] - top[x - x0 - 6]) / 12', '(T_(x + 6) - T_(x - 6)) / 12', 'ridge slope');
  engine = swap(engine, 'const y0 = Math.max(0, Math.floor(yT - 1)),\n          y1 = Math.min(H - 1, (foot + tail) | 0),', 'const y0 = Math.max(LY0, Math.floor(yT - 1)),\n          y1 = Math.min(LY1 - LD, (foot + tail) | 0),', 'ridge foot');
  engine = swap(engine, 'for (let y = y0; y <= y1; y++) {\n          const v = y - yT,', 'for (let y = y0; y <= y1; y += LD) {\n          const v = y - yT,', 'ridge body');
  engine = swap(engine, 'base - top[Math.round(x) - x0]', 'base - T_(Math.round(x))', 'ridge answer');

  scenes = redo(scenes, '  function wipe(p, col, a, b) {', '\n  }\n', WIPE, 'scenes wipe');
  scenes = swap(scenes, '      for (let i = (y0 * W) | 0; i < W * H; i++) p.lift(i, ss(0, 10, i / W - y0), [0.8, 0.84, 0.88]);',
    '      for (let y = Math.max(LY0, y0 | 0); y < LY1; y += LD) for (let x = LX0; x < LX1; x += LD) p.lift(LI(x, y), ss(0, 10, y - y0), [0.8, 0.84, 0.88]);', 'lantern water');
  scenes = swap(scenes, 'for (let yy = Y | 0; yy < Math.min(H, Y + R * 0.42); yy++)', 'for (let yy = Math.max(LY0, Y | 0); yy < Math.min(LY1, Y + R * 0.42); yy += LD)', 'lantern light');
  scenes = swap(scenes, 'for (let xx = Math.max(0, (x - ww) | 0); xx < Math.min(W, x + ww); xx++)', 'for (let xx = Math.max(LX0, (x - ww) | 0); xx < Math.min(LX1, x + ww); xx += LD)', 'lantern light');
  scenes = swap(scenes, 'p.lift(yy * W + xx,', 'p.lift(LI(xx, yy),', 'lantern light');
  // The page lets its own snow fall.
  scenes = swap(scenes, 'for (let i = 0; i < 900; i++) K.dot(p, r() * W', 'for (let i = 0; i < (globalThis.LENS.still ? 0 : 900); i++) K.dot(p, r() * W', 'snowflakes');
  // The river, whose nearest bank is measured for the window alone.
  scenes = swap(scenes, 'const X0 = 0,\n      xs = pts', 'const xs = pts', 'flow');
  scenes = swap(scenes, `      y0 = Math.max(0, (Math.min(...xs) - 20) | 0),
      y1 = Math.min(H, (Math.max(...xs) + 40) | 0),
      hh = y1 - y0,
      F = new Float32Array(W * hh).fill(1e3),
      Z = new Float32Array(W * hh).fill(1),`, `      y0 = Math.max(LY0, (Math.min(...xs) - 20) | 0),
      y1 = Math.min(LY1, (Math.max(...xs) + 40) | 0),
      F = new Float32Array(LBW * LBH).fill(1e3),
      Z = new Float32Array(LBW * LBH).fill(1),`, 'flow');
  scenes = swap(scenes, 'for (let y = Math.max(0, (Math.min(ay, by) - R / fl - y0) | 0); y < Math.min(hh, Math.max(ay, by) + R / fl - y0); y++)', 'for (let y = Math.max(y0, (Math.min(ay, by) - R / fl) | 0), f_ = Math.min(y1, Math.max(ay, by) + R / fl); y < f_; y += LD)', 'flow');
  scenes = swap(scenes, 'py = (y + y0 - ay) * fl,', 'py = (y - ay) * fl,', 'flow');
  scenes = swap(scenes, '    for (let y = 0; y < hh; y++)\n      for (let x = 0; x < W; x++) {', '    for (let y = y0; y < y1; y += LD)\n      for (let x = LX0; x < LX1; x += LD) {', 'flow');
  scenes = swap(scenes, 'Y = y + y0,\n          i = Y * W + x,\n          D = F[q] / s', 'Y = y,\n          i = q,\n          D = F[q] / s', 'flow');
  scenes = redo(scenes, '  function lake(p, w, cx, cy, wide, o = {}) {', '\n  }\n', LAKE, 'lake');
  // Still water holds a sky that may lie outside the window, so that part of the sky is painted first, by itself.
  scenes = swap(scenes, 'src = b.slice(0, (y0 + 1) * W * 3),', 'src = globalThis.LENS.sky ? (() => { globalThis.SKY = { b, x0: LX0, y0: LY0, z: LZ, w: LBW, h: LBH }; throw globalThis.SKY; })() : globalThis.SKY,', 'still water');
  scenes = swap(scenes, 'for (let y = y0; y < H; y++)\n        for (let x = 0; x < W; x++) {\n          const d = y - y0,\n            q = d / (H - y0),', 'for (let y = Math.max(LY0, y0); y < LY1; y += LD)\n        for (let x = LX0; x < LX1; x += LD) {\n          const d = y - y0,\n            q = Math.min(1.4, d / (H - y0)),', 'still water');
  scenes = swap(scenes, 'sy = clamp((y0 - 1 - d * 0.985 + (noise(x * 0.015, y * 0.6) - 0.5) * (2 + 14 * q)) | 0, 0, y0 - 1),\n            sX = clamp((x + rp) | 0, 0, W - 1),\n            k = (sy * W + sX) * 3,',
    'sy = clamp(y0 - 1 - d * 0.985 + (noise(x * 0.015, y * 0.6) - 0.5) * (2 + 14 * q), LWIDE ? -1e4 : 0, y0 - 1),\n            sX = LWIDE ? x + rp : clamp(x + rp, 0, W - 1),\n            k = (clamp(Math.floor((sy - src.y0) * src.z), 0, src.h - 1) * src.w + clamp(Math.floor((sX - src.x0) * src.z), 0, src.w - 1)) * 3,', 'still water');
  scenes = swap(scenes, 'b[i + c] = mix(pc[c], src[k + c], a);', 'b[i + c] = mix(pc[c], src.b[k + c], a);', 'still water');
  // Marks scattered over a page, carried on past its edges.
  scenes = swap(scenes, `        p.press(p.spec.leaf, mix(0.55, 1.05, q), box(p));
        pal.forEach(`, `        if (LWIDE) {
          const o = rng(500 + L);
          for (let i = 0; i < n * 1.8; i++) {
            const x = beyond(o()), y = H * mix(y0, y1, o()), h = H * mix(0.012, 0.34, Math.pow(q, 1.5)) * (0.65 + o() * 0.6), b = (o() - 0.5) * h * 0.28, R = mix(3, 52, Math.pow(q, 1.6)) * (0.65 + o() * 0.6);
            g.globalAlpha = 0.9;
            brush(g, curve([x, y], [x - b * 0.3, y - h * 0.6], [x + b, y - h]), mix(0.6, 4, q), mix(0.4, 2, q));
            if (L > 1) for (let k = 0; k < 2; k++) { const z = 0.2 + o() * 0.4, d = o() < 0.5 ? -1 : 1, l = h * 0.26; brush(g, curve([x, y - h * z], [x + d * l * 0.4, y - h * z - l * 0.7], [x + d * l * 0.8, y - h * z - l * 0.6]), 1, 0.4, mix(2, 11, q)); }
            F.push([x + b, y - h, R, o() * 6, strongest(x, y, L)]);
          }
          for (let i = 0; i < n * 4; i++) { const x = beyond(o()), y = H * mix(y0, y1, o()), h = H * mix(0.012, 0.2, Math.pow(q, 1.4)) * (0.5 + o() * 0.7); g.globalAlpha = 0.55; brush(g, curve([x, y], [x, y - h * 0.6], [x + (o() - 0.5) * h * 0.6, y - h]), mix(0.7, 4, q), 0.3); }
        }
        p.press(p.spec.leaf, mix(0.55, 1.05, q), box(p));
        pal.forEach(`, 'meadow');
  scenes = swap(scenes, `        p.pine(g, x, H * 0.462, h, r, 0);
      }
`, `        p.pine(g, x, H * 0.462, h, r, 0);
      }
      if (LWIDE) { const o = rng(611); for (let i = 0; i < 46; i++) p.pine(g, beyond(o()), H * 0.462, H * (0.035 + o() * 0.045), o, 0); }
`, 'far shore');
  scenes = swap(scenes, 'p.ridge({ cx: W * 0.5, w: W * 0.8, h: 14,', 'if (LWIDE) for (const cx of [-700, 1700]) p.ridge({ cx, w: W * 0.8, h: 14, base: H * 0.47, seed: 2, tone: 0.5, pig: P.slate, pig2: P.slate, sharp: 0.1, mist: 0.5 });\n      p.ridge({ cx: W * 0.5, w: W * 0.8, h: 14,', 'far shore');
  // The bridge goes on both ways, and its rain falls on the page itself.
  scenes = swap(scenes, 'for (let x = xa; x <= xb; x += 12) B.push(x);\n      g.globalAlpha = 1;\n      for (let k = 0; k < 6; k++) {', 'const ka = LWIDE ? -5 : 0, kb = LWIDE ? 11 : 6, xl = LWIDE ? xa - 1110 : xa, xr = LWIDE ? xb + 1110 : xb;\n      for (let x = xl; x <= xr; x += 12) B.push(x);\n      g.globalAlpha = 1;\n      for (let k = ka; k < kb; k++) {', 'bridge');
  scenes = swap(scenes, `      p.press(P.sumi, 0.7, box(p));
      const band = `, `      if (LWIDE) { const o = rng(77); for (let k = ka; k < kb; k++) if (k < 0 || k > 5) for (let j = 0; j < 8; j++) { const x = mix(xa, xb, (k + 0.5) / 6), yy = yb + 116 + j * 15; g.globalAlpha = 0.5 * (1 - j / 8); g.lineWidth = 6; g.beginPath(); g.moveTo(x - 32 + o() * 10, yy); g.lineTo(x + 30 - o() * 10, yy); g.stroke(); } }
      globalThis.DOORS.push({ kind: "bridge", posts: Array.from({ length: 6 }, (_, k) => mix(xa, xb, (k + 0.5) / 6)).map((x) => [x, deck(x)]), yb, xa, xb, deck: Array.from({ length: 25 }, (_, i) => mix(mix(xa, xb, 2.5 / 6), mix(xa, xb, 3.5 / 6), i / 24)).map((x) => [x, deck(x)]) });
      p.press(P.sumi, 0.7, box(p));
      const band = `, 'bridge light');
  scenes = swap(scenes, 'for (let x = xa; x < xb; x += 74) {', 'for (let x = LWIDE ? xa - 74 * 15 : xa; x < xr; x += 74) {', 'bridge rail');
  scenes = swap(scenes, 'for (let i = 0; i < n * w; i++) {\n          const x = r() * W * 1.3', 'for (let i = 0; i < (LWIDE ? 0 : n * w); i++) {\n          const x = r() * W * 1.3', 'rain');
  // The avenue one gate at a time, each on nothing, so the page can walk between them.
  scenes = swap(scenes, 'for (let i = n - 1; i >= 0; i--) {\n        r = own(p, 100 + i);', 'const only = globalThis.LENS.layer;\n      if (only === "sky") return p;\n      if (only !== undefined) p.buf.fill(globalThis.LENS.bg);\n      for (let i = n - 1; i >= 0; i--) {\n        if (only !== undefined && i !== only) continue;\n        r = own(p, 100 + i);', 'avenue');
  // More cedars, further out from the avenue.
  scenes = swap(scenes, '        g.globalAlpha = 1;\n        const c = at(Math.max(-0.6, i - 1));', `        if (LWIDE) { r = rng(700 + i); for (const o of [2.1, 2.7, 3.4, 4.2, 5.1, 6.1]) for (const sd of [-1, 1]) { const x = a.x + sd * a.s * W * o * 0.5; if (x > -1100 && x < 2100) cedar(x + (r() - 0.5) * 60 * a.s, a.y + 4, H * 1.1 * a.s * (0.85 + r() * 0.3), 86 * a.s, mix(0.4, 1.05, q)); } r = own(p, 300 + i); }
        g.globalAlpha = 1;
        const c = at(Math.max(-0.6, i - 1));`, 'avenue');
  // What moves on the page has to know where the painted things are.
  scenes = swap(scenes, 'flow(p, pts);\n      const N = 8 + ((r() * 4) | 0),', 'globalThis.DOORS.push({ kind: "river", line: pts.filter((_, i) => i % 5 === 0).map((q) => q.map((v) => Math.round(v * 10) / 10)) });\n      flow(p, pts);\n      const N = 8 + ((r() * 4) | 0),', 'river');
  scenes = swap(scenes, '      for (let i = 0; i < n; i++) {\n        const t = r(),\n          [x, y] = pos(t),', '      globalThis.DOORS.push({ kind: "path", line: Array.from({ length: 33 }, (_, i) => pos(i / 32).map(Math.round)) });\n      for (let i = 0; i < n; i++) {\n        const t = r(),\n          [x, y] = pos(t),', 'flock');
  // Where the ways in are.
  scenes = swap(scenes, 'function gateIn(p, x, y, h, tone) {', 'function gateIn(p, x, y, h, tone) {\n    globalThis.DOORS.push({ kind: "gate", x, y, h });', 'gate');
  scenes = swap(scenes, '// paper lanterns set on the water', '// paper lanterns set on the water\n        globalThis.DOORS.push({ kind: "lantern", x, y, h: R });', 'lanterns');
  scenes = swap(scenes, '    const p = new Painting(spec);', '    globalThis.DOORS.push({ kind: "moon", x: spec.moon.x * W, y: spec.moon.y * H, h: spec.moon.r * W });\n    const p = new Painting(spec);', 'moon');
  // A walker in step: feet and staff go with it. Standing, they are as the brush has them.
  scenes = swap(scenes, 'brush(g, [pt(-0.08, 0.1), pt(-0.1, 0)], h * 0.07, h * 0.05);\n    brush(g, [pt(0.08, 0.1), pt(0.11, 0)], h * 0.07, h * 0.05);', `const go = globalThis.STEP, foot = (a, x) => (go === undefined ? [pt(x < 0 ? -0.08 : 0.08, 0.1), pt(x, 0)] : [pt(0.02 * Math.sin(a), 0.12), pt(0.01 + 0.15 * Math.sin(a), Math.max(0, Math.cos(a)) * 0.05)]);
    brush(g, foot(go, -0.1), h * 0.07, h * 0.05);
    brush(g, foot(go + Math.PI, 0.11), h * 0.07, h * 0.05);`, 'feet');
  scenes = swap(scenes, 'brush(g, [pt(0.29, 0.92), pt(0.25, 0)], h * 0.028, h * 0.024);', 'brush(g, [pt(0.29, 0.92), pt(go === undefined ? 0.25 : 0.27 + 0.07 * Math.sin(go), 0)], h * 0.028, h * 0.024);', 'staff');
  scenes = swap(scenes, 'function pilgrim(p, x, y, h, dir = 1) {', 'function pilgrim(p, x, y, h, dir = 1) {\n    globalThis.DOORS.push({ kind: "walker", x, y, h, dir });\n    if (globalThis.LENS.alone) { p.at = [x, y - h * 0.85, h * 0.5]; return; }', 'walker');

  marks = redo(marks, '  function pool(p, pig, a, b) {', '\n  }\n', POOL, 'marks pool');

  compose = redo(compose, '  function mirror(p, y0, a, pig) {', '\n  }\n', MIRROR, 'mirror');
  // Past the edges of the page the night has stars too.
  compose = swap(compose, '    if (meteors)\n', `    if (globalThis.LENS.still) {
      const o = rng(4242);
      for (let i = 0; i < 900 * a; i++) {
        const x = -900 + o() * 2800, y = -1500 + Math.pow(o(), 0.8) * 2040, R = 0.5 + o() * o() * o() * 2.6, shine = 0.35 + o() * 0.6;
        if (x < 0 || x > W || y < 0) dot(p, x, y, R, shine, [0.99, 0.97, 0.9]);
      }
    }
    if (meteors)
`, 'stars');

  const files = { engine, compose, scenes, dress, marks };
  for (const f in files) {
    for (const [a, b] of LOOPS) files[f] = files[f].replace(a, b);
    // Wrapped, so each file can keep its own names, and the lens is read once.
    files[f] = files[f].replace(/^const (Emaki|Compose|Scenes|Dress|Marks) = \(\(\) => \{/m, (s, n) => `const ${n} = (() => {\n${LENS}`);
  }
  return ['engine', 'compose', 'scenes', 'dress', 'marks'].map((f) => files[f]).join('\n');
}
