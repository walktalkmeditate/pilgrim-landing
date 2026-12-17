(function (root) {
  'use strict';

  /* A tea bowl, broken, and how it mends: the 404's (js/kintsugi-view.js).

     A broken link is a real break, so the 404 shows one: a bowl in pieces
     that draw together, red lacquer along the cracks, gold dust settling,
     the seams gold. The cracks come from the broken address, so every
     broken link mends its own way, and the same one always the same way.

     Two or three cracks run from above the rim to below the foot, never
     crossing; the pieces are the spaces between them. A hairline branches
     off one crack without parting the bowl, and a chip is missing from the
     front rim, to be filled with gold. Pure: the view draws what this
     returns. The box is 240 by 180; the bowl's mouth is an ellipse. */

  var BOX = { w: 240, h: 180 };
  var EDGE = 20; // the outer pieces reach this far past the box
  var MOUTH = { cx: 120, cy: 46, rx: 94, ry: 14 };
  var JAG = 5;   // how far a crack strays from its course, at most
  var LEVELS = [20, 32, 42, 54, 66, 78, 90, 102, 114, 126, 138, 152, 162];

  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  /* mulberry32: small, fast, and the same everywhere. */
  function random(seed) {
    var a = seed;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function round(p) { return [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]; }

  function cubic(p0, p1, p2, p3, n, out) {
    for (var i = 1; i <= n; i++) {
      var t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
      out.push([a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]]);
    }
  }

  function inside(poly, x, y) {
    var hit = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var a = poly[i], b = poly[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit;
    }
    return hit;
  }

  /* The bowl, side on: the back of the rim over the mouth, walls swelling
     and turning in to a narrow foot ring. `outline` is the same shape as
     points; `specks`, the iron in its glaze, are the same in every bowl. */
  var BOWL = (function () {
    var m = MOUTH, out = [];
    for (var i = 0; i <= 32; i++) {
      var a = Math.PI + Math.PI * i / 32;
      out.push([m.cx + m.rx * Math.cos(a), m.cy + m.ry * Math.sin(a)]);
    }
    cubic([214, 46], [214, 100], [196, 134], [156, 140], 16, out);
    out.push([152, 141], [151, 153], [89, 153], [88, 141], [84, 140]);
    cubic([84, 140], [44, 134], [26, 100], [26, 46], 16, out);
    out.pop();
    var r = random(hash('iron in the glaze')), specks = [];
    while (specks.length < 42) {
      var x = 30 + r() * 180, y = 34 + r() * 116, size = 0.3 + r() * r() * 0.9;
      if (inside(out, x, y) && y < 139) specks.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10, Math.round(size * 100) / 100]);
    }
    return {
      d: 'M26 46A94 14 0 0 1 214 46C214 100 196 134 156 140L152 141L151 153L89 153L88 141L84 140C44 134 26 100 26 46Z',
      foot: 'M84 140L156 140L152 141L151 153L89 153L88 141Z',
      outline: out, mouth: m, top: m.cy - m.ry, bottom: 153, specks: specks
    };
  })();

  function bowl() { return BOWL; }

  /* Where a level crosses the outline: its leftmost and rightmost. */
  function spanAt(poly, y) {
    var lo = Infinity, hi = -Infinity;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var a = poly[i], b = poly[j];
      if ((a[1] > y) !== (b[1] > y)) {
        var x = (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0];
        lo = Math.min(lo, x); hi = Math.max(hi, x);
      }
    }
    return [lo, hi];
  }

  /* A crack's x at a level (cracks only ever go down). */
  function xAt(line, y) {
    if (y <= line[0][1]) return line[0][0];
    for (var i = 1; i < line.length; i++) {
      if (y <= line[i][1]) {
        var a = line[i - 1], b = line[i];
        return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]);
      }
    }
    return line[line.length - 1][0];
  }

  function distance(line, p) {
    var best = Infinity;
    for (var i = 1; i < line.length; i++) {
      var a = line[i - 1], b = line[i], dx = b[0] - a[0], dy = b[1] - a[1];
      var t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      best = Math.min(best, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy));
    }
    return best;
  }

  /* n places across lo..hi, in order, each at least `gap` from the next. */
  function spaced(r, n, lo, hi, gap) {
    var slot = (hi - lo) / n, out = [];
    for (var i = 0; i < n; i++) out.push(lo + slot * (i + 0.5) + (r() - 0.5) * Math.max(0, slot - gap));
    return out;
  }

  /* A crack from `top` on the rim's level to `bottom` at the foot, jagged
     but never more than JAG off its course, so neighbors (at least 18
     apart everywhere) cannot meet. */
  function crack(r, top, bottom) {
    var w = 0, pts = [];
    LEVELS.forEach(function (y, i) {
      var t = Math.max(0, Math.min(1, (y - 32) / 120));
      w = Math.max(-JAG, Math.min(JAG, w * 0.5 + (r() - 0.5) * JAG * (r() < 0.25 ? 3 : 1.6)));
      var yy = i === 0 || i === LEVELS.length - 1 ? y : y + (r() - 0.5) * 4;
      pts.push([top + (bottom - top) * t + w, yy]);
    });
    pts.unshift([pts[0][0], -EDGE]);
    pts.push([pts[pts.length - 1][0], BOX.h + EDGE]);
    return pts.map(round);
  }

  /* A hairline off crack j: down and away, short, inside the wall and
     clear of every other crack. Its first steps may still be near its own
     crack; only points clear of all of them are kept. A few tries, the
     first that runs far enough. */
  function hairline(r, cracks) {
    for (var attempt = 0; attempt < 12; attempt++) {
      var j = Math.floor(r() * cracks.length), y = Math.round((72 + r() * 40) * 10) / 10, x = xAt(cracks[j], y);
      var dir = r() < 0.5 ? -1 : 1, ang = (18 + r() * 24) * Math.PI / 180;
      var target = 18 + r() * 16, len = 0, pts = [[x, y]];
      while (len < target) {
        ang = Math.max(0.2, Math.min(0.85, ang + (r() - 0.5) * 0.5));
        var step = 5 + r() * 2;
        x += dir * Math.cos(ang) * step; y += Math.sin(ang) * step; len += step;
        if (!inside(BOWL.outline, x, y)) break;
        var p = [x, y];
        var others = cracks.every(function (c, i) { return i === j || distance(c, p) >= 4.5; });
        if (others && distance(cracks[j], p) >= 4.5) pts.push(p);
        else if (pts.length > 1 || !others) break;
      }
      var run = 0;
      for (var i = 1; i < pts.length; i++) run += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (pts.length >= 3 && run >= 16 && run <= 44) return pts.map(round);
    }
    return null;
  }

  function rimAt(x) {
    var u = (x - MOUTH.cx) / MOUTH.rx;
    return MOUTH.cy + MOUTH.ry * Math.sqrt(Math.max(0, 1 - u * u));
  }

  /* A chip from the front rim, a fingernail's worth, clear of the cracks. */
  function chip(r, cracks) {
    var free = [];
    for (var x = 50; x <= 190; x += 2) {
      if (cracks.every(function (c) { return Math.abs(xAt(c, rimAt(x)) - x) >= 16; })) free.push(x);
    }
    var at = free.length ? free[Math.floor(r() * free.length)] : 120;
    var y = rimAt(at), w1 = 6 + r() * 3, w2 = 5 + r() * 3, d = 6 + r() * 3;
    return [[at - w1, rimAt(at - w1) - 2.5], [at + w2, rimAt(at + w2) - 2], [at + w2 * 0.5, y + d * 0.6], [at - 1, y + d], [at - w1 * 0.6, y + d * 0.5]].map(round);
  }

  /* Where the gold dust settles: on the seams, inside the bowl. */
  function dustOn(cracks, hair) {
    var out = [];
    cracks.forEach(function (c) {
      for (var y = BOWL.top + 2; y < BOWL.bottom; y += 9) {
        var p = [xAt(c, y), y];
        if (inside(BOWL.outline, p[0], p[1])) out.push(round(p));
      }
    });
    if (hair) hair.slice(1).forEach(function (p) { out.push(p); });
    var keep = Math.ceil(out.length / 40);
    return out.filter(function (_, i) { return i % keep === 0; });
  }

  function mend(key) {
    var r = random(hash(String(key)));
    var n = r() < 0.45 ? 3 : 2;
    var tops = spaced(r, n, 52, 188, 30), bottoms = spaced(r, n, 86, 154, 18);
    var cracks = tops.map(function (t, i) { return crack(r, t, bottoms[i]); });
    var left = [[-EDGE, -EDGE], [-EDGE, BOX.h + EDGE]], right = [[BOX.w + EDGE, -EDGE], [BOX.w + EDGE, BOX.h + EDGE]];
    var bounds = [left].concat(cracks, [right]);
    var wide = spanAt(BOWL.outline, 95);
    var shards = [];
    for (var i = 0; i <= n; i++) {
      var xl = i === 0 ? wide[0] : xAt(cracks[i - 1], 95), xr = i === n ? wide[1] : xAt(cracks[i], 95);
      var center = round([(xl + xr) / 2, 95]);
      var push = 9 + r() * 7, side = (center[0] - MOUTH.cx) / 90;
      var dx = i === 0 ? -push : i === n ? push : side * push + (r() - 0.5) * 4;
      var turn = i === 0 ? -1 : i === n ? 1 : (r() < 0.5 ? -1 : 1);
      shards.push({
        poly: bounds[i].concat(bounds[i + 1].slice().reverse()),
        center: center,
        dx: Math.round(dx * 10) / 10,
        dy: Math.round((4.5 + r() * 7) * 10) / 10,
        rot: Math.round(turn * (1.5 + r() * 5) * 10) / 10
      });
    }
    var hair = hairline(r, cracks);
    return { cracks: cracks, shards: shards, hairline: hair, chip: chip(r, cracks), dust: dustOn(cracks, hair) };
  }

  var api = { BOX: BOX, bowl: bowl, mend: mend, inside: inside, spanAt: spanAt, xAt: xAt, hash: hash };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.Kintsugi = api;
  }
})(this);
