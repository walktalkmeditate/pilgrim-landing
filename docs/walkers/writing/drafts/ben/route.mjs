const pts = [
  [45.0563,-92.8058,210],[45.0571,-92.8060,210],[45.0579,-92.8062,211],[45.0587,-92.8063,211],
  [45.0595,-92.8065,212],[45.0601,-92.8070,216],[45.0604,-92.8077,232],[45.0607,-92.8085,245],
  [45.0616,-92.8083,246],[45.0625,-92.8085,248],[45.0633,-92.8084,249],[45.0642,-92.8085,250],
  [45.0651,-92.8084,252],[45.0660,-92.8084,253],[45.0668,-92.8082,254],[45.0677,-92.8084,256],
  [45.0686,-92.8083,257],[45.0694,-92.8084,258],[45.0703,-92.8083,260],[45.0712,-92.8083,261],
  [45.0711,-92.8091,261],[45.0710,-92.8103,260],
  [45.0701,-92.8103,259],[45.0692,-92.8104,258],[45.0683,-92.8102,256],[45.0674,-92.8102,255],
  [45.0665,-92.8100,254],[45.0656,-92.8101,252],[45.0647,-92.8102,251],[45.0638,-92.8101,249],
  [45.0629,-92.8102,248],[45.0620,-92.8101,246],
  [45.0606,-92.8098,240],[45.0592,-92.8090,232],[45.0578,-92.8080,222],[45.0566,-92.8070,213],[45.0563,-92.8058,210],
];
const R=6371008.8, rad=d=>d*Math.PI/180;
const hav=(a,b)=>{const dLat=rad(b[0]-a[0]),dLon=rad(b[1]-a[1]);const h=Math.sin(dLat/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(dLon/2)**2;return 2*R*Math.asin(Math.sqrt(h));};
let d=0, asc=0; const cum=[0];
for(let i=1;i<pts.length;i++){d+=hav(pts[i-1],pts[i]);cum.push(d);if(pts[i][2]>pts[i-1][2])asc+=pts[i][2]-pts[i-1][2];}
const n=pts.length; console.log('n',n,'dist',Math.round(d),'ascent',asc);
const active = Number(process.argv[2]||2760);
const idx=at=>Math.round(at/active*(n-1));
const cairnIdx=19; const cairnAt=Math.round(cairnIdx/(n-1)*active);
console.log('active',active,'cairnAt',cairnAt,'idx',idx(cairnAt),'distToBoulder',hav(pts[idx(cairnAt)],[45.0712,-92.8083]).toFixed(1));
for(const i of [3,7,19,26]) console.log('idx',i,'at',Math.round(i/(n-1)*active),'clock',Math.floor(i/(n-1)*active/60),'cum m',Math.round(cum[i]));
console.log(JSON.stringify(pts.map(([lat,lon,alt])=>({lat,lon,alt}))));
