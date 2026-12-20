/* Strumprint Studio · Play together (looper page)
   Three ways to build a song with other players, all needing a free account (see account.js):
   1. Loop-synced (default): everyone plays along with the same clock; each player's last few bars reach the
      others exactly one loop later, so the delay of the internet lands on the beat. The idea comes from
      NINJAM's interval jamming (Cockos, 2005); this is a fresh, public-domain implementation that shares no code.
   2. Save and send: save your loops to a song, send the link, the next player adds loops and sends it back.
   3. Live: low-latency audio straight between players (WebRTC). Only feels right for players close together.
   Messages travel over Supabase Realtime; live audio goes peer to peer, using Google's public STUN server
   to find a route. Public domain (Unlicense). */
(()=>{
const $=s=>document.querySelector(s),esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const L=window.SPLooper,A=window.SPAccount;if(!L||!A)return;
const ME=Math.random().toString(36).slice(2,10);
const wall=()=>performance.timeOrigin+performance.now();
const b64=u8=>{let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)};
const unb64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const qs=new URLSearchParams(location.search);

/* ---------- panel ---------- */
const card=document.createElement('section');card.className='card jamcard';card.id='together';card.setAttribute('aria-label','Play together');
card.innerHTML=`<h2>Play together</h2>
<div class="jam-modes" role="radiogroup" aria-label="How to play together">
 <label class="jam-mode"><input type="radio" name="jm" value="sync" checked><span><b>Loop-synced</b> <i>default</i><br>Everyone plays to the same clock. What each player plays reaches the others one loop later, landing right on the beat, so the internet’s delay never throws you off. Works anywhere in the world.</span></label>
 <label class="jam-mode"><input type="radio" name="jm" value="send"><span><b>Save and send</b><br>Record your loops, send a link, and the next player adds theirs and sends it back. Take turns building a song, at any time.</span></label>
 <label class="jam-mode"><input type="radio" name="jm" value="live"><span><b>Live</b><br>Hear each other straight away. Only feels tight for players close by (same town, wired internet, headphones on).</span></label>
</div>
<div class="jam-body"></div>
<p class="jam-fine">Messages travel through this site’s Supabase project and are never stored, except songs you save. Live audio goes straight between players (WebRTC), using Google’s public STUN server to find a route. Loop-synced play is based on the idea behind <a href="https://www.cockos.com/ninjam/" target="_blank" rel="noopener">NINJAM</a> by Cockos; Strumprint’s version shares no code with it.</p>`;
const after=document.querySelector('.card.export');(after||document.querySelector('main')||document.body).insertAdjacentElement(after?'afterend':'beforeend',card);
const body=card.querySelector('.jam-body');
let mode=qs.get('song')?'send':qs.get('jam')?(qs.get('live')?'live':'sync'):'sync';
card.querySelectorAll('input[name=jm]').forEach(r=>{r.checked=r.value===mode;r.onchange=()=>{if(room)leave();mode=r.value;draw()}});
let acct=A.state();

function gate(){
  if(acct.status==='in')return'';
  if(acct.status==='off')return`<p>Playing together needs accounts, which aren’t switched on for this copy of Strumprint yet. Whoever runs it can switch them on with a free Supabase project (<a href="docs/supabase-setup.md">set-up guide</a>).</p>`;
  if(acct.status==='asleep')return`<p>The accounts server is asleep (free Supabase projects pause after about a week without use). Nothing is lost; it comes back when the owner clicks <b>Restore project</b> in the Supabase dashboard. You can keep looping on your own meanwhile.</p>`;
  return`<p>Sign in to play together: it’s how other players know it’s you.</p><button class="hot" type="button" data-j="signin">Sign in</button>`}
function draw(){
  const g=gate();
  if(g){body.innerHTML=g;return}
  if(mode==='send')drawSend();else drawRoom()}
body.addEventListener('click',e=>{const b=e.target.closest('[data-j]');if(!b)return;const a=b.dataset.j;
  if(a==='signin')A.open();else if(a==='create')createRoom();else if(a==='join')joinRoom(($('#jamCode').value||'').trim().toUpperCase());
  else if(a==='leave')leave();else if(a==='copy')copy(b.dataset.v);else if(a==='save')saveSong();else if(a==='back')sendBack()});
async function copy(t){try{await navigator.clipboard.writeText(t);say('Link copied.')}catch(e){prompt('Copy this link:',t)}}
const say=t=>{const m=$('#jamMsg');if(m)m.textContent=t};

/* =====================================================================  rooms (loop-synced and live) */
let room=null;   // {code, ch, host, offset, bars, peers:Map, ...}
function drawRoom(){
  if(!room){body.innerHTML=`<div class="jam-row"><label class="inl">Loop length <select id="jamBars"><option value="4">4 bars</option><option value="8" selected>8 bars</option><option value="16">16 bars</option></select></label>
    <button class="hot" type="button" data-j="create">Start a room</button><span class="jam-or">or</span>
    <input id="jamCode" maxlength="6" placeholder="Room code" aria-label="Room code" value="${esc(qs.get('jam')||'')}"><button type="button" data-j="join">Join</button></div>
    <p class="st" id="jamMsg">${mode==='sync'?'The room’s tempo is the starter’s. Everyone’s clock lines up by itself.':'Use headphones, so other players don’t come back through your microphone.'}</p>`;return}
  const link=location.origin+location.pathname+'?jam='+room.code+(mode==='live'?'&live=1':'');
  body.innerHTML=`<div class="jam-row"><span class="jam-code">Room <b>${room.code}</b></span><button type="button" data-j="copy" data-v="${esc(link)}">Copy invite link</button><button type="button" data-j="leave">Leave</button></div>
   <div class="jam-who" id="jamWho"></div><p class="st" id="jamMsg">${esc(room.msg||'')}</p>`;whoList()}
function whoList(){const w=$('#jamWho');if(!w||!room)return;
  const list=[{id:ME,name:acct.name+' (you)'}].concat([...room.peers.values()]);
  w.innerHTML=list.map(p=>`<div class="jam-p"><span>${esc(p.name)}${p.id===room.hostId?' · <i>keeps time</i>':''}</span>${p.id===ME?'':`<input type="range" min="0" max="1.5" step=".05" value="${p.gain?p.gain.gain.value:1}" data-p="${p.id}" aria-label="Volume of ${esc(p.name)}"><span class="jam-st">${esc(p.st||'')}</span>`}</div>`).join('')}
body.addEventListener('input',e=>{const id=e.target.dataset&&e.target.dataset.p;if(!id||!room)return;const p=room.peers.get(id);if(p&&p.gain)p.gain.gain.value=+e.target.value});
const code6=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%32]).join('');

async function open(code,host){
  const c=await A.client();L.ensureCtx();await L.loadNode();await L.ctx.resume();
  room={code,host,hostId:host?ME:null,offset:0,peers:new Map(),bars:+($('#jamBars')||{value:8}).value,msg:'Connecting…'};
  const ch=c.channel((mode==='live'?'live:':'jam:')+code,{config:{broadcast:{self:false},presence:{key:ME}}});room.ch=ch;
  ch.on('broadcast',{event:'m'},({payload})=>onMsg(payload));
  ch.on('presence',{event:'sync'},()=>{const st=ch.presenceState();
    for(const [id,arr] of Object.entries(st)){if(id===ME)continue;const meta=arr[0]||{};let p=room.peers.get(id);if(!p){p={id};room.peers.set(id,p);if(mode==='live')newPeer(p)}p.name=meta.name||'Player'}
    for(const id of [...room.peers.keys()])if(!st[id]){dropPeer(id)}
    whoList()});
  await new Promise((res,rej)=>ch.subscribe(s=>{if(s==='SUBSCRIBED')res();else if(s==='CHANNEL_ERROR'||s==='TIMED_OUT')rej(new Error(s))}));
  await ch.track({name:acct.name,at:Date.now()});
  return ch}
const bc=payload=>room&&room.ch.send({type:'broadcast',event:'m',payload:{...payload,from:ME}});

async function createRoom(){
  try{const code=code6();await open(code,true);
    L.setTempo();room.cfg={bpm:+$('#bpm').value,bpb:+$('#bpb').value,bars:room.bars,start:wall()+1500};
    room.msg=mode==='sync'?'Room open. Send the link; everyone who joins plays to your clock.':'Room open. Send the link; use headphones.';draw();
    if(mode==='sync')startSync();
    setInterval(()=>room&&room.host&&bc({t:'cfg',cfg:room.cfg,hostId:ME}),4000)}
  catch(e){room=null;draw();say('Could not open a room: '+e.message)}}
async function joinRoom(code){
  if(!/^[A-Z0-9]{6}$/.test(code)){say('Room codes are 6 letters and numbers.');return}
  try{await open(code,false);room.msg='Joined. Waiting for the room’s clock…';draw();bc({t:'hi'});clockSync()}
  catch(e){room=null;draw();say('Could not join: '+e.message)}}
let autoJoined=false;
function maybeAutoJoin(){if(autoJoined||acct.status!=='in'||!qs.get('jam')||mode==='send')return;autoJoined=true;joinRoom(qs.get('jam').toUpperCase())}
function leave(){if(!room)return;try{room.ch.untrack();room.ch.unsubscribe()}catch(e){}
  for(const id of [...room.peers.keys()])dropPeer(id);stopTap();room=null;draw()}

// --- the shared clock: the room starter keeps time; everyone else measures the difference to their own clock
function clockSync(){let n=0,best=null;const go=()=>{if(!room||room.host)return;const id=Math.random().toString(36).slice(2);room.ping={id,at:wall()};bc({t:'ping',id});if(++n<8)setTimeout(go,350)};go()}
function onPong(m){if(!room||!room.ping||m.id!==room.ping.id||m.to!==ME)return;const now=wall(),rtt=now-room.ping.at,off=m.h-(room.ping.at+rtt/2);
  if(!room.rtt||rtt<room.rtt){room.rtt=rtt;room.offset=off}}
const roomNow=()=>wall()+(room&&!room.host?room.offset:0);
// room time (ms) -> AudioContext time (s)
const toCtx=tRoom=>L.ctx.currentTime+(tRoom-roomNow())/1000;

function onMsg(m){if(!room||m.from===ME)return;
  if(m.t==='ping'&&room.host)bc({t:'pong',id:m.id,to:m.from,h:wall()});
  else if(m.t==='pong')onPong(m);
  else if(m.t==='hi'&&room.host)bc({t:'cfg',cfg:room.cfg,hostId:ME});
  else if(m.t==='cfg'&&!room.host){const first=!room.cfg;room.cfg=m.cfg;room.hostId=m.hostId;whoList();
    if(first)setTimeout(()=>{if(!room)return;$('#bpm').value=room.cfg.bpm;$('#bpb').value=room.cfg.bpb;L.setTempo();
      room.msg=mode==='sync'?`In time with the room: ${room.cfg.bpm} BPM, ${room.cfg.bars}-bar loops. What you play reaches the others one loop later.`:'Connected. Use headphones.';draw();if(mode==='sync')startSync();else alignLooper()},1800)}
  else if(m.t==='iv')onChunk(m);
  else if(m.t==='sig'&&m.to===ME)onSignal(m);
}
function alignLooper(){const c=room.cfg;if(!c)return;L.setTempo();L.alignStart(toCtx(c.start))}

/* --- loop-synced: record each loop-length of your playing, send it, play everyone else's one loop later --- */
const TAP=`class T extends AudioWorkletProcessor{process(i){const x=i[0];if(x&&x[0])this.port.postMessage({f:currentFrame,d:x[0].slice()});return true}}registerProcessor('sp-jam-tap',T)`;
let tap=null,rec=null,ivLen=0,encOK=typeof AudioEncoder!=='undefined';
async function startSync(){
  alignLooper();const c=room.cfg,sr=L.ctx.sampleRate;
  ivLen=c.bars*c.bpb*60/c.bpm;
  if(!tap){await L.ctx.audioWorklet.addModule('data:text/javascript,'+encodeURIComponent(TAP));tap=new AudioWorkletNode(L.ctx,'sp-jam-tap',{numberOfOutputs:0})}
  if(!L.inMix){say('Connect your input first (the button at the top).');return}
  L.inMix.connect(tap);
  // frames are counted from the room's start, converted to this computer's audio clock
  const startF=Math.round(toCtx(c.start)*sr),ivF=Math.round(ivLen*sr);
  rec={startF,ivF,k:null,buf:null};
  tap.port.onmessage=e=>{const {f,d}=e.data;const k=Math.floor((f-startF)/ivF);if(k<0)return;
    if(rec.k!==k){if(rec.buf&&rec.k!==null)ship(rec.k,rec.buf);rec.k=k;rec.buf=new Float32Array(ivF)}
    const o=f-startF-k*ivF;rec.buf.set(d.subarray(0,Math.min(d.length,ivF-o)),o)}}
function stopTap(){if(tap){try{L.inMix.disconnect(tap)}catch(e){}tap.port.onmessage=null}rec=null}
function quiet(x){let m=0;for(let i=0;i<x.length;i+=64)m=Math.max(m,Math.abs(x[i]));return m<.003}
async function ship(k,x){if(!room)return;if(quiet(x)){bc({t:'iv',k,seq:0,of:1,codec:'none'});return}
  const sr=L.ctx.sampleRate;let bytes,codec,cfg=null;
  try{if(!encOK)throw 0;({bytes,cfg}=await opus(x,sr));codec='opus'}
  catch(e){bytes=mulaw(x,sr,16000);codec='mulaw16k'}
  const MAX=150000,n=Math.ceil(bytes.length/MAX)||1,id=Math.random().toString(36).slice(2,8);
  for(let i=0;i<n;i++)bc({t:'iv',k,id,seq:i,of:n,codec,cfg,sr,data:b64(bytes.subarray(i*MAX,(i+1)*MAX))})}
// Opus through the browser's own encoder (WebCodecs); packets joined with 2-byte lengths
async function opus(x,sr){const out=[];let cfg=null;
  const enc=new AudioEncoder({output:(ch,meta)=>{const u=new Uint8Array(ch.byteLength);ch.copyTo(u);out.push(u);if(meta&&meta.decoderConfig&&!cfg){const d=meta.decoderConfig;cfg={sampleRate:d.sampleRate,numberOfChannels:d.numberOfChannels,description:d.description?b64(new Uint8Array(d.description instanceof ArrayBuffer?d.description:d.description.buffer)):null}}},error:()=>{}});
  enc.configure({codec:'opus',sampleRate:sr,numberOfChannels:1,bitrate:64000});
  const step=sr/50|0;for(let i=0;i<x.length;i+=step){const d=x.subarray(i,Math.min(x.length,i+step));
    enc.encode(new AudioData({format:'f32-planar',sampleRate:sr,numberOfFrames:d.length,numberOfChannels:1,timestamp:Math.round(i/sr*1e6),data:d.slice()}))}
  await enc.flush();enc.close();
  const total=out.reduce((a,u)=>a+2+u.length,0),bytes=new Uint8Array(total);let o=0;
  for(const u of out){bytes[o]=u.length>>8;bytes[o+1]=u.length&255;bytes.set(u,o+2);o+=2+u.length}
  return{bytes,cfg:cfg||{sampleRate:sr,numberOfChannels:1}}}
async function unopus(bytes,cfg){const parts=[];let ts=0;
  const dec=new AudioDecoder({output:a=>{const f=new Float32Array(a.numberOfFrames);a.copyTo(f,{planeIndex:0,format:'f32-planar'});parts.push(f);a.close()},error:()=>{}});
  dec.configure({codec:'opus',sampleRate:cfg.sampleRate,numberOfChannels:1,...(cfg.description?{description:unb64(cfg.description)}:{})});
  for(let o=0;o<bytes.length;){const n=(bytes[o]<<8)|bytes[o+1];dec.decode(new EncodedAudioChunk({type:'key',timestamp:ts,data:bytes.subarray(o+2,o+2+n)}));ts+=20000;o+=2+n}
  await dec.flush();dec.close();const N=parts.reduce((a,p)=>a+p.length,0),x=new Float32Array(N);let o=0;for(const p of parts){x.set(p,o);o+=p.length}return{x,sr:cfg.sampleRate}}
// fallback for browsers without WebCodecs: 16 kHz, 8-bit mu-law (phone quality, but it gets through)
function mulaw(x,sr,to){const r=sr/to,N=Math.floor(x.length/r),u=new Uint8Array(N);
  for(let i=0;i<N;i++){let s=Math.max(-1,Math.min(1,x[Math.floor(i*r)])),sg=s<0?128:0;s=Math.abs(s);u[i]=sg|Math.round(Math.log1p(255*s)/Math.log1p(255)*127)}return u}
function unmulaw(u){const x=new Float32Array(u.length);for(let i=0;i<u.length;i++){const sg=u[i]&128?-1:1,v=(u[i]&127)/127;x[i]=sg*(Math.pow(256,v)-1)/255}return x}

const pending=new Map();
async function onChunk(m){const p=room.peers.get(m.from);if(!p)return;
  if(m.codec==='none'){p.st='quiet';whoList();return}
  const key=m.from+':'+m.id;let e=pending.get(key);if(!e){e={parts:[],got:0};pending.set(key,e)}
  e.parts[m.seq]=unb64(m.data);e.got++;if(e.got<m.of)return;pending.delete(key);
  const total=e.parts.reduce((a,u)=>a+u.length,0),bytes=new Uint8Array(total);let o=0;for(const u of e.parts){bytes.set(u,o);o+=u.length}
  let x,sr;try{if(m.codec==='opus')({x,sr}=await unopus(bytes,m.cfg));else{x=unmulaw(bytes);sr=16000}}catch(err){p.st='could not play';whoList();return}
  if(!p.gain){p.gain=L.ctx.createGain();p.gain.connect(L.master)}
  const buf=L.ctx.createBuffer(1,x.length,sr);buf.copyToChannel(x,0);
  // it was played during loop k: play it here at the start of loop k+1
  const at=toCtx(room.cfg.start+(m.k+1)*ivLen*1000),now=L.ctx.currentTime;
  if(at+ivLen<now){p.st='arrived late';whoList();return}
  const src=L.ctx.createBufferSource();src.buffer=buf;src.connect(p.gain);
  if(at>=now)src.start(at);else src.start(now,now-at);
  p.st='playing';whoList()}

/* --- live: audio straight between players --- */
const ICE=[{urls:'stun:stun.l.google.com:19302'}];
let liveOut=null;
function newPeer(p){
  if(!liveOut){liveOut=L.ctx.createMediaStreamDestination();L.inMix.connect(liveOut)}
  const pc=new RTCPeerConnection({iceServers:ICE});p.pc=pc;
  liveOut.stream.getTracks().forEach(t=>pc.addTrack(t,liveOut.stream));
  pc.onicecandidate=e=>{if(e.candidate)bc({t:'sig',to:p.id,ice:e.candidate.toJSON()})};
  pc.ontrack=e=>{const s=e.streams[0];if(!s||p.src)return;
    p.el=new Audio();p.el.srcObject=s;p.el.muted=true;p.el.play().catch(()=>{});   // Chrome only plays a remote stream into Web Audio if an element holds it too
    p.src=L.ctx.createMediaStreamSource(s);p.gain=L.ctx.createGain();p.src.connect(p.gain);p.gain.connect(L.master);p.st='live';whoList()};
  pc.onconnectionstatechange=()=>{p.st=pc.connectionState==='connected'?'live':pc.connectionState;whoList()};
  // the player with the smaller id calls, so two offers never cross
  if(ME<p.id)pc.createOffer().then(o=>pc.setLocalDescription(o)).then(()=>bc({t:'sig',to:p.id,sdp:pc.localDescription.toJSON()}))}
async function onSignal(m){const p=room.peers.get(m.from);if(!p||!p.pc)return;const pc=p.pc;
  try{if(m.sdp){await pc.setRemoteDescription(m.sdp);if(m.sdp.type==='offer'){await pc.setLocalDescription(await pc.createAnswer());bc({t:'sig',to:m.from,sdp:pc.localDescription.toJSON()})}}
    else if(m.ice)await pc.addIceCandidate(m.ice)}catch(e){}}
function dropPeer(id){const p=room&&room.peers.get(id);if(!p)return;try{p.pc&&p.pc.close();p.gain&&p.gain.disconnect();p.el&&(p.el.srcObject=null)}catch(e){}room.peers.delete(id)}

/* =====================================================================  save and send */
let song=null;
function drawSend(){
  const link=song?location.origin+location.pathname+'?song='+song.invite_code:'';
  body.innerHTML=song?`<div class="jam-row"><span class="jam-code">Song <b>${esc(song.title)}</b> · ${song.tempo} BPM</span><button type="button" data-j="copy" data-v="${esc(link)}">Copy link to send</button><button class="hot" type="button" data-j="back">Send my loops back</button></div>
    <div class="jam-who">${(song.loops||[]).map(l=>`<div class="jam-p"><span>Loop ${l.slot+1}: ${esc(l.player_name||'a player')}</span></div>`).join('')||'<p>No loops yet.</p>'}</div><p class="st" id="jamMsg">${esc(song.msg||'Add loops in empty slots, then send them back.')}</p>`
   :`<div class="jam-row"><input id="jamTitle" maxlength="80" placeholder="Song name" aria-label="Song name"><button class="hot" type="button" data-j="save">Save my loops and get a link</button></div>
     <p class="st" id="jamMsg">Saves the loops you’ve recorded, with the tempo, so another player can open the link, hear them, add their own and send it back.</p>`}
async function filled(){const out=[];for(let i=0;i<L.LOOPS.length;i++){if(!L.LOOPS[i].has)continue;const b=await L.getBuf(i);if(b&&!quiet(b))out.push([i,b])}return out}
async function upload(c,s,loops){for(const [i,b] of loops){const path=`${s.id}/${i}-${Date.now()}.wav`;
  const {error}=await c.storage.from('loops').upload(path,L.wavBlob(b),{contentType:'audio/wav'});if(error)throw error;
  const {error:e2}=await c.from('song_loops').insert({song_id:s.id,slot:i,player_name:acct.name,path});if(e2)throw e2}}
async function saveSong(){const c=await A.client();L.ensureCtx();
  const loops=await filled();if(!loops.length){say('Record at least one loop first.');return}say('Saving…');
  try{const {data:s,error}=await c.from('songs').insert({title:($('#jamTitle').value||'Untitled song').slice(0,80),tempo:+$('#bpm').value,beats_per_bar:+$('#bpb').value,loop_mode:$('#mode').value}).select().single();if(error)throw error;
    await c.from('song_members').insert({song_id:s.id,user_id:acct.user.id,display_name:acct.name});
    await upload(c,s,loops);song={...s,loops:loops.map(([i])=>({slot:i,player_name:acct.name})),msg:'Saved. Copy the link and send it to the next player.'};drawSend()}
  catch(e){say('Could not save: '+(e.message||e))}}
async function openSong(code){const c=await A.client();
  try{const {data:id,error}=await c.rpc('join_song',{code,name:acct.name});if(error)throw error;
    const {data:s}=await c.from('songs').select('*').eq('id',id).single();
    const {data:rows}=await c.from('song_loops').select('*').eq('song_id',id).order('created_at');
    const latest={};(rows||[]).forEach(r=>latest[r.slot]=r);
    $('#bpm').value=s.tempo;$('#bpb').value=s.beats_per_bar;if($('#mode'))$('#mode').value=s.loop_mode;L.ensureCtx();L.setTempo();
    song={...s,loops:Object.values(latest),msg:'Loading the loops…'};drawSend();
    for(const r of Object.values(latest)){const {data:blob,error:e2}=await c.storage.from('loops').download(r.path);if(!e2&&blob)await L.loadInto(r.slot,blob)}
    L.render();song.msg='Loaded. Record in the empty slots, then press “Send my loops back”.';drawSend()}
  catch(e){say('Could not open that song: '+(e.message||e))}}
async function sendBack(){const c=await A.client();const mine=(await filled()).filter(([i])=>!(song.loops||[]).some(l=>l.slot===i&&l.player_name!==acct.name));
  if(!mine.length){say('Record a loop in an empty slot first.');return}say('Sending…');
  try{await upload(c,song,mine);await c.from('songs').update({updated_at:new Date().toISOString()}).eq('id',song.id);
    mine.forEach(([i])=>{song.loops=(song.loops||[]).filter(l=>l.slot!==i).concat({slot:i,player_name:acct.name})});song.msg='Sent. Everyone with the link hears your loops next time they open it.';drawSend()}
  catch(e){say('Could not send: '+(e.message||e))}}
let songOpened=false;
A.onChange(s=>{if(!songOpened&&s.status==='in'&&qs.get('song')){songOpened=true;openSong(qs.get('song'))}});
A.onChange(s=>{acct=s;if(!room)draw();maybeAutoJoin()});
})();
