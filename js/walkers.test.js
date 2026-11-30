/* =============================================
   Walkers page — reading state, the walk's own day, and sounds that fail
   politely

   Run via:  node js/walkers.test.js
   ============================================= */
'use strict';
const W = require('./walkers.js');
let passed = 0, failed = 0; const failures = [];
function ok(c, l) { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; failures.push(l); console.log('  ✗ ' + l); } }

function memStore() { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; }
const throwing = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('QuotaExceeded'); } };

console.log('\n=== reading state ===\n');
const s = memStore();
ok(W.readSet(s).length === 0, 'nothing read yet');
W.addRead(s, 'sarah'); W.addRead(s, 'sarah'); W.addRead(s, 'daniel');
ok(JSON.stringify(W.readSet(s)) === '["sarah","daniel"]', 'each chapter recorded once, in order');
ok(W.readSet(throwing).length === 0, 'blocked storage reads as nothing read');
let threw = false; try { W.addRead(throwing, 'sarah'); } catch (e) { threw = true; }
ok(!threw, 'blocked storage never throws on write');
const junk = memStore(); junk.setItem('pilgrim.walkers.read', '{not json');
ok(W.readSet(junk).length === 0, 'corrupt storage reads as nothing read');

console.log('\n=== the walk\'s own day ===\n');
ok(W.isWalkDay('2027-12-21', new Date(2027, 11, 21, 23, 59)), 'late on the day, it is the day');
ok(!W.isWalkDay('2027-12-21', new Date(2027, 11, 22, 0, 1)), 'just after midnight, it is not');
ok(W.isWalkDay('2027-12-21', new Date(2031, 11, 21, 9, 0)), 'the same day in a later year counts');

console.log('\n=== sounds ===\n');
function button() { return { textContent: 'Play the whisper', dataset: { src: 'x.aac' }, setAttribute(k, v) { this[k] = v; } }; }
function GoodAudio() { this.play = () => Promise.resolve(); this.pause = () => {}; this.addEventListener = () => {}; }
function BadAudio() { this.play = () => Promise.reject(new Error('NotSupportedError')); this.pause = () => {}; this.addEventListener = () => {}; }
(async () => {
  const b1 = button();
  ok(await W.playSound(b1, GoodAudio) === 'playing' && b1.textContent === 'Stop', 'plays, and offers to stop');
  ok(await W.playSound(b1, GoodAudio) === 'stopped' && b1.textContent === 'Play the whisper', 'stops, and restores its label');
  const b2 = button();
  ok(await W.playSound(b2, BadAudio) === 'failed' && /Couldn.t play/.test(b2.textContent), 'a clip that will not play says so');
  const b3 = button();
  await W.playSound(b3, BadAudio);
  await W.playSound(b3, GoodAudio);
  ok(b3.textContent === 'Stop', 'a retry after a failure plays');
  await W.playSound(b3, GoodAudio);
  ok(b3.textContent === 'Play the whisper', 'stopping after a failed attempt restores the original label, not the failure text');
  console.log(`\npassed: ${passed}\nfailed: ${failed}`);
  if (failures.length) { console.log('\nfailures:'); failures.forEach((f) => console.log('  - ' + f)); }
  process.exit(failed ? 1 : 0);
})();
