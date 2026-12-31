'use strict';
// THE ANDROID APP'S BRIDGE (2026-11-27, from the improvement list, F1-F3). Only acts inside the Capacitor app; on the website
// and on the PC nothing here changes anything.
//   F1  the phone's BACK button acts as Esc (BACK in menus, the pause menu in play); on the title screen a second press within
//       2 s quits. Needs the @capacitor/app plugin in android_app (until it is added, Android's default runs: the app closes).
//   F2  EXPORT SAVE in the app: with @capacitor/filesystem + @capacitor/share the save file is written and the share sheet
//       opens; without them the save is copied to the clipboard instead (an <a download> does nothing in the app).
//   F3  the game saves when the app goes to the background (appStateChange; also visibilitychange as before).
const APPB = (() => { try { return window.Capacitor && typeof Capacitor.isNativePlatform === 'function' && Capacitor.isNativePlatform(); } catch (e) { return false; } })();
// The app's pages aren't bundled, so Capacitor.Plugins stays empty: a plugin is reached through the native bridge itself
// (nativePromise / nativeCallback), when the APK carries it (its name is in Capacitor.PluginHeaders).
const appPlugin = n => {
  if (!APPB || !window.Capacitor) return null;
  if (Capacitor.Plugins && Capacitor.Plugins[n]) return Capacitor.Plugins[n];
  const H = Capacitor.PluginHeaders; if (!Array.isArray(H) || !H.some(h => h && h.name === n) || typeof Capacitor.nativePromise !== 'function') return null;
  return new Proxy({}, { get: (o, m) => m === 'then' ? undefined
    : m === 'addListener' ? (ev, cb) => Capacitor.nativeCallback(n, 'addListener', { eventName: ev }, cb)
    : opts => Capacitor.nativePromise(n, m, opts || {}) });
};
if (APPB) {
  const App = appPlugin('App');
  if (App && App.addListener) {
    let quitAt = 0;
    App.addListener('backButton', () => {
      // (F6: with the guide open, BACK closes it first)
      if (GUIDEV.el) { appGuideClose(); return; }
      const G = window.GAME; if (!G) return;
      if (G.scene === 'title' && !G.menu) {
        const t = performance.now(); if (t - quitAt < 2000 && App.exitApp) { App.exitApp(); return; }
        quitAt = t; if (G.toast) G.toast('Press back again to quit', '#c9c1a8'); return;
      }
      pressed.add('Escape'); keys.add('Escape'); setTimeout(() => keys.delete('Escape'), 60);
    });
    App.addListener('appStateChange', st => {
      if (!st || st.isActive) return;
      if (window.GAME && GAME.profile && GAME.save) { try { GAME.save(); } catch (e) {} }
      // (F5: the queued save lands now, and the app's own copy with it)
      try { saveFlush(); } catch (e) {}
      try { saveMirrorQueue(true); } catch (e) {}
    });
  }
  // F2: EXPORT SAVE
  if (typeof sfExport === 'function') {
    const base = sfExport;
    sfExport = async () => {
      const pr = GAME.profile || GAME.saved; if (!sfOk(pr)) { GAME.toast('No hero to export yet', '#c9c1a8'); return; }
      if (GAME.profile) GAME.save();
      const name = ((pr.look && pr.look.name) || 'hero').replace(/[^a-z0-9]+/gi, '_'), d = new Date(), stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      // (D5: the same compact save file as on the PC, savefile.js sfFileText)
      const file = `zenonia_${name}_lv${pr.lv}_${stamp}.json`, body = sfFileText(pr);
      const FS = appPlugin('Filesystem'), SH = appPlugin('Share');
      if (FS && SH) {
        try {
          const r = await FS.writeFile({ path: file, data: body, directory: 'CACHE', encoding: 'utf8' });
          await SH.share({ title: 'Zenonia save', text: 'My Zenonia hero', url: r.uri, dialogTitle: 'Keep your save somewhere safe' });
          GAME.toast(`Saved ${file}`, '#8fffb0'); return;
        } catch (e) { console.warn('app export', e); }
      }
      try { await navigator.clipboard.writeText(body); GAME.toast('Your save is copied: paste it into a note or a message to keep it safe', '#8fffb0'); }
      catch (e) { GAME.toast('This phone would not copy the save', '#ff8a8a'); }
    };
  }
}
// F5 (2026-11-27): THE APP'S OWN COPY OF THE SAVE. In the app the save is also written to the app's private storage with the
// Filesystem plugin (Directory DATA: zenonia_save.json, and every 10 minutes zenonia_save_prev.json too), which Android's own
// backup covers and the WebView's storage being cleared does not touch. At most every SAVEMIRROR.gap ms, and at once when the app
// goes to the background. At start-up, when the browser storage has no save, main.js appFileRestore brings it back.
// Fed only by real saves: it wraps saveGame, so a co-op guest's or a test's stubbed save (GAME.save, window.saveGame) never
// reaches it, and nothing is written while another hero is being put in place (sfUse, GET HERO). Inert outside the app.
// J4: each hero slot has its own pair of files (main.js APP_SAVE: zenonia_save.json for slot 1, zenonia_save_s2.json for slot 2...).
const SAVEMIRROR = { gap: 30000, last: 0, timer: null, json: null, busy: false, prevAt: 0, prevGap: 600000, fs: APPB ? appPlugin('Filesystem') : null };
const saveMirrorBlocked = () => { const G = window.GAME; return !G || !!G.heroMoving || (typeof heroMovedAway === 'function' && heroMovedAway()); };
function saveMirrorWrite() {
  SAVEMIRROR.timer = null;
  const json = SAVEMIRROR.json; if (!json || !SAVEMIRROR.fs || SAVEMIRROR.busy) return Promise.resolve(false);
  SAVEMIRROR.json = null;
  if (saveMirrorBlocked()) return Promise.resolve(false);
  SAVEMIRROR.busy = true; SAVEMIRROR.last = Date.now();
  const t = Date.now(), prev = t - SAVEMIRROR.prevAt > SAVEMIRROR.prevGap, opt = path => ({ path, data: json, directory: 'DATA', encoding: 'utf8' });
  return SAVEMIRROR.fs.writeFile(opt(APP_SAVE.file))
    .then(() => { SAVEMIRROR.okAt = Date.now(); if (prev) { SAVEMIRROR.prevAt = t; return SAVEMIRROR.fs.writeFile(opt(APP_SAVE.prev)); } })
    // (a failed write is tried again later, unless a newer save is already waiting)
    .then(() => true, e => { console.warn('App save copy failed', e); if (!SAVEMIRROR.json) SAVEMIRROR.json = json; return false; })
    .then(ok => { SAVEMIRROR.busy = false; if (SAVEMIRROR.json) saveMirrorQueue(document.hidden); return ok; });
}
function saveMirrorQueue(now) {
  if (!SAVEMIRROR.fs || !SAVEMIRROR.json) return;
  if (now) { clearTimeout(SAVEMIRROR.timer); SAVEMIRROR.timer = null; saveMirrorWrite(); return; }
  if (SAVEMIRROR.timer || SAVEMIRROR.busy) return;
  SAVEMIRROR.timer = setTimeout(saveMirrorWrite, Math.max(0, SAVEMIRROR.gap - (Date.now() - SAVEMIRROR.last)));
}
if (SAVEMIRROR.fs) {
  const sg = saveGame;
  saveGame = s => {
    const ok = sg(s);
    // (the text core.js has just written, reused; also when the browser storage was full, when this copy matters most)
    try { if (typeof sfOk !== 'function' || sfOk(s)) { SAVEMIRROR.json = SAVEQ.obj === s && SAVEQ.json ? SAVEQ.json : saveJson(s); saveMirrorQueue(document.hidden); } } catch (e) {}
    return ok;
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveMirrorQueue(true); });
}
// F6 (2026-11-27): THE SCREEN SLEEPS IN IDLE MENUS. The app kept the screen on all the time (MainActivity FLAG_KEEP_SCREEN_ON).
// Now it stays on only in play (the world or the arena with no menu open), in the few screens that play by themselves (a Layer
// scene, a summon, the credits) and while online with a friend; on the title, the hub and in menus the phone's own screen
// timeout applies again. Through the app's own ZenAwake plugin (MainActivity.java); an older APK without it keeps the screen on.
const AWAKE = { on: null, plug: APPB ? appPlugin('ZenAwake') : null, menus: new Set(['layerscene', 'gacha', 'credits', 'orfind']) };
if (AWAKE.plug) setInterval(() => {
  const G = window.GAME;
  const want = !!G && !document.hidden && !GUIDEV.el && (!!G.net || (!G.menu && (G.scene === 'world' || G.scene === 'arena')) || (!!G.menu && AWAKE.menus.has(G.menu.type)));
  if (want === AWAKE.on) return;
  AWAKE.on = want;
  try { Promise.resolve(AWAKE.plug.keep({ on: want })).catch(() => { AWAKE.on = null; }); } catch (e) { AWAKE.on = null; }
}, 1000);
// F6: THE GUIDE IN THE APP. The guide (the website's play/guide/, not copied into the APK) opened in "a new tab", which
// the app does not have. In the app it now opens over the game in a frame, with a CLOSE button (the phone's BACK closes it too).
const GUIDEV = { el: null, at: 0 };
function appGuideOpen(url) {
  if (GUIDEV.el) return;
  // (the guide is not inside the APK, to keep it small: the website's copy, play/guide/, is opened in the frame)
  if (window.ZCH_SITE) url = String(window.ZCH_SITE).replace(/\/?$/, '/') + 'play/' + String(url).replace(/^\.\//, '');
  if (navigator.onLine === false && window.GAME && GAME.toast) { GAME.toast('The guide needs the internet', '#c9c1a8'); return; }
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;z-index:30;background:#0c0f16;';
  const fr = document.createElement('iframe'); fr.src = url; fr.title = 'Guide';
  fr.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:#0c0f16;';
  const x = document.createElement('button'); x.textContent = 'CLOSE';
  x.style.cssText = 'position:absolute;z-index:1;right:max(10px, env(safe-area-inset-right));top:max(8px, env(safe-area-inset-top));font:700 14px "ZCH Pixel","Fredoka","Trebuchet MS",system-ui,sans-serif;' +
    'padding:8px 14px;border-radius:10px;border:1.5px solid #d8a850;background:rgba(18,12,8,0.92);color:#ffe9a8;';
  x.addEventListener('click', e => { e.stopPropagation(); appGuideClose(); });
  // (a tap on the guide is not a tap on the game)
  for (const ev of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'touchstart']) box.addEventListener(ev, e => e.stopPropagation());
  box.append(fr, x); document.body.appendChild(box); GUIDEV.el = box;
  try { if (typeof TOUCH !== 'undefined' && TOUCH.releaseAll) TOUCH.releaseAll(); } catch (e) {}
}
function appGuideClose() { if (GUIDEV.el) { GUIDEV.el.remove(); GUIDEV.el = null; } }
if (APPB) {
  const wo = window.open;
  window.open = function (url) {
    if (typeof url === 'string' && /^(\.\/)?guide\//.test(url)) { GUIDEV.at = performance.now(); appGuideOpen(url); return null; }
    return wo.apply(window, arguments);
  };
  // (the menus then say 'The guide opened in a new tab': not in the app)
  if (window.GAME && typeof GAME.toast === 'function') {
    const t0 = GAME.toast;
    GAME.toast = function (str) { if (str === 'The guide opened in a new tab' && performance.now() - GUIDEV.at < 1000) return; return t0.apply(this, arguments); };
  }
}