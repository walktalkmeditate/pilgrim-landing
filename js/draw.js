/* Draw a walk. The visitor draws on the sheet; the brush paints what the lines mean
 * (js/draw-core.js) and the paint soaks outward from the last line. Nothing drawn is
 * sent anywhere.
 */
(function () {
  'use strict';
  var C = window.DrawCore, W = C.W, H = C.H;
  var sheet = document.getElementById('sheet'), painting = document.getElementById('painting'), wet = document.getElementById('wet');
  var words = document.getElementById('sheet-words'), hint = document.getElementById('hint');
  var undo = document.getElementById('undo'), again = document.getElementById('again'), save = document.getElementById('save'), forMe = document.getElementById('for-me');
  var ctx = painting.getContext('2d'), ink = wet.getContext('2d');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var strokes = [], hand = null, asked = 0, soaking = 0, when = null, seed = 1 + Math.floor(Math.random() * 900), showing = null, demo = 0;

  var kinds = function () { return strokes.map(C.kindOf); };

  /* The brush: beside the page where it can be, on it where it cannot. */
  var brush = null, waiting = {};
  function onPage() {
    var files = ['engine', 'compose', 'scenes', 'marks'].map(function (f) { return '/js/brush/' + f + '.js'; }).concat('/js/draw-paint.js');
    var ready = files.reduce(function (before, src) {
      return before.then(function () {
        return new Promise(function (done, fail) {
          var s = document.createElement('script'); s.src = src; s.onload = done; s.onerror = fail; document.head.appendChild(s);
        });
      });
    }, Promise.resolve());
    return function (job) { return ready.then(function () {
      // A breath first, so the end of the line is on the screen before the page stops to paint.
      return new Promise(function (go) { setTimeout(go, 40); });
    }).then(function () { return window.drawPaint(job.strokes, job.when, job.seed); }); };
  }
  function inWorker() {
    var w = new Worker('/js/draw-worker.js');
    w.onmessage = function (e) { var f = waiting[e.data.id]; delete waiting[e.data.id]; if (f) f.done(e.data.image); };
    w.onerror = function (e) { e.preventDefault(); var all = waiting; waiting = {}; Object.keys(all).forEach(function (k) { all[k].fail(e); }); };
    return function (job) { return new Promise(function (done, fail) { waiting[job.id] = { done: done, fail: fail }; w.postMessage(job); }); };
  }
  function paint(job) {
    if (!brush) {
      var able = typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && !!new OffscreenCanvas(1, 1).getContext('2d');
      if (!able) brush = onPage();
      else {
        var beside = inWorker(), here = null;
        brush = function (j) { return here ? here(j) : beside(j).catch(function () { here = onPage(); return here(j); }); };
      }
    }
    return brush(job);
  }

  /* Wet ink, thinner where the hand is quick. */
  function mark(s, i) {
    var a = s[Math.max(0, i - 1)], b = s[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    ink.strokeStyle = ink.fillStyle = '#2C241E'; ink.lineCap = 'round';
    mark.w = i ? mark.w + (Math.max(4, 13 - d * 0.16) - mark.w) * 0.25 : 9;
    ink.lineWidth = mark.w;
    ink.beginPath();
    if (!i) { ink.arc(b[0], b[1], 7, 0, 7); ink.fill(); return; }
    ink.moveTo(a[0], a[1]); ink.lineTo(b[0], b[1]); ink.stroke();
  }
  function dry() { ink.clearRect(0, 0, W, H); wet.style.opacity = ''; }

  /* The new painting soaks through the paper from the line outward. */
  var MW = 150, MH = 225, mask = document.createElement('canvas'), layer = document.createElement('canvas');
  mask.width = MW; mask.height = MH; layer.width = W; layer.height = H;
  function field(s) {
    var L = C.resample(s, 60), f = new Float32Array(MW * MH), far = 0, k = W / MW;
    for (var y = 0; y < MH; y++) for (var x = 0; x < MW; x++) {
      var best = 1e9, X = x * k, Y = y * k;
      for (var i = 0; i < L.length; i++) { var dx = L[i][0] - X, dy = L[i][1] - Y, d = dx * dx + dy * dy; if (d < best) best = d; }
      var ragged = 60 * Math.sin(X * 0.021 + Math.sin(Y * 0.017) * 2) * Math.sin(Y * 0.026 + seed) + 26 * Math.sin(X * 0.071 + Y * 0.053);
      f[y * MW + x] = Math.max(0, Math.sqrt(best) + ragged); far = Math.max(far, f[y * MW + x]);
    }
    return { at: f, far: far };
  }
  function settle(image) {
    cancelAnimationFrame(soaking); soaking = 0;
    ctx.globalAlpha = 1; ctx.drawImage(image, 0, 0); showing = image; dry();
  }
  function soak(image, s) {
    if (soaking && showing) settle(showing);
    showing = image;
    if (still.matches || !s) { settle(image); return; }
    var was = document.createElement('canvas'); was.width = W; was.height = H;
    was.getContext('2d').drawImage(painting, 0, 0);
    var f = field(s), m = mask.getContext('2d'), px = m.createImageData(MW, MH), l = layer.getContext('2d'), start = 0, SOFT = 170, LAST = 1900;
    (function step(now) {
      start = start || now;
      var t = Math.min(1, (now - start) / LAST), reach = (f.far + SOFT) * t * t * (1.6 - 0.6 * t);
      if (t >= 1) { settle(image); return; }
      for (var i = 0; i < MW * MH; i++) { var a = Math.max(0, Math.min(1, (reach - f.at[i]) / SOFT)); px.data[i * 4 + 3] = 255 * a * a * (3 - 2 * a); }
      m.putImageData(px, 0, 0);
      l.globalCompositeOperation = 'copy'; l.imageSmoothingQuality = 'high'; l.drawImage(mask, 0, 0, W, H);
      l.globalCompositeOperation = 'source-in'; l.drawImage(image, 0, 0);
      ctx.drawImage(was, 0, 0); ctx.drawImage(layer, 0, 0);
      wet.style.opacity = String(1 - Math.min(1, t * 2.2));
      soaking = requestAnimationFrame(step);
    })(performance.now());
  }

  function tell(text) { hint.textContent = text; }
  function buttons() {
    var some = strokes.length > 0;
    [undo, again, save].forEach(function (b) { b.hidden = !some; });
    words.hidden = some;
    painting.setAttribute('aria-label', C.describe(kinds()));
  }
  function repaint(from) {
    var id = ++asked;
    buttons();
    if (!strokes.length) { cancelAnimationFrame(soaking); soaking = 0; showing = null; ctx.clearRect(0, 0, W, H); dry(); sheet.classList.remove('is-painting'); tell(''); return; }
    var date = new Date();
    when = when || C.when(date, C.isSouth(date.getFullYear()));
    sheet.classList.add('is-painting');
    paint({ id: id, strokes: strokes, when: when, seed: seed }).then(function (image) {
      if (id !== asked) return;
      sheet.classList.remove('is-painting');
      soak(image, from); tell(C.hint(kinds()));
    }).catch(function (e) {
      if (id !== asked) return;
      sheet.classList.remove('is-painting');
      tell('The brush would not load. Check your connection, then draw another line.');
      console.error(e);
    });
  }
  function add(s) { strokes.push(s); repaint(s); }

  function place(e) {
    var r = sheet.getBoundingClientRect(), on = function (v, top) { return Math.round(Math.max(0, Math.min(top, v))); };
    return [on(((e.clientX - r.left) / r.width) * W, W), on(((e.clientY - r.top) / r.height) * H, H)];
  }
  function start() { demo++; if (showing && soaking) settle(showing); wet.style.opacity = ''; if (!sheet.classList.contains('is-painting')) ink.clearRect(0, 0, W, H); }
  sheet.addEventListener('pointerdown', function (e) {
    if (hand || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault(); start();
    hand = { id: e.pointerId, s: [place(e)] };
    sheet.setPointerCapture(e.pointerId); words.hidden = true; mark(hand.s, 0);
  });
  sheet.addEventListener('pointermove', function (e) {
    if (!hand || e.pointerId !== hand.id) return;
    (e.getCoalescedEvents ? e.getCoalescedEvents() : []).concat(e).forEach(function (c) {
      var p = place(c), q = hand.s[hand.s.length - 1];
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 4) return;
      hand.s.push(p); mark(hand.s, hand.s.length - 1);
    });
  });
  sheet.addEventListener('pointerup', function (e) { if (hand && e.pointerId === hand.id) { var s = hand.s; hand = null; add(s); } });
  sheet.addEventListener('pointercancel', function (e) { if (hand && e.pointerId === hand.id) { hand = null; dry(); buttons(); } });

  forMe.addEventListener('click', function () {
    start();
    var s = C.invent(kinds(), Math.random), run = demo, i = 0;
    words.hidden = true;
    if (still.matches || s.length < 3) { s.forEach(function (p, k) { mark(s, k); }); add(s); return; }
    (function step() {
      if (run !== demo) return;
      for (var k = 0; k < 2 && i < s.length; k++) mark(s, i++);
      if (i < s.length) requestAnimationFrame(step); else add(s);
    })();
  });
  undo.addEventListener('click', function () { demo++; strokes.pop(); repaint(null); if (!strokes.length) forMe.focus(); });
  again.addEventListener('click', function () { demo++; strokes = []; when = null; seed = 1 + Math.floor(Math.random() * 900); repaint(null); forMe.focus(); });

  /* A mounted print: the painting on paper, with the page's name small underneath. */
  function print() {
    var c = document.createElement('canvas'), M = 60, g = c.getContext('2d');
    c.width = W + M * 2; c.height = H + M * 2 + 44;
    g.fillStyle = '#EDEBE4'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(showing, M, M);
    g.fillStyle = '#6B6158'; g.font = '26px Lato, sans-serif'; g.textAlign = 'center'; g.fillText('pilgrimapp.org/draw', c.width / 2, H + M + 66);
    return new Promise(function (done, fail) { c.toBlob(function (b) { if (b) done(b); else fail(new Error('no picture')); }, 'image/jpeg', 0.92); });
  }
  save.addEventListener('click', function () {
    if (!showing) return;
    print().then(function (blob) {
      var file = new File([blob], 'a-walk-i-drew.jpg', { type: 'image/jpeg' });
      if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] }))
        return navigator.share({ files: [file] }).catch(function (e) { if (e.name !== 'AbortError') throw e; });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
    }).catch(function (e) { tell('The picture could not be saved. Try once more.'); console.error(e); });
  });
  buttons();
})();
