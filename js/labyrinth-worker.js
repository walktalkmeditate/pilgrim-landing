/* The sand of a labyrinth, worked out off the page's own thread so that nothing on the page stops moving meanwhile. */
importScripts('labyrinth-core.js');
onmessage = function (e) {
  const j = e.data, sand = LabyrinthCore.sand(LabyrinthCore.garden(j.n, j.seed, j.index, j.shape), j.w, j.h);
  postMessage({ id: j.id, sand: sand }, [sand.slopes.buffer, sand.facts.buffer, sand.rocks.buffer]);
};
