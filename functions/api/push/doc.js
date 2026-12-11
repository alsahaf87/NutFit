// /api/push/doc — owner-only (Authorization: Bearer ADMIN_KEY). Turns the daily «زتونة» notification on/off for this device.
// POST {sub, tzo, on}  -> {ok, doc}. Keeps any other reminders already saved for the same device.
import { J, ensure, parsePrefs } from './_lib.js';
import { loadBriefs } from '../zatoona.js';
function same(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }

async function _onRequestPost({ request, env }) {
  if (!env.DB || !env.ADMIN_KEY) return J({ error: 'setup' }, 503);
  const o = request.headers.get('Origin'); if (o && o !== new URL(request.url).origin) return J({ error: 'origin' }, 403);
  const k = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!k || !same(k, env.ADMIN_KEY)) return J({ error: 'auth' }, 401);
  let b; try { b = await request.json(); } catch (e) { return J({ error: 'json' }, 400); }
  const s = b && b.sub;
  if (!s || typeof s.endpoint !== 'string' || !/^https:\/\//.test(s.endpoint) || s.endpoint.length > 1000 || !s.keys || !s.keys.p256dh || !s.keys.auth) return J({ error: 'sub' }, 400);
  await ensure(env.DB);
  const on = b.on !== false;
  const tzo = b.tzo != null ? Math.max(-840, Math.min(840, parseInt(b.tzo, 10) || 0)) : -120;
  const cur = await env.DB.prepare('SELECT prefs FROM push WHERE ep=?').bind(s.endpoint).first();
  const P = cur ? parsePrefs(cur.prefs) : { walk: false };
  P.doc = on;
  if (on && !P.zl) { const L = await loadBriefs(env, new URL(request.url).origin).catch(() => []); P.zl = L[0] ? L[0].id : ''; }
  const sub = JSON.stringify({ endpoint: s.endpoint, keys: { p256dh: String(s.keys.p256dh).slice(0, 200), auth: String(s.keys.auth).slice(0, 100) } });
  if (cur) await env.DB.prepare('UPDATE push SET sub=?, prefs=?, tzo=?, fails=0 WHERE ep=?').bind(sub, JSON.stringify(P), tzo, s.endpoint).run();
  else await env.DB.prepare('INSERT INTO push (ep,sub,hm,tzo,goal,last_day,created,fails,prefs,wlast) VALUES (?,?,1080,?,7000,NULL,?,0,?,0)').bind(s.endpoint, sub, tzo, Date.now(), JSON.stringify(P)).run();
  return J({ ok: true, doc: on });
}

export async function onRequestPost(c) { try { return await _onRequestPost(c); } catch (e) { return J({ error: 'server', m: String(e && e.message || e).slice(0, 200) }, 500); } }
