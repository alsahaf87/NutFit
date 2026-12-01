// Site-wide password gate. Password comes from the SITE_PASS secret if set, otherwise the default below.
const DEFAULT_PASS = '123456789';
const COOKIE = 'nf_gate';
import { onRequest as pushTick } from './api/push/tick.js';
const OPEN = [/^\/api\/push\/tick$/, /^\/assets\/brand\//, /^\/favicon\.ico$/, /^\/site\.webmanifest$/, /^\/robots\.txt$/];

async function token(pass) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('nutfit-gate-v1:' + pass));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function getCookie(req, name) {
  const c = req.headers.get('Cookie') || '';
  const m = c.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? m[1] : '';
}
function safeNext(n) {
  return typeof n === 'string' && n.startsWith('/') && !n.startsWith('//') && !n.startsWith('/\\') ? n : '/';
}
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function page(origin, next, wrong) {
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>NUTFIT | د. محمد الصحاف — مدربك في جيبك</title>
<meta name="robots" content="noindex">
<meta name="description" content="تغذية علاجية وتمارين بطريقة علمية وبسيطة مع د. محمد الصحاف">
<meta property="og:type" content="website"><meta property="og:site_name" content="NUTFIT">
<meta property="og:title" content="NUTFIT | د. محمد الصحاف — مدربك في جيبك">
<meta property="og:description" content="تغذية علاجية وتمارين بطريقة علمية وبسيطة">
<meta property="og:url" content="${origin}/">
<meta property="og:image" content="${origin}/assets/brand/og-nutfit4.jpg">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${origin}/assets/brand/og-nutfit4.jpg">
<meta name="theme-color" content="#259D4E">
<link rel="icon" href="/favicon.ico"><link rel="apple-touch-icon" href="/assets/brand/icon-180.png">
<style>
*{box-sizing:border-box}html,body{margin:0;height:100%}
body{font-family:Cairo,Tahoma,system-ui,sans-serif;background:radial-gradient(circle at 50% 20%,#f3fbf6,#dcefe3);color:#1b2a21;display:flex;align-items:center;justify-content:center;padding:24px}
.card{width:100%;max-width:380px;background:#fff;border-radius:24px;box-shadow:0 18px 50px rgba(20,80,45,.15);padding:30px 24px 24px;text-align:center}
.card img{width:150px;height:auto;display:block;margin:0 auto 6px}
h1{font-size:20px;margin:6px 0 4px}p{margin:0 0 18px;color:#5b6f63;font-size:14.5px;line-height:1.7}
input{width:100%;font:700 22px/1 system-ui,sans-serif;letter-spacing:4px;text-align:center;padding:14px;border:2px solid #cfe5d7;border-radius:14px;outline:none;direction:ltr}
input:focus{border-color:#259D4E}
input::placeholder{letter-spacing:0;font:600 17px Cairo,Tahoma,sans-serif;color:#9bb1a3}
button{width:100%;margin-top:12px;padding:14px;border:0;border-radius:14px;background:#259D4E;color:#fff;font:700 17px Cairo,Tahoma,sans-serif;cursor:pointer}
.err{color:#c0392b;font-weight:700;font-size:14px;margin:10px 0 0}
small{display:block;margin-top:16px;color:#8aa093;font-size:12.5px}
</style></head><body>
<form class="card" method="post" action="/__gate" autocomplete="off">
<img src="/assets/brand/logo-stack.webp" alt="NUTFIT" width="150">
<h1>أهلاً بيك في NUTFIT 💚</h1>
<p>الموقع متاح حاليًا للمدعوين فقط.<br>اكتب كلمة السر اللي وصلتك في الرسالة.</p>
<input type="password" name="p" inputmode="numeric" placeholder="كلمة السر" required autofocus aria-label="كلمة السر">
<input type="hidden" name="next" value="${esc(next)}">
<button type="submit">ادخل الموقع</button>
${wrong ? '<div class="err">كلمة السر غلط، جرّب تاني</div>' : ''}
<small>د. محمد الصحاف — تغذية علاجية وتمارين</small>
</form></body></html>`;
}

function html(body, status = 200) {
  return new Response(body, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}

// backup scheduler: visitors' page views also run the reminder tick, at most every 10 minutes
let lastTick = 0;
async function maybeTick(env) {
  try {
    if (Date.now() - lastTick < 600000) return; lastTick = Date.now();
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT)').run();
    const r = await env.DB.prepare("SELECT v FROM kv WHERE k='tick_at'").first();
    if (r && Date.now() - Number(r.v) < 600000) return;
    await env.DB.prepare("INSERT INTO kv (k,v) VALUES ('tick_at',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(String(Date.now())).run();
    await pushTick({ env });
  } catch (e) {}
}

export async function onRequest(ctx) {
  const { request, env, next } = ctx;
  const url = new URL(request.url);
  const pass = (env && env.SITE_PASS) || DEFAULT_PASS;
  const good = await token(pass);

  if (url.pathname === '/__gate') {
    if (request.method !== 'POST') return Response.redirect(url.origin + '/', 302);
    const f = await request.formData().catch(() => null);
    const p = f ? String(f.get('p') || '').trim() : '';
    const to = safeNext(f ? String(f.get('next') || '/') : '/');
    if (p !== pass) return html(page(url.origin, to, true), 401);
    return new Response(null, {
      status: 303,
      headers: {
        Location: to,
        'Set-Cookie': `${COOKIE}=${good}; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax`,
        'Cache-Control': 'no-store'
      }
    });
  }

  if (OPEN.some(r => r.test(url.pathname))) return next();
  if (getCookie(request, COOKIE) === good) {
    if (env.DB && request.method === 'GET' && !url.pathname.startsWith('/api/') && !url.pathname.startsWith('/assets/')) ctx.waitUntil(maybeTick(env));
    const res = await next();
    const r = new Response(res.body, res);
    r.headers.set('X-Robots-Tag', 'noindex');
    return r;
  }
  if (url.pathname.startsWith('/api/')) {
    return new Response(JSON.stringify({ error: 'locked' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
  }
  return html(page(url.origin, url.pathname + url.search, false));
}
