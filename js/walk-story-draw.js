/* One walk, told by scroll — the painting asks for a line back. Nothing of the brush is loaded
 * until someone touches the finished painting; js/home-sheet.js does the rest.
 */
(function () {
  'use strict';
  var sheet = document.querySelector('.ws-painting'), invite = sheet && sheet.querySelector('.ws-invite');
  if (!invite) return;
  var scene = sheet.closest('.walk-story-scene'), loading = null;

  function load(src) {
    return new Promise(function (done, fail) {
      var s = document.createElement('script'); s.src = src; s.onload = done; s.onerror = fail; document.head.appendChild(s);
    });
  }
  function finished() { var hold = parseFloat(scene.style.getPropertyValue('--hold')); return isNaN(hold) || hold >= 0.87; }

  invite.addEventListener('click', function (e) {
    if (!finished()) return;
    // A sheet that fills the screen would leave nowhere to scroll past it, so there the drawing has a page of its own.
    if (sheet.clientWidth > window.innerWidth * 0.8 || sheet.clientHeight > window.innerHeight) { location.href = '/draw'; return; }
    var box = sheet.getBoundingClientRect(), at = { x: ((e.clientX - box.left) / box.width) * 100, y: ((e.clientY - box.top) / box.height) * 100 };
    loading = loading || load('/js/draw-core.js').then(function () { return load('/js/sheet.js'); }).then(function () { return load('/js/home-sheet.js'); });
    loading.then(function () { window.HomeSheet.wake(at); }).catch(function () { location.href = '/draw'; });
  });
  invite.hidden = false;
})();
