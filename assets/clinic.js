/* NutFit — Dr. clinic: client data → targets → 14-day plan → branded PDF (A4) → share. Private page (noindex), gated by ADMIN_KEY. Client data stays on this device only. */
(function () {
'use strict';
const $ = id => document.getElementById(id), C = window.NFCLINIC;
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const fmt = (n, d) => AR((+n).toFixed(d || 0));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = () => { try { return sessionStorage.getItem('nf_adm') || localStorage.getItem('nf_adm') || ''; } catch (e) { return ''; } };
const DR = { name: 'د. محمد الصحاف', title: 'أخصائي تغذية علاجية · صيدلي', board: 'البورد الأمريكي في العلاج الدوائي / الفارماكوثيرابي (BCPS)', site: 'nutfit.pages.dev' };
const CONDS = [['diabetes', 'سكر النوع التاني'], ['prediabetes', 'ما قبل السكر / مقاومة إنسولين'], ['htn', 'ضغط مرتفع'], ['dyslip', 'كوليسترول / دهون عالية'], ['ckd', 'مرض كلى مزمن (من غير غسيل)'], ['fattyliver', 'كبد دهني'], ['gout', 'نقرس / حمض بوليك'], ['pcos', 'تكيس المبايض'], ['hypothyroid', 'خمول الغدة الدرقية'], ['anemia', 'أنيميا نقص الحديد'], ['gerd', 'ارتجاع / حموضة'], ['osteoporosis', 'هشاشة عظام'], ['celiac', 'حساسية القمح (سيلياك)'], ['lactose', 'عدم تحمل اللاكتوز'], ['g6pd', 'أنيميا الفول (G6PD)'], ['hf', 'ضعف عضلة القلب']];
const ACTS = [[1.2, 'خامل (مكتب، من غير رياضة)'], [1.375, 'نشاط خفيف (رياضة ١–٣ أيام)'], [1.55, 'نشاط متوسط (٣–٥ أيام)'], [1.725, 'نشاط عالي (٦–٧ أيام)'], [1.9, 'رياضي / شغل بدني جامد']];
let FOODS = null, last = null, cur = null;

/* ---------- auth ---------- */
async function check() {
  const k = KEY(); if (!k) return show(false);
  try { const r = await fetch('/api/stats?days=1', { headers: { authorization: 'Bearer ' + k }, cache: 'no-store' }); if (r.status === 401) { forget(); $('clerr').textContent = 'كلمة السر غلط.'; return show(false); } if (!r.ok) throw 0; show(true); }
  catch (e) { $('clerr').textContent = 'مشكلة في الاتصال، جرّب تاني.'; show(false); }
}
function forget() { try { sessionStorage.removeItem('nf_adm'); localStorage.removeItem('nf_adm'); } catch (e) { } }
function show(ok) { $('cllogin').hidden = ok; $('clapp').hidden = !ok; if (ok) init(); }
$('clf').addEventListener('submit', e => { e.preventDefault(); const v = $('clk').value.trim(); if (!v) return; try { sessionStorage.setItem('nf_adm', v); if ($('clrem').checked) localStorage.setItem('nf_adm', v); } catch (_) { } $('clk').value = ''; $('clerr').textContent = ''; check(); });
$('clout').addEventListener('click', () => { forget(); location.reload(); });

/* ---------- form ---------- */
let inited = false;
function init() {
  if (inited) return; inited = true;
  $('fcond').innerHTML = CONDS.map(([k, t]) => `<label class="chk"><input type="checkbox" name="cond" value="${k}"> ${t}</label>`).join('');
  $('falg').innerHTML = Object.entries(C.ALG).map(([k, t]) => `<label class="chk"><input type="checkbox" name="alg" value="${k}"> ${t}</label>`).join('');
  $('fact').innerHTML = ACTS.map(([v, t]) => `<option value="${v}"${v === 1.375 ? ' selected' : ''}>${t}</option>`).join('');
  const d = new Date(); $('fstart').value = d.toISOString().slice(0, 10);
  ['fsex', 'fage'].forEach(id => $(id).addEventListener('input', vis)); $('fcond').addEventListener('change', spRender); vis(); listClients(); spRender();
}
function vis() {
  const f = $('fsex').value === 'f', a = +$('fage').value || 0;
  $('wpreg').hidden = !(f && a >= 14 && a <= 50); if ($('wpreg').hidden) $('fpreg').value = '';
  $('wkid').hidden = !(a > 0 && a < 18); $('wib').hidden = a > 0 && a < 18;
}
function read() {
  const v = id => $(id).value.trim(), num = id => { const x = parseFloat(String($(id).value).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(',', '.')); return isFinite(x) ? x : null; };
  const c = { name: v('fname') || 'العميل', phone: v('fphone'), sex: $('fsex').value, age: num('fage'), h: num('fh'), w: num('fw'), act: +$('fact').value, goal: $('fgoal').value, meals: $('fmeals').value,
    preg: $('fpreg').value || '', pbf: num('fpbf'), smm: num('fsmm'), vfl: num('fvfl'), tw: num('ftw'), kcalOverride: num('fkcal'),
    cond: [...document.querySelectorAll('input[name=cond]:checked')].map(x => x.value), allergy: [...document.querySelectorAll('input[name=alg]:checked')].map(x => x.value),
    dislike: v('fdis'), notes: v('fnotes'), start: $('fstart').value, supps: SP.map(x => ({ ...x })), seed: cur && cur.seed || 1, kmonths: num('fkm') };
  if (c.age && c.age < 18) { c.act = c.act; c.pbf = c.smm = c.vfl = null; }
  return c;
}
function validate(c) {
  if (!c.age || c.age < 2 || c.age > 100) return 'اكتب سن صحيح (من ٢ سنة لـ ١٠٠).';
  if (!c.h || c.h < 70 || c.h > 230) return 'اكتب الطول بالسنتيمتر (٧٠–٢٣٠).';
  if (!c.w || c.w < 10 || c.w > 300) return 'اكتب الوزن بالكيلو (١٠–٣٠٠).';
  if (c.pbf != null && (c.pbf < 3 || c.pbf > 70)) return 'نسبة الدهون لازم تكون بين ٣٪ و ٧٠٪.';
  if (c.kcalOverride != null && (c.kcalOverride < 800 || c.kcalOverride > 5000)) return 'السعرات اليدوية لازم تكون بين ٨٠٠ و ٥٠٠٠.';
  return '';
}
function kidZ(c) {
  if (!(c.age < 18) || !window.NFKID) return null;
  const days = Math.round((c.age + (c.kmonths || 0) / 12) * 365.25), r = window.NFKID.assess(c.sex === 'f' ? 2 : 1, days, c.w, c.h, 'H');
  return r && !r.error && isFinite(r.zBMI) ? r : null;
}


/* ---------- supplements (doctor picks; default adult doses editable) ---------- */
const SUPP = [
  ['omega3', 'أوميجا ٣ (EPA + DHA)', '١٠٠٠ مجم يوميًا', 'مع الغدا أو العشا'],
  ['vitd', 'فيتامين د٣', '١٠٠٠–٢٠٠٠ وحدة يوميًا', 'مع وجبة فيها دهون'],
  ['mg', 'ماغنسيوم (جلايسينات)', '٢٠٠–٣٥٠ مجم', 'قبل النوم'],
  ['zinc', 'زنك', '١٥–٢٥ مجم', 'مع الأكل'],
  ['iron', 'حديد', 'حسب التحليل', 'على معدة فاضية مع عصير برتقال، وبعيد عن الشاي واللبن بساعتين'],
  ['b12', 'فيتامين ب١٢', '١٠٠٠ ميكروجرام يوميًا', 'الصبح'],
  ['calcium', 'كالسيوم', '٥٠٠ مجم', 'مع الأكل، وبعيد عن الحديد'],
  ['folic', 'حمض الفوليك', '٤٠٠ ميكروجرام يوميًا', 'الصبح'],
  ['prenatal', 'فيتامينات الحمل', 'قرص يوميًا', 'مع الفطار'],
  ['multi', 'ملتي فيتامين', 'قرص يوميًا', 'مع الفطار'],
  ['whey', 'بروتين واي', 'سكوب (٢٥ جم بروتين)', 'بعد التمرين (زيادة على النظام)'],
  ['creatine', 'كرياتين مونوهيدرات', '٣–٥ جم يوميًا', 'أي وقت، مع مية كفاية'],
  ['probiotic', 'بروبيوتيك', 'كبسولة يوميًا', 'مع الأكل'],
  ['psyllium', 'ألياف سيليوم', 'معلقة صغيرة', 'مع كوباية مية كبيرة'],
  ['vitc', 'فيتامين سي', '٢٥٠–٥٠٠ مجم', 'مع الحديد أو مع الأكل']];
let SP = [];
function suppWarn(c) { const w = [], has = k => SP.some(x => x.k === k), cond = new Set(c.cond || []);
  if (cond.has('ckd') && ['mg', 'creatine', 'whey', 'calcium', 'vitc'].some(has)) w.push('مرض الكلى: الماغنسيوم والكرياتين والبروتين والكالسيوم وفيتامين سي بجرعات عالية محتاجين موافقة طبيب الكلى.');
  if (c.age && c.age < 18 && SP.length) w.push('طفل: الجرعات المكتوبة للكبار. عدّلها حسب السن والوزن.');
  if (c.preg && has('vitd') === false && has('prenatal') === false && has('folic') === false) w.push('حمل/رضاعة: غالبًا محتاجة فيتامينات حمل أو فوليك.');
  if (has('iron') && has('calcium')) w.push('الحديد والكالسيوم: لازم يتاخدوا في مواعيد مختلفة.');
  if (has('omega3')) w.push('أوميجا ٣: اسأل لو العميل بياخد مسيلات للدم.');
  if (cond.has('g6pd') && has('vitc')) w.push('أنيميا الفول: فيتامين سي بجرعات عالية ممكن يسبب تكسير دم. خليه بجرعة صغيرة أو شيله.');
  return w; }
function spRender() {
  $('spsel').innerHTML = '<option value="">＋ أضف مكمل…</option>' + SUPP.filter(x => !SP.some(y => y.k === x[0])).map(x => `<option value="${x[0]}">${x[1]}</option>`).join('');
  $('splist').innerHTML = SP.map((x, i) => `<div class="sprow"><b>💊 ${esc(x.n)}</b><label>الجرعة<input data-i="${i}" data-f="dose" value="${esc(x.dose)}" maxlength="60"></label><label>الميعاد<input data-i="${i}" data-f="time" value="${esc(x.time)}" maxlength="90"></label><button type="button" class="btn ghost" data-del="${i}" aria-label="شيل">✕</button></div>`).join('');
  const w = SP.length ? suppWarn(read()) : []; $('spwarn').innerHTML = w.map(x => '⚠️ ' + esc(x)).join('<br>'); $('spwarn').hidden = !w.length; }
$('spsel').addEventListener('change', () => { const x = SUPP.find(y => y[0] === $('spsel').value); if (x) SP.push({ k: x[0], n: x[1], dose: x[2], time: x[3] }); spRender(); });
$('splist').addEventListener('input', e => { const t = e.target; if (t.dataset.i != null) SP[+t.dataset.i][t.dataset.f] = t.value; });
$('splist').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (b) { SP.splice(+b.dataset.del, 1); spRender(); } });

/* ---------- InBody photo ---------- */
function prep(file) { return new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { const s = Math.min(1, 1600 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = im.width * s; cv.height = im.height * s; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u); res(cv.toDataURL('image/jpeg', .85)); }; im.onerror = rej; im.src = u; }); }
$('fibimg').addEventListener('change', async e => {
  const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return; const m = $('fibmsg'); m.textContent = '⏳ بنقرا ورقة InBody…';
  try { const img = await prep(f), ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 45000);
    const r = await fetch('/api/inbody', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ image: img }), signal: ctl.signal }); clearTimeout(t);
    const j = r.ok ? await r.json() : null; if (!j || j.is_inbody === false || !j.fields) { m.textContent = 'مقدرناش نقرا الورقة. اكتب الأرقام بإيدك.'; return; }
    const F = j.fields, put = (id, v) => { if (v != null && v !== '' && isFinite(+v)) { $(id).value = +v; $(id).classList.add('auto'); } };
    put('fage', F.age); put('fh', F.h); put('fw', F.w); put('fpbf', F.pbf || (F.bfm && F.w ? (F.bfm / F.w * 100).toFixed(1) : null)); put('fsmm', F.smm); put('fvfl', F.vfl); if (F.sex) $('fsex').value = F.sex; vis();
    m.textContent = '✅ اتقرت. راجع الأرقام اللي باللون الأخضر قبل ما تكمّل.';
  } catch (_) { m.textContent = 'مقدرناش نقرا الورقة. اكتب الأرقام بإيدك.'; }
});

/* ---------- generate ---------- */
async function foods() { if (FOODS) return FOODS; if (window.FOODS) return (FOODS = window.FOODS); const s = await (await fetch('assets/foods.js')).text(); const i = s.indexOf('const FOODS'), j = s.indexOf('];', i) + 2; FOODS = (new Function(s.slice(i, j).replace('const FOODS=', 'return ').replace('const FOODS =', 'return ')))(); return FOODS; }
$('clgo').addEventListener('click', () => gen(false));
$('clshuffle').addEventListener('click', () => { if (!cur) return; cur.seed = (cur.seed || 1) + 1; gen(true); });
async function gen(keepSeed) {
  const c = read(); if (!keepSeed) c.seed = cur && cur.name === c.name && cur.seed ? cur.seed : 1; else c.seed = cur.seed;
  const err = validate(c); $('clmsg').textContent = err; if (err) { $('clmsg').scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
  const kz = kidZ(c); if (kz) c.kz = Math.round(kz.zBMI * 100) / 100;
  const tg = C.targets(c); if (tg.error === 'under2') { $('clmsg').textContent = 'الأداة دي من سن سنتين وطالع. تحت سنتين التغذية بتتبع الرضاعة وإدخال الأكل التدريجي مع دكتور الأطفال.'; return; }
  const pl = C.plan(c, tg, await foods(), 14); cur = c; last = { c, tg, pl, kz }; ready = null; building = null; render(); btnState('busy'); setTimeout(prebuild, 400); $('clres').hidden = false; $('clres').scrollIntoView({ behavior: 'smooth' });
}
function dateOf(i) { const s = last.c.start ? new Date(last.c.start + 'T12:00:00') : new Date(); s.setDate(s.getDate() + i); return s; }
const DAYN = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];
function dayLabel(i) { const d = dateOf(i); return `اليوم ${AR(i + 1)} · ${DAYN[d.getDay()]} ${AR(d.getDate())}/${AR(d.getMonth() + 1)}`; }
function itemTxt(it) { const m = it.m ? ` <span class="cm">(${AR(esc(it.m))})</span>` : ''; return `${esc(it.n.replace(' / عربي', ''))} <b>${AR(Math.round(it.g))} جم</b>${m}`; }
function goalTxt(c, tg) { if (tg.child) return tg.overweight ? 'نمو صحي مع تثبيت الوزن' : (c.goal === 'gain' || (last.kz && last.kz.zBMI < -2)) ? 'زيادة وزن صحية' : 'نمو صحي'; if (c.preg) return c.preg === 'lact' ? 'تغذية الرضاعة' : 'تغذية الحمل'; return { lose: 'خسارة دهون', keep: 'تثبيت الوزن', gain: 'زيادة عضل ووزن' }[c.goal] || ''; }
function summaryHTML() {
  const { c, tg, pl, kz } = last, cell = (t, v, s) => `<div class="ct"><small>${t}</small><b>${v}</b>${s ? `<i>${s}</i>` : ''}</div>`;
  const pP = Math.round(tg.p * 4 / tg.kcal * 100), pC = Math.round(tg.c * 4 / tg.kcal * 100), pF = Math.round(tg.f * 9 / tg.kcal * 100);
  let h = `<div class="ctg">${cell('السعرات اليومية', fmt(tg.kcal), 'سعر')}${cell('بروتين', fmt(tg.p) + ' جم', AR(pP) + '٪')}${cell('كربوهيدرات', fmt(tg.c) + ' جم', AR(pC) + '٪')}${cell('دهون', fmt(tg.f) + ' جم', AR(pF) + '٪')}${cell('ألياف', fmt(tg.fiber) + ' جم', '')}${tg.water ? cell('مية', fmt(tg.water / 1000, 1) + ' لتر', 'تقريبًا') : ''}</div>`;
  const rows = [['الهدف', goalTxt(c, tg)], ['طريقة الحساب', tg.method]];
  if (kz) rows.push(['مؤشر كتلة الجسم للسن (WHO)', `z = ${AR(kz.zBMI.toFixed(2))} · طول للسن z = ${AR(kz.zHFA.toFixed(2))}`]);
  else rows.push(['مؤشر كتلة الجسم', fmt(tg.bmi, 1)]);
  if (!tg.child && tg.tw) rows.push(['الوزن المستهدف', `${fmt(tg.tw, 1)} كجم <small>(${AR(esc(tg.twMethod || ''))})</small>${tg.weeks ? ` · حوالي ${AR(tg.weeks)} أسبوع` : ''}`]);
  if (tg.sodium) rows.push(['الصوديوم', tg.sodium]); if (tg.satfat) rows.push(['الدهون المشبعة', tg.satfat]);
  if (pl.mealsUsed !== c.meals) rows.push(['عدد الوجبات', `اتزود لـ ${AR(pl.mealsUsed)} وجبات عشان السعرات عالية`]);
  h += `<table class="ctab">${rows.map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td></tr>`).join('')}</table>`;
  return h;
}
function render() {
  const { c, tg, pl } = last, warn = [...(tg.warn || []), ...(pl.warn || [])];
  $('clsum').innerHTML = `<h2>📋 ${esc(c.name)}</h2>` + summaryHTML() + (warn.length ? `<div class="cwarn">${warn.map(w => '⚠️ ' + AR(esc(w))).join('<br>')}</div>` : '') + (tg.notes.length ? `<div class="cnote">${tg.notes.map(n => '• ' + AR(esc(n))).join('<br>')}</div>` : '') + (pl.dropped && pl.dropped.length ? `<p class="note">وجبات اتشالت عشان الحساسية/الحالة: ${AR(pl.dropped.length)}</p>` : '');
  $('cldays').innerHTML = pl.days.map((d, i) => `<details class="cday"${i === 0 ? ' open' : ''}><summary><b>${dayLabel(i)}</b><span>${fmt(d.tot[0])} سعر · ${fmt(d.tot[1])} جم بروتين</span></summary>${d.meals.map(m => `<div class="cmeal"><h4>${C.SLOT[m.slot]} <small>${esc(m.name)}</small></h4><ul>${m.items.map(it => `<li>${itemTxt(it)}</li>`).join('')}</ul></div>`).join('')}</details>`).join('');
}

/* ---------- save clients (this device only) ---------- */
const LS = 'nf_clinic', getL = () => { try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch (e) { return []; } };
function listClients() { const L = getL(); $('clsaved').innerHTML = '<option value="">— العملاء المحفوظين (' + AR(L.length) + ') —</option>' + L.map((x, i) => `<option value="${i}">${esc(x.c.name)} · ${AR(new Date(x.t).toLocaleDateString('en-GB'))}</option>`).join(''); $('cldel').hidden = !L.length; }
$('clsave').addEventListener('click', () => { if (!last) return; const L = getL().filter(x => x.c.name !== last.c.name || x.c.phone !== last.c.phone); L.unshift({ t: Date.now(), c: last.c }); try { localStorage.setItem(LS, JSON.stringify(L.slice(0, 200))); toast('✅ اتحفظ على الجهاز ده'); } catch (e) { toast('مساحة الجهاز مليانة'); } listClients(); });
$('clsaved').addEventListener('change', () => { const x = getL()[+$('clsaved').value]; if (!x) return; fill(x.c); cur = x.c; gen(true); });
$('cldel').addEventListener('click', () => { const i = $('clsaved').value; if (i === '') { toast('اختار العميل الأول'); return; } const L = getL(); L.splice(+i, 1); localStorage.setItem(LS, JSON.stringify(L)); listClients(); toast('اتمسح'); });
$('clnew').addEventListener('click', () => { $('clform').reset(); document.querySelectorAll('#clform .auto').forEach(x => x.classList.remove('auto')); cur = null; last = null; SP = []; spRender(); $('clres').hidden = true; init(); $('fstart').value = new Date().toISOString().slice(0, 10); vis(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
function fill(c) {
  const set = (id, v) => { $(id).value = v == null ? '' : v; };
  set('fname', c.name); set('fphone', c.phone); set('fsex', c.sex); set('fage', c.age); set('fkm', c.kmonths); set('fh', c.h); set('fw', c.w); set('fact', c.act); set('fgoal', c.goal); set('fmeals', c.meals); set('fpbf', c.pbf); set('fsmm', c.smm); set('fvfl', c.vfl); set('ftw', c.tw); set('fkcal', c.kcalOverride); set('fdis', c.dislike); set('fnotes', c.notes); set('fstart', c.start); vis(); set('fpreg', c.preg);
  SP = (c.supps || []).map(x => ({ ...x })); spRender();
  document.querySelectorAll('input[name=cond]').forEach(x => x.checked = (c.cond || []).includes(x.value)); document.querySelectorAll('input[name=alg]').forEach(x => x.checked = (c.allergy || []).includes(x.value));
}
function toast(t) { const el = $('cltoast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 2600); }

/* ---------- PDF ---------- */
function load(src) { return new Promise((res, rej) => { if (document.querySelector(`script[src="${src}"]`)) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
function imgData(src, round) { return new Promise(res => { const im = new Image(); im.onload = () => { const s = Math.min(im.width, im.height), cv = document.createElement('canvas'), z = round ? 240 : Math.min(900, im.width); cv.width = z; cv.height = round ? z : Math.round(im.height * z / im.width); const x = cv.getContext('2d'); if (round) { x.beginPath(); x.arc(z / 2, z / 2, z / 2, 0, Math.PI * 2); x.clip(); x.drawImage(im, (im.width - s) / 2, (im.height - s) / 2 * 0.4, s, s, 0, 0, z, z); } else x.drawImage(im, 0, 0, cv.width, cv.height); res(cv.toDataURL('image/png')); }; im.onerror = () => res(''); im.src = src; }); }
function head(logo, av) {
  return `<header class="ph"><div class="phdr"><img src="${av}" class="phav" alt=""><div><b>${DR.name}</b><small>${DR.title}</small><small>${DR.board}</small></div></div><img src="${logo}" class="phlogo" alt=""></header>`;
}
function foot(i, n) { return `<footer class="pf"><span>${DR.site}</span><span>صفحة ${AR(i)} من ${AR(n)}</span></footer>`; }

const SVG = (d, extra) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><circle cx="24" cy="24" r="24" fill="#259D4E"/><g fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${d}</g>${extra || ''}</svg>`);
const ICON = {
  water: SVG('<path d="M24 11c5 7 9 11.5 9 16.5a9 9 0 0 1-18 0C15 22.5 19 18 24 11z"/><path d="M20 28.5a4 4 0 0 0 4 4"/>'),
  run: SVG('<circle cx="28" cy="12.5" r="2.6" fill="#fff"/><path d="M19 20l6-3 4 4 4 2"/><path d="M25 17l-3 8 5 4-1 8"/><path d="M22 25l-4 6h-5"/>'),
  sleep: SVG('<path d="M31 29.5A10 10 0 0 1 19.5 15a10 10 0 1 0 11.5 14.5z"/><path d="M28 13h5l-5 5h5"/>'),
  scale: SVG('<rect x="13" y="14" width="22" height="20" rx="4"/><path d="M19 21a5 5 0 0 1 10 0"/><path d="M24 21l2-2.5"/>'),
  pan: SVG('<circle cx="21" cy="25" r="8"/><path d="M29 25h9"/><path d="M18 17c0-2 2-2 2-4M23 17c0-2 2-2 2-4"/>'),
  plate: SVG('<circle cx="24" cy="25" r="9"/><path d="M24 16v18M15 25h18"/><path d="M12 14v8M36 14v20"/>'),
  alert: SVG('<path d="M24 13l11 20H13z"/><path d="M24 21v5"/><circle cx="24" cy="29.5" r="1.2" fill="#fff"/>'),
  pill: SVG('<rect x="12" y="19" width="24" height="10" rx="5" transform="rotate(-35 24 24)"/><path d="M21 17l6 13"/>'),
  swap: SVG('<path d="M14 19h18l-4-4M34 29H16l4 4"/>'),
  phone: SVG('<path d="M17 13h4l2 6-3 2a12 12 0 0 0 7 7l2-3 6 2v4a3 3 0 0 1-3 3A20 20 0 0 1 14 16a3 3 0 0 1 3-3z"/>') };
let ICONPNG = null;
async function rasterIcons() { if (ICONPNG) return; const out = {};
  await Promise.all(Object.entries(ICON).map(([k, u]) => new Promise(res => { const im = new Image(); im.onload = () => { const cv = document.createElement('canvas'); cv.width = cv.height = 144; cv.getContext('2d').drawImage(im, 0, 0, 144, 144); try { out[k] = cv.toDataURL('image/png'); } catch (_) { out[k] = u; } res(); }; im.onerror = () => { out[k] = u; res(); }; im.src = u; })));
  ICONPNG = out; }
const IC = k => (ICONPNG && ICONPNG[k]) || ICON[k];
const tipCard = (ic, t, d) => `<div class="ptip"><img src="${IC(ic)}" alt=""><div><b>${t}</b><p>${d}</p></div></div>`;
function short(n) { return n.replace(' / عربي', '').replace('سلطة خضراء بدون زيت', 'سلطة خضرا').replace(/ (مطبوخ|مطبوخة)$/, ''); }
function itemC(it) { const g = AR(Math.round(it.g)), m = it.m && it.role !== 'V' ? ` <i>(${AR(esc(it.m))})</i>` : ''; return `<span class="pdi">${esc(short(it.n))} <b>${g} جم</b></span>${m}`; }
function pagesHTML(logo, av) {
  const { c, tg, pl } = last, dd = pl.days;
  const info = [['الاسم', esc(c.name)], ['السن', c.age < 18 ? `${AR(c.age)} سنة${c.kmonths ? ' و' + AR(c.kmonths) + ' شهور' : ''}` : AR(c.age) + ' سنة'], ['الطول', AR(c.h) + ' سم'], ['الوزن', fmt(c.w, 1) + ' كجم']];
  if (c.pbf) info.push(['نسبة الدهون', fmt(c.pbf, 1) + '٪']); if (c.smm) info.push(['كتلة العضلات', fmt(c.smm, 1) + ' كجم']);
  if (c.preg) info.push(['الحالة', c.preg === 'lact' ? 'رضاعة' : 'حمل - الثلث ' + { t1: 'الأول', t2: 'التاني', t3: 'التالت' }[c.preg]]);
  const condN = (c.cond || []).map(k => (CONDS.find(x => x[0] === k) || [])[1]).filter(Boolean), alg = (c.allergy || []).map(k => C.ALG[k]);
  const adv = (c.cond || []).map(k => C.COND[k]).filter(Boolean);
  // page 1: client + targets + condition advice + doctor notes
  let p1 = `<h1 class="ptitle">النظام الغذائي لمدة أسبوعين</h1><p class="psub">من ${AR(dateOf(0).toLocaleDateString('en-GB'))} لحد ${AR(dateOf(13).toLocaleDateString('en-GB'))}</p>
  <div class="pinfo">${info.map(r => `<div><small>${r[0]}</small><b>${r[1]}</b></div>`).join('')}</div>
  ${condN.length ? `<p class="pline"><b>الحالة الصحية:</b> ${condN.join('، ')}</p>` : ''}${alg.length ? `<p class="pline"><b>حساسية (اتشالت من النظام):</b> ${alg.join('، ')}</p>` : ''}${c.dislike ? `<p class="pline"><b>أكلات مش بيحبها (اتشالت):</b> ${esc(c.dislike)}</p>` : ''}
  <h2 class="psec">الاحتياج اليومي</h2>${summaryHTML()}`;
  if (adv.length) p1 += `<h2 class="psec">تعليمات خاصة بحالتك</h2><ul class="padv">${adv.map(a => `<li><b>${esc(a[0])}:</b> ${esc(a[1]).replace(/&lt;(\/?)b&gt;/g, '<$1b>')}</li>`).join('')}</ul>`;
  if (c.notes) p1 += `<h2 class="psec">ملاحظات الدكتور</h2><p class="pnote">${esc(c.notes).replace(/\n/g, '<br>')}</p>`;
  // pages 2–3: one week per page, each day a compact row
  const week = w => { const ds = dd.slice(w * 7, w * 7 + 7); return `<h2 class="psec pwk">الأسبوع ${w ? 'التاني' : 'الأول'} <small>· الكميات بالجرام بعد الطبخ</small></h2><div class="pweek">${ds.map((d, k) => { const i = w * 7 + k, dt = dateOf(i);
    return `<div class="pdr"><div class="pdl"><b>اليوم ${AR(i + 1)}</b><small>${DAYN[dt.getDay()]} ${AR(dt.getDate())}/${AR(dt.getMonth() + 1)}</small><i>${fmt(d.tot[0])} سعر</i></div><div class="pdm m${d.meals.length}">${d.meals.map(m => `<div><h5>${C.SLOT[m.slot]}</h5><p>${m.items.map(itemC).join(' · ')}</p></div>`).join('')}</div></div>`; }).join('')}</div>`; };
  const sp = c.supps || [];
  const p4 = (sp.length ? `<h2 class="psec"><img class="psico" src="${IC('pill')}" alt="">المكملات الغذائية اللي رشّحها الدكتور</h2><table class="psup"><tr><th>المكمل</th><th>الجرعة</th><th>الميعاد</th></tr>${sp.map(x => `<tr><td><b>${esc(x.n)}</b></td><td>${esc(x.dose)}</td><td>${esc(x.time)}</td></tr>`).join('')}</table><p class="note">المكملات بتكمّل الأكل ومابتعوضوش. خدها بالجرعة دي بس، وبلّغ الدكتور لو بتاخد أدوية تانية.</p>` : '') + `
  <h2 class="psec"><img class="psico" src="${IC('swap')}" alt="">بدائل مسموحة (بنفس الكمية تقريبًا)</h2><table class="ctab psubs">
  <tr><th>🍞 رغيف بلدي صغير (٩٠ جم)</th><td>٦ معالق أرز مطبوخ · ٢ بطاطس مسلوقة متوسطة · ٣ شرايح توست أسمر · ٦ معالق شوفان</td></tr>
  <tr><th>🍗 صدر فراخ ١٠٠ جم</th><td>سمك بلطي ١٢٠ جم · تونة مصفاة علبة صغيرة · لحمة حمرا قليلة الدهن ٩٠ جم · ٣ بيضات (لو مسموح)</td></tr>
  <tr><th>🥛 علبة زبادي</th><td>كوباية لبن خالي الدسم · كوباية لبن رايب · ٤ معالق جبنة قريش</td></tr>
  <tr><th>🍎 حصة فاكهة</th><td>تفاحة متوسطة · برتقالة · موزة صغيرة · كوباية فراولة · ٢ يوسفي · ٣ تمرات (للي مش عنده سكر)</td></tr>
  <tr><th>🫒 معلقة زيت</th><td>١٠ حبات لوز · معلقة طحينة · ربع ثمرة أفوكادو</td></tr></table>
  <p class="note">البدائل دي عامة. لو عندك حساسية أو حالة ممنوع فيها أكلة منهم، متاخدهاش.</p>
  <h2 class="psec">نصايح هتفرق معاك</h2><div class="ptips">
  ${tipCard('water', 'اشرب مية كفاية', tg.water ? `حوالي <b>${fmt(tg.water / 1000, 1)} لتر</b> في اليوم، موزعين على اليوم. قلل العصاير والمشروبات المحلاة.` : 'كمية المية حسب تعليمات الدكتور بالظبط (مهم لحالتك).')}
  ${tipCard('run', tg.child ? 'نشاط كل يوم' : 'اتحرك واتمرن', tg.child ? 'ساعة لعب ونشاط بدني في اليوم، وقلل الشاشات لأقل من ساعتين.' : 'امشي <b>٨–١٠ آلاف خطوة</b>، وتمارين مقاومة <b>٢–٣ مرات</b> في الأسبوع لو حالتك تسمح.')}
  ${tipCard('sleep', 'نام كويس', tg.child ? 'نوم كفاية حسب السن (٩–١٢ ساعة لسن المدرسة) ومواعيد ثابتة.' : 'من <b>٧ لـ ٩ ساعات</b> في الليلة. قلة النوم بتزود الجوع والرغبة في الحلويات.')}
  ${tipCard('scale', 'الكميات بعد الطبخ', 'كل الجرامات مكتوبة للأكل <b>بعد الطبخ</b>. ميزان مطبخ صغير بيفرق جدًا في الدقة.')}
  ${tipCard('pan', 'طريقة الطبخ', 'شوي أو سلق أو فرن أو تسبيك بمعلقة الزيت المكتوبة بس. <b>ممنوع القلي الغزير.</b>')}
  ${tipCard('plate', 'الخضار والسلطة', 'من غير زيت: مفتوحين تقريبًا. ابدأ وجبتك بيهم عشان تشبع أسرع.')}
  ${tipCard('alert', 'لو حسيت بتعب', 'دوخة أو تعب شديد أو هبوط سكر؟ <b>كلّم الدكتور فورًا</b>.')}
  ${tipCard('phone', 'المتابعة', 'سجّل وزنك مرة في الأسبوع على نفس الميزان والصبح، وابعته للدكتور.')}</div>
  <div class="pdisc">⚕️ النظام ده معمول خصيصًا لـ ${esc(c.name)} حسب البيانات اللي اتسجلت في العيادة يوم ${AR(new Date().toLocaleDateString('en-GB'))}. مش مناسب لحد تاني، ومايغنيش عن متابعة الدكتور المعالج والأدوية. القيم الغذائية تقديرية حسب طريقة الطبخ.<br>المراجع: IOM DRI · WHO 2007 · KDOQI 2020 · ADA Standards of Care · ESPEN · AHA/DASH · Dietary Guidelines for Americans 2020–2025.</div>`;
  const P = [p1, week(0), week(1), p4];
  return P.map((b, i) => `<div class="pg${i === 1 || i === 2 ? ' pgw' : ''}">${head(logo, av)}<main class="pb">${b}</main>${foot(i + 1, P.length)}</div>`);
}
function fitPages(box) { // shrink each page's text until it fits A4 (never below 8.5px)
  box.querySelectorAll('.pg').forEach(pg => { const mb = pg.querySelector('.pb'), avail = 1123 - mb.offsetTop - 44; let fs = pg.classList.contains('pgw') ? 17 : 14;
    mb.style.fontSize = fs + 'px'; while (mb.scrollHeight > avail && fs > 8.5) { fs -= 0.25; mb.style.fontSize = fs + 'px'; } });
}
let ready = null;
const wait = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
async function makePDF() {
  if (!last) return null; const key = JSON.stringify(last.c); if (ready && ready.key === key) return ready;
  $('clpmsg').textContent = '⏳ بنجهز الـ PDF…'; let box = null;
  try {
    await wait(Promise.all([load('assets/vendor/pdf/html2canvas.min.js'), load('assets/vendor/pdf/jspdf.umd.min.js')]), 30000);
    if (document.fonts && document.fonts.ready) { try { await wait(document.fonts.ready, 4000); } catch (_) { } }
    const [logo, av] = await Promise.all([imgData('assets/brand/logo-h.webp'), imgData('assets/brand/dr-avatar.webp', true)]);
    await rasterIcons();
    box = document.createElement('div'); box.className = 'pdfroot'; box.innerHTML = pagesHTML(logo, av).join(''); document.body.appendChild(box);
    await Promise.all([...box.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
    fitPages(box);
    const pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true }), pages = box.querySelectorAll('.pg');
    const scale = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1.5));
    for (let i = 0; i < pages.length; i++) {
      $('clpmsg').textContent = `⏳ صفحة ${AR(i + 1)} من ${AR(pages.length)}…`; await new Promise(r => setTimeout(r, 30));
      const cv = await wait(window.html2canvas(pages[i], { scale, backgroundColor: '#ffffff', logging: false, imageTimeout: 8000,
        ignoreElements: el => el.parentNode === document.body && el !== box && el.tagName !== 'HEAD' }), 60000);
      if (i) pdf.addPage(); pdf.addImage(cv.toDataURL('image/jpeg', 0.88), 'JPEG', 0, 0, 210, 297); cv.width = cv.height = 0;
    }
    const fn = `NutFit-${last.c.name.replace(/[^\p{L}\p{N}]+/gu, '-')}-نظام-أسبوعين.pdf`, blob = pdf.output('blob');
    if (!last || JSON.stringify(last.c) !== key) return null; ready = { blob, fn, key }; $('clpmsg').textContent = `✅ الـ PDF جاهز (${AR(pages.length)} صفحات)`; return ready;
  } catch (e) { $('clpmsg').textContent = 'حصلت مشكلة في عمل الـ PDF. اقفل التطبيقات المفتوحة وجرّب تاني.'; console.error(e); return null; }
  finally { if (box) box.remove(); }
}
function download(r) { const a = document.createElement('a'); a.href = URL.createObjectURL(r.blob); a.download = r.fn; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 60000); }
function share(r) {
  const file = new File([r.blob], r.fn, { type: 'application/pdf' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file], title: 'النظام الغذائي' }).catch(e => { if (!e || e.name !== 'AbortError') { download(r); $('clpmsg').textContent = '✅ الملف اتنزّل. افتح واتساب وابعته كمرفق (مستند).'; } }); return; }
  download(r); $('clpmsg').textContent = '✅ الملف اتنزّل. افتح واتساب وابعته كمرفق (مستند).';
}
// The PDF is built automatically right after the plan appears, so one tap shares or opens it instantly
// (phones only allow sharing/opening a file directly from a tap, not after a long wait).
let building = null;
function btnState(st) { const sh = $('clshare'), pd = $('clpdf');
  if (st === 'busy') { sh.disabled = pd.disabled = true; sh.textContent = '⏳ بنجهز الـ PDF…'; pd.textContent = '👁️ اعرض PDF'; }
  else if (st === 'ok') { sh.disabled = pd.disabled = false; sh.textContent = '📤 شارك PDF على واتساب'; pd.textContent = '👁️ اعرض / نزّل PDF'; }
  else { sh.disabled = pd.disabled = false; sh.textContent = '🔁 جرّب تجهيز الـ PDF تاني'; pd.textContent = '👁️ اعرض PDF'; } }
function prebuild() { if (!last) return; const key = JSON.stringify(last.c); if (building && building.key === key) return building.p; btnState('busy');
  const p = makePDF().then(r => { if (!r && building && building.key === key) building = null; if (last && JSON.stringify(last.c) === key) btnState(r ? 'ok' : 'err'); return r; }); building = { key, p }; return p; }
const isReady = () => ready && last && ready.key === JSON.stringify(last.c);
$('clshare').addEventListener('click', () => { if (isReady()) share(ready); else prebuild(); });
$('clpdf').addEventListener('click', () => { if (!isReady()) { prebuild(); return; } const u = URL.createObjectURL(ready.blob);
  const w = window.open(u, '_blank'); if (!w) download(ready); setTimeout(() => URL.revokeObjectURL(u), 120000); });

check();
})();
