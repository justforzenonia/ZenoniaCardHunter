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
const pfitWanted = () => typeof TOUCH !== 'undefined' && TOUCH.on && typeof SET !== 'undefined' && !SET.fast && !SET.fastAsked && typeof RES !== 'undefined' && RES !== 1;
// frame times: the gap between drawn frames while you play in the world (no menu, page in view), the first PFIT.sampleMs of it
{
  const base = endFrameInput;
  endFrameInput = (...a) => {
    try {
      const G = window.GAME, t = performance.now(), d = t - (PFIT.last || t); PFIT.last = t;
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
  G.openMenu({ type: 'pfast', t: 0, sel: 0 });
}
// the card: the game's own popup look (inventory.js drawIronFrame, drawSlatePage, goldTitle, popupButton)
const pfitBox = () => { const w = 380, h = 136; return { x: Math.round((VW - w) / 2), y: Math.round((VH - h) / 2) - 10, w, h }; };
function pfitBtns(m) {
  const B = pfitBox(), touch = typeof TOUCH !== 'undefined' && TOUCH.on, h = touch ? 26 : 20, w = 150, y = B.y + B.h - h - 14;
  const out = [{ x: VW / 2 - w - 6, y, w, h, label: 'SWITCH TO FAST', primary: m.sel === 0, col: '#8fffd0' }, { x: VW / 2 + 6, y, w, h, label: 'KEEP SHARP', primary: m.sel === 1, col: '#c8d0de' }];
  PFIT.btns = out; return out;
}
function pfitAnswer(game, m, yes) {
  SET.fastAsked = yes ? 'yes' : 'no';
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
  for (const [s, c] of [['This phone may run more smoothly in FAST mode. The picture is a little softer.', '#f0e6d2'],
    ['It starts the next time the game loads. Change it any time: ☰ ▸ SETTINGS ▸ PERFORMANCE', '#b8d8f8']]) for (const L of wrap(s, B.w - 48, 7.5).slice(0, 2)) lines.push([L, c]);
  lines.forEach(([s, c], i) => { let L = s; while (L.length > 8 && textW(L, 7.5) > B.w - 28) L = L.slice(0, -2) + '…'; text(L, VW / 2, B.y + 42 + i * 12, c, 7.5); });
  for (const b of pfitBtns(m)) popupButton(b, now);
  ctx.restore();
}
if (typeof MAIN_MENU_UPDATE === 'object' && typeof MAIN_MENU_DRAW === 'object') {
  MAIN_MENU_UPDATE.pfast = (g, m2, d) => updatePfitCard(g, m2, d);
  MAIN_MENU_DRAW.pfast = (g, m2, t) => drawPfitCard(g, m2, t);
}
