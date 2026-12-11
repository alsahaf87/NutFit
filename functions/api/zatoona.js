// /api/zatoona — the doctor's daily evidence brief («الزتونة اليومية»), owner-only (Authorization: Bearer ADMIN_KEY).
// The briefs live in data/zatoona.json (newest first), which a daily scheduled task updates; /data/* is not served publicly.
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
const fails = new Map();
function same(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }

export async function loadBriefs(env, origin) {
  if (!env.ASSETS) return [];
  const r = await env.ASSETS.fetch(new Request((origin || 'https://nutfit.pages.dev') + '/data/zatoona.json'));
  if (!r.ok) return [];
  const d = await r.json();
  return Array.isArray(d) ? d : [];
}

export async function onRequestGet({ request, env }) {
  if (!env.ADMIN_KEY) return J({ error: 'setup' }, 503);
  const ip = request.headers.get('cf-connecting-ip') || 'x', n = Date.now();
  const f = (fails.get(ip) || []).filter(t => n - t < 9e5); if (f.length >= 8) return J({ error: 'locked' }, 429);
  const k = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!k || !same(k, env.ADMIN_KEY)) { f.push(n); fails.set(ip, f); return J({ error: 'auth' }, 401); }
  try { return J({ items: await loadBriefs(env, new URL(request.url).origin) }); }
  catch (e) { return J({ error: 'server' }, 500); }
}
