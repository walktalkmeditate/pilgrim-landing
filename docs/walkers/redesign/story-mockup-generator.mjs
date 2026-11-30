import fs from 'fs';
const R='/Users/rubberduck/GitHub/momentmaker/pilgrim-landing/';
const SP=process.argv[2], OUT=process.argv[3];
const {assemblePrompt}=await import(R+'scripts/walkers/prompt.mjs');
const {promptInputFromWalk}=await import(R+'scripts/walkers/prompt-input.mjs');
const {sealSvg}=await import(R+'scripts/walkers/template.mjs');
const w=JSON.parse(fs.readFileSync(R+'walkers/_src/sarah/walk.json'));
const john=JSON.parse(fs.readFileSync(R+'walkers/_src/john/walk.json'));
const ben=JSON.parse(fs.readFileSync(R+'walkers/_src/ben/walk.json'));
const {inkPath}=await import(R+'scripts/walkers/ink-line.mjs');
const map=JSON.parse(fs.readFileSync(SP+'/map-sarah.json'));
const LAT0=45.0581,LON0=-92.8059,K=Math.cos(LAT0*Math.PI/180),M=111320;
const P=(lat,lon)=>[(lon-LON0)*K*M,-(lat-LAT0)*M];
const route=w.route.map(p=>[...P(p.lat,p.lon).map(v=>+v.toFixed(1)),p.alt]);
const prompt=assemblePrompt(promptInputFromWalk(w),w.prompt.style);
const reply=fs.readFileSync(R+'walkers/_src/sarah/reply.md','utf8').trim();
const seal=sealSvg(w,{idPrefix:'s',size:220}).svg;
const labels=[['St. Croix River',45.0560,-92.7995,'water'],['Lowell Park',45.0563,-92.8027,'park'],['Pioneer Park',45.0612,-92.8092,'park'],['Main St',45.0548,-92.8058,'street'],['Lift Bridge',45.0589,-92.8022,'street']].map(([t,la,lo,k])=>{const [x,y]=P(la,lo);return `<text x="${x.toFixed(0)}" y="${y.toFixed(0)}" class="lb lb-${k}">${t}</text>`}).join('');
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const DATA={route,rec:w.recordings,total:2700};
const html=`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Sarah — story mockup</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,400&family=Lato:wght@300;400;700&display=swap" rel="stylesheet">
<style>
:root{--parch:#1C1914;--parch2:#262118;--parch3:#30291F;--ink:#F0EBE1;--stone:#B8976E;--fog:#948E88;--dawn:#D4A87A;--rust:#C47E63;--moss:#95A888;--serif:'Cormorant Garamond',Georgia,serif;--ui:Lato,system-ui,sans-serif}
*{box-sizing:border-box}html,body{margin:0;background:#15130F;color:var(--ink)}
a{color:inherit;text-decoration:none;border:0}
.back{position:fixed;z-index:20;top:1.5rem;left:1.5rem;font:400 .75rem var(--ui);letter-spacing:.05em;color:var(--fog);transition:color .2s}.back:hover{color:var(--stone)}
/* stage */
.stage{position:sticky;top:0;height:100vh;height:100svh;overflow:hidden;z-index:0}
#map{position:absolute;inset:0;width:100%;height:100%;display:block;background:#1A1815}
.water{fill:#232A2E}.rd-major{fill:none;stroke:#3B3833;stroke-width:14;stroke-linecap:round}.rd-res{fill:none;stroke:#2E2C28;stroke-width:8;stroke-linecap:round}.rd-foot{fill:none;stroke:#3A3630;stroke-width:2;stroke-dasharray:6 6}
.lb{font:400 14px var(--ui);fill:#5B564F;letter-spacing:.08em;text-transform:uppercase}.lb-water{font:italic 400 26px var(--serif);fill:#4A575E;letter-spacing:.05em;text-transform:none}.lb-park{fill:#6E6A5C}
.rt-ghost{fill:none;stroke:var(--ink);stroke-width:3;stroke-dasharray:2 10;stroke-linecap:round;opacity:0;transition:opacity .8s}.rt-walk{fill:none;stroke:var(--moss);stroke-width:6;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 6px rgba(149,168,136,.55))}
.rt-talk{fill:none;stroke:var(--rust);stroke-width:8;stroke-linecap:round;opacity:0;transition:opacity .4s}
.pin{opacity:0;transition:opacity .5s}.pin.on{opacity:1}.pin circle.r{fill:#1A1815;stroke:var(--rust);stroke-width:2.5}.pin path{fill:none;stroke:var(--rust);stroke-width:2;stroke-linecap:round}
.pin .pulse{fill:none;stroke:var(--rust);stroke-width:2;opacity:0}.pin.live .pulse{animation:pulse 1.8s ease-out infinite}
@keyframes pulse{0%{r:16;opacity:.8}100%{r:60;opacity:0}}
.puck{fill:var(--dawn)}.puck-h{fill:var(--dawn);opacity:.22}
.fog{position:absolute;inset:-20%;pointer-events:none;mix-blend-mode:screen;transition:opacity .8s}
.fog i{position:absolute;border-radius:50%;filter:blur(80px);opacity:.7;background:radial-gradient(closest-side,var(--fogc,rgba(170,176,180,.4)),transparent);animation:drift 38s linear infinite alternate}
.fog i:nth-child(1){width:70vw;height:50vh;left:5%;top:20%}.fog i:nth-child(2){width:60vw;height:60vh;left:45%;top:5%;animation-duration:52s}.fog i:nth-child(3){width:80vw;height:40vh;left:20%;top:60%;animation-duration:44s}
@keyframes drift{to{transform:translateX(12vw)}}
.vignette{position:absolute;inset:0;pointer-events:none;background:radial-gradient(120% 90% at 65% 50%,transparent 40%,rgba(12,11,9,.85))}
.bubble{position:absolute;max-width:300px;transform:translate(-50%,calc(-100% - 34px));background:rgba(28,25,20,.92);border:1px solid rgba(196,126,99,.5);border-radius:12px;padding:12px 14px;font:italic 400 17px/1.45 var(--serif);color:var(--ink);opacity:0;transition:opacity .4s;pointer-events:none}
.bubble.on{opacity:1}.bubble small{display:block;font:700 9px var(--ui);letter-spacing:.2em;color:var(--rust);font-style:normal;margin-bottom:6px}
.bubble .w{opacity:.12;transition:opacity .25s}.bubble .w.s{opacity:1}
.bubble:after{content:'';position:absolute;left:50%;bottom:-7px;width:12px;height:12px;background:inherit;border-right:1px solid rgba(196,126,99,.5);border-bottom:1px solid rgba(196,126,99,.5);transform:translateX(-50%) rotate(45deg)}
/* hud */
.hud{position:absolute;left:6vw;right:6vw;bottom:22px;display:flex;align-items:center;gap:18px;font:400 12px var(--ui);color:var(--fog);letter-spacing:.05em;transition:opacity .5s}
.hud .clk{font:700 13px var(--ui);color:var(--dawn);letter-spacing:.15em;min-width:46px}
.bar{flex:1;height:2px;background:rgba(240,235,225,.12);position:relative}.bar b{position:absolute;left:0;top:0;bottom:0;background:var(--moss)}
.bar i{position:absolute;top:-4px;width:2px;height:10px;background:var(--rust)}
.hud .meta{min-width:170px;text-align:right}
/* phone */
.phone{position:absolute;right:7vw;top:50%;width:322px;height:690px;transform:translateY(-50%) scale(var(--ps,1));transform-origin:right center;border-radius:52px;background:#0B0A08;padding:11px;box-shadow:0 40px 90px rgba(0,0,0,.6),0 0 0 1.5px #2A2620,inset 0 0 0 1px #000;transition:opacity .6s,transform .6s}
.phone.off{opacity:0;transform:translateY(-46%) scale(var(--ps,1))}
.scr{position:relative;width:100%;height:100%;border-radius:42px;overflow:hidden;background:var(--parch);font-family:var(--ui)}
.island{position:absolute;top:10px;left:50%;width:96px;height:28px;margin-left:-48px;background:#000;border-radius:20px;z-index:9}
.sb{position:absolute;top:0;left:0;right:0;height:50px;display:flex;justify-content:space-between;align-items:center;padding:6px 30px 0 34px;font:700 14px -apple-system,var(--ui);color:var(--ink);z-index:8}
.sb .ic{display:flex;gap:5px;align-items:center}.sb .bat{width:24px;height:11px;border:1.3px solid var(--ink);border-radius:3.5px;position:relative;opacity:.9}.sb .bat:after{content:'';position:absolute;inset:1.5px;right:4px;background:var(--ink);border-radius:1.5px}
.sc{position:absolute;inset:0;opacity:0;transition:opacity .45s;pointer-events:none}.sc.on{opacity:1}
.home-ind{position:absolute;bottom:8px;left:50%;width:120px;height:4px;margin-left:-60px;border-radius:3px;background:rgba(240,235,225,.55);z-index:9}
/* start screen */
.st-logo{position:absolute;top:120px;left:50%;margin-left:-38px;width:76px;height:76px;border-radius:18px;background:var(--parch3);display:grid;place-items:center;font:400 52px/1 var(--serif);color:var(--ink);padding-bottom:10px}
.st-q{position:absolute;top:222px;left:0;right:0;text-align:center;font:300 19px/1.25 var(--serif);color:var(--fog)}
.st-moon{position:absolute;top:320px;left:50%;margin-left:-22px;width:44px;height:44px;border-radius:50%;box-shadow:inset -7px 0 0 0 rgba(240,235,225,.25)}
.st-tabs{position:absolute;top:452px;left:0;right:0;display:flex;justify-content:space-around;padding:0 18px;font:400 11px var(--ui);letter-spacing:.12em;color:rgba(148,142,136,.5)}
.st-tabs .on{color:var(--ink);border-bottom:1.5px solid var(--ink);padding-bottom:4px}
.st-sub{position:absolute;top:480px;left:0;right:0;text-align:center;font:400 10px var(--ui);color:var(--fog)}
.st-btn{position:absolute;top:506px;left:18px;right:18px;height:42px;border-radius:12px;background:var(--stone);color:var(--parch);display:grid;place-items:center;font:400 15px var(--serif);font-weight:600}
.tabbar{position:absolute;bottom:24px;left:50%;transform:translateX(-50%);display:flex;gap:4px;background:var(--parch2);border-radius:30px;padding:5px;box-shadow:0 0 0 1px rgba(240,235,225,.06)}
.tabbar span{font:400 9px var(--ui);color:var(--fog);width:58px;height:42px;border-radius:22px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}.tabbar span.on{background:var(--parch3);color:var(--dawn)}
.tabbar svg{width:16px;height:16px;fill:currentColor}
/* search */
.nav{position:absolute;top:56px;left:18px;right:18px;font:300 30px var(--serif);color:var(--ink)}
.srch{position:absolute;top:104px;left:16px;right:16px;height:36px;border-radius:10px;background:var(--parch3);display:flex;align-items:center;gap:8px;padding:0 10px;font:400 15px var(--ui);color:var(--ink)}
.srch:before{content:'';width:11px;height:11px;border:1.6px solid var(--fog);border-radius:50%;box-shadow:4px 4px 0 -3px var(--fog)}
.caret{display:inline-block;width:1.5px;height:17px;background:#0A84FF;vertical-align:-3px;animation:blink 1s steps(1) infinite}@keyframes blink{50%{opacity:0}}
.res{position:absolute;left:16px;right:16px;background:var(--parch2);border-radius:12px;padding:12px 14px}
.res .d{font:400 10px var(--ui);color:var(--fog);display:flex;justify-content:space-between}.res .t{font:400 16px/1.35 var(--serif);color:var(--ink);margin-top:5px}.res mark{background:rgba(212,168,122,.3);color:var(--ink);border-radius:2px}
/* intention */
.dim{position:absolute;inset:0;background:rgba(0,0,0,.45)}
.sheet{position:absolute;left:0;right:0;bottom:0;background:var(--parch2);border-radius:22px 22px 0 0;padding:14px 18px 30px}
.grab{width:36px;height:5px;border-radius:3px;background:rgba(148,142,136,.45);margin:0 auto 14px}
.sh-t{font:600 17px var(--serif);text-align:center}
.sh-f{margin-top:16px;background:var(--parch3);border-radius:12px;padding:14px;min-height:92px;font:400 18px var(--serif);color:var(--ink)}
.sh-m{display:flex;justify-content:space-between;margin-top:8px;font:400 11px var(--ui);color:var(--fog)}
.sh-b{display:flex;gap:10px;margin-top:18px}.sh-b span{flex:1;height:44px;border-radius:12px;display:grid;place-items:center;font:600 16px var(--serif)}.sh-b .c{color:var(--fog);background:var(--parch3)}.sh-b .s{background:var(--stone);color:var(--parch)}
/* active walk */
#mini{position:absolute;inset:0 0 auto 0;height:330px;width:100%}
.mbtn{position:absolute;top:58px;width:34px;height:34px;border-radius:50%;background:rgba(38,33,24,.85);display:grid;place-items:center;color:var(--ink);font:700 13px var(--ui)}
.aw{position:absolute;left:0;right:0;bottom:0;top:316px;background:var(--parch);border-radius:20px 20px 0 0;padding:10px 0 0;text-align:center}
.aw .grab{margin-bottom:12px}
.tm{font:400 48px/1 var(--ui);color:var(--ink);font-variant-numeric:tabular-nums}
.int{font:400 12px var(--ui);color:var(--fog);margin-top:6px;opacity:.75}
.row{display:flex;justify-content:space-around;margin-top:16px}.row div{width:33%}.row b{display:block;font:400 20px var(--ui);color:var(--ink);font-variant-numeric:tabular-nums}.row span{font:400 12px var(--ui);color:var(--fog)}
.row.t{margin-top:12px}.row.t b{font-size:17px}.row.t i{display:block;height:15px;color:var(--fog);font-style:normal;font-size:12px}.row.t .act b,.row.t .act i{color:var(--dawn)}.row.t .act.talk b,.row.t .act.talk i{color:var(--rust)}
.btns{display:flex;justify-content:center;gap:16px;margin-top:16px}
.ab{width:76px;height:76px;border-radius:50%;border:1.5px solid;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;font:400 12px var(--ui)}
.ab.med{border-color:var(--dawn);color:var(--dawn)}.ab.rec{border-color:var(--rust);color:var(--rust);transition:background .3s,box-shadow .3s}.ab.end{border-color:rgba(148,142,136,.6);color:var(--fog)}
.ab.rec.live{background:rgba(196,126,99,.18);box-shadow:0 0 0 7px rgba(196,126,99,.12)}
.ab svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round}
.ab.end.press{background:rgba(148,142,136,.25)}
/* summary */
.hdr{position:absolute;top:56px;left:0;right:0;text-align:center;font:400 17px var(--serif)}.done{position:absolute;top:50px;right:14px;padding:6px 14px;border-radius:18px;background:var(--parch2);font:400 15px var(--ui);color:var(--stone)}
.sum{position:absolute;top:96px;left:0;right:0;bottom:0;padding:0 14px;overflow:hidden}
#sumap{display:block;width:250px;height:250px;margin:4px auto 0;border-radius:50%;-webkit-mask:radial-gradient(closest-side,#000 70%,transparent);mask:radial-gradient(closest-side,#000 70%,transparent)}
.card{background:var(--parch2);border-radius:12px;padding:12px 14px;margin-top:6px}
.icard{text-align:center;font:400 17px var(--serif);color:var(--ink)}.icard svg{display:block;margin:0 auto 4px;width:14px;height:14px;stroke:var(--fog);fill:none}
.elev{margin-top:8px}.elev svg{width:100%;height:40px;display:block}.elev div{display:flex;justify-content:space-between;font:400 10px var(--ui);color:var(--fog)}
.quote{text-align:center;font:300 15px var(--serif);color:var(--fog);margin-top:8px}
.big{text-align:center;font:400 44px var(--ui);margin-top:6px}
.stats3{display:flex;justify-content:space-around;text-align:center;margin-top:10px}.stats3 b{display:block;font:400 19px var(--ui)}.stats3 span{font:400 11px var(--ui);color:var(--fog)}
.wx{text-align:center;font:400 11px var(--ui);color:var(--fog);margin-top:8px}
/* voice card */
.vh{display:flex;align-items:center;gap:8px;font:400 18px var(--serif)}.vh em{margin-left:auto;font:400 14px var(--ui);color:var(--fog);font-style:normal}
.vr{margin-top:10px;border-top:1px solid rgba(240,235,225,.06);padding-top:10px}
.vr .top{display:flex;align-items:center;gap:8px;font:400 11px var(--ui);color:var(--fog)}
.play{width:26px;height:26px;border-radius:50%;background:var(--parch3);display:grid;place-items:center;color:var(--stone);font-size:9px}
.wave{flex:1;height:18px;background:repeating-linear-gradient(90deg,var(--fog) 0 2px,transparent 2px 5px);-webkit-mask:linear-gradient(#000,#000);opacity:.45;clip-path:polygon(0 40%,10% 10%,20% 55%,30% 0,40% 45%,50% 20%,60% 60%,70% 5%,80% 50%,90% 30%,100% 45%,100% 100%,0 100%)}
.tb{font:400 11px var(--ui);color:var(--stone);border:1px solid rgba(184,151,110,.4);border-radius:12px;padding:3px 8px;white-space:nowrap}
.tx{margin-top:8px;background:var(--parch3);border-radius:8px;padding:8px 10px;font:400 14px/1.35 var(--serif);color:var(--ink);min-height:0}
.gen{display:flex;align-items:center;gap:10px}.gen div{flex:1}.gen b{display:block;font:400 18px var(--serif);font-weight:400}.gen span{font:400 11px var(--ui);color:var(--fog)}.gen i{font-style:normal;color:var(--fog);font-size:18px}
/* prompt list */
.pl{position:absolute;top:100px;left:14px;right:14px}
.pr{display:flex;align-items:center;gap:12px;background:var(--parch2);border-radius:12px;padding:11px 12px;margin-bottom:8px;transition:background .3s,box-shadow .3s}
.pr .ico{width:30px;height:30px;border-radius:50%;background:var(--parch3);display:grid;place-items:center;color:var(--stone)}.pr .ico svg{width:15px;height:15px;fill:currentColor}
.pr b{display:block;font:400 17px var(--serif);font-weight:400}.pr span{font:400 11px var(--ui);color:var(--fog)}.pr div{flex:1}.pr i{color:var(--fog);font-style:normal}
.pr.sel{background:var(--parch3);box-shadow:0 0 0 1.5px var(--dawn)}
.pr.own .ico{background:none;color:var(--stone)}
/* prompt detail */
.pd{position:absolute;top:96px;left:18px;right:18px;bottom:170px;overflow:hidden;-webkit-mask:linear-gradient(#000 80%,transparent);mask:linear-gradient(#000 80%,transparent)}
.pd h3{display:flex;gap:10px;align-items:center;margin:0 0 12px;font:300 28px var(--serif)}.pd h3 svg{width:20px;height:20px;fill:var(--stone)}
.pd pre{white-space:pre-wrap;margin:0;font:400 13.5px/1.42 var(--serif);color:var(--ink)}
.pact{position:absolute;left:0;right:0;bottom:0;height:170px;border-top:1px solid rgba(148,142,136,.2);padding:12px 18px}
.pact .two{display:flex;gap:10px}.pact .two span{flex:1;height:44px;border-radius:12px;display:grid;place-items:center;font:600 16px var(--serif)}.cp{background:var(--stone);color:var(--parch)}.sh{background:var(--parch3);color:var(--ink)}
.paste{text-align:center;font:400 11px var(--ui);color:var(--fog);margin-top:14px}.pills{display:flex;gap:8px;justify-content:center;margin-top:8px}.pills span{padding:7px 14px;border-radius:16px;background:var(--parch2);font:400 13px var(--ui)}.pills span.hl{box-shadow:0 0 0 1.5px var(--dawn)}
/* letter */
.letter{position:absolute;left:64%;top:50%;width:min(520px,86vw);transform:translate(-50%,-44%) rotate(-1.2deg);background:#F3EDE2;color:#2C241E;border-radius:4px;padding:38px 44px;font:italic 400 21px/1.55 var(--serif);box-shadow:0 30px 80px rgba(0,0,0,.55);opacity:0;transition:opacity .7s,transform .7s;pointer-events:none;white-space:pre-line}
.letter.on{opacity:1;transform:translate(-50%,-50%) rotate(-1.2deg)}
.letter .fr{font:700 10px var(--ui);letter-spacing:.2em;color:#9C6B4E;font-style:normal;margin-bottom:14px;white-space:normal}
.letter mark{background:none;color:inherit;border-bottom:2px solid #D4A87A}
/* steps */
.steps{position:relative;z-index:5;margin-top:-100vh;margin-top:-100svh;pointer-events:none}
.step{min-height:100vh;display:flex;align-items:center;padding:0 0 0 7vw}
.step.short{min-height:85vh}
.c{pointer-events:auto;max-width:430px;background:rgba(21,19,15,.84);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border:1px solid rgba(240,235,225,.07);border-radius:14px;padding:22px 26px}
.c .k{font:700 11px var(--ui);letter-spacing:.2em;color:var(--dawn);margin-bottom:10px}
.c p{font:400 19px/1.6 var(--serif);margin:0 0 12px;color:#E8E1D5}.c p:last-child{margin-bottom:0}
.c .note{font:400 12px/1.5 var(--ui);color:var(--fog);border-top:1px solid rgba(240,235,225,.08);padding-top:10px;margin-top:12px}.c .note b{color:var(--stone);font-weight:400}
.hero .c{background:none;border:0;backdrop-filter:none;-webkit-backdrop-filter:none;padding:0;max-width:560px}
.hero h1{font:300 clamp(40px,5.6vw,72px)/1.02 var(--serif);margin:12px 0 18px}
.hero .meta{font:400 13px/1.9 var(--ui);color:var(--fog);letter-spacing:.03em}.hero .meta b{color:var(--ink);font-weight:400}
.hero .cue{margin-top:34px;font:400 11px var(--ui);letter-spacing:.2em;color:var(--fog)}
.files{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin:4px 0 14px}.files span{aspect-ratio:3/4;border-radius:3px;background:#EDE6DA;opacity:.85;position:relative}.files span:after{content:attr(data-n);position:absolute;bottom:3px;left:0;right:0;text-align:center;font:700 7px var(--ui);color:#7a6a58}
.files span:last-child{box-shadow:0 0 0 2px var(--dawn)}
.c em{font-style:italic;color:var(--ink)}
/* close */
.close{position:relative;z-index:6;background:#15130F;padding:110px 7vw 70px;border-top:1px solid rgba(240,235,225,.06)}
.cl-grid{display:grid;grid-template-columns:260px 1fr 1fr;gap:56px;align-items:start;max-width:1200px;margin:0 auto}
.seal svg{width:220px;height:220px}.seal p{font:400 12px var(--ui);color:var(--fog);margin-top:8px}
.kk{font:700 11px var(--ui);letter-spacing:.2em;color:var(--dawn)}
.tom ol{margin:16px 0 0;padding:0;list-style:none;counter-reset:t}.tom li{counter-increment:t;display:flex;gap:12px;font:400 20px/1.45 var(--serif);margin-bottom:12px}.tom li:before{content:counter(t);font:700 11px var(--ui);color:var(--dawn);border:1px solid var(--dawn);border-radius:50%;width:24px;height:24px;display:grid;place-items:center;flex:none;margin-top:3px}
.badges{display:flex;gap:12px;margin-top:26px;flex-wrap:wrap}
.app-store-badge,.google-play-badge{display:inline-flex;align-items:center;gap:.625rem;background:var(--ink);color:var(--parch);border-radius:8px;padding:.625rem 1.25rem;font-family:var(--ui);font-size:.8125rem;transition:opacity .2s}.app-store-badge:hover,.google-play-badge:hover{opacity:.8}
.app-store-badge-icon{font-size:1.25rem;line-height:1}.google-play-badge-icon{width:1.125rem;height:1.125rem}
.app-store-badge-text,.google-play-badge-text{display:flex;flex-direction:column;text-align:left}.app-store-badge-sub,.google-play-badge-sub{font-size:.625rem;opacity:.8}.app-store-badge-name,.google-play-badge-name{font-size:1rem;font-weight:700}
.turn{display:grid;gap:12px}.tc{display:block;border:1px solid rgba(240,235,225,.1);border-radius:12px;padding:14px 16px;transition:border-color .3s,background .3s}.tc:hover{border-color:rgba(212,168,122,.5);background:rgba(240,235,225,.02)}
.tc svg{width:100%;height:64px}.tc path{fill:none;stroke:#C9C1B6;stroke-width:1.6}.tc .d{font:700 10px var(--ui);letter-spacing:.2em;color:var(--dawn)}.tc .t{font:400 20px var(--serif);margin-top:4px}
.all{display:inline-block;margin-top:8px;font:400 12px var(--ui);letter-spacing:.15em;color:var(--fog)}.all:hover{color:var(--stone)}
.comp{max-width:1200px;margin:60px auto 0;font:italic 15px var(--serif);color:#7D766E}
@media (max-width:820px){
 .phone{right:50%;top:auto;bottom:56px;transform:translateX(50%) scale(.5);transform-origin:center bottom}.phone.off{transform:translateX(50%) translateY(30px) scale(.5)}
 .step{padding:0 16px;align-items:flex-start;padding-top:12vh}.c{max-width:none}
 .hud{left:16px;right:16px;bottom:12px}.hud .meta{display:none}
 .cl-grid{grid-template-columns:1fr}.close{padding:70px 20px 50px}
 .bubble{max-width:220px;font-size:15px}
}
</style></head><body>
<a class="back" href="#">← Twelve Walkers</a>
<div class="stage" id="stage">
 <svg id="map" preserveAspectRatio="xMidYMid slice" viewBox="-1200 -900 2400 1800">
  <defs><g id="base">${map.water.map(d=>`<path class="water" d="${d}"/>`).join('')}${map.res.map(d=>`<path class="rd-res" d="${d}"/>`).join('')}${map.major.map(d=>`<path class="rd-major" d="${d}"/>`).join('')}${map.foot.map(d=>`<path class="rd-foot" d="${d}"/>`).join('')}${labels}</g></defs>
  <use href="#base"/>
  <path id="ghost" class="rt-ghost"/><g id="walked"><path id="rtw" class="rt-walk" pathLength="1000"/><g id="talks"></g></g>
  <g id="pins"></g>
  <circle id="puckh" class="puck-h" r="22"/><circle id="puck" class="puck" r="9"/>
 </svg>
 <div class="fog" id="fog"><i></i><i></i><i></i></div>
 <div class="vignette"></div>
 <div class="bubble" id="bubble"><small>VOICE NOTE</small><span id="btext"></span></div>
 <div class="letter" id="letter"><div class="fr">WHAT CLAUDE WROTE BACK · CREATIVE</div>${esc(reply).replace('Just the cold room, the empty hook,\nand the long walk toward it.','<mark>Just the cold room, the empty hook,\nand the long walk toward it.</mark>')}</div>
 <div class="hud" id="hud"><span class="clk" id="clk">BEFORE</span><div class="bar"><b id="barf"></b>${w.recordings.map(r=>`<i style="left:${(r.at/2700*100).toFixed(1)}%"></i>`).join('')}</div><span class="meta" id="hmeta">Stillwater · fog · 36°F</span></div>
 <div class="phone" id="phone"><div class="scr">
  <div class="island"></div>
  <div class="sb"><span id="sbt">6:38</span><span class="ic"><svg width="17" height="11" viewBox="0 0 17 11" fill="#F0EBE1"><rect x="0" y="7" width="3" height="4" rx="1"/><rect x="4.5" y="5" width="3" height="6" rx="1"/><rect x="9" y="2.5" width="3" height="8.5" rx="1"/><rect x="13.5" y="0" width="3" height="11" rx="1"/></svg><span class="bat"></span></span></div>
  <!-- start -->
  <div class="sc" data-s="start"><div class="st-logo">p</div><div class="st-q">Solvitur ambulando —<br>it is solved by walking</div><div class="st-moon"></div>
   <div class="st-tabs"><span class="on">WANDER</span><span>HONOR</span><span>SEEK</span></div><div class="st-sub">walk · talk · meditate</div><div class="st-btn">Wander</div>
   <div class="tabbar"><span class="on"><svg viewBox="0 0 16 16"><circle cx="9" cy="2.5" r="1.7"/><path d="M8 5l-3 3 1 1 2-2v3l-2 4h1.6l1.6-3.4L11 14h1.6l-2-4.5V6.5l1.6 1.5 1-1z"/></svg>Path</span><span><svg viewBox="0 0 16 16"><path d="M2 3c2-1 4-1 6 1v10c-2-2-4-2-6-1zM14 3c-2-1-4-1-6 1v10c2-2 4-2 6-1z"/></svg>Journal</span><span><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="2.4"/><path d="M8 1v2.2M8 12.8V15M1 8h2.2M12.8 8H15M3 3l1.6 1.6M11.4 11.4L13 13M3 13l1.6-1.6M11.4 4.6L13 3" stroke="currentColor" stroke-width="1.6"/></svg>Settings</span></div></div>
  <!-- search -->
  <div class="sc" data-s="search"><div class="nav">Recordings</div><div class="srch">hands<span class="caret"></span></div>
   <div class="res" style="top:156px"><div class="d"><span>February 22 · Stillwater</span><span>0:09</span></div><div class="t">Nell left her <mark>mittens</mark> on the bus again, remind Dave—</div></div>
   <div class="res" style="top:242px"><div class="d"><span>February 14 · Lift Bridge</span><span>0:16</span></div><div class="t">cold <mark>hands</mark>, cold <mark>hands</mark></div></div></div>
  <!-- intention -->
  <div class="sc" data-s="intent"><div style="position:absolute;inset:0;filter:brightness(.6)"><div class="st-logo">p</div><div class="st-q">Solvitur ambulando —<br>it is solved by walking</div></div><div class="dim"></div>
   <div class="sheet"><div class="grab"></div><div class="sh-t">Set Your Intention</div><div class="sh-f"><span id="itx"></span><span class="caret"></span></div><div class="sh-m"><span>🎙 Voice</span><span id="icount">0/140</span></div><div class="sh-b"><span class="c">Cancel</span><span class="s">Set</span></div><div style="height:250px"></div></div></div>
  <!-- active -->
  <div class="sc" data-s="active"><svg id="mini" preserveAspectRatio="xMidYMid slice" viewBox="-200 -200 400 400"><rect x="-5000" y="-5000" width="10000" height="10000" fill="#1A1815"/><use href="#base"/><use href="#walked"/><circle id="mpuck" r="7" fill="#D4A87A" stroke="#1C1914" stroke-width="2"/></svg>
   <div class="mbtn" style="left:16px">···</div><div class="mbtn" style="right:16px">✕</div>
   <div class="aw"><div class="grab"></div><div class="tm" id="tm">0:00</div><div class="int">not the shore</div>
    <div class="row"><div><b id="dist">0.00 mi</b><span>Distance</span></div><div><b id="stp">0</b><span>Steps</span></div><div><b id="asc">0 ft</b><span>Ascent</span></div></div>
    <div class="row t"><div id="tw" class="act"><i>🚶</i><b id="wt">0:00</b><span>Walk</span></div><div id="tt" class="talk"><i>𝄃𝄃</i><b id="tk">0:00</b><span>Talk</span></div><div><i>◌</i><b>0:00</b><span>Meditate</span></div></div>
    <div class="btns"><div class="ab med"><svg viewBox="0 0 20 20"><path d="M10 3a5 5 0 0 0-5 5c0 2 1 3 2 4v4h6v-2h2v-3l1.5-.5L15 8a5 5 0 0 0-5-5z"/></svg>Meditate</div><div class="ab rec" id="recb"><svg viewBox="0 0 20 20"><rect x="7.5" y="2.5" width="5" height="9" rx="2.5"/><path d="M4.5 9a5.5 5.5 0 0 0 11 0M10 14.5V17"/></svg><span id="recl">Record</span></div><div class="ab end" id="endb"><svg viewBox="0 0 20 20"><rect x="5" y="5" width="10" height="10" rx="1.5" fill="currentColor" stroke="none" opacity=".7"/></svg>End</div></div></div></div>
  <!-- summary -->
  <div class="sc" data-s="summary"><div class="hdr">March 15, 2026</div><div class="done">Done</div><div class="sum">
   <svg id="sumap" viewBox="-700 -700 1400 1400"><rect x="-5000" y="-5000" width="10000" height="10000" fill="#1A1815"/><use href="#base"/><use href="#walked"/></svg>
   <div class="card icard"><svg viewBox="0 0 14 14"><path d="M3 11c0-5 3-8 8-8 0 5-3 8-8 8zM3 11l5-5"/></svg>not the shore</div>
   <div class="elev"><svg viewBox="0 0 300 40" preserveAspectRatio="none" id="elev"></svg><div><span>689 ft</span><span>△</span><span>843 ft</span></div></div>
   <div class="quote">You walked and gave voice to your thoughts.</div><div class="big">45:00</div>
   <div class="stats3"><div><b>1.49 mi</b><span>Distance</span></div><div><b>3330</b><span>Steps</span></div><div><b>151 ft</b><span>Elevation</span></div></div><div class="wx">☁ Fog, 36°F</div></div></div>
  <!-- voice -->
  <div class="sc" data-s="voice"><div class="hdr">March 15, 2026</div><div class="done">Done</div><div class="sum" style="top:90px">
   <div class="card"><div class="vh">𝄃𝄃 Voice Recordings<em>3</em></div>
   ${w.recordings.map((r,i)=>`<div class="vr"><div class="top"><span class="play">▶</span><span class="wave"></span><span>0:${String(r.seconds).padStart(2,'0')}</span><span class="tb" data-tb="${i}">Transcribe</span></div><div class="tx" data-tx="${i}" hidden></div></div>`).join('')}</div>
   <div class="card gen"><span style="font-size:18px;color:var(--stone)">❝</span><div><b>Generate AI Prompts</b><span id="gens">0 transcriptions available</span></div><i>›</i></div></div></div>
  <!-- prompts -->
  <div class="sc" data-s="prompts"><div class="hdr">AI Prompts</div><div class="done">Done</div><div class="pl">
   ${[['Contemplative','Sit with what emerged from movement'],['Reflective','Identify patterns and emotional undercurrents'],['Creative','Transform thoughts into poetry or metaphor'],['Gratitude','Find thanksgiving in observations'],['Philosophical','Explore deeper meaning and wisdom'],['Journaling','Structure raw thoughts into a journal entry']].map(([t,d])=>`<div class="pr${t==='Creative'?' sel':''}"><span class="ico"><svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="4"/></svg></span><div><b>${t}</b><span>${d}</span></div><i>›</i></div>`).join('')}
   <div class="pr own"><span class="ico">⊕</span><div><b>Create Your Own</b><span>0 of 3 custom styles</span></div></div></div></div>
  <!-- detail -->
  <div class="sc" data-s="detail"><div class="done">Done</div><div class="pd"><pre>${esc(prompt)}</pre></div>
   <div class="pact"><div class="two"><span class="cp" id="cpy">Copy</span><span class="sh">Share</span></div><div class="paste">Paste in your favorite AI</div><div class="pills"><span>ChatGPT ↗</span><span class="hl">Claude ↗</span></div></div></div>
  <div class="home-ind"></div>
 </div></div>
</div>

<div class="steps" id="steps">
 <section class="step hero" data-t="0" data-v="overview" data-s="start" data-off="1"><div class="c"><div class="k">CHAPTER THREE · MARCH</div><h1>Sarah has something to write.</h1>
  <div class="meta"><b>Stillwater, Minnesota</b> · Sunday 15 March 2026, 6:40am<br>Wander · 1.5 mi · 45 min · fog, 36°F · waxing crescent</div><div class="cue">SCROLL TO WALK WITH HER ↓</div></div></section>
 <section class="step" data-t="0" data-v="overview" data-s="start" data-off="1"><div class="c"><div class="files">${Array.from({length:14},(_,i)=>`<span data-n="v${i+1}"></span>`).join('')}</div><p>Sarah Lindgren had fourteen versions of chapter four, and in every one of them Lena was still standing on the shore.</p><p>The book was about two sisters in a river town a lot like Stillwater. In chapter four, in March, Lena walks out onto the St. Croix while the ice is going out.</p><p><em>“Is she still on the shore?”</em> Nell asked at breakfast. She had been asking since she was eight.</p></div></section>
 <section class="step" data-t="0" data-v="start" data-s="search"><div class="c"><div class="k">BEFORE</div><p>She parked at Lowell Park at twenty to seven. The lift bridge went up into the fog and stopped after the first tower. She couldn't see the river at all. She could hear it.</p><p>In February, on the bridge, she had said something about Lena's hands. She typed <em>hands</em> into the search. Two came up.</p><div class="note"><b>Settings → Voice → Recordings → “Search transcriptions”</b><br>Every transcribed recording from every walk can be searched by word, on your phone.</div></div></section>
 <section class="step" data-t="0" data-v="start" data-s="start"><div class="c"><p>On the start screen she chose Wander, which meant no route and nowhere she had to get to.</p><div class="note"><b>Path → Wander</b><br>Wander has no destination. The walk goes where you go.</div></div></section>
 <section class="step" data-t="0" data-v="start" data-s="intent" data-type="not the shore"><div class="c"><p>It asked what purpose guided this walk. She typed three words and pressed Set.</p><div class="note"><b>Set Your Intention</b><br>Optional in Wander. The AI prompt afterwards returns to it.</div></div></section>
 <section class="step" data-t="0" data-v="follow" data-s="active"><div class="c"><div class="k">0:00</div><p>The riverwalk was wet and empty and the street lamps were still on. Ten steps from the car the town was gone behind her. On her right, where the river should have been, there was a hiss, and then a long scrape like furniture moved in another room.</p></div></section>
 <section class="step" data-t="420" data-v="follow" data-s="active" data-rec="0"><div class="c"><div class="k">0:07</div><p>North of the bridge she stopped at the rail. Plates of gray ice slid past, one with a branch frozen into it.</p><p>She tapped Record before she could think better of it.</p><div class="note"><b>During a walk → Record</b><br>Each voice note is pinned to the place on the route where you said it.</div></div></section>
 <section class="step" data-t="900" data-v="follow" data-s="active" data-rec="1"><div class="c"><div class="k">0:15</div><p>At the north end of the path more came. She was saying <em>Marit doesn't call out</em> when a retriever came out of the fog, wet to the shoulders, and its owner behind it.</p><p>Marit doesn't call out. That was all she had of it.</p></div></section>
 <section class="step" data-t="1260" data-v="follow" data-s="active"><div class="c"><div class="k">0:21</div><p>She went up the hill because it was there. Her calves burned on the stairs, and somewhere above her a cardinal was going.</p><p>At Pioneer Park, on a clear morning, you could see down the valley into Wisconsin. There was nothing. White, and the ice still knocking below.</p></div></section>
 <section class="step" data-t="1860" data-v="follow" data-s="active" data-rec="2"><div class="c"><div class="k">0:31</div><p>Going down the bluff, she started talking before she meant to.</p></div></section>
 <section class="step" data-t="2700" data-v="follow" data-s="active" data-end="1"><div class="c"><div class="k">0:38</div><p>The sun came up at some point. There was no telling when. The fog went from gray to white, and the ice went on.</p><p>At twenty-five past seven she was back at the car, and she pressed End.</p></div></section>
 <section class="step" data-t="2700" data-v="overview" data-s="summary"><div class="c"><div class="k">HOME</div><p>Dave and Nell were still asleep. She sat at the kitchen table in her coat, with her boots still on and the laptop closed in front of her.</p></div></section>
 <section class="step" data-t="2700" data-v="overview" data-s="voice" data-tx="1"><div class="c"><p>Under her three recordings was a button that said Transcribe. She pressed it, and her words came up as text while the phone lay on the table.</p><div class="note"><b>Walk summary → Voice Recordings → Transcribe</b><br>Transcription runs on the phone. The recordings and their text are not uploaded.</div></div></section>
 <section class="step" data-t="2700" data-v="overview" data-s="prompts"><div class="c"><p>Then she did what Joanne had said. She found Generate AI Prompts and chose Creative. <em>Transform thoughts into poetry or metaphor.</em> She expected to hate it.</p></div></section>
 <section class="step" data-t="2700" data-v="overview" data-s="detail" data-scroll="1"><div class="c"><p>The prompt began with her morning. Fog, Stillwater, her three words, then everything she had said, the retriever included.</p><div class="note"><b>Walk summary → Generate AI Prompts</b><br>The prompt is written on your phone from this walk. After Copy, the app offers links to ChatGPT and Claude.</div></div></section>
 <section class="step" data-t="2700" data-v="dim" data-s="detail" data-off="1" data-letter="1"><div class="c"><p>She read it twice. <em>The long walk toward it.</em> She didn't agree. She opened the laptop anyway.</p></div></section>
</div>

<section class="close"><div class="cl-grid">
 <div class="seal">${seal}<p>Sarah's seal, pressed from this walk alone.</p></div>
 <div class="tom"><div class="kk">WALK IT TOMORROW</div><ol><li>Choose Wander.</li><li>Set one line: what you're stuck on.</li><li>When a sentence arrives, tap Record and say it.</li></ol>
  <div class="badges"><a href="#" class="app-store-badge"><span class="app-store-badge-icon">&#63743;</span><span class="app-store-badge-text"><span class="app-store-badge-sub">Download on the</span><span class="app-store-badge-name">App Store</span></span></a><a href="#" class="google-play-badge"><svg class="google-play-badge-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M3 22V2l18 10L3 22z"/></svg><span class="google-play-badge-text"><span class="google-play-badge-sub">Get it on</span><span class="google-play-badge-name">Google Play</span></span></a></div></div>
 <div class="turn"><a class="tc" href="#"><span class="d">← FEBRUARY</span><svg viewBox="0 0 220 70"><path d="${inkPath(ben.route,{width:220,height:70,pad:8})}"/></svg><div class="t">${ben.sentence}</div></a><a class="tc" href="#"><span class="d">APRIL →</span><svg viewBox="0 0 220 70"><path d="${inkPath(john.route,{width:220,height:70,pad:8})}"/></svg><div class="t">${john.sentence}</div></a><a class="all" href="#">ALL TWELVE WALKERS</a></div>
</div><p class="comp">Sarah is a composite, written from the ways people walk with Pilgrim.</p></section>

<script>
const D=${JSON.stringify(DATA)};
const $=id=>document.getElementById(id);
const pts=D.route.map(p=>[p[0],p[1]]), alts=D.route.map(p=>p[2]);
const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
const L=cum[cum.length-1];
const asc=[0];for(let i=1;i<alts.length;i++)asc.push(asc[i-1]+Math.max(0,alts[i]-alts[i-1]));
$('rtw').setAttribute('d','M'+pts.map(p=>p.join(' ')).join('L'));$('ghost').setAttribute('d','M'+pts.map(p=>p.join(' ')).join('L'));
function at(frac){const d=frac*L;let i=1;while(i<cum.length-1&&cum[i]<d)i++;const f=(d-cum[i-1])/((cum[i]-cum[i-1])||1);return {x:pts[i-1][0]+(pts[i][0]-pts[i-1][0])*f,y:pts[i-1][1]+(pts[i][1]-pts[i-1][1])*f,asc:asc[i-1]+(asc[i]-asc[i-1])*f}}
const fracAt=t=>Math.min(1,t/D.total);
// talk segments + pins
const NS='http://www.w3.org/2000/svg';
D.rec.forEach((r,i)=>{const a=fracAt(r.at),b=fracAt(r.at+r.seconds);const seg=[];for(let k=0;k<=8;k++){const p=at(a+(b-a)*k/8);seg.push(p.x.toFixed(1)+' '+p.y.toFixed(1))}
 const s=document.createElementNS(NS,'path');s.setAttribute('d','M'+seg.join('L'));s.setAttribute('class','rt-talk');s.id='tk'+i;$('talks').appendChild(s);
 const p=at(a);const g=document.createElementNS(NS,'g');g.setAttribute('class','pin');g.id='pin'+i;g.setAttribute('transform',\`translate(\${p.x} \${p.y})\`);
 g.innerHTML='<circle class="pulse" r="16"/><circle class="r" r="16"/><path d="M-3.5 -7v6a3.5 3.5 0 0 0 7 0v-6a3.5 3.5 0 0 0-7 0M-6.5 -1a6.5 6.5 0 0 0 13 0M0 5.5v3"/>';$('pins').appendChild(g);});
// elevation
(()=>{const mn=Math.min(...alts),mx=Math.max(...alts);const d=alts.map((a,i)=>\`\${(cum[i]/L*300).toFixed(1)} \${(36-(a-mn)/(mx-mn)*30).toFixed(1)}\`);$('elev').innerHTML=\`<path d="M\${d.join('L')}L300 40L0 40Z" fill="rgba(184,151,110,.25)"/><path d="M\${d.join('L')}" fill="none" stroke="#B8976E" stroke-width="1.2"/>\`})();
const steps=[...document.querySelectorAll('.step')];
const bb=(()=>{const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);return {x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)}})();
const cam={x:bb.x+bb.w/2,y:bb.y+bb.h/2,w:2600};let tgt={...cam};
const fmt=s=>{s=Math.floor(s);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const words=D.rec.map(r=>r.text.split(' '));
$('btext').innerHTML='';
let curRec=-1,curStep=-1;
function phoneScale(){const s=Math.min(1,(innerHeight*0.84)/690);document.documentElement.style.setProperty('--ps',s)}phoneScale();addEventListener('resize',phoneScale);
function setScreen(id){document.querySelectorAll('.sc').forEach(e=>e.classList.toggle('on',e.dataset.s===id))}
function frame(){
 const vy=innerHeight*0.55;let i=0;const rects=steps.map(s=>s.getBoundingClientRect());
 for(let k=0;k<steps.length;k++){if(rects[k].top+rects[k].height/2<=vy)i=k}
 const nx=Math.min(i+1,steps.length-1);const ci=rects[i].top+rects[i].height/2,cn=rects[nx].top+rects[nx].height/2;
 let f=nx===i?0:Math.min(1,Math.max(0,(vy-ci)/(cn-ci)));
 const ti=+steps[i].dataset.t,tn=+steps[nx].dataset.t;const t=ti+(tn-ti)*f;
 const local=Math.min(1,Math.max(0,(vy-rects[i].top)/rects[i].height));
 const st=steps[i].dataset;
 const fr=fracAt(t),p=at(fr);
 $('rtw').style.strokeDasharray=(fr*1000)+' 1000';
 $('puck').setAttribute('cx',p.x);$('puck').setAttribute('cy',p.y);$('puckh').setAttribute('cx',p.x);$('puckh').setAttribute('cy',p.y);
 $('mpuck').setAttribute('cx',p.x);$('mpuck').setAttribute('cy',p.y);
 const vis=st.v==='overview'||st.v==='dim'||st.v==='start'?0:1;$('puck').style.opacity=$('puckh').style.opacity=(t>0||vis)?1:0;
 D.rec.forEach((r,k)=>{$('pin'+k).classList.toggle('on',t>=r.at);$('tk'+k).style.opacity=t>=r.at+r.seconds*0.5?1:0;$('pin'+k).classList.toggle('live',st.rec==k)});
 // camera
 const narrow=innerWidth<820;
 if(st.v==='follow'){tgt={x:p.x+(narrow?0:60),y:p.y+(narrow?120:-60),w:narrow?900:1500}}
 else if(st.v==='start'){const s=at(0);tgt={x:s.x-80,y:s.y,w:narrow?1400:2200}}
 else {tgt={x:bb.x+bb.w/2+(narrow?0:-260),y:bb.y+bb.h/2+(narrow?250:0),w:(narrow?bb.w*2.4:Math.max(bb.w*3.2,2200))}}
 // fog: gray at dawn, whiter as sun rises; thin at home
 const sun=Math.min(1,Math.max(0,(t-1800)/900));
 $('fog').style.setProperty('--fogc',\`rgba(\${170+sun*60},\${176+sun*56},\${180+sun*50},\${st.s==='summary'||st.s==='voice'||st.s==='prompts'||st.s==='detail'?.18:.5+sun*.1})\`);
 // rec bubble
 const live=st.rec!==undefined?+st.rec:-1;
 if(live>=0){const n=Math.ceil(Math.min(1,local*1.5)*words[live].length);if(curRec!==live){$('btext').innerHTML=words[live].map(x=>'<span class="w">'+x+'</span>').join(' ');curRec=live}
  [...$('btext').children].forEach((e,k)=>e.classList.toggle('s',k<n));$('bubble').classList.add('on');}
 else $('bubble').classList.remove('on');
 // phone
 $('phone').classList.toggle('off',!!st.off);
 setScreen(st.s);
 const clock=6*60+38+(st.s==='start'||st.s==='search'||st.s==='intent'?0:2+Math.floor(t/60))+(i>=11?18:0);$('sbt').textContent=Math.floor(clock/60)+':'+String(clock%60).padStart(2,'0');
 if(st.s==='intent'){const s=st.type,n=Math.round(Math.min(1,local*1.8)*s.length);$('itx').textContent=s.slice(0,n);$('icount').textContent=n+'/140'}
 const talk=D.rec.reduce((a,r)=>a+Math.min(Math.max(t-r.at,0),r.seconds),0);
 const recording=live>=0&&local<0.75;
 $('tm').textContent=fmt(t);$('dist').textContent=(fr*2400/1609.34).toFixed(2)+' mi';$('stp').textContent=Math.round(fr*3330);$('asc').textContent=Math.round(p.asc*3.281)+' ft';
 $('wt').textContent=fmt(t-talk);$('tk').textContent=fmt(talk);
 $('recb').classList.toggle('live',recording);$('recl').textContent=recording?'Stop':'Record';$('tw').classList.toggle('act',!recording);$('tt').classList.toggle('act',recording);
 $('endb').classList.toggle('press',!!st.end&&local>0.6);
 if(st.tx){D.rec.forEach((r,k)=>{const on=local>0.15+k*0.18;const el=document.querySelector('[data-tx="'+k+'"]');el.hidden=!on;document.querySelector('[data-tb="'+k+'"]').style.visibility=on?'hidden':'visible';if(on){const n=Math.ceil(Math.min(1,(local-0.15-k*0.18)*4)*words[k].length);el.textContent=words[k].slice(0,n).join(' ')}});$('gens').textContent=D.rec.filter((r,k)=>local>0.15+k*0.18).length+' transcriptions available'}
 else if(i>12){D.rec.forEach((r,k)=>{const el=document.querySelector('[data-tx="'+k+'"]');el.hidden=false;el.textContent=r.text});$('gens').textContent='3 transcriptions available'}
 else if(i<12){document.querySelectorAll('[data-tx]').forEach(e=>e.hidden=true);document.querySelectorAll('[data-tb]').forEach(e=>e.style.visibility='visible');$('gens').textContent='0 transcriptions available'}
 if(st.scroll){document.querySelector('.pd pre').style.transform='translateY('+(-local*520)+'px)';$('cpy').textContent=local>0.7?'Copied!':'Copy'}
 $('letter').classList.toggle('on',!!st.letter);$('ghost').style.opacity=i<2?.55:0;
 $('hud').style.opacity=i===0||st.letter?0:1;
 $('clk').textContent=st.v==='follow'?fmt(t):(i>=11?'HOME':'BEFORE');$('barf').style.width=(fr*100)+'%';
 $('hmeta').textContent=st.v==='follow'?(fr*2400/1609.34).toFixed(2)+' mi · '+Math.round(p.asc*3.281)+' ft climbed':(i>=11?'1.49 mi · 45 min · 3 voice notes':'Stillwater · fog · 36°F');
 // ease camera
 for(const k of ['x','y','w'])cam[k]+=(tgt[k]-cam[k])*0.08;
 const ar=innerHeight/innerWidth;$('map').setAttribute('viewBox',\`\${cam.x-cam.w/2} \${cam.y-cam.w*ar/2} \${cam.w} \${cam.w*ar}\`);
 $('mini').setAttribute('viewBox',\`\${p.x-170} \${p.y-150} 340 340\`);
 const sb=(()=>{const c=bb.x+bb.w/2,d=bb.y+bb.h/2,s=Math.max(bb.w,bb.h)*1.3;return \`\${c-s/2} \${d-s/2} \${s} \${s}\`})();$('sumap').setAttribute('viewBox',sb);
 if(live>=0){const m=$('map').getScreenCTM();const rp=at(fracAt(D.rec[live].at));const sp=new DOMPoint(rp.x,rp.y).matrixTransform(m);$('bubble').style.left=sp.x+'px';$('bubble').style.top=sp.y+'px'}
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
</script></body></html>`;
fs.writeFileSync(OUT,html);console.log('ok',html.length);
