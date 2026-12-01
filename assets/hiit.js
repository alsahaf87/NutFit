/* NutFit — HIIT timer + heart-rate helper */
{
const $=id=>document.getElementById(id);
const A=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const st={p:'start',s:'easy'};
try{const s=JSON.parse(localStorage.getItem('nf_hiit')||'null');if(s&&HI.prot[s.p]&&HI.sets[s.s])Object.assign(st,s)}catch(e){}
function syncSeg(){document.querySelectorAll('.htimerbox .seg').forEach(s=>s.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===st[s.dataset.k])))}
document.querySelectorAll('.htimerbox .seg').forEach(s=>s.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;st[s.dataset.k]=b.dataset.v;syncSeg()}));
syncSeg();

/* heart-rate zones (Tanaka: 208 - 0.7*age) */
const age=$('hage'),out=$('hhrout');
function hr(){const a=+String(age.value).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));if(!a||a<14||a>90){out.innerHTML='';return}
  const m=Math.round(208-.7*a),r=p=>Math.round(m*p);
  out.innerHTML=`<div><b>أقصى نبض تقريبًا</b><span>${A(m)}</span></div><div class="w"><b>وقت الشغل</b><span>${A(r(.80))}–${A(r(.90))}</span></div><div class="x"><b>النرويجي ٤×٤</b><span>${A(r(.85))}–${A(r(.95))}</span></div><div class="r"><b>وقت الراحة</b><span>أقل من ${A(r(.70))}</span></div>`;
  try{localStorage.setItem('nf_hiit_age',a)}catch(e){}}
try{const a=localStorage.getItem('nf_hiit_age');if(a)age.value=a}catch(e){}
age.addEventListener('input',hr);hr();

/* ---- timer ---- */
let idx=-1,left=0,tick=null,paused=false,ac=null,wl=null,seq=[],P=null;
function beep(f=880,d=.12){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;o.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(.3,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.start();o.stop(ac.currentTime+d)}catch(e){}}
function build(){
  P=HI.prot[st.p];const set=HI.sets[st.s];seq=[{ph:'warm',s:180,k:set[0]}];
  for(let i=0;i<P.k;i++){seq.push({ph:'work',s:P.w,k:set[i%set.length],r:i});if(i<P.k-1)seq.push({ph:'rest',s:P.r,k:set[(i+1)%set.length],r:i})}
  seq.push({ph:'cool',s:180,k:set[0]});
}
function show(){
  const s=seq[idx],e=HI.ex[s.k];
  const ph={warm:'إحماء 🚶 · حركات خفيفة',work:`شغل 🔥 · الدورة ${A(s.r+1)} من ${A(P.k)}`,rest:'راحة 😮‍💨 · امشي في المكان · الجاي:',cool:'تهدئة 🧘 · مشي هادي وتنفّس'}[s.ph];
  $('rxtphase').textContent=ph;$('rxt').dataset.ph=s.ph==='work'?'work':s.ph==='rest'?'rest':'prep';
  const im=k=>`<img src="assets/ex/${k}-0.webp" alt=""><img src="assets/ex/${k}-1.webp" alt="">`;
  $('rxtimg').parentNode.hidden=false;
  if(s.ph==='warm'){$('rxtimg').innerHTML=im(s.k);$('rxtname').textContent='سخّن جسمك: '+e.n+' بالراحة';$('rxttip').textContent='اعمل الحركة دي بنص سرعتك، وامشي في المكان ولف كتافك ووسطك. ارفع المجهود بالتدريج.'}
  else if(s.ph==='cool'){$('rxtimg').innerHTML=im('wgs');$('rxtname').textContent='هدّي نَفَسك ومدّد';$('rxttip').textContent='امشي ببطء، وخد نَفَس عميق من مناخيرك، واعمل إطالة لرجلك ووسطك زي الصورة.'}
  else{$('rxtimg').innerHTML=im(s.k);$('rxtname').textContent=e.n;$('rxttip').textContent=s.ph==='work'?e.t+' المجهود: ٨ من ١٠.':e.t}
  const nx=seq.slice(idx+1).find(x=>x.ph==='work');$('rxtnext').textContent=(s.ph==='work'||s.ph==='warm')&&nx?'بعدها: '+HI.ex[nx.k].n:'';
  left=s.s;$('rxtnum').textContent=fmt(left);
  $('rxtprog').style.width=(idx/seq.length*100)+'%';
}
function fmt(t){return t>=60?A(Math.floor(t/60))+':'+A(String(t%60).padStart(2,'0')):A(t)}
function go(i){if(i>=seq.length){done();return}idx=Math.max(0,i);show();if(seq[idx].ph==='work')beep(1040,.3);else if(seq[idx].ph==='rest')beep(520,.3)}
function loop(){if(paused)return;left--;if(left<=3&&left>0)beep(660,.1);if(left<=0){go(idx+1);return}$('rxtnum').textContent=fmt(left)}
function done(){clearInterval(tick);window.NFJ&&NFJ.award('hiit');beep(1200,.4);setTimeout(()=>beep(1500,.5),250);
  $('rxt').dataset.ph='done';$('rxtphase').textContent='خلّصت! 🎉';$('rxtname').textContent='برافو، عضلاتك دلوقتي بتسحب السكر من دمك';$('rxttip').textContent='اشرب مية، وكُل وجبة فيها بروتين لو جه ميعادها.';$('rxtnum').textContent='✓';$('rxtnext').innerHTML='<a class="btn" href="progress.html">📈 سجّل تقدّمك</a>';$('rxtimg').innerHTML='';$('rxtimg').parentNode.hidden=true;$('rxtprog').style.width='100%';$('rxtpause').hidden=true}
async function startT(){
  try{localStorage.setItem('nf_hiit',JSON.stringify(st))}catch(e){}
  build();paused=false;$('rxtpause').hidden=false;$('rxtpause').textContent='⏸ إيقاف مؤقت';
  beep(880,.05);
  $('rxt').hidden=false;document.body.style.overflow='hidden';go(0);clearInterval(tick);tick=setInterval(loop,1000);
  try{wl=await navigator.wakeLock.request('screen')}catch(e){}
}
function closeT(){clearInterval(tick);$('rxt').hidden=true;document.body.style.overflow='';try{wl&&wl.release()}catch(e){}}
$('hstart').addEventListener('click',startT);
document.querySelectorAll('.hgo').forEach(b=>b.addEventListener('click',()=>{st.p=b.dataset.p;if(st.p==='nor')st.s='gym';syncSeg();document.querySelector('.htimerbox').scrollIntoView({behavior:'smooth',block:'center'});document.querySelector('.htimerbox').classList.add('flash');setTimeout(()=>document.querySelector('.htimerbox').classList.remove('flash'),1200)}));
$('rxtclose').addEventListener('click',closeT);
$('rxtpause').addEventListener('click',()=>{paused=!paused;$('rxtpause').textContent=paused?'▶ كمّل':'⏸ إيقاف مؤقت'});
$('rxtskip').addEventListener('click',()=>go(idx+1));
$('rxtprev').addEventListener('click',()=>go(idx-1));
document.addEventListener('keydown',e=>{if($('rxt').hidden)return;if(e.key==='Escape')closeT();if(e.key===' '){e.preventDefault();$('rxtpause').click()}});
}
