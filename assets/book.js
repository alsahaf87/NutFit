/* NutFit — contact form: collects the client's details, then opens WhatsApp with one complete message.
   Every "talk to the doctor" button on the site lands here (NF.waLink in common.js); #m= carries what the visitor did on the site. */
{
const $=i=>document.getElementById(i);
const lat=s=>String(s==null?'':s).replace(/[٠-٩]/g,d=>d.charCodeAt(0)-0x660).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-0x6F0).replace(/[٫,،]/g,'.').trim();
const val=i=>$(i).value.trim().replace(/\s+/g,' ');
const n=i=>{const s=lat($(i).value);return /^\d+(\.\d+)?$/.test(s)?+s:NaN};
const get=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}')||{}}catch(e){return{}}};
let sex='',goal='',act='',extra='';
/* what the visitor did on the site */
const rd=()=>{const m=/^#m=(.*)$/.exec(location.hash);if(!m)return;let t='';try{t=decodeURIComponent(m[1])}catch(e){}
  try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
  t=t.replace(/^أهلًا د\. محمد\s*(👋)?[،,.]?\s*/,'').trim().slice(0,1500);extra=t;$('bkx').hidden=!t;$('bkxt').textContent=t;
  if(t)[...$('bp').options].forEach(o=>{if(o.value&&t.includes(o.value))o.selected=true})};
rd();
const pre=new URLSearchParams(location.search).get('plan');if(pre)[...$('bp').options].forEach(o=>{if(o.value===pre)o.selected=true});
/* already typed in the calculator or the quiz? don't ask twice */
const q=get('nut-quiz'),c=get('nut-calc');
const pick=k=>c[k]||q[k]||'';
$('ba').value=pick('age');$('bh').value=pick('h');$('bw').value=pick('w');$('bt').value=q.tw||'';
const press=(id,v)=>$(id).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));
if(c.w||q.w){const s=c.sex||q.sex;sex=s==='m'?'ذكر':s==='f'?'أنثى':'';press('bsex',sex)}
const R={ba:[1,100],bh:[45,230],bw:[2,350],bt:[2,350]};
const okN=i=>{const v=n(i);return v>=R[i][0]&&v<=R[i][1]};
const E={bn:'اكتب اسمك',bsex:'اختار النوع',ba:'اكتب العمر بالسنين (من 1 لـ 100)',bh:'اكتب الطول بالسنتيمتر (زي 170)',bw:'اكتب الوزن بالكيلو (زي 75)',bt:'راجع الوزن المستهدف أو سيبه فاضي',bg:'اختار هدفك'};
const ok={bn:()=>!!val('bn'),bsex:()=>!!sex,ba:()=>okN('ba'),bh:()=>okN('bh'),bw:()=>okN('bw'),bt:()=>!$('bt').value.trim()||okN('bt'),bg:()=>!!goal};
const LN={en:'English',ur:'اردو',bn:'বাংলা'}[(window.NFI18N&&NFI18N.lang)||'ar'];
/* bilingual labels when the visitor reads another language, so both sides understand the message */
const B=(a,e)=>LN?a+' / '+e:a;
function msg(){
  const L=[],f=(i,u)=>okN(i)?n(i)+' '+u:'…',add=(e,a,en,v)=>{if(v)L.push(`${e} ${B(a,en)}: *${v}*`)};
  L.push('💚 *طلب متابعة جديد | NutFit* 💚','','أهلًا د. محمد 👋',`أنا *${val('bn')||'…'}*، ويلا نبدأ الرحلة 💪`,'','📋 *'+B('بياناتي','My details')+'*');
  add('👤','النوع','Sex',sex||'…');add('🎂','العمر','Age',f('ba','سنة'));add('📏','الطول','Height',f('bh','سم'));add('⚖️','الوزن','Weight',f('bw','كجم'));
  if($('bt').value.trim()&&okN('bt'))add('🏁','نفسي أوصل لـ','Target',f('bt','كجم'));
  if(okN('ba')&&n('ba')>=18&&okN('bh')&&okN('bw')&&n('bh')>=120&&!/حمل/.test(goal))add('📊','مؤشر كتلة الجسم','BMI',(n('bw')/Math.pow(n('bh')/100,2)).toFixed(1));
  L.push('','🎯 *'+B('هدفي','My goal')+'*',goal||'…');
  if(act)L.push(act);if($('bp').value)add('📦','الباقة','Plan',$('bp').value);
  const h=[['🩺','أمراض','Illnesses','bill'],['💊','أدوية ومكملات','Medicines','bmed'],['🥜','حساسية / أكل مش بحبه','Allergies / dislikes','bal']].filter(x=>val(x[3]));
  L.push('','🩺 *'+B('صحتي','My health')+'*');if(h.length)h.forEach(x=>add(x[0],x[1],x[2],val(x[3])));else L.push('ماكتبتش أمراض أو أدوية');
  if(val('bx'))L.push('','💬 *'+B('رسالتي للدكتور','My message')+'*',val('bx'));
  if(extra)L.push('','📎 *'+B('من الموقع','From the site')+'*',extra);
  if(LN)L.push('','🌐 اللغة / Language: *'+LN+'*');
  L.push('','✨ في انتظار ردك يا دكتور 🙏');
  return L.join('\n');
}
const esc=s=>s.replace(/[&<>]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[x]));
function up(){
  $('bpv').innerHTML=esc(msg()).replace(/\*([^*\n]+)\*/g,'<b>$1</b>');
  const k=['bn','bsex','ba','bh','bw','bg'],d=k.filter(x=>ok[x]()).length;
  $('bkbar').style.width=Math.max(6,d/k.length*100)+'%';
  $('bkt').textContent=d===6?'✅ جاهز! ابعت رسالتك':d>=4?'🔥 فاضل حاجة بسيطة':d>=1?'💪 تمام، كمّل':'👋 يلا نبدأ، دقيقة واحدة بس';
}
function mark(k,bad){const e=$(k+'e'),i=$(k);e.textContent=bad?E[k]:'';if(i.tagName==='INPUT'){i.classList.toggle('bad',bad);i.setAttribute('aria-invalid',bad)}}
const wire=(id,set)=>$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;set(b.dataset.v);press(id,id==='bact'?act:b.dataset.v);if(E[id])mark(id,false);up()});
wire('bsex',v=>sex=v);wire('bg',v=>goal=v);wire('bact',v=>act=act===v?'':v);
$('bf').addEventListener('input',e=>{const k=e.target.id;if(E[k]&&$(k+'e').textContent&&ok[k]())mark(k,false);up()});
$('bf').addEventListener('focusout',e=>{const k=e.target.id;if(R[k]&&e.target.value.trim())mark(k,!ok[k]())});
let last='';
$('bf').addEventListener('submit',e=>{e.preventDefault();
  let first=null;['bn','bsex','ba','bh','bw','bt','bg'].forEach(k=>{const b=!ok[k]();mark(k,b);if(b&&!first)first=k});
  if(first){const el=$(first);el.scrollIntoView({block:'center',behavior:'smooth'});if(el.tagName==='INPUT')el.focus({preventScroll:true});return}
  last=msg();const u='https://wa.me/'+NF.wa+'?text='+encodeURIComponent(last);
  $('bopen').href=u;$('bo').hidden=false;$('bo').scrollIntoView({block:'center'});
  try{window.NFT&&NFT('wa')}catch(x){}
  location.href=u});
$('bcopy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(last);$('bcopy').textContent='اتنسخت ✓'}catch(e){}});
/* keep the progress bar just under the sticky menu */
const nav=document.querySelector('nav'),bp=document.querySelector('.bkp');const place=()=>{const p=getComputedStyle(nav).position;bp.style.top=(p==='sticky'||p==='fixed'?nav.offsetHeight:0)+'px'};place();addEventListener('resize',place);addEventListener('load',place);
addEventListener('hashchange',()=>{rd();up()});
up();
}
