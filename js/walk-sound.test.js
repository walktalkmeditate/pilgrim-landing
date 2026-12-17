/* =============================================
   /walk — Listen: bells synthesized on request, never a file, never unasked

   Run via:  node js/walk-sound.test.js
   ============================================= */
'use strict';
const fs = require('fs');
const path = require('path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let passed = 0, failed = 0;
const failures = [];
function ok(cond, label) {
  if (cond) { passed++; console.log('  ✓ ' + label); }
  else { failed++; failures.push(label); console.log('  ✗ ' + label); }
}

const sound = read('js/walk-sound.js');
const html = read('walk.html');
const opening = read('js/walk-opening.js');
const css = read('css/walk.css');

ok(/window\.WalkSound = /.test(sound), 'one module makes the page\'s sounds');
ok(/var on = false/.test(sound), 'off until asked');
ok(/new \(window\.AudioContext \|\| window\.webkitAudioContext\)/.test(sound) && sound.indexOf('new (window.AudioContext') > sound.indexOf('function toggle('), 'no audio context exists until the visitor presses Listen');
ok(!/\.(mp3|ogg|wav|m4a)\b|new Audio\(/.test(sound), 'every sound is synthesized; no file is fetched');
ok(/if \(!on \|\| !ctx\) return;/.test(sound), 'a bell asked for while off is silent');
ok(/ctx\.suspend\(\)/.test(sound), 'turned off, the audio stops rather than idling');
ok(/<button type="button" class="walk-listen" id="walk-listen" aria-pressed="false" hidden>Listen<\/button>/.test(html), 'Listen is a real button that says whether it is on, hidden until it can sound (review)');
ok(/if \(!button \|\| !window\.WalkSound\) return;\s*button\.hidden = false;/.test(opening), 'shown only once the sounds have loaded, so it never sits there dead (review)');
ok(/setAttribute\('aria-pressed', String\(/.test(opening) && !/textContent = on \?/.test(opening), 'pressing it says so, and its name stays the same');
ok(html.indexOf('src="js/walk-sound.js"') > 0 && html.indexOf('src="js/walk-sound.js"') < html.indexOf('src="js/walk-opening.js"'), 'loaded before the opening');
ok(/\.walk-listen:focus-visible \{[^}]*outline: 2px solid/.test(css), 'its focus ring shows');
ok(/\.walk-listen \{[^}]*min-height: 44px/.test(css), 'and it is big enough to touch');
ok(/WalkSound\.water\(/.test(opening), 'by the falls it adds the water, while the hero is seen');

// The falls' hiss, heard through a pretend audio context that keeps every
// change asked of a gain. A fade that does not start from where the gain is,
// now, ramps from the last change instead, however long ago: a click.
{
  const vm = require('vm');
  const log = [];
  let ctx = null;
  const param = () => ({
    value: 0,
    setValueAtTime(v, t) { this.value = v; log.push({ p: this, op: 'set', t }); },
    linearRampToValueAtTime(v, t) { log.push({ p: this, op: 'ramp', t }); },
    exponentialRampToValueAtTime() {},
    cancelScheduledValues(t) { log.push({ p: this, op: 'cancel', t }); }
  });
  const node = (extra) => Object.assign({ connect() {}, start() {}, stop() {} }, extra);
  function Ctx() {
    ctx = this;
    this.currentTime = 0;
    this.sampleRate = 100;
    this.destination = {};
  }
  Ctx.prototype.createGain = () => node({ gain: param() });
  Ctx.prototype.createOscillator = () => node({ frequency: { value: 0 } });
  Ctx.prototype.createBiquadFilter = () => node({ frequency: { value: 0 } });
  Ctx.prototype.createBufferSource = () => node({});
  Ctx.prototype.createBuffer = (ch, len) => { const d = new Float32Array(len); return { getChannelData: () => d }; };
  Ctx.prototype.resume = () => {};
  Ctx.prototype.suspend = () => {};
  const win = { AudioContext: Ctx };
  vm.runInNewContext(sound, { window: win, Math, setTimeout: () => 0, clearTimeout: () => {} });
  const S = win.WalkSound;
  S.water(true);
  S.toggle();
  ctx.currentTime = 30;
  S.water(false);
  ctx.currentTime = 64;
  S.water(true);
  ctx.currentTime = 90;
  S.toggle();
  const ramps = log.filter((e) => e.op === 'ramp');
  const anchored = ramps.filter((r) => {
    const before = log.slice(0, log.indexOf(r)).filter((e) => e.p === r.p);
    const last = before[before.length - 1];
    return last && last.op === 'set' && last.t === r.t - 1;
  });
  ok(ramps.length === 4 && anchored.length === 4, 'every fade of the falls starts from where the hiss is, now, so it never clicks in or out (review): ' + anchored.length + ' of ' + ramps.length);
}

console.log('\n' + passed + ' passed, ' + failed + ' failed');
if (failed) { console.log('\nFailures:\n  ' + failures.join('\n  ')); process.exit(1); }
