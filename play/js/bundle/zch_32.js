'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_32.js'] = 1;
// ==== js/appbridge.js ====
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
;
// ==== js/heart.js ====
'use strict';
// THE GODDESS'S HEART (2026-11-27, the user: "a level card that can be bought in the goddess store but costs absurdly high Souls;
// it has its own menu/slot that gives passives and has lines going outward from it"; chose a passive web, 5,000,000 Souls (G5, 2026-11-27: now 500,000) and
// Gemini frame art, prompts in tools/art/gemini_hollow/PROMPTS_HEART.md). A level card like the others (hollowsoul.js): no rank,
// one per hunter, grows for ever from kills. It is never cast and never goes in the deck or the level slot: it sits in its own
// HEART SLOT (pr.heartSlot), and its screen (pause menu: HEART, or its card's button) shows it in the middle of a PASSIVE WEB:
// six lines of light running outward from it, each a passive (HEART.branches), with a node on the line for every step it has
// grown. A new node lights at every level to 30, every 2 levels to 60, then every 5 for ever, going round the six lines in turn.
// Until its own frames come back from Gemini it wears the Star Ascendant's frames.
const HEART = { theme: 'heart', price: 500000, col: '#ffb8d8', key: 'heartBought',
  // (2026-11-27, the user: "the passives she gives should be focused on other things, not more damage or the same stats you can
  // already upgrade in game"): six lines that help everything else instead; their effects are hooked in at the end of this file
  branches: [
    { id: 'fortune', name: 'Fortune', per: 2, unit: '% card drops' },
    { id: 'bounty', name: 'Bounty', per: 3, unit: '% gold' },
    { id: 'wisdom', name: 'Wisdom', per: 2, unit: '% EXP' },
    { id: 'soul', name: 'Soulkeeper', per: 3, unit: '% Souls' },
    { id: 'kin', name: 'Kinship', per: 4, unit: '% level growth' },
    { id: 'harvest', name: 'Harvest', per: 3, unit: '% extra harvest' },
  ] };
HS_NAMES.heart = "Goddess's Heart"; HS_SHORT.heart = 'Heart'; HS_PALS.heart = HS_HOLY;
HS_INK.heart = { top: '#fff4fa', mid: '#ffb8d8', line: '#3a0a22' };
// (2026-11-27, the user picked "Rose night", option A of _mockups/heart_frame_options.jpg) the Heart's own frames:
// the Star's, with a rose sky, pink stars and a pixel heart in the gem (tools/make_heart_frame.py); same boxes as the Star's
HS_FRAMES.heart = { big: Object.assign({}, HS_FRAMES.star.big, { src: 'assets/card_frame_heart_pixel.png', runes: 'card_frame_heart_pixel', ink: '#fff0f6', soft: '#f0c8dc' }),
  mini: Object.assign({}, HS_FRAMES.star.mini, { src: 'assets/mini_frame_heart_pixel.png' }) };
// (its ring glows the same panels as the Star's: the same glyph boxes, assets/ring_glow.js)
if (window.HOLY_RUNES && HOLY_RUNES.card_frame_star_pixel && !HOLY_RUNES.card_frame_heart_pixel) HOLY_RUNES.card_frame_heart_pixel = HOLY_RUNES.card_frame_star_pixel;
// LIST2 item 17 (2026-11-28): its frames are no longer asked for at start; they load the first time a level card is drawn (hollowsoul.js)
// ITS COLOURS FROM ITS OWN FRAME (2026-11-27, the user: "colour needs to correlate to the card"). Once the card's big frame has
// loaded, its colours are read from the picture itself: the metal round its edge, light, main and darkest, and its strongest
// tint, and HS_INK.heart becomes those (its name, its ∞ and its whole screen follow). Today the Heart wears the Star frame, so
// silver and moonstone blue; when its own frame comes, the colours follow it with no other change.
function hsFrameInk(F) {
  const im = F && img(F.src); if (!im || !im.complete || !im.naturalWidth) return null;
  const W = 120, H = Math.round(W * im.naturalHeight / im.naturalWidth), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.drawImage(im, 0, 0, W, H); let d; try { d = g.getImageData(0, 0, W, H).data; } catch (e) { return null; }
  const px = [], band = Math.round(W * 0.07);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (x > band && x < W - band && y > band && y < H - band) continue;   // (the frame's edge only, not its art or its boxes)
    const i = (y * W + x) * 4, a = d[i + 3]; if (a < 200) continue;
    const r = d[i], gg = d[i + 1], b = d[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b);
    px.push({ r, g: gg, b, l: 0.3 * r + 0.59 * gg + 0.11 * b, s: mx ? (mx - mn) / mx : 0 });
  }
  if (px.length < 50) return null;
  const avg = L => { const n = L.length || 1, s = L.reduce((t, p) => [t[0] + p.r, t[1] + p.g, t[2] + p.b], [0, 0, 0]); return s.map(v => v / n); };
  const hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const byL = [...px].sort((p, q) => p.l - q.l), n = byL.length, metal = byL.filter(p => p.l > 70);
  const top = avg(byL.slice(Math.floor(n * 0.9))), line = avg(byL.slice(0, Math.max(1, Math.floor(n * 0.08))));
  // the main tone: the brighter metal, leaning to its strongest tint, kept light enough to glow on the dark screen
  const tint = avg([...metal].sort((p, q) => q.s - p.s).slice(0, Math.max(1, Math.floor(metal.length * 0.25))));
  const body = avg(metal.filter(p => p.l > 120).length ? metal.filter(p => p.l > 120) : metal);
  let mid = body.map((v, i) => v * 0.45 + tint[i] * 0.55); const ml = 0.3 * mid[0] + 0.59 * mid[1] + 0.11 * mid[2];
  if (ml < 165) mid = mid.map(v => v + (255 - v) * (165 - ml) / (255 - ml));
  return { top: hex(top.map(v => v + (255 - v) * 0.35)), mid: hex(mid), line: hex(line.map(v => v * 0.7)) };
}
// (LIST2 item 17: it waits for the frame to be asked for by a draw, so this read never makes the big picture load by itself)
// (and a small Heart card asks for the big frame too, so its inks are read from it just as before)
{ const base = hsMiniImg; hsMiniImg = (F, w) => { const H = HS_FRAMES.heart; if (H && F === H.mini) img(H.big.src); return base(F, w); }; }
setTimeout(function heartInkWait() { const F = HS_FRAMES.heart && HS_FRAMES.heart.big, ld = F && typeof IMGS !== 'undefined' && IMGS[F.src]; const k = ld && ld.complete && ld.naturalWidth ? hsFrameInk(F) : null; if (k) Object.assign(HS_INK.heart, k); else setTimeout(heartInkWait, 1000); }, 0);
HS_FOOT.heart = L => `${heartNodes(L)} nodes lit in its web`;
// the web: how many nodes are lit at level L, and how many on each line
const heartNodes = L => Math.min(L, 30) + Math.floor(Math.max(0, Math.min(L, 60) - 30) / 2) + Math.floor(Math.max(0, L - 60) / 5);
const heartOwn = (L, b) => { const n = heartNodes(L), B = HEART.branches.length; return Math.floor(n / B) + (b < n % B ? 1 : 0); };
// (and the nodes won in the Abyss's graveyard, for good: pr.zg.h, abysspath.js)
const heartGift = (pr, b) => (pr && pr.zg && pr.zg.h && pr.zg.h[b]) || 0, heartOnLine = (L, b) => heartOwn(L, b) + heartGift(window.GAME && GAME.profile, b);
const heartWon = () => HEART.branches.reduce((n, B, i) => n + heartGift(window.GAME && GAME.profile, i), 0);
const heartNextAt = L => { let l = L + 1; while (heartNodes(l) === heartNodes(L)) l++; return l; };
// the card back's list: the six lines
HS_LADDERS.heart = HEART.branches.map((B, i) => [i + 1, B.name]);
HS_POWER_SETS.heart = HEART.branches.map((B, i) => [i + 1, `${B.name} line`, L => `+${+(heartOnLine(L, i) * B.per).toFixed(1)}${B.unit} (${heartOnLine(L, i)} nodes)`, null, 0]);
{ const base = cardSpell; cardSpell = c => { const s = base(c); if (s && c && c.hl && c.hl.theme === 'heart') { s.name = 'Passive web'; s.el = 'holy'; s.hholy = true; } return s; }; }
const heartCard = pr => pr && pr.heartSlot && [...(pr.cards || []), ...((pr.storage || {}).cards || [])].find(c => c && c.uid === pr.heartSlot && c.hl) || null;
// (2026-12-19) the old profileStats hook is gone: no line has had an apply() since the lines became Fortune, Bounty and the rest
// (2026-11-27), so it did nothing; the six effects are hooked at the end of this file (heartBonus).
// IT STARTS AT LV 6 (2026-12-19, lead's decision on the tester's "500,000 Souls and it feels like no value"; price unchanged): a new
// Heart is made at LV 6 (hollowsoul.js HS_START), one node lit on each of the six lines. A Heart from before, below LV 6, is
// lifted to LV 6 once (its kills toward the next level are kept: they are always below the 500 LV 6 needs); hl.start marks it
// done, so a Heart sold for Souls (levelsell.js, reborn at LV 1) is not lifted again.
const HEART_START = (typeof HS_START === 'object' && HS_START.heart) || 6;
const heartLift = { at: 0, pr: null };
function heartLiftCheck(game) {
  const pr = game && game.profile, now = performance.now(); if (!pr || (heartLift.pr === pr && now - heartLift.at < 5000)) return; heartLift.pr = pr; heartLift.at = now;
  for (const c of [...(pr.cards || []), ...((pr.storage || {}).cards || [])]) {
    if (!c || !c.hl || c.hl.theme !== 'heart' || c.hl.start) continue;
    const H = c.hl; H.start = HEART_START;
    if ((H.lv || 1) >= HEART_START) continue;
    H.lv = HEART_START; H.k = Math.min(H.k || 0, HSOUL.need(HEART_START) - 1); c.tier = hsoulTier(H.lv);
    if (game.toast) game.toast("The Goddess's Heart now beats at LV 6: one node lit on each of its six lines", HEART.col);
    if (game.save) game.save();
  }
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); heartLiftCheck(game); return r; }; }
// WHAT IT GIVES, IN PLAIN WORDS (2026-12-19, tester): each line's share at level L, the next node (its line, before → after, the
// level it lights at), the kills to go, and why it is not working when it is not in its slot (heartWarn), for the store and its screen
const heartLineVal = (L, i) => +(heartOnLine(L, i) * HEART.branches[i].per).toFixed(1);
function heartNextNode(L) { const lv = heartNextAt(L), i = heartNodes(L) % HEART.branches.length; return { lv, B: HEART.branches[i], a: heartLineVal(L, i), b: heartLineVal(lv, i) }; }
const heartNextLine = L => { const N = heartNextNode(L); return `Next node at LV ${N.lv}: ${N.B.name} +${N.a}% → +${N.b}%`; };
function heartWarn(pr) {
  if (!pr || heartCard(pr) || !(pr[HEART.key] || hsOwned(pr, 'heart'))) return '';
  return hsOwned(pr, 'heart') ? 'Not in its slot: it gives nothing. Set it on the ∞ LEVEL tab' : "Open the goddess's letter in your mailbox to set the Heart";
}
// IT GROWS from every kill, like a level card in the deck
{ const base = hsoulGain; hsoulGain = (game, w, n) => {
  base(game, w, n); const pr = game.profile, c = heartCard(pr); if (!c || !(n > 0) || (pr.deck || []).includes(c.uid)) return;
  const H = c.hl; H.lv = H.lv || 1; H.k = (H.k || 0) + n;
  while (H.k >= HSOUL.need(H.lv)) { H.k -= HSOUL.need(H.lv); H.lv++; c.tier = hsoulTier(H.lv); hsoulLevelUp(game, w, c); if (heartNodes(H.lv) > heartNodes(H.lv - 1)) game.toast(`The Goddess's Heart lights a new node: ${HEART.branches[(heartNodes(H.lv) - 1) % HEART.branches.length].name}`, HEART.col); }
}; }
// never in the deck or the level slot: its card page offers its own slot instead
{ const base = lvEquip; lvEquip = (game, uid) => { const c = (game.profile.cards || []).find(x => x.uid === uid); if (c && c.hl && c.hl.theme === 'heart') { heartSet(game, c); return false; } return base(game, uid); }; }
function heartSet(game, c) { const pr = game.profile; pr.heartSlot = c.uid; pr.deck = (pr.deck || []).filter(u => u !== c.uid); pr.spells = (pr.spells || []).map(u => u === c.uid ? null : u); if (game.refreshPlayer) game.refreshPlayer(); game.save(); game.toast("The Goddess's Heart beats in its own slot (pause menu: HEART)", HEART.col); }
{ const base = cardPopupButtons; cardPopupButtons = (pr, c, m) => {
  const B = base(pr, c, m); if (!c || !c.hl || c.hl.theme !== 'heart' || m.details) return B;
  return B.map(b => b.act === 'lvslot' || b.act === 'lvoff' ? { ...b, label: pr.heartSlot === c.uid ? 'Open its passive web' : 'Set in the Heart slot', act: 'heartopen', col: HEART.col, on: false, primary: true } : b);
}; }
{ const base = updateCardPopup; updateCardPopup = (game, m) => {
  const st = m.open != null && cardStacks(game.profile)[m.open], c = st && st.c;
  if (c && c.hl && c.hl.theme === 'heart' && !m.details) {
    const b = cardPopupButtons(game.profile, c, m).find(x => x.act === 'heartopen');
    if (b && (clicked(b.x, b.y, b.w, b.h) || hit(LV.key, 'Enter'))) { if (game.profile.heartSlot !== c.uid) heartSet(game, c); game.closeMenu(); game.openMenu(heartMenu()); return; }
  }
  return base(game, m);
}; }
// THE GODDESS STORE: a fourth tab, HER HEART, once per hunter
GD.tabs.push('HEART');
const heartBuyBtn = () => ({ x: gdX0() + gdW() - 132, y: GD.y + GD.h - 62, w: 120, h: 24 });
{ const base = updateGoddess; updateGoddess = (game, m) => {
  if ((m.tab || 0) !== 3) return base(game, m);
  const k = navInput(), pr = game.profile;
  if (k.back) { game.closeMenu(); return; }
  if (hit('KeyE', 'Tab') || k.r) { m.tab = 0; m.cur = 0; return; }
  if (hit('KeyQ') || k.l) { m.tab = 2; m.cur = 0; return; }
  for (let i = 0; i < GD.tabs.length; i++) { const B = gdTab(i); if (clicked(B.x, B.y, B.w, B.h)) { m.tab = i; m.cur = 0; return; } }
  const B = heartBuyBtn(); if (!(k.ok || clicked(B.x, B.y, B.w, B.h))) return;
  if (pr[HEART.key] || hsOwned(pr, 'heart')) { game.toast('Her heart is already yours: there is only one', '#c9c1a8'); return; }
  if ((pr.souls || 0) < HEART.price) { game.toast(`Her heart costs ${HEART.price.toLocaleString()} Souls (you have ${(pr.souls || 0).toLocaleString()})`, '#ff8a8a'); return; }
  // H2: buying it opens the HEART row of the pause menu at once (unlocks.js), with its UNLOCKED card
  pr.souls -= HEART.price; pr[HEART.key] = true; if (typeof unlock === 'function') unlock(game, 'heart'); { const c = makeHollowCard('heart'), t = Date.now(); pr.cards.push(c); pr.heartSlot = c.uid; try { lvEarned(pr).heart = { at: t, by: 'bought', sent: t, claimed: t }; } catch (e) {} if (game.refreshPlayer) game.refreshPlayer(); }   // (2026-12-31, the user: "i got scared thinking i never got my heart goddess card but it was sent to mail": no letter, it is in its slot at once, and lvreveal.js shows it big as you leave her menu)
  const w = game.world, p = w && w.player; if (p) w.rings.push({ x: p.x, y: p.y, r: 46, t: 0, col: HEART.col }, { x: p.x, y: p.y, r: 28, t: -140, col: '#ffffff' });
  game.toast("The GODDESS'S HEART is yours. It beats in its own slot (pause menu: HEART)", HEART.col); game.save();
}; }
{ const base = drawGoddess; drawGoddess = (game, m, now) => {
  if ((m.tab || 0) !== 3) return base(game, m, now);
  { const t0 = text; text = (s, ...a) => t0(s === undefined ? 'Q / E tabs · Enter buy · Esc leave' : s, ...a); try { base(game, m, now); } finally { text = t0; } }   // (the store's key hints have three tabs: this one gets its own)
  const pr = game.profile, x0 = gdX0(), W = gdW(), y0 = GD.y + 46, own = !!(pr[HEART.key] || hsOwned(pr, 'heart'));
  ctx.save(); ctx.fillStyle = '#1c120c'; ctx.fillRect(x0 - 4, y0 - 4, W + 8, GD.h - 54);   // (over the weapon panel the base drew for this tab)
  const c = heartCard(pr) || (HEART.ghost = HEART.ghost || makeHollowCard('heart'));
  drawHollowMini(c, x0, y0, 96, 140, now, own ? {} : { dim: false });
  const tx = x0 + 106, tw = W - 110;
  text("THE GODDESS'S HEART", tx, y0 + 10, '#ffd8ec', 10.5, 'left');
  // (2026-12-19, tester: "it feels like no value") the old words named lines it never had (Vigor, Might...): now it says plainly
  // what it gives (at LV 6 when you buy it, or now), the next node, the kills to go, and a warning when it is not working
  wrap('A level card with no rank, never cast. From its own Heart slot it helps everything else: six lines of light, and every few levels a new node lights on one of them, for good.', tw, 7.5)
    .slice(0, 4).forEach((l, i) => text(l, tx, y0 + 26 + i * 10, '#e8dccb', 7.5, 'left'));
  const hc = heartCard(pr), hL = hc ? hc.hl.lv || 1 : HEART_START, warn = heartWarn(pr);
  text(hc ? `WHAT IT GIVES NOW · LV ${hL}` : own ? 'WHAT IT WILL GIVE' : `IT ARRIVES AT LV ${hL} AND GIVES`, tx, y0 + 70, '#ffd8ec', 7.5, 'left');
  HEART.branches.forEach((Br, i) => { const v = heartLineVal(hL, i), s = `${Br.name} +${v}${Br.unit}`, x = tx + (i % 2) * (tw / 2), y = y0 + 82 + (i >> 1) * 10;
    text(s, x, y, v ? '#ffe8f2' : '#8a7a84', fitSize(s, tw / 2 - 4, 7, 7), 'left'); });
  text(heartNextLine(hL), tx, y0 + 116, '#ffc8e0', 7, 'left');
  text(hc ? `${(hc.hl.k || 0).toLocaleString()} / ${HSOUL.need(hL).toLocaleString()} kills to LV ${hL + 1} · grows while in its slot` : 'One of a kind. It grows from every kill while in its slot.', tx, y0 + 127, '#c9b89a', 7, 'left');
  if (warn) { ctx.fillStyle = 'rgba(60,30,10,0.85)'; rrect(ctx, tx - 4, y0 + 134, tw + 4, 14, 3); ctx.fill(); text(warn, tx, y0 + 141, '#ffc27a', fitSize(warn, tw - 4, 7.5, 7), 'left'); }
  const s = `${(pr.souls || 0).toLocaleString()} Souls`; text(s, tx, GD.y + GD.h - 50, '#9ff0d0', 8, 'left');
  const B = heartBuyBtn(), can = (pr.souls || 0) >= HEART.price;
  ctx.fillStyle = own ? 'rgba(40,60,50,0.9)' : can ? 'rgba(110,40,80,0.95)' : 'rgba(40,24,30,0.9)'; rrect(ctx, B.x, B.y, B.w, B.h, 6); ctx.fill();
  ctx.strokeStyle = own ? '#8fffd0' : HEART.col; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 6); ctx.stroke();
  text(own ? 'YOURS' : `${HEART.price.toLocaleString()} Souls`, B.x + B.w / 2, B.y + B.h / 2 + 0.5, own ? '#8fffd0' : can ? '#ffffff' : '#c9a0b8', 8);
  ctx.restore();
}; }
// THE HEART SCREEN: the card in the middle of its web
// OPENING (2026-11-27, the user: "I want the menu to be animated"): the screen builds itself like their magic-circle sample,
// step by step, then keeps turning: embers round the medallion as it rises (0 s), the core circle ignites (0.35 s), the outer
// boundary ignites (0.7 s), the three orbits swing in one by one (1.05 s), the six lines run out to their tiles one after
// another and each tile opens as its line arrives (1.5 s), the words last; all done by HEART_ANIM.end. Any key or a click
// during it skips to the end; after it, Enter or Esc closes.
const HEART_ANIM = { end: 2700 };
function heartMenu() { return { type: 'heart', t0: performance.now() }; }
function updateHeart(game, m) {
  const k = navInput(); if (k.back) { game.closeMenu(); return; }
  if (performance.now() - (m.t0 || 0) < HEART_ANIM.end) { if (k.ok || mouse.click) m.t0 = performance.now() - HEART_ANIM.end; return; }
  if (k.ok) game.closeMenu();
}
const heartEase = (t, a, d) => { const x = Math.max(0, Math.min(1, (t - a) / d)); return x * x * (3 - 2 * x); };
// (2026-11-27, the user: "the effects don't match the one in the main deck; add the layer effect behind the card and the lines
// going out from it", "layer colours match the card equipped"): the deck's Magic Circuit look (deckcircuit.js), in the colours
// of the card in the Heart slot (its HS_INK). Behind the card: the edges darken, a soft glow, two dashed rings turning against
// each other, a slowly turning six-point star, a band of light running round a ring, motes drifting up. The six lines are the
// deck's circuit traces (dcVein: a thin line of light, fine branches off it, a right-angle bend) with the light flowing OUTWARD,
// and the nodes are small glowing pads along them.
// THE LEVEL CARD LAYOUT (2026-11-27, the user: "use both of those examples and build the level card layout": their layer-system
// sample, Desktop/R-R game/layer system, and the deck's Magic Circuit). Behind the card, in the colours of the card in the slot:
//   LAYER 1  the core: a rune band round the card (two rings, small rune marks between them, four little medallions) and a
//            six-point star inside it, turning slowly
//   LAYER 3  the outer boundary: a wider double ring with its own rune band and medallions, a seven-point star reaching from the
//            core to it, turning the other way; sparks drifting up off it
//   LAYER 4  the gyroscope: three thin orbital rings, tilted, slowly turning round the card
// and out from it the deck's circuit board: the six lines as circuit traces (dcVein, light flowing outward), node pads, and
// a lit circuit in each corner of the board. The rings are painted once per colour set (HEART_CIRCLE) and turned when drawn.
const HEART_CORE = 46, HEART_OUT = 78, HEART_RING = HEART_OUT + 2;   // (the core sits snug round the medallion, HEART_HUB 34)
const HEART_RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
const HEART_CIRCLE = {};
function heartCircle(ink, kind) {
  const key = kind + ink.mid; if (HEART_CIRCLE[key]) return HEART_CIRCLE[key];
  const R = kind === 'core' ? HEART_CORE : HEART_OUT, S = Math.ceil((R + 14) * 2), c = document.createElement('canvas'); c.width = c.height = S * RES;
  const g = c.getContext('2d'); g.scale(RES, RES); g.translate(S / 2, S / 2); g.lineCap = 'round'; g.shadowColor = ink.mid; g.shadowBlur = 1.5;
  const ring = (r, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); };
  const band = kind === 'core' ? 7 : 9, rIn = R - band, n = kind === 'core' ? 20 : 30;
  ring(R, 0.7, hexA(ink.mid, 0.8)); ring(rIn, 0.5, hexA(ink.mid, 0.6)); ring(R + 3, 0.35, hexA(ink.top, 0.35));
  // the rune band: small rune letters round it, pale, with four medallions
  g.shadowBlur = 0; g.fillStyle = hexA(ink.top, 0.4); g.font = `${band - 1.5}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < n; i++) { if (i % (n / 4) === 0) continue; const a = i / n * Math.PI * 2; g.save(); g.rotate(a); g.translate(0, -(rIn + band / 2)); g.fillText(HEART_RUNES[(i * 7 + (kind === 'core' ? 3 : 0)) % HEART_RUNES.length], 0, 0.5); g.restore(); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 - Math.PI / 2, x = Math.cos(a) * (rIn + band / 2), y = Math.sin(a) * (rIn + band / 2);
    g.fillStyle = ink.line; g.beginPath(); g.arc(x, y, band * 0.55, 0, Math.PI * 2); g.fill(); g.strokeStyle = hexA(ink.mid, 0.6); g.lineWidth = 0.6; g.stroke(); g.fillStyle = hexA(ink.top, 0.7); g.fillRect(x - 0.5, y - 0.5, 1, 1); }
  // the star: six points in the core, seven reaching out in the boundary
  g.shadowBlur = 0; g.strokeStyle = hexA(ink.mid, 0.35); g.lineWidth = 0.5;
  const pts = kind === 'core' ? 6 : 7, step = kind === 'core' ? 2 : 3, sr = rIn - 1;
  g.beginPath(); for (let k = 0; k <= pts; k++) { const a = (k * step % pts) / pts * Math.PI * 2 - Math.PI / 2; k ? g.lineTo(Math.cos(a) * sr, Math.sin(a) * sr) : g.moveTo(Math.cos(a) * sr, Math.sin(a) * sr); }
  if (kind === 'core') { g.moveTo(Math.cos(Math.PI / 6) * sr, Math.sin(Math.PI / 6) * sr); for (let k = 0; k <= 3; k++) { const a = Math.PI / 6 + k * Math.PI * 2 / 3 - Math.PI; g.lineTo(Math.cos(a) * sr, Math.sin(a) * sr); } }
  g.stroke();
  return (HEART_CIRCLE[key] = c);
}
function heartBlit(c, cx, cy, rot, sc = 1) { const S = c.width / RES * sc; ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.drawImage(c, -S / 2, -S / 2, S, S); ctx.restore(); }
// an orbital ring: an ellipse tilted by tilt, turning (spin moves the bright part round it), thin double line
function heartOrbit(cx, cy, rx, ry, tilt, spin, ink, a) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(tilt);
  ctx.strokeStyle = hexA(ink.mid, 0.45 * a); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = hexA(ink.top, 0.25 * a); ctx.beginPath(); ctx.ellipse(0, 0, rx - 3, ry - 2, 0, 0, Math.PI * 2); ctx.stroke();
  for (let k = 0; k < 18; k++) { const t = spin - k * 0.05; ctx.strokeStyle = `rgba(255,255,255,${0.42 * a * (1 - k / 18)})`; ctx.lineWidth = 1.8 - k * 0.08; ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, t - 0.05, t); ctx.stroke(); }
  ctx.restore();
}
function heartDepth(B, cx, cy, ink, now, A = { core: 1, out: 1, orb: [1, 1, 1], t: 1e9 }) {
  ctx.save(); ctx.beginPath(); ctx.rect(B.x, B.y, B.w, B.h); ctx.clip();
  const vg = ctx.createRadialGradient(cx, cy, 60, cx, cy, 250); vg.addColorStop(0, hexA(ink.line, 0.35)); vg.addColorStop(1, 'rgba(4,2,8,0.7)'); ctx.fillStyle = vg; ctx.fillRect(B.x, B.y, B.w, B.h);
  heartTech(B, cx, cy, ink, now, A);
  // the corner circuits, as on the deck's board
  for (const [x, y] of [[B.x + 14, B.y + 14], [B.x + B.w - 14, B.y + 14], [B.x + 14, B.y + B.h - 14], [B.x + B.w - 14, B.y + B.h - 14]]) {
    const sx = x < cx ? 1 : -1, sy = y < cy ? 1 : -1;
    for (const p of [[[x + sx * 8, y], [x + sx * 34, y], [x + sx * 40, y + sy * 6]], [[x, y + sy * 8], [x, y + sy * 30], [x + sx * 6, y + sy * 36]]]) dcTrace(ctx, p, hexA(ink.mid, 0.7), 0.8);
    ctx.fillStyle = hexA(ink.mid, 0.22); ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = ink.mid; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = ink.top; ctx.fillRect(x - 1, y - 1, 2, 2);
  }
  ctx.globalCompositeOperation = 'lighter';
  const back = ctx.createRadialGradient(cx, cy, 8, cx, cy, HEART_OUT + 24); back.addColorStop(0, hexA(ink.mid, 0.1 * Math.max(0.25, A.core))); back.addColorStop(0.75, hexA(ink.mid, 0.06)); back.addColorStop(1, hexA(ink.mid, 0));
  ctx.fillStyle = back; ctx.fillRect(cx - HEART_OUT - 26, cy - HEART_OUT - 26, (HEART_OUT + 26) * 2, (HEART_OUT + 26) * 2);
  // layer 3, the outer boundary, and layer 1, the core, turning against each other; light running round the boundary
  if (A.out > 0) { ctx.globalAlpha = 0.6 * A.out; heartBlit(heartCircle(ink, 'out'), cx, cy, -now / 26000 - (1 - A.out) * 1.2, 0.75 + 0.25 * A.out); }
  if (A.core > 0) { ctx.globalAlpha = 0.6 * A.core; heartBlit(heartCircle(ink, 'core'), cx, cy, now / 18000 + (1 - A.core) * 1.5, 0.6 + 0.4 * A.core); }
  ctx.globalAlpha = 1;
  for (const [a0, R] of [[350, HEART_CORE], [700, HEART_OUT]]) { const f = (A.t - a0) / 520; if (f > 0 && f < 1) { ctx.strokeStyle = hexA(ink.top, 0.7 * (1 - f)); ctx.lineWidth = 3 * (1 - f) + 0.5; ctx.beginPath(); ctx.arc(cx, cy, R * (0.7 + 0.45 * f), 0, Math.PI * 2); ctx.stroke(); } }   // (each circle's ignition: a ring of light swelling out and fading)
  if (A.t < 1400) for (let i = 0; i < 40; i++) { const f = ((A.t / 900) + i * 0.137) % 1, a0 = i * 2.39996, r = HEART_HUB + 6 + f * 14, al = Math.sin(f * Math.PI) * (1 - Math.max(0, (A.t - 900) / 500));   // (the first step: embers round the medallion)
    ctx.globalAlpha = Math.max(0, al); ctx.fillStyle = i % 2 ? ink.top : ink.mid; ctx.fillRect(Math.round(cx + Math.cos(a0) * r), Math.round(cy + Math.sin(a0) * r - f * 6), 1.5, 1.5); }
  ctx.globalAlpha = 1;
  const sw = now / 2200 % (Math.PI * 2);
  for (let k = 0; k < 16; k++) { const a = sw - k * 0.04; ctx.strokeStyle = `rgba(255,255,255,${0.18 * A.out * (1 - k / 16)})`; ctx.lineWidth = 1.2 - k * 0.05; ctx.beginPath(); ctx.arc(cx, cy, HEART_OUT, a - 0.05, a); ctx.stroke(); }
  // layer 4, the gyroscope: three tilted rings turning slowly round the card
  for (let i = 0; i < 3; i++) if (A.orb[i] > 0) heartOrbit(cx, cy, (HEART_OUT + 8) * (0.55 + 0.45 * A.orb[i]), (26 + i * 4) * (0.55 + 0.45 * A.orb[i]), i * Math.PI / 3 + now / 30000 + (1 - A.orb[i]) * 2, now / 1600 + i * 2.1, ink, 0.4 * A.orb[i]);
  // sparks drifting up off the boundary
  for (let i = 0; i < 34; i++) {
    const k = ((now / (5200 + (i % 6) * 900)) + i * 0.171) % 1, a0 = i * 2.39996, x = cx + Math.cos(a0) * HEART_OUT + Math.sin(now / 1300 + i) * 4, y = cy + Math.sin(a0) * HEART_OUT * 0.9 - k * 46;
    ctx.globalAlpha = Math.sin(k * Math.PI) * 0.75 * A.out; ctx.fillStyle = [ink.top, ink.mid, '#ffffff'][i % 3]; ctx.fillRect(Math.round(x), Math.round(y), i % 5 ? 1 : 2, i % 5 ? 1 : 2);
  }
  ctx.restore();
}
// a line's path: straight out from the outer ring, then a right-angle turn sideways, like the deck's traces
// C9 (2026-11-27): heartPath() removed here, it was never called.
function heartAlong(pts, f) {
  const seg = pts.slice(1).map((q, j) => Math.hypot(q[0] - pts[j][0], q[1] - pts[j][1])), tot = seg.reduce((x, y) => x + y, 0);
  let t = f * tot, j = 0; while (j < seg.length - 1 && t > seg[j]) t -= seg[j++]; const k = t / (seg[j] || 1); return [pts[j][0] + (pts[j + 1][0] - pts[j][0]) * k, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * k];
}
// the first share f of a path, as its own path
function heartPart(pts, f) {
  const seg = pts.slice(1).map((q, j) => Math.hypot(q[0] - pts[j][0], q[1] - pts[j][1])), tot = seg.reduce((x, y) => x + y, 0), out = [pts[0]];
  let acc = 0; for (let j = 0; j < seg.length; j++) { if (acc + seg[j] < f * tot) { out.push(pts[j + 1]); acc += seg[j]; } else { out.push(heartAlong(pts, f)); break; } }
  return out;
}
// (2026-11-27, the user: "the lines leading to the buff look nothing like the sample, and the card isn't centred to the circle and
// doesn't look like it's a part of it, it just looks like it's on top"). As the deck's Magic Circuit: the card is a round
// MEDALLION in the middle (its portrait in a ringed disc of its own metal, notches turning round the rim, a name plate under it),
// the rune core snug round it on the same centre; each line is one continuous circuit trace (dcVein) from the outer ring, with
// junction dots where it leaves the ring and at its bend, plugging into a BUFF TILE like a deck card place (its name and total,
// a soft glow under it, the nodes lit on that line as pips under it; a line with none yet is a dark, empty tile).
const HEART_HUB = 34, HEART_TILE = { w: 92, h: 30 };
function heartHub(c, cx, cy, ink, now) {
  const R = HEART_HUB;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(now / 9000); ctx.fillStyle = ink.mid;   // the notches, turning
  for (let i = 0; i < 14; i++) { ctx.rotate(Math.PI / 7); ctx.fillRect(-4, -R - 4, 8, 7); } ctx.restore();
  const gg = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R); gg.addColorStop(0, ink.top); gg.addColorStop(0.5, ink.mid); gg.addColorStop(1, ink.line);
  ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = ink.line; ctx.lineWidth = 1; ctx.stroke();
  ctx.strokeStyle = ink.top; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(cx, cy, R - 4, 0, Math.PI * 2); ctx.stroke();
  const F = hsFrameMini(c); HEART_FLOAT.scale = HEART_FLOAT.big; hsPortrait(F, hsPal(c), cx, cy, R - 6, R - 6, 1, now || 1, c); HEART_FLOAT.scale = 1;
  ctx.strokeStyle = hexA(ink.line, 0.9); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R - 6, 0, Math.PI * 2); ctx.stroke();
  [ink.top, ink.mid, ink.top, ink.mid].forEach((col, i) => { const a = Math.PI / 4 + i * Math.PI / 2, x = cx + Math.cos(a) * (R - 2), y = cy + Math.sin(a) * (R - 2);
    ctx.fillStyle = ink.line; ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill(); });
  // the name plate under it
  const str = `${HS_SHORT[hsTheme(c)] ? cardName(c).toUpperCase() : 'LEVEL CARD'} · LV ${c.hl.lv || 1}`, w = Math.max(80, ctw(str, 7) + 18), y = cy + R - 6;
  const pg = ctx.createLinearGradient(0, y, 0, y + 15); pg.addColorStop(0, ink.line); pg.addColorStop(1, '#0a0408');
  ctx.fillStyle = pg; rrect(ctx, cx - w / 2, y, w, 15, 4); ctx.fill(); ctx.strokeStyle = ink.mid; ctx.lineWidth = 1; rrect(ctx, cx - w / 2 + 0.5, y + 0.5, w - 1, 14, 4); ctx.stroke();
  hsNameText(str, cx, y + 7.5, 7, 0.04, ink);
}
// where each line goes: out from the outer ring, a right-angle turn, into its tile
function heartRoute(cx, cy, b, n) {
  const a = -Math.PI / 2 + b / n * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a), s = [cx + dx * (HEART_RING + 2), cy + dy * (HEART_RING + 2)];
  if (Math.abs(dx) < 0.1) { const m = [cx, cy + dy * (HEART_RING + 18)], side = dy < 0 ? 1 : -1, t = { x: cx + side * 104, y: m[1] }; return { pts: [s, m, [t.x - side * HEART_TILE.w / 2, t.y]], tile: t, bend: m }; }
  const m = [cx + dx * (HEART_RING + 18), cy + dy * (HEART_RING + 18)], side = Math.sign(dx), t = { x: cx + side * 184, y: m[1] };
  return { pts: [s, m, [t.x - side * HEART_TILE.w / 2, t.y]], tile: t, bend: m };
}
function heartTile(Br, lit, t, ink, now, b) {
  const W = HEART_TILE.w, H = HEART_TILE.h, x = t.x - W / 2, y = t.y - H / 2, on = lit > 0, k = 0.5 + 0.5 * Math.sin(now / 520 + b);
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.45)'; rrect(ctx, x + 2, y + 3, W, H, 5); ctx.fill();
  if (on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(t.x, t.y); ctx.scale(1, 0.5); const g = ctx.createRadialGradient(0, 0, 4, 0, 0, W * 0.62); g.addColorStop(0, hexA(ink.mid, 0.12 + 0.06 * k)); g.addColorStop(1, hexA(ink.mid, 0)); ctx.fillStyle = g; ctx.fillRect(-W, -W, W * 2, W * 2); ctx.restore(); }
  const fg = ctx.createLinearGradient(0, y, 0, y + H); fg.addColorStop(0, on ? hexA(ink.line, 0.95) : 'rgba(26,16,24,0.95)'); fg.addColorStop(1, 'rgba(8,4,8,0.95)');
  ctx.fillStyle = fg; rrect(ctx, x, y, W, H, 5); ctx.fill();
  ctx.strokeStyle = on ? ink.mid : hexA(ink.mid, 0.3); ctx.lineWidth = 1.2; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 5); ctx.stroke();
  ctx.strokeStyle = on ? hexA(ink.top, 0.5) : 'rgba(255,255,255,0.06)'; ctx.lineWidth = 0.6; rrect(ctx, x + 2.5, y + 2.5, W - 5, H - 5, 3); ctx.stroke();
  const v = +(lit * Br.per).toFixed(1);
  text(Br.name, t.x, y + 10, on ? '#fff4fa' : '#8a7a84', 8);
  { const vs = on ? `+${v}${Br.unit}` : 'not lit yet'; text(vs, t.x, y + 21, on ? ink.mid : '#6a5a64', fitSize(vs, W - 8, 7, 5.5)); }
  // the nodes lit on this line, as pips under the tile
  const show = Math.min(lit, 12), pw = 3, gap = 2, px0 = t.x - (show * (pw + gap) - gap) / 2 - (lit > 12 ? 8 : 0);
  for (let i = 0; i < show; i++) { ctx.fillStyle = ink.line; ctx.fillRect(px0 + i * (pw + gap) - 0.5, y + H + 3.5, pw + 1, pw + 1); ctx.fillStyle = i % 2 ? ink.mid : ink.top; ctx.fillRect(px0 + i * (pw + gap), y + H + 4, pw, pw); }
  if (lit > 12) text(`+${lit - 12}`, px0 + show * (pw + gap) + 8, y + H + 5.5, ink.mid, 7);
  ctx.restore();
}
function heartJunction(x, y, ink) { ctx.save(); ctx.fillStyle = hexA(ink.mid, 0.3); ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = ink.mid; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x) - 0.5, Math.round(y) - 0.5, 1, 1); ctx.restore(); }
function drawHeart(game, m, now) {
  const pr = game.profile, c = heartCard(pr), cx = VW / 2, cy = PMB.y + PMB.h / 2 + 2, B = { x: PMB.x - 28, y: PMB.y - 4, w: PMB.w + 56, h: PMB.h + 8 };
  ctx.fillStyle = 'rgba(10,6,12,0.78)'; ctx.fillRect(0, 0, VW, VH);
  zWindow(PMB.x - 30, PMB.y - 6, PMB.w + 60, PMB.h + 12, { fill: '#140c12' });
  const ink = c ? hsInk(c) : HS_INK.heart, t = now - (m.t0 || -1e9), E = (a, d) => heartEase(t, a, d);
  heartDepth(B, cx, cy, ink, now, { core: E(350, 450), out: E(700, 450), orb: [0, 1, 2].map(i => E(1050 + i * 180, 420)), t });
  ctx.save(); ctx.globalAlpha = E(0, 400); goldText("THE GODDESS'S HEART", VW / 2, PMB.y + 10, 13, { spacing: 2, glow: hexA(ink.mid, 0.5) }); ctx.restore();
  if (!c) { const warn = heartWarn(pr); if (warn) { const ww = ctw(warn, 8) + 20; ctx.fillStyle = 'rgba(20,10,6,0.9)'; rrect(ctx, VW / 2 - ww / 2, cy + 66, ww, 16, 4); ctx.fill(); ctx.strokeStyle = 'rgba(255,194,122,0.5)'; ctx.lineWidth = 1; rrect(ctx, VW / 2 - ww / 2 + 0.5, cy + 66.5, ww - 1, 15, 4); ctx.stroke(); } text(warn || `Not yours yet: the goddess sells her heart for ${HEART.price.toLocaleString()} Souls (her store, HER HEART tab)`, VW / 2, cy + 74, warn ? '#ffc27a' : '#e8dccb', 8); text('Esc: close', VW / 2, PMB.y + PMB.h + 10, '#9a917c', 7); return; }
  const L = c.hl.lv || 1, nB = HEART.branches.length;
  HEART.branches.forEach((Br, b) => {
    const Rt = heartRoute(cx, cy, b, nB), lit = heartOnLine(L, b), at = 1500 + b * 110, lp = E(at, 420), tp = E(at + 330, 280);   // (this line runs out, then its tile opens)
    if (lp <= 0) return;
    const pts = lp < 1 ? heartPart(Rt.pts, lp) : Rt.pts;
    if (lit) dcVein(ctx, pts, ink.mid, now, 40 + b);
    else { ctx.save(); ctx.strokeStyle = hexA(ink.mid, 0.18); ctx.lineWidth = 0.9; ctx.beginPath(); pts.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); ctx.restore(); }
    if (lp < 1) { const [hx, hy] = pts[pts.length - 1]; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, 6); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, hexA(ink.mid, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, hy, 6, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }   // (the running head of the line)
    heartJunction(Rt.pts[0][0], Rt.pts[0][1], ink); if (lp > 0.3) heartJunction(Rt.bend[0], Rt.bend[1], ink);
    if (tp > 0) { ctx.save(); ctx.globalAlpha = tp; ctx.translate(Rt.tile.x, Rt.tile.y); ctx.scale(0.85 + 0.15 * tp, 0.85 + 0.15 * tp); ctx.translate(-Rt.tile.x, -Rt.tile.y); heartTile(Br, lit, Rt.tile, ink, now, b); ctx.restore(); }
  });
  { const h = E(0, 450); ctx.save(); ctx.globalAlpha = h; ctx.translate(cx, cy); ctx.scale(0.6 + 0.4 * h, 0.6 + 0.4 * h); ctx.translate(-cx, -cy); heartHub(c, cx, cy, ink, now); ctx.restore(); }   // (the medallion rises first)
  ctx.save(); ctx.globalAlpha = E(2250, 400);
  // (2026-12-19) the next node in plain words (its line, before → after), then the level, the kills to go and the nodes lit
  text(heartNextLine(L), VW / 2, PMB.y + PMB.h - 15, '#ffc8e0', 7.5);
  text(`LV ${L} · ${(c.hl.k || 0).toLocaleString()} / ${HSOUL.need(L).toLocaleString()} kills to LV ${L + 1} · ${heartNodes(L)} nodes lit${heartWon() ? ` + ${heartWon()} won` : ''}`, VW / 2, PMB.y + PMB.h - 4, '#e8e2cf', 7);
  ctx.restore(); text(t < HEART_ANIM.end ? 'Any key: skip' : 'Its passives always count, from its own slot · Esc: close', VW / 2, PMB.y + PMB.h + 10, '#9a917c', 7);
}
// the pause menu: HEART, under ASCENSION
// (A9, 2026-11-27: placed and found by id through journal.js pauseRowAdd / pauseRowIdx; a hidden row is never pressed)
// I2 (batch 5, 2026-11-27): the row opens the inventory's ∞ LEVEL tab on the Heart (its one home: the numbers, its slot and the
// "Open her web" button for the passive web); Esc there comes back to this pause menu (zBack, js/zscreens.js)
{ pauseRowAdd({ id: 'heart', title: 'HEART', sub: "The Goddess's Heart on the ∞ LEVEL tab, and its passive web", col: HEART.col }, { after: 'ascension' });
  const up = updatePause;
  updatePause = (game, m, dt) => {
    if (!m.view) { const i = pauseRowIdx('heart');
      if (i >= 0) { const B = PAUSE_BTN(i), k = navInput();
        if ((m.cur === i && k.ok) || clicked(B.x, B.y, B.w, B.h)) {
          const L = typeof levelCardsMenu === 'function' ? levelCardsMenu() : null;
          if (!L) { game.closeMenu(); game.openMenu(heartMenu()); return; }
          const at = lvcRows(game.profile).findIndex(r => r.th === 'heart'); if (at >= 0) L.cur = at;
          L.zBack = m; HS_VIEW = null; game.closeMenu(); game.openMenu(L); return;
        } } }
    return up(game, m, dt);
  }; }
// the Soul Altar: a seventh card
if (typeof SALT === 'object') { SALT.order.push('heart'); SALT.short.heart = 'Heart';
  const base = soulAltarPaths; soulAltarPaths = pr => { const out = base(pr), o = hsOwned(pr, 'heart'), s = pr.souls || 0;
    out.heart = { open: true, how: `The goddess sells her heart in her store (HEART tab) for ${HEART.price.toLocaleString()} Souls`,
      steps: [[s >= HEART.price || o, `Gather ${HEART.price.toLocaleString()} Souls`], [o, 'Buy it from the goddess']],
      line: o ? 'yours' : `${s.toLocaleString()} / ${HEART.price.toLocaleString()} Souls`, f: o ? 1 : Math.min(1, s / HEART.price) }; return out; };
  const sh = saltShort; saltShort = (t, p, pr) => t === 'heart' && !/yours/.test(p.line) ? `${Math.floor(Math.min(1, (pr.souls || 0) / HEART.price) * 100)}%` : sh(t, p, pr); }
// THE LEVEL CARDS PAGE (levelcards.js, the user: "the Goddess's Heart menu should be connected with level cards, right?"): with
// the Heart chosen there, its first button is "Set in the Heart slot", or once it is in, "Open its passive web" (Enter or a
// click), which opens the Heart screen; Esc on that screen comes back to the Level Cards page, on the Heart.
if (typeof lvcButtons === 'function') {
  { const base = lvcButtons; lvcButtons = (pr, c, m) => { const B = base(pr, c, m); if (!c || !c.hl || c.hl.theme !== 'heart') return B;
    return B.map(b => b.act === 'on' || b.act === 'off' ? { ...b, label: pr.heartSlot === c.uid ? 'Open her web' : 'Set in Heart slot', act: 'heart', col: hsInk(c).mid, primary: true, hint: 'Enter' } : b); }; }
  { const base = updateLevelCards; updateLevelCards = (game, m) => {
    const pr = game.profile, rows = lvcRows(pr), c = rows[m.cur] && rows[m.cur].c;
    if (c && c.hl && c.hl.theme === 'heart') {
      const b = lvcButtons(pr, c, m).find(x => x.act === 'heart'), k = navInput();
      if (b && !k.back && (k.ok || clicked(b.x, b.y, b.w, b.h))) {
        if (pr.heartSlot !== c.uid) heartSet(game, c);
        const H = heartMenu(); H.from = 'lvcards'; H.lvCur = m.cur; H.backTab = m.backTab; H.zBack = m.zBack; HS_VIEW = null; game.closeMenu(); game.openMenu(H); return;
      }
    }
    return base(game, m);
  }; }
  { const base = updateHeart; updateHeart = (game, m) => {
    if (m.from === 'lvcards' && navInput().back) { game.closeMenu(); const L = levelCardsMenu(); L.cur = m.lvCur || 0; L.backTab = m.backTab; L.zBack = m.zBack; game.openMenu(L); return; }
    return base(game, m);
  }; }
}
// its words on that page: "HEART · LV n" on its hand card, "in its Heart slot", how it grows, what Enter does and its WEB
// plate (it is never cast). A9 (2026-11-27): through levelcards.js's named word slot LVC_WORDS, not by matching drawn strings.
if (typeof LVC_WORDS === 'object') LVC_WORDS.hook = (key, c, d) => {
  const pr = window.GAME && GAME.profile;
  if (!pr || !c || !c.hl || c.hl.theme !== 'heart') return null;
  const inSlot = pr.heartSlot === c.uid, L = c.hl.lv || 1;
  if (key === 'handLv') return inSlot ? { s: `HEART · ${d.s}`, col: '#ffd23f' } : null;
  if (key === 'slotVal') return inSlot && !d.slot ? { s: 'in its Heart slot', col: '#ffd23f' } : null;
  if (key === 'hint') return { enter: 'passive web' };
  if (key === 'grows') return { s: 'Grows from kills while it is in its Heart slot' };
  if (key === 'power') return { icon: '◆', label: 'WEB', val: `${heartNodes(L)} nodes · next LV ${heartNextAt(L)}` };
  return null;
};

// SHE MOVES (2026-11-27, the user: "the character should move"): in the Heart's portrait, wherever it is drawn live (its screen's
// medallion and its big card; small cards pass no time and stay still) the goddess floats slowly up and down (a 2.2 s rise and
// fall), her loop plays a little slower, and a soft glow in the card's colours swells behind her with the float. In the
// medallion she is drawn a little larger (HEART_FLOAT.big).
const HEART_FLOAT = { ms: 2200, amp: 0.07, pace: 0.7, big: 1.18 };
{ const base = hsPortrait; hsPortrait = (F, P, cx, cy, rx, ry, k, now, c) => {
  if (!c || hsTheme(c) !== 'heart' || !now) return base(F, P, cx, cy, rx, ry, k, now, c);
  const ink = hsInk(c), s = 0, sc = HEART_FLOAT.scale || 1;   // (2026-11-27, the user: "the goddess is moving, she shouldn't be", "still everywhere": no float, no loop, no swelling glow)
  ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#18173a'; ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
  const r0 = hsRng(77); for (let i = 0; i < 9; i++) { const a = r0() * Math.PI * 2, d = 0.45 + r0() * 0.5; ctx.fillStyle = i % 3 ? '#ffffff' : ink.top; ctx.fillRect(Math.round(cx + Math.cos(a) * rx * d), Math.round(cy + Math.sin(a) * ry * d), 1, 1); }
  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, ry); g.addColorStop(0, hexA(ink.mid, 0.38 + 0.14 * s)); g.addColorStop(1, hexA(ink.mid, 0)); ctx.fillStyle = g; ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(cx, cy + ry * 0.66, rx * (0.42 - 0.05 * s), ry * 0.08, 0, 0, Math.PI * 2); ctx.fill();   // (her shadow shrinks as she rises)
  if (!hsGoddess(true, cx, cy - ry * 0.04, rx * sc, ry * sc, 0)) monsterPreview(c.sp, cx - rx * 0.82, cy - ry * 0.8, rx * 1.64, ry * 1.5, 9, now, 'idle', 3);
  ctx.restore();
}; }
// THE MAGIC TECHNOLOGY BACKGROUND (same day, the user: "the background looks empty, this is magic technology"), all faint and
// slow, in the card's colours, under everything else on the Heart screen:
//   an etched circuit board across the whole board (hair-thin traces at right angles, tiny pads), painted once per colour set;
//   sparks of light now and then running along a few of its traces;
//   a rune-hex lattice behind the circle, fading out towards the edges, a few cells holding a rune;
//   a slow scan turning round the medallion, catching the lattice as it passes.
const HEART_TECH = {};
function heartBoard(B, cx, cy, ink) {
  const key = ink.mid + B.w + 'x' + B.h; if (HEART_TECH[key]) return HEART_TECH[key];
  const r = seededRng(4242), traces = [], step = 10, avoid = (x, y) => Math.hypot(x - cx, y - cy) < HEART_OUT + 34;
  for (let t = 0; t < 70 && traces.length < 46; t++) {
    let x = B.x + 8 + Math.round(r() * (B.w - 16) / step) * step, y = B.y + 8 + Math.round(r() * (B.h - 16) / step) * step; if (avoid(x, y)) continue;
    const pts = [[x, y]]; let dir = r() < 0.5 ? 0 : 1, ok = true;
    for (let s = 0, n = 2 + Math.floor(r() * 3); s < n; s++) {
      const len = (2 + Math.floor(r() * 6)) * step * (r() < 0.5 ? -1 : 1); if (dir === 0) x += len; else y += len;
      if (x < B.x + 6 || x > B.x + B.w - 6 || y < B.y + 6 || y > B.y + B.h - 6 || avoid(x, y)) { ok = false; break; }
      pts.push([x, y]); dir = 1 - dir;
    }
    if (ok && pts.length > 2) traces.push(pts);
  }
  const c = document.createElement('canvas'); c.width = Math.ceil(B.w * RES); c.height = Math.ceil(B.h * RES); const g = c.getContext('2d'); g.scale(RES, RES); g.translate(-B.x, -B.y);
  g.lineCap = 'square'; g.lineJoin = 'miter';
  for (const pts of traces) {
    g.strokeStyle = hexA(ink.mid, 0.13); g.lineWidth = 0.8; g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
    for (const [x, y] of [pts[0], pts[pts.length - 1]]) { g.fillStyle = hexA(ink.mid, 0.28); g.fillRect(x - 1.5, y - 1.5, 3, 3); g.fillStyle = hexA(ink.line, 0.9); g.fillRect(x - 0.5, y - 0.5, 1, 1); }
    for (let k = 1; k < pts.length - 1; k++) { g.fillStyle = hexA(ink.mid, 0.2); g.fillRect(pts[k][0] - 1, pts[k][1] - 1, 2, 2); }
  }
  // the rune-hex lattice round the centre
  const hx = document.createElement('canvas'), R = 160, S = R * 2; hx.width = hx.height = S * RES; const h = hx.getContext('2d'); h.scale(RES, RES); h.translate(R, R);
  const s = 9, w = Math.sqrt(3) * s; h.font = '6px serif'; h.textAlign = 'center'; h.textBaseline = 'middle';
  for (let q = -12; q <= 12; q++) for (let p = -12; p <= 12; p++) {
    const x = (p + (q % 2 ? 0.5 : 0)) * w, y = q * s * 1.5, d = Math.hypot(x, y); if (d > R - 10 || d < HEART_HUB + 4) continue;
    const a = 0.32 * (1 - d / R); h.strokeStyle = hexA(ink.mid, a); h.lineWidth = 0.6; h.beginPath();
    for (let k = 0; k < 6; k++) { const an = Math.PI / 6 + k * Math.PI / 3; k ? h.lineTo(x + Math.cos(an) * s, y + Math.sin(an) * s) : h.moveTo(x + Math.cos(an) * s, y + Math.sin(an) * s); } h.closePath(); h.stroke();
    if (r() < 0.16) { h.fillStyle = hexA(ink.top, a * 1.6); h.fillText(HEART_RUNES[Math.floor(r() * HEART_RUNES.length)], x, y + 0.5); }
  }
  return (HEART_TECH[key] = { c, traces, hex: hx, R });
}
function heartTech(B, cx, cy, ink, now, A) {
  const T = heartBoard(B, cx, cy, ink), on = Math.min(1, (A.t || 1e9) / 600);
  ctx.save(); ctx.globalAlpha = on; ctx.drawImage(T.c, B.x, B.y, B.w, B.h); ctx.restore();
  // a few sparks running along the board's traces
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 4; k++) {
    const cyc = now / 3200 + k * 0.29, i = Math.floor(cyc * 1.7 + k * 11) % T.traces.length, f = cyc % 1, pts = T.traces[i];
    for (let j = 0; j < 8; j++) { const [x, y] = heartAlong(pts, Math.max(0, f - j * 0.02)), a = (1 - j / 8) * Math.sin(f * Math.PI) * on; ctx.fillStyle = j ? hexA(ink.mid, 0.6 * a) : `rgba(255,255,255,${0.9 * a})`; ctx.fillRect(Math.round(x) - (j ? 0.5 : 1), Math.round(y) - (j ? 0.5 : 1), j ? 1 : 2, j ? 1 : 2); }
  }
  // the hex lattice
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.75 * on; ctx.drawImage(T.hex, cx - T.R, cy - T.R, T.R * 2, T.R * 2); ctx.globalAlpha = 1;
  // (the turning scan that swept round over the lattice is gone: the user 2026-11-27, "remove that sonar effect")
  ctx.restore();
}
// HUD brackets on the buff tiles: corner marks just outside each tile, a thin tick line above it, and a status light that blinks
// slowly (lit lines only)
{ const base = heartTile; heartTile = (Br, lit, t, ink, now, b) => {
  base(Br, lit, t, ink, now, b);
  const W = HEART_TILE.w, H = HEART_TILE.h, x = t.x - W / 2 - 3, y = t.y - H / 2 - 3, w = W + 6, h = H + 6, L = 6, on = lit > 0;
  ctx.save(); ctx.strokeStyle = hexA(ink.mid, on ? 0.75 : 0.3); ctx.lineWidth = 1;
  for (const [px, py, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { ctx.beginPath(); ctx.moveTo(px + sx * L, py); ctx.lineTo(px, py); ctx.lineTo(px, py + sy * L); ctx.stroke(); }
  ctx.fillStyle = hexA(ink.mid, on ? 0.5 : 0.2); for (let i = 0; i < 9; i++) ctx.fillRect(x + 10 + i * 4, y - 3, 1, i % 3 ? 1.5 : 2.5);
  if (on) { const k = 0.5 + 0.5 * Math.sin(now / 900 + b * 1.3); ctx.fillStyle = hexA(ink.top, 0.4 + 0.5 * k); ctx.fillRect(x + w - 8, y - 3.5, 2.5, 2.5); }
  ctx.restore();
}; }
// THE SIX LINES' EFFECTS (2026-11-27): each line gives heartBonus(pr, id), a share (0.12 = +12%), while the Heart is in its slot.
const heartBonus = (pr, id) => { const c = heartCard(pr), i = HEART.branches.findIndex(B => B.id === id); return c && i >= 0 ? (heartOwn(c.hl.lv || 1, i) + heartGift(pr, i)) * HEART.branches[i].per / 100 : 0; };
const heartRoll = x => Math.floor(x) + (Math.random() < x % 1 ? 1 : 0);   // (a share of a whole, rounded by chance)
// Fortune: a second chance at a card from a monster, worth the bonus share of its usual card drop
{ const base = onMonsterKill; onMonsterKill = (game, w, m, ...a) => { const r = base(game, w, m, ...a), f = heartBonus(game.profile, 'fortune');
  if (f && m && !m.mimic && Math.random() < CARD_DROP(m.tier || 0) * f) w.drops.push({ kind: 'card', item: makeCard(m.sp, dropRank(m.tier || 0)), x: m.x + rand(-6, 6), y: m.y + rand(-4, 4) });
  return r; }; }
// Bounty: more gold from monsters and from the treasure hoards
{ const base = gainGold; gainGold = (game, w, m, mul = 1) => base(game, w, m, mul * (1 + heartBonus(game.profile, 'bounty'))); }
{ const base = takeHoard; takeHoard = (world, o) => { const pr = window.GAME && GAME.profile, g0 = pr ? pr.gold || 0 : 0, r = base(world, o), b = pr ? heartBonus(pr, 'bounty') : 0;
  if (pr && b && (pr.gold || 0) > g0) pr.gold += Math.round(((pr.gold || 0) - g0) * b); return r; }; }
// Wisdom: more EXP, from everything that gives it
{ let done = false; (function wait() { const g = window.GAME; if (!g || !g.gainExp) { setTimeout(wait, 250); return; } if (done) return; done = true;
  const ge = g.gainExp; g.gainExp = (n, ...a) => ge(n > 0 ? heartRoll(n * (1 + heartBonus(g.profile, 'wisdom'))) : n, ...a); })(); }
// Soulkeeper: more Souls from every source (melting, the Hall of Echoes, the Monster Book, selling level cards, letters): each
// rise in pr.souls is topped up by the bonus share, checked four times a second
{ const S = { pr: null, last: 0 }; setInterval(() => { const g = window.GAME, pr = g && g.profile; if (!pr) return;
  const v = pr.souls || 0; if (S.pr !== pr) { S.pr = pr; S.last = v; return; }
  if (v > S.last) { const b = heartBonus(pr, 'soul'), add = b ? heartRoll((v - S.last) * b) : 0; if (add) { pr.souls = v + add; if (g.toast && add >= 5) g.toast(`Soulkeeper: +${add} Souls`, HEART.col); } }
  S.last = pr.souls || 0; }, 250); }
// Kinship: level cards gather their kills faster
{ const base = hsoulGain; hsoulGain = (game, w, n) => base(game, w, n > 0 ? heartRoll(n * (1 + heartBonus(game.profile, 'kin'))) : n); }
// Harvest: a chance of one more crop at every harvest, and one more fish on a catch
{ const base = seasonHarvest; seasonHarvest = (game, crop, ...a) => { const r = base(game, crop, ...a), b = heartBonus(game.profile, 'harvest');
  if (b && crop && Math.random() < b) { addItem(game.profile, crop, 1); game.toast(`Harvest: one more ${ITEMS[crop] ? ITEMS[crop].name : crop}`, HEART.col); } return r; }; }
{ const base = catchFish; catchFish = (game, m, ...a) => { const r = base(game, m, ...a), b = heartBonus(game.profile, 'harvest');
  if (b && m && m.got && Math.random() < b) { addItem(game.profile, m.got[0], 1); game.toast(`Harvest: one more ${ITEMS[m.got[0]].name}`, HEART.col); } return r; }; }
// ITS CARD SHOWS ITS WEB, NOT A SPELL (2026-11-27, the user said BUILD IT to cleaning up its card): it is never cast and gives
// no combat passive, so its card's boxes show the web (hollowsoul.js asks heartWeb): nodes lit, the level of the next node and
// its strongest line; it has no card passive (the Hollow Sage's dodge it was built on never applied, and now is not shown).
function heartWeb(c) {
  const L = (c && c.hl && c.hl.lv) || 1; let bi = 0, bv = -1;
  HEART.branches.forEach((B, i) => { const v = heartOnLine(L, i) * B.per; if (v > bv) { bv = v; bi = i; } });
  const B = HEART.branches[bi], v = +bv.toFixed(1);
  return { nodes: heartNodes(L), next: heartNextAt(L), best: `${B.name} +${v}%`, bestName: B.name, bestV: `+${v}%`, bestShort: B.name.slice(0, 4) };
}
{ const base = cardPassives; cardPassives = c => c && c.hl && c.hl.theme === 'heart' ? [] : base(c); }


;
// ==== js/calmpop.js ====
'use strict';
// FEWER POP-UPS (2026-11-27, the user: "too much going on screen with pop-ups"; said BUILD IT to: one message at a time, small
// things to the log, no "+G" over every kill, calmer big cards and banners, and a POP-UPS setting). SETTINGS > POP-UPS:
//   FEW (the default)  only the newest message shows, a little shorter; small passive messages (pickups, +Souls / +coins / +gold,
//                      progress counts, level-card and Heart progress, bonus harvests, hunting heads-ups) go quietly to the
//                      journal's log instead of the screen; no "+12 G" floats over defeated monsters (the HUD's gold counts it);
//                      one big story card per sitting, and none while a fight is close (it waits, then the next ones are logged);
//                      an area's banner only the first time you find it (its name is always on the HUD), a zone's when you
//                      first arrive in it this sitting.
//   ALL                as before.
// Feedback for something you just did (a key press, a click, a menu) is never sent to the log.
const CALM = { life: 2200, few: () => ['few', 'feed'].includes(SET.popups || 'feed'),
  minor: [/^Found /, /^\+\d/, /^★ \+\d+ summon coin/, /^Soulkeeper:/, /^Harvest: one more/, /lights a new node/, /^Weekly challenges: \d/,
    /^Hollow Fragment \d/, /^Elite nearby/, /^New for your Monster Book/, /^★ Your target is near/, /\(upgrade\)$/, / equipped to [QER]$/,
    /Renown/, /^Caught /, /^The net also/, /^☆ Monster of the Day/, /^A treasure chest/, /prowls/, /^New mail/, /^Sent to Storage/] };
if (!['feed', 'few', 'all'].includes(SET.popups)) SET.popups = 'feed';   // ('feed': the corner feed, msgfeed.js, 2026-12-09)
{ const at = SET_ROWS.findIndex(R => R.id === 'tips');
  SET_ROWS.splice(at >= 0 ? at + 1 : SET_ROWS.length, 0, { id: 'popups', name: 'POP-UPS', steps: ['few', 'all'], label: v => (v === 'all' ? 'All' : 'Few  (calm)') }); }
// 1. small things to the log (passive ones only: not raised by a key, a click or an open menu)
let calmInputAt = -1e9;
addEventListener('keydown', () => { calmInputAt = performance.now(); }, true);
addEventListener('pointerdown', () => { calmInputAt = performance.now(); }, true);
(function calmWrap() {
  const g = window.GAME; if (!g || !g.toast) { setTimeout(calmWrap, 200); return; }
  const t0 = g.toast;
  g.toast = function (str, col) {
    const s = String(str), ev = window.event, mine = (ev && /^(key|pointer|mouse|click|touch)/.test(ev.type)) || this.menu || performance.now() - calmInputAt < 400;
    if (CALM.few() && !mine && CALM.minor.some(re => re.test(s))) { if (typeof logAdd === 'function') logAdd(this, s, col); return; }
    return t0.call(this, str, col);
  };
})();
// LIST2 item 4: a GUIDANCE toast (calmPriorityToast: Grandpa's errand, firstday.js) lives its full life and a little longer
// (CALM_PRIO.slow), is never cut short by a newer one, and the next message waits until it has gone; a First Steps tick
// waits CALM_PRIO.after more after it. Marked by its words (game.toast takes only words and a colour; several wrappers pass it on).
const CALM_PRIO = { words: new Map(), slow: 0.45, after: 1500, end: -1e9 };
function calmPriorityToast(game, str, col) {
  if (!game || !game.toast) return;
  CALM_PRIO.words.set(String(str), performance.now());
  for (const [k, at] of CALM_PRIO.words) if (performance.now() - at > 60000) CALM_PRIO.words.delete(k);
  game.toast(str, col);
}
// 2. one message at a time: the older ones fade out early, and every message is a little shorter
{ const base = drawToasts; drawToasts = dt => {
  const G = window.GAME, now = performance.now();
  if (G && G.toasts) {
    let up = false;
    for (const t of G.toasts) {
      if (t.calmPrio == null) { t.calmPrio = CALM_PRIO.words.has(String(t.str)); if (t.calmPrio) CALM_PRIO.words.delete(String(t.str)); }
      if (t.calmPrio) { up = true; t.t -= (dt || 0) * CALM_PRIO.slow; }
    }
    if (up) { CALM_PRIO.end = now; G.toastNext = Math.max(G.toastNext || 0, now + 120); G.newsNext = Math.max(G.newsNext || 0, now + 120); }
    const W = G.toastWait;
    if (!up && W && W.length && /^✔ First steps/.test(String(W[0][0])) && now - CALM_PRIO.end < CALM_PRIO.after) { G.toastNext = Math.max(G.toastNext || 0, CALM_PRIO.end + CALM_PRIO.after); G.newsNext = Math.max(G.newsNext || 0, CALM_PRIO.end + CALM_PRIO.after); }
  }
  if (G && G.toasts && CALM.few()) { TOAST_LOOK.life = CALM.life; const n = G.toasts.length; G.toasts.forEach((t, i) => { if (i < n - 1 && !t.calmPrio && t.t < CALM.life - 300) t.t = CALM.life - 300; }); }
  else TOAST_LOOK.life = 2600;
  return base(dt);
}; }
// 3. no "+12 G" over every defeated monster
{ const base = floatText; floatText = (world, x, y, str, ...a) => (CALM.few() && /^\+\d[\d,]* G$/.test(String(str)) ? undefined : base(world, x, y, str, ...a)); }
// 4. big story cards: one per sitting, never while a fight is close (it waits); later ones go to the log
const calmFight = g => { const w = g.world, p = w && w.player; return !!(p && w.actors && w.actors.some(o => o !== p && !o.dead && o.team !== p.team && o.kind !== 'npc' && Math.hypot(o.x - p.x, o.y - p.y) < 170)); };
// LIST2 item 3: an onboarding card (card.calmExempt: the FIRST STEPS welcome, firstgoals.js; YOUR JOURNEY, unlocks.js) always
// shows: it still waits out a close fight, but never goes to the log, and it is never pushed out of the waiting spot
{ let shown = 0, held = [];
  const calmLog = (game, C) => { if (typeof logAdd === 'function') logAdd(game, [C.head, C.title, C.line].filter(Boolean).join(' · '), '#ffe9a8'); };
  const base = drawGoalCard; drawGoalCard = (game, now, ...a) => {
    if (!CALM.few()) return base(game, now, ...a);
    const C = game.goalCard;
    if (C && !C.calmSeen) {
      const ex = !!C.calmExempt;
      if (!ex && shown >= 1) { calmLog(game, C); game.goalCard = null; return false; }
      if (calmFight(game) || held.length) {
        // (waiting: an onboarding card joins the line; another card takes the place of a waiting one that is not onboarding)
        if (ex) held.push(C);
        else { const i = held.findIndex(H => !H.calmExempt); if (i >= 0) { calmLog(game, held[i]); held[i] = C; } else if (!held.length) held.push(C); else calmLog(game, C); }
        game.goalCard = null; return false;
      }
      C.calmSeen = true; C.at = now; shown++;
    }
    if (!game.goalCard && held.length && !calmFight(game)) { const H = held.shift(); if (H.calmExempt || shown < 1) { game.goalCard = H; H.calmSeen = true; H.at = now; shown++; } else calmLog(game, H); }
    return base(game, now, ...a);
  }; }
// 5. banners: an area's only when you first find it; a zone's on your first arrival there this sitting
{ const zones = new Set();
  const base = journeyEnter; journeyEnter = (game, w, R, prevR, ...a) => {
    const r = base(game, w, R, prevR, ...a), B = game.banner; if (!CALM.few() || !B) return r;
    if (B.kind === 'chapter') { if (zones.has(R.zone)) game.banner = null; else zones.add(R.zone); }
    else if (B.kind === 'area' && !B.discovered) game.banner = null;
    return r;
  }; }

;
// ==== js/lvmail.js ====
'use strict';
// LEVEL CARDS COME BY MAIL (2026-11-27, the user: "add a check people get their level card delivered to mail"; chose all three):
//   1. EVERY LEVEL CARD BY LETTER: one won any way (Velmoth's drop, the forge, the Twilight Goddess, the goddess store, a gift)
//      arrives as a letter in the mailbox instead of straight into your cards; you take it out there. (game.pickup of a level card
//      becomes a letter, except while a letter is being claimed.) Each is noted in pr.lvEarned[theme] = { at, by, claimed }.
//   2. A SAFETY CHECK: now and then (with the mailbox's own check) every level card you have earned but do not hold, with no
//      letter for it waiting, is sent again ("a letter that went astray"). Earned means: noted in pr.lvEarned, or its rule is met
//      (the Holy Goddess's month, the story's end for Thank You, Ascension 10, 8 weekly weeks, the Heart bought, the Twilight
//      Goddess beaten).
//   3. A CHECKLIST: lvMailState(pr, theme) says where each card's letter is (not earned / waiting in the mailbox / received on a
//      date); the Soul Altar shows it under each card's path.
const LVMAIL = { claiming: false, every: 5000, last: 0,
  from: { dark: 'Velmoth, the Hollow Sage', holy: 'The golden stair', thanks: 'The Puddle Slime', twilight: 'The Twilight Goddess', star: 'A falling star', moon: 'The Moonwatch Warden', heart: 'The goddess' },
  text: theme => `A level card for you, hunter: the ${HS_NAMES[theme] || 'level card'}. It has no rank and grows with every kill, for ever. There is only one, and it is yours. Take it out of this letter.` };
const lvEarned = pr => pr.lvEarned = pr.lvEarned || {};
const lvLetterFor = (pr, theme) => (pr.mail || []).find(M => !M.claimed && ((M.gifts && M.gifts.cards) || []).some(c => c && c.hl === theme));
function lvSend(game, theme, by, again) {
  const pr = game.profile; if (!pr || hsOwned(pr, theme) || lvLetterFor(pr, theme)) return;
  const E = lvEarned(pr); E[theme] = E[theme] || { at: Date.now(), by }; E[theme].sent = Date.now();
  sendMail(game, { title: again ? `${HS_NAMES[theme]}: a letter that went astray` : `A level card: ${HS_NAMES[theme]}`, from: LVMAIL.from[theme] || '', text: LVMAIL.text(theme), gifts: { cards: [{ hl: theme }] } });
}
// 1. a level card picked up becomes a letter
(function lvWrap() {
  const g = window.GAME; if (!g || !g.pickup) { setTimeout(lvWrap, 200); return; }
  const base = g.pickup;
  g.pickup = function (d, ...a) {
    if (d && d.kind === 'card' && d.item && d.item.hl && !LVMAIL.claiming && this.profile) { lvSend(this, hsTheme(d.item), 'won'); return; }
    return base.call(this, d, ...a);
  };
})();
{ const base = mailClaim; mailClaim = (game, M, ...a) => {
  const lv = ((M && M.gifts && M.gifts.cards) || []).filter(c => c && c.hl).map(c => c.hl);
  LVMAIL.claiming = true; let r; try { r = base(game, M, ...a); } finally { LVMAIL.claiming = false; }
  const pr = game.profile;
  if (r && pr) for (const t of lv) { const E = lvEarned(pr); E[t] = E[t] || { at: M.at || Date.now(), by: 'mail' }; E[t].claimed = Date.now();
    if (t === 'heart' && typeof heartCard === 'function' && !heartCard(pr)) { const c = pr.cards.find(x => x.hl && hsTheme(x) === 'heart'); if (c) pr.heartSlot = c.uid; } }
  return r;
}; }
// 2. the safety check: earned but not held, and no letter waiting: send it again
const LV_RULES = {
  holy: pr => !!(pr.mailKeys || {}).holyGoddess,
  thanks: pr => !!(pr.story && pr.story.done) && !!(pr.mailKeys || {})[typeof TY === 'object' ? TY.key : 'thanksCard'],
  star: pr => ((pr.asc && pr.asc.lv) || 0) >= 10,
  moon: pr => (pr.wrWeeks || 0) >= 8,
  heart: pr => !!pr.heartBought,
  twilight: pr => typeof raidState === 'function' && ((raidState(pr).goddess || {}).clears || 0) > 0,
};
function lvCheck(game) {
  const pr = game.profile, now = Date.now(); if (!pr || typeof sendMail !== 'function' || now - LVMAIL.last < LVMAIL.every) return; LVMAIL.last = now;
  for (const t of Object.keys(HS_NAMES)) {
    const earned = !!lvEarned(pr)[t] || (LV_RULES[t] && LV_RULES[t](pr));
    if (earned && !hsOwned(pr, t) && !lvLetterFor(pr, t)) lvSend(game, t, 'rule', true);
  }
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); lvCheck(game); return r; }; }
// 3. where a card's letter is, for the checklist
function lvMailState(pr, t) {
  const E = lvEarned(pr)[t], own = hsOwned(pr, t), L = lvLetterFor(pr, t);
  if (L) return { k: 'waiting', line: 'Its letter is waiting in your mailbox' };
  if (own) { const at = E && (E.claimed || E.at); return { k: 'got', line: at ? `Received ${new Date(at).toLocaleDateString()}` : 'Received' }; }
  return { k: 'none', line: 'Its letter comes when you earn it' };
}
// the goddess store's Heart and the forge now send letters too (they called pickup or pushed the card)
if (typeof HEART === 'object') HEART.byMail = true;

;
// ==== js/rank.js ====
'use strict';
// THE RANKING BOARD (2026-11-27, the user: "add a ranking board: how many days it took to reach the end game"; chose both kinds,
// "if they want to upload the win days with their name they can", and all three finish lines). Pause menu > RANKING.
//   FINISH LINES  story (the Sun Sovereign falls: pr.story.done), lv100 (level MAX_LV), ch6 (Chapter VII, the last chapter:
//                 G8, 2026-11-27, every chapter done, Chapter VI and the Homecoming epilogue both; the id stays 'ch6' so saved
//                 results, this device's list and the server's board, which knows the lines story / lv100 / ch6, still read). Each is written once in pr.finish[line] = { at, days, playMs, est } when first reached:
//                 days = calendar days from the hero's first day (pr.born) to that day, counting both; playMs = play time then.
//   FIRST DAY     pr.born, set when a hero is new; an older hero gets its earliest known play day (pr.playDays, the Holy
//                 Goddess's month start) and is marked est ("about"). A line already reached before this was added is also
//                 marked est: the day is the day it was first seen, so the count is an upper bound.
//   THIS DEVICE   every finish of every hero played here, kept apart from the save (localStorage zch_rank) so it survives a new
//                 game; fastest first.
//   ONLINE        through the game server (tools/serve.py /rank/): a hero who is on the rankings (pr.rankOn, asked once: rankjoin.js), with
//                 the hero's name; one row a hero, the best kept. Nothing is sent before the player says yes.
// (G8: the third line is the last chapter, Chapter VII · Homecoming, with Chapter VI done too; its id stays 'ch6')
const RANK = { lines: ['story', 'lv100', 'ch6'], names: { story: 'The Sun Sovereign', lv100: `Level ${MAX_LV}`, ch6: 'Chapter VII' },
  sub: { story: 'the story’s end', lv100: 'the level cap', ch6: 'every chapter, the Homecoming too' }, col: '#ffd27a', key: 'zch_rank', ridKey: 'zch_rank_id' };
// LIST2 item 10 (2026-11-28): each save slot shares on the online board under its own id (slot 1 keeps 'zch_rank_id', slot 2
// uses 'zch_rank_id_s2', core.js saveSlotTag), so a slot 2 hero no longer replaces slot 1's line. The device list (zch_rank) stays shared.
RANK.ridKey = saveSlotTag(RANK.ridKey);
const rankDayMs = d => d * 864e5 + new Date(d * 864e5).getTimezoneOffset() * 60000;   // (local midnight of day number d, as dayNo counts)
function rankBorn(pr) {
  if (pr.born) return pr.born;
  const P = pr.playDays || {}, days = Object.keys(P).filter(k => /^\d+$/.test(k)).map(Number), cands = [];
  if (days.length) cands.push(rankDayMs(Math.min(...days)));
  if (P._pruned) cands.push(rankDayMs(+P._pruned - 7));
  if (pr.hsStart) cands.push(pr.hsStart);
  const fresh = (pr.playMs || 0) < 10 * 60000 && (pr.lv || 1) <= 2;
  pr.born = fresh || !cands.length ? Date.now() : Math.min(...cands); pr.bornEst = !fresh;
  return pr.born;
}
const rankDays = (pr, at) => Math.max(1, dayNo(at) - dayNo(rankBorn(pr)) + 1);
const rankHeroId = pr => pr.heroId || (pr.heroId = 'h' + Math.round(rankBorn(pr)).toString(36) + (pr.cls || ''));   // (from the hero's first day, so it stays the same even before the save is written)
function rankReached(pr, line) {
  if (line === 'story') return !!(pr.story && pr.story.done);
  if (line === 'lv100') return lvPeak(pr) >= MAX_LV;   // (regression.js: a hero who went back to level 1 reached it)
  // G8: the last story chapter (the last in CHAPTERS, Chapter VI) is complete and so is Chapter VII · Homecoming (homecoming.js)
  if (line === 'ch6') {
    if (typeof CHAPTERS === 'undefined' || !CHAPTERS.length || !pr.story) return false;
    const i = CHAPTERS.length - 1, last = pr.story.ch > i || pr.story.step === -2;
    return last && !!(pr.homecoming && pr.homecoming.step === 'done');
  }
  return false;
}
const rankLocal = () => { try { return JSON.parse(localStorage.getItem(RANK.key) || '[]'); } catch (e) { return []; } };
function rankKeep(pr, line, F) {
  const L = rankLocal().filter(e => !(e.hero === rankHeroId(pr) && e.line === line));
  L.push({ hero: rankHeroId(pr), name: (pr.look && pr.look.name) || 'Hero', cls: (CLASSES[pr.cls] || {}).name || '', line, days: F.days, playMs: F.playMs, at: F.at, est: !!F.est });
  try { localStorage.setItem(RANK.key, JSON.stringify(L.slice(-200))); } catch (e) {}
}
// each second: write a finish line the first time it is reached
function rankTick(game) {
  const pr = game.profile; if (!pr || game.scene !== 'world') return;
  rankBorn(pr); const F = pr.finish = pr.finish || {}, first = !pr.finishSeen; pr.finishSeen = true; let changed = false;
  for (const line of RANK.lines) {
    if (F[line] || !rankReached(pr, line)) continue;
    const at = Date.now(); F[line] = { at, days: rankDays(pr, at), playMs: Math.round(pr.playMs || 0), est: !!pr.bornEst || first };
    rankKeep(pr, line, F[line]); changed = true;
    if (!first) game.toast(`${RANK.names[line]} reached in ${F[line].days} day${F[line].days === 1 ? '' : 's'}! See it on the RANKING board (pause menu)`, RANK.col);
  }
  if (changed) game.save();
}
setInterval(() => { try { if (window.GAME) rankTick(GAME); } catch (e) {} }, 1000);
// the online board
const rankNewRid = () => 'r' + Math.random().toString(36).slice(2) + Date.now().toString(36);
const rankDevRid = () => { try { let r = localStorage.getItem(RANK.ridKey); if (!r) { r = rankNewRid(); localStorage.setItem(RANK.ridKey, r); } return r; } catch (e) { return null; } };
// (2026-12-19, tester: "I pressed it twice and it doesn't update my score, it adds a new entry... add a unique id for a save")
// The id now lives in the save itself (pr.rankId), so a hero keeps one row on every board (the invasion boards too, invRid) on any
// device, slot or after the browser's storage is cleared. A hero who already shared keeps the id this device used for them, so their
// rows stay theirs; a hero who never shared gets a fresh id of their own (no longer the slot's, which a new hero in that slot used to take over).
// ONE ID FOR LIFE (2026-12-30, a player: "My account often disconnects it's record from the rankings", BUILD IT): a copy of a save from
// before the id was made got a new one in every fresh browser (an incognito window, a new phone), and so a second row. The id is now
// worked out from pr.hsStart, the exact moment the save was first seen, which never changes: every copy of a hero gets the same id.
// Rows under an older id (kept in pr.rankId until then, or in pr.rankWas) are handed over by the server first: rankMove.
const RANK_ID = /^[A-Za-z0-9_-]{8,40}$/;
function rankLifeRid(pr) {
  pr.hsStart = pr.hsStart || Date.now(); const s = 'zch-hero-' + pr.hsStart;
  const h = seed => { let a = 0xdeadbeef ^ seed, b = 0x41c6ce57 ^ seed; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
  return 'k' + h(11) + h(29);
}
const rankRid = () => {
  const pr = typeof GAME === 'object' && GAME && GAME.profile;
  if (!pr) return rankDevRid() || rankNewRid();
  if (RANK_ID.test(pr.rankId || '')) return pr.rankId;
  // (a hero who shared before the id lived in the save: this device's old id is theirs, and its rows move over)
  let dev = null; try { dev = localStorage.getItem(RANK.ridKey); } catch (e) {}
  if (dev && RANK_ID.test(dev) && (Object.keys(pr.rankShared || {}).length || (pr.pact && pr.pact.share))) pr.rankWas = [dev];
  pr.rankId = rankLifeRid(pr);
  try { if (GAME.save) GAME.save(); } catch (e) {}
  return pr.rankId;
};
// an older id's rows go to the id for life, on every board at once. Until the server has done it the older id stays in use, so nothing
// is ever shared into a second row; a server that can't do it yet, or can't be reached, is asked again after a while.
const RANK_MV = { busy: null, wait: 0 };
function rankMove(pr) {
  if (!pr) return Promise.resolve(); if (RANK_MV.busy) return RANK_MV.busy;
  const now = rankRid(), life = rankLifeRid(pr), was = [...new Set([...(pr.rankWas || []), now])].filter(r => r !== life && RANK_ID.test(r)).slice(0, 6);
  if (GAME.profile !== pr || !was.length || Date.now() < RANK_MV.wait) return Promise.resolve();
  return RANK_MV.busy = rankCall('rank/move', { rid: life, was }).then(r => {
    if (!r || !r.ok) { RANK_MV.wait = Date.now() + 600000; return; }
    pr.rankId = life; delete pr.rankWas; if (GAME.profile === pr) GAME.save();
  }).catch(() => { RANK_MV.wait = Date.now() + 60000; }).finally(() => { RANK_MV.busy = null; });
}
async function rankCall(path, body) {
  const r = await fetch(typeof srvUrl === 'function' ? srvUrl(path) : path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  if (!r.ok && r.status !== 400) throw new Error('http ' + r.status); return r.json();
}
// THE SCREEN (2026-11-27, the user: "the menu for ranking looks flat"; "it's online and use the magic circuit effect"; "add a globe
// being projected"; BUILD IT to the mock-up). Online first: a globe of light projected from a crystal on a stone-and-gold
// dais at the left (it turns slowly; a pin for each hunter who shared, the top three in gold, silver and bronze), circuit
// lines (deckcircuit.js dcVein) from its edge to the top three, raised plates with medals for the list on the right, the
// three finish lines as pills at the top, and YOUR HERO in a sunken panel at the bottom with the SHARE button. If the game
// server can't be reached, the list shows the heroes played on this device instead. Text follows the readable-text rule:
// 7.5 px or more, near-white, on dark backings over the background.
// THE INVASION BOARDS (2026-12-07, the user: "add the invasion ranking into global ranking also"): two more pills after the three
// finish lines, DEFENDERS and INVADERS, the same top 10s as the invasion RECORDS (invasion.js INV_BOARDS, tools/serve.py
// /invboard/list?by=def|inv). SHARE here is the invasion's own one choice (pr.pact.share, invBoardPost); taking a hero off the
// boards stays in the invasion RECORDS. RG.inv[m.line - 3] is the board while m.line >= 3.
// FOUR GROUPS (2026-12-12, a player: "the first 3 leaderboard categories have quite a bit of overlap", asking for Ascension, card
// collection, Tower and PvP, and that new ones shouldn't "overload the leaderboard screen"; the user picked mock-up B, BUILD IT).
// Four group pills at the top, JOURNEY · POWER · COLLECTION · HUNTERS, and under a group with more than one board a small row of
// chips for its boards, so a new board joins a group's row and the top never grows:
//   JOURNEY     the three finish lines as one board (tools/serve.py /rank/journey): each hero's days to the Sun Sovereign, level
//               100 and Chapter VII as three stamps, ranked by how many are reached, then the days to the last of them. One SHARE
//               sends all the lines reached (the saved results and the old per-line boards still read).
//   POWER       Ascension (pr.asc.lv), Tower (pr.tower.best), Arena (pr.pvp best RP, against CPU rivals): /rank/score
//   COLLECTION  the Monster Book (book.js pr.book pages out of every species): /rank/score board=book
//               and Farming (2026-12-25, the user: "add farming level to ranking"): the Farm Level, pr.farmer.lv, board=farm
//   HUNTERS     Invaders and Defenders, the invasion boards as before (invasion.js INV_BOARDS, /invboard/)
// A score board's SHARE sends your number as it is now; SHARE AGAIN sends a newer one. ←→ (or Q / E) change the group, Tab the board.
const RK_GROUPS = [{ name: 'Journey', boards: ['journey'] }, { name: 'Power', boards: ['asc', 'tower', 'arena', 'combo', 'dummy', 'rdmg', 'rtime4'] }, { name: 'Collection', boards: ['book', 'farm'] }, { name: 'Hunters', boards: ['inv', 'def'] }];
const rkBookTot = () => typeof mbookList === 'function' ? mbookList().length : 0;
const rkBookPages = pr => typeof mbookList === 'function' && pr && pr.book ? mbookList().filter(sp => pr.book[sp]).length : 0;
// THE THREE CARDS OF A DAMAGE RECORD (2026-12-25, the user: "for any damage in ranking can see the 3 cards they used to do that damage"):
// the cards in Q, E and R, written down when a Combo or Raid Damage record is set (pr.comboCards, pr.oraid.dmgCards), shared with the number
// and shown small on its row; a tap on the row (or C) shows them big. As { s: species, t: rank, u: 1 if Sunforged, f: a merged card's parts }.
// A record from before this has none. (2026-12-26, the user pressed SHARE and no cards came: such a record is shared with the cards held
// at that moment, marked cn and called 'cards now' on the board, until the record is beaten: rkCardsSend.)
function rkCardsSend(pr, K) {
  if (!K.cards) return {}; const own = K.cards(pr); if (rkCardsOf({ cards: own }).length) return { cards: own };
  const L = rkCardsNow(pr); return rkCardsOf({ cards: L }).length ? { cards: L, cn: 1 } : {};
}
function rkCardsNow(pr) {
  const by = new Map((pr.cards || []).map(c => [c.uid, c])), one = c => ({ s: c.sp, t: c.tier || 0, ...(c.sun ? { u: 1 } : {}) }), flat = c => c.fusion ? c.fusion.flatMap(flat) : [c];
  return (pr.spells || []).slice(0, 3).map(u => by.get(u)).filter(Boolean).map(c => c.fusion ? { s: cardIconSpecies(c), t: c.tier || 0, f: flat(c).slice(0, 6).map(one) } : one(c));
}
// back into cards to draw (one this game does not know, from a newer game, is left out); kept on the row
function rkCardsOf(e) {
  if (!e) return []; if (e._cards) return e._cards; const ok = q => q && typeof q.s === 'string' && Object.prototype.hasOwnProperty.call(SPECIES, q.s) && !!(SPECIES[q.s].spell && ARCH[SPECIES[q.s].spell.a] && (SPECIES[q.s].sig || SPECIES[q.s].sigs)), tier = q => clamp(Math.round(+q.t || 0), 0, 9), one = (q, i) => ({ uid: 'rk' + i + q.s, sp: q.s, tier: tier(q), ...(q.u ? { sun: true } : {}) });
  const L = (Array.isArray(e.cards) ? e.cards : []).slice(0, 3).map((q, i) => { if (!ok(q)) return null; if (!Array.isArray(q.f)) return one(q, i); const P = q.f.filter(ok).map(one); return P.length > 1 ? { ...fuseCards(P), uid: 'rkf' + i, tier: tier(q) } : one(q, i); }).filter(Boolean);
  Object.defineProperty(e, '_cards', { value: L, enumerable: false }); return L;
}
const RK_BOARDS = {
  journey: { chip: 'Journey', sub: 'Days to the story’s end, level 100 and Chapter VII' },
  asc: { chip: 'Ascension', sub: `Ascension levels earned past level ${MAX_LV}`, mine: pr => (pr.asc && pr.asc.lv) || 0, fmt: n => `Ascension ${n}`, need: `Earn an Ascension level past level ${MAX_LV} to join` },
  tower: { chip: 'Tower', sub: 'The highest Abyss Tower floor cleared', mine: pr => (pr.tower && pr.tower.best) || 0, fmt: n => `Floor ${n}`, need: 'Clear a floor of the Abyss Tower to join' },
  arena: { chip: 'Arena', sub: 'The best Ranked Arena points, against CPU rivals', mine: pr => pr.pvp ? Math.max(pr.pvp.best || 0, pr.pvp.rp || 0) : 0, fmt: n => `${n} RP`, need: 'Win a Ranked Arena match to join' },
  // (2026-12-25: the TOTAL DAMAGE counter's best, dmgfont.js comboBestTick)
  combo: { chip: 'Combo', sub: 'The most damage in one combo, up to a 3 second rest', mine: pr => pr.comboBest || 0, cards: pr => pr.comboCards, fmt: n => `${Math.round(n).toLocaleString()} dmg`, need: 'Land a few hits in a row to join' },
  // (2026-12-28, the user: "add training dummy to its own ranking": the tower's ten second test, towerfit.js fitTick)
  dummy: { chip: 'Dummy', sub: 'The most damage to the dummy in 10 seconds', mine: pr => pr.fitBest || 0, cards: pr => pr.fitCards, fmt: n => `${Math.round(n).toLocaleString()} dmg`, need: 'Take the tower’s 10 second dummy test to join' },
  // (2026-12-22, raid update item 9: the online raid's two boards; rtime ranks the lowest time first, tools/serve.py SCORE_LOW)
  rdmg: { chip: 'Raid Damage', sub: 'The most damage dealt in one online raid fight', mine: pr => (pr.oraid && pr.oraid.dmg) || 0, cards: pr => pr.oraid && pr.oraid.dmgCards, fmt: n => `${Math.round(n).toLocaleString()} dmg`, need: 'Fight the Ashen Behemoth in an online raid to join' },
  // (rtime4, 2026-12-23: the boss has four times the health, so its clear times are a board of their own; the old one is kept, unshown)
  rtime4: { low: true, chip: 'Fastest Raid', sub: 'The fastest online raid clear', mine: pr => (pr.oraid && typeof orState === 'function' && orState(pr).best) || 0, fmt: n => typeof orFmt === 'function' ? orFmt(n) : `${Math.round(n / 1000)} s`, need: 'Clear an online raid to join' },
  book: { chip: 'Monster Book', sub: 'Monster Book pages: every species defeated', mine: pr => rkBookPages(pr), tot: rkBookTot, fmt: (n, t) => t ? `${n} / ${t}` : `${n} pages`, need: 'Defeat a monster to fill your first page' },
  farm: { chip: 'Farming', sub: 'The highest Farm Level', mine: pr => pr.farmer && pr.farmer.lv > 1 ? pr.farmer.lv : 0, fmt: n => `Farm Lv ${n}`, need: 'Reach Farm Level 2 to join' },
  inv: { chip: 'Invaders', sub: 'The most successful invasions of other worlds', inv: true },
  def: { chip: 'Defenders', sub: 'The most living invaders defeated in their own world', inv: true },
};
const RK_STAMP = { story: 'Sun', lv100: `Lv${MAX_LV}`, ch6: 'VII' };
const RG = { holo: 0.65, sphere: 0.766, tone: null, gx: 150, gy: 132, R: 60, pt: 248, lx: 300, lw: 318, ly: 48, lyChips: 60, lb: 288, land: null, crystal: 0,
  pills: [0, 1, 2, 3].map(i => ({ x: 300 + i * 81, y: 22, w: 75, h: 16 })), chipY: 41, chipH: 13,
  share: { x: 506, y: 306, w: 100, h: 20 },
  med: [['#ffe08a', '#9a6a10', '#ffd27a'], ['#f0f2fa', '#6a6e80', '#d8dcf0'], ['#f0b888', '#7a4220', '#e0a878']] };
let rankMenu = () => ({ type: 'rank', g: 0, sub: {}, scroll: 0, J: null, S: {}, inv: {}, busy: false, msg: '' });
const rankBoard = m => { const G = RK_GROUPS[m.g] || RK_GROUPS[0]; return G.boards[Math.min(G.boards.length - 1, m.sub[m.g] || 0)]; };
const rankInvBy = m => { const b = rankBoard(m); return RK_BOARDS[b].inv ? b : null; };
const rankListTop = m => RK_GROUPS[m.g].boards.length > 1 ? RG.lyChips : RG.ly;
// (the journey's list stops a little higher: its stamps' key sits under it, beside the scroll count)
const rankListBot = m => rankBoard(m) === 'journey' ? RG.lb - 5 : RG.lb;
// the chips under the group pills, right-aligned under them
function rankChips(m) {
  const G0 = RK_GROUPS[m.g]; if (G0.boards.length < 2) return [];
  // (few: the seasons, rankseason.js, a window of that many chips around the one shown)
  const f0 = G0.few && G0.boards.length > G0.few ? clamp((m.sub[m.g] || 0) - (G0.few >> 1), 0, G0.boards.length - G0.few) : 0, G = G0.few ? { boards: G0.boards.slice(f0, f0 + G0.few) } : G0;
  // (a row too wide for the list's width sits closer together, so it never covers the words under the title)
  const tw = G.boards.map(b => textW(RK_BOARDS[b].chip, 7.5)), N = tw.length, room = RG.lw - tw.reduce((a, b) => a + b, 0), wide = room >= N * 14 + (N - 1) * 4, gap = wide ? 4 : 3, ws = tw.map(w => w + (wide ? 14 : Math.max(5, (room - (N - 1) * 3) / N))); let x = RG.lx + RG.lw - ws.reduce((a, b) => a + b, 0) - gap * (ws.length - 1);
  return G.boards.map((b, i) => { const r = { b, i: i + f0, x, y: RG.chipY, w: ws[i], h: RG.chipH }; x += ws[i] + gap; return r; });
}
const rankFmtTime = ms => { const h = Math.floor((ms || 0) / 3600000), m = Math.floor((ms || 0) / 60000) % 60; return h ? `${h}h ${m}m` : `${m}m`; };
const rankOrd = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const rkName = pr => (pr.look && pr.look.name) || 'Hero';
const rkCls = pr => (CLASSES[pr.cls] || {}).name || '';
const rkRg = pr => (pr.regress && pr.regress.n) || undefined;   // (raid update item 10: a regressed hero's name shows in pearl on the boards)
// a row's name: plain white, or in pearl for a hero who has regressed (pearl.js), then (you); shrunk to fit its room
function rkNameDraw(e, me, x, y, room, big) {
  let nm = e.name || 'Hero'; const you = me ? '  (you)' : '', pearl = e.rg && typeof pearlName === 'function';
  // (a name too long for its room even at the smallest size ends in …)
  { const wide = s => (pearl ? pearlW(s, 7.5, e.rg) : textW(s, 7.5)) + (you ? textW(you, 7.5) : 0) > room; if (wide(nm)) { while (nm.length > 3 && wide(nm + '…')) nm = nm.slice(0, -1); nm = nm.trimEnd() + '…'; } }
  if (!pearl) { const s = nm + you; text(s, x, y, '#ffffff', fitSize(s, room, big, 7.5), 'left'); return; }
  let z = big; while (z > 7.5 && pearlW(nm, z, e.rg) + (you ? textW(you, z) : 0) > room) z -= 0.25;
  const w = pearlName(nm, x, y, z, e.rg, 'left'); if (you) text(you, x + w, y, '#ffffff', z, 'left');
}
// a journey's order: most lines reached, then the days to the last of them, then play time (the server's rank_journey)
const rkJourneyKey = e => { const d = RANK.lines.filter(l => e[l]).map(l => e[l].days); return [-d.length, d.length ? Math.max(...d) : 0, e.playMs || 0]; };
const rkCmp = (a, b) => { const A = rkJourneyKey(a), B = rkJourneyKey(b); return A[0] - B[0] || A[1] - B[1] || A[2] - B[2]; };
// this device's heroes, as journeys (when the game server can't be reached)
function rankLocalJourneys() {
  const H = {};
  for (const e of rankLocal()) { const j = H[e.hero] = H[e.hero] || { hero: e.hero, name: e.name, cls: e.cls, playMs: 0 }; j[e.line] = { days: e.days, est: !!e.est }; j.playMs = Math.max(j.playMs, e.playMs || 0); }
  return Object.values(H).sort(rkCmp);
}
// the rows to show
function rankData(game, m) {
  const b = rankBoard(m);
  if (RK_BOARDS[b].inv) { const B = m.inv[b]; if (!B || B.state === 'load') return null;
    return { rows: B.top || [], n: B.n || 0, online: true, inv: b, place: B.place || 0, err: B.state === 'ok' ? '' : B.msg || 'The board could not be reached' }; }
  const B = b === 'journey' ? m.J : m.S[b]; if (!B || B.state === 'load') return null;
  if (b === 'journey' && B.state !== 'ok') { const rows = rankLocalJourneys(); return { rows, n: rows.length, online: false, place: 0, err: '' }; }
  return { rows: B.top || [], n: B.n || 0, online: true, tall: !!RK_BOARDS[b].cards, place: B.place || 0, err: B.state === 'ok' ? '' : B.msg || 'The board could not be reached' };
}
function rankIsMe(game, m, e, D, i) {
  const pr = game.profile;
  if (D.inv) return !!(D.place && D.place === i + 1 && invPr(pr).share);
  if (!D.online) return e.hero === rankHeroId(pr);
  return !!D.place && D.place === i + 1;
}
function rankLoad(m, b) {
  const into = B => { if (b === 'journey') m.J = B; else m.S[b] = B; }, B = { state: 'load', top: [] }; into(B);
  const path = () => b === 'journey' ? `rank/journey?rid=${encodeURIComponent(rankRid())}` : `rank/score?board=${b}&rid=${encodeURIComponent(rankRid())}`;
  const pr = GAME.profile, get = () => rankCall(path());
  // (on the rankings: a newer record, or a row that isn't there, goes up by itself first)
  rankMove(pr).then(get).then(r => (r.err || !rankAutoNeed(pr, b, !r.place) ? r : rankPost(GAME, pr, b).then(get, () => r))).then(r => { if (r.err) Object.assign(B, { state: 'err', msg: r.err === 'bad board' ? 'This board opens with the next server update' : r.err }); else Object.assign(B, { state: 'ok', top: r.top || [], n: r.n || 0, place: r.place || 0 }); })
    .catch(() => Object.assign(B, { state: 'err', msg: 'The game server can’t be reached' }));
}
// what hero pr has to share on board b: [path, body], or the words saying why not
function rankBody(pr, b) {
  if (b === 'journey') {
    const F = pr.finish || {}, lines = {}; for (const l of RANK.lines) if (F[l]) lines[l] = { days: F[l].days, playMs: F[l].playMs, est: !!F[l].est };
    if (!Object.keys(lines).length) return 'Reach the Sun Sovereign, level 100 or Chapter VII first';
    return ['rank/journey', { rid: rankRid(), name: rkName(pr), cls: rkCls(pr), lines, rg: rkRg(pr) }];
  } else {
    const K = RK_BOARDS[b], n = K.mine(pr); if (!n) return K.need; if (K.shut && K.shut()) return 'This season is over';
    return ['rank/score', { rid: rankRid(), board: b, name: rkName(pr), cls: rkCls(pr), lv: pr.lv || 1, n, tot: K.tot ? K.tot() : undefined, playMs: Math.round(pr.playMs || 0), rg: rkRg(pr), ...rkCardsSend(pr, K) }];
  }
}
// sends it (after any older id's rows have moved over) and notes in the save what was sent; rejects when the server can't be reached
function rankPost(game, pr, b) {
  return rankMove(pr).then(() => {
    if (!rankOn(pr)) return { err: 'Not on the rankings' };
    const body = game.profile === pr ? rankBody(pr, b) : 'Another hero is playing'; if (typeof body === 'string') return { err: body };
    RANK_AUTO.at = Date.now(); const key = rankAutoKey(pr, b);
    RANK_AUTO.sent[b] = Date.now();
    return rankCall(...body).then(r => { const wait = r.err && /^(Slow down|That is a lot|The board is waking)/.test(r.err); if (r.err ? r.err === 'bad board' : !(r.skipped || []).length) RANK_AUTO.tried[b] = key; RANK_AUTO.why[b] = r.err && !wait && r.err !== 'bad board' ? (r.err === 'bad entry' ? 'The server could not read this result' : r.err) : ''; if (!rankOn(pr)) { rankLate(pr); return { err: 'Not on the rankings' }; } if (r.err) return r; const left = r.left = Array.isArray(r.skipped) ? r.skipped : [];   // (journey results it left out: the good ones went up)
    pr.rankShared = pr.rankShared || {}; pr.rankPlace = pr.rankPlace || {};
    if (b === 'journey') { for (const l of Object.keys(body[1].lines)) if (!left.includes(l)) pr.rankShared[l] = true; } else pr.rankShared[b] = body[1].n;
    pr.rankPlace[b] = r.place; if (game.profile === pr) game.save(); return r; });
  });
}
// THE BOARDS KEEP UP BY THEMSELVES (2026-12-30): for a hero on the rankings (pr.rankOn, rankjoin.js) every record goes up without a press: when
// you open that board, and while you play: about a minute after it is made, one board at a time (first: ms between boards that have nothing of
// yours yet; every: between the others), and the same board at most every ten minutes (again), for a record that keeps growing.
// (netShared, not game.net: the pact keeps an empty room open by default, and that is no company)
const RANK_AUTO = { every: 60000, first: 10000, again: 600000, at: 0, tried: {}, sent: {}, why: {}, hero: null };
const rkInvKey = pr => { const P = invPr(pr); return P.defLive || P.wins ? `${P.defLive || 0}/${P.wins || 0}` : ''; };   // (the two hunter boards go up together, as 'inv')
const rankAutoKey = (pr, b) => pr.rankId + ':' + (RK_BOARDS[b].inv ? rkInvKey(pr) : b === 'journey' ? RANK.lines.filter(l => (pr.finish || {})[l]).join() : RK_BOARDS[b].mine(pr));
// is there something to send? gone: the board has no row of this hero's. A number the server took is sent once only; one it turned down
// (too little play time yet, a crowded minute) is tried again later (again)
function rankAutoNeed(pr, b, gone) {
  const K = RK_BOARDS[b]; if (!pr || !K || !rankOn(pr) || netShared(GAME) || GAME.profile !== pr) return false;
  if (RANK_AUTO.hero !== pr) { Object.assign(RANK_AUTO, { hero: pr, tried: {}, sent: {}, why: {} }); }
  if (K.inv) { const s = rkInvKey(pr); return b === 'inv' && !!s && invServer() && RANK_AUTO.tried[b] !== rankAutoKey(pr, b) && (gone || (pr.rankShared || {}).inv !== s); }
  if (b !== 'journey' && !K.mine(pr)) return false;
  if ((K.shut && K.shut()) || RANK_AUTO.tried[b] === rankAutoKey(pr, b)) return false; if (gone) return true;
  const S = pr.rankShared || {}; if (b === 'journey') return RANK.lines.some(l => (pr.finish || {})[l] && !S[l]);
  const n = K.mine(pr); return !!n && (typeof S[b] !== 'number' || (K.low ? n < S[b] : n > S[b]));
}
setInterval(() => { try {
  const g = window.GAME, pr = g && g.profile; if (!pr || netShared(g) || document.hidden || g.scene === 'title') return;
  if (!rankOn(pr)) return; const now = Date.now(), A = RANK_AUTO;
  if (!A.at) { A.at = now - A.every + 15000; return; }   // (the first look a quarter of a minute into play)
  if (now - A.at < A.first || RANK_MV.busy) return;
  const S = pr.rankShared || {}, L = RK_GROUPS.flatMap(G => G.boards).filter(q => rankAutoNeed(pr, q) && now - (A.sent[q] || 0) > A.again), b = L.find(q => !rankShared(pr, q)) || L[0];
  if (b && (!rankShared(pr, b) || now - A.at >= A.every)) { if (RK_BOARDS[b].inv) rankInvPost(g).catch(() => {}); else rankPost(g, pr, b).catch(() => {}); }
  else if (now - A.at >= A.every) { A.at = now; rankMove(pr); }
} catch (e) {} }, 5000);
// both hunter boards in one post
function rankInvPost(game) {
  const pr = game.profile; return rankMove(pr).then(() => new Promise((ok, no) => {
    if (game.profile !== pr || !rankOn(pr)) return ok(); const s = rkInvKey(pr), key = rankAutoKey(pr, 'inv'), A = RANK_AUTO; A.at = A.sent.inv = Date.now(); invPr(pr).share = true;
    invBoardPost(game, () => { A.tried.inv = key; A.why.inv = ''; if (!rankOn(pr)) rankLate(pr); else (pr.rankShared = pr.rankShared || {}).inv = s; if (game.profile === pr) game.save(); ok(); }, e => { if (/kinder/.test(e)) A.why.inv = e; if (!rankOn(pr)) rankLate(pr); no(new Error(e)); });
  }));
}
// the screen's button: on or off the rankings, for every board (rankjoin.js rankSwitch)
function rankPress(game, m) {
  const was = rankOn(game.profile); m.msg = rankSwitch(game, m);
  if (rankOn(game.profile) !== was) { m.S = {}; m.J = null; m.inv = {}; }
}
// has this hero shared on board b (for the journey: any of its lines)?
const rankShared = (pr, b) => { const S = pr.rankShared || {}; return b === 'journey' ? RANK.lines.some(l => S[l]) : !!S[b]; };
function rankInvLoad(m, by) {
  if (typeof invServer !== 'function' || !invServer()) { m.inv[by] = { state: 'off', top: [], msg: 'The hunter boards need a game server' }; return; }
  const B = m.inv[by] = { state: 'load', top: [] };
  invBoardCall(`invboard/list?by=${by}&rid=${encodeURIComponent(invRid())}`).then(r => r.place || !rankAutoNeed(GAME.profile, 'inv', true) ? r : rankInvPost(GAME).then(() => invBoardCall(`invboard/list?by=${by}&rid=${encodeURIComponent(invRid())}`)).catch(() => r)).then(r => { if (m.inv[by] === B) Object.assign(B, { state: 'ok', top: r.top || [], n: r.n || 0, place: r.place || 0 }); })
    .catch(e => { if (m.inv[by] === B) Object.assign(B, { state: 'err', msg: String(e.message || e) }); });
}
// (2026-12-07, the user: "Yes, fix it": on a phone the touch BACK button, touch.js, stood over SHARE's right end. With touch on,
// SHARE narrows a little and slides left to clear BACK and OK, measured from the buttons themselves twice a second; the line beside it shrinks to fit.)
function rgShareRect() {
  const B = RG.share; if (typeof TOUCH === 'undefined' || !TOUCH.on) return B;
  const now = performance.now(); if (RG.shareR && now - RG.shareAt < 500) return RG.shareR;
  RG.shareAt = now; let x = B.x, w = B.w;
  try {
    const c = document.querySelector('canvas').getBoundingClientRect(), k = c.width / VW;
    for (const e of document.querySelectorAll('#tc .b')) {
      const t = e.textContent.trim(); if (t !== 'BACK' && t !== 'OK') continue;
      const r = e.getBoundingClientRect(); if (!r.width) continue;
      const L = (r.left - c.left) / k, T = (r.top - c.top) / k, Bo = (r.bottom - c.top) / k;
      if (T < B.y + B.h + 2 && Bo > B.y - 2 && L < x + w + 4) { w = 84; x = Math.min(x, L - 6 - w); }
    }
  } catch (e) {}
  return (RG.shareR = { ...B, x: Math.max(RG.lx + 150, x), w });
}
// a line beside SHARE that fits its room at 7 px at the least (touch uses large text): first the part before a " · ", then
// "to join the board" becomes "to join", then cut with … (rgLine draws it)
function rgFitText(s, room) {
  if (textW(s, 7) <= room) return s;
  if (s.includes(' · ')) { const a = s.split(' · ')[0]; if (textW(a, 7) <= room) return a; s = a; }
  if (s.endsWith(' the board') && textW(s.slice(0, -10), 7) <= room) return s.slice(0, -10);
  while (s.length > 4 && textW(s + '…', 7) > room) s = s.slice(0, -1);
  return s + '…';
}
function rgLine(s, x, y, room) { const t = rgFitText(s, room); text(t, x, y, '#ffffff', fitSize(t, room, 8, 7), 'left'); }
// the rows' places on screen: the top three taller (every row on a damage board, for its cards), then as many as fit, from the scroll
function rankLayout(D, scroll, ly = RG.ly, lb = RG.lb) {
  const out = []; let y = ly;
  for (let i = scroll; D && i < D.rows.length; i++) { const h = i < 3 || D.tall ? 30 : 23; if (y + h > lb) break; out.push({ i, y, h }); y += h + 5; }
  return out;
}
// the window with a row's three cards: a tap on the row or C opens it; ←→ go to the next hunter who has some; anything else closes it
const RKC = { x: VW / 2 - 232, y: 46, w: 464, h: 262, cw: 112, ch: 168, cy: 88 };
const rkcArrow = d => ({ x: d < 0 ? RKC.x + 8 : RKC.x + RKC.w - 32, y: RKC.y + 112, w: 24, h: 34 });
const rkcClose = () => ({ x: RKC.x + RKC.w - 30, y: RKC.y + 7, w: 22, h: 20 });
function rkcStep(D, i, d) { for (let k = i + d; k >= 0 && k < D.rows.length; k += d) if (rkCardsOf(D.rows[k]).length) return k; return -1; }
// the row it shows: a place on the board, or 'me' for this hero's own record (the YOUR HERO panel), shared or not
function rkcRow(game, m, D) { if (m.show !== 'me') return D && D.rows[m.show]; const pr = game.profile, K = RK_BOARDS[rankBoard(m)]; return K.cards ? { name: rkName(pr), rg: rkRg(pr), n: K.mine(pr), ...rkCardsSend(pr, K) } : null; }
function updateRankCards(game, m, D, k) {
  const e = rkcRow(game, m, D); if (!e) { m.show = null; return; }
  if (m.show !== 'me') for (const d of [-1, 1]) { const A = rkcArrow(d); if ((d < 0 ? k.l || k.u : k.r || k.d) || clicked(A.x, A.y, A.w, A.h)) { const n = rkcStep(D, m.show, d); if (n >= 0) m.show = n; return; } }
  const X = rkcClose(); if (k.back || k.ok || hit('KeyC') || clicked(X.x, X.y, X.w, X.h) || (clicked(0, 0, VW, VH) && !clicked(RKC.x, RKC.y, RKC.w, RKC.h))) m.show = null;
}
function drawRankCards(game, m, D, now) {
  const e = rkcRow(game, m, D), own = m.show === 'me'; if (!e) return; const K = RK_BOARDS[rankBoard(m)], L = rkCardsOf(e), { x, y, w, h, cw, ch, cy } = RKC, cx = x + w / 2, gap = 14, x0 = cx - (L.length * cw + (L.length - 1) * gap) / 2;
  ctx.fillStyle = 'rgba(4,3,10,0.78)'; ctx.fillRect(0, 0, VW, VH); rgPlate(x, y, w, h, '#ffd27a', '#2e2648', '#120f22');
  const s = `${own ? 'Your record' : rankOrd(m.show + 1)} · ${K.fmt(e.n || 0)}${e.cn ? ` · cards ${own ? 'you hold now' : 'held when shared'}, not at the record` : ''}`; rkNameDraw(e, own || rankIsMe(game, m, e, D, m.show), x + 16, y + 15, w - 60, 11); text(s, x + 16, y + 30, '#ffd27a', fitSize(s, w - 60, 9.5, 7.5), 'left');
  L.forEach((c, i) => { const X = x0 + i * (cw + gap); drawCardFront(c, X, cy, cw, ch, now, { detail: true }); const N = cardName(c); text(N, X + cw / 2, cy + ch + 11, '#ffffff', fitSize(N, cw + gap - 4, 9, 7)); text(`Rank ${RANKS[c.tier]}`, X + cw / 2, cy + ch + 23, '#ffe8a0', 8); });
  if (!own) for (const d of [-1, 1]) if (rkcStep(D, m.show, d) >= 0) { const A = rkcArrow(d); rgPlate(A.x, A.y, A.w, A.h, 'rgba(170,150,255,0.8)', '#3a3258', '#1a1530'); text(d < 0 ? '◀' : '▶', A.x + A.w / 2, A.y + A.h / 2 + 0.5, '#ffffff', 10); }
  const X = rkcClose(); rgPlate(X.x, X.y, X.w, X.h, 'rgba(170,150,255,0.8)', '#3a3258', '#1a1530'); text('✕', X.x + X.w / 2, X.y + X.h / 2 + 0.5, '#ffffff', 9);
}
function updateRank(game, m) {
  const k = navInput(); if (m.show != null) { updateRankCards(game, m, rankData(game, m), k); return; } if (k.back) { game.closeMenu(); return; }
  const to = (g, s) => { s = s || 0; if (g !== m.g || s !== (m.sub[g] || 0)) { m.g = g; m.sub[g] = s; m.scroll = 0; m.msg = ''; m.show = null; } };
  const NG = RK_GROUPS.length, cur = m.sub[m.g] || 0;
  if (k.l || hit('KeyQ')) to((m.g + NG - 1) % NG, m.sub[(m.g + NG - 1) % NG]);
  if (k.r || hit('KeyE')) to((m.g + 1) % NG, m.sub[(m.g + 1) % NG]);
  // (Tab walks every board: the next one in the group, then on to the next group)
  if (hit('Tab')) { if (cur + 1 < RK_GROUPS[m.g].boards.length) to(m.g, cur + 1); else to((m.g + 1) % NG, 0); }
  RG.pills.forEach((P, i) => { if (clicked(P.x, P.y, P.w, P.h)) to(i, m.sub[i]); });
  for (const C of rankChips(m)) if (clicked(C.x, C.y, C.w, C.h)) to(m.g, C.i);
  const b = rankBoard(m);
  if (RK_BOARDS[b].inv) { if (!m.inv[b]) rankInvLoad(m, b); }
  else if (!(b === 'journey' ? m.J : m.S[b])) rankLoad(m, b);
  const D = rankData(game, m), n = D ? D.rows.length : 0, fit = rankLayout(D, m.scroll, rankListTop(m), rankListBot(m)).length;
  if (k.u) m.scroll = Math.max(0, m.scroll - 1); if (k.d && m.scroll + fit < n) m.scroll++;
  if (RK_BOARDS[b].cards && D) {
    const L = rankLayout(D, m.scroll, rankListTop(m), rankListBot(m)), q = L.find(({ i, y, h }) => rkCardsOf(D.rows[i]).length && (clicked(RG.lx, y, RG.lw, h) || hit('KeyC'))); if (q) { m.show = q.i; return; }
  }
  const B = rgShareRect(); if (RK_BOARDS[b].cards && clicked(RG.lx, 296, B.x - 6 - RG.lx, 40) && RK_BOARDS[b].mine(game.profile) && rkCardsOf(rkCardsSend(game.profile, RK_BOARDS[b])).length) { m.show = 'me'; return; } if (clicked(B.x, B.y, B.w, B.h) || k.ok) rankPress(game, m);
}
// ---- drawing
function rgBack(now) {
  const g = ctx.createRadialGradient(VW * 0.25, VH * 0.42, 10, VW * 0.5, VH * 0.5, VW * 0.8);
  g.addColorStop(0, '#221c40'); g.addColorStop(0.55, '#0f0c20'); g.addColorStop(1, '#05040a'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  ctx.strokeStyle = 'rgba(150,130,230,0.055)'; ctx.lineWidth = 0.6; const R = 12, hw = R * Math.sqrt(3);
  for (let row = 0, y = 0; y < VH + R; row++, y += R * 1.5) for (let x = (row % 2 ? hw / 2 : 0); x < VW + hw; x += hw) {
    ctx.beginPath(); for (let a = 0; a < 6; a++) { const an = Math.PI / 6 + a * Math.PI / 3; ctx[a ? 'lineTo' : 'moveTo'](x + Math.cos(an) * R, y + Math.sin(an) * R); } ctx.closePath(); ctx.stroke();
  }
  const r = seededRng(909);
  for (let n = 0; n < 7; n++) {
    let x = 20 + r() * (VW - 40), y = 20 + r() * (VH - 40); const pts = [[x, y]];
    for (let k = 0; k < 4; k++) { if (k % 2 === 0) x = Math.max(18, Math.min(VW - 18, x + (r() - 0.5) * 160)); else y = Math.max(18, Math.min(VH - 18, y + (r() - 0.5) * 120)); pts.push([Math.round(x) + 0.5, Math.round(y) + 0.5]); }
    ctx.strokeStyle = 'rgba(140,120,230,0.13)'; ctx.lineWidth = 2; ctx.beginPath(); pts.forEach(([a, b], k) => k ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); ctx.stroke();
    ctx.strokeStyle = 'rgba(170,150,255,0.28)'; ctx.lineWidth = 0.6; ctx.stroke();
    ctx.fillStyle = 'rgba(170,150,255,0.45)'; for (const [a, b] of [pts[0], pts[pts.length - 1]]) ctx.fillRect(a - 1.5, b - 1.5, 3, 3);
    if (n % 2 === 0) { const [a, b] = heartAlong(pts, ((now / 6000) + n * 0.31) % 1); ctx.fillStyle = 'rgba(230,220,255,0.8)'; ctx.beginPath(); ctx.arc(a, b, 1.1, 0, 7); ctx.fill(); }
  }
  const x = 10, y = 10, w = VW - 20, h = VH - 20;
  ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 3; rrect(ctx, x, y, w, h, 8); ctx.stroke();
  const fg = ctx.createLinearGradient(0, y, 0, y + h); fg.addColorStop(0, '#f0d28a'); fg.addColorStop(0.5, '#a07a30'); fg.addColorStop(1, '#e0bc70');
  ctx.strokeStyle = fg; ctx.lineWidth = 1.4; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 8); ctx.stroke();
  ctx.strokeStyle = 'rgba(240,210,138,0.35)'; ctx.lineWidth = 0.6; rrect(ctx, x + 4, y + 4, w - 8, h - 8, 6); ctx.stroke();
  ctx.fillStyle = '#e8c878';
  for (const [cx, cy, sx, sy] of [[x + 6, y + 6, 1, 1], [x + w - 6, y + 6, -1, 1], [x + 6, y + h - 6, 1, -1], [x + w - 6, y + h - 6, -1, -1]]) { ctx.fillRect(cx, cy, 14 * sx, 1.5 * sy); ctx.fillRect(cx, cy, 1.5 * sx, 14 * sy); }
}
function rgGlobe(cx, cy, R, now, nPins) {
  const rot = now / 11000, tilt = 0.38;
  const P = (lat, lon) => { const l = lon + rot, x = Math.cos(lat) * Math.sin(l), y = Math.sin(lat), z = Math.cos(lat) * Math.cos(l); return [cx + x * R, cy - (y * Math.cos(tilt) - z * Math.sin(tilt)) * R, y * Math.sin(tilt) + z * Math.cos(tilt)]; };
  const sg = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
  sg.addColorStop(0, 'rgba(150,215,255,0.42)'); sg.addColorStop(0.65, 'rgba(50,110,200,0.22)'); sg.addColorStop(1, 'rgba(30,60,150,0.4)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
  const seg = (a, b) => { ctx.strokeStyle = `rgba(150,220,255,${(a[2] + b[2]) / 2 > 0 ? 0.42 : 0.08})`; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); };
  ctx.lineWidth = 0.6;
  for (let m = 0; m < 12; m++) { let pv = null; for (let k = 0; k <= 24; k++) { const p = P(-Math.PI / 2 + k * Math.PI / 24, m * Math.PI / 6); if (pv) seg(pv, p); pv = p; } }
  for (const lat of [-1.05, -0.52, 0, 0.52, 1.05]) { let pv = null; for (let k = 0; k <= 48; k++) { const p = P(lat, k * Math.PI / 24); if (pv) seg(pv, p); pv = p; } }
  if (!RG.land) { const r = seededRng(77), L = []; for (const [la, lo, s] of [[0.55, 0.3, 1], [0.25, 1.5, 0.8], [-0.45, 2.3, 1.1], [0.75, 3.5, 0.9], [-0.2, 4.5, 1.2], [0.35, 5.4, 0.7]]) for (let i = 0; i < 90 * s; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.45 * s; L.push([la + Math.sin(a) * d * 0.75, lo + Math.cos(a) * d]); } RG.land = L; }
  for (const [la, lo] of RG.land) { const p = P(la, lo); if (p[2] < 0) continue; ctx.fillStyle = `rgba(190,238,255,${0.2 + 0.5 * p[2]})`; ctx.fillRect(p[0] - 0.9, p[1] - 0.9, 1.8, 1.8); }
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip(); ctx.fillStyle = 'rgba(8,16,40,0.2)';
  const sc = (now / 60) % 3; for (let y = cy - R + sc; y < cy + R; y += 3) ctx.fillRect(cx - R, y, 2 * R, 0.7); ctx.restore();
  const hg = ctx.createRadialGradient(cx - R * 0.42, cy - R * 0.46, 0, cx - R * 0.42, cy - R * 0.46, R * 0.55);
  hg.addColorStop(0, 'rgba(255,255,255,0.3)'); hg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(170,228,255,0.85)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(170,228,255,0.25)'; ctx.beginPath(); ctx.arc(cx, cy, R + 5, -0.9, 0.9); ctx.stroke();
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-now / 14000); ctx.strokeStyle = 'rgba(170,228,255,0.35)'; ctx.lineWidth = 0.8;
  for (let i = 0; i < 36; i++) { const a = i * Math.PI / 18; ctx.beginPath(); ctx.moveTo(Math.cos(a) * (R + 9), Math.sin(a) * (R + 9)); ctx.lineTo(Math.cos(a) * (R + (i % 3 ? 11 : 14)), Math.sin(a) * (R + (i % 3 ? 11 : 14))); ctx.stroke(); }
  ctx.restore();
  const r = seededRng(31);   // (a pin for each hunter who shared, up to 24; where they sit is decoration only)
  for (let i = 0; i < Math.min(24, nPins); i++) { const la = (r() - 0.5) * 2.2, lo = r() * 6.28, p = P(la, lo); if (p[2] < 0.05) continue; const c = i < 3 ? RG.med[i][2] : '#bfe8ff';
    ctx.globalAlpha = 0.4 + 0.6 * p[2]; ctx.strokeStyle = c; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0], p[1] - 7); ctx.stroke();
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(p[0], p[1] - 8, i < 3 ? 2.4 : 1.6, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
}
// the painted base toned to the scene: a little darker and less saturated, a cool blue light from the globe on its top half
function rgToned(im) {
  if (RG.tone) return RG.tone;
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d');
  g.filter = 'brightness(0.82) saturate(0.8)'; g.drawImage(im, 0, 0); g.filter = 'none';
  g.globalCompositeOperation = 'source-atop';
  const lg = g.createLinearGradient(0, 0, 0, c.height); lg.addColorStop(0, 'rgba(120,190,255,0.32)'); lg.addColorStop(0.45, 'rgba(90,120,220,0.12)'); lg.addColorStop(1, 'rgba(20,10,40,0.35)');
  g.fillStyle = lg; g.fillRect(0, 0, c.width, c.height);
  return (RG.tone = c);
}
// the user's own painting of the globe: since the same day a tiny round planet ("make the globe like a real globe with mini trees";
// a little world with a cottage, trees, a pond and a car; the game's Z seal set on the cottage's roof, "2" of four). Earlier:
// (same day: "the globe part looks less like the in-game graphics"; painted from a prompt,
// like the base and the hub icon). A painting can't turn, so it stays still and is kept alive calmly: one faint scanline band
// drifting down through it, and a pin for each hunter who shared (up to 24, the top three gold, silver, bronze) blinking
// softly in turn. Until the picture loads, the drawn turning globe (rgGlobe).
// the planet painting turned into a hologram (made once per strength): its colours pulled toward pale blue, a cool light from
// above and a deeper blue below, and fine dark scanlines; shared with the loading screen's look
function rgHolo(im, k) {
  const key = 'h' + k; if (RG[key]) return RG[key];
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d');
  g.filter = `saturate(${1 - 0.65 * k}) brightness(${1 + 0.12 * k})`; g.drawImage(im, 0, 0); g.filter = 'none';
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = `rgba(120,200,255,${0.42 * k})`; g.fillRect(0, 0, c.width, c.height);
  const lg = g.createLinearGradient(0, 0, 0, c.height); lg.addColorStop(0, `rgba(220,245,255,${0.18 * k})`); lg.addColorStop(1, `rgba(40,90,200,${0.25 * k})`); g.fillStyle = lg; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = `rgba(10,20,50,${0.28 * k})`; for (let y = 0; y < c.height; y += 4) g.fillRect(0, y, c.width, 1.5);
  return (RG[key] = c);
}
function rgGlobeArt(cx, cy, R, now, nPins) {
  const im = img('assets/rank_globe.png'); if (!(im && im.complete && im.naturalWidth)) return rgGlobe(cx, cy, R, now, nPins);
  const w = 2 * R / RG.sphere, h = w * im.naturalHeight / im.naturalWidth;   // (the picture is wider than its sphere: the trees stand out round it)
  // (part of the projection, same day: "doesn't blend with the whole projection"; BUILD IT to "Medium": colours pulled toward the
  // beam's pale blue, a little see-through, fine scanlines, a faint rim of light and a soft glow where the beam meets it)
  const k = RG.holo, flick = 1 - 0.04 * k * (Math.sin(now / 90) * Math.sin(now / 37) > 0.6 ? 1 : 0);
  ctx.save(); ctx.globalAlpha = (1 - 0.22 * k) * flick; ctx.imageSmoothingEnabled = true; ctx.drawImage(rgHolo(im, k), cx - w / 2, cy - h / 2, w, h); ctx.restore();
  ctx.save(); ctx.strokeStyle = `rgba(170,228,255,${0.55 * k})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R + 0.5, 0, 7); ctx.stroke();
  const gl = ctx.createRadialGradient(cx, cy + R, 2, cx, cy + R, R * 0.8); gl.addColorStop(0, `rgba(150,220,255,${0.3 * k})`); gl.addColorStop(1, 'rgba(150,220,255,0)');
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip();
  const by = cy - R + ((now / 5200) % 1) * 2 * R, sg = ctx.createLinearGradient(0, by - 10, 0, by + 10);
  sg.addColorStop(0, 'rgba(190,235,255,0)'); sg.addColorStop(0.5, `rgba(190,235,255,${0.1 + 0.12 * k})`); sg.addColorStop(1, 'rgba(190,235,255,0)');
  ctx.fillStyle = sg; ctx.fillRect(cx - R, by - 10, 2 * R, 20);
  ctx.restore();
  const r = seededRng(31), on = Math.floor(now / 900);
  for (let i = 0; i < Math.min(24, nPins); i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * R * 0.78, x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d * 0.9), c = i < 3 ? RG.med[i][2] : '#bfe8ff';
    const lit = on % Math.max(1, Math.min(24, nPins)) === i;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x - 1, y - 6, 3, 7);
    ctx.fillStyle = c; ctx.fillRect(x, y - 6, 1, 6); ctx.fillRect(x - 1.5, y - 9, 3.5, 3.5);
    if (lit) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 0.5, y - 8.5, 1.5, 1.5); }
  }
}
// the lines from the globe to the top three, in the pixel style (same day, the user: "the lines connecting to the names don't
// blend in well"; BUILD IT to the mock-up): 1 px lines in the globe's pale blue with a dark drop shadow, square pads at the
// bends, a small gold socket on the globe's rim, the last stretch and its pad in the medal colour, a 2 px spark stepping along
function rgPixVein(pts, col, now, i) {
  const P = pts.map(([x, y]) => [Math.round(x), Math.round(y)]), n = P.length;
  // the line: 1 px, the globe's pale blue; the last stretch in the medal colour
  for (let j = 0; j + 1 < n; j++) {
    const [ax, ay] = P[j], [bx, by] = P[j + 1], last = j === n - 2;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    if (ay === by) ctx.fillRect(Math.min(ax, bx), ay + 1, Math.abs(bx - ax) + 1, 1); else ctx.fillRect(ax + 1, Math.min(ay, by), 1, Math.abs(by - ay) + 1);
    ctx.fillStyle = last ? col : 'rgba(150,215,250,0.75)';
    if (ay === by) ctx.fillRect(Math.min(ax, bx), ay, Math.abs(bx - ax) + 1, 1); else ctx.fillRect(ax, Math.min(ay, by), 1, Math.abs(by - ay) + 1);
  }
  // square pads at the bends, the medal colour at the plate end
  for (let j = 1; j < n; j++) { const [x, y] = P[j], end = j === n - 1; ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x - 1, y - 1, 4, 4); ctx.fillStyle = end ? col : '#9fd8f8'; ctx.fillRect(x - 1, y - 1, 3, 3); if (!end) { ctx.fillStyle = '#e8f8ff'; ctx.fillRect(x, y, 1, 1); } }
  // the socket on the globe's rim: a small gold-ringed square
  { const [x, y] = P[0]; ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x - 3, y - 2, 7, 6); ctx.fillStyle = '#c9963a'; ctx.fillRect(x - 3, y - 3, 6, 6); ctx.fillStyle = '#1a1630'; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = '#bfe8ff'; ctx.fillRect(x - 1, y - 1, 2, 2); }
  // a 2 px spark stepping along, one pixel at a time
  const seg = P.slice(1).map((q, j) => Math.abs(q[0] - P[j][0]) + Math.abs(q[1] - P[j][1])), tot = seg.reduce((a, b) => a + b, 0);
  let d = Math.floor(((now / 2400 + i * 0.29) % 1) * tot), j = 0; while (j < seg.length - 1 && d > seg[j]) d -= seg[j++];
  const [ax, ay] = P[j], [bx, by] = P[j + 1], sx = ax + Math.sign(bx - ax) * Math.min(d, Math.abs(bx - ax)), sy = ay + Math.sign(by - ay) * Math.min(d, Math.abs(by - ay));
  ctx.fillStyle = '#ffffff'; ctx.fillRect(sx - 0.5, sy - 0.5, 2, 2);
}
function rgBeam(cx, top, bot, R) {
  // (the beam is wider at the top, the user: "a bit more wide"; and it no longer ends in a flat edge above the crystal, "the
  // projection cone cuts off at the bottom": it tapers down into the crystal's tip, brightest there, with a soft glow on the tip)
  const tip = bot + 14, g = ctx.createLinearGradient(0, tip, 0, top); g.addColorStop(0, 'rgba(150,220,255,0.5)'); g.addColorStop(0.2, 'rgba(130,210,255,0.32)'); g.addColorStop(1, 'rgba(120,205,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - 3, tip); ctx.lineTo(cx - R - 12, top); ctx.lineTo(cx + R + 12, top); ctx.lineTo(cx + 3, tip); ctx.closePath(); ctx.fill();
  const gl = ctx.createRadialGradient(cx, bot + 6, 0, cx, bot + 6, 16); gl.addColorStop(0, 'rgba(200,240,255,0.45)'); gl.addColorStop(1, 'rgba(200,240,255,0)');
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, bot + 6, 16, 0, 7); ctx.fill(); ctx.restore();
}
// a short upright cylinder, shaded like metal or stone: top at y, height h
function rgCyl(cx, y, rx, ry, h, dark, mid, lite, trim) {
  const g = ctx.createLinearGradient(cx - rx, 0, cx + rx, 0); g.addColorStop(0, dark); g.addColorStop(0.28, lite); g.addColorStop(0.55, mid); g.addColorStop(1, dark);
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx - rx, y); ctx.lineTo(cx - rx, y + h); ctx.ellipse(cx, y + h, rx, ry, 0, Math.PI, 0, true); ctx.lineTo(cx + rx, y); ctx.closePath(); ctx.fill();
  const t = ctx.createLinearGradient(0, y - ry, 0, y + ry); t.addColorStop(0, lite); t.addColorStop(1, dark);
  ctx.fillStyle = t; ctx.beginPath(); ctx.ellipse(cx, y, rx, ry, 0, 0, 7); ctx.fill();
  if (trim) { ctx.strokeStyle = trim; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(cx, y, rx, ry, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.ellipse(cx, y + h, rx, ry, 0, 0, Math.PI); ctx.stroke(); }
}
// the projector: a stone step, an engraved drum with runes, a turning rune ring, three gold claws holding a floating crystal
function rgPedestal(cx, ty, now) {
  const gold = ctx.createLinearGradient(cx - 60, 0, cx + 60, 0); gold.addColorStop(0, '#6a4a12'); gold.addColorStop(0.3, '#ffe7a0'); gold.addColorStop(0.6, '#c9963a'); gold.addColorStop(1, '#5a3a0a');
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.ellipse(cx, ty + 44, 70, 11, 0, 0, 7); ctx.fill();
  rgCyl(cx, ty + 30, 60, 11, 9, '#15131c', '#3a3644', '#5e5a6a', gold);
  rgCyl(cx, ty + 12, 40, 8, 18, '#0f0d16', '#2c2838', '#4a4560', gold);
  ctx.save(); ctx.beginPath(); ctx.rect(cx - 40, ty + 12, 80, 26); ctx.clip();
  for (let i = -3; i <= 3; i++) { const x = cx + Math.sin(i * 0.42) * 40, k = Math.cos(i * 0.42);
    ctx.strokeStyle = `rgba(240,210,138,${0.25 * k})`; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x, ty + 15 + 2 * k); ctx.lineTo(x, ty + 30 + 6 * k); ctx.stroke();
    if (i < 3) { const x2 = cx + Math.sin((i + 0.5) * 0.42) * 40, k2 = Math.cos((i + 0.5) * 0.42); ctx.fillStyle = `rgba(140,215,255,${0.35 + 0.35 * k2 * (0.6 + 0.4 * Math.sin(now / 900 + i))})`; ctx.fillRect(x2 - 1.2, ty + 21 + 5 * k2, 2.4, 2.4); } }
  ctx.restore();
  ctx.fillStyle = '#07060c'; ctx.beginPath(); ctx.ellipse(cx, ty + 12, 30, 6, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(cx, ty + 12); ctx.scale(1, 6 / 30); ctx.rotate(now / 8000); ctx.strokeStyle = 'rgba(140,215,255,0.6)'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.stroke();
  ctx.fillStyle = 'rgba(180,235,255,0.8)'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.fillRect(Math.cos(a) * 18 - 2, Math.sin(a) * 18 - 2, 4, 4); } ctx.restore();
  const cy = ty - 12 + Math.sin(now / 1400) * 1.2;
  for (const s of [-1, 0, 1]) {
    const bx = cx + s * 25, by = ty + 12 + (s ? 3 : 6), tx = cx + s * 12, tyy = cy + 2;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(cx + s * 27, cy + 12, tx, tyy); ctx.stroke();
    ctx.strokeStyle = gold; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,245,210,0.7)'; ctx.lineWidth = 0.6; ctx.stroke();
  }
  ctx.save(); ctx.translate(cx, cy); ctx.scale(1.45, 1.45);
  const P = [[0, -11], [7, -3], [5, 7], [0, 10], [-5, 7], [-7, -3]];
  const cg = ctx.createLinearGradient(-7, -11, 7, 10); cg.addColorStop(0, '#e8f8ff'); cg.addColorStop(0.45, '#6cc4f0'); cg.addColorStop(1, '#1a4a8a');
  ctx.fillStyle = cg; ctx.beginPath(); P.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(10,30,70,0.8)'; ctx.lineWidth = 0.7; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(0, 10); ctx.moveTo(-7, -3); ctx.lineTo(7, -3); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.moveTo(-1, -9); ctx.lineTo(-5.5, -3.5); ctx.lineTo(-2, -3.5); ctx.closePath(); ctx.fill();
  ctx.restore();
  RG.crystal = cy - 15;
}
function rgPlate(x, y, w, h, rim, a, b) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, x + 2, y + 3, w, h, 5); ctx.fill();
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; rrect(ctx, x, y, w, h, 5); ctx.fill();
  ctx.strokeStyle = rim; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 5); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.beginPath(); ctx.moveTo(x + 5, y + 1.6); ctx.lineTo(x + w - 5, y + 1.6); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.moveTo(x + 5, y + h - 1.2); ctx.lineTo(x + w - 5, y + h - 1.2); ctx.stroke();
}
function rgMedal(x, y, r, M, n) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.arc(x + 1, y + 1.5, r, 0, 7); ctx.fill();
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, 0, x, y, r); g.addColorStop(0, M[0]); g.addColorStop(1, M[1]);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.strokeStyle = M[1]; ctx.lineWidth = 1; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(x, y, r - 2.2, 0, 7); ctx.stroke();
  ctx.fillStyle = M[1]; ctx.beginPath(); ctx.arc(x, y, r - 3.2, 0, 7); ctx.fill(); text(String(n), x, y + 0.6, '#ffffff', 8.5);
}
function rgSocket(x, y, n) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(150,130,230,0.6)'; ctx.lineWidth = 0.8; ctx.stroke(); text(String(n), x, y + 0.5, '#ffffff', n > 99 ? 7.5 : 8);
}
function rgPill(P, label, on) {
  const { x, y, w, h } = P;
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, x + 1, y + 2, w, h, h / 2); ctx.fill();
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  if (on) { g.addColorStop(0, '#a07020'); g.addColorStop(1, '#5a3a0a'); } else { g.addColorStop(0, '#3a3258'); g.addColorStop(1, '#1a1530'); }
  ctx.fillStyle = g; rrect(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.strokeStyle = on ? '#ffd27a' : 'rgba(170,150,255,0.55)'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, h / 2); ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 0.5, on ? '#ffffff' : '#f0ecff', fitSize(label, w - 10, 8, 7.5));
}
const rgBacking = (cx, y, w, h = 15) => { ctx.fillStyle = 'rgba(8,6,16,0.8)'; rrect(ctx, cx - w / 2, y, w, h, 5); ctx.fill(); };
// a chip under the group pills: the board's name, the chosen one lit gold
function rgChip(C, on) {
  const { x, y, w, h } = C;
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, x + 1, y + 1.5, w, h, 3); ctx.fill();
  ctx.fillStyle = on ? '#463878' : 'rgba(22,18,40,0.95)'; rrect(ctx, x, y, w, h, 3); ctx.fill();
  ctx.strokeStyle = on ? '#ffd27a' : 'rgba(170,150,255,0.5)'; ctx.lineWidth = on ? 1 : 0.7; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 3); ctx.stroke();
  text(RK_BOARDS[C.b].chip, x + w / 2, y + h / 2 + 0.5, on ? '#ffe8a0' : '#f0ecff', 7.5);
}
// a journey's three stamps, right-aligned at x1: the days to each finish line, gold when reached, a dash when not yet
function rgStamps(e, x1, cy) {
  let x = x1;
  for (const l of [...RANK.lines].reverse()) {
    const F = e[l], s = F ? `${RK_STAMP[l]} ${F.est ? '≤' : ''}${F.days}d` : `${RK_STAMP[l]} –`, w = textW(s, 7.5) + 8;
    ctx.fillStyle = F ? 'rgba(70,52,18,0.95)' : 'rgba(20,16,36,0.95)'; rrect(ctx, x - w, cy - 6, w, 12, 3); ctx.fill();
    ctx.strokeStyle = F ? '#ffd27a' : 'rgba(150,140,190,0.55)'; ctx.lineWidth = 0.7; rrect(ctx, x - w + 0.5, cy - 5.5, w - 1, 11, 3); ctx.stroke();
    text(s, x - w / 2, cy + 0.5, F ? '#ffe6a8' : '#d8d2ec', 7.5); x -= w + 3;
  }
  return x;
}
function drawRank(game, m, now) {
  const pr = game.profile, b = rankBoard(m), K = RK_BOARDS[b], D = rankData(game, m), { gx, gy, R, pt, lx, lw } = RG;
  const by = K.inv ? b : null, IB = by && typeof INV_BOARDS !== 'undefined' ? INV_BOARDS[by] : null, SB = rgShareRect(), ly = rankListTop(m);
  rgBack(now);
  headText(D && !D.online ? 'THIS DEVICE' : 'ONLINE RANKING', gx, 31, '#ffd27a', 15);
  const sub = D && !D.online ? 'The game server can’t be reached: heroes played here' : K.sub;
  // (moved left when a long row of boards comes near it: seven in Power since the Dummy)
  { const q = rankChips(m)[0], w = textW(sub, 7.5); text(sub, q ? Math.max(18 + w / 2, Math.min(gx, q.x - 6 - w / 2)) : gx, 46, '#f0ecff', 7.5); }
  // (the painted base, blended in, same day: "doesn't blend well"; BUILD IT to the mock-up: toned to the scene and lit blue from
  // the globe (rgToned), a shadow and a pool of the beam's light on the floor under it, a soft light spilling over its top)
  { const im = img('assets/rank_pedestal.png');
    if (im && im.complete && im.naturalWidth) { const w = 100, h = w * im.naturalHeight / im.naturalWidth, top = pt + 52 - h;
      const sh = ctx.createRadialGradient(gx, pt + 50, 4, gx, pt + 50, 70); sh.addColorStop(0, 'rgba(0,0,0,0.65)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save(); ctx.translate(gx, pt + 50); ctx.scale(1, 0.22); ctx.translate(-gx, -(pt + 50)); ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(gx, pt + 50, 70, 0, 7); ctx.fill(); ctx.restore();
      const pool = ctx.createRadialGradient(gx, pt + 50, 2, gx, pt + 50, 64); pool.addColorStop(0, 'rgba(120,205,255,0.16)'); pool.addColorStop(1, 'rgba(120,205,255,0)');
      ctx.save(); ctx.translate(gx, pt + 50); ctx.scale(1, 0.25); ctx.translate(-gx, -(pt + 50)); ctx.fillStyle = pool; ctx.beginPath(); ctx.arc(gx, pt + 50, 64, 0, 7); ctx.fill(); ctx.restore();
      ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(rgToned(im), gx - w / 2, top, w, h); ctx.restore(); RG.crystal = top + 2;
      const sp = ctx.createRadialGradient(gx, top + 16, 1, gx, top + 16, 34); sp.addColorStop(0, 'rgba(150,220,255,0.22)'); sp.addColorStop(1, 'rgba(150,220,255,0)');
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(gx, top + 16); ctx.scale(1, 0.32); ctx.translate(-gx, -(top + 16)); ctx.fillStyle = sp; ctx.beginPath(); ctx.arc(gx, top + 16, 34, 0, 7); ctx.fill(); ctx.restore(); }
    else rgPedestal(gx, pt, now); }
  rgBeam(gx, gy - R * 0.25, RG.crystal || pt, R); rgGlobeArt(gx, gy, R, now, D ? D.n : 0);
  const cnt = !D ? 'Asking the game server…' : D.err ? 'Board not reached' : D.online ? `${D.n} hunter${D.n === 1 ? '' : 's'} on this board` : `${D.n} hero${D.n === 1 ? '' : 'es'} on this device`;
  rgBacking(gx, pt + 58, Math.max(124, textW(cnt, 8) + 20)); text(cnt, gx, pt + 66, '#ffffff', 8);
  RG.pills.forEach((P, i) => rgPill(P, RK_GROUPS[i].name, i === m.g));
  for (const C of rankChips(m)) rgChip(C, C.b === b);
  // the list
  const L = rankLayout(D, m.scroll, ly, rankListBot(m));
  if (!D || !D.rows.length) {
    const s = !D ? 'Asking the game server…' : D.err ? (D.err === 'bad board' ? 'This board is not open yet' : D.err) : K.none ? K.none : D.online ? 'No one is here yet: be the first' : 'No hero here has reached a finish line yet';
    rgBacking(lx + lw / 2, ly + 100, textW(s, 8) + 24, 18); text(s, lx + lw / 2, ly + 109, '#ffffff', 8);
  }
  // (a damage board: room for three small cards, in one column left of the numbers)
  const cb = K.cards && D ? { v: Math.max(0, ...L.map(({ i }) => textW(K.fmt(D.rows[i].n || 0), i < 3 ? 11 : 9))) } : null; if (cb) { cb.v = Math.min(cb.v, 112); cb.r = lx + lw - 12 - cb.v - 7; }
  for (const { i, y, h } of L) {
    const e = D.rows[i], top = i < 3, me = rankIsMe(game, m, e, D, i), M = RG.med[i];
    if (top) { const sy = gy - 22 + i * 22, sx = gx + Math.sqrt(Math.max(0, R * R - (sy - gy) ** 2)) + 2;
      rgPixVein([[sx, sy], [262 + i * 8, sy], [262 + i * 8, y + h / 2], [lx, y + h / 2]], M[2], now, i); }
    rgPlate(lx, y, lw, h, me ? '#ffd27a' : top ? hexA(M[2], 0.8) : 'rgba(150,130,230,0.45)', top ? '#2e2648' : '#221c38', top ? '#15112a' : '#120f22');
    if (top) rgMedal(lx + 16, y + h / 2, 10, M, i + 1); else rgSocket(lx + 16, y + h / 2, i + 1);
    const nm = `${e.name || 'Hero'}${me ? '  (you)' : ''}`;
    if (b === 'journey') {
      // the three stamps on the right; the name and class fit the room left of them
      const sx = rgStamps(e, lx + lw - 8, y + h / 2 + 0.5), room = sx - 6 - (lx + 34);
      rkNameDraw(e, me, lx + 34, y + (top ? 10.5 : h / 2 + 0.5), top ? room : Math.min(76, room), top ? 9 : 8.5);
      if (top) { const s2 = `${e.cls ? e.cls + ' · ' : ''}${rankFmtTime(e.playMs)} played`; text(s2, lx + 34, y + 22, '#e8e4f8', fitSize(s2, room, 7.5, 7), 'left'); }
      else if (e.cls && sx - 6 - (lx + 116) > 24) text(e.cls, lx + 116, y + h / 2 + 0.5, '#e8e4f8', fitSize(e.cls, sx - 6 - (lx + 116), 7.5, 7), 'left');
      continue;
    }
    const val = by ? `${e.n || 0} ${IB ? IB.unit : ''}` : K.fmt(e.n || 0, e.tot);
    const cs = cb ? rkCardsOf(e) : [], two = top || !!cb, cw = 19, ch = 27, cl = cb ? cb.r - 3 * 21 : 0;
    cs.forEach((c, j) => drawCardFront(c, cl + j * 21 + (21 - cw) / 2, y + (h - ch) / 2, cw, ch, now, { small: true, label: false }));
    rkNameDraw(e, me, lx + 34, y + (two ? 10.5 : h / 2 + 0.5), cs.length ? Math.min(200, cl - lx - 38) : cb ? cb.r - lx - 38 : top ? 200 : 76, top ? 9 : 8.5);
    const lvs = by || !e.cls ? '' : ` · ${e.cls}`;
    if (two) { const s3 = cs.length && e.cn ? `Lv ${e.lv || 1} · cards now` : `Level ${e.lv || 1}${lvs}`, r3 = cs.length ? cl - lx - 38 : cb ? cb.r - lx - 38 : 200, s4 = textW(s3, 7) > r3 ? `Level ${e.lv || 1}` : s3; text(s4, lx + 34, y + 22, '#e8e4f8', fitSize(s4, r3, 7.5, 7), 'left'); }
    else text(`Lv ${e.lv || 1}`, lx + 116, y + h / 2 + 0.5, '#e8e4f8', 7.5, 'left');
    text(val, lx + lw - 12, y + h / 2 + 0.5, top ? M[2] : '#ffd27a', cb ? fitSize(val, cb.v + 1, top ? 11 : 9, 7) : top ? 11 : 9, 'right');
  }
  if (b === 'journey' && D && D.rows.length) { const s = `${RK_STAMP.story} = the Sun Sovereign · ${RK_STAMP.ch6} = Chapter VII`; rgBacking(lx + textW(s, 7.5) / 2 + 4, RG.lb - 2, textW(s, 7.5) + 12, 10); text(s, lx + 4 + textW(s, 7.5) / 2, RG.lb + 3, '#f0ecff', 7.5); }
  if (D && (m.scroll > 0 || (L.length && L[L.length - 1].i < D.rows.length - 1))) text(`${m.scroll > 0 ? '▲ ' : ''}${L.length ? L[0].i + 1 : 0}–${L.length ? L[L.length - 1].i + 1 : 0} of ${D.rows.length}${L.length && L[L.length - 1].i < D.rows.length - 1 ? ' ▼' : ''}`, lx + lw, RG.lb + 3, '#f0ecff', 7.5, 'right');
  // your hero
  const py = 296; lvcInset(lx, py, lw, 40, 6);
  ctx.strokeStyle = 'rgba(232,190,100,0.45)'; ctx.lineWidth = 0.8; rrect(ctx, lx + 0.5, py + 0.5, lw - 1, 39, 6); ctx.stroke();
  text('YOUR HERO', lx + 12, py + 11, '#f0ecff', 7.5, 'left');
  // (a tap here shows your own record's cards, shared or not)
  if (K.cards && K.mine(pr)) { const Q = rkCardsSend(pr, K), n = rkCardsOf(Q).length, x = lx + 18 + textW('YOUR HERO', 7.5); rgLine(n && !Q.cn ? (typeof TOUCH !== 'undefined' && TOUCH.on ? 'tap to see the cards' : 'click to see the cards') : n ? 'sends your cards now' : 'beat this to save its cards', x, py + 11, SB.x - 8 - x); }
  if (K.info) { const s = K.info(pr), x = lx + 18 + textW('YOUR HERO', 7.5); if (s) rgLine(s, x, py + 11, SB.x - 8 - x); }
  const placeLine = () => D && D.place ? `${rankOrd(D.place)} on this board` : rankSoon(pr, by ? 'inv' : b);
  let big = '', s2 = '';
  if (by) {
    const P = invPr(pr), n = IB ? IB.mine(P) : 0; big = `${n} ${IB ? IB.unit : ''}`;
    s2 = m.msg || (!n ? (by === 'def' ? 'Defeat one to join' : 'Win one to join') : placeLine());
  } else if (b === 'journey') {
    const F = pr.finish || {}, got = RANK.lines.filter(l => F[l]);
    if (got.length) { const last = got.reduce((a, l) => F[l].days >= F[a].days ? l : a), f = F[last];
      big = `${f.est ? '≤ ' : ''}${f.days} day${f.days === 1 ? '' : 's'}`;
      s2 = m.msg || `${placeLine()} · to ${RANK.names[last].replace(/^The /, 'the ')} · ${got.length} of 3 reached`; }
    else s2 = m.msg || 'Reach the Sun Sovereign, level 100 or Chapter VII to join';
  } else {
    const n = K.mine(pr);
    if (n) { big = K.fmt(n, K.tot ? K.tot() : 0); s2 = m.msg || (D && D.place || !(K.shut && K.shut()) ? placeLine() : 'Not on this board'); }
    else s2 = m.msg || K.need;
  }
  // (an answer too long to sit beside the number takes the panel's two lines to itself, so none of it is cut off)
  const own = m.msg && s2 === m.msg && textW(s2, 7) > SB.x - 26 - lx - (big ? textW(big, 10) : -6);
  if (own) {
    const room = SB.x - 20 - lx, W = s2.split(' '); let a = ''; while (W.length && textW(a + ' ' + W[0], 7.5) <= room) a = a ? a + ' ' + W.shift() : W.shift();
    if (a.endsWith(' ·')) a = a.slice(0, -2);
    rgLine(a, lx + 12, py + (W.length ? 22.5 : 26), room); if (W.length) rgLine(W.join(' '), lx + 12, py + 32.5, room);
  } else
  if (big) { let bz = fitSize(big, 150, 14, 10); while (bz > 10 && textW(s2, 7) > SB.x - 26 - lx - textW(big, bz)) bz -= 0.5; text(big, lx + 12, py + 27, '#ffd27a', bz, 'left'); const bw = Math.min(150, textW(big, bz)); rgLine(s2, lx + 18 + bw, py + 28, SB.x - 8 - lx - 18 - bw); }
  else rgLine(s2, lx + 12, py + 27, SB.x - 8 - lx - 12);
  const can = typeof invServer !== 'function' || invServer(), on = rankOn(pr);
  rgPlate(SB.x, SB.y, SB.w, SB.h, can && (on || pr.rankOn == null) ? '#ffd27a' : 'rgba(170,160,140,0.8)', can && (on || pr.rankOn == null) ? '#6a4a18' : '#3a3630', can && (on || pr.rankOn == null) ? '#3a2408' : '#201e1a');
  const shl = rankSwitchLabel(pr);
  text(shl, SB.x + SB.w / 2, SB.y + SB.h / 2 + 0.5, can ? '#ffffff' : '#c8c0b0', fitSize(shl, SB.w - 8, 8, 7));
  const seen = K.cards && D && D.rows.some(e => rkCardsOf(e).length), keys = typeof TOUCH !== 'undefined' && TOUCH.on && seen ? 'Tap a hunter to see the 3 cards' : `←→ group · Tab: board · ↑↓ scroll${seen ? ' · C or click: their 3 cards' : ''} · Enter: on / off · Esc: close`;
  rgBacking(VW / 2, VH - 14, textW(keys, 7.5) + 20, 13); text(keys, VW / 2, VH - 7.5, '#ffffff', 7.5);
  if (m.show != null) drawRankCards(game, m, D, now);
}
// the pause menu: RANKING, under JOURNAL
// (A9, 2026-11-27: placed and found by id through journal.js pauseRowAdd / pauseRowIdx; a hidden row is never pressed)
{ pauseRowAdd({ id: 'rank', title: 'RANKING', sub: 'The online boards: journey, power, collection, hunters', col: RANK.col }, { after: 'journal' });
  const up = updatePause;
  updatePause = (game, m, dt) => {
    if (!m.view) { const i = pauseRowIdx('rank');
      if (i >= 0) { const B = PAUSE_BTN(i), k = navInput();
        if ((m.cur === i && k.ok) || clicked(B.x, B.y, B.w, B.h)) { game.closeMenu(); game.openMenu(rankMenu()); return; } } }
    return up(game, m, dt);
  }; }
// ON THE HUB (2026-11-27, the user: "ranking is also in the HUB menu"; BUILD IT to a globe button beside the mail seal):
// a small still globe of light, RANKING (K) under it; K, a click or a tap opens the ranking, Esc comes back to the hub.
// (2026-12-13: moved 11 px left so the three hub labels, NEWS, RANKING and MAIL, sit apart with even gaps)
const RANK_HUB = { x: VW - 87, y: 22, r: 12, hit: { x: VW - 115, y: 4, w: 56, h: 44 } };
// (the icon, same day: the user said the first one, a flat blue ball, "looks ugly"; they picked A of three mock-ups: the ranking
// screen in small, a globe of light projected from a crystal on a tiny gold-rimmed dais. They then painted it from a prompt:
// assets/rank_icon.png, its black background keyed out (source in tools/art/rankicon). rkHubIcon is the drawn stand-in.)
const rkGold = (x0, y0, x1, y1) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#fff0b8'); g.addColorStop(0.4, '#e0b860'); g.addColorStop(0.75, '#8a6020'); g.addColorStop(1, '#5a3a10'); return g; };
function rkHubIcon(x, y, now) {
  const R = 9, gy = y - 4, rot = now / 6000;
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(x, y + 15, 13, 3, 0, 0, 7); ctx.fill();
  const g = ctx.createLinearGradient(x - 12, 0, x + 12, 0); g.addColorStop(0, '#1c1628'); g.addColorStop(0.3, '#6e5e88'); g.addColorStop(1, '#120e1c');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 12, y + 9); ctx.lineTo(x - 12, y + 13); ctx.ellipse(x, y + 13, 12, 3, 0, Math.PI, 0, true); ctx.lineTo(x + 12, y + 9); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = rkGold(x - 12, 0, x + 12, 0); ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y + 9, 12, 3, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = '#9ee4ff'; ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(x + 2.4, y + 7.5); ctx.lineTo(x, y + 10); ctx.lineTo(x - 2.4, y + 7.5); ctx.closePath(); ctx.fill();
  const bg = ctx.createLinearGradient(0, y + 5, 0, gy); bg.addColorStop(0, 'rgba(120,205,255,0.35)'); bg.addColorStop(1, 'rgba(120,205,255,0)');
  ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(x - 1.5, y + 5); ctx.lineTo(x - R, gy); ctx.lineTo(x + R, gy); ctx.lineTo(x + 1.5, y + 5); ctx.closePath(); ctx.fill();
  const sg = ctx.createRadialGradient(x - 3, gy - 3, 1, x, gy, R); sg.addColorStop(0, 'rgba(190,235,255,0.75)'); sg.addColorStop(1, 'rgba(40,90,180,0.55)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(x, gy, R, 0, 7); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(x, gy, R, 0, 7); ctx.clip(); ctx.strokeStyle = 'rgba(220,245,255,0.7)'; ctx.lineWidth = 0.5;
  for (let m = 0; m < 4; m++) { const k = Math.cos(rot + m * Math.PI / 4); ctx.beginPath(); ctx.ellipse(x, gy, Math.abs(k) * R, R, 0, 0, 7); ctx.stroke(); }
  for (const k of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.ellipse(x, gy + k * R, Math.sqrt(1 - k * k) * R, 1.2, 0, 0, 7); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(190,235,255,0.95)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(x, gy, R, 0, 7); ctx.stroke();
  ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.arc(x + 3, gy - 4, 1.4, 0, 7); ctx.fill();
}
function drawHubRank(now) {
  const { x, y, r, hit: H } = RANK_HUB, hov = mouse.x >= H.x && mouse.x < H.x + H.w && mouse.y >= H.y && mouse.y < H.y + H.h;
  const im = img('assets/rank_icon.png'), S = hov ? 33 : 31;   // (the user's own painting, from their Gemini prompt; until it loads, the drawn one)
  if (im && im.complete && im.naturalWidth) { ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(im, x - S / 2, y - 1 - S / 2, S, S); ctx.restore(); }
  else { ctx.save(); ctx.translate(x, y - 3); if (hov) ctx.scale(1.08, 1.08); rkHubIcon(0, 0, now); ctx.restore(); }
  hubTag('RANKING (K)', x, y + r + 8.8, '#ffffff', 58);   // (mail.js)
}
{ const dh = drawHub; drawHub = (game, m, now) => { dh(game, m, now); if (game.profile) drawHubRank(now); };
  const uh = updateHub; updateHub = (game, m, dt) => {
    const H = RANK_HUB.hit;
    if (game.profile && (hit('KeyK') || clicked(H.x, H.y, H.w, H.h))) { game.openMenu(rankMenu()); return; }
    uh(game, m, dt);
  }; }

;
// ==== js/homecoming.js ====
'use strict';
// THE EPILOGUE: CHAPTER VII · HOMECOMING (2026-11-27, the user: "lets do epilogue chapter"; it opens right after the ending).
// No fighting. When the whole story ends (the Sovereign fallen and Chapters V and VI complete) a letter from Grandpa comes. Then:
//   1. ELDERS    visit the Elder of each of the five towns, in any order. Each has new words for you now the seals are broken,
//                and gives you a KEEPSAKE for your house (in Decorate > PLACE; never sold in the catalogue). Their town hangs a
//                string of paper lanterns over the Elder's square once you have been.
//   2. PORCH     go home: Grandpa is there whatever the day, waiting for you.
//   3. FESTIVAL  that evening the whole of Hearthvale gathers at the fountain: a quiet night scene with small fireworks, and the
//                last page, HOMEWARD. It gives the last keepsake, the Homeward Lantern.
// It begins after Chapter VI · The Last Light (batch 5 item 7: hcStoryOver; before, it began beside Chapters V and VI). Kept in pr.homecoming = { step, towns: { i: day }, at }.
const HC = { col: '#ffc9a8', edge: '#3a2010', lines: 3, near: 60,
  keep: [
    { id: 'kmoss', name: 'Mossbrook Lantern', art: '034:0', comfort: 4 },
    { id: 'kdusk', name: 'Duskhollow Dawn', b: 28, comfort: 4 },
    { id: 'kcloud', name: 'Cloudhold Banner', art: '038', n: 10, ms: 130, comfort: 4 },
    { id: 'kfrost', name: 'Frostmere Rug', b: 54, comfort: 4, flat: true },
    { id: 'kmirage', name: 'Mirage Spring Pool', art: '032:1', comfort: 4, flat: true, s: 0.7 },
    { id: 'khome', name: 'Homeward Lantern', art: '034:0', comfort: 6 },
  ],
  // what each Elder says now (by OUTPOSTS index: Mossbrook, Duskhollow, Cloudhold, Frostmere, Mirage Springs)
  elders: [
    ['There you are. The whole village has been talking about nothing else.',
     'The woods are only woods again. The children went berry picking yesterday and came home before dark, laughing.',
     'Take this lantern. We hung one in every window the night you broke the last seal. Keep it lit, hunter.'],
    ['Duskhollow used to wake to fog that never lifted. This week we had a sunrise. A real one, gold all the way down the valley.',
     'Half the town stood in the street to watch it. Old Merrin cried. She says it was the cold. It was not the cold.',
     'I had it painted, so you would see it too. Hang it somewhere you wake up.'],
    ['The forge has not been this busy in my lifetime. Not swords, mind. Ploughs, hinges, bells. Peaceful work.',
     'The smiths asked me to give you this. They stitched it themselves, on their days off, and argued about every colour.',
     'Come up and see the sparks some evening. They look like little stars over the cliffs.'],
    ['The ice on the lake let go in the night. You could hear it singing, all the way to the hills.',
     'There is grass by the frost gate now. Grass! We keep going out just to stand on it.',
     'Here: a rug from our weavers. It is warm. Everything here is a little warmer now.'],
    ['The springs run clear again, and the pond sings when the wind goes over it. I did not know it could do that.',
     'The travellers are back, too. Tents all along the dunes, music every night.',
     'A little of the spring, for your house. It will not dry up. Nothing here does any more.'],
  ],
  letter: 'Hunter, I hear it is over. Truly over this time: the Raid Herald says the last of that fire went out when the Maw fell. I knew you would do it, though I did not sleep much while you were at it. The Elders of all five towns keep sending me word that they want to see you, so go and let them make a fuss of you. Then come home. I will be on the porch. Grandpa',
  porch: ['There you are. Sit down, sit down. Let me look at you.',
    'All five towns? They will be talking about you for a hundred years. Your grandmother would have liked that. She liked a fuss.',
    'You know what I thought about, the whole time you were gone? Not the seals. Not the Sovereign. Just this porch, and you coming up the road.',
    'Tonight the town is having a little festival at the fountain. Nothing grand. Lanterns, a few fireworks, too much soup. Go on ahead. I will be right behind you.'],
  festival: ['The lanterns go up one by one, and the whole of Hearthvale comes out to watch.',
    'The five Elders came down the long roads to be here. Grandpa saved you a seat by the fountain.',
    'Nobody talks about the seals tonight. Somewhere behind the crowd, someone is winding a music box.',
    'Grandpa: "You went a long way, and you came back. That is the part I like best."'],
};
// the keepsakes join the house's furniture, but are never sold
for (const K of HC.keep) if (!decorOf(K.id)) HOME_DECOR.push({ gold: 0, ...K, need: [() => false, 'A keepsake from the Homecoming'] });
const hcState = pr => pr.homecoming || null;
const hcVisited = H => Object.keys(H.towns || {}).length;
// the start: the ending is done, Grandpa writes
// Batch 5 item 7: it waits until Chapter VI is complete as well (the same test as rank.js's 'ch6' line), so Grandpa's
// "it is over" letter no longer lands while Chapter V is saying the fire went into things. A hero already in the Homecoming
// (pr.homecoming set) keeps going as before; storyState first re-checks an old save against the chapters as they are now.
function hcStoryOver(pr) {
  if (!pr || !(pr.story && pr.story.done) || typeof CHAPTERS === 'undefined' || !CHAPTERS.length) return false;
  const S = typeof storyState === 'function' ? storyState(pr) : pr.story, i = CHAPTERS.length - 1;
  return S.ch > i || (S.ch >= i && S.step === -2);
}
function hcTick(game) {
  const pr = game.profile; if (!pr || pr.homecoming || !hcStoryOver(pr) || typeof sendMail !== 'function') return;
  pr.homecoming = { step: 'elders', towns: {}, at: Date.now() };
  sendMail(game, { key: 'homecoming', title: 'A letter from Grandpa', from: 'Grandpa', text: HC.letter });
  game.toast('★ Chapter VII · Homecoming: visit the Elders of the five towns', '#ffd23f');
  game.save();
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); hcTick(game); return r; }; }
// 1. the Elders: their new words and a keepsake (the main story's own talk comes first when that Elder is closing a chapter)
const hcStoryFirst = (pr, a) => { const C = storyChapter(pr), st = storyStep(pr); return !!C && ((st && st.id === 'town' && a.storyTown === C.zone) || (giverMatch(a, C) && (storyState(pr).step === -1 || st))); };
{ const base = storyTalk; storyTalk = (game, w, a, ...r) => {
  const pr = game.profile, H = pr && hcState(pr);
  if (!H || H.step !== 'elders' || !a || a.role !== 'story' || a.storyTown == null || H.towns[a.storyTown] != null || hcStoryFirst(pr, a)) return base(game, w, a, ...r);
  const i = a.storyTown, L = HC.elders[i] || HC.elders[0], m = dialogMenu(a.label, L[0], null); m.pages = L.slice(1);
  m.onDone = () => {
    H.towns[i] = dayNo(); const K = HC.keep[i], B = homeBits(pr); B.stock[K.id] = (B.stock[K.id] || 0) + 1;
    game.toast(`A keepsake: the ${K.name}. Place it at home (Decorate > PLACE)`, '#ffd27a');
    if (hcVisited(H) >= OUTPOSTS.length) { H.step = 'porch'; game.toast('★ Homecoming: go home. Grandpa is waiting on the porch', '#ffd23f'); }
    else game.toast(`★ Homecoming: ${hcVisited(H)} of ${OUTPOSTS.length} Elders visited`, '#ffd23f');
    game.save();
  };
  game.openMenu(m); return true;
}; }
// 2. the porch: Grandpa is home whatever the day, and has something to say
{ const base = homeCompany; homeCompany = (game, w, party, ...r) => {
  const out = base(game, w, party, ...r), H = game.profile && hcState(game.profile);
  if (H && H.step === 'porch' && !w.actors.some(a => a.role === 'grandpa') && D.npcs[GRANDPA.npc]) {
    const a = baseActor('npc', 2, 7 * T + 8, 10 * T + 8);
    Object.assign(a, { npc: GRANDPA.npc, label: 'Grandpa', role: 'grandpa', h: 26, home: { x: a.x, y: a.y }, ai: { t: 0, still: true } }); w.actors.push(a);
  }
  return out;
}; }
{ const base = grandpaVisit; grandpaVisit = (game, ...r) => {
  const pr = game.profile, H = pr && hcState(pr); if (!H || H.step !== 'porch') return base(game, ...r);
  const m = dialogMenu('Grandpa', HC.porch[0], null); m.pages = HC.porch.slice(1);
  m.onDone = () => { H.step = 'festival'; pr.grandpa = pr.grandpa || true; game.toast('★ Homecoming: the festival at the Hearthvale fountain', '#ffd23f'); game.save(); };
  game.openMenu(m);
}; }
// 3. the festival: walk up to the fountain and the night begins
{ const base = dailyTick; dailyTick = (game, w, ...r) => {
  const out = base(game, w, ...r), pr = game.profile, H = pr && hcState(pr);
  if (H && H.step === 'festival' && !game.menu && w && w.overworld && !w.interior && typeof ALTAR_W === 'object' && Math.hypot(w.player.x - ALTAR_W.x, w.player.y - ALTAR_W.y) < HC.near) game.openMenu(homewardMenu());
  return out;
}; }
function homewardMenu() { return { type: 'homeward', t: 0, page: 0, shownAt: 1600, fw: [], nextFw: 1800, sky: [], nextSky: 300 }; }
function updateHomeward(game, m, dt) {
  m.t += dt; const pr = game.profile, H = hcState(pr), last = HC.festival.length;
  if (m.t > m.nextFw && m.page <= last) { m.nextFw = m.t + 1100 + Math.random() * 900; hwBurst(m); }
  for (const f of m.fw) f.t += dt; m.fw = m.fw.filter(f => f.t < f.life);
  if (m.t > m.nextSky) { m.nextSky = m.t + 500 + Math.random() * 700; m.sky.push({ x: 30 + Math.random() * (VW - 60), y: VH - 40 - Math.random() * 60, v: 0.008 + Math.random() * 0.006, t: 0, c: Math.floor(Math.random() * 3) }); }
  for (const L of m.sky) { L.t += dt; L.y -= dt * L.v; } m.sky = m.sky.filter(L => L.y > -10);
  if (m.t < m.shownAt + 900) return;   // (each page stays a moment before it can be turned)
  const k = navInput(); if (!(k.ok || k.back || clicked(0, 0, VW, VH))) return;
  m.page++; m.shownAt = m.t;
  if (m.page > last) {
    game.closeMenu();
    if (H && H.step !== 'done') { H.step = 'done'; H.doneAt = Date.now(); const B = homeBits(pr); B.stock.khome = (B.stock.khome || 0) + 1;
      game.toast('★ Chapter VII · Homecoming complete. A keepsake: the Homeward Lantern', '#ffd23f'); game.save(); }
  }
}
// a small, soft firework: a ring of sparks that spreads and fades
function hwBurst(m) {
  const cols = ['#ffd27a', '#ffb3c8', '#a8d8ff', '#c8f0b0', '#e8d0ff'], col = cols[Math.floor(Math.random() * cols.length)];
  const x = 60 + Math.random() * (VW - 120), y = 26 + Math.random() * 70, n = 16, sp = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + Math.random() * 0.2; sp.push({ a, v: 0.85 + Math.random() * 0.3 }); }
  m.fw.push({ x, y, col, sp, t: 0, life: 1500, r: 16 + Math.random() * 8 });
}
function drawHomeward(game, m, now) {
  const k = Math.min(1, m.t / 1400), last = HC.festival.length;
  ctx.save();
  ctx.fillStyle = `rgba(10,12,34,${0.58 * k})`; ctx.fillRect(0, 0, VW, VH);   // (night falls over the town)
  for (const f of m.fw) {
    const p = f.t / f.life, rr = f.r * (1 - Math.pow(1 - p, 2)), fall = p * p * 6;
    ctx.globalAlpha = Math.max(0, 1 - p) * 0.85; ctx.fillStyle = f.col;
    for (const s of f.sp) ctx.fillRect(f.x + Math.cos(s.a) * rr * s.v - 0.7, f.y + Math.sin(s.a) * rr * s.v + fall - 0.7, 1.4, 1.4);
  }
  ctx.globalAlpha = 1;
  hwSky(m, k);
  if (k >= 1) {
    const a = Math.min(1, (m.t - m.shownAt) / 600);
    ctx.globalAlpha = a;
    if (m.page < last) {
      const s = HC.festival[m.page], bw = Math.min(VW - 40, textW(s, 8) + 30), bx = (VW - bw) / 2, by = VH - 62;
      ctx.fillStyle = 'rgba(20,14,10,0.78)'; rrect(ctx, bx, by, bw, 26, 6); ctx.fill();
      ctx.strokeStyle = 'rgba(232,190,100,0.55)'; ctx.lineWidth = 0.8; rrect(ctx, bx + 0.5, by + 0.5, bw - 1, 25, 6); ctx.stroke();
      text(s, VW / 2, by + 13, '#fff4d8', fitSize(s, bw - 20, 8, 7));
    } else {
      ctx.fillStyle = 'rgba(20,14,10,0.72)'; rrect(ctx, VW / 2 - 150, VH / 2 - 34, 300, 68, 8); ctx.fill();
      headText('HOMEWARD', VW / 2, VH / 2 - 14, '#ffe9a8', 16);
      text('Thank you for playing, hunter.', VW / 2, VH / 2 + 6, '#fff4d8', 8);
      text('The roads stay open: rest when you like, wander when you want.', VW / 2, VH / 2 + 19, '#e8dcc0', 7);
    }
    if (m.t - m.shownAt > 900) text('Enter / click', VW / 2, m.page < last ? VH - 70 : VH / 2 + 44, 'rgba(255,233,168,0.75)', 7);
  }
  ctx.restore();
}
// sky lanterns rising slowly over the town during the festival (straight up: no swaying)
function hwSky(m, k) {
  const cols = ['#ffcf7a', '#ffb08a', '#ffe0a0'];
  for (const L of m.sky) {
    const a = k * Math.min(1, L.t / 800) * Math.min(1, (L.y + 10) / 80);
    ctx.globalAlpha = a * 0.22; ctx.fillStyle = '#ffc878'; ctx.beginPath(); ctx.arc(L.x, L.y + 3, 6, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = a * 0.9; ctx.fillStyle = cols[L.c]; rrect(ctx, L.x - 2.5, L.y, 5, 6, 1.5); ctx.fill();
    ctx.fillStyle = 'rgba(255,250,220,0.9)'; ctx.fillRect(L.x - 1, L.y + 4, 2, 1.5);
  }
  ctx.globalAlpha = 1;
}
// THE TOWNS' LANTERNS: a string of paper lanterns over the Elder's square in each town you have visited
{ const dw = drawWorld; drawWorld = (world, cam, bg, now) => {
  const r = dw(world, cam, bg, now), G = window.GAME, H = G && G.profile && hcState(G.profile); cam = (world && world.cam) || cam;
  if (!H || !world || !world.overworld || world.interior || G.world !== world || !cam) return r;
  const Z = world.zoom || ZOOM;
  for (const i of Object.keys(H.towns || {})) {
    const E = elderSpot(+i); if (!E) continue;
    const sx = (E.x - cam.x) * Z, sy = (E.y - cam.y) * Z; if (sx < -120 || sx > VW + 120 || sy < -120 || sy > VH + 120) continue;
    resetView(); ctx.save(); ctx.translate(sx, sy - 84 * Z); ctx.scale(Z, Z); hcGarland(now); ctx.restore();
  }
  return r;
}; }
function hcGarland(now) {
  const w = 120, n = 7, cols = ['#ffcf7a', '#ffb08a', '#ffe0a0'];
  ctx.fillStyle = 'rgba(70,46,26,0.95)'; ctx.fillRect(-w / 2 - 2, -4, 3, 86); ctx.fillRect(w / 2 - 1, -4, 3, 86);   // (two thin posts)
  ctx.strokeStyle = 'rgba(60,40,24,0.95)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.quadraticCurveTo(0, 16, w / 2, 0); ctx.stroke();
  for (let i = 1; i < n; i++) {
    const t = i / n, x = -w / 2 + w * t, y = 16 * 2 * t * (1 - t) + 1;
    ctx.fillStyle = 'rgba(255,200,120,0.14)'; ctx.beginPath(); ctx.arc(x, y + 6, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = cols[i % cols.length]; rrect(ctx, x - 3.5, y + 1, 7, 9, 2); ctx.fill();
    ctx.fillStyle = 'rgba(90,50,20,0.9)'; ctx.fillRect(x - 2.5, y, 5, 1.2); ctx.fillRect(x - 2.5, y + 9.4, 5, 1.2);
  }
}
// THE TRACKER: a line under the story's, with a soft pointer toward the next Elder, home, or the fountain
function hcTarget(game) {
  const pr = game.profile, H = hcState(pr), w = game.world; if (!H || !w || !w.player) return null;
  if (H.step === 'elders') { let best = null, bd = 1e9; for (const O of OUTPOSTS) { if (H.towns[O.i] != null) continue; const E = elderSpot(O.i); if (!E) continue; const d = Math.hypot(E.x - w.player.x, E.y - w.player.y); if (d < bd) { bd = d; best = E; } } return best; }
  if (H.step === 'porch') return { x: HOME_DOOR.x + TOWN_OX, y: HOME_DOOR.y + TOWN_OY };
  if (H.step === 'festival') return typeof ALTAR_W === 'object' ? ALTAR_W : null;
  return null;
}
{ const base = drawDailyTracker; drawDailyTracker = (game, y, ...r) => {
  const pr = game.profile, H = pr && hcState(pr), w = game.world;
  if (H && H.step !== 'done' && w && w.overworld) {
    const line = H.step === 'elders' ? `Visit the five Elders ${hcVisited(H)}/${OUTPOSTS.length}` : H.step === 'porch' ? 'Go home: Grandpa is on the porch' : 'The festival at the fountain';
    text('⌂ Chapter VII · Homecoming', VW - 8, y, '#ffc9a8', 7.5, 'right'); text(line, VW - 8, y + 10, '#fff4d8', 7, 'right');
    const tgt = !w.interior && hcTarget(game); if (tgt && w.cam) drawGoalPointer(w, tgt, performance.now(), HC.col, HC.edge, false, 1);
    y += 22;
  }
  return base(game, y, ...r);
}; }

;
// ==== js/booktech.js ====
'use strict';
// THE BOOK IN MAGIC TECHNOLOGY (2026-11-27, the user: "let's update the colour scheme on the book; the design looks fake and stale;
// update it with magic technology circuit in mind"; BUILD IT to the canvas mock-up). The inventory book only:
//   FRAME   a dark violet-navy plate, a thin gold rim, a fine blue inner line; at each corner a piece of electronic runes (below).
//   PAGES   dark glass with a faint hex lattice; etched circuit traces run only in the pages' margins (never under the rows),
//           a few sparks travelling along them.
//   SPINE   a thin circuit bus (gold, blue, gold) with gold pads and one small pulse running down it.
//   TABS    violet glass with each tab's own colour stripe; the open tab has a gold rim and white text.
//   COLOURS every warm dark brown the book's pages paint (panels, plates, the page-turn flap, the Bag's brown pages) is turned
//           into the same violet-navy at the same lightness while the book is drawn (BT.on): fills, strokes and gradient stops.
//           Golds, bright text and the cards' own pictures are left alone.
const BT = { on: false, cache: new Map(), hue: 252, traces: {} };
// a warm dark brown -> violet-navy of the same lightness; anything else unchanged
function btMap(v) {
  if (typeof v !== 'string') return v;
  const hit = BT.cache.get(v); if (hit !== undefined) return hit;
  // B16 (2026-11-27): the cache is bounded (animated alphas make endless new colour strings): emptied when it grows large
  if (BT.cache.size > 1500) BT.cache.clear();
  let r, g, b, a = 1, m;
  if (/^#[0-9a-f]{6}$/i.test(v)) { const n = parseInt(v.slice(1), 16); r = n >> 16; g = (n >> 8) & 255; b = n & 255; }
  else if ((m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(v))) { r = +m[1]; g = +m[2]; b = +m[3]; a = m[4] != null ? +m[4] : 1; }
  else { BT.cache.set(v, v); return v; }
  const R = r / 255, G = g / 255, B = b / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2, d = mx - mn;
  let out = v;
  if (d > 0.02) {
    const s = d / (1 - Math.abs(2 * l - 1)); let h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; h = (h * 60 + 360) % 360;
    // (opaque: only the dark browns, so warm text colours stay; see-through washes: any warm tone, a cream highlight turning lavender)
    if (h >= 8 && h <= 52 && s > 0.12 && (l < 0.42 || a <= 0.65)) {
      const s2 = Math.min(0.42, s * 0.7 + 0.12), l2 = l < 0.42 ? Math.min(0.5, l * 1.08) : Math.min(0.78, l), c = (1 - Math.abs(2 * l2 - 1)) * s2, hh = BT.hue / 60, x = c * (1 - Math.abs(hh % 2 - 1)), m0 = l2 - c / 2;
      const [r1, g1, b1] = hh < 1 ? [c, x, 0] : hh < 2 ? [x, c, 0] : hh < 3 ? [0, c, x] : hh < 4 ? [0, x, c] : hh < 5 ? [x, 0, c] : [c, 0, x];
      out = `rgba(${Math.round((r1 + m0) * 255)},${Math.round((g1 + m0) * 255)},${Math.round((b1 + m0) * 255)},${a})`;
    }
  }
  BT.cache.set(v, out); return out;
}
// the remap, on the screen's own context and on gradient stops, only while the book is drawn
{ const P = CanvasRenderingContext2D.prototype;
  for (const k of ['fillStyle', 'strokeStyle']) { const d = Object.getOwnPropertyDescriptor(P, k);
    Object.defineProperty(ctx, k, { configurable: true, get() { return d.get.call(this); }, set(v) { d.set.call(this, BT.on ? btMap(v) : v); } }); }
  const add = CanvasGradient.prototype.addColorStop; CanvasGradient.prototype.addColorStop = function (o, c) { return add.call(this, o, BT.on ? btMap(c) : c); }; }
{ const base = drawInventory; drawInventory = (...a) => { BT.on = true; try { return base(...a); } finally { BT.on = false; } }; }
// ---- the chrome
// B16 (2026-11-27): the lattice never moves, so each page's is drawn once to its own canvas at the screen's resolution and
// stamped every frame (it was ~150 hex paths a page, every frame); made again only if the page, alpha or resolution changes
const BT_HEX = new Map();
function btHex(P, a) {
  const k = typeof RES === 'number' && RES > 0 ? RES : 1, col = BT.on ? btMap(`rgba(150,130,230,${a})`) : `rgba(150,130,230,${a})`, key = [P.x, P.y, P.w, P.h, a, k, col].join('|');
  let pic = BT_HEX.get(key);
  if (pic === undefined) {
    pic = null;
    try {
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(P.w * k)); c.height = Math.max(1, Math.ceil(P.h * k));
      const g = c.getContext('2d'); g.setTransform(c.width / P.w, 0, 0, c.height / P.h, -P.x * c.width / P.w, -P.y * c.height / P.h);
      g.beginPath(); rrect(g, P.x, P.y, P.w, P.h, 5); g.clip();
      g.strokeStyle = col; g.lineWidth = 0.6; const R = 10, hw = R * Math.sqrt(3);
      for (let row = 0, y = P.y; y < P.y + P.h + R; row++, y += R * 1.5) for (let x = P.x + (row % 2 ? hw / 2 : 0); x < P.x + P.w + hw; x += hw) {
        g.beginPath(); for (let i = 0; i < 6; i++) { const an = Math.PI / 6 + i * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(an) * R, y + Math.sin(an) * R); } g.closePath(); g.stroke();
      }
      pic = c;
    } catch (e) { pic = null; }
    if (BT_HEX.size > 8) BT_HEX.clear();
    BT_HEX.set(key, pic);
  }
  if (pic) { ctx.drawImage(pic, P.x, P.y, P.w, P.h); return; }
  btHexDraw(P, a);
}
// (the lattice drawn straight to the screen: only if its canvas could not be made)
function btHexDraw(P, a) {
  ctx.save(); ctx.beginPath(); rrect(ctx, P.x, P.y, P.w, P.h, 5); ctx.clip();
  ctx.strokeStyle = `rgba(150,130,230,${a})`; ctx.lineWidth = 0.6; const R = 10, hw = R * Math.sqrt(3);
  for (let row = 0, y = P.y; y < P.y + P.h + R; row++, y += R * 1.5) for (let x = P.x + (row % 2 ? hw / 2 : 0); x < P.x + P.w + hw; x += hw) {
    ctx.beginPath(); for (let i = 0; i < 6; i++) { const an = Math.PI / 6 + i * Math.PI / 3; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(an) * R, y + Math.sin(an) * R); } ctx.closePath(); ctx.stroke();
  }
  ctx.restore();
}
// margin traces: along the page's edges, inside a band of BT_BAND px, each with a short right-angled jog
const BT_BAND = 9;
function btTraces(P, seed) {
  const k = P.x + ':' + P.y + ':' + seed; if (BT.traces[k]) return BT.traces[k];
  const r = seededRng(seed), out = [], b = BT_BAND - 3;
  for (let n = 0; n < 8; n++) {
    const side = n % 4, len = 30 + r() * 60, jog = 2 + r() * (b - 3);
    if (side === 0) { const y = P.y + 16 + r() * (P.h - 32 - len), x = P.x + 3; out.push([[x, y], [x + jog, y + 6], [x + jog, y + len], [x, y + len + 6]]); }
    else if (side === 1) { const y = P.y + 16 + r() * (P.h - 32 - len), x = P.x + P.w - 3; out.push([[x, y], [x - jog, y + 6], [x - jog, y + len], [x, y + len + 6]]); }
    else if (side === 2) { const x = P.x + 16 + r() * (P.w - 32 - len), y = P.y + P.h - 3; out.push([[x, y], [x + 6, y - jog], [x + len, y - jog], [x + len + 6, y]]); }
    else { const x = P.x + 16 + r() * (P.w - 32 - len), y = P.y + 3; out.push([[x, y], [x + 6, y + jog], [x + len, y + jog], [x + len + 6, y]]); }
  }
  return (BT.traces[k] = out.map(pts => pts.map(([x, y]) => [Math.round(x) + 0.5, Math.round(y) + 0.5])));
}
// (LAG REPORT 5ZJ98E, 2026-12-04: the book's body with its wide soft shadow (16 px blur over the whole book) was blurred afresh every
// frame, the heaviest single drawing of the inventory for the graphics card; on the phone the inventory stalled up to 2.9 s. It never
// changes, so it is kept as one picture (hudbake.js hlBake) and stamped; the corners, which shimmer, are still drawn live)
function btFrameBody(B) {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 16 * RES; ctx.shadowOffsetY = 6 * RES;
  const fg = ctx.createLinearGradient(0, B.y, 0, B.y + B.h); fg.addColorStop(0, '#221c38'); fg.addColorStop(1, '#0d0a18');
  ctx.fillStyle = fg; rrect(ctx, B.x, B.y, B.w, B.h, 8); ctx.fill(); ctx.restore();
  const rim = ctx.createLinearGradient(0, B.y, 0, B.y + B.h); rim.addColorStop(0, '#f6dc96'); rim.addColorStop(0.5, '#9a7230'); rim.addColorStop(1, '#e2be72');
  ctx.strokeStyle = rim; ctx.lineWidth = 1.6; rrect(ctx, B.x + 0.8, B.y + 0.8, B.w - 1.6, B.h - 1.6, 8); ctx.stroke();
  ctx.strokeStyle = 'rgba(140,215,255,0.28)'; ctx.lineWidth = 0.6; rrect(ctx, B.x + 4.5, B.y + 4.5, B.w - 9, B.h - 9, 6); ctx.stroke();
}
function btFrame(B) {
  if (!(typeof hlBake === 'function' && hlBake('btFrame', 'btf|' + B.x + ',' + B.y + ',' + B.w + ',' + B.h, B.x, B.y, B.w, B.h, 34, () => btFrameBody(B)))) btFrameBody(B);
  const now = performance.now();
  btCorner(B.x + 3, B.y + 3, 1, 1, now, 0); btCorner(B.x + B.w - 3, B.y + 3, -1, 1, now, 2); btCorner(B.x + 3, B.y + B.h - 3, 1, -1, now, 4); btCorner(B.x + B.w - 3, B.y + B.h - 3, -1, -1, now, 6);
}
function btPage(P, seed, now) {
  const pg = ctx.createLinearGradient(0, P.y, 0, P.y + P.h); pg.addColorStop(0, '#1a1530'); pg.addColorStop(1, '#0c0a1a');
  ctx.fillStyle = pg; rrect(ctx, P.x, P.y, P.w, P.h, 5); ctx.fill();
  btHex(P, 0.05);
  btTraces(P, seed).forEach((pts, i) => {
    ctx.strokeStyle = 'rgba(140,120,230,0.12)'; ctx.lineWidth = 2; ctx.beginPath(); pts.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    ctx.strokeStyle = 'rgba(175,155,255,0.32)'; ctx.lineWidth = 0.6; ctx.stroke();
    ctx.fillStyle = 'rgba(190,170,255,0.55)'; for (const [x, y] of [pts[0], pts[pts.length - 1]]) ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4);
    if (i % 3 === 0) { const [x, y] = heartAlong(pts, ((now / 4200) + i * 0.27) % 1); ctx.fillStyle = 'rgba(225,215,255,0.85)'; ctx.beginPath(); ctx.arc(x, y, 1, 0, 7); ctx.fill(); }
  });
  ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 1.2; rrect(ctx, P.x + 0.6, P.y + 0.6, P.w - 1.2, P.h - 1.2, 5); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,190,100,0.35)'; ctx.lineWidth = 0.7; rrect(ctx, P.x + 2, P.y + 2, P.w - 4, P.h - 4, 4); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.moveTo(P.x + 6, P.y + 2.5); ctx.lineTo(P.x + P.w - 6, P.y + 2.5); ctx.stroke();
}
function btSpine(now) {
  const x = 320, y0 = PAGE_L.y + 4, y1 = PAGE_L.y + PAGE_L.h - 4;
  const sg = ctx.createLinearGradient(316, 0, 324, 0); sg.addColorStop(0, '#0a0814'); sg.addColorStop(0.5, '#2a2244'); sg.addColorStop(1, '#0a0814');
  ctx.fillStyle = sg; ctx.fillRect(316.5, y0 - 2, 7, y1 - y0 + 4);
  for (const dx of [-2, 0, 2]) { ctx.strokeStyle = dx ? 'rgba(232,190,100,0.45)' : 'rgba(140,215,255,0.55)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(x + dx + 0.5, y0); ctx.lineTo(x + dx + 0.5, y1); ctx.stroke(); }
  for (let y = y0 + 12; y < y1; y += 36) { ctx.fillStyle = '#ecd08a'; ctx.fillRect(x - 2, y - 1.5, 4, 3); }
  const f = (now / 3600) % 1, py = y0 + (y1 - y0) * f;
  for (let j = 0; j < 8; j++) { ctx.fillStyle = j ? `rgba(140,215,255,${0.5 * (1 - j / 8)})` : 'rgba(255,255,255,0.95)'; ctx.fillRect(x - 0.5, py - j * 2.2, 1.6, 1.6); }
}
function btTab(t, on, tx, ty, tw) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; rrect(ctx, tx + 1, ty + 2, tw, 24, 4); ctx.fill();
  const tg = ctx.createLinearGradient(0, ty, 0, ty + 22); tg.addColorStop(0, on ? '#3e3466' : '#262040'); tg.addColorStop(1, on ? '#1c1736' : '#120f22');
  ctx.fillStyle = tg; rrect(ctx, tx, ty, tw, 24, 4); ctx.fill();
  if (t.col) { ctx.fillStyle = on ? t.col : mixCol(t.col, '#000000', 0.4); ctx.fillRect(tx + 4, ty + 2.5, tw - 8, on ? 2.2 : 1.4); }
  ctx.strokeStyle = on ? '#ffd27a' : 'rgba(170,150,255,0.45)'; ctx.lineWidth = on ? 1.1 : 0.8; rrect(ctx, tx + 0.5, ty + 0.5, tw - 1, 23, 4); ctx.stroke();
}
// the book's chrome, redrawn (this replaces invextras.js's brown Bag look too: every tab, the Bag included, is the same book now)
drawBookChrome = function (m, now) {
  // (2026-12-25: the still scenery, its wash and its dark edge were five full screens of painting every frame; kept as one picture)
  const back = () => {
    ctx.fillStyle = '#0a0812'; ctx.fillRect(0, 0, VW, VH);
    if (typeof invScenery === 'function') invScenery(window.GAME, now);
    const vg = ctx.createRadialGradient(VW / 2, VH / 2, 160, VW / 2, VH / 2, 420); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(6,4,14,0.65)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
  };
  if (!hlBake('invback', 'invback|' + (typeof invSceneKey === 'function' ? invSceneKey(window.GAME) + INVBG.wash : ''), 0, 0, VW, VH, 0, back)) back();
  goldTitle('INVENTORY', VW / 2, 18, 17, now);
  INV_TABS.forEach(t => {
    const on = m.tab === t.id, ty = BOOK.y - (on ? 19 : 15), tw = INV_TAB.w;
    btTab(t, on, t.x, ty, tw);
    if (invTabOpen(GAME.profile, t.id)) text(t.label, t.x + tw / 2, ty + 11, on ? '#ffffff' : '#e0dcf4', 8);
    else { ctx.fillStyle = 'rgba(8,6,14,0.7)'; rrect(ctx, t.x, ty, tw, 24, 4); ctx.fill(); text(`🔒 Lv ${invTabLv(t.id)}`, t.x + tw / 2, ty + 11, '#c8c0e0', 7.5); }
  });
  { const B = HOME_BTN, hov = hovered(B.x, B.y, B.w, B.h), ty = BOOK.y - (hov ? 19 : 15);
    btTab({ col: '#ffd27a' }, hov, B.x, ty, B.w); text('⌂ HOME [T]', B.x + B.w / 2, ty + 11, '#ffffff', 7.5); }
  btFrame(BOOK); btPage(PAGE_L, 11, now); btPage(PAGE_R, 23, now); btSpine(now);
  for (const [s, x] of [['L', 50], ['R', 590]]) { ctx.fillStyle = 'rgba(20,16,36,0.9)'; rrect(ctx, x - 6, BOOK.y - 12.5, 12, 13, 3); ctx.fill(); ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 0.8; rrect(ctx, x - 5.5, BOOK.y - 12, 11, 12, 3); ctx.stroke(); text(s, x, BOOK.y - 6, '#ffffff', 8.5); }
};

// THE CORNERS: ELECTRONIC RUNES (same day, the user: "the corner of the book looks flat, it's just lines", then "electronic runes";
// BUILD IT to the mock-up). A dark metal corner piece with a gold rim fills the frame's border at each corner; along each arm four
// small runes drawn as circuit traces (angular strokes, a pad at each end), dim blue, one lit at a time in turn with a speck of
// light running through it; a cut crystal in a gold ring at the joint.
const btGold = (x0, y0, x1, y1) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#fff0b8'); g.addColorStop(0.35, '#e0b860'); g.addColorStop(0.7, '#8a6020'); g.addColorStop(1, '#5a3a10'); return g; };
function btGem(x, y, r, c0, c1) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.moveTo(x, y - r + 1.2); ctx.lineTo(x + r + 1, y + 1.2); ctx.lineTo(x, y + r + 1.2); ctx.lineTo(x - r + 1, y + 1.2); ctx.closePath(); ctx.fill();
  const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, c0); g.addColorStop(1, c1);
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
  ctx.strokeStyle = c1; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.stroke();
}
const BT_RUNES = (() => { const r = seededRng(4711), out = [];
  for (let n = 0; n < 8; n++) { const strokes = [], k = 2 + Math.floor(r() * 2);
    let x = Math.floor(r() * 3) * 2, y = 0; const pts = [[x, y]];
    for (let s = 0; s < 3 + k; s++) { const d = Math.floor(r() * 4); if (d === 0) y = Math.min(8, y + 2 + Math.floor(r() * 2) * 2); else if (d === 1) x = x >= 3 ? x - 2 : x + 2; else if (d === 2) { x = x >= 3 ? x - 2 : x + 2; y = Math.min(8, y + 2); } else y = Math.min(8, y + 4); pts.push([x, y]); }
    strokes.push(pts);
    const bx = Math.floor(r() * 3) * 2, by = 2 + Math.floor(r() * 3) * 2; strokes.push([[bx, by], [bx === 4 ? 2 : bx + 2, by]]);
    out.push(strokes); }
  return out; })();
function btRune(i, x, y, lit, f) {
  const R = BT_RUNES[i % BT_RUNES.length], k = 0.95;
  ctx.lineCap = 'square'; ctx.lineJoin = 'miter';
  for (const pts of R) {
    ctx.strokeStyle = lit ? 'rgba(170,235,255,0.95)' : 'rgba(110,170,220,0.45)'; ctx.lineWidth = 0.8;
    ctx.beginPath(); pts.forEach(([a, b], j) => ctx[j ? 'lineTo' : 'moveTo'](x + a * k, y + b * k)); ctx.stroke();
    ctx.fillStyle = lit ? '#e8f8ff' : 'rgba(150,200,240,0.6)'; for (const [a, b] of [pts[0], pts[pts.length - 1]]) ctx.fillRect(x + a * k - 0.8, y + b * k - 0.8, 1.6, 1.6);
  }
  if (lit) { const pts = R[0], seg = pts.length - 1, t = f * seg, j = Math.min(seg - 1, Math.floor(t)), u = t - j;
    const px = x + (pts[j][0] + (pts[j + 1][0] - pts[j][0]) * u) * k, py = y + (pts[j][1] + (pts[j + 1][1] - pts[j][1]) * u) * k;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(px, py, 1, 0, 7); ctx.fill(); }
}
function btCorner(x, y, sx, sy, now, seed) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
  const L = 62, T = 12, P = [[-2, -2], [L, -2], [L, T - 5], [L - 5, T], [T + 6, T], [T, T + 6], [T, L - 5], [T - 5, L], [-2, L]];
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); P.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](a + 1.5, b + 2)); ctx.closePath(); ctx.fill();
  const g = ctx.createLinearGradient(0, 0, L, L); g.addColorStop(0, '#2e2850'); g.addColorStop(1, '#100c20');
  ctx.fillStyle = g; ctx.beginPath(); P.forEach(([a, b], i) => ctx[i ? 'lineTo' : 'moveTo'](a, b)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = btGold(0, 0, L, L); ctx.lineWidth = 1.3; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,250,220,0.5)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(-1, L - 2); ctx.lineTo(-1, -1); ctx.lineTo(L - 2, -1); ctx.stroke();
  // the runes along each arm, lit one at a time
  const slots = [[16, 1.5], [27, 1.5], [38, 1.5], [49, 1.5], [1.5, 16], [1.5, 27], [1.5, 38], [1.5, 49]], cyc = now / 650, on = Math.floor(cyc) % slots.length, f = cyc % 1;
  ctx.save(); ctx.scale(sx, sy);   // (runes stay upright: undo the mirroring)
  slots.forEach(([a, b], i) => btRune(i + seed, a * sx - (sx < 0 ? 5 : 0), b * sy - (sy < 0 ? 8 : 0), i === on, f));
  ctx.restore();
  ctx.restore();
  // the node at the joint: a small cut crystal in a gold ring
  const cx = x + sx * 5, cy = y + sy * 5;
  ctx.fillStyle = '#0c0a18'; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, 7); ctx.fill(); ctx.strokeStyle = btGold(cx - 6, cy - 6, cx + 6, cy + 6); ctx.lineWidth = 1.4; ctx.stroke();
  btGem(cx, cy, 3.6, '#9ee4ff', '#1a4a8a');
}

;
// ==== js/loadhero.js ====
'use strict';
// THE LOADING SCREEN'S HERO (2026-11-27, with the energy-ball loading screen, js/loadscreen.js). The loading screen runs before the
// game's own code and art, so it can't draw the hero itself: while you play, three small pictures of your hero are kept in the
// browser (localStorage zch_ls_hero): arms raised in two poses (the 'cast' animation, facing down, at 250 and 500 ms) and the
// throw (the first strike, 'atk1', at 360 ms, with no slash effect). They're made again whenever the class or the look changes.
// A new player, or a browser without them, gets the default hero in assets/loadhero/0-2.png.
// The pictures are drawn in the screen's top-left corner at the very start of a frame and the corner is put straight back, so
// nothing shows.
// (2026-11-30, the user: "when ki bomb is thrown only 1 character throws it other characters just turn side ways", then BUILD IT:
// the throw was each class's first strike at 360 ms, which for most classes is a half-turned swing, some with their own slash art.
// It is now the forward 'cast' pose for every class; the loading screen's bow and lunge make it the throw)
// (2026-12-03, the user: "some character during loading move left right before throwing bomb, i want them in idle frame 1 hand
// up then throwing down bomb", then BUILD IT. The two gathering pictures were the cast at 250 and 500 ms, which for several classes
// are different frames, half turned, so the hero rocked left and right. Now the hero holds ONE front-facing hands-up frame of
// their cast while the ball gathers, then a bowed-forward frame for the throw. LH_POSE: [hands up, throw] frame numbers in each
// class's facing-down 'cast', picked by eye for every class; a class with no cast holds its idle frame. Pictures 0 and 1 are both
// the hands-up frame (older loading screens still swap between 0 and 1), picture 2 is the throw. The cast's own effect art (the
// ice sweep, wings of light) is left off.)
const LH = { key: 'zch_ls_hero', sig: null, at: 0, every: 5000 };
const LH_POSE = { 0: [4, 1], 1: [3, 1], 2: [3, 1], 3: [3, 1], 4: [3, 1], 5: [3, 1], 6: [11, 7], 7: [5, 9], 8: [5, 1], 9: [1, 10], 11: [3, 1], 12: [3, 0], 13: [1, 0], def: [3, 1] };
function lhPoses(pr) {
  const B = playerBanks(pr.cls || 0, pr.look || null, null), seq = B.anims.cast && B.anims.cast[2];
  const pair = LH_POSE[pr.cls || 0] || LH_POSE.def;
  if (!seq || seq.length <= Math.max(...pair)) return [['idle', 1], ['idle', 1], ['idle', 1]];
  const at = i => { let t = 0; for (let j = 0; j < i; j++) t += seq[j][1]; return t + seq[i][1] / 2; };
  return [['cast', at(pair[0])], ['cast', at(pair[0])], ['cast', at(pair[1])]];
}
// LIST2 item 10 (2026-11-28): one set of pictures per save slot (slot 1 keeps 'zch_ls_hero', slot 2 'zch_ls_hero_s2', core.js
// saveSlotTag), so playing slot 2 no longer puts its hero on slot 1's loading screen
LH.key = saveSlotTag(LH.key);
function lhCapture(pr) {
  // (NATIVE RESOLUTION 2026-11-28: the canvas may now be 3x and more; each hero is still drawn at most 2x, O px, as before, so
  // the saved pictures stay crisp and take no more room in the browser's storage than they did)
  const S = cv.width / VW, W = 80, D = Math.round(W * S), O = Math.min(D, W * 2), keep = ctx.getImageData(0, 0, D, D), out = [];
  const pb = playerBanks;
  playerBanks = (...a) => { const B = pb(...a); return B && B.fx ? { ...B, fx: null } : B; };   // (no cast effect art; put back below)
  try {
    for (const [anim, t] of lhPoses(pr)) {
      ctx.save(); ctx.setTransform(O / W, 0, 0, O / W, 0, 0); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, W, W); drawPlayerPreview(pr.cls || 0, pr.look || null, null, anim, 2, W / 2, 64, 2, t, true); ctx.restore();
      const c = document.createElement('canvas'); c.width = c.height = O; const g = c.getContext('2d'); g.drawImage(cv, 0, 0, O, O, 0, 0, O, O);
      const px = g.getImageData(0, 0, O, O).data; let n = 0; for (let i = 3; i < px.length; i += 16) if (px[i] > 40) n++;
      if (n < 40) return null;   // (the hero's art isn't ready yet: try again later)
      out.push(c.toDataURL('image/png'));
    }
  } finally { playerBanks = pb; ctx.putImageData(keep, 0, 0); }
  return out;
}
function lhMaybe(now) {
  if (now - LH.at < LH.every) return; LH.at = now;
  const G = window.GAME, pr = G && (G.profile || G.saved); if (!pr) return;
  const sig = JSON.stringify([pr.cls || 0, pr.look || null]); if (sig === LH.sig) return;
  const pics = lhCapture(pr); if (!pics) return;
  try { localStorage.setItem(LH.key, JSON.stringify(pics)); } catch (e) {}
  LH.sig = sig;
}
{ const base = frame; frame = now => { try { lhMaybe(now); } catch (e) {} return base(now); }; }

;
// ==== js/titlecircle.js ====
'use strict';
// THE TITLE SCREEN: THE GREAT MAGIC CIRCLE (2026-11-27, the user: "title seems to be the only thing I like, everything else feels
// like it can be improved"; then mock-ups "in the style of anime and manga covers, with magic circuits in mind"; they picked E,
// "the background is empty" -> E3, "the diamonds don't blend well" -> soft points of light; BUILD IT). The logo is unchanged.
//   BACKGROUND  violet depths (a still layer, drawn once: a deep radial wash, faint speed lines from the centre, halftone dots
//               along the top), faint rows of card backs drifting the opposite way to their neighbours, two giant rune rings
//               turning very slowly across the whole screen, and small points of light drifting up with a faint glow.
//   CIRCLE      the hero in the middle of a great magic circuit: three rune rings turning at different speeds, ten circuit
//               traces running out with sparks, and six card backs orbiting slowly.
//   UI          the logo above (smaller), a name plate under the hero, NEW GAME and CONTINUE as slanted glass caption boxes,
//               and SETTINGS, GUIDE and RANKING under them. The diary (D), previous heroes (P), save slots (H), keepsake photo
//               and session recap / tips still draw over it from their own files; the slots pill and the recap line are moved
//               so they don't sit on the new buttons.
// ui.js drawTitle and updateTitle hand over to tcDraw and TC (button places) when this file is loaded.
const TC = { cx: VW / 2, cy: 236, still: null,
  btn: [{ x: VW / 2 - 166, y: 300, w: 156, h: 24 }, { x: VW / 2 + 10, y: 300, w: 156, h: 24 }], solo: { x: VW / 2 - 78, y: 300, w: 156, h: 24 },
  small: ['SETTINGS', 'GUIDE', 'RANKING'].map((label, i) => ({ label, x: VW / 2 - 98 + i * 66, y: 330, w: 62, h: 15 })) };
// (the add-ons' places, set as the title is drawn because some of those files load after this one: the slots pill moves to the
// top right corner, the recap / tip line moves up under the logo)
function tcPlaceAddOns() {
  if (typeof SLOTUI === 'object') { SLOTUI.btn.x = VW - 8 - SLOTUI.btn.w; SLOTUI.btn.y = 10; }
  if (typeof RECAP === 'object') RECAP.y = 118;
}
const tcBtnRect = (game, i) => game.saved ? TC.btn[i] : TC.solo;
// the still layer: wash, speed lines and halftone dots, drawn once at the screen's resolution
function tcStill() {
  const S = cv.width / VW; if (TC.still && TC.still.S === S) return TC.still.c;
  const c = document.createElement('canvas'); c.width = Math.round(VW * S); c.height = Math.round(VH * S); const g = c.getContext('2d'); g.scale(S, S);
  const { cx, cy } = TC, w = g.createRadialGradient(cx, cy, 20, cx, cy, VW * 0.8); w.addColorStop(0, '#2a2058'); w.addColorStop(0.6, '#120e2a'); w.addColorStop(1, '#05040a'); g.fillStyle = w; g.fillRect(0, 0, VW, VH);
  const r = seededRng(11); g.strokeStyle = 'rgba(180,170,255,0.08)';
  for (let i = 0; i < 140; i++) { const a = r() * Math.PI * 2, a0 = 110 + r() * 40; g.lineWidth = 0.4 + r() * 1.4; g.beginPath(); g.moveTo(cx + Math.cos(a) * a0, cy + Math.sin(a) * a0); g.lineTo(cx + Math.cos(a) * 600, cy + Math.sin(a) * 600); g.stroke(); }
  g.fillStyle = 'rgba(150,130,230,0.1)';
  for (let y = 0; y < 120; y += 7) for (let x = (y / 7) % 2 ? 3.5 : 0; x < VW; x += 7) { const rr = 2.2 * (1 - y / 120); if (rr > 0.3) { g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill(); } }
  TC.still = { S, c }; return c;
}
function tcRing(cx, cy, R, now, col, speed, ticks) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(now / speed); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.stroke();
  for (let i = 0; i < ticks; i++) { const a = i / ticks * Math.PI * 2, L = i % 4 ? 3 : 7; ctx.beginPath(); ctx.moveTo(Math.cos(a) * R, Math.sin(a) * R); ctx.lineTo(Math.cos(a) * (R + L), Math.sin(a) * (R + L)); ctx.stroke();
    if (i % 6 === 0) { ctx.save(); ctx.rotate(a + Math.PI / 2); ctx.fillRect(-2, -R - 13, 4, 3); ctx.fillRect(-0.5, -R - 16, 1, 6); ctx.restore(); } }
  ctx.restore();
}
function tcTrace(pts, now, i) {
  ctx.save(); ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], k) => k ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.strokeStyle = 'rgba(160,215,255,0.18)'; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = 'rgba(160,215,255,0.85)'; ctx.lineWidth = 0.9; ctx.stroke();
  ctx.fillStyle = 'rgba(160,215,255,0.9)'; for (const [x, y] of [pts[0], pts[pts.length - 1]]) ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
  const [sx, sy] = heartAlong(pts, ((now / 2600) + i * 0.31) % 1); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(sx, sy, 1.3, 0, 7); ctx.fill(); ctx.restore();
}
// a slanted glass caption box (the buttons)
function tcBox(B, label, on, now, slant = 8) {
  const { x, y, w, h } = B, P = [[x + slant, y], [x + w, y], [x + w - slant, y + h], [x, y + h]];
  const path = () => { ctx.beginPath(); P.forEach(([a, b], i) => i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)); ctx.closePath(); };
  ctx.save(); ctx.translate(2, 3); path(); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill(); ctx.restore();
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, on ? '#4c3c80' : '#2a2346'); g.addColorStop(1, on ? '#1e1838' : '#110e20'); path(); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = on ? '#ffe7a0' : '#a8884a'; ctx.lineWidth = on ? 1.5 : 1; ctx.stroke();
  ctx.strokeStyle = on ? 'rgba(170,230,255,0.75)' : 'rgba(150,130,230,0.4)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x + 6, y + h - 4); ctx.lineTo(x + w * 0.3, y + h - 4); ctx.lineTo(x + w * 0.3 + 4, y + h - 8); ctx.lineTo(x + w * 0.55, y + h - 8); ctx.stroke();
  if (on) { ctx.save(); path(); ctx.clip(); const sh = ((now / 2400) % 1) * (w + 60) - 30, sg = ctx.createLinearGradient(x + sh - 20, 0, x + sh + 20, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,245,215,0.14)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sg; ctx.fillRect(x, y, w, h); ctx.restore(); }
  text(label, x + w / 2, y + h / 2 + 0.5, on ? '#ffffff' : '#e8e2f8', h > 20 ? 10.5 : 7.5);
}
function tcDraw(game, m, now) {
  resetView(); tcPlaceAddOns(); const { cx, cy } = TC, s = game.saved;
  // (the fan of card backs behind the logo's name, as ui.js's own title draws it)
  { const LG = TITLE_LOGO; LG.cards = () => { if (typeof drawCardBack !== 'function') return; const F = TITLE_FAN, k = LG.w / 707, w = F.w * k, h = F.h * k;
      for (let i = 0; i < F.n; i++) { const t = (i - (F.n - 1) / 2) * F.tilt; ctx.save(); ctx.translate(cx - LG.w / 2 + F.x * k, LG.y + F.y * k); ctx.rotate(t); ctx.translate(0, -F.r * k); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 5 * RES; drawCardBack(-w / 2, -h / 2, w, h, now); ctx.restore(); } }; }
  ctx.drawImage(tcStill(), 0, 0, VW, VH);
  // faint rows of card backs drifting the opposite way to their neighbours
  const cb = img('assets/card_back.png');
  if (cb && cb.complete && cb.naturalWidth) { ctx.save(); ctx.globalAlpha = 0.16; const cw = 46, ch = 64, gp = 12;
    for (let r = 0, y = -10; y < VH; r++, y += ch + 10) { const dir = r % 2 ? 1 : -1, off = (((now / 1000) * (8 + r % 3 * 3) * dir) % (cw + gp) + (cw + gp)) % (cw + gp); for (let x = -cw - gp + off; x < VW + cw; x += cw + gp) ctx.drawImage(cb, x, y, cw, ch); }
    ctx.restore(); }
  // two giant rune rings across the screen, and points of light drifting up
  ctx.save(); ctx.globalAlpha = 0.5; tcRing(cx, cy, 300, now, 'rgba(160,140,240,0.35)', 40000, 120); tcRing(cx, cy, 250, now, 'rgba(255,215,130,0.22)', -50000, 90); ctx.restore();
  for (let i = 0; i < 34; i++) { const k = ((now / (9000 + (i % 5) * 1700)) + i * 0.173) % 1, x = (i * 151.3 + Math.sin(now / 2300 + i) * 16) % VW, y = VH + 10 - k * (VH + 30), a = Math.sin(k * Math.PI);
    const gl = ctx.createRadialGradient(x, y, 0, x, y, 6); gl.addColorStop(0, `rgba(170,225,255,${0.35 * a})`); gl.addColorStop(1, 'rgba(170,225,255,0)'); ctx.fillStyle = gl; ctx.fillRect(x - 6, y - 6, 12, 12);
    ctx.fillStyle = `rgba(235,248,255,${0.85 * a})`; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, i % 4 ? 2 : 3, i % 4 ? 2 : 3); }
  { const vg = ctx.createRadialGradient(cx, cy, 90, cx, cy, VW * 0.65); vg.addColorStop(0, 'rgba(6,4,14,0)'); vg.addColorStop(1, 'rgba(4,2,10,0.55)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH); }
  // the great magic circuit
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.3, r1 = 160 + (i % 3) * 30, x0 = cx + Math.cos(a) * 112, y0 = cy + Math.sin(a) * 112 * 0.9, x1 = cx + Math.cos(a) * r1, y1 = cy + Math.sin(a) * r1 * 0.9;
    tcTrace([[x0, y0], [x1, y0 + (y1 - y0) * 0.5], [x1, y1]], now, i); }
  tcRing(cx, cy, 108, now, 'rgba(160,225,255,0.6)', 14000, 60); tcRing(cx, cy, 84, now, 'rgba(255,215,130,0.55)', -10000, 44); tcRing(cx, cy, 60, now, 'rgba(200,180,255,0.5)', 7000, 32);
  if (cb && cb.complete && cb.naturalWidth) for (let i = 0; i < 6; i++) { const a = now / 9000 + i / 6 * Math.PI * 2, x = cx + Math.cos(a) * 132, y = cy + Math.sin(a) * 40; ctx.save(); ctx.globalAlpha = 0.55 + 0.45 * Math.max(0, Math.sin(a)); ctx.drawImage(cb, x - 10, y - 14, 20, 28); ctx.restore(); }
  { const gl = ctx.createRadialGradient(cx, cy, 5, cx, cy, 70); gl.addColorStop(0, 'rgba(190,230,255,0.35)'); gl.addColorStop(1, 'rgba(190,230,255,0)'); ctx.fillStyle = gl; ctx.fillRect(cx - 80, cy - 80, 160, 160); }
  if (s) { ctx.save(); ctx.imageSmoothingEnabled = false; try { drawPlayerPreview(s.cls, s.look || {}, 3, 'idle', 2, cx, cy + 30, 4, now, true); } catch (e) {} ctx.restore(); }
  // the logo, as the player designed it, above
  { const LG = TITLE_LOGO, li = img(LG.src), k = 0.62;
    if (li && li.complete && li.naturalWidth) { ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.translate(cx, 0); ctx.scale(k, k); ctx.translate(-cx, -LG.y);
      if (LG.cards) LG.cards(); ctx.drawImage(li, cx - LG.w / 2, LG.y, LG.w, LG.h); ctx.restore(); } }
  // the hero's plate, the buttons
  if (s) { ctx.fillStyle = 'rgba(8,6,16,0.72)'; rrect(ctx, cx - 86, 270, 172, 22, 6); ctx.fill(); ctx.strokeStyle = 'rgba(232,190,100,0.45)'; ctx.lineWidth = 0.8; rrect(ctx, cx - 85.5, 270.5, 171, 21, 6); ctx.stroke();
    text(`${(s.look && s.look.name) || 'Hero'} · Lv ${s.lv || 1} ${className(s.cls)}`, cx, 277.5, '#ffd27a', 8); text(`${s.cards.length} cards · ${s.stats.kills} kills`, cx, 286.5, '#e8e4f8', 7); }
  if (!m.diary && !m.prev && !m.slots) {
    if (s) { tcBox(TC.btn[0], 'NEW GAME', m.cur === 0, now); tcBox(TC.btn[1], 'CONTINUE', m.cur === 1, now); } else tcBox(TC.solo, 'NEW GAME', m.cur === 0, now);
    TC.small.forEach((B, i) => tcBox(B, B.label, m.cur === 10 + i, now, 5));
  }
  // (a dark backing for the session recap or tip line, which sessionrecap.js writes at RECAP.y: the recap's lines at y, y+10,
  // y+20; a tip at y+6. The box is centred on them.)
  if (typeof RECAP === 'object' && !m.prev && (game.lastRecap || (s && typeof tipsOn === 'function' && tipsOn()))) { const R = game.lastRecap, top = R ? RECAP.y - 7 : RECAP.y - 1, h = R ? (R.next ? 34 : 24) : 14; ctx.fillStyle = 'rgba(8,6,16,0.72)'; rrect(ctx, cx - 170, top, 340, h, 6); ctx.fill(); }
  text('Built from the original Zenonia sprites (Gamevil, 2009) — fan project, not for distribution', VW / 2, 352, '#b8b0c8', 7);
  if (typeof GAME_VERSION !== 'undefined') text(`v${GAME_VERSION}`, VW - 8, 352, '#c8b890', 7, 'right');
}
// the three small buttons: SETTINGS (the pause menu's own settings page), GUIDE (the guide in a new tab), RANKING; each comes
// back to the title. Picked with a click or tap, or with the arrows (they're 10, 11, 12 in the title's list).
const tcTitleMenu = game => ({ type: 'title', cur: game.saved ? 1 : 0 });
function tcSmall(game, i) {
  if (i === 0) { game.menu = { type: 'pause', cur: 0, view: 'settings', t: 0, tab: (typeof SET_UI === 'object' && SET_UI.tab) || 0, row: 0, top: 0, fromTitle: true }; return; }
  if (i === 1) { try { window.open('guide/index.html', '_blank'); } catch (e) {} game.toast('The guide opened in a new tab', '#b8e0a0'); return; }
  const r = rankMenu(); r.fromTitle = true; game.menu = r;
}
{ const up = updatePause; updatePause = (game, m, dt) => { const r = up(game, m, dt); if (m.fromTitle && game.scene === 'title' && (game.menu !== m || !m.view)) game.menu = tcTitleMenu(game); return r; }; }
// (the ranking reads the hero from game.profile, which is empty on the title: it's shown the saved hero instead)
const tcAsSaved = game => Object.assign(Object.create(game), { profile: game.saved || {} });
{ const ur = updateRank; updateRank = (game, m, ...a) => { if (!m.fromTitle) return ur(game, m, ...a); const g = tcAsSaved(game), r = ur(g, m, ...a); if (g.menu !== m) game.menu = tcTitleMenu(game); return r; };
  const dr = drawRank; drawRank = (game, m, ...a) => m.fromTitle ? dr(tcAsSaved(game), m, ...a) : dr(game, m, ...a); }

;
// ==== js/touchkeys.js ====
'use strict';
// TOUCH KEYS FOR KEY-ONLY PROMPTS (2026-11-27, improvement list E7 and E9). Loads after netplay.js, netparty.js, netquest.js and
// beltmove.js (it wraps their drawing). On a touch screen only (touch.js TOUCH.on):
//   loot roll      the co-op loot roll's 'K: NEED · ;: PASS' line is tappable, like the hint lines in menus
//   quick chat     each row of the quick-chat wheel (MORE > CHAT) and of the emote wheel (MORE > EMOTE) is a button for its number key
//                  (LIST2 item 15, 2026-11-28: on touch drawn as a panel of 32 px buttons, tkWheel below)
//   item belt      a tap on the last socket's top corner used the item there, not the hide 'x' beside it (E9)
// a whole-row tap box for (x, y, w, h) in the current transform, pressing the given key codes (the same list touch.js taps read)
function tapRow(x, y, w, h, codes) {
  if (typeof TOUCH === 'undefined' || !TOUCH.on || typeof TAPK === 'undefined') return;
  const t = ctx.getTransform(), sx = VW / cv.width, sy = VH / cv.height;
  const ax = (t.a * x + t.c * y + t.e) * sx, ay = (t.b * x + t.d * y + t.f) * sy, bw = t.a * w * sx, bh = t.d * h * sy;
  const B = { x: ax, y: ay, w: bw, h: bh };
  TAPK.now.push({ x: ax, y: ay, w: bw, h: bh, cx: ax + bw / 2, cy: ay + bh / 2, k: B, codes });
}
// the loot roll: its key line counts as a hint while it draws (touch.js text wrapper, TOUCH.hintWorld)
if (typeof drawNetRoll === 'function') {
  const base = drawNetRoll;
  drawNetRoll = function (...a) {
    if (typeof TOUCH === 'undefined' || !TOUCH.on) return base.apply(this, a);
    TOUCH.hintWorld = true;
    try { return base.apply(this, a); } finally { TOUCH.hintWorld = false; }
  };
}
// LIST2 item 15 (2026-11-28): on a touch screen the quick-chat and emote wheels were lists of 10-11 px rows under the stick, too
// thin for a finger. There they are drawn instead as a small panel of 32 px buttons, clear of the stick and the right-hand
// buttons (TKWHEEL: where and how big); each button presses its number key, as before. A mouse or keyboard keeps the old lists.
const TKWHEEL = { x: 120, bottom: VH - 112, bw: 70, bh: 32, gap: 4, pad: 8, head: 16 };
function tkWheel(title, col, list) {
  const K = TKWHEEL, cols = Math.min(4, list.length), rows = Math.ceil(list.length / cols);
  const W = K.pad * 2 + cols * K.bw + (cols - 1) * K.gap, H = K.head + rows * K.bh + (rows - 1) * K.gap + K.pad, x = K.x, y = K.bottom - H;
  ctx.save();
  ctx.fillStyle = 'rgba(20,13,8,0.9)'; rrect(ctx, x, y, W, H, 6); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 6); ctx.stroke();
  text(title, x + W / 2, y + 9, col, 7.5);
  list.forEach((s, i) => {
    const bx = x + K.pad + (i % cols) * (K.bw + K.gap), by = y + K.head + Math.floor(i / cols) * (K.bh + K.gap);
    ctx.fillStyle = 'rgba(255,236,200,0.07)'; rrect(ctx, bx, by, K.bw, K.bh, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,216,96,0.45)'; ctx.lineWidth = 0.8; rrect(ctx, bx + 0.4, by + 0.4, K.bw - 0.8, K.bh - 0.8, 5); ctx.stroke();
    text(String(i + 1), bx + 6, by + 8, '#ffd860', 7, 'left');
    // (the phrase, cut with an ellipsis if Large text makes it wider than its button)
    let p = String(s); while (p.length > 3 && textW(p, 7) > K.bw - 8) p = p.slice(0, -2) + '…';
    text(p, bx + K.bw / 2, by + K.bh / 2 + 4, '#f4ecd8', 7);
    tapRow(bx - K.gap / 2, by - K.gap / 2, K.bw + K.gap, K.bh + K.gap, ['Digit' + (i + 1)]);
  });
  ctx.restore();
}
const tkTouch = () => typeof TOUCH !== 'undefined' && TOUCH.on && typeof TAPK !== 'undefined';
// the quick-chat wheel (netparty.js drawNetChatWheel)
if (typeof drawNetChatWheel === 'function') {
  const base = drawNetChatWheel;
  drawNetChatWheel = function (game, ...r) {
    const C = game && game.netChat;
    if (!tkTouch() || !(C && C.open && game.net && typeof NCHAT !== 'undefined')) return base.call(this, game, ...r);
    tkWheel('QUICK CHAT', '#8fd8ff', NCHAT.slice(0, 9));
  };
}
// the emote wheel (netquest.js drawNetEmoteWheel)
if (typeof drawNetEmoteWheel === 'function') {
  const base = drawNetEmoteWheel;
  drawNetEmoteWheel = function (game, ...r) {
    const E = game && game.netEmote;
    if (!tkTouch() || !(E && E.open && game.net && typeof NEMOTE !== 'undefined')) return base.call(this, game, ...r);
    tkWheel('EMOTES', '#ffd27a', NEMOTE.list.slice(0, 9));
  };
}
// the belt's hide 'x' (beltmove.js: a circle of tap radius 11 on the plate's top-right corner) reached into the last socket, so a tap
// on that socket's top corner hid the belt. A tap inside a socket now uses the item; the x keeps the rest of its circle.
if (typeof drawItemBelt === 'function' && typeof BELTMOVE !== 'undefined') {
  const base = drawItemBelt;
  drawItemBelt = function (game, ...r) {
    if (typeof TOUCH !== 'undefined' && TOUCH.on && mouse.click && !SET.beltHide && !BELTMOVE.drag && game && game.profile && typeof beltSlot === 'function') {
      const w = 4 * BELT.s + 3 * BELT.gap + 10, xc = BELT.x + w - 2, yc = BELT.y + 2, S = beltSlot(3);
      const inSock = mouse.x >= S.x && mouse.x < S.x + S.w && mouse.y >= S.y && mouse.y < S.y + S.h;
      if (inSock && Math.hypot(mouse.x - xc, mouse.y - yc) <= 11) {
        const it = beltItems(game.profile)[3]; mouse.click = false;
        if (it) useBeltEntry(game, it);
      }
    }
    return base.call(this, game, ...r);
  };
}

;
// ==== js/devguard.js ====
'use strict';
// DEV HEROES STAY OFF THE ONLINE BOARDS (2026-11-27, with dev.js "this PC only"): a hero that has ever had the dev panel
// (devHero: pr.dev set, or the OmegaKingX class) never posts to the online ranking or the shared market; reading them is fine.
// (Loaded after rank.js and market.js, whose callers it wraps.)
{
  const blocked = body => !!(body && window.GAME && typeof devHero === 'function' && devHero(GAME.profile));
  if (typeof rankCall === 'function') { const b = rankCall; rankCall = (path, body) => (blocked(body) ? Promise.reject(new Error('dev hero: not sent')) : b(path, body)); }
  if (typeof mktCall === 'function') { const b = mktCall; mktCall = (path, body) => (blocked(body) ? Promise.reject(new Error('dev hero: not sent')) : b(path, body)); }
}

;
// ==== js/perfmemo.js ====
'use strict';
// PERFORMANCE MEMOS (2026-11-27, from the improvement list, B2 and B4). Loaded last, so it wraps the finished functions.
//   B2  enemiesOf(world, a) built a new filtered list of every actor for every monster, every frame (N x N work in a crowded
//       fight). Now one list per side (team) is built once per frame and shared; a hero in a friendly duel still gets its own.
//   B4  cardStacks(pr) copied, sorted and grouped the whole card collection 8-12 times a frame while the inventory was open.
//       Now the last result is reused while a quick fingerprint of the cards, the deck, the spell slots, the fusion and the
//       open menu is unchanged, so a change to any card shows at once.
const PMEMO = { f: 0 };
{ const ef = endFrameInput; endFrameInput = (...a) => { PMEMO.f++; return ef(...a); }; }
// ---- B2
{
  const base = enemiesOf, cache = new Map(); let f = -1, w0 = null;
  enemiesOf = (world, a) => {
    if (!a || a.duelLive || !world) return base(world, a);
    if (f !== PMEMO.f || w0 !== world) { cache.clear(); f = PMEMO.f; w0 = world; }
    let L = cache.get(a.team); if (!L) { L = base(world, a); cache.set(a.team, L); }
    return L;
  };
}
// ---- B4 (the key also carries the F element filter and the slot being filled: they change the list too)
function pmHash(h, s) { s = String(s || ''); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }
function pmCardsSig(pr) {
  let h = (pr.cards || []).length | 0;
  for (const c of pr.cards || []) {
    h = pmHash(h, c.uid);
    h = (h * 31 + (c.tier | 0) + (c.aw | 0) * 7 + (c.eng ? 97 + (c.eng.tier | 0) : 0) + (c.fusion ? 5 : 0) + (c.hl ? (c.hl.lv | 0) * 3 + 1 : 0)) | 0;
    if (c.eng) h = pmHash(h, c.eng.id); if (c.skin) h = pmHash(h, c.skin); if (c.skinOwn) h = pmHash(h, c.skinOwn.join(','));
  }
  for (const u of pr.deck || []) h = pmHash(h, u);
  for (const u of pr.spells || []) h = pmHash(h, u || '-');
  for (const u of pr.deckLock || []) h = pmHash(h, u);   // (locked cards stand first: locks.js)
  return pmHash(h, pr.fusion || '');
}
{
  const base = cardStacks; let memo = null;
  cardStacks = pr => {
    if (!pr || !pr.cards) return base(pr);
    const M = window.GAME && GAME.menu, key = M ? M.type + ':' + (M.tab || '') + ':' + (M.cardEl || '') + ':' + (M.fillSlot != null ? M.fillSlot : '') : '-', sig = pmCardsSig(pr);
    if (memo && memo.pr === pr && memo.sig === sig && memo.key === key) return memo.out;
    const out = base(pr); memo = { pr, sig, key, out }; return out;
  };
}
// ---- B1 / E5 (2026-11-27): on PERFORMANCE = Fast (Settings; meant for slower phones) the world is drawn without its per-sprite
// filters (glows, tints, drop-shadows) and blurred shadows, the costliest effects on a phone's GPU. Sharp looks as before, and
// menus are untouched (Soul Frame colours still show there). Only while drawWorld runs.
{
  const P = CanvasRenderingContext2D.prototype, fd = Object.getOwnPropertyDescriptor(P, 'filter'), sd = Object.getOwnPropertyDescriptor(P, 'shadowBlur');
  let off = false;
  if (fd && fd.set) Object.defineProperty(P, 'filter', { configurable: true, enumerable: fd.enumerable, get: fd.get, set(v) { if (off && v !== 'none') return; fd.set.call(this, v); } });
  if (sd && sd.set) Object.defineProperty(P, 'shadowBlur', { configurable: true, enumerable: sd.enumerable, get: sd.get, set(v) { if (off && v) return; sd.set.call(this, v); } });
  const dw = drawWorld;
  drawWorld = (...a) => { off = !!(typeof SET !== 'undefined' && SET.fast); try { return dw(...a); } finally { off = false; } };
  // (B14: ground chunks painted ahead in idle time, world.js bgIdlePaint, are painted under the same rule as inside drawWorld)
  PMEMO.asWorld = fn => { const o = off; off = !!(typeof SET !== 'undefined' && SET.fast); try { return fn(); } finally { off = o; } };
}
// ---- B15 (2026-11-27): THE HERO'S SPEED. speedOf runs through five layers (combat.js, then foeelite, vehicles, cavetraps and
// foodcards.js), and a hero's speed is asked for several times a frame (moving, the car's checks and sound, the animals).
// A hero's last answer is kept for the frame (PMEMO.f) and used again only while every value those layers read is the same
// (a status, a meal, the car's throttle, a snare...), so a change in the middle of a frame still shows at once.
{
  const base = speedOf, M = { f: -1, a: null, v: 0, k: [] };
  speedOf = a => {
    if (!a || a.kind !== 'player' || !a.status || (a.foodBuff && !a.foodBuff.E)) return base(a);
    const P = a.passives, me = a.meal, fb = a.foodBuff, k = M.k;
    const sw = P ? P.swift : undefined, lb = a.transcend > 0 ? layerBoost(a) : 0, ms = me ? me.speed : undefined, sn = a.snareUntil > performance.now();
    if (M.f === PMEMO.f && M.a === a && k[0] === a.spd && k[1] === sw && k[2] === lb && k[3] === ms && k[4] === a.devSpeed && k[5] === a.driving
      && k[6] === (a.weedsT > 0) && k[7] === (a.spellHasteT > 0) && k[8] === !!a.status.slow && k[9] === !!a.status.freeze && k[10] === a.elite
      && k[11] === a.vThrottle && k[12] === sn && k[13] === (fb ? fb.E.speed : undefined)) return M.v;
    const v = base(a);
    M.f = PMEMO.f; M.a = a; M.v = v;
    k[0] = a.spd; k[1] = sw; k[2] = lb; k[3] = ms; k[4] = a.devSpeed; k[5] = a.driving; k[6] = a.weedsT > 0; k[7] = a.spellHasteT > 0;
    k[8] = !!a.status.slow; k[9] = !!a.status.freeze; k[10] = a.elite; k[11] = a.vThrottle; k[12] = sn; k[13] = fb ? fb.E.speed : undefined;
    return v;
  };
}
// ---- PHONE LAG FIXES (2026-11-28, the user's phone playtest; DESIGN.md "Phone lag fixes"). PWARM: work done ahead in idle time,
// one small job per idle moment (requestIdleCallback), so the frame where it would be needed finds it ready.
//   pwarmAdd(key, fn): queue fn once per key; fn returns false to be called again later (not loaded yet, or one step of several).
//   Every second or so pwarmWatch looks at where the hero is and queues what may be needed soon:
//   - the Wilds: the sheets of the monsters that live round the hero, decoded (a new monster's first draw decoded its sheet then)
//   - the hero's three skills: their effect frames' colour copies (world.js fcTinted), so a first cast draws no new filter passes
//   - a town: the Summoning Shrine's cabinet (cabinet.js cabBake, two full-screen bakes), its art, and the card wall's art
//   - the Summoning Shrine open: the cabinet's other four lights, used during a summon
//   - a black hole opening: its banner's crest and title (journey.js buildCrest, holeTitlePix), the wings and its plate's art
//   fn(deadline) may return 'step': one step of a longer job done (morecards.js tintStep); the job stays first in the queue
//   (2026-11-28, DESIGN.md "Colouring in small steps"), so what was queued first (the monsters near the hero) is finished first.
const PWARM = { q: [], keys: new Set(), done: new Set(), busy: false, f: 0, g: null, gl: undefined };
// (low: 2026-12-03, a job run only when no other is waiting: the label warm-up below)
function pwarmAdd(key, fn, low = false) {
  if (PWARM.keys.has(key) || PWARM.done.has(key)) return;
  PWARM.keys.add(key); PWARM.q.push({ key, fn, n: 0, s: 0, low }); pwarmKick();
}
function pwarmKick() {
  if (PWARM.busy || !PWARM.q.length) return;
  PWARM.busy = true;
  if (typeof requestIdleCallback === 'function') requestIdleCallback(pwarmRun, { timeout: 2000 });
  else setTimeout(() => pwarmRun(null), 150);
}
function pwarmRun(dl) {
  PWARM.busy = false;
  // (the first job that is not low, else the first low one)
  let i = PWARM.q.findIndex(q => !q.low); if (i < 0) i = 0;
  const J = PWARM.q.splice(i, 1)[0]; if (!J) return;
  let r = true;
  try { r = J.fn(dl); } catch (e) { r = true; }
  const done = r !== false;
  if (r === 'step' && ++J.s < 20000) PWARM.q.unshift(J);
  else if (done || ++J.n > 60) { PWARM.keys.delete(J.key); if (done) PWARM.done.add(J.key); } else PWARM.q.push(J);
  // (a short breath between jobs, so a frame always gets in between)
  if (PWARM.q.length) setTimeout(pwarmKick, 30);
}
// an image decoded ahead (its first draw no longer decodes it in the middle of a frame)
function pwarmImg(src) {
  if (!src) return;
  pwarmAdd('img:' + src, () => { const im = img(src); if (!im || !im.complete || !im.naturalWidth) return false; if (im.decode) im.decode().catch(() => {}); return true; });
}
// a canvas made in idle time is painted now (a one-pixel read), not later in the frame that first shows it
function pwarmFlush(c) { try { if (c && c.getContext) c.getContext('2d').getImageData(0, 0, 1, 1); } catch (e) {} }
// the same without a wait (2026-11-28): the browser paints a canvas only when it is first used; copying it into a WebGL texture
// makes the graphics card paint it now, and the main thread goes on (no read-back, so the canvas also stays on the card).
// false when there is no WebGL (the caller then uses pwarmFlush)
function pwarmGpu(c) {
  try {
    let G = PWARM.gl;
    if (G === undefined) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 1;
      const gl = cv.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false });
      G = PWARM.gl = gl ? { gl, t: gl.createTexture() } : null;
      if (G) { gl.bindTexture(gl.TEXTURE_2D, G.t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); }
    }
    if (!G || !c || G.gl.isContextLost()) return false;
    const gl = G.gl;
    gl.bindTexture(gl.TEXTURE_2D, G.t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    // (then back to one pixel, so the copy's memory is let go)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.flush();
    return true;
  } catch (e) { return false; }
}
// the filter string as the canvas gives it back (the colour copies are keyed by it)
function pwarmFilter(f) { const g = PWARM.g || (PWARM.g = document.createElement('canvas').getContext('2d')); g.filter = 'none'; g.filter = f; return g.filter; }
function pwarmSkills(p) {
  // (on PERFORMANCE = Fast the world draws no filters at all: nothing to make)
  if ((typeof SET !== 'undefined' && SET.fast) || typeof fcTinted !== 'function' || !p || !p.spells || !D.fx || !D.fx.skill) return;
  const B = D.fx.skill, im = B.canvas || img(B.imgs ? B.imgs[0] : B.img);
  for (const sp of p.spells) {
    if (!sp || sp.fx == null) continue;
    const f0 = elementFilter(sp.el), f = pwarmFilter((f0 === 'none' ? '' : f0 + ' ') + `hue-rotate(${sp.hue || 0}deg)`);
    pwarmAdd('skill:' + sp.fx + '|' + f, () => {
      if (!im || !im.complete || !im.naturalWidth) return false;
      if (!fcColorOnly(f)) return true;
      const seen = new Set();
      for (let d = 0; d < 4; d++) { const seq = B.anims[fxDir(sp.fx, d)]; if (!seq) continue; for (const e of seq) { const r = e && B.frames[e[0]]; if (!r || seen.has(e[0])) continue; seen.add(e[0]); FCACHE.frame = -2; FCACHE.made = 0; const E = fcTinted(im, r[0], r[1], r[2], r[3], f); if (E) pwarmFlush(E.c); } }
      return true;
    });
  }
}
function pwarmWilds(w) {
  const R = typeof regionAt === 'function' && regionAt(w.player.x); if (!R || R.zone < 0) return;
  for (const zi of [R.zone, R.zone + 1]) {
    const Z = ZONES[zi]; if (!Z) continue;
    for (const sp of (Z.mobs || []).concat(Z.mobs2 || [])) { const B = D.monsters[sp]; if (B) for (const s of B.imgs || [B.img]) pwarmImg(s); }
  }
}
function pwarmShrine(open) {
  if (typeof cabBake !== 'function') return;
  // (2026-12-03, HF5FUT: the cabinet's lights are ready-made pictures now (cabinet.js cabPic): each is decoded ahead, off the main
  // thread, instead of drawn here, 100-135 ms a light on the user's phone)
  for (const th of open ? ['dark', 'green', 'red', 'rainbow'] : ['violet', 'gold']) pwarmImg(cabPic(th));
  if (open) return;
  for (const s of [CASINO.fx.sheet, CASINO.coin.sheet, CASINO.hall, 'assets/card_back.png', 'assets/ui_crown.png']) pwarmImg(s);
  const rows = typeof casinoWallCards === 'function' && casinoWallCards();
  if (rows) for (const row of rows) for (const [sp] of row) { const B = D.monsters[sp]; if (B) for (const s of B.imgs || [B.img]) pwarmImg(s); }
}
function pwarmHole(c) {
  if (typeof buildCrest !== 'function' || !c) return;
  const rank = caveRank(c), T = holeTier(rank), H = holeTheme(rank, T), name = dreadOf(rank).name;
  pwarmAdd('crest:' + rank + '|' + T, () => { buildCrest(rank, T); return true; });
  pwarmAdd('htitle:' + name + '|' + T, () => { holeTitlePix(name, fontPx(name.length > 16 ? 18 + T : 21 + T * 1.5), H, T); return true; });
  pwarmAdd('wings', () => { if (!WING_IMG.naturalWidth) return false; WING_IMG.decode().catch(() => {}); return true; });
  const A = HOLE_PLATE_ART[HOLE_DREAD.indexOf(dreadOf(rank))]; if (A) pwarmImg(A.src);
}
function pwarmWatch() {
  const G = window.GAME, w = G && G.world, p = w && w.player;
  if (!G || G.scene !== 'world' || !p || !G.profile) return;
  if (G.menu && G.menu.type === 'gacha') { if (!G.menu.results) pwarmShrine(true); return; }
  // (2026-12-02, the user's lag report HF5FUT: on a phone each cabinet bake is one 100-135 ms job, and it ran anywhere in town, even
  // behind other menus. On touch it now waits until the hero is near the Card Hall, on the way to the summons, with no menu open)
  const nearHall = () => { const H = VILLAGE.shops.find(q => q.id === 'cards'); return !H || Math.hypot(p.x - (H.bx * T + 8 + TOWN_OX), p.y - (H.by * T + TOWN_OY)) < 220; };
  if (w.overworld && !w.interior && typeof inTown === 'function' && inTown(p.x)) { if (!(typeof TOUCH !== 'undefined' && TOUCH.on) || (!G.menu && nearHall())) pwarmShrine(false); }
  else if (w.overworld && !w.interior) pwarmWilds(w);
  pwarmSkills(p);
  if (w.caves) for (const c of w.caves) if (c.open) pwarmHole(c);
}
{ const ef = endFrameInput; endFrameInput = (...a) => { if (++PWARM.f % 45 === 0) { try { pwarmWatch(); } catch (e) {} } return ef(...a); }; }
// ---- LABEL WARM-UP (2026-12-03, lag report HF5FUT: the inventory froze 65-130 ms on its first opening on the user's phone, the hub
// 145 ms, the login page 55 ms; on this PC the inventory's first frame was 35 ms against 2 ms after, much of it its text labels, each
// drawn once and kept (core.js pixText), ~5 ms each on the phone). The labels made while a page is open are noted (without digits,
// which change: counts, prices, timers; at most PLABEL.max, the latest kept) in localStorage 'zch_labels'; at the next start they
// are made again in idle time, one per idle moment (PWARM), so a page opens with its labels ready. Through the outermost pixText,
// so the text size, the language and its font give the same labels as the page would.
const PLABEL = { key: 'zch_labels', max: 400, list: [], seen: new Set(), dirty: false, warming: false, saveT: 0 };
{
  try { const L = JSON.parse(localStorage.getItem(PLABEL.key) || '[]'); if (Array.isArray(L)) for (const a of L) if (Array.isArray(a) && a.length === 5) { const k = JSON.stringify(a); if (!PLABEL.seen.has(k)) { PLABEL.seen.add(k); PLABEL.list.push(a); } } } catch (e) {}
  const base = pixText;
  pixText = (str, px, weight, shades, outline) => {
    const n = PIX.size, P = base(str, px, weight, shades, outline);
    if (PIX.size > n && !PLABEL.warming && window.GAME && GAME.menu && typeof str === 'string' && str.length < 48 && !/\d/.test(str) && Array.isArray(shades)) plabelNote([str, px, weight, shades.slice(0, 3), outline === undefined ? null : outline]);
    return P;
  };
}
function plabelNote(a) {
  const k = JSON.stringify(a);
  if (PLABEL.seen.has(k)) return;
  PLABEL.seen.add(k); PLABEL.list.push(a);
  while (PLABEL.list.length > PLABEL.max) PLABEL.seen.delete(JSON.stringify(PLABEL.list.shift()));
  PLABEL.dirty = true;
  if (!PLABEL.saveT) PLABEL.saveT = setTimeout(() => { PLABEL.saveT = 0; if (!PLABEL.dirty) return; PLABEL.dirty = false; try { localStorage.setItem(PLABEL.key, JSON.stringify(PLABEL.list)); } catch (e) {} }, 8000);
}
// (a few seconds after the start, once the title is up: one label per idle job)
setTimeout(() => {
  PLABEL.list.slice().forEach((a, i) => pwarmAdd('lbl:' + i + ':' + a[0], () => {
    PLABEL.warming = true;
    try { pixText(a[0], a[1], a[2], a[3], a[4]); } finally { PLABEL.warming = false; }
    return true;
  }, true));
}, 4000);

;
// ==== js/perflight.js ====
'use strict';
// LIGHTER DRAWING (2026-12-25, the performance list, the user: "build everything on the list that can be done now"). Measured with
// tools/test/perf_bench.js at a phone's picture size on FAST. Nothing here is meant to change how the game looks.
//   STAMPED OVALS   the shadow and the rank ring under everyone, the radar's dots: a hand-drawn oval costs the graphics chip a lot, and a
//                   crowd needs ~90 of them a frame. Each size and colour is drawn once into one shared picture (PST), then stamped.
//                   (One copy per size and colour. A first version kept one per quarter pixel of offset too: a moving crowd remade
//                   them all the time, 5 -> 31 ms of work a frame.)
//   CALM MENUS      a full page with nobody touching it is drawn every other frame (30 a second); any tap, key, drag, pointer move or
//                   scroll draws every frame again for a while (MCALM)
// PST.on = false and MCALM.on = false go back to the old way (for on / off tests).
const PST = { on: true, c: null, g: null, size: 1024, m: new Map(), x: 0, y: 0, h: 0, n: { hit: 0, make: 0, live: 0 } };
function pstPath(x, y, rx, ry, col, lw) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (lw) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(); } else { ctx.fillStyle = col; ctx.fill(); }
}
// an oval at (x, y); lw 0 fills it, else the line's width. The caller's fade (globalAlpha) is kept.
function plOval(x, y, rx, ry, col, lw = 0) {
  const c = ctx, t = c.getTransform(), S = t.a;
  if (!PST.on || t.b || t.c || Math.abs(t.d - S) > 1e-6 || !(S > 0) || !(rx > 0 && ry > 0) || typeof col !== 'string' || col[0] === 'h' || c.globalCompositeOperation !== 'source-over' || c.filter !== 'none' || c.shadowBlur) { PST.n.live++; return pstPath(x, y, rx, ry, col, lw); }
  const RX = Math.round(rx * S * 4), RY = Math.round(ry * S * 4), LW = Math.round(lw * S * 8);
  if (!RX || !RY || RX > 1000 || RY > 1000 || LW > 100 || (lw && !LW)) { PST.n.live++; return pstPath(x, y, rx, ry, col, lw); }
  let C = PST.m.get(col); if (!C) { if (PST.m.size > 200) PST.m.clear(); C = new Map(); PST.m.set(col, C); }
  const key = (RX * 1024 + RY) * 128 + LW; let e = C.get(key);
  if (e) PST.n.hit++;
  else {
    const hw = Math.ceil(RX / 4 + LW / 16) + 2, hh = Math.ceil(RY / 4 + LW / 16) + 2, w = hw * 2 + 1, h = hh * 2 + 1;
    if (!PST.c) { PST.c = document.createElement('canvas'); PST.c.width = PST.c.height = PST.size; PST.g = PST.c.getContext('2d'); }
    if (PST.x + w + 1 > PST.size) { PST.x = 0; PST.y += PST.h; PST.h = 0; }
    if (PST.y + h + 1 > PST.size) { PST.g.clearRect(0, 0, PST.size, PST.size); PST.m.clear(); PST.m.set(col, C = new Map()); PST.x = PST.y = PST.h = 0; }
    const g = PST.g; g.beginPath(); g.ellipse(PST.x + hw + 0.5, PST.y + hh + 0.5, RX / 4, RY / 4, 0, 0, Math.PI * 2);
    if (LW) { g.strokeStyle = col; g.lineWidth = LW / 8; g.stroke(); } else { g.fillStyle = col; g.fill(); }
    e = { x: PST.x, y: PST.y, w, h, ox: hw + 0.5, oy: hh + 0.5 }; C.set(key, e); PST.n.make++;
    PST.x += w + 1; PST.h = Math.max(PST.h, h + 1);
  }
  const sm = c.imageSmoothingEnabled; if (!sm) c.imageSmoothingEnabled = true;
  const di = c.drawImage === seamlessImage ? CanvasRenderingContext2D.prototype.drawImage : c.drawImage;
  di.call(c, PST.c, e.x, e.y, e.w, e.h, x - e.ox / S, y - e.oy / S, e.w / S, e.h / S);
  if (!sm) c.imageSmoothingEnabled = false;
}
// hudbake.js hbStamp for parts drawn with the game's own helpers (they draw to ctx): ctx points at the copy while it is made
function plStamp(key, x, y, w, h, pad, draw) {
  return hbStamp(key, x, y, w, h, Math.ceil(pad * RES), g => { const c0 = ctx; ctx = g; g.imageSmoothingEnabled = false; try { draw(); } finally { ctx = c0; } });
}
const plReady = (...srcs) => srcs.every(s => { const i = img(s); return i && i.complete && i.naturalWidth; });

// ---- CALM MENUS
const MCALM = { on: true, gap: 24, wake: 700, types: new Set(['inv', 'pet', 'fusion', 'farm', 'shop', 'storage', 'kitchen', 'pantry', 'wardrobe', 'dining', 'titles', 'journal', 'journey', 'quest', 'sets', 'custom', 'craft', 'glog', 'credits', 'season', 'tower',
  'trials', 'mbook', 'market', 'mail', 'echo', 'lvcards', 'wrshop', 'soulaltar', 'rank', 'goddess', 'travel', 'netmenu', 'pause', 'trophies', 'dojoboard', 'dojoroad', 'tlboard', 'tlbook', 'zones', 'raid', 'login']), at: 0, busy: 0, m: null, sig: '', skipped: 0, owed: 0 };
// true: this frame may leave the picture as it is. dt it leaves out is owed to the next drawn frame (toasts and reveals count it)
function menuCalm(game, now, dt) {
  const M = MCALM, m = game.menu;
  if (!M.on || !m || !M.types.has(m.type) || m.anim > 0 || (game.reveals && game.reveals.length)) { M.m = null; M.at = now; return false; }
  const sig = `${mouse.x},${mouse.y},${m.scroll || 0},${m.tab},${m.cur},${m.sel && m.sel.length},${m.confirm ? 1 : 0}`;
  if (m !== M.m || sig !== M.sig || mouse.down || mouse.click || pressed.size || typed.length) { M.m = m; M.sig = sig; M.busy = now + M.wake; }
  if (now < M.busy || now - M.at >= M.gap || now < M.at) { M.at = now; return false; }
  // (the key hints a finger can tap are listed as they are drawn, touch.js TAPK: the last drawn list stays good)
  if (typeof TAPK !== 'undefined') TAPK.now = TAPK.last;
  M.skipped++; M.owed += dt; return true;
}

;
// ==== js/hudbake.js ====
'use strict';
// BAKED HUD PANELS (2026-11-27, improvement list B3). hudNine (ui.js) lays a 9-slice panel as nine drawImage calls; under a
// shadow (the spell-bar slots' drop shadow, hud.js skillSlot) every piece was blurred on its own, for 5+ slots every frame.
// Now each panel, with whatever shadow is set, is drawn once into a small canvas at the screen's real pixels, the same nine
// pieces in the same order at the same sub-pixel place (so it comes out pixel for pixel the same), and that copy is stamped
// after. It is baked again when its size, place, art or shadow changes (a slot being picked, the bar moving). Only the moving
// parts (cards, cooldowns, glows, text) are drawn fresh each frame, as before.
// Falls back to the old drawing when the panel is faded, blended, turned or scaled (a slot's pop), or the art isn't loaded.
// (This copies hudNine's 3x3 layout: if hudNine's cutting changes in ui.js, change hbDraw to match.)
const HBAKE = { map: new Map(), max: 80, made: 0, frame: -1, perFrame: 8 };
function hbDraw(g, im, x, y, w, h, k) {
  const C = 32, D = C * k, X = [x, x + D, x + w - D], Y = [y, y + D, y + h - D], W = [D, w - D * 2, D], H = [D, h - D * 2, D];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) g.drawImage(im, c * C, r * C, C, C, X[c], Y[r], W[c], H[r]);
}
{
  const base = hudNine;
  hudNine = (src, x, y, w, h, k, ...rest) => {
    const im = img(src); if (!im || !im.complete || !im.naturalWidth) return base(src, x, y, w, h, k, ...rest);
    if (ctx.globalAlpha !== 1 || ctx.globalCompositeOperation !== 'source-over' || ctx.filter !== 'none' || ctx.drawImage !== CanvasRenderingContext2D.prototype.drawImage) return base(src, x, y, w, h, k, ...rest);
    const t = ctx.getTransform(), S = t.a;
    // (NATIVE RESOLUTION, 2026-11-28: RES may be fractional, 2.575; a browser keeping the drawing scale in single precision
    // reads it back a hair off, so the scale is compared within 1e-5)
    if (t.b || t.c || S !== t.d || Math.abs(S - RES) > 1e-5 || !(w > 0 && h > 0)) return base(src, x, y, w, h, k, ...rest);
    const blur = ctx.shadowBlur || 0, ox = ctx.shadowOffsetX || 0, oy = ctx.shadowOffsetY || 0, col = ctx.shadowColor;
    const pad = Math.ceil(blur * 1.5 + Math.max(Math.abs(ox), Math.abs(oy))) + 2;
    const dx = S * x + t.e, dy = S * y + t.f, ix = Math.floor(dx), iy = Math.floor(dy), fx = dx - ix, fy = dy - iy;
    const key = src + '|' + w + 'x' + h + '|' + k + '|' + S + '|' + Math.round(fx * 64) + ',' + Math.round(fy * 64) + '|' + blur + ',' + ox + ',' + oy + ',' + col;
    const M = HBAKE.map;
    let e = M.get(key);
    if (e) { M.delete(key); M.set(key, e); }
    else {
      const fr = typeof PMEMO !== 'undefined' ? PMEMO.f : Math.floor(performance.now() / 16);
      if (HBAKE.frame !== fr) { HBAKE.frame = fr; HBAKE.made = 0; }
      if (HBAKE.made >= HBAKE.perFrame) return base(src, x, y, w, h, k, ...rest);
      HBAKE.made++;
      const c = document.createElement('canvas'); c.width = Math.ceil(w * S + fx) + pad * 2; c.height = Math.ceil(h * S + fy) + pad * 2;
      const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
      g.shadowColor = col; g.shadowBlur = blur; g.shadowOffsetX = ox; g.shadowOffsetY = oy;
      g.setTransform(S, 0, 0, S, pad + fx - S * x, pad + fy - S * y);
      try { hbDraw(g, im, x, y, w, h, k); } catch (err) { return base(src, x, y, w, h, k, ...rest); }
      e = { c, pad }; M.set(key, e);
      while (M.size > HBAKE.max) M.delete(M.keys().next().value);
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.shadowColor = 'rgba(0,0,0,0)'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(e.c, ix - e.pad, iy - e.pad);
    ctx.restore();
    return true;
  };
}
// B5 (2026-11-27): BAKED HUD BITS. The side pills, the hint keycaps, the Enter keycaps and the LAYER seal's gold and crystal made
// fresh gradients and filled 3-5 paths each, every frame. hbStamp bakes such a still part once into a small canvas at the
// screen's real pixels, with the same drawing at the same sub-pixel place (as hudNine above), and stamps that copy after.
// key: everything the part's look depends on (size, colour, state); the place on screen is added here (scale and the 1/64 px
// phase). draw(g) draws the part through g at its usual coordinates. Returns false (the caller draws it the old way) when the
// part is faded, blended, filtered, shadowed, turned or skewed, or this frame's baking budget is spent.
const HBK = { map: new Map(), max: 200, made: 0, frame: -1, perFrame: 12 };
function hbStamp(key, x, y, w, h, pad, draw) {
  if (ctx.globalAlpha !== 1 || ctx.globalCompositeOperation !== 'source-over' || ctx.filter !== 'none') return false;
  if (ctx.shadowBlur || ctx.shadowOffsetX || ctx.shadowOffsetY) return false;
  const t = ctx.getTransform(), S = t.a;
  if (t.b || t.c || S !== t.d || !(S > 0) || !(w > 0 && h > 0)) return false;
  const dx = S * x + t.e, dy = S * y + t.f, ix = Math.floor(dx), iy = Math.floor(dy), fx = dx - ix, fy = dy - iy;
  // (the line style left set by earlier drawing is part of the look: copied into the bake and the key)
  const dash = ctx.getLineDash(), ls = ctx.lineCap + ctx.lineJoin + ctx.miterLimit + (dash.length ? dash.join(',') + '@' + ctx.lineDashOffset : '');
  const k = key + '|' + w + 'x' + h + '|' + S + '|' + Math.round(fx * 64) + ',' + Math.round(fy * 64) + '|' + pad + '|' + ls;
  const M = HBK.map;
  let e = M.get(k);
  if (e) { M.delete(k); M.set(k, e); }
  else {
    const fr = typeof PMEMO !== 'undefined' ? PMEMO.f : Math.floor(performance.now() / 16);
    if (HBK.frame !== fr) { HBK.frame = fr; HBK.made = 0; }
    if (HBK.made >= HBK.perFrame) return false;
    HBK.made++;
    const c = document.createElement('canvas'); c.width = Math.ceil(w * S + fx) + pad * 2; c.height = Math.ceil(h * S + fy) + pad * 2;
    const g = c.getContext('2d');
    g.lineCap = ctx.lineCap; g.lineJoin = ctx.lineJoin; g.miterLimit = ctx.miterLimit; if (dash.length) { g.setLineDash(dash); g.lineDashOffset = ctx.lineDashOffset; }
    g.setTransform(S, 0, 0, S, pad + fx - S * x, pad + fy - S * y);
    try { draw(g); } catch (err) { return false; }
    e = { c, pad }; M.set(k, e);
    while (M.size > HBK.max) M.delete(M.keys().next().value);
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(e.c, ix - e.pad, iy - e.pad);
  ctx.restore();
  return true;
}
// ---------------------------------------------------------------- HUD LAYER (2026-11-29, phone smoothness item 2)
// The HUD's still parts (the skill slots' frames under and over the card, the key gems, the side pills, the coin / gold / souls /
// hunger chips, the name plate, the HP and MP bars under and over their light sweep and their frames and numbers, the item
// belt's plate and sockets, the clock's frame and plaque) are kept as small pictures and stamped while nothing they show
// changes; the moving parts (light sweeps, pulses, cooldown sweeps, glows) and the scaled sprites (cards, icons) are drawn
// fresh each frame, in the same order. The inherited styles a part may use without setting them (smoothing, line width,
// ends, joins) are part of its key; the colours and fonts are always set by the drawings themselves.
// hlBake(slot, key, x, y, w, h, pad, draw): slot names one HUD part (one kept picture each, so memory stays small); key holds
// every value its look depends on. On a new key draw() runs once with ctx pointed at the slot's canvas (core.js ctx is a let
// for this), at the screen's real pixels and the same sub-pixel place, so it comes out as the live drawing. Then the copy is
// stamped. The drawing styles it leaves set (fill, stroke, line, font) are put on the screen's context after, as the live
// drawing would have left them. Returns false (the caller draws live, as before) when the part is faded, blended, filtered,
// shadowed or turned, while text or the card pictures are swapped for the moment (photo.js, touchwords.js, lvslot.js), when a
// picture it uses has not loaded yet (the copy is used once, not kept), or when this frame's baking budget is spent.
// The text size, language, font, resolution and screen size are part of every key (hlEnv). HUDL.on = false draws all live.
const HUDL = { on: true, slots: new Map(), made: 0, frame: -1, perFrame: 12, ids: new WeakMap(), nid: 0, txt: null, mp: null, n: { hit: 0, bake: 0, live: 0 }, inc: false, im0: null };
function hlId(o) {
  if (o == null) return '0';
  let v = HUDL.ids.get(o); if (!v) { v = ++HUDL.nid; HUDL.ids.set(o, v); }
  return v;
}
function hlEnv() {
  const S = typeof SET !== 'undefined' ? SET : null, I = typeof I18N !== 'undefined' ? I18N : null;
  return (RES + ',' + VW + 'x' + VH + ',' + cv.width + 'x' + cv.height + ',' + FONT + ',' + (S && S.textSize) + ',' + (S && S.bright) + ',' + (I && I.lang) + ',' + hlId(I && I.dict) + ',' + hlId(pixText) + ',' + hlId(shadeOf) + ',' + hlId(typeof tr === 'function' ? tr : null));
}
function hlImg(src) {
  const i = HUDL.im0(src);
  if (i && !(i.complete && i.naturalWidth)) HUDL.inc = true;
  return i;
}
const HL_ST = ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'miterLimit', 'lineDashOffset', 'font', 'textAlign', 'textBaseline', 'imageSmoothingEnabled', 'imageSmoothingQuality', 'direction'];
function hlBake(slot, key, x, y, w, h, pad, draw) {
  const c0 = ctx, N = HUDL.n;
  if (!HUDL.on) { N.live++; return false; }
  // (text or the card pictures swapped for the moment: photo.js, touchwords.js, lvslot.js. A kept part that writes text or draws a
  // card is then drawn live; one that does neither is still stamped)
  const swT = !!HUDL.txt && text !== HUDL.txt, swM = !!HUDL.mp && monsterPreview !== HUDL.mp;
  // (HUDL.alphaOk: the caller fades the stamp itself, hud.js side pills; the copy is still made at full strength, on its own canvas)
  if ((c0.globalAlpha !== 1 && !HUDL.alphaOk) || c0.shadowBlur || c0.shadowOffsetX || c0.shadowOffsetY || c0.globalCompositeOperation !== 'source-over' || c0.filter !== 'none') { N.live++; return false; }
  const t = c0.getTransform(), S = t.a;
  if (t.b || t.c || S !== t.d || !(S > 0) || !(w > 0 && h > 0)) { N.live++; return false; }
  const dx = S * x + t.e, dy = S * y + t.f, ix = Math.floor(dx), iy = Math.floor(dy), fx = dx - ix, fy = dy - iy, P = Math.ceil(pad * S) + 1;
  // (the inherited styles a drawing may use without setting them: smoothing for its pictures, the line's width, ends and joins;
  // the colours and the font are always set by the drawings that use them)
  const k = key + '|' + hlEnv() + '|' + w + 'x' + h + '|' + S + '|' + Math.round(fx * 64) + ',' + Math.round(fy * 64) + '|' + P + '|' + (c0.imageSmoothingEnabled ? c0.imageSmoothingQuality : 'off') + ',' + c0.lineWidth + c0.lineCap + c0.lineJoin + c0.miterLimit;
  let e = HUDL.slots.get(slot);
  if (e && ((swT && e.t) || (swM && e.m))) { N.live++; return false; }
  if (e && e.k === k) N.hit++;
  else {
    const fr = typeof PMEMO !== 'undefined' ? PMEMO.f : Math.floor(performance.now() / 16);
    if (HUDL.frame !== fr) { HUDL.frame = fr; HUDL.made = 0; }
    if (HUDL.made >= HUDL.perFrame) { N.live++; return false; }
    HUDL.made++;
    if (!e) { e = { c: document.createElement('canvas'), k: null, P: 0, ch: null, dash: null }; HUDL.slots.set(slot, e); }
    const c = e.c, cw = Math.ceil(w * S + fx) + P * 2, chh = Math.ceil(h * S + fy) + P * 2;
    // (a new size sets the canvas afresh; the same size is cleared and its context put back to its first state)
    if (c.width !== cw || c.height !== chh) { c.width = cw; c.height = chh; }
    const g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none';
    g.shadowColor = 'rgba(0,0,0,0)'; g.shadowBlur = 0; g.shadowOffsetX = 0; g.shadowOffsetY = 0; g.clearRect(0, 0, cw, chh);
    // (the drawing starts from the styles the screen's context has now, as the live drawing would)
    const dash = c0.getLineDash();
    for (const s of HL_ST) g[s] = c0[s];
    g.setLineDash(dash);
    const st0 = HL_ST.map(s => g[s]);
    g.setTransform(S, 0, 0, S, P + fx - S * x, P + fy - S * y);
    e.k = null;
    let ok = false;
    g.save();
    try { ctx = g; } catch (err) { g.restore(); HUDL.on = false; N.live++; return false; }
    // (a part baked inside another one's bake: the picture check is already on, and what it finds counts for both)
    const nested = img === hlImg, inc0 = HUDL.inc; HUDL.inc = false; if (!nested) { HUDL.im0 = img; img = hlImg; }
    // (and whether it writes text or draws a card, noted while it draws)
    const t1 = text, m1 = monsterPreview; let usedT = false, usedM = false;
    text = function () { usedT = true; return t1.apply(this, arguments); };
    monsterPreview = function () { usedM = true; return m1.apply(this, arguments); };
    try { draw(); ok = true; } catch (err) { ok = false; }
    finally { ctx = c0; if (!nested) img = HUDL.im0; text = t1; monsterPreview = m1; }
    e.t = usedT; e.m = usedM;
    const inc = HUDL.inc; HUDL.inc = inc0 || inc;
    // (what the drawing left set, measured before the save above is undone: kept as the list of styles it changed, put on the
    // screen's context after every stamp. A drawing that left a transform, a fade or a shadow behind is drawn live instead:
    // the live one would have left it on the screen)
    const t2 = g.getTransform();
    if (ok && (t2.a !== S || t2.d !== S || t2.b || t2.c || Math.abs(t2.e - (P + fx - S * x)) > 1e-6 || Math.abs(t2.f - (P + fy - S * y)) > 1e-6 || g.globalAlpha !== 1 || g.globalCompositeOperation !== 'source-over' || g.filter !== 'none' || g.shadowBlur || g.shadowOffsetX || g.shadowOffsetY)) ok = false;
    if (ok) {
      const ch = []; HL_ST.forEach((s, i) => { const v = g[s]; if (v !== st0[i]) ch.push(s, v); });
      const d2 = g.getLineDash(); e.ch = ch; e.dash = d2.join(',') !== dash.join(',') ? d2 : null;
    }
    g.restore();
    if (!ok) { N.live++; return false; }
    // (a copy made with a picture still loading, or with text or a card drawn while swapped, is used this once and not kept)
    e.P = P; e.k = inc || (swT && usedT) || (swM && usedM) ? null : k; N.bake++;
  }
  // (one whole-pixel copy, 1:1: the transform is put back after, the rest of the context is untouched)
  // (LAG REPORT 5ZJ98E, 2026-12-04: the transform is put back from its six numbers; handing setTransform the DOMMatrix itself cost
  // ~3.5 us more each time, and the HUD stamps ~46 parts a frame)
  c0.setTransform(1, 0, 0, 1, 0, 0);
  c0.drawImage(e.c, ix - e.P, iy - e.P);
  c0.setTransform(t.a, t.b, t.c, t.d, t.e, t.f);
  const ch = e.ch; for (let i = 0; i < ch.length; i += 2) c0[ch[i]] = ch[i + 1];
  if (e.dash) c0.setLineDash(e.dash);
  return true;
}
// the text and the card pictures as they are at the start of the frame: a part drawn while they are swapped is drawn live
{
  const ds = drawScene;
  drawScene = (...a) => { HUDL.txt = text; HUDL.mp = monsterPreview; return ds(...a); };
}

;
//# sourceMappingURL=zch_32.js.map
