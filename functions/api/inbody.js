// NutFit — read an InBody result sheet from a photo (POST /api/inbody). Claude vision if ANTHROPIC_API_KEY is set, otherwise the free Workers AI binding "AI".
// The image is processed in memory and never stored.
const PROMPT = `You are reading a photo of an InBody body-composition result sheet (any InBody model, English or Arabic).
Extract ONLY values you can actually read on the sheet. Never guess or calculate a value that is not printed. Use null for anything missing or unreadable.
Return ONLY minified JSON, no prose, exactly this shape:
{"is_inbody":true,"sex":"m|f|null","age":null,"height_cm":null,"weight_kg":null,"pbf_percent":null,"smm_kg":null,"bfm_kg":null,"bmr_kcal":null,"visceral_fat_level":null,"inbody_score":null}
Notes: weight is "Weight"/"الوزن" (kg). SMM is "Skeletal Muscle Mass". BFM is "Body Fat Mass". PBF is "Percent Body Fat" (%). BMR is "Basal Metabolic Rate" (kcal). Use the measured value, not the normal-range numbers printed beside it. If the photo is not an InBody/body-composition sheet, return {"is_inbody":false}.`;
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const hits = new Map();
const limited = ip => { const n = Date.now(), a = (hits.get(ip) || []).filter(t => n - t < 6e5); a.push(n); hits.set(ip, a); if (hits.size > 5000) hits.clear(); return a.length > 15; };
function parse(txt) {
  if (txt && typeof txt === 'object') return txt;
  const s = String(txt || ''); const i = s.indexOf('{'), j = s.lastIndexOf('}');
  if (i < 0 || j < i) return null;
  try { return JSON.parse(s.slice(i, j + 1)); } catch { return null; }
}
const rng = (v, lo, hi, d = 1) => { if (v == null || v === '') return ''; v = parseFloat(String(v).replace(',', '.')); if (!isFinite(v) || v < lo || v > hi) return ''; const p = 10 ** d; return String(Math.round(v * p) / p); };
function clean(o) {
  if (!o || typeof o !== 'object') return null;
  if (o.is_inbody === false) return { is_inbody: false, fields: {} };
  const f = {
    age: rng(o.age, 10, 95, 0), h: rng(o.height_cm, 120, 230), w: rng(o.weight_kg, 30, 300), pbf: rng(o.pbf_percent, 3, 70),
    smm: rng(o.smm_kg, 8, 80), bfm: rng(o.bfm_kg, 1, 200), bmr: rng(o.bmr_kcal, 800, 4000, 0), vfl: rng(o.visceral_fat_level, 1, 30, 0), score: rng(o.inbody_score, 30, 120, 0),
  };
  if (o.sex === 'm' || o.sex === 'f') f.sex = o.sex;
  Object.keys(f).forEach(k => { if (f[k] === '') delete f[k]; });
  return { is_inbody: true, fields: f };
}
export async function onRequestGet({ env }) { return J({ ok: !!(env.ANTHROPIC_API_KEY || env.AI) }); }
export async function onRequestPost({ request, env }) {
  const origin = request.headers.get('origin') || '';
  if (origin && !/^https:\/\/([a-z0-9-]+\.)?nutfit\.pages\.dev$/.test(origin) && origin !== new URL(request.url).origin && !origin.startsWith('http://localhost')) return J({ error: 'origin' }, 403);
  if (limited(request.headers.get('cf-connecting-ip') || 'x')) return J({ error: 'rate' }, 429);
  let b; try { b = await request.json(); } catch { return J({ error: 'bad_json' }, 400); }
  const img = String(b.image || '');
  const m = img.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!m || img.length > 2_500_000) return J({ error: 'bad_image' }, 400);
  let out = null, mode = '';
  if (env.ANTHROPIC_API_KEY) {
    try {
      const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model: env.NF_MODEL || 'claude-haiku-5-5', max_tokens: 400, messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/' + m[1], data: m[2] } }, { type: 'text', text: PROMPT }] }] }) });
      if (r.ok) { const d = await r.json(); out = clean(parse((d.content || []).map(c => c.text || '').join(''))); mode = 'claude'; }
    } catch (e) { }
  }
  if (!out && env.AI) {
    const model = env.NF_VISION_MODEL || '@cf/meta/llama-4-scout-17b-16e-instruct';
    const tries = [
      () => env.AI.run(model, { messages: [{ role: 'user', content: [{ type: 'text', text: PROMPT }, { type: 'image_url', image_url: { url: img } }] }], max_tokens: 400, temperature: 0 }),
      () => env.AI.run(model, { messages: [{ role: 'system', content: PROMPT }, { role: 'user', content: 'Read this InBody sheet and return the JSON.' }], image: img, max_tokens: 400, temperature: 0 }),
    ];
    for (const t of tries) {
      try { const r = await t(); const txt = r && (r.response ?? (r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content)); out = clean(parse(txt)); if (out) { mode = 'free'; break; } } catch (e) { out = null; }
    }
  }
  if (!out) return J({ error: 'analysis_failed' }, 502);
  return J({ ...out, mode });
}
