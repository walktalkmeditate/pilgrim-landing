import { renderChapterBody } from './chapter.mjs';
import { buildCards, replyLineRange, parseScreen, defaultSummary } from './story-cards.mjs';
import { renderScreens, journeyQuote } from './screens/index.mjs';
import { phoneFrame } from './screens/phone.mjs';
import { projector } from './basemap.mjs';
import { inkPath } from './ink-line.mjs';
import { assemblePrompt, promptIngredients, STYLE_META } from './prompt.mjs';
import { promptInputFromWalk } from './prompt-input.mjs';
import { NUMBERS, localTime, localDate, localClock } from './walk-schema.mjs';
import { turningForDate } from './turnings.mjs';
import { sealSvg, headFor, storeUrls, replyParagraphs } from './template.mjs';
import { htmlText, htmlAttr } from '../sunpath/escape.mjs';
import { ENERGIES } from './screens/options.mjs';
import { WISP_PATHS } from './wisp.mjs';
import { weatherMarkup } from './weather.mjs';
import { createRequire } from 'node:module';
const Core = createRequire(import.meta.url)('../../js/walkers-story-core.js');

const spelled = (n) => NUMBERS[n][0].toUpperCase() + NUMBERS[n].slice(1);
const MONTH = (walk) => new Intl.DateTimeFormat(walk.locale, { timeZone: walk.place.timeZone, month: 'long' }).format(new Date(walk.start));
const OBJ = { she: 'her', he: 'him', they: 'them' };
const r1 = (v) => Math.round(v * 10) / 10;
const KIND_ORDER = { rec: 0, med: 1, whisper: 2, cairn: 3, wp: 4, photo: 5, seek: 6 };
const HEX = /^#[0-9a-f]{6}$/i;

function energyColor(slug, name) {
  const found = ENERGIES.find(([n]) => n.toLowerCase() === String(name).toLowerCase());
  if (!found) throw new Error(`${slug}: whisper energy "${name}" is not one of ${ENERGIES.map(([n]) => n.toLowerCase()).join(', ')}`);
  return found[1];
}

function pinMarkup(e) {
  const at = `transform="translate(${e.x} ${e.y})"`;
  if (e.kind === 'rec') return `<g class="s-pin s-pin--rec" ${at}><circle class="s-pin-pulse" r="16"/><circle class="s-pin-r" r="16"/><path d="M-3.5 -7v6a3.5 3.5 0 0 0 7 0v-6a3.5 3.5 0 0 0-7 0M-6.5 -1a6.5 6.5 0 0 0 13 0M0 5.5v3"/></g>`;
  if (e.kind === 'med') return `<g class="s-pin s-pin--med" ${at}><circle class="s-breathe" r="24"/><circle class="s-breathe s-breathe--late" r="24"/><circle class="s-med-dot" r="5"/></g>`;
  if (e.kind === 'whisper') return `<g class="s-pin s-pin--whisper" style="--en:${htmlAttr(e.color)}" ${at}><circle class="s-pin-r" r="18"/><use class="s-wisp" href="#s-wisp" x="-14" y="-14" width="28" height="28"/></g>`;
  if (e.kind === 'cairn') return `<g class="s-pin s-pin--cairn" ${at}><circle class="s-pin-r" r="21"/><image href="/assets/traces/cairn-${e.tier}.svg" x="-17" y="-17" width="34" height="34"/></g>`;
  if (e.kind === 'wp') return `<g class="s-pin s-pin--wp" ${at}><circle class="s-wp-dot" r="6"/><rect class="s-wp-tag" x="12" y="-13" width="${Math.round(e.label.length * 8.4 + 20)}" height="26" rx="9"/><text class="s-wp-label" x="22" y="5">${htmlText(e.label)}</text></g>`;
  if (e.kind === 'seek') {
    const tag = e.label ? `<rect class="s-wp-tag" x="28" y="-13" width="${Math.round(e.label.length * 8.4 + 20)}" height="26" rx="9"/><text class="s-wp-label" x="38" y="5">${htmlText(e.label)}</text>` : '';
    return `<g class="s-pin s-pin--seek" ${at}><circle class="s-pin-r" r="21"/><image href="/assets/walkers/seek-clearing.svg" x="-17" y="-17" width="34" height="34"/>${tag}</g>`;
  }
  return `<g class="s-pin s-pin--photo" ${at}><rect class="s-photo-frame" x="-15" y="-12" width="30" height="24" rx="3" style="fill:${htmlAttr(e.color)}"/><path class="s-photo-hill" d="M-15 8l8-9 6 6 5-6 11 9"/></g>`;
}

function baseSvg(bm, P) {
  const g = (cls, list) => list.map((d) => `<path class="${cls}" d="${htmlAttr(d)}"/>`).join('');
  return g('bm-water', bm.water) + g('bm-river', bm.river) + g('bm-stream', bm.stream || []) + g('bm-res', bm.res) + g('bm-major', bm.major) + g('bm-foot', bm.foot);
}

// Place names are drawn on the stage map only, not in #s-base, so the
// phone's mini-map and the summary vignette that reuse the base carry none.
function labelSvg(bm, P) {
  return bm.labels.map((l) => { const [x, y] = P(l.lat, l.lon); return `<text class="bm-lb bm-lb--${l.kind}" x="${Math.round(x)}" y="${Math.round(y)}">${htmlText(l.text)}</text>`; }).join('');
}

// The Honor delay comes from screens.json (Ruling N).
export function honorAfter(screens = {}) {
  return screens.honor && Number.isInteger(screens.honor.after) ? screens.honor.after : 0;
}

/* A chapter walked on a solstice or equinox links to that turning's Sun Path
 * page, which links back to it. */
function turningLink({ start, place }) {
  const turning = turningForDate(localDate(start, place.timeZone), place.timeZone);
  return turning ? `<p class="w-turning"><a href="/sunpath/${htmlAttr(turning.key)}" data-umami-event="walker-turning">Walked on the ${htmlText(turning.name)} →</a></p>` : '';
}

export function renderStoryPage({ walk, sourceHtml, replyText, prev, next, datePublished, basemap, screens = {} }) {
  const { slug, name, sentence, light, place, start, care } = walk;
  if (!basemap) throw new Error(`${slug}: walkers/_src/${slug}/basemap.json is missing; run node scripts/walkers/basemap.mjs ${slug}`);
  const P = projector(basemap.origin);
  const route = walk.route.map((p) => { const [x, y] = P(p.lat, p.lon); return [r1(x), r1(y), p.alt]; });
  const routeD = 'M' + route.map(([x, y]) => `${x} ${y}`).join('L');
  const total = walk.durations.walk + walk.durations.talk + walk.durations.meditate;
  const imperial = walk.locale === 'en-US';
  const body = renderChapterBody(sourceHtml, walk);
  const cards = buildCards(body.sections, walk);
  const input = promptInputFromWalk(walk);
  const prompt = assemblePrompt(input, walk.prompt.custom ? { custom: walk.prompt.custom } : walk.prompt.style);
  const ctx = { walk, screens, prompt, imperial, journeyQuote: journeyQuote(walk) };
  const [hh, mm] = localTime(start, place.timeZone).split(':').map(Number);
  const startMinutes = hh * 60 + mm;
  const h24 = new Intl.DateTimeFormat(walk.locale, { hour: 'numeric' }).resolvedOptions().hourCycle === 'h23';
  const seal = sealSvg(walk, { size: 220 });
  const styleTitle = walk.prompt.custom ? walk.prompt.custom.title : STYLE_META[walk.prompt.style].title;

  const prep = Core.prepare(route);
  const at = (sec) => { const p = Core.positionAt(prep, sec / total); return [p.x, p.y]; };
  const segments = (list, cls) => list.map((m) => { const pts = []; for (let s = 0; s <= 8; s++) pts.push(at(m.at + m.seconds * s / 8).map(r1).join(' ')); return `<path class="${cls}" d="M${pts.join('L')}"/>`; }).join('');
  const talks = segments(walk.recordings, 's-talk');
  const meds = segments(walk.meditations, 's-med');
  const photoAt = (p) => { const [h, m] = p.time.split(':').map(Number); const sec = (h * 60 + m - startMinutes) * 60; return Math.min(total, Math.max(0, sec < -43200 ? sec + 86400 : sec)); };
  const seekArrivals = walk.seek ? walk.seek.arrivals : [];
  const raw = [
    ...walk.recordings.map((r, i) => ({ kind: 'rec', at: r.at, i })),
    ...walk.meditations.map((m, i) => ({ kind: 'med', at: m.at, i })),
    ...walk.whispers.map((w, i) => ({ kind: 'whisper', at: w.at, i, color: energyColor(slug, w.energy) })),
    ...(walk.cairn ? [{ kind: 'cairn', at: walk.cairn.at, i: 0, tier: walk.cairn.action === 'added' ? 'medium' : 'small' }] : []),
    ...seekArrivals.map((arrival, i) => ({ kind: 'seek', at: arrival, i, label: (walk.waypoints.find((w) => w.at === arrival) || {}).label })),
    ...walk.waypoints.map((w, i) => ({ kind: 'wp', at: w.at, i, label: w.label })).filter((w) => !seekArrivals.includes(w.at)),
    ...walk.photos.map((p, i) => ({ kind: 'photo', at: photoAt(p), i, color: HEX.test(p.dominantColor) ? p.dominantColor : '#8A8175' }))
  ];
  const events = raw.sort((a, b) => a.at - b.at || KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.i - b.i)
    .map((e) => { const [x, y] = at(e.at).map(r1); return { ...e, x, y }; });
  const pins = events.map(pinMarkup).join('');
  const endSummary = parseScreen(defaultSummary(walk), slug);
  const honorLight = walk.honor ? { pace: Core.lightPace(total, honorAfter(screens)) } : null;

  const range = replyLineRange(replyText, sourceHtml);
  const letter = String(replyText).trim().split('\n').map((l, i) => (range && i >= range.first && i <= range.last ? `<mark>${htmlText(l)}</mark>` : htmlText(l))).join('<br>');

  const xs = route.map((p) => p[0]), ys = route.map((p) => p[1]);
  const plateScale = Core.lineScale((Math.max(...xs) - Math.min(...xs) + 1200) / 1440);
  const vb = `${Math.min(...xs) - 600} ${Math.min(...ys) - 400} ${Math.max(...xs) - Math.min(...xs) + 1200} ${Math.max(...ys) - Math.min(...ys) + 800}`;

  let lastSection = null;
  const cardHtml = cards.map((c, i) => {
    const sectionKey = c.kind + (c.at || '');
    const k = sectionKey !== lastSection && c.kind === 'moment' ? `<p class="s-k">${htmlText(c.at === 'Before' ? 'BEFORE' : c.at === 'Home' ? 'HOME' : c.at)}</p>` : '';
    lastSection = sectionKey;
    return `<section class="s-card" data-card="${i + 1}"><div class="s-c">${k}${c.html}</div></section>`;
  }).join('\n');
  const data = {
    slug, imperial, total, startMinutes, ...(h24 ? { h24 } : {}), ...(screens.home ? { homeMinutes: screens.home.clock.split(':').reduce((h, m) => h * 60 + Number(m), 0) } : {}), distance: walk.distance, steps: walk.steps, route,
    start: route[0].slice(0, 2),
    ...(honorLight ? { light: honorLight } : {}),
    meditations: walk.meditations.map((m) => ({ at: m.at, seconds: m.seconds })),
    events: events.map(({ kind, at: t, i }) => ({ kind, at: t, i })),
    recordings: walk.recordings.map((r) => ({ at: r.at, seconds: r.seconds, words: r.text.split(' ') })),
    cards: [{ time: 0, camera: 'overview', screen: null, recs: [], end: false, letter: false, ghost: true, phone: false }]
      .concat(cards.map((c) => ({ time: c.time, camera: c.camera, screen: c.screen && c.screen.id !== 'none' ? c.screen.key : null, recs: c.recs, end: c.end, after: c.end && c.screen && c.screen.id === 'active' ? endSummary.key : null, letter: false, ghost: c.kind === 'portrait', phone: !!(c.screen && c.screen.id !== 'none') })))
      .concat([{ time: total, camera: 'overview', screen: null, recs: [], end: false, letter: true, ghost: false, phone: false }])
  };
  const { appStore, googlePlay } = storeUrls();
  const store = `data-umami-event-placement="walker-${htmlAttr(slug)}"`;
  const turn = (x, dir) => (x ? `<a class="s-tc" href="/walkers/${htmlAttr(x.slug)}" data-umami-event="walker-${dir}" data-umami-event-walker="${htmlAttr(slug)}"><span class="s-tc-d">${dir === 'prev' ? '← ' : ''}${htmlText(x.month.toUpperCase())}${dir === 'next' ? ' →' : ''}</span><svg viewBox="0 0 220 70" aria-hidden="true"><path d="${htmlAttr(x.ink)}"/></svg><span class="s-tc-t">${htmlText(x.sentence)}</span></a>` : '');
  const stage = walk.honor && walk.honor.stageLabel ? ` · ${htmlText(walk.honor.stageLabel)}` : '';
  const meta = `<b>${htmlText(place.name)}</b> · ${htmlText(new Intl.DateTimeFormat(walk.locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: place.timeZone }).format(new Date(start)))}, ${htmlText(localClock(start, place.timeZone))}${stage}`;

  const wispSymbol = walk.whispers.length ? `<symbol id="s-wisp" viewBox="0 0 150 150">${WISP_PATHS.map((d) => `<path fill="currentColor" d="${d}"/>`).join('')}</symbol>` : '';
  return `<!DOCTYPE html>\n<html lang="en">\n<head>\n${headFor(walk, datePublished, ['/css/styles.css', '/css/walkers-base.css', '/css/walkers-story.css'])}\n</head>
<body class="walker walker-story walker-story--${htmlAttr(light)}" data-walker-name="${htmlAttr(name)}">
<a href="/walkers" class="walkers-back">&larr; Twelve Walkers</a>
<div class="s-stage" aria-hidden="true">
<svg class="s-map" viewBox="${vb}" preserveAspectRatio="xMidYMid meet"${plateScale > 1 ? ` style="--z:${plateScale};--f:${Core.lineFade(plateScale)}"` : ''}><defs><g id="s-base">${baseSvg(basemap, P)}</g>${wispSymbol}</defs><use href="#s-base"/><path class="s-ghost-halo" d="${routeD}"/><g class="s-labels">${labelSvg(basemap, P)}</g><path class="s-ghost" d="${routeD}"/><g id="s-walked"><path class="s-walk" d="${routeD}" pathLength="1000"/><g class="s-talks">${talks}</g><g class="s-meds">${meds}</g></g><g class="s-pins">${pins}</g>${honorLight ? `<circle class="s-light" r="15" cx="${route[0][0]}" cy="${route[0][1]}"/>` : ''}<circle class="s-puck-h" r="22" cx="${route[0][0]}" cy="${route[0][1]}"/><circle class="s-puck" r="9" cx="${route[0][0]}" cy="${route[0][1]}"/></svg>
${weatherMarkup(walk)}<div class="s-vignette"></div>
<div class="s-bubble"><small>VOICE NOTE</small><span class="s-btext"></span></div>
<div class="s-letter"><p class="s-letter-fr">WHAT CLAUDE WROTE BACK · ${htmlText(styleTitle.toUpperCase())}</p><p>${letter}</p></div>
<div class="s-hud"><span class="s-clk" data-live="hud-clock">BEFORE</span><div class="s-bar"><b data-live="hud-bar"></b>${walk.recordings.map((r) => `<i style="left:${(r.at / total * 100).toFixed(1)}%"></i>`).join('')}</div><span class="s-hmeta" data-live="hud-meta"></span></div>
<p class="s-osm">Map data © OpenStreetMap contributors</p>
${phoneFrame(renderScreens(cards.concat([{ screen: endSummary }]), ctx), { clock: Core.fmtWall(startMinutes, 0, h24) })}
</div>
<main class="s-cards">
<section class="s-card s-card--hero" data-card="0"><div class="s-c"><p class="s-k">CHAPTER ${htmlText(spelled(walk.chapter).toUpperCase())} · ${htmlText(MONTH(walk).toUpperCase())}</p><h1>${htmlText(sentence)}</h1><p class="s-meta">${meta}</p>${turningLink(walk)}<p class="w-walk-day" data-walk-date="${htmlAttr(localDate(start, place.timeZone))}" hidden></p><p class="s-cue">Scroll to walk with ${OBJ[walk.pronoun]} ↓</p></div></section>
${cardHtml}
<section class="s-card s-card--letter" data-card="${cards.length + 1}"><div class="s-c"><p class="s-k">What Claude returned · ${htmlText(styleTitle)}</p><figure class="w-reply"><blockquote>${replyParagraphs(replyText)}</blockquote></figure></div></section>
</main>
<section class="w-ritual-full"><h2>The prompt</h2><ul class="w-ingredients">${promptIngredients(input).map((i) => `<li>${htmlText(i)}</li>`).join('')}</ul><details class="w-prompt-full"><summary>Read the whole prompt, as the app wrote it</summary><pre>${htmlText(prompt)}</pre></details></section>
<section class="s-close">
 <div class="s-seal">${seal.svg}<p>${htmlText(name)}’s seal, pressed from this walk alone.</p></div>
 <div class="s-tom"><h2>Walk it tomorrow</h2><ol>${walk.tomorrow.map((s) => `<li>${htmlText(s)}</li>`).join('')}</ol>
  <div class="s-badges"><a href="${appStore}" class="app-store-badge" aria-label="Download on the App Store" data-umami-event="click-app-store" ${store}><span class="app-store-badge-icon" aria-hidden="true">&#63743;</span><span class="app-store-badge-text"><span class="app-store-badge-sub">Download on the</span><span class="app-store-badge-name">App Store</span></span></a><a href="${googlePlay}" class="google-play-badge" aria-label="Get it on Google Play" data-umami-event="click-google-play" ${store}><svg class="google-play-badge-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3 22V2l18 10L3 22z"/></svg><span class="google-play-badge-text"><span class="google-play-badge-sub">Get it on</span><span class="google-play-badge-name">Google Play</span></span></a></div></div>
 <nav class="s-turn" aria-label="Twelve Walkers">${turn(prev, 'prev')}${turn(next, 'next')}<a class="s-all" href="/walkers">All twelve walkers</a></nav>
 <p class="w-composite">${htmlText(name)} is a composite, written from the ways people walk with Pilgrim.</p>
 ${care ? `<p class="w-care">${htmlText(care.line)} <a href="${htmlAttr(care.resource.url)}" rel="noopener">${htmlText(care.resource.name)}</a>: ${htmlText(care.resource.text)}</p>` : ''}
 <span class="w-end" data-walker="${htmlAttr(slug)}"></span>
 <p class="s-osm-close">Map data © OpenStreetMap contributors</p>
</section>
<footer class="almanac-footer">
  <p class="almanac-index">
    <a href="/sunpath" data-umami-event="footer-instrument-sunpath">Sun Path</a> ·
    <a href="/moonpath" data-umami-event="footer-instrument-moonpath">Moon Path</a> ·
    <a href="/daylight" data-umami-event="footer-instrument-daylight">Daylight</a>
  </p>
</footer>
<script type="application/json" id="s-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<script defer src="/js/walkers-story-core.js"></script>
<script defer src="/js/walkers-story.js"></script>
<script defer src="/js/walkers.js"></script>
</body>
</html>
`;
}
