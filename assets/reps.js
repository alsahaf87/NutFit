/* NutFit — camera rep counter (MediaPipe Pose, runs fully on the device; video never leaves the phone) */
{
const $=id=>document.getElementById(id),R=window.NFREP,A=n=>Number(n).toLocaleString('ar-EG');
let type='squat',target=10,cam='user',voice=true,cd=5;
let stream=null,lm=null,lmP=null,raf=0,counter=null,running=false,counting=false,cdTimer=0,lastTs=-1,lastVT=-1,lastCue='',cueAt=0,goodReps=0,t0=0,repEv=[],wasReady=false;
const st=(()=>{try{return JSON.parse(localStorage.getItem('nf_reps')||'{}')}catch(e){return{}}})();
if(st.type&&R.EXS[st.type])type=st.type;if(st.target)target=st.target;if(st.voice===false)voice=false;if([3,5,10].includes(st.cd))cd=st.cd;

const ACC={h:['عالية','h'],m:['متوسطة','m'],l:['تقريبية','l']};
let grp='all',q='';
const qs=new URLSearchParams(location.search).get('ex');if(qs&&R.EXS[qs])type=qs;
function libHTML(){const L=Object.entries(R.EXS).filter(([k,E])=>(grp==='all'||E.g===grp)&&(!q||(E.n+' '+E.eq).includes(q)));
  return L.length?L.map(([k,E])=>`<button type="button" data-v="${k}" aria-pressed="${k===type}"><span class="ani"><img loading="lazy" src="assets/ex/${E.img}-0.webp" alt=""><img loading="lazy" src="assets/ex/${E.img}-1.webp" alt=""></span><b>${E.n}</b><small>${E.eq}</small><i class="acc ${E.acc}">${E.v==='front'?'📷 قدام':'📷 جنب'} · دقة ${ACC[E.acc][0]}</i></button>`).join(''):'<p class="note">مفيش تمرين بالاسم ده. جرّب كلمة تانية.</p>'}
function sync(){$('rpG').innerHTML=['all',...Object.keys(R.G)].map(g=>`<button type="button" role="tab" data-g="${g}" aria-selected="${g===grp}">${g==='all'?'الكل':R.G[g]}</button>`).join('');
  $('rpEx').innerHTML=libHTML();
  document.querySelectorAll('#rpT button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===target));
  const E=R.EXS[type];$('rpTip').textContent=E.tip;$('rpVoice').checked=voice;
  $('rpInfo').innerHTML=`<b>✅ اخترت: ${E.n}</b><span>${E.v==='front'?'حط الموبايل قصادك':'حط الموبايل جنبك'} · دقة الكاميرا: <i class="acc ${E.acc}">${ACC[E.acc][0]}</i></span>${E.acc==='l'?'<small>التمرين ده على جهاز أو بنش، فممكن جزء من جسمك يستخبى. العدّ هيكون تقريبي، والملاحظات إرشاد بس.</small>':''}`;}
$('rpG').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(!b)return;grp=b.dataset.g;sync()});
$('rpQ').addEventListener('input',e=>{q=e.target.value.trim();$('rpEx').innerHTML=libHTML()});
$('rpEx').addEventListener('click',e=>{const b=e.target.closest('button[data-v]');if(!b)return;type=b.dataset.v;sync();$('rpInfo').scrollIntoView({behavior:'smooth',block:'nearest'})});
$('rpT').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;target=+b.dataset.v;sync()});
$('rpVoice').addEventListener('change',e=>voice=e.target.checked);
sync();

const LG=(document.documentElement.lang||'ar').slice(0,2);let arVoice=null,vLang='ar-SA',vMode='ar';
function pickVoice(){try{const v=speechSynthesis.getVoices();arVoice=null;
 if(LG==='en'){arVoice=v.find(x=>/^en/i.test(x.lang))||null;vLang='en-US';vMode='en'}
 else if(LG==='ur'){arVoice=v.find(x=>/^ur/i.test(x.lang))||null;if(arVoice){vLang=arVoice.lang;vMode='ur'}else{arVoice=v.find(x=>/^hi/i.test(x.lang))||null;if(arVoice){vLang=arVoice.lang;vMode='hi'}else{arVoice=v.find(x=>/^en/i.test(x.lang))||null;vLang='en-US';vMode='en'}}}
 else arVoice=v.find(x=>/^ar/i.test(x.lang))||null}catch(e){}}
try{pickVoice();speechSynthesis.onvoiceschanged=pickVoice}catch(e){}
function speak(t){if(!voice)return;try{const u=new SpeechSynthesisUtterance(t);u.lang=vLang;if(arVoice)u.voice=arVoice;u.rate=1.05;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}
let ac=null;function beep(f=880,d=.12){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;o.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(.3,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.start();o.stop(ac.currentTime+d)}catch(e){}}
const NUM=['','واحد','اتنين','تلاتة','أربعة','خمسة','ستة','سبعة','تمانية','تسعة','عشرة','حداشر','اتناشر','تلاتاشر','أربعتاشر','خمستاشر','ستاشر','سبعتاشر','تمنتاشر','تسعتاشر','عشرين'];
const NUMS={ur:['','ایک','دو','تین','چار','پانچ','چھ','سات','آٹھ','نو','دس','گیارہ','بارہ','تیرہ','چودہ','پندرہ','سولہ','سترہ','اٹھارہ','انیس','بیس'],hi:['','एक','दो','तीन','चार','पाँच','छह','सात','आठ','नौ','दस','ग्यारह','बारह','तेरह','चौदह','पंद्रह','सोलह','सत्रह','अठारह','उन्नीस','बीस']};
function NW(n){if(vMode==='en')return String(n);const a=vMode==='ar'?NUM:NUMS[vMode];return (a&&a[n])||String(n)}

function loadModel(quiet){
  if(lm)return Promise.resolve(lm);
  if(!quiet)$('rpLoad').hidden=false;
  if(!lmP)lmP=(async()=>{
    const vision=await import('/assets/vendor/mp/vision_bundle.mjs');
    const files=await vision.FilesetResolver.forVisionTasks('/assets/vendor/mp/wasm');
    const mk=d=>vision.PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'/assets/vendor/mp/pose_landmarker_lite.task',delegate:d},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.6,minPosePresenceConfidence:.6,minTrackingConfidence:.6});
    try{lm=await mk('GPU')}catch(e){lm=await mk('CPU')}
    return lm})().catch(e=>{lmP=null;throw e});
  return lmP.finally(()=>{$('rpLoad').hidden=true});
}
// warm the model up in the background so the camera opens fast (skipped on data-saver)
try{if(!(navigator.connection&&navigator.connection.saveData)){const w=()=>loadModel(true).catch(()=>{});('requestIdleCallback' in window)?requestIdleCallback(w,{timeout:4000}):setTimeout(w,2500)}}catch(e){}
async function start(){
  $('rpMsg').textContent='';
  try{await loadModel()}catch(e){$('rpLoad').hidden=true;$('rpMsg').textContent='المتصفح ده مش قادر يشغّل العدّاد. جرّب كروم أو سفاري بآخر تحديث.';return}
  try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:cam,width:{ideal:640},height:{ideal:480}},audio:false})}
  catch(e){$('rpMsg').textContent='محتاجين إذن الكاميرا. اسمح للموقع يستخدم الكاميرا وجرّب تاني.';return}
  const v=$('rpVid');v.srcObject=stream;await v.play().catch(()=>{});
  counter=null;counting=false;goodReps=0;repEv=[];lastCue='';running=true;wasReady=false;
  $('rpSetup').hidden=true;$('rpLive').hidden=false;$('rpLive').classList.toggle('mirror',cam==='user');$('rpN').textContent='جاهز؟';$('rpN').classList.add('idle');$('rpTgt').textContent='الهدف '+A(target)+' عدات';
  setCue('ظبّط الموبايل وخد مكانك، وبعدين دوس ▶ ستارت');cueAt=performance.now()+4000;
  readyUI(true);
  document.body.style.overflow='hidden';try{await navigator.wakeLock.request('screen')}catch(e){}
  loop();
}
function setCue(t,c){$('rpCue').textContent=t;$('rpCue').className='rpcue'+(c?' '+c:'')}
function readyUI(on){$('rpReady').hidden=!on;$('rpPause').hidden=on;$('rpStart').textContent=counter?'▶ كمّل':'▶ ستارت';
  document.querySelectorAll('#rpReady [data-cd]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.cd===cd))}
// Start: countdown, then counting begins — and only after the person holds the start position (see repcore settle)
function go(){if(!running||counting||cdTimer)return;readyUI(false);$('rpPause').hidden=true;
  try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume&&ac.resume()}catch(e){}
  let n=cd;const el=$('rpCdn');el.hidden=false;
  const tick=()=>{if(!running){el.hidden=true;cdTimer=0;return}
    if(n>0){el.textContent=A(n);el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');beep(660,.08);if(n<=3)speak(NW(n));n--;cdTimer=setTimeout(tick,1000)}
    else{el.hidden=true;cdTimer=0;if(!counter){counter=R.Counter(type);t0=performance.now()}else counter.reset();
      counting=true;wasReady=false;$('rpPause').hidden=false;$('rpN').textContent=A(counter.count);
      setCue('اثبت في وضع البداية… وابدأ');cueAt=performance.now()}};
  tick()}
function pause(){if(!counting)return;counting=false;readyUI(true);setCue('⏸ واقف مؤقتًا. دوس «كمّل» لما تجهز');cueAt=performance.now()+60000}
$('rpStart').addEventListener('click',go);
$('rpPause').addEventListener('click',pause);
$('rpReady').addEventListener('click',e=>{const b=e.target.closest('[data-cd]');if(!b)return;cd=+b.dataset.cd;readyUI(true);try{localStorage.setItem('nf_reps',JSON.stringify({type,target,voice,cd}))}catch(e){}});
const EDGES=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]];
function draw(l){const c=$('rpCv'),v=$('rpVid'),x=c.getContext('2d');if(c.width!==v.videoWidth||c.height!==v.videoHeight){c.width=v.videoWidth;c.height=v.videoHeight}
  // paint the camera frame ourselves: on iPhone the <video> can turn black while MediaPipe reads it on the GPU
  try{x.drawImage(v,0,0,c.width,c.height)}catch(e){x.clearRect(0,0,c.width,c.height)}if(!l)return;
  x.lineWidth=Math.max(3,c.width/160);x.strokeStyle='rgba(61,220,132,.9)';x.fillStyle='#fff';
  EDGES.forEach(([a,b])=>{if(l[a].visibility>.5&&l[b].visibility>.5){x.beginPath();x.moveTo(l[a].x*c.width,l[a].y*c.height);x.lineTo(l[b].x*c.width,l[b].y*c.height);x.stroke()}});
  [11,12,13,14,15,16,23,24,25,26,27,28].forEach(i=>{if(l[i].visibility>.5){x.beginPath();x.arc(l[i].x*c.width,l[i].y*c.height,x.lineWidth*1.3,0,7);x.fill()}})}
function loop(){
  if(!running)return;const v=$('rpVid');
  // only process genuinely new camera frames (faster, cooler phone, steadier timing)
  if(v.readyState>=2&&v.currentTime!==lastVT){const ts=performance.now();if(ts>lastTs){lastTs=ts;lastVT=v.currentTime;
    let res=null;try{res=lm.detectForVideo(v,ts)}catch(e){}
    const l=res&&res.landmarks&&res.landmarks[0];draw(l);
    if(!counting){if(!l&&performance.now()-cueAt>2500){setCue('مش شايفينك. ظبّط الموبايل لحد ما جسمك يبان');cueAt=performance.now()}}
    else if(l){const ev=counter.step(R.merge(l,res.worldLandmarks&&res.worldLandmarks[0]),ts);
      if(ev.ready&&!wasReady){wasReady=true;beep(880,.1);if(!counter.count)speak('يلا');setCue('✅ جاهز، ابدأ العدات','good');cueAt=performance.now()}
      else if(ev.settling&&!wasReady&&performance.now()-cueAt>2500){setCue('اثبت في وضع البداية ثانية… '+(R.EXS[type].end==='hi'?'(الدراع أو الرجل مفرودة)':''));cueAt=performance.now()}
      if(ev.rep){repEv.push({cues:ev.cues,dur:ev.dur,ang:ev.ang});$('rpN').classList.remove('idle');$('rpN').textContent=A(ev.count);$('rpN').classList.remove('pop');void $('rpN').offsetWidth;$('rpN').classList.add('pop');
        if(ev.cues.length){$('rpCue').textContent='⚠️ '+ev.cues[0];$('rpCue').className='rpcue warn';beep(440,.18);speak(ev.cues[0])}
        else{goodReps++;$('rpCue').textContent='✅ عدة ممتازة';$('rpCue').className='rpcue good';beep(990,.1);speak(NW(ev.count))}
        if(ev.count>=target){setTimeout(()=>finish(true),700)}}
      else if(!ev.ok&&ev.msg&&performance.now()-cueAt>2500){$('rpCue').textContent=ev.msg;$('rpCue').className='rpcue';cueAt=performance.now()}}
    else if(performance.now()-cueAt>2500){$('rpCue').textContent='مش شايفينك. ارجع لورا شوية لحد ما جسمك كله يبان';$('rpCue').className='rpcue';cueAt=performance.now()}
  }}
  raf=requestAnimationFrame(loop);
}
function stop(){running=false;counting=false;clearTimeout(cdTimer);cdTimer=0;$('rpCdn').hidden=true;cancelAnimationFrame(raf);if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}document.body.style.overflow='';$('rpLive').hidden=true;$('rpSetup').hidden=false}
// per-set report: score, range of motion, tempo, most common mistakes, what to fix
function report(n,sec,auto){const E=R.EXS[type],ev=repEv.slice(0,n),score=ev.length?Math.round(ev.reduce((a,e)=>a+Math.max(0,100-25*e.cues.length),0)/ev.length):0;
  const tally={};ev.forEach(e=>e.cues.forEach(c=>tally[c]=(tally[c]||0)+1));const issues=Object.entries(tally).sort((a,b)=>b[1]-a[1]);
  const romKey=E.end==='hi'?R.C[E.dc]:R.C[E.lc];const romOk=ev.filter(e=>!e.cues.includes(romKey)).length;
  const tps=ev.filter(e=>e.dur>0).map(e=>e.dur/1000),tAvg=tps.length?tps.reduce((a,b)=>a+b,0)/tps.length:0;
  const A1=x=>A(Math.round(x*10)/10);const lvl=score>=85?['ممتاز 🏆','good']:score>=65?['كويس 👍','ok']:['محتاج تركيز ⚠️','warn'];
  const strip=ev.map((e,i)=>`<i class="${e.cues.length?'w':'g'}" title="عدة ${A(i+1)}">${e.cues.length?'!':'✓'}</i>`).join('');
  const tempoTxt=!E.tempo?'':tAvg<1?'سريعة: خليها ٢–٣ ثواني':tAvg>5?'بطيئة (مفيش مشكلة لو قاصد)':'مظبوطة';
  return {score,issues,html:`<h3>${auto?'🎉 خلّصت الهدف!':'📋 تقرير التمرينة'}: ${E.n}</h3>
   <div class="rpscore ${lvl[1]}"><b>${A(score)}</b><small>من ١٠٠</small><span>${lvl[0]}</span></div>
   <div class="rprs"><span><b>${A(n)}</b><small>عدة</small></span><span><b>${A(goodReps)}</b><small>عدة من غير ملاحظات</small></span>${romKey?`<span><b>${A(romOk)}/${A(n)}</b><small>مدى حركة كامل</small></span>`:''}${E.tempo&&tAvg?`<span><b>${A1(tAvg)}</b><small>ثانية للعدة · ${tempoTxt}</small></span>`:`<span><b>${A(sec)}</b><small>ثانية</small></span>`}</div>
   <div class="rpstrip" aria-label="كل عدة">${strip}</div>
   ${issues.length?`<h4>تركّز على إيه المرة الجاية؟</h4><ul class="rpiss">${issues.slice(0,4).map(([c,k])=>`<li><b>${c}</b><small>ظهرت في ${A(k)} من ${A(n)} عدات</small></li>`).join('')}</ul>`:'<p class="rpgood">✅ أداء نضيف في كل العدات. لو حاسس إنه سهل، زوّد الوزن أو العدات شوية.</p>'}
   ${E.acc==='l'?'<p class="note">ملاحظة: التمرين ده الكاميرا بتشوفه بشكل تقريبي، فخد التقرير كإرشاد.</p>':''}
   <a class="btn ghost" href="lift.html">📒 سجّل الوزن في سجل الحديد</a>`}}
function finish(auto){if(!running)return;const n=counter?counter.count:0,sec=counter?Math.round((performance.now()-t0)/1000):0;stop();
  let rp=null;if(n>0){try{window.NFJ&&NFJ.award('reps')}catch(e){}if(auto)speak('برافو! خلّصت');rp=report(n,sec,auto);
    const H=(()=>{try{return JSON.parse(localStorage.getItem('nf_reps_log')||'[]')}catch(e){return[]}})();H.push({t:Date.now(),type,n,good:goodReps,sec,score:rp.score,iss:rp.issues.slice(0,3).map(x=>x[0])});try{localStorage.setItem('nf_reps_log',JSON.stringify(H.slice(-200)))}catch(e){}}
  try{localStorage.setItem('nf_reps',JSON.stringify({type,target,voice,cd}))}catch(e){}
  $('rpRes').hidden=n===0;
  if(n===0)$('rpMsg').textContent='مفيش عدات اتعدّت. اتأكد إن الجزء اللي بيتحرك من جسمك باين كويس في الكاميرا، والموبايل ثابت في المكان المكتوب للتمرين، والنور كويس.';
  if(rp){$('rpRes').innerHTML=rp.html;$('rpRes').scrollIntoView({behavior:'smooth',block:'start'})}
  renderLog()}
$('rpGo').addEventListener('click',start);
$('rpStop').addEventListener('click',()=>finish(false));
$('rpFlip').addEventListener('click',async()=>{cam=cam==='user'?'environment':'user';if(!running)return;$('rpCue').textContent='⏳ بنبدّل الكاميرا…';$('rpCue').className='rpcue';cueAt=performance.now();stream&&stream.getTracks().forEach(t=>t.stop());try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:cam,width:{ideal:640},height:{ideal:480}},audio:false});const v=$('rpVid');v.srcObject=stream;await v.play().catch(()=>{});$('rpLive').classList.toggle('mirror',cam==='user')}catch(e){$('rpCue').textContent='ماقدرناش نبدّل الكاميرا.';}});
function renderLog(){const H=(()=>{try{return JSON.parse(localStorage.getItem('nf_reps_log')||'[]')}catch(e){return[]}})().slice(-6).reverse();
  $('rpLog').innerHTML=H.length?H.map(x=>`<li><b>${R.EXS[x.type]?R.EXS[x.type].n:x.type}</b> ${A(x.n)} عدة · ${x.score!=null?'تقييم '+A(x.score)+'/١٠٠':'أداء صح '+A(Math.round(x.good/x.n*100))+'٪'} <small>${new Date(x.t).toLocaleDateString('ar-EG',{day:'numeric',month:'short'})}</small></li>`).join(''):'<li class="dempty">لسه مفيش جلسات.</li>'}
renderLog();
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)finish(false)});
}
