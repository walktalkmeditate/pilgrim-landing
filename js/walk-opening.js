/* /walk — the opening: the duck where it is right now, under its own sky,
 * among the real hills of its road and beside what it watches. Everything
 * shown comes from WalkCore.openingState and the road's baked scroll; this
 * file writes it into walk.html's #walk-opening. Loaded after
 * js/walk-core.js, js/walk-road-core.js and js/sunpath-math.js, before
 * js/walk.js.
 */
(function () {
  'use strict';

  var SVG = 'http://www.w3.org/2000/svg';
  // The moon's center stays clear of the fixed top bar by about half its
  // drawn size (32px canvas at scale 1.4).
  var MOON_CLEAR_TOP = 84;
  // On a wide screen the words hold the left of the sky and the far ridge
  // can rise to 40% of it, so the moon keeps to the sky above and right.
  var MOON_SKY_BOTTOM = 40;
  var MOON_MIN_X = 62;
  var MOON_PHONE_X = 58;
  var NARROW = 640;
  var VIEW = { w: 1000, h: 620 };
  var FAR = { base: 300, amp: 190 };
  var MID = { base: 455, amp: 220 };
  var STEPS = 200;
  var RELAYOUT_MS = 200;
  // The ground line's own viewBox in walk.html (0 0 1200 120).
  var GROUND = { w: 1200, h: 120, samples: 60 };
  var DUCK_BOX = 128;
  var DUCK_FEET = 0.84;
  var DUCK_FRAC = { least: 0.12, most: 0.46 };
  var ROAD_X = 170;
  var ARRIVAL_MS = 4200;
  var LAMP_LIGHT = { after: 2600, each: 260 };
  // The halo of each light: the moon cooler on a light page's day, warmer
  // under the duck's dark sky; the sun always warm.
  var MOON_GLOW = { dark: '243, 236, 216', light: '255, 255, 255' };
  var SUN_GLOW = '255, 236, 196';
  var SUN_UP = 2;
  var RAYS = 14;
  var NOTE_BELOW = 46;
  var DEPTH = { moon: 0.1, scene: 0.75, sway: 26, ease: 0.12 };
  // Where the duck's paper lantern hangs in its 594-unit drawing.
  var LANTERN = { x: 150, y: 467, grid: 594 };
  var PEEK = { reach: 0.4, lift: 1.6, ms: 2600 };
  var WADDLE = 4.6;
  // The path from the duck's feet into the road: thin at the duck, swelling
  // toward the reader by the hero's foot, drawn down after the duck settles.
  var PATH = { samples: 90, from: 0.8, swell: 4.6, drift: 14, drawMs: 2200, delayMs: 1300 };
  var CEDAR_SWAY = { gust: 1.8, own: 0.6, rate: 0.9 };
  // What the sky's life reads every frame is kept here, measured only when
  // the opening is laid out.
  var hero = { duckAt: null, lanternAt: null, lightAt: null, lit: false, width: 1, height: 1, lamps: [], shower: null, pathStart: null };
  var MARKS = {
    torii: 'M0.5 2.2h11M2 4.4h8M3 2.2v8.6M9 2.2v8.6',
    roof: 'M0.5 5L6 1.5L11.5 5M2 5v5.6M10 5v5.6M1 10.6h10',
    spire: 'M6 0.5v3M4.8 1.6h2.4M3 10.6V6L6 3.5L9 6v4.6M3 10.6h6',
    cross: 'M6 1v9.6M3.4 3.8h5.2'
  };
  var CLIFF = 'M0 100 C6 84 10 70 18 62 C24 56 26 40 31 30 C34 22 40 18 44 6 L47 4 L49 10 L51 4 L54 7 C58 20 63 24 66 34 C70 46 76 52 82 64 C88 74 94 86 100 100 Z';
  var CLIFF_SEAMS = 'M38 30 C40 44 41 60 40 80 M60 28 C59 42 61 58 63 78';
  var CEDAR = 'M10 0 L13 22 L11 22 L15 46 L12 46 L17 74 L12 74 L12 100 L8 100 L8 74 L3 74 L8 46 L5 46 L9 22 L7 22 Z';
  // Where the falls leave the cliff (its summit notch) and how wide they
  // fall, in the cliff's own box and the opening's width.
  var FALLS = { x: 0.49, top: 0.08, width: 0.016 };

  function reduced() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  function node(tag, cls, parent, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  function svgNode(tag, attrs, parent) {
    var e = document.createElementNS(SVG, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(e);
    return e;
  }

  function renderOffering(offering) {
    var el = document.getElementById('walk-opening-offering');
    if (!el) return;
    el.hidden = !offering;
    if (!offering) return;
    el.querySelector('p').textContent = offering.text;
    el.querySelector('footer').textContent = offering.heard ? '— ' + offering.heard : '';
  }

  function renderPlace(duck) {
    var el = document.getElementById('walk-place-ja');
    if (!el) return;
    var text = window.WalkCore.placeJa(duck);
    el.textContent = text || '';
    el.hidden = !text;
  }

  function renderStats(duck) {
    var el = document.getElementById('walk-stats-line');
    if (!el) return;
    el.textContent = '';
    window.WalkCore.statsParts(duck).forEach(function (p, i) {
      if (i > 0) node('span', 'walk-stats-sep', el, '·').setAttribute('aria-hidden', 'true');
      node('span', '', el, p);
    });
  }

  function drawMoons(box, nowMs, iso) {
    if (!window.Moon) return;
    var R = window.WalkRoadCore;
    var dates = R.quarterMoons(nowMs, Date.parse(iso + 'T12:00:00Z'), window.Moon.getMoonPhase);
    dates.forEach(function (date, i) {
      var g = svgNode('svg', { viewBox: '0 0 18 18', class: 'walk-next-moon' + (i === dates.length - 1 ? ' is-departure' : '') }, box);
      svgNode('circle', { cx: 9, cy: 9, r: 7.4, class: 'walk-next-moon-dark' }, g);
      svgNode('path', { d: R.moonPath(window.Moon.getMoonPhase(date), 9, 9, 7.4), class: 'walk-next-moon-lit' }, g);
    });
  }

  // What lies next, never what the opening line already said: resting, the
  // day the duck may set out and the moons until it; walking, the next
  // sacred place ahead. A stale feed promises nothing.
  function renderNext(state, feed, opts) {
    var box = document.getElementById('walk-next');
    if (!box) return;
    var C = window.WalkCore, duck = feed.duck;
    var line = document.getElementById('walk-next-line');
    var moons = document.getElementById('walk-next-moons');
    renderStats(state.stale || duck.mode === 'resting' ? {} : duck);
    line.textContent = '';
    moons.textContent = '';
    var today = new Date(opts.now).toISOString().slice(0, 10);
    if (!state.stale && duck.mode === 'resting' && opts.departure && opts.departure >= today) {
      line.textContent = C.departureLine(opts.departure, window.Moon ? window.Moon.getMoonPhase : null);
      drawMoons(moons, opts.now, opts.departure);
    } else if (!state.stale && duck.mode !== 'resting' && opts.scroll && typeof opts.duckKm === 'number') {
      var next = C.nextSite(opts.scroll.sites, opts.duckKm);
      if (next) {
        line.textContent = next.name;
        if (next.ja) {
          line.appendChild(document.createTextNode(' '));
          node('span', '', line, next.ja).lang = 'ja';
        }
        line.appendChild(document.createTextNode(', ' + next.away + ' km on.'));
      }
    }
    line.hidden = !line.textContent;
    box.hidden = !line.textContent && !document.getElementById('walk-stats-line').textContent;
  }

  // The road's own ground as hills: far, the whole road; middle, the
  // stretch the duck walked last, with its sacred places standing on it.
  function renderRidges(scroll, duckKm, darkSky) {
    var C = window.WalkCore;
    var ridges = document.getElementById('walk-opening-ridges');
    var scene = document.getElementById('walk-opening-scene');
    var profile = scroll && scroll.profile && scroll.profile.length ? scroll.profile : null;
    if (!ridges || !scene || !profile) return;
    var height = window.WalkRoadCore.heightScale(profile);
    var span = C.ridgeSpan(scroll.km, typeof duckKm === 'number' ? duckKm : scroll.km);
    var mid = C.ridgeLine(height, span[0], span[1], STEPS);
    // Each range and the haze between them sits in its own layer, so the
    // pointer and the scroll can move them at their own depths.
    var layer = function (depth) { return svgNode('g', { class: 'walk-opening-depth', 'data-depth': depth }, ridges); };
    svgNode('path', { class: 'walk-ridge walk-ridge--far', d: C.ridgePath(C.ridgeLine(height, 0, scroll.km, STEPS), FAR.base, FAR.amp, VIEW.w, VIEW.h) }, layer('0.25'));
    svgNode('rect', { x: -60, y: FAR.base - 80, width: VIEW.w + 120, height: 210, class: 'walk-ridge-haze' }, layer('0.4'));
    svgNode('path', { class: 'walk-ridge walk-ridge--mid', d: C.ridgePath(mid, MID.base, MID.amp, VIEW.w, VIEW.h) }, layer('0.55'));
    svgNode('rect', { x: -60, y: MID.base - 40, width: VIEW.w + 120, height: 170, class: 'walk-ridge-haze walk-ridge-haze--near' }, layer('0.7'));
    hero.lamps = [];
    (scroll.sites || []).forEach(function (site) {
      var mark = C.siteMark(site.kind);
      if (!mark || site.km < span[0] || site.km > span[1]) return;
      var t = (site.km - span[0]) / (span[1] - span[0]);
      var spot = node('span', 'walk-scene-site', scene);
      spot.style.left = (t * 100).toFixed(2) + '%';
      spot.style.top = ((MID.base - mid[Math.round(t * STEPS)] * MID.amp) / VIEW.h * 100).toFixed(2) + '%';
      svgNode('path', { d: MARKS[mark] }, svgNode('svg', { viewBox: '0 0 12 11', class: 'walk-scene-mark' }, spot));
      if (darkSky) hero.lamps.push(node('span', 'walk-scene-lamp', spot));
    });
  }

  // The point of the ground line nearest a fraction across the opening.
  function groundPoint(line, xFrac) {
    var len = line.getTotalLength(), best = null;
    for (var i = 0; i <= GROUND.samples; i++) {
      var p = line.getPointAtLength(len * i / GROUND.samples);
      if (!best || Math.abs(p.x / GROUND.w - xFrac) < Math.abs(best.x / GROUND.w - xFrac)) best = p;
    }
    return best;
  }

  // How far down the scene the ground line is at a share of the width,
  // measured from the line itself, never from a curated offset.
  function groundPct(xFrac) {
    var line = document.querySelector('.walk-opening-line');
    var scene = document.getElementById('walk-opening-scene');
    if (!line || !scene || !line.getTotalLength) return 78;
    var box = scene.getBoundingClientRect();
    var ground = line.ownerSVGElement.getBoundingClientRect();
    var best = groundPoint(line, xFrac);
    return box.height ? (ground.top + best.y / GROUND.h * ground.height - box.top) / box.height * 100 : 78;
  }

  // The ground line's height, in the opening's pixels, a fraction across.
  function groundY(opening, xFrac) {
    var line = document.querySelector('.walk-opening-line');
    if (!line || !line.getTotalLength) return null;
    var ground = line.ownerSVGElement.getBoundingClientRect();
    return ground.top + groundPoint(line, xFrac).y / GROUND.h * ground.height - opening.getBoundingClientRect().top;
  }

  function renderWatch(kind) {
    var scene = document.getElementById('walk-opening-scene');
    if (!scene || !kind) return null;
    var parts = [];
    if (kind === 'falls') {
      var cliff = svgNode('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', class: 'walk-scene-cliff' }, scene);
      svgNode('path', { d: CLIFF, class: 'walk-scene-rock' }, cliff);
      svgNode('path', { d: CLIFF_SEAMS, class: 'walk-scene-seams' }, cliff);
      parts.push({ el: cliff, right: 3, w: 34, minW: 210, top: 40, foot: 0.8 });
    } else {
      for (var i = 0; i < 6; i++) {
        var tree = svgNode('svg', { viewBox: '0 0 20 100', preserveAspectRatio: 'none', class: 'walk-scene-cedar' }, scene);
        var needles = svgNode('path', { d: CEDAR }, tree);
        parts.push({ el: tree, path: needles, x: 0.7 + i * 0.045, tall: 28 + (i % 3) * 6, foot: 0.7 + i * 0.045, phase: i * 1.3 });
      }
    }
    return { kind: kind, parts: parts };
  }

  function layoutWatch(watch) {
    if (!watch) return;
    watch.parts.forEach(function (p) {
      var ground = groundPct(p.foot);
      if (p.w) {
        // Anchored right, and never narrower than a cliff: on a phone a
        // third of the width would stand it up as a needle.
        p.el.style.right = p.right + '%';
        p.el.style.width = 'max(' + p.w + '%, ' + p.minW + 'px)';
        p.el.style.top = p.top + '%';
        p.el.style.height = Math.max(10, ground - p.top + 1) + '%';
      } else {
        p.el.style.left = (p.x * 100) + '%';
        p.el.style.top = (ground - p.tall) + '%';
        p.el.style.height = p.tall + '%';
      }
    });
  }

  // The sky behind the words, kept clear of stars.
  function wordsBox(opening) {
    var o = opening.getBoundingClientRect();
    var r = opening.querySelector('.walk-opening-words').getBoundingClientRect();
    return { left: r.left - o.left - 12, top: r.top - o.top - 12, right: r.right - o.left + 12, bottom: r.bottom - o.top + 12 };
  }

  function fallsBox(watch, opening) {
    if (!watch || watch.kind !== 'falls') return null;
    var o = opening.getBoundingClientRect();
    var r = watch.parts[0].el.getBoundingClientRect();
    var w = Math.max(5, o.width * FALLS.width);
    return { x: r.left - o.left + r.width * FALLS.x - w / 2, w: w, top: r.top - o.top + r.height * FALLS.top, base: r.bottom - o.top - 4 };
  }

  function skySpot(body, opening) {
    var box = opening.getBoundingClientRect();
    if (box.width >= NARROW) {
      var spot = window.WalkCore.moonPlacement(body.altitude, body.azimuth, { top: MOON_CLEAR_TOP / box.height * 100, bottom: MOON_SKY_BOTTOM });
      return spot && { x: Math.max(MOON_MIN_X, spot.x), y: spot.y };
    }
    // On a phone the words fill the width; the light keeps to the free sky
    // at the end of the title's line.
    var title = opening.querySelector('.walk-header-title').getBoundingClientRect();
    return { x: MOON_PHONE_X, y: Math.round((title.top + title.height / 2 - box.top) / box.height * 1000) / 10 };
  }

  // The sun or the moon as a light: a breathing bloom, slow rays at night,
  // and for the moon its real phase.
  function renderLight(el, kind, phase, darkSky) {
    while (el.firstChild) el.removeChild(el.firstChild);
    var s = svgNode('svg', { viewBox: '0 0 200 200', class: 'walk-light walk-light--' + kind, 'aria-hidden': 'true' }, el);
    var g = svgNode('radialGradient', { id: 'walk-light-halo-' + kind }, svgNode('defs', {}, s));
    var c = kind === 'sun' ? SUN_GLOW : (darkSky ? MOON_GLOW.dark : MOON_GLOW.light);
    svgNode('stop', { offset: 0, 'stop-color': 'rgb(' + c + ')', 'stop-opacity': kind === 'sun' ? 0.75 : 0.5 }, g);
    svgNode('stop', { offset: 0.35, 'stop-color': 'rgb(' + c + ')', 'stop-opacity': kind === 'sun' ? 0.22 : 0.14 }, g);
    svgNode('stop', { offset: 1, 'stop-color': 'rgb(' + c + ')', 'stop-opacity': 0 }, g);
    var rays = svgNode('g', { class: 'walk-light-rays' }, s);
    for (var i = 0; i < RAYS; i++) {
      var a = i / RAYS * Math.PI * 2;
      svgNode('path', { d: 'M' + (100 + Math.cos(a) * 30).toFixed(1) + ' ' + (100 + Math.sin(a) * 30).toFixed(1) + 'L' + (100 + Math.cos(a) * 96).toFixed(1) + ' ' + (100 + Math.sin(a) * 96).toFixed(1) }, rays);
    }
    svgNode('circle', { cx: 100, cy: 100, r: 98, fill: 'url(#walk-light-halo-' + kind + ')', class: 'walk-light-bloom' }, s);
    if (kind === 'sun') {
      svgNode('circle', { cx: 100, cy: 100, r: 15, class: 'walk-light-sun' }, s);
    } else {
      svgNode('circle', { cx: 100, cy: 100, r: 15, class: 'walk-light-moon-dark' }, s);
      svgNode('path', { d: window.WalkRoadCore.moonPath(phase, 100, 100, 15), class: 'walk-light-moon-lit' }, s);
    }
  }

  // By day the sun where it really stands; by night the moon at its phase,
  // with a note beneath it of the phase and any shower falling tonight.
  function renderSky(state, feed, opts, opening) {
    var C = window.WalkCore, R = window.WalkRoadCore;
    var el = document.getElementById('walk-opening-moon');
    var note = document.getElementById('walk-opening-note');
    if (!el) return;
    var veil = C.moonVeil(state.weather);
    var coords = feed.duck && feed.duck.coords;
    var sun = coords ? C.sunAltAz(new Date(opts.now), coords[1], coords[0], window.SunPathMath) : null;
    var phase = window.Moon ? window.Moon.getMoonPhase(new Date(opts.now)) : null;
    var useSun = !state.darkSky && !!sun && sun.altitude > SUN_UP && veil !== 'hidden';
    var body = useSun ? sun : (veil === 'hidden' || phase === null ? null : state.moon);
    var shower = state.darkSky && veil === 'clear' ? C.meteorShower(opts.now) : null;
    hero.shower = shower;
    el.dataset.veil = veil;
    if (body) {
      renderLight(el, useSun ? 'sun' : 'moon', phase, state.darkSky);
      el.setAttribute('aria-label', useSun ? 'The sun' : window.Moon.getMoonPhaseName(phase) + (shower ? '; the ' + shower + ' are falling' : ''));
    }
    if (note) {
      note.textContent = '';
      if (!useSun && body && state.darkSky) {
        node('span', '', note, 'tonight · ' + window.Moon.getMoonPhaseName(phase).toLowerCase());
        if (shower) node('span', '', note, 'the ' + shower + ' are falling');
      }
    }
    var place = function () {
      var spot = body && skySpot(body, opening);
      el.hidden = !spot;
      if (note) note.hidden = !spot || useSun || !state.darkSky;
      hero.lightAt = null;
      if (!spot) return;
      var box = opening.getBoundingClientRect();
      hero.lightAt = { x: spot.x / 100 * box.width, y: spot.y / 100 * box.height };
      el.style.setProperty('--moon-x', spot.x + '%');
      el.style.setProperty('--moon-y', spot.y + '%');
      if (note) {
        note.style.left = spot.x + '%';
        note.style.top = 'calc(' + spot.y + '% + ' + NOTE_BELOW + 'px)';
      }
    };
    place();
    addEventListener('resize', place, { passive: true });
  }

  // One road from the duck to the oldest day: a brush path from the duck's
  // feet, past the plate, to the first station, where the road takes over.
  // Measured on mount, when the fonts settle and on resize, never per frame.
  function drawPath() {
    var R = window.WalkRoadCore;
    var path = document.getElementById('walk-trail');
    var opening = document.getElementById('walk-opening');
    var first = document.querySelector('#walk-road .walk-station');
    var mark = first && first.querySelector('.walk-station-dot, .walk-enso');
    if (!path || !opening || !mark || !hero.duckAt || !R) return;
    var ob = opening.getBoundingClientRect(), mr = mark.getBoundingClientRect();
    var x0 = ob.left + hero.duckAt.x + window.scrollX, y0 = ob.top + hero.duckAt.y + window.scrollY + 2;
    var x1 = mr.left + mr.width / 2 + window.scrollX, y1 = mr.top + mr.height / 2 + window.scrollY;
    var heroBottom = ob.bottom + window.scrollY;
    var tall = Math.ceil(y1 + 4);
    path.setAttribute('width', document.documentElement.clientWidth);
    path.setAttribute('height', tall);
    path.style.height = tall + 'px';
    while (path.firstChild) path.removeChild(path.firstChild);
    var pts = [], widths = [];
    for (var i = 0; i <= PATH.samples; i++) {
      var t = i / PATH.samples, y = y0 + (y1 - y0) * t;
      var drift = Math.sin(t * Math.PI * 1.6) * PATH.drift * (1 - t);
      pts.push([x0 + (x1 - x0) * (t * t * (3 - 2 * t)) + drift, y]);
      var near = Math.min(1, (y - y0) / Math.max(1, heroBottom - y0));
      widths.push((PATH.from + PATH.swell * near * near) * (0.86 + 0.14 * Math.sin(i * 0.9) * Math.sin(i * 0.31)));
    }
    var center = 'M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L');
    var mask = svgNode('mask', { id: 'walk-trail-mask', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: '100%', height: tall }, svgNode('defs', {}, path));
    var reveal = svgNode('path', { d: center, pathLength: 1, class: 'walk-trail-reveal' }, mask);
    svgNode('path', { d: center, class: 'walk-trail-glow' }, path);
    svgNode('path', { d: R.ribbonPath(pts, widths), class: 'walk-trail-ink', mask: 'url(#walk-trail-mask)' }, path);
    // Drawn down once, after the duck settles; a redraw while it is still
    // drawing (the fonts settling, a resize) carries on from where it was.
    if (hero.pathStart === null && !reduced() && !cameBack()) hero.pathStart = performance.now();
    var elapsed = hero.pathStart === null ? Infinity : performance.now() - hero.pathStart;
    if (elapsed < PATH.delayMs + PATH.drawMs) {
      reveal.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: PATH.drawMs, delay: PATH.delayMs, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'both' }).currentTime = elapsed;
    } else {
      reveal.style.strokeDashoffset = '0';
    }
  }

  // Listen: offered once its sounds have loaded, and off until pressed. By
  // the falls it adds the water, but only while the hero is on screen.
  function listen(opening, watch) {
    var button = document.getElementById('walk-listen');
    if (!button || !window.WalkSound) return;
    button.hidden = false;
    var falls = !!watch && watch.kind === 'falls';
    button.addEventListener('click', function () {
      button.setAttribute('aria-pressed', String(window.WalkSound.toggle()));
    });
    if (falls && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        window.WalkSound.water(entries[0].isIntersecting);
      }).observe(opening);
    }
  }

  // The ranges, the scene and the light move at their own depths: a mouse
  // sways them and parts the mist; scrolling sinks them at their own rates.
  function depth(opening) {
    if (reduced()) return;
    var layers = Array.prototype.slice.call(opening.querySelectorAll('.walk-opening-depth, .walk-opening-scene, .walk-opening-moon'));
    var mist = opening.querySelector('.walk-opening-mist');
    var px = 0, tx = 0, raf = 0, top = 0, left = 0, width = 1;
    function measure() {
      var b = opening.getBoundingClientRect();
      top = b.top + window.scrollY;
      left = b.left;
      width = b.width || 1;
    }
    function apply() {
      raf = 0;
      tx += (px - tx) * DEPTH.ease;
      var sy = Math.min(window.scrollY, window.innerHeight);
      layers.forEach(function (l) {
        var moon = l.classList.contains('walk-opening-moon');
        var d = moon ? DEPTH.moon : l.classList.contains('walk-opening-scene') ? DEPTH.scene : parseFloat(l.getAttribute('data-depth')) || 0.5;
        var x = tx * d * DEPTH.sway;
        if (moon) l.style.translate = x.toFixed(1) + 'px ' + (sy * 0.45).toFixed(1) + 'px';
        else l.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (sy * (0.6 - d) * 0.5).toFixed(1) + 'px)';
      });
      if (Math.abs(px - tx) > 0.002) raf = requestAnimationFrame(apply);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(apply); }
    measure();
    opening.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var x = e.clientX - left, y = e.clientY + window.scrollY - top;
      px = x / width - 0.5;
      if (mist) {
        mist.style.setProperty('--hx', x + 'px');
        mist.style.setProperty('--hy', y + 'px');
      }
      kick();
    }, { passive: true });
    opening.addEventListener('pointerleave', function () {
      if (mist) mist.style.setProperty('--hx', '-999px');
      px = 0;
      kick();
    }, { passive: true });
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', measure, { passive: true });
  }

  // Far to near: paper, the hour's sky, the ranges through haze, the words
  // inked one by one, the duck settling, then the lamps lit one by one.
  // Never with motion reduced, and never again over a page come back to.
  function arrive(opening) {
    if (reduced() || cameBack() || document.documentElement.hasAttribute('data-door')) return;
    opening.classList.add('is-before');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        opening.classList.replace('is-before', 'is-arriving');
        setTimeout(function () { opening.classList.remove('is-arriving'); }, ARRIVAL_MS);
      });
    });
    hero.lamps.forEach(function (lamp, i) {
      lamp.style.opacity = '0';
      setTimeout(function () { lamp.style.transition = 'opacity 900ms ease'; lamp.style.opacity = ''; }, LAMP_LIGHT.after + i * LAMP_LIGHT.each);
    });
    addEventListener('pageshow', function (e) {
      if (!e.persisted) return;
      opening.classList.remove('is-before', 'is-arriving');
      hero.lamps.forEach(function (lamp) { lamp.style.opacity = ''; });
    });
  }
  function cameBack() {
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    return !!nav && nav.type === 'back_forward';
  }

  function watchTopbar(opening) {
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (entries) {
      document.body.toggleAttribute('data-topbar-on-sky', entries[0].isIntersecting);
      document.body.toggleAttribute('data-topbar-on-paper', !entries[0].isIntersecting);
    }, { rootMargin: '0px 0px -95% 0px' }).observe(opening);
  }

  // The duck stands where the road's axis below meets the ground line, so
  // the brush can run from its feet into the road.
  function placeDuck(opening, link) {
    var section = document.querySelector('.walk-road-section');
    var box = opening.getBoundingClientRect();
    var x = box.width * 0.5;
    if (section) {
      var r = section.getBoundingClientRect(), cs = getComputedStyle(section);
      x = r.left - box.left + (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.getPropertyValue('--road-x')) || ROAD_X);
    }
    var frac = Math.min(DUCK_FRAC.most, Math.max(DUCK_FRAC.least, x / box.width));
    var gy = groundY(opening, frac);
    if (gy === null) return;
    link.style.left = (frac * 100).toFixed(2) + '%';
    var size = link.offsetHeight || DUCK_BOX;
    var top = gy - size * DUCK_FEET;
    link.style.top = top.toFixed(1) + 'px';
    link.style.bottom = 'auto';
    hero.width = box.width || 1;
    hero.height = box.height || 1;
    hero.duckAt = { x: frac * box.width, y: gy };
    hero.lanternAt = hero.lit ? { x: frac * box.width - size / 2 + LANTERN.x / LANTERN.grid * size, y: top + LANTERN.y / LANTERN.grid * size } : null;
  }

  function renderDuck(state, link) {
    if (!link || !window.WalkDuck) return null;
    var duck = window.WalkDuck.create({ pose: state.pose === 'walking' ? 'walking' : state.pose === 'asleep' ? 'asleep' : 'gassho' });
    link.replaceChildren(duck.el);
    duck.set('lantern', state.darkSky);
    duck.set('snow', state.weather === 'snow');
    link.addEventListener('click', function () {
      duck.bow();
      if (window.WalkSound) window.WalkSound.bell(2, false);
    });
    return duck;
  }

  // Going back, the browser restores the homepage with the horizon-duck in
  // view and the duck flies home. A link lands at the top of the homepage,
  // far from its horizon, so the duck stays out of that transition.
  function keepDoorForBack(duck) {
    addEventListener('pageswap', function (e) {
      var back = e.activation && e.activation.navigationType === 'traverse';
      if (e.viewTransition && !back) duck.style.viewTransitionName = 'none';
    });
    addEventListener('pageshow', function () { duck.style.viewTransitionName = ''; });
  }

  function render(feed, opts) {
    var opening = document.getElementById('walk-opening');
    var C = window.WalkCore;
    if (!opening || !C || !window.SunPathMath) return;
    var state = C.openingState(feed, opts.now, opts.scroll, window.SunPathMath);
    document.getElementById('walk-state-line').textContent = state.line;
    renderPlace(state.stale ? {} : feed.duck);
    renderOffering(state.offering);
    renderNext(state, feed, opts);
    opening.dataset.weather = state.weather;
    opening.dataset.sky = state.sky;
    document.body.dataset.sky = state.sky;
    renderRidges(opts.scroll, opts.duckKm, state.darkSky);
    var watch = renderWatch(C.watchKind(state.stale ? null : feed.duck.watch));
    layoutWatch(watch);
    var link = document.getElementById('walk-opening-duck');
    hero.lit = state.darkSky;
    placeDuck(opening, link);
    var duck = renderDuck(state, link);
    renderSky(state, feed, opts, opening);
    var star = function () { return document.body.classList.contains('constellation'); };
    var season = C.seasonOf(new Date(opts.now).toISOString());
    var cloud = 0;
    var lifeOf = function () {
      return C.skyLife({ sky: state.sky, weather: state.weather, season: season, star: star() });
    };
    var canvas = document.getElementById('walk-opening-life');
    var sky = canvas && window.WalkSkyLife ? window.WalkSkyLife.start(canvas, {
      host: opening,
      life: lifeOf(),
      dark: function () { return state.darkSky || document.documentElement.getAttribute('data-theme') === 'dark'; },
      falls: function () { return fallsBox(watch, opening); },
      clear: function () { return wordsBox(opening); },
      season: season,
      shower: function () { return !!hero.shower; },
      light: function () { return hero.lightAt; },
      lantern: function () { return hero.lanternAt; },
      onEvent: function (x, y) {
        if (!duck || !hero.duckAt) return;
        var dx = (x - hero.duckAt.x) / (hero.width * PEEK.reach);
        var dy = (hero.duckAt.y - y) / hero.height * PEEK.lift;
        duck.peek(Math.max(-1, Math.min(1, dx)), Math.max(0, Math.min(1, dy)), PEEK.ms);
      },
      onWind: function (g) {
        if (duck) duck.wind(g);
        if (watch && watch.kind === 'cedars') {
          var now = performance.now() / 1000;
          watch.parts.forEach(function (p) {
            p.path.style.transform = 'rotate(' + (g * CEDAR_SWAY.gust + Math.sin(now * CEDAR_SWAY.rate + p.phase) * CEDAR_SWAY.own).toFixed(2) + 'deg)';
          });
        }
      },
      onCloud: function (dim) {
        var c = Math.round(dim * 50) / 50;
        if (c === cloud) return;
        cloud = c;
        opening.style.setProperty('--cloud', c);
      },
      onFrame: function (t) {
        if (duck && state.pose === 'walking') duck.step(t * WADDLE);
      },
      reduce: reduced()
    }) : null;
    var wasStar = star();
    new MutationObserver(function () {
      if (star() === wasStar) return;
      wasStar = star();
      if (sky) sky.set(lifeOf());
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    // A light/dark switch: a moving sky takes the new colors on its next
    // frame; a still one is painted again.
    new MutationObserver(function () {
      if (sky) sky.repaint();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    var timer = 0;
    addEventListener('resize', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        layoutWatch(watch);
        placeDuck(opening, link);
        drawPath();
        if (sky) sky.resize();
      }, RELAYOUT_MS);
    }, { passive: true });
    listen(opening, watch);
    depth(opening);
    arrive(opening);
    watchTopbar(opening);
    keepDoorForBack(link);
  }

  window.WalkOpening = { render: render, path: drawPath };
})();
