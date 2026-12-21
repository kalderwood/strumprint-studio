// Strumprint pitch engine: two published pitch detectors vote, a harmonic check fixes octave errors,
// and a tracker smooths the result into clean note events.
//  - YIN: de Cheveigné & Kawahara, "YIN, a fundamental frequency estimator for speech and music" (2002)
//  - MPM: McLeod & Wyvill, "A smarter way to find pitch" (2005)
// Both are implemented here from the papers; no outside code.
const PitchEngine=(()=>{
  // downsample by an integer factor with a short low-pass, so low notes get a long window cheaply
  function decimate(x,D){
    if(D===1)return x;
    const n=Math.floor(x.length/D),y=new Float32Array(n);
    for(let i=0;i<n;i++){let s=0;const b=i*D;for(let k=0;k<D;k++)s+=x[b+k];y[i]=s/D}
    return y;
  }
  function yin(x,sr,fmin,fmax,thr){
    const W=x.length>>1,tmax=Math.min(W-2,Math.ceil(sr/fmin)),tmin=Math.max(2,Math.floor(sr/fmax));
    const d=new Float32Array(tmax+2);
    for(let t=1;t<=tmax+1;t++){let s=0;for(let i=0;i<W;i++){const v=x[i]-x[i+t];s+=v*v}d[t]=s}
    const c=new Float32Array(tmax+2);c[0]=1;let run=0;
    for(let t=1;t<=tmax+1;t++){run+=d[t];c[t]=run?d[t]*t/run:1}
    let tau=-1;
    for(let t=tmin;t<=tmax;t++){if(c[t]<thr){while(t+1<=tmax&&c[t+1]<c[t])t++;tau=t;break}}
    if(tau<0){let m=1;for(let t=tmin;t<=tmax;t++)if(c[t]<m){m=c[t];tau=t}if(m>.35)return null}
    const a=c[tau-1],b=c[tau],e=c[tau+1],den=a-2*b+e,sh=den?.5*(a-e)/den:0;
    return{f:sr/(tau+Math.max(-1,Math.min(1,sh))),conf:1-b};
  }
  function mpm(x,sr,fmin,fmax){
    const n=x.length,maxT=Math.min(n>>1,Math.ceil(sr/fmin)),minT=Math.max(2,Math.floor(sr/fmax)),d=new Float32Array(maxT+2);
    for(let t=0;t<=maxT+1;t++){let ac=0,m=0;for(let i=0;i<n-t;i++){const a=x[i],b=x[i+t];ac+=a*b;m+=a*a+b*b}d[t]=m?2*ac/m:0}
    let t=0;while(t<maxT&&d[t]>0)t++;
    const pk=[];
    while(t<maxT){while(t<maxT&&d[t]<=0)t++;let mi=t;while(t<maxT&&d[t]>0){if(d[t]>d[mi])mi=t;t++}if(mi<maxT&&mi>=minT&&d[mi]>0)pk.push(mi)}
    if(!pk.length)return null;
    let g=0;pk.forEach(p=>g=Math.max(g,d[p]));
    const p=pk.find(p=>d[p]>=.9*g),a=d[p-1],b=d[p],c=d[p+1],den=a-2*b+c,sh=den?.5*(a-c)/den:0;
    return{f:sr/(p+sh),conf:b};
  }
  // energy at one frequency (Goertzel), on a Hann-windowed frame
  function mag(x,sr,f){
    const w=2*Math.PI*f/sr,cw=2*Math.cos(w);let s1=0,s2=0;
    for(let i=0;i<x.length;i++){const s=x[i]+cw*s1-s2;s2=s1;s1=s}
    return Math.sqrt(Math.max(0,s1*s1+s2*s2-cw*s1*s2));
  }
  function hann(x){const n=x.length,y=new Float32Array(n);for(let i=0;i<n;i++)y[i]=x[i]*(.5-.5*Math.cos(2*Math.PI*i/(n-1)));return y}
  // Is f really the fundamental, or is it the 2nd harmonic of f/2? A true f/2 note puts energy at f/2 and 3f/2.
  function octaveFix(xw,sr,f,fmin){
    const h=f/2;if(h<fmin)return f;
    const odd=mag(xw,sr,h)+mag(xw,sr,3*h),even=mag(xw,sr,f)+mag(xw,sr,2*f);
    return odd>.3*even?h:f;
  }
  // sharpen the estimate at the full sample rate: NSDF around the period, parabolic peak
  function refine(x,sr,f){
    const P=sr/f,lo=Math.max(2,Math.floor(P*.97)-1),hi=Math.min((x.length>>1)-2,Math.ceil(P*1.03)+1);if(hi<=lo)return f;
    const n=x.length,W=Math.min(n-hi-2,Math.max(1024,Math.ceil(P*6)));let best=lo,bv=-2;const v=[];
    for(let t=lo-1;t<=hi+1;t++){let ac=0,m=0;for(let i=n-W-t;i<n-t;i++){const a=x[i],b=x[i+t];ac+=a*b;m+=a*a+b*b}v[t]=m?2*ac/m:0}
    for(let t=lo;t<=hi;t++)if(v[t]>bv){bv=v[t];best=t}
    const a=v[best-1],b=v[best],c=v[best+1],den=a-2*b+c,sh=den?.5*(a-c)/den:0;
    return sr/(best+Math.max(-1,Math.min(1,sh)));
  }
  // energy of the pick's click: high frequencies in the newest part of the frame
  function clickEnergy(x){const n=x.length,k=Math.min(1024,n-1);let s=0;for(let i=n-k;i<n;i++){const d=x[i]-x[i-1];s+=d*d}return s/k}
  function detect(frame,sr,opt={}){
    const fmin=opt.fmin||65,fmax=opt.fmax||1400;
    let D=Math.max(1,Math.floor(sr/22050));                 // ~22-24 kHz analysis rate
    const x0=decimate(frame,D),r=sr/D;
    let mean=0;for(let i=0;i<x0.length;i++)mean+=x0[i];mean/=x0.length;
    const x=new Float32Array(x0.length);let e=0;for(let i=0;i<x.length;i++){x[i]=x0[i]-mean;e+=x[i]*x[i]}
    const rms=Math.sqrt(e/x.length),hf=clickEnergy(frame);if(rms<1e-5)return{f:0,conf:0,rms,hf};
    const Y=yin(x,r,fmin,fmax,.12),M=mpm(x,r,fmin,fmax);
    if(!Y&&!M)return{f:0,conf:0,rms,hf};
    const cents=(a,b)=>1200*Math.log2(a/b);
    let f,conf,agree=false;
    if(Y&&M){
      const c=cents(Y.f,M.f);
      if(Math.abs(c)<45){f=Math.pow(Y.f,Y.conf/(Y.conf+M.conf))*Math.pow(M.f,M.conf/(Y.conf+M.conf));conf=Math.min(1,(Y.conf+M.conf)/2+.1);agree=true}
      else if(Math.abs(Math.abs(c)-1200)<60){f=Math.min(Y.f,M.f)*2;conf=Math.max(Y.conf,M.conf)-.1}   // an octave apart: test the lower one below
      else{const best=Y.conf>=M.conf?Y:M;f=best.f;conf=best.conf-.25}
    }else{const one=Y||M;f=one.f;conf=one.conf-.2}
    const xw=hann(x);f=octaveFix(xw,r,f,fmin);
    // the octave above: if the true note is 2f, energy sits at 2f, 4f, 6f and almost none at f and 3f
    if(2*f<=fmax){const base=mag(xw,r,f)+mag(xw,r,3*f),up=mag(xw,r,2*f)+mag(xw,r,4*f);if(base<.03*up)f*=2}
    f=refine(frame,sr,f);
    return{f,conf,rms,agree,hf};
  }
  // turns frame-by-frame pitches into note events: median smoothing, hysteresis, and attack detection
  function Tracker(o={}){
    const st={hist:[],cand:-1,stable:0,cur:-1,quiet:0,lastDb:[-120,-120,-120,-120],lastHf:[1,1,1,1],onset:0,since:99,evAgo:99,peakDb:-120};
    return{
      reset(){st.hist=[];st.cand=-1;st.stable=0;st.cur=-1;st.quiet=0},
      // returns {note, midi (float), event:true when a new note starts}
      step(r,gate,a4=440){
        const db=20*Math.log10(r.rms+1e-9),floor=Math.min(...st.lastDb),hf=r.hf||0,hfFloor=Math.min(...st.lastHf);
        st.lastDb.push(db);st.lastDb.shift();st.lastHf.push(hf);st.lastHf.shift();
        const click=hf>(o.clickRatio||3)*hfFloor&&hf>1e-14;
        st.since++;st.evAgo++;
        if((db-floor>(o.attackDb||3.5)||click)&&r.rms>gate&&st.since>8){st.dup=st.evAgo<=7;st.other=false;st.onset=6;st.since=0;st.hist=[];st.cand=-1;st.stable=0;st.skip=o.skip||3;st.peakDb=db} // a sudden jump in loudness = a new pluck (once per pluck)
        if(r.rms<gate||!r.f||r.conf<(o.minConf||.62)){if(st.onset&&st.cur>=0&&st.skip<=0&&r.rms>gate)st.other=true;if(r.rms<gate?++st.quiet>5:++st.quiet>30){st.cur=-1;st.cand=-1;st.hist=[]}if(st.onset)st.onset--;return null}
        st.quiet=0;
        if(st.skip>0){st.skip--;if(st.onset)st.onset--;return st.cur>=0?{note:st.cur,midi:st.cur,event:false,held:true}:null} // the window still holds the old note
        const m=69+12*Math.log2(r.f/a4);
        st.hist.push(m);if(st.hist.length>5)st.hist.shift();
        const med=[...st.hist].sort((a,b)=>a-b)[st.hist.length>>1],n=Math.round(med);
        // stay on the current note unless the pitch clearly leaves it (hysteresis)
        if(st.cur>=0&&Math.abs(med-st.cur)<.62&&!st.onset){if(st.onset)st.onset--;return{note:st.cur,midi:med,event:false}}
        if(st.onset&&st.cur>=0&&n!==st.cur&&st.skip<=0)st.other=true;   // after an attack, a different note showed up first: not a re-pick of the same note
        if(n===st.cand)st.stable++;else{st.cand=n;st.stable=1}
        let ev=false;
        st.peakDb=Math.max(st.peakDb,db);
        // a plucked note (attack just heard) is confirmed fast; a note change with no attack (lifting a finger,
        // string noise) must ring clearly for ~100 ms and stay near the level of the last real pluck
        const legato=!st.onset&&st.cur>=0;
        const need=legato?(o.legatoFrames||6):(r.agree?(o.needAgree||2):(o.need||3));
        if(legato&&(db<st.peakDb-(o.legatoDb||14)||r.conf<.8)){st.stable=0;return{note:st.cur,midi:med,event:false}}
        // an attack right after a note fired is the same pluck: it may change the note, but never repeat it
        if(st.stable>=need&&(n!==st.cur||(st.onset&&!st.dup&&!st.other))){st.cur=n;st.onset=0;ev=true;st.evAgo=0}
        if(st.onset)st.onset--;
        return{note:n,midi:med,event:ev};
      }
    };
  }
  return{detect,Tracker,yin,mpm};
})();
if(typeof module!=='undefined')module.exports=PitchEngine;
