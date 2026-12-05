/* NutFit — camera rep counter (MediaPipe Pose, runs fully on the device; video never leaves the phone) */
{
const $=id=>document.getElementById(id),R=window.NFREP,A=n=>Number(n).toLocaleString('ar-EG');
let type='squat',target=10,cam='user',voice=true;
let stream=null,lm=null,raf=0,counter=null,running=false,lastTs=-1,lastCue='',cueAt=0,goodReps=0,t0=0;
const st=(()=>{try{return JSON.parse(localStorage.getItem('nf_reps')||'{}')}catch(e){return{}}})();
if(st.type&&R.EXS[st.type])type=st.type;if(st.target)target=st.target;if(st.voice===false)voice=false;

function sync(){document.querySelectorAll('#rpEx button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===type));
  document.querySelectorAll('#rpT button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===target));
  $('rpTip').textContent=R.EXS[type].tip;$('rpVoice').checked=voice}
$('rpEx').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;type=b.dataset.v;sync()});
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
  counter=R.Counter(type);goodReps=0;lastCue='';t0=performance.now();running=true;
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
      if(ev.rep){$('rpN').classList.remove('idle');$('rpN').textContent=A(ev.count);$('rpN').classList.remove('pop');void $('rpN').offsetWidth;$('rpN').classList.add('pop');
        if(ev.cues.length){$('rpCue').textContent='⚠️ '+ev.cues[0];$('rpCue').className='rpcue warn';beep(440,.18);speak(ev.cues[0])}
        else{goodReps++;$('rpCue').textContent='✅ عدة ممتازة';$('rpCue').className='rpcue good';beep(990,.1);speak(NUM[ev.count]||String(ev.count))}
        if(ev.count>=target){setTimeout(()=>finish(true),700)}}
      else if(!ev.ok&&ev.msg&&performance.now()-cueAt>2500){$('rpCue').textContent=ev.msg;$('rpCue').className='rpcue';cueAt=performance.now()}}
    else if(performance.now()-cueAt>2500){$('rpCue').textContent='مش شايفينك. ارجع لورا شوية لحد ما جسمك كله يبان';$('rpCue').className='rpcue';cueAt=performance.now()}
  }}
  raf=requestAnimationFrame(loop);
}
function stop(){running=false;cancelAnimationFrame(raf);if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}document.body.style.overflow='';$('rpLive').hidden=true;$('rpSetup').hidden=false}
function finish(auto){if(!running)return;const n=counter?counter.count:0,sec=Math.round((performance.now()-t0)/1000);stop();
  if(n>0){try{window.NFJ&&NFJ.award('reps')}catch(e){}if(auto)speak('برافو! خلّصت');
    const H=(()=>{try{return JSON.parse(localStorage.getItem('nf_reps_log')||'[]')}catch(e){return[]}})();H.push({t:Date.now(),type,n,good:goodReps,sec});try{localStorage.setItem('nf_reps_log',JSON.stringify(H.slice(-200)))}catch(e){}}
  try{localStorage.setItem('nf_reps',JSON.stringify({type,target,voice}))}catch(e){}
  $('rpRes').hidden=n===0;
  if(n===0)$('rpMsg').textContent='مفيش عدات اتعدّت. اتأكد إن جسمك كله باين في الكاميرا (من الراس للرجل)، والموبايل ثابت على جنب، والنور كويس.';
  if(n>0){const pct=Math.round(goodReps/n*100);$('rpRes').innerHTML=`<h3>${auto?'🎉 خلّصت الهدف!':'👍 خلّصت'}</h3><div class="rprs"><span><b>${A(n)}</b><small>عدة</small></span><span><b>${A(pct)}٪</b><small>أداء صح</small></span><span><b>${A(sec)}</b><small>ثانية</small></span></div><p>${pct>=80?'أداء ممتاز، كمّل كده 💪':pct>=50?'كويس! ركّز على الملاحظات اللي ظهرتلك في العدات الجاية.':'خفّف السرعة وركّز على الشكل الصح أكتر من العدد.'}</p>${R.EXS[type].n==='سكوات'||type==='pushup'||type==='lunge'?`<a class="btn ghost" href="lift.html">سجّلها في سجل التمارين</a>`:''}`}
  renderLog()}
$('rpGo').addEventListener('click',start);
$('rpStop').addEventListener('click',()=>finish(false));
$('rpFlip').addEventListener('click',async()=>{cam=cam==='user'?'environment':'user';if(!running)return;$('rpCue').textContent='⏳ بنبدّل الكاميرا…';$('rpCue').className='rpcue';cueAt=performance.now();stream&&stream.getTracks().forEach(t=>t.stop());try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:cam,width:{ideal:640},height:{ideal:480}},audio:false});const v=$('rpVid');v.srcObject=stream;await v.play().catch(()=>{});$('rpLive').classList.toggle('mirror',cam==='user')}catch(e){$('rpCue').textContent='ماقدرناش نبدّل الكاميرا.';}});
function renderLog(){const H=(()=>{try{return JSON.parse(localStorage.getItem('nf_reps_log')||'[]')}catch(e){return[]}})().slice(-6).reverse();
  $('rpLog').innerHTML=H.length?H.map(x=>`<li><b>${R.EXS[x.type]?R.EXS[x.type].n:x.type}</b> ${A(x.n)} عدة · أداء صح ${A(Math.round(x.good/x.n*100))}٪ <small>${new Date(x.t).toLocaleDateString('ar-EG',{day:'numeric',month:'short'})}</small></li>`).join(''):'<li class="dempty">لسه مفيش جلسات.</li>'}
renderLog();
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)finish(false)});
}
