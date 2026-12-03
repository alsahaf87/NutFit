/* NutFit — «زيادة الوزن الصحية»: lean-gain calculator + weekly adaptive check.
   Same formulas as the home calculator and «يومي» (Mifflin-St Jeor × activity, +300 kcal, protein 1.8 g/kg, fat 25 %),
   so the numbers match everywhere. Weekly target: +0.25–0.5 % of body weight (Iraki et al. 2019). */
(function(){
'use strict';
const $=id=>document.getElementById(id),A=(v,d=0)=>Number(v).toLocaleString('ar-EG',{maximumFractionDigits:d}),num=v=>{v=String(v||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace('٫','.').replace(',','.');return parseFloat(v)};
const get=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}},set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let sex='m';
function seg(id,v){$(id).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===v)))}
function bmiCat(b){return b<16?['bad','نحافة شديدة']:b<17?['warn','نحافة متوسطة']:b<18.5?['warn','نحافة بسيطة']:b<25?['ok','وزن طبيعي']:b<30?['warn','زيادة وزن']:['bad','سمنة']}
function calc(){
  const age=num($('gAge').value),h=num($('gH').value),w=num($('gW').value),act=+$('gAct').value;
  const msg=$('gMsg');msg.textContent='';
  if(!(age>=18&&age<=80)){msg.textContent=age>0&&age<18?'القسم ده للكبار من ١٨ سنة. للأطفال والمراهقين استخدم قسم تغذية الأطفال (منحنيات النمو).':'اكتب سنك (١٨–٨٠).';if(age>0&&age<18)msg.innerHTML+=' <a href="kids.html">قسم الأطفال ←</a>';return}
  if(!(h>=130&&h<=220)){msg.textContent='اكتب طولك بالسنتيمتر (١٣٠–٢٢٠).';return}
  if(!(w>=30&&w<=200)){msg.textContent='اكتب وزنك بالكيلو (٣٠–٢٠٠).';return}
  const b=w/((h/100)**2),c=bmiCat(b),lo=18.5*(h/100)**2,hi=24.9*(h/100)**2,goal=Math.max(w,Math.round(20*(h/100)**2*2)/2);
  const bmr=10*w+6.25*h-5*age+(sex==='m'?5:-161),tdee=bmr*act,k=Math.round(tdee+300),p=Math.round(w*1.8),f=Math.round(k*.25/9),cb=Math.max(0,Math.round((k-p*4-f*9)/4));
  const wkLo=w*0.0025,wkHi=w*0.005,water=Math.round(w*35/50)*50;
  let h2=`<div class="gres">
  <div class="gbmi ${c[0]}"><small>مؤشر كتلة الجسم</small><b>${A(b,1)}</b><span>${c[1]}</span></div>
  <div class="gkcal"><small>سعراتك اليومية لزيادة صحية</small><b>${A(k)}</b><span>سعر في اليوم (حرقك ${A(Math.round(tdee))} + ٣٠٠)</span></div></div>
  <div class="gmac"><div><b>${A(p)} جم</b><small>بروتين (١٫٨ جم لكل كيلو)</small></div><div><b>${A(cb)} جم</b><small>كارب</small></div><div><b>${A(f)} جم</b><small>دهون (٢٥٪)</small></div><div><b>${A(water/1000,1)} لتر</b><small>مية</small></div></div>
  <ul class="gfacts"><li>📈 <b>هدف الزيادة الصحية:</b> من ${A(wkLo,2)} لـ${A(wkHi,2)} كجم في الأسبوع (٠٫٢٥–٠٫٥٪ من وزنك)، يعني تقريبًا ${A(wkLo*4.345,1)}–${A(wkHi*4.345,1)} كجم في الشهر.</li>
  <li>⚖️ <b>الوزن الصحي لطولك:</b> من ${A(lo,1)} لـ${A(hi,1)} كجم.</li>`;
  if(b<18.5){const wk=Math.ceil((goal-w)/((wkLo+wkHi)/2));h2+=`<li>🎯 <b>أول هدف ليك:</b> ${A(goal,1)} كجم (مؤشر كتلة ٢٠)، وده هياخد حوالي ${A(wk)} أسبوع لو مشيت على الخطة (حوالي ${A(Math.round(wk/4.345))} شهور). الزيادة البطيئة بتخلي أغلبها عضل مش دهون.</li>`}
  h2+='</ul>';
  if(b<16)h2+='<p class="galert">🩺 مؤشر كتلة جسمك أقل من ١٦، ودي نحافة شديدة. <b>اكشف عند دكتور الأول</b> عشان يستبعد أي سبب طبي، ويتابع معاك زيادة الأكل بأمان.</p>';
  if(b>=25)h2+='<p class="galert warn">وزنك مش أقل من الطبيعي. لو هدفك عضل، الأنسب «إعادة تشكيل الجسم»: أكل قريب من حرقك، وبروتين عالي، وتمارين مقاومة، بدل زيادة السعرات. ابدأ من <a href="index.html#calc">الحاسبة</a>.</p>';
  else h2+=`<div class="iact"><button type="button" class="btn" id="gApply">✅ اعتمد الخطة دي في «يومي» ويوميات الأكل</button><a class="btn ghost" href="#gplan">🍽️ شوف يوم أكل مقترح</a></div><p class="strpm" id="gApplied" role="status"></p>`;
  $('gOut').innerHTML=h2;$('gOut').hidden=false;
  const ap=$('gApply');if(ap)ap.onclick=()=>{const prev=get('nut-calc',{})||{};set('nut-calc',Object.assign(prev,{sex,age,h,w,act,goal:'gain',kcal:k}));const ov=get('nf_targets',{})||{};delete ov.kcal;set('nf_targets',ov);
    try{window.NFD&&NFD.addWeight&&!NFD.weightLog().some(x=>x.d===NFD.dk())&&NFD.addWeight(w)}catch(e){}
    $('gApplied').innerHTML='تم ✅ أهدافك في <a href="today.html">يومي</a> و<a href="diary.html">يوميات الأكل</a> بقت على خطة الزيادة. اوزن نفسك مرة في الأسبوع، وارجع هنا للمراجعة الأسبوعية.';check()};
  $('gOut').scrollIntoView({behavior:'smooth',block:'start'});
}
/* weekly adaptive check: slope of weight over the last 28 days (least squares) */
function slope(log){const now=Date.now(),pts=log.map(x=>[(new Date(x.d+'T12:00:00')-now)/864e5,+x.w]).filter(p=>p[0]>=-28&&p[1]>0);if(pts.length<2)return null;
  const span=Math.max(...pts.map(p=>p[0]))-Math.min(...pts.map(p=>p[0]));if(span<10)return {short:true,n:pts.length};
  const n=pts.length,mx=pts.reduce((a,p)=>a+p[0],0)/n,my=pts.reduce((a,p)=>a+p[1],0)/n;let sxy=0,sxx=0;pts.forEach(p=>{sxy+=(p[0]-mx)*(p[1]-my);sxx+=(p[0]-mx)**2});
  return {perWeek:sxx?sxy/sxx*7:0,last:pts[pts.length-1][1],n,span}}
function check(){const box=$('gCheck');if(!box||!window.NFD)return;const p=NFD.profile(),log=NFD.weightLog().slice().sort((a,b)=>a.d<b.d?-1:1);
  if(!p||p.goal!=='gain'){box.innerHTML='<p>اعتمد خطة الزيادة فوق الأول، وبعدها سجّل وزنك مرة في الأسبوع في <a href="today.html">يومي</a>. بعد أسبوعين هنقولك تزوّد أكلك ولا تثبت.</p>';return}
  const s=slope(log),t=NFD.targets(),adj=t.adj||0;
  let h=`<p class="gnow">هدفك الحالي: <b>${A(t.kcal)} سعر</b> في اليوم${adj?` (منه تعديل ${adj>0?'+':''}${A(adj)} من المراجعات)`:''}.</p>`;
  if(!s){h+='<p>محتاجين وزنتين على الأقل في آخر ٤ أسابيع. سجّل وزنك في <a href="today.html#tdWeight">يومي</a>.</p>'}
  else if(s.short){h+='<p>سجّلت وزنك، بس محتاجين حوالي أسبوعين بين أول وآخر وزنة عشان نحكم صح. كمّل وارجع بعد كام يوم.</p>'}
  else{const pct=s.perWeek/s.last*100,lo=.25,hi=.5;let v,d=0,cls='ok';
    if(pct<lo){d=pct<0.1?200:150;v=`وزنك بيزيد ${A(s.perWeek,2)} كجم في الأسبوع (${A(pct,2)}٪)، وده أبطأ من الهدف. <b>زوّد ${A(d)} سعر في اليوم</b>: مثلًا معلقة زبدة فول سوداني، أو كوباية لبن كامل الدسم، أو حفنة مكسرات.`;cls='warn'}
    else if(pct>hi){d=pct>0.8?-200:-100;v=`وزنك بيزيد ${A(s.perWeek,2)} كجم في الأسبوع (${A(pct,2)}٪)، وده أسرع من اللازم، والزيادة دي ممكن يبقى جزء كبير منها دهون. <b>قلّل ${A(-d)} سعر في اليوم</b>.`;cls='warn'}
    else v=`ممتاز 👏 وزنك بيزيد ${A(s.perWeek,2)} كجم في الأسبوع (${A(pct,2)}٪)، جوه الهدف بالظبط. <b>كمّل زي ما انت</b>.`;
    h+=`<p class="gv ${cls}">${v}</p><small class="gsm">محسوب من ${A(s.n)} وزنات على مدى ${A(Math.round(s.span))} يوم.</small>`;
    if(d)h+=`<button type="button" class="btn" id="gAdj" data-d="${d}">طبّق التعديل (${d>0?'+':''}${A(d)} سعر)</button>`}
  if(adj)h+=' <button type="button" class="btn ghost sm" id="gReset">رجّع التعديلات لصفر</button>';
  box.innerHTML=h;
  const b=$('gAdj');if(b)b.onclick=()=>{const ov=get('nf_targets',{})||{};ov.adj=Math.max(-600,Math.min(1000,(+ov.adj||0)+(+b.dataset.d)));ov.adjAt=NFD.dk();set('nf_targets',ov);check()};
  const r=$('gReset');if(r)r.onclick=()=>{const ov=get('nf_targets',{})||{};delete ov.adj;delete ov.adjAt;set('nf_targets',ov);check()};
}
function init(){if(!$('gForm'))return;
  const p=get('nut-calc',null);if(p){if(p.sex)sex=p.sex;if(p.age)$('gAge').value=p.age;if(p.h)$('gH').value=p.h;if(p.w)$('gW').value=p.w;if(p.act)$('gAct').value=String(p.act)}
  seg('gSex',sex);$('gSex').addEventListener('click',e=>{const b=e.target.closest('button');if(b){sex=b.dataset.v;seg('gSex',sex)}});
  $('gForm').addEventListener('submit',e=>{e.preventDefault();calc()});check();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.NFGAIN={slope,bmiCat};
})();
