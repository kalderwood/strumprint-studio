/* Strumprint Studio · accounts (optional)
   Sign in with an email link to keep a player's persona (preferences, taught notes, corrections, chords,
   patches, loop settings) on any computer, to share corrections with the public training library if they
   choose to, and to play together on the looper. Runs on Supabase (supabase-js, MIT licence) when config.js
   is filled in; without it, everything stays in the browser as before. Apache License 2.0. */
(()=>{
const $=s=>document.querySelector(s),esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const CFG=window.SP_CONFIG||{},TEST=window.SP_TEST_CLIENT||null;
const configured=!!(TEST||(CFG.supabaseUrl&&CFG.supabaseAnonKey));
const LIB='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
let sb=null,user=null,profile=null,status=configured?'starting':'off',note='',conflict=null,listeners=[],queue=[];

/* ---------- the local persona: every setting the studio, looper and pedals save for this player ---------- */
function localPlayer(){try{const P=JSON.parse(localStorage.getItem('strumprint-profiles')||'null');if(P&&P.list&&P.list[P.current])return{id:P.current,...P.list[P.current],P}}catch(e){}return{id:'p1',name:'Player 1',instrument:'guitar',P:null}}
const SKIP=/:(account-|training-sent)/;
function snapshot(){const me=localPlayer(),pre='sp:'+me.id+':',keys={};
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith(pre)&&!SKIP.test(k))keys[k.slice(pre.length)]=localStorage.getItem(k)}
  return{v:1,player:{name:me.name,instrument:me.instrument},keys}}
function hash(o){const s=JSON.stringify(o.keys)+JSON.stringify(o.player);let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(36)}
const syncKey=()=>'sp:'+localPlayer().id+':account-sync';
const getSync=()=>{try{return JSON.parse(localStorage.getItem(syncKey())||'{}')}catch(e){return{}}};
const setSync=o=>{try{localStorage.setItem(syncKey(),JSON.stringify(o))}catch(e){}};
function applySnapshot(d){const me=localPlayer(),pre='sp:'+me.id+':';
  for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k&&k.startsWith(pre)&&!SKIP.test(k))localStorage.removeItem(k)}
  for(const [k,v] of Object.entries(d.keys||{}))localStorage.setItem(pre+k,v);
  if(me.P&&d.player){me.P.list[me.id]={...me.P.list[me.id],...d.player};localStorage.setItem('strumprint-profiles',JSON.stringify(me.P))}}
const isEmpty=s=>Object.keys(s.keys).filter(k=>!/^(strumprint-hand|pedals-io|strumprint-loopmode)$/.test(k)).length===0;

/* ---------- connecting ---------- */
async function client(){
  if(TEST)return TEST;if(sb)return sb;
  const m=await import(LIB);sb=m.createClient(CFG.supabaseUrl,CFG.supabaseAnonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});return sb}
async function awake(){
  if(TEST)return true;
  try{const c=new AbortController(),t=setTimeout(()=>c.abort(),7000);const r=await fetch(CFG.supabaseUrl.replace(/\/$/,'')+'/auth/v1/health',{headers:{apikey:CFG.supabaseAnonKey},signal:c.signal});clearTimeout(t);return r.ok}catch(e){return false}}
async function start(){
  if(!configured){render();return}
  if(!(await awake())){status='asleep';render();emit();return}
  try{const c=await client();
    const {data}=await c.auth.getSession();await setUser(data&&data.session?data.session.user:null);
    c.auth.onAuthStateChange((ev,session)=>{const u=session?session.user:null;if((u&&u.id)!==(user&&user.id))setUser(u)})}
  catch(e){status='asleep';note='Could not reach the accounts server.';render();emit()}
}
async function setUser(u){
  user=u;profile=null;conflict=null;
  if(!u){status='out';render();emit();return}
  status='in';const c=await client();
  let {data:row,error}=await c.from('profiles').select('*').eq('id',u.id).maybeSingle();
  const me=localPlayer(),local=snapshot();
  if(!row&&!error){const now=new Date().toISOString();
    ({data:row}=await c.from('profiles').upsert({id:u.id,display_name:me.name,instrument:me.instrument,data:local,data_updated_at:now}).select().single());
    setSync({at:now,hash:hash(local),uid:u.id})}
  profile=row||{id:u.id,training_opt_in:false};
  // which copy of the persona wins: a fresh computer takes the account's; otherwise ask when both changed
  const remote=profile.data&&profile.data.keys?profile.data:null,sync=getSync();
  if(remote&&hash(remote)!==hash(local)){
    if(isEmpty(local)){applySnapshot(remote);setSync({at:profile.data_updated_at,hash:hash(remote),uid:u.id});note='Your account’s settings were loaded onto this computer. Reloading…';render();setTimeout(()=>location.reload(),900);return}
    if(sync.uid===u.id&&sync.hash===hash(local))conflict='pull';            // only the account changed since last sync
    else if(sync.uid===u.id&&remote&&sync.at&&profile.data_updated_at<=sync.at)conflict=null;  // only this computer changed: push below
    else conflict='ask'}
  if(!conflict)await push(true);
  else if(conflict==='pull'){applySnapshot(remote);setSync({at:profile.data_updated_at,hash:hash(remote),uid:u.id});note='Loaded the newer settings from your account. Reloading…';render();setTimeout(()=>location.reload(),900);return}
  render();emit();
  if(!profile.training_answered_at){note='';openPanel('consent')}
}
async function push(force){
  if(status!=='in'||!user||conflict)return;
  const s=snapshot(),h=hash(s),sync=getSync();if(!force&&sync.hash===h&&sync.uid===user.id)return;
  const c=await client(),now=new Date().toISOString(),me=localPlayer();
  const {error}=await c.from('profiles').update({data:s,data_updated_at:now,display_name:me.name,instrument:me.instrument}).eq('id',user.id);
  if(!error){setSync({at:now,hash:h,uid:user.id});note='Saved to your account '+new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})+'.';collectTraining(s);render()}
  else{note='Could not save to your account just now; it will try again.';render()}
}
setInterval(()=>{if(status==='in'&&!document.hidden)push(false)},20000);
addEventListener('visibilitychange',()=>{if(document.hidden)push(false)});

/* ---------- the shared library: only for players who said yes ---------- */
const sentKey=()=>'sp:'+localPlayer().id+':training-sent';
function collectTraining(s){
  if(!profile||!profile.training_opt_in)return;
  let sent={};try{sent=JSON.parse(localStorage.getItem(sentKey())||'{}')}catch(e){}
  const me=localPlayer(),rows=[];let learn={};try{learn=JSON.parse(s.keys['strumprint-learn']||'{}')}catch(e){}
  const settings=(()=>{try{return JSON.parse(s.keys['strumprint3']||'{}')}catch(e){return{}}})();
  const ctx={instrument:me.instrument,tuning:settings.tun||null,capo:+settings.capo||0};
  const fixes=learn.fixes||[];for(let i=sent.fixes||0;i<fixes.length;i++)rows.push({kind:'fix',instrument:me.instrument,payload:{...ctx,fix:fixes[i]}});
  const centers=learn.centers||{},sc=sent.centers||{};for(const k in centers)if(sc[k]!==centers[k])rows.push({kind:'taught',instrument:me.instrument,payload:{...ctx,midi:+k,center:centers[k]}});
  const pos=learn.pos||{},ph=JSON.stringify(pos);if(ph!==sent.posHash&&Object.keys(pos).length)rows.push({kind:'position',instrument:me.instrument,payload:{...ctx,positions:pos}});
  let chords=[];try{chords=JSON.parse(s.keys['chords']||'[]')}catch(e){}
  for(let i=sent.chords||0;i<chords.length;i++)rows.push({kind:'chord',instrument:me.instrument,payload:{...ctx,chord:chords[i]}});
  rows.push(...queue.splice(0));
  if(!rows.length)return;
  client().then(c=>c.from('training_samples').insert(rows.slice(0,500))).then(({error})=>{if(!error){
    try{localStorage.setItem(sentKey(),JSON.stringify({fixes:fixes.length,centers,posHash:ph,chords:chords.length}))}catch(e){}}});
}
function share(kind,payload){if(status==='in'&&profile&&profile.training_opt_in&&queue.length<400)queue.push({kind,instrument:localPlayer().instrument,payload})}
setInterval(()=>{if(queue.length&&status==='in')collectTraining(snapshot())},30000);

/* ---------- the panel ---------- */
const nav=$('nav[aria-label=Pages]');
const link=document.createElement('a');link.href='#account';link.className='acct-link';link.textContent='Sign in';
link.addEventListener('click',e=>{e.preventDefault();openPanel()});
if(nav)nav.append(link);
const dlg=document.createElement('dialog');dlg.className='acct';dlg.id='acctDlg';dlg.setAttribute('aria-label','Your account');document.body.append(dlg);
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
let view=null;
function openPanel(v){view=v||null;render();if(!dlg.open){try{dlg.showModal()}catch(e){dlg.setAttribute('open','')}}}
const FOOT='<p class="acct-fine">Accounts run on <a href="https://supabase.com" target="_blank" rel="noopener">Supabase</a> with the open-source <a href="https://github.com/supabase/supabase-js" target="_blank" rel="noopener">supabase-js</a> library (MIT licence). <a href="docs/supabase-setup.md">How it works and what is stored</a>.</p>';
function render(){
  link.textContent=status==='in'?(profile&&profile.display_name||'My account'):'Sign in';
  link.classList.toggle('in',status==='in');
  let h='<button class="acct-x" type="button" aria-label="Close">✕</button>';
  if(view==='consent'&&status==='in'){
    h+=`<h2>Help build the library</h2>
      <p class="acct-big">Strumprint learns from players. Every note you correct, every fret you teach, every chord shape you save and every finger position the camera confirms is a lesson the note detector can learn from.</p>
      <p>Shared together, those lessons become a public library that everyone builds on. <b>That is what Strumprint is all about, and it can’t really get better without players like you.</b></p>
      <div class="acct-box"><b>What’s shared:</b> notes you corrected and what they really were, fret and string positions, chord shapes, and your instrument and tuning.<br>
      <b>Never shared:</b> audio, camera video, your email or your name.<br>
      <b>Licence:</b> public domain (CC0), so anyone can use it to build better tools. A copy is saved to the project’s GitHub once a month so the library is never lost.<br>You can stop sharing, or delete what you’ve shared, at any time in this panel. Deleted samples leave the next monthly copy; earlier copies stay in the project’s history.</div>
      <div class="acct-row"><button class="hot" data-a="yes" type="button">Yes, add my playing to the library</button><button data-a="no" type="button" class="acct-quiet">Not now</button></div>`;
  }else if(status==='off'){
    h+=`<h2>Accounts aren’t switched on here yet</h2><p>Everything you play, teach and save is kept in this browser on this computer, so nothing is lost.</p>
      <p>Whoever runs this copy of Strumprint can switch on accounts and playing together with a free Supabase project; see <a href="docs/supabase-setup.md">the set-up guide</a>.</p>`;
  }else if(status==='asleep'||status==='starting'){
    h+=status==='starting'?'<h2>Connecting…</h2>':`<h2>The accounts server is asleep</h2>
      <p>This copy of Strumprint uses a free Supabase project, which goes to sleep after about a week without use. <b>Nothing is lost</b>: accounts, songs and the library are kept safe while it sleeps.</p>
      <p>You can keep playing: everything still saves in this browser. Signing in, syncing and playing together come back as soon as the owner wakes it from the Supabase dashboard (<b>Restore project</b>, a few minutes).</p>
      <p class="acct-fine">If you have no internet connection right now, that shows up here too.</p>`;
  }else if(status==='out'){
    h+=`<h2>Sign in</h2><p>Keep your settings, taught notes, chords and patches on any computer, help build the shared library, and play together on the looper.</p>
      <form class="acct-form"><label>Email<input type="email" name="email" required autocomplete="email" placeholder="you@example.com"></label><button class="hot" type="submit">Email me a sign-in link</button></form>
      <p class="acct-fine">No password: we email you a link that signs you in. Without an account everything still works and stays in this browser.</p>`;
  }else{
    const me=localPlayer(),opt=profile&&profile.training_opt_in;
    h+=`<h2>${esc(profile&&profile.display_name||me.name)}</h2><p class="acct-fine">${esc(user&&user.email)}</p>
      ${conflict==='ask'?`<div class="acct-box warn"><b>This computer and your account have different settings for ${esc(me.name)}.</b> Which should win?
        <div class="acct-row"><button class="hot" data-a="pull" type="button">Use my account’s</button><button data-a="keep" type="button">Keep this computer’s</button></div></div>`:''}
      <div class="acct-box"><b>Your persona</b> (${esc(me.name)}, ${esc(me.instrument)}): preferences, taught notes, corrections, chords, patches and loop settings save to your account by themselves.
        <div class="acct-row"><button data-a="save" type="button">Save now</button><button data-a="load" type="button">Load from my account</button></div></div>
      <div class="acct-box"><label class="acct-toggle"><input type="checkbox" data-a="train" ${opt?'checked':''}> <span><b>Add my playing to the shared library</b><br>Corrections, positions and chord shapes, public domain. This is what makes Strumprint better for everyone. Never audio, video, email or name.</span></label>
        <div class="acct-row"><button data-a="unshare" type="button" class="acct-quiet">Delete what I’ve shared</button></div></div>
      <div class="acct-row"><button data-a="export" type="button">Download my data</button><button data-a="out" type="button">Sign out</button><button data-a="del" type="button" class="acct-quiet">Delete my account</button></div>`;
  }
  if(note)h+=`<p class="acct-note" role="status">${esc(note)}</p>`;
  h+=FOOT;dlg.innerHTML=h;
  dlg.querySelector('.acct-x').onclick=()=>dlg.close();
  const f=dlg.querySelector('.acct-form');
  if(f)f.onsubmit=async e=>{e.preventDefault();const email=f.email.value.trim();note='Sending…';render();
    try{const c=await client();const {error}=await c.auth.signInWithOtp({email,options:{emailRedirectTo:location.href.split('#')[0]}});
      note=error?('Could not send the link: '+error.message):'Check your email for a sign-in link from Strumprint, then open it on this computer.'}catch(err){note='Could not reach the accounts server.'}render()};
}
dlg.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b||b.tagName==='INPUT'&&e.type==='click'&&b.dataset.a==='train'){if(b&&b.dataset.a==='train')await setTraining(b.checked);return}
  const a=b.dataset.a,c=await client();
  if(a==='yes'||a==='no'){await setTraining(a==='yes');view=null;note=a==='yes'?'Thank you! Your corrections and chord shapes will help everyone.':'No problem. You can change this any time here.';render()}
  else if(a==='save'){await push(true)}
  else if(a==='load'||a==='pull'){const {data}=await c.from('profiles').select('data,data_updated_at').eq('id',user.id).maybeSingle();if(data&&data.data&&data.data.keys){applySnapshot(data.data);setSync({at:data.data_updated_at,hash:hash(data.data),uid:user.id});note='Loaded from your account. Reloading…';render();setTimeout(()=>location.reload(),700)}}
  else if(a==='keep'){conflict=null;await push(true)}
  else if(a==='unshare'){if(confirm('Delete every correction, position and chord shape you have shared with the library? They will also leave the next monthly copy on GitHub; earlier monthly copies stay in the project history (they never include your name, email or account).')){const {error}=await c.from('training_samples').delete().eq('user_id',user.id);note=error?'Could not delete just now.':'Your shared data was deleted.';try{localStorage.removeItem(sentKey())}catch(e){}render()}}
  else if(a==='export'){const {data:p}=await c.from('profiles').select('*').eq('id',user.id).maybeSingle();const {data:t}=await c.from('training_samples').select('*').eq('user_id',user.id);
    const blob=new Blob([JSON.stringify({account:{email:user.email,id:user.id},profile:p,shared:t||[]},null,1)],{type:'application/json'}),u=document.createElement('a');u.href=URL.createObjectURL(blob);u.download='strumprint-my-data.json';document.body.append(u);u.click();u.remove()}
  else if(a==='out'){await c.auth.signOut();note='Signed out. Your settings stay in this browser.';setUser(null)}
  else if(a==='del'){if(confirm('Delete your account for good? This removes your saved persona, everything you shared, and songs you own. What is saved in this browser stays.')){const {error}=await c.rpc('delete_my_account');if(!error){await c.auth.signOut();note='Your account was deleted.';setUser(null)}else{note='Could not delete the account: '+error.message;render()}}}
});
dlg.addEventListener('change',async e=>{if(e.target.dataset&&e.target.dataset.a==='train')await setTraining(e.target.checked)});
async function setTraining(on){const c=await client(),now=new Date().toISOString();
  const {data}=await c.from('profiles').update({training_opt_in:!!on,training_answered_at:now}).eq('id',user.id).select().single();
  if(data)profile=data;else profile={...profile,training_opt_in:!!on,training_answered_at:now};
  if(on)collectTraining(snapshot());render();emit()}

function emit(){listeners.forEach(f=>{try{f(api.state())}catch(e){}})}
const api={get configured(){return configured},state:()=>({status,user,profile,name:profile&&profile.display_name||localPlayer().name}),client,onChange(f){listeners.push(f);f(api.state())},open:openPanel,share,push};
window.SPAccount=api;
render();start();
})();
