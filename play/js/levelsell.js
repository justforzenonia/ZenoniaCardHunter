'use strict';
// SELL A LEVEL CARD FOR SOULS (2026-11-26, the user: "these cards are 1 of a kind i want to give it the ability to grow
// infinitely on sell for souls of accumulated lvls worth"; they chose "reborn at LV 1"). A level card (hollowsoul.js, c.hl:
// the Goddesses, the Thank You card, Star, Moon, Twilight) still levels for ever. Now it can also be SOLD for Souls worth
// every kill it has gathered: LSELL.souls(L, k). It is not lost, because each one is one of a kind: it is REBORN at LV 1 in
// the same slot, keeping its stars, engraving and kind, and counts its rebirths (c.hl.reborn). Then it grows again.
// The card screen's Discard button becomes "Sell for N Souls" (or press X), and a second press within 4 s sells it. X on the
// card grid does the same.
const LSELL = { per: 5, minLv: 2, ask: 4000, col: '#6affc0' };
// every kill it took to reach level L (100 for LV 2, 200 more for LV 3 ..., capped at 500 a level: hollowsoul.js HSOUL.need) plus the
// kills toward the next, one Soul per LSELL.per (LIST2 decision 5, 2026-11-28: the same capped curve endgaterows.js uses)
const lsKills = (L, k) => (typeof hsoulTotal === 'function' ? hsoulTotal(L) : 50 * L * (L - 1)) + (k || 0);
LSELL.souls = (L, k) => Math.floor(lsKills(L, k) / LSELL.per);
const lsWorth = c => c && c.hl ? LSELL.souls(c.hl.lv || 1, c.hl.k) : 0;
const lsArmed = (m, c) => !!(m.lsAsk && m.lsAsk.uid === c.uid && performance.now() - m.lsAsk.at < LSELL.ask);
function lsSell(game, m, c) {
  const pr = game.profile, H = c.hl, L = H.lv || 1, n = lsWorth(c);
  if (L < LSELL.minLv) { game.toast(`${cardName(c)} must reach LV ${LSELL.minLv} before it can be sold for Souls`, '#c9c1a8'); return; }
  // J3: rank A and up asks once, in a clear panel (confirmask.js); YES arms the old ask and goes on
  if (!lsArmed(m, c) && typeof zAskRare === 'function' && zAskRare(c)) {
    zAsk({ title: 'SELL FOR SOULS?', name: `${cardName(c)} · LV ${L}`, nameCol: LSELL.col, lines: [`You get ${n} Souls. It is reborn at LV 1 and grows again.`, 'Its levels do not come back.'], yes: 'SELL', no: 'KEEP', col: LSELL.col,
      onYes: () => { m.lsAsk = { uid: c.uid, at: performance.now() }; lsSell(game, m, c); } });
    return;
  }
  if (!lsArmed(m, c)) { m.lsAsk = { uid: c.uid, at: performance.now() }; game.toast(`Sell ${cardName(c)} for ${n} Souls? It is reborn at LV 1 and grows again. Press again`, LSELL.col); return; }
  m.lsAsk = null;
  pr.souls = (pr.souls || 0) + n;
  H.reborn = (H.reborn || 0) + 1; H.soldSouls = (H.soldSouls || 0) + n; H.best = Math.max(H.best || 0, L);
  H.lv = 1; H.k = 0; c.tier = hsoulTier(1);
  if (game.refreshPlayer) game.refreshPlayer();
  m.lsFx = performance.now(); m.lsFxN = n;
  if (typeof cueNote === 'function' && !(typeof SET !== 'undefined' && SET.chimes === false) && SFX.audio) { const A = SFX.audio(); if (A) [784, 659, 523, 659, 784].forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.13, 0.04)); }
  game.toast(`${cardName(c)} is reborn at LV 1: +${n} Souls (${pr.souls}). Rebirth ${H.reborn}`, LSELL.col);
  game.save();
}
// ---- the card screen: Discard becomes Sell
{
  const base = cardPopupButtons;
  cardPopupButtons = (pr, c, m) => {
    const B = base(pr, c, m); if (!c || !c.hl || m.details) return B;
    const d = B.find(b => b.act === 'discard'); if (!d) return B;
    const n = lsWorth(c), ok = (c.hl.lv || 1) >= LSELL.minLv, armed = ok && lsArmed(m, c);
    Object.assign(d, { label: !ok ? `Sell (from LV ${LSELL.minLv})` : armed ? `Again: +${n} Souls` : `Sell for ${n} Souls`, act: 'lssell', col: LSELL.col, danger: false, armed, primary: armed, hint: 'X' });
    return B;
  };
}
{
  const base = updateCardPopup;
  updateCardPopup = (game, m) => {
    const st = m.open != null && cardStacks(game.profile)[m.open], c = st && st.c;
    if (c && c.hl && !m.details) {
      const b = cardPopupButtons(game.profile, c, m).find(x => x.act === 'lssell');
      if (b && (clicked(b.x, b.y, b.w, b.h) || hit('KeyX', 'Delete'))) { lsSell(game, m, c); m.confirm = null; return; }
    }
    return base(game, m);
  };
  const dp = drawCardPopup;
  drawCardPopup = (game, m, c, now) => {
    dp(game, m, c, now);
    if (!c || !c.hl) return;
    if (!m.details) {
      // (two lines in the empty space over the first heading)
      const H = c.hl, B = cardPopupButtons(game.profile, c, m), b = B.find(x => x.act === 'lssell'), hd = B.find(x => x.head);
      if (b && hd) {
        const s2 = H.reborn ? `Reborn ${H.reborn}x · best LV ${H.best} · ${H.soldSouls} Souls so far` : 'One of a kind: it is never lost';
        text('Sell: Souls for every kill, reborn at LV 1', POP.bx + POP.bw / 2, hd.y - 26, LSELL.col, 7);
        text(s2, POP.bx + POP.bw / 2, hd.y - 15, '#d8f4e8', 7);
      }
    }
    const t = m.lsFx ? now - m.lsFx : 1e9; if (t > 1400) return;
    // a soft ring folds in and a few green Souls rise from the card
    const k = t / 1400, cx = POP.x + POP.W / 2, cy = POP.y + POP.H * 0.45;
    ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = LSELL.col; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, 90 * (1 - k) + 10, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; if (typeof mailSoulIcon === 'function') mailSoulIcon(cx + Math.cos(a) * 26, cy + Math.sin(a) * 14 - k * 40, 4); }
    text(`+${m.lsFxN} Souls`, cx, cy - 30 - k * 20, LSELL.col, 9);
    ctx.restore();
  };
}
// ---- the card grid: X on a level card asks to sell it too (never the old gold sale, which threw the card away)
{
  const base = updateCardsTab;
  updateCardsTab = (game, m) => {
    const st = cardStacks(game.profile)[m.cur], c = st && st.c;
    if (c && c.hl && m.touched && m.fillSlot == null && hit('KeyX', 'Delete')) { pressed.delete('KeyX'); pressed.delete('Delete'); lsSell(game, m, c); m.confirm = null; }
    return base(game, m);
  };
}
// ---- the card's info line and the back of the card say so
{
  const base = hsoulInfo;
  hsoulInfo = c => `${base(c)} Sell it for Souls (${lsWorth(c)} now, worth every kill it gathered) and it is reborn at LV 1 to grow again${c.hl.reborn ? `; reborn ${c.hl.reborn} time${c.hl.reborn > 1 ? 's' : ''} so far, best LV ${c.hl.best}` : ''}.`;
}
