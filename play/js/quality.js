'use strict';
// QUALITY THAT LOOKS AFTER ITSELF (2026-12-25, the performance list items 12, 21, 38, 39 and 60). Loaded last.
//   EFFECTS        Full, Medium or Low (SETTINGS, DISPLAY), apart from PERFORMANCE (which is the sharpness)
//   AUTO EFFECTS   on: when frames come late for a while the effects step down, one step at a time, and come back once it runs
//                  smoothly; a step back up that fails waits longer before the next try, so it never flickers to and fro
//   BATTERY SAVER  one press: FRAME RATE 30 and Low effects; a second press puts your own settings back
// The steps (QL.lv, 0 is the full look). Monsters, spells, warnings, health bars and numbers are never touched:
//   1  at most 160 sparks and 40 floating numbers at once, no butterflies, no drifting motes over towns
//   2  at most 80 sparks and 24 numbers, no cloud shadows, no rings on the water, no dust at the feet
//   3  at most 40 sparks, no falling snow, leaves or sand, and no colour layers over the lands (zonemood.js, world.js drawGloom)
// (2026-12-25, lag report QHQ732: AUTO stopped at step 2, and a phone at 9 frames a second was left there. Now a phone still under about
// 22 frames a second at step 2 goes on to step 3, and stays at least a minute. A look every 90 frames took 10 s at that speed: now every
// 4 s at most. Frames of 0.4 to 1.5 s count as late too; they were left out)
// A hot phone (the app tells: MainActivity.java, zchHeat) holds at least step 1, a very hot one step 2.
const QL = { lv: 0, auto: 0, heat: 0, n: 0, late: 0, calm: 0, cool: 0, mode: 0, hold: 9000, up: 0, win: 90, winMs: 4000, few: 12, slow: 45, t0: 0, lateShare: 0.16, last: 0,
  sparks: [1e9, 160, 80, 40], floats: [1e9, 40, 24, 24], max: 3 };
// (2026-12-26, lag report 4UX4EW: every start began at the full look, so a slow phone played its first 40 s at 3 to 5 frames a second.
// The furthest step AUTO reached is kept (zch_ql) and the next start begins there; five played minutes without needing it lower it
// again. A phone under 10 frames a second goes to step 3 at once)
const QLK = { key: 'zch_ql', from: 0, worst: 0, ms: 0, keep: 300000, bad: 100 };
try { QL.auto = QLK.from = Math.max(0, Math.min(3, Math.floor(+localStorage.getItem(QLK.key)) || 0)); } catch (e) {}
function qlKeep() { try { localStorage.setItem(QLK.key, String(QLK.ms < QLK.keep ? Math.max(QLK.from, QLK.worst) : QLK.worst)); } catch (e) {} }
if (SET.fx == null) SET.fx = 'full';
if (SET.autoFx == null) SET.autoFx = true;
const qlBase = () => (SET.fx === 'low' ? 3 : SET.fx === 'medium' ? 1 : 0);
function qlSet() { QL.lv = Math.min(QL.max, Math.max(qlBase(), SET.autoFx ? QL.auto : 0, QL.heat, QL.mode)); }
// A STEADY 30 (2026-12-27, lag report DKM6AZ; BUILD IT): with the effects already light (step 2 or 3) that phone went on jumping between 20
// and 45 frames a second for an hour. Under QLT.low for QLT.need ms of play the game draws 30 even ones instead, which also lets a hot
// phone cool. After QLT.hold it tries 60 again; if that fails soon it goes back and waits twice as long, 8 minutes at most. Only with
// AUTO EFFECTS on and FRAME RATE 60, and your setting itself never changes.
const QLT = { low: 45, need: 20000, soon: 6000, win: 2000, hold0: 60000, hold: 60000, max: 480000, bad: 0, n: 0, t0: 0, since: 0, freed: -1e9 };
function qlSteadyOff() { QL.steady = false; QLT.bad = QLT.n = 0; QLT.hold = QLT.hold0; QLT.freed = -1e9; }
// true: steady now (AUTO EFFECTS leaves its steps as they are meanwhile)
function qlSteady(now, gap) {
  const S = QLT;
  if (QL.steady) { if (now - S.since > S.hold) { QL.steady = false; S.freed = now; S.bad = S.n = 0; } return QL.steady; }
  if (!S.n) S.t0 = now - gap;
  S.n++; const ms = now - S.t0; if (ms < S.win) return false;
  const fps = S.n / ms * 1000, trying = now - S.freed < S.hold0; S.n = 0;
  if (!trying && S.freed > 0) { S.hold = S.hold0; S.freed = -1e9; }
  S.bad = fps < S.low && QL.lv >= 2 ? S.bad + ms : Math.max(0, S.bad - ms);
  if (S.bad >= (trying ? S.soon : S.need)) { if (trying) S.hold = Math.min(S.max, S.hold * 2); QL.steady = true; S.since = now; S.bad = 0; }
  return QL.steady;
}
// one played frame: how long since the one before (menus, loading and a hidden page do not count)
function qlFrame(now) {
  const G = window.GAME, gap = now - QL.last; QL.last = now;
  if (!SET.autoFx || SET.fps === 30) qlSteadyOff();
  if (!SET.autoFx || !G || G.menu || document.hidden || !G.world || (G.scene !== 'world' && G.scene !== 'arena') || !(gap > 0 && gap < 1500)) { QL.n = QL.late = 0; QLT.n = 0; return; }
  if (qlSteady(now, gap)) { QL.n = QL.late = 0; return; }
  const want = SET.fps === 30 ? 33.4 : 16.7;
  { const b = QLK.ms; QLK.ms += gap; if (b < QLK.keep && QLK.ms >= QLK.keep && QLK.worst < QLK.from) qlKeep(); }
  if (!QL.n) QL.t0 = now - gap;
  QL.n++; if (gap > want * 1.55) QL.late++;
  const awful = QL.n >= QL.few && (now - QL.t0) / QL.n > QLK.bad && QL.late > QL.n * 0.7;
  if (!awful && QL.n < QL.win && (now - QL.t0 < QL.winMs || QL.n < QL.few)) return;
  const share = QL.late / QL.n, slow = (now - QL.t0) / QL.n > QL.slow; QL.n = QL.late = 0;
  if (share > QL.lateShare) {
    // (still late at this step: it is needed)
    if (QL.auto > QLK.worst) { QLK.worst = QL.auto; qlKeep(); }
    // (down a step; if this comes soon after a step up, the next try up waits twice as long, two minutes at most)
    if (now - QL.cool > 2500 && (QL.auto < 2 || (QL.auto === 2 && slow))) { if (now - QL.up < 12000) QL.hold = Math.min(120000, QL.hold * 2); QL.auto = awful ? 3 : QL.auto + 1; QL.cool = now; if (QL.auto > QLK.worst) { QLK.worst = QL.auto; qlKeep(); } }
    QL.calm = 0;
  } else if (share < 0.04) { QL.calm = QL.calm || now; if (QL.auto && now - QL.calm > (QL.auto === 3 ? Math.max(60000, QL.hold) : QL.hold)) { QL.auto--; QL.up = QL.cool = QL.calm = now; } } else QL.calm = 0;
  qlSet();
}
{ const ef = endFrameInput; endFrameInput = (...a) => { qlFrame(performance.now()); return ef(...a); }; }
// (0 cool .. 3 and more hot: Android's own thermal steps, 2 = moderate, 3 = severe)
window.zchHeat = n => { QL.hot = n; QL.heat = n >= 3 ? 2 : n >= 2 ? 1 : 0; qlSet(); };
// ---- what each step leaves out
{
  const skip = (at, fn) => function (...a) { return QL.lv >= at ? undefined : fn.apply(this, a); };
  // (the towns' butterflies ask QL.lv themselves, world.js: skipping all of it hid the golden butterfly)
  if (typeof drawTownAir === 'function') drawTownAir = skip(1, drawTownAir);
  drawCloudShadows = skip(2, drawCloudShadows); drawRipples = skip(2, drawRipples);
  // (2026-12-25, the user: caves showed as a plain wall you could walk through: skipping all of drawDust took the cave mouths, spikes and
  // traps with it. Now only the puffs, world.js drawDust, and the tyre tracks, vehicles.js, ask QL.lv themselves)
  drawWeather = skip(3, drawWeather); drawGloom = skip(3, drawGloom);
  if (typeof drawZoneMood === 'function') drawZoneMood = skip(3, drawZoneMood);
  const dw = drawWorld;
  drawWorld = (w, ...a) => {
    if (QL.lv && w) { const P = w.particles, F = w.floats, p = QL.sparks[QL.lv], f = QL.floats[QL.lv]; if (P && P.length > p) P.splice(0, P.length - p); if (F && F.length > f) F.splice(0, F.length - f); }
    return dw(w, ...a);
  };
}
// ---- the settings
// (EFFECTS or FRAME RATE changed by hand while it is on: your choice stands, and it counts as off)
function qlSaverOn() { if (SET.saverPrev && (SET.fps !== 30 || SET.fx !== 'low')) SET.saverPrev = null; return !!SET.saverPrev; }
// (phonefit.js offers 60 frames to a fast phone on 30: not while the saver is why)
if (typeof pfitFpsOk === 'function') { const ok = pfitFpsOk; pfitFpsOk = (...a) => !qlSaverOn() && ok(...a); }
function qlSaver() {
  if (qlSaverOn()) { Object.assign(SET, SET.saverPrev); SET.saverPrev = null; GAME.toast('Battery saver off', '#c9c1a8'); }
  else { SET.saverPrev = { fps: SET.fps, fx: SET.fx }; SET.fps = 30; SET.fx = 'low'; GAME.toast('Battery saver on: light effects', '#9fe8a8'); }
  qlSet(); setSave();
}
SET_ROWS.push({ id: 'fx', name: 'EFFECTS', steps: ['full', 'medium', 'low'], label: v => { qlSet(); return v === 'low' ? 'Low' : v === 'medium' ? 'Medium' : 'Full'; } },
  { id: 'autoFx', name: 'AUTO EFFECTS', steps: [true, false], label: v => { qlSet(); return v ? 'On  (fewer when it slows)' : 'Off'; } },
  { id: 'saver', name: 'BATTERY SAVER', steps: null, label: () => (qlSaverOn() ? 'On  (press to undo)' : 'Off  (press to save power)'), act: () => qlSaver() });
{ const G = SET_GROUPS.find(g => g.name === 'DISPLAY'); if (G) G.ids.splice(G.ids.indexOf('fps') + 1, 0, 'fx', 'autoFx', 'saver'); }
qlSet();
// ---- pictures read ahead, one at a time in idle moments (perfmemo.js PWARM): the inventory's scenery and icons, your cards' effects,
// and the monsters of the rift you stand in (the Wilds' own were done already)
{
  const base = pwarmWatch;
  pwarmWatch = () => {
    base();
    const G = window.GAME, w = G && G.world; if (!G || G.scene !== 'world' || !w || !w.player) return;
    if (typeof INVBG !== 'undefined' && INVBG.have.includes(invSceneKey(G))) pwarmImg(`assets/invbg/${invSceneKey(G)}.jpg`);
    for (const k of ['items', 'items2', 'home']) if (D.icons[k]) pwarmImg(D.icons[k].img);
    const B = D.fx && D.fx.skill; if (B && !B.canvas) for (const s of B.imgs || [B.img]) pwarmImg(s);
    if (w.rift && ZONES[w.rift.zone]) for (const sp of ZONES[w.rift.zone].mobs || []) { const M = D.monsters[sp]; if (M) for (const s of M.imgs || [M.img]) pwarmImg(s); }
  };
}
// ---- the Android app (ZenPowerPlugin.java; an older APK has none of it, and nothing changes)
// pictures of words, ovals and such can be made again at any time: let go of when the phone is short of memory in the background
function qlLetGo() { try { PIX.clear(); TEXTW_MEMO.clear(); PST.m.clear(); PST.x = PST.y = PST.h = 0; if (PST.g) PST.g.clearRect(0, 0, PST.size, PST.size); } catch (e) {} }
{
  const plug = typeof appPlugin === 'function' ? appPlugin('ZenPower') : null;
  if (plug) {
    try { plug.addListener('heat', e => { if (e) window.zchHeat(+e.level || 0); }); plug.addListener('memory', () => { if (document.hidden) qlLetGo(); }); } catch (e) {}
    // Android's own Battery mode for this game: the light effects of step 2 (your EFFECTS setting stays as it is)
    const ask = () => { try { plug.info({}).then(r => { QL.mode = r && r.mode === 3 ? 2 : 0; qlSet(); }).catch(() => {}); } catch (e) {} };
    ask(); document.addEventListener('visibilitychange', () => { if (!document.hidden) ask(); });
    // a 120 Hz screen shows each of the game's 60 pictures twice: 60 is asked for (saves battery, and the frames come evenly)
    try { plug.rate({ hz: 60 }).catch(() => {}); } catch (e) {}
  }
}
// AN OLD BROWSER ENGINE (item 64): the app draws through Android's WebView; one from before 2022 (version 100) is slower and misses things.
// Said once a week at most, in the app only, a little after the start.
if (typeof APPB !== 'undefined' && APPB) setTimeout(() => {
  try {
    const m = /Chrome\/(\d+)/.exec(navigator.userAgent), k = 'zch_oldview'; if (!m || +m[1] >= 100 || Date.now() - (+localStorage.getItem(k) || 0) < 6048e5) return;
    localStorage.setItem(k, String(Date.now())); GAME.toast('Tip: update "Android System WebView" in the Play Store and the game runs smoother', '#ffe9a8');
  } catch (e) {}
}, 45000);
// ---- THE WEBSITE'S GAME WITHOUT INTERNET (item 49): sw.js keeps the files of the build you last played in the browser, so the page opens
// with no connection too (online play still needs one). Only on the website: the app carries its files, and this PC always loads fresh.
try { performance.setResourceTimingBufferSize(3000); } catch (e) {}   // (every file loaded is on the list, not just the first 250)
if (window.ZCH_BUILD && !window.ZCH_LIVE && !(typeof APPB !== 'undefined' && APPB) && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) setTimeout(() => {
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(r => { const tell = () => { const w = r.active; if (w) w.postMessage({ keep: performance.getEntriesByType('resource').map(e => e.name), page: location.href.split(/[?#]/)[0], build: window.ZCH_BUILD }); }; tell(); setTimeout(tell, 60000); }).catch(() => {});
}, 12000);
