/* NutFit — exercises hub: programs routing, library filters, exercise dialog */
{
const $=id=>document.getElementById(id);
const E=window.EXD||{},M=window.MUS||{};
const PL={g:'🏋️ جيم',d:'دمبلز',b:'🏠 وزن الجسم'};
/* ---- routing ---- */
const views=[...document.querySelectorAll('.pview')];
function route(){
  const h=location.hash.slice(1),v=views.find(x=>x.id===h);
  $('pwrap').hidden=!v;['exhead','programs','trend'].forEach(i=>$(i).hidden=!!v);
  views.forEach(x=>x.hidden=x!==v);
  if(v){window.scrollTo(0,0);requestAnimationFrame(()=>window.scrollTo(0,0));setTimeout(()=>window.scrollTo(0,0),60)}
  document.querySelectorAll('.extabs a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+(h==='library'||h==='trend'?h:'programs')));
}
addEventListener('hashchange',route);route();
/* ---- program filter ---- */
document.querySelectorAll('.pfil button').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('.pfil button').forEach(x=>x.setAttribute('aria-pressed',x===b));
  document.querySelectorAll('.pcard').forEach(c=>c.hidden=!!b.dataset.f&&c.dataset.place!==b.dataset.f);
}));
/* ---- library filter ---- */
const st={m:'',p:'',q:''};
function filt(){let n=0;const q=st.q.trim().toLowerCase();
  document.querySelectorAll('.xcard').forEach(c=>{const ok=(!st.m||c.dataset.m===st.m||(st.m==='cp'&&c.dataset.cp))&&(!st.p||c.dataset.p.includes(st.p))&&(!q||c.dataset.s.toLowerCase().includes(q)||c.textContent.toLowerCase().includes(q));c.hidden=!ok;if(ok)n++});
  $('xe').hidden=n>0}
[['xm','m'],['xpl','p']].forEach(([id,k])=>$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;st[k]=b.dataset[k];$(id).querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));filt()}));
$('xq').addEventListener('input',e=>{st.q=e.target.value;filt()});
function pickM(m){st.m=m;$('xm').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.m===m));filt();if(location.hash){history.replaceState(null,'',location.pathname);route()}$('library').scrollIntoView({behavior:'smooth',block:'start'})}
document.querySelectorAll('[data-cpf]').forEach(b=>b.addEventListener('click',()=>pickM('cp')));
document.querySelectorAll('[data-fmf]').forEach(b=>b.addEventListener('click',()=>pickM('forearms')));
/* ---- trend filter ---- */
let tall=false,tsel='';const LIM=matchMedia('(max-width:600px)').matches?6:12;
function tshow(){let n=0,tot=0;document.querySelectorAll('.tcard').forEach(c=>{const ok=!tsel||c.dataset.t===tsel;if(ok)tot++;c.hidden=!ok||(!tall&&!tsel&&n>=LIM);if(ok&&!c.hidden)n++});$('tmore').hidden=tall||!!tsel||tot<=LIM}
$('tch').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$('tch').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));tsel=b.dataset.t;tshow()});
$('tmore').addEventListener('click',()=>{tall=true;tshow()});tshow();
/* ---- exercise dialog ---- */
const d=$('xd');
function camKey(k){const R=window.NFREP;if(!R)return null;const hit=Object.entries(R.EXS).find(([key,x])=>x.img===k);return hit?hit[0]:null}
function open(k){const e=E[k];if(!e)return;
  const yt=e.yt?'https://www.youtube.com/watch?v='+e.yt:e.v?'https://www.youtube.com/watch?v='+e.v:'https://www.youtube.com/results?search_query='+encodeURIComponent(e.en+' exercise proper form');
  const TG={sci:'🔬 مدعوم بالدراسات',viral:'🔥 ترند على الريلز',new:'✨ جديد وغريب',hyrox:'🏁 ترند Hyrox',home:'⚡ سريع وفي أي مكان'};
  const pics=e.yt?`<a class="tvid big" href="${yt}" target="_blank" rel="noopener"><img src="assets/ex/${k}-yt.webp" alt="${e.n}"><i class="tplay" aria-hidden="true"></i><small>▶ اضغط وشوف الحركة فيديو</small></a>`:e.ni?`<a class="tph big" href="${yt}" target="_blank" rel="noopener"><b>${e.ic}</b><small>▶ اضغط وشوف الحركة فيديو</small></a>`:`<div class="xdimg"><span class="ani big"><img src="assets/ex/${k}-0.webp" alt="${e.n} — البداية"><img src="assets/ex/${k}-1.webp" alt="${e.n} — النهاية"></span></div>
  <div class="xdframes"><figure><img src="assets/ex/${k}-0.webp" alt=""><figcaption>البداية</figcaption></figure><figure><img src="assets/ex/${k}-1.webp" alt=""><figcaption>النهاية</figcaption></figure></div>`;
  $('xdb').innerHTML=pics+(e.w?`<div class="xwhy"><em class="ttag ${e.t}">${TG[e.t]}</em><p>${e.w}</p></div>`:'')+`
  <h2 id="xdt">${e.n}</h2><p class="xden" dir="ltr">${e.en}</p>
  <div class="pchips"><span>💪 ${M[e.m]}</span>${[...e.p].map(c=>`<span>${PL[c]}</span>`).join('')}</div>
  <h3>طريقة الأداء</h3><ol class="cues">${e.c.map(c=>`<li>${c}</li>`).join('')}</ol>
  <div class="mist"><b>⚠️ الغلط الشائع:</b> ${e.x}</div>
  ${camKey(k)?`<a class="btn xcam" href="reps.html?ex=${camKey(k)}">📷 جرّبها بعدّاد الكاميرا: يعدّ ويراجع أداءك ←</a>`:''}
  <a class="btn ghost yt" href="${yt}" target="_blank" rel="noopener">${e.yt||e.v?'▶ شوف فيديو الأداء الصحيح على يوتيوب':'▶ شوف فيديوهات للحركة على يوتيوب'}</a>`;
  try{d.showModal()}catch(_){d.setAttribute('open','')}
}
document.addEventListener('click',e=>{const t=e.target.closest('.xcard,.how,.pimg,.tcard');if(!t)return;const k=t.dataset.k||t.closest('[data-k]').dataset.k;open(k)});
const close=()=>{try{d.close()}catch(_){d.removeAttribute('open')}};
d.querySelector('.xdx').addEventListener('click',close);d.addEventListener('click',e=>{if(e.target===d)close()});
}
