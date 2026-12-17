/* Where we are today — the homepage's collective trail.
 *
 * Loaded by index.html only, deferred, after js/collective-routes.js (the
 * day's pick and its sentence) and js/collective-trail.js (where the km put
 * us on a road). Fetches the community's totals, the routes and, once the
 * section is near, the roads (assets/trail-roads.json); draws the day's
 * road with the lantern where everyone's km reach, the place and its
 * question, and the passport of every road. A stamp turns the map to that
 * road: the same km, laid on another.
 *
 * It also tells the rest of the page who is walking now: the hero's field
 * lights a lantern for each (pilgrim:walkers), and the footer's logo beats.
 */

(function () {
  'use strict';

  var T = window.CollectiveTrail, R = window.CollectiveRoutes;
  var section = document.querySelector('.trail-section');
  var trail = document.getElementById('trail');
  if (!T || !R || !section || !trail) return;

  var NS = 'http://www.w3.org/2000/svg';
  var ROUTES_CDN = 'https://cdn.pilgrimapp.org/collective/routes.json';
  var ROUTES_LOCAL = '/assets/collective-routes.json';
  var ROADS = '/assets/trail-roads.json';
  var STATS = 'https://walk.pilgrimapp.org/api/now';
  var MAX_WALKERS = 5;
  var WIDE = 1.8;

  function byId(id) { return document.getElementById(id); }
  var mapCell = byId('trail-map-cell'), mapBox = byId('trail-map'), svg = byId('trail-svg');
  var labelsBox = byId('trail-labels'), captionEl = byId('trail-caption');
  var kickerEl = byId('trail-kicker'), milestoneEl = byId('trail-milestone'), placeEl = byId('trail-place');
  var questionEl = byId('trail-question'), statsEl = byId('trail-stats'), streakEl = byId('trail-streak');
  var walkingEl = byId('trail-walking'), passportEl = byId('trail-passport');
  var skyEl = byId('trail-sky'), sinceEl = byId('trail-since'), tomorrowEl = byId('trail-tomorrow');
  var VISIT_KEY = 'pilgrim-trail-visit';
  var READER_TZ = (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } })();

  var stats = null, routes = null, roads = null, baseline = null;
  var routesSettled = false, roadsAsked = false;
  var shownId = null, imperial = false, revealed = false, current = null;

  function make(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }

  function fetchJson(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(url + ' ' + r.status);
      return r.json();
    });
  }

  function total() { return (stats && stats.total_distance_km) || 0; }

  function entries() {
    return routes ? routes.pilgrimages.concat(routes.horizons) : [];
  }

  function entryById(id) {
    return entries().filter(function (e) { return e.id === id; })[0] || null;
  }

  function todayEntry() { return routes ? R.chooseEntry(new Date(), routes) : null; }

  // --- the words ---

  function renderMilestone(entry, isToday) {
    milestoneEl.replaceChildren();
    var m = isToday ? R.select(total(), new Date(), routes) : null;
    var label = m ? m.label : R.phraseFor(entry, total()).label;
    var href = m ? m.daylightHref : R.daylightHrefFor(entry);
    var name = entry.nameEn;
    var at = href && name ? label.indexOf(name) : -1;
    if (at === -1) { milestoneEl.textContent = label; return; }
    milestoneEl.appendChild(document.createTextNode(label.slice(0, at)));
    var a = document.createElement('a');
    a.href = href;
    a.textContent = name;
    a.setAttribute('data-umami-event', 'click-trail-daylight');
    milestoneEl.appendChild(a);
    milestoneEl.appendChild(document.createTextNode(label.slice(at + name.length)));
  }

  function renderWords(entry, isToday, at) {
    current = { entry: entry, isToday: isToday, at: at };
    var cosmic = entry.kind === 'cosmic';
    kickerEl.textContent = isToday
      ? (cosmic ? "Today's horizon" : "Today's road")
      : (cosmic ? 'The same km, toward another horizon' : 'The same km, on another road');
    renderMilestone(entry, isToday);
    if (cosmic) {
      placeEl.textContent = entry.companyLine;
      questionEl.textContent = '';
    } else if (at) {
      var road = roads.roads[entry.id];
      placeEl.textContent = T.placeLine(road, at);
      var q = road.stages[at.stage].q;
      questionEl.textContent = q ? '“' + q + '”' : '';
    } else {
      placeEl.textContent = '';
      questionEl.textContent = '';
    }
    questionEl.hidden = !questionEl.textContent;
    placeEl.hidden = !placeEl.textContent;
    renderSky(entry, at);
    var road = !cosmic && at ? roads.roads[entry.id] : null;
    var s = (cosmic || road) ? T.since(road, entry.km, baseline, total(), Date.now(), READER_TZ, imperial) : null;
    sinceEl.textContent = s ? s.text : '';
    sinceEl.hidden = !s;
    return s;
  }

  /* The light where the lantern stands, now. Toward a horizon there is no
     place, so no sky. */
  function renderSky(entry, at) {
    var road = entry.kind !== 'cosmic' && at && roads && roads.roads[entry.id];
    if (!road) { skyEl.textContent = ''; skyEl.hidden = true; trail.removeAttribute('data-sky'); return; }
    var now = new Date();
    var moon = window.Moon ? window.Moon.getMoonPhaseName(window.Moon.getMoonPhase(now)) : 'New Moon';
    var sky = T.sky(T.lanternWhere(road, at), now.getTime(), moon);
    skyEl.textContent = sky.text;
    skyEl.hidden = false;
    trail.setAttribute('data-sky', sky.state === 'twilight' || sky.state === 'low' ? (sky.rising ? 'dawn' : 'dusk') : sky.state);
  }

  function renderStats() {
    var km = total();
    var dist = imperial ? km * 0.621371 : km;
    var parts = [(stats.total_walks || 0).toLocaleString() + ' walks',
      Math.floor(dist).toLocaleString() + (imperial ? ' mi' : ' km')];
    var hours = Math.floor((stats.total_meditation_min || 0) / 60);
    if (hours > 0) parts.push(hours + ' hrs stillness');
    statsEl.textContent = parts.join(' · ');
  }

  function renderStreak() {
    var streak = stats.streak_days || 0;
    streakEl.replaceChildren();
    if (streak <= 1) return;
    var flame = document.createElement('span');
    flame.className = 'trail-flame';
    flame.innerHTML = '<svg width="16" height="20" viewBox="0 0 16 20" aria-hidden="true"><defs><linearGradient id="flameGrad" x1="0" y1="1" x2="0" y2="0">' +
      '<stop offset="0%" stop-color="#A87B63"/><stop offset="50%" stop-color="#C4A574"/><stop offset="100%" stop-color="rgba(196,165,116,0.2)"/></linearGradient></defs>' +
      '<path d="M8 0C8 0 2 7 2 12C2 15.3 4.7 18 8 18C11.3 18 14 15.3 14 12C14 7 8 0 8 0Z" fill="url(#flameGrad)"/>' +
      '<path d="M8 6C8 6 5 10 5 13C5 14.7 6.3 16 8 16C9.7 16 11 14.7 11 13C11 10 8 6 8 6Z" fill="rgba(245,235,220,0.4)"/></svg>';
    streakEl.appendChild(flame);
    streakEl.appendChild(document.createTextNode(' ' + streak + ' days, the path unbroken'));
  }

  function walkingNow() {
    if (!stats.last_walk_at) return false;
    return Date.now() - new Date(stats.last_walk_at).getTime() < 3600000;
  }

  function renderWalking() {
    walkingEl.replaceChildren();
    var active = stats.estimated_active || 0;
    if (!(active > 0 || walkingNow())) return;
    var a = document.createElement('a');
    a.href = '/now';
    a.textContent = active > 0
      ? 'about ' + active + ' people walking with you right now →'
      : 'someone walked within the last hour →';
    walkingEl.appendChild(a);
  }

  // --- the map ---

  /* Size the map to its cell and the height allowed, keeping the scene's
     proportions, and return how many scene units make one CSS pixel, so
     strokes and dots can be drawn a fixed size on screen. */
  function sizeMap(vb) {
    var phone = window.innerWidth < 760;
    var maxH = phone ? Math.min(window.innerHeight * 0.58, 460) : 520;
    var maxW = Math.max(120, mapCell.clientWidth);
    var s = Math.min(maxW / vb[2], maxH / vb[3]);
    mapBox.style.width = Math.round(vb[2] * s) + 'px';
    mapBox.style.height = Math.round(vb[3] * s) + 'px';
    svg.setAttribute('viewBox', vb.join(' '));
    return 1 / s;
  }

  /* A name beside a point of the map, in real-size text. It tries the
     side away from the line first (`toward` is a point further along it),
     then the others, and takes the one that covers the fewest points of
     the line without leaving the screen; nudged back in if every side
     would. `line` is the scene's points, the same units as `vb`. */
  var EDGE = 8;
  function label(text, x, y, vb, toward, line) {
    var n = document.createElement('span');
    n.textContent = text;
    n.style.left = ((x - vb[0]) / vb[2] * 100) + '%';
    n.style.top = ((y - vb[1]) / vb[3] * 100) + '%';
    labelsBox.appendChild(n);
    var vw = document.documentElement.clientWidth;
    var map = mapBox.getBoundingClientRect();
    var sides = ['left', 'right', 'above', 'below'];
    var first = toward ? sideAwayFrom([x, y], toward) : 'below';
    sides.splice(sides.indexOf(first), 1);
    sides.unshift(first);
    var best = null;
    sides.forEach(function (side) {
      n.className = 'trail-label trail-label--' + side;
      var box = n.getBoundingClientRect();
      var cost = box.left < EDGE || box.right > vw - EDGE ? 1000 : 0;
      (line || []).forEach(function (p) {
        var px = map.left + (p[0] - vb[0]) / vb[2] * map.width;
        var py = map.top + (p[1] - vb[1]) / vb[3] * map.height;
        if (px > box.left - 2 && px < box.right + 2 && py > box.top - 2 && py < box.bottom + 2) cost++;
      });
      if (!best || cost < best.cost) best = { side: side, cost: cost };
    });
    n.className = 'trail-label trail-label--' + best.side;
    var at = n.getBoundingClientRect();
    if (at.left < EDGE) n.style.marginLeft = (EDGE - at.left) + 'px';
    else if (at.right > vw - EDGE) n.style.marginLeft = (vw - EDGE - at.right) + 'px';
  }

  /* Which side of an end of the line its name goes: away from the way the
     line leaves it. */
  function sideAwayFrom(p, q) {
    var dx = q[0] - p[0], dy = q[1] - p[1];
    if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'left' : 'right';
    return dy > 0 ? 'above' : 'below';
  }

  function lantern(x, y, k) {
    var g = make('g', { class: 'trail-lantern', transform: 'translate(' + x + ' ' + y + ')' }, svg);
    make('circle', { class: 'trail-lantern-glow', r: 18 * k }, g);
    make('circle', { class: 'trail-ripple', r: 4.5 * k, 'stroke-width': 0.9 * k }, g);
    make('circle', { class: 'trail-lantern-core', r: 4.5 * k }, g);
    return g;
  }

  function defs() {
    var d = make('defs', {}, svg);
    var grad = make('radialGradient', { id: 'trail-glow' }, d);
    make('stop', { offset: '0', style: 'stop-color: var(--dawn); stop-opacity: 0.55' }, grad);
    make('stop', { offset: '1', style: 'stop-color: var(--dawn); stop-opacity: 0' }, grad);
    var wash = make('radialGradient', { id: 'trail-wash' }, d);
    make('stop', { offset: '0', style: 'stop-color: var(--trail-sky, transparent); stop-opacity: var(--trail-sky-a, 0)' }, wash);
    make('stop', { offset: '1', style: 'stop-color: var(--trail-sky, transparent); stop-opacity: 0' }, wash);
  }

  function clearMap() {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    labelsBox.replaceChildren();
    captionEl.textContent = '';
  }

  function drawRoad(entry, at, since) {
    var road = roads.roads[entry.id];
    var pad = Math.max(road.w, road.h) * 0.045;
    var vb = [-pad, -pad, road.w + 2 * pad, road.h + 2 * pad];
    trail.classList.toggle('trail--wide', road.w / road.h >= WIDE);
    var k = sizeMap(vb);
    clearMap();
    defs();
    var pts = at.pts;
    make('circle', { class: 'trail-wash', cx: at.point[0], cy: at.point[1], r: 150 * k }, svg);
    make('path', { class: 'trail-road', d: T.pathD(pts), 'stroke-width': 1.3 * k }, svg);
    if (at.arc > 0) make('path', { class: 'trail-ink', d: T.pathD(T.stretch(pts, at.at, 0, at.arc)), 'stroke-width': 2.2 * k, pathLength: 1 }, svg);
    (since ? since.spans : []).forEach(function (span) {
      if (span[1] - span[0] > 0) make('path', { class: 'trail-since-ink', d: T.pathD(T.stretch(pts, at.at, span[0], span[1])), 'stroke-width': 2.8 * k }, svg);
    });

    var stops = road.temples || road.stages.slice(1);
    stops.forEach(function (s) {
      var p = pts[s.v];
      make('circle', { class: 'trail-stop' + (road.temples ? ' trail-stop--temple' : '') + (at.at[s.v] <= at.arc ? ' is-passed' : ''), cx: p[0], cy: p[1], r: (road.temples ? 2.2 : 1.9) * k, 'stroke-width': 0.9 * k }, svg);
    });

    var first = pts[0], last = pts[pts.length - 1];
    var loop = Math.hypot(first[0] - last[0], first[1] - last[1]) < 4 * k;
    make('circle', { class: 'trail-end', cx: first[0], cy: first[1], r: 3 * k }, svg);
    if (!loop) make('circle', { class: 'trail-end', cx: last[0], cy: last[1], r: 3 * k }, svg);
    var lead = Math.min(pts.length - 1, 6);
    label(road.stages[0].from, first[0], first[1], vb, pts[lead], pts);
    if (!loop) label(road.stages[road.stages.length - 1].to, last[0], last[1], vb, pts[pts.length - 1 - lead], pts);

    var walkers = Math.min(MAX_WALKERS, stats.estimated_active || 0);
    for (var i = 0; i < walkers; i++) {
      var back = at.arc - (i + 1) * 13 * k;
      if (back <= 0) break;
      var w = T.pointAt(pts, at.at, back);
      var g = make('g', { class: 'trail-walker', transform: 'translate(' + w.x + ' ' + w.y + ')', style: '--i:' + i }, svg);
      make('circle', { class: 'trail-lantern-glow', r: 8 * k }, g);
      make('circle', { class: 'trail-walker-core', r: 2.4 * k }, g);
    }
    lantern(at.point[0], at.point[1], k);
  }

  function drawCosmic(entry) {
    var scene = T.cosmicScene(entry, total());
    var vb, k;
    if (scene.kind === 'ring') {
      vb = [40, 40, 920, 920];
      trail.classList.remove('trail--wide');
      k = sizeMap(vb);
      clearMap();
      defs();
      var r = scene.ring;
      make('circle', { class: 'trail-road', cx: r.cx, cy: r.cy, r: r.r, 'stroke-width': 1.3 * k }, svg);
      var a = scene.arc.angle;
      if (a > 0) {
        var end = scene.lantern;
        make('path', {
          class: 'trail-ink', pathLength: 1, 'stroke-width': 2.2 * k,
          d: 'M' + r.cx + ' ' + (r.cy - r.r) + 'A' + r.r + ' ' + r.r + ' 0 ' + (a > Math.PI ? 1 : 0) + ' 1 ' + end[0] + ' ' + end[1]
        }, svg);
      }
      make('circle', { class: 'trail-end', cx: r.cx, cy: r.cy - r.r, r: 3 * k }, svg);
      captionEl.textContent = "The equator, 40,075 km, with the share we've walked.";
    } else {
      vb = [-24, 20, 1048, 80];
      trail.classList.add('trail--wide');
      k = sizeMap(vb);
      clearMap();
      defs();
      var e = scene.earth, b = scene.body;
      make('line', { class: 'trail-road trail-road--far', x1: e.cx + e.r, y1: e.cy, x2: b.cx - b.r, y2: b.cy, 'stroke-width': 1.1 * k }, svg);
      if (scene.lantern[0] > scene.ink[0][0]) {
        make('path', { class: 'trail-ink', pathLength: 1, 'stroke-width': 2.2 * k, d: T.pathD(scene.ink) }, svg);
      }
      make('circle', { class: 'trail-body trail-body--earth', cx: e.cx, cy: e.cy, r: e.r }, svg);
      make('circle', { class: 'trail-body trail-body--' + (entry.id === 'to-the-sun' ? 'sun' : 'moon'), cx: b.cx, cy: b.cy, r: b.r }, svg);
      label('Earth', e.cx, e.cy + e.r, vb);
      label(entry.body.replace(/^the /, ''), b.cx, b.cy + b.r, vb);
      var apart = entry.id === 'to-the-sun' ? '149.6 million km' : '384,400 km';
      captionEl.textContent = 'Earth and ' + entry.body + ', ' + apart + ' apart, to scale' +
        (scene.enlarged.length ? '; ' + scene.enlarged.join(' and ') + ' drawn larger than ' + (scene.enlarged.length > 1 ? 'they are' : 'it is') : '') + '.';
    }
    lantern(scene.lantern[0], scene.lantern[1], k);
  }

  // --- the passport ---

  var STAMP_NAMES = { 'around-earth': 'Earth', 'to-the-moon': 'Moon', 'to-the-sun': 'Sun' };
  var STAMP_GLYPHS = {
    'around-earth': '<circle cx="50" cy="50" r="34"/><path class="trail-stamp-walked" d="M50 16A34 34 0 0 1 62 18.2"/>',
    'to-the-moon': '<path d="M60 18a34 34 0 1 0 0 64a26 26 0 1 1 0-64z"/>',
    'to-the-sun': '<circle cx="50" cy="50" r="20"/><path d="M50 14v10M50 76v10M14 50h10M76 50h10M24.5 24.5l7 7M68.5 68.5l7 7M24.5 75.5l7-7M68.5 31.5l7-7"/>'
  };

  function stampGlyph(entry) {
    var road = roads && roads.roads[entry.id];
    if (!road) return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">' + (STAMP_GLYPHS[entry.id] || '') + '</svg>';
    var side = Math.max(road.w, road.h), pad = side * 0.08;
    return '<svg viewBox="' + [(road.w - side) / 2 - pad, (road.h - side) / 2 - pad, side + 2 * pad, side + 2 * pad].join(' ') +
      '" aria-hidden="true" focusable="false"><path d="' + T.pathD(T.points(road)) + '"/></svg>';
  }

  function renderPassport(today, shown) {
    passportEl.replaceChildren();
    if (!roads) return;
    var list = routes.pilgrimages.slice().sort(function (a, b) { return a.km - b.km; }).concat(routes.horizons);
    list.forEach(function (entry) {
      if (entry.kind !== 'cosmic' && !roads.roads[entry.id]) return;
      var s = T.stamp(entry.km, total());
      var name = STAMP_NAMES[entry.id] || roads.roads[entry.id].short;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'trail-stamp' + (entry.id === today.id ? ' is-today' : '') + (entry.kind === 'cosmic' ? ' trail-stamp--sky' : '');
      b.setAttribute('aria-pressed', entry.id === shown.id ? 'true' : 'false');
      b.setAttribute('aria-label', (entry.nameEn || entry.body) + ': ' +
        (s.times ? 'walked ' + (s.times === 1 ? 'once' : s.times + ' times') : s.text + ' of the way') +
        (entry.id === today.id ? ", today's" : ''));
      b.innerHTML = stampGlyph(entry) + '<span class="trail-stamp-name"></span><span class="trail-stamp-count"></span>';
      b.querySelector('.trail-stamp-name').textContent = name;
      b.querySelector('.trail-stamp-count').textContent = s.text;
      b.addEventListener('click', function () { show(entry.id); });
      passportEl.appendChild(b);
    });
  }

  // --- putting it together ---

  function draw(quick) {
    var today = todayEntry();
    var shown = (shownId && entryById(shownId)) || today;
    var isToday = shown.id === today.id;
    var road = shown.kind !== 'cosmic' && roads && roads.roads[shown.id];
    var at = road ? T.place(road, shown.km, total()) : null;

    var since = renderWords(shown, isToday, at);
    trail.classList.toggle('trail--no-map', !(road || shown.kind === 'cosmic'));
    if (road) drawRoad(shown, at, since);
    else if (shown.kind === 'cosmic') drawCosmic(shown);
    else clearMap();
    renderPassport(today, shown);
    tomorrowEl.textContent = T.tomorrowLine(R.chooseEntry(new Date(Date.now() + 864e5), routes), today);

    if (quick && revealed) {
      trail.classList.remove('is-drawn');
      trail.classList.add('is-quick');
      void svg.getBoundingClientRect();
      requestAnimationFrame(function () { trail.classList.add('is-drawn'); });
    }
  }

  function show(id) {
    var today = todayEntry();
    shownId = today && id === today.id ? null : id;
    draw(true);
    if (window.umami) window.umami.track('trail-road', { road: id });
  }

  function render() {
    if (!stats || !routesSettled) return;
    if (!routes) {
      milestoneEl.textContent = 'The path is beginning.';
      renderStats();
      renderStreak();
      renderWalking();
      trail.classList.add('trail--no-map', 'is-drawn');
      return;
    }
    renderStats();
    renderStreak();
    renderWalking();
    draw(false);
  }

  // --- the community, and who is walking now ---

  /* What the last visit stored, and this one in its place. */
  function remember() {
    var km = total();
    if (!(km > 0)) return;
    var saved = null;
    try { saved = JSON.parse(window.localStorage.getItem(VISIT_KEY)); } catch (e) { saved = null; }
    var step = T.visitStep(saved, km, Date.now());
    baseline = step.baseline;
    try { window.localStorage.setItem(VISIT_KEY, JSON.stringify(step.next)); } catch (e) { /* private mode: no line */ }
  }

  function tellThePage() {
    var recent = walkingNow();
    if (recent) {
      var logo = byId('footer-logo');
      if (logo) logo.classList.add('heartbeat');
    }
    window.PilgrimWalkers = { active: stats.estimated_active || 0, recent: recent };
    window.dispatchEvent(new CustomEvent('pilgrim:walkers', { detail: window.PilgrimWalkers }));
  }

  statsEl.addEventListener('click', function () {
    imperial = !imperial;
    if (!stats) return;
    renderStats();
    if (current) {
      var s = T.since(current.entry.kind === 'cosmic' ? null : roads && roads.roads[current.entry.id], current.entry.km, baseline, total(), Date.now(), READER_TZ, imperial);
      if (s) sinceEl.textContent = s.text;
    }
  });

  // The lantern's clock moves on while the page is open.
  setInterval(function () {
    if (current && !document.hidden) renderSky(current.entry, current.at);
  }, 60000);

  fetchJson(ROUTES_CDN)
    .catch(function () { return fetchJson(ROUTES_LOCAL); })
    .then(function (asset) { routes = asset; })
    .catch(function () { /* no routes: the words still say what they can */ })
    .then(function () { routesSettled = true; render(); });

  fetchJson(STATS)
    .then(function (data) { stats = data; remember(); tellThePage(); render(); })
    .catch(function () {
      milestoneEl.textContent = 'The path is beginning.';
      trail.classList.add('trail--no-map', 'is-drawn');
    });

  function askForRoads() {
    if (roadsAsked) return;
    roadsAsked = true;
    fetchJson(ROADS)
      .then(function (asset) { roads = asset; render(); })
      .catch(function () { /* the words and the sky scenes still draw */ });
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (seen, io) {
      if (!seen[0].isIntersecting) return;
      io.disconnect();
      askForRoads();
    }, { rootMargin: '900px 0px' }).observe(section);

    new IntersectionObserver(function (seen, io) {
      if (!seen[0].isIntersecting) return;
      io.disconnect();
      revealed = true;
      trail.classList.add('is-drawn');
    }, { threshold: 0.2 }).observe(trail);
  } else {
    askForRoads();
    revealed = true;
    trail.classList.add('is-drawn');
  }

  var resizeTimer = 0, lastWidth = window.innerWidth;
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { if (stats && routes) draw(false); }, 150);
  });
})();
