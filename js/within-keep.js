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

  const KINDS = [['video/mp4;codecs=avc1.640028', 'mp4'], ['video/mp4', 'mp4'], ['video/webm;codecs=vp9', 'webm'], ['video/webm', 'webm']];
  function kind() { return window.MediaRecorder && HTMLCanvasElement.prototype.captureStream ? KINDS.find(function (k) { return MediaRecorder.isTypeSupported(k[0]); }) : undefined; }
  // It is recorded as it plays, so it takes as long to make as it does to watch. ended() says when to give up.
  async function moving(scene, tone, words, on, ended) {
    await hand(); const W = 1080, H = 1350, k = kind(), sheet = k && studio(W, H - foot(W), scene.road, tone); if (!sheet) return null;
    const c = page(W, H), loop = scene.loop(), draw = function (e) { loop.at(e); window.WithinPaint(sheet, loop.scene, tone, 0, W / 900); mount(c, sheet, tone, words); };
    draw(0);
    return new Promise(function (done, fail) {
      const parts = [], rec = new MediaRecorder(c.captureStream(30), { mimeType: k[0], videoBitsPerSecond: 11e6 }); let was = 0, gone = 0;
      const over = function (v) { document.removeEventListener('visibilitychange', away); sheet.free(); done(v); };
      // Nothing is drawn while the page is out of sight, so nothing is recorded either.
      const away = function () { if (document.hidden && rec.state === 'recording') rec.pause(); else if (!document.hidden && rec.state === 'paused') { was = 0; rec.resume(); } };
      rec.ondataavailable = function (e) { if (e.data.size) parts.push(e.data); };
      rec.onerror = function (e) { document.removeEventListener('visibilitychange', away); sheet.free(); fail(e.error || new Error('not recorded')); };
      rec.onstop = function () { over(ended() ? null : { blob: new Blob(parts, { type: k[0].split(';')[0] }), ext: k[1], seconds: loop.seconds }); };
      document.addEventListener('visibilitychange', away); rec.start(1000); away();
      requestAnimationFrame(function go(now) {
        if (ended()) { rec.stop(); return; }
        gone += was ? Math.min(0.1, (now - was) / 1000) : 0; was = now;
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
  window.WithinKeep = { picture: picture, print: print, moving: moving, canMove: function () { return !!kind(); }, give: give };
})();
