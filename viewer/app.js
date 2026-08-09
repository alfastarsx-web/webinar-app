/* Vebinar viewer — toza vanilla JS. Backend: /api, WebSocket: socket.io. */
(function () {
  'use strict';

  var API = '/api';
  var MAX = 300;
  var app = document.getElementById('app');

  var state = {
    mode: 'connecting', // connecting | demo | online | reconnecting
    screen: 'loading', // loading | waiting | live | ended | error
    demo: false,
    error: null,
    sessionToken: null,
    webinar: null,
    viewerName: 'Siz',
    messages: [],
    pinned: null,
    viewers: null,
    ctas: [],
    slides: [],
    blocked: false,
    ctaDone: {},
    wheel: null, // { enabled, opensAt, segments, alreadySpun, result }
    rsvp: null, // { answered, attending }
  };

  var socket = null;
  var heartbeatTimer = null;
  var wheelTimer = null;
  var demoTimers = [];
  var atBottom = true;
  var newCount = 0;

  // ---------- Utils ----------
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  }
  function fmtCount(n) { return Number(n || 0).toLocaleString('ru-RU'); }
  function qs(name) { return new URLSearchParams(location.search).get(name); }
  function $(sel) { return app.querySelector(sel); }

  async function api(path, opts) {
    opts = opts || {};
    var headers = { 'Content-Type': 'application/json' };
    if (state.sessionToken) headers['x-viewer-token'] = state.sessionToken;
    Object.assign(headers, opts.headers || {});
    var res = await fetch(API + path, Object.assign({}, opts, { headers: headers }));
    if (!res.ok) { var b = await res.json().catch(function () { return {}; }); throw new Error(b.message || res.statusText); }
    return res.json();
  }

  // ---------- Entry ----------
  function readEntry() {
    var id = null;
    var m = location.pathname.match(/\/w\/([^/]+)/);
    if (m) id = decodeURIComponent(m[1]);
    if (!id) id = qs('w');
    // Ilova iframe'idan: name, userId va telefon querydan keladi
    return { webinarId: id, token: qs('token'), name: qs('name'), userId: qs('userId') || qs('uid') || qs('user_id'), phone: qs('phone') || qs('tel') };
  }
  function stripToken() {
    var u = new URL(location.href);
    if (u.searchParams.has('token')) { u.searchParams.delete('token'); history.replaceState({}, '', u.toString()); }
  }

  function deviceType() { return /android/i.test(navigator.userAgent) ? 'android' : /iphone|ipad|ios/i.test(navigator.userAgent) ? 'ios' : 'unknown'; }

  async function init() {
    var entry = readEntry();
    if (entry.token) return startWithToken(entry);              // mobil ilova imzolangan tokeni bilan
    if (entry.webinarId) return startGuest(entry.webinarId, entry.name, entry.userId, entry.phone); // ?w=<id>[&name=&userId=&phone=]
    return startDemo();                                          // hech narsa yo'q -> demo
  }

  async function startWithToken(entry) {
    try {
      var ex = await api('/auth/webview', { method: 'POST', body: JSON.stringify({ token: entry.token, deviceType: deviceType() }) });
      stripToken();
      await startReal(ex);
    } catch (e) { state.screen = 'error'; state.error = e.message; render(); }
  }

  async function startGuest(webinarId, name, userId, phone) {
    try {
      var body = { webinarId: webinarId, deviceType: deviceType() };
      if (userId) body.userId = userId;                          // ilova foydalanuvchisi
      else { var g = localStorage.getItem('wv_guest'); if (g) body.userId = g; } // anonim mehmon (barqaror)
      if (name) body.name = name;
      if (phone) body.phone = phone;                             // hisobotlar uchun (querydan)
      var ex = await api('/auth/guest', { method: 'POST', body: JSON.stringify(body) });
      if (!userId && ex.userId) localStorage.setItem('wv_guest', ex.userId);
      await startReal(ex);
    } catch (e) { state.screen = 'error'; state.error = e.message; render(); }
  }

  async function startReal(ex) {
    state.sessionToken = ex.sessionToken;
    state.viewerName = ex.viewer && ex.viewer.name || 'Siz';
    var results = await Promise.all([
      api('/webinars/' + ex.webinarId),
      api('/webinars/' + ex.webinarId + '/messages').catch(function () { return { items: [], pinned: null }; }),
      api('/webinars/' + ex.webinarId + '/cta').catch(function () { return []; }),
      api('/webinars/' + ex.webinarId + '/slides').catch(function () { return { pages: [] }; }),
      api('/webinars/' + ex.webinarId + '/wheel').catch(function () { return null; }),
      api('/webinars/' + ex.webinarId + '/rsvp').catch(function () { return null; }),
    ]);
    state.webinar = results[0];
    state.messages = results[1].items || [];
    state.pinned = results[1].pinned || null;
    state.ctas = results[2] || [];
    state.slides = (results[3] && results[3].pages) || [];
    state.wheel = results[4];
    state.rsvp = results[5];
    state.mode = 'connecting';
    connect(ex.webinarId);
    applyScreen();
    render();
  }

  function applyScreen() {
    var w = state.webinar;
    if (!w) { state.screen = 'loading'; return; }
    if (w.status === 'ended') state.screen = 'ended';
    else if (w.status === 'live') state.screen = 'live';
    else state.screen = 'waiting';
  }

  // ---------- Socket ----------
  function connect(webinarId) {
    if (socket) socket.disconnect();
    socket = io('/', { path: '/socket.io', transports: ['websocket'], auth: { role: 'viewer', token: state.sessionToken, webinarId: webinarId }, reconnection: true, reconnectionDelay: 1000, reconnectionDelayMax: 30000 });
    socket.on('connect', function () { state.mode = 'online'; updateStatus(); });
    socket.io.on('reconnect_attempt', function () { state.mode = 'reconnecting'; render(); });
    socket.on('disconnect', function () { state.mode = 'reconnecting'; if (heartbeatTimer) clearInterval(heartbeatTimer); render(); });
    socket.on('chat:message', function (m) { onMessage(m); });
    socket.on('chat:delete', function (d) { state.messages = state.messages.filter(function (m) { return m.id !== d.messageId; }); if ($('#chatList')) renderChatList(); });
    socket.on('chat:pin', function (d) { state.pinned = d.message; if ($('#pinnedWrap')) renderPinned(); });
    socket.on('chat:mode', function (d) { if (state.webinar) { state.webinar.chatMode = d.mode; state.webinar.chatSlowSeconds = d.slowSeconds; renderInput(); } });
    socket.on('chat:rejected', function (r) { showReject(r); });
    socket.on('viewers:update', function (v) { state.viewers = v; updateViewers(); });
    socket.on('view:mode', function (d) { if (state.webinar) { state.webinar.viewMode = d.mode; renderContent(); } });
    socket.on('webinar:status', function (d) { if (state.webinar) { state.webinar.status = d.status; if (d.startedAt) state.webinar.startedAt = d.startedAt; applyScreen(); render(); } });
    socket.on('video:sync', function (d) { if (state.webinar) { state.webinar.recordedSync = d.recordedSync; state.webinar.startedAt = d.startedAt; state.webinar.youtubeVideoId = d.youtubeVideoId; if (state.screen === 'live') renderContent(); } });
    socket.on('presentation:url', function (d) { if (state.webinar) { state.webinar.slideUrl = d.slideUrl; if (state.screen === 'live') renderContent(); } });
    socket.on('slide:change', function (d) { onSlide(d); });
    socket.on('cta:update', function (d) { state.ctas = d.activeCtas || []; renderCta(); });
    socket.on('wheel:update', function (d) { if (!state.wheel) state.wheel = {}; state.wheel.enabled = d.enabled; state.wheel.opensAt = d.opensAt; state.wheel.segments = d.segments; renderWheel(); });
    socket.on('user:blocked', function () { state.blocked = true; renderInput(); });
    if (heartbeatTimer) clearInterval(heartbeatTimer);
    heartbeatTimer = setInterval(function () { if (socket && socket.connected) socket.emit('heartbeat'); }, 20000);
    window.addEventListener('pagehide', function () { if (socket) socket.disconnect(); });
  }

  function onMessage(m) {
    state.messages.push(m);
    if (state.messages.length > 200) state.messages = state.messages.slice(-200);
    if ($('#chatList')) appendMessage(m);
  }
  function onSlide(d) {
    if (!state.webinar) return;
    state.webinar.currentSlideIndex = d.slideIndex;
    if (d.imageUrl && !state.slides.some(function (p) { return p.pageNumber === d.slideIndex + 1; })) {
      state.slides.push({ pageNumber: d.slideIndex + 1, imageUrl: d.imageUrl });
    }
    renderContent();
  }

  // ---------- Actions ----------
  function sendMessage(text) {
    text = (text || '').trim();
    if (!text) return;
    if (state.demo) {
      onMessage({ id: 'me' + Date.now(), userId: 'me', userName: state.viewerName, text: text, isModerator: false, createdAt: new Date().toISOString() });
      return;
    }
    if (socket) socket.emit('chat:send', { text: text });
  }

  async function clickCta(cta) {
    if (state.ctaDone[cta.id]) return;
    if (cta.type === 'form') { return openForm(cta); }
    var res;
    if (state.demo) res = { ok: true, type: cta.type, message: 'Arizangiz qabul qilindi (demo)' };
    else res = await api('/webinars/' + state.webinar.id + '/cta/' + cta.id + '/click', { method: 'POST', body: JSON.stringify({}) }).catch(function (e) { return { ok: false, message: e.message }; });
    if (res.type === 'link' && res.targetUrl) window.open(res.targetUrl, '_blank', 'noopener');
    if (res.type === 'deeplink' && res.deeplinkPath) {
      if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'deeplink', path: res.deeplinkPath }));
      else location.href = res.deeplinkPath;
    }
    state.ctaDone[cta.id] = res.alreadyClicked ? '✓ Yuborilgan' : (res.message || '✓ Yuborildi');
    renderCta();
  }

  // ---------- Demo ----------
  var NAMES = ['Muhayyo', 'Akmal', 'Sobir', 'Shomurod', 'Diyora', 'Jasur', 'Malika', 'Bekzod', 'Nilufar', 'Aziz', 'Kamola', 'Rustam', 'Gulnora', 'Otabek', 'Sevara'];
  var MSGS = ['Assalomu alaykum ☺️', 'Ovoz keliyaptimi?', 'Zo‘r dars, rahmat!', 'Savol bor edi 🙋', 'B2 gacha qancha vaqt ketadi?', 'Grammatikani qanday mustahkamlaymiz?', 'Materiallar beriladimi?', 'Juda foydali 🔥', 'Toshkentdan salom!', 'Chegirma bugun tugaydimi?', 'Rahmat ustoz 🙏', 'Keyingi vebinar qachon?'];
  function rand(a) { return a[Math.floor(Math.random() * a.length)]; }

  function startDemo() {
    state.demo = true; state.mode = 'demo'; state.screen = 'live'; state.viewerName = 'Siz';
    state.webinar = {
      id: 'demo', title: 'Ingliz tilini 0 dan B2 gacha: real yo‘l xaritasi',
      speakerName: 'Sardor Xudoyberdiyev', speakerTitle: 'MyTeacher asoschisi',
      youtubeVideoId: 'dQw4w9WgXcQ', status: 'live', viewMode: 'video', currentSlideIndex: 0,
      chatMode: 'open', chatSlowSeconds: 30, videoControlMode: 'strict', accessOpen: true,
    };
    state.ctas = [{ id: 'c1', title: 'Kursga yoziling — 50% chegirma 🎁', type: 'lead' }];
    var now = Date.now();
    state.messages = [];
    for (var i = 0; i < 8; i++) state.messages.push({ id: 's' + i, userId: 'u' + i, userName: rand(NAMES), text: rand(MSGS), isModerator: false, createdAt: new Date(now - (8 - i) * 9000).toISOString() });
    state.messages.push({ id: 'smod', userId: 'mod', userName: 'Sardor', text: 'Savollaringizni yozing — efir oxirida javob beraman 👇', isModerator: true, createdAt: new Date(now - 5000).toISOString() });
    var total = 1247;
    render();
    state.viewers = { real: 42, extra: total - 42, total: total, names: NAMES.slice(0, 5) }; updateViewers();
    demoTimers.push(setInterval(function () { onMessage({ id: 'd' + Date.now(), userId: 'u' + Math.random(), userName: rand(NAMES), text: rand(MSGS), isModerator: Math.random() < 0.12, createdAt: new Date().toISOString() }); }, 3500));
    demoTimers.push(setInterval(function () {
      total += Math.floor(Math.random() * 9) - 3; total = Math.max(800, total);
      var names = NAMES.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 5);
      state.viewers = { real: 45, extra: total - 45, total: total, names: names }; updateViewers();
    }, 4000));
  }

  // ---------- Render (top-level) ----------
  function render() {
    if (state.mode === 'reconnecting' && state.screen === 'live') { /* keep layout, just banner */ }
    if (state.screen === 'loading') return renderSkeleton();
    if (state.screen === 'error') return renderError();
    if (state.screen === 'ended') return renderEnded();
    if (state.screen === 'waiting') return renderWaiting();
    return renderLive();
  }

  function renderSkeleton() {
    app.innerHTML = '<div class="statusbar glass-bar"><div class="status-left"><span class="dot"></span><span class="status-title muted">Yuklanmoqda…</span></div></div>' +
      '<div class="content-wrap"><div class="content"></div></div><div class="center"><p class="muted">Yuklanmoqda…</p></div>';
  }
  function renderError() {
    app.innerHTML = '<div class="center"><div style="font-size:40px">⚠️</div><h1>Vebinarni ochib bo‘lmadi</h1><p>' + esc(state.error || '') + '</p><button class="btn-primary" id="retry">Qayta urinish</button></div>';
    $('#retry').onclick = function () { location.reload(); };
  }
  function renderEnded() {
    app.innerHTML = statusbarHtml() + '<div class="center"><div style="font-size:40px">✅</div><h1>Vebinar yakunlandi</h1><p>' + esc(state.webinar ? state.webinar.title : '') + '</p><p>Kelganingiz uchun rahmat! 🙏</p></div>';
    wireStatus();
  }
  function renderWaiting() {
    var w = state.webinar;
    app.innerHTML = statusbarHtml() +
      '<div class="wait-top">' +
        '<div class="wait-badge">Efir hali boshlanmadi</div>' +
        '<h1 class="wait-title">' + esc(w.title) + '</h1>' +
        (w.speakerName ? '<p class="wait-speaker">Spiker: <b>' + esc(w.speakerName) + '</b>' + (w.speakerTitle ? ', ' + esc(w.speakerTitle) : '') + '</p>' : '') +
        '<div class="countdown" id="cd"></div>' +
        '<div id="rsvpBlock"></div>' +
      '</div>' +
      '<div class="chat"><div class="chat-head">💬 Suhbat — efirgacha muhokama qiling</div><div id="pinnedWrap"></div>' +
        '<div class="chat-scroll"><div class="chat-list" id="chatList"></div></div>' +
        '<div class="inputbar" id="inputbar"></div></div>';
    wireStatus();
    if (w.scheduledAt) startCountdown(new Date(w.scheduledAt).getTime());
    renderRsvp(); renderPinned(); renderChatList(); renderInput();
    var list = $('#chatList');
    if (list) list.addEventListener('scroll', function () {
      var dist = list.scrollHeight - list.scrollTop - list.clientHeight;
      atBottom = dist < 60; if (atBottom) { newCount = 0; hideNewBtn(); }
    });
    scrollBottom();
    startWaitingPulse();
  }

  // Kutish xonasini jonli ko'rsatish: haqiqiy qoldirilgan xabarlarni "typing…"
  // effekti bilan navbatma-navbat qayta ko'rsatib turadi (soxta xabar to'qilmaydi).
  var waitingPulse = null, pulseIdx = 0;
  function stopWaitingPulse() { if (waitingPulse) { clearInterval(waitingPulse); waitingPulse = null; } }
  function startWaitingPulse() {
    stopWaitingPulse();
    waitingPulse = setInterval(function () {
      if (state.screen !== 'waiting') { stopWaitingPulse(); return; }
      var list = $('#chatList'); if (!list) return;
      var pool = state.messages.filter(function (m) { return !m.system && !m.isAnnouncement && m.text; });
      if (pool.length < 2) return; // aylantirish uchun kamida 2 ta haqiqiy xabar
      var m = pool[pulseIdx % pool.length]; pulseIdx++;
      var typing = document.createElement('div');
      typing.className = 'msg typing';
      typing.innerHTML = '<span class="name other">' + esc(m.userName) + '</span><span class="dots"><i></i><i></i><i></i></span>';
      list.appendChild(typing); if (atBottom) scrollBottom();
      setTimeout(function () {
        if (!list.contains(typing)) return;
        typing.remove();
        list.insertAdjacentHTML('beforeend', msgHtml({ userName: m.userName, text: m.text, isModerator: m.isModerator }));
        while (list.children.length > 40) list.removeChild(list.firstChild);
        if (atBottom) scrollBottom();
      }, 900 + Math.random() * 700);
    }, 3200 + Math.random() * 1600);
  }

  function renderRsvp() {
    var box = $('#rsvpBlock'); if (!box) return;
    var r = state.rsvp;
    if (r && r.answered) {
      box.innerHTML = r.attending
        ? '<div class="rsvp-done yes"><div class="rsvp-emoji">✅</div><div><b>Ajoyib, sizni kutamiz!</b><div class="rsvp-note">Efir boshlanishidan oldin telefon orqali eslatamiz.</div></div></div>'
        : '<div class="rsvp-done no"><div class="rsvp-emoji">🙂</div><div><b>Rahmat!</b><div class="rsvp-note">Fikringiz o‘zgarsa, shu yerga qaytib start bosishingiz mumkin.</div></div></div>';
      return;
    }
    box.innerHTML =
      '<div class="rsvp-card">' +
      '<div class="rsvp-q">Siz shu vebinarga qatnashasizmi?</div>' +
      '<div class="rsvp-sub">"Ha" desangiz — efir oldidan telefon orqali eslatib qo‘yamiz 📞</div>' +
      '<div class="rsvp-btns"><button class="rsvp-yes" id="rsvpYes">Ha, qatnashaman</button><button class="rsvp-no" id="rsvpNo">Yo‘q</button></div>' +
      '</div>';
    $('#rsvpYes').onclick = function () { submitRsvp(true); };
    $('#rsvpNo').onclick = function () { submitRsvp(false); };
  }
  function submitRsvp(attending) {
    state.rsvp = { answered: true, attending: attending }; // optimistik
    renderRsvp();
    api('/webinars/' + state.webinar.id + '/rsvp', { method: 'POST', body: JSON.stringify({ attending: attending }) }).catch(function () {});
  }
  function startCountdown(target) {
    function tick() {
      var box = $('#cd'); if (!box) return;
      var left = Math.max(0, target - Date.now()); var s = Math.floor(left / 1000);
      var d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
      function T(v, l) { return '<div class="tbox"><div class="v">' + String(v).padStart(2, '0') + '</div><div class="l">' + l + '</div></div>'; }
      box.innerHTML = (d > 0 ? T(d, 'kun') : '') + T(h, 'soat') + T(m, 'daq') + T(ss, 'son');
    }
    tick(); if (window._cd) clearInterval(window._cd); window._cd = setInterval(tick, 1000);
  }

  function statusbarHtml() {
    var w = state.webinar; var live = w && w.status === 'live';
    var label = live ? 'JONLI EFIR' : (w && w.status === 'ended') ? 'YAKUNLANDI' : 'TEZ ORADA';
    var modeTag = state.mode === 'reconnecting' ? '<span class="muted" style="font-size:11px">• ulanmoqda…</span>' : state.mode === 'demo' ? '<span class="primary-text" style="font-size:11px">• demo</span>' : '';
    var total = state.viewers ? state.viewers.total : 0;
    return '<div class="statusbar glass-bar"><div class="status-left"><span class="dot ' + (live ? 'live' : '') + '"></span><span class="status-title">' + label + '</span>' + modeTag + '</div>' +
      '<div class="status-count"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="7" opacity="0.5"/><circle cx="12" cy="12" r="3"/></svg><b id="vc">' + fmtCount(total) + '</b> kishi</div></div>';
  }
  function wireStatus() {}

  // ---------- Live layout ----------
  function renderLive() {
    var w = state.webinar;
    app.innerHTML =
      statusbarHtml() +
      (state.mode === 'reconnecting' ? '<div class="reconnect">Ulanish yo‘qoldi. Qayta ulanmoqda…</div>' : '') +
      '<div class="content-wrap"><div class="content" id="content"></div></div>' +
      '<div class="title-block"><h1>' + esc(w.title) + '</h1>' +
        (w.speakerName ? '<p class="speaker">Spiker: <b>' + esc(w.speakerName) + '</b>' + (w.speakerTitle ? ', ' + esc(w.speakerTitle) : '') + '</p>' : '') +
        '<p class="viewers-line" id="vline"></p></div>' +
      '<div class="wheel-block" id="wheelBlock"></div>' +
      '<div class="cta-block" id="cta"></div>' +
      '<div class="chat"><div class="chat-head">💬 Jonli chat</div><div id="pinnedWrap"></div>' +
        '<div class="chat-scroll"><div class="chat-list" id="chatList"></div></div>' +
        '<div class="inputbar" id="inputbar"></div></div>';
    renderContent(); renderCta(); renderWheel(); renderPinned(); renderChatList(); renderInput(); updateViewers();
    var list = $('#chatList');
    list.addEventListener('scroll', function () {
      var dist = list.scrollHeight - list.scrollTop - list.clientHeight;
      atBottom = dist < 60; if (atBottom) { newCount = 0; hideNewBtn(); }
    });
    scrollBottom();
  }

  function renderContent() {
    var c = $('#content'); if (!c) return;
    var w = state.webinar; var mode = w.viewMode;
    var vid = w.youtubeVideoId;
    var slideImg = null; var found = state.slides.filter(function (p) { return p.pageNumber === w.currentSlideIndex + 1; })[0];
    if (found) slideImg = found.imageUrl;
    var showSlide = mode === 'slide' || mode === 'split';
    var html = '';
    if (showSlide) {
      if (w.slideUrl) {
        // HTML prezentatsiya — havola iframe'da (PDF o'rniga)
        html += '<div class="slide-layer" style="background:#fff;' + (mode === 'split' ? 'bottom:33%' : '') + '">' +
          '<iframe class="html-deck" src="' + esc(w.slideUrl) + '" sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-presentation" allow="autoplay; fullscreen; encrypted-media" referrerpolicy="no-referrer"></iframe></div>';
      } else {
        html += '<div class="slide-layer" style="' + (mode === 'split' ? 'bottom:33%' : '') + '">' +
          (slideImg ? '<img src="' + esc(slideImg) + '" alt="">' : '<span class="muted">Slayd tez orada</span>') +
          (state.slides.length ? '<div class="slide-num">' + (w.currentSlideIndex + 1) + ' / ' + state.slides.length + '</div>' : '') + '</div>';
      }
    }
    var videoCls = mode === 'video' ? '' : mode === 'split' ? 'video-pip' : 'video-hidden';
    var syncMode = vid && w.recordedSync && w.status === 'live' && w.startedAt;
    if (syncMode) {
      // Avtovebinar: yozib olingan video efirdek sinxron (pozitsiya = hozir - startedAt).
      html += '<div class="' + videoCls + '" style="position:absolute;inset:' + (mode === 'video' ? '0' : 'auto') + '">' +
        '<div id="ytsync"></div>' +
        '<div class="video-overlay"></div>' +
        '<button class="unmute-btn" id="unmuteBtn">🔊 Ovozni yoqish</button>' +
        '</div>';
      c.innerHTML = html;
      initSyncedPlayer(vid, new Date(w.startedAt).getTime());
      return;
    }
    destroySyncedPlayer();
    if (vid) {
      var origin = encodeURIComponent(location.origin);
      var controls = w.videoControlMode === 'free' ? 1 : 0;
      var src = 'https://www.youtube-nocookie.com/embed/' + vid + '?autoplay=1&playsinline=1&rel=0&modestbranding=1&controls=' + controls + '&enablejsapi=1&origin=' + origin + '&iv_load_policy=3&fs=0';
      html += '<div class="' + videoCls + '" style="position:absolute;inset:' + (mode === 'video' ? '0' : 'auto') + '">' +
        '<iframe src="' + src + '" title="Vebinar" allow="autoplay; encrypted-media; picture-in-picture" frameborder="0"></iframe>' +
        (w.videoControlMode === 'strict' ? '<div class="video-overlay"></div>' : '') + '</div>';
    } else if (!showSlide) {
      html = '<div class="content-placeholder">Video hali ulanmagan</div>';
    }
    c.innerHTML = html;
  }

  // ---------- Avtovebinar: sinxron YouTube pleer ----------
  var ytPlayer = null, ytSyncTimer = null, ytReadyCbs = [], ytCurrentVid = null;
  function loadYT(cb) {
    if (window.YT && window.YT.Player) return cb();
    ytReadyCbs.push(cb);
    if (window.__ytLoading) return;
    window.__ytLoading = true;
    var prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () { if (prev) prev(); ytReadyCbs.forEach(function (f) { f(); }); ytReadyCbs = []; };
    var s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s);
  }
  function offsetSec(startMs) { return (Date.now() - startMs) / 1000; }
  function destroySyncedPlayer() {
    if (ytSyncTimer) { clearInterval(ytSyncTimer); ytSyncTimer = null; }
    if (ytPlayer && ytPlayer.destroy) { try { ytPlayer.destroy(); } catch (e) {} }
    ytPlayer = null; ytCurrentVid = null;
  }
  function initSyncedPlayer(vid, startMs) {
    destroySyncedPlayer();
    ytCurrentVid = vid;
    loadYT(function () {
      var el = document.getElementById('ytsync'); if (!el || ytCurrentVid !== vid) return;
      ytPlayer = new YT.Player('ytsync', {
        videoId: vid,
        playerVars: { autoplay: 1, controls: 0, disablekb: 1, modestbranding: 1, rel: 0, playsinline: 1, fs: 0, iv_load_policy: 3, mute: 1, origin: location.origin },
        events: {
          onReady: function (e) {
            e.target.mute(); // ovozsiz avtoplay ishonchli ishlaydi; user tugma bilan yoqadi
            seekToLive(e.target, startMs); e.target.playVideo();
            startSyncLoop(startMs);
            var ub = document.getElementById('unmuteBtn');
            if (ub) ub.onclick = function () { try { ytPlayer.unMute(); ytPlayer.setVolume(100); } catch (e2) {} ub.style.display = 'none'; };
          },
          onStateChange: function (e) {
            if (e.data === 1 /*playing*/) { var ub = document.getElementById('unmuteBtn'); if (ub && ytPlayer && ytPlayer.isMuted && !ytPlayer.isMuted()) ub.style.display = 'none'; }
            if (e.data === 2 /*paused*/) { var dur = ytPlayer.getDuration ? ytPlayer.getDuration() : 0; if (!dur || offsetSec(startMs) < dur - 1) ytPlayer.playVideo(); }
          },
        },
      });
    });
  }
  function seekToLive(p, startMs) {
    var dur = p.getDuration ? p.getDuration() : 0;
    var exp = offsetSec(startMs);
    p.seekTo(dur && exp >= dur ? dur : Math.max(0, exp), true);
  }
  function startSyncLoop(startMs) {
    if (ytSyncTimer) clearInterval(ytSyncTimer);
    ytSyncTimer = setInterval(function () {
      if (!ytPlayer || !ytPlayer.getCurrentTime) return;
      var dur = ytPlayer.getDuration ? ytPlayer.getDuration() : 0;
      var exp = offsetSec(startMs);
      if (dur && exp >= dur - 0.5) { // video tugadi
        clearInterval(ytSyncTimer); ytSyncTimer = null;
        if (ytPlayer.pauseVideo) ytPlayer.pauseVideo();
        return;
      }
      var cur = ytPlayer.getCurrentTime();
      if (Math.abs(cur - exp) > 1.8) ytPlayer.seekTo(exp, true); // drift tuzatish
      if (ytPlayer.getPlayerState && ytPlayer.getPlayerState() !== 1 && ytPlayer.playVideo) ytPlayer.playVideo();
    }, 3000);
  }

  function renderCta() {
    var box = $('#cta'); if (!box) return;
    box.innerHTML = '';
    state.ctas.forEach(function (cta) {
      var done = state.ctaDone[cta.id];
      var b = document.createElement('button');
      b.className = 'cta-btn' + (done ? ' done' : '');
      b.innerHTML = (done ? '' : '<span class="cta-deplete"></span>') + '<span class="cta-label">' + esc(done || cta.title) + '</span>';
      if (!done) b.onclick = function () { clickCta(cta); };
      box.appendChild(b);
    });
  }

  // ---------- Omad barabani (prize wheel) ----------
  function fmtCountdown(ms) {
    var t = Math.max(0, Math.floor(ms / 1000));
    var m = Math.floor(t / 60), s = t % 60;
    return (m < 100 ? String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0');
  }
  function renderWheel() {
    var box = $('#wheelBlock'); if (!box) return;
    if (wheelTimer) { clearInterval(wheelTimer); wheelTimer = null; }
    var w = state.wheel;
    if (!w || !w.enabled || !(w.segments && w.segments.length > 1)) { box.innerHTML = ''; return; }
    var opensMs = w.opensAt ? new Date(w.opensAt).getTime() : 0;
    var spun = w.alreadySpun;

    function paint() {
      if (!document.body.contains(box)) { if (wheelTimer) { clearInterval(wheelTimer); wheelTimer = null; } return; }
      var now = Date.now();
      var locked = opensMs && now < opensMs;
      var label, sub, cls = 'wheel-btn';
      if (spun) {
        var won = w.result && w.result.won;
        cls += ' done';
        label = won ? 'Siz yutdingiz: ' + esc(w.result.prizeTitle) : 'Siz ishtirok etdingiz';
        sub = won ? '🎉 Tabriklaymiz!' : 'Keyingi barabanda omad tilaymiz';
      } else if (locked) {
        label = 'Omad barabani';
        sub = 'Ochilishiga ' + fmtCountdown(opensMs - now) + ' qoldi';
      } else {
        label = 'Barabanni aylantirish';
        sub = 'Sovrinni yutib oling! 🎁';
      }
      box.innerHTML = '<button class="' + cls + (locked && !spun ? ' locked' : '') + '" id="wheelBtn">' +
        '<span class="wheel-sticker">🎡</span>' +
        '<span class="wheel-txt"><span class="wheel-main">' + label + '</span><span class="wheel-sub">' + sub + '</span></span>' +
        (!spun && !locked ? '<span class="wheel-go">▶</span>' : '') + '</button>';
      var btn = $('#wheelBtn');
      if (btn && !spun && !locked) btn.onclick = openWheelModal;
    }
    paint();
    if (opensMs && Date.now() < opensMs && !spun) {
      wheelTimer = setInterval(function () {
        if (Date.now() >= opensMs) { clearInterval(wheelTimer); wheelTimer = null; }
        paint();
      }, 1000);
    }
  }

  function openWheelModal() {
    var w = state.wheel; if (!w || !w.segments) return;
    var segs = w.segments;
    var ov = document.createElement('div');
    ov.className = 'wheel-modal';
    ov.innerHTML =
      '<div class="wheel-card glass">' +
      '<button class="wheel-close" id="wClose">✕</button>' +
      '<h2 class="wheel-title">🎡 Omad barabani</h2>' +
      '<div class="wheel-stage"><div class="wheel-pointer"></div><canvas id="wheelCanvas" width="560" height="560"></canvas></div>' +
      '<div class="wheel-result" id="wheelResult"></div>' +
      '<button class="wheel-spin-btn" id="wSpin">AYLANTIRISH</button>' +
      '</div>';
    document.body.appendChild(ov);
    var canvas = ov.querySelector('#wheelCanvas');
    var ctx = canvas.getContext('2d');
    var rotation = -Math.PI / 2; // pointer tepada (12 soat)
    drawWheel(ctx, segs, rotation);
    ov.querySelector('#wClose').onclick = function () { ov.remove(); };
    var spinBtn = ov.querySelector('#wSpin');
    var spinning = false;
    spinBtn.onclick = function () {
      if (spinning) return; spinning = true;
      spinBtn.disabled = true; spinBtn.textContent = 'Aylanmoqda…';
      api('/webinars/' + state.webinar.id + '/wheel/spin', { method: 'POST', body: '{}' })
        .then(function (res) {
          animateToIndex(ctx, segs, rotation, res.prizeIndex, function () {
            var r = ov.querySelector('#wheelResult');
            r.className = 'wheel-result show ' + (res.won ? 'win' : 'lose');
            r.textContent = res.message;
            spinBtn.textContent = 'Yopish'; spinBtn.disabled = false;
            spinBtn.onclick = function () { ov.remove(); };
            state.wheel.alreadySpun = true;
            state.wheel.result = { won: res.won, prizeTitle: res.prizeTitle, prizeIndex: res.prizeIndex };
            renderWheel();
          });
        })
        .catch(function (e) {
          spinning = false; spinBtn.disabled = false; spinBtn.textContent = 'AYLANTIRISH';
          var r = ov.querySelector('#wheelResult'); r.className = 'wheel-result show lose'; r.textContent = e.message || 'Xatolik';
        });
    };
  }

  function drawWheel(ctx, segs, rotation) {
    var n = segs.length, cx = 280, cy = 280, R = 264;
    var arc = (Math.PI * 2) / n;
    ctx.clearRect(0, 0, 560, 560);
    for (var i = 0; i < n; i++) {
      var a0 = rotation + i * arc, a1 = a0 + arc;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, a0, a1); ctx.closePath();
      ctx.fillStyle = segs[i].color || '#7c6cff'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3; ctx.stroke();
      // matn
      ctx.save();
      ctx.translate(cx, cy); ctx.rotate(a0 + arc / 2);
      ctx.textAlign = 'right'; ctx.fillStyle = '#fff';
      ctx.font = '600 ' + (n > 8 ? 15 : 18) + 'px -apple-system,Segoe UI,Roboto,sans-serif';
      ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 3;
      var label = segs[i].title; if (label.length > 18) label = label.slice(0, 17) + '…';
      ctx.fillText(label, R - 18, 6);
      ctx.restore();
    }
    // markaz
    ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill();
    ctx.strokeStyle = 'rgba(15,23,42,0.12)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = '22px serif'; ctx.textAlign = 'center'; ctx.shadowBlur = 0; ctx.fillStyle = '#1e293b';
    ctx.fillText('🎯', cx, cy + 8);
  }

  function animateToIndex(ctx, segs, startRot, index, done) {
    var n = segs.length, arc = (Math.PI * 2) / n;
    // Pointer tepada (-90°). index sektori markazi pointerga to'g'ri kelishi uchun:
    var targetCenter = -Math.PI / 2; // pointer burchagi
    // sektor i markazi = rotation + (i+0.5)*arc. Buni targetCenter ga tenglaymiz.
    var desired = targetCenter - (index + 0.5) * arc;
    var turns = 6; // to'liq aylanishlar
    var end = desired - turns * Math.PI * 2;
    var start = startRot;
    var total = start - end; // musbat
    var dur = 4200, t0 = Date.now(), finished = false;
    function finalize() {
      if (finished) return; finished = true;
      drawWheel(ctx, segs, end); // aniq yakuniy holat
      done();
    }
    function frame() {
      if (finished) return;
      var p = Math.min(1, (Date.now() - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3); // easeOutCubic
      drawWheel(ctx, segs, start - total * eased);
      if (p < 1) requestAnimationFrame(frame); else finalize();
    }
    requestAnimationFrame(frame);
    // Kafolat: rAF fonda to'xtasa ham (mobil/tab hidden) natija ko'rsatilsin.
    setTimeout(finalize, dur + 200);
  }

  function renderPinned() {
    var wrap = $('#pinnedWrap'); if (!wrap) return;
    if (!state.pinned) { wrap.innerHTML = ''; return; }
    wrap.innerHTML = '<div class="pinned glass"><span>📌</span><div style="min-width:0"><div class="who">' + esc(state.pinned.userName) + '</div><div class="txt">' + esc(state.pinned.text) + '</div></div></div>';
  }

  function msgHtml(m) {
    if (m.system) return '<div class="msg system">' + esc(m.text) + '</div>';
    if (m.isAnnouncement) return '<div class="msg announce"><div class="a-head">📢 E’LON</div><div class="text">' + esc(m.text) + '</div></div>';
    var self = m.userName === state.viewerName || m.userId === 'me';
    var cls = m.isModerator ? 'mod' : self ? 'self' : 'other';
    return '<div class="msg"><span class="name ' + cls + '">' + esc(m.userName) + (m.isModerator ? '<span class="badge-mod">Moderator</span>' : '') + ':</span><span class="text">' + esc(m.text) + '</span></div>';
  }
  function renderChatList() {
    var list = $('#chatList'); if (!list) return;
    list.innerHTML = state.messages.map(msgHtml).join('');
    scrollBottom();
  }
  function appendMessage(m) {
    var list = $('#chatList'); if (!list) return;
    list.insertAdjacentHTML('beforeend', msgHtml(m));
    if (atBottom) scrollBottom(); else { newCount++; showNewBtn(); }
  }
  function scrollBottom() { var l = $('#chatList'); if (l) { l.scrollTop = l.scrollHeight; atBottom = true; newCount = 0; hideNewBtn(); } }
  function showNewBtn() {
    var scroll = app.querySelector('.chat-scroll'); if (!scroll) return;
    var btn = scroll.querySelector('.new-msgs');
    if (!btn) { btn = document.createElement('button'); btn.className = 'new-msgs'; btn.onclick = scrollBottom; scroll.appendChild(btn); }
    btn.textContent = '↓ Yangi xabarlar (' + newCount + ')';
  }
  function hideNewBtn() { var b = app.querySelector('.new-msgs'); if (b) b.remove(); }

  function updateViewers() {
    var vc = $('#vc'); if (vc && state.viewers) vc.textContent = fmtCount(state.viewers.total);
    var vl = $('#vline');
    if (vl && state.viewers) {
      var names = (state.viewers.names || []).slice();
      if (state.viewerName && names.indexOf(state.viewerName) === -1) names.unshift('Siz');
      var list = names.slice(0, 4);
      var rest = Math.max(0, state.viewers.total - list.length);
      vl.innerHTML = '👀 ' + esc(list.join(', ')) + (rest > 0 ? ' va yana ' + fmtCount(rest) + ' kishi kuzatmoqda' : ' kuzatmoqda');
    }
  }
  function updateStatus() { var sb = app.querySelector('.statusbar'); if (sb) { sb.outerHTML = statusbarHtml(); updateViewers(); } }

  function renderInput() {
    var bar = $('#inputbar'); if (!bar) return;
    var w = state.webinar;
    var disabled = state.blocked || w.chatMode === 'disabled' || w.chatMode === 'readonly';
    if (w.chatMode === 'disabled') { bar.innerHTML = ''; return; }
    var hint = state.blocked ? 'Siz moderator tomonidan cheklangansiz' : w.chatMode === 'readonly' ? 'Chat faqat o‘qish uchun' : w.chatMode === 'slow' ? 'Sekin rejim' : '';
    bar.innerHTML = '<div id="reject"></div>' + (hint ? '<div class="input-hint">' + esc(hint) + '</div>' : '') +
      '<div class="input-row"><div class="input-field glass-soft"><input id="msgInput" maxlength="' + MAX + '" placeholder="' + (disabled ? '—' : 'Xabar yozing…') + '"' + (disabled ? ' disabled' : '') + '></div>' +
      '<button class="send-btn" id="sendBtn"' + (disabled ? ' disabled' : '') + '><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M3 20l18-8L3 4v6l12 2-12 2z"/></svg></button></div>';
    var input = $('#msgInput'); var btn = $('#sendBtn');
    if (input) {
      input.addEventListener('keydown', function (e) { if (e.key === 'Enter') doSend(); });
      input.addEventListener('input', function () { btn.disabled = disabled || !input.value.trim(); });
      btn.disabled = true;
    }
    if (btn) btn.onclick = doSend;
    function doSend() { if (disabled) return; var t = input.value.trim(); if (!t) return; sendMessage(t); input.value = ''; btn.disabled = true; }
  }

  function showReject(r) {
    var box = $('#reject'); if (!box) return;
    var txt = r.reason === 'too_fast' ? 'Biroz kuting…' + (r.retryAfterSeconds ? ' (' + r.retryAfterSeconds + 's)' : '')
      : r.reason === 'duplicate' ? 'Bir xil xabar takrorlanmasin'
      : r.reason === 'blocked' ? 'Siz moderator tomonidan cheklangansiz'
      : r.reason === 'readonly' ? 'Chat hozircha faqat o‘qish uchun'
      : r.reason === 'hidden' ? 'Xabar qoidalarga zid — yashirildi' : 'Xabar yuborilmadi';
    box.innerHTML = '<div class="input-reject">' + esc(txt) + '</div>';
    setTimeout(function () { if (box) box.innerHTML = ''; }, 3000);
  }

  // ---------- CTA form modal ----------
  function openForm(cta) {
    var fields = (cta.formSchema && cta.formSchema.length) ? cta.formSchema : [{ name: 'comment', label: 'Izoh' }, { name: 'city', label: 'Shahar' }];
    var overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:50;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,0.4)';
    overlay.innerHTML = '<div class="glass" style="width:100%;max-width:440px;border-radius:24px 24px 0 0;padding:20px 20px 32px" id="fm">' +
      '<h3 style="margin-bottom:12px;font-size:16px">' + esc(cta.title) + '</h3>' +
      fields.map(function (f) { return '<label style="display:block;margin-bottom:10px"><span style="font-size:12px;color:#64748b">' + esc(f.label) + '</span><input data-n="' + esc(f.name) + '" class="glass-soft" style="width:100%;border-radius:12px;padding:10px 12px;font-size:15px;outline:none;margin-top:4px"></label>'; }).join('') +
      '<button class="btn-primary" id="fmSubmit" style="width:100%;margin-top:8px">Yuborish</button></div>';
    overlay.onclick = function (e) { if (e.target === overlay) overlay.remove(); };
    document.body.appendChild(overlay);
    overlay.querySelector('#fmSubmit').onclick = async function () {
      var data = {}; overlay.querySelectorAll('input[data-n]').forEach(function (i) { data[i.getAttribute('data-n')] = i.value; });
      var res;
      if (state.demo) res = { message: 'Arizangiz qabul qilindi (demo)' };
      else res = await api('/webinars/' + state.webinar.id + '/cta/' + cta.id + '/click', { method: 'POST', body: JSON.stringify({ formData: data }) }).catch(function (e) { return { message: e.message }; });
      state.ctaDone[cta.id] = res.message || '✓ Yuborildi'; renderCta(); overlay.remove();
    };
  }

  init();
})();
