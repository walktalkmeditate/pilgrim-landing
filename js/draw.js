/* Draw a walk. The visitor draws on the sheet; the brush paints what the lines mean
 * (js/draw-core.js) and the paint soaks outward from the last line. Nothing drawn is
 * sent anywhere, unless the visitor sends it as a letter: then it is in the link. letter.html
 * runs this same script to open one.
 */
(function () {
  'use strict';
  var C = window.DrawCore;
  var sheet = document.getElementById('sheet'), painting = document.getElementById('painting'), wet = document.getElementById('wet');
  var words = document.getElementById('sheet-words'), hint = document.getElementById('hint');
  var undo = document.getElementById('undo'), again = document.getElementById('again'), save = document.getElementById('save'), forMe = document.getElementById('for-me');
  var send = document.getElementById('send'), form = document.getElementById('letter-form'), few = document.getElementById('letter-words'), linkBox = document.getElementById('letter-link');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var strokes = [], asked = 0, when = null, seed = newPlace(), demo = 0, working = false;
  var paper = window.Sheet.paper(painting, wet, function () { return strokes; });
  var isLetter = document.body.hasAttribute('data-letter'), letter = null, sealed = isLetter, kept = 0;

  function newPlace() { return 1 + Math.floor(Math.random() * 900); }
  var kinds = function () { return strokes.map(function (l) { return C.kindOf(l.s); }); };

  var brush = null;
  function ready() {
    brush = brush || window.Sheet.brush('/js/draw-worker.js', '/js/draw-paint.js', function (job) { return window.drawPaint(job.strokes, job.when, job.seed); });
    return brush;
  }

  function starts() { sheet.classList.remove('is-painting'); }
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
    paper.stop(); buttons();
    if (!strokes.length) { paper.wipe(); sheet.classList.remove('is-painting'); tell(''); return; }
    var date = new Date(), all = strokes.slice();
    when = when || C.when(date, C.isSouth(date.getFullYear()));
    sheet.classList.add('is-painting'); working = true;
    // The first line on a sheet brings a whole country with it, so that is painted a part at a time.
    var slowly = first && !!from && !still.matches, came = 0;
    ready()({ id: id, strokes: all.map(function (l) { return l.s; }), when: when, seed: seed, parts: slowly }, function (image, of) {
      if (id !== asked) return;
      var now = of.map(function (i) { return all[i]; });
      paper.lay({ image: image, from: came++ ? now : window.Sheet.SKY, now: now, last: came > 1 ? 1350 : 1300, start: starts });
    }).then(function (image) {
      if (id !== asked) return;
      working = false;
      paper.lay(came ? { image: image, from: window.Sheet.FOOT, now: [], last: 1100, then: then, start: starts } : { image: image, from: from, now: all, last: 1800, then: then, start: starts });
    }).catch(function (e) {
      if (id !== asked) return;
      working = false; sheet.classList.remove('is-painting'); sealed = false; buttons();
      tell('The brush would not load. Check your connection, then draw another line.');
      console.error(e);
    });
  }
  function add(s) { var l = { s: C.tidy(s), hand: s, dry: false }; strokes.push(l); repaint([l]); }

  // A new line drops whatever was still being painted: it will all be painted again with the line in it.
  function start() { demo++; asked++; paper.stop(); paper.rewet(); form.hidden = true; sheet.classList.remove('is-painting'); }
  window.Sheet.hand(sheet, {
    may: function () { return !sealed; }, begin: function () { start(); words.hidden = true; }, mark: paper.mark, done: add, lost: function () { repaint(null); },
  });

  forMe.addEventListener('click', function () {
    start();
    var s = C.invent(kinds(), Math.random), run = demo, i = 0;
    words.hidden = true;
    if (still.matches || s.length < 3) { add(s); return; }
    (function step() {
      if (run !== demo) return;
      for (var k = 0; k < 2 && i < s.length; k++) paper.mark(s, i++);
      if (i < s.length) requestAnimationFrame(step); else add(s);
    })();
  });
  undo.addEventListener('click', function () { demo++; if (strokes.length > kept) strokes.pop(); repaint(null); if (!strokes.length) forMe.focus(); });
  again.addEventListener('click', function () {
    if (isLetter) { location.href = '/draw'; return; }
    demo++; strokes = []; when = null; seed = newPlace(); repaint(null); forMe.focus();
  });

  save.addEventListener('click', function () {
    if (working) { tell('The brush is still working. Try again in a moment.'); return; }
    paper.finish();
    window.Sheet.keep(paper.showing(), 'pilgrimapp.org/draw', 'a-walk-i-drew.jpg').catch(function (e) { tell('The picture could not be saved. Try once more.'); console.error(e); });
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
    paper.hold(true); paper.dry();
    sheet.classList.remove('is-painting');
    var i = 0, k = 0, rest = 0;
    requestAnimationFrame(function step() {
      if (rest) rest--;
      else for (var n = 0; n < pace && i < from.length; n++) { paper.mark(from[i].hand, k++); if (k === from[i].hand.length) { i++; k = 0; rest = 12; break; } }
      if (i < from.length || rest) requestAnimationFrame(step);
      else { if (paper.waiting()) sheet.classList.add('is-painting'); paper.hold(false); }
    });
  }
  if (isLetter) {
    letter = C.open(location.hash.slice(1));
    window.addEventListener('hashchange', function () { location.reload(); });
    document.getElementById(letter ? 'sealed' : 'torn').hidden = false;
    if (letter) { ready(); document.getElementById('open').addEventListener('click', openLetter); }
  }
  // A line begun on the homepage comes along in the link, as a letter's do.
  var brought = isLetter ? null : C.open(location.hash.slice(1));
  if (brought) {
    strokes = brought.strokes.map(function (s) { return { s: s, hand: s, dry: false }; }); seed = brought.seed; when = brought.when;
    paper.rewet();
    repaint(null, function () { tell(C.hint(kinds())); if (location.search === '?send') send.click(); });
  }
  buttons();
})();
