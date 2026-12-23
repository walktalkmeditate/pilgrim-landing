/* =============================================
   The homepage's painting asks for a line back

   Run via:  node js/home-sheet.test.js
   ============================================= */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let passed = 0, failed = 0;
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; console.log('  ✗ ' + l); } };
const home = read('index.html'), door = read('js/walk-story-draw.js'), script = read('js/home-sheet.js'), css = read('css/walk-story.css');

// One tap on the painting: its size, how far the scene has come, and whether the scripts load.
async function tap(o) {
  const loaded = [], went = [], woke = [];
  let click = null;
  const invite = { hidden: true, addEventListener: (_, f) => { click = f; } };
  const scene = { style: { getPropertyValue: () => o.hold || '' } };
  const sheet = { clientWidth: o.wide || 400, clientHeight: o.tall || 600, querySelector: () => invite, closest: () => scene, getBoundingClientRect: () => ({ left: 100, top: 50, width: 400, height: 600 }) };
  const window = { innerWidth: 1280, innerHeight: 800, HomeSheet: { wake: (at) => woke.push(at) } };
  vm.runInNewContext(door, {
    window, isNaN, parseFloat, Promise, location: { set href(v) { went.push(v); } },
    document: { querySelector: () => sheet, createElement: () => ({}), head: { appendChild: (s) => { loaded.push(s.src); setImmediate(o.offline ? s.onerror : s.onload); } } },
  });
  const before = loaded.length;
  for (let i = 0; i < (o.times || 1); i++) click({ clientX: 300, clientY: 200 });
  await new Promise((r) => setTimeout(r, 20));
  return { invite, before, loaded, went, woke };
}

(async function () {
  console.log('\n=== the invitation ===\n');
  const tapped = await tap({ hold: '0.95' });
  ok(!tapped.invite.hidden && tapped.before === 0, 'it shows itself, and loads nothing until it is touched');
  ok(tapped.loaded.join() === '/js/draw-core.js,/js/sheet.js,/js/home-sheet.js' && tapped.woke[0].x === 50 && tapped.woke[0].y === 25, 'a touch brings the paper, opened from where it was touched');
  ok(tapped.loaded.every((f) => fs.existsSync(path.join(ROOT, f))), 'and every script it asks for exists');
  ok((await tap({ hold: '0.6' })).loaded.length === 0, 'a painting still being painted does not answer');
  ok((await tap({})).woke.length === 1, 'where the story does not scroll scene by scene, it is always finished');
  ok((await tap({ wide: 1200 })).went.join() === '/draw' && (await tap({ tall: 900 })).went.join() === '/draw', 'a sheet that fills the screen goes to the page for drawing');
  ok((await tap({ offline: true })).went.join() === '/draw', 'and so does one whose scripts will not load');
  ok((await tap({ times: 2 })).loaded.length === 3, 'two quick touches load it once');
  ok(/<button type="button" class="ws-invite" tabindex="-1" aria-hidden="true" hidden>/.test(home) && /<a href="\/draw"/.test(home), 'a keyboard and a screen reader have the plain link instead');

  console.log('\n=== the sheet ===\n');
  ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|geolocation/.test(script + door), 'nothing drawn is sent or stored');
  ok((script.match(/umami\.track\([^)]*\)/g) || []).join() === "umami.track('story-draw')", 'only that someone drew is counted, never what');
  ok(/alone: true/.test(script) && /job\.alone/.test(read('js/draw-worker.js')) && /if \(alone\)/.test(read('js/draw-paint.js')), 'the brush leaves the walker to the page');
  const ground = JSON.parse(/GROUND = (\[[^\]]+\])/.exec(script)[1]), at = (n) => +new RegExp(n + ' = (\\d+)').exec(script)[1];
  ok(ground.length === 13 && at('STANDS') >= 500 && at('GOES') < 500 + 30 * (ground.length - 1), 'and the walker never leaves the ground that was measured');
  ok(fs.existsSync(path.join(ROOT, 'assets/moon/walker.webp')), 'the walker is there');
  ok(/touch-action: none/.test(/\.ws-sheet \{[^}]*\}/.exec(css)[0]) && !/touch-action/.test(/\.ws-invite \{[^}]*\}/.exec(css)[0]), 'a swipe scrolls past the painting, and draws only on the paper');
  ok(/prefers-reduced-motion/.test(script), 'less motion is honored');
  ok(!/—/.test(script.replace(/\/\*[\s\S]*?\*\//g, '')), 'no em dash in its words');

  console.log('\n=== taken along ===\n');
  const draw = read('js/draw.js');
  ok(/'\/draw' \+ at/.test(script) && /'\/draw\?send' \+ at/.test(script) && /location\.search === '\?send'/.test(draw) && /C\.open\(location\.hash\.slice\(1\)\)/.test(draw), 'the line goes along to /draw, with the letter open if that was asked');

  console.log('\npassed: ' + passed + '\nfailed: ' + failed);
  process.exit(failed ? 1 : 0);
})();
