/* What a painted page needs: the brush, run beside the page where the browser can and on it
 * where it cannot, and a way to keep the picture. Used by /draw, /letter and /moon.
 */
(function () {
  'use strict';
  function onPage(files, paint) {
    var ready = files.reduce(function (before, src) {
      return before.then(function () {
        return new Promise(function (done, fail) {
          var s = document.createElement('script'); s.src = src; s.onload = done; s.onerror = fail; document.head.appendChild(s);
        });
      });
    }, Promise.resolve());
    return function (job) { return ready.then(function () {
      // A breath first, so what is on the screen is drawn before the page stops to paint.
      return new Promise(function (go) { setTimeout(go, 40); });
    }).then(function () { return paint(job); }); };
  }
  function inWorker(src) {
    var w = new Worker(src), waiting = {};
    w.onmessage = function (e) {
      var d = e.data, f = waiting[d.id];
      if (!f) return;
      if (!d.last) { f.part(d.image, d.of); return; }
      delete waiting[d.id]; f.done(d.image);
    };
    w.onerror = function (e) { e.preventDefault(); var all = waiting; waiting = {}; Object.keys(all).forEach(function (k) { all[k].fail(e); }); };
    return function (job, part) { return new Promise(function (done, fail) { waiting[job.id] = { done: done, fail: fail, part: part }; w.postMessage(job); }); };
  }
  // A brush takes a job with an id and promises its picture; part() is given what is done before the end.
  function brush(worker, script, paint) {
    var files = ['engine', 'compose', 'scenes', 'marks'].map(function (f) { return '/js/brush/' + f + '.js'; }).concat(script), here = null;
    var able = typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && !!new OffscreenCanvas(1, 1).getContext('2d');
    if (!able) return onPage(files, paint);
    var beside = inWorker(worker);
    return function (job, part) { return here ? here(job) : beside(job, part).catch(function () { here = here || onPage(files, paint); return here(job); }); };
  }

  // A mounted print: the painting on paper, with a few words small underneath.
  function print(image, words) {
    var c = document.createElement('canvas'), M = 60, W = image.width, H = image.height, g = c.getContext('2d');
    c.width = W + M * 2; c.height = H + M * 2 + 44;
    g.fillStyle = '#EDEBE4'; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(image, M, M);
    g.fillStyle = '#6B6158'; g.font = '26px Lato, sans-serif'; g.textAlign = 'center'; g.fillText(words, c.width / 2, H + M + 66);
    return new Promise(function (done, fail) { c.toBlob(function (b) { if (b) done(b); else fail(new Error('no picture')); }, 'image/jpeg', 0.92); });
  }
  function keep(image, words, name) {
    return print(image, words).then(function (blob) {
      var file = new File([blob], name, { type: 'image/jpeg' });
      if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] }))
        return navigator.share({ files: [file] }).catch(function (e) { if (e.name !== 'AbortError') throw e; });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
    });
  }

  window.Sheet = { brush: brush, keep: keep };
})();
