/* Walk with sound — the story plays the hours it walks through, from the
 * app's own recordings. Loaded by index.html only, after
 * js/walk-story.js; the scenes' sounds are WalkStoryCore.SOUND.
 *
 * Nothing loads until the reader asks. The button is made here and shown
 * only while the story is pinned; its first press starts the audio
 * inside that gesture, as iOS requires, and unlocks both soundscape
 * players for the crossfades that follow. The story tells which scene it
 * shows, and when the reader enters and leaves it (walkstory:*); the
 * sound follows once a scene has held for a moment, so a fling through
 * five scenes starts no five soundscapes.
 */

(function () {
  'use strict';

  var C = window.WalkStoryCore;
  var root = document.querySelector('.walk-story');
  var stage = root && root.querySelector('.walk-story-stage');
  if (!C || !stage || typeof window.Audio !== 'function') return;

  var CDN = 'https://cdn.pilgrimapp.org/audio/';
  var BED_VOLUME = 0.5;
  var BELL_VOLUME = 0.45;
  var WHISPER_VOLUME = 0.85;
  var WHISPER_DUCK = 0.35;
  var FADE_S = 2.4;
  var SETTLE_MS = 450;
  var WHISPER_AFTER_MS = 1200;
  // 10ms of silence: playing it inside the press is what lets a player
  // start again later, outside any gesture, on iOS.
  var SILENT = 'data:audio/wav;base64,UklGRnQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';

  // The CDN answers pilgrimapp.org with CORS, and Web Audio hears a
  // player only through CORS; iOS ignores a player's own volume, so the
  // fades need the graph there. Anywhere else (a local server) the
  // players fade by their own volume.
  var Ctx = window.AudioContext || window.webkitAudioContext;
  var graphed = !!Ctx && /(^|\.)pilgrimapp\.org$/.test(window.location.hostname);

  var ctx = null;
  var players = [];
  var buffers = {};
  var on = false, inView = false, unavailable = false;
  var scene = -1, pending = -1, settleTimer = 0;
  var duck = 1, whispered = false;

  var button = document.createElement('button');
  button.type = 'button';
  button.className = 'walk-story-sound';
  button.setAttribute('aria-pressed', 'false');
  button.setAttribute('aria-label', 'Walk with sound');
  button.innerHTML =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false">' +
    '<circle cx="8" cy="12" r="1.6" fill="currentColor" stroke="none"/>' +
    '<path class="ws-sound-arc" d="M12 8.5 Q14.5 12 12 15.5"/>' +
    '<path class="ws-sound-arc" d="M15.5 6 Q19.5 12 15.5 18"/></svg>' +
    '<span class="ws-sound-label" aria-hidden="true">walk with sound</span>';
  stage.appendChild(button);
  var label = button.querySelector('.ws-sound-label');

  function makePlayer() {
    var el = new window.Audio();
    el.preload = 'auto';
    if (graphed) el.crossOrigin = 'anonymous';
    var p = { el: el, gain: null, bed: null, level: 0, timer: 0, stop: 0 };
    if (graphed) {
      p.gain = ctx.createGain();
      p.gain.gain.value = 0;
      ctx.createMediaElementSource(el).connect(p.gain);
      p.gain.connect(ctx.destination);
    } else {
      el.volume = 0;
    }
    el.addEventListener('error', function () {
      if (p.bed) fail();
    });
    return p;
  }

  function unlock(p) {
    p.el.src = SILENT;
    var played = p.el.play();
    if (played && played.catch) played.catch(function () {});
  }

  function play(p) {
    if (!p.el.paused) return;
    var played = p.el.play();
    if (played && played.catch) played.catch(function () {});
  }

  // Each player eases to its level; one that reaches silence is paused,
  // so a faded soundscape stops downloading and drawing power.
  function ramp(p, to, seconds) {
    p.level = to;
    clearTimeout(p.stop);
    if (p.gain) {
      var g = p.gain.gain, now = ctx.currentTime;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      g.linearRampToValueAtTime(to, now + seconds);
    } else {
      clearInterval(p.timer);
      var from = p.el.volume, t0 = Date.now();
      p.timer = setInterval(function () {
        var k = Math.min(1, (Date.now() - t0) / (seconds * 1000));
        p.el.volume = from + (to - from) * k;
        if (k >= 1) clearInterval(p.timer);
      }, 50);
    }
    if (to === 0) {
      p.stop = setTimeout(function () { if (p.level === 0) p.el.pause(); }, seconds * 1000 + 100);
    }
  }

  // The scene's soundscape rises in one player while the other fades.
  function apply() {
    var want = on && inView ? C.soundFor(scene) : { bed: null, level: 0 };
    var keep = null;
    players.forEach(function (p) { if (want.bed && p.bed === want.bed) keep = p; });
    if (want.bed && !keep && players.length) {
      keep = players[0].level <= players[1].level ? players[0] : players[1];
      keep.bed = want.bed;
      keep.el.loop = true;
      keep.el.src = CDN + C.bedFile(want.bed);
      if (keep.gain) keep.gain.gain.value = 0; else keep.el.volume = 0;
    }
    players.forEach(function (p) {
      if (p === keep) {
        play(p);
        ramp(p, want.level * BED_VOLUME * duck, FADE_S);
      } else if (p.level > 0 || !p.el.paused) {
        ramp(p, 0, FADE_S);
      }
    });
    label.textContent = unavailable ? 'sound unavailable'
      : !on ? 'walk with sound'
      : want.bed ? C.SOUND.beds[want.bed] : 'silence';
  }

  function buffer(path) {
    if (!buffers[path]) {
      buffers[path] = window.fetch(CDN + path)
        .then(function (r) { return r.arrayBuffer(); })
        .then(function (b) { return ctx.decodeAudioData(b); });
    }
    return buffers[path];
  }

  function oneShot(path, volume, done) {
    var finish = function () { if (done) done(); };
    if (graphed) {
      buffer(path).then(function (b) {
        var src = ctx.createBufferSource();
        var g = ctx.createGain();
        g.gain.value = volume;
        src.buffer = b;
        src.connect(g);
        g.connect(ctx.destination);
        src.onended = finish;
        src.start();
      }).catch(finish);
    } else {
      var a = new window.Audio(CDN + path);
      a.volume = volume;
      a.onended = finish;
      var played = a.play();
      if (played && played.catch) played.catch(finish);
    }
  }

  // Where the story passes what someone left, the walker hears it: one
  // of the whispers of the energy the wisp is wearing, once a visit.
  function maybeWhisper() {
    if (whispered || !on || !inView || !C.SCENES[scene] || C.SCENES[scene].id !== C.SOUND.whisperScene) return;
    var at = scene;
    setTimeout(function () {
      if (whispered || !on || !inView || scene !== at) return;
      var energyEl = root.querySelector('.wisp-energy');
      var file = C.whisperFile(energyEl ? energyEl.textContent.trim() : '', 1 + Math.floor(Math.random() * C.SOUND.whispersPerEnergy));
      if (!file) return;
      whispered = true;
      duck = WHISPER_DUCK;
      apply();
      oneShot(file, WHISPER_VOLUME, function () { duck = 1; apply(); });
    }, WHISPER_AFTER_MS);
  }

  function settle() {
    var from = scene;
    scene = pending;
    if (on && inView && C.bellRings(from, scene)) oneShot(C.SOUND.bell, BELL_VOLUME);
    apply();
    maybeWhisper();
  }

  function fail() {
    unavailable = true;
    stop();
  }

  function start() {
    if (graphed && !ctx) {
      try { ctx = new Ctx(); } catch (e) { graphed = false; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    if (!players.length) {
      players = [makePlayer(), makePlayer()];
      players.forEach(unlock);
    }
    on = true;
    unavailable = false;
    button.setAttribute('aria-pressed', 'true');
    if (scene === -1) scene = pending;
    apply();
    if (window.umami) window.umami.track('story-sound-on');
  }

  function stop() {
    on = false;
    button.setAttribute('aria-pressed', 'false');
    apply();
  }

  button.addEventListener('click', function () {
    if (on) stop(); else start();
  });

  root.addEventListener('walkstory:scene', function (e) {
    pending = e.detail.index;
    clearTimeout(settleTimer);
    settleTimer = setTimeout(settle, SETTLE_MS);
  });
  root.addEventListener('walkstory:enter', function () {
    inView = true;
    apply();
  });
  root.addEventListener('walkstory:leave', function () {
    inView = false;
    apply();
  });

  // A hidden tab goes quiet and comes back where it was.
  document.addEventListener('visibilitychange', function () {
    if (!on) return;
    if (document.hidden) {
      players.forEach(function (p) { p.el.pause(); });
      if (ctx) ctx.suspend();
    } else {
      if (ctx) ctx.resume();
      players.forEach(function (p) { if (p.level > 0) play(p); });
    }
  });
})();
