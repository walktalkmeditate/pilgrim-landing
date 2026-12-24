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
      make('span', 'next', over ? 'The next has just begun.' : C.lanternNight(it.moon, now, new Date(now).getTimezoneOffset()) === 'open' ? 'Tonight there are lanterns on the water.' : 'It grows overnight.'),
    ];
  }

  /* What moves on the paper: what falls or rises in that season, and light on the water. */
  var AIR = [
    { of: [11, 0, 1], n: 34, size: [0.8, 2.4], fall: 13, drift: 9, color: '255, 253, 248', most: 0.85 },
    { of: [2, 3, 4], n: 14, size: [1.6, 3], fall: 11, drift: 16, color: '226, 158, 164', most: 0.8 },
    { of: [5, 6, 7], n: 12, size: [1.4, 2.4], fall: -5, drift: 12, color: '250, 226, 140', most: 0.75, blink: true },
    { of: [8, 9, 10], n: 12, size: [1.8, 3.2], fall: 15, drift: 20, color: '178, 84, 44', most: 0.8 },
  ];
  function breathe(canvas, moon, plan) {
    var g = canvas.getContext('2d'), W = canvas.width, H = canvas.height, k = W / 1000, last = 0, on = false;
    var air = AIR.filter(function (a) { return a.of.indexOf(moon.month) >= 0; })[0], water = plan.water && plan.water.kind !== 'river' ? plan.water : null;
    function any(i, n) { var v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); }
    function draw(t) {
      g.clearRect(0, 0, W, H);
      for (var i = 0; i < air.n; i++) {
        var y = (((any(i, 1) * H + t * air.fall * (0.6 + 0.8 * any(i, 2))) % H) + H) % H, x = any(i, 3) * W + Math.sin(t * (0.2 + 0.3 * any(i, 4)) + i) * air.drift;
        var shy = Math.min(1, y / 40, (H - y) / 40) * (air.blink ? Math.pow(Math.max(0, Math.sin(t * 0.9 + i * 2.4)), 2) : 1);
        g.fillStyle = 'rgba(' + air.color + ',' + (air.most * (0.5 + 0.5 * any(i, 5)) * shy).toFixed(3) + ')';
        g.beginPath(); g.arc(x, y, air.size[0] + (air.size[1] - air.size[0]) * any(i, 6), 0, 7); g.fill();
      }
      if (!water) return;
      g.lineCap = 'round';
      for (var j = 0; j < 9; j++) {
        var beat = t / (4 + 3 * any(j, 7)) + any(j, 8), n = Math.floor(beat), up = -0.62 + 1.24 * any(j + n * 9, 9), wide = Math.sqrt(1 - up * up) * 0.62;
        var cx = (water.x + water.wide / 2 * wide * (2 * any(j + n * 9, 10) - 1)) * k, cy = (water.y + water.wide / 2 * water.tilt * up) * k, half = (10 + 22 * any(j + n * 9, 11)) * k * 2;
        g.strokeStyle = 'rgba(255, 250, 238,' + (0.62 * Math.sin(Math.PI * (beat - n))).toFixed(3) + ')'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(cx - half, cy); g.lineTo(cx + half, cy); g.stroke();
      }
    }
    function step(at) { if (!on) return; if (at - last > 40) { last = at; draw(at / 1000); } requestAnimationFrame(step); }
    // Only while it is on the screen.
    new IntersectionObserver(function (seen) {
      var was = on; on = seen[seen.length - 1].isIntersecting;
      if (on && !was) requestAnimationFrame(step);
    }).observe(canvas);
  }

  var CLOTH = [['#2B3A52', '#A8905E'], ['#5A6A4C', '#C3AC74'], ['#3C6163', '#C0A468'], ['#7B4632', '#B8965A']];
  function part(tag, name, into) { var e = document.createElement(tag); e.className = 'scroll-' + name; if (into) into.appendChild(e); return e; }
  function drawing(name, box, inside, into) { var e = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); e.setAttribute('class', 'scroll-' + name); e.setAttribute('viewBox', box); e.innerHTML = inside; into.appendChild(e); return e; }

  // It unrolls as it was before the last walks came in, and what they added comes up through the paper.
  function hang(C, it, now) {
    var brush = window.Sheet.brush('/js/moon-worker.js', '/js/moon-paint.js', function (job) { return window.moonPaint(job.moon, job.notes, job.now, true); });
    var before = it.notes.slice(0, -1), end = Math.min(now, it.moon.end), was = C.timeOf(before[before.length - 1]), still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var plan = C.plan(it.moon, it.notes, end), from = C.plan(it.moon, before, was).walker, cloth = CLOTH[Math.floor(((it.moon.month + 1) % 12) / 3)];
    return Promise.all([
      brush({ id: 1, moon: it.moon, notes: before, now: was, bare: true }),
      brush({ id: 2, moon: it.moon, notes: it.notes, now: end, bare: true }),
      new Promise(function (done, fail) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/css/trail-moon.css'; l.onload = done; l.onerror = fail; document.head.appendChild(l); }),
    ]).then(function (all) {
      var box = link.parentNode, scroll = document.createElement('span'), hung = part('span', 'hung', scroll);
      scroll.className = 'trail-scroll'; scroll.setAttribute('aria-hidden', 'true');
      scroll.style.setProperty('--cloth', cloth[0]); scroll.style.setProperty('--band', cloth[1]);
      drawing('cord', '0 0 100 14', '<path d="M26 13.6L50 1L74 13.6"/><circle cx="50" cy="1" r="1.1"/>', hung);
      part('span', 'rod', hung);
      var drop = part('span', 'drop', hung);
      part('span', 'shade', drop);
      var silk = part('span', 'cloth', drop);
      part('span', 'ribbon', silk); part('span', 'ribbon', silk);
      var field = part('span', 'field', part('span', 'sheet', silk)), c = part('canvas', 'paint', field), g = c.getContext('2d');
      c.width = 560; c.height = 840; g.imageSmoothingQuality = 'high';
      function put(image, much) { g.globalAlpha = much; g.drawImage(image, 0, 0, c.width, c.height); }
      put(all[still ? 1 : 0], 1);
      var ground = all[1].ground, high = function (x) { var i = Math.min(49, Math.floor(x / 20)); return ground[i] + (ground[i + 1] - ground[i]) * (x / 20 - i); };
      var walker = part('img', 'walker', field), stands = still ? plan.walker : from;
      walker.alt = ''; walker.src = '/assets/moon/walker.webp';
      walker.style.left = (stands - 110) / 10 + '%'; walker.style.top = (high(stands) - 156) / 15 + '%';
      if (!still) { var air = part('canvas', 'air', field); air.width = 480; air.height = 720; breathe(air, it.moon, plan); }
      if (plan.sealed) {
        var seal = drawing('seal', '0 0 100 100', '<path fill="#F3EDE0" d="' + C.SEAL.moon + '"/><path fill-rule="evenodd" d="' + C.SEAL.stone + '"/>', field);
        seal.style.left = plan.seal.x / 10 + '%'; seal.style.top = plan.seal.y / 15 + '%';
      }
      part('span', 'roller', part('span', 'fall', drop));
      var glow = part('span', 'glow');
      glow.setAttribute('aria-hidden', 'true');
      glow.style.setProperty('--lit', (plan.age < 1 ? (1 - Math.cos(2 * Math.PI * plan.age)) / 2 : 1).toFixed(3));
      box.replaceChildren.apply(box, [glow, scroll].concat(words(C, it, now)));
      box.classList.add('is-painted');
      function shine() {
        var paper = field.getBoundingClientRect(), at = box.getBoundingClientRect();
        glow.style.left = paper.left - at.left + plan.moon.x * paper.width + 'px'; glow.style.top = paper.top - at.top + plan.moon.y * paper.height + 'px';
      }
      shine();
      window.addEventListener('resize', shine);
      if (still) { box.classList.add('is-hung'); return; }
      new IntersectionObserver(function (seen, eye) {
        if (!seen[seen.length - 1].isIntersecting) return;
        eye.disconnect();
        box.classList.add('is-hung');
        if (walker.animate) window.Sheet.walk(walker, from, plan.walker, high, 3200);
        var start = 0;
        requestAnimationFrame(function step(at) {
          start = start || at + 2400;
          var t = Math.max(0, Math.min(1, (at - start) / FADE));
          if (t) { put(all[0], 1); put(all[1], t * t * (3 - 2 * t)); }
          if (t < 1) requestAnimationFrame(step);
        });
      }, { threshold: 0.45 }).observe(scroll);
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
