/* The brush, off the page's own thread. */
importScripts('brush/engine.js', 'brush/compose.js', 'brush/scenes.js', 'brush/marks.js', 'moon-core.js', 'moon-paint.js');
onmessage = function (e) {
  var job = e.data, picture = moonPaint(job.moon, job.notes, job.now, job.bare), image = picture.transferToImageBitmap();
  postMessage({ id: job.id, image: image, ground: picture.ground, last: true }, [image]);
};
