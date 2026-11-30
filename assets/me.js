/* NutFit Journey page */
{
const $=id=>document.getElementById(id);
const J=window.NFJ,A=J.A;
let S=J.get();
const DAYS=['سبت','حد','اتنين','تلات','أربع','خميس','جمعة'];
function setup(){
  const s=S||J.blank();let col=s.color,sym=s.sym;
  $('njsetup').hidden=false;$('njmain').hidden=true;
  $('njname').value=s.name||'';
  const prev=()=>$('njprev').innerHTML=J.emblem(1,col,sym,130);
  $('njcols').innerHTML=Object.entries(J.COLORS).map(([k,[c]])=>`<button type="button" data-c="${k}" style="background:${c}" aria-label="لون" aria-pressed="${k===col}"></button>`).join('');
  $('njsyms').innerHTML=J.SYMS.map(x=>`<button type="button" data-s="${x}" aria-pressed="${x===sym}">${x}</button>`).join('');
  $('njcols').onclick=e=>{const b=e.target.closest('button');if(!b)return;col=b.dataset.c;$('njcols').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));prev()};
  $('njsyms').onclick=e=>{const b=e.target.closest('button');if(!b)return;sym=b.dataset.s;$('njsyms').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));prev()};
  prev();
  $('njsf').onsubmit=e=>{e.preventDefault();const n=$('njname').value.trim().slice(0,18);if(!n){$('njname').focus();return}
    const cur=J.get()||J.blank();cur.name=n;cur.color=col;cur.sym=sym;J.set(cur);S=J.get();main();window.scrollTo({top:0,behavior:'smooth'})};
}
function req(ok,t){return `<li class="${ok?'ok':''}">${ok?'✅':'⬜'} ${t}</li>`}
function main(){
  S=J.get();$('njsetup').hidden=true;$('njmain').hidden=false;
  const lv=J.level(S),L=J.LV[lv-1],N=J.LV[lv]||null,st=J.streak();
  let bar='';
  if(N){const p=Math.min(100,Math.round((S.xp-L.xp)/(N.xp-L.xp)*100));
    bar=`<div class="njnext"><div class="njbar"><i style="width:${Math.max(3,p)}%"></i></div><p>المستوى الجاي: <b>${N.ic} ${N.ar}</b> <span dir="ltr">(${N.en})</span></p><ul class="njreq">${req(S.xp>=N.xp,`${A(N.xp)} XP (معاك ${A(S.xp)})`)}${N.st?req(S.bestStreak>=N.st,N.n===2?'أول بطاقة تقدّم':`${A(N.st)} أسابيع تسجيل ورا بعض (أحسن رقم ليك ${A(S.bestStreak)})`):''}${N.ch?req(S.chDone>=N.ch,`${A(N.ch)} تحديات (خلّصت ${A(S.chDone)})`):''}</ul></div>`}
  else bar='<div class="njnext"><p>👑 وصلت لأعلى مستوى. إنت بطل NutFit!</p></div>';
  $('njhead').innerHTML=`<div class="njav">${J.emblem(lv,S.color,S.sym,150)}</div><div class="njinfo"><small>رحلة</small><h2 class="njnm">${esc(S.name)}</h2><p class="njtitle">${L.ic} ${L.ar}<span dir="ltr" class="njen">Level ${lv} · ${L.en}</span></p>
   <div class="njkpi"><span><b>${A(S.xp)}</b>XP</span><span><b>🔥 ${A(st)}</b>أسابيع حالية</span><span><b>${A(Object.keys(S.badges).length)}</b>بادج</span><span><b>${A(S.chDone)}</b>تحدي</span></div>${bar}
   <button type="button" class="njedit" id="njedit">✏️ عدّل الاسم والشكل</button></div>`;
  $('njedit').onclick=setup;
  // roadmap
  $('njroad').innerHTML=J.LV.map(l=>`<li class="${l.n<=lv?'on':''}${l.n===lv?' cur':''}">${J.emblem(l.n,l.n<=lv?S.color:'g',l.n<=lv?S.sym:'🔒',64)}<b>${l.ic} ${l.ar}</b><small dir="ltr">${l.en}</small>${J.REWARDS[l.n]?`<em>🎁 ${J.REWARDS[l.n]}</em>`:''}</li>`).join('');
  // badges
  $('njbadges').innerHTML=J.BADGES.map(([id,ic,n,d])=>{const g=S.badges[id];return `<li class="${g?'got':''}"><span>${g?ic:'🔒'}</span><b>${n}</b><small>${g?new Date(g).toLocaleDateString('ar-EG',{day:'numeric',month:'short'}):d}</small></li>`}).join('');
  ch();rewards();logs();
}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* weekly challenges */
function ch(){
  const wk=J.weekKey();if(!S.ch||S.ch.wk!==wk){S.ch={wk,on:{},m:{},done:{}};J.save()}
  const C=J.weekCh();const td=(new Date().getDay()+1)%7;
  $('njch').innerHTML=C.map(([id,ic,n,tgt,xp])=>{const on=S.ch.on[id],m=S.ch.m[id]||[],dn=S.ch.done[id];
    return `<div class="njc${on?' on':''}${dn?' dn':''}" data-id="${id}"><div class="njch1"><span class="njci">${ic}</span><div><b>${n}</b><small>${A(tgt)} أيام من ٧ · +${A(xp)} XP</small></div>${on?`<span class="njcp">${A(m.length)}/${A(tgt)}</span>`:`<button type="button" class="btn ghost njjoin">ابدأ التحدي</button>`}</div>
    ${on?`<div class="njdays">${DAYS.map((d,i)=>`<button type="button" data-d="${i}" aria-pressed="${m.includes(i)}" ${i>td||dn?'disabled':''}>${d}</button>`).join('')}</div>${dn?'<p class="njdn">🎉 خلّصت التحدي!</p>':''}`:''}</div>`}).join('');
  $('njch').querySelectorAll('.njjoin').forEach(b=>b.onclick=()=>{const id=b.closest('.njc').dataset.id;S.ch.on[id]=1;J.save();ch()});
  $('njch').querySelectorAll('.njdays button').forEach(b=>b.onclick=()=>{const id=b.closest('.njc').dataset.id,d=+b.dataset.d;const m=S.ch.m[id]=S.ch.m[id]||[];const i=m.indexOf(d);i>=0?m.splice(i,1):m.push(d);
    const c=J.CH.find(x=>x[0]===id);if(m.length>=c[3]&&!S.ch.done[id]){S.ch.done[id]=1;S.chDone++;S.c['ch_'+id]=1;J.save();J.award('ch',{pts:c[4],label:'خلّصت تحدي: '+c[2]});S=J.get()}else J.save();ch();main()});
}
/* rewards */
function code(lv){let h=0;for(const ch of (S.name+S.start+lv))h=(h*31+ch.charCodeAt(0))>>>0;return 'NF'+lv+'-'+h.toString(36).toUpperCase().slice(0,5)}
function rewards(){const lv=J.level(S);const R=Object.entries(J.REWARDS).filter(([l])=>+l<=lv);
  $('njrew').innerHTML=R.length?R.map(([l,t])=>{const c=code(l);const msg=`أهلًا د. محمد 👋 وصلت لمستوى ${J.LV[l-1].en} (Level ${l}) في رحلتي على NutFit، وعايز أستخدم مكافأتي: ${t}.\nالكود: ${c}\nالاسم: ${S.name} · ${S.xp} XP`;
    return `<div class="njrwc"><span>🎁</span><div><b>${t}</b><small>مستوى ${A(+l)} · الكود: <code>${c}</code></small></div><a class="btn" href="${window.NF&&NF.waLink?NF.waLink(msg):'book.html'}" target="_blank" rel="noopener">اطلب المكافأة</a></div>`}).join('')
   :`<p class="note">أول مكافأة بتفتح في مستوى ٣ (${J.LV[2].ar}): ${J.REWARDS[3]}. كمّل تسجيل تقدّمك كل أسبوع وهتوصل.</p>`}
function logs(){$('njlog').innerHTML=S.log.length?S.log.slice(0,10).map(([t,p,l])=>`<li><span>${l}</span><b>+${A(p)} XP</b><small>${new Date(t).toLocaleDateString('ar-EG',{day:'numeric',month:'short'})}</small></li>`).join(''):'<li><span>لسه مفيش نشاط. ابدأ بأي أداة من اللي فوق!</span></li>'}
/* share card */
const logo=new Image();logo.src='assets/brand/logo-h.webp';
async function card(){
  const lv=J.level(S),L=J.LV[lv-1];const cv=document.createElement('canvas');cv.width=1080;cv.height=1080;const c=cv.getContext('2d');
  try{await Promise.all([document.fonts.load('800 60px Cairo'),logo.decode()])}catch(e){}
  const g=c.createLinearGradient(0,0,1080,1080);g.addColorStop(0,'#0f2a1a');g.addColorStop(1,'#1c4a2d');c.fillStyle=g;c.fillRect(0,0,1080,1080);
  c.fillStyle='rgba(255,255,255,.05)';c.beginPath();c.arc(900,180,320,0,7);c.fill();c.beginPath();c.arc(120,960,260,0,7);c.fill();
  c.fillStyle='#fff';RR(c,330,60,420,120,30);c.fill();if(logo.naturalWidth){const h=86,w=h*logo.naturalWidth/logo.naturalHeight;c.drawImage(logo,540-w/2,77,w,h)}
  const svg=J.emblem(lv,S.color,S.sym,420).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ');const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);try{await im.decode()}catch(e){}
  c.drawImage(im,330,220,420,434);
  c.direction='rtl';c.textAlign='center';c.fillStyle='#E3B341';c.font='800 40px Cairo';c.fillText('🎉 وصلت لمستوى جديد',540,720);
  c.fillStyle='#fff';c.font='900 84px Cairo';c.fillText(`${L.ar}`,540,810);
  c.direction='ltr';c.fillStyle='#bfe8cd';c.font='700 38px Cairo';c.fillText(`Level ${lv} · ${L.en}`,540,866);
  c.direction='rtl';c.fillStyle='#fff';c.font='700 34px Cairo';c.fillText(`${S.name} · ${A(S.xp)} XP · ${A(Object.keys(S.badges).length)} بادج`,540,930);
  c.fillStyle='#259D4E';c.fillRect(0,990,1080,90);c.fillStyle='#fff';c.font='800 34px Cairo';c.textAlign='right';c.fillText('رحلتي مع NutFit',1010,1046);c.textAlign='left';c.direction='ltr';c.fillText('nutfit.pages.dev/me',70,1046);
  return cv}
function RR(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
$('njshare').onclick=async()=>{const cv=await card();const b=await new Promise(r=>cv.toBlob(r,'image/png'));const f=new File([b],'NutFit-level.png',{type:'image/png'});
  try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],text:'رحلتي مع NutFit 💪 '+location.origin+'/me'});return}}catch(e){if(e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='NutFit-level.png';document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),1500)};
/* backup / restore */
const enc=o=>'NFJ1.'+btoa(unescape(encodeURIComponent(JSON.stringify(o))));
const dec=s=>JSON.parse(decodeURIComponent(escape(atob(s.trim().replace(/^NFJ1\./,'')))));
$('njbk').onclick=async()=>{let p=[];try{p=JSON.parse(localStorage.getItem('nf_prog')||'[]')}catch(e){}const c=enc({j:J.get(),p});$('njcode').value=c;$('njcodew').hidden=false;
  try{await navigator.clipboard.writeText(c);J.toast('✅ اتنسخ الكود. احفظه في الملاحظات أو ابعته لنفسك.')}catch(e){$('njcode').select()}};
$('njwa').onclick=()=>{const c=$('njcode').value;if(c)window.open('https://wa.me/?text='+encodeURIComponent('كود رحلتي في NutFit (احتفظ بيه):\n'+c),'_blank')};
$('njrs').onclick=()=>{const v=$('njrcode').value;try{const o=dec(v);if(!o.j||typeof o.j.xp!=='number')throw 0;if(!confirm('هنرجّع رحلتك من الكود ده ونستبدل اللي على الجهاز. موافق؟'))return;
  localStorage.setItem('nf_prog',JSON.stringify(o.p||[]));J.set(o.j);S=J.get();main();J.toast('✅ رجّعنا رحلتك')}catch(e){J.toast('⚠️ الكود مش صحيح')}};
$('njreset').onclick=()=>{if(confirm('متأكد؟ هتمسح رحلتك ونقاطك من الجهاز ده.')){localStorage.removeItem('nf_j');location.reload()}};
document.addEventListener('nfj',()=>{if(!$('njmain').hidden){S=J.get()}});
S&&S.name?main():setup();
if(location.hash==='#share'&&S&&S.name)setTimeout(()=>{$('njshare').scrollIntoView({behavior:'smooth',block:'center'});$('njshare').classList.add('pulse')},500);
}
