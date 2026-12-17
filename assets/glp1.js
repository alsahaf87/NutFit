/* NutFit — «رفيق حقن التخسيس» (glp1.html). Everything stays on the device (localStorage nf_glp1 + the shared weight/water/diary).
   Missed-dose rules follow the US prescribing information: tirzepatide 4 days (96 h), semaglutide 5 days (120 h), liraglutide daily (>3 days missed → doctor). */
(function () {
'use strict';
const D = window.NFD, $ = id => document.getElementById(id);
if (!D || !$('dash')) return;
const KEY = 'nf_glp1';
const A = (n, dec) => Number(n || 0).toLocaleString('ar-EG', { minimumFractionDigits: 0, maximumFractionDigits: dec == null ? 1 : dec });
const DR = {
  mj: { n: 'مونجارو', f: 'w', doses: [2.5, 5, 7.5, 10, 12.5, 15], win: 96 },
  oz: { n: 'أوزمبك', f: 'w', doses: [0.25, 0.5, 1, 2], win: 120 },
  wg: { n: 'ويجوفي', f: 'w', doses: [0.25, 0.5, 1, 1.7, 2.4], win: 120 },
  sx: { n: 'ساكسندا', f: 'd', doses: [0.6, 1.2, 1.8, 2.4, 3], win: null },
  ot: { n: 'حقنة تانية', f: 'w', doses: [], win: null }
};
const DAYS = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];
const SITES = ['بطن يمين', 'بطن شمال', 'فخذ يمين', 'فخذ شمال', 'دراع يمين', 'دراع شمال'];
const LV = ['', 'خفيف', 'متوسط', 'شديد'];
const SYM = {
  nau: ['🤢 الغثيان', ['كُل وجبات صغيرة كل ٣–٤ ساعات، ووقف أول ما تحس بالشبع.', 'قلل الدسم والمقلي والحلويات، والأكل البارد أو قليل الريحة بيبقى أسهل.', 'جرّب شاي زنجبيل أو نعناع، وماتنامش على طول بعد الأكل.']],
  vom: ['🤮 الترجيع', ['اشرب رشفات صغيرة من المية أو محلول الجفاف كل شوية بدل كمية كبيرة مرة واحدة.', 'ارجع للأكل بالتدريج: حاجات خفيفة زي التوست والرز والزبادي.', 'لو مش قادر تحتفظ بالسوايل، أو البول قليل وغامق، كلّم دكتورك فورًا.']],
  dia: ['💧 الإسهال', ['عوّض السوايل بمية ومحلول أملاح.', 'قلل الدسم والسكريات، والحلويات «الدايت» اللي فيها سوربيتول، واللبن لو بيتعبك.', 'كُل أكل خفيف زي الرز والموز والبطاطس المسلوقة لحد ما تتحسن.']],
  con: ['🚽 الإمساك', ['زوّد المية على مدار اليوم.', 'زوّد الألياف بالتدريج: خضار وفاكهة وشوفان وبقوليات.', 'امشي كل يوم، ولو استمر اسأل الصيدلي عن ملين مناسب.']],
  hb: ['🔥 الحرقان والارتجاع', ['قسّم أكلك على وجبات صغيرة.', 'ماتنامش قبل ما يعدّي ٣ ساعات على آخر وجبة، وارفع راسك وانت نايم.', 'قلل المقلي والحار والقهوة والمشروبات الغازية.']],
  tir: ['😴 التعب والإرهاق', ['غالبًا من قلة الأكل والسوايل: اتأكد من البروتين والمية.', 'ماتسيبش وجبات، وخلّي في كل وجبة بروتين.', 'لو التعب مستمر اعمل تحاليل: صورة دم، وفيريتين، وفيتامين د وB12، والغدة.']],
  app: ['🍽️ مافيش نفس خالص', ['ماتسيبش الوجبات حتى لو صغيرة، وابدأ بالبروتين.', 'لو صعب تاكل: زبادي يوناني أو لبن أو مشروب بروتين.', 'لو بقالك فترة بتاكل قليل جدًا، كلّم دكتورك أو د. محمد عشان مايحصلش نقص في الفيتامينات والعضل.']],
  diz: ['💫 الدوخة', ['اشرب كفاية، وقوم من النوم أو القعدة ببطء.', 'لو بتاخد إنسولين أو أدوية سكر تانية: قيس السكر، ممكن يكون هبوط.', 'لو بتاخد أدوية ضغط، الضغط ممكن يقل مع نزول الوزن: كلّم دكتورك.']],
  hair: ['💇 تساقط الشعر', ['غالبًا مؤقت، ومرتبط بسرعة نزول الوزن وقلة البروتين.', 'ركّز على البروتين والحديد والزنك.', 'اعمل تحليل فيريتين وفيتامين د، و<a href="labs.html">صوّر تحاليلك هنا</a>.']]
};

const get = () => { const g = D.get(KEY, null); return g && typeof g === 'object' ? g : null; };
let G = get();
const save = () => { D.set(KEY, G); };
const today = () => D.dk();
const pad = n => String(n).padStart(2, '0');
const AD = s => String(s).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const nice = hm => { const [h, m] = hm.split(':').map(Number); return AD(`${h % 12 || 12}`) + (m ? ':' + AD(pad(m)) : '') + (h < 12 ? ' ص' : ' م'); };
const dshort = t => { const d = new Date(t); return `<span>${DAYS[d.getDay()]}</span> <span>${A(d.getDate())}/${A(d.getMonth() + 1)}</span>`; };
const sp = x => `<span>${x}</span>`;
const doseTxt = d => d > 0 ? `${A(d, 2)} مجم` : 'جرعة تانية';
const r5 = x => Math.round(x / 5) * 5;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------------- setup form ---------------- */
function fillDoses(drug, cur) {
  const sel = $('g1dose'), L = (DR[drug] || {}).doses || [];
  sel.innerHTML = L.map(d => `<option value="${d}">${doseTxt(d)}</option>`).join('') + '<option value="0">جرعة تانية</option>';
  if (cur != null && [...sel.options].some(o => +o.value === +cur)) sel.value = String(cur);
  const daily = (DR[drug] || {}).f === 'd';
  $('g1dayw').hidden = daily;
  $('g1lastw').firstChild.textContent = daily ? 'آخر جرعة خدتها إمتى؟' : 'آخر حقنة خدتها إمتى؟';
}
function showSetup() {
  $('setup').hidden = false; $('dash').hidden = true;
  const p = D.profile(), W = D.weightLog();
  const g = G || {};
  $('g1drug').value = g.drug || '';
  fillDoses(g.drug || 'mj', g.dose);
  $('g1day').value = String(g.dow != null ? g.dow : new Date().getDay());
  $('g1hm').value = g.hm || '20:00';
  $('g1start').value = g.start || '';
  $('g1w0').value = g.w0 || '';
  $('g1w').value = (W.length ? W[W.length - 1].w : (D.hasProfile() ? p.w : '')) || '';
  $('g1h').value = g.h || (D.hasProfile() ? p.h : '') || '';
  $('g1sex').value = g.sex || p.sex || 'm';
  const last = g.log && g.log.length ? g.log[g.log.length - 1].t : null;
  $('g1last').value = last ? D.dk(new Date(last)) : '';
  $('g1last').max = $('g1start').max = today();
}
$('g1drug').addEventListener('change', e => fillDoses(e.target.value));
$('g1f').addEventListener('submit', e => {
  e.preventDefault();
  const err = $('g1err'); err.textContent = '';
  const drug = $('g1drug').value, w = D.num($('g1w').value), h = D.num($('g1h').value), w0 = D.num($('g1w0').value);
  if (!DR[drug]) { err.textContent = 'اختار نوع الحقنة.'; return; }
  if (!(w >= 35 && w <= 300)) { err.textContent = 'اكتب وزنك بالكيلو (بين ٣٥ و٣٠٠).'; return; }
  if (!(h >= 120 && h <= 230)) { err.textContent = 'اكتب طولك بالسنتيمتر (بين ١٢٠ و٢٣٠).'; return; }
  if ($('g1w0').value.trim() && !(w0 >= 35 && w0 <= 350)) { err.textContent = 'وزنك قبل ما تبدأ مش مظبوط.'; return; }
  const old = G || {};
  G = Object.assign(old, { drug, dose: +$('g1dose').value, dow: +$('g1day').value, hm: $('g1hm').value || '20:00', start: $('g1start').value || old.start || today(), w0: w0 || old.w0 || w, h, sex: $('g1sex').value });
  G.log = Array.isArray(G.log) ? G.log : []; G.sym = G.sym || {}; G.ck = G.ck || {};
  const lv = $('g1last').value;
  if (lv && !G.log.length) { const [hh, mm] = G.hm.split(':').map(Number); const [y, mo, d] = lv.split('-').map(Number); const t = new Date(y, mo - 1, d, hh, mm).getTime(); if (t <= Date.now()) G.log.push({ t, d: G.dose, s: null }); }
  save();
  const W = D.weightLog(); if (!W.length || Math.abs(W[W.length - 1].w - w) > 0.05) D.addWeight(w);
  const p = D.get('nut-calc', {}); if (p && typeof p === 'object' && !p.h) { p.h = h; p.sex = p.sex || G.sex; D.set('nut-calc', p); }
  if (G.rem) setRem(true, true);
  render(); scrollTo({ top: $('dash').offsetTop - 70, behavior: 'smooth' });
});
$('g1editBtn').addEventListener('click', () => { showSetup(); scrollTo({ top: $('setup').offsetTop - 70, behavior: 'smooth' }); });

/* ---------------- schedule ---------------- */
function lastSlot(now) {
  const [h, m] = G.hm.split(':').map(Number), s = new Date(now); s.setHours(h, m, 0, 0);
  if (DR[G.drug].f === 'd') { if (s > now) s.setDate(s.getDate() - 1); return s; }
  s.setDate(s.getDate() - ((s.getDay() - G.dow + 7) % 7)); if (s > now) s.setDate(s.getDate() - 7); return s;
}
const lastDose = () => G.log.length ? G.log[G.log.length - 1].t : 0;
function cd(ms) {
  ms = Math.max(0, ms); const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4);
  const u = (n, l) => `<span><b>${A(n)}</b><small>${l}</small></span>`;
  return d ? u(d, 'أيام') + u(h, 'ساعات') : u(h, 'ساعات') + u(m, 'دقايق');
}
function renderDose() {
  const dr = DR[G.drug], now = new Date(), daily = dr.f === 'd', S = lastSlot(now), period = daily ? 864e5 : 7 * 864e5, N = new Date(S.getTime() + period);
  const L = lastDose(), taken = L && L > S.getTime() - period / 2, since = L ? (now - L) / 36e5 : null;
  $('g1med').innerHTML = `<b>${dr.n}</b> · ${sp(doseTxt(G.dose))} · ${sp(daily ? 'كل يوم' : 'كل ' + DAYS[G.dow])} ${sp(nice(G.hm))}`;
  const rule = $('g1rule'); rule.hidden = true; rule.className = 'g1rule';
  const late = (now - S) / 36e5;
  let head;
  if (taken || !L) {
    const label = daily ? 'جرعتك الجاية' : 'حقنتك الجاية';
    head = `<p>${taken ? (daily ? '✅ خدت جرعتك' : '✅ خدت حقنة الأسبوع ده') : ''}</p><small>${sp(label + ':')} ${sp(daily ? (N.getDate() === now.getDate() ? 'النهارده' : 'بكره') : DAYS[N.getDay()])} ${sp(nice(G.hm))}</small><div class="g1cd">${cd(N - now)}</div>`;
    if (!L && late < 24 && late >= 0 && !daily) head = `<p>⏰ النهارده ميعاد حقنتك</p><small>لو خدتها دوس «خدت الحقنة» تحت.</small>`;
  } else {
    head = `<p>⏰ ${daily ? 'ميعاد جرعة النهارده' : 'ميعاد حقنتك'}${late >= 1 ? ` فات من ${late >= 48 ? A(Math.floor(late / 24)) + ' أيام' : A(Math.floor(late)) + (Math.floor(late) >= 3 && Math.floor(late) <= 10 ? ' ساعات' : ' ساعة')}` : ''}</p><small>${sp(daily ? 'النهارده' : DAYS[S.getDay()])} ${sp(nice(G.hm))}</small>`;
    let msg = '';
    if (daily) {
      if (since != null && since > 3 * 24 + 24) msg = `<b>فاتك أكتر من ٣ أيام.</b> كلّم دكتورك قبل ما ترجع، لأنك غالبًا هتحتاج تبدأ من جرعة أقل عشان الأعراض.`;
      else if (late >= 12) msg = `لو نسيت جرعة امبارح: ماتاخدش جرعتين. خد جرعة النهارده في ميعادها العادي.`;
    } else if (late >= 1) {
      const win = dr.win;
      if (!win) msg = 'فاتك ميعاد الحقنة. راجع النشرة أو اسأل دكتورك أو الصيدلي تعمل إيه.';
      else if (late <= win) { msg = `<b>لسه في الوقت المسموح (${A(win / 24)} أيام).</b> خدها دلوقتي، والجاية في ميعادها العادي يوم ${DAYS[G.dow]}.`; rule.classList.add('ok'); }
      else { msg = `<b>عدّى أكتر من ${A(win / 24)} أيام على الميعاد: ماتاخدهاش.</b> فوّت الجرعة دي، وخد الجاية في ميعادها العادي يوم ${DAYS[G.dow]}.`; rule.classList.add('bad'); }
      if (since != null && since > 14 * 24) msg += `<br>فاتك أكتر من جرعة ورا بعض: كلّم دكتورك قبل ما ترجع، ممكن تحتاج تبدأ بجرعة أقل عشان الأعراض.`;
    }
    if (msg) { rule.innerHTML = `<p>${msg}</p><p>⚠️ ماتاخدش جرعتين علشان تعوّض اللي فاتت.</p>`; rule.hidden = false; }
  }
  $('g1next').innerHTML = head;
  // injection site: suggest the next one in rotation
  const ls = [...G.log].reverse().find(x => x.s != null), sug = ls ? (ls.s + 1) % SITES.length : 0;
  if (renderDose.site == null) renderDose.site = sug;
  $('g1sites').innerHTML = SITES.map((s, i) => `<button type="button" data-site="${i}" aria-pressed="${i === renderDose.site}">${s}${i === sug ? ' <em>المقترح</em>' : ''}</button>`).join('');
  $('g1took').textContent = daily ? '✅ خدت الجرعة' : '✅ خدت الحقنة';
  const LG = G.log.slice(-12).reverse();
  $('g1log').innerHTML = LG.length ? LG.map((x, j) => `<li><span>${dshort(x.t)} · ${sp(nice(pad(new Date(x.t).getHours()) + ':' + pad(new Date(x.t).getMinutes())))}</span><span>${sp(doseTxt(x.d))}${x.s != null ? ' · ' + sp(SITES[x.s]) : ''}</span><button type="button" data-del="${G.log.length - 1 - j}" aria-label="امسح">×</button></li>`).join('') : '<li class="g1empty">لسه مافيش حقن متسجّلة.</li>';
}
$('g1sites').addEventListener('click', e => { const b = e.target.closest('[data-site]'); if (!b) return; renderDose.site = +b.dataset.site; renderDose(); });
$('g1took').addEventListener('click', () => {
  const L = lastDose(), daily = DR[G.drug].f === 'd', h = L ? (Date.now() - L) / 36e5 : 1e9;
  if (h < (daily ? 12 : 72) && !confirm(`انت مسجّل جرعة من ${A(Math.max(1, Math.round(h)))} ساعة. متأكد إنك خدت جرعة تانية؟`)) return;
  G.log.push({ t: Date.now(), d: G.dose, s: renderDose.site }); if (G.log.length > 200) G.log = G.log.slice(-200);
  save(); renderDose.site = null; renderDose();
  $('g1tookMsg').textContent = daily ? '👌 اتسجّلت. ماتنساش البروتين والمية النهارده.' : '👌 اتسجّلت. أول يومين بعد الحقنة كُل وجبات صغيرة وخفيفة، واشرب مية كفاية.';
});
$('g1log').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (!b) return; if (!confirm('تمسح الحقنة دي من السجل؟')) return; G.log.splice(+b.dataset.del, 1); save(); renderDose(); });

/* ---------------- reminder (Web Push, weekly or daily; generic text, no drug name) ---------------- */
const P = window.NFPUSH;
async function setRem(on, quiet) {
  const st = $('g1remSt'); st.textContent = '';
  if (!P || !P.ok) { st.textContent = 'المتصفح ده مش بيدعم الإشعارات.'; $('g1remOn').checked = false; return; }
  if (on && P.needInstall) { $('g1ios').hidden = false; $('g1remOn').checked = false; return; }
  try {
    const sub = on ? await P.subscribe() : await P.getSub();
    if (sub) await P.save(sub, { shot: { on: !!on, dow: DR[G.drug].f === 'd' ? 7 : G.dow, hm: G.hm } });
    G.rem = !!on; save();
    if (!quiet) st.textContent = on ? `🔔 تمام، هنفكّرك ${DR[G.drug].f === 'd' ? 'كل يوم' : 'كل ' + DAYS[G.dow]} الساعة ${nice(G.hm)}.` : '⏸️ وقفنا تذكير الحقنة.';
  } catch (e) {
    $('g1remOn').checked = false; G.rem = false; save();
    st.textContent = String(e && e.message) === 'denied' ? 'انت قافل الإشعارات للموقع. افتحها من إعدادات المتصفح وجرّب تاني.' : 'حصلت مشكلة، جرّب تاني كمان شوية.';
  }
}
$('g1remOn').addEventListener('change', e => setRem(e.target.checked));

/* ---------------- daily targets ---------------- */
function curW() { const W = D.weightLog(); return W.length ? +W[W.length - 1].w : +G.w0; }
function renderTargets() {
  const w = curW(), h = G.h / 100, bmi = w / (h * h), ibw = 25 * h * h, ref = bmi > 25 ? ibw + 0.4 * (w - ibw) : w;
  const lo = Math.max(60, r5(1.2 * ref)), hi = Math.max(lo, r5(1.6 * ref));
  G.p = lo;
  $('g1P').textContent = `${A(lo)}–${A(hi)} جم`;
  $('g1Pm').textContent = `${A(r5(lo / 4))}–${A(r5(lo / 3))} جم`;
  const t = D.targets(), wt = t.water;
  $('g1Wt').textContent = `${A(wt / 1000, 1)} لتر`;
  const pn = D.totals().p, wn = D.water();
  $('g1Pnow').textContent = `${A(Math.round(pn))} / ${A(lo)} جم`;
  $('g1Pbar').style.width = Math.min(100, pn / lo * 100) + '%';
  $('g1Wnow').textContent = `${A(wn)} / ${A(wt)} مل`;
  $('g1Wbar').style.width = Math.min(100, wn / wt * 100) + '%';
  $('g1Pnote').textContent = bmi > 25 ? `محسوب على ١٫٢–١٫٦ جم لكل كيلو من «وزنك المعدّل» (${A(Math.round(ref))} كجم)، لأن الحساب على الوزن الكامل مع زيادة الوزن بيطلّع رقم مبالغ فيه. لو عندك مرض في الكلى اسأل دكتورك قبل ما تزوّد البروتين.` : 'محسوب على ١٫٢–١٫٦ جم لكل كيلو من وزنك. لو عندك مرض في الكلى اسأل دكتورك قبل ما تزوّد البروتين.';
}
document.addEventListener('click', e => { const b = e.target.closest('[data-g1w]'); if (!b) return; D.addWater(+b.dataset.g1w); renderTargets(); });

/* ---------------- daily habits ---------------- */
function renderCheck() {
  const c = G.ck[today()] || {};
  document.querySelectorAll('#g1ck input').forEach(i => { i.checked = !!c[i.dataset.c]; });
  let n = 0; const seen = new Set();
  for (let i = 0; i < 7; i++) { const k = D.addDays(today(), -i); if ((G.ck[k] || {}).e) { n++; seen.add(k); } }
  D.lifts().sessions.forEach(s => { const k = D.dk(new Date(s.t)); if (!seen.has(k) && Date.now() - s.t < 7 * 864e5) { seen.add(k); n++; } });
  $('g1wk').innerHTML = `🏋️ تمارين المقاومة آخر ٧ أيام: <b>${A(n)} من ٣</b>${n >= 3 ? ' 👏' : ''}`;
}
$('g1ck').addEventListener('change', e => {
  const i = e.target; if (!i.dataset.c) return;
  const k = today(), c = G.ck[k] || {}; if (i.checked) c[i.dataset.c] = 1; else delete c[i.dataset.c];
  G.ck[k] = c; const ks = Object.keys(G.ck).sort(); while (ks.length > 120) delete G.ck[ks.shift()];
  save(); renderCheck();
});

/* ---------------- symptoms ---------------- */
function renderSym() {
  const s = G.sym[today()] || {};
  document.querySelectorAll('#g1syms .g1s').forEach(b => { const v = s[b.dataset.s] || 0; b.dataset.lv = v; b.setAttribute('aria-pressed', v > 0); b.querySelector('[data-lv]').textContent = LV[v]; });
  $('g1none').setAttribute('aria-pressed', !!s.none);
  const act = Object.keys(SYM).filter(k => s[k] > 0);
  const severe = act.some(k => s[k] >= 3);
  $('g1tips').innerHTML = (severe ? '<p class="g1sev">🚨 عندك عرض شديد. لو مش بيتحسن، أو لقيت أي علامة من «علامات الخطر» تحت، كلّم دكتورك فورًا.</p>' : '') +
    act.map(k => `<div class="g1tip"><h3>${SYM[k][0]}</h3><ul>${SYM[k][1].map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('') +
    (s.none ? '<p class="g1good">👏 حلو جدًا. كمّل على البروتين والمية.</p>' : '');
  $('red').classList.toggle('hot', severe);
  let h = '';
  for (let i = 6; i >= 0; i--) { const k = D.addDays(today(), -i), x = G.sym[k], [y, m, d] = k.split('-').map(Number), dt = new Date(y, m - 1, d);
    const mx = x ? Math.max(0, ...Object.keys(SYM).map(q => x[q] || 0)) : -1;
    h += `<span class="lv${mx}" title="${DAYS[dt.getDay()]}"><i></i><small>${DAYS[dt.getDay()]}</small></span>`; }
  $('g1dots').innerHTML = '<p>آخر ٧ أيام:</p><div>' + h + '</div>';
}
$('g1syms').addEventListener('click', e => {
  const b = e.target.closest('.g1s'); if (!b) return;
  const k = today(), s = G.sym[k] || {}; s[b.dataset.s] = ((s[b.dataset.s] || 0) + 1) % 4; if (!s[b.dataset.s]) delete s[b.dataset.s]; delete s.none;
  G.sym[k] = s; const ks = Object.keys(G.sym).sort(); while (ks.length > 120) delete G.sym[ks.shift()];
  save(); renderSym();
});
$('g1none').addEventListener('click', () => { G.sym[today()] = { none: 1 }; save(); renderSym(); });

/* ---------------- weight ---------------- */
function renderWeight() {
  const W = D.weightLog().filter(x => x.d >= G.start), w0 = +G.w0, now = curW(), lost = w0 - now, pct = lost / w0 * 100;
  const weeks = Math.max(0, (Date.now() - new Date(G.start).getTime()) / (7 * 864e5));
  let h = `<div><small>قبل الحقنة</small><b>${A(w0)} كجم</b></div><div><small>دلوقتي</small><b>${A(now)} كجم</b></div>`;
  h += `<div class="${lost > 0 ? 'down' : ''}"><small>${lost >= 0 ? 'نزلت' : 'زدت'}</small><b>${A(Math.abs(lost))} كجم</b><em>${A(Math.abs(pct))}٪</em></div>`;
  $('g1ws').innerHTML = h;
  const msg = [];
  const ms = [20, 15, 10, 5].find(x => pct >= x);
  if (ms) msg.push(`🎉 نزلت أكتر من ${A(ms)}٪ من وزنك. نزول ٥–١٠٪ بس بيحسّن السكر والضغط والدهون.`);
  // fast loss over the last ~4 weeks (risk of gallstones and muscle loss)
  const L = D.weightLog(), last = L[L.length - 1];
  if (last) { const cut = D.addDays(last.d, -35), old = L.find(x => x.d >= cut && x.d <= D.addDays(last.d, -21));
    if (old) { const wk = (Date.parse(last.d) - Date.parse(old.d)) / (7 * 864e5), rate = (old.w - last.w) / old.w * 100 / wk;
      if (rate > 1.5) msg.push(`⚠️ بتنزل حوالي ${A(rate)}٪ في الأسبوع، وده سريع. النزول السريع بيزوّد خطر حصوات المرارة وخسارة العضل: ركّز على البروتين وتمرين المقاومة، وكلّم دكتورك لو معاه تعب أو دوخة.`); } }
  if (!msg.length && weeks >= 12 && pct < 5) msg.push('لو بقالك ٣ شهور على العلاج ونزلت أقل من ٥٪ من وزنك، اتكلم مع دكتورك عن خطتك.');
  $('g1wMsg').innerHTML = msg.map(sp).join(' ');
  // sparkline
  const pts = W.slice(-24);
  if (pts.length >= 2) {
    const ws = pts.map(x => +x.w), mn = Math.min(...ws, w0) - 1, mx = Math.max(...ws, w0) + 1, X = i => 8 + i * (284 / (pts.length - 1)), Y = v => 8 + (mx - v) / (mx - mn) * 64;
    $('g1sp').innerHTML = `<svg viewBox="0 0 300 80" role="img" aria-label="رسم وزنك"><line x1="8" x2="292" y1="${Y(w0)}" y2="${Y(w0)}" class="b"/><polyline points="${pts.map((p, i) => X(i) + ',' + Y(p.w)).join(' ')}"/>${pts.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.w)}" r="3"/>`).join('')}</svg>`;
  } else $('g1sp').innerHTML = '';
}
$('g1wf').addEventListener('submit', e => {
  e.preventDefault(); const v = D.num($('g1wIn').value);
  if (!(v >= 35 && v <= 300)) { $('g1wMsg').textContent = 'اكتب وزنك بالكيلو، مثلًا ٨٥٫٥'; return; }
  D.addWeight(v); $('g1wIn').value = ''; renderWeight(); renderTargets();
});

/* ---------------- render ---------------- */
function render() {
  if (!G || !DR[G.drug] || !G.h) { showSetup(); return; }
  $('setup').hidden = true; $('dash').hidden = false;
  renderDose(); renderTargets(); renderCheck(); renderSym(); renderWeight();
  $('g1remOn').checked = !!G.rem;
}
render();
if (G && G.rem && P && P.ok) P.prefs().then(x => { if (x && x.prefs && x.prefs.shot && !x.prefs.shot.on) { G.rem = false; save(); $('g1remOn').checked = false; } }).catch(() => {});
setInterval(() => { if (G && !$('dash').hidden) renderDose(); }, 60000);
addEventListener('pageshow', e => { if (e.persisted && G) render(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && G && DR[G.drug]) { G = get() || G; renderDose(); renderTargets(); } });
})();
