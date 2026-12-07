/* account.html — sign in / register / recover / settings (uses window.NFACCT from acct.js) */
(function () {
  'use strict';
  var A = window.NFACCT; var $ = function (i) { return document.getElementById(i); };
  var AD = function (s) { return String(s).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); };
  var EN = function (s) { return String(s || '').replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); }); };
  if (!A) { $('acP').textContent = 'المتصفح ده مش بيسمح بحفظ البيانات (ممكن يكون وضع التصفح الخفي).'; return; }
  var qs = new URLSearchParams(location.search);
  var next = (qs.get('next') || '').replace(/^\/+/, '');
  if (!/^[a-z0-9\-]+(\.html)?(#[\w\-]*)?$/i.test(next)) next = 'today.html';
  $('acGuestBtn').href = next; $('acCont').href = next;

  // phone: country code + local number (leading 0 dropped)
  function phone(id) {
    var cc = $(id + 'c').value, n = EN($(id).value).replace(/\D/g, '');
    if (n.indexOf('00') === 0) return '+' + n.slice(2);
    if (n.indexOf(cc.slice(1)) === 0 && n.length > 9 && cc !== '+1') return '+' + n;
    return cc + n.replace(/^0+/, '');
  }
  function guessCC() {
    var l = (navigator.language || '') + ' ' + (Intl.DateTimeFormat().resolvedOptions().timeZone || '');
    var m = { Riyadh: '+966', Kuwait: '+965', Dubai: '+971', Qatar: '+974', Bahrain: '+973', Muscat: '+968', Amman: '+962', Baghdad: '+964', Casablanca: '+212', Algiers: '+213', Tunis: '+216', Tripoli: '+218', Khartoum: '+249', Beirut: '+961', Damascus: '+963', Gaza: '+970', Hebron: '+970', Aden: '+967', Istanbul: '+90', London: '+44', Berlin: '+49', Paris: '+33' };
    for (var k in m) if (l.indexOf(k) >= 0) return m[k];
    return '+20';
  }
  var PH = { '+20': 'مثلاً 01012345678', '+966': 'مثلاً 0512345678', '+965': 'مثلاً 51234567', '+971': 'مثلاً 0501234567', '+974': 'مثلاً 33123456', '+973': 'مثلاً 36001234', '+968': 'مثلاً 92123456', '+962': 'مثلاً 0791234567' };
  ['lgP', 'rgP', 'rcP'].forEach(function (id) { var s = $(id + 'c'); s.value = guessCC(); var f = function () { $(id).placeholder = PH[s.value] || 'رقم الموبايل'; }; s.addEventListener('change', f); f(); });
  document.querySelectorAll('.acshow').forEach(function (b) { b.addEventListener('click', function () { var i = $(b.dataset.for); i.type = i.type === 'password' ? 'text' : 'password'; b.setAttribute('aria-pressed', i.type === 'text'); }); });

  function err(form, msg) { var e = form.querySelector('.acerr'); e.textContent = msg || ''; }
  function busy(form, on) { var b = form.querySelector('button[type=submit]'); if (b) { b.disabled = on; b.classList.toggle('loading', on); } }
  function show(t) {
    ['acLogin', 'acReg', 'acRec'].forEach(function (id) { $(id).hidden = $(id).dataset.t !== t; });
    document.querySelectorAll('.actabs [data-t]').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.t === t); });
    document.querySelector('.actabs').hidden = t === 'rec';
  }
  document.querySelectorAll('.actabs [data-t]').forEach(function (b) { b.addEventListener('click', function () { show(b.dataset.t); }); });
  $('acForgotBtn').addEventListener('click', function () { $('rcP').value = $('lgP').value; $('rcPc').value = $('lgPc').value; show('rec'); });
  document.querySelector('[data-back]').addEventListener('click', function () { show('login'); });
  if (qs.get('t') === 'reg') show('reg');

  function call(form, path, body) {
    err(form, ''); busy(form, true);
    return A.call(path, body).then(function (j) { busy(form, false); if (!j.ok) { err(form, j.msg || (j._status === 403 ? 'افتح الصفحة من الموقع نفسه وجرّب تاني.' : 'حصلت مشكلة، جرّب تاني.')); return null; } return j; })
      .catch(function () { busy(form, false); err(form, 'مفيش اتصال بالإنترنت. جرّب تاني.'); return null; });
  }
  function needPhone(form, p) { if (!/^\+[1-9]\d{7,14}$/.test(p)) { err(form, 'رقم الموبايل مش مظبوط. اختار الدولة واكتب الرقم.'); return false; } return true; }
  function needPw(form, v) { if (!v || v.length < 6) { err(form, 'الباسورد لازم يكون ٦ حروف أو أرقام على الأقل.'); return false; } return true; }

  $('acLogin').addEventListener('submit', function (e) {
    e.preventDefault(); var f = this, p = phone('lgP'), w = $('lgW').value;
    if (!needPhone(f, p) || !w) { if (!w) err(f, 'اكتب الباسورد.'); return; }
    call(f, 'login', { phone: p, pw: w }).then(function (j) { if (!j) return; A.afterSignIn(j.user).then(function () { if (j.user.temp) { render(); $('acPwBox').open = true; $('pwO').value = w; $('pwN').focus(); } else location.href = next; }); });
  });
  $('acReg').addEventListener('submit', function (e) {
    e.preventDefault(); var f = this, p = phone('rgP'), w = $('rgW').value, n = $('rgN').value.trim();
    if (!n) { err(f, 'اكتب اسمك.'); return; }
    if (!needPhone(f, p) || !needPw(f, w)) return;
    call(f, 'register', { name: n, phone: p, pw: w, share: $('rgS').checked }).then(function (j) { if (!j) return; A.afterSignIn(j.user).then(function () { done(j.recovery); }); });
  });
  $('acRec').addEventListener('submit', function (e) {
    e.preventDefault(); var f = this, p = phone('rcP'), c = $('rcC').value, w = $('rcW').value;
    if (!needPhone(f, p)) return; if (c.replace(/[^a-z0-9]/gi, '').length !== 10) { err(f, 'الكود ١٠ حروف وأرقام، زي: ABCDE-23456'); return; } if (!needPw(f, w)) return;
    call(f, 'recover', { phone: p, code: c, pw: w }).then(function (j) { if (!j) return; A.afterSignIn(j.user).then(function () { done(j.recovery, true); }); });
  });
  $('acWa').addEventListener('click', function () { var p = phone('rcP'); this.dataset.wa = this.dataset.wa.replace(/: .*$/, ': ') + (p.length > 6 ? p : ''); });

  function done(code, again) {
    $('acGuest').hidden = true; $('acUser').hidden = true; $('acDone').hidden = false;
    $('acH').textContent = again ? 'اتغيّر الباسورد ✅' : 'أهلًا بيك 👋';
    $('acP').textContent = again ? 'ده كود استرجاع جديد، القديم مبقاش شغال.' : 'حسابك اتعمل وبياناتك اتنقلت فيه.';
    $('acDone').querySelector('h3').textContent = again ? '✅ اتغيّر الباسورد' : '✅ حسابك اتعمل';
    $('acCode').textContent = code; window.scrollTo(0, 0);
  }
  $('acCopy').addEventListener('click', function () { var b = this; (navigator.clipboard ? navigator.clipboard.writeText($('acCode').textContent) : Promise.reject()).then(function () { b.textContent = '✅ اتنسخ'; }).catch(function () { b.textContent = 'انسخه يدوي'; }); });
  $('acSaved').addEventListener('change', function () { $('acCont').setAttribute('aria-disabled', !this.checked); });
  $('acCont').addEventListener('click', function (e) { if (!$('acSaved').checked) { e.preventDefault(); $('acSaved').parentNode.classList.add('shake'); setTimeout(function () { $('acSaved').parentNode.classList.remove('shake'); }, 600); } });

  // ---------- signed in ----------
  function when(t) { if (!t) return 'لسه'; var s = Math.round((Date.now() - t) / 1000); if (s < 60) return 'من ثواني'; if (s < 3600) return 'من ' + AD(Math.round(s / 60)) + ' دقيقة'; if (s < 86400) return 'من ' + AD(Math.round(s / 3600)) + ' ساعة'; return new Date(t).toLocaleDateString('ar-EG'); }
  function render() {
    var u = A.user();
    $('acGuest').hidden = !!u; $('acUser').hidden = !u; $('acDone').hidden = true;
    if (!u) { $('acH').textContent = 'احفظ بياناتك في حسابك'; return; }
    $('acH').textContent = 'أهلًا ' + ((u.name || '').split(' ')[0] || 'بيك') + ' 👋';
    $('acP').textContent = 'بياناتك بتتحفظ في حسابك تلقائيًا، وتقدر تفتحها من أي جهاز برقمك والباسورد.';
    $('acName').textContent = u.name || 'بدون اسم'; $('acPhone').textContent = u.phone; $('acAv').textContent = (u.name || '👤').trim().charAt(0);
    $('acShare').checked = !!u.share; $('nmN').value = u.name || '';
    $('acTemp').hidden = !u.temp; if (u.temp) $('acPwBox').open = true;
    $('acSync').textContent = '☁️ آخر حفظ في حسابك: ' + when(A.lastSync());
  }
  document.addEventListener('nf:acct', render);
  $('acShare').addEventListener('change', function () {
    var c = this, v = c.checked; c.disabled = true;
    A.call('settings', { share: v }).then(function (j) { c.disabled = false; if (j.ok) A.setUser(j.user); else { c.checked = !v; alert(j.msg || 'حصلت مشكلة'); } }).catch(function () { c.disabled = false; c.checked = !v; });
  });
  $('acSyncNow').addEventListener('click', function () { var b = this; b.disabled = true; b.textContent = '⏳ بيتحدّث…'; A.syncNow().then(function () { b.disabled = false; b.textContent = '✅ اتحدّث'; render(); setTimeout(function () { b.textContent = '🔄 حدّث دلوقتي'; }, 2500); }).catch(function () { b.disabled = false; b.textContent = '🔄 حدّث دلوقتي'; }); });
  $('acPw').addEventListener('submit', function (e) {
    e.preventDefault(); var f = this; if (!needPw(f, $('pwN').value)) return;
    call(f, 'password', { old: $('pwO').value, pw: $('pwN').value }).then(function (j) { if (!j) return; var u = A.user(); u.temp = false; A.setUser(u); f.reset(); $('acPwBox').open = false; done(j.recovery, true); });
  });
  $('acNm').addEventListener('submit', function (e) { e.preventDefault(); var f = this, n = $('nmN').value.trim(); if (!n) { err(f, 'اكتب الاسم.'); return; } call(f, 'settings', { name: n }).then(function (j) { if (j) { A.setUser(j.user); f.closest('details').open = false; } }); });
  $('acOut').addEventListener('click', function () { var b = this; b.disabled = true; A.signOut($('acWipe').checked).then(function () { b.disabled = false; render(); window.scrollTo(0, 0); }); });
  $('acDel').addEventListener('submit', function (e) {
    e.preventDefault(); var f = this; if (!confirm('متأكد؟ الحساب وكل بياناته هيتمسحوا نهائيًا.')) return;
    call(f, 'delete', { pw: $('dlW').value }).then(function (j) { if (!j) return; A.signOut(false).then(function () { render(); window.scrollTo(0, 0); }); });
  });
  render();
  if (A.user()) A.call('me').then(function (j) { if (j && j._status === 200 && j.user === null) { A.signOut(false).then(render); } else if (j && j.user) { A.setUser(j.user); } }).catch(function () {});
})();
