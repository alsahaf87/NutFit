import { loadData, renderSupp } from './_render.js';
export async function onRequestGet({ params, env, request }) {
  const origin = new URL(request.url).origin;
  const id = String(params.id || '').toLowerCase().replace(/\.html$/, '');
  if (!/^[a-z0-9-]{1,60}$/.test(id)) return notFound(env, origin);
  const [shellR, D] = await Promise.all([env.ASSETS.fetch(new Request(origin + '/_supp')), loadData(env, origin)]);
  if (!shellR.ok || !D) return new Response('Temporarily unavailable', { status: 503 });
  const html = renderSupp(await shellR.text(), D, id);
  if (!html) return notFound(env, origin);
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' } });
}
async function notFound(env, origin) {
  const r = await env.ASSETS.fetch(new Request(origin + '/404'));
  return new Response(await r.text(), { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
}
