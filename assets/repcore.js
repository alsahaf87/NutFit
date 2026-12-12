/* NutFit — rep counting + form checks from pose landmarks (pure logic, unit-tested).
   Landmark indices follow MediaPipe Pose (BlazePose 33 points). Angles in degrees.
   Generic engine: every exercise = one joint angle that travels between a "hi" and a "lo" zone (with hysteresis),
   a side of the camera, an ideal range of motion, and a list of form checks evaluated over each rep. */
(function(root){
const P={nose:0,lSh:11,rSh:12,lEl:13,rEl:14,lWr:15,rWr:16,lHip:23,rHip:24,lKn:25,rKn:26,lAn:27,rAn:28};
function ang(a,b,c){ // angle ABC — 3D when z is present (MediaPipe world landmarks, metres), else 2D
  if(!a||!b||!c)return NaN;const z3=typeof a.z==='number'&&typeof b.z==='number'&&typeof c.z==='number';
  const v1=[a.x-b.x,a.y-b.y,z3?a.z-b.z:0],v2=[c.x-b.x,c.y-b.y,z3?c.z-b.z:0];const d=Math.hypot(...v1)*Math.hypot(...v2);if(!d)return NaN;
  return Math.acos(Math.max(-1,Math.min(1,(v1[0]*v2[0]+v1[1]*v2[1]+v1[2]*v2[2])/d)))*180/Math.PI;}
function merge(l,w){if(!w||w.length!==l.length)return l.map(p=>({x:p.x,y:p.y,visibility:p.visibility}));return w.map((p,i)=>({x:p.x,y:p.y,z:p.z,visibility:l[i].visibility}))}
const vis=(l,i)=>l[i]&&(l[i].visibility==null||l[i].visibility>0.5);
function fromVertical(a,b){if(!a||!b)return NaN;return Math.abs(Math.atan2(b.x-a.x,b.y-a.y)*180/Math.PI)%180}
const tilt=v=>isNaN(v)?NaN:Math.min(v,180-v); // 0 = vertical, 90 = horizontal (direction-independent)
// 3D lean of segment a→b from vertical (0–90°), uses depth when available so it works from any camera angle
function lean3(a,b){if(!a||!b)return NaN;const dx=b.x-a.x,dy=b.y-a.y,dz=typeof a.z==='number'&&typeof b.z==='number'?b.z-a.z:0;const n=Math.hypot(dx,dy,dz);return n?Math.acos(Math.min(1,Math.abs(dy)/n))*180/Math.PI:NaN}
// joint triplets per side
const J={elbow:{l:[11,13,15],r:[12,14,16]},knee:{l:[23,25,27],r:[24,26,28]},hip:{l:[11,23,25],r:[12,24,26]},sh:{l:[23,11,13],r:[24,12,14]}};
function side(l,ids){const sc=s=>ids[s].reduce((a,i)=>a+(l[i]&&l[i].visibility!=null?l[i].visibility:1),0);return sc('l')>=sc('r')?'l':'r'}
const one=(l,m,s)=>{const [a,b,c]=J[m][s];return vis(l,a)&&vis(l,b)&&vis(l,c)?ang(l[a],l[b],l[c]):NaN};

/* ---------- cues (Egyptian Arabic, short, spoken) ---------- */
const C={
  depthSquat:'انزل أكتر شوية',depthPush:'انزل بصدرك أكتر',depthBench:'نزّل الوزن لحد صدرك تقريبًا',depthPress:'نزّل الوزن لحد مستوى ودانك',
  depthPull:'اسحب للآخر لحد ما كوعك يعدّي جسمك',depthPullup:'اطلع لحد ما دقنك تقرّب من البار',depthCurl:'اطلع بالوزن للآخر',
  depthLunge:'انزل بالركبة اللي قدام لحد ٩٠ درجة تقريبًا',depthHinge:'انزل بوسطك لورا أكتر وانت ضهرك مفرود',depthRaise:'ارفع رجلك أعلى شوية',
  depthLegCurl:'اثني ركبتك للآخر',
  lockArm:'افرد دراعك للآخر',lockCurl:'انزل للآخر وافرد دراعك',lockLeg:'افرد رجلك للآخر',lockHip:'اقفل وسطك فوق واعصر المؤخرة',
  reachLat:'ارفع لحد مستوى كتفك',tooHigh:'ماترفعش أعلى من كتفك',reachJack:'ارفع إيدك فوق للآخر',
  chest:'ارفع صدرك وخلي ضهرك مفرود',upright:'خلي جسمك مفرود',body:'خلي جسمك خط مستقيم، ماتنزلش وسطك ولا ترفعه',
  elbow:'ثبّت كوعك جنب جسمك',swing:'ماتتمرجحش بجسمك، الحركة من العضلة بس',leanBack:'ماتميلش لورا، شد بطنك',
  kneeBend:'رجليك تكون شبه مفرودة، الحركة من الوسط',sym:'خلي الناحيتين متساويين',tempo:'بالراحة شوية، خلي العدة تاخد ٢–٣ ثواني'};

/* ---------- library ----------
 m: measured joint · v: camera side|front · both: average left+right (front view)
 hi/lo: zone thresholds · end: zone where a rep finishes ('hi' or 'lo') · bot: ideal far point · lock: ideal end point
 ck: extra checks · g: muscle group · eq: equipment · acc: expected accuracy (h/m/l) · img: picture slug */
const G={chest:'صدر',back:'ضهر',shoulders:'كتف',arms:'دراع',legs:'رجل',glutes:'مؤخرة',core:'بطن',cardio:'كارديو'};
const D=(o)=>Object.assign({v:'side',end:'hi',ck:[],acc:'m',tempo:true},o);
const EXS={
  // ----- legs -----
  squat:D({n:'سكوات بوزن الجسم',g:'legs',eq:'من غير أدوات',img:'bwsquat',m:'knee',hi:148,lo:115,bot:100,dc:'depthSquat',ck:['chest'],acc:'h',tip:'اقف بالجنب للكاميرا، والموبايل على ارتفاع الوسط وعلى بُعد ٢–٣ متر، وجسمك كله باين.'}),
  bbsquat:D({n:'سكوات بالبار',g:'legs',eq:'بار',img:'squat',m:'knee',hi:148,lo:115,bot:100,dc:'depthSquat',ck:['chest'],acc:'h',tip:'اقف بالجنب للكاميرا على بُعد ٢–٣ متر، وجسمك كله باين من الراس للرجل.'}),
  goblet:D({n:'جوبلت سكوات',g:'legs',eq:'دمبل',img:'goblet',m:'knee',hi:148,lo:115,bot:100,dc:'depthSquat',ck:['chest'],acc:'h',tip:'اقف بالجنب للكاميرا، والدمبل قدام صدرك.'}),
  dbsquat:D({n:'سكوات بالدمبل',g:'legs',eq:'دمبل',img:'dbsquat',m:'knee',hi:148,lo:115,bot:100,dc:'depthSquat',ck:['chest'],acc:'h',tip:'اقف بالجنب للكاميرا، والدمبلز جنبك.'}),
  sumo:D({n:'سومو سكوات',g:'legs',eq:'دمبل أو بار',img:'sumo',m:'knee',both:true,v:'front',hi:150,lo:120,bot:105,dc:'depthSquat',ck:['sym'],acc:'m',tip:'اقف قصاد الكاميرا ورجليك مفتوحة، والموبايل على بُعد ٣ متر.'}),
  lunge:D({n:'لانجز',g:'legs',eq:'من غير أدوات',img:'bwlunge',m:'kneeMin',hi:148,lo:115,bot:100,dc:'depthLunge',ck:['upright'],acc:'h',tip:'اقف بالجنب للكاميرا، وبدّل رجلك كل عدة.'}),
  revlunge:D({n:'لانجز لورا',g:'legs',eq:'من غير أدوات أو دمبل',img:'revlunge',m:'kneeMin',hi:148,lo:115,bot:100,dc:'depthLunge',ck:['upright'],acc:'h',tip:'اقف بالجنب للكاميرا، وارجع برجلك لورا.'}),
  split:D({n:'بلغاري سبليت سكوات',g:'legs',eq:'بنش + دمبل',img:'split',m:'kneeMin',hi:148,lo:115,bot:100,dc:'depthLunge',ck:['upright'],acc:'h',tip:'اقف بالجنب للكاميرا، ورجلك اللي ورا على البنش.'}),
  stepup:D({n:'ستيب أب',g:'legs',eq:'بنش أو كرسي ثابت',img:'stepup',m:'kneeMin',hi:155,lo:120,bot:100,dc:'depthLunge',ck:['upright'],acc:'m',tip:'اقف بالجنب للكاميرا، والبنش باين في الصورة.'}),
  legpress:D({n:'ليج برس',g:'legs',eq:'جهاز',img:'legpress',m:'knee',hi:145,lo:110,bot:95,dc:'depthSquat',ck:[],acc:'l',tip:'الموبايل بالجنب للجهاز على مستوى الركبة، ورجلك وفخدك باينين.'}),
  legext:D({n:'ليج إكستنشن',g:'legs',eq:'جهاز',img:'legext',m:'knee',end:'lo',hi:150,lo:115,top:160,lc:'lockLeg',acc:'m',tip:'الموبايل بالجنب للجهاز، والفخد والساق باينين.'}),
  legcurl:D({n:'ليج كيرل',g:'legs',eq:'جهاز',img:'legcurl',m:'knee',hi:145,lo:110,bot:90,dc:'depthLegCurl',acc:'m',tip:'الموبايل بالجنب للجهاز، والرجل كلها باينة.'}),
  frontsq:D({n:'فرونت سكوات',g:'legs',eq:'بار',img:'frontsq',m:'knee',hi:148,lo:115,bot:100,dc:'depthSquat',ck:['chest'],acc:'h',tip:'اقف بالجنب للكاميرا على بُعد ٢–٣ متر، والبار على قدام كتفك.'}),
  thruster:D({n:'ثراستر (سكوات + ضغط)',g:'legs',eq:'كيتل بل أو دمبلز',img:'thruster',m:'knee',hi:150,lo:118,bot:100,dc:'depthSquat',tempo:false,acc:'m',tip:'اقف بالجنب للكاميرا على بُعد ٣ متر عشان إيدك تبان وهي فوق.'}),
  jumpsq:D({n:'جامب سكوات',g:'cardio',eq:'من غير أدوات',img:'jumpsq',m:'knee',hi:148,lo:118,bot:105,dc:'depthSquat',tempo:false,acc:'h',tip:'اقف بالجنب للكاميرا على بُعد ٣ متر عشان النطة تبان.'}),
  // ----- glutes / hinge -----
  rdl:D({n:'رومانيان ديدلفت',g:'glutes',eq:'بار أو دمبل',img:'rdl',m:'hip',hi:155,lo:125,bot:105,dc:'depthHinge',ck:['kneeBend'],acc:'h',tip:'اقف بالجنب للكاميرا، والموبايل على ارتفاع الوسط.'}),
  deadlift:D({n:'ديدلفت',g:'back',eq:'بار',img:'deadlift',m:'hip',hi:155,lo:120,lock:165,lc:'lockHip',acc:'m',tip:'اقف بالجنب للكاميرا، والبار والرجل كلها باينين.'}),
  trapbar:D({n:'ديدلفت تراب بار',g:'legs',eq:'تراب بار',img:'trapbar',m:'hip',hi:155,lo:120,lock:165,lc:'lockHip',acc:'m',tip:'اقف بالجنب للكاميرا، والبار والرجل كلها باينين.'}),
  goodm:D({n:'جود مورنينج',g:'glutes',eq:'بار',img:'goodm',m:'hip',hi:155,lo:125,bot:105,dc:'depthHinge',ck:['kneeBend'],acc:'m',tip:'اقف بالجنب للكاميرا.'}),
  hipthrust:D({n:'هيب ثرست',g:'glutes',eq:'بنش + بار',img:'hipthrust',m:'hip',end:'lo',hi:155,lo:125,top:168,lc:'lockHip',acc:'m',tip:'الموبايل بالجنب على مستوى الأرض، وجسمك من الكتف للرجل باين.'}),
  gbridge:D({n:'جلوت بريدج',g:'glutes',eq:'من غير أدوات',img:'gbridge',m:'hip',end:'lo',hi:158,lo:138,top:168,lc:'lockHip',acc:'m',tip:'الموبايل على الأرض بالجنب، وجسمك كله باين.'}),
  // ----- chest -----
  pushup:D({n:'ضغط',g:'chest',eq:'من غير أدوات',img:'pushup',m:'elbow',hi:145,lo:110,bot:95,dc:'depthPush',ck:['body'],acc:'h',tip:'حط الموبايل على الأرض بالجنب على بُعد ٢ متر، وجسمك كله من راسك لرجلك باين.'}),
  kneepush:D({n:'ضغط على الركب',g:'chest',eq:'من غير أدوات',img:'pushup',m:'elbow',hi:145,lo:110,bot:95,dc:'depthPush',acc:'h',tip:'الموبايل على الأرض بالجنب على بُعد ٢ متر.'}),
  cgpush:D({n:'ضغط ضيق (تراي)',g:'chest',eq:'من غير أدوات',img:'cgpush',m:'elbow',hi:145,lo:110,bot:95,dc:'depthPush',ck:['body'],acc:'h',tip:'الموبايل على الأرض بالجنب، وإيدك تحت كتفك.'}),
  incpush:D({n:'ضغط على بنش',g:'chest',eq:'بنش',img:'incpush',m:'elbow',hi:145,lo:110,bot:95,dc:'depthPush',ck:['body'],acc:'h',tip:'الموبايل بالجنب على بُعد ٢ متر.'}),
  bench:D({n:'بنش برس بار',g:'chest',eq:'بار + بنش',img:'bench',m:'elbow',hi:145,lo:110,bot:95,lock:155,dc:'depthBench',lc:'lockArm',acc:'m',tip:'الموبايل بالجنب للبنش على ارتفاع البنش، ودراعك اللي ناحية الموبايل باين.'}),
  dbbench:D({n:'بنش برس دمبل',g:'chest',eq:'دمبل + بنش',img:'dbbench',m:'elbow',hi:145,lo:110,bot:95,lock:155,dc:'depthBench',lc:'lockArm',acc:'m',tip:'الموبايل بالجنب للبنش على ارتفاع البنش.'}),
  incbench:D({n:'بنش عالي بار',g:'chest',eq:'بار + بنش مايل',img:'incbench',m:'elbow',hi:145,lo:110,bot:95,lock:155,dc:'depthBench',lc:'lockArm',acc:'m',tip:'الموبايل بالجنب للبنش.'}),
  incline:D({n:'بنش عالي دمبل',g:'chest',eq:'دمبل + بنش مايل',img:'incline',m:'elbow',hi:145,lo:110,bot:95,lock:155,dc:'depthBench',lc:'lockArm',acc:'m',tip:'الموبايل بالجنب للبنش.'}),
  dips:D({n:'متوازي (ديبس)',g:'chest',eq:'متوازي',img:'dips',m:'elbow',hi:145,lo:110,bot:95,lock:155,dc:'depthPush',lc:'lockArm',acc:'m',tip:'الموبايل بالجنب على بُعد ٢–٣ متر، وجسمك كله باين.'}),
  // ----- back -----
  pullup:D({n:'عقلة',g:'back',eq:'بار عقلة',img:'pullup',m:'elbow',both:true,v:'front',hi:140,lo:95,bot:80,lock:150,dc:'depthPullup',lc:'lockArm',ck:['sym'],acc:'m',tip:'الموبايل قصادك على بُعد ٢–٣ متر، وإيدك والبار باينين.'}),
  chinup:D({n:'عقلة عكسية (تشين أب)',g:'back',eq:'بار عقلة',img:'chinup',m:'elbow',both:true,v:'front',hi:140,lo:95,bot:80,lock:150,dc:'depthPullup',lc:'lockArm',ck:['sym'],acc:'m',tip:'الموبايل قصادك على بُعد ٢–٣ متر، وكفك ناحيتك.'}),
  latpull:D({n:'سحب عالي (لات بول داون)',g:'back',eq:'جهاز',img:'latpull',m:'elbow',both:true,v:'front',hi:140,lo:95,bot:80,dc:'depthPull',ck:['sym','leanBack'],acc:'m',tip:'الموبايل قصادك أو وراك شوية، ودراعينك باينين.'}),
  bbrow:D({n:'سحب بار منحني',g:'back',eq:'بار',img:'bbrow',m:'elbow',hi:140,lo:100,bot:85,dc:'depthPull',ck:['swing'],acc:'m',tip:'اقف بالجنب للكاميرا، وجسمك مايل لقدام.'}),
  dbrow:D({n:'سحب دمبل بإيد واحدة',g:'back',eq:'دمبل + بنش',img:'dbrow',m:'elbow',hi:140,lo:100,bot:85,dc:'depthPull',acc:'m',tip:'الدراع اللي شغّال ناحية الموبايل، والموبايل بالجنب.'}),
  cablerow:D({n:'سحب كابل قاعد',g:'back',eq:'جهاز كابل',img:'cablerow',m:'elbow',hi:140,lo:100,bot:85,dc:'depthPull',ck:['swing'],acc:'l',tip:'الموبايل بالجنب للجهاز، ودراعك وجسمك باينين.'}),
  invrow:D({n:'سحب معكوس (إنفرتد رو)',g:'back',eq:'بار واطي أو سميث',img:'invrow',m:'elbow',hi:140,lo:100,bot:85,dc:'depthPull',ck:['body'],acc:'m',tip:'الموبايل بالجنب، وجسمك كله باين.'}),
  tbar:D({n:'تي بار رو',g:'back',eq:'تي بار',img:'tbar',m:'elbow',hi:140,lo:100,bot:85,dc:'depthPull',ck:['swing'],acc:'l',tip:'الموبايل بالجنب.'}),
  // ----- shoulders -----
  ohp:D({n:'ضغط كتف بار واقف',g:'shoulders',eq:'بار',img:'ohp',m:'elbow',both:true,v:'front',hi:145,lo:100,bot:90,lock:155,dc:'depthPress',lc:'lockArm',ck:['sym','leanBack'],acc:'m',tip:'اقف قصاد الكاميرا على بُعد ٢–٣ متر، وإيدك باينة لما ترفعها.'}),
  pushpress:D({n:'بوش برس',g:'shoulders',eq:'بار',img:'pushpress',m:'elbow',both:true,v:'front',hi:145,lo:100,bot:90,lock:155,dc:'depthPress',lc:'lockArm',ck:['sym'],tempo:false,acc:'m',tip:'اقف قصاد الكاميرا على بُعد ٣ متر، وإيدك باينة وهي فوق.'}),
  dbpress:D({n:'ضغط كتف دمبل',g:'shoulders',eq:'دمبل',img:'dbpress',m:'elbow',both:true,v:'front',hi:145,lo:100,bot:90,lock:155,dc:'depthPress',lc:'lockArm',ck:['sym'],acc:'m',tip:'اقعد أو اقف قصاد الكاميرا، والدمبلز باينين فوق.'}),
  arnold:D({n:'أرنولد برس',g:'shoulders',eq:'دمبل',img:'arnold',m:'elbow',both:true,v:'front',hi:145,lo:95,bot:80,lock:155,dc:'depthPress',lc:'lockArm',ck:['sym'],acc:'m',tip:'قصاد الكاميرا، والدمبلز باينين.'}),
  lateral:D({n:'رفرفة جانبي',g:'shoulders',eq:'دمبل',img:'lateral',m:'sh',both:true,v:'front',end:'lo',hi:65,lo:35,top:75,max:110,lc:'reachLat',ck:['sym','swing'],acc:'h',tip:'اقف قصاد الكاميرا على بُعد ٢–٣ متر، ودراعينك باينين.'}),
  // ----- arms -----
  curl:D({n:'بايسبس دمبل',g:'arms',eq:'دمبل',img:'curl',m:'elbow',hi:135,lo:75,bot:60,lock:150,dc:'depthCurl',lc:'lockCurl',ck:['elbow','swing'],face:{lo:100},acc:'h',tip:'اقف بالجنب للكاميرا، والدراع اللي شغّال ناحية الموبايل.'}),
  revcurl:D({n:'ريفيرس كيرل (سواعد)',g:'arms',eq:'دمبل أو بار',img:'revcurl',m:'elbow',hi:135,lo:75,bot:60,lock:150,dc:'depthCurl',lc:'lockCurl',ck:['elbow','swing'],face:{lo:100},acc:'h',tip:'اقف بالجنب للكاميرا، وكفك لتحت.'}),
  zottman:D({n:'زوتمان كيرل',g:'arms',eq:'دمبل',img:'zottman',m:'elbow',hi:135,lo:75,bot:60,lock:150,dc:'depthCurl',lc:'lockCurl',ck:['elbow','swing'],face:{lo:100},acc:'h',tip:'اقف بالجنب للكاميرا، والدراع اللي شغّال ناحية الموبايل.'}),
  bbcurl:D({n:'بايسبس بار',g:'arms',eq:'بار',img:'bbcurl',m:'elbow',hi:135,lo:75,bot:60,lock:150,dc:'depthCurl',lc:'lockCurl',ck:['elbow','swing'],face:{lo:100},acc:'h',tip:'اقف بالجنب للكاميرا.'}),
  hammer:D({n:'هامر كيرل',g:'arms',eq:'دمبل',img:'hammer',m:'elbow',hi:135,lo:75,bot:60,lock:150,dc:'depthCurl',lc:'lockCurl',ck:['elbow','swing'],face:{lo:100},acc:'h',tip:'اقف بالجنب للكاميرا.'}),
  preacher:D({n:'بريتشر كيرل',g:'arms',eq:'بنش بريتشر',img:'preacher',m:'elbow',hi:135,lo:80,bot:65,lock:145,dc:'depthCurl',lc:'lockCurl',acc:'m',tip:'الموبايل بالجنب للبنش.'}),
  incurl:D({n:'بايسبس على بنش مايل',g:'arms',eq:'دمبل + بنش',img:'incurl',m:'elbow',hi:135,lo:75,bot:60,lock:150,dc:'depthCurl',lc:'lockCurl',acc:'m',tip:'الموبايل بالجنب للبنش.'}),
  pushdown:D({n:'تراي كابل (بوش داون)',g:'arms',eq:'جهاز كابل',img:'pushdown',m:'elbow',end:'lo',hi:145,lo:100,top:160,lc:'lockArm',ck:['elbow'],acc:'m',tip:'اقف بالجنب للكاميرا، ودراعك اللي ناحية الموبايل باين.'}),
  ohtri:D({n:'تراي فوق الراس',g:'arms',eq:'دمبل أو كابل',img:'ohtri',m:'elbow',end:'lo',hi:140,lo:95,top:155,lc:'lockArm',acc:'m',tip:'اقف بالجنب للكاميرا.'}),
  skull:D({n:'تراي نايم (سكل كراشر)',g:'arms',eq:'بار + بنش',img:'skull',m:'elbow',hi:140,lo:100,bot:85,lock:150,dc:'depthCurl',lc:'lockArm',acc:'l',tip:'الموبايل بالجنب للبنش.'}),
  kickback:D({n:'تراي كيك باك',g:'arms',eq:'دمبل',img:'kickback',m:'elbow',end:'lo',hi:140,lo:105,top:155,lc:'lockArm',acc:'l',tip:'الموبايل بالجنب، والدراع اللي شغّال ناحيته.'}),
  // ----- core -----
  legraise:D({n:'رفع رجل نايم',g:'core',eq:'من غير أدوات',img:'legraise',m:'hip',hi:150,lo:120,bot:100,dc:'depthRaise',acc:'m',tip:'الموبايل على الأرض بالجنب، وجسمك كله باين.'}),
  hangleg:D({n:'رفع رجل متعلق',g:'core',eq:'بار عقلة',img:'hangleg',m:'hip',hi:150,lo:120,bot:100,dc:'depthRaise',acc:'l',tip:'الموبايل بالجنب على بُعد ٣ متر.'}),
  // ----- cardio -----
  jumpjack:D({n:'جامبنج جاك',g:'cardio',eq:'من غير أدوات',img:'jumpjack',m:'sh',both:true,v:'front',end:'lo',hi:110,lo:45,top:135,lc:'reachJack',tempo:false,acc:'h',tip:'اقف قصاد الكاميرا على بُعد ٣ متر، وجسمك كله باين.'})
};

/* ---------- engine ---------- */
function metric(E,l,s){
  if(E.m==='kneeMin'){const a=one(l,'knee','l'),b=one(l,'knee','r');return Math.min(isNaN(a)?999:a,isNaN(b)?999:b)}
  if(E.both){const a=one(l,E.m,'l'),b=one(l,E.m,'r');if(isNaN(a)&&isNaN(b))return NaN;if(isNaN(a))return b;if(isNaN(b))return a;return (a+b)/2}
  return one(l,E.m,s)}
function lr(E,l){const a=one(l,E.m==='kneeMin'?'knee':E.m,'l'),b=one(l,E.m==='kneeMin'?'knee':E.m,'r');return isNaN(a)||isNaN(b)?NaN:Math.abs(a-b)}
function frameAux(l,s){const sh=l[s==='l'?11:12],hip=l[s==='l'?23:24],el=l[s==='l'?13:14],an=l[s==='l'?27:28];
  return {lean:lean3(hip,sh),arm:lean3(sh,el),line:ang(sh,hip,an),knee:one(l,'knee',s)}}
function Counter(type){
  const E=EXS[type]||EXS.squat;let st=null,sm=NaN,count=0,lastRep=0,tStart=0,tEnd=0,work=NaN,rest=NaN,A=null;const good={n:0};
  // robustness: median-of-3 on the raw angle (kills single-frame landmark glitches), a settle period in the start
  // position before the first rep can count, and a reset if tracking is lost for a while (no phantom reps on re-entry)
  let raw=[],lastOk=-1,settleZ=null,settleT=0;const SETTLE=300,GAP=1200;
  const reset=()=>{st=null;sm=NaN;raw=[];settleZ=null;A=null};
  const fresh=()=>({leanMax:0,leanMin:90,armMax:0,lineMin:999,kneeMin:999,lrMax:0});
  return {E,type,get count(){return count},get state(){return st},reset,
    step(l,t){
      if(lastOk>=0&&t-lastOk>GAP)reset();
      const ids=E.both?{l:J[E.m==='kneeMin'?'knee':E.m].l,r:J[E.m==='kneeMin'?'knee':E.m].r}:J[E.m==='kneeMin'?'knee':E.m];const s=side(l,ids);
      if(!E.both&&E.m!=='kneeMin'&&!ids[s].every(i=>vis(l,i)))return {ok:false,msg:'جسمك مش باين كويس للكاميرا'};
      const a0=metric(E,l,s);if(isNaN(a0)||a0>500)return {ok:false,msg:'جسمك مش باين كويس للكاميرا'};
      lastOk=t;raw.push(a0);if(raw.length>3)raw.shift();const a=raw.length<3?a0:raw.slice().sort((x,y)=>x-y)[1];
      sm=isNaN(sm)?a:sm*0.55+a*0.45;
      const T={hi:E.hi,lo:E.lo};if(E.face){const L=l[11],R=l[12];if(L&&R&&typeof L.z==='number'&&Math.abs(L.x-R.x)>Math.abs(L.z-R.z)*1.2)Object.assign(T,E.face)}
      const zone=sm>T.hi?'hi':sm<T.lo?'lo':null,endZ=E.end,farZ=endZ==='hi'?'lo':'hi';
      const ax=frameAux(l,s);
      if(st===null){ // wait until the person holds the start (end) position briefly — walking around or setting up doesn't count
        if(zone===endZ){if(settleZ!==zone){settleZ=zone;settleT=t}if(t-settleT>=SETTLE){st=zone;rest=sm;tEnd=t;A=fresh();return {ok:true,ang:Math.round(sm),state:st,ready:true}}}
        else settleZ=null;
        return {ok:true,ang:Math.round(sm),state:st,settling:true}}
      if(st===endZ){rest=endZ==='hi'?Math.max(rest,sm):Math.min(rest,sm);if(zone===endZ)tEnd=t;if(zone===farZ){st=farZ;tStart=t;work=sm;A=fresh()}}
      else if(st===farZ){work=farZ==='lo'?Math.min(work,sm):Math.max(work,sm);
        if(zone===endZ){st=endZ;const dur=t-(tEnd||tStart||t);
          if(t-lastRep>400){count++;lastRep=t;const cues=evalForm(E,work,rest,A,dur);if(!cues.length)good.n++;
            const ev={ok:true,rep:true,count,ang:Math.round(work),rest:Math.round(rest),cues,dur};rest=sm;tEnd=t;A=fresh();return ev}
          rest=sm;tEnd=t;A=fresh()}}
      if(A){A.leanMax=Math.max(A.leanMax,isNaN(ax.lean)?0:ax.lean);A.leanMin=Math.min(A.leanMin,isNaN(ax.lean)?90:ax.lean);A.armMax=Math.max(A.armMax,isNaN(ax.arm)?0:ax.arm);
        A.lineMin=Math.min(A.lineMin,isNaN(ax.line)?999:ax.line);A.kneeMin=Math.min(A.kneeMin,isNaN(ax.knee)?999:ax.knee);const d=E.both?lr(E,l):NaN;if(!isNaN(d))A.lrMax=Math.max(A.lrMax,d)}
      return {ok:true,ang:Math.round(sm),state:st}},
    good};
}
function evalForm(E,work,rest,A,dur){const out=[];const add=k=>{if(C[k]&&!out.includes(C[k]))out.push(C[k])};
  // range of motion at the far point of the rep
  if(E.bot!=null&&E.end==='hi'&&work>E.bot)add(E.dc);
  if(E.top!=null&&E.end==='lo'&&work<E.top)add(E.lc);
  if(E.max!=null&&work>E.max)add('tooHigh');
  // lock-out at the end point (e.g. arm fully straight between reps)
  if(E.lock!=null&&E.end==='hi'&&rest<E.lock)add(E.lc);
  for(const k of E.ck){
    if(k==='chest'&&A.leanMax>50)add('chest');
    if(k==='upright'&&A.leanMax>35)add('upright');
    if(k==='body'&&A.lineMin<155)add('body');
    if(k==='elbow'&&A.armMax>35)add('elbow');
    if(k==='swing'&&A.leanMax-A.leanMin>20)add('swing');
    if(k==='leanBack'&&A.leanMax>25)add('leanBack');
    if(k==='kneeBend'&&A.kneeMin<125)add('kneeBend');
    if(k==='sym'&&A.lrMax>25)add('sym');}
  if(E.tempo&&dur>0&&dur<900)add('tempo');
  return out}
const API={P,ang,merge,side,fromVertical,EXS,G,C,Counter};
if(typeof module!=='undefined')module.exports=API;else root.NFREP=API;
})(this);
