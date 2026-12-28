// The twelve months, each with its way into the next. x, y and h are on the painting's own page, 1000 by 1500.
// alone: the walker is left out of the painting, because the page moves them. walk: where they go, as [how far through the month, x, y, height].
const YEAR_DOWN = [
  { slug: 'rosa', look: 520, door: { kind: 'gate', x: 780, y: 960, h: 92 }, alone: 1, stand: [584.8, 935, 44, -1], walk: [[0.07, 584.8, 935, 44], [0.3, 690, 958, 44], [0.47, 779, 954, 42], [0.56, 780, 947, 36]] },
  { slug: 'ben', door: { kind: 'lantern', x: 798.1301, y: 1375.1345, h: 32.80007 }, alone: 1, stand: [200, 1458, 74, 1] },
  { slug: 'sarah', look: 530, door: { kind: 'mist', x: 731, y: 549, h: 52 }, thin: [731, 566, 20] },
  { slug: 'john', look: 440, door: { kind: 'gate', x: 170, y: 612, h: 66 }, alone: 1, stand: [491.45, 670.5, 46, 1], walk: [[0.05, 491.45, 670.5, 46], [0.22, 330, 640, 38], [0.42, 171, 608, 30], [0.52, 170, 603, 26]], deep: 0.06 },
  { slug: 'tomas', look: 480, door: { kind: 'mist', x: 590, y: 800, h: 70 }, alone: 1, stand: [352.8, 1409, 46, 1] },
  { slug: 'maya', look: 560, door: { kind: 'water', x: 640, y: 1368, h: 82 } },
  { slug: 'priya', door: { kind: 'bridge', x: 425.5, y: 1096, w: 136, h: 165 } },
  { slug: 'daniel', look: 470, door: { kind: 'ripple', x: 297, y: 1152, h: 72 } },
  // Six gates, each at its own depth: the first at 1, and every one 0.62 further. eye is where they all lead. The walk is told in gates.
  { slug: 'amara', look: 510, door: { kind: 'gate', x: 517.1747, y: 907.3171, h: 177.439 }, alone: 1, stand: [545, 1254.3, 92, -1], bend: 3.2, avenue: { eye: [500, 750], step: 0.62, gates: 6, walk: [[0.04, 0.45], [0.2, 1.9], [0.4, 3.6], [0.62, 5.05], [0.72, 5.7]] } },
  { slug: 'grace', door: { kind: 'flock', x: 599, y: 480, h: 34 }, alone: 1, stand: [620, 1368, 52, -1] },
  { slug: 'elijah', look: 480, hem: [1478, 1560], door: { kind: 'moon', x: 245.669, y: 405, h: 149 } },
  { slug: 'walter', look: 470, door: { kind: 'paper', x: 235, y: 1352, h: 78 } },
];
