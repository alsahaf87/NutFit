/* NutFit — reminders: (1) «تذكيراتي» centre on today.html (#rem); (2) a friendly invite for new visitors on every page.
   Uses NFPUSH (push.js). Medicine NAMES stay in localStorage (nf_meds); the server only gets the times. */
(function () {
'use strict';
const P = window.NFPUSH, $ = id => document.getElementById(id);
if (!P) return;
const AR = s => String(s).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const ls = { get: (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const hm2s = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const s2hm = s => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? (+m[1]) * 60 + (+m[2]) : null; };
const nice = s => { const m = s2hm(s); if (m == null) return s; const h = Math.floor(m / 60), mm = m % 60; return AR(`${h % 12 || 12}${mm ? ':' + String(mm).padStart(2, '0') : ''}`) + (h < 12 ? ' ص' : ' م'); };
const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const DEF = { water: { on: true, from: 9, to: 22, every: 120 }, walk: true, t: '18:00', food: { on: true, hm: '21:00' }, weigh: { on: true, dow: 5, hm: '09:00' } };
const meds = () => ls.get('nf_meds', []).filter(m => m && m.n && Array.isArray(m.t));
const medTimes = () => [...new Set(meds().flatMap(m => m.t))].sort();
async function saveAll(o) { const sub = await P.subscribe(); const r = await P.save(sub, Object.assign({ goal: (ls.get('nf_steps', {}).p || {}).g || 7000 }, o)); ls.set('nf_rem_on', 1); return r; }

/* ================= (1) reminder centre on today.html ================= */
const box = $('rem');
if (box) {
  const st = t => { $('remSt').textContent = t || ''; };
  const ids = ['rW', 'rK', 'rF', 'rG', 'rM'];
  const showOpts = () => ids.forEach(id => { const row = $(id).closest('.remrow'), o = row.querySelector('.remo'); if (o) o.hidden = !$(id).checked; row.classList.toggle('on', $(id).checked); });
  const drawMeds = () => { const L = meds();
    $('rMl').innerHTML = L.length ? L.map((m, i) => `<div class="remmed"><b>💊 ${m.n.replace(/[<>&"']/g, '')}</b><span>${m.t.map(nice).join(' · ')}</span><button type="button" data-del="${i}" aria-label="امسح">✕</button></div>`).join('') : '<p class="note">لسه مفيش أدوية. اكتب اسم الدوا وميعاده واضغط «أضف». لو بتاخده أكتر من مرة، ضيفه بكل ميعاد.</p>';
    const q = new URLSearchParams(location.search).get('med'), log = ls.get('nf_medlog', {}), d = today();
    if (q != null && /^\d+$/.test(q)) { const t = hm2s(+q), due = L.filter(m => m.t.includes(t)); if (due.length) { const done = (log[d] || []).includes(t);
      $('rMdue').hidden = false; $('rMdue').innerHTML = `⏰ ميعاد <b>${nice(t)}</b>: ${due.map(m => '<b>' + m.n.replace(/[<>&"']/g, '') + '</b>').join('، ')} ${done ? '<span class="remok">✅ اتسجّل إنك خدته</span>' : `<button type="button" class="btn" id="rMtook">✅ خدته</button>`}`;
      const b = $('rMtook'); if (b) b.onclick = () => { log[d] = [...new Set([...(log[d] || []), t])]; Object.keys(log).sort().slice(0, -14).forEach(k => delete log[k]); ls.set('nf_medlog', log); drawMeds(); }; } } };
  let busy = false, pend = false;
  async function save(msg) {
    if (busy) { pend = true; return; } busy = true; st('⏳ بنحفظ…');
    try {
      const mt = medTimes(); if ($('rM').checked && !mt.length) { $('rM').checked = false; showOpts(); }
      const anyOn = ids.some(id => $(id).checked);
      if (!anyOn) { const sub = await P.getSub(); if (sub) await P.save(sub, { walk: false, t: $('rKt').value || '18:00', water: { on: false, from: +$('rWf').value, to: +$('rWt').value, every: +$('rWe').value }, meds: { on: false, times: mt }, food: { on: false, hm: $('rFt').value }, weigh: { on: false, dow: +$('rGd').value, hm: $('rGt').value }, shot: { on: false } }); try { const g = JSON.parse(localStorage.getItem('nf_glp1')); if (g && g.rem) { g.rem = false; localStorage.setItem('nf_glp1', JSON.stringify(g)); } } catch (e) { } st('⏸️ كل التذكيرات متوقفة.'); return; }
      if (+$('rWt').value <= +$('rWf').value) $('rWt').value = Math.min(24, +$('rWf').value + 1);
      await saveAll({ t: $('rKt').value || '18:00', walk: $('rK').checked, water: { on: $('rW').checked, from: +$('rWf').value, to: +$('rWt').value, every: +$('rWe').value }, meds: { on: $('rM').checked, times: mt }, food: { on: $('rF').checked, hm: $('rFt').value || '21:00' }, weigh: { on: $('rG').checked, dow: +$('rGd').value, hm: $('rGt').value || '09:00' } });
      st(msg || '✅ اتحفظ. التذكيرات هتوصلك في مواعيدها.');
    } catch (e) { st(e && e.message === 'denied' ? '🔕 الإشعارات مقفولة من المتصفح. افتح إعدادات الموقع في المتصفح واسمح بالإشعارات، وبعدين جرّب تاني.' : 'ماقدرناش نحفظ دلوقتي. اتأكد من النت وجرّب تاني.'); await load(); }
    finally { busy = false; if (pend) { pend = false; save(msg); } }
  }
  async function load() {
    drawMeds();
    if (P.needInstall) { $('remIos').hidden = false; ids.forEach(id => $(id).disabled = true); $('rTest').disabled = true; $('rOff').hidden = true; showOpts(); return; }
    if (!P.ok) { st('متصفحك مش بيدعم الإشعارات. جرّب كروم أو سفاري حديث.'); ids.forEach(id => $(id).disabled = true); showOpts(); return; }
    const pr = Notification.permission === 'granted' ? await P.prefs() : null, x = pr && pr.prefs;
    if (x) { const w = x.water || {}; $('rW').checked = !!w.on; if (w.from) $('rWf').value = w.from; if (w.to) $('rWt').value = w.to; if (w.every) $('rWe').value = w.every;
      $('rK').checked = x.walk !== false; if (pr.hm != null) $('rKt').value = hm2s(pr.hm);
      $('rF').checked = !!(x.food && x.food.on); if (x.food) $('rFt').value = hm2s(x.food.hm);
      $('rG').checked = !!(x.weigh && x.weigh.on); if (x.weigh) { $('rGd').value = x.weigh.dow; $('rGt').value = hm2s(x.weigh.hm); }
      $('rM').checked = !!(x.meds && x.meds.on); st('🔔 التذكيرات مفعّلة على الموبايل ده.'); ls.set('nf_rem_on', 1); }
    else { ids.forEach(id => $(id).checked = false); st(Notification.permission === 'denied' ? '🔕 الإشعارات مقفولة من إعدادات المتصفح للموقع ده.' : 'التذكيرات مش مفعّلة. اختار اللي يناسبك.'); }
    showOpts();
  }
  ids.forEach(id => $(id).addEventListener('change', () => { showOpts(); if (id === 'rM' && $(id).checked && !medTimes().length) { $(id).checked = false; showOpts(); st('ضيف دوا واحد على الأقل بميعاده الأول.'); $('rMn').focus(); return; } save(); }));
  ['rWf', 'rWt', 'rWe', 'rKt', 'rFt', 'rGd', 'rGt'].forEach(id => $(id).addEventListener('change', () => { if (ids.some(k => $(k).checked)) save(); }));
  $('rMf').addEventListener('submit', e => { e.preventDefault(); const n = $('rMn').value.trim().slice(0, 40), t = $('rMt').value; if (!n) { st('اكتب اسم الدوا.'); $('rMn').focus(); return; } if (s2hm(t) == null) { st('اختار الميعاد.'); return; }
    if (medTimes().length >= 12 && !medTimes().includes(t)) { st('أقصى حاجة ١٢ ميعاد مختلف في اليوم.'); return; }
    const L = meds(); if (L.length >= 20 && !L.some(m => m.n === n)) { st('أقصى حاجة ٢٠ دوا.'); return; }
    const ex = L.find(m => m.n === n); if (ex) { if (!ex.t.includes(t)) ex.t.push(t); ex.t.sort(); } else L.push({ n, t: [t] });
    ls.set('nf_meds', L); $('rMn').value = ''; drawMeds(); $('rM').checked = true; showOpts(); save('✅ اتضاف الدوا، وهيوصلك تذكير في ميعاده.'); });
  $('rMl').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (!b) return; const L = meds(); L.splice(+b.dataset.del, 1); ls.set('nf_meds', L); drawMeds(); if (!L.length) $('rM').checked = false; showOpts(); if (ids.some(k => $(k).checked) || ls.get('nf_rem_on', 0)) save('اتمسح الدوا.'); });
  $('rTest').addEventListener('click', async () => { st('⏳ بنبعت…'); try { let sub = await P.getSub(); if (!sub) { if (!ids.some(k => $(k).checked)) { $('rW').checked = $('rK').checked = true; showOpts(); } await save(); sub = await P.getSub(); } if (!sub) return;
    const r = await fetch('/api/push/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }); st(r.ok ? '✅ اتبعت! بص على إشعارات موبايلك.' : 'ماوصلش. وقّف التذكيرات وفعّلها تاني.'); } catch (e) { st('ماقدرناش نبعت دلوقتي.'); } });
  $('rOff').addEventListener('click', () => { ids.forEach(id => $(id).checked = false); showOpts(); save(); });
  load();
}

/* ================= (2) invite new visitors ================= */
(function invite() {
  if (/\/(admin|clinic|lift|reps|diary|plate|labs|inbody|steps|hiit|book)(\.html)?$/.test(location.pathname) || box) return; // private pages & pages where people are mid-task (logging, camera, forms)
  if (!P.ok && !P.needInstall) return;
  if (ls.get('nf_rem_on', 0) || (P.ok && Notification.permission === 'denied')) return;
  const A = ls.get('nf_rem_ask', { n: 0, t: 0, v: 0 }); A.v = (A.v || 0) + 1; ls.set('nf_rem_ask', A);
  if (A.n >= 3 || Date.now() - (A.t || 0) < 4 * 864e5) return;                          // at most 3 times, 4+ days apart
  const delay = A.v >= 2 ? 6000 : 14000;                                                  // first visit: give them time to look around
  let lastAct = 0, tries = 0; ['pointerdown', 'keydown', 'input', 'scroll', 'touchstart'].forEach(ev => addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true, capture: true }));
  const busy = () => { const a = document.activeElement; return Date.now() - lastAct < 6000 || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) || document.querySelector('.nfrem, dialog[open], .dsheet:not([hidden]), [aria-modal="true"]:not([hidden])'); };
  const tryShow = () => { if (document.hidden) return setTimeout(tryShow, 4000); if (busy()) { if (++tries < 18) setTimeout(tryShow, 5000); return; } show(); };
  async function show() {
    if (P.ok && Notification.permission === 'granted' && await P.getSub().catch(() => null)) { ls.set('nf_rem_on', 1); return; }
    A.n++; A.t = Date.now(); ls.set('nf_rem_ask', A);
    const el = document.createElement('div'); el.className = 'nfrem'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'تفعيل التذكيرات');
    const ios = P.needInstall;
    el.innerHTML = `<div class="nfremb"><button type="button" class="nfremx" aria-label="اقفل">✕</button>
      <div class="nfremh"><img src="/assets/brand/icon-192.png" alt="" width="44" height="44"><div><b>خلّي NutFit يفكّرك 🔔</b><small>تذكيرات بسيطة توصلك على موبايلك وتساعدك تلتزم.</small></div></div>
      ${ios ? `<p class="nfremi">📱 على الآيفون، التذكيرات بتشتغل لما الموقع يبقى على الشاشة الرئيسية:<br>١. اضغط زرار المشاركة <b>⬆️</b> تحت.<br>٢. اختار «<b>إضافة إلى الشاشة الرئيسية</b>».<br>٣. افتح NutFit من الأيقونة، وهنفكّرك تفعّل التذكيرات.</p><button type="button" class="btn nfremok">تمام 👍</button>`
      : `<div class="nfreml"><label><input type="checkbox" data-k="water" checked> 💧 اشرب مية <small>كل ساعتين من ٩ ص لـ ١٠ م</small></label>
      <label><input type="checkbox" data-k="walk" checked> 🚶 امشي <small>كل يوم ٦ م</small></label>
      <label><input type="checkbox" data-k="food" checked> 🍽️ سجّل أكلك <small>كل يوم ٩ م</small></label>
      <label><input type="checkbox" data-k="weigh" checked> ⚖️ اتوزن <small>كل جمعة ٩ ص</small></label>
      <a href="/today#rem" class="nfremmed">💊 عايز تذكير بمواعيد أدويتك؟ ضيفها من هنا ←</a></div>
      <p class="nfremm" role="status"></p>
      <div class="nfrema"><button type="button" class="btn nfremgo">🔔 فعّل التذكيرات</button><button type="button" class="btn ghost nfremlater">بعدين</button></div>
      <small class="nfremn">تقدر تغيّر المواعيد أو توقفها في أي وقت من «يومي» ← تذكيراتي.</small>`}</div>`;
    document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('in'));
    const close = () => { el.classList.remove('in'); setTimeout(() => el.remove(), 300); };
    el.querySelector('.nfremx').onclick = close; const ok = el.querySelector('.nfremok'); if (ok) ok.onclick = close; const lt = el.querySelector('.nfremlater'); if (lt) lt.onclick = close;
    const go = el.querySelector('.nfremgo');
    if (go) go.onclick = async () => { const on = k => el.querySelector(`[data-k="${k}"]`).checked, m = el.querySelector('.nfremm');
      if (!['water', 'walk', 'food', 'weigh'].some(on)) { m.textContent = 'اختار تذكير واحد على الأقل.'; return; }
      go.disabled = true; m.textContent = '⏳ وافق على الإشعارات من الرسالة اللي هتظهر…';
      try { await saveAll({ t: DEF.t, walk: on('walk'), water: Object.assign({}, DEF.water, { on: on('water') }), food: Object.assign({}, DEF.food, { on: on('food') }), weigh: Object.assign({}, DEF.weigh, { on: on('weigh') }), meds: { on: false, times: medTimes() } });
        m.textContent = '✅ تمام! التذكيرات اتفعّلت.'; ls.set('nf_rem_ask', Object.assign(A, { n: 9 }));
        try { const sub = await P.getSub(); if (sub) fetch('/api/push/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }); } catch (_) { }
        setTimeout(close, 1800);
      } catch (e) { go.disabled = false; m.textContent = e && e.message === 'denied' ? 'الإشعارات اترفضت. تقدر تفعّلها بعدين من إعدادات المتصفح ← الموقع ← الإشعارات.' : 'ماقدرناش نفعّلها دلوقتي. جرّب تاني بعد شوية.'; } };
  }
  setTimeout(tryShow, delay);
})();
})();
