'use strict';
// SOUL AWAKENING (2026-11-26, end game with Souls, step 1; the user: "Yes, start step 1"). Souls (bigsummon.js: melted spare
// cards) now have a lasting use: AWAKEN any card, even SSS+, up to five stars. Each star makes that card AW.per stronger: its
// spell's power and every passive it carries. ★5 gives the card a soft glow. The cost grows with the star and the rank:
// AW.cost(tier, star) Souls, so every card you hunt keeps feeding your favourites.
// c.aw = stars (0-5). Not for level cards (they grow by kills, hollowsoul.js) or fusions (they carry their parts).
// The card screen (inventory.js card popup) gets AWAKEN beside Details and Fuse (or press A): the first press says the star and
// the price, a second press within 4 s awakens. An awakened copy stands apart in your cards (its own stack) and is never a spare
// to melt.
const AW = { max: 5, per: 0.08, col: '#6affc0', gold: '#ffe08a', ask: 4000, cost: (t, n) => Math.round((50 + 25 * (t || 0)) * n * n) };
const awOk = c => !!(c && !c.fusion && !c.hl && SPECIES[c.sp]);
const awMul = c => 1 + AW.per * ((c && c.aw) || 0);

// ---- the numbers: a stronger spell and stronger passives
{
  const base = cardPassives;
  cardPassives = c => { const P = base(c); return c && c.aw && !c.fusion ? P.map(p => ({ ...p, mul: (p.mul || 1) * awMul(c) })) : P; };
  const bs = cardSpell;
  cardSpell = c => { const s = bs(c); if (s && c && c.aw && s.power) s.power = Math.max(1, Math.round(s.power * awMul(c))); return s; };
}
// an awakened copy is never a spare (bigsummon.js MELT)
{ const base = soulSpares; soulSpares = pr => base(pr).filter(c => !c.aw); }

// ---- the stars on the card: a little row of them along the bottom; ★5 adds a soft, still glow round the card
function awStars(c, x, y, w, h) {
  const n = c.aw || 0; if (!n) return;
  const s = Math.max(2.4, Math.min(5, w / 22)), gap = s * 2.3, cx = x + w / 2, cy = y + h - s * 2.2, rw = gap * n + s;
  if (n >= AW.max) { ctx.save(); ctx.shadowColor = 'rgba(255,232,150,0.9)'; ctx.shadowBlur = 7 * RES; ctx.strokeStyle = 'rgba(255,232,150,0.75)'; ctx.lineWidth = 1.2; rrect(ctx, x + 0.6, y + 0.6, w - 1.2, h - 1.2, Math.max(2, w / 24)); ctx.stroke(); ctx.restore(); }
  // (a small card's bottom holds its numbers: there a "★n" badge sits in the top-left corner instead)
  if (w < 70) { const col = n >= AW.max ? AW.gold : AW.col, bw = textW(String(n), 7) + 13; ctx.fillStyle = 'rgba(10,6,16,0.85)'; rrect(ctx, x + 1.5, y + 1.5, bw, 10, 4); ctx.fill(); awStar(x + 7, y + 6.5, 3.2, col); text(String(n), x + 11.5, y + 7, col, 7, 'left'); return; }
  ctx.fillStyle = 'rgba(10,6,16,0.78)'; rrect(ctx, cx - rw / 2, cy - s * 1.15, rw, s * 2.3, s * 1.1); ctx.fill();
  for (let i = 0; i < n; i++) awStar(cx - (n - 1) * gap / 2 + i * gap, cy, s, n >= AW.max ? AW.gold : AW.col);
}
function awStar(x, y, r, col) {
  ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}
{
  const df = drawCardFront;
  drawCardFront = (c, x0, y0, w0, h0, now, opt = {}) => { df(c, x0, y0, w0, h0, now, opt); if (c && c.aw && w0 >= 70 && !opt.small) awStars(c, x0, y0, w0, h0); };
  // (small cards go through drawTFCard, also called on its own by the card grid and the deck)
  const tf = drawTFCard;
  drawTFCard = (c, x, y, w, h, now, opt = {}) => { tf(c, x, y, w, h, now, opt); if (c && c.aw) awStars(c, x, y, w, h); };
  const dt = drawCardTile;
  drawCardTile = (c, x, y, w, h, now, opt = {}) => { dt(c, x, y, w, h, now, opt); if (c && c.aw) awStars(c, x, y, w, h); };
}

// ---- the card screen: AWAKEN beside Details and Fuse
function awButton(pr, c, m) {
  const n = (c.aw || 0) + 1, armed = m.awAsk && m.awAsk.uid === c.uid && performance.now() - m.awAsk.at < AW.ask;
  return { label: (c.aw || 0) >= AW.max ? '★5 MAX' : armed ? `${AW.cost(c.tier, n)}✦?` : 'Awaken', act: 'awaken', col: AW.col, primary: armed, hint: 'A' };
}
{
  const base = cardPopupButtons;
  cardPopupButtons = (pr, c, m) => {
    const B = base(pr, c, m); if (!awOk(c) || m.details) return B;
    const d = B.find(b => b.act === 'details'), f = B.find(b => b.act === 'merge'); if (!d || !f) return B;
    const W = f.x + f.w - d.x, w3 = (W - 8) / 3;
    d.w = w3; f.x = d.x + w3 + 4; f.w = w3;
    B.push({ ...awButton(pr, c, m), x: f.x + w3 + 4, y: d.y, w: w3, h: d.h });
    return B;
  };
}
function awAwaken(game, m, c) {
  const pr = game.profile, n = (c.aw || 0) + 1, cost = AW.cost(c.tier, n), now = performance.now();
  if ((c.aw || 0) >= AW.max) { game.toast(`${cardName(c)} is fully awakened (★5)`, AW.gold); return; }
  // J3: rank A and up (with the Souls in hand) asks once, in a clear panel (confirmask.js); YES arms the old ask and goes on
  if ((pr.souls || 0) >= cost && typeof zAskRare === 'function' && zAskRare(c) && !(m.awAsk && m.awAsk.uid === c.uid && now - m.awAsk.at < AW.ask)) {
    m.awAsk = null;
    zAsk({ title: 'AWAKEN THIS CARD?', name: `${cardName(c)} to ★${n}`, nameCol: AW.gold, lines: [`It costs ${cost} Souls (you have ${pr.souls || 0}).`, 'Souls spent on it do not come back.'], yes: 'AWAKEN', no: 'NOT NOW', col: AW.col,
      onYes: () => { m.awAsk = { uid: c.uid, at: performance.now() }; awAwaken(game, m, c); } });
    return;
  }
  if (!(m.awAsk && m.awAsk.uid === c.uid && now - m.awAsk.at < AW.ask)) {
    m.awAsk = { uid: c.uid, at: now };
    game.toast((pr.souls || 0) >= cost ? `Awaken ${cardName(c)} to ★${n} for ${cost} Souls (you have ${pr.souls || 0})? Press again` : `★${n} costs ${cost} Souls (you have ${pr.souls || 0}): melt spares at the summon machine`, (pr.souls || 0) >= cost ? AW.col : '#ff8a8a');
    return;
  }
  m.awAsk = null;
  if ((pr.souls || 0) < cost) { game.toast(`★${n} costs ${cost} Souls (you have ${pr.souls || 0})`, '#ff8a8a'); return; }
  pr.souls -= cost; c.aw = n;
  if (game.refreshPlayer) game.refreshPlayer();
  m.open = cardStacks(pr).findIndex(st => st.cards.includes(c)); m.awFx = now;
  if (typeof cueNote === 'function' && !(typeof SET !== 'undefined' && SET.chimes === false) && SFX.audio) { const A = SFX.audio(); if (A) (n >= AW.max ? [523, 659, 784, 880] : [659, 784]).forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.15, 0.045)); }
  game.toast(n >= AW.max ? `${cardName(c)} is fully awakened: ★5, +${Math.round(AW.per * n * 100)}% power` : `${cardName(c)} awakened to ★${n}: +${Math.round(AW.per * n * 100)}% power`, n >= AW.max ? AW.gold : AW.col);
  game.save();
}
{
  const base = updateCardPopup;
  updateCardPopup = (game, m) => {
    const st = m.open != null && cardStacks(game.profile)[m.open], c = st && st.c;
    if (awOk(c) && !m.details) {
      const b = cardPopupButtons(game.profile, c, m).find(x => x.act === 'awaken');
      if (b && (clicked(b.x, b.y, b.w, b.h) || hit('KeyA'))) { awAwaken(game, m, c); return; }
    }
    return base(game, m);
  };
  const dp = drawCardPopup;
  drawCardPopup = (game, m, c, now) => {
    dp(game, m, c, now);
    if (!awOk(c)) return;
    if (!m.details) { const n = c.aw || 0; text(n >= AW.max ? '★★★★★ fully awakened' : `★${n}/${AW.max} · next star ${AW.cost(c.tier, n + 1)} Souls`, POP.bx + POP.bw / 2, POP.y + 40, n ? AW.gold : '#9fd8c0', 7); }
    const t = m.awFx ? now - m.awFx : 1e9; if (t > 1000) return;
    const k = t / 1000, cx = POP.x + POP.W / 2, cy = POP.y + POP.H * 0.45;
    ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = (c.aw || 0) >= AW.max ? AW.gold : AW.col; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, 20 + k * 70, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + k; awStar(cx + Math.cos(a) * (14 + k * 60), cy + Math.sin(a) * (14 + k * 60) - k * 10, 2.4, AW.gold); }
    ctx.restore();
  };
}
