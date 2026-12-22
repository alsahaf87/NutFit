// NutFit — plate photo analysis (POST /api/plate). Uses Claude vision if ANTHROPIC_API_KEY is set, otherwise the free Workers AI binding "AI".
const PROMPT = `You are a clinical dietitian estimating the nutrition of ONE meal from a photo. Typical foods are Egyptian/Gulf home and restaurant meals.
Identify each distinct food on the plate, estimate its cooked weight in grams from the plate size and visual cues, and estimate its nutrition for that weight.
Return ONLY minified JSON, no prose, exactly this shape:
{"is_food":true,"confidence":"high|medium|low","items":[{"name":"short English food name","grams":0,"kcal":0,"protein":0,"carbs":0,"fat":0,"fiber":0,"type":"protein|carb|veg|fruit|fat|dairy|sweet|drink|mixed","fried":false,"fat_quality":"healthy|mixed|less_healthy"}]}
Rules: name each item in simple English (e.g. shakshuka eggs, white rice, grilled chicken breast, fava beans, green salad, olive oil). Count every egg, piece, slice or bread you see and do not underestimate portions or cooking oil. Use realistic USDA-like values. Count visible oil/sauce/dressing as its own item when obvious. If the photo is not food, return {"is_food":false,"items":[]}.`;
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const hits = new Map();
const limited = ip => { const n = Date.now(), a = (hits.get(ip) || []).filter(t => n - t < 6e5); a.push(n); hits.set(ip, a); if (hits.size > 5000) hits.clear(); return a.length > 20; };
function parse(txt) {
  if (txt && typeof txt === 'object') return txt;
  const s = String(txt || ''); const i = s.indexOf('{'), j = s.lastIndexOf('}');
  if (i < 0 || j < i) return null;
  try { return JSON.parse(s.slice(i, j + 1)); } catch { return null; }
}
const num = (v, lo, hi) => { v = +v; return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : 0; };
function clean(o) {
  if (!o || !Array.isArray(o.items)) return null;
  const items = o.items.slice(0, 12).map(x => {
    const it = { name: String(x.name || 'صنف').slice(0, 40), grams: Math.round(num(x.grams, 1, 1200)), protein: num(x.protein, 0, 200), carbs: num(x.carbs, 0, 400), fat: num(x.fat, 0, 200), fiber: num(x.fiber, 0, 60),
      type: String(x.type || 'mixed'), fried: !!x.fried, fat_quality: ['healthy', 'mixed', 'less_healthy'].includes(x.fat_quality) ? x.fat_quality : 'mixed' };
    const calc = it.protein * 4 + it.carbs * 4 + it.fat * 9; let k = num(x.kcal, 0, 4000);
    if (!k || Math.abs(k - calc) > Math.max(40, calc * 0.25)) k = calc;
    it.kcal = Math.round(k); ['protein', 'carbs', 'fat', 'fiber'].forEach(f => it[f] = Math.round(it[f] * 10) / 10);
    return it;
  }).filter(i => i.grams > 0);
  return { is_food: o.is_food !== false && items.length > 0, confidence: o.confidence || 'medium', items };
}
export async function onRequestGet({ env }) { return J({ ok: !!(env.ANTHROPIC_API_KEY || env.AI) }); }
export async function onRequestPost({ request, env }) {
  const origin = request.headers.get('origin') || '';
  if (origin && !/^https:\/\/([a-z0-9-]+\.)?nutfit\.pages\.dev$/.test(origin) && origin !== new URL(request.url).origin && !origin.startsWith('http://localhost')) return J({ error: 'origin' }, 403);
  if (limited(request.headers.get('cf-connecting-ip') || 'x')) return J({ error: 'rate' }, 429);
  let b; try { b = await request.json(); } catch { return J({ error: 'bad_json' }, 400); }
  const img = String(b.image || '');
  const m = img.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!m || img.length > 2_000_000) return J({ error: 'bad_image' }, 400);
  let out = null, mode = '';
  if (env.ANTHROPIC_API_KEY) {
    try {
      const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model: env.NF_MODEL || 'claude-haiku-5-5', max_tokens: 900, messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/' + m[1], data: m[2] } }, { type: 'text', text: PROMPT }] }] }) });
      if (r.ok) { const d = await r.json(); out = clean(parse((d.content || []).map(c => c.text || '').join(''))); mode = 'claude'; }
    } catch (e) { }
  }
  if (!out && env.AI) {
    const model = env.NF_VISION_MODEL || '@cf/meta/llama-4-scout-17b-16e-instruct';
    const tries = [
      () => env.AI.run(model, { messages: [{ role: 'user', content: [{ type: 'text', text: PROMPT }, { type: 'image_url', image_url: { url: img } }] }], max_tokens: 700, temperature: 0.1 }),
      () => env.AI.run(model, { messages: [{ role: 'system', content: PROMPT }, { role: 'user', content: 'Analyze this meal photo and return the JSON.' }], image: img, max_tokens: 900, temperature: 0.2 }),
    ];
    for (const t of tries) {
      try { const r = await t(); const txt = r && (r.response ?? (r.choices && r.choices[0] && r.choices[0].message && r.choices[0].message.content)); out = clean(parse(txt)); if (out) { mode = 'free'; break; } } catch (e) { out = null; }
    }
  }
  if (!out) return J({ error: 'analysis_failed' }, 502);
  const LANG = b.lang === 'en' || b.lang === 'ur' || b.lang === 'bn' ? b.lang : 'ar';
  if (LANG === 'en') return J({ ...out, mode });   // the model already names items in English
  if (LANG === 'ur' && env.AI && out.items.some(i => /[A-Za-z]/.test(i.name))) {
    try {
      const names = out.items.map(i => i.name);
      const r = await env.AI.run(env.NF_FREE_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast', { messages: [
        { role: 'system', content: 'Translate food names to simple, common Urdu (اردو) in Urdu script (e.g. white rice → سفید چاول، grilled chicken breast → گرلڈ چکن بریسٹ، fava beans → فول، lentils → دال، olive oil → زیتون کا تیل، green salad → ہری سلاد، bread → روٹی). Return ONLY a JSON array of Urdu strings in the same order.' },
        { role: 'user', content: JSON.stringify(names) }], max_tokens: 300, temperature: 0 });
      const txt = r && (r.response ?? '');
      const a = Array.isArray(txt) ? txt : JSON.parse(String(txt).slice(String(txt).indexOf('['), String(txt).lastIndexOf(']') + 1));
      if (Array.isArray(a) && a.length === names.length) out.items.forEach((it, k) => { if (typeof a[k] === 'string' && a[k].trim() && !/[A-Za-z]/.test(a[k])) it.name = a[k].trim().slice(0, 40); });
    } catch (e) { }
    return J({ ...out, mode });
  }
  if (LANG === 'bn') {
    if (env.AI && out.items.some(i => /[A-Za-z]/.test(i.name))) {
      try {
        const names = out.items.map(i => i.name);
        const r = await env.AI.run(env.NF_FREE_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast', { messages: [
          { role: 'system', content: 'Translate food names to simple, common Bengali (বাংলা) in Bengali script (e.g. white rice → সাদা ভাত, grilled chicken breast → গ্রিলড চিকেন ব্রেস্ট, fava beans → ফুল, lentils → ডাল, olive oil → অলিভ অয়েল, green salad → সবুজ সালাদ, bread → রুটি). Return ONLY a JSON array of Bengali strings in the same order.' },
          { role: 'user', content: JSON.stringify(names) }], max_tokens: 300, temperature: 0 });
        const txt = r && (r.response ?? '');
        const a = Array.isArray(txt) ? txt : JSON.parse(String(txt).slice(String(txt).indexOf('['), String(txt).lastIndexOf(']') + 1));
        if (Array.isArray(a) && a.length === names.length) out.items.forEach((it, k) => { if (typeof a[k] === 'string' && /[\u0980-\u09FF]/.test(a[k])) it.name = a[k].trim().slice(0, 40); });
      } catch (e) { }
    }
    return J({ ...out, mode });
  }
  // translate item names to Egyptian Arabic
  if (env.AI && out.items.some(i => /[A-Za-z]/.test(i.name))) {
    try {
      const names = out.items.map(i => i.name);
      const r = await env.AI.run(env.NF_FREE_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast', { messages: [
        { role: 'system', content: 'Translate food names to the common Arabic name used in Egypt and Saudi Arabia (e.g. white rice → رز أبيض، grilled chicken breast → صدور فراخ مشوية، fava beans → فول مدمس، shakshuka → شكشوكة، olive oil → زيت زيتون، green salad → سلطة خضرا، labneh → لبنة، parsley → بقدونس). Return ONLY a JSON array of Arabic strings in the same order.' },
        { role: 'user', content: JSON.stringify(names) }], max_tokens: 300, temperature: 0 });
      const txt = r && (r.response ?? '');
      const a = Array.isArray(txt) ? txt : JSON.parse(String(txt).slice(String(txt).indexOf('['), String(txt).lastIndexOf(']') + 1));
      if (Array.isArray(a) && a.length === names.length) out.items.forEach((it, k) => { if (typeof a[k] === 'string' && a[k].trim() && !/[A-Za-z]/.test(a[k])) it.name = a[k].trim().slice(0, 40); });
    } catch (e) { }
  }
  return J({ ...out, mode });
}
