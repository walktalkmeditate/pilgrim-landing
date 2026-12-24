/* The night of lanterns: on the night of the full moon the painting on /moon goes dark, and
 * whoever is there can set one paper lantern on its water. js/moon-page.js loads this on that
 * night alone. Everyone sees the same lanterns in the same places, because where one has drifted
 * to follows from where it was set down and how long ago. Nothing else about it is known.
 */
(function () {
  'use strict';
  var C = window.MoonCore, W = 1000, H = 1500, ROUND = 2700, FALL = 1600, DUSK = 5000, FRAME = 40;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');

  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function glow(g, x, y, r, color, much) {
    var f = g.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, 'rgba(' + color + ',' + much + ')'); f.addColorStop(0.35, 'rgba(' + color + ',' + much * 0.36 + ')'); f.addColorStop(1, 'rgba(' + color + ',0)');
    g.fillStyle = f; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function smooth(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }

  /* The same painting after dark: indigo laid over it, and the moon left as bright as paper. */
  function darken(picture, plan) {
    var c = canvas(W, H), g = c.getContext('2d'), m = { x: plan.moon.x * W, y: plan.moon.y * H, r: plan.moon.r * W }, water = plan.water;
    g.drawImage(picture, 0, 0, W, H);
    var night = g.createLinearGradient(0, 0, 0, H);
    night.addColorStop(0, '#1B2542'); night.addColorStop(0.45, '#36456B'); night.addColorStop(0.75, '#2C3A60'); night.addColorStop(1, '#141B33');
    g.globalCompositeOperation = 'multiply'; g.fillStyle = night; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'screen';
    glow(g, m.x, m.y, m.r * 8, '196, 206, 236', 0.3); glow(g, m.x, m.y, m.r * 2.6, '255, 240, 212', 0.5);
    g.save(); g.beginPath(); g.arc(m.x, m.y, m.r, 0, 7); g.clip();
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 0.6; g.drawImage(picture, 0, 0, W, H);
    g.globalAlpha = 0.62; g.fillStyle = '#FFF4DC'; g.fillRect(m.x - m.r, m.y - m.r, 2 * m.r, 2 * m.r); g.restore();
    if (water.kind !== 'river') { g.save(); g.globalCompositeOperation = 'screen'; g.translate(water.x, water.y); g.scale(1, water.tilt); glow(g, 0, 0, Math.min(700, water.wide / 2), '126, 146, 196', 0.34); g.restore(); }
    return c;
  }

  // One lantern, lit, drawn once: the light it throws, then its paper, then what the water gives back.
  function lit() {
    var light = canvas(240, 240), paper = canvas(64, 84), back = canvas(48, 120), g = light.getContext('2d');
    glow(g, 120, 120, 120, '255, 178, 84', 0.62);
    g = paper.getContext('2d'); g.scale(2, 2);
    var f = g.createRadialGradient(16, 22, 1, 16, 20, 19);
    f.addColorStop(0, '#FFFBE6'); f.addColorStop(0.4, '#FFDE92'); f.addColorStop(1, '#E88A34');
    g.fillStyle = f; g.beginPath(); g.moveTo(6.5, 5); g.lineTo(25.5, 5); g.lineTo(26.5, 34); g.lineTo(5.5, 34); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(88, 38, 16, 0.75)'; g.lineWidth = 1.1; g.stroke();
    g.globalAlpha = 0.45; g.beginPath(); g.moveTo(16, 5); g.lineTo(16, 34); g.stroke(); g.globalAlpha = 1;
    g.fillStyle = '#2A1710'; g.fillRect(2, 34, 28, 3.4);
    g = back.getContext('2d');
    f = g.createLinearGradient(0, 0, 0, 120); f.addColorStop(0, 'rgba(255, 190, 98, 0.62)'); f.addColorStop(1, 'rgba(255, 160, 70, 0)');
    g.fillStyle = f;
    for (var y = 0; y < 120; y += 7) { var w = 30 - y * 0.12 + 7 * Math.sin(y * 1.7); g.fillRect(24 - w / 2 + 3 * Math.sin(y * 0.9), y, w, 4.4); }
    return { light: light, paper: paper, back: back };
  }

  /* on: the canvas over the painting. days: how many notes this moon has, one lantern each. */
  function night(on, picture, plan, days) {
    var g = on.getContext('2d'), dark = darken(picture, plan), art = lit(), float = C.afloat(plan.water), river = plan.water.kind === 'river';
    var list = [], began = 0, last = 0, over = false, moon = { x: plan.moon.x * W, r: plan.moon.r * W };
    // The walker carries one too, on the staff.
    var hand = plan.walker !== null && picture.ground ? { x: plan.walker + 27, y: picture.ground[Math.round(plan.walker / 20)] - 58 } : null;
    function any(i, n) { var v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); }
    on.width = W; on.height = H;

    // Around the lake in three quarters of an hour, drawing a little closer to each other; down a river, and again from its top.
    function drift(l, sec) {
      var age = Math.max(0, sec - l.at);
      if (still.matches) return [l.u, l.v, 1];
      if (river) { var v = ((l.v + 1) / 2 + age / ROUND) % 1; return [l.u, v * 2 - 1, smooth(Math.min(v, 1 - v) * 12 + (age < 60 ? 1 : 0))]; }
      var r = Math.hypot(l.u, l.v), a = Math.atan2(l.v, l.u) + (age / ROUND) * 2 * Math.PI, near = 0.86 + 0.14 * Math.exp(-age / 900);
      return [Math.cos(a) * r * near, Math.sin(a) * r * near, 1];
    }
    function add(l) { l.i = list.length + 1; list.push(l); return l; }
    for (var d = 0; d < days; d++) { var turn = d * 2.39996, out = Math.sqrt((d + 0.6) / days) * 0.92; add({ u: Math.cos(turn) * out, v: Math.sin(turn) * out, at: 0, day: true, from: DUSK * 0.55 + d * 420 }); }

    function draw(ms) {
      var sec = Date.now() / 1000, t = ms / 1000, dusk = still.matches ? 1 : smooth((ms - began) / DUSK);
      g.clearRect(0, 0, W, H);
      g.globalAlpha = dusk; g.drawImage(dark, 0, 0);
      // The moon on the water, broken by it.
      g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      for (var j = 0; j < 34; j++) {
        var v = -0.98 + (j / 33) * 1.96, p = float.at(0, v), edge = [float.at(-1, v).x, float.at(1, v).x], slow = t * (0.35 + 0.4 * any(j, 1)) + any(j, 2) * 6;
        var half = moon.r * (0.16 + 0.34 * (j / 33)) * (0.5 + 0.5 * Math.abs(Math.sin(slow))), cx = river ? p.x : moon.x + Math.sin(slow * 0.8 + j) * moon.r * 0.16;
        var a = Math.max(edge[0], cx - half), b = Math.min(edge[1], cx + half);
        if (b - a < 3) continue;
        g.globalAlpha = dusk * (0.12 + 0.3 * any(j + Math.floor(slow / 6.283) * 40, 3)); g.strokeStyle = '#FFF0D2'; g.lineWidth = 2.2;
        g.beginPath(); g.moveTo(a, p.y); g.lineTo(b, p.y); g.stroke();
      }
      var shown = list.map(function (l) {
        var w = drift(l, sec), p = float.at(w[0], w[1]), age = still.matches ? FALL : ms - began - l.from, down = smooth(age / FALL);
        return { l: l, p: p, age: age, down: down, on: down * w[2] * (l.gone ? Math.max(0, 1 - (ms - l.gone) / 900) : 1), y: p.y + (l.day ? 0 : -46 * p.s * (1 - down)) + Math.sin(t * 0.9 + l.i * 1.7) * 1.3, x: p.x + Math.sin(t * 0.31 + l.i) * 2 };
      }).filter(function (s) { return s.age > 0 && s.on > 0; }).sort(function (a, b) { return a.p.y - b.p.y; });
      // A few light the water up; hundreds are smaller, and do not burn it white.
      var crowd = Math.max(0.5, Math.min(1, Math.sqrt(45 / shown.length))), share = Math.max(0.16, Math.min(1, 2.6 / Math.sqrt(shown.length)));
      g.globalCompositeOperation = 'screen';
      shown.forEach(function (s) {
        var k = s.p.s * crowd, breath = 0.9 + 0.1 * Math.sin(t * 2.3 + s.l.i * 2.1) * Math.sin(t * 1.1 + s.l.i), bloom = s.l.day ? 0 : Math.max(0, 1 - Math.abs(s.age - FALL * 1.2) / 1500);
        var r = (92 + 60 * bloom) * k;
        g.globalAlpha = s.on * breath * Math.min(0.9, 0.72 * share + 0.4 * bloom); g.drawImage(art.light, s.x - r, s.y - 14 * k - r * 0.86, 2 * r, r * 1.72);
        g.globalAlpha = s.on * s.down * breath * 0.8; g.drawImage(art.back, s.x - 13 * k + Math.sin(t * 1.4 + s.l.i) * 1.5, s.p.y + 3, 26 * k, 48 * k);
        // Rings, where it touches the water.
        if (!s.l.day && s.age > FALL * 0.8 && s.age < FALL * 0.8 + 3600) [0, 700].forEach(function (late) {
          var o = (s.age - FALL * 0.8 - late) / 2900;
          if (o <= 0 || o >= 1) return;
          g.globalAlpha = 0.5 * (1 - o); g.strokeStyle = '#FFDCA6'; g.lineWidth = 1.8;
          g.beginPath(); g.ellipse(s.p.x, s.p.y + 2, (16 + 70 * o) * k, (5 + 19 * o) * k, 0, 0, 7); g.stroke();
        });
      });
      if (hand) { g.globalAlpha = dusk * (0.62 + 0.06 * Math.sin(t * 1.9)); g.drawImage(art.light, hand.x - 120, hand.y - 105, 240, 240); }
      g.globalCompositeOperation = 'source-over';
      if (hand) { g.globalAlpha = dusk; g.drawImage(art.paper, hand.x - 9 + Math.sin(t * 1.3) * 0.8, hand.y - 6, 18, 24); }
      shown.forEach(function (s) {
        var k = s.p.s * crowd, h = 38 * k, w = 29 * k;
        g.globalAlpha = Math.min(1, s.on * 1.4); g.drawImage(art.paper, s.x - w / 2, s.y - h + 3 * k, w, h);
        // Your own has a red band, so you can find it again.
        if (s.l.own) { g.fillStyle = '#B3271E'; g.fillRect(s.x - 9.4 * k, s.y - 13 * k, 18.8 * k, 4.6 * k); }
      });
      g.globalAlpha = 1;
    }
    function step(ms) {
      if (over) return;
      began = began || ms;
      if (ms - last >= FRAME) { last = ms; draw(ms); }
      if (!still.matches) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);

    return {
      // fresh lanterns are lowered onto the water; the others were there before.
      set: function (u, v, at, own, fresh) {
        var l = add({ u: u, v: v, at: at, own: own, from: fresh ? Math.max(0, performance.now() - (began || performance.now())) : DUSK * 0.6 + any(list.length, 5) * 2600 });
        if (!fresh) l.day = true;
        if (still.matches) requestAnimationFrame(draw);
        return l;
      },
      lift: function (l) { l.gone = performance.now(); if (still.matches) { list.splice(list.indexOf(l), 1); requestAnimationFrame(draw); } },
      from: function (x, y) { return float.from(x * W, y * H); },
      picture: function () { return on; },
      end: function () { over = true; },
    };
  }
  window.Lanterns = { night: night };
})();
