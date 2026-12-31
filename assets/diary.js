/* NutFit — food diary (MyFitnessPal-style): meals, search, barcode (Open Food Facts), manual add, water */
{
const D=window.NFD,$=id=>document.getElementById(id),A=D.A;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const TRSd=s=>{try{return window.NFI18N&&document.documentElement.lang!=='ar'?String(NFI18N.tr(String(s||''))).toLowerCase():''}catch(e){return ''}};
const norm=s=>String(s||'').toLowerCase().replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[ًٌٍَُِّْـ]/g,'').trim();
let day=D.dk();
try{const q=new URLSearchParams(location.search).get('d');if(q&&/^\d{4}-\d\d-\d\d$/.test(q))day=q}catch(e){}

/* ---------- header / summary ---------- */
function dayLabel(k){const t=D.dk();if(k===t)return 'النهارده';if(k===D.addDays(t,-1))return 'إمبارح';if(k===D.addDays(t,1))return 'بكرة';
  const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long'})}
function render(){
  const T=D.targets(),S=D.totals(day),left=T.kcal-S.k;
  $('dyDate').textContent=dayLabel(day);$('dyNext').disabled=day>=D.dk();
  $('dyNoProf').hidden=D.hasProfile();
  const C=2*Math.PI*86,pct=Math.min(1,S.k/T.kcal);const arc=$('dyArc');arc.style.strokeDasharray=C;arc.style.strokeDashoffset=C*(1-pct);arc.classList.toggle('over',left<0);
  $('dyLeft').textContent=A(Math.abs(Math.round(left)));$('dyLeftL').textContent=left>=0?'سعر فاضل':'سعر زيادة';
  $('dyEq').innerHTML=`<span><b>${A(T.kcal)}</b><small>الهدف</small></span><i>−</i><span><b>${A(Math.round(S.k))}</b><small>أكلت</small></span><i>=</i><span><b class="${left<0?'neg':''}">${A(Math.round(left))}</b><small>الباقي</small></span>`;
  const bar=(id,v,t,l)=>{const p=Math.min(100,t?v/t*100:0);$(id).innerHTML=`<div class="dmh"><b>${l}</b><span>${A(Math.round(v))} / ${A(t)} جم</span></div><div class="dmb"><i style="width:${p}%"></i></div>`};
  bar('dyP',S.p,T.p,'بروتين');bar('dyC',S.c,T.c,'كارب');bar('dyF',S.f,T.f,'دهون');
  const dl=D.dayLog(day);
  $('dyMeals').innerHTML=D.MEALS.map(([m,l,ic])=>{const it=dl[m]||[],s=D.sumItems(it);
    return `<section class="dmeal" data-m="${m}"><header><h3>${ic} ${l}</h3><b>${A(Math.round(s.k))} سعر</b></header>
    ${it.length?`<ul>${it.map((x,i)=>`<li><div><b>${esc(x.n)}</b><small>${x.g?A(Math.round(x.g))+(x.unit==='ml'?' مل':' جم')+' · ':''}ب ${A(Math.round(x.p))} · ك ${A(Math.round(x.c))} · د ${A(Math.round(x.f))}${x.src==='off'?' · 🏷️':x.src==='plate'?' · 📸':x.src==='say'?' · 🎤':''}</small></div><span>${A(Math.round(x.k))}</span><button type="button" class="drm" data-i="${i}" aria-label="امسح ${esc(x.n)}">✕</button></li>`).join('')}</ul>`:'<p class="dempty">لسه مفيش أكل هنا</p>'}
    <footer><button type="button" class="btn ghost dadd" data-m="${m}">➕ أضف لـ${l}</button>${!it.length&&(D.dayLog(D.addDays(day,-1))[m]||[]).length?`<button type="button" class="dcopy" data-m="${m}">↺ نفس ${l} إمبارح</button>`:''}</footer></section>`}).join('');
  // water
  const w=D.water(day),wt=T.water;$('dyW').textContent=A(w);$('dyWt').textContent=A(wt);
  $('dyWbar').style.width=Math.min(100,w/wt*100)+'%';
  $('dyWcups').innerHTML=Array.from({length:Math.max(8,Math.ceil(wt/250))},(_,i)=>`<i class="${i<Math.floor(w/250)?'on':''}"></i>`).join('');
}
$('dyPrev').addEventListener('click',()=>{day=D.addDays(day,-1);render()});
$('dyNext').addEventListener('click',()=>{if(day<D.dk()){day=D.addDays(day,1);render()}});
$('dyMeals').addEventListener('click',e=>{
  const rm=e.target.closest('.drm');if(rm){const m=rm.closest('.dmeal').dataset.m;D.removeFood(m,+rm.dataset.i,day);render();return}
  const ad=e.target.closest('.dadd');if(ad){openAdd(ad.dataset.m);return}
  const cp=e.target.closest('.dcopy');if(cp){const m=cp.dataset.m,y=D.dayLog(D.addDays(day,-1))[m]||[];const dl=D.dayLog(day);dl[m]=(dl[m]||[]).concat(y.map(x=>Object.assign({},x,{t:Date.now()})));D.saveDay(day,dl);render()}
});
document.querySelectorAll('[data-wml]').forEach(b=>b.addEventListener('click',()=>{D.addWater(+b.dataset.wml,day);render()}));

/* ---------- add sheet ---------- */
let meal='b',sel=null,tab='search';
const sheet=$('dySheet');
function openAdd(m){meal=m;sel=null;$('dsMeal').textContent=(D.MEALS.find(x=>x[0]===m)||[])[1]||'';sheet.hidden=false;document.body.style.overflow='hidden';setTab('search');$('dsQ').value='';search();setTimeout(()=>$('dsQ').focus(),50)}
function closeAdd(){stopScan();sheet.hidden=true;document.body.style.overflow=''}
$('dsClose').addEventListener('click',closeAdd);
sheet.addEventListener('click',e=>{if(e.target===sheet)closeAdd()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!sheet.hidden)closeAdd()});
function setTab(t){tab=t;document.querySelectorAll('.dstab').forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t));document.querySelectorAll('.dspane').forEach(p=>p.hidden=p.dataset.t!==t);$('dsDet').hidden=true;if(t!=='scan')stopScan();if(t==='recent')recent()}
document.querySelectorAll('.dstab').forEach(b=>b.addEventListener('click',()=>setTab(b.dataset.t)));

/* source items: per-100 values {n,k,p,c,f,src,unit,serv:[label,g]} */
const FOODS=(window.NFFOODS||[]).map(f=>({n:f[0],cat:f[1],k:f[2],p:f[3],c:f[4],f:f[5],src:'db'}));
const custom=()=>D.get('nf_myfoods',[]);
function search(){
  const q=norm($('dsQ').value);const all=custom().concat(FOODS);
  const rows=(q?all.filter(x=>norm(x.n).includes(q)||TRSd(x.n).includes(q)):all.slice(0,40)).slice(0,60);
  $('dsList').innerHTML=rows.length?rows.map((x,i)=>`<button type="button" class="dsit" data-i="${all.indexOf(x)}"><b>${esc(x.n)}</b><small>${A(x.k)} سعر لكل ١٠٠ ${x.unit==='ml'?'مل':'جم'} · ب ${A(x.p,1)} · ك ${A(x.c,1)} · د ${A(x.f,1)}</small></button>`).join('')
   :`<p class="dempty">مالقيناش «${esc($('dsQ').value)}». جرّب اسم تاني، أو امسح الباركود، أو ضيفه يدوي.</p>`;
  $('dsList').dataset.all='1';$('dsList')._all=all;
}
$('dsQ').addEventListener('input',search);
$('dsList').addEventListener('click',e=>{const b=e.target.closest('.dsit');if(!b)return;const x=$('dsList')._all[+b.dataset.i];pick(x)});
function recent(){const R=D.get('nf_recent',[]);$('dsRecent').innerHTML=R.length?R.map((x,i)=>`<button type="button" class="dsit" data-i="${i}"><b>${esc(x.n)}</b><small>${x.g?A(Math.round(x.g))+(x.unit==='ml'?' مل':' جم')+' · ':''}${A(Math.round(x.k))} سعر</small></button>`).join(''):'<p class="dempty">الأصناف اللي بتضيفها هتظهر هنا عشان تضيفها تاني بسرعة.</p>'}
$('dsRecent').addEventListener('click',e=>{const b=e.target.closest('.dsit');if(!b)return;const x=D.get('nf_recent',[])[+b.dataset.i];if(!x)return;
  if(x.per){pick(Object.assign({},x.per,{n:x.n,src:x.src,unit:x.unit}),x.g)}else{D.addFood(meal,Object.assign({},x),day);done(x.n)}});

/* detail: choose amount */
function pick(x,g){sel=x;$('dsDet').hidden=false;document.querySelectorAll('.dspane').forEach(p=>p.hidden=true);
  $('ddN').textContent=x.n;$('ddU').textContent=x.unit==='ml'?'مل':'جم';
  const ch=[[50],[100],[150],[200],[250]];if(x.serv&&x.serv[1])ch.unshift([x.serv[1],x.serv[0]]);
  $('ddChips').innerHTML=ch.map(([v,l])=>`<button type="button" data-g="${v}">${l?esc(l):A(v)+(x.unit==='ml'?' مل':' جم')}</button>`).join('');
  $('ddG').value=g||(x.serv&&x.serv[1])||100;calcDet();$('ddG').focus()}
function calcDet(){const g=D.num($('ddG').value);const ok=g>0&&g<=5000;const f=ok?g/100:0,x=sel||{};
  $('ddOut').innerHTML=`<span><b>${A(Math.round(x.k*f))}</b><small>سعر</small></span><span><b>${A(x.p*f,1)}</b><small>بروتين</small></span><span><b>${A(x.c*f,1)}</b><small>كارب</small></span><span><b>${A(x.f*f,1)}</b><small>دهون</small></span>`;$('ddAdd').disabled=!ok}
$('ddG').addEventListener('input',calcDet);
$('ddChips').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$('ddG').value=b.dataset.g;calcDet()});
$('ddBack').addEventListener('click',()=>setTab(tab));
$('ddAdd').addEventListener('click',()=>{const g=D.num($('ddG').value);if(!(g>0))return;const x=sel,f=g/100;
  D.addFood(meal,{n:x.n,g,k:x.k*f,p:x.p*f,c:x.c*f,f:x.f*f,src:x.src,unit:x.unit||'g',per:{k:x.k,p:x.p,c:x.c,f:x.f,serv:x.serv||null}},day);done(x.n)});
function done(n){closeAdd();render();toast('✅ اتضاف: '+n)}
function toast(t){const el=$('dyToast');el.textContent=t;el.hidden=false;clearTimeout(el._t);el._t=setTimeout(()=>el.hidden=true,2200)}

/* manual */
$('dmForm').addEventListener('submit',e=>{e.preventDefault();
  const n=$('dmN').value.trim(),k=D.num($('dmK').value),p=D.num($('dmP').value)||0,c=D.num($('dmC').value)||0,f=D.num($('dmF').value)||0;
  if(!n||!(k>=0)||k>5000){$('dmMsg').textContent='اكتب الاسم والسعرات (رقم من ٠ لـ ٥٠٠٠).';return}
  const est=p*4+c*4+f*9;
  if((p||c||f)&&Math.abs(est-k)>Math.max(40,k*.25))$('dmMsg').textContent=`ملاحظة: البروتين والكارب والدهون بيساووا حوالي ${A(Math.round(est))} سعر، مختلف عن ${A(k)}. اتأكد من الأرقام.`;
  D.addFood(meal,{n,g:0,k,p,c,f,src:'man'},day);
  if($('dmSave').checked){const M=custom().filter(x=>x.n!==n);M.unshift({n,k,p,c,f,src:'my',unit:'g',serv:['حصة',100]});D.set('nf_myfoods',M.slice(0,100))}
  e.target.reset();$('dmMsg').textContent='';done(n)});

/* ---------- barcode → Open Food Facts ---------- */
let stream=null,raf=0,det=null,zx=null,busy=false;
async function startScan(){
  $('bcMsg').textContent='';const v=$('bcVid');
  try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false})}
  catch(e){$('bcMsg').textContent='مش قادرين نفتح الكاميرا. اسمح للموقع يستخدم الكاميرا، أو اكتب رقم الباركود تحت.';return}
  v.srcObject=stream;await v.play().catch(()=>{});$('bcBox').classList.add('on');
  if('BarcodeDetector' in window){try{det=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e','code_128']})}catch(e){det=null}}
  if(det){const loop=async()=>{if(!stream)return;if(!busy&&v.readyState>=2){try{const r=await det.detect(v);if(r&&r[0]&&r[0].rawValue){found(r[0].rawValue);return}}catch(e){}}raf=requestAnimationFrame(loop)};loop()}
  else{ // ZXing fallback (iPhone)
    try{if(!window.ZXing)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='assets/vendor/zxing/zxing.min.js';s.onload=ok;s.onerror=no;document.head.append(s)});
      const hints=new Map();hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS,[ZXing.BarcodeFormat.EAN_13,ZXing.BarcodeFormat.EAN_8,ZXing.BarcodeFormat.UPC_A,ZXing.BarcodeFormat.UPC_E,ZXing.BarcodeFormat.CODE_128]);
      zx=new ZXing.MultiFormatReader();zx.setHints(hints);
      const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
      const loop=()=>{if(!stream)return;if(v.readyState>=2&&!busy){const w=v.videoWidth,h=v.videoHeight,cw=Math.min(w,960),ch=Math.round(h*cw/w);cv.width=cw;cv.height=ch;cx.drawImage(v,0,0,cw,ch);
        try{const lum=new ZXing.HTMLCanvasElementLuminanceSource(cv),bmp=new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(lum));const r=zx.decode(bmp);if(r&&r.getText()){found(r.getText());return}}catch(e){}}
        raf=setTimeout(loop,180)};loop()}
    catch(e){$('bcMsg').textContent='المسح مش متاح على متصفحك. اكتب رقم الباركود تحت.'}}
}
function stopScan(){cancelAnimationFrame(raf);clearTimeout(raf);if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}const v=$('bcVid');if(v)v.srcObject=null;$('bcBox')&&$('bcBox').classList.remove('on')}
$('bcStart').addEventListener('click',startScan);
$('bcForm').addEventListener('submit',e=>{e.preventDefault();const c=String($('bcCode').value).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g,'');if(c.length>=8)found(c);else $('bcMsg').textContent='رقم الباركود لازم يكون ٨ أرقام أو أكتر.'});
const validEAN=c=>{if(!/^\d{8}$|^\d{12,14}$/.test(c))return true;const d=c.split('').map(Number),chk=d.pop();let s=0;d.reverse().forEach((x,i)=>s+=x*(i%2===0?3:1));return (10-s%10)%10===chk};
async function found(code){
  if(busy)return;busy=true;stopScan();try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}
  if(!validEAN(code)){$('bcMsg').textContent='الباركود اتقرا غلط، جرّب تاني.';busy=false;return}
  $('bcMsg').textContent='🔎 بندوّر على المنتج '+code+' …';
  try{
    const r=await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_ar,product_name_en,brands,nutriments,serving_size,serving_quantity,quantity`,{headers:{'Accept':'application/json'}});
    const j=await r.json();const P=j&&j.product;const N=P&&P.nutriments;
    let k=N&&(N['energy-kcal_100g']??(N['energy_100g']!=null?N['energy_100g']/4.184:null));
    if(!P||k==null){$('bcMsg').innerHTML='المنتج ده مش موجود في قاعدة البيانات، أو مالوش سعرات. <button type="button" class="stlink" id="bcMan">ضيفه يدوي من الملصق</button>';$('bcMan').onclick=()=>setTab('manual');busy=false;return}
    const name=(P.product_name_ar||P.product_name||P.product_name_en||'منتج '+code).trim()+(P.brands?' ('+P.brands.split(',')[0].trim()+')':'');
    const liquid=/\d\s*(ml|cl|l|lt|ltr)\b/i.test(P.quantity||'');
    let sq=+P.serving_quantity>0?+P.serving_quantity:null;
    if(!sq&&P.serving_size){const m=String(P.serving_size).match(/(\d+(?:[.,]\d+)?)\s*(g|gr|gm|ml|مل|جم|جرام)\b/i);if(m)sq=+m[1].replace(',','.')}
    if(sq&&(sq>2000||sq<1))sq=null;
    $('bcMsg').textContent='';
    pick({n:name,k:+k,p:+(N.proteins_100g||0),c:+(N.carbohydrates_100g||0),f:+(N.fat_100g||0),src:'off',unit:liquid?'ml':'g',serv:sq?['حصة ('+(P.serving_size||sq)+')',sq]:null});
    $('ddSrc').hidden=false;
  }catch(e){$('bcMsg').textContent='مافيش نت أو الخدمة مش متاحة دلوقتي. جرّب تاني أو ضيفه يدوي.'}
  busy=false;
}
$('ddSrc').hidden=true;
document.querySelectorAll('.dstab').forEach(b=>b.addEventListener('click',()=>{$('ddSrc').hidden=true}));

/* ---------- from plate photo (plate.js stores the last analysis) ---------- */
try{const q=new URLSearchParams(location.search);if(q.get('from')==='plate'){const P=D.get('nf_plate_last',null);if(P&&P.items&&P.items.length){
  const m=q.get('m')||(new Date().getHours()<11?'b':new Date().getHours()<17?'l':'d');
  P.items.forEach(x=>D.addFood(m,{n:x.n,g:x.g||0,k:+x.k||0,p:+x.p||0,c:+x.c||0,f:+x.f||0,src:'plate'},day));D.set('nf_plate_last',null);history.replaceState(null,'',location.pathname);setTimeout(()=>toast('✅ اتضاف طبقك لليوميات'),300)}}}catch(e){}

render();
window.addEventListener('storage',render);
window.NFDIARY={day:()=>day,toast,render,found,pick,validEAN};
}
