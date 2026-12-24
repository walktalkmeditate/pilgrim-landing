/* The moon we all walked. Asks the walk counter for its nightly notes, and lets the brush
 * (js/moon-paint.js) paint the moon they belong to, a few nights at a time.
 */
(function () {
  'use strict';
  var C = window.MoonCore, NOTES = 'https://walk.pilgrimapp.org/api/moon';
  var LAKE = 'https://walk.pilgrimapp.org/api/lanterns', MINE = 'pilgrim-lantern', LOOK = 20000;
  var FADE = 950, REST = 250, SHOWN = 24;
  var painting = document.getElementById('painting'), ctx = painting.getContext('2d'), W = painting.width, H = painting.height;
  var name = document.getElementById('moon-name'), night = document.getElementById('moon-night'), said = document.getElementById('said'), hint = document.getElementById('hint');
  var grow = document.getElementById('grow'), save = document.getElementById('save'), before = document.getElementById('before'), list = document.getElementById('moons');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var now = Date.now(), moons = [], hung = null, showing = null, asked = 0, run = 0, fading = 0;
  var lake = document.getElementById('lake'), light = document.getElementById('light'), dark = null, looking = 0;

  var brush = window.Sheet.brush('/js/moon-worker.js', '/js/moon-paint.js', function (job) { return window.moonPaint(job.moon, job.notes, job.now); });
  function paint(moon, stage) { return brush({ id: ++asked, moon: moon, notes: stage.notes, now: stage.now }); }

  function tell(text) { hint.textContent = text; }
  function tellNight(moon, at) {
    var n = C.nightOf(moon, at), over = at >= moon.end;
    night.textContent = over ? 'All ' + n.of + ' nights, ' + moon.year : 'Night ' + n.night + ' of ' + n.of;
  }
  function wait(ms) { return new Promise(function (go) { setTimeout(go, ms); }); }
  function show(image, mine) {
    cancelAnimationFrame(fading);
    ctx.globalAlpha = 1;
    if (still.matches) { ctx.drawImage(image, 0, 0); return Promise.resolve(); }
    var was = document.createElement('canvas'), start = 0;
    was.width = W; was.height = H; was.getContext('2d').drawImage(painting, 0, 0);
    return new Promise(function (done) {
      fading = requestAnimationFrame(function step(at) {
        if (mine !== run) return done();
        start = start || at;
        var t = Math.min(1, (at - start) / FADE);
        ctx.globalAlpha = 1; ctx.drawImage(was, 0, 0);
        ctx.globalAlpha = t * t * (3 - 2 * t); ctx.drawImage(image, 0, 0); ctx.globalAlpha = 1;
        if (t < 1) fading = requestAnimationFrame(step); else done();
      });
    });
  }

  // How far is a button: it turns kilometers into miles, here and on the homepage.
  function say(it, at) {
    var way = window.Units.text;
    said.textContent = '';
    C.said(it.moon, it.notes, at, way).forEach(function (line, i) {
      var li = document.createElement('li');
      if (!i) {
        var b = document.createElement('button'), far = line.split(' of road')[0];
        b.type = 'button'; b.textContent = far; b.addEventListener('click', window.Units.toggle);
        li.appendChild(b); line = line.slice(far.length);
      }
      li.appendChild(document.createTextNode(line)); said.appendChild(li);
    });
  }
  window.addEventListener('pilgrim:units', function () {
    if (!hung) return;
    var held = said.contains(document.activeElement);
    say(hung, Math.min(now, hung.moon.end));
    if (held) said.querySelector('button').focus();
  });

  /* Hang a moon on the wall: all at once, or growing from its empty sky. */
  function hang(it, slowly) {
    var mine = ++run, all = C.stages(it.moon, it.notes, now), end = all[all.length - 1];
    var stages = slowly && !still.matches ? all : [end];
    morning();
    hung = it; showing = null; grow.hidden = save.hidden = true;
    name.textContent = it.moon.name;
    say(it, end.now);
    tellNight(it.moon, end.now);
    tell(it.notes.length ? '' : 'Only sky so far. The first hill rises once three more walks are in.');
    painting.setAttribute('aria-label', C.describe(it.moon, it.notes, end.now));
    list.querySelectorAll('button').forEach(function (b) { if (b.moon === it) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });

    // All asked for at once, so the next is ready while this one is looked at.
    var pictures = stages.map(function (s) { var p = paint(it.moon, s); p.catch(function () {}); return p; });
    return stages.reduce(function (then, s, i) {
      return then.then(function () { return mine === run ? pictures[i] : null; }).then(function (image) {
        if (mine !== run) return;
        tellNight(it.moon, s.now);
        if (i === stages.length - 1) showing = image;
        return show(image, mine).then(function () {
          if (i === stages.length - 1) return null;
          if (image.close) image.close();
          return wait(REST);
        });
      });
    }, Promise.resolve()).then(function () {
      if (mine !== run) return;
      grow.hidden = all.length < 2 || still.matches; save.hidden = false;
      return it === moons[0] ? nightfall(it, mine) : null;
    }).catch(function (e) {
      if (mine !== run) return;
      tell('The brush would not load. Check your connection and open this page again.'); console.error(e);
    });
  }

  /* The night of the full moon (js/lanterns.js): the painting goes dark, and there are lanterns on its water. */
  function remembered(k) { try { var l = JSON.parse(localStorage.getItem(MINE)); return l && l.moon === k ? l : null; } catch (e) { return null; } }
  function remember(l) { try { if (l) localStorage.setItem(MINE, JSON.stringify(l)); else localStorage.removeItem(MINE); } catch (e) { /* a private window forgets it, which is all right */ } }
  function same(a, b) { return a && a.at === b.at && a.u === b.u && a.v === b.v; }
  function morning() {
    if (!dark) return;
    dark.end(); dark = null; clearTimeout(looking);
    lake.hidden = light.hidden = true; lake.classList.remove('is-asking'); document.body.classList.remove('is-night');
  }
  function nightfall(it, turn) {
    var when = C.lanternNight(it.moon, Date.now(), new Date().getTimezoneOffset());
    if (when === 'soon') tell('Tonight the moon is full. Come back after six, and set a lantern on the water.');
    if (when !== 'open') return null;
    return new Promise(function (done, fail) {
      if (window.Lanterns) return done();
      var s = document.createElement('script'); s.src = '/js/lanterns.js'; s.onload = done; s.onerror = fail; document.head.appendChild(s);
    }).then(function () {
      if (turn !== run) return;
      var seen = {}, own = remembered(it.moon.k);
      dark = window.Lanterns.night(lake, showing, C.plan(it.moon, it.notes, now), it.notes.length);
      lake.hidden = false; document.body.classList.add('is-night');
      function here(l) { return l.at + ' ' + l.u + ' ' + l.v; }
      function put(l, isMine, fresh) { if (seen[here(l)]) return null; seen[here(l)] = true; return dark.set(l.u / 100, l.v / 100, l.at, isMine, fresh); }
      function look(first) {
        return fetch(LAKE).then(function (r) { if (!r.ok) throw new Error('the lake answered ' + r.status); return r.json(); }).then(function (d) {
          if (turn !== run) return;
          d.lanterns.forEach(function (l) { put(l, same(own, l), !first); });
        }).catch(function (e) { console.warn('The other lanterns could not be seen just now.', e); }).then(function () {
          if (turn !== run) return;
          if (C.lanternNight(it.moon, Date.now(), new Date().getTimezoneOffset()) !== 'open') { hang(it, false); return; }
          looking = setTimeout(function again() { if (document.hidden) looking = setTimeout(again, 2000); else look(false); }, LOOK);
        });
      }
      function ask() { tell('Tonight the moon is full. Touch the water to set down a lantern.'); light.hidden = false; lake.classList.add('is-asking'); }
      function rest() { tell('Yours is the one with the red band. By morning they will be gone, all but a few.'); light.hidden = true; lake.classList.remove('is-asking'); }
      function give(u, v) {
        if (own || turn !== run) return;
        own = { moon: it.moon.k, u: Math.round(u * 100), v: Math.round(v * 100), at: Math.floor(Date.now() / 1000) };
        var l = put(own, true, true), held = document.activeElement === light;
        rest();
        if (held) hint.focus({ preventScroll: true });
        fetch(LAKE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ u: own.u, v: own.v }) }).then(function (r) {
          if (!r.ok) throw new Error('the lake answered ' + r.status); return r.json();
        }).then(function (d) {
          if (d.at) { own.at = d.at; seen[here(own)] = true; }
          remember(own);
        }).catch(function (e) {
          console.error(e); own = null;
          if (turn !== run) return;
          dark.lift(l); ask(); tell('It would not stay lit. Try once more.');
        });
      }
      lake.onclick = function (e) { var b = lake.getBoundingClientRect(), p = dark && dark.from((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height); if (p) give(p[0], p[1]); };
      light.onclick = function () {
        var b = lake.getBoundingClientRect();
        if (b.top + b.height * 0.75 < 0) painting.scrollIntoView({ block: 'end', behavior: still.matches ? 'auto' : 'smooth' });
        give(Math.random() * 1.4 - 0.7, 0.2 + Math.random() * 0.6);
      };
      if (own) { put(own, true, false); rest(); } else ask();
      return look(true);
    });
  }

  /* The moons before this one, small, painted once they come near the screen. */
  function wall() {
    if (moons.length < 2) return;
    before.hidden = false;
    var near = 'IntersectionObserver' in window ? new IntersectionObserver(function (seen) {
      seen.forEach(function (s) { if (s.isIntersecting) { near.unobserve(s.target); small(s.target); } });
    }, { rootMargin: '300px' }) : null;
    moons.slice(0, SHOWN).forEach(function (it) {
      var li = document.createElement('li'), b = document.createElement('button'), c = document.createElement('canvas'), title = document.createElement('span'), when = document.createElement('span');
      b.type = 'button'; b.moon = it; c.width = 400; c.height = 600; c.setAttribute('aria-hidden', 'true');
      title.className = 'title'; title.textContent = it.moon.name; when.className = 'when'; when.textContent = it.moon.end > now ? 'Tonight' : it.moon.year;
      b.append(c, title, ' ', when); li.appendChild(b); list.appendChild(li);
      if (it === hung) b.setAttribute('aria-current', 'true');
      b.addEventListener('click', function () { hang(it, false); painting.scrollIntoView({ block: 'center', behavior: still.matches ? 'auto' : 'smooth' }); });
      if (near) near.observe(b); else small(b);
    });
  }
  function small(b) {
    paint(b.moon.moon, C.stages(b.moon.moon, b.moon.notes, now).pop()).then(function (image) {
      var g = b.querySelector('canvas').getContext('2d');
      g.imageSmoothingQuality = 'high'; g.drawImage(image, 0, 0, 400, 600); b.classList.add('is-dry');
    }).catch(function (e) { console.error(e); });
  }

  grow.addEventListener('click', function () { hang(hung, true); });
  save.addEventListener('click', function () {
    window.Sheet.keep(dark ? dark.picture() : showing, hung.moon.name + ' ' + hung.moon.year + ', walked together. pilgrimapp.org/moon', 'the-moon-we-all-walked.jpg').catch(function (e) { tell('The picture could not be saved. Try once more.'); console.error(e); });
  });

  fetch(NOTES).then(function (r) { if (!r.ok) throw new Error('the counter answered ' + r.status); return r.json(); }).then(function (d) {
    moons = C.moonsOf(d.notes, now, d.lanterns);
    moons[0].moon.lit = C.lanternNight(moons[0].moon, now, new Date().getTimezoneOffset()) === 'open';
    hang(moons[0], true).then(wall);
  }).catch(function (e) {
    var tonight = C.moonAt(now);
    name.textContent = tonight.name; tellNight(tonight, now);
    tell('The walks could not be fetched just now. Please open this page again in a while.'); console.error(e);
  });
})();
