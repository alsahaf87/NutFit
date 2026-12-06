/* NutFit — camera rep counter (MediaPipe Pose, runs fully on the device; video never leaves the phone) */
{
const $=id=>document.getElementById(id),R=window.NFREP,A=n=>Number(n).toLocaleString('ar-EG');
let type='squat',target=10,cam='user',voice=true;
let stream=null,lm=null,raf=0,counter=null,running=false,lastTs=-1,lastCue='',cueAt=0,goodReps=0,t0=0,repEv=[];
const st=(()=>{try{return JSON.parse(localStorage.getItem('nf_reps')||'{}')}catch(e){return{}}})();
if(st.type&&R.EXS[st.type])type=st.type;if(st.target)target=st.target;if(st.voice===false)voice=false;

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

let arVoice=null;function pickVoice(){try{const v=speechSynthesis.getVoices();arVoice=v.find(x=>/^ar/i.test(x.lang))||null}catch(e){}}
try{pickVoice();speechSynthesis.onvoiceschanged=pickVoice}catch(e){}
function speak(t){if(!voice)return;try{const u=new SpeechSynthesisUtterance(t);u.lang='ar-SA';if(arVoice)u.voice=arVoice;u.rate=1.05;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}
let ac=null;function beep(f=880,d=.12){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;o.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(.3,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.start();o.stop(ac.currentTime+d)}catch(e){}}
const NUM=['','واحد','اتنين','تلاتة','أربعة','خمسة','ستة','سبعة','تمانية','تسعة','عشرة','حداشر','اتناشر','تلاتاشر','أربعتاشر','خمستاشر','ستاشر','سبعتاشر','تمنتاشر','تسعتاشر','عشرين'];

async function loadModel(){
  if(lm)return lm;
  $('rpLoad').hidden=false;
  const vision=await import('/assets/vendor/mp/vision_bundle.mjs');
  const files=await vision.FilesetResolver.forVisionTasks('/assets/vendor/mp/wasm');
  const mk=d=>vision.PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'/assets/vendor/mp/pose_landmarker_lite.task',delegate:d},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.5,minTrackingConfidence:.5});
  try{lm=await mk('GPU')}catch(e){lm=await mk('CPU')}
  $('rpLoad').hidden=true;return lm;
}
async function start(){
  $('rpMsg').textContent='';
  try{await loadModel()}catch(e){$('rpLoad').hidden=true;$('rpMsg').textContent='المتصفح ده مش قادر يشغّل العدّاد. جرّب كروم أو سفاري بآخر تحديث.';return}
  try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:cam,width:{ideal:640},height:{ideal:480}},audio:false})}
  catch(e){$('rpMsg').textContent='محتاجين إذن الكاميرا. اسمح للموقع يستخدم الكاميرا وجرّب تاني.';return}
  const v=$('rpVid');v.srcObject=stream;await v.play().catch(()=>{});
  counter=R.Counter(type);goodReps=0;repEv=[];lastCue='';t0=performance.now();running=true;
  $('rpSetup').hidden=true;$('rpLive').hidden=false;$('rpN').textContent='يلا';$('rpN').classList.add('idle');$('rpTgt').textContent='من '+A(target);$('rpCue').textContent='اتحرك مكانك لحد ما جسمك كله يبان';$('rpCue').className='rpcue';
  document.body.style.overflow='hidden';try{await navigator.wakeLock.request('screen')}catch(e){}
  speak('جاهز؟ يلا نبدأ');loop();
}
const EDGES=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]];
function draw(l){const c=$('rpCv'),v=$('rpVid'),x=c.getContext('2d');if(c.width!==v.videoWidth||c.height!==v.videoHeight){c.width=v.videoWidth;c.height=v.videoHeight}
  // paint the camera frame ourselves: on iPhone the <video> can turn black while MediaPipe reads it on the GPU
  try{x.drawImage(v,0,0,c.width,c.height)}catch(e){x.clearRect(0,0,c.width,c.height)}if(!l)return;
  x.lineWidth=Math.max(3,c.width/160);x.strokeStyle='rgba(61,220,132,.9)';x.fillStyle='#fff';
  EDGES.forEach(([a,b])=>{if(l[a].visibility>.5&&l[b].visibility>.5){x.beginPath();x.moveTo(l[a].x*c.width,l[a].y*c.height);x.lineTo(l[b].x*c.width,l[b].y*c.height);x.stroke()}});
  [11,12,13,14,15,16,23,24,25,26,27,28].forEach(i=>{if(l[i].visibility>.5){x.beginPath();x.arc(l[i].x*c.width,l[i].y*c.height,x.lineWidth*1.3,0,7);x.fill()}})}
function loop(){
  if(!running)return;const v=$('rpVid');
  if(v.readyState>=2){const ts=performance.now();if(ts>lastTs){lastTs=ts;
    let res=null;try{res=lm.detectForVideo(v,ts)}catch(e){}
    const l=res&&res.landmarks&&res.landmarks[0];draw(l);
    if(l){const ev=counter.step(R.merge(l,res.worldLandmarks&&res.worldLandmarks[0]),ts);
      if(ev.rep){repEv.push({cues:ev.cues,dur:ev.dur,ang:ev.ang});$('rpN').classList.remove('idle');$('rpN').textContent=A(ev.count);$('rpN').classList.remove('pop');void $('rpN').offsetWidth;$('rpN').classList.add('pop');
        if(ev.cues.length){$('rpCue').textContent='⚠️ '+ev.cues[0];$('rpCue').className='rpcue warn';beep(440,.18);speak(ev.cues[0])}
        else{goodReps++;$('rpCue').textContent='✅ عدة ممتازة';$('rpCue').className='rpcue good';beep(990,.1);speak(NUM[ev.count]||String(ev.count))}
        if(ev.count>=target){setTimeout(()=>finish(true),700)}}
      else if(!ev.ok&&ev.msg&&performance.now()-cueAt>2500){$('rpCue').textContent=ev.msg;$('rpCue').className='rpcue';cueAt=performance.now()}}
    else if(performance.now()-cueAt>2500){$('rpCue').textContent='مش شايفينك. ارجع لورا شوية لحد ما جسمك كله يبان';$('rpCue').className='rpcue';cueAt=performance.now()}
  }}
  raf=requestAnimationFrame(loop);
}
function stop(){running=false;cancelAnimationFrame(raf);if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}document.body.style.overflow='';$('rpLive').hidden=true;$('rpSetup').hidden=false}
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
function finish(auto){if(!running)return;const n=counter?counter.count:0,sec=Math.round((performance.now()-t0)/1000);stop();
  let rp=null;if(n>0){try{window.NFJ&&NFJ.award('reps')}catch(e){}if(auto)speak('برافو! خلّصت');rp=report(n,sec,auto);
    const H=(()=>{try{return JSON.parse(localStorage.getItem('nf_reps_log')||'[]')}catch(e){return[]}})();H.push({t:Date.now(),type,n,good:goodReps,sec,score:rp.score,iss:rp.issues.slice(0,3).map(x=>x[0])});try{localStorage.setItem('nf_reps_log',JSON.stringify(H.slice(-200)))}catch(e){}}
  try{localStorage.setItem('nf_reps',JSON.stringify({type,target,voice}))}catch(e){}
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
