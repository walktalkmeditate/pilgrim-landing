/* Draw a walk. The visitor draws on the sheet; the brush paints what the lines mean
 * (js/draw-core.js) and the paint soaks outward from the last line. Nothing drawn is
 * sent anywhere, unless the visitor sends it as a letter: then it is in the link. letter.html
 * runs this same script to open one.
 */
(function () {
  'use strict';
  var C = window.DrawCore, W = C.W, H = C.H;
  var sheet = document.getElementById('sheet'), painting = document.getElementById('painting'), wet = document.getElementById('wet');
  var words = document.getElementById('sheet-words'), hint = document.getElementById('hint');
  var undo = document.getElementById('undo'), again = document.getElementById('again'), save = document.getElementById('save'), forMe = document.getElementById('for-me');
  var send = document.getElementById('send'), form = document.getElementById('letter-form'), few = document.getElementById('letter-words'), linkBox = document.getElementById('letter-link');
  var ctx = painting.getContext('2d'), ink = wet.getContext('2d');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  // A stroke is { s: its few points, hand: the points it was drawn with, dry: whether it is painted yet }.
  var strokes = [], hand = null, asked = 0, soaking = 0, when = null, seed = newPlace(), showing = null, demo = 0;
  var isLetter = document.body.hasAttribute('data-letter'), letter = null, sealed = isLetter, kept = 0;

  function newPlace() { return 1 + Math.floor(Math.random() * 900); }
  var kinds = function () { return strokes.map(function (l) { return C.kindOf(l.s); }); };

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
    w.onmessage = function (e) {
      var d = e.data, f = waiting[d.id];
      if (!f) return;
      if (!d.last) { f.part(d.image, d.of); return; }
      delete waiting[d.id]; f.done(d.image);
    };
    w.onerror = function (e) { e.preventDefault(); var all = waiting; waiting = {}; Object.keys(all).forEach(function (k) { all[k].fail(e); }); };
    return function (job, part) { return new Promise(function (done, fail) { waiting[job.id] = { done: done, fail: fail, part: part }; w.postMessage(job); }); };
  }
  function ready() {
    if (!brush) {
      var able = typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && !!new OffscreenCanvas(1, 1).getContext('2d');
      if (!able) brush = onPage();
      else {
        var beside = inWorker(), here = null;
        brush = function (j, part) { return here ? here(j) : beside(j, part).catch(function () { here = onPage(); return here(j); }); };
      }
    }
    return brush;
  }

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
  function wetLines() { return strokes.filter(function (l) { return !l.dry; }); }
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
      f[i] = best + 60 * Math.sin(X * 0.021 + Math.sin(Y * 0.017) * 2) * Math.sin(Y * 0.026 + seed) + 26 * Math.sin(X * 0.071 + Y * 0.053);
      var q = i * 4, change = Math.abs(A[q] - B[q]) + Math.abs(A[q + 1] - B[q + 1]) + Math.abs(A[q + 2] - B[q + 2]) + Math.abs(A[q + 3] - B[q + 3]);
      if (change > 24) { far = Math.max(far, f[i]); near = Math.min(near, f[i]); }
    }
    return { at: f, near: near, far: far, changed: far >= near };
  }
  var SKY = [], FOOT = [];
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
    sheet.classList.remove('is-painting');
    soak(p.image, p.from, p.now, p.last, function () { if (p.then) p.then(); next(); });
  }

  function tell(text) { hint.textContent = text; }
  function buttons() {
    var some = strokes.length > 0 && !sealed;
    [again, save, send].forEach(function (b) { b.hidden = !some; });
    undo.hidden = !some || strokes.length <= kept;
    forMe.hidden = sealed;
    if (!some) form.hidden = true;
    words.hidden = strokes.length > 0;
    painting.setAttribute('aria-label', isLetter && !strokes.length ? 'A letter, not opened yet' : C.describe(kinds()));
  }
  function repaint(from, then) {
    var id = ++asked, first = !strokes.some(function (l) { return l.dry; });
    then = then || function () { tell(C.hint(kinds())); };
    stop(); buttons();
    if (!strokes.length) { showing = null; ctx.clearRect(0, 0, W, H); rewet(); sheet.classList.remove('is-painting'); tell(''); return; }
    var date = new Date(), all = strokes.slice();
    when = when || C.when(date, C.isSouth(date.getFullYear()));
    sheet.classList.add('is-painting');
    // The first line on a sheet brings a whole country with it, so that is painted a part at a time.
    var slowly = first && !!from && !still.matches, came = 0;
    ready()({ id: id, strokes: all.map(function (l) { return l.s; }), when: when, seed: seed, parts: slowly }, function (image, of) {
      if (id !== asked) return;
      var now = of.map(function (i) { return all[i]; });
      parts.push({ image: image, from: came++ ? now : SKY, now: now, last: came > 1 ? 1350 : 1300 }); next();
    }).then(function (image) {
      if (id !== asked) return;
      parts.push(came ? { image: image, from: FOOT, now: [], last: 1100, then: then } : { image: image, from: from, now: all, last: 1800, then: then }); next();
    }).catch(function (e) {
      if (id !== asked) return;
      sheet.classList.remove('is-painting'); sealed = false; buttons();
      tell('The brush would not load. Check your connection, then draw another line.');
      console.error(e);
    });
  }
  function add(s) { var l = { s: C.tidy(s), hand: s, dry: false }; strokes.push(l); repaint([l]); }

  function place(e) {
    var r = sheet.getBoundingClientRect(), on = function (v, top) { return Math.round(Math.max(0, Math.min(top, v))); };
    return [on(((e.clientX - r.left) / r.width) * W, W), on(((e.clientY - r.top) / r.height) * H, H)];
  }
  // A new line drops whatever was still being painted: it will all be painted again with the line in it.
  function start() { demo++; asked++; stop(); rewet(); form.hidden = true; sheet.classList.remove('is-painting'); }
  sheet.addEventListener('pointerdown', function (e) {
    if (hand || sealed || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault(); start();
    hand = { id: e.pointerId, s: [place(e)] };
    sheet.setPointerCapture(e.pointerId); words.hidden = true; mark(ink, hand.s, 0);
  });
  sheet.addEventListener('pointermove', function (e) {
    if (!hand || e.pointerId !== hand.id) return;
    (e.getCoalescedEvents ? e.getCoalescedEvents() : []).concat(e).forEach(function (c) {
      var p = place(c), q = hand.s[hand.s.length - 1];
      if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 4) return;
      hand.s.push(p); mark(ink, hand.s, hand.s.length - 1);
    });
  });
  sheet.addEventListener('pointerup', function (e) { if (hand && e.pointerId === hand.id) { var s = hand.s; hand = null; add(s); } });
  sheet.addEventListener('pointercancel', function (e) { if (hand && e.pointerId === hand.id) { hand = null; repaint(null); } });

  forMe.addEventListener('click', function () {
    start();
    var s = C.invent(kinds(), Math.random), run = demo, i = 0;
    words.hidden = true;
    if (still.matches || s.length < 3) { add(s); return; }
    (function step() {
      if (run !== demo) return;
      for (var k = 0; k < 2 && i < s.length; k++) mark(ink, s, i++);
      if (i < s.length) requestAnimationFrame(step); else add(s);
    })();
  });
  undo.addEventListener('click', function () { demo++; if (strokes.length > kept) strokes.pop(); repaint(null); if (!strokes.length) forMe.focus(); });
  again.addEventListener('click', function () {
    if (isLetter) { location.href = '/draw'; return; }
    demo++; strokes = []; when = null; seed = newPlace(); repaint(null); forMe.focus();
  });

  /* A mounted print: the painting on paper, with the page's name small underneath. */
  function print() {
    var c = document.createElement('canvas'), M = 60, g = c.getContext('2d');
    c.width = W + M * 2; c.height = H + M * 2 + 44;
    g.fillStyle = '#EDEBE4'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(showing, M, M);
    g.fillStyle = '#6B6158'; g.font = '26px Lato, sans-serif'; g.textAlign = 'center'; g.fillText('pilgrimapp.org/draw', c.width / 2, H + M + 66);
    return new Promise(function (done, fail) { c.toBlob(function (b) { if (b) done(b); else fail(new Error('no picture')); }, 'image/jpeg', 0.92); });
  }
  // Nobody waits for the paint to dry: the last part, if it is here, is shown at once.
  function finish() {
    var end = parts[parts.length - 1];
    if (!end) { stop(); return !sheet.classList.contains('is-painting'); }
    if (!end.then) return false;
    stop(); strokes.forEach(function (l) { l.dry = true; }); settle(end.image); end.then();
    return true;
  }
  save.addEventListener('click', function () {
    if (!finish()) { tell('The brush is still working. Try again in a moment.'); return; }
    print().then(function (blob) {
      var file = new File([blob], 'a-walk-i-drew.jpg', { type: 'image/jpeg' });
      if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] }))
        return navigator.share({ files: [file] }).catch(function (e) { if (e.name !== 'AbortError') throw e; });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
    }).catch(function (e) { tell('The picture could not be saved. Try once more.'); console.error(e); });
  });

  // plgr.im sends a visitor on to pilgrimapp.org/letter, and the browser carries the part after the # along by itself.
  var SHORT = location.hostname === 'pilgrimapp.org' ? 'https://plgr.im/letter' : location.origin + '/letter';

  /* Send it as a letter. The drawing travels in the link, after the #, which no server is ever told. */
  var byShare = window.matchMedia('(pointer: coarse)').matches && !!navigator.share;
  document.getElementById('letter-go').textContent = byShare ? 'Share the link' : 'Copy the link';
  send.addEventListener('click', function () { form.hidden = !form.hidden; linkBox.hidden = true; if (!form.hidden) few.focus(); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var link = SHORT + '#' + C.seal({ strokes: strokes.map(function (l) { return l.s; }), seed: seed, when: when, words: few.value });
    if (link.length > 8000) { tell('That is more lines than a link can carry. Undo a few and try again.'); return; }
    var sent = byShare ? navigator.share({ url: link }) : navigator.clipboard ? navigator.clipboard.writeText(link).then(function () { tell('Copied. Whoever opens it sees your lines first, then the painting.'); }) : Promise.reject(new Error('no clipboard'));
    sent.then(function () { form.hidden = true; send.focus(); }).catch(function (err) {
      if (err.name === 'AbortError') return;
      linkBox.value = link; linkBox.hidden = false; linkBox.focus(); linkBox.select(); tell('Copy this link and send it to someone.');
    });
  });

  /* Open one: the lines are drawn again as if by the hand that drew them, then painted. */
  function byHand(s) {
    var L = C.resample(s, Math.max(2, Math.round(C.lengthOf(s) / 4))), out = [], i = 0;
    if (s.length < 2) return s;
    while (i < L.length - 1) { out.push(L[i]); i += 1 + Math.round(4 * Math.sin((Math.PI * i) / L.length)); }
    return out.concat([L[L.length - 1]]);
  }
  function openLetter() {
    strokes = letter.strokes.map(function (s) { return { s: s, hand: byHand(s), dry: false }; });
    seed = letter.seed; when = letter.when; kept = strokes.length;
    var from = strokes.slice(), total = strokes.reduce(function (n, l) { return n + l.hand.length; }, 0), pace = Math.max(2, Math.ceil(total / 330));
    repaint(from, function () {
      sealed = false; buttons();
      var said = document.getElementById('said'); said.textContent = letter.words; said.hidden = !letter.words;
      tell('Add a line of your own and send it on.');
    });
    if (still.matches) return;
    held = true; ink.clearRect(0, 0, W, H);
    sheet.classList.remove('is-painting');
    var i = 0, k = 0, rest = 0;
    requestAnimationFrame(function step() {
      if (rest) rest--;
      else for (var n = 0; n < pace && i < from.length; n++) { mark(ink, from[i].hand, k++); if (k === from[i].hand.length) { i++; k = 0; rest = 12; break; } }
      if (i < from.length || rest) requestAnimationFrame(step);
      else { held = false; if (!parts.length) sheet.classList.add('is-painting'); next(); }
    });
  }
  if (isLetter) {
    letter = C.open(location.hash.slice(1));
    window.addEventListener('hashchange', function () { location.reload(); });
    document.getElementById(letter ? 'sealed' : 'torn').hidden = false;
    if (letter) { ready(); document.getElementById('open').addEventListener('click', openLetter); }
  }
  buttons();
})();
