import { createRequire } from 'node:module';
import { htmlText } from '../../sunpath/escape.mjs';
import { turningForDate } from '../turnings.mjs';
import { localDate } from '../walk-schema.mjs';
import { KANJI } from './active.mjs';
import { ROUTES, MORNINGS } from './pilgrimages.mjs';
import { ROUTE_IDS } from './honor.mjs';
import { solarElevation, daypart, isSamhain } from './sun.mjs';

const Core = createRequire(import.meta.url)('../../../js/walkers-story-core.js');

const MARKS = { transformative: ['Transformative', 'flame'], peaceful: ['Peaceful', 'leaf'], extraordinary: ['Extraordinary', 'star'] };
const FOUND_UNDER = { golden: 'Found in the golden hour', midday: 'Found in broad daylight', night: 'Found under the night sky' };
export const EXPIRY = { moon: ['1 moon', 30, '月'], season: ['1 season', 90, '季'], cycle: ['1 cycle', 365, '巡'] };
const SAMHAIN = 'You walked on Samhain. The midpoint between autumn equinox and winter solstice, the old year\'s end.';
const SEEK_FOUND = ['One unknown found', 'Two unknowns found', 'Three unknowns found'];
const SEEK_SEEDED = 'The way was shaped by your intention and the moment you set out — %@.';
const SEEK_SEEDED_QUIET = 'The way was shaped by the moment you set out — %@.';
const CLEARING_WINDOW_SECONDS = 5 * 60;

export const VARIANT_STRINGS = ['Insights', 'Meditated once for', 'Meditated', 'times (longest:', 'Talked for', 'of the walk', 'sec', 'min',
  'Mark this walk', 'Transformative', 'Peaceful', 'Extraordinary', 'Reliquary',
  'in their steps', 'the stage you walked', 'they arrived', 'after you', 'before you', 'you arrived together', 'reply', 'replies', 'minute', 'minutes',
  'The Seeking', ...SEEK_FOUND, '%d unknowns found', ...Object.values(FOUND_UNDER), SEEK_SEEDED, SEEK_SEEDED_QUIET, 'Along the way',
  'a photo', '%d photos', 'a voice note', '%d voice notes', 'a mark', '%d marks',
  'Goshuin', 'Share as image', 'Etegami', 'Share as postcard', '1 moon', '1 season', '1 cycle', 'voice', 'voices', 'along the way', 'Returns to the trail on', 'Copy', 'Share', '— a light reading', SAMHAIN,
  MORNINGS['camino-frances'][32].closing];

const icon = (paths, extra = '') => `<svg class="ph-ic" viewBox="0 0 16 16"${extra}>${paths}</svg>`;
const ICONS = {
  walk: icon('<circle cx="9" cy="2.6" r="1.3"/><path d="M8 5.5l-2 3 2.5 2L7 14M8 5.5l2.5 2 2 .5M6 8.5L4 9"/>'),
  talk: icon('<path d="M2 8v0M5 5.5v5M8 3v10M11 5.5v5M14 8v0"/>'),
  meditate: icon('<circle cx="8" cy="3.5" r="1.4"/><path d="M3 13c2-1 3-3 5-3s3 2 5 3M5.5 8.5c1.5-1 3.5-1 5 0"/>'),
  sparkles: icon('<path d="M7 2l1.2 3.3L11.5 6.5 8.2 7.7 7 11 5.8 7.7 2.5 6.5l3.3-1.2zM12.5 9.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z"/>'),
  leaf: icon('<path d="M3 11c0-5 3-8 8-8 0 5-3 8-8 8zM3 11l5-5"/>'),
  seal: icon('<circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="2.5"/>'),
  brush: icon('<path d="M12.5 2.5l1 1-6 6-1.8.8.8-1.8zM5.7 9.3c-1.3.2-2 1-2.2 3.2 1.8.3 3-.3 3.5-1.5"/>'),
  share: icon('<path d="M8 10V2.5M5 5l3-2.5L11 5M3.5 8v5.5h9V8"/>'),
  copy: icon('<rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M10.5 5.5V3.5a1 1 0 00-1-1h-6a1 1 0 00-1 1v6a1 1 0 001 1h2"/>'),
  ringDash: icon('<circle cx="8" cy="8" r="5.5" stroke-dasharray="2 2"/>'),
  pin: icon('<path d="M8 14s4-4.2 4-7.2A4 4 0 004 6.8C4 9.8 8 14 8 14z"/><circle cx="8" cy="6.8" r="1.4"/>')
};
export const MARK_GLYPHS = {
  flame: '<path d="M8 1.5c.5 2.5 3.5 4 3.5 7.2A3.5 3.5 0 014.5 9c0-1.2.6-2 1.2-2.7.2 1 .6 1.4 1 1.5C6.5 5.5 7 3.5 8 1.5z"/>',
  leaf: '<path d="M3 12c0-5.5 3-8.5 9-9 0 5.5-3 8.5-9 9zM3 13.5L8 8"/>',
  star: '<path d="M8 1.8l1.9 3.9 4.2.6-3 3 .7 4.2L8 11.5 4.2 13.5l.7-4.2-3-3 4.2-.6z"/>'
};

export function elevationBlock(walk, imperial) {
  const alts = walk.route.map((p) => p.alt);
  const lo = Math.min(...alts), hi = Math.max(...alts);
  const n = alts.length - 1;
  const line = alts.map((a, i) => `${(i / n * 300).toFixed(1)} ${(36 - (a - lo) / ((hi - lo) || 1) * 30).toFixed(1)}`).join('L');
  return `<div class="ph-elev"><svg viewBox="0 0 300 40" preserveAspectRatio="none"><path d="M${line}L300 40L0 40Z" class="ph-elev-f"/><path d="M${line}" class="ph-elev-l"/></svg><div><span>${Core.fmtElevation(lo, imperial)}</span><span>△</span><span>${Core.fmtElevation(hi, imperial)}</span></div></div>`;
}

const plain = (text) => text.replace(/[\u202f\u00a0]/g, ' ');
const fail = (walk, message) => { throw new Error(`${walk.slug}: ${message}`); };
const activeSeconds = ({ durations }) => durations.walk + durations.talk + durations.meditate;

export function dateTitle(walk) {
  const base = new Intl.DateTimeFormat(walk.locale, { dateStyle: 'long', timeZone: walk.place.timeZone }).format(new Date(walk.start));
  const turning = turningForDate(localDate(walk.start, walk.place.timeZone), walk.place.timeZone);
  return turning ? `${base} · ${KANJI[turning.name]}` : base;
}

const clock = (walk, seconds) => plain(new Intl.DateTimeFormat(walk.locale, { timeStyle: 'short', timeZone: walk.place.timeZone }).format(new Date(Date.parse(walk.start) + seconds * 1000)));
const heading = (title, glyph = '') => `<div class="ph-sh">${glyph}<b>${title}</b></div>`;
const line = (text, cls = '') => `<div class="ph-sline${cls}">${htmlText(text)}</div>`;

function timeCards(walk) {
  const { durations } = walk;
  const cells = [['Walk', durations.walk, ICONS.walk], ['Talk', durations.talk, ICONS.talk], ['Meditate', durations.meditate, ICONS.meditate]];
  return `<div class="ph-tcs">${cells.map(([name, seconds, glyph]) => `<div class="ph-tc">${glyph}<b>${Core.fmtClock(seconds)}</b><span>${name}</span></div>`).join('')}</div>`;
}

function compactDuration(seconds) {
  const total = Math.floor(seconds);
  if (total < 60) return `${total} sec`;
  const [m, s] = [Math.floor(total / 60), total % 60];
  return s === 0 ? `${m} min` : `${m} min ${s} sec`;
}

function insights(walk) {
  const { talk, meditate } = walk.durations;
  if (!(talk > 0 || meditate > 0)) fail(walk, 'summary insights needs talk or meditation; the app shows no Insights otherwise');
  const rows = [];
  if (walk.meditations.length === 1) rows.push(`Meditated once for ${compactDuration(walk.meditations[0].seconds)}`);
  else if (walk.meditations.length > 1) rows.push(`Meditated ${walk.meditations.length} times (longest: ${compactDuration(Math.max(...walk.meditations.map((m) => m.seconds)))})`);
  if (talk > 0) rows.push(`Talked for ${Math.floor(talk / activeSeconds(walk) * 100)}% of the walk`);
  return timeCards(walk) + `<div class="ph-card">${heading('Insights', ICONS.sparkles)}${rows.map((r) => line(r, ' ph-sline--b')).join('')}</div>`;
}

function mark(walk) {
  const chosen = walk.mark;
  const buttons = Object.entries(MARKS).map(([key, [label, glyph]]) =>
    `<div class="ph-mk${key === chosen ? ' is-sel' : ''}"><i><svg viewBox="0 0 16 16">${MARK_GLYPHS[glyph]}</svg></i>${label}</div>`).join('');
  return `<div class="ph-card ph-markcard"><div class="ph-sline">Mark this walk</div><div class="ph-mks">${buttons}</div></div>`;
}

export function reliquary(walk) {
  if (!walk.photos.length) fail(walk, 'summary reliquary needs photos on the walk');
  const tiles = walk.photos.map((_, i) => i === 0
    ? `<div class="ph-tile is-act"><u class="ph-pinbtn">${ICONS.pin}</u></div>`
    : '<div class="ph-tile"></div>').join('');
  return `<div class="ph-rel">${heading('Reliquary')}<div class="ph-relrow">${tiles}</div></div>`;
}

function stageWay(walk) {
  const id = ROUTE_IDS[walk.honor.routeName];
  const number = Number((/^stage (\d+) of \d+$/.exec(walk.honor.stageLabel || '') || [])[1]);
  const stage = ROUTES[id]?.stages[number - 1];
  if (!stage) fail(walk, `summary honor needs a pilgrimage stage with its words (got "${walk.honor.stageLabel}")`);
  return { title: stage[0], closing: walk.honor.arrived ? MORNINGS[id]?.[number - 1]?.closing : null };
}

function arrivalLine(delta) {
  if (delta === undefined) return '';
  const minutes = Math.abs(delta);
  if (minutes === 0) return line('you arrived together');
  const unit = minutes === 1 ? 'minute' : 'minutes';
  return line(delta > 0 ? `they arrived ${minutes} ${unit} after you` : `they arrived ${minutes} ${unit} before you`);
}

function countsLine({ voices = 0, replies = 0 }) {
  const parts = [];
  if (voices > 0) parts.push(`${voices} ${voices === 1 ? 'voice' : 'voices'} along the way`);
  if (replies > 0) parts.push(`${replies} ${replies === 1 ? 'reply' : 'replies'}`);
  return parts.length ? line(parts.join(' · ')) : '';
}

function honor(walk, opts) {
  if (!walk.honor) fail(walk, 'summary honor needs an Honor walk');
  if (walk.honor.routeName) {
    const { title, closing } = stageWay(walk);
    return `<div class="ph-card ph-hon">${line('the stage you walked')}<b>${htmlText(title)}</b>${countsLine(opts)}${closing ? `<p>${htmlText(closing)}</p>` : ''}</div>`;
  }
  return `<div class="ph-card ph-hon">${line('in their steps')}<b>${htmlText(walk.honor.wayTitle)}</b>${arrivalLine(opts.after)}${countsLine(opts)}</div>`;
}

function signsLine(walk, { voices, marks }) {
  const parts = [];
  if (voices === 1) parts.push('a voice note'); else if (voices > 1) parts.push(`${voices} voice notes`);
  if (marks === 1) parts.push('a mark'); else if (marks > 1) parts.push(`${marks} marks`);
  return parts.length ? line(parts.join(' · ')) : '';
}

function seek(walk) {
  if (!walk.seek || !walk.seek.arrivals.length) fail(walk, 'summary seek needs a Seek walk that reached a clearing');
  if (walk.photos.length) fail(walk, 'summary seek does not place photos in clearings');
  const arrivals = [...walk.seek.arrivals].sort((a, b) => a - b);
  const clearingFor = (at) => {
    const index = arrivals.findLastIndex((arrived) => arrived <= at);
    return index >= 0 && at - arrivals[index] <= CLEARING_WINDOW_SECONDS ? index : -1;
  };
  const signs = arrivals.map(() => ({ voices: 0, marks: 0 })), strays = { voices: 0, marks: 0 };
  const place = (at, kind) => { (clearingFor(at) >= 0 ? signs[clearingFor(at)] : strays)[kind] += 1; };
  walk.recordings.forEach((r) => place(r.at, 'voices'));
  walk.waypoints.filter((w) => !arrivals.includes(w.at)).forEach((w) => place(w.at, 'marks'));
  const route = walk.route, last = route.length - 1, total = activeSeconds(walk);
  const rows = arrivals.map((at, i) => {
    const p = route[Math.min(last, Math.round(at / total * last))];
    const light = daypart(solarElevation(p.lat, p.lon, Date.parse(walk.start) + at * 1000));
    const label = walk.waypoints.find((w) => w.at === at)?.label;
    if (!label) fail(walk, `summary seek: the arrival at ${at}s has no waypoint at that second (the app makes each arrival a waypoint)`);
    return `<div class="ph-clr"><div class="ph-clr-r"><b>${htmlText(label)}</b><span>${clock(walk, at)}</span></div>${line(FOUND_UNDER[light])}${signsLine(walk, signs[i])}</div>`;
  }).join('');
  const found = arrivals.length <= 3 ? SEEK_FOUND[arrivals.length - 1] : `${arrivals.length} unknowns found`;
  const along = strays.voices + strays.marks ? `<div class="ph-clr"><b>Along the way</b>${signsLine(walk, strays)}</div>` : '';
  const seeded = (walk.intention ? SEEK_SEEDED : SEEK_SEEDED_QUIET).replace('%@', clock(walk, 0));
  return `<div class="ph-card ph-seekc">${heading('The Seeking', '<img class="ph-clearing-ic" src="/assets/walkers/seek-clearing.svg" alt="">')}${line(found, ' ph-sline--b')}${rows}${along}${line(seeded, ' ph-sline--i ph-sline--gap')}</div>`;
}

function readingFor(walk) {
  if (!walk.features.includes('light-reading') || !isSamhain(Date.parse(walk.start))) return '';
  return `<div class="ph-lr">${ICONS.ringDash}<p>${htmlText(SAMHAIN)}</p><em>— a light reading</em></div>`;
}

const shareButton = (glyph, label, subtitle) => `<div class="ph-shb"><i>${glyph}</i><b>${label}</b><span>${subtitle}</span></div>`;
export const shareRow = () => `<div class="ph-shrow">${shareButton(ICONS.seal, 'Goshuin', 'Share as image')}${shareButton(ICONS.brush, 'Etegami', 'Share as postcard')}</div>`;

function shared(walk, opts) {
  const [label, days, kanji] = EXPIRY[opts.expires];
  const returns = opts.on
    ? `<em>Returns to the trail on ${new Intl.DateTimeFormat(walk.locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(Date.parse(opts.on) + days * 86400000))}</em>`
    : '';
  return readingFor(walk) + `<div class="ph-card ph-shc">${shareRow()}<hr>`
    + `<div class="ph-shared"><div class="ph-kanji-wm">${kanji}</div><small>${label.toUpperCase()}</small>`
    + `<div class="ph-url">walk.pilgrimapp.org/…<i>›</i></div>${returns}`
    + `<div class="ph-shbtns"><span class="ph-cp">${ICONS.copy}Copy</span><span class="ph-sh2">${ICONS.share}Share</span></div></div></div>`;
}

function elevation(walk, imperial) {
  const { fmtDistance, fmtElevation, fmtClock } = Core;
  const stats = [`<b>${fmtDistance(walk.distance, imperial)}</b><span>Distance</span>`, walk.steps > 0 ? `<b>${walk.steps}</b><span>Steps</span>` : '',
    walk.ascent > 1 ? `<b>${fmtElevation(walk.ascent, imperial)}</b><span>Elevation</span>` : ''].filter(Boolean);
  return elevationBlock(walk, imperial) + `<div class="ph-big">${fmtClock(activeSeconds(walk))}</div><div class="ph-stats3">${stats.map((s) => `<div>${s}</div>`).join('')}</div>`;
}

const INT = /^-?\d+$/, POSITIVE = /^[1-9]\d*$/;
export const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const KEYED = {
  honor: { after: (v) => INT.test(v) && Number(v), replies: (v) => POSITIVE.test(v) && Number(v), voices: (v) => POSITIVE.test(v) && Number(v) },
  shared: { expires: (v) => v in EXPIRY && v, on: (v) => ISO_DATE.test(v) && !Number.isNaN(Date.parse(v)) && v }
};
const BARE = ['insights', 'mark', 'reliquary', 'seek', 'elevation'];

export function parseVariant(walk, params) {
  const [name, ...rest] = params;
  const rules = KEYED[name];
  if (!rules && !BARE.includes(name)) fail(walk, `unknown summary variant "${params.join(' ')}" (allowed: ${[...BARE, ...Object.keys(KEYED)].join(', ')})`);
  const opts = {};
  for (const p of rest) {
    const [key, ...value] = p.split(':');
    const check = rules?.[key];
    if (!check) fail(walk, `unknown summary variant "${params.join(' ')}" (param "${p}")`);
    const parsed = check(value.join(':'));
    if (parsed === false || key in opts) fail(walk, `summary ${name} param "${p}" is not valid (${key in opts ? 'given twice' : 'wrong value'})`);
    opts[key] = parsed;
  }
  if (name === 'shared' && !opts.expires) fail(walk, 'summary shared needs expires:<moon|season|cycle>');
  return { name, opts };
}

const VARIANTS = {
  insights: (walk) => insights(walk), mark: (walk) => mark(walk), honor: (walk, _, opts) => honor(walk, opts),
  seek: (walk) => seek(walk), shared: (walk, _, opts) => shared(walk, opts), elevation: (walk, imperial) => elevation(walk, imperial)
};

export function renderVariant({ walk, imperial }, { name, opts }) {
  const body = VARIANTS[name](walk, imperial, opts);
  return `<div class="ph-hdr">${htmlText(dateTitle(walk))}</div><div class="ph-done">Done</div><div class="ph-sum ph-sum--top"><div class="ph-stk">${body}</div></div>`;
}
