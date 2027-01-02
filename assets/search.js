/* NutFit site search: finds tools, foods, recipes, exercises, supplements, diets and articles as you type.
   Arabic-aware (letters unified, "ال" ignored, small typos forgiven). Markup: form.nfsrch with input, ul results. */
(function () {
'use strict';
const L = (document.documentElement.lang || 'ar').slice(0, 2);
const AR = L === 'ar' || L === 'ur';
const TX = {
  ar: { tools: 'خدمات وأدوات', f: 'سعرات الأكل', r: 'وصفات', x: 'تمارين', s: 'مكملات', d: 'أنظمة غذائية', a: 'مقالات', none: 'مفيش نتيجة قريبة. جرّب كلمة تانية زي: سعرات، خطوات، صوّر طبقك', all: 'كل النتايج', listen: 'بسمعك… اتكلم دلوقتي' },
  en: { tools: 'Tools & services', f: 'Food calories', r: 'Recipes', x: 'Exercises', s: 'Supplements', d: 'Diet plans', a: 'Articles', none: 'No close match. Try: calories, steps, snap your plate', all: 'All results', listen: 'Listening… speak now' },
  ur: { tools: 'سروسز اور ٹولز', f: 'کھانے کی کیلوریز', r: 'ترکیبیں', x: 'ورزشیں', s: 'سپلیمنٹس', d: 'ڈائٹ پلانز', a: 'مضامین', none: 'کوئی قریبی نتیجہ نہیں۔ کوئی اور لفظ آزمائیں', all: 'تمام نتائج', listen: 'سن رہا ہوں… بولیں' },
  bn: { tools: 'টুল ও সেবা', f: 'খাবারের ক্যালোরি', r: 'রেসিপি', x: 'ব্যায়াম', s: 'সাপ্লিমেন্ট', d: 'ডায়েট প্ল্যান', a: 'আর্টিকেল', none: 'কাছাকাছি কিছু পাওয়া যায়নি। অন্য শব্দ চেষ্টা করুন', all: 'সব ফলাফল', listen: 'শুনছি… বলুন' } }[L] || null;
const T = TX || { tools: 'خدمات وأدوات', f: 'سعرات الأكل', r: 'وصفات', x: 'تمارين', s: 'مكملات', d: 'أنظمة غذائية', a: 'مقالات', none: 'مفيش نتيجة', all: 'كل النتايج', listen: '…' };
const GRP = { t: 'tools', f: 'f', r: 'r', x: 'x', s: 's', d: 'd', a: 'a' };
const W = { t: 40, d: 22, f: 12, r: 12, a: 10, x: 8, s: 8 };
const STOP = new Set('كام قد عايز عاوز عايزه عاوزه عاوزة عايزة اريد ابغي ابغى ابي انا في فى من علي على عن ازاي كيف ممكن لو سمحت يا ايه اي اعرف بتاع بتاعت عشان علشان هو هي the a an how to my i want for of in is what'.split(' '));
const norm = s => String(s || '').toLowerCase()
  .replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/g, ' ').trim();
const SYN = { رز: 'ارز', عيش: 'خبز', فراخ: 'دجاج', فرخه: 'دجاج', لحمه: 'لحم', ميه: 'مياه', مية: 'مياه', مي: 'مياه', كرش: 'بطن', اوزمبيك: 'اوزمبك', منجارو: 'مونجارو', مونجاروا: 'مونجارو', رجيم: 'دايت', تخسيس: 'تخسيس', سعرات: 'سعرات', سعره: 'سعرات', كالوري: 'سعرات', كالوريز: 'سعرات', calories: 'calorie', وجع: 'الم', بيوجعني: 'الم', بتوجعني: 'الم', بتوجع: 'الم', بيوجع: 'الم', رياضه: 'تمرين', تمارين: 'تمرين', جيم: 'جيم', مكملات: 'مكمل', فيتامينات: 'فيتامين', صوره: 'صور', تصوير: 'صور', عدات: 'عدات', العدات: 'عدات', خطواتي: 'خطوات', سعراتي: 'سعرات', وزني: 'وزن', جسمي: 'جسم' };
const stem = w => { w = (w.length > 4 && /^(وال|بال|فال|كال)/.test(w)) ? w.slice(3) : (w.length > 3 && /^(ال|لل)/.test(w)) ? w.slice(2) : w; if (w.length > 4 && w.endsWith('تي')) w = w.slice(0, -2) + 'ه'; return SYN[w] || w; };
const toks = s => norm(s).split(' ').filter(w => w && !STOP.has(w)).map(stem);
function lev1(a, b) { // true if edit distance <= 1 (a, b short words)
  if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, e = 0;
  while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
  return e + (a.length - i) + (b.length - j) <= 1;
}
let IDX = null, loading = null;
function load() {
  if (IDX) return Promise.resolve(IDX);
  if (!loading) loading = fetch('/assets/search-idx.json?v=' + (window.NFSV || '1')).then(r => r.json()).then(j => {
    IDX = j.e.map(e => { const name = AR ? e[2] : (e[3] || e[2]); const words = toks(e[2] + ' ' + e[3] + ' ' + e[5]); return { g: e[0], ic: e[1], name, url: e[4], nn: norm(e[2] + ' ' + e[3]), hay: norm(e[2] + ' ' + e[3] + ' ' + e[5]), words: [...new Set(words)] }; });
    return IDX; });
  return loading;
}
function search(q) {
  const nq = norm(q), qt = toks(q); if (!nq) return [];
  const out = [];
  for (const it of IDX) {
    let sc = 0, hit = 0;
    if (it.nn.includes(nq)) sc += it.nn.startsWith(nq) ? 120 : 90; else if (nq.length > 3 && it.hay.includes(nq)) sc += 60;
    for (const t of qt) {
      let best = 0;
      for (const w of it.words) {
        if (w === t) { best = 30; break; }
        if (t.length >= 2 && w.startsWith(t)) best = Math.max(best, 22);
        else if (t.length >= 3 && w.includes(t)) best = Math.max(best, 14);
        else if (t.length >= 4 && w.length >= 4 && lev1(t, w)) best = Math.max(best, 10);
      }
      if (best) { hit++; sc += best; }
    }
    if (!qt.length && !sc) continue;
    if (qt.length && hit < Math.max(1, Math.ceil(qt.length * 0.5)) && sc < 60) continue;
    if (qt.length > 1 && hit === qt.length) sc += 25;
    if (sc) out.push([sc + W[it.g] * (sc >= 20 ? 1 : 0), it]);
  }
  return out.sort((a, b) => b[0] - a[0]).map(x => x[1]);
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function hl(name, q) { const qt = toks(q).filter(t => t.length > 1); let h = esc(name); if (!qt.length) return h;
  // light highlight on exact normalized matches of whole name words
  return h.split(' ').map(w => qt.some(t => stem(norm(w)).startsWith(t)) ? `<mark>${w}</mark>` : w).join(' '); }
function href(u) { const lang = L !== 'ar' && !/^https?:/.test(u) ? (u.includes('?') ? '&' : '?') + 'lang=' + L : ''; if (/^https?:/.test(u)) return u; const [p, h] = u.split('#'); return '/' + p + (lang && !p.includes('?') ? lang : '') + (h ? '#' + h : ''); }
function setup(form) {
  const inp = form.querySelector('input'), box = form.querySelector('.nfsr'), mic = form.querySelector('.nfsmic');
  let items = [], sel = -1, t = 0;
  const close = () => { box.hidden = true; inp.setAttribute('aria-expanded', 'false'); sel = -1; };
  const render = q => {
    if (!q.trim()) { close(); return; }
    const res = search(q); items = res.slice(0, 9);
    if (!items.length) { box.innerHTML = `<li class="nfsno">${esc(T.none)}</li>`; box.hidden = false; return; }
    let last = '', h = '';
    items.forEach((it, i) => { const g = GRP[it.g]; if (g !== last) { h += `<li class="nfsg" role="presentation">${esc(T[g])}</li>`; last = g; }
      h += `<li role="option" id="nfso${i}" aria-selected="false"><a href="${href(it.url)}"${/^https?:/.test(it.url) ? ' target="_blank" rel="noopener"' : ''}><span class="nfsi">${it.ic}</span><span>${hl(it.name, q)}</span></a></li>`; });
    box.innerHTML = h; box.hidden = false; inp.setAttribute('aria-expanded', 'true'); sel = -1;
  };
  const go = () => { load().then(() => render(inp.value)); };
  inp.addEventListener('focus', () => { load(); if (inp.value.trim()) go(); }, { passive: true });
  inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(go, 60); });
  inp.addEventListener('keydown', e => {
    const opts = box.querySelectorAll('[role=option]');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!opts.length) return; e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length; opts.forEach((o, i) => o.setAttribute('aria-selected', i === sel)); inp.setAttribute('aria-activedescendant', 'nfso' + sel); opts[sel].scrollIntoView({ block: 'nearest' }); }
    else if (e.key === 'Escape') { close(); }
  });
  form.addEventListener('submit', async e => { e.preventDefault(); await load(); if (!items.length) render(inp.value); const o = box.querySelectorAll('[role=option] a')[sel >= 0 ? sel : 0]; if (o) { try { window.nfTrack && nfTrack('search'); } catch (_) { } location.href = o.href; } });
  document.addEventListener('click', e => { if (!form.contains(e.target)) close(); });
  form.querySelectorAll('.nfschips button').forEach(b => b.addEventListener('click', () => { inp.value = b.dataset.q; inp.focus(); go(); }));
  // voice search
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (mic && SR) { mic.hidden = false; mic.addEventListener('click', () => { try { const r = new SR(); r.lang = { ar: 'ar-EG', en: 'en-US', ur: 'ur-PK', bn: 'bn-BD' }[L] || 'ar-EG'; r.interimResults = false; const ph = inp.placeholder; inp.placeholder = T.listen; mic.classList.add('on');
    r.onresult = ev => { inp.value = ev.results[0][0].transcript; go(); }; r.onend = () => { inp.placeholder = ph; mic.classList.remove('on'); }; r.onerror = r.onend; r.start(); } catch (_) { } }); }
  // "/" focuses the search (desktop)
  document.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') && !e.ctrlKey && !e.metaKey) { e.preventDefault(); inp.focus(); } });
}
window.NFSEARCH = { norm, search: q => load().then(() => search(q)) };
document.querySelectorAll('form.nfsrch').forEach(setup);
})();
