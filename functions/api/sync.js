// NutFit — per-user data sync. GET → {data, ts, rev}; POST {changes:{key:[value, ts]}, del:{key:ts}} → merged {data, ts, rev}
// Last-write-wins per key (by client timestamp). Values are strings (localStorage values).
import { J, ensure, currentUser, sameOrigin } from './_auth.js';
const KEY_OK = k => typeof k === 'string' && /^(nf|nut-)[A-Za-z0-9_\-]{0,40}$/.test(k) && !k.startsWith('nf__') && !/^nf_(clinic|adm|t_first|t_day|sp|gate)$/.test(k);
const MAX_VAL = 400000, MAX_ALL = 1800000;

async function load(db, uid) {
  const r = await db.prepare('SELECT data, ts, rev FROM udata WHERE uid=?').bind(uid).first();
  return r ? { data: JSON.parse(r.data), ts: JSON.parse(r.ts), rev: r.rev } : { data: {}, ts: {}, rev: 0 };
}
export async function onRequestGet({ request, env }) {
  if (!env.DB) return J({ error: 'db' }, 503);
  const u = await currentUser(env, request); if (!u) return J({ error: 'auth' }, 401);
  return J(await load(env.DB, u.id));
}
export async function onRequestPost({ request, env }) {
  if (!env.DB) return J({ error: 'db' }, 503);
  if (!sameOrigin(request)) return J({ error: 'origin' }, 403);
  const u = await currentUser(env, request); if (!u) return J({ error: 'auth' }, 401);
  const raw = await request.text(); if (raw.length > MAX_ALL + 100000) return J({ error: 'big' }, 413);
  let b; try { b = JSON.parse(raw) } catch (e) { return J({ error: 'json' }, 400) }
  const db = env.DB; await ensure(db);
  const now = Date.now();
  for (let attempt = 0; attempt < 3; attempt++) {
    const cur = await load(db, u.id); let changed = 0;
    for (const [k, pair] of Object.entries(b.changes || {})) {
      if (!KEY_OK(k) || !Array.isArray(pair)) continue;
      const v = String(pair[0] ?? ''); const t = Math.min(+pair[1] || 0, now + 6e4);
      if (v.length > MAX_VAL) continue;
      if (t >= (cur.ts[k] || 0)) { cur.data[k] = v; cur.ts[k] = t; changed++; }
    }
    for (const [k, t0] of Object.entries(b.del || {})) {
      if (!KEY_OK(k)) continue; const t = Math.min(+t0 || 0, now + 6e4);
      if (t >= (cur.ts[k] || 0) && k in cur.data) { delete cur.data[k]; cur.ts[k] = t; changed++; }
    }
    if (!changed) return J(cur);
    const ds = JSON.stringify(cur.data), ts = JSON.stringify(cur.ts);
    if (ds.length > MAX_ALL) return J({ error: 'big', msg: 'بياناتك كبيرة أوي على الحفظ.' }, 413);
    const r = cur.rev
      ? await db.prepare('UPDATE udata SET data=?, ts=?, rev=rev+1, updated=?, size=? WHERE uid=? AND rev=?').bind(ds, ts, now, ds.length, u.id, cur.rev).run()
      : await db.prepare('INSERT OR IGNORE INTO udata (uid, data, ts, rev, updated, size) VALUES (?,?,?,1,?,?)').bind(u.id, ds, ts, now, ds.length).run();
    if (r.meta.changes) { await db.prepare('UPDATE users SET last=? WHERE id=?').bind(now, u.id).run(); return J({ ...cur, rev: cur.rev + 1 }); }
    // another device wrote in between → reload and merge again
  }
  return J({ error: 'busy' }, 409);
}
