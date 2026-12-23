/* One walk, told by scroll — the lift. In the moon's scene the whole
 * walked line leaves the ground and becomes the crest of the painted
 * ridge, and the ring it closed at home becomes the moon.
 *
 * js/walk-story.js calls measure() when the stage changes and draw(hold)
 * when this scene's hold does; a draw reads no box.
 */
(function (root) {
  'use strict';

  var CREST = [962,961,959,957,954,953,951,950,951,950,949,945,940,939,938,934,935,936,936,933,931,929,928,929,929,930,930,935,936,937,935,937,938,938,934,933,932,930,928,926,919,912,913,910,907,902,896,892,892,889,885,879,873,869,869,863,857,853,851,846,841,834,826,820,816,809,806,794,784,785,777,774,772,775,766,760,757,755,750,745,736,725,712,707,698,695,687,674,659,646,632,612,604,595,593,592,584,587,586,571,550,537,532,531,529,523,515,513,516,526,541,562,568,560,550,549,539,536,543,551,555,555,548,534,531,529,523,520,519,521,516,538,548,556,557,561,575,593,612,630,643,661,681,696,705,714,730,737,742,748,753,754,764,778,791,796,804,812,819,826,827,827,830,834,842,850,855,858,865,868,871,876,878,877,882,888,897,904,909,912,914,915,917,920,921,922,922,924,924,928,932,933,935,936,938,940,943,944,946,947,947];
  var SHEET = 1000;
  var MOON = { x: 270, y: 300, r: 100 };
  // How far along the crest each scene's stretch of line lands: the climb
  // of scene 04 is the mountain's near side, the way back its far one.
  var REACH = [0, 0.09, 0.28, 0.33, 0.6, 0.77, 0.9, 1];
  var STEPS = 36;
  var RISE = [0.03, 0.4];
  var STAGGER = 0.45;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function span(h, a, b) { return smooth(clamp((h - a) / (b - a))); }

  function crestAt(u) {
    var i = clamp(u) * (CREST.length - 1), a = Math.floor(i), b = Math.min(CREST.length - 1, a + 1);
    return CREST[a] + (CREST[b] - CREST[a]) * (i - a);
  }

  function setAll(els, attrs) {
    for (var i = 0; i < els.length; i++) {
      for (var name in attrs) els[i].setAttribute(name, attrs[name].toFixed(1));
    }
  }

  var live = null;

  function measure(portrait) {
    var kind = '.walk-story-line--' + (portrait ? 'portrait' : 'landscape');
    var scene = document.querySelector('.walk-story-scene[data-scene="moon"]');
    var svg = scene && scene.querySelector(kind);
    var sheet = scene && scene.querySelector('.ws-painting');
    live = null;
    if (!svg || !sheet) return;
    var toStage = svg.getScreenCTM();
    if (!toStage) return;
    toStage = toStage.inverse();
    var box = sheet.getBoundingClientRect();
    var k = box.width / SHEET;
    var place = function (x, y) {
      return new DOMPoint(box.left + x * k, box.top + y * k).matrixTransform(toStage);
    };
    var from = [], to = [];
    var walked = document.querySelectorAll('.walk-story-scene');
    for (var s = 0; s < REACH.length - 1; s++) {
      var path = walked[s].querySelector(kind + ' .ws-line');
      var m = toStage.multiply(path.getScreenCTM());
      var length = path.getTotalLength();
      // Home's line ends by closing the ring, which rises on its own.
      if (s === REACH.length - 2) length -= 2 * Math.PI * (portrait ? 20 : 45);
      for (var i = s ? 1 : 0; i <= STEPS; i++) {
        var u = REACH[s] + (REACH[s + 1] - REACH[s]) * i / STEPS;
        from.push(path.getPointAtLength(length * i / STEPS).matrixTransform(m));
        to.push({ u: u, p: place(u * SHEET, crestAt(u)) });
      }
    }
    // Light ink off the paper, dark ink on it: the dark copy is clipped to it.
    var a0 = place(0, 0), a1 = place(SHEET, SHEET * 1.5);
    setAll([svg.querySelector('clipPath rect')], { x: a0.x, y: a0.y, width: a1.x - a0.x, height: a1.y - a0.y });
    var moon = place(MOON.x, MOON.y);
    live = {
      from: from,
      to: to,
      lines: svg.querySelectorAll('.ws-lift path'),
      rings: svg.querySelectorAll('.ws-lift circle'),
      home: portrait ? { x: 160, y: 810, r: 20 } : { x: 515, y: 770, r: 45 },
      moon: { x: moon.x, y: moon.y, r: MOON.r * k * toStage.a }
    };
  }

  function draw(hold) {
    if (!live) return;
    var t = clamp((hold - RISE[0]) / (RISE[1] - RISE[0])) * (1 + STAGGER);
    var d = '';
    for (var i = 0; i < live.from.length; i++) {
      var a = live.from[i], b = live.to[i];
      var e = smooth(clamp(t - b.u * STAGGER));
      d += (i ? 'L' : 'M') + (a.x + (b.p.x - a.x) * e).toFixed(1) + ' ' + (a.y + (b.p.y - a.y) * e).toFixed(1);
    }
    var r = span(hold, 0.12, 0.46), h = live.home, m = live.moon;
    for (var l = 0; l < live.lines.length; l++) live.lines[l].setAttribute('d', d);
    setAll(live.rings, { cx: h.x + (m.x - h.x) * r, cy: h.y + (m.y - h.y) * r, r: h.r + (m.r - h.r) * r });
  }

  root.WalkStoryLift = { measure: measure, draw: draw, CREST: CREST, REACH: REACH };
})(window);
