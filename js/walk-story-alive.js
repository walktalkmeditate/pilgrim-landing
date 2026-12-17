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
 */

(function () {
  'use strict';

  var root = document.querySelector('.walk-story');
  if (!root) return;

  var TICK_MS = 200;
  var WAIT_MS = 1800;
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

  function tick() {
    if (active < 0) return;
    markNewest(newestPhoto());
    watchStillness();
  }

  function running() {
    return inView && !document.hidden && !stillness.matches && root.classList.contains('walk-story--pinned');
  }

  function update() {
    clearInterval(timer);
    timer = 0;
    if (!running()) { markNewest(null); wait(-1); return; }
    drawWet();
    lastHold = null;
    tick();
    timer = setInterval(tick, TICK_MS);
  }

  root.addEventListener('walkstory:scene', function (e) {
    active = e.detail.index;
    lastHold = null;
    wait(-1);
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
