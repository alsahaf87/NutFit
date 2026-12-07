// NutFit accounts API: /api/auth/{me,register,login,logout,recover,password,settings,delete}
import { J, ensure, hashPw, checkPw, normPhone, cleanName, pwOk, newRecovery, normRecovery, sha, newSession, currentUser, cookieHeader, clearCookie, tooMany, addFail, sameOrigin, getCookie, COOKIE } from '../_auth.js';

const ERR = {
  phone: 'رقم الموبايل مش مظبوط. اختار الدولة واكتب الرقم.',
  pw: 'الباسورد لازم يكون ٦ حروف أو أرقام على الأقل.',
  exists: 'الرقم ده متسجّل قبل كده. ادخل بيه، أو استخدم «نسيت الباسورد».',
  wrong: 'الرقم أو الباسورد غلط.',
  locked: 'محاولات كتير غلط. استنى ربع ساعة وجرّب تاني.',
  code: 'كود الاسترجاع غلط.',
  auth: 'لازم تسجّل دخول الأول.',
  db: 'حصلت مشكلة في السيرفر، جرّب تاني بعد شوية.',
};
const pub = u => ({ name: u.name || '', phone: u.phone, share: !!u.share, temp: !!u.temp });

export async function onRequest({ request, env, params }) {
  const db = env.DB; if (!db) return J({ error: 'db', msg: ERR.db }, 503);
  const p = (params.path || []).join('/'); const m = request.method;
  try {
    await ensure(db);
    if (p === 'me' && m === 'GET') {
      const u = await currentUser(env, request);
      if (!u) return J({ user: null });
      // slide the session when less than 90 days remain
      if (u.exp - Date.now() < 90 * 864e5) { const tok = getCookie(request, COOKIE); await db.prepare('UPDATE sessions SET exp=? WHERE tok=?').bind(Date.now() + 180 * 864e5, u.tok).run(); return J({ user: pub(u) }, 200, { 'set-cookie': cookieHeader(tok) }); }
      return J({ user: pub(u) });
    }
    if (m !== 'POST') return J({ error: 'method' }, 405);
    if (!sameOrigin(request)) return J({ error: 'origin' }, 403);
    const b = await request.json().catch(() => ({})) || {};
    const ip = request.headers.get('cf-connecting-ip') || 'x';

    if (p === 'register') {
      if (await tooMany(db, 'reg:' + ip, 40, 36e5)) return J({ error: 'locked', msg: ERR.locked }, 429);
      const phone = normPhone(b.phone); if (!phone) return J({ error: 'phone', msg: ERR.phone }, 400);
      if (!pwOk(b.pw)) return J({ error: 'pw', msg: ERR.pw }, 400);
      const ex = await db.prepare('SELECT id FROM users WHERE phone=?').bind(phone).first();
      if (ex) { await addFail(db, 'reg:' + ip); return J({ error: 'exists', msg: ERR.exists }, 409); }
      const rc = newRecovery(); const now = Date.now();
      const r = await db.prepare('INSERT INTO users (phone, name, pw, rc, share, created, last) VALUES (?,?,?,?,?,?,?)')
        .bind(phone, cleanName(b.name), await hashPw(b.pw), await sha('rc:' + normRecovery(rc)), b.share ? 1 : 0, now, now).run();
      const uid = r.meta.last_row_id; await addFail(db, 'reg:' + ip);
      const tok = await newSession(db, uid, request);
      return J({ ok: true, user: { name: cleanName(b.name), phone, share: !!b.share, temp: false }, recovery: rc }, 200, { 'set-cookie': cookieHeader(tok) });
    }

    if (p === 'login') {
      const phone = normPhone(b.phone); if (!phone) return J({ error: 'phone', msg: ERR.phone }, 400);
      if (await tooMany(db, 'ph:' + phone, 8, 9e5) || await tooMany(db, 'ip:' + ip, 60, 9e5)) return J({ error: 'locked', msg: ERR.locked }, 429);
      const u = await db.prepare('SELECT * FROM users WHERE phone=?').bind(phone).first();
      if (!u || !(await checkPw(String(b.pw || ''), u.pw))) { await addFail(db, 'ph:' + phone); await addFail(db, 'ip:' + ip); return J({ error: 'wrong', msg: ERR.wrong }, 401); }
      await db.prepare('UPDATE users SET last=? WHERE id=?').bind(Date.now(), u.id).run();
      const tok = await newSession(db, u.id, request);
      return J({ ok: true, user: pub(u) }, 200, { 'set-cookie': cookieHeader(tok) });
    }

    if (p === 'logout') {
      const tok = getCookie(request, COOKIE);
      if (tok) await db.prepare('DELETE FROM sessions WHERE tok=?').bind(await sha(tok)).run();
      return J({ ok: true }, 200, { 'set-cookie': clearCookie });
    }

    if (p === 'recover') {
      const phone = normPhone(b.phone); if (!phone) return J({ error: 'phone', msg: ERR.phone }, 400);
      if (await tooMany(db, 'rc:' + phone, 6, 36e5) || await tooMany(db, 'ip:' + ip, 60, 9e5)) return J({ error: 'locked', msg: ERR.locked }, 429);
      if (!pwOk(b.pw)) return J({ error: 'pw', msg: ERR.pw }, 400);
      const u = await db.prepare('SELECT * FROM users WHERE phone=?').bind(phone).first();
      const ch = normRecovery(b.code), hh = await sha('rc:' + ch);
      if (!u || !u.rc || ch.length !== 10 || hh !== u.rc) { await addFail(db, 'rc:' + phone); await addFail(db, 'ip:' + ip); return J({ error: 'code', msg: ERR.code }, 401); }
      const rc = newRecovery();
      await db.batch([
        db.prepare('UPDATE users SET pw=?, rc=?, temp=0, last=? WHERE id=?').bind(await hashPw(b.pw), await sha('rc:' + normRecovery(rc)), Date.now(), u.id),
        db.prepare('DELETE FROM sessions WHERE uid=?').bind(u.id),
      ]);
      const tok = await newSession(db, u.id, request);
      return J({ ok: true, user: pub({ ...u, temp: 0 }), recovery: rc }, 200, { 'set-cookie': cookieHeader(tok) });
    }

    // the rest need a signed-in user
    const u = await currentUser(env, request);
    if (!u) return J({ error: 'auth', msg: ERR.auth }, 401);

    if (p === 'password') {
      if (await tooMany(db, 'pw:' + u.id, 8, 9e5)) return J({ error: 'locked', msg: ERR.locked }, 429);
      const row = await db.prepare('SELECT pw FROM users WHERE id=?').bind(u.id).first();
      if (!(await checkPw(String(b.old || ''), row.pw))) { await addFail(db, 'pw:' + u.id); return J({ error: 'wrong', msg: 'الباسورد الحالي غلط.' }, 401); }
      if (!pwOk(b.pw)) return J({ error: 'pw', msg: ERR.pw }, 400);
      const rc = newRecovery();
      await db.batch([
        db.prepare('UPDATE users SET pw=?, rc=?, temp=0 WHERE id=?').bind(await hashPw(b.pw), await sha('rc:' + normRecovery(rc)), u.id),
        db.prepare('DELETE FROM sessions WHERE uid=? AND tok<>?').bind(u.id, u.tok),
      ]);
      return J({ ok: true, recovery: rc });
    }
    if (p === 'settings') {
      const name = b.name !== undefined ? cleanName(b.name) : u.name;
      const share = b.share !== undefined ? (b.share ? 1 : 0) : u.share;
      await db.prepare('UPDATE users SET name=?, share=? WHERE id=?').bind(name, share, u.id).run();
      return J({ ok: true, user: pub({ ...u, name, share }) });
    }
    if (p === 'delete') {
      const row = await db.prepare('SELECT pw FROM users WHERE id=?').bind(u.id).first();
      if (!(await checkPw(String(b.pw || ''), row.pw))) { await addFail(db, 'pw:' + u.id); return J({ error: 'wrong', msg: 'الباسورد غلط.' }, 401); }
      await db.batch([
        db.prepare('DELETE FROM udata WHERE uid=?').bind(u.id),
        db.prepare('DELETE FROM sessions WHERE uid=?').bind(u.id),
        db.prepare('DELETE FROM users WHERE id=?').bind(u.id),
      ]);
      return J({ ok: true }, 200, { 'set-cookie': clearCookie });
    }
    return J({ error: 'notfound' }, 404);
  } catch (e) { return J({ error: 'db', msg: ERR.db, detail: String(e).slice(0, 160) }, 500); }
}
