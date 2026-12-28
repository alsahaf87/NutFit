/* NutFit — InBody photo → review → 7-day meal plan. The photo is read by AI (/api/inbody, not stored) with on-device OCR as fallback. */
{
const $=id=>document.getElementById(id);
const A=n=>Math.round(n).toLocaleString('ar-EG');
const A1=n=>(Math.round(n*10)/10).toLocaleString('ar-EG');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const R=window.RECIPES||[];

/* ---------- 1. read the photo ---------- */
const keys=['age','h','w','pbf','smm','bfm','bmr','vfl'];
const F={sex:'m',age:'',h:'',w:'',pbf:'',bfm:'',smm:'',bmr:'',vfl:'',score:''};
const toNum=s=>s==null?'':String(s).replace(',','.');
function parse(raw){
  const t=raw.replace(/[‐-―~]/g,'-').replace(/\s+/g,' ');
  const g=(re)=>{const m=t.match(re);return m?toNum(m[m.length-1]):''};
  const o={};
  o.w=g(/(?:weight|الوزن)[^0-9]{0,25}(\d{2,3}[.,]\d)/i);
  o.smm=g(/(?:skeletal\s*muscle\s*mass|\bSMM\b|كتلة\s*العضلات(?:\s*الهيكلية)?)[^0-9]{0,30}(\d{1,2}[.,]\d)/i);
  o.bfm=g(/(?:body\s*fat\s*mass|كتلة\s*الدهون)[^0-9]{0,30}(\d{1,3}[.,]\d)/i);
  o.pbf=g(/(?:percent\s*body\s*fat|\bPBF\b|نسبة\s*الدهون)[^0-9]{0,30}(\d{1,2}[.,]\d)/i);
  o.bmr=g(/(?:basal\s*metabolic\s*rate|\bBMR\b|معدل\s*الأيض)[^0-9]{0,20}(\d{3,4})/i);
  o.h=g(/(?:height|الطول)[^0-9]{0,10}(\d{3}(?:[.,]\d)?)/i);
  o.age=g(/(?:\bage\b|العمر)[^0-9]{0,10}(\d{2})/i);
  o.vfl=g(/(?:visceral\s*fat\s*level|دهون\s*الأحشاء)[^0-9]{0,20}(\d{1,2})/i);
  o.score=g(/(?:inbody\s*score)[^0-9]{0,20}(\d{2,3})/i);
  if(/\bfemale\b|أنثى/i.test(t))o.sex='f';else if(/\bmale\b|ذكر/i.test(t))o.sex='m';
  // sanity checks
  if(o.w&&(+o.w<30||+o.w>300))o.w='';if(o.h&&(+o.h<120||+o.h>230))o.h='';
  if(o.pbf&&(+o.pbf<3||+o.pbf>70))o.pbf='';if(o.age&&(+o.age<10||+o.age>95))o.age='';
  if(!o.pbf&&o.bfm&&o.w)o.pbf=(o.bfm/o.w*100).toFixed(1);
  return o;
}
let worker=null,AUTO=new Set(),lastFile=null;
async function tess(file){
  if(!window.Tesseract)throw new Error('no-ocr');
  if(!worker){
    worker=await Tesseract.createWorker('eng',1,{workerPath:'assets/ocr/worker.min.js',corePath:'assets/ocr/',langPath:'assets/ocr/',gzip:false,
      logger:m=>{if(m.status==='recognizing text')setProg(55+m.progress*40,'بنقرا الأرقام من الورقة…');else if(m.progress)setProg(45+m.progress*10,'بنجهز قارئ الصور…')}});
  }
  const img=await prep(file,true);const {data}=await worker.recognize(img);return parse(data.text);
}
async function aiRead(file){
  const c=await prep(file,false);const img=c.toDataURL('image/jpeg',.85);
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),45000);
  try{const r=await fetch('/api/inbody',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({image:img}),signal:ctl.signal});
    if(!r.ok)return null;return await r.json()}catch(_){return null}finally{clearTimeout(tm)}
}
async function ocr(file){
  lastFile=file;$('ibprog').hidden=false;$('ibprog').classList.remove('warn');
  let o={},notIB=false,pct=8;setProg(pct,'بنحلل صورة الورقة بالذكاء الاصطناعي…');
  const tick=setInterval(()=>{pct=Math.min(42,pct+2);setProg(pct,'بنحلل صورة الورقة بالذكاء الاصطناعي…')},700);
  const d=await aiRead(file);clearInterval(tick);
  if(d&&d.is_inbody===false)notIB=true;
  if(d&&d.fields)o=d.fields;
  const n=()=>Object.keys(o).filter(k=>k!=='sex'&&o[k]).length;
  if(n()<3&&!notIB){try{const t=await tess(file);Object.keys(t).forEach(k=>{if(t[k]&&!o[k])o[k]=t[k]})}catch(_){}}
  if(!o.pbf&&o.bfm&&o.w)o.pbf=(o.bfm/o.w*100).toFixed(1);
  keys.forEach(k=>F[k]='');AUTO=new Set();
  Object.entries(o).forEach(([k,v])=>{if(v&&k in F){F[k]=String(v);if(k!=='sex'&&k!=='score')AUTO.add(k)}});
  const found=AUTO.size;fill();
  if(notIB)setProg(100,'الصورة دي مش باينة إنها ورقة InBody. صوّر الورقة نفسها، أو اكتب الأرقام بنفسك.');
  else setProg(100,found>=3?`قرينا ${A(found)} أرقام من الورقة ✅ راجعها تحت قبل ما نعمل النظام.`:'ما قدرناش نقرا الورقة كويس. اكتب الأرقام بنفسك، أو صوّر تاني في إضاءة أحسن والورقة مفرودة.');
  $('ibprog').classList.toggle('warn',notIB||found<3);
  $('ibrev').hidden=found<1;$('ibrevn').textContent=A(found);
  $('ibthumb').src=$('ibprev').src;$('ibthumbw').hidden=false;$('ibprev').hidden=true;
  // keep a light copy of the sheet in «جدولي» (and in the account when signed in)
  if(!notIB&&found>=1&&window.NFD&&NFD.MY){NFD.MY.shrink($('ibprev').src).then(u=>{if(u)NFD.MY.addSheet(u)})}
  show('ibform');check();
}
function prep(file,gray){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{
  const s=Math.min(1,(gray?2000:1600)/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*s;c.height=im.height*s;
  const x=c.getContext('2d');if(gray)x.filter='grayscale(1) contrast(1.4)';else{x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height)}x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c)};im.onerror=rej;im.src=u})}
function setProg(p,t){$('ibbar').style.width=p+'%';$('ibmsg').textContent=t}
function onFile(e){const f=e.target.files&&e.target.files[0];if(!f)return;
  $('ibprev').src=URL.createObjectURL(f);$('ibprev').hidden=false;$('ibform').hidden=true;$('ibprev').scrollIntoView({behavior:'smooth',block:'center'});ocr(f);e.target.value=''}
$('ibcam').addEventListener('change',onFile);$('ibgal').addEventListener('change',onFile);$('ibre').addEventListener('change',onFile);
$('ibmanual').addEventListener('click',()=>{$('ibprog').hidden=true;AUTO=new Set();$('ibrev').hidden=true;$('ibthumbw').hidden=true;fill();show('ibform');check()});
$('ibthumb').addEventListener('click',()=>$('ibthumbw').classList.toggle('big'));
if(location.hash==='#manual')setTimeout(()=>$('ibmanual').click(),50);addEventListener('hashchange',()=>{if(location.hash==='#manual')$('ibmanual').click()});

/* ---------- review: highlight auto-read values and flag numbers that don't add up ---------- */
const LBL={age:'العمر',h:'الطول',w:'الوزن',pbf:'نسبة الدهون',smm:'كتلة العضلات',bfm:'كتلة الدهون',bmr:'الحرق وقت الراحة',vfl:'دهون الأحشاء'};
let warned=false;
function check(){
  const v={};keys.forEach(k=>{const x=$('i_'+k).value.trim();v[k]=x===''?null:+x});
  const W={};const add=(k,m)=>{(W[k]=W[k]||[]).push(m)};
  if(v.age==null)add('age','مطلوب');else if(v.age<10||v.age>95)add('age','العمر مش منطقي');
  if(v.h==null)add('h','مطلوب');else if(v.h<120||v.h>230)add('h','الطول بالسنتيمتر، مثلًا ١٧٢');
  if(v.w==null)add('w','مطلوب');else if(v.w<30||v.w>300)add('w','الوزن بالكيلو، مثلًا ٨٤.٥');
  if(v.pbf!=null&&(v.pbf<3||v.pbf>70))add('pbf','لازم تكون بين ٣ و٧٠٪');
  if(v.w&&v.h&&v.h>=120){const bmi=v.w/((v.h/100)**2);if(bmi<13||bmi>65){add('w','الطول والوزن مع بعض مش منطقيين');add('h','الطول والوزن مع بعض مش منطقيين')}}
  if(v.w&&v.pbf!=null&&v.bfm!=null){const calc=v.w*v.pbf/100;if(Math.abs(calc-v.bfm)>Math.max(1.5,v.bfm*.12)){const m=`مش متوافقة: ${A1(v.pbf)}٪ من ${A1(v.w)} كجم = ${A1(calc)} كجم دهون`;add('bfm',m);add('pbf',m)}}
  if(v.w&&v.smm!=null&&(v.smm>v.w*.62||v.smm<v.w*.18))add('smm','الرقم ده مش منطقي مع وزنك، غالبًا اتقرا غلط');
  if(v.w&&v.bfm!=null&&v.bfm>=v.w)add('bfm','كتلة الدهون أكبر من الوزن');
  if(v.bmr!=null){if(v.bmr<800||v.bmr>4000)add('bmr','بين ٨٠٠ و٤٠٠٠ سعر');
    else if(v.w&&(v.bfm!=null||v.pbf!=null)){const ffm=v.bfm!=null?v.w-v.bfm:v.w*(1-v.pbf/100),e=370+21.6*ffm;if(Math.abs(e-v.bmr)>Math.max(120,e*.1))add('bmr',`المتوقع مع أرقامك حوالي ${A(e)} سعر، راجعه`)}}
  if(v.vfl!=null&&(v.vfl<1||v.vfl>30))add('vfl','من ١ لـ ٣٠');
  keys.forEach(k=>{const inp=$('i_'+k),lab=inp.closest('label');let t=lab.querySelector('.chk');
    if(!t){t=document.createElement('small');t.className='chk';lab.appendChild(t)}
    const w=W[k];lab.classList.toggle('bad',!!w);lab.classList.toggle('auto',AUTO.has(k)&&!w);
    t.textContent=w?'⚠️ '+w[0]:(AUTO.has(k)?'✓ من الصورة، قارنه بالورقة':'');});
  const bad=Object.keys(W).filter(k=>!(W[k].length===1&&W[k][0]==='مطلوب'&&!['age','h','w'].includes(k)));
  $('ibwarn').hidden=!bad.length;$('ibwarn').textContent=bad.length?`⚠️ فيه ${A(bad.length)} ${bad.length>2?'أرقام محتاجة':'رقم محتاج'} مراجعة: ${bad.map(k=>LBL[k]).join('، ')}. صحّحها من الورقة.`:'';
  try{pv()}catch(_){}
  return W;
}
keys.forEach(k=>$('i_'+k).addEventListener('input',()=>{AUTO.delete(k);warned=false;check()}));
try{const t=new Date();t.setMinutes(t.getMinutes()-t.getTimezoneOffset());$('i_date').value=t.toISOString().slice(0,10);$('i_date').max=$('i_date').value}catch(_){}

/* ---------- 2. form ---------- */
function fill(){keys.forEach(k=>{$('i_'+k).value=F[k]||''});setSeg('ibsex',F.sex)}
function setSeg(id,v){$(id).querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v))}
$('ibsex').addEventListener('click',e=>{const b=e.target.closest('button');if(b){F.sex=b.dataset.v;setSeg('ibsex',F.sex)}});
let goal='lose';
$('ibgoal').addEventListener('click',e=>{const b=e.target.closest('button');if(b){goal=b.dataset.v;setSeg('ibgoal',goal)}});
function show(id){['ibstart','ibform','ibplan'].forEach(s=>{if(s!=='ibstart')$(s).hidden=s!==id});if(id!=='ibstart')$(id).scrollIntoView({behavior:'smooth',block:'start'})}

/* ---------- 3. plan ---------- */
const GOALS={lose:'خسارة دهون',muscle:'بناء عضل',recomp:'خسارة دهون وبناء عضل مع بعض',health:'تحسين الصحة وثبات الوزن'};
const ACT={'1.2':'قليل الحركة','1.375':'تمرين ١–٣ أيام','1.55':'تمرين ٣–٥ أيام','1.725':'تمرين ٦–٧ أيام'};
const STY={std:'٣ وجبات + سناك',if16:'صيام متقطع ١٦:٨ (وجبتين + سناك)',if14:'صيام متقطع ١٤:١٠ (وجبتين + سناك)'};
const DAYS=['السبت','الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة'];
let style='std';
$('ibstyle').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;style=b.dataset.v;setSeg('ibstyle',style);
  $('ibstylehint').textContent={std:'فطار وغدا وعشا وسناك.',if16:'صيام ١٦ ساعة وأكل في ٨ ساعات (مثلًا من ١٢ الضهر لـ ٨ بالليل): كسر الصيام + سناك + وجبة أخيرة.',if14:'صيام ١٤ ساعة وأكل في ١٠ ساعات (مثلًا من ١٠ الصبح لـ ٨ بالليل): كسر الصيام + سناك + وجبة أخيرة.'}[style];pv()});

/* budget foods — per unit: [name, unit label, grams per unit, kcal, protein, carbs, fat] (USDA FoodData Central, rounded) */
const FD={
 egg:['بيض','بيضة',55,78,6.3,.6,5.3], ewh:['بياض بيض','بياض',33,17,3.6,.2,0],
 foul:['فول مدمس','جم',1,1.10,.076,.196,.005], lent:['عدس مطبوخ','جم',1,1.16,.09,.20,.004], chick:['حمص مسلوق','جم',1,1.64,.089,.27,.026],
 chk:['صدور فراخ مشوية','جم',1,1.65,.31,0,.036], thigh:['ورك فراخ من غير جلد مشوي','جم',1,1.85,.26,0,.085], liver:['كبدة فراخ مطبوخة','جم',1,1.67,.24,.01,.065],
 tuna:['تونة مصفّاة من المية','جم',1,1.16,.26,0,.01], sard:['سردين معلّب مصفّى','جم',1,2.08,.25,0,.11], tilap:['بلطي مشوي','جم',1,1.28,.26,0,.027], mince:['لحمة مفرومة قليلة الدهن (كفتة مشوية)','جم',1,2.17,.26,0,.12],
 qar:['جبنة قريش','جم',1,.98,.11,.034,.043], yog:['زبادي لايت','علبة',105,66,5.5,7.4,1.7], milk:['لبن خالي الدسم','مل',1,.35,.034,.05,.001],
 rice:['رز مطبوخ','جم',1,1.30,.027,.28,.003], pasta:['مكرونة مطبوخة','جم',1,1.58,.058,.31,.009], bread:['عيش بلدي/أسمر','ربع رغيف',25,63,2.2,12.5,.4], pot:['بطاطس مسلوقة أو بالفرن','جم',1,.87,.019,.20,.001], oats:['شوفان','جم',1,3.89,.132,.66,.069], burg:['برغل مطبوخ','جم',1,.83,.031,.186,.002],
 oil:['زيت زيتون أو زيت','معلقة صغيرة',5,44,0,0,5], tah:['طحينة','معلقة كبيرة',15,89,2.6,3.2,8], nuts:['فول سوداني','جم',1,5.67,.26,.16,.49],
 veg:['سلطة خضرا (خيار وطماطم وجرجير)','طبق',150,30,1.5,6,.3], cveg:['خضار مطبوخ (كوسة/فاصوليا/بسلة)','جم',1,.45,.025,.08,.003], toms:['طماطم وبصل (للشكشوكة)','جم',1,.25,.01,.05,.002],
 ban:['موزة','موزة',118,105,1.3,27,.4], app:['تفاحة','تفاحة',180,95,.5,25,.3], ora:['برتقالة','برتقالة',150,70,1.4,17.6,.2], date:['تمر','تمرة',10,28,.2,7.5,0], cuc:['خيار','خيارة',150,23,1,5.4,.2]
};
/* meal templates: p = protein source [key,min,max,step], c = carb source [key,min,max,step], fx = fixed [key,amount] */
const T={
 B:[
  {n:'فول بالزيت وبيض',x:'qar',p:['egg',1,3,1],c:['bread',1,6,1],fx:[['foul',150],['oil',1],['veg',1]]},
  {n:'أومليت وجبنة قريش',x:'egg',p:['qar',50,200,25],c:['bread',1,6,1],fx:[['egg',2],['oil',1],['cuc',1]]},
  {n:'شوفان باللبن والموز',x:'egg',p:['milk',200,400,50],c:['oats',30,90,10],fx:[['yog',1],['ban',1]]},
  {n:'شكشوكة',x:'qar',p:['egg',2,4,1],c:['bread',1,6,1],fx:[['toms',150],['oil',1],['qar',50]]},
  {n:'جبنة قريش وبيض مسلوق',x:'egg',p:['qar',75,250,25],c:['bread',1,6,1],fx:[['egg',1],['veg',1]]},
 ],
 L:[
  {n:'فراخ مشوية ورز',x:'chk',p:['chk',100,250,25],c:['rice',100,350,25],fx:[['veg',1],['oil',1]]},
  {n:'بلطي مشوي ورز',x:'tilap',p:['tilap',125,300,25],c:['rice',100,350,25],fx:[['veg',1],['oil',1]]},
  {n:'كفتة مشوية وبطاطس',x:'chk',p:['mince',100,200,25],c:['pot',150,450,50],fx:[['veg',1]]},
  {n:'مكرونة بالفراخ والصلصة',x:'chk',p:['chk',75,200,25],c:['pasta',100,300,25],fx:[['toms',100],['oil',1]]},
  {n:'ورك فراخ وخضار وبطاطس',x:'thigh',p:['thigh',100,250,25],c:['pot',150,400,50],fx:[['cveg',150]]},
  {n:'مجدرة (عدس ورز) وزبادي',x:'chk',p:['yog',1,2,1],c:['rice',75,250,25],fx:[['lent',200],['oil',1],['veg',1]]},
  {n:'كبدة فراخ وعيش',x:'chk',p:['liver',100,225,25],c:['bread',2,8,1],fx:[['veg',1],['oil',1]]},
 ],
 D:[
  {n:'تونة وسلطة وعيش',x:'tuna',p:['tuna',80,200,20],c:['bread',1,6,1],fx:[['veg',1],['oil',1]]},
  {n:'جبنة قريش وخيار وعيش',x:'egg',p:['qar',100,300,25],c:['bread',1,6,1],fx:[['cuc',1],['oil',1]]},
  {n:'فراخ مشوية وسلطة',x:'chk',p:['chk',75,200,25],c:['bread',1,5,1],fx:[['veg',1],['oil',1]]},
  {n:'سردين وسلطة',x:'egg',p:['sard',60,150,15],c:['bread',1,5,1],fx:[['veg',1]]},
  {n:'فول بالطحينة وبيضة',x:'qar',p:['egg',1,3,1],c:['bread',1,5,1],fx:[['foul',150],['tah',1],['veg',1]]},
  {n:'زبادي وشوفان وتفاحة',x:'egg',p:['yog',1,3,1],c:['oats',20,60,10],fx:[['app',1]]},
 ],
 S:[
  {n:'زبادي وفاكهة',x:null,p:['yog',1,2,1],c:['ban',0,1,1],fx:[]},
  {n:'تفاحة وفول سوداني',x:null,p:['nuts',10,30,5],c:['app',1,1,1],fx:[]},
  {n:'بيض مسلوق وخيار',x:null,p:['egg',1,3,1],c:['cuc',1,1,1],fx:[]},
  {n:'لبن وتمر',x:null,p:['milk',200,300,50],c:['date',1,4,1],fx:[]},
  {n:'حمص مسلوق بالكمون',x:null,p:['chick',60,150,10],c:['cuc',0,1,1],fx:[]},
  {n:'جبنة قريش وبرتقالة',x:null,p:['qar',75,150,25],c:['ora',1,1,1],fx:[]},
 ]};
const nut=(k,a)=>{const d=FD[k];const u=d[2]===1?a:a;return [d[3]*u,d[4]*u,d[5]*u,d[6]*u]};
const BREAD=['','ربع رغيف','نص رغيف','٣ أرباع رغيف','رغيف','رغيف وربع','رغيف ونص','رغيف و٣ أرباع','رغيفين'];
const CNT={egg:['بيضة','بيضتين','بيضات'],ewh:['بياض','٢ بياض','بياض'],yog:['علبة','علبتين','علب'],date:['تمرة','تمرتين','تمرات'],oil:['معلقة صغيرة','٢ معلقة صغيرة','معالق صغيرة'],tah:['معلقة كبيرة','٢ معلقة كبيرة','معالق كبيرة'],ban:['موزة','موزتين','موزات'],app:['تفاحة','تفاحتين','تفاحات'],ora:['برتقالة','برتقالتين','برتقالات'],cuc:['خيارة','خيارتين','خيارات'],veg:['طبق','طبقين','أطباق']};
const amtTxt=(k,a)=>{const d=FD[k];if(d[1]==='جم')return `${A(a)} جم`;if(d[1]==='مل')return `${A(a)} مل`;if(k==='bread')return BREAD[a]||`${A1(a/4)} رغيف`;
  const c=CNT[k];if(!c)return A(a);return a===1?c[0]:a===2?c[1]:`${A(a)} ${c[2]}`};
const snap=(v,mn,mx,st)=>Math.min(mx,Math.max(mn,Math.round(v/st)*st));
function mk(t,pa,ca,oil,xp=0){const items=[[t.p[0],pa],[t.c[0],ca],...t.fx];if(oil)items.push(['oil',oil]);if(xp)items.push([t.x||'tuna',xp]);
  const m=new Map();items.forEach(([k,a])=>{if(a>0)m.set(k,(m.get(k)||0)+a)});const it=[...m];const tot=[0,0,0,0];it.forEach(([k,a])=>nut(k,a).forEach((v,x)=>tot[x]+=v));return {n:t.n,t,pa,ca,oil,xp,items:it,tot}}
function solve(t,K,P){
  let fx=[0,0,0,0];t.fx.forEach(([k,a])=>nut(k,a).forEach((v,i)=>fx[i]+=v));
  const [pk,pmn,pmx,pst]=t.p,[ck,cmn,cmx,cst]=t.c;const pu=nut(pk,1),cu=nut(ck,1);
  const pa=snap(Math.max(0,P-fx[1]-cu[1]*cmn)/(pu[1]||1),pmn,pmx,pst);
  const ca=snap(Math.max(0,K-fx[0]-pu[0]*pa)/(cu[0]||1),cmn,cmx,cst);
  return mk(t,pa,ca,0);
}
function balance(meals,K,P){
  const tot=()=>meals.reduce((a,[,m])=>a.map((v,i)=>v+m.tot[i]),[0,0,0,0]);
  for(let g=0;g<40;g++){const T_=tot();
    if(T_[1]>P*1.18){const c=meals.map(([,m],i)=>[i,m]).filter(([,m])=>m.pa-m.t.p[3]>=m.t.p[1]).sort((a,b)=>b[1].tot[1]-a[1].tot[1])[0];if(c){const m=c[1];meals[c[0]][1]=mk(m.t,m.pa-m.t.p[3],m.ca,m.oil,m.xp);continue}}
    if(T_[1]<P*0.95){const c=meals.map(([,m],i)=>[i,m]).filter(([,m])=>m.pa+m.t.p[3]<=m.t.p[2]).sort((a,b)=>a[1].tot[1]-b[1].tot[1])[0];if(c){const m=c[1];meals[c[0]][1]=mk(m.t,m.pa+m.t.p[3],m.ca,m.oil,m.xp);continue}
      const x=meals.map(([,m],i)=>[i,m]).filter(([,m])=>m.t.x!==null&&m.xp<(m.t.x==='egg'?2:m.t.x==='qar'?150:100)).sort((a,b)=>a[1].tot[1]-b[1].tot[1])[0];if(x){const m=x[1];const st=m.t.x==='egg'?1:m.t.x==='qar'?50:25;meals[x[0]][1]=mk(m.t,m.pa,m.ca,m.oil,m.xp+st);continue}}
    if(T_[0]<K*0.97){const c=meals.map(([,m],i)=>[i,m]).filter(([,m])=>m.ca+m.t.c[3]<=m.t.c[2]*1.6&&m.t.c[3]>0&&FD[m.t.c[0]][1]!=='تفاحة'&&!['cuc','app','ora'].includes(m.t.c[0])).sort((a,b)=>a[1].tot[0]-b[1].tot[0])[0];
      if(c){const m=c[1];meals[c[0]][1]=mk(m.t,m.pa,m.ca+m.t.c[3],m.oil,m.xp);continue}
      const o=meals.map(([,m],i)=>[i,m]).filter(([,m])=>m.oil<2&&m.t.fx.some(([k])=>k==='veg'||k==='oil'))[0];if(o){const m=o[1];meals[o[0]][1]=mk(m.t,m.pa,m.ca,m.oil+1,m.xp);continue}}
    if(T_[0]>K*1.03){const c=meals.map(([,m],i)=>[i,m]).filter(([,m])=>m.ca-m.t.c[3]>=m.t.c[1]&&m.t.c[3]>0).sort((a,b)=>b[1].tot[0]-a[1].tot[0])[0];if(c){const m=c[1];meals[c[0]][1]=mk(m.t,m.pa,m.ca-m.t.c[3],m.oil,m.xp);continue}}
    break}
  return tot();
}
function targets(){
  const w=+F.w,h=+F.h,a=+F.age,pbf=+F.pbf||0,act=+$('i_act').value;
  const ffm=pbf?w*(1-pbf/100):null;
  let bmr=+F.bmr||0,src='من ورقة InBody';
  if(!(bmr>800&&bmr<4000)){bmr=ffm?370+21.6*ffm:10*w+6.25*h-5*a+(F.sex==='m'?5:-161);src=ffm?'محسوب من الكتلة بدون دهون (Katch-McArdle)':'محسوب بمعادلة Mifflin-St Jeor'}
  const tdee=bmr*act;
  let k=tdee*({lose:0.8,muscle:1.1,recomp:0.9,health:1})[goal];
  k=Math.max(k,F.sex==='m'?1500:1200);k=Math.round(k/10)*10;
  const lean=ffm||w*(F.sex==='m'?0.75:0.65);
  let p=lean*({lose:2.0,muscle:2.0,recomp:2.2,health:1.6})[goal];p=Math.round(Math.min(p,w*2,k*0.35/4));
  const f=Math.round(Math.max(k*0.27,w*0.6)/9),c=Math.max(0,Math.round((k-p*4-f*9)/4));
  return {w,h,a,pbf,ffm,bmr,src,tdee,k,p,c,f,act};
}
function slots(k){
  if(style==='std')return k>=2400?[['الفطار','B',.22],['الغدا','L',.33],['سناك ١','S',.11],['العشا','D',.23],['سناك ٢','S',.11]]:[['الفطار','B',.25],['الغدا','L',.37],['السناك','S',.12],['العشا','D',.26]];
  const w=style==='if16'?['١٢ الضهر','٤ العصر','٧:٣٠ مساءً']:['١٠ الصبح','٢ الضهر','٧ مساءً'];
  return [[`كسر الصيام (${w[0]})`,'L',.45],[`سناك (${w[1]})`,'S',.15],[`الوجبة الأخيرة (${w[2]})`,'D',.40]];
}
function plan(t){
  const sl=slots(t.k),days=[];
  for(let d=0;d<7;d++){
    const meals=[];
    sl.forEach(([lbl,typ,sh],i)=>{const L_=T[typ];const tpl=L_[(d*(typ==='L'?3:typ==='S'?2+i:1)+(typ==='S'?i:0))%L_.length];
      meals.push([lbl,solve(tpl,t.k*sh,t.p*sh)])});
    const tot=balance(meals,t.k,t.p);days.push({meals,tot});
  }
  return days;
}
/* live preview of the PDF header */
function pv(){
  const g=id=>$('i_'+id).value.trim();const nm=g('name');const w=+g('w'),h=+g('h');
  const bmi=w&&h?w/((h/100)**2):0;
  $('ibpv').innerHTML=`<div class="pvh"><img src="assets/brand/logo-h.webp" alt="" height="26"><small>معاينة الـ PDF</small></div>
  <b class="pvn">${nm?esc(nm):'اسمك هنا'}</b>
  <div class="pvg"><span>النوع<b>${F.sex==='m'?'ذكر':'أنثى'}</b></span><span>العمر<b>${g('age')?A(+g('age')):'—'}</b></span><span>الطول<b>${h?A(h)+' سم':'—'}</b></span><span>الوزن<b>${w?A1(w)+' كجم':'—'}</b></span><span>نسبة الدهون<b>${g('pbf')?A1(+g('pbf'))+'٪':'—'}</b></span><span>مؤشر الكتلة<b>${bmi?A1(bmi):'—'}</b></span><span>الهدف<b>${GOALS[goal]}</b></span><span>نظام الأكل<b>${STY[style].split(' (')[0]}</b></span></div>`;
}
['name','age','h','w','pbf','smm','bfm','bmr','vfl'].forEach(id=>$('i_'+id).addEventListener('input',pv));
$('ibsex').addEventListener('click',()=>setTimeout(pv));$('ibgoal').addEventListener('click',()=>setTimeout(pv));

$('ibform').addEventListener('submit',e=>{e.preventDefault();
  keys.forEach(k=>F[k]=$('i_'+k).value.trim());F.name=$('i_name').value.trim();
  const w=+F.w,h=+F.h,a=+F.age;
  if(!(w>=30&&w<=300&&h>=120&&h<=230&&a>=10)){$('iberr').textContent='محتاجين على الأقل: العمر والطول والوزن.';$('iberr').hidden=false;check();$('ibform').scrollIntoView({behavior:'smooth'});return}
  const W=check(),soft=Object.keys(W).filter(k=>!['age','h','w'].includes(k)||W[k][0]!=='مطلوب');
  if(soft.length&&!warned){warned=true;$('iberr').textContent='فيه أرقام عليها ⚠️. صحّحها من الورقة، ولو متأكد إنها صح دوس «اعمل نظامي» تاني.';$('iberr').hidden=false;$('ibwarn').scrollIntoView({behavior:'smooth',block:'center'});return}
  if(F.pbf&&(+F.pbf<3||+F.pbf>70)){$('iberr').textContent='نسبة الدهون لازم تكون بين ٣ و٧٠٪. راجعها.';$('iberr').hidden=false;return}
  $('iberr').hidden=true;
  try{localStorage.setItem('nut-calc',JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('nut-calc')||'{}'),{sex:F.sex,age:a,h,w})))}catch(_){}
  try{if($('i_save').checked&&window.NFIBH&&(+F.smm||+F.pbf||+F.bfm)){const t=new Date();t.setMinutes(t.getMinutes()-t.getTimezoneOffset());const d=$('i_date').value||t.toISOString().slice(0,10);const m={d,w};['smm','bfm','pbf','vfl','bmr'].forEach(k=>{if(+F[k]>0)m[k]=+F[k]});window.NFIBH.add(m)}}catch(_){}
  const cond=$('i_cond').value;
  if(cond!=='none'||a<18){$('ibplan').hidden=false;$('ibplanbody').innerHTML=refer(cond,a);show('ibplan');return}
  build();
});
function refer(cond,a){
  const why=a<18?'لأن العمر أقل من ١٨ سنة':({preg:'لأنك حامل أو مرضعة',insulin:'لأنك بتاخد إنسولين أو أدوية سكر',kidney:'لأن عندك مشكلة في الكلى',other:'لأن عندك حالة صحية'})[cond];
  const msg=`أهلًا د. محمد، عملت تحليل InBody وعايز نظام مخصوص.\n${summary()}\nملاحظة: ${why}.`;
  const L=window.NF&&NF.waLink?NF.waLink(msg):'book.html';
  return `<div class="ibref"><h2>حالتك محتاجة نظام مخصوص</h2><p>${why}، النظام الآلي مش مناسب ليك، لأن السعرات والبروتين بيتحددوا حسب حالتك وأدويتك وتحاليلك. د. محمد هيعملك نظام آمن بنفسه.</p><a class="btn" href="${L}">ابعت بياناتك لد. محمد على الواتساب</a></div>`;
}
function summary(){
  const s=[];if(F.name)s.push(`الاسم: ${F.name}`);s.push(`النوع: ${F.sex==='m'?'ذكر':'أنثى'}، العمر: ${F.age}، الطول: ${F.h} سم، الوزن: ${F.w} كجم`);
  if(F.pbf)s.push(`نسبة الدهون: ${F.pbf}٪`);if(F.smm)s.push(`كتلة العضلات: ${F.smm} كجم`);if(F.bfm)s.push(`كتلة الدهون: ${F.bfm} كجم`);
  if(F.bmr)s.push(`الحرق وقت الراحة: ${F.bmr} سعر`);if(F.vfl)s.push(`دهون الأحشاء: ${F.vfl}`);
  s.push(`الهدف: ${GOALS[goal]}`);s.push(`نظام الأكل: ${STY[style]}`);return s.join('\n');
}
function build(){
  const t=targets(),days=plan(t);
  const lim=F.sex==='m'?[10,20,25]:[18,28,33];const pbf=t.pbf;
  const cat=!pbf?'':pbf<lim[0]?'أقل من الطبيعي':pbf<=lim[1]?'في المدى الطبيعي':pbf<=lim[2]?'أعلى من الطبيعي':'عالية';
  const bmi=t.w/((t.h/100)**2);
  const ana=[`<li>مؤشر كتلة الجسم <b>${A1(bmi)}</b> (${bmi<18.5?'أقل من الطبيعي':bmi<25?'طبيعي':bmi<30?'وزن زايد':'سمنة'}).</li>`];
  if(pbf)ana.push(`<li>نسبة الدهون <b>${A1(pbf)}٪</b>: ${cat} (الطبيعي ${A(lim[0])}–${A(lim[1])}٪ ${F.sex==='m'?'للرجالة':'للستات'}).</li>`);
  if(t.ffm)ana.push(`<li>الكتلة بدون دهون حوالي <b>${A1(t.ffm)} كجم</b>، وعليها اتحسب البروتين.</li>`);
  if(+F.smm)ana.push(`<li>كتلة العضلات الهيكلية <b>${A1(+F.smm)} كجم</b>.</li>`);
  if(+F.vfl)ana.push(`<li>دهون الأحشاء مستوى <b>${A(+F.vfl)}</b>${+F.vfl>=10?': أعلى من ١٠، ودي أولوية.':': في المدى الكويس.'}</li>`);
  if(pbf&&goal==='lose'&&t.ffm){const tw=t.ffm/(1-(lim[1]-2)/100);if(tw<t.w)ana.push(`<li>وزن تقريبي صحي ليك لو نزلت دهون وحافظت على عضلك: <b>${A1(tw)} كجم</b>.</li>`)}
  const today=new Date().toLocaleDateString('ar-EG',{year:'numeric',month:'long',day:'numeric'});
  const row=(lbl,m)=>`<tr><th>${lbl}</th><td>${m.items.map(([k,a])=>`${FD[k][0]}: <b>${amtTxt(k,a)}</b>`).join('، ')}</td><td class="num">${A(m.tot[0])}</td><td class="num">${A(m.tot[1])}</td></tr>`;
  const dayTbl=days.map((d,i)=>`<section class="pday"><h4>${DAYS[i]}<span>${A(d.tot[0])} سعر، بروتين ${A(d.tot[1])} جم، كارب ${A(d.tot[2])} جم، دهون ${A(d.tot[3])} جم</span></h4>
   <table><thead><tr><th>الوجبة</th><th>الأكل والكمية</th><th>سعر</th><th>بروتين</th></tr></thead><tbody>${d.meals.map(([l,m])=>row(l,m)).join('')}</tbody></table></section>`).join('');
  const avg=[0,1,2,3].map(j=>days.reduce((s,d)=>s+d.tot[j],0)/7);
  const waMsg=`أهلًا د. محمد، عملت نظام أسبوع من تحليل InBody على NutFit وعايز أكمل معاك.\n${summary()}\nالسعرات: ${t.k} سعر، بروتين ${t.p} جم`;
  const WL=window.NF&&NF.waLink?NF.waLink(waMsg):'book.html';
  const fast=style!=='std'?`<div class="pnoteb">⏱️ <b>${STY[style]}</b>: ${style==='if16'?'صيام ١٦ ساعة':'صيام ١٤ ساعة'} وماتزودش عن كده. وقت الصيام مسموح بالمية والقهوة والشاي من غير سكر. لو حسيت بدوخة أو هبوط، افطر واسأل د. محمد.</div>`:'';
  const FOOT=`<div class="pdf"><img src="assets/brand/dr-avatar.webp" alt="" width="40" height="40"><div><b>د. محمد الصحاف</b><small>صيدلي BCPS · ماجستير تغذية علاجية</small><small>مدرب معتمد NASM · معتمد SCOPE</small></div><span dir="ltr">nutfitworld.com · WhatsApp +966 56 861 7682</span></div>`;
  $('ibplanbody').innerHTML=`<article class="ibdoc" id="ibdoc"><table class="ptbl"><tfoot><tr><td>${FOOT}</td></tr></tfoot><tbody><tr><td>
  <header class="pdh"><img src="assets/brand/logo-h.webp" alt="NutFit" height="44"><div><b>نظام غذائي أسبوعي</b><small>${today}</small></div></header>
  <h2 class="pdn">${F.name?esc(F.name):'نظامك الغذائي'}</h2>
  <div class="pdgrid">
   <span>النوع<b>${F.sex==='m'?'ذكر':'أنثى'}</b></span><span>العمر<b>${A(t.a)} سنة</b></span><span>الطول<b>${A(t.h)} سم</b></span><span>الوزن<b>${A1(t.w)} كجم</b></span>
   <span>نسبة الدهون<b>${pbf?A1(pbf)+'٪':'—'}</b></span><span>كتلة العضلات<b>${+F.smm?A1(+F.smm)+' كجم':'—'}</b></span><span>الحرق وقت الراحة<b>${A(t.bmr)} سعر</b></span><span>دهون الأحشاء<b>${+F.vfl?A(+F.vfl):'—'}</b></span>
   <span>الهدف<b>${GOALS[goal]}</b></span><span>النشاط<b>${ACT[$('i_act').value]}</b></span><span class="w2">نظام الأكل<b>${STY[style]}</b></span></div>
  <div class="pdtg"><div><small>السعرات اليومية</small><b>${A(t.k)}</b></div><div><small>بروتين</small><b>${A(t.p)} جم</b></div><div><small>كارب</small><b>${A(t.c)} جم</b></div><div><small>دهون</small><b>${A(t.f)} جم</b></div><div><small>مية</small><b>${A1(t.w*0.035)} لتر</b></div></div>
  <p class="pdsrc">الحرق وقت الراحة ${src2(t)}، ومتوسط النظام الفعلي ${A(avg[0])} سعر و${A(avg[1])} جم بروتين في اليوم.</p>
  <div class="iban"><h3>قراءة تحليلك</h3><ul>${ana.join('')}</ul></div>
  ${fast}
  <h3 class="ibt">نظامك لمدة ٧ أيام</h3>
  <p class="note">الكميات بعد الطبخ. الخضار والسلطة مفتوحة، والزيت محسوب، فماتزودوش. وتقدر تبدّل يوم مكان يوم.</p>
  ${dayTbl}
  <div class="ibtips"><h3>عشان النظام يجيب نتيجة</h3><ul>
   <li>بدائل بنفس القيمة: الفراخ ↔ البلطي أو التونة، الرز ↔ المكرونة أو البطاطس أو العيش (١٠٠ جم رز ≈ ربعين رغيف).</li>
   <li>${goal==='muscle'||goal==='recomp'?'تمرين مقاومة ٣–٤ أيام في الأسبوع وزوّد الأوزان تدريجيًا.':'امشي ٨–١٠ آلاف خطوة يوميًا، وتمرين مقاومة ٢–٣ أيام عشان تحافظ على عضلك.'}</li>
   <li>نام ٧ ساعات أو أكتر، واعمل InBody تاني بعد ٤ أسابيع بنفس الظروف.</li></ul></div>
  <p class="note pdis">النظام استرشادي ومحسوب تلقائيًا من بياناتك للأشخاص الأصحاء، ومش بديل عن الاستشارة الفردية. القيم الغذائية تقريبية من USDA FoodData Central.</p>
  </td></tr></tbody></table></article>
  <div class="ibcta noprint"><div><h3>عايز تكمل رحلة التغيير؟</h3><p>د. محمد هيراجع تحليلك ويظبط النظام على ذوقك وحالتك، ويتابعك كل أسبوع.</p></div><a class="btn" href="${WL}">كمّل مع د. محمد على الواتساب</a></div>
  <div class="ibact noprint"><button class="btn" type="button" id="ibprint">⬇ حمّل النظام PDF</button><button class="btn ghost" type="button" id="ibredo">عدّل البيانات</button><a class="btn ghost" href="progress.html">📈 سجّل تقدّمك كل أسبوع</a></div>`;window.NFJ&&NFJ.award('inbody');
  $('ibplan').hidden=false;show('ibplan');
  pdfBtn();
  $('ibredo').addEventListener('click',()=>show('ibform'));
  // save the whole plan to «جدولي» so it's there tomorrow (and on other devices when signed in)
  try{if(window.NFD&&NFD.MY){NFD.MY.saveDiet({html:$('ibdoc').outerHTML,F:Object.assign({},F),goal,style,act:$('i_act').value,k:t.k,p:t.p,c:t.c,f:t.f,w:t.w,pbf:t.pbf||0,smm:+F.smm||0,name:F.name||''});savedCard()}}catch(_){}
}
/* ---------- saved plan («جدولي») ---------- */
function savedCard(){const D=window.NFD&&NFD.MY&&NFD.MY.diet();let el=$('ibsaved');
  if(!D||!D.html){if(el)el.remove();return}
  if(!el){el=document.createElement('div');el.id='ibsaved';el.className='mysaved';$('ibstart').parentNode.insertBefore(el,$('ibstart'))}
  const dt=new Date(D.t).toLocaleDateString('ar-EG',{day:'numeric',month:'long',year:'numeric'});
  el.innerHTML=`<span class="myi">📌</span><div><b>نظامك الغذائي محفوظ</b><small>اتعمل ${dt} · ${A(D.k)} سعر · بروتين ${A(D.p)} جم</small></div><button type="button" class="btn" id="ibopen">افتح نظامي</button><a class="linkb" href="my.html">كل حاجة في «جدولي» ←</a>`;
  $('ibopen').onclick=()=>openSaved()}
function openSaved(){const D=NFD.MY.diet();if(!D||!D.html)return;
  try{Object.assign(F,D.F||{});goal=D.goal||goal;style=D.style||style;if(D.act)$('i_act').value=D.act;fill();$('i_name').value=D.name||'';setSeg('ibgoal',goal);setSeg('ibstyle',style);pv()}catch(_){}
  $('ibplanbody').innerHTML=D.html+`<div class="ibact noprint"><button class="btn" type="button" id="ibprint">⬇ حمّل النظام PDF</button><button class="btn ghost" type="button" id="ibredo">عدّل البيانات واعمل نظام جديد</button><a class="btn ghost" href="my.html">📋 جدولي</a></div>`;
  $('ibplan').hidden=false;show('ibplan');
  pdfBtn();
  $('ibredo').addEventListener('click',()=>show('ibform'))}
savedCard();
if(location.hash==='#saved')setTimeout(openSaved,80);
document.addEventListener('nf:acct',()=>setTimeout(savedCard,50));
function pdfBtn(){const b=$('ibprint');if(!b)return;
  if(window.NFPDF)NFPDF.attach(b,{doc:()=>$('ibdoc'),name:()=>F.name||'',fallbackName:'نظام-غذائي'});
  else b.addEventListener('click',()=>{const o=document.title;document.title='NutFit - '+(F.name||'نظام غذائي');window.print();setTimeout(()=>document.title=o,500)})}
function src2(t){return `${A(t.bmr)} سعر، ${t.src}`}
window.NFIB={targets:()=>targets(),plan:t=>plan(t),solve,FD,T,setStyle:v=>{style=v},setGoal:v=>{goal=v}};
pv();

/* prefill from calculator / assistant */
try{const c=JSON.parse(localStorage.getItem('nut-calc')||'{}');if(c.age)F.age=c.age;if(c.h)F.h=c.h;if(c.w)F.w=c.w;if(c.sex==='m'||c.sex==='f')F.sex=c.sex;
if(location.hash==='#manual')setTimeout(()=>$('ibmanual').click(),50)}catch(e){}
}
