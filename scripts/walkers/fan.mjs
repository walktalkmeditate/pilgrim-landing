// The homepage's scene 09: the walk-story's line splits into twelve
// branches, one per walker, January at the top. Each branch's tip curls
// into that walker's own route and stops at one shared edge; after it come
// three left-aligned columns, moon · month · sentence. Written into
// index.html by build.mjs; css/walkers-scene.css draws it with the story's
// --hold. js/walkers-scene.js, loaded by index.html, marks this month (halo
// and caption, from each row's data-month and data-first), inks the
// branches already read, and starts the whisper's mote and the footsteps.
//
// Two drawings of the same fan, like the story's own line: a wide one, and
// a narrow one for phones (≤720px) whose sentences stay at 15px or more.
import { inkPath } from './ink-line.mjs';
import { lunarPhase } from './prompt.mjs';
import { localDate } from './walk-schema.mjs';
import { moonLitPath, monthName, crossingPairs } from './shared.mjs';
import { htmlText, htmlAttr } from '../sunpath/escape.mjs';

const GEOMETRIES = {
  landscape: {
    width: 740, height: 590,
    split: [70, 250], you: true,
    top: 30, row: 40,
    curl: { x: 292, width: 84, height: 18, tolerance: 1 }, lead: 26, spread: 110, bend: 10,
    moon: 394, moonR: 5.5, month: 408, text: 446, first: 46,
    threadBow: 22,
    prints: { to: [100, 586], count: 20, side: 4, rx: 1.7, ry: 2.7 }, yours: [0.8, 26]
  },
  portrait: {
    width: 412, height: 470,
    split: [16, 184], you: false,
    top: 19, row: 30,
    curl: { x: 90, width: 40, height: 13, tolerance: 0.7 }, lead: 12, spread: 30, bend: 4,
    moon: 139, moonR: 4.5, month: 150, text: 178, first: 30,
    threadBow: 10,
    prints: { to: [44, 466], count: 18, side: 3.2, rx: 1.5, ry: 2.4 }, yours: [0.9, 18]
  }
};

// Each month's light, as the approved mockup tinted them, warmed or
// cooled a little by the light the walk was taken in. Decorative only:
// no text is drawn in these.
const MONTH_TINT = ['#9FB3C8', '#A9B7C6', '#C9C7A8', '#C7D0A9', '#E6C989', '#EBCB8B',
  '#E8B07A', '#B8A9D9', '#D9A066', '#D48A62', '#B9A08A', '#A8B4C4'];
const LIGHT_TINT = { dawn: '#E9B7A0', day: '#F0EBE1', golden: '#E6B26A', dusk: '#B48AA6', night: '#8C9AD0' };
const LIGHT_SHARE = 0.3;

const r1 = (n) => Math.round(n * 10) / 10;
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

export function branchTint(month, light) {
  const a = hex(MONTH_TINT[month - 1]), b = hex(LIGHT_TINT[light]);
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * LIGHT_SHARE).toString(16).padStart(2, '0')).join('').toUpperCase();
}

function localMonth(walk) {
  return Number(localDate(walk.start, walk.place.timeZone).slice(5, 7));
}

// The route's ink, moved from its own box onto the row: returns where it
// sets out and its curves, to follow on from the branch.
function placedCurl(route, g, ey) {
  const d = inkPath(route, { width: g.curl.width, height: g.curl.height, pad: 1, tolerance: g.curl.tolerance, orient: true, justify: 'end' });
  const dx = g.curl.x, dy = ey - g.curl.height / 2;
  let k = 0;
  const moved = d.replace(/-?\d+(\.\d+)?/g, (n) => String(r1(Number(n) + (k++ % 2 ? dy : dx))));
  const [, x, y, rest] = moved.match(/^M(-?[\d.]+) (-?[\d.]+)(.*)$/);
  return { start: [Number(x), Number(y)], curves: rest.trim() };
}

function branchPath(walk, i, ey, g) {
  const [sx, sy] = g.split;
  const curl = placedCurl(walk.route, g, ey);
  const [cx, cy] = curl.start;
  const settle = g.curl.x - g.lead;
  const bend = ((i * 7) % 5 - 2) * g.bend;
  const ease = r1((cx - settle) / 2);
  return `M${sx} ${sy} C${sx + g.spread} ${r1(sy + (ey - sy) * 0.08)} ${r1(settle - g.spread * 1.2 + bend)} ${ey} ${settle} ${ey}`
    + ` C${r1(settle + ease)} ${ey} ${r1(cx - ease)} ${cy} ${cx} ${cy} ${curl.curves}`;
}

// Two branches' rows joined where they settle, bowed back towards the split.
function threadCurve(ya, yb, g) {
  const x = g.curl.x - g.lead, lean = (yb - ya) * 0.2;
  return [[x, ya], [x - g.threadBow, ya + lean], [x - g.threadBow, yb - lean], [x, yb]];
}

function bezierAt(p, t) {
  return [0, 1].map((j) => (1 - t) ** 3 * p[0][j] + 3 * (1 - t) ** 2 * t * p[1][j] + 3 * (1 - t) * t * t * p[2][j] + t ** 3 * p[3][j]);
}

// A thirteenth path with no name: footprints from the split down out of
// the fan, left and right in turn.
function footprints(g) {
  const [sx, sy] = g.split, [tx, ty] = g.prints.to;
  const drop = ty - sy;
  const curve = [[sx, sy], [sx + 30, sy + drop * 0.3], [sx - 20, sy + drop * 0.65], [tx, ty]];
  const { count, side, rx, ry } = g.prints;
  let prints = '';
  for (let k = 1; k <= count; k++) {
    const t = k / count;
    const [x, y] = bezierAt(curve, t);
    const [x2, y2] = bezierAt(curve, Math.min(1, t + 0.01));
    const ang = Math.atan2(y2 - y, x2 - x);
    const off = (k % 2 ? 1 : -1) * side;
    const px = r1(x - Math.sin(ang) * off), py = r1(y + Math.cos(ang) * off);
    prints += `<ellipse class="wf-print" style="--i:${k - 1}" cx="${px}" cy="${py}" rx="${rx}" ry="${ry}" transform="rotate(${Math.round(ang * 180 / Math.PI + 90)} ${px} ${py})"/>`;
  }
  const [lx, ly] = bezierAt(curve, g.yours[0]);
  return `<g class="wf-yours">${prints}<text class="wf-yours-label" x="${r1(lx + g.yours[1])}" y="${r1(ly)}">and yours —</text></g>`;
}

// Cut at a word's end when one falls in the last 40%; a single longer word
// is cut where it stands.
export function clamp(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const sp = cut.lastIndexOf(' ');
  const kept = text[max - 1] === ' ' || sp <= 0.6 * max ? cut : cut.slice(0, sp);
  return kept.replace(/[\s,;:.—-]+$/, '') + '…';
}

function rowMarkup(walk, i, ey, g) {
  const { slug, sentence } = walk;
  const moon = lunarPhase(new Date(walk.start));
  const hitTop = r1(ey - g.row / 2), hitX = g.moon - g.moonR - 4;
  return `<g class="wf-row" data-slug="${htmlAttr(slug)}" data-month="${localMonth(walk)}" data-walk-date="${localDate(walk.start, walk.place.timeZone)}" data-name="${htmlAttr(walk.name)}" data-first="${htmlAttr(clamp(walk.firstLine, g.first))}" style="--i:${i}">`
    + `<g class="wf-marks" aria-hidden="true"><g class="wf-moon"><title>${htmlText(moon.name)}</title><circle class="wf-moon-disc" cx="${g.moon}" cy="${ey}" r="${g.moonR}"/><path class="wf-moon-lit" d="${moonLitPath(moon.fraction, g.moon, ey, g.moonR)}"/></g>`
    + `<text class="wf-month" x="${g.month}" y="${ey}">${htmlText(monthName(walk, 'short').toUpperCase())}</text></g>`
    + `<a class="wf-link" href="/walkers/${htmlAttr(slug)}" data-walker="${htmlAttr(slug)}">`
    + `<rect class="wf-hit" x="${hitX}" y="${hitTop}" width="${g.width - hitX}" height="${g.row}" rx="4"/>`
    + `<text class="wf-say" x="${g.text}" y="${ey}">${htmlText(sentence)}</text></a></g>`;
}

export function fanSvg(chapters, shape) {
  const g = GEOMETRIES[shape];
  if (!g) throw new Error(`fanSvg: no geometry "${shape}" (landscape | portrait)`);
  const rowY = (i) => g.top + i * g.row;
  const [sx, sy] = g.split;
  const you = g.you ? `<path class="wf-you" d="M0 ${sy + 34} C${r1(sx * 0.45)} ${sy + 28} ${r1(sx * 0.7)} ${sy} ${sx} ${sy}" pathLength="1"/>` : '';
  const branches = chapters.map(({ walk }, i) =>
    `<path class="wf-branch" data-slug="${htmlAttr(walk.slug)}" data-month="${localMonth(walk)}" style="--i:${i};stroke:${branchTint(localMonth(walk), walk.light)}" d="${branchPath(walk, i, rowY(i), g)}" pathLength="1"/>`).join('');
  const index = (slug) => chapters.findIndex((c) => c.walk.slug === slug);
  const threads = crossingPairs(chapters).map(({ a, b, kind }) => {
    const ya = rowY(index(a)), yb = rowY(index(b));
    const c = threadCurve(ya, yb, g);
    const d = `M${c[0][0]} ${c[0][1]} C${c.slice(1).map(([x, y]) => `${r1(x)} ${r1(y)}`).join(' ')}`;
    const thread = `<path class="wf-thread wf-thread--${htmlAttr(kind)}" data-a="${htmlAttr(a)}" data-b="${htmlAttr(b)}" d="${d}"/>`;
    if (kind !== 'whisper') return thread;
    const [mx, my] = bezierAt(c, 0.5);
    return thread + `<circle class="wf-mote" cx="${r1(mx)}" cy="${r1(my)}" r="${r1(g.moonR * 0.4)}"/>`;
  }).join('');
  const rows = chapters.map(({ walk }, i) => rowMarkup(walk, i, rowY(i), g)).join('\n');
  return `<svg class="wf wf--${shape}" viewBox="0 0 ${g.width} ${g.height}" preserveAspectRatio="xMinYMid meet" role="group" aria-label="Twelve walkers, January to December">`
    + `<defs aria-hidden="true"><filter id="wf-soft-${shape}" filterUnits="userSpaceOnUse" x="-60" y="-60" width="${g.width + 120}" height="${g.height + 120}"><feGaussianBlur stdDeviation="${shape === 'landscape' ? 5 : 3.5}"/></filter></defs>`
    + `<g class="wf-ink" aria-hidden="true">${you}${branches}<g class="wf-threads">${threads}</g>${footprints(g)}</g>\n${rows}</svg>`;
}

export function renderFan(chapters) {
  return fanSvg(chapters, 'landscape') + '\n' + fanSvg(chapters, 'portrait');
}
