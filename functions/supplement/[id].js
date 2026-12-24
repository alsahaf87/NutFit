import { loadData, renderSupp } from './_render.js';
import { SSR_LANGS, makeTranslator, translateHtml } from '../_i18n.js';
export async function onRequestGet({ params, env, request }) {
  const url = new URL(request.url), origin = url.origin;
  const id = String(params.id || '').toLowerCase().replace(/\.html$/, '');
  if (!/^[a-z0-9-]{1,60}$/.test(id)) return notFound(env, origin);
  const L = url.searchParams.get('lang');
  const ssr = SSR_LANGS[L] ? L : null;   // English / Urdu / Bengali: translated on the server so search engines see the language
  const getJ = async p => { try { const r = await env.ASSETS.fetch(new Request(origin + p)); return r.ok ? await r.json() : null; } catch (e) { return null; } };
  const [shellR, D, common, own, dyn] = await Promise.all([
    env.ASSETS.fetch(new Request(origin + '/_supp')), loadData(env, origin),
    ssr ? getJ('/assets/i18n/' + ssr + '/supp/_common.json') : null,
    ssr ? getJ('/assets/i18n/' + ssr + '/supp/' + id + '.json') : null,
    ssr ? getJ('/assets/i18n/dyn.json') : null]);
  if (!shellR.ok || !D) return new Response('Temporarily unavailable', { status: 503 });
  let html = renderSupp(await shellR.text(), D, id);
  if (!html) return notFound(env, origin);
  if (ssr && common) {
    try {
      const dict = { d: Object.assign({}, common.d, own ? own.d : {}), p: common.p || [] };
      html = translateHtml(html, ssr, makeTranslator(ssr, dict, dyn), 'https://nutfitworld.com/supplement/' + id + '?lang=' + ssr);
    } catch (e) { /* fall back to the Arabic page; the browser still translates it */ }
  }
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600', 'content-language': ssr || 'ar' } });
}
async function notFound(env, origin) {
  const r = await env.ASSETS.fetch(new Request(origin + '/404'));
  return new Response(await r.text(), { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
}
