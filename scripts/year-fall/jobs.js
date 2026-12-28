(async () => {
  try {
    const only = new URLSearchParams(location.search).get('only'), paint = (o) => (!only || only === o.month ? plate(o) : null);
    const BW = 2600, BH = 1640, snap = (v, z) => Math.floor(v * z) / z, N = YEAR_DOWN.length;
    for (const [i, m] of YEAR_DOWN.entries()) {
      const deepest = YearWay.sight(m, 1.6, 1).S, before = YEAR_DOWN[(i + N - 1) % N].door.kind, over = !YearWay.HOLES.includes(before) || before === 'flock';
      const same = { month: m.slug, cut: YearWay.HOLES.includes(m.door.kind) && !m.avenue ? m.door : null, thin: m.thin, hem: m.hem, alone: m.alone };
      const far = over ? { x0: -1900, y0: -1250, z: 1, bw: 4800, bh: 4000, still: 1 } : { x0: -900, y0: before === 'bridge' ? -2300 : -1500, z: 1, bw: 2800, bh: before === 'bridge' ? 5000 : 4200, still: 1 };
      m.plates = [{ file: m.slug + '-far', z: 0.5, x0: far.x0, y0: far.y0, w: far.bw, h: far.bh }];
      await paint({ ...same, name: m.slug + '-far', window: far, half: 2, fade: before });
      for (let z = 1; z < (m.avenue ? 2 : deepest); z *= 2) {
        const a = YearWay.sight(m, 1.6, z), b = YearWay.sight(m, 0.45, z), w = { x0: snap((a.cx + b.cx) / 2 - BW / 2 / z, z), y0: snap((a.cy + b.cy) / 2 - BH / 2 / z, z), z, bw: BW, bh: BH, still: 1 };
        await paint({ ...same, name: `${m.slug}-${z}`, window: w });
        m.plates.push({ file: `${m.slug}-${z}`, z, x0: w.x0, y0: w.y0, w: BW / z, h: BH / z });
      }
    }
    // The avenue: its sky, then each gate with its cedars and steps, on nothing.
    for (const m of YEAR_DOWN.filter((q) => q.avenue)) {
      const a = m.avenue, last = 1 + a.step * (a.gates - 1), SMALL = 1.4, part = async (name, layer, z, w, cut) => { if (!only || only === `${m.slug}-${layer}`) await plate({ month: m.slug, name, window: w, cut, alone: 1, layer, half: SMALL }); return { file: name, z: z / SMALL, x0: w.x0, y0: w.y0, w: BW / z, h: BH / z }; };
      m.sky = [await part(m.slug + '-sky', 'sky', 1, { x0: -800, y0: -70, z: 1, bw: BW, bh: BH, still: 1 })];
      m.gates = [];
      for (let i = 0; i < a.gates; i++) {
        const d = 1 + a.step * i, ps = [];
        for (let z = 1; z < 2.6 * d; z *= 2) {
          const s = last / (last - d * (1 - 1 / z)), p = YearWay.along(m, 1.6, s, d), q = YearWay.along(m, 0.45, s, d);
          ps.push(await part(`${m.slug}-gate${i}-${z}`, i, z, { x0: snap((p.cx + q.cx) / 2 - BW / 2 / z, z), y0: snap((p.cy + q.cy) / 2 - BH / 2 / z, z), z, bw: BW, bh: BH, still: 1 }, i === a.gates - 1 ? m.door : null));
        }
        m.gates.push({ d, plates: ps });
      }
    }
    if (!only || only === 'walker') {
      const seen = async (slug, kind) => (await plate({ month: slug, window: { x0: 0, y0: 0, z: 1, bw: 40, bh: 40, still: 1 } })).filter((d) => d.kind === kind), of = (slug) => YEAR_DOWN.find((m) => m.slug === slug);
      of('ben').lights = (await seen('ben', 'lantern')).map((d) => [d.x, d.y, d.h].map((v) => Math.round(v * 10) / 10));
      of('sarah').river = (await seen('sarah', 'river'))[0].line;
      of('grace').path = (await seen('grace', 'path'))[0].line;
      await walker(); await fetch('/save/way.json', { method: 'POST', body: JSON.stringify(YEAR_DOWN) }); }
  } catch (e) { return fetch('/failed', { method: 'POST', body: e.stack }); }
  fetch('/done', { method: 'POST', body: 'done' });
})();
