// Accuracy test for engine.js: synthetic plucked strings (Karplus-Strong) from D2 to E6 with noise and hum.
// Run with: node tests/pitch-bench.js   (compares the old single-detector approach with the current engine)
const E=require('../engine.js');
const sr=48000;let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
// Karplus-Strong pluck with pick position and body, detune in cents
function pluck(midi,dur,det=0,amp=.5){
  // string loop of L samples + the averaging filter's half sample = the true period; the expected note is whatever that really plays
  const f=440*2**((midi-69+det/100)/12),L=Math.max(2,Math.round(sr/f-.5)),buf=new Float32Array(L),out=new Float32Array(Math.floor(dur*sr));
  for(let i=0;i<L;i++)buf[i]=rnd()*2-1;
  const pp=Math.max(1,Math.round(L/5));for(let i=L-1;i>=pp;i--)buf[i]-=buf[i-pp]*.9;
  let prev=0;const fr=sr/(L+.5),loss=Math.pow(.5,1/(fr*1.4));
  for(let i=0;i<out.length;i++){const k=i%L,v=buf[k];const nv=loss*(.5*v+.5*prev);prev=v;buf[k]=nv;out[i]=v*amp}
  out.trueMidi=Math.round(69+12*Math.log2(fr/440));return out;
}
function oldMpm(x,sr){const n=x.length,maxT=Math.min(n>>1,Math.floor(sr/55)),minT=Math.floor(sr/1300),d=new Float32Array(maxT+1);
  for(let t=0;t<=maxT;t++){let ac=0,m=0;for(let i=0;i<n-t;i++){const a=x[i],b=x[i+t];ac+=a*b;m+=a*a+b*b}d[t]=m?2*ac/m:0}
  let t=0;while(t<maxT&&d[t]>0)t++;const pk=[];
  while(t<maxT){while(t<maxT&&d[t]<=0)t++;let mi=t;while(t<maxT&&d[t]>0){if(d[t]>d[mi])mi=t;t++}if(mi<maxT&&mi>=minT&&d[mi]>0)pk.push(mi)}
  if(!pk.length)return[0,0];let g=0;pk.forEach(p=>g=Math.max(g,d[p]));const p=pk.find(p=>d[p]>=.9*g);
  const a=d[p-1],b=d[p],c=d[p+1],den=a-2*b+c,sh=den?.5*(a-c)/den:0;return[sr/(p+sh),b]}
// test song: every note from D2 (38) to E6 (88), plus repeated notes and a fast run
const notes=[];for(let m=38;m<=88;m++)notes.push([m,.55]);
[[52,.25],[52,.25],[52,.25],[55,.2],[57,.2],[59,.2],[62,.2],[64,.2],[40,.5],[40,.5],[45,.4]].forEach(n=>notes.push(n));
const parts=[],truth=[];let T=0;
for(const[m,d]of notes){const det=(rnd()-.5)*24,p=pluck(m,d,det,.25+rnd()*.35);parts.push(p);truth.push({m:p.trueMidi,t0:T,t1:T+d});T+=d}
const total=parts.reduce((s,p)=>s+p.length,0),x=new Float32Array(total+sr);let o=0;for(const p of parts){x.set(p,o);o+=p.length}
for(let i=0;i<x.length;i++)x[i]+=(rnd()-.5)*.004+.004*Math.sin(2*Math.PI*60*i/sr); // noise + mains hum
const hop=800;
function run(kind){
  let ok=0,tot=0,octErr=0;const events=[];const tr=E.Tracker();
  // old state machine
  let cand=-1,stable=0,cur=-1,quiet=0,avg=0,onsetAt=-99,fno=0;
  for(let s=4096;s<x.length;s+=hop){fno++;
    const tNow=s/sr;
    if(kind==='old'){const fr=x.subarray(s-2048,s);let e=0;for(const v of fr)e+=v*v;const rms=Math.sqrt(e/fr.length);
      if(rms>avg*1.9&&rms>.006)onsetAt=fno;avg=avg*.85+rms*.15;
      if(rms<.004){if(++quiet>6){cand=-1;cur=-1}}else{quiet=0;const[f,c]=oldMpm(fr,sr);
        if(c>.8&&f>60&&f<1300){const n=Math.round(69+12*Math.log2(f/440));
          const tn=truth.find(q=>tNow-.043>=q.t0+.05&&tNow-.043<q.t1-.08);if(tn){tot++;if(n===tn.m)ok++;else if(Math.abs(n-tn.m)===12)octErr++}
          if(n===cand)stable++;else{cand=n;stable=1}
          if(stable>=3&&(n!==cur||fno-onsetAt<8)){cur=n;onsetAt=-99;events.push(n)}}
        else{const tn=truth.find(q=>tNow-.043>=q.t0+.05&&tNow-.043<q.t1-.08);if(tn)tot++}}}
    else{const fr=x.subarray(s-4096,s),r=E.detect(fr,sr);const res=tr.step(r,.004);
      const tn=truth.find(q=>tNow-.085>=q.t0+.05&&tNow-.085<q.t1-.08);
      if(tn){tot++;if(res&&res.note===tn.m)ok++;else if(res&&Math.abs(res.note-tn.m)===12)octErr++}
      if(res&&res.event)events.push(res.note)}
  }
  // event accuracy: edit distance between played and detected sequences
  const A=truth.map(q=>q.m),B=events,dp=Array.from({length:A.length+1},(_,i)=>[i]);
  for(let j=1;j<=B.length;j++)dp[0][j]=j;
  for(let i=1;i<=A.length;i++)for(let j=1;j<=B.length;j++)dp[i][j]=Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+(A[i-1]===B[j-1]?0:1));
  const ed=dp[A.length][B.length];
  console.log(kind.padEnd(4),`frames right: ${(100*ok/tot).toFixed(1)}%  octave errors: ${(100*octErr/tot).toFixed(1)}%  notes played: ${A.length}  detected: ${B.length}  note-sequence errors: ${ed} (${(100*(1-ed/A.length)).toFixed(1)}% correct)`);
}
let t=Date.now();run('old');console.log('  time',Date.now()-t,'ms');t=Date.now();run('new');console.log('  time',Date.now()-t,'ms for',Math.round(x.length/hop),'frames');
