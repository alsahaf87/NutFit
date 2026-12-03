/* NutFit — «صوّر تحاليلك»: read a lab report photo, review values, interpret with reference ranges, food plan, history & trends.
   Everything is stored on the device (localStorage nf_labs). The photo is sent once to /api/labs for reading and is not stored. */
(function(){
'use strict';
const L=window.NFLAB,$=id=>document.getElementById(id),A=(v,d=0)=>Number(v).toLocaleString('ar-EG',{minimumFractionDigits:0,maximumFractionDigits:d});
const KEY='nf_labs',get=()=>{try{return JSON.parse(localStorage.getItem(KEY))||[]}catch(e){return[]}},put=a=>{try{localStorage.setItem(KEY,JSON.stringify(a.slice(-30)))}catch(e){}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const today=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const fmtD=d=>{try{return new Date(d+'T12:00:00').toLocaleDateString('ar-EG',{day:'numeric',month:'long',year:'numeric'})}catch(e){return d}};
let sex='m',read={};
try{const p=JSON.parse(localStorage.getItem('nut-calc')||'null');if(p&&p.sex)sex=p.sex}catch(e){}
const LV=['ok','warn','bad'],LVN=['طبيعي','محتاج انتباه','راجع دكتور'];

/* ---------- form ---------- */
function buildForm(){
  $('lbRows').innerHTML=L.M.map(m=>`<div class="lbrow" data-k="${m.k}"><label for="lv_${m.k}"><b>${m.n}</b><small dir="ltr">${m.en}</small></label>
  <input id="lv_${m.k}" inputmode="decimal" autocomplete="off" placeholder="—" aria-label="${m.n}">
  <select id="lu_${m.k}" aria-label="وحدة ${m.n}">${m.u.map(u=>`<option value="${u[0]}">${u[1]}</option>`).join('')}</select><i class="lbchk" aria-hidden="true"></i></div>`).join('');
  $('lbMeds').innerHTML=L.MEDS.map(([id,t])=>`<label class="dmchk"><input type="checkbox" value="${id}"> ${t}</label>`).join('');
  $('lbDate').value=today();$('lbDate').max=today();setSex(sex);
  $('lbRows').addEventListener('input',e=>{const r=e.target.closest('.lbrow');if(r){r.classList.remove('rd');validate(r)}});
  $('lbRows').addEventListener('change',e=>{const r=e.target.closest('.lbrow');if(r)validate(r)});
}
function setSex(s){sex=s;$('lbSex').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===s)))}
function validate(r){const k=r.dataset.k,v=$('lv_'+k).value.trim();r.classList.remove('bad','ok');if(!v){r.title='';return true}
  const s=L.toStd(k,v,$('lu_'+k).value);if(!L.inRange(k,s)){r.classList.add('bad');r.title='الرقم ده مش منطقي للوحدة دي. راجع الرقم أو غيّر الوحدة.';return false}r.classList.add('ok');r.title='';return true}
function values(){const v={};L.M.forEach(m=>{const x=$('lv_'+m.k).value.trim();if(!x)return;const s=L.toStd(m.k,x,$('lu_'+m.k).value);if(L.inRange(m.k,s))v[m.k]=s});return v}
function meds(){return[...$('lbMeds').querySelectorAll('input:checked')].map(i=>i.value)}
function fill(res){read={};const t=res.tests||{};let n=0;
  L.M.forEach(m=>{const r=document.querySelector(`.lbrow[data-k="${m.k}"]`);r.classList.remove('rd');if(!t[m.k])return;
    const u=L.unitOf(m,t[m.k].u,t[m.k].v);$('lv_'+m.k).value=String(t[m.k].v);$('lu_'+m.k).value=u;r.classList.add('rd');read[m.k]=1;n++;validate(r)});
  if(res.date&&res.date<=today())$('lbDate').value=res.date;return n}

/* ---------- photo ---------- */
function prep(file){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{const s=Math.min(1,1800/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c)};im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('img'))};im.src=u})}
function prog(p,t){$('lbBar').style.width=p+'%';$('lbPmsg').textContent=t}
async function onFile(e){const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;
  $('lbWork').hidden=false;$('lbForm').hidden=true;$('lbRes').hidden=true;$('lbWork').scrollIntoView({behavior:'smooth',block:'start'});
  try{$('lbPrev').src=URL.createObjectURL(f)}catch(x){}
  prog(15,'بنجهّز الصورة…');let timer=setInterval(()=>{const w=parseFloat($('lbBar').style.width)||15;if(w<88)prog(w+3,'الذكاء الاصطناعي بيقرا الأرقام…')},700);
  let res=null,msg='';
  try{const c=await prep(f);let q=.86,img=c.toDataURL('image/jpeg',q);while(img.length>2500000&&q>.4){q-=.12;img=c.toDataURL('image/jpeg',q)}
    const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),60000);
    const r=await fetch('/api/labs',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({image:img}),signal:ctl.signal});clearTimeout(to);
    if(r.status===429)msg='جربت كتير في وقت قصير. استنى ١٠ دقايق وجرب تاني، أو اكتب الأرقام بنفسك.';else if(r.ok)res=await r.json();
  }catch(x){}
  clearInterval(timer);prog(100,'خلصنا');
  setTimeout(()=>{$('lbWork').hidden=true;showForm();
    if(res&&res.is_lab===false)note('warn','الصورة دي مش شبه ورقة تحاليل. جرّب صورة أوضح لورقة النتيجة، أو اكتب الأرقام بنفسك.');
    else if(res&&res.is_lab){const n=fill(res);note(n?'ok':'warn',n?`✅ قرينا ${A(n)} ${n===1?'تحليل':n===2?'تحليلين':n<=10?'تحاليل':'تحليل'} من الصورة (متعلّمين بالأخضر). <b>راجع كل رقم ووحدته مع الورقة قبل ما تكمّل</b>، وكمّل أي تحليل ناقص بنفسك.<br>⚠️ لو الأرقام في الورقة مكتوبة بالأرقام العربية (١٢٣)، دقّق فيها أكتر، لأن قرايتها أصعب على الذكاء الاصطناعي.`:'ماقدرناش نقرا أرقام واضحة. صوّر الورقة مفرودة في نور كويس، أو اكتب الأرقام بنفسك.')}
    else note('warn',msg||'ماقدرناش نوصل لخدمة القراءة دلوقتي. اكتب الأرقام بنفسك من الورقة، وهنحللها فورًا.');
  },350)}
function note(cls,html){const n=$('lbNote');n.className='lbnote '+cls;n.innerHTML=html;n.hidden=false}
function showForm(){$('lbForm').hidden=false;$('lbRes').hidden=true;$('lbForm').scrollIntoView({behavior:'smooth',block:'start'})}

/* ---------- analysis ---------- */
function bar(it){const m=it.m,[a,b]=m.bar,N=48,seg=[];for(let i=0;i<N;i++){const v=a+(b-a)*(i+.5)/N;seg.push(LV[L.classify(m.k,v,sex).lvl])}
  let g=[],cur=seg[0],st=0;seg.forEach((c,i)=>{if(c!==cur){g.push([cur,st,i]);cur=c;st=i}});g.push([cur,st,N]);
  const col={ok:'#2fb45f',warn:'#f0b429',bad:'#e5484d'};const grad=g.map(([c,s,e])=>`${col[c]} ${(s/N*100).toFixed(1)}% ${(e/N*100).toFixed(1)}%`).join(',');
  const pos=Math.max(1,Math.min(99,(it.s-a)/(b-a)*100));
  return `<div class="lbbar" aria-hidden="true"><span style="background:linear-gradient(to left,${grad})"></span><i style="right:${pos}%"></i></div><div class="lbscale" aria-hidden="true"><span>${A(a,m.d)}</span><span>${A(b,m.d)}</span></div>`}
function analyse(save){
  const v=values();const bad=[...document.querySelectorAll('.lbrow.bad')];
  if(bad.length){note('warn','فيه أرقام مش منطقية (متعلّمة بالأحمر). صحّحها أو امسحها.');bad[0].scrollIntoView({behavior:'smooth',block:'center'});return}
  if(!Object.keys(v).length){note('warn','اكتب رقم تحليل واحد على الأقل.');return}
  const d=$('lbDate').value||today(),md=meds();
  if(d>today()){note('warn','تاريخ التحليل في المستقبل. صحّح التاريخ من الورقة.');$('lbDate').focus();return}
  const R=L.analyse(v,sex,md),H=get().filter(h=>h.d<d||(h.d===d&&!save)).sort((a,b)=>a.d<b.d?-1:1);
  const prevFor=k=>{for(let i=H.length-1;i>=0;i--)if(H[i].v&&H[i].v[k]!=null&&H[i].d!==d)return H[i];return null};
  const c=R.counts;
  let h=`<div class="lbsum"><div class="lbsc ok"><b>${A(c[0])}</b><small>طبيعي</small></div><div class="lbsc warn"><b>${A(c[1])}</b><small>محتاج انتباه</small></div><div class="lbsc bad"><b>${A(c[2])}</b><small>راجع دكتور</small></div></div>
  <p class="lbdate">📅 تحاليل ${fmtD(d)} · ${sex==='f'?'أنثى':'ذكر'}</p>`;
  if(c[2])h+=`<div class="lbalert">🩺 <b>عندك ${A(c[2])} ${c[2]===1?'نتيجة محتاجة':'نتايج محتاجة'} دكتور.</b> النصايح الغذائية هنا بتساعد، لكن مش بديل عن الكشف والعلاج.</div>`;
  if(R.plan.length)h+=`<section class="lbplan"><h3>🥗 خطتك الغذائية من تحاليلك</h3><ol>${R.plan.map(t=>`<li>${t}</li>`).join('')}</ol>${R.items.some(i=>i.k==='creat'&&i.lvl)?'<p class="lbwarn">⚠️ لأن الكرياتينين أعلى من الطبيعي: ماتطبّقش هدف البروتين العالي في الموقع (٢ جم لكل كيلو) قبل ما دكتورك يطمنك على الكلى.</p>':''}</section>`;
  h+='<div class="lbcards">'+R.items.map(it=>{const m=it.m,p=prevFor(m.k),t=p?L.trend(m.k,p.v[m.k],it.s,sex):null;
    const tr=t?`<span class="lbtr ${t.better?'up':t.worse?'down':''}">${t.better?'⬆️ اتحسّن':t.worse?'⬇️ اتراجع':'↔️'} من ${A(t.prev,m.d)} (${t.pct>0?'+':''}${A(t.pct)}٪) في ${fmtD(p.d)}</span>`:'';
    return `<article class="lbcard ${LV[it.lvl]}"><header><div><h4>${m.n}</h4><small dir="ltr">${m.en}</small></div><div class="lbval"><b>${A(it.s,m.d)}</b><small dir="ltr">${m.std}</small></div></header>
    <span class="lbtag ${LV[it.lvl]}">${it.tag}</span>${tr}${bar(it)}<p class="lbinfo">${m.info}</p>
    ${it.tips.length?`<details${it.lvl?' open':''}><summary>إيه اللي يساعد؟</summary><ul>${it.tips.map(k=>`<li>${L.T[k]}</li>`).join('')}</ul></details>`:''}
    ${it.meds.map(x=>`<p class="lbmed">💊 ${x}</p>`).join('')}${it.lvl===2&&m.doc?`<p class="lbdoc">🩺 ${m.doc}</p>`:''}</article>`}).join('')+'</div>';
  h+=`<div class="iact"><button type="button" class="btn ghost" id="lbEdit">✏️ عدّل الأرقام</button>${NF&&NF.waLink?`<a class="btn wa" id="lbWa" target="_blank" rel="noopener">💬 ابعت النتيجة لد. محمد</a>`:''}<button type="button" class="btn ghost" id="lbNew">📷 تحاليل جديدة</button></div>
  <p class="note lbdisc">ℹ️ التفسير ده للتوعية ومبني على حدود مرجعية عالمية للبالغين (مش للحوامل أو الأطفال). الحدود ممكن تختلف شوية من معمل لمعمل، والتشخيص والعلاج مسؤولية الدكتور المعالج. <a href="references.html">المراجع العلمية</a></p>`;
  $('lbRes').innerHTML=h;$('lbRes').hidden=false;$('lbForm').hidden=true;$('lbNote').hidden=true;
  if(save){const hs=get().filter(x=>x.d!==d);const r={};R.items.forEach(i=>r[i.k]=[i.s,i.m.std,i.tag,i.lvl,i.m.n]);hs.push({d,sex,v,m:md,r});hs.sort((a,b)=>a.d<b.d?-1:1);put(hs);hist();
    try{window.NFJ&&NFJ.award&&NFJ.award('labs')}catch(e){}}
  $('lbEdit').onclick=showForm;$('lbNew').onclick=()=>{reset();scrollTo({top:0,behavior:'smooth'})};
  const wa=$('lbWa');if(wa){const txt='أهلًا د. محمد، دي نتيجة تحاليلي ('+d+') من NutFit:\n'+R.items.map(i=>`• ${i.m.n} (${i.m.en}): ${i.s} ${i.m.std} — ${i.tag}`).join('\n')+(md.length?'\nأدويتي: '+md.map(x=>(L.MEDS.find(y=>y[0]===x)||[,''])[1]).join('، '):'')+'\nمحتاج أتابع معاك.';wa.href=NF.waLink(txt)}
  $('lbRes').scrollIntoView({behavior:'smooth',block:'start'});
}
function reset(){read={};document.querySelectorAll('.lbrow').forEach(r=>{r.classList.remove('rd','bad','ok');$('lv_'+r.dataset.k).value='';$('lu_'+r.dataset.k).selectedIndex=0});$('lbDate').value=today();$('lbNote').hidden=true;$('lbRes').hidden=true;$('lbForm').hidden=true}

/* ---------- history ---------- */
function spark(pts,k){if(pts.length<2)return'';const xs=pts.map(p=>p[1]),mn=Math.min(...xs),mx=Math.max(...xs),W=120,Hh=30,r=mx-mn||1;
  const P=pts.map((p,i)=>[W-(i/(pts.length-1))*W,Hh-3-((p[1]-mn)/r)*(Hh-6)]);
  return `<svg viewBox="0 0 ${W} ${Hh}" class="lbsp" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="2" points="${P.map(p=>p.map(x=>x.toFixed(1)).join(',')).join(' ')}"/>${P.map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.4" fill="currentColor"/>`).join('')}</svg>`}
function hist(){const H=get().sort((a,b)=>a.d<b.d?-1:1),box=$('lbHist');$('lbHistW').hidden=!H.length;if(!H.length){box.innerHTML='';return}
  const ks=L.M.filter(m=>H.filter(h=>h.v&&h.v[m.k]!=null).length>=2);
  let h=ks.length?`<h3>📈 تطوّر تحاليلك</h3><div class="lbtrend">${ks.map(m=>{const pts=H.filter(x=>x.v[m.k]!=null).map(x=>[x.d,x.v[m.k]]),last=pts[pts.length-1],c=L.classify(m.k,last[1],H[H.length-1].sex);
    return `<div class="lbt ${LV[c.lvl]}"><b>${m.n}</b><span>${pts.map(p=>A(L.round(m.k,p[1]),m.d)).join(' ← ')}</span>${spark(pts,m.k)}</div>`}).join('')}</div>`:'<p class="note">لما تضيف تحاليل تانية بعد كام شهر، هتلاقي هنا تطوّر كل تحليل بالرسم.</p>';
  h+=`<h3>🗂️ تحاليلك المحفوظة</h3><ul class="lbhl">${H.slice().reverse().map(x=>{const c=[0,0,0];Object.values(x.r||{}).forEach(r=>c[r[3]]++);
    return `<li><button type="button" class="lbopen" data-d="${x.d}"><b>${fmtD(x.d)}</b><small>${A(Object.keys(x.v||{}).length)} تحليل · <i class="ok">${A(c[0])}</i> <i class="warn">${A(c[1])}</i> <i class="bad">${A(c[2])}</i></small></button><button type="button" class="lbdel" data-d="${x.d}" aria-label="امسح تحاليل ${fmtD(x.d)}">🗑️</button></li>`}).join('')}</ul>`;
  box.innerHTML=h}
function openSaved(d){const x=get().find(h=>h.d===d);if(!x)return;reset();setSex(x.sex||sex);$('lbDate').value=x.d;
  L.M.forEach(m=>{if(x.v[m.k]!=null){$('lv_'+m.k).value=String(L.round(m.k,x.v[m.k]));$('lu_'+m.k).value=m.u[0][0];validate(document.querySelector(`.lbrow[data-k="${m.k}"]`))}});
  $('lbMeds').querySelectorAll('input').forEach(i=>i.checked=(x.m||[]).includes(i.value));analyse(false)}

/* ---------- init ---------- */
function init(){if(!L||!$('lbRows'))return;buildForm();hist();
  ['lbCam','lbGal'].forEach(id=>$(id).addEventListener('change',onFile));
  $('lbManual').onclick=()=>{reset();note('ok','اكتب الأرقام من ورقة التحاليل، واختار الوحدة المكتوبة جنب كل رقم. سيب أي تحليل مش عندك فاضي.');showForm()};
  $('lbSex').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setSex(b.dataset.v)});
  $('lbForm').addEventListener('submit',e=>{e.preventDefault();analyse(true)});
  $('lbClear').onclick=()=>{reset();showForm()};
  $('lbHist').addEventListener('click',e=>{const o=e.target.closest('.lbopen'),dl=e.target.closest('.lbdel');
    if(o)openSaved(o.dataset.d);
    if(dl){if(dl.dataset.c==='1'){put(get().filter(h=>h.d!==dl.dataset.d));hist()}else{dl.dataset.c='1';dl.textContent='تأكيد المسح؟';setTimeout(()=>{if(dl.isConnected){dl.dataset.c='';dl.textContent='🗑️'}},3500)}}});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.NFLABUI={values,analyse,fill,get};
})();
