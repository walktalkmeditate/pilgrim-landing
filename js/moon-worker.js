/* The brush, off the page's own thread. */
importScripts('brush/engine.js', 'brush/compose.js', 'brush/scenes.js', 'brush/marks.js', 'moon-core.js', 'moon-paint.js');
onmessage = function (e) {
  var job = e.data, image = moonPaint(job.moon, job.notes, job.now).transferToImageBitmap();
  postMessage({ id: job.id, image: image, last: true }, [image]);
};
