/* Strumprint Studio · pedals on the looper
   Plays the looper's input through a pedalboard (pedals.js) before it reaches the loops, so loops record
   the sound you hear. Pick the board you have on the Pedalboard page, one of your 8 saved boards, or a
   built-in patch. Apache License 2.0. */
(()=>{
const $=s=>document.querySelector(s),esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const L=window.SPLooper,SP=window.SPPedals,LIB=window.SP_PATCHES||[];if(!L||!SP)return;
let PFX='';try{const P=JSON.parse(localStorage.getItem('strumprint-profiles')||'null');if(P&&P.list&&P.list[P.current])PFX='sp:'+P.current+':'}catch(e){}
const get=(k,d)=>{try{const v=localStorage.getItem(PFX+k);return v?JSON.parse(v):d}catch(e){return d}};
const set=(k,v)=>{try{localStorage.setItem(PFX+k,JSON.stringify(v))}catch(e){}};

const card=document.createElement('section');card.className='card fxcard';card.id='fxcard';card.setAttribute('aria-label','Pedals on the looper');
card.innerHTML=`<h2>Pedals</h2>
<div class="fx-row"><label>Play through<select id="fxPick"></select></label>
 <label class="chk"><input id="fxHear" type="checkbox" checked> Hear yourself through the pedals</label>
 <a class="fx-edit" href="pedals.html">Edit boards on the Pedalboard →</a></div>
<div class="fx-chain" id="fxChain" aria-live="polite"></div>
<p class="st" id="fxMsg">Loops record what you hear, pedals included. Use headphones if you play into a microphone.</p>
<details class="fx-credits"><summary>Credits for these pedals</summary><div id="fxCred"></div></details>`;
const bar=document.querySelector('#banner')||document.querySelector('.bar');bar.insertAdjacentElement('afterend',card);

function options(){
  const slots=get('pedals-slots',[]),cur=get('pedals-board',null);
  let h='<option value="off">No pedals (dry)</option>';
  h+=`<option value="board"${cur&&cur.chain&&cur.chain.length?'':' disabled'}>Your current board${cur&&cur.name?': '+esc(cur.name):''}</option>`;
  h+='<optgroup label="Saved boards">'+Array.from({length:8},(_,i)=>slots[i]?`<option value="slot:${i}">${i+1}. ${esc(slots[i].name)}</option>`:`<option value="slot:${i}" disabled>${i+1}. (empty)</option>`).join('')+'</optgroup>';
  h+='<optgroup label="Patches">'+LIB.map((p,i)=>`<option value="patch:${i}">${esc(p.name)}</option>`).join('')+'</optgroup>';
  $('#fxPick').innerHTML=h;
  const want=get('looper-fx','off');$('#fxPick').value=[...$('#fxPick').options].some(o=>o.value===want&&!o.disabled)?want:'off'}
function patchFor(v){if(v==='board')return get('pedals-board',null);if(v.startsWith('slot:'))return get('pedals-slots',[])[+v.slice(5)]||null;if(v.startsWith('patch:'))return LIB[+v.slice(6)]||null;return null}

let board=null,ready=null;
async function engine(){L.ensureCtx();await L.loadNode();if(!ready)ready=SP.load(L.ctx).then(()=>{board=new SP.Board(L.ctx)});await ready}
async function apply(user){
  const v=$('#fxPick').value,p=patchFor(v);set('looper-fx',v);
  if(!p||v==='off'){if(board&&L.ctx){L.setFx(null);board.clear()}drawChain(null);return}
  try{await engine()}catch(e){$('#fxMsg').textContent='This browser could not start the pedals.';return}
  board.load(p);L.setFx(board);drawChain(p);
  if(user&&$('#fxHear').checked)L.hearInput(true)}
function drawChain(p){
  if(!p||!board||!board.pedals.length){$('#fxChain').innerHTML='<span class="fx-dry">Dry: your input goes straight to the loops.</span>';$('#fxCred').innerHTML='';return}
  $('#fxChain').innerHTML=board.pedals.map((x,i)=>{const d=SP.BY[x.id]||x.def;return`<button type="button" class="fx-ped${x.on?' on':''}" data-i="${i}" style="--pc:${d.col}" aria-pressed="${x.on}" title="${esc(d.kind)}: click to switch on or off">${esc(d.name)}</button>`}).join('<span class="fx-arrow">→</span>');
  const ids=[...new Set(board.pedals.flatMap(x=>(SP.BY[x.id]||x.def).src))];
  $('#fxCred').innerHTML='<dl>'+ids.map(id=>{const s=SP.SOURCES[id];if(!s)return'';const used=board.pedals.filter(x=>(SP.BY[x.id]||x.def).src.includes(id)).map(x=>(SP.BY[x.id]||x.def).name);
    return`<dt><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a> <small>${esc(s.who)} · License: ${esc(s.license)}</small></dt><dd>Used in ${esc(used.join(', '))}.</dd>`}).join('')+'</dl>'+
    `<p>${p.license?'Patch “'+esc(p.name)+'”: '+esc(p.license)+'. ':''}Every pedal is new code written for Strumprint from these openly published sources. <a href="pedals.html#credits">All pedal credits</a>.</p>`}
$('#fxChain').addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b||!board)return;const x=board.pedals[+b.dataset.i];x.toggle();b.classList.toggle('on',x.on);b.setAttribute('aria-pressed',x.on)});
$('#fxPick').addEventListener('change',()=>apply(true));
$('#fxHear').addEventListener('change',e=>L.hearInput(e.target.checked));
// boards can change on the Pedalboard page in another tab
addEventListener('storage',e=>{if(e.key&&e.key.startsWith(PFX+'pedals-')){const v=$('#fxPick').value;options();if($('#fxPick').value===v&&v!=='off'&&!v.startsWith('patch:'))apply(false)}});
addEventListener('focus',()=>{const v=$('#fxPick').value;options();$('#fxPick').value=v});
// for the looper's lanes: each loop can record through its own board
window.SPFx={optionsHTML:()=>[...$('#fxPick').options].filter(o=>!o.disabled&&o.value!=='off').map(o=>`<option value="${esc(o.value)}">${esc(o.textContent)}</option>`).join('')+'<option value="off">No pedals (dry)</option>',
  async choose(v){options();if(![...$('#fxPick').options].some(o=>o.value===v&&!o.disabled))return;$('#fxPick').value=v;await apply(false)}};
options();drawChain(null);
// a saved choice starts with the first click or key (browsers need one before audio can run)
if($('#fxPick').value!=='off'){$('#fxMsg').textContent='Your pedals switch on with your first click on the page.';
  const go=()=>{removeEventListener('pointerdown',go,true);removeEventListener('keydown',go,true);apply(false).then(()=>$('#fxMsg').textContent='Loops record what you hear, pedals included. Use headphones if you play into a microphone.')};
  addEventListener('pointerdown',go,true);addEventListener('keydown',go,true)}
})();
