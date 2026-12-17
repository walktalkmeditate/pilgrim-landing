/* =============================================
   The walk story — walk with sound, wired

   Run via:  node js/walk-story-sound.test.js

   js/walk-story-sound.js runs here against a fake page, fake players and
   a fake clock. What it must do:
   - load nothing until the reader presses the button;
   - on that press, start both soundscape players inside the gesture
     (iOS lets a player start later only if it first played in one);
   - follow the story's scenes once each has held a moment, crossfading
     between the two players, never starting a third;
   - ring the bell into and out of stillness, and whisper in Traces with
     the energy the wisp wears;
   - fall silent at the last scene, and when the reader leaves;
   - on pilgrimapp.org, hear the players through Web Audio, with CORS.
   ============================================= */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const C = require('./walk-story-core.js');

let passed = 0, failed = 0;
const failures = [];

function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}
function eq(actual, expected, label) {
  ok(actual === expected, label + '  (' + JSON.stringify(actual) + ' vs ' + JSON.stringify(expected) + ')');
}

const src = fs.readFileSync(path.join(__dirname, 'walk-story-sound.js'), 'utf8');
const CDN = 'https://cdn.pilgrimapp.org/audio/';
const idOf = function (id) { return C.SCENES.map(function (s) { return s.id; }).indexOf(id); };

function page(hostname) {
  let now = 0, nextId = 1;
  const timers = new Map();
  const players = [];
  const shots = [];
  const graph = { sources: [], gains: [], buffers: [] };

  function later(fn, ms, every) {
    const id = nextId++;
    timers.set(id, { at: now + ms, fn: fn, every: every ? ms : 0 });
    return id;
  }
  function tick(ms) {
    const until = now + ms;
    for (;;) {
      let next = null;
      timers.forEach(function (t, id) { if (t.at <= until && (!next || t.at < next.t.at)) next = { id: id, t: t }; });
      if (!next) break;
      now = next.t.at;
      if (next.t.every) next.t.at += next.t.every; else timers.delete(next.id);
      next.t.fn();
    }
    now = until;
  }

  function FakeAudio(url) {
    this.src = url || '';
    this.paused = true;
    this.volume = 1;
    this.loop = false;
    this.plays = 0;
    this.on = {};
    this.playedSrcs = [];
    if (url) shots.push(this); else players.push(this);
  }
  FakeAudio.prototype.play = function () {
    this.paused = false;
    this.plays++;
    this.playedSrcs.push(this.src);
    return Promise.resolve();
  };
  FakeAudio.prototype.pause = function () { this.paused = true; };
  FakeAudio.prototype.addEventListener = function (type, fn) { this.on[type] = fn; };

  const listeners = {};
  const labelEl = { textContent: '' };
  const button = {
    attrs: {}, on: {},
    setAttribute: function (k, v) { this.attrs[k] = String(v); },
    getAttribute: function (k) { return this.attrs[k]; },
    addEventListener: function (t, fn) { this.on[t] = fn; },
    querySelector: function (sel) { return sel === '.ws-sound-label' ? labelEl : null; },
    set innerHTML(v) { this.html = v; labelEl.textContent = (/ws-sound-label[^>]*>([^<]*)/.exec(v) || [])[1]; }
  };
  const stage = { children: [], appendChild: function (c) { this.children.push(c); return c; } };
  const root = {
    addEventListener: function (t, fn) { (listeners[t] = listeners[t] || []).push(fn); },
    querySelector: function (sel) {
      if (sel === '.walk-story-stage') return stage;
      if (sel === '.wisp-energy') return { textContent: ' wonder ' };
      return null;
    }
  };
  const docListeners = {};
  const doc = {
    hidden: false,
    querySelector: function (sel) { return sel === '.walk-story' ? root : null; },
    createElement: function () { return button; },
    addEventListener: function (t, fn) { docListeners[t] = fn; }
  };

  function FakeCtx() {
    this.state = 'suspended';
    this.currentTime = 0;
    this.destination = { name: 'speakers' };
    graph.ctx = this;
  }
  FakeCtx.prototype.resume = function () { this.state = 'running'; };
  FakeCtx.prototype.suspend = function () { this.state = 'suspended'; };
  FakeCtx.prototype.createGain = function () {
    const g = { gain: { value: 1, ramps: [], cancelScheduledValues: function () {}, setValueAtTime: function () {},
      linearRampToValueAtTime: function (v, t) { this.ramps.push([v, t]); this.value = v; } },
      connect: function (to) { this.to = to; return to; } };
    graph.gains.push(g);
    return g;
  };
  FakeCtx.prototype.createMediaElementSource = function (el) {
    const s = { el: el, crossOriginAtWiring: el.crossOrigin, connect: function (to) { this.to = to; return to; } };
    graph.sources.push(s);
    return s;
  };
  FakeCtx.prototype.createBufferSource = function () {
    const b = { connect: function (to) { this.to = to; return to; }, start: function () { this.started = true; } };
    graph.buffers.push(b);
    return b;
  };
  FakeCtx.prototype.decodeAudioData = function (b) { return Promise.resolve({ decoded: b }); };

  const fetched = [];
  const win = {
    WalkStoryCore: C,
    Audio: FakeAudio,
    AudioContext: hostname === 'none' ? undefined : FakeCtx,
    location: { hostname: hostname },
    fetch: function (url) { fetched.push(url); return Promise.resolve({ arrayBuffer: function () { return Promise.resolve(url); } }); },
    umami: { track: function (e) { tracked.push(e); } }
  };
  const tracked = [];
  vm.runInNewContext(src, {
    window: win, document: doc, setTimeout: later, clearTimeout: function (id) { timers.delete(id); },
    setInterval: function (fn, ms) { return later(fn, ms, true); }, clearInterval: function (id) { timers.delete(id); },
    Date: { now: function () { return now; } }
  });

  function tell(name, detail) { (listeners['walkstory:' + name] || []).forEach(function (fn) { fn({ detail: detail }); }); }
  return {
    button: button, label: labelEl, players: players, shots: shots, graph: graph, fetched: fetched, tracked: tracked,
    tick: tick, tell: tell, doc: doc, docListeners: docListeners,
    press: function () { button.on.click(); },
    flush: function () { return new Promise(function (r) { setImmediate(r); }); }
  };
}

async function main() {
  console.log('\n=== nothing until it is asked for ===\n');

  const p = page('localhost');
  eq(p.button.getAttribute('aria-pressed'), 'false', 'the button starts off');
  eq(p.button.getAttribute('aria-label'), 'Walk with sound', 'and says what it does, whatever its label shows');
  eq(p.label.textContent, 'walk with sound', 'its label invites');
  p.tell('enter');
  p.tell('scene', { index: idOf('set-out') });
  p.tick(2000);
  p.tell('scene', { index: idOf('wander') });
  p.tick(2000);
  eq(p.players.length + p.shots.length, 0, 'scrolling the story with the sound off makes no player and loads nothing');

  console.log('\n=== the press starts it, inside the gesture ===\n');

  p.press();
  eq(p.players.length, 2, 'the press makes the two soundscape players, and no more');
  ok(p.players.every(function (a) { return a.plays > 0; }), 'and plays both inside the gesture, so either may start later on iOS');
  const birds = CDN + C.bedFile(C.soundFor(idOf('wander')).bed);
  const playing = function () { return p.players.filter(function (a) { return !a.paused && a.src.indexOf('.aac') !== -1; }); };
  ok(playing().length === 1 && playing()[0].src === birds, 'the scene on stage plays its soundscape at once  (' + birds.split('/').pop() + ')');
  ok(playing()[0].loop, 'looped');
  eq(p.label.textContent, C.SOUND.beds[C.soundFor(idOf('wander')).bed], 'the label names what plays');
  eq(p.button.getAttribute('aria-pressed'), 'true', 'and the button reads on');
  p.tick(3000);
  ok(Math.abs(playing()[0].volume - 0.5 * C.soundFor(idOf('wander')).level) < 1e-6, 'it rises to its level and holds there');
  eq(p.tracked.join(), 'story-sound-on', 'turning it on is counted, once');

  console.log('\n=== it follows the story, a beat behind ===\n');

  p.tell('scene', { index: idOf('stillness') });
  p.tick(100);
  p.tell('scene', { index: idOf('honor') });
  p.tick(100);
  p.tell('scene', { index: idOf('stillness') });
  eq(p.shots.length, 0, 'scenes passed in a fling ring nothing yet');
  p.tick(600);
  const bells = p.shots.filter(function (a) { return a.src === CDN + C.SOUND.bell; });
  eq(bells.length, 1, 'held in stillness, the bell rings once as you stop');
  const stream = CDN + C.bedFile(C.soundFor(idOf('stillness')).bed);
  ok(playing().some(function (a) { return a.src === stream; }), 'the day\'s stream comes in under it');
  p.tick(3000);
  eq(playing().length, 1, 'and the dawn\'s birds have faded and stopped');
  ok(Math.abs(playing()[0].volume - 0.5 * C.soundFor(idOf('stillness')).level) < 1e-6, 'the stream holds low in stillness');
  p.tell('scene', { index: idOf('honor') });
  p.tick(600);
  eq(p.shots.filter(function (a) { return a.src === CDN + C.SOUND.bell; }).length, 2, 'the bell rings again as you walk on');
  p.tick(3000);
  ok(Math.abs(playing()[0].volume - 0.5 * C.soundFor(idOf('honor')).level) < 1e-6, 'and the stream rises');
  eq(p.players.length, 2, 'through every change, still two players');

  console.log('\n=== what someone left, heard ===\n');

  p.tell('scene', { index: idOf('traces') });
  p.tick(600);
  p.tick(1300);
  const whispers = p.shots.filter(function (a) { return /whisper\/whisper-wonder-[123]\.aac$/.test(a.src); });
  eq(whispers.length, 1, 'in Traces a whisper plays, of the energy the wisp wears');
  p.tick(3000);
  ok(playing()[0].volume < 0.5 * C.soundFor(idOf('traces')).level, 'the forest steps back while it speaks');
  whispers[0].onended();
  p.tick(3000);
  ok(Math.abs(playing()[0].volume - 0.5 * C.soundFor(idOf('traces')).level) < 1e-6, 'and returns when it ends');
  p.tell('scene', { index: idOf('home') });
  p.tick(600);
  p.tell('scene', { index: idOf('traces') });
  p.tick(3000);
  eq(p.shots.filter(function (a) { return /whisper\//.test(a.src); }).length, 1, 'once a visit');

  console.log('\n=== it ends in silence ===\n');

  p.tell('scene', { index: C.SCENES.length - 1 });
  p.tick(600);
  eq(p.label.textContent, 'silence', 'the last scene says so');
  p.tick(3000);
  eq(playing().length, 0, 'and every player has faded and stopped');
  p.tell('scene', { index: idOf('give') });
  p.tick(3600);
  eq(playing().length, 1, 'back a scene, the crickets return');
  p.tell('leave');
  p.tick(3000);
  eq(playing().length, 0, 'leaving the story, the sound goes with it');
  p.tell('enter');
  p.tick(100);
  eq(playing().length, 1, 'and comes back with the reader');
  p.doc.hidden = true;
  p.docListeners.visibilitychange();
  eq(playing().length, 0, 'a hidden tab goes quiet');
  p.doc.hidden = false;
  p.docListeners.visibilitychange();
  eq(playing().length, 1, 'and picks up where it was');
  p.press();
  eq(p.button.getAttribute('aria-pressed'), 'false', 'a second press turns it off');
  eq(p.label.textContent, 'walk with sound', 'the label invites again');
  p.tick(3000);
  eq(playing().length, 0, 'and it fades to nothing');

  console.log('\n=== on pilgrimapp.org, through Web Audio ===\n');

  const g = page('pilgrimapp.org');
  g.tell('enter');
  g.tell('scene', { index: idOf('wander') });
  g.tick(600);
  eq(g.graph.sources.length, 0, 'no audio graph before the press');
  g.press();
  eq(g.graph.ctx && g.graph.ctx.state, 'running', 'the press starts the audio context inside the gesture');
  eq(g.graph.sources.length, 2, 'both players are heard through the graph');
  ok(g.graph.sources.every(function (s) { return s.crossOriginAtWiring === 'anonymous'; }),
    'each asks the CDN with CORS before it is wired, or Web Audio would hear silence');
  ok(g.graph.sources.every(function (s) { return s.to && s.to.to === g.graph.ctx.destination; }), 'through its own gain, to the speakers');
  const lastRamp = function () {
    const r = g.graph.gains.map(function (x) { return x.gain.ramps; }).filter(function (x) { return x.length; });
    return r.length ? r[0][r[0].length - 1][0] : null;
  };
  ok(Math.abs(lastRamp() - 0.5 * C.soundFor(idOf('wander')).level) < 1e-6, 'the fade is the gain\'s ramp, which iOS honours');
  g.tell('scene', { index: idOf('stillness') });
  g.tick(600);
  await g.flush();
  await g.flush();
  eq(g.fetched.filter(function (u) { return u === CDN + C.SOUND.bell; }).length, 1, 'the bell is fetched as a buffer');
  ok(g.graph.buffers.some(function (b) { return b.started; }), 'and rung through the graph');
  eq(g.shots.length, 0, 'no stray player for it');
}

main().then(function () {
  console.log('\n---');
  if (failed) {
    console.log('FAILED: ' + failed + ' of ' + (passed + failed));
    failures.forEach(function (f) { console.log('  ✗ ' + f); });
    process.exit(1);
  } else {
    console.log('ALL PASS: ' + passed);
  }
});
