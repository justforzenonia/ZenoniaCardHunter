'use strict';
// LOCKS EVERYWHERE (2026-12-27, the user: "add a lock to cards and gears, locked cards alway show up first in equip list whether it card tab or
// sliding through selection of card, locked cards are always at the top or beginning of the list and they cant be sold if locked in any way").
//   The locks themselves: pr.deckLock (cards, deckplus.js deckLockToggle) and pr.gearLock (gear, invextras.js gearLockToggle); L on a keyboard.
//   Here: a LOCK button to tap (the CHARACTER page's top left on BAG and CARDS, and in a card's own window), and locked things first in every
//   list: the card grid, the deck scroll, the slide picker, merging, the partner's cards, the bag, Storage. Not sold: see each seller's own check.
const LOCKS = { btn: { x: 336, y: 62, w: 62, h: 15 } };
const lockFirst = (L, on) => { if (!L.some(on)) return L; return [...L.filter(on), ...L.filter(x => !on(x))]; };
{
  const sc = sortedCards; sortedCards = pr => { const k = (pr && pr.deckLock) || []; return k.length ? lockFirst(sc(pr), c => k.includes(c.uid)) : sc(pr); };
  const sg = sortedGear; sortedGear = (pr, slot) => { const k = (pr && pr.gearLock) || []; return k.length ? lockFirst(sg(pr, slot), g => k.includes(g.uid)) : sg(pr, slot); };
  const tl = tfList; tfList = (pr, m) => { const k = (pr && pr.deckLock) || []; return k.length ? lockFirst(tl(pr, m), st => st.cards.some(c => k.includes(c.uid))) : tl(pr, m); };
  const sr = storageRows; storageRows = (pr, tab, q) => { const k = (tab === 0 ? pr.deckLock : pr.gearLock) || []; return k.length ? lockFirst(sr(pr, tab, q), r => k.includes(r.ref.uid)) : sr(pr, tab, q); };
}
// the thing the button would lock: the chosen piece on BAG, the last card touched on CARDS
function lockPick(game, m) {
  const pr = game.profile; if (!pr || !m || m.type !== 'inv' || m.open != null || m.picker || m.circuit || m.fillSlot != null || m.placeCard) return null;
  if (m.tab === 'bag' && (!m.slotFilter || GEAR_SLOTS.includes(m.slotFilter))) { const g = sortedGear(pr, m.slotFilter)[m.cur]; return g ? { g, on: gearLocked(pr, g) } : null; }
  if (m.tab === 'cards' && m.touched) { const st = cardStacks(pr)[m.cur]; return st ? { st, on: st.cards.some(c => cardLocked(pr, c)) } : null; }
  return null;
}
// lock or unlock it, and keep it chosen where it now stands
function lockDo(game, m, K) {
  const pr = game.profile; m.confirm = null;
  if (K.g) { gearLockToggle(game, K.g); m.cur = Math.max(0, sortedGear(pr, m.slotFilter).indexOf(K.g)); keepVisible(m, BAG_GRID.cols, BAG_GRID.rows); return; }
  deckLockToggle(game, K.st.c.uid); const i = Math.max(0, cardStacks(pr).findIndex(s => s.cards.some(c => c.uid === K.st.c.uid)));
  if (m.open != null) m.open = i; m.cur = i; keepVisible(m, CARD_GRID.cols, CARD_GRID.rows);
}
const lockPopBtn = () => ({ x: POP.bx, y: 246, w: POP.bw, h: 18 });   // (under every button a card's window has, 237 at most, over its Esc line)
{
  const ui = updateInventory;
  updateInventory = (game, m, ...a) => {
    if ((typeof ZASK !== 'undefined' && ZASK.cur) || AS.ui || m.findOn || !game.profile) return ui(game, m, ...a);
    const K = lockPick(game, m), B = LOCKS.btn;
    if (K && (clicked(B.x, B.y, B.w, B.h) || hit('KeyL'))) { consume('KeyL'); mouse.click = false; lockDo(game, m, K); return; }
    if (m.type === 'inv' && m.open != null && !m.details) {
      const st = cardStacks(game.profile)[m.open], P = st && lockPopBtn(st.c);
      if (st && (clicked(P.x, P.y, P.w, P.h) || hit('KeyL'))) { consume('KeyL'); mouse.click = false; lockDo(game, m, { st }); return; }
    }
    return ui(game, m, ...a);
  };
  const di = drawInventory;
  drawInventory = (game, m, now, ...a) => {
    const r = di(game, m, now, ...a), K = lockPick(game, m); if (!K) return r; const B = LOCKS.btn, hov = hovered(B.x, B.y, B.w, B.h);
    ctx.save(); ctx.fillStyle = hov ? '#5a4630' : '#3a2618'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill();
    ctx.strokeStyle = K.on ? '#ffd860' : 'rgba(200,170,110,0.55)'; ctx.lineWidth = 1; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.stroke();
    drawLockMark(B.x + 6, B.y + 3); petInk(K.on ? 'UNLOCK' : 'LOCK', B.x + 18 + (B.w - 22) / 2, B.y + 8, K.on ? '#ffe9a8' : '#e8dcc0', 7, 'center'); ctx.restore(); return r;
  };
  const dp = drawCardPopup;
  drawCardPopup = (game, m, c, now) => {
    const r = dp(game, m, c, now); if (!c || m.details || !game.profile) return r;
    const on = (m.stack ? m.stack.cards : [c]).some(x => cardLocked(game.profile, x)), B = lockPopBtn(c);
    popupButton({ ...B, label: on ? 'Locked · tap to unlock' : 'Lock (never sold)', col: '#ffd860', primary: on, hint: 'L' }, now); return r;
  };
  // the padlock on the slide picker's cards
  const pk = drawPicker;
  drawPicker = (game, m, now) => {
    const r = pk(game, m, now), pr = game.profile, p = m.picker; if (!p || !(pr.deckLock || []).length) return r;
    const L = pickerList(pr, m); for (let i = 0; i < L.length; i++) { const d = i - p.pos; if (Math.abs(d) < 3 && L[i].cards.some(c => cardLocked(pr, c))) { const R = pickerRect(d); drawLockMark(R.x + 4, R.y + 4); } } return r;
  };
}
