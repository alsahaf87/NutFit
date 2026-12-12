// NutFit site middleware.
// - The site is public (the old password gate was removed; /__gate just redirects for old bookmarks).
// - Home page hero is a static welcome video now (the weekly SVG episodes were retired in Dec 2026).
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

  return next();
}
