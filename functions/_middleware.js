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


// ---------- accurate server-side visit counter ----------
// Every real page load is counted here, even when the visitor's browser blocks scripts or leaves before the page
// finishes loading. Stored: day, hour, page, source site, device, country, language, and a one-day visitor code
// (a hash of the connection + browser with a secret that changes daily). No IP, no cookies, no personal data.
const BOT = /bot\b|bot\/|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|facebookexternalhit|meta-external|whatsapp|telegram|twitter|linkedin|embedly|discord|skype|slack|curl|wget|python|go-http|java\/|okhttp|axios|node-fetch|undici|scrapy|httpclient|monitor|uptime|pingdom|ahrefs|semrush|mj12|dotbot|petal|yandex|baidu|bytespider|gptbot|claude|anthropic|perplexity|ccbot|amazonbot|applebot|google-inspection|chrome-lighthouse|phantom|selenium|puppeteer|playwright/i;
const DC_ASN = new Set([16509, 14618, 15169, 396982, 8075, 14061, 16276, 24940, 63949, 45102, 132203, 31898, 20473, 9009, 51167, 60781, 212238, 36352, 55286, 397423]);
const SRC_HOST = [[/(^|\.)(facebook\.com|fb\.me|fb\.com|fb\.watch)$/, 'facebook'], [/(^|\.)instagram\.com$/, 'instagram'], [/(^|\.)(google\.[a-z.]+|googleadservices\.com)$/, 'google'],
  [/(^|\.)(bing\.com|msn\.com)$/, 'bing'], [/(^|\.)(t\.co|x\.com|twitter\.com)$/, 'x'], [/(^|\.)(youtube\.com|youtu\.be)$/, 'youtube'], [/(^|\.)(pinterest\.[a-z.]+|pin\.it)$/, 'pinterest'],
  [/(^|\.)snapchat\.com$/, 'snapchat'], [/(^|\.)tiktok\.com$/, 'tiktok'], [/(^|\.)(whatsapp\.com|wa\.me)$/, 'whatsapp'], [/(^|\.)(t\.me|telegram\.org)$/, 'telegram'],
  [/(^|\.)(duckduckgo\.com|yahoo\.com|yandex\.[a-z]+|ecosia\.org|brave\.com)$/, 'search'], [/(^|\.)(chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com)$/, 'ai']];
function srcOf(url, ref, ua) {
  const q = url.searchParams, u = (q.get('utm_source') || '').toLowerCase();
  if (u) { for (const k of ['facebook', 'instagram', 'google', 'youtube', 'pinterest', 'snapchat', 'tiktok', 'whatsapp', 'telegram', 'x']) if (u.includes(k) || (k === 'facebook' && /^fb/.test(u)) || (k === 'instagram' && /^ig/.test(u))) return k; return u.replace(/[^a-z0-9_.-]/g, '').slice(0, 20) || 'other'; }
  if (q.has('fbclid')) return /instagram/i.test(ua) ? 'instagram' : 'facebook';
  if (q.has('igshid') || q.has('igsh')) return 'instagram';
  if (q.has('gclid') || q.has('gbraid') || q.has('wbraid')) return 'google';
  if (q.has('ttclid')) return 'tiktok';
  if (q.has('ScCid') || q.has('sccid')) return 'snapchat';
  if (/Instagram/i.test(ua)) return 'instagram';
  if (/FBAN|FBAV|FB_IAB|FBIOS|\[FB/i.test(ua)) return 'facebook';
  if (/Snapchat/i.test(ua)) return 'snapchat';
  if (/musical_ly|BytedanceWebview|TikTok|trill_/i.test(ua)) return 'tiktok';
  if (/Pinterest\//i.test(ua)) return 'pinterest';
  if (ref) { for (const [re, s] of SRC_HOST) if (re.test(ref)) return s; return 'site:' + ref.slice(0, 40); }
  return 'direct';
}
let pvReady = false;
async function logView(request, env, url) {
  try {
    const h = request.headers, ua = h.get('user-agent') || '';
    if (!/Mozilla\//.test(ua) || BOT.test(ua)) return;
    if (/prefetch|prerender/i.test((h.get('sec-purpose') || '') + (h.get('purpose') || '') + (h.get('x-moz') || ''))) return;
    const dest = h.get('sec-fetch-dest');
    if (dest ? dest !== 'document' : !h.get('accept-language')) return;
    if (/(^|;\s*)nf_own=1/.test(h.get('cookie') || '')) return;
    const cf = request.cf || {};
    if (DC_ASN.has(Number(cf.asn))) return;
    let ref = ''; try { const r = h.get('referer'); if (r) { const x = new URL(r).hostname.replace(/^www\./, ''); if (x !== url.hostname && x !== 'nutfitworld.com' && !/nutfit\.pages\.dev$/.test(x)) ref = x; else ref = '='; } } catch (e) {}
    const ent = ref === '=' ? 0 : 1; if (ref === '=') ref = '';
    const src = ent ? srcOf(url, ref, ua) : '';
    const now = Date.now(), rt = new Date(now + 3 * 36e5), day = rt.toISOString().slice(0, 10), hr = rt.getUTCHours();
    const ip = h.get('cf-connecting-ip') || '';
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(day + '|' + (env.ADMIN_KEY || 'nf') + '|' + ip + '|' + ua));
    const vh = [...new Uint8Array(buf).slice(0, 8)].map(b => b.toString(16).padStart(2, '0')).join('');
    const dev = /iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua) ? 't' : /Mobi|iPhone|iPod|Android|IEMobile|Opera Mini/i.test(ua) ? 'm' : 'd';
    let path = url.pathname.replace(/\.html$/, '').replace(/\/index$/, '/') || '/';
    if (path.length > 1) path = path.replace(/\/$/, '');
    path = path.slice(0, 70);
    const lang = /^(en|ur|bn)$/.test(url.searchParams.get('lang') || '') ? url.searchParams.get('lang') : 'ar';
    if (!pvReady) {
      await env.DB.prepare('CREATE TABLE IF NOT EXISTS pv (day TEXT NOT NULL, ts INTEGER NOT NULL, hr INTEGER, path TEXT, vh TEXT, src TEXT, dev TEXT, ctry TEXT, lang TEXT, ent INTEGER DEFAULT 0)').run();
      await env.DB.prepare('CREATE INDEX IF NOT EXISTS pv_day ON pv(day)').run();
      await env.DB.prepare('CREATE INDEX IF NOT EXISTS pv_ts ON pv(ts)').run();
      pvReady = true;
    }
    await env.DB.prepare('INSERT INTO pv (day, ts, hr, path, vh, src, dev, ctry, lang, ent) VALUES (?,?,?,?,?,?,?,?,?,?)')
      .bind(day, now, hr, path, vh, src, dev, String(cf.country || '').slice(0, 2), lang, ent).run();
    if (Math.random() < 0.002) await env.DB.prepare("DELETE FROM pv WHERE day < date('now','-400 days')").run();
  } catch (e) { /* never break the page */ }
}
const NOCOUNT = /^\/(admin|clinic|__gate|404|move|_supp)(\.html)?$/;

export async function onRequest(ctx) {
  const res = await route(ctx);
  try {
    const { request, env } = ctx, url = new URL(request.url);
    if (env.DB && request.method === 'GET' && res && res.status === 200 && !url.pathname.startsWith('/api/') && !url.pathname.startsWith('/assets/') &&
        !url.pathname.startsWith('/data') && !NOCOUNT.test(url.pathname) && (!/\.[a-z0-9]{2,5}$/i.test(url.pathname) || /\.html$/i.test(url.pathname)) &&
        /text\/html/i.test(res.headers.get('content-type') || '') && (url.hostname === 'nutfitworld.com' || url.hostname.endsWith('nutfit.pages.dev')))
      ctx.waitUntil(logView(request, env, url));
  } catch (e) {}
  return res;
}

async function route(ctx) {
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
