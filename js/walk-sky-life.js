/* /walk — the opening's living sky, on one canvas: stars that breathe and
 * now and then fall, the water of the falls the duck watches, and the
 * season's drift (petals, fireflies, leaves). Rain, snow and fog stay in
 * css/walk.css. It runs only while the opening is on screen and the tab is
 * seen, and draws one still frame when motion is reduced. Loaded before
 * js/walk-opening.js.
 */
(function () {
  'use strict';

  var MAX_DPR = 2;
  var STAR_COUNT = 170;
  // Stars keep to the sky above the highest crest the far ridge can reach.
  var STAR_BAND = 0.44;
  var STAR_BEHIND_WORDS = 0.25;
  var MOTES = { petals: 18, leaves: 14, fireflies: 26 };
  var MOTE_COLOR = { petals: '#e8b9c4', leaves: '#b0643c', fireflies: '#ffd98a' };
  var STREAKS = 24;
  var SHOOT_EVERY = [9, 18];
  var SEED = 1213;
  var last = null;

  function rng(seed) {
    var s = seed >>> 0 || 1;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  function start(canvas, o) {
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return { resize: function () {}, set: function () {} };
    var R = rng(SEED);
    var life = o.life;
    var w = 0, h = 0, falls = null, clear = null;
    var stars = [], motes = [], streaks = [];
    var shooting = null, untilShoot = 4;
    var visible = true, raf = 0, then = 0, t0 = performance.now();
    var drawn = '', seeds = 0;

    // The same size always gives the same sky.
    function seed() {
      R = rng(SEED);
      seeds++;
      stars = [];
      motes = [];
      streaks = [];
      if (life.stars) {
        for (var i = 0; i < STAR_COUNT; i++) {
          var star = { x: R() * w, y: R() * h * STAR_BAND, r: R() * 1.2 + 0.3, p: R() * 6.28, s: 0.6 + R() * 1.4, dim: 1 };
          // Bright between the letters, a star reads as a speck on the words;
          // faint, it keeps the sky whole where the words fill a phone.
          if (clear && star.x > clear.left && star.x < clear.right && star.y > clear.top && star.y < clear.bottom) star.dim = STAR_BEHIND_WORDS;
          stars.push(star);
        }
      }
      var n = life.particles ? MOTES[life.particles] : 0;
      for (var j = 0; j < n; j++) motes.push({ x: R() * w, y: R() * h, v: 0.4 + R(), p: R() * 6.28 });
      if (falls) {
        for (var k = 0; k < STREAKS; k++) streaks.push({ dx: R(), y: R(), v: 0.9 + R() * 0.8, len: 0.06 + R() * 0.12, a: 0.35 + R() * 0.5 });
      }
    }

    function drawStars(t, still) {
      ctx.fillStyle = '#f4efe2';
      stars.forEach(function (s) {
        ctx.globalAlpha = s.dim * (still ? 0.7 : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.s + s.p)));
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, 6.283);
        ctx.fill();
      });
    }

    function drawShooting(dt) {
      untilShoot -= dt;
      if (untilShoot <= 0 && !shooting) {
        shooting = { x: w * (0.4 + R() * 0.5), y: h * STAR_BAND * (0.15 + R() * 0.45), l: 0 };
        untilShoot = SHOOT_EVERY[0] + R() * (SHOOT_EVERY[1] - SHOOT_EVERY[0]);
      }
      if (!shooting) return;
      shooting.l += dt * 2.2;
      ctx.globalAlpha = Math.max(0, Math.min(1, shooting.l) * (1 - Math.max(0, shooting.l - 1)));
      ctx.strokeStyle = '#fbf6ea';
      ctx.lineWidth = 1.2;
      var x = shooting.x - shooting.l * 160, y = shooting.y + shooting.l * 60;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 70, y - 26);
      ctx.stroke();
      if (shooting.l > 2) shooting = null;
    }

    function drawFalls(t, dt, still) {
      if (!falls) return;
      var fh = falls.base - falls.top;
      var veil = ctx.createLinearGradient(falls.x - falls.w * 0.3, 0, falls.x + falls.w * 1.3, 0);
      var water = o.dark() ? '228, 235, 246' : '255, 255, 255';
      veil.addColorStop(0, 'rgba(' + water + ', 0)');
      veil.addColorStop(0.5, 'rgba(' + water + ', ' + (o.dark() ? 0.16 : 0.32) + ')');
      veil.addColorStop(1, 'rgba(' + water + ', 0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = veil;
      ctx.fillRect(falls.x - falls.w * 0.3, falls.top, falls.w * 1.6, fh);
      ctx.lineCap = 'round';
      ctx.strokeStyle = o.dark() ? '#e4ebf6' : '#ffffff';
      ctx.lineWidth = 1.2;
      streaks.forEach(function (s) {
        if (!still) s.y = (s.y + dt * s.v * 0.55) % 1;
        var x = falls.x + s.dx * falls.w, y = falls.top + s.y * fh;
        ctx.globalAlpha = Math.min(1, s.a * 0.7);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, Math.min(falls.base, y + s.len * fh));
        ctx.stroke();
      });
      ctx.fillStyle = '#ffffff';
      for (var m = 0; m < 5; m++) {
        var ph = still ? m / 5 : (t * 0.35 + m / 5) % 1;
        ctx.globalAlpha = (o.dark() ? 0.18 : 0.45) * (1 - ph);
        ctx.beginPath();
        ctx.ellipse(falls.x + falls.w / 2 + (m - 2) * 6, falls.base - 4 - ph * 16, 8 + ph * 26, 4 + ph * 8, 0, 0, 6.283);
        ctx.fill();
      }
    }

    function drawMotes(t, dt, still) {
      if (!life.particles) return;
      ctx.fillStyle = MOTE_COLOR[life.particles];
      var band = h * 0.4;
      motes.forEach(function (d) {
        if (life.particles === 'fireflies') {
          if (!still) {
            d.x += Math.sin(t * 0.7 + d.p) * dt * 14;
            d.y += Math.cos(t * 0.5 + d.p) * dt * 10;
          }
          ctx.globalAlpha = still ? 0.7 : 0.5 + 0.5 * Math.sin(t * 2 + d.p);
          ctx.beginPath();
          ctx.arc(d.x, h * 0.55 + (((d.y % band) + band) % band), 1.8, 0, 6.283);
          ctx.fill();
          return;
        }
        if (!still) {
          d.y += dt * 26 * d.v;
          d.x += Math.sin(t * 0.8 + d.p) * dt * 22;
          if (d.y > h) { d.y = -10; d.x = R() * w; }
        }
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(t * d.v + d.p);
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.ellipse(0, 0, 4, 2, 0, 0, 6.283);
        ctx.fill();
        ctx.restore();
      });
    }

    function draw(now, still) {
      var dt = still ? 0 : Math.min(0.05, (now - (then || now)) / 1000);
      var t = (now - t0) / 1000;
      then = now;
      ctx.clearRect(0, 0, w, h);
      drawStars(t, still);
      if (!still && life.stars) drawShooting(dt);
      drawFalls(t, dt, still);
      drawMotes(t, dt, still);
      ctx.globalAlpha = 1;
    }

    function loop(now) {
      raf = 0;
      if (!visible || document.hidden) return;
      draw(now, false);
      raf = requestAnimationFrame(loop);
    }

    function wake() {
      if (o.reduce || raf || !visible || document.hidden) return;
      then = 0;
      raf = requestAnimationFrame(loop);
    }

    function resize() {
      var dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
      // iOS resizes the window as its bar hides; the opening, and so its
      // sky, stays the same size, and every star should stay where it is.
      var size = canvas.clientWidth + 'x' + canvas.clientHeight + '@' + dpr;
      if (size === drawn) return;
      drawn = size;
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      falls = o.falls ? o.falls() : null;
      clear = o.clear ? o.clear() : null;
      seed();
      if (o.reduce) draw(performance.now(), true);
      else wake();
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (records) {
        visible = records[0].isIntersecting;
        wake();
      }).observe(o.host);
    }
    document.addEventListener('visibilitychange', wake);
    resize();
    last = {
      stars: function () { return stars.length; },
      motes: function () { return motes.length; },
      running: function () { return !!raf; },
      falls: function () { return !!falls; },
      seeds: function () { return seeds; }
    };
    return {
      resize: resize,
      set: function (next) {
        life = next;
        seed();
        if (o.reduce) draw(performance.now(), true);
      }
    };
  }

  function debug() {
    return last && { stars: last.stars(), motes: last.motes(), running: last.running(), falls: last.falls(), seeds: last.seeds() };
  }

  window.WalkSkyLife = { start: start, debug: debug };
})();
