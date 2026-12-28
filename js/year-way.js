/* Falling through the year: which painting is inside which, and exactly where. DOM-free, so the page
 * (js/year-fall.js), the bake (scripts/year-fall/) and node (js/year-way.test.js) all use the same.
 */
(function (root) {
  'use strict';
  const VIEW = 1500, WIDE = 2400;
  // What is on screen when you stand before a painting, in the painting's own measure. A narrow screen looks where the way in is.
  function view(m, aspect) {
    const h = Math.min(VIEW, WIDE / aspect), w = h * aspect, narrow = Math.min(1, Math.max(0, (1000 - w) / 300));
    return { cx: 500 + ((m.look || 500) - 500) * narrow, cy: VIEW - h / 2 - (VIEW - h) * 0.3, w: w, h: h };
  }
  // The next painting, standing in the way in, no larger than the way in, so that its edges are gone when you arrive.
  function inner(m, aspect) {
    const d = m.door, R = d.h, k = d.kind;
    const box = (cx, foot, w, h) => { const t = Math.min(h, w / aspect); return { cx: cx, cy: foot - t / 2, w: t * aspect, h: t }; };
    if (k === 'gate') return box(d.x, d.y - 0.105 * R, 0.56 * R, 0.57 * R);
    if (k === 'lantern') return box(d.x, d.y + 0.65 * R, 0.96 * R, 1.34 * R);
    if (k === 'bridge') return box(d.x, d.y, d.w, d.h);
    if (k === 'moon' || k === 'ripple') { const h = 1.66 * R / Math.hypot(aspect, 1); return { cx: d.x, cy: d.y, w: h * aspect, h: h }; }
    const h = Math.min(0.62 * R, 0.806 * R / aspect); return { cx: d.x, cy: d.y, w: h * aspect, h: h };
  }
  // Zoomed in by s, on the way to being inside. The way in comes to the middle of the view sooner than it would by itself.
  function sight(m, aspect, s) {
    const v = view(m, aspect), r = inner(m, aspect), S = v.h / r.h, k = Math.pow(Math.max(0, (1 / s - 1 / S) / (1 - 1 / S)), m.bend || 1.55);
    return { cx: r.cx + (v.cx - r.cx) * k, cy: r.cy + (v.cy - r.cy) * k, w: v.w / s, h: v.h / s, S: S };
  }
  // How far in you are, from 0 to 1, and how near that brings you. Down an avenue you walk; elsewhere you fall.
  const GAIT = 1.4;
  function near(m, aspect, t) { const S = sight(m, aspect, 1).S; return m.avenue ? 1 / (1 / S + (1 - 1 / S) * Math.pow(1 - t, GAIT)) : Math.pow(S, t); }
  function deep(m, aspect, s) { const S = sight(m, aspect, 1).S; if (s <= 1) return 0; return m.avenue ? 1 - Math.pow(Math.max(0, (1 / s - 1 / S) / (1 - 1 / S)), 1 / GAIT) : Math.log(s) / Math.log(S); }
  // What you see of a thing that stands at depth d on an avenue, when you are near by s to the last gate.
  function along(m, aspect, s, d) {
    const a = m.avenue, last = 1 + a.step * (a.gates - 1), v = view(m, aspect), c = sight(m, aspect, s), left = last / s, gone = last - left, D = d - gone;
    if (D <= 0.02) return null;
    const k = d / D, at = (i, ci, vi) => { const E = a.eye[i], side = left * ((ci - E) * s + E - vi); return E + (vi - E + side / D) / k; };
    return { cx: at(0, c.cx, v.cx), cy: at(1, c.cy, v.cy), w: v.w / k, h: v.h / k, s: k, d: D };
  }
  // ---- the walker, who goes ahead of you through the gates ----
  const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.min(1, Math.max(0, v)), ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const STEP = 1.1; // of the walker's own height
  const pace = (gone) => ({ f: 1 + Math.floor((gone / STEP) * 8) % 8, hop: Math.abs(Math.sin((gone / STEP) * TAU)) * 0.02 });
  // When they are gone from a painting.
  const leaves = (m) => { const w = m.walk || (m.avenue && m.avenue.walk); return w ? w[w.length - 1][0] : 0; };
  // Where the walker is in a painting, how tall, which way they face, and which of the nine drawings they are in.
  function stride(m, u) {
    const w = m.walk, s = m.stand;
    if (!w || u <= w[0][0]) return { x: s[0], y: s[1], h: s[2], dir: s[3], f: 0, hop: 0, seen: 1 };
    let i = 0; while (i < w.length - 2 && u > w[i + 1][0]) i++;
    const a = w[i], b = w[i + 1], e = clamp((u - a[0]) / (b[0] - a[0])), far = (p, q) => Math.hypot(q[1] - p[1], (q[2] - p[2]) * 1.6) / mix(p[3], q[3], 0.5);
    let gone = far(a, b) * e; for (let j = 0; j < i; j++) gone += far(w[j], w[j + 1]);
    const side = Math.abs(b[1] - a[1]) < 0.6 ? w[1][1] - w[0][1] : b[1] - a[1], out = w[w.length - 1][0], door = w[w.length - 2][0];
    return Object.assign({ x: mix(a[1], b[1], e), y: mix(a[2], b[2], e), h: mix(a[3], b[3], e), dir: side < 0 ? -1 : 1, seen: 1 - ease(mix(door, out, 0.25), out, u) }, pace(gone));
  }
  // On the avenue their walk is told in gates: how many they have passed when you are t of the way.
  function steps(m, t) { const w = m.avenue.walk; let i = 0; while (i < w.length - 2 && t > w[i + 1][0]) i++; return mix(w[i][1], w[i + 1][1], clamp((t - w[i][0]) / (w[i + 1][0] - w[i][0]))); }
  function climb(m, t) {
    const w = m.avenue.walk, out = w[w.length - 1][0], z = steps(m, t), d = 1 + z * m.avenue.step, go = t > w[0][0] && t < out;
    // The path bends a little; they start beside the middle of it, as they were painted.
    const x = m.avenue.eye[0] + 45 * Math.sin(z * 0.55) + (43.5 * (1 - ease(w[0][1], 1.8, z))) / d;
    return Object.assign({ z: z, d: d, x: x, y: m.avenue.eye[1] + 645 / d, h: 118 / d, dir: go ? 1 : m.stand[3], seen: 1 - ease(w[w.length - 2][0] + 0.02, out, t) }, go ? pace((z - w[0][1]) * 3.1) : { f: 0, hop: 0 });
  }

  // The month you are nearest, when you have come p months down.
  const landing = (p, n) => ((Math.round(p) % n) + n) % n;

  // Ways in that are a hole in the painting. Through the others the next one comes out over it.
  const HOLES = ['gate', 'lantern', 'bridge', 'flock'];
  const api = { view, inner, sight, near, deep, along, leaves, stride, steps, climb, landing, HOLES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.YearWay = api;
})(globalThis);
