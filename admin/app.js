/* Vebinar admin — toza vanilla JS. Backend: /api, WebSocket: socket.io. */
(function () {
  'use strict';
  var API = '/api';
  var app = document.getElementById('app');
  var user = null;

  // ---------- Tokens ----------
  function getA() { return localStorage.getItem('wa_access'); }
  function getR() { return localStorage.getItem('wa_refresh'); }
  function setTokens(a, r) { localStorage.setItem('wa_access', a); localStorage.setItem('wa_refresh', r); }
  function clearTokens() { localStorage.removeItem('wa_access'); localStorage.removeItem('wa_refresh'); }

  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;'); }
  function fmt(n) { return Math.round(Number(n || 0)).toLocaleString('ru-RU'); }
  function mins(s) { s = Number(s || 0); return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); }
  function fmtDate(d) { if (!d) return '—'; var x = new Date(d); if (isNaN(x)) return '—'; return x.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }); }
  function dt(iso) { return iso ? new Date(iso).toLocaleString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tashkent' }) : '—'; }
  function time(iso) { return new Date(iso).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tashkent' }); }
  function toast(msg, theme) { var t = document.createElement('div'); t.className = 'toast ' + (theme || 'success'); t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3000); }

  // ---------- API ----------
  async function api(path, opts, retry) {
    opts = opts || {}; if (retry === undefined) retry = true;
    var headers = {}; if (!(opts.body instanceof FormData)) headers['Content-Type'] = 'application/json';
    if (getA()) headers['Authorization'] = 'Bearer ' + getA();
    Object.assign(headers, opts.headers || {});
    var res = await fetch(API + path, Object.assign({}, opts, { headers: headers }));
    if (res.status === 401 && retry && getR()) {
      if (await refresh()) return api(path, opts, false);
      logout(); throw new Error('Sessiya tugadi');
    }
    if (!res.ok) { var b = await res.json().catch(function () { return {}; }); throw new Error(Array.isArray(b.message) ? b.message.join(', ') : (b.message || res.statusText)); }
    if (res.status === 204) return null;
    var ct = res.headers.get('content-type') || ''; return ct.indexOf('json') >= 0 ? res.json() : res.text();
  }
  async function refresh() {
    try { var r = await fetch(API + '/admin/auth/refresh', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refreshToken: getR() }) });
      if (!r.ok) return false; var d = await r.json(); setTokens(d.accessToken, d.refreshToken); return true; } catch (e) { return false; }
  }
  function logout() { clearTokens(); user = null; location.hash = '#/login'; render(); }

  // ---------- Router ----------
  window.addEventListener('hashchange', render);
  async function boot() {
    if (!getA()) { location.hash = '#/login'; return render(); }
    try { var me = await api('/admin/auth/me'); user = { id: me.sub, email: me.email, role: me.role }; } catch (e) { clearTokens(); }
    render();
  }
  function route() { var h = location.hash.replace(/^#/, '') || '/'; return h; }

  function render() {
    var r = route();
    if (r === '/login' || !getA()) return renderLogin();
    if (!user) { app.innerHTML = '<div style="display:grid;place-items:center;height:100vh;color:#64748b">Yuklanmoqda…</div>'; return; }
    var m = r.match(/^\/webinars\/([^/]+)\/live$/);
    if (m) return renderShell('', LivePage(m[1]));
    if (r === '/leads') return renderShell('leads', LeadsPage());
    if (r === '/users') return renderShell('users', UsersPage());
    if (r === '/settings') return renderShell('settings', SettingsPage());
    return renderShell('webinars', WebinarsPage());
  }

  // ---------- Login ----------
  function renderLogin() {
    app.innerHTML =
      '<div class="login"><div class="login-brand"><div class="brand-mark"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><rect x="2" y="6" width="13" height="12" rx="2"/><path d="m15 10 6-3v10l-6-3"/></svg></div>' +
      '<div style="max-width:460px"><h1>Jonli vebinarlarni boshqarishning eng oson yo\'li</h1><p>Vebinar Admin paneli — efir, slaydlar, chat va leadlarni bitta joydan boshqaring.</p>' +
      '<div class="login-feat">' +
        feat('Jonli efir boshqaruvi', 'Slaydlar, ko\'rinish rejimi va CTA') +
        feat('Chat moderatsiyasi', 'Javob, qadash, bloklash, e\'lonlar') +
        feat('Hisobotlar va leadlar', 'Tomoshabinlar, konversiya, Excel') +
      '</div></div><div style="font-size:12px;color:rgba(255,255,255,.35)">© ' + new Date().getFullYear() + ' MyTeacher — Vebinar Admin</div></div>' +
      '<div class="login-form"><div class="login-card"><div style="display:flex;justify-content:center;margin-bottom:20px"><div class="brand-mark" style="width:52px;height:52px"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><rect x="2" y="6" width="13" height="12" rx="2"/><path d="m15 10 6-3v10l-6-3"/></svg></div></div>' +
      '<div style="text-align:center;margin-bottom:24px"><h2 style="font-size:23px;font-weight:800">Tizimga kirish</h2><p style="margin-top:6px;font-size:14px;color:var(--muted)">Admin panelga kirish uchun ma\'lumotlaringizni kiriting</p></div>' +
      '<form id="loginForm" style="display:flex;flex-direction:column;gap:16px">' +
      '<div><label class="label">Email</label><input class="input" id="email" type="email" value="admin@webinar.uz" autocomplete="username"></div>' +
      '<div><label class="label">Parol</label><input class="input" id="password" type="password" placeholder="••••••••" autocomplete="current-password"></div>' +
      '<div id="loginErr" style="color:var(--rose);font-size:12px"></div>' +
      '<button class="btn btn-primary" style="padding:12px" id="loginBtn" type="submit">Kirish</button></form></div></div></div>';
    function feat(t, s) { return '<div class="f"><div class="ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="13" height="12" rx="2"/><path d="m15 10 6-3v10l-6-3"/></svg></div><div><div class="t">' + t + '</div><div class="s">' + s + '</div></div></div>'; }
    document.getElementById('loginForm').onsubmit = async function (e) {
      e.preventDefault();
      var btn = document.getElementById('loginBtn'); btn.disabled = true; btn.textContent = 'Kirilmoqda…';
      document.getElementById('loginErr').textContent = '';
      try {
        var d = await api('/admin/auth/login', { method: 'POST', body: JSON.stringify({ email: document.getElementById('email').value.trim(), password: document.getElementById('password').value }) }, false);
        setTokens(d.accessToken, d.refreshToken); user = d.user; location.hash = '#/'; render();
      } catch (err) { document.getElementById('loginErr').textContent = err.message; btn.disabled = false; btn.textContent = 'Kirish'; }
    };
  }

  // ---------- Shell ----------
  var NAV = [ { id: 'webinars', label: 'Vebinarlar', path: '#/' }, { id: 'leads', label: 'Lidlar', path: '#/leads' }, { id: 'users', label: 'Foydalanuvchilar', path: '#/users' }, { id: 'settings', label: 'Sozlamalar', path: '#/settings' } ];
  function renderShell(active, page) {
    var ini = (user.email || 'A').slice(0, 2).toUpperCase();
    app.innerHTML = '<div class="shell"><div class="sidebar">' +
      '<div class="logo"><div class="brand-mark" style="width:32px;height:32px;border-radius:9px"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2"><rect x="2" y="6" width="13" height="12" rx="2"/><path d="m15 10 6-3v10l-6-3"/></svg></div><div><div class="t">Vebinar</div><div class="s">Admin Panel</div></div></div>' +
      '<nav>' + NAV.map(function (n) { return '<a class="nav-item ' + (active === n.id ? 'active' : '') + '" href="' + n.path + '">' + n.label + '</a>'; }).join('') + '</nav>' +
      '<div class="userbox"><div class="avatar">' + ini + '</div><div style="flex:1;min-width:0"><div class="n">' + esc(user.email) + '</div><div class="r">' + (user.role === 'admin' ? 'Administrator' : 'Moderator') + '</div></div><button class="logout" id="logoutBtn" title="Chiqish"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg></button></div></div>' +
      '<div class="main"><div class="topbar"><div class="title" id="pageTitle">' + esc(page.title) + '</div></div><div class="content" id="pageContent"></div></div></div>';
    document.getElementById('logoutBtn').onclick = logout;
    page.mount(document.getElementById('pageContent'));
  }

  // ---------- Webinars page ----------
  var STATUS = { draft: ['Qoralama', 'draft'], scheduled: ['Rejalashtirilgan', 'scheduled'], live: ['Jonli', 'live'], ended: ['Yakunlangan', 'ended'] };
  function WebinarsPage() {
    return { title: 'Vebinarlar', mount: async function (c) {
      c.innerHTML = '<div class="page-head"><div><h1>Vebinarlar</h1><div class="sub">Barcha vebinarlar va ularni boshqarish</div></div><button class="btn btn-primary" id="newBtn">+ Yangi vebinar</button></div><div class="card" id="tbl"><div class="empty">Yuklanmoqda…</div></div>';
      document.getElementById('newBtn').onclick = function () { webinarModal(null, load); };
      load();
      async function load() {
        var tbl = document.getElementById('tbl'); if (!tbl) return;
        try {
          var d = await api('/admin/webinars'); var items = d.items || [];
          if (!items.length) { tbl.innerHTML = '<div class="empty">Hozircha vebinar yo\'q</div>'; return; }
          tbl.innerHTML = '<table><thead><tr><th>Nomi</th><th>Holati</th><th>Sana</th><th style="text-align:center">Tomoshabin</th><th style="text-align:right">Amallar</th></tr></thead><tbody>' +
            items.map(function (w) { var s = STATUS[w.status] || STATUS.draft; return '<tr>' +
              '<td><div style="font-weight:700">' + esc(w.title) + '</div>' + (w.speakerName ? '<div style="font-size:12px;color:var(--muted-l)">' + esc(w.speakerName) + '</div>' : '') + '</td>' +
              '<td><span class="tag ' + s[1] + '">' + (w.status === 'live' ? '<span class="dot pulse"></span>' : '') + s[0] + '</span></td>' +
              '<td style="color:var(--muted)">' + dt(w.scheduledAt) + '</td>' +
              '<td style="text-align:center">' + (w.status === 'draft' ? '—' : fmt(w.viewersExtra || 0)) + '</td>' +
              '<td><div class="row-actions"><button class="btn btn-primary btn-sm" data-live="' + w.id + '">Boshqarish</button><button class="btn btn-outline btn-sm" data-link="' + w.id + '">🔗 Havola</button><button class="btn btn-outline btn-sm" data-report="' + w.id + '">Hisobot</button><button class="btn btn-ghost btn-sm" data-edit="' + w.id + '">Tahrir</button><button class="btn btn-sm" style="color:var(--rose)" data-del="' + w.id + '">O\'chirish</button></div></td></tr>'; }).join('') + '</tbody></table>';
          tbl.querySelectorAll('[data-live]').forEach(function (b) { b.onclick = function () { location.hash = '#/webinars/' + b.dataset.live + '/live'; }; });
          tbl.querySelectorAll('[data-link]').forEach(function (b) { b.onclick = function () { linkModal(items.filter(function (x) { return x.id === b.dataset.link; })[0]); }; });
          tbl.querySelectorAll('[data-edit]').forEach(function (b) { b.onclick = function () { webinarModal(items.filter(function (x) { return x.id === b.dataset.edit; })[0], load); }; });
          tbl.querySelectorAll('[data-report]').forEach(function (b) { b.onclick = function () { reportModal(items.filter(function (x) { return x.id === b.dataset.report; })[0]); }; });
          tbl.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = async function () { var w = items.filter(function (x) { return x.id === b.dataset.del; })[0]; if (!confirm('"' + w.title + '" o\'chirilsinmi?')) return; await api('/admin/webinars/' + w.id, { method: 'DELETE' }); toast('O\'chirildi'); load(); }; });
        } catch (e) { tbl.innerHTML = '<div class="empty" style="color:var(--rose)">' + esc(e.message) + '</div>'; }
      }
    } };
  }

  function modal(html, cls) {
    var ov = document.createElement('div'); ov.className = 'overlay';
    ov.innerHTML = '<div class="modal ' + (cls || '') + '">' + html + '</div>';
    ov.onclick = function (e) { if (e.target === ov) ov.remove(); };
    document.body.appendChild(ov); return ov;
  }
  function linkModal(w) {
    var base = location.origin + '/viewer/?w=' + w.id;
    var withUser = base + '&name=<ISM>&userId=<FOYDALANUVCHI_ID>';
    var ov = modal('<div class="modal-head"><div><h2>Vebinar havolasi</h2><div class="sub">' + esc(w.title) + '</div></div><button class="btn btn-ghost btn-sm" data-x>✕</button></div>' +
      '<div class="modal-body">' +
      '<label class="label">Iframe uchun havola (ilovaning kurslar bo\'limiga qo\'ying)</label>' +
      '<div style="display:flex;gap:8px"><input class="input" id="lnk" readonly value="' + esc(base) + '"><button class="btn btn-primary" id="cp">Nusxalash</button></div>' +
      '<div style="margin-top:16px;background:#f8fafc;border-radius:10px;padding:12px 14px;font-size:12.5px;color:var(--muted);line-height:1.6">' +
      '<b style="color:var(--ink)">Eslatma:</b> foydalanuvchi chatда va lead\'da o\'z ismi bilan ko\'rinishi uchun mobil ilova havolaga <code>name</code> va <code>userId</code> qo\'shadi (querydan olinadi):<br>' +
      '<code style="display:block;margin-top:6px;color:#334155;word-break:break-all">' + esc(withUser) + '</code>' +
      '<code>name</code>/<code>userId</code>\'siz — foydalanuvchi "Mehmon" sifatida ko\'rinadi.' +
      '</div></div>' +
      '<div class="modal-foot"><button class="btn btn-ghost" data-x>Yopish</button></div>');
    ov.querySelectorAll('[data-x]').forEach(function (b) { b.onclick = function () { ov.remove(); }; });
    ov.querySelector('#cp').onclick = function () {
      var inp = ov.querySelector('#lnk'); inp.select();
      var done = function () { toast('Havola nusxalandi'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(base).then(done, function () { try { document.execCommand('copy'); done(); } catch (e) {} });
      else { try { document.execCommand('copy'); done(); } catch (e) {} }
    };
  }
  function webinarModal(w, onSaved) {
    var f = w || {};
    var ov = modal('<div class="modal-head"><h2>' + (w ? 'Vebinarni tahrirlash' : 'Yangi vebinar') + '</h2><button class="btn btn-ghost btn-sm" data-x>✕</button></div>' +
      '<div class="modal-body"><div class="form-grid">' +
      fld('title', 'Vebinar nomi (mavzusi)', f.title) +
      fld('description', 'Qisqacha tavsif', f.description) +
      '<div class="form-2">' + fld('speakerName', 'Spiker ismi', f.speakerName) + fld('speakerTitle', 'Spiker lavozimi', f.speakerTitle) + '</div>' +
      fld('youtubeUrl', 'YouTube efir havolasi', f.youtubeVideoId ? 'https://youtu.be/' + f.youtubeVideoId : '') +
      '<div class="form-2">' + fld('scheduledAt', 'Boshlanish (sana/vaqt)', f.scheduledAt ? f.scheduledAt.slice(0, 16) : '', 'datetime-local') + fld('viewersExtra', 'Qo\'shimcha son', f.viewersExtra || 0, 'number') + '</div>' +
      '<div class="form-2"><div><label class="label">Video boshqaruvi</label><select class="select" id="videoControlMode"><option value="strict"' + (f.videoControlMode === 'free' ? '' : ' selected') + '>Qattiq</option><option value="free"' + (f.videoControlMode === 'free' ? ' selected' : '') + '>Erkin</option></select></div>' +
      '<div><label class="label">Chat holati</label><select class="select" id="chatMode">' + ['open:Ochiq', 'slow:Sekin', 'readonly:Faqat o\'qish', 'disabled:O\'chirilgan'].map(function (o) { var p = o.split(':'); return '<option value="' + p[0] + '"' + ((f.chatMode || 'open') === p[0] ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select></div></div>' +
      '</div><div id="wErr" style="color:var(--rose);font-size:12px;margin-top:10px"></div></div>' +
      '<div class="modal-foot"><button class="btn btn-ghost" data-x>Bekor</button><button class="btn btn-primary" id="save">' + (w ? 'Saqlash' : 'Yaratish') + '</button></div>');
    function fld(id, label, val, type) { return '<div><label class="label">' + label + '</label><input class="input" id="' + id + '" type="' + (type || 'text') + '" value="' + esc(val == null ? '' : val) + '"></div>'; }
    function g(id) { return ov.querySelector('#' + id).value; }
    ov.querySelectorAll('[data-x]').forEach(function (b) { b.onclick = function () { ov.remove(); }; });
    ov.querySelector('#save').onclick = async function () {
      var payload = { title: g('title').trim(), description: g('description') || undefined, speakerName: g('speakerName') || undefined, speakerTitle: g('speakerTitle') || undefined, youtubeUrl: g('youtubeUrl') || undefined, scheduledAt: g('scheduledAt') ? new Date(g('scheduledAt')).toISOString() : undefined, viewersExtra: Number(g('viewersExtra')) || 0, videoControlMode: g('videoControlMode'), chatMode: g('chatMode') };
      if (!payload.title) { ov.querySelector('#wErr').textContent = 'Nom kiriting'; return; }
      try { if (w) await api('/admin/webinars/' + w.id, { method: 'PATCH', body: JSON.stringify(payload) }); else await api('/admin/webinars', { method: 'POST', body: JSON.stringify(payload) }); toast('Saqlandi'); ov.remove(); onSaved(); }
      catch (e) { ov.querySelector('#wErr').textContent = e.message; }
    };
  }

  // ---------- Report modal ----------
  function reportModal(w) {
    var ov = modal('<div class="modal-head"><div><h2>Hisobot</h2><div class="sub">' + esc(w.title) + '</div></div><button class="btn btn-ghost btn-sm" data-x>✕</button></div>' +
      '<div class="modal-body" id="rbody"><div class="empty">Yuklanmoqda…</div></div>', 'lg');
    ov.querySelectorAll('[data-x]').forEach(function (b) { b.onclick = function () { ov.remove(); }; });
    var body = ov.querySelector('#rbody');
    Promise.all([ api('/admin/webinars/' + w.id + '/report/summary').catch(function () { return null; }), api('/admin/webinars/' + w.id + '/report/viewers').catch(function () { return []; }), api('/admin/webinars/' + w.id + '/report/leads').catch(function () { return []; }), api('/admin/webinars/' + w.id + '/rsvp').catch(function () { return { yes: 0, no: 0, attendees: [] }; }) ])
      .then(function (r) {
        var sum = r[0], viewers = r[1], leads = r[2], rsvp = r[3]; var tab = 'summary';
        function draw() {
          var max = Math.max.apply(null, [1].concat((sum && sum.retention || []).map(function (x) { return x.active; })));
          body.innerHTML = '<div class="tabs">' + ['summary:Umumiy', 'viewers:Tomoshabinlar', 'leads:Leadlar', 'rsvp:Qatnashuvchilar (' + (rsvp.yes || 0) + ')'].map(function (t) { var p = t.split(':'); return '<div class="tab ' + (tab === p[0] ? 'active' : '') + '" data-t="' + p[0] + '">' + p[1] + '</div>'; }).join('') + '</div><div id="tc"></div>';
          body.querySelectorAll('[data-t]').forEach(function (x) { x.onclick = function () { tab = x.dataset.t; draw(); }; });
          var tc = body.querySelector('#tc');
          if (tab === 'summary' && sum) {
            tc.innerHTML = '<div class="metrics" style="grid-template-columns:repeat(4,1fr)">' +
              met('Noyob tomoshabin', fmt(sum.uniqueViewers)) + met('Peak', fmt(sum.peak)) + met('O\'rtacha ko\'rish', mins(sum.avgDurationSeconds)) + met('Konversiya', sum.conversionPercent + '%') +
              met('Chat xabarlari', fmt(sum.chatMessages)) + met('Faol yozganlar', fmt(sum.activeChatters)) + met('CTA bosilgan', fmt(sum.ctaClicks)) + met('Leadlar', fmt(sum.leads)) + '</div>' +
              '<div class="card" style="padding:16px;margin-top:14px"><div class="lcard" style="box-shadow:none;padding:0"><div class="h">Chiqib ketish grafigi</div><div class="retention">' + (sum.retention || []).map(function (x) { return '<div class="b" style="height:' + (x.active / max * 100) + '%"></div>'; }).join('') + '</div></div></div>';
          } else if (tab === 'viewers') {
            tc.innerHTML = expBar(w.id, 'viewers') + tableHtml(['Ism', 'Telefon', 'Ko\'rgan', 'Sessiya', 'Xabar', 'CTA', 'Qurilma'], viewers.map(function (v) { return [v.name, v.phone || '—', mins(v.totalSeconds), v.sessions, v.messages, v.ctaClicked ? '✓' : '—', v.device]; }));
          } else if (tab === 'leads') {
            tc.innerHTML = expBar(w.id, 'leads') + '<div class="card" style="overflow:auto"><table><thead><tr><th>Ism</th><th>Telefon</th><th>CTA</th><th>Efirdan</th><th>Holati</th></tr></thead><tbody>' +
              (leads.length ? leads.map(function (l) { return '<tr><td>' + esc(l.name || '—') + '</td><td>' + esc(l.phone || '—') + '</td><td>' + esc(l.ctaTitle) + '</td><td>' + (l.secondsSinceJoin != null ? mins(l.secondsSinceJoin) : '—') + '</td><td><select class="select" style="padding:4px 8px;font-size:12px" data-lead="' + l.id + '">' + ['new:Yangi', 'called:Qo\'ng\'iroq', 'won:Sotildi', 'lost:Rad etdi'].map(function (o) { var p = o.split(':'); return '<option value="' + p[0] + '"' + (l.status === p[0] ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select></td></tr>'; }).join('') : '<tr><td colspan="5" class="empty">Lead yo\'q</td></tr>') + '</tbody></table></div>';
            tc.querySelectorAll('[data-lead]').forEach(function (s) { s.onchange = function () { api('/admin/leads/' + s.dataset.lead, { method: 'PATCH', body: JSON.stringify({ status: s.value }) }).then(function () { toast('Yangilandi'); }); }; });
          } else if (tab === 'rsvp') {
            tc.innerHTML = '<div class="metrics" style="grid-template-columns:repeat(4,1fr)">' + met('👁 Ko\'rdi', fmt(rsvp.viewed || 0)) + met('✅ Qatnashaman', fmt(rsvp.yes || 0)) + met('❌ Yo\'q', fmt(rsvp.no || 0)) + met('🤔 Javob bermadi', fmt(rsvp.noAnswer || 0)) + '</div>' +
              '<div style="font-size:12px;color:var(--muted);margin:12px 4px 8px">📞 Efirdan oldin telefon orqali eslatish uchun ro\'yxat:</div>' +
              '<div class="card" style="overflow:auto"><table><thead><tr><th>Ism</th><th>Telefon</th><th>Javob vaqti</th></tr></thead><tbody>' +
              ((rsvp.attendees && rsvp.attendees.length) ? rsvp.attendees.map(function (a) { return '<tr><td>' + esc(a.name || '—') + '</td><td>' + esc(a.phone || '—') + '</td><td style="white-space:nowrap">' + fmtDate(a.at) + '</td></tr>'; }).join('') : '<tr><td colspan="3" class="empty">Hali hech kim "Ha" demagan</td></tr>') + '</tbody></table></div>';
          }
          tc.querySelectorAll('[data-exp]').forEach(function (b) { b.onclick = function () { downloadReport(w.id, b.dataset.exp); }; });
        }
        draw();
      });
    function met(l, v) { return '<div class="metric"><div class="l">' + l + '</div><div class="v">' + v + '</div></div>'; }
    function expBar(id, kind) { return '<div style="display:flex;justify-content:flex-end;margin-bottom:10px"><button class="btn btn-outline btn-sm" data-exp="' + kind + '">⬇ Excel</button></div>'; }
    function tableHtml(head, rows) { return '<div class="card" style="overflow:auto"><table><thead><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' + (rows.length ? rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') : '<tr><td colspan="' + head.length + '" class="empty">Ma\'lumot yo\'q</td></tr>') + '</tbody></table></div>'; }
  }
  async function downloadReport(id, kind) {
    try { var res = await fetch(API + '/admin/webinars/' + id + '/report/' + kind + '?export=xlsx', { headers: { Authorization: 'Bearer ' + getA() } });
      if (!res.ok) throw new Error('xato'); var blob = await res.blob(); var u = URL.createObjectURL(blob); var a = document.createElement('a'); a.href = u; a.download = (kind === 'viewers' ? 'tomoshabinlar' : 'leadlar') + '.xlsx'; a.click(); URL.revokeObjectURL(u); }
    catch (e) { toast('Eksport xatosi', 'danger'); }
  }

  // ---------- Leads page (barcha vebinarlar bo'yicha lidlar) ----------
  var LEAD_OPTS = ['new:Yangi', 'called:Qo\'ng\'iroq', 'won:Sotildi', 'lost:Rad etdi'];
  function LeadsPage() {
    return { title: 'Lidlar', mount: function (c) {
      var all = [];
      c.innerHTML = '<div class="card" style="padding:14px;margin-bottom:14px;display:flex;gap:12px;align-items:center;flex-wrap:wrap">' +
        '<input class="input" id="lq" placeholder="Ism, telefon yoki vebinar bo\'yicha qidirish…" style="flex:1;min-width:220px">' +
        '<select class="select" id="lst" style="min-width:150px"><option value="">Barcha holatlar</option>' + LEAD_OPTS.map(function (o) { var p = o.split(':'); return '<option value="' + p[0] + '">' + p[1] + '</option>'; }).join('') + '</select>' +
        '<button class="btn btn-outline btn-sm" id="lexp">⬇ Excel</button></div>' +
        '<div id="ltbl"><div class="empty">Yuklanmoqda…</div></div>';
      function draw() {
        var q = (c.querySelector('#lq').value || '').trim().toLowerCase();
        var st = c.querySelector('#lst').value;
        var rows = all.filter(function (l) {
          if (st && l.status !== st) return false;
          if (!q) return true;
          return ((l.name || '') + ' ' + (l.phone || '') + ' ' + (l.webinarTitle || '')).toLowerCase().indexOf(q) > -1;
        });
        c.querySelector('#ltbl').innerHTML = '<div class="card" style="overflow:auto"><table><thead><tr><th>Ism</th><th>Telefon</th><th>Vebinar</th><th>CTA</th><th>Vaqt</th><th>Efirdan</th><th>Holati</th></tr></thead><tbody>' +
          (rows.length ? rows.map(function (l) { return '<tr><td>' + esc(l.name || '—') + '</td><td>' + esc(l.phone || '—') + '</td><td>' + esc(l.webinarTitle || '—') + '</td><td>' + esc(l.ctaTitle) + '</td><td style="white-space:nowrap">' + fmtDate(l.clickedAt) + '</td><td>' + (l.secondsSinceJoin != null ? mins(l.secondsSinceJoin) : '—') + '</td><td><select class="select" style="padding:4px 8px;font-size:12px" data-lead="' + l.id + '">' + LEAD_OPTS.map(function (o) { var p = o.split(':'); return '<option value="' + p[0] + '"' + (l.status === p[0] ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select></td></tr>'; }).join('') : '<tr><td colspan="7" class="empty">Lid yo\'q</td></tr>') + '</tbody></table></div>';
        c.querySelectorAll('[data-lead]').forEach(function (s) { s.onchange = function () { var lead = all.filter(function (x) { return x.id === s.dataset.lead; })[0]; if (lead) lead.status = s.value; api('/admin/leads/' + s.dataset.lead, { method: 'PATCH', body: JSON.stringify({ status: s.value }) }).then(function () { toast('Yangilandi'); }); }; });
      }
      c.querySelector('#lq').oninput = draw;
      c.querySelector('#lst').onchange = draw;
      c.querySelector('#lexp').onclick = async function () {
        try { var res = await fetch(API + '/admin/leads?export=xlsx', { headers: { Authorization: 'Bearer ' + getA() } });
          if (!res.ok) throw new Error('xato'); var blob = await res.blob(); var u = URL.createObjectURL(blob); var a = document.createElement('a'); a.href = u; a.download = 'lidlar.xlsx'; a.click(); URL.revokeObjectURL(u); }
        catch (e) { toast('Eksport xatosi', 'danger'); }
      };
      (async function () { try { all = await api('/admin/leads'); draw(); } catch (e) { c.querySelector('#ltbl').innerHTML = '<div class="empty">Xatolik yuz berdi</div>'; } })();
    } };
  }

  // ---------- Users page ----------
  function UsersPage() {
    return { title: 'Foydalanuvchilar', mount: async function (c) {
      c.innerHTML = '<div class="page-head"><div><h1>Foydalanuvchilar</h1><div class="sub">Moderator va administrator akkauntlari</div></div><button class="btn btn-primary" id="addU">+ Moderator</button></div><div class="card" id="ut"><div class="empty">Yuklanmoqda…</div></div>';
      document.getElementById('addU').onclick = function () { userModal(load); };
      load();
      async function load() {
        try { var us = await api('/admin/users');
          document.getElementById('ut').innerHTML = '<table><thead><tr><th>Email</th><th>Ism</th><th>Rol</th><th>Oxirgi kirish</th><th style="text-align:right">Amallar</th></tr></thead><tbody>' +
            us.map(function (u) { return '<tr><td style="font-weight:600">' + esc(u.email) + '</td><td>' + esc(u.fullName || '—') + '</td><td><span class="tag ' + (u.role === 'admin' ? 'admin' : 'mod') + '">' + (u.role === 'admin' ? 'Administrator' : 'Moderator') + '</span></td><td style="color:var(--muted)">' + (u.lastLoginAt ? dt(u.lastLoginAt) : '—') + '</td><td><div class="row-actions"><button class="btn btn-outline btn-sm" data-tog="' + u.id + '">' + (u.isActive ? 'Faolsizlantirish' : 'Faollashtirish') + '</button><button class="btn btn-sm" style="color:var(--rose)" data-del="' + u.id + '">O\'chirish</button></div></td></tr>'; }).join('') + '</tbody></table>';
          document.getElementById('ut').querySelectorAll('[data-tog]').forEach(function (b) { b.onclick = async function () { var u = us.filter(function (x) { return x.id === b.dataset.tog; })[0]; await api('/admin/users/' + u.id, { method: 'PATCH', body: JSON.stringify({ isActive: !u.isActive }) }); load(); }; });
          document.getElementById('ut').querySelectorAll('[data-del]').forEach(function (b) { b.onclick = async function () { var u = us.filter(function (x) { return x.id === b.dataset.del; })[0]; if (!confirm(u.email + ' o\'chirilsinmi?')) return; await api('/admin/users/' + u.id, { method: 'DELETE' }); toast('O\'chirildi'); load(); }; });
        } catch (e) { document.getElementById('ut').innerHTML = '<div class="empty" style="color:var(--rose)">' + esc(e.message) + '</div>'; }
      }
    } };
  }
  function userModal(onSaved) {
    var ov = modal('<div class="modal-head"><h2>Yangi moderator</h2><button class="btn btn-ghost btn-sm" data-x>✕</button></div><div class="modal-body"><div class="form-grid">' +
      '<div><label class="label">Email</label><input class="input" id="uEmail" type="email"></div><div><label class="label">To\'liq ism</label><input class="input" id="uName"></div>' +
      '<div><label class="label">Parol (min 6)</label><input class="input" id="uPass" type="password"></div>' +
      '<div><label class="label">Rol</label><select class="select" id="uRole"><option value="moderator">Moderator</option><option value="admin">Administrator</option></select></div>' +
      '<div id="uErr" style="color:var(--rose);font-size:12px"></div></div></div><div class="modal-foot"><button class="btn btn-ghost" data-x>Bekor</button><button class="btn btn-primary" id="uSave">Qo\'shish</button></div>');
    ov.querySelectorAll('[data-x]').forEach(function (b) { b.onclick = function () { ov.remove(); }; });
    ov.querySelector('#uSave').onclick = async function () {
      try { await api('/admin/users', { method: 'POST', body: JSON.stringify({ email: ov.querySelector('#uEmail').value.trim(), fullName: ov.querySelector('#uName').value, password: ov.querySelector('#uPass').value, role: ov.querySelector('#uRole').value }) }); toast('Qo\'shildi'); ov.remove(); onSaved(); }
      catch (e) { ov.querySelector('#uErr').textContent = e.message; }
    };
  }

  // ---------- Settings ----------
  function SettingsPage() {
    return { title: 'Sozlamalar', mount: async function (c) {
      c.innerHTML = '<div class="page-head"><div><h1>Sozlamalar</h1><div class="sub">Integratsiyalar</div></div></div>' +
        '<div class="card" style="padding:22px;max-width:640px"><div style="font-weight:700;margin-bottom:4px">Lead webhook (tashqi CRM)</div><div style="font-size:13px;color:var(--muted);margin-bottom:14px">Har bir yangi lead shu URL\'ga POST yuboriladi.</div>' +
        '<div style="display:flex;gap:10px"><input class="input" id="wh" placeholder="https://crm.example.uz/webhooks/leads"><button class="btn btn-primary" id="whSave">Saqlash</button></div></div>';
      try { var s = await api('/admin/settings'); c.querySelector('#wh').value = s.webhookUrl || ''; } catch (e) {}
      c.querySelector('#whSave').onclick = async function () { try { await api('/admin/settings', { method: 'PATCH', body: JSON.stringify({ webhookUrl: c.querySelector('#wh').value }) }); toast('Saqlandi'); } catch (e) { toast(e.message, 'danger'); } };
    } };
  }

  // ---------- Live page ----------
  function LivePage(id) {
    var live = { webinar: null, messages: [], pinned: null, stats: null, ctas: [], slides: [], slideIndex: 0, socket: null, wheel: null, participants: null, partTimer: null };
    return { title: 'Jonli boshqaruv', mount: async function (c) {
      c.innerHTML = '<div class="empty">Yuklanmoqda…</div>';
      try {
        live.webinar = await api('/admin/webinars/' + id);
        live.slideIndex = live.webinar.currentSlideIndex || 0;
        var r = await Promise.all([ api('/admin/webinars/' + id + '/chat/messages').catch(function () { return { items: [], pinned: null }; }), api('/admin/webinars/' + id + '/cta').catch(function () { return []; }), api('/admin/webinars/' + id + '/decks').catch(function () { return []; }), api('/admin/webinars/' + id + '/wheel').catch(function () { return null; }), api('/admin/webinars/' + id + '/participants').catch(function () { return null; }) ]);
        live.messages = r[0].items || []; live.pinned = r[0].pinned || null; live.ctas = r[1] || []; live.decks = r[2] || []; live.wheel = r[3]; live.participants = r[4];
        var ready = (live.decks || []).filter(function (d) { return d.id === live.webinar.activeDeckId; })[0] || (live.decks || []).filter(function (d) { return d.processingStatus === 'ready'; })[0];
        if (ready) { live.deckId = ready.id; var full = await api('/admin/webinars/' + id + '/decks/' + ready.id).catch(function () { return null; }); if (full) live.slides = full.pages || []; }
        drawLive(c, live, id);
        connectLive(live, id);
      } catch (e) { c.innerHTML = '<div class="empty" style="color:var(--rose)">' + esc(e.message) + '</div>'; }
    } };
  }
  function connectLive(live, id) {
    if (live.socket) live.socket.disconnect();
    var s = io('/', { path: '/socket.io', transports: ['websocket'], auth: { role: 'admin', token: getA(), webinarId: id } });
    live.socket = s;
    s.on('chat:message', function (m) { live.messages.push(m); if (live.messages.length > 300) live.messages = live.messages.slice(-300); appendLiveMsg(live, m); });
    s.on('chat:delete', function (d) { live.messages = live.messages.filter(function (m) { return m.id !== d.messageId; }); redrawLiveChat(live); });
    s.on('chat:pin', function (d) { live.pinned = d.message; });
    s.on('admin:stats', function (st) { live.stats = st; updateLiveStats(live); });
    s.on('viewers:update', function (v) { live.stats = Object.assign(live.stats || {}, v); updateLiveStats(live); });
    s.on('slide:change', function (d) { live.slideIndex = d.slideIndex; updateSlidePreview(live); });
    s.on('wheel:winner', function (d) { if (live.wheel) { live.wheel.spins = (live.wheel.spins || 0) + 1; if (d.won) live.wheel.winners = (live.wheel.winners || 0) + 1; renderWheelPanel(live, id); } if (d.won) toast('🎉 ' + (d.name || 'Kimdir') + ' yutdi: ' + d.prizeTitle); });
    s.on('admin:user_joined', function () { reloadParticipants(live, id); });
    s.on('admin:user_left', function () { reloadParticipants(live, id); });
  }

  function drawLive(c, live, id) {
    var w = live.webinar; var isLive = w.status === 'live'; var s = STATUS[w.status] || STATUS.draft;
    c.innerHTML =
      '<div class="live-top"><div style="display:flex;align-items:center;gap:12px"><button class="btn btn-ghost btn-sm" id="back">←</button><div><div style="display:flex;align-items:center;gap:8px"><span style="font-weight:800;font-size:15px">' + esc(w.title) + '</span><span class="tag ' + s[1] + '">' + (isLive ? '<span class="dot pulse"></span>' : '') + s[0] + '</span></div></div></div>' +
      (isLive ? '<button class="btn btn-danger" id="endBtn">■ Efirni yakunlash</button>' : '<button class="btn btn-primary" id="startBtn">▶ Efirni boshlash</button>') + '</div>' +
      '<div class="live-grid"><div class="col-ctrl">' +
        '<div class="lcard"><div class="h">Slaydlar</div><div id="slidePanel"></div></div>' +
        '<div class="lcard"><div class="h">Ko\'rinish</div><div class="seg c3" id="viewSeg">' + seg(['video:Video', 'slide:Slayd', 'split:Split'], w.viewMode) + '</div>' +
          '<label style="display:flex;align-items:center;gap:8px;margin-top:10px;font-size:12.5px;cursor:pointer"><input type="checkbox" id="recSync"' + (w.recordedSync ? ' checked' : '') + '> 🎬 Avtovebinar (yozib olingan video efirdek sinxron)</label>' +
          '<div style="font-size:11px;color:var(--muted-l);margin-top:4px">Yoqilsa: video hammaga bir xil daqiqada ko\'rinadi, boshidan boshlanmaydi. "Efirni boshlash" — tasmani 0\'dan yoqadi.</div></div>' +
        '<div class="lcard"><div class="h">Tomoshabinlar soni</div><div style="display:flex;gap:8px"><input class="input" id="extra" type="number" value="' + (w.viewersExtra || 0) + '"><button class="btn btn-primary" id="extraSave">Saqlash</button></div><div style="font-size:11px;color:var(--muted-l);margin-top:8px">Ko\'rinadigan = real + qo\'shimcha</div></div>' +
        '<div class="lcard"><div class="h">CTA tugmalari</div><div id="ctaPanel"></div></div>' +
        '<div class="lcard"><div class="h">🎡 Omad barabani</div><div id="wheelPanel"></div></div>' +
        '<div class="lcard"><div class="h">Chat rejimi</div><div class="seg c2" id="chatSeg">' + seg(['open:Ochiq', 'slow:Sekin', 'readonly:Faqat o\'qish', 'disabled:O\'chiq'], w.chatMode) + '</div></div>' +
      '</div>' +
      '<div class="chat-col"><div class="ch"><span>Jonli chat</span><span id="msgCount" style="font-size:12px;color:var(--muted-l)">' + live.messages.length + ' xabar</span></div><div class="cl" id="liveChat"></div>' +
        '<div class="ci"><label style="display:flex;align-items:center;gap:6px;margin-bottom:8px;font-size:12px;color:var(--muted)"><input type="checkbox" id="annCk"> E\'lon sifatida</label><div style="display:flex;gap:8px"><input class="input" id="modMsg" placeholder="Moderator sifatida javob…"><button class="btn btn-primary" id="modSend">Yuborish</button></div></div></div>' +
      '<div class="col-stats"><div class="lcard"><div class="h">Tomoshabinlar</div><div id="statViewers"></div></div><div class="lcard"><div class="h">Konversiya</div><div id="statConv"></div></div>' +
        '<div class="lcard"><div class="h" id="partHead">Ishtirokchilar</div><div id="partList"></div></div></div></div>';
    document.getElementById('back').onclick = function () { if (live.partTimer) clearInterval(live.partTimer); if (live.socket) live.socket.disconnect(); location.hash = '#/'; };
    var sb = document.getElementById('startBtn'); if (sb) sb.onclick = async function () { live.webinar = await api('/admin/webinars/' + id + '/start', { method: 'POST' }); drawLive(c, live, id); };
    var eb = document.getElementById('endBtn'); if (eb) eb.onclick = async function () { if (!confirm('Efir yakunlansinmi?')) return; live.webinar = await api('/admin/webinars/' + id + '/end', { method: 'POST' }); drawLive(c, live, id); };
    // view seg
    document.getElementById('viewSeg').querySelectorAll('button').forEach(function (b) { b.onclick = function () { setSeg('viewSeg', b); live.webinar.viewMode = b.dataset.v; api('/admin/webinars/' + id, { method: 'PATCH', body: JSON.stringify({ viewMode: b.dataset.v }) }); }; });
    document.getElementById('chatSeg').querySelectorAll('button').forEach(function (b) { b.onclick = function () { setSeg('chatSeg', b); live.webinar.chatMode = b.dataset.v; api('/admin/webinars/' + id + '/chat/mode', { method: 'POST', body: JSON.stringify({ mode: b.dataset.v }) }); }; });
    document.getElementById('extraSave').onclick = function () { var n = Number(document.getElementById('extra').value) || 0; api('/admin/webinars/' + id, { method: 'PATCH', body: JSON.stringify({ viewersExtra: n }) }); toast('Saqlandi'); };
    var rs = document.getElementById('recSync'); if (rs) rs.onchange = function () { live.webinar.recordedSync = this.checked; api('/admin/webinars/' + id, { method: 'PATCH', body: JSON.stringify({ recordedSync: this.checked }) }).then(function () { toast(rs.checked ? 'Avtovebinar yoqildi' : 'Avtovebinar o\'chirildi'); }); };
    document.getElementById('modSend').onclick = doModSend; document.getElementById('modMsg').addEventListener('keydown', function (e) { if (e.key === 'Enter') doModSend(); });
    function doModSend() { var inp = document.getElementById('modMsg'); var t = inp.value.trim(); if (!t) return; var ann = document.getElementById('annCk').checked; api('/admin/webinars/' + id + '/chat/' + (ann ? 'announce' : 'messages'), { method: 'POST', body: JSON.stringify({ text: t }) }); inp.value = ''; }
    redrawLiveChat(live); renderCtaPanel(live, id); renderWheelPanel(live, id); renderParticipants(live, id); renderSlidePanel(live, id); updateLiveStats(live);
    if (live.partTimer) clearInterval(live.partTimer);
    live.partTimer = setInterval(function () { if (!document.getElementById('partList')) { clearInterval(live.partTimer); return; } reloadParticipants(live, id); }, 10000);
    function seg(opts, cur) { return opts.map(function (o) { var p = o.split(':'); return '<button data-v="' + p[0] + '" class="' + (cur === p[0] ? 'on' : '') + '">' + p[1] + '</button>'; }).join(''); }
    function setSeg(pid, b) { document.getElementById(pid).querySelectorAll('button').forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); }
  }
  function redrawLiveChat(live) {
    var el = document.getElementById('liveChat'); if (!el) return;
    el.innerHTML = live.messages.map(function (m) { return liveMsgHtml(m); }).join('');
    wireMsgActions(live); el.scrollTop = el.scrollHeight;
    var mc = document.getElementById('msgCount'); if (mc) mc.textContent = live.messages.length + ' xabar';
  }
  function liveMsgHtml(m) {
    if (m.system) return '<div class="cmsg" style="text-align:center;color:var(--muted);font-size:11px">' + esc(m.text) + '</div>';
    var acts = (!m.isModerator && m.id) ? '<span class="acts"><button data-pin="' + m.id + '" title="Qadash">📌</button><button data-del="' + m.id + '" title="O\'chirish">🗑</button><button data-block="' + (m.userId || '') + '" title="Blok">⊘</button></span>' : '';
    return '<div class="cmsg"><div class="top"><span class="who ' + (m.isModerator ? 'mod' : '') + '">' + esc(m.userName) + '</span>' + (m.isModerator ? '<span class="tag admin" style="font-size:9px;padding:0 5px">mod</span>' : '') + (m.isAnnouncement ? '<span class="tag scheduled" style="font-size:9px">e\'lon</span>' : '') + '<span class="time">' + (m.createdAt ? time(m.createdAt) : '') + '</span>' + acts + '</div><div class="body">' + esc(m.text) + '</div></div>';
  }
  function appendLiveMsg(live, m) { var el = document.getElementById('liveChat'); if (!el) return; var atB = el.scrollHeight - el.scrollTop - el.clientHeight < 60; el.insertAdjacentHTML('beforeend', liveMsgHtml(m)); wireMsgActions(live); if (atB) el.scrollTop = el.scrollHeight; var mc = document.getElementById('msgCount'); if (mc) mc.textContent = live.messages.length + ' xabar'; }
  function wireMsgActions(live) {
    var id = live.webinar.id; var el = document.getElementById('liveChat'); if (!el) return;
    el.querySelectorAll('[data-pin]').forEach(function (b) { b.onclick = function () { api('/admin/webinars/' + id + '/chat/messages/' + b.dataset.pin + '/pin', { method: 'POST' }); }; });
    el.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { api('/admin/webinars/' + id + '/chat/messages/' + b.dataset.del, { method: 'DELETE' }); }; });
    el.querySelectorAll('[data-block]').forEach(function (b) { b.onclick = function () { if (b.dataset.block) api('/admin/webinars/' + id + '/chat/blocks', { method: 'POST', body: JSON.stringify({ userId: b.dataset.block, reason: 'moderator' }) }).then(function () { toast('Bloklandi'); }); }; });
  }
  function renderCtaPanel(live, id) {
    var el = document.getElementById('ctaPanel'); if (!el) return;
    var list = live.ctas.length
      ? live.ctas.map(function (c) { return '<label style="display:flex;align-items:center;gap:8px;padding:6px 0;cursor:pointer"><input type="checkbox" data-cta="' + c.id + '"' + (c.isActive ? ' checked' : '') + '><span style="flex:1;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(c.title) + '</span><span class="tag mod" style="font-size:10px">' + c.type + '</span><button data-delcta="' + c.id + '" title="O\'chirish" style="color:var(--rose);font-size:12px;padding:0 4px">✕</button></label>'; }).join('')
      : '<div style="font-size:12px;color:var(--muted-l)">CTA yo\'q</div>';
    el.innerHTML = list + '<button class="btn btn-outline btn-sm" id="addCta" style="width:100%;margin-top:8px">+ CTA qo\'shish</button>';
    el.querySelectorAll('[data-cta]').forEach(function (ck) { ck.onchange = function () { api('/admin/webinars/' + id + '/cta/' + ck.dataset.cta + '/active', { method: 'PATCH', body: JSON.stringify({ isActive: ck.checked }) }); }; });
    el.querySelectorAll('[data-delcta]').forEach(function (b) { b.onclick = function (e) { e.preventDefault(); if (!confirm('CTA o\'chirilsinmi?')) return; api('/admin/webinars/' + id + '/cta/' + b.dataset.delcta, { method: 'DELETE' }).then(function () { reloadCtas(live, id); }).catch(function () {}); }; });
    document.getElementById('addCta').onclick = function () { ctaModal(id, function () { reloadCtas(live, id); }); };
  }

  // ---- Omad barabani (prize wheel) ----
  function toLocalInput(iso) { if (!iso) return ''; var d = new Date(iso); if (isNaN(d)) return ''; var off = d.getTimezoneOffset() * 60000; return new Date(d.getTime() - off).toISOString().slice(0, 16); }
  function reloadWheel(live, id) { return api('/admin/webinars/' + id + '/wheel').then(function (w) { live.wheel = w; renderWheelPanel(live, id); }).catch(function () {}); }
  function renderWheelPanel(live, id) {
    var el = document.getElementById('wheelPanel'); if (!el) return;
    var w = live.wheel || { enabled: false, opensAt: null, prizes: [], winners: 0 };
    var prizes = (w.prizes || []).map(function (p) {
      var limit = p.quantityLimit != null ? (p.wonCount + '/' + p.quantityLimit) : String(p.wonCount);
      return '<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--line)">' +
        '<span style="width:12px;height:12px;border-radius:3px;flex-shrink:0;background:' + (p.color || '#7c6cff') + '"></span>' +
        '<span style="flex:1;font-size:12.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' + (p.isActive ? '' : ';opacity:.45') + '">' + esc(p.title) + '</span>' +
        '<span class="tag mod" style="font-size:10px" title="Shu sovrin ochilishi uchun kerakli o\'quvchi soni">≥' + p.minViewers + '</span>' +
        '<span class="tag" style="font-size:10px;background:var(--soft);color:var(--muted)" title="Nisbiy ehtimol">×' + p.weight + '</span>' +
        '<span style="font-size:10px;color:var(--muted-l)" title="Yutilgan / limit">' + limit + '</span>' +
        '<button data-editp="' + p.id + '" title="Tahrirlash" style="font-size:12px;padding:0 3px">✎</button>' +
        '<button data-delp="' + p.id + '" title="O\'chirish" style="color:var(--rose);font-size:12px;padding:0 3px">✕</button></div>';
    }).join('') || '<div style="font-size:12px;color:var(--muted-l)">Sovrin yo\'q</div>';
    el.innerHTML =
      '<label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;margin-bottom:8px;cursor:pointer"><input type="checkbox" id="wEnabled"' + (w.enabled ? ' checked' : '') + '> Barabanni yoqish</label>' +
      '<div style="font-size:11px;color:var(--muted);margin-bottom:4px">Ochilish vaqti (countdown shu vaqtga sanaydi)</div>' +
      '<div style="display:flex;gap:6px;margin-bottom:10px"><input class="input" id="wOpens" type="datetime-local" value="' + toLocalInput(w.opensAt) + '" style="flex:1"><button class="btn btn-outline btn-sm" id="wOpensSave">Saqlash</button></div>' +
      '<div id="wPrizes">' + prizes + '</div>' +
      '<button class="btn btn-outline btn-sm" id="addPrize" style="width:100%;margin-top:8px">+ Sovrin qo\'shish</button>' +
      '<div style="font-size:11px;color:var(--muted-l);margin-top:8px">🏆 G\'oliblar: <b style="color:var(--text)">' + (w.winners || 0) + '</b>' + (w.spins ? ' / ' + w.spins + ' aylantirish' : '') + '</div>';
    document.getElementById('wEnabled').onchange = function () { api('/admin/webinars/' + id + '/wheel/config', { method: 'PATCH', body: JSON.stringify({ enabled: this.checked }) }).then(function () { toast('Saqlandi'); }); };
    document.getElementById('wOpensSave').onclick = function () { var v = document.getElementById('wOpens').value; api('/admin/webinars/' + id + '/wheel/config', { method: 'PATCH', body: JSON.stringify({ opensAt: v ? new Date(v).toISOString() : null }) }).then(function () { toast('Saqlandi'); reloadWheel(live, id); }); };
    document.getElementById('addPrize').onclick = function () { prizeModal(id, null, function () { reloadWheel(live, id); }); };
    el.querySelectorAll('[data-editp]').forEach(function (b) { b.onclick = function () { var p = (w.prizes || []).filter(function (x) { return x.id === b.dataset.editp; })[0]; prizeModal(id, p, function () { reloadWheel(live, id); }); }; });
    el.querySelectorAll('[data-delp]').forEach(function (b) { b.onclick = function () { if (!confirm('Sovrin o\'chirilsinmi?')) return; api('/admin/webinars/' + id + '/wheel/prizes/' + b.dataset.delp, { method: 'DELETE' }).then(function () { reloadWheel(live, id); }); }; });
  }
  function prizeModal(id, prize, onSaved) {
    var edit = !!prize; prize = prize || {};
    var ov = modal('<div class="modal-head"><h2>' + (edit ? 'Sovrinni tahrirlash' : 'Yangi sovrin') + '</h2><button class="btn btn-ghost btn-sm" data-x>✕</button></div>' +
      '<div class="modal-body"><div class="form-grid">' +
      '<div><label class="label">Yutuq nomi</label><input class="input" id="pTitle" placeholder="20% chegirma" value="' + esc(prize.title || '') + '"></div>' +
      '<div><label class="label">Shart — nechta o\'quvchida ochilsin (maxfiy)</label><input class="input" id="pMin" type="number" min="0" value="' + (prize.minViewers != null ? prize.minViewers : 0) + '"><div style="font-size:11px;color:var(--muted);margin-top:3px">Vebinarda ko\'rinadigan o\'quvchilar shu songa yetmasa, bu sovrin barabanda ko\'rinadi lekin tushmaydi.</div></div>' +
      '<div style="display:flex;gap:10px"><div style="flex:1"><label class="label">Ehtimol (weight)</label><input class="input" id="pWeight" type="number" min="1" value="' + (prize.weight || 1) + '"></div>' +
      '<div style="flex:1"><label class="label">Limit (ixtiyoriy)</label><input class="input" id="pLimit" type="number" min="1" placeholder="cheksiz" value="' + (prize.quantityLimit != null ? prize.quantityLimit : '') + '"></div></div>' +
      '<div><label class="label">Rang</label><input class="input" id="pColor" type="color" value="' + (prize.color || '#7c6cff') + '" style="height:38px;padding:4px"></div>' +
      (edit ? '<label style="display:flex;align-items:center;gap:8px;font-size:13px"><input type="checkbox" id="pActive"' + (prize.isActive !== false ? ' checked' : '') + '> Faol</label>' : '') +
      '<div id="pErr" style="color:var(--rose);font-size:12px"></div></div></div>' +
      '<div class="modal-foot"><button class="btn btn-ghost" data-x>Bekor</button><button class="btn btn-primary" id="pSave">' + (edit ? 'Saqlash' : 'Qo\'shish') + '</button></div>');
    ov.querySelectorAll('[data-x]').forEach(function (b) { b.onclick = function () { ov.remove(); }; });
    ov.querySelector('#pSave').onclick = async function () {
      var title = ov.querySelector('#pTitle').value.trim(); if (!title) { ov.querySelector('#pErr').textContent = 'Nom kiriting'; return; }
      var body = { title: title, minViewers: Number(ov.querySelector('#pMin').value) || 0, weight: Number(ov.querySelector('#pWeight').value) || 1, color: ov.querySelector('#pColor').value };
      var lim = ov.querySelector('#pLimit').value; if (lim) body.quantityLimit = Number(lim);
      if (edit) body.isActive = ov.querySelector('#pActive').checked;
      try {
        if (edit) await api('/admin/webinars/' + id + '/wheel/prizes/' + prize.id, { method: 'PATCH', body: JSON.stringify(body) });
        else await api('/admin/webinars/' + id + '/wheel/prizes', { method: 'POST', body: JSON.stringify(body) });
        toast('Saqlandi'); ov.remove(); onSaved();
      } catch (e) { ov.querySelector('#pErr').textContent = e.message; }
    };
  }
  function reloadCtas(live, id) { api('/admin/webinars/' + id + '/cta').then(function (l) { live.ctas = l || []; renderCtaPanel(live, id); }).catch(function () {}); }
  function ctaModal(id, onCreated) {
    var ov = modal('<div class="modal-head"><h2>Yangi CTA</h2><button class="btn btn-ghost btn-sm" data-x>✕</button></div>' +
      '<div class="modal-body"><div class="form-grid">' +
      '<div><label class="label">Tugma matni</label><input class="input" id="cTitle" placeholder="Kursga yoziling — 50% chegirma"></div>' +
      '<div><label class="label">Turi</label><select class="select" id="cType">' +
        '<option value="lead">Lead — ariza (ism/telefon bazaga)</option>' +
        '<option value="link">Havola — tashqi URL</option>' +
        '<option value="deeplink">Ilova ichiga — deep link</option>' +
        '<option value="form">Forma — qo\'shimcha maydonlar</option></select></div>' +
      '<div id="cTargetWrap" class="hidden"><label class="label" id="cTargetLbl">URL</label><input class="input" id="cTarget"></div>' +
      '<label style="display:flex;align-items:center;gap:8px;font-size:13px"><input type="checkbox" id="cActive" checked> Darhol yoqilsin (viewerда chiqadi)</label>' +
      '<div id="cErr" style="color:var(--rose);font-size:12px"></div></div></div>' +
      '<div class="modal-foot"><button class="btn btn-ghost" data-x>Bekor</button><button class="btn btn-primary" id="cSave">Yaratish</button></div>');
    ov.querySelectorAll('[data-x]').forEach(function (b) { b.onclick = function () { ov.remove(); }; });
    var typeSel = ov.querySelector('#cType');
    function updTarget() { var t = typeSel.value, wrap = ov.querySelector('#cTargetWrap');
      if (t === 'link') { wrap.classList.remove('hidden'); ov.querySelector('#cTargetLbl').textContent = 'Tashqi URL'; ov.querySelector('#cTarget').placeholder = 'https://…'; }
      else if (t === 'deeplink') { wrap.classList.remove('hidden'); ov.querySelector('#cTargetLbl').textContent = 'Deep link yo\'li'; ov.querySelector('#cTarget').placeholder = 'myapp://course/123'; }
      else wrap.classList.add('hidden'); }
    typeSel.onchange = updTarget; updTarget();
    ov.querySelector('#cSave').onclick = async function () {
      var title = ov.querySelector('#cTitle').value.trim(); if (!title) { ov.querySelector('#cErr').textContent = 'Matn kiriting'; return; }
      var type = typeSel.value, target = ov.querySelector('#cTarget').value.trim();
      var body = { title: title, type: type, isActive: ov.querySelector('#cActive').checked };
      if (type === 'link') body.targetUrl = target;
      if (type === 'deeplink') body.deeplinkPath = target;
      try { await api('/admin/webinars/' + id + '/cta', { method: 'POST', body: JSON.stringify(body) }); toast('CTA yaratildi'); ov.remove(); onCreated(); }
      catch (e) { ov.querySelector('#cErr').textContent = e.message; }
    };
  }
  // ---- Ishtirokchilar ro'yxati (jonli) ----
  function initials(name) { var p = (name || '?').trim().split(/\s+/); return ((p[0] || '?')[0] + (p[1] ? p[1][0] : '')).toUpperCase(); }
  function agoText(iso) { var d = new Date(iso); if (isNaN(d)) return ''; var s = Math.floor((Date.now() - d.getTime()) / 1000); if (s < 60) return 'hozirgina'; if (s < 3600) return Math.floor(s / 60) + ' daq oldin'; if (s < 86400) return Math.floor(s / 3600) + ' soat oldin'; return Math.floor(s / 86400) + ' kun oldin'; }
  var partReloadPending = false;
  function reloadParticipants(live, id) {
    if (partReloadPending) return; partReloadPending = true;
    api('/admin/webinars/' + id + '/participants').then(function (p) { live.participants = p; renderParticipants(live, id); }).catch(function () {}).then(function () { partReloadPending = false; });
  }
  function renderParticipants(live, id) {
    var el = document.getElementById('partList'); if (!el) return;
    var head = document.getElementById('partHead');
    var data = live.participants || { online: 0, total: 0, participants: [] };
    if (head) head.innerHTML = 'Ishtirokchilar <span style="font-size:11px;color:var(--muted-l);font-weight:500">(<b style="color:var(--emerald,#059669)">' + data.online + '</b> online / ' + data.total + ')</span>';
    if (!data.participants.length) { el.innerHTML = '<div style="font-size:12px;color:var(--muted-l)">Hali hech kim qo\'shilmagan</div>'; return; }
    el.innerHTML = '<div class="part-scroll">' + data.participants.map(function (p) {
      return '<div class="part-row" data-name="' + esc(p.name) + '" title="Ismni javob maydoniga qo\'shish">' +
        '<span class="part-av">' + esc(initials(p.name)) + (p.online ? '<span class="part-dot"></span>' : '') + '</span>' +
        '<span class="part-name">' + esc(p.name) + '</span>' +
        (p.online ? '<span class="part-live">online</span>' : '<span class="part-ago">' + agoText(p.lastSeenAt) + '</span>') +
        '</div>';
    }).join('') + '</div>';
    el.querySelectorAll('[data-name]').forEach(function (row) {
      row.onclick = function () { var inp = document.getElementById('modMsg'); if (inp) { inp.value = '@' + row.dataset.name + ', '; inp.focus(); } };
    });
  }
  function renderSlidePanel(live, id) {
    var el = document.getElementById('slidePanel'); if (!el) return;
    var total = live.slides.length;
    if (total) {
      el.innerHTML = '<div class="slide-prev"><img id="slideImg" src="' + esc(cdn(live.slides[live.slideIndex] && live.slides[live.slideIndex].imageUrl)) + '"></div>' +
        '<div class="slide-nav"><button class="btn btn-outline btn-sm" id="sPrev">◀</button><span id="sNum" style="font-size:13px;font-weight:700">' + (live.slideIndex + 1) + ' / ' + total + '</span><button class="btn btn-outline btn-sm" id="sNext">▶</button></div>';
      document.getElementById('sPrev').onclick = function () { goSlide(live, id, live.slideIndex - 1); };
      document.getElementById('sNext').onclick = function () { goSlide(live, id, live.slideIndex + 1); };
    } else { el.innerHTML = '<div style="font-size:12px;color:var(--muted-l);margin-bottom:8px">Prezentatsiya yuklanmagan</div>'; }
    el.innerHTML += '<input type="file" id="pdfInp" accept="application/pdf" style="display:none"><button class="btn btn-outline btn-sm" id="pdfBtn" style="width:100%;margin-top:8px">PDF yuklash</button>';
    // HTML prezentatsiya havolasi (PDF o'rniga iframe'da ko'rsatiladi)
    el.innerHTML += '<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border)">' +
      '<div style="font-size:11px;color:var(--muted);margin-bottom:4px">yoki HTML prezentatsiya havolasi</div>' +
      '<div style="display:flex;gap:6px"><input class="input" id="slideUrl" placeholder="https://…" value="' + esc(live.webinar.slideUrl || '') + '" style="flex:1"><button class="btn btn-outline btn-sm" id="slideUrlSave">Saqlash</button></div>' +
      (live.webinar.slideUrl ? '<button class="btn btn-ghost btn-sm" id="slideUrlClear" style="margin-top:6px;color:var(--rose)">Havolani olib tashlash</button>' : '') + '</div>';
    document.getElementById('pdfBtn').onclick = function () { document.getElementById('pdfInp').click(); };
    document.getElementById('pdfInp').onchange = async function (e) { var f = e.target.files[0]; if (!f) return; var fd = new FormData(); fd.append('file', f); toast('Yuklanmoqda…'); await api('/admin/webinars/' + id + '/decks', { method: 'POST', body: fd }).catch(function () {}); };
    document.getElementById('slideUrlSave').onclick = function () { var u = document.getElementById('slideUrl').value.trim(); live.webinar.slideUrl = u || null; api('/admin/webinars/' + id, { method: 'PATCH', body: JSON.stringify({ slideUrl: u }) }).then(function () { toast(u ? 'Havola saqlandi' : 'Olib tashlandi'); renderSlidePanel(live, id); }); };
    var suc = document.getElementById('slideUrlClear'); if (suc) suc.onclick = function () { live.webinar.slideUrl = null; api('/admin/webinars/' + id, { method: 'PATCH', body: JSON.stringify({ slideUrl: '' }) }).then(function () { toast('Olib tashlandi'); renderSlidePanel(live, id); }); };
  }
  function goSlide(live, id, idx) { idx = Math.max(0, Math.min(idx, live.slides.length - 1)); live.slideIndex = idx; var body = { slideIndex: idx }; if (live.deckId) body.deckId = live.deckId; api('/admin/webinars/' + id + '/slide', { method: 'POST', body: JSON.stringify(body) }); updateSlidePreview(live); }
  function updateSlidePreview(live) { var img = document.getElementById('slideImg'), num = document.getElementById('sNum'); if (img && live.slides[live.slideIndex]) img.src = cdn(live.slides[live.slideIndex].imageUrl); if (num) num.textContent = (live.slideIndex + 1) + ' / ' + live.slides.length; }
  function cdn(u) { return u && u.indexOf('http') === 0 ? u : (u || ''); }
  function updateLiveStats(live) {
    var s = live.stats || {}; var real = s.real || 0, extra = s.extra != null ? s.extra : (live.webinar.viewersExtra || 0), total = s.total != null ? s.total : real + extra;
    var v = document.getElementById('statViewers'); if (v) v.innerHTML = row('Real onlayn', fmt(real), 'var(--emerald)') + row('Qo\'shimcha', fmt(extra)) + '<div class="big-total"><span class="k">Jami ko\'rinadi</span><span class="v">' + fmt(total) + '</span></div>';
    var cc = document.getElementById('statConv'); if (cc) cc.innerHTML = row('CTA bosilgan', fmt(s.ctaClicks || 0)) + row('Leadlar', fmt(s.leads || 0), 'var(--amber)') + row('Chat xabarlari', fmt(s.messages || 0));
    function row(k, val, col) { return '<div class="statrow"><span style="color:var(--muted)">' + k + '</span><span class="v" style="' + (col ? 'color:' + col : '') + '">' + val + '</span></div>'; }
  }

  boot();
})();
