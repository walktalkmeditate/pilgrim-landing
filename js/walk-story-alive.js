/* The walk story, alive between scrolls. Loaded by index.html only, after
 * js/walk-story.js, whose events say which scene is on stage and when the
 * reader enters and leaves it; each scene's --hold, which js/walk-story.js
 * writes inline, says how far into it the reader is.
 *
 * Nothing here runs unless the story is pinned and on screen, the tab is
 * shown, and the reader has not asked for reduced motion. Everything it
 * does is a class or a few drawn marks; the motion itself is CSS
 * (css/walk-story.css).
 *
 * - The newest photo the walk has reached drifts in its circle until the
 *   next one is reached (.is-newest).
 * - The ink just behind the walker is wet: copies of each walked line
 *   (.ws-line-wet, twice, and .ws-line-sheen) draw only its last stretch,
 *   swelling toward the walker, and dry away when the reader stops.
 * - The walk waits for the reader: held still for a moment, the scene is
 *   .is-waiting; its walker shifts its weight, the newest photo's ripple
 *   pulses once, and the wet ink dries in place.
 * - The line wears its sky: dew glints on the walked line at dawn, motes
 *   drift above it in the golden hour, fireflies rise from it at dusk and
 *   at night (.ws-life). They are laid on the part already walked, and
 *   laid again as the walker goes on.
 */

(function () {
  'use strict';

  var root = document.querySelector('.walk-story');
  if (!root) return;

  var TICK_MS = 200;
  var WAIT_MS = 1800;
  // How many of each, and how much further the walker goes before they
  // are laid again along the longer walked line.
  var LIFE = { dawn: { kind: 'dew', n: 7 }, golden: { kind: 'mote', n: 9 }, dusk: { kind: 'firefly', n: 6 }, night: { kind: 'firefly', n: 7 } };
  var RELAY = 0.12;
  // One for every so many units of walked line, so a short line is not
  // swarmed; never fewer than two.
  var SPACING = 60;
  var SVG = 'http://www.w3.org/2000/svg';
  // A photo counts as reached once it has surfaced at the top of its stem.
  var SURFACED = 0.08;

  var stillness = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var scenes = Array.prototype.slice.call(root.querySelectorAll('.walk-story-scene'));
  var photos = scenes.map(function (scene) {
    return Array.prototype.slice.call(scene.querySelectorAll('.ws-photo')).map(function (g) {
      return { g: g, at: parseFloat(g.style.getPropertyValue('--at')), file: (g.querySelector('image') || g).getAttribute('href') };
    });
  });

  var active = -1, inView = false, timer = 0, newest = null;
  var lastHold = null, movedAt = 0, waiting = -1, wetDrawn = false;
  var life = null, lifeInk = -1;

  function holdOf(i) {
    var h = parseFloat(scenes[i].style.getPropertyValue('--hold'));
    return isNaN(h) ? 0 : h;
  }

  /* The last photo reached: the active scene's, as far as its hold, or
     else the last of the latest scene before it that has any. */
  function newestPhoto() {
    for (var i = active; i >= 0; i--) {
      var hold = i === active ? holdOf(i) : 1;
      var reached = photos[i].filter(function (p) { return p.at + SURFACED <= hold; });
      if (reached.length) return reached[reached.length - 1].file;
    }
    return null;
  }

  function markNewest(file) {
    if (file === newest) return;
    newest = file;
    photos.forEach(function (list) {
      list.forEach(function (p) { p.g.classList.toggle('is-newest', !!file && p.file === file); });
    });
  }

  /* Copies of each scene's walked line, the one its walker rides, drawn
     after it: the wet stretch, its fresher end, and their sheen. Each keeps the line's
     own ink end (Honor's is later) and its geometry's scale. */
  function drawWet() {
    if (wetDrawn) return;
    wetDrawn = true;
    scenes.forEach(function (scene) {
      Array.prototype.forEach.call(scene.querySelectorAll('.walk-story-line'), function (svg) {
        var line = svg.querySelector('.ws-line');
        if (!line) return;
        var end = line.classList.contains('ws-honor-yours') ? '0.88' : '0.85';
        var after = line.nextSibling;
        ['ws-line-wet', 'ws-line-wet ws-line-wet--fresh', 'ws-line-sheen'].forEach(function (cls) {
          var copy = document.createElementNS(SVG, 'path');
          copy.setAttribute('class', cls);
          copy.setAttribute('d', line.getAttribute('d'));
          copy.setAttribute('pathLength', '1');
          copy.setAttribute('aria-hidden', 'true');
          copy.style.setProperty('--ink-end', end);
          line.parentNode.insertBefore(copy, after);
        });
      });
    });
  }

  function wait(i) {
    if (i === waiting) return;
    if (waiting >= 0) scenes[waiting].classList.remove('is-waiting');
    waiting = i;
    if (i >= 0) scenes[i].classList.add('is-waiting');
  }

  /* Still for WAIT_MS, the scene on stage waits; any move wakes it. */
  function watchStillness() {
    var hold = holdOf(active), now = Date.now();
    if (hold !== lastHold) {
      lastHold = hold;
      movedAt = now;
      wait(-1);
    } else if (now - movedAt >= WAIT_MS) {
      wait(active);
    }
  }

  // A fixed scatter, so a scene's life looks the same each visit.
  function rnd(i, k) {
    var x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  function shownLine(scene) {
    var svgs = scene.querySelectorAll('.walk-story-line');
    for (var i = 0; i < svgs.length; i++) {
      if (window.getComputedStyle(svgs[i]).display !== 'none') return svgs[i];
    }
    return null;
  }

  function clearLife() {
    if (life && life.parentNode) life.parentNode.removeChild(life);
    life = null;
    lifeInk = -1;
  }

  function mark(tag, attrs, parent) {
    var n = document.createElementNS(SVG, tag);
    Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    parent.appendChild(n);
    return n;
  }

  /* The active scene's sky, laid along the part of its line walked so far. */
  function layLife() {
    var scene = scenes[active];
    var sky = LIFE[scene.getAttribute('data-sky')];
    var svg = sky && shownLine(scene);
    var line = svg && svg.querySelector('.ws-line');
    var end = line && line.classList.contains('ws-honor-yours') ? 0.88 : 0.85;
    var ink = line ? Math.min(1, holdOf(active) / end) : 0;
    if (!line || ink < 0.06) { clearLife(); return; }
    if (life && life.parentNode === svg && ink - lifeInk < RELAY) return;
    clearLife();
    var length = line.getTotalLength();
    var count = Math.max(2, Math.min(sky.n, Math.round(ink * length / SPACING)));
    life = mark('g', { class: 'ws-life ws-life--' + sky.kind, 'aria-hidden': 'true' }, svg);
    lifeInk = ink;
    for (var i = 0; i < count; i++) {
      var f = Math.min(0.97, (i + 0.25 + 0.5 * rnd(i, 1)) / count) * ink;
      var p = line.getPointAtLength(f * length);
      var dur = sky.kind === 'dew' ? 3 + 3 * rnd(i, 2) : sky.kind === 'mote' ? 9 + 5 * rnd(i, 2) : 5 + 4 * rnd(i, 2);
      var style = '--dur:' + dur.toFixed(2) + 's;--delay:' + (-dur * rnd(i, 3)).toFixed(2) + 's;' +
        '--dx:' + ((rnd(i, 4) - 0.5) * (sky.kind === 'mote' ? 70 : 30)).toFixed(1) + 'px;' +
        '--dy:' + (-(sky.kind === 'mote' ? 12 + 24 * rnd(i, 5) : 40 + 50 * rnd(i, 5))).toFixed(1) + 'px';
      var up = sky.kind === 'mote' ? 8 + 34 * rnd(i, 6) : 0;
      if (sky.kind === 'firefly') {
        // Risen a little from the grass beside the line, not all from it.
        var fx = (p.x + (rnd(i, 7) - 0.5) * 50).toFixed(1), fy = (p.y - 12 * rnd(i, 8)).toFixed(1);
        var fly = mark('g', { class: 'ws-firefly', style: style }, life);
        mark('circle', { class: 'ws-firefly-glow', cx: fx, cy: fy, r: 7 }, fly);
        mark('circle', { class: 'ws-firefly-core', cx: fx, cy: fy, r: 2.2 }, fly);
      } else {
        mark('circle', { class: 'ws-' + sky.kind, cx: p.x.toFixed(1), cy: (p.y - up).toFixed(1), r: sky.kind === 'dew' ? 2.6 : 2.1, style: style }, life);
      }
    }
  }

  function tick() {
    if (active < 0) return;
    markNewest(newestPhoto());
    watchStillness();
    layLife();
  }

  function running() {
    return inView && !document.hidden && !stillness.matches && root.classList.contains('walk-story--pinned');
  }

  function update() {
    clearInterval(timer);
    timer = 0;
    if (!running()) { markNewest(null); wait(-1); clearLife(); return; }
    drawWet();
    lastHold = null;
    tick();
    timer = setInterval(tick, TICK_MS);
  }

  root.addEventListener('walkstory:scene', function (e) {
    active = e.detail.index;
    lastHold = null;
    wait(-1);
    clearLife();
    if (running()) tick();
  });
  root.addEventListener('walkstory:enter', function () { inView = true; update(); });
  root.addEventListener('walkstory:leave', function () { inView = false; update(); });
  document.addEventListener('visibilitychange', update);
  if (stillness.addEventListener) stillness.addEventListener('change', update);

  // A page that opens inside the story was entered before this script ran.
  inView = document.body.classList.contains('walk-story-pinned');
  active = scenes.findIndex(function (s) { return s.classList.contains('is-active'); });
  update();
})();
