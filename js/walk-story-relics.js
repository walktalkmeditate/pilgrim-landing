/* The walk's photos, opened whole. Loaded by index.html only, after
 * js/walk-story.js.
 *
 * Each photo the walk story's line reaches, and each pinned on scene 07's
 * summary, opens in a lightbox made of the walk: it covers the page in the
 * sky of the scene the photo was taken in; the photo grows out of the pin
 * it was tapped in, stands first as the sepia print it surfaced as and
 * develops into colour; under it, scene 07's route marks where each of the
 * seven was taken, inked as far as this one, and its pins go there. The
 * arrows, the keys, a swipe and the pins step through all seven in walk
 * order; scene 07's "See the seven photos" opens the first, for a keyboard
 * or a screen reader. Closing, the photo goes back into its pin if that
 * pin shows, or fades.
 *
 * Scene 07's summary holds the list: each relic's data-full is the photo
 * whole, its data-km the distance along the walk, its --at the share of
 * the route walked and its left/top where it stands on the map; a photo on
 * the line is the relic with the same picture, and its scene gives its sky.
 *
 * The lines reveal their photos with the scroll, so a photo not yet reached
 * is drawn but unseen, and the page's taps pass through it to whatever is
 * shown beneath (a later scene lies over an earlier one).
 */

(function () {
  'use strict';

  var root = document.querySelector('.walk-story');
  var box = document.getElementById('ws-lightbox');
  if (!root || !box || typeof box.showModal !== 'function') return;

  var SVG = 'http://www.w3.org/2000/svg';
  // Scene 07's map is 390 × 320; its route, with room for the pins.
  var MAP = [390, 320], CROP = [60, 84, 282, 190];
  var SWIPE_PX = 48;
  var GROW_MS = 560, SHRINK_MS = 420, FADE_MS = 360, SLIDE_MS = 420;
  var EASE = 'cubic-bezier(0.2, 0.75, 0.15, 1)';

  var still = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var sky = box.querySelector('.ws-lightbox-sky');
  var frame = box.querySelector('.ws-lightbox-frame');
  var print = box.querySelector('.ws-lightbox-print');
  var image = box.querySelector('.ws-lightbox-image');
  var countEl = box.querySelector('.ws-lightbox-count');
  var caption = box.querySelector('.ws-lightbox-caption');
  var mapEl = box.querySelector('.ws-lightbox-map');
  var rest = Array.prototype.slice.call(box.querySelectorAll('.ws-lightbox-where, .ws-lightbox-step, .ws-lightbox-close'));

  var skyOf = {};
  Array.prototype.forEach.call(root.querySelectorAll('.ws-photo'), function (g) {
    var img = g.querySelector('image');
    var scene = g.closest('.walk-story-scene');
    var href = img && img.getAttribute('href');
    if (href && scene && !skyOf[href]) skyOf[href] = scene.getAttribute('data-sky');
  });

  var photos = Array.prototype.slice.call(root.querySelectorAll('.ws-relic')).map(function (r, i) {
    var thumb = r.getAttribute('src');
    return {
      n: i + 1, relic: r, thumb: thumb, full: r.getAttribute('data-full'), km: r.getAttribute('data-km'),
      at: parseFloat(r.style.getPropertyValue('--at')), x: parseFloat(r.style.left), y: parseFloat(r.style.top),
      sky: skyOf[thumb] || 'day'
    };
  });
  if (!photos.length) return;

  var at = 0, asked = 0, fetched = {}, closing = false;
  var walked = null, pins = [];

  // --- where you stood ---

  function buildMap() {
    var route = root.querySelector('.ws-summary-path');
    if (!mapEl || !route) return;
    var svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', CROP.join(' '));
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    ['ws-lightbox-route', 'ws-lightbox-walked'].forEach(function (cls) {
      var path = document.createElementNS(SVG, 'path');
      path.setAttribute('class', cls);
      path.setAttribute('d', route.getAttribute('d'));
      path.setAttribute('pathLength', '1');
      svg.appendChild(path);
      walked = path;
    });
    mapEl.appendChild(svg);
    photos.forEach(function (p, i) {
      var pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'ws-lightbox-pin';
      pin.style.left = ((p.x / 100 * MAP[0] - CROP[0]) / CROP[2] * 100).toFixed(2) + '%';
      pin.style.top = ((p.y / 100 * MAP[1] - CROP[1]) / CROP[3] * 100).toFixed(2) + '%';
      pin.setAttribute('aria-label', 'Photo ' + p.n + ', ' + p.km + ' km into the walk');
      var thumb = document.createElement('img');
      thumb.src = p.thumb;
      thumb.alt = '';
      pin.appendChild(thumb);
      pin.addEventListener('click', function () { if (i !== at) show(i, i > at ? 1 : -1); });
      mapEl.appendChild(pin);
      pins.push(pin);
    });
  }

  // --- the photo ---

  function wrap(i) { return (i + photos.length) % photos.length; }

  function fetchAhead(i) {
    var p = photos[wrap(i)];
    if (fetched[p.full] || typeof window.Image !== 'function') return;
    fetched[p.full] = true;
    new window.Image().src = p.full;
  }

  function moving() { return !still.matches && typeof frame.animate === 'function'; }

  /* One image shows every photo, and a browser goes on painting the last
     until the next has loaded; so it hides the moment another is asked
     for, the print standing in, and develops only when that one is whole.
     A photo stepped past that finishes late shows nothing. */
  function show(i, dir) {
    at = wrap(i);
    var p = photos[at];
    var ticket = ++asked;
    fetched[p.full] = true;
    box.setAttribute('data-sky', p.sky);
    print.src = p.thumb;
    image.classList.add('is-loading');
    image.src = p.full;
    image.alt = 'Photo ' + p.n + ' of ' + photos.length + ' from the walk, ' + p.km + ' km in';
    countEl.textContent = 'Photo ' + p.n + ' of ' + photos.length;
    caption.textContent = p.km + ' km into the walk';
    if (walked) walked.style.strokeDashoffset = String(1 - p.at);
    pins.forEach(function (pin, k) {
      pin.classList.toggle('is-walked', k < at);
      if (k === at) pin.setAttribute('aria-current', 'true');
      else pin.removeAttribute('aria-current');
    });
    var whole = image.decode ? image.decode() : window.Promise.resolve();
    whole.catch(function () {}).then(function () {
      if (ticket === asked) image.classList.remove('is-loading');
    });
    fetchAhead(at - 1);
    fetchAhead(at + 1);
    if (dir && moving()) {
      frame.animate([{ transform: 'translateX(' + (dir * 40) + 'px)', opacity: 0.35 }, { transform: 'none', opacity: 1 }],
        { duration: SLIDE_MS, easing: EASE });
    }
  }

  /* The pin a photo stands in on the page, if it shows: its ring on the
     line, or its relic on scene 07's map. */
  function shown(el) {
    var o = 1;
    for (var n = el; n && n !== root.parentNode; n = n.parentNode) {
      if (n.nodeType === 1) o *= parseFloat(window.getComputedStyle(n).opacity);
    }
    return o;
  }

  function onScreen(el) {
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.right > 0 && r.top < window.innerHeight && r.left < window.innerWidth;
  }

  function pinOf(p) {
    var rings = Array.prototype.slice.call(root.querySelectorAll('.ws-photo')).filter(function (g) {
      var img = g.querySelector('image');
      return img && img.getAttribute('href') === p.thumb;
    }).map(function (g) { return g.querySelector('.ws-photo-ring'); });
    var all = rings.concat([p.relic]).filter(Boolean);
    for (var i = 0; i < all.length; i++) if (shown(all[i]) >= 0.35 && onScreen(all[i])) return all[i];
    return null;
  }

  /* The photo between the circle of its pin and the whole frame: scaled to
     the pin's width and clipped to the frame's centre square, rounded to a
     circle, which is exactly the thumbnail the pin shows. */
  function morph(pin, closing, done) {
    if (!moving()) { if (done) done(); return; }
    rest.concat(sky ? [sky] : []).forEach(function (el) {
      el.animate(closing ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, easing: 'ease', fill: 'both' });
    });
    var p = pin && pin.getBoundingClientRect();
    var f = frame.getBoundingClientRect();
    var run;
    if (p && p.width && f.width) {
      var band = (f.height - f.width) / 2;
      var circle = {
        transform: 'translate(' + (p.left + p.width / 2 - f.left - f.width / 2) + 'px, ' + (p.top + p.height / 2 - f.top - f.height / 2) + 'px) scale(' + (Math.min(p.width, p.height) / f.width) + ')',
        clipPath: 'inset(' + band + 'px 0px round ' + (f.width / 2) + 'px)'
      };
      var whole = { transform: 'none', clipPath: 'inset(0px 0px round 4px)' };
      run = frame.animate(closing ? [whole, circle] : [circle, whole], { duration: closing ? SHRINK_MS : GROW_MS, easing: EASE, fill: closing ? 'forwards' : 'none' });
    } else {
      var small = { transform: 'scale(0.94)', opacity: 0 }, full = { transform: 'none', opacity: 1 };
      run = frame.animate(closing ? [full, small] : [small, full], { duration: FADE_MS, easing: 'ease', fill: closing ? 'forwards' : 'none' });
    }
    run.onfinish = function () { if (done) done(); };
  }

  function clearAnimations() {
    [frame, sky].concat(rest).forEach(function (el) {
      if (el && el.getAnimations) el.getAnimations().forEach(function (a) { a.cancel(); });
    });
  }

  function open(i, from) {
    if (box.open) return;
    closing = false;
    clearAnimations();
    show(i, 0);
    box.showModal();
    morph(from, false);
    if (window.umami) window.umami.track('story-photo-open', { photo: photos[at].n });
  }

  function close() {
    if (closing || !box.open) return;
    closing = true;
    morph(pinOf(photos[at]), true, function () {
      box.close();
      clearAnimations();
      closing = false;
    });
  }

  /* The photo under a tap that is showing, if any: the topmost photo there
     may be a later scene's, not yet reached. */
  function photoAt(x, y) {
    var under = document.elementsFromPoint(x, y);
    for (var i = 0; i < under.length; i++) {
      var el = under[i];
      var target = el.closest ? el.closest('.ws-photo, .ws-relic') : null;
      if (!target || shown(el) < 0.35) continue;
      var relic = target.classList.contains('ws-relic');
      var thumb = relic ? target.getAttribute('src') : (target.querySelector('image') || el).getAttribute('href');
      for (var k = 0; k < photos.length; k++) {
        if (photos[k].thumb === thumb) return { k: k, pin: relic ? target : target.querySelector('.ws-photo-ring') };
      }
    }
    return null;
  }

  root.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.ws-photo, .ws-relic')) return;
    var hit = photoAt(e.clientX, e.clientY);
    if (hit) open(hit.k, hit.pin);
  });

  // A photo not yet reached shows no pointer.
  root.addEventListener('pointerover', function (e) {
    var target = e.target.closest ? e.target.closest('.ws-photo, .ws-relic') : null;
    if (target) target.classList.toggle('is-openable', shown(e.target) >= 0.35);
  });

  // Scene 07's button: the way in that a keyboard and a screen reader have.
  var opener = root.querySelector('.ws-photos-open');
  if (opener) opener.addEventListener('click', function () { open(0, null); });

  box.querySelector('.ws-lightbox-close').addEventListener('click', close);
  box.querySelector('.ws-lightbox-prev').addEventListener('click', function () { show(at - 1, -1); });
  box.querySelector('.ws-lightbox-next').addEventListener('click', function () { show(at + 1, 1); });
  box.addEventListener('click', function (e) { if (e.target === box || e.target === sky) close(); });
  box.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
  box.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1, -1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); show(at + 1, 1); }
  });

  // A swipe across the photo steps on or back.
  var swipe = null;
  frame.addEventListener('pointerdown', function (e) { swipe = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
  frame.addEventListener('pointercancel', function () { swipe = null; });
  frame.addEventListener('pointerup', function (e) {
    if (!swipe || e.pointerId !== swipe.id) return;
    var dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    if (dx < 0) show(at + 1, 1);
    else show(at - 1, -1);
  });

  buildMap();
})();
