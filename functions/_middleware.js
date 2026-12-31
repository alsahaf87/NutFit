// NutFit site middleware.
// - The site is public (the old password gate was removed; /__gate just redirects for old bookmarks).
// - Home page hero is a static welcome video now (the weekly SVG episodes were retired in Dec 2026).
// - Backup scheduler: page views also run the reminder tick, at most every 10 minutes.
import { onRequest as pushTick } from './api/push/tick.js';
import { SSR_LANGS, pageOf } from './_i18n.js';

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

// ---------- videos: byte-range (206) responses ----------
// Pages' static assets ignore Range; iPhone Safari won't play <video> without it, and seeking needs it everywhere.
const vidCache = new Map();
async function serveVideo(request, env, url) {
  let v = vidCache.get(url.pathname);
  if (!v) {
    const r = await env.ASSETS.fetch(new Request(url.origin + url.pathname));
    if (!r.ok) return r;
    v = { buf: await r.arrayBuffer(), type: r.headers.get('content-type') || 'video/mp4', etag: r.headers.get('etag') || '' };
    if (vidCache.size > 6) vidCache.clear();
    vidCache.set(url.pathname, v);
  }
  const size = v.buf.byteLength, head = request.method === 'HEAD';
  const h = new Headers({ 'Content-Type': v.type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' });
  if (v.etag) h.set('ETag', v.etag);
  const m = /^bytes=(\d*)-(\d*)$/.exec((request.headers.get('Range') || '').trim());
  if (m && (m[1] !== '' || m[2] !== '')) {
    let start, end;
    if (m[1] === '') { start = Math.max(0, size - Number(m[2])); end = size - 1; }
    else { start = Number(m[1]); end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
    if (!(start <= end) || start >= size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    h.set('Content-Range', `bytes ${start}-${end}/${size}`); h.set('Content-Length', String(end - start + 1));
    return new Response(head ? null : v.buf.slice(start, end + 1), { status: 206, headers: h });
  }
  h.set('Content-Length', String(size));
  return new Response(head ? null : v.buf, { status: 200, headers: h });
}

export async function onRequest(ctx) {
  const { request, env, next } = ctx;
  const url = new URL(request.url);

  // ---------- one address: https://nutfitworld.com ----------
  // www -> apex (permanent). The old address nutfit.pages.dev forwards in the page itself (it first offers to carry
  // the visitor's saved data across); search engines and sitemap/robots requests get a permanent redirect here.
  if (url.hostname === 'www.nutfitworld.com' || (url.hostname === 'nutfit.pages.dev' && !url.pathname.startsWith('/api/') &&
      (url.pathname === '/sitemap.xml' || url.pathname === '/robots.txt' ||
       /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|twitter|linkedin|embedly|preview/i.test(request.headers.get('user-agent') || '')))) {
    return Response.redirect('https://nutfitworld.com' + url.pathname + url.search, 301);
  }

  if (url.pathname.startsWith('/assets/video/') && (request.method === 'GET' || request.method === 'HEAD') && env.ASSETS) {
    try { return await serveVideo(request, env, url); } catch (e) { return next(); }
  }

  if (url.pathname === '/__gate') {
    let to = '/';
    if (request.method === 'POST') { const f = await request.formData().catch(() => null); to = safeNext(f ? String(f.get('next') || '/') : '/'); }
    return new Response(null, { status: 303, headers: { Location: to, 'Cache-Control': 'no-store' } });
  }

  // private data files (read only through owner APIs, e.g. /api/zatoona)
  if (url.pathname.startsWith('/data/') || url.pathname === '/data') return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });

  const page = request.method === 'GET' && !url.pathname.startsWith('/api/') && !url.pathname.startsWith('/assets/');
  if (page && env.DB) ctx.waitUntil(maybeTick(env));

  // English / Urdu / Bengali: serve the page already translated (built by the site build into /assets/ssr/<lang>/<page>.page),
  // so search engines index a real page per language. The browser runtime still translates anything drawn later.
  const lang = url.searchParams.get('lang');
  if (page && SSR_LANGS[lang] && env.ASSETS && !url.pathname.startsWith('/supplement/') && !url.pathname.startsWith('/data')) {
    const pg = pageOf(url.pathname);
    if (/^(?:(?:exercise|recipe|diet|food)\/[a-z0-9-]{1,60}|[a-z0-9_-]{1,40})$/.test(pg)) {
      try {
        const r = await env.ASSETS.fetch(new Request(url.origin + '/assets/ssr/' + lang + '/' + pg + '.page'));
        if (r.ok) return new Response(r.body, { status: 200, headers: {
          'Content-Type': 'text/html; charset=utf-8', 'Content-Language': lang, 'Cache-Control': 'public, max-age=0, must-revalidate',
          'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin',
          'Permissions-Policy': 'geolocation=(), microphone=(self), camera=(self)', 'X-Frame-Options': 'SAMEORIGIN' } });
      } catch (e) { /* fall through to the Arabic page */ }
    }
  }

  return next();
}
