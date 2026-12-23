/* The moon we all walked, small, under the collective trail. Until its painting has a few hills,
 * the plain link to /moon stands there alone. The brush is loaded only once there is something
 * to paint and someone is near enough to see it.
 */
(function () {
  'use strict';
  var NOTES = 'https://walk.pilgrimapp.org/api/moon', FEW = 3, FADE = 2600;
  var link = document.querySelector('.trail-moon a');
  if (!link || !('IntersectionObserver' in window)) return;

  function load(src) {
    return new Promise(function (done, fail) {
      var s = document.createElement('script'); s.src = src; s.onload = done; s.onerror = fail; document.head.appendChild(s);
    });
  }
  // Tonight's moon, or while that is still bare paper the last one that was not.
  function worthSeeing(moons) { return moons.filter(function (it) { return it.notes.length >= FEW; })[0]; }

  function words(C, it, now) {
    function make(tag, name, text) { var e = document.createElement(tag); e.className = 'trail-moon-' + name; e.textContent = text; return e; }
    var sum = C.totals(it.notes), n = C.nightOf(it.moon, now), over = now >= it.moon.end;
    function walked() { return sum.walks.toLocaleString('en-US') + ' walks and ' + window.Units.text(sum.km) + (over ? ' painted it.' : ' so far.'); }
    var far = make('button', 'sum', walked());
    far.type = 'button';
    far.addEventListener('click', window.Units.toggle);
    window.addEventListener('pilgrim:units', function () { far.textContent = walked(); });
    link.textContent = 'The moon we all walked';
    link.className = 'trail-moon-title';
    return [
      link,
      make('span', 'when', it.moon.name + (over ? ' ' + it.moon.year : ', night ' + n.night + ' of ' + n.of)),
      far,
      make('span', 'next', over ? 'The next has just begun.' : 'It grows overnight.'),
    ];
  }

  // It hangs as it was before the last walks came in, and what they added comes up through the paper.
  function hang(C, it, now) {
    var brush = window.Sheet.brush('/js/moon-worker.js', '/js/moon-paint.js', function (job) { return window.moonPaint(job.moon, job.notes, job.now); });
    var before = it.notes.slice(0, -1), end = Math.min(now, it.moon.end), still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = 480; c.height = 720; c.setAttribute('aria-hidden', 'true'); g.imageSmoothingQuality = 'high';
    function put(image, much) { g.globalAlpha = much; g.drawImage(image, 0, 0, c.width, c.height); }
    return Promise.all([
      brush({ id: 1, moon: it.moon, notes: before, now: C.timeOf(before[before.length - 1]) }),
      brush({ id: 2, moon: it.moon, notes: it.notes, now: end }),
    ]).then(function (was) {
      put(was[still ? 1 : 0], 1);
      var box = link.parentNode;
      box.replaceChildren.apply(box, [c].concat(words(C, it, now)));
      box.classList.add('is-painted');
      if (still) return;
      new IntersectionObserver(function (seen, eye) {
        if (!seen[seen.length - 1].isIntersecting) return;
        eye.disconnect();
        var start = 0;
        requestAnimationFrame(function step(at) {
          start = start || at;
          var t = Math.min(1, (at - start) / FADE);
          put(was[0], 1); put(was[1], t * t * (3 - 2 * t));
          if (t < 1) requestAnimationFrame(step);
        });
      }, { threshold: 0.6 }).observe(c);
    });
  }

  new IntersectionObserver(function (seen, eye) {
    if (!seen[seen.length - 1].isIntersecting) return;
    eye.disconnect();
    var now = Date.now();
    fetch(NOTES).then(function (r) { if (!r.ok) throw new Error('the counter answered ' + r.status); return r.json(); }).then(function (d) {
      if (d.notes.length < FEW) return null;
      return load('/js/moon-core.js').then(function () {
        var it = worthSeeing(window.MoonCore.moonsOf(d.notes, now));
        return it && load('/js/sheet.js').then(function () { return hang(window.MoonCore, it, now); });
      });
    }).catch(function (e) { console.warn('The moon could not be painted here; the link still leads to it.', e); });
  }, { rootMargin: '900px' }).observe(link);
})();
