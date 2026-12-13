/* NutFit — step counter (accelerometer peak detection) + daily/weekly summary */
{
const $=id=>document.getElementById(id);
const A=(n,d=0)=>Number(n).toLocaleString('ar-EG',{minimumFractionDigits:d,maximumFractionDigits:d});
const KEY='nf_steps';
const SD=['أحد','اتنين','تلات','أربع','خميس','جمعة','سبت'];
const DAYS=['الأحد','الاتنين','التلات','الأربع','الخميس','الجمعة','السبت'];
let S={p:{w:0,h:0,s:'m',g:7000},d:{}};
try{const x=JSON.parse(localStorage.getItem(KEY)||'null');if(x&&x.d)S=Object.assign(S,x)}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
const dk=(t=new Date())=>t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
const day=k=>S.d[k]||(S.d[k]={s:0,m:0,k:0,km:0,ses:[]});
const W=()=>S.p.w||75, H=()=>S.p.h||(S.p.s==='f'?160:172);
/* stride (m) from height; longer when running */
const stride=c=>H()/100*(S.p.s==='f'?.413:.415)*(c>=140?1.3:c>=120?1.1:1);
/* ACSM metabolic equations: net VO2 = 0.1*v (walk) or 0.2*v (run), v in m/min; kcal = VO2*kg/1000*5 */
function burn(steps,sec){if(!steps||!sec)return{km:0,k:0};const min=sec/60,c=steps/min,dist=steps*stride(c),v=dist/min;const run=c>=140&&v>=134;const k=(run?.2:.1)*v*W()/1000*5*min;return{km:dist/1000,k}}
function addManual(k,steps){const c=100,b=burn(steps,steps/c*60),d=day(k);d.s+=steps;d.m+=steps/c*60;d.km+=b.km;d.k+=b.k}
function setTotal(k,steps){const d=day(k);const extra=steps-d.s;if(extra>0)addManual(k,extra);else{const r=steps/(d.s||1);d.s=steps;d.m*=r;d.km*=r;d.k*=r}}
/* URL import: steps.html?s=1234 (e.g. from an iOS Shortcut) */
try{const q=new URLSearchParams(location.search).get('s');if(q&&+q>0&&+q<100000){setTotal(dk(),Math.round(+q));save();history.replaceState(null,'',location.pathname)}}catch(e){}

/* ---------- profile ---------- */
['pW','pH','pS','pG'].forEach(id=>{const el=$(id),f={pW:'w',pH:'h',pS:'s',pG:'g'}[id];if(S.p[f])el.value=S.p[f];el.addEventListener('change',()=>{const v=el.tagName==='SELECT'&&f==='s'?el.value:+String(el.value).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));S.p[f]=v;save();render()})});

/* ---------- render ---------- */
function render(){
  const t=day(dk()),g=S.p.g||7000,pct=Math.min(1,t.s/g),C=2*Math.PI*86;
  $('stSteps').textContent=A(Math.round(t.s));$('stKm').textContent=A(t.km,t.km<10?1:0);$('stKcal').textContent=A(Math.round(t.k));$('stMin').textContent=A(Math.round(t.m/60));
  $('stGoalTxt').textContent=t.s>=g?'🎉 وصلت لهدفك!':'الهدف '+A(g);
  const arc=$('stArc');arc.style.strokeDasharray=C;arc.style.strokeDashoffset=C*(1-pct);arc.classList.toggle('done',t.s>=g);
  if(t.s>=g&&!t.aw){t.aw=1;save();window.NFJ&&NFJ.award('steps')}
  /* week */
  const now=new Date(),rows=[];let tot=0,act=0,best=0;
  for(let i=6;i>=0;i--){const d=new Date(now);d.setDate(now.getDate()-i);const k=dk(d),v=S.d[k]||{s:0,k:0,km:0,m:0};rows.push([d,v]);tot+=v.s;if(v.s>0)act++;best=Math.max(best,v.s)}
  const mx=Math.max(g,best)*1.1;
  const BH=150;
  $('stWeek').innerHTML=rows.map(([d,v],i)=>`<div class="${i===6?'td':''}${v.s>=g?' ok':''}"><small>${v.s?A(Math.round(v.s/100)/10,1)+'ك':''}</small><span class="bw"><i style="height:${Math.max(4,Math.round(v.s/mx*BH))}px"></i></span><b>${i===6?'اليوم':SD[d.getDay()]}</b></div>`).join('')+`<span class="gl" style="bottom:${26+Math.round(g/mx*BH)}px">الهدف ${A(g)}</span>`;
  const wk=rows.reduce((a,[,v])=>({k:a.k+v.k,km:a.km+v.km}),{k:0,km:0});
  $('stSum').innerHTML=`<div><b>${A(Math.round(tot))}</b><small>خطوة في الأسبوع</small></div><div><b>${A(Math.round(tot/7))}</b><small>متوسط اليوم</small></div><div><b>${A(wk.km,1)}</b><small>كيلو</small></div><div><b>${A(Math.round(wk.k))}</b><small>سعر</small></div><div><b>${A(rows.filter(([,v])=>v.s>=g).length)} / ٧</b><small>أيام وصلت للهدف</small></div>`;
  const ses=t.ses||[];
  $('stLog').innerHTML=ses.length?ses.slice().reverse().map(s=>`<div><span>${s.man?'➕':'🚶'}</span><b>${A(s.s)} خطوة</b><small>${new Date(s.t).toLocaleTimeString('ar-EG',{hour:'numeric',minute:'2-digit'})}${s.sec?' · '+A(Math.round(s.sec/60))+' د':''} · ${A(s.km,2)} كم · ${A(Math.round(s.k))} سعر</small></div>`).join(''):'<p class="note">لسه مافيش مشاوير النهارده. دوس «ابدأ المشي» وانزل اتمشّى 🚶</p>';
}

/* ---------- step detector ---------- */
const det={f:0,b:0,up:false,last:0,thr:.8,pk:0,pkAvg:1.8,buf:[],ok:false};
let L=null;/* live session */
function resetDet(){Object.assign(det,{f:0,b:0,up:false,last:0,thr:.8,pk:0,pkAvg:1.8,buf:[],ok:false,init:0})}
function onMotion(e){
  if(!L||L.paused)return;const a=e.accelerationIncludingGravity||e.acceleration;if(!a||a.x==null)return;
  const m=Math.hypot(a.x,a.y||0,a.z||0),t=e.timeStamp||performance.now();L.samples++;
  if(det.init<10){det.f=det.b=m;det.init++;return}
  det.f+=.35*(m-det.f);det.b+=.02*(m-det.b);const d=det.f-det.b;
  if(d>det.pk)det.pk=d;
  if(!det.up&&d>det.thr){det.up=true;det.pk=d}
  else if(det.up&&d<det.thr*.3){det.up=false;
    det.pkAvg=det.pkAvg*.85+det.pk*.15;det.thr=Math.min(3.5,Math.max(.5,det.pkAvg*.45));
    const dt=t-det.last;
    if(dt<250)return;                 /* too fast: noise */
    det.last=t;
    if(dt>2000){det.buf=[t];det.ok=false;return}   /* new walking bout */
    if(det.ok){step(1)}else{det.buf.push(t);if(det.buf.length>=4){det.ok=true;step(det.buf.length)}}
  }
}
function step(n){L.steps+=n;const t=performance.now();L.times.push(...Array(n).fill(t));if(L.lastStep&&t-L.lastStep<2500)L.act+=(t-L.lastStep)/1000;L.lastStep=t;liveUI()}
function liveUI(){
  const b=burn(L.steps,Math.max(L.act,1));
  $('lSteps').textContent=A(L.steps);$('lKm').textContent=A(b.km,2);$('lKcal').textContent=A(Math.round(b.k));
  const now=performance.now(),rec=L.times.filter(x=>now-x<10000);$('lCad').textContent=rec.length>4?A(Math.min(240,Math.round(rec.length*6))):'–';
  L.times=rec;
}
function clock(){if(!L||L.paused)return;L.el++;const s=L.el;$('lTime').textContent=A(Math.floor(s/60))+':'+A(Math.floor(s%60)).padStart(2,'٠');
  if(L.samples===0&&L.el===4){$('lHint').textContent='⚠️ موبايلك مش بيبعت بيانات الحركة. جرّب من كروم أو سفاري على الموبايل، أو أضف خطواتك يدوي.';$('lHint').classList.add('warn')}liveUI()}
let wl=null;
async function lock(){try{wl=await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!L)return;if(document.hidden){L.hid=Date.now()}else{lock();if(L.hid&&Date.now()-L.hid>3000){$('lHint').textContent='⚠️ العد وقف وإنت برا الصفحة. سيب الشاشة منوّرة والصفحة مفتوحة.';$('lHint').classList.add('warn')}L.hid=0}});
let endedAt=0;
async function start(){
  if(Date.now()-endedAt<2500)return;
  const DME=window.DeviceMotionEvent;
  if(!DME){msg('موبايلك أو متصفحك مش بيدعم حساس الحركة. تقدر تضيف خطواتك يدوي.');return}
  if(typeof DME.requestPermission==='function'){try{const r=await DME.requestPermission();if(r!=='granted'){msg('محتاجين إذن حساس الحركة عشان نعدّ. اقفل الصفحة وافتحها تاني واختار «سماح».');return}}catch(e){msg('محتاجين إذن حساس الحركة. دوس الزرار تاني واختار «سماح».');return}}
  resetDet();L={steps:0,act:0,el:0,samples:0,times:[],t:Date.now(),paused:false};
  addEventListener('devicemotion',onMotion);L.iv=setInterval(clock,1000);
  $('lHint').textContent='حط الموبايل في جيبك وامشي. سيب الشاشة منوّرة.';$('lHint').classList.remove('warn');$('lPause').textContent='⏸ إيقاف مؤقت';
  $('stLive').hidden=false;document.body.style.overflow='hidden';liveUI();lock();
}
function finish(){
  if(!L)return;endedAt=Date.now();
  /* swallow the release/click of the long-press so it can't hit the start button underneath */
  const eat=e=>{e.stopPropagation();e.preventDefault()};['click','pointerup','touchend'].forEach(x=>document.addEventListener(x,eat,true));setTimeout(()=>['click','pointerup','touchend'].forEach(x=>document.removeEventListener(x,eat,true)),900);
  const sb=$('stStart');sb.disabled=true;sb.textContent='✅ اتسجّل المشوار';setTimeout(()=>{sb.disabled=false;sb.textContent='🚶 ابدأ مشوار جديد'},2500);removeEventListener('devicemotion',onMotion);clearInterval(L.iv);try{wl&&wl.release()}catch(e){}
  $('stLive').hidden=true;document.body.style.overflow='';
  if(L.steps>0){const b=burn(L.steps,Math.max(L.act,1)),d=day(dk());d.s+=L.steps;d.m+=L.act;d.km+=b.km;d.k+=b.k;(d.ses=d.ses||[]).push({t:L.t,s:L.steps,sec:Math.round(L.act),km:b.km,k:b.k});save();
    if(L.steps>=300&&window.NFJ)NFJ.award('walk');msg(`👏 برافو! ${A(L.steps)} خطوة، ${A(b.km,2)} كم، و${A(Math.round(b.k))} سعر.`)}
  else msg('ماعدّيناش خطوات المرة دي. اتأكد إن الشاشة منوّرة والموبايل معاك وإنت ماشي.');
  L=null;render();
}
function msg(t){$('stMsg').textContent=t;$('stMsg').scrollIntoView({block:'nearest',behavior:'smooth'})}
$('stStart').addEventListener('click',start);
$('lPause').addEventListener('click',()=>{if(!L)return;L.paused=!L.paused;$('lPause').textContent=L.paused?'▶ كمّل':'⏸ إيقاف مؤقت';$('stLph').textContent=L.paused?'⏸ متوقف مؤقتًا':'🚶 بنعدّ خطواتك…'});
/* long-press to end (avoids pocket taps) */
{const b=$('lEnd');let tm=null;const down=e=>{e.preventDefault();b.classList.add('hold');tm=setTimeout(()=>{b.classList.remove('hold');finish()},900)},up=()=>{clearTimeout(tm);b.classList.remove('hold')};
 b.addEventListener('pointerdown',down);['pointerup','pointerleave','pointercancel'].forEach(x=>b.addEventListener(x,up));b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')finish()});b.addEventListener('contextmenu',e=>e.preventDefault())}

/* ---------- manual add ---------- */
let mode='total';
$('aMode').addEventListener('click',e=>{const x=e.target.closest('button');if(!x)return;mode=x.dataset.v;$('aMode').querySelectorAll('button').forEach(y=>y.setAttribute('aria-pressed',y===x))});
$('stAddBtn').addEventListener('click',()=>{const s=$('aDay');s.innerHTML='';for(let i=0;i<7;i++){const d=new Date();d.setDate(d.getDate()-i);s.add(new Option(i===0?'النهارده':i===1?'إمبارح':DAYS[d.getDay()]+' '+A(d.getDate()),dk(d)))}$('stAdd').hidden=false;$('aS').focus()});
$('aCancel').addEventListener('click',()=>$('stAdd').hidden=true);
$('stAddF').addEventListener('submit',e=>{e.preventDefault();const n=Math.round(+String($('aS').value).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)));if(!n||n<1)return;const k=$('aDay').value,d=day(k);
  const before={...d};if(mode==='total')setTotal(k,n);else addManual(k,n);
  const add=d.s-before.s;if(add>0)(d.ses=d.ses||[]).push({t:Date.now(),s:Math.round(add),man:1,km:d.km-before.km,k:d.k-before.k});
  save();$('stAdd').hidden=true;$('aS').value='';render();msg(mode==='total'?'✅ اتسجّل إجمالي اليوم.':'✅ اتضافت الخطوات.')});
/* ---------- daily reminder (calendar) ---------- */
function remLinks(){const t=$('rT').value||'18:00',g=S.p.g||7000,[hh,mm]=t.split(':');
  $('rIcs').href='/api/ics?t='+encodeURIComponent(t)+'&g='+g;
  const d=new Date();d.setDate(d.getDate()+1);const ymd=dk(d).replace(/-/g,'');const e=new Date(d);e.setHours(+hh,+mm+30);
  const st=ymd+'T'+hh+mm+'00',en=dk(e).replace(/-/g,'')+'T'+String(e.getHours()).padStart(2,'0')+String(e.getMinutes()).padStart(2,'0')+'00';
  let tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(x){}
  const link=location.origin+'/steps?go=1';
  $('rGcal').href='https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent('🚶 وقت المشي مع NutFit')+'&dates='+st+'/'+en+(tz?'&ctz='+encodeURIComponent(tz):'')+'&recur='+encodeURIComponent('RRULE:FREQ=DAILY')+'&details='+encodeURIComponent('وقت المشي اليومي 💚\nهدفك '+A(g)+' خطوة.\nافتح عدّاد الخطوات: '+link)+'&location='+encodeURIComponent(link);
  try{localStorage.setItem('nf_walk_t',t)}catch(x){}}
try{const t=localStorage.getItem('nf_walk_t');if(t)$('rT').value=t}catch(x){}
$('rT').addEventListener('change',()=>{$('rQ').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===$('rT').value));remLinks()});
$('rQ').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$('rT').value=b.dataset.t;$('rQ').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));remLinks()});
$('rQ').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===$('rT').value));
['rIcs','rGcal'].forEach(id=>$(id).addEventListener('click',()=>{window.NFT&&NFT('walk_reminder');setTimeout(()=>msg('✅ لو ظهرلك «إضافة للتقويم» دوس عليها، وهيوصلك التذكير كل يوم.'),600)}));
document.getElementById('pG').addEventListener('change',remLinks);
remLinks();
/* ---------- push notifications ---------- */
const PS={ok:'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window,ios:/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),pwa:matchMedia('(display-mode: standalone)').matches||navigator.standalone===true};
const pmsg=t=>{$('rPushMsg').textContent=t};
const u8=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';const r=atob(s);return Uint8Array.from(r,c=>c.charCodeAt(0))};
function fmtT(t){let[h,m]=t.split(':').map(Number);const pm=h>=12;h=h%12||12;return A(h)+':'+A(String(m).padStart(2,'0'))+(pm?' م':' ص')}
async function getSub(){if(!PS.ok)return null;const r=await navigator.serviceWorker.getRegistration('/');return r?r.pushManager.getSubscription():null}
async function saveSub(sub){const r=await fetch('/api/push',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sub:sub.toJSON(),t:$('rT').value||'18:00',tzo:new Date().getTimezoneOffset(),goal:S.p.g||7000})});if(!r.ok)throw new Error('save '+r.status)}
async function pushUI(){const sub=await getSub().catch(()=>null);let on=!!sub&&Notification.permission==='granted';if(on&&sub){try{const r=await fetch('/api/push',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:sub.endpoint})});if(r.ok){const j=await r.json();if(j.prefs&&j.prefs.walk===false)on=false}}catch(e){}}
  $('rPushBtn').hidden=on;$('rPushOk').hidden=!on;$('rPushT').textContent=fmtT($('rT').value||'18:00');
  $('rIos').hidden=!(PS.ios&&!PS.pwa);if(PS.ios&&!PS.pwa)$('rPushBtn').hidden=true;
  if(!PS.ok&&!(PS.ios&&!PS.pwa)){$('rPushBtn').hidden=true;pmsg('متصفحك مش بيدعم الإشعارات. استخدم تذكير التقويم تحت.')}
  if(PS.ok&&Notification.permission==='denied'&&!on)pmsg('الإشعارات مقفولة للموقع من إعدادات المتصفح. فعّلها من إعدادات الموقع وارجع دوس الزرار.');}
$('rPushBtn').addEventListener('click',async()=>{const b=$('rPushBtn');b.disabled=true;pmsg('');
  try{const p=await Notification.requestPermission();if(p!=='granted'){pmsg('محتاجين توافق على الإشعارات عشان التذكير يوصلك.');return}
    const reg=await navigator.serviceWorker.register('/sw.js',{scope:'/'});await navigator.serviceWorker.ready;
    const k=await (await fetch('/api/push')).json();if(!k.key)throw new Error('key');
    let sub=await reg.pushManager.getSubscription();if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(k.key)});
    await saveSub(sub);window.NFT&&NFT('push_on');pmsg('🎉 تمام! هيوصلك أول تذكير في ميعادك.');}
  catch(e){pmsg('حصلت مشكلة في التفعيل. جرّب تاني بعد شوية، أو استخدم تذكير التقويم تحت.')}
  finally{b.disabled=false;pushUI()}});
$('rPushOff').addEventListener('click',async()=>{try{const sub=await getSub();if(sub){await fetch('/api/push',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sub:sub.toJSON(),walk:false,t:$('rT').value||'18:00',tzo:new Date().getTimezoneOffset()})})}}catch(e){}pmsg('اتوقف تذكير المشي. باقي تذكيراتك (المية والدوا) شغالة، وتقدر تتحكم فيها من «يومي».');pushUI()});
$('rPushTest').addEventListener('click',async()=>{const sub=await getSub();if(!sub)return;pmsg('بنبعت…');try{const r=await fetch('/api/push/test',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:sub.endpoint})});pmsg(r.ok?'✅ اتبعت! بص على إشعارات موبايلك.':'ماوصلش. جرّب توقف الإشعارات وتفعّلها تاني.')}catch(e){pmsg('ماوصلش. اتأكد إن النت شغال.')}});
async function resaveIfOn(){const sub=await getSub().catch(()=>null);if(sub){try{await saveSub(sub);pmsg('✅ اتغيّر ميعاد التذكير.')}catch(e){}}pushUI()}
$('rT').addEventListener('change',resaveIfOn);$('rQ').addEventListener('click',()=>setTimeout(resaveIfOn,0));$('pG').addEventListener('change',resaveIfOn);
pushUI();
/* opened from the reminder: steps?go=1 */
try{if(new URLSearchParams(location.search).get('go')){history.replaceState(null,'',location.pathname);const t=day(dk()),g=S.p.g||7000;
  $('stGo1p').textContent=t.s>0?`عملت ${A(Math.round(t.s))} خطوة لحد دلوقتي، فاضلك ${A(Math.max(0,g-Math.round(t.s)))} لهدفك. يلا نكمّل!`:`هدفك النهارده ${A(g)} خطوة. حط الموبايل في جيبك وابدأ.`;
  $('stGo1').hidden=false;$('stGo1b').addEventListener('click',()=>{$('stGo1').hidden=true;start()});$('stGo1x').addEventListener('click',()=>$('stGo1').hidden=true)}}catch(x){}
render();
window.NFSTEP={burn,det,onMotion,get L(){return L}};
}
