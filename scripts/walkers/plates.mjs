import { projector, rdp } from './basemap.mjs';

export const PLATE_TINTS = ['#A9C1D9', '#B4C3D6', '#D6D3AE', '#C9D7A6', '#EBCB8B', '#F0D48E',
  '#EDB57E', '#BFAEE3', '#E2A66A', '#DE9068', '#C7AC92', '#B0BCCD'];
export const PLATE_GROUNDS = { dawn: '#1C1D21', day: '#1E1D1A', golden: '#221D16', dusk: '#1D1A21', night: '#121419' };

const PADDING = 0.22;
const EDGE = 4;
const SIMPLIFY = 0.6;
const LONG_ROUTE_M = 6000;
const DEFAULT_BUDGET = 9000;
const MIN_PIECE_PX = 1.5;

const KINDS = [['water', 'wa', true], ['river', 'rv'], ['major', 'mj'], ['stream', 'rv'], ['foot', 'ft'], ['res', 'rs']];
const LONG_ROUTE_CLASSES = new Set(['wa', 'rv', 'mj']);
const SHARE = { water: 0.25, river: 0.15, major: 0.4, res: 0.45, stream: 0.1, foot: 0.15 };

export function parsePathD(d) {
  const parts = [];
  let cur = null, x = 0, y = 0;
  for (const [, cmd, args] of d.matchAll(/([MLlZ])([^MLlZ]*)/g)) {
    const n = args.trim() ? args.trim().split(/[\s,]+/).map(Number) : [];
    if (cmd === 'Z') continue;
    if (cmd === 'M') { cur = []; parts.push(cur); }
    for (let i = 0; i < n.length; i += 2) {
      if (cmd === 'l') { x += n[i]; y += n[i + 1]; } else { x = n[i]; y = n[i + 1]; }
      cur.push([x, y]);
    }
  }
  return parts;
}

function boundsOf(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { x0, y0, x1, y1 };
}

function clipLine(pts, box) {
  const pieces = [];
  let cur = null;
  for (let i = 1; i < pts.length; i++) {
    const seg = clipSegment(pts[i - 1], pts[i], box);
    if (!seg) { cur = null; continue; }
    const [a, b] = seg;
    const joined = cur && Math.hypot(cur[cur.length - 1][0] - a[0], cur[cur.length - 1][1] - a[1]) < 1e-6;
    if (!joined) { cur = [a]; pieces.push(cur); }
    cur.push(b);
  }
  return pieces;
}

function clipSegment(a, b, { x0, y0, x1, y1 }) {
  let t0 = 0, t1 = 1;
  const dx = b[0] - a[0], dy = b[1] - a[1];
  for (const [p, q] of [[-dx, a[0] - x0], [dx, x1 - a[0]], [-dy, a[1] - y0], [dy, y1 - a[1]]]) {
    if (p === 0) { if (q < 0) return null; continue; }
    const t = q / p;
    if (p < 0) { if (t > t1) return null; if (t > t0) t0 = t; } else { if (t < t0) return null; if (t < t1) t1 = t; }
  }
  return [[a[0] + t0 * dx, a[1] + t0 * dy], [a[0] + t1 * dx, a[1] + t1 * dy]];
}

function clipRing(pts, { x0, y0, x1, y1 }) {
  const edges = [
    [(p) => p[0] >= x0, (a, b) => { const t = (x0 - a[0]) / (b[0] - a[0]); return [x0, a[1] + t * (b[1] - a[1])]; }],
    [(p) => p[0] <= x1, (a, b) => { const t = (x1 - a[0]) / (b[0] - a[0]); return [x1, a[1] + t * (b[1] - a[1])]; }],
    [(p) => p[1] >= y0, (a, b) => { const t = (y0 - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), y0]; }],
    [(p) => p[1] <= y1, (a, b) => { const t = (y1 - a[1]) / (b[1] - a[1]); return [a[0] + t * (b[0] - a[0]), y1]; }]
  ];
  let out = pts;
  for (const [inside, cross] of edges) {
    const src = out;
    out = [];
    for (let i = 0; i < src.length; i++) {
      const a = src[(i + src.length - 1) % src.length], b = src[i];
      if (inside(b)) { if (!inside(a)) out.push(cross(a, b)); out.push(b); } else if (inside(a)) out.push(cross(a, b));
    }
    if (!out.length) break;
  }
  return out;
}

const r1 = (v) => Math.round(v * 10) / 10;
const num = (v) => String(r1(v)).replace(/^(-?)0\./, '$1.');
function d1(pts, close) {
  const r = pts.map(([x, y]) => [r1(x), r1(y)]);
  const steps = r.slice(1).map(([x, y], i) => `${num(x - r[i][0])} ${num(y - r[i][1])}`);
  return `M${num(r[0][0])} ${num(r[0][1])}` + (steps.length ? 'l' + steps.join(' ') : '') + (close ? 'Z' : '');
}

function coverageOf(basemap) {
  const all = [];
  for (const [key] of KINDS) for (const d of basemap[key] || []) for (const part of parsePathD(d)) all.push(...part);
  return all.length ? boundsOf(all) : null;
}

export function frameFor(routeBounds, coverage, aspect) {
  const rw = routeBounds.x1 - routeBounds.x0, rh = routeBounds.y1 - routeBounds.y0;
  const cx = (routeBounds.x0 + routeBounds.x1) / 2, cy = (routeBounds.y0 + routeBounds.y1) / 2;
  const fit = 1 - 2 * PADDING;
  const wanted = Math.max(rw / fit, (rh / fit) * aspect, 1);
  const least = Math.max(rw, rh * aspect, 1) * 1.04;
  let width = wanted;
  if (coverage) {
    const room = Math.min(cx - coverage.x0, coverage.x1 - cx, (cy - coverage.y0) * aspect, (coverage.y1 - cy) * aspect) * 2;
    width = Math.max(least, Math.min(wanted, room));
  }
  const height = width / aspect;
  return { x0: cx - width / 2, y0: cy - height / 2, x1: cx + width / 2, y1: cy + height / 2, width, shrunk: width < wanted - 1e-6 };
}

export function renderPlateSvg(walk, basemap, { w = 400, h = 300, budget = DEFAULT_BUDGET } = {}) {
  const P = projector(basemap.origin);
  const route = walk.route.map((p) => P(p.lat, p.lon));
  const rb = boundsOf(route);
  const frame = frameFor(rb, coverageOf(basemap), w / h);
  const s = w / frame.width;
  const toPlate = ([x, y]) => [(x - frame.x0) * s, (y - frame.y0) * s];
  const box = { x0: -EDGE, y0: -EDGE, x1: w + EDGE, y1: h + EDGE };
  const isLong = Math.max(rb.x1 - rb.x0, rb.y1 - rb.y0) > LONG_ROUTE_M;

  const layers = new Map(KINDS.map(([key]) => [key, []]));
  for (const [key, cls, filled] of KINDS) {
    if (isLong && !LONG_ROUTE_CLASSES.has(cls)) continue;
    for (const d of basemap[key] || []) {
      for (const part of parsePathD(d)) {
        const pts = part.map(toPlate);
        const pieces = filled ? [clipRing(pts, box)] : clipLine(pts, box);
        for (const piece of pieces) {
          if (piece.length < 2) continue;
          const b = boundsOf(piece);
          const reach = Math.max(b.x1 - b.x0, b.y1 - b.y0);
          if (!filled && reach < MIN_PIECE_PX) continue;
          const simple = rdp(piece, SIMPLIFY);
          if (simple.length < (filled ? 3 : 2)) continue;
          layers.get(key).push({ reach, tag: `<path class="${cls}" d="${d1(simple, filled)}"/>` });
        }
      }
    }
  }

  const routePts = rdp(route.map(toPlate), 0.3);
  const rd = d1(routePts);
  const st = routePts[0];
  const head = `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">`;
  const tail = `<path class="glow" d="${rd}"/><path class="rt" d="${rd}" pathLength="1"/><circle cx="${r1(st[0])}" cy="${r1(st[1])}" r="4" class="st"/></svg>`;
  const wrapOpen = '<g class="bm">', wrapClose = '</g>';

  let room = budget - Buffer.byteLength(head + wrapOpen + wrapClose + tail);
  const share = room;
  const kept = new Map();
  const thinned = [];
  for (const [key] of KINDS) {
    let allowance = share * SHARE[key];
    const longestFirst = layers.get(key).sort((p, q) => q.reach - p.reach || (p.tag < q.tag ? -1 : 1));
    const keep = new Set();
    for (const item of longestFirst) {
      const cost = Buffer.byteLength(item.tag);
      if (cost > room || cost > allowance) continue;
      room -= cost;
      allowance -= cost;
      keep.add(item);
    }
    kept.set(key, longestFirst.filter((item) => keep.has(item)));
    if (keep.size < longestFirst.length) thinned.push(key);
  }
  const paintOrder = ['water', 'river', 'stream', 'res', 'major', 'foot'];
  const svg = head + wrapOpen + paintOrder.map((key) => (kept.get(key) || []).map((item) => item.tag).join('')).join('') + wrapClose + tail;
  return { svg, bytes: Buffer.byteLength(svg), frame: { ...frame, scale: s }, long: isLong, thinned };
}
