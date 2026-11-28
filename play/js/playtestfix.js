'use strict';
// PHONE PLAYTEST FIXES (2026-11-28; the user sent a playtest list, then "1-12, BUILD IT"). In one file so nobody else's files change:
//   6  SUMMON RESULTS: once the cards have flipped, a click or tap on one opens it big with its spell and passives (any key,
//      click or tap closes it). Enter / Space / Esc, or a tap away from the cards, go back to the machine as before.
//   7  AUTO BEST on the DECK page (the Magic Circuit): a button beside the element chips fills the deck with your strongest
//      cards, keeping the cards on Q / E / R and locked cards (deckplus.js bestDeck's rule; level cards left out). U undoes it.
//   11 THE ☰ MENU CORNER at the bottom right is not drawn on touch screens: touch.js already ignores taps there (it lies
//      under ATTACK), so it was a button that did nothing. ☰ at the top left opens the menu on phones.

// ---------------------------------------------------------------- 6: tap a summoned card to see it
const SPEEK = { card: { w: 150, h: 220 }, panel: { w: 260, h: 230 } };
// where each card of the reveal rests (the same layout as gacha.js drawSummonReveal, without the bob)
function speekRects(m) {
  const V = REVEAL, R = m.results || [], n = R.length, S = n > 1 ? V.small : V.big, cols = n > 1 ? V.cols : 1, W = S.w, H = S.h, gapX = S.gapX || 0, gapY = S.gapY || 0;
  const gx0 = VW / 2 - (cols * (W + gapX) - gapX) / 2, gy0 = S.y;
  return R.map((c, i) => ({ c, x: gx0 + (i % cols) * (W + gapX), y: gy0 + Math.floor(i / cols) * (H + gapY), w: W, h: H }));
}
{
  const base = updateGacha;
  updateGacha = (game, m, dt) => {
    try {
      if (m.peek) {
        m.t += dt;
        if (mouse.click || hit('Enter', 'Space', 'Escape', 'KeyJ', 'KeyF')) { mouse.click = false; consume('Enter'); consume('Space'); consume('Escape'); m.peek = null; }
        return;
      }
      if (m.results && !m.allView && mouse.click && m.t > 300) {
        const done = m.t > m.intro + REVEAL.flipAt + m.results.length * REVEAL.flipEach + 500;
        if (done) for (const R of speekRects(m)) if (mouse.x >= R.x && mouse.x < R.x + R.w && mouse.y >= R.y - 3 && mouse.y < R.y + R.h + 3) { mouse.click = false; m.peek = { c: R.c, at: performance.now() }; return; }
      }
    } catch (e) { m.peek = null; }
    return base(game, m, dt);
  };
}
{
  const base = drawGacha;
  drawGacha = (game, m, now) => {
    const r = base(game, m, now);
    const P = m.peek; if (!P || !P.c) return r;
    try {
      const k = Math.min(1, (performance.now() - P.at) / 180), C = SPEEK.card, Pn = SPEEK.panel, gap = 14, total = C.w + gap + Pn.w, x0 = VW / 2 - total / 2;
      ctx.save(); ctx.globalAlpha = k;
      ctx.fillStyle = 'rgba(8,5,14,0.78)'; ctx.fillRect(0, 0, VW, VH);
      drawCardFlip(P.c, x0 + C.w / 2, VH / 2 - 4, C.w, C.h, 1, now);
      drawCardDetails(P.c, x0 + C.w + gap, VH / 2 - Pn.h / 2 - 4, Pn.w, Pn.h, now);
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; rrect(ctx, VW / 2 - 90, VH - 20, 180, 14, 5); ctx.fill();
      text('Tap or press any key to go back', VW / 2, VH - 13, '#ffe9a8', 7);
      ctx.restore();
    } catch (e) { m.peek = null; }
    return r;
  };
}
// a hint under the cards once they have all turned
{
  const base = drawGacha;
  drawGacha = (game, m, now) => {
    const r = base(game, m, now);
    try {
      if (m.results && !m.peek && !m.allView && m.t > m.intro + REVEAL.flipAt + m.results.length * REVEAL.flipEach + 500) {
        const s = typeof TOUCH === 'object' && TOUCH.on ? 'Tap a card to see it · tap away to go on' : 'Click a card to see it · Enter to go on', w = textW(s, 7) + 16;
        ctx.fillStyle = 'rgba(0,0,0,0.62)'; rrect(ctx, VW / 2 - w / 2, VH - 21, w, 14, 5); ctx.fill();
        text(s, VW / 2, VH - 14, '#ffe9a8', 7);
      }
    } catch (e) {}
    return r;
  };
}

// ---------------------------------------------------------------- 7: AUTO BEST on the Magic Circuit page
const ABEST = () => ({ x: PAGE_R.x + PAGE_R.w - 13 - 50, y: 85, w: 50, h: 15 });
function abestFill(game, m) {
  const pr = game.profile, max = deckMax(pr), keep = deckKeep(pr).filter(u => { const c = pr.cards.find(x => x.uid === u); return c && !c.hl; });
  const score = c => (c.tier || 0) * 1000 + cardPassives(c).length * 100 + ((cardSpell(c) || {}).power || 0) / 10;
  const kinds = new Set(keep.map(u => (pr.cards.find(c => c.uid === u) || {}).sp)), deck = keep.slice();
  for (const c of pr.cards.filter(c => c && !c.fusion && !c.hl && !deck.includes(c.uid)).sort((a, b) => score(b) - score(a))) {
    if (deck.length >= max) break; if (kinds.has(c.sp)) continue; kinds.add(c.sp); deck.push(c.uid);
  }
  const same = deck.length === pr.deck.length && deck.every(u => pr.deck.includes(u));
  if (same) { game.toast('Your deck is already your best', '#8fffd0'); return; }
  // (the undo step is kept by deckplus.js's updateInventory wrapper, which sees the deck change)
  pr.deck = deck; if (typeof deckSynCache !== 'undefined') deckSynCache = { key: null };
  game.save(); if (game.refreshPlayer) game.refreshPlayer();
  if (m.circuit) m.circuit.cur = Math.min(pr.deck.length, max - 1);
  game.toast(`Best deck: ${deck.length} strongest cards in, your spell keys${(pr.deckLock || []).length ? ' and locked cards' : ''} kept (U: undo)`, '#8fffd0');
}
{
  const base = updateCircuit;
  updateCircuit = (game, m) => {
    try {
      const B = ABEST();
      if (!m.circuit.pass && !m.circuit.list && clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; abestFill(game, m); return; }
    } catch (e) {}
    return base(game, m);
  };
}
{
  const base = drawCircuit;
  drawCircuit = (game, m, now) => {
    const r = base(game, m, now);
    try {
      if (!m.circuit || m.circuit.pass || m.circuit.list) return r;
      const B = ABEST(), hov = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
      ctx.fillStyle = hov ? 'rgba(40,110,80,0.95)' : 'rgba(24,70,52,0.92)'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill();
      ctx.strokeStyle = hov ? '#b8ffd8' : 'rgba(143,255,208,0.75)'; ctx.lineWidth = 0.8; rrect(ctx, B.x + 0.4, B.y + 0.4, B.w - 0.8, B.h - 0.8, 4); ctx.stroke();
      text('★ AUTO BEST', B.x + B.w / 2, B.y + B.h / 2 + 0.4, '#e8fff2', 7);
    } catch (e) {}
    return r;
  };
}

// ---------------------------------------------------------------- 11: no dead ☰ Menu corner on touch screens
{
  const base = drawMenuCorner;
  drawMenuCorner = now => { if (typeof TOUCH === 'object' && TOUCH.on) return; return base(now); };
}
