/* NutFit — science-based weekly training plan with exercise photos */
{
const $=id=>document.getElementById(id);
const A=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const EX=Object.fromEntries((window.EXERCISES||[]).map(e=>[e.k,e]));
const POOL={
 g:{squat:['squat','legpress'],hinge:['rdl'],lunge:['dblunge'],glute:['hipthrust'],ham:['legcurl'],quad:['legext'],calf:['calf'],hpush:['bench','dbbench'],incline:['incline'],vpush:['dbpress'],hpull:['cablerow','dbrow'],vpull:['latpull','pullup','chinup'],rear:['facepull'],lat:['lateral'],bi:['curl','hammer'],tri:['pushdown'],fore:['wristcurl','revcurl'],core:['plank','crunch','deadbug']},
 d:{squat:['goblet'],hinge:['rdl'],lunge:['dblunge'],glute:['bridge'],ham:['rdl'],quad:['goblet'],calf:['bwsquat'],hpush:['dbbench','pushup'],incline:['incline'],vpush:['dbpress'],hpull:['dbrow'],vpull:['dbrow','invrow'],rear:['lateral'],lat:['lateral'],bi:['curl','hammer'],tri:['dips'],fore:['revcurl','wristcurl'],core:['plank','deadbug','crunch']},
 b:{squat:['bwsquat'],hinge:['superman'],lunge:['bwlunge'],glute:['bridge'],ham:['bridge'],quad:['bwlunge'],calf:['bwsquat'],hpush:['pushup'],incline:['pushup'],vpush:['pushup'],hpull:['invrow'],vpull:['pullup','invrow'],rear:['superman'],lat:['superman'],bi:['invrow'],tri:['dips'],core:['plank','mclimb','deadbug','crunch']}
};
// compound-focused variant (multi-joint first): used when the user ticks «ركّز على الكومباوند»
const POOLCP={
 g:{squat:['squat','frontsq'],hinge:['trapbar','rdl','deadlift'],lunge:['split','dblunge'],glute:['hipthrust'],hpush:['bench','dbbench'],incline:['incline'],vpush:['ohp','pushpress','dbpress'],hpull:['bbrow','dbrow'],vpull:['pullup','chinup','latpull'],core:['plank','deadbug']},
 d:{squat:['goblet'],hinge:['rdl'],lunge:['split','dblunge'],hpush:['dbbench','pushup'],vpush:['dbpress'],hpull:['dbrow'],vpull:['dbrow','invrow'],core:['plank','deadbug']},
 b:{squat:['bwsquat'],lunge:['bwlunge'],hpush:['pushup'],vpush:['pushup'],hpull:['invrow'],vpull:['pullup','chinup','invrow'],core:['plank','mclimb']}
};
const T={
 fa:['جسم كامل (أ)',['squat','hpush','hpull','hinge','vpush','core','bi']],
 fb:['جسم كامل (ب)',['lunge','incline','vpull','glute','lat','core','tri']],
 up:['الجزء العلوي',['hpush','vpull','vpush','hpull','lat','bi','tri','fore']],
 lo:['الجزء السفلي',['squat','hinge','lunge','ham','calf','core','glute']],
 pu:['دفع (صدر وأكتاف وترايسبس)',['hpush','incline','vpush','lat','tri','core']],
 pl:['سحب (ظهر وبايسبس وسواعد)',['vpull','hpull','rear','bi','fore','core','hinge']],
 lg:['أرجل ومؤخرة',['squat','hinge','lunge','quad','ham','calf']]
};
const SPLIT={2:['fa','fb'],3:['fa','fb','fa'],4:['up','lo','up','lo'],5:['up','lo','pu','pl','lg'],6:['pu','pl','lg','pu','pl','lg']};
const WEEK={2:[0,3],3:[0,2,4],4:[0,1,3,4],5:[0,1,2,4,5],6:[0,1,2,3,4,5]};
const DAYS=['السبت','الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة'];
const ISO=new Set(['lat','bi','tri','rear','calf','core','quad','ham','fore']);
function rx(goal,level,slot){
  const sets=level==='beg'?(ISO.has(slot)?2:3):level==='adv'?(ISO.has(slot)?3:4):3;
  let reps={muscle:ISO.has(slot)?'١٠–١٥':'٦–١٠',recomp:ISO.has(slot)?'١٠–١٥':'٨–١٢',lose:'١٠–١٥',health:'١٠–١٥'}[goal];
  if(slot==='core')reps='٣٠–٤٥ ث أو ١٢–١٥';
  if(slot==='fore')reps='١٥–٢٠';
  const rest=ISO.has(slot)?'٦٠ ث':(goal==='muscle'?'٢ د':'٩٠ ث');
  return {sets,reps,rest};
}
function plan(o){
  const n=Math.max(2,Math.min(6,+o.days||3));const per=o.min<=30?4:o.min<=45?5:o.min<=60?6:7;
  const pool=POOL[o.place]||POOL.g,cpp=o.cp?(POOLCP[o.place]||POOLCP.g):null;const keys=SPLIT[n];const used={};
  return keys.map((t,i)=>{let [title,slots0]=T[t];const v=(used[t]=(used[t]||0)+1)-1;
    // compound mode: multi-joint slots first, isolation only if there's still room
    // the 2nd upper day trades the last triceps slot for forearms (grip) when time allows
    if(t==='up'&&v%2===1)slots0=slots0.map(s=>s==='tri'?'fore':s==='fore'?'tri':s);
    const slots=o.cp?[...slots0.filter(s=>!ISO.has(s)||s==='core'),...slots0.filter(s=>ISO.has(s)&&s!=='core')]:slots0;
    const ex=[];const seen=new Set();
    for(const s of slots){if(ex.length>=per)break;const opts=(cpp&&cpp[s])||pool[s];if(!opts)continue;
      let k=opts[v%opts.length];if(seen.has(k)||!EX[k])k=opts.find(x=>!seen.has(x)&&EX[x]);if(!k)continue;
      seen.add(k);ex.push({...EX[k],slot:s,...rx(o.goal,o.level,s)})}
    return {day:DAYS[WEEK[n][i]],title,ex}});
}
const GOAL={lose:'خسارة دهون',muscle:'بناء عضل',recomp:'خسارة دهون وبناء عضل',health:'لياقة وصحة'};
const PLACE={g:'الجيم',d:'البيت بدمبلز',b:'البيت من غير أدوات'};
// rebuild a saved plan from its keys (fresh names/photos/videos from the library)
function hydrate(SP){return (SP||[]).map(d=>({day:d.day,title:d.title,ex:(d.ex||[]).filter(e=>EX[e.k]).map(e=>({...EX[e.k],slot:e.slot,sets:e.sets,reps:e.reps,rest:e.rest}))})).filter(d=>d.ex.length)}
function render(o,SP,restored){
  const P=SP?hydrate(SP):plan(o);const n=P.length;if(!n)return;
  const YT=e=>e.v?'https://youtu.be/'+e.v:'https://www.youtube.com/results?search_query='+encodeURIComponent(e.en+' exercise proper form');
  const card=e=>`<li class="exr"><a class="exi" href="${YT(e)}" target="_blank" rel="noopener" aria-label="فيديو ${e.n} على يوتيوب"><img src="assets/ex/${e.k}-0.webp" alt="${e.n} — البداية" loading="lazy" width="360" height="240"><img src="assets/ex/${e.k}-1.webp" alt="${e.n} — النهاية" loading="lazy" width="360" height="240"><i class="explay" aria-hidden="true">▶</i></a>
    <div class="ext"><b>${e.n}</b><small dir="ltr">${e.en}</small><span class="exm">${e.m}</span>
    <div class="exrx"><span><b>${A(e.sets)}</b> مجموعات</span><span><b>${e.reps}</b> عدة</span><span>راحة <b>${e.rest}</b></span></div>
    <a class="exyt" href="${YT(e)}" target="_blank" rel="noopener">▶ اضغط وشوف الأداء الصحيح بالفيديو على يوتيوب${e.v?` <span dir="ltr" class="exyu">youtu.be/${e.v}</span>`:''}</a></div></li>`;
  const days=P.map((d,i)=>`<details class="trday"${i===0?' open':''}><summary><span class="dn">${d.day}</span><b>${d.title}</b><small>${A(d.ex.length)} تمارين</small></summary><ol class="exl">${d.ex.map(card).join('')}</ol></details>`).join('');
  const cardio=o.goal==='lose'||o.goal==='recomp'?`<li>كارديو: مشي سريع ٢٠–٣٠ دقيقة بعد التمرين أو في أيام الراحة، و٨–١٠ آلاف خطوة في اليوم.</li>`:`<li>كارديو خفيف ١٠–٢٠ دقيقة يومين في الأسبوع لصحة القلب.</li>`;
  const msg=`أهلًا د. محمد، عملت نظام تمرين على NutFit وعايز تكمل معايا.\nالهدف: ${GOAL[o.goal]}، المكان: ${PLACE[o.place]}، ${n} أيام في الأسبوع.`;
  const WL=window.NF&&NF.waLink?NF.waLink(msg):'book.html';
  const today=new Date().toLocaleDateString('ar-EG',{year:'numeric',month:'long',day:'numeric'});
  if(!document.getElementById('sigfont')){const l=document.createElement('link');l.id='sigfont';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Aref+Ruqaa:wght@700&display=swap';document.head.appendChild(l)}
  const FOOT=`<div class="pdf"><img src="assets/brand/dr-avatar.webp" alt="" width="40" height="40"><div><b>د. محمد الصحاف</b><small>صيدلي BCPS · ماجستير تغذية علاجية</small><small>مدرب معتمد NASM · معتمد SCOPE</small></div><span dir="ltr">nutfitworld.com · WhatsApp +966 56 861 7682</span></div>`;
  $('trout').innerHTML=`<article id="trdoc"><table class="ptbl"><tfoot class="pronly"><tr><td>${FOOT}</td></tr></tfoot><tbody><tr><td>
  <header class="pdh pronly"><img src="assets/brand/logo-h.webp" alt="NutFit" height="44"><div><b>برنامج تمرين أسبوعي</b><small>دكتورك في جيبك · ${today}</small></div></header>
  <div class="trhead"><span class="eyebrow">برنامجك جاهز</span><h2>${A(n)} أيام، ${GOAL[o.goal]}، ${PLACE[o.place]}</h2>
  <div class="trweek">${DAYS.map(d=>{const x=P.find(p=>p.day===d);return `<span class="${x?'on':''}"><b>${d}</b>${x?x.title.split(' (')[0]:'راحة'}</span>`}).join('')}</div></div>
  <div class="trdays">${days}</div>
  <div class="iban"><h3>قواعد البرنامج</h3><ul>
   <li>إحماء ٥–١٠ دقايق قبل كل تمرين، وأول مجموعة في كل تمرينة تبقى خفيفة.</li>
   <li>اختار وزن تقدر تعمل بيه العدات المطلوبة وفاضلك تقريبًا ٢–٣ عدات قبل ما تتعب خالص.</li>
   <li>زوّد الوزن أو العدات شوية كل أسبوع أو اتنين (Progressive Overload).</li>${cardio}
   <li>لو حسيت بألم في المفاصل (مش تعب العضلة) وقّف التمرينة.</li></ul></div>
  <div class="trsig"><img src="assets/brand/dr-avatar.webp" alt="د. محمد الصحاف" width="96" height="96"><div class="trsn"><small>أعدّ البرنامج على أسس علمية</small><b>د. محمد الصحاف</b><span>صيدلي BCPS · ماجستير تغذية علاجية</span><span>مدرب معتمد NASM · معتمد SCOPE</span></div><div class="trsg"><img src="/assets/brand/signature.webp?v=1" alt="توقيع د. محمد الصحاف" width="220" height="63" draggable="false"><small>NutFit · ${today}</small></div></div>
  <div class="ibcta noprint"><div><h3>عايز برنامج متابَع ومعدّل على حالتك؟</h3><p>د. محمد يظبط البرنامج مع نظامك الغذائي ويتابع تقدمك كل أسبوع.</p></div><a class="btn" href="${WL}">كمّل مع د. محمد على الواتساب</a></div>
  <div class="ibact noprint"><button class="btn" type="button" id="trprint">⬇ احفظ البرنامج PDF</button><a class="btn ghost" href="inbody.html">اعمل نظام أكل كمان</a><a class="btn ghost" href="progress.html">📈 سجّل تقدّمك كل أسبوع</a></div>
  <p class="note">البرنامج استرشادي للأشخاص الأصحاء، ومبني على توصيات ACSM ومنظمة الصحة العالمية ودراسات حجم التمرين. لو عندك إصابة أو مرض في القلب أو ضغط غير منتظم، استشر طبيبك الأول. <a href="references.html#training">المصادر العلمية</a>. صور التمارين من <bdi>free-exercise-db</bdi> (ملكية عامة).</p>
  </td></tr></tbody></table></article>`;
  if(!restored){window.NFJ&&NFJ.award('train');
    // save to «جدولي» so the plan is still here tomorrow (and on other devices when signed in)
    try{window.NFD&&NFD.MY&&NFD.MY.saveTrain({o,P:P.map(d=>({day:d.day,title:d.title,ex:d.ex.map(e=>({k:e.k,slot:e.slot,sets:e.sets,reps:e.reps,rest:e.rest}))}))})}catch(e){}}
  const SV=window.NFD&&NFD.MY&&NFD.MY.train();
  if(SV){const b=document.createElement('div');b.className='mysaved noprint';b.innerHTML=`<span class="myi">📌</span><div><b>${restored?'ده برنامجك المحفوظ':'اتحفظ برنامجك ✅'}</b><small>${restored?'اتعمل '+new Date(SV.t).toLocaleDateString('ar-EG',{day:'numeric',month:'long'})+' · ':''}هتلاقيه هنا وفي «جدولي» كل ما تفتح الموقع${window.NFACCT&&NFACCT.user()?' وعلى أي جهاز':''}.</small></div><a class="linkb" href="my.html">📋 جدولي</a>${restored?'<button type="button" class="btn ghost" id="trnew">اعمل برنامج جديد</button>':''}`;$('trdoc').prepend(b);
    const nb=document.getElementById('trnew');if(nb)nb.onclick=()=>$('trf').scrollIntoView({behavior:'smooth',block:'start'})}
  $('trout').hidden=false;if(!restored)$('trout').scrollIntoView({behavior:'smooth',block:'start'});
  const tb=$('trprint');
  if(window.NFPDF)NFPDF.attach(tb,{doc:()=>document.getElementById('trdoc'),name:'برنامج-تمرين',flatten:['.trdays'],split:{sel:'.trday',items:'ol.exl'}});
  else tb.addEventListener('click',async()=>{document.querySelectorAll('.trday').forEach(x=>x.open=true);
    const ims=[...document.querySelectorAll('#trdoc img')];ims.forEach(i=>i.loading='eager');
    await Promise.race([Promise.all(ims.map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r}))),new Promise(r=>setTimeout(r,4000))]);
    try{await document.fonts.ready}catch(e){}
    const o=document.title;document.title='NutFit - برنامج تمرين - د. محمد الصحاف';window.print();setTimeout(()=>document.title=o,800)});
}
const st={goal:'lose',place:'g',level:'beg',days:'3'};
document.querySelectorAll('#trf .seg').forEach(s=>s.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;st[s.dataset.k]=b.dataset.v;s.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))}));
$('trf').addEventListener('submit',e=>{e.preventDefault();render({...st,min:+$('trmin').value,cp:!!($('trcp')&&$('trcp').checked)})});
let pre=null;try{pre=JSON.parse(localStorage.getItem('nut-train-prefill')||'null');localStorage.removeItem('nut-train-prefill')}catch(e){}
const segsync=()=>document.querySelectorAll('#trf .seg').forEach(s=>s.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===String(st[s.dataset.k]))));
const SV0=!pre&&window.NFD&&NFD.MY&&NFD.MY.train();
if(SV0&&SV0.o){['goal','place','level','days'].forEach(k=>{if(SV0.o[k]!=null)st[k]=String(SV0.o[k])});segsync();if(SV0.o.min)$('trmin').value=String(SV0.o.min);if($('trcp'))$('trcp').checked=!!SV0.o.cp;render(SV0.o,SV0.P,true)}
if(pre){Object.assign(st,pre);document.querySelectorAll('#trf .seg').forEach(s=>s.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===String(st[s.dataset.k]))));render({...st,min:+(pre.min||$('trmin').value)})}
window.NFTrain={plan};
}
