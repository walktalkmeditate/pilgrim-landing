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
  var hero = { duckAt: null };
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
  // The browser bar's color for the dark theme, as js/main.js sets it.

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
    svgNode('path', { class: 'walk-ridge walk-ridge--far', d: C.ridgePath(C.ridgeLine(height, 0, scroll.km, STEPS), FAR.base, FAR.amp, VIEW.w, VIEW.h) }, ridges);
    svgNode('path', { class: 'walk-ridge walk-ridge--mid', d: C.ridgePath(mid, MID.base, MID.amp, VIEW.w, VIEW.h) }, ridges);
    (scroll.sites || []).forEach(function (site) {
      var mark = C.siteMark(site.kind);
      if (!mark || site.km < span[0] || site.km > span[1]) return;
      var t = (site.km - span[0]) / (span[1] - span[0]);
      var spot = node('span', 'walk-scene-site', scene);
      spot.style.left = (t * 100).toFixed(2) + '%';
      spot.style.top = ((MID.base - mid[Math.round(t * STEPS)] * MID.amp) / VIEW.h * 100).toFixed(2) + '%';
      svgNode('path', { d: MARKS[mark] }, svgNode('svg', { viewBox: '0 0 12 11', class: 'walk-scene-mark' }, spot));
      if (darkSky) node('span', 'walk-scene-lamp', spot);
    });
  }

  // How far down the scene the ground line is at a share of the width,
  // measured from the line itself, never from a curated offset.
  // The point of the ground line nearest a fraction across the opening.
  function groundPoint(line, xFrac) {
    var len = line.getTotalLength(), best = null;
    for (var i = 0; i <= GROUND.samples; i++) {
      var p = line.getPointAtLength(len * i / GROUND.samples);
      if (!best || Math.abs(p.x / GROUND.w - xFrac) < Math.abs(best.x / GROUND.w - xFrac)) best = p;
    }
    return best;
  }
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
        svgNode('path', { d: CEDAR }, tree);
        parts.push({ el: tree, x: 0.7 + i * 0.045, tall: 28 + (i % 3) * 6, foot: 0.7 + i * 0.045 });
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

  function moonSpot(moon, opening) {
    var box = opening.getBoundingClientRect();
    if (box.width >= NARROW) {
      var spot = window.WalkCore.moonPlacement(moon.altitude, moon.azimuth, { top: MOON_CLEAR_TOP / box.height * 100, bottom: MOON_SKY_BOTTOM });
      return spot && { x: Math.max(MOON_MIN_X, spot.x), y: spot.y };
    }
    // On a phone the words fill the width; the moon keeps to the free sky
    // at the end of the title's line.
    var title = opening.querySelector('.walk-header-title').getBoundingClientRect();
    return { x: MOON_PHONE_X, y: Math.round((title.top + title.height / 2 - box.top) / box.height * 1000) / 10 };
  }

  function renderMoon(moon, nowMs, darkSky, opening) {
    var el = document.getElementById('walk-opening-moon');
    if (!el || !window.Moon) return;
    var place = function () {
      var spot = moon && moonSpot(moon, opening);
      el.hidden = !spot;
      if (!spot) return;
      el.style.setProperty('--moon-x', spot.x + '%');
      el.style.setProperty('--moon-y', spot.y + '%');
    };
    // moon.js shades by the page theme; a dusk or night sky is dark in any
    // theme, and a light-theme shading there would invert the phase.
    var paint = function () {
      var dark = darkSky || document.documentElement.getAttribute('data-theme') === 'dark';
      window.Moon.renderMoon(el, window.Moon.getMoonPhase(new Date(nowMs)), { isDark: dark });
    };
    place();
    paint();
    new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    addEventListener('resize', place, { passive: true });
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
    link.style.top = (gy - (link.offsetHeight || DUCK_BOX) * DUCK_FEET).toFixed(1) + 'px';
    link.style.bottom = 'auto';
    hero.duckAt = { x: frac * box.width, y: gy };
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
    placeDuck(opening, link);
    var duck = renderDuck(state, link);
    var veil = C.moonVeil(state.weather);
    document.getElementById('walk-opening-moon').dataset.veil = veil;
    renderMoon(veil === 'hidden' ? null : state.moon, opts.now, state.darkSky, opening);
    var star = function () { return document.body.classList.contains('constellation'); };
    var lifeOf = function () {
      return C.skyLife({ sky: state.sky, weather: state.weather, season: C.seasonOf(new Date(opts.now).toISOString()), star: star() });
    };
    var canvas = document.getElementById('walk-opening-life');
    var sky = canvas && window.WalkSkyLife ? window.WalkSkyLife.start(canvas, {
      host: opening,
      life: lifeOf(),
      dark: function () { return state.darkSky || document.documentElement.getAttribute('data-theme') === 'dark'; },
      falls: function () { return fallsBox(watch, opening); },
      clear: function () { return wordsBox(opening); },
      reduce: window.matchMedia('(prefers-reduced-motion: reduce)').matches
    }) : null;
    var wasStar = star();
    new MutationObserver(function () {
      if (star() === wasStar) return;
      wasStar = star();
      if (sky) sky.set(lifeOf());
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    var timer = 0;
    addEventListener('resize', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        layoutWatch(watch);
        placeDuck(opening, link);
        if (sky) sky.resize();
      }, RELAYOUT_MS);
    }, { passive: true });
    watchTopbar(opening);
    keepDoorForBack(link);
  }

  window.WalkOpening = { render: render };
})();
