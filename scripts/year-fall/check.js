// At its plain size the loupe must paint the very page the brush paints.
(async () => {
  const say = (t) => fetch('/say', { method: 'POST', body: t });
  try {
    const only = new URLSearchParams(location.search).get('only'), all = WALKERS.map((w) => w.slug), part = only ? all.filter((_, i) => i % 4 === +only.slice(1)) : all;
    for (const month of part) {
      const run = (src, tail) => new Function('WALKERS', `${src}\n${MONTHS}\nconst w = WALKERS.find((w) => w.slug === '${month}');\nreturn Scenes.paint(YEAR.PLAN[w.slug].scene, YEAR.month(w)).buf;`)(WALKERS);
      globalThis.LENS = { x0: 0, y0: 0, z: 1, bw: 1000, bh: 1500 }; globalThis.DOORS = [];
      const a = run(PLAIN);
      globalThis.LENS.sky = 1; try { run(BRUSH); } catch (e) { if (e !== globalThis.SKY) throw e; } globalThis.LENS.sky = 0; globalThis.DOORS = [];
      const b = run(BRUSH);
      let worst = 0, off = 0, seen = [1e9, 1e9, -1, -1];
      for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); if (d > worst) worst = d; if (d > 1 / 255) { off++; const q = (i / 3) | 0, x = q % 1000, y = (q / 1000) | 0; if (x > 12 && x < 987) seen = [Math.min(seen[0], x), Math.min(seen[1], y), Math.max(seen[2], x), Math.max(seen[3], y)]; } }
      await say(`${month}: worst difference ${worst.toFixed(4)}, ${off} of ${a.length} values off by more than 1/255${seen[2] < 0 ? '' : ', inside ' + seen.join(' ')}. ${JSON.stringify(globalThis.DOORS.filter((d) => d.kind !== 'lantern'))}`);
    }
  } catch (e) { return fetch('/failed', { method: 'POST', body: e.stack }); }
  fetch('/done', { method: 'POST', body: 'checked' });
})();
