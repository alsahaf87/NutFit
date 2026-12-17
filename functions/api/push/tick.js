// /api/push/tick — called every ~15 min by a scheduler. Sends each subscriber's daily walk reminder once per local day,
// within 3 hours after their chosen time. Idempotent, so calling it more often can't spam anyone.
import { J, ensure, vapid, send, localNow, dailyMsg, parsePrefs, waterMsg, medMsg, foodMsg, weighMsg, shotMsg } from './_lib.js';
import { loadBriefs } from '../zatoona.js';
const MAX = 40; // stay under the per-request subrequest limit

async function _onRequest({ env }) {
  if (!env.DB) return J({ error: 'setup' }, 503);
  await ensure(env.DB);
  const v = await vapid(env.DB);
  const { results } = await env.DB.prepare('SELECT ep, sub, hm, tzo, goal, last_day, prefs, wlast FROM push WHERE fails < 5').all();
  let sent = 0, gone = 0, due = 0, wsent = 0, zsent = 0;
  const nowMs = Date.now();
  // the doctor's daily brief: newest entry of data/zatoona.json, announced once to devices that turned it on (prefs.doc)
  let Z = null;
  if (results.some(r => (r.prefs || '').includes('"doc":true'))) {
    try { const L = await loadBriefs(env); const z = L[0]; if (z && z.id && z.date >= new Date(nowMs + 3 * 36e5 - 2 * 864e5).toISOString().slice(0, 10)) Z = z; } catch (e) {}
  }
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
    // medicines: each chosen time once per local day, up to 2h late (scheduler may run late)
    let changed = false;
    if (P.meds && P.meds.on && Array.isArray(P.meds.times)) {
      if (!P.ms || P.ms.d !== n.day) P.ms = { d: n.day, s: [] };
      for (const t of P.meds.times) { if (sent + gone >= MAX) break;
        if (n.min >= t && n.min - t <= 120 && !P.ms.s.includes(t)) { due++; const res = await handle(r, medMsg(t), async () => {}); if (res === 'gone') break; P.ms.s.push(t); changed = true; if (res === 'ok') sent++; } }
    }
    // daily food-log reminder
    if (P.food && P.food.on && P.fd !== n.day && n.min >= P.food.hm && n.min - P.food.hm <= 180 && sent + gone < MAX) {
      due++; const res = await handle(r, foodMsg(n.day), async () => {}); if (res !== 'gone') { P.fd = n.day; changed = true; if (res === 'ok') sent++; } }
    // weekly weigh-in
    if (P.weigh && P.weigh.on && n.dow === P.weigh.dow && P.wd !== n.day && n.min >= P.weigh.hm && n.min - P.weigh.hm <= 240 && sent + gone < MAX) {
      due++; const res = await handle(r, weighMsg(), async () => {}); if (res !== 'gone') { P.wd = n.day; changed = true; if (res === 'ok') sent++; } }
    // GLP-1 dose (weekly or daily)
    if (P.shot && P.shot.on && (P.shot.dow === 7 || n.dow === P.shot.dow) && P.sd !== n.day && n.min >= P.shot.hm && n.min - P.shot.hm <= 240 && sent + gone < MAX) {
      due++; const res = await handle(r, shotMsg(P.shot.dow === 7), async () => {}); if (res !== 'gone') { P.sd = n.day; changed = true; if (res === 'ok') sent++; } }
    // daily brief («الزتونة») for the doctor's devices, once per new brief
    if (Z && P.doc && P.zl !== Z.id && sent + gone < MAX) {
      due++; const res = await handle(r, { title: '🫒 زتونة النهارده', body: String(Z.title || '').slice(0, 200), url: '/clinic#updates', tag: 'nf-zat' }, async () => {});
      if (res === 'gone') continue; if (res === 'ok') { P.zl = Z.id; changed = true; sent++; zsent++; }
    }
    if (changed) await env.DB.prepare('UPDATE push SET prefs=? WHERE ep=?').bind(JSON.stringify(P), r.ep).run();
  }
  return J({ subs: results.length, due, sent, wsent, zsent, gone });
}

export async function onRequest(c) { try { return await _onRequest(c); } catch (e) { return J({ error: 'server', m: String(e && e.message || e).slice(0, 200) }, 500); } }
