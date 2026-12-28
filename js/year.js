/* A year on one scroll. The scroll slides by itself with a finger, a trackpad or the
 * arrow keys; this gives a mouse the same, and marks the month in front. Without it
 * the page still works. It also opens the fall through the year (js/year-fall.js), and
 * brings you back to the month you came out at. The core is DOM-free so js/year.test.js
 * can run it under node.
 */
(function (root) {
  'use strict';
  var LINE = 16;

  // How far a wheel should turn the scroll. 0 leaves the event to the page.
  function wheelStep(e, at) {
    if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return 0;
    if (e.deltaY > 0 ? at.left >= at.max - 1 : at.left <= 0 || at.pageY > 0) return 0;
    return e.deltaY * (e.deltaMode === 1 ? LINE : e.deltaMode === 2 ? at.view : 1);
  }

  // boxes: [left, width] of each month along the scroll.
  function monthAt(boxes, left, view) {
    var middle = left + view / 2, best = 0;
    boxes.forEach(function (b, i) {
      if (Math.abs(b[0] + b[1] / 2 - middle) < Math.abs(boxes[best][0] + boxes[best][1] / 2 - middle)) best = i;
    });
    return best;
  }

  function isDrag(dx) { return Math.abs(dx) > 5; }

  var api = { wheelStep: wheelStep, monthAt: monthAt, isDrag: isDrag };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  document.addEventListener('DOMContentLoaded', function () {
    var scroll = document.querySelector('.scroll');
    var months = [].slice.call(document.querySelectorAll('.month'));
    var links = [].slice.call(document.querySelectorAll('.year-months a'));
    var front = -1, waiting = false, settled = 0, aim = months.findIndex(function (el) { return '#' + el.id === root.location.hash; });

    // Asked for each time, because the sheets change size with the window.
    function boxes() {
      return months.map(function (el) { return [el.offsetLeft - scroll.offsetLeft, el.offsetWidth]; });
    }
    function mark() {
      waiting = false;
      var i = monthAt(boxes(), scroll.scrollLeft, scroll.clientWidth);
      if (i === front) return;
      front = i;
      links.forEach(function (a, j) { if (j === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    }
    // And once more at rest, because Safari's last step can come after the frame that was to show it.
    function soon() {
      clearTimeout(settled); settled = setTimeout(mark, 200);
      if (!waiting) { waiting = true; root.requestAnimationFrame(mark); }
    }

    mark();
    scroll.addEventListener('scroll', soon, { passive: true });
    function goTo(i, how) {
      var b = boxes()[i];
      scroll.scrollTo({ left: b[0] + b[1] / 2 - scroll.clientWidth / 2, behavior: how });
    }
    // The sheets are as wide as the window is tall. When that changes (a phone turned, or Safari settling
    // while it opens a link to one month) the same month stays in the middle.
    ['pointerdown', 'wheel', 'keydown'].forEach(function (moved) { scroll.addEventListener(moved, function () { aim = -1; }, { passive: true }); });
    if ('ResizeObserver' in root) new ResizeObserver(function () {
      if (aim >= 0 || (front >= 0 && scroll.scrollLeft > 0)) goTo(aim >= 0 ? aim : front, 'instant');
      soon();
    }).observe(months[0]);

    var now = links[new Date().getMonth()];
    now.classList.add('is-now');
    now.setAttribute('aria-label', now.getAttribute('aria-label') + ', this month');

    // A plain jump would also pull the page up to the scroll's top edge.
    links.forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        aim = i; goTo(i, 'auto');
        root.history.replaceState(null, '', a.getAttribute('href'));
      });
    });

    scroll.addEventListener('wheel', function (e) {
      var step = wheelStep(e, { left: scroll.scrollLeft, max: scroll.scrollWidth - scroll.clientWidth, pageY: root.scrollY, view: scroll.clientWidth });
      if (!step) return;
      e.preventDefault();
      scroll.scrollBy({ left: step, behavior: 'instant' });
    }, { passive: false });

    // ---- falling through it: #fall, so that it can be sent to someone and the back button leaves it ----
    var ways = [].slice.call(document.querySelectorAll('.fall-in')), fall = null, opening = false, pushed = false, leaving = false, loaded = null;
    var able = 'WebGL2RenderingContext' in root && 'HTMLDialogElement' in root && 'createImageBitmap' in root;
    function load() {
      loaded = loaded || Promise.all(scroll.dataset.lazyScripts.split(' ').map(function (src) {
        return new Promise(function (yes, no) {
          var s = document.createElement('script');
          s.src = src; s.async = false; s.onload = yes; s.onerror = no;
          document.head.append(s);
        });
      }));
      return loaded;
    }
    function names() {
      return months.map(function (el) { return { when: el.querySelector('.when').textContent, who: el.querySelector('.who').textContent, href: el.querySelector('a').getAttribute('href') }; });
    }
    function falling() { return root.location.hash === '#fall'; }
    function fallIn(at) {
      if (fall || opening) return;
      opening = true;
      load().then(function () { return root.YearFall.open({ names: names(), at: at, leave: leave }); }).then(function (f) {
        opening = false; fall = f;
        if (!falling()) comeOut();
      }).catch(function () {
        opening = pushed = able = false; loaded = null;
        ways.forEach(function (b) { b.hidden = true; });
        if (falling()) root.history.replaceState(null, '', root.location.pathname);
      });
    }
    // Going back takes a moment, and a second press would go back once more, off the page.
    function leave() {
      if (leaving) return;
      leaving = true;
      if (pushed) { root.history.back(); return; }
      root.history.replaceState(null, '', root.location.pathname);
      comeOut();
    }
    function comeOut() {
      var i = fall.month();
      fall.close(); fall = null; pushed = leaving = false;
      aim = i; goTo(i, 'instant');
    }
    if (able) {
      ways.forEach(function (b) {
        b.hidden = false;
        b.addEventListener('click', function () {
          if (fall || opening) return;
          pushed = true; root.history.pushState(null, '', '#fall');
          fallIn(b.closest('.scroll') ? 0 : Math.max(0, front));
        });
      });
      root.addEventListener('popstate', function () { if (fall && !falling()) comeOut(); else if (!fall && falling()) fallIn(Math.max(0, front)); });
      if (falling()) fallIn(new Date().getMonth());
    }

    var hand = null, dragged = false;
    root.addEventListener('pointerdown', function () { dragged = false; }, true);
    scroll.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button === 0) hand = { x: e.clientX, left: scroll.scrollLeft };
    });
    root.addEventListener('pointermove', function (e) {
      if (!hand) return;
      if (!dragged && !isDrag(e.clientX - hand.x)) return;
      dragged = true;
      scroll.classList.add('is-held');
      scroll.scrollTo({ left: hand.left + hand.x - e.clientX, behavior: 'instant' });
    });
    function letGo() { hand = null; scroll.classList.remove('is-held'); }
    root.addEventListener('pointerup', letGo);
    root.addEventListener('pointercancel', letGo);
    scroll.addEventListener('dragstart', function (e) { e.preventDefault(); });
    // On the window, because the analytics script listens on the document, and opens a link it has counted
    // itself whatever anyone has prevented.
    root.addEventListener('click', function (e) {
      if (!dragged) return;
      dragged = false;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);
  });
})(this);
