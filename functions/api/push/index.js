// /api/push  GET -> VAPID public key ; POST -> save/update subscription ; DELETE -> remove
import { J, ensure, vapid, parsePrefs, cleanWater, cleanMeds, cleanDaily, cleanWeigh, cleanShot, localNow } from './_lib.js';

async function _onRequestGet({ env }) {
  if (!env.DB) return J({ error: 'setup' }, 503);
  await ensure(env.DB);
  const v = await vapid(env.DB);
  return J({ key: v.pub });
}
function okOrigin(request) {
  const o = request.headers.get('Origin');
  return !o || o === new URL(request.url).origin;
}
async function _onRequestPost({ request, env }) {
  if (!env.DB) return J({ error: 'setup' }, 503);
  if (!okOrigin(request)) return J({ error: 'origin' }, 403);
  let b; try { b = await request.json(); } catch (e) { return J({ error: 'json' }, 400); }
  const s = b && b.sub;
  if (!s || typeof s.endpoint !== 'string' || !/^https:\/\//.test(s.endpoint) || s.endpoint.length > 1000 || !s.keys || !s.keys.p256dh || !s.keys.auth) return J({ error: 'sub' }, 400);
  await ensure(env.DB);
  const cur = await env.DB.prepare('SELECT hm, tzo, goal, last_day, prefs FROM push WHERE ep=?').bind(s.endpoint).first();
  const prefs = cur ? parsePrefs(cur.prefs) : { walk: false };
  const m = typeof b.t === 'string' ? /^([01]\d|2[0-3]):([0-5]\d)$/.exec(b.t) : null;
  if (m) prefs.walk = true;
  if (b.walk === false) prefs.walk = false;
  const w = cleanWater(b.water); if (w) prefs.water = w;
  // times already passed today count as done, so saving at 10:00 doesn't fire a 9:00 reminder right away
  const tz0 = b.tzo != null ? Math.max(-840, Math.min(840, parseInt(b.tzo, 10) || 0)) : (cur ? cur.tzo : 0), ln = localNow(tz0);
  const md = cleanMeds(b.meds); if (md) { prefs.meds = md; prefs.ms = { d: ln.day, s: md.times.filter(t => t <= ln.min) }; }
  const fd = cleanDaily(b.food, 1260); if (fd) { prefs.food = fd; prefs.fd = fd.hm <= ln.min ? ln.day : (prefs.fd === ln.day ? null : prefs.fd); }
  const wg = cleanWeigh(b.weigh); if (wg) { prefs.weigh = wg; prefs.wd = wg.dow === ln.dow && wg.hm <= ln.min ? ln.day : null; }
  const sh = cleanShot(b.shot); if (sh) { prefs.shot = sh; prefs.sd = (sh.dow === 7 || sh.dow === ln.dow) && sh.hm <= ln.min ? ln.day : null; }
  const hm = m ? (+m[1]) * 60 + (+m[2]) : (cur ? cur.hm : 1080);
  const tzo = b.tzo != null ? Math.max(-840, Math.min(840, parseInt(b.tzo, 10) || 0)) : (cur ? cur.tzo : 0);
  const goal = b.goal != null ? Math.max(1000, Math.min(30000, parseInt(b.goal, 10) || 7000)) : (cur ? cur.goal : 7000);
  // if the (new) walk time already passed today, start from tomorrow
  const now = new Date(Date.now() - tzo * 60000), nowMin = now.getUTCHours() * 60 + now.getUTCMinutes(), today = now.toISOString().slice(0, 10);
  const last = m ? (nowMin >= hm ? today : null) : (cur ? cur.last_day : (nowMin >= hm ? today : null));
  const sub = JSON.stringify({ endpoint: s.endpoint, keys: { p256dh: String(s.keys.p256dh).slice(0, 200), auth: String(s.keys.auth).slice(0, 100) } });
  await env.DB.prepare('INSERT INTO push (ep,sub,hm,tzo,goal,last_day,created,fails,prefs,wlast) VALUES (?,?,?,?,?,?,?,0,?,0) ON CONFLICT(ep) DO UPDATE SET sub=excluded.sub, hm=excluded.hm, tzo=excluded.tzo, goal=excluded.goal, last_day=excluded.last_day, fails=0, prefs=excluded.prefs')
    .bind(s.endpoint, sub, hm, tzo, goal, last, Date.now(), JSON.stringify(prefs)).run();
  return J({ ok: true, prefs });
}
// GET-like read of own prefs
export async function onRequestPut({ request, env }) {
  if (!env.DB) return J({ error: 'setup' }, 503);
  let b; try { b = await request.json(); } catch (e) { return J({ error: 'json' }, 400); }
  await ensure(env.DB);
  const r = await env.DB.prepare('SELECT hm, prefs FROM push WHERE ep=?').bind(String(b.endpoint || '')).first();
  if (!r) return J({ error: 'unknown' }, 404);
  return J({ hm: r.hm, prefs: parsePrefs(r.prefs) });
  return J({ ok: true });
}
async function _onRequestDelete({ request, env }) {
  if (!env.DB) return J({ error: 'setup' }, 503);
  if (!okOrigin(request)) return J({ error: 'origin' }, 403);
  let b; try { b = await request.json(); } catch (e) { return J({ error: 'json' }, 400); }
  if (b && typeof b.endpoint === 'string') { await ensure(env.DB); await env.DB.prepare('DELETE FROM push WHERE ep=?').bind(b.endpoint).run(); }
  return J({ ok: true });
}

export async function onRequestGet(c) { try { return await _onRequestGet(c); } catch (e) { return J({ error: 'server', m: String(e && e.message || e).slice(0, 200) }, 500); } }
export async function onRequestPost(c) { try { return await _onRequestPost(c); } catch (e) { return J({ error: 'server', m: String(e && e.message || e).slice(0, 200) }, 500); } }
export async function onRequestDelete(c) { try { return await _onRequestDelete(c); } catch (e) { return J({ error: 'server', m: String(e && e.message || e).slice(0, 200) }, 500); } }
