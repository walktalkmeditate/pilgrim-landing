(function () {
  'use strict';

  /* The 404's bowl (js/kintsugi.js), broken by this address and drawn into
     #mend; css/404.css mends it: the pieces draw together, red lacquer
     seeps down the cracks, gold dust settles and the seams turn gold, and
     now and then light runs along them. With less motion asked for, it is
     simply mended. */

  var box = document.getElementById('mend');
  var K = window.Kintsugi;
  if (!box || !K) return;

  var NS = 'http://www.w3.org/2000/svg';
  var bowl = K.bowl(), m = K.mend(location.pathname);

  function make(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }
  function line(pts) { return 'M' + pts.map(function (p) { return p[0] + ' ' + p[1]; }).join('L'); }
  function stops(grad, list) {
    list.forEach(function (s) { make('stop', { offset: s[0], style: 'stop-color: var(' + s[1] + ')' }, grad); });
  }

  var svg = make('svg', { class: 'kin', viewBox: '0 0 ' + K.BOX.w + ' ' + K.BOX.h, role: 'img', 'aria-label': 'A tea bowl, broken and mended with gold.' });
  var defs = make('defs', {}, svg);
  stops(make('radialGradient', { id: 'kin-glaze', cx: '0.7', cy: '0.25', r: '0.95' }, defs),
    [['0', '--glaze-light'], ['0.55', '--glaze'], ['1', '--glaze-deep']]);
  stops(make('radialGradient', { id: 'kin-mouth', cx: '0.5', cy: '0.1', r: '0.9' }, defs),
    [['0', '--glaze-mouth'], ['1', '--glaze-deep']]);
  var gloss = make('radialGradient', { id: 'kin-gloss' }, defs);
  make('stop', { offset: '0', style: 'stop-color: var(--glaze-gloss); stop-opacity: 0.55' }, gloss);
  make('stop', { offset: '1', style: 'stop-color: var(--glaze-gloss); stop-opacity: 0' }, gloss);
  make('path', { d: bowl.d }, make('clipPath', { id: 'kin-outline' }, defs));
  m.shards.forEach(function (s, i) { make('path', { d: line(s.poly) + 'Z' }, make('clipPath', { id: 'kin-shard-' + i }, defs)); });
  var chipped = make('mask', { id: 'kin-chipped', maskUnits: 'userSpaceOnUse', x: -40, y: -40, width: K.BOX.w + 80, height: K.BOX.h + 80 }, defs);
  make('rect', { x: -40, y: -40, width: K.BOX.w + 80, height: K.BOX.h + 80, fill: '#fff' }, chipped);
  make('path', { d: line(m.chip) + 'Z', fill: '#000' }, chipped);

  var mouth = bowl.mouth, whole = make('g', { id: 'kin-bowl' }, defs);
  make('path', { d: bowl.d, fill: 'url(#kin-glaze)' }, whole);
  make('path', { class: 'kin-foot', d: bowl.foot }, whole);
  var specks = make('g', { class: 'kin-specks' }, whole);
  bowl.specks.forEach(function (p) { make('circle', { cx: p[0], cy: p[1], r: p[2] }, specks); });
  make('ellipse', { cx: 184, cy: 84, rx: 7, ry: 26, fill: 'url(#kin-gloss)', transform: 'rotate(-14 184 84)' }, whole);
  make('ellipse', { cx: mouth.cx, cy: mouth.cy, rx: mouth.rx - 2, ry: mouth.ry - 1.6, fill: 'url(#kin-mouth)' }, whole);
  make('path', { class: 'kin-rim', d: 'M' + (mouth.cx - mouth.rx) + ' ' + mouth.cy + 'A' + mouth.rx + ' ' + mouth.ry + ' 0 0 0 ' + (mouth.cx + mouth.rx) + ' ' + mouth.cy }, whole);

  var pieces = make('g', { class: 'kin-pieces' }, svg);
  m.shards.forEach(function (s, i) {
    var piece = make('g', { class: 'kin-piece', style: '--dx:' + s.dx + 'px;--dy:' + s.dy + 'px;--rot:' + s.rot + 'deg;transform-origin:' + s.center[0] + 'px ' + s.center[1] + 'px' }, pieces);
    make('use', { href: '#kin-bowl', mask: 'url(#kin-chipped)' }, make('g', { 'clip-path': 'url(#kin-shard-' + i + ')' }, piece));
  });

  var seams = make('g', { class: 'kin-seams', 'clip-path': 'url(#kin-outline)' }, svg);
  m.cracks.concat(m.hairline ? [m.hairline] : []).forEach(function (pts, i) {
    var g = make('g', { class: 'kin-seam' + (i === m.cracks.length ? ' kin-seam--hair' : ''), style: '--s:' + i }, seams);
    var d = line(pts);
    make('path', { class: 'kin-crack', d: d }, g);
    make('path', { class: 'kin-lacquer', d: d, pathLength: 1 }, g);
    make('path', { class: 'kin-gold', d: d }, g);
    make('path', { class: 'kin-shine', d: d }, g);
    make('path', { class: 'kin-sheen', d: d, pathLength: 1 }, g);
  });

  var chip = make('g', { class: 'kin-chip' }, svg);
  make('path', { class: 'kin-chip-lacquer', d: line(m.chip) + 'Z' }, chip);
  make('path', { class: 'kin-chip-gold', d: line(m.chip) + 'Z' }, chip);

  var dust = make('g', { class: 'kin-dust' }, svg);
  m.dust.forEach(function (p, i) { make('circle', { cx: p[0], cy: p[1], r: 0.8 + (i % 3) * 0.25, style: '--i:' + i }, dust); });

  box.appendChild(svg);
})();
