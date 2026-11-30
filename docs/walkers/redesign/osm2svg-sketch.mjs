import fs from 'fs';
const [,,inp,lat0,lon0,out]=process.argv;
const LAT0=+lat0,LON0=+lon0,K=Math.cos(LAT0*Math.PI/180),M=111320;
const P=g=>[ (g.lon-LON0)*K*M, -(g.lat-LAT0)*M ];
const data=JSON.parse(fs.readFileSync(inp));
function rdp(pts,eps){if(pts.length<3)return pts;let dm=0,ix=0;const[a,b]=[pts[0],pts[pts.length-1]];const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;for(let i=1;i<pts.length-1;i++){const d=Math.abs(dy*pts[i][0]-dx*pts[i][1]+b[0]*a[1]-b[1]*a[0])/L;if(d>dm){dm=d;ix=i}}return dm>eps?[...rdp(pts.slice(0,ix+1),eps).slice(0,-1),...rdp(pts.slice(ix),eps)]:[a,b];}
const d=(pts,close)=>'M'+pts.map(p=>p.map(v=>Math.round(v)).join(' ')).join('L')+(close?'Z':'');
const R=2600, near=pts=>pts.some(([x,y])=>Math.abs(x)<R&&Math.abs(y)<R);
const MAJ=/^(motorway|trunk|primary|secondary|tertiary)(_link)?$/, RES=/^(residential|unclassified|living_street|service)$/, FOOT=/^(footway|path|steps|pedestrian|cycleway|track)$/;
const out_={major:[],res:[],foot:[],water:[]};
const rings=[];
for(const e of data.elements){
  if(e.type==='way'&&e.tags?.highway&&e.geometry){const pts=rdp(e.geometry.map(P),1.5);if(!near(pts))continue;const h=e.tags.highway;const k=MAJ.test(h)?'major':RES.test(h)?'res':FOOT.test(h)?'foot':null;if(k)out_[k].push(d(pts));}
  else if(e.type==='way'&&e.tags?.natural==='water'&&e.geometry){rings.push(e.geometry.map(P));}
  else if(e.type==='relation'&&e.members){const segs=e.members.filter(m=>m.role==='outer'&&m.geometry).map(m=>m.geometry.map(P));
    while(segs.length){let ring=segs.shift();let grew=true;while(grew){grew=false;for(let i=0;i<segs.length;i++){const s=segs[i],end=ring[ring.length-1],eq=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<0.5;if(eq(end,s[0])){ring=ring.concat(s.slice(1));}else if(eq(end,s[s.length-1])){ring=ring.concat(s.slice(0,-1).reverse());}else continue;segs.splice(i,1);grew=true;break;}}rings.push(ring);}}
}
for(const r of rings){const pts=rdp(r,3);if(near(pts))out_.water.push(d(pts,true));}
fs.writeFileSync(out,JSON.stringify(out_));
console.log(Object.fromEntries(Object.entries(out_).map(([k,v])=>[k,v.length])),fs.statSync(out).size);
