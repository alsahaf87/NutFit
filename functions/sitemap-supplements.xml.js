import { loadData } from './supplement/_render.js';
export async function onRequestGet({ env, request }) {
  const D = await loadData(env, new URL(request.url).origin);
  if (!D) return new Response('Temporarily unavailable', { status: 503 });
  const last = id => [D.items.find(s => s.id === id).added, (D.notes[id] || [])[0] && D.notes[id][0].date, D.built].filter(Boolean).sort().pop();
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    D.items.map(s => `<url><loc>https://nutfitworld.com/supplement/${s.id}</loc><lastmod>${last(s.id)}</lastmod><priority>0.7</priority></url>`).join('\n') + '\n</urlset>\n';
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}
