// LOADING HELP (2026-12-29; the user: "Update the the Apk so future stuck loading screen has a fix, example: stuck sends them to the
// website to redownload or game check for update on the loading screen and update from the loading screen").
// The first script of the page. tools/build_release.py writes it INTO index.html, so it is there even when no other file arrives, and it
// is plain old JavaScript (ES5) on purpose: a browser too old for the game must still be able to run this and say so.
//   - it watches the loading screen: how long nothing has moved, which steps went by, which errors came
//   - LOADING HELP, a small button after a while; the panel opens by itself when loading stops (LH.stall) or start-up fails
//   - in the panel: try again, check for update (and update), a fresh copy, the installed version, the website, a copy of the save, a report
//   - in the app a newer version is offered right on the loading screen; an update that will not finish gives way to the installed copy
//   - loads that never reached the title are counted (localStorage zch_load), so the next start helps sooner
// Nothing here ever writes or removes a save.
(function () {
  if (window.zchRescue) return;
  var LH = { stall: 45, offer: 25, quietOffer: 12, tick: 500, key: 'zch_load', site: function () { return window.ZCH_SITE || ''; } };
  var t0 = Date.now(), quiet = 0, best = 0, secs = 0, last = '', log = [], errs = [], btn = null, box = null, up = null, over = false, busy = false, info = null, why = '', closedAt = -1;
  function native() { try { return !!(window.Capacitor && typeof Capacitor.isNativePlatform === 'function' && Capacitor.isNativePlatform()); } catch (e) { return false; } }
  function ls(k, v) { try { if (v === undefined) return localStorage[k] === undefined ? null : localStorage[k]; if (v === null) delete localStorage[k]; else localStorage[k] = v; } catch (e) {} return null; }
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} return null; }
  function stamp(b) { var m = /-(\d{14})$/.exec(String(b || '')); return m ? m[1] : '0'; }
  // a plugin of the app: through Capacitor.Plugins when it is there, else through the bridge itself (the pages are not bundled)
  function plug(n) {
    if (!native()) return null;
    var C = window.Capacitor, H = C.PluginHeaders, i, has = false;
    if (H && H.length) for (i = 0; i < H.length; i++) if (H[i] && H[i].name === n) has = true;
    if (has && typeof C.nativePromise === 'function') return { call: function (m, o) { return C.nativePromise(n, m, o || {}); }, on: function (ev, f) { try { if (C.nativeCallback) C.nativeCallback(n, 'addListener', { eventName: ev }, f); } catch (e) {} } };
    return null;
  }
  function loadEl() { return document.getElementById('load'); }
  function bytes() { var P = window.zchProg, n = 0, k; if (P && P.got) for (k in P.got) n += P.got[k] || 0; return n; }
  function wanted() { var P = window.zchProg, n = 0, k; if (P && P.want) for (k in P.want) n += P.want[k] || 0; return n; }
  function mb(n) { return (n / 1048576).toFixed(1); }
  function limit(p, ms, say) { return new Promise(function (y, n) { var t = setTimeout(function () { n(new Error(say || 'no answer')); }, ms); p.then(function (x) { clearTimeout(t); y(x); }, function (e) { clearTimeout(t); n(e); }); }); }

  // HOW THE LAST LOADS WENT: a load counts as failed when it ran 20 s without reaching the title, or ended without a goodbye (a freeze, a crash)
  var before = null, fails = 0;
  try { before = JSON.parse(ls(LH.key) || 'null'); } catch (e) {}
  if (before) fails = (before.n || 0) + (before.s >= 20 || !before.bye ? 1 : 0);
  function note(bye) { if (!over) ls(LH.key, JSON.stringify({ n: fails, s: Math.round(secs), step: last.slice(0, 80), b: window.ZCH_BUILD || '', bye: bye ? 1 : 0 })); }

  // A FRESH COPY (?fresh=): this load takes every file from the internet again (js/boot.js reads ZCH_FRESH); the address goes back to normal at once
  if (/[?&](fresh|u)=\d/.test(location.search)) {
    if (/[?&]fresh=/.test(location.search)) window.ZCH_FRESH = 1;
    try { history.replaceState(null, '', location.pathname + (location.search.replace(/([?&])(fresh|u)=\d*&?/, '$1').replace(/[?&]$/, '')) + location.hash); } catch (e) {}
  }

  function say(e) { e = String(e || '').slice(0, 220); if (e && errs.length < 20 && errs.indexOf(e) < 0) errs.push(e); }
  function onErr(ev) {
    if (over) return;
    var t = ev && ev.target, u = t && t !== window && (t.src || t.href);
    if (u) { say('file: ' + u); if (/js\/boot\.js/.test(u)) open('the game\'s first file did not arrive'); }
    else say((ev.message || 'error') + (ev.filename ? ' @ ' + String(ev.filename).split('/').pop() + ':' + ev.lineno : ''));
  }
  function onRej(ev) { if (!over) say('promise: ' + (ev && ev.reason && (ev.reason.message || ev.reason) || '')); }
  addEventListener('error', onErr, true); addEventListener('unhandledrejection', onRej);

  // ---- looks: the loading screen's own dark box, gold edge and font
  var FONT = '"Fredoka","Trebuchet MS",system-ui,sans-serif';
  function el(tag, css, txt) { var e = document.createElement(tag); e.style.cssText = css; if (txt) e.textContent = txt; return e; }
  function button(txt, main, f) {
    var b = el('button', 'font:600 15px ' + FONT + ';min-height:44px;padding:8px 12px;border-radius:9px;border:1px solid #d8a850;cursor:pointer;background:' + (main ? '#6a4a1a' : '#241a10') + ';color:#ffe9a8;', txt);
    b.addEventListener('click', function (e) { e.stopPropagation(); f(b); }); return b;
  }
  function still(e) { var L = ['pointerdown', 'mousedown', 'touchstart', 'keydown'], i; for (i = 0; i < L.length; i++) e.addEventListener(L[i], function (v) { v.stopPropagation(); }); }
  function atLine() { var a = why || last || 'the start', g = bytes(), w = wanted(); return 'At: ' + a + (g && w > g && !/world|\(/.test(a) ? ' · ' + mb(g) + ' of ' + mb(w) + ' MB' : ''); }

  function offer() {
    if (btn || box || over || !document.body) return;
    btn = button('Loading help', false, function () { open(''); });
    btn.id = 'zchHelp'; btn.style.cssText += 'position:fixed;z-index:70;left:max(12px, env(safe-area-inset-left));bottom:max(12px, env(safe-area-inset-bottom));background:rgba(18,12,8,0.94);';
    still(btn); document.body.appendChild(btn);
  }
  function close() { if (box) { box.wrap.parentNode && box.wrap.parentNode.removeChild(box.wrap); box = null; } closedAt = secs; quiet = 0; why = ''; offer(); }
  function tell(t, bad) { if (box) { box.say.textContent = t; box.say.style.color = bad ? '#ffb0a0' : '#bfe8ff'; } }

  function open(w) {
    if (over || !document.body) return;
    if (w) { why = String(w).slice(0, 160); say('stopped: ' + why); }
    if (box) { box.at.textContent = atLine(); return; }
    if (btn) { btn.parentNode.removeChild(btn); btn = null; }
    var wrap = el('div', 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:80;display:flex;align-items:center;justify-content:center;background:rgba(6,5,12,0.55);');
    wrap.id = 'zchHelpBox';
    var card = el('div', 'box-sizing:border-box;width:min(560px, calc(100vw - 24px));max-width:96%;max-height:96%;overflow:auto;padding:14px 16px;border-radius:12px;border:1.5px solid #d8a850;background:#120c08;box-shadow:0 4px 18px rgba(0,0,0,0.55);font:600 15px ' + FONT + ';color:#fff4d8;text-align:center;');
    var head = el('div', 'font-size:18px;color:#ffd27a;', w ? 'Loading has stopped' : 'Loading help');
    var sub = el('div', 'margin:2px 0 4px;', fails && !w ? 'Loading did not finish last time. Nothing here changes your save.' : 'Nothing here changes your save.');
    var at = el('div', 'font-size:13px;color:#e6dcc0;overflow-wrap:anywhere;', atLine());
    var line = el('div', 'font-size:14px;min-height:20px;margin:6px 0 8px;overflow-wrap:anywhere;color:#bfe8ff;'); line.setAttribute('aria-live', 'polite');
    var grid = el('div', 'display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;');
    box = { wrap: wrap, at: at, say: line, stopped: !!w };
    grid.appendChild(button('Try again', true, again));
    box.upd = button('Check for update', false, function () { if (info && info.newer) update(tell, box.upd); else check(); }); grid.appendChild(box.upd);
    if (native() && window.ZCH_LIVE) grid.appendChild(button('Play the installed version', false, function () { installed(false); }));
    grid.appendChild(button('Load a fresh copy', false, fresh));
    if (LH.site()) grid.appendChild(button(native() ? 'Get the app from the website' : 'Open the website', false, website));
    grid.appendChild(button('Keep a copy of my save', false, copySave));
    grid.appendChild(button('Send a report', false, report));
    var wait = button('Keep waiting', false, close); grid.appendChild(wait); if (grid.childNodes.length % 2) wait.style.gridColumn = '1 / -1';
    card.appendChild(head); card.appendChild(sub); card.appendChild(at); card.appendChild(line); card.appendChild(grid); wrap.appendChild(card); still(wrap);
    document.body.appendChild(wrap);
    if (info && info.newer) check(); else if (w) check(true);
  }

  // ---- what the buttons do
  function go(q) { note(true); location.replace(location.origin + location.pathname + (q ? '?' + q : '')); }
  function again() { note(true); location.reload(); }
  function website() { tell(native() ? 'Opening the website. Install the new app over this one: do not remove this one first, so your hero stays.' : 'Opening the website…'); setTimeout(function () { location.href = LH.site(); }, 900); }
  // the app's own copy of the game, for this session (js/boot.js); an app from before this file only knows zch_live_bad
  function installed(auto) { ss('zch_installed', auto ? 'auto' : '1'); if (!window.ZCH_CAN_INST && window.ZCH_LIVE) ls('zch_live_bad', window.ZCH_LIVE); again(); }
  // everything the game downloaded is let go of (never the save), then loaded again from the internet
  function fresh() {
    if (busy) return; busy = true; tell('Clearing the downloaded files. Your save is not touched…');
    var jobs = [];
    try { if (window.caches) jobs.push(caches.keys().then(function (K) { return Promise.all(K.filter(function (k) { return /^zch-/.test(k); }).map(function (k) { return caches['delete'](k); })); })); } catch (e) {}
    try { if (navigator.serviceWorker && !native()) jobs.push(navigator.serviceWorker.getRegistration().then(function (r) { return r && r.unregister(); })); } catch (e) {}
    ls('zch_nobundle', null); ls('zch_live_bad', null); ss('zch_installed', null);
    var f = function () { go('fresh=' + Date.now()); };
    limit(Promise.all(jobs), 5000).then(f, f);
  }
  // is there a newer version? (version.json, tools/build_site.py: build = the website's game, apk_build = the app to install)
  function ask() {
    if (!LH.site() || !window.ZCH_BUILD) return Promise.reject(new Error('no website'));
    return limit(fetch(LH.site() + 'version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }), 12000).then(function (v) {
      var app = native(), mine = app ? window.ZCH_APK_BUILD || window.ZCH_BUILD : window.ZCH_BUILD, new_ = app ? v.apk_build : v.build;
      info = { v: v, app: app, build: new_, newer: stamp(new_) > stamp(mine) }; return info;
    });
  }
  function check(quietly) {
    if (!quietly) tell('Looking for a newer version…');
    ask().then(function (I) {
      if (!box) return;
      if (I.newer) { box.upd.textContent = I.app ? 'Update now' + (I.v.mb ? ' (' + I.v.mb + ' MB)' : '') : 'Open the new version'; box.upd.style.background = '#6a4a1a'; tell('A newer version is ready.'); }
      else if (!quietly) tell('You already have the newest version.');
    }, function () { if (!quietly) tell(navigator.onLine === false ? 'You are offline. Connect to the internet and try again.' : 'The website did not answer. Check your connection and try again.', true); });
  }
  // UPDATE: in the app the new one is downloaded here and Android's own install screen opens; on the website the page simply opens anew
  function update(out, b) {
    if (!info || busy) return;
    if (!info.app) { go('u=' + Date.now()); return; }
    var P = plug('ZenInstall'), url = LH.site() + (info.v.apk || 'zenonia-card-hunters.apk');
    if (!P) { out('Opening the download…'); location.href = url; return; }
    busy = true; b.disabled = true; b.style.opacity = '0.6'; out('Downloading the new version…');
    var back = function (t) { busy = false; b.disabled = false; b.style.opacity = '1'; if (t) b.textContent = t; };
    P.on('progress', function (d) { if (busy && d && d.total > 0) { quiet = 0; out('Downloading the new version… ' + Math.floor(100 * d.got / d.total) + '%'); } });
    P.call('install', { url: url }).then(function (r) {
      if (r && r.needsPermission) { back('Install'); out('Allow installs from Zenonia, come back here, then tap Install.'); }
      else { back('Install'); out('Tap Install on the next screen. Your hero stays.'); }
    }, function () { back('Go on'); out('The download stopped. Tap Go on to carry on where it was.', true); });
  }
  // the save, as the same file EXPORT SAVE makes (js/savefile.js), so IMPORT SAVE reads it
  function copySave() {
    var base = 'zenonia_card_hunters_v1', slot = +ls('zch_slot') || 1, keys = [base + (slot > 1 ? '_s' + slot : ''), base, base + '_s2', base + '_s3'], raw = null, i;
    for (i = 0; i < keys.length && !raw; i++) raw = ls(keys[i]);
    if (!raw) { tell('No hero was found on this device to copy.', true); return; }
    var d = new Date(), two = function (n) { return (n < 10 ? '0' : '') + n; }, name = 'zenonia_save_' + d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) + '.json';
    var body = '{"zenoniaSave":1,"at":' + Date.now() + ',"profile":' + raw + '}', FS = plug('Filesystem'), SH = plug('Share');
    var clip = function () { try { navigator.clipboard.writeText(body).then(function () { tell('Your save is copied. Paste it into a note to keep it safe.'); }, function () { tell('This device would not copy the save.', true); }); } catch (e) { tell('This device would not copy the save.', true); } };
    if (native()) {
      if (!FS || !SH) { clip(); return; }
      tell('Choose where to keep it…');
      FS.call('writeFile', { path: name, data: body, directory: 'CACHE', encoding: 'utf8' }).then(function (r) { return SH.call('share', { title: 'Zenonia save', url: r.uri, dialogTitle: 'Keep your save somewhere safe' }); }).then(function () { tell('Saved: ' + name); }, function (e) { if (/cancel/i.test(e && e.message || '')) tell(''); else clip(); });
      return;
    }
    try { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); tell('Saved: ' + name + ' (in your downloads)'); } catch (e) { clip(); }
  }
  // A REPORT (only on a tap): the steps, the errors and the device, never the hero or a name. The game server keeps it 14 days
  // under a code, like a lag report (js/lagreport.js); python tools/lag_fetch.py CODE prints it.
  function report() {
    var srv = window.ZCH_SERVER || (window.ZCH_BUILD ? '' : location.origin); if (!srv || busy) { if (!srv) tell('Reports need the game\'s website or app.', true); return; }
    busy = true; tell('Sending… the server may need a minute to wake up.');
    var c = navigator.connection || {}, N = navigator, S = { why: why, step: last, secs: Math.round(secs), quiet: Math.round(quiet), fails: fails, before: before, got: bytes(), want: wanted(), log: log.slice(-40), errs: errs, online: N.onLine, conn: [c.type || '', c.effectiveType || '', c.saveData ? 'saver' : ''].join(' '), sw: !!(N.serviceWorker && N.serviceWorker.controller), bad: ls('zch_live_bad'), nobundle: ls('zch_nobundle'), old: old(), hero: 0 };
    ['', '_s2', '_s3'].forEach(function (k) { var r = ls('zenonia_card_hunters_v1' + k); if (r) S.hero += r.length; });
    var send = function () {
      var body = JSON.stringify({ v: 1, build: window.ZCH_BUILD || 'dev', live: window.ZCH_LIVE || '', apk: window.ZCH_APK_BUILD || '', at: new Date().toISOString(), app: native(), device: { ua: N.userAgent, scr: screen.width + 'x' + screen.height, view: innerWidth + 'x' + innerHeight, dpr: window.devicePixelRatio, cores: N.hardwareConcurrency, mem: N.deviceMemory }, set: {}, sum: { stuck: S }, hitches: [] });
      limit(fetch(srv.replace(/\/$/, '') + '/lag/report', { method: 'POST', body: body }).then(function (r) { return r.json(); }), 70000).then(function (j) { busy = false; if (!j || !j.code) throw 0; tell('Report sent. Its code is ' + j.code + ': please pass it on.'); })['catch'](function () { busy = false; tell('The report could not be sent. A photo of this screen helps just as much.', true); });
    };
    var est = N.storage && N.storage.estimate ? limit(N.storage.estimate(), 3000) : Promise.resolve(null);
    est.then(function (q) { if (q) S.room = [Math.round(q.usage / 1048576), Math.round(q.quota / 1048576)]; send(); }, send);
  }
  // can this browser run the game at all? (the game's files use ?? and ?., Chrome 80 and up)
  function old() { try { new Function('a', 'return a?.b ?? 1'); return false; } catch (e) { return e instanceof SyntaxError; } }

  // ---- THE APP: a newer version is offered on the loading screen itself (LATER keeps quiet about that version, as on the title: js/appupdate.js)
  function appCard(I) {
    if (over) return;
    if (window.ZCH_ASKING || (!window.ZCH_CAN_INST && secs < 10)) { setTimeout(function () { appCard(I); }, 500); return; }   // (one question at a time: the one about mobile data first)
    if (up || over || ls('zch_update_later') === I.build) return;
    up = el('div', 'position:fixed;z-index:75;right:max(12px, env(safe-area-inset-right));top:max(10px, env(safe-area-inset-top));display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;max-width:min(280px, calc(100vw - 24px));padding:8px 12px;box-sizing:border-box;border-radius:12px;border:1.5px solid #d8a850;background:rgba(18,12,8,0.95);font:600 14px ' + FONT + ';color:#fff4d8;text-align:center;');
    up.id = 'appUpdate';   // (the title's card, js/appupdate.js, does not come beside it)
    var t = el('div', 'width:100%;', 'New version ready' + (I.v.mb ? ' · ' + I.v.mb + ' MB' : '')), out = function (x) { t.textContent = x; if (box) tell(x); };
    var g = button('Update', true, function (b) { update(out, b); }), l = button('Later', false, function () { ls('zch_update_later', I.build); if (up) up.parentNode.removeChild(up); up = null; });
    up.appendChild(t); up.appendChild(g); up.appendChild(l); still(up); document.body.appendChild(up);
  }

  function done() {
    if (over) return; over = true; clearInterval(timer); ls(LH.key, null);
    removeEventListener('error', onErr, true); removeEventListener('unhandledrejection', onRej);
    if (btn) btn.parentNode.removeChild(btn); if (box) box.wrap.parentNode.removeChild(box.wrap); btn = box = null;
    if (up && !busy) { up.parentNode.removeChild(up); up = null; }   // (a download under way keeps its card; else the title's own card takes over)
    beat(true);
    if (ss('zch_installed') === 'auto') setTimeout(function () { ss('zch_installed', '1'); try { GAME.toast('The update would not finish loading, so this is the installed version', '#ffe9a8'); } catch (e) {} }, 1500);
  }
  // the app's native side (ZenRescuePlugin.java) hears that the page is alive; when it hears nothing, it shows its own help
  var R = null, beatAt = 0;
  function beat(end) { if (!R) R = plug('ZenRescue'); if (!R) return; try { R.call(end ? 'done' : 'beat', { step: last })['catch'](function () {}); } catch (e) {} }

  var prev = Date.now();
  function tick() {
    var now = Date.now(), dt = Math.min(1.5, (now - prev) / 1000), L = loadEl(), t; prev = now;
    if (!L) { if (window.GAME && GAME.scene) done(); return; }   // (the title is up)
    if (now - beatAt > 2000) { beatAt = now; beat(); note(false); }
    if (document.hidden) return;
    secs += dt; quiet += dt;   // (a long piece of work counts as one short step: only a page that could move and does not is stuck)
    t = String(L.textContent || '');
    // (only what really moves forward counts: more bytes than ever before, or another step. A file asked for again and again,
    // 'Loading… (retrying x)', starts its bytes from nothing each time and is not progress)
    best = Math.max(best, bytes());
    var again_ = /\(retrying/.test(t), key = (again_ ? tick.text : t) + '|' + best; if (!again_) tick.text = t;
    if (t.replace(/\d+/g, '#') !== last.replace(/\d+/g, '#')) { log.push(Math.round(secs) + 's ' + t.slice(0, 80)); if (log.length > 80) log.shift(); }
    last = t;
    if (key !== tick.key) {
      tick.key = key; quiet = 0;
      if (box && box.stopped && !why) { box.wrap.parentNode.removeChild(box.wrap); box = null; }   // (it moved on by itself)
    }
    if (box) { box.at.textContent = atLine(); return; }
    if (window.ZCH_ASKING) { quiet = 0; return; }   // (js/boot.js waits for an answer about mobile data)
    if (quiet > LH.stall && !busy) {
      // the app always has a whole copy of the game inside it: an update that stops moving gives way to it
      if (native() && window.ZCH_LIVE && !ss('zch_installed')) { installed(true); return; }
      open(''); if (box) { box.stopped = true; box.wrap.firstChild.firstChild.textContent = 'Loading has stopped'; say('stopped moving at: ' + last); check(true); }
    } else if (secs > LH.offer || quiet > LH.quietOffer || fails) offer();
  }
  var timer = setInterval(tick, LH.tick);
  addEventListener('pagehide', function () { note(true); });
  document.addEventListener('visibilitychange', function () { note(document.hidden); });

  function start() {
    note(false);
    if (old()) { open('this ' + (native() ? 'phone\'s Android System WebView' : 'browser') + ' is too old for the game. Update ' + (native() ? 'Android System WebView and Chrome in the Play Store' : 'the browser') + ', then try again'); }
    else if (fails >= 2) open('');
    if (!window.ZCH_BUILD || !LH.site()) return;
    ask().then(function (I) {
      if (!I.newer || over) return;
      if (I.app) { appCard(I); return; }
      // THE WEBSITE: a page kept from before the last update asks for files that are gone. It opens anew, once for each version.
      if (ss('zch_stale') !== I.build && loadEl() && !/[?&](join|inv|invback|visit|visback)=/.test(location.search)) { ss('zch_stale', I.build); if (ss('zch_stale') === I.build) go('u=' + Date.now()); }
    }, function () {});
  }
  window.zchRescue = { open: open, fails: fails, log: log, errs: errs, state: function () { return { quiet: quiet, secs: secs, last: last, over: over, info: info, fails: fails, open: !!box }; } };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
