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
  // The moon's centre stays clear of the fixed top bar and of the words,
  // by about half its drawn size (32px canvas at scale 1.4).
  var MOON_CLEAR_TOP = 84;
  var MOON_CLEAR_WORDS = 30;

  function renderOffering(offering) {
    var el = document.getElementById('walk-opening-offering');
    if (!el) return;
    el.hidden = !offering;
    if (!offering) return;
    el.querySelector('p').textContent = offering.text;
    el.querySelector('footer').textContent = offering.heard ? '— ' + offering.heard : '';
  }

  function moonBand(opening) {
    var box = opening.getBoundingClientRect();
    var words = opening.querySelector('.walk-opening-words').getBoundingClientRect();
    return {
      top: (MOON_CLEAR_TOP / box.height) * 100,
      bottom: ((words.top - box.top - MOON_CLEAR_WORDS) / box.height) * 100
    };
  }

  function renderMoon(moon, nowMs, darkSky, opening) {
    var el = document.getElementById('walk-opening-moon');
    if (!el || !window.Moon) return;
    var place = function () {
      var spot = moon && window.WalkCore.moonPlacement(moon.altitude, moon.azimuth, moonBand(opening));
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
    }, { rootMargin: '0px 0px -95% 0px' }).observe(opening);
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
    var Core = window.WalkCore;
    if (!opening || !Core || !window.SunPathMath) return;
    var state = Core.openingState(feed, opts.now, opts.scroll, window.SunPathMath);
    var duck = document.getElementById('walk-opening-duck');
    duck.dataset.pose = state.pose;
    if (duck.getAttribute('src') !== DUCK_SRC[state.pose]) duck.setAttribute('src', DUCK_SRC[state.pose]);
    document.getElementById('walk-state-line').textContent = state.line;
    renderOffering(state.offering);
    opening.dataset.weather = state.weather;
    opening.dataset.sky = state.sky;
    document.body.dataset.sky = state.sky;
    renderMoon(state.moon, opts.now, state.darkSky, opening);
    watchTopbar(opening);
    keepDoorForBack(duck);
  }

  window.WalkOpening = { render: render };
})();
