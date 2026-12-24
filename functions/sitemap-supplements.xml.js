import { loadData } from './supplement/_render.js';
export async function onRequestGet({ env, request }) {
  const D = await loadData(env, new URL(request.url).origin);
  if (!D) return new Response('Temporarily unavailable', { status: 503 });
  const last = id => [D.items.find(s => s.id === id).added, (D.notes[id] || [])[0] && D.notes[id][0].date, D.built].filter(Boolean).sort().pop();
  // one entry per language (Arabic, English, Urdu, Bengali), each listing all versions (hreflang)
  const one = s => {
    const u = `https://nutfitworld.com/supplement/${s.id}`;
    const alts = [['ar', u], ['en', u + '?lang=en'], ['ur', u + '?lang=ur'], ['bn', u + '?lang=bn']];
    const links = alts.map(([l, h]) => `<xhtml:link rel="alternate" hreflang="${l}" href="${h}"/>`).join('') + `<xhtml:link rel="alternate" hreflang="x-default" href="${u}"/>`;
    return alts.map(([l, h]) => `<url><loc>${h}</loc><lastmod>${last(s.id)}</lastmod><priority>${l === 'ar' ? '0.7' : '0.6'}</priority>${links}</url>`).join('\n');
  };
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
    D.items.map(one).join('\n') + '\n</urlset>\n';
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
