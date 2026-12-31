/* NutFit — «قول أكلت إيه» sheet on the diary page: microphone or typing → review → add. Uses say.js (parser), nfdata.js, diary.js */
(function(){
const D=window.NFD,S=window.NFSay,Y=window.NFDIARY,$=id=>document.getElementById(id);if(!D||!S||!Y||!$('saySheet'))return;
const A=D.A,esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const L=(window.NFI18N&&NFI18N.lang)||'ar',SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let R=null,rec=null,on=false,base='',got=false,lg={ar:'ar-EG',en:'en-US',ur:'ur-PK',bn:'bn-BD'}[L];
const sheet=$('saySheet'),tx=$('sayT'),msg=t=>{$('sayM').textContent=t||''};
const defMeal=()=>{const h=new Date().getHours();return h<11?'b':h<17?'l':'d'};
function open(){sheet.hidden=false;document.body.style.overflow='hidden';reset();}
function close(){stop(true);sheet.hidden=true;document.body.style.overflow=''}
function reset(){R=null;tx.value='';$('sayOut').hidden=true;$('sayIn').hidden=false;msg('')}
document.querySelectorAll('[data-say]').forEach(b=>b.addEventListener('click',open));
$('sayX').addEventListener('click',close);sheet.addEventListener('click',e=>{if(e.target===sheet)close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!sheet.hidden)close()});
/* ---- microphone ---- */
const KB='الميكروفون مش شغال هنا. دوس على مربع الكتابة، واستخدم علامة الميكروفون 🎤 اللي في الكيبورد.';
const ERR={'not-allowed':'الميكروفون مقفول. اسمح للموقع يستخدمه، أو استخدم علامة الميكروفون 🎤 اللي في الكيبورد.','service-not-allowed':KB,'audio-capture':'مش لاقيين ميكروفون. اكتب أكلك في المربع.','network':'النت ضعيف. جرّب تاني أو اكتب أكلك في المربع.','no-speech':'ماسمعناش حاجة. قرّب الموبايل وجرّب تاني.','language-not-supported':KB};
function ui(v){on=v;$('sayMic').classList.toggle('on',v);$('sayMic').setAttribute('aria-pressed',v);$('sayML').textContent=v?'بنسمعك… دوس لما تخلّص':'دوس واتكلّم'}
function start(){
  if(!SR){msg(KB);tx.focus();return}
  base=tx.value.trim();got=false;let err=false;
  try{rec=new SR()}catch(e){msg(KB);return}
  rec.lang=lg;rec.interimResults=true;rec.continuous=false;rec.maxAlternatives=1;
  rec.onresult=e=>{let t='';for(let i=0;i<e.results.length;i++)t+=(i?' ':'')+e.results[i][0].transcript;got=!!t.trim();tx.value=(base?base+'، ':'')+t.trim()};
  rec.onerror=e=>{if(e.error==='aborted')return;if(e.error==='language-not-supported'&&lg==='ar-EG'){lg='ar-SA';err=true;setTimeout(start,300);return}err=true;msg(ERR[e.error]||KB)};
  rec.onend=()=>{if(!rec)return;rec=null;ui(false);if(got)calc();else if(!err)msg(ERR['no-speech'])};
  try{rec.start();ui(true);msg('')}catch(e){rec=null;ui(false);msg(KB)}
}
function stop(kill){if(!rec)return;const r=rec;if(kill){rec=null;ui(false);try{r.abort()}catch(e){}}else try{r.stop()}catch(e){}}
$('sayMic').addEventListener('click',()=>on?stop():start());
/* ---- review ---- */
function calc(){const t=tx.value.trim();if(!t){msg('قول أو اكتب أكلت إيه الأول.');return}
  R=S.parse(t,defMeal());
  if(!R.items.length&&!R.water){msg('مافهمناش أكلة من الكلام ده. جرّب كده: بيضتين وطبق فول وكوباية شاي.');return}
  msg('');$('sayIn').hidden=true;$('sayOut').hidden=false;draw()}
$('sayGo').addEventListener('click',()=>{if(on)stop();else calc()});
const per=it=>{const f=it.food,x=it.g/100;return {k:f[2]*x,p:f[3]*x,c:f[4]*x,f:f[5]*x}};
function sum(){const s=R.items.reduce((a,it)=>{const v=per(it);a.k+=v.k;a.p+=v.p;return a},{k:0,p:0});
  $('saySum').innerHTML=`<span><b>${A(Math.round(s.k))}</b> <small>سعر</small></span><span><b>${A(Math.round(s.p))}</b> <small>جم بروتين</small></span>`;$('sayAdd').disabled=!R.items.length&&!R.water}
const liq=f=>f[1]==='مشروبات'||/^لبن/.test(f[0]);
function draw(){
  $('sayHeard').textContent=tx.value.trim();
  $('sayList').innerHTML=R.items.map((it,i)=>`<li data-i="${i}"><div class="syt">${it.alts.length>1?`<select aria-label="غيّر الصنف">${it.alts.map((f,n)=>`<option value="${n}"${f===it.food?' selected':''}>${esc(f[0])}</option>`).join('')}</select>`:`<b>${esc(it.food[0])}</b>`}<button type="button" class="drm" data-x aria-label="امسح ${esc(it.food[0])}">✕</button></div>
   <div class="sya"><button type="button" data-d="-1" aria-label="قلّل">−</button><input inputmode="decimal" value="${it.g}" aria-label="الكمية"><i>${liq(it.food)?'مل':'جم'}</i><button type="button" data-d="1" aria-label="زوّد">+</button><select class="sym" aria-label="الوجبة">${D.MEALS.map(m=>`<option value="${m[0]}"${m[0]===it.meal?' selected':''}>${m[1]}</option>`).join('')}</select><span class="syk"></span></div>${it.est?'<small class="sye">كمية تقديرية، راجعها</small>':''}</li>`).join('')
   +(R.water?`<li class="syw"><div class="syt"><b>💧 مية</b><button type="button" class="drm" data-w aria-label="امسح المية">✕</button></div><div class="sya"><span>${A(R.water)} مل</span></div></li>`:'');
  $('sayUnk').hidden=!R.unknown.length;$('sayUnkT').textContent=R.unknown.join('، ');
  R.items.forEach((_,i)=>row(i));sum()}
function row(i){const li=$('sayList').children[i];li.querySelector('.syk').innerHTML=`<b>${A(Math.round(per(R.items[i]).k))}</b> <small>سعر</small>`}
$('sayList').addEventListener('click',e=>{const li=e.target.closest('li'),b=e.target.closest('button');if(!li||!b)return;
  if('w' in b.dataset){R.water=0;draw();return}const i=+li.dataset.i,it=R.items[i];
  if('x' in b.dataset){R.items.splice(i,1);if(!R.items.length&&!R.water){back();return}draw();return}
  if(b.dataset.d){const st=it.g<30?5:it.g<200?10:25;it.g=Math.max(1,Math.min(5000,Math.round((it.g+ +b.dataset.d*st)/5)*5||5));li.querySelector('input').value=it.g;row(i);sum()}});
$('sayList').addEventListener('input',e=>{if(e.target.tagName!=='INPUT')return;const i=+e.target.closest('li').dataset.i,g=D.num(e.target.value);if(g>0&&g<=5000){R.items[i].g=g;row(i);sum()}});
$('sayList').addEventListener('change',e=>{const li=e.target.closest('li');if(e.target.tagName!=='SELECT')return;const it=R.items[+li.dataset.i];
  if(e.target.classList.contains('sym')){it.meal=e.target.value;return}
  it.food=it.alts[+e.target.value];const r=S.grams(it.food,it.q);it.g=Math.max(1,Math.round(r.g));it.est=r.est;draw()});
function back(){$('sayOut').hidden=true;$('sayIn').hidden=false;R=null}
$('sayBack').addEventListener('click',back);
$('sayAdd').addEventListener('click',()=>{if(!R)return;const n=R.items.length;
  R.items.forEach(it=>{const f=it.food,v=per(it);D.addFood(it.meal,{n:f[0],g:it.g,k:v.k,p:v.p,c:v.c,f:v.f,src:'say',unit:liq(f)?'ml':'g',per:{k:f[2],p:f[3],c:f[4],f:f[5],serv:null}},Y.day())});
  if(R.water)D.addWater(R.water,Y.day());try{window.NFT&&NFT('say')}catch(e){}
  close();Y.render();Y.toast(n?'✅ اتضافوا ليومياتك':'✅ اتضافت المية')});
if(/[?&]say=1/.test(location.search)){open();try{history.replaceState(null,'',location.pathname+location.search.replace(/([?&])say=1&?/,'$1').replace(/[?&]$/,''))}catch(e){}}
})();
