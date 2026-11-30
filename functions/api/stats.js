// NutFit — private stats for the owner dashboard (GET /api/stats?days=30).
// Protected by the ADMIN_KEY secret (sent as "Authorization: Bearer <key>"). Needs D1 binding "DB".
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
const fails = new Map();
function same(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
export async function onRequestGet({ request, env }) {
  if (!env.ADMIN_KEY) return J({ setup: { key: false, db: !!env.DB } }, 503);
  const ip = request.headers.get('cf-connecting-ip') || 'x', n = Date.now();
  const f = (fails.get(ip) || []).filter(t => n - t < 9e5); if (f.length >= 8) return J({ error: 'locked' }, 429);
  const auth = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!auth || !same(auth, env.ADMIN_KEY)) { f.push(n); fails.set(ip, f); return J({ error: 'auth' }, 401); }
  if (!env.DB) return J({ setup: { key: true, db: false } }, 503);
  const days = Math.min(400, Math.max(1, parseInt(new URL(request.url).searchParams.get('days')) || 30));
  const since = new Date(Date.now() + 3 * 36e5 - (days - 1) * 864e5).toISOString().slice(0, 10);
  const q = (sql, ...a) => env.DB.prepare(sql).bind(since, ...a).all().then(r => r.results || []);
  try {
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS ev (day TEXT NOT NULL, ts INTEGER NOT NULL, path TEXT, ev TEXT, ref TEXT, dev TEXT, ctry TEXT, uv INTEGER DEFAULT 0, nv INTEGER DEFAULT 0)').run();
    const [tot, series, pages, refs, ctry, dev, evs, today, live] = await Promise.all([
      q("SELECT SUM(ev='view') views, SUM(uv) visitors, SUM(nv) newv, SUM(ev='wa') wa FROM ev WHERE day>=?"),
      q("SELECT day, SUM(ev='view') views, SUM(uv) visitors, SUM(ev='wa') wa FROM ev WHERE day>=? GROUP BY day ORDER BY day"),
      q("SELECT path, COUNT(*) n FROM ev WHERE day>=? AND ev='view' GROUP BY path ORDER BY n DESC LIMIT 15"),
      q("SELECT ref, SUM(uv) n FROM ev WHERE day>=? AND ev='view' AND ref<>'' GROUP BY ref ORDER BY n DESC LIMIT 12"),
      q("SELECT ctry, SUM(uv) n FROM ev WHERE day>=? AND ev='view' GROUP BY ctry ORDER BY n DESC LIMIT 12"),
      q("SELECT dev, SUM(uv) n FROM ev WHERE day>=? AND ev='view' GROUP BY dev"),
      q("SELECT ev, COUNT(*) n FROM ev WHERE day>=? AND ev<>'view' GROUP BY ev ORDER BY n DESC"),
      env.DB.prepare("SELECT SUM(ev='view') views, SUM(uv) visitors FROM ev WHERE day=?").bind(new Date(Date.now() + 3 * 36e5).toISOString().slice(0, 10)).all().then(r => r.results[0] || {}),
      env.DB.prepare("SELECT COUNT(*) n FROM ev WHERE ts>? AND ev='view'").bind(Date.now() - 30 * 6e4).all().then(r => (r.results[0] || {}).n || 0),
    ]);
    return J({ days, since, tot: tot[0] || {}, series, pages, refs, ctry, dev, evs, today, live });
  } catch (e) { return J({ error: 'db', detail: String(e).slice(0, 200) }, 500); }
}
