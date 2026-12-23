/* Draw a walk: what a drawn line means. A sheet is 1000 by 1500, and a stroke is a
 * list of [x, y] on it. DOM-free, so js/draw-core.test.js runs it under node and
 * js/draw-worker.js runs it beside the brush.
 */
(function (root) {
  'use strict';
  var W = 1000, H = 1500, SKY = 0.34;

  function box(s) {
    var b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
    s.forEach(function (p) {
      b.x0 = Math.min(b.x0, p[0]); b.x1 = Math.max(b.x1, p[0]);
      b.y0 = Math.min(b.y0, p[1]); b.y1 = Math.max(b.y1, p[1]);
    });
    b.w = b.x1 - b.x0; b.h = b.y1 - b.y0; b.cx = (b.x0 + b.x1) / 2; b.cy = (b.y0 + b.y1) / 2;
    return b;
  }
  function lengthOf(s) {
    var n = 0;
    for (var i = 1; i < s.length; i++) n += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
    return n;
  }
  // n points at even steps along the line.
  function resample(s, n) {
    var total = lengthOf(s), out = [s[0].slice(0, 2)], step = total / (n - 1), at = 0, i = 1;
    if (!total) return Array.from({ length: n }, function () { return s[0].slice(0, 2); });
    while (out.length < n - 1) {
      var want = step * out.length, d = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
      if (at + d < want && i < s.length - 1) { at += d; i++; continue; }
      var t = d ? Math.min(1, (want - at) / d) : 0;
      out.push([s[i - 1][0] + (s[i][0] - s[i - 1][0]) * t, s[i - 1][1] + (s[i][1] - s[i - 1][1]) * t]);
    }
    out.push(s[s.length - 1].slice(0, 2));
    return out;
  }
  // A hand trembles more than a walk does. The ends stay where they were put.
  function smooth(s, times) {
    for (var k = 0; k < times; k++)
      s = s.map(function (p, i) { return i && i < s.length - 1 ? [0, 1].map(function (j) { return (s[i - 1][j] + 2 * p[j] + s[i + 1][j]) / 4; }) : p; });
    return s;
  }

  function kindOf(s) {
    var b = box(s), len = lengthOf(s);
    if (len < 36 || Math.max(b.w, b.h) < 26) return b.cy < H * SKY ? 'birds' : 'tree';
    var gap = Math.hypot(s[0][0] - s[s.length - 1][0], s[0][1] - s[s.length - 1][1]);
    if (gap < len * 0.2 && Math.min(b.w, b.h) > 34) return b.cy < H * SKY ? 'moon' : 'lake';
    return b.h > b.w * 1.25 ? 'river' : 'ridge';
  }

  // The top of the ground under a line drawn across: height at every x, falling away past its two ends.
  function crest(s) {
    var p = smooth(resample(s, 240), 3), b = box(p), tops = {}, x;
    p.forEach(function (q, i) {
      if (!i) return;
      var a = p[i - 1], n = Math.max(1, Math.ceil(Math.abs(q[0] - a[0])));
      for (var k = 0; k <= n; k++) {
        var X = Math.round(a[0] + ((q[0] - a[0]) * k) / n), Y = a[1] + ((q[1] - a[1]) * k) / n;
        if (!(X in tops) || Y < tops[X]) tops[X] = Y;
      }
    });
    var from = Math.round(b.x0), to = Math.round(b.x1), base = Math.min(H + 60, b.y1 + Math.max(130, b.h * 0.45));
    var left = base - tops[from], right = base - tops[to];
    var reachL = 60 + left * 0.85, reachR = 60 + right * 0.85;
    return {
      base: base, x0: from - reachL, x1: to + reachR, high: base - b.y0,
      at: function (X) {
        X = Math.round(X);
        if (X < from) return left * Math.pow(Math.max(0, 1 - (from - X) / reachL), 1.25);
        if (X > to) return right * Math.pow(Math.max(0, 1 - (X - to) / reachR), 1.25);
        return base - tops[X];
      },
    };
  }

  // Water goes on: a river that ends low on the page runs off it, unless it has come to a lake.
  function runOut(s, lakes) {
    var L = s[0][1] > s[s.length - 1][1] ? s.slice().reverse() : s.slice(), e = L[L.length - 1];
    var home = lakes.some(function (l) { var b = box(l); return e[0] > b.x0 - 20 && e[0] < b.x1 + 20 && e[1] > b.y0 - 20 && e[1] < b.y1 + 20; });
    if (home || e[1] < H * 0.66) return L;
    var back = L[Math.max(0, L.length - 12)], lean = Math.max(-0.7, Math.min(0.7, (e[0] - back[0]) / Math.max(20, e[1] - back[1])));
    for (var y = e[1] + 20, x = e[0]; y < H + 40; y += 20) { x += lean * 20; lean *= 0.94; L.push([x, y]); }
    return L;
  }

  // How far down the page a thing stands, so nearer things are painted over farther ones.
  function depth(kind, s) { return kind === 'ridge' ? crest(s).base : box(s).y1; }

  // Where the clock stops in winter is where it goes on in summer, south of the line.
  function isSouth(year) {
    var jan = new Date(year, 0, 1).getTimezoneOffset(), jul = new Date(year, 6, 1).getTimezoneOffset();
    return jan < jul;
  }
  // The season and the sun for a date and clock, near enough for a sky. No place is asked for.
  function when(date, south) {
    var doy = Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 0)) / 864e5);
    if (south) doy = ((doy + 182) % 365) + 1;
    var summer = -Math.cos(((doy + 10) / 365) * 2 * Math.PI), half = 6 + 1.5 * summer, noon = 12.3;
    var t = date.getHours() + date.getMinutes() / 60, off = Math.abs(t - noon), top = 50 + 22 * summer;
    var sun = off <= half ? top * Math.cos((off / half) * (Math.PI / 2)) : -24 * Math.min(1, (off - half) / 2.4);
    return { doy: doy, sun: Math.round(sun * 10) / 10, temp: Math.round(12 + 13 * summer) };
  }

  var NAME = {
    ridge: ['a mountain', 'mountains'], lake: ['a lake', 'lakes'], river: ['a river', 'rivers'],
    tree: ['a pine', 'pines'], birds: ['a flock of birds', 'flocks of birds'], moon: ['the moon where you put it', 'the moon where you put it'],
  };
  var WORDS = ['', '', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  function describe(kinds) {
    if (!kinds.length) return 'A blank sheet of paper to draw on';
    var parts = Object.keys(NAME).map(function (k) {
      var n = kinds.filter(function (x) { return x === k; }).length;
      if (!n) return null;
      return n === 1 || k === 'moon' ? NAME[k][0] : (WORDS[n] || 'many') + ' ' + NAME[k][1];
    }).filter(Boolean);
    var last = parts.pop();
    return 'An ink painting with ' + (parts.length ? parts.join(', ') + ' and ' : '') + last + ', and a walker in a red hat';
  }

  // One thing at a time, and only what has not been tried.
  var HINTS = [
    ['lake', 'A loop holds water.'], ['ridge', 'A line across is a mountain.'], ['river', 'A line coming down is a river.'],
    ['moon', 'A loop in the sky is the moon.'], ['tree', 'A tap is a pine.'], ['birds', 'A tap in the sky is a flock.'],
  ];
  function hint(kinds) {
    var next = HINTS.filter(function (h) { return kinds.indexOf(h[0]) < 0; })[0];
    return next ? next[1] : 'Every line you add is one more walk.';
  }

  // A walk for whoever would rather not draw, or cannot. Each kind once, then any.
  function invent(kinds, r) {
    var order = ['ridge', 'lake', 'tree', 'moon', 'river', 'birds'];
    var kind = order.filter(function (k) { return kinds.indexOf(k) < 0; })[0] || ['ridge', 'lake', 'tree'][Math.floor(r() * 3)];
    var i, out = [], x = 200 + r() * 600, y;
    if (kind === 'tree') return [[120 + r() * 760, 820 + r() * 420]];
    if (kind === 'birds') return [[250 + r() * 500, 260 + r() * 170]];
    if (kind === 'moon' || kind === 'lake') {
      var R = kind === 'moon' ? 70 + r() * 40 : 150 + r() * 110, flat = kind === 'moon' ? 1 : 0.36, a = r() * 6;
      if (kind === 'lake') x = 320 + r() * 360;
      y = kind === 'moon' ? 200 + r() * 130 : 1010 + r() * 170;
      for (i = 0; i <= 60; i++) { var t = (i / 60) * 6.283, q = kind === 'moon' ? 1 : 1 + 0.12 * Math.sin(3 * t + a) + 0.06 * Math.sin(5 * t); out.push([x + Math.cos(t) * R * q, y + Math.sin(t) * R * q * flat]); }
      return out;
    }
    if (kind === 'river') {
      for (i = 0; i <= 60; i++) out.push([x + Math.sin(i / 9 + r() * 0.05) * (20 + i * 1.6), 760 + i * 11]);
      return out;
    }
    var peak = 0.3 + r() * 0.4, tall = 220 + r() * 160, foot = 760 + r() * 130, seed = r() * 9;
    for (i = 0; i <= 80; i++) {
      var u = i / 80, e = u < peak ? u / peak : (1 - u) / (1 - peak);
      out.push([130 + u * 740, foot - tall * Math.pow(e, 1.3) + Math.sin(u * 19 + seed) * 20 * e + Math.sin(u * 43 + seed) * 9]);
    }
    return out;
  }

  var api = { W: W, H: H, box: box, lengthOf: lengthOf, resample: resample, smooth: smooth, kindOf: kindOf, crest: crest, runOut: runOut, depth: depth, when: when, isSouth: isSouth, describe: describe, hint: hint, invent: invent };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DrawCore = api;
})(typeof self !== 'undefined' ? self : this);
