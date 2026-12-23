/* =============================================
   The moon we all walked, small, on the homepage

   Run via:  node js/trail-moon.test.js
   ============================================= */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const C = require('./moon-core.js'), script = read('js/trail-moon.js'), home = read('index.html');
let passed = 0, failed = 0;
const ok = (c, l) => { if (c) { passed++; console.log('  ✓ ' + l); } else { failed++; console.log('  ✗ ' + l); } };
const DAY = 864e5, moon = C.moonAt(Date.UTC(2027, 0, 15));
const nights = (m, n) => Array.from({ length: n }, (_, i) => ({ date: new Date(m.start + (i + 2) * DAY).toISOString().slice(0, 10), walks: 3, km: 10, meditation: 0, talk: 0 }));

// Someone scrolls down to the trail on a day when these notes are in.
async function arrive(o) {
  const loaded = [], jobs = [], drawn = [];
  const node = (tag) => ({ tag, className: '', textContent: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(_, f) { this.click = f; }, getContext: () => ({ drawImage: (im) => drawn.push(im) }) });
  const box = { kids: null, classes: [], classList: { add(c) { box.classes.push(c); } }, replaceChildren(...k) { box.kids = k; } }, link = { parentNode: box }, heard = [];
  const eyes = [];
  const window = { localStorage: { getItem: () => o.unit || null, setItem() {} }, addEventListener: (_, f) => heard.push(f), dispatchEvent: () => heard.forEach((f) => f()), MoonCore: C, IntersectionObserver: 1, matchMedia: () => ({ matches: !!o.still }), Sheet: { brush: () => (job) => { jobs.push(job); return Promise.resolve('picture ' + job.id); } } };
  vm.runInNewContext(read('js/units.js') + script, {
    CustomEvent: function () {}, window, Promise, Array, Math, console: { warn() {} }, Date: { now: () => o.now },
    requestAnimationFrame: (f) => setImmediate(() => f((window.at = (window.at || 0) + 1000))),
    IntersectionObserver: function (f) { this.observe = () => { eyes.push(() => f([{ isIntersecting: true }], this)); }; this.disconnect = () => {}; },
    fetch: () => (o.down ? Promise.reject(new Error('down')) : Promise.resolve({ ok: true, json: () => Promise.resolve({ notes: o.notes }) })),
    document: { querySelector: () => link, createElement: node, head: { appendChild: (s) => { loaded.push(s.src); setImmediate(s.onload); } } },
  });
  const early = loaded.length;
  eyes[0](); await new Promise((r) => setTimeout(r, 15));
  if (eyes[1]) eyes[1]();
  await new Promise((r) => setTimeout(r, 15));
  const say = () => box.kids && box.kids.slice(1).map((k) => k.textContent.replace('\u00a0', ' '));
  return { box, loaded, jobs, drawn, early, say, text: say() };
}

(async function () {
  console.log('\n=== when it hangs ===\n');
  const seen = await arrive({ notes: nights(moon, 5), now: moon.start + 9.5 * DAY });
  ok(seen.early === 0 && seen.loaded.join() === '/js/moon-core.js,/js/sheet.js', 'nothing is loaded until someone is near');
  ok(seen.loaded.concat('/js/moon-worker.js', '/js/moon-paint.js').every((f) => fs.existsSync(path.join(ROOT, f))), 'and what is asked for exists');
  ok(seen.box.classes.join() === 'is-painted' && seen.box.kids[0].tag === 'canvas', 'a moon with a few nights in it is painted');
  ok(seen.text.join('|') === 'The moon we all walked|Wolf Moon, night 10 of 30|15 walks and 50 km so far.|It grows overnight.', 'and says which it is, and whose');
  ok(seen.jobs[0].notes.length === 4 && seen.jobs[1].notes.length === 5 && seen.drawn[0] === 'picture 1' && seen.drawn[seen.drawn.length - 1] === 'picture 2', 'the last walks in come up through the paper');
  seen.box.kids.find((k) => k.className === 'trail-moon-sum').click();
  ok(seen.say()[2] === '15 walks and 31 mi so far.', 'a tap on the distance gives miles');
  ok((await arrive({ notes: nights(moon, 5), now: moon.start + 9.5 * DAY, unit: 'mi' })).text[2] === '15 walks and 31 mi so far.', 'and miles chosen before are miles now');
  const few = await arrive({ notes: nights(moon, 2), now: moon.start + 5 * DAY });
  ok(few.box.kids === null && !few.box.classes.length, 'two nights are not enough: the plain link stays');
  ok((await arrive({ notes: [], now: moon.start })).loaded.length === 0, 'and with no walks nothing is loaded at all');
  ok((await arrive({ down: true, now: moon.start })).box.kids === null, 'nor when the counter cannot be reached');
  const last = C.moonAt(moon.start - DAY), young = await arrive({ notes: nights(last, 6).concat(nights(moon, 1)), now: moon.start + 3 * DAY });
  ok(young.text.join('|') === 'The moon we all walked|Cold Moon 2026|18 walks and 60 km painted it.|The next has just begun.', 'while a new moon is bare paper, the finished one hangs');
  const still = await arrive({ notes: nights(moon, 5), now: moon.start + 9.5 * DAY, still: true });
  ok(still.drawn.join() === 'picture 2', 'with less motion it is simply there');

  console.log('\n=== the page ===\n');
  ok(/class="trail-moon trail-info"><a href="\/moon"/.test(home), 'without the script the link still leads to it');
  ok(/setAttribute\('aria-hidden', 'true'\)/.test(script), 'the words say what the picture shows');
  ok(!/—/.test(script), 'no em dash');

  console.log('\npassed: ' + passed + '\nfailed: ' + failed);
  process.exit(failed ? 1 : 0);
})();
