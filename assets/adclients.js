/* admin.html — registered clients (only those who agreed show their data) */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); };
  var K = function () { try { return sessionStorage.getItem('nf_adm') || localStorage.getItem('nf_adm') || ''; } catch (e) { return ''; } };
  var H = function () { return { authorization: 'Bearer ' + K(), 'content-type': 'application/json' }; };
  var AD = function (s) { return String(s == null ? '' : s).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); };
  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var dt = function (t) { return t ? new Date(t).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'; };
  var ago = function (t) { if (!t) return '—'; var d = Math.floor((Date.now() - t) / 864e5); return d <= 0 ? 'النهاردة' : d === 1 ? 'امبارح' : 'من ' + AD(d) + ' يوم'; };
  var pj = function (s) { try { return JSON.parse(s); } catch (e) { return null; } };
  var wa = function (p) { return 'https://wa.me/' + String(p).replace(/\D/g, ''); };
  var all = [];
  function load() {
    if (!K() || $('adbody').hidden) return;
    fetch('/api/admin/clients', { headers: H(), cache: 'no-store' }).then(function (r) { return r.json().then(function (j) { j._s = r.status; return j; }); }).then(function (j) {
      if (j._s !== 200) { $('adcList').innerHTML = '<p class="note">مش قادر أجيب العملاء دلوقتي.</p>'; return; }
      all = j.clients || []; $('adcN').textContent = '· ' + AD(j.total) + ' حساب، ' + AD(j.shared || 0) + ' موافقين على المتابعة'; list();
    }).catch(function () { $('adcList').innerHTML = '<p class="note">مشكلة في الاتصال.</p>'; });
  }
  function list() {
    var q = ($('adcQ').value || '').trim().replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); });
    var L = all.filter(function (c) { return !q || (c.name || '').indexOf(q) >= 0 || c.phone.indexOf(q.replace(/^0+/, '')) >= 0; });
    if (!L.length) { $('adcList').innerHTML = '<p class="note">' + (all.length ? 'مفيش نتيجة.' : 'لسه مفيش عملاء سجّلوا.') + '</p>'; return; }
    $('adcList').innerHTML = L.map(function (c) {
      var s = c.sum || {}, chips = [];
      if (s.weight) chips.push('⚖️ ' + AD(s.weight) + ' كجم' + (s.w0 && s.w0 !== s.weight ? ' (بدأ ' + AD(s.w0) + ')' : ''));
      if (s.inbody) chips.push('📊 InBody ×' + AD(s.inbody)); if (s.lift) chips.push('🏋️ ' + AD(s.lift) + ' تمرينة'); if (s.reps) chips.push('📷 ' + AD(s.reps)); if (s.diary) chips.push('🍽 ' + AD(s.diary) + ' يوم');
      return '<div class="adcrow"><div class="adcmain"><b>' + E(c.name || 'بدون اسم') + '</b> ' + (c.share ? '<span class="adcok">✓ موافق</span>' : '<span class="adcno">مش موافق</span>') +
        '<small dir="ltr">' + E(c.phone) + '</small><small>سجّل ' + dt(c.created) + ' · آخر نشاط ' + ago(c.last) + '</small>' + (chips.length ? '<span class="adcchips">' + chips.join(' ') + '</span>' : '') + '</div>' +
        '<div class="adcact">' + (c.share ? '<button class="btn ghost" data-v="' + c.id + '">البيانات</button>' : '') + '<a class="btn ghost" href="' + wa(c.phone) + '" target="_blank" rel="noopener">واتساب</a><button class="btn ghost" data-temp="' + c.id + '">باسورد مؤقت</button><button class="btn ghost adcdel" data-del="' + c.id + '" data-n="' + E(c.name || c.phone) + '">🗑</button></div></div>';
    }).join('');
  }
  function view(id) {
    var v = $('adcView'); v.hidden = false; v.innerHTML = '<p class="note">بيحمّل…</p>'; v.scrollIntoView({ behavior: 'smooth', block: 'start' });
    fetch('/api/admin/clients?id=' + id, { headers: H(), cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.data) { v.innerHTML = '<p class="note">العميل ده مش موافق يشارك بياناته.</p>'; return; }
      var d = j.data, out = ['<div class="adctop"><h4>' + E(j.user.name || 'عميل') + ' <small dir="ltr">' + E(j.user.phone) + '</small></h4><button class="btn ghost" id="adcClose">إغلاق ✕</button></div>'];
      var w = pj(d.nf_wlog); if (Array.isArray(w) && w.length) out.push('<h5>⚖️ الوزن (' + AD(w.length) + ' قياس)</h5><table class="adct"><tr><th>التاريخ</th><th>الوزن</th></tr>' + w.slice(-12).reverse().map(function (x) { return '<tr><td>' + AD(x.d) + '</td><td>' + AD(x.w) + ' كجم</td></tr>'; }).join('') + '</table>');
      var ib = pj(d.nf_ibhist); if (Array.isArray(ib) && ib.length) out.push('<h5>📊 InBody (' + AD(ib.length) + ')</h5><table class="adct"><tr><th>التاريخ</th><th>الوزن</th><th>الدهون٪</th><th>العضل</th></tr>' + ib.slice().sort(function (a, b) { return a.d < b.d ? 1 : -1; }).slice(0, 10).map(function (x) { return '<tr><td>' + AD(x.d) + '</td><td>' + AD(x.w || '—') + '</td><td>' + AD(x.pbf || '—') + '</td><td>' + AD(x.smm || '—') + '</td></tr>'; }).join('') + '</table>');
      var tg = pj(d.nf_targets); if (tg && (tg.kcal || tg.p)) out.push('<h5>🎯 الأهداف</h5><p>' + (tg.kcal ? AD(tg.kcal) + ' سعر' : '') + (tg.p ? ' · بروتين ' + AD(tg.p) + ' جم' : '') + '</p>');
      var li = pj(d.nf_lift); if (li && Array.isArray(li.sessions) && li.sessions.length) out.push('<h5>🏋️ سجل الحديد (' + AD(li.sessions.length) + ' تمرينة)</h5><ul class="adcul">' + li.sessions.slice(-6).reverse().map(function (s) { return '<li>' + dt(s.t) + ' — ' + AD((s.ex || []).length) + ' تمارين: ' + E((s.ex || []).map(function (e) { return e.n || e.name || e.k || ''; }).filter(Boolean).slice(0, 4).join('، ')) + '</li>'; }).join('') + '</ul>');
      var rp = pj(d.nf_reps_log); if (Array.isArray(rp) && rp.length) out.push('<h5>📷 عدّاد الكاميرا (' + AD(rp.length) + ')</h5><ul class="adcul">' + rp.slice(-6).reverse().map(function (s) { return '<li>' + dt(s.t) + ' — ' + E(s.type || '') + ': ' + AD(s.n || 0) + ' عدة' + (s.score != null ? ' · تقييم ' + AD(s.score) : '') + '</li>'; }).join('') + '</ul>');
      var di = pj(d.nf_diary); if (di && typeof di === 'object') { var ks = Object.keys(di).sort().reverse(); if (ks.length) out.push('<h5>🍽 يوميات الأكل (' + AD(ks.length) + ' يوم)</h5><p>آخر يوم مسجّل: ' + AD(ks[0]) + '</p>'); }
      var md = pj(d.nf_meds); if (Array.isArray(md) && md.length) out.push('<h5>💊 تذكيرات الأدوية</h5><p>' + E(md.map(function (m) { return m.n; }).join('، ')) + '</p>');
      out.push('<p class="note">آخر حفظ: ' + dt(j.updated) + '</p>');
      v.innerHTML = out.join(''); $('adcClose').onclick = function () { v.hidden = true; };
    }).catch(function () { v.innerHTML = '<p class="note">مشكلة في الاتصال.</p>'; });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-v],[data-temp],[data-del]'); if (!b || !$('adcList').contains(b)) return;
    if (b.dataset.v) return view(b.dataset.v);
    if (b.dataset.del) {
      if (!confirm('هيتمسح حساب «' + b.dataset.n + '» وكل بياناته نهائيًا، ومش هينفع ترجّعه. متأكد؟')) return;
      return fetch('/api/admin/clients', { method: 'POST', headers: H(), body: JSON.stringify({ id: +b.dataset.del, action: 'delete' }) }).then(function (r) { return r.json(); }).then(function (j) { if (j.ok) { $('adcView').hidden = true; load(); } else alert('حصلت مشكلة'); });
    }
    if (!confirm('هيتعمل باسورد مؤقت للعميل ده، والباسورد القديم هيبطل. تكمّل؟')) return;
    fetch('/api/admin/clients', { method: 'POST', headers: H(), body: JSON.stringify({ id: +b.dataset.temp, action: 'temp' }) }).then(function (r) { return r.json(); }).then(function (j) {
      if (j.temp) prompt('الباسورد المؤقت (ابعته للعميل، وهيطلب منه يغيّره أول ما يدخل):', AD(j.temp) + '  /  ' + j.temp); else alert('حصلت مشكلة');
    });
  });
  $('adcQ').addEventListener('input', list);
  var tries = 0; (function wait() { if (!$('adbody').hidden && K()) load(); else if (tries++ < 120) setTimeout(wait, 500); })();
  var ref = $('adref'); if (ref) ref.addEventListener('click', load);
})();
