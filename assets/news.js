/* NutFit — «جديد العلم»: evidence updates from assets/news.json (page news.html + latest 3 on home). */
(function () {
'use strict';
const box = document.getElementById('nwlist'), home = document.getElementById('nwhome'); if (!box && !home) return;
const CAT = { all: 'الكل', lose: 'التخسيس', sport: 'تغذية الرياضيين', train: 'التمارين', gain: 'النحافة والتضخيم', kids: 'الأطفال', disease: 'الأمراض', supp: 'المكملات', general: 'تغذية عامة' };
const ICO = { lose: '⚖️', sport: '🏃', train: '🏋️', gain: '💪', kids: '🧒', disease: '🩺', supp: '💊', general: '🥗' };
const AR = s => String(s).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const dt = s => { const d = new Date(String(s).slice(0, 10) + 'T12:00:00'); return isNaN(d) ? '' : `${MON[d.getMonth()]} ${AR(d.getFullYear())}`; };
const safeUrl = u => /^https:\/\/[^\s"'<>]+$/.test(u || '') ? u : '';
const isNew = it => { const a = new Date((it.added || it.date) + 'T12:00:00'); return (Date.now() - a) / 864e5 <= 21; };
function card(it, short) {
  const u = safeUrl(it.url);
  return `<article class="nwc"><div class="nwm"><span class="nwcat">${ICO[it.cat] || '📌'} ${esc(CAT[it.cat] || 'عام')}</span>${isNew(it) ? '<span class="nwnew">جديد</span>' : ''}<span class="nwd">${dt(it.date)}</span></div>
  <h3>${esc(it.title)}</h3>${short ? '' : `<p>${esc(it.summary)}</p>`}
  ${it.tip ? `<div class="nwtip"><b>💡 تطبّقها ازاي:</b> ${esc(it.tip)}</div>` : ''}
  <div class="nwsrc"><span>📚 ${esc(it.src)}</span>${it.kind ? `<span class="nwk">${esc(it.kind)}${it.level ? ' · دليل ' + esc(it.level) : ''}</span>` : ''}${u ? `<a href="${u}" target="_blank" rel="noopener nofollow">المصدر ↗</a>` : ''}</div></article>`;
}
fetch('assets/news.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(j => {
  const L = (j && Array.isArray(j.items) ? j.items : []).filter(it => it && it.title && it.date).sort((a, b) => (b.added || b.date).localeCompare(a.added || a.date) || b.date.localeCompare(a.date));
  if (home) { if (!L.length) { home.closest('section').hidden = true; return; } home.innerHTML = L.slice(0, 3).map(it => card(it, true)).join(''); }
  if (!box) return;
  const up = document.getElementById('nwup'); if (up && j && j.updated) up.textContent = 'آخر تحديث: ' + dt(j.updated);
  const cats = ['all', ...Object.keys(CAT).filter(k => k !== 'all' && L.some(it => it.cat === k))];
  const bar = document.getElementById('nwcats'); let cur = (location.hash || '').slice(1); if (!cats.includes(cur)) cur = 'all';
  const draw = () => { bar.innerHTML = cats.map(k => `<button type="button" class="nwchip${k === cur ? ' on' : ''}" data-k="${k}">${k === 'all' ? '🗂️' : ICO[k]} ${CAT[k]}</button>`).join('');
    const S = L.filter(it => cur === 'all' || it.cat === cur); box.innerHTML = S.length ? S.map(it => card(it)).join('') : '<p class="note">لسه مفيش تحديثات في القسم ده.</p>'; };
  bar.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; cur = b.dataset.k; history.replaceState(null, '', cur === 'all' ? location.pathname : '#' + cur); draw(); });
  draw();
}).catch(() => { if (box) box.innerHTML = '<p class="note">مقدرناش نحمّل التحديثات. جرّب تاني.</p>'; if (home) home.closest('section').hidden = true; });
})();
