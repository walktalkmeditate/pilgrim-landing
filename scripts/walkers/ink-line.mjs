// A walk's route as one line of ink, fitted to a box. Used for the chapter
// masthead and (Plan 4) each branch tip of the homepage fan.
const r1 = (n) => Math.round(n * 10) / 10;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function project(route) {
  const lat0 = route.reduce((s, p) => s + p.lat, 0) / route.length;
  const k = Math.cos((lat0 * Math.PI) / 180);
  return route.map((p) => [p.lon * k, -p.lat]);
}

function rdp(pts, eps) {
  if (pts.length < 3) return pts;
  const [ax, ay] = pts[0], [bx, by] = pts[pts.length - 1];
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
  let max = -1, idx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = len < 1e-9
      ? Math.hypot(pts[i][0] - ax, pts[i][1] - ay)
      : Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / len;
    if (d > max) { max = d; idx = i; }
  }
  if (max <= eps) return [pts[0], pts[pts.length - 1]];
  return rdp(pts.slice(0, idx + 1), eps).slice(0, -1).concat(rdp(pts.slice(idx), eps));
}

// Turned, never mirrored, so the route's longest reach lies across and it
// sets out from the left: a fan's branch tip can only curl along a row.
function lieAcross(pts) {
  const n = pts.length;
  const mx = pts.reduce((s, q) => s + q[0], 0) / n, my = pts.reduce((s, q) => s + q[1], 0) / n;
  let sxx = 0, syy = 0, sxy = 0;
  for (const [x, y] of pts) { sxx += (x - mx) ** 2; syy += (y - my) ** 2; sxy += (x - mx) * (y - my); }
  let a = -0.5 * Math.atan2(2 * sxy, sxx - syy);
  const turn = (q, t) => [(q[0] - mx) * Math.cos(t) - (q[1] - my) * Math.sin(t), (q[0] - mx) * Math.sin(t) + (q[1] - my) * Math.cos(t)];
  if (turn(pts[0], a)[0] > 0) a += Math.PI;
  return pts.map((q) => turn(q, a));
}

// justify 'end' sets the drawing against the box's right edge instead of
// centring it; orient lays it across (lieAcross).
export function inkPath(route, { width, height, pad = 8, tolerance = 1.2, orient = false, justify = 'center' }) {
  if (!Array.isArray(route) || route.length < 2) {
    throw new Error(`inkPath needs at least 2 route points (got ${Array.isArray(route) ? route.length : typeof route})`);
  }
  const p = orient ? lieAcross(project(route)) : project(route);
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const spanX = Math.max(...xs) - minX || 1e-9, spanY = Math.max(...ys) - minY || 1e-9;
  const s = Math.min((width - 2 * pad) / spanX, (height - 2 * pad) / spanY);
  const slackX = (width - 2 * pad) - spanX * s;
  const ox = pad + (justify === 'end' ? slackX : slackX / 2), oy = pad + ((height - 2 * pad) - spanY * s) / 2;
  const fitted = rdp(p.map(([x, y]) => [ox + (x - minX) * s, oy + (y - minY) * s]), tolerance);
  if (fitted.length < 2) return `M${r1(fitted[0][0])} ${r1(fitted[0][1])}`;
  const inBox = ([x, y]) => [clamp(x, pad, width - pad), clamp(y, pad, height - pad)];
  let d = `M${r1(fitted[0][0])} ${r1(fitted[0][1])}`;
  for (let i = 0; i < fitted.length - 1; i++) {
    const p0 = fitted[i - 1] || fitted[i], p1 = fitted[i], p2 = fitted[i + 1], p3 = fitted[i + 2] || p2;
    const c1 = inBox([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]);
    const c2 = inBox([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]);
    d += ` C${r1(c1[0])} ${r1(c1[1])} ${r1(c2[0])} ${r1(c2[1])} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return d;
}
