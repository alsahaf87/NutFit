/* NutFit — shared personal data layer (stays on the device, in localStorage).
   Diary, water, lifting log, targets and a short summary for the assistant. */
(function(){
if(window.NFD)return;
const get=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}};
const set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const pad=n=>String(n).padStart(2,'0');
const dk=(t=new Date())=>t.getFullYear()+'-'+pad(t.getMonth()+1)+'-'+pad(t.getDate());
const addDays=(k,n)=>{const [y,m,d]=k.split('-').map(Number);const t=new Date(y,m-1,d+n);return dk(t)};
const A=(n,dec=0)=>Number(n||0).toLocaleString('ar-EG',{minimumFractionDigits:dec,maximumFractionDigits:dec});
const num=s=>{if(typeof s==='number')return s;const t=String(s||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[٫,]/g,'.').replace(/[^\d.]/g,'');return t?+t:NaN};

/* ---------- profile & targets (same formulas as the home calculator) ---------- */
// Mifflin-St Jeor (1990); protein g/kg per ISSN position stands; fat 25% kcal; water 35 ml/kg.
function profile(){return Object.assign({sex:'m',age:28,h:172,w:78,act:'1.375',goal:'keep'},get('nut-calc',{}))}
function hasProfile(){const p=get('nut-calc',null);return !!(p&&p.w&&p.h&&p.age)}
function targets(){
  const p=profile(),w=+p.w,h=+p.h,a=+p.age,act=+p.act||1.375;
  const bmr=10*w+6.25*h-5*a+(p.sex==='m'?5:-161),tdee=bmr*act;
  let k=tdee+(p.goal==='lose'?-500:p.goal==='gain'?300:0);
  const floor=p.sex==='m'?1500:1200;if(k<floor)k=floor;
  const ov=get('nf_targets',{}); // manual overrides
  if(ov.kcal>0)k=ov.kcal;else if(ov.adj&&isFinite(ov.adj)&&Math.abs(ov.adj)<=1000)k+=+ov.adj; // weekly adaptive adjustment (weight-gain plan)
  const pk=p.goal==='lose'?2:p.goal==='gain'?1.8:1.6;
  const prot=ov.p>0?ov.p:w*pk,fat=ov.f>0?ov.f:k*.25/9,carb=ov.c>0?ov.c:Math.max(0,(k-prot*4-fat*9)/4);
  const water=ov.water>0?ov.water:Math.round(w*35/50)*50;
  const steps=(get('nf_steps',{}).p||{}).g||7000;
  return {adj:+(ov.adj||0),kcal:Math.round(k),p:Math.round(prot),c:Math.round(carb),f:Math.round(fat),water,steps,bmr:Math.round(bmr),tdee:Math.round(tdee),goal:p.goal,w};
}

/* ---------- food diary ---------- */
// nf_diary = { 'YYYY-MM-DD': { b:[item], l:[], d:[], s:[] } } ; item = {n, g, k, p, c, f, src, id?, t}
const MEALS=[['b','الفطار','🌅'],['l','الغدا','🍽️'],['d','العشا','🌙'],['s','سناكس','🍎']];
function diary(){return get('nf_diary',{})}
function dayLog(k=dk()){const D=diary();return D[k]||{b:[],l:[],d:[],s:[]}}
function saveDay(k,day){const D=diary();D[k]=day;
  // keep the last 120 days only
  const ks=Object.keys(D).sort();while(ks.length>120)delete D[ks.shift()];set('nf_diary',D)}
function addFood(meal,item,k=dk()){const day=dayLog(k);(day[meal]=day[meal]||[]).push(Object.assign({t:Date.now()},item));saveDay(k,day);
  const R=get('nf_recent',[]).filter(x=>x.n!==item.n);R.unshift({n:item.n,g:item.g,k:item.k,p:item.p,c:item.c,f:item.f,src:item.src,per:item.per||null,unit:item.unit||'g'});set('nf_recent',R.slice(0,25));
  try{window.NFJ&&NFJ.award('diary')}catch(e){}}
function removeFood(meal,i,k=dk()){const day=dayLog(k);if(day[meal]){day[meal].splice(i,1);saveDay(k,day)}}
function sumItems(arr){return (arr||[]).reduce((a,x)=>({k:a.k+(+x.k||0),p:a.p+(+x.p||0),c:a.c+(+x.c||0),f:a.f+(+x.f||0)}),{k:0,p:0,c:0,f:0})}
function totals(k=dk()){const day=dayLog(k);return MEALS.reduce((a,[m])=>{const s=sumItems(day[m]);return {k:a.k+s.k,p:a.p+s.p,c:a.c+s.c,f:a.f+s.f}},{k:0,p:0,c:0,f:0})}

/* ---------- water ---------- */
function water(k=dk()){return (get('nf_water',{})[k])||0}
function addWater(ml,k=dk()){const W=get('nf_water',{});W[k]=Math.max(0,(W[k]||0)+ml);const ks=Object.keys(W).sort();while(ks.length>120)delete W[ks.shift()];set('nf_water',W);
  const t=targets();if(ml>0&&W[k]>=t.water&&W[k]-ml<t.water){try{window.NFJ&&NFJ.award('water')}catch(e){}}return W[k]}

/* ---------- steps (written by steps.js) ---------- */
function steps(k=dk()){const S=get('nf_steps',{d:{}});const d=(S.d||{})[k];return d?{s:Math.round(d.s||0),km:d.km||0,k:d.k||0}:{s:0,km:0,k:0}}

/* ---------- lifting log ---------- */
// nf_lift = { sessions:[{t, ex:[{id,n,sets:[{w,r}]}]}], cfg:{ id:{lo,hi} } }
function lifts(){return get('nf_lift',{sessions:[],cfg:{}})}
function saveLifts(L){if(L.sessions.length>400)L.sessions=L.sessions.slice(-400);set('nf_lift',L)}
const e1rm=(w,r)=>r>0&&w>0?(r===1?w:w*(1+Math.min(r,12)/30)):0; // Epley (1985), reliable up to ~10-12 reps

/* ---------- weight (latest known) ---------- */
function weightLog(){const H=get('nf_wlog',[]);return Array.isArray(H)?H:[]}
function addWeight(kg,k=dk()){const H=weightLog().filter(x=>x.d!==k);H.push({d:k,w:+kg});H.sort((a,b)=>a.d<b.d?-1:1);set('nf_wlog',H.slice(-365));
  const p=get('nut-calc',{});if(p&&typeof p==='object'){p.w=+kg;set('nut-calc',p)}}

/* ---------- short summary for the AI assistant (no names, no identifiers) ---------- */
function summary(){
  const lines=[],t=targets(),p=profile(),today=dk();
  if(hasProfile())lines.push(`الملف: ${p.sex==='m'?'ذكر':'أنثى'}، ${p.age} سنة، طول ${p.h} سم، وزن ${p.w} كجم، الهدف: ${({lose:'نزول وزن',keep:'تثبيت',gain:'زيادة عضل'})[p.goal]||p.goal}.`);
  lines.push(`الأهداف اليومية: ${t.kcal} سعر، بروتين ${t.p} جم، كارب ${t.c} جم، دهون ${t.f} جم، مية ${t.water} مل، ${t.steps} خطوة.`);
  const T=totals(today),dl=dayLog(today),names=MEALS.flatMap(([m,l])=>(dl[m]||[]).map(x=>`${l}: ${x.n}${x.g?' '+Math.round(x.g)+(x.unit==='ml'?'مل':'جم'):''}`)).slice(0,14);
  if(T.k>0)lines.push(`النهارده أكل لحد دلوقتي: ${Math.round(T.k)} سعر، بروتين ${Math.round(T.p)} جم، كارب ${Math.round(T.c)} جم، دهون ${Math.round(T.f)} جم. الأصناف: ${names.join('، ')}.`);
  else lines.push('النهارده لسه ماسجّلش أكل.');
  lines.push(`المية النهارده: ${water(today)} مل. الخطوات النهارده: ${steps(today).s}.`);
  let wk=0,days=0;for(let i=1;i<=7;i++){const x=totals(addDays(today,-i));if(x.k>0){wk+=x.k;days++}}
  if(days)lines.push(`متوسط السعرات آخر ${days} أيام مسجّلة: ${Math.round(wk/days)} سعر.`);
  const W=weightLog();if(W.length>=2){const a=W[Math.max(0,W.length-8)],b=W[W.length-1];lines.push(`الوزن: ${b.w} كجم (${b.d})، وكان ${a.w} كجم (${a.d}).`)}
  const L=lifts().sessions.slice(-3);if(L.length)lines.push('آخر تمارين حديد: '+L.map(s=>new Date(s.t).toISOString().slice(0,10)+': '+s.ex.map(e=>e.n+' '+e.sets.map(x=>x.w+'×'+x.r).join('/')).join('، ')).join(' | ')+'.');
  try{const LB=get('nf_labs',[]);if(LB.length){const x=LB.slice().sort((a,b)=>a.d<b.d?-1:1).pop(),r=x.r||{};const ks=Object.keys(r).sort((a,b)=>r[b][3]-r[a][3]);if(ks.length)lines.splice(Math.min(2,lines.length),0,`آخر تحاليل دم (${x.d}): `+ks.slice(0,10).map(k=>`${r[k][4]} ${r[k][0]} ${r[k][1]} (${r[k][2]})`).join('، ')+'. (تفاصيل وخطة في [[go:labs.html|صوّر تحاليلك]])')}}catch(e){}
  try{const g=get('nf_glp1',null),N={mj:'مونجارو',oz:'أوزمبك',wg:'ويجوفي',sx:'ساكسندا',ot:'حقنة تخسيس'};if(g&&N[g.drug]){const S={nau:'غثيان',vom:'ترجيع',dia:'إسهال',con:'إمساك',hb:'حرقان',tir:'تعب',app:'فقدان شهية',diz:'دوخة',hair:'تساقط شعر'},c={};for(let i=0;i<7;i++){const x=(g.sym||{})[addDays(today,-i)]||{};Object.keys(S).forEach(k=>{if(x[k])c[k]=Math.max(c[k]||0,x[k])})}
    const sy=Object.keys(c).map(k=>S[k]+(c[k]>=3?' (شديد)':'')).join('، ');lines.splice(1,0,`بياخد ${N[g.drug]}${g.dose>0?' '+g.dose+' مجم':''} (${g.drug==='sx'?'يومي':'أسبوعي'}). أعراض آخر ٧ أيام: ${sy||'مفيش متسجّل'}. (صفحة [[go:glp1.html|رفيق حقن التخسيس]])`)}}catch(e){}
  return lines.join('\n').slice(0,1800);
}

/* ---------- «جدولي»: saved plans + InBody sheet photos (nf_ keys → saved to the account like the rest) ---------- */
const MY={
  diet:()=>get('nf_my_diet',null),
  saveDiet:o=>set('nf_my_diet',Object.assign({t:Date.now()},o)),
  train:()=>get('nf_my_train',null),
  saveTrain:o=>set('nf_my_train',Object.assign({t:Date.now()},o)),
  sheets:()=>{const L=get('nf_my_ibimg',[]);return Array.isArray(L)?L.filter(x=>x&&x.img):[]},
  addSheet(img,d){if(!img||img.length>300000)return;let L=MY.sheets().filter(x=>x.img!==img);L.push({t:Date.now(),d:d||dk(),img});
    while(L.length>3||JSON.stringify(L).length>380000)L.shift();set('nf_my_ibimg',L)},
  // shrink a photo to a light JPEG data URL (~60–150 KB) so it fits the account copy
  shrink(src,max=900){return new Promise(res=>{const im=new Image();im.onload=()=>{try{const s=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);
      const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);let q=.62,u=c.toDataURL('image/jpeg',q);while(u.length>200000&&q>.3){q-=.08;u=c.toDataURL('image/jpeg',q)}res(u)}catch(e){res(null)}};im.onerror=()=>res(null);im.src=src})}
};
window.NFD={MY,get,set,dk,addDays,A,num,MEALS,profile,hasProfile,targets,diary,dayLog,saveDay,addFood,removeFood,sumItems,totals,water,addWater,steps,lifts,saveLifts,e1rm,weightLog,addWeight,summary};
})();
