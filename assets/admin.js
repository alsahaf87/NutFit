/* NutFit owner dashboard */
{
const $=id=>document.getElementById(id);
const A=n=>Number(n||0).toLocaleString('ar-EG');
const EV={wa:'💬 ضغطات واتساب',chat:'🤖 رسايل للمساعد الذكي',inbody:'🥗 أنظمة أكل (InBody)',train:'🏋️ برامج تمرين',plate:'📸 تحليل أطباق',rescue:'🆘 خطط إنقاذ مكتملة',prog:'📈 بطاقات تقدّم',read:'📚 قراءة مقالات/إصابات',ch:'🎯 تحديات مكتملة',pdf:'📄 تحميل PDF',share:'📤 مشاركات'};
const PG={'/':'الرئيسية','/inbody':'نظامك من InBody','/exercises':'التمارين','/recipes':'الوصفات','/injuries':'الإصابات','/training':'صمّم برنامجك','/pricing':'الاشتراكات','/supplements':'المكملات','/articles':'المقالات','/about':'عن الدكتور','/start':'ابدأ رحلتك','/plate':'صوّر طبقك','/foods':'جدول الأكلات','/tools':'الحاسبات','/rescue':'خطة الإنقاذ','/progress':'بطاقة التقدّم','/me':'رحلتي','/book':'احجز','/nutrition':'نظام التغذية','/privacy':'الخصوصية','/terms':'الشروط','/references':'المراجع'};
const CT={SA:'🇸🇦 السعودية',EG:'🇪🇬 مصر',AE:'🇦🇪 الإمارات',KW:'🇰🇼 الكويت',QA:'🇶🇦 قطر',BH:'🇧🇭 البحرين',OM:'🇴🇲 عمان',JO:'🇯🇴 الأردن',US:'🇺🇸 أمريكا',GB:'🇬🇧 بريطانيا',DE:'🇩🇪 ألمانيا',IQ:'🇮🇶 العراق',LY:'🇱🇾 ليبيا',MA:'🇲🇦 المغرب',DZ:'🇩🇿 الجزائر',TN:'🇹🇳 تونس',SD:'🇸🇩 السودان',YE:'🇾🇪 اليمن',LB:'🇱🇧 لبنان',SY:'🇸🇾 سوريا',PS:'🇵🇸 فلسطين',TR:'🇹🇷 تركيا','':'غير معروف'};
let days=7;
const key=()=>{try{return sessionStorage.getItem('nf_adm')||localStorage.getItem('nf_adm')||''}catch(e){return''}};
async function load(){
  const k=key();if(!k){$('adlogin').hidden=false;$('adbody').hidden=true;return}
  $('admsg').textContent='بنحمّل الأرقام…';
  let r,j;try{r=await fetch('/api/stats?days='+days,{headers:{authorization:'Bearer '+k},cache:'no-store'});j=await r.json()}catch(e){$('admsg').textContent='مشكلة في الاتصال.';return}
  if(r.status===401){try{sessionStorage.removeItem('nf_adm');localStorage.removeItem('nf_adm')}catch(e){}$('adlogin').hidden=false;$('adbody').hidden=true;$('aderr').textContent='كلمة السر غلط.';return}
  if(r.status===429){$('aderr').textContent='محاولات كتير غلط. استنى ١٥ دقيقة.';$('adlogin').hidden=false;return}
  if(j.setup){$('adlogin').hidden=true;$('adbody').hidden=false;$('admsg').innerHTML='⚙️ لوحة التحكم لسه محتاجة إعداد في Cloudflare: '+(j.setup.db?'':'<b>قاعدة البيانات (DB) مش متوصّلة.</b> ')+(j.setup.key?'':'<b>كلمة السر ADMIN_KEY مش متضافة.</b>');return}
  if(!r.ok){$('admsg').textContent='حصل خطأ: '+(j.detail||j.error);return}
  $('adlogin').hidden=true;$('adbody').hidden=false;$('admsg').textContent='';render(j)}
function bars(rows,lab,max){max=max||Math.max(1,...rows.map(r=>r.n));return rows.length?rows.map(r=>`<li><span>${lab(r)}</span><i style="width:${Math.max(2,r.n/max*100)}%"></i><b>${A(r.n)}</b></li>`).join(''):'<li class="empty">لسه مفيش بيانات</li>'}
function line(S){
  const W=760,H=220,P=30;if(!S.length)return '<p class="empty">لسه مفيش بيانات</p>';
  const all=[];for(let i=days-1;i>=0;i--){const d=new Date(Date.now()+3*36e5-i*864e5).toISOString().slice(0,10);const x=S.find(s=>s.day===d)||{day:d,views:0,visitors:0};all.push(x)}
  const mx=Math.max(1,...all.map(s=>+s.views)),X=i=>W-P-(i*(W-2*P)/Math.max(1,all.length-1)),Y=v=>H-P-(v/mx*(H-2*P));
  const pl=k=>all.map((s,i)=>`${X(i)},${Y(+s[k]||0)}`).join(' ');
  const lbl=all.map((s,i)=>(all.length<=10||i%Math.ceil(all.length/8)===0)?`<text x="${X(i)}" y="${H-8}" text-anchor="middle">${s.day.slice(8)}/${s.day.slice(5,7)}</text>`:'').join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="adline"><line x1="${P}" x2="${W-P}" y1="${H-P}" y2="${H-P}" stroke="#dfe9e3"/><polyline points="${pl('views')}" fill="none" stroke="#9bd3ad" stroke-width="3"/><polyline points="${pl('visitors')}" fill="none" stroke="#259D4E" stroke-width="4" stroke-linejoin="round"/>${all.map((s,i)=>`<circle cx="${X(i)}" cy="${Y(+s.visitors||0)}" r="4" fill="#259D4E"><title>${s.day}: ${s.visitors} زائر، ${s.views} مشاهدة</title></circle>`).join('')}${lbl}<text x="${P}" y="16" text-anchor="start" class="mx" direction="rtl">أعلى يوم: ${A(mx)}</text></svg><p class="adleg"><i class="v"></i>زوار <i class="p"></i>مشاهدات صفحات</p>`}
function render(j){
  const t=j.tot,dv=Object.fromEntries((j.dev||[]).map(r=>[r.dev,+r.n])),dt=(dv.m||0)+(dv.d||0)+(dv.t||0)||1;
  $('adkpi').innerHTML=[['👥','زوار',t.visitors],['🆕','زوار جداد',t.newv],['📄','مشاهدات صفحات',t.views],['💬','ضغطات واتساب',t.wa],['📅','زوار النهاردة',j.today.visitors],['🟢','مشاهدات آخر ٣٠ دقيقة',j.live]].map(([i,l,v])=>`<div><span>${i}</span><b>${A(v)}</b><small>${l}</small></div>`).join('');
  $('adchart').innerHTML=line(j.series||[]);
  $('adpages').innerHTML=bars(j.pages||[],r=>PG[r.path]||r.path);
  $('adrefs').innerHTML=bars(j.refs||[],r=>r.ref);
  $('adctry').innerHTML=bars(j.ctry||[],r=>CT[r.ctry]||r.ctry);
  $('adevs').innerHTML=bars((j.evs||[]).filter(r=>EV[r.ev]),r=>EV[r.ev]);
  $('addev').innerHTML=`<div class="addv"><span style="width:${(dv.m||0)/dt*100}%" class="m"></span><span style="width:${(dv.d||0)/dt*100}%" class="d"></span><span style="width:${(dv.t||0)/dt*100}%" class="t"></span></div><p>📱 موبايل ${A(Math.round((dv.m||0)/dt*100))}٪ · 💻 كمبيوتر ${A(Math.round((dv.d||0)/dt*100))}٪ · تابلت ${A(Math.round((dv.t||0)/dt*100))}٪</p>`;
  $('adupd').textContent='آخر تحديث: '+new Date().toLocaleTimeString('ar-EG',{hour:'numeric',minute:'2-digit'});
}
$('adf').addEventListener('submit',e=>{e.preventDefault();const v=$('adk').value.trim();if(!v)return;try{sessionStorage.setItem('nf_adm',v);if(document.getElementById('adremember')&&document.getElementById('adremember').checked)localStorage.setItem('nf_adm',v);else localStorage.removeItem('nf_adm')}catch(err){}$('aderr').textContent='';$('adk').value='';load()});
$('adrange').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;days=+b.dataset.d;$('adrange').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));load()});
$('adref').addEventListener('click',load);
$('adout').addEventListener('click',()=>{try{sessionStorage.removeItem('nf_adm');localStorage.removeItem('nf_adm')}catch(e){}location.reload()});
load();setInterval(()=>{if(!document.hidden&&key())load()},120000);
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
