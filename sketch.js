// Strumprint sketchbook layer, shared by every page.
// 1) Pencil filters (#rough, #rough2) that sketch.css puts on outlines, so lines wobble like pen on paper.
// 2) A chalkboard background of hand-drawn studies, drawn by code with jittery double strokes:
//    hatched spheres that become rings and break into blobs, nested compression ellipses,
//    small Chladni plates, arrows and scribbled notes. Teal and red chalk only.
(()=>{
  document.body.insertAdjacentHTML('afterbegin',`<svg width="0" height="0" style="position:absolute" aria-hidden="true">
    <filter id="rough" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="3.4" xChannelSelector="R" yChannelSelector="G"/></filter>
    <filter id="rough2" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="2" seed="11"/><feDisplacementMap in="SourceGraphic" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`);
  const cv=document.createElement('canvas');cv.id='sketchbg';cv.setAttribute('aria-hidden','true');document.body.prepend(cv);
  const g=cv.getContext('2d'),TEAL='18,191,191',RED='205,11,8';
  let R,J;
  const seedOf=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))%2147483647;return h||7};
  // a pen line through points, drawn twice with a little jitter so it looks hand-made
  function pen(pts,col,a,w,closed){for(let pass=0;pass<2;pass++){g.beginPath();pts.forEach(([x,y],i)=>{const jx=x+(R()-.5)*J,jy=y+(R()-.5)*J;i?g.lineTo(jx,jy):g.moveTo(jx,jy)});
      if(closed)g.closePath();g.strokeStyle=`rgba(${col},${a*(pass?.6:1)})`;g.lineWidth=w*(pass?.7:1);g.stroke()}}
  const loop=(cx,cy,rx,ry,rot,wob,n=60,ph=0)=>Array.from({length:n},(_,i)=>{const t=i/n*Math.PI*2,r=1+wob(t+ph);const x=Math.cos(t)*rx*r,y=Math.sin(t)*ry*r;
      return[cx+x*Math.cos(rot)-y*Math.sin(rot),cy+x*Math.sin(rot)+y*Math.cos(rot)]});
  const still=()=>0;
  function hatchedSphere(cx,cy,r,col,a){pen(loop(cx,cy,r,r,0,t=>.02*Math.sin(t*5+R()*6)),col,a,1.2,true);
    for(let k=0;k<26;k++){const rr=r*(.2+.78*R()),a0=R()*6.3,len=.6+R()*1.4;const pts=[];for(let i=0;i<=8;i++){const t=a0+len*i/8;pts.push([cx+Math.cos(t)*rr*.9,cy+Math.sin(t)*rr*.55-r*.1])}pen(pts,col,a*.6,.7)}}
  function torus(cx,cy,r,col,a){pen(loop(cx,cy,r,r,0,t=>.03*Math.sin(t*6)),col,a,1.2,true);pen(loop(cx,cy,r*.32,r*.3,0,still),col,a,1,true);
    for(let k=0;k<5;k++)pen(loop(cx,cy,r*(.42+k*.11),r*(.4+k*.11),0,t=>.02*Math.sin(t*9+k)),col,a*.45,.7,true)}
  function wavyRing(cx,cy,r,col,a,lobes){for(let k=0;k<5;k++)pen(loop(cx,cy,r*(1-k*.08),r*(1-k*.08),0,t=>.14*Math.sin(t*lobes),90),col,a*(k?.5:1),k?.7:1.3,true);
    pen(loop(cx,cy,r*.5,r*.5,0,t=>.1*Math.sin(t*lobes+1),70),col,a,1.1,true)}
  function blobs(cx,cy,r,col,a){for(let k=0;k<7;k++){const x=cx+(R()-.5)*r*2.2,y=cy+(R()-.5)*r*2,s=r*(.12+R()*.3);hatchedSphere(x,y,s,col,a*.9);
      if(R()<.4){const x2=x+s*1.6,y2=y+(R()-.5)*s;pen([[x+s*.8,y],[x2-s*.6,y2]],col,a,s*.5);hatchedSphere(x2,y2,s*.8,col,a*.9)}}}
  function arrow(x1,y1,x2,y2,col,a){pen([[x1,y1],[x2,y2]],col,a,1);const ang=Math.atan2(y2-y1,x2-x1);
    pen([[x2-Math.cos(ang-.4)*9,y2-Math.sin(ang-.4)*9],[x2,y2],[x2-Math.cos(ang+.4)*9,y2-Math.sin(ang+.4)*9]],col,a,1)}
  // sphere -> ring -> waves -> chaos, like a page from a sketchbook
  function sequence(x,y,r,col,a){const step=r*3.1;hatchedSphere(x,y,r,col,a);arrow(x+r*1.15,y,x+step-r*1.2,y,col,a);torus(x+step,y,r,col,a);
    arrow(x+step+r*1.15,y,x+2*step-r*1.3,y,col,a);wavyRing(x+2*step,y,r*1.05,col,a,5+(R()*4|0));arrow(x+2*step+r*1.25,y,x+3*step-r*1.4,y,col,a);blobs(x+3*step,y,r,col,a)}
  // nested compression ellipses fanning out from an axis (octave formation)
  function compression(cx,cy,s,col,a){pen([[cx,cy-s*1.6],[cx,cy+s*1.4]],col,a*1.2,2);
    for(const side of[-1,1])for(let k=0;k<3;k++){const ex=cx+side*s*(.45+k*.42),ey=cy-s*(.7-k*.45),sc=s*(.22+k*.12),rot=side*(.6+k*.25);
      for(let q=0;q<4;q++)pen(loop(ex,ey,sc*(1-q*.22),sc*.55*(1-q*.22),rot,t=>.03*Math.sin(t*4+q),48),col,a*(q%2?.55:1),q?.8:1.4,true)}
    for(const side of[-1,1])for(let q=0;q<4;q++)pen(loop(cx+side*s*.9,cy+s*1.2,s*.8*(1-q*.2),s*.22*(1-q*.2),0,still,48),col,a*.8,1,true)}
  // a little Chladni plate: dots where the plate stays still
  function plate(cx,cy,r,col,a){pen(loop(cx,cy,r,r,0,t=>.02*Math.sin(t*7)),col,a,1.2,true);const n=2+(R()*4|0),m=n+1+(R()*3|0);
    for(let i=0;i<420;i++){const u=R()*2-1,v=R()*2-1;if(u*u+v*v>.92)continue;const f=Math.cos(n*Math.PI*u/2)*Math.cos(m*Math.PI*v/2)+Math.cos(m*Math.PI*u/2)*Math.cos(n*Math.PI*v/2);
      if(Math.abs(f)<.12){g.fillStyle=`rgba(${col},${a})`;g.fillRect(cx+u*r,cy+v*r,1.6,1.6)}}}
  // calligraphic ink fan: rays of dashes, beads and drips around an arc
  function inkFan(cx,cy,r,col,a,a0,span){const rays=22+(R()*14|0);for(let i=0;i<rays;i++){const t=a0+span*i/rays,len=r*(.55+R()*.6),ct=Math.cos(t),st=Math.sin(t);
      pen([[cx+ct*r*.35,cy+st*r*.35],[cx+ct*len,cy+st*len]],col,a,.9);
      const beads=2+(R()*4|0);for(let b=0;b<beads;b++){const q=r*(.4+R()*(len/r-.35)),x=cx+ct*q,y=cy+st*q,sz=1.2+R()*2.6;g.fillStyle=`rgba(${col},${a})`;g.beginPath();g.ellipse(x,y,sz,sz*(R()<.5?1:1.8),t,0,6.3);(R()<.5?g.fill():g.stroke())}
      if(R()<.3){const x=cx+ct*len,y=cy+st*len;pen([[x,y],[x+(R()-.5)*2,y+8+R()*14]],col,a*.8,1.4)}}
    pen(Array.from({length:40},(_,i)=>{const t=a0+span*i/39;return[cx+Math.cos(t)*r*.35,cy+Math.sin(t)*r*.35]}),col,a*1.2,2.2)}
  // mirrored ink blot: thick dashes repeated left-right and top-bottom
  function blot(cx,cy,s,col,a){for(let i=0;i<46;i++){const x=R()*s,y=(R()-.5)*s*1.3,w=2+R()*7*(1-x/s),h=1+R()*3;g.fillStyle=`rgba(${col},${a*(.6+R()*.6)})`;
      for(const sx of[-1,1])for(const sy of[-1,1]){g.beginPath();g.ellipse(cx+sx*x,cy+sy*y,w,h,0,0,6.3);g.fill()}}
    for(let i=-6;i<=6;i++){g.fillStyle=`rgba(${col},${a})`;g.fillRect(cx+i*3,cy-6-R()*8,1.2,12+R()*14)}}
  // contour lines flowing across, bending around a point (like water around a trunk)
  function contours(cx,cy,w,h,col,a){const n=14;for(let k=0;k<n;k++){const y0=cy-h/2+h*k/n,pts=[];
      for(let i=0;i<=60;i++){const x=cx-w/2+w*i/60,dx=x-cx,dy=y0-cy,d2=dx*dx+dy*dy,push=2600/(d2+900);pts.push([x,y0+dy*push*.9+Math.sin(i*.4+k)*1.5])}
      pen(pts,k%4?col:RED,a*(k%4?.8:.6),.8)}
    pen(loop(cx,cy,10,40,0,t=>.05*Math.sin(t*5),30),col,a*1.2,1.6,true)}
  // a column of tiny data marks down the page edge
  function dataColumn(x,H,col,a){g.font=`9px 'Terminal Grotesque',monospace`;const ch='01·:|/+-=<>#';
    for(let y=14;y<H;y+=11){if(R()<.15)continue;let t='';const n=2+(R()*7|0);for(let i=0;i<n;i++)t+=ch[R()*ch.length|0];g.fillStyle=`rgba(${R()<.85?TEAL:RED},${a*(.5+R())})`;g.fillText(t,x,y)}}
  const NOTES=['sphere → ring → chaos','fig. 64 — compression rings','octave formation','nodal lines (sand rests here)','the string remembers','sfera · kaos · sfera','listen → see → write','A = 440 ?','12 notes, 1 circle','where the hand rests'];
  function note(x,y,t,col,a,rot){g.save();g.translate(x,y);g.rotate(rot);g.font=`italic ${13+R()*5|0}px 'Terminal Grotesque',Futura,Georgia,serif`;g.fillStyle=`rgba(${col},${a})`;g.fillText(t,0,0);
    const w=g.measureText(t).width;pen([[0,6],[w*.5,8+R()*2],[w,5]],col,a*.6,.8);g.restore()}
  function draw(){
    const d=Math.min(devicePixelRatio||1,1.5),W=innerWidth,H=innerHeight;cv.width=Math.round(W*d);cv.height=Math.round(H*d);g.setTransform(d,0,0,d,0,0);
    const seed=seedOf(location.pathname+'|'+Math.round(W/200)+'x'+Math.round(H/200));let s=seed;R=()=>{s=(s*16807)%2147483647;return s/2147483647};J=1.6;
    g.clearRect(0,0,W,H);g.lineCap='round';g.lineJoin='round';
    // chalk dust and faint notebook rules
    for(let i=0;i<W*H/900;i++){g.fillStyle=`rgba(${R()<.8?TEAL:RED},${.03+R()*.08})`;g.fillRect(R()*W,R()*H,R()*1.6+.4,R()*1.6+.4)}
    for(let y=40;y<H;y+=34){g.strokeStyle=`rgba(${TEAL},.035)`;g.lineWidth=1;g.beginPath();g.moveTo(0,y+(R()-.5)*2);g.lineTo(W,y+(R()-.5)*2);g.stroke()}
    // studies scattered around the page, kept faint so the tools stay readable
    const A=.22,spots=Math.max(5,Math.round(W*H/140000));
    for(let i=0;i<spots;i++){const x=R()*W,y=R()*H,k=R(),col=R()<.7?TEAL:RED;
      if(k<.2)sequence(x-120,y,16+R()*16,col,A);else if(k<.34)compression(x,y,40+R()*50,col,A);else if(k<.48)plate(x,y,24+R()*30,col,A*1.3);else if(k<.62)inkFan(x,y,50+R()*50,col,A*1.1,R()*6.3,2+R()*1.6);
      else if(k<.74)blot(x,y,30+R()*30,col,A);else if(k<.88)contours(x,y,220+R()*160,120+R()*80,TEAL,A*.9);else hatchedSphere(x,y,20+R()*40,col,A)}
    dataColumn(6,H,TEAL,.16);if(W>900)dataColumn(W-46,H,TEAL,.13);
    for(let i=0;i<Math.max(3,spots*.8);i++)note(R()*W*.85,40+R()*(H-60),NOTES[R()*NOTES.length|0],R()<.6?TEAL:RED,.22,(R()-.5)*.12);
  }
  let t;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(draw,200)});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(draw);draw();
})();
