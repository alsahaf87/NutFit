// NutFit — privacy-friendly visit counter (POST /api/t). Needs a D1 binding named "DB".
// Stores only: day, page path, event name, referrer site, device type, country code, and two
// "first visit today / first visit ever" flags set by the browser. No IP, no cookies, no user id.
const ok = () => new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
let ready = false;
async function ensure(db) {
  if (ready) return;
  await db.prepare('CREATE TABLE IF NOT EXISTS ev (day TEXT NOT NULL, ts INTEGER NOT NULL, path TEXT, ev TEXT, ref TEXT, dev TEXT, ctry TEXT, uv INTEGER DEFAULT 0, nv INTEGER DEFAULT 0)').run();
  await db.prepare('CREATE INDEX IF NOT EXISTS ev_day ON ev(day)').run();
  ready = true;
}
const EVENTS = new Set(['view', 'wa', 'chat', 'inbody', 'train', 'plate', 'say', 'rescue', 'prog', 'read', 'ch', 'share', 'pdf', 'journey']);
export async function onRequestPost({ request, env }) {
  if (!env.DB) return ok();
  const ua = request.headers.get('user-agent') || '';
  if (/bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|whatsapp/i.test(ua)) return ok();
  const origin = request.headers.get('origin') || '';
  if (origin && origin !== new URL(request.url).origin && !/^https:\/\/([a-z0-9-]+\.)?nutfit\.pages\.dev$/.test(origin)) return ok();
  let b; try { b = JSON.parse(await request.text()); } catch { return ok(); }
  const ev = EVENTS.has(b.e) ? b.e : null; if (!ev) return ok();
  const path = String(b.p || '/').slice(0, 60).replace(/[^\w\-./#]/g, '') || '/';
  const ref = String(b.r || '').slice(0, 60).replace(/[^\w\-.]/g, '');
  const dev = b.d === 'm' ? 'm' : b.d === 't' ? 't' : 'd';
  const ctry = String((request.cf && request.cf.country) || '').slice(0, 2);
  const now = new Date(Date.now() + 3 * 36e5); // Riyadh day
  const day = now.toISOString().slice(0, 10);
  try {
    await ensure(env.DB);
    await env.DB.prepare('INSERT INTO ev (day, ts, path, ev, ref, dev, ctry, uv, nv) VALUES (?,?,?,?,?,?,?,?,?)')
      .bind(day, Date.now(), path, ev, ref, dev, ctry, b.u ? 1 : 0, b.n ? 1 : 0).run();
    if (Math.random() < 0.002) await env.DB.prepare("DELETE FROM ev WHERE day < date('now','-400 days')").run();
  } catch (e) { /* never break the page */ }
  return ok();
}
export async function onRequestGet() { return ok(); }
