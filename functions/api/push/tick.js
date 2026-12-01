// /api/push/tick — called every ~15 min by a scheduler. Sends each subscriber's daily walk reminder once per local day,
// within 3 hours after their chosen time. Idempotent, so calling it more often can't spam anyone.
import { J, ensure, vapid, send, localNow, dailyMsg } from './_lib.js';
const MAX = 40; // stay under the per-request subrequest limit

async function _onRequest({ env }) {
  if (!env.DB) return J({ error: 'setup' }, 503);
  await ensure(env.DB);
  const v = await vapid(env.DB);
  const { results } = await env.DB.prepare('SELECT ep, sub, hm, tzo, goal, last_day FROM push WHERE fails < 5').all();
  let sent = 0, gone = 0, due = 0;
  for (const r of results) {
    const n = localNow(r.tzo);
    if (r.last_day === n.day || n.min < r.hm || n.min - r.hm > 180) continue;
    due++;
    if (sent + gone >= MAX) continue;
    let st = 0;
    try { st = await send(v, JSON.parse(r.sub), dailyMsg(n.day, r.goal)); } catch (e) { st = 0; }
    if (st === 404 || st === 410) { await env.DB.prepare('DELETE FROM push WHERE ep=?').bind(r.ep).run(); gone++; }
    else if (st >= 200 && st < 300) { await env.DB.prepare('UPDATE push SET last_day=?, fails=0 WHERE ep=?').bind(n.day, r.ep).run(); sent++; }
    else { await env.DB.prepare('UPDATE push SET fails=fails+1 WHERE ep=?').bind(r.ep).run(); }
  }
  return J({ subs: results.length, due, sent, gone });
}

export async function onRequest(c) { try { return await _onRequest(c); } catch (e) { return J({ error: 'server', m: String(e && e.message || e).slice(0, 200) }, 500); } }
