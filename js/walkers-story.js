/* Twelve Walkers, the story page. Scroll moves time; time moves the walker,
 * the phone and the map. Positions come from WalkersStoryCore. */
(function (root) {
  'use strict';
  var C = root.WalkersStoryCore;
  var doc = root.document;
  var stage = doc.querySelector('.s-stage');
  var dataEl = doc.getElementById('s-data');
  if (!C || !stage || !dataEl) return;
  var D = JSON.parse(dataEl.textContent);
  var reduce = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var prep = C.prepare(D.route);
  var startPt = { x: D.start[0], y: D.start[1] };
  var $ = function (s) { return stage.querySelector(s); };
  var all = function (s) { return Array.prototype.slice.call(doc.querySelectorAll(s)); };
  var live = function (name) { return all('[data-live="' + name + '"]'); };
  var setText = function (name, text) { live(name).forEach(function (el) { if (el.textContent !== text) el.textContent = text; }); };

  var map = $('.s-map'), walkPath = $('.s-walk'), ghost = $('.s-ghost'), puck = $('.s-puck'), puckH = $('.s-puck-h');
  var phone = $('.s-phone'), bubble = $('.s-bubble'), btext = $('.s-btext'), letter = $('.s-letter'), hud = $('.s-hud');
  var talks = all('.s-talk'), pins = all('.s-pin');
  var cards = all('.s-card');
  var screens = all('.ph-sc');
  var times = D.cards.map(function (c) { return c.time; });
  var centers = [], tops = [], heights = [];
  var cam = null, running = false, visible = true, curRec = -1, curScreen = null;

  function cardsOn(prefix) {
    return D.cards.reduce(function (acc, c, i) { if (c.screen && c.screen.indexOf(prefix) === 0) acc.push(i); return acc; }, []);
  }
  var voiceCards = cardsOn('voice'), detailCards = cardsOn('detail');
  var firstVoice = voiceCards.length ? voiceCards[0] : -1;

  function measure() {
    var y = root.scrollY;
    centers = []; tops = []; heights = [];
    cards.forEach(function (c) { var r = c.getBoundingClientRect(); tops.push(r.top + y); heights.push(r.height); centers.push(r.top + y + r.height / 2); });
    var s = Math.min(1, (root.innerHeight * 0.84) / 690);
    doc.documentElement.style.setProperty('--ps', String(s));
  }

  function showScreen(key) {
    if (key === curScreen) return;
    curScreen = key;
    screens.forEach(function (s) { s.classList.toggle('is-on', s.getAttribute('data-screen') === key); });
  }

  function fillWords(words) {
    btext.textContent = '';
    words.forEach(function (w, k) {
      if (k) btext.appendChild(doc.createTextNode(' '));
      var span = doc.createElement('span');
      span.className = 's-w';
      span.textContent = w;
      btext.appendChild(span);
    });
  }

  /* The prompt detail spans several cards; it scrolls once across all of them. */
  function detailProgress(index, local) {
    var k = detailCards.indexOf(index);
    return k < 0 ? 0 : (k + local) / detailCards.length;
  }

  function frame() {
    if (!running) return;
    var probe = root.scrollY + root.innerHeight * 0.55;
    var st = C.timeFromScroll(centers, times, probe);
    var card = D.cards[st.index];
    var t = st.t;
    var local = C.localProgress(tops[st.index], heights[st.index], probe);
    var frac = Math.min(1, t / D.total);
    var pos = C.positionAt(prep, frac);

    walkPath.style.strokeDasharray = (frac * 1000) + ' 1000';
    ghost.style.opacity = card.ghost ? '0.55' : '0';
    [puck, puckH].forEach(function (c) { c.setAttribute('cx', pos.x); c.setAttribute('cy', pos.y); c.style.opacity = t > 0 || card.camera === 'follow' ? '1' : '0'; });
    D.recordings.forEach(function (r, i) {
      pins[i].classList.toggle('is-on', t >= r.at);
      pins[i].classList.toggle('is-live', card.rec === i);
      talks[i].style.opacity = t >= r.at + r.seconds * 0.5 ? '1' : '0';
    });

    var narrow = root.innerWidth < 820, aspect = root.innerHeight / root.innerWidth;
    var target = C.cameraTarget(card.camera, { pos: pos, start: startPt, bounds: prep.bounds, aspect: aspect, narrow: narrow });
    if (!cam || reduce) cam = { x: target.x, y: target.y, w: target.w }; else C.ease(cam, target, 0.08);
    map.setAttribute('viewBox', (cam.x - cam.w / 2) + ' ' + (cam.y - cam.w * aspect / 2) + ' ' + cam.w + ' ' + (cam.w * aspect));
    live('mini').forEach(function (m) { m.setAttribute('viewBox', (pos.x - 170) + ' ' + (pos.y - 150) + ' 340 340'); });
    live('mini-puck').forEach(function (p) { p.setAttribute('cx', pos.x); p.setAttribute('cy', pos.y); });
    var b = prep.bounds, side = Math.max(b.w, b.h) * 1.3;
    live('vignette').forEach(function (v) { v.setAttribute('viewBox', (b.x + b.w / 2 - side / 2) + ' ' + (b.y + b.h / 2 - side / 2) + ' ' + side + ' ' + side); });

    var sun = Math.min(1, Math.max(0, (t - D.total * 0.66) / (D.total * 0.34)));
    stage.style.setProperty('--sun', sun.toFixed(3));
    stage.classList.toggle('is-home', card.time >= D.total && card.camera === 'overview');

    phone.classList.toggle('is-off', !card.phone);
    if (card.phone) showScreen(card.after && local > 0.8 ? card.after : card.screen);
    var talk = C.talkSeconds(D.recordings, t);
    var recording = card.rec >= 0 && local < 0.75;
    setText('clock', C.fmtWall(D.startMinutes, t));
    setText('timer', C.fmtClock(t));
    setText('distance', C.fmtDistance(frac * D.distance, D.imperial));
    setText('steps', String(Math.round(frac * D.steps)));
    setText('ascent', C.fmtElevation(pos.ascent, D.imperial));
    setText('walk-time', C.fmtClock(t - talk));
    setText('talk-time', C.fmtClock(talk));
    setText('rec-label', recording ? 'Stop' : 'Record');
    all('.ph-rec').forEach(function (e) { e.classList.toggle('is-live', recording); });
    all('.ph-walkcol').forEach(function (e) { e.classList.toggle('is-act', !recording); });
    all('.ph-talkcol').forEach(function (e) { e.classList.toggle('is-act', recording); });
    all('.ph-end').forEach(function (e) { e.classList.toggle('is-pressed', !!card.end && local > 0.6); });

    var field = doc.querySelector('[data-intent]');
    if (field && card.screen && card.screen.indexOf('intent') === 0) {
      var it = field.getAttribute('data-intent'), n = reduce ? it.length : Math.round(Math.min(1, local * 1.8) * it.length);
      setText('intent-text', it.slice(0, n)); setText('intent-count', n + '/140');
    }
    if (card.screen && card.screen.indexOf('voice') === 0) {
      var shown = 0, pastFirst = st.index > firstVoice;
      D.recordings.forEach(function (r, i) {
        var on = reduce || pastFirst || local > 0.15 + i * 0.18;
        var tx = doc.querySelector('[data-tx="' + i + '"]'), tb = doc.querySelector('[data-tb="' + i + '"]');
        if (tx) tx.hidden = !on;
        if (tb) tb.classList.toggle('is-done', on);
        if (on) shown++;
      });
      setText('transcriptions', shown ? shown + ' transcription' + (shown === 1 ? '' : 's') + ' available' : 'Reflect on your walk');
    }
    if (card.screen && card.screen.indexOf('detail') === 0) {
      var read = detailProgress(st.index, local);
      var pre = doc.querySelector('.ph-prompt');
      if (pre) pre.style.transform = 'translateY(' + (-read * Math.max(0, pre.scrollHeight - 380)) + 'px)';
      setText('copy-label', read > 0.7 ? 'Copied!' : 'Copy');
    }

    if (card.rec >= 0) {
      var r = D.recordings[card.rec];
      if (curRec !== card.rec) { fillWords(r.words); curRec = card.rec; }
      var shownWords = reduce ? r.words.length : C.revealCount(r.words.length, local);
      Array.prototype.forEach.call(btext.children, function (e, k) { e.classList.toggle('is-said', k < shownWords); });
      var pin = C.positionAt(prep, Math.min(1, r.at / D.total));
      var pt = new DOMPoint(pin.x, pin.y).matrixTransform(map.getScreenCTM());
      bubble.style.left = pt.x + 'px'; bubble.style.top = pt.y + 'px';
      bubble.classList.add('is-on');
    } else bubble.classList.remove('is-on');

    letter.classList.toggle('is-on', !!card.letter);
    hud.style.opacity = st.index === 0 || card.letter ? '0' : '1';
    setText('hud-clock', card.camera === 'follow' ? C.fmtClock(t) : (card.time >= D.total ? 'HOME' : 'BEFORE'));
    live('hud-bar').forEach(function (e) { e.style.width = (frac * 100) + '%'; });
    setText('hud-meta', card.camera === 'follow'
      ? C.fmtDistance(frac * D.distance, D.imperial) + ' · ' + C.fmtElevation(pos.ascent, D.imperial) + ' climbed'
      : card.time >= D.total ? C.fmtDistance(D.distance, D.imperial) + ' · ' + C.fmtClock(D.total) + ' · ' + D.recordings.length + ' voice notes' : '');

    root.requestAnimationFrame(frame);
  }

  function start() { if (!running && visible && !doc.hidden) { running = true; root.requestAnimationFrame(frame); } }
  function stop() { running = false; }

  stage.classList.add('is-live');
  measure();
  root.addEventListener('resize', measure);
  root.addEventListener('load', measure);
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(measure);
  doc.addEventListener('visibilitychange', function () { if (doc.hidden) stop(); else start(); });
  if ('IntersectionObserver' in root) {
    new IntersectionObserver(function (entries) {
      visible = entries.some(function (e) { return e.isIntersecting; });
      if (visible) start(); else stop();
    }).observe(doc.querySelector('.s-cards'));
  }
  start();
})(this);
