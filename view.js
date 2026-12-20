/* Strumprint Studio · Desktop | Mobile view switch
   Loaded in each page's <head> so the choice applies before anything is drawn.
   - Desktop on a phone: the page is laid out 1280px wide and zoomed to fit, like "request desktop site".
   - Mobile on a computer: the page opens inside a phone-sized frame (phone.html).
   The choice is remembered in this browser. Apache License 2.0. */
(()=>{
const K='strumprint-view';
let pref='auto';try{pref=localStorage.getItem(K)||'auto'}catch(e){}
const small=Math.min(screen.width,screen.height)<700&&Math.max(screen.width,screen.height)<1100;   // a phone, or a small tablet held either way
let framed=false;try{framed=window.self!==window.top&&/phone\.html$/.test(window.top.location.pathname)}catch(e){}
const here=()=>(location.pathname.split('/').pop()||'index.html')+location.search+location.hash;

if(pref==='desktop'&&small){
  const m=document.querySelector('meta[name=viewport]');if(m)m.setAttribute('content','width=1280');
}
if(pref==='mobile'&&!small&&!framed){
  location.replace('phone.html?p='+encodeURIComponent(here()));
}
window.SPView={
  pref,framed,
  current:()=>framed||(small&&pref!=='desktop')?'mobile':'desktop',
  set(v){try{localStorage.setItem(K,v)}catch(e){}
    if(v==='desktop'){if(framed){try{window.top.location.href=here()}catch(e){location.href=here()}}else location.reload()}
    else if(v==='mobile'){if(!framed){if(small)location.reload();else location.href='phone.html?p='+encodeURIComponent(here())}}}
};
})();
