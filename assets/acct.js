/* NutFit accounts — client side.
   - Tracks changes to the visitor's saved data (localStorage keys nf* / nut-*) with timestamps.
   - When signed in: pulls the account copy on each page load, merges it (newest wins per key; lists are combined the first time),
     and pushes local changes a few seconds after they happen. Guests keep everything on the device as before.
   - Updates the account button in the menu and offers a small "save your data" card to guests who have data. */
(function () {
  'use strict';
  var LS; try { LS = window.localStorage; LS.setItem('nf__probe', '1'); LS.removeItem('nf__probe'); } catch (e) { return; }
  var P = location.pathname.split('/').pop() || 'index.html';
  if (/^(admin|clinic)(\.html)?$/.test(P)) return;
  var META = 'nf__meta', ACCT = 'nf__acct';
  var SKIP = /^nf_(clinic|adm|t_first|t_day|sp|gate)$/;
  var syncable = function (k) { return typeof k === 'string' && /^(nf|nut-)/.test(k) && k.indexOf('nf__') !== 0 && !SKIP.test(k) && k.length <= 42; };
  var proto = Storage.prototype, oSet = proto.setItem, oRem = proto.removeItem, oGet = proto.getItem;
  var rd = function (k) { try { return JSON.parse(oGet.call(LS, k)); } catch (e) { return null; } };
  var wr = function (k, v) { try { oSet.call(LS, k, JSON.stringify(v)); } catch (e) {} };
  var meta = rd(META) || { ts: {}, dirty: {}, del: {} };
  meta.ts = meta.ts || {}; meta.dirty = meta.dirty || {}; meta.del = meta.del || {};
  var saveMeta = function () { wr(META, meta); };
  var acct = function () { return rd(ACCT); };
  var applying = false, timer = 0;

  function mark(k, removed) {
    if (applying || !syncable(k)) return;
    var t = Date.now(); meta.ts[k] = t;
    if (removed) { meta.del[k] = t; delete meta.dirty[k]; } else { meta.dirty[k] = t; delete meta.del[k]; }
    saveMeta(); if (acct()) schedule(3000);
  }
  proto.setItem = function (k, v) { var r = oSet.apply(this, arguments); if (this === LS) mark(String(k), false); return r; };
  proto.removeItem = function (k) { var had = this === LS && oGet.call(LS, k) !== null; var r = oRem.apply(this, arguments); if (had) mark(String(k), true); return r; };

  function api(path, body, keep) {
    var o = { method: body ? 'POST' : 'GET', headers: body ? { 'content-type': 'application/json' } : {}, credentials: 'same-origin', cache: 'no-store' };
    if (body) o.body = JSON.stringify(body); if (keep) o.keepalive = true;
    return fetch(path, o).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j._status = r.status; return j; }); });
  }
  function schedule(ms) { clearTimeout(timer); timer = setTimeout(push, ms); }
  var pushing = false;
  function push(keep) {
    if (pushing || !acct()) return Promise.resolve();
    var ch = {}, del = {}, n = 0, size = 0;
    Object.keys(meta.dirty).forEach(function (k) { var v = oGet.call(LS, k); if (v === null) return; if (v.length > 400000) return; ch[k] = [v, meta.ts[k] || Date.now()]; n++; size += v.length; });
    Object.keys(meta.del).forEach(function (k) { del[k] = meta.del[k]; n++; });
    if (!n) return Promise.resolve();
    pushing = true; var sent = JSON.parse(JSON.stringify({ d: meta.dirty, x: meta.del }));
    return api('/api/sync', { changes: ch, del: del }, keep && size < 60000).then(function (j) {
      pushing = false;
      if (j._status === 401) { signedOut(); return; }
      if (j.error) return;
      Object.keys(sent.d).forEach(function (k) { if (meta.dirty[k] === sent.d[k]) delete meta.dirty[k]; });
      Object.keys(sent.x).forEach(function (k) { if (meta.del[k] === sent.x[k]) delete meta.del[k]; });
      meta.last = Date.now(); saveMeta(); emit();
    }).catch(function () { pushing = false; });
  }
  addEventListener('pagehide', function () { if (acct() && Object.keys(meta.dirty).length + Object.keys(meta.del).length) push(true); });
  addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && acct()) push(true); });

  // combine two list values the first time a device joins an account (so nothing from either side is lost)
  function combine(a, b) {
    var A, B; try { A = JSON.parse(a); B = JSON.parse(b); } catch (e) { return null; }
    if (Array.isArray(A) && Array.isArray(B)) { var seen = {}, out = []; A.concat(B).forEach(function (x) { var s = JSON.stringify(x); if (!seen[s]) { seen[s] = 1; out.push(x); } }); return JSON.stringify(out); }
    if (A && B && typeof A === 'object' && typeof B === 'object' && !Array.isArray(A) && !Array.isArray(B)) {
      var o = {}, k; for (k in A) o[k] = A[k];
      for (k in B) { if (Array.isArray(o[k]) && Array.isArray(B[k])) { var s2 = {}, m = []; o[k].concat(B[k]).forEach(function (x) { var s = JSON.stringify(x); if (!s2[s]) { s2[s] = 1; m.push(x); } }); o[k] = m; } else if (!(k in o)) o[k] = B[k]; }
      return JSON.stringify(o);
    }
    return null;
  }
  function pull(first) {
    return api('/api/sync').then(function (j) {
      if (j._status === 401) { signedOut(); return false; }
      if (j.error || !j.data) return false;
      var changed = false; applying = true;
      try {
        Object.keys(j.data).forEach(function (k) {
          if (!syncable(k)) return;
          var sv = j.data[k], st = j.ts[k] || 0, lv = oGet.call(LS, k), lt = meta.ts[k] || 0;
          if (lv === sv) { if (!meta.dirty[k]) meta.ts[k] = Math.max(lt, st); return; }
          if (first && lv !== null) { var c = combine(sv, lv); if (c !== null) { oSet.call(LS, k, c); meta.ts[k] = Date.now(); meta.dirty[k] = meta.ts[k]; changed = true; return; } }
          if (st >= lt || (!meta.dirty[k] && !first)) { oSet.call(LS, k, sv); meta.ts[k] = st; delete meta.dirty[k]; changed = true; }
        });
        Object.keys(j.ts || {}).forEach(function (k) {
          if (!syncable(k) || k in j.data) return;
          if (oGet.call(LS, k) !== null && j.ts[k] >= (meta.ts[k] || 0) && !meta.dirty[k]) { oRem.call(LS, k); meta.ts[k] = j.ts[k]; changed = true; }
        });
        if (first) { for (var i = 0; i < LS.length; i++) { var k = LS.key(i); if (syncable(k) && !(k in j.data) && oGet.call(LS, k) !== null) { meta.ts[k] = meta.ts[k] || Date.now(); meta.dirty[k] = meta.ts[k]; } } }
      } finally { applying = false; }
      meta.last = Date.now(); meta.joined = 1; saveMeta();
      return changed;
    });
  }
  function signedOut() { try { oRem.call(LS, ACCT); } catch (e) {} emit(); }
  function emit() { try { document.dispatchEvent(new CustomEvent('nf:acct', { detail: acct() })); } catch (e) {} paint(); }

  // ---------- public API (used by account.html) ----------
  var NFA = window.NFACCT = {
    user: acct,
    lastSync: function () { return meta.last || 0; },
    call: function (path, body) { return api('/api/auth/' + path, body || {}); },
    afterSignIn: function (user) {
      wr(ACCT, user);
      var first = !meta.joined;
      return pull(first).then(function () { return push(); }).then(function () { emit(); return true; });
    },
    signOut: function (wipe) {
      return push().catch(function () {}).then(function () { return api('/api/auth/logout', {}); }).then(function () {
        if (wipe) { applying = true; var ks = []; for (var i = 0; i < LS.length; i++) { var k = LS.key(i); if (syncable(k)) ks.push(k); } ks.forEach(function (k) { oRem.call(LS, k); }); applying = false; meta = { ts: {}, dirty: {}, del: {} }; }
        else { meta.joined = 0; }
        saveMeta(); signedOut();
      });
    },
    syncNow: function () { return pull(false).then(function () { return push(); }); },
    setUser: function (u) { wr(ACCT, u); emit(); }
  };

  // ---------- menu button ----------
  function first(n) { return String(n || '').trim().split(/\s+/)[0] || ''; }
  function paint() {
    var u = acct(), els = document.querySelectorAll('.nfacct');
    for (var i = 0; i < els.length; i++) {
      var s = els[i].querySelector('span');
      if (s) s.textContent = u ? (first(u.name) || 'حسابي') : 'دخول';
      els[i].classList.toggle('in', !!u);
      els[i].setAttribute('aria-label', u ? 'حسابي' : 'تسجيل الدخول أو حساب جديد');
    }
  }
  document.addEventListener('DOMContentLoaded', paint);

  // ---------- on load: refresh from the account ----------
  if (acct()) {
    pull(!meta.joined).then(function (changed) {
      emit(); push();
      if (changed && P !== 'account.html') {
        var g = 0; try { g = +sessionStorage.getItem('nf__rl') || 0; } catch (e) {}
        if (Date.now() - g > 30000) { try { sessionStorage.setItem('nf__rl', String(Date.now())); } catch (e) {} location.reload(); }
      }
    }).catch(function () {});
  }

  // ---------- gentle "save your data" card for guests ----------
  var DATA_PAGES = /^(today|lift|diary|inbody|reps|steps|labs|progress|plate|hiit|kids|gain|training)(\.html)?$/;
  function hasData() { for (var i = 0; i < LS.length; i++) { var k = LS.key(i); if (syncable(k) && !/^nf_(rem_|recent|ai_ctx|walk_t)/.test(k) && k !== 'nut-calc') return true; } return false; }
  function offer() {
    if (acct() || !DATA_PAGES.test(P) || !hasData()) return;
    var until = +(oGet.call(LS, 'nf__offer') || 0); if (Date.now() < until) return;
    if (document.querySelector('.nfrem, dialog[open], .nfsave')) { setTimeout(offer, 20000); return; }
    var el = document.createElement('div'); el.className = 'nfsave'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'احفظ بياناتك');
    el.innerHTML = '<button class="x" type="button" aria-label="إغلاق">×</button><b>💾 بياناتك محفوظة على الجهاز ده بس</b><p>اعمل حساب مجاني برقم موبايلك عشان تلاقيها على أي جهاز وماتضيعش لو مسحت المتصفح.</p><div><a class="btn" href="account.html?next=' + encodeURIComponent(location.pathname.replace(/^\//, '') + location.hash) + '">اعمل حساب</a><button class="btn ghost later" type="button">مش دلوقتي</button></div>';
    var close = function (days) { try { oSet.call(LS, 'nf__offer', String(Date.now() + days * 864e5)); } catch (e) {} el.remove(); };
    el.querySelector('.x').onclick = function () { close(7); }; el.querySelector('.later').onclick = function () { close(7); };
    document.body.appendChild(el);
  }
  addEventListener('load', function () { setTimeout(offer, 25000); });
})();
