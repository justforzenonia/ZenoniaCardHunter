'use strict';
// J3: ONE CLEAR CONFIRM STEP FOR RARE CARDS (2026-11-27, the user: BUILD IT). Selling, melting and awakening a card used
// "press twice in 4 s" only. For a card of rank A and up (RARE.from, defs.js) that step is now a small panel in the game's
// own popup style: the card's name, what will happen, and YES / NO. Enter or Y: yes · Esc, Backspace or N: no · left / right
// or Tab: move between them · a click or tap on a button · a click outside: no. A gamepad works through its menu keys
// (A = Enter, B = Escape, the d-pad = arrows). Below rank A the old press-twice stays.
// Used by inventory.js (sell / discard), soulawaken.js (awaken), levelsell.js (level-card sale), bigsummon.js (melt) and
// market.js (quick sell); J3 the rest (2026-11-27): soulengrave.js (engraving), soulframes.js (Soul Frames) and the fusion altar
// (its wrapper at the end of this file). While the panel is up, the menu under it gets no input (the wrappers at the end of this file).
const ZASK = { cur: null, w: 340, h: 124, guard: 150, tapGuard: 350 };
const zAskRare = c => !!(c && typeof RARE !== 'undefined' && (c.tier || 0) >= RARE.from);
// o: { title, name, lines: [up to three short lines], yes, no, col, onYes, onNo }
function zAsk(o) {
  const g = window.GAME; if (!g) return;
  ZASK.cur = Object.assign({ title: 'ARE YOU SURE?', name: '', lines: [], yes: 'YES', no: 'NO', col: '#ffd27a' }, o, { sel: 0, at: performance.now(), menu: g.menu, idle: 0 });
}
function zAskBox() { const w = ZASK.w, h = ZASK.h; return { x: Math.round((VW - w) / 2), y: Math.round((VH - h) / 2), w, h }; }
function zAskBtn(i) {
  const A = ZASK.cur, B = zAskBox(), on = A && A.sel === i;
  return { x: VW / 2 - 104 + i * 110, y: B.y + B.h - 30, w: 98, h: 18, label: i ? `${A ? A.no : 'NO'} [Esc]` : `${A ? A.yes : 'YES'} [Enter]`, primary: on, col: i ? '#c8d0de' : (A && A.col) || '#ffd27a' };
}
// true while the panel is up (the caller then skips its own menu's update)
function zAskUpdate(game) {
  const A = ZASK.cur; if (!A) return false;
  if (game.menu !== A.menu) { ZASK.cur = null; return false; }   // (the screen changed under it: nothing happens)
  A.idle = 0;
  const eat = () => { pressed.clear(); typed.length = 0; mouse.click = false; };
  if (performance.now() - A.at < ZASK.guard) { eat(); return true; }   // (the press or tap that opened it never answers it)
  // (2026-12-23: a quick double tap on a row opened the panel and its second tap answered it: a tap this soon is let go)
  if (performance.now() - A.at < ZASK.tapGuard) mouse.click = false;
  const Y = zAskBtn(0), N = zAskBtn(1), B = zAskBox();
  let pick = null;
  if (clicked(Y.x, Y.y, Y.w, Y.h)) pick = 0;
  else if (clicked(N.x, N.y, N.w, N.h)) pick = 1;
  else if (hit('Escape', 'Backspace', 'KeyN')) pick = 1;
  else if (hit('KeyY')) pick = 0;
  else if (hit('Enter', 'NumpadEnter', 'Space')) pick = A.sel;
  else if (hit('ArrowLeft', 'ArrowRight', 'Tab', 'KeyA', 'KeyD')) A.sel = 1 - A.sel;
  else if (mouse.click && !clicked(B.x, B.y, B.w, B.h)) pick = 1;
  // (the pointer over a button picks it, so Enter after a hover does what the eye sees)
  if (mouse.x >= Y.x && mouse.x < Y.x + Y.w && mouse.y >= Y.y && mouse.y < Y.y + Y.h) A.sel = 0;
  else if (mouse.x >= N.x && mouse.x < N.x + N.w && mouse.y >= N.y && mouse.y < N.y + N.h) A.sel = 1;
  eat();
  if (pick != null) {
    ZASK.cur = null;
    const fn = pick === 0 ? A.onYes : A.onNo;
    try { if (fn) fn(); } catch (e) { console.warn('confirmask', e); }
  }
  return true;
}
function drawZAsk(now) {
  const A = ZASK.cur; if (!A) return;
  const g = window.GAME;
  // (a screen whose update is not wrapped here would never answer it: after a few silent frames it quietly closes, doing nothing)
  if (!g || g.menu !== A.menu || ++A.idle > 4) { ZASK.cur = null; return; }
  const B = zAskBox();
  ctx.save();
  ctx.fillStyle = 'rgba(6,6,14,0.7)'; ctx.fillRect(0, 0, VW, VH);
  drawIronFrame(B, '#3a2a1e', '#1a120c'); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 }, '#2e2218', '#18110b');
  goldTitle(A.title, VW / 2, B.y + 24, 12, now);
  let y = B.y + 42;
  // (each line shrinks to fit, never under 7 px, and is cut with an ellipsis if it is still too long)
  const fit = (str, big) => { const mw = B.w - 30; let L = String(str), sz = typeof fitSize === 'function' ? fitSize(L, mw, big, 7) : big; while (L.length > 4 && textW(L, sz) > mw) L = L.slice(0, -2) + '…'; return [L, sz]; };
  if (A.name) { const [L, sz] = fit(A.name, 9); petInk(L, VW / 2, y, A.nameCol || '#ffe9a8', sz, 'center'); y += 14; }
  for (const S of (A.lines || []).slice(0, 3)) { const [L, sz] = fit(S, 8); petInk(L, VW / 2, y, '#f0e6d2', sz, 'center'); y += 11; }
  popupButton(zAskBtn(0), now); popupButton(zAskBtn(1), now);
  ctx.restore();
}
// the panel draws over every menu, under the toasts
{ const base = drawToasts; drawToasts = (dt, ...a) => { try { drawZAsk(performance.now()); } catch (e) { ZASK.cur = null; } return base(dt, ...a); }; }
// the screens that can open it: while it is up their own update is skipped (this file loads last, so these wrap outermost)
{ const base = updateInventory; updateInventory = (game, m, ...a) => (zAskUpdate(game) ? undefined : base(game, m, ...a)); }
{ const base = updateGacha; updateGacha = (game, m, ...a) => (zAskUpdate(game) ? undefined : base(game, m, ...a)); }
{ const base = updateMarket; updateMarket = (game, m, ...a) => (zAskUpdate(game) ? undefined : base(game, m, ...a)); }
{ const base = updateStorage; updateStorage = (game, m, ...a) => (zAskUpdate(game) ? undefined : base(game, m, ...a)); }
// J3, the rest (2026-11-27): engraving (soulengrave.js) and Soul Frames (soulframes.js) open it from the card popup, inside the
// inventory (wrapped above; the popup is wrapped too in case another screen ever opens it); the fusion altar has its own screen
if (typeof updateCardPopup === 'function') { const base = updateCardPopup; updateCardPopup = (game, m, ...a) => (zAskUpdate(game) ? undefined : base(game, m, ...a)); }
// J3: FUSION. A merge with a card of rank A and up among those going in asks once here: the first press arms the altar as
// before (m.confirm), then this panel says what is made, the odds and what a failure costs. YES merges at once (the altar's own
// merge step runs, given one G press); NO disarms it. A Ki enhance, and merges of lower cards, keep the altar's press twice.
if (typeof updateFusion === 'function') { const base = updateFusion; updateFusion = (game, m, ...a) => {
  if (zAskUpdate(game)) return undefined;
  const was = m.confirm, r = base(game, m, ...a);
  if (was || m.confirm !== true || game.menu !== m) return r;
  const pr = game.profile, cards = (m.sel || []).map(u => pr.cards.find(c => c.uid === u)).filter(Boolean);
  if (cards.length < 2 || (typeof kiPlan === 'function' && kiPlan(cards)) || !cards.some(zAskRare)) return r;
  const fz = fuseCards(cards), fail = Math.round(mergeFail(fz.tier) * 100), cost = PROTECT_COST[fz.tier];
  const go = () => {
    // (the altar's own merge step, exactly as a second press would run it)
    m.confirm = true; pressed.add('KeyG');
    try { base(game, m, 0); } finally { pressed.delete('KeyG'); }
  };
  zAsk({ title: 'MERGE THESE CARDS?', name: cards.map(c => `${cardName(c)} (${RANKS[c.tier]})`).join(' + '), nameCol: '#ffe9a8',
    lines: [`They become ${fz.name}, rank ${RANKS[fz.tier]}. The cards that go in are used up.`,
      m.protect ? `${fail}% chance it fails: your protection (${cost} G) keeps the cards safe.` : `${fail}% chance it fails, and then the cards break. T: protection.`],
    yes: 'MERGE', no: 'NOT NOW', col: '#9fd8ff', onYes: go, onNo: () => { m.confirm = false; } });
  return r;
}; }
