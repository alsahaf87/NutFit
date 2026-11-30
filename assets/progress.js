/* NutFit — Clean Progress Snapshot (data stays on device) */
{
const $=id=>document.getElementById(id);
const A=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]).replace('.','٫');
const I=x=>'\u2066'+x+'\u2069';
const KEY='nf_prog';
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return[]}};
const save=h=>{try{localStorage.setItem(KEY,JSON.stringify(h))}catch(e){}};
const st={per:'w',goal:'lose',fmt:'sq'};
let H=load();
const last=H[H.length-1];
if(last){st.per=last.per||'w';st.goal=last.goal||'lose';if(last.n)$('pgn').value=last.n}
function segs(){document.querySelectorAll('.seg').forEach(s=>s.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===st[s.dataset.k])))}
segs();
function perUI(){const m=st.per==='m';$('pgdl').textContent=m?'عدد أيام الالتزام من ٣٠':'عدد أيام الالتزام من ٧';$('pgd').max=m?30:7;$('pgd').placeholder=m?'مثلًا ٢٢':'مثلًا ٥'}
perUI();
document.querySelectorAll('.seg').forEach(s=>s.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;st[s.dataset.k]=b.dataset.v;segs();if(s.dataset.k==='per')perUI();if(s.dataset.k==='fmt'&&cur)draw(cur)}));

const fmtD=t=>new Date(t).toLocaleDateString('ar-EG',{day:'numeric',month:'long'});
function streak(h){if(!h.length)return 0;let n=1;for(let i=h.length-1;i>0;i--){const g=(h[i].t-h[i-1].t)/864e5;if(g<=(h[i].per==='m'?40:10))n++;else break}return n}
function good(d,goal){if(goal==='gain')return d>0;if(goal==='keep')return Math.abs(d)<=0.5;return d<0}

/* ---------- canvas card ---------- */
const logo=new Image();logo.src='assets/brand/logo-h.webp';
const RR=(c,x,y,w,h,r)=>{c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()};
let cur=null;
async function draw(e){
  cur=e;const cv=$('pgc'),story=st.fmt==='st';cv.width=1080;cv.height=story?1920:1080;
  const c=cv.getContext('2d'),W=1080,Hh=cv.height;
  try{await Promise.all([document.fonts.load('800 60px Cairo'),document.fonts.load('600 30px Cairo'),logo.decode()])}catch(err){}
  const G='#259D4E',D='#0f2a1a';
  // background
  const bg=c.createLinearGradient(0,0,W,Hh);bg.addColorStop(0,'#f2faf4');bg.addColorStop(1,'#ffffff');c.fillStyle=bg;c.fillRect(0,0,W,Hh);
  c.fillStyle='rgba(37,157,78,.07)';c.beginPath();c.arc(W-60,120,260,0,7);c.fill();c.beginPath();c.arc(40,Hh-260,220,0,7);c.fill();
  c.direction='rtl';c.textBaseline='alphabetic';
  const P=70,sc=story?1.12:1;let y=story?150:70;
  // header
  const lh=story?96:82,lw=logo.naturalWidth?lh*logo.naturalWidth/logo.naturalHeight:300;
  if(logo.naturalWidth)c.drawImage(logo,W-P-lw,y,lw,lh);
  c.textAlign='left';c.fillStyle='#678';c.font='600 30px Cairo';
  const idx=H.indexOf(e)+1;
  c.fillText((e.per==='m'?'الشهر ':'الأسبوع ')+A(idx),P,y+36);c.font='500 26px Cairo';c.fillText(fmtD(e.t),P,y+74);
  y+=lh+(story?90:52);
  // title
  c.textAlign='right';c.fillStyle=D;c.font=`800 ${Math.round(50*sc)}px Cairo`;
  c.fillText(e.n?`تقدّم ${e.n}`:'تقدّمي مع NutFit',W-P,y);y+=story?40:26;
  // hero number
  const prev=H[H.indexOf(e)-1],first=H[0];const ws=H.slice(0,H.indexOf(e)+1).slice(-8).map(x=>x.w);
  const d=prev?+(e.w-prev.w).toFixed(1):null,tot=first&&first!==e?+(e.w-first.w).toFixed(1):null;
  const boxH=story?330:250;RR(c,P,y,W-2*P,boxH,36);c.fillStyle=D;c.fill();
  c.fillStyle='rgba(255,255,255,.06)';c.beginPath();c.arc(P+120,y+boxH,220,0,7);c.fill();
  c.textAlign='right';c.fillStyle='#bfe8cd';c.font='700 32px Cairo';
  c.fillText(d===null?'بداية الرحلة 🚀':'التغيير من آخر تسجيل',W-P-50,y+(story?80:66));
  c.font=`900 ${story?150:118}px Cairo`;c.fillStyle=d===null?'#fff':(good(d,e.goal)?'#5ee08b':'#ffd166');
  const big=d===null?`${I(A(e.w))} كجم`:`${d>0?'↑':d<0?'↓':''} ${I(A(Math.abs(d)))} كجم`;
  let fs=story?140:116;const avail=W-2*P-100-(ws.length>=2?(story?300:280):0);c.font=`900 ${fs}px Cairo`;while(c.measureText(big).width>avail&&fs>60){fs-=6;c.font=`900 ${fs}px Cairo`}
  c.fillText(big,W-P-50,y+(story?240:186));
  if(tot!==null){c.font='600 30px Cairo';c.fillStyle='#d8efe0';c.fillText(`من البداية: ${tot>0?'↑':tot<0?'↓':''} ${I(A(Math.abs(tot)))} كجم`,W-P-50,y+boxH-(story?40:22))}
  // sparkline (left side of box)
  if(ws.length>=2){const sx=P+40,sw=story?260:240,sy=y+60,sh=boxH-120,mn=Math.min(...ws),mx=Math.max(...ws),rg=mx-mn||1;
    c.strokeStyle='#5ee08b';c.lineWidth=6;c.lineJoin='round';c.beginPath();ws.forEach((v,i)=>{const px=sx+i*sw/(ws.length-1),py=sy+(mx-v)/rg*sh;i?c.lineTo(px,py):c.moveTo(px,py)});c.stroke();
    const lx=sx+sw,ly=sy+(mx-ws[ws.length-1])/rg*sh;c.fillStyle='#fff';c.beginPath();c.arc(lx,ly,10,0,7);c.fill()}
  y+=boxH+(story?50:32);
  // tiles
  const days=e.d===''||e.d==null?null:+e.d,max=e.per==='m'?30:7;
  const tiles=[['الوزن الحالي',`${A(e.w)}`,'كجم'],e.wa?['مقاس الوسط',`${A(e.wa)}`,prev&&prev.wa?`سم ${e.wa-prev.wa>0?'↑':e.wa-prev.wa<0?'↓':''}${I(A(Math.abs(+(e.wa-prev.wa).toFixed(1))))}`:'سم']:null,['أسابيع متتالية',`🔥 ${A(streak(H.slice(0,H.indexOf(e)+1)))}`,e.per==='m'?'شهور':'تسجيل']].filter(Boolean);
  const tw=days!==null?(W-2*P-30)*0.62:(W-2*P);const th=story?230:190;const n=tiles.length,gap=18,tW=(tw-gap*(n-1))/n;
  tiles.forEach((t,i)=>{const x=W-P-(i+1)*tW-i*gap;RR(c,x,y,tW,th,28);c.fillStyle='#fff';c.fill();c.strokeStyle='#dfeee5';c.lineWidth=3;c.stroke();
    c.textAlign='center';c.fillStyle='#789';c.font='600 26px Cairo';c.fillText(t[0],x+tW/2,y+50);
    c.fillStyle=D;c.font=`800 ${story?70:60}px Cairo`;c.fillText(t[1],x+tW/2,y+th/2+(story?40:32));
    c.fillStyle='#1d7a3e';c.font='600 24px Cairo';c.fillText(t[2],x+tW/2,y+th-24)});
  if(days!==null){const rw=W-2*P-tw-30,x=P;RR(c,x,y,rw,th,28);c.fillStyle='#fff';c.fill();c.strokeStyle='#dfeee5';c.lineWidth=3;c.stroke();
    const cx=x+rw/2,cy=y+th/2-14,r=story?72:58;c.lineWidth=16;c.strokeStyle='#e6f2ea';c.beginPath();c.arc(cx,cy,r,0,7);c.stroke();
    c.strokeStyle=G;c.lineCap='round';c.beginPath();c.arc(cx,cy,r,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,days/max));c.stroke();c.lineCap='butt';
    c.textAlign='center';c.fillStyle=D;c.font=`800 ${story?50:42}px Cairo`;c.fillText(I(`${A(days)}/${A(max)}`),cx,cy+16);
    c.fillStyle='#789';c.font='600 24px Cairo';c.fillText('أيام التزام',cx,y+th-18)}
  y+=th+(story?40:26);
  // lift
  if(e.l){const lh2=story?120:96;RR(c,P,y,W-2*P,lh2,28);c.fillStyle='#fff6e0';c.fill();c.textAlign='right';c.fillStyle='#8a5a00';c.font='700 28px Cairo';c.fillText('🏆 أفضل رقم',W-P-36,y+lh2/2+10);
    c.fillStyle=D;c.font=`800 ${story?40:36}px Cairo`;c.textAlign='left';c.fillText(e.l,P+36,y+lh2/2+13,W-2*P-300);y+=lh2+(story?36:22)}
  // note
  if(e.note){c.textAlign='center';c.fillStyle='#345';c.font=`600 ${story?40:32}px Cairo`;c.fillText(`“${e.note}”`,W/2,y+(story?60:40),W-2*P);y+=story?100:56}
  if(story){c.textAlign='center';c.fillStyle=G;c.font='800 44px Cairo';c.fillText('خطوة صغيرة كل يوم = نتيجة كبيرة 💪',W/2,Math.max(y+80,(y+Hh-150)/2+20))}
  // footer
  const fh=story?150:96;c.fillStyle=G;c.fillRect(0,Hh-fh,W,fh);
  c.fillStyle='#fff';c.textAlign='right';c.font=`800 ${story?40:34}px Cairo`;c.fillText('مدربك في جيبك',W-P,Hh-fh/2+12);
  c.textAlign='left';c.font=`700 ${story?36:30}px Cairo`;c.direction='ltr';c.fillText('nutfit.pages.dev',P,Hh-fh/2+11);c.direction='rtl';
}

/* ---------- history panel ---------- */
function hist(){
  if(!H.length){$('pghist').hidden=true;$('pgstats').hidden=true;return}
  const f=H[0],l=H[H.length-1],tot=+(l.w-f.w).toFixed(1);
  const ws=H.slice(-12).map(x=>x.w),mn=Math.min(...ws),mx=Math.max(...ws),rg=mx-mn||1;
  const pts=ws.map((v,i)=>`${ws.length<2?150:i*300/(ws.length-1)},${10+(mx-v)/rg*60}`).join(' ');
  $('pgstats').innerHTML=`<div class="pgsg"><div><small>مرات التسجيل</small><b>${A(H.length)}</b></div><div><small>من البداية</small><b class="${good(tot,l.goal)?'ok':''}">${tot>0?'↑':tot<0?'↓':''} ${I(A(Math.abs(tot)))} كجم</b></div><div><small>متتالي</small><b>🔥 ${A(streak(H))}</b></div></div>${ws.length>1?`<svg viewBox="-6 0 312 80" class="pgsp" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="#259D4E" stroke-width="3" stroke-linejoin="round"/></svg>`:''}<p class="note">آخر تسجيل: ${fmtD(l.t)}. سجّل كل أسبوع في نفس اليوم والوقت (الصبح قبل الفطار) عشان المقارنة تبقى دقيقة.</p>`;
  $('pgstats').hidden=false;
  $('pghist').innerHTML=`<h3>سجل تقدّمك</h3><table class="pgtbl"><thead><tr><th>التاريخ</th><th>الوزن</th><th>الوسط</th><th>الالتزام</th><th></th></tr></thead><tbody>${H.map((x,i)=>`<tr><td>${fmtD(x.t)}</td><td>${A(x.w)}</td><td>${x.wa?A(x.wa):'—'}</td><td>${x.d!==''&&x.d!=null?A(x.d)+'/'+A(x.per==='m'?30:7):'—'}</td><td><button type="button" class="pgv" data-i="${i}">البطاقة</button></td></tr>`).reverse().join('')}</tbody></table><button type="button" class="pgclr" id="pgclr">امسح السجل من الجهاز</button>`;
  $('pghist').hidden=false;
  $('pghist').querySelectorAll('.pgv').forEach(b=>b.addEventListener('click',()=>{draw(H[+b.dataset.i]);$('pgout').hidden=false;$('pgout').scrollIntoView({behavior:'smooth'})}));
  $('pgclr').addEventListener('click',()=>{if(confirm('متأكد إنك عايز تمسح كل السجل؟')){H=[];save(H);hist();$('pgout').hidden=true}});
}
hist();

$('pgf').addEventListener('submit',e=>{e.preventDefault();
  const w=parseFloat($('pgw').value);if(!(w>=30&&w<=300)){$('pgw').focus();return}
  const max=st.per==='m'?30:7;let d=$('pgd').value===''?'':Math.max(0,Math.min(max,parseInt($('pgd').value)));
  const en={t:Date.now(),per:st.per,goal:st.goal,n:$('pgn').value.trim().slice(0,22),w,wa:parseFloat($('pgwa').value)||null,d,l:$('pgl').value.trim().slice(0,34),note:$('pgnote').value.trim().slice(0,60)};
  const L=H[H.length-1];if(L&&new Date(L.t).toDateString()===new Date(en.t).toDateString())H[H.length-1]=en;else H.push(en);
  save(H);hist();draw(en);window.NFJ&&NFJ.award('prog');$('pgout').hidden=false;$('pgout').scrollIntoView({behavior:'smooth',block:'start'});
  const msg='سجّلت تقدّمي على NutFit 💪 جرّب تعمل بطاقتك: '+location.origin+'/progress';$('pgwa2').href='https://wa.me/?text='+encodeURIComponent(msg);
});
const blob=()=>new Promise(r=>$('pgc').toBlob(r,'image/png'));
function dl(b){const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='NutFit-progress.png';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
$('pgsave').addEventListener('click',async()=>dl(await blob()));
$('pgshare').addEventListener('click',async()=>{const b=await blob();const f=new File([b],'NutFit-progress.png',{type:'image/png'});
  const text='تقدّمي مع NutFit 💪 '+location.origin+'/progress';
  try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],text});return}}catch(e){if(e.name==='AbortError')return}
  dl(b);setTimeout(()=>{location.href=$('pgwa2').href},600)});
$('pgics').addEventListener('click',()=>{
  const n=new Date();const add=(5-n.getDay()+7)%7||7;const f=new Date(n.getFullYear(),n.getMonth(),n.getDate()+add,10,0);
  const p=x=>String(x).padStart(2,'0');const ds=`${f.getFullYear()}${p(f.getMonth()+1)}${p(f.getDate())}T100000`;
  const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//NutFit//Progress//AR','BEGIN:VEVENT','UID:nutfit-weekly-'+Date.now()+'@nutfit.pages.dev','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z','DTSTART:'+ds,'DURATION:PT10M','RRULE:FREQ=WEEKLY;BYDAY=FR','SUMMARY:NutFit: سجّل تقدّمك الأسبوعي 💪','DESCRIPTION:اوزن نفسك الصبح قبل الفطار واعمل بطاقة تقدّمك: https://nutfit.pages.dev/progress','URL:https://nutfit.pages.dev/progress','BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:سجّل تقدّمك على NutFit','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));a.download='NutFit-weekly.ics';document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),1500)});
if(last){$('pgw').placeholder='آخر مرة: '+A(last.w)}
}
