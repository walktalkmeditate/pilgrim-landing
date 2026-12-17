/* /walk — the opening's living sky, on one canvas: stars that breathe and
 * now and then fall (more on a meteor shower's nights), the water of the
 * falls the duck watches, the season's drift warmed by the duck's lantern,
 * geese or swallows crossing, a cloud crossing the light, one wind through
 * it all, and an ink ring where the sky is tapped. Rain, snow and fog stay
 * in css/walk.css. It runs only while the opening is on screen and the tab
 * is seen, and draws one still frame when motion is reduced. Loaded before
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
  var MOTE_COLOR = { petals: [232, 185, 196], leaves: [176, 100, 60], fireflies: [255, 217, 138] };
  var STREAKS = 24;
  var SHOOT_EVERY = [9, 18];
  var SHOWER_EVERY = [3, 9];
  var FLOCK_EVERY = [28, 60];
  var CLOUD_EVERY = [40, 70];
  var TAP = { reach: 160, push: 220 };
  var SEED = 1213;
  var last = null;

  function rng(seed) {
    var s = seed >>> 0 || 1;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  function start(canvas, o) {
    var ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return { resize: function () {}, set: function () {}, repaint: function () {} };
    var R = rng(SEED), E = rng(SEED + 7);
    var life = o.life;
    var w = 0, h = 0, falls = null, clear = null, drawn = '', seeds = 0;
    var stars = [], motes = [], streaks = [], rings = [];
    var shooting = null, untilShoot = 4, flock = null, untilFlock = 6 + E() * 10, cloud = null, untilCloud = 8 + E() * 12;
    var visible = true, raf = 0, then = 0, t0 = performance.now();

    // The same size always gives the same sky.
    function seed() {
      R = rng(SEED);
      seeds++;
      stars = []; motes = []; streaks = [];
      if (life.stars) {
        for (var i = 0; i < STAR_COUNT; i++) {
          var st = { x: R() * w, y: R() * h * STAR_BAND, r: R() * 1.2 + 0.3, p: R() * 6.28, s: 0.6 + R() * 1.4, dim: 1 };
          // Bright between the letters, a star reads as a speck on the words;
          // faint, it keeps the sky whole where the words fill a phone.
          if (clear && st.x > clear.left && st.x < clear.right && st.y > clear.top && st.y < clear.bottom) st.dim = STAR_BEHIND_WORDS;
          stars.push(st);
        }
      }
      var n = life.particles ? MOTES[life.particles] : 0;
      for (var j = 0; j < n; j++) motes.push({ x: R() * w, y: R() * h, v: 0.4 + R(), p: R() * 6.28, vx: 0, vy: 0 });
      if (falls) for (var k = 0; k < STREAKS; k++) streaks.push({ dx: R(), y: R(), v: 0.9 + R() * 0.8, len: 0.06 + R() * 0.12, a: 0.35 + R() * 0.5 });
    }

    function drawStars(t, still) {
      ctx.fillStyle = '#f4efe2';
      stars.forEach(function (s) {
        ctx.globalAlpha = s.dim * (still ? 0.7 : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.s + s.p)));
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
      });
    }

    function drawShooting(dt) {
      untilShoot -= dt;
      if (untilShoot <= 0 && !shooting) {
        shooting = { x: w * (0.4 + E() * 0.5), y: h * STAR_BAND * (0.15 + E() * 0.45), l: 0 };
        untilShoot = o.shower && o.shower() ? SHOWER_EVERY[0] + E() * (SHOWER_EVERY[1] - SHOWER_EVERY[0]) : SHOOT_EVERY[0] + E() * (SHOOT_EVERY[1] - SHOOT_EVERY[0]);
        if (o.onEvent) o.onEvent(shooting.x - 80, shooting.y + 30);
      }
      if (!shooting) return;
      shooting.l += dt * 2.2;
      ctx.globalAlpha = Math.max(0, Math.min(1, shooting.l) * (1 - Math.max(0, shooting.l - 1)));
      ctx.strokeStyle = '#fbf6ea'; ctx.lineWidth = 1.2;
      var x = shooting.x - shooting.l * 160, y = shooting.y + shooting.l * 60;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 70, y - 26); ctx.stroke();
      if (shooting.l > 2) shooting = null;
    }

    // A V of geese in autumn and winter, swallows otherwise, now and then.
    function drawFlock(t, dt) {
      untilFlock -= dt;
      if (untilFlock <= 0 && !flock) {
        var geese = o.season === 'autumn' || o.season === 'winter';
        var n = geese ? 5 + Math.floor(E() * 3) : 3;
        flock = { geese: geese, x: w + 40, y: h * (0.12 + E() * 0.22), v: geese ? 46 : 120, birds: [] };
        for (var i = 0; i < n; i++) {
          var side = i % 2 ? 1 : -1, rank = Math.ceil(i / 2);
          flock.birds.push(geese ? { dx: rank * 22, dy: side * rank * 12, p: E() * 6 } : { dx: i * 46 + E() * 20, dy: (E() - 0.5) * 40, p: E() * 6 });
        }
        untilFlock = FLOCK_EVERY[0] + E() * (FLOCK_EVERY[1] - FLOCK_EVERY[0]);
        if (o.onEvent) o.onEvent(w * 0.75, flock.y);
      }
      if (!flock) return;
      flock.x -= dt * flock.v;
      var col = o.dark() ? '226, 230, 238' : '44, 36, 30';
      ctx.strokeStyle = 'rgba(' + col + ', 0.62)'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
      flock.birds.forEach(function (b) {
        var x = flock.x + b.dx, y = flock.y + b.dy + (flock.geese ? 0 : Math.sin(t * 2 + b.p) * 8);
        var flap = Math.sin(t * (flock.geese ? 5 : 11) + b.p) * (flock.geese ? 3.2 : 4), span = flock.geese ? 7 : 6;
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.moveTo(x - span, y - flap); ctx.quadraticCurveTo(x - span / 3, y - 1, x, y); ctx.quadraticCurveTo(x + span / 3, y - 1, x + span, y - flap); ctx.stroke();
      });
      if (flock.x < -260) flock = null;
    }

    // A soft cloud crossing the moon (or sun) dims the whole scene a little.
    function drawCloud(dt) {
      var light = o.light && o.light();
      untilCloud -= dt;
      if (untilCloud <= 0 && !cloud && light) {
        cloud = { x: w + 160, y: light.y + (E() - 0.5) * 30, v: 16 + E() * 8, s: 0.8 + E() * 0.6 };
        untilCloud = CLOUD_EVERY[0] + E() * (CLOUD_EVERY[1] - CLOUD_EVERY[0]);
      }
      if (!cloud) { if (o.onCloud) o.onCloud(0); return; }
      cloud.x -= dt * cloud.v;
      var dark = o.dark();
      ctx.fillStyle = dark ? 'rgba(150, 158, 178, 0.13)' : 'rgba(255, 255, 255, 0.5)';
      for (var i = 0; i < 7; i++) {
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.ellipse(cloud.x + (i - 3) * 34 * cloud.s, cloud.y + Math.sin(i * 1.7) * 9, 58 * cloud.s, 18 * cloud.s, 0, 0, 6.283); ctx.fill();
      }
      if (light && o.onCloud) {
        var d = Math.abs(cloud.x - light.x) / (150 * cloud.s);
        o.onCloud(Math.max(0, 1 - d));
      }
      if (cloud.x < -260) { cloud = null; if (o.onCloud) o.onCloud(0); }
    }

    function drawFalls(t, dt, still) {
      if (!falls) return;
      var fh = falls.base - falls.top, dark = o.dark();
      var veil = ctx.createLinearGradient(falls.x - falls.w * 0.3, 0, falls.x + falls.w * 1.3, 0);
      var water = dark ? '228, 235, 246' : '255, 255, 255';
      veil.addColorStop(0, 'rgba(' + water + ', 0)');
      veil.addColorStop(0.5, 'rgba(' + water + ', ' + (dark ? 0.16 : 0.32) + ')');
      veil.addColorStop(1, 'rgba(' + water + ', 0)');
      ctx.globalAlpha = 1; ctx.fillStyle = veil;
      ctx.fillRect(falls.x - falls.w * 0.3, falls.top, falls.w * 1.6, fh);
      ctx.lineCap = 'round'; ctx.strokeStyle = dark ? '#e4ebf6' : '#ffffff'; ctx.lineWidth = 1.2;
      streaks.forEach(function (s) {
        if (!still) s.y = (s.y + dt * s.v * 0.55) % 1;
        var x = falls.x + s.dx * falls.w, y = falls.top + s.y * fh;
        ctx.globalAlpha = Math.min(1, s.a * 0.7);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, Math.min(falls.base, y + s.len * fh)); ctx.stroke();
      });
      ctx.fillStyle = '#ffffff';
      for (var m = 0; m < 5; m++) {
        var ph = still ? m / 5 : (t * 0.35 + m / 5) % 1;
        ctx.globalAlpha = (dark ? 0.18 : 0.45) * (1 - ph);
        ctx.beginPath(); ctx.ellipse(falls.x + falls.w / 2 + (m - 2) * 6, falls.base - 4 - ph * 16, 8 + ph * 26, 4 + ph * 8, 0, 0, 6.283); ctx.fill();
      }
    }

    function drawMotes(t, dt, still, g) {
      if (!life.particles) return;
      var base = MOTE_COLOR[life.particles], lamp = o.lantern && o.lantern();
      var band = h * 0.4;
      motes.forEach(function (d) {
        d.x += d.vx * dt; d.y += d.vy * dt; d.vx *= 0.94; d.vy *= 0.94;
        var warm = 0;
        if (lamp) { var dist = Math.hypot(d.x - lamp.x, d.y - lamp.y); warm = Math.max(0, 1 - dist / 150); }
        var c = [base[0] + (255 - base[0]) * warm * 0.6, base[1] + (214 - base[1]) * warm * 0.5, base[2] + (140 - base[2]) * warm * 0.3];
        ctx.fillStyle = 'rgb(' + c.map(Math.round).join(',') + ')';
        if (life.particles === 'fireflies') {
          if (!still) { d.x += (Math.sin(t * 0.7 + d.p) * 14 + g * 10) * dt; d.y += Math.cos(t * 0.5 + d.p) * dt * 10; }
          ctx.globalAlpha = still ? 0.7 : 0.5 + 0.5 * Math.sin(t * 2 + d.p);
          ctx.beginPath(); ctx.arc(d.x, h * 0.55 + (((d.y % band) + band) % band), 1.8 + warm, 0, 6.283); ctx.fill();
          return;
        }
        if (!still) {
          d.y += dt * 26 * d.v; d.x += (Math.sin(t * 0.8 + d.p) * 22 + g * 30) * dt;
          if (d.y > h) { d.y = -10; d.x = R() * w; }
          if (d.x > w + 20) d.x = -20;
        }
        ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(t * d.v + d.p);
        ctx.globalAlpha = 0.65 + warm * 0.3;
        ctx.beginPath(); ctx.ellipse(0, 0, 4, 2, 0, 0, 6.283); ctx.fill(); ctx.restore();
      });
    }

    function drawRings(dt) {
      var col = o.dark() ? '236, 230, 216' : '44, 36, 30';
      rings = rings.filter(function (r) {
        r.t += dt;
        var k = Math.min(1, r.t / 2), e = 1 - Math.pow(1 - k, 3);
        ctx.globalAlpha = (1 - k) * 0.5;
        ctx.strokeStyle = 'rgba(' + col + ',1)'; ctx.lineWidth = 1.4 * (1 - k) + 0.3;
        ctx.beginPath(); ctx.arc(r.x, r.y, 4 + e * 60, 0, 6.283); ctx.stroke();
        ctx.globalAlpha = (1 - k) * 0.35; ctx.fillStyle = 'rgba(' + col + ',1)';
        ctx.beginPath(); ctx.arc(r.x, r.y, 3 * (1 - k) + 1, 0, 6.283); ctx.fill();
        return k < 1;
      });
    }

    // What passes through the sky passes behind the words, never over them.
    function outsideWords() {
      if (!clear) return false;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.rect(clear.left, clear.top, clear.right - clear.left, clear.bottom - clear.top);
      ctx.clip('evenodd');
      return true;
    }

    function draw(now, still) {
      var dt = still ? 0 : Math.min(0.05, (now - (then || now)) / 1000);
      var t = (now - t0) / 1000;
      then = now;
      var g = window.WalkCore.gust(t);
      if (o.onWind && !still) o.onWind(g);
      if (o.onFrame && !still) o.onFrame(t);
      ctx.clearRect(0, 0, w, h);
      drawStars(t, still);
      var clipped = !still && outsideWords();
      if (!still && life.stars) drawShooting(dt);
      if (!still) drawCloud(dt);
      if (!still) drawFlock(t, dt);
      if (clipped) ctx.restore();
      drawFalls(t, dt, still);
      drawMotes(t, dt, still, g);
      drawRings(dt);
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
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      falls = o.falls ? o.falls() : null;
      clear = o.clear ? o.clear() : null;
      seed();
      if (o.reduce) draw(performance.now(), true); else wake();
    }

    o.host.addEventListener('click', function (e) {
      if (e.target.closest('a, button')) return;
      var b = canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      if (!o.reduce) rings.push({ x: x, y: y, t: 0 });
      motes.forEach(function (d) {
        var dx = d.x - x, dy = d.y - y, dist = Math.hypot(dx, dy);
        if (dist < TAP.reach && dist > 0) { var f = (1 - dist / TAP.reach) * TAP.push; d.vx += dx / dist * f; d.vy += dy / dist * f; }
      });
      if (window.WalkSound) window.WalkSound.bell(Math.floor(x / 80), true);
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (records) { visible = records[0].isIntersecting; wake(); }).observe(o.host);
    }
    document.addEventListener('visibilitychange', wake);
    resize();
    last = { stars: function () { return stars.length; }, motes: function () { return motes.length; }, running: function () { return !!raf; }, falls: function () { return !!falls; }, seeds: function () { return seeds; } };
    return {
      resize: resize,
      set: function (next) { life = next; seed(); if (o.reduce) draw(performance.now(), true); },
      repaint: function () { if (o.reduce) draw(performance.now(), true); }
    };
  }

  function debug() {
    return last && { stars: last.stars(), motes: last.motes(), running: last.running(), falls: last.falls(), seeds: last.seeds() };
  }

  window.WalkSkyLife = { start: start, debug: debug };
})();
