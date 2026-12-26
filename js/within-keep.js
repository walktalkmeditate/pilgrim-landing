/* Within: what a visitor takes away. A picture, a print large enough to frame, or a moving
 * picture that ends as it began. Each is drawn again on a sheet of its own, on the visitor's
 * own device, and handed to them there. window.WithinKeep.
 */
(function () {
  'use strict';
  const C = window.WithinCore, coarse = matchMedia('(pointer: coarse)').matches;

  // A sheet nobody sees, with a brush of its own.
  function studio(w, h, road, tone) {
    const ink = document.createElement('canvas'), hands = document.createElement('canvas');
    ink.width = hands.width = w; ink.height = hands.height = h;
    const brush = window.WithinBrush(ink); if (!brush) return null;
    const gl = brush.gl; if (gl.drawingBufferWidth !== w || gl.drawingBufferHeight !== h || Math.max(w, h) > gl.getParameter(gl.MAX_TEXTURE_SIZE)) { free(); return null; }
    function free() { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); ink.width = hands.width = 1; }
    brush.road(road); brush.wash(tone);
    return { ink: ink, hands: hands, pen: hands.getContext('2d'), brush: brush, free: free, larger: Math.max(0, Math.log2(w / 1600)) };
  }
  function page(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  // The drawing on its paper, and small beneath it what it is.
  function mount(c, sheet, tone, words) {
    const g = c.getContext('2d'), w = c.width, y = sheet.ink.height;
    g.fillStyle = C.PAPER[tone.night ? 'dark' : 'light']; g.fillRect(0, 0, w, c.height); g.drawImage(sheet.ink, 0, 0); g.drawImage(sheet.hands, 0, 0);
    g.textAlign = 'center'; g.fillStyle = 'rgb(' + tone.line + ')'; g.font = Math.round(w * 0.034) + 'px "Cormorant Garamond", Georgia, serif'; g.fillText(words, w / 2, y + w * 0.035);
    g.fillStyle = 'rgba(' + tone.line + ',.62)'; g.font = Math.round(w * 0.017) + 'px Lato, sans-serif'; g.fillText('pilgrimapp.org/within', w / 2, y + w * 0.069);
  }
  const foot = (w) => Math.round(w * 0.105);
  // The words are written in the page's own hand, if it has come. Without a network they are written in another.
  function hand() { return Promise.race([Promise.all(['32px "Cormorant Garamond"', '16px Lato'].map(function (f) { return document.fonts.load(f); })).catch(function () {}), new Promise(function (r) { setTimeout(r, 1500); })]); }

  async function still(w, h, scene, tone, words) {
    await hand(); const sheet = studio(w, h - foot(w), scene.road, tone); if (!sheet) return null;
    let c;
    try { c = page(w, h); const s = scene.copy(); s.ripen(); window.WithinPaint(sheet, s, tone, 0, w / 900); mount(c, sheet, tone, words); } finally { sheet.free(); }
    return new Promise(function (done) { try { c.toBlob(function (b) { c.width = 1; done(b); }, 'image/png'); } catch (e) { done(null); } });
  }
  function picture(scene, tone, words) { return still(1600, 2000, scene, tone, words); }
  // 16 by 20 inches at 300 dots to the inch, or as large as the device can.
  async function print(scene, tone, words) {
    for (const w of coarse ? [3200, 2400] : [4800, 3600, 2400]) { const b = await still(w, w * 1.25, scene, tone, words); if (b) return { blob: b, width: w }; }
    return null;
  }

  const KINDS = [['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.640028,mp4a.40.2', 'mp4'], ['video/mp4', 'video/mp4', 'mp4'], ['video/webm;codecs=vp9', 'video/webm;codecs=vp9,opus', 'webm'], ['video/webm', 'video/webm', 'webm']];
  // What this browser can record, silent (0) or with sound (1).
  function kind(heard) { return window.MediaRecorder && HTMLCanvasElement.prototype.captureStream ? KINDS.find(function (k) { return MediaRecorder.isTypeSupported(k[heard]); }) : undefined; }

  const RATE = 48000, RING = 5.5; // RING: seconds, as long as a bell is heard
  // A film's bells, made before it is drawn and heard only in it. Where it goes round, what still rings at its end is heard
  // over its beginning. Where it does not, it dies away.
  async function bells(ctx, loop) {
    const scene = loop.scene;
    const off = new OfflineAudioContext(1, Math.ceil((loop.seconds + RING) * RATE), RATE), n = Math.round(loop.seconds * RATE), round = !scene.road.mixed || scene.name === 'snow';
    scene.chimes(loop).forEach(function (b) { window.WalkSound.strike(off, b[1], b[2], b[0]); });
    const all = (await off.startRendering()).getChannelData(0), song = ctx.createBuffer(1, n, RATE), out = song.getChannelData(0);
    let most = 0; for (let i = 0; i < n; i++) { out[i] = round ? all[i] + (all[i + n] || 0) : all[i] * Math.min(1, (n - i) / RATE); most = Math.max(most, Math.abs(out[i])); }
    const loud = most ? Math.min(6, 0.5 / most) : 0; for (let i = 0; i < n; i++) out[i] *= loud;
    const src = ctx.createBufferSource(), to = ctx.createMediaStreamDestination(); src.buffer = song; src.connect(to);
    return { src: src, track: to.stream.getAudioTracks()[0] };
  }
  // It is recorded as it plays, so it takes as long to make as it does to watch. ended() says when to give up.
  async function moving(scene, tone, words, on, ended) {
    // A browser lets a page make sound only as it is pressed, so this comes before any waiting.
    const Ctx = window.AudioContext || window.webkitAudioContext, ctx = Ctx && window.OfflineAudioContext && window.WalkSound && kind(1) ? new Ctx() : null, awake = ctx && ctx.resume().catch(function () {}), hush = function () { if (ctx) ctx.close(); };
    await hand(); const W = 1080, H = 1350, sheet = kind(0) && studio(W, H - foot(W), scene.road, tone); if (!sheet) { hush(); return null; }
    const c = page(W, H), loop = scene.loop(); let song = null;
    if (ctx) { await Promise.race([awake, new Promise(function (r) { setTimeout(r, 800); })]); if (ctx.state === 'running') song = await bells(ctx, loop).catch(function (e) { console.error(e); return null; }); }
    const k = kind(song ? 1 : 0), type = k[song ? 1 : 0], stream = c.captureStream(30), draw = function (e) { loop.at(e); window.WithinPaint(sheet, loop.scene, tone, 0, W / 900); mount(c, sheet, tone, words); };
    if (song) stream.addTrack(song.track);
    draw(0);
    return new Promise(function (done, fail) {
      const parts = [], rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 11e6, audioBitsPerSecond: 128e3 }); let was = 0, gone = 0, began = 0, heard = !!song, stuck = 0;
      const over = function (v) { document.removeEventListener('visibilitychange', away); sheet.free(); hush(); done(v); };
      // Nothing is drawn while the page is out of sight, so nothing is recorded either.
      const away = function () { if (document.hidden && rec.state === 'recording') { rec.pause(); if (song) ctx.suspend(); } else if (!document.hidden && rec.state === 'paused') { was = 0; rec.resume(); if (song) ctx.resume().catch(function () {}); } };
      rec.ondataavailable = function (e) { if (e.data.size) parts.push(e.data); };
      rec.onerror = function (e) { document.removeEventListener('visibilitychange', away); sheet.free(); hush(); fail(e.error || new Error('not recorded')); };
      rec.onstop = function () { over(ended() ? null : { blob: new Blob(parts, { type: type.split(';')[0] }), ext: k[2], seconds: loop.seconds }); };
      document.addEventListener('visibilitychange', away); rec.start(1000); if (song) { song.src.start(); began = ctx.currentTime; } away();
      requestAnimationFrame(function go(now) {
        if (ended()) { rec.stop(); return; }
        const by = was ? Math.min(0.1, (now - was) / 1000) : 0; was = now;
        // The drawing keeps time with its bells. If they are cut off, by a call or a lock screen, it goes on without them.
        if (heard && ctx.currentTime - began > gone) { gone = ctx.currentTime - began; stuck = 0; }
        else if (heard && (stuck += by) > 0.7) { heard = false; song.src.disconnect(); }
        if (!heard) gone += by;
        const e = gone / loop.seconds; if (e >= 1) { rec.stop(); return; }
        draw(e); on(e); requestAnimationFrame(go);
      });
    });
  }

  function give(blob, name) {
    const file = new File([blob], name, { type: blob.type });
    if (coarse && navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file] }).catch(function (e) { if (e.name === 'NotAllowedError') down(); else if (e.name !== 'AbortError') throw e; });
    function down() { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000); }
    down(); return Promise.resolve();
  }
  window.WithinKeep = { picture: picture, print: print, moving: moving, canMove: function () { return !!kind(0); }, give: give };
})();
