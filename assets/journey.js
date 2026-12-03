/* NutFit Journey — levels, XP, badges, weekly challenges (stored on device) */
(()=>{
const A=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const KEY='nf_j';
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){return null}};
let S=load();
const blank=()=>({v:1,name:'',color:'g',sym:'💪',xp:0,c:{},day:{},badges:{},maxLv:1,bestStreak:0,chDone:0,ch:{},log:[],start:Date.now()});
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const COLORS={g:['#259D4E','#1d7a3e'],b:['#1e6fd9','#164f9c'],o:['#f07c12','#b85a06'],p:['#7a3fd1','#552a96'],r:['#d63a3a','#9d2424'],t:['#0f9488','#0b6b62']};
const SYMS=['💪','🔥','⚡','🦁','🦅','🌿','🏃','🎯'];
const LV=[
 {n:1,en:'Beginner',ar:'مبتدئ',ic:'🌱',xp:0,st:0,ch:0},
 {n:2,en:'Active',ar:'نشيط',ic:'⚡',xp:300,st:1,ch:0,need:'أول بطاقة تقدّم'},
 {n:3,en:'Consistent',ar:'ملتزم',ic:'🔁',xp:1000,st:4,ch:0},
 {n:4,en:'Performance Athlete',ar:'رياضي محترف',ic:'🏋️',xp:2500,st:8,ch:3},
 {n:5,en:'NUTFIT Champion',ar:'بطل NutFit',ic:'👑',xp:5000,st:12,ch:10}];
const REWARDS={3:'كود خصم ١٠٪ على الاشتراك',4:'استشارة مجانية ١٥ دقيقة على الواتساب',5:'خصم ٢٠٪ + لقب NUTFIT Champion'};
const ACT={prog:[100,1,'سجّلت بطاقة تقدّمك'],labs:[60,1,'حلّلت تحاليلك'],kids:[30,3,'تابعت نمو طفلك'],rescue:[60,2,'كمّلت خطة الإنقاذ'],hiit:[50,1,'كمّلت تمرين HIIT'],steps:[40,1,'وصلت لهدف خطواتك'],diary:[10,3,'سجّلت أكلك'],water:[20,1,'كمّلت هدف المية'],lift:[40,1,'سجّلت تمرين حديد'],reps:[20,2,'عدّيت عدّاتك بالكاميرا'],walk:[15,2,'سجّلت مشوار مشي'],train:[40,1,'عملت برنامج تمرين'],inbody:[40,1,'عملت نظام أكل'],plate:[20,3,'حللت طبقك'],read:[10,2,'قريت وتعلّمت'],ch:[0,9,'خلّصت تحدي'],streak:[50,1,'أسبوع ورا أسبوع']};
/* weekly streak from progress history */
function progHist(){try{return JSON.parse(localStorage.getItem('nf_prog')||'[]')}catch(e){return[]}}
function streak(){const h=progHist();if(!h.length)return 0;let n=1;for(let i=h.length-1;i>0;i--){const g=(h[i].t-h[i-1].t)/864e5;if(g<=(h[i].per==='m'?40:10))n++;else break}
  const lastGap=(Date.now()-h[h.length-1].t)/864e5;return lastGap>10&&h[h.length-1].per!=='m'?0:n}
function kgDone(){const h=progHist();if(h.length<2)return false;const f=h[0],l=h[h.length-1],d=l.w-f.w;return l.goal==='gain'?d>=2:l.goal==='keep'?h.length>=4&&Math.abs(d)<=1:d<=-2}
function weekKey(){const d=new Date();const s=new Date(d.getFullYear(),d.getMonth(),d.getDate()-((d.getDay()+1)%7));return s.getFullYear()+'-'+(s.getMonth()+1)+'-'+s.getDate()}
const BADGES=[
 ['start','🚀','بداية الرحلة','اخترت اسمك وبدأت رحلتك',s=>!!s.name],
 ['first','🥇','أول خطوة','أول بطاقة تقدّم',s=>(s.c.prog||0)>=1],
 ['streak4','🔥','ولّعت','٤ أسابيع تسجيل ورا بعض',s=>s.bestStreak>=4],
 ['streak12','💎','ماسي','١٢ أسبوع تسجيل ورا بعض',s=>s.bestStreak>=12],
 ['rescue3','🆘','مابيستسلمش','٣ خطط إنقاذ مكتملة',s=>(s.c.rescue||0)>=3],
 ['travel','✈️','مسافر ملتزم','خطة إنقاذ في الفندق أو السفر',s=>(s.c.rescue_hotel||0)>=1],
 ['kg2','📉','أول ٢ كيلو','حققت ٢ كجم ناحية هدفك',s=>kgDone()],
 ['plan','📋','مخطط محترف','عملت برنامج تمرين ونظام أكل',s=>(s.c.train||0)>=1&&(s.c.inbody||0)>=1],
 ['plate10','🥗','عين الخبير','حللت ١٠ أطباق',s=>(s.c.plate||0)>=10],
 ['water','💧','ملك المية','خلّصت تحدي المية',s=>!!(s.c.ch_water)],
 ['ch1','🎯','أول تحدي','خلّصت أول تحدي أسبوعي',s=>s.chDone>=1],
 ['ch5','🏅','صاحب تحديات','خلّصت ٥ تحديات',s=>s.chDone>=5],
 ['reader','📚','قارئ ذكي','قريت ١٠ مرات من المقالات أو الإصابات',s=>(s.c.read||0)>=10],
 ['ramadan','🌙','رمضاني ملتزم','نشاط في رمضان (بادج موسمي)',s=>!!s.c.ramadan],
 ['champ','👑','البطل','وصلت لمستوى NUTFIT Champion',s=>s.maxLv>=5]];
const CH=[
 ['water','💧','مية ٢٫٥ لتر يوميًا',7,300],['steps','🚶','٨ آلاف خطوة',5,200],['train3','💪','٣ تمارين في الأسبوع',3,200],
 ['protein','🍗','بروتين في كل وجبة',7,250],['sugar','🍬','من غير سكر مضاف',7,300],['sleep','😴','نوم ٧ ساعات',5,200]];
function weekCh(){const d=new Date();const st=new Date(d.getFullYear(),d.getMonth(),d.getDate()-((d.getDay()+1)%7));const n=Math.round(st.getTime()/6048e5);return [CH[n%6],CH[(n+2)%6],CH[(n+4)%6]]}
function level(s){let L=1;for(const l of LV){if(s.xp>=l.xp&&s.bestStreak>=l.st&&s.chDone>=l.ch&&(l.n!==2||(s.c.prog||0)>=1))L=l.n}return Math.max(L,s.maxLv||1)}
/* ---------- emblem SVG ---------- */
function emblem(lv,color,sym,size=120){
  const [c1,c2]=COLORS[color]||COLORS.g,gold='#E3B341',id='e'+Math.random().toString(36).slice(2,7);
  const rim=lv>=5?gold:lv>=3?'#fff':'rgba(255,255,255,.7)';
  const shield='M60 8 L100 22 V58 C100 84 82 102 60 112 C38 102 20 84 20 58 V22 Z';
  let s=`<svg class="njem lv${lv}" viewBox="0 0 120 124" width="${size}" height="${size}" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient><radialGradient id="${id}g" cx=".35" cy=".25" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`;
  if(lv>=5)s+=`<circle cx="60" cy="62" r="58" fill="${gold}" opacity=".18"/>`;
  if(lv>=4)s+=`<g fill="${lv>=5?gold:c1}" opacity=".9"><path d="M22 40 C6 38 0 52 2 64 C10 58 16 60 22 56Z"/><path d="M22 54 C8 56 4 70 8 80 C14 72 20 72 24 66Z"/><path d="M98 40 C114 38 120 52 118 64 C110 58 104 60 98 56Z"/><path d="M98 54 C112 56 116 70 112 80 C106 72 100 72 96 66Z"/></g>`;
  if(lv===1)s+=`<circle cx="60" cy="62" r="42" fill="url(#${id})" stroke="${rim}" stroke-width="4"/><circle cx="60" cy="62" r="42" fill="url(#${id}g)"/>`;
  else s+=`<path d="${shield}" fill="url(#${id})" stroke="${rim}" stroke-width="${lv>=5?6:4}" stroke-linejoin="round"/><path d="${shield}" fill="url(#${id}g)"/>`;
  if(lv>=3)s+=`<g fill="none" stroke="${lv>=5?gold:'#fff'}" stroke-width="2.4" stroke-linecap="round" opacity=".85"><path d="M36 96 C28 86 26 74 30 64"/><path d="M84 96 C92 86 94 74 90 64"/></g><g fill="${lv>=5?gold:'#fff'}" opacity=".85"><ellipse cx="29" cy="74" rx="3" ry="6" transform="rotate(-20 29 74)"/><ellipse cx="31" cy="86" rx="3" ry="6" transform="rotate(-35 31 86)"/><ellipse cx="91" cy="74" rx="3" ry="6" transform="rotate(20 91 74)"/><ellipse cx="89" cy="86" rx="3" ry="6" transform="rotate(35 89 86)"/></g>`;
  if(lv>=5)s+=`<path d="M40 14 L46 2 L54 10 L60 0 L66 10 L74 2 L80 14 Z" fill="${gold}" stroke="#a87b12" stroke-width="1.5"/>`;
  s+=`<text x="60" y="${lv===1?74:70}" text-anchor="middle" font-size="${lv===1?36:34}">${sym}</text>`;
  s+=`<g transform="translate(60 ${lv===1?108:110})"><circle r="11" fill="${lv>=5?gold:'#0f2a1a'}" stroke="#fff" stroke-width="2.5"/><text y="4.5" text-anchor="middle" font-size="13" font-weight="800" fill="#fff" font-family="Cairo,sans-serif">${A(lv)}</text></g></svg>`;
  return s}
/* ---------- UI: toast, chip, level-up ---------- */
function toast(t){let el=document.getElementById('njtoast');if(!el){el=document.createElement('div');el.id='njtoast';el.className='njtoast';document.body.appendChild(el)}
  el.innerHTML=t;el.classList.remove('on');void el.offsetWidth;el.classList.add('on');clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove('on'),2600)}
function chip(){if(!S||!S.name)return;let a=document.querySelector('.njchip');const lv=level(S),L=LV[lv-1];
  if(!a){const mob=matchMedia('(max-width:600px)').matches,nav=mob?document.body:document.querySelector('nav .wrap');if(!nav)return;a=document.createElement('a');a.className='njchip'+(mob?' mob':'');a.href='me.html';nav.appendChild(a)}
  a.innerHTML=emblem(lv,S.color,S.sym,34)+`<span><b>${L.ar}</b><small>${A(S.xp)} XP</small></span>`;a.setAttribute('aria-label','رحلتي: مستوى '+L.ar)}
function confetti(){const c=document.createElement('canvas');c.className='njconf';document.body.appendChild(c);const x=c.getContext('2d');c.width=innerWidth;c.height=innerHeight;
  const P=[...Array(140)].map(()=>({x:Math.random()*c.width,y:-20-Math.random()*c.height*.5,v:2+Math.random()*4,r:Math.random()*6.28,s:5+Math.random()*7,c:['#259D4E','#E3B341','#5ee08b','#ff6b6b','#1e6fd9'][Math.random()*5|0]}));let t=0;
  (function f(){x.clearRect(0,0,c.width,c.height);P.forEach(p=>{p.y+=p.v;p.x+=Math.sin(p.y/30);p.r+=.1;x.save();x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;x.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);x.restore()});if(++t<220)requestAnimationFrame(f);else c.remove()})()}
function levelUp(lv){const L=LV[lv-1];const d=document.createElement('div');d.className='njlu';d.setAttribute('role','dialog');
  d.innerHTML=`<div class="njluc"><small>مبروك! 🎉 وصلت لمستوى جديد</small>${emblem(lv,S.color,S.sym,170)}<h2>${L.ic} ${L.ar}</h2><p dir="ltr">Level ${lv} · ${L.en}</p>${REWARDS[lv]?`<div class="njrw">🎁 فتحت مكافأة: <b>${REWARDS[lv]}</b></div>`:''}<div class="njlub"><a class="btn" href="me.html#share">📤 شارك إنجازك</a><button class="btn ghost" type="button">كمّل</button></div></div>`;
  document.body.appendChild(d);d.querySelector('button').onclick=()=>d.remove();d.addEventListener('click',e=>{if(e.target===d)d.remove()});confetti()}
function check(){if(!S)return;const st=streak();if(st>S.bestStreak)S.bestStreak=st;
  const newB=[];BADGES.forEach(([id,ic,n,,t])=>{if(!S.badges[id]&&t(S)){S.badges[id]=Date.now();newB.push([ic,n])}});
  const lv=level(S);const up=lv>S.maxLv;S.maxLv=lv;
  if(level(S)>=5&&!S.badges.champ){S.badges.champ=Date.now();newB.push(['👑','البطل'])}
  save();chip();
  if(up&&S.name)setTimeout(()=>levelUp(lv),newB.length?2700:300);
  if(S.name)newB.forEach((b,i)=>setTimeout(()=>toast(`<span class="njbi">${b[0]}</span> بادج جديد: <b>${b[1]}</b>`),i*2700));
  document.dispatchEvent(new CustomEvent('nfj'))}
function award(a,meta){
  if(!S){S=blank()}const def=ACT[a];if(!def)return 0;try{window.NFT&&NFT(a)}catch(e){}const d=today();S.day[d]=S.day[d]||{};
  const used=S.day[d][a]||0;if(used>=def[1]){S.c[a]=(S.c[a]||0)+1;if(a==='rescue'&&meta&&meta.place==='hotel')S.c.rescue_hotel=(S.c.rescue_hotel||0)+1;save();check();return 0}
  S.day[d][a]=used+1;S.c[a]=(S.c[a]||0)+1;if(a==='rescue'&&meta&&meta.place==='hotel')S.c.rescue_hotel=(S.c.rescue_hotel||0)+1;
  const now=new Date();if(now>=new Date(2027,1,7)&&now<new Date(2027,2,10))S.c.ramadan=1;
  let pts=meta&&meta.pts||def[0];
  if(a==='prog'){const st=streak();if(st>=2)pts+=50}
  S.xp+=pts;S.log.unshift([Date.now(),pts,meta&&meta.label||def[2]]);S.log=S.log.slice(0,30);
  Object.keys(S.day).forEach(k=>{if(Object.keys(S.day).length>40&&k!==d)delete S.day[k]});
  save();if(S.name)toast(`⚡ <b>+${A(pts)} XP</b> · ${meta&&meta.label||def[2]}`);check();return pts}
/* passive: reading */
if(/articles|injuries/.test(location.pathname)){let done=false;addEventListener('scroll',()=>{if(done)return;const h=document.documentElement;if((h.scrollTop+innerHeight)/h.scrollHeight>.6){done=true;award('read')}},{passive:true})}
window.NFJ={award,get:()=>S,set:v=>{S=v;save();check()},blank,save:()=>save(),emblem,LV,BADGES,CH,REWARDS,COLORS,SYMS,level,streak,weekKey,weekCh,check,A,toast};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{chip();if(S)check()});else{chip();if(S)check()}
})();
