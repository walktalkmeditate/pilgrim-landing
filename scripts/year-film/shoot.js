// Runs in each browser: draws a frame, waits until every painting in it has come, writes the words, and hands it over.
(async () => {
  const W = 1080, H = 1920, ask = new URLSearchParams(location.search), DARK = '#26363d';
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  try {
    for (const f of ['400 80px "Cormorant Garamond"', '400 38px Lato']) if (!(await document.fonts.load(f)).length) throw new Error('film: no letters came for ' + f);
    if (innerWidth !== W / 2 || innerHeight < H / 2 - 140) throw new Error(`film: the window is ${innerWidth} by ${innerHeight}`);
    Object.defineProperty(window, 'innerHeight', { value: H / 2 }); Object.defineProperty(window, 'devicePixelRatio', { value: 2 });
    let lost = false;
    const fall = await YearFall.open({ names: WORDS.map((w) => ({ when: w.when, who: w.who, href: '#' })), at: 0, stopped: true, leave() { lost = true; } });
    const [sheet, air] = document.querySelectorAll('.fall canvas'), film = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = film.getContext('2d', { willReadFrequently: true, colorType: 'float16' });
    const one = Object.assign(document.createElement('canvas'), { width: W, height: H }), o = one.getContext('2d');
    if (sheet.width !== W || sheet.height !== H) throw new Error(`film: the sheet is ${sheet.width} by ${sheet.height}`);

    // Each month is written on where its paper is clear, across from the moon: which side, how far down, and in what ink.
    const PLACE = {
      rosa: ['left', 330, 1, 'Rosa walks|the same road|every day.'], ben: ['left', 330, 1, 'Ben is|ninety days|sober.'], sarah: ['center', 588, 0, 'Sarah has something to write.'],
      john: ['left', 330, 0, 'John lost|his wife.'], tomas: ['left', 452, 0, 'Tomás is|walking to|Santiago.'], maya: ['right', 330, 0, 'Maya can’t|sit still.'],
      priya: ['right', 470, 0, 'Priya has|twenty minutes.'], daniel: ['right', 330, 1, 'Daniel|can’t sleep.'], amara: ['center', 250, 0, 'Amara has|to decide.'],
      grace: ['left', 300, 0, 'Grace is|far from home.'], elijah: ['right', 330, 0, 'Elijah is|learning to|walk again.'], walter: ['left', 330, 0, 'Walter is|forgetting.'],
    };
    for (const w of WORDS) if (PLACE[w.slug][3].replace(/\|/g, ' ') !== w.who) throw new Error('film: the page now says ' + w.who);
    const put = (text, x, y, font, color, a, glow) => { g.globalAlpha = a; g.font = font; g.fillStyle = color; for (let i = 0; i < (glow ? 2 : 1); i++) { g.shadowColor = glow || 'transparent'; g.shadowBlur = glow ? 30 : 0; g.fillText(text, x, y); } g.shadowBlur = 0; };
    function write(p) {
      const at = Math.round(p), w = WORDS[((at % 12) + 12) % 12], a = 1 - ss(0.18, 0.28, Math.abs(p - at));
      if (a > 0) {
        const [side, top, light, who] = PLACE[w.slug], x = { left: 84, center: W / 2, right: W - 84 }[side], color = light ? '#f8f8f6' : DARK, glow = light ? 'rgba(20,30,60,.6)' : 'rgba(246,242,232,.75)';
        g.textAlign = side; put(w.when, x, top, '400 38px Lato', color, a, glow);
        who.split('|').forEach((line, i) => put(line, x, top + 80 + i * 82, '400 80px "Cormorant Garamond"', color, a, glow));
      }
      const u = ((p % 12) + 12) % 12 - 11, b = ss(0.4, 0.46, u) * (1 - ss(0.64, 0.74, u));
      if (b > 0) { g.textAlign = 'center'; put('The new year', W / 2, 836, '400 112px "Cormorant Garamond"', DARK, b); put('is still blank.', W / 2, 948, '400 112px "Cormorant Garamond"', DARK, b); put('pilgrimapp.org/year', W / 2, 1046, '400 40px Lato', '#6e4f27', b); }
      g.globalAlpha = 1;
    }
    async function frame(i) {
      for (const [n, [t, p]] of FRAMES[i].entries()) {
        FILM.t = t; fall.at(p + 12);
        for (let tries = 0; !fall.ready(); tries++) { if (tries > 400) throw new Error('film: a painting never came, at ' + t); await new Promise((r) => setTimeout(r, 15)); fall.at(p + 12); }
        if (lost) throw new Error('film: the browser lost its picture, at ' + t);
        o.drawImage(sheet, 0, 0); o.drawImage(air, 0, 0);
        g.globalAlpha = 1 / (n + 1); g.drawImage(one, 0, 0); // so that each of the four exposures weighs the same
      }
      write(FRAMES[i][0][1]);
    }
    const send = (path, body) => fetch('/' + path, { method: 'POST', body });
    if (ask.has('stills')) for (const i of ask.get('stills').split(',').map(Number)) { await frame(i); await send('still-' + String((i / 30).toFixed(1)).padStart(4, '0'), await new Promise((r) => film.toBlob(r, 'image/jpeg', 0.93))); }
    else for (let i = +ask.get('from'); i < +ask.get('to'); i++) { await frame(i); await send('frame', g.getImageData(0, 0, W, H, { pixelFormat: 'rgba-unorm8' }).data); }
    await send('done', '');
  } catch (e) { fetch('/failed', { method: 'POST', body: e.stack || String(e) }); }
})();
