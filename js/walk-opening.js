/* /walk — the opening: the duck where it is right now, under its own sky.
 * Everything shown comes from WalkCore.openingState; this file only writes
 * it into walk.html's #walk-opening. Loaded after js/walk-core.js and
 * js/sunpath-math.js, before js/walk.js.
 */
(function () {
  'use strict';

  var DUCK_SRC = {
    walking: 'assets/duck/duck.gif',
    sitting: 'assets/duck/duck-still.png',
    asleep: 'assets/duck/duck-still.png'
  };

  function renderOffering(offering) {
    var el = document.getElementById('walk-opening-offering');
    if (!el) return;
    el.hidden = !offering;
    if (!offering) return;
    el.querySelector('p').textContent = offering.text;
    el.querySelector('footer').textContent = offering.heard ? '— ' + offering.heard : '';
  }

  function renderMoon(placement, nowMs) {
    var el = document.getElementById('walk-opening-moon');
    if (!el || !window.Moon) return;
    el.hidden = !placement;
    if (!placement) return;
    el.style.setProperty('--moon-x', placement.x + '%');
    el.style.setProperty('--moon-y', placement.y + '%');
    var paint = function () { window.Moon.renderMoon(el, window.Moon.getMoonPhase(new Date(nowMs))); };
    paint();
    // The moon's shading reads the theme; repaint when the toggle changes it.
    new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  function watchTopbar(opening) {
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (entries) {
      document.body.toggleAttribute('data-topbar-on-sky', entries[0].isIntersecting);
    }, { rootMargin: '0px 0px -95% 0px' }).observe(opening);
  }

  function render(feed, opts) {
    var opening = document.getElementById('walk-opening');
    var Core = window.WalkCore;
    if (!opening || !Core || !window.SunPathMath) return;
    var state = Core.openingState(feed, opts.now, opts.scroll, window.SunPathMath);
    opening.dataset.sky = state.sky;
    opening.dataset.weather = state.weather;
    document.body.dataset.sky = state.sky;
    var duck = document.getElementById('walk-opening-duck');
    duck.dataset.pose = state.pose;
    if (duck.getAttribute('src') !== DUCK_SRC[state.pose]) duck.setAttribute('src', DUCK_SRC[state.pose]);
    document.getElementById('walk-state-line').textContent = state.line;
    renderOffering(state.offering);
    renderMoon(state.moon, opts.now);
    watchTopbar(opening);
  }

  window.WalkOpening = { render: render };
})();
