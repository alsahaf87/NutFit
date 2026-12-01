// /api/push/broadcast — owner-only (Authorization: Bearer ADMIN_KEY). Sends a custom message to subscribers in pages of 40.
// POST {title, body, url, after?}  -> {sent, gone, next}  (call again with after=next until next is null)
import { J, ensure, vapid, send } from './_lib.js';
const PAGE = 40;
function same(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }

async function _onRequestGet({ request, env }) {
  if (!env.DB || !env.ADMIN_KEY) return J({ error: 'setup' }, 503);
  const k = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!k || !same(k, env.ADMIN_KEY)) return J({ error: 'auth' }, 401);
  await ensure(env.DB);
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM push WHERE fails < 5').first();
  return J({ subs: r ? r.n : 0 });
}
async function _onRequestPost({ request, env }) {
  if (!env.DB || !env.ADMIN_KEY) return J({ error: 'setup' }, 503);
  const k = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!k || !same(k, env.ADMIN_KEY)) return J({ error: 'auth' }, 401);
  let b; try { b = await request.json(); } catch (e) { return J({ error: 'json' }, 400); }
  const title = String(b.title || '').trim().slice(0, 80), body = String(b.body || '').trim().slice(0, 240);
  let url = String(b.url || '/').trim(); if (!url.startsWith('/') || url.startsWith('//')) url = '/';
  if (!title || !body) return J({ error: 'empty' }, 400);
  await ensure(env.DB);
  const v = await vapid(env.DB);
  const after = String(b.after || '');
  const { results } = await env.DB.prepare('SELECT ep, sub FROM push WHERE fails < 5 AND ep > ? ORDER BY ep LIMIT ?').bind(after, PAGE).all();
  let sent = 0, gone = 0;
  for (const r of results) {
    let st = 0; try { st = await send(v, JSON.parse(r.sub), { title, body, url, tag: 'nf-news' }, 24 * 3600); } catch (e) { st = 0; }
    if (st === 404 || st === 410) { await env.DB.prepare('DELETE FROM push WHERE ep=?').bind(r.ep).run(); gone++; }
    else if (st >= 200 && st < 300) sent++;
  }
  return J({ sent, gone, next: results.length === PAGE ? results[results.length - 1].ep : null });
}

export async function onRequestGet(c) { try { return await _onRequestGet(c); } catch (e) { return J({ error: 'server', m: String(e && e.message || e).slice(0, 200) }, 500); } }
export async function onRequestPost(c) { try { return await _onRequestPost(c); } catch (e) { return J({ error: 'server', m: String(e && e.message || e).slice(0, 200) }, 500); } }
