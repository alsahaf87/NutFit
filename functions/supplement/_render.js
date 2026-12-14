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
  const [base, live] = await Promise.all([get('/assets/supps-base.json'), get('/assets/supps.json')]);
  if (!base) return null;
  const items = base.items.slice(), ids = new Set(items.map(s => s.id));
  const cats = Object.assign({}, base.cats, (live && live.cats) || {});
  for (const it of ((live && live.items) || [])) if (it && it.id && !ids.has(it.id)) { items.push(it); ids.add(it.id); }
  const notes = {};
  for (const n of ((live && live.notes) || [])) if (n && n.id) (notes[n.id] = notes[n.id] || []).push(n);
  for (const k in notes) notes[k].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const updated = [base.built, live && live.updated].filter(Boolean).sort().pop();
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
  const img = s.img ? `<img class="spimg" src="/assets/supp/${E(s.id)}.webp" alt="${E(s.n)} (${E(s.en)})" width="640" height="400">`
                    : `<span class="spimg tile c-${E(s.c)}"><b>${E(s.ic || '💊')}</b><i dir="ltr">${E(s.en)}</i></span>`;
  const rel = D.items.filter(x => x.c === s.c && x.id !== s.id).sort((a, b) => (b.ev - a.ev) || String(a.n).localeCompare(String(b.n), 'ar')).slice(0, 6);
  const faq = [
    [s.n + ' بيفيد في إيه؟', `<p>${E(vdl)}</p><ul>${li(s.use)}</ul>`, s.vd + ' ' + (s.use || []).join(' ')],
    ['إيه الجرعة المعتادة من ' + s.n + '؟', `<p>${E(s.dose)}</p>`, s.dose],
    ['هل ' + s.n + ' ليه آثار جانبية؟', `<ul>${li(s.side)}</ul>`, (s.side || []).join(' ')],
    ['مين لازم ياخد باله قبل ما ياخد ' + s.n + '؟', `<ul>${li(s.caution)}</ul>`, (s.caution || []).join(' ')],
    ['هل ' + s.n + ' مثبت علميًا؟', `<p><span class="sev e${ev}">${E(EVL)}<i>${dots}</i></span></p><p>${E(vdl)}</p>`, EVL + ': ' + s.vd],
  ];
  const body = `
<div class="crumbs" role="navigation" aria-label="مسار الصفحة"><div class="wrap"><a href="/">الرئيسية</a><span aria-hidden="true">‹</span><a href="/supplements.html">دليل المكملات</a><span aria-hidden="true">‹</span><b>${E(s.n)}</b></div></div>
<header class="band sphero"><div class="wrap sphg">
  <div class="sptx">
    <span class="eyebrow">${E(cat)}</span>
    <h1>${E(s.n)}: الفوائد والجرعة والأضرار</h1>
    <p class="spen" dir="ltr">${E(s.en)}</p>
    <p class="lead">${E(s.what)}</p>
    <div class="spvd ${ev >= 3 ? 'ok' : 'no'}"><span class="sev e${ev}">${E(EVL)}<i>${dots}</i></span><span>${E(vdl)}</span></div>
    <div class="spby"><img src="/assets/brand/dr-full.webp" alt="" width="48" height="48" loading="lazy"><span><b>راجعه علميًا: د. محمد الصحاف</b><small>صيدلي (البورد الأمريكي في العلاج الدوائي BCPS) وأخصائي تغذية علاجية</small><small>${E('آخر تحديث: ' + arDate(reviewed))}</small></span></div>
  </div>
  <div class="spfig">${img}</div>
</div></header>
<section class="band spbody"><div class="wrap narrow">
  <div class="sblk ok"><h2>✅ الاستخدام العلمي</h2><ul>${li(s.use)}</ul></div>
  <div class="sblk dose"><h2>💊 الجرعة المعتادة للكبار</h2><p>${E(s.dose)}</p></div>
  <div class="sblk side"><h2>⚠️ الآثار الجانبية</h2><ul>${li(s.side)}</ul></div>
  <div class="sblk warn"><h2>🛑 احتياطات وتداخلات</h2><ul>${li(s.caution)}</ul></div>
  ${notes.length ? `<div class="sblk snews"><h2>📰 أحدث الدراسات</h2><ul>${notes.map(n => `<li><b>${E(n.src)}:</b> ${E(n.text)} <a href="${U(n.url)}" target="_blank" rel="noopener">المصدر</a></li>`).join('')}</ul></div>` : ''}
  <div class="spfaq"><h2>❓ أسئلة شائعة</h2>${faq.map(([q, a]) => `<details><summary>${E(q)}</summary><div>${a}</div></details>`).join('')}</div>
  <div class="sref"><h2>📚 المصادر</h2><ul>${(s.refs || []).map(r => `<li><a href="${U(r[1])}" target="_blank" rel="noopener">${E(r[0])}</a></li>`).join('')}</ul></div>
  <div class="ibcta spcta"><div><h3>عايز تعرف إذا كان ${E(s.n)} مناسب ليك؟</h3><p>د. محمد بيراجع تحاليلك وأدويتك ويقولك تاخده ولا لأ، وبأي جرعة.</p></div><a class="btn" href="/book.html" data-wa="${E('أهلًا د. محمد، عايز أسأل عن مكمل ' + s.n + ' وهل يناسبني.')}">اسأل د. محمد إذا كان مناسب ليك</a></div>
  ${rel.length ? `<div class="sprel"><h2>🔗 مكملات تانية في نفس الفئة</h2><div class="sprl">${rel.map(x => `<a href="/supplement/${E(x.id)}"><span class="sev e${x.ev}">${E(D.ev[x.ev] || '')}</span><b>${E(x.n)}</b><small dir="ltr">${E(x.en)}</small></a>`).join('')}</div></div>` : ''}
  <p class="spback"><a class="btn ghost" href="/supplements.html#s-${E(s.id)}">← ارجع لدليل المكملات كله</a></p>
  <p class="note">المعلومات للتوعية العامة ومش بديل عن الاستشارة الطبية. الجرعات المكتوبة للكبار الأصحاء، والجرعات العلاجية بيحددها الطبيب.</p>
</div></section>`;
  const title = `${s.n} (${s.en}): الفوائد والجرعة والأضرار والتداخلات | NutFit`;
  const desc = `${s.n} (${s.en}): ${s.vd}. الجرعة والآثار الجانبية والتداخلات مع الأدوية، بمراجعة د. محمد الصحاف، صيدلي BCPS.`.slice(0, 300);
  const person = { '@id': SITE + '/about#person' };
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Organization', '@id': SITE + '/#org', name: 'NutFit', url: SITE + '/', logo: SITE + '/assets/brand/icon-512.png', slogan: 'دكتورك في جيبك' },
    { '@type': 'WebSite', '@id': SITE + '/#website', url: SITE + '/', name: 'NutFit', inLanguage: ['ar', 'en', 'ur'], publisher: { '@id': SITE + '/#org' } },
    { '@type': 'Person', '@id': SITE + '/about#person', name: 'د. محمد الصحاف', alternateName: 'Dr. Mohamed Alsahaf', jobTitle: 'صيدلي وأخصائي تغذية علاجية', url: SITE + '/about' },
    { '@type': 'MedicalWebPage', '@id': url + '#page', url, name: title, description: desc, inLanguage: 'ar', isPartOf: { '@id': SITE + '/#website' },
      publisher: { '@id': SITE + '/#org' }, author: person, reviewedBy: person, lastReviewed: reviewed, dateModified: reviewed,
      ...(s.img ? { primaryImageOfPage: SITE + '/assets/supp/' + s.id + '.webp' } : {}),
      about: { '@type': 'DietarySupplement', name: s.n, alternateName: s.en, description: s.what,
               ...((s.caution || []).length ? { safetyConsideration: s.caution.join(' ') } : {}) },
      breadcrumb: { '@id': url + '#crumbs' } },
    { '@type': 'BreadcrumbList', '@id': url + '#crumbs', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: 'دليل المكملات', item: SITE + '/supplements' },
      { '@type': 'ListItem', position: 3, name: s.n, item: url }] },
    { '@type': 'FAQPage', '@id': url + '#faq', mainEntity: faq.map(([q, , t]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: t } })) },
  ] };
  const ldTxt = JSON.stringify(ld).replace(/</g, '\\u003c');
  let h = shell;
  h = h.split('%%TITLE%%').join(E(title)).split('%%DESC%%').join(E(desc));
  h = h.split(SITE + '/_supp?').join(url + '?').split(SITE + '/_supp"').join(url + '"');
  h = h.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '<script type="application/ld+json">' + ldTxt + '</script>');
  if (s.img) h = h.replace(/(<meta property="og:image" content=")[^"]*"/, '$1' + SITE + '/assets/supp/' + s.id + '.webp"').replace(/(<meta name="twitter:image" content=")[^"]*"/, '$1' + SITE + '/assets/supp/' + s.id + '.webp"').replace(/<meta property="og:image:width"[^>]*>\s*<meta property="og:image:height"[^>]*>/, '<meta property="og:image:width" content="640">\n<meta property="og:image:height" content="400">');
  h = h.replace('<!--SUPP-->', body);
  return h;
}
