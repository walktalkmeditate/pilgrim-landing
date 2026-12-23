/* The brush, off the page's own thread. */
importScripts('brush/engine.js', 'brush/compose.js', 'brush/scenes.js', 'brush/marks.js', 'draw-core.js', 'draw-paint.js');
onmessage = function (e) {
  var job = e.data;
  function hand(sheet, of, last) { var image = sheet.transferToImageBitmap(); postMessage({ id: job.id, image: image, of: of, last: last }, [image]); }
  hand(drawPaint(job.strokes, job.when, job.seed, job.parts ? function (sheet, of) { hand(sheet, of, false); } : null, job.alone), [], true);
};
