'use strict';
// SOUL FRAMES (2026-11-27, end game with Souls; the user picked from a mock-up: Soul Jade, Echo Frost and Engraved Violet,
// bought PER CARD). The approved card frames, recoloured (no new art): a card's frame (big and mini) can wear a colour bought
// for that card with Souls. A card keeps every colour bought for it (c.skinOwn) and wears one (c.skin); switching between
// owned colours or back to the normal look is free. The CARD BACK is not tied to one card (summons, the shrine, letters), so
// its colour is one choice for the whole game, bought once each in the same shop: pr.backOwn, pr.backSkin.
// The card screen gets FRAME (or K) beside Awaken and Engrave. The page previews the colour on the card as you move.
// Not for level cards (their pixel frames are their own). A card with a bought colour stands apart in your cards and is never
// a spare to melt.
const SKIN = { back: 1500, ask: 4000, col: '#6affc0', list: [
  { id: 'jade', name: 'Soul Jade', col: '#6affc0', cost: 800, f: 'sepia(0.7) hue-rotate(95deg) saturate(1.3)', b: 'hue-rotate(-75deg) saturate(1.1)' },
  { id: 'frost', name: 'Echo Frost', col: '#9fe8ff', cost: 800, f: 'sepia(0.7) hue-rotate(160deg) saturate(0.7) brightness(1.2)', b: 'saturate(0.45) brightness(1.3)' },
  { id: 'violet', name: 'Engraved Violet', col: '#c8a0ff', cost: 1200, f: 'sepia(0.7) hue-rotate(230deg) saturate(1.2)', b: 'hue-rotate(45deg) saturate(1.1)' },
] };
const skinOf = id => SKIN.list.find(s => s.id === id) || null;
const skinOk = c => !!(c && !c.hl && !c.fusion && SPECIES[c.sp]);

// ---- drawing: the frame images (and only them) take the colour's filter while that card is drawn
let SKIN_F = null, SKIN_PV = null;
const SKIN_IMGS = new Set();
function skinImgs() {
  if (!SKIN_IMGS.size) for (const n of ['common', 'rare', 'epic', 'legend']) { SKIN_IMGS.add(img(`assets/card_frame_${n}.png`)); SKIN_IMGS.add(img(`assets/mini_frame_${n}.png`)); }
  return SKIN_IMGS;
}
// (on the prototype: an own drawImage set on ctx was put back by something else)
{
  const P = CanvasRenderingContext2D.prototype, di = P.drawImage;
  P.drawImage = function (im, ...a) {
    if (SKIN_F && skinImgs().has(im)) { this.save(); this.filter = SKIN_F; const r = di.call(this, im, ...a); this.restore(); return r; }
    return di.call(this, im, ...a);
  };
}
function withSkin(c, fn) {
  const pv = SKIN_PV && c && SKIN_PV.uid === c.uid ? SKIN_PV : null, s = pv ? skinOf(pv.id) : c && skinOk(c) ? skinOf(c.skin) : null, prev = SKIN_F;
  SKIN_F = s ? s.f : null;
  try { return fn(); } finally { SKIN_F = prev; }
}
{ const b = drawCardFrameArt; drawCardFrameArt = (c, ...a) => withSkin(c, () => b(c, ...a)); }
{ const b = drawMiniFrameArt; drawMiniFrameArt = (c, ...a) => withSkin(c, () => b(c, ...a)); }
// the card back: the game-wide colour (or the one being previewed)
{
  const b = drawCardBack;
  drawCardBack = (...a) => {
    const pr = window.GAME && GAME.profile, id = SKIN_PV && SKIN_PV.back !== undefined ? SKIN_PV.back : pr && pr.backSkin, s = skinOf(id);
    if (!s) return b(...a);
    ctx.save(); ctx.filter = s.b; const r = b(...a); ctx.restore(); return r;
  };
}
// a card with a bought colour is never a spare (bigsummon.js MELT)
{ const base = soulSpares; soulSpares = pr => base(pr).filter(c => !c.skin && !(c.skinOwn && c.skinOwn.length)); }

// ---- the card screen: Awaken | Engrave | Frame
{
  const base = cardPopupButtons;
  cardPopupButtons = (pr, c, m) => {
    const B = base(pr, c, m); if (!skinOk(c) || m.details) return B;
    const a = B.find(b => b.act === 'awaken'), e = B.find(b => b.act === 'engrave'); if (!a || !e) return B;
    const W = e.x + e.w - a.x, w3 = (W - 8) / 3;
    a.w = w3; e.x = a.x + w3 + 4; e.w = w3; e.label = e.label.replace('…', '');
    B.push({ label: 'Frame', act: 'skin', col: (skinOf(c.skin) || SKIN).col, x: e.x + w3 + 4, y: a.y, w: w3, h: a.h, hint: 'K' });
    return B;
  };
}
// the card the colour goes on: the copy you use (deck, key, fusion), else the first
const skinTarget = (pr, st) => st.cards.find(x => inUse(pr, x)) || st.c;
function skinRows(pr, c) {
  const own = c.skinOwn || [], bown = pr.backOwn || [];
  return [
    { k: 'frame', id: null, name: 'Normal frame', right: !c.skin ? 'WEARING' : 'FREE', on: !c.skin },
    ...SKIN.list.map(s => ({ k: 'frame', id: s.id, s, name: s.name, right: c.skin === s.id ? 'WEARING' : own.includes(s.id) ? 'WEAR' : `${s.cost}✦`, on: c.skin === s.id, own: own.includes(s.id) })),
    { k: 'back', id: null, name: 'Normal back', right: !pr.backSkin ? 'ON' : 'FREE', on: !pr.backSkin },
    ...SKIN.list.map(s => ({ k: 'back', id: s.id, s, name: `${s.name} back`, right: pr.backSkin === s.id ? 'ON' : bown.includes(s.id) ? 'WEAR' : `${SKIN.back}✦`, on: pr.backSkin === s.id, own: bown.includes(s.id) })),
  ];
}
function skinAct(game, m, c, R) {
  const pr = game.profile, now = performance.now(), sure = m.skin.ask && m.skin.ask.row === m.skin.cur && now - m.skin.ask.at < SKIN.ask;
  const chime = notes => { if (typeof cueNote === 'function' && !(typeof SET !== 'undefined' && SET.chimes === false) && SFX.audio) { const A = SFX.audio(); if (A) notes.forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.15, 0.04)); } };
  const done = msg => { m.skin.ask = null; m.skin.fx = now; chime([659, 784]); game.toast(msg, (R.s || SKIN).col); const i = cardStacks(pr).findIndex(s => s.cards.includes(c)); m.open = i >= 0 ? i : null; game.save(); };
  // J3 (2026-11-27): on the page of a card of rank A and up, a purchase asks once in the confirm panel (confirmask.js zAsk);
  // below A, press twice as before. Switching between owned colours stays free and instant.
  const rare = typeof zAsk === 'function' && typeof zAskRare === 'function' && zAskRare(c);
  const panel = (title, lines, go) => { m.skin.ask = null; zAsk({ title, name: `${cardName(c)} (rank ${RANKS[c.tier]})`, nameCol: RANK_COL[c.tier] === 'rainbow' ? '#ffe9a8' : RANK_COL[c.tier], lines, yes: 'BUY', no: 'NOT NOW', col: R.s.col, onYes: go }); };
  if (R.on) { game.toast(R.k === 'back' ? 'Your card backs already wear this' : `${cardName(c)} already wears this`, '#c9c1a8'); return; }
  if (R.k === 'frame') {
    if (!R.id) { delete c.skin; return done(`${cardName(c)} wears its normal frame (its colours stay bought)`); }
    if (R.own) { c.skin = R.id; return done(`${cardName(c)} now wears ${R.s.name}`); }
    if ((pr.souls || 0) < R.s.cost) { game.toast(`${R.s.name} costs ${R.s.cost} Souls (you have ${pr.souls || 0})`, '#ff8a8a'); return; }
    const go = () => { pr.souls -= R.s.cost; c.skinOwn = [...(c.skinOwn || []), R.id]; c.skin = R.id; chime([523, 659, 784]); done(`${cardName(c)} now wears ${R.s.name}`); };
    if (rare) return panel('BUY THIS FRAME?', [`${R.s.name} for this card, ${R.s.cost} Souls (you have ${pr.souls || 0}).`, 'It stays bought for this card. Souls spent do not come back.'], go);
    if (!sure) { m.skin.ask = { row: m.skin.cur, at: now }; game.toast(`Buy ${R.s.name} for ${cardName(c)} for ${R.s.cost} Souls? Press again`, R.s.col); return; }
    return go();
  }
  if (!R.id) { delete pr.backSkin; return done('Your card backs are back to normal'); }
  if (R.own) { pr.backSkin = R.id; return done(`Every card back now wears ${R.s.name}`); }
  if ((pr.souls || 0) < SKIN.back) { game.toast(`A ${R.s.name} back costs ${SKIN.back} Souls (you have ${pr.souls || 0})`, '#ff8a8a'); return; }
  const go = () => { pr.souls -= SKIN.back; pr.backOwn = [...(pr.backOwn || []), R.id]; pr.backSkin = R.id; chime([523, 659, 784]); done(`Every card back now wears ${R.s.name}`); };
  if (rare) return panel('BUY THIS CARD BACK?', [`The ${R.s.name} back for every card, ${SKIN.back} Souls (you have ${pr.souls || 0}).`, 'It stays bought. Souls spent do not come back.'], go);
  if (!sure) { m.skin.ask = { row: m.skin.cur, at: now }; game.toast(`Buy the ${R.s.name} card back for ${SKIN.back} Souls? Every card back wears it. Press again`, R.s.col); return; }
  go();
}
const SKP = () => ({ x: POP.bx - 9, y: POP.y, w: POP.bw + 18, h: POP.ph });
const skinRowY = i => SKP().y + 40 + i * 17 + (i >= 4 ? 22 : 0);
function updateSkin(game, m, c) {
  const pr = game.profile, rows = skinRows(pr, c), S = m.skin, k = navInput(), P = SKP();
  if (k.back || hit('KeyK')) { m.skin = null; return; }
  if (k.u) S.cur = Math.max(0, S.cur - 1); if (k.d) S.cur = Math.min(rows.length - 1, S.cur + 1);
  let ok = k.ok;
  for (let i = 0; i < rows.length; i++) if (clicked(P.x + 8, skinRowY(i) - 7, P.w - 16, 15)) { if (S.cur === i) ok = true; S.cur = i; }
  if (mouse.click && !clicked(P.x, P.y, P.w, P.h) && !clicked(POP.x, POP.y, POP.W, POP.H)) { m.skin = null; return; }
  if (ok) skinAct(game, m, c, rows[S.cur]);
}
function drawSkin(game, m, c, now) {
  const pr = game.profile, rows = skinRows(pr, c), S = m.skin, P = SKP();
  popupPanel(P.x, P.y, P.w, P.h, SKIN.col, now);
  text('SOUL FRAMES', P.x + P.w / 2, P.y + 15, '#d8fff0', 8);
  text(`${cardName(c)}'s frame`, P.x + 12, P.y + 30, '#9aa4b8', 7, 'left');
  text('Card back (every card)', P.x + 12, skinRowY(4) - 14, '#9aa4b8', 7, 'left');
  rows.forEach((R, i) => {
    const y = skinRowY(i), sel = S.cur === i;
    ctx.fillStyle = sel ? 'rgba(106,255,192,0.18)' : 'rgba(0,0,0,0.25)'; rrect(ctx, P.x + 8, y - 7, P.w - 16, 14, 3); ctx.fill();
    if (sel) { ctx.strokeStyle = SKIN.col; ctx.lineWidth = 0.8; rrect(ctx, P.x + 8.4, y - 6.6, P.w - 16.8, 13.2, 3); ctx.stroke(); }
    if (R.s) { ctx.fillStyle = R.s.col; ctx.beginPath(); ctx.arc(P.x + 15, y + 0.4, 2.6, 0, Math.PI * 2); ctx.fill(); }
    text(R.name, P.x + (R.s ? 21 : 12), y + 0.4, '#f0e8d4', 7, 'left');
    const buy = /✦$/.test(R.right), cost = R.k === 'back' ? SKIN.back : R.s && R.s.cost;
    text(R.right, P.x + P.w - 12, y + 0.4, R.on ? '#ffd23f' : buy ? ((pr.souls || 0) >= cost ? '#6affc0' : '#ff8a8a') : '#d8d0c0', 7, 'right');
  });
  text('Bought colours stay: switching is free', P.x + P.w / 2, P.y + P.h - 24, '#bcae94', 7);
  text(`${pr.souls || 0} Souls · Esc back`, P.x + P.w / 2, P.y + P.h - 12, '#9a917c', 7);
  const t = S.fx ? now - S.fx : 1e9;
  if (t < 900) { const k = t / 900, cx = POP.x + POP.W / 2, cy = POP.y + POP.H * 0.45; ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = SKIN.col; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(cx, cy, 18 + k * 60, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
}
{
  const base = updateCardPopup;
  updateCardPopup = (game, m) => {
    const pr = game.profile, st = m.open != null && cardStacks(pr)[m.open], c0 = st && st.c, c = st && skinOk(c0) ? skinTarget(pr, st) : null;
    if (m.skin && c) { if (hit('Escape')) { m.skin = null; return; } updateSkin(game, m, c); return; }
    m.skin = null;
    if (c && !m.details && !m.engr) {
      const b = cardPopupButtons(pr, c0, m).find(x => x.act === 'skin');
      if (b && (clicked(b.x, b.y, b.w, b.h) || hit('KeyK'))) { m.skin = { cur: Math.max(0, skinRows(pr, c).findIndex(R => R.on && R.k === 'frame')), fx: 0 }; return; }
    }
    return base(game, m);
  };
  const dp = drawCardPopup;
  drawCardPopup = (game, m, c0, now) => {
    const pr = game.profile, st = m.skin && cardStacks(pr)[m.open];
    if (!m.skin || !st || !skinOk(c0)) return dp(game, m, c0, now);
    const c = skinTarget(pr, st), R = skinRows(pr, c)[m.skin.cur];
    ctx.fillStyle = 'rgba(8,4,14,0.86)'; ctx.fillRect(0, 0, VW, VH);
    // the preview: the frame row's colour on the card, or the back row's colour on a card back
    if (R && R.k === 'back') { SKIN_PV = { back: R.id }; const bw = POP.W * 0.8, bh = bw * 1.45; drawCardBack(POP.x + (POP.W - bw) / 2, POP.y + (POP.H - bh) / 2, bw, bh, now, { glow: SKIN.col, blur: 8 }); }
    else { SKIN_PV = R ? { uid: c.uid, id: R.id } : null; drawCardFront(c, POP.x, POP.y, POP.W, POP.H, now, { detail: true, sel: true }); }
    SKIN_PV = null;
    drawSkin(game, m, c, now);
  };
}
