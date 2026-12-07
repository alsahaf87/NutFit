// NutFit accounts — shared helpers (phone + password, sessions, per-user data). Uses the D1 binding "DB".
export const J = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', ...h } });
export const COOKIE = 'nf_s';
export const SESSION_DAYS = 180;
export const ITER = 100000;
const enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const unhex = s => new Uint8Array(s.match(/../g).map(x => parseInt(x, 16)));
export const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
export const rnd = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return a; };
export function b64u(a) { let s = ''; for (const x of a) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }

let ready = false;
export async function ensure(db) {
  if (ready) return;
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, phone TEXT UNIQUE NOT NULL, name TEXT, pw TEXT NOT NULL, rc TEXT, share INTEGER DEFAULT 0, created INTEGER, last INTEGER, temp INTEGER DEFAULT 0)'),
    db.prepare('CREATE TABLE IF NOT EXISTS sessions (tok TEXT PRIMARY KEY, uid INTEGER NOT NULL, exp INTEGER NOT NULL, created INTEGER, ua TEXT)'),
    db.prepare('CREATE INDEX IF NOT EXISTS sessions_uid ON sessions(uid)'),
    db.prepare('CREATE TABLE IF NOT EXISTS udata (uid INTEGER PRIMARY KEY, data TEXT NOT NULL, ts TEXT NOT NULL, rev INTEGER DEFAULT 0, updated INTEGER, size INTEGER DEFAULT 0)'),
    db.prepare('CREATE TABLE IF NOT EXISTS authfail (k TEXT NOT NULL, ts INTEGER NOT NULL)'),
    db.prepare('CREATE INDEX IF NOT EXISTS authfail_k ON authfail(k, ts)'),
  ]);
  ready = true;
}

export async function hashPw(pw, iter = ITER) {
  const salt = rnd(16);
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256);
  return `pbkdf2$${iter}$${hex(salt)}$${hex(bits)}`;
}
export async function checkPw(pw, stored) {
  const [k, it, s, h] = String(stored || '').split('$');
  if (k !== 'pbkdf2' || !h) return false;
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(s), iterations: +it }, key, 256));
  return same(bits, h);
}
export function same(a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }

// phone: "+<country><number>" digits only, 8–15 digits (E.164)
export function normPhone(p) {
  let s = String(p || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[^\d+]/g, '');
  if (s.startsWith('00')) s = '+' + s.slice(2);
  if (!s.startsWith('+')) return null;
  s = '+' + s.slice(1).replace(/\D/g, '');
  return /^\+[1-9]\d{7,14}$/.test(s) ? s : null;
}
export const cleanName = n => String(n || '').replace(/[<>"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
export const pwOk = p => typeof p === 'string' && p.length >= 6 && p.length <= 100;

const RC_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function newRecovery() { const a = rnd(10); let s = ''; for (const x of a) s += RC_ABC[x % RC_ABC.length]; return s.slice(0, 5) + '-' + s.slice(5); }
export const normRecovery = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

export function getCookie(req, name) {
  const m = (req.headers.get('Cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? m[1] : '';
}
export function cookieHeader(tok, days = SESSION_DAYS) {
  return `${COOKIE}=${tok}; Path=/; Max-Age=${days * 86400}; HttpOnly; Secure; SameSite=Lax`;
}
export const clearCookie = `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;

export async function newSession(db, uid, req) {
  const tok = b64u(rnd(32)); const now = Date.now();
  await db.prepare('INSERT INTO sessions (tok, uid, exp, created, ua) VALUES (?,?,?,?,?)').bind(await sha(tok), uid, now + SESSION_DAYS * 864e5, now, String(req.headers.get('user-agent') || '').slice(0, 120)).run();
  if (Math.random() < 0.05) await db.prepare('DELETE FROM sessions WHERE exp < ?').bind(now).run();
  return tok;
}
export async function currentUser(env, req) {
  const tok = getCookie(req, COOKIE); if (!tok || !env.DB) return null;
  await ensure(env.DB);
  const r = await env.DB.prepare('SELECT u.id, u.phone, u.name, u.share, u.temp, s.exp, s.tok FROM sessions s JOIN users u ON u.id = s.uid WHERE s.tok = ?').bind(await sha(tok)).first();
  if (!r || r.exp < Date.now()) return null;
  return r;
}

// failed-attempt limiter (per key, sliding window)
export async function tooMany(db, key, max, ms) {
  const r = await db.prepare('SELECT COUNT(*) n FROM authfail WHERE k = ? AND ts > ?').bind(key, Date.now() - ms).first();
  return (r && r.n || 0) >= max;
}
export async function addFail(db, key) {
  await db.prepare('INSERT INTO authfail (k, ts) VALUES (?, ?)').bind(key, Date.now()).run();
  if (Math.random() < 0.05) await db.prepare('DELETE FROM authfail WHERE ts < ?').bind(Date.now() - 864e5).run();
}

// same-origin guard for state-changing requests
export function sameOrigin(req) {
  const o = req.headers.get('origin'); if (!o) return true;
  try { return new URL(o).host === new URL(req.url).host; } catch (e) { return false; }
}
