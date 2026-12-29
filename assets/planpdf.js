/* NutFit — plan PDF (InBody diet plan + training program).
   window.print() does nothing in the iPhone home-screen app and inside the Facebook/Instagram browsers, so the
   PDF is drawn here instead: the plan is copied into A4 pages (794×1123 px) without cutting a day in half,
   the footer is repeated under every page with «صفحة X من Y», each page becomes an image (html2canvas) and the
   images become one PDF (jsPDF). It is prepared in the background as soon as the plan appears, so the first
   tap shares (phone) or downloads (computer) right away.
   Use: NFPDF.attach(button, { doc: element | () => element, name: 'اسم العميل',
                               flatten: ['.trdays'], split: { sel: '.trday', items: 'ol.exl', keep: 'summary' } }) */
(function () {
  'use strict';
  var W = 794, H = 1123, PADX = 38, PADT = 30, PADB = 20;
  var LANG = function () { return document.documentElement.getAttribute('data-lang') || document.documentElement.lang || 'ar'; };
  var RTL = function () { var L = LANG(); return L !== 'en' && L !== 'bn'; };
  var AR = function (n) { return (LANG() === 'en' || LANG() === 'bn') ? String(n) : String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); };
  var PAGE = function (i, n) { var L = LANG(); return L === 'en' ? 'Page ' + i + ' of ' + n : L === 'bn' ? 'পৃষ্ঠা ' + i + ' / ' + n : L === 'ur' ? 'صفحہ ' + AR(i) + ' از ' + AR(n) : 'صفحة ' + AR(i) + ' من ' + AR(n); };
  var loaded = {};
  function load(src) {
    if (!loaded[src]) loaded[src] = new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = src; s.async = true; s.onload = res;
      s.onerror = function () { delete loaded[src]; rej(new Error('load ' + src)); }; document.head.appendChild(s);
    });
    return loaded[src];
  }
  function wait(p, ms) { return Promise.race([p, new Promise(function (_, rej) { setTimeout(function () { rej(new Error('timeout')); }, ms); })]); }
  function libs() {
    return wait(Promise.all([
      window.html2canvas ? 0 : load('/assets/vendor/pdf/html2canvas.min.js'),
      window.jspdf ? 0 : load('/assets/vendor/pdf/jspdf.umd.min.js')]), 30000);
  }
  function css(doc) {
    if (doc.getElementById('nfpdfcss')) return;
    var st = doc.createElement('style'), SIDE = RTL() ? 'right' : 'left'; st.id = 'nfpdfcss';
    st.textContent =
      '.nfpdf{position:absolute;left:0;top:0;width:' + W + 'px;font-family:"Cairo","Noto Sans Bengali",system-ui,sans-serif;color:#123;z-index:-1}' +
      '.nfpdf *{letter-spacing:normal!important;animation:none!important;transition:none!important}' +
      '.nfpg{width:' + W + 'px;height:' + H + 'px;background:#fff;box-sizing:border-box;padding:' + PADT + 'px ' + PADX + 'px ' + PADB + 'px;display:flex;flex-direction:column;overflow:hidden}' +
      '.nfpb{flex:1 1 auto;min-height:0;overflow:hidden}' +
      '.nfpb>article{border:0!important;padding:0!important;margin:0!important;box-shadow:none!important;background:#fff!important;max-width:none!important;position:static!important}' +
      '.nfpf{flex:0 0 auto}.nfpf .pdf{margin-top:8px}' +
      '.nfpn{text-align:center;font-size:11px;color:#789;margin-top:4px}' +
      '.nfpdf .noprint,.nfpdf .mysaved{display:none!important}.nfpdf .pronly{display:revert!important}.nfpdf header.pdh{display:flex!important;margin-bottom:12px}' +
      '.nfpdf ul{list-style:none!important;padding-left:0!important;padding-right:0!important}.nfpdf ul>li{position:relative;padding-' + SIDE + ':16px!important}' +
      '.nfpdf ul>li::before{content:"";position:absolute;' + SIDE + ':3px;top:.78em;width:6px;height:6px;border-radius:50%;background:#259D4E}' +
      '.nfpdf .pdn{line-height:1.6!important;padding-bottom:2px}' +
      '.nfpdf h1,.nfpdf h2,.nfpdf h3,.nfpdf h4{line-height:1.55!important}.nfpdf .trhead h2{font-size:30px!important;margin:4px 0 14px!important}' +
      '.nfpdf .trday summary .dn,.nfpdf .exrx span{display:block;line-height:1.5!important;padding-top:3px!important;padding-bottom:11px!important}' +
      '.nfpdf details>summary{list-style:none}.nfpdf details>summary::-webkit-details-marker{display:none}' +
      '.nfpdf .pday,.nfpdf .exr{break-inside:avoid}' +
      '.nfpdf .nfcont>summary b::after{content:" ' + ({ en: '(continued)', ur: '(جاری)' }[LANG()] || '(تكملة)') + '";font-weight:600;font-size:.85em;color:#789}';
    doc.head.appendChild(st);
  }
  // text that html2canvas draws wrongly in Arabic
  function fixText(root) {
    var tw = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT), n, list = [];
    while ((n = tw.nextNode())) list.push(n);
    list.forEach(function (t) {
      var v = t.nodeValue;
      if (v.indexOf('↔') >= 0) v = v.replace(/\s*↔\s*/g, ' ' + ({ en: 'or', ur: 'یا' }[LANG()] || 'أو') + ' ');
      if (!RTL()) { if (v !== t.nodeValue) t.nodeValue = v; return; }
      if (/^\s*[0-9٠-٩][0-9٠-٩.,٫]*\s*[٪%]\s*$/.test(v)) v = v.replace(/^(\s*)([0-9٠-٩][0-9٠-٩.,٫]*)\s*([٪%])(\s*)$/, '$1$3$2$4');
      else v = v.replace(/(^|[\s(])([0-9٠-٩][0-9٠-٩.,٫]*)([٪%])(?=[\s).,،:]|$)/g, '$1$3$2');
      if (v !== t.nodeValue) t.nodeValue = v;
    });
  }
  // The pages are laid out inside a hidden 1100px-wide frame with the site's stylesheets, so the PDF looks the
  // same (desktop layout, A4 width) whether it is made on a phone or on a computer.
  function frame() {
    return new Promise(function (res) {
      var f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
      f.style.cssText = 'position:fixed;left:-12000px;top:0;width:1100px;height:1200px;border:0;pointer-events:none';
      document.body.appendChild(f);
      var d = f.contentDocument, R = document.documentElement;
      d.open(); d.write('<!DOCTYPE html><html lang="' + (R.lang || 'ar') + '" dir="' + (R.dir || 'rtl') + '"><head><meta charset="utf-8"><base href="' + location.origin + '/"></head><body style="margin:0;background:#fff"></body></html>'); d.close();
      var ps = [].slice.call(document.querySelectorAll('link[rel=stylesheet],style')).map(function (l) {
        var c = d.importNode(l, true); d.head.appendChild(c);
        return c.tagName === 'LINK' ? new Promise(function (r) { c.onload = c.onerror = r; }) : 0;
      });
      wait(Promise.all(ps), 10000).catch(function () {}).then(function () { res(f); });
    });
  }
  function fonts(doc) {
    if (!doc.fonts || !doc.fonts.load) return Promise.resolve();
    var smp = 'النظام الغذائي ٠١٢٣ 0123 NutFit';
    return wait(Promise.all([400, 600, 700, 800, 900].map(function (w) { return doc.fonts.load(w + ' 16px Cairo', smp).catch(function () {}); })), 8000)
      .catch(function () {}).then(function () { return wait(doc.fonts.ready, 4000).catch(function () {}); });
  }
  function imgsReady(root) {
    var ims = [].slice.call(root.querySelectorAll('img'));
    ims.forEach(function (i) { i.loading = 'eager'; i.decoding = 'sync'; });
    return wait(Promise.all(ims.map(function (i) { return i.complete ? 0 : new Promise(function (r) { i.onload = i.onerror = r; }); })), 15000).catch(function () {});
  }

  function paginate(src, opt, doc) {
    var root = doc.createElement('div'); root.className = 'nfpdf'; root.dir = RTL() ? 'rtl' : 'ltr'; doc.body.appendChild(root);
    var c = doc.importNode(src, true);
    [].slice.call(c.querySelectorAll('.noprint,.mysaved,script')).forEach(function (e) { e.remove(); });
    [].slice.call(c.querySelectorAll('details')).forEach(function (d) { d.setAttribute('open', ''); });
    fixText(c);
    var ft = c.querySelector('table.ptbl > tfoot td'), foot = ft ? ft.innerHTML : '';
    // every PDF carries the doctor's name and titles at the bottom, even when the page has no footer of its own
    if (!foot) { var T = function (x) { try { return LANG() !== 'ar' && window.NFI18N && NFI18N.tr ? NFI18N.tr(x) : x; } catch (e) { return x; } };
      foot = '<div class="pdf"><img src="/assets/brand/dr-avatar.webp" alt="" width="40" height="40"><div><b>' + T('د. محمد الصحاف') + '</b><small>' + T('صيدلي BCPS · ماجستير تغذية علاجية') + '</small><small>' + T('مدرب معتمد NASM · معتمد SCOPE') + '</small></div><span dir="ltr"><a href="https://nutfitworld.com">nutfitworld.com</a> · <a href="https://wa.me/966568617682">WhatsApp +966 56 861 7682</a></span></div>'; }
    var bodyTd = c.querySelector('table.ptbl > tbody > tr > td') || c;
    var blocks = [].slice.call(bodyTd.children);
    (opt.flatten || []).forEach(function (sel) {
      var out = []; blocks.forEach(function (b) { if (b.matches(sel)) out.push.apply(out, [].slice.call(b.children)); else out.push(b); }); blocks = out;
    });
    var shellTag = src.tagName.toLowerCase(), shellId = src.id, shellCls = src.className;
    var pages = [], body = null, art = null;
    function newPage() {
      var pg = doc.createElement('div'); pg.className = 'nfpg';
      pg.innerHTML = '<div class="nfpb"></div><div class="nfpf">' + foot + '<div class="nfpn"></div></div>';
      root.appendChild(pg); pages.push(pg); body = pg.firstChild;
      art = doc.createElement(shellTag); if (shellId) art.id = shellId; if (shellCls) art.className = shellCls; body.appendChild(art);
    }
    function over() { return art.scrollHeight > body.clientHeight - 10; } // a little room: text can draw slightly taller in the image than in the layout
    // a title (and its short note) never stays alone at the bottom of a page: it moves with what follows it
    function carry() {
      var keep = [], k = art.lastElementChild;
      while (k && keep.length < 2 && art.children.length - keep.length > 1 && k.matches('h1,h2,h3,h4,.ibt,p.note')) { keep.unshift(k); k = k.previousElementSibling; }
      if (keep.length && !keep[0].matches('h1,h2,h3,h4,.ibt')) keep = keep.slice(1).length && keep[keep.length - 1].matches('h1,h2,h3,h4,.ibt') ? keep.slice(-1) : [];
      keep.forEach(function (e) { art.removeChild(e); }); return keep;
    }
    function put(el) { art.appendChild(el); if (over() && art.children.length > 1) { art.removeChild(el); var kept = carry(); newPage(); kept.forEach(function (e) { art.appendChild(e); }); art.appendChild(el); } }
    newPage();
    var sp = opt.split;
    blocks.forEach(function (b) {
      if (!sp || !b.matches(sp.sel) || !b.querySelector(sp.items)) { put(b); return; }
      var items = [].slice.call(b.querySelector(sp.items).children);
      var shell = function (cont) { var s = b.cloneNode(true); s.querySelector(sp.items).innerHTML = ''; if (cont) s.classList.add('nfcont'); return s; };
      var cur = shell(false); art.appendChild(cur); var list = cur.querySelector(sp.items);
      if (over() && art.children.length > 1) { art.removeChild(cur); newPage(); art.appendChild(cur); }
      items.forEach(function (it) {
        list.appendChild(it);
        if (!over()) return;
        list.removeChild(it);
        if (!list.children.length && art.children.length > 1) { art.removeChild(cur); newPage(); art.appendChild(cur); list.appendChild(it); return; }
        if (!list.children.length) { list.appendChild(it); return; }
        newPage(); cur = shell(true); art.appendChild(cur); list = cur.querySelector(sp.items); list.appendChild(it);
      });
    });
    pages = pages.filter(function (p) { var a = p.querySelector('.nfpb > *'); if (a && !a.children.length) { p.remove(); return false; } return true; });
    pages.forEach(function (p, i) { p.querySelector('.nfpn').textContent = PAGE(i + 1, pages.length); });
    return { root: root, pages: pages };
  }

  function safeName(s) { return String(s || '').trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60); }

  async function build(src, opt, onStep) {
    await libs();
    var f = await frame(), doc = f.contentDocument;
    try {
      css(doc); await fonts(doc);
      var P = paginate(src, opt, doc);
      await imgsReady(P.root);
      var pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
      for (var i = 0; i < P.pages.length; i++) {
        if (onStep) onStep(i + 1, P.pages.length);
        await new Promise(function (r) { setTimeout(r, 20); });
        var cv = await wait(window.html2canvas(P.pages[i], {
          scale: 2, backgroundColor: '#ffffff', logging: false, useCORS: true, imageTimeout: 10000, windowWidth: 1100, windowHeight: 1200,
          ignoreElements: function (el) { return el.parentNode === doc.body && el !== P.root; }
        }), 60000);
        if (i) pdf.addPage();
        pdf.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, 297, undefined, 'FAST'); cv.width = cv.height = 0;
        // links stay clickable in the PDF (exercise videos, the site, WhatsApp)
        try {
          var pr = P.pages[i].getBoundingClientRect(), kx = 210 / pr.width, ky = 297 / pr.height;
          [].forEach.call(P.pages[i].querySelectorAll('a[href]'), function (a) {
            var u = a.href; if (!/^(https?:|mailto:|tel:)/.test(u)) return;
            [].forEach.call(a.getClientRects(), function (r) {
              if (r.width < 2 || r.height < 2 || r.bottom <= pr.top || r.top >= pr.bottom) return;
              pdf.link((r.left - pr.left) * kx, (r.top - pr.top) * ky, r.width * kx, r.height * ky, { url: u });
            });
          });
        } catch (e) {}
      }
      var nm = safeName(typeof opt.name === 'function' ? opt.name() : opt.name);
      return { blob: pdf.output('blob'), fn: 'NutFit-' + (nm || (opt.fallbackName || 'plan')) + '.pdf', pages: P.pages.length };
    } finally { f.remove(); }
  }

  function isPhone() {
    return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  }
  function download(r) {
    var u = URL.createObjectURL(r.blob), a = document.createElement('a');
    a.href = u; a.download = r.fn; a.rel = 'noopener'; document.body.appendChild(a); a.click();
    setTimeout(function () { a.remove(); }, 1000); setTimeout(function () { URL.revokeObjectURL(u); }, 120000);
    return u;
  }

  function attach(btn, opt) {
    if (!btn || btn._nfpdf) return; btn._nfpdf = 1;
    var getDoc = typeof opt.doc === 'function' ? opt.doc : function () { return opt.doc; };
    var label = btn.textContent;
    var msg = document.createElement('p'); msg.className = 'nfpdfmsg note noprint'; msg.setAttribute('role', 'status'); msg.setAttribute('aria-live', 'polite');
    msg.style.cssText = 'margin:8px 0 0;width:100%;text-align:center';
    (btn.parentNode.classList.contains('ibact') ? btn.parentNode : btn).insertAdjacentElement('afterend', msg);
    var ready = null, building = null, busy = false;
    function key() { var d = getDoc(); if (!d) return ''; var cl = d.cloneNode(true); [].slice.call(cl.querySelectorAll('.noprint,.mysaved,button')).forEach(function (e) { e.remove(); }); var t = cl.textContent || '', h = 0; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return t.length + ':' + h; }
    function say(t, link) { msg.textContent = t || ''; if (link) { var a = document.createElement('a'); a.href = link; a.target = '_blank'; a.rel = 'noopener'; a.textContent = ' افتح الـ PDF'; msg.appendChild(a); } }
    function prebuild() {
      var k = key(); if (ready && ready.key === k) return Promise.resolve(ready);
      if (building && building.key === k) return building.p;
      var d = getDoc(); if (!d) return Promise.resolve(null);
      var p = build(d, opt, function (i, n) { if (busy) say('⏳ بنجهز الـ PDF… صفحة ' + AR(i) + ' من ' + AR(n)); })
        .then(function (r) { if (key() !== k) return null; r.key = k; ready = r; if (busy) say(''); return r; })
        .catch(function (e) { console.error(e); if (building && building.key === k) building = null; throw e; });
      building = { key: k, p: p }; return p;
    }
    function deliver(r) {
      if (isPhone() && navigator.canShare && window.File) {
        var f = new File([r.blob], r.fn, { type: 'application/pdf' });
        if (navigator.canShare({ files: [f] })) {
          return navigator.share({ files: [f], title: r.fn.replace(/\.pdf$/, '') }).then(function () { say('✅ تمام! الـ PDF اتبعت أو اتحفظ.'); })
            .catch(function (e) {
              if (e && e.name === 'AbortError') { say(''); return; }
              if (e && e.name === 'NotAllowedError') { say('✅ الـ PDF جاهز، اضغط على الزرار تاني عشان تحفظه.'); return; }
              var u = download(r); say('✅ الـ PDF اتنزّل.', u);
            });
        }
      }
      var u = download(r);
      say('✅ الـ PDF اتنزّل (' + AR(r.pages) + ' صفحات). لو ماظهرش، اضغط:', u);
      return Promise.resolve();
    }
    btn.addEventListener('click', function (ev) {
      ev.preventDefault(); if (busy) return;
      var k = key();
      if (ready && ready.key === k) { busy = true; btn.disabled = true; deliver(ready).then(done, done); return; }
      busy = true; btn.disabled = true; btn.textContent = '⏳ بنجهز الـ PDF…'; say('⏳ بنجهز الـ PDF…');
      prebuild().then(function (r) { if (!r) { say('حصلت مشكلة، جرّب تاني.'); return; } return deliver(r); })
        .catch(function () { say('حصلت مشكلة في عمل الـ PDF. اقفل التطبيقات المفتوحة وجرّب تاني.'); })
        .then(done, done);
    });
    function done() { btn.textContent = label; setTimeout(function () { busy = false; btn.disabled = false; }, 1500); } // short cool-down: a double tap makes one PDF
    // prepare in the background so the first tap is instant (phones only share files straight from a tap)
    setTimeout(function () { var d = getDoc(); if (d) prebuild().catch(function () {}); }, 900);
  }
  window.NFPDF = { attach: attach, build: function (doc, opt) { return build(doc, opt || {}); } };
})();
