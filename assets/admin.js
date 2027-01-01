/* NutFit owner dashboard — accurate visits (counted on the server) + tool use (from the page) */
{
const $=id=>document.getElementById(id);
const A=n=>Number(n||0).toLocaleString('ar-EG');
const EV={wa:'💬 ضغطات واتساب',chat:'🤖 رسايل للمساعد الذكي',inbody:'🥗 أنظمة أكل (InBody)',train:'🏋️ برامج تمرين',plate:'📸 تحليل أطباق',rescue:'🆘 خطط إنقاذ مكتملة',prog:'📈 بطاقات تقدّم',read:'📚 قراءة مقالات/إصابات',ch:'🎯 تحديات مكتملة',pdf:'📄 تحميل PDF',share:'📤 مشاركات',journey:'🧭 رحلة البداية',say:'🗣️ سؤال بالصوت'};
const PG={'/':'🏠 الرئيسية','/inbody':'نظامك من InBody','/exercises':'التمارين','/recipes':'الوصفات','/injuries':'الإصابات','/training':'صمّم برنامجك','/pricing':'الاشتراكات','/supplements':'المكملات','/articles':'المقالات','/about':'عن الدكتور','/start':'ابدأ رحلتك','/plate':'صوّر طبقك','/foods':'جدول الأكلات','/tools':'الحاسبات','/rescue':'اليوم المزدحم','/progress':'بطاقة التقدّم','/me':'رحلتي','/book':'احجز استشارة','/nutrition':'نظام التغذية','/privacy':'الخصوصية','/terms':'الشروط','/references':'المراجع','/body':'شكّل جسمك','/diets':'الأنظمة الغذائية','/glp1':'رفيق حقن التخسيس','/labs':'صوّر تحاليلك','/steps':'عدّاد الخطوات','/hiit':'HIIT','/lift':'سجل الأوزان','/reps':'عدّاد العدّات','/today':'يومي','/my':'جدولي','/diary':'يومية الأكل','/gain':'زيادة الوزن','/kids':'تغذية الأطفال','/swap':'بدائل الأكل','/news':'الأخبار','/account':'الحساب'};
const PFX=[['/food/','🍽️ سعرات: '],['/recipe/','🥘 وصفة: '],['/exercise/','🏋️ تمرين: '],['/diet/','🥗 نظام: '],['/supplement/','💊 مكمل: '],['/articles/','📚 مقال: ']];
const pgName=p=>{if(PG[p])return PG[p];for(const[k,l]of PFX)if(p.startsWith(k))return l+decodeURIComponent(p.slice(k.length)).replace(/-/g,' ');return p};
const SRC={facebook:'📘 فيسبوك',instagram:'📸 إنستجرام',google:'🔎 جوجل',bing:'🔎 بينج',search:'🔎 محركات بحث تانية',youtube:'▶️ يوتيوب',pinterest:'📌 بينترست',snapchat:'👻 سناب شات',tiktok:'🎵 تيك توك',whatsapp:'💬 واتساب',telegram:'✈️ تليجرام',x:'𝕏 تويتر/إكس',ai:'🤖 ذكاء اصطناعي (ChatGPT…)',direct:'🔗 مباشر / واتساب / بدون مصدر'};
const srcName=s=>SRC[s]||(s.startsWith('site:')?'🌐 '+s.slice(5):'🏷️ '+s);
const CT={SA:'🇸🇦 السعودية',EG:'🇪🇬 مصر',AE:'🇦🇪 الإمارات',KW:'🇰🇼 الكويت',QA:'🇶🇦 قطر',BH:'🇧🇭 البحرين',OM:'🇴🇲 عمان',JO:'🇯🇴 الأردن',US:'🇺🇸 أمريكا',GB:'🇬🇧 بريطانيا',DE:'🇩🇪 ألمانيا',FR:'🇫🇷 فرنسا',NL:'🇳🇱 هولندا',IQ:'🇮🇶 العراق',LY:'🇱🇾 ليبيا',MA:'🇲🇦 المغرب',DZ:'🇩🇿 الجزائر',TN:'🇹🇳 تونس',SD:'🇸🇩 السودان',YE:'🇾🇪 اليمن',LB:'🇱🇧 لبنان',SY:'🇸🇾 سوريا',PS:'🇵🇸 فلسطين',TR:'🇹🇷 تركيا',PK:'🇵🇰 باكستان',IN:'🇮🇳 الهند',BD:'🇧🇩 بنجلاديش',PH:'🇵🇭 الفلبين',ID:'🇮🇩 إندونيسيا',CA:'🇨🇦 كندا','':'غير معروف'};
const LG={ar:'العربية',en:'English',ur:'اردو',bn:'বাংলা'};
let days=7,last=null;
const key=()=>{try{return sessionStorage.getItem('nf_adm')||localStorage.getItem('nf_adm')||''}catch(e){return''}};
function own(on){try{if(on){localStorage.setItem('nf_own','1');document.cookie='nf_own=1; Max-Age=31536000; Path=/; Secure; SameSite=Lax'}else{localStorage.removeItem('nf_own');document.cookie='nf_own=; Max-Age=0; Path=/; Secure; SameSite=Lax'}}catch(e){}}
const isOwn=()=>{try{return localStorage.getItem('nf_own')==='1'}catch(e){return false}};
async function load(){
  const k=key();if(!k){$('adlogin').hidden=false;$('adbody').hidden=true;return}
  $('admsg').textContent='بنحمّل الأرقام…';
  let r,j;try{r=await fetch('/api/stats?days='+days,{headers:{authorization:'Bearer '+k},cache:'no-store'});j=await r.json()}catch(e){$('admsg').textContent='مشكلة في الاتصال، جرّب تاني.';return}
  if(r.status===401){try{sessionStorage.removeItem('nf_adm');localStorage.removeItem('nf_adm')}catch(e){}$('adlogin').hidden=false;$('adbody').hidden=true;$('aderr').textContent='كلمة السر غلط.';return}
  if(r.status===429){$('aderr').textContent='محاولات كتير غلط. استنى ١٥ دقيقة.';$('adlogin').hidden=false;return}
  if(j.setup){$('adlogin').hidden=true;$('adbody').hidden=false;$('admsg').innerHTML='⚙️ لوحة التحكم لسه محتاجة إعداد في Cloudflare: '+(j.setup.db?'':'<b>قاعدة البيانات (DB) مش متوصّلة.</b> ')+(j.setup.key?'':'<b>كلمة السر ADMIN_KEY مش متضافة.</b>');return}
  if(!r.ok){$('admsg').textContent='حصل خطأ: '+(j.detail||j.error);return}
  if(!localStorage.getItem('nf_own_set')){own(true);try{localStorage.setItem('nf_own_set','1')}catch(e){}}
  $('adlogin').hidden=true;$('adbody').hidden=false;$('admsg').textContent='';last=j;render(j)}
function bars(rows,lab,opt){opt=opt||{};const max=Math.max(1,...rows.map(r=>+r.n));const tot=rows.reduce((s,r)=>s+(+r.n),0)||1;return rows.length?rows.map(r=>`<li><span title="${lab(r)}">${lab(r)}</span><i style="width:${Math.max(2,r.n/max*100)}%"></i><b>${A(r.n)}${opt.pct?`<small> ${A(Math.round(r.n/tot*100))}٪</small>`:''}</b></li>`).join(''):'<li class="empty">لسه مفيش بيانات</li>'}
function delta(now,before){if(!before)return now?'<em class="up">جديد</em>':'';const d=Math.round((now-before)/before*100);return `<em class="${d>=0?'up':'dn'}">${d>=0?'▲':'▼'} ${A(Math.abs(d))}٪</em>`}
function dayRows(j){const out=[];const ps=j.pvStart;for(let i=days-1;i>=0;i--){const d=new Date(Date.now()+3*36e5-i*864e5).toISOString().slice(0,10);const s=(j.series||[]).find(x=>x.day===d);const o=(j.evSeries||[]).find(x=>x.day===d);
  if(s||(ps&&d>=ps))out.push({day:d,visitors:+(s&&s.visitors)||0,views:+(s&&s.views)||0,old:false});else out.push({day:d,visitors:+(o&&o.visitors)||0,views:+(o&&o.views)||0,old:true})}return out}
function line(all){
  const W=760,H=230,P=32;if(!all.length)return '<p class="empty">لسه مفيش بيانات</p>';
  const mx=Math.max(1,...all.map(s=>s.views)),X=i=>W-P-(i*(W-2*P)/Math.max(1,all.length-1)),Y=v=>H-P-(v/mx*(H-2*P));
  const pl=k=>all.map((s,i)=>`${X(i)},${Y(s[k])}`).join(' ');
  const bw=Math.max(3,Math.min(26,(W-2*P)/all.length*.55));
  const lbl=all.map((s,i)=>(all.length<=10||i%Math.ceil(all.length/8)===0)?`<text x="${X(i)}" y="${H-8}" text-anchor="middle">${s.day.slice(8)}/${s.day.slice(5,7)}</text>`:'').join('');
  const grid=[.25,.5,.75,1].map(f=>`<line x1="${P}" x2="${W-P}" y1="${Y(mx*f)}" y2="${Y(mx*f)}" stroke="#eef3f0"/><text x="4" y="${Y(mx*f)-3}" text-anchor="start" class="gy">${A(Math.round(mx*f))}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="adline">${grid}<line x1="${P}" x2="${W-P}" y1="${H-P}" y2="${H-P}" stroke="#dfe9e3"/>${all.map((s,i)=>`<rect x="${X(i)-bw/2}" y="${Y(s.views)}" width="${bw}" height="${H-P-Y(s.views)}" rx="3" fill="${s.old?'#e3e8e5':'#cfe9d8'}"><title>${s.day}: ${s.views} مشاهدة</title></rect>`).join('')}<polyline points="${pl('visitors')}" fill="none" stroke="#259D4E" stroke-width="3.5" stroke-linejoin="round"/>${all.map((s,i)=>`<circle cx="${X(i)}" cy="${Y(s.visitors)}" r="4.5" fill="${s.old?'#9aa8a0':'#259D4E'}"><title>${s.day}: ${s.visitors} زائر، ${s.views} مشاهدة${s.old?' (العداد القديم)':''}</title></circle>`).join('')}${lbl}</svg><p class="adleg"><i class="v"></i>زوار <i class="p"></i>مشاهدات صفحات${all.some(s=>s.old)?' <i class="o"></i>أيام العداد القديم (أقل دقة)':''}</p>`}
function hours(rows){const m=Object.fromEntries(rows.map(r=>[+r.hr,+r.n]));const mx=Math.max(1,...Object.values(m));let best=0;for(let h=0;h<24;h++)if((m[h]||0)>(m[best]||0))best=h;
  const lab=h=>{const x=h%12||12;return A(x)+(h<12?'ص':'م')};
  return `<div class="adhrs">${Array.from({length:24},(_,h)=>`<div title="${lab(h)}: ${m[h]||0} زائر"><i style="height:${Math.max(3,(m[h]||0)/mx*100)}%" class="${h===best&&m[h]?'b':''}"></i><span>${h%3===0?lab(h):''}</span></div>`).join('')}</div>${m[best]?`<p class="note">⏰ أكتر وقت الناس بتدخل فيه: <b>${lab(best)}</b> بتوقيت السعودية — انشر قبله بساعة.</p>`:''}`}
function render(j){
  const t=j.tot,p=j.prev,dv=Object.fromEntries((j.dev||[]).map(r=>[r.dev,+r.n])),dt=(dv.m||0)+(dv.d||0)+(dv.t||0)||1;
  const first=!j.pvStart;
  const K=[['👥','زوار',t.visitors,delta(t.visitors,p.visitors)],['🚪','زيارات (دخلات للموقع)',t.visits,delta(t.visits,p.visits)],['📄','مشاهدات صفحات',t.views,delta(t.views,p.views)],['📅','زوار النهاردة',j.todayV.visitors,`<em class="nt">امبارح لحد دلوقتي: ${A(j.yestSame)}</em>`],['💬','ضغطات واتساب',t.wa,''],['🆕','أول مرة يدخلوا',t.newv,'']];
  $('adkpi').innerHTML=K.map(([i,l,v,d])=>`<div><span>${i}</span><b>${A(v)}</b><small>${l}</small>${d||''}</div>`).join('');
  $('adlive').innerHTML=`<span class="dot${j.live?' on':''}"></span><b>${A(j.live)}</b> موجودين على الموقع دلوقتي <small>(آخر ٥ دقايق) · ${A(j.live30)} في آخر نص ساعة</small>`;
  $('adchart').innerHTML=line(dayRows(j));
  $('adhours').innerHTML=hours(j.hours||[]);
  $('adsrc').innerHTML=bars(j.srcs||[],r=>srcName(r.src),{pct:1});
  $('adland').innerHTML=bars(j.lands||[],r=>pgName(r.path));
  $('adpages').innerHTML=bars((j.pages||[]).map(r=>({path:r.path,n:r.n,u:r.u})),r=>pgName(r.path));
  $('adctry').innerHTML=bars(j.ctry||[],r=>CT[r.ctry]||r.ctry,{pct:1});
  $('adlang').innerHTML=bars(j.lang||[],r=>LG[r.lang]||r.lang,{pct:1});
  $('adevs').innerHTML=bars((j.evs||[]).filter(r=>EV[r.ev]),r=>EV[r.ev]);
  $('addev').innerHTML=`<div class="addv"><span style="width:${(dv.m||0)/dt*100}%" class="m"></span><span style="width:${(dv.d||0)/dt*100}%" class="d"></span><span style="width:${(dv.t||0)/dt*100}%" class="t"></span></div><p>📱 موبايل ${A(Math.round((dv.m||0)/dt*100))}٪ · 💻 كمبيوتر ${A(Math.round((dv.d||0)/dt*100))}٪ · تابلت ${A(Math.round((dv.t||0)/dt*100))}٪</p>`;
  $('adnew').hidden=!(first||(j.pvStart&&j.pvStart>j.since));
  if(j.pvStart)$('adnew').innerHTML=`ℹ️ العداد الدقيق الجديد شغال من <b>${new Date(j.pvStart+'T12:00:00').toLocaleDateString('ar-EG',{day:'numeric',month:'long'})}</b>. الأيام اللي قبله معروضة بالعداد القديم (بالرمادي) وكان بيفوّت ناس.`;
  $('adupd').textContent='آخر تحديث: '+new Date().toLocaleTimeString('ar-EG',{hour:'numeric',minute:'2-digit'});
  $('adown').checked=isOwn();
}
$('adf').addEventListener('submit',e=>{e.preventDefault();const v=$('adk').value.trim();if(!v)return;try{sessionStorage.setItem('nf_adm',v);if(document.getElementById('adremember')&&document.getElementById('adremember').checked)localStorage.setItem('nf_adm',v);else localStorage.removeItem('nf_adm')}catch(err){}$('aderr').textContent='';$('adk').value='';load()});
$('adrange').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;days=+b.dataset.d;$('adrange').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));load()});
$('adref').addEventListener('click',load);
$('adown').addEventListener('change',e=>{own(e.target.checked);try{localStorage.setItem('nf_own_set','1')}catch(err){}});
$('adout').addEventListener('click',()=>{try{sessionStorage.removeItem('nf_adm');localStorage.removeItem('nf_adm')}catch(e){}location.reload()});
load();setInterval(()=>{if(!document.hidden&&key())load()},60000);
}

/* ---- push broadcast ---- */
(function(){const f=document.getElementById('adpf');if(!f)return;const $=i=>document.getElementById(i);
const K=()=>{try{return sessionStorage.getItem('nf_adm')||localStorage.getItem('nf_adm')||''}catch(e){return''}};
const H=()=>({'Authorization':'Bearer '+K(),'Content-Type':'application/json'});
async function count(){try{const r=await fetch('/api/push/broadcast',{headers:H()});if(r.ok){const j=await r.json();$('adpsubs').textContent='· '+Number(j.subs).toLocaleString('ar-EG')+' مشترك'}}catch(e){}}
(function waitLogin(n){if(!$('adbody').hidden&&K())count();else if(n<240)setTimeout(()=>waitLogin(n+1),500)})(0);
f.addEventListener('submit',async e=>{e.preventDefault();const t=$('adpt').value.trim(),b=$('adpb').value.trim();if(!t||!b)return;
 if(!confirm('هيتبعت الإشعار ده لكل المشتركين. متأكد؟'))return;
 $('adpgo').disabled=true;let sent=0,gone=0,after='';$('adpmsg').textContent='بنبعت…';
 try{for(let i=0;i<200;i++){const r=await fetch('/api/push/broadcast',{method:'POST',headers:H(),body:JSON.stringify({title:t,body:b,url:$('adpu').value,after})});const j=await r.json();if(!r.ok)throw new Error(j.error||r.status);sent+=j.sent;gone+=j.gone;$('adpmsg').textContent='اتبعت لـ '+sent.toLocaleString('ar-EG')+'…';if(!j.next)break;after=j.next}
  $('adpmsg').textContent='✅ اتبعت لـ '+sent.toLocaleString('ar-EG')+' مشترك'+(gone?' (واتشال '+gone.toLocaleString('ar-EG')+' اشتراك قديم)':'');f.reset();count()}
 catch(err){$('adpmsg').textContent='حصلت مشكلة: '+err.message}finally{$('adpgo').disabled=false}});})();
