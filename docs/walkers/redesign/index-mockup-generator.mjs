import fs from 'fs';
const R='/Users/rubberduck/GitHub/momentmaker/pilgrim-landing/';const SP=process.argv[2];
const {sealSvg}=await import(R+'scripts/walkers/template.mjs');
const slugs=['rosa','ben','sarah','john','tomas','maya','priya','daniel','amara','grace','elijah','walter'];
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const tint=['#A9C1D9','#B4C3D6','#D6D3AE','#C9D7A6','#EBCB8B','#F0D48E','#EDB57E','#BFAEE3','#E2A66A','#DE9068','#C7AC92','#B0BCCD'];
const bg={dawn:'#1C1D21',day:'#1E1D1A',golden:'#221D16',dusk:'#1D1A21',night:'#121419'};
const W=400,H=300;
function rdp(pts,eps){if(pts.length<3)return pts;let dm=0,ix=0;const[a,b]=[pts[0],pts[pts.length-1]];const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;for(let i=1;i<pts.length-1;i++){const d=Math.abs(dy*pts[i][0]-dx*pts[i][1]+b[0]*a[1]-b[1]*a[0])/L;if(d>dm){dm=d;ix=i}}return dm>eps?[...rdp(pts.slice(0,ix+1),eps).slice(0,-1),...rdp(pts.slice(ix),eps)]:[a,b];}
const plates=slugs.map((s,i)=>{
 const w=JSON.parse(fs.readFileSync(R+`walkers/_src/${s}/walk.json`));
 const lat0=w.route.reduce((a,p)=>a+p.lat,0)/w.route.length,k=Math.cos(lat0*Math.PI/180);
 const pr=(lat,lon)=>[lon*k,-lat];
 const rp=w.route.map(p=>pr(p.lat,p.lon));const xs=rp.map(p=>p[0]),ys=rp.map(p=>p[1]);
 let mnx=Math.min(...xs),mxx=Math.max(...xs),mny=Math.min(...ys),mxy=Math.max(...ys);
 const pad=0.22;const sc=Math.min(W*(1-2*pad)/(mxx-mnx||1e-6),H*(1-2*pad)/(mxy-mny||1e-6));
 const cx=(mnx+mxx)/2,cy=(mny+mxy)/2;const T=([x,y])=>[W/2+(x-cx)*sc,H/2+(y-cy)*sc];
 const inb=pts=>pts.some(([x,y])=>x>-20&&x<W+20&&y>-20&&y<H+20);
 const D=pts=>'M'+pts.map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L');
 const osm=JSON.parse(fs.readFileSync(`${SP}/osm/${s}.json`));
 const out={maj:[],res:[],foot:[],water:[],river:[]};
 for(const e of osm.elements){if(!e.geometry&&!e.members)continue;
  if(e.type==='way'&&e.tags?.highway){const pts=rdp(e.geometry.filter(Boolean).map(g=>T(pr(g.lat,g.lon))),0.5);if(!inb(pts))continue;const h=e.tags.highway;const c=/^(motorway|trunk|primary|secondary|tertiary)/.test(h)?'maj':/^(residential|unclassified|living_street|service)$/.test(h)?'res':/^(footway|path|steps|pedestrian|cycleway|track|bridleway)$/.test(h)?'foot':null;if(c)out[c].push(D(pts));}
  else if(e.type==='way'&&e.tags?.waterway){const pts=rdp(e.geometry.filter(Boolean).map(g=>T(pr(g.lat,g.lon))),0.6);if(inb(pts))out.river.push(D(pts));}
  else if(e.type==='way'&&e.tags?.natural==='water'){const pts=rdp(e.geometry.filter(Boolean).map(g=>T(pr(g.lat,g.lon))),0.6);if(inb(pts))out.water.push(D(pts)+'Z');}
  else if(e.type==='relation'){for(const m of e.members.filter(m=>m.role==='outer'&&m.geometry)){const pts=rdp(m.geometry.filter(Boolean).map(g=>T(pr(g.lat,g.lon))),0.6);if(inb(pts))out.water.push(D(pts));}}
 }
 const route=D(rp.map(T));const st=T(rp[0]);
 const read=['rosa','ben','sarah'].includes(s), now=s==='elijah';
 const seal=read?sealSvg(w,{idPrefix:'p'+s,size:40}).svg:'';
 const hr=new Date(w.start).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:w.place.timeZone}).toLowerCase().replace(' ','');
 return `<a class="plate${now?' now':''}${read?' read':''}" href="#" style="--t:${tint[i]};--bg:${bg[w.light]||bg.day}">
 <svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><g class="bm">${out.water.map(d=>`<path class="wa" d="${d}"/>`).join('')}${out.river.map(d=>`<path class="rv" d="${d}"/>`).join('')}${out.res.map(d=>`<path class="rs" d="${d}"/>`).join('')}${out.maj.map(d=>`<path class="mj" d="${d}"/>`).join('')}${out.foot.map(d=>`<path class="ft" d="${d}"/>`).join('')}</g>
 <path class="glow" d="${route}"/><path class="rt" d="${route}" pathLength="1"/><circle cx="${st[0].toFixed(1)}" cy="${st[1].toFixed(1)}" r="4" class="st"/></svg>
 ${seal?`<span class="seal">${seal}</span>`:''}
 <span class="txt"><span class="pm">${MON[i].toUpperCase()}${now?' · <em>this month</em>':''}</span><span class="ps">${w.sentence}</span><span class="pf">${w.firstLine}</span><span class="pd">${w.place.name} · ${hr} · ${(w.distance/1609.34).toFixed(1)} mi</span></span></a>`;
});
const html=`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Twelve Walkers — index mockup</title>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,400&family=Lato:wght@400;700&display=swap" rel="stylesheet">
<style>
:root{--ink:#F0EBE1;--fog:#948E88;--stone:#B8976E;--dawn:#D4A87A;--serif:'Cormorant Garamond',Georgia,serif;--ui:Lato,system-ui,sans-serif}
*{box-sizing:border-box}body{margin:0;background:#15130F;color:var(--ink)}a{color:inherit;text-decoration:none;border:0}
.back{position:fixed;z-index:9;top:1.5rem;left:1.5rem;font:400 .75rem var(--ui);letter-spacing:.05em;color:var(--fog)}.back:hover{color:var(--stone)}
.wrap{max-width:1280px;margin:0 auto;padding:0 clamp(16px,4vw,48px)}
.cover{padding:clamp(90px,14vh,150px) 0 48px;display:grid;grid-template-columns:1.7fr 1fr;gap:48px;align-items:end}
.k{font:700 11px var(--ui);letter-spacing:.22em;color:var(--dawn)}
h1{font:300 clamp(44px,6.4vw,88px)/.98 var(--serif);margin:16px 0 0}
.lede{font:italic 400 21px/1.5 var(--serif);color:#C9C1B6;margin:0}
.lede small{display:block;margin-top:18px;font:400 12px var(--ui);font-style:normal;color:var(--fog);letter-spacing:.04em}
.yr{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;padding-bottom:40px}
.plate{position:relative;display:flex;flex-direction:column;border-radius:14px;overflow:hidden;background:var(--bg);box-shadow:0 0 0 1px rgba(240,235,225,.06);transition:transform .5s cubic-bezier(.2,.7,.2,1),box-shadow .5s}
.plate:hover,.plate:focus-visible{transform:translateY(-4px);box-shadow:0 0 0 1px color-mix(in srgb,var(--t) 45%,transparent),0 24px 50px rgba(0,0,0,.5)}
.plate svg{display:block;width:100%;aspect-ratio:4/3}
.bm{opacity:.9}.wa{fill:#243038;stroke:none}.rv{fill:none;stroke:#2A3842;stroke-width:3;stroke-linecap:round}.rs{fill:none;stroke:rgba(240,235,225,.07);stroke-width:2}.mj{fill:none;stroke:rgba(240,235,225,.12);stroke-width:3.4}.ft{fill:none;stroke:rgba(240,235,225,.1);stroke-width:.9;stroke-dasharray:3 3}
.glow{fill:none;stroke:var(--t);stroke-width:9;opacity:.14;stroke-linecap:round;stroke-linejoin:round;filter:blur(3px)}
.rt{fill:none;stroke:var(--t);stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1 1;stroke-dashoffset:0}
.plate:hover .rt,.plate:focus-visible .rt{animation:draw 2.4s cubic-bezier(.4,0,.2,1)}@keyframes draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
.st{fill:var(--t)}
.plate:not(.read):not(.now) .rt{opacity:.8}
.txt{display:flex;flex-direction:column;padding:16px 18px 20px;background:linear-gradient(to bottom,transparent,rgba(0,0,0,.18));flex:1}
.pm{font:700 10px var(--ui);letter-spacing:.22em;color:color-mix(in srgb,var(--t) 70%,#948E88)}.pm em{font-style:normal;color:var(--dawn);letter-spacing:.12em}
.ps{font:400 23px/1.15 var(--serif);margin-top:8px}.pf{font:italic 400 14.5px/1.45 var(--serif);color:#9D958B;margin-top:10px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.pd{margin-top:auto;padding-top:14px;font:400 11px var(--ui);color:#776F66;letter-spacing:.04em}
.plate.now{box-shadow:0 0 0 1px rgba(246,221,176,.35),0 0 60px rgba(246,221,176,.10)}
.plate.now:before{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(90% 60% at 50% 32%,rgba(246,221,176,.12),transparent 70%)}
.seal{position:absolute;top:12px;right:12px;width:40px;height:40px;opacity:.95;filter:drop-shadow(0 2px 6px rgba(0,0,0,.5))}.seal svg{width:40px;height:40px}
.foot{display:flex;justify-content:space-between;align-items:center;gap:24px;flex-wrap:wrap;border-top:1px solid rgba(240,235,225,.07);padding:40px 0 60px;margin-top:20px}
.foot p{font:italic 16px var(--serif);color:#8D857B;margin:0;max-width:520px}
.badges{display:flex;gap:12px}.app-store-badge,.google-play-badge{display:inline-flex;align-items:center;gap:.625rem;background:var(--ink);color:#1C1914;border-radius:8px;padding:.625rem 1.25rem;font-family:var(--ui);font-size:.8125rem}.app-store-badge-icon{font-size:1.25rem}.google-play-badge-icon{width:1.125rem;height:1.125rem}.app-store-badge-text,.google-play-badge-text{display:flex;flex-direction:column}.app-store-badge-sub,.google-play-badge-sub{font-size:.625rem;opacity:.8}.app-store-badge-name,.google-play-badge-name{font-size:1rem;font-weight:700}
.osm{font:400 10px var(--ui);color:#5f5850;padding-bottom:30px}
@media(max-width:1080px){.yr{grid-template-columns:repeat(3,1fr)}}
@media(max-width:780px){.yr{grid-template-columns:repeat(2,1fr)}.cover{grid-template-columns:1fr;gap:20px}}
@media(max-width:480px){.yr{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){.plate,.plate:hover{transition:none;transform:none}.plate:hover .rt{animation:none}}
</style></head><body>
<a class="back" href="#">← pilgrimapp.org</a>
<div class="wrap"><header class="cover"><div><div class="k">TWELVE WALKERS</div><h1>A year of walks,<br>one person at a time.</h1></div>
<p class="lede">Twelve people, one year. What each one carried, and how they walked with it.<small>Every line below is a real route, on its real streets.</small></p></header>
<main class="yr">${plates.join('')}</main>
<div class="foot"><p>Every walker here is a composite, written from the ways people walk with Pilgrim.</p><div class="badges"><a href="#" class="app-store-badge"><span class="app-store-badge-icon">&#63743;</span><span class="app-store-badge-text"><span class="app-store-badge-sub">Download on the</span><span class="app-store-badge-name">App Store</span></span></a><a href="#" class="google-play-badge"><svg class="google-play-badge-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M3 22V2l18 10L3 22z"/></svg><span class="google-play-badge-text"><span class="google-play-badge-sub">Get it on</span><span class="google-play-badge-name">Google Play</span></span></a></div></div>
<div class="osm">Map data © OpenStreetMap contributors</div></div></body></html>`;
fs.writeFileSync(process.argv[3],html);console.log('ok',(html.length/1024).toFixed(0)+'KB');
