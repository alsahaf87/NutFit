/* NutFit — lifting log with progression suggestions */
{
const D=window.NFD,C=window.NFLIFTCORE,$=id=>document.getElementById(id),A=D.A;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const EX0=window.EXD||{},OK=window.NFEXOK||Object.keys(EX0),EX=Object.fromEntries(Object.entries(EX0).filter(([k])=>OK.includes(k)));
const MUS={chest:'صدر',back:'ضهر',shoulders:'أكتاف',arms:'دراعات',legs:'رجل',glutes:'مؤخرة',core:'بطن'};
const LIST=Object.entries(EX).filter(([k,e])=>e.m&&e.m!=='cardio').map(([k,e])=>({id:k,n:e.n,m:e.m,db:/d/.test(e.p||''),bw:(e.p||'')==='b',lower:e.m==='legs'||e.m==='glutes'}));
const byId=id=>LIST.find(x=>x.id===id)||{id,n:id,m:'',lower:false};
const RANGES={str:[4,6,'قوة'],mid:[6,10,'قوة وعضل'],hyp:[8,12,'بناء عضل'],end:[12,15,'تحمّل']};
let L=D.lifts();L.cfg=L.cfg||{};
const cfgOf=id=>{const x=byId(id),c=L.cfg[id]||{};const r=RANGES[c.rg||'hyp'];return {lo:r[0],hi:r[1],rg:c.rg||'hyp',lower:x.lower,step:x.db?(c.step||2):2.5}};
const hist=id=>L.sessions.filter(s=>s.ex.some(e=>e.id===id)).map(s=>s.ex.find(e=>e.id===id).sets.filter(x=>+x.r>0));

/* ---------- current workout (draft persists) ---------- */
let W=D.get('nf_lift_draft',null)||{t:Date.now(),ex:[]};
const saveDraft=()=>D.set('nf_lift_draft',W);
function render(){
  $('lfEmpty').hidden=W.ex.length>0;$('lfFinish').hidden=!W.ex.length;
  $('lfList').innerHTML=W.ex.map((e,ei)=>{const x=byId(e.id),cfg=cfgOf(e.id),sg=C.suggest(hist(e.id),cfg),H=hist(e.id),last=H[H.length-1];
    return `<article class="lfex" data-ei="${ei}">
    <header>${EX[e.id]?`<span class="ani sm"><img src="assets/ex/${e.id}-0.webp" alt="" loading="lazy"><img src="assets/ex/${e.id}-1.webp" alt="" loading="lazy"></span>`:''}<div><h3>${esc(x.n)}</h3><small>${MUS[x.m]||''} · ${RANGES[cfg.rg][2]} (${A(cfg.lo)}–${A(cfg.hi)} عدة)</small></div><button type="button" class="lfx" data-act="rm" aria-label="شيل التمرين">✕</button></header>
    <div class="lfsg lfk-${sg.kind}">💡 ${esc(sg.msg)}${last?`<small>المرة اللي فاتت: ${last.map(s=>A(s.w,s.w%1?1:0)+'×'+A(s.r)).join(' · ')}</small>`:''}</div>
    <table class="lfsets"><thead><tr><th>#</th><th>الوزن (كجم)</th><th>العدات</th><th></th></tr></thead><tbody>
    ${e.sets.map((s,si)=>`<tr class="${s.ok?'ok':''}"><td>${A(si+1)}</td><td><input inputmode="decimal" data-k="w" data-si="${si}" value="${s.w===''?'':s.w}" placeholder="${sg.w!=null?sg.w:''}" aria-label="الوزن"></td><td><input inputmode="numeric" data-k="r" data-si="${si}" value="${s.r===''?'':s.r}" placeholder="${A(cfg.lo)}–${A(cfg.hi)}" aria-label="العدات"></td><td><button type="button" class="lfok" data-act="ok" data-si="${si}" aria-label="خلّصت المجموعة">✓</button></td></tr>`).join('')}
    </tbody></table>
    <div class="lfrow"><button type="button" class="btn ghost" data-act="add">➕ مجموعة</button><select data-act="rg" aria-label="نطاق العدات">${Object.entries(RANGES).map(([k,v])=>`<option value="${k}"${k===cfg.rg?' selected':''}>${v[2]} ${A(v[0])}–${A(v[1])}</option>`).join('')}</select></div>
    </article>`}).join('');
  stats();
}
function addEx(id){if(W.ex.some(e=>e.id===id))return;const sg=C.suggest(hist(id),cfgOf(id));const w=sg.w!=null?sg.w:'';W.ex.push({id,sets:[{w,r:''},{w,r:''},{w,r:''}]});saveDraft();render();closePick()}
$('lfList').addEventListener('input',e=>{const i=e.target.closest('input');if(!i)return;const ei=+i.closest('.lfex').dataset.ei,si=+i.dataset.si;let v=D.num(i.value);W.ex[ei].sets[si][i.dataset.k]=isNaN(v)?'':v;saveDraft()});
$('lfList').addEventListener('change',e=>{const s=e.target.closest('select[data-act=rg]');if(!s)return;const id=W.ex[+s.closest('.lfex').dataset.ei].id;L.cfg[id]=Object.assign(L.cfg[id]||{},{rg:s.value});D.saveLifts(L);render()});
$('lfList').addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||b.tagName==='SELECT')return;const ei=+b.closest('.lfex').dataset.ei,ex=W.ex[ei];
  if(b.dataset.act==='rm'){W.ex.splice(ei,1)}
  else if(b.dataset.act==='add'){const l=ex.sets[ex.sets.length-1]||{w:'',r:''};ex.sets.push({w:l.w,r:''})}
  else if(b.dataset.act==='ok'){const s=ex.sets[+b.dataset.si];if(!(+s.r>0)){b.closest('tr').querySelector('[data-k=r]').focus();return}s.ok=!s.ok;if(s.ok)rest()}
  saveDraft();render()});
/* rest timer */
let rt=null;function rest(){const sec=+($('lfRest').value)||90;let left=sec;$('lfTimer').hidden=false;clearInterval(rt);const tick=()=>{$('lfTimerN').textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');if(left<=0){clearInterval(rt);$('lfTimerN').textContent='يلا! 💪';try{navigator.vibrate&&navigator.vibrate([150,80,150])}catch(e){}beep();setTimeout(()=>$('lfTimer').hidden=true,4000)}left--};tick();rt=setInterval(tick,1000)}
$('lfTimerX').addEventListener('click',()=>{clearInterval(rt);$('lfTimer').hidden=true});
function beep(){try{const ac=new (window.AudioContext||window.webkitAudioContext)(),o=ac.createOscillator(),g=ac.createGain();o.frequency.value=880;o.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(.3,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.4);o.start();o.stop(ac.currentTime+.4)}catch(e){}}
$('lfFinish').addEventListener('click',()=>{
  const ex=W.ex.map(e=>({id:e.id,n:byId(e.id).n,sets:e.sets.filter(s=>+s.r>0).map(s=>({w:+s.w||0,r:+s.r}))})).filter(e=>e.sets.length);
  if(!ex.length){$('lfMsg').textContent='سجّل العدات في مجموعة واحدة على الأقل.';return}
  const prs=[];ex.forEach(e=>{const prev=Math.max(0,...hist(e.id).map(C.best));const now=C.best(e.sets);if(prev>0&&now>prev+0.01)prs.push(e.n)});
  L.sessions.push({t:Date.now(),ex});D.saveLifts(L);W={t:Date.now(),ex:[]};saveDraft();try{window.NFJ&&NFJ.award('lift')}catch(err){}
  $('lfMsg').innerHTML='✅ اتسجّل التمرين.'+(prs.length?` 🏆 رقم قياسي جديد في: <b>${prs.map(esc).join('، ')}</b>`:'');render();window.scrollTo({top:$('lfHist').offsetTop-80,behavior:'smooth'})});

/* ---------- exercise picker ---------- */
let mf='';
function openPick(){$('lfPick').hidden=false;document.body.style.overflow='hidden';$('lfQ').value='';pickRender();setTimeout(()=>$('lfQ').focus(),50)}
function closePick(){$('lfPick').hidden=true;document.body.style.overflow=''}
function pickRender(){const q=$('lfQ').value.trim();const rows=LIST.filter(x=>(!mf||x.m===mf)&&(!q||x.n.includes(q)));
  $('lfPm').innerHTML=[['','الكل']].concat(Object.entries(MUS)).map(([k,v])=>`<button type="button" data-m="${k}" aria-pressed="${k===mf}">${v}</button>`).join('');
  $('lfPl').innerHTML=rows.map(x=>`<button type="button" class="lfpi" data-id="${x.id}"><span class="ani sm"><img src="assets/ex/${x.id}-0.webp" alt="" loading="lazy"><img src="assets/ex/${x.id}-1.webp" alt="" loading="lazy"></span><b>${esc(x.n)}</b><small>${MUS[x.m]||''}</small></button>`).join('')}
$('lfAdd').addEventListener('click',openPick);$('lfAdd2').addEventListener('click',openPick);
$('lfPx').addEventListener('click',closePick);$('lfPick').addEventListener('click',e=>{if(e.target.id==='lfPick')closePick()});
$('lfQ').addEventListener('input',pickRender);
$('lfPm').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;mf=b.dataset.m;pickRender()});
$('lfPl').addEventListener('click',e=>{const b=e.target.closest('.lfpi');if(b)addEx(b.dataset.id)});

/* ---------- history & stats ---------- */
function spark(vals){if(vals.length<2)return '';const mx=Math.max(...vals),mn=Math.min(...vals),W=120,H=34,r=mx-mn||1;
  return `<svg class="lfsp" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${vals.map((v,i)=>(i/(vals.length-1)*(W-4)+2).toFixed(1)+','+(H-2-(v-mn)/r*(H-4)).toFixed(1)).join(' ')}"/></svg>`}
function stats(){
  // weekly sets per muscle (last 7 days) — ~10+ sets/week per muscle is associated with more growth (Schoenfeld 2017)
  const wk=Date.now()-7*864e5,cnt={};L.sessions.filter(s=>s.t>=wk).forEach(s=>s.ex.forEach(e=>{const m=byId(e.id).m;if(m)cnt[m]=(cnt[m]||0)+e.sets.length}));
  $('lfVol').innerHTML=Object.entries(MUS).map(([k,v])=>{const n=cnt[k]||0,p=Math.min(100,n/20*100);return `<div class="${n>=10?'ok':n?'mid':''}"><b>${v}</b><span class="lfvb"><i style="width:${p}%"></i><em style="right:50%"></em></span><small>${A(n)} ${n===1?'مجموعة':n===2?'مجموعتين':'مجموعات'} الأسبوع ده</small></div>`}).join('');
  const ids=[...new Set(L.sessions.flatMap(s=>s.ex.map(e=>e.id)))];
  $('lfHist').innerHTML=ids.length?ids.map(id=>{const H=hist(id),bs=H.map(C.best).filter(x=>x>0),pr=Math.max(0,...bs),last=H[H.length-1]||[];
    return `<div class="lfh"><div><b>${esc(byId(id).n)}</b><small>${A(H.length)} مرة · آخر مرة: ${last.map(s=>A(s.w,s.w%1?1:0)+'×'+A(s.r)).join(' · ')}</small></div>${spark(bs)}<span class="lfpr">${pr?'🏆 '+A(Math.round(pr))+' كجم<small>أقصى وزن لعدة واحدة (تقديري)</small>':'وزن الجسم'}</span></div>`}).join('')
   :'<p class="dempty">لسه مفيش تمارين متسجّلة.</p>';
  $('lfCount').textContent=A(L.sessions.length);
}
render();
window.NFLIFT={render,addEx};
}
