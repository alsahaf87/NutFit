// NutFit — read a blood-test (lab) report from a photo (POST /api/labs).
// Claude vision if ANTHROPIC_API_KEY is set, otherwise the free Workers AI binding "AI".
// The image is processed in memory and never stored. The client always shows the values for the user to review.
const KEYS = ['hba1c', 'fbg', 'tc', 'ldl', 'hdl', 'tg', 'vitd', 'b12', 'ferritin', 'hb', 'tsh', 'alt', 'uric', 'creat'];
const PROMPT = `You are reading a photo of a medical laboratory blood-test report (English and/or Arabic).
Extract ONLY these tests if they are printed, using the patient's RESULT value (never the reference-range numbers):
hba1c = HbA1c / glycated hemoglobin / السكر التراكمي
fbg = fasting blood glucose / FBS / FPG / سكر صائم (NOT random/post-prandial glucose)
tc = total cholesterol
ldl = LDL cholesterol (direct or calculated)
hdl = HDL cholesterol
tg = triglycerides
vitd = 25-OH vitamin D (total)
b12 = vitamin B12 / cobalamin
ferritin = ferritin
hb = hemoglobin (Hb/HGB, from CBC)
tsh = TSH
alt = ALT / SGPT
uric = uric acid
creat = creatinine (serum)
If a result is printed with Arabic-Indic digits, convert each digit exactly: ٠=0 ١=1 ٢=2 ٣=3 ٤=4 ٥=5 ٦=6 ٧=7 ٨=8 ٩=9, and ٫ is the decimal point.
Copy the unit exactly as printed next to the result (e.g. "mg/dL", "mmol/L", "%", "mmol/mol", "ng/mL", "nmol/L", "pg/mL", "pmol/L", "g/dL", "g/L", "uIU/mL", "mIU/L", "U/L", "umol/L"). If no unit is printed use null.
Never guess, calculate or convert. Skip any test that is not clearly readable.
Also return the sample/report date if printed (YYYY-MM-DD) else null.
Return ONLY minified JSON, no prose, exactly this shape:
{"is_lab":true,"date":null,"tests":[{"key":"ldl","value":131,"unit":"mg/dL"}]}
If the photo is not a lab report return {"is_lab":false}.`;
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const hits = new Map();
const limited = ip => { const n = Date.now(), a = (hits.get(ip) || []).filter(t => n - t < 6e5); a.push(n); hits.set(ip, a); if (hits.size > 5000) hits.clear(); return a.length > 15; };
function parse(txt) {
  if (txt && typeof txt === 'object') return txt;
  const s = String(txt || ''); const i = s.indexOf('{'), j = s.lastIndexOf('}');
  if (i < 0 || j < i) return null;
  try { return JSON.parse(s.slice(i, j + 1)); } catch { return null; }
}
function clean(o) {
  if (!o || typeof o !== 'object') return null;
  if (o.is_lab === false) return { is_lab: false, tests: {} };
  const out = {};
  let list = o.tests || o.results || [];
  if (!Array.isArray(list) && typeof list === 'object') list = Object.entries(list).map(([key, x]) => (x && typeof x === 'object') ? { key, ...x } : { key, value: x });
  for (const t of Array.isArray(list) ? list : []) {
    if (!t || !KEYS.includes(t.key) || out[t.key]) continue;
    const num = x => { if (/^\s*-/.test(String(x ?? ''))) return NaN; let q = String(x ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); if (/\d{1,3}([,،٬]\d{3})+(?!\d)/.test(q) && !/[.٫]/.test(q)) q = q.replace(/(\d)[,،٬](?=\d{3}(?!\d))/g, '$1'); const m = q.replace(/[٫،,]/g, '.').match(/\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : NaN; };
    // prefer the exact printed characters (converted here), fall back to the model's own conversion
    const raw = num(t.raw), val = num(t.value);
    const v = isFinite(raw) ? raw : val;
    if (!isFinite(v) || v <= 0 || v > 100000) continue;
    out[t.key] = { v, u: t.unit == null ? '' : String(t.unit).slice(0, 16) };
  }
  const d = /^\d{4}-\d{2}-\d{2}$/.test(String(o.date || '')) ? o.date : '';
  return { is_lab: true, date: d, tests: out };
}
export async function onRequestGet({ env }) { return J({ ok: !!(env.ANTHROPIC_API_KEY || env.AI) }); }
export async function onRequestPost({ request, env }) {
  const origin = request.headers.get('origin') || '';
  if (origin && !/^https:\/\/([a-z0-9-]+\.)?nutfit\.pages\.dev$/.test(origin) && origin !== new URL(request.url).origin && !origin.startsWith('http://localhost')) return J({ error: 'origin' }, 403);
  if (limited(request.headers.get('cf-connecting-ip') || 'x')) return J({ error: 'rate' }, 429);
  let b; try { b = await request.json(); } catch { return J({ error: 'bad_json' }, 400); }
  const img = String(b.image || '');
  const m = img.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!m || img.length > 2_800_000) return J({ error: 'bad_image' }, 400);
  let out = null, mode = '';
  if (env.ANTHROPIC_API_KEY) {
    try {
      const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model: env.NF_MODEL || 'claude-haiku-5-5', max_tokens: 700, messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/' + m[1], data: m[2] } }, { type: 'text', text: PROMPT }] }] }) });
      if (r.ok) { const d = await r.json(); out = clean(parse((d.content || []).map(c => c.text || '').join(''))); mode = 'claude'; }
    } catch (e) { }
  }
  if (!out && env.AI) {
    const model = env.NF_VISION_MODEL || '@cf/meta/llama-4-scout-17b-16e-instruct';
    const tries = [
      () => env.AI.run(model, { messages: [{ role: 'user', content: [{ type: 'text', text: PROMPT }, { type: 'image_url', image_url: { url: img } }] }], max_tokens: 700, temperature: 0 }),
      () => env.AI.run(model, { messages: [{ role: 'system', content: PROMPT }, { role: 'user', content: 'Read this lab report and return the JSON.' }], image: img, max_tokens: 700, temperature: 0 }),
    ];
    for (const t of tries) {
      try { const r = await t(); const txt = r && (r.response ?? (r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content)); out = clean(parse(txt)); if (out) { mode = 'free'; break; } } catch (e) { out = null; }
    }
  }
  if (!out) return J({ error: 'analysis_failed' }, 502);
  return J({ ...out, mode });
}
