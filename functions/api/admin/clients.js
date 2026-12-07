// NutFit — owner view of registered clients who agreed to share their data (ADMIN_KEY bearer).
// GET  /api/admin/clients            → list (all accounts: name/phone/dates; data summary only for share=1)
// GET  /api/admin/clients?id=N       → that client's saved data (only if share=1)
// POST /api/admin/clients {id, action:'temp'} → sets a temporary password and returns it (client must change it)
// POST /api/admin/clients {id, action:'delete'} → deletes the account and its saved data
import { J, ensure, hashPw, same, rnd, sameOrigin } from '../_auth.js';
const fails = new Map();
function guard(request, env) {
  if (!env.ADMIN_KEY) return J({ error: 'setup' }, 503);
  const ip = request.headers.get('cf-connecting-ip') || 'x', n = Date.now();
  const f = (fails.get(ip) || []).filter(t => n - t < 9e5); if (f.length >= 8) return J({ error: 'locked' }, 429);
  const a = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!a || !same(a, env.ADMIN_KEY)) { f.push(n); fails.set(ip, f); return J({ error: 'auth' }, 401); }
  if (!env.DB) return J({ error: 'db' }, 503);
  return null;
}
const pj = s => { try { return JSON.parse(s) } catch (e) { return null } };
function summary(data) {
  const d = data || {}; const o = {};
  const w = pj(d.nf_wlog); if (Array.isArray(w) && w.length) { const l = w[w.length - 1]; o.weight = l.w ?? null; o.wd = l.d || ''; o.w0 = w[0].w ?? null; o.wn = w.length; }
  const ib = pj(d.nf_ibhist); if (Array.isArray(ib)) o.inbody = ib.length;
  const li = pj(d.nf_lift); if (li && Array.isArray(li.sessions)) o.lift = li.sessions.length;
  const rp = pj(d.nf_reps_log); if (Array.isArray(rp)) o.reps = rp.length;
  const di = pj(d.nf_diary); if (di && typeof di === 'object') o.diary = Object.keys(di).length;
  const tg = pj(d.nf_targets); if (tg && tg.kcal) o.kcal = tg.kcal;
  return o;
}
export async function onRequestGet({ request, env }) {
  const g = guard(request, env); if (g) return g;
  const db = env.DB; await ensure(db);
  const id = parseInt(new URL(request.url).searchParams.get('id'));
  if (id) {
    const u = await db.prepare('SELECT id, phone, name, share, created, last FROM users WHERE id=?').bind(id).first();
    if (!u) return J({ error: 'notfound' }, 404);
    if (!u.share) return J({ error: 'noshare', user: u }, 403);
    const r = await db.prepare('SELECT data, updated, size FROM udata WHERE uid=?').bind(id).first();
    return J({ user: u, data: r ? JSON.parse(r.data) : {}, updated: r ? r.updated : null });
  }
  const rows = (await db.prepare('SELECT u.id, u.phone, u.name, u.share, u.created, u.last, d.data, d.updated, d.size FROM users u LEFT JOIN udata d ON d.uid=u.id ORDER BY u.last DESC LIMIT 500').all()).results || [];
  const total = (await db.prepare('SELECT COUNT(*) n, SUM(share) s FROM users').first()) || {};
  return J({ total: total.n || 0, shared: total.s || 0, clients: rows.map(r => ({ id: r.id, name: r.name, phone: r.phone, share: !!r.share, created: r.created, last: r.last, updated: r.updated, size: r.size || 0, sum: r.share ? summary(pj(r.data)) : null })) });
}
export async function onRequestPost({ request, env }) {
  const g = guard(request, env); if (g) return g;
  if (!sameOrigin(request)) return J({ error: 'origin' }, 403);
  const db = env.DB; await ensure(db);
  const b = await request.json().catch(() => ({})) || {};
  const id = parseInt(b.id); if (!id) return J({ error: 'id' }, 400);
  if (b.action === 'temp') {
    const abc = '23456789'; const a = rnd(8); let t = ''; for (const x of a) t += abc[x % abc.length];
    const r = await db.prepare('UPDATE users SET pw=?, temp=1 WHERE id=?').bind(await hashPw(t), id).run();
    if (!r.meta.changes) return J({ error: 'notfound' }, 404);
    await db.prepare('DELETE FROM sessions WHERE uid=?').bind(id).run();
    return J({ ok: true, temp: t });
  }
  if (b.action === 'delete') {
    const r = await db.prepare('SELECT id FROM users WHERE id=?').bind(id).first();
    if (!r) return J({ error: 'notfound' }, 404);
    await db.batch([db.prepare('DELETE FROM udata WHERE uid=?').bind(id), db.prepare('DELETE FROM sessions WHERE uid=?').bind(id), db.prepare('DELETE FROM users WHERE id=?').bind(id)]);
    return J({ ok: true });
  }
  return J({ error: 'action' }, 400);
}
