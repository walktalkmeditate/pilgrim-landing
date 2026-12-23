/* What a painted page needs: the brush, run beside the page where the browser can and on it
 * where it cannot, paper that the paint soaks into, and a way to keep the picture. Used by
 * /draw, /letter and /moon, and by the homepage's painting once someone draws on it
 * (js/home-sheet.js).
 */
(function () {
  'use strict';
  function onPage(files, paint) {
    var ready = files.reduce(function (before, src) {
      return before.then(function () {
        return new Promise(function (done, fail) {
          var s = document.createElement('script'); s.src = src; s.onload = done; s.onerror = fail; document.head.appendChild(s);
        });
      });
    }, Promise.resolve());
    return function (job) { return ready.then(function () {
      // A breath first, so what is on the screen is drawn before the page stops to paint.
      return new Promise(function (go) { setTimeout(go, 40); });
    }).then(function () { return paint(job); }); };
  }
  function inWorker(src) {
    var w = new Worker(src), waiting = {};
    w.onmessage = function (e) {
      var d = e.data, f = waiting[d.id];
      if (!f) return;
      if (!d.last) { f.part(d.image, d.of); return; }
      delete waiting[d.id]; d.image.ground = d.ground; f.done(d.image);
    };
    w.onerror = function (e) { e.preventDefault(); var all = waiting; waiting = {}; Object.keys(all).forEach(function (k) { all[k].fail(e); }); };
    return function (job, part) { return new Promise(function (done, fail) { waiting[job.id] = { done: done, fail: fail, part: part }; w.postMessage(job); }); };
  }
  // A brush takes a job with an id and promises its picture; part() is given what is done before the end.
  function brush(worker, script, paint) {
    var files = ['engine', 'compose', 'scenes', 'marks'].map(function (f) { return '/js/brush/' + f + '.js'; }).concat(script), here = null;
    var able = typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && !!new OffscreenCanvas(1, 1).getContext('2d');
    if (!able) return onPage(files, paint);
    var beside = inWorker(worker);
    return function (job, part) { return here ? here(job) : beside(job, part).catch(function () { here = here || onPage(files, paint); return here(job); }); };
  }

  // Where the paint can come from besides a line: down the sheet, or up from its foot.
  var SKY = [], FOOT = [];

  /* A sheet the paint soaks into. `painting` and `wet` are its two canvases, and lines() gives what is drawn on it:
   * each { s: its few points, hand: the points it was drawn with, dry: whether it is painted yet }. */
  function paper(painting, wet, lines) {
    var C = window.DrawCore, W = C.W, H = C.H, ctx = painting.getContext('2d'), ink = wet.getContext('2d');
    var still = window.matchMedia('(prefers-reduced-motion: reduce)'), soaking = 0, showing = null;
    /* Wet ink, thinner where the hand is quick. */
    function mark(g, s, i) {
      var a = s[Math.max(0, i - 1)], b = s[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      g.strokeStyle = g.fillStyle = '#2C241E'; g.lineCap = 'round';
      mark.w = i ? mark.w + (Math.max(4, 13 - d * 0.16) - mark.w) * 0.25 : 9;
      g.lineWidth = mark.w;
      g.beginPath();
      if (!i) { g.arc(b[0], b[1], 7, 0, 7); g.fill(); return; }
      g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    }
    function sheetOf(lines) {
      var c = document.createElement('canvas'); c.width = W; c.height = H;
      var g = c.getContext('2d');
      (lines || []).forEach(function (l) { l.hand.forEach(function (_, i) { mark(g, l.hand, i); }); });
      return c;
    }
    function wetLines() { return lines().filter(function (l) { return !l.dry; }); }
    function rewet() { ink.globalAlpha = 1; ink.clearRect(0, 0, W, H); if (wetLines().length) ink.drawImage(sheetOf(wetLines()), 0, 0); }

    /* The paint soaks through the paper from where the brush touched it: along a mountain the way
     * it was drawn, down a river, down the whole sheet for the sky, up from the foot for the walker. */
    var MW = 150, MH = 225, SOFT = 170, mask = document.createElement('canvas'), layer = document.createElement('canvas'), small = document.createElement('canvas');
    mask.width = small.width = MW; mask.height = small.height = MH; layer.width = W; layer.height = H;
    function pixels(image) {
      var g = small.getContext('2d', { willReadFrequently: true });
      g.clearRect(0, 0, MW, MH); g.drawImage(image, 0, 0, MW, MH);
      return g.getImageData(0, 0, MW, MH).data;
    }
    function field(from, was, now) {
      var lines = from.map(function (l) {
        var kind = C.kindOf(l.s), b = C.box(l.s), s = l.s;
        return { at: C.resample(s, 60), x: kind === 'ridge' ? (s[s.length - 1][0] < s[0][0] ? -0.8 : 0.8) : 0, y: kind === 'river' ? 0.8 : 0, b: b };
      });
      var f = new Float32Array(MW * MH), far = -1e9, near = 1e9, k = W / MW, A = pixels(was), B = pixels(now);
      for (var y = 0; y < MH; y++) for (var x = 0; x < MW; x++) {
        var X = x * k, Y = y * k, i = y * MW + x, best = from === SKY ? Y * 1.4 : from === FOOT ? (H - Y) * 1.2 : 1e9;
        lines.forEach(function (l) {
          var d = 1e9;
          for (var j = 0; j < l.at.length; j++) { var dx = l.at[j][0] - X, dy = l.at[j][1] - Y; d = Math.min(d, dx * dx + dy * dy); }
          best = Math.min(best, Math.sqrt(d) + (l.x < 0 ? l.b.x1 - X : X - l.b.x0) * Math.abs(l.x) + (Y - l.b.y0) * l.y);
        });
        f[i] = best + 60 * Math.sin(X * 0.021 + Math.sin(Y * 0.017) * 2) * Math.sin(Y * 0.026) + 26 * Math.sin(X * 0.071 + Y * 0.053);
        var q = i * 4, change = Math.abs(A[q] - B[q]) + Math.abs(A[q + 1] - B[q + 1]) + Math.abs(A[q + 2] - B[q + 2]) + Math.abs(A[q + 3] - B[q + 3]);
        if (change > 24) { far = Math.max(far, f[i]); near = Math.min(near, f[i]); }
      }
      return { at: f, near: near, far: far, changed: far >= near };
    }
    function settle(image) { ctx.globalAlpha = 1; ctx.drawImage(image, 0, 0); showing = image; rewet(); }
    function soak(image, from, now, last, then) {
      now.forEach(function (l) { l.dry = true; });
      if (still.matches || !from) { settle(image); then(); return; }
      var was = document.createElement('canvas'); was.width = W; was.height = H;
      was.getContext('2d').drawImage(painting, 0, 0);
      var f = field(from, was, image);
      if (!f.changed) { settle(image); then(); return; }
      var rest = sheetOf(wetLines()), drying = sheetOf(now);
      var m = mask.getContext('2d'), px = m.createImageData(MW, MH), l = layer.getContext('2d'), start = 0;
      showing = image;
      soaking = requestAnimationFrame(function step(at) {
        start = start || at;
        var t = Math.min(1, (at - start) / last), reach = f.near + (f.far - f.near + SOFT) * t * (1.35 - 0.35 * t);
        if (t >= 1) { soaking = 0; settle(image); then(); return; }
        for (var i = 0; i < MW * MH; i++) { var a = Math.max(0, Math.min(1, (reach - f.at[i]) / SOFT)); px.data[i * 4 + 3] = 255 * a * a * (3 - 2 * a); }
        m.putImageData(px, 0, 0);
        l.globalCompositeOperation = 'copy'; l.imageSmoothingQuality = 'high'; l.drawImage(mask, 0, 0, W, H);
        l.globalCompositeOperation = 'source-in'; l.drawImage(image, 0, 0);
        ctx.drawImage(was, 0, 0); ctx.drawImage(layer, 0, 0);
        ink.globalAlpha = 1; ink.clearRect(0, 0, W, H); ink.drawImage(rest, 0, 0);
        ink.globalAlpha = Math.max(0, 1 - t * 1.8); ink.drawImage(drying, 0, 0); ink.globalAlpha = 1;
        soaking = requestAnimationFrame(step);
      });
    }

    /* What the brush hands over, shown one after another. */
    var parts = [], held = false;
    function stop() {
      parts = []; held = false;
      if (soaking) { cancelAnimationFrame(soaking); soaking = 0; settle(showing); }
    }
    function next() {
      if (held || soaking || !parts.length) return;
      var p = parts.shift();
      if (p.start) p.start();
      soak(p.image, p.from, p.now, p.last, function () { if (p.then) p.then(); next(); });
    }

    // Nobody waits for the paint to dry: the last part, if it is here, is shown at once.
    function finish() {
      var end = parts[parts.length - 1];
      stop();
      if (end) { lines().forEach(function (l) { l.dry = true; }); settle(end.image); end.then(); }
    }
    return {
      mark: function (s, i) { mark(ink, s, i); }, rewet: rewet, stop: stop, finish: finish, settle: settle, showing: function () { return showing; },
      wipe: function () { showing = null; ctx.clearRect(0, 0, W, H); rewet(); }, dry: function () { ink.clearRect(0, 0, W, H); },
      hold: function (on) { held = on; if (!on) next(); }, waiting: function () { return !parts.length; },
      lay: function (part) { parts.push(part); next(); },
    };
  }

  // A finger or a mouse on the sheet. may() lets it begin, and done(points) gets the line.
  function hand(sheet, on) {
    var C = window.DrawCore, drawing = null;
    function place(e) {
      var r = sheet.getBoundingClientRect(), at = function (v, top) { return Math.round(Math.max(0, Math.min(top, v))); };
      return [at(((e.clientX - r.left) / r.width) * C.W, C.W), at(((e.clientY - r.top) / r.height) * C.H, C.H)];
    }
    sheet.addEventListener('pointerdown', function (e) {
      if (drawing || !on.may() || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault(); on.begin();
      drawing = { id: e.pointerId, s: [place(e)] };
      sheet.setPointerCapture(e.pointerId); on.mark(drawing.s, 0);
    });
    sheet.addEventListener('pointermove', function (e) {
      if (!drawing || e.pointerId !== drawing.id) return;
      (e.getCoalescedEvents ? e.getCoalescedEvents() : []).concat(e).forEach(function (c) {
        var p = place(c), q = drawing.s[drawing.s.length - 1];
        if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 4) return;
        drawing.s.push(p); on.mark(drawing.s, drawing.s.length - 1);
      });
    });
    sheet.addEventListener('pointerup', function (e) { if (drawing && e.pointerId === drawing.id) { var s = drawing.s; drawing = null; on.done(s); } });
    sheet.addEventListener('pointercancel', function (e) { if (drawing && e.pointerId === drawing.id) { drawing = null; on.lost(); } });
  }

  // The walker, a picture that stands at from[0], goes to `to` over ground(x), a small step at a time.
  function walk(walker, from, to, ground, wait) {
    var steps = Math.max(2, Math.round((to - from) / 14) & ~1);
    var way = Array.from({ length: steps + 1 }, function (_, i) {
      var x = from + ((to - from) * i) / steps, lift = i % 2 ? 4 : 0;
      return { transform: 'translate(' + (((x - from) / 220) * 100).toFixed(2) + '%, ' + (((ground(x) - ground(from) - lift) / 180) * 100).toFixed(2) + '%) rotate(' + (i % 2 ? 2 : i && i < steps ? -1 : 0) + 'deg)', easing: 'ease-in-out' };
    });
    return walker.animate(way, { duration: steps * 450, delay: wait, fill: 'forwards' });
  }

  // A mounted print: the painting on paper, with a few words small underneath.
  function print(image, words) {
    var c = document.createElement('canvas'), M = 60, W = image.width, H = image.height, g = c.getContext('2d');
    c.width = W + M * 2; c.height = H + M * 2 + 44;
    g.fillStyle = '#EDEBE4'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(image, M, M);
    g.fillStyle = '#6B6158'; g.font = '26px Lato, sans-serif'; g.textAlign = 'center'; g.fillText(words, c.width / 2, H + M + 66);
    return new Promise(function (done, fail) { c.toBlob(function (b) { if (b) done(b); else fail(new Error('no picture')); }, 'image/jpeg', 0.92); });
  }
  function keep(image, words, name) {
    return print(image, words).then(function (blob) {
      var file = new File([blob], name, { type: 'image/jpeg' });
      if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] }))
        return navigator.share({ files: [file] }).catch(function (e) { if (e.name !== 'AbortError') throw e; });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
    });
  }

  window.Sheet = { brush: brush, paper: paper, hand: hand, walk: walk, keep: keep, SKY: SKY, FOOT: FOOT };
})();
