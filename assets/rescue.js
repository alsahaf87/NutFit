/* NutFit — Busy-Day Rescue Mode */
{
const $=id=>document.getElementById(id);
const A=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const st={place:'home',min:'15',lvl:'easy'};
try{const s=JSON.parse(localStorage.getItem('nf_rx')||'null');if(s)Object.assign(st,s)}catch(e){}
document.querySelectorAll('#rxf .seg').forEach(s=>{
  s.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===st[s.dataset.k]));
  s.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;st[s.dataset.k]=b.dataset.v;s.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))})});
try{const w=localStorage.getItem('nf_rx_w');if(w)$('rxw').value=w}catch(e){}

/* ---- meals: [name, protein g, kcal] ---- */
const M={
 market:{t:'🛒 من السوبرماركت',i:[['زبادي يوناني سادة (علبة ١٧٠ جم)',17,100],['علبة تونة بالمية (١٢٠ جم صافي)',26,120],['صدر فراخ مشوي جاهز (١٥٠ جم)',45,250],['بيضتين مسلوقين',12,140],['جبنة قريش أو كوتيج (١٠٠ جم)',11,100],['مشروب بروتين جاهز (اقرا الملصق: ٢٠ جم بروتين أو أكتر)',20,150],['لبن قليل الدسم (٢٥٠ مل)',8,110],['حفنة لوز أو فول سوداني (٣٠ جم)',6,170],['موزة أو تفاحة + عيش بر أو تورتيلا قمح كامل',4,200]]},
 rest:{t:'🍽️ من المطعم أو التوصيل',i:[['صحن شاورما فراخ: من غير بطاطس، وصوص الثوم على جنب',40,550],['نص فرخة مشوية من غير الجلد + سلطة',55,600],['شيش طاووق أو كباب مشوي + رز قليل + سلطة',40,600],['برجر مشوي من غير صوص + سلطة بدل البطاطس',30,500],['سلطة فراخ مشوية والصوص على جنب',30,450],['بوكي أو سوشي سالمون',30,500],['فول + بيض + عيش بلدي ربع رغيف',25,450]]},
 air:{t:'✈️ في المطار والطيارة',i:[['ساندويتش فراخ أو ديك رومي (عيش أسمر لو موجود)',25,400],['زبادي + فاكهة',10,200],['بروتين بار: ١٥ جم بروتين أو أكتر وسكر أقل من ١٠ جم',15,200],['مكسرات غير مملحة (حفنة)',6,170],['اطلب وجبة الطيارة بروتين (فراخ أو سمك) وسيب الحلو',30,500],['مية: كوباية كل ساعة طيران، وقلّل العصاير والمشروبات الغازية',0,0]]},
 buffet:{t:'🏨 بوفيه الفندق',i:[['أومليت ٣ بيضات بالخضار',18,250],['فول أو عدس أو حمص',10,200],['زبادي + شوفان + فاكهة',12,300],['لحمة أو فراخ أو سمك مشوي',35,350],['قاعدة الطبق: نصه خضار، ربعه بروتين، ربعه نشويات',0,0],['سيب المعجنات والكرواسون والعصاير المحلّاة',0,0]]},
 office:{t:'💼 في المكتب',i:[['راب تونة أو فراخ من البيت',30,400],['مشروب بروتين جاهز أو زبادي يوناني',20,150],['بيضتين مسلوقين + خيار',12,150],['حفنة مكسرات بدل البسكوت',6,170],['قهوة أو لاتيه من غير سكر',6,100]]}
};
const PLAN={home:['market','rest'],hotel:['buffet','rest','air'],office:['office','market','rest']};
const DAY={
 home:[['فطار','بيضتين مسلوقين + زبادي يوناني + عيش بر',29,340],['غدا','صدر فراخ مشوي جاهز + سلطة جاهزة + رز أو بطاطس صغيرة',45,550],['سناك','مشروب بروتين أو جبنة قريش + فاكهة',20,250],['عشا','علبة تونة + خضار + عيش بر',26,300]],
 hotel:[['فطار','أومليت ٣ بيضات + زبادي + فاكهة من البوفيه',28,450],['غدا','شيش طاووق مشوي + سلطة + رز قليل',40,600],['سناك','بروتين بار أو مكسرات',15,200],['عشا','سمك أو فراخ مشوي + خضار',35,450]],
 office:[['فطار','زبادي يوناني + شوفان سريع + موزة',20,350],['غدا','راب فراخ أو تونة من البيت أو صحن شاورما بدون بطاطس',35,550],['سناك','مشروب بروتين + حفنة لوز',26,320],['عشا','فراخ مشوية أو بيض + سلطة',35,450]]
};

function build(){
  const set=RX.sets[st.place],min=+st.min,hard=st.lvl==='hard';
  const n=5,ex=set.slice(0,n),rounds=Math.round(min/n);
  const work=hard?40:30,rest=hard?20:30;
  // office = lighter, no sweat
  const steps=[];
  for(let r=0;r<rounds;r++)ex.forEach((k,i)=>{steps.push({k,ph:'work',s:work,r});if(!(r===rounds-1&&i===n-1))steps.push({k:ex[(i+1)%n],ph:'rest',s:rest,r:i===n-1?r+1:r})});
  return {ex,rounds,work,rest,steps};
}
let PLANX=null;
function render(){
  const w=parseFloat($('rxw').value);if(w>0)try{localStorage.setItem('nf_rx_w',w)}catch(e){}
  try{localStorage.setItem('nf_rx',JSON.stringify(st))}catch(e){}
  PLANX=build();const P=PLANX;
  const PL={home:'في البيت',hotel:'في الفندق أو السفر',office:'في المكتب'}[st.place];
  const cards=P.ex.map((k,i)=>{const e=RX.ex[k];return `<li class="rxe"><span class="ani"><img src="assets/ex/${k}-0.webp" alt="${e.n}" loading="lazy" width="480" height="320"><img src="assets/ex/${k}-1.webp" alt="" aria-hidden="true" loading="lazy" width="480" height="320"></span><div><b><i>${A(i+1)}</i>${e.n}</b><small>${e.t}</small></div></li>`}).join('');
  const pt=w>0?[Math.round(w*1.6),Math.round(w*2)]:null;
  const day=DAY[st.place];const dsum=day.reduce((s,x)=>s+x[2],0),ksum=day.reduce((s,x)=>s+x[3],0);
  const tabs=PLAN[st.place];
  const lists=tabs.map((t,i)=>`<div class="rxlist" data-t="${t}"${i?' hidden':''}><ul>${M[t].i.map(([n,p,k])=>`<li><span>${n}</span>${p?`<b>${A(p)} جم</b><small>${A(k)} سعر</small>`:'<em>نصيحة</em>'}</li>`).join('')}</ul></div>`).join('');
  const wtxt=st.place==='hotel'?'من غير نط عشان الجيران، واستخدم حرف السرير للضغط.':st.place==='office'?'تمرين خفيف من غير عرق، تقدر تعمله بلبس الشغل.':'كمّل كل الدورات، ولو تعبت هدّي السرعة بس ماتقفش.';
  $('rxout').innerHTML=`
  <div class="rxsum"><span class="eyebrow">خطة الإنقاذ جاهزة · ${PL}</span><h2>${A(+st.min)} دقيقة تمرين + أكل يحافظ على البروتين</h2></div>
  <section class="rxcard"><div class="rxch"><h3>💪 تمرين ${A(+st.min)} دقيقة من غير أجهزة</h3><span>${A(P.rounds)} دورات، ${A(P.work)} ث شغل و${A(P.rest)} ث راحة</span></div>
   <p class="note">${wtxt} إحماء دقيقة: مشي في المكان ولف الكتف.</p>
   <ol class="rxel">${cards}</ol>
   <button class="btn full rxgo" type="button" id="rxgo">▶ ابدأ التايمر</button>
  </section>
  <section class="rxcard"><div class="rxch"><h3>🥗 أكلك النهاردة</h3>${pt?`<span>هدف البروتين: <b>${A(pt[0])}–${A(pt[1])} جم</b></span>`:'<span>دخّل وزنك فوق عشان نحسب هدف البروتين</span>'}</div>
   <div class="rxday">${day.map(([m,d,p,k])=>`<div><small>${m}</small><p>${d}</p><b>${A(p)} جم بروتين</b></div>`).join('')}</div>
   <p class="rxtot">مجموع اليوم تقريبًا: <b>${A(dsum)} جم بروتين</b> و<b>${A(ksum)} سعر</b>${pt?(dsum>=pt[0]?' ✅ كده وصلت هدفك.':` ، زوّد مشروب بروتين أو علبة تونة عشان توصل ${A(pt[0])} جم.`):''}</p>
   <h4>بدائل جاهزة تختار منها</h4>
   <div class="rxtabs">${tabs.map((t,i)=>`<button type="button" data-t="${t}" aria-pressed="${!i}">${M[t].t}</button>`).join('')}</div>
   ${lists}
   <p class="note">الأرقام تقريبية وبتختلف حسب المطعم والكمية. لو عندك مرض مزمن أو نظام علاجي، التزم بتعليمات طبيبك.</p>
  </section>
  <section class="rxcard rxtips"><h3>✅ ٥ حاجات تحافظ بيها على يومك</h3><ul>
   <li><b>٧–٨ آلاف خطوة:</b> اطلع السلم، وامشي وإنت بتتكلم في التليفون.</li>
   <li><b>مية:</b> إزازة جنبك طول الوقت، ولو مسافر كوباية كل ساعة طيران.</li>
   <li><b>بروتين في كل وجبة:</b> ده اللي بيحافظ على عضلك وبيشبّعك.</li>
   <li><b>نوم:</b> لو النوم اتلخبط، ماتعوّضش بالسكريات. نوم ٢٠ دقيقة بالنهار يفرق.</li>
   <li><b>بكرة ترجع للنظام:</b> يوم واحد مش هيبوّظ تقدّمك، اللي بيبوّظ إنك تسيب الأسبوع كله.</li></ul></section>
  <div class="ibcta"><div><h3>سفرك طويل أو شغلك مضغوط على طول؟</h3><p>د. محمد يعملك نظام مرن مخصوص لأيام السفر والشغل، ويتابعك أسبوع بأسبوع.</p></div><a class="btn" href="${window.NF&&NF.waLink?NF.waLink('أهلًا د. محمد، استخدمت خطة الإنقاذ على NutFit وعايز نظام مرن لأيام السفر والشغل.'):'book.html'}">كمّل مع د. محمد على الواتساب</a></div>
  <div class="ibact"><button class="btn ghost" type="button" id="rxshare">📤 ابعت الخطة لصاحبك</button><a class="btn ghost" href="progress.html">📈 سجّل تقدّمك</a></div>`;
  $('rxout').hidden=false;$('rxout').scrollIntoView({behavior:'smooth',block:'start'});
  $('rxout').querySelectorAll('.rxtabs button').forEach(b=>b.addEventListener('click',()=>{$('rxout').querySelectorAll('.rxtabs button').forEach(x=>x.setAttribute('aria-pressed',x===b));$('rxout').querySelectorAll('.rxlist').forEach(l=>l.hidden=l.dataset.t!==b.dataset.t)}));
  $('rxgo').addEventListener('click',startT);
  $('rxshare').addEventListener('click',async()=>{const u=location.origin+location.pathname,t='يومك مضغوط أو مسافر؟ خطة إنقاذ في دقيقة: تمرين ١٥ دقيقة بتايمر + أكل جاهز يحافظ على البروتين 💪';try{if(navigator.share){await navigator.share({title:'خطة الإنقاذ — NutFit',text:t,url:u});return}}catch(e){return}location.href='https://wa.me/?text='+encodeURIComponent(t+'\n'+u)});
}
$('rxf').addEventListener('submit',e=>{e.preventDefault();render()});
if(location.hash==='#go'){render()}

/* ---- timer ---- */
let idx=-1,left=0,tick=null,paused=false,ac=null,wl=null,seq=[];
function beep(f=880,d=.12){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;o.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(.25,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.start();o.stop(ac.currentTime+d)}catch(e){}}
function show(){
  const s=seq[idx];const e=RX.ex[s.k];
  $('rxtphase').textContent=s.ph==='prep'?'استعد 👀':s.ph==='work'?`شغل 🔥 · الدورة ${A(s.r+1)} من ${A(PLANX.rounds)}`:'راحة 😮‍💨 · الجاي:';
  $('rxt').dataset.ph=s.ph;
  $('rxtimg').innerHTML=`<img src="assets/ex/${s.k}-0.webp" alt=""><img src="assets/ex/${s.k}-1.webp" alt="">`;
  $('rxtname').textContent=e.n;$('rxttip').textContent=e.t;
  const nx=seq.slice(idx+1).find(x=>x.ph==='work');$('rxtnext').textContent=s.ph==='work'&&nx?'بعدها: '+RX.ex[nx.k].n:'';
  left=s.s;$('rxtnum').textContent=A(left);
  $('rxtprog').style.width=(idx/seq.length*100)+'%';
}
function go(i){if(i>=seq.length){done();return}idx=Math.max(0,i);show();if(seq[idx].ph==='work')beep(1040,.25)}
function loop(){if(paused)return;left--;if(left<=3&&left>0)beep(660,.1);if(left<=0){go(idx+1);return}$('rxtnum').textContent=A(left)}
function done(){clearInterval(tick);window.NFJ&&NFJ.award('rescue',{place:st.place});beep(1200,.4);setTimeout(()=>beep(1500,.5),250);
  $('rxt').dataset.ph='done';$('rxtphase').textContent='خلّصت! 🎉';$('rxtname').textContent='برافو، حافظت على يومك';$('rxttip').textContent='اشرب مية، وسجّل يومك في بطاقة تقدّمك.';$('rxtnum').textContent='✓';$('rxtnext').innerHTML='<a class="btn" href="progress.html">📈 سجّل تقدّمك</a>';$('rxtimg').innerHTML='';$('rxtprog').style.width='100%';$('rxtpause').hidden=true}
async function startT(){
  seq=[{k:PLANX.ex[0],ph:'prep',s:10,r:0},...PLANX.steps];paused=false;$('rxtpause').hidden=false;$('rxtpause').textContent='⏸ إيقاف مؤقت';
  $('rxt').hidden=false;document.body.style.overflow='hidden';go(0);clearInterval(tick);tick=setInterval(loop,1000);
  try{wl=await navigator.wakeLock.request('screen')}catch(e){}
}
function closeT(){clearInterval(tick);$('rxt').hidden=true;document.body.style.overflow='';try{wl&&wl.release()}catch(e){}}
$('rxtclose').addEventListener('click',closeT);
$('rxtpause').addEventListener('click',()=>{paused=!paused;$('rxtpause').textContent=paused?'▶ كمّل':'⏸ إيقاف مؤقت'});
$('rxtskip').addEventListener('click',()=>go(idx+1));
$('rxtprev').addEventListener('click',()=>go(idx-1));
document.addEventListener('keydown',e=>{if($('rxt').hidden)return;if(e.key==='Escape')closeT();if(e.key===' '){e.preventDefault();$('rxtpause').click()}});
}
