const { W, H } = Emaki;
const out = {};
for (const w of WALKERS) {
  const sheet = Scenes.paint(YEAR.PLAN[w.slug].scene, YEAR.month(w)).render(), v = document.createElement('canvas');
  v.width = W; v.height = H; v.getContext('2d').drawImage(sheet, 0, 0);
  out[w.slug] = v.toDataURL('image/png');
}
const pre = document.createElement('pre'); pre.id = 'out'; pre.textContent = JSON.stringify(out); document.body.append(pre);
