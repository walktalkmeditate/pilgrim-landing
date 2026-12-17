/* The walk's photos, opened whole. Loaded by index.html only, after
 * js/walk-story.js.
 *
 * Each photo the walk story's line reaches, and each pinned on scene 07's
 * summary, opens in a lightbox at its full size, with how far into the
 * walk it was taken; scene 07's "See the seven photos" opens the first,
 * for a keyboard or a screen reader, and the arrows step through all
 * seven in walk order. Scene 07's
 * summary holds the list: each relic's data-full is the photo whole and its
 * data-km the distance along the walk, and a photo on the line is the relic
 * with the same picture.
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

  var image = box.querySelector('.ws-lightbox-image');
  var caption = box.querySelector('.ws-lightbox-caption');
  var relics = Array.prototype.slice.call(root.querySelectorAll('.ws-relic'));
  var photos = relics.map(function (r, i) {
    return { thumb: r.getAttribute('src'), full: r.getAttribute('data-full'), km: r.getAttribute('data-km'), n: i + 1 };
  });
  var at = 0;

  function photoFor(thumb) {
    for (var i = 0; i < photos.length; i++) if (photos[i].thumb === thumb) return i;
    return -1;
  }

  /* How much of an element shows: its own opacity and every ancestor's,
     up to the story, multiplied. */
  function shown(el) {
    var o = 1;
    for (var n = el; n && n !== root.parentNode; n = n.parentNode) {
      if (n.nodeType === 1) o *= parseFloat(window.getComputedStyle(n).opacity);
    }
    return o;
  }

  /* One image shows every photo, and a browser goes on painting the last
     one until the next has loaded; so the image hides the moment another
     is asked for, and shows again only when that one is whole. A photo
     stepped past that finishes late shows nothing. */
  var asked = 0, fetched = {};

  function fetchAhead(i) {
    var p = photos[(i + photos.length) % photos.length];
    if (fetched[p.full] || typeof window.Image !== 'function') return;
    fetched[p.full] = true;
    new window.Image().src = p.full;
  }

  function show(i) {
    at = (i + photos.length) % photos.length;
    var p = photos[at];
    var ticket = ++asked;
    fetched[p.full] = true;
    image.classList.add('is-loading');
    image.src = p.full;
    image.alt = 'Photo ' + p.n + ' of ' + photos.length + ' from the walk, ' + p.km + ' km in';
    caption.textContent = 'Photo ' + p.n + ' of ' + photos.length + ' · ' + p.km + ' km into the walk';
    var whole = image.decode ? image.decode() : window.Promise.resolve();
    whole.catch(function () {}).then(function () {
      if (ticket === asked) image.classList.remove('is-loading');
    });
    fetchAhead(at - 1);
    fetchAhead(at + 1);
  }

  function open(i) {
    show(i);
    box.showModal();
    if (window.umami) window.umami.track('story-photo-open', { photo: photos[at].n });
  }

  /* The photo under a tap that is showing, if any: the topmost photo there
     may be a later scene's, not yet reached. */
  function photoAt(x, y) {
    var under = document.elementsFromPoint(x, y);
    for (var i = 0; i < under.length; i++) {
      var el = under[i];
      var target = el.closest ? el.closest('.ws-photo, .ws-relic') : null;
      if (!target || shown(el) < 0.35) continue;
      var thumb = target.classList.contains('ws-relic') ? target.getAttribute('src')
        : (target.querySelector('image') || el).getAttribute('href');
      var k = photoFor(thumb);
      if (k !== -1) return k;
    }
    return -1;
  }

  root.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('.ws-photo, .ws-relic')) return;
    var k = photoAt(e.clientX, e.clientY);
    if (k !== -1) open(k);
  });

  // A photo not yet reached shows no pointer.
  root.addEventListener('pointerover', function (e) {
    var target = e.target.closest ? e.target.closest('.ws-photo, .ws-relic') : null;
    if (target) target.classList.toggle('is-openable', shown(e.target) >= 0.35);
  });

  // Scene 07's button: the way in that a keyboard and a screen reader have.
  var opener = root.querySelector('.ws-photos-open');
  if (opener) opener.addEventListener('click', function () { open(0); });

  box.querySelector('.ws-lightbox-close').addEventListener('click', function () { box.close(); });
  box.querySelector('.ws-lightbox-prev').addEventListener('click', function () { show(at - 1); });
  box.querySelector('.ws-lightbox-next').addEventListener('click', function () { show(at + 1); });
  box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
  box.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); show(at + 1); }
  });
})();
