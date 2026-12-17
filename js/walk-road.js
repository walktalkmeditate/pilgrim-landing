/* /walk — the duck's road: each day a station down the page, newest at the
 * top, beside one brush stroke whose sway is the real height of the ground
 * it crossed. The stroke inks itself downward as the page is read; the
 * road's sacred places, the regions it crosses and a little mist are set
 * beside it. One road is mounted for the pilgrimage the duck is on, and one
 * more for each finished road unfurled from the shelf. Loaded after
 * js/walk-core.js and js/walk-road-core.js; feed text only ever reaches the
 * page as text.
 */
(function () {
  'use strict';

  var C = window.WalkCore;
  var R = window.WalkRoadCore;
  var SVG = 'http://www.w3.org/2000/svg';
  // The ink's leading edge, as a share of the screen's height.
  var FRONT = 0.74;
  // The stroke is drawn in bands this tall, each with its own filter: one
  // filter over a year of road would be one enormous surface.
  var TILE = 1600;
  var OVERLAP = 12;
  var STEP = 6;
  // Room past the last day for the bead, and the gap from the ribbon's edge
  // to its faint bristle lines.
  var BEAD_ROOM = 40;
  var BRISTLE_GAP = 1.6;
  var SITE_GAP = 30;
  var NARROW = 640;
  var SWAY = { wide: 60, narrow: 22 };
  var RESIZE_MS = 180;
  // A day's ceremony: more than this many days inked in one frame is a jump,
  // and so is a front that runs more than a screen and a half in 0.4 s (the
  // site scrolls smoothly, so a jump arrives a few days a frame); either
  // way they ink at once, without the show.
  var BURST = 2;
  var JUMP = { screens: 1.5, ms: 400 };
  var SEASON_KANJI = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };
  // A region's name stands in one column: its box is at least as tall as the
  // name at its largest, and tall enough for the name to stick.
  var REGION_CHAR = 100;
  var REGION_PAD = 60;
  var REGION_MIN = 360;
  var REGION_REACH = 60;
  var SEASON_GAP = 8;
  var HOME_S = 0.8;
  var END = { drawMs: 2600, pressAfterMs: 2300 };
  // The walker eases to the reader's front, sits within this reach of a
  // rest's ensō, holds its step a few frames before it sits, and leans into
  // the road's slope.
  var EASE_S = 0.11;
  var REST_REACH = 70;
  var SETTLE_FRAMES = 6;
  var LEAN = { span: 6, gain: 20, most: 8 };
  var STEP_PX = 11;
  var BOW_AFTER_MS = 600;
  var STAMP = { ms: 520, haloMs: 1400, bellMs: 240 };
  // The shapes laid across the road at a sacred place.
  var CROSS = {
    torii: 'M-15 -6 Q0 -9 15 -6 M-11 -1 L11 -1 M-8 -6 L-8 8 M8 -6 L8 8',
    roof: 'M-16 -1 Q-6 -4 0 -9 Q6 -4 16 -1 M-12 -1 L12 -1',
    cross: 'M-12 0 L12 0'
  };
  // The fixed top bar covers this much; the reader's place is below it.
  var TOPBAR = 72;
  var KANJI_AT = {
    1: [[20, 27]], 2: [[20, 18.5], [20, 33]], 3: [[27, 16], [27, 31], [13, 23.5]], 4: [[27, 16], [27, 31], [13, 16], [13, 31]],
    5: [[27, 12.5], [27, 23], [27, 33.5], [13, 17.5], [13, 28.5]], 6: [[27, 12.5], [27, 23], [27, 33.5], [13, 12.5], [13, 23], [13, 33.5]]
  };
  var KANJI_SIZE = { 1: 20, 2: 13, 3: 11.5, 4: 11.5, 5: 9.5, 6: 9.5 };
  var ENSO = { a0: -1.9, sweep: 5.6, r: 52, beadR: 36 };

  var roads = [];
  var mounted = 0;
  var listening = false;
  var frame = 0;
  var seen = { y: window.scrollY, h: window.innerHeight };

  function el(tag, cls, parent, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  function svg(tag, attrs, parent) {
    var e = document.createElementNS(SVG, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(e);
    return e;
  }

  function hidden(e) {
    e.setAttribute('aria-hidden', 'true');
    return e;
  }

  // A hanko for kanji (up to six, read in columns from the right), a
  // temple's number over 番, or a round goshuin ring for a name in Latin
  // letters.
  function seal(spec, parent, cls) {
    var g = svg('svg', { viewBox: '0 0 40 40', class: cls, 'aria-hidden': 'true' }, parent);
    if (spec.kind === 'number') {
      svg('path', { d: 'M3 3.6 L36.6 2.8 L37.2 36.8 L2.6 37.2 Z', class: 'walk-seal-ground' }, g);
      svg('text', { x: 20, y: 20, 'font-size': spec.text.length > 2 ? 12 : 15, class: 'walk-seal-kanji' }, g).textContent = spec.text;
      svg('text', { x: 20, y: 33.5, 'font-size': 10, class: 'walk-seal-kanji' }, g).textContent = '番';
      return g;
    }
    if (spec.kind === 'kanji') {
      var chars = Array.from(spec.text).slice(0, 6);
      svg('path', { d: 'M3 3.6 L36.6 2.8 L37.2 36.8 L2.6 37.2 Z', class: 'walk-seal-ground' }, g);
      chars.forEach(function (ch, i) {
        var at = KANJI_AT[chars.length][i];
        svg('text', { x: at[0], y: at[1], 'font-size': KANJI_SIZE[chars.length], class: 'walk-seal-kanji' }, g).textContent = ch;
      });
      return g;
    }
    svg('circle', { cx: 20, cy: 20, r: 18, class: 'walk-seal-ring' }, g);
    svg('circle', { cx: 20, cy: 20, r: 15.5, class: 'walk-seal-ring walk-seal-ring--inner' }, g);
    var name = svg('text', { x: 20, y: 22.4, 'font-size': 6.6, class: 'walk-seal-name' }, g);
    name.textContent = spec.text;
    if (Array.from(spec.text).length > 7) {
      name.setAttribute('textLength', '27');
      name.setAttribute('lengthAdjust', 'spacingAndGlyphs');
    }
    return g;
  }

  function moonGlyph(iso, parent) {
    if (!window.Moon) return;
    var g = svg('svg', { viewBox: '0 0 18 18', class: 'walk-moon-glyph', 'aria-hidden': 'true' }, parent);
    svg('circle', { cx: 9, cy: 9, r: 7.4, class: 'walk-moon-glyph-dark' }, g);
    svg('path', { d: R.moonPath(window.Moon.getMoonPhase(new Date(iso + 'T12:00:00Z')), 9, 9, 7.4), class: 'walk-moon-glyph-lit' }, g);
  }

  function dateLine(body, iso, text) {
    var p = el('p', 'walk-station-date', body);
    moonGlyph(iso, p);
    el('time', '', p, text).dateTime = iso;
  }

  function placeLine(body, name, ja) {
    var p = el('p', 'walk-station-place', body, name);
    if (ja) el('span', '', p, ja).lang = 'ja';
  }

  function dot(li) {
    var g = svg('svg', { viewBox: '0 0 30 30', class: 'walk-station-dot', 'aria-hidden': 'true' }, li);
    svg('circle', { cx: 15, cy: 15, r: 14, class: 'walk-station-dot-pool' }, g);
    svg('circle', { cx: 15, cy: 15, r: 8, class: 'walk-station-dot-ink', filter: 'url(#sumi-dot)' }, g);
  }

  function day(li, e) {
    dot(li);
    var ja = C.kanjiFor(e);
    if (e.kind === 'threshold' && ja) seal({ kind: 'kanji', text: ja }, li, 'walk-seal');
    var body = el('div', 'walk-station-body', li);
    dateLine(body, e.date, C.formatDate(e.date));
    placeLine(body, e.stageName, ja);
    var bits = [];
    if (e.weather) bits.push(e.weather);
    if (typeof e.kmSinceLastEntry === 'number' && e.kmSinceLastEntry > 0) bits.push(C.formatKm(e.kmSinceLastEntry) + ' km from the last offering');
    if (bits.length) el('p', 'walk-station-sub', body, bits.join(' · '));
    if (e.glyph) hidden(el('p', 'walk-station-glyph', body, e.glyph));
    var text = el('div', 'walk-station-text', body);
    (Array.isArray(e.paragraphs) ? e.paragraphs : []).forEach(function (t) { el('p', '', text, t); });
    if (e.heard) el('p', 'walk-station-heard', body, '— ' + e.heard);
    if (e.kind === 'letter' && e.author) el('p', 'walk-station-author', body, e.author);
    if (C.weatherCondition(e.weather) === 'rain') hidden(el('div', 'walk-station-rain', li));
  }

  function ensoPoint(r, a) {
    return [(70 + r * Math.cos(a)).toFixed(1), (70 + r * Math.sin(a)).toFixed(1)];
  }

  function stepButton(parent, glyph, label) {
    var bt = el('button', 'walk-rest-step', parent, glyph);
    bt.type = 'button';
    bt.setAttribute('aria-label', label);
    return bt;
  }

  // A rest is one still place: an ensō with a bead for each day there, and
  // one day's view at a time, stepped through with ‹ ›.
  function rest(li, item, ongoing, watch) {
    var lines = item.lines.slice().reverse();
    var b = R.beads(lines.length);
    var enso = svg('svg', { class: 'walk-enso', viewBox: '0 0 140 140', 'aria-hidden': 'true' }, li);
    var from = ensoPoint(ENSO.r, ENSO.a0), to = ensoPoint(ENSO.r, ENSO.a0 + ENSO.sweep);
    var arc = 'M' + from.join(' ') + 'A' + ENSO.r + ' ' + ENSO.r + ' 0 1 1 ' + to.join(' ');
    svg('path', { d: arc, class: 'walk-enso-stroke' }, enso);
    svg('path', { d: arc, class: 'walk-enso-dry' }, enso);
    var dots = [];
    for (var k = 0; k < b.count; k++) {
      var p = ensoPoint(ENSO.beadR, ENSO.a0 + 0.25 + (k + 0.5) / b.count * (ENSO.sweep - 0.5));
      dots.push(svg('circle', { cx: p[0], cy: p[1], r: b.r, class: 'walk-bead' }, enso));
    }
    var body = el('div', 'walk-station-body', li);
    el('p', 'walk-station-date', body, C.stillnessSpan(item, ongoing));
    placeLine(body, item.stageName, C.kanjiFor(item));
    if (ongoing && watch) {
      var w = el('p', 'walk-station-watch', body, 'watching ' + watch.name);
      if (watch.ja) {
        w.appendChild(document.createTextNode(' · '));
        el('span', '', w, watch.ja).lang = 'ja';
      }
    }
    // Every day's view lies unseen in the same cell, so the rest is as tall
    // as its tallest day: stepping never moves the road below it, nor the
    // buttons under the reader's finger.
    var view = el('div', 'walk-rest-view', body);
    var live = el('div', 'walk-rest-live', view);
    var glyph = hidden(el('p', 'walk-station-glyph', live));
    var text = el('p', 'walk-station-text', live);
    var heard = el('p', 'walk-station-heard', live);
    if (lines.length > 1) {
      var sizer = hidden(el('div', 'walk-rest-sizer', view));
      lines.forEach(function (line) {
        var each = el('div', '', sizer);
        el('p', 'walk-station-glyph', each, line.glyph || '◯');
        el('p', 'walk-station-text', each, line.text);
        if (line.heard) el('p', 'walk-station-heard', each, '— ' + line.heard);
      });
    }
    var steps = lines.length > 1 ? el('div', 'walk-rest-steps', body) : null;
    var earlier = steps && stepButton(steps, '‹', 'An earlier day of rest');
    var when = steps && el('time', '', steps);
    var later = steps && stepButton(steps, '›', 'A later day of rest');
    var idx = lines.length - 1;
    function show(i) {
      if (i < 0 || i >= lines.length) return;
      idx = i;
      var line = lines[idx];
      glyph.textContent = line.glyph || '◯';
      text.textContent = line.text;
      heard.textContent = line.heard ? '— ' + line.heard : '';
      heard.hidden = !line.heard;
      var lit = Math.floor(idx / b.per);
      dots.forEach(function (d, n) { d.classList.toggle('is-now', n === lit); });
      if (!steps) return;
      when.textContent = C.formatDate(line.date);
      when.dateTime = line.date;
      earlier.setAttribute('aria-disabled', String(idx === 0));
      later.setAttribute('aria-disabled', String(idx === lines.length - 1));
    }
    show(idx);
    if (!steps) return;
    // Live only after the first paint, so arriving is not announced and
    // every step after it is.
    text.setAttribute('aria-live', 'polite');
    when.setAttribute('aria-live', 'polite');
    earlier.addEventListener('click', function () { show(idx - 1); });
    later.addEventListener('click', function () { show(idx + 1); });
  }

  function plate(host, p) {
    var box = el('div', 'walk-road-plate', host);
    seal(C.sealFor(p), box, 'walk-plate-seal');
    var words = el('div', 'walk-road-plate-words', box);
    R.colophonLines(p).forEach(function (line, i) { el(i === 0 ? 'h2' : 'p', i === 0 ? 'walk-road-plate-title' : '', words, line); });
  }

  function origin(host, oldest, ctx) {
    var p = el('p', 'walk-origin', host);
    hidden(el('span', 'walk-origin-duck', p, '鴨'));
    el('span', '', p, C.originLine(oldest, ctx));
  }

  function line(pts) {
    return 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L');
  }

  function tiles(s, pts, width) {
    while (s.ink.firstChild) s.ink.removeChild(s.ink.firstChild);
    s.tiles = [];
    if (pts.length < 2) return;
    var wet = [];
    s.anchors.forEach(function (a, i) {
      if (i < s.anchors.length - 1 && C.weatherCondition(a.item.weather) === 'rain') wet.push([a.y, s.anchors[i + 1].y]);
    });
    var tall = TILE + OVERLAP;
    for (var top = Math.floor(s.inkTop / TILE) * TILE; top < s.H + BEAD_ROOM; top += TILE) {
      var key = s.id + '-' + (top / TILE);
      var tile = svg('svg', { class: 'walk-road-tile', width: width, height: tall, viewBox: '0 ' + top + ' ' + width + ' ' + tall }, s.ink);
      tile.style.top = top + 'px';
      var defs = svg('defs', {}, tile);
      // Over the whole band in user space: a level stretch of road has no
      // height for a bounding-box filter region to grow from.
      var fiber = svg('filter', { id: key + '-fiber', filterUnits: 'userSpaceOnUse', x: 0, y: top, width: width, height: tall }, defs);
      // Stretched along the road, so the ribbon's edges break like a dry brush.
      svg('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.35 0.05', numOctaves: 2, seed: 11, result: 'n' }, fiber);
      svg('feDisplacementMap', { in: 'SourceGraphic', in2: 'n', scale: 1.8 }, fiber);
      var clip = svg('clipPath', { id: key + '-clip' }, defs);
      var rect = svg('rect', { x: 0, y: top, width: width, height: 0 }, clip);
      var g = svg('g', { 'clip-path': 'url(#' + key + '-clip)' }, tile);
      var lo = top - STEP, hi = top + tall + STEP, idx = [];
      pts.forEach(function (p, i) { if (p[1] >= lo && p[1] <= hi) idx.push(i); });
      if (idx.length > 1) {
        var slice = idx.map(function (i) { return pts[i]; }), ws = idx.map(function (i) { return s.widths[i]; });
        var edge = function (side) { return line(slice.map(function (p, k) { return [p[0] + side * (ws[k] / 2 + BRISTLE_GAP), p[1]]; })); };
        svg('path', { class: 'walk-road-glow', d: line(slice) }, g);
        svg('path', { class: 'walk-road-ribbon', d: R.ribbonPath(slice, ws), filter: 'url(#' + key + '-fiber)' }, g);
        svg('path', { class: 'walk-road-bristle', d: edge(-1) }, g);
        svg('path', { class: 'walk-road-bristle walk-road-bristle--r', d: edge(1) }, g);
        wet.forEach(function (span) {
          var bit = slice.filter(function (p) { return p[1] >= span[0] && p[1] <= span[1]; });
          if (bit.length > 1) svg('path', { class: 'walk-road-bleed', d: line(bit) }, g);
        });
      }
      s.tiles.push({ top: top, rect: rect, shown: -1 });
    }
  }

  // A small torii, temple roof or cross laid across the stroke at a sacred
  // place, drawn as the ink reaches it.
  function crossbar(s, p) {
    var kind = C.siteMark(p.site.kind) || (typeof p.site.n === 'number' ? 'roof' : 'torii');
    var c = svg('svg', { class: 'walk-road-cross', viewBox: '-20 -12 40 24', width: 40, height: 24, 'aria-hidden': 'true' }, s.margin);
    c.style.left = (s.xAt(p.y) - 20).toFixed(1) + 'px';
    c.style.top = (p.y - 12) + 'px';
    svg('path', { d: CROSS[kind] || CROSS.cross, pathLength: 1 }, c);
    return c;
  }

  function margins(s, width, tops) {
    while (s.margin.firstChild) s.margin.removeChild(s.margin.firstChild);
    s.marks = [];
    R.sitesAlong(s.sites, s.anchors, SITE_GAP).forEach(function (p) {
      var m = el('div', 'walk-site', s.margin);
      var sealEl = typeof p.site.n === 'number' ? seal({ kind: 'number', text: String(p.site.n) }, m, 'walk-site-seal') : null;
      var name = el('span', 'walk-site-name', m, p.site.ja || p.site.name);
      if (p.site.ja) name.lang = 'ja';
      m.style.top = p.y + 'px';
      m.style.right = Math.round(width - s.xAt(p.y) + 26) + 'px';
      s.marks.push({ el: m, y: p.y, cross: crossbar(s, p), seal: sealEl });
    });
    s.regionCount = 0;
    s.runs = R.regionsAlong(s.regions, s.anchors, s.offName);
    s.runs.forEach(function (run) {
      var box = el('div', 'walk-region', s.margin);
      var chars = Array.from(run.text).length;
      box.style.top = Math.round(run.top - 40) + 'px';
      box.style.height = Math.round(Math.max(run.bottom - run.top + 80, REGION_MIN, chars * REGION_CHAR + REGION_PAD)) + 'px';
      el('span', '', box, run.text).lang = 'ja';
      s.regionCount++;
    });
    // Between two days, what passed: days unwalked, a season turned. The
    // quiet gaps between the others get mist, every other one.
    s.notes = [];
    var gapAt = function (i) {
      var above = s.lis[i].querySelector('.walk-station-body');
      var gapTop = above ? tops[i] + above.offsetTop + above.offsetHeight : tops[i];
      return Math.round((gapTop + tops[i + 1]) / 2);
    };
    for (var i = 0; i < s.lis.length - 1; i++) {
      var note = s.gaps[i];
      if (note) {
        var y = gapAt(i);
        var n = el('p', 'walk-road-gap', s.margin, note.text);
        n.style.top = y + 'px';
        s.notes.push({ el: n, y: y });
        if (note.season) {
          var k = hidden(el('span', 'walk-road-season', s.margin, SEASON_KANJI[note.season]));
          k.lang = 'ja';
          k.style.top = y + 'px';
          standAside(k, s.marks);
          s.notes.push({ el: k, y: y });
        }
      } else if (i % 2 === 1) {
        el('div', 'walk-mist' + (i % 4 === 1 ? ' walk-mist--gold' : ''), s.margin).style.top = gapAt(i) + 'px';
      }
    }
  }

  // A season's kanji moves up or down, whichever is shorter, off a sacred
  // place's name it would sit behind. Hidden on a phone, it has no box.
  function standAside(k, marks) {
    var a = k.getBoundingClientRect();
    if (!a.width) return;
    marks.some(function (m) {
      var b = m.el.getBoundingClientRect();
      if (a.left >= b.right || b.left >= a.right || a.top >= b.bottom || b.top >= a.bottom) return false;
      var up = b.top - a.bottom - SEASON_GAP, down = b.bottom - a.top + SEASON_GAP;
      k.style.top = parseFloat(k.style.top) + (-up < down ? up : down) + 'px';
      return true;
    });
  }

  function sizeOf(s) {
    return s.road.clientWidth + 'x' + s.road.offsetHeight;
  }

  function draw(s) {
    if (!s.lis.length) return;
    var box = s.road.getBoundingClientRect();
    var width = s.road.clientWidth;
    var axis = parseFloat(getComputedStyle(s.road).getPropertyValue('--road-x')) || 170;
    var amp = width < NARROW ? SWAY.narrow : SWAY.wide;
    s.top = box.top + window.scrollY;
    var tops = s.lis.map(function (li) { return li.getBoundingClientRect().top - box.top; });
    s.anchors = s.lis.map(function (li, i) {
      var mark = li.querySelector('.walk-station-dot, .walk-enso');
      var r = mark.getBoundingClientRect();
      return { y: Math.round(r.top + r.height / 2 - box.top), km: s.kms[i], li: li, item: s.items[i] };
    });
    s.inkTop = s.anchors[0].y;
    s.H = s.anchors[s.anchors.length - 1].y;
    var sway = R.strokePoints(s.anchors, s.height, amp, s.inkTop, Math.max(s.inkTop, s.H), STEP);
    s.xAt = function (y) {
      var k = Math.max(0, Math.min(sway.length - 1, Math.round((y - s.inkTop) / STEP)));
      return axis + sway[k][0];
    };
    s.anchors.forEach(function (a) { a.li.style.setProperty('--sway', (s.xAt(a.y) - axis).toFixed(1) + 'px'); });
    var pts = sway.map(function (p) { return [axis + p[0], p[1]]; });
    s.widths = R.brushWidths(pts, s.anchors.map(function (a) { return a.y; }), function (y) {
      return !!s.height && R.kmAtY(s.anchors, y) === null;
    }, width < NARROW);
    tiles(s, pts, width);
    margins(s, width, tops);
    // The road ends in an ensō on its own axis, on the line where it began;
    // 鴨 stands beside it as the closing seal.
    var line = s.host.querySelector('.walk-origin');
    var l = line && line.getBoundingClientRect();
    if (l && l.height) line.style.setProperty('--sway', (s.xAt(s.H) - axis).toFixed(1) + 'px');
    s.originAt = l && l.height ? { x: s.xAt(s.H), y: l.top + l.height / 2 - box.top } : null;
    s.size = sizeOf(s);
    s.next = 0;
    s.markNext = 0;
    s.noteNext = 0;
    tick(s, true);
  }

  function onScreen(s, y) {
    var docY = s.top + y;
    return docY > seen.y - 40 && docY < seen.y + seen.h + 40;
  }

  // The seal is pressed: it drops, overshoots and settles, a vermilion halo
  // blooms from its own center, and with sound on a bell rings.
  function press(el, rot) {
    el.animate([
      { transform: 'translateY(-10px) scale(1.55) rotate(' + (rot + 12) + 'deg)', filter: 'blur(1.2px)', opacity: 0 },
      { transform: 'scale(0.93) rotate(' + rot + 'deg)', filter: 'blur(0)', opacity: 1, offset: 0.6 },
      { transform: 'scale(1.025) rotate(' + rot + 'deg)', offset: 0.82 },
      { transform: 'rotate(' + rot + 'deg)', opacity: 0.92 }
    ], { duration: STAMP.ms, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'backwards' });
  }

  function stamp(s, el, bellIndex, soft) {
    if (!el || s.reduce) return;
    s.stamps++;
    press(el, el.classList.contains('walk-site-seal') ? 0 : -6);
    var halo = svg('circle', { cx: 20, cy: 20, r: 28, fill: 'url(#seal-halo)', class: 'walk-seal-halo' });
    el.insertBefore(halo, el.firstChild);
    halo.animate([{ transform: 'scale(.4)', opacity: 0.55 }, { transform: 'scale(1.9)', opacity: 0 }],
      { duration: STAMP.haloMs, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' }).onfinish = function () { halo.remove(); };
    setTimeout(function () { if (window.WalkSound) window.WalkSound.bell(bellIndex, soft); }, STAMP.bellMs);
  }

  // Where the road began: an ensō draws at the road's foot, the walker sits
  // in it, and 鴨 beside it is pressed.
  function ending(s) {
    s.ended = true;
    var line = s.host.querySelector('.walk-origin');
    var mark = line && line.querySelector('.walk-origin-duck');
    if (!mark) return;
    var ring = svg('svg', { class: 'walk-road-ending-enso', viewBox: '0 0 140 140', 'aria-hidden': 'true' });
    line.insertBefore(ring, line.firstChild);
    var a0 = -1.5, a1 = a0 + 5.7, r = 58;
    var at = function (a) { return (70 + r * Math.cos(a)).toFixed(1) + ' ' + (70 + r * Math.sin(a)).toFixed(1); };
    var stroke = svg('path', { d: 'M' + at(a0) + 'A' + r + ' ' + r + ' 0 1 1 ' + at(a1), pathLength: 1, class: 'walk-road-ending-stroke' }, ring);
    if (s.reduce) return;
    stroke.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: END.drawMs, easing: 'cubic-bezier(.42,.04,.3,1)', fill: 'both' });
    setTimeout(function () {
      press(mark, 0);
      if (window.WalkSound) window.WalkSound.bell(0, false);
    }, END.pressAfterMs);
  }

  function tick(s, force) {
    if (!s.anchors.length) return;
    var f = s.reduce ? Infinity : seen.y + seen.h * FRONT - s.top;
    if (f <= s.front && !force) return;
    var was = s.front;
    if (f > s.front) s.front = f;
    var front = s.front;
    var now = performance.now();
    s.pace.push({ t: now, front: was });
    while (s.pace.length > 1 && s.pace[0].t < now - JUMP.ms) s.pace.shift();
    var running = front - s.pace[0].front > seen.h * JUMP.screens;
    s.tiles.forEach(function (t) {
      // Each band shows only its own 1600 px; the overlap is room for the
      // filter, and drawn twice it would darken every seam.
      var h = Math.max(0, Math.min(TILE, Math.ceil(front - t.top)));
      if (h !== t.shown) { t.rect.setAttribute('height', h); t.shown = h; }
    });
    var from = s.next;
    while (s.next < s.anchors.length && s.anchors[s.next].y < front + 8) s.next++;
    var crossed = s.next - from;
    for (var i = from; i < s.next; i++) {
      var a = s.anchors[i];
      if (force || running || crossed > BURST) a.li.classList.add('is-quiet');
      else if (onScreen(s, a.y)) stamp(s, a.li.querySelector('.walk-seal'), i, false);
      a.li.classList.add('is-inked');
    }
    var markFrom = s.markNext;
    while (s.markNext < s.marks.length && s.marks[s.markNext].y < front) s.markNext++;
    for (var j = markFrom; j < s.markNext; j++) {
      var m = s.marks[j];
      m.el.classList.add('is-inked');
      m.cross.classList.add('is-inked');
      if (!force && !running && s.markNext - markFrom <= BURST && onScreen(s, m.y)) stamp(s, m.seal, j + 2, true);
    }
    while (s.noteNext < s.notes.length && s.notes[s.noteNext].y < front) s.notes[s.noteNext++].el.classList.add('is-inked');
    var y = Math.min(s.H, Math.max(s.inkTop, front));
    var k = Math.max(0, Math.min(s.widths.length - 1, Math.round((y - s.inkTop) / STEP)));
    s.head.style.transform = 'translate(' + s.xAt(y).toFixed(1) + 'px, ' + Math.round(y) + 'px) scale(' + ((s.widths[k] || R.BASE_W) / R.BASE_W).toFixed(2) + ')';
    s.head.classList.toggle('is-done', front >= s.H);
    if (front >= s.H && !s.ended) ending(s);
    if (s.onRegion && s.runs) {
      // Past the road's foot the ink crosses no province, and the wash lifts.
      var at = Math.max(s.inkTop, front), here = null;
      s.runs.forEach(function (run) { if (at >= run.top - REGION_REACH && at <= run.bottom + REGION_REACH) here = run.text; });
      if (here !== s.region) { s.region = here; s.onRegion(here); }
    }
  }

  // The duck walks the road at the reader's front: it steps only while the
  // page moves, sits in each rest's ensō, and bows where the road began.
  function walk(s, dt) {
    if (!s.walker || !s.anchors.length) return false;
    var target = Math.min(s.H, Math.max(s.inkTop, seen.y + seen.h * FRONT - s.top));
    var prev = s.at === undefined ? target : s.at;
    s.at = prev + (target - prev) * (1 - Math.exp(-dt / EASE_S));
    var y = s.at, restAt = null;
    for (var i = 0; i < s.anchors.length; i++) {
      var a = s.anchors[i];
      if (a.item.kind === 'stillness' && Math.abs(y - a.y) < REST_REACH) { restAt = a; break; }
    }
    var end = y >= s.H - 3;
    s.settle = restAt || end ? s.settle + 1 : 0;
    var sitting = s.settle > SETTLE_FRAMES;
    var py = sitting && restAt ? restAt.y : y;
    var px = s.xAt(py);
    // At the road's foot the walker crosses from the last day into the
    // ensō round 鴨 and settles there.
    s.homing = end && s.originAt ? Math.min(1, s.homing + dt / HOME_S) : 0;
    if (s.homing) {
      var e = s.homing * s.homing * (3 - 2 * s.homing);
      px += (s.originAt.x - px) * e;
      py += (s.originAt.y - py) * e;
    }
    var lean = sitting ? 0 : Math.max(-LEAN.most, Math.min(LEAN.most, (s.xAt(py + LEAN.span) - s.xAt(py - LEAN.span)) / (2 * LEAN.span) * LEAN.gain));
    s.walkerBox.style.transform = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px) rotate(' + lean.toFixed(1) + 'deg)';
    s.walkerBox.classList.toggle('is-sitting', sitting);
    s.walker.pose(sitting ? 'gassho' : 'walking');
    if (!sitting && Math.abs(s.at - prev) > 0.25) s.walker.step(y / STEP_PX); else s.walker.still();
    if (end && sitting && (s.homing >= 1 || !s.originAt) && !s.bowed) {
      s.bowed = true;
      setTimeout(function () { s.walker.bow(); }, BOW_AFTER_MS);
    }
    if (!end) s.bowed = false;
    return Math.abs(target - s.at) > 0.5 || (s.settle > 0 && !sitting) || (s.homing > 0 && s.homing < 1);
  }

  var lastNow = 0;
  function frameLoop(now) {
    frame = 0;
    var dt = Math.min(0.05, (now - (lastNow || now)) / 1000);
    lastNow = now;
    seen.y = window.scrollY;
    seen.h = window.innerHeight;
    var more = false;
    roads.forEach(function (s) { tick(s, false); if (walk(s, dt || 0.016)) more = true; });
    if (more) frame = requestAnimationFrame(frameLoop); else lastNow = 0;
  }

  function onScroll() {
    if (!frame) frame = requestAnimationFrame(frameLoop);
  }

  // Where the reader is, from positions measured at the last draw and the
  // last scroll seen: by the time a resize event fires, the page it is
  // about has already changed.
  function readingPlace() {
    var line = seen.y + TOPBAR;
    for (var r = 0; r < roads.length; r++) {
      var s = roads[r];
      for (var i = 0; i < s.anchors.length; i++) {
        var docY = s.top + s.anchors[i].y;
        if (docY > line) return docY - seen.y < seen.h ? { road: s, index: i, offset: docY - seen.y } : null;
      }
    }
    return null;
  }

  function keepPlace(place) {
    if (!place || roads.indexOf(place.road) < 0 || !place.road.anchors[place.index]) return;
    // A cut, not the site's smooth scroll: the reader should not watch the
    // page travel back to where they already were.
    window.scrollTo({ top: Math.max(0, place.road.top + place.road.anchors[place.index].y - place.offset), behavior: 'instant' });
  }

  function listen() {
    if (listening) return;
    listening = true;
    addEventListener('scroll', onScroll, { passive: true });
    var timer = 0, place = null;
    addEventListener('resize', function () {
      if (!timer) place = readingPlace();
      clearTimeout(timer);
      timer = setTimeout(function () {
        timer = 0;
        var moved = roads.filter(function (s) { return sizeOf(s) !== s.size; });
        moved.forEach(draw);
        if (moved.length) keepPlace(place);
        seen.y = window.scrollY;
        seen.h = window.innerHeight;
        roads.forEach(function (s) { tick(s, true); });
        place = null;
      }, RESIZE_MS);
    });
  }

  function mount(host, o) {
    var items = o.items || [];
    var profile = o.scroll && o.scroll.profile && o.scroll.profile.length ? o.scroll.profile : [];
    if (o.plate) plate(host, o.plate);
    var road = el('div', 'walk-road', host);
    var ink = hidden(el('div', 'walk-road-ink', road));
    var head = hidden(el('span', 'walk-road-bead', road));
    var margin = hidden(el('div', 'walk-road-margin', road));
    var list = el('ol', 'walk-stations', road);
    list.setAttribute('aria-label', o.label || 'The duck’s days');
    var lis = items.map(function (item, i) {
      var li = el('li', 'walk-station', list);
      li.dataset.kind = item.kind;
      li.dataset.date = item.date;
      li.dataset.season = C.seasonOf(item.date);
      if (item.kind === 'stillness') {
        li.classList.add('walk-station--rest');
        rest(li, item, i === 0 && !!o.ongoingRest, o.watch || null);
      } else {
        day(li, item);
      }
      return li;
    });
    // What passed between two days is read in the list, after the newer
    // day, where the margin shows it.
    var gaps = items.slice(0, -1).map(function (item, i) {
      var note = C.gapNote(item, items[i + 1]);
      if (note) el('p', 'walk-sr', lis[i], note.text);
      return note;
    });
    if (o.origin && items.length) origin(host, items[items.length - 1], o.origin);
    var s = {
      id: 'walk-road-' + (++mounted),
      host: host, road: road, ink: ink, head: head, margin: margin, lis: lis, items: items, gaps: gaps,
      kms: o.kms || R.placeDays(items, profile),
      height: R.heightScale(profile),
      sites: (o.scroll && o.scroll.sites) || [],
      regions: (o.scroll && o.scroll.regions) || [],
      offName: (o.scroll && o.scroll.nameJa) || null,
      reduce: !!o.reduce,
      front: o.reduce ? Infinity : 0,
      anchors: [], tiles: [], marks: [], widths: [], regionCount: 0, next: 0, markNext: 0, size: '',
      stamps: 0, settle: 0, homing: 0, pace: [], notes: [], noteNext: 0, onRegion: o.onRegion || null
    };
    if (o.walker && window.WalkDuck && !o.reduce) {
      s.walkerBox = hidden(el('div', 'walk-road-walker', road));
      s.walker = window.WalkDuck.create({ pose: 'walking' });
      s.walker.el.classList.add('is-walking');
      s.walkerBox.appendChild(s.walker.el);
    }
    road.addEventListener('focusin', function (e) {
      var li = e.target.closest && e.target.closest('.walk-station');
      if (!li) return;
      s.front = Math.max(s.front, li.getBoundingClientRect().bottom - road.getBoundingClientRect().top);
      tick(s, true);
    });
    roads.push(s);
    seen.y = window.scrollY;
    seen.h = window.innerHeight;
    draw(s);
    if (document.fonts && document.fonts.status !== 'loaded') {
      document.fonts.ready.then(function () { if (roads.indexOf(s) >= 0) draw(s); });
    }
    listen();
    onScroll();
    return {
      redraw: function () { draw(s); },
      destroy: function () { var i = roads.indexOf(s); if (i >= 0) roads.splice(i, 1); }
    };
  }

  function debug() {
    return roads.map(function (s) {
      return {
        top: s.top, height: s.H, front: s.front, inked: s.next, stations: s.anchors.length, sites: s.marks.length, regions: s.regionCount, tiles: s.tiles.length,
        stamps: s.stamps, notes: s.notes.length, ended: !!s.ended, walker: s.walker ? { y: Math.round(s.at || 0), sitting: s.walkerBox.classList.contains('is-sitting'), bowed: !!s.bowed } : null
      };
    });
  }

  window.WalkRoad = { mount: mount, seal: seal, debug: debug };
})();
