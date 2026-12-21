/* Strumprint Studio · pedal library
   Every pedal here is a clean-room implementation written for this project from openly published
   designs, papers and circuit analyses. No outside code is copied in; each pedal lists the sources
   it learned from (see SOURCES below, the Pedalboard page and CREDITS.md).
   This file is released under the Apache License 2.0. */
(function(root){
'use strict';

/* ---------------------------------------------------------------- sources & credits */
const SOURCES={
 electrosmash:{name:'ElectroSmash circuit analyses',who:'ElectroSmash',url:'https://electrosmash.com',license:'Published analyses (site marked open source / open hardware)',used:'Circuit values, filter corner frequencies, gain ranges and clipping behaviour of the TS808, Klon Centaur, Boss DS-1, ProCo RAT, Fuzz Face, Big Muff Pi, Dallas Rangemaster, CryBaby GCB-95 and Boss CE-2. Only facts and numbers; no text or code copied.'},
 keen:{name:'The Technology of the Tube Screamer',who:'R.G. Keen (GEOFEX)',url:'http://www.geofex.com/Article_Folders/TStech/tsxtech.htm',license:'Published article',used:'How the Tube Screamer\u2019s clean-plus-clipped mix and 720 Hz bass cut shape its mid hump.'},
 freeverb:{name:'Freeverb',who:'Jezar at Dreampoint',url:'https://ccrma.stanford.edu/~jos/pasp/Freeverb.html',license:'Public domain',used:'The reverb algorithm (8 parallel lowpass-feedback combs into 4 series allpasses) and its tuning constants.'},
 jos:{name:'Physical Audio Signal Processing',who:'Julius O. Smith III (CCRMA, Stanford)',url:'https://ccrma.stanford.edu/~jos/pasp/',license:'Freely readable online book',used:'Theory for the reverb, phaser (allpass chain), flanger and chorus (modulated delay lines).'},
 yeh:{name:'Discretization of the \u201959 Fender Bassman Tone Stack (DAFx-06)',who:'David T. Yeh & Julius O. Smith III',url:'https://dafx.de/paper-archive/details/bbvGpyU59H2nHvV3Iamezg',license:'Published paper',used:'Closed-form tone-stack equations for the Amp pedal (we checked them against our own circuit simulation). Component values for the other amp voicings are published circuit values.'},
 faust:{name:'Faust libraries: misceffects.lib gate_mono',who:'Julius O. Smith III / GRAME',url:'https://faustlibraries.grame.fr/libs/misceffects/',license:'STK-4.3 (MIT-style)',used:'The noise gate design: level follower, threshold, hold and release.'},
 airwindows:{name:'Airwindows DeRez',who:'Chris Johnson (Airwindows)',url:'https://www.airwindows.com',license:'MIT',used:'The idea of a bit-depth plus sample-rate crusher; our version is rewritten from scratch.'},
 daisysp:{name:'DaisySP',who:'Electrosmith',url:'https://github.com/electro-smith/DaisySP',license:'MIT (we did not use the separate LGPL modules)',used:'Reference for parameter ranges of the autowah, chorus, phaser, overdrive and pitch shifter.'},
 tonejs:{name:'Tone.js',who:'Yotam Mann and contributors',url:'https://github.com/Tonejs/Tone.js',license:'MIT',used:'Reference for the stereo chorus and the delay-line pitch shifter approach.'},
 puckette:{name:'The Theory and Technique of Electronic Music',who:'Miller Puckette',url:'https://msp.ucsd.edu/techniques.htm',license:'Freely readable online book',used:'Delay-line pitch shifting with two crossfaded read heads; ring modulation.'},
 zolzer:{name:'DAFX: Digital Audio Effects',who:'Udo Z\u00f6lzer (ed.)',url:'https://www.dafx.de',license:'Textbook (reference only)',used:'Wah, tremolo, ring modulator and envelope follower formulas.'},
 pizzicato:{name:'Pizzicato.js',who:'Alejandro Mantec\u00f3n Guill\u00e9n',url:'https://github.com/alemangui/pizzicato',license:'MIT',used:'Reference for the tremolo and ping-pong delay structure in Web Audio.'},
 pedalboardjs:{name:'pedalboard.js',who:'Sam Bellen',url:'https://www.npmjs.com/package/pedalboard',license:'MIT',used:'The idea of chaining Web Audio effects like a guitar pedalboard.'},
 tuna:{name:'Tuna.js',who:'Oskar Eriksson / DinahMoe',url:'https://github.com/Theodeus/tuna',license:'Listed as MIT on cdnjs; no license file in the repository, so we used no code, only the idea of its effect list',used:'Inspiration for which effects a web pedalboard needs.'},
};
// related open resources that are not built in (shown on the page so players can find them)
const RESOURCES=[
 {name:'Soundwoofer',url:'https://soundwoofer.com',note:'Guitar and bass cabinet impulse responses, offered free to the public domain. Load one into the Cab pedal.'},
 {name:'OpenAIR',url:'https://www.openair.hosted.york.ac.uk',note:'Room and hall impulse responses under Creative Commons licenses (check each one). Load into the Cab pedal for a room sound.'},
 {name:'Neural Amp Modeler',url:'https://github.com/sdatkinson/neural-amp-modeler',note:'MIT-licensed neural amp capture format. A possible future pedal.'},
 {name:'TONE3000',url:'https://www.tone3000.com',note:'Community amp and pedal captures for Neural Amp Modeler; each capture has its own terms.'},
 {name:'Guitarix',url:'https://guitarix.org',note:'A great open amp and effects rack, but GPL licensed, so none of its code or presets are used here (they would change this project\u2019s license).'},
];

/* ---------------------------------------------------------------- audio-thread processors */
const WORKLET=`
const TAU=Math.PI*2;
class FV extends AudioWorkletProcessor{
  static get parameterDescriptors(){return[{name:'room',defaultValue:.5},{name:'damp',defaultValue:.5},{name:'width',defaultValue:1}]}
  constructor(){super();const k=sampleRate/44100,C=[1116,1188,1277,1356,1422,1491,1557,1617],A=[556,441,341,225];
    this.cb=[];this.ci=[];this.cf=[];this.ab=[];this.ai=[];
    for(let ch=0;ch<2;ch++){this.cb.push(C.map(n=>new Float32Array(Math.max(8,Math.round((n+ch*23)*k)))));this.ci.push(new Int32Array(8));this.cf.push(new Float32Array(8));
      this.ab.push(A.map(n=>new Float32Array(Math.max(8,Math.round((n+ch*23)*k)))));this.ai.push(new Int32Array(4))}}
  process(I,O,P){const o=O[0];if(!o||!o.length)return true;const n=o[0].length,inp=I[0]||[],L=inp[0],R=inp[1]||inp[0];
    const room=P.room[0]*.28+.7,damp=P.damp[0]*.4,w=P.width[0],w1=w/2+.5,w2=(1-w)/2;
    for(let j=0;j<n;j++){const x=((L?L[j]:0)+(R?R[j]:0))*.015;let y0=0,y1=0;
      for(let ch=0;ch<2;ch++){let s=0;const cb=this.cb[ch],ci=this.ci[ch],cf=this.cf[ch];
        for(let c=0;c<8;c++){const b=cb[c],i=ci[c],v=b[i];cf[c]=v*(1-damp)+cf[c]*damp;b[i]=x+cf[c]*room;ci[c]=i+1>=b.length?0:i+1;s+=v}
        const ab=this.ab[ch],ai=this.ai[ch];
        for(let a=0;a<4;a++){const b=ab[a],i=ai[a],bo=b[i];b[i]=s+bo*.5;ai[a]=i+1>=b.length?0:i+1;s=bo-s}
        if(ch)y1=s;else y0=s}
      o[0][j]=y0*w1+y1*w2;if(o[1])o[1][j]=y1*w1+y0*w2}
    return true}}
registerProcessor('sp-freeverb',FV);

class Gate extends AudioWorkletProcessor{
  static get parameterDescriptors(){return[{name:'thresh',defaultValue:-50},{name:'release',defaultValue:.12}]}
  constructor(){super();this.env=0;this.g=0;this.hold=0}
  process(I,O,P){const o=O[0],inp=I[0];if(!o||!o.length)return true;const n=o[0].length,th=Math.pow(10,P.thresh[0]/20),
    rel=Math.exp(-1/(Math.max(.01,P.release[0])*sampleRate)),att=Math.exp(-1/(.001*sampleRate)),fall=Math.exp(-1/(.03*sampleRate)),H=.05*sampleRate;
    for(let j=0;j<n;j++){let a=0;for(const c of inp)a=Math.max(a,Math.abs(c[j]));this.env=a>this.env?a:this.env*fall+a*(1-fall);
      if(this.env>th)this.hold=H;else if(this.hold>0)this.hold--;
      const t=this.hold>0?1:0;this.g=t>this.g?t+(this.g-t)*att:t+(this.g-t)*rel;
      for(let c=0;c<o.length;c++)o[c][j]=(inp[c]||inp[0]||[])[j]*this.g||0}
    return true}}
registerProcessor('sp-gate',Gate);
// compressor with no look-ahead (the browser's built-in one always delays the sound by about 6 ms):
// feed-forward, peak detector with attack/release, soft knee, make-up gain applied after
class Comp extends AudioWorkletProcessor{
  static get parameterDescriptors(){return[{name:'thresh',defaultValue:-24},{name:'ratio',defaultValue:4},{name:'attack',defaultValue:.01},{name:'release',defaultValue:.25}]}
  constructor(){super();this.env=0}
  process(I,O,P){const o=O[0],inp=I[0];if(!o||!o.length)return true;const n=o[0].length,th=P.thresh[0],R=Math.max(1,P.ratio[0]),
    at=Math.exp(-1/(Math.max(.0005,P.attack[0])*sampleRate)),rl=Math.exp(-1/(Math.max(.01,P.release[0])*sampleRate)),K=6;
    for(let j=0;j<n;j++){let a=0;for(const c of inp)a=Math.max(a,Math.abs(c[j]));
      this.env=a>this.env?a+(this.env-a)*at:a+(this.env-a)*rl;
      const x=20*Math.log10(this.env+1e-9),over=x-th;let red=0;
      if(over>K/2)red=over*(1-1/R);else if(over>-K/2)red=(1-1/R)*(over+K/2)*(over+K/2)/(2*K);
      const g=Math.pow(10,-red/20);for(let c=0;c<o.length;c++)o[c][j]=((inp[c]||inp[0]||[])[j]||0)*g}
    return true}}
registerProcessor('sp-comp',Comp);

class Crush extends AudioWorkletProcessor{
  static get parameterDescriptors(){return[{name:'bits',defaultValue:8},{name:'rate',defaultValue:4}]}
  constructor(){super();this.h=[0,0];this.c=0}
  process(I,O,P){const o=O[0],inp=I[0];if(!o||!o.length)return true;const n=o[0].length,q=Math.pow(2,Math.max(1,P.bits[0])-1),r=Math.max(1,P.rate[0]);
    for(let j=0;j<n;j++){this.c+=1;const take=this.c>=r;if(take)this.c-=r;
      for(let c=0;c<o.length;c++){const x=(inp[c]||inp[0]||[])[j]||0;if(take)this.h[c&1]=Math.round(x*q)/q;o[c][j]=this.h[c&1]}}
    return true}}
registerProcessor('sp-crush',Crush);

// two read heads sweep through a delay line and crossfade, so the pitch moves without changing speed
class Pitch extends AudioWorkletProcessor{
  static get parameterDescriptors(){return[{name:'semis',defaultValue:12},{name:'window',defaultValue:.05}]}
  constructor(){super();this.N=1<<15;this.b=new Float32Array(this.N);this.w=0;this.ph=0}
  rd(d){let p=this.w-d;while(p<0)p+=this.N;const i=p|0,f=p-i,a=this.b[i],b=this.b[(i+1)&(this.N-1)];return a+(b-a)*f}
  process(I,O,P){const o=O[0],inp=I[0];if(!o||!o.length)return true;const n=o[0].length,ratio=Math.pow(2,P.semis[0]/12),W=Math.max(256,P.window[0]*sampleRate),step=(1-ratio)/W;
    for(let j=0;j<n;j++){let x=0;for(const c of inp)x+=c[j];if(inp.length)x/=inp.length;this.b[this.w]=x;
      this.ph+=step;this.ph-=Math.floor(this.ph);const p2=(this.ph+.5)%1;
      const y=this.rd(this.ph*W+2)*Math.sin(Math.PI*this.ph)+this.rd(p2*W+2)*Math.sin(Math.PI*p2);
      this.w=(this.w+1)&(this.N-1);for(let c=0;c<o.length;c++)o[c][j]=y}
    return true}}
registerProcessor('sp-pitch',Pitch);

class Flanger extends AudioWorkletProcessor{
  static get parameterDescriptors(){return[{name:'rate',defaultValue:.25},{name:'depth',defaultValue:.7},{name:'delay',defaultValue:.0025},{name:'feedback',defaultValue:.5}]}
  constructor(){super();this.N=8192;this.b=[new Float32Array(this.N),new Float32Array(this.N)];this.w=0;this.ph=0}
  process(I,O,P){const o=O[0],inp=I[0];if(!o||!o.length)return true;const n=o[0].length,fb=Math.max(-.95,Math.min(.95,P.feedback[0])),d0=P.delay[0]*sampleRate,dep=P.depth[0],inc=P.rate[0]/sampleRate;
    for(let j=0;j<n;j++){this.ph+=inc;if(this.ph>1)this.ph-=1;
      for(let c=0;c<o.length;c++){const b=this.b[c&1],ph=this.ph+(c?.25:0),d=1+d0*(1+dep*Math.sin(TAU*ph))/1;
        let p=this.w-d;while(p<0)p+=this.N;const i=p|0,f=p-i,v=b[i]+(b[(i+1)%this.N]-b[i])*f;
        const x=(inp[c]||inp[0]||[])[j]||0;b[this.w]=x+v*fb;o[c][j]=v}
      this.w=(this.w+1)%this.N}
    return true}}
registerProcessor('sp-flanger',Flanger);

class Phaser extends AudioWorkletProcessor{
  static get parameterDescriptors(){return[{name:'rate',defaultValue:.4},{name:'depth',defaultValue:.8},{name:'stages',defaultValue:4},{name:'feedback',defaultValue:.4}]}
  constructor(){super();this.x=[new Float32Array(12),new Float32Array(12)];this.y=[new Float32Array(12),new Float32Array(12)];this.fb=[0,0];this.ph=0}
  process(I,O,P){const o=O[0],inp=I[0];if(!o||!o.length)return true;const n=o[0].length,S=Math.max(2,Math.min(12,Math.round(P.stages[0]))),fbk=Math.max(-.9,Math.min(.9,P.feedback[0])),dep=P.depth[0],inc=P.rate[0]/sampleRate;
    for(let j=0;j<n;j++){this.ph+=inc;if(this.ph>1)this.ph-=1;
      for(let c=0;c<o.length;c++){const lfo=.5+.5*Math.sin(TAU*(this.ph+(c?.18:0))),f=180*Math.pow(2,lfo*dep*4.5),t=Math.tan(Math.PI*Math.min(f,sampleRate*.45)/sampleRate),a=(t-1)/(t+1);
        let s=((inp[c]||inp[0]||[])[j]||0)+this.fb[c&1]*fbk;const X=this.x[c&1],Y=this.y[c&1];
        for(let k=0;k<S;k++){const yk=a*s+X[k]-a*Y[k];X[k]=s;Y[k]=yk;s=yk}
        this.fb[c&1]=s;o[c][j]=s}}
    return true}}
registerProcessor('sp-phaser',Phaser);

// envelope follower: outputs a 0..1 control signal that opens the wah or triggers a swell
class Env extends AudioWorkletProcessor{
  static get parameterDescriptors(){return[{name:'sens',defaultValue:.5},{name:'attack',defaultValue:.004},{name:'release',defaultValue:.12}]}
  constructor(){super();this.e=0}
  process(I,O,P){const o=O[0],inp=I[0];if(!o||!o.length)return true;const n=o[0].length,at=Math.exp(-1/(P.attack[0]*sampleRate)),rl=Math.exp(-1/(P.release[0]*sampleRate)),g=Math.pow(10,P.sens[0]*3)*2;
    for(let j=0;j<n;j++){let a=0;for(const c of inp)a=Math.max(a,Math.abs(c[j]));const k=a>this.e?at:rl;this.e=a+(this.e-a)*k;const v=Math.min(1,this.e*g);for(let c=0;c<o.length;c++)o[c][j]=v}
    return true}}
registerProcessor('sp-env',Env);

// slow attack: each new note fades in, like turning up the guitar's volume knob after picking
class Swell extends AudioWorkletProcessor{
  static get parameterDescriptors(){return[{name:'attack',defaultValue:.6},{name:'thresh',defaultValue:-38}]}
  constructor(){super();this.e=0;this.g=1;this.armed=true}
  process(I,O,P){const o=O[0],inp=I[0];if(!o||!o.length)return true;const n=o[0].length,th=Math.pow(10,P.thresh[0]/20),up=1/(Math.max(.02,P.attack[0])*sampleRate),fall=Math.exp(-1/(.02*sampleRate));
    for(let j=0;j<n;j++){let a=0;for(const c of inp)a=Math.max(a,Math.abs(c[j]));const prev=this.e;this.e=a>this.e?a:this.e*fall;
      if(this.armed&&this.e>th&&this.e>prev*1.8+th*.5){this.g=0;this.armed=false}
      if(this.e<th*.5)this.armed=true;
      this.g=Math.min(1,this.g+up);const gg=this.g*this.g;
      for(let c=0;c<o.length;c++)o[c][j]=((inp[c]||inp[0]||[])[j]||0)*gg}
    return true}}
registerProcessor('sp-swell',Swell);
`;
const WORKLET_URL='data:application/javascript;charset=utf-8,'+encodeURIComponent(WORKLET);
const ready=new WeakMap();
function load(ctx){if(!ready.has(ctx))ready.set(ctx,ctx.audioWorklet.addModule(WORKLET_URL));return ready.get(ctx)}

/* ---------------------------------------------------------------- helpers */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lin=(v,a,b)=>a+(b-a)*v, expo=(v,a,b)=>a*Math.pow(b/a,v), db=d=>Math.pow(10,d/20);
function ramp(p,v,ctx,t=.03){const now=ctx.currentTime;try{p.cancelScheduledValues(now);p.setTargetAtTime(v,now,t/3)}catch(e){p.value=v}}
function curve(fn,n=4096){const c=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=fn(x)}return c}
function shaper(ctx,fn){const w=ctx.createWaveShaper();w.curve=curve(fn);w.oversample='4x';return w}
function bq(ctx,type,f,Q=.707,g=0){const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=Q;b.gain.value=g;return b}
function gain(ctx,v=1){const g=ctx.createGain();g.gain.value=v;return g}
function chain(...n){for(let i=0;i<n.length-1;i++)n[i].connect(n[i+1]);return n}
function lfo(ctx,f,type='sine'){const o=ctx.createOscillator();o.type=type;o.frequency.value=f;o.start();return o}
function wk(ctx,name,opts={}){return new AudioWorkletNode(ctx,name,{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[opts.ch||2],channelCountMode:'explicit',channelCount:2,...opts.o})}
const P=(node,name)=>node.parameters.get(name);
// a wet/dry body: input -> fx -> wet, input -> dry, both -> out
function mixer(ctx){const inp=gain(ctx),out=gain(ctx),wet=gain(ctx,1),dry=gain(ctx,0);inp.connect(dry);dry.connect(out);wet.connect(out);return{inp,out,wet,dry}}

/* tone stack: Yeh & Smith closed form, then bilinear transform */
const STACKS={tweed:[250e3,1e6,25e3,56e3,250e-12,20e-9,20e-9],british:[220e3,1e6,22e3,33e3,470e-12,22e-9,22e-9],blackface:[250e3,250e3,10e3,100e3,120e-12,100e-9,47e-9]};
function stackCoefs(model,t,m,l,sr){
  const[R1,R2,R3,R4,C1,C2,C3]=STACKS[model]||STACKS.tweed;l=Math.exp((l-1)*3.4);
  const b1=t*C1*R1+m*C3*R3+l*(C1*R2+C2*R2)+(C1*R3+C2*R3);
  const b2=t*(C1*C2*R1*R4+C1*C3*R1*R4)-m*m*(C1*C3*R3*R3+C2*C3*R3*R3)+m*(C1*C3*R1*R3+C1*C3*R3*R3+C2*C3*R3*R3)+l*(C1*C2*R1*R2+C1*C2*R2*R4+C1*C3*R2*R4)+l*m*(C1*C3*R2*R3+C2*C3*R2*R3)+(C1*C2*R1*R3+C1*C2*R3*R4+C1*C3*R3*R4);
  const b3=l*m*(C1*C2*C3*R1*R2*R3+C1*C2*C3*R2*R3*R4)-m*m*(C1*C2*C3*R1*R3*R3+C1*C2*C3*R3*R3*R4)+m*(C1*C2*C3*R1*R3*R3+C1*C2*C3*R3*R3*R4)+t*C1*C2*C3*R1*R3*R4-t*m*C1*C2*C3*R1*R3*R4+t*l*C1*C2*C3*R1*R2*R4;
  const a1=(C1*R1+C1*R3+C2*R3+C2*R4+C3*R4)+m*C3*R3+l*(C1*R2+C2*R2);
  const a2=m*(C1*C3*R1*R3-C2*C3*R3*R4+C1*C3*R3*R3+C2*C3*R3*R3)+l*m*(C1*C3*R2*R3+C2*C3*R2*R3)-m*m*(C1*C3*R3*R3+C2*C3*R3*R3)+l*(C1*C2*R2*R4+C1*C2*R1*R2+C1*C3*R2*R4+C2*C3*R2*R4)+(C1*C2*R1*R4+C1*C3*R1*R4+C1*C2*R3*R4+C1*C2*R1*R3+C1*C3*R3*R4+C2*C3*R3*R4);
  const a3=l*m*(C1*C2*C3*R1*R2*R3+C1*C2*C3*R2*R3*R4)-m*m*(C1*C2*C3*R1*R3*R3+C1*C2*C3*R3*R3*R4)+m*(C1*C2*C3*R3*R3*R4+C1*C2*C3*R1*R3*R3-C1*C2*C3*R1*R3*R4)+l*C1*C2*C3*R1*R2*R4+C1*C2*C3*R1*R3*R4;
  const c=2*sr,c2=c*c,c3=c2*c;
  const B=[-b1*c-b2*c2-b3*c3,-b1*c+b2*c2+3*b3*c3,b1*c+b2*c2-3*b3*c3,b1*c-b2*c2+b3*c3];
  const A=[-1-a1*c-a2*c2-a3*c3,-3-a1*c+a2*c2+3*a3*c3,-3+a1*c+a2*c2-3*a3*c3,-1+a1*c-a2*c2+a3*c3];
  return{ff:B.map(x=>x/A[0]),fb:A.map(x=>x/A[0])};
}

/* ---------------------------------------------------------------- the pedals
   knobs: {k,label,def} are 0..1; {k,label,choices:[...],def:index} are switches. build(ctx) returns {inp,out,set(k,v),dispose?} */
const DEFS=[
/* dynamics */
{id:'gate',name:'Hush',kind:'Noise gate',cat:'Dynamics',col:'#9A7F88',src:['faust','zolzer'],blurb:'Silences hum and hiss between notes.',
 knobs:[{k:'thresh',label:'Threshold',def:.35},{k:'release',label:'Release',def:.3}],
 build(ctx){const g=wk(ctx,'sp-gate');return{inp:g,out:g,set(k,v){if(k==='thresh')ramp(P(g,'thresh'),lin(v,-80,-20),ctx);if(k==='release')ramp(P(g,'release'),expo(v,.02,1),ctx)}}}},
{id:'comp',name:'Squeeze',kind:'Compressor',cat:'Dynamics',col:'#E8789A',src:['zolzer','daisysp'],blurb:'Evens out your picking and adds sustain.',
 knobs:[{k:'sustain',label:'Sustain',def:.5},{k:'attack',label:'Attack',def:.4},{k:'level',label:'Level',def:.5}],
 build(ctx){const c=wk(ctx,'sp-comp'),mk=gain(ctx),o=gain(ctx);c.connect(mk);mk.connect(o);
  return{inp:c,out:o,set(k,v){if(k==='sustain'){const th=lin(v,-12,-48),R=lin(v,2,12);ramp(P(c,'thresh'),th,ctx);ramp(P(c,'ratio'),R,ctx);ramp(mk.gain,db(-th*(1-1/R)*.55),ctx)}if(k==='attack')ramp(P(c,'attack'),expo(v,.001,.06),ctx);if(k==='level')ramp(o.gain,db(lin(v,-18,6)),ctx)}}}},
{id:'swell',name:'Tide',kind:'Slow attack (volume swell)',cat:'Dynamics',col:'#EFA3BB',src:['zolzer'],blurb:'Every note fades in like a bowed violin.',
 knobs:[{k:'attack',label:'Swell time',def:.45},{k:'thresh',label:'Sensitivity',def:.5}],
 build(ctx){const s=wk(ctx,'sp-swell');return{inp:s,out:s,set(k,v){if(k==='attack')ramp(P(s,'attack'),expo(v,.05,2.5),ctx);if(k==='thresh')ramp(P(s,'thresh'),lin(v,-20,-60),ctx)}}}},
/* drive */
{id:'boost',name:'Spark',kind:'Treble booster (Rangemaster family)',cat:'Drive',col:'#C2456A',src:['electrosmash'],blurb:'Pushes the next pedal or amp harder; Treble leans on the top end.',
 knobs:[{k:'boost',label:'Boost',def:.5},{k:'treble',label:'Treble',def:.3}],
 build(ctx){const hp=bq(ctx,'highshelf',1500,.7,0),g=gain(ctx),sh=shaper(ctx,x=>Math.tanh(x*1.4)/Math.tanh(1.4));chain(hp,g,sh);
  return{inp:hp,out:sh,set(k,v){if(k==='boost')ramp(g.gain,db(lin(v,0,14)),ctx);if(k==='treble')hp.gain.value=lin(v,0,14)}}}},
{id:'ts',name:'Mint Hump',kind:'Mid-hump overdrive (TS808 family)',cat:'Drive',col:'#E8789A',src:['electrosmash','keen'],blurb:'Warm, mid-forward overdrive that tightens the bass.',
 knobs:[{k:'drive',label:'Drive',def:.5},{k:'tone',label:'Tone',def:.5},{k:'level',label:'Level',def:.5}],
 // clean signal plus an op-amp clipped copy whose bass is cut at 720 Hz, then a 720 Hz to 6 kHz tone filter
 build(ctx){const inp=gain(ctx),hp=bq(ctx,'highpass',720,.5),dr=gain(ctx),cl=shaper(ctx,x=>.55*Math.tanh(x/.55)),sum=gain(ctx),lp=bq(ctx,'lowpass',720,.5),tone=bq(ctx,'lowpass',3000,.6),o=gain(ctx);
  inp.connect(sum);chain(inp,hp,dr,cl,sum);chain(sum,lp,tone,o);
  return{inp,out:o,set(k,v){if(k==='drive')ramp(dr.gain,lin(v,11,118)*.6,ctx);if(k==='tone'){tone.frequency.value=expo(v,900,6000);lp.frequency.value=expo(v,2500,9000)}if(k==='level')ramp(o.gain,db(lin(v,-24,0)),ctx)}}}},
{id:'klon',name:'Glass Horse',kind:'Transparent overdrive (Klon family)',cat:'Drive',col:'#9A7F88',src:['electrosmash'],blurb:'Keeps your clean tone and blends grit in; Treble tilts the top.',
 knobs:[{k:'gain',label:'Gain',def:.4},{k:'treble',label:'Treble',def:.5},{k:'output',label:'Output',def:.5}],
 // as gain rises the clean path fades and the germanium-clipped path takes over
 build(ctx){const inp=gain(ctx),clean=gain(ctx,1),dr=gain(ctx),cl=shaper(ctx,x=>{const a=Math.abs(x);return Math.sign(x)*(a<.3?a:.3+.25*Math.tanh((a-.3)/.25))}),bp=bq(ctx,'peaking',1000,.7,3),sum=gain(ctx),tr=bq(ctx,'highshelf',2000,.7,0),o=gain(ctx);
  chain(inp,clean,sum);chain(inp,dr,cl,bp,sum);chain(sum,tr,o);
  return{inp,out:o,set(k,v){if(k==='gain'){ramp(dr.gain,lin(v,2,60),ctx);ramp(clean.gain,lin(v,1,.15),ctx)}if(k==='treble')tr.gain.value=lin(v,-8,8);if(k==='output')ramp(o.gain,db(lin(v,-26,0)),ctx)}}}},
{id:'ds',name:'Grit Box',kind:'Distortion (DS-1 family)',cat:'Drive',col:'#DC5C7E',src:['electrosmash'],blurb:'Hard-clipped distortion; Tone moves from dark to scooped and bright.',
 knobs:[{k:'dist',label:'Dist',def:.55},{k:'tone',label:'Tone',def:.5},{k:'level',label:'Level',def:.5}],
 // transistor boost, op-amp gain, diodes to ground, then the 234 Hz lowpass / 1.2 kHz highpass blend tone control
 build(ctx){const inp=bq(ctx,'highpass',100,.7),dr=gain(ctx),cl=shaper(ctx,x=>{const a=Math.abs(x);return Math.sign(x)*(a<.45?a:.45+.05*Math.tanh((a-.45)/.05))}),lo=bq(ctx,'lowpass',234,.7),hi=bq(ctx,'highpass',1200,.7),gl=gain(ctx,.5),gh=gain(ctx,.5),sum=gain(ctx),o=gain(ctx);
  chain(inp,dr,cl);chain(cl,lo,gl,sum);chain(cl,hi,gh,sum);sum.connect(o);
  return{inp,out:o,set(k,v){if(k==='dist')ramp(dr.gain,expo(v,8,400),ctx);if(k==='tone'){ramp(gl.gain,(1-v)*1.6,ctx);ramp(gh.gain,v*1.2,ctx)}if(k==='level')ramp(o.gain,db(lin(v,-20,6)),ctx)}}}},
{id:'rat',name:'Rodent',kind:'Distortion (ProCo RAT family)',cat:'Drive',col:'#A64B66',src:['electrosmash'],blurb:'Thick, raspy distortion; Filter turns clockwise to get darker.',
 knobs:[{k:'dist',label:'Distortion',def:.6},{k:'filter',label:'Filter',def:.4},{k:'volume',label:'Volume',def:.5}],
 // more gain also narrows the op-amp's bandwidth, so the RAT darkens as you turn it up
 build(ctx){const inp=bq(ctx,'highpass',60,.7),dr=gain(ctx),bw=bq(ctx,'lowpass',20000,.5),cl=shaper(ctx,x=>Math.sign(x)*Math.min(Math.abs(x),.6)),flt=bq(ctx,'lowpass',8000,.5),o=gain(ctx);
  chain(inp,dr,bw,cl,flt,o);
  return{inp,out:o,set(k,v){if(k==='dist'){const g=expo(v,3,600);ramp(dr.gain,g,ctx);bw.frequency.value=clamp(1e6/g,2500,20000)}if(k==='filter')flt.frequency.value=expo(1-v,475,16000);if(k==='volume')ramp(o.gain,db(lin(v,-24,0)),ctx)}}}},
{id:'fuzz',name:'Moon Face',kind:'Fuzz (Fuzz Face family)',cat:'Drive',col:'#5A1F31',src:['electrosmash'],blurb:'Round, woolly fuzz that cleans up when you play softly; Bias makes it sputter.',
 knobs:[{k:'fuzz',label:'Fuzz',def:.7},{k:'bias',label:'Bias',def:.3},{k:'volume',label:'Volume',def:.5}],
 build(ctx){const inp=gain(ctx),dr=gain(ctx),bias=ctx.createConstantSource();bias.offset.value=0;bias.start();const sum=gain(ctx);
  // asymmetric two-transistor clipping; the bias offset starves one side, so quiet notes break up and gate
  const cl=shaper(ctx,x=>x>0?Math.tanh(x*1.2)*.9:-(1-Math.exp(x*2.2))*.7),dc=bq(ctx,'highpass',30,.7),lp=bq(ctx,'lowpass',5500,.6),o=gain(ctx);
  chain(inp,dr,sum);bias.connect(sum);chain(sum,cl,dc,lp,o);
  return{inp,out:o,set(k,v){if(k==='fuzz')ramp(dr.gain,expo(v,4,250),ctx);if(k==='bias')ramp(bias.offset,lin(v,0,-.6),ctx);if(k==='volume')ramp(o.gain,db(lin(v,-24,0)),ctx)},dispose(){try{bias.stop()}catch(e){}}}}},
{id:'muff',name:'Velvet Wall',kind:'Sustaining fuzz (Big Muff family)',cat:'Drive',col:'#D98AA2',src:['electrosmash'],blurb:'Two cascaded clipping stages and a scooped tone stack: endless sustain.',
 knobs:[{k:'sustain',label:'Sustain',def:.6},{k:'tone',label:'Tone',def:.5},{k:'volume',label:'Volume',def:.5}],
 build(ctx){const inp=bq(ctx,'highpass',80,.7),g1=gain(ctx),c1=shaper(ctx,x=>Math.tanh(x*2)),f1=bq(ctx,'lowpass',4000,.5),g2=gain(ctx,8),c2=shaper(ctx,x=>Math.tanh(x*2)),
  lo=bq(ctx,'lowpass',480,.5),hi=bq(ctx,'highpass',1100,.5),gl=gain(ctx,.5),gh=gain(ctx,.5),sum=gain(ctx),o=gain(ctx);
  chain(inp,g1,c1,f1,g2,c2);chain(c2,lo,gl,sum);chain(c2,hi,gh,sum);sum.connect(o);
  return{inp,out:o,set(k,v){if(k==='sustain')ramp(g1.gain,expo(v,3,120),ctx);if(k==='tone'){ramp(gl.gain,(1-v)*1.3,ctx);ramp(gh.gain,v*1.3,ctx)}if(k==='volume')ramp(o.gain,db(lin(v,-24,0)),ctx)}}}},
{id:'crush',name:'Pixel Rot',kind:'Bit & sample-rate crusher',cat:'Drive',col:'#6E6467',src:['airwindows'],blurb:'Lo-fi digital grit: fewer bits, fewer samples.',
 knobs:[{k:'bits',label:'Bits',def:.5},{k:'rate',label:'Downsample',def:.3},{k:'mix',label:'Mix',def:.8}],
 build(ctx){const m=mixer(ctx),c=wk(ctx,'sp-crush'),lp=bq(ctx,'lowpass',9000,.6);chain(m.inp,c,lp,m.wet);
  return{inp:m.inp,out:m.out,set(k,v){if(k==='bits')ramp(P(c,'bits'),lin(v,16,2),ctx,.001);if(k==='rate')ramp(P(c,'rate'),Math.round(expo(v,1,40)),ctx,.001);if(k==='mix'){ramp(m.wet.gain,v,ctx);ramp(m.dry.gain,1-v,ctx)}}}}},
/* amp & cab */
{id:'amp',name:'Lantern Amp',kind:'Valve amp with real tone stack',cat:'Amp & cab',col:'#DC5C7E',src:['yeh','zolzer'],blurb:'Preamp, Bass/Middle/Treble from the classic amp tone circuit, power-stage sag.',
 knobs:[{k:'model',label:'Voicing',choices:['Tweed','British','Blackface'],def:0},{k:'gain',label:'Gain',def:.45},{k:'bass',label:'Bass',def:.5},{k:'mid',label:'Middle',def:.5},{k:'treble',label:'Treble',def:.5},{k:'presence',label:'Presence',def:.4},{k:'master',label:'Master',def:.5}],
 build(ctx){const inp=bq(ctx,'highpass',70,.7),pre=gain(ctx),sh=shaper(ctx,x=>x>=0?Math.tanh(x*1.5)/Math.tanh(1.5):-(Math.tanh(-x*1.1)/Math.tanh(1.1))*.92),
  A=gain(ctx,1),B=gain(ctx,0),mk=gain(ctx,db(14)),pw=gain(ctx),ps=shaper(ctx,x=>Math.tanh(x*1.1)/Math.tanh(1.1)),pr=bq(ctx,'highshelf',3500,.7,0),o=gain(ctx);
  chain(inp,pre,sh);A.connect(mk);B.connect(mk);chain(mk,pw,ps,pr,o);
  const st={model:'tweed',t:.5,m:.5,l:.5};let cur=null,useA=true,tmr=0;
  function stack(now){clearTimeout(tmr);const go=()=>{const c=stackCoefs(st.model,st.t,st.m,st.l,ctx.sampleRate);let f;try{f=ctx.createIIRFilter(c.ff,c.fb)}catch(e){return}
    const g=useA?B:A,old=useA?A:B;sh.connect(f);f.connect(g);ramp(g.gain,1,ctx,.04);ramp(old.gain,0,ctx,.04);const prev=cur;cur=f;useA=!useA;
    setTimeout(()=>{if(prev){try{sh.disconnect(prev);prev.disconnect()}catch(e){}}},120)};if(now)go();else tmr=setTimeout(go,15)}
  return{inp,out:o,commit(){stack(true)},set(k,v){if(k==='model'){st.model=['tweed','british','blackface'][v|0]||'tweed';stack()}
    if(k==='gain')ramp(pre.gain,expo(v,1,60),ctx);if(k==='bass'){st.l=v;stack()}if(k==='mid'){st.m=v;stack()}if(k==='treble'){st.t=v;stack()}
    if(k==='presence')pr.gain.value=lin(v,-4,9);if(k==='master'){ramp(pw.gain,expo(v,.4,2.5),ctx);ramp(o.gain,db(lin(v,-24,-6)),ctx)}}}}},
{id:'cab',name:'Box',kind:'Speaker cabinet',cat:'Amp & cab',col:'#2A1219',src:['zolzer'],blurb:'Makes a direct signal sound like a miked speaker. Load any impulse response (.wav) too.',
 knobs:[{k:'type',label:'Cabinet',choices:['1x12 open','2x10 vintage','4x12 closed','Bass 4x10','Your IR file'],def:0},{k:'level',label:'Level',def:.5}],
 file:{label:'Load IR (.wav)',accept:'audio/*,.wav'},
 build(ctx){const inp=gain(ctx),o=gain(ctx),bus=gain(ctx);bus.connect(o);let nodes=[],conv=null,irBuf=null,type=0;
  const V=[[['highpass',80,.7],['peaking',110,1,2],['peaking',2200,1,3],['lowpass',5200,.7],['lowpass',6200,.6]],
   [['highpass',100,.7],['peaking',1500,.9,3],['peaking',400,1.2,-2],['lowpass',4200,.8],['lowpass',5000,.6]],
   [['highpass',70,.7],['peaking',100,.9,4],['peaking',400,1,-3],['peaking',2800,1.2,5],['lowpass',4500,.9],['lowpass',5000,.6]],
   [['highpass',40,.7],['peaking',80,.9,3],['peaking',600,1,-2],['peaking',1800,1,2],['lowpass',3500,.8],['lowpass',4200,.6]]];
  function build(){try{inp.disconnect()}catch(e){}nodes.forEach(n=>{try{n.disconnect()}catch(e){}});nodes=[];
    if(type===4&&irBuf){conv=ctx.createConvolver();conv.buffer=irBuf;nodes=[conv];chain(inp,conv,bus);return}
    nodes=V[Math.min(type,3)].map(([t,f,q,g])=>bq(ctx,t,f,q,g||0));chain(inp,...nodes,bus)}
  build();
  return{inp,out:o,set(k,v){if(k==='type'){type=v|0;build()}if(k==='level')ramp(o.gain,db(lin(v,-12,12)),ctx)},
   async file(buf){irBuf=await ctx.decodeAudioData(buf);type=4;build();return 'Your IR loaded ('+irBuf.duration.toFixed(2)+' s)'}}}},
{id:'eq',name:'Five Bands',kind:'Graphic EQ',cat:'Filter',col:'#8E3A55',src:['zolzer'],blurb:'Five sliders: 100 Hz, 300 Hz, 800 Hz, 2 kHz, 5 kHz.',
 knobs:[{k:'b0',label:'100',def:.5},{k:'b1',label:'300',def:.5},{k:'b2',label:'800',def:.5},{k:'b3',label:'2k',def:.5},{k:'b4',label:'5k',def:.5},{k:'level',label:'Level',def:.5}],
 build(ctx){const F=[100,300,800,2000,5000],b=F.map(f=>bq(ctx,'peaking',f,1.1,0)),o=gain(ctx);chain(...b,o);
  return{inp:b[0],out:o,set(k,v){if(k[0]==='b')b[+k[1]].gain.value=lin(v,-12,12);if(k==='level')ramp(o.gain,db(lin(v,-12,6)),ctx)}}}},
{id:'wah',name:'Cry Moth',kind:'Wah / auto-wah (CryBaby family)',cat:'Filter',col:'#F1E8EA',src:['electrosmash','zolzer','daisysp'],blurb:'Set Pedal by hand, or turn up Auto so your picking opens the filter.',
 knobs:[{k:'pedal',label:'Pedal',def:.35},{k:'auto',label:'Auto',def:.6},{k:'q',label:'Resonance',def:.5},{k:'mix',label:'Mix',def:1}],
 // a resonant bandpass sweeping roughly 450 Hz to 1.6 kHz like the GCB-95, widened a little for auto mode
 build(ctx){const m=mixer(ctx),bp=bq(ctx,'bandpass',600,5),mk=gain(ctx,3.5),env=wk(ctx,'sp-env',{ch:1}),rg=gain(ctx,0);
  chain(m.inp,bp,mk,m.wet);m.inp.connect(env);env.connect(rg);rg.connect(bp.frequency);let base=600,auto=.6;
  const upd=()=>{bp.frequency.value=base;ramp(rg.gain,auto*2400,ctx)};
  return{inp:m.inp,out:m.out,set(k,v){if(k==='pedal'){base=expo(v,380,1800);upd()}if(k==='auto'){auto=v;P(env,'sens').value=lin(v,.2,.9);upd()}if(k==='q')bp.Q.value=lin(v,2,12);if(k==='mix'){ramp(m.wet.gain,v,ctx);ramp(m.dry.gain,1-v,ctx)}}}}},
/* modulation */
{id:'phaser',name:'Orbit Phase',kind:'Phaser',cat:'Modulation',col:'#E8789A',src:['jos','daisysp'],blurb:'Sweeping notches from a chain of allpass filters.',
 knobs:[{k:'rate',label:'Rate',def:.3},{k:'depth',label:'Depth',def:.7},{k:'stages',label:'Stages',choices:['4','6','8'],def:0},{k:'feedback',label:'Feedback',def:.4},{k:'mix',label:'Mix',def:.5}],
 build(ctx){const m=mixer(ctx),p=wk(ctx,'sp-phaser');chain(m.inp,p,m.wet);
  return{inp:m.inp,out:m.out,set(k,v){if(k==='rate')ramp(P(p,'rate'),expo(v,.05,6),ctx);if(k==='depth')ramp(P(p,'depth'),v,ctx);if(k==='stages')P(p,'stages').value=[4,6,8][v|0];if(k==='feedback')ramp(P(p,'feedback'),lin(v,-.2,.85),ctx);if(k==='mix'){ramp(m.wet.gain,v,ctx);ramp(m.dry.gain,1-v*.5,ctx)}}}}},
{id:'chorus',name:'Shimmer Choir',kind:'Stereo chorus (CE-2 family)',cat:'Modulation',col:'#F1E8EA',src:['electrosmash','jos','tonejs'],blurb:'Two slightly detuned voices, one left, one right.',
 knobs:[{k:'rate',label:'Rate',def:.3},{k:'depth',label:'Depth',def:.5},{k:'mix',label:'Mix',def:.5}],
 build(ctx){const m=mixer(ctx),sp=ctx.createChannelSplitter(2),mg=ctx.createChannelMerger(2),dL=ctx.createDelay(.05),dR=ctx.createDelay(.05),o=lfo(ctx,.8),gL=gain(ctx),gR=gain(ctx),inv=gain(ctx,-1);
  dL.delayTime.value=dR.delayTime.value=.012;m.inp.connect(dL);m.inp.connect(dR);dL.connect(mg,0,0);dR.connect(mg,0,1);mg.connect(m.wet);
  o.connect(gL);gL.connect(dL.delayTime);o.connect(inv);inv.connect(gR);gR.connect(dR.delayTime);
  return{inp:m.inp,out:m.out,set(k,v){if(k==='rate')o.frequency.value=expo(v,.1,6);if(k==='depth'){ramp(gL.gain,lin(v,.0003,.0045),ctx);ramp(gR.gain,lin(v,.0003,.0045),ctx)}if(k==='mix'){ramp(m.wet.gain,v,ctx);ramp(m.dry.gain,1-v*.4,ctx)}},dispose(){try{o.stop()}catch(e){}}}}},
{id:'flanger',name:'Jet Ring',kind:'Flanger',cat:'Modulation',col:'#9A7F88',src:['jos'],blurb:'The jet-plane sweep of a short delay with feedback.',
 knobs:[{k:'rate',label:'Rate',def:.25},{k:'depth',label:'Depth',def:.7},{k:'manual',label:'Manual',def:.4},{k:'feedback',label:'Regen',def:.6},{k:'mix',label:'Mix',def:.5}],
 build(ctx){const m=mixer(ctx),f=wk(ctx,'sp-flanger');chain(m.inp,f,m.wet);
  return{inp:m.inp,out:m.out,set(k,v){if(k==='rate')ramp(P(f,'rate'),expo(v,.03,4),ctx);if(k==='depth')ramp(P(f,'depth'),v*.95,ctx);if(k==='manual')ramp(P(f,'delay'),expo(v,.0006,.008),ctx);if(k==='feedback')ramp(P(f,'feedback'),lin(v,-.9,.9),ctx);if(k==='mix'){ramp(m.wet.gain,v,ctx);ramp(m.dry.gain,1-v*.5,ctx)}}}}},
{id:'trem',name:'Heartbeat',kind:'Tremolo',cat:'Modulation',col:'#A64B66',src:['zolzer','pizzicato'],blurb:'Pulses the volume; choose a smooth, triangle or choppy square beat.',
 knobs:[{k:'rate',label:'Rate',def:.45},{k:'depth',label:'Depth',def:.6},{k:'wave',label:'Shape',choices:['Sine','Triangle','Square'],def:0}],
 build(ctx){const g=gain(ctx,1),o=lfo(ctx,5),d=gain(ctx,.3),lp=bq(ctx,'lowpass',40,.5);o.connect(lp);lp.connect(d);d.connect(g.gain);let depth=.6,wave=0;
  const upd=()=>{g.gain.value=1-depth/2;ramp(d.gain,depth/2*(wave===2?.85:1),ctx);lp.frequency.value=wave===2?60:400};
  return{inp:g,out:g,set(k,v){if(k==='rate')o.frequency.value=expo(v,.8,14);if(k==='depth'){depth=v;upd()}if(k==='wave'){wave=v|0;o.type=['sine','triangle','square'][wave];upd()}},dispose(){try{o.stop()}catch(e){}}}}},
{id:'ring',name:'Bell Wire',kind:'Ring modulator',cat:'Modulation',col:'#6E6467',src:['puckette','zolzer'],blurb:'Metallic, bell-like tones by multiplying with a sine wave.',
 knobs:[{k:'freq',label:'Frequency',def:.4},{k:'mix',label:'Mix',def:.6}],
 build(ctx){const m=mixer(ctx),g=gain(ctx,0),o=lfo(ctx,300);o.connect(g.gain);chain(m.inp,g,m.wet);
  return{inp:m.inp,out:m.out,set(k,v){if(k==='freq')o.frequency.value=expo(v,20,2000);if(k==='mix'){ramp(m.wet.gain,v*1.6,ctx);ramp(m.dry.gain,1-v,ctx)}},dispose(){try{o.stop()}catch(e){}}}}},
/* pitch */
{id:'pitch',name:'Twin Moon',kind:'Octave / pitch shifter',cat:'Pitch',col:'#5A1F31',src:['puckette','tonejs','daisysp'],blurb:'Adds a voice an octave (or any interval) up or down.',
 knobs:[{k:'interval',label:'Interval',choices:['-2 oct','-1 oct','-5th','+4th','+5th','+1 oct','+2 oct'],def:1},{k:'mix',label:'Mix',def:.5}],
 build(ctx){const m=mixer(ctx),p=wk(ctx,'sp-pitch'),lp=bq(ctx,'lowpass',7000,.6);chain(m.inp,p,lp,m.wet);
  return{inp:m.inp,out:m.out,set(k,v){if(k==='interval'){const s=[-24,-12,-7,5,7,12,24][v|0];P(p,'semis').value=s;P(p,'window').value=s<0?.07:.04}if(k==='mix'){ramp(m.wet.gain,v*1.2,ctx);ramp(m.dry.gain,1-v*.6,ctx)}}}}},
/* time */
{id:'delay',name:'Tape Echo',kind:'Delay with tape wobble',cat:'Time',col:'#8E3A55',src:['jos','zolzer'],blurb:'Echoes that get darker as they repeat; Wobble adds tape flutter.',
 knobs:[{k:'time',label:'Time',def:.4},{k:'repeats',label:'Repeats',def:.4},{k:'tone',label:'Tone',def:.5},{k:'wobble',label:'Wobble',def:.2},{k:'mix',label:'Mix',def:.35}],
 build(ctx){const m=mixer(ctx),d=ctx.createDelay(2.5),fb=gain(ctx,.4),lp=bq(ctx,'lowpass',3500,.6),hp=bq(ctx,'highpass',120,.6),o=lfo(ctx,.6),og=gain(ctx,0),sat=shaper(ctx,x=>Math.tanh(x*1.2)/Math.tanh(1.2));m.dry.gain.value=1;
  chain(m.inp,d,lp,hp,sat);sat.connect(fb);fb.connect(d);sat.connect(m.wet);o.connect(og);og.connect(d.delayTime);
  return{inp:m.inp,out:m.out,set(k,v){if(k==='time')d.delayTime.setTargetAtTime(expo(v,.06,1.6),ctx.currentTime,.08);if(k==='repeats')ramp(fb.gain,lin(v,0,.92),ctx);if(k==='tone')lp.frequency.value=expo(v,900,9000);if(k==='wobble'){ramp(og.gain,v*.0035,ctx);o.frequency.value=lin(v,.3,1.4)}if(k==='mix'){ramp(m.wet.gain,v*1.2,ctx);ramp(m.dry.gain,1,ctx)}},dispose(){try{o.stop()}catch(e){}}}}},
{id:'pingpong',name:'Ping Pong',kind:'Stereo ping-pong delay',cat:'Time',col:'#E8789A',src:['pizzicato','jos'],blurb:'Echoes bounce between left and right.',
 knobs:[{k:'time',label:'Time',def:.35},{k:'repeats',label:'Repeats',def:.45},{k:'mix',label:'Mix',def:.35}],
 build(ctx){const m=mixer(ctx),dL=ctx.createDelay(2),dR=ctx.createDelay(2),fb=gain(ctx,.45),mg=ctx.createChannelMerger(2),mono=gain(ctx),lp=bq(ctx,'lowpass',5000,.6);m.dry.gain.value=1;
  mono.channelCount=1;mono.channelCountMode='explicit';chain(m.inp,mono,dL);dL.connect(dR);dR.connect(lp);lp.connect(fb);fb.connect(dL);dL.connect(mg,0,0);dR.connect(mg,0,1);mg.connect(m.wet);
  return{inp:m.inp,out:m.out,set(k,v){if(k==='time'){const t=expo(v,.08,1);dL.delayTime.setTargetAtTime(t,ctx.currentTime,.08);dR.delayTime.setTargetAtTime(t,ctx.currentTime,.08)}if(k==='repeats')ramp(fb.gain,lin(v,0,.88),ctx);if(k==='mix')ramp(m.wet.gain,v*1.2,ctx)}}}},
{id:'verb',name:'Cathedral',kind:'Reverb (Freeverb)',cat:'Time',col:'#9A7F88',src:['freeverb','jos'],blurb:'Jezar\u2019s public-domain Freeverb: from small room to huge hall.',
 knobs:[{k:'size',label:'Size',def:.6},{k:'damp',label:'Damping',def:.5},{k:'width',label:'Width',def:1},{k:'tone',label:'Tone',def:.6},{k:'mix',label:'Mix',def:.3}],
 build(ctx){const m=mixer(ctx),f=wk(ctx,'sp-freeverb'),hp=bq(ctx,'highpass',150,.6),lp=bq(ctx,'lowpass',6000,.6);m.dry.gain.value=1;chain(m.inp,hp,f,lp,m.wet);
  return{inp:m.inp,out:m.out,set(k,v){if(k==='size')ramp(P(f,'room'),v*.98,ctx);if(k==='damp')ramp(P(f,'damp'),v,ctx);if(k==='width')ramp(P(f,'width'),v,ctx);if(k==='tone')lp.frequency.value=expo(v,1500,12000);if(k==='mix'){ramp(m.wet.gain,v*3,ctx);ramp(m.dry.gain,1-v*.4,ctx)}}}}},
];
const BY=Object.fromEntries(DEFS.map(d=>[d.id,d]));
const CATS=['Dynamics','Drive','Amp & cab','Filter','Modulation','Pitch','Time'];

/* ---------------------------------------------------------------- one pedal on the board, with click-free true bypass */
let uid=0;
function makePedal(ctx,id,vals={},on=true){
  const d=BY[id];if(!d)throw new Error('Unknown pedal '+id);
  const inp=gain(ctx),out=gain(ctx),wetG=gain(ctx,on?1:0),dryG=gain(ctx,on?0:1),fx=d.build(ctx);
  inp.connect(dryG);dryG.connect(out);inp.connect(fx.inp);fx.out.connect(wetG);wetG.connect(out);
  const p={uid:++uid,id,def:d,inp,out,on,vals:{},fx,
    set(k,v){this.vals[k]=v;try{fx.set(k,v)}catch(e){}},
    toggle(state){this.on=state===undefined?!this.on:!!state;ramp(wetG.gain,this.on?1:0,ctx,.02);ramp(dryG.gain,this.on?0:1,ctx,.02)},
    dispose(){try{inp.disconnect();out.disconnect();fx.out.disconnect()}catch(e){}fx.dispose&&fx.dispose()},
    toJSON(){return[this.id,{...this.vals},this.on]}};
  for(const kn of d.knobs)p.set(kn.k,vals[kn.k]!==undefined?vals[kn.k]:kn.def);
  fx.commit&&fx.commit();
  return p;
}

/* ---------------------------------------------------------------- the board: input -> pedals -> output */
function Board(ctx){
  this.ctx=ctx;this.input=gain(ctx);this.output=gain(ctx);this.pedals=[];
  // a safety limiter after the last pedal keeps runaway feedback or stacked gain from hurting ears or speakers
  // it's a soft clipper, which adds no delay (the browser's compressor would add about 6 ms): clean up to -4 dB, then rounds off to a ceiling
  const L=ctx.createWaveShaper(),N=4096,cv=new Float32Array(N),k=Math.pow(10,-4/20);
  // the shaper's curve covers inputs of -1..1, so the signal is halved going in and doubled coming out: it handles peaks up to +6 dB
  for(let i=0;i<N;i++){const x=(i/(N-1)*2-1)*2,a=Math.abs(x);cv[i]=Math.sign(x)*(a<=k?a:k+(1-k)*Math.tanh((a-k)/(1-k)))/2}
  L.curve=cv;L.oversample='none';const pre=gain(ctx,.5);
  this.output.connect(pre);pre.connect(L);this.master=gain(ctx,2);L.connect(this.master);
}
Board.prototype.wire=function(){
  const all=[this.input,...this.pedals.flatMap(p=>[p.inp,p.out]),this.output];
  try{this.input.disconnect()}catch(e){}this.pedals.forEach(p=>{try{p.out.disconnect()}catch(e){}});
  let prev=this.input;for(const p of this.pedals){prev.connect(p.inp);prev=p.out}prev.connect(this.output);return all.length};
Board.prototype.add=function(id,vals,on,at){const p=makePedal(this.ctx,id,vals,on);if(at===undefined||at<0||at>this.pedals.length)this.pedals.push(p);else this.pedals.splice(at,0,p);this.wire();return p};
Board.prototype.remove=function(p){const i=this.pedals.indexOf(p);if(i<0)return;this.pedals.splice(i,1);this.wire();p.dispose()};
Board.prototype.move=function(p,dir){const i=this.pedals.indexOf(p),j=i+dir;if(i<0||j<0||j>=this.pedals.length)return;this.pedals.splice(i,1);this.pedals.splice(j,0,p);this.wire()};
Board.prototype.clear=function(){this.pedals.forEach(p=>p.dispose());this.pedals=[];this.wire()};
Board.prototype.load=function(patch){this.clear();for(const e of patch.chain||[]){const[id,vals,on]=e;if(BY[id])this.pedals.push(makePedal(this.ctx,id,vals||{},on!==false))}this.wire()};
Board.prototype.toPatch=function(name){return{name:name||'My patch',by:'',license:'CC0-1.0',tags:[],notes:'',chain:this.pedals.map(p=>p.toJSON())}};

const API={SOURCES,RESOURCES,DEFS,BY,CATS,load,makePedal,Board,stackCoefs,WORKLET};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else root.SPPedals=API;
})(typeof window!=='undefined'?window:globalThis);
