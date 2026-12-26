/* =============================================
   Where we are today — the trail's view, wired to the page

   Run via:  node js/collective-trail-view.test.js

   js/collective-trail-view.js runs here against a fake page, with the
   real routes, roads and core modules, and fetches that answer from the
   committed assets. Checked:
   - it tells the rest of the page who is walking now: the hero's field
     (pilgrim:walkers, window.PilgrimWalkers) and the footer's heartbeat;
   - the roads are fetched only once the section is near;
   - it says what the core says: today's milestone, place and question,
     the road drawn, a stamp for every road and horizon, today's marked;
   - a stamp turns the map to its road and says so, and today's turns it
     back; the numbers switch to miles and back;
   - a return visit hears how far we've walked since, and sees it inked;
     the lantern's place gives its hour and light; tomorrow's road is named;
   - the streak as its days in their skies: a bar a day, turnings linked,
     the day read by touch, pointer or arrow keys, the last visit marked;
   - with no word from the community, the path is only beginning.
   ============================================= */

'use strict';

var fs = require('fs');
var path = require('path');
var vm = require('vm');

var ROOT = path.join(__dirname, '..');
var read = function (p) { return fs.readFileSync(path.join(ROOT, p), 'utf8'); };
var ROUTES = JSON.parse(read('assets/collective-routes.json'));
var ROADS = JSON.parse(read('assets/trail-roads.json'));
var SKIES = JSON.parse(read('assets/sunpath/sky-days.json'));
var Core = require('./collective-trail.js');
var Routes = require('./collective-routes.js');

var passed = 0, failed = 0, failures = [];
function ok(c, label) { if (c) { passed++; console.log('  ✓ ' + label); } else { failed++; failures.push(label); console.log('  ✗ ' + label); } }
function eq(a, e, label) { ok(a === e, label + '  (' + JSON.stringify(a) + ')'); }

// --- a fake page ---

function classList() {
  var set = {};
  return {
    add: function () { for (var i = 0; i < arguments.length; i++) set[arguments[i]] = true; },
    remove: function () { for (var i = 0; i < arguments.length; i++) delete set[arguments[i]]; },
    toggle: function (c, on) { if (on === undefined ? !set[c] : on) set[c] = true; else delete set[c]; },
    contains: function (c) { return !!set[c]; }
  };
}

function el(tag) {
  var n = {
    tag: tag, children: [], attrs: {}, style: {}, classList: classList(), listeners: {},
    textContent: '', hidden: false, clientWidth: 560, className: '',
    appendChild: function (c) { this.children.push(c); return c; },
    removeChild: function (c) { this.children.splice(this.children.indexOf(c), 1); },
    get firstChild() { return this.children[0] || null; },
    replaceChildren: function () { this.children = []; this.textContent = ''; },
    setAttribute: function (k, v) { this.attrs[k] = String(v); },
    getAttribute: function (k) { return this.attrs[k]; },
    removeAttribute: function (k) { delete this.attrs[k]; },
    addEventListener: function (t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); },
    click: function () { (this.listeners.click || []).forEach(function (f) { f({}); }); },
    fire: function (type, e) { (this.listeners[type] || []).forEach(function (f) { f(e); }); },
    getBoundingClientRect: function () { return { left: 100, right: 160, top: 100, bottom: 112, width: 60, height: 12 }; },
    found: {},
    querySelector: function (sel) { return this.found[sel] || (this.found[sel] = el('span')); }
  };
  Object.defineProperty(n, 'innerHTML', { set: function (h) { this.html = h; }, get: function () { return this.html || ''; } });
  return n;
}

function text(n) { return (n.textContent || '') + n.children.map(text).join(''); }

function page(opts) {
  var ids = {};
  ['trail', 'trail-map-cell', 'trail-map', 'trail-svg', 'trail-labels', 'trail-caption', 'trail-kicker',
    'trail-milestone', 'trail-place', 'trail-question', 'trail-stats', 'trail-walking',
    'trail-band', 'trail-band-strip', 'trail-band-svg', 'trail-band-cursor', 'trail-band-marks', 'trail-band-readout',
    'trail-band-streak', 'trail-band-next', 'trail-band-above',
    'trail-passport', 'trail-sky', 'trail-since', 'trail-tomorrow', 'footer-logo'].forEach(function (id) { ids[id] = el('div'); });
  var section = el('section');
  var observers = [], dispatched = [], asked = [], ticks = [];
  var answers = {
    'https://cdn.pilgrimapp.org/collective/routes.json': null,
    '/assets/collective-routes.json': ROUTES,
    '/assets/trail-roads.json': ROADS,
    '/assets/sunpath/sky-days.json': SKIES,
    'https://walk.pilgrimapp.org/api/now': opts.stats
  };
  var win = {
    document: {
      getElementById: function (id) { return ids[id] || null; },
      querySelector: function (sel) { return sel === '.trail-section' ? section : null; },
      createElement: function (t) { return el(t); },
      createElementNS: function (ns, t) { return el(t); },
      createTextNode: function (t) { return { textContent: t, children: [] }; },
      documentElement: { clientWidth: 1440 }
    },
    fetch: function (url) {
      asked.push(url);
      var body = answers[url];
      if (!body) return Promise.reject(new Error('unreachable ' + url));
      return Promise.resolve({ ok: true, json: function () { return Promise.resolve(JSON.parse(JSON.stringify(body))); } });
    },
    IntersectionObserver: function (fn, o) { observers.push({ fn: fn, margin: o && o.rootMargin, io: this }); this.observe = function () {}; this.disconnect = function () {}; },
    CustomEvent: function (type, init) { this.type = type; this.detail = init && init.detail; },
    heard: {},
    dispatchEvent: function (e) { dispatched.push(e); (this.heard[e.type] || []).forEach(function (f) { f(e); }); },
    addEventListener: function (type, f) { (this.heard[type] = this.heard[type] || []).push(f); },
    requestAnimationFrame: function (f) { f(); },
    innerWidth: 1440, innerHeight: 900,
    localStorage: {
      store: Object.assign({}, opts.stored ? { 'pilgrim-trail-visit': JSON.stringify(opts.stored) } : {}),
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(this.store, k) ? this.store[k] : null; },
      setItem: function (k, v) { this.store[k] = String(v); }
    },
    setInterval: function (f, ms) { ticks.push({ f: f, ms: ms }); return ticks.length; },
    setTimeout: setTimeout, clearTimeout: clearTimeout, Promise: Promise, Date: Date, Math: Math, JSON: JSON, Object: Object, Intl: Intl
  };
  win.window = win;
  vm.createContext(win);
  win.document.hidden = false;
  vm.runInContext(read('js/moon.js'), win);
  vm.runInContext(read('js/collective-routes.js'), win);
  vm.runInContext(read('js/units.js'), win);
  vm.runInContext(read('js/collective-trail.js'), win);
  vm.runInContext(read('js/collective-trail-view.js'), win);
  return { ids: ids, observers: observers, dispatched: dispatched, asked: asked, win: win, ticks: ticks };
}

function settle() { return new Promise(function (r) { setTimeout(r, 20); }); }

var STATS = { total_walks: 494, total_distance_km: 1253.8, total_meditation_min: 529, streak_days: 270,
  estimated_active: 2, last_walk_at: new Date(Date.now() - 5 * 60000).toISOString() };

(async function () {
  console.log('\n=== it tells the page who is walking ===\n');

  var p = page({ stats: STATS });
  await settle();
  var told = p.dispatched.filter(function (e) { return e.type === 'pilgrim:walkers'; });
  ok(told.length === 1 && told[0].detail.active === 2 && told[0].detail.recent === true, 'the hero hears: two walking, one within the hour');
  ok(p.win.PilgrimWalkers && p.win.PilgrimWalkers.active === 2, 'and can read it later from window.PilgrimWalkers');
  ok(p.ids['footer-logo'].classList.contains('heartbeat'), "the footer's logo beats");

  console.log('\n=== the roads wait until the section is near ===\n');

  ok(p.asked.indexOf('/assets/trail-roads.json') === -1, 'not fetched at load');
  var near = p.observers.filter(function (o) { return o.margin; })[0];
  ok(near && /^\d+px/.test(near.margin), 'watched with a margin ahead of the section  (' + (near && near.margin) + ')');
  near.fn([{ isIntersecting: true }], near.io);
  await settle();
  ok(p.asked.indexOf('/assets/trail-roads.json') !== -1, 'fetched once it is near');

  console.log('\n=== it says what the core says ===\n');

  var today = Routes.chooseEntry(new Date(), ROUTES);
  var m = Routes.select(1253.8, new Date(), ROUTES);
  eq(text(p.ids['trail-milestone']), m.label, "today's milestone");
  eq(p.win.PilgrimRoad, today.id, 'and which road shows, for the spiral below it');
  if (today.kind === 'cosmic') {
    eq(p.ids['trail-place'].textContent, today.companyLine, 'and, toward a horizon, who has gone that far');
  } else {
    var at = Core.place(ROADS.roads[today.id], today.km, 1253.8);
    eq(p.ids['trail-place'].textContent, Core.placeLine(ROADS.roads[today.id], at), 'the place the km reach');
    eq(p.ids['trail-question'].textContent, '“' + ROADS.roads[today.id].stages[at.stage].q + '”', "and that stage's question");
  }
  eq(p.ids['trail-kicker'].textContent, today.kind === 'cosmic' ? "Today's horizon" : "Today's road", 'named as today’s');
  ok(p.ids['trail-svg'].children.some(function (c) { return c.attrs.class === 'trail-lantern'; }), 'the lantern is drawn');
  eq(p.ids['trail-stats'].textContent, '494 walks · 1,253 km · 8 hrs stillness', 'the numbers');

  var stamps = p.ids['trail-passport'].children;
  eq(stamps.length, 11, 'a stamp for each of the eight roads and three horizons');
  var todayStamp = stamps.filter(function (b) { return /is-today/.test(b.className); });
  ok(todayStamp.length === 1 && todayStamp[0].getAttribute('aria-pressed') === 'true', "today's is marked, and is the one shown");
  var kms = stamps.slice(0, 8).map(function (b) { return ROUTES.pilgrimages.filter(function (r) { return b.getAttribute('aria-label').indexOf(r.nameEn) === 0; })[0].km; });
  ok(kms.every(function (k, i) { return i === 0 || k >= kms[i - 1]; }), 'the roads from shortest to longest');
  ok(/^Kumano Kodō: walked 34 times/.test(stamps[0].getAttribute('aria-label')), 'each says how often, for a screen reader  (' + stamps[0].getAttribute('aria-label') + ')');

  console.log('\n=== a stamp turns the map ===\n');

  var other = stamps.filter(function (b) { return !/is-today/.test(b.className) && !/trail-stamp--sky/.test(b.className); })[0];
  var otherRoute = ROUTES.pilgrimages.filter(function (r) { return other.getAttribute('aria-label').indexOf(r.nameEn) === 0; })[0];
  other.click();
  eq(p.ids['trail-kicker'].textContent, 'The same km, on another road', 'another road says it is the same km');
  var otherAt = Core.place(ROADS.roads[otherRoute.id], otherRoute.km, 1253.8);
  eq(p.ids['trail-place'].textContent, Core.placeLine(ROADS.roads[otherRoute.id], otherAt), 'and where they reach on it');
  eq(text(p.ids['trail-milestone']), Routes.phraseFor(otherRoute, 1253.8).label, 'its own milestone');
  var pressed = p.ids['trail-passport'].children.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; });
  ok(pressed.length === 1 && pressed[0].getAttribute('aria-label') === other.getAttribute('aria-label'), 'its stamp is the one pressed');

  var moon = p.ids['trail-passport'].children.filter(function (b) { return /^the Moon/.test(b.getAttribute('aria-label')); })[0];
  moon.click();
  eq(p.ids['trail-place'].textContent, 'No one has ever walked it.', 'the Moon: who has walked it');
  ok(/384,400 km apart, to scale\.$/.test(p.ids['trail-caption'].textContent), 'drawn to scale, and saying so');
  ok(p.ids['trail-question'].hidden, 'and asks nothing');

  p.ids['trail-passport'].children.filter(function (b) { return /is-today/.test(b.className); })[0].click();
  eq(p.ids['trail-kicker'].textContent, today.kind === 'cosmic' ? "Today's horizon" : "Today's road", "today's stamp turns it back");

  p.ids['trail-stats'].click();
  eq(p.ids['trail-stats'].textContent, '494 walks · 779 mi · 8 hrs stillness', 'a tap gives miles');
  eq(p.win.localStorage.store['pilgrim-units'], 'mi', 'kept for the next visit');
  p.ids['trail-stats'].click();
  ok(/1,253 km/.test(p.ids['trail-stats'].textContent), 'and another, km again');
  p.win.Units.toggle();
  ok(/779 mi/.test(p.ids['trail-stats'].textContent), 'the unit chosen anywhere else is followed here');
  p.win.Units.toggle();

  console.log('\n=== since you were last here, the sky there, and tomorrow ===\n');

  var stored = JSON.parse(p.win.localStorage.getItem('pilgrim-trail-visit'));
  ok(stored && stored.km === 1253.8 && !('prevKm' in stored), 'a first visit is remembered, with nothing before it');
  ok(p.ids['trail-since'].hidden, 'and says nothing of a last visit');

  var fourDays = Date.now() - 4 * 864e5;
  var again = page({ stats: STATS, stored: { km: 1169.8, at: fourDays } });
  await settle();
  var nearAgain = again.observers.filter(function (o) { return o.margin; })[0];
  nearAgain.fn([{ isIntersecting: true }], nearAgain.io);
  await settle();
  var expectSince = today.kind === 'cosmic'
    ? Core.since(null, today.km, { km: 1169.8, at: fourDays }, 1253.8, Date.now(), Intl.DateTimeFormat().resolvedOptions().timeZone, false)
    : Core.since(ROADS.roads[today.id], today.km, { km: 1169.8, at: fourDays }, 1253.8, Date.now(), Intl.DateTimeFormat().resolvedOptions().timeZone, false);
  eq(again.ids['trail-since'].textContent, expectSince.text, 'coming back, how far we have walked since');
  function seams(pg, state) { return pg.ids['trail-svg'].children.filter(function (c) { return c.attrs.class === 'trail-seam trail-seam--' + state; }); }
  ok(seams(again, 'wet').length > 0 || today.kind === 'cosmic', 'and that stretch is laid on the road in wet lacquer');
  ok(seams(again, 'dried').length === 0, 'with nothing dried on a first return');
  var after = JSON.parse(again.win.localStorage.getItem('pilgrim-trail-visit'));
  ok(after.km === 1253.8 && after.prevKm === 1169.8, 'this visit is stored, keeping the last for a reload');
  again.ids['trail-stats'].click();
  ok(/ mi[,.]/.test(again.ids['trail-since'].textContent), 'in miles, when the numbers are');

  var nineDays = Date.now() - 9 * 864e5;
  var third = page({ stats: STATS, stored: { km: 1169.8, at: fourDays, prevKm: 1100, prevAt: nineDays } });
  await settle();
  var nearThird = third.observers.filter(function (o) { return o.margin; })[0];
  nearThird.fn([{ isIntersecting: true }], nearThird.io);
  await settle();
  var expectThird = Core.since(today.kind === 'cosmic' ? null : ROADS.roads[today.id], today.km, { km: 1169.8, at: fourDays, before: 1100 }, 1253.8, Date.now(), Intl.DateTimeFormat().resolvedOptions().timeZone, false);
  eq(third.ids['trail-since'].textContent, expectThird.text, 'a return after a return: last time\'s stretch, said to have dried');
  if (today.kind !== 'cosmic') {
    var dried = seams(third, 'dried'), wet = seams(third, 'wet');
    ok(dried.length === expectThird.dried.length && wet.length === expectThird.spans.length, 'drawn: the dried stretch, and this one wet  (' + dried.length + ' + ' + wet.length + ')');
    var kids = third.ids['trail-svg'].children;
    ok(kids.indexOf(dried[dried.length - 1]) < kids.indexOf(wet[0]), 'the wet lacquer over the gold');
    ok(dried.every(function (g) { return g.children.some(function (c) { return c.attrs.class === 'trail-seam-gold'; }) && g.children.some(function (c) { return c.tag === 'g' && c.attrs.class === 'trail-seam-dust' && c.children.length > 0; }); }),
      'gold, with dust to settle on it');
    ok(wet.every(function (g) { return !g.children.some(function (c) { return c.attrs.class === 'trail-seam-gold'; }); }), 'and no gold on the wet');
  }
  var storedThird = JSON.parse(third.win.localStorage.getItem('pilgrim-trail-visit'));
  ok(storedThird.prevKm === 1169.8 && storedThird.beforeKm === 1100, 'stored: the last visit, and the one it measured from');

  if (today.kind !== 'cosmic') {
    var road = ROADS.roads[today.id], at2 = Core.place(road, today.km, 1253.8);
    var moonName = p.win.Moon.getMoonPhaseName(p.win.Moon.getMoonPhase(new Date()));
    var sky = Core.sky(Core.lanternWhere(road, at2), Date.now(), moonName);
    eq(p.ids['trail-sky'].textContent, sky.text, 'the hour and the light where the lantern stands');
    ok(/^(day|dawn|dusk|night)$/.test(p.ids.trail.getAttribute('data-sky')), 'and the map takes that light  (' + p.ids.trail.getAttribute('data-sky') + ')');
  }
  ok(p.ticks.some(function (t) { return t.ms === 60000; }), 'its clock moves on each minute');
  eq(p.ids['trail-tomorrow'].textContent, Core.tomorrowLine(Routes.chooseEntry(new Date(Date.now() + 864e5), ROUTES), today), "tomorrow's road");

  console.log('\n=== the streak, in its skies ===\n');

  var bandSvg = p.ids['trail-band-svg'];
  ok(!p.ids['trail-band'].hidden, 'a streak of 270 days shows its band');
  eq(bandSvg.children.length, 270, 'a bar for each day');
  var lastDay = STATS.last_walk_at.slice(0, 10);
  var days = Core.bandDays(270, lastDay, SKIES.days);
  ok(bandSvg.children.every(function (r, i) { return days[i].color ? r.attrs.fill === days[i].color : r.attrs.class === 'trail-band-plain'; }),
    'each in its sky, or plain where there was no photo');
  eq(p.ids['trail-band-streak'].textContent, '270 days, the path unbroken', 'the streak, said under it');
  var marks = Core.bandTurnings(days, new Date().toISOString().slice(0, 10));
  eq(p.ids['trail-band-marks'].children.filter(function (c) { return c.tag === 'a'; }).map(function (c) { return c.href; }).join(' '),
    marks.inBand.map(function (m) { return m.href; }).join(' '), 'the turnings on it link to their pages');
  ok(!marks.next || text(p.ids['trail-band-next']).indexOf(marks.next.name) === 0, 'and the next is named, past the end  (' + text(p.ids['trail-band-next']) + ')');

  var strip = p.ids['trail-band-strip'];
  strip.getBoundingClientRect = function () { return { left: 0, width: 270, right: 270, top: 0, bottom: 18, height: 18 }; };
  strip.fire('pointerdown', { clientX: 200.5, pointerId: 1 });
  eq(p.ids['trail-band-readout'].textContent, Core.bandReadout(days[200]), 'a touch reads its day');
  eq(strip.getAttribute('aria-valuetext'), Core.bandReadout(days[200]), 'and a screen reader hears it');
  strip.fire('keydown', { key: 'ArrowLeft', preventDefault: function () {} });
  eq(strip.getAttribute('aria-valuenow'), '200', 'the arrow keys step a day');
  strip.fire('keydown', { key: 'Home', preventDefault: function () {} });
  eq(p.ids['trail-band-readout'].textContent, Core.bandReadout(days[0]), 'Home goes to the first day');
  ok(p.ids['trail-band-above'].children.length === 0, 'a first visit marks no last one');
  ok(again.ids['trail-band-above'].children.some(function (c) { return c.textContent === 'you were here'; }), 'a return marks the day you were last here, above the band');

  var short = page({ stats: Object.assign({}, STATS, { streak_days: 1 }) });
  await settle();
  ok(short.ids['trail-band'].hidden, 'a streak of one day shows no band');

  console.log('\n=== no word from the community ===\n');

  var quiet = page({ stats: null });
  await settle();
  eq(quiet.ids['trail-milestone'].textContent, 'The path is beginning.', 'the path is beginning');
  ok(quiet.dispatched.length === 0, 'and the hero hears nothing, so lights no lantern');

  console.log('\n' + passed + ' passed, ' + failed + ' failed');
  if (failed) {
    console.log('\nFailures:');
    failures.forEach(function (f) { console.log('  - ' + f); });
    process.exit(1);
  }
})();
