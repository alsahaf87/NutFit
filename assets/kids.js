/* NutFit — «تغذية الأطفال»: WHO growth check (0–19 y) with child profiles and growth history on the device. */
(function(){
'use strict';
const K=window.NFKID,$=id=>document.getElementById(id),A=(v,d=0)=>Number(v).toLocaleString('ar-EG',{maximumFractionDigits:d,minimumFractionDigits:0});
const num=v=>{v=String(v||'').trim().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace('٫','.').replace(',','.');return parseFloat(v)};
const KEY='nf_kids',get=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{kids:[]}}catch(e){return{kids:[]}}},put=d=>{try{localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const iso=d=>{const x=new Date(d);x.setMinutes(x.getMinutes()-x.getTimezoneOffset());return x.toISOString().slice(0,10)},today=()=>iso(new Date());
const parseD=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||'');return m?new Date(+m[1],+m[2]-1,+m[3]):null};
let sex=1,cur=null;
function ageText(days){const mo=days/K.DPM;if(mo<1)return `${A(days)} يوم`;if(mo<24){const m=Math.floor(mo);return `${A(m)} ${m===1?'شهر':m===2?'شهرين':m<=10?'شهور':'شهر'}`}
  const y=Math.floor(days/365.25),m=Math.floor((days-y*365.25)/K.DPM);return `${A(y)} ${y===1?'سنة':y===2?'سنتين':y<=10?'سنين':'سنة'}${m?` و${A(m)} ${m===1?'شهر':m===2?'شهرين':m<=10?'شهور':'شهر'}`:''}`}
function pctTxt(p){if(p<0.1)return 'أقل من ٠٫١';if(p>99.9)return 'أعلى من ٩٩٫٩';return A(p,p<1||p>99?1:0)}
function methodRow(){const b=parseD($('kBirth').value),m=parseD($('kDate').value)||new Date();const d=b?K.daysBetween(b,m):NaN;$('kMethodW').hidden=!(d>=0&&d<=1826);
  if(d>=0&&d<=1826){$('kMethodHint').textContent=d<731?'للأطفال أقل من سنتين: الطول بيتقاس والطفل نايم على ضهره.':'من سنتين لـ٥ سنين: الطول بيتقاس والطفل واقف.'}}
function seg(id,v){$(id).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===String(v))))}
function bar(z,fn){const N=80,col={ok:'#2fb45f',watch:'#f5c451',warn:'#f0b429',bad:'#e5484d'},seg=[];for(let i=0;i<N;i++){const v=-4+8*(i+.5)/N;seg.push(fn(v)[0])}
  let g=[],c=seg[0],st=0;seg.forEach((x,i)=>{if(x!==c){g.push([c,st,i]);c=x;st=i}});g.push([c,st,N]);
  const grad=g.map(([c,s,e])=>`${col[c]} ${(s/N*100).toFixed(2)}% ${(e/N*100).toFixed(2)}%`).join(',');
  const pos=Math.max(1.5,Math.min(98.5,(z+4)/8*100));
  return `<div class="kbar" aria-hidden="true"><span style="background:linear-gradient(to left,${grad})"></span><i style="right:${pos}%"></i></div><div class="kscale" aria-hidden="true">${[-3,-2,-1,0,1,2,3].map(v=>`<span style="right:${(v+4)/8*100}%">${v>0?'+':''}${A(v)}</span>`).join('')}</div>`}
const ADV={
  ok:'نمو طفلك في المعدل الطبيعي 👏 كمّل على أكل متنوع، ونشاط يومي، ونوم كفاية، وقيسه كل ٣–٦ شهور.',
  watch:'طفلك أعلى من المتوسط شوية ومعرّض لزيادة الوزن. ده وقت مناسب تظبط عادات البيت: مفيش مشروبات محلاة، وخضار وفاكهة كل يوم، ولعب وحركة.',
  high:'وزن طفلك أعلى من المناسب لطوله وسنه. <b>ماتعملوش رجيم.</b> الطفل لسه بيطول، فكتير بيكفي إن وزنه يثبت وهو بيطول. غيّروا عادات البيت كله سوا (شوف «طفلي وزنه زيادة» تحت)، وتابعوا مع دكتور الأطفال.',
  low:'وزن طفلك أقل من المناسب لطوله وسنه. <b>اعرضه على دكتور أطفال</b> يستبعد أي سبب طبي، وزوّدوا الأكل الغني بالسعرات الصحية (شوف «طفلي وزنه قليل» تحت).',
  short:'طول طفلك أقل من المعتاد لسنه. ده محتاج <b>تقييم عند دكتور أطفال أو غدد</b>: نقص التغذية، أو الأنيميا، أو الغدة، أو هرمون النمو، أو طول الأهل. والمهم الدكتور يتابع سرعة الطول على كذا قياس.',
  tall:'طول طفلك أعلى من المعتاد جدًا لسنه. غالبًا ده وراثي، بس اذكره لدكتور الأطفال في الزيارة الجاية.'};
function assessUI(save){
  const msg=$('kMsg');msg.textContent='';
  const b=parseD($('kBirth').value),md=parseD($('kDate').value)||new Date(),w=num($('kW').value),h=num($('kH').value);
  if(!b){msg.textContent='اكتب تاريخ ميلاد الطفل.';return}
  const days=K.daysBetween(b,md);if(days<0){msg.textContent='تاريخ القياس قبل تاريخ الميلاد. راجع التواريخ.';return}
  if(md>new Date()){msg.textContent='تاريخ القياس في المستقبل.';return}
  if(days/K.DPM>=229){msg.innerHTML='السن أكبر من ١٩ سنة. استخدم <a href="index.html#calc">حاسبة الكبار</a>.';return}
  if(!(w>=0.8&&w<=200)){msg.textContent='اكتب الوزن بالكيلو (مثلًا ٢٤٫٥).';return}
  if(!(h>=38&&h<=220)){msg.textContent='اكتب الطول بالسنتيمتر (مثلًا ١٢٢).';return}
  const r=K.assess(sex,days,w,h,$('kMethodW').hidden?'':(document.querySelector('#kMethod [aria-pressed=true]')||{}).dataset?.v||'');
  if(r.error){msg.textContent='راجع البيانات.';return}
  if(r.flag){msg.innerHTML='⚠️ الأرقام دي بعيدة جدًا عن المعتاد لسنه، وغالبًا فيه غلطة في الوزن أو الطول أو التاريخ. راجعها. ولو صح، لازم الطفل يتعرض على دكتور.';}
  const name=$('kName').value.trim().slice(0,30);
  const advB=r.bmiCat[2]==='ok'?ADV.ok:r.bmiCat[0]==='watch'?ADV.watch:r.bmiCat[2]==='high'?ADV.high:ADV.low;
  const advH=r.hCat[2]==='low'?ADV.short:r.hCat[2]==='high'?ADV.tall:'';
  const prev=cur?(get().kids.find(k=>k.id===cur)||{m:[]}).m.filter(x=>x.d<iso(md)).sort((a,b)=>a.d<b.d?-1:1).pop():null;
  let tr='';if(prev){const dz=r.zBMI-prev.zb,dh=r.zHFA-prev.zh;tr=`<p class="ktr">مقارنة بقياس ${new Date(prev.d+'T12:00').toLocaleDateString('ar-EG',{day:'numeric',month:'long',year:'numeric'})}: مؤشر الوزن ${Math.abs(dz)<0.25?'ثابت تقريبًا ↔️':dz>0?'زاد ⬆️':'قلّ ⬇️'} (${dz>0?'+':''}${A(dz,2)})، والطول ${Math.abs(dh)<0.25?'ماشي على نفس المنحنى ✅':dh>0?'بيطلع على منحنى أعلى ⬆️':'بينزل لمنحنى أقل ⬇️ (اذكره للدكتور)'}.</p>`}
  $('kOut').innerHTML=`<div class="khead"><b>${name?esc(name)+' · ':''}${r.sex===1?'ولد':'بنت'} · ${ageText(days)}</b><small>المرجع: منظمة الصحة العالمية (${r.ref==='WHO 2006'?'معايير النمو للأطفال تحت ٥ سنين':'مرجع النمو من ٥ لـ١٩ سنة'})</small></div>
  <div class="kcards"><article class="kcard ${r.bmiCat[0]}"><h3>⚖️ الوزن بالنسبة للطول والسن</h3><b class="kv">${r.bmiCat[1]}</b><p>مؤشر كتلة الجسم ${A(r.bmi,1)} · <b>المئين ${pctTxt(r.pBMI)}</b> · الانحراف المعياري ${r.zBMI>0?'+':''}${A(r.zBMI,2)}</p>${bar(r.zBMI,v=>K.catBMI(v,r.ageMo))}<p class="kexp">يعني لو فيه ١٠٠ ${r.sex===1?'ولد':'بنت'} في نفس السن، طفلك أعلى من حوالي ${pctTxt(r.pBMI)} منهم في الوزن بالنسبة للطول.</p><p class="kadv">${advB}</p><p class="krng">الوزن المناسب لطوله الحالي: من ${A(r.wLo,1)} لـ${A(r.wHi,1)} كجم.</p></article>
  <article class="kcard ${r.hCat[0]}"><h3>📏 الطول بالنسبة للسن</h3><b class="kv">${r.hCat[1]}</b><p>${A(r.hAdj,1)} سم · <b>المئين ${pctTxt(r.pHFA)}</b> · الانحراف المعياري ${r.zHFA>0?'+':''}${A(r.zHFA,2)}</p>${bar(r.zHFA,K.catH)}<p class="kexp">متوسط الطول لسنه: ${A(r.hMed,1)} سم.</p>${advH?`<p class="kadv">${advH}</p>`:''}</article></div>${tr}
  <p class="note">النتيجة دي للمتابعة، ومش بديل عن كشف دكتور الأطفال. قياس واحد مش كفاية للحكم على النمو، والمهم إن الطفل يمشي على نفس المنحنى مع الوقت.</p>
  ${save?'':`<div class="iact"><button type="button" class="btn" id="kSave">💾 احفظ القياس في سجل ${name?esc(name):'الطفل'}</button></div>`}`;
  $('kOut').hidden=false;
  const sv=$('kSave');if(sv)sv.onclick=()=>{saveMeasure({name,sex,birth:$('kBirth').value,d:iso(md),w,h,zb:r.zBMI,zh:r.zHFA,pb:r.pBMI,ph:r.pHFA,cb:r.bmiCat[1],ch:r.hCat[1],lvl:r.bmiCat[0]});sv.disabled=true;sv.textContent='اتحفظ ✅'};
  $('kOut').scrollIntoView({behavior:'smooth',block:'start'});
}
function saveMeasure(m){const D=get();let k=cur?D.kids.find(x=>x.id===cur):null;
  if(!k||k.birth!==m.birth||k.sex!==m.sex){k=D.kids.find(x=>x.birth===m.birth&&x.sex===m.sex&&(x.name||'')===(m.name||''));if(!k){k={id:'k'+Date.now().toString(36),name:m.name,sex:m.sex,birth:m.birth,m:[]};D.kids.push(k)}}
  if(m.name)k.name=m.name;k.m=k.m.filter(x=>x.d!==m.d);k.m.push({d:m.d,w:m.w,h:m.h,zb:m.zb,zh:m.zh,pb:m.pb,ph:m.ph,cb:m.cb,ch:m.ch,lvl:m.lvl});k.m.sort((a,b)=>a.d<b.d?-1:1);k.m=k.m.slice(-60);
  cur=k.id;put(D);list();try{window.NFJ&&NFJ.award&&NFJ.award('kids')}catch(e){}}
function spark(vals){if(vals.length<2)return'';const W=140,H=36,mn=Math.min(-3,...vals),mx=Math.max(3,...vals),r=mx-mn;const P=vals.map((v,i)=>[W-(i/(vals.length-1))*W,H-3-((v-mn)/r)*(H-6)]);const y0=H-3-((0-mn)/r)*(H-6);
  return `<svg viewBox="0 0 ${W} ${H}" class="ksp" aria-hidden="true"><line x1="0" x2="${W}" y1="${y0.toFixed(1)}" y2="${y0.toFixed(1)}" stroke="#9fdcb5" stroke-dasharray="3 3"/><polyline fill="none" stroke="currentColor" stroke-width="2" points="${P.map(p=>p.map(x=>x.toFixed(1)).join(',')).join(' ')}"/>${P.map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.5" fill="currentColor"/>`).join('')}</svg>`}
function list(){const D=get(),box=$('kList');$('kListW').hidden=!D.kids.length;if(!D.kids.length){box.innerHTML='';return}
  box.innerHTML=D.kids.map(k=>{const last=k.m[k.m.length-1];return `<article class="kkid${k.id===cur?' on':''}"><header><b>${k.sex===1?'👦':'👧'} ${esc(k.name||'طفلي')}</b><small>${A(k.m.length)} قياس</small></header>
    ${last?`<p>آخر قياس: ${A(last.w,1)} كجم · ${A(last.h,1)} سم · <b>${last.cb}</b> · ${last.ch}</p>`:''}
    ${k.m.length>1?`<div class="kspw"><span>مؤشر الوزن</span>${spark(k.m.map(x=>x.zb))}<span>الطول</span>${spark(k.m.map(x=>x.zh))}</div>`:'<p class="gsm">ضيف قياس كل ٣–٦ شهور عشان تشوف منحنى نموه.</p>'}
    <div class="kkb"><button type="button" class="btn ghost sm" data-use="${k.id}">➕ قياس جديد</button><button type="button" class="lbdel" data-del="${k.id}">🗑️</button></div></article>`}).join('')}
function useKid(id){const k=get().kids.find(x=>x.id===id);if(!k)return;cur=id;sex=k.sex;seg('kSex',sex);$('kName').value=k.name||'';$('kBirth').value=k.birth;$('kDate').value=today();$('kW').value='';$('kH').value='';methodRow();list();$('kForm').scrollIntoView({behavior:'smooth',block:'start'});$('kW').focus()}
function init(){if(!K||!$('kForm'))return;
  $('kDate').value=today();$('kDate').max=today();$('kBirth').max=today();seg('kSex',sex);seg('kMethod','');
  $('kSex').addEventListener('click',e=>{const b=e.target.closest('button');if(b){sex=+b.dataset.v;seg('kSex',sex)}});
  $('kMethod').addEventListener('click',e=>{const b=e.target.closest('button');if(b)seg('kMethod',b.dataset.v)});
  ['kBirth','kDate'].forEach(id=>$(id).addEventListener('change',methodRow));
  $('kForm').addEventListener('submit',e=>{e.preventDefault();assessUI(false)});
  $('kList').addEventListener('click',e=>{const u=e.target.closest('[data-use]'),d=e.target.closest('[data-del]');if(u)useKid(u.dataset.use);
    if(d){if(d.dataset.c==='1'){const D=get();D.kids=D.kids.filter(k=>k.id!==d.dataset.del);if(cur===d.dataset.del)cur=null;put(D);list()}else{d.dataset.c='1';d.textContent='تأكيد المسح؟';setTimeout(()=>{if(d.isConnected){d.dataset.c='';d.textContent='🗑️'}},3500)}}});
  const D=get();if(D.kids.length)cur=D.kids[D.kids.length-1].id;list();methodRow();
  document.querySelectorAll('.ktabs button').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.ktabs button').forEach(x=>x.setAttribute('aria-selected',String(x===b)));document.querySelectorAll('.kage').forEach(p=>p.hidden=p.dataset.a!==b.dataset.a)}));
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.NFKIDUI={assessUI,get};
})();
