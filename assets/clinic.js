/* NutFit — Dr. clinic: client data → targets → 14-day plan → branded PDF (A4) → share. Private page (noindex), gated by ADMIN_KEY. Client data stays on this device only. */
(function () {
'use strict';
const $ = id => document.getElementById(id), C = window.NFCLINIC;
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const fmt = (n, d) => AR((+n).toFixed(d || 0));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = () => { try { return sessionStorage.getItem('nf_adm') || localStorage.getItem('nf_adm') || ''; } catch (e) { return ''; } };
const DR = { name: 'د. محمد الصحاف', title: 'صيدلي BCPS · ماجستير تغذية علاجية', board: 'مدرب معتمد NASM · معتمد SCOPE', site: 'nutfitworld.com' };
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
function show(ok) { $('cllogin').hidden = ok; $('clapp').hidden = !ok; if (ok) { try { if (!localStorage.getItem('nf_own_set')) { localStorage.setItem('nf_own', '1'); localStorage.setItem('nf_own_set', '1'); document.cookie = 'nf_own=1; Max-Age=31536000; Path=/; Secure; SameSite=Lax'; } } catch (_) { } init(); document.dispatchEvent(new Event('nf-clinic-in')); } }
$('clf').addEventListener('submit', e => { e.preventDefault(); const v = $('clk').value.trim(); if (!v) return; try { sessionStorage.setItem('nf_adm', v); if ($('clrem').checked) localStorage.setItem('nf_adm', v); } catch (_) { } $('clk').value = ''; $('clerr').textContent = ''; check(); });
$('clout').addEventListener('click', () => { forget(); location.reload(); });

/* ---------- form ---------- */
let inited = false;
function init() {
  if (inited) return; inited = true;
  $('fcond').innerHTML = CONDS.map(([k, t]) => `<label class="chk"><input type="checkbox" name="cond" value="${k}"> ${t}</label>`).join('');
  $('falg').innerHTML = Object.entries(C.ALG).map(([k, t]) => `<label class="chk"><input type="checkbox" name="alg" value="${k}"> ${t}</label>`).join('');
  $('fact').innerHTML = ACTS.map(([v, t]) => `<option value="${v}"${v === 1.375 ? ' selected' : ''}>${t}</option>`).join('');
  if (window.NFCTR) { $('ftrareas').innerHTML = Object.entries(NFCTR.AREAS).map(([k, t]) => `<label class="chk"><input type="checkbox" name="trarea" value="${k}"> ${t}</label>`).join(''); $('ftrlim').innerHTML = Object.entries(NFCTR.LIMITS).map(([k, t]) => `<label class="chk"><input type="checkbox" name="trlim" value="${k}"> ${t}</label>`).join(''); }
  $('ftron').addEventListener('change', trVis); trVis();
  const pk = () => { const on = $('ftrman').checked; $('ftrpick').hidden = !on; if (on && window.NFCTR) { const sel = [...document.querySelectorAll('input[name=trpick]:checked')].map(x => x.value); $('ftrpick').innerHTML = `<p class="note">اختار من ٣ لـ ١٢ تمرين. لو اخترت ٧ أو أقل هيتكرروا كل يوم تمرين، ولو أكتر هيتقسموا على الأيام.</p>` + NFCTR.pickList({ place: $('ftrplace').value, limits: [] }, sel.length ? sel : (window.__trPick || [])); } };
  $('ftrman').addEventListener('change', pk); $('ftrplace').addEventListener('change', () => { if ($('ftrman').checked) pk(); });
  $('ftrpick').addEventListener('change', e => { const l = e.target.closest('.ctrpk'); if (l) l.classList.toggle('on', e.target.checked); const n = document.querySelectorAll('input[name=trpick]:checked').length; $('clgo').textContent = n ? `✨ اعمل النظام الغذائي + التدريبي (${AR(n)} تمارين)` : '✨ اعمل النظام الغذائي + التدريبي'; });
  window.__trPk = pk;
  const d = new Date(); $('fstart').value = d.toISOString().slice(0, 10); $('fibd').value = todayISO(); $('fibd').max = todayISO();
  ['fsex', 'fage'].forEach(id => $(id).addEventListener('input', vis)); $('fcond').addEventListener('change', spRender); vis(); listClients(); spRender();
}
function trVis() { const on = $('ftron').checked; $('trbox').hidden = !on; $('clgo').textContent = on ? '✨ اعمل النظام الغذائي + التدريبي' : '✨ اعمل النظام الغذائي (أسبوعين)'; }
function trOpts() { return { on: $('ftron').checked && !!window.NFCTR, place: $('ftrplace').value, days: +$('ftrdays').value, level: $('ftrlevel').value, areas: [...document.querySelectorAll('input[name=trarea]:checked')].map(x => x.value), limits: [...document.querySelectorAll('input[name=trlim]:checked')].map(x => x.value), manual: $('ftrman').checked, pick: $('ftrman').checked ? [...document.querySelectorAll('input[name=trpick]:checked')].map(x => x.value) : [] }; }
const trSig = o => [o.place, o.days, o.level, (o.areas || []).join(','), (o.limits || []).join(','), o.manual ? (o.pick || []).join(',') : ''].join('|');
let TRC = null; // doctor's edited sessions {sig, ses}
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
    dislike: v('fdis'), notes: v('fnotes'), start: $('fstart').value, supps: SP.map(x => ({ ...x })), bfm: num('fbfm'), bmr: num('fbmr'), ibh: IBH.map(x => ({ ...x })), seed: cur && cur.seed || 1, kmonths: num('fkm'), nobread: $('fnobread').checked, budget: $('fbudget').checked, tr: trOpts() };
  if (c.tr.on) c.tr.ses = TRC && TRC.sig === trSig(c.tr) ? TRC.ses.map(s => [s[0], s[1].slice()]) : NFCTR.build(c.tr);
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
// [key, name, default adult dose, timing, group, evidence (UI only)]
const SUPP = [
  ['vitd', 'فيتامين د٣ (يومي)', '١٠٠٠–٢٠٠٠ وحدة يوميًا', 'مع وجبة فيها دهون', 'v', 'قوي لو فيه نقص'],
  ['vitd50', 'فيتامين د٣ ٥٠ ألف وحدة (علاجي)', 'كبسولة مرة في الأسبوع × ٨ أسابيع', 'مع وجبة فيها دهون', 'v', 'حسب التحليل'],
  ['vitdk', 'فيتامين د٣ + ك٢', 'قرص يوميًا', 'مع الغدا', 'v', 'متوسط'],
  ['vitdkid', 'فيتامين د نقط للأطفال', '٤٠٠–٦٠٠ وحدة يوميًا', 'الصبح', 'v', 'قوي'],
  ['mg', 'ماغنسيوم جلايسينات', '٢٠٠–٣٥٠ مجم', 'قبل النوم', 'v', 'متوسط'],
  ['mgcit', 'ماغنسيوم سترات', '٢٠٠–٣٥٠ مجم', 'بالليل (بيلين البطن)', 'v', 'متوسط'],
  ['zinc', 'زنك', '١٥–٢٥ مجم', 'مع الأكل', 'v', 'متوسط'],
  ['iron', 'حديد (بيسجليسينات)', 'حسب التحليل', 'على معدة فاضية مع عصير برتقال، وبعيد عن الشاي واللبن بساعتين', 'v', 'قوي لو فيه أنيميا'],
  ['b12', 'فيتامين ب١٢', '١٠٠٠ ميكروجرام يوميًا', 'الصبح', 'v', 'قوي لو فيه نقص أو على ميتفورمين'],
  ['bcomp', 'فيتامين ب المركب', 'قرص يوميًا', 'مع الفطار', 'v', 'متوسط'],
  ['calcium', 'كالسيوم + فيتامين د', '٥٠٠ مجم', 'مع الأكل، وبعيد عن الحديد', 'v', 'متوسط'],
  ['folic', 'حمض الفوليك', '٤٠٠ ميكروجرام يوميًا', 'الصبح', 'p', 'قوي قبل وأثناء الحمل'],
  ['prenatal', 'فيتامينات الحمل', 'قرص يوميًا', 'مع الفطار', 'p', 'قوي'],
  ['dha', 'أوميجا ٣ (DHA) للحامل والمرضع', '٢٠٠–٣٠٠ مجم DHA يوميًا', 'مع الأكل', 'p', 'متوسط'],
  ['multi', 'ملتي فيتامين', 'قرص يوميًا', 'مع الفطار', 'v', 'مفيد في الرجيم القليل'],
  ['vitc', 'فيتامين سي', '٢٥٠–٥٠٠ مجم', 'مع الحديد أو مع الأكل', 'v', 'متوسط'],
  ['selenium', 'سيلينيوم', '١٠٠–٢٠٠ ميكروجرام', 'مع الأكل', 'v', 'متوسط في هاشيموتو'],
  ['chromium', 'كروميوم بيكولينات', '٢٠٠–٦٠٠ ميكروجرام يوميًا', 'مع الأكل', 'i', 'ضعيف–متوسط'],
  ['berberine', 'بربرين', '٥٠٠ مجم ٢–٣ مرات (أقصى ١٥٠٠ مجم)', 'قبل الأكل بـ ١٥ دقيقة', 'i', 'متوسط–قوي'],
  ['inositol', 'ميو-إينوزيتول + دي-كايرو (٤٠:١)', '٢ جم مرتين يوميًا', 'الصبح وبالليل', 'i', 'متوسط في التكيس'],
  ['ala', 'ألفا ليبويك أسيد', '٦٠٠ مجم يوميًا', 'على معدة فاضية', 'i', 'متوسط'],
  ['cinnamon', 'مستخلص القرفة', '٥٠٠ مجم مرتين', 'مع الأكل', 'i', 'ضعيف'],
  ['nac', 'إن-أسيتيل سيستين (NAC)', '٦٠٠ مجم مرتين', 'مع الأكل', 'i', 'متوسط في التكيس'],
  ['glucomannan', 'جلوكومانان (ألياف الكونجاك)', '١ جم ٣ مرات', 'قبل الأكل بنص ساعة مع كوبايتين مية', 'w', 'ضعيف'],
  ['psyllium', 'ألياف سيليوم', 'معلقة صغيرة', 'قبل الأكل مع كوباية مية كبيرة', 'w', 'متوسط للشبع والكوليسترول'],
  ['greentea', 'مستخلص الشاي الأخضر', 'حتى ٤٠٠ مجم يوميًا', 'مع الأكل (مش على معدة فاضية)', 'w', 'ضعيف'],
  ['cla', 'CLA (حمض اللينوليك المقترن)', '٣ جم يوميًا', 'مع الأكل', 'w', 'ضعيف'],
  ['carnitine', 'إل-كارنيتين', '٢ جم يوميًا', 'مع الأكل', 'w', 'ضعيف'],
  ['omega3', 'أوميجا ٣ (EPA + DHA)', '١٠٠٠ مجم يوميًا', 'مع الغدا أو العشا', 'h', 'متوسط'],
  ['omega3hi', 'أوميجا ٣ جرعة عالية (للدهون الثلاثية)', '٢–٤ جم EPA + DHA يوميًا', 'مقسمة على الأكل', 'h', 'قوي للدهون الثلاثية'],
  ['coq10', 'كو-إنزيم Q10', '١٠٠–٢٠٠ مجم', 'مع وجبة فيها دهون', 'h', 'متوسط مع أدوية الكوليسترول'],
  ['silymarin', 'سيليمارين (حليب الشوك)', '١٤٠ مجم ٣ مرات', 'مع الأكل', 'h', 'ضعيف'],
  ['curcumin', 'كركمين', '٥٠٠ مجم مرتين', 'مع الأكل', 'h', 'متوسط في الكبد الدهني'],
  ['vite', 'فيتامين هـ', '٨٠٠ وحدة يوميًا', 'مع الأكل', 'h', 'للكبد الدهني من غير سكر، بإشراف'],
  ['whey', 'بروتين واي', 'سكوب (٢٥ جم بروتين)', 'بعد التمرين (زيادة على النظام)', 's', 'قوي'],
  ['creatine', 'كرياتين مونوهيدرات', '٣–٥ جم يوميًا', 'أي وقت، مع مية كفاية', 's', 'قوي'],
  ['collagen', 'كولاجين', '١٠ جم يوميًا', 'أي وقت', 's', 'ضعيف–متوسط'],
  ['probiotic', 'بروبيوتيك', 'كبسولة يوميًا', 'مع الأكل', 'g', 'متوسط']];
const SGRP = { v: 'فيتامينات ومعادن', i: 'السكر ومقاومة الإنسولين', w: 'التخسيس والشبع', h: 'الكوليسترول والكبد والقلب', s: 'رياضة وعضل', p: 'حمل ورضاعة', g: 'الهضم' };
let SP = [];
function suppWarn(c) { const w = [], has = k => SP.some(x => x.k === k), any = ks => ks.filter(has), cond = new Set(c.cond || []), nm = ks => ks.map(k => SUPP.find(x => x[0] === k)[1]).join('، ');
  let x;
  if (cond.has('ckd') && (x = any(['mg', 'mgcit', 'creatine', 'whey', 'calcium', 'vitc', 'chromium', 'curcumin', 'collagen'])).length) w.push(`مرض الكلى: ${nm(x)} محتاجين موافقة طبيب الكلى.`);
  if (c.preg && (x = any(['berberine', 'greentea', 'cla', 'carnitine', 'vite', 'curcumin', 'silymarin', 'glucomannan', 'vitd50', 'ala', 'nac'])).length) w.push(`حمل/رضاعة: ${nm(x)} مش آمنين أو مش مدروسين كفاية. الأفضل يتشالوا.`);
  if (c.preg && !any(['prenatal', 'folic']).length) w.push('حمل/رضاعة: غالبًا محتاجة فيتامينات حمل أو فوليك.');
  if ((cond.has('diabetes') || cond.has('prediabetes')) && (x = any(['berberine', 'chromium', 'ala', 'cinnamon', 'inositol'])).length) w.push(`${nm(x)}: ممكن يزودوا تأثير أدوية السكر ويعملوا هبوط. لازم يقيس السكر بانتظام.`);
  if (has('berberine')) w.push('بربرين: بيتداخل مع أدوية كتير (زي سيكلوسبورين ومسيلات الدم وأدوية بتتكسر في الكبد). راجع أدويته. ومش للأطفال.');
  if ((cond.has('fattyliver')) && has('greentea')) w.push('الكبد الدهني: مستخلص الشاي الأخضر ليه حالات نادرة من التهاب الكبد. الأفضل يتشال.');
  if (has('greentea') && !cond.has('fattyliver')) w.push('مستخلص الشاي الأخضر: ممنوع لأي حد عنده مشكلة في الكبد، ومايتاخدش على معدة فاضية.');
  if (has('cla') && (cond.has('diabetes') || cond.has('prediabetes') || cond.has('pcos'))) w.push('CLA: ممكن يزود مقاومة الإنسولين. مش مناسب مع السكر أو التكيس.');
  if ((x = any(['omega3', 'omega3hi', 'curcumin', 'vite', 'greentea'])).length) w.push(`${nm(x)}: اسأل لو العميل بياخد مسيلات للدم (وارفارين، أسبرين، كلوبيدوجريل).`);
  if (has('vite') && cond.has('diabetes')) w.push('فيتامين هـ للكبد الدهني مدروس في غير مرضى السكر. خليه بقرار منك.');
  if (has('vitd50')) w.push('فيتامين د ٥٠ ألف: يتاخد بعد تحليل فيتامين د، ويتعاد التحليل بعد الكورس.');
  if (has('iron') && any(['calcium', 'zinc', 'mg', 'mgcit']).length) w.push('الحديد: لازم يتاخد في ميعاد بعيد عن الكالسيوم والزنك والماغنسيوم.');
  if (has('glucomannan') || has('psyllium')) w.push('الألياف: لازم مع مية كتير، وتتاخد بعيد عن الأدوية بساعة على الأقل.');
  if (cond.has('g6pd') && has('vitc')) w.push('أنيميا الفول: فيتامين سي بجرعات عالية ممكن يسبب تكسير دم. خليه بجرعة صغيرة أو شيله.');
  if (cond.has('hypothyroid') && any(['calcium', 'iron', 'mg', 'mgcit']).length) w.push('الغدة: دوا الغدة يتاخد لوحده الصبح على الريق، وبعده بـ ٤ ساعات الكالسيوم أو الحديد أو الماغنسيوم.');
  if (c.age && c.age < 18 && SP.some(x => x.k !== 'vitdkid')) w.push('طفل: الجرعات المكتوبة للكبار. عدّلها حسب السن والوزن، وابعد عن مكملات التخسيس والسكر.');
  return w; }
function spRender() {
  $('spsel').innerHTML = '<option value="">＋ أضف مكمل…</option>' + Object.entries(SGRP).map(([g, t]) => `<optgroup label="${t}">` + SUPP.filter(x => x[4] === g && !SP.some(y => y.k === x[0])).map(x => `<option value="${x[0]}">${x[1]} · دليل ${x[5]}</option>`).join('') + '</optgroup>').join('');
  $('splist').innerHTML = SP.map((x, i) => `<div class="sprow"><b>💊 ${esc(x.n)}</b><label>الجرعة<input data-i="${i}" data-f="dose" value="${esc(x.dose)}" maxlength="60"></label><label>الميعاد<input data-i="${i}" data-f="time" value="${esc(x.time)}" maxlength="90"></label><button type="button" class="btn ghost" data-del="${i}" aria-label="شيل">✕</button></div>`).join('');
  const w = SP.length ? suppWarn(read()) : []; $('spwarn').innerHTML = w.map(x => '⚠️ ' + esc(x)).join('<br>'); $('spwarn').hidden = !w.length; }
$('spsel').addEventListener('change', () => { const x = SUPP.find(y => y[0] === $('spsel').value); if (x) SP.push({ k: x[0], n: x[1], dose: x[2], time: x[3] }); spRender(); });
$('splist').addEventListener('input', e => { const t = e.target; if (t.dataset.i != null) SP[+t.dataset.i][t.dataset.f] = t.value; });
$('splist').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (b) { SP.splice(+b.dataset.del, 1); spRender(); } });

/* ---------- InBody history per client ---------- */
let IBH = [], ibDirty = false;
const todayISO = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
['fw', 'fpbf', 'fsmm', 'fvfl', 'fbfm', 'fbmr', 'fibd'].forEach(id => document.getElementById(id) && document.getElementById(id).addEventListener('input', () => { ibDirty = true; }));
function ibRender() {
  const box = $('clib'); if (!window.NFIB || !last || last.c.age < 18 || !IBH.length) { box.hidden = true; return; } box.hidden = false;
  $('clibn').textContent = AR(IBH.length); $('clibl').innerHTML = NFIB.historyHTML(IBH, { del: true });
  if (IBH.length >= 2) { const A = IBH[IBH.length - 2], B = IBH[IBH.length - 1]; $('clibrep').innerHTML = NFIB.reportHTML(NFIB.compare(A, B, { sex: last.c.sex, goal: last.c.goal === 'keep' ? '' : last.c.goal }), { doctor: true }); $('clibchart').innerHTML = NFIB.chartSVG(IBH); }
  else { $('clibrep').innerHTML = '<p class="note">ده أول قياس للعميل. في الزيارة الجاية اختار العميل من «العملاء المحفوظين»، ودخّل أرقام InBody الجديدة وتاريخها، والمقارنة هتطلع هنا وفي الـ PDF. وتقدر تضيف قياس قديم من تحت.</p>'; $('clibchart').innerHTML = ''; }
}
$('clibl') && $('clibl').addEventListener('click', e => { const b = e.target.closest('.ibh-del'); if (!b || !confirm('تمسح القياس ده من سجل العميل؟')) return; IBH = IBH.filter(m => m.d !== b.dataset.d); if (last) { last.c.ibh = IBH.map(x => ({ ...x })); autosave(); ready = null; ibRender(); btnState('busy'); setTimeout(prebuild, 300); } });
$('ob_add') && $('ob_add').addEventListener('click', () => { const n = id => { const x = parseFloat(String($(id).value).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(',', '.')); return isFinite(x) && x > 0 ? x : null; };
  const m = { d: $('ob_d').value, w: n('ob_w'), smm: n('ob_smm'), bfm: n('ob_bfm'), pbf: n('ob_pbf'), vfl: n('ob_vfl') };
  if (!m.d || !m.w || (!m.smm && !m.pbf && !m.bfm)) { toast('اكتب التاريخ والوزن والعضل أو الدهون'); return; } if (m.d > todayISO()) { toast('التاريخ لازم يكون قبل النهارده'); return; }
  Object.keys(m).forEach(k => m[k] == null && delete m[k]); IBH = NFIB.upsert(IBH, m); $('clibf').reset(); if (last) { last.c.ibh = IBH.map(x => ({ ...x })); autosave(); ready = null; ibRender(); btnState('busy'); setTimeout(prebuild, 300); } toast('✅ اتضاف للسجل'); });
function autosave() { if (!last) return; try { const L = getL().filter(x => x.c.name !== last.c.name || x.c.phone !== last.c.phone); L.unshift({ t: Date.now(), c: last.c }); localStorage.setItem(LS, JSON.stringify(L.slice(0, 200))); listClients(); } catch (e) { } }

/* ---------- InBody photo ---------- */
function prep(file) { return new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { const s = Math.min(1, 1600 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = im.width * s; cv.height = im.height * s; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(im, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u); res(cv.toDataURL('image/jpeg', .85)); }; im.onerror = rej; im.src = u; }); }
$('fibimg').addEventListener('change', async e => {
  const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return; const m = $('fibmsg'); m.textContent = '⏳ بنقرا ورقة InBody…';
  try { const img = await prep(f), ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 45000);
    const r = await fetch('/api/inbody', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ image: img }), signal: ctl.signal }); clearTimeout(t);
    const j = r.ok ? await r.json() : null; if (!j || j.is_inbody === false || !j.fields) { m.textContent = 'مقدرناش نقرا الورقة. اكتب الأرقام بإيدك.'; return; }
    const F = j.fields, put = (id, v) => { if (v != null && v !== '' && isFinite(+v)) { $(id).value = +v; $(id).classList.add('auto'); } };
    put('fage', F.age); put('fh', F.h); put('fw', F.w); put('fpbf', F.pbf || (F.bfm && F.w ? (F.bfm / F.w * 100).toFixed(1) : null)); put('fsmm', F.smm); put('fvfl', F.vfl); put('fbfm', F.bfm); put('fbmr', F.bmr); ibDirty = true; if (F.sex) $('fsex').value = F.sex; vis();
    m.textContent = '✅ اتقرت. راجع الأرقام اللي باللون الأخضر قبل ما تكمّل.';
  } catch (_) { m.textContent = 'مقدرناش نقرا الورقة. اكتب الأرقام بإيدك.'; }
});

/* ---------- generate ---------- */
async function foods() { if (FOODS) return FOODS; if (window.FOODS) return (FOODS = window.FOODS); const s = await (await fetch('assets/foods.js')).text(); const i = s.indexOf('const FOODS'), j = s.indexOf('];', i) + 2; FOODS = (new Function(s.slice(i, j).replace('const FOODS=', 'return ').replace('const FOODS =', 'return ')))(); return FOODS; }
$('clgo').addEventListener('click', () => gen(false));
$('clshuffle').addEventListener('click', () => { if (!cur) return; cur.seed = (cur.seed || 1) + 1; gen(true); });
async function gen(keepSeed) {
  const c = read(); if (!keepSeed) c.seed = cur && cur.name === c.name && cur.seed ? cur.seed : 1; else c.seed = cur.seed;
  let err = validate(c); if (!err && c.tr && c.tr.on && c.tr.manual && (c.tr.pick || []).length < 2) err = 'علّم على تمرينين على الأقل من قايمة التمارين (أو شيل علامة «هختار التمارين بنفسي»).';
  $('clmsg').textContent = err; if (err) { $('clmsg').scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
  if (ibDirty && !(c.age < 18) && (c.smm || c.pbf || c.bfm)) { const m = { d: $('fibd').value || todayISO(), w: c.w }; ['smm', 'bfm', 'pbf', 'vfl', 'bmr'].forEach(k => { if (c[k]) m[k] = c[k]; }); IBH = NFIB.upsert(IBH, m); c.ibh = IBH.map(x => ({ ...x })); ibDirty = false; }
  const kz = kidZ(c); if (kz) c.kz = Math.round(kz.zBMI * 100) / 100;
  const tg = C.targets(c); if (tg.error === 'under2') { $('clmsg').textContent = 'الأداة دي من سن سنتين وطالع. تحت سنتين التغذية بتتبع الرضاعة وإدخال الأكل التدريجي مع دكتور الأطفال.'; return; }
  const pl = C.plan(c, tg, await foods(), 14); cur = c; last = { c, tg, pl, kz }; ready = null; building = null; render(); ibRender(); autosave(); btnState('busy'); setTimeout(prebuild, 400); $('clres').hidden = false; $('clres').scrollIntoView({ behavior: 'smooth' });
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
  trRender();
  $('clshop').innerHTML = `<details class="cday"><summary><b>🛒 قائمة المشتريات (أسبوعين)</b><span>كميات تقريبية قبل الطبخ</span></summary>${shopHTML('shgrid')}</details>`;
  $('cldays').innerHTML = pl.days.map((d, i) => `<details class="cday"${i === 0 ? ' open' : ''}><summary><b>${dayLabel(i)}</b><span>${fmt(d.tot[0])} سعر · ${fmt(d.tot[1])} جم بروتين</span></summary>${d.meals.map(m => `<div class="cmeal"><h4>${C.SLOT[m.slot]} <small>${esc(m.name)}</small></h4><ul>${m.items.map(it => `<li>${itemTxt(it)}</li>`).join('')}</ul></div>`).join('')}</details>`).join('');
}


function trRender() { const box = $('cltr'), t = last && last.c.tr; if (!t || !t.on || !window.NFCTR) { box.hidden = true; box.innerHTML = ''; return; } box.hidden = false; box.innerHTML = NFCTR.editor(t, t.ses, last.c.goal); }
function trChanged() { const t = last.c.tr; TRC = { sig: trSig(t), ses: t.ses.map(s => [s[0], s[1].slice()]) }; ready = null; building = null; trRender(); autosave(); btnState('busy'); clearTimeout(trChanged.t); trChanged.t = setTimeout(prebuild, 700); }
$('cltr').addEventListener('change', e => { if (!last) return; const t = last.c.tr, s = e.target; if (s.tagName === 'SELECT') { t.ses[+s.dataset.s][1][+s.dataset.x] = s.value; trChanged(); } });
$('cltr').addEventListener('input', e => { if (!last || !e.target.classList.contains('ctrt')) return; const t = last.c.tr; t.ses[+e.target.dataset.s][0] = e.target.value.slice(0, 50) || 'تمرين'; TRC = { sig: trSig(t), ses: t.ses.map(s => [s[0], s[1].slice()]) }; ready = null; building = null; btnState('busy'); clearTimeout(trChanged.t); trChanged.t = setTimeout(() => { autosave(); prebuild(); }, 900); });
$('cltr').addEventListener('click', e => { if (!last) return; const t = last.c.tr, b = e.target.closest('button'); if (!b) return;
  if (b.classList.contains('ctrdel')) { const L = t.ses[+b.dataset.s][1]; if (L.length <= 1) { toast('لازم يفضل تمرين واحد على الأقل'); return; } L.splice(+b.dataset.x, 1); trChanged(); }
  else if (b.classList.contains('ctradd')) { const L = t.ses[+b.dataset.s][1]; if (L.length >= 10) { toast('كفاية ١٠ تمارين في اليوم'); return; } const all = NFCTR.build(Object.assign({}, t, { days: 2 })).flatMap(x => x[1]).concat(['plank', 'sideb', 'gbridge', 'pushup', 'bwsquat', 'dbrow', 'curl', 'lateral']); const k = all.find(x => NFCTR.E[x] && !L.includes(x)); if (k) { L.push(k); trChanged(); } } });

/* ---------- shopping list (2 weeks, raw/purchase amounts, approximate) ---------- */
// cooked name → [[buy name, grams raw per 1 g cooked (or per unit), unit kind, group]]  kinds: g, ml (oil), L (milk), n:<g per piece>:<word>
const BUY = {
  'فول مدمس': [['فول مدمس (علب ٤٠٠ جم أو من الفوّال)', 1, 'n:400:علبة', 'leg']],
  'حمص بالطحينة': [['حمص ناشف', .25, 'g', 'leg'], ['طحينة', .12, 'g', 'fat']],
  'فاصوليا بيضاء مطبوخة': [['فاصوليا بيضاء ناشفة', .4, 'g', 'leg']],
  'عدس مطبوخ': [['عدس ناشف', .4, 'g', 'leg']], 'شوربة عدس': [['عدس أصفر ناشف', .15, 'g', 'leg']], 'حمص مطبوخ': [['حمص ناشف', .45, 'g', 'leg']],
  'بيض مسلوق': [['بيض', 1, 'n:50:بيضة', 'pro']], 'بيض مقلي': [['بيض', 1, 'n:50:بيضة', 'pro']],
  'تونة معلبة بالماء': [['تونة بالمية (علب)', 1, 'n:120:علبة', 'pro']],
  'صدر دجاج مشوي': [['صدور فراخ', 1.35, 'g', 'pro']], 'صدر ديك رومي': [['صدر ديك رومي', 1.35, 'g', 'pro']],
  'سمك بلطي مشوي': [['سمك بلطي (فيليه)', 1.3, 'g', 'pro']], 'سمك بوري مشوي': [['سمك بوري', 1.4, 'g', 'pro']],
  'لحم بقري مشوي': [['لحمة حمرا قليلة الدهن', 1.4, 'g', 'pro']], 'كفتة مشوية': [['لحمة مفرومة قليلة الدهن', 1.3, 'g', 'pro'], ['بصل', .1, 'g', 'veg']], 'كبدة مشوية': [['كبدة بقري', 1.3, 'g', 'pro']],
  'شكشوكة': [['بيض', .45, 'n:50:بيضة', 'pro'], ['طماطم', .4, 'g', 'veg'], ['فلفل رومي', .1, 'g', 'veg'], ['بصل', .1, 'g', 'veg']],
  'ملوخية بالفراخ': [['ملوخية (خضرا أو مجمدة)', .5, 'g', 'veg'], ['صدور فراخ', .35, 'g', 'pro']],
  'بامية باللحمة': [['بامية', .55, 'g', 'veg'], ['لحمة حمرا قليلة الدهن', .3, 'g', 'pro'], ['طماطم', .15, 'g', 'veg']],
  'كبسة دجاج': [['أرز أبيض', .15, 'g', 'carb'], ['صدور فراخ', .3, 'g', 'pro'], ['بصل', .05, 'g', 'veg']],
  'مجدرة': [['عدس ناشف', .12, 'g', 'leg'], ['أرز أبيض', .12, 'g', 'carb'], ['بصل', .12, 'g', 'veg']],
  'خبز بلدي / عربي': [['عيش بلدي', 1, 'n:90:رغيف', 'carb']], 'خبز شامي': [['عيش شامي', 1, 'n:90:رغيف', 'carb']], 'عيش سن (حبة كاملة)': [['عيش سن (ردة)', 1, 'n:90:رغيف', 'carb']],
  'خبز توست أسمر': [['توست أسمر', 1, 'n:25:شريحة', 'carb']], 'شوفان': [['شوفان', 1, 'g', 'carb']],
  'أرز أبيض مطبوخ': [['أرز أبيض', .37, 'g', 'carb']], 'أرز بني مطبوخ': [['أرز بني', .4, 'g', 'carb']], 'مكرونة مسلوقة': [['مكرونة', .45, 'g', 'carb']],
  'بطاطس مسلوقة': [['بطاطس', 1.05, 'g', 'carb']], 'بطاطا مشوية': [['بطاطا', 1.1, 'g', 'carb']],
  'سلطة خضراء بدون زيت': [['خس / جرجير', .35, 'g', 'veg'], ['خيار', .35, 'g', 'veg'], ['طماطم', .3, 'g', 'veg']],
  'زيت زيتون': [['زيت زيتون', 1 / .92, 'ml', 'fat']], 'لبن خالي الدسم': [['لبن خالي الدسم', 1 / 1030, 'L', 'dairy']], 'لبن كامل الدسم': [['لبن كامل الدسم', 1 / 1030, 'L', 'dairy']], 'لبن رايب': [['لبن رايب', 1 / 1030, 'L', 'dairy']],
  'زبادي': [['زبادي (علب)', 1, 'n:105:علبة', 'dairy']], 'زبادي يوناني لايت': [['زبادي يوناني لايت', 1, 'g', 'dairy']] };
const BGRP = [['pro', '🥩 بروتين وبيض'], ['dairy', '🥛 ألبان'], ['carb', '🍚 نشويات'], ['leg', '🫘 بقوليات'], ['veg', '🥦 خضار'], ['fruit', '🍎 فاكهة'], ['fat', '🫒 زيوت ومكسرات'], ['other', '🧂 حاجات تانية']];
const CATG = { 'ألبان': 'dairy', 'خضار': 'veg', 'فواكه': 'fruit', 'دهون ومكسرات': 'fat', 'نشويات': 'carb', 'بروتين': 'pro', 'بقوليات': 'leg' };
function shopping() {
  const tot = {}; const add = (n, q, kind, g) => { const k = n + '|' + kind; (tot[k] = tot[k] || { n, kind, g, q: 0 }).q += q; };
  last.pl.days.forEach(d => d.meals.forEach(m => m.items.forEach(it => { if (!(it.g > 0)) return; const b = BUY[it.n];
    if (b) b.forEach(([n, f, kind, g]) => add(n, it.g * f, kind, g));
    else { const f = (FOODS || []).find(x => x[0] === it.n); add(it.n.replace(/ (مسلوق|مسلوقة|مشوي|مشوية)$/, ''), it.g, 'g', f ? (CATG[f[1]] || 'other') : 'other'); } })));
  const fmtQ = x => { const k = x.kind;
    if (k.startsWith('n:')) { const [, per, w] = k.split(':'); const n = Math.ceil(x.q / +per - 0.15); return `${AR(Math.max(1, n))} ${w}`; }
    if (k === 'L') { const v = Math.ceil(x.q * 4) / 4; return `${AR(v.toFixed(v % 1 ? 2 : 0).replace(/\.?0+$/, ''))} لتر`; }
    if (k === 'ml') { const v = Math.ceil(x.q / 50) * 50; return v >= 1000 ? `${AR((v / 1000).toFixed(2).replace(/\.?0+$/, ''))} لتر` : `${AR(v)} مل`; }
    const v = x.q >= 1000 ? Math.ceil(x.q / 250) * 250 : Math.ceil(x.q / 50) * 50; return v >= 1000 ? `${AR((v / 1000).toFixed(2).replace(/\.?0+$/, ''))} كجم` : `${AR(v)} جم`; };
  return BGRP.map(([g, t]) => [t, Object.values(tot).filter(x => x.g === g && x.q > 0).sort((a, b) => b.q - a.q).map(x => [x.n, fmtQ(x)])]).filter(x => x[1].length);
}
const DEC = t => t.replace(/(\d)\.(\d)/g, '$1٫$2').replace(/([٠-٩])\.([٠-٩])/g, '$1٫$2');
function shopHTML(cls) { return `<div class="${cls}">${shopping().map(([t, L]) => `<div class="shg"><h5>${t}</h5><ul>${L.map(([n, q]) => `<li><span class="shbox"></span>${esc(n)}<b>${DEC(q)}</b></li>`).join('')}</ul></div>`).join('')}</div>`; }

/* ---------- save clients (this device only) ---------- */
const LS = 'nf_clinic', getL = () => { try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch (e) { return []; } };
function listClients() { const L = getL(); $('clsaved').innerHTML = '<option value="">— العملاء المحفوظين (' + AR(L.length) + ') —</option>' + L.map((x, i) => `<option value="${i}">${esc(x.c.name)} · ${AR(new Date(x.t).toLocaleDateString('en-GB'))}</option>`).join(''); $('cldel').hidden = !L.length; }
$('clsave').addEventListener('click', () => { if (!last) return; const L = getL().filter(x => x.c.name !== last.c.name || x.c.phone !== last.c.phone); L.unshift({ t: Date.now(), c: last.c }); try { localStorage.setItem(LS, JSON.stringify(L.slice(0, 200))); toast('✅ اتحفظ على الجهاز ده'); } catch (e) { toast('مساحة الجهاز مليانة'); } listClients(); });
$('clsaved').addEventListener('change', () => { const x = getL()[+$('clsaved').value]; if (!x) return; fill(x.c); cur = x.c; gen(true); });
$('cldel').addEventListener('click', () => { const i = $('clsaved').value; if (i === '') { toast('اختار العميل الأول'); return; } const L = getL(); L.splice(+i, 1); localStorage.setItem(LS, JSON.stringify(L)); listClients(); toast('اتمسح'); });
$('clnew').addEventListener('click', () => { $('clform').reset(); document.querySelectorAll('#clform .auto').forEach(x => x.classList.remove('auto')); cur = null; last = null; TRC = null; SP = []; spRender(); IBH = []; ibDirty = false; $('fibd').value = todayISO(); $('clres').hidden = true; init(); $('fstart').value = new Date().toISOString().slice(0, 10); vis(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
function fill(c) {
  const set = (id, v) => { $(id).value = v == null ? '' : v; };
  set('fname', c.name); set('fphone', c.phone); set('fsex', c.sex); set('fage', c.age); set('fkm', c.kmonths); set('fh', c.h); set('fw', c.w); set('fact', c.act); set('fgoal', c.goal); set('fmeals', c.meals); set('fpbf', c.pbf); set('fsmm', c.smm); set('fvfl', c.vfl); set('ftw', c.tw); set('fkcal', c.kcalOverride); set('fdis', c.dislike); set('fnotes', c.notes); set('fstart', c.start); vis(); set('fpreg', c.preg);
  SP = (c.supps || []).map(x => ({ ...x })); spRender(); IBH = (c.ibh || []).map(x => ({ ...x })); set('fbfm', c.bfm); set('fbmr', c.bmr); $('fibd').value = todayISO(); ibDirty = false;
  $('fnobread').checked = c.nobread !== false; $('fbudget').checked = !!c.budget; const t = c.tr || {}; $('ftron').checked = !!t.on; if (t.place) set('ftrplace', t.place); if (t.days) set('ftrdays', t.days); if (t.level) set('ftrlevel', t.level);
  document.querySelectorAll('input[name=trarea]').forEach(x => x.checked = (t.areas || []).includes(x.value)); document.querySelectorAll('input[name=trlim]').forEach(x => x.checked = (t.limits || []).includes(x.value));
  $('ftrman').checked = !!t.manual; window.__trPick = t.pick || []; if (window.__trPk) window.__trPk();
  TRC = t.on && t.ses ? { sig: trSig(t), ses: t.ses.map(s => [s[0], s[1].slice()]) } : null; trVis();
  document.querySelectorAll('input[name=cond]').forEach(x => x.checked = (c.cond || []).includes(x.value)); document.querySelectorAll('input[name=alg]').forEach(x => x.checked = (c.allergy || []).includes(x.value));
}
function toast(t) { const el = $('cltoast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 2600); }

/* ---------- PDF ---------- */
function load(src) { return new Promise((res, rej) => { if (document.querySelector(`script[src="${src}"]`)) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
function imgData(src, round) { return new Promise(res => { const im = new Image(); im.onload = () => { const s = Math.min(im.width, im.height), cv = document.createElement('canvas'), z = round ? 240 : Math.min(900, im.width); cv.width = z; cv.height = round ? z : Math.round(im.height * z / im.width); const x = cv.getContext('2d'); if (round) { x.beginPath(); x.arc(z / 2, z / 2, z / 2, 0, Math.PI * 2); x.clip(); x.drawImage(im, (im.width - s) / 2, (im.height - s) / 2 * 0.4, s, s, 0, 0, z, z); } else x.drawImage(im, 0, 0, cv.width, cv.height); res(cv.toDataURL('image/png')); }; im.onerror = () => res(''); im.src = src; }); }
function head(logo, av) {
  return `<header class="xph"><div class="phdr"><img src="${av}" class="phav" alt=""><div><b>${DR.name}</b><small>${DR.title}</small><small>${DR.board}</small></div></div><img src="${logo}" class="phlogo" alt=""></header>`;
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
  cart: SVG('<path d="M12 14h4l3 13h13l3-9H18"/><circle cx="21" cy="32" r="1.8" fill="#fff"/><circle cx="30" cy="32" r="1.8" fill="#fff"/>'),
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
  // Sections start on a new page; blocks flow onto extra pages when a page is full (font never shrinks).
  const S1 = [`<h1 class="ptitle">${c.budget ? 'النظام الاقتصادي: على قد الإيد' : 'النظام الغذائي لمدة أسبوعين'}</h1><p class="psub">${c.budget ? 'أكل صحي عالي البروتين من حاجات رخيصة وموجودة في كل بيت · ' : ''}من ${AR(dateOf(0).toLocaleDateString('en-GB'))} لحد ${AR(dateOf(13).toLocaleDateString('en-GB'))}</p>
  <div class="pinfo">${info.map(r => `<div><small>${r[0]}</small><b>${r[1]}</b></div>`).join('')}</div>
  ${condN.length ? `<p class="pline"><b>الحالة الصحية:</b> ${condN.join('، ')}</p>` : ''}${alg.length ? `<p class="pline"><b>حساسية (اتشالت من النظام):</b> ${alg.join('، ')}</p>` : ''}${c.dislike ? `<p class="pline"><b>أكلات مش بيحبها (اتشالت):</b> ${esc(c.dislike)}</p>` : ''}`,
  `<h2 class="psec">الاحتياج اليومي</h2>${summaryHTML()}`];
  if (window.NFIB && !(c.age < 18) && (c.ibh || []).length >= 2) { const H = c.ibh, cmp = NFIB.compare(H[H.length - 2], H[H.length - 1], { sex: c.sex, goal: c.goal === 'keep' ? '' : c.goal }); if (cmp) { const parts = NFIB.reportParts(cmp); parts[0] = `<h2 class="psec">📈 تطورك من آخر InBody</h2>` + parts[0]; parts.forEach(x => S1.push(x)); } }
  if (adv.length) S1.push(`<h2 class="psec">تعليمات خاصة بحالتك</h2><ul class="padv">${adv.map(a => `<li><b>${esc(a[0])}:</b> ${esc(a[1]).replace(/&lt;(\/?)b&gt;/g, '<$1b>')}</li>`).join('')}</ul>`);
  if (c.notes) S1.push(`<h2 class="psec">ملاحظات الدكتور</h2><p class="xnote">${esc(c.notes).replace(/\n/g, '<br>')}</p>`);
  const sp = c.supps || [];
  if (sp.length) S1.push({ pre: `<h2 class="psec"><img class="psico" src="${IC('pill')}" alt="">المكملات الغذائية اللي رشّحها الدكتور</h2>`, head: '<div class="psr psh"><b>المكمل</b><b>الجرعة</b><b>الميعاد</b></div>', cont: '<div class="psr psh"><b>المكمل (تكملة)</b><b>الجرعة</b><b>الميعاد</b></div>', cls: 'psupg', items: sp.map(x => `<div class="psr"><b>${esc(x.n)}</b><span>${esc(x.dose)}</span><span>${esc(x.time)}</span></div>`) }, '<p class="note">المكملات بتكمّل الأكل ومابتعوضوش. خدها بالجرعة دي بس، وبلّغ الدكتور لو بتاخد أدوية تانية.</p>');
  // days: one full-width card per day
  const S2 = dd.map((d, i) => { const dt = dateOf(i), wk = i === 0 || i === 7 ? `<h2 class="psec pwk">الأسبوع ${i ? 'التاني' : 'الأول'} <small class="pss">الكميات بالجرام للأكل بعد الطبخ</small></h2>` : '';
    const hd = c2 => `<h3><b>اليوم ${AR(i + 1)}</b> · ${DAYN[dt.getDay()]} ${AR(dt.getDate())}/${AR(dt.getMonth() + 1)}${c2 ? ' <small>(تكملة)</small>' : ''}<span>${fmt(d.tot[0])} سعر · بروتين ${fmt(d.tot[1])} جم</span></h3>`;
    return { pre: wk, head: hd(false), cont: hd(true), cls: 'pdc', items: d.meals.map(m => `<div class="pml"><h5>${C.SLOT[m.slot]}</h5><p>${m.items.map(itemC).join(' <i class="dot">•</i> ')}</p></div>`) }; });
  // end: shopping (one block per group), substitutions, tips, disclaimer
  const groups = shopping();
  const S3 = groups.map(([t, L], gi) => ({ pre: gi === 0 ? `<h2 class="psec"><img class="psico" src="${IC('cart')}" alt="">قائمة المشتريات للأسبوعين <small class="pss">كميات تقريبية قبل الطبخ · ممكن تشتري نصها كل أسبوع</small></h2>` : '', head: `<h5>${t}</h5>`, cont: `<h5>${t} <small>(تكملة)</small></h5>`, cls: 'pshg', wrap: 'ul', items: L.map(([n, q]) => `<li><span class="shbox"></span>${esc(n)}<b>${DEC(q)}</b></li>`) }));
  S3.push(`<h2 class="psec"><img class="psico" src="${IC('swap')}" alt="">بدائل بنفس الكمية تقريبًا <small class="pss">لو حاجة مش موجودة أو زهقت منها (إلا لو ممنوعة عليك)</small></h2><div class="psb">
  ${c.nobread === false ? '<div><b>🍞 رغيف بلدي صغير</b>٦ معالق أرز · ٢ بطاطس متوسطة · ٣ شرايح توست · ٦ معالق شوفان</div>' : '<div><b>🍚 ٦ معالق أرز مطبوخ (١٢٠ جم)</b>٢ بطاطس متوسطة · بطاطا متوسطة · ٦ معالق شوفان · ٦ معالق مكرونة مسلوقة</div>'}
  <div><b>🍗 صدر فراخ ١٠٠ جم</b>بلطي ١٢٠ جم · علبة تونة صغيرة · لحمة قليلة الدهن ٩٠ جم · ٣ بيضات</div>
  <div><b>🥛 علبة زبادي</b>كوباية لبن خالي الدسم · كوباية رايب · ٤ معالق جبنة قريش</div>
  <div><b>🍎 حصة فاكهة</b>تفاحة · برتقالة · موزة صغيرة · كوباية فراولة · ٢ يوسفي</div>
  <div><b>🫒 معلقة زيت</b>١٠ حبات لوز · معلقة طحينة · ربع أفوكادو</div></div>`);
  if (c.budget) S3.push(`<h2 class="psec">💰 إزاي توفّر وانت بتاكل صح</h2><div class="pbud"><div><b>🫘 البقوليات</b>فول وعدس ولوبيا وفاصوليا وحمص: أرخص بروتين وفيها ألياف. اشتريها ناشفة وانقعها، أوفر كتير من المعلب.</div><div><b>🥚 البيض</b>اشتري الكرتونة (٣٠ بيضة) أوفر. البيضة فيها ٦ جم بروتين كامل.</div><div><b>🍗 الفراخ</b>الأوراك من غير جلد أرخص من الصدور وفيها نفس البروتين تقريبًا. المجمد كويس وأرخص.</div><div><b>🐟 السمك</b>البلطي والسردين المعلب: أرخص سمك وفيهم أوميجا ٣ وكالسيوم.</div><div><b>🥛 الألبان</b>الجبنة القريش والزبادي واللبن السايب المغلي: بروتين رخيص وكالسيوم.</div><div><b>🥕 الخضار والفاكهة</b>اشتري اللي في موسمه (طماطم، خيار، جزر، كرنب، جوافة، برتقال، موز)، بيبقى أرخص وأطعم.</div><div><b>🍳 الطبخ</b>اطبخ كمية لـ ٢–٣ أيام وقسّمها في علب في التلاجة. ده بيوفر فلوس ووقت.</div><div><b>🚫 بلاش</b>العصاير المعلبة والمشروبات الغازية والشيبسي: غالية ومن غير فايدة. المية أحسن وببلاش.</div></div>`);
  S3.push(`<h2 class="psec">نصايح هتفرق معاك</h2><div class="ptips">
  ${tipCard('water', 'اشرب مية كفاية', tg.water ? `حوالي <b>${fmt(tg.water / 1000, 1)} لتر</b> في اليوم، موزعين على اليوم. قلل العصاير والمشروبات المحلاة.` : 'كمية المية حسب تعليمات الدكتور بالظبط (مهم لحالتك).')}
  ${tipCard('run', tg.child ? 'نشاط كل يوم' : 'اتحرك واتمرن', tg.child ? 'ساعة لعب ونشاط بدني في اليوم، وقلل الشاشات لأقل من ساعتين.' : 'امشي <b>٨–١٠ آلاف خطوة</b>، وتمارين مقاومة <b>٢–٣ مرات</b> في الأسبوع لو حالتك تسمح.')}
  ${tipCard('sleep', 'نام كويس', tg.child ? 'نوم كفاية حسب السن (٩–١٢ ساعة لسن المدرسة) ومواعيد ثابتة.' : 'من <b>٧ لـ ٩ ساعات</b> في الليلة. قلة النوم بتزود الجوع والرغبة في الحلويات.')}
  ${tipCard('scale', 'الكميات بعد الطبخ', 'كل الجرامات مكتوبة للأكل <b>بعد الطبخ</b>. ميزان مطبخ صغير بيفرق جدًا في الدقة.')}
  ${tipCard('pan', 'طريقة الطبخ', 'شوي أو سلق أو فرن أو تسبيك بمعلقة الزيت المكتوبة بس. <b>ممنوع القلي الغزير.</b>')}
  ${tipCard('alert', 'لو حسيت بتعب', 'دوخة أو تعب شديد أو هبوط سكر؟ <b>كلّم الدكتور فورًا</b>.')}</div>`);
  S3.push(`<div class="pdisc">⚕️ النظام ده معمول خصيصًا لـ ${esc(c.name)} حسب البيانات اللي اتسجلت في العيادة يوم ${AR(new Date().toLocaleDateString('en-GB'))}. مش مناسب لحد تاني، ومايغنيش عن متابعة الدكتور المعالج والأدوية. القيم الغذائية تقديرية حسب طريقة الطبخ. المراجع: IOM DRI · WHO 2007 · KDOQI 2020 · ADA Standards of Care · ESPEN · AHA/DASH · DGA 2025–2030.</div>`);
  const secs = [S1.concat(S2, S3)];
  if (c.tr && c.tr.on && window.NFCTR && (c.tr.ses || []).length) secs.push(NFCTR.pdfBlocks(c.tr, c.tr.ses, c.goal));
  return secs;
}
function paginate(box, sections, logo, av) { // continuous flow; splittable blocks (days, shopping groups) continue on the next page with «(تكملة)»
  const pages = []; let mb = null, avail = 0;
  const newPage = () => { const pg = document.createElement('div'); pg.className = 'xpg' + (pages.length ? ' xpgw' : ''); pg.innerHTML = head(logo, av) + '<main class="xpb"></main><footer class="xpf"></footer>'; box.appendChild(pg); pages.push(pg); mb = pg.querySelector('.xpb'); avail = 1123 - mb.offsetTop - 58; };
  const over = () => mb.scrollHeight > avail;
  const put = html => { const w = document.createElement('div'); w.className = 'pbk'; w.innerHTML = html; mb.appendChild(w); return w; };
  sections.forEach(sec => { newPage(); sec.forEach(b => {
    if (typeof b === 'string') { const w = put(b); if (over() && mb.children.length > 1) { mb.removeChild(w); newPage(); mb.appendChild(w); } return; }
    // splittable block: try whole; else fill row by row
    const mk = (first) => { const w = put((first && b.pre ? b.pre : '') + `<div class="${b.cls}">${first ? b.head : b.cont}${b.wrap ? `<${b.wrap}></${b.wrap}>` : ''}</div>`); const box2 = w.querySelector('.' + b.cls), into = b.wrap ? box2.querySelector(b.wrap) : box2; return { w, into }; };
    let cur = mk(true), first = true, placed = 0;
    if (over() && mb.children.length > 1) { mb.removeChild(cur.w); newPage(); cur = mk(true); }
    // if even the header (+1 row) won't fit at the bottom, move it
    for (let k = 0; k < b.items.length; k++) {
      const t = document.createElement('template'); t.innerHTML = b.items[k]; const el = t.content.firstElementChild; cur.into.appendChild(el);
      if (over()) { cur.into.removeChild(el);
        if (placed === 0 && first) { mb.removeChild(cur.w); newPage(); cur = mk(true); cur.into.appendChild(el); placed = 1; continue; }
        newPage(); first = false; cur = mk(false); cur.into.appendChild(el); placed = 1; continue; }
      placed++; } }); });
  pages.forEach((pg, i) => { pg.querySelector('.xpf').innerHTML = `<span>${DR.site}</span><span>صفحة ${AR(i + 1)} من ${AR(pages.length)}</span>`; });
  return pages.length;
}
let ready = null;
const wait = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
async function makePDF() {
  if (!last) return null; const key = JSON.stringify(last.c); if (ready && ready.key === key) return ready;
  $('clpmsg').textContent = '⏳ بنجهز الـ PDF…'; let box = null;
  try {
    await wait(Promise.all([load('assets/vendor/pdf/html2canvas.min.js'), load('assets/vendor/pdf/jspdf.umd.min.js')]), 30000);
    // Load every Cairo weight the PDF uses (Arabic + Latin subsets) BEFORE measuring pages, so the layout we measure = the text we draw.
    if (document.fonts && document.fonts.load) { const smp = 'النظام الغذائي ٠١٢٣ أسبوعين 0123 InBody BCPS';
      try { await wait(Promise.all([400, 600, 700, 800, 900].map(w => document.fonts.load(`${w} 16px Cairo`, smp))), 8000); } catch (_) { }
      try { await wait(document.fonts.ready, 4000); } catch (_) { } }
    const [logo, av] = await Promise.all([imgData('assets/brand/logo-h.webp'), imgData('assets/brand/dr-avatar.webp', true)]);
    await rasterIcons();
    box = document.createElement('div'); box.className = 'pdfroot'; document.body.appendChild(box);
    const secs = pagesHTML(logo, av); await new Promise(r => setTimeout(r, 0));
    await Promise.all([...box.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
    // largest text that still fits in 6 pages (pages are always filled top to bottom)
    // diet part: largest text that still fits in 6 pages; training part: always full size, on its own pages after it
    const dietS = secs.slice(0, 1), trS = secs.slice(1);
    for (const k of [1, .94, .88, .83, .78, .74, .7]) { box.innerHTML = ''; box.style.setProperty('--k', k); if (paginate(box, dietS, logo, av) <= 6) break; }
    if (trS.length) { const tb = document.createElement('div'); tb.style.setProperty('--k', 1); box.appendChild(tb); paginate(tb, trS, logo, av); }
    { const all = box.querySelectorAll('.xpg'); all.forEach((pg, i) => { pg.querySelector('.xpf').innerHTML = `<span>${DR.site}</span><span>صفحة ${AR(i + 1)} من ${AR(all.length)}</span>`; }); }
    await wait(Promise.all([...box.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; }))), 20000).catch(() => {});
    const pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true }), pages = box.querySelectorAll('.xpg');
    const scale = 2.6; // sharp text when zoomed on the phone (A4 ≈ 2064×2920 px)
    for (let i = 0; i < pages.length; i++) {
      $('clpmsg').textContent = `⏳ صفحة ${AR(i + 1)} من ${AR(pages.length)}…`; await new Promise(r => setTimeout(r, 30));
      const cv = await wait(window.html2canvas(pages[i], { scale, backgroundColor: '#ffffff', logging: false, imageTimeout: 8000,
        ignoreElements: el => el.parentNode === document.body && el !== box && el.tagName !== 'HEAD' }), 60000);
      if (i) pdf.addPage(); pdf.addImage(cv.toDataURL('image/jpeg', 0.93), 'JPEG', 0, 0, 210, 297, undefined, 'FAST'); cv.width = cv.height = 0;
      try { const pr = pages[i].getBoundingClientRect(), kx = 210 / pr.width, ky = 297 / pr.height; pages[i].querySelectorAll('a[href^="http"]').forEach(a => { const r = a.getBoundingClientRect(); if (r.width && r.height) pdf.link((r.left - pr.left) * kx, (r.top - pr.top) * ky, r.width * kx, r.height * ky, { url: a.href }); }); } catch (_) { }
    }
    const fn = `NutFit-${last.c.name.replace(/[^\p{L}\p{N}]+/gu, '-')}-${last.c.budget ? 'نظام-اقتصادي' : 'نظام-غذائي'}${last.c.tr && last.c.tr.on ? '-وتدريبي' : ''}.pdf`, blob = pdf.output('blob');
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
