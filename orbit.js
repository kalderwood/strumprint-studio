/* Strumprint solar system.
   Every tool in the studio becomes a hand-drawn planet orbiting the "Listen" sun.
   Click a planet and it unfurls into the full tool; "fold back" (or Esc) returns to space.
   The tools are the same DOM nodes as before, only moved, so the audio engine keeps running
   while you fly around. Public domain (Unlicense). */
(()=>{
const $=s=>document.querySelector(s),TAU=Math.PI*2;
const main=$('main');if(!main||!$('#tabcard'))return;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const C={aqua:'#12BFBF',teal:'#007F7F',red:'#CD0B08',wine:'#7A0000',ox:'#3D0000',mid:'#4A8988',deep:'#003333',rose:'#95413F'};

/* ---- the system ---- */
const T=[
 {id:'listen',name:'Listen',sub:'start · input · level',kind:'sun',col:C.red,nodes:['.bar','#banner','.orb'],fig:'the sun'},
 {id:'calib',name:'Calibrate',sub:'step 1 · 30 seconds',kind:'calib',col:C.aqua,nodes:['#calib'],orb:0,r:20},
 {id:'circle',name:'Circle of fifths',sub:'key & chords',kind:'fifths',col:C.teal,nodes:['.circ'],orb:1,r:27},
 {id:'tab',name:'Live tab',sub:'play · print · MIDI',kind:'tab',col:C.rose,nodes:['#tabcard'],orb:2,r:34},
 {id:'train',name:'Train & edit',sub:'teach · practice',kind:'train',col:C.mid,nodes:['#train'],orb:3,r:30},
 {id:'players',name:'Players',sub:'',kind:'moons',col:C.aqua,nodes:['.who'],orb:4,r:16},
 {id:'looper',name:'Looper',sub:'4 · 8 · 16 bars',kind:'saturn',col:C.red,href:'looper.html',orb:5,r:30},
 {id:'help',name:'Instructions',sub:'how it works',kind:'help',col:C.mid,href:'instructions.html',orb:6,r:16},
 {id:'about',name:'About',sub:'methods · license',kind:'about',col:C.wine,href:'about.html',orb:6,r:13,phase:Math.PI},
 {id:'file',name:'Play a file',sub:'drop a WAV',kind:'comet',col:C.aqua,nodes:['#dock'],r:9},
];
const NORB=7;

/* ---- build space ---- */
document.body.classList.add('sp-orbit');
const space=document.createElement('div');space.id='space';
space.innerHTML='<canvas id="orbitc" aria-hidden="true"></canvas>';
const sub=$('.sub');(sub||$('nav.pages')).after(space);
if(sub)sub.textContent='Your studio is a small cymatic solar system. Click any object to unfurl it into its tool.';
const cv=$('#orbitc'),g=cv.getContext('2d');
const notes=[['click an object to unfurl it',.03,.06],['orbits drift; hover to hold them still',.70,.94]].map(([t,x,y])=>{const n=document.createElement('span');n.className='space-note';n.textContent=t;n.style.left=x*100+'%';n.style.top=y*100+'%';n.style.transform=`rotate(${x<.5?-3:2}deg)`;space.appendChild(n);return n});

/* ---- unfurl overlay ---- */
const uf=document.createElement('div');uf.id='unfurl';uf.hidden=true;uf.setAttribute('role','dialog');uf.setAttribute('aria-modal','false');uf.setAttribute('aria-label','Tool');
uf.innerHTML='<div class="ufbar" role="toolbar" aria-label="Open tools"></div><div class="ufbody"></div>';
document.body.appendChild(uf);
const bar=uf.querySelector('.ufbar'),body=uf.querySelector('.ufbody');

let n=0;
for(const t of T){
  const b=document.createElement(t.href?'a':'button');
  b.className='planet'+(t.kind==='sun'?' sun':'');if(t.href)b.href=t.href;else b.type='button';
  b.dataset.id=t.id;b.setAttribute('aria-label',t.name+(t.href?' (page)':''));
  b.innerHTML=`<span class="lbl">${t.kind==='sun'?'':`<i>fig. ${++n}</i>`}<span class="nm">${t.name}</span><small>${t.sub}</small></span>`;
  b.style.setProperty('--tilt',((n*37)%7-3)+'deg');
  space.appendChild(b);t.el=b;
  if(t.href){b.addEventListener('click',e=>{e.preventDefault();warp(t)});continue}
  b.addEventListener('click',()=>open([t.id],b));
  // the tool itself
  const w=document.createElement('section');w.className='tool t-'+t.id;if(t.kind!=='sun')w.style.setProperty('--fig',`'fig. ${n} —'`);w.dataset.id=t.id;w.hidden=true;
  if(t.id==='listen'||t.id==='players'||t.id==='file'){w.innerHTML=`<div class="tool-head"><b>${t.name}</b> ${t.kind==='sun'?'— the sun everything orbits':''}</div>`}
  for(const s of t.nodes){const el=$(s);if(el)w.appendChild(el)}
  body.appendChild(w);t.tool=w;
  // chip in the bar
  const m=document.createElement('button');m.type='button';m.className='alt mini';m.style.setProperty('--pc',t.col);m.dataset.id=t.id;
  m.innerHTML=`<b></b>${t.name}`;m.setAttribute('aria-pressed','false');m.title='Show or hide '+t.name;
  m.addEventListener('click',()=>toggle(t.id));bar.appendChild(m);t.chip=m;
}
const fold=document.createElement('button');fold.type='button';fold.className='alt fold';fold.textContent='⟲ Fold back into space';
fold.addEventListener('click',()=>close());bar.appendChild(fold);
$('.stage')?.remove();
const byId=id=>T.find(t=>t.id===id);

/* ---- open / close ---- */
let openSet=[],lastFrom=null;
function center(el){const r=el.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]}
function show(){
  for(const t of T){if(!t.tool)continue;const on=openSet.includes(t.id);t.tool.hidden=!on;t.chip.setAttribute('aria-pressed',on)}
  // reorder in the system's order so stacked tools read top to bottom
  for(const t of T)if(t.tool&&!t.tool.hidden)body.appendChild(t.tool);
  if(openSet.includes('players')){const p=$('#whoPanel');if(p)p.hidden=false}
  // the tab leaves 3/4 blank space at its end; it was measured while folded, so measure again
  requestAnimationFrame(()=>{const w=$('#tabwrap'),s=$('#tab .tspace');if(w&&s&&w.clientWidth)s.style.width=Math.round(w.clientWidth*.78)+'px';dispatchEvent(new Event('resize'))});
}
function open(ids,from,push=true){
  openSet=[...ids];lastFrom=from||byId(ids[0])?.el;
  const [x,y]=lastFrom?center(lastFrom):[innerWidth/2,innerHeight/2];
  uf.style.setProperty('--ox',x+'px');uf.style.setProperty('--oy',y+'px');
  show();
  const was=!uf.hidden&&uf.classList.contains('open');
  uf.hidden=false;document.body.classList.add('sp-lock');
  if(!was){uf.classList.remove('open');void uf.offsetWidth;uf.classList.add('open');uf.scrollTop=0}
  else body.lastElementChild?.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});
  if(push)try{history.pushState({sp:ids},'','#'+ids.join('+'))}catch(e){}
  setTimeout(()=>{(byId(ids[0])?.tool?.querySelector('button,select,summary,input')||fold).focus({preventScroll:true})},reduce?0:420);
}
function toggle(id){
  if(openSet.includes(id)){if(openSet.length===1)return close();openSet=openSet.filter(x=>x!==id);show()}
  else{openSet.push(id);show();const t=byId(id);setTimeout(()=>t.tool.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'}),30)}
  try{history.replaceState({sp:openSet},'','#'+openSet.join('+'))}catch(e){}
}
function close(push=true){
  if(uf.hidden)return;
  const from=byId(openSet[0])?.el||lastFrom;
  if(from){const[x,y]=center(from);uf.style.setProperty('--ox',x+'px');uf.style.setProperty('--oy',y+'px')}
  uf.classList.remove('open');document.body.classList.remove('sp-lock');
  const done=()=>{if(!uf.classList.contains('open'))uf.hidden=true};
  reduce?done():setTimeout(done,760);
  if(push)try{history.pushState({sp:[]},'',location.pathname+location.search)}catch(e){}
  from?.focus({preventScroll:true});
}
addEventListener('popstate',()=>{const ids=location.hash.slice(1).split('+').filter(id=>byId(id)?.tool);ids.length?open(ids,null,false):close(false)});
addEventListener('keydown',e=>{if(e.key==="Escape"&&!uf.hidden&&!e.defaultPrevented)close()});
function warp(t){
  const[x,y]=center(t.el);uf.style.setProperty('--ox',x+'px');uf.style.setProperty('--oy',y+'px');
  body.querySelectorAll('.tool').forEach(w=>w.hidden=true);bar.style.visibility='hidden';
  uf.hidden=false;void uf.offsetWidth;uf.classList.add('open');
  setTimeout(()=>{location.href=t.href},reduce?0:560);
}
addEventListener('pageshow',e=>{if(e.persisted){bar.style.visibility='';uf.classList.remove('open');uf.hidden=true;document.body.classList.remove('sp-lock')}});

/* hooks into the studio */
$('#toastGo')?.addEventListener('click',()=>{const c=$('#calib');if(c)c.open=true;open(['calib'],byId('calib').el)});
// clicking a note in the tab means "fix it on the fretboard", so bring the fretboard along
$('#tab')?.addEventListener('click',()=>{if(!openSet.includes('train'))setTimeout(()=>{openSet.push('train');show();try{history.replaceState({sp:openSet},'','#'+openSet.join('+'))}catch(e){}},0)});
$('#whoPanel')&&new MutationObserver(()=>{if(openSet.includes('players')&&$('#whoPanel').hidden)$('#whoPanel').hidden=false}).observe($('#whoPanel'),{attributes:true,attributeFilter:['hidden']});

/* ---- drawing: everything hand-drawn, re-inked a few times a second (the "boil" of hand animation) ---- */
function rng(s){s=(s>>>0)||1;return()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296}
let R=Math.random;
const jit=a=>(R()-.5)*2*a;
function ring(x,y,rx,ry,{w=1.3,col='#fff',alpha=1,passes=2,amp=.025,start=0,end=TAU,dash=null,front=null}={}){
  g.save();g.strokeStyle=col;g.lineWidth=w;g.globalAlpha=alpha;g.lineCap='round';if(dash)g.setLineDash(dash);
  for(let p=0;p<passes;p++){
    const p1=R()*TAU,p2=R()*TAU,ov=.12+R()*.2,s0=start+jit(.08),e0=end===TAU?TAU+ov:end+jit(.06);
    g.beginPath();const N=Math.max(24,Math.round((rx+ry)*.5*(e0-s0)/5));
    for(let i=0;i<=N;i++){const a=s0+(e0-s0)*i/N;if(front!==null&&((Math.sin(a)>0)!==front)){g.moveTo(x+Math.cos(a)*rx,y+Math.sin(a)*ry);continue}
      const k=1+amp*Math.sin(a*3+p1)+amp*.7*Math.sin(a*5+p2);g.lineTo(x+Math.cos(a)*rx*k+jit(.3),y+Math.sin(a)*ry*k+jit(.3))}
    g.stroke();g.globalAlpha=alpha*.55;g.lineWidth=w*.7}
  g.restore();
}
function line(x0,y0,x1,y1,col,w=1,a=1){g.save();g.strokeStyle=col;g.lineWidth=w;g.globalAlpha=a;g.lineCap='round';g.beginPath();
  const mx=(x0+x1)/2+jit(1.2),my=(y0+y1)/2+jit(1.2);g.moveTo(x0+jit(.6),y0+jit(.6));g.quadraticCurveTo(mx,my,x1+jit(.6),y1+jit(.6));g.stroke();g.restore()}
function hatch(x,y,r,ang,gap,col,a=.6,w=.9){g.save();g.beginPath();g.arc(x,y,r*.97,0,TAU);g.clip();
  const c=Math.cos(ang),s=Math.sin(ang);for(let d=-r;d<=r;d+=gap){const h=Math.sqrt(Math.max(0,r*r-d*d))*(1.05+jit(.08));
    line(x-s*d-c*h,y+c*d-s*h,x-s*d+c*h,y+c*d+s*h,col,w,a)}g.restore()}
function shade(x,y,r,col,light=.35){const gr=g.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r);gr.addColorStop(0,col);gr.addColorStop(1,'#000');
  g.save();g.globalAlpha=light;g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.restore()}
function sphere(x,y,r,col){shade(x,y,r,col,.55);hatch(x+r*.25,y+r*.25,r*.8,-.7,Math.max(2.6,r/6),'#000',.55,1);ring(x,y,r,r,{col,w:1.5})}
function txt(s,x,y,size,col,rot=0){g.save();g.translate(x,y);g.rotate(rot);g.fillStyle=col;g.font=`${size}px 'Terminal Grotesque',Futura,Jost,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(s,0,0);g.restore()}

/* ---- cymatic objects: sand on vibrating plates, standing waves, roses, Lissajous, ink ---- */
const cache={};
// sand settles where the plate does not move: sample points near the nodal lines of f(u,v) on [-1,1]^2
function sand(key,f,count=900,eps=.05,disc=true){count=Math.round(count*1.7);if(cache[key])return cache[key];const r=rng(key.length*977+key.charCodeAt(0)),pts=[];let tries=0;
  while(pts.length<count&&tries<count*400){tries++;const u=r()*2-1,v=r()*2-1;if(disc&&u*u+v*v>1)continue;if(Math.abs(f(u,v))<eps)pts.push([u,v,r()])}return cache[key]=pts}
function drawSand(pts,x,y,r,col,a=.9,sz=1.4,shake=0){g.save();g.fillStyle=col;for(const[u,v,q]of pts){g.globalAlpha=a*(.45+.55*q);g.fillRect(x+u*r+jit(shake),y+v*r+jit(shake),sz,sz)}g.restore()}
const plateSq=(n,m)=>(u,v)=>{const X=(u+1)/2*Math.PI,Y=(v+1)/2*Math.PI;return Math.cos(n*X)*Math.cos(m*Y)-Math.cos(m*X)*Math.cos(n*Y)};
const plateDisc=(n,k)=>(u,v)=>{const rr=Math.hypot(u,v),th=Math.atan2(v,u);return Math.cos(n*th)*Math.sin(k*Math.PI*rr+.3)*(1-rr*.2)};
function wave(x,y,rx,ry,m,amp,ph,{col='#fff',w=1,a=1,rot=0}={}){g.save();g.strokeStyle=col;g.lineWidth=w;g.globalAlpha=a;g.beginPath();
  const N=Math.max(90,m*14);for(let i=0;i<=N;i++){const t=i/N*TAU,k=1+amp*Math.sin(m*t+ph);g.lineTo(x+Math.cos(t+rot)*rx*k+jit(.25),y+Math.sin(t+rot)*ry*k+jit(.25))}g.stroke();g.restore()}
// a standing wave on a loop: two strands that cross at the nodes (the "eyes" in a vibrating string photo)
function standing(x,y,rx,ry,m,A,ph,col,a=.6,w=1,front=null){for(const s of[1,-1]){g.save();g.strokeStyle=col;g.lineWidth=w;g.globalAlpha=a;g.beginPath();
  const N=Math.max(160,m*12);let pen=false;for(let i=0;i<=N;i++){const t=i/N*TAU;if(front!==null&&((Math.sin(t)>0)!==front)){pen=false;continue}
   const k=1+s*A*Math.sin(m*t)*Math.cos(ph),px=x+Math.cos(t)*rx*k+jit(.25),py=y+Math.sin(t)*ry*k+jit(.25);pen?g.lineTo(px,py):g.moveTo(px,py);pen=true}g.stroke();g.restore()}}
function rose(x,y,R,k,ph,col,a=.7,w=1,squash=1){g.save();g.strokeStyle=col;g.globalAlpha=a;g.lineWidth=w;g.beginPath();const N=360;
  for(let i=0;i<=N;i++){const t=i/N*TAU*(k%1?2:1),rr=R*Math.cos(k*t+ph);g.lineTo(x+Math.cos(t)*rr+jit(.3),y+Math.sin(t)*rr*squash+jit(.3))}g.stroke();g.restore()}
function liss(x,y,R,A,B,d,col,a=.75,w=1){g.save();g.strokeStyle=col;g.globalAlpha=a;g.lineWidth=w;g.beginPath();for(let i=0;i<=300;i++){const t=i/300*TAU;g.lineTo(x+Math.sin(A*t+d)*R+jit(.3),y+Math.sin(B*t)*R+jit(.3))}g.stroke();g.restore()}
function glow(x,y,r,col,a=.35){const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,col);gr.addColorStop(1,'rgba(0,0,0,0)');g.save();g.globalAlpha=a;g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();g.restore()}

const deco={
 // the sun: a cymatic mandala. Higher level = higher modes, wider wobble
 sun(t,x,y,r,now){const lv=level(),ph=now*.0007;glow(x,y,r*1.9,C.wine,.55);
  for(let k=0;k<6;k++){const rr=r*(.32+k*.15),m=[6,9,12,15,18,24][k],A=.025+lv*.08+(k%2)*.015;
   wave(x,y,rr,rr,m,A,ph*(k%2?1:-1)+k,{col:k%3===1?C.aqua:k%3===2?'#FFB3B1':C.red,w:k===5?1.8:1,a:.8})}
  rose(x,y,r*.95,6,ph*.3,C.red,.35,1);rose(x,y,r*.6,4.5,-ph*.4,C.aqua,.35,.8);
  drawSand(sand('sun',plateDisc(6,3),700,.045),x,y,r*1.02,'#FFD9D8',.55+lv*.4,1.1,lv*2);
  standing(x,y,r*1.25,r*1.25,12,.06+lv*.12,now*.004,C.red,.5,1)},
 // calibrate: a circular Chladni plate; its nodal diameter swings with the tuner
 calib(t,x,y,r){const c=cents();glow(x,y,r*1.4,C.teal,.3);
  drawSand(sand('cal',plateDisc(2,2),520,.05),x,y,r,C.aqua,.9,1.1);
  wave(x,y,r*1.08,r*1.08,8,.04,0,{col:C.aqua,w:1,a:.6});
  line(x-Math.sin(c)*r*1.25,y+Math.cos(c)*r*1.25,x+Math.sin(c)*r*1.25,y-Math.cos(c)*r*1.25,C.red,1.4,.85)},
 // circle of fifths: a 12-node standing wave with a bead at every key; the heard key glows red
 fifths(t,x,y,r,now){const k=keyIndex();glow(x,y,r*1.5,C.teal,.28);
  standing(x,y,r,r,12,.13,now*.002,C.aqua,.7,1);rose(x,y,r*.7,6,now*.0002,C.teal,.6,.9);
  drawSand(sand('fif',plateDisc(6,1),260,.05),x,y,r*.55,C.aqua,.7);
  for(let i=0;i<12;i++){const a=i/12*TAU-Math.PI/2,on=i===k;g.save();g.fillStyle=on?C.red:'#BFF';g.globalAlpha=on?1:.8;g.beginPath();
   g.arc(x+Math.cos(a)*r*1.12+jit(.3),y+Math.sin(a)*r*1.12+jit(.3),on?3.6:1.8,0,TAU);g.fill();g.restore()}},
 // live tab: six strings as six interference rings, each ringing in its own mode
 tab(t,x,y,r,now){glow(x,y,r*1.4,C.rose,.35);const c=tabCount();
  for(let s=0;s<6;s++){const rr=r*(.35+s*.13),m=3+s*2;wave(x,y,rr,rr*.82,m,.07,now*.0015*(s%2?1:-1)+c*.7+s,{col:s%2?C.aqua:'#FFC9C7',w:.6+s*.22,a:.85})}
  drawSand(sand('tab',(u,v)=>Math.sin(9*Math.hypot(u,v*1.2)),300,.08),x,y,r*1.02,'#FFD9D8',.5)},
 // train & edit: the square plate from the pink grid, sand on the nodal lines
 train(t,x,y,r){glow(x,y,r*1.4,C.mid,.3);const s=r*.9;
  drawSand(sand('trn',plateSq(5,2),900,.06,false),x,y,s,'#FFC9C7',.85,1.1);
  g.save();g.strokeStyle=C.mid;g.globalAlpha=.7;g.lineWidth=1;for(let p=0;p<2;p++){g.beginPath();g.moveTo(x-s+jit(1),y-s+jit(1));g.lineTo(x+s+jit(1),y-s+jit(1));g.lineTo(x+s+jit(1),y+s+jit(1));g.lineTo(x-s+jit(1),y+s+jit(1));g.closePath();g.stroke()}g.restore()},
 // players: two voices as a Lissajous figure
 moons(t,x,y,r,now){glow(x,y,r*1.5,C.teal,.25);liss(x,y,r*1.1,3,2,now*.0006,C.aqua,.8,1);liss(x,y,r*.75,2,3,-now*.0005,C.red,.7,.9)},
 // looper: nested loops in 4, 8 and 16 modes, a tilted torus of standing waves
 saturn(t,x,y,r,now){glow(x,y,r*1.6,C.wine,.4);const L=[[4,1.05],[8,1.5],[16,1.95]];
  L.forEach(([m,k],i)=>standing(x,y,r*k,r*k*.38,m,.09,now*.0016*(i+1),i===1?C.aqua:C.red,.85,1.2));
  drawSand(sand('lp',plateDisc(4,2),300,.05),x,y,r*.6,'#FFB3B1',.8);
  txt('4',x+r*1.05,y+r*.5,10,'#FFB3B1');txt('8',x+r*1.5,y+r*.68,10,'#BFF');txt('16',x+r*1.95,y+r*.86,10,'#FFB3B1')},
 // instructions: the pencil sphere from the sketches, hatched, about to become a ring
 help(t,x,y,r){g.save();g.beginPath();g.arc(x,y,r,0,TAU);g.clip();for(let k=0;k<2;k++){const a=k?-.7:.5;const c=Math.cos(a),s=Math.sin(a);
   for(let d=-r;d<=r;d+=2.6){if(k&&d<-r*.1)continue;const h=r*1.1;line(x-s*d-c*h,y+c*d-s*h,x-s*d+c*h,y+c*d+s*h,'#BFD',.6,.45)}}g.restore();
  ring(x,y,r,r,{col:'#BFD',w:1.1,alpha:.8});wave(x,y,r*1.5,r*.5,7,.08,0,{col:C.mid,w:.8,a:.6});txt('?',x,y+1,r*1.1,'#fff')},
 // about: a mirrored ink blot
 about(t,x,y,r){const q=rng(4242);g.save();g.fillStyle=C.wine;g.globalAlpha=.95;for(let i=0;i<9;i++){const dx=q()*r*.8,dy=(q()-.5)*r*1.6,s=r*(.15+q()*.35);
   for(const sg of[1,-1]){g.beginPath();g.ellipse(x+sg*dx+jit(.3),y+dy,s,s*(.7+q()*.6),0,0,TAU);g.fill()}}g.restore();
  for(let i=0;i<5;i++){const a=-Math.PI/2+(i-2)*.35;line(x,y-r*.3,x+Math.cos(a)*r*1.5,y+Math.sin(a)*r*1.5,C.red,.8,.6)};txt('i',x,y+1,r*.9,'#FFD9D8')},
 // play a file: an ink fan of beads and drips, trailing sand
 comet(t,x,y,r,now,vx,vy){const l=Math.hypot(vx,vy)||1,ux=-vx/l,uy=-vy/l;
  for(let i=0;i<22;i++){const d=r*(1+i*.9),s=Math.sin(i*1.7+now*.003)*i*.5;g.save();g.fillStyle=i%3?C.aqua:'#fff';g.globalAlpha=Math.max(.08,.9-i*.04);
   g.beginPath();g.arc(x+ux*d-uy*s,y+uy*d+ux*s,Math.max(.6,r*.35-i*.05),0,TAU);g.fill();g.restore()}
  wave(x,y,r,r,5,.15,now*.004,{col:C.aqua,w:1.2,a:.9});rose(x,y,r*.8,2.5,now*.002,'#fff',.7,.8)},
};

/* live readings from the studio */
const level=()=>{const w=parseFloat($('#lvl')?.style.width)||0;return Math.min(1,w/100)};
const cents=()=>{const m=($('#cents')?.textContent||'').match(/(-?\+?\d+)\s*¢/);return m?Math.max(-1,Math.min(1,parseInt(m[1])/50))*.9:0};
const NAMES=['C','G','D','A','E','B','F♯','C♯','G♯','D♯','A♯','F'];
const keyIndex=()=>{const k=($('#hubKey')?.textContent||'').trim();if(!k||/play/i.test(k))return -1;const n=k.split(/\s/)[0].replace('#','♯').replace(/m$/,'');return NAMES.indexOf(n)};
const tabCount=()=>$('#tab')?.querySelectorAll('.tcol:not(.lab)').length||0;

/* ---- layout + animation ---- */
let W=0,H=0,DPR=1,cx=0,cy=0,RO=0,sunR=40,ell=.42,t0=performance.now(),paused=0,held=false,frozen=0,lastBoil=-1;
function layout(){const r=space.getBoundingClientRect();DPR=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);
  cx=W/2;cy=H*.5;ell=W<640?Math.min(1.5,Math.max(.62,H/W*.82)):.42;RO=Math.min(W*(W<640?.38:.47),H*.44/ell);sunR=Math.max(40,Math.min(96,RO*.18));lastBoil=-1}
const orbR=i=>sunR*1.9+(RO-sunR*1.9)*(i+.4)/(NORB-.4);
space.addEventListener('pointerover',e=>{if(e.target.closest('.planet'))held=true});
space.addEventListener('pointerout',e=>{if(e.target.closest('.planet')&&!e.relatedTarget?.closest?.('.planet'))held=false});
space.addEventListener('focusin',()=>held=true);space.addEventListener('focusout',()=>held=false);
let stars=[];
function frame(now){
  requestAnimationFrame(frame);
  if(!uf.hidden&&uf.classList.contains('open')&&!document.hidden)return; // space sleeps while a tool is unfurled
  if(!W)layout();
  if(held||reduce){if(!frozen)frozen=now}else if(frozen){paused+=now-frozen;frozen=0}
  const tm=(frozen||now)-t0-paused, boil=Math.floor(now/150);
  if(boil===lastBoil&&!held)return;lastBoil=boil;
  R=rng(boil*7919+13);
  g.setTransform(DPR,0,0,DPR,0,0);g.clearRect(0,0,W,H);
  if(stars.length===0){const r=rng(99);stars=Array.from({length:Math.round(W*H/9000)},()=>[r()*W,r()*H,r()<.15?1.4:.7,r()])}
  for(const[sx,sy,sz,c]of stars){g.globalAlpha=.25+.35*Math.abs(Math.sin(now*.0004+c*20));g.fillStyle=c<.2?C.red:'#BFF';g.fillRect(sx,sy,sz,sz)}g.globalAlpha=1;
  // orbits are cymatic loops: standing waves that breathe, sand beads resting on their nodes
  for(let i=0;i<NORB;i++){const r=orbR(i),m=[7,10,13,16,19,23,28][i],A=.018+.01*Math.sin(now*.0005+i),col=i%2?C.red:C.aqua;
    standing(cx,cy,r,r*ell,m,A*1.4,now*.0012*(1+i*.15),col,.38,.9);
    if(i%2===0)wave(cx,cy,r*1.012,r*ell*1.012,m*2,.006,now*.0004*(i+1),{col,w:.6,a:.22});
    g.save();g.fillStyle=i%2?'#FFB3B1':'#BFF';g.globalAlpha=.55;for(let j=0;j<m*2;j++){const t=j/(m*2)*TAU;g.fillRect(cx+Math.cos(t)*r-1,cy+Math.sin(t)*r*ell-1,2,2)}g.restore()}
  // positions
  const pos=[];
  for(const t of T){
    let x,y,z=0,vx=1,vy=0,sc=1;
    if(t.kind==='sun'){x=cx;y=cy}
    else if(t.kind==='comet'){const a=RO*1.02,b=RO*ell*.9,ph=tm*.00011+2.2,e=.55;x=cx+a*(Math.cos(ph)-e)*.9+RO*.2;y=cy-b*Math.sin(ph)*.8-RO*ell*.15;
      vx=-Math.sin(ph);vy=-Math.cos(ph)*.4;z=Math.sin(ph)}
    else{const r=orbR(t.orb),w=.00016*Math.pow(orbR(0)/r,1.5)*(reduce?0:1),ph=(t.phase||0)+t.orb*2.39996+tm*w;
      x=cx+Math.cos(ph)*r;y=cy+Math.sin(ph)*r*ell;z=Math.sin(ph);vx=-Math.sin(ph);vy=Math.cos(ph)*ell}
    sc=t.kind==='sun'?1:(.82+.22*(z+1)/2);
    const rad=(t.kind==='sun'?sunR:t.r*1.45*Math.max(.7,Math.min(1.25,RO/420)))*sc;
    pos.push({t,x,y,z,vx,vy,rad});
  }
  pos.sort((a,b)=>(a.t.kind==='sun'?0:a.z)-(b.t.kind==='sun'?0:b.z));
  for(const p of pos){
    // a planet behind the sun is hidden by it, like a real eclipse
    deco[p.t.kind](p.t,p.x,p.y,p.rad,now,p.vx,p.vy);
    const el=p.t.el,s=Math.max(44,p.rad*2.2);el.style.left=p.x+'px';el.style.top=p.y+'px';el.style.width=el.style.height=s+'px';
    el.style.zIndex=p.t.kind==='sun'?5:Math.round(5+p.z*4);
    el.style.opacity=p.t.kind!=='sun'&&p.z<0&&Math.abs(p.x-cx)<sunR*1.1&&Math.abs(p.y-cy)<sunR?.35:1;
  }
  // live labels
  const sun=byId('listen').el,nt=($('#note')?.textContent||'?').trim(),st=($('#status')?.textContent||'').trim(),bn=$('#banner');
  sun.querySelector('.nm').textContent=nt==='?'?'Listen':nt;
  sun.querySelector('small').textContent=bn&&bn.style.display==='block'?'⚠ '+bn.textContent.slice(0,40):(st||'start · input · level');
  const pl=byId('players').el.querySelector('small');pl.textContent=($('#whoBtn')?.textContent||'').trim().slice(0,26);
  const tc=tabCount();byId('tab').el.querySelector('small').textContent=tc?`${tc} note${tc>1?'s':''} so far`:'play · print · MIDI';
  const k=($('#hubKey')?.textContent||'').trim();byId('circle').el.querySelector('small').textContent=k&&!/play/i.test(k)?'key: '+k:'key & chords';
  const cs=$('#calState')?.textContent||'';byId('calib').el.classList.toggle('start',!/done/.test(cs));
}
addEventListener('resize',()=>{W=0});
document.fonts?.ready.then(()=>{W=0});
requestAnimationFrame(frame);

/* deep links: index.html#tab opens the tab straight away */
const first=location.hash.slice(1).split('+').filter(id=>byId(id)?.tool);
if(first.length)setTimeout(()=>open(first,null,false),60);
})();
