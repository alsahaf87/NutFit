// NutFit — private stats for the owner dashboard (GET /api/stats?days=30).
// Protected by the ADMIN_KEY secret (sent as "Authorization: Bearer <key>"). Needs D1 binding "DB".
// Two sources: "pv" = every real page load counted on the server (accurate, since Jan 2027);
// "ev" = what the page's script reports (tool use, WhatsApp clicks, first-ever visits, and visits before Jan 2027).
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
const fails = new Map();
function same(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
const rday = (off = 0) => new Date(Date.now() + 3 * 36e5 - off * 864e5).toISOString().slice(0, 10);
export async function onRequestGet({ request, env }) {
  if (!env.ADMIN_KEY) return J({ setup: { key: false, db: !!env.DB } }, 503);
  const ip = request.headers.get('cf-connecting-ip') || 'x', n = Date.now();
  const f = (fails.get(ip) || []).filter(t => n - t < 9e5); if (f.length >= 8) return J({ error: 'locked' }, 429);
  const auth = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!auth || !same(auth, env.ADMIN_KEY)) { f.push(n); fails.set(ip, f); return J({ error: 'auth' }, 401); }
  if (!env.DB) return J({ setup: { key: true, db: false } }, 503);
  const days = Math.min(400, Math.max(1, parseInt(new URL(request.url).searchParams.get('days')) || 30));
  const since = rday(days - 1), prevSince = rday(2 * days - 1), today = rday(0);
  const DB = env.DB;
  const all = (sql, ...a) => DB.prepare(sql).bind(...a).all().then(r => r.results || []);
  const one = (sql, ...a) => all(sql, ...a).then(r => r[0] || {});
  try {
    await DB.prepare('CREATE TABLE IF NOT EXISTS ev (day TEXT NOT NULL, ts INTEGER NOT NULL, path TEXT, ev TEXT, ref TEXT, dev TEXT, ctry TEXT, uv INTEGER DEFAULT 0, nv INTEGER DEFAULT 0)').run();
    await DB.prepare('CREATE TABLE IF NOT EXISTS pv (day TEXT NOT NULL, ts INTEGER NOT NULL, hr INTEGER, path TEXT, vh TEXT, src TEXT, dev TEXT, ctry TEXT, lang TEXT, ent INTEGER DEFAULT 0)').run();
    const nowRiyadhMin = (() => { const d = new Date(Date.now() + 3 * 36e5); return d.getUTCHours() * 60 + d.getUTCMinutes(); })();
    const [pvStart, tot, prev, series, evSeries, pages, lands, srcs, ctry, dev, lang, hours, evs, evTot, todayV, yestSame, live, live30] = await Promise.all([
      one('SELECT MIN(day) d FROM pv'),
      one("SELECT COUNT(*) views, SUM(ent) visits FROM pv WHERE day>=?", since),
      one("SELECT COUNT(*) views, SUM(ent) visits FROM pv WHERE day>=? AND day<?", prevSince, since),
      all("SELECT day, COUNT(*) views, COUNT(DISTINCT vh) visitors, SUM(ent) visits FROM pv WHERE day>=? GROUP BY day ORDER BY day", since),
      all("SELECT day, SUM(ev='view') views, SUM(uv) visitors, SUM(ev='wa') wa FROM ev WHERE day>=? GROUP BY day ORDER BY day", prevSince),
      all("SELECT path, COUNT(*) n, COUNT(DISTINCT day||vh) u FROM pv WHERE day>=? GROUP BY path ORDER BY n DESC LIMIT 20", since),
      all("SELECT path, COUNT(*) n FROM pv WHERE day>=? AND ent=1 GROUP BY path ORDER BY n DESC LIMIT 12", since),
      all("SELECT src, COUNT(DISTINCT day||vh) n FROM pv WHERE day>=? AND ent=1 GROUP BY src ORDER BY n DESC LIMIT 16", since),
      all("SELECT ctry, COUNT(DISTINCT day||vh) n FROM pv WHERE day>=? GROUP BY ctry ORDER BY n DESC LIMIT 15", since),
      all("SELECT dev, COUNT(DISTINCT day||vh) n FROM pv WHERE day>=? GROUP BY dev", since),
      all("SELECT lang, COUNT(DISTINCT day||vh) n FROM pv WHERE day>=? GROUP BY lang ORDER BY n DESC", since),
      all("SELECT hr, COUNT(DISTINCT day||vh) n FROM pv WHERE day>=? GROUP BY hr", since),
      all("SELECT ev, COUNT(*) n FROM ev WHERE day>=? AND ev<>'view' GROUP BY ev ORDER BY n DESC", since),
      one("SELECT SUM(nv) newv, SUM(ev='wa') wa, SUM(uv) visitors, SUM(ev='view') views FROM ev WHERE day>=?", since),
      one("SELECT COUNT(*) views, COUNT(DISTINCT vh) visitors FROM pv WHERE day=?", today),
      one("SELECT COUNT(DISTINCT vh) visitors FROM pv WHERE day=? AND (hr*60) <= ?", rday(1), nowRiyadhMin),
      one("SELECT COUNT(DISTINCT vh) n FROM pv WHERE ts>?", Date.now() - 5 * 6e4),
      one("SELECT COUNT(DISTINCT vh) n FROM pv WHERE ts>?", Date.now() - 30 * 6e4),
    ]);
    // unique visitors for the period and the period before (a visitor = one device on one day)
    const [vis, pvis] = await Promise.all([
      one("SELECT COUNT(*) n FROM (SELECT DISTINCT day, vh FROM pv WHERE day>=?)", since),
      one("SELECT COUNT(*) n FROM (SELECT DISTINCT day, vh FROM pv WHERE day>=? AND day<?)", prevSince, since),
    ]);
    return J({ days, since, today, pvStart: pvStart.d || null,
      tot: { views: tot.views || 0, visits: tot.visits || 0, visitors: vis.n || 0, newv: evTot.newv || 0, wa: evTot.wa || 0 },
      prev: { views: prev.views || 0, visits: prev.visits || 0, visitors: pvis.n || 0 },
      old: { views: evTot.views || 0, visitors: evTot.visitors || 0 },
      series, evSeries, pages, lands, srcs, ctry, dev, lang, hours, evs,
      todayV: { views: todayV.views || 0, visitors: todayV.visitors || 0 }, yestSame: yestSame.visitors || 0, live: live.n || 0, live30: live30.n || 0 });
  } catch (e) { return J({ error: 'db', detail: String(e).slice(0, 200) }, 500); }
}
