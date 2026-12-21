(function () {
  'use strict';

  var HOUR = 60 * 60 * 1000;
  var POLL_INTERVAL = 30000;
  var CLOCK_TOLERANCE = 30000;
  var collective = null;
  var routesSettled = false;
  var stats = null;
  var lastWalkAt = null;
  var lastKey = null;
  var polling = false;

  var lantern = document.getElementById('lantern');
  var recentLine = document.getElementById('recent-line');
  var activeLine = document.getElementById('active-line');
  var walkPrompt = document.getElementById('walk-prompt');
  var takePrompt = document.getElementById('take-prompt');
  var pocket = document.getElementById('pocket');
  var pocketTitle = document.getElementById('pocket-title');
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var prompts = {
    dawn: 'Notice what’s already awake.',
    day: 'Listen for the farthest sound you can hear.',
    dusk: 'Notice the first window with a light on.',
    night: 'Pause somewhere you can see a little sky.'
  };

  // Same two-source read as the homepage: the CDN copy is what
  // `scripts/publish-collective-routes` updates, the committed copy is the
  // fallback that keeps this page rendering when the CDN is unreachable or
  // sends no CORS header for this origin.
  var ROUTES_CDN = 'https://cdn.pilgrimapp.org/collective/routes.json';
  var ROUTES_LOCAL = '/assets/collective-routes.json';

  function fetchJson(url, cache) {
    var signal = typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(12000) : undefined;
    return fetch(url, { cache: cache, signal: signal }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }

  function setText(node, text) {
    if (node.textContent !== text) node.textContent = text;
  }

  function updatePrompt() {
    setText(walkPrompt, prompts[BreatheTint.hourTint(new Date()).name]);
  }

  function clearLantern() {
    lantern.classList.remove('is-catching', 'is-lighting');
  }

  function lightLantern(firstLight) {
    if (motion.matches || document.hidden || pocket.open) return;
    clearLantern();
    void lantern.offsetWidth; // Restart the animation if a new walk arrives during the opening glow.
    lantern.classList.toggle('is-lighting', firstLight);
    lantern.classList.add('is-catching');
  }

  lantern.addEventListener('animationend', function (event) {
    if (event.animationName === 'lantern-glow') clearLantern();
  });
  motion.addEventListener('change', clearLantern);

  if (typeof pocket.showModal === 'function') {
    takePrompt.hidden = false;
    takePrompt.addEventListener('click', function () {
      pocketTitle.textContent = walkPrompt.textContent;
      pocket.showModal();
    });
    pocket.addEventListener('close', updatePrompt);
  }

  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }

  function el(tag, text) {
    var e = document.createElement(tag);
    if (text != null) e.textContent = text;
    return e;
  }

  function isRecent(now) {
    return lastWalkAt !== null && now - lastWalkAt < HOUR;
  }

  function renderPresence(available, active, now) {
    var recent = isRecent(now);
    activeLine.hidden = !(active > 0);
    if (active > 0) {
      setText(activeLine, active === 1 ? 'About one person walking with you right now.' :
        'About ' + fmt(active) + ' people walking with you right now.');
    }
    setText(recentLine, recent ? 'Someone finished a walk in the last hour.' :
      available ? 'It’s quiet on the path for now.' : 'The collective is out of earshot for now.');
  }

  function renderStreak(days) {
    var section = document.getElementById('streak-section');
    var line = document.getElementById('streak-line');
    if (days && days > 0) {
      setText(line, 'Someone has walked every day for ' + days + ' days in a row.');
      section.hidden = false;
    } else {
      section.hidden = true;
    }
  }

  function renderCumulative(walks, distanceKm) {
    var section = document.getElementById('cumulative-section');
    var count = document.getElementById('cumulative-count');
    var milestone = document.getElementById('milestone-line');

    if (!walks || walks <= 0) {
      section.hidden = true;
      return;
    }
    setText(count, fmt(walks));
    section.hidden = false;
    milestone.hidden = !routesSettled;
    if (!routesSettled) return;

    var m = null;
    var crossed = [];

    if (collective && isFinite(distanceKm)) {
      m = CollectiveRoutes.select(distanceKm, new Date(), collective);

      if (distanceKm > 0) {
        try {
          var KEY = 'pilgrim.collective.lastSeenKm';
          var prev = parseFloat(localStorage.getItem(KEY));
          crossed = CollectiveRoutes.crossingsSince(prev, distanceKm, collective);
          if (!(prev >= 0) || distanceKm >= prev) localStorage.setItem(KEY, String(distanceKm));
        } catch (e) { /* localStorage unavailable — skip crossings */ }
      }
    }

    var key = m ? JSON.stringify([m.label, m.seasonLine, m.reflection, m.annualLine, m.daylightHref, crossed]) : '';
    if (key === lastKey) return;
    lastKey = key;

    var nodes = [];
    if (m) {
      nodes.push(document.createTextNode(m.label));
      if (m.seasonLine) { nodes.push(el('br')); nodes.push(document.createTextNode(m.seasonLine)); }
      if (m.reflection) { nodes.push(el('br')); nodes.push(el('em', m.reflection)); }
      if (m.annualLine) { nodes.push(el('br')); nodes.push(document.createTextNode(m.annualLine)); }
      if (m.daylightHref) {
        nodes.push(el('br'));
        var a = document.createElement('a'); a.href = m.daylightHref; a.textContent = 'find its light →';
        nodes.push(a);
      }
      crossed.forEach(function (nameEn) {
        nodes.push(el('br'));
        nodes.push(document.createTextNode('Since you were last here, together we completed the ' + nameEn + '.'));
      });
    } else {
      nodes.push(document.createTextNode('The path is beginning.'));
    }
    milestone.replaceChildren.apply(milestone, nodes);
  }

  function render(d) {
    var now = Date.now();
    var completedAt = Date.parse(d.last_walk_at);
    var newer = completedAt <= now + CLOCK_TOLERANCE && (lastWalkAt === null || completedAt > lastWalkAt);
    if (newer) {
      lastWalkAt = completedAt;
      if (stats && isRecent(now)) lightLantern(false);
    }
    stats = d;
    renderPresence(true, d.estimated_active || 0, now);
    renderStreak(d.streak_days || 0);
    renderCumulative(d.total_walks || 0, d.total_distance_km || 0);
  }

  function fetchNow() {
    if (document.hidden) return;
    updatePrompt();
    if (polling) return;
    polling = true;
    fetchJson('https://walk.pilgrimapp.org/api/now', 'no-store')
      .then(function (d) {
        if (!d || !Number.isFinite(d.total_walks)) throw new Error('Invalid counter response');
        render(d);
      })
      .catch(function () { renderPresence(false, 0, Date.now()); })
      .finally(function () { polling = false; });
  }

  fetchJson(ROUTES_CDN)
    .catch(function () { return fetchJson(ROUTES_LOCAL); })
    .then(function (data) { collective = data; })
    .catch(function () { /* Keep the collective totals available without route details. */ })
    .then(function () {
      routesSettled = true;
      if (stats) renderCumulative(stats.total_walks, stats.total_distance_km || 0);
    });

  lightLantern(true);
  fetchNow();
  setInterval(fetchNow, POLL_INTERVAL);
  document.addEventListener('visibilitychange', fetchNow);
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) fetchNow();
  });
})();
