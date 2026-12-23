/* The brush, off the page's own thread. */
importScripts('brush/engine.js', 'brush/compose.js', 'brush/scenes.js', 'brush/marks.js', 'draw-core.js', 'draw-paint.js');
onmessage = function (e) {
  var sheet = drawPaint(e.data.strokes, e.data.when, e.data.seed), image = sheet.transferToImageBitmap();
  postMessage({ id: e.data.id, image: image }, [image]);
};
