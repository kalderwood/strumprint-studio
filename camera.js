/* Strumprint Studio · camera finger tracking (optional, off until you turn it on)
   Watches where your fretting fingers sit on the neck, so the studio can pick the right string and fret,
   settle octave mix-ups and read chord shapes. Everything happens on this computer: the video is never
   recorded, saved or sent anywhere, even when you are signed in.
   Hand tracking: MediaPipe Hand Landmarker by Google (Apache License 2.0), library from jsDelivr and model
   from Google's model storage, both downloaded once and run inside your browser.
   Public domain (Unlicense). */
(()=>{
const $=s=>document.querySelector(s);
const S=window.SPStudio;if(!S)return;
const MP_VER='0.10.14';
const MP_LIB=`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}/vision_bundle.mjs`;
const MP_WASM=`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}/wasm`;
const MP_MODEL='https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const TIPS=[8,12,16,20];                     // index, middle, ring and little fingertips
const KEY=()=>'sp:'+S.profileId()+':camera';
let pref={blur:true,mirror:true,calib:null};try{Object.assign(pref,JSON.parse(localStorage.getItem(KEY())||'{}'))}catch(e){}
const savePref=()=>{try{localStorage.setItem(KEY(),JSON.stringify(pref))}catch(e){}};

/* ---------- geometry: 4 taps on the neck -> a map from the picture to string and fret ---------- */
// unit neck space: u = 0 on the lowest string, 1 on the highest; v = 0 at the nut, 1 at the 12th fret
const CAL=[{u:0,v:0,say:'the nut, on the lowest (thickest) string'},{u:1,v:0,say:'the nut, on the highest (thinnest) string'},
           {u:1,v:1,say:'the 12th fret, on the highest string'},{u:0,v:1,say:'the 12th fret, on the lowest string'}];
function solve(A,b){const n=b.length;A=A.map((r,i)=>[...r,b[i]]);
  for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;[A[c],A[p]]=[A[p],A[c]];
    if(Math.abs(A[c][c])<1e-12)return null;for(let r=0;r<n;r++)if(r!==c){const f=A[r][c]/A[c][c];for(let k=c;k<=n;k++)A[r][k]-=f*A[c][k]}}
  return A.map((r,i)=>r[n]/r[i])}
function homography(src,dst){const A=[],b=[];
  src.forEach((p,i)=>{const q=dst[i];A.push([p.x,p.y,1,0,0,0,-p.x*q.x,-p.y*q.x]);b.push(q.x);A.push([0,0,0,p.x,p.y,1,-p.x*q.y,-p.y*q.y]);b.push(q.y)});
  const h=solve(A,b);return h?[...h,1]:null}
const apply=(H,p)=>{const w=H[6]*p.x+H[7]*p.y+H[8];return{x:(H[0]*p.x+H[1]*p.y+H[2])/w,y:(H[3]*p.x+H[4]*p.y+H[5])/w}};
let toNeck=null,toImg=null;
function setCalib(){toNeck=toImg=null;if(!pref.calib||pref.calib.length!==4)return;
  const img=pref.calib,uv=CAL.map(c=>({x:c.u,y:c.v}));toNeck=homography(img,uv);toImg=homography(uv,img)}
setCalib();
// v along the neck -> fret: the 12th fret sits at half the string length, fret n at 1 - 2^(-n/12)
const fretAt=v=>{const d=v*.5;if(d<=0)return 0;if(d>=.92)return 40;return-12*Math.log2(1-d)};
const nStr=()=>S.tuning().length;
function place(pt){const q=apply(toNeck,pt),n=nStr();
  return{u:q.x,v:q.y,s:Math.round(q.x*(n-1)),fc:fretAt(q.y),onNeck:q.x>-.6/(n-1)&&q.x<1+.6/(n-1)&&q.y>-.06&&q.y<1.45}}

/* ---------- the panel ---------- */
const card=document.createElement('section');card.className='card camcard';card.id='camcard';card.setAttribute('aria-label','Camera finger tracking');
card.innerHTML=`<h2>Camera finger tracking <span class="camtag">optional</span></h2>
<div class="cam-privacy" role="note"><b>Your camera stays on this computer.</b> The video is never recorded, saved, uploaded or shared with anyone, even when you’re signed in. Strumprint only uses where your fingertips are at that moment, and drops each frame straight away.</div>
<p class="cam-why">Turn it on and the studio can see which string and fret your fingers are on, so it picks the right place on the tab, settles octave mix-ups and reads chord shapes. <b>Without the camera everything still works, but it is a lot less accurate</b>: the same note can be played in up to five places, so the studio has to guess the string and fret from sound alone, and chords are much harder to tell apart.</p>
<div class="cam-row"><button class="hot" id="camOn" type="button">Turn on camera</button><button id="camOff" type="button" hidden>Turn off camera</button>
<label class="inl"><input type="checkbox" id="camBlur" ${pref.blur?'checked':''}> Blur everything but the guitar</label>
<label class="inl"><input type="checkbox" id="camMirror" ${pref.mirror?'checked':''}> Mirror view</label>
<button id="camCal" type="button" disabled>Mark the neck</button><span class="st" id="camMsg">Camera off. Playing without the camera, with less accuracy.</span></div>
<div class="cam-stage" hidden><canvas id="camCv" aria-label="Your camera view, with everything but the guitar blurred"></canvas><video id="camVid" playsinline muted hidden></video></div>
<div class="cam-row cam-chord" hidden><span>Fingers: <b id="camShape">–</b></span><span>Chord: <b id="camName">–</b></span><button id="camSave" type="button">Save chord</button><span class="st" id="camSaved"></span></div>
<p class="cam-fine">Hand tracking uses <a href="https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker" target="_blank" rel="noopener">MediaPipe Hand Landmarker</a> by Google (Apache License 2.0). The program (about 10 MB) is downloaded once from jsDelivr and Google’s model storage, then runs inside your browser. Your video is never sent anywhere.</p>`;
const anchor=$('#train');(anchor?anchor:document.querySelector('main')||document.body).insertAdjacentElement(anchor?'afterend':'beforeend',card);
const cv=$('#camCv'),g=cv.getContext('2d'),vid=$('#camVid'),msg=t=>$('#camMsg').textContent=t;

let stream=null,lm=null,raf=0,lastT=0,hand=null,seenAt=0,calibrating=-1,taps=[],loadP=null;
async function loadModel(){if(lm)return lm;if(loadP)return loadP;
  loadP=(async()=>{const V=await import(MP_LIB);const fs=await V.FilesetResolver.forVisionTasks(MP_WASM);
    lm=await V.HandLandmarker.createFromOptions(fs,{baseOptions:{modelAssetPath:MP_MODEL,delegate:'GPU'},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.5,minTrackingConfidence:.5});return lm})();
  try{return await loadP}catch(e){loadP=null;throw e}}
async function on(){
  msg('Asking for the camera…');
  try{stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:960},height:{ideal:540},facingMode:'user'},audio:false})}
  catch(e){msg('No camera: '+(e.name==='NotAllowedError'?'permission was not given.':'none found.')+' Playing without it, with less accuracy.');return}
  vid.srcObject=stream;await vid.play();cv.width=vid.videoWidth||960;cv.height=vid.videoHeight||540;
  $('.cam-stage').hidden=false;$('.cam-chord').hidden=false;$('#camOn').hidden=true;$('#camOff').hidden=false;$('#camCal').disabled=false;
  cv.style.transform=pref.mirror?'scaleX(-1)':'';
  msg('Loading the hand tracker…');
  loadModel().then(()=>msg(toNeck?'Tracking your fingers. Nothing leaves this computer.':'Click “Mark the neck” to show the studio where your guitar is.'))
    .catch(()=>msg('Could not load the hand tracker (no internet?). The camera view works, but finger tracking is off.'));
  loop()}
function off(){cancelAnimationFrame(raf);raf=0;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;vid.srcObject=null;hand=null;
  $('.cam-stage').hidden=true;$('.cam-chord').hidden=true;$('#camOn').hidden=false;$('#camOff').hidden=true;$('#camCal').disabled=true;calibrating=-1;mark([]);
  msg('Camera off. Playing without the camera, with less accuracy.')}
$('#camOn').onclick=on;$('#camOff').onclick=off;
$('#camBlur').onchange=e=>{pref.blur=e.target.checked;savePref()};
$('#camMirror').onchange=e=>{pref.mirror=e.target.checked;cv.style.transform=pref.mirror?'scaleX(-1)':'';savePref()};
$('#camCal').onclick=()=>{calibrating=0;taps=[];msg('Tap '+CAL[0].say+'.')};
cv.addEventListener('click',e=>{if(calibrating<0)return;const r=cv.getBoundingClientRect();let x=(e.clientX-r.left)/r.width;if(pref.mirror)x=1-x;
  taps.push({x,y:(e.clientY-r.top)/r.height});calibrating++;
  if(calibrating<4)msg('Tap '+CAL[calibrating].say+'.');
  else{calibrating=-1;pref.calib=taps;savePref();setCalib();msg(toNeck?'Neck marked. Tracking your fingers; nothing leaves this computer.':'Those taps didn’t make a neck shape. Try “Mark the neck” again.')}});

/* ---------- each frame: draw (blurred outside the guitar), find the fretting hand ---------- */
const NECK=[[-.22,-.1],[1.22,-.1],[1.3,1.4],[-.3,1.4]],HEAD=[[-.05,-.5],[1.05,-.5],[1.22,-.1],[-.22,-.1]];
const BODY=Array.from({length:28},(_,i)=>{const a=i/28*2*Math.PI;return[.5+Math.cos(a)*3.2*(1+.12*Math.sin(a)),1.95+Math.sin(a)*.62]});
function poly(P){g.beginPath();P.forEach(([u,v],i)=>{const p=apply(toImg,{x:u,y:v});i?g.lineTo(p.x*cv.width,p.y*cv.height):g.moveTo(p.x*cv.width,p.y*cv.height)});g.closePath()}
function draw(){
  const W=cv.width,H=cv.height;g.save();
  if(pref.blur){g.filter='blur('+Math.round(W/45)+'px)';g.drawImage(vid,0,0,W,H);g.filter='none';
    if(toImg){g.save();poly(NECK);poly(HEAD);g.clip();g.drawImage(vid,0,0,W,H);g.restore();g.save();poly(BODY);g.clip();g.drawImage(vid,0,0,W,H);g.restore()}}
  else g.drawImage(vid,0,0,W,H);
  g.restore();
  // marks: calibration taps, the neck outline, the fingertips
  g.lineWidth=Math.max(2,W/400);
  if(toImg&&calibrating<0){g.strokeStyle='rgba(220,92,126,.8)';g.setLineDash([8,6]);poly([[0,0],[1,0],[1,1],[0,1]]);g.stroke();g.setLineDash([])}
  taps.slice(0,calibrating<0?0:4).forEach(p=>{g.fillStyle='#DC5C7E';g.beginPath();g.arc(p.x*W,p.y*H,W/90,0,7);g.fill()});
  if(hand)hand.tips.forEach(t=>{g.fillStyle=t.onNeck?'#F1E8EA':'rgba(241,232,234,.35)';g.beginPath();g.arc(t.x*W,t.y*H,W/110,0,7);g.fill()});
}
function loop(){raf=requestAnimationFrame(loop);if(!stream||vid.readyState<2)return;
  const now=performance.now();
  if(lm&&now-lastT>=33){lastT=now;let res=null;try{res=lm.detectForVideo(vid,now)}catch(e){}
    if(res)track(res,now)}
  draw()}
function track(res,now){
  if(!toNeck||!res.landmarks||!res.landmarks.length){hand=null;mark([]);return}
  // the fretting hand is the one with most fingertips over the neck
  let best=null;
  res.landmarks.forEach(L=>{const tips=TIPS.map(i=>({...L[i],...place(L[i])})),score=tips.filter(t=>t.onNeck).length;if(!best||score>best.score)best={tips,score}});
  if(!best||best.score===0){hand=null;mark([]);return}
  hand=best;seenAt=now;
  const pressed=pressing();mark(pressed);shapeReadout(pressed)}
const fresh=()=>hand&&performance.now()-seenAt<300;
// fingertips on the neck that look like they're pressing a string: snapped to a string and the fret space
function pressing(){if(!hand)return[];const n=nStr();
  return hand.tips.filter(t=>t.onNeck&&t.fc>.35&&t.s>=0&&t.s<n).map(t=>({s:t.s,f:Math.max(1,Math.ceil(t.fc-.05)),fc:t.fc,u:t.u}))}

/* ---------- show the fingers on the studio fretboard ---------- */
let marked=[];
function mark(list){marked.forEach(b=>b.classList.remove('cam'));marked=[];
  list.forEach(p=>{const b=document.querySelector(`#fb button[data-s="${p.s}"][data-f="${p.f}"]`);if(b){b.classList.add('cam');marked.push(b)}})}

/* ---------- chord shapes ---------- */
const NAMES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const SHAPES=[['',[0,4,7]],['m',[0,3,7]],['7',[0,4,7,10]],['maj7',[0,4,7,11]],['m7',[0,3,7,10]],['sus2',[0,2,7]],['sus4',[0,5,7]],['dim',[0,3,6]],['aug',[0,4,8]],['5',[0,7]],['6',[0,4,7,9]],['m6',[0,3,7,9]],['add9',[0,2,4,7]]];
let shape=null;
function shapeReadout(pressed){
  const open=S.tuning(),capo=S.capo(),n=open.length,fr=Array(n).fill(0);
  pressed.forEach(p=>{fr[p.s]=Math.max(fr[p.s],p.f)});
  const notes=fr.map((f,s)=>open[s]+capo+f),pcs=[...new Set(notes.map(m=>m%12))],bass=Math.min(...notes)%12;
  let name='–',bestScore=-1;
  for(let r=0;r<12;r++)for(const [q,iv] of SHAPES){const set=iv.map(i=>(r+i)%12);if(!pcs.every(p=>set.includes(p)))continue;
    const sc=iv.filter(i=>pcs.includes((r+i)%12)).length/iv.length+(r===bass?.3:0)-iv.length*.01;
    if(sc>bestScore){bestScore=sc;name=NAMES[r]+q+(r!==bass?'/'+NAMES[bass]:'')}}
  shape={frets:fr,name:pressed.length?name:'–'};
  $('#camShape').textContent=pressed.length?fr.map(f=>f||'o').join(' '):'–';$('#camName').textContent=shape.name}
$('#camSave').onclick=()=>{if(!shape||shape.name==='–'){$('#camSaved').textContent='Hold a chord shape first.';return}
  const k='sp:'+S.profileId()+':chords';let list=[];try{list=JSON.parse(localStorage.getItem(k)||'[]')}catch(e){}
  list.push({name:shape.name,frets:shape.frets,tuning:S.tuning(),capo:S.capo(),instrument:S.profile&&S.profile().instrument,from:'camera',at:new Date().toISOString()});
  try{localStorage.setItem(k,JSON.stringify(list))}catch(e){}
  $('#camSaved').textContent='Saved '+shape.name+' to your chords'+(window.SPAccount&&SPAccount.state().status==='in'?' (and your account)':'')+'.'};

/* ---------- what the studio asks the camera ---------- */
let lastShare=0;
window.SPCam={
  get on(){return!!stream},
  // a small bonus for the string and fret under a fingertip; open strings lose a little when a finger sits on them
  cost(p){if(!fresh())return 0;const P=pressing();if(!P.length)return p.f===0?0:.15;
    let b=0;for(const t of P){if(t.s!==p.s)continue;if(p.f===0)return .35;const d=Math.abs(p.f-t.f);b=Math.min(b,d===0?-.85:d===1?-.25:0)}
    return b},
  // the fret the hand sits at, for the studio's hand-position guess
  handFret(){if(!fresh())return null;const P=pressing();if(!P.length)return null;return Math.max(1,Math.min(...P.map(t=>t.f)))},
  // if the detector heard an octave off and a finger is on the right note, trust the finger
  octave(n){if(!fresh())return n;const open=S.tuning(),capo=S.capo(),P=pressing();
    const notes=P.map(t=>open[t.s]+capo+t.f).concat(open.map(o=>o+capo));
    let out=n;if(!notes.includes(n)){if(notes.includes(n-12))out=n-12;else if(notes.includes(n+12))out=n+12}
    // shared training sample (only for signed-in players who said yes): the note plus where the finger was, never video
    const hit=P.find(t=>open[t.s]+capo+t.f===out);
    if(hit&&window.SPAccount&&performance.now()-lastShare>1500){lastShare=performance.now();SPAccount.share('camera',{midi:out,heard:n,s:hit.s,f:hit.f,tuning:open,capo})}
    return out},
  positions:()=>fresh()?pressing():[]
};
addEventListener('pagehide',off);
})();
