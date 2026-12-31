/* NutFit — «شكّل جسمك»: current body → target body → problem areas → evidence-based training + nutrition plan.
   Science: no spot reduction (Ramirez-Campillo 2022 meta-analysis); aerobic exercise reduces visceral/waist fat (Vissers 2013, Armstrong 2022);
   resistance training lowers body-fat % (Wewege 2022); rate of loss & protein (ISSN diets & body composition 2017). */
(function () {
'use strict';
const $ = id => document.getElementById(id);
const root = $('bdapp'); if (!root || !window.NFBODY) return;
const D = window.NFD || null, E = window.EXD || {};
const AD = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const r5 = x => Math.round(x / 5) * 5;
const KEY = 'nf_body';
const CUR = [ // label, short, approx body fat m/f
  ['نحيف جدًا', 'وزن قليل وعضل قليل', 8, 16], ['رشيق', 'دهون قليلة وشكل كويس', 13, 21], ['طبيعي', 'شوية دهون في البطن', 18, 26],
  ['زيادة بسيطة', 'كرش أو أرداف واضحة', 24, 32], ['زيادة واضحة', 'دهون في أكتر من منطقة', 30, 38], ['سمنة', 'وزن زيادة كتير', 36, 44]];
const TGT = { t1: ['رشيق ونحيف', 'وزن أقل وجسم خفيف', 14, 23], t2: ['مشدود ورياضي', 'دهون أقل وعضل باين', 12, 21], t3: ['عضلي وقوي', 'عضل أكبر وجسم أعرض', 15, 24], t4: ['وزن صحي بس', 'صحة أحسن من غير مبالغة', 20, 28] };
const AREAS = {
  belly: ['🫃', 'البطن والكرش', 'fat'], flanks: ['〰️', 'الجناب (الكرش الجانبي)', 'fat'], chest: ['🫁', 'الصدر', 'both'], arms: ['💪', 'الدراعات', 'both'],
  back: ['🔙', 'الضهر', 'both'], hips: ['⏳', 'الوسط والأوراك', 'fat'], glutes: ['🍑', 'الأرداف', 'both'], thighs: ['🦵', 'الفخاد', 'both'], neck: ['🙂', 'الرقبة والدقن', 'fat']
};
const S = Object.assign({ sex: '', cur: null, tgt: '', areas: [], place: 'home_db', days: 3, w: '', h: '', a: '' }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
const P = new URLSearchParams(location.search);
if (P.get('sex') === 'm' || P.get('sex') === 'f') S.sex = P.get('sex');
if (/^[0-5]$/.test(P.get('cur') || '')) S.cur = +P.get('cur');
try { if (D && D.hasProfile && D.hasProfile()) { const p = D.profile(); S.sex = S.sex || p.sex; S.w = S.w || p.w; S.h = S.h || p.h; S.a = S.a || p.age; } } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const fig = (shape, o) => NFBODY.fig(S.sex || 'm', shape, o);

/* ---------- steps ---------- */
function rSex() { root.querySelectorAll('[data-sex]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sex === S.sex)); }
function rCur() {
  $('bdcur').innerHTML = CUR.map((c, i) => `<button type="button" class="bdc" data-cur="${i}" aria-pressed="${S.cur === i}">${fig(i, { size: 150 })}<b>${c[0]}</b><small>${c[1]}</small></button>`).join('');
}
function rTgt() {
  $('bdtgt').innerHTML = Object.entries(TGT).map(([k, c]) => `<button type="button" class="bdc" data-tgt="${k}" aria-pressed="${S.tgt === k}">${fig(k, { size: 150 })}<b>${c[0]}</b><small>${c[1]}</small></button>`).join('');
}
function rArea() {
  $('bdmap').innerHTML = fig(S.tgt && S.cur == null ? S.tgt : (S.cur == null ? 2 : S.cur), { size: 260, areas: S.areas });
  $('bdareas').innerHTML = Object.entries(AREAS).filter(([k]) => !(k === 'neck' && false)).map(([k, a]) => `<button type="button" class="bda" data-area="${k}" aria-pressed="${S.areas.includes(k)}"><span aria-hidden="true">${a[0]}</span>${a[1]}</button>`).join('');
}
function rDet() {
  root.querySelectorAll('[data-place]').forEach(b => b.setAttribute('aria-pressed', b.dataset.place === S.place));
  root.querySelectorAll('[data-days]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.days === +S.days));
  if (S.w) $('bdw').value = S.w; if (S.h) $('bdh').value = S.h; if (S.a) $('bdage').value = S.a;
}
function unlock() {
  const ok = [true, !!S.sex, !!S.sex && S.cur != null, !!S.sex && S.cur != null && !!S.tgt, !!S.sex && S.cur != null && !!S.tgt];
  ['bds1', 'bds2', 'bds3', 'bds4', 'bds5'].forEach((id, i) => { const el = $(id); el.classList.toggle('lock', !ok[i]); el.setAttribute('aria-disabled', !ok[i]); });
  $('bdgo').disabled = !ok[4];
}
function next(id) { const el = $(id); if (el) setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120); }
root.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.sex) { S.sex = b.dataset.sex; rSex(); rCur(); rTgt(); rArea(); save(); unlock(); next('bds2'); }
  else if (b.dataset.cur != null) { if (!S.sex) return; S.cur = +b.dataset.cur; rCur(); rArea(); save(); unlock(); next('bds3'); }
  else if (b.dataset.tgt) { if (S.cur == null) return; S.tgt = b.dataset.tgt; rTgt(); save(); unlock(); next('bds4'); }
  else if (b.dataset.area) { const k = b.dataset.area; S.areas = S.areas.includes(k) ? S.areas.filter(x => x !== k) : [...S.areas, k]; rArea(); save(); }
  else if (b.dataset.place) { S.place = b.dataset.place; rDet(); save(); }
  else if (b.dataset.days) { S.days = +b.dataset.days; rDet(); save(); }
});
['bdw', 'bdh', 'bdage'].forEach(id => $(id).addEventListener('input', () => { S.w = D ? D.num($('bdw').value) || '' : +$('bdw').value || ''; S.h = D ? D.num($('bdh').value) || '' : +$('bdh').value || ''; S.a = D ? D.num($('bdage').value) || '' : +$('bdage').value || ''; save(); }));

/* ---------- plan ---------- */
const PLACE_OK = { gym: 'gdb', home_db: 'db', home_bw: 'b' };
const ok = k => E[k] && [...E[k].p].some(c => PLACE_OK[S.place].includes(c));
const pick = (...ks) => ks.find(ok) || null;
const AREAX = {
  belly: [['plank', 'revcrunch', 'bike', 'legraise', 'abroll', 'hangleg'], 'العضلة تقوى وتشد البطن، بس الدهون نفسها بتنزل من الجسم كله'],
  flanks: [['sideb', 'pallof', 'bike', 'copen', 'land180'], 'بتقوّي عضلات الجنب، والكرش الجانبي بينزل مع نزول الدهون العام'],
  chest: [['pushup', 'dbbench', 'incline', 'incpush', 'bench', 'fly'], 'بتكبّر وتشد عضلة الصدر، وده بيحسّن شكلها مع نزول الدهون'],
  arms: [['curl', 'hammer', 'ohtri', 'dips', 'cgpush', 'pushdown'], 'بتشد البايسبس والترايسبس، والترايسبس هو أغلب شكل الدراع من ورا'],
  back: [['dbrow', 'invrow', 'latpull', 'superman', 'facepull', 'pullapart'], 'ضهر أقوى بيحسّن القوام ويخلّي الوسط يبان أنحف'],
  hips: [['monster', 'sideb', 'hipair', 'gbridge', 'kickback'], 'بتقوّي عضلات جنب الحوض، وده بيحسّن شكل الوسط'],
  glutes: [['hipthrust', 'gbridge', 'rdl', 'revlunge', 'sbridge', 'kickback'], 'تمارين الأرداف بتكبّرها وتشدها، وده أكتر حاجة بتغيّر شكلها'],
  thighs: [['goblet', 'bwsquat', 'revlunge', 'split', 'stepup', 'legcurl'], 'بتشد عضلات الفخد، والدهون بتنزل مع النظام والكارديو'],
  neck: [[], 'مفيش تمرين بينزّل دهون الرقبة والدقن: دي بتروح مع نزول الوزن كله']
};
function direction() {
  const c = S.cur, t = S.tgt;
  if (t === 't3' && c <= 2) return 'bulk';
  if (c === 0) return t === 't3' || t === 't2' ? 'bulk' : 'recomp';
  if ((t === 't2' && c <= 2) || (t === 't1' && c === 1)) return 'recomp';
  if (t === 't4' && c <= 2) return 'maintain';
  return 'cut';
}
const DIRN = { cut: ['🔥 خسارة دهون مع الحفاظ على العضل', 'هدفك الأساسي تنزّل دهون. هنعمل عجز سعرات معقول، وتمرين مقاومة يحافظ على عضلك، وكارديو يساعد في دهون البطن.'],
  recomp: ['⚖️ إعادة تشكيل الجسم', 'هتنزّل دهون وتبني عضل في نفس الوقت: أكل قريب من احتياجك أو أقل شوية، وبروتين عالي، وتمرين مقاومة منتظم.'],
  bulk: ['💪 بناء عضل', 'هتزوّد عضلك: سعرات أكتر من احتياجك بشوية، وبروتين عالي، وتمرين مقاومة تقيل بالتدريج.'],
  maintain: ['🌿 صحة ولياقة', 'وزنك قريب من الصحي: ركّز على أكل متوازن وتمرين منتظم عشان صحتك ولياقتك.'] };
function sessions(dir) {
  const sq = pick('goblet', 'squat', 'dbsquat', 'bwsquat'), hi = pick('rdl', 'hipthrust', 'gbridge'), pu = pick('dbbench', 'bench', 'pushup'), pl = pick('latpull', 'dbrow', 'invrow', 'superman'),
    lu = pick('revlunge', 'split', 'dblunge', 'bwlunge'), sh = pick('dbpress', 'ohp', 'pikepush'), pu2 = pick('incline', 'incpush', 'incbench'), pl2 = pick('cablerow', 'dbrow2', 'dbrow', 'invrow'),
    gl = pick('hipthrust', 'gbridge', 'sbridge'), hm = pick('legcurl', 'nordic', 'sbridge'), co = pick('plank', 'revcrunch'), co2 = pick('sideb', 'revcrunch'), ar = pick('curl', 'hammer'), tr = pick('ohtri', 'dips', 'pushdown');
  const area = S.areas.flatMap(a => (AREAX[a] ? AREAX[a][0] : []).filter(ok).slice(0, 2));
  const uniq = a => [...new Set(a.filter(Boolean))];
  const fb = (k) => uniq([sq, k % 2 ? hi : gl, pu, pl, k % 2 ? sh : lu, ...area.slice(k % 2 ? 0 : 1, (k % 2 ? 0 : 1) + 2), co]).slice(0, 7);
  const up = uniq([pu, pl, sh, pu2, pl2, ...area.filter(x => ['chest', 'arms', 'back'].includes(mOf(x))), ar, tr]).slice(0, 7);
  const lo = uniq([sq, hi, lu, gl, hm, ...area.filter(x => ['legs', 'glutes', 'core'].includes(mOf(x))), co, co2]).slice(0, 7);
  const n = +S.days;
  if (n <= 3) return Array.from({ length: n }, (_, i) => ['تمرين جسم كامل ' + 'أبج'[i], fb(i)]);
  const L = [['الجزء العلوي', up], ['الجزء السفلي', lo], ['الجزء العلوي', up], ['الجزء السفلي', lo]];
  if (n === 5) L.push(['جسم كامل + منطقتك', uniq([...area, sq, pu, pl, co]).slice(0, 7)]);
  return L;
}
const mOf = k => (E[k] || {}).m || '';
const img = k => E[k] ? (E[k].yt ? `assets/ex/${k}-yt.webp` : `assets/ex/${k}-0.webp`) : '';
const reps = k => ['core'].includes(mOf(k)) ? (/plank|sideb|deadbug|pallof|copen/.test(k) ? '٣ × ٣٠–٤٥ ثانية' : '٣ × ١٢–١٥') : (['arms', 'shoulders'].includes(mOf(k)) ? '٣ × ١٠–١٥' : '٣ × ٨–١٢');
function exCard(k, mark) {
  const e = E[k]; if (!e) return '';
  return `<button type="button" class="bdx" data-ex="${k}">${mark ? '<em>🎯 لمنطقتك</em>' : ''}<img src="${img(k)}" alt="" loading="lazy" width="320" height="200"><b>${e.n}</b><small>${reps(k)}</small></button>`;
}
function numbers(dir) {
  const w = +S.w, h = +S.h, a = +S.a; if (!(w >= 35 && w <= 250 && h >= 130 && h <= 220 && a >= 14 && a <= 90)) return null;
  const bmr = 10 * w + 6.25 * h - 5 * a + (S.sex === 'f' ? -161 : 5), act = { 2: 1.375, 3: 1.45, 4: 1.55, 5: 1.6 }[S.days] || 1.45, tdee = bmr * act;
  const def = dir === 'cut' ? (S.cur >= 4 ? .25 : S.cur === 3 ? .2 : .15) : dir === 'recomp' ? (S.cur >= 2 ? .1 : 0) : dir === 'bulk' ? -(S.cur === 0 ? .12 : .08) : (S.cur >= 3 ? .15 : 0);
  const kcal = Math.max(S.sex === 'f' ? 1200 : 1500, r5(tdee * (1 - def)));
  const bmi = w / (h / 100) ** 2, ref = bmi > 27 ? 25 * (h / 100) ** 2 + .4 * (w - 25 * (h / 100) ** 2) : w;
  const pr = dir === 'bulk' ? [1.6, 2.2] : [1.8, 2.2];
  const out = { tdee: r5(tdee), kcal, p: [r5(pr[0] * ref), r5(pr[1] * ref)], w };
  if (dir === 'cut' || dir === 'recomp' || (dir === 'maintain' && S.cur >= 3)) {
    const bc = (S.sex === 'f' ? CUR[S.cur][3] : CUR[S.cur][2]) / 100, bt = (S.sex === 'f' ? TGT[S.tgt][3] : TGT[S.tgt][2]) / 100;
    const lbm = w * (1 - bc), tw = lbm / (1 - bt), loss = Math.max(0, w - tw);
    if (loss > .5) { out.loss = Math.round(loss); out.wk = [Math.ceil(loss / (w * .01)), Math.ceil(loss / (w * .005))]; out.tw = Math.round(tw); }
  }
  return out;
}
const WHY = ['💡 مفيش تمرين بيحرق الدهون من مكان واحد', 'تحليل تجميعي لـ ١٣ دراسة على أكتر من ١١٠٠ شخص لقى إن تمرين عضلة معينة ما بينزّلش الدهون اللي فوقها أكتر من باقي الجسم. الدهون بتنزل من الجسم كله مع عجز السعرات، وتمرين المنطقة بيشد العضلة اللي تحتها ويحسّن شكلها.'];
/* ---------- nutrition plan (meals with grams) + the PDF document ---------- */
// per 100 g (cooked/ready to eat), USDA FoodData Central values rounded
const FD = {
  chicken: ['صدر فراخ مشوي', 165, 31, 0, 3.6, 10, 80, 300], fish: ['سمك بلطي مشوي', 128, 26.2, 0, 2.7, 10, 100, 300], beef: ['لحمة حمرا قليلة الدهن مشوية', 170, 26, 0, 7, 10, 80, 250],
  salmon: ['سلمون مشوي', 206, 22, 0, 12.4, 10, 80, 200], tuna: ['تونة مصفّاة من المية', 116, 25.5, 0, 0.8, 10, 60, 200],
  egg: ['كاملة (مسلوقة أو أومليت من غير زيت)', 143, 12.6, 0.7, 9.5, 50, 50, 150], white: ['بياض بيض', 52, 10.9, 0.7, 0.2, 33, 0, 200],
  greek: ['زبادي يوناني خالي الدسم', 59, 10.2, 3.6, 0.4, 10, 100, 350], cottage: ['جبنة قريش', 72, 12.4, 2.7, 1, 10, 80, 300], milk: ['لبن خالي الدسم', 34, 3.4, 5, 0.1, 50, 200, 400],
  oats: ['شوفان', 379, 13.2, 67.7, 6.5, 5, 30, 120], rice: ['رز مطبوخ', 130, 2.7, 28.2, 0.3, 10, 50, 400], potato: ['بطاطس مسلوقة', 87, 1.9, 20.1, 0.1, 10, 80, 450],
  sweet: ['بطاطا مشوية', 90, 2, 20.7, 0.2, 10, 80, 400], bulgur: ['برغل مطبوخ', 83, 3.1, 18.6, 0.2, 10, 80, 400], foul: ['فول مدمس', 110, 7.6, 19.6, 0.4, 10, 80, 350],
  chick: ['حمص مسلوق', 164, 8.9, 27.4, 2.6, 10, 40, 250], lentil: ['عدس مطبوخ', 116, 9, 20, 0.4, 10, 80, 350],
  banana: ['موز', 89, 1.1, 22.8, 0.3, 10, 0, 240], apple: ['تفاح', 52, 0.3, 13.8, 0.2, 10, 0, 300], berries: ['فراولة أو توت', 32, 0.7, 7.7, 0.3, 10, 0, 250], dates: ['تمر', 282, 2.5, 75, 0.4, 8, 0, 64],
  salad: ['سلطة خضرا (خيار وطماطم وخس)', 18, 0.9, 3.6, 0.2, 10, 0, 300], veg: ['خضار سوتيه أو مشوي', 40, 2, 7, 0.3, 10, 0, 300],
  oil: ['زيت زيتون', 884, 0, 0, 100, 5, 0, 15], almond: ['لوز', 579, 21.2, 21.6, 49.9, 5, 0, 40], pb: ['زبدة فول سوداني', 588, 25, 20, 50, 5, 0, 30],
  avocado: ['أفوكادو', 160, 2, 8.5, 14.7, 10, 0, 150], tahini: ['طحينة', 595, 17, 21, 54, 5, 0, 30]
};
// each meal: [protein food, carb food, fat food, fixed [[food, g]]]
const MEALS = [
  ['فطار', .25, [['egg', 'oats', 'almond', [['white', 99], ['berries', 100]]], ['greek', 'oats', 'pb', [['banana', 0]]], ['egg', 'foul', 'oil', [['salad', 150]]]]],
  ['غدا', .35, [['chicken', 'rice', 'oil', [['salad', 200]]], ['fish', 'potato', 'oil', [['veg', 200]]], ['beef', 'bulgur', 'tahini', [['salad', 200]]]]],
  ['سناك', .15, [['greek', 'apple', 'almond', []], ['cottage', 'berries', 'almond', []], ['milk', 'dates', 'pb', []]]],
  ['عشا', .25, [['tuna', 'sweet', 'oil', [['salad', 200]]], ['chicken', 'chick', 'avocado', [['salad', 200]]], ['salmon', 'potato', 'oil', [['veg', 200]]]]]
];
const mac = (k, g) => { const f = FD[k]; return [f[1] * g / 100, f[2] * g / 100, f[3] * g / 100, f[4] * g / 100]; };
const rnd = (k, g) => { const f = FD[k]; return Math.max(f[6], Math.min(f[7], Math.round(g / f[5]) * f[5])); };
function solveMeal([pk, ck, fk, fixed], T) { // T = [P, C, F] grams for the meal
  const items = fixed.filter(([k, g]) => g > 0 && g !== 99).map(([k, g]) => [k, g]);
  const sum = (arr) => arr.reduce((s, [k, g]) => { const m = mac(k, g); return [s[0] + m[1], s[1] + m[2], s[2] + m[3]]; }, [0, 0, 0]);
  const extra = fixed.find(([k, g]) => g === 99); // egg whites: tops up protein next to whole eggs
  const fruitAdj = fixed.find(([k, g]) => g === 0); // a fruit that shares the carbs with the carb food
  let pg = 0, cg = 0, wg = 0, xg = 0;
  for (let it = 0; it < 4; it++) {
    const base = sum(items), cP = mac(ck, cg)[1] + (fruitAdj ? mac(fruitAdj[0], xg)[1] : 0);
    if (pk === 'egg' && extra) { pg = 100; wg = Math.max(0, (T[0] - base[0] - cP - mac('egg', pg)[1]) / FD.white[2] * 100); }
    else pg = Math.max(0, (T[0] - base[0] - cP) / FD[pk][2] * 100);
    const pC = mac(pk, pg)[2] + mac('white', wg)[2];
    if (fruitAdj) { xg = Math.min(FD[fruitAdj[0]][7], Math.max(0, (T[1] - base[1] - pC) * .4 / FD[fruitAdj[0]][3] * 100)); }
    cg = Math.max(0, (T[1] - base[1] - pC - (fruitAdj ? mac(fruitAdj[0], xg)[2] : 0)) / FD[ck][3] * 100);
  }
  const out = [[pk, rnd(pk, pg)]]; if (wg > 15) out.push(['white', rnd('white', wg)]);
  out.push([ck, rnd(ck, cg)]); if (fruitAdj && xg > 30) out.push([fruitAdj[0], rnd(fruitAdj[0], xg)]);
  items.forEach(x => out.push(x));
  const now = sum(out); const fg = Math.max(0, (T[2] - now[2]) / FD[fk][4] * 100); if (fg >= (fk === 'oil' ? 3 : 8)) out.push([fk, Math.max(fk === 'oil' ? 5 : 10, rnd(fk, fg))]);
  return out.filter(([k, g]) => g > 0);
}
function amount(k, g) {
  if (k === 'egg') return AD(Math.round(g / 50)) + (Math.round(g / 50) > 2 ? ' بيضات' : ' بيضة');
  if (k === 'white') return AD(Math.round(g / 33));
  if (k === 'oil') return AD(Math.round(g / 5)) + ' معلقة صغيرة';
  if (k === 'tahini' || k === 'pb') return AD(Math.round(g / 15 * 2) / 2).replace('.', '٫') + ' معلقة كبيرة';
  if (k === 'dates') return AD(Math.round(g / 8)) + ' تمرات';
  if (k === 'milk') return AD(g) + ' مل';
  return AD(g) + ' جم';
}
// portions by hand when weight/height/age were not entered
const HAND = { chicken: 'قد كف إيدك', fish: 'قد كف إيدك', beef: 'قد كف إيدك', salmon: 'قد كف إيدك', tuna: 'علبة صغيرة', egg: '٢–٣ بيضات', white: '', greek: 'علبة (١٧٠ جم)', cottage: '٤ معالق كبيرة', milk: 'كوب',
  oats: '٤ معالق كبيرة', rice: 'قد قبضة إيدك', potato: 'قد قبضة إيدك', sweet: 'قد قبضة إيدك', bulgur: 'قد قبضة إيدك', foul: 'نص طبق صغير', chick: 'نص كوب', lentil: 'طبق صغير',
  banana: 'موزة صغيرة', apple: 'تفاحة', berries: 'كوب', dates: '٢–٣ تمرات', salad: 'طبق كبير', veg: 'طبق', oil: 'معلقة صغيرة', almond: 'قبضة صغيرة', pb: 'معلقة كبيرة', avocado: 'ربع حبة', tahini: 'معلقة كبيرة' };
function macroTargets(N, dir) {
  if (!N) return null;
  const kcal = N.kcal, p = Math.min((N.p[0] + N.p[1]) / 2, kcal * .35 / 4), f = kcal * (dir === 'bulk' ? .25 : .28) / 9, c = Math.max(0, (kcal - p * 4 - f * 9) / 4);
  return { kcal, p: Math.round(p), c: Math.round(c), f: Math.round(f) };
}
function mealDays(M) {
  return [0, 1, 2].map(d => {
    let tot = [0, 0, 0, 0];
    const rows = MEALS.map(([name, sh, opts]) => {
      const o = opts[d];
      let items;
      if (M) items = solveMeal(o, [M.p * sh, M.c * sh, M.f * sh]);
      else items = [[o[0], 0], [o[1], 0], ...o[3].filter(([k, g]) => g !== 99).map(x => x), [o[2], 0]].filter(([k]) => HAND[k]);
      const m = items.reduce((s, [k, g]) => { const x = mac(k, g); return s.map((v, i) => v + x[i]); }, [0, 0, 0, 0]);
      tot = tot.map((v, i) => v + m[i]);
      return `<div class="bdpm"><h5><span>${name}</span>${M ? `<b>${AD(Math.round(m[0]))}</b><small>سعرة</small>` : ''}</h5><ul>${items.map(([k, g]) => `<li><b>${M ? amount(k, g) : HAND[k]}</b> <span>${FD[k][0]}</span></li>`).join('')}</ul></div>`;
    }).join('');
    return `<div class="bdpday"><h4><span>${AD(d + 1)}</span>اليوم ${['الأول', 'التاني', 'التالت'][d]}</h4><div class="bdpmg">${rows}</div>${M ? `<p class="bdptot"><span>المجموع</span><b>${AD(Math.round(tot[0]))}</b><small>سعرة</small><b>${AD(Math.round(tot[1]))}</b><small>جم بروتين</small><b>${AD(Math.round(tot[2]))}</b><small>جم كارب</small><b>${AD(Math.round(tot[3]))}</b><small>جم دهون</small></p>` : ''}</div>`;
  });
}
const WEEK = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 3, 4, 5] };
const DAYN = ['السبت', 'الأحد', 'الإتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة'];
const ytOf = k => { const x = E[k] || {}; return x.yt || x.v ? 'https://www.youtube.com/watch?v=' + (x.yt || x.v) : 'https://www.youtube.com/results?search_query=' + encodeURIComponent((x.en || k) + ' exercise proper form'); };
const YTI = 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 20" width="56" height="40"><path fill="#FF0000" d="M27.4 3.1A3.5 3.5 0 0 0 24.9.6C22.7 0 14 0 14 0S5.3 0 3.1.6A3.5 3.5 0 0 0 .6 3.1C0 5.3 0 10 0 10s0 4.7.6 6.9a3.5 3.5 0 0 0 2.5 2.5C5.3 20 14 20 14 20s8.7 0 10.9-.6a3.5 3.5 0 0 0 2.5-2.5C28 14.7 28 10 28 10s0-4.7-.6-6.9z"/><path fill="#FFFFFF" d="M11.2 14.3 18.5 10l-7.3-4.3z"/></svg>');
function pdfDoc(dir, N, ses, areaSet, cardio, food) {
  const M = macroTargets(N, dir), cur = CUR[S.cur], tg = TGT[S.tgt];
  const today = new Date().toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
  const place = S.place === 'gym' ? 'في الجيم' : S.place === 'home_db' ? 'في البيت بدمبلز' : 'في البيت من غير أدوات';
  const wk = WEEK[S.days] || WEEK[3];
  const el = document.createElement('article'); el.className = 'bdp';
  const box = (ic, v, l) => `<div><span>${ic}</span><b>${v}</b><small>${l}</small></div>`;
  el.innerHTML = `
  <header class="pdh"><img src="assets/brand/logo-h.webp" alt="NutFit" height="44"><div><b>خطة «شكّل جسمك»</b><small>دكتورك في جيبك · ${today}</small></div></header>
  <section class="bdpsum"><div class="bdppath"><div>${fig(S.cur, { size: 130 })}<small>دلوقتي: ${cur[0]}</small></div><span aria-hidden="true">←</span><div>${fig(S.tgt, { size: 130, areas: [] })}<small>هدفك: ${tg[0]}</small></div></div>
   <div><span class="eyebrow">خطتك</span><h2>${DIRN[dir][0]}</h2><p>${DIRN[dir][1]}</p></div></section>
  ${M ? `<div class="bdpnums">${box('🔥', AD(M.kcal), 'سعرة في اليوم')}${box('🥩', AD(M.p) + ' جم', 'بروتين')}${box('🍚', AD(M.c) + ' جم', 'كربوهيدرات')}${box('🥑', AD(M.f) + ' جم', 'دهون')}${box('💧', AD((Math.round(N.w * 35 / 250) * 250 / 1000).toFixed(2).replace(/\.?0+$/, '')).replace('.', '٫') + ' لتر', 'مية في اليوم')}${N.loss ? box('📅', AD(N.wk[0]) + '–' + AD(N.wk[1]) + ' أسبوع', 'عشان توصل لهدفك') : box('📅', dir === 'bulk' ? '٣–٦ شهور' : '٨–١٢ أسبوع', 'لتغيير واضح')}</div>` : `<p class="bdpask">📏 الكميات هنا بحجم إيدك. لو كتبت وزنك وطولك وسنك في الموقع، الخطة هتطلع بالجرامات والسعرات المظبوطة ليك.</p>`}
  <h3 class="bdph"><span>🍽️</span>النظام الغذائي</h3>
  <p class="note bdpnote">${M ? 'الكميات بعد الطبخ. بدّل بين الأيام التلاتة طول الأسبوع، وممكن تبدّل وجبة بوجبة من نفس النوع في يوم تاني.' : 'بدّل بين الأيام التلاتة طول الأسبوع، وممكن تبدّل وجبة بوجبة من نفس النوع في يوم تاني.'}</p>
  ${mealDays(M).join('')}
  <div class="bdpbox"><h4>✅ قواعد أكلك</h4><ul>${food.map(x => `<li>${x}</li>`).join('')}<li>اشرب مية قبل كل وجبة، وقلّل السكر والعصاير والمشروبات الغازية.</li><li>البدائل: الفراخ ↔ السمك ↔ اللحمة قليلة الدهن، والرز ↔ البطاطس ↔ البرغل ↔ البطاطا، بنفس الوزن تقريبًا.</li></ul></div>
  <h3 class="bdph"><span>🏋️</span>النظام التدريبي: ${AD(S.days)} أيام في الأسبوع ${place}</h3>
  <p class="note bdpnote">اضغط على صورة أي تمرين أو اسمه يفتحلك فيديو الأداء الصحيح على يوتيوب. ارتاح ٦٠–٩٠ ثانية بين المجموعات، وزوّد الوزن أو العدات شوية كل أسبوع.</p>
  <div class="bdpweek">${DAYN.map((n, i) => { const j = wk.indexOf(i); return `<span class="${j >= 0 ? 'on' : ''}"><b>${n}</b><small>${j >= 0 ? 'تمرين ' + AD(j + 1) : 'راحة'}</small></span>`; }).join('')}</div>
  ${ses.map(([t, xs], i) => `<div class="bdpses"><h4><span>${AD(i + 1)}</span>${t}<small>${DAYN[wk[i]] || ''}</small></h4><div class="bdpxs">${xs.map(k => { const e = E[k]; if (!e) return ''; return `<a class="bdpx" href="${ytOf(k)}" target="_blank" rel="noopener"><i><img src="${img(k)}" alt="" width="320" height="200">${areaSet.has(k) ? '<u>🎯 لمنطقتك</u>' : ''}</i><b>${e.n}</b><small>${reps(k)}</small><span class="bdpyt"><img src="${YTI}" alt="" width="22" height="16"><b>شوف الفيديو</b></span></a>`; }).join('')}</div></div>`).join('')}
  <div class="bdpbox"><h4>🏃 الكارديو والحركة</h4><ul>${cardio.map(x => `<li>${x}</li>`).join('')}</ul></div>
  <div class="bdpbox"><h4>📈 هتلاحظ إيه؟</h4><ul><li><b>أول ٢–٤ أسابيع:</b> طاقة وقوة أحسن، والتمارين أسهل.</li><li><b>٤–٨ أسابيع:</b> مقاس الوسط والهدوم بيبدأ يتغير.</li><li><b>٨–١٢ أسبوع:</b> فرق واضح في الصور والمراية.</li><li>قيس وسطك وصوّر نفسك كل أسبوعين، لأن الميزان لوحده ممكن يضحك عليك لما العضل يزيد والدهون تنزل.</li></ul></div>
  <p class="bdpwarn">⚠️ الخطة دي للتوعية والبداية، ومش بديل عن الكشف الطبي. لو عندك مرض مزمن، أو إصابة، أو حامل، أو بتاخد أدوية، اسأل دكتورك قبل ما تبدأ.</p>
  <div class="trsig"><img src="assets/brand/dr-avatar.webp" alt="د. محمد الصحاف" width="96" height="96"><div class="trsn"><small>أعدّ الخطة على أسس علمية</small><b>د. محمد الصحاف</b><span>صيدلي BCPS · ماجستير تغذية علاجية</span><span>مدرب معتمد NASM · معتمد SCOPE</span></div><div class="trsg"><img src="/assets/brand/signature.webp?v=1" alt="توقيع د. محمد الصحاف" width="220" height="63" draggable="false"><small>NutFit · ${today}</small></div></div>`;
  try { if (window.NFI18N && NFI18N.apply) NFI18N.apply(el); } catch (e) {}
  return el;
}
let PD = null;
function plan() {
  const dir = direction(), N = numbers(dir), ses = sessions(dir), areaSet = new Set(S.areas.flatMap(a => (AREAX[a] ? AREAX[a][0] : []).filter(ok).slice(0, 2)));
  const cur = CUR[S.cur], tg = TGT[S.tgt];
  const cardio = dir === 'bulk' ? ['٢ × ٢٠–٣٠ دقيقة كارديو خفيف في الأسبوع (مشي سريع أو عجلة) لصحة القلب.', 'ماتزوّدش الكارديو عشان ما يسحبش من السعرات اللي محتاجها للعضل.']
    : ['١٥٠–٣٠٠ دقيقة كارديو معتدل في الأسبوع، يعني ٣٠–٤٥ دقيقة مشي سريع أو عجلة أو سباحة ٤–٥ أيام.', 'لو وقتك ضيق: تمرين متقطع عالي الشدة (HIIT) مرتين في الأسبوع بيدي نتيجة قريبة في وقت أقل.', 'حركتك اليومية مهمة: هدفك ٧٠٠٠–١٠٠٠٠ خطوة في اليوم.'];
  const belly = S.areas.includes('belly') || S.areas.includes('flanks') || S.areas.includes('hips');
  const food = [];
  if (dir === 'cut') food.push('عجز السعرات هو اللي بيحرق الدهون: كُل أقل من احتياجك بشوية، من غير حرمان أو أنظمة قاسية.');
  if (dir === 'bulk') food.push('كُل أكتر من احتياجك بشوية (٥–١٠٪)، وزوّد الكارب حوالين التمرين، ووزنك المفروض يزيد ربع لنص كيلو في الأسبوع.');
  if (dir === 'recomp') food.push('كُل قريب من احتياجك أو أقل شوية، والبروتين العالي مع تمرين المقاومة هما سر إعادة التشكيل.');
  food.push('نص الطبق خضار، وربعه بروتين (فراخ، سمك، بيض، لحمة قليلة الدهن، بقوليات)، وربعه نشويات كاملة.');
  food.push('خلّي البروتين في كل وجبة، ده بيحافظ على عضلك ويشبّعك.');
  if (belly) food.push('للبطن والوسط بالذات: بطّل العصاير والمشروبات المسكّرة، وقلّل الأكل المصنّع والحلويات، وزوّد الألياف (خضار، شوفان، بقوليات).');
  if (belly) food.push('النوم ٧–٩ ساعات وتقليل التوتر بيأثروا على دهون البطن والشهية.');
  if (S.areas.includes('neck')) food.push('للرقبة والوش: قلّل الملح والأكل المصنّع عشان احتباس المية، والدهون نفسها بتنزل مع الوزن كله.');
  if (S.areas.includes('chest') && S.sex === 'm' && S.cur >= 2) food.push('لو الصدر عنده بروز جامد أو حاسس بكتلة تحت الحلمة، ممكن يكون تثدي (نسيج غدي) مش دهون، وده محتاج كشف عند دكتور.');
  if (S.sex === 'f' && (S.areas.includes('hips') || S.areas.includes('thighs') || S.areas.includes('glutes'))) food.push('الأرداف والفخاد عند الستات غالبًا آخر مكان الدهون بتنزل منه، وده طبيعي وراثيًا. الصبر والاستمرار هيوصّلوك، وتمارين المقاومة بتحسّن الشكل من بدري.');
  const nums = N ? `<div class="bdnums">
    <div><span>🔥</span><b>${AD(N.kcal)}</b><small>سعرة في اليوم تقريبًا</small></div>
    <div><span>🥩</span><b>${AD(N.p[0])}–${AD(N.p[1])} جم</b><small>بروتين في اليوم</small></div>
    ${N.loss ? `<div><span>⚖️</span><b>${AD(N.loss)} كجم</b><small>دهون تقريبًا عشان توصل لهدفك</small></div><div><span>📅</span><b>${AD(N.wk[0])}–${AD(N.wk[1])} أسبوع</b><small>بمعدل آمن ٠٫٥–١٪ من وزنك في الأسبوع</small></div>` : `<div><span>📅</span><b>${dir === 'bulk' ? '٣–٦ شهور' : '٨–١٢ أسبوع'}</b><small>لتغيير واضح في الشكل مع الالتزام</small></div>`}
  </div><p class="note">الأرقام تقديرية، محسوبة بمعادلة Mifflin-St Jeor ونسب دهون تقريبية لشكل الجسم. القياس الأدق بجهاز InBody، و<a href="inbody.html">ممكن تحط نتيجتك هنا</a>.</p>`
    : `<div class="bdask"><p>📏 اكتب وزنك وطولك وسنك فوق عشان نحسب لك السعرات والبروتين والمدة المتوقعة.</p><a class="btn ghost sm" href="#bds5">اكتب بياناتك</a></div>`;
  const areaTxt = S.areas.length ? S.areas.map(a => `<li><b>${AREAS[a][0]} ${AREAS[a][1]}:</b> ${AREAX[a][1]}.</li>`).join('') : '';
  $('bdres').innerHTML = `
  <div class="bdsum"><div class="bdpath"><div>${fig(S.cur, { size: 170 })}<small>دلوقتي: ${cur[0]}</small></div><span class="bdarr" aria-hidden="true">←</span><div>${fig(S.tgt, { size: 170, areas: [] })}<small>هدفك: ${tg[0]}</small></div></div>
  <div><span class="eyebrow">خطتك</span><h2>${DIRN[dir][0]}</h2><p>${DIRN[dir][1]}</p>${nums}</div></div>
  <div class="bdwhy"><h3>${WHY[0]}</h3><p>${WHY[1]}</p>${areaTxt ? `<ul>${areaTxt}</ul>` : ''}</div>
  <h3 class="bdh3">🏋️ تمرينك: ${AD(S.days)} أيام في الأسبوع ${S.place === 'gym' ? 'في الجيم' : S.place === 'home_db' ? 'في البيت بدمبلز' : 'في البيت من غير أدوات'}</h3>
  <p class="note">دوس على أي تمرين تشوف طريقته بالصور والفيديو. ارتاح ٦٠–٩٠ ثانية بين المجموعات، وزوّد الوزن أو العدات شوية كل أسبوع.</p>
  <div class="bdses">${ses.map(([t, xs], i) => `<div class="bdday"><h4><span>${AD(i + 1)}</span>${t}</h4><div class="bdxs">${xs.map(k => exCard(k, areaSet.has(k))).join('')}</div></div>`).join('')}</div>
  <h3 class="bdh3">🍽️ نظامك الغذائي</h3>
  <p class="note">${macroTargets(N, dir) ? `${AD(macroTargets(N, dir).kcal)} سعرة: بروتين ${AD(macroTargets(N, dir).p)} جم، كارب ${AD(macroTargets(N, dir).c)} جم، دهون ${AD(macroTargets(N, dir).f)} جم. الكميات بعد الطبخ، وبدّل بين الأيام التلاتة.` : 'الكميات هنا بحجم إيدك. اكتب وزنك وطولك وسنك فوق عشان الخطة تطلع بالجرامات والسعرات المظبوطة ليك.'}</p>
  <div class="bdmeals">${mealDays(macroTargets(N, dir)).join('')}</div>
  <div class="bdgrid2">
    <div class="bdcard"><h3>🏃 الكارديو والحركة</h3><ul>${cardio.map(x => `<li>${x}</li>`).join('')}</ul>${belly && dir !== 'bulk' ? '<p class="bdsci">🔬 مراجعة منهجية لقت إن الكارديو المعتدل والعالي الشدة أقوى نوع تمرين بينزّل الدهون الحشوية اللي حوالين أعضاء البطن.</p>' : ''}<a class="bdlnk" href="hiit.html">⚡ تمارين HIIT جاهزة ←</a></div>
    <div class="bdcard"><h3>🍽️ قواعد أكلك</h3><ul>${food.map(x => `<li>${x}</li>`).join('')}</ul><a class="bdlnk" href="index.html#calc">🧮 احسب سعراتك بالتفصيل ←</a><a class="bdlnk" href="recipes.html">🥗 وصفات صحية ←</a></div>
  </div>
  <div class="bdtl"><h3>📈 هتلاحظ إيه؟</h3><ol><li><b>أول ٢–٤ أسابيع:</b> طاقة وقوة أحسن، والتمارين أسهل.</li><li><b>٤–٨ أسابيع:</b> مقاس الوسط والهدوم بيبدأ يتغير.</li><li><b>٨–١٢ أسبوع:</b> فرق واضح في الصور والمراية.</li></ol><p class="note">قيس وسطك وصوّر نفسك كل أسبوعين، لأن الميزان لوحده ممكن يضحك عليك لما العضل يزيد والدهون تنزل.</p></div>
  <div class="bdact"><button type="button" class="btn" id="bdpdf">⬇ حمّل خطتك PDF</button><button type="button" class="btn share" id="bdshare">📤 شارك نتيجتك</button><a class="btn ghost" href="training.html">💪 برنامج تمرين كامل</a><a class="btn ghost" href="book.html" data-wa="أهلًا د. محمد، عملت خطة «شكّل جسمك» وعايز متابعة: هدفي ${tg[0]}.">💬 متابعة مع د. محمد</a></div>
  <details class="bdrefs"><summary>📚 المصادر العلمية</summary><ol>
   <li><a href="https://doi.org/10.5114/hm.2022.110373" target="_blank" rel="noopener">Ramirez-Campillo R, et al. Spot reduction: systematic review with meta-analysis. Human Movement 2022.</a></li>
   <li><a href="https://doi.org/10.1371/journal.pone.0056415" target="_blank" rel="noopener">Vissers D, et al. The effect of exercise on visceral adipose tissue in overweight adults: systematic review and meta-analysis. PLoS One 2013.</a></li>
   <li><a href="https://pubmed.ncbi.nlm.nih.gov/35383401/" target="_blank" rel="noopener">Armstrong A, et al. Effect of aerobic exercise on waist circumference: systematic review and meta-analysis. Obes Rev 2022.</a></li>
   <li><a href="https://pubmed.ncbi.nlm.nih.gov/34536199/" target="_blank" rel="noopener">Wewege MA, et al. Resistance training and body fat: systematic review and meta-analysis. Sports Med 2022.</a></li>
   <li><a href="https://doi.org/10.1186/s12970-017-0174-y" target="_blank" rel="noopener">Aragon AA, et al. ISSN position stand: diets and body composition. JISSN 2017.</a></li>
   <li><a href="https://www.who.int/publications/i/item/9789240015128" target="_blank" rel="noopener">WHO guidelines on physical activity and sedentary behaviour, 2020.</a></li></ol></details>`;
  $('bdresw').hidden = false;
  PD = null; const mk = () => PD || (PD = pdfDoc(dir, N, ses, areaSet, cardio, food));
  if (window.NFPDF) NFPDF.attach($('bdpdf'), { doc: mk, name: 'خطة-شكل-جسمك' });
  if (window.NFShare) { const M = macroTargets(N, dir); NFShare.attach($('bdshare'), () => ({ kicker: 'خطة «شكّل جسمك»', title: DIRN[dir][0], file: 'body-plan', path: '/body',
    big: M ? AD(M.kcal) : '', bigLabel: M ? 'سعرة في اليوم' : '',
    stats: M ? [['بروتين', AD(M.p) + ' جم'], ['تمرين', AD(S.days) + ' أيام'], ['الأسابيع', N.loss ? AD(N.wk[0]) + '–' + AD(N.wk[1]) : (dir === 'bulk' ? '١٢–٢٤' : '٨–١٢')]] : [['تمرين', AD(S.days) + ' أيام في الأسبوع'], ['نظام أكل', '٣ أيام بالتبادل'], ['فيديوهات', 'لكل تمرين']],
    tip: 'خطة أكل وتمرين على مقاس جسمي، اعمل خطتك إنت كمان', cta: 'اعمل خطتك ببلاش', shareText: 'عملت خطة أكل وتمرين على مقاس جسمي من NutFit 💪 اعمل خطتك ببلاش:' })); }
  setTimeout(() => $('bdresw').scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
  try { if (window.NFJ && NFJ.award) NFJ.award('body'); } catch (e) {}
}
$('bdgo').addEventListener('click', () => { if ($('bdgo').disabled) return; save(); plan(); });

/* ---------- exercise dialog ---------- */
const dlg = $('bdxd');
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ex]'); if (!b) return; const k = b.dataset.ex, x = E[k]; if (!x) return;
  const yt = x.yt || x.v ? 'https://www.youtube.com/watch?v=' + (x.yt || x.v) : 'https://www.youtube.com/results?search_query=' + encodeURIComponent(x.en + ' exercise proper form');
  $('bdxb').innerHTML = (x.yt ? `<img class="bdxi" src="assets/ex/${k}-yt.webp" alt="${x.n}">` : `<div class="bdxf"><figure><img src="assets/ex/${k}-0.webp" alt=""><figcaption>البداية</figcaption></figure><figure><img src="assets/ex/${k}-1.webp" alt=""><figcaption>النهاية</figcaption></figure></div>`) +
    `<h2>${x.n}</h2><p class="bdxen" dir="ltr">${x.en}</p><p class="bdxr">🔁 ${reps(k)}</p><h3>طريقة الأداء</h3><ol>${(x.c || []).map(c => `<li>${c}</li>`).join('')}</ol>${x.x ? `<p class="bdxm"><b>⚠️ الغلط الشائع:</b> ${x.x}</p>` : ''}<a class="btn ghost" href="${yt}" target="_blank" rel="noopener">▶ شوف فيديو الأداء الصحيح</a>`;
  try { dlg.showModal(); } catch (_) { dlg.setAttribute('open', ''); }
});
dlg.querySelector('.bdxx').addEventListener('click', () => { try { dlg.close(); } catch (_) { dlg.removeAttribute('open'); } });
dlg.addEventListener('click', e => { if (e.target === dlg) { try { dlg.close(); } catch (_) { dlg.removeAttribute('open'); } } });

rSex(); rCur(); rTgt(); rArea(); rDet(); unlock();
if (P.get('cur') != null && S.sex) next('bds3');
})();
