// Drawn the same on the contents page and the homepage fan.

// The same lit-part curve as SealCore's moonMark, for a moon of radius r
// centred on (cx, cy).
export function moonLitPath(phase, cx, cy, r) {
  let lit;
  if (phase < 0.5) {
    const s = 1 - phase * 4;
    lit = `M ${cx},${cy - r} A ${r},${r} 0 0,1 ${cx},${cy + r} C ${cx + r * s},${cy + r * 0.55} ${cx + r * s},${cy - r * 0.55} ${cx},${cy - r} Z`;
  } else {
    const s = (phase - 0.5) * 4 - 1;
    lit = `M ${cx},${cy + r} A ${r},${r} 0 0,1 ${cx},${cy - r} C ${cx - r * s},${cy - r * 0.55} ${cx - r * s},${cy + r * 0.55} ${cx},${cy + r} Z`;
  }
  return lit.replace(/\d+\.\d+/g, (n) => String(Math.round(n * 100) / 100));
}

// The walk's month where it was walked: 'long' is "January", 'short' "Jan".
export function monthName(walk, form = 'long') {
  return new Intl.DateTimeFormat('en-US', { timeZone: walk.place.timeZone, month: form }).format(new Date(walk.start));
}

// Each crossing between two chapters once, earlier chapter first.
export function crossingPairs(chapters) {
  const order = chapters.map((c) => c.walk.slug);
  const seen = new Set();
  const pairs = [];
  for (const { walk } of chapters) {
    for (const x of walk.crossings) {
      if (!order.includes(x.with)) continue;
      const [a, b] = [walk.slug, x.with].sort((p, q) => order.indexOf(p) - order.indexOf(q));
      if (seen.has(a + '|' + b)) continue;
      seen.add(a + '|' + b);
      pairs.push({ a, b, kind: x.kind });
    }
  }
  return pairs;
}
