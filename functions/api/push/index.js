// /api/push  GET -> VAPID public key ; POST -> save/update subscription ; DELETE -> remove
import { J, ensure, vapid } from './_lib.js';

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
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(b.t || '18:00');
  const hm = m ? (+m[1]) * 60 + (+m[2]) : 1080;
  const tzo = Math.max(-840, Math.min(840, parseInt(b.tzo, 10) || 0));
  const goal = Math.max(1000, Math.min(30000, parseInt(b.goal, 10) || 7000));
  await ensure(env.DB);
  // if today's time already passed, start from tomorrow
  const now = new Date(Date.now() - tzo * 60000), nowMin = now.getUTCHours() * 60 + now.getUTCMinutes();
  const last = nowMin >= hm ? now.toISOString().slice(0, 10) : null;
  const sub = JSON.stringify({ endpoint: s.endpoint, keys: { p256dh: String(s.keys.p256dh).slice(0, 200), auth: String(s.keys.auth).slice(0, 100) } });
  await env.DB.prepare('INSERT INTO push (ep,sub,hm,tzo,goal,last_day,created,fails) VALUES (?,?,?,?,?,?,?,0) ON CONFLICT(ep) DO UPDATE SET sub=excluded.sub, hm=excluded.hm, tzo=excluded.tzo, goal=excluded.goal, last_day=excluded.last_day, fails=0')
    .bind(s.endpoint, sub, hm, tzo, goal, last, Date.now()).run();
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
