/* NutFit — InBody history on the user's own phone (localStorage 'nf_ibhist') + comparison report + chart. Uses NFIB (ibcompare.js). */
(function () {
'use strict';
const $ = id => document.getElementById(id), I = window.NFIB, KEY = 'nf_ibhist';
if (!I || !$('ibh')) return;
const get = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]').filter(m => m && m.d && +m.w > 0); } catch (e) { return []; } };
const put = L => { try { localStorage.setItem(KEY, JSON.stringify(L)); } catch (e) { } };
const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const num = v => { const x = parseFloat(String(v == null ? '' : v).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(',', '.')); return isFinite(x) && x > 0 ? x : null; };
const sex = () => { try { const c = JSON.parse(localStorage.getItem('nut-calc') || '{}'); return c.sex === 'f' ? 'f' : 'm'; } catch (e) { return 'm'; } };
const goal = () => { try { const t = JSON.parse(localStorage.getItem('nf_targets') || '{}'); return t.goal === 'lose' ? 'lose' : t.goal === 'gain' || t.goal === 'muscle' ? 'gain' : ''; } catch (e) { return ''; } };
const dlabel = s => { const d = new Date(s + 'T12:00:00'); return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`.replace(/\d/g, x => '٠١٢٣٤٥٦٧٨٩'[x]); };

function render() {
  const L = get(); $('ibhn').textContent = L.length ? `(${String(L.length).replace(/\d/g, x => '٠١٢٣٤٥٦٧٨٩'[x])} قياس)` : '';
  $('ibhempty').hidden = L.length > 0; $('ibhbody').hidden = !L.length;
  if (!L.length) return;
  $('ibhlist').innerHTML = I.historyHTML(L, { del: true });
  const opts = L.map(m => `<option value="${m.d}">${dlabel(m.d)}</option>`).join('');
  const a = $('ibha'), b = $('ibhb'), va = a.value, vb = b.value; a.innerHTML = opts; b.innerHTML = opts;
  const keep = render.n === L.length && va !== vb; render.n = L.length;
  a.value = keep && L.some(m => m.d === va) ? va : (L[L.length - 2] || L[0]).d; b.value = keep && L.some(m => m.d === vb) ? vb : L[L.length - 1].d;
  $('ibhcmp').hidden = L.length < 2; $('ibhone').hidden = L.length >= 2;
  if (L.length >= 2) { let A = L.find(m => m.d === a.value), B = L.find(m => m.d === b.value); if (A.d > B.d) [A, B] = [B, A];
    $('ibhrep').innerHTML = A.d === B.d ? '<p class="note">اختار تاريخين مختلفين.</p>' : I.reportHTML(I.compare(A, B, { sex: sex(), goal: goal() }));
    $('ibhchart').innerHTML = I.chartSVG(L); }
}
function add(m) { put(I.upsert(get(), m)); render(); }
window.NFIBH = { add, render };

$('ibha').addEventListener('change', render); $('ibhb').addEventListener('change', render);
$('ibhlist').addEventListener('click', e => { const b = e.target.closest('.ibh-del'); if (!b) return; if (!confirm('تمسح القياس ده من السجل؟')) return; put(get().filter(m => m.d !== b.dataset.d)); render(); });
$('ibhaddb').addEventListener('click', () => { $('ibhf').hidden = !$('ibhf').hidden; if (!$('ibhf').hidden) { $('h_d').value = today(); $('h_d').max = today(); $('ibhf').scrollIntoView({ behavior: 'smooth', block: 'center' }); } });
$('ibhf').addEventListener('submit', e => {
  e.preventDefault(); const m = { d: $('h_d').value || today(), w: num($('h_w').value), smm: num($('h_smm').value), bfm: num($('h_bfm').value), pbf: num($('h_pbf').value), vfl: num($('h_vfl').value), bmr: num($('h_bmr').value) };
  const err = !m.w || m.w < 25 || m.w > 300 ? 'اكتب الوزن صح (بالكيلو).' : m.d > today() ? 'التاريخ لازم يكون النهارده أو قبل كده.' : m.pbf && (m.pbf < 3 || m.pbf > 70) ? 'نسبة الدهون بين ٣ و٧٠٪.' : m.smm && (m.smm > m.w * .62 || m.smm < m.w * .18) ? 'رقم العضل مش منطقي مع الوزن. راجعه من الورقة.' : m.bfm && m.bfm >= m.w ? 'كتلة الدهون أكبر من الوزن.' : !m.smm && !m.pbf && !m.bfm ? 'اكتب على الأقل العضل أو الدهون عشان المقارنة تبقى مفيدة.' : '';
  $('ibhferr').textContent = err; if (err) return;
  Object.keys(m).forEach(k => m[k] == null && delete m[k]); add(m); $('ibhf').reset(); $('ibhf').hidden = true; $('ibhmsg').textContent = '';
  $('ibh').scrollIntoView({ behavior: 'smooth' });
});
// read a sheet photo into the mini form
$('ibhimg').addEventListener('change', async e => {
  const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return; const msg = $('ibhmsg'); msg.textContent = '⏳ بنقرا الورقة…';
  try { const img = await new Promise((res, rej) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { const s = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * s; c.height = im.height * s; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', .85)); }; im.onerror = rej; im.src = u; });
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 45000);
    const r = await fetch('/api/inbody', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ image: img }), signal: ctl.signal }); clearTimeout(t);
    const j = r.ok ? await r.json() : null; if (!j || j.is_inbody === false || !j.fields) { msg.textContent = 'مقدرناش نقرا الورقة. اكتب الأرقام بإيدك.'; return; }
    const F = j.fields; [['h_w', F.w], ['h_smm', F.smm], ['h_bfm', F.bfm], ['h_pbf', F.pbf], ['h_vfl', F.vfl], ['h_bmr', F.bmr]].forEach(([id, v]) => { if (v != null && isFinite(+v) && +v > 0) $(id).value = +v; });
    msg.textContent = '✅ اتقرت. راجع الأرقام مع الورقة، واكتب تاريخ القياس، وبعدين احفظ.';
  } catch (_) { msg.textContent = 'مقدرناش نقرا الورقة. اكتب الأرقام بإيدك.'; }
});
render();
})();
