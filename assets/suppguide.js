/* NutFit supplements guide v2: search + autocomplete, goals, category/evidence filters, sort, grid/list view */
(function () {
'use strict';
const $ = id => document.getElementById(id);
const _nh = () => { const n = document.querySelector('nav[aria-label]'); if (n && getComputedStyle(n).position !== 'static') document.documentElement.style.setProperty('--navh', n.offsetHeight + 'px'); }; _nh(); addEventListener('resize', _nh); addEventListener('load', _nh);
const q = $('sq'), grid = $('sgrid'), ch = $('sch'), gev = $('gev'), sortSel = $('gsort'), ac = $('gac');
if (!q || !grid) return;
// old links (#s-<id>) → the supplement's own page
const _hs = () => { if (/^#s-[a-z0-9-]+$/.test(location.hash)) { location.replace('supplement/' + location.hash.slice(3)); return true; } }; addEventListener('hashchange', _hs); if (_hs()) return;
const F = s => (s || '').toLowerCase().replace(/[کگ]/g, 'ك').replace(/[یےې]/g, 'ي').replace(/[ہۃھ]/g, 'ه').replace(/ٹ/g, 'ت').replace(/ڈ/g, 'د').replace(/ڑ/g, 'ر').replace(/ں/g, 'ن').replace(/پ/g, 'ب').replace(/چ/g, 'ج').replace(/ژ/g, 'ز').replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ط/g, 'ت').replace(/[ثص]/g, 'س').replace(/[ذظ]/g, 'ز').replace(/ض/g, 'د').replace(/ق/g, 'ك').replace(/\bال/g, '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^a-z0-9ء-ي ]/g, ' ');
const bg = s => { s = s.replace(/ /g, ''); const a = new Set(); for (let i = 0; i < s.length - 1; i++) a.add(s.slice(i, i + 2)); return a; };
const sim = (a, b) => { const A = bg(a), B = bg(b); if (!A.size || !B.size) return 0; let n = 0; A.forEach(x => { if (B.has(x)) n++; }); return 2 * n / (A.size + B.size); };
const NAR = () => document.documentElement.lang && document.documentElement.lang !== 'ar';
let cards = [], cat = '', ev = '';
const idx = () => {
  cards = [...grid.querySelectorAll('.gcard')].map((el, i) => { const z = el.dataset.s + (NAR() ? ' ' + el.textContent : ''); const h = F(z);
    return { el, h, w: h.split(/ +/).filter(Boolean), n: el.dataset.n || '', ev: +el.dataset.ev || 1, added: el.dataset.added || '', i }; });
};
idx(); window._sreidx = () => { idx(); f(); };
function match(t, pool) {
  const show = new Map(); const toks = t.split(' ').filter(Boolean);
  if (!t) { pool.forEach(o => show.set(o, 1)); return show; }
  pool.forEach(o => { if (o.h.includes(t)) show.set(o, 3); else if (toks.every(x => o.h.includes(x))) show.set(o, 2); });
  if (!show.size) {
    const sc = pool.map(o => [o, Math.max(0, ...o.w.map(w => sim(t, w)), ...o.w.map((w, i) => sim(t, w + (o.w[i + 1] || ''))))]).sort((a, b) => b[1] - a[1]);
    const top = sc[0] ? sc[0][1] : 0; if (top >= .55) sc.filter(x => x[1] >= Math.max(.55, top - .08)).slice(0, 4).forEach(([o, m]) => show.set(o, m));
    window._sc = sc;
  }
  return show;
}
function order(list) {
  const m = sortSel ? sortSel.value : 'ev';
  return list.sort((a, b) => m === 'az' ? a.n.replace(/^ال/, '').localeCompare(b.n.replace(/^ال/, ''), 'ar')
    : m === 'new' ? (b.added.localeCompare(a.added) || a.i - b.i) : (b.ev - a.ev) || a.i - b.i);
}
function f() {
  if (NAR() && !window._sreT) { window._sreT = 1; idx(); }
  const t = F(q.value.trim());
  const pool = cards.filter(o => (!cat || o.el.dataset.c === cat) && (!ev || String(o.ev) === ev));
  const show = match(t, pool);
  const vis = order([...show.keys()]).sort((a, b) => t ? show.get(b) - show.get(a) : 0);
  cards.forEach(o => { o.el.hidden = !show.has(o); });
  vis.forEach((o, k) => { o.el.style.order = String(k); });
  const n = vis.length;
  const c = $('gcount'); if (c) c.textContent = n ? `${String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d])} مكمل` : '';
  const e = $('sempty'), d = $('sdid'); d.hidden = true;
  if (!n && t) {
    const best = (window._sc || []).filter(x => x[1] >= .45).slice(0, 3);
    if (best.length) { d.hidden = false; d.innerHTML = 'تقصد: ' + best.map(([o]) => `<a href="${o.el.getAttribute('href')}">${o.el.querySelector('.gn').textContent}</a>`).join(''); }
    $('sqv').textContent = q.value.trim();
    $('saskwa').href = window.NF && NF.waLink ? NF.waLink('أهلًا د. محمد، عايز أسأل عن مكمل اسمه «' + q.value.trim() + '»: فايدته وأضراره وهل يناسبني؟') : 'book.html';
  }
  e.hidden = !!n || !t;
}
/* autocomplete */
let acSel = -1;
function acRender() {
  const t = F(q.value.trim());
  if (!t) { ac.hidden = true; q.setAttribute('aria-expanded', 'false'); return; }
  const show = match(t, cards); const list = [...show.keys()].sort((a, b) => show.get(b) - show.get(a) || b.ev - a.ev).slice(0, 7);
  if (!list.length) { ac.innerHTML = `<li class="gacn">مالقيناش «${q.value.trim().replace(/[<>&"]/g, '')}»: دوس Enter عشان تسأل</li>`; }
  else ac.innerHTML = list.map((o, k) => { const im = o.el.querySelector('.gimg img'); const ti = o.el.querySelector('.gti b');
    return `<li role="option" id="gac${k}" aria-selected="false"><a href="${o.el.getAttribute('href')}">${im ? `<img src="${im.getAttribute('src')}" alt="" width="48" height="30">` : `<span class="gacx">${ti ? ti.textContent : '💊'}</span>`}<span><b>${o.el.querySelector('.gn').textContent}</b><small dir="ltr">${o.el.querySelector('.gen').textContent}</small></span>${o.el.querySelector('.sev').outerHTML}</a></li>`; }).join('');
  acSel = -1; ac.hidden = false; q.setAttribute('aria-expanded', 'true');
}
function acMove(d) { const it = [...ac.querySelectorAll('li[role=option]')]; if (!it.length) return; acSel = (acSel + d + it.length) % it.length; it.forEach((li, k) => li.setAttribute('aria-selected', k === acSel)); q.setAttribute('aria-activedescendant', 'gac' + acSel); }
q.addEventListener('input', () => { f(); acRender(); });
q.addEventListener('focus', acRender);
q.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); acMove(1); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); acMove(-1); }
  else if (e.key === 'Escape') { ac.hidden = true; }
  else if (e.key === 'Enter') { e.preventDefault(); const it = [...ac.querySelectorAll('li[role=option] a')]; const a = it[acSel >= 0 ? acSel : 0];
    if (a && (acSel >= 0 || it.length === 1)) { location.href = a.getAttribute('href'); return; }
    ac.hidden = true; q.blur(); $('guide').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
});
document.addEventListener('click', e => { if (!e.target.closest('.gsearch')) { ac.hidden = true; q.setAttribute('aria-expanded', 'false'); } });
/* filters */
function setCat(c, scroll) {
  cat = c || ''; ch.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x.dataset.c === cat));
  const b = ch.querySelector(`[data-c="${cat}"]`); if (b && ch.scrollWidth > ch.clientWidth) { const r = b.getBoundingClientRect(), R = ch.getBoundingClientRect(); ch.scrollBy({ left: (r.left + r.width / 2) - (R.left + R.width / 2), behavior: 'smooth' }); }
  f(); if (scroll) $('guide').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
ch.addEventListener('click', e => { const b = e.target.closest('button'); if (b) setCat(b.dataset.c); });
document.querySelectorAll('.ggoal').forEach(b => b.addEventListener('click', () => setCat(b.dataset.c, true)));
gev.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ev = b.dataset.e; gev.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); f(); });
sortSel.addEventListener('change', f);
document.querySelector('.gview').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  document.querySelectorAll('.gview button').forEach(x => x.setAttribute('aria-pressed', x === b)); grid.classList.toggle('list', b.dataset.v === 'list');
  try { localStorage.setItem('nf_gview', b.dataset.v); } catch (er) {} });
try { if (localStorage.getItem('nf_gview') === 'list') document.querySelector('.gview [data-v=list]').click(); } catch (er) {}
$('saskai').addEventListener('click', () => { const v = q.value.trim(); if (window.NFAssistant && NFAssistant.ask) NFAssistant.ask('إيه هو مكمل «' + v + '»؟ استخدامه العلمي وجرعته وآثاره الجانبية وتداخلاته حسب أحدث الدراسات'); });
const P = new URLSearchParams(location.search);
if (P.get('q')) { q.value = P.get('q'); }
if (P.get('c') && ch.querySelector(`[data-c="${CSS.escape(P.get('c'))}"]`)) setCat(P.get('c'), false); else f();
if (P.get('c') && location.hash === '#guide') setTimeout(() => $('guide').scrollIntoView({ block: 'start' }), 80);
})();
