// Server-side translation of NutFit pages (English / Urdu / Bengali), so search engines get real pages per language.
// Same rules as the browser runtime in /assets/i18n.js (dictionaries /assets/i18n/<lang>/<page>.json + /assets/i18n/dyn.json).
// Used by the middleware for ?lang=en|ur|bn addresses and by tools/prerender (build time).
export const SSR_LANGS = { en: 1, ur: 1, bn: 1 };

const AR = /[؀-ۿ]/;
const LET = /[\u0621-\u064A\u0671-\u06D3]/;
const NUM = /[0-9٠-٩۰-۹]+(?:[.,٫٬][0-9٠-٩۰-۹]+)*/g;
const COARSE = [/(\n)/, /(:\s+)/, /(\s*[·•|]\s*)/, /(\s+[—–-]\s+)/, /(؛\s*)/, /(،\s*)/];
const SPLIT = /(\s*[·•|]\s*|\s+[—–-]\s+|:\s+|،\s*|؛\s*|\n|[()«»"“”]|\s*←\s*|\s*→\s*)/;
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const latin = n => n.replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6F0).replace(/٫/g, '.').replace(/٬/g, ',');

export function makeTranslator(L, dict, dyn, used) {   // used (optional Set): records the dictionary keys / patterns used
  const D = (dict && dict.d) || {};
  const DYN = Object.create(null);
  const y = (dyn && dyn.t) || {};
  for (const k in y) { const v = y[k] && y[k][L]; if (v) DYN[k.trim().replace(/\s+/g, ' ').replace(NUM, '#')] = v; }
  const yp = ((dyn && dyn.p) || []).map(x => [x[0], x[1] && x[1][L]]).filter(x => x[1]);
  const PAT = yp.concat((dict && dict.p) || []).map(x => {
    const src = x[0], parts = src.split(/(@|#)/); let re = '^';
    for (const s of parts) { if (s === '@') re += '(.+?)'; else if (s === '#') re += '([0-9٠-٩۰-۹]+(?:[.,٫٬][0-9٠-٩۰-۹]+)*)'; else re += esc(s); }
    const anchor = src.split(/[@#]/).sort((a, b) => b.length - a.length)[0].trim();
    return { src, a: anchor, re: new RegExp(re + '$'), t: x[1], k: src.replace(/[^@#]/g, '').split('') };
  }).filter(p => p.a.length > 1);
  const cache = new Map();
  const fill = (t, nums) => { let i = 0; return t.replace(/#([1-9]\d?)?/g, (m, k) => { const n = k ? nums[k - 1] : nums[i++]; return n == null ? '' : latin(n); }); };
  function look(core) {
    const nums = []; const k = core.replace(NUM, m => { nums.push(m); return '#'; });
    let t = D[k]; if (t != null && used) used.add('d:' + k); if (t == null) t = DYN[k]; if (t != null) return fill(t, nums);
    return null;
  }
  function viaPattern(core) {
    for (const p of PAT) {
      if (core.indexOf(p.a) < 0) continue;
      const m = p.re.exec(core); if (!m) continue;
      const g = m.slice(1); let gi = 0; if (used) used.add('p:' + p.src);
      const conv = (v, c) => { if (v == null) return ''; return c === '#' ? latin(v) : (LET.test(v) ? (trCore(v.trim().replace(/\s+/g, ' ')) || v) : latin(v)); };
      return p.t.replace(/([@#])([1-9]\d?)?/g, (mm, c, k) => { const idx = k ? k - 1 : gi++; return conv(g[idx], p.k[idx] || c); });
    }
    return null;
  }
  function coarse(core) {   // "label: text" / "a · b" / "a — b" / lines: try one kind of separator at a time, each part translated whole
    for (const sep of COARSE) {
      const parts = core.split(sep); if (parts.length < 2) continue;
      let ok = true;
      for (let i = 0; i < parts.length && ok; i += 2) { const c = parts[i].trim(); if (!c || !AR.test(c)) continue; const t = trCore(c); if (t == null) ok = false; else parts[i] = parts[i].replace(c, () => t); }
      if (!ok && parts.length > 3) {   // only the first separator: "label: text that has its own colon"
        const m = sep.exec(core), h = core.slice(0, m.index).trim(), rest = core.slice(m.index + m[0].length).trim();
        const th = h && AR.test(h) ? trCore(h) : h, tt = rest && AR.test(rest) ? trCore(rest) : rest;
        if (th != null && tt != null) return th + m[0].replace('،', ',').replace('؛', ';') + tt;
      }
      if (!ok) continue;
      for (let i = 1; i < parts.length; i += 2) parts[i] = parts[i].replace('،', ',').replace('؛', ';');
      return parts.join('');
    }
    return null;
  }
  function bySegments(core) {
    const cr = coarse(core); if (cr != null) return cr;
    const parts = core.split(SPLIT); if (parts.length < 2) return null;
    let changed = false;
    for (let i = 0; i < parts.length; i++) {
      const s = parts[i];
      if (i % 2) { if (s.indexOf('،') >= 0) parts[i] = s.replace('،', ','); else if (s.indexOf('؛') >= 0) parts[i] = s.replace('؛', ';'); continue; }
      const a = s.match(/^\s*/)[0], z = s.match(/\s*$/)[0], c = s.trim();
      if (!c || !AR.test(c)) continue;
      const t = trCore(c); if (t != null) { parts[i] = a + t + z; changed = true; }
    }
    if (L === 'en' || L === 'bn') for (let k = 1; k < parts.length; k += 2) { if (parts[k] === '«') parts[k] = '“'; else if (parts[k] === '»') parts[k] = '”'; else if (parts[k].trim() === '←') parts[k] = parts[k].replace('←', '→'); }
    return changed ? parts.join('') : null;
  }
  function trCore(core) {
    if (cache.has(core)) return cache.get(core);
    let r = look(core);
    if (r == null) r = viaPattern(core);
    if (r == null) {
      const m = core.match(/^([^\u0600-\u06FF\w(«"“]*)([\s\S]*?)([^\u0600-\u06FF\w)»"”]*)$/);
      if (m && (m[1] || m[3]) && m[2] && AR.test(m[2])) {
        const cand = []; if (m[1]) cand.push(['', (m[2] + m[3]).trim(), '']); if (m[3]) cand.push([m[1], m[2].trim(), m[3]]);
        for (let ci = 0; ci < cand.length && r == null; ci++) { const mid = trCore(cand[ci][1]); if (mid != null) r = (ci === 0 && m[1] ? m[1] : cand[ci][0]) + mid + cand[ci][2]; }
      }
    }
    if (r == null) r = bySegments(core);
    cache.set(core, r); return r;
  }
  // returns the translation, or the text unchanged
  return function tr(s) {
    if (!s || !AR.test(s)) return s;
    if (!LET.test(s)) return latin(s.replace(/٪/g, '%').replace(/،/g, ','));
    const a = s.match(/^\s*/)[0], z = s.match(/\s*$/)[0], core = s.trim().replace(/\s+/g, ' ');
    let r = trCore(core); if (r == null) return s;
    if (L === 'en') r = r.replace(/^([^()]+?) \(\1\)/, '$1').replace(/^([^()]+?) \(\1 \(([^()]+)\)\)/, '$1 ($2)');   // "Caffeine (Caffeine)" -> "Caffeine"
    return a + r + z;
  };
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', '#39': "'" };
const dec = s => s.indexOf('&') < 0 ? s : s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
  if (e[0] === '#') { const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return isFinite(n) ? String.fromCodePoint(n) : m; }
  return ENT[e.toLowerCase()] != null ? ENT[e.toLowerCase()] : m;
});
const encT = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const encA = s => encT(s).replace(/"/g, '&quot;');
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const SKIPTAG = new Set(['code', 'noscript', 'textarea']);
const ATTRS = new Set(['placeholder', 'title', 'aria-label', 'alt', 'data-tip', 'label']);
const META_TR = /^(description|og:title|og:description|twitter:title|twitter:description|og:image:alt)$/;

function trJson(v, tr) {
  if (typeof v === 'string') return v.indexOf('\n') >= 0 ? v.split('\n').map(x => tr(x)).join('\n') : tr(v);
  if (Array.isArray(v)) return v.map(x => trJson(x, tr));
  if (v && typeof v === 'object') { const o = {}; for (const k in v) o[k] = (k === '@context' || k === '@type' || k === 'url' || k === '@id' || k === 'image' || k === 'sameAs') ? v[k] : trJson(v[k], tr); return o; }
  return v;
}

// html: the Arabic page; L: language; tr: from makeTranslator; selfUrl: this page's address in L (for canonical / og:url)
export function translateHtml(html, L, tr, selfUrl) {
  const out = [];
  const stack = [];   // [tag, skip]
  let skip = 0;
  const re = /<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script\s*>|<style\b[^>]*>[\s\S]*?<\/style\s*>|<textarea\b[^>]*>[\s\S]*?<\/textarea\s*>|<\/?[a-zA-Z][^>]*>|<![^>]*>|[^<]+|</g;
  let m;
  while ((m = re.exec(html))) {
    const tok = m[0];
    if (tok[0] !== '<' || tok === '<') { out.push(skip || !AR.test(tok) ? tok : encT(tr(dec(tok)))); continue; }
    if (tok.startsWith('<!--') || tok.startsWith('<!')) { out.push(tok); continue; }
    if (/^<script\b/i.test(tok)) {
      const mm = /^(<script\b[^>]*type="application\/ld\+json"[^>]*>)([\s\S]*?)(<\/script\s*>)$/i.exec(tok);
      if (mm && AR.test(mm[2])) {
        try { const j = trJson(JSON.parse(mm[2]), tr); if (j && typeof j === 'object') setLang(j, L); out.push(mm[1] + JSON.stringify(j).replace(/</g, '\\u003c') + mm[3]); continue; } catch (e) { }
      }
      out.push(tok); continue;
    }
    if (/^<(style|textarea)\b/i.test(tok)) { out.push(tok); continue; }
    if (tok[1] === '/') {   // closing tag
      const name = tok.slice(2).replace(/[\s>].*$/s, '').toLowerCase();
      for (let i = stack.length - 1; i >= 0; i--) { if (stack[i][0] === name) { while (stack.length > i) { const s = stack.pop(); if (s[1]) skip--; } break; } }
      out.push(tok); continue;
    }
    const name = tok.slice(1).replace(/[\s/>].*$/s, '').toLowerCase();
    let t = tok;
    if (name === 'html') {
      t = t.replace(/\slang="[^"]*"/, ' lang="' + L + '"').replace(/\sdir="[^"]*"/, ' dir="' + (L === 'ur' ? 'rtl' : 'ltr') + '"')
        .replace(/^<html/i, '<html data-ssr="' + L + '"');
    } else if (name === 'link' && /\srel="canonical"/.test(t) && selfUrl) {
      t = t.replace(/\shref="[^"]*"/, ' href="' + encA(selfUrl) + '"');
    } else if (name === 'meta' && /\sproperty="og:url"/.test(t) && selfUrl) {
      t = t.replace(/\scontent="[^"]*"/, ' content="' + encA(selfUrl) + '"');
    } else if (name === 'meta' && /\sproperty="og:locale"/.test(t)) {
      t = t.replace(/\scontent="[^"]*"/, ' content="' + ({ en: 'en_US', ur: 'ur_PK', bn: 'bn_BD' })[L] + '"');
    } else if (name === 'meta') {
      const k = (/\s(?:name|property)="([^"]*)"/.exec(t) || [])[1] || '';
      if (META_TR.test(k)) t = t.replace(/(\scontent=")([^"]*)(")/, (x, a, v, z) => a + encA(tr(dec(v))) + z);
    }
    if (name === 'a') t = t.replace(/(\shref=")([^"]*)(")/, (x, a1, h, z) => a1 + langLink(h, L) + z);
    if (!skip && AR.test(t)) {
      t = t.replace(/(\s)([\w:-]+)="([^"]*)"/g, (x, sp, an, v) => ATTRS.has(an.toLowerCase()) && AR.test(v) ? sp + an + '="' + encA(tr(dec(v))) + '"' : x);
      if (name === 'input' && /\stype="(button|submit|reset)"/i.test(t)) t = t.replace(/(\svalue=")([^"]*)(")/, (x, a, v, z) => a + encA(tr(dec(v))) + z);
    }
    out.push(t);
    if (!VOID.has(name) && !/\/>$/.test(tok)) {
      const sk = SKIPTAG.has(name) || /\sdata-noi18n(\s|=|>|\/)/.test(tok) || /\scontenteditable/.test(tok);
      stack.push([name, sk]); if (sk) skip++;
    }
  }
  return out.join('');
}
// internal links keep the visitor (and search engines) in the same language
function langLink(h, L) {
  let u = h.replace(/^https:\/\/nutfitworld\.com(?=\/|$)/, '');
  if (u === '') u = '/';
  if (!/^(\/(?!\/)|[a-z0-9_-]+\.html)/i.test(u) || /^\/(assets|api|data|_|admin|clinic)/i.test(u) || /[?&]lang=/.test(u)) return h;
  const hi = u.indexOf('#'), hash = hi >= 0 ? u.slice(hi) : ''; let pq = hi >= 0 ? u.slice(0, hi) : u;
  const qi = pq.indexOf('?'); let pth = qi >= 0 ? pq.slice(0, qi) : pq; const q = qi >= 0 ? pq.slice(qi + 1) : '';
  pth = pth.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '');
  if (pth === '') pth = '/';
  return pth + '?' + (q ? q.replace(/&amp;/g, '&').split('&').map(x => x).join('&amp;') + '&amp;' : '') + 'lang=' + L + hash;
}
function setLang(j, L) {
  if (Array.isArray(j)) { j.forEach(x => setLang(x, L)); return; }
  if (j && typeof j === 'object') { if ('inLanguage' in j) j.inLanguage = L; for (const k in j) if (j[k] && typeof j[k] === 'object') setLang(j[k], L); }
}

// which dictionary a path uses (same rule as the browser runtime)
export function pageOf(pathname) {
  if (/^\/supplement\/[^/]+/.test(pathname)) return 'supplement';
  const m = /^\/(exercise|recipe|diet|food)\/([a-z0-9-]{1,60})(?:\.html)?\/?$/.exec(pathname);
  if (m) return m[1] + '/' + m[2];
  return ((pathname.split('/').pop() || 'index').replace(/\.html$/, '') || 'index');
}
