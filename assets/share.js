/* NutFit «شارك نتيجتك»: turns a result into a ready story picture (1080×1920) with the logo, the result and the site link,
   then opens the phone's share sheet (WhatsApp, Instagram story, Snapchat…) or downloads the picture.
   NFShare.attach(button, () => ({ kicker, title, big, bigLabel, stats: [[label, value]], tip, cta, path })) */
(function () {
  'use strict';
  function load(src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function tr(t) { try { return window.NFI18N && NFI18N.tr ? NFI18N.tr(t) : t; } catch (e) { return t; } }
  function lang() { return (document.documentElement.lang || 'ar').slice(0, 2); }
  function card(d) {
    var rtl = document.documentElement.dir === 'rtl';
    var el = document.createElement('div');
    el.className = 'nfsh';
    el.setAttribute('dir', rtl ? 'rtl' : 'ltr');
    el.innerHTML =
      '<div class="nfsh-top"><img src="/assets/brand/logo-h.webp" alt="" height="96"><span>' + esc(tr('دكتورك في جيبك')) + '</span></div>' +
      '<div class="nfsh-main">' +
        (d.kicker ? '<p class="nfsh-k">' + esc(d.kicker) + '</p>' : '') +
        '<h2>' + esc(d.title) + '</h2>' +
        (d.big ? '<div class="nfsh-big"><b>' + esc(d.big) + '</b><small>' + esc(d.bigLabel || '') + '</small></div>' : '') +
        (d.stats && d.stats.length ? '<div class="nfsh-st">' + d.stats.map(function (s) { return '<div><small>' + esc(s[0]) + '</small><b>' + esc(s[1]) + '</b></div>'; }).join('') + '</div>' : '') +
        (d.tip ? '<p class="nfsh-tip">' + esc(d.tip) + '</p>' : '') +
      '</div>' +
      '<div class="nfsh-cta"><b>' + esc(d.cta || tr('اعمل خطتك ببلاش')) + '</b><span dir="ltr">nutfitworld.com' + esc(d.showPath != null ? d.showPath : (d.path || '')) + '</span></div>' +
      '<div class="nfsh-dr"><img src="/assets/brand/dr-avatar.webp" alt="" width="120" height="120"><div><b>' + esc(tr('د. محمد الصحاف')) + '</b><small>' + esc(tr('صيدلي BCPS · ماجستير تغذية علاجية')) + '</small><small>' + esc(tr('مدرب معتمد NASM · معتمد SCOPE')) + '</small></div></div>';
    return el;
  }
  function ready(el) {
    var imgs = [].slice.call(el.querySelectorAll('img'));
    return Promise.all(imgs.map(function (i) { return i.complete && i.naturalWidth ? 0 : new Promise(function (ok) { i.onload = i.onerror = ok; setTimeout(ok, 4000); }); }))
      .then(function () { return document.fonts && document.fonts.ready; });
  }
  async function make(get, btn) {
    var d = get(); if (!d) return;
    var label = btn.innerHTML; btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.textContent = tr('بنجهز الصورة…');
    var host = document.createElement('div'); host.className = 'nfsh-host'; host.setAttribute('aria-hidden', 'true');
    var el = card(d); host.appendChild(el); document.body.appendChild(host);
    try {
      if (!window.html2canvas) await load('/assets/vendor/pdf/html2canvas.min.js');
      await ready(el);
      var cv = await html2canvas(el, { scale: 1, width: 1080, height: 1920, backgroundColor: '#0b2a1c', useCORS: true, logging: false });
      var blob = await new Promise(function (ok) { cv.toBlob(ok, 'image/png'); });
      var name = 'NutFit-' + (d.file || 'result') + '.png';
      var file = new File([blob], name, { type: 'image/png' });
      var text = tr(d.shareText || d.title) + '\nhttps://nutfitworld.com' + (d.path || '') + (lang() !== 'ar' ? (/\?/.test(d.path || '') ? '&' : '?') + 'lang=' + lang() : '');
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], text: text }); } catch (e) { if (e && e.name !== 'AbortError') throw e; }
      } else {
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
        if (window.NF && NF.toast) NF.toast(tr('الصورة اتحفظت. انزلها ستوري أو ابعتها لصحابك'));
      }
    } catch (e) {
      try { console.warn('NFShare', e); } catch (_) {}
      try { if (navigator.share) await navigator.share({ text: (d.shareText || d.title) + '\nhttps://nutfitworld.com' + (d.path || '') }); } catch (e2) {}
    } finally {
      host.remove(); btn.disabled = false; btn.removeAttribute('aria-busy'); btn.innerHTML = label;
    }
  }
  window.NFShare = {
    run: function (btn, get) { make(get, btn); },
    attach: function (btn, get) { if (!btn || btn._nfsh) return; btn._nfsh = 1; btn.addEventListener('click', function () { make(get, btn); }); }
  };
  // home calculator: share your daily calories
  function homeCalc() {
    var k = document.getElementById('kcal'), res = k && k.closest('.res'); if (!res || document.getElementById('kshare')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn share'; b.id = 'kshare'; b.textContent = '📤 شارك نتيجتك';
    var w = document.createElement('div'); w.className = 'kshare'; w.appendChild(b);
    var tiles = res.querySelector('.tiles'); (tiles || res).insertAdjacentElement(tiles ? 'afterend' : 'beforeend', w);
    var T = function (id) { var e = document.getElementById(id); return e ? e.textContent.trim() : ''; };
    var G = function (id) { var v = T(id).replace(/\s*g$/i, ''); var ar = /^(ar|ur)/.test(lang()); if (ar) v = v.replace(/\d/g, function (x) { return '٠١٢٣٤٥٦٧٨٩'[x]; }); return v + ' ' + tr('جم'); };
    window.NFShare.attach(b, function () {
      return { kicker: T('goalTxt'), title: tr('احتياجي اليومي من السعرات'), file: 'calories', path: '/#calc', big: T('kcal'), bigLabel: tr('سعرة في اليوم'),
        stats: [[tr('بروتين'), G('gp')], [tr('كربوهيدرات'), G('gc')], [tr('دهون'), G('gf')]],
        tip: tr('مية في اليوم') + ': ' + T('water') + ' ' + tr('لتر'), cta: tr('احسب احتياجك ببلاش'), shareText: tr('عرفت احتياجي اليومي من السعرات والبروتين من NutFit 🔥 احسب احتياجك ببلاش:') };
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', homeCalc); else homeCalc();

})();
