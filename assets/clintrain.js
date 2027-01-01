/* NutFit clinic — training program builder for the doctor.
   NFCTR.build(o) → sessions [[title, [exerciseKeys]]]; NFCTR.editor(o, ses) → HTML to review/swap exercises;
   NFCTR.pdfBlocks(o, ses, goal) → blocks for the clinic PDF (images + clickable YouTube links).
   o = { on, place: gym|home_db|home_bw, days: 2..6, level: beg|int|adv, areas: [...], limits: [...] } */
(function () {
'use strict';
// easy exercises for home / older adults / beginners (photos in /assets/ex/easy/, video = YouTube search for the move)
const EASY = {
  wallpush: { n: 'ضغط على الحيطة', en: 'Wall Push-Up', m: 'chest', p: 'gdb', q: 'wall push up exercise for beginners seniors' },
  march: { n: 'مشي في المكان برفع الركبة', en: 'Standing March', m: 'cardio', p: 'gdb', q: 'standing march exercise seniors holding chair' },
  calfst: { n: 'رفع الكعب وانت ماسك في الكرسي', en: 'Standing Calf Raise', m: 'legs', p: 'gdb', q: 'standing calf raise holding chair seniors' },
  sideleg: { n: 'رفع الرجل للجنب وانت ماسك في الكرسي', en: 'Standing Side Leg Raise', m: 'glutes', p: 'gdb', q: 'standing side leg raise holding chair seniors' },
  birddog: { n: 'بيرد دوج (على الإيدين والركب)', en: 'Bird Dog', m: 'core', p: 'gdb', q: 'bird dog exercise proper form beginners' },
  wallsit: { n: 'القعدة على الحيطة (وول سيت)', en: 'Wall Sit', m: 'legs', p: 'gdb', q: 'wall sit exercise beginners' },
  seatext: { n: 'فرد الرجل وانت قاعد على الكرسي', en: 'Seated Leg Extension', m: 'legs', p: 'gdb', q: 'seated leg extension chair exercise seniors' },
  armcirc: { n: 'لف الدراعات', en: 'Arm Circles', m: 'shoulders', p: 'gdb', q: 'arm circles exercise' },
  bottlecurl: { n: 'بايسبس بإزازة مية', en: 'Water Bottle Biceps Curl', m: 'arms', p: 'gdb', q: 'water bottle bicep curl home workout' },
  bottlepress: { n: 'ضغط كتف بإزازة مية وانت قاعد', en: 'Seated Water Bottle Shoulder Press', m: 'shoulders', p: 'gdb', q: 'seated shoulder press water bottles seniors' } };
const EASYSET = new Set(Object.keys(EASY).concat(['chairsq', 'incpush', 'gbridge', 'deadbug', 'tib', 'japanwalk', 'superman']));
const E = Object.assign({}, window.EXD || {}, EASY);
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const PL = { gym: 'gdb', home_db: 'db', home_bw: 'b' };
const PLN = { gym: 'في الجيم', home_db: 'في البيت بدمبلز', home_bw: 'في البيت من غير أدوات' };
const MUS = { chest: 'صدر', back: 'ضهر', shoulders: 'كتف', legs: 'رجل', glutes: 'أرداف', arms: 'دراع', core: 'بطن وجذع', cardio: 'كارديو', forearms: 'ساعد' };
const AREAS = { belly: 'البطن والكرش', flanks: 'الجناب', chest: 'الصدر', arms: 'الدراعات', back: 'الضهر', glutes: 'الأرداف', thighs: 'الفخاد', shoulders: 'الأكتاف' };
const AREAX = { belly: ['plank', 'revcrunch', 'bike', 'legraise', 'deadbug', 'abroll', 'hangleg'], flanks: ['sideb', 'pallof', 'bike', 'copen', 'land180'],
  chest: ['dbbench', 'pushup', 'incline', 'incpush', 'bench', 'fly'], arms: ['curl', 'hammer', 'ohtri', 'pushdown', 'dips', 'cgpush'],
  back: ['dbrow', 'latpull', 'invrow', 'cablerow', 'superman', 'facepull'], glutes: ['hipthrust', 'gbridge', 'rdl', 'kickback', 'sbridge', 'monster'],
  thighs: ['goblet', 'legpress', 'bwsquat', 'split', 'stepup', 'legcurl'], shoulders: ['lateral', 'dbpress', 'rearfly', 'facepull', 'pikepush', 'pullapart'] };
const LIMITS = { knee: 'مشكلة في الركبة', back: 'مشكلة في الضهر (أسفل الضهر)', shoulder: 'مشكلة في الكتف' };
const AVOID = {
  knee: /jumpsq|boxjump|tuck|bwlunge|dblunge|revlunge|split|atgsplit|elevlunge|sissy|kpistol|legext|reversenordic|frontsq|squat$|hack|zercher|thruster|burpee|jumpjack/,
  back: /deadlift|^rdl$|defrdl|goodm|bbrow|tbar|sumo|trapbar|zercher|swing|slam|hyper|revhyper|superman|kelso|dbclean|pushpress|rucking|legraise|hangleg|crunch$/,
  shoulder: /ohp|pushpress|hspu|pikepush|dips|dipsc|upright|egypt|cuban|muscleup|skull|jmpress|deficitpush|declpush|pullover|kpress|arnold/ };
const LIMN = { knee: 'تمارين الرجل من غير نط ولا ثني عميق للركبة. لو في ألم حاد وقّف التمرين.', back: 'من غير أوزان تقيلة على الضهر ولا انحناء لقدّام. ركّز على شد البطن في كل تمرين.', shoulder: 'من غير رفع فوق الراس ولا ديبس. المدى في حدود الراحة من غير ألم.' };
function okFn(o) {
  const pl = PL[o.place] || 'gdb', lim = o.limits || [];
  return k => { const e = E[k]; if (!e) return false; if (o.level === 'easy' && !EASYSET.has(k)) return false; if (![...e.p].some(c => pl.includes(c))) return false; return !lim.some(l => AVOID[l] && AVOID[l].test(k)); };
}
function build(o) {
  const ok = okFn(o), pick = (...ks) => ks.find(ok) || null, uniq = a => [...new Set(a.filter(Boolean))];
  const n0 = Math.max(2, Math.min(6, +o.days || 3));
  // doctor picked the exercises himself: spread them over the days
  if (o.manual && (o.pick || []).length) {
    const L = o.pick.filter(k => E[k]); const chunks = Math.min(n0, Math.max(1, Math.ceil(L.length / 7)));
    const parts = Array.from({ length: chunks }, (_, i) => L.filter((_, j) => j % chunks === i));
    const nm = ['(أ)', '(ب)', '(ج)', '(د)', '(هـ)', '(و)'];
    return Array.from({ length: n0 }, (_, i) => [chunks === 1 ? 'تمرين البيت ' + nm[i] : 'تمرين ' + nm[i % chunks], parts[i % chunks].slice()]);
  }
  // easy / older adults, or a beginner at home: simple moves, no floor-heavy or hard exercises
  if (o.level === 'easy' || (o.level === 'beg' && o.place !== 'gym')) {
    const lim = o.limits || [], noKnee = lim.includes('knee'), noSh = lim.includes('shoulder');
    const ez = o.level === 'easy';
    const A = uniq(ez ? [noKnee ? 'seatext' : 'chairsq', 'wallpush', 'march', 'calfst', noSh ? 'bottlecurl' : 'bottlepress', 'sideleg'] : [noKnee ? 'seatext' : 'chairsq', 'wallpush', 'gbridge', 'march', o.place === 'home_db' ? pick('dbrow', 'superman') : 'superman', 'calfst', noSh ? 'bottlecurl' : 'bottlepress', 'birddog']).filter(k => E[k] && (EASY[k] || ok(k)));
    const B = uniq(ez ? ['seatext', 'incpush', noKnee ? 'calfst' : 'wallsit', noSh ? 'march' : 'armcirc', 'bottlecurl', 'japanwalk'] : [noKnee ? 'calfst' : 'wallsit', 'incpush', 'sideleg', 'seatext', 'bottlecurl', noSh ? 'march' : 'armcirc', 'deadbug', 'japanwalk']).filter(k => E[k] && (EASY[k] || ok(k)));
    const cnt = o.level === 'easy' ? 6 : 7;
    return Array.from({ length: n0 }, (_, i) => ['تمرين سهل ' + ['(أ)', '(ب)'][i % 2], (i % 2 ? B : A).slice(0, cnt)]);
  }
  const sq = pick('goblet', 'legpress', 'squat', 'dbsquat', 'bwsquat', 'chairsq'), hi = pick('rdl', 'hipthrust', 'gbridge', 'sbridge'),
    pu = pick('dbbench', 'bench', 'pushup', 'incpush'), pl = pick('latpull', 'dbrow', 'cablerow', 'invrow', 'superman', 'pullapart'),
    lu = pick('revlunge', 'split', 'stepup', 'dblunge', 'bwlunge', 'legcurl', 'sbridge'), sh = pick('dbpress', 'ohp', 'lateral', 'pikepush', 'pullapart'),
    pu2 = pick('incline', 'incbench', 'incpush', 'fly', 'pushup'), pl2 = pick('cablerow', 'dbrow2', 'dbrow', 'invrow', 'facepull', 'pullapart'),
    gl = pick('hipthrust', 'gbridge', 'sbridge', 'kickback'), hm = pick('legcurl', 'seatcurl', 'nordic', 'sbridge', 'gbridge'),
    co = pick('plank', 'deadbug', 'revcrunch'), co2 = pick('sideb', 'pallof', 'bike', 'deadbug'), ar = pick('curl', 'hammer', 'bbcurl'), tr = pick('pushdown', 'ohtri', 'dips', 'cgpush'),
    la = pick('lateral', 'cablelat', 'pullapart'), rf = pick('facepull', 'rearfly', 'pullapart'), ca = pick('calf', 'calfb');
  const area = (o.areas || []).flatMap(a => (AREAX[a] || []).filter(ok).slice(0, 2));
  const mOf = k => (E[k] || {}).m;
  const lvN = o.level === 'beg' ? 5 : o.level === 'adv' ? 7 : 6, n = Math.max(2, Math.min(6, +o.days || 3));
  const fb = i => uniq([sq, i % 2 ? hi : gl, pu, pl, i % 2 ? sh : lu, ...area.slice(i % 2, i % 2 + 2), i % 2 ? co2 : co]).slice(0, lvN + 1);
  const up = i => uniq([i % 2 ? pu2 : pu, i % 2 ? pl2 : pl, sh, i % 2 ? pu : pu2, la, ...area.filter(x => ['chest', 'arms', 'back', 'shoulders'].includes(mOf(x))), ar, tr]).slice(0, lvN + 1);
  const lo = i => uniq([sq, hi, lu, gl, hm, ...area.filter(x => ['legs', 'glutes', 'core'].includes(mOf(x))), ca, co, co2]).slice(0, lvN + 1);
  const push = uniq([pu, sh, pu2, la, tr, ...area.filter(x => ['chest', 'shoulders'].includes(mOf(x))), co]).slice(0, lvN + 1);
  const pull = uniq([pl, pl2, rf, ar, pick('hammer', 'curl'), ...area.filter(x => ['back', 'arms'].includes(mOf(x))), co2]).slice(0, lvN + 1);
  const legs = lo(0);
  if (n <= 3) return Array.from({ length: n }, (_, i) => ['جسم كامل ' + ['(أ)', '(ب)', '(ج)'][i], fb(i)]);
  if (n === 4) return [['الجزء العلوي (أ)', up(0)], ['الجزء السفلي (أ)', lo(0)], ['الجزء العلوي (ب)', up(1)], ['الجزء السفلي (ب)', lo(1)]];
  if (n === 5) return [['الجزء العلوي (أ)', up(0)], ['الجزء السفلي (أ)', lo(0)], ['دفع: صدر وكتف وترايسبس', push], ['سحب: ضهر وبايسبس', pull], ['رجل وأرداف', lo(1)]];
  return [['دفع: صدر وكتف وترايسبس (أ)', push], ['سحب: ضهر وبايسبس (أ)', pull], ['رجل وأرداف (أ)', legs], ['دفع (ب)', uniq([pu2, pu, la, sh, tr, co2]).slice(0, lvN + 1)], ['سحب (ب)', uniq([pl2, pl, rf, ar, co]).slice(0, lvN + 1)], ['رجل وأرداف (ب)', lo(1)]];
}
function scheme(k, o, goal) {
  const m = (E[k] || {}).m, lv = o.level || 'int', sets = lv === 'easy' ? '٢' : lv === 'beg' ? '٢–٣' : lv === 'adv' ? '٤' : '٣';
  if (/^(march|armcirc|wallsit|japanwalk)$/.test(k)) return lv === 'easy' ? `${sets} × ٢٠–٣٠ ثانية` : `${sets} × ٣٠–٤٥ ثانية`;
  if (lv === 'easy') return `${sets} × ٨–١٢`;
  if (m === 'core') return /plank|sideb|deadbug|pallof|copen|hollow/.test(k) ? `${sets} × ٣٠–٤٥ ثانية` : `${sets} × ١٢–١٥`;
  if (m === 'cardio') return `${sets} × ٣٠–٤٥ ثانية`;
  const small = ['arms', 'shoulders', 'forearms'].includes(m) || /lateral|rearfly|facepull|pullapart|calf|kickback|monster|legcurl|legext/.test(k);
  if (goal === 'gain') return `${sets} × ${small ? '١٠–١٢' : '٦–١٠'}`;
  if (goal === 'lose') return `${sets} × ${small ? '١٢–١٥' : '١٠–١٢'}`;
  return `${sets} × ${small ? '١٠–١٥' : '٨–١٢'}`;
}
const rest = (o, goal) => o.level === 'easy' ? '٦٠–٩٠ ثانية، وخد راحتك لو محتاج' : goal === 'gain' ? '٩٠–١٢٠ ثانية' : o.level === 'beg' ? '٦٠–٩٠ ثانية' : '٦٠ ثانية';
const WEEK = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5], 6: [0, 1, 2, 3, 4, 5] };
const DAYN = ['السبت', 'الأحد', 'الإتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة'];
const yt = k => { const x = E[k] || {}; if (x.q) return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(x.q); return x.yt || x.v ? 'https://www.youtube.com/watch?v=' + (x.yt || x.v) : 'https://www.youtube.com/results?search_query=' + encodeURIComponent((x.en || k) + ' exercise proper form'); };
const img = k => EASY[k] ? `/assets/ex/easy/${k}.webp` : E[k] ? (E[k].yt ? `/assets/ex/${k}-yt.webp` : `/assets/ex/${k}-0.webp`) : '';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function options(o, cur) {
  const ok = okFn(o), m = (E[cur] || {}).m, list = Object.keys(E).filter(k => ok(k) || k === cur);
  const by = {}; list.forEach(k => { (by[E[k].m] = by[E[k].m] || []).push(k); });
  const order = [m, ...Object.keys(MUS).filter(x => x !== m)];
  return order.filter(x => by[x]).map(g => `<optgroup label="${MUS[g] || g}">${by[g].map(k => `<option value="${k}"${k === cur ? ' selected' : ''}>${esc(E[k].n)}${EASYSET.has(k) ? ' (سهل)' : ''}</option>`).join('')}</optgroup>`).join('');
}
function editor(o, ses, goal) {
  const wk = WEEK[ses.length] || WEEK[3];
  return `<div class="ctrhead"><h2>🏋️ النظام التدريبي: ${AR(ses.length)} أيام في الأسبوع ${PLN[o.place] || ''}</h2><p class="note">ده اللي هيطلع في الـ PDF. تقدر تغيّر أي تمرين من القايمة، أو تشيله ✕، أو تضيف تمرين. كل تمرين فيه صورة ولينك فيديو يوتيوب للأداء الصحيح.</p></div>` +
    ses.map(([t, xs], si) => `<div class="ctrses" data-s="${si}"><h3><span>${AR(si + 1)}</span><input class="ctrt" data-s="${si}" value="${esc(t)}" maxlength="50" aria-label="اسم اليوم"><small>${DAYN[wk[si]] || ''}</small></h3>
    <div class="ctrxs">${xs.map((k, xi) => E[k] ? `<div class="ctrx"><img src="${img(k)}" alt="" width="96" height="60" loading="lazy"><div><select data-s="${si}" data-x="${xi}" aria-label="التمرين">${options(o, k)}</select><small>${scheme(k, o, goal)} · ${MUS[E[k].m] || ''}</small><a href="${yt(k)}" target="_blank" rel="noopener">▶ الفيديو</a></div><button type="button" class="ctrdel" data-s="${si}" data-x="${xi}" aria-label="شيل التمرين">✕</button></div>` : '').join('')}</div>
    <button type="button" class="btn ghost ctradd" data-s="${si}">＋ أضف تمرين</button></div>`).join('');
}
function cardio(o, goal) {
  const L = [];
  if (o.level === 'easy') L.push('مشي هادي أو عجلة ثابتة <b>٥ أيام</b> في الأسبوع، بسرعة تقدر تتكلم فيها براحتك.');
  else if (goal === 'lose') L.push('كارديو معتدل <b>١٥٠–٣٠٠ دقيقة</b> في الأسبوع (مشي سريع، عجلة، سباحة)، ممكن ٢٠–٣٠ دقيقة بعد التمرين أو في أيام الراحة.');
  else if (goal === 'gain') L.push('كارديو خفيف <b>٢–٣ مرات</b> في الأسبوع ٢٠ دقيقة بس، عشان القلب من غير ما يحرق السعرات اللي محتاجها للعضل.');
  else L.push('كارديو معتدل <b>١٥٠ دقيقة</b> في الأسبوع على الأقل، مقسومين على الأيام.');
  L.push(o.level === 'easy' ? 'المشي اليومي أهم حاجة: ابدأ بـ <b>١٠ دقايق</b> مرتين في اليوم وزوّد تدريجي لحد ٣٠ دقيقة.' : 'حركتك اليومية مهمة: هدفك <b>٨٠٠٠–١٠٠٠٠ خطوة</b> في اليوم.');
  if (o.level !== 'beg' && o.level !== 'easy' && !(o.limits || []).includes('knee') && goal === 'lose') L.push('لو وقتك ضيق: HIIT مرتين في الأسبوع (٢٠ ثانية مجهود عالي + ٤٠ ثانية راحة × ٨–١٠ مرات).');
  return L;
}
function pdfBlocks(o, ses, goal, IC) {
  const wk = WEEK[ses.length] || WEEK[3], out = [];
  const lim = (o.limits || []).filter(l => LIMN[l]);
  out.push(`<h1 class="ptitle pttl">🏋️ النظام التدريبي</h1><p class="psub ptsub">${AR(ses.length)} أيام في الأسبوع ${PLN[o.place] || ''} · مستوى ${o.level === 'easy' ? 'سهل جدًا (كبار السن)' : o.level === 'beg' ? 'مبتدئ' : o.level === 'adv' ? 'متقدم' : 'متوسط'}</p>
  <div class="ptweek">${DAYN.map((n, i) => { const j = wk.indexOf(i); return `<span class="${j >= 0 ? 'on' : ''}"><b>${n}</b><small>${j >= 0 ? 'تمرين ' + AR(j + 1) : 'راحة'}</small></span>`; }).join('')}</div>
  <div class="ptrules"><div><b>🔥 إحماء</b>٥–٨ دقايق مشي أو عجلة + حركات مفاصل قبل كل تمرين.</div><div><b>⏱️ الراحة</b>${rest(o, goal)} بين المجموعات.</div><div><b>📈 التدرّج</b>لما تكمّل كل العدّات بسهولة، زوّد الوزن شوية أو عدّة أو اتنين الأسبوع الجاي.</div><div><b>▶️ الفيديو</b>اضغط على صورة أي تمرين في الـ PDF يفتحلك فيديو الأداء الصحيح على يوتيوب.</div></div>
  ${o.level === 'easy' || (o.level === 'beg' && o.place !== 'gym') ? `<p class="ptlim ptsafe">🪑 <b>للأمان:</b> خلي كرسي ثابت جنبك تمسك فيه عشان التوازن، واتحرك ببطء. التمرين مفروض يبقى مريح ومن غير ألم. لو حسيت بدوخة أو ألم في الصدر وقّف فورًا.</p>` : ''}
  ${lim.length ? `<p class="ptlim">⚠️ <b>اتراعى في البرنامج:</b> ${lim.map(l => `${LIMITS[l]}: ${LIMN[l]}`).join(' ')}</p>` : ''}`);
  ses.forEach(([t, xs], i) => {
    const hd = c2 => `<h3><span class="ptn">تمرين ${AR(i + 1)}</span>${esc(t)}${c2 ? ' <small>(تكملة)</small>' : ''}<em>${DAYN[wk[i]] || ''}</em></h3>`;
    out.push({ head: hd(false), cont: hd(true), cls: 'ptses', items: xs.filter(k => E[k]).map(k => `<a class="ptx" href="${yt(k)}" target="_blank" rel="noopener"><img src="${img(k)}" alt="" width="132" height="83"><div><b>${esc(E[k].n)}</b><small dir="ltr">${esc(E[k].en || '')}</small><span>🔁 ${scheme(k, o, goal)}</span></div><i class="ptyt"><svg viewBox="0 0 28 20" width="26" height="19"><path fill="#FF0000" d="M27.4 3.1A3.5 3.5 0 0 0 24.9.6C22.7 0 14 0 14 0S5.3 0 3.1.6A3.5 3.5 0 0 0 .6 3.1C0 5.3 0 10 0 10s0 4.7.6 6.9a3.5 3.5 0 0 0 2.5 2.5C5.3 20 14 20 14 20s8.7 0 10.9-.6a3.5 3.5 0 0 0 2.5-2.5C28 14.7 28 10 28 10s0-4.7-.6-6.9z"/><path fill="#fff" d="M11.2 14.3 18.5 10l-7.3-4.3z"/></svg>فيديو</i></a>`) });
  });
  out.push(`<h2 class="psec">🏃 الكارديو والحركة</h2><ul class="padv">${cardio(o, goal).map(x => `<li>${x}</li>`).join('')}</ul>`);
  return out;
}
function pickList(o, sel) {
  const ok = okFn(Object.assign({}, o, { level: 'int' })), set = new Set(sel || []);
  const keys = Object.keys(E).filter(k => EASY[k] || ok(k));
  const easy = Object.keys(EASY).concat([...EASYSET].filter(k => !EASY[k])).filter(k => keys.includes(k)), rest = keys.filter(k => !EASYSET.has(k));
  const card = k => `<label class="ctrpk${set.has(k) ? ' on' : ''}"><input type="checkbox" name="trpick" value="${k}"${set.has(k) ? ' checked' : ''}><img src="${img(k)}" alt="" width="88" height="55" loading="lazy"><span>${esc(E[k].n)}${EASYSET.has(k) ? '<i>سهل</i>' : ''}<small>${MUS[E[k].m] || ''}</small></span></label>`;
  const byM = {}; rest.forEach(k => { (byM[E[k].m] = byM[E[k].m] || []).push(k); });
  return `<h4>⭐ تمارين سهلة (تنفع للبيت وكبار السن)</h4><div class="ctrpks">${easy.map(card).join('')}</div>` +
    Object.keys(MUS).filter(m => byM[m]).map(m => `<details><summary>${MUS[m]} (${AR(byM[m].length)})</summary><div class="ctrpks">${byM[m].map(card).join('')}</div></details>`).join('');
}
window.NFCTR = { build, editor, pdfBlocks, options, pickList, AREAS, LIMITS, MUS, E, img, yt, EASYSET };
})();
