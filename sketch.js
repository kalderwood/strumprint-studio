// Strumprint Studio skin: pink noise, shared by every page. Public domain (Unlicense).
// Everything here is drawn by code (no photos): film grain, a faint thermal heatmap with topographic
// contour lines, eroded pink splatter bands with connector lines, line-art weeds, a smoky stage for the
// footer, redaction-block headlines and the big footer wordmark.
(()=>{
const TAU=Math.PI*2,$=s=>document.querySelector(s);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- ink filters: torn card edges, rough wordmark, slight ink bleed on headings ---------- */
document.body.insertAdjacentHTML('afterbegin',`<svg width="0" height="0" style="position:absolute" aria-hidden="true">
 <filter id="torn" x="-4%" y="-4%" width="108%" height="108%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="3" seed="7"/><feDisplacementMap in="SourceGraphic" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter>
 <filter id="torn2" x="-2%" y="-6%" width="104%" height="112%"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="4" seed="4"/><feDisplacementMap in="SourceGraphic" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter>
 <filter id="ink" x="-2%" y="-4%" width="104%" height="108%"><feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="1" seed="2"/><feDisplacementMap in="SourceGraphic" scale="1.6" xChannelSelector="R" yChannelSelector="G"/></filter>
 <filter id="tvwave" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".004 .09" numOctaves="1" seed="2"><animate attributeName="seed" values="1;7;3;9;5" dur=".5s" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" scale="34" xChannelSelector="R" yChannelSelector="G"/></filter>
 <filter id="rough"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="3" xChannelSelector="R" yChannelSelector="G"/></filter>
 <filter id="rough2"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="11"/><feDisplacementMap in="SourceGraphic" scale="4" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`);

/* ---------- seeded random and smooth value noise ---------- */
function rng(s){s=(s>>>0)||1;return()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296}
function hash(x,y,s){let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,2147483647);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
function vnoise(x,y,s){const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
  const a=hash(xi,yi,s),b=hash(xi+1,yi,s),c=hash(xi,yi+1,s),d=hash(xi+1,yi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function fbm(x,y,s,o=4){let t=0,a=.5,f=1,n=0;for(let i=0;i<o;i++){t+=a*vnoise(x*f,y*f,s+i*17);n+=a;a*=.5;f*=2.03}return t/n}

/* ---------- film grain tile ---------- */
{const c=document.createElement('canvas');c.width=c.height=220;const g=c.getContext('2d'),im=g.createImageData(220,220),r=rng(9);
 for(let i=0;i<im.data.length;i+=4){const v=r()*255|0;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255}g.putImageData(im,0,0);
 document.documentElement.style.setProperty('--grain',`url(${c.toDataURL('image/png')})`)}

/* the page menu always sits at the very top */
{const n=$('nav[aria-label=Pages]'),m=$('main'),t=$('#ttl');if(n&&t&&t.parentElement&&!m.contains(t)){t.before(n);n.classList.add('topnav')}else if(n&&m&&m.firstElementChild!==n)m.prepend(n)}
/* big page titles shrink to fit their column */
function fitH1(){document.querySelectorAll('h1:not(.sr),body.doc p.name').forEach(h=>{h.style.removeProperty('--h1size');const fs=parseFloat(getComputedStyle(h).fontSize);
  const r=document.createRange();r.selectNodeContents(h);const w=r.getBoundingClientRect().width,avail=h.clientWidth;if(w>avail&&avail>0)h.style.setProperty('--h1size',Math.floor(fs*avail/w*.97)+'px')})}
/* pink tiles on the reading pages */
const cur=($('nav[aria-label=Pages] a[aria-current]')||{}).getAttribute?.('href')||'';
if(/instructions|about/.test(cur))document.body.classList.add('doc');
fitH1();addEventListener('resize',fitH1);
/* ---------- Instructions and About: every section becomes an old TV on a stacked wall ---------- */
if(document.body.classList.contains('doc')){
  const heads=[...document.querySelectorAll('main>h2')];
  if(heads.length){
    const wall=document.createElement('div');wall.className='tvwall';heads[0].before(wall);
    const KINDS=['wood','orange','black','cream','magenta'],r=rng(77);
    heads.forEach((h,i)=>{const card=h.nextElementSibling&&h.nextElementSibling.classList.contains('card')?h.nextElementSibling:null,kind=KINDS[i%KINDS.length],ch=String(i+1).padStart(2,'0');
      const tv=document.createElement('section');tv.className='tv '+kind;tv.style.setProperty('--rot',((r()-.5)*2.4).toFixed(2)+'deg');tv.setAttribute('aria-label',h.textContent);
      const ant=(kind==='orange'||kind==='black')?'<div class="tv-ant" aria-hidden="true"><i></i><i></i><b></b></div>':'';
      tv.innerHTML=`${ant}<div class="tv-body"><div class="tv-screen"><div class="tv-content"></div><div class="tv-bars" aria-hidden="true"></div><div class="tv-hum" aria-hidden="true"></div></div>
        <div class="tv-panel"><span class="tv-ch" aria-hidden="true">CH ${ch}</span><button class="tv-knob" type="button" aria-label="Change channel: replay the static on ${h.textContent.replace(/"/g,'')}"></button><button class="tv-knob small" type="button" tabindex="-1" aria-hidden="true"></button><span class="tv-grille" aria-hidden="true"></span></div></div>${kind==='wood'?'<div class="tv-legs" aria-hidden="true"><i></i><i></i></div>':''}`;
      const scr=tv.querySelector('.tv-content');scr.append(h);if(card)scr.append(card);wall.append(tv)});
    const tune=tv=>{tv.classList.remove('on');tv.classList.add('tuning');setTimeout(()=>{tv.classList.remove('tuning');tv.classList.add('on')},reduce?0:950)};
    let turn=0;
    wall.addEventListener('click',e=>{const k=e.target.closest('.tv-knob');if(!k)return;turn+=1;k.style.transform=`rotate(${turn*36}deg)`;tune(k.closest('.tv'))});
    const sets=[...wall.querySelectorAll('.tv')];
    if(reduce||!('IntersectionObserver' in window))sets.forEach(t=>t.classList.add('on'));
    else{const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){io.unobserve(e.target);setTimeout(()=>tune(e.target),120+Math.random()*380)}}),{threshold:.3});sets.forEach(t=>io.observe(t))}
  }
}document.fonts&&document.fonts.ready.then(fitH1);

/* ---------- redaction-block headline on the studio's tagline ---------- */
const sub=$('p.sub');
if(sub&&!sub.dataset.done){sub.dataset.done=1;const r=rng(31),words=sub.textContent.trim().split(/\s+/);let h='<i class="blk" style="width:.9em"></i>';
  words.forEach((w,i)=>{h+=`<span class="w">${w.replace(/[<>&]/g,'')}</span>`;if(i<words.length-1)h+=r()<.45?`<i class="blk" style="width:${(.5+r()*1.8).toFixed(2)}em"></i>`:' '});
  h+='<i class="blk" style="width:1.6em"></i>';sub.innerHTML=h;sub.classList.add('redact');sub.setAttribute('aria-label',words.join(' '))}

/* ---------- smoky stage for the footer: pink haze, grain and stage silhouettes, all drawn ---------- */
function smoke(){const W=1280,H=560,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),r=rng(5);
  const im=g.createImageData(W/4,H/4),d=im.data;
  for(let y=0;y<H/4;y++)for(let x=0;x<W/4;x++){const n=fbm(x*.018,y*.03,3,5),m=fbm(x*.05+9,y*.05,8,3),t=Math.min(1,Math.max(0,n*1.35-.12));
    const k=(y*W/4+x)*4;const cl=[[90,31,49],[200,72,108],[226,104,138],[240,170,196],[214,150,214]];const f=t*(cl.length-1),i=Math.min(cl.length-2,f|0),u=f-i;
    for(let j=0;j<3;j++)d[k+j]=cl[i][j]+(cl[i+1][j]-cl[i][j])*u-(m-.5)*30;d[k+3]=255}
  const o=document.createElement('canvas');o.width=W/4;o.height=H/4;o.getContext('2d').putImageData(im,0,0);g.imageSmoothingQuality='high';g.drawImage(o,0,0,W,H);
  // darker smoke at the top edge
  const tg=g.createLinearGradient(0,0,0,H*.35);tg.addColorStop(0,'rgba(20,8,12,.55)');tg.addColorStop(1,'rgba(20,8,12,0)');g.fillStyle=tg;g.fillRect(0,0,W,H*.35);
  // stage silhouettes: amp stacks, mic stands, a drum kit and the stage edge
  g.fillStyle=g.strokeStyle='#0c0a0b';g.lineCap='round';
  const amp=(x,w,h)=>{g.fillRect(x,H*.78-h,w,h);g.fillStyle='rgba(60,30,40,.6)';for(let i=0;i<3;i++)g.fillRect(x+6,H*.78-h+8+i*(h/3),w-12,2);g.fillStyle='#0c0a0b'};
  amp(30,150,130);amp(40,130,70);amp(W-190,160,150);amp(W-180,140,60);
  const stand=(x,y,bx,by,lw=4)=>{g.lineWidth=lw;g.beginPath();g.moveTo(x,H*.8);g.lineTo(x,y);g.lineTo(bx,by);g.stroke();g.beginPath();g.ellipse(bx,by,10,6,-.5,0,TAU);g.fill();
    g.lineWidth=3;g.beginPath();g.moveTo(x,H*.8);g.lineTo(x-24,H*.84);g.moveTo(x,H*.8);g.lineTo(x+24,H*.84);g.stroke()};
  stand(330,H*.42,420,H*.33);stand(W-360,H*.4,W-440,H*.3);stand(W*.5+210,H*.5,W*.5+150,H*.42,3);
  // drums
  g.beginPath();g.ellipse(W*.5,H*.66,70,70,0,0,TAU);g.fill();g.fillRect(W*.5-110,H*.6,60,70);g.fillRect(W*.5+50,H*.62,60,60);
  g.lineWidth=3;[[W*.5-170,H*.45,60],[W*.5+180,H*.43,70],[W*.5-60,H*.5,40]].forEach(([x,y,rx])=>{g.beginPath();g.moveTo(x,H*.8);g.lineTo(x,y);g.stroke();g.beginPath();g.ellipse(x,y,rx,8,(r()-.5)*.3,0,TAU);g.fill()});
  // ragged stage edge
  g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=8)g.lineTo(x,H*.8+fbm(x*.02,1,6,3)*24-12);g.lineTo(W,H);g.fill();g.fillRect(0,H*.86,W,H);
  // grain
  const gi=g.getImageData(0,0,W,H),gd=gi.data;for(let i=0;i<gd.length;i+=4){const v=(r()-.5)*38;gd[i]+=v;gd[i+1]+=v;gd[i+2]+=v}g.putImageData(gi,0,0);
  return c.toDataURL('image/jpeg',.82)}

/* ---------- the big footer ---------- */
const main=$('main');
if(main&&!$('.skinfoot')){
  const links=[...document.querySelectorAll('nav[aria-label=Pages] a')].map(a=>`<a href="${a.getAttribute('href')}">${a.textContent}</a>`).join('');
  const home=/^(index\.html)?$/.test(cur)||cur==='index.html';
  const f=document.createElement('footer');f.className='skinfoot';
  f.innerHTML=`<div class="sf-stage"><div><h3>Every strum leaves a print.</h3><p>Play live and watch it become notes, tab, loops and tone. Free, open source and public domain.</p>${home?'<a class="go" href="instructions.html">Read the instructions</a>':'<a class="go" href="index.html">Open the studio</a>'}</div></div>
    <div class="row"><div class="cap">A free, open-source<br>guitar studio</div><nav aria-label="Footer">${links}</nav><div class="cap">Built from sound, sand<br>and open code.</div></div>
    <div class="mark" aria-hidden="true"><i>Strumprint</i><b>Strumprint</b></div>
    <div class="legal"><span><a href="LICENSE">Public domain (Unlicense)</a><a href="pedals.html#credits">Credits</a><a href="about.html">About</a></span><span>Strumprint Studio · ${new Date().getFullYear()}</span></div>`;
  main.after(f);
  setTimeout(()=>{try{document.documentElement.style.setProperty('--smoke',`url(${smoke()})`)}catch(e){}},30);
  const fit=()=>{const m=f.querySelector('.mark'),b=m.querySelector('b'),w=m.clientWidth-parseFloat(getComputedStyle(m).paddingLeft)*2;b.style.setProperty('--msize','100px');m.style.setProperty('--msize','100px');
    const k=w/Math.max(1,b.getBoundingClientRect().width);m.style.setProperty('--msize',Math.max(30,100*k*.995)+'px');b.style.removeProperty('--msize')};
  fit();addEventListener('resize',fit);document.fonts&&document.fonts.ready.then(fit);
}

/* ---------- background: faint heatmap + contours, pink splatter bands, line-art weeds ---------- */
const cv=document.createElement('canvas');cv.id='sketchbg';cv.setAttribute('aria-hidden','true');document.body.prepend(cv);
const g=cv.getContext('2d');
// thermal ramp, kept dark and muted so it only tints the black
const HEAT=[[14,30,52],[22,74,88],[150,112,40],[176,82,34],[168,40,58],[200,70,110]];
function heat(t){t=Math.max(0,Math.min(1,t))*(HEAT.length-1);const i=Math.min(HEAT.length-2,t|0),u=t-i;return HEAT[i].map((v,j)=>v+(HEAT[i+1][j]-v)*u)}
function heatmap(W,H){
  const S=6,w=Math.ceil(W/S),h=Math.ceil(H/S),off=document.createElement('canvas');off.width=w;off.height=h;const o=off.getContext('2d'),im=o.createImageData(w,h),d=im.data,F=new Float32Array((w+1)*(h+1));
  for(let y=0;y<=h;y++)for(let x=0;x<=w;x++)F[y*(w+1)+x]=fbm(x*S/520,y*S/520,21,4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=F[y*(w+1)+x],mask=Math.max(0,fbm(x*S/900+40,y*S/900,55,3)*1.9-.78),c=heat((v-.25)*1.9),k=(y*w+x)*4;
    d[k]=c[0];d[k+1]=c[1];d[k+2]=c[2];d[k+3]=Math.min(1,mask)*42}
  o.putImageData(im,0,0);g.imageSmoothingEnabled=true;g.drawImage(off,0,0,W,H);
  // dashed survey grid, very faint
  g.save();g.strokeStyle='rgba(241,232,234,.035)';g.lineWidth=1;g.setLineDash([2,5]);
  for(let x=0;x<W;x+=48){g.beginPath();g.moveTo(x+.5,0);g.lineTo(x+.5,H);g.stroke()}for(let y=0;y<H;y+=48){g.beginPath();g.moveTo(0,y+.5);g.lineTo(W,y+.5);g.stroke()}g.restore();
  // topographic contour lines (marching squares on the same field)
  g.save();g.lineWidth=1;g.beginPath();
  for(let L=.3;L<.75;L+=.028){for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const a=F[y*(w+1)+x],b=F[y*(w+1)+x+1],c=F[(y+1)*(w+1)+x+1],e=F[(y+1)*(w+1)+x],idx=(a>L)|((b>L)<<1)|((c>L)<<2)|((e>L)<<3);if(idx===0||idx===15)continue;
    const X=x*S,Y=y*S,t=(p,q)=>(L-p)/(q-p||1e-6),T=[X+t(a,b)*S,Y],R=[X+S,Y+t(b,c)*S],B=[X+t(e,c)*S,Y+S],Lf=[X,Y+t(a,e)*S];
    const seg=(p,q)=>{g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1])};
    switch(idx){case 1:case 14:seg(Lf,T);break;case 2:case 13:seg(T,R);break;case 3:case 12:seg(Lf,R);break;case 4:case 11:seg(R,B);break;case 6:case 9:seg(T,B);break;case 7:case 8:seg(Lf,B);break;case 5:seg(Lf,T);seg(R,B);break;case 10:seg(T,R);seg(Lf,B);break}}}
  const cg=g.createLinearGradient(0,0,W,H);cg.addColorStop(0,'rgba(241,232,234,.07)');cg.addColorStop(.5,'rgba(242,167,190,.05)');cg.addColorStop(1,'rgba(241,232,234,.07)');g.strokeStyle=cg;g.stroke();g.restore();
}
function band(W,H,y0,slope,seed){
  const S=2,hw=Math.min(240,W*.16),top=Math.max(0,y0-hw*1.8-Math.abs(slope)*W*.5),bot=Math.min(H,y0+hw*1.8+Math.abs(slope)*W*.5),w=Math.ceil(W/S),h=Math.ceil((bot-top)/S);if(h<=0)return;
  const off=document.createElement('canvas');off.width=w;off.height=h;const o=off.getContext('2d'),im=o.createImageData(w,h),d=im.data;
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){const x=xx*S,y=top+yy*S,yc=y0+slope*(x-W/2)+(fbm(x*.003,seed,seed,3)-.5)*hw*1.6,dist=Math.abs(y-yc)/hw;
    const v=fbm(x*.011,y*.011,seed,5)*.95+(1-dist)*.75-.82+(vnoise(x*.09,y*.09,seed+5)-.5)*.16;if(v>0){const k=(yy*w+xx)*4;d[k]=220;d[k+1]=92;d[k+2]=126;d[k+3]=v>.04?235:150}}
  o.putImageData(im,0,0);g.imageSmoothingEnabled=false;g.drawImage(off,0,top,W,h*S);g.imageSmoothingEnabled=true;
  // hollow squares on the band, tied off with thin lines
  const r=rng(seed*7+1);g.save();g.strokeStyle='rgba(220,92,126,.9)';g.lineWidth=1.4;
  for(let i=0;i<4;i++){const x=W*(.2+r()*.6),y=y0+slope*(x-W/2)+(r()-.5)*hw*.8,s=30+r()*26;g.fillStyle='#0f0e0f';g.fillRect(x,y,s,s);g.strokeRect(x-4,y-4,s+8,s+8);
    const tx=r()<.5?x-120-r()*160:x+s+120+r()*160,ty=y+(r()-.5)*260;g.beginPath();g.moveTo(x+s/2,y+s/2);g.lineTo(tx,ty);g.stroke()}
  g.restore()}
function weed(x,yb,hgt,seed,lean){const r=rng(seed);g.save();g.strokeStyle='rgba(220,92,126,.55)';g.lineWidth=1.1;g.lineJoin='round';
  const pts=[];for(let i=0;i<=24;i++){const t=i/24;pts.push([x+lean*t*t*hgt*.25+Math.sin(t*5+seed)*4,yb-t*hgt])}
  // stem drawn as an outline
  for(const s of[-1,1]){g.beginPath();pts.forEach(([px,py],i)=>{const w=(1-i/24)*3+.6;i?g.lineTo(px+s*w,py):g.moveTo(px+s*w,py)});g.stroke()}
  // narrow leaves, alternating sides, shrinking toward the top
  for(let i=3;i<24;i+=1+(r()*2|0)){const[px,py]=pts[i],side=i%2?1:-1,len=(1-i/26)*hgt*.22+10,ang=side*(.5+r()*.5)-Math.PI/2+lean*.2,cx=px+Math.cos(ang)*len,cy=py+Math.sin(ang)*len,wd=len*.13;
    const nx=-Math.sin(ang)*wd,ny=Math.cos(ang)*wd,mx=(px+cx)/2,my=(py+cy)/2+len*.12;
    g.beginPath();g.moveTo(px,py);g.quadraticCurveTo(mx+nx,my+ny,cx,cy+len*.08);g.quadraticCurveTo(mx-nx,my-ny,px,py);g.stroke();
    g.beginPath();g.moveTo(px,py);g.lineTo(mx,my+len*.04);g.stroke()}
  g.restore()}
let lastH=0,lastW=0,tmr=0;
function draw(){
  const W=document.documentElement.clientWidth,foot=$('.skinfoot'),H=Math.max(document.documentElement.scrollHeight,innerHeight);
  if(Math.abs(H-lastH)<40&&W===lastW)return;lastH=H;lastW=W;
  const dpr=Math.min(devicePixelRatio||1,1.5);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cv.style.height=H+'px';g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
  const end=foot?foot.offsetTop:H;
  heatmap(W,end);
  band(W,end,Math.min(end*.3,innerHeight*1.15),-.12,3);
  if(end>innerHeight*2.4)band(W,end,end*.72,.1,8);
  const fb=end-20;weed(W*.04,fb,Math.min(380,end*.12),4,.6);weed(W*.12,fb,Math.min(260,end*.09),9,-.4);weed(W*.9,fb,Math.min(300,end*.1),13,-.5);
}
const sched=()=>{clearTimeout(tmr);tmr=setTimeout(draw,220)};
draw();addEventListener('resize',sched);document.fonts&&document.fonts.ready.then(()=>{lastH=0;sched()});
if(window.ResizeObserver)new ResizeObserver(sched).observe(document.body);
})();
