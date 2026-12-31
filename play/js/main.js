'use strict';
// Game controller: scenes, input mapping, HUD, toasts, saving, main loop.

const SOLO = { up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  atk: ['KeyJ', 'KeyF'], spell: [['KeyQ', 'Digit1'], ['KeyE', 'Digit2'], ['KeyR', 'Digit3']], fusion: [], fsel: [], dash: ['ShiftLeft', 'ShiftRight', 'KeyK'], block: ['KeyL'], layer: ['KeyV', 'Space'], labels: ['Q', 'E', 'R', '', 'Shift', 'V', 'L'] };
const PV1 = { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], atk: ['KeyF'], spell: [['KeyQ'], ['KeyE'], ['KeyR']], fusion: [], fsel: [], dash: ['ShiftLeft'], block: ['KeyH'], layer: ['KeyG', 'KeyT'], labels: ['Q', 'E', 'R', '', 'LShift', 'G', 'H'] };
const PV2 = { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], atk: ['KeyK'], spell: [['KeyI'], ['KeyO'], ['KeyP']], fusion: [], fsel: [], dash: ['ShiftRight', 'Semicolon'], block: ['Period'], layer: ['KeyL', 'Quote'], labels: ['I', 'O', 'P', '', 'RShift', 'L', '.'] };
function readPad(map) {
  return {
    mx: (isDown(...map.right) ? 1 : 0) - (isDown(...map.left) ? 1 : 0),
    my: (isDown(...map.down) ? 1 : 0) - (isDown(...map.up) ? 1 : 0),
    atk: hit(...map.atk), spell: map.spell.map(k => hit(...k)), fusion: false, fsel: false, block: isDown(...(map.block || [])), dash: hit(...map.dash), layer: hit(...map.layer), layerHeld: isDown(...map.layer),
  };
}
// A COPY OF THE SAVE ON DISK (tools/serve.py /save): the browser's storage has come back empty after app restarts, so each save
// is also sent to the local server, at most every 4 s (and once more as the page closes). Only game.save does this: a co-op guest
// replaces game.save (net.js) and the test tools stub it, so neither ever writes the real game's copy.
const DISK = { gap: 4000, last: 0, timer: null, pend: null };
// J4: worldgen.js has read its seed by now: localStorage.getItem is put back as it was (core.js SAVE_SLOT)
if (SAVE_SLOT.gi) { try { Storage.prototype.getItem = SAVE_SLOT.gi; } catch (e) {} SAVE_SLOT.gi = null; }
// D5: every hero read from a save goes through migrateProfile, so a packed save (savepack.js) is expanded there first
{ const mp = migrateProfile; migrateProfile = (pr, ...rest) => mp(typeof saveUnpack === 'function' ? saveUnpack(pr) : pr, ...rest); }
// LIST2 item 9 (2026-11-28): only backups are kept packed. A hero handed over still packed (a backup, an imported file, a cloud,
// archive or GET HERO copy) is expanded first wherever it is written in the full form: the main save (saveGame), the disk and app
// copies, exports, the online backup. A copy is expanded, never the caller's hero; a full hero is passed through untouched.
{ const sj = saveJson; saveJson = (s, pack) => {
  if (pack || !s || typeof s !== 'object' || s._zc == null || typeof saveUnpack !== 'function') return sj(s, pack);
  let f = null; try { f = saveUnpack(JSON.parse(JSON.stringify(s))); } catch (e) { f = null; }
  return sj(f && f._zc == null ? f : s, pack);
}; }
// LIST2 item 9: the text a hero restored from a backup is written back as (the full form; the packed text only when the browser
// would not take the bigger full one, so the hero is never lost)
// LIST2 item 11: when a hero was made, from the times only a new hero gets: the first-steps list's start (firstgoals.js, made
// with the hero), the first day (firstday.js) and the ranking's first day when it was seen, not guessed (rank.js born, bornEst
// false). The earliest of them counts; an older hero with none of them returns null.
const HERO_YOUNG_MS = 7 * 864e5;
function heroMadeAt(pr) {
  if (!pr || typeof pr !== 'object') return null;
  const c = [];
  if (pr.fgoals && pr.fgoals.on && pr.fgoals.at > 0) c.push(+pr.fgoals.at);
  if (pr.firstDay && pr.firstDay.at > 0) c.push(+pr.firstDay.at);
  if (pr.born > 0 && pr.bornEst === false) c.push(+pr.born);
  return c.length ? Math.min(...c) : null;
}
function heroYoung(pr) { const t = heroMadeAt(pr); return t != null && Date.now() - t < HERO_YOUNG_MS; }
function saveRestoreWrite(p, packed) {
  try { localStorage.setItem(SAVE_KEY, saveJson(p)); return true; } catch (e) {}
  try { localStorage.setItem(SAVE_KEY, packed); return true; } catch (e) { return false; }
}
// J4: the PC server keeps one disk copy per device (saves/slot_<port>.json) and takes no slot name, so the disk copy is slot 1's
// alone. In slot 2 or 3 nothing reaches it: diskSave writes nothing, and any other call to the disk copy (/save, its list and
// archive: the closing beacon in diary.js, PREVIOUS HEROES, GET HERO's archive step) answers 'not here' without being sent.
// Hero codes (/save/share), the market and the rest are untouched.
const SLOT_DISK = { on: SAVE_SLOT.now === 1, re: /^(\.\/)?save(\/list|\/archive)?([?#]|$)/ };
if (!SLOT_DISK.on) {
  try {
    const f0 = window.fetch.bind(window);
    window.fetch = (u, o) => (typeof u === 'string' && SLOT_DISK.re.test(u) ? Promise.resolve(new Response('', { status: 404 })) : f0(u, o));
  } catch (e) {}
  try {
    if (navigator.sendBeacon) { const b0 = navigator.sendBeacon.bind(navigator); navigator.sendBeacon = (u, d) => (typeof u === 'string' && SLOT_DISK.re.test(u) ? true : b0(u, d)); }
  } catch (e) {}
}
// A6: how many cards Storage at home takes from pickups (a full collection's overflow); generous, far above normal play
// (2026-11-30, a player: over 1,000 kinds of card and Storage sold past 500: now 3,000, two or three of every kind; about 37 bytes a card in the save)
const HOME_STORE_CAP = 3000;
function diskSave(pr) {
  // (J4: slot 1's alone)
  if (!SLOT_DISK.on) return;
  DISK.pend = pr; if (DISK.timer) return;
  DISK.timer = setTimeout(() => { DISK.timer = null; const p = DISK.pend; DISK.pend = null; if (!p) return; DISK.last = Date.now(); fetch('save', { method: 'POST', body: saveJson(p) }).then(r => { if (!r.ok) throw 0; DISK.okAt = Date.now(); DISK.fails = 0; }).catch(() => { DISK.fails = (DISK.fails || 0) + 1; DISK.failAt = Date.now(); }); }, Math.max(0, DISK.gap - (Date.now() - DISK.last)));
}
// (batch 2: not when GET HERO has just put another hero in place, settings.js: the waiting copy is the old hero)
addEventListener('pagehide', () => { if (DISK.pend && typeof heroMovedAway === 'function' && heroMovedAway()) DISK.pend = null; if (DISK.pend && navigator.sendBeacon) { navigator.sendBeacon('save', saveJson(DISK.pend)); DISK.pend = null; } });
// at start-up, when the browser has no save but the disk copy does, it comes back (never for a guest joining a friend's room)
// A save that can't be read (damaged, or written by a test) must never stop the game from opening: it is set aside, untouched,
// under zenonia_card_hunters_v1_bad, and the game goes on as if there were none, so the disk copy (diskRestore) can put the
// last good save back.
// (D3/F5, 2026-11-27: SAVE_BOOT.bad is set when the save could not be read, so the start-up chain can also try the IndexedDB
// backups; SAVE_BOOT.from names where a restored save came from, for the toast)
const SAVE_BOOT = { bad: false, from: null };
// D3 (2026-11-27): THE BACKUP STORE. The three rolling backups (savefile.js) moved out of localStorage, where they shared the ~5 MB
// with the main save, into IndexedDB (database zch_store, object store kv, key 'zch_backups', the same [{ at, lv, name, data }]
// list). Defined here, before savefile.js loads, so the start-up restore below can read it too. Every call resolves (never
// rejects): null / undefined / false when IndexedDB is missing or fails, and savefile.js then keeps using localStorage.
const BKDB = { name: 'zch_store', store: 'kv', open: null };
function bkOpen() {
  if (BKDB.open) return BKDB.open;
  BKDB.open = new Promise(res => {
    let done = false; const fin = v => { if (!done) { done = true; res(v); } };
    try {
      if (!window.indexedDB) { fin(null); return; }
      const rq = indexedDB.open(BKDB.name, 1);
      rq.onupgradeneeded = () => { try { if (!rq.result.objectStoreNames.contains(BKDB.store)) rq.result.createObjectStore(BKDB.store); } catch (e) {} };
      rq.onsuccess = () => { const db = rq.result; try { db.onversionchange = () => { try { db.close(); } catch (e) {} BKDB.open = null; }; } catch (e) {} fin(db); };
      rq.onerror = () => fin(null); rq.onblocked = () => fin(null);
      // (a browser that never answers, as some private modes do: treated as no IndexedDB)
      setTimeout(() => fin(null), 4000);
    } catch (e) { fin(null); }
  });
  return BKDB.open;
}
function bkGet(key) {
  return bkOpen().then(db => new Promise(res => {
    if (!db) { res(undefined); return; }
    try { const rq = db.transaction(BKDB.store, 'readonly').objectStore(BKDB.store).get(key); rq.onsuccess = () => res(rq.result); rq.onerror = () => res(undefined); } catch (e) { res(undefined); }
  }));
}
// read, change and write one key in a single transaction (two tabs can't lose each other's backup); resolves with the value
// written once the transaction has finished, or null when it failed
function bkUpdate(key, fn) {
  return bkOpen().then(db => new Promise(res => {
    if (!db) { res(null); return; }
    try {
      const tx = db.transaction(BKDB.store, 'readwrite'), st = tx.objectStore(BKDB.store); let val = null;
      const rq = st.get(key);
      rq.onsuccess = () => { try { val = fn(rq.result); st.put(val, key); } catch (e) { val = null; try { tx.abort(); } catch (e2) {} } };
      tx.oncomplete = () => res(val); tx.onerror = () => res(null); tx.onabort = () => res(null);
    } catch (e) { res(null); }
  }));
}
// F5 (2026-11-27): the Android app's Filesystem plugin, reached straight through the native bridge (appbridge.js loads too late
// for the start-up restore). null outside the app or when the APK lacks the plugin.
function appFs() {
  try {
    const C = window.Capacitor; if (!C || typeof C.isNativePlatform !== 'function' || !C.isNativePlatform() || typeof C.nativePromise !== 'function') return null;
    const H = C.PluginHeaders; if (!Array.isArray(H) || !H.some(h => h && h.name === 'Filesystem')) return null;
    return (m, o) => C.nativePromise('Filesystem', m, o || {});
  } catch (e) { return null; }
}
// F5: the app's own copy of the save (appbridge.js writes it; Directory DATA, inside the app's private storage)
// (J4: per slot; slot 1 keeps these names, slot 2 is zenonia_save_s2.json and zenonia_save_prev_s2.json)
const APP_SAVE = { file: saveSlotTag('zenonia_save') + '.json', prev: saveSlotTag('zenonia_save_prev') + '.json' };
// J4: this slot's backup list (savefile.js; slot 1 keeps 'zch_backups') and where an unreadable save is set aside
const SLOT_KEYS = { backups: saveSlotTag('zch_backups'), bad: SAVE_KEY + '_bad' };
function safeLoad() {
  try { let raw = null; try { raw = localStorage.getItem(SAVE_KEY); } catch (e0) {} const g = loadGame(); if (raw && !g) throw new Error('unreadable'); const p = migrateProfile(g); if (p && !Array.isArray(p.gear)) throw new Error('no gear'); return p; }   // (a garbled save reads as nothing: treat it as damaged so a backup can step in)
  catch (e) {
    console.warn('Save could not be read; set aside', e);
    SAVE_BOOT.bad = true;
    try { const raw = localStorage.getItem(SAVE_KEY); if (raw) { localStorage.setItem(SLOT_KEYS.bad, raw); localStorage.removeItem(SAVE_KEY); } } catch (e2) {}
    // the newest backup that reads cleanly takes its place (savefile.js keeps them in 'zch_backups')
    try { for (const B of JSON.parse(localStorage.getItem(SLOT_KEYS.backups) || '[]')) { try { const p = migrateProfile(JSON.parse(B.data)); if (p && Array.isArray(p.gear)) { saveRestoreWrite(p, B.data); console.warn('Save restored from a backup'); SAVE_BOOT.from = 'backup'; return p; } } catch (e3) {} } } catch (e4) {}
    return null;
  }
}
function diskRestore() {
  if (game.saved || !SLOT_DISK.on || /[?&]join=/.test(location.search)) return Promise.resolve();
  return fetch('save').then(r => (r.ok ? r.json() : null)).then(p => {
    if (!p || !p.lv || !Array.isArray(p.gear)) return;
    let m; try { m = migrateProfile(p); } catch (e) { return; }   // (a damaged disk copy is left alone too)
    saveGame(p); game.saved = m; game.diskRestored = true;
  }).catch(() => {});
}
// D3: a save that could not be read, with no backup left in localStorage (they moved to IndexedDB): the newest IndexedDB backup
// that reads cleanly takes its place, exactly as safeLoad does with the localStorage ones (before the disk copy is asked)
function idbBackupRestore() {
  if (game.saved || !SAVE_BOOT.bad) return Promise.resolve();
  return bkGet(SLOT_KEYS.backups).then(L => {
    if (game.saved || !Array.isArray(L)) return;
    for (const B of L) {
      let p; try { p = migrateProfile(JSON.parse(B.data)); } catch (e) { p = null; }
      if (!p || !Array.isArray(p.gear)) continue;
      saveRestoreWrite(p, B.data);
      console.warn('Save restored from a backup'); game.saved = p; SAVE_BOOT.from = 'backup'; return;
    }
  }).catch(() => {});
}
// F5: in the Android app, when the browser storage has no save (and neither backup nor disk copy brought one back), the app's own
// copy does, the same way the disk copy does (saveGame, then CONTINUE). Never for a guest joining a friend's room.
function appFileRestore() {
  const fs = appFs();
  if (!fs || game.saved || /[?&]join=/.test(location.search)) return Promise.resolve();
  const read = path => fs('readFile', { path, directory: 'DATA', encoding: 'utf8' }).then(r => {
    let p; try { p = JSON.parse(r && r.data); } catch (e) { return null; }
    if (!p || !p.lv || !Array.isArray(p.gear)) return null;
    try { return { p, m: migrateProfile(JSON.parse(r.data)) }; } catch (e) { return null; }
  }).catch(() => null);
  return read(APP_SAVE.file).then(x => x || read(APP_SAVE.prev)).then(x => {
    if (!x || game.saved || !x.m) return;
    saveGame(x.p); game.saved = x.m; game.diskRestored = true; SAVE_BOOT.from = 'app';
  }).catch(() => {});
}
const NO_INPUT = { mx: 0, my: 0, atk: false, spell: [false, false, false], fusion: false };

const game = {
  profile: null, saved: safeLoad(), reveals: [], scene: 'title', world: null, menu: { type: 'title', cur: 0 }, toasts: [],
  // D1: the browser copy goes through saveQueue (core.js: at most about once a second, at once when the page hides or closes)
  save() { if (this.profile) { if (this.profile.shopBought && this.profile.shopBought.length > 40) this.profile.shopBought = this.profile.shopBought.slice(-24); saveQueue(this.profile); this.saved = this.profile; diskSave(this.profile); } },
  toast(str, col = '#fff') { this.toasts.push({ str, col, t: 0 }); if (this.toasts.length > 5) this.toasts.shift(); if (col !== '#ff8a8a' || /black hole/i.test(str)) logAdd(this, str, col); },   // (the log keeps what happened, not 'you can't do that')
  openMenu(m) { this.menu = m; },
  closeMenu() { this.menu = null; this.refreshPlayer(); },
  openDialog(name, line, role) { this.menu = dialogMenu(name, line, role); },
  refreshPlayer() {
    const w = this.world;
    if (!w || !w.player || !this.profile || this.scene === 'arena') return;
    const old = w.player, fresh = makePlayerActor(this.profile, 0, old.x, old.y);
    // keep the fight state — incl. the Layer skill (transcendence, cooldown, exhaustion) so opening the inventory
    // never cancels or resets it
    keepFightState(old, fresh);   // mid-dash, mid-cast or stunned: carry on exactly where it was
    for (const b of fresh.sup || []) fresh.passives[b.k] = (fresh.passives[b.k] || 0) + b.v;   // (support cards' buffs too)
    if (fresh.kiSurge) kiSurgeStat(fresh, 2);   // (its stats were rebuilt from scratch)
    fresh.hp = Math.max(1, Math.round(fresh.maxHp * old.hp / old.maxHp));
    fresh.mp = Math.min(fresh.maxMp, old.mp);
    w.actors[w.actors.indexOf(old)] = fresh; w.player = fresh;
    // familiars follow the deck: replace them with the current picks
    w.actors = w.actors.filter(a => !(a.ally && a.owner === old && !a.pet));
    w.respawns = w.respawns.filter(r => r.owner !== old || r.pet);
    for (const a of w.actors) if (a.pet && a.owner === old) a.owner = fresh;   // the dog stays (same HP, same place)
    for (const r of w.respawns) if (r.pet && r.owner === old) r.owner = fresh;
    spawnFamiliars(w, fresh);
    if (!w.respawns.some(r => r.pet)) spawnDog(w, fresh);
    if (typeof petRefresh === 'function') petRefresh(this);   // (the partners' share of your strength: pet.js)
  },
  // The whole game world is one overworld; `from` only picks where in town you appear.
  goTown(from) {
    this.outside = null; this.titleW = null; this.hubOW = null;
    grantCoins(this);
    const spawn = from === 'home' ? { x: HOME_DOOR.x, y: HOME_DOOR.y + 18, dir: 2 } : { x: VILLAGE.spawn[0] * T + 8, y: VILLAGE.spawn[1] * T + 8, dir: 2 };
    this.world = makeOverworld(this, spawn); this.scene = 'world';
    if (from === 'start') this.toast('Welcome to Hearthvale! Your home is in the south-east · the road west leads into the Wilds', '#ffe9a8');
  },
  // the PvP hub is the main screen; everything else comes and goes from it
  goHub() {
    // (2026-12-01, the user: going to the hub and back to adventure "should remember players last position": out in the world, or
    // just inside a house or shop (then its door), the spot is kept in pr.lastPos and ADVENTURE puts you back there)
    try {
      // (2026-12-22: not from the title: CONTINUE comes through here, and the title's background town is no place you left off,
      // so the next ADVENTURE put you outdoors by the town square in place of at home. The saved spot stays as it was.)
      if (this.scene !== 'title') spotKeep(this);   // (lastspot.js; a cave or a dungeon: its way in)
    } catch (e) {}
    // (2026-12-27, lag report JEAW4Y: the outdoor world you leave is kept, for the way back in without building it again: travelfast.js tfWorld)
    this.hubOW = this.net && this.net.role === 'guest' ? null : [this.world, this.outside].find(w => w && w.overworld && !w.interior && !w.title) || null;
    this.titleW = owForTitle(this);   // (kept for SAVE & EXIT from the hub: backToTitle)
    this.outside = null; this.arena = null; this.world = null;
    grantCoins(this);
    this.scene = 'hub'; this.menu = hubMenu();
    this.save();
  },
  // LIST2 item 11 (2026-11-28): CONTINUE on the title. A hero made less than 7 days ago goes straight into the world, the way
  // ADVENTURE goes from the hub; every other hero (and one whose start is not known) opens the hub as before.
  goContinue() {
    // (2026-11-28, the user: "main menu then hub": CONTINUE opens the hub for every hero; LIST2 item 11 sent a hero under a week
    // old straight into the world)
    this.goHub();
  },
  // Adventure always begins in Hearthvale: the road west out of town leads into the Wilds (no jumping ahead to a zone)
  // an adventure starts inside your home in Hearthvale; out the door, the road west leads into the Wilds
  goAdventure() {
    const L = spotLast(this.profile);
    if (L && !this.net && isFinite(L.x) && isFinite(L.y)) {   // back where you left off (goHub)
      this.goTown('home', { keep: true });
      const w = this.world, p = w && w.player;
      if (p) {
        const at = typeof findOpen === 'function' ? findOpen(w, L.x, L.y) : L; p.x = at.x; p.y = at.y; p.vx = p.vy = 0; p.dir = 2;
        for (const a of w.actors) if (a.ally && a.owner === p) { a.x = p.x + rand(-18, 18); a.y = p.y + rand(6, 14); a.vx = a.vy = 0; }
        if (typeof regionIndexAt === 'function') { w.region = regionIndexAt(p.x); if (typeof regionName === 'function') w.name = regionName(w.region); }
        if (w.cam) { w.cam.x = p.x - VW / 2 / (w.zoom || ZOOM); w.cam.y = p.y - VH / 2 / (w.zoom || ZOOM); }
        this.toast(w.name ? `Back where you left off · ${w.name}` : 'Back where you left off', '#ffe9a8');
        return;
      }
    }
    this.goTown('home', { keep: true }); enterHome(this, typeof homePointDoor === 'function' ? homePointDoor(this.profile) : null);   // (your home point: towns.js)
    this.toast(typeof homePointOf === 'function' && homePointOf(this.profile) != null ? `Home sweet home in ${homePlace(this.profile)}` : 'Home sweet home — step outside and take the road west into the Wilds', '#ffe9a8');
  },
  backToTitle() {
    // D1: leaving to the title writes the queued save now
    try { saveFlush(); } catch (e) {}
    this.profile = this.saved || newProfile(0);
    // (LAG REPORT 4UX4EW, 2026-12-26: a TECNO phone froze 3.2 s here, building a whole new world just for the title's backdrop. The
    // overworld you were in is used again; only leaving from a place without one, such as the coliseum, still builds it)
    this.world = owForTitle(this) || makeOverworld(this, { x: ALTAR.x, y: ALTAR.y + 40 }); this.world.player.alpha = 0; this.titleW = null; this.hubOW = null; this.outside = null;
    this.scene = 'title'; this.profile = null; this.arena = null; this.menu = { type: 'title', cur: this.saved ? 1 : 0 };   // (CONTINUE picked when there is a save)
  },
  goTraining() {   // the training dummy in the coliseum (training.js)
    this.arena = { training: true, cpu: false, wins: [0, 0], round: 1, state: 'fight', banner: { str: 'TRAINING', t: 1100, t0: 1100 } };
    this.world = makeTrainingArena(this); this.scene = 'arena';
  },
  goArena(p2, cpu) {
    this.arena = { p2, cpu, wins: [0, 0], round: 1, state: 'fight', banner: { str: 'Round 1', t: 1300 } };
    this.world = makeArena(this, this.profile, p2, cpu); this.scene = 'arena';
  },
  gainExp(n) {
    const pr = this.profile;
    const meal = this.world && this.world.player && this.world.player.meal;
    if (meal && meal.exp) n = Math.round(n * meal.exp);
    partnerExp(this, n);
    if (pr.lv >= lvCap(pr)) return;
    pr.exp += n;
    let ups = 0;
    while (pr.lv < lvCap(pr) && pr.exp >= expNeed(pr.lv)) { pr.exp -= expNeed(pr.lv); pr.lv++; ups++; }
    ascLevels(this, ups);
    if (ups) {
      this.refreshPlayer();
      const p = this.world && this.world.player;
      if (p) {
        p.hp = p.maxHp; p.mp = p.maxMp; p.invuln = Math.max(p.invuln || 0, 1500);
        const w = this.world;
        for (let k = 0; k < 3; k++) w.rings.push({ x: p.x, y: p.y, r: 36 + k * 22, t: -k * 120, col: k ? '#fff0b0' : '#ffd23f' });
        // the shockwave: everything close is thrown back and stunned for a moment
        for (const m of w.actors) if (m.kind === 'monster' && !m.ally && !m.dead) {
          const dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy); if (d > 90 || d < 1) continue;
          m.vx = dx / d * 240; m.vy = dy / d * 240; m.stun = Math.max(m.stun || 0, 600); if (m.state !== 'air') { m.state = 'hurt'; setAnim(m, 'hurt', true); }
        }
        w.flash = { t: 0, dur: 500, col: '#fff6c8' }; w.shake = Math.max(w.shake || 0, 4);
        if (typeof SFX !== 'undefined') { SFX.smite(); setTimeout(() => SFX.cast(), 160); }
      }
      if (pr.lv >= RESET_LV && typeof tipEvent === 'function') tipEvent(this, 'reset');   // stat reset unlocked
      logAdd(this, `LEVEL UP! You reached Lv ${pr.lv}`, '#ffd23f');
      this.levelFx = { t: 0, lv: pr.lv, ups, gains: { hp: LV_GROWTH.hp * ups, mp: LV_GROWTH.mp * ups, atk: Math.round(LV_GROWTH.atk * ups), pts: POINTS_PER_LV * ups } };
    }
    this.save();
  },
  pickup(d) {
    const pr = this.profile;
    if (typeof SFX !== 'undefined') SFX.pickup();
    if (d.kind === 'card') {
      if (pr.cards.length >= CARD_BAG_MAX && !d.force) {   // a full collection never loses a card: it waits in Storage at home (d.force: one-of-a-kind rewards)
        pr.storage = pr.storage || { cards: [], gear: [] }; pr.storage.cards = pr.storage.cards || [];
        // A6: Storage holds up to HOME_STORE_CAP cards (cards already there are never removed); past that a found card is sold for its gold
        if (pr.storage.cards.length >= HOME_STORE_CAP) { const g = typeof sellCard === 'function' ? sellCard(d.item) : 0; pr.gold = (pr.gold || 0) + g; this.toast(`Storage at home is full (${HOME_STORE_CAP} cards): ${cardName(d.item)} was sold for ${g} G`, '#ffd27a'); return; }
        pr.storage.cards.push(d.item); this.toast(`Collection full: ${cardName(d.item)} sent to Storage at home`, '#ffd27a'); return;
      }
      pr.cards.push(d.item); logAdd(this, `New card: ${cardName(d.item)} (rank ${RANKS[d.item.tier]})`, rankColor(d.item.tier));
      questEvent(this, 'card');
      if (pr.deck.length < deckMax(pr)) pr.deck.push(d.item.uid);
      // an empty Q/E/R slot takes the new card straight away
      pr.spells = pr.spells || [];
      const free = [0, 1, 2].find(i => !pr.spells[i] || !pr.cards.some(c => c.uid === pr.spells[i]));
      if (free !== undefined && !d.item.fusion && equipSpell(this, d.item.uid, free)) { this.refreshPlayer(); this.toast(`${cardName(d.item)} equipped to ${'QER'[free]}`, '#8fffd0'); }
      this.reveals.push({ card: d.item, t: 0 });   // card flips from its back to its face
      if (this.reveals.length > 3) this.reveals.shift();
    } else if (d.kind === 'relic') {
      pr.relics = pr.relics || []; pr.relics.push(d.item);
      this.toast(`RELIC! ${d.item.name} — ${relicLine(d.item)}. Set it on a pedestal at home`, '#ffd23f'); logIcon(this, d.item.icon);
    } else if (d.kind === 'item') {
      addItem(pr, d.item.id, d.item.n || 1); this.toast(`Found ${ITEMS[d.item.id].name}`, '#e8d8a8'); logIcon(this, itemIcon(d.item.id));
    } else if (d.kind === 'goods') {
      pr.goods = pr.goods || {};
      pr.goods[d.item.idx] = (pr.goods[d.item.idx] || 0) + 1;
      this.toast(`Found ${d.item.name}`, '#e8d8a8'); logIcon(this, d.item.icon);
      tipEvent(this, 'goods');
    } else {
      if (pr.gear.length >= 80) { this.toast('Gear storage full (80)', '#ff8a8a'); return; }
      pr.gear.push(d.item);
      this.toast(`Gear! [${RANKS[d.item.tier]}] ${d.item.name}`, rankColor(d.item.tier)); logIcon(this, d.item.icon);      // auto-equip upgrades
      const upgraded = equipBest(pr);
      if (upgraded.includes(d.item)) { this.toast(`Equipped ${d.item.name} (upgrade)`, '#8fffd0'); this.refreshPlayer(); }
    }
    this.save();
  },
};
if (game.saved) game.menu.cur = 1;   // with a save, the title starts on CONTINUE: Enter carries on, it never starts a new hero by accident

// ---------------------------------------------------------------- scene updates
// keys pressed during a freeze frame count on the first frame after it
function flushPressBuf(w) {
  if (!w.pressBuf || w.hitStop > 0) return;
  for (const k of w.pressBuf) pressed.add(k);
  w.pressBuf = null;
}
function updateWorldScene(dt) {
  const w = game.world, p = w.player;
  flushPressBuf(w);
  if (game.net) { netRollKeys(game); netChatKeys(game); netEmoteKeys(game); if (isDown('Enter') && netNearDowned(game, w)) pressed.delete('Enter'); }   // online co-op: the quick-chat wheel, and Enter beside a fallen friend revives instead of talking (netparty.js)
  const safe = w.interior ? !w.dojoRoom : !w.cave && !w.rift && inTown(p.x);   // town and houses are peaceful: talk instead of attacking (the Dojo is for fighting; indoors, map coordinates mean nothing to inTown)
  const calm = safe && !w.rockCave && !w.rcRuins && !w.rcFight;   // a rock cave is entered like a house (its doors and Enter work as indoors), but it has monsters: you fight there
  if (w.dojoRoom && !w.dojo && hit('Enter') && townInteract(game, w)) return;   // the Dojo Master waits: Enter talks (and starts the match)
  if (hit('Tab', 'KeyI')) { game.openMenu(inventoryMenu(game)); return; }
  if (hit('KeyT') && game.net && netTradeKey(game, w)) return;   // trade with a friend beside you (online co-op: nettrade.js)
  if (hit('Escape') || clicked(MENU_CORNER.x, MENU_CORNER.y, MENU_CORNER.w, MENU_CORNER.h)) { game.openMenu(pauseMenu()); return; }   // pause: resume / main menu / exit
  if (hit('KeyM')) { game.openMenu(journeyMenu()); return; }
  if (storyTrackerH(game) && clicked(VW - 220, 14, 216, storyTrackerH(game) + 4)) { game.openMenu(journalMenu(game)); return; }   // THE STORY JOURNAL (storybeats.js)
  if (hit('KeyB')) { game.openMenu(diningMenu()); return; }   // MEAL TIME: the eating screen
  if (hit('KeyY')) { game.openMenu(titlesMenu()); return; }   // TITLES
  if (hit('KeyP') || clicked(SEASON.pill.x, SEASON.pill.y, SEASON.pill.w, SEASON.pill.h)) { game.openMenu(seasonMenu()); return; }   // THE SEASON
  if (hit('KeyX') || clicked(GLOG.pill.x, GLOG.pill.y, GLOG.pill.w, GLOG.pill.h)) { game.openMenu(logMenu()); return; }   // THE LOG
  if (hit('KeyZ') || clicked(CRAFT.pill.x, CRAFT.pill.y, CRAFT.pill.w, CRAFT.pill.h)) { game.openMenu(craftMenu()); return; }   // THE WORKSHOP
  if (hit('KeyO') || clicked(SETS.pill.x, SETS.pill.y, SETS.pill.w, SETS.pill.h)) { game.openMenu(setsMenu()); return; }   // CARD SETS
  if ((hit('KeyU') || clicked(TOWER.pill.x, TOWER.pill.y, TOWER.pill.w, TOWER.pill.h)) && !w.cave && !w.rift && w.overworld && !w.interior) { game.openMenu(towerMenu()); return; }   // THE ABYSS TOWER
  if (isDev(game.profile) && (hit('Backquote') || clicked(DEV_BTN.x, DEV_BTN.y, DEV_BTN.w, DEV_BTN.h))) { game.openMenu(devMenu()); return; }   // OmegaKingX's developer panel
  devTick(game, w);
  titlesTick(game, dt);
  if (hit(HERO_P.key) && !(partnerOf(game.profile) || {}).dead) { game.openMenu(partnerMenu()); return; }   // the Hero Partner (heropartner.js)
  if (hit('KeyN')) { if (petsOf(game.profile).length) { game.openMenu(petMenu()); return; } game.toast('No partner yet — adopt a dog with Loyal Hound at the Farm Board', '#c9c1a8'); }
  tipsTick(game, dt);
  hungerTick(game, w, dt);
  autoEatTick(game, w, dt);   // the Auto Feast farm skill
  petTick(game, w, dt);       // the dog's hunger
  dayTick(game, w, dt); restTick(game, dt); partnerBondTick(w, dt);
  if (hit('KeyH') && !w.cave && !w.rift && !leadingBlocks(game)) { game.goHub(); return; }
  if (!calm) beltInput(game);   // the item belt: 5–8, P, or a click
  if (hit('Enter') && !w.interior && vehParkedInteract(game, w)) return;   // get in the parked car (vehicles.js)
  if (safe && !w.interior && hit('Enter') && saleDoorEnter(game, w)) return;   // a house for sale (houses.js)
  if (typeof dimTick === 'function' && dimTick(game, w, safe, calm)) return;   // the Dimensional Farm's cards, by click or Enter (dimfarm.js)
  if (safe && !p.duelLive && (calm ? hit('Enter', 'KeyJ', 'KeyF', 'Space') : hit('Enter')) && (homeInteract(game, w) || townInteract(game, w))) return;   // (in a duel J swings)
  if (!safe && hit('Enter') && !w.interior && (wellInteract(game, w) || wellLuck(game, w))) return;   // a Windmill Hill well (wellquest.js)
  if (!safe && hit('Enter') && typeof tpInteract === 'function' && tpInteract(game, w)) return;   // a travel point or a goddess (travelpoints.js)
  if (!safe && hit('Enter') && storyNpcInteract(game, w)) return;   // someone a chapter sent you to find (storybeats.js)
  if (!safe && hit('Enter') && wandererInteract(game, w)) return;   // a traveller in the Wilds
  if (hit('Enter') && w.overworld && !w.interior && nodeGather(game, w)) return;   // a herb patch or ore vein (nodes.js)
  if (hit('Enter') && w.overworld && !w.interior && animalLead(game, w)) return;   // a wild animal to lead (animals.js)
  const inp = readPad(coopOn(game) ? coop1Map() : SOLO);   // (in co-op the arrows belong to Player 2: coop.js)
  chiTick(game, w, dt);   // the Ki gauge (chi.js)
  const mine = calm && !p.duelLive ? { ...inp, atk: false, spell: [false, false, false], fusion: false, layer: false, block: false } : inp;
  if (calm) p.layerReq = false;
  const drive = vehicleInput(game, w, mine);   // the 9 key, parking in town, no fighting at the wheel (vehicles.js)
  const p2in = coopInput(game, w, safe, dt);   // Player 2 (coop.js)
  const netIn = game.net && game.net.role === 'host' ? netGuestInputs(game, w, safe, dt) : null;   // online friends (net.js)
  // (your shadow, the last boss, plays as the arena's computer player: shadowself.js)
  stepWorld(w, dt, a => a === p ? drive : a.netGid ? ((netIn && netIn[a.netGid]) || NO_INPUT) : a.coop2 ? (p2in || NO_INPUT) : a.shadowSelf && !a.dead && !p.dead ? cpuInput(w, a, p, dt) : NO_INPUT);
  if (p.x === p.x && p.y === p.y) p.lastGoodPos = { x: p.x, y: p.y };   // SAFETY NET: a hero whose position turned NaN (a bad push or teleport) would break the camera,
  else { const g = p.lastGoodPos || { x: HOME_DOOR.x + TOWN_OX, y: HOME_DOOR.y + TOWN_OY + 18 }; p.x = g.x; p.y = g.y; p.vx = p.vy = 0; if (!updateWorldScene.nanWarned) { updateWorldScene.nanWarned = true; console.warn('hero position was NaN: put back', g); } }   // and with it culling: the whole world drawn every frame
  vehicleAfter(game, w, dt); vehShieldTick(game, w, dt);   // a crash at full speed, the car's shield (vehicles.js)
  if (w.interior) { dojoTick(game, w, dt); updateInterior(game, w, dt, inp); return; }
  if (w.cave) { updateCave(game, w, dt); return; }
  if (w.rift) { updateRift(game, w, dt); return; }
  updateOverworld(game, w, dt);
  if (game.world === w && evilGateTick(game, w, dt)) return;   // the dark teleporter (evilgate.js)
  if (game.world === w) updateRandomChests(game, w, dt);
  if (game.world === w && updateCaves(game, w, dt)) return;
  if (game.world === w) { bgmTick(w); updateZoneEvents(game, w, dt); updateWanderers(game, w, dt); grandpaTick(game, w, dt); storyTick(game, w); dailyTick(game, w); trialTick(game, w); landmarkTick(game, w); sqTick(game, w); grandpaFade(game, w, dt); rentTick(game, w, dt); landlordFade(w, dt); safeTick(game, w, dt); sideTick(game, w, dt); }   // events, travellers, Grandpa, the rent
  if (game.world === w && w.overworld && !w.interior && zoneDoorTick(game, w, dt, inp)) return;   // the giant trees and the camps (tentfolk.js)
  if (safe && checkDoors(game, w, dt, inp)) return;
  if (p.x > w.bounds.x1 - 16) { p.x = w.bounds.x1 - 24; game.openMenu(arenaMenu()); }
}
function updateArenaScene(dt) {
  const w = game.world, A = game.arena;
  flushPressBuf(w);
  if (A.banner) {
    A.banner.t -= dt;
    if (A.banner.t <= 0) A.banner = A.banner.str.startsWith('Round') ? { str: 'FIGHT!', t: 650, t0: 650 } : null;   // ROUND n ... FIGHT!
  }
  if (A.ranked && !w.rankPrimed) { w.rankPrimed = true; for (const a of w.actors) if (a.cds && a.spells) { for (let i = 0; i < 3; i++) if (a.spells[i]) a.cds[i] = a.spells[i].cd; if (a.kind === 'player') a.layerCd = a.layerCdMax = layerCdOf(a) * RANKED_RULES.layerCd; } }   // ranked: every round opens with the spells and the Layer on cooldown (RANKED_RULES)
  if (A.state === 'match') {
    if (A.ranked) { if (!A.resolved) finishRanked(game, A.wins[0] === 2); stepWorld(w, dt, () => NO_INPUT); return; }
    if (hit('Enter')) game.goArena(A.p2, A.cpu);
    if (hit('Escape')) game.goHub();
    stepWorld(w, dt, () => NO_INPUT);
    return;
  }
  if (hit('Escape')) { if (A.ranked) { A.wins = [0, 2]; A.state = 'match'; } else game.goHub(); return; }   // leaving a ranked match = forfeit
  const frozen = A.banner && A.state === 'fight' && A.banner.str.startsWith('Round');
  stepWorld(w, dt, a => {
    if (frozen || A.state !== 'fight') return NO_INPUT;
    if (a === w.player) return readPad(PV1);
    if (A.training) return NO_INPUT;
    return A.cpu ? cpuInput(w, a, omrFoe(game, w, a), dt) : readPad(PV2);   // (omegaranked.js: the rival may turn on OmegaKingX)
  });
  if (A.training) { trainingTick(w, dt); if (w.player.dead || w.player.hp <= 0) { w.player.hp = w.player.maxHp; w.player.dead = false; } return; }   // (no rounds: the dummy never falls)
  if (A.state === 'fight') {
    const loser = omrLoser(game, w, A, dt);   // (omegaranked.js: with OmegaKingX in the match, a round is won only when he is down too)
    if (loser) {
      const winner = loser === w.player ? w.p2 : w.player, pose = omrPose(game, w, winner);
      A.wins[winner.pvp]++;
      pose.state = 'win'; pose.dir = 2; setAnim(pose, 'win', true);
      A.state = 'roundEnd'; A.timer = 2600;
      // K.O.: slow motion, a white flash and a heavy camera kick
      w.slowmo = 900; w.flash = { t: 0, dur: 320, col: '#ffffff' }; w.shake = Math.max(w.shake, 7);
      if (typeof SFX !== 'undefined') SFX.kill();
      A.banner = { str: 'K.O.!', sub: pose !== winner ? `${OMG.short} takes you down · the round is lost` : `${arenaName(winner.pvp)} wins the round`, t: 2400, t0: 2400 };
    }
  } else if (A.state === 'roundEnd') {
    A.timer -= dt;
    if (A.timer <= 0) {
      if (A.wins[0] === 2 || A.wins[1] === 2) { A.state = 'match'; }
      else {
        A.round++;
        game.world = makeArena(game, game.profile, A.p2, A.cpu);
        A.state = 'fight'; A.banner = { str: 'Round ' + A.round, sub: A.srNote || '', t: A.srNote ? 2400 : 1300, t0: A.srNote ? 2400 : 1300 };   // (srNote: the rival changed its cards, smartrival.js)
      }
    }
  }
}
// who is fighting: your hero's name, the ranked rival's name, or CPU / P2
function arenaName(side) {
  const A = game.arena, pr = game.profile;
  if (side === 0) return (pr && pr.look && pr.look.name) || 'P1';
  return A && A.ranked ? A.ranked.name : A && A.cpu ? 'CPU' : 'P2';
}
function stepWorld(w, dt, inputFor) {
  if (w.hitStop > 0) {   // frozen for impact — but remember every key pressed meanwhile (replayed when it ends)
    w.hitStop -= dt / HIT_STOP;
    if (pressed.size) w.pressBuf = new Set([...(w.pressBuf || []), ...pressed]);
    for (const a of w.actors) if (a.kind === 'player' && !a.dead) { const i = inputFor(a); if (i && i.dash) a.dashBuf = 200; }
    return;
  }
  if (w.slowmo > 0) { w.slowmo -= dt; dt *= 0.4; }
  const P = w.player;
  NPC_FAR.n++;
  let heroes = null;
  for (let ai = 0; ai < w.actors.length; ai++) {
    const a = w.actors[ai];
    // monsters far off-screen sleep until the hero comes near (keeps the big world fast)
    if (a.kind === 'monster' && !a.ally && P && Math.abs(a.x - P.x) > 520 && a.state === 'free') continue;
    // PHONE FRAME WORK (2026-11-28, item 3a): townsfolk more than NPC_FAR (1.5 screens) from every hero (you, a co-op partner, an
    // online friend) take their turn every NPC_FAR.every-th frame with the time gone by since (so they walk and animate as far in
    // the same time); near anyone they are updated every frame again, with any time still owed. Out in the Wilds ~100 of the
    // ~127 actors updated each frame were the towns' folk far behind. (The host sends friends only what is near them: net.js.)
    let d = dt;
    if (a.kind === 'npc' && P) {
      if (!heroes) heroes = w.actors.filter(h => h.kind === 'player' && !h.remove);
      let far = true;
      for (const h of heroes) if (Math.abs(a.x - h.x) <= NPC_FAR.x && Math.abs(a.y - h.y) <= NPC_FAR.y) { far = false; break; }
      if (far) { a.farDt = (a.farDt || 0) + dt; if ((NPC_FAR.n + ai) % NPC_FAR.every) continue; d = a.farDt; a.farDt = 0; }
      else if (a.farDt) { d = dt + a.farDt; a.farDt = 0; }
    }
    // OFF-SCREEN MONSTERS (2026-12-06, the user's lag report HCJRVW: ~60 monsters awake round the hero in the Wilds, their
    // thinking a big part of the phone's 18 ms frames). A monster outside the view of every hero (your camera, and the view round
    // any other hero: a co-op partner) takes its turn every other frame with the time gone by since, so it walks and attacks as
    // far in the same time; on screen it is updated every frame again, with any time still owed. Bosses and a monster being
    // swallowed by a black hole always run every frame.
    else if (a.kind === 'monster' && !a.ally && !a.boss && !a.sucked && P && !a.dead) {
      if (!heroes) heroes = w.actors.filter(h => h.kind === 'player' && !h.remove);
      if (monOffScreen(w, a, heroes)) { a.offDt = (a.offDt || 0) + dt; if ((NPC_FAR.n + ai) % MON_OFF.every) continue; d = a.offDt; a.offDt = 0; }
      else if (a.offDt) { d = dt + a.offDt; a.offDt = 0; }
    }
    if (a.state !== 'win') updateActor(w, a, d, inputFor(a)); else a.t += d;
  }
  updateEntities(w, dt);
}
const NPC_FAR = { x: WVW * 1.5, y: WVH * 1.5, every: 4, n: 0 };
const MON_OFF = { every: 2, m: 40 };
// hudLayer: draw() runs with ctx pointed at the HUD's own full-size canvas (same drawing scale), at most HUD_LAYER.ms apart, or at
// once when sig changes, the canvas size changes, or there is input this frame (a tap, a click, a held button, a key, typing:
// some HUD parts read the click while they draw). The kept picture is put over the screen every frame. HUD_LAYER.on = false
// draws the HUD straight onto the screen every frame, as before.
const HUD_LAYER = { on: true, ms: 50, c: null, g: null, at: -1e9, sig: '', redraws: 0, frames: 0 };
const HUD_LAYER_B = { c: null, g: null, at: -1e9, sig: '', redraws: 0, frames: 0 };   // (the rifts' second half: the trackers)
// HUD TILES (LAG REPORT XFVKAU, 2026-12-07, then BUILD IT): the HUD's kept picture was put over the whole screen every frame, and
// cleared whole at each redraw, though most of it is empty (the panels sit round the edges). While the HUD draws into it, every
// drawing call on its canvas marks the screen tiles (HUD_TILE.sz device px) its box covers: rectangles, pictures, text, paths
// (each point as it is added, through the transform of that moment), padded for line widths, shadows and filters. A call whose
// reach can't be known (a Path2D, a filter-free composite that changes pixels outside the shape) marks the whole screen. Only the
// marked tiles, joined into rectangles, are put down each frame and cleared at the next redraw. Too many rectangles, or most of
// the screen, and the picture is put down whole, as before. HUD_TILE.on = false: always whole. HUD_TILE.check(L) (tests): the
// count of drawn pixels outside the marked tiles (0 = nothing lost).
const HUD_TILE = { on: true, sz: 32, full: 0.6, maxRects: 40, fulls: 0, parts: 0,
  ops: new Set(['copy', 'source-in', 'source-out', 'destination-in', 'destination-atop']), fontPx: new Map() };
function hudTrack(L, W, H) {
  const S = HUD_TILE.sz, cols = Math.ceil(W / S), rows = Math.ceil(H / S);
  let k = L.tk;
  if (!k || k.cols !== cols || k.rows !== rows || k.W !== W || k.H !== H) {
    k = L.tk = { cols, rows, W, H, m: new Uint8Array(cols * rows), all: true, mt: null, on: false, hasP: false, p0x: 0, p0y: 0, p1x: 0, p1y: 0, rects: null };
    hudTrackHook(L);
  }
  return k;
}
function hudTrackHook(L) {
  const g = L.g, P = CanvasRenderingContext2D.prototype;
  if (g.__hudTrack) return; g.__hudTrack = true;
  const K = () => L.tk;
  for (const n of ['setTransform', 'resetTransform', 'transform', 'translate', 'scale', 'rotate', 'restore', 'reset']) {
    if (typeof P[n] !== 'function') continue;
    g[n] = function () { const k = K(); if (k) k.mt = null; return P[n].apply(this, arguments); };
  }
  const mt = k => k.mt || (k.mt = g.getTransform());
  const markDev = (k, x0, y0, x1, y1) => {
    if (k.all) return;
    if (!(x0 > -1e7 && y0 > -1e7 && x1 < 1e7 && y1 < 1e7)) { k.all = true; return; }
    if (x1 <= 0 || y1 <= 0 || x0 >= k.W || y0 >= k.H || x1 <= x0 || y1 <= y0) return;
    const S = HUD_TILE.sz, c0 = Math.max(0, Math.floor(x0 / S)), c1 = Math.min(k.cols - 1, Math.floor(x1 / S));
    const r0 = Math.max(0, Math.floor(y0 / S)), r1 = Math.min(k.rows - 1, Math.floor(y1 / S));
    for (let r = r0; r <= r1; r++) { const o = r * k.cols; for (let c = c0; c <= c1; c++) k.m[o + c] = 1; }
  };
  // the extra reach of this call's shadow and filter, in device px (-1: it changes pixels anywhere)
  const reach = () => {
    if (HUD_TILE.ops.has(g.globalCompositeOperation)) return -1;
    let pad = 2;
    if ((g.shadowBlur > 0 || g.shadowOffsetX || g.shadowOffsetY) && g.shadowColor !== 'rgba(0, 0, 0, 0)') pad += g.shadowBlur * 2 + Math.max(Math.abs(g.shadowOffsetX), Math.abs(g.shadowOffsetY)) + 2;
    const f = g.filter;
    if (f && f !== 'none') { let sum = 0; f.replace(/(-?[\d.]+)px/g, (m, v) => { sum += Math.abs(+v); return m; }); pad += sum * 3 * Math.max(1, mt(K()).a) + 8; }
    return pad;
  };
  const scaleOf = m => Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d));
  // a box in the drawing's own units, through the transform, padded
  const markUser = (k, x, y, w, h, pad) => {
    if (pad < 0) { k.all = true; return; }
    const m = mt(k), xa = Math.min(x, x + w), xb = Math.max(x, x + w), ya = Math.min(y, y + h), yb = Math.max(y, y + h);
    if (!m.b && !m.c) {
      const X0 = m.a * xa + m.e, X1 = m.a * xb + m.e, Y0 = m.d * ya + m.f, Y1 = m.d * yb + m.f;
      markDev(k, Math.min(X0, X1) - pad, Math.min(Y0, Y1) - pad, Math.max(X0, X1) + pad, Math.max(Y0, Y1) + pad); return;
    }
    let ax = Infinity, ay = Infinity, bx = -Infinity, by = -Infinity;
    for (let i = 0; i < 4; i++) { const px = i & 1 ? xb : xa, py = i & 2 ? yb : ya, X = m.a * px + m.c * py + m.e, Y = m.b * px + m.d * py + m.f;
      if (X < ax) ax = X; if (X > bx) bx = X; if (Y < ay) ay = Y; if (Y > by) by = Y; }
    markDev(k, ax - pad, ay - pad, bx + pad, by + pad);
  };
  const live = () => { const k = K(); return k && k.on && !k.all ? k : null; };
  const wrap = (n, fn) => { if (typeof P[n] !== 'function') return; g[n] = function () { const k = live(); if (k) fn(k, arguments); return P[n].apply(this, arguments); }; };
  wrap('fillRect', (k, a) => markUser(k, +a[0], +a[1], +a[2], +a[3], reach()));
  wrap('strokeRect', (k, a) => { const r = reach(); markUser(k, +a[0], +a[1], +a[2], +a[3], r < 0 ? r : r + g.lineWidth * scaleOf(mt(k))); });
  wrap('drawImage', (k, a) => {
    const im = a[0], r = reach();
    if (a.length >= 9) markUser(k, +a[5], +a[6], +a[7], +a[8], r);
    else if (a.length >= 5) markUser(k, +a[1], +a[2], +a[3], +a[4], r);
    else markUser(k, +a[1], +a[2], im.width || im.videoWidth || 0, im.height || im.videoHeight || 0, r);
  });
  const textBox = (k, a, stroke) => {
    let r = reach(); if (r < 0) { k.all = true; return; }
    const F = HUD_TILE.fontPx; let px = F.get(g.font); if (px === undefined) { const m = /(\d+(?:\.\d+)?)px/.exec(g.font); px = m ? +m[1] : 40; F.set(g.font, px); }
    let w = P.measureText.call(g, String(a[0])).width; if (a[3] !== undefined && +a[3] < w) w = +a[3];
    if (stroke) r += g.lineWidth * scaleOf(mt(k));
    markUser(k, +a[1] - w - px, +a[2] - px * 1.6, (w + px) * 2, px * 3.2, r);
  };
  wrap('fillText', (k, a) => textBox(k, a, false));
  wrap('strokeText', (k, a) => textBox(k, a, true));
  wrap('putImageData', (k, a) => { const im = a[0]; markDev(k, +a[1] - 1, +a[2] - 1, +a[1] + im.width + 1, +a[2] + im.height + 1); });
  // the path: its box in device px, grown as each point is added
  const pt = (k, x, y, r = 0) => {
    const m = mt(k); let ax, ay, bx, by;
    if (r) { const s = r * scaleOf(m), X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f; ax = X - s; bx = X + s; ay = Y - s; by = Y + s; }
    else { ax = bx = m.a * x + m.c * y + m.e; ay = by = m.b * x + m.d * y + m.f; }
    if (!k.hasP) { k.hasP = true; k.p0x = ax; k.p0y = ay; k.p1x = bx; k.p1y = by; return; }
    if (ax < k.p0x) k.p0x = ax; if (ay < k.p0y) k.p0y = ay; if (bx > k.p1x) k.p1x = bx; if (by > k.p1y) k.p1y = by;
  };
  const pts = (k, a, n) => { for (let i = 0; i + 1 < n; i += 2) pt(k, +a[i], +a[i + 1]); };
  // (the path is kept whether or not this redraw is being marked, so a fill just after the start sees all of it)
  const wrapP = (n, fn) => { if (typeof P[n] !== 'function') return; g[n] = function () { const k = K(); if (k) fn(k, arguments); return P[n].apply(this, arguments); }; };
  wrapP('beginPath', k => { k.hasP = false; });
  wrapP('moveTo', (k, a) => pts(k, a, 2));
  wrapP('lineTo', (k, a) => pts(k, a, 2));
  wrapP('quadraticCurveTo', (k, a) => pts(k, a, 4));
  wrapP('bezierCurveTo', (k, a) => pts(k, a, 6));
  wrapP('arcTo', (k, a) => { pt(k, +a[0], +a[1], Math.abs(+a[4]) || 0); pt(k, +a[2], +a[3], Math.abs(+a[4]) || 0); });
  wrapP('arc', (k, a) => pt(k, +a[0], +a[1], Math.abs(+a[2]) || 0.001));
  wrapP('ellipse', (k, a) => pt(k, +a[0], +a[1], Math.max(Math.abs(+a[2]), Math.abs(+a[3])) || 0.001));
  const box = (k, a) => { const m = mt(k), x = +a[0], y = +a[1], w = +a[2], h = +a[3]; pt(k, x, y); pt(k, x + w, y); pt(k, x, y + h); pt(k, x + w, y + h); void m; };
  wrapP('rect', box);
  wrapP('roundRect', box);
  const usePath = (k, a, extra) => {
    if (a.length && typeof Path2D !== 'undefined' && a[0] instanceof Path2D) { k.all = true; return; }
    const r = reach(); if (r < 0) { k.all = true; return; }
    if (!k.hasP) return;
    const pad = r + extra; markDev(k, k.p0x - pad, k.p0y - pad, k.p1x + pad, k.p1y + pad);
  };
  wrap('fill', (k, a) => usePath(k, a, 0));
  wrap('stroke', (k, a) => usePath(k, a, g.lineWidth * scaleOf(mt(k)) * (g.lineJoin === 'miter' ? Math.max(1, g.miterLimit) : 1) + 2));
}
// (something took a marking call off the canvas, as drawWorld's seam fix does with drawImage: whole this time, and put back)
const HUD_TILE_NAMES = ['drawImage', 'fillRect', 'strokeRect', 'fillText', 'strokeText', 'putImageData', 'fill', 'stroke', 'beginPath', 'moveTo', 'lineTo', 'arc', 'rect', 'setTransform', 'restore'];
function hudTrackIntact(L) {
  const g = L.g; for (const n of HUD_TILE_NAMES) if (!Object.prototype.hasOwnProperty.call(g, n)) { g.__hudTrack = false; hudTrackHook(L); return false; }
  return true;
}
// the marked tiles as rectangles (device px), or null when the picture should be put down whole
function hudRects(k) {
  if (k.all) return null;
  const S = HUD_TILE.sz, out = [], open = new Map(); let area = 0;
  for (let r = 0; r <= k.rows; r++) {
    const runs = new Set();
    if (r < k.rows) { const o = r * k.cols; for (let c = 0; c < k.cols; c++) if (k.m[o + c]) { let e = c; while (e + 1 < k.cols && k.m[o + e + 1]) e++; runs.add(c * 1000 + e); c = e; } }
    for (const [key, R] of open) if (!runs.has(key)) { out.push(R); open.delete(key); }
    for (const key of runs) {
      const R = open.get(key);
      if (R) R[3] += S;
      else { const c0 = Math.floor(key / 1000), c1 = key % 1000; open.set(key, [c0 * S, r * S, (c1 - c0 + 1) * S, S]); }
    }
  }
  for (const R of out) { R[2] = Math.min(R[2], k.W - R[0]); R[3] = Math.min(R[3], k.H - R[1]); area += R[2] * R[3]; }
  if (out.length > HUD_TILE.maxRects || area > HUD_TILE.full * k.W * k.H) return null;
  return out;
}
HUD_TILE.check = (L = HUD_LAYER) => {
  const k = L.tk; if (!k || !k.rects) return { whole: true };
  const d = L.g.getImageData(0, 0, k.W, k.H).data, inR = new Uint8Array(k.W * k.H);
  for (const [x, y, w, h] of k.rects) for (let j = y; j < y + h; j++) inR.fill(1, j * k.W + x, j * k.W + x + w);
  let out = 0, drawn = 0; for (let i = 0; i < inR.length; i++) if (d[i * 4 + 3]) { drawn++; if (!inR[i]) out++; }
  return { out, drawn, rects: k.rects.length, area: +(k.rects.reduce((s, R) => s + R[2] * R[3], 0) / (k.W * k.H)).toFixed(3) };
};
function hudLayer(now, sig, draw, L = HUD_LAYER) {
  if (!HUD_LAYER.on) return draw();
  const W = cv.width, H = cv.height;
  if (!L.c) { L.c = document.createElement('canvas'); L.g = L.c.getContext('2d'); }
  const sized = L.c.width !== W || L.c.height !== H; if (sized) { L.c.width = W; L.c.height = H; }
  const key = sig + '|' + (game.menu ? game.menu.type : '') + '|' + RES + '|' + W + 'x' + H;
  const input = mouse.click || mouse.down || pressed.size > 0 || typed.length > 0;
  L.frames++;
  if (sized || input || key !== L.sig || now - L.at >= HUD_LAYER.ms || now < L.at) {
    const g = L.g, keep = ctx;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none';
    // (HUD TILES: only what the last redraw marked is cleared; whole when it was put down whole, or the size changed)
    const k = HUD_TILE.on ? hudTrack(L, W, H) : (L.tk = null);
    if (k && k.rects && !sized) { for (const R of k.rects) g.clearRect(R[0], R[1], R[2], R[3]); } else g.clearRect(0, 0, W, H);
    if (k) { k.m.fill(0); k.all = !hudTrackIntact(L); k.rects = null; k.hasP = false; }
    const t = keep.getTransform(); g.setTransform(t.a, t.b, t.c, t.d, t.e, t.f); g.imageSmoothingEnabled = keep.imageSmoothingEnabled;
    g.shadowBlur = 0; g.shadowColor = 'rgba(0,0,0,0)'; g.font = keep.font; g.textAlign = keep.textAlign; g.textBaseline = keep.textBaseline;
    ctx = g;
    if (k) k.on = true;
    try { draw(); } catch (e) { if (k) k.all = true; throw e; } finally { ctx = keep; if (k) { k.on = false; if (!hudTrackIntact(L)) k.all = true; k.rects = hudRects(k); if (k.rects) HUD_TILE.parts++; else HUD_TILE.fulls++; } }
    L.at = now; L.sig = key; L.redraws++;
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.shadowBlur = 0; ctx.shadowColor = 'rgba(0,0,0,0)'; ctx.imageSmoothingEnabled = false;
  const rs = HUD_TILE.on && L.tk ? L.tk.rects : null;
  if (rs) { for (const R of rs) ctx.drawImage(L.c, R[0], R[1], R[2], R[3], R[0], R[1], R[2], R[3]); } else ctx.drawImage(L.c, 0, 0);
  ctx.restore();
}
function monOffScreen(w, a, heroes) {
  const cam = w.cam, Z = w.zoom || ZOOM, vw = VW / Z, vh = VH / Z, M = MON_OFF.m;
  if (!cam || a.x > cam.x - M && a.x < cam.x + vw + M && a.y > cam.y - M && a.y < cam.y + vh + M + 40) return false;
  for (const h of heroes) if (h !== w.player && Math.abs(a.x - h.x) < vw / 2 + M && Math.abs(a.y - h.y) < vh / 2 + M + 40) return false;
  return true;
}

// ---------------------------------------------------------------- drawing
// the menus that cover the whole screen with their own picture: the world is not drawn under them (drawScene)
const SCENE_HIDDEN_BY = new Set(['inv', 'fusion']);
const titleHides = () => game.scene === 'title' && !!game.menu && game.menu.type === 'title' && typeof tcDraw === 'function';
// the overworld the hero is in (or stands inside a house, cave or rift of), made ready as the title's backdrop: the town with its
// villagers, and nothing of the fight: no monsters, helpers, shots, sparks, loot or black holes. null when there is none
function owForTitle(g) {
  const W = [g.world, g.outside, g.titleW].find(w => w && w.overworld && !w.interior && w.map && w.objects && w.player); if (!W || g.net) return null; if (W.title) return W;
  const w = Object.assign({}, W, newWorld(W.bounds), { blocked: W.blocked, title: true }), p = W.player;
  w.player = Object.assign({}, p, { alpha: 0, x: ALTAR_W.x, y: ALTAR_W.y + 40, vx: 0, vy: 0 });
  w.actors = W.actors.filter(a => a.kind === 'npc' && a !== p && !a.invader); w.actors.push(w.player);
  w.objects = W.objects.slice(); if (W.caves) w.caves = []; delete w.dread; delete w.cam; w.region = regionIndexAt(w.player.x); w.name = regionName(w.region);
  return w;
}
// the events that show the world as a picture of their own: no HUD over them (regression.js: the hand, the gate, the King)
// (2026-12-30, the user: "make sure no words overlap": the HUD's words showed through every page's dark glass, under its title and its key
// line. It now rests while any page is open; its picture comes back with the first frame after)
const HUD_HIDDEN_BY = { has: () => true };
function drawScene(now) {
  const w = game.world;
  ctx.fillStyle = '#160f09'; ctx.fillRect(0, 0, VW, VH);
  // (2026-12-26, lag report 4UX4EW: the title's magic circle covers the whole screen, titlecircle.js, so the town under it was never seen)
  if (titleHides()) return;
  if (game.scene === 'hub') { arenaBackdrop(now, 0.6); return; }   // the colosseum behind every hub screen
  if (!w) return;
  // (LAG REPORT 5ZJ98E, 2026-12-04: the inventory paints its own scenery over the whole screen (drawBookChrome, invscene.js), so the
  // world and HUD drawn under it were never seen: ~4.5 ms a frame on a PC, and the phone stalled up to 2.9 s with it open)
  if (game.menu && SCENE_HIDDEN_BY.has(game.menu.type)) return;
  let cam;
  if (game.scene === 'arena') cam = cameraFor(w, { x: (w.player.x + omrSeen(game, w).x) / 2, y: (w.player.y + omrSeen(game, w).y) / 2 });
  else cam = cameraFor(w, (game.net && netSpectateTarget(game, w)) || (coopOn(game) ? coopCamTarget(w) : w.player));   // (a downed online guest watches a friend: netquest.js)   // (in co-op, between you both)
  if (game.scene === 'title') cam = { x: Math.round(clamp(ALTAR_W.x - WVW / 2 + Math.sin(now / 6000) * 60, w.bounds.x0, w.bounds.x1 - WVW)), y: Math.round(ALTAR_W.y - WVH / 2 - 10) };
  const safe = game.scene === 'world' && (w.interior ? !w.dojoRoom && !w.rockCave && !w.rcFight : !w.cave && !w.rift && inTown(w.player.x));   // (a rock cave shows the fighting HUD)
  w.showTags = game.scene === 'world' && !safe;
  drawWorld(w, cam, w.bg, now);
  ctx.save(); ctx.scale(w.zoom || ZOOM, w.zoom || ZOOM); ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  if (game.net && game.scene === 'world') { drawNetDuelRing(game, now); drawNetRevive(game, w, now); }   // a duel's ring, fallen friends (netduel.js, netparty.js)
  if (game.scene === 'world' && !w.interior && !w.cave && !w.rift) { drawDoorHints(w, now); if (w.overworld) drawZoneDoors(w, now); }   // (the dark teleporter is drawn with the world, sorted by depth)
  if (w.interior && !w.dimFarm) text('▼ Exit', w.entry.x, w.entry.y + 10, 'rgba(255,233,168,0.8)', 7);
  if (game.scene === 'world' && !w.interior && !w.cave && !w.rift) {
    text('◀ TO THE WILDS', TOWN_OX + VILLAGE.west[0] * T + 30, TOWN_OY + VILLAGE.west[1] * T - 14, '#ffd23f', 8);
    text('Fusion Fountain', ALTAR_W.x, ALTAR_W.y - 60, '#ffe9a8', 8);
  }
  ctx.restore();

  if (game.scene === 'world') {
    const p = w.player;
    drawDayNight(w, cam, now);
    drawWeather(w, now);
    // THE HUD AS A KEPT PICTURE (2026-12-06, the user's lag report HCJRVW, then BUILD IT): the panels, skill bar, item belt, clock,
    // pills and trackers were a third of the phone's drawing every frame. Out of rifts they are drawn into their own picture
    // (hudLayer below) at most HUD_LAYER.ms apart, and that picture is put down on the other frames; at once on any tap, click or
    // key, a menu opening or closing, or a change of place. A rift draws them as before (its overlay sits between them).
    const hudA = () => {
      drawHUD(p, 0, now, w.name);
      if (coopOn(game)) drawCoopHud(game, w, now);   // Player 2 (coop.js)
      else if (game.net && game.net.role === 'guest') netGuestHud(game, w, now);
      else if (game.net && game.net.role === 'host') netHostHud(game, w, now);   // your friends' panels (net.js)
      if (!w.interior && !(w.rift && w.rift.tower)) drawClock(now);   // (no day or night in the Abyss Tower: its shard counter sits there)
      drawZoneEventHud(game, now);
      if (!safe) drawSpellBar(p, SOLO.labels, VW / 2, VH - 44, now);
      if (!safe && !game.menu) drawItemBelt(game, now);   // potions and the like, right of the skill bar
      drawDogButton(game, now);   // the hound's own button (N)
      if (!game.menu) drawBuffList(p, game.profile, partnerOf(game.profile) && !partnerOf(game.profile).dead ? HERO_P.hud.y + HERO_P.hud.h + 4 : 76, now);   // every buff and debuff with its time left (buffbar.js)
      drawVehicleChip(game, now);   // (vehicles.js)
      drawSeasonPill(game, now); drawTowerPill(game, now); drawSetsPill(game, now); drawCraftPill(game, now); drawPartnerPill(game, now); drawPartnerHud(game, now); drawRelicHud(game, now); drawLogPill(game, now); drawLogFeed(game, now);   // (Well Rested and the boosts are rows of the buff list: buffbar.js)
    };
    const hudB = () => {
      if (!game.menu) { const dy = coopOn(game) || (game.net && (game.net.role === 'guest' || netGuestList(game).length)) ? 72 + Math.max(0, netGuestList(game).length - 1) * 16 + 50 : 0; ctx.save(); ctx.translate(0, dy); drawStoryTracker(game, w, now); drawQuestTracker(game, now); ctx.restore(); drawReturnPointer(game, w, now); drawBossBar(game, w, now); }   // (in co-op the trackers sit under Player 2's HUD)
    };
    // (2026-12-07, lag report TDY4F9: rifts still ran at ~26 fps; there the two halves are kept pictures of their own, with the
    // rift's overlay drawn fresh between them, as before)
    if (game.menu && HUD_HIDDEN_BY.has(game.menu.type)) { /* (no HUD) */ } else if (w.rift) { const rs = `${safe}|${game.net ? game.net.role : ''}|${coopOn(game)}|${w.name}|rift`; hudLayer(now, rs, hudA); (w.rift.evil ? drawEvilOverlay : w.rift.raid ? drawRaidOverlay : w.rift.tower ? drawTowerOverlay : drawRiftOverlay)(w, now); hudLayer(now, rs, hudB, HUD_LAYER_B); }
    else hudLayer(now, `${safe}|${!!w.interior}|${!!w.cave}|${game.net ? game.net.role : ''}|${coopOn(game)}|${w.name}`, () => { hudA(); hudB(); });
    // (online: speech bubbles, the duel's names and countdown, the quick-chat and emote wheels, drawn fresh over the HUD each frame)
    if (game.net) { drawNetChatBubbles(game, w, now, cam); drawNetDuelHud(game, now); drawNetChatWheel(game, now); drawNetEmoteWheel(game); drawNetPq(game, w, now); drawNetSpectate(game, w); drawNetFishers(game, w, cam); drawNetRoll(game); }   // (speech bubbles on the screen layer: crisp, not stretched by the camera's zoom)   // a duel's names and countdown, the quick-chat wheel (netduel.js, netparty.js)   // an online guest: the host's panel, and their own fall (net.js)
    if (!game.menu && !game.levelFx && !game.holeBanner) drawBanner(game, now, Math.max(0, Math.min(50, now - (game.bannerLast || now)))); game.bannerLast = now;   // (an area banner waits for a level-up to finish)
    drawTip(game, now, Math.max(0, Math.min(50, now - (game.tipLast || now)))); game.tipLast = now;
    drawLevelUp(game, w, cam, now);
    drawTitleFx(game, now);   // a new title sweeps in
    drawHoleBanner(game, now);
    if (game.menu && HUD_HIDDEN_BY.has(game.menu.type)) { /* (no hints) */ } else if (game.net && game.net.role === 'guest') keyHints(game.visGuest ? ',: chat · .: emote · /: visit menu · Tab: inventory · Esc: go home' : ',: chat · Enter: talk · T: trade or duel · Tab: inventory · Esc: leave the room', VH - 11, '#cfe4ff');   // (a guest can't talk or go home from here: net.js)
    else if (safe) keyHints('Tab: inventory · Enter: talk · H: back to the Hub', VH - 11);   // (keycaps on a soft pill: hud.js)
    if (!game.menu) { drawMenuCorner(now); drawDevButton(game, now); }
  }
  if (game.scene === 'arena') {
    const A = game.arena;
    // (2026-12-25: both fighters' panels and skill bars, ~5 ms a frame, are a kept picture here too, like the world's HUD)
    hudLayer(now, `arena|${!!A.training}|${A.ranked ? 1 : 0}|${A.wins}|${arenaName(0)}|${arenaName(1)}`, () => {
    drawHUD(w.player, 0, now, `${arenaName(0)} · ${className(w.player.cls)}`); drawBuffList(w.player, game.profile, 72, now);   // (buffbar.js)
    if (A.training) { drawSpellBar(w.player, PV1.labels, VW / 2, VH - 44, now); drawTrainingPanel(w, now); }   // (training.js)
    else { drawHUD(w.p2, 1, now, `${arenaName(1)} · ${className(w.p2.cls)}`);
    drawSpellBar(w.player, PV1.labels, VW * 0.25, VH - 44, now);
    drawSpellBar(w.p2, PV2.labels, VW * 0.75, VH - 44, now); }
    if (!A.training) for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) {
      ctx.fillStyle = A.wins[i] > k ? '#ffd23f' : 'rgba(0,0,0,0.5)';
      ctx.fillRect(i === 0 ? 8 + k * 9 : VW - 15 - k * 9, 62, 7, 4);
    }
    });
    omrDraw(game, w, now);   // (omegaranked.js)
    if (A.banner) {
      const B = A.banner, k = 1 - B.t / (B.t0 || B.t || 1), pop = 1 + 0.9 * Math.max(0, 1 - k * 6);
      const ko = B.str === 'K.O.!', fight = B.str === 'FIGHT!';
      const up = B.sub && B.str.startsWith('Round') ? 22 : 0;   // (the note about changed cards stays clear of the fighters' heads)
      goldText(B.str.toUpperCase(), VW / 2, VH / 2 - 46 - up, (ko ? 36 : fight ? 30 : 22) * pop,
        ko ? { glow: 'rgba(255,60,40,0.9)', spacing: 4, cols: ['#ffffff', '#ffd860', '#ff3a1a', '#ffe8a0'] } : { glow: 'rgba(255,200,80,0.8)', spacing: 3 });
      if (B.sub) text(B.sub, VW / 2, VH / 2 - 18 - up, '#ffffff', 9);
    }
    if (A.state === 'match' && !A.ranked) {
      panel(140, 140, 360, 70, '#ffd23f');
      const win = A.wins[0] === 2 ? 0 : 1;
      headText(`${arenaName(win).toUpperCase()} WINS THE MATCH!`, VW / 2, 162, win === 0 ? '#ff8a7a' : '#7fc0ff', 18);
      text('Enter: rematch · Esc: back to the Hub', VW / 2, 190, '#e8e2cf', 10);
    }
  }
  if (w.spellName && w.spellName.keep && game.scene !== 'title') {   // (2026-12-27, the user: no skill names on screen; only the Dojo's own words, keep: true)
    const s = w.spellName;
    const sz = s.big ? 11 : 8.5, fit = Math.max(8, Math.min(sz, sz * (VW * 0.7) / Math.max(1, textW(s.str, sz))));   // long layered names shrink to fit
    if (s.cannon != null && s.life) drawCannonShout(s, now); else text(s.str, VW / 2, 84, s.col, fit);
  }
  if (game.scene === 'world') drawCannonWords(w, now);   // the Spirit Cannon's words climbing as it charges (hud.js)
  if (game.net && game.scene === 'world' && !game.menu) drawNetPartyArrows(game, w, now, cam);   // friends off screen: on top of everything (netparty.js)
}

// Picked-up cards fly in face-down, flip to reveal, then slide away (stacked top-right).
// new cards flip in at the right: a little smaller, and at most three at once (cozy, 2026-11-06; they were 76 by 118, all at once)
const REVEAL_LOOK = { w: 62, h: 96, max: 3 };
function drawReveals(dt, now) {
  const full = game.menu && ['inv', 'fusion', 'custom', 'class', 'title', 'layerscene'].includes(game.menu.type);
  game.reveals.forEach((r, i) => {
    if (i >= REVEAL_LOOK.max) return;   // (the rest wait their turn: a big haul comes in three at a time)
    r.t += dt;
    if (full) return;
    const T = r.t, W = REVEAL_LOOK.w, H = REVEAL_LOOK.h;
    const inK = Math.min(1, T / 300), outK = Math.max(0, (T - 2300) / 300);
    const x = VW - 44 - i * (W + 8) + (1 - inK) * 80 + outK * 80, y = 124;
    const flip = Math.min(1, Math.max(0, (T - 300) / 450));
    ctx.save(); ctx.globalAlpha = Math.min(inK, 1 - outK);
    if (flip >= 0.5) {   // reveal burst
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const b = Math.max(0, 1 - (T - 525) / 500);
      const rg = ctx.createRadialGradient(x, y, 0, x, y, 60);
      rg.addColorStop(0, rankColor(r.card.tier, now)); rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha *= 0.35 * b + 0.1; ctx.fillStyle = rg;   // (a gentle glow) ctx.fillRect(x - 60, y - 60, 120, 120);
      ctx.restore();
    }
    drawCardFlip(r.card, x, y, W, H, flip, now);
    ctx.restore();
  });
  game.reveals = game.reveals.filter(r => r.t < 2600);
}
// the message pills: cozy and brief (2026-11-06: softer, smaller, shorter, one new one at a time: sessionrecap.js TOAST_PACE)
const TOAST_LOOK = { life: 2600, size: 8.2, fill: 'rgba(46,28,18,0.72)', edge: 'rgba(255,214,150,0.5)' };
// (2026-12-31: a message too wide for the screen ran off both sides. It is wrapped now, and stays longer: its clock runs slower by its lines)
function toastLines(t, max) {
  const w = textW(t.str, TOAST_LOOK.size); if (w <= max) { t.lk = null; return (t.ln = [t.str]); }
  const k = max + ':' + Math.round(w); if (t.lk !== k) { t.lk = k; t.ln = wrap(t.str, max, TOAST_LOOK.size); }
  return t.ln;
}
function drawToasts(dt) {
  const full = game.menu && ['inv', 'fusion', 'custom', 'class', 'title', 'gacha', 'layerscene', 'pause'].includes(game.menu.type);   // keep big screens clean (and the pause menu: news lines sat over RESUME; they are in the log)
  // (2026-12-31: on the hub they are read one after another on a line of their own at the foot, under INVADE and WORLD DAMAGE)
  if (game.scene === 'hub' && game.menu && game.menu.type === 'hub' && game.toasts.length) {
    const t = game.toasts[0], R = HUB_L.right, S = TOAST_LOOK, ls = toastLines(t, R.w - 20), str = ls[Math.min(ls.length - 1, Math.floor(t.t / S.life * ls.length))]; t.t += dt / ls.length; t.y = HUB_L.news;
    const w = Math.min(R.w, textW(str, S.size) + 16), cx = R.x + R.w / 2, k = Math.min(1, (R.w - 12) / textW(str, S.size)); ctx.save(); ctx.globalAlpha = clamp(Math.min((S.life - t.t) / 400, t.t / 200), 0, 1);
    ctx.fillStyle = 'rgb(46,28,18)'; rrect(ctx, cx - w / 2, t.y - 6, w, 12, 5); ctx.fill(); ctx.strokeStyle = S.edge; ctx.lineWidth = 0.6; rrect(ctx, cx - w / 2 + 0.3, t.y - 5.7, w - 0.6, 11.4, 4.7); ctx.stroke();
    ctx.translate(cx, t.y); ctx.scale(k, k); text(str, 0, 0, t.col === 'rainbow' ? '#ffd23f' : t.col, S.size); ctx.restore();
    game.toasts = game.toasts.filter(q => q.t < S.life); return;
  }
  game.toasts.forEach((t, i) => {
    if (full) { t.t += dt; return; }
    const ls = toastLines(t, VW - 40), LH = 11, more = q => (toastLines(q, VW - 40).length - 1) * LH; t.t += dt / ls.length;
    // each toast sits on a soft dark pill so it reads over any ground; it slides in from a little above, and when an older
    // one goes the rest glide up into place instead of jumping (a new one rises in from just below)
    const news = game.scene === 'hub' && game.menu && game.menu.type === 'hub' && typeof HUB_L !== 'undefined', j = i - Math.max(0, game.toasts.length - 2);   // on the hub: the newest two, in the news strip along the foot (pvp.js HUB_L)
    if (news && j < 0) return;
    // (2026-12-03: out in the world the pills start under the clock's banner and its rows, daynight.js HUD_TOP)
    const top = game.scene === 'world' && typeof hudTopOn === 'function' && hudTopOn() ? HUD_TOP.y + 5 : 70;
    // (2026-12-20: over the quest board and the story journal the pills sat on their headings: there they gather at the
    // window's foot (the board's: over its key hint, under the frame), the newest lowest, clear of its title and rows)
    // (2026-12-20, farm bug check) the farm's windows too: the seed list, My Chest, the campfire, the kitchen and the Farm Board
    const foot = game.menu && (game.menu.type === 'quest' ? QB.y + QB.h + 18 : game.menu.type === 'journal' ? JN.y + JN.h - 26 : game.menu.type !== 'hub' ? VH - 8 : null);   // (2026-12-30: now every page's: a message in the middle sat on the page's own words)
    const a = Math.min(1, (TOAST_LOOK.life - t.t) / 400, t.t / 200), ty = news ? HUB_L.news + j * 13 : foot ? foot - (game.toasts.length - 1 - i) * 13 - game.toasts.slice(i).reduce((n, q) => n + more(q), 0) : top + i * 13 + game.toasts.slice(0, i).reduce((n, q) => n + more(q), 0) + (game.scene === 'arena' ? 30 : 0);
    t.y = t.y == null ? ty + 6 : Math.abs(ty - t.y) > 60 ? ty : t.y + (ty - t.y) * Math.min(1, dt / 90);   // (a jump across the screen, into or out of the hub's strip, just snaps)
    ctx.globalAlpha = Math.max(0, a);
    const S = TOAST_LOOK, tw = Math.max(...ls.map(l => textW(l, S.size))) + 14, g = bigG() * 1.2, xh = more(t); ctx.fillStyle = foot ? 'rgb(46,28,18)' : S.fill; rrect(ctx, VW / 2 - tw / 2, t.y - 5 - g, tw, 10 + 2 * g + xh, 5); ctx.fill();   // a warm cocoa pill with a soft gold edge
    ctx.strokeStyle = S.edge; ctx.lineWidth = 0.6; rrect(ctx, VW / 2 - tw / 2 + 0.3, t.y - 4.7 - g, tw - 0.6, 9.4 + 2 * g + xh, 4.7); ctx.stroke();
    ls.forEach((l, q) => text(l, VW / 2, t.y + q * LH, t.col === 'rainbow' ? '#ffd23f' : t.col, S.size));
    ctx.globalAlpha = 1;
  });
  game.toasts = game.toasts.filter(t => t.t < TOAST_LOOK.life);
}

// a hero rebuilt from their profile (new gear, a level) keeps the fight state: the Layer skill (transcendence, cooldown,
// exhaustion), spell cooldowns, buffs, a dash or a stun, the car. Used by refreshPlayer and for an online Player 2 (net.js)
// (2026-12-24, the user: "protection card dissapear sometimes": the Layer Art too, lart, with its pace and the Great Sword's fuel,
// and One Man Army's field and buff. The Layer went on without them after any menu, level, title or new gear)
function keepFightState(old, fresh) {
  for (const k of ['dir', 'state', 'anim', 't', 'loop', 'z', 'vz', 'combo', 'comboT', 'tally', 'tallyN', 'tallyT', 'zs', 'zv', 'cds', 'fgauge', 'dead', 'driving', 'vDir', 'vStun', 'vSpd', 'vPrev', 'vWant', 'vFroze', 'steps', 'transcend', 'transcendMax', 'cannonCharge', 'layerCd', 'layerCdMax', 'lxpRun', 'exhausted', 'layerEl', 'layerSel', 'arcT', 'fusionUsed', 'layeredT', 'dashCd', 'dashing', 'dash', 'trail', 'castLen', 'invuln', 'chi', 'chiT', 'chiMax', 'chiAt', 'kiCharge', 'chiOn', 'chiLv', 'kiSurge', 'kiSurgeAt', 'stun', 'vx', 'vy', 'juggled', 'blockT', 'blockHeld', 'wellFed', 'heatT', 'sharpT', 'smokeT', 'buffAtk', 'status', 'sup', 'chance', 'duelId', 'duelLive']) if (old[k] !== undefined) fresh[k] = old[k];
  // (only while the Layer lasts: one cut short, by a duel say, leaves nothing behind)
  if (old.transcend > 0 && !old.dead) for (const k of ['lart', 'fsword', 'army', 'armyWorld', 'armyAtk', 'armyDef', 'armyGone']) if (old[k] !== undefined) fresh[k] = old[k];
}

// ---------------------------------------------------------------- loop
// B15 (2026-11-27): the menus' update and draw tables, made once instead of as two new objects (and a dozen closures) every
// frame. Each entry looks its function up by name when it runs, as the old per-frame tables did, so a function wrapped
// or replaced by a later script is still the one called; the arguments are the same three.
const MAIN_MENU_UPDATE = {
  title: (g, m2, d) => updateTitle(g, m2, d), class: (g, m2, d) => updateClass(g, m2, d), inv: (g, m2, d) => updateInventory(g, m2, d),
  fusion: (g, m2, d) => updateFusion(g, m2, d), arena: (g, m2, d) => updateArena(g, m2, d), dialog: (g, m2, d) => updateDialog(g, m2, d),
  login: (g, m2, d) => updateLoginBoard(g, m2, d), season: (g, m2, d) => updateSeason(g, m2, d), tower: (g, m2, d) => updateTowerMenu(g, m2, d),
  sets: (g, m2, d) => updateSets(g, m2, d), custom: (g, m2, d) => updateCustom(g, m2, d), charpick: (g, m2, d) => updateCharPick(g, m2, d),
  craft: (g, m2, d) => updateCraft(g, m2, d), glog: (g, m2, d) => updateLog(g, m2, d), credits: (g, m2, d) => updateCredits(g, m2, d),
  curio: (g, m2, d) => updateCurio(g, m2, d), ritual: (g, m2, d) => updateRitual(g, m2, d), sleep: (g, m2, d) => updateSleep(g, m2, d),
  homeward: (g, m2, d) => updateHomeward(g, m2, d), decor: (g, m2, d) => updateDecor(g, m2, d), decorplace: (g, m2, d) => updateDecorPlace(g, m2, d),
  trophies: (g, m2, d) => updateTrophies(g, m2, d), heropartner: (g, m2, d) => updateHeroPartner(g, m2, d),
  pstyle: (g, m2, d) => updatePartnerStyle(g, m2, d), evilpick: (g, m2, d) => updateEvilPick(g, m2, d),
  partnerwarn: (g, m2, d) => updatePartnerWarn(g, m2, d), gacha: (g, m2, d) => updateGacha(g, m2, d), quest: (g, m2, d) => updateQuestMenu(g, m2, d),
  journey: (g, m2, d) => updateJourneyMenu(g, m2, d), trials: (g, m2, d) => updateTrialsMenu(g, m2, d), tlfish: (g, m2, d) => updateFish(g, m2, d),
  tlforge: (g, m2, d) => updateForge(g, m2, d), tlduel: (g, m2, d) => updateDuel(g, m2, d), tlboard: (g, m2, d) => updateBoard(g, m2, d),
  tlcrier: (g, m2, d) => updateCrier(g, m2, d), tlbook: (g, m2, d) => updateFishBook(g, m2, d), hub: (g, m2, d) => updateHub(g, m2, d),
  vs: (g, m2, d) => updateVs(g, m2, d), pvpres: (g, m2, d) => updatePvpRes(g, m2, d), zones: (g, m2, d) => updateZones(g, m2, d),
  pause: (g, m2, d) => updatePause(g, m2, d), shop: (g, m2, d) => updateShop(g, m2, d), storage: (g, m2, d) => updateStorage(g, m2, d),
  pedestal: (g, m2, d) => updatePedestal(g, m2, d), kitchen: (g, m2, d) => updateKitchen(g, m2, d), plant: (g, m2, d) => updatePlant(g, m2, d),
  farm: (g, m2, d) => updateFarmMenu(g, m2, d), pantry: (g, m2, d) => updatePantry(g, m2, d), wardrobe: (g, m2, d) => updateWardrobe(g, m2, d),
  dining: (g, m2, d) => updateDining(g, m2, d), pet: (g, m2, d) => updatePetMenu(g, m2, d), campfire: (g, m2, d) => updateCampfire(g, m2, d),
  titles: (g, m2, d) => updateTitlesMenu(g, m2, d), travel: (g, m2, d) => updateTravel(g, m2, d), goddess: (g, mm, dt) => updateGoddess(g, mm, dt),
  buyhome: (g, m2, d) => updateBuyHome(g, m2, d), homepoint: (g, m2, d) => updateHomePoint(g, m2, d), journal: (g, m2, d) => updateJournal(g, m2, d),
  netmenu: (g, m2, d) => updateNetMenu(g, m2, d), ntrade: (g, m2, d) => updateNetTrade(g, m2, d), ntask: (g, m2, d) => updateNetAsk(g, m2, d),
  nduelask: (g, m2, d) => updateNetDuelAsk(g, m2, d), nrunask: (g, m2, d) => updateNetRunAsk(g, m2, d),
  layerscene: (g, m2, d) => updateLayerScene(g, m2, d), raid: (g, m2, d) => updateRaidMenu(g, m2, d), dev: (g, m2, d) => updateDev(g, m2, d),
  mbook: (g, m2, d) => updateMonsterBook(g, m2, d), dojoboard: (g, m2, d) => updateDojoBoard(g, m2, d),
  dojoroad: (g, m2, d) => updateDojoRoad(g, m2, d), market: (g, m2, d) => updateMarket(g, m2, d), mail: (g, m2, d) => updateMail(g, m2, d),
  echo: (g, m2) => updateEchoHall(g, m2), lvcards: (g, m2) => updateLevelCards(g, m2), asc: (g, m2) => updateAscMenu(g, m2),
  wrshop: (g, m2) => updateWrShop(g, m2), soulaltar: (g, m2) => updateSoulAltar(g, m2), rank: (g, m2) => updateRank(g, m2),
  heart: (g, m2) => updateHeart(g, m2)
};
const MAIN_MENU_DRAW = {
  title: (g, m2, t) => drawTitle(g, m2, t), class: (g, m2, t) => drawClass(g, m2, t), inv: (g, m2, t) => drawInventory(g, m2, t),
  fusion: (g, m2, t) => drawFusion(g, m2, t), arena: (g, m2, t) => drawArenaMenu(g, m2, t), dialog: (g, m2, t) => drawDialog(g, m2, t),
  login: (g, m2, t) => drawLoginBoard(g, m2, t), season: (g, m2, t) => drawSeason(g, m2, t), tower: (g, m2, t) => drawTowerMenu(g, m2, t),
  sets: (g, m2, t) => drawSets(g, m2, t), custom: (g, m2, t) => drawCustom(g, m2, t), charpick: (g, m2, t) => drawCharPick(g, m2, t),
  craft: (g, m2, t) => drawCraft(g, m2, t), glog: (g, m2, t) => drawLog(g, m2, t), credits: (g, m2, t) => drawCredits(g, m2, t),
  curio: (g, m2, t) => drawCurio(g, m2, t), ritual: (g, m2, t) => drawRitual(g, m2, t), sleep: (g, m2, t) => drawSleep(g, m2, t),
  homeward: (g, m2, t) => drawHomeward(g, m2, t), decor: (g, m2, t) => drawDecor(g, m2, t), decorplace: (g, m2, t) => drawDecorPlace(g, m2, t),
  trophies: (g, m2, t) => drawTrophies(g, m2, t), heropartner: (g, m2, t) => drawHeroPartner(g, m2, t),
  pstyle: (g, m2, t) => drawPartnerStyle(g, m2, t), evilpick: (g, m2, t) => drawEvilPick(g, m2, t),
  partnerwarn: (g, m2, t) => drawPartnerWarn(g, m2, t), gacha: (g, m2, t) => drawGacha(g, m2, t), quest: (g, m2, t) => drawQuestMenu(g, m2, t),
  journey: (g, m2, t) => drawJourneyMenu(g, m2, t), trials: (g, m2, t) => drawTrialsMenu(g, m2, t), tlfish: (g, m2, t) => drawFish(g, m2, t),
  tlforge: (g, m2, t) => drawForge(g, m2, t), tlduel: (g, m2, t) => drawDuel(g, m2, t), tlboard: (g, m2, t) => drawBoard(g, m2, t),
  tlcrier: (g, m2, t) => drawCrier(g, m2, t), tlbook: (g, m2, t) => drawFishBook(g, m2, t), hub: (g, m2, t) => drawHub(g, m2, t),
  vs: (g, m2, t) => drawVs(g, m2, t), pvpres: (g, m2, t) => drawPvpRes(g, m2, t), zones: (g, m2, t) => drawZones(g, m2, t),
  pause: (g, m2, t) => drawPause(g, m2, t), shop: (g, m2, t) => drawShop(g, m2, t), storage: (g, m2, t) => drawStorage(g, m2, t),
  pedestal: (g, m2, t) => drawPedestal(g, m2, t), kitchen: (g, m2, t) => drawKitchen(g, m2, t), plant: (g, m2, t) => drawPlant(g, m2, t),
  farm: (g, m2, t) => drawFarmMenu(g, m2, t), pantry: (g, m2, t) => drawPantry(g, m2, t), wardrobe: (g, m2, t) => drawWardrobe(g, m2, t),
  dining: (g, m2, t) => drawDining(g, m2, t), pet: (g, m2, t) => drawPetMenu(g, m2, t), campfire: (g, m2, t) => drawCampfireMenu(g, m2, t),
  titles: (g, m2, t) => drawTitlesMenu(g, m2, t), travel: (g, m2, t) => drawTravel(g, m2, t), goddess: (g, mm, now) => drawGoddess(g, mm, now),
  buyhome: (g, m2, t) => drawBuyHome(g, m2, t), homepoint: (g, m2, t) => drawHomePoint(g, m2, t), journal: (g, m2, t) => drawJournal(g, m2, t),
  netmenu: (g, m2, t) => drawNetMenu(g, m2, t), ntrade: (g, m2, t) => drawNetTrade(g, m2, t), ntask: (g, m2, t) => drawNetAsk(g, m2, t),
  nduelask: (g, m2, t) => drawNetDuelAsk(g, m2, t), nrunask: (g, m2, t) => drawNetRunAsk(g, m2, t),
  layerscene: (g, m2, t) => drawLayerScene(g, m2, t), raid: (g, m2, t) => drawRaidMenu(g, m2, t), dev: (g, m2, t) => drawDev(g, m2, t),
  mbook: (g, m2, t) => drawMonsterBook(g, m2, t), dojoboard: (g, m2, t) => drawDojoBoard(g, m2, t), dojoroad: (g, m2, t) => drawDojoRoad(g, m2, t),
  market: (g, m2, t) => drawMarket(g, m2, t), mail: (g, m2, t) => drawMail(g, m2, t), echo: (g, m2, t) => drawEchoHall(g, m2, t),
  lvcards: (g, m2, t) => drawLevelCards(g, m2, t), asc: (g, m2, n) => drawAscMenu(g, m2, n), wrshop: (g, m2, n) => drawWrShop(g, m2, n),
  soulaltar: (g, m2, n) => drawSoulAltar(g, m2, n), rank: (g, m2, n) => drawRank(g, m2, n), heart: (g, m2, n) => drawHeart(g, m2, n)
};
let last = performance.now();
let FRAME_ALL = 0;
function frame(now) {
  requestAnimationFrame(frame);   // asked for first, so an error in one frame can't stop the game for good
  // (FRAME RATE caps at the chosen rate, 2026-11-27: 60 ran at 90-120 on fast phone screens, hot and hungry for battery)
  if (now - last < ((typeof SET !== 'undefined' && SET.fps === 30) || (typeof QL !== 'undefined' && QL.steady) ? 29 : 15)) return;   // FRAME RATE 30 (settings.js; phones start there): every other screen frame is skipped, so a phone runs cooler
  const dt = Math.max(0, Math.min(50, now - last)); FRAME_ALL = now - last; last = now;   // (FRAME_ALL: the whole of it. Online the rest is played too: netlight.js)
  // SAFETY NET (2026-12-19, lag report DK6XA7: the dog page threw on every frame on a newer phone Chrome, so endFrameInput was never
  // reached; the last tap and keys stayed pressed and fired again each frame, flipping the tabs back and forth). A frame that throws
  // still forgets this frame's taps and keys (the error goes on to the console and the lag report, lagreport.js LAGE).
  let done = false;
  try { frameBody(now, dt); done = true; } finally { if (!done) { pressed.clear(); typed.length = 0; mouse.click = false; } }
}
// (FRAME_STEP: the step this frame is on, so an error with no stack, like a browser's colour error, still says where: lagreport.js)
let FRAME_STEP = '';
function frameBody(now, dt) {
  FRAME_STEP = 'update';
  if (!game.menu && game.scene === 'hub') game.menu = hubMenu();   // closing Deck / Summon / Versus returns to the hub
  const m = game.menu;
  // (2026-12-23, the user: "when i tape buy it double or triple clicks talking to merchant in raid room so i cant buy anything": the
  // YES / NO box was only answered by the screens that asked for it; the Raid Trader and the raid room never did, so it shut by itself.
  // Here it is answered over every menu, and over the world with no menu open: what is under it gets none of this frame's taps and keys)
  const asking = typeof zAskUpdate === 'function' && zAskUpdate(game);
  if (m) {
    if (!asking) MAIN_MENU_UPDATE[m.type](game, m, dt);
    // (2026-12-23, online stability item 14: a friend's bag or map open no longer stops their connection: netfeel.js)
    if (game.scene === 'world' && game.net && game.net.role === 'guest' && typeof netGuestMenuFrame === 'function') netGuestMenuFrame(game, dt);
    if (game.world && game.scene === 'title' && !titleHides()) { updateEntities(game.world, dt); for (const a of game.world.actors) if (a.kind === 'npc') updateActor(game.world, a, dt, NO_INPUT); }
  } else if (game.scene === 'world') { if (game.net && game.net.role === 'guest') netGuestFrame(game, dt); else updateWorldScene(dt); }   // (an online guest only draws the host's world: net.js)
  if (game.scene === 'world' && game.world && game.net && game.net.role === 'host') netHostTick(game, game.world, dt);   // (online co-op host: keeps talking to the guest even while a menu is open, net.js)
  // (2026-12-30, the user: "exiting bag takes me to hub menu for training": the hall read the same keys as the bag open over it, so the Esc or
  // BACK that closed the bag also left the hall. With any menu up at the start of the frame, training waits, as the world does)
  else if (game.scene === 'arena' && !(m && game.arena && game.arena.training)) updateArenaScene(dt);
  frameReset();   // (core.js: no leftover filter or blend from the last frame)
  // BOUNCING NAME TAGS (2026-12-13): the tags placed last frame are forgotten here, as each drawn frame starts (hud.js WTAG),
  // so a tag never dodges its own old copy when two frames are drawn between screen refreshes
  // (2026-12-25, CALM MENUS, perflight.js: a still page left alone is drawn every other frame; the picture simply stays)
  if (menuCalm(game, now, dt)) { playTick(game, dt); FRAME_STEP = ''; endFrameInput(); return; }
  if (typeof WTAG !== 'undefined') WTAG.rects.length = 0;
  FRAME_STEP = 'draw world';
  drawScene(now);
  const mm = game.menu;
  FRAME_STEP = 'draw menu';
  if (mm) MAIN_MENU_DRAW[mm.type](game, mm, now);
  FRAME_STEP = 'reveals and toasts';
  playTick(game, dt);   // the playtime clock (journey.js)
  dt += MCALM.owed; MCALM.owed = 0;   // (the time of the frames a calm menu left out)
  drawReveals(dt, now);
  drawToasts(dt);
  FRAME_STEP = '';
  endFrameInput();
}

// SMOOTHER START-UP (2026-11-29): the first world took ~8 s in one go, the loading screen frozen and the page deaf to taps. Most of
// it was work that depends only on the world seed and is kept once made: the tidy grid of water, bridges and paths (tidyworld.js
// tidyGridSteps, ~4 s) and the landmark and site checks of every area (landmarks.js lmStaticSteps, ~2 s). Here they are made
// first, a slice of ZCH_WARM.slice ms at a time with a breath for the loading screen after each (boot.js zchBreathe), and the
// message under the logo counts them up ("Building the world… 42%"). makeOverworld then finds them made: the same world as before.
// (PHONE START-UP, 2026-12-08: slices of 12 ms, each followed by a ~16 ms breath, left the user's phone waiting more than working;
// 32 ms slices keep the loading screen moving at about 20 frames a second and cut the breaths by more than half)
const ZCH_WARM = { slice: 32 };
async function zchWarmWorld() {
  const breathe = window.zchBreathe || (() => new Promise(r => setTimeout(r, 0))), status = document.getElementById('load');
  const jobs = [], seen = new Set();
  if (typeof tidyGridJob === 'function') jobs.push({ n: WILDS.h * Math.ceil(WILDS.w / ((typeof TIDY === 'object' && TIDY.stepTiles) || WILDS.w)), it: () => tidyGridJob() });
  if (typeof lmStaticSteps === 'function') {
    const want = R => { if (!R || seen.has(R)) return; seen.add(R); jobs.push({ n: R.h * Math.ceil(R.w / (typeof LM_STEP_TILES === 'number' ? LM_STEP_TILES : R.w)), it: () => lmStaticSteps(R) }); };
    // (the areas the landmarks look in, then every area that gets sites: the same ones planLandmarks and planSites ask about)
    try { for (let z = 0; z < LANDMARKS.length; z++) zoneAreas(z).slice(1, -1).filter(R => !isGoddessTown(R)).forEach(want); } catch (e) {}
    try { for (const R of REGIONS) if (R.zone != null && R.zone >= 0 && !R.town && !isGoddessTown(R) && SITES.pieces[R.zone]) want(R); } catch (e) {}
  }
  const total = jobs.reduce((a, J) => a + J.n, 0) || 1; let done = 0, t = performance.now(), shownPct = -1;
  const show = () => { const pct = Math.min(99, Math.floor(100 * done / total)); if (status && pct !== shownPct) { shownPct = pct; status.textContent = `Building the world… ${pct}%`; } };
  for (const J of jobs) {
    let it = null; try { it = J.it(); } catch (e) { it = null; }
    let k = 0;
    if (it) for (;;) {
      let r; try { r = it.next(); } catch (e) { console.warn('start-up warm-up:', e); break; }
      if (r.done) break;
      k++; done++;
      if (performance.now() - t > ZCH_WARM.slice) { show(); await breathe(); t = performance.now(); }
    }
    done += Math.max(0, J.n - k);
  }
  if (status) status.textContent = 'Building the world…';
  try { performance.mark('zch-warm'); } catch (e) {}
}
// then, once the title's world is built, the ground it shows (Hearthvale round the fountain, the hub's picture too): its chunks
// painted in slices (world.js bgJobRun, the idle painter's own steps) before the title appears, instead of all at once in the
// title's first frame. (After the world, not before: part of that ground is painted from what makeOverworld sets up.)
async function zchWarmGround(w) {
  const breathe = window.zchBreathe || (() => new Promise(r => setTimeout(r, 0)));
  try {
    const bg = w && w.bg; if (!bg || !bg.chunks || typeof bgJobRun !== 'function' || !waterRef()) return;
    const x0 = w.player.x - WVW, x1 = w.player.x + WVW;
    for (const ch of bg.chunks) {
      if (ch.c || ch.x >= x1 || ch.x + ch.w <= x0) continue;
      for (let n = 0; n < 3000 && !ch.c; n++) {
        if (!bgJobRun(bg, ch, ZCH_WARM.slice) && !ch.job) break;
        if (!ch.c) await breathe();
      }
      await breathe();
    }
  } catch (e) { console.warn('start-up ground:', e); }
}
preloadAll().then(idbBackupRestore).then(diskRestore).then(appFileRestore).then(zchWarmWorld).then(() => new Promise(r => setTimeout(r, 30))).then(() => {   // (a moment for the 'Building' line to show)
  // title backdrop: the town with villagers wandering
  game.profile = game.saved || newProfile(0);
  game.world = makeOverworld(game, { x: ALTAR.x, y: ALTAR.y + 40 });
  game.world.player.alpha = 0;
  game.scene = 'title';
  game.profile = null;
  return zchWarmGround(game.world);
}).then(() => {
  let auto = false; try { auto = sessionStorage.getItem('zch_autostart') === '1'; sessionStorage.removeItem('zch_autostart'); } catch (e) {}
  // just made a new hero: their new world is ready. ONBOARDING 2/6: straight out of the front door, no lobby (firstday.js)
  if (auto && game.saved) { game.profile = game.saved; game.closeMenu(); if (typeof fdStartHere === 'function' && fdIsFresh(game.profile)) fdStartHere(game, {}); else game.goHub(); }
  { let sec = false; try { sec = sessionStorage.getItem('zch_secret') === '1'; sessionStorage.removeItem('zch_secret'); } catch (e) {}
    if (sec && game.profile) secretToast(game); }   // (the secret Assassin name, ui.js customDone)
  // J4: just switched hero slots (saveslots.js): an empty slot opens straight on choosing a new hero, a filled one says whose it is
  { let sw = null; try { sw = sessionStorage.getItem('zch_slotgo'); sessionStorage.removeItem('zch_slotgo'); } catch (e) {}
    if (sw && !auto) {
      if (!game.saved) { if (sw === 'new') game.menu = { type: 'class', cur: 0 }; game.toast(`Hero slot ${SAVE_SLOT.now} · a new hero begins here`, '#ffe9a8'); }
      else { if (game.menu && game.menu.type === 'title') game.menu.cur = 1; game.toast(`Hero slot ${SAVE_SLOT.now} · ${(game.saved.look && game.saved.look.name) || 'Hero'}, Lv ${game.saved.lv || 1}`, '#ffe9a8'); }
    } }
  if (game.diskRestored || SAVE_BOOT.from === 'backup') { game.toast(`Save restored from ${SAVE_BOOT.from === 'app' ? "the app's own copy" : SAVE_BOOT.from === 'backup' ? 'a backup' : 'disk'}: ${(game.saved.look && game.saved.look.name) || 'your hero'}, Lv ${game.saved.lv}`, '#8fffb0'); if (game.menu && game.menu.type === 'title') game.menu.cur = 1; }   // (CONTINUE picked)
  { const s = document.getElementById('load'); if (s) s.remove(); }
  requestAnimationFrame(frame);
  try { performance.mark('zch-title'); } catch (e) {}
  // SMOOTHER START-UP (2026-11-29): the hub's ADVENTURE picture of Hearthvale (pvp.js hubSnapshot) is made from this title world in
  // idle time once the title has settled, so the hub's first frame no longer builds a whole second world (~1.2 s). Leaving the
  // title for the hub before then makes it on the way, from the same world (one drawing, not a build).
  { const snapNow = () => { try { const W = game.world; if (typeof hubSnapshot === 'function' && !HUB_SNAP && !HUB_SNAP_TRIED && game.scene === 'title' && W && W.overworld && W.player) hubSnapshot(game, performance.now(), W); } catch (e) {} };
    setTimeout(() => { if (typeof requestIdleCallback === 'function') requestIdleCallback(snapNow, { timeout: 3000 }); else snapNow(); }, 1500);
    const gh = game.goHub; game.goHub = function (...a) { snapNow(); const r = gh.apply(this, a); if (typeof loginWarmSoon === 'function') loginWarmSoon(this); return r; }; }
}).catch(e => {   // (start-up failed: say so instead of loading for ever, boot.js zchStuck)
  console.error(e); const s = document.getElementById('load');
  if (s && window.zchStuck) window.zchStuck(`${s.textContent} ${(e && e.message) || e}`);
});

window.GAME = game;


// E18 (2026-11-27): SHARP PIXELS. core.js fitCanvas stretches the canvas to fill the window by any fraction, which blurs the
// pixel art. Where the window allows, the canvas is shown at a whole-number multiple of its own pixels instead (one canvas pixel
// = 1, 2, 3... screen pixels, measured in device pixels so a phone's or a zoomed screen's pixel ratio counts), letterboxed in
// the dark page, when that loses less than PIXFIT.lose of the size; otherwise the full fit stays. It runs after core.js's own
// listeners (registered later), also on visualViewport resize and orientationchange, and then lets touch.js re-place its buttons.
// NATIVE RESOLUTION (2026-11-28): the canvas is now made at the screen's own pixel size at load (core.js RES_FIT), so the whole
// multiple is normally 1 (1:1, nothing resampled). The fitting itself moved to core.js resFit (placed on whole screen pixels;
// smoothly scaled, not square-pixel stretched, when no whole multiple fits within PIXFIT.lose); pixFit keeps its name and hooks.
const PIXFIT = { lose: 0.15, on: true };
function pixFit() { resFit(); }
fitCanvas = pixFit;
{
  let again = 0;
  const refit = () => { pixFit(); if (typeof TOUCH !== 'undefined' && TOUCH.refit) TOUCH.refit(); };
  // (a phone reports its new size a moment after it turns: fit again shortly after)
  const later = () => { refit(); clearTimeout(again); again = setTimeout(refit, 250); };
  addEventListener('resize', later); addEventListener('orientationchange', later);
  if (window.visualViewport) visualViewport.addEventListener('resize', later);
  try { new ResizeObserver(() => pixFit()).observe(document.documentElement); } catch (e) {}
  pixFit();
}