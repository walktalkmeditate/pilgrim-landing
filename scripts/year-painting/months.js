// One month for each of the twelve walkers. The last walk is the one their page tells;
// the walks before it are what the story says that month held.
const YEAR = (() => {
  const { rng } = Emaki;
  const BLUEBELLS = [[[104, 116, 196], [214, 214, 236]], [[88, 98, 178], [150, 122, 190]]];
  // The month's painting style, then what its other walks were like.
  const PLAN = {
    // The same road every day: many walks, all of them hers and Arne's.
    rosa: { scene: 'snow', n: 9, id: 41, each: () => ({ km: 2.6, honor: false }), last: { cond: 'snow' }, set: { visits: 4, home: 8, visitor: 'hare' } },
    // Ninety nights, and a lantern lit for each walk he took instead of a drink.
    ben: { scene: 'lanterns', n: 14, id: 52, each: (r) => ({ km: 2 + r() * 3, cond: r() < 0.5 ? 'snow' : 'clear', sunUp: false }) },
    // The ice goes out and the chapter comes with it.
    sarah: { scene: 'river', n: 5, id: 63, each: (r) => ({ km: 2 + r() * 2, talk: r() * 4, cond: 'fog' }), last: { talk: 6 } },
    // Bluebells, in the colors the route was known for, and the path he took out through them.
    john: { scene: 'meadow', out: true, n: 5, id: 74, each: (r) => ({ km: 3 + r() * 2, photos: BLUEBELLS }), last: { photos: BLUEBELLS } },
    // A month of stages, one ridge behind another.
    tomas: { scene: 'range', n: 14, id: 85, each: (r) => ({ km: 17 + r() * 9, climb: 150 + r() * 700 }) },
    // Every time she breathed, a lake.
    maya: { scene: 'lakes', n: 6, id: 96, each: (r) => ({ km: 2 + r() * 2, sit: 5 + r() * 14, loop: true }) },
    // Twenty minutes at a time, over the bridge.
    priya: { scene: 'rain', n: 8, id: 107, each: (r) => ({ km: 1 + r() * 0.5, cond: r() < 0.6 ? 'rain' : 'cloudy' }), last: { cond: 'rain' } },
    // Two in the morning, and crickets.
    daniel: { scene: 'still', n: 5, id: 118, each: (r) => ({ km: 2 + r(), sit: 5 + r() * 9, sunUp: false }), set: { visitor: 'frog', meteors: true } },
    // One question, and the gates one after another.
    amara: { scene: 'gates', n: 6, id: 129, each: (r) => ({ km: 3 + r() * 3, seek: r() < 0.5 ? 1 : 0 }), last: { seek: 2, stones: 2 } },
    // Birds going the long way home; every walk that month was talked into the phone to her mother.
    grace: { scene: 'flock', n: 6, id: 130, each: (r) => ({ km: 2 + r() * 2, talk: 20 + r() * 40 }), last: { talk: 60 } },
    // Short walks beside the Deschutes, each a little farther.
    elijah: { scene: 'reeds', n: 7, id: 141, each: (r, i) => ({ km: 0.4 + i * 0.25, wind: 5, cond: 'wind' }), last: { wind: 5 } },
    // The same tree, the same two miles, twenty years.
    walter: { scene: 'tree', n: 6, id: 152, each: () => ({ km: 4.1, loop: true }), set: { solstice: 'winter', visitor: 'crow' } },
  };
  const FAV = { transformative: 'flame', peaceful: 'leaf', extraordinary: 'star' };

  const path = (r) => {
    let x = 0, y = 0, a = 1.2, v = 0;
    const o = [[0, 0]];
    for (let i = 0; i < 180; i++) {
      v = v * 0.93 + (r() - 0.5) * 0.16; a += v; a += (1.4 - a) * 0.03;
      x += Math.cos(a); y += Math.sin(a); o.push([x, y]);
    }
    return o;
  };
  const loop = (r) => {
    const h = [2, 3, 4, 5].map((k) => [k, ((r() - 0.5) * 0.62) / k, r() * 6.3]), sq = 0.6 + 0.4 * r();
    return Array.from({ length: 181 }, (_, i) => {
      const a = (i / 180) * 6.22, q = 1 + h.reduce((s, [k, m, f]) => s + m * Math.cos(k * a + f), 0);
      return [Math.cos(a) * q, Math.sin(a) * q * sq];
    });
  };
  const dwell = (r) => Array.from({ length: 161 }, () => 0.7 + r() * 0.7);

  function month(w) {
    const plan = PLAN[w.slug], r = rng(plan.id * 101), set = plan.set || {};
    const made = (i) => {
      const { sunUp = true, loop: round, ...o } = plan.each(r, i);
      return {
        i, day: (29 * (i + 0.5)) / plan.n, km: 3, climb: 10 + r() * 50, sit: 0, talk: 0, photos: [], cond: 'clear', temp: w.temp, wind: 2,
        sun: sunUp ? 20 : -20, dwell: dwell(r), route: round ? loop(r) : path(r), loop: !!round, ...o,
      };
    };
    const walks = Array.from({ length: plan.n - 1 }, (_, i) => made(i));
    walks.push({
      i: plan.n - 1, day: 28, km: w.km, climb: w.climb, sit: w.sit, talk: w.talk, photos: [], cond: w.cond, temp: w.temp, wind: w.wind,
      sun: w.sun, dwell: dwell(r), route: plan.out ? w.out : w.route, fav: FAV[w.mark], honor: w.honor, ...(plan.last || {}),
    });
    return { id: plan.id, doy: w.doy, sun: w.sun, temp: w.temp, humid: w.humid, visits: 0, walks, released: [], ...set };
  }
  return { PLAN, month };
})();
