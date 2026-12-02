// /api/push/tick — called every ~15 min by a scheduler. Sends each subscriber's daily walk reminder once per local day,
// within 3 hours after their chosen time. Idempotent, so calling it more often can't spam anyone.
import { J, ensure, vapid, send, localNow, dailyMsg, parsePrefs, waterMsg } from './_lib.js';
const MAX = 40; // stay under the per-request subrequest limit

async function _onRequest({ env }) {
  if (!env.DB) return J({ error: 'setup' }, 503);
  await ensure(env.DB);
  const v = await vapid(env.DB);
  const { results } = await env.DB.prepare('SELECT ep, sub, hm, tzo, goal, last_day, prefs, wlast FROM push WHERE fails < 5').all();
  let sent = 0, gone = 0, due = 0, wsent = 0;
  const nowMs = Date.now();
  const handle = async (r, payload, onOk) => {
    let st = 0;
    try { st = await send(v, JSON.parse(r.sub), payload); } catch (e) { st = 0; }
    if (st === 404 || st === 410) { await env.DB.prepare('DELETE FROM push WHERE ep=?').bind(r.ep).run(); gone++; return 'gone'; }
    if (st >= 200 && st < 300) { await onOk(); return 'ok'; }
    await env.DB.prepare('UPDATE push SET fails=fails+1 WHERE ep=?').bind(r.ep).run(); return 'fail';
  };
  for (const r of results) {
    if (sent + gone >= MAX) break;
    const n = localNow(r.tzo), P = parsePrefs(r.prefs);
    // daily walk reminder (once per local day, up to 3h after the chosen time)
    if (P.walk !== false && r.last_day !== n.day && n.min >= r.hm && n.min - r.hm <= 180) {
      due++;
      const res = await handle(r, dailyMsg(n.day, r.goal), () => env.DB.prepare('UPDATE push SET last_day=?, fails=0 WHERE ep=?').bind(n.day, r.ep).run());
      if (res === 'gone') continue; if (res === 'ok') sent++;
    }
    // water reminders every N minutes inside the chosen hours
    const W = P.water;
    if (W && W.on && n.min >= W.from * 60 && n.min < W.to * 60 && nowMs - (r.wlast || 0) >= (W.every - 7) * 60000 && sent + gone < MAX) {
      due++;
      const res = await handle(r, waterMsg(Math.floor(n.min / 60)), () => env.DB.prepare('UPDATE push SET wlast=?, fails=0 WHERE ep=?').bind(nowMs, r.ep).run());
      if (res === 'ok') { sent++; wsent++; }
    }
  }
  return J({ subs: results.length, due, sent, wsent, gone });
}

export async function onRequest(c) { try { return await _onRequest(c); } catch (e) { return J({ error: 'server', m: String(e && e.message || e).slice(0, 200) }, 500); } }
