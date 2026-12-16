/* /walk — the unroll: the current pilgrimage as a hand-scroll, read right to
 * left as the page scrolls down. js/walk-scroll-core.js decides where every
 * day sits; this file draws the paper and moves it.
 *
 * Pinned only when motion is allowed, sticky and svh exist, and the small
 * viewport is at least 560px tall; otherwise the journal below reads every
 * day, stacked. A frame reads the scroll position, then writes transforms:
 * the paper, the two ridges at slower speeds, the duck and its companion.
 * Boxes are measured only when the scroll is built, on load and on resize.
 */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var TILE = 2048;
  var STEP_PX = 6;
  var MIN_PINNED_H = 560;
  var EASE = 0.14;
  var DUCK_SRC = { walking: 'assets/duck/duck.gif', still: 'assets/duck/duck-still.png' };
  var LAYERS = { far: { speed: 0.78, lift: 0.15, smooth: 2.4 }, near: { speed: 0.9, lift: 0.07, smooth: 1.1 } };
  var WEATHER_WASH = ['rain', 'snow', 'fog', 'cloud'];
  var WEATHER_GROUND = ['rain', 'snow', 'fog'];

  var root, stage, paper, far, near, duck, live, probe, companion, crow;
  var opts = null, s = null, resizeTimer = 0, lastW = 0, lastH = 0, pendingPlace = null, lastPlace = null, noteRaf = 0;
  // The left edge of the tile being drawn: each tile draws in its own space
  // from 0, so its tile-sized ink filters (walk.html) fit it.
  var ox = 0;
  // Each tile carries its own washes, sized in pixels: a shared gradient's
  // percentages resolve against the hidden defs' empty box, not the tile.
  var washId = 0;
  var WASHES = { ridge: [[0.62, 0.16], [1, 0]], ground: [[0.7, 0.08], [1, 0]] };

  function make(tag, cls, parent) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (parent) parent.appendChild(el);
    return el;
  }

  function svg(tag, attrs, parent) {
    var el = document.createElementNS(SVG_NS, tag);
    Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(el);
    return el;
  }

  function capable() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    if (!window.CSS || !CSS.supports('position', 'sticky') || !CSS.supports('height', '100svh')) return false;
    return probe.offsetHeight >= MIN_PINNED_H;
  }

  function dark() { return document.documentElement.getAttribute('data-theme') === 'dark'; }

  function moonInto(el, date) {
    if (window.Moon) window.Moon.renderMoon(el, window.Moon.getMoonPhase(date), { isDark: dark() });
  }

  function noon(iso) { return new Date(iso + 'T12:00:00Z'); }

  // --- geometry ---

  function xOf(d) { return s.lay.paperW - d; }

  function tileX(d) { return (xOf(d) - ox).toFixed(1); }

  function yAt(d, lift, smooth) {
    var C = window.WalkScrollCore, h = 0;
    if (smooth) {
      for (var k = -4; k <= 4; k++) h += C.heightAt(s.lay, d + k * smooth / 4);
      h /= 9;
    } else {
      h = C.heightAt(s.lay, d);
    }
    return s.base - (lift || 0) - h * s.relief;
  }

  function linePath(d0, d1, lift, smooth) {
    var p = '';
    for (var d = d1; d > d0; d -= STEP_PX) p += (p ? 'L' : 'M') + tileX(d) + ' ' + yAt(d, lift, smooth).toFixed(1);
    return p + (p ? 'L' : 'M') + tileX(d0) + ' ' + yAt(d0, lift, smooth).toFixed(1);
  }

  function closeBelow(path, d0, d1) {
    return path + 'L' + tileX(d0) + ' ' + s.H + 'L' + tileX(d1) + ' ' + s.H + 'Z';
  }

  // --- the ground and the ridges, in tiles so only those near the screen draw ---

  function tiles(layer, draw) {
    var list = [];
    for (var x0 = 0; x0 < s.lay.paperW; x0 += TILE) {
      var x1 = Math.min(s.lay.paperW, x0 + TILE);
      var t = svg('svg', { width: x1 - x0 + 2, height: s.H, viewBox: '0 0 ' + (x1 - x0 + 2) + ' ' + s.H, 'aria-hidden': 'true' }, layer);
      t.style.left = x0 + 'px';
      ox = x0;
      t.washes = washes(t);
      draw(t, s.lay.paperW - x1, s.lay.paperW - x0);
      ox = 0;
      list.push({ el: t, x0: x0, x1: x1, shown: true });
    }
    return list;
  }

  function washes(t) {
    var defs = svg('defs', {}, t), ids = {};
    Object.keys(WASHES).forEach(function (name) {
      var id = 'walk-wash-' + (++washId);
      var g = svg('linearGradient', { id: id, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: 0, y2: s.H }, defs);
      WASHES[name].forEach(function (stop) {
        svg('stop', { offset: stop[0], 'stop-color': 'currentColor', 'stop-opacity': stop[1] }, g);
      });
      ids[name] = 'url(#' + id + ')';
    });
    return ids;
  }

  function drawRidge(cfg) {
    return function (t, d0, d1) {
      var lift = s.H * cfg.lift, smooth = s.lay.colW * cfg.smooth;
      svg('path', { class: 'walk-ridge', fill: t.washes.ridge, d: closeBelow(linePath(d0, d1, lift, smooth), d0, d1) }, t);
    };
  }

  function piece(t, d0, d1, from, to, cls) {
    var a = Math.max(d0, from), b = Math.min(d1, to);
    if (b - a >= 1) svg('path', { class: cls, d: linePath(a, b) }, t);
  }

  function drawGround(t, d0, d1) {
    var lay = s.lay, walked = s.opts.finished ? lay.paperW : lay.today;
    svg('path', { class: 'walk-ground-fill', fill: t.washes.ground, d: closeBelow(linePath(d0, d1), d0, d1) }, t);
    piece(t, d0, d1, 0, walked, 'walk-ground');
    if (!s.opts.finished) piece(t, d0, d1, walked, lay.paperW, 'walk-ground is-ahead');
    lay.stretches.forEach(function (w) {
      if (WEATHER_GROUND.indexOf(w.condition) >= 0) piece(t, d0, d1, w.from, w.to, 'walk-ground-over is-' + w.condition);
    });
  }

  // --- what is written and placed on the paper ---

  function drawWeather() {
    var lay = s.lay, top = s.H * 0.44;
    lay.stretches.forEach(function (w) {
      if (WEATHER_WASH.indexOf(w.condition) < 0) return;
      var h = yAt(w.to) - top;
      if (h < 20) return;
      if (w.condition === 'cloud') h = Math.min(h, s.H * 0.14);
      var el = make('div', 'walk-scroll-wash is-' + w.condition, paper);
      el.style.left = xOf(w.to + lay.colW * 0.35) + 'px';
      el.style.width = (w.to - w.from + lay.colW * 0.7) + 'px';
      el.style.top = top + 'px';
      el.style.height = h + 'px';
    });
    lay.days.forEach(function (p, i) {
      if (!i) return;
      var a = lay.days[i - 1].at;
      if (p.at - a < lay.colW * 0.5) return;
      var mid = (a + p.at) / 2, y = yAt(mid, s.H * 0.05, lay.colW);
      band(mid, y - s.H * 0.06, lay.colW * 1.8, s.H * 0.045, i % 2 ? '' : ' is-gold');
      band(mid, y + s.H * 0.015, lay.colW * 1.3, s.H * 0.03, '');
    });
  }

  function band(d, top, w, h, cls) {
    var el = make('div', 'walk-mist' + cls, paper);
    el.style.left = (xOf(d) - w / 2) + 'px';
    el.style.top = top + 'px';
    el.style.width = w + 'px';
    el.style.height = h + 'px';
  }

  function drawPreface() {
    var o = s.opts, p = o.pilgrimage || {}, sc = o.scroll || {};
    var name = p.name || sc.name || o.routeName || '';
    var first = s.lay.days.length ? s.lay.days[0].item : undefined;
    var pre = make('div', 'walk-scroll-preface', paper);
    make('div', 'walk-scroll-title', pre).textContent = p.nameJa || sc.nameJa || name;
    make('div', 'walk-scroll-subtitle', pre).textContent = window.WalkScrollCore.prefaceLine(name, first);
    pre.style.left = xOf(s.lay.preface) + 'px';
  }

  function drawSites() {
    var sc = s.opts.scroll, lay = s.lay;
    if (!sc || !sc.profile || !sc.profile.length) return;
    var made = sc.sites.map(function (site) {
      var d = window.WalkScrollCore.dAt(lay, site.km);
      var el = make('div', 'walk-site' + (!s.opts.finished && d > lay.today ? ' is-ahead' : ''), paper);
      if (typeof site.n === 'number') make('small', '', el).textContent = String(site.n);
      make('span', '', el).textContent = site.ja || site.name;
      make('i', '', el);
      el.style.left = xOf(d) + 'px';
      return { el: el, d: d };
    });
    made.forEach(function (m) { m.h = m.el.offsetHeight; });
    made.forEach(function (m) { m.el.style.top = (yAt(m.d) - m.h - 4) + 'px'; });
  }

  function drawDays() {
    var lay = s.lay, C = window.WalkCore, last = lay.days.length - 1;
    s.cols = lay.days.map(function (p, i) {
      var e = p.item, ja = C.kanjiFor(e), ongoing = i === last && s.opts.finished;
      var col = make('div', 'walk-scroll-day walk-scroll-day--' + e.kind, paper);
      col.style.left = (xOf(p.d) - lay.colW / 2) + 'px';
      col.style.width = lay.colW + 'px';
      var date = make('div', 'walk-scroll-date', col);
      var moon = make('span', 'walk-scroll-moon', date);
      make('span', '', date).textContent = e.kind === 'stillness' ? C.stillnessSpan(e, ongoing) : C.formatDate(e.date);
      var place = make('div', 'walk-scroll-place', col);
      place.textContent = e.stageName;
      if (ja) make('b', '', place).textContent = ja;
      if (e.kind === 'stillness' && ongoing && s.opts.watch) {
        make('div', 'walk-scroll-watch', col).textContent = 'watching ' + s.opts.watch.name + (s.opts.watch.ja ? ' · ' + s.opts.watch.ja : '');
      }
      make('div', 'walk-scroll-glyph', col).textContent = e.glyph || '';
      var c = { p: p, col: col, moon: moon, rest: null };
      if (e.kind === 'stillness') {
        c.rest = drawRest(col, e, moon);
      } else {
        make('p', 'walk-scroll-text', col).textContent = C.lineText(e);
        if (e.heard) make('div', 'walk-scroll-heard', col).textContent = '— ' + e.heard;
        moonInto(moon, noon(e.date));
      }
      if (e.kind === 'threshold' && ja) {
        var stamp = make('div', 'walk-scroll-stamp', paper);
        stamp.textContent = ja.slice(0, 4);
        stamp.style.left = (xOf(p.d) + lay.colW / 2 - 44) + 'px';
      }
      return c;
    });
    s.cols.forEach(function (c) { c.bottom = c.col.offsetTop + c.col.offsetHeight; });
    s.cols.forEach(thread);
  }

  // A fine line from a day's words down to its place; it leans when the
  // words were pushed along to make room.
  function thread(c) {
    var x1 = xOf(c.p.d), y1 = c.bottom + 10, x2 = xOf(c.p.at), y2 = yAt(c.p.at) - 8;
    if (y2 - y1 < 12) return;
    var left = Math.min(x1, x2) - 2, w = Math.abs(x2 - x1) + 4;
    var t = svg('svg', { class: 'walk-thread', width: w, height: y2 - y1, 'aria-hidden': 'true' }, paper);
    t.style.left = left + 'px';
    t.style.top = y1 + 'px';
    svg('line', { x1: x1 - left, y1: 0, x2: x2 - left, y2: y2 - y1 }, t);
  }

  // A long rest shows one line at a time: the scroll moves through them
  // while the paper holds still, and the buttons reach every one.
  function drawRest(col, item, moon) {
    var rest = { item: item, lines: item.lines.slice().reverse(), moon: moon, idx: -1, scrollIdx: -1 };
    rest.text = make('p', 'walk-scroll-text', col);
    rest.heard = make('div', 'walk-scroll-heard', col);
    var steps = make('div', 'walk-scroll-steps', col);
    var earlier = make('button', '', steps);
    rest.when = make('span', '', steps);
    var later = make('button', '', steps);
    earlier.type = later.type = 'button';
    earlier.textContent = '‹';
    later.textContent = '›';
    earlier.setAttribute('aria-label', 'An earlier day of rest');
    later.setAttribute('aria-label', 'A later day of rest');
    earlier.addEventListener('click', function () { showLine(rest, rest.idx - 1, true); });
    later.addEventListener('click', function () { showLine(rest, rest.idx + 1, true); });
    showLine(rest, 0, false);
    return rest;
  }

  function showLine(rest, i, announce) {
    i = Math.max(0, Math.min(rest.lines.length - 1, i));
    if (i === rest.idx) return;
    rest.idx = i;
    var line = rest.lines[i], C = window.WalkCore;
    rest.text.textContent = line.text;
    rest.heard.textContent = line.heard ? '— ' + line.heard : '';
    rest.when.textContent = C.formatDate(line.date);
    moonInto(rest.moon, noon(line.date));
    if (announce) live.textContent = C.formatDate(line.date) + '. ' + line.text;
  }

  function drawColophon() {
    var lay = s.lay, p = s.opts.pilgrimage;
    if (lay.colophon === null || !p) return;
    var seal = window.WalkCore.sealFor(p);
    var el = make('div', 'walk-scroll-colophon', paper);
    make('div', 'walk-scroll-seal is-' + seal.kind, el).textContent = seal.text;
    window.WalkScrollCore.colophonLines(p).forEach(function (line) {
      make('div', 'walk-scroll-colophon-line', el).textContent = line;
    });
    el.style.left = (xOf(lay.colophon) - 30) + 'px';
  }

  // Past a finished scroll, blank paper. When the duck's almanac says when it
  // may set out, the moons count down to that dark moon by quarters.
  function drawBlank() {
    var lay = s.lay, C = window.WalkScrollCore, dep = s.opts.departure;
    if (!lay.blank) return;
    if (dep && window.Moon) {
      var row = make('div', 'walk-scroll-moons', paper);
      C.quarterMoons(s.opts.now, Date.parse(dep + 'T12:00:00Z'), window.Moon.getMoonPhase).forEach(function (date) {
        var m = make('span', '', row);
        moonInto(m, date);
        s.blankMoons.push({ el: m, date: date });
      });
      row.style.left = xOf(lay.blank.from + lay.W * 0.6) + 'px';
      row.style.top = s.H * 0.32 + 'px';
      var when = make('p', 'walk-scroll-fog', paper);
      when.textContent = 'The duck may set out on ' + C.longDate(dep).replace(/, \d{4}$/, '') + '.';
      when.style.left = xOf(lay.blank.from + lay.W * 0.55) + 'px';
      when.style.top = s.H * 0.4 + 'px';
    }
    var fog = make('p', 'walk-scroll-fog', paper);
    fog.textContent = 'The next road is not chosen yet.';
    fog.style.left = xOf(lay.blank.from + lay.W * 0.55) + 'px';
    fog.style.top = s.H * (dep ? 0.46 : 0.42) + 'px';
  }

  // Each road's companion, never captioned: on Shikoku a second, inkless
  // walker beside the duck (Dōgyō Ninin); on Kumano the three-legged crow,
  // flying ahead once at the start (Yatagarasu).
  function drawCompanion() {
    var id = s.opts.companion;
    if (id === 'dogyo-ninin') {
      companion = make('img', 'walk-unroll-companion', stage);
      companion.alt = '';
      companion.width = companion.height = 44;
      companion.src = DUCK_SRC.still;
    } else if (id === 'yatagarasu') {
      crow = svg('svg', { class: 'walk-unroll-crow', viewBox: '0 0 64 40', width: 58, height: 36, 'aria-hidden': 'true' }, stage);
      svg('path', { d: 'M6 22C14 14 22 12 30 16C36 8 46 4 58 6C50 10 44 14 40 19C46 19 52 21 56 25C48 25 42 24 36 24C32 28 24 30 16 28C12 27 8 25 6 22Z' }, crow);
      svg('path', { d: 'M8 21L1 19.5L8 23.5Z' }, crow);
      svg('path', { class: 'walk-crow-legs', d: 'M23 28.5l-2 6M27 29l-1 6M31 28.5l0 6' }, crow);
    }
  }

  // --- building and moving ---

  function clear() {
    [paper, far, near].forEach(function (l) { while (l.firstChild) l.removeChild(l.firstChild); });
    if (companion) { companion.remove(); companion = null; }
    if (crow) { crow.remove(); crow = null; }
    if (s && s.raf) cancelAnimationFrame(s.raf);
    s = null;
  }

  function build() {
    clear();
    var W = stage.clientWidth, H = stage.clientHeight, sc = opts.scroll;
    var C = window.WalkScrollCore;
    var lay = C.layout({ items: opts.items, profile: sc && sc.profile ? sc.profile : [], km: sc ? sc.km : 0, W: W, H: H, finished: opts.finished });
    s = { opts: opts, lay: lay, map: C.scrollMap(lay), W: W, H: H, base: H * 0.84, relief: H * 0.26, cols: [], blankMoons: [], shown: 0, target: 0, last: 0, raf: 0, top: 0 };
    root.style.height = (s.map.total + H) + 'px';
    [paper, far, near].forEach(function (l) { l.style.width = lay.paperW + 'px'; });
    s.tiles = { far: tiles(far, drawRidge(LAYERS.far)), near: tiles(near, drawRidge(LAYERS.near)), paper: tiles(paper, drawGround) };
    drawWeather();
    drawPreface();
    drawSites();
    drawDays();
    drawColophon();
    drawBlank();
    drawCompanion();
    measure();
    s.shown = s.target = readTarget();
    render();
  }

  function measure() { if (s) s.top = root.getBoundingClientRect().top + window.scrollY; }

  function readTarget() { return Math.max(0, Math.min(s.map.total, window.scrollY - s.top)); }

  function show(list, tx) {
    var from = -tx - s.W * 0.5, to = -tx + s.W * 1.5;
    list.forEach(function (t) {
      var vis = t.x1 > from && t.x0 < to;
      if (vis !== t.shown) { t.shown = vis; t.el.style.display = vis ? '' : 'none'; }
    });
  }

  function place(el, x, y) { el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)'; }

  function render() {
    var C = window.WalkScrollCore, lay = s.lay;
    var at = s.map.at(s.shown);
    var tx = -s.map.span + at.pan;
    var tFar = tx * LAYERS.far.speed - s.map.span * (1 - LAYERS.far.speed);
    var tNear = tx * LAYERS.near.speed - s.map.span * (1 - LAYERS.near.speed);
    paper.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,0,0)';
    far.style.transform = 'translate3d(' + tFar.toFixed(1) + 'px,0,0)';
    near.style.transform = 'translate3d(' + tNear.toFixed(1) + 'px,0,0)';
    show(s.tiles.paper, tx);
    show(s.tiles.near, tNear);
    show(s.tiles.far, tFar);

    var ds = C.duckState(lay, at.pan, at.hold);
    var src = ds.still ? DUCK_SRC.still : DUCK_SRC.walking;
    if (duck.getAttribute('src') !== src) duck.setAttribute('src', src);
    place(duck, tx + xOf(ds.d) - 22, yAt(ds.d) - 42);
    if (companion) {
      var cd = Math.max(0, ds.d - 34);
      if (companion.getAttribute('src') !== src) companion.setAttribute('src', src);
      place(companion, tx + xOf(cd) - 22, yAt(cd) - 44);
    }
    if (crow) {
      var cx = s.W - lay.pre * 0.8 - 0.6 * at.pan;
      crow.style.visibility = cx < -90 ? 'hidden' : 'visible';
      place(crow, cx, s.H * 0.38 + Math.sin(at.pan / 80) * 5);
    }
    if (at.hold) {
      s.cols.forEach(function (c) {
        if (!c.rest || c.rest.item !== at.hold.item) return;
        var i = C.restIndex(c.rest.lines.length, at.hold.frac);
        if (i !== c.rest.scrollIdx) { c.rest.scrollIdx = i; showLine(c.rest, i, false); }
      });
    }
  }

  function frame(now) {
    s.raf = 0;
    var dt = s.last ? Math.min(64, now - s.last) : 16.7;
    s.last = now;
    s.target = readTarget();
    s.shown += (s.target - s.shown) * (1 - Math.pow(1 - EASE, dt / 16.7));
    if (Math.abs(s.target - s.shown) < 0.5) s.shown = s.target;
    render();
    if (!pendingPlace) lastPlace = readingPlace();
    if (s.shown !== s.target) s.raf = requestAnimationFrame(frame);
    else s.last = 0;
  }

  function onScroll() {
    if (s && !s.raf) s.raf = requestAnimationFrame(frame);
    notePlace();
  }

  function apply() {
    if (capable()) {
      root.hidden = false;
      document.body.classList.add('walk-unrolled');
      build();
    } else {
      clear();
      root.hidden = true;
      document.body.classList.remove('walk-unrolled');
    }
  }

  // Where the reader is: above the scroll, past it (kept as distance from the
  // page's foot), or on a day — the one nearest the middle of the screen when
  // pinned, the journal card across it when stacked.
  function readingPlace() {
    var y = window.scrollY;
    if (s && !root.hidden) {
      if (y < s.top) return { above: true };
      if (y > s.top + s.map.total) return { fromFoot: document.documentElement.scrollHeight - y };
      var i = window.WalkScrollCore.dayAt(s.lay, s.map.at(s.shown).pan);
      return i < 0 ? null : { date: s.lay.days[i].item.date };
    }
    var cards = Array.prototype.slice.call(document.querySelectorAll('.walk-journey [data-date]'));
    if (!cards.length) return null;
    var mid = window.innerHeight / 2;
    if (cards[0].getBoundingClientRect().top > mid) return { above: true };
    var last = cards[cards.length - 1].getBoundingClientRect();
    if (last.bottom < mid) return { fromFoot: document.documentElement.scrollHeight - y };
    var on = cards.filter(function (el) { var r = el.getBoundingClientRect(); return r.top <= mid && r.bottom >= mid; })[0];
    if (!on) on = cards.slice().sort(function (a, b) { return Math.abs(a.getBoundingClientRect().top - mid) - Math.abs(b.getBoundingClientRect().top - mid); })[0];
    return { date: on.dataset.date };
  }

  function restorePlace(place) {
    if (!place || place.above) return;
    if (place.fromFoot !== undefined) {
      window.scrollTo({ top: document.documentElement.scrollHeight - place.fromFoot, behavior: 'instant' });
    } else if (s && !root.hidden) {
      var days = s.lay.days, i = days.findIndex(function (p) { return p.item.date === place.date; });
      if (i < 0) return;
      var pan = Math.max(0, Math.min(s.map.span, days[i].d - s.W / 2));
      window.scrollTo({ top: s.top + s.map.scrollFor(pan), behavior: 'instant' });
      s.shown = s.target = readTarget();
      render();
    } else {
      var card = document.querySelector('.walk-journey [data-date="' + place.date + '"]');
      if (card) card.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }

  // iOS fires resize as its toolbar moves; only a new width or a new 100svh
  // is a new layout. Across a rebuild, pinning or unpinning, the reader stays
  // on the day they were reading. The place is taken at the first resize of
  // a burst: by the end of it the old layout's cached top is stale and the
  // eased frame has drifted.
  function onResize() {
    if (!pendingPlace) pendingPlace = lastPlace || readingPlace() || { above: true };
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      var place = pendingPlace;
      pendingPlace = null;
      var w = window.innerWidth, h = probe.offsetHeight;
      if (w === lastW && h === lastH) return;
      lastW = w;
      lastH = h;
      apply();
      restorePlace(place);
      lastPlace = place;
    }, 200);
  }

  // The reader's place, noted as they read (pinned: each eased frame;
  // stacked: once a frame of scrolling): when a resize starts, the new layout
  // has already moved everything under them.
  function notePlace() {
    if (noteRaf || pendingPlace || (s && !root.hidden)) return;
    noteRaf = requestAnimationFrame(function () {
      noteRaf = 0;
      if (!pendingPlace) lastPlace = readingPlace();
    });
  }

  // The stage clips its paper; it is never itself scrolled. A focused button
  // on paper off the screen would otherwise scroll it sideways for good, so
  // focus brings the reader to that day (or that rest) instead.
  function keepStage() {
    if (stage.scrollLeft || stage.scrollTop) { stage.scrollLeft = 0; stage.scrollTop = 0; }
  }

  function onFocus(e) {
    if (!s) return;
    var col = e.target.closest && e.target.closest('.walk-scroll-day');
    var c = col && s.cols.filter(function (x) { return x.col === col; })[0];
    if (!c) return;
    var hold = c.rest && s.map.holds.filter(function (h) { return h.item === c.rest.item; })[0];
    var at = hold ? (hold.start + hold.end) / 2 : s.map.scrollFor(Math.max(0, Math.min(s.map.span, c.p.d - s.W / 2)));
    window.scrollTo({ top: s.top + at, behavior: 'instant' });
    keepStage();
    s.shown = s.target = readTarget();
    render();
  }

  function repaint() {
    if (!s) return;
    s.cols.forEach(function (c) {
      if (c.rest) moonInto(c.rest.moon, noon(c.rest.lines[c.rest.idx].date));
      else moonInto(c.moon, noon(c.p.item.date));
    });
    s.blankMoons.forEach(function (m) { moonInto(m.el, m.date); });
  }

  function mount(o) {
    root = document.getElementById('walk-unroll');
    if (!root || !window.WalkScrollCore || !window.WalkCore) return false;
    stage = root.querySelector('.walk-unroll-stage');
    paper = root.querySelector('.walk-unroll-paper');
    far = root.querySelector('[data-depth="far"]');
    near = root.querySelector('[data-depth="near"]');
    duck = root.querySelector('.walk-unroll-duck');
    live = document.getElementById('walk-unroll-live');
    probe = make('div', 'walk-unroll-probe', document.body);
    opts = o;
    lastW = window.innerWidth;
    lastH = probe.offsetHeight;
    apply();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    stage.addEventListener('scroll', keepStage, { passive: true });
    paper.addEventListener('focusin', onFocus);
    window.addEventListener('load', function () { measure(); onScroll(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); onScroll(); });
    new MutationObserver(repaint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return !root.hidden;
  }

  function debug() {
    if (!s) return null;
    var i = window.WalkScrollCore.dayAt(s.lay, s.map.at(s.shown).pan);
    return { top: s.top, total: s.map.total, holds: s.map.holds, day: i < 0 ? null : s.lay.days[i].item.date };
  }

  window.WalkScroll = { mount: mount, debug: debug };
})();
