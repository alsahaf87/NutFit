/* NutFit — «يومي» daily dashboard */
{
const D=window.NFD,$=id=>document.getElementById(id),A=D.A;
const ring=(id,v,t,col)=>{const C=2*Math.PI*42,p=Math.min(1,t?v/t:0);const el=$(id);
  el.querySelector('.rv').style.strokeDasharray=C;el.querySelector('.rv').style.strokeDashoffset=C*(1-p);el.classList.toggle('full',v>=t&&t>0)};
function greet(){const h=new Date().getHours();return h<12?'صباح الخير ☀️':h<18?'مساء الخير 🌤️':'مساء النور 🌙'}
function render(){
  const T=D.targets(),k=D.dk(),S=D.totals(k),w=D.water(k),st=D.steps(k);
  $('tdHi').textContent=greet();$('tdDate').textContent=new Date().toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long'});
  $('tdNoProf').hidden=D.hasProfile();
  ring('rgK',S.k,T.kcal);ring('rgP',S.p,T.p);ring('rgW',w,T.water);ring('rgS',st.s,T.steps);
  $('rgKv').textContent=A(Math.round(S.k));$('rgKt').textContent='من '+A(T.kcal);
  $('rgPv').textContent=A(Math.round(S.p));$('rgPt').textContent='من '+A(T.p)+' جم';
  $('rgWv').textContent=A(w);$('rgWt').textContent='من '+A(T.water)+' مل';
  $('rgSv').textContent=A(st.s);$('rgSt').textContent='من '+A(T.steps);
  // meals
  const dl=D.dayLog(k);$('tdMeals').innerHTML=D.MEALS.map(([m,l,ic])=>{const s=D.sumItems(dl[m]);const n=(dl[m]||[]).length;return `<a class="tdm${n?' on':''}" href="diary.html#${m}"><span>${ic}</span><b>${l}</b><small>${n?A(Math.round(s.k))+' سعر':'سجّل'}</small></a>`}).join('');
  const left=T.kcal-S.k;$('tdLeft').innerHTML=S.k>0?(left>=0?`فاضلك <b>${A(Math.round(left))}</b> سعر النهارده`:`عدّيت هدفك بـ <b>${A(Math.round(-left))}</b> سعر`):'لسه ماسجّلتش أكل النهارده';
  // water
  $('tdW').textContent=A(w);$('tdWt').textContent=A(T.water);$('tdWbar').style.width=Math.min(100,w/T.water*100)+'%';
  $('tdCups').innerHTML=Array.from({length:Math.max(8,Math.ceil(T.water/250))},(_,i)=>`<i class="${i<Math.floor(w/250)?'on':''}"></i>`).join('');
  // workout
  const L=D.lifts(),last=L.sessions[L.sessions.length-1];const R=(()=>{try{return JSON.parse(localStorage.getItem('nf_reps_log')||'[]')}catch(e){return[]}})();
  const lastT=Math.max(last?last.t:0,R.length?R[R.length-1].t:0);const ago=lastT?Math.floor((Date.now()-lastT)/864e5):null;
  $('tdWo').innerHTML=ago===null?'لسه ماسجّلتش تمارين. ابدأ النهارده 💪':ago===0?'✅ اتمرنت النهارده، برافو!':`آخر تمرين من ${A(ago)} ${ago===1?'يوم':ago<=10?'أيام':'يوم'}`;
  // weight
  const WL=D.weightLog();const lw=WL[WL.length-1];$('tdWeightLast').textContent=lw?`آخر وزن: ${A(lw.w,1)} كجم`:'';
  $('tdWsp').innerHTML=spark(WL.slice(-14).map(x=>x.w));
  // streak (days with any food logged)
  let s=0;for(let i=0;i<365;i++){const dd=D.addDays(k,-i),t=D.totals(dd);if(t.k>0)s++;else if(i>0)break}
  $('tdStreak').textContent=A(s);
}
function spark(v){if(v.length<2)return '';const mx=Math.max(...v),mn=Math.min(...v),W=140,H=40,r=mx-mn||1;return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" points="${v.map((x,i)=>(i/(v.length-1)*(W-4)+2).toFixed(1)+','+(H-3-(x-mn)/r*(H-6)).toFixed(1)).join(' ')}"/></svg>`}
document.querySelectorAll('[data-wml]').forEach(b=>b.addEventListener('click',()=>{D.addWater(+b.dataset.wml);render();if(+b.dataset.wml>0){b.classList.add('pop');setTimeout(()=>b.classList.remove('pop'),300)}}));
$('tdWeightF').addEventListener('submit',e=>{e.preventDefault();const v=D.num($('tdWeight').value);if(!(v>=25&&v<=350)){$('tdWeightMsg').textContent='اكتب وزن صحيح بالكيلو.';return}D.addWeight(Math.round(v*10)/10);$('tdWeight').value='';$('tdWeightMsg').textContent='✅ اتسجّل الوزن. أهدافك اتحدّثت على الوزن الجديد.';render()});

/* water reminders (push) */
const P=window.NFPUSH;
async function remUI(){
  const box=$('tdRem');if(!box)return;if(!P){box.hidden=true;return}
  if(P.needInstall){$('tdRemIos').hidden=false;$('tdRemOn').disabled=true;return}
  if(!P.ok){$('tdRemMsg').textContent='متصفحك مش بيدعم الإشعارات.';$('tdRemOn').disabled=true;return}
  const pr=await P.prefs();const w=pr&&pr.prefs&&pr.prefs.water;
  $('tdRemOn').checked=!!(w&&w.on&&Notification.permission==='granted');
  if(w){$('tdRemFrom').value=w.from;$('tdRemTo').value=w.to;$('tdRemEvery').value=w.every}
  $('tdRemOpts').hidden=!$('tdRemOn').checked;
}
async function remSave(){
  const on=$('tdRemOn').checked;$('tdRemOpts').hidden=!on;$('tdRemMsg').textContent='';
  try{const sub=on?await P.subscribe():await P.getSub();if(!sub){return}
    await P.save(sub,{water:{on,from:+$('tdRemFrom').value,to:+$('tdRemTo').value,every:+$('tdRemEvery').value}});
    $('tdRemMsg').textContent=on?'✅ هيوصلك تذكير المية في المواعيد دي.':'اتوقف تذكير المية.'}
  catch(e){$('tdRemOn').checked=false;$('tdRemOpts').hidden=true;$('tdRemMsg').textContent=e.message==='denied'?'محتاجين توافق على الإشعارات من المتصفح.':'ماقدرناش نفعّل التذكير دلوقتي. جرّب تاني.'}
}
$('tdRemOn')&&$('tdRemOn').addEventListener('change',remSave);
['tdRemFrom','tdRemTo','tdRemEvery'].forEach(id=>$(id)&&$(id).addEventListener('change',()=>{if($('tdRemOn').checked)remSave()}));
render();remUI();
window.addEventListener('storage',render);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});
}
