/* NutFit — Dr. clinic «التحديثات»: the daily evidence brief («الزتونة اليومية») from /api/zatoona (owner-only),
   shown at /clinic#updates, with an unread dot on the nav link and an opt-in daily push notification for this device. */
(function () {
'use strict';
const $ = id => document.getElementById(id);
const app = $('clapp'), box = $('clupd'), link = document.getElementById('nzat');
if (!app || !box) return;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const fmt = d => { const p = String(d || '').split('-'); return p.length === 3 ? AR(+p[2]) + '/' + AR(+p[1]) + '/' + AR(p[0]) : ''; };
const KEY = () => { try { return sessionStorage.getItem('nf_adm') || localStorage.getItem('nf_adm') || ''; } catch (e) { return ''; } };
const SEEN = 'nf_zat_seen';
const seen = () => { try { return localStorage.getItem(SEEN) || ''; } catch (e) { return ''; } };
let D = null, cur = null, loading = null;

async function load() {
  if (D) return D; if (loading) return loading;
  loading = (async () => {
    try { const r = await fetch('/api/zatoona', { headers: { authorization: 'Bearer ' + KEY() }, cache: 'no-store' }); const j = await r.json(); D = Array.isArray(j.items) ? j.items : []; }
    catch (e) { D = null; }
    loading = null; return D;
  })();
  return loading;
}
function dot() { if (!link) return; const on = !!(D && D[0] && D[0].id !== seen()); link.classList.toggle('zdot', on); }
const want = () => location.hash === '#updates';

function card(b) {
  const terms = (b.terms || []).map(t => `<tr><td class="zen" dir="ltr">${esc(t.en)}</td><td>${esc(t.ar)}</td></tr>`).join('');
  return `<p class="zmeta">${esc(b.day)} ${fmt(b.date)} · ${esc(b.topic)}</p>
  <h2>${esc(b.title)}</h2>
  <p><span class="zpill">قوة الدليل: ${esc(b.level)}</span> <span class="zpill k">${esc(b.kind)}</span></p>
  <h3>الجديد</h3><ul>${(b.points || []).map(p => `<li>${esc(p)}</li>`).join('')}</ul>
  ${Array.isArray(b.tips) && b.tips.length ? `<h3>نصايح عملية لعميلك</h3><ul class="ztips">${b.tips.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
  <h3>قولها لمريضك كده</h3><p class="zsay">${esc(b.patient)}</p>
  <h3>خد بالك</h3><p>${esc(b.caution)}</p>
  ${b.myth ? `<h3>خرافة ولا حقيقة؟</h3><p><b>${esc(b.myth.q)}</b><br>${esc(b.myth.a)}</p>` : ''}
  ${terms ? `<h3>المصطلحات</h3><div class="zscroll"><table class="zterms">${terms}</table></div>` : ''}
  <h3>المصدر</h3><p class="zsrc">${esc(b.src)}${b.url ? `<br><a href="${esc(b.url)}" target="_blank" rel="noopener">افتح المصدر الأصلي ↗</a>` : ''}</p>`;
}
function render() {
  if (!D) { box.querySelector('#zbody').innerHTML = '<p class="note">مشكلة في تحميل التحديثات. اتأكد من النت وجرّب تاني.</p>'; return; }
  if (!D.length) { box.querySelector('#zbody').innerHTML = '<p class="note">لسه مفيش زتونات.</p>'; return; }
  const b = D.find(x => x.id === cur) || D[0]; cur = b.id;
  box.querySelector('#zbody').innerHTML = `<article class="adcard zcard">${card(b)}</article>
   <h2 class="zarch-t">الأرشيف (${AR(D.length)})</h2>
   <div class="zarch">${D.map(x => `<button type="button" data-id="${esc(x.id)}"${x.id === b.id ? ' aria-current="true"' : ''}><span class="zmeta">${esc(x.day)} ${fmt(x.date)} · ${esc(x.topic)}</span><b>${esc(x.title)}</b></button>`).join('')}</div>`;
  try { localStorage.setItem(SEEN, D[0].id); } catch (e) { }
  dot();
}
box.addEventListener('click', e => {
  const t = e.target.closest('.zarch button'); if (!t) return;
  cur = t.dataset.id; render(); box.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
$('zback').addEventListener('click', () => { history.pushState(null, '', location.pathname + location.search); sync(); window.scrollTo(0, 0); });

async function sync() {
  const v = want() && !app.hidden;
  app.classList.toggle('zv', v);
  if (link) { if (v) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current'); }
  if (app.hidden) return;
  await load(); dot();
  if (v) { render(); pushUI(); }
}

/* ---------- daily notification for this device ---------- */
const P = () => window.NFPUSH;
async function pushUI() {
  const el = $('zpush'); if (!el) return;
  const N = P();
  if (!N) { el.innerHTML = ''; setTimeout(pushUI, 400); return; }
  if (!N.ok && !N.needInstall) { el.innerHTML = '<p class="note">الجهاز أو المتصفح ده مش بيدعم الإشعارات.</p>'; return; }
  if (N.needInstall) { el.innerHTML = '<p class="note">🔔 عشان يوصلك إشعار كل يوم على الآيفون: افتح العيادة من الأيقونة اللي على الشاشة الرئيسية (من زرار المشاركة ← «إضافة إلى الشاشة الرئيسية»)، وبعدين ادخل هنا ودوس «فعّل الإشعار».</p>'; return; }
  let on = false;
  try { const pr = await N.prefs(); on = !!(pr && pr.prefs && pr.prefs.doc); } catch (e) { }
  el.innerHTML = on
    ? '<p class="zok">🔔 إشعار الزتونة شغّال على الجهاز ده.</p><button type="button" class="btn ghost" id="zoff">إيقاف الإشعار</button>'
    : '<button type="button" class="btn" id="zon">🔔 فعّل إشعار الزتونة اليومية</button><small class="note"> هيوصلك إشعار أول ما تنزل زتونة جديدة.</small>';
  const b1 = $('zon'), b0 = $('zoff');
  if (b1) b1.addEventListener('click', () => setDoc(true, b1));
  if (b0) b0.addEventListener('click', () => setDoc(false, b0));
}
async function setDoc(on, btn) {
  const N = P(); btn.disabled = true; const msg = $('zpmsg'); msg.textContent = '';
  try {
    const sub = on ? await N.subscribe() : await N.getSub();
    if (!sub) { pushUI(); return; }
    const r = await fetch('/api/push/doc', { method: 'POST', headers: { 'Content-Type': 'application/json', authorization: 'Bearer ' + KEY() }, body: JSON.stringify({ sub: sub.toJSON(), tzo: new Date().getTimezoneOffset(), on }) });
    if (!r.ok) throw new Error('save');
    if (on) { const t = await fetch('/api/push/test', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint }) }); msg.textContent = t.ok ? '✅ اتفعّل. بعتنالك إشعار تجربة دلوقتي.' : '✅ اتفعّل.'; }
    else msg.textContent = 'اتوقف إشعار الزتونة على الجهاز ده.';
  } catch (e) {
    msg.textContent = String(e && e.message) === 'denied' ? 'الإشعارات مقفولة للموقع ده من إعدادات الموبايل. افتحها وجرّب تاني.' : 'حصلت مشكلة، جرّب تاني.';
  }
  btn.disabled = false; pushUI();
}

window.addEventListener('hashchange', sync);
window.addEventListener('popstate', sync);
document.addEventListener('nf-clinic-in', sync);
if (!app.hidden) sync();
})();
