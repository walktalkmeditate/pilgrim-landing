/* /walk — the duck, drawn: a layered SVG traced from
   assets/duck/duck-still.png (its 594-unit grid is three times the 198 px
   PNG), with parts that move: breath, a glance, a bow, a waddle; a henro's
   hat and staff, a lantern for the dark, a cap of snow.
   window.WalkDuck.create(opts) → { el, pose, set, peek, bow, step, still, wind } */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var INK = '#2b1a0e';
  var uid = 0;

  function s(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(e);
    return e;
  }
  function grad(defs, id, type, stops, attrs) {
    var g = s(type, Object.assign({ id: id }, attrs || {}), defs);
    stops.forEach(function (st) { s('stop', { offset: st[0], 'stop-color': st[1], 'stop-opacity': st[2] === undefined ? 1 : st[2] }, g); });
    return g;
  }

  var BOW = { duration: 1600, easing: 'cubic-bezier(0.45, 0.05, 0.3, 1)' };
  var BOW_HEAD = [{ transform: 'none' }, { transform: 'translateY(34px) scale(0.96)', offset: 0.35 }, { transform: 'translateY(34px) scale(0.96)', offset: 0.6 }, { transform: 'none' }];
  var BOW_BODY = [{ transform: 'none' }, { transform: 'scale(1.02, 0.95)', offset: 0.35 }, { transform: 'scale(1.02, 0.95)', offset: 0.6 }, { transform: 'none' }];

  function reduced() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  function create(opts) {
    var o = opts || {};
    var id = 'wd' + (++uid);
    var svg = s('svg', { viewBox: '0 0 594 594', class: 'walk-duck', 'aria-hidden': 'true' });
    var defs = s('defs', {}, svg);
    grad(defs, id + '-body', 'radialGradient', [[0, '#fff3a0'], [0.35, '#ffd51f'], [0.78, '#f7b400'], [1, '#e08d00']], { cx: '0.34', cy: '0.3', r: '0.85' });
    grad(defs, id + '-head', 'radialGradient', [[0, '#fff7b8'], [0.32, '#ffdc2e'], [0.8, '#f9bd00'], [1, '#e79a00']], { cx: '0.33', cy: '0.26', r: '0.82' });
    grad(defs, id + '-wing', 'radialGradient', [[0, '#ffef7a'], [0.6, '#ffd21a'], [1, '#f2ab00']], { cx: '0.4', cy: '0.25', r: '0.9' });
    grad(defs, id + '-bill', 'linearGradient', [[0, '#ff9a3c'], [0.55, '#f2661c'], [1, '#d8481c']], { x1: 0, y1: 0, x2: 0, y2: 1 });
    grad(defs, id + '-hat', 'linearGradient', [[0, '#e9d6a6'], [1, '#bf9f62']], { x1: 0, y1: 0, x2: 0, y2: 1 });
    grad(defs, id + '-glow', 'radialGradient', [[0, '#ffd98a', 0.95], [0.4, '#ffb85a', 0.35], [1, '#ffb85a', 0]]);

    var root = s('g', { class: 'walk-duck-root' }, svg);
    var water = s('g', { class: 'walk-duck-water' }, root);
    s('path', { d: 'M110 462 C130 455 150 470 175 462 S210 465 222 470 M118 486 C140 480 165 494 200 486', class: 'walk-duck-ripple' }, water);
    s('path', { d: 'M488 462 C468 455 448 470 423 462 S388 465 376 470 M480 486 C458 480 433 494 398 486', class: 'walk-duck-ripple' }, water);
    s('ellipse', { cx: 299, cy: 500, rx: 140, ry: 12, class: 'walk-duck-shadow' }, root);

    var feet = s('g', { class: 'walk-duck-feet' }, root);
    var footL = s('path', { d: 'M245 482 C235 500 232 512 250 514 C262 515 276 512 282 500 L276 482 Z', class: 'walk-duck-foot' }, feet);
    var footR = s('path', { d: 'M353 482 C363 500 366 512 348 514 C336 515 322 512 316 500 L322 482 Z', class: 'walk-duck-foot' }, feet);

    var staff = s('g', { class: 'walk-duck-staff' }, root);
    s('path', { d: 'M440 236 L452 540', class: 'walk-duck-staff-pole' }, staff);
    s('path', { d: 'M436 226 l8 -14 l8 14 l-8 10 Z', class: 'walk-duck-staff-top' }, staff);
    s('circle', { cx: 448, cy: 262, r: 7, class: 'walk-duck-bell' }, staff);

    var body = s('g', { class: 'walk-duck-body' }, root);
    s('path', { d: 'M205 318 C160 335 138 380 145 420 C152 470 215 497 299 497 C383 497 446 470 453 420 C460 380 438 335 393 318 Z', fill: 'url(#' + id + '-body)', class: 'walk-duck-line' }, body);
    s('ellipse', { cx: 188, cy: 405, rx: 15, ry: 32, class: 'walk-duck-gloss', transform: 'rotate(14 188 405)' }, body);
    var wings = s('g', { class: 'walk-duck-wings' }, body);
    var gassho = s('g', { class: 'walk-duck-gassho' }, wings);
    s('path', { d: 'M184 342 C194 372 214 398 248 414', class: 'walk-duck-stroke' }, gassho);
    s('path', { d: 'M414 342 C404 372 384 398 350 414', class: 'walk-duck-stroke' }, gassho);
    s('path', { d: 'M299 334 C288 344 256 366 248 396 C240 428 268 450 299 454 C330 450 358 428 350 396 C342 366 310 344 299 334 Z', fill: 'url(#' + id + '-wing)', class: 'walk-duck-line' }, gassho);
    s('path', { d: 'M299 342 L299 450', class: 'walk-duck-stroke walk-duck-thin' }, gassho);
    var side = s('g', { class: 'walk-duck-sidewings' }, wings);
    s('path', { d: 'M168 352 C150 380 152 420 178 440 C200 452 222 440 226 418 C230 392 205 362 168 352 Z', fill: 'url(#' + id + '-wing)', class: 'walk-duck-line walk-duck-wing-l' }, side);
    s('path', { d: 'M430 352 C448 380 446 420 420 440 C398 452 376 440 372 418 C368 392 393 362 430 352 Z', fill: 'url(#' + id + '-wing)', class: 'walk-duck-line walk-duck-wing-r' }, side);

    var lantern = s('g', { class: 'walk-duck-lantern' }, root);
    s('circle', { cx: 150, cy: 462, r: 90, fill: 'url(#' + id + '-glow)', class: 'walk-duck-lantern-glow' }, lantern);
    s('path', { d: 'M176 430 L150 430 L150 438', class: 'walk-duck-stroke walk-duck-thin' }, lantern);
    var lamp = s('g', { class: 'walk-duck-lamp' }, lantern);
    s('rect', { x: 134, y: 438, width: 32, height: 6, rx: 2, class: 'walk-duck-lamp-cap' }, lamp);
    s('path', { d: 'M136 444 C126 458 126 476 136 490 L164 490 C174 476 174 458 164 444 Z', class: 'walk-duck-lamp-paper' }, lamp);
    s('path', { d: 'M131 458 L169 458 M129 472 L171 472', class: 'walk-duck-lamp-rib' }, lamp);
    s('rect', { x: 134, y: 490, width: 32, height: 6, rx: 2, class: 'walk-duck-lamp-cap' }, lamp);

    var head = s('g', { class: 'walk-duck-head' }, root);
    s('ellipse', { cx: 299, cy: 222, rx: 122, ry: 118, fill: 'url(#' + id + '-head)', class: 'walk-duck-line' }, head);
    s('path', { d: 'M276 116 C282 98 290 88 298 85 C307 90 313 101 318 116 Z', fill: '#ffd51f' }, head);
    s('path', { d: 'M276 112 C282 96 290 88 298 85 C307 90 313 101 318 112', class: 'walk-duck-stroke' }, head);
    s('ellipse', { cx: 246, cy: 150, rx: 34, ry: 15, class: 'walk-duck-gloss', transform: 'rotate(-24 246 150)' }, head);
    var brows = s('g', { class: 'walk-duck-brows' }, head);
    s('path', { d: 'M226 183 Q239 171 252 183 M344 183 Q357 171 370 183', class: 'walk-duck-stroke walk-duck-thin' }, brows);
    var eyesShut = s('g', { class: 'walk-duck-eyes-shut' }, head);
    s('path', { d: 'M206 227 Q233 249 262 229 M334 229 Q363 249 390 227', class: 'walk-duck-stroke' }, eyesShut);
    var eyesOpen = s('g', { class: 'walk-duck-eyes-open' }, head);
    var pupils = s('g', { class: 'walk-duck-pupils' }, eyesOpen);
    s('ellipse', { cx: 234, cy: 228, rx: 13, ry: 17, fill: INK }, pupils);
    s('ellipse', { cx: 362, cy: 228, rx: 13, ry: 17, fill: INK }, pupils);
    s('circle', { cx: 239, cy: 222, r: 4.5, fill: '#fff' }, pupils);
    s('circle', { cx: 367, cy: 222, r: 4.5, fill: '#fff' }, pupils);
    var bill = s('g', { class: 'walk-duck-bill' }, head);
    var lower = s('path', { d: 'M258 278 C278 286 320 286 340 278 C335 298 316 308 299 308 C282 308 263 298 258 278 Z', fill: '#c8401f', class: 'walk-duck-line walk-duck-lower' }, bill);
    s('path', { d: 'M238 263 C248 241 275 239 299 251 C323 239 350 241 360 263 C362 279 345 291 299 293 C253 291 236 279 238 263 Z', fill: 'url(#' + id + '-bill)', class: 'walk-duck-line' }, bill);
    s('path', { d: 'M262 258 C270 252 282 252 290 257', class: 'walk-duck-billshine' }, bill);
    var snow = s('path', { d: 'M205 132 C222 100 262 84 300 86 C340 88 376 104 394 134 C372 126 352 132 336 126 C318 120 302 130 284 124 C262 118 244 128 226 126 C216 125 210 128 205 132 Z', class: 'walk-duck-snow' }, head);
    var hat = s('g', { class: 'walk-duck-hat' }, head);
    s('path', { d: 'M150 150 C210 120 260 62 299 52 C338 62 388 120 448 150 C400 168 350 172 299 172 C248 172 198 168 150 150 Z', fill: 'url(#' + id + '-hat)', class: 'walk-duck-line' }, hat);
    s('path', { d: 'M299 58 L210 152 M299 58 L250 166 M299 58 L299 171 M299 58 L348 166 M299 58 L388 152', class: 'walk-duck-weave' }, hat);
    s('path', { d: 'M196 158 C230 176 368 176 402 158', class: 'walk-duck-weave' }, hat);

    var bows = [], peekT = 0;
    var api = {
      el: svg,
      pose: function (name) {
        if (svg.dataset.pose !== name) svg.dataset.pose = name;
        return api;
      },
      set: function (key, on) {
        svg.classList.toggle('has-' + key, !!on);
        return api;
      },
      // A glance: eyes open, the head tilts toward (dx, dy) in -1..1, then
      // settles back after ms.
      peek: function (dx, dy, ms) {
        svg.classList.add('is-peeking');
        head.style.transform = 'rotate(' + (dx * 9).toFixed(1) + 'deg) translateY(' + (dy * -6).toFixed(1) + 'px)';
        pupils.style.transform = 'translate(' + (dx * 7).toFixed(1) + 'px,' + (dy * -6).toFixed(1) + 'px)';
        clearTimeout(peekT);
        peekT = setTimeout(function () {
          svg.classList.remove('is-peeking');
          head.style.transform = '';
          pupils.style.transform = '';
        }, ms || 2400);
        return api;
      },
      bow: function () {
        if (reduced()) return api;
        bows.forEach(function (b) { b.cancel(); });
        bows = [head.animate(BOW_HEAD, BOW), body.animate(BOW_BODY, BOW)];
        return api;
      },
      // The waddle, driven from outside (time or scroll): phase in radians.
      step: function (phase) {
        var sway = Math.sin(phase);
        root.style.transform = 'rotate(' + (sway * 5).toFixed(2) + 'deg) translateY(' + (-Math.abs(Math.cos(phase)) * 6).toFixed(2) + 'px)';
        footL.style.transform = 'translateY(' + (Math.max(0, sway) * -10).toFixed(1) + 'px)';
        footR.style.transform = 'translateY(' + (Math.max(0, -sway) * -10).toFixed(1) + 'px)';
        staff.style.transform = 'rotate(' + (sway * -4).toFixed(2) + 'deg)';
        lantern.style.transform = 'rotate(' + (sway * 7).toFixed(2) + 'deg)';
        return api;
      },
      still: function () {
        root.style.transform = '';
        footL.style.transform = footR.style.transform = staff.style.transform = '';
        return api;
      },
      // The shared wind: the tuft and the lantern answer it.
      wind: function (g) {
        if (!svg.classList.contains('is-walking')) lantern.style.transform = 'rotate(' + (g * 6).toFixed(2) + 'deg)';
        return api;
      }
    };
    api.pose(o.pose || 'gassho');
    return api;
  }

  window.WalkDuck = { create: create };
})();
