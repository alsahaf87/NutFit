/* i18n runtime v2: dyn.json */
/* NutFit — languages (العربية / English / اردو).
   The site is written in Arabic; for English and Urdu this script swaps every Arabic text on the page (static and anything
   the tools draw later) using hand-made dictionaries in /assets/i18n/<lang>/<page>.json. Visitors' own data stays as typed.
   Loaded first in <head> so the page appears directly in the chosen language and direction. */
(function () {
  var LANGS = { ar: 1, en: 1, ur: 1, bn: 1 };
  var chosen = true;
  function readLang() {
    var q = null; try { q = new URLSearchParams(location.search).get('lang'); } catch (e) {}
    if (q && LANGS[q]) return q;
    try { var s = localStorage.getItem('nf_lang'); if (s && LANGS[s]) return s; } catch (e) {}
    var m = document.cookie.match(/(?:^|; )nf_lang=(ar|en|ur|bn)/); if (m) return m[1];
    chosen = false; return 'ar';
  }
  var L = readLang();
  function remember(l) {
    try { localStorage.setItem('nf_lang', l); } catch (e) {}
    document.cookie = 'nf_lang=' + l + ';path=/;max-age=31536000;samesite=lax';
  }
  if (chosen) remember(L);
  var NAMES = { ar: 'ع', en: 'EN', ur: 'اردو', bn: 'বাংলা' };
  /* language menu in the header + a one-time suggestion for visitors whose phone isn't in Arabic */
  document.addEventListener('DOMContentLoaded', function () {
    var b = document.getElementById('nflb'), m = document.getElementById('nflm'), c = document.getElementById('nflc');
    if (b && m) {
      if (c) c.textContent = NAMES[L];
      var close = function () { m.hidden = true; b.setAttribute('aria-expanded', 'false'); };
      b.addEventListener('click', function (e) { e.stopPropagation(); var o = m.hidden; m.hidden = !o; b.setAttribute('aria-expanded', String(o)); });
      document.addEventListener('click', function (e) { if (!m.contains(e.target)) close(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
      [].forEach.call(m.querySelectorAll('[data-l]'), function (x) {
        x.setAttribute('aria-checked', String(x.getAttribute('data-l') === L));
        x.addEventListener('click', function () { api.set(x.getAttribute('data-l')); close(); });
      });
    }
    var nl = ((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase();
    if (!chosen && L === 'ar' && nl && !/^ar/.test(nl)) {
      var sug = /^ur/.test(nl) ? 'ur' : /^bn/.test(nl) ? 'bn' : 'en';
      var t = document.createElement('div'); t.className = 'nflsug'; t.setAttribute('data-noi18n', ''); t.setAttribute('role', 'dialog'); t.setAttribute('aria-label', 'Language');
      t.innerHTML = sug === 'bn'
        ? '<span lang="bn" dir="ltr">এই ওয়েবসাইটটি বাংলায় দেখবেন?</span><button type="button" data-l="bn" lang="bn">বাংলা</button><button type="button" data-l="en">English</button><button type="button" class="x" data-l="ar" aria-label="العربية">عربي</button>'
        : sug === 'ur'
        ? '<span lang="ur">یہ ویب سائٹ اردو میں دیکھیں؟</span><button type="button" data-l="ur" lang="ur">اردو</button><button type="button" data-l="en">English</button><button type="button" class="x" data-l="ar" aria-label="العربية">عربي</button>'
        : '<span lang="en" dir="ltr">View this site in English?</span><button type="button" data-l="en">English</button><button type="button" data-l="ur" lang="ur">اردو</button><button type="button" class="x" data-l="ar" aria-label="العربية">عربي</button>';
      document.body.appendChild(t);
      [].forEach.call(t.querySelectorAll('[data-l]'), function (x) { x.addEventListener('click', function () { var l = x.getAttribute('data-l'); remember(l); if (l === 'ar') t.remove(); else api.set(l); }); });
    }
  });
  var root = document.documentElement;
  var api = window.NFI18N = {
    lang: L,
    set: function (l) {
      if (!LANGS[l]) return; remember(l); if (l === L) return;
      var u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u.toString());
    },
    tr: function (s) { return s; }
  };
  root.setAttribute('data-lang', L);
  if (L === 'ar') return;

  root.lang = L; root.dir = L === 'ur' ? 'rtl' : 'ltr';
  var setCanon = function () { try { // the page's own address in this language (matches the hreflang alternates in the head)
    var cl = document.querySelector('link[rel=canonical]'), ou = document.querySelector('meta[property="og:url"]');
    if (cl) { var cu = cl.getAttribute('href').split('?')[0] + '?lang=' + L; cl.setAttribute('href', cu); if (ou) ou.content = cu; }
  } catch (e) {} };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setCanon); else setCanon();
  if (root.getAttribute('data-ssr') !== L) root.classList.add('i18n-wait');   // pages translated on the server show at once
  if (L === 'bn') { var fb = document.createElement('link'); fb.rel = 'stylesheet'; fb.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;600;700&display=swap'; document.head.appendChild(fb); }
  if (L === 'ur') { var fl = document.createElement('link'); fl.rel = 'stylesheet'; fl.href = 'https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;600;700&display=swap'; document.head.appendChild(fl); }
  var unhide = function () { root.classList.remove('i18n-wait'); };
  var safety = setTimeout(unhide, 2500);

  /* numbers & dates: tools format with 'ar-EG'; show Latin digits / local month names instead */
  var LOC = L === 'en' ? 'en-US' : L === 'bn' ? 'bn-BD-u-nu-latn' : 'ur-PK';
  function swapLoc(a) { return (typeof a === 'string' && /^ar/i.test(a)) || (Array.isArray(a) && /^ar/i.test(a[0])) ? LOC : a; }
  ['toLocaleString', 'toLocaleDateString', 'toLocaleTimeString'].forEach(function (fn) {
    [Number.prototype, Date.prototype].forEach(function (P) {
      var o = P[fn]; if (!o) return;
      P[fn] = function (loc, opt) {
        if (P === Number.prototype && fn === 'toLocaleString' && L !== 'en') { return o.call(this, 'en-US', opt); }
        return o.call(this, swapLoc(loc), opt);
      };
    });
  });
  if (window.Intl && Intl.NumberFormat) {
    var NF = Intl.NumberFormat;
    var NF2 = function (loc, opt) { return new NF(L !== 'en' ? 'en-US' : swapLoc(loc), opt); };
    NF2.prototype = NF.prototype; NF2.supportedLocalesOf = NF.supportedLocalesOf; Intl.NumberFormat = NF2;
  }
  if (window.Intl && Intl.DateTimeFormat) {
    var DF = Intl.DateTimeFormat;
    var DF2 = function (loc, opt) { return new DF(swapLoc(loc), opt); };
    DF2.prototype = DF.prototype; DF2.supportedLocalesOf = DF.supportedLocalesOf; Intl.DateTimeFormat = DF2;
  }

  var AR = /[؀-ۿ]/;
  var NUM = /[0-9٠-٩۰-۹]+(?:[.,٫٬][0-9٠-٩۰-۹]+)*/g;
  function latin(n) {
    return n.replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x660; })
      .replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 0x6F0; })
      .replace(/٫/g, '.').replace(/٬/g, ',');
  }
  var D = null, PAT = [], cache = Object.create(null), DYN = Object.create(null);
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function fill(t, nums) { var i = 0; return t.replace(/#([1-9]\d?)?/g, function (m, k) { var n = k ? nums[k - 1] : nums[i++]; return n == null ? '' : latin(n); }); }  // '#2' = 2nd number (when the order changes)
  function look(core) {
    var nums = []; var k = core.replace(NUM, function (m) { nums.push(m); return '#'; });
    var t = D[k]; if (t == null) t = DYN[k]; if (t != null) return fill(t, nums);
    return null;
  }
  function viaPattern(core) {
    for (var i = 0; i < PAT.length; i++) {
      var p = PAT[i]; if (core.indexOf(p.a) < 0) continue;
      var m = p.re.exec(core); if (!m) continue;
      var g = m.slice(1), gi = 0;
      var conv = function (v, c) { if (v == null) return ''; return c === '#' ? latin(v) : (LET.test(v) ? (trCore(v.trim().replace(/\s+/g, ' ')) || v) : latin(v)); };
      // placeholders in the translation follow the source order, or '@2' / '#3' = the 2nd / 3rd value of the source
      return p.t.replace(/([@#])([1-9]\d?)?/g, function (mm, c, k) { var idx = k ? k - 1 : gi++; return conv(g[idx], p.k[idx] || c); });
    }
    return null;
  }
  var SPLIT = /(\s*[·•|]\s*|\s+[—–-]\s+|:\s+|،\s*|؛\s*|\n|[()«»"“”]|\s*←\s*|\s*→\s*)/;
  var COARSE = [/(\n)/, /(:\s+)/, /(\s*[·•|]\s*)/, /(\s+[—–-]\s+)/, /(؛\s*)/, /(،\s*)/];
  function coarse(core) {   // "label: text" / "a · b" / "a — b" / lines: try one kind of separator at a time, each part translated whole
    for (var si = 0; si < COARSE.length; si++) {
      var parts = core.split(COARSE[si]); if (parts.length < 2) continue;
      var ok = true;
      for (var i = 0; i < parts.length && ok; i += 2) { var c = parts[i].trim(); if (!c || !AR.test(c)) continue; var t = trCore(c); if (t == null) ok = false; else parts[i] = parts[i].replace(c, function () { return t; }); }
      if (!ok && parts.length > 3) {   // only the first separator: "label: text that has its own colon"
        var m = COARSE[si].exec(core), h = core.slice(0, m.index).trim(), rest = core.slice(m.index + m[0].length).trim();
        var th = h && AR.test(h) ? trCore(h) : h, tt = rest && AR.test(rest) ? trCore(rest) : rest;
        if (th != null && tt != null) return th + m[0].replace('،', ',').replace('؛', ';') + tt;
      }
      if (!ok) continue;
      for (var j = 1; j < parts.length; j += 2) parts[j] = parts[j].replace('،', ',').replace('؛', ';');
      return parts.join('');
    }
    return null;
  }
  function bySegments(core) {
    var cr = coarse(core); if (cr != null) return cr;
    var parts = core.split(SPLIT); if (parts.length < 2) return null;
    var changed = false;
    for (var i = 0; i < parts.length; i++) {
      var s = parts[i]; if (i % 2) { if (s.indexOf('،') >= 0) { parts[i] = s.replace('،', ','); } else if (s.indexOf('؛') >= 0) parts[i] = s.replace('؛', ';'); continue; }
      var a = s.match(/^\s*/)[0], z = s.match(/\s*$/)[0], c = s.trim();
      if (!c || !AR.test(c)) continue;
      var t = trCore(c); if (t != null) { parts[i] = a + t + z; changed = true; }
    }
    if (L === 'en' || L === 'bn') for (var k = 1; k < parts.length; k += 2) { if (parts[k] === '«' ) parts[k] = '“'; else if (parts[k] === '»') parts[k] = '”'; else if (parts[k].trim() === '←') parts[k] = parts[k].replace('←', '→'); }
    return changed ? parts.join('') : null;
  }
  function trCore(core) {
    if (core in cache) return cache[core];
    var r = look(core);
    if (r == null) r = viaPattern(core);
    if (r == null) {   // emoji / symbols around the text: translate the middle and keep them
      var m = core.match(/^([^\u0600-\u06FF\w(«"“]*)([\s\S]*?)([^\u0600-\u06FF\w)»"”]*)$/);
      if (m && (m[1] || m[3]) && m[2] && AR.test(m[2])) {
        var cand = []; if (m[1]) cand.push(['', (m[2] + m[3]).trim(), '']); if (m[3]) cand.push([m[1], m[2].trim(), m[3]]);
        for (var ci = 0; ci < cand.length && r == null; ci++) { var mid = trCore(cand[ci][1]); if (mid != null) r = (ci === 0 && m[1] ? m[1] : cand[ci][0]) + mid + cand[ci][2]; }
      }
    }
    if (r == null) r = bySegments(core);
    cache[core] = r; return r;
  }
  var LET = /[\u0621-\u064A\u0671-\u06D3]/;
  var miss = api.miss = new Set(), OUT = new Set();
  function tr(s) {
    if (!s || !AR.test(s) || !D) return null;
    if (!LET.test(s)) return latin(s.replace(/٪/g, '%').replace(/،/g, ','));   // numbers only: Latin digits
    var a = s.match(/^\s*/)[0], z = s.match(/\s*$/)[0], core = s.trim().replace(/\s+/g, ' ');
    if (OUT.has(core)) return null;   // our own output (Urdu shares the script)
    if (L === 'ur' && /[\u06CC\u06A9\u06C1\u06D2\u06BA\u0679\u0688\u0691\u06BE\u06AF]/.test(core) && !/[\u064A\u0643\u0629\u0649]/.test(core)) return null;   // already Urdu (e.g. pages translated on the server)
    var r = trCore(core); if (r == null) { miss.add(core); return null; } OUT.add(r.trim()); return a + r + z;
  }
  api.tr = function (s) { var r = tr(s); return r == null ? s : r; };

  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1, CODE: 1 };
  var done = new WeakMap();
  function skipEl(el) {
    for (var e = el; e && e.nodeType === 1; e = e.parentNode) {
      if (SKIP[e.tagName] || e.isContentEditable || e.hasAttribute('data-noi18n')) return true;
    }
    return false;
  }
  function doText(n) {
    var v = n.data; if (!AR.test(v) || done.get(n) === v) return;
    if (skipEl(n.parentNode)) return;
    var r = tr(v); if (r != null && r !== v) { n.data = r; done.set(n, r); } else done.set(n, v);
  }
  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt', 'data-tip', 'label'];
  function doAttrs(el) {
    if (el.nodeType !== 1 || el.hasAttribute('data-noi18n')) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var v = el.getAttribute(ATTRS[i]); if (v && AR.test(v)) { var r = tr(v); if (r != null && r !== v) el.setAttribute(ATTRS[i], r); }
    }
    if (el.tagName === 'INPUT' && /^(button|submit|reset)$/i.test(el.type) && AR.test(el.value)) { var r2 = tr(el.value); if (r2) el.value = r2; }
  }
  api.apply = function (el) { if (D) walk(el); };
  function walk(rootNode) {
    if (!rootNode) return;
    if (rootNode.nodeType === 3) { doText(rootNode); return; }
    if (rootNode.nodeType !== 1 && rootNode.nodeType !== 9 && rootNode.nodeType !== 11) return;
    if (rootNode.nodeType === 1) { if (skipEl(rootNode)) return; doAttrs(rootNode); }
    var w = document.createTreeWalker(rootNode, 5, null), n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else doAttrs(n); }
  }
  function doHead() {
    if (AR.test(document.title)) { var t = tr(document.title); if (t) document.title = t; }
    var md = document.querySelector('meta[name="description"]'); if (md) { var r = tr(md.content); if (r) md.content = r; }
  }
  // dialogs and canvas text (charts, share cards)
  ['alert', 'confirm', 'prompt'].forEach(function (fn) {
    var o = window[fn]; if (!o) return;
    window[fn] = function (msg) { var a = [].slice.call(arguments); if (typeof msg === 'string') a[0] = msg.split('\n').map(function (x) { var r = tr(x); return r == null ? x : r; }).join('\n'); return o.apply(window, a); };
  });
  if (window.CanvasRenderingContext2D) ['fillText', 'strokeText', 'measureText'].forEach(function (fn) {
    var P = CanvasRenderingContext2D.prototype, o = P[fn];
    P[fn] = function (t) { var a = [].slice.call(arguments); if (typeof t === 'string' && D && AR.test(t)) { var r = tr(t); if (r != null) a[0] = r; } return o.apply(this, a); };
  });

  var page = /^\/supplement\/[^/]+/.test(location.pathname) ? 'supplement' : (/^\/(exercise|recipe|diet)\/[^/]+/.exec(location.pathname) || [])[1] || ((location.pathname.split('/').pop() || 'index').replace(/\.html$/, '') || 'index');
  var ready = false;
  function start() {
    if (ready || !D || document.readyState === 'loading') return; ready = true;
    doHead(); walk(document.body);
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i];
        if (m.type === 'characterData') doText(m.target);
        else if (m.type === 'attributes') doAttrs(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
      }
      if (AR.test(document.title)) doHead();
    }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    clearTimeout(safety); requestAnimationFrame(unhide);
  }
  function load(p) {
    return fetch('/assets/i18n/' + L + '/' + p + '.json', { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw 0; return r.json(); });
  }
  var dyn = fetch('/assets/i18n/dyn.json', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
  Promise.all([load(page).catch(function () { return load('index'); }), dyn]).then(function (res) {
    var j = res[0], y = (res[1] && res[1].t) || {};
    for (var yk in y) { var yv = y[yk] && y[yk][L]; if (yv) DYN[yk.trim().replace(/\s+/g, ' ').replace(NUM, '#')] = yv; }
    var yp = ((res[1] && res[1].p) || []).map(function (x) { return [x[0], x[1] && x[1][L]]; }).filter(function (x) { return x[1]; });
    D = j.d || {};
    PAT = yp.concat(j.p || []).map(function (x) {
      var src = x[0], parts = src.split(/(@|#)/), re = '^';
      for (var i = 0; i < parts.length; i++) { var s = parts[i]; if (s === '@') re += '(.+?)'; else if (s === '#') re += '([0-9٠-٩۰-۹]+(?:[.,٫٬][0-9٠-٩۰-۹]+)*)'; else re += esc(s); }
      var anchor = src.split(/[@#]/).sort(function (a, b) { return b.length - a.length; })[0].trim();
      return { a: anchor, re: new RegExp(re + '$'), t: x[1], k: src.replace(/[^@#]/g, '').split('') };
    }).filter(function (p) { return p.a.length > 1; });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  }).catch(unhide);
})();
