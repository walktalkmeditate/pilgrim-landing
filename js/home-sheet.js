/* The homepage's painting, once someone touches it (js/walk-story-draw.js loads this). The paint
 * leaves the paper until only the walker is there; a line drawn on it becomes a country, with the
 * same brush as /draw, and the walker sets out across it. Nothing drawn is sent anywhere: it goes
 * to /draw in the link, after the #, if the visitor takes it there.
 */
(function () {
  'use strict';
  var C = window.DrawCore, S = window.Sheet;
  // The ground js/draw-paint.js lays under the walker: its height every 30 across, from 500.
  var GROUND = [1462, 1455, 1453, 1447, 1442, 1443, 1438, 1436, 1442, 1448, 1453, 1451, 1459], STANDS = 610, GOES = 800, STEPS = 14;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var sheet = document.querySelector('.ws-painting'), invite = sheet.querySelector('.ws-invite'), doors = sheet.closest('.walk-story-scene').querySelectorAll('.ws-year');
  var about = sheet.getAttribute('aria-label'), words = Array.from(doors, function (d) { return Array.from(d.childNodes); });
  var layer = null, paper = null, walker = null, brush = null, strokes = [], asked = 0, seed = 0, when = null, walked = false;

  function make(name, parent, className) { var e = document.createElement(name); if (className) e.className = className; if (parent) parent.appendChild(e); return e; }
  function say(first, second) { doors[0].replaceChildren.apply(doors[0], [].concat(first)); doors[1].replaceChildren.apply(doors[1], [].concat(second)); }
  function link(text, href, event) { var a = make('a'); a.textContent = text; a.href = href; a.setAttribute('data-umami-event', event); return a; }
  function back() { var b = make('button', null, 'ws-back'); b.type = 'button'; b.textContent = 'Put the painting back'; b.addEventListener('click', putBack); return b; }

  // The paper opens from where it was touched.
  function clear(at) {
    if (still.matches) return;
    var from = 0;
    layer.style.setProperty('--x', at.x + '%'); layer.style.setProperty('--y', at.y + '%');
    layer.classList.add('is-opening');
    (function step(now) {
      if (!layer) return;
      from = from || now || 0;
      var t = now ? Math.min(1, (now - from) / 1500) : 0;
      layer.style.setProperty('--open', (125 * t * (2 - t)).toFixed(1) + '%');
      if (t < 1) requestAnimationFrame(step); else layer.classList.remove('is-opening');
    })();
  }
  function wake(at) {
    if (layer) return;
    var painting, wet;
    layer = make('div', null, 'ws-sheet');
    painting = make('canvas', layer); wet = make('canvas', layer, 'ws-wet');
    painting.width = wet.width = C.W; painting.height = wet.height = C.H;
    painting.getContext('2d').drawImage(sheet.querySelector('.ws-ink--0'), 0, 0, C.W, C.H);
    walker = make('img', null, 'ws-walker'); walker.alt = ''; walker.src = '/assets/moon/walker.webp';
    sheet.insertBefore(layer, invite); sheet.insertBefore(walker, invite);
    invite.hidden = true; strokes = []; walked = false;
    seed = 1 + Math.floor(Math.random() * 900);
    var date = new Date(); when = C.when(date, C.isSouth(date.getFullYear()));
    paper = S.paper(painting, wet, function () { return strokes; });
    brush = brush || S.brush('/js/draw-worker.js', '/js/draw-paint.js', function (job) { return window.drawPaint(job.strokes, job.when, job.seed, null, true); });
    S.hand(layer, { may: function () { return true; }, begin: begin, mark: paper.mark, done: add, lost: paper.rewet });
    sheet.setAttribute('aria-label', 'A blank sheet of paper with a walker in a red hat on it, waiting');
    doors[0].setAttribute('role', 'status');
    say('Draw one line, any way you like.', back());
    clear(at);
    if (window.umami) window.umami.track('story-draw');
  }
  function putBack() {
    if (!layer) return;
    var gone = [layer, walker], held = doors[1].contains(document.activeElement);
    asked++; paper.stop(); layer = walker = paper = null; strokes = [];
    gone.forEach(function (e) { e.classList.add('is-gone'); setTimeout(function () { e.remove(); }, still.matches ? 0 : 900); });
    words.forEach(function (nodes, i) { doors[i].replaceChildren.apply(doors[i], nodes); });
    doors[0].removeAttribute('role'); sheet.setAttribute('aria-label', about); invite.hidden = false;
    if (held) doors[0].querySelector('a').focus({ preventScroll: true });
  }

  function begin() { asked++; paper.stop(); paper.rewet(); layer.classList.remove('is-painting'); }
  function add(s) {
    var line = { s: C.tidy(s), hand: s, dry: false }, first = !strokes.some(function (l) { return l.dry; }), id = ++asked, came = 0, mine = paper;
    strokes.push(line);
    var all = strokes.slice(), slowly = first && !still.matches;
    var starts = function () { layer.classList.remove('is-painting'); };
    layer.classList.add('is-painting');
    brush({ id: id, strokes: all.map(function (l) { return l.s; }), when: when, seed: seed, parts: slowly, alone: true }, function (image, of) {
      if (id !== asked) return;
      var now = of.map(function (i) { return all[i]; });
      mine.lay({ image: image, from: came++ ? now : S.SKY, now: now, last: 1300, start: starts });
    }).then(function (image) {
      if (id !== asked) return;
      mine.lay(came ? { image: image, from: S.FOOT, now: [], last: 1100, then: painted, start: starts } : { image: image, from: [line], now: all, last: 1800, then: painted, start: starts });
    }).catch(function (e) {
      if (id !== asked) return;
      putBack(); console.error(e);
      say('The brush would not load. Check your connection and try again.', words[1]);
    });
  }
  function painted() {
    var lines = strokes.map(function (l) { return l.s; }), at = '#' + C.seal({ strokes: lines, seed: seed, when: when, words: '' });
    sheet.setAttribute('aria-label', C.describe(lines.map(C.kindOf)));
    say([link('Keep drawing', '/draw' + at, 'story-keep-drawing'), ', or ', link('send it to someone', '/draw?send' + at, 'story-send-drawing')], back());
    setOff();
  }

  // The walker has somewhere to go now.
  function setOff() {
    if (walked || still.matches || !walker.animate) return;
    walked = true;
    var ground = function (x) { var i = (x - 500) / 30, a = Math.floor(i); return GROUND[a] + (GROUND[a + 1] - GROUND[a]) * (i - a); };
    var way = Array.from({ length: STEPS + 1 }, function (_, i) {
      var x = STANDS + ((GOES - STANDS) * i) / STEPS, lift = i % 2 ? 4 : 0;
      return { transform: 'translate(' + ((x - STANDS) / 10).toFixed(2) + 'cqw, ' + ((ground(x) - ground(STANDS) - lift) / 10).toFixed(2) + 'cqw) rotate(' + (i % 2 ? 2 : i && i < STEPS ? -1 : 0) + 'deg)', easing: 'ease-in-out' };
    });
    walker.animate(way, { duration: 6300, delay: 500, fill: 'forwards' });
  }

  // Whoever moves on without drawing leaves the painting as it was.
  function leave() { if (layer && !strokes.length) putBack(); }
  ['walkstory:scene', 'walkstory:leave'].forEach(function (name) { sheet.closest('.walk-story').addEventListener(name, leave); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (seen) { if (!seen[seen.length - 1].isIntersecting) leave(); }).observe(sheet);

  window.HomeSheet = { wake: wake };
})();
