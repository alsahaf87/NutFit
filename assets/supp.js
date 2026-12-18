/* NutFit supplement page: table-of-contents highlight + share */
(function () {
  'use strict';
const _nh = () => { const n = document.querySelector('nav[aria-label]'); if (n && getComputedStyle(n).position !== 'static') document.documentElement.style.setProperty('--navh', n.offsetHeight + 'px'); }; _nh(); addEventListener('resize', _nh); addEventListener('load', _nh);
  const toc = [...document.querySelectorAll('.sxtoc a')];
  if (toc.length && 'IntersectionObserver' in window) {
    const map = new Map(toc.map(a => [a.getAttribute('href').slice(1), a]));
    const vis = new Set();
    const set = () => { const id = [...map.keys()].find(k => vis.has(k)); if (!id) return; toc.forEach(a => a.classList.toggle('on', a === map.get(id))); const a = map.get(id), bar = a.parentElement; if (bar.scrollWidth > bar.clientWidth) { const r = a.getBoundingClientRect(), R = bar.getBoundingClientRect(); bar.scrollBy({ left: (r.left + r.width / 2) - (R.left + R.width / 2), behavior: 'smooth' }); } };
    const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? vis.add(e.target.id) : vis.delete(e.target.id)); set(); }, { rootMargin: '-120px 0px -55% 0px' });
    map.forEach((a, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('.sxshare'); if (!b) return;
    const url = location.origin + location.pathname, text = b.dataset.t || document.title;
    try { if (navigator.share) { await navigator.share({ title: text, text, url }); return; } } catch (err) { if (err && err.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); const o = b.textContent; b.textContent = '✅ اتنسخ الرابط'; setTimeout(() => { b.textContent = o; }, 1800); }
    catch (err) { window.open('https://wa.me/?text=' + encodeURIComponent(text + '\n' + url), '_blank', 'noopener'); }
  });
})();
