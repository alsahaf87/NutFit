// Web Push helpers (VAPID + aes128gcm payload encryption, RFC 8291/8292) using WebCrypto only.
// VAPID keys are generated once and kept in D1 (table kv), so no secret has to be pasted anywhere.
export const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const te = new TextEncoder();
export const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const ub64 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const r = atob(s); const a = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return a; };
const cat = (...a) => { const n = a.reduce((x, y) => x + y.length, 0), o = new Uint8Array(n); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };

export async function ensure(db) {
  if (!db || typeof db.prepare !== 'function') throw new Error('DB binding is not D1 (type=' + typeof db + (db && typeof db === 'object' ? ', has get=' + (typeof db.get) + ', ctor=' + (db.constructor && db.constructor.name) : '') + ')');
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT)'),
    db.prepare('CREATE TABLE IF NOT EXISTS push (ep TEXT PRIMARY KEY, sub TEXT NOT NULL, hm INTEGER NOT NULL, tzo INTEGER NOT NULL, goal INTEGER DEFAULT 7000, last_day TEXT, created INTEGER, fails INTEGER DEFAULT 0)')
  ]);
  if (!migrated) {
    for (const q of ['ALTER TABLE push ADD COLUMN prefs TEXT', 'ALTER TABLE push ADD COLUMN wlast INTEGER DEFAULT 0']) { try { await db.prepare(q).run(); } catch (e) {} }
    migrated = true;
  }
}
let migrated = false;
// prefs: {walk:boolean, water:{on:boolean, from:hour, to:hour, every:minutes}}
export function parsePrefs(s) { let p = null; try { p = s ? JSON.parse(s) : null; } catch (e) {} if (!p || typeof p !== 'object') p = { walk: true }; return p; }
export function cleanWater(w) { if (!w || typeof w !== 'object') return null; const from = Math.max(5, Math.min(23, parseInt(w.from, 10) || 9)), to = Math.max(from + 1, Math.min(24, parseInt(w.to, 10) || 22)), every = [60, 90, 120, 180].includes(+w.every) ? +w.every : 120; return { on: !!w.on, from, to, every }; }
const WMSG = [['💧 وقت كوباية مية', 'اشرب كوباية دلوقتي (٢٥٠ مل) وسجّلها في يومك.'], ['💧 جسمك عطشان؟', 'كوباية مية دلوقتي بتفرق في تركيزك وطاقتك.'], ['💧 فكّرناك بالمية', 'خطوة صغيرة لهدفك: كوباية مية دلوقتي.'], ['💧 استراحة مية', 'قوم اشرب كوباية، وخد نَفَس عميق 😊']];
export function waterMsg(n) { const [t, b] = WMSG[n % WMSG.length]; return { title: t, body: b, url: '/today#water', tag: 'nf-water' }; }
export async function vapid(db) {
  const row = await db.prepare("SELECT v FROM kv WHERE k='vapid'").first();
  if (row) return JSON.parse(row.v);
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
  const pub = b64u(await crypto.subtle.exportKey('raw', kp.publicKey));
  const v = { jwk, pub };
  await db.prepare("INSERT OR IGNORE INTO kv (k,v) VALUES ('vapid',?)").bind(JSON.stringify(v)).run();
  return JSON.parse((await db.prepare("SELECT v FROM kv WHERE k='vapid'").first()).v);
}
async function jwt(v, aud) {
  const h = b64u(te.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const p = b64u(te.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://nutfitworld.com/' })));
  const key = await crypto.subtle.importKey('jwk', v.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(h + '.' + p));
  return h + '.' + p + '.' + b64u(sig);
}
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8));
}
export async function encrypt(sub, text) {
  const uaPub = ub64(sub.keys.p256dh), auth = ub64(sub.keys.auth);
  const as = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const ua = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: ua }, as.privateKey, 256));
  const ikm = await hkdf(auth, shared, cat(te.encode('WebPush: info\0'), uaPub, asPub), 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, cat(te.encode(text), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]);
  return cat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}
// returns HTTP status from the push service (201/200 ok, 404/410 = gone)
export async function send(v, sub, payload, ttl = 6 * 3600) {
  const u = new URL(sub.endpoint);
  const body = await encrypt(sub, JSON.stringify(payload));
  const r = await fetch(sub.endpoint, { method: 'POST', body, headers: {
    'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: String(ttl), Urgency: 'normal',
    Authorization: `vapid t=${await jwt(v, u.origin)}, k=${v.pub}`
  } });
  return r.status;
}
export function localNow(tzo) { // tzo = Date.getTimezoneOffset() of the subscriber (minutes, UTC - local)
  const d = new Date(Date.now() - tzo * 60000);
  return { day: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes(), dow: d.getUTCDay() };
}
const MSGS = [
  ['🚶 وقت المشي!', 'هدفك النهارده {g} خطوة. يلا ١٥ دقيقة بس وابدأ العدّ من NutFit 💚'],
  ['💚 جسمك مستنيك', 'مشي ١٠ دقايق بعد الأكل بيقلل ارتفاع السكر. افتح العدّاد وانزل.'],
  ['👟 يلا نكسر الكسل', 'كل خطوة بتقرّبك من هدفك ({g} خطوة). دوس هنا وابدأ.'],
  ['🔥 تحدي النهارده', 'اعمل {g} خطوة النهارده وخد شارة في رحلتك. يلا!'],
  ['🌙 لسه في وقت', 'مشوار قصير دلوقتي أحسن من ولا حاجة. افتح عدّاد الخطوات.'],
  ['❤️ قلبك هيشكرك', 'المشي اليومي من أسهل الطرق لقلب وسكر أحسن. يلا نمشي!'],
  ['⏰ ميعاد المشي', 'النهارده هدفك {g} خطوة. حط الموبايل في جيبك وابدأ 🚶'],
];
export function dailyMsg(day, goal) {
  const i = Math.floor(Date.parse(day) / 864e5) % MSGS.length;
  const g = Number(goal || 7000).toLocaleString('ar-EG');
  const [t, b] = MSGS[i];
  return { title: t, body: b.replace('{g}', g), url: '/steps?go=1', tag: 'nf-walk' };
}

// ---- extra reminders: medicines (times only — names stay on the user's phone), daily food log, weekly weigh-in ----
const HM = v => { if (typeof v === 'string') { const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(v); return m ? (+m[1]) * 60 + (+m[2]) : null; } return typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 1440 ? v : null; };
export function cleanMeds(m) { if (!m || typeof m !== 'object') return null; const times = [...new Set((Array.isArray(m.times) ? m.times : []).map(HM).filter(x => x != null))].sort((a, b) => a - b).slice(0, 12); return { on: !!m.on && times.length > 0, times }; }
export function cleanDaily(x, def) { if (!x || typeof x !== 'object') return null; const hm = HM(x.hm != null ? x.hm : x.t); return { on: !!x.on, hm: hm != null ? hm : def }; }
export function cleanWeigh(x) { if (!x || typeof x !== 'object') return null; const hm = HM(x.hm != null ? x.hm : x.t), dow = Math.max(0, Math.min(6, parseInt(x.dow, 10))); return { on: !!x.on, dow: Number.isFinite(dow) ? dow : 5, hm: hm != null ? hm : 540 }; }
const hhmm = m => { const h = Math.floor(m / 60), mm = m % 60, p = h < 12 ? 'ص' : 'م', h12 = h % 12 || 12; return `${h12}${mm ? ':' + String(mm).padStart(2, '0') : ''} ${p}`.replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]); };
export function medMsg(t) { return { title: '💊 ميعاد الدوا', body: `ميعاد دواك (${hhmm(t)}). افتح عشان تشوف اسمه وتسجّل إنك خدته.`, url: '/today?med=' + t + '#rem', tag: 'nf-med-' + t }; }
const FMSG = [['🍽️ سجّلت أكلك النهارده؟', 'دقيقة واحدة تسجّل فيها وجباتك، وتعرف فاضل لك كام سعر وبروتين.'], ['📒 يومياتك مستنياك', 'سجّل أكلك ومياهك النهارده، الالتزام بيبان في الأرقام 💚'], ['✍️ قبل ما اليوم يخلص', 'سجّل آخر وجبة وشوف ملخص يومك في NutFit.']];
export function foodMsg(day) { const [t, b] = FMSG[Math.floor(Date.parse(day) / 864e5) % FMSG.length]; return { title: t, body: b, url: '/diary', tag: 'nf-food' }; }
// dose reminder from glp1.html: dow 0–6 = weekly, 7 = daily. Generic text (no drug name).
export function cleanShot(x) { if (!x || typeof x !== 'object') return null; const hm = HM(x.hm != null ? x.hm : x.t), dow = Math.max(0, Math.min(7, parseInt(x.dow, 10))); return { on: !!x.on, dow: Number.isFinite(dow) ? dow : 7, hm: hm != null ? hm : 1200 }; }
export function shotMsg(daily) { return { title: '💉 ميعاد جرعتك', body: daily ? 'افتح NutFit وسجّل إنك خدت جرعة النهارده.' : 'ميعاد جرعتك الأسبوعية. افتح NutFit وسجّل إنك خدتها، وماتنساش البروتين والمية.', url: '/glp1#dose', tag: 'nf-shot' }; }
export function weighMsg() { return { title: '⚖️ ميعاد الوزن الأسبوعي', body: 'اتوزن الصبح على الريق بعد الحمام، وسجّل الرقم في يومك عشان نتابع تطورك.', url: '/today#weight', tag: 'nf-weigh' }; }
export { HM };
