// /api/push/test — sends a test notification to one already-registered subscription (the caller's own).
import { J, ensure, vapid, send } from './_lib.js';
async function _onRequestPost({ request, env }) {
  if (!env.DB) return J({ error: 'setup' }, 503);
  const o = request.headers.get('Origin'); if (o && o !== new URL(request.url).origin) return J({ error: 'origin' }, 403);
  let b; try { b = await request.json(); } catch (e) { return J({ error: 'json' }, 400); }
  await ensure(env.DB);
  const r = await env.DB.prepare('SELECT sub, goal FROM push WHERE ep=?').bind(String(b.endpoint || '')).first();
  if (!r) return J({ error: 'unknown' }, 404);
  const v = await vapid(env.DB);
  const st = await send(v, JSON.parse(r.sub), { title: '✅ الإشعارات شغالة!', body: 'هيوصلك تذكير المشي كل يوم في ميعادك. يلا نبدأ؟ 🚶', url: '/steps?go=1', tag: 'nf-test' }, 600);
  return J({ status: st }, st >= 200 && st < 300 ? 200 : 502);
}

export async function onRequestPost(c) { try { return await _onRequestPost(c); } catch (e) { return J({ error: 'server', m: String(e && e.message || e).slice(0, 200) }, 500); } }
