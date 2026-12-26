/* /walk — Listen: the page's sounds, synthesized, and silent until the
 * visitor asks. A bell is a few inharmonic partials on a pentatonic note;
 * the falls are filtered noise. No audio file is ever fetched, and no audio
 * context exists before the first press.
 * window.WalkSound → { bell(i, soft), strike(context, i, soft, when), water(want), toggle(), on }
 */
(function () {
  'use strict';

  var PENTA = [523.25, 587.33, 659.25, 783.99, 880];
  // Each partial: a multiple of the note, its loudness, and how long it rings.
  var PARTIALS = [[1, 1, 4.2], [2.76, 0.5, 2.6], [5.4, 0.25, 1.6], [8.93, 0.12, 1.0], [0.5, 0.4, 5.5]];
  var LOUD = { bell: 0.09, soft: 0.05, water: 0.05 };
  var WATER = { seconds: 2, lowpass: 900, fade: 1 };
  var SUSPEND_AFTER_MS = 1200;

  var ctx = null;
  var on = false;
  var waterGain = null;
  var wantWater = false;
  var resting = 0;

  // One bell on any audio context, at any time of its own.
  function strike(c, i, soft, now) {
    var f = PENTA[Math.abs(i | 0) % PENTA.length] / (soft ? 2 : 1), out = c.createGain();
    out.gain.value = soft ? LOUD.soft : LOUD.bell;
    out.connect(c.destination);
    PARTIALS.forEach(function (p) {
      var osc = c.createOscillator(), g = c.createGain();
      osc.frequency.value = f * p[0];
      g.gain.setValueAtTime(p[1], now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + p[2]);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + p[2]);
    });
  }

  function bell(i, soft) {
    if (!on || !ctx) return;
    strike(ctx, i, soft, ctx.currentTime);
  }

  function startWater() {
    var len = ctx.sampleRate * WATER.seconds, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
    var src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = WATER.lowpass;
    waterGain = ctx.createGain();
    waterGain.gain.value = 0;
    src.connect(lp);
    lp.connect(waterGain);
    waterGain.connect(ctx.destination);
    src.start();
  }

  // A fade from where the hiss is now: unanchored, a ramp runs from the
  // last change, however long ago, and lands at once with a click.
  function fadeWater(to) {
    var g = waterGain.gain, now = ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(to, now + WATER.fade);
  }

  // The falls' hiss, wanted while the duck watches falls on a seen hero.
  function water(want) {
    wantWater = !!want;
    if (!on || !ctx) return;
    if (wantWater && !waterGain) startWater();
    if (waterGain) fadeWater(wantWater ? LOUD.water : 0);
  }

  function toggle() {
    on = !on;
    clearTimeout(resting);
    if (on) {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      ctx.resume();
      water(wantWater);
      bell(2);
    } else if (ctx) {
      if (waterGain) fadeWater(0);
      resting = setTimeout(function () { if (!on) ctx.suspend(); }, SUSPEND_AFTER_MS);
    }
    return on;
  }

  window.WalkSound = { bell: bell, strike: strike, water: water, toggle: toggle, get on() { return on; } };
})();
