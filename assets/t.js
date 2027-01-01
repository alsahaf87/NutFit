/* NutFit — anonymous visit counter: no cookies, no IP, no user id */
(()=>{
if(/^(localhost|127\.)/.test(location.hostname)||navigator.webdriver)return;
try{if(localStorage.getItem('nf_own')==='1'||/(^|;\s*)nf_own=1/.test(document.cookie))return}catch(e){}
const D=new Date(Date.now()+3*36e5).toISOString().slice(0,10);
let u=1,n=0;try{if(localStorage.getItem('nf_t_day')===D)u=0;else localStorage.setItem('nf_t_day',D);if(!localStorage.getItem('nf_t_first')){n=1;localStorage.setItem('nf_t_first','1')}}catch(e){}
const dev=/iPad|Tablet/i.test(navigator.userAgent)?'t':(matchMedia('(max-width:820px)').matches?'m':'d');
let ref='';try{const r=document.referrer&&new URL(document.referrer);if(r&&r.host!==location.host)ref=r.host.replace(/^www\./,'')}catch(e){}
const q=new URLSearchParams(location.search);if(!ref&&q.get('utm_source'))ref=q.get('utm_source').slice(0,40);
const path=location.pathname.replace(/\.html$/,'').replace(/\/index$/,'/')||'/';
function send(e,x){try{const b=JSON.stringify(Object.assign({e,p:path,d:dev},x||{}));if(!(navigator.sendBeacon&&navigator.sendBeacon('/api/t',new Blob([b],{type:'text/plain'}))))fetch('/api/t',{method:'POST',body:b,keepalive:true})}catch(err){}}
window.NFT=send;
send('view',{u,n,r:ref});
document.addEventListener('click',e=>{const a=e.target.closest('a,[data-wa]');if(!a)return;const h=a.getAttribute('href')||'';
  if(/wa\.me|whatsapp/i.test(h))send('wa');else if(/\.pdf($|\?)/i.test(h))send('pdf')},true);
})();
