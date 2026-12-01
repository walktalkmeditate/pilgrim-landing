/* Twelve Walkers, the contents page. Marks this month and shows seals for the
 * chapters read in this browser (localStorage, never sent). The core is DOM-free so
 * js/walkers-index.test.js can run it under node.
 */
(function (root) {
  'use strict';
  var KEY = 'pilgrim.walkers.read';

  function readSet(storage) {
    try { var v = JSON.parse(storage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  }

  function currentRowState(rows, now) {
    var month = now.getMonth() + 1;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].month !== month) continue;
      var p = rows[i].walkDate.split('-');
      return { slug: rows[i].slug, today: month === Number(p[1]) && now.getDate() === Number(p[2]) };
    }
    return null;
  }

  /* A phone has no hover, so the route never redraws there. On a touch screen
   * each plate draws its route once, as it scrolls into view. */
  function drawsOnView(env) {
    return !!(env.hoverNone && env.hasObserver && !env.reducedMotion);
  }

  var api = { readSet: readSet, currentRowState: currentRowState, drawsOnView: drawsOnView };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.WalkersIndex = api;

  function storage() { try { return root.localStorage; } catch (e) { return null; } }

  document.addEventListener('DOMContentLoaded', function () {
    var plates = [].slice.call(document.querySelectorAll('.plate'));
    var rows = plates.map(function (el) {
      return { slug: el.dataset.slug, month: Number(el.dataset.month), walkDate: el.dataset.walkDate };
    });

    var state = currentRowState(rows, new Date());
    if (state) {
      var current = plates.filter(function (el) { return el.dataset.slug === state.slug; })[0];
      current.classList.add('now');
      var label = current.querySelector('.pm');
      if (label) {
        var note = document.createElement('em');
        note.textContent = state.today ? 'today' : 'this month';
        label.appendChild(document.createTextNode(' · '));
        label.appendChild(note);
      }
    }

    var mq = function (q) { return !!(root.matchMedia && root.matchMedia(q).matches); };
    if (drawsOnView({ hoverNone: mq('(hover: none)'), hasObserver: 'IntersectionObserver' in root, reducedMotion: mq('(prefers-reduced-motion: reduce)') })) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          e.target.classList.add('is-drawing');
          io.unobserve(e.target);
        });
      }, { threshold: 0.5 });
      plates.forEach(function (el) { io.observe(el); });
    }

    var st = storage();
    var read = st ? readSet(st) : [];
    plates.forEach(function (el) {
      if (read.indexOf(el.dataset.slug) === -1) return;
      el.classList.add('read');
      var seal = el.querySelector('.seal');
      if (seal) seal.hidden = false;
    });
  });
})(this);
