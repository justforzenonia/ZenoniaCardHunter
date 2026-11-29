'use strict';
// PHONE FIT (LIST2 items 15 and 16, 2026-11-28, the user: "build it"). Touch only (touch.js TOUCH.on).
// 15 BIGGER TAP TARGETS: the first-day screens' small buttons (firstday.js: the name box and its dice, 22 px; START, 26 px; the
//    look button and the partner picker's CHOOSE / See all, 22 px) and the folded FIRST STEPS pill (firstgoals.js, 13 px) are
//    targets at least PFIT.need game px tall and wide for a finger, through touch.js's near-miss slack (CLK.grow). They look the same.
// 16 FAST ON A SLOW PHONE: a phone starts at SHARP (2x) rendering. On a touch device with little memory or few cores
//    (navigator.deviceMemory <= 4 or hardwareConcurrency <= 4), or whose frames take over PFIT.slowMs (the median over the first
//    PFIT.sampleMs of play), a calm card offers once to switch PERFORMANCE to FAST, which applies the next time the game loads.
//    The answer is kept (settings.js SET.fastAsked) and nothing changes without a yes; choosing PERFORMANCE in SETTINGS counts too.
const PFIT = { need: 34, slowMs: 40, sampleMs: 20000, waitMs: 20000, firstDayMs: 90000, gaps: [], playMs: 0, last: 0, slow: null, low: null, at: 0 };
// 16b ASKED AGAIN WHEN IT KEEPS LAGGING (2026-11-28, with the lag recorder, js/lagreport.js). Still on SHARP, on a touch screen, the
//    world's frames are counted all the time in one-second buckets (PFIT.win, cheap). When the last PFIT.lag.spanMs of world play
//    ran under the frame cap's slow line (PFIT.lag.fps: 40 at FRAME RATE 60, 24 at 30), or the last minute had PFIT.lag.hitches
//    frames over PFIT.lag.hitchMs, the same calm card offers FAST again (it says why), never more than once a day if the player
//    never chose, and once a week at most if they chose SHARP themselves (KEEP SHARP on the card, or PERFORMANCE in SETTINGS).
//    SET.fastReAt keeps when it was last offered; once a session at most.
PFIT.lag = { spanMs: 20000, fps: { 60: 40, 30: 24 }, hitchMs: 60, hitches: 5, dayMs: 86400000, weekMs: 7 * 86400000 };
PFIT.win = []; PFIT.again = false; PFIT.againShown = false;
// 16c FRAME RATE 60 ON A FAST PHONE (2026-11-28: a touch screen starts at FRAME RATE 30, settings.js, which on a fast 120 Hz phone
//    can itself feel like lag). While FRAME RATE is 30 on a touch screen, the time the game's frame() takes is sampled in world
//    play (PFIT.work, the last PFIT.fps60.samples drawn frames). When its median is under PFIT.fps60.medMs and nine frames in ten
//    under PFIT.fps60.p90Ms (60 frames a second leave 16.7 ms each), after PFIT.fps60.playMs of world play, the calm card offers
//    FRAME RATE 60 instead (at once, no reload), and the FAST offers above become this one on such a phone. Same rules as 16b:
//    once a day at most if the player never chose, once a week if they chose (KEEP 30, or FRAME RATE changed in SETTINGS).
//    SET.fpsAsked / fpsAskedAt / fpsReAt keep the answers. The default itself is unchanged.
PFIT.fps60 = { samples: 400, medMs: 7, p90Ms: 12, playMs: 20000 };
PFIT.work = []; PFIT.worldMs = 0; PFIT.drew = false; PFIT.fpsShown = false; PFIT.fps0 = null;
// ---------------------------------------------------------------- 15: the small first-day buttons
if (typeof CLK === 'object' && Array.isArray(CLK.grow)) {
  const same = (b, R) => !!R && b.x === R.x && b.y === R.y && b.w === R.w && b.h === R.h;
  CLK.grow.push(b => {
    if (typeof FDQ !== 'undefined' && (same(b, FDQ.name) || same(b, FDQ.dice) || same(b, FDQ.start) || same(b, FDQ.look))) return PFIT.need;
    if (typeof FDP !== 'undefined' && (same(b, FDP.see) || same(b, FDP.pick))) return PFIT.need;
    if (typeof FGOAL !== 'undefined' && FGOAL.rect && FGOAL.rect.h < PFIT.need && same(b, FGOAL.rect)) return PFIT.need;
    if (PFIT.btns && PFIT.btns.some(B => same(b, B))) return PFIT.need;
    return 0;
  });
}
// ---------------------------------------------------------------- 16: a slow phone is offered FAST once
const pfitLowEnd = () => {
  if (PFIT.low == null) { const n = navigator, m = n.deviceMemory, c = n.hardwareConcurrency; PFIT.low = (m > 0 && m <= 4) || (c > 0 && c <= 4); }
  return PFIT.low;
};
const pfitWanted = () => typeof TOUCH !== 'undefined' && TOUCH.on && typeof SET !== 'undefined' && !SET.fast && !SET.fastAsked && typeof RES_FIT !== 'undefined' && !RES_FIT.fast;   // (NATIVE RESOLUTION 2026-11-28: RES_FIT.fast, loaded on FAST; RES itself is no longer 1 there)
// 16b: may the card come again? (Sharp now, touch, not yet this session, and a day, or a week after a choice, since the last time)
function pfitAgainOk() {
  if (PFIT.againShown || typeof TOUCH === 'undefined' || !TOUCH.on || typeof SET === 'undefined' || SET.fast || typeof RES_FIT === 'undefined' || RES_FIT.fast) return false;   // (NATIVE RESOLUTION: loaded on FAST, RES_FIT.fast)
  const chose = !!SET.fastAsked;
  // (a choice saved before 16b, or just made in SETTINGS, has no time: the week counts from now)
  if (chose && !SET.fastAskedAt) { SET.fastAskedAt = Date.now(); if (typeof setSave === 'function') setSave(); }
  const wait = chose ? PFIT.lag.weekMs : PFIT.lag.dayMs, since = Date.now() - Math.max(+SET.fastReAt || 0, chose ? +SET.fastAskedAt || 0 : 0);
  return since >= wait;
}
// 16b: one second of world play into its bucket; true when the play has kept lagging
function pfitLagging(d) {
  const W = PFIT.win; let B = W[W.length - 1];
  if (!B || B.ms >= 1000) { B = { ms: 0, n: 0, h: 0 }; W.push(B); if (W.length > 62) W.shift(); }
  B.ms += d; B.n++; if (d > PFIT.lag.hitchMs) B.h++;
  let ms = 0, n = 0, h = 0;
  for (let i = W.length - 1; i >= 0; i--) { const b = W[i]; h += b.h; if (ms < PFIT.lag.spanMs) { ms += b.ms; n += b.n; } }
  const line = PFIT.lag.fps[SET.fps === 30 ? 30 : 60];
  return (ms >= PFIT.lag.spanMs && n * 1000 / ms < line) || h >= PFIT.lag.hitches;
}
// 16c: is frame() quick enough here for 60 frames a second? (null until enough frames were sampled)
function pfitFastDevice() {
  const W = PFIT.work; if (W.length < PFIT.fps60.samples) return null;
  const s = W.slice().sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)] < PFIT.fps60.medMs && s[Math.floor(s.length * 0.9)] < PFIT.fps60.p90Ms;
}
// 16c: may the FRAME RATE 60 card come? (touch, at 30, not yet this session, a day or a week after the last time)
function pfitFpsOk() {
  if (PFIT.fpsShown || PFIT.againShown || typeof TOUCH === 'undefined' || !TOUCH.on || typeof SET === 'undefined' || SET.fps !== 30) return false;
  const chose = !!SET.fpsAsked;
  const since = Date.now() - Math.max(+SET.fpsReAt || 0, chose ? +SET.fpsAskedAt || 0 : 0);
  return since >= (chose ? PFIT.lag.weekMs : PFIT.lag.dayMs);
}
// 16c: frame() timed while FRAME RATE is 30 on a touch screen (only the frames that drew, in world play)
{
  const base = frame;
  frame = now => {
    if (typeof SET === 'undefined' || SET.fps !== 30 || PFIT.fpsShown || typeof TOUCH === 'undefined' || !TOUCH.on) return base(now);
    const t = performance.now(); PFIT.drew = false;
    try { return base(now); } finally {
      const G = window.GAME;
      if (PFIT.drew && G && G.scene === 'world' && !G.menu && !document.hidden) { PFIT.work.push(performance.now() - t); if (PFIT.work.length > PFIT.fps60.samples) PFIT.work.shift(); }
    }
  };
}
// frame times: the gap between drawn frames while you play in the world (no menu, page in view), the first PFIT.sampleMs of it
{
  const base = endFrameInput;
  endFrameInput = (...a) => {
    try {
      const G = window.GAME, t = performance.now(), d = t - (PFIT.last || t); PFIT.last = t;
      PFIT.drew = true;
      // (16c: FRAME RATE changed in SETTINGS counts as the player's choice)
      if (typeof SET !== 'undefined') { if (PFIT.fps0 == null) PFIT.fps0 = SET.fps; else if (SET.fps !== PFIT.fps0) { PFIT.fps0 = SET.fps; if (!SET.fpsAsked) { SET.fpsAsked = 'settings'; SET.fpsAskedAt = Date.now(); if (typeof setSave === 'function') setSave(); } } }
      if (G && G.scene === 'world' && !G.menu && !document.hidden && d > 0 && d < 1000) {
        PFIT.worldMs += d;
        if (PFIT.worldMs >= PFIT.fps60.playMs && pfitFpsOk() && pfitFastDevice()) pfitMaybeFps(G);
      }
      // (16b: counted on touch while SHARP, whatever was answered before; a pause, a menu or a hidden page is not counted)
      if (G && G.scene === 'world' && !G.menu && !document.hidden && d > 0 && d < 1000 && !PFIT.againShown && typeof TOUCH !== 'undefined' && TOUCH.on && typeof SET !== 'undefined' && !SET.fast && pfitAgainOk() && pfitLagging(d)) pfitMaybeAgain(G);
      if (pfitWanted() && G && G.scene === 'world' && !G.menu && !document.hidden && d > 0 && d < 250) {
        PFIT.playMs += d;
        if (PFIT.slow == null) {
          PFIT.gaps.push(d);
          if (PFIT.playMs >= PFIT.sampleMs) { const s = PFIT.gaps.slice().sort((x, y) => x - y); PFIT.slow = s[Math.floor(s.length / 2)] > PFIT.slowMs; PFIT.gaps = []; }
        }
        pfitMaybeAsk(G);
      }
    } catch (e) {}
    return base(...a);
  };
}
// a calm moment: alone in the world, nothing else on screen, no monster close, past the first steps of a new hero
function pfitCalm(G) {
  const w = G.world, p = w && w.player, pr = G.profile; if (!p || p.dead || !pr || G.net) return false;
  if (G.goalCard || G.unlockCard || G.levelFx || G.banner || G.holeBanner || G.tip) return false;
  if (typeof fdActive === 'function' && fdActive(pr) && PFIT.playMs < PFIT.firstDayMs) return false;
  return !(w.actors || []).some(o => o.kind === 'monster' && !o.dead && !o.ally && Math.hypot(o.x - p.x, o.y - p.y) < 170);
}
function pfitMaybeAsk(G) {
  if (PFIT.playMs < PFIT.waitMs || !(pfitLowEnd() || PFIT.slow)) return;
  if (performance.now() - PFIT.at < 3000) return;
  PFIT.at = performance.now();
  if (!pfitCalm(G)) return;
  // (16c: a phone fast enough for 60 is offered FRAME RATE 60 instead of FAST)
  if (SET.fps === 30 && pfitFastDevice() && pfitFpsOk()) return pfitOpenFps(G);
  G.openMenu({ type: 'pfast', t: 0, sel: 0 });
}
// 16b: kept lagging: the card again, at a calm moment (looked at every 3 s while the lag lasts)
function pfitMaybeAgain(G) {
  if (performance.now() - PFIT.at < 3000) return;
  PFIT.at = performance.now();
  if (!pfitCalm(G)) return;
  if (SET.fps === 30 && pfitFastDevice() && pfitFpsOk()) return pfitOpenFps(G);
  PFIT.againShown = true; SET.fastReAt = Date.now(); if (typeof setSave === 'function') setSave();
  G.openMenu({ type: 'pfast', t: 0, sel: 0, again: true });
}
// 16c: the FRAME RATE 60 card, at a calm moment (looked at every 3 s)
function pfitMaybeFps(G) {
  if (performance.now() - PFIT.at < 3000) return;
  PFIT.at = performance.now();
  if (pfitCalm(G)) pfitOpenFps(G);
}
function pfitOpenFps(G) {
  PFIT.fpsShown = true; SET.fpsReAt = Date.now(); if (typeof setSave === 'function') setSave();
  G.openMenu({ type: 'pfast', t: 0, sel: 0, mode: 'fps' });
}
// the card: the game's own popup look (inventory.js drawIronFrame, drawSlatePage, goldTitle, popupButton)
const pfitBox = () => { const w = 380, h = 136; return { x: Math.round((VW - w) / 2), y: Math.round((VH - h) / 2) - 10, w, h }; };
function pfitBtns(m) {
  const B = pfitBox(), touch = typeof TOUCH !== 'undefined' && TOUCH.on, h = touch ? 26 : 20, w = 150, y = B.y + B.h - h - 14;
  const fps = m.mode === 'fps';
  const out = [{ x: VW / 2 - w - 6, y, w, h, label: fps ? 'SWITCH TO 60' : 'SWITCH TO FAST', primary: m.sel === 0, col: '#8fffd0' }, { x: VW / 2 + 6, y, w, h, label: fps ? 'KEEP 30' : 'KEEP SHARP', primary: m.sel === 1, col: '#c8d0de' }];
  PFIT.btns = out; return out;
}
function pfitAnswer(game, m, yes) {
  if (m.mode === 'fps') {
    SET.fpsAsked = yes ? 'yes' : 'no'; SET.fpsAskedAt = Date.now();
    if (yes) SET.fps = 60;
    PFIT.fps0 = SET.fps;
    if (typeof setSave === 'function') setSave();
    game.menu = null;
    return game.toast(yes ? 'FRAME RATE is 60 now · change it any time: ☰ ▸ SETTINGS ▸ DISPLAY ▸ FRAME RATE' : 'Kept 30 · you can change it any time: ☰ ▸ SETTINGS ▸ DISPLAY ▸ FRAME RATE', yes ? '#8fffd0' : '#c9c1a8');
  }
  SET.fastAsked = yes ? 'yes' : 'no'; SET.fastAskedAt = Date.now();
  if (yes) SET.fast = true;
  if (typeof setSave === 'function') setSave();
  game.menu = null;
  game.toast(yes ? 'FAST is on: it starts the next time the game loads (☰ ▸ SETTINGS ▸ DISPLAY ▸ PERFORMANCE)' : 'Kept SHARP · you can change it any time: ☰ ▸ SETTINGS ▸ DISPLAY ▸ PERFORMANCE', yes ? '#8fffd0' : '#c9c1a8');
}
function updatePfitCard(game, m, dt) {
  m.t += dt; if (m.t < 350) { mouse.click = false; return; }
  const k = navInput(), [Y, N] = pfitBtns(m);
  if (k.l || k.r || hit('Tab')) m.sel = 1 - m.sel;
  if (mouse.x >= Y.x && mouse.x < Y.x + Y.w && mouse.y >= Y.y && mouse.y < Y.y + Y.h) m.sel = 0;
  else if (mouse.x >= N.x && mouse.x < N.x + N.w && mouse.y >= N.y && mouse.y < N.y + N.h) m.sel = 1;
  if (clicked(Y.x, Y.y, Y.w, Y.h)) { mouse.click = false; return pfitAnswer(game, m, true); }
  if (clicked(N.x, N.y, N.w, N.h)) { mouse.click = false; return pfitAnswer(game, m, false); }
  if (k.ok) return pfitAnswer(game, m, m.sel === 0);
  if (k.back) return pfitAnswer(game, m, false);
}
function drawPfitCard(game, m, now) {
  const B = pfitBox(), k = Math.min(1, m.t / 300);
  ctx.save(); ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(6,4,14,0.5)'; ctx.fillRect(0, 0, VW, VH);
  drawIronFrame(B); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 });
  goldTitle('SMOOTHER PLAY?', VW / 2, B.y + 24, 12, now);
  // (two short paragraphs, wrapped to the card: Large text on a phone takes two lines each, four at most)
  const lines = [];
  const fps = m.mode === 'fps';
  const first = fps ? 'This phone has power to spare: FRAME RATE 60 makes walking and fighting smoother. It uses a little more battery.'
    : m.again ? 'The game has been running slowly here. FAST mode may be smoother; the picture is a little softer.' : 'This phone may run more smoothly in FAST mode. The picture is a little softer.';
  const second = fps ? 'It starts at once. Change it any time: ☰ ▸ SETTINGS ▸ FRAME RATE' : 'It starts the next time the game loads. Change it any time: ☰ ▸ SETTINGS ▸ PERFORMANCE';
  for (const [s, c] of [[first, '#f0e6d2'], [second, '#b8d8f8']]) for (const L of wrap(s, B.w - 48, 7.5).slice(0, 2)) lines.push([L, c]);
  lines.forEach(([s, c], i) => { let L = s; while (L.length > 8 && textW(L, 7.5) > B.w - 28) L = L.slice(0, -2) + '…'; text(L, VW / 2, B.y + 42 + i * 12, c, 7.5); });
  for (const b of pfitBtns(m)) popupButton(b, now);
  ctx.restore();
}
if (typeof MAIN_MENU_UPDATE === 'object' && typeof MAIN_MENU_DRAW === 'object') {
  MAIN_MENU_UPDATE.pfast = (g, m2, d) => updatePfitCard(g, m2, d);
  MAIN_MENU_DRAW.pfast = (g, m2, t) => drawPfitCard(g, m2, t);
}
