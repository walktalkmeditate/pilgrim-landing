/* Twelve Walkers, the story page. Scroll moves time; time moves the walker,
 * the phone and the map. Positions come from WalkersStoryCore.
 * Layout is read only in measure(); each frame writes, never reads back. */
(function (root) {
  'use strict';
  var C = root.WalkersStoryCore;
  var doc = root.document;
  var stage = doc.querySelector('.s-stage');
  var dataEl = doc.getElementById('s-data');
  if (!C || !stage || !dataEl) return;
  var D = JSON.parse(dataEl.textContent);
  var motion = root.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = motion.matches;
  var prep = C.prepare(D.route);
  var startPt = { x: D.start[0], y: D.start[1] };
  var $ = function (s) { return stage.querySelector(s); };
  var all = function (s) { return Array.prototype.slice.call(doc.querySelectorAll(s)); };
  var liveCache = {};
  var live = function (name) { return liveCache[name] || (liveCache[name] = all('[data-live="' + name + '"]')); };
  var setText = function (name, text) { live(name).forEach(function (el) { if (el.textContent !== text) el.textContent = text; }); };
  var setAttr = function (el, name, value) { value = String(value); if (el.getAttribute(name) !== value) el.setAttribute(name, value); };
  var written = new Map();
  var setStyle = function (el, prop, value) {
    var last = written.get(el) || {};
    if (last[prop] === value) return;
    last[prop] = value; written.set(el, last);
    if (prop.indexOf('--') === 0) el.style.setProperty(prop, value); else el.style[prop] = value;
  };

  var map = $('.s-map'), walkPath = $('.s-walk'), ghost = $('.s-ghost'), ghostHalo = $('.s-ghost-halo'), puck = $('.s-puck'), puckH = $('.s-puck-h'), sharer = $('.s-light');
  var phone = $('.s-phone'), bubble = $('.s-bubble'), btext = $('.s-btext'), letter = $('.s-letter'), hud = $('.s-hud');
  var talks = all('.s-talk'), meds = all('.s-med'), pins = all('.s-pin');
  var recPins = {};
  D.events.forEach(function (e, k) { if (e.kind === 'rec') recPins[e.i] = pins[k]; });
  var recIdx = Object.keys(recPins).map(Number);
  var cards = all('.s-card');
  var fogs = all('.s-fog');
  var screens = all('.ph-sc');
  var recButtons = all('.ph-rec'), walkCols = all('.ph-walkcol'), talkCols = all('.ph-talkcol'), medCols = all('.ph-medcol'), endButtons = all('.ph-end');
  var field = doc.querySelector('[data-intent]');
  var intention = field ? field.getAttribute('data-intent') : '';
  var prompt = doc.querySelector('.ph-prompt');
  var txEls = D.recordings.map(function (r, i) { return doc.querySelector('[data-tx="' + i + '"]'); });
  var tbEls = D.recordings.map(function (r, i) { return doc.querySelector('[data-tb="' + i + '"]'); });
  var times = D.cards.map(function (c) { return c.time; });
  var back = doc.querySelector('.walkers-back'), close = doc.querySelector('.s-close'), cardsEl = doc.querySelector('.s-cards');

  /* Place names and waypoint tags, in map units, read once from the markup.
   * A base-map name grows with the line scale (--r); a tag keeps its size. */
  var labels = all('.s-labels .bm-lb').map(function (t) {
    var size = /bm-lb--water/.test(t.getAttribute('class')) ? 26 : 14, n = t.textContent.length;
    return { el: t, x: Number(t.getAttribute('x')), y: Number(t.getAttribute('y')), dy: -size, w: n * size * (size === 26 ? 0.5 : 0.75), h: size * 1.2, scales: true, hidden: false };
  }).concat(pins.filter(function (p) { return p.querySelector('.s-wp-label'); }).map(function (p) {
    var at = /translate\(([-\d.]+) ([-\d.]+)\)/.exec(p.getAttribute('transform')) || [0, 0, 0];
    var tag = p.querySelector('.s-wp-tag');
    var x0 = Number(tag.getAttribute('x'));
    return { el: p, x: Number(at[1]) + x0, y: Number(at[2]), dy: -13, w: Number(tag.getAttribute('width')), h: 26, scales: false, hidden: false };
  }));

  var centers = [], tops = [], heights = [];
  var view = { w: 1, h: 1, stageW: 1, stageH: 1, cardsRight: 0, promptTravel: 0 };
  var cam = null, target = null, lastProbe = null, dirty = true;
  var running = false, visible = true, curRec = -1, curScreen = null;
  var SETTLED = 0.5, BUBBLE_HALF = 150, GUTTER = 16, TIP = 34, LABEL_ROOM = 56;
  var bubbleW = [], bubbleH = [], bubbleMeasuredAt = -1;

  function cardsOn(prefix) {
    return D.cards.reduce(function (acc, c, i) { if (c.screen && c.screen.indexOf(prefix) === 0) acc.push(i); return acc; }, []);
  }
  var voiceCards = cardsOn('voice'), detailCards = cardsOn('detail');
  var firstVoice = voiceCards.length ? voiceCards[0] : -1;

  var bounds = prep.bounds, side = Math.max(bounds.w, bounds.h) * 1.3;
  live('vignette').forEach(function (v) { setAttr(v, 'viewBox', (bounds.x + bounds.w / 2 - side / 2) + ' ' + (bounds.y + bounds.h / 2 - side / 2) + ' ' + side + ' ' + side); });

  function measure() {
    var y = root.scrollY;
    centers = []; tops = []; heights = [];
    cards.forEach(function (c) { var r = c.getBoundingClientRect(); tops.push(r.top + y); heights.push(r.height); centers.push(r.top + y + r.height / 2); });
    view.w = root.innerWidth; view.h = root.innerHeight;
    doc.documentElement.style.setProperty('--ps', String(Math.min(1, (view.h * 0.84) / 690)));
    view.stageW = stage.clientWidth || view.w; view.stageH = stage.clientHeight || view.h;
    view.boxes = cards.map(function (c) { var b = c.querySelector('.s-c'); var r = b ? b.getBoundingClientRect() : { right: 0, height: 0, bottom: 0 }; return { right: r.right, height: r.height, bottom: r.bottom + y }; });
    /* At left 0, so the stage edge never narrows the box while it is measured. */
    /* Bubble sizes depend only on width; iOS fires resize as its toolbar moves. */
    if (view.w !== bubbleMeasuredAt) {
      bubbleMeasuredAt = view.w;
      written.delete(bubble); bubble.style.left = '0px';
      D.recordings.forEach(function (r, i) { fillWords(r.words); bubbleW[i] = bubble.offsetWidth; bubbleH[i] = bubble.offsetHeight; });
      curRec = -1;
    }
    var pr = phone.getBoundingClientRect();
    /* On a phone the frame sits 56px above the stage bottom at scale .5; its
     * layout height is read untransformed, so a running transition (after a
     * rotation) cannot skew it. */
    view.phoneLeft = pr.left;
    view.phoneTop = view.stageH - 56 - (view.w < 820 ? phone.offsetHeight * 0.5 : pr.height);
    var box = cards.length > 1 ? cards[1].querySelector('.s-c') : null;
    view.cardsRight = box ? box.getBoundingClientRect().right : 0;
    view.promptTravel = prompt ? Math.max(0, prompt.scrollHeight - 380) : 0;
    dirty = true;
  }

  /* Where a map point lands on the stage: the viewBox maths of
   * preserveAspectRatio="xMidYMid slice", so no getScreenCTM read. */
  function toStage(pt, vb) {
    var scale = Math.max(view.stageW / vb.w, view.stageH / vb.h);
    return {
      x: (pt.x - vb.x) * scale + (view.stageW - vb.w * scale) / 2,
      y: (pt.y - vb.y) * scale + (view.stageH - vb.h * scale) / 2
    };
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

  /* The part of the stage an overview may use: right of the card's text
   * and left of the phone on a desktop, below the text and above the phone
   * on a phone, and clear of the back link and the HUD. */
  function freeRegion(index, card, narrow) {
    var box = (view.boxes || [])[index] || { right: 0, height: 0 }, vw = view.stageW, vh = view.stageH;
    if (narrow) {
      return { left: 16, right: vw - 16 - LABEL_ROOM, top: Math.min(vh * 0.12 + box.height + 16, vh * 0.7), bottom: card.phone ? view.phoneTop - 16 : vh - 64, vw: vw, vh: vh };
    }
    return { left: box.right + 48, right: card.phone ? view.phoneLeft - 48 : vw - 64, top: 64, bottom: vh - 64, vw: vw, vh: vh };
  }

  /* A name cut by the stage's edge fades on a phone; on a desktop, following
   * the walker, so does one under the card column (left of colRight).
   * Projected with the frame's camera, no reads. */
  function fadeLabels(vb, r, on, colRight) {
    var sc = Math.max(view.stageW / vb.w, view.stageH / vb.h);
    var ox = (view.stageW - vb.w * sc) / 2, oy = (view.stageH - vb.h * sc) / 2;
    for (var k = 0; k < labels.length; k++) {
      var l = labels[k], m = l.scales ? r : 1;
      var x0 = (l.x - vb.x) * sc + ox, y0 = (l.y + l.dy * m - vb.y) * sc + oy;
      var hide = on && C.labelCovered(x0, y0, x0 + l.w * m * sc, y0 + l.h * m * sc, colRight, view.stageW, view.stageH);
      if (hide !== l.hidden) { l.hidden = hide; l.el.classList.toggle('is-under', hide); }
    }
  }

  function settled() {
    return !!target && Math.abs(target.x - cam.x) < SETTLED && Math.abs(target.y - cam.y) < SETTLED && Math.abs(target.w - cam.w) < SETTLED;
  }

  function frame() {
    if (!running) return;
    root.requestAnimationFrame(frame);
    var probe = root.scrollY + view.h * 0.55;
    if (!dirty && probe === lastProbe && settled()) return;
    dirty = false; lastProbe = probe;
    render(probe);
  }

  function render(probe) {
    var st = C.timeFromScroll(centers, times, probe);
    var card = D.cards[st.index];
    var t = st.t;
    var local = C.localProgress(tops[st.index], heights[st.index], probe);
    var frac = Math.min(1, t / D.total);
    var pos = C.positionAt(prep, frac);

    setStyle(walkPath, 'strokeDasharray', (C.drawnFraction(prep, frac) * 1000) + ' 1000');
    setStyle(ghost, 'opacity', card.ghost ? '0.55' : '0');
    setStyle(ghostHalo, 'opacity', card.ghost ? '0.8' : '0');
    [puck, puckH].forEach(function (c) { setAttr(c, 'cx', pos.x); setAttr(c, 'cy', pos.y); setStyle(c, 'opacity', t > 0 || card.camera === 'follow' ? '1' : '0'); });
    if (sharer && D.light) {
      var lp = C.positionAt(prep, C.lightFraction(frac, D.light.pace));
      setAttr(sharer, 'cx', lp.x); setAttr(sharer, 'cy', lp.y); setStyle(sharer, 'opacity', t > 0 || card.camera === 'follow' ? '.55' : '0');
    }
    var arrived = C.eventsBy(t, D.events);
    pins.forEach(function (p, k) { p.classList.toggle('is-on', k < arrived); });
    var recs = card.recs, slot = recs.length ? Math.min(recs.length - 1, Math.floor(local * recs.length)) : -1;
    var curBubble = slot < 0 ? -1 : recs[slot];
    var slotLocal = slot < 0 ? 0 : Math.min(1, local * recs.length - slot);
    recIdx.forEach(function (i) { recPins[i].classList.toggle('is-live', curBubble === i); });
    D.recordings.forEach(function (r, i) { setStyle(talks[i], 'opacity', t >= r.at + r.seconds * 0.5 ? '1' : '0'); });
    D.meditations.forEach(function (m, i) { setStyle(meds[i], 'opacity', t >= m.at + m.seconds * 0.5 ? '1' : '0'); });

    var narrow = view.w < 820, aspect = view.h / view.w;
    target = C.cameraTarget(card.camera, { pos: pos, start: startPt, bounds: prep.bounds, aspect: aspect, narrow: narrow, free: freeRegion(st.index, card, narrow) });
    if (!cam || reduce) cam = { x: target.x, y: target.y, w: target.w }; else C.ease(cam, target, 0.08);
    var vb = { x: cam.x - cam.w / 2, y: cam.y - cam.w * aspect / 2, w: cam.w, h: cam.w * aspect };
    setAttr(map, 'viewBox', vb.x + ' ' + vb.y + ' ' + vb.w + ' ' + vb.h);
    var z = C.lineScale(vb.w / view.stageW);
    setStyle(map, '--z', String(z));
    setStyle(map, '--f', String(C.lineFade(z)));
    fadeLabels(vb, z * (1 + 2 * C.lineFade(z)), narrow || card.camera === 'follow', narrow ? 0 : view.cardsRight + GUTTER);
    live('mini').forEach(function (m) { setAttr(m, 'viewBox', (pos.x - 170) + ' ' + (pos.y - 150) + ' 340 340'); });
    live('mini-puck').forEach(function (p) { setAttr(p, 'cx', pos.x); setAttr(p, 'cy', pos.y); });
    live('seek-line').forEach(function (l) { setStyle(l, 'strokeDasharray', (C.drawnFraction(prep, frac) * 1000) + ' 1000'); });
    live('clearing').forEach(function (g) { setStyle(g, 'visibility', t >= Number(g.getAttribute('data-at')) ? 'visible' : 'hidden'); });

    /* Written on the fog itself: on the stage it would restyle the whole map. */
    var sun = Math.min(1, Math.max(0, (t - D.total * 0.66) / (D.total * 0.34))).toFixed(3);
    for (var f = 0; f < fogs.length; f++) setStyle(fogs[f], '--sun', sun);
    var atHome = card.time >= D.total && card.camera === 'overview';
    stage.classList.toggle('is-home', atHome);

    phone.classList.toggle('is-off', !card.phone);
    if (card.phone) showScreen(card.after && local > 0.8 ? card.after : card.screen);
    var talk = C.talkSeconds(D.recordings, t), still = C.meditateSeconds(D.meditations, t);
    var recording = curBubble >= 0 && slotLocal < 0.75;
    var meditating = D.meditations.some(function (m) { return t >= m.at && t < m.at + m.seconds; });
    setText('clock', C.statusClock(D, t, atHome));
    setText('timer', C.fmtClock(t));
    setText('distance', C.fmtDistance(frac * D.distance, D.imperial));
    setText('steps', String(Math.round(frac * D.steps)));
    setText('remaining', C.fmtDistance((1 - frac) * D.distance, D.imperial));
    live('hcard').forEach(function (e) { setStyle(e, 'visibility', card.end || frac >= 1 ? 'visible' : 'hidden'); });
    setText('ascent', C.fmtElevation(pos.ascent, D.imperial));
    setText('walk-time', C.fmtClock(t - talk - still));
    setText('meditate-time', C.fmtClock(still));
    setText('talk-time', C.fmtClock(talk));
    setText('rec-label', recording ? 'Stop' : 'Record');
    recButtons.forEach(function (e) { e.classList.toggle('is-live', recording); });
    walkCols.forEach(function (e) { e.classList.toggle('is-act', !recording && !meditating); });
    medCols.forEach(function (e) { e.classList.toggle('is-act', meditating); });
    talkCols.forEach(function (e) { e.classList.toggle('is-act', recording); });
    endButtons.forEach(function (e) { e.classList.toggle('is-pressed', !!card.end && local > 0.6); });

    if (field && card.screen && card.screen.indexOf('intent') === 0) {
      var n = reduce ? intention.length : Math.round(Math.min(1, local * 1.8) * intention.length);
      setText('intent-text', intention.slice(0, n)); setText('intent-count', n + '/140');
    }
    if (card.screen && card.screen.indexOf('voice') === 0) {
      var shown = 0, pastFirst = st.index > firstVoice;
      D.recordings.forEach(function (r, i) {
        var on = reduce || pastFirst || local > 0.15 + i * 0.18;
        if (txEls[i] && txEls[i].hidden === on) txEls[i].hidden = !on;
        if (tbEls[i]) tbEls[i].classList.toggle('is-done', on);
        if (on) shown++;
      });
      setText('transcriptions', shown ? shown + ' transcription' + (shown === 1 ? '' : 's') + ' available' : 'Reflect on your walk');
    }
    if (card.screen && card.screen.indexOf('detail') === 0) {
      var read = detailProgress(st.index, local);
      if (prompt) setStyle(prompt, 'transform', 'translateY(' + (-read * view.promptTravel) + 'px)');
      setText('copy-label', read > 0.7 ? 'Copied!' : 'Copy');
    }

    if (curBubble >= 0) {
      var r = D.recordings[curBubble];
      if (curRec !== curBubble) { fillWords(r.words); curRec = curBubble; }
      var shownWords = reduce ? r.words.length : C.revealCount(r.words.length, slotLocal);
      Array.prototype.forEach.call(btext.children, function (e, k) { e.classList.toggle('is-said', k < shownWords); });
      var pt = toStage(C.positionAt(prep, Math.min(1, r.at / D.total)), vb);
      var half = narrow ? (bubbleW[curBubble] || 2 * BUBBLE_HALF) / 2 : BUBBLE_HALF;
      var left = narrow ? Math.max(GUTTER + half, Math.min(view.stageW - GUTTER - half, pt.x)) : Math.max(pt.x, view.cardsRight + GUTTER + BUBBLE_HALF);
      var tip = Math.max(-(half - 18), Math.min(half - 18, pt.x - left));
      var box = (bubbleH[curBubble] || 0) + TIP;
      var textBottom = narrow ? view.boxes[st.index].bottom - (probe - view.h * 0.55) + GUTTER : GUTTER;
      var floor = narrow && card.phone ? view.phoneTop - 8 : view.stageH - 56;
      setStyle(bubble, 'left', left + 'px'); setStyle(bubble, 'top', C.bubbleY(pt.y, textBottom, floor, box, GUTTER) + 'px');
      setStyle(bubble, '--tip', tip + 'px');
      bubble.classList.add('is-on');
    } else bubble.classList.remove('is-on');

    letter.classList.toggle('is-on', !!card.letter);
    setStyle(hud, 'opacity', st.index === 0 || card.letter ? '0' : '1');
    setText('hud-clock', card.camera === 'follow' ? C.fmtClock(t) : (card.time >= D.total ? 'HOME' : 'BEFORE'));
    live('hud-bar').forEach(function (e) { setStyle(e, 'width', (frac * 100) + '%'); });
    setText('hud-meta', card.camera === 'follow'
      ? C.fmtDistance(frac * D.distance, D.imperial) + ' · ' + C.fmtElevation(pos.ascent, D.imperial) + ' climbed'
      : card.time >= D.total ? C.fmtDistance(D.distance, D.imperial) + ' · ' + C.fmtClock(D.total) + (D.recordings.length ? ' · ' + D.recordings.length + (D.recordings.length === 1 ? ' voice note' : ' voice notes') : '') : '');
  }

  function start() { if (!running && visible && !doc.hidden) { running = true; dirty = true; root.requestAnimationFrame(frame); } }
  function stop() { running = false; }

  function onMotionChange() { reduce = motion.matches; cam = null; dirty = true; }
  if (motion.addEventListener) motion.addEventListener('change', onMotionChange); else if (motion.addListener) motion.addListener(onMotionChange);
  map.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  stage.classList.add('is-live');
  measure();
  root.addEventListener('resize', measure);
  /* Text sizes change when the web fonts arrive, at the same width. */
  function remeasure() { bubbleMeasuredAt = -1; measure(); }
  root.addEventListener('load', remeasure);
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(remeasure);
  doc.addEventListener('visibilitychange', function () { if (doc.hidden) stop(); else start(); });
  if ('IntersectionObserver' in root) {
    /* One observer: the cards run the loop; the close, once in view,
     * sends the back link away (the close has its own link to all twelve). */
    var watch = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.target === cardsEl) visible = e.isIntersecting;
        else if (e.target === close && back) back.classList.toggle('is-away', e.isIntersecting);
      });
      if (visible) start(); else stop();
    });
    watch.observe(cardsEl);
    if (close) watch.observe(close);
  }
  start();
})(this);
