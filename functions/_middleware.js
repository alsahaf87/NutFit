// NutFit site middleware.
// - The site is public (the old password gate was removed; /__gate just redirects for old bookmarks).
// - Home page: swaps the hero animation for this week's episode (assets/hero/eps.json, new episode every Saturday, Riyadh time).
//   Preview any episode with /?ep=N.
// - Backup scheduler: page views also run the reminder tick, at most every 10 minutes.
import { onRequest as pushTick } from './api/push/tick.js';

function safeNext(n) {
  return typeof n === 'string' && n.startsWith('/') && !n.startsWith('//') && !n.startsWith('/\\') ? n : '/';
}

let lastTick = 0;
async function maybeTick(env) {
  try {
    if (Date.now() - lastTick < 600000) return; lastTick = Date.now();
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT)').run();
    const r = await env.DB.prepare("SELECT v FROM kv WHERE k='tick_at'").first();
    if (r && Date.now() - Number(r.v) < 600000) return;
    await env.DB.prepare("INSERT INTO kv (k,v) VALUES ('tick_at',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(String(Date.now())).run();
    await pushTick({ env });
  } catch (e) {}
}

// ---------- weekly hero episode ----------
const WEEK = 7 * 864e5;
let epsCache = null, epsAt = 0; const svgCache = new Map();
async function asset(env, origin, path) {
  const r = await env.ASSETS.fetch(new Request(origin + path));
  return r.ok ? r.text() : null;
}
async function episodeFor(env, url) {
  if (!epsCache || Date.now() - epsAt > 600000) {
    const t = await asset(env, url.origin, '/assets/hero/eps.json'); if (!t) return null;
    epsCache = JSON.parse(t); epsAt = Date.now(); svgCache.clear();
  }
  const eps = epsCache.eps || []; if (!eps.length) return null;
  const q = parseInt(url.searchParams.get('ep'));
  let i;
  if (q >= 1 && q <= eps.length) i = q - 1;
  else {
    const anchor = Date.parse((epsCache.anchor || '2026-11-28') + 'T00:00:00Z');
    const n = Math.floor((Date.now() + 3 * 36e5 - anchor) / WEEK);
    i = ((n % eps.length) + eps.length) % eps.length;
  }
  const e = eps[i];
  if (!svgCache.has(e.f)) svgCache.set(e.f, await asset(env, url.origin, '/assets/hero/' + e.f));
  const svg = svgCache.get(e.f); if (!svg) return null;
  return { svg, label: e.label, i };
}

export async function onRequest(ctx) {
  const { request, env, next } = ctx;
  const url = new URL(request.url);

  if (url.pathname === '/__gate') {
    let to = '/';
    if (request.method === 'POST') { const f = await request.formData().catch(() => null); to = safeNext(f ? String(f.get('next') || '/') : '/'); }
    return new Response(null, { status: 303, headers: { Location: to, 'Cache-Control': 'no-store' } });
  }

  // private data files (read only through owner APIs, e.g. /api/zatoona)
  if (url.pathname.startsWith('/data/') || url.pathname === '/data') return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });

  const page = request.method === 'GET' && !url.pathname.startsWith('/api/') && !url.pathname.startsWith('/assets/');
  if (page && env.DB) ctx.waitUntil(maybeTick(env));

  const res = await next();
  if (page && (url.pathname === '/' || url.pathname === '/index' || url.pathname === '/index.html') && env.ASSETS &&
      (res.headers.get('content-type') || '').includes('text/html')) {
    try {
      const ep = await episodeFor(env, url);
      if (ep) {
        const out = new HTMLRewriter()
          .on('#stage', { element(el) { el.setAttribute('aria-label', ep.label); el.setAttribute('data-ep', String(ep.i + 1)); } })
          .on('#stage > svg', { element(el) { el.setInnerContent(ep.svg, { html: true }); } })
          .transform(res);
        const r = new Response(out.body, out);
        r.headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
        return r;
      }
    } catch (e) {}
  }
  return res;
}
