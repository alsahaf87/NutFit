/* NutFit — rep counting from pose landmarks (pure logic, unit-tested).
   Landmark indices follow MediaPipe Pose (BlazePose 33 points). Angles in degrees. */
(function(root){
const P={nose:0,lSh:11,rSh:12,lEl:13,rEl:14,lWr:15,rWr:16,lHip:23,rHip:24,lKn:25,rKn:26,lAn:27,rAn:28};
function ang(a,b,c){ // angle ABC — 3D when z is present (MediaPipe world landmarks, metres), else 2D
  const z3=typeof a.z==='number'&&typeof b.z==='number'&&typeof c.z==='number';
  const v1=[a.x-b.x,a.y-b.y,z3?a.z-b.z:0],v2=[c.x-b.x,c.y-b.y,z3?c.z-b.z:0];const d=Math.hypot(...v1)*Math.hypot(...v2);if(!d)return NaN;
  return Math.acos(Math.max(-1,Math.min(1,(v1[0]*v2[0]+v1[1]*v2[1]+v1[2]*v2[2])/d)))*180/Math.PI;}
// merge: 3D world coords (view-independent angles) + visibility from image landmarks
function merge(l,w){if(!w||w.length!==l.length)return l.map(p=>({x:p.x,y:p.y,visibility:p.visibility}));return w.map((p,i)=>({x:p.x,y:p.y,z:p.z,visibility:l[i].visibility}))}
const vis=(l,i)=>l[i]&&(l[i].visibility==null||l[i].visibility>0.5);
// pick the side the camera sees better
function side(l,ids){const sc=s=>ids[s].reduce((a,i)=>a+(l[i]&&l[i].visibility!=null?l[i].visibility:1),0);return sc('l')>=sc('r')?'l':'r'}
// angle of segment from vertical (0 = vertical)
function fromVertical(a,b){return Math.abs(Math.atan2(b.x-a.x,b.y-a.y)*180/Math.PI)%180}

const EXS={
  squat:{n:'سكوات',ids:{l:[P.lHip,P.lKn,P.lAn,P.lSh],r:[P.rHip,P.rKn,P.rAn,P.rSh]},up:148,down:115,
    metric(l,s){const [h,k,a,sh]=this.ids[s];return ang(l[h],l[k],l[a])},
    form(l,s,min){const [h,k,a,sh]=this.ids[s];const out=[];if(min>100)out.push('انزل أكتر شوية');const lean=fromVertical(l[h],l[sh]);if(lean>50&&lean<130)out.push('ارفع صدرك وخلي ضهرك مفرود');return out},
    tip:'اقف بالجنب للكاميرا، والموبايل على ارتفاع الوسط وعلى بُعد ٢–٣ متر، وجسمك كله باين.'},
  pushup:{n:'ضغط',ids:{l:[P.lSh,P.lEl,P.lWr,P.lHip,P.lAn],r:[P.rSh,P.rEl,P.rWr,P.rHip,P.rAn]},up:145,down:110,
    metric(l,s){const [sh,el,wr]=this.ids[s];return ang(l[sh],l[el],l[wr])},
    form(l,s,min){const [sh,el,wr,h,an]=this.ids[s];const out=[];if(min>95)out.push('انزل بصدرك أكتر');const body=ang(l[sh],l[h],l[an]);if(body<155)out.push('خلي جسمك خط مستقيم، ماتنزلش وسطك ولا ترفعه');return out},
    tip:'حط الموبايل على الأرض بالجنب على بُعد ٢ متر، وجسمك كله من راسك لرجلك باين.'},
  curl:{n:'بايسبس',ids:{l:[P.lSh,P.lEl,P.lWr,P.lHip],r:[P.rSh,P.rEl,P.rWr,P.rHip]},up:75,down:135,inverse:true,
    // facing the camera: the forearm points at the lens and 3D depth under-reads flexion, so allow a looser top
    thr(l){const a=l[P.lSh],b=l[P.rSh];if(!a||!b||typeof a.z!=='number')return null;return Math.abs(a.x-b.x)>Math.abs(a.z-b.z)*1.2?{up:100}:null},
    metric(l,s){const [sh,el,wr]=this.ids[s];return ang(l[sh],l[el],l[wr])},
    form(l,s,min,max){const [sh,el,wr,h]=this.ids[s];const out=[];const drift=fromVertical(l[sh],l[el]);if(drift>35&&drift<145)out.push('ثبّت كوعك جنب جسمك');return out},
    tip:'اقف بالجنب للكاميرا، والدراع اللي شغّال ناحية الموبايل.'},
  lunge:{n:'لانجز',ids:{l:[P.lHip,P.lKn,P.lAn,P.lSh],r:[P.rHip,P.rKn,P.rAn,P.rSh]},up:148,down:115,
    metric(l,s){const a=ang(l[P.lHip],l[P.lKn],l[P.lAn]),b=ang(l[P.rHip],l[P.rKn],l[P.rAn]);return Math.min(isNaN(a)?999:a,isNaN(b)?999:b)},
    form(l,s,min){const out=[];if(min>100)out.push('انزل بالركبة اللي قدام لحد ٩٠ درجة تقريبًا');const lean=fromVertical(l[s==='l'?P.lHip:P.rHip],l[s==='l'?P.lSh:P.rSh]);if(lean>35&&lean<145)out.push('خلي جسمك مفرود');return out},
    tip:'اقف بالجنب للكاميرا، وبدّل رجلك كل عدة.'},
};
/* state machine with hysteresis + EMA smoothing; returns events */
function Counter(type){
  const E=EXS[type];let st='up',sm=NaN,minA=999,maxA=0,count=0,tStart=0,lastRep=0;const good={n:0};
  return {E,get count(){return count},get state(){return st},
    step(l,t){ // l = landmarks array, t = ms
      const s=side(l,E.ids);const need=E.ids[s];if(type!=='lunge'&&!need.slice(0,3).every(i=>vis(l,i)))return {ok:false,msg:'جسمك مش باين كويس للكاميرا'};
      const a=E.metric(l,s);if(isNaN(a)||a>500)return {ok:false};
      sm=isNaN(sm)?a:sm*0.6+a*0.4;minA=Math.min(minA,sm);maxA=Math.max(maxA,sm);
      const inv=!!E.inverse;const T=Object.assign({up:E.up,down:E.down},E.thr?E.thr(l)||{}:{}); // curl: "down" phase = arm flexed (small angle)
      const atBottom=inv?sm<T.up:sm<T.down, atTop=inv?sm>T.down:sm>T.up;
      if(st==='up'&&atBottom){st='down';tStart=t;}
      else if(st==='down'&&atTop){st='up';
        if(t-lastRep>400){count++;lastRep=t;const cues=E.form(l,s,minA,maxA);const ev={ok:true,rep:true,count,ang:Math.round(inv?minA:minA),cues,dur:t-tStart};if(!cues.length)good.n++;minA=999;maxA=0;return ev}
        minA=999;maxA=0}
      return {ok:true,ang:Math.round(sm),state:st}},
    good};
}
const API={P,ang,merge,side,fromVertical,EXS,Counter};
if(typeof module!=='undefined')module.exports=API;else root.NFREP=API;
})(this);
