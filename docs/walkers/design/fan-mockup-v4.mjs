import fs from 'fs';
const W=[["Jan","Walter is forgetting.",0.0,"#9FB3C8"],["Feb","Ben is ninety days sober.",0.25,"#A9B7C6"],["Mar","Sarah has something to write.",0.5,"#C9C7A8"],["Apr","John lost his wife.",0.75,"#C7D0A9"],["May","Tomás is walking to Santiago.",0.95,"#E6C989"],["Jun","Maya can't sit still.",0.15,"#EBCB8B"],["Jul","Grace is far from home.",0.4,"#E8B07A"],["Aug","Daniel can't sleep.",0.6,"#B8A9D9"],["Sep","Amara has to decide.",0.85,"#D9A066"],["Oct","Priya has twenty minutes.",0.05,"#D48A62"],["Nov","Elijah is learning to walk again.",0.3,"#B9A08A"],["Dec","Rosa walks the same road every day.",0.55,"#A8B4C4"]];
const r=s=>{let x=Math.sin(s*937.1)*10000;return x-Math.floor(x)};
const sx=20,sy=330,bx=170,lit=10,read=[2,7];
const TIP=560, MOON=586, MON=602, TXT=640; // shared columns => left-aligned
let s='',defs=`<defs><filter id="soft" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="5"/></filter><filter id="softtxt" x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation="6"/></filter></defs>`;
s+=`<path d="M${sx} ${sy+40} C70 ${sy+30} 120 ${sy} ${bx} ${sy}" class="you"/>`;
let tips=[];
W.forEach(([m,n,ph,col],i)=>{
 const ey=40+i*48;
 // branch to x=480, then personal route squiggle within 480..TIP, ending exactly at TIP,ey
 let d=`M${bx} ${sy} C${bx+90} ${sy+(ey-sy)*0.08} ${bx+190+r(i)*40} ${ey+(r(i+3)-.5)*30} 470 ${ey}`;
 let x=470;const steps=4;for(let k=1;k<=steps;k++){const nx=470+(TIP-470)*k/steps;const ny=k===steps?ey:ey+(r(i*13+k)-.5)*18;d+=` Q${(x+nx)/2} ${ey+(r(k+i*3)-.5)*20} ${nx} ${ny}`;x=nx;}
 tips.push(ey);
 if(i===lit){ s+=`<path d="${d}" class="halo" filter="url(#soft)"/>`; s+=`<text x="${TXT}" y="${ey+5}" class="lbl halotxt" filter="url(#softtxt)">${n}</text>`;}
 const cls=i===lit?'t lit':read.includes(i)?'t read':'t';
 s+=`<path d="${d}" class="${cls}" style="stroke:${i===lit?'#F3E6CC':col}"/>`;
 s+=`<g transform="translate(${MOON} ${ey})"><circle r="5" class="moonbg"/><path d="${moon(ph)}" class="moonlit"/></g>`;
 s+=`<text x="${MON}" y="${ey+4}" class="mo">${m}</text><text x="${TXT}" y="${ey+5}" class="lbl ${i===lit?'on':''}">${n}</text>`;
 if(i===lit) s+=`<text x="${TXT}" y="${ey+22}" class="tm">this month · “He walked like a man carrying a glass of water.”</text>`;
});
function moon(p){const R=5; if(p<0.03||p>0.97) return ''; const k=Math.cos(2*Math.PI*p); const rx=Math.abs(k)*R; const w=p<0.5; return `M0 ${-R} A${R} ${R} 0 0 ${w?1:0} 0 ${R} A${rx} ${R} 0 0 ${(k>0)===w?0:1} 0 ${-R}Z`;}
// whisper crossing Oct->Aug, left of tips
const cy1=tips[9],cy2=tips[7];
const cp=`M520 ${cy1} C495 ${cy1-30} 495 ${cy2+30} 520 ${cy2}`;
s+=`<path d="${cp}" class="cross"/><circle r="2.2" class="mote"><animateMotion dur="8s" repeatCount="indefinite" path="${cp}"/></circle>`;
// yours: footsteps that light ahead in sequence, heading down beneath the fan
const P0=[bx,sy],P1=[bx+30,sy+120],P2=[bx-40,sy+260],P3=[bx+40,sy+420];
const bez=t=>[0,1].map(j=>(1-t)**3*P0[j]+3*(1-t)**2*t*P1[j]+3*(1-t)*t*t*P2[j]+t**3*P3[j]);
const N=22;let steps='';
for(let k=1;k<=N;k++){const t=k/N;const [x,y]=bez(t);const [x2,y2]=bez(Math.min(1,t+0.01));const ang=Math.atan2(y2-y,x2-x);const off=(k%2?1:-1)*4;
 const px=x+Math.cos(ang+Math.PI/2)*off, py=y+Math.sin(ang+Math.PI/2)*off;
 steps+=`<ellipse cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" rx="1.6" ry="2.6" transform="rotate(${(ang*180/Math.PI+90).toFixed(0)} ${px.toFixed(1)} ${py.toFixed(1)})" class="step" style="animation-delay:${(k*0.32).toFixed(2)}s"/>`;}
const [lx,ly]=bez(0.55);
s+=`<g class="yours">${steps}</g><text x="${lx+34}" y="${ly}" class="lbl yourslbl">and yours —</text>`;
const html=`<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;1,400&family=Lato:wght@400&display=swap" rel="stylesheet">
<style>
.scene{background:radial-gradient(ellipse at 70% 15%,rgba(40,48,82,.65),transparent 60%),#121521;color:#F0EBE1;border-radius:10px;padding:28px;overflow:hidden}
.scene .k{font:400 11px Lato,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:#C9C1B6;margin:0 0 8px}
.scene h4{font:400 32px/1.15 'Cormorant Garamond',serif;margin:0 0 8px;color:#F0EBE1}.scene h4 em{font-style:italic}
.scene p.b{font:15px/1.5 Lato,sans-serif;color:#C9C1B6;max-width:32ch;margin:0 0 12px}
.scene a{color:#F0EBE1;font:italic 18px 'Cormorant Garamond',serif;text-underline-offset:3px}
.grid{display:grid;grid-template-columns:minmax(220px,1fr) 2.6fr;gap:12px;align-items:start}
svg{width:100%;height:auto;display:block}
.t{fill:none;stroke-width:1.1;stroke-opacity:.45;stroke-linecap:round}.t.read{stroke-opacity:1;stroke-width:1.7}.t.lit{stroke-width:1.8;stroke-opacity:.95}
.halo{fill:none;stroke:#F6DDB0;stroke-width:9;stroke-linecap:round;opacity:.22;animation:moonglow 9s ease-in-out infinite}
.halotxt{fill:#F6DDB0;opacity:.35;animation:moonglow 9s ease-in-out infinite}
@keyframes moonglow{0%,100%{opacity:.16}50%{opacity:.34}}
.you{fill:none;stroke:#F0EBE1;stroke-width:2.2;stroke-linecap:round}
.moonbg{fill:#2A3048}.moonlit{fill:#E6DFD3}
.mo{fill:#8F897F;font:10px Lato,sans-serif;letter-spacing:.12em;text-transform:uppercase}
.lbl{fill:#E6DFD3;font:italic 17px 'Cormorant Garamond',serif}.lbl.on{fill:#FFF8EC}
.tm{fill:#A49E93;font:italic 13px 'Cormorant Garamond',serif}
.cross{fill:none;stroke:#E6DFD3;stroke-opacity:.3;stroke-width:.8;stroke-dasharray:1.5 4}
.mote{fill:#FFF3D6;opacity:.8}
.step{fill:#E8A87C;opacity:.12;animation:step 7.04s ease-in-out infinite}
@keyframes step{0%{opacity:.12}6%{opacity:.85}30%{opacity:.25}100%{opacity:.12}}
.yourslbl{fill:#E8A87C;opacity:.8}
@media (prefers-reduced-motion:reduce){.halo,.halotxt,.step{animation:none}.mote{display:none}}
</style>
<h2>Round four</h2>
<p class="subtitle">Left-aligned columns (moon · month · sentence) with every branch ending on the same line. November now has a slow moonlit glow on its branch and words, no dot. Read chapters (Sarah, Daniel) are fully inked. <i>And yours</i> is now a trail of faint footsteps heading down into the next scene; they light one after another, ahead of you, then settle.</p>
<div class="scene"><div class="grid"><div><p class="k">09 · Others</p><h4>Everyone walks it <em>differently</em>.</h4><p class="b">Twelve people, one year of walks. What each one carried, and how they walked with it.</p><a href="#">Read their walks →</a></div>
<svg viewBox="0 0 1000 780">${defs}${s}</svg></div></div>`;
fs.writeFileSync(process.argv[2],html);
