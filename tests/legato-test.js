// Finger-lift blips must be ignored, real hammer-ons and repeated picks must count. Run: node tests/legato-test.js
// finger-lift blips must be ignored, real hammer-ons must count
const E=require('../engine.js');const sr=48000;let seed=3;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
function tone(m,dur,amp,attack){const f=440*2**((m-69)/12),n=Math.floor(dur*sr),o=new Float32Array(n);
  for(let i=0;i<n;i++){const t=i/sr,env=Math.min(1,t/attack)*Math.exp(-t*2.5);let v=0;for(let h=1;h<7;h++)v+=Math.sin(2*Math.PI*f*h*t)*.6**h;o[i]=v*amp*env}return o}
function pluckish(m,dur,amp){const o=tone(m,dur,amp,.002);for(let i=0;i<200;i++)o[i]+=(rnd()-.5)*amp*1.5*(1-i/200);return o}
const seq=[],truth=[];
// 1) pluck E3, a 45 ms quiet blip of F3 while lifting a finger, then pluck G3 -> expect E3 G3
seq.push(pluckish(52,.5,.4),tone(53,.09,.12,.006),pluckish(55,.5,.4));truth.push(52,55);
// 2) pluck A3 then a real hammer-on to B3 (no pick attack, rings 400 ms) -> expect A3 B3
seq.push(pluckish(57,.4,.4),tone(59,.4,.3,.008));truth.push(57,59);
// 3) pluck D3, finger-noise blip at C#3 for 60 ms, keep D3 ringing -> expect D3 only
const d=pluckish(50,.7,.4);const b=tone(45,.1,.15,.006);for(let i=0;i<b.length;i++)d[Math.floor(.3*sr)+i]+=b[i];seq.push(d);truth.push(50);
// 4) repeated picks C4 C4 C4 -> expect three
for(let k=0;k<3;k++){seq.push(pluckish(60,.25,.4))}truth.push(60,60,60);
const N=seq.reduce((a,x)=>a+x.length,0)+sr,x=new Float32Array(N);let off=0;for(const q of seq){x.set(q,off);off+=q.length}
for(let i=0;i<N;i++)x[i]+=(rnd()-.5)*.002;
for(const ver of ['engine.js']){const P=require('../'+ver),tr=P.Tracker(),ev=[];
  for(let s=4096;s<N;s+=800){const r=P.detect(x.subarray(s-4096,s),sr),res=tr.step(r,.003);if(res&&res.event)ev.push(res.note)}
  console.log(ver.padEnd(16),'expected',truth.join(' '),'| got',ev.join(' '),ev.join()===truth.join()?'✓':'✗')}
