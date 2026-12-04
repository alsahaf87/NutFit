/* NutFit — InBody progress: compare two InBody measurements and explain the change.
   Rule-based (not a language model) so numbers are exact and repeatable.
   Thresholds = typical InBody test–retest variation (same device, same conditions): weight ±0.3 kg, SMM ±0.5 kg, BFM ±0.7 kg, PBF ±1 %, visceral ±1 level.
   Rates: fat-loss pace 0.5–1 %/week (ACSM/AHA-ACC-TOS), muscle gain pace 0.25–0.5 %/week (Iraki 2019), protein 1.6–2.2 g/kg (Morton 2018, ISSN 2017). */
(function (root) {
'use strict';
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]).replace(/\./g, '٫').replace(/-/g, '−');
const r1 = x => Math.round(x * 10) / 10;
const f1 = x => AR(r1(x).toFixed(1).replace(/\.0$/, ''));
const sg = x => (x > 0 ? '+' : x < 0 ? '−' : '') + AR(Math.abs(r1(x)).toFixed(1).replace(/\.0$/, ''));
const DAYS = n => AR(n) + (n >= 3 && n <= 10 ? ' أيام' : ' يوم');
const NOISE = { w: 0.3, smm: 0.5, bfm: 0.7, pbf: 1, vfl: 1, bmr: 25, ffm: 0.6 };
const LBL = { w: 'الوزن', smm: 'كتلة العضلات (SMM)', bfm: 'كتلة الدهون (BFM)', pbf: 'نسبة الدهون', vfl: 'دهون الأحشاء', bmr: 'الحرق وقت الراحة', ffm: 'الكتلة الخالية من الدهون' };
const UNIT = { w: 'كجم', smm: 'كجم', bfm: 'كجم', pbf: '٪', vfl: 'درجة', bmr: 'سعر', ffm: 'كجم' };

function norm(m) { // fill derived values; returns null if unusable
  if (!m || !(+m.w > 0)) return null; const o = { d: m.d, w: +m.w };
  ['smm', 'bfm', 'pbf', 'vfl', 'bmr'].forEach(k => { const v = parseFloat(m[k]); o[k] = isFinite(v) && v > 0 ? v : null; });
  if (o.bfm == null && o.pbf != null) o.bfm = o.w * o.pbf / 100;
  if (o.pbf == null && o.bfm != null) o.pbf = o.bfm / o.w * 100;
  o.ffm = o.bfm != null ? o.w - o.bfm : null; return o;
}
function daysBetween(a, b) { const t = s => new Date((s || '').slice(0, 10) + 'T12:00:00').getTime(); const d = Math.round((t(b) - t(a)) / 864e5); return isFinite(d) ? d : null; }

/* goal: 'lose' | 'gain' | 'keep' | '' (inferred from body fat) ; sex: 'm' | 'f' */
function compare(prev, cur, opt) {
  opt = opt || {}; const A = norm(prev), B = norm(cur); if (!A || !B) return null;
  const sex = opt.sex === 'f' ? 'f' : 'm', days = daysBetween(A.d, B.d), wk = Math.max(1, (days || 7) / 7);
  const highFat = B.pbf != null && B.pbf > (sex === 'f' ? 32 : 25), lowFat = B.pbf != null && B.pbf < (sex === 'f' ? 18 : 10);
  const goal = opt.goal || (highFat ? 'lose' : lowFat ? 'gain' : 'keep');
  const D = {}; ['w', 'smm', 'bfm', 'pbf', 'vfl', 'bmr', 'ffm'].forEach(k => { D[k] = A[k] != null && B[k] != null ? B[k] - A[k] : null; });
  const st = k => D[k] == null ? null : D[k] >= NOISE[k] ? 'up' : D[k] <= -NOISE[k] ? 'down' : 'same';
  const good = (k, s) => { if (s == null || s === 'same') return 'same';
    if (k === 'smm' || k === 'ffm' || k === 'bmr') return s === 'up' ? 'good' : 'bad';
    if (k === 'bfm' || k === 'pbf') return lowFat ? (s === 'up' ? 'good' : 'bad') : (s === 'down' ? 'good' : 'bad');
    if (k === 'vfl') return s === 'down' ? 'good' : 'bad';
    if (k === 'w') return goal === 'lose' ? (s === 'down' ? 'good' : 'bad') : goal === 'gain' ? (s === 'up' ? 'good' : 'bad') : 'same';
    return 'same'; };
  const rows = ['w', 'smm', 'bfm', 'pbf', 'vfl', 'bmr'].filter(k => A[k] != null && B[k] != null).map(k => ({ k, label: LBL[k], unit: UNIT[k], a: A[k], b: B[k], d: D[k], s: st(k), g: good(k, st(k)) }));
  const fat = st('bfm'), mus = st('smm'), pts = [], food = [], train = [];
  let lvl = 'ok', title = '', text = '';
  // ---- overall verdict (body composition pattern) ----
  if (fat == null || mus == null) { lvl = 'info'; title = 'محتاجين أرقام العضل والدهون'; text = 'للمقارنة الكاملة لازم القياسين يكون فيهم كتلة العضلات (SMM) وكتلة أو نسبة الدهون.'; }
  else if (fat === 'down' && mus !== 'down') { lvl = 'good'; title = mus === 'up' ? 'ممتاز: دهون نزلت وعضل زاد 🏆' : 'ممتاز: دهون نزلت وعضلك محفوظ 👏'; text = mus === 'up' ? 'ده أفضل تغيير ممكن (إعادة تشكيل الجسم). كمّل على نفس الخطة.' : 'نزول دهون من غير خسارة عضل، وده الهدف الصح.'; }
  else if (fat === 'down' && mus === 'down') { const share = D.w < 0 ? (-D.smm) / (-D.w) : 1;
    if (share > 0.35) { lvl = 'warn'; title = 'الدهون نزلت، بس العضل نقص أكتر من الطبيعي ⚠️'; text = `حوالي ${AR(Math.round(share * 100))}٪ من الوزن اللي نزل كان عضل. محتاجين نحافظ على العضل أكتر.`;
      food.push('زوّد البروتين لـ ١٫٦–٢٫٢ جم لكل كيلو، موزع على ٣–٤ وجبات (٢٠–٤٠ جم في الوجبة).', 'قلّل العجز في السعرات (نزول ٠٫٥–٠٫٧٪ من الوزن في الأسبوع بدل الأسرع).');
      train.push('تمارين مقاومة (حديد) ٢–٣ مرات في الأسبوع لكل العضلات الكبيرة، وزوّد الأوزان تدريجيًا.'); }
    else { lvl = 'good'; title = 'نزول دهون كويس، مع نقص بسيط في العضل'; text = 'جزء صغير من العضل بينزل مع الوزن ده متوقع. حافظ على البروتين وتمارين المقاومة.'; } }
  else if (fat === 'up' && mus === 'up') { if (D.bfm > D.smm * 1.5) { lvl = 'warn'; title = 'العضل زاد، بس الدهون زادت أكتر ⚠️'; text = 'الزيادة في السعرات أعلى من اللازم.'; food.push('قلّل الزيادة في السعرات (+١٥٠ لـ ٢٥٠ سعر بس فوق احتياجك).'); }
    else { lvl = 'good'; title = 'زيادة عضل كويسة 💪'; text = 'العضل زاد بنسبة كويسة مقارنة بالدهون. كمّل.'; } }
  else if (fat === 'up') { lvl = 'bad'; title = 'الدهون زادت من غير زيادة عضل 🔴'; text = 'محتاجين نراجع السعرات والالتزام والنشاط.';
    food.push('راجع الالتزام بالكميات، وقلّل ٢٠٠–٣٠٠ سعر في اليوم.', 'قلّل السكريات والمقليات والعصاير.'); train.push('زوّد الخطوات اليومية ٢٠٠٠–٣٠٠٠ خطوة، وابدأ تمارين مقاومة.'); }
  else if (mus === 'up') { lvl = 'good'; title = 'العضل زاد والدهون ثابتة 💪'; text = 'تحسن ممتاز في تكوين الجسم.'; }
  else if (mus === 'down') { lvl = 'warn'; title = 'العضل نقص ⚠️'; text = 'نقص العضل بيقلل الحرق والقوة.'; food.push('زوّد البروتين لـ ١٫٦–٢٫٢ جم لكل كيلو، وتأكد إن السعرات مش قليلة قوي.'); train.push('تمارين مقاومة ٢–٣ مرات في الأسبوع.'); }
  else { lvl = 'info'; title = 'تكوين الجسم ثابت تقريبًا'; text = 'التغيير في حدود فرق القياس الطبيعي.';
    if (goal === 'lose') { food.push('لو الهدف نزول دهون: قلّل ١٥٠–٢٥٠ سعر في اليوم، أو زوّد الحركة.'); train.push('زوّد الخطوات اليومية، وكمّل تمارين المقاومة.'); }
    if (goal === 'gain') { food.push('لو الهدف زيادة عضل: زوّد ١٥٠–٢٥٠ سعر في اليوم، وخلي البروتين ١٫٦–٢٫٢ جم لكل كيلو.'); train.push('برنامج مقاومة بتزويد تدريجي للأوزان أو العدات.'); } }
  // ---- detail points ----
  if (D.bfm != null) pts.push(fat === 'down' ? `الدهون نزلت ${f1(-D.bfm)} كجم.` : fat === 'up' ? `الدهون زادت ${f1(D.bfm)} كجم.` : 'الدهون ثابتة تقريبًا.');
  if (D.smm != null) pts.push(mus === 'up' ? `العضل زاد ${f1(D.smm)} كجم.` : mus === 'down' ? `العضل نقص ${f1(-D.smm)} كجم.` : 'العضل ثابت تقريبًا.');
  if (days != null && days > 0 && D.w != null) { const pct = D.w / A.w * 100 / wk;
    if (D.w < -NOISE.w) { pts.push(`الوزن نزل ${f1(-D.w)} كجم في ${DAYS(days)} (حوالي ${f1(-pct)}٪ في الأسبوع).`);
      if (-pct > 1) { pts.push('النزول أسرع من الموصى بيه (أكتر من ١٪ في الأسبوع)، وده بيزود خسارة العضل.'); if (lvl === 'good') { lvl = 'ok'; title = 'الدهون نزلت، بس النزول سريع زيادة ⚠️'; text = 'النتيجة كويسة، بس النزول الأسرع من ١٪ في الأسبوع صعب يستمر وبيعرّض العضل للنقص.'; } food.push('زوّد السعرات شوية (١٥٠–٢٠٠ سعر) عشان النزول يبقى ٠٫٥–١٪ في الأسبوع.'); } }
    else if (D.w > NOISE.w) { pts.push(`الوزن زاد ${f1(D.w)} كجم في ${DAYS(days)} (حوالي ${f1(pct)}٪ في الأسبوع).`);
      if (goal === 'gain' && pct > 0.5) pts.push('الزيادة أسرع من ٠٫٥٪ في الأسبوع، وغالبًا جزء كبير منها دهون.'); }
    else pts.push(`الوزن ثابت تقريبًا خلال ${DAYS(days)}.`); }
  if (D.vfl != null && Math.abs(D.vfl) >= 1) pts.push(D.vfl < 0 ? `دهون الأحشاء نزلت ${AR(Math.abs(Math.round(D.vfl)))} درجة، وده بيقلل خطر السكر والقلب 👏` : `دهون الأحشاء زادت ${AR(Math.round(D.vfl))} درجة.`);
  if (B.vfl != null && B.vfl >= 10) { pts.push(`دهون الأحشاء ${AR(Math.round(B.vfl))} (١٠ أو أكتر = عالية): أولوية نزولها.`); if (!train.some(t => t.includes('كارديو'))) train.push('كارديو متوسط ١٥٠ دقيقة في الأسبوع (مشي سريع مثلًا) بيساعد في نزول دهون الأحشاء.'); }
  if (D.pbf != null && Math.abs(D.pbf) >= NOISE.pbf) pts.push(`نسبة الدهون ${D.pbf < 0 ? 'نزلت' : 'زادت'} من ${f1(A.pbf)}٪ لـ ${f1(B.pbf)}٪.`);
  if (days != null && days < 14) pts.push('الفترة بين القياسين أقل من أسبوعين، فجزء من الفرق ممكن يكون مية أو أكل، مش دهون أو عضل.');
  if (!train.length && lvl !== 'info') train.push('كمّل تمارين المقاومة ٢–٣ مرات في الأسبوع والخطوات اليومية.');
  if (!food.length && (lvl === 'good' || lvl === 'ok')) food.push('كمّل على نفس السعرات والبروتين.');
  return { A, B, days, rows, lvl, title, text, pts, food, train, goal };
}

/* ---------- HTML ---------- */
const COL = { good: '#1d7a3e', bad: '#c0392b', same: '#667' };
function dateTxt(s) { if (!s) return ''; const d = new Date(s.slice(0, 10) + 'T12:00:00'); return AR(`${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`); }
function reportParts(c) { // same report split into blocks for page flow (PDF)
  const h = reportHTML(c), m = h.match(/^([\s\S]*?<\/table>)([\s\S]*?)(<p class="ibc-n">[\s\S]*<\/p>)<\/div>$/); if (!m) return [h];
  const out = [m[1] + '</div>'], rest = m[2]; const ul = rest.match(/<ul class="ibc-p">[\s\S]*?<\/ul>/), rc = rest.match(/<div class="ibc-r">[\s\S]*<\/div>/);
  if (ul) out.push(`<div class="ibc ibc-c">${ul[0]}</div>`); if (rc) out.push(`<div class="ibc ibc-c">${rc[0]}</div>`); out.push(m[3]); return out; }
function reportHTML(c, opt) {
  opt = opt || {}; if (!c) return '';
  const arrow = r => r.s === 'up' ? '▲' : r.s === 'down' ? '▼' : '●';
  const val = (k, v) => k === 'vfl' || k === 'bmr' ? AR(Math.round(v)) : f1(v);
  const dv = (k, v) => k === 'vfl' || k === 'bmr' ? (v > 0 ? '+' : v < 0 ? '−' : '') + AR(Math.abs(Math.round(v))) : sg(v);
  return `<div class="ibc ibc-${c.lvl}"><div class="ibc-h"><b>${c.title}</b><span>${c.text}</span></div>
  <div class="ibc-dates">من <b>${dateTxt(c.A.d)}</b> لـ <b>${dateTxt(c.B.d)}</b>${c.days ? ` · ${DAYS(c.days)}` : ''}</div>
  <table class="ibc-t"><tr><th></th><th>قبل</th><th>دلوقتي</th><th>الفرق</th></tr>${c.rows.map(r => `<tr><th>${r.label}</th><td>${val(r.k, r.a)}</td><td><b>${val(r.k, r.b)}</b></td><td style="color:${COL[r.g]}"><b>${arrow(r)} ${dv(r.k, r.d)}</b> <small>${r.unit}</small></td></tr>`).join('')}</table>
  ${c.pts.length ? `<ul class="ibc-p">${c.pts.map(p => `<li>${p}</li>`).join('')}</ul>` : ''}
  ${(c.food.length || c.train.length) && !opt.noRecs ? `<div class="ibc-r">${c.food.length ? `<div><b>🍽️ ${opt.doctor ? 'تعديل التغذية' : 'في الأكل'}</b><ul>${c.food.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}${c.train.length ? `<div><b>🏋️ ${opt.doctor ? 'تعديل التمرين' : 'في التمرين'}</b><ul>${c.train.map(x => `<li>${x}</li>`).join('')}</ul></div>` : ''}</div>` : ''}
  <p class="ibc-n">الفروق الصغيرة (زي أقل من نص كيلو عضل أو ١٪ دهون) ممكن تكون فرق قياس. للمقارنة الصح: نفس الجهاز، الصبح، على الريق، بعد الحمام، ومن غير تمرين قبلها.</p></div>`;
}
function chartSVG(list) { // one small chart per measure (own scale) so the trend is visible
  const L = list.map(norm).filter(Boolean).filter(m => m.d).sort((a, b) => a.d < b.d ? -1 : 1); if (L.length < 2) return '';
  const t0 = new Date(L[0].d).getTime(), t1 = new Date(L[L.length - 1].d).getTime();
  const one = (k, name, col, goodDown) => { const P = L.filter(m => m[k] != null); if (P.length < 2) return '';
    const W = 300, H = 150, pl = 30, pr = 30, pt = 30, pb = 26, vs = P.map(m => m[k]); let lo = Math.min(...vs), hi = Math.max(...vs); const pad = Math.max((hi - lo) * 0.25, 0.6); lo -= pad; hi += pad;
    const X = d => pl + (W - pl - pr) * (t1 > t0 ? (new Date(d).getTime() - t0) / (t1 - t0) : 0.5), Y = v => pt + (H - pt - pb) * (1 - (v - lo) / (hi - lo));
    const d = vs[vs.length - 1] - vs[0], g = Math.abs(d) < NOISE[k] ? '#667' : (d < 0) === goodDown ? '#1d7a3e' : '#c0392b';
    const pts = P.map(m => [X(m.d), Y(m[k])]);
    return `<div class="ibmini"><div class="ibmh"><b style="color:${col}">${name}</b><span style="color:${g}">${sg(d)} كجم</span></div><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${name}">
      <polyline fill="none" stroke="${col}" stroke-width="3" stroke-linejoin="round" points="${pts.map(p => p.join(',')).join(' ')}"/>
      ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="#fff" stroke="${col}" stroke-width="2.5"/>${i === 0 || i === pts.length - 1 ? `<text x="${p[0]}" y="${p[1] - 10}" font-size="15" font-weight="700" text-anchor="middle" fill="#123" direction="ltr" unicode-bidi="plaintext">${f1(P[i][k])}</text>` : ''}`).join('')}
      ${[P[0], P[P.length - 1]].map((m, i) => `<text x="${i ? W - 4 : 4}" y="${H - 6}" font-size="12" text-anchor="${i ? 'end' : 'start'}" fill="#678" direction="ltr" unicode-bidi="plaintext">${AR((new Date(m.d).getMonth() + 1) + '/' + new Date(m.d).getDate()).split('/').reverse().join('/')}</text>`).join('')}</svg></div>`; };
  return `<div class="ibcharts">${one('w', 'الوزن', '#259D4E', true)}${one('smm', 'العضل', '#2f6fd6', false)}${one('bfm', 'الدهون', '#e07b39', true)}</div>`;
}
function historyHTML(list, opt) {
  opt = opt || {}; const L = list.slice().sort((a, b) => (a.d < b.d ? 1 : -1));
  return `<table class="ibh-t"><tr><th>التاريخ</th><th>الوزن</th><th>العضل</th><th>الدهون٪</th><th>الأحشاء</th>${opt.del ? '<th></th>' : ''}</tr>${L.map(m => `<tr><td>${dateTxt(m.d)}</td><td>${m.w ? f1(+m.w) : '—'}</td><td>${m.smm ? f1(+m.smm) : '—'}</td><td>${m.pbf ? f1(+m.pbf) : (m.bfm && m.w ? f1(m.bfm / m.w * 100) : '—')}</td><td>${m.vfl ? AR(Math.round(m.vfl)) : '—'}</td>${opt.del ? `<td><button type="button" class="ibh-del" data-d="${m.d}" aria-label="امسح القياس ده">✕</button></td>` : ''}</tr>`).join('')}</table>`;
}
function upsert(list, m) { const L = (list || []).filter(x => x.d !== m.d); L.push(m); L.sort((a, b) => (a.d < b.d ? -1 : 1)); return L.slice(-60); }
const API = { compare, reportHTML, reportParts, chartSVG, historyHTML, upsert, norm, daysBetween, NOISE };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.NFIB = API;
})(typeof window !== 'undefined' ? window : globalThis);
