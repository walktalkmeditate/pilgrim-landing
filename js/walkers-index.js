/* Twelve Walkers, the contents page. Marks this month, shows seals for the
 * chapters read in this browser (localStorage, never sent), and draws a thread
 * between two walkers whose chapters are both read. The core is DOM-free so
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

  function threadsToShow(threads, readList) {
    return threads
      .filter(function (t) { return readList.indexOf(t.a) !== -1 && readList.indexOf(t.b) !== -1; })
      .map(function (t) { return t.a + '-' + t.b; });
  }

  var SPINE_X = 4;

  function round(n) { return Math.round(n * 10) / 10; }

  function threadPath(from, to) {
    var x = SPINE_X - Math.max(28, Math.abs(to.y - from.y) * 0.25);
    var third = (to.y - from.y) / 3;
    return 'M ' + round(from.x) + ',' + round(from.y)
      + ' C ' + round(x) + ',' + round(from.y + third)
      + ' ' + round(x) + ',' + round(from.y + 2 * third)
      + ' ' + round(to.x) + ',' + round(to.y);
  }

  var api = { readSet: readSet, currentRowState: currentRowState, threadsToShow: threadsToShow, threadPath: threadPath, SPINE_X: SPINE_X };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.WalkersIndex = api;

  function storage() { try { return root.localStorage; } catch (e) { return null; } }

  document.addEventListener('DOMContentLoaded', function () {
    var rowEls = [].slice.call(document.querySelectorAll('.wi-row'));
    var rows = rowEls.map(function (el) {
      return { slug: el.dataset.slug, month: Number(el.dataset.month), walkDate: el.dataset.walkDate };
    });

    var state = currentRowState(rows, new Date());
    if (state) {
      var current = rowEls.filter(function (el) { return el.dataset.slug === state.slug; })[0];
      current.classList.add('wi-row--now');
      var note = document.createElement('span');
      note.className = 'wi-now';
      var name = state.slug.charAt(0).toUpperCase() + state.slug.slice(1);
      note.textContent = state.today ? 'Today, ' + name + ' walks.' : 'this month';
      var month = current.querySelector('.wi-month');
      (month || current).insertAdjacentElement(month ? 'afterend' : 'afterbegin', note);
    }

    var st = storage();
    var read = st ? readSet(st) : [];
    rowEls.forEach(function (el) {
      var seal = el.querySelector('.wi-seal');
      if (seal && read.indexOf(el.dataset.slug) !== -1) seal.hidden = false;
    });

    var svg = document.querySelector('.wi-threads');
    if (!svg) return;
    var paths = [].slice.call(svg.querySelectorAll('.wi-thread'));
    var reduced = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var drawn = {};
    var rem = parseFloat(root.getComputedStyle(document.documentElement).fontSize) || 16;

    function branchEnd(slug, origin) {
      var row = document.querySelector('.wi-row[data-slug="' + slug + '"]');
      if (!row) return null;
      var r = row.getBoundingClientRect();
      return { x: SPINE_X, y: r.top - origin.top + 0.7 * rem };
    }

    function draw() {
      var origin = svg.getBoundingClientRect();
      var show = threadsToShow(paths.map(function (p) { return { a: p.dataset.a, b: p.dataset.b }; }), read);
      paths.forEach(function (p) {
        var key = p.dataset.a + '-' + p.dataset.b;
        if (show.indexOf(key) === -1) return;
        var a = branchEnd(p.dataset.a, origin), b = branchEnd(p.dataset.b, origin);
        if (!a || !b) return;
        p.setAttribute('d', threadPath(a, b));
        p.removeAttribute('hidden');
        if (reduced || drawn[key]) return;
        drawn[key] = true;
        var len = p.getTotalLength();
        p.style.strokeDasharray = len;
        p.style.strokeDashoffset = len;
        p.getBoundingClientRect();
        p.style.transition = 'stroke-dashoffset 1.6s ease';
        p.style.strokeDashoffset = 0;
        setTimeout(function () { p.style.strokeDasharray = ''; p.style.strokeDashoffset = ''; p.style.transition = ''; }, 1700);
      });
    }

    draw();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
    var timer;
    root.addEventListener('resize', function () { clearTimeout(timer); timer = setTimeout(draw, 150); });
  });
})(this);
