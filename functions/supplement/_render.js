// Renders one supplement page (/supplement/<id>) from the page shell + the supplements guide data.
// Data = assets/supps-base.json (the guide at build time) merged with assets/supps.json (updated every week:
// new supplements + latest-study notes), so new supplements get their own page automatically.
const SITE = 'https://nutfitworld.com';
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const E = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const U = u => /^https:\/\//.test(u || '') ? E(u) : '#';
const arDate = d => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? AR(+m[3]) + ' ' + MONTHS[+m[2] - 1] + ' ' + AR(m[1]) : ''; };

export async function loadData(env, origin) {
  const get = async p => { try { const r = await env.ASSETS.fetch(new Request(origin + p)); return r.ok ? await r.json() : null; } catch (e) { return null; } };
  const [base, live, photos] = await Promise.all([get('/assets/supps-base.json'), get('/assets/supps.json'), get('/assets/supp/photos.json')]);
  if (!base) return null;
  const items = base.items.slice(), ids = new Set(items.map(s => s.id));
  const cats = Object.assign({}, base.cats, (live && live.cats) || {});
  for (const it of ((live && live.items) || [])) if (it && it.id && !ids.has(it.id)) { items.push(it); ids.add(it.id); }
  const notes = {};
  for (const n of ((live && live.notes) || [])) if (n && n.id) (notes[n.id] = notes[n.id] || []).push(n);
  for (const k in notes) notes[k].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const updated = [base.built, live && live.updated].filter(Boolean).sort().pop();
  const ph = new Set(((photos && photos.ids) || []).filter(x => /^[a-z0-9-]+$/.test(x)));
  for (const it of items) { if (ph.has(it.id)) { it.img = true; it.im = 'supp/p/' + it.id + '.webp'; it.ims = 'supp/p/' + it.id + '-s.webp'; } else if (it.img && !it.im) { it.im = it.ims = 'supp/' + it.id + '.webp'; } }
  return { items, cats, ev: base.ev, notes, updated, built: base.built };
}

export function renderSupp(shell, D, id) {
  const s = D.items.find(x => x.id === id);
  if (!s) return null;
  const ev = +s.ev || 1, EVL = D.ev[ev] || '', cat = D.cats[s.c] || '', notes = D.notes[s.id] || [];
  const url = SITE + '/supplement/' + s.id;
  const reviewed = [s.added, notes[0] && notes[0].date, D.built].filter(Boolean).sort().pop();
  const li = a => (a || []).map(x => '<li>' + E(x) + '</li>').join('');
  const dots = [0, 1, 2, 3].map(k => k < ev ? '●' : '○').join('');
  const vdl = (ev >= 3 ? '✅ مثبت لـ: ' : '⚠️ الخلاصة: ') + s.vd;
  const img = s.img ? `<img class="spimg" src="/assets/${E(s.im)}" srcset="/assets/${E(s.ims)} 640w, /assets/${E(s.im)} ${/\/p\//.test(s.im) ? 1280 : 640}w" sizes="(max-width: 820px) 100vw, 560px" alt="${E(s.n)} (${E(s.en)})" width="1280" height="800" fetchpriority="high">`
                    : `<span class="spimg tile c-${E(s.c)}"><b>${E(s.ic || '💊')}</b><i dir="ltr">${E(s.en)}</i></span>`;
  const rel = D.items.filter(x => x.c === s.c && x.id !== s.id).sort((a, b) => (b.ev - a.ev) || String(a.n).localeCompare(String(b.n), 'ar')).slice(0, 6);
  const faq = [
    ['فوائد ' + s.n + ' إيه؟', `<p>${E(vdl)}</p><ul>${li(s.use)}</ul>`, s.vd + '\n' + (s.use || []).join('\n')],
    ['جرعة ' + s.n + ' للكبار كام؟', `<p>${E(s.dose)}</p>`, s.dose],
    ['أضرار ' + s.n + ' إيه؟ وهل ليه آثار جانبية؟', `<ul>${li(s.side)}</ul>`, (s.side || []).join('\n')],
    ['مين لازم ياخد باله قبل ما ياخد ' + s.n + '؟', `<ul>${li(s.caution)}</ul>`, (s.caution || []).join('\n')],
    ['هل ' + s.n + ' مثبت علميًا؟', `<p><span class="sev e${ev}">${E(EVL)}<i>${dots}</i></span></p><p>${E(vdl)}</p>`, EVL + ': ' + s.vd],
  ];
  const refs = s.refs || [];
  const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  const SRCN = { 'ods.od.nih.gov': 'المعاهد الوطنية للصحة الأمريكية (NIH)', 'pubmed.ncbi.nlm.nih.gov': 'PubMed', 'pmc.ncbi.nlm.nih.gov': 'PubMed Central', 'ncbi.nlm.nih.gov': 'PubMed', 'doi.org': 'مجلة علمية محكّمة', 'nccih.nih.gov': 'NCCIH', 'fda.gov': 'هيئة الغذاء والدواء الأمريكية (FDA)', 'who.int': 'منظمة الصحة العالمية', 'efsa.europa.eu': 'الهيئة الأوروبية لسلامة الغذاء (EFSA)', 'cochranelibrary.com': 'كوكرين', 'jissn.biomedcentral.com': 'الجمعية الدولية للتغذية الرياضية (ISSN)', 'tandfonline.com': 'مجلة علمية محكّمة', 'nature.com': 'مجلة علمية محكّمة', 'mdpi.com': 'مجلة علمية محكّمة' };
  const srcName = u => SRCN[host(u)] || host(u);
  const GL = { 4: 'قوي', 3: 'متوسط', 2: 'محدود', 1: 'ضعيف' }[ev];
  const GD = { 4: 'دراسات كتير ومراجعات منهجية متفقة على الفايدة.', 3: 'فيه دراسات كويسة بتأكد فايدة في حالات معينة.', 2: 'الدراسات قليلة أو صغيرة، والنتيجة مش أكيدة.', 1: 'الدراسات مالقتش فايدة واضحة لحد دلوقتي.' }[ev];
  const ring = `<div class="sxg g${ev}" role="img" aria-label="${E('مستوى الدليل العلمي: ' + EVL)}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50" class="t"/><circle cx="60" cy="60" r="50" class="v" style="stroke-dasharray:${(ev / 4 * 314.16).toFixed(1)} 314.16"/></svg><span><b>${E(GL)}</b><small>الدليل العلمي</small></span></div>`;
  const hist = [[s.added, 'اتضاف للدليل'], ...notes.map(n => [n.date, 'دراسة جديدة: ' + n.src]), [reviewed, 'آخر مراجعة علمية']].filter(x => x[0]).sort((a, b) => String(b[0]).localeCompare(String(a[0])));
  const histU = []; const seen = new Set(); for (const h of hist) { const k = h[0] + h[1]; if (!seen.has(k)) { seen.add(k); histU.push(h); } }
  const toc = [['sx-sum', 'الخلاصة'], ['sx-use', 'بيفيد في إيه؟'], ['sx-dose', 'الجرعة'], ['sx-safe', 'الأمان والتداخلات'], ...(notes.length ? [['sx-new', 'أحدث الدراسات']] : []), ['sx-faq', 'أسئلة شائعة'], ['sx-ref', 'المصادر']];
  const shareTxt = `${s.n}: الفوائد والجرعة والأضرار حسب الدراسات`;
  const body = `
<div class="crumbs" role="navigation" aria-label="مسار الصفحة"><div class="wrap"><a href="/">الرئيسية</a><span aria-hidden="true">‹</span><a href="/supplements">دليل المكملات</a><span aria-hidden="true">‹</span><a href="/supplements?c=${E(s.c)}#guide">${E(cat.replace(/^\S+\s/, ''))}</a><span aria-hidden="true">‹</span><b>${E(s.n)}</b></div></div>
<header class="sxh"><div class="wrap sxhg">
  <div class="sxht">
    <a class="sxcat" href="/supplements?c=${E(s.c)}#guide">${E(cat)}</a>
    <h1>${E(s.n)}<span class="sxvh">: </span><span class="sxsub">الفوائد والجرعة والأضرار</span></h1>
    <p class="sxen" dir="ltr">${E(s.en)}</p>
    <p class="sxlead">${E(s.what)}</p>
    <div class="sxby"><img src="/assets/brand/dr-full.webp" alt="د. محمد الصحاف" width="52" height="52" loading="lazy"><span><small>راجعه علميًا</small><b>د. محمد الصحاف</b><small>صيدلي (البورد الأمريكي في العلاج الدوائي BCPS) وأخصائي تغذية علاجية</small></span></div>
    <ul class="sxmeta"><li>🗓️ <span>آخر تحديث: ${E(arDate(reviewed))}</span></li><li>📚 <span>${AR(refs.length + notes.length)} مصادر علمية</span></li><li>🔄 <span>بيتراجع مرتين في الأسبوع</span></li></ul>
    <div class="sxjump" role="navigation" aria-label="روابط سريعة"><a href="#sx-dose">💊 الجرعة</a><a href="#sx-safe">🛡️ الأمان</a>${notes.length ? '<a href="#sx-new">📰 أحدث الدراسات</a>' : ''}<button type="button" class="sxshare" data-t="${E(shareTxt)}">↗ شارك</button></div>
  </div>
  <figure class="sxfig">${img}<figcaption class="sev e${ev}">${E(EVL)}<i>${dots}</i></figcaption></figure>
</div></header>
<div class="sxwrap wrap">
<aside class="sxside"><div class="sxsticky">
  <div class="sxtoc" role="navigation" aria-label="محتوى الصفحة"><b>في الصفحة دي</b>${toc.map(([i, t]) => `<a href="#${i}">${E(t)}</a>`).join('')}</div>
  <div class="sxask"><b>محتار تاخده ولا لأ؟</b><p>د. محمد بيراجع تحاليلك وأدويتك ويقولك.</p><a class="btn full" href="/book.html" data-wa="${E('أهلًا د. محمد، عايز أسأل عن مكمل ' + s.n + ' وهل يناسبني.')}">💬 اسأل د. محمد</a></div>
</div></aside>
<article class="sxmain">
  <section id="sx-sum" class="sxsum">
    <h2>الخلاصة</h2>
    <div class="sxsumg">${ring}<div><p class="sxvd ${ev >= 3 ? 'ok' : 'no'}">${E((ev >= 3 ? '✅ مثبت لـ: ' : '⚠️ ') + s.vd)}</p><p class="sxgd">${E(GD)}</p></div></div>
    <dl class="sxfacts"><div><dt>الفئة</dt><dd>${E(cat)}</dd></div><div><dt>مستوى الدليل</dt><dd><span class="sev e${ev}">${E(EVL)}<i>${dots}</i></span></dd></div><div class="w"><dt>الجرعة في الدراسات</dt><dd>${E(s.dose)}</dd></div>${(s.caution || [])[0] ? `<div class="w"><dt>أهم تحذير</dt><dd>${E(s.caution[0])}</dd></div>` : ''}</dl>
  </section>
  <section id="sx-use"><h2>${E(s.n)} بيفيد في إيه؟</h2><ol class="sxuse">${(s.use || []).map(x => `<li><span aria-hidden="true">${ev >= 3 ? '✓' : '•'}</span><p>${E(x)}</p></li>`).join('')}</ol></section>
  <section id="sx-dose"><h2>الجرعة</h2><div class="sxdose"><span aria-hidden="true">💊</span><div><p>${E(s.dose)}</p><small>الجرعات دي للكبار الأصحاء زي ما اتاستخدمت في الدراسات. الجرعة العلاجية بيحددها الطبيب.</small></div></div></section>
  <section id="sx-safe"><h2>الأمان والتداخلات</h2><div class="sxsafe">
    <div class="sxs1"><h3>⚠️ الآثار الجانبية</h3><ul>${li(s.side)}</ul></div>
    <div class="sxs2"><h3>🛑 احتياطات وتداخلات مع الأدوية</h3><ul>${li(s.caution)}</ul></div></div>
    <div class="sxph"><img src="/assets/brand/dr-full.webp" alt="" width="44" height="44" loading="lazy"><p><b>ملاحظة الصيدلي:</b> لو بتاخد أدوية مزمنة (سكر، ضغط، سيولة، غدة)، أو حامل أو مرضعة، أو عندك مرض في الكبد أو الكلى، اسأل طبيبك أو الصيدلي قبل ما تبدأ أي مكمل. واشتري من صيدلية مرخصة.</p></div>
  </section>
  ${notes.length ? `<section id="sx-new"><h2>أحدث الدراسات</h2><ol class="sxtl">${notes.map(n => `<li><time datetime="${E(n.date)}">${E(arDate(n.date))}</time><p>${E(n.text)}</p><a href="${U(n.url)}" target="_blank" rel="noopener">${E(n.src)} ↗</a></li>`).join('')}</ol></section>` : ''}
  <section id="sx-faq" class="spfaq"><h2>أسئلة شائعة</h2>${faq.map(([q, a]) => `<details><summary>${E(q)}</summary><div>${a}</div></details>`).join('')}</section>
  <section id="sx-ref"><h2>المصادر</h2><ol class="sxref">${refs.map(r => `<li><a href="${U(r[1])}" target="_blank" rel="noopener">${E(r[0])}</a><small>${E(srcName(r[1]))}</small></li>`).join('')}${notes.map(n => `<li><a href="${U(n.url)}" target="_blank" rel="noopener">${E(n.src)}</a><small>${E(srcName(n.url))}</small></li>`).join('')}</ol>
    <details class="sxhist"><summary>🕓 سجل التحديثات</summary><ul>${histU.map(h => `<li><time datetime="${E(h[0])}">${E(arDate(h[0]))}</time><span>${E(h[1])}</span></li>`).join('')}</ul></details>
    <p class="sxhow">إزاي بنكتب الصفحة دي؟ بنعتمد بس على الإرشادات الرسمية والمراجعات المنهجية والدراسات الكبيرة على البشر، وبيراجعها صيدلي قبل النشر. <a href="/supplements#method">اعرف طريقتنا في التقييم</a></p>
  </section>
</article>
</div>
<section class="band sxcta"><div class="wrap"><div><h2>عايز تعرف إذا كان ${E(s.n)} مناسب ليك؟</h2><p>د. محمد صيدلي وأخصائي تغذية علاجية، بيراجع تحاليلك وأدويتك ويقولك تاخده ولا لأ، وبأي جرعة، ومن أنهي شركة موثوقة.</p></div><a class="btn" href="/book.html" data-wa="${E('أهلًا د. محمد، عايز أسأل عن مكمل ' + s.n + ' وهل يناسبني.')}">💬 اسأل د. محمد على الواتساب</a></div></section>
${rel.length ? `<section class="band sxrel"><div class="wrap"><div class="sxrh"><h2>مكملات تانية في نفس الفئة</h2><a href="/supplements?c=${E(s.c)}#guide">شوف الكل ←</a></div><div class="sxrg">${rel.map(x => `<a class="sxc" href="/supplement/${E(x.id)}">${x.img ? `<img src="/assets/${E(x.ims)}" alt="" loading="lazy" width="640" height="400">` : `<span class="sxti c-${E(x.c)}"><b>${E(x.ic || '💊')}</b></span>`}<span class="sev e${x.ev}">${E(D.ev[x.ev] || '')}</span><b>${E(x.n)}</b><small dir="ltr">${E(x.en)}</small></a>`).join('')}</div></div></section>` : ''}
<div class="wrap"><p class="note sxnote">المعلومات للتوعية العامة ومش بديل عن الاستشارة الطبية.</p></div>`;
  const title = `${s.n} (${s.en}): الفوائد والجرعة والأضرار والتداخلات | NutFit`;
  const desc = `${s.n} (${s.en}): ${s.vd}. الجرعة والآثار الجانبية والتداخلات مع الأدوية، بمراجعة د. محمد الصحاف، صيدلي BCPS.`.slice(0, 300);
  const person = { '@id': SITE + '/about#person' };
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Organization', '@id': SITE + '/#org', name: 'NutFit', url: SITE + '/', logo: SITE + '/assets/brand/icon-512.png', slogan: 'دكتورك في جيبك' },
    { '@type': 'WebSite', '@id': SITE + '/#website', url: SITE + '/', name: 'NutFit', inLanguage: ['ar', 'en', 'ur', 'bn'], publisher: { '@id': SITE + '/#org' } },
    { '@type': 'Person', '@id': SITE + '/about#person', name: 'د. محمد الصحاف', alternateName: 'Dr. Mohamed Alsahaf', jobTitle: 'صيدلي وأخصائي تغذية علاجية', url: SITE + '/about', image: SITE + '/assets/brand/dr-full.webp', worksFor: { '@id': SITE + '/#org' }, knowsAbout: ['Clinical nutrition', 'Pharmacotherapy', 'Dietary supplements', 'Sports nutrition'], hasCredential: [{ '@type': 'EducationalOccupationalCredential', credentialCategory: 'Board certification', name: 'Board Certified Pharmacotherapy Specialist (BCPS)' }, { '@type': 'EducationalOccupationalCredential', credentialCategory: 'degree', name: 'Professional Master in Clinical Nutrition' }] },
    { '@type': 'MedicalWebPage', '@id': url + '#page', url, name: title, description: desc, inLanguage: 'ar', isPartOf: { '@id': SITE + '/#website' },
      publisher: { '@id': SITE + '/#org' }, author: person, reviewedBy: person, lastReviewed: reviewed, dateModified: reviewed, datePublished: s.added || D.built, citation: refs.map(r => r[1]).filter(u => /^https:/.test(u)), mainContentOfPage: { '@type': 'WebPageElement', cssSelector: '.sxmain' },
      ...(s.img ? { primaryImageOfPage: SITE + '/assets/' + s.im } : {}),
      about: { '@type': 'DietarySupplement', name: s.n, alternateName: s.en, description: s.what,
               ...((s.caution || []).length ? { safetyConsideration: s.caution.join('\n') } : {}) },
      breadcrumb: { '@id': url + '#crumbs' } },
    { '@type': 'BreadcrumbList', '@id': url + '#crumbs', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: 'دليل المكملات', item: SITE + '/supplements' },
      { '@type': 'ListItem', position: 3, name: cat.replace(/^\S+\s/, ''), item: SITE + '/supplements?c=' + s.c },
      { '@type': 'ListItem', position: 4, name: s.n, item: url }] },
    { '@type': 'FAQPage', '@id': url + '#faq', mainEntity: faq.map(([q, , t]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: t } })) },
  ] };
  const ldTxt = JSON.stringify(ld).replace(/</g, '\\u003c');
  let h = shell;
  h = h.split('%%TITLE%%').join(E(title)).split('%%DESC%%').join(E(desc));
  h = h.split(SITE + '/_supp?').join(url + '?').split(SITE + '/_supp"').join(url + '"');
  h = h.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '<script type="application/ld+json">' + ldTxt + '</script>');
  if (s.img) h = h.replace(/(<meta property="og:image" content=")[^"]*"/, '$1' + SITE + '/assets/' + s.im + '"').replace(/(<meta name="twitter:image" content=")[^"]*"/, '$1' + SITE + '/assets/' + s.im.replace(/\.webp$/, '') + '.webp"').replace(/<meta property="og:image:width"[^>]*>\s*<meta property="og:image:height"[^>]*>/, (/\/p\//.test(s.im) ? '<meta property="og:image:width" content="1280">\n<meta property="og:image:height" content="800">' : '<meta property="og:image:width" content="640">\n<meta property="og:image:height" content="400">'));
  h = h.replace('<!--SUPP-->', body);
  return h;
}
