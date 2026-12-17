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
 */

(function () {
  'use strict';

  var root = document.querySelector('.walk-story');
  if (!root) return;

  var TICK_MS = 200;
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

  function tick() {
    if (active < 0) return;
    markNewest(newestPhoto());
  }

  function running() {
    return inView && !document.hidden && !stillness.matches && root.classList.contains('walk-story--pinned');
  }

  function update() {
    clearInterval(timer);
    timer = 0;
    if (!running()) { markNewest(null); return; }
    tick();
    timer = setInterval(tick, TICK_MS);
  }

  root.addEventListener('walkstory:scene', function (e) { active = e.detail.index; if (running()) tick(); });
  root.addEventListener('walkstory:enter', function () { inView = true; update(); });
  root.addEventListener('walkstory:leave', function () { inView = false; update(); });
  document.addEventListener('visibilitychange', update);
  if (stillness.addEventListener) stillness.addEventListener('change', update);

  // A page that opens inside the story was entered before this script ran.
  inView = document.body.classList.contains('walk-story-pinned');
  active = scenes.findIndex(function (s) { return s.classList.contains('is-active'); });
  update();
})();
