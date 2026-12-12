/* NutFit — «جدولي»: everything the visitor saved in one place (diet plan, training plan, InBody, results, progress dashboard).
   Reads the same nf_ / nut- keys the tools write; when signed in, acct.js keeps them in the account so they show on any device. */
{
const $=id=>document.getElementById(id),D=window.NFD;
const A=(n,d=0)=>Number(n||0).toLocaleString('ar-EG',{minimumFractionDigits:d,maximumFractionDigits:d});
const A1=n=>A(Math.round(n*10)/10,(Math.round(n*10)%10)?1:0);
const get=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}};
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fd=t=>new Date(t).toLocaleDateString('ar-EG',{day:'numeric',month:'short',year:'numeric'});
const fdS=t=>new Date(t).toLocaleDateString('ar-EG',{day:'numeric',month:'short'});
const ts=d=>typeof d==='number'?d:new Date(String(d).slice(0,10)+'T12:00:00').getTime();
const arr=v=>Array.isArray(v)?v:[];
const GOAL={lose:'خسارة دهون',muscle:'بناء عضل',recomp:'دهون أقل وعضل أكتر',health:'لياقة وصحة',keep:'تثبيت',gain:'زيادة'};
const PLACE={g:'الجيم',d:'البيت بدمبلز',b:'البيت من غير أدوات'};
const WD=['السبت','الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة'];

/* ---------- data ---------- */
function data(){
  const diet=D.MY.diet(),train=D.MY.train(),sheets=D.MY.sheets();
  const ib=arr(get('nf_ibhist',[])).filter(m=>m&&m.d&&+m.w>0).sort((a,b)=>a.d<b.d?-1:1);
  const prog=arr(get('nf_prog',[])).filter(x=>x&&x.t&&+x.w>0);
  const wlog=arr(get('nf_wlog',[])).filter(x=>x&&x.d&&+x.w>0);
  const lift=arr((get('nf_lift',{})||{}).sessions).filter(x=>x&&x.t);
  const reps=arr(get('nf_reps_log',[])).filter(x=>x&&x.t);
  const labs=arr(get('nf_labs',[])).filter(x=>x&&x.d);
  // one weight per day from every place the user typed it (InBody, progress card, «يومي»)
  const W={};wlog.forEach(x=>W[String(x.d).slice(0,10)]=+x.w);prog.forEach(x=>W[new Date(x.t).toISOString().slice(0,10)]=+x.w);ib.forEach(x=>W[x.d]=+x.w);
  const weights=Object.keys(W).sort().map(d=>({x:ts(d),y:W[d]}));
  return {diet,train,sheets,ib,prog,lift,reps,labs,weights,has:!!(diet||train||sheets.length||ib.length||weights.length||lift.length||reps.length)};
}

/* ---------- tiny SVG line chart ---------- */
function chart(pts,unit,col='#259D4E',dec=1){
  if(pts.length<2)return pts.length?`<p class="mych0">قراءة واحدة: <b>${A1(pts[0].y)} ${unit}</b> (${fdS(pts[0].x)}). سجّل تاني عشان تشوف خط التطور.</p>`:'';
  const W=320,H=120,P=14,xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const sx=x=>W-P-(x1===x0?0.5:(x-x0)/(x1-x0))*(W-2*P),sy=y=>H-P-(y1===y0?0.5:(y-y0)/(y1-y0))*(H-2*P-12);
  const d=pts.map((p,i)=>(i?'L':'M')+sx(p.x).toFixed(1)+' '+sy(p.y).toFixed(1)).join(' ');
  const f=pts[0],l=pts[pts.length-1],ch=l.y-f.y;
  return `<svg class="mych" viewBox="0 0 ${W} ${H}" role="img" aria-label="من ${A1(f.y)} لـ ${A1(l.y)} ${unit}"><path d="${d} L${sx(l.x)} ${H-P} L${sx(f.x)} ${H-P}Z" fill="${col}" opacity=".1"/><path d="${d}" fill="none" stroke="${col}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${pts.map(p=>`<circle cx="${sx(p.x)}" cy="${sy(p.y)}" r="3.5" fill="#fff" stroke="${col}" stroke-width="2"/>`).join('')}<text x="${sx(l.x)}" y="${sy(l.y)-8}" text-anchor="middle">${A1(l.y)}</text></svg>
  <p class="mychl"><span>${fdS(f.x)}: ${A1(f.y)}</span><b class="${ch<0?'dn':ch>0?'up':''}">${ch>0?'↑':ch<0?'↓':'='} ${A1(Math.abs(ch))} ${unit}</b><span>${fdS(l.x)}: ${A1(l.y)}</span></p>`;
}
function bars(vals,labels){const mx=Math.max(1,...vals);return `<div class="mybars">${vals.map((v,i)=>`<span><i style="height:${Math.max(4,v/mx*100)}%" class="${v?'':'z'}"></i><b>${v?A(v):''}</b><small>${labels[i]}</small></span>`).join('')}</div>`}

/* ---------- sections ---------- */
function status(){const u=window.NFACCT&&NFACCT.user();const last=window.NFACCT?NFACCT.lastSync():0;
  return u?`<div class="mystat ok"><span>✅</span><div><b>محفوظ في حسابك${u.name?' يا '+esc(String(u.name).split(' ')[0]):''}</b><small>بتلاقي كل حاجة هنا على أي موبايل أو كمبيوتر تدخل منه بنفس الرقم.${last?' آخر حفظ: '+new Date(last).toLocaleTimeString('ar-EG',{hour:'numeric',minute:'2-digit'}):''}</small></div><button type="button" class="btn ghost" id="mysync">🔄 حدّث دلوقتي</button></div>`
   :`<div class="mystat warn"><span>⚠️</span><div><b>بياناتك محفوظة على الموبايل ده بس</b><small>لو فتحت من جهاز تاني أو متصفح تاني، أو التصفح الخفي، أو مسحت بيانات المتصفح، مش هتلاقيها. اعمل حساب مجاني برقم موبايلك عشان تتحفظ وتلاقيها في أي وقت.</small></div><a class="btn" href="account.html?next=my.html">اعمل حساب مجاني</a></div>`}
function tiles(x){
  const t=D.hasProfile()||x.diet?D.targets():null,k=x.diet?x.diet.k:t&&t.kcal;
  const w=x.weights.length?x.weights[x.weights.length-1].y:null,ib=x.ib[x.ib.length-1];
  const wk=Date.now()-7*864e5,n=x.lift.filter(s=>s.t>=wk).length+x.reps.filter(s=>s.t>=wk).length;
  return `<div class="mytiles"><a href="${x.diet?'inbody.html#saved':'index.html#calc'}"><small>سعراتك اليومية</small><b>${k?A(k):'—'}</b><em>${x.diet?'من نظامك':k?'من الحاسبة':'احسبها'}</em></a>
  <a href="progress.html"><small>وزنك الحالي</small><b>${w?A1(w):'—'}</b><em>${w?'كجم':'سجّله'}</em></a>
  <a href="inbody.html"><small>نسبة الدهون</small><b>${ib&&ib.pbf?A1(ib.pbf)+'٪':'—'}</b><em>${ib&&ib.pbf?'آخر InBody':'من InBody'}</em></a>
  <a href="lift.html"><small>تمارين آخر ٧ أيام</small><b>${A(n)}</b><em>جلسة</em></a></div>`}
function dietCard(x){const d=x.diet;
  if(!d||!d.html)return `<article class="mycard"><h2>🥗 نظامي الغذائي</h2><p class="myempty">لسه ماعملتش نظام أكل. صوّر ورقة InBody أو اكتب أرقامك، وهيتحفظ هنا تلقائي.</p><div class="ibact"><a class="btn" href="inbody.html">اعمل نظامي من InBody</a><a class="btn ghost" href="index.html#calc">احسب سعراتي</a></div></article>`;
  return `<article class="mycard"><h2>🥗 نظامي الغذائي <small>اتعمل ${fd(d.t)}</small></h2>
  <div class="mymac"><span><b>${A(d.k)}</b>سعر</span><span><b>${A(d.p)}</b>جم بروتين</span><span><b>${A(d.c)}</b>جم كارب</span><span><b>${A(d.f)}</b>جم دهون</span></div>
  <p class="mysub">الهدف: <b>${GOAL[d.goal]||'—'}</b>${d.w?` · الوزن وقتها ${A1(d.w)} كجم`:''}${d.pbf?` · الدهون ${A1(d.pbf)}٪`:''}</p>
  <details class="myfull"><summary>📖 شوف النظام كامل (٧ أيام)</summary><div class="mydoc">${d.html}</div></details>
  <div class="ibact"><a class="btn" href="inbody.html#saved">⬇ افتحه وحمّله PDF</a><a class="btn ghost" href="inbody.html">اعمل نظام جديد</a><a class="btn ghost" href="diary.html">سجّل أكلك النهارده</a></div></article>`}
function trainCard(x){const t=x.train;
  if(!t||!arr(t.P).length)return `<article class="mycard"><h2>🏋️ برنامج تمريني</h2><p class="myempty">لسه ماعملتش برنامج تمرين. اختار هدفك ومكانك وأيامك، والبرنامج هيتحفظ هنا.</p><div class="ibact"><a class="btn" href="training.html">صمّم برنامجي</a><a class="btn ghost" href="exercises.html">برامج جاهزة</a></div></article>`;
  const EXN=window.EXN||{};const o=t.o||{};
  const days=t.P.map((d,i)=>`<details class="trday"${i===0?' open':''}><summary><span class="dn">${esc(d.day)}</span><b>${esc(d.title)}</b><small>${A(arr(d.ex).length)} تمارين</small></summary><ol class="myex">${arr(d.ex).map(e=>`<li><img src="assets/ex/${esc(e.k)}-1.webp" alt="" loading="lazy" width="72" height="48"><b>${esc(EXN[e.k]||e.k)}</b><span>${A(e.sets)} × ${esc(e.reps)} · راحة ${esc(e.rest)}</span></li>`).join('')}</ol></details>`).join('');
  return `<article class="mycard"><h2>🏋️ برنامج تمريني <small>اتعمل ${fd(t.t)}</small></h2>
  <p class="mysub">${A(t.P.length)} أيام · ${GOAL[o.goal]||''} · ${PLACE[o.place]||''}${o.cp?' · 🏋️ كومباوند':''}</p>
  <div class="trweek">${WD.map(d=>{const z=t.P.find(p=>p.day===d);return `<span class="${z?'on':''}"><b>${d}</b>${z?esc(String(z.title).split(' (')[0]):'راحة'}</span>`}).join('')}</div>
  <div class="trdays">${days}</div>
  <div class="ibact"><a class="btn" href="training.html">افتحه بالصور والفيديو و PDF</a><a class="btn ghost" href="lift.html">📒 سجّل أوزانك</a><a class="btn ghost" href="reps.html">📷 عدّاد العدات</a></div></article>`}
function ibCard(x){const L=x.ib,S=x.sheets;
  if(!L.length&&!S.length)return `<article class="mycard"><h2>📄 InBody والقياسات</h2><p class="myempty">لما تصوّر ورقة InBody أو تسجّل قياس، هتلاقي الصورة والأرقام والمقارنة هنا.</p><div class="ibact"><a class="btn" href="inbody.html">صوّر ورقة InBody</a></div></article>`;
  const last=L[L.length-1],prev=L.length>1?L[L.length-2]:null,first=L[0];
  const row=(k,lab,u,good)=>{if(!last||!(+last[k]>0))return '';const b=prev&&+prev[k]>0?last[k]-prev[k]:null;const g=b==null||!b?'':(good==='dn'?b<0:b>0)?'ok':'bad';
    return `<tr><th>${lab}</th><td><b>${A1(+last[k])}</b> ${u}</td><td class="${g}">${b==null?'—':(b>0?'+':'')+A1(b)}</td>${L.length>2?`<td>${+first[k]>0?(last[k]-first[k]>0?'+':'')+A1(last[k]-first[k]):'—'}</td>`:''}</tr>`};
  return `<article class="mycard"><h2>📄 InBody والقياسات <small>${L.length?A(L.length)+' قياس':''}</small></h2>
  ${last?`<table class="mytbl"><thead><tr><th></th><th>آخر قياس (${fdS(ts(last.d))})</th><th>عن اللي قبله</th>${L.length>2?'<th>من البداية</th>':''}</tr></thead><tbody>${row('w','الوزن','كجم','dn')}${row('smm','العضلات','كجم','up')}${row('bfm','كتلة الدهون','كجم','dn')}${row('pbf','نسبة الدهون','٪','dn')}${row('vfl','دهون الأحشاء','','dn')}</tbody></table>`:''}
  ${S.length?`<h3 class="myh3">📎 صور الورق اللي رفعتها</h3><div class="mysheets">${S.slice().reverse().map((s,i)=>`<button type="button" data-sh="${S.length-1-i}"><img src="${s.img}" alt="ورقة InBody ${fdS(s.t)}"><small>${fdS(s.t)}</small></button>`).join('')}</div>`:''}
  <div class="ibact"><a class="btn" href="inbody.html#ibh">قارن قياساتك بالتفصيل</a><a class="btn ghost" href="inbody.html">ضيف قياس جديد</a></div></article>`}
function dash(x){
  const pbf=x.ib.filter(m=>+m.pbf>0).map(m=>({x:ts(m.d),y:+m.pbf})),smm=x.ib.filter(m=>+m.smm>0).map(m=>({x:ts(m.d),y:+m.smm}));
  // sessions per week (last 8 weeks): lifting log + camera rep counter
  const now=Date.now(),wk=[],lab=[];for(let i=7;i>=0;i--){const a=now-(i+1)*7*864e5,b=now-i*7*864e5;wk.push(x.lift.filter(s=>s.t>a&&s.t<=b).length+x.reps.filter(s=>s.t>a&&s.t<=b).length);lab.push(i?('-'+A(i)):'الأسبوع ده')}
  const any=x.weights.length||pbf.length||smm.length||wk.some(Boolean);
  if(!any)return `<article class="mycard"><h2>📈 لوحة تطوري</h2><p class="myempty">سجّل وزنك أو قياس InBody أو تمرينك، والرسوم هتظهر هنا وتتحدّث لوحدها مع كل حاجة تعملها.</p><div class="ibact"><a class="btn" href="progress.html">سجّل وزني</a><a class="btn ghost" href="today.html">لوحة يومي</a></div></article>`;
  return `<article class="mycard wide"><h2>📈 لوحة تطوري <small>بتتحدّث لوحدها</small></h2><div class="mydash">
  ${x.weights.length?`<div><h3>⚖️ الوزن</h3>${chart(x.weights.slice(-30),'كجم')}</div>`:''}
  ${pbf.length?`<div><h3>🔥 نسبة الدهون</h3>${chart(pbf,'٪','#E08A00')}</div>`:''}
  ${smm.length?`<div><h3>💪 كتلة العضلات</h3>${chart(smm,'كجم','#2a6fdb')}</div>`:''}
  <div><h3>🏋️ جلسات التمرين في الأسبوع</h3>${bars(wk,lab)}<p class="mychl"><span>من سجل الحديد وعدّاد الكاميرا</span></p></div></div></article>`}
function activity(x){
  const ev=[];x.lift.slice(-20).forEach(s=>ev.push([s.t,'🏋️',`تمرين حديد: ${arr(s.ex).map(e=>esc(e.n)).slice(0,3).join('، ')}`,'lift.html']));
  const RN=(window.NFREP&&NFREP.EXS)||{};x.reps.slice(-20).forEach(s=>ev.push([s.t,'📷',`${esc((RN[s.type]||{}).n||s.type)}: ${A(s.n)} عدة${s.score!=null?' · تقييم '+A(s.score)+'/١٠٠':''}`,'reps.html']));
  x.prog.slice(-10).forEach(s=>ev.push([s.t,'⚖️',`سجّلت وزنك ${A1(s.w)} كجم`,'progress.html']));
  x.ib.slice(-10).forEach(s=>ev.push([ts(s.d),'📄',`قياس InBody: ${A1(s.w)} كجم${s.pbf?' · دهون '+A1(s.pbf)+'٪':''}`,'inbody.html#ibh']));
  x.labs.slice(-5).forEach(s=>ev.push([ts(s.d),'🩸','تحاليل دم','labs.html']));
  if(x.diet)ev.push([x.diet.t,'🥗','عملت نظام غذائي','inbody.html#saved']);if(x.train)ev.push([x.train.t,'🗓️','عملت برنامج تمرين','training.html']);
  ev.sort((a,b)=>b[0]-a[0]);if(!ev.length)return '';
  return `<article class="mycard"><h2>🕒 آخر نشاطي</h2><ul class="mylog">${ev.slice(0,8).map(([t,i,s,h])=>`<li><a href="${h}"><span>${i}</span><b>${s}</b><small>${fdS(t)}</small></a></li>`).join('')}</ul></article>`}
function backup(){return `<article class="mycard"><h2>💾 نسخة احتياطية</h2><p class="mysub">نزّل ملف فيه كل بياناتك على NutFit، وترجّعه في أي وقت أو على أي جهاز. ${window.NFACCT&&NFACCT.user()?'(حسابك بيحفظها لوحده، والملف ده زيادة أمان.)':'(أحسن حل إنك تعمل حساب، بس الملف ده كمان بيحميك.)'}</p>
  <div class="ibact"><button type="button" class="btn ghost" id="mybk">⬇ نزّل نسخة احتياطية</button><label class="btn ghost">⬆ رجّع من ملف<input type="file" id="myrs" accept=".json,application/json" hidden></label></div><p class="note" id="mybkmsg" role="status"></p></article>`}

function bindSync(){const s=$('mysync');if(s)s.onclick=()=>{s.disabled=true;s.textContent='⏳ بنحدّث…';NFACCT.syncNow().then(()=>{last=sig();render()}).catch(()=>{s.disabled=false;s.textContent='🔄 حدّث دلوقتي'})}}
function render(){
  const x=data();
  $('mystat').innerHTML=status();
  $('myapp').innerHTML=(x.has?'':`<div class="myhello"><b>👋 أهلًا بيك في «جدولي»</b><p>هنا هتلاقي كل حاجة بتعملها على الموقع محفوظة ومتحدّثة: نظامك الغذائي، وبرنامج تمرينك، وصور InBody، ونتايجك، ورسوم تطورك. ابدأ بأي أداة تحت، وارجع هنا في أي وقت.</p></div>`)
    +tiles(x)+'<div class="mygrid">'+dietCard(x)+trainCard(x)+dash(x)+ibCard(x)+activity(x)+backup()+'</div>';
  bindSync();
  document.querySelectorAll('[data-sh]').forEach(b=>b.onclick=()=>{const sh=D.MY.sheets()[+b.dataset.sh];if(!sh)return;$('mydi').src=sh.img;$('mydt').textContent='ورقة InBody · '+fd(sh.t);try{$('mydlg').showModal()}catch(e){$('mydlg').setAttribute('open','')}});
  $('mybk').onclick=()=>{const o={app:'NutFit',v:1,at:new Date().toISOString(),data:{}};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(/^(nf|nut-)/.test(k)&&k.indexOf('nf__')!==0&&!/^nf_(adm|clinic|gate|sp)$/.test(k))o.data[k]=localStorage.getItem(k)}
    const b=new Blob([JSON.stringify(o)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='NutFit-backup-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);$('mybkmsg').textContent='✅ نزل الملف. احتفظ بيه في مكان آمن.'};
  $('myrs').onchange=e=>{const f=e.target.files&&e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const o=JSON.parse(r.result);if(!o||o.app!=='NutFit'||!o.data)throw 0;const ks=Object.keys(o.data).filter(k=>/^(nf|nut-)/.test(k)&&k.indexOf('nf__')!==0&&typeof o.data[k]==='string');
      if(!ks.length)throw 0;if(!confirm('هنرجّع '+A(ks.length)+' عنصر من النسخة الاحتياطية ونستبدل اللي على الجهاز بيهم. موافق؟'))return;ks.forEach(k=>{try{localStorage.setItem(k,o.data[k])}catch(_){}});$('mybkmsg').textContent='✅ رجّعنا بياناتك.';render()}catch(_){$('mybkmsg').textContent='⚠️ الملف ده مش نسخة NutFit صحيحة.'}};r.readAsText(f);e.target.value=''};
}
const close=()=>{try{$('mydlg').close()}catch(e){$('mydlg').removeAttribute('open')}};
$('mydx').onclick=close;$('mydlg').addEventListener('click',e=>{if(e.target===$('mydlg'))close()});
// re-draw only when the saved data actually changed (the account sync fires often)
const SIGK=['nf_my_diet','nf_my_train','nf_my_ibimg','nf_ibhist','nf_prog','nf_wlog','nf_lift','nf_reps_log','nf_labs','nut-calc','nf_targets'];
const sig=()=>SIGK.map(k=>{const v=localStorage.getItem(k);return v?v.length+':'+v.slice(-24):'0'}).join('|')+(window.NFACCT&&NFACCT.user()?'u':'g');
let last=sig();render();
const re=()=>{const s=sig();if(s!==last){last=s;render()}else{const st=$('mystat');if(st&&window.NFACCT)st.innerHTML=status(),bindSync()}};
document.addEventListener('nf:acct',re);
addEventListener('storage',e=>{if(e.key&&/^(nf|nut-)/.test(e.key))re()});
addEventListener('pageshow',e=>{if(e.persisted)render()});
}
