'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_17.js'] = 1;
// ==== js/inventory.js ====
'use strict';
// The spellbook inventory (SPELL DECK | EQUIPMENT · INFO) and the card MERGE screen, after the reference art.

// ---------------------------------------------------------------- shared helpers
function sortedCards(pr) {
  return pr.cards.slice().sort((a, b) => (b.fusion ? 1 : 0) - (a.fusion ? 1 : 0) || b.tier - a.tier || (a.sp || '').localeCompare(b.sp || ''));
}
// Identical cards (same monster, same rank) stack into one entry with a count; fusion cards never stack.
// The stack shows the copy that is in use (spell / fusion, then deck) on top.
const inUse = (pr, c) => (pr.spells.includes(c.uid) || pr.fusion === c.uid ? 2 : pr.deck.includes(c.uid) ? 1 : 0);
function cardStacks(pr) {
  const map = new Map(), out = [];
  for (const c of sortedCards(pr)) {
    const key = c.fusion || c.hl ? c.uid : c.sp + ':' + c.tier + (c.aw ? ':a' + c.aw : '') + (c.eng ? ':e' + c.eng.id + c.eng.tier : '') + (c.skin || (c.skinOwn && c.skinOwn.length) ? ':s' + (c.skin || '') + (c.skinOwn || []).join('') : '');   // (a level card, hollowsoul.js, always stands alone: the two goddesses share a species)
    let st = map.get(key);
    if (!st) { st = { key, cards: [] }; map.set(key, st); out.push(st); }
    st.cards.push(c);
  }
  for (const st of out) { st.cards.sort((a, b) => inUse(pr, b) - inUse(pr, a)); st.c = st.cards[0]; st.n = st.cards.length; }
  return out;
}
const spareOf = (pr, st) => st.cards.find(x => !inUse(pr, x) && !(pr.deckLock || []).includes(x.uid)) || st.cards.find(x => !inUse(pr, x));   // (a locked copy last)
// Put a card into a deck slot: replaces the card there (inheriting its Q/E/R spell key) or swaps if already in the deck
function equipToSlot(game, card, slot) {
  const pr = game.profile;
  if (card.fusion) { pr.fusion = card.uid; game.toast(`${card.name} set as your fusion card`, '#ffb84a'); game.save(); return; }
  const st = cardStacks(pr).find(s => s.cards.includes(card));
  const c = (st && st.cards.find(x => !pr.deck.includes(x.uid))) || card;
  const j = pr.deck.indexOf(c.uid), old = pr.deck[slot];
  if (j >= 0) {   // already in the deck: swap places
    if (slot >= pr.deck.length) { pr.deck.splice(j, 1); pr.deck.push(c.uid); }
    else { pr.deck[j] = old; pr.deck[slot] = c.uid; }
  } else if (slot < pr.deck.length) {
    pr.deck[slot] = c.uid;
    pr.spells = pr.spells.map(u => u === old ? c.uid : u);   // keeps the spell key the old card had
  } else if (pr.deck.length < deckMax(pr)) pr.deck.push(c.uid);
  game.toast(`${cardName(c)} equipped to deck slot ${Math.min(slot, pr.deck.length - 1) + 1}`, '#8fffd0');
  game.save();
}
function sortedGear(pr, slot) {
  return pr.gear.filter(g => !slot || g.slot === slot)
    .sort((a, b) => GEAR_SLOTS.indexOf(a.slot) - GEAR_SLOTS.indexOf(b.slot) || b.tier - a.tier);
}
function gridNav(st, n, cols) {
  const k = navInput();
  if (k.l) st.cur = Math.max(0, st.cur - 1);
  if (k.r) st.cur = Math.min(n - 1, st.cur + 1);
  if (k.u) st.cur = Math.max(0, st.cur - cols);
  if (k.d) st.cur = Math.min(n - 1, st.cur + cols);
  st.cur = clamp(st.cur, 0, Math.max(0, n - 1));
  return k;
}
function keepVisible(m, cols, rows) {
  if (m.cur < m.scroll * cols) m.scroll = Math.floor(m.cur / cols);
  if (m.cur >= (m.scroll + rows) * cols) m.scroll = Math.floor(m.cur / cols) - rows + 1;
}
const INK = '#3a2414', INK_SOFT = '#6b4a2e', PARCH = '#ecd7a6';

function rrect(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
// Card art comes from cards.js (per-rank frames after the Card Rank System reference)
function drawCardArt(c, x, y, w, h, now, opt = {}) { drawCardFront(c, x, y, w, h, now, opt); }
// A card the way Triple Fantasy draws them: a dark slate body in a bevelled steel frame, the monster in a round
// portrait ringed in its element's colour, an element badge top-left, the name under the portrait (on bigger cards), and the fight numbers at the foot: a sword with its damage, a mana drop with its MP cost (a
// fusion card: FUSE). Used by the deck board and the collection grid (opt: sel, name, dim).
const TF_RING = { fire: '#e8503a', ice: '#3a8ee8', lightning: '#f0c83a', earth: '#58b848', wind: '#3ac8b0', dark: '#9a5ae0', poison: '#7ac83a', holy: '#f0d878' };
// THE MINI CARD FRAMES (assets/mini_frame_*.png, cut from the user's artwork; the same four rarities as the big
// card frames): the collection grid, the deck board, the card strip and the picker. Slots in the frame's own 215 ×
// 289 pixels: the element gem (top left), the rank tag (top right), the portrait window, a name band, and a 2 × 2
// grid of cells — power, MP, the passive, the cooldown.
const MINI_FRAMES = ['common', 'rare', 'epic', 'legend'].map(n => `assets/mini_frame_${n}.png`);
const MF = { W: 215, H: 289, orb: [44, 42, 15], tag: [139, 30, 190, 52], art: [45, 44, 170, 163], name: [23, 195, 193, 211], cells: [[23, 220, 105, 243], [109, 220, 192, 243], [23, 247, 105, 268], [109, 247, 192, 268]] };
function drawMiniFrameArt(c, x0, y0, w0, h0, now, opt) {
  now = CARD_STILL;   // the small cards are still: SSS+'s rainbow rank, glow and sheen held at one moment
  const im = img(MINI_FRAMES[cardFrameOf(c.tier) === CARD_FRAMES[0] ? 0 : CARD_FRAMES.indexOf(cardFrameOf(c.tier))]); if (!im || !im.complete || !im.naturalWidth) return false;
  let w = w0, h = w0 * MF.H / MF.W; if (h > h0) { h = h0; w = h0 * MF.W / MF.H; }
  const x = x0 + (w0 - w) / 2, y = y0 + (h0 - h) / 2, k = w / MF.W, B = r => [x + r[0] * k, y + r[1] * k, (r[2] - r[0]) * k, (r[3] - r[1]) * k];
  const t = c.tier, el = cardElement(c), E = EL_THEME[el] || EL_THEME.holy, sp = c.fusion ? null : cardSpell(c), pow = c.fusion ? fusionPower(c) : spellPow(sp);
  const col = rankColor(t, now), solid = col[0] === '#' ? col : rankSolid(t);
  ctx.save();
  if (opt.dim) ctx.globalAlpha = 0.45;
  // the frame, lifted on a soft shadow, gold-lit when picked, glowing in its rank's colour from S up
  ctx.save(); ctx.shadowColor = opt.sel ? '#ffd860' : t >= 6 ? (t === 9 ? holo(now) : solid) : 'rgba(0,0,0,0.6)'; ctx.shadowBlur = (opt.sel ? 8 : t >= 6 ? 4 : 3) * RES; ctx.shadowOffsetY = opt.sel || t >= 6 ? 0 : 1.2 * RES;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, x, y, w, h); ctx.restore();
  if (opt.sel) { ctx.strokeStyle = '#ffd860'; ctx.lineWidth = 1.2; ctx.strokeRect(x + 0.6, y + 0.6, w - 1.2, h - 1.2); }
  // the portrait: the element's light, the monster standing still in it
  { const [ax, ay, aw, ah] = B(MF.art);
    ctx.save(); rrect(ctx, ax, ay, aw, ah, 6 * k); ctx.clip();
    const bg = ctx.createRadialGradient(ax + aw / 2, ay + ah * 0.45, aw * 0.05, ax + aw / 2, ay + ah / 2, aw * 0.75); bg.addColorStop(0, E[1]); bg.addColorStop(0.45, E[0]); bg.addColorStop(1, E[2]);
    ctx.globalAlpha = (opt.dim ? 0.45 : 1) * 0.85; ctx.fillStyle = bg; ctx.fillRect(ax, ay, aw, ah); ctx.globalAlpha = opt.dim ? 0.45 : 1;
    if (c.fusion) { const parts = c.fusion.slice(0, 3); parts.forEach((q, i) => monsterPreview(cardIconSpecies(q), ax + i * aw / parts.length, ay + ah * 0.1, aw / parts.length, ah * 0.84, q.tier, 0, 'idle', 3)); }
    else monsterPreview(c.sp, ax + aw * 0.06, ay + ah * 0.08, aw * 0.88, ah * 0.86, t, 0, 'idle', 3);
    if (t === 9) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.16; ctx.fillStyle = holo(now); ctx.fillRect(ax, ay, aw, ah); }
    ctx.restore(); }
  // the element gem and the rank tag
  { const ox = x + MF.orb[0] * k, oy = y + MF.orb[1] * k, orr = MF.orb[2] * k;
    const g = ctx.createRadialGradient(ox - orr * 0.35, oy - orr * 0.4, 0.3, ox, oy, orr); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, E[0]); g.addColorStop(1, E[2]);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ox, oy, orr, 0, Math.PI * 2); ctx.fill();
    ct(c.fusion ? '✦' : EL_GLYPH[el] || '•', ox, oy + 0.3, '#ffffff', orr * 1.25); }
  if (w < 64) {   // icon size: a bold rank badge over the portrait's top-right corner (the frame's tag is too small to read)
    const str = rankStr(c, t), fs = fitSize(str, w * 0.5, Math.min(8, w * 0.2), 3), bw = ctw(str, fs) + 4, bh = fs + 3;
    const bx = x + w - bw - 2, by = y + 2;
    ctx.fillStyle = 'rgba(8,6,14,0.88)'; rrect(ctx, bx, by, bw, bh, 2); ctx.fill();
    ctx.strokeStyle = t === 9 ? holo(now) : solid; ctx.lineWidth = 0.9; rrect(ctx, bx + 0.45, by + 0.45, bw - 0.9, bh - 0.9, 2); ctx.stroke();
    ct(str, bx + bw / 2, by + bh / 2 + 0.3, t === 9 ? '#ffffff' : mixCol(solid, '#ffffff', 0.25), fs);
  } else { const [rx, ry, rw, rh] = B(MF.tag), str = rankStr(c, t); ct(str, rx + rw / 2, ry + rh / 2 + 0.2, col, fitSize(str, rw - 2 * k, rh * 0.9, 2)); }
  // the name band (on the larger tiles), and the four cells
  const cell = (r, str, colr) => { const [cx, cy, cw, ch] = B(r); ct(str, cx + cw / 2, cy + ch / 2 + 0.2, colr, fitSize(str, cw - 3 * k, ch * 0.85, 2)); };
  if (w >= 46) { const [nx, ny, nw, nh] = B(MF.name), str = opt.name !== false ? cardName(c) : ''; if (str) ct(str, nx + nw / 2, ny + nh / 2 + 0.2, '#f4ecdc', fitSize(str, nw - 4 * k, nh * 0.9, 2)); }
  if (w < 64) {   // icon size: just power and MP, each filling half the bottom panel in big numbers (tiny text was unreadable)
    const L = [MF.cells[0][0], MF.cells[0][1], MF.cells[2][2], MF.cells[2][3]], Rr = [MF.cells[1][0], MF.cells[1][1], MF.cells[3][2], MF.cells[3][3]];
    const big = (r, str, colr) => { const [cx, cy, cw, ch] = B(r); ct(str, cx + cw / 2, cy + ch / 2 + 0.3, colr, fitSize(str, cw - 2 * k, ch * 0.62, 2)); };
    big(L, String(pow), '#ffd58a'); big(Rr, c.fusion ? 'FUSE' : String(sp.mp), '#8fd8ff');
  } else {
    cell(MF.cells[0], sp && sp.stat ? pow : `⚔${pow}`, '#ffe2b0');
    cell(MF.cells[1], c.fusion ? 'FUSE' : `💧${sp.mp}`, '#c8ecff');
    { const pv = cardPassives(c)[0]; cell(MF.cells[2], pv ? `◆${(PASSIVES[pv.id].fmt(passiveValue(pv.id, pv.tier) * (pv.mul || 1)).match(/[\d.]+%?/) || [''])[0]}` : '', '#9fd8ff'); }
    cell(MF.cells[3], sp ? `${(sp.cd / 1000).toFixed(1)}s` : `×${c.fusion.length}`, '#e0e0e8');
  }
  if (opt.badge) dcKeyGem(opt.badge, x + MF.art[2] * k - 3, y + MF.art[3] * k - 3, Math.max(6, 16 * k));   // where it is equipped: the spell key on a gem at the portrait's lower right
  ctx.restore();
  return true;
}
function drawTFCard(c, x, y, w, h, now, opt = {}) {
  now = CARD_STILL;   // every card is a still image: glow, sheen, sprite and rainbow rank held at one moment
  if (drawMiniFrameArt(c, x, y, w, h, now, opt)) { if (c.sun) drawSunRim(x, y, w, h, MF.H / MF.W); return; }   // the mini card frames (preloaded at startup)
  const t = c.tier, el = cardElement(c), ring = TF_RING[el] || '#c8c8d8', sp = c.fusion ? null : cardSpell(c), pow = c.fusion ? fusionPower(c) : spellPow(sp);
  const R = Math.max(3, w * 0.08), big = w >= 50, bar = big ? 13 : 10, bw = big ? 2.4 : 1.6;   // bw: the steel frame's width
  ctx.save();
  if (opt.dim) ctx.globalAlpha = 0.45;
  // a drop shadow under the card, so it stands off the board
  ctx.save(); ctx.shadowColor = opt.sel ? '#ffd860' : t >= 6 ? rankSolid(t) : 'rgba(0,0,0,0.75)'; ctx.shadowBlur = (opt.sel ? 9 : t >= 6 ? 5 : 4) * RES; ctx.shadowOffsetY = opt.sel ? 0 : (big ? 3 : 2) * RES;
  ctx.fillStyle = '#1c120c'; rrect(ctx, x, y, w, h, R); ctx.fill(); ctx.restore();
  // the steel frame: a bevelled band, bright at the top left and dark at the bottom right
  const steel = ctx.createLinearGradient(x, y, x + w * 0.6, y + h); steel.addColorStop(0, '#f4f7fc'); steel.addColorStop(0.35, '#a8b2c4'); steel.addColorStop(0.7, '#5a6478'); steel.addColorStop(1, '#3a2618');
  ctx.fillStyle = opt.sel ? (() => { const gg = ctx.createLinearGradient(x, y, x, y + h); gg.addColorStop(0, '#fff6c8'); gg.addColorStop(0.5, '#f0b83a'); gg.addColorStop(1, '#8a5210'); return gg; })() : steel;
  rrect(ctx, x, y, w, h, R); ctx.fill();
  // the face, set into the frame: dark slate warmed by the element's colour at the top
  const fx = x + bw, fy0 = y + bw, fw = w - bw * 2, fh = h - bw * 2, fr = Math.max(2, R - bw * 0.6);
  const body = ctx.createLinearGradient(0, fy0, 0, fy0 + fh); body.addColorStop(0, mixCol('#48301e', ring, 0.28)); body.addColorStop(0.45, '#332215'); body.addColorStop(1, '#19100a');
  ctx.fillStyle = body; rrect(ctx, fx, fy0, fw, fh, fr); ctx.fill();
  ctx.save(); rrect(ctx, fx, fy0, fw, fh, fr); ctx.clip();
  // inner bevel: a shadow cast by the frame along the top and left, a lit lip along the bottom
  ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = big ? 2 : 1.4; ctx.beginPath(); ctx.moveTo(fx, fy0 + fh); ctx.lineTo(fx, fy0); ctx.lineTo(fx + fw, fy0); ctx.stroke();
  ctx.strokeStyle = 'rgba(200,215,240,0.22)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(fx + 1, fy0 + fh - 0.5); ctx.lineTo(fx + fw - 0.5, fy0 + fh - 0.5); ctx.lineTo(fx + fw - 0.5, fy0 + 1); ctx.stroke();
  // a soft light behind the portrait
  const pr2 = Math.min(w * 0.4, (h - bar) * 0.34), pcx = x + w / 2, pcy = y + 3 + pr2 + (big ? 3 : 1);
  const halo = ctx.createRadialGradient(pcx, pcy, pr2 * 0.4, pcx, pcy, pr2 * 1.8); halo.addColorStop(0, hexA(ring, 0.35)); halo.addColorStop(1, hexA(ring, 0));
  ctx.fillStyle = halo; ctx.fillRect(fx, fy0, fw, fh);
  ctx.restore();
  // the portrait: a medallion in a turned-metal bezel, the monster inside standing still
  const bz = big ? 3 : 2;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 3 * RES; ctx.shadowOffsetY = 1.2 * RES;
  const bezel = ctx.createLinearGradient(0, pcy - pr2 - bz, 0, pcy + pr2 + bz); bezel.addColorStop(0, '#f4f7fc'); bezel.addColorStop(0.45, '#8a94a8'); bezel.addColorStop(0.55, '#4a5266'); bezel.addColorStop(1, '#c8d0de');
  ctx.fillStyle = bezel; ctx.beginPath(); ctx.arc(pcx, pcy, pr2 + bz, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.strokeStyle = ring; ctx.lineWidth = big ? 1.6 : 1.1; ctx.beginPath(); ctx.arc(pcx, pcy, pr2 + 0.2, 0, Math.PI * 2); ctx.stroke();
  const well = ctx.createRadialGradient(pcx, pcy - pr2 * 0.35, 1, pcx, pcy, pr2); well.addColorStop(0, hexA(ring, 0.6)); well.addColorStop(0.7, mixCol('#281a11', ring, 0.15)); well.addColorStop(1, '#120c08');
  ctx.fillStyle = well; ctx.beginPath(); ctx.arc(pcx, pcy, pr2 - 0.6, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(pcx, pcy, pr2 - 0.6, 0, Math.PI * 2); ctx.clip();
  if (c.fusion) { const parts = c.fusion.slice(0, 3); parts.forEach((q, i) => monsterPreview(cardIconSpecies(q), pcx - pr2 + i * (pr2 * 2) / parts.length, pcy - pr2 * 0.8, (pr2 * 2) / parts.length, pr2 * 1.7, q.tier, 0)); }
  else monsterPreview(c.sp, pcx - pr2, pcy - pr2 * 0.9, pr2 * 2, pr2 * 1.85, t, 0);
  // the inside of the medallion: a shadow under the bezel's top edge, and glass catching the light
  const inner = ctx.createRadialGradient(pcx, pcy + pr2 * 0.2, pr2 * 0.6, pcx, pcy, pr2); inner.addColorStop(0, 'rgba(0,0,0,0)'); inner.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = inner; ctx.fillRect(pcx - pr2, pcy - pr2, pr2 * 2, pr2 * 2);
  const glass = ctx.createLinearGradient(0, pcy - pr2, 0, pcy); glass.addColorStop(0, 'rgba(255,255,255,0.28)'); glass.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glass; ctx.beginPath(); ctx.ellipse(pcx - pr2 * 0.15, pcy - pr2 * 0.45, pr2 * 0.75, pr2 * 0.45, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // the element badge: a little gem
  const bx = x + (big ? 8 : 6), by = y + (big ? 8 : 6), br = big ? 5.5 : 4;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 2 * RES; ctx.shadowOffsetY = 0.8 * RES;
  ctx.fillStyle = '#c8d0de'; ctx.beginPath(); ctx.arc(bx, by, br + 1.2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  const bg = ctx.createRadialGradient(bx - 1.4, by - 1.6, 0.4, bx, by, br); bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.3, ring); bg.addColorStop(1, mixCol(ring, '#000000', 0.6));
  ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
  text(c.fusion ? '✦' : EL_GLYPH[el] || '•', bx, by + 0.3, '#ffffff', big ? 6 : 4.6);
  // the name under the portrait (big cards) on a small dark plate, and the rank in the corner
  const sc = t >= 9 ? `hsl(${(now / 6) % 360},90%,70%)` : rankSolid(t), sy = pcy + pr2 + bz + (big ? 4 : 3);
  if (opt.name && big) {
    const nw = Math.min(fw - 8, textW(cardName(c), 6.2) + 10);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, pcx - nw / 2, sy - 1, nw, 10, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(200,215,240,0.25)'; ctx.lineWidth = 0.6; rrect(ctx, pcx - nw / 2 + 0.3, sy - 0.7, nw - 0.6, 9.4, 3); ctx.stroke();
    text(cardName(c), pcx, sy + 4, '#f4ecdc', 6.2);
  }
  if (big) {   // the rank on a small dark plate tucked inside the frame's top-right corner
    const rs = rankStr(c, t).length > 2 ? 5.6 : 6.4, rw = textW(rankStr(c, t), rs) + 6, rx2 = x + w - bw - 2 - rw, ry2 = y + bw + 2;
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; rrect(ctx, rx2, ry2, rw, 9, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(200,215,240,0.25)'; ctx.lineWidth = 0.6; rrect(ctx, rx2 + 0.3, ry2 + 0.3, rw - 0.6, 8.4, 3); ctx.stroke();
    text(rankStr(c, t), rx2 + rw / 2, ry2 + 4.8, sc, rs);
  }
  // the stats at the foot: a raised steel strip with a sword and its damage, a mana drop and its MP
  const fyb = y + h - bw - bar;
  ctx.save(); rrect(ctx, fx, fy0, fw, fh, fr); ctx.clip();
  const sb = ctx.createLinearGradient(0, fyb, 0, fyb + bar); sb.addColorStop(0, '#563924'); sb.addColorStop(0.5, '#302014'); sb.addColorStop(1, '#160f09');
  ctx.fillStyle = sb; ctx.fillRect(fx, fyb, fw, bar);
  ctx.fillStyle = 'rgba(220,230,250,0.45)'; ctx.fillRect(fx, fyb, fw, 0.8); ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(fx, fyb - 0.8, fw, 0.8);
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(pcx - 0.4, fyb + 2, 0.8, bar - 4); ctx.fillStyle = 'rgba(220,230,250,0.18)'; ctx.fillRect(pcx + 0.4, fyb + 2, 0.6, bar - 4);
  ctx.restore();
  const my = fyb + bar / 2 + 0.3, k = big ? 1.4 : 1, lx = x + (big ? 6 : 4), rx = x + w / 2 + (big ? 3 : 2);
  ctx.fillStyle = '#f0c27a'; for (let i = 0; i < 4; i++) ctx.fillRect(lx + i * k, my + (1.5 - i) * k, k, k);
  ctx.fillRect(lx - 0.5 * k, my + 0.5 * k, 2 * k, k); ctx.fillStyle = '#b8783a'; ctx.fillRect(lx - k, my + 2 * k, k, k);
  text(String(pow), lx + 5 * k + (x + w / 2 - lx - 5 * k) / 2, my, '#ffe2b0', big ? 7 : 5.6);
  if (c.fusion) text('FUSE', rx + (x + w - rx) / 2, my, '#ffd23f', big ? 6.4 : 5);
  else {
    ctx.fillStyle = '#5ac0ff'; ctx.beginPath(); ctx.moveTo(rx + 1.5 * k, my - 2.6 * k); ctx.lineTo(rx + 3 * k, my + 0.2 * k); ctx.arc(rx + 1.5 * k, my + 0.6 * k, 1.5 * k, 0, Math.PI); ctx.closePath(); ctx.fill();
    text(String(sp.mp), rx + 4 * k + (x + w - rx - 4 * k) / 2, my, '#c8ecff', big ? 7 : 5.6);
  }
  // a gloss over the upper card, and a bright edge along the frame's top
  ctx.save(); rrect(ctx, x, y, w, h, R); ctx.clip();
  const gl = ctx.createLinearGradient(x, y, x + w * 0.5, y + h * 0.55); gl.addColorStop(0, 'rgba(255,255,255,0.16)'); gl.addColorStop(0.5, 'rgba(255,255,255,0.04)'); gl.addColorStop(0.51, 'rgba(255,255,255,0)');
  ctx.fillStyle = gl; ctx.fillRect(x, y, w, h);
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 0.7; rrect(ctx, x + 0.35, y + 0.35, w - 0.7, h - 0.7, R); ctx.stroke();
  if (opt.badge) dcKeyGem(opt.badge, x + w - (big ? 10 : 7), y + (big ? 22 : 7), big ? 7 : 6);   // the spell key it is set to (Q/E/R/G, ● in the deck)
  ctx.restore();
}
// an empty slot on the board: a recessed steel frame with corner rivets and its key faint in the middle
function drawTFSlot(x, y, w, h, label, sel, now) {
  const R = Math.max(3, w * 0.08);
  ctx.save();
  ctx.fillStyle = sel ? 'rgba(255,216,96,0.08)' : 'rgba(0,0,0,0.35)'; rrect(ctx, x, y, w, h, R); ctx.fill();
  const steel = ctx.createLinearGradient(x, y, x + w, y + h); steel.addColorStop(0, '#8a94a8'); steel.addColorStop(0.5, '#4a5266'); steel.addColorStop(1, '#382518');
  ctx.strokeStyle = sel ? `rgba(255,216,96,${0.6 + 0.4 * Math.sin(now / 200)})` : steel; ctx.lineWidth = sel ? 1.6 : 1.8; rrect(ctx, x + 0.9, y + 0.9, w - 1.8, h - 1.8, R); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; rrect(ctx, x + 3, y + 3, w - 6, h - 6, R - 1.5); ctx.stroke();
  for (const [rx, ry] of [[x + 4, y + 4], [x + w - 4, y + 4], [x + 4, y + h - 4], [x + w - 4, y + h - 4]]) { ctx.fillStyle = '#9aa4b8'; ctx.beginPath(); ctx.arc(rx, ry, 1.2, 0, Math.PI * 2); ctx.fill(); }
  if (label) text(label, x + w / 2, y + h / 2, sel ? '#ffd860' : 'rgba(170,180,200,0.35)', w >= 50 ? 14 : 9);
  ctx.restore();
}
// The collection grid's tile: the same card, small, without its name
function drawCollectionTile(c, x, y, w, h, now, opt = {}) { drawTFCard(c, x, y, w, h, now, opt); }
// Equipment socket: a plain square well with a rank-coloured line, and a ghost icon when empty
const SLOT_GHOST = { head: 36, body: 52, weapon: 0, accessory: 112, boots: 68, trinket: 88 };
function drawGearSlot(g, x, y, s, now, opt = {}) {
  // (the page's still clock: an SSS+ piece keeps ONE colour; a live rainbow was tried on 2026-11-20 and the user asked for one colour back)
  const still = typeof CARD_STILL !== 'undefined' ? CARD_STILL : 0, col = g ? rankColor(g.tier, still) : '#8a6a44';
  // cast shadow (the rank-coloured aura round the box went on 2026-11-20, the user: "only leave the letter glowing not boarder")
  // (2026-12-25: the blurred shadows here, the box's, the item's and the letter's, are kept as small pictures: perflight.js plStamp)
  const box = () => { ctx.save(); ctx.shadowColor = 'rgba(30,15,0,0.55)'; ctx.shadowBlur = 3 * RES; ctx.shadowOffsetY = 2 * RES; ctx.fillStyle = '#3a2208'; ctx.fillRect(x, y, s, s); ctx.restore(); };
  if (!plStamp('gsbox', x, y, s, s, 8, box)) box();
  // a plain square socket: a dark well and a thin line in the item's rank colour (the gold bezel, corner filigree, side gem
  // studs and top crest were removed on 2026-11-07 at the user's request: too much going on)
  ctx.fillStyle = '#1a1220'; ctx.fillRect(x, y, s, s);
  ctx.strokeStyle = g ? col : '#5a4a3a'; ctx.lineWidth = 1.2; ctx.strokeRect(x + 0.6, y + 0.6, s - 1.2, s - 1.2);
  if (opt.sel) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.strokeRect(x - 2, y - 2, s + 4, s + 4); }
  if (g) {
    const lg = ctx.createRadialGradient(x + s / 2, y + s / 2, 1, x + s / 2, y + s / 2, s * 0.5);
    lg.addColorStop(0, g.tier === 9 ? `hsla(${(still / 5) % 360},90%,60%,0.6)` : col + "99"); lg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lg; ctx.fillRect(x + 4, y + 4, s - 8, s - 8);
    const sc = (s - 10) / 16, bob = g.tier >= 6 ? Math.sin(now / 400 + x) : 0;
    const by0 = Math.round(bob * RES) / RES, pic = () => {
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 2 * RES; ctx.shadowOffsetY = 1 * RES;
      iconCentered('items', g.icon, x + s / 2, y + s / 2 + by0, (s - 12) * 0.95);   // dead centre in the well (the rank tab sits on the frame below it)
      ctx.restore();
    };
    if (!(plReady(D.icons.items.img, D.icons.items2 && D.icons.items2.img, D.icons.home && D.icons.home.img) && plStamp('gsicon|' + g.icon, x, y + by0, s, s, 5, pic))) pic();
    if (g.set) { ctx.fillStyle = GEAR_SETS[g.set].col; ctx.strokeStyle = '#120a18'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x + 5, y + 5); ctx.lineTo(x + 12, y + 5); ctx.lineTo(x + 5, y + 12); ctx.closePath(); ctx.fill(); ctx.stroke(); }   // its set's colour, in the corner
    for (let i = 0; i < (g.q || 0); i++) { ctx.fillStyle = '#120a18'; ctx.fillRect(x + s - 9.5 - i * 4, y + 4.5, 4, 4); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + s - 9 - i * 4, y + 5, 3, 3); }   // and a gold pip for each quality step
    // (the white shine sweep over rank 4+ gear was removed on 2026-11-20, the user: "remove glare from items")
    // durability (durability.js): a bar above the rank tab, green to yellow to red; broken gear is struck through in red
    if (g.uid && g.slot && typeof gearDurMax === 'function') {
      const k = Math.max(0, Math.min(1, gearDur(g) / gearDurMax(g))), bw = s - 12, by = y + s - 10.5;
      // (given depth on 2026-11-07, the flat bar looked flat: a dark sunken track, the fill shaded light-to-dark with a shine
      // along its top, and faint quarter ticks)
      const bh = 3, base = k > 0.5 ? ['#b8ffc0', '#4ccc5c', '#1e7a2e'] : k > DUR.warn ? ['#fff4b0', '#f0c030', '#9a6a08'] : ['#ffc0b0', '#f04a3a', '#8a1a12'];
      ctx.fillStyle = '#0a040c'; ctx.fillRect(x + 6 - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = '#2a2230'; ctx.fillRect(x + 6, by, bw, bh);
      if (k > 0) { const bg = ctx.createLinearGradient(0, by, 0, by + bh); bg.addColorStop(0, base[0]); bg.addColorStop(0.45, base[1]); bg.addColorStop(1, base[2]);
        ctx.fillStyle = bg; ctx.fillRect(x + 6, by, bw * k, bh); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(x + 6, by, bw * k, 0.6); }
      ctx.fillStyle = 'rgba(10,4,12,0.55)'; for (let q = 1; q < 4; q++) ctx.fillRect(x + 6 + bw * q / 4 - 0.25, by, 0.5, bh);
      if (gearBroken(g)) { ctx.fillStyle = 'rgba(160,20,20,0.45)'; rrect(ctx, x + 4.4, y + 4.4, s - 8.8, s - 8.8, 2); ctx.fill(); text('BROKEN', x + s / 2, y + s / 2, '#ffd0c8', 6); }
    }
    // rank gem tab, bottom centre (not for food)
    if (!opt.noRank) {
    const tw = Math.max(12, textW(RANKS[g.tier], 6.5) + 6);
    ctx.fillStyle = '#24180f'; rrect(ctx, x + s / 2 - tw / 2, y + s - 6, tw, 9, 3); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 0.8; rrect(ctx, x + s / 2 - tw / 2 + 0.4, y + s - 5.6, tw - 0.8, 8.2, 3); ctx.stroke();
    // the rank letters glow (the pulse in 8 steps, each kept)
    const gk = Math.round(Math.sin(now / 280 + x) * 4) / 4, letter = () => { ctx.save(); if (g.tier >= 4) { ctx.shadowColor = col; ctx.shadowBlur = (4 + 1.5 * gk) * RES; } text(RANKS[g.tier], x + s / 2, y + s - 1.4, col, 6.5); ctx.restore(); };
    if (g.tier < 4 || !plStamp(`gsrank|${g.tier}|${col}|${gk}|${SET.textSize}`, x + s / 2 - 14, y + s - 9, 28, 15, 12, letter)) letter();
    }
  } else if (opt.slot && SLOT_GHOST[opt.slot] != null) {   // faint silhouette of what goes here
    ctx.save(); ctx.globalAlpha = 0.22; ctx.filter = 'grayscale(1) brightness(1.6)';
    iconCentered('items', SLOT_GHOST[opt.slot], x + s / 2, y + s / 2, s - 14);
    ctx.restore();
  }
  if (opt.up) {   // green up-arrow: an upgrade waits in the bag
    ctx.save(); ctx.shadowColor = '#5bd86b'; ctx.shadowBlur = 4 * RES;
    ctx.fillStyle = '#5bd86b';
    ctx.beginPath(); ctx.moveTo(x + s - 6, y - 3); ctx.lineTo(x + s, y + 4); ctx.lineTo(x + s - 12, y + 4); ctx.fill();
    ctx.fillRect(x + s - 8, y + 4, 4, 4); ctx.restore();
  }
  if (opt.badge) text(opt.badge, x + s - 4, y + 6, '#ffd23f', 7, 'right');
}

// ---------------------------------------------------------------- the book
const BOOK = { x: 30, y: 44, w: 580, h: 292 };
const PAGE_L = { x: 46, y: 54, w: 270, h: 272 }, PAGE_R = { x: 324, y: 54, w: 270, h: 272 };
function drawIronFrame(B, c0 = '#442d1d', c1 = '#22160e') {
  // the frame: a dark iron plate with a bevelled steel rim and riveted corner caps
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 16 * RES; ctx.shadowOffsetY = 6 * RES;
  const fg = ctx.createLinearGradient(0, B.y, 0, B.y + B.h); fg.addColorStop(0, c0); fg.addColorStop(1, c1);
  ctx.fillStyle = fg; rrect(ctx, B.x, B.y, B.w, B.h, 7); ctx.fill(); ctx.restore();
  const rim = ctx.createLinearGradient(B.x, B.y, B.x + B.w, B.y + B.h); rim.addColorStop(0, '#e0e6f0'); rim.addColorStop(0.4, '#7a8498'); rim.addColorStop(1, '#3a2618');
  ctx.strokeStyle = rim; ctx.lineWidth = 2.6; rrect(ctx, B.x + 1.3, B.y + 1.3, B.w - 2.6, B.h - 2.6, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; rrect(ctx, B.x + 4.5, B.y + 4.5, B.w - 9, B.h - 9, 5); ctx.stroke();
  for (const [x, y, sx, sy] of [[B.x, B.y, 1, 1], [B.x + B.w, B.y, -1, 1], [B.x, B.y + B.h, 1, -1], [B.x + B.w, B.y + B.h, -1, -1]]) {
    const cgr = ctx.createLinearGradient(x, y, x + sx * 18, y + sy * 18); cgr.addColorStop(0, '#f0f4fa'); cgr.addColorStop(0.5, '#8a94a8'); cgr.addColorStop(1, '#563924');
    ctx.fillStyle = cgr; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + sx * 20, y); ctx.lineTo(x + sx * 20, y + sy * 5); ctx.lineTo(x + sx * 5, y + sy * 20); ctx.lineTo(x, y + sy * 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2c1d12'; ctx.beginPath(); ctx.arc(x + sx * 6, y + sy * 6, 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8e0ee'; ctx.beginPath(); ctx.arc(x + sx * 5.6, y + sy * 5.6, 1.1, 0, Math.PI * 2); ctx.fill();
  }
}
function drawSlatePage(P, c0 = '#3d281a', c1 = '#251810') {
  const pg = ctx.createLinearGradient(0, P.y, 0, P.y + P.h); pg.addColorStop(0, c0); pg.addColorStop(1, c1);
  ctx.fillStyle = pg; rrect(ctx, P.x, P.y, P.w, P.h, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 1.4; rrect(ctx, P.x + 0.7, P.y + 0.7, P.w - 1.4, P.h - 1.4, 4); ctx.stroke();
  ctx.strokeStyle = 'rgba(200,210,230,0.16)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(P.x + 4, P.y + P.h - 0.6); ctx.lineTo(P.x + P.w - 4, P.y + P.h - 0.6); ctx.stroke();
}
function drawBookChrome(m, now) {
  // backdrop: dark study with floating motes and crystals
  ctx.fillStyle = '#120c08'; ctx.fillRect(0, 0, VW, VH);   // (a warm dark study, 2026-11-07: it was night-purple)
  // the area's scenery behind the book (invscene.js; the user 2026-11-27: "remove that glow effect behind the inventory and make the
  // background of the book a beautiful scenery depending on the map environment you are in"; the warm glows, the god rays and the
  // rising embers that were here are gone), then a soft dark edge so the book stands out
  if (typeof invScenery === 'function') invScenery(window.GAME, now);
  const vg = ctx.createRadialGradient(VW / 2, VH / 2, 160, VW / 2, VH / 2, 420);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.6)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
  // (three orange "crystals" stood by the book's sides here; the user saw them as a random orange triangle on the phone: removed 2026-11-20)
  goldTitle('INVENTORY', VW / 2, 18, 17, now);
  // tabs: page tabs standing up from behind the book's top edge (drawn before the cover, which hides their feet)
  INV_TABS.forEach((t, i) => {
    const tx = t.x, on = m.tab === t.id, ty = BOOK.y - (on ? 19 : 15), tw = INV_TAB.w;
    ctx.save(); ctx.shadowColor = on ? hexA(t.col, 0.7) : 'rgba(0,0,0,0.55)'; ctx.shadowBlur = (on ? 6 : 3) * RES;
    const tg = ctx.createLinearGradient(0, ty, 0, ty + 22); tg.addColorStop(0, on ? '#5a4630' : '#422c1c'); tg.addColorStop(1, on ? '#3a2618' : '#24180f');
    ctx.fillStyle = tg; rrect(ctx, tx, ty, tw, 24, 4); ctx.fill(); ctx.restore();
    ctx.fillStyle = on ? t.col : mixCol(t.col, '#000000', 0.45); ctx.fillRect(tx + 3, ty + 2, tw - 6, on ? 2.4 : 1.6);   // the tab's colour stripe
    ctx.strokeStyle = on ? '#ffd860' : '#6a5440'; ctx.lineWidth = on ? 1.2 : 0.9; rrect(ctx, tx + 0.5, ty + 0.5, tw - 1, 23, 4); ctx.stroke();
    if (invTabOpen(GAME.profile, t.id)) text(t.label, tx + tw / 2, ty + 10, on ? '#ffffff' : '#c8b498', 8);
    else { ctx.fillStyle = 'rgba(8,6,14,0.7)'; rrect(ctx, tx, ty, tw, 24, 4); ctx.fill(); text(`🔒 Lv ${invTabLv(t.id)}`, tx + tw / 2, ty + 10, '#8a8270', 7); }   // still locked (unlocks.js)
  });
  drawHomeButton(now);
  drawIronFrame(BOOK);
  // the pages: recessed slate panels
  drawSlatePage(PAGE_L); drawSlatePage(PAGE_R);
  // the hinge between them: a steel bar with rivets
  const sg = ctx.createLinearGradient(316, 0, 324, 0); sg.addColorStop(0, '#563924'); sg.addColorStop(0.5, '#9aa4b8'); sg.addColorStop(1, '#563924');
  ctx.fillStyle = sg; ctx.fillRect(317, PAGE_L.y + 2, 6, PAGE_L.h - 4);
  for (let y = PAGE_L.y + 14; y < PAGE_L.y + PAGE_L.h; y += 40) { ctx.fillStyle = '#2c1d12'; ctx.beginPath(); ctx.arc(320, y, 1.6, 0, Math.PI * 2); ctx.fill(); }
  text('L', 50, BOOK.y - 6, '#fff', 9); text('R', 590, BOOK.y - 6, '#fff', 9);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.strokeRect(44.5, BOOK.y - 12.5, 12, 13); ctx.strokeRect(584.5, BOOK.y - 12.5, 12, 13);
}
// Teleport home: the last tab in the row (or T); it does not open a page
const INV_TAB = { x0: 60, w: 62, gap: 3.4 }, HOME_BTN = { x: INV_TAB.x0 + 7 * (INV_TAB.w + INV_TAB.gap), y: BOOK.y - 16, w: INV_TAB.w, h: 20 };
function drawHomeButton(now) {
  const B = HOME_BTN, hov = hovered(B.x, B.y, B.w, B.h), ty = BOOK.y - (hov ? 19 : 15);
  ctx.save(); ctx.shadowColor = hov ? '#ffd860' : 'rgba(0,0,0,0.55)'; ctx.shadowBlur = (hov ? 6 : 3) * RES; const g = ctx.createLinearGradient(0, ty, 0, ty + 22); g.addColorStop(0, hov ? '#5a4630' : '#422c1c'); g.addColorStop(1, '#342216'); ctx.fillStyle = g; rrect(ctx, B.x, ty, B.w, 24, 4); ctx.fill(); ctx.restore();
  ctx.fillStyle = hov ? '#ffe9a8' : '#c9a85a'; ctx.fillRect(B.x + 3, ty + 2, B.w - 6, hov ? 2.4 : 1.6); ctx.strokeStyle = hov ? '#ffd860' : '#c9a85a'; ctx.lineWidth = hov ? 1.2 : 0.9; rrect(ctx, B.x + 0.5, ty + 0.5, B.w - 1, 23, 4); ctx.stroke();
  text('⌂ HOME [T]', B.x + B.w / 2, ty + 10, hov ? '#ffffff' : '#ffe9a8', 7.5);
}
// a tab tied to a locked system (unlocks.js) is dimmed and skipped: LAYER and KI wait for the LAYER unlock, TITLES for LOG & TITLES
const INV_TAB_LOCK = { layer: 'layer', ki: 'layer', titles: 'log' };
const invTabOpen = (pr, id) => !INV_TAB_LOCK[id] || typeof unlocked !== 'function' || unlocked(pr, INV_TAB_LOCK[id]);
const invTabLv = id => (typeof UNLOCK_BY !== 'undefined' && UNLOCK_BY[INV_TAB_LOCK[id]] || {}).lv;
const INV_TABS = [{ id: 'deck', label: 'DECK', col: '#8a4ad8' }, { id: 'cards', label: 'CARDS', col: '#3a78d8' }, { id: 'stats', label: 'STATS', col: '#c84a3a' }, { id: 'layer', label: 'LAYER', col: '#1e9a8a' }, { id: 'titles', label: 'TITLES', col: '#c8922a' }, { id: 'ki', label: 'KI', col: '#e8a020' }, { id: 'bag', label: 'BAG', col: '#4a9a3a' }].map((t, i) => ({ ...t, x: INV_TAB.x0 + i * (INV_TAB.w + INV_TAB.gap) }));   // each its own colour (food has its own screen: B)
function goldTitle(str, x, y, size, now) {   // a gold pixel heading with a dark brown edge
  drawPix(pixText(String(str), fontPx(size), 700, ['#fff6c8', '#ffd25a', '#d08a20'], '#2a1206'), x, y, 'center');
}
function pageHeader(str, P, y = 70) {
  goldTitle(str, P.x + P.w / 2, y, 14, performance.now());
  ctx.strokeStyle = 'rgba(154,164,184,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(P.x + 22, y + 11); ctx.lineTo(P.x + P.w - 22, y + 11); ctx.stroke();
  ctx.fillStyle = '#9aa4b8';
  for (const x of [P.x + 22, P.x + P.w - 22]) { ctx.beginPath(); ctx.arc(x, y + 11, 1.6, 0, Math.PI * 2); ctx.fill(); }
}
// parchment ink text (dark, no heavy outline)
function ink(str, x, y, col = INK, size = 9, align = 'left', bold = true) {
  col = onSlate(col);
  drawPix(pixText(String(str), fontPx(size), bold ? 700 : 400, [col, col, col], null), x, y, align);
}
// the pages are dark slate now (they were parchment): ink colours chosen for parchment are lifted toward white,
// dark ones a lot, middling ones less, so every page stays readable without touching each line
const SLATE_INK = {};
function onSlate(col) {
  if (typeof col === 'string' && col.startsWith('rgba(')) {   // a faded parchment ink: lift it, keep its fade
    if (SLATE_INK[col]) return SLATE_INK[col];
    const [r, g, b, a] = col.slice(5, -1).split(',').map(Number), L = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    const k = L < 0.5 ? 0.62 : 0, f = v => Math.round(v + (255 - v) * k);
    return (SLATE_INK[col] = `rgba(${f(r)},${f(g)},${f(b)},${Math.min(1, a + 0.25)})`);
  }
  if (typeof col !== 'string' || col[0] !== '#' || col.length < 7) return col;
  if (SLATE_INK[col]) return SLATE_INK[col];
  const n = parseInt(col.slice(1, 7), 16), L = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return (SLATE_INK[col] = L < 0.3 ? mixCol(col, '#ffffff', 0.74) : L < 0.55 ? mixCol(col, '#ffffff', 0.45) : col);
}
// ink without the slate lift, for the pages still drawn on parchment (the quest board): the dark parchment inks as they are
function inkRaw(str, x, y, col = INK, size = 9, align = 'left', bold = true) {
  drawPix(pixText(String(str), fontPx(size), bold ? 700 : 400, [col, col, col], null), x, y, align);
}
// 2026-12-20 (the user: the quest board's lines overlapped on a phone): lines are measured at the size they are drawn
// (textW grows with Large text, as pixText does; the old ctx.measureText did not, so a "fitting" line ran off its note), and
// they sit further apart when Large text makes the letters taller. opt: { max: lines at most (the last cut with "…"),
// w2: the width for the lines after the first (to clear a button), raw: parchment ink (inkRaw) }
function inkWrap(str, x, y, w, size, col, lineH, opt = {}) {
  const k = typeof setTextPx === 'function' ? setTextPx(fontPx(size)) / fontPx(size) : 1, LH = lineH * k, put = opt.raw ? inkRaw : ink;
  const fits = (s, n) => textW(s, size, false) <= (n > 0 && opt.w2 ? opt.w2 : w);
  const out = []; let line = '';
  for (const word of trSplit(str)) {
    const t = line ? line + trSp() + word : word;
    if (!fits(t, out.length) && line) { out.push(line); line = word; } else line = t;
  }
  if (line) out.push(line);
  if (opt.max && out.length > opt.max) {
    let s = out.slice(opt.max - 1).join(trSp()); out.length = opt.max - 1;
    while (s.length > 2 && !fits(s + '…', out.length)) s = s.slice(0, -1);
    out.push(s.replace(/[\s,.;:·-]+$/, '') + '…');
  }
  let yy = y;
  for (const l of out) { put(l, x, yy, col, size, 'left', false); yy += LH; }
  return yy;
}

// ---------------------------------------------------------------- inventory state & input
addEventListener('wheel', e => { mouse.wheel = (mouse.wheel || 0) + Math.sign(e.deltaY); }, { passive: true });   // (the deck's card scroll)
function inventoryMenu() { return { type: 'inv', tab: 'deck', cur: 0, scroll: 0, confirm: null, slotFilter: null, eqCur: -1 }; }
// deck ring: 10 card positions around the hero, on an ellipse
// Deck layout: 4 cards on top, one each side of the hero, 4 along the bottom — fixed slots, never overlapping.
const DECK_CW = 36, DECK_CH = 50;
const DECK_C = { x: PAGE_L.x + PAGE_L.w / 2, y: 166 };
const DECK_COLS = [66, 131, 196, 261];
const DECK_SLOTS = [
  ...DECK_COLS.map(x => ({ x, y: 84 })),
  { x: DECK_COLS[0], y: 146 }, { x: DECK_COLS[3], y: 146 },
  ...DECK_COLS.map(x => ({ x, y: 222 })),   // a gap under the hero's name plate
];
// gentle fan: outer cards tilt outward
const DECK_TILT = [-0.12, -0.04, 0.04, 0.12, -0.06, 0.06, 0.12, 0.04, -0.04, -0.12];
// C9 (2026-11-27): deckPos() removed here, it was never called.
// right page: six sockets in one row
const EQ_S = 34;
const EQ_POS = Object.fromEntries(GEAR_SLOTS.map((sl, i) => [sl, [337 + i * 42, 82]]));
const CARD_GRID = { x: PAGE_L.x + 12, y: 90, cw: 41, ch: 58, cols: 6, rows: 4 };
const BAG_GRID = { x: PAGE_L.x + 14, y: 92, cs: 40, cols: 6, rows: 4 };

function updateInventory(game, m) {
  const pr = game.profile;
  const tabs = INV_TABS.filter(t => invTabOpen(pr, t.id)).map(t => t.id);   // (a tab whose system is still locked is skipped: unlocks.js)
  const tab0 = m.tab, switchTab = d => { m.tab = tabs[(tabs.indexOf(m.tab) + d + tabs.length) % tabs.length]; m.cur = 0; m.scroll = 0; m.confirm = null; m.open = null; m.touched = false; m.fillSlot = null; m.placeCard = null; };
  if (m.open != null) return updateCardPopup(game, m);
  if (m.circuit && (hit('Tab', 'BracketRight', 'PageDown', 'BracketLeft', 'PageUp') || clicked(HOME_BTN.x, HOME_BTN.y, HOME_BTN.w, HOME_BTN.h) || INV_TABS.some(t => clicked(t.x, BOOK.y - 16, INV_TAB.w, 20)))) m.circuit = null;   // the tabs above the book still work
  if (m.circuit) return updateCircuit(game, m);   // the DECK screen (deckcircuit.js)
  if (m.picker) return updatePicker(game, m);
  if ((m.fillSlot != null || m.placeCard) && hit('Escape')) { m.fillSlot = null; m.placeCard = null; m.tab = 'deck'; return; }
  if (statPoints(pr) > 0 && clicked(STAT_BADGE.x, STAT_BADGE.y, STAT_BADGE.w, STAT_BADGE.h)) { m.tab = 'stats'; m.cur = 0; return; }
  if (hit('Tab', 'BracketRight', 'PageDown')) switchTab(1);
  if (hit('BracketLeft', 'PageUp')) switchTab(-1);
  INV_TABS.forEach(t => { if (invTabOpen(pr, t.id) && clicked(t.x, BOOK.y - 16, INV_TAB.w, 20)) { m.tab = t.id; m.cur = 0; m.scroll = 0; m.touched = false; m.fillSlot = null; m.placeCard = null; } });   // a tab switch ends 'pick a card for this slot'
  if (m.tab === 'gc') { gcFromBag(game, m, tab0); return; }   // (STARS opens the Great Constellation, a page of its own: constellation.js)
  if (hit('Escape', 'KeyI')) { game.closeMenu(); return; }
  if (clicked(HOME_BTN.x, HOME_BTN.y, HOME_BTN.w, HOME_BTN.h) || hit('KeyT')) { if (typeof homeMenu === 'function') { game.closeMenu(); game.openMenu(homeMenu()); } else teleportHome(game); return; }   // (the HOME menu: teleport, or pick the home point)
  // equipment slots are clickable from every tab but LAYER (its right page is the mastery): open the bag filtered to that slot
  if (m.tab !== 'layer' && m.tab !== 'titles' && m.tab !== 'ki') for (const slot of GEAR_SLOTS) {
    const [x, y] = EQ_POS[slot];
    if (clicked(x, y, EQ_S, EQ_S)) { m.tab = 'bag'; m.slotFilter = slot; m.cur = 0; m.scroll = 0; m.open = null; m.fillSlot = null; m.placeCard = null; return; }
  }
  if (m.tab === 'deck') return updateDeckTab(game, m);
  if (m.tab === 'cards') return updateCardsTab(game, m);
  if (m.tab === 'stats') return updateStatsTab(game, m);
  if (m.tab === 'layer') return updateLayerTab(game, m);
  if (m.tab === 'titles') return updateTitlesTab(game, m);
  if (m.tab === 'ki') return updateKiTab(game, m);
  return updateBagTab(game, m);
}
function updateDeckTab(game, m) {
  const pr = game.profile, S = TF.slot;
  const openInfo = uid => { const fi = cardStacks(pr).findIndex(st => st.cards.some(c => c.uid === uid)); if (fi >= 0) { m.open = fi; m.touched = true; } };
  const L = TF.lens;
  if (mouse.click && Math.hypot(mouse.x - L.x, mouse.y - L.y) <= L.r + 1) { m.inspect = !m.inspect; return; }
  const F = TF.fusion;
  // the fusion socket opens the card picker at its FUSION place (2026-12-23, the user: "give option to equip to fusion slot"); the
  // magnifier reads the card in it, and with no fusion card at all it is still the way to the altar
  if (clicked(F.x, F.y, F.w, F.h)) { if (pr.fusion && m.inspect) openInfo(pr.fusion); else if (pr.cards.some(c => c.fusion)) openPicker(pr, m, 3, pr.fusion); else openMerge(game, m); return; }
  // the spell slots: a card comes back down to the hand; an empty slot becomes the one the next tap fills
  for (let i = 0; i < 3; i++) if (clicked(S.xs[i], S.y, S.w, S.h)) {
    const uid = pr.spells[i];
    if (uid && m.inspect) { openInfo(uid); return; }
    openPicker(pr, m, i, uid); return;   // pops up the card picker for this slot
  }
  // the mode tabs and element chips
  for (const t of TF_MODES) if (clicked(t.x, TF.scroll.bar - 5, t.w, 11)) { m.slotPick = null; if (t.id === 'deck') circuitOpen(pr, m); return; }
  for (const ch of tfChips(pr)) if (clicked(ch.x, TF.scroll.bar - 5, ch.w, 11)) { m.elFilter = ch.id; m.sx = 0; return; }
  // scrolling: the arrows, the mouse wheel, or ←/→
  const SC = TF.scroll, list = tfList(pr, m), vis = tfVisible(), maxS = Math.max(0, list.length - vis);
  if (clicked(SC.x - 20, SC.y, 16, SC.ch) || hit('ArrowLeft')) m.sx = Math.max(0, (m.sx || 0) - (hit('ArrowLeft') ? 1 : vis - 1));
  if (clicked(SC.x + SC.w + 4, SC.y, 16, SC.ch) || hit('ArrowRight')) m.sx = Math.min(maxS, (m.sx || 0) + (hit('ArrowRight') ? 1 : vis - 1));
  if (mouse.wheel) { if (hovered(SC.x - 20, SC.y - 6, SC.w + 40, SC.ch + 12)) m.sx = Math.max(0, Math.min(maxS, (m.sx || 0) + mouse.wheel)); mouse.wheel = 0; }
  // a card in the scroll: SPELL mode puts it on a spell key (or takes it off), DECK mode adds it to the deck or takes it out
  for (let i = 0; i < vis; i++) {
    const p = tfScrollPos(i), st = list[(m.sx || 0) + i]; if (!st || !clicked(p.x, p.y, SC.cw, SC.ch)) continue;
    if (m.inspect) { m.open = cardStacks(pr).indexOf(st); m.touched = true; return; }
    if (!st.c.fusion || (typeof grimOn === 'function' && grimOn(pr))) { const sp = st.cards.find(x => pr.spells.includes(x.uid)); if (!sp && st.cards.some(x => x.uid === pr.fusion)) { openPicker(pr, m, 3, pr.fusion); return; } openPicker(pr, m, sp ? pr.spells.indexOf(sp.uid) : m.slotPick != null ? m.slotPick : Math.max(0, pr.spells.findIndex(u => !u)), st.c.uid); return; }
    const spellOf = st.cards.find(x => pr.spells.includes(x.uid)), inDeck = st.cards.find(x => pr.deck.includes(x.uid));
    if (st.c.fusion) { equipToSlot(game, st.c, 0); return; }   // a fusion card goes into the fusion socket
    if (spellOf) { pr.spells = pr.spells.map(u => u === spellOf.uid ? null : u); m.slotPick = null; game.save(); return; }
    const free = m.slotPick != null ? m.slotPick : pr.spells.findIndex(u => !u);
    if (free < 0) { game.toast('All three spell slots are full — tap a spell to put it back first', '#ffb88a'); return; }
    equipSpell(game, (inDeck || st.cards[0]).uid, free); m.slotPick = null; return;
  }
  // keys: Q/E/R put the card you point at on that key, X takes it out of the deck, B equips your best gear
  const hc = tfHovered(pr, m);
  const key = hit('KeyQ', 'Digit1') ? 0 : hit('KeyE', 'Digit2') ? 1 : hit('KeyR', 'Digit3') ? 2 : -1;
  if (key >= 0 && hc) equipSpell(game, hc.uid, key);
  if (hit('KeyX', 'Delete') && hc) { pr.deck = pr.deck.filter(u => u !== hc.uid); pr.spells = pr.spells.map(u => u === hc.uid ? null : u); game.save(); }
  if (hit('KeyD', 'Enter') && hc) openInfo(hc.uid);
  if (hit('KeyB')) bestGear(game);
}
// put a card on spell slot Q/E/R (0–2). Spells must be in the deck; when the deck is full the card takes the deck
// place of the card leaving that slot (or, for an empty slot, of the last deck card that is not a spell). A card
// moving between slots swaps with the one already there.
function equipSpell(game, uid, slot) {
  const pr = game.profile;
  if (!pr.deck.includes(uid)) {
    if (pr.deck.length >= deckMax(pr)) {
      const out = pr.spells[slot] && pr.deck.includes(pr.spells[slot]) ? pr.spells[slot] : [...pr.deck].reverse().find(u => !pr.spells.includes(u));
      if (!out) { game.toast('Deck is full — remove a card from the deck first', '#ff8a8a'); return false; }
      pr.deck[pr.deck.indexOf(out)] = uid;
    } else pr.deck.push(uid);
  }
  const from = pr.spells.indexOf(uid), was = pr.spells[slot];
  pr.spells = pr.spells.map(u => u === uid ? null : u); pr.spells[slot] = uid;
  if (from >= 0 && was && was !== uid && pr.deck.includes(was)) pr.spells[from] = was;
  game.save(); return true;
}
function bestGear(game) {
  const ch = equipBest(game.profile); game.save();
  game.toast(ch.length ? `Equipped best: ${ch.map(g => g.name).join(', ')}` : 'Already wearing your best gear', '#8fffd0');
}
// the collection scrolls by whole rows, with the wheel or by dragging the bar; the cursor moves with it (keepVisible would pull it back)
const CARD_BAR = { x: PAGE_L.x + PAGE_L.w - 13, y: CARD_GRID.y, w: 7, h: CARD_GRID.ch * CARD_GRID.rows - 14, minThumb: 22 };
const cardMaxScroll = n => Math.max(0, Math.ceil(n / CARD_GRID.cols) - CARD_GRID.rows);
function cardScrollTo(m, n, s) {
  const G = CARD_GRID; s = clamp(s, 0, cardMaxScroll(n)); if (s === m.scroll) return;
  m.cur = clamp(m.cur + (s - m.scroll) * G.cols, s * G.cols, Math.min(n - 1, (s + G.rows) * G.cols - 1)); m.scroll = s;
}
function updateCardScroll(m, n) {
  const B = CARD_BAR, max = cardMaxScroll(n);
  if (!m.wheelOn) { m.wheelOn = true; mouse.wheel = 0; }   // (scrolls from before the inventory opened don't count)
  if (mouse.wheel) { if (hovered(PAGE_L.x, PAGE_L.y, PAGE_L.w, PAGE_L.h)) cardScrollTo(m, n, m.scroll + mouse.wheel); mouse.wheel = 0; }
  if (!mouse.down) m.barDrag = false; else if (max > 0 && clicked(B.x - 3, B.y, B.w + 6, B.h)) m.barDrag = true;
  if (m.barDrag) { cardScrollTo(m, n, Math.round((mouse.y - B.y) / B.h * max)); return true; }
  return false;
}
function updateCardsTab(game, m) {
  const pr = game.profile, stacks = cardStacks(pr), list = stacks.map(st => st.c), G = CARD_GRID;
  if (updateCardScroll(m, list.length)) return;
  let mouseAct = false;
  for (let i = 0; i < G.cols * G.rows; i++) {
    const idx = m.scroll * G.cols + i; if (idx >= list.length) break;
    if (clicked(G.x + (i % G.cols) * G.cw, G.y + Math.floor(i / G.cols) * G.ch, G.cw - 6, G.ch - 12)) { mouseAct = true; m.cur = idx; }
  }
  const k = gridNav(m, list.length, G.cols);
  if (k.l || k.r || k.u || k.d) m.touched = true;
  keepVisible(m, G.cols, G.rows);
  const item = list[m.cur];
  if (!item) return;
  if ((k.ok || mouseAct) && m.fillSlot != null) {   // came from a deck slot: equip straight into it
    const slot = m.fillSlot; m.fillSlot = null;
    equipToSlot(game, item, slot); m.tab = 'deck'; m.cur = Math.min(slot, 9); m.touched = true;
    return;
  }
  if (k.ok || mouseAct) { m.open = m.cur; m.touched = true; m.confirm = null; return; }   // open the card's detail popup
  if (!m.touched) return;
  const slot = hit('KeyQ', 'Digit1') ? 0 : hit('KeyE', 'Digit2') ? 1 : hit('KeyR', 'Digit3') ? 2 : -1;
  if (slot >= 0 && (!item.fusion || (typeof grimOn === 'function' && grimOn(pr))) && equipSpell(game, item.uid, slot)) game.toast(`${cardName(item)} → spell ${'QER'[slot]}`, '#9fd8ff');
  if (hit('KeyG', 'Space') && item.fusion) { pr.fusion = pr.fusion === item.uid ? null : item.uid; game.save(); }
  // (2026-12-19, tester: "move cards around my inventory and storage more fluidly") M sends the stack's spare copies, every copy not
  // in use, to Storage (cardstore.js cstSendStack). It works anywhere: Storage already takes what a full bag can't hold.
  if (hit('KeyM') && typeof cstSendStack === 'function') { consume('KeyM'); m.confirm = null; cstSendStack(game, stacks[m.cur]); return; }
  // (2026-12-19, tester) the Spirit Cannon guard: a Ki card (ki.js isKi), the Dojo Master's gift, is never sold
  if (hit('KeyX', 'Delete') && typeof isKi === 'function' && isKi(item)) { consume('KeyX', 'Delete'); m.confirm = null; game.toast("The Dojo Master's gift can't be sold", '#ffd27a'); return; }
  if (hit('KeyX', 'Delete')) {
    const st = stacks[m.cur], t = spareOf(pr, st) || item;   // discard a spare copy first
    const sell = () => {
      if (!pr.cards.includes(t)) return;
      pr.cards = pr.cards.filter(c => c !== t); pr.deck = pr.deck.filter(u => u !== t.uid);
      pr.spells = pr.spells.map(u => u === t.uid ? null : u); if (pr.fusion === t.uid) pr.fusion = null;
      pr.gold = (pr.gold || 0) + sellCard(t); m.confirm = null; game.save(); game.toast(`Sold ${cardName(t)} for ${sellCard(t)} G`, '#ffd23f');
    };
    // J3: rank A and up asks once, in a clear panel (confirmask.js); below A the press-twice stays
    if (typeof zAskRare === 'function' && zAskRare(t)) { m.confirm = null; zAsk({ title: 'SELL THIS CARD?', name: `${cardName(t)} (rank ${RANKS[t.tier]})`, nameCol: RANK_COL[t.tier] === 'rainbow' ? '#ffe9a8' : RANK_COL[t.tier], lines: [`It is sold for ${sellCard(t)} G and leaves your cards.`, 'This cannot be undone.'], yes: 'SELL', no: 'KEEP', onYes: sell }); }
    else if (m.confirm === st.key) sell();
    else m.confirm = st.key;
  }
}
// The bag's filter cycles the six gear slots, then GOODS (Zenonia 2 potions, food, materials…)
const BAG_FILTERS = [...GEAR_SLOTS, 'goods'];
SLOT_LABEL.goods = 'GOODS';
function goodsList(pr) {
  return homeGoodsEntries(pr).filter(e => ITEMS[e.it.home].kind === 'seed').concat(goodsListZ2(pr));
}
// The FOOD tab: everything edible from home life (meals first, then bread and meat, then crops)
const FOOD_ORDER = { meal: 0, food: 1, crop: 2 };
function foodList(pr) {
  return homeGoodsEntries(pr).filter(e => ITEMS[e.it.home].kind !== 'seed')
    .sort((a, b) => FOOD_ORDER[ITEMS[a.it.home].kind] - FOOD_ORDER[ITEMS[b.it.home].kind] || ITEMS[b.it.home].sell - ITEMS[a.it.home].sell);
}
function goodsListZ2(pr) {
  return Object.keys(pr.goods || {}).map(Number).filter(i => pr.goods[i] > 0 && Z2_ITEM[i])
    .map(i => ({ idx: i, n: pr.goods[i], it: Z2_ITEM[i] }))
    .sort((a, b) => (GOODS_USE[b.it.sub] ? 1 : 0) - (GOODS_USE[a.it.sub] ? 1 : 0) || a.it.cat - b.it.cat || a.it.sub - b.it.sub || a.it.lv - b.it.lv);
}
function useGoods(game, e) {
  const pr = game.profile, use = GOODS_USE[e.it.sub], w = game.world, p = w && w.player;
  if (e.it.home) { useHomeItem(game, e.it.home); return; }
  if (!use) { game.toast(`${e.it.name}: ${goodsInfo(e.idx)}`, '#c9c1a8'); return; }
  if (use.box) {
    const tier = Math.min(9, e.it.lv > 1 ? 9 : 1 + Math.floor(Math.random() * 4));
    game.pickup({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), tier, pr.cls) });
  } else if (p && !p.dead) {
    if (use.hp) heal(w, p, p.maxHp * use.hp);
    if (use.mp) p.mp = Math.min(p.maxMp, p.mp + p.maxMp * use.mp);
    if (use.cure) p.status = {};
    game.toast(`${e.it.name} — ${use.what}${fedNote(healFeeds(game, use.hp || 0))}`, '#8fffd0');
  } else return;
  if (--pr.goods[e.idx] <= 0) delete pr.goods[e.idx];
  game.save();
}
function updateGoodsTab(game, m) {
  const pr = game.profile, list = goodsList(pr), G = BAG_GRID;
  let mouseAct = false;
  for (let i = 0; i < G.cols * G.rows; i++) {
    const idx = m.scroll * G.cols + i; if (idx >= list.length) break;
    if (clicked(G.x + (i % G.cols) * G.cs, G.y + Math.floor(i / G.cols) * G.cs, G.cs - 4, G.cs - 4)) { mouseAct = m.cur === idx; m.cur = idx; }
  }
  const k = gridNav(m, list.length, G.cols);
  keepVisible(m, G.cols, G.rows);
  const e = list[m.cur];
  if (!e) return;
  if (k.ok || mouseAct) useGoods(game, e);
  if (hit('KeyX', 'Delete')) {
    if (m.confirm === 'g' + e.idx) { if (e.it.home) delete pr.items[e.it.home]; else delete pr.goods[e.idx]; m.confirm = null; game.save(); game.toast(`${e.it.name} discarded`, '#c9c1a8'); }
    else m.confirm = 'g' + e.idx;
  }
}
function updateBagTab(game, m) {
  if (hit('KeyF')) { m.slotFilter = m.slotFilter ? BAG_FILTERS[(BAG_FILTERS.indexOf(m.slotFilter) + 1) % BAG_FILTERS.length] : BAG_FILTERS[0]; m.cur = 0; m.scroll = 0; }
  if (hit('KeyG')) { m.slotFilter = m.slotFilter === 'goods' ? null : 'goods'; m.cur = 0; m.scroll = 0; }
  if (hit('KeyA') && hit('ShiftLeft')) m.slotFilter = null;
  if (clicked(PAGE_L.x + 14, 300, 120, 14)) { m.slotFilter = null; m.cur = 0; }
  if (clicked(PAGE_L.x + PAGE_L.w - 104, 300, 90, 14)) { m.slotFilter = 'goods'; m.cur = 0; m.scroll = 0; }
  if (m.slotFilter === 'goods') return updateGoodsTab(game, m);
  const pr = game.profile, list = sortedGear(pr, m.slotFilter), G = BAG_GRID;
  let mouseAct = false;
  for (let i = 0; i < G.cols * G.rows; i++) {
    const idx = m.scroll * G.cols + i; if (idx >= list.length) break;
    if (clicked(G.x + (i % G.cols) * G.cs, G.y + Math.floor(i / G.cols) * G.cs, G.cs - 4, G.cs - 4)) { mouseAct = m.cur === idx; m.cur = idx; }   // first click selects, a second equips
  }
  const k = gridNav(m, list.length, G.cols);
  keepVisible(m, G.cols, G.rows);
  if (hit('KeyB')) bestGear(game);
  const item = list[m.cur];
  if (!item) return;
  if (k.ok || mouseAct) {   // equip (a click never takes off what you wear: U does)
    if (item.slot === 'weapon' && item.cls !== pr.cls) game.toast('That weapon is for another class', '#ff8a8a');
    else if (pr.eq[item.slot] === item.uid) game.toast(`${item.name} is equipped · U: take it off`, '#c9c1a8');
    else { pr.eq[item.slot] = item.uid; game.save(); game.toast(`Equipped ${item.name}`, '#8fffd0'); }
  }
  if (hit('KeyU') && pr.eq[item.slot] === item.uid) { pr.eq[item.slot] = null; game.save(); game.toast(`Took off ${item.name}`, '#c9c1a8'); }
  if (hit('KeyX', 'Delete')) {
    if (m.confirm === item.uid) {
      pr.gear = pr.gear.filter(g => g !== item); for (const s of GEAR_SLOTS) if (pr.eq[s] === item.uid) pr.eq[s] = null;
      pr.gold = (pr.gold || 0) + sellGear(item); m.confirm = null; game.save(); game.toast(`Sold ${item.name} for ${sellGear(item)} G`, '#ffd23f');
    } else m.confirm = item.uid;
  }
}

// ---------------------------------------------------------------- inventory drawing
function drawInventory(game, m, now) {
  if (m.lastTab !== m.tab) { if (m.lastTab) m.turnT = now; m.lastTab = m.tab; }
  drawBookChrome(m, now);
  m.tooltip = null;
  if (m.tab === 'deck') drawDeckPage(game, m, now);
  else if (m.tab === 'cards') drawCardsPage(game, m, now);
  else if (m.tab === 'stats') drawStatsPage(game, m, now);
  else if (m.tab === 'layer') drawLayerPage(game, m, now);
  else if (m.tab === 'titles') drawTitlesPage(game, m, now);
  else if (m.tab === 'ki') drawKiTab(game, m, now);
  else drawBagPage(game, m, now);
  if (m.tab === 'layer') drawLayerSkillsPage(game, m, now); else if (m.tab === 'titles') drawTitleDetailPage(game, m, now); else if (m.tab === 'ki') drawKiPage(game, m, now); else drawEquipPage(game, m, now);
  drawPageTurn(m, now);
  bookLighting(now);
  if (m.tooltip) m.tooltip();
  const hints = {
    deck: 'D: details · Q/E/R: set · X: remove · N / Shift+N: best / focus · H: finish synergy · L: lock · U: undo · O: sort · K: draw pile',   // (N and O: deckplus.js)
    // J5: / finds a card by name (cardsearch.js); J3: rank A+ cards ask in a panel instead of X twice
    cards: 'Click a card for details · Q/E/R: spell slot · G: fusion · F: element · /: find · O: sort · L: lock · X×2: sell · M: to Storage · P: auto-sell',
    bag: m.slotFilter === 'goods' ? 'Enter / click twice: use · G: back to gear · X×2: sell' : m.slotFilter === 'key' ? '↑↓ choose · Enter: switch it on / off · K: back to gear · G: goods' : 'Enter / click ×2: equip · U: take off · F: filter · G: goods · B: best · O: sort · L: lock · X×2: sell · V×2: sell weaker · P: auto-sell',
    stats: `↑↓ choose · Enter / → / click +: spend a point · R: reset all points (free, from level ${RESET_LV}, ${RESET_MAX} times)`,
    ki: 'Enter / click the button: put Ki on the Layer button, or go back to Layer',
    titles: '↑↓ choose a title · Enter / click WEAR: wear it or take it off · Y: the full Titles screen',
    layer: m.col === 1 ? '↑↓ choose a skill · Enter / click UP: spend this layer\'s XP · ← back to the layers' : '↑↓ choose · Enter / click: use this layer · → its mastery',
  }[m.tab];
  if (!m.picker && !m.circuit) text(hints + '   ·   Tab / [ ]: page   ·   Esc: close', VW / 2, 350, m.confirm ? '#ff8a8a' : '#c9c1a8', 7);
}

// THE DECK BOARD (after Triple Fantasy): a dark steel board on the left page. Three big slots across the top are
// your spells (Q / E / R) under a triangle emblem; the rest of your deck sits below as a hand of seven. Tap a hand
// card and it goes up into a spell slot (the one you picked, or the first free one); tap a slot's card and it comes
// back down. An empty hand space opens your collection to add a card. With the magnifier on, a tap shows the card's
// details instead. The fusion card waits in its socket top-left. (TF: the board's layout, updateDeckTab: the taps.)
const TF = {
  board: { x: PAGE_L.x + 4, y: 80, w: PAGE_L.w - 8, h: 244 },
  slot: { w: 64, h: 96, y: 124, xs: [PAGE_L.x + 27, PAGE_L.x + 103, PAGE_L.x + 179] },
  scroll: { x: PAGE_L.x + 22, y: 244, w: PAGE_L.w - 44, cw: 36, ch: 52, gap: 4, bar: 228 },
  fusion: { x: PAGE_L.x + 12, y: 86, w: 20, h: 27 }, lens: { x: PAGE_L.x + PAGE_L.w - 22, y: 98, r: 8 }, emblem: { x: PAGE_L.x + PAGE_L.w / 2, y: 98 },
};
// the card scroll: every card you own (one per stack), filtered by element, scrolled sideways
const tfVisible = () => Math.floor((TF.scroll.w + TF.scroll.gap) / (TF.scroll.cw + TF.scroll.gap));
const tfScrollPos = i => ({ x: TF.scroll.x + i * (TF.scroll.cw + TF.scroll.gap), y: TF.scroll.y });
function tfList(pr, m) { const st = cardStacks(pr); return m.elFilter ? st.filter(x => cardElement(x.c) === m.elFilter) : st; }
// the mode tabs and element chips above the scroll
function tfChips(pr) {
  const els = [...new Set(cardStacks(pr).map(x => cardElement(x.c)))].sort();
  const out = [{ id: null, label: 'ALL', w: 20 }, ...els.map(e => ({ id: e, label: EL_GLYPH[e] || '•', w: 12, col: TF_RING[e] }))];
  let x = PAGE_L.x + PAGE_L.w - 10; for (let i = out.length - 1; i >= 0; i--) { x -= out[i].w; out[i].x = x; x -= 2; }
  return out;
}
const TF_MODES = [{ id: 'spell', label: 'SPELL', x: PAGE_L.x + 10, w: 34 }, { id: 'deck', label: 'DECK', x: PAGE_L.x + 46, w: 34 }];
function drawDeckPage(game, m, now) {
  const pr = game.profile, B = TF.board, byId = id => pr.cards.find(c => c.uid === id);
  pageHeader('SPELL DECK', PAGE_L);
  // the board: dark slate, a steel rim, a faint grid of rivets
  ctx.save();
  const bg = ctx.createLinearGradient(0, B.y, 0, B.y + B.h); bg.addColorStop(0, '#462e1d'); bg.addColorStop(1, '#261910');
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 6 * RES; ctx.fillStyle = bg; rrect(ctx, B.x, B.y, B.w, B.h, 6); ctx.fill(); ctx.restore();
  const rim = ctx.createLinearGradient(B.x, B.y, B.x + B.w, B.y + B.h); rim.addColorStop(0, '#c8d0de'); rim.addColorStop(0.5, '#6a7488'); rim.addColorStop(1, '#402a1b');
  ctx.strokeStyle = rim; ctx.lineWidth = 2; rrect(ctx, B.x + 1, B.y + 1, B.w - 2, B.h - 2, 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1; rrect(ctx, B.x + 4, B.y + 4, B.w - 8, B.h - 8, 4); ctx.stroke();
  // the emblem: a steel triangle wheel over the slots, glowing in the spells' element when all three share one
  const E = TF.emblem, sps = pr.spells.map(byId).filter(Boolean), els = [...new Set(sps.map(cardElement))], combo = sps.length === 3 && els.length === 1 ? els[0] : null;
  ctx.save(); ctx.translate(E.x, E.y);
  ctx.fillStyle = '#2c1d12'; ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a94a8'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = combo ? TF_RING[combo] : '#6a5440'; ctx.lineWidth = 1.4; ctx.beginPath();
  for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 3; ctx.lineTo(Math.cos(a) * 10, Math.sin(a) * 10); } ctx.closePath(); ctx.stroke();
  for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 3, on = !!sps[i]; ctx.fillStyle = on ? '#ffd860' : '#563924'; ctx.beginPath(); ctx.arc(Math.cos(a) * 10, Math.sin(a) * 10, 2.6, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  const set = sps.length === 3 ? spellSet(sps.map(cardElement)) : null, pct = k => `+${Math.round(SPELL_SET[k] * 100)}%`;   // the spell set: triple, pair or mixed
  const setTxt = !set ? `SPELLS ${sps.length}/3` : set.kind === 'triple' ? `${ELEMENTS[set.lead].name.toUpperCase()} TRIPLE ${pct('triple')}` : set.kind === 'pair' ? `${ELEMENTS[set.lead].name.toUpperCase()} PAIR ${pct('pair')}` : `MIXED ${pct('mixed')} EACH`;
  // (on two lines, broken after its first word: on one, "LIGHTNING PAIR +10%" ran under the magnifier; 2026-12-25, the user)
  { const col = set ? (set.lead ? TF_RING[set.lead] : '#e8d8ff') : '#9aa4b8', i = set ? setTxt.indexOf(' ') : -1;
    if (i < 0) text(setTxt, E.x + 20, E.y, col, 6.4, 'left');
    else { text(setTxt.slice(0, i), E.x + 20, E.y - 5, col, 6.4, 'left'); text(setTxt.slice(i + 1), E.x + 20, E.y + 5, col, 6.4, 'left'); } }
  // the fusion socket and the magnifier
  const F = TF.fusion, fz = byId(pr.fusion);
  if (fz) drawTFCard(fz, F.x, F.y, F.w, F.h, now); else drawTFSlot(F.x, F.y, F.w, F.h, 'G', false, now);
  text('FUSION', F.x + F.w + 4, F.y + F.h / 2, '#9aa4b8', 5.6, 'left');
  const L = TF.lens; ctx.fillStyle = m.inspect ? '#ffd860' : '#402a1b'; ctx.beginPath(); ctx.arc(L.x, L.y, L.r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = m.inspect ? '#fff4c0' : '#8a94a8'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(L.x, L.y, L.r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = m.inspect ? '#2a1404' : '#c8d0de'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(L.x - 1, L.y - 1, 3, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(L.x + 1.2, L.y + 1.2); ctx.lineTo(L.x + 4, L.y + 4); ctx.stroke();
  // the three spell slots
  const S = TF.slot;
  for (let i = 0; i < 3; i++) {
    const x = S.xs[i], c = byId(pr.spells[i]), hov = hovered(x, S.y, S.w, S.h), pick = m.slotPick === i;
    text('QER'[i], x + S.w / 2, S.y - 6, pick ? '#ffd860' : '#c8d0de', 8);
    if (c) drawTFCard(c, x, S.y - (hov ? 2 : 0), S.w, S.h, now, { name: true, sel: pick || hov });
    else drawTFSlot(x, S.y, S.w, S.h, 'QER'[i], pick || hov, now);
  }
  // the card scroll: mode tabs (what a tap does) and element chips, then your cards sideways with arrows at the ends
  const SC = TF.scroll, by = SC.bar;
  for (const t of TF_MODES) {
    if (t.id === 'deck') dcBadge(t.x + t.w / 2, by + 0.5, 10, now);
    const on = t.id === 'spell'; ctx.fillStyle = on ? '#5a3e26' : '#2c1d12'; rrect(ctx, t.x, by - 5, t.w, 11, 3); ctx.fill();
    ctx.strokeStyle = on ? '#ffd860' : '#6a5440'; ctx.lineWidth = 0.9; rrect(ctx, t.x + 0.4, by - 4.6, t.w - 0.8, 10.2, 3); ctx.stroke();
    text(t.label, t.x + t.w / 2, by + 0.6, on || t.id === 'deck' ? '#ffe9a8' : '#9aa4b8', 6);
  }
  // (just the count when the element chips leave no room for the word)
  { const n = `${pr.spells.filter(Boolean).length}/3`, x = PAGE_L.x + 86; text(x + textW(`SPELLS ${n}`, 6) + 4 <= tfChips(pr)[0].x ? `SPELLS ${n}` : n, x, by + 0.6, '#c8d0de', 6, 'left'); }
  for (const ch of tfChips(pr)) {
    const on = (m.elFilter || null) === ch.id; ctx.fillStyle = on ? (ch.col ? hexA(ch.col, 0.35) : '#5a3e26') : '#2c1d12'; rrect(ctx, ch.x, by - 5, ch.w, 11, 3); ctx.fill();
    ctx.strokeStyle = on ? (ch.col || '#ffd860') : '#5a4636'; ctx.lineWidth = 0.9; rrect(ctx, ch.x + 0.4, by - 4.6, ch.w - 0.8, 10.2, 3); ctx.stroke();
    text(ch.label, ch.x + ch.w / 2, by + 0.6, ch.col || (on ? '#ffe9a8' : '#9aa4b8'), ch.id ? 6.5 : 6);
  }
  const list = tfList(pr, m), vis = tfVisible(); m.sx = Math.max(0, Math.min(m.sx || 0, Math.max(0, list.length - vis)));
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; rrect(ctx, SC.x - 18, SC.y - 4, SC.w + 36, SC.ch + 8, 4); ctx.fill();   // the scroll's trough
  for (let i = 0; i < vis; i++) {
    const st = list[m.sx + i], p = tfScrollPos(i); if (!st) { drawTFSlot(p.x, p.y, SC.cw, SC.ch, '', false, now); continue; }
    const c = st.c, hov = hovered(p.x, p.y, SC.cw, SC.ch), si = st.cards.findIndex(x => pr.spells.includes(x.uid)), inDeck = st.cards.some(x => pr.deck.includes(x.uid));
    const badge = si >= 0 ? 'QER'[pr.spells.indexOf(st.cards[si].uid)] : pr.fusion && st.cards.some(x => x.uid === pr.fusion) ? 'G' : '';   // (no in-the-deck dot)
    drawTFCard(c, p.x, p.y - (hov ? 2 : 0), SC.cw, SC.ch, now, { sel: hov, badge });
    if (st.n > 1) text(`×${st.n}`, p.x + SC.cw / 2, p.y - 4, '#ffe9a8', 5.6);
  }
  for (const [ax, dir] of [[SC.x - 12, -1], [SC.x + SC.w + 12, 1]]) {   // the arrows
    const can = dir < 0 ? m.sx > 0 : m.sx + vis < list.length;
    ctx.fillStyle = can ? '#c8d0de' : '#563924'; ctx.beginPath(); ctx.moveTo(ax + dir * 5, SC.y + SC.ch / 2); ctx.lineTo(ax - dir * 3, SC.y + SC.ch / 2 - 7); ctx.lineTo(ax - dir * 3, SC.y + SC.ch / 2 + 7); ctx.closePath(); ctx.fill();
  }
  if (!list.length) text('No cards of this element', PAGE_L.x + PAGE_L.w / 2, SC.y + SC.ch / 2, '#9aa4b8', 7);
  // the line under the hand: the card you point at, or what to do
  const hc = tfHovered(pr, m), iy = TF.scroll.y + TF.scroll.ch + 9;
  if (hc) {
    const sp = cardSpell(hc), pv = cardPassives(hc)[0];
    text(`${cardName(hc)} · ${sp ? `${sp.name} (${ELEMENTS[sp.el].name})` : `Fusion · ${hc.fusion.length} monsters`}`, PAGE_L.x + PAGE_L.w / 2, iy, '#f0e8d8', 6.8);   // (a fused card has no spell of its own)
    if (pv) text(`${passiveName(pv)}: ${PASSIVES[pv.id].fmt(passiveValue(pv.id, pv.tier))}`, PAGE_L.x + PAGE_L.w / 2, iy + 9, '#9fd8ff', 6.2);
  } else text(m.slotPick != null ? `Tap a card below for slot ${'QER'[m.slotPick]}` : m.inspect ? 'Magnifier on: tap a card for its details' : 'Tap a card to make it a spell · tap a spell to put it back', PAGE_L.x + PAGE_L.w / 2, iy + 4, '#9aa4b8', 6.4);
  if (m.circuit) m.tooltip = () => drawCircuit(game, m, now);
  if (m.picker) m.tooltip = () => drawPicker(game, m, now);
  const ost = m.open != null && cardStacks(pr)[m.open];   // a card's info popup, opened from this page
  if (ost) { m.stack = ost; m.tooltip = () => drawCardPopup(game, m, ost.c, now); }
}
const hovered = (x, y, w, h) => mouse.x >= x && mouse.x < x + w && mouse.y >= y && mouse.y < y + h;
function tfHovered(pr, m) {
  const byId = id => pr.cards.find(c => c.uid === id), S = TF.slot;
  for (let i = 0; i < 3; i++) if (hovered(S.xs[i], S.y, S.w, S.h)) return byId(pr.spells[i]);
  const list = tfList(pr, m);
  for (let i = 0; i < tfVisible(); i++) { const p = tfScrollPos(i), st = list[(m.sx || 0) + i]; if (st && hovered(p.x, p.y, TF.scroll.cw, TF.scroll.ch)) return st.c; }
  return null;
}
// THE CARD PICKER (after Triple Fantasy): tap a spell slot (or a card in the scroll) and a carousel pops up over the
// book: the card in the middle big with its spell and passive, its neighbours smaller and fading to each side. Scroll
// with the wheel, left/right (A/D) or the side arrows, or tap a side card to bring it to the middle; the main button
// (Enter, or a tap on the middle card) puts it on the slot. Q/E/R set it
// straight onto a key.
const PICK = { x: 40, y: 34, w: 560, h: 300, cy: 157, card: [104, 150], steps: [0, 100, 176, 232, 270], scale: [1, 0.7, 0.52, 0.4, 0.3], btn: { w: 116, h: 20, y: 296 } };
// (slot 3 is the FUSION place: fusion cards only)
const pickFuse = m => !!(m && m.picker && m.picker.slot === 3);
function pickerList(pr, m) { const fu = pickFuse(m); return tfList(pr, m).filter(st => !!st.c.fusion === fu); }
function openPicker(pr, m, slot, uid) {
  m.picker = { slot, idx: 0, pos: 0 };
  let list = pickerList(pr, m); if (m.elFilter && (!list.length || (slot === 3 && uid && !list.some(st => st.cards.some(c => c.uid === uid))))) { m.elFilter = null; list = pickerList(pr, m); }   // (never an empty page because of an element left picked)
  const i = uid ? list.findIndex(st => st.cards.some(c => c.uid === uid)) : -1;
  m.picker.idx = m.picker.pos = Math.max(0, i);
}
// another place in the open picker: the card in the middle stays if it can go there too, else the one that place holds now
function pickerPlace(pr, m, slot) {
  const st = pickerList(pr, m)[m.picker.idx], c = st && st.c, own = slot === 3 ? pr.fusion : pr.spells[slot];
  openPicker(pr, m, slot, own); if (c) { const i = pickerList(pr, m).findIndex(q => q.c === c); if (i >= 0) m.picker.idx = m.picker.pos = i; }
}
// where the card d places from the middle sits and how big it is (d can be fractional while it glides)
function pickerRect(d) {
  const a = Math.min(Math.abs(d), PICK.steps.length - 1), i = Math.floor(a), f = a - i, j = Math.min(i + 1, PICK.steps.length - 1);
  const off = PICK.steps[i] + (PICK.steps[j] - PICK.steps[i]) * f, sc = PICK.scale[i] + (PICK.scale[j] - PICK.scale[i]) * f;
  const w = PICK.card[0] * sc, h = PICK.card[1] * sc, cx = VW / 2 + Math.sign(d) * off;
  return { x: cx - w / 2, y: PICK.cy - h / 2 + (1 - sc) * 8, w, h, a };
}
function pickerBtns(p, pr, st) {
  const B = PICK.btn, cx = VW / 2, out = [];
  if (p.slot === 3) {
    const on = st && st.cards.some(x => x.uid === pr.fusion);
    out.push({ act: on ? 'remove' : 'select', label: on ? 'TAKE OFF' : 'SET AS FUSION', x: cx - B.w / 2, w: B.w });
    out.push({ act: 'close', label: 'CANCEL', x: cx + B.w / 2 + 8, w: 68 });
    out.push({ act: 'merge', label: 'MERGE CARDS', x: cx - B.w / 2 - 108, w: 100 });
    return out;
  }
  const here = st && st.cards.some(x => x.uid === pr.spells[p.slot]);
  out.push({ act: here ? 'remove' : 'select', label: here ? `TAKE OFF ${'QER'[p.slot]}` : `SET ON ${'QER'[p.slot]}`, x: cx - B.w / 2, w: B.w });
  out.push({ act: 'close', label: 'CANCEL', x: cx + B.w / 2 + 8, w: 68 });
  return out;
}
const PICK_KEYS = i => ({ x: VW / 2 - 80 + i * 34, y: PICK.y + 26, w: i === 3 ? 58 : 30, h: 14 });   // Q, E, R and FUSION
const PICK_MODE = t => ({ x: PICK.x + 12 + (t.id === 'deck' ? 38 : 0), y: PICK.y + 8, w: 34, h: 12 });
function updatePicker(game, m) {
  const pr = game.profile, p = m.picker, list = pickerList(pr, m), n = list.length;
  const go = d => { p.idx = Math.max(0, Math.min(n - 1, p.idx + d)); };
  if (hit('Escape') || (mouse.click && !hovered(PICK.x, PICK.y, PICK.w, PICK.h))) { m.picker = null; return; }
  if (hit('ArrowLeft', 'KeyA')) go(-1);
  if (hit('ArrowRight', 'KeyD')) go(1);
  if (mouse.wheel) { go(Math.sign(mouse.wheel)); mouse.wheel = 0; }
  if (clicked(PICK.x + 6, PICK.cy - 20, 22, 40)) { go(-1); return; }
  if (clicked(PICK.x + PICK.w - 28, PICK.cy - 20, 22, 40)) { go(1); return; }
  for (let i = 0; i < 4; i++) { const K = PICK_KEYS(i); if (clicked(K.x, K.y, K.w, K.h)) { if (i !== p.slot) pickerPlace(pr, m, i); return; } }
  for (const t of TF_MODES) { const R = PICK_MODE(t); if (clicked(R.x, R.y, R.w, R.h)) { if (t.id === 'deck') { m.picker = null; circuitOpen(pr, m); } return; } }
  const st = list[p.idx];
  const act = a => {
    if (a === 'close') { m.picker = null; return; }
    if (a === 'merge') { m.picker = null; openMerge(game, m); return; }
    if (!st) return;
    if (p.slot === 3) {
      if (a === 'remove') { pr.fusion = null; game.toast('Your fusion slot is empty', '#c9c1a8'); game.save(); }
      else equipToSlot(game, st.cards.find(x => x.uid === pr.fusion) || st.cards[0], 0);
      m.picker = null; return;
    }
    if (a === 'remove') { pr.spells[p.slot] = null; game.save(); m.picker = null; return; }
    const own = st.cards.find(x => pr.spells.includes(x.uid)) || st.cards.find(x => pr.deck.includes(x.uid)) || st.cards[0];
    if (equipSpell(game, own.uid, p.slot) !== false) m.picker = null;
  };
  for (const b of pickerBtns(p, pr, st)) if (clicked(b.x, PICK.btn.y, b.w, PICK.btn.h)) { act(b.act); return; }
  if (hit('Enter', 'Space')) { act(pickerBtns(p, pr, st)[0].act); return; }
  const key = hit('KeyQ', 'Digit1') ? 0 : hit('KeyE', 'Digit2') ? 1 : hit('KeyR', 'Digit3') ? 2 : -1;
  if (key >= 0 && st && p.slot === 3 && !(typeof grimOn === 'function' && grimOn(pr))) { pickerPlace(pr, m, key); return; }   // (a fusion card goes on a key only with the Grimoire: this turns to that key's cards)
  if (key >= 0 && st) { p.slot = key; act('select'); return; }
  if (hit('KeyG')) { if (p.slot === 3 || (st && st.c.fusion)) { p.slot = 3; act('select'); } else if (pr.cards.some(c => c.fusion)) pickerPlace(pr, m, 3); return; }
  // a tap on a card: the middle one is chosen, a side one glides to the middle
  for (let d = -4; d <= 4; d++) {
    const i = p.idx + d; if (i < 0 || i >= n) continue;
    const R = pickerRect(d); if (!clicked(R.x, R.y, R.w, R.h)) continue;
    if (d === 0) act(pickerBtns(p, pr, st)[0].act); else p.idx = i;
    return;
  }
}
function drawPicker(game, m, now) {
  const pr = game.profile, p = m.picker, list = pickerList(pr, m), n = list.length, P = PICK;
  p.idx = Math.max(0, Math.min(p.idx, n - 1)); p.pos += (p.idx - p.pos) * 0.22; if (Math.abs(p.idx - p.pos) < 0.01) p.pos = p.idx;
  ctx.fillStyle = 'rgba(4,6,12,0.78)'; ctx.fillRect(0, 0, VW, VH);
  // the panel: the deck board's slate and steel rim
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 14 * RES;
  const bg = ctx.createLinearGradient(0, P.y, 0, P.y + P.h); bg.addColorStop(0, '#462e1d'); bg.addColorStop(1, '#20150d');
  ctx.fillStyle = bg; rrect(ctx, P.x, P.y, P.w, P.h, 8); ctx.fill(); ctx.restore();
  const rim = ctx.createLinearGradient(P.x, P.y, P.x + P.w, P.y + P.h); rim.addColorStop(0, '#e0e6f0'); rim.addColorStop(0.45, '#7a8498'); rim.addColorStop(1, '#3a2618');
  ctx.strokeStyle = rim; ctx.lineWidth = 2.2; rrect(ctx, P.x + 1.1, P.y + 1.1, P.w - 2.2, P.h - 2.2, 8); ctx.stroke();
  // header: mode tabs, the title, the count; the spell keys under the title
  for (const t of TF_MODES) {
    const R = PICK_MODE(t), on = t.id === 'spell'; if (t.id === 'deck') dcBadge(R.x + R.w / 2, R.y + R.h / 2, 11, now);
    ctx.fillStyle = on ? '#5a3e26' : '#2c1d12'; rrect(ctx, R.x, R.y, R.w, R.h, 3); ctx.fill();
    ctx.strokeStyle = on ? '#ffd860' : '#6a5440'; ctx.lineWidth = 0.9; rrect(ctx, R.x + 0.4, R.y + 0.4, R.w - 0.8, R.h - 0.8, 3); ctx.stroke();
    text(t.label, R.x + R.w / 2, R.y + 6.4, on || t.id === 'deck' ? '#ffe9a8' : '#9aa4b8', 6);
  }
  goldTitle(p.slot === 3 ? 'CHOOSE A FUSION CARD' : 'CHOOSE A SPELL', VW / 2, P.y + 14, 11, now);
  text(n ? `${p.idx + 1} / ${n}` : '', P.x + P.w - 14, P.y + 14, '#9aa4b8', 7, 'right');
  for (let i = 0; i < 4; i++) {
    const K = PICK_KEYS(i), on = p.slot === i, has = !!(i === 3 ? pr.fusion : pr.spells[i]);
    ctx.fillStyle = on ? '#6a4a10' : '#2c1d12'; rrect(ctx, K.x, K.y, K.w, K.h, 3); ctx.fill();
    ctx.strokeStyle = on ? '#fff4c0' : '#6a5440'; ctx.lineWidth = 0.9; rrect(ctx, K.x + 0.4, K.y + 0.4, K.w - 0.8, K.h - 0.8, 3); ctx.stroke();
    const ks = (i === 3 ? 'FUSION' : 'QER'[i]) + (has ? ' ●' : ''); if (on) text(ks, K.x + K.w / 2, K.y + 7.4, '#fff4c0', 7.5); else text(ks, K.x + K.w / 2, K.y + 7.4, '#c8d0de', 7);
  }
  if (!n) text(p.slot === 3 ? 'No fusion cards yet: merge 2 or 3 cards at the altar' : 'No cards to choose from', VW / 2, P.cy, p.slot === 3 ? '#e8d2a0' : '#9aa4b8', 9);
  // the carousel, the far cards first
  ctx.save(); rrect(ctx, P.x + 30, P.y + 44, P.w - 60, 192, 4); ctx.clip();
  const order = []; for (let i = 0; i < n; i++) { const d = i - p.pos; if (Math.abs(d) < 4.6) order.push([i, d]); }
  order.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  for (const [i, d] of order) {
    const st = list[i], R = pickerRect(d), si = st.cards.findIndex(x => pr.spells.includes(x.uid));
    const badge = si >= 0 ? 'QER'[pr.spells.indexOf(st.cards[si].uid)] : pr.fusion && st.cards.some(x => x.uid === pr.fusion) ? 'G' : '';   // (only the key it is set on: no in-the-deck dot)
    ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, 1.15 - R.a * 0.22)) * (R.a > 3.6 ? Math.max(0, 4.6 - R.a) : 1);
    if (R.a < 0.5) { ctx.shadowColor = TF_RING[cardElement(st.c)] || '#ffd860'; ctx.shadowBlur = 18 * RES; ctx.fillStyle = '#22160e'; rrect(ctx, R.x, R.y, R.w, R.h, 8); ctx.fill(); ctx.shadowBlur = 0; }
    drawTFCard(st.c, R.x, R.y, R.w, R.h, now, { name: R.a < 0.5, sel: R.a < 0.5, badge });
    if (R.a > 0.5) { ctx.fillStyle = `rgba(4,6,12,${Math.min(0.55, R.a * 0.18)})`; rrect(ctx, R.x, R.y, R.w, R.h, 4); ctx.fill(); }
    if (st.n > 1 && R.a < 0.5) text(`×${st.n}`, R.x + R.w / 2, R.y - 6, '#ffe9a8', 7);
    ctx.restore();
  }
  ctx.restore();
  for (const [ax, dir] of [[P.x + 17, -1], [P.x + P.w - 17, 1]]) {   // the side arrows
    const can = dir < 0 ? p.idx > 0 : p.idx < n - 1, hov = hovered(ax - 11, P.cy - 20, 22, 40);
    ctx.fillStyle = can ? (hov ? '#ffd860' : '#c8d0de') : '#563924'; ctx.beginPath(); ctx.moveTo(ax + dir * 7, P.cy); ctx.lineTo(ax - dir * 5, P.cy - 11); ctx.lineTo(ax - dir * 5, P.cy + 11); ctx.closePath(); ctx.fill();
  }
  // the middle card's spell and passive
  const st = list[p.idx];
  if (st) {
    const c = st.c, sp = cardSpell(c), pv = cardPassives(c)[0];
    text(`${cardName(c)}  ·  ${rankLabel(c)}`, VW / 2, 248, '#ffffff', 8.5);
    text(sp ? `${sp.name} (${ELEMENTS[sp.el].name}) · ${sp.stat ? sp.desc : `${sp.power} power`} · ${sp.mp} MP` : `Fusion · ${c.fusion.length} monsters · ${fusionPower(c)} power`, VW / 2, 261, '#f0c27a', 7);
    if (pv) text(`${passiveName(pv)}: ${PASSIVES[pv.id].fmt(passiveValue(pv.id, pv.tier))}`, VW / 2, 273, '#9fd8ff', 6.6);
  }
  // the buttons
  for (const b of pickerBtns(p, pr, st)) {
    const main = b.act !== 'close' && b.act !== 'merge';
    popupButton({ label: b.label, act: b.act === 'remove' ? 'undeck' : b.act === 'close' || b.act === 'merge' ? b.act : p.slot === 3 ? 'fusion' : 'deck', col: main ? '#ffd860' : '#c8d0de', x: b.x, y: P.btn.y, w: b.w, h: P.btn.h, primary: b.act === 'select', danger: b.act === 'remove' }, now);
    if (b.act === 'merge') {   // (a slight glow round MERGE CARDS, breathing slowly: 2026-12-25, the user)
      const k = 0.5 + 0.5 * Math.sin(now / 700); ctx.save(); ctx.shadowColor = '#ffc860'; ctx.shadowBlur = (4 + 4 * k) * RES;
      ctx.strokeStyle = `rgba(255,216,120,${(0.8 + 0.2 * k).toFixed(2)})`; ctx.lineWidth = 1.2; rrect(ctx, b.x + 0.5, P.btn.y + 0.5, b.w - 1, P.btn.h - 1, 4); ctx.stroke(); ctx.restore();
    }
  }
  text('←/→ or wheel: scroll · Enter / tap the middle card: choose · Q/E/R: set on a key · G: fusion · O: sort · F: element · Esc: close', VW / 2, 350, '#c9c1a8', 7);   // (O / F: deckplus.js, 2026-12-01)
}
// The hero stands in the gap between the top row of cards and the name plate; at this size his head clears the cards.
const DECK_HERO_SCALE = 1.6;
// The seal behind the hero: a warm wash, then an engraved double ring in brown ink and gold leaf with tick marks, a
// slowly turning band of rune dots, and a six-point star inscribed inside — the same ink and gilt as the page rules.
// a raised brass/leather plate
function plate3D(x, y, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#5a3a22'); g.addColorStop(1, '#2a160a');
  ctx.fillStyle = g; rrect(ctx, x, y, w, h, 5); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#e0b060'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 5); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,230,170,0.35)'; ctx.beginPath(); ctx.moveTo(x + 4, y + 2); ctx.lineTo(x + w - 4, y + 2); ctx.stroke();
}
// a recessed, empty card socket carved into the page
// C9 (2026-11-27): emptySlot3D() removed here, it was never called.

// Right page: a dense character sheet — gear, vitals, stats, spells, fusion and every active passive
function drawEquipPage(game, m, now) {
  const pr = game.profile, st = profileStats(pr), P = PAGE_R, X0 = P.x + 12, X1 = P.x + P.w - 12;
  goldTitle('CHARACTER', P.x + P.w / 2, 66, 12, now);
  // gear row
  for (const slot of GEAR_SLOTS) {
    const [x, y] = EQ_POS[slot];
    const g = pr.gear.find(it => it.uid === pr.eq[slot]);
    const up = pr.gear.some(it => it.slot === slot && it !== g && isUpgrade(pr, it));
    drawGearSlot(g, x, y, EQ_S, now, { up, sel: m.tab === 'bag' && m.slotFilter === slot, slot });
    ink(SLOT_LABEL[slot], x + EQ_S / 2, y + EQ_S + 8, INK_SOFT, 5.8, 'center');
  }
  // identity line
  const lv = pr.lv || 1;
  ink(`LV ${lv}  ${className(pr.cls).toUpperCase()}`, X0, 134, INK, 9);
  if (statPoints(pr) > 0) drawStatBadge(statPoints(pr), now);
  else { const W = wornSets(pr), S = Object.keys(W).sort((a, b) => W[b].n - W[a].n)[0]; if (S) ink(`${GEAR_SETS[S].name} ${W[S].n}/6`, X1, 134, '#2a5a8a', 8, 'right'); else ink((pr.look && pr.look.name) || 'Hero', X1, 134, INK_SOFT, 8.5, 'right'); }
  sectionRule(140);
  // the full stat sheet: core stats, then offence, defence and sustain (passives from deck, gear and fusion included)
  const pv = k => st.passives[k] || 0, pc = v => `${Math.round(v)}%`;
  const crit = st.crit + Math.round(pv('crit')), mamp = Math.round((CLASSES[pr.cls].style === 'mage' ? 1.3 : 1) * (1 + st.atk / 40) * 100);
  const sheet = [
    ['MAX HP', st.hp, '#b8301a'], ['MAX MP', st.mp, '#2a6ad0'], ['ATK', st.atk, '#a8461c'],
    ['DEF', st.def, '#5a6a7a'], ['SPEED', st.spd, null], ['CRIT', crit + '%', '#c8761c'],
    ['P.ATK', Math.round(st.atk * (1 + pv('brutal') / 100)), null], ['M.AMP', mamp + '%', '#7a3ac8'], ['ATK SPD', '+' + pc(pv('frenzy')), null],
    ['MOVE', '+' + pc(pv('swift')), null], ['GUARD', '−' + pc(pv('hide')), null], ['DODGE', pc(pv('evade')), null],
    ['LIFE STEAL', pc(pv('vamp')), null], ['REGEN', pv('regen').toFixed(2) + '%/s', null], ['MP REGEN', (MP_REGEN + MANA_FONT_MP * pv('mana') / 100).toFixed(2) + '/s', null],
    ['THORNS', pc(pv('thorns')), null], ['SHIELD', pc(pv('barrier')), null], ['LAST STAND', '+' + pc(pv('last')), null],
  ];
  inset3D(X0 - 2, 141.5, X1 - X0 + 4, 45);
  sheet.forEach(([k, v, col], i) => {   // three columns of six rows
    const cw = (X1 - X0) / 3, cx = X0 + 3 + (i % 3) * cw, y = 146.5 + Math.floor(i / 3) * 6.8;
    const dim = typeof v === 'string' && /^[+−]?0(\.0)?%/.test(v);   // a zero reads softer
    ink(k, cx, y, INK_SOFT, 5.4); ink(String(v), cx + cw - 7, y, dim ? 'rgba(90,60,30,0.45)' : col || INK, 6, 'right');
  });
  // spells
  sectionHead('SPELLS  (Q · E · R)', 192);
  const byId = id => pr.cards.find(c => c.uid === id);
  pr.spells.forEach((u, i) => {
    const y = 203 + i * 12, c = byId(u);
    keyGem('QER'[i], X0 + 1, y);
    if (!c || c.fusion) { ink('— empty —', X0 + 14, y, 'rgba(90,60,30,0.6)', 7, 'left', false); return; }
    const sp = cardSpell(c);
    const stats = `${sp.stat || `${sp.power} pow`} · ${sp.mp} MP · ${(sp.cd / 1000).toFixed(1)}s`, left = X0 + 14 + textW(sp.name, 7.2) + 6, room = X1 - textW(stats, 6.6, false) - 6 - left;
    const kind = [sp.sup ? sp.sup.label : `${ELEMENTS[sp.el].name} ${ARCH[sp.arch].name}`, ELEMENTS[sp.el].name].find(s => textW(s, 6.8, false) <= room);
    ink(sp.name, X0 + 14, y, '#3a2414', 7.2); if (kind) ink(kind, left, y, EL_INK[sp.el], 6.8, 'left', false); ink(stats, X1, y, INK_SOFT, 6.6, 'right', false);
  });
  // fusion
  const fz = byId(pr.fusion);
  sectionHead('FUSION  (G)', 242);
  if (fz) {
    ink(`${fz.name}`, X0, 253, '#3a2414', 7.2);
    ink(`${RANKS[fz.tier]} · power ${fusionPower(fz)} · ${fz.fusion.length} monsters`, X1, 253, INK_SOFT, 6.6, 'right', false);
  } else ink('No fusion card yet: tap the socket on the Spell Deck page', X0, 253, 'rgba(90,60,30,0.6)', 7, 'left', false);
  // every active passive (deck + gear + fusion), two columns
  const pas = Object.entries(st.passives).sort((a, b) => b[1] / PASSIVES[b[0]].cap - a[1] / PASSIVES[a[0]].cap);
  sectionHead(`ACTIVE PASSIVES  (${pas.length})`, 266);
  pas.slice(0, 12).forEach(([id, v], i) => {
    const cx = X0 + (i % 2) * 124, y = 277 + Math.floor(i / 2) * 8.4;
    const capped = v >= PASSIVES[id].cap - 0.01;
    ink(PASSIVES[id].name, cx, y, '#2a5a8a', 6.6);
    ink((v < 10 ? v.toFixed(1) : Math.round(v)) + (capped ? ' max' : ''), cx + 118, y, capped ? '#b04010' : INK, 6.6, 'right');
  });
  if (!pas.length) ink('Equip cards in your deck to gain their passives', X0, 278, 'rgba(90,60,30,0.6)', 7, 'left', false);
}
// element colours dark enough to read on parchment
const EL_INK = { fire: '#c84a10', ice: '#1a7aa8', lightning: '#9a8a00', earth: '#8a5a20', wind: '#1a8a4a', dark: '#6a2aa8', poison: '#4a8a10', holy: '#a8761c' };
function sectionRule(y) {
  ctx.strokeStyle = 'rgba(154,164,184,0.35)'; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(PAGE_R.x + 12, y); ctx.lineTo(PAGE_R.x + PAGE_R.w - 12, y); ctx.stroke();
}
function sectionHead(str, y) {
  // a small red ribbon banner with forked tail, then a gilt rule
  const x = PAGE_R.x + 9, w = textW(str, 7) + 14;
  ctx.save(); ctx.shadowColor = 'rgba(60,20,0,0.45)'; ctx.shadowBlur = 2 * RES; ctx.shadowOffsetY = 1 * RES;
  const g = ctx.createLinearGradient(0, y - 5, 0, y + 5);
  g.addColorStop(0, '#c83a2a'); g.addColorStop(1, '#7a1a10');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x + w, y - 5); ctx.lineTo(x + w - 4, y); ctx.lineTo(x + w, y + 5); ctx.lineTo(x, y + 5); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x + 1, y - 4, w - 3, 1);
  text(str, x + 5, y + 0.3, '#fff1d8', 7, 'left');
  const gl = ctx.createLinearGradient(x + w + 2, 0, PAGE_R.x + PAGE_R.w - 12, 0);
  gl.addColorStop(0, 'rgba(176,120,40,0.8)'); gl.addColorStop(1, 'rgba(176,120,40,0)');
  ctx.fillStyle = gl; ctx.fillRect(x + w + 2, y - 0.5, PAGE_R.x + PAGE_R.w - 12 - x - w - 2, 1);
}

// (2026-12-19, tester: the title said /200; the bag holds CARD_BAG_MAX, core.js)
function drawCardsPage(game, m, now) {
  const pr = game.profile, stacks = cardStacks(pr), list = stacks.map(st => st.c), G = CARD_GRID;
  pageHeader(m.fillSlot != null ? `CHOOSE A CARD · SLOT ${m.fillSlot + 1}` : (m.cardEl ? `${ELEMENTS[m.cardEl].name.toUpperCase()} CARDS (${list.length})` : `CARD COLLECTION (${pr.cards.length}/${CARD_BAG_MAX})`), PAGE_L);
  if (m.fillSlot != null) ink('Click a card to equip it into that deck slot · Esc: cancel', PAGE_L.x + PAGE_L.w / 2, 82, '#2a7a2a', 7, 'center', false);
  for (let i = 0; i < G.cols * G.rows; i++) {
    const idx = m.scroll * G.cols + i;
    const x = G.x + (i % G.cols) * G.cw, y = G.y + Math.floor(i / G.cols) * G.ch;
    if (idx >= list.length) { ctx.strokeStyle = 'rgba(110,80,40,0.25)'; rrect(ctx, x, y, G.cw - 8, G.ch - 14, 3); ctx.stroke(); continue; }
    const c = list[idx];
    const badge = pr.fusion === c.uid ? 'G' : pr.spells.includes(c.uid) ? 'QER'[pr.spells.indexOf(c.uid)] : '';   // (no in-the-deck dot)
    const n = stacks[idx].n;
    if (n > 1) {   // a stack: two card edges peek out behind, and a count chip
      for (let k = Math.min(2, n - 1); k >= 1; k--) { ctx.fillStyle = k === 2 ? 'rgba(60,40,20,0.35)' : 'rgba(60,40,20,0.55)'; rrect(ctx, x + 3 + k * 1.6, y + 2 - k * 1.6, G.cw - 10, G.ch - 12, 3); ctx.fill(); }
    }
    drawCollectionTile(c, x, y, G.cw - 6, G.ch - 8, now, { sel: m.touched && idx === m.cur, badge });
    if (n > 1) {
      const s = `×${n}`, cw = textW(s, 6.5) + 6, cx = x + (G.cw - 6) / 2 - cw / 2, cy = y - 3;   // (on the top edge: the stats sit at the foot)
      ctx.fillStyle = '#24180f'; rrect(ctx, cx, cy, cw, 9, 3); ctx.fill();
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 0.7; rrect(ctx, cx + 0.4, cy + 0.4, cw - 0.8, 8.2, 3); ctx.stroke();
      text(s, cx + cw / 2, cy + 4.7, '#ffe9a8', 6.5);
    }
  }
  if (!list.length) ink('No cards yet — hunt monsters in the Wilds!', PAGE_L.x + PAGE_L.w / 2, 190, INK_SOFT, 9, 'center');
  const max = cardMaxScroll(list.length), B = CARD_BAR;
  if (max > 0) {   // the scrollbar
    const th = Math.max(B.minThumb, B.h * G.rows / (max + G.rows)), ty = B.y + (B.h - th) * m.scroll / max, g = ctx.createLinearGradient(B.x, 0, B.x + B.w, 0); g.addColorStop(0, '#fff0b8'); g.addColorStop(0.5, '#e0a832'); g.addColorStop(1, '#8a5a14');
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill(); ctx.fillStyle = g; rrect(ctx, B.x, ty, B.w, th, 3); ctx.fill();
  }
  // a clicked card opens as a detail popup with its actions (drawn last, over the pages)
  const st = m.open != null && stacks[m.open];
  if (st) { m.stack = st; m.tooltip = () => drawCardPopup(game, m, st.c, now); }
}

function drawGoodsPage(game, m, now) {
  const pr = game.profile, list = goodsList(pr), G = BAG_GRID;
  pageHeader(`BAG · GOODS (${list.reduce((s, e) => s + e.n, 0)})`, PAGE_L);
  for (let i = 0; i < G.cols * G.rows; i++) {
    const idx = m.scroll * G.cols + i;
    const x = G.x + (i % G.cols) * G.cs, y = G.y + Math.floor(i / G.cols) * G.cs;
    if (idx >= list.length) { ctx.strokeStyle = 'rgba(110,80,40,0.25)'; rrect(ctx, x, y, G.cs - 4, G.cs - 4, 3); ctx.stroke(); continue; }
    const e = list[idx];
    drawGearSlot({ tier: e.it.tier, icon: e.it.home ? itemIcon(e.it.home) : ITEM2_BASE + e.idx }, x, y, G.cs - 4, now, { sel: idx === m.cur, badge: e.n > 1 ? '×' + e.n : '' });
  }
  if (!list.length) ink('No goods yet — monsters and chests drop them.', PAGE_L.x + PAGE_L.w / 2, 190, INK_SOFT, 9, 'center');
  const e = list[m.cur], y0 = G.y + G.rows * G.cs + 2;
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; rrect(ctx, PAGE_L.x + 10, y0, PAGE_L.w - 20, PAGE_L.y + PAGE_L.h - y0 - 8, 4); ctx.fill();
  ink('click here: show gear', PAGE_L.x + 14, 304, INK_SOFT, 7);
  if (e) {
    ink(`${e.it.name}  ×${e.n}`, PAGE_L.x + 16, y0 + 9, INK, 9);
    const H = e.it.home && ITEMS[e.it.home];
    ink(H ? (H.tool ? 'TOOL' : H.use ? 'FARM GOODS' : H.kind === 'seed' ? 'SEEDS' : H.kind === 'crop' ? 'CROP · EDIBLE' : H.kind === 'rare' ? 'RARE CROP' : 'FOOD') : GOODS_USE[e.it.sub] ? 'USABLE' : e.it.cat === 3 ? 'MATERIAL' : 'GOODS', PAGE_L.x + PAGE_L.w - 16, y0 + 9, '#2a7a2a', 8, 'right');
    inkWrap(H ? `${H.desc}${H.hunger ? ` · +${H.hunger} hunger · Enter / click again: eat` : ''}` : goodsInfo(e.idx) + (GOODS_USE[e.it.sub] ? ' · Enter / click again: use' : ''), PAGE_L.x + 16, y0 + 22, PAGE_L.w - 32, 7.5, '#2a5a8a', 10);
  }
}
// an item in short (2026-12-21, the bag's details): its numbers, and its bonus powers by name only
function gearShort(g) {
  const s = g.stats || {}, n = [];
  if (g.sock) n.push('◆ socketed');
  if (g.q) n.push(`${'★'.repeat(g.q)} ${GEAR_QUALITY[g.q].name}`);
  if (s.atk) n.push(`+${s.atk} ATK`);
  if (s.hp) n.push(`+${s.hp} HP`);
  if (s.def) n.push(`+${s.def} DEF`);
  if (s.spd) n.push(`+${s.spd} SPD`);
  if (s.crit) n.push(`+${s.crit}% CRIT`);
  if (s.mp) n.push(`+${s.mp} MP`);
  if (g.dur != null && typeof gearDurMax === 'function') n.push(g.dur <= 0 ? 'BROKEN: half stats' : `Durability ${Math.ceil(g.dur)}/${gearDurMax(g)}`);
  const p = (g.bonus || []).filter(b => PASSIVES[b.id]).map(b => PASSIVES[b.id].name);
  return { nums: n.join(' · '), powers: p.length ? `Powers: ${p.join(' · ')}` : '' };
}
function drawBagPage(game, m, now) {
  if (m.slotFilter === 'goods') return drawGoodsPage(game, m, now);
  const pr = game.profile, list = sortedGear(pr, m.slotFilter), G = BAG_GRID;
  pageHeader(m.slotFilter ? `BAG · ${SLOT_LABEL[m.slotFilter]}` : `BAG (${pr.gear.length}/80)`, PAGE_L);
  for (let i = 0; i < G.cols * G.rows; i++) {
    const idx = m.scroll * G.cols + i;
    const x = G.x + (i % G.cols) * G.cs, y = G.y + Math.floor(i / G.cols) * G.cs;
    if (idx >= list.length) { ctx.strokeStyle = 'rgba(110,80,40,0.25)'; rrect(ctx, x, y, G.cs - 4, G.cs - 4, 3); ctx.stroke(); continue; }
    const g = list[idx];
    drawGearSlot(g, x, y, G.cs - 4, now, { sel: idx === m.cur, badge: pr.eq[g.slot] === g.uid ? 'E' : '', up: pr.eq[g.slot] !== g.uid && isUpgrade(pr, g) });
  }
  if (!list.length) ink('Nothing here yet.', PAGE_L.x + PAGE_L.w / 2, 190, INK_SOFT, 9, 'center');
  const g = list[m.cur];
  const y0 = G.y + G.rows * G.cs + 2;
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; rrect(ctx, PAGE_L.x + 10, y0, PAGE_L.w - 20, PAGE_L.y + PAGE_L.h - y0 - 8, 4); ctx.fill();
  // (2026-12-21, the user: "words are over lapping in bag equipment" / "it gets over lapped ... in phone": on a phone the key strip
  // at the foot already shows F and G, so this row gives its room to the item's lines; on a computer a set piece takes it too)
  const keysRow = (!g || !g.set) && !(typeof TOUCH !== 'undefined' && TOUCH.on);
  if (keysRow) {
    ink(m.slotFilter ? 'click here: show all' : 'F: filter by slot', PAGE_L.x + 14, 304, INK_SOFT, 7);
    ink('G / click: GOODS ▸', PAGE_L.x + PAGE_L.w - 16, 304, '#2a7a2a', 7, 'right');
  }
  if (g) {
    const cur = pr.gear.find(x => x.uid === pr.eq[g.slot]);
    // (2026-12-05, the user: "some words are overlapping in gear titles": a long name, "Emberforged Strengthened Leather Gauntlet",
    // ran under "ACCESSORY · RANK D". The name now gets the room left of the slot and rank: a little smaller first, then cut with …)
    const rk = `${SLOT_LABEL[g.slot]} · RANK ${RANKS[g.tier]}`, room = PAGE_L.w - 32 - textW(rk, 8) - 10;
    let nsz = 9; while (nsz > 7.5 && textW(g.name, nsz) > room) nsz -= 0.5;
    let nm = g.name; if (textW(nm, nsz) > room) { while (nm.length > 1 && textW(nm + '…', nsz) > room) nm = nm.slice(0, -1); nm = nm.trimEnd() + '…'; }
    ink(nm, PAGE_L.x + 16, y0 + 9, INK, nsz);
    ink(rk, PAGE_L.x + PAGE_L.w - 16, y0 + 9, rankColor(g.tier, now), 8, 'right');
    // (2026-12-21) the lines were the long ones (every bonus power's whole sentence), wrapped with no end: a 4th line ran over the
    // F / G row, and with a phone's bigger letters a 5th ran out of the box. Now: the numbers on one or two lines, the bonus powers by
    // name only (their full wording is in ALL STATS, C), the set, then Equipped. Each takes only the lines left above the bottom.
    const X = PAGE_L.x + 16, W = PAGE_L.w - 32, bottom = keysRow ? 298 : PAGE_L.y + PAGE_L.h - 12;
    const lh = (sz, base) => base * (typeof setTextPx === 'function' ? setTextPx(fontPx(sz)) / fontPx(sz) : 1);
    const fit = (y, sz, base) => Math.floor((bottom - y) / lh(sz, base)) + 1;
    // (on a phone the lines sit a little closer, so a 4th fits: the set, or what you wear now)
    const big = typeof TOUCH !== 'undefined' && TOUCH.on, LH = big ? 9.2 : 10, S = gearShort(g); let yy = y0 + (big ? 20 : 22);
    yy = inkWrap(S.nums, X, yy, W, 7.5, '#2a5a8a', LH, { max: Math.max(1, Math.min(2, fit(yy, 7.5, LH))) });
    if (S.powers && fit(yy, 7.5, LH) >= 1) yy = inkWrap(S.powers, X, yy, W, 7.5, '#7a5a1a', LH, { max: 1 });
    if (g.set && fit(yy, 7, LH) >= 1) yy = inkWrap(setLine(pr, g.set), X, yy, W, 7, '#7a3ac8', LH, { max: 1 });
    if (cur && cur !== g && fit(yy, 7, LH) >= 1) inkWrap(`Equipped: ${gearShort(cur).nums}`, X, yy, W, 7, INK_SOFT, LH, { max: 1 });
  }
}

function polyAt(P, k) {   // point at fraction k along a polyline
  const L = []; let tot = 0;
  for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); L.push(l); tot += l; }
  let d = k * tot;
  for (let i = 0; i < L.length; i++) { if (d <= L[i]) { const t = d / (L[i] || 1); return [P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t]; } d -= L[i]; }
  return P[P.length - 1];
}

// ---------------------------------------------------------------- LAYER page (choose the Layer element)
// AUTO follows your spell cards (as before); or lock the transcendence to one element. Saved in profile.layerChoice.
const LAYER_CHOICES = ['holy', 'lightning', 'fire', 'water', 'earth', 'grass', 'wind', 'dark'];   // one for every element in the game
const LAYER_DESC = {
  holy: 'Radiant gold · every hit also heals you',
  lightning: 'Blue storm · shocks foes (0.5 s stun)', fire: 'Orange-gold blaze · burns foes',
  water: 'Aqua tide · freezes foes (−60% speed)', earth: 'Amber stone · cracks armour (+25% damage)',
  grass: 'Green growth · heavy poison',
  wind: 'Jade gale · lifts and knocks foes back', dark: 'Violet abyss · drains 25% as HP',
}
const LAYER_ROW = i => ({ x: PAGE_L.x + 14, y: 94 + i * 25, w: PAGE_L.w - 28, h: 23 });   // (eight rows: one per element)
const LAYER_ROWS = LAYER_CHOICES;   // (Ki has its own tab: chi.js)
function setLayerChoice(game, id) {
  game.profile.layerChoice = id; game.save();
  game.toast(`Layer element: ${LAYER_ELS[id].name}`, LAYER_ELS[id].mote);
}
function updateLayerTab(game, m) {
  m.col = m.col || 0; m.sk = m.sk || 0;
  for (let i = 0; i < LAYER_ROWS.length; i++) { const R = LAYER_ROW(i); if (clicked(R.x, R.y, R.w, R.h)) { m.cur = i; m.col = 0; setLayerChoice(game, LAYER_ROWS[i]); return; } }   // a click on a layer always counts, even from the mastery page
  if (updateLayerSkills(game, m)) return;   // the mastery page has the keys
  const k = navInput(), n = LAYER_ROWS.length;
  if (k.r) { m.col = 1; return; }
  if (k.u) m.cur = (m.cur + n - 1) % n;
  if (k.d) m.cur = (m.cur + 1) % n;
  m.cur = clamp(m.cur, 0, n - 1);
  if (k.ok) setLayerChoice(game, LAYER_ROWS[m.cur]);
}
// element icons from the user's icon sheet (assets/ui/elements.png, 12 × 96 px, in sheet order); AUTO uses the star
const ELEM_ICON = { fire: 0, water: 1, earth: 2, wind: 3, lightning: 4, ice: 5, grass: 6, poison: 7, metal: 8, light: 9, holy: 9, auto: 9, dark: 10, time: 11 };
function drawElementIcon(id, cx, cy, size, now, glow, col) {
  const im = img('assets/ui/elements.png'), i = ELEM_ICON[id]; if (i == null || !im || !im.naturalWidth) return;
  if (glow) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(cx, cy, size * 0.2, cx, cy, size * 0.85);
    g.addColorStop(0, rgbaOf(col || '#ffffff', 0.35 + 0.15 * Math.sin(now / 300))); g.addColorStop(1, rgbaOf(col || '#ffffff', 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, size * 0.85, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(im, i * 96, 0, 96, 96, Math.round(cx - size / 2), Math.round(cy - size / 2), size, size); ctx.restore();
}
function drawLayerPage(game, m, now) {
  const pr = game.profile, choice = LAYER_ELS[pr.layerChoice] ? pr.layerChoice : 'holy';
  pageHeader('LAYER', PAGE_L);
  const kiOn = pr.layerChoice === 'ki';
  ink(kiOn ? 'Your Layer button is set to KI (see the KI tab)' : `Your transcendence: ${LAYER_ELS[choice].name.toUpperCase()}`, PAGE_L.x + PAGE_L.w / 2, 86, INK, 8, 'center');
  LAYER_CHOICES.forEach((id, i) => {
    const R = LAYER_ROW(i), sel = m.cur === i, on = !kiOn && choice === id, L = LAYER_ELS[id];
    const [lr, lg, lb] = cssRgba(L.body), beat = 0.5 + 0.5 * Math.sin(now / 320);
    ctx.fillStyle = on ? `rgba(${lr},${lg},${lb},0.34)` : sel ? 'rgba(120,140,180,0.28)' : 'rgba(255,255,255,0.05)'; rrect(ctx, R.x, R.y, R.w, R.h, 5); ctx.fill();
    if (on) {   // the equipped layer: a gold frame that breathes in its own colour's glow, and a gold bar down its edge
      ctx.save(); ctx.shadowColor = L.body; ctx.shadowBlur = (5 + 3 * beat) * RES; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 5); ctx.stroke(); ctx.restore();
      ctx.fillStyle = '#ffd23f'; rrect(ctx, R.x + 2, R.y + 3, 3, R.h - 6, 1.5); ctx.fill();
    } else if (sel) { ctx.strokeStyle = '#ffd860'; ctx.lineWidth = 1; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 5); ctx.stroke(); }
    drawElementIcon(id, R.x + 15, R.y + R.h / 2, 20, now, on || sel, L.halo);
    ink(`${L.name} · ${{ holy: 'Holy', lightning: 'Lightning', fire: 'Fire', water: 'Water', earth: 'Earth', grass: 'Grass', wind: 'Wind', dark: 'Dark' }[id]}`, R.x + 30, R.y + 7, id === 'holy' ? '#8a5a00' : L.halo, 8);
    ink(LAYER_DESC[id], R.x + 30, R.y + 17, INK_SOFT, 6.2, 'left', false);
    if (on) {
      const bw = 58, bh = 16, bx = R.x + R.w - bw - 5, by = R.y + (R.h - bh) / 2, gg = ctx.createLinearGradient(0, by, 0, by + bh); gg.addColorStop(0, '#2f9a4a'); gg.addColorStop(1, '#14602a');
      ctx.save(); ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = (2 + 3 * beat) * RES; ctx.fillStyle = gg; rrect(ctx, bx, by, bw, bh, 4); ctx.fill(); ctx.restore();
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.2; rrect(ctx, bx + 0.5, by + 0.5, bw - 1, bh - 1, 4); ctx.stroke();
      text('EQUIPPED', bx + bw / 2, by + bh / 2 + 0.5, '#ffffff', 9);
    }
    const M = layerMastery(pr.layerM = pr.layerM || {}, id); if (!on) ink(`${Math.floor(M.xp)} XP`, R.x + R.w - 8, R.y + 15, '#2a6a2a', 6, 'right', false);   // (the equipped layer's XP heads the mastery page beside it)
  });
  ink('Enter: use this · → its mastery (spend its XP)', PAGE_L.x + PAGE_L.w / 2, 300, INK_SOFT, 6.6, 'center', false);
}

// ---------------------------------------------------------------- STATS page (spend stat points)
const STAT_BADGE = { x: PAGE_R.x + PAGE_R.w - 82, y: 128, w: 70, h: 12 };
const STAT_ROW = i => ({ x: PAGE_L.x + 16, y: 101 + i * 26, w: PAGE_L.w - 32, h: 24 });   // (six rows since FOCUS, 2026-11-13)
const STAT_PLUS = i => { const R = STAT_ROW(i); return { x: R.x + R.w - 24, y: R.y + 3, w: 18, h: 18 }; };
const STAT_RESET = { x: PAGE_L.x + PAGE_L.w - 86, y: 259, w: 70, h: 14 };
// AUTO (V, or the button where the level line sits while points wait): every unspent point goes where your class's style wants
// it, filling toward these shares of all points spent so far, so a player who never opens STATS can still keep up
const STAT_AUTO = { btn: { x: PAGE_L.x + 14, y: 259, w: 92, h: 14 },
  melee: { str: 0.5, vit: 0.35, dex: 0.15 }, fist: { str: 0.5, vit: 0.35, dex: 0.15 }, archer: { str: 0.45, dex: 0.35, vit: 0.2 },
  mage: { int: 0.5, vit: 0.3, dex: 0.2 }, summoner: { int: 0.45, vit: 0.35, str: 0.2 } };
function statAutoSpend(game) {
  const pr = game.profile, n = statPoints(pr); if (!n) return 0;
  const W = STAT_AUTO[(CLASSES[pr.cls] || {}).style] || STAT_AUTO.melee; pr.attr = pr.attr || {};
  for (let i = 0; i < n; i++) {
    const total = ATTRS.reduce((s, A) => s + attrOf(pr, A.id), 0) + 1;
    const id = Object.keys(W).sort((a, b) => (W[b] * total - attrOf(pr, b)) - (W[a] * total - attrOf(pr, a)))[0];   // (the one furthest below its share)
    pr.attr[id] = (pr.attr[id] || 0) + 1;
  }
  game.refreshPlayer(); game.save(); game.toast(`${n} point${n === 1 ? '' : 's'} spent for your class`, '#ffd27a');
  return n;
}
// (2026-12-07, the user: "make reset from 50 to 100 and able to do it only 2 times": the reset opens at level 100 and each hero has
// RESET_MAX of them (pr.statResets counts the ones used). It asks for a second press within RESET_CONFIRM ms, so one stray R or
// tap never spends a reset, and a hero with no points spent is told so instead of losing one.)
const RESET_LV = 100;   // stat points can be reset (free) from this level on
const RESET_MAX = 2, RESET_CONFIRM = 3000;
const resetsLeft = pr => Math.max(0, RESET_MAX - (pr.statResets || 0));
function spendPoint(game, id) {
  const pr = game.profile;
  if (statPoints(pr) <= 0) { game.toast('No stat points left — level up to earn more', '#ff8a8a'); return; }
  pr.attr = pr.attr || {}; pr.attr[id] = (pr.attr[id] || 0) + 1; game.save();
}
const STAT_HOLD = { delay: 350, start: 110, accel: 0.06, fastest: 25 };   // hold +: wait, then repeat every 110 ms → 25 ms
function updateStatsTab(game, m) {
  const pr = game.profile, k = navInput();
  if (k.u) m.cur = (m.cur + ATTRS.length - 1) % ATTRS.length;
  if (k.d) m.cur = (m.cur + 1) % ATTRS.length;
  m.cur = clamp(m.cur, 0, ATTRS.length - 1);
  if (k.ok || k.r) spendPoint(game, ATTRS[m.cur].id);
  ATTRS.forEach((A, i) => { const B = STAT_PLUS(i), R = STAT_ROW(i); if (clicked(B.x, B.y, B.w, B.h)) { m.cur = i; spendPoint(game, A.id); m.holdT0 = performance.now(); m.holdNext = m.holdT0 + STAT_HOLD.delay; m.holdOn = i; } else if (clicked(R.x, R.y, R.w, R.h)) m.cur = i; });
  // HOLD to keep spending: on a + button (mouse held over it) or on Enter / → held — after a short pause it repeats,
  // faster the longer you hold (one save when you let go, not one per point)
  // (2026-12-07, the user: "Can hold stat point": on a phone a finger held on + never clicked, the touch layer turns a press held
  // 450 ms into a long press with no click (touch.js TPRESS). A long press on a + now spends a point and starts the hold there.)
  if (m.holdOn == null && mouse.down && typeof TPRESS !== 'undefined' && TPRESS.long && TPRESS.id != null) {
    const i = ATTRS.findIndex((A, j) => { const B = STAT_PLUS(j); return hovered(B.x, B.y, B.w, B.h); });
    if (i >= 0 && statPoints(pr) > 0) { m.cur = i; spendPoint(game, ATTRS[i].id); m.holdT0 = performance.now() - STAT_HOLD.delay; m.holdNext = performance.now() + STAT_HOLD.start; m.holdOn = i; }
  }
  { const now = performance.now(), B = m.holdOn != null && STAT_PLUS(m.holdOn), overPlus = B && mouse.down && hovered(B.x, B.y, B.w, B.h);
    const keyHeld = keys.has('Enter') || keys.has('ArrowRight') || keys.has('KeyD');
    if (keyHeld && m.holdOn == null && (k.ok || k.r)) { m.holdOn = -1; m.holdT0 = now; m.holdNext = now + STAT_HOLD.delay; }
    const holding = m.holdOn === -1 ? keyHeld : overPlus;
    if (!holding) { if (m.holdOn != null && m.holdSpent) game.save(); m.holdOn = null; m.holdSpent = 0; }
    else if (now >= m.holdNext && statPoints(pr) > 0) {
      const held = now - m.holdT0, gap = Math.max(STAT_HOLD.fastest, STAT_HOLD.start - held * STAT_HOLD.accel);
      pr.attr = pr.attr || {}; const id = ATTRS[m.holdOn === -1 ? m.cur : m.holdOn].id; pr.attr[id] = (pr.attr[id] || 0) + 1;
      m.holdSpent = (m.holdSpent || 0) + 1; m.holdNext = now + gap;
    } }
  { const A = STAT_AUTO.btn; if (statPoints(pr) > 0 && (hit('KeyV') || clicked(A.x, A.y, A.w, A.h))) { statAutoSpend(game); return; } }
  if (hit('KeyR') || clicked(STAT_RESET.x, STAT_RESET.y, STAT_RESET.w, STAT_RESET.h)) {
    const left = resetsLeft(pr), spent = Object.values(pr.attr || {}).some(v => v > 0), now = performance.now();
    if ((pr.lv || 1) < RESET_LV) game.toast(`Stat reset unlocks at level ${RESET_LV} — you are level ${pr.lv || 1}`, '#ff9a8a');
    else if (!left) game.toast(`No stat resets left — each hero has ${RESET_MAX}`, '#ff9a8a');
    else if (!spent) game.toast('No points spent yet — nothing to reset', '#c9c1a8');
    else if (!(m.resetAsk && now - m.resetAsk < RESET_CONFIRM)) { m.resetAsk = now; game.toast(`Press Reset (R) again to refund every point · ${left} of ${RESET_MAX} resets left`, '#ffd27a'); }
    else { m.resetAsk = 0; pr.attr = {}; pr.statResets = (pr.statResets || 0) + 1; game.save(); const l = resetsLeft(pr); game.toast(`Stat points refunded · ${l ? `${l} reset${l > 1 ? 's' : ''} left` : 'that was your last reset'}`, '#c9c1a8'); }
  }
}
function drawStatsPage(game, m, now) {
  const pr = game.profile, st = profileStats(pr), pts = statPoints(pr);
  pageHeader('STATS', PAGE_L);
  // points available
  plate3D(PAGE_L.x + PAGE_L.w / 2 - 70, 80, 140, 18);
  text(pts ? `${pts} POINT${pts > 1 ? 'S' : ''} TO SPEND` : 'NO POINTS — LEVEL UP FOR MORE', PAGE_L.x + PAGE_L.w / 2, 89.5, pts ? '#ffe08a' : '#c9b89a', 7.5);
  ATTRS.forEach((A, i) => {
    const R = STAT_ROW(i), sel = m.cur === i, v = attrOf(pr, A.id);
    ctx.fillStyle = sel ? 'rgba(120,140,180,0.28)' : 'rgba(255,255,255,0.05)'; rrect(ctx, R.x, R.y, R.w, R.h, 4); ctx.fill();
    if (sel) { ctx.strokeStyle = '#ffd860'; ctx.lineWidth = 1; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 4); ctx.stroke(); }
    // attribute gem
    ctx.fillStyle = A.col; ctx.beginPath(); ctx.arc(R.x + 12, R.y + R.h / 2, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3a2414'; ctx.lineWidth = 0.8; ctx.stroke();
    text(A.name, R.x + 12, R.y + R.h / 2 + 0.4, '#ffffff', 6.5);
    ink(A.full, R.x + 26, R.y + 8.5, INK, 8.5);
    ink(A.desc + ' per point', R.x + 26, R.y + 19, INK_SOFT, 6.6, 'left', false);
    const won = attrGift(pr, A.id); ink(String(v), R.x + R.w - 34, R.y + (won ? 8.5 : R.h / 2 + 0.5), A.col, 11, 'right'); if (won) ink(`+${won.toLocaleString()} won`, R.x + R.w - 62, R.y + 8.5, '#2a7a3a', 7.5, 'right');   // (won for good in the graveyard)
    // + button
    const B = STAT_PLUS(i), ok = pts > 0;
    const bg = ctx.createLinearGradient(0, B.y, 0, B.y + B.h);
    bg.addColorStop(0, ok ? '#ffd26a' : '#c8b898'); bg.addColorStop(1, ok ? '#c87a1a' : '#8a7a62');
    ctx.fillStyle = bg; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill();
    ctx.strokeStyle = '#3a2414'; ctx.lineWidth = 0.8; rrect(ctx, B.x + 0.4, B.y + 0.4, B.w - 0.8, B.h - 0.8, 4); ctx.stroke();
    text('+', B.x + B.w / 2, B.y + B.h / 2, ok ? '#ffffff' : '#e8e0d0', 11);
  });
  // (the totals the points give are on the character sheet, which previews the next point: charsheet.js)
  const B = STAT_RESET;
  const left = resetsLeft(pr), open = (pr.lv || 1) >= RESET_LV && left > 0, ask = m.resetAsk && performance.now() - m.resetAsk < RESET_CONFIRM;
  ctx.fillStyle = ask ? 'rgba(200,90,40,0.45)' : open ? 'rgba(120,60,30,0.25)' : 'rgba(90,80,70,0.18)'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill();
  const lab = (pr.lv || 1) < RESET_LV ? `🔒 Reset at Lv ${RESET_LV}` : !left ? 'No resets left' : ask ? 'Press again' : `↺ Reset (${left} left)`;
  ink(lab, B.x + B.w / 2, B.y + B.h / 2 + 0.5, open ? '#7a2a1a' : 'rgba(90,60,30,0.55)', 7, 'center');
  if (statPoints(pr) > 0) { const A = STAT_AUTO.btn; ctx.fillStyle = `rgba(230,170,40,${0.35 + 0.15 * Math.sin(performance.now() / 300)})`; rrect(ctx, A.x, A.y, A.w, A.h, 4); ctx.fill(); text('✦ Auto spend (V)', A.x + A.w / 2, A.y + A.h / 2 + 0.5, '#ffe9a8', 7); }   // (statAutoSpend)
  else ink(`Level ${pr.lv || 1}: ${POINTS_PER_LV} points per level`, PAGE_L.x + 18, B.y + B.h / 2 + 0.5, INK_SOFT, 6.8, 'left', false);
}
function drawStatBadge(n, now) {
  const B = STAT_BADGE, hov = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
  const p = 0.85 + 0.15 * Math.sin(now / 250);
  ctx.save(); ctx.shadowColor = 'rgba(255,120,40,0.8)'; ctx.shadowBlur = (hov ? 8 : 4) * p * RES;
  const g = ctx.createLinearGradient(0, B.y, 0, B.y + B.h); g.addColorStop(0, '#ff8a4a'); g.addColorStop(1, '#b8300e');
  ctx.fillStyle = g; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#ffe0b0'; ctx.lineWidth = 0.7; rrect(ctx, B.x + 0.4, B.y + 0.4, B.w - 0.8, B.h - 0.8, 3); ctx.stroke();
  text(`+ STATS  (${n})`, B.x + B.w / 2, B.y + B.h / 2 + 0.4, '#ffffff', 7);
}

// ---------------------------------------------------------------- card popup (opened by a click)
// (2026-12-19, tester: ph 214 -> 236, room for the Send to Storage row)
const POP = { x: VW / 2 - 196, y: 30, W: 190, H: 290, ph: 236, bx: VW / 2 + 6, bw: 140, bh: 20 };
function openMerge(game, m) { m.open = null; game.openMenu(Object.assign(mergeMenu(), { back: m })); }
// the details drop-down: opened from the popup, it fills the right column with the card's full text
const DET = { x: POP.bx, y: POP.y + 60, w: VW - 16 - POP.bx, h: VH - 44 - (POP.y + 60) };
function cardPopupButtons(pr, c, m) {
  const B = [], x0 = POP.bx, W = POP.bw; let y = POP.y + 44;
  const head = label => { B.push({ head: label, x: x0, y }); y += 10; };
  const add = (label, act, col, o = {}) => { B.push({ label, act, col, x: x0, y, w: W, h: 18, ...o }); y += 22; };
  if (m.details) {
    B.push({ label: 'Hide details', act: 'details', col: '#ffe9a8', x: x0, y, w: W, h: 18 });
    B.push({ label: 'Close', act: 'close', col: '#e8d2a0', x: DET.x + DET.w - 70, y: DET.y + DET.h + 4, w: 70, h: 16 });
    return B;
  }
  if (c.fusion) { head('FUSION'); add(pr.fusion === c.uid ? 'Unequip Fusion' : 'Equip as Fusion', 'fusion', '#ffb84a', { primary: pr.fusion !== c.uid, hint: 'G' });
    // (2026-12-22, the Hunter's Grimoire: raidtrader.js) a fusion card on a spell key casts every card it is mixed from, together
    if ((typeof grimOn === 'function' && grimOn(pr))) { head('SPELL SLOT · GRIMOIRE'); const kw = (W - 8) / 3; for (let i = 0; i < 3; i++) B.push({ label: 'QER'[i], key: 'QER'[i], on: pr.spells[i] === c.uid, act: 'spell' + i, col: '#e0b0ff', x: x0 + i * (kw + 4), y, w: kw, h: 22 }); y += 27; }
  }
  else {
    const st = m.stack, spares = st ? st.cards.filter(x => !inUse(pr, x)).length : (pr.deck.includes(c.uid) ? 0 : 1);
    const anyIn = st ? st.cards.some(x => pr.deck.includes(x.uid)) : pr.deck.includes(c.uid);
    head('DECK');
    if (spares && pr.deck.length >= deckMax(pr)) add('Equip to a slot…', 'pickslot', '#8fffd0', { primary: true });
    else if (spares) add(anyIn ? `Add another  (${spares} spare)` : 'Add to Deck', 'deck', '#8fffd0', { primary: true, hint: 'Enter' });
    if (anyIn) add('Remove from Deck', 'undeck', '#ffb88a');
    head('SPELL SLOT');
    const mine = st ? st.cards.map(x => x.uid) : [c.uid], kw = (W - 8) / 3;
    for (let i = 0; i < 3; i++) B.push({ label: 'QER'[i], key: 'QER'[i], on: mine.includes(pr.spells[i]), act: 'spell' + i, col: '#9fd8ff', x: x0 + i * (kw + 4), y, w: kw, h: 22 });
    y += 27;
  }
  head('CARD');
  const hw = (W - 4) / 2;
  B.push({ label: 'Details', act: 'details', col: '#ffe9a8', x: x0, y, w: hw, h: 18, hint: 'D' }, { label: 'Fuse…', act: 'merge', col: '#c8a8ff', x: x0 + hw + 4, y, w: hw, h: 18 });
  y += 22;
  const sure = m.confirm === (m.stack ? m.stack.key : c.uid);
  // J3: a rank A+ card asks in a panel instead, so its button never says "again"
  add(sure && !(typeof zAskRare === 'function' && zAskRare(c)) ? 'Click again to discard' : (m.stack && m.stack.n > 1 ? 'Discard one copy' : 'Discard'), 'discard', '#ff8a8a', { danger: true, armed: sure, hint: 'X' });
  // (2026-12-19, tester) the stack's spare copies go to Storage from anywhere (cardstore.js cstSendStack)
  if (typeof cstSendStack === 'function') add(m.stack && m.stack.n > 1 ? 'Send spares to Storage' : 'Send to Storage', 'store', '#9fe8ff', { hint: 'M' });
  return B;
}
function updateCardPopup(game, m) {
  const pr = game.profile, st = cardStacks(pr)[m.open], c = st && st.c;
  if (!c || hit('Escape')) { m.open = null; m.confirm = null; return; }
  m.stack = st;
  const spare = spareOf(pr, st), inDeck = st.cards.filter(x => pr.deck.includes(x.uid));
  let act = null;
  for (const b of cardPopupButtons(pr, c, m)) if (clicked(b.x, b.y, b.w, b.h)) act = b.act;
  if (!act) {
    if (hit('Enter', 'Space')) act = c.fusion ? 'fusion' : 'deck';
    else if (hit('KeyQ', 'Digit1')) act = 'spell0'; else if (hit('KeyE', 'Digit2')) act = 'spell1'; else if (hit('KeyR', 'Digit3')) act = 'spell2';
    else if (hit('KeyG')) act = 'fusion'; else if (hit('KeyX', 'Delete')) act = 'discard'; else if (hit('KeyM')) act = 'store';
    else if (hit('KeyD', 'Tab')) act = 'details';
    else if (mouse.click && !clicked(POP.x, POP.y, POP.W, POP.H) && !(m.details && clicked(DET.x, DET.y - 30, DET.w, DET.h + 50))) act = 'close';   // click outside closes
  }
  if (!act) return;
  if (act !== 'discard') m.confirm = null;
  if (act === 'close') { m.open = null; m.details = false; }
  else if (act === 'details') m.details = !m.details;
  else if (act === 'merge') openMerge(game, m);
  else if (act === 'fusion') { if (c.fusion) { pr.fusion = pr.fusion === c.uid ? null : c.uid; game.save(); } }
  else if (act === 'pickslot') {   // full deck: choose the slot it replaces
    m.placeCard = (spare || c).uid; m.open = null; m.details = false; m.tab = 'deck'; m.touched = true;
    game.toast('Click the deck slot to place it in (Esc: cancel)', '#8fffd0');
  }
  else if (act === 'deck') {   // add a spare copy
    if (!spare) game.toast('Every copy is already in your deck', '#c9c1a8');
    else if (pr.deck.length >= deckMax(pr)) game.toast(`Deck is full (${deckMax(pr)} cards)`, '#ff8a8a');
    else pr.deck.push(spare.uid);
    game.save();
  } else if (act === 'undeck') {   // take one copy out (a non-spell copy first)
    const t = inDeck.find(x => !pr.spells.includes(x.uid)) || inDeck[0];
    if (t) { pr.deck = pr.deck.filter(u => u !== t.uid); pr.spells = pr.spells.map(u => u === t.uid ? null : u); game.save(); }
  } else if (act.startsWith('spell') && (!c.fusion || (typeof grimOn === 'function' && grimOn(pr)))) {
    const slot = +act[5];
    const t = st.cards.find(x => pr.spells.includes(x.uid)) || inDeck[0] || spare;
    if (equipSpell(game, t.uid, slot)) game.toast(`${cardName(c)} → spell ${'QER'[slot]}`, '#9fd8ff');
  } else if (act === 'store') {
    // (2026-12-19, tester) to Storage; the popup follows its stack, or closes when no copy is left in the bag
    if (typeof cstSendStack === 'function' && cstSendStack(game, st)) {
      const i = cardStacks(pr).findIndex(s => s.key === st.key);
      if (i < 0) { m.open = null; m.details = false; m.cur = Math.max(0, Math.min(m.cur, cardStacks(pr).length - 1)); } else m.open = m.cur = i;
    }
  } else if (act === 'discard' && typeof isKi === 'function' && isKi(spare || c)) {
    // (2026-12-19, tester) the Spirit Cannon guard: a Ki card is never discarded
    m.confirm = null; game.toast("The Dojo Master's gift can't be sold", '#ffd27a');
  } else if (act === 'discard') {   // a spare copy goes first
    const t = spare || c;
    if ((pr.deckLock || []).includes(t.uid)) { m.confirm = null; game.toast(`${cardName(t)} is locked. Unlock it first`, '#ffd27a'); return; }
    const drop = () => {
      if (!pr.cards.includes(t)) return;
      pr.cards = pr.cards.filter(x => x !== t); pr.deck = pr.deck.filter(u => u !== t.uid);
      pr.spells = pr.spells.map(u => u === t.uid ? null : u); if (pr.fusion === t.uid) pr.fusion = null;
      m.confirm = null; if (st.n <= 1) { m.open = null; m.cur = Math.max(0, m.cur - 1); } game.save(); game.toast('Card discarded', '#c9c1a8');
    };
    // J3: rank A and up asks once, in a clear panel (confirmask.js); below A the press-twice stays
    if (typeof zAskRare === 'function' && zAskRare(t)) { m.confirm = null; zAsk({ title: 'DISCARD THIS CARD?', name: `${cardName(t)} (rank ${RANKS[t.tier]})`, nameCol: RANK_COL[t.tier] === 'rainbow' ? '#ffe9a8' : RANK_COL[t.tier], lines: [st.n > 1 ? `One copy goes (you keep ${st.n - 1}).` : 'It leaves your cards. You get nothing back.', 'This cannot be undone.'], yes: 'DISCARD', no: 'KEEP', onYes: drop }); }
    else if (m.confirm === st.key) drop();
    else m.confirm = st.key;
  }
}
// A FAILED MERGE, in the RESULT frame (time from when the energy reaches it):
//   0–650 ms   the new card's back takes shape, glowing, then trembles harder and harder as cracks race across it
//   BROKEN     at 650 it snaps: the halves twist apart and fall away greying, shards and dust burst out, and a cracked
//              heart sinks in over SHATTERED · "N cards crumbled to dust…"; ash settles and the last embers drift up
//   PROTECTED  at 650 a shield bubble rings out and holds it: the cracks fade, the card dissolves into motes that fly
//              back to the merge slots, and FUSION FAILED · "protection held — your cards are safe" with a shield
const FAIL_SNAP = 650;
function drawFailResult(m, R, now) {
  const F = m.fail, e = now - F.at, cx = R.x + R.w / 2, cy = R.y + R.h / 2 - 4, cw = R.w - 34, ch = Math.round(cw / CARD_ASPECT);
  if (e < 0) return;
  if (!F.snapped && e >= FAIL_SNAP) { F.snapped = true; if (typeof SFX !== 'undefined' && SFX.fusionFail) SFX.fusionFail(F.prot); }
  const r = rng(Math.floor(F.seed));
  const cracks = F.cracks || (F.cracks = Array.from({ length: 7 }, (_, i) => {   // jagged paths out from near the middle
    let x = (r() - 0.5) * 8, y = (r() - 0.5) * 10; const an = i / 7 * Math.PI * 2 + r() * 0.5, pts = [[x, y]];
    for (let k = 0; k < 5; k++) { const a2 = an + (r() - 0.5) * 1.1; x += Math.cos(a2) * (6 + r() * 6); y += Math.sin(a2) * (6 + r() * 6) * 1.2; pts.push([x, y]); }
    return pts; }));
  const split = F.split || (F.split = Array.from({ length: 9 }, (_, i) => [(r() - 0.5) * 9, -ch / 2 - 2 + i * (ch + 4) / 8]));   // the line it snaps along
  const drawCracks = (k, alpha) => {
    ctx.save(); ctx.globalAlpha = alpha; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [lw, col] of [[2.4, F.prot ? 'rgba(120,200,255,0.55)' : 'rgba(255,70,40,0.6)'], [1, '#14060a']]) {
      ctx.strokeStyle = col; ctx.lineWidth = lw;
      for (const pts of cracks) { const n = Math.max(1, Math.floor(pts.length * k)); ctx.beginPath(); pts.slice(0, n + 1).forEach(([x, y], j) => ctx[j ? 'lineTo' : 'moveTo'](x, y)); ctx.stroke(); }
    }
    ctx.restore();
  };
  const back = (glow) => drawCardBack(-cw / 2, -ch / 2, cw, ch, now, { glow, blur: 10 });
  // the frame's inside darkens once it has failed
  ctx.save(); ctx.globalAlpha = Math.min(1, e / 900) * 0.55; ctx.fillStyle = F.prot ? '#261910' : '#120a10'; ctx.beginPath(); rrect(ctx, R.x + 8, R.y + 8, R.w - 16, R.h - 16, 4); ctx.fill(); ctx.restore();
  if (e < FAIL_SNAP) {   // forming, trembling, cracking
    const k = e / FAIL_SNAP, sh = k * k * 3.2;
    ctx.save(); ctx.translate(cx + Math.sin(now / 23) * sh, cy + Math.cos(now / 29) * sh * 0.6); ctx.globalAlpha = Math.min(1, e / 160);
    back(F.prot ? '#7ad0ff' : k > 0.5 ? '#ff5a3a' : '#c8a0ff');
    if (k > 0.3) drawCracks((k - 0.3) / 0.7, 1);
    ctx.restore();
  } else if (!F.prot) {   // BROKEN: it snaps in two
    const t = e - FAIL_SNAP, k = Math.min(1, t / 900), fall = k * k;
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(cx + side * (4 + k * 22), cy + fall * 80); ctx.rotate(side * k * 0.55); ctx.globalAlpha = Math.max(0, 1 - k * 1.1);
      ctx.filter = `grayscale(${Math.min(1, k * 2)}) brightness(${1 - k * 0.4})`;
      ctx.beginPath(); ctx.moveTo(side * (cw / 2 + 4), -ch / 2 - 4); split.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.lineTo(side * (cw / 2 + 4), ch / 2 + 4); ctx.closePath(); ctx.clip();
      back(null); drawCracks(1, 1 - k); ctx.restore();
    }
    if (t < 140) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - t / 140; ctx.fillStyle = '#ffd0c0'; ctx.beginPath(); ctx.arc(cx, cy, 10 + t / 4, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    ctx.save();   // shards and dust
    for (let i = 0; i < 16; i++) {
      const an = i / 16 * Math.PI * 2 + (i % 3) * 0.3, v = 30 + (i % 5) * 14, q = Math.min(1.4, t / 1000);
      const x = cx + Math.cos(an) * v * q, y = cy + Math.sin(an) * v * q * 0.7 + q * q * 70;
      ctx.globalAlpha = Math.max(0, 1 - q * 0.9); ctx.fillStyle = i % 3 ? '#6a5a70' : '#c8b8d8';
      ctx.save(); ctx.translate(x, y); ctx.rotate(an + q * 6); ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(2.4, 2); ctx.lineTo(-2.4, 2.2); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    for (let i = 0; i < 8; i++) { const q = Math.min(1, t / 1100), an = i * 0.8; ctx.globalAlpha = (1 - q) * 0.35; ctx.fillStyle = '#8a8090';
      ctx.beginPath(); ctx.arc(cx + Math.cos(an) * q * 26, cy + 10 + Math.sin(an) * q * 12, 4 + q * 9, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    // ash settles at the bottom, and a few embers drift up for a while
    const ash = Math.min(1, t / 1200), by = R.y + R.h - 14;
    ctx.save(); ctx.fillStyle = '#3a3238'; ctx.globalAlpha = ash; ctx.beginPath(); ctx.ellipse(cx, by + 2, 20 * ash, 3.5 * ash, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#5a5058'; ctx.beginPath(); ctx.ellipse(cx - 3, by + 1, 10 * ash, 2 * ash, 0, Math.PI, 0); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) { const q = ((now / 2600) + i / 5) % 1; ctx.globalAlpha = ash * Math.sin(q * Math.PI) * 0.8; ctx.fillStyle = i % 2 ? '#ff7a4a' : '#ffb070';
      ctx.fillRect(Math.round(cx - 14 + i * 7 + Math.sin(q * 6 + i) * 3), Math.round(by - q * 30), 1, 1); }
    ctx.restore();
    if (t > 350) {   // the verdict sinks in: a cracked heart, SHATTERED, the loss
      const d = Math.min(1, (t - 350) / 600), drop = (1 - d) * -12 + Math.sin(Math.min(1, d) * Math.PI) * 2;
      ctx.save(); ctx.globalAlpha = d;
      drawBrokenHeart(cx, R.y + 32 + drop, 2.4, Math.min(1, (t - 350) / 900));
      text('SHATTERED', cx, R.y + 62 + drop, '#d86a78', 12);
      text(`${F.n} card${F.n === 1 ? '' : 's'} crumbled`, cx, R.y + 78 + drop, '#b8a8b8', 6.2);
      text('to dust…', cx, R.y + 86 + drop, '#b8a8b8', 6.2);
      ctx.restore();
    }
  } else {   // PROTECTED: the shield catches it
    const t = e - FAIL_SNAP, k = Math.min(1, t / 1000);
    if (t < 520) {
      ctx.save(); ctx.translate(cx, cy); ctx.globalAlpha = 1 - Math.max(0, (t - 260) / 260); ctx.scale(1 - Math.max(0, (t - 260) / 260) * 0.4, 1 - Math.max(0, (t - 260) / 260) * 0.4);
      back('#7ad0ff'); drawCracks(1, Math.max(0, 1 - t / 300)); ctx.restore();
    }
    if (t < 1400) {   // (after that the bubble and the motes are gone)
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const bub = Math.min(1, t / 220);   // the bubble
    ctx.globalAlpha = Math.max(0, 1 - t / 900) * 0.9; ctx.strokeStyle = '#9fe0ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, cy, (cw / 2 + 8) * (0.7 + 0.3 * bub), (ch / 2 + 8) * (0.7 + 0.3 * bub), 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = Math.max(0, 1 - t / 700) * 0.25; ctx.fillStyle = '#7ad0ff'; ctx.fill();
    ctx.globalAlpha = Math.max(0, 1 - t / 600); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx, cy, cw / 2 + 8 + t / 12, ch / 2 + 8 + t / 12, 0, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 18; i++) {   // the card's motes fly back to the merge slots
      const q = Math.max(0, Math.min(1, (t - 260 - i * 18) / 700)); if (q <= 0 || q >= 1) continue;
      const S = MG.slot(i % 3), tx = S.x + S.w / 2, ty = S.y + S.h / 2, sx = cx + Math.cos(i * 2.1) * 18, sy = cy + Math.sin(i * 2.1) * 26;
      const x = sx + (tx - sx) * q, y = sy + (ty - sy) * q - Math.sin(q * Math.PI) * 30;
      ctx.globalAlpha = Math.sin(q * Math.PI); ctx.fillStyle = i % 3 ? '#9fe0ff' : '#ffffff'; ctx.fillRect(x - 1, y - 1, 2, 2);
    }
    ctx.restore();
    }
    if (t > 520) {   // once the card has dissolved
      const d = Math.min(1, (t - 520) / 450);
      ctx.save(); ctx.globalAlpha = d;
      drawShieldIcon(cx, R.y + 32 - (1 - d) * 6, 1.3);
      text('FUSION FAILED', cx, R.y + 64, '#b8d8f0', 9.5);
      text('protection held', cx, R.y + 80, '#8fc8e8', 6.2);
      text('your cards are safe', cx, R.y + 88, '#8fc8e8', 6.2);
      ctx.restore();
    }
  }
  if (e > FAIL_SNAP + 1300) text('click to continue', cx, R.y + R.h + 9, `rgba(220,210,230,${0.45 + 0.3 * Math.sin(now / 300)})`, 6);
}
// a pixel heart split down a crack, its halves a little apart (k = how far the crack has opened)
function drawBrokenHeart(cx, cy, s, k) {
  const H = ['.##...##.', '####.####', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'];
  const gap = k * 1.6;
  ctx.save();
  H.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] === '#') {
    const crack = [4, 4, 3, 4, 5, 4, 4, 4][y], side = x < crack ? -1 : x > crack ? 1 : 0; if (!side) continue;
    ctx.fillStyle = y < 2 && (x === 1 || x === 6) ? '#ff9aa8' : side < 0 ? '#c83a50' : '#a82a40';
    ctx.fillRect(Math.round(cx + (x - 4.5) * s + side * gap - (side < 0 ? k : -k) * 0), Math.round(cy + (y - 4) * s + side * k * 0.6), Math.ceil(s), Math.ceil(s)); } });
  ctx.restore();
}
// a small pixel shield, blue with a gold rim
function drawShieldIcon(cx, cy, s) {
  const H = ['.#######.', '#ooooooo#', '#oo...oo#', '#o.....o#', '#o.....o#', '.#o...o#.', '..#o.o#..', '...#o#...', '....#....'];
  H.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const c = row[x]; if (c === '.' && !(y > 1 && y < 7 && x > 1 && x < 7)) continue;
    ctx.fillStyle = c === '#' ? '#e0a63a' : c === 'o' ? '#5aa0e0' : '#9fd8ff'; if (c === '.' && (x < 2 || x > 6)) continue;
    ctx.fillRect(Math.round(cx + (x - 4.5) * s), Math.round(cy + (y - 4.5) * s), Math.ceil(s), Math.ceil(s)); } });
}
function drawCardPopup(game, m, c, now) {
  const pr = game.profile;
  ctx.fillStyle = 'rgba(8,4,14,0.86)'; ctx.fillRect(0, 0, VW, VH);
  // an SSS+ card is foil here, leaning with the pointer (cardfoil.js); every other card, and every other screen, as before
  if (!(c.tier === 9 && typeof foilCardPopup === 'function' && foilCardPopup(c, POP.x, POP.y, POP.W, POP.H, { detail: true, sel: true }))) drawCardFront(c, POP.x, POP.y, POP.W, POP.H, now, { detail: true, sel: true });
  const btns = cardPopupButtons(pr, c, m), n = m.stack ? m.stack.n : 1, used = m.stack ? m.stack.cards.filter(x => pr.deck.includes(x.uid)).length : 0;
  const px = POP.bx - 9, py = POP.y, pw = POP.bw + 18, ph = POP.ph, col = rankColor(c.tier, now), hc = col[0] === '#' ? col : '#ffd23f';   // (tints need a hex colour; the top rank cycles through hsl)
  if (!m.details) popupPanel(px, py, pw, ph, hc, now);
  // the header: the name on a ribbon in the rank's colour, then chips for the rank, where it is, how many you own
  ctx.save(); const rib = ctx.createLinearGradient(px, 0, px + pw, 0); rib.addColorStop(0, hexA(hc, 0.55)); rib.addColorStop(1, hexA(hc, 0));
  ctx.fillStyle = rib; ctx.fillRect(px + 3, py + 5, pw - 6, 15); ctx.restore();
  text(cardName(c), POP.bx, py + 12.5, '#ffffff', 10, 'left');
  const where = pr.fusion === c.uid ? ['FUSION', '#ffb84a'] : pr.spells.includes(c.uid) ? [`SPELL ${'QER'[pr.spells.indexOf(c.uid)]}`, '#9fd8ff'] : pr.deck.includes(c.uid) || used ? ['IN DECK', '#8fffd0'] : ['COLLECTION', '#b8b0c8'];
  let cx = POP.bx;
  const chip = (label, c2) => { const w = textW(label, 5.6) + 8; ctx.fillStyle = hexA(c2, 0.18); rrect(ctx, cx, py + 24, w, 10, 3); ctx.fill(); ctx.strokeStyle = hexA(c2, 0.8); ctx.lineWidth = 0.7; rrect(ctx, cx + 0.4, py + 24.4, w - 0.8, 9.2, 3); ctx.stroke(); text(label, cx + w / 2, py + 29.2, c2, 5.6); cx += w + 3; };
  chip(`${rankLabel(c)}`, hc); chip(where[0], where[1]); if (n > 1) chip(`×${n} OWNED`, '#e8d2a0');
  for (const b of btns) {
    if (b.head) { text(b.head, b.x, b.y + 2.5, '#9aa4b8', 5.6, 'left'); const tw = textW(b.head, 5.6), x1 = b.x + POP.bw; ctx.fillStyle = 'rgba(154,164,184,0.45)'; ctx.fillRect(b.x + tw + 4, b.y + 2.4, POP.bw - tw - 4, 0.8); ctx.beginPath(); ctx.arc(x1, b.y + 2.8, 1.3, 0, Math.PI * 2); ctx.fill(); }   // (a steel rule with a stud, as under the page headings)
    else popupButton(b, now);
  }
  if (m.details) drawCardDetails(c, DET.x, DET.y, DET.w, DET.h, now);
  else text('Esc or click outside to close', px + pw / 2, py + ph - 12, '#7a8498', 5.6);
}
// the card popup's action panel, in the inventory's own make: the book's iron frame with its riveted steel corners, a slate
// page inside it, and a thin stripe in the card's rank colour along the top (like the colour stripe on the page tabs)
// (2026-12-19, the user: "the boarder for the information that appears on the right doesnt blend into the game"; picked mock-up C)
// it wears the inventory book's own make (booktech.js): the gold rim with the rune corners, and the book's dark glass page with
// its faint hex lattice, but no circuit traces (they would run under the rows). The rank stripe stays along the top.
function popupPanel(x, y, w, h, col, now) {
  if (typeof btFrame !== 'function') { drawIronFrame({ x, y, w, h }); drawSlatePage({ x: x + 6, y: y + 6, w: w - 12, h: h - 12 }); }
  else {
    btFrame({ x, y, w, h });
    const P = { x: x + 6, y: y + 6, w: w - 12, h: h - 12 }, pg = ctx.createLinearGradient(0, P.y, 0, P.y + P.h);
    pg.addColorStop(0, '#1a1530'); pg.addColorStop(1, '#0c0a1a'); ctx.fillStyle = pg; rrect(ctx, P.x, P.y, P.w, P.h, 5); ctx.fill();
    btHex(P, 0.05);
    ctx.strokeStyle = 'rgba(232,190,100,0.35)'; ctx.lineWidth = 0.7; rrect(ctx, P.x + 2, P.y + 2, P.w - 4, P.h - 4, 4); ctx.stroke();
  }
  ctx.fillStyle = col && col[0] === '#' ? col : '#ffd23f'; ctx.fillRect(x + 22, y + 7, w - 44, 1.6);
}
const POP_ICON = { details: '❖', deck: '+', pickslot: '+', undeck: '−', fusion: '✦', merge: '⚗', discard: '✖', close: '✕', store: '→' };
// a popup button, made like the inventory's page tabs: a steel plate with a colour stripe in its action's colour. The main
// action wears the gold rim of the open tab; Discard stays quiet until you point at it (or have clicked it once), then
// turns red; spell slots are steel keycaps (gold-rimmed when this card sits in that slot).
function popupButton(b, now) {
  const hov = mouse.x >= b.x && mouse.x < b.x + b.w && mouse.y >= b.y && mouse.y < b.y + b.h, on = b.on;
  const gold = b.primary || on, red = b.danger && (hov || b.armed), lit = hov || gold;
  ctx.save(); ctx.shadowColor = red ? 'rgba(255,90,90,0.7)' : gold ? hexA(b.col || '#ffd860', 0.6) : 'rgba(0,0,0,0.55)'; ctx.shadowBlur = (hov ? 6 : gold || red ? 4 : 3) * RES;
  const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
  if (red) { g.addColorStop(0, '#6a2a34'); g.addColorStop(1, '#2a0e14'); }
  else { g.addColorStop(0, lit ? '#5a4630' : '#422c1c'); g.addColorStop(1, lit ? '#3a2618' : '#24180f'); }
  ctx.fillStyle = g; rrect(ctx, b.x, b.y, b.w, b.h, 4); ctx.fill(); ctx.restore();
  const stripe = red ? '#ff7a7a' : b.col || '#9aa4b8';   // the colour stripe across the top, as on the tabs
  ctx.fillStyle = lit || red ? stripe : mixCol(stripe, '#000000', 0.45); ctx.fillRect(b.x + 3, b.y + 2, b.w - 6, lit ? 2 : 1.4);
  ctx.strokeStyle = red ? '#ff9a8a' : gold ? '#ffd860' : hov ? '#b8a48a' : '#6a5440'; ctx.lineWidth = gold || red ? 1.2 : 0.9; rrect(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 4); ctx.stroke();
  const cy = b.y + b.h / 2 + 1, ink = lit || red ? '#ffffff' : '#c8d0e0';
  if (b.key) {   // a keycap: the key large, a check when this card sits in that slot
    text(b.key, b.x + b.w / 2 - (on ? 5 : 0), cy - 0.5, on ? '#ffd860' : '#9fd8ff', 11);
    if (on) text('✓', b.x + b.w / 2 + 8, cy - 0.5, '#ffd860', 9);
    return;
  }
  const ic = POP_ICON[b.act];
  if (ic) {   // the icon, on a small recessed steel tile
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; rrect(ctx, b.x + 3, b.y + 4, b.h - 7, b.h - 7, 3); ctx.fill();
    text(ic, b.x + 3 + (b.h - 7) / 2, cy, red ? '#ffffff' : b.col || '#c8d0e0', 7.5);
  }
  const tx = ic ? b.x + b.h + (b.w - b.h - 4) / 2 : b.x + b.w / 2;
  text(b.label, tx, cy, ink, b.w < 80 ? 7 : 7.5);
  if (b.hint && b.w >= 80) text(b.hint, b.x + b.w - 6, cy, 'rgba(200,210,230,0.4)', 5.4, 'right');
}
// flavour line generated from the monster's element and rank
const EL_FLAVOR = { fire: 'burns with a fire that never goes out', ice: 'freezes the air around it', lightning: 'crackles with stored lightning',
  earth: 'is as hard to move as the hills', wind: 'rides the wind faster than the eye', dark: 'lurks where the shadows are deepest',
  poison: 'drips with a slow, lethal venom', holy: 'shines with a holy light' };
function cardDetailLines(c) {
  const L = [], H = (s, col = '#ffd27a') => L.push({ s, col, b: true, gap: 4 }), P = (s, col = '#e8e2d0') => L.push({ s, col });
  const title = c.fusion ? 'FUSION' : RANK_STYLE[c.tier].title;
  if (c.fusion) {
    P(`A fusion of ${c.fusion.length} monster cards, bound by the layer circle into one card.`, '#e8d2a0');
    H('FUSION ATTACK');
    P(`Power ${fusionPower(c)} — every fused monster attacks the target in turn, then a finishing blast launches everything near it.`);
    P('Monsters: ' + c.fusion.map(x => `${cardName(x)} (${RANKS[x.tier]})`).join(', '));
    if (fuseAscended(c)) P('Ascended: every monster in it counts as SSS+.', '#ffc8f6');
  } else {
    const sp = cardSpell(c), el = ELEMENTS[sp.el], ar = ARCH[sp.arch];
    P(c.hl && typeof hsoulInfo === 'function' ? hsoulInfo(c) : SPECIES[c.sp].ki ? `A KI card — a technique of pure spirit. It cannot be fused: at the Fusion Altar, feed it other cards to raise its Ki (${rankLabel(c)}, Ki ${Math.floor(c.kiXp || 0)}/${KI.need(c.tier)}).` : SPECIES[c.sp].arcana ? `An Arcana spell card — pure ${ELEMENTS[sp.el].name.toLowerCase()} magic, no monster bound to it.` : SPECIES[c.sp].chef ? `One of Chef Daddy's exclusive kitchen skills${SPECIES[c.sp].gourmet ? ': his signature card — every meal is five stars' : ''}.` : SPECIES[c.sp].npc ? `${cardName(c)}, a familiar face from Hearthvale, lends you a hand in battle.` : `${/^[aeiou]/i.test(title) ? 'An' : 'A'} ${title.toLowerCase()} ${cardName(c)} that ${EL_FLAVOR[sp.el] || 'roams the wilds'}.`, '#e8d2a0');
    H(`SPELL — ${sp.name}`);
    if (sp.formText) P(sp.formText); if (sp.desc || !sp.formText) P(sp.desc ? `${sp.desc}.` : `${ar.name}: ${ar.desc}.`);
    if (sp.sup) P(`${sp.sup.label} card  ·  ${sp.mp} MP  ·  cooldown ${(sp.cd / 1000).toFixed(1)}s${sp.sup.flat ? '  ·  the same at every rank' : '  ·  10% stronger each rank'}`, '#ffd27a');
    else if (sp.tw && TWISTS[sp.tw]) P(`Twist — ${TWISTS[sp.tw].name}: ${TWISTS[sp.tw].d}.`, '#ffd27a');
    if (sp.sx === 'meal') P('Well Fed: +20% damage dealt, -20% damage taken and steady healing for everyone who eats.', '#ffe08a');
    if (!sp.sup) P(`Element: ${el.name}${sp.status ? ` — ${el.desc}` : typeof STATUS_CHANCE !== 'undefined' && STATUS_CHANCE.els.includes(sp.el) ? ` — ${Math.round((STATUS_CHANCE.base + STATUS_CHANCE.per * (sp.tier || 0)) * 100)}% chance each cast: ${el.desc}; always at rank S` : ` (its ${el.status} effect unlocks at rank S)`}.`, EL_INK_LIGHT[sp.el] || '#e8e2d0');
    if (!sp.sup) P(`Power ${sp.power}  ·  ${sp.mp} MP  ·  cooldown ${(sp.cd / 1000).toFixed(1)}s` + (sp.count > 1 ? `  ·  ${sp.count} hits` : '') + (['nova', 'pillar', 'summon'].includes(sp.arch) ? `  ·  radius ${sp.radius}` : ''));
    if (!sp.sup) P('Cast it right after a hit lands for a COMBO LINK (+20% per combo hit).', '#b8b0a0');
  }
  H(`PASSIVE${cardPassives(c).length > 1 ? 'S' : ''} (active while the card is in your deck)`);
  for (const p of cardPassives(c)) P(`◆ ${passiveName(p)}${p.trait ? ` (${PASSIVES[p.id].name})` : ''}: ${PASSIVES[p.id].fmt(passiveValue(p.id, p.tier) * (p.mul || 1))}${p.note ? `${p.note}.` : ''}`, '#9fd8ff');
  H('RANK');
  P(`${rankStr(c)} · ${title} — higher ranks raise spell power, passive strength and lower cooldowns.`);
  return L;
}
const EL_INK_LIGHT = { fire: '#ffb08a', ice: '#a8e4ff', lightning: '#fff08a', earth: '#e0c08a', wind: '#a8f0c0', dark: '#d0a8ff', poison: '#c0f08a', holy: '#ffe8a8' };
function drawCardDetails(c, x, y, w, h, now) {
  // the panel drops down from the button
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 6 * RES; ctx.shadowOffsetY = 2 * RES;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#302014'); g.addColorStop(1, '#1c120c');
  ctx.fillStyle = g; rrect(ctx, x, y, w, h, 6); ctx.fill(); ctx.restore();
  ctx.strokeStyle = goldFrameGrad(y, h); ctx.lineWidth = 1.2; rrect(ctx, x + 0.6, y + 0.6, w - 1.2, h - 1.2, 6); ctx.stroke();
  ctx.fillStyle = goldFrameGrad(y - 6, 6); ctx.beginPath(); ctx.moveTo(x + 18, y); ctx.lineTo(x + 24, y - 6); ctx.lineTo(x + 30, y); ctx.fill();
  // wrapped text, shrinking a step if it would not fit
  const lines = cardDetailLines(c);
  for (let fs = 8; fs >= 6; fs -= 0.5) {
    const lh = fs * 1.32, rows = [];
    for (const L of lines) {
      let cur = '';
      const out = [];
      for (const word of trSplit(L.s)) {
        const t = cur ? cur + trSp() + word : word;
        if (textW(t, fs) > w - 20 && cur) { out.push(cur); cur = word; } else cur = t;
      }
      out.push(cur);
      out.forEach((s, i) => rows.push({ s, col: L.col, b: L.b, gap: i === 0 ? (L.gap || 0) : 0 }));
    }
    const total = rows.reduce((a, r) => a + lh + r.gap, 0);
    if (total > h - 16 && fs > 6) continue;
    let yy = y + 10 + lh / 2;
    for (const r of rows) {
      yy += r.gap;
      text(r.s, x + 10, yy, r.col, fs, 'left');
      yy += lh;
    }
    break;
  }
}

// ---------------------------------------------------------------- MERGE screen (fusion altar)
// (protection is remembered between visits and starts on, 2026-11-27: off every visit, a failed merge destroyed cards by default)
function mergeMenu() { const pr = window.GAME && GAME.profile; return { type: 'fusion', cur: 0, scroll: 0, sel: [], confirm: false, result: null, anim: 0, protect: !pr || pr.fusionProtect !== false }; }
const MG = { frame: { x: 34, y: 92, w: 330, h: 136 }, slot: (i) => ({ x: 48 + i * 104, y: 104, w: 92, h: 112 }), res: { x: 448, y: 92, w: 112, h: 136 },
  grid: { x: 40, y: 258, cw: 40, ch: 45, cols: 14, rows: 2 } };
// A merge can FAIL — likelier the higher the rank it would make (10% at F … ~50% at SSS+) — and a failed merge BREAKS
// the cards that went in. PROTECT (T, or the button) spends gold (G) on the attempt, more for a higher rank: if the
// merge then fails, your cards are kept.
const mergeFail = t => Math.min(0.55, 0.1 + t * 0.045);
const PROTECT_COST = [30, 60, 110, 180, 280, 420, 600, 850, 1200, 1700];   // in gold (G), by the result's rank
const MG_PROT = { x: 396, y: 240, w: 132, h: 14 };
function updateFusion(game, m, dt) {
  const pr = game.profile;
  if (m.anim > 0) { m.anim -= dt; if (m.anim <= 0) m.anim = 0; return; }
  if (m.fail) { if (performance.now() > m.fail.at + FAIL_SNAP + 900 && (hit(...KEYS_OK, ...KEYS_BACK, 'Space') || mouse.click)) m.fail = null; return; }   // (let the break play out first)
  if (m.result && !m.kiResult) { updateMergeResult(game, m); return; }
  if (hit('KeyT') || clicked(MG_PROT.x, MG_PROT.y, MG_PROT.w, MG_PROT.h)) {
    m.protect = !m.protect; if (game.profile) game.profile.fusionProtect = m.protect;
    const cards = m.sel.map(u => pr.cards.find(c => c.uid === u)).filter(Boolean);
    if (m.protect && cards.length >= 2) { const cost = PROTECT_COST[fuseCards(cards).tier];
      game.toast((pr.gold || 0) >= cost ? `Protection on: ${cost} G per attempt — if the merge fails, your cards are safe` : `Protection costs ${cost} G — you have ${pr.gold || 0} G`, (pr.gold || 0) >= cost ? '#9fd8ff' : '#ff8a8a'); }
  }
  if (m.result) { if (hit(...KEYS_OK, ...KEYS_BACK, 'Space') || mouse.click) { m.result = null; m.kiResult = null; } return; }
  if (hit('Escape')) { if (m.back) { m.back.open = null; game.openMenu(m.back); } else game.closeMenu(); return; }
  const list = sortedCards(pr), G = MG.grid;
  let mouseAct = false;
  for (let i = 0; i < G.cols * G.rows; i++) {
    const idx = m.scroll * G.cols + i; if (idx >= list.length) break;
    if (clicked(G.x + (i % G.cols) * G.cw, G.y + Math.floor(i / G.cols) * G.ch, G.cw - 6, G.ch - 8)) { mouseAct = true; m.cur = idx; }
  }
  for (let i = 0; i < 3; i++) { const S = MG.slot(i); if (clicked(S.x, S.y, S.w, S.h) && m.sel[i]) { m.sel.splice(i, 1); m.confirm = false; } }
  const k = gridNav(m, list.length, G.cols);
  keepVisible(m, G.cols, G.rows);
  const it = list[m.cur];
  if ((k.ok || mouseAct) && it) {
    if (m.sel.includes(it.uid)) m.sel = m.sel.filter(u => u !== it.uid);
    else if (it.hl) game.toast(`${cardName(it)} is a level card: it grows by its own kills and cannot be fused or fed`, '#c9a8ff');
    else if (m.sel.length < 3) m.sel.push(it.uid);
    else game.toast('Three cards at most', '#ff8a8a');
    m.confirm = false;
  }
  if (hit('Space', 'KeyG') || clicked(250, 236, 140, 16)) {
    const kp = kiPlan(m.sel.map(u => pr.cards.find(c => c.uid === u)).filter(Boolean));
    if (kp) {   // a Ki card in the slots: ENHANCE it (Ki cards are never fused) — see ki.js
      if (kp.error) { game.toast(kp.error, '#ffd27a'); return; }
      if (kp.base.tier >= 9 && (kp.base.kiXp || 0) >= KI.need(9)) { game.toast('Its Ki is already at its peak', '#c9c1a8'); return; }
      if (!m.confirm) { m.confirm = true; return; }
      kiEnhance(game, m, kp); return;
    }
    if (m.sel.length < 2) { game.toast('Place 2 or 3 cards in the MERGE slots', '#ff8a8a'); return; }
    if (!m.confirm) { m.confirm = true; return; }
    const cards = m.sel.map(u => pr.cards.find(c => c.uid === u));
    const fz = fuseCards(cards), cost = PROTECT_COST[fz.tier];
    if (m.protect && (pr.gold || 0) < cost) { game.toast(`Protection costs ${cost} G — you have ${pr.gold || 0} G (turn it off with T)`, '#ff8a8a'); m.confirm = false; return; }
    if (m.protect) pr.gold -= cost;
    m.fromCards = cards;
    if (Math.random() < mergeFail(fz.tier)) {   // the merge fails
      if (m.protect) game.toast(`The merge failed — your protection held, the cards are safe (−${cost} G)`, '#9fd8ff');
      else {
        pr.cards = pr.cards.filter(c => !m.sel.includes(c.uid));
        pr.deck = pr.deck.filter(u => !m.sel.includes(u));
        pr.spells = pr.spells.map(u => m.sel.includes(u) ? null : u);
        if (m.sel.includes(pr.fusion)) pr.fusion = null;
        game.toast(`The merge failed — ${cards.length} cards broke`, '#ff6a6a');
      }
      m.fail = { prot: !!m.protect, n: cards.length, at: performance.now() + 700, seed: Math.random() * 1000 }; m.sel = []; m.confirm = false; m.anim = 1500; m.animStart = performance.now();
      game.save(); return;
    }
    pr.cards = pr.cards.filter(c => !m.sel.includes(c.uid));
    pr.deck = pr.deck.filter(u => !m.sel.includes(u));
    pr.spells = pr.spells.map(u => m.sel.includes(u) ? null : u);
    if (m.sel.includes(pr.fusion)) pr.fusion = null;
    pr.cards.push(fz);
    if (!pr.fusion) pr.fusion = fz.uid;
    m.sel = []; m.confirm = false; m.result = fz; m.anim = 1500; m.animStart = performance.now(); bumpStat('fusions');
    game.save();
  }
}
// THE NEW FUSION CARD (2026-12-23, the user: "give option to equip to fusion slot"; the picked mock-up _mockups/regress_fusion/
// fusion_after_merge.jpg): what your fusion slot holds now against the new card, and where the new one goes. G / Enter: the slot;
// Esc / Space: the bag, as it was before; with the Hunter's Grimoire also straight onto Q, E or R. A first fusion card has gone
// into the empty slot by itself (the merge does that): the panel says so.
const MGR = { w: 300, y: 236 };
const mgrTouch = () => typeof TOUCH !== 'undefined' && !!TOUCH.on;
function mergeResultBtns(pr, m) {
  const x = VW / 2 - MGR.w / 2, y = MGR.y + 52, on = pr.fusion === m.result.uid, k = s => mgrTouch() ? '' : ` (${s})`;
  const B = [{ act: 'fuse', label: on ? 'KEEP IT THERE' + k('G') : 'EQUIP TO FUSION SLOT' + k('G'), col: '#ffb84a', x: x + 12, y, w: 164, h: 20, primary: true },
    { act: 'bag', label: (on ? 'TAKE IT OUT' : 'KEEP IN BAG') + k(on ? 'X' : 'Esc'), col: '#c8d0de', x: x + 182, y, w: 106, h: 20 }];
  if (typeof grimOn === 'function' && grimOn(pr)) for (let i = 0; i < 3; i++) B.push({ act: 'key' + i, label: 'QER'[i], col: '#e0b0ff', x: x + 182 + i * 36, y: y + 26, w: 34, h: 18 });
  return B;
}
function updateMergeResult(game, m) {
  const pr = game.profile, c = m.result, on = pr.fusion === c.uid, B = mergeResultBtns(pr, m), b = mouse.click && B.find(q => hovered(q.x, q.y, q.w, q.h));
  let a = b ? b.act : hit('KeyG', 'Enter', 'NumpadEnter') ? 'fuse' : on && hit('KeyX') ? 'bag' : hit(...KEYS_BACK, 'Space') ? (on ? 'fuse' : 'bag') : '';
  if (!a && B.length > 2) { const k = hit('KeyQ', 'Digit1') ? 0 : hit('KeyE', 'Digit2') ? 1 : hit('KeyR', 'Digit3') ? 2 : -1; if (k >= 0) a = 'key' + k; }
  if (!a) return;
  mouse.click = false;
  if (a === 'fuse') { if (!on) equipToSlot(game, c, 0); }
  else if (a === 'bag') { if (on) { pr.fusion = null; game.save(); } game.toast(`${c.name} is in your bag`, '#c9c1a8'); }
  else { const i = +a[3]; if (equipSpell(game, c.uid, i) === false) return; game.toast(`${c.name} → spell ${'QER'[i]}`, '#9fd8ff'); }
  m.result = null;
}
function drawMergeResult(game, m, now) {
  const pr = game.profile, c = m.result, B = mergeResultBtns(pr, m), W = MGR.w, X = VW / 2 - W / 2, Y = MGR.y, H = B.length > 2 ? 104 : 82;
  const cut = (s, z, w) => { if (textW(s, z) <= w) return s; while (s.length > 4 && textW(s + '…', z) > w) s = s.slice(0, -1); return s + '…'; };
  ctx.fillStyle = 'rgba(10,6,3,0.6)'; ctx.fillRect(0, MG.res.y + MG.res.h + 6, VW, VH);
  ctx.fillStyle = '#ffd860'; pxRound(X - 1, Y - 1, W + 2, H + 2, 4); ctx.fillStyle = '#2a1a0f'; pxRound(X, Y, W, H, 4);
  goldText('FUSION COMPLETE!', VW / 2, Y + 14, 11, { spacing: 1 });
  const tail = ` · RANK ${RANKS[c.tier]} · ${fusionPower(c)} power`; text(cut(c.name, 8, W - 20 - textW(tail, 8)) + tail, VW / 2, Y + 29, '#ffffff', 8);
  const old = pr.fusion && pr.cards.find(q => q.uid === pr.fusion);
  if (old === c) text('Your fusion slot was empty: this card is in it now', VW / 2, Y + 42, '#9ff0b0', 7);
  else if (old) { const d = fusionPower(c) - fusionPower(old), a = 'In your fusion slot now: ', z = ` · ${fusionPower(old)} power`; text(a + cut(old.name, 7, W - 20 - textW(a + z, 7)) + z, VW / 2, Y + 42, d >= 0 ? '#9ff0b0' : '#ffd27a', 7); }
  for (const b of B) popupButton(b, now);
  if (B.length > 2) text('Or on a spell key (Grimoire):', X + 14, Y + 87.5, '#e0b0ff', 7.5, 'left');
}
function drawSteelFrame(x, y, w, h) {
  const g1 = ctx.createLinearGradient(x, y, x, y + h);
  g1.addColorStop(0, '#c8ccd6'); g1.addColorStop(0.5, '#7a8090'); g1.addColorStop(1, '#4a4f5c');
  ctx.fillStyle = g1; rrect(ctx, x, y, w, h, 5); ctx.fill();
  ctx.strokeStyle = '#362417'; ctx.lineWidth = 1.5; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 5); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1; rrect(ctx, x + 3, y + 3, w - 6, h - 6, 4); ctx.stroke();
}
function drawEmptySlot(S, now, i) {
  drawSteelFrame(S.x - 4, S.y - 4, S.w + 8, S.h + 8);
  const bg = ctx.createLinearGradient(S.x, S.y, S.x, S.y + S.h);
  bg.addColorStop(0, '#261910'); bg.addColorStop(1, '#382518');
  ctx.fillStyle = bg; rrect(ctx, S.x, S.y, S.w, S.h, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(160,170,190,0.25)'; ctx.setLineDash([2, 2]); ctx.lineWidth = 1;
  rrect(ctx, S.x + S.w / 2 - 14, S.y + S.h / 2 - 16, 28, 32, 3); ctx.stroke(); ctx.setLineDash([]);
}
function drawGoldFrame(R, now, glow) {
  ctx.save();
  ctx.shadowColor = '#5ad0ff'; ctx.shadowBlur = glow ? 14 : 6;
  const g1 = ctx.createLinearGradient(R.x, R.y, R.x + R.w, R.y + R.h);
  g1.addColorStop(0, '#e8b860'); g1.addColorStop(0.5, '#a8743a'); g1.addColorStop(1, '#e8b860');
  ctx.fillStyle = g1; rrect(ctx, R.x, R.y, R.w, R.h, 6); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#5ad0ff'; ctx.lineWidth = 1.5; rrect(ctx, R.x - 1, R.y - 1, R.w + 2, R.h + 2, 7); ctx.stroke();
  ctx.fillStyle = '#261910'; rrect(ctx, R.x + 8, R.y + 8, R.w - 16, R.h - 16, 4); ctx.fill();
  ctx.fillStyle = '#5ad0ff';
  for (const [x, y] of [[R.x + 5, R.y + 5], [R.x + R.w - 8, R.y + 5], [R.x + 5, R.y + R.h - 8], [R.x + R.w - 8, R.y + R.h - 8]]) { ctx.fillRect(x, y, 3, 3); }
  ctx.fillStyle = '#5ad0ff'; ctx.fillRect(R.x + 20, R.y + R.h - 6, R.w - 40, 2);
}
function drawArrow(x, y, s, col, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(x, y - 3 * s); ctx.lineTo(x + 8 * s, y - 3 * s); ctx.lineTo(x + 8 * s, y - 7 * s); ctx.lineTo(x + 16 * s, y);
  ctx.lineTo(x + 8 * s, y + 7 * s); ctx.lineTo(x + 8 * s, y + 3 * s); ctx.lineTo(x, y + 3 * s); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawFusion(game, m, now) {
  const pr = game.profile;
  // checker backdrop, as in the reference
  // (2026-12-25: 920 squares a frame, now one kept picture; the world under it is not drawn, main.js SCENE_HIDDEN_BY)
  const check = () => { for (let y = 0; y < VH; y += 16) for (let x = 0; x < VW; x += 16) { ctx.fillStyle = ((x + y) / 16) % 2 ? '#332215' : '#3d281a'; ctx.fillRect(x, y, 16, 16); } };
  if (!hlBake('fuseback', 'fuseback', 0, 0, VW, VH, 0, check)) check();
  text('FUSION ALTAR', VW / 2, 22, '#e8d2a0', 13);
  // your gold (what PROTECT spends), top right
  const gs = `${(pr.gold || 0).toLocaleString()} G`, gw = textW(gs, 8) + 28, gx = VW - 14 - gw;
  ctx.fillStyle = 'rgba(22,15,9,0.88)'; rrect(ctx, gx, 12, gw, 18, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,80,0.75)'; ctx.lineWidth = 1; rrect(ctx, gx + 0.5, 12.5, gw - 1, 17, 9); ctx.stroke();
  iconCentered('items', homeIcon(21), gx + 11, 21, 12);
  text(gs, gx + 20, 21.3, '#ffe9a8', 8, 'left');
  text('MERGE ➜', 150, 76, '#9aa0ae', 14);
  text('RESULT', MG.res.x + MG.res.w / 2, 76, '#ffc864', 14);
  // the steel merge frame with three slots
  drawSteelFrame(MG.frame.x, MG.frame.y, MG.frame.w, MG.frame.h);
  const cards = m.sel.map(u => pr.cards.find(c => c.uid === u));
  const animK = m.anim > 0 ? 1 - m.anim / 1500 : 0;
  for (let i = 0; i < 3; i++) {
    const S = MG.slot(i);
    drawEmptySlot(S, now, i);
    const c = cards[i] || (m.anim > 0 && m.fromCards && m.fromCards[i]);
    if (c) {
      ctx.save();
      if (m.anim > 0) { ctx.globalAlpha = Math.max(0, 1 - animK * 1.6); }
      drawCardArt(c, S.x + 8, S.y + 6, S.w - 16, S.h - 22, now, { label: false });
      ctx.restore();
      if (m.anim <= 0) text(`${rankLabel(c)}`, S.x + S.w / 2, S.y + S.h - 8, rankColor(c.tier, now), 8);
    }
  }
  // energy stream: arrows and particles flowing into RESULT
  const flowing = cards.length >= 2 || m.anim > 0;
  for (let i = 0; i < 2; i++) drawArrow(MG.slot(i).x + 82, 160, 0.9, '#e8d2a0', flowing ? 0.9 : 0.35);
  drawArrow(MG.frame.x + MG.frame.w + 12, 160, 2.2, '#f0e0b0', flowing ? 1 : 0.35);
  if (flowing) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 40; i++) {
      const k = ((now / (m.anim > 0 ? 500 : 1100) + i / 40) % 1);
      const sx = 260 + (i % 7) * 4, sy = 160 + Math.sin(i * 1.7) * 30;
      const ex = MG.res.x + 20, ey = 160;
      const x = sx + (ex - sx) * k, y = sy + (ey - sy) * k + Math.sin(k * Math.PI * 2 + i) * 6 * (1 - k);
      ctx.globalAlpha = (1 - k) * 0.9; ctx.fillStyle = i % 3 ? '#ffd27a' : '#7ae0ff';
      const s = i % 5 ? 1.5 : 3;
      ctx.fillRect(x - s / 2, y - s / 2, s, s);
    }
    ctx.restore();
  }
  // RESULT frame
  const R = MG.res;
  drawGoldFrame(R, now, flowing);
  if (m.fail) drawFailResult(m, R, now);   // a failed merge: the card forms, cracks, then breaks (or the shield catches it)
  else if (m.anim > 0 || m.result) {
    const show = m.anim > 0 ? Math.max(0, (animK - 0.55) / 0.45) : 1;
    if (show > 0 && m.result) {
      ctx.save(); ctx.globalAlpha = show;
      const sc = 0.7 + 0.3 * show;
      const cw = (R.w - 26) * sc, ch = (R.h - 30) * sc;
      drawCardArt(m.result, R.x + R.w / 2 - cw / 2, R.y + R.h / 2 - ch / 2 - 4, cw, ch, now, { label: false, sel: true });
      ctx.restore();
    }
    if (m.anim > 0 && animK > 0.45 && animK < 0.7) { ctx.fillStyle = `rgba(255,255,255,${(0.7 - Math.abs(animK - 0.57) * 5)})`; ctx.fillRect(0, 0, VW, VH); }
  } else if (kiPlan(cards)) {   // Ki: the Ki card itself waits in RESULT
    const kp = kiPlan(cards); if (kp.base) { ctx.save(); ctx.globalAlpha = 0.55 + 0.25 * Math.sin(now / 300);
      drawCardArt(kp.base, R.x + 13, R.y + 11, R.w - 26, R.h - 30, now, { label: false }); ctx.restore();
      text(kp.error ? '+?' : `+${kp.gain} KI`, R.x + R.w / 2, R.y + R.h / 2, KI.col, 13); }
  } else if (cards.length >= 2) {
    const preview = fuseCards(cards);
    ctx.save(); ctx.globalAlpha = 0.45 + 0.15 * Math.sin(now / 300);
    drawCardArt(preview, R.x + 13, R.y + 11, R.w - 26, R.h - 30, now, { label: false });
    ctx.restore();
    text('?', R.x + R.w / 2, R.y + R.h / 2, '#ffffff', 22);
  } else {
    ctx.strokeStyle = `rgba(200,230,255,${0.6 + 0.3 * Math.sin(now / 400)})`; ctx.lineWidth = 2;
    rrect(ctx, R.x + R.w / 2 - 16, R.y + R.h / 2 - 20, 32, 40, 4); ctx.stroke();
    for (const [sx, sy] of [[R.x + 28, R.y + 30], [R.x + R.w - 30, R.y + R.h - 34], [R.x + R.w - 26, R.y + 36]]) {
      ctx.fillStyle = '#e8f4ff'; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(now / 200 + sx);
      ctx.fillRect(sx - 0.5, sy - 3, 1, 6); ctx.fillRect(sx - 3, sy - 0.5, 6, 1); ctx.globalAlpha = 1;
    }
  }
  // result info + merge button
  const kiP = kiPlan(cards);
  if (kiP && !m.result && !m.fail) drawKiPlan(kiP, now);
  else if (cards.length >= 2 && !m.result) {
    const pv = fuseCards(cards);
    text(`${pv.name}  ·  RANK ${RANKS[pv.tier]}  ·  Fusion power ${fusionPower(pv)}`, 300, 248 - 12, '#e8d2a0', 8);
  }
  const ready = cards.length >= 2 || !!(kiP && !kiP.error);
  if (ready && !kiP && !m.result && !m.fail) {   // the odds, and the protection
    const pt = fuseCards(cards).tier, fc = mergeFail(pt), cost = PROTECT_COST[pt], can = (pr.gold || 0) >= cost;
    text(`SUCCESS ${Math.round((1 - fc) * 100)}%`, 196, 247, fc > 0.35 ? '#ff9a7a' : fc > 0.2 ? '#ffd27a' : '#8fffb0', 8);
    text(m.protect ? '' : 'fail = cards break', 196, 256, '#ff9a8a', 5.5);
    const P2 = MG_PROT;
    ctx.fillStyle = m.protect ? '#2a5a8a' : '#462e1d'; rrect(ctx, P2.x, P2.y, P2.w, P2.h, 4); ctx.fill();
    ctx.strokeStyle = m.protect ? `rgba(160,220,255,${0.6 + 0.3 * Math.sin(now / 250)})` : 'rgba(160,170,190,0.4)'; ctx.lineWidth = 1; rrect(ctx, P2.x + 0.5, P2.y + 0.5, P2.w - 1, P2.h - 1, 4); ctx.stroke();
    text(`${m.protect ? '🛡 PROTECTED' : 'PROTECT'}  ${cost} G`, P2.x + 52, P2.y + 7.3, m.protect ? '#e0f4ff' : can ? '#c8ccd8' : '#8a8a96', 7);
    iconCentered('items', homeIcon(21), P2.x + 104, P2.y + 7, 8); text('[T]', P2.x + P2.w - 13, P2.y + 7.3, '#9aa0ae', 6);
    text(`you have ${pr.gold || 0} G`, P2.x + P2.w / 2, P2.y + 17, can ? '#9aa0ae' : '#ff8a8a', 5.5);
  }
  ctx.fillStyle = ready ? (m.confirm ? '#c86a2a' : '#a8743a') : '#563924'; rrect(ctx, 250, 240, 140, 14, 4); ctx.fill();
  text(m.confirm ? 'PRESS SPACE TO CONFIRM' : kiP ? 'ENHANCE KI  [Space]' : 'MERGE  [Space]', 320, 247, ready ? '#fff' : '#9aa0ae', 8);
  // collection strip
  const list = sortedCards(pr), G = MG.grid;
  for (let i = 0; i < G.cols * G.rows; i++) {
    const idx = m.scroll * G.cols + i;
    const x = G.x + (i % G.cols) * G.cw, y = G.y + Math.floor(i / G.cols) * G.ch;
    if (idx >= list.length) { ctx.strokeStyle = 'rgba(160,170,190,0.18)'; rrect(ctx, x, y, G.cw - 6, G.ch - 8, 3); ctx.stroke(); continue; }
    const c = list[idx], s = m.sel.indexOf(c.uid);
    drawCardArt(c, x, y, G.cw - 6, G.ch - 8, now, { small: true, sel: s >= 0 && idx !== m.cur, badge: s >= 0 ? String(s + 1) : '', dim: s >= 0 });   // (under the cursor only the cursor's outline shows)
    if (idx === m.cur) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; rrect(ctx, x - 2, y - 2, G.cw - 2, G.ch - 4, 4); ctx.stroke(); }
  }
  const it = list[m.cur];
  if (it) text(`${cardName(it)} · ${rankLabel(it)}${it.fusion ? ' · Fusion' : ' · ' + cardSpell(it).name}`, VW / 2, 362 - 12, '#c9c1a8', 8);
  text('Enter/click: place in MERGE · click a slot to take it back · Space: merge (2–3 cards, triple = +1 rank) · T: protect · Esc: leave', VW / 2, 362 - 2, '#7a8090', 7);
  if (m.result && !m.kiResult && m.anim <= 0) drawMergeResult(game, m, now);
  else if (m.result && m.anim <= 0) {
    text('FUSION COMPLETE!', R.x + R.w / 2, R.y + R.h + 14, `hsl(${(now / 4) % 360},90%,70%)`, 11);
    text(`${m.result.name} · RANK ${RANKS[m.result.tier]}`, R.x + R.w / 2, R.y + R.h + 28, '#e8d2a0', 8);
  }
}

// Fine parchment grain (made once, used as a repeating pattern)
let GRAIN = null;
// C9 (2026-11-27): parchmentGrain() removed here, it was never called.
// A panel pressed into the page: darker fill, shadowed top-left edge, highlighted bottom-right edge
function inset3D(x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.32)'; rrect(ctx, x, y, w, h, 4); ctx.fill();   // a recessed well in the slate
  ctx.beginPath(); rrect(ctx, x, y, w, h, 4); ctx.clip();
  const sh = ctx.createLinearGradient(0, y, 0, y + 8);
  sh.addColorStop(0, 'rgba(0,0,0,0.4)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sh; ctx.fillRect(x, y, w, 8);
  ctx.restore();
  ctx.strokeStyle = 'rgba(154,164,184,0.3)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + 0.5, y + h - 3); ctx.lineTo(x + 0.5, y + 0.5); ctx.lineTo(x + w - 3, y + 0.5); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,245,215,0.6)';
  ctx.beginPath(); ctx.moveTo(x + w - 0.5, y + 3); ctx.lineTo(x + w - 0.5, y + h - 0.5); ctx.lineTo(x + 3, y + h - 0.5); ctx.stroke();
}

// ---------------------------------------------------------------- set dressing & lighting
let TOOLING = null;
// C9 (2026-11-27): leatherTooling() removed here, it was never called.
// C9 (2026-11-27): drawDesk() removed here, it was never called.
const candleFlicker = now => 1 + 0.08 * Math.sin(now / 70) + 0.05 * Math.sin(now / 37 + 1.3);
function bookLighting(now) {
  return;   // (the steel panels need no candlelight: kept below for the parchment look)
  // warm candlelight from the lower left, falling off toward the top right; slight darkening at the far edge
  const fl = candleFlicker(now);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(20, 270, 10, 20, 270, 420 * fl);
  g.addColorStop(0, 'rgba(255,170,80,0.16)'); g.addColorStop(0.5, 'rgba(255,150,60,0.06)'); g.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = g; ctx.fillRect(BOOK.x - 20, BOOK.y - 30, BOOK.w + 40, BOOK.h + 60);
  ctx.globalCompositeOperation = 'multiply';
  const d = ctx.createLinearGradient(BOOK.x, BOOK.y + BOOK.h, BOOK.x + BOOK.w, BOOK.y);
  d.addColorStop(0, 'rgba(255,255,255,1)'); d.addColorStop(0.6, 'rgba(235,228,240,1)'); d.addColorStop(1, 'rgba(190,180,205,1)');
  ctx.fillStyle = d; ctx.fillRect(BOOK.x - 14, BOOK.y - 22, BOOK.w + 28, BOOK.h + 34);
  ctx.restore();
}
// Turning a page when switching tabs: a sheet sweeps from the spine across the left page
function drawPageTurn(m, now) {
  if (m.turnT == null) return;
  const k = (now - m.turnT) / 380;
  if (k >= 1) { m.turnT = null; return; }
  const e = k * k * (3 - 2 * k), sx = 320, w = PAGE_L.w * (1 - e) * Math.sin((1 - e) * Math.PI / 2 + 0.2);
  const lift = Math.sin(e * Math.PI) * 10;
  ctx.save();
  ctx.shadowColor = 'rgba(40,20,0,0.5)'; ctx.shadowBlur = 8 * RES; ctx.shadowOffsetX = -3 * RES;
  const pg = ctx.createLinearGradient(sx - w, 0, sx, 0);
  pg.addColorStop(0, '#563924'); pg.addColorStop(0.7, '#3a2618'); pg.addColorStop(1, '#22160e');
  ctx.fillStyle = pg;
  ctx.beginPath(); ctx.moveTo(sx, PAGE_L.y); ctx.lineTo(sx - w, PAGE_L.y - lift); ctx.quadraticCurveTo(sx - w - 4, PAGE_L.y + PAGE_L.h / 2, sx - w, PAGE_L.y + PAGE_L.h + lift * 0.4); ctx.lineTo(sx, PAGE_L.y + PAGE_L.h); ctx.closePath(); ctx.fill();
  ctx.restore();
}

// the spell-key gem on a card: a dark stone in a gold rim with the key in bright gold, big enough to read at a glance
function dcKeyGem(str, x, y, r) {
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 2 * RES; ctx.shadowOffsetY = 0.8 * RES;
  ctx.fillStyle = '#1a1006'; ctx.beginPath(); ctx.arc(x, y, r + 1, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  const g = ctx.createLinearGradient(0, y - r, 0, y + r); g.addColorStop(0, '#fff2b0'); g.addColorStop(0.5, '#e0a830'); g.addColorStop(1, '#8a5410'); ctx.strokeStyle = g; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  const f = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, 0.5, x, y, r); f.addColorStop(0, '#4a3a6a'); f.addColorStop(1, '#20150d'); ctx.fillStyle = f; ctx.beginPath(); ctx.arc(x, y, r - 0.7, 0, Math.PI * 2); ctx.fill();
  text(str, x, y + 0.4, '#ffe27a', Math.max(7.5, r * 1.35));
}

;
// ==== js/invscene.js ====
'use strict';
// THE INVENTORY BOOK'S SCENERY (2026-11-27, the user: "remove that glow effect behind the inventory and make the background of the
// book a beautiful scenery depending on the map environment you are in"; they chose Gemini paintings, prompts in
// tools/art/invbg/PROMPTS.md, and no floating embers). Behind the book: a painting of the area you are in, still (no drift), with a soft dark wash so the book stands out. A painting is shown once its file is listed in INVBG.have (add its
// key there when its art is in assets/invbg/<key>.jpg, then run tools/build_pack.py); until then, the plain dark study.
// (2026-11-27: all nine came from the user's Gemini paintings; Verdant Fields has a night one, shown while it is night in game.)
const INVBG = { have: ['verdant', 'verdant_night', 'twilight', 'skyreach', 'frozen', 'desert', 'town', 'home', 'cave'], keys: ['verdant', 'twilight', 'skyreach', 'frozen', 'desert'], drift: 40000, wash: 0.22, last: 'town' };
function invSceneKey(game) {
  const w = game && game.world, p = w && w.player;
  if (!w || !p || game.scene !== 'world') return 'town';
  if (w.interior) return 'home';
  if (!w.overworld) return 'cave';   // (caves, the Ruins, a rift)
  const R = typeof regionAt === 'function' ? regionAt(p.x) : null;
  if (!R || R.zone < 0 || (typeof inTown === 'function' && inTown(p.x))) return 'town';
  const k = INVBG.keys[R.zone] || INVBG.last;
  return k === 'verdant' && typeof isNight === 'function' && isNight(game.profile) ? 'verdant_night' : k;
}
function invScenery(game, now) {
  const key = invSceneKey(game); INVBG.last = key;
  const im = INVBG.have.includes(key) && img(`assets/invbg/${key}.jpg`);
  if (!im || !im.complete || !im.naturalWidth) { ctx.fillStyle = '#120c08'; ctx.fillRect(0, 0, VW, VH); return; }
  const s = Math.max(VW / im.naturalWidth, VH / im.naturalHeight), w = im.naturalWidth * s, h = im.naturalHeight * s;
  const dx = (VW - w) / 2, dy = (VH - h) / 2;   // (still, centred: the user, 2026-11-27, "I don't want swaying")
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, dx, dy, w, h); ctx.imageSmoothingEnabled = sm;
  ctx.fillStyle = `rgba(8,5,4,${INVBG.wash})`; ctx.fillRect(0, 0, VW, VH);
}

;
// ==== js/loadouts.js ====
'use strict';
// LOADOUTS (the Spell Deck page): three saved set-ups, each your deck, your Q / E / R spells and your fusion card
// (pr.loadouts = [{ deck, spells, fusion } | null] x3). The numbered buttons beside the SPELL DECK title: a click on an empty one
// saves what you have now, a click on a saved one puts it back on, Shift + click saves over it. The one you are on saves your changes
// as you make them (pr.loadoutOn), so switching never undoes a card you put on since. Cards you have since sold, fused
// or put in Storage are simply left out when a loadout goes back on.
const LOADOUT = { n: 3, x: 250, y: 62, w: 15, h: 13, gap: 3, col: '#ffd23f' };
const loadoutBtn = i => ({ x: LOADOUT.x + i * (LOADOUT.w + LOADOUT.gap), y: LOADOUT.y, w: LOADOUT.w, h: LOADOUT.h });
function loadoutsOf(pr) { pr.loadouts = pr.loadouts || []; while (pr.loadouts.length < LOADOUT.n) pr.loadouts.push(null); return pr.loadouts; }
const loadoutNow = pr => ({ deck: (pr.deck || []).slice(), spells: (pr.spells || []).slice(), fusion: pr.fusion || null });
const loadoutSame = (pr, L) => !!L && JSON.stringify(loadoutNow(pr)) === JSON.stringify(L);
function loadoutWear(game, L) {
  const pr = game.profile, own = new Set((pr.cards || []).map(c => c.uid)), keep = u => (u && own.has(u) ? u : null);
  pr.deck = (L.deck || []).filter(u => own.has(u)).slice(0, deckMax(pr));
  pr.spells = [0, 1, 2].map(i => keep((L.spells || [])[i]));
  for (const u of pr.spells) if (u && !pr.deck.includes(u) && pr.deck.length < deckMax(pr)) pr.deck.push(u);
  const f = keep(L.fusion); pr.fusion = f && (pr.cards.find(c => c.uid === f) || {}).fusion ? f : null;
  const missing = (L.deck || []).length - pr.deck.length; game.save(); game.refreshPlayer();
  return missing;
}
{
  const ud = updateDeckTab;
  updateDeckTab = (game, m) => {
    const pr = game.profile, Ls = loadoutsOf(pr);
    // THE LOADOUT YOU ARE ON KEEPS UP WITH YOU (2026-11-20, the user: "clicking load out unequps cards"): a loadout saved earlier put
    // back that older set-up, so a card put on since came off again. Now the loadout you are on saves every change as you make it,
    // and switching to another never loses what you had on this one.
    if (pr.loadoutOn == null) { const j = Ls.findIndex(L => loadoutSame(pr, L)); if (j >= 0) pr.loadoutOn = j; }
    const on = pr.loadoutOn; if (on != null && Ls[on] && !loadoutSame(pr, Ls[on])) Ls[on] = loadoutNow(pr);
    for (let i = 0; i < LOADOUT.n; i++) {
      const B = loadoutBtn(i); if (!clicked(B.x, B.y, B.w, B.h)) continue;
      mouse.click = false;
      if (i === on && Ls[i]) { game.toast(`Loadout ${i + 1} is on: your changes save to it as you go`, LOADOUT.col); }
      else if (!Ls[i] || isDown('ShiftLeft', 'ShiftRight')) { Ls[i] = loadoutNow(pr); pr.loadoutOn = i; game.save(); game.toast(`Loadout ${i + 1} saved and on: ${Ls[i].deck.length} cards`, LOADOUT.col); }
      else { const miss = loadoutWear(game, Ls[i]); pr.loadoutOn = i; game.toast(`Loadout ${i + 1} on${miss > 0 ? ` (${miss} card${miss > 1 ? 's' : ''} no longer with you)` : ''}`, '#8fffd0'); }
      return;
    }
    return ud(game, m);
  };
  const dd = drawDeckPage;
  drawDeckPage = (game, m, now) => {
    const r = dd(game, m, now), pr = game.profile, Ls = loadoutsOf(pr);
    for (let i = 0; i < LOADOUT.n; i++) {
      const B = loadoutBtn(i), L = Ls[i], on = loadoutSame(pr, L), hov = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
      ctx.fillStyle = on ? 'rgba(255,210,63,0.35)' : L ? 'rgba(120,90,30,0.55)' : 'rgba(30,20,13,0.8)'; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill();
      ctx.strokeStyle = on || hov ? LOADOUT.col : L ? '#a08040' : '#583a25'; ctx.lineWidth = 0.8; rrect(ctx, B.x + 0.4, B.y + 0.4, B.w - 0.8, B.h - 0.8, 3); ctx.stroke();
      text(String(i + 1), B.x + B.w / 2, B.y + B.h / 2 + 0.5, L ? '#ffffff' : '#a8a090', 7.5);
      if (hov) { const syn = L && typeof deckSynergy === 'function' ? deckSynText(deckSynergy(pr, L.deck)) : [], t = `Loadout ${i + 1} · ${L ? (pr.loadoutOn === i ? 'on now: your changes save to it' : `${syn.length ? syn[0] + ' · ' : ''}click: switch to it`) : 'click: start it from this set-up'}`, tw = textW(t, 7) + 10, tx = Math.max(4, Math.min(B.x + B.w, PAGE_L.x + PAGE_L.w - 6) - tw);
        ctx.fillStyle = 'rgba(10,8,18,0.94)'; rrect(ctx, tx, B.y + B.h + 2, tw, 13, 3); ctx.fill(); text(t, tx + tw / 2, B.y + B.h + 9, '#ffe9b0', 7); }
    }
    return r;
  };
}
// NEW MOVES filter on the Spell Deck page: a gold ✦ chip after ALL shows only cards with a new move (arcana2.js ARCANA2),
// when you hold any. Element chips keep working as before.
{
  const tc = tfChips;
  tfChips = pr => {
    const out = tc(pr); if (typeof ARCANA2 === 'undefined' || !cardStacks(pr).some(x => x.c && ARCANA2[x.c.sp])) return out;
    out.splice(1, 0, { id: 'newmove', label: '✦', w: 12, col: '#ffd860' });
    let x = PAGE_L.x + PAGE_L.w - 10; for (let i = out.length - 1; i >= 0; i--) { x -= out[i].w; out[i].x = x; x -= 2; }
    return out;
  };
  const tl = tfList;
  tfList = (pr, m) => m.elFilter === 'newmove' ? cardStacks(pr).filter(x => x.c && ARCANA2[x.c.sp]) : tl(pr, m);
}

;
// ==== js/deckplus.js ====
'use strict';
// A BIGGER DECK AS YOU GROW: the deck holds 10 cards, and one more at levels 15, 30, 45, 60 and 75 (15 at most). Every place that
// used to stop at 10 asks deckMax(pr) instead (inventory, summons, pickups, home storage, loadouts).
// A9 (2026-11-27): DECK_GROW.bonus is the one named place for extra deck room (levelcards.js: +1 while the level card is in the
// deck); base stays a plain number (it was a getter with a hidden +1). bonus(pr) returns a whole number, 0 when there is none.
const DECK_GROW = { base: 10, at: [15, 30, 45, 60, 75], bonus: null };
const deckBonus = pr => { if (typeof DECK_GROW.bonus !== 'function') return 0; try { return DECK_GROW.bonus(pr) || 0; } catch (e) { return 0; } };
const deckMax = pr => DECK_GROW.base + deckBonus(pr) + DECK_GROW.at.filter(l => ((pr && pr.lv) || 1) >= l).length;
// DECK SYNERGIES: the whole deck (up to its size, inventory.js / defs.js pr.deck) now counts, not only Q / E / R.
//   ELEMENT FOCUS  4+ cards of one element: that element's spells hit 10% harder (6+: 20%)
//   NEW MOVES      3+ cards with a new move (arcana2.js): their cooldowns 10% shorter (5+: 15%)
//   RAINBOW        6+ different elements in the deck: every spell 6% harder
//   MONSTER PACK   6+ monster cards: 10% more max HP
// Worked out from the deck (cached by its card list) and applied to your own hero only: spell power as you cast (a castSpell
// wrapper), the cooldown after the cast, max HP in profileStats. The deck page shows what is active on a dark strip under the cards.
const DECK_SYN = { focus: [[6, 0.2], [4, 0.1]], newcd: [[5, 0.85], [3, 0.9]], rainbow: { n: 6, pct: 0.06 }, pack: { n: 6, hp: 0.1 }, friends: { n: 3, mul: 1.1 }, helpers: { n: 2, cd: 0.9 } };
//   VILLAGE FRIENDS 3+ villager cards: your partner has 10% more HP and attack   HELPING HANDS 2+ heal / buff cards: their cooldowns 10% shorter
let deckSynCache = { key: null, val: null };
function deckSynergy(pr, deckList) {   // (deckList: any card list, e.g. a saved loadout's; the deck by default)
  if (!pr) return {};
  const DL = deckList || pr.deck || [], key = DL.join(',') + '|' + (pr.cards || []).length;
  if (deckSynCache.key === key) return deckSynCache.val;
  const cards = DL.map(u => (pr.cards || []).find(c => c.uid === u)).filter(Boolean);
  const els = {}; let newMoves = 0, monsters = 0, villagers = 0, helpers = 0;
  for (const c of cards) {
    const e = cardElement(c); els[e] = (els[e] || 0) + 1;
    if (typeof ARCANA2 !== 'undefined' && ARCANA2[c.sp]) newMoves++;
    if (!c.fusion && SPECIES[c.sp] && !SPECIES[c.sp].arcana && D.monsters[c.sp] && !(typeof NPC_CARDS !== 'undefined' && NPC_CARDS[c.sp])) monsters++;
    if (typeof NPC_CARDS !== 'undefined' && NPC_CARDS[c.sp]) villagers++;
    if (SPECIES[c.sp] && SPECIES[c.sp].support) helpers++;
  }
  const out = {}, top = Object.entries(els).sort((a, b) => b[1] - a[1])[0];
  if (top) { const F = DECK_SYN.focus.find(f => top[1] >= f[0]); if (F) out.focus = { el: top[0], pct: F[1], n: top[1] }; }
  { const N = DECK_SYN.newcd.find(f => newMoves >= f[0]); if (N) out.newcd = { mul: N[1], n: newMoves }; }
  if (Object.keys(els).length >= DECK_SYN.rainbow.n) out.rainbow = { pct: DECK_SYN.rainbow.pct, n: Object.keys(els).length };
  if (monsters >= DECK_SYN.pack.n) out.pack = { hp: DECK_SYN.pack.hp, n: monsters };
  if (villagers >= DECK_SYN.friends.n) out.friends = { mul: DECK_SYN.friends.mul, n: villagers };
  if (helpers >= DECK_SYN.helpers.n) out.helpers = { cd: DECK_SYN.helpers.cd, n: helpers };
  // one card short of a synergy: what to add (shown on the deck page)
  const near = [];
  if (top && top[1] === 3) near.push(`1 more ${ELEMENTS[top[0]].name.toLowerCase()} card for ${ELEMENTS[top[0]].name} focus`);
  if (newMoves === 2) near.push('1 more gold-dot card for New moves');
  if (Object.keys(els).length === 5) near.push('1 more element for Rainbow');
  if (monsters === 5) near.push('1 more monster card for Monster pack');
  if (villagers === 2) near.push('1 more villager card for Village friends');
  if (helpers === 1) near.push('1 more heal / buff card for Helping hands');
  out.near = near;
  deckSynCache = { key, val: out }; return out;
}
function deckSynText(S) {
  const L = [];
  if (S.focus) L.push(`${ELEMENTS[S.focus.el].name} focus +${Math.round(S.focus.pct * 100)}%`);
  if (S.newcd) L.push(`new moves −${Math.round((1 - S.newcd.mul) * 100)}% cooldown`);
  if (S.rainbow) L.push(`rainbow +${Math.round(S.rainbow.pct * 100)}% spells`);
  if (S.pack) L.push(`monster pack +${Math.round(S.pack.hp * 100)}% HP`);
  if (S.friends) L.push(`village friends: partner +${Math.round((S.friends.mul - 1) * 100)}%`);
  if (S.helpers) L.push(`helping hands −${Math.round((1 - S.helpers.cd) * 100)}% cooldown`);
  return L;
}
{
  const cs = castSpell;
  castSpell = (world, a, sp, ...rest) => {
    const G = window.GAME, pr = G && G.profile;
    if (pr && a && world === G.world && a === world.player && sp && sp.sup) { const S2 = deckSynergy(pr), sl = a.castSlot, rr = cs(world, a, sp, ...rest); if (S2.helpers && sl != null && a.cds && a.cds[sl] > 0) a.cds[sl] *= S2.helpers.cd; return rr; }
    if (!pr || !a || world !== G.world || a !== world.player || !sp || sp.sup) return cs(world, a, sp, ...rest);
    const S = deckSynergy(pr); let mul = 1;
    if (S.focus && sp.el === S.focus.el) mul *= 1 + S.focus.pct;
    if (S.rainbow) mul *= 1 + S.rainbow.pct;
    if (mul !== 1) sp = { ...sp, power: Math.round(sp.power * mul) };
    const slot = a.castSlot, r = cs(world, a, sp, ...rest);
    if (S.newcd && slot != null && a.cds && a.cds[slot] > 0 && typeof ARCANA2 !== 'undefined' && ARCANA2[sp.sp]) a.cds[slot] *= S.newcd.mul;
    return r;
  };
  const ps = profileStats;
  profileStats = pr => { const st = ps(pr), S = deckSynergy(pr); if (S.pack && st) st.hp = Math.round(st.hp * (1 + S.pack.hp)); return st; };
  const dd = drawDeckPage;
  drawDeckPage = (game, m, now) => {
    const r = dd(game, m, now), pr = game.profile;
    if (!pr || m.slotPick != null || m.inspect || m.circuit || m.picker || (typeof tfHovered === 'function' && tfHovered(pr, m))) return r;
    const SY = deckSynergy(pr), L = deckSynText(SY); if (pr.drawPile) L.unshift('DRAW PILE ON (K)');
    const full = L.slice(), near = SY.near || [];
    { const fit = A => textW(`SYNERGY: ${A.join(' · ')}`, 7) + 12 <= PAGE_L.w - 16; let n = 0; while (L.length > 1 && !fit(n ? [...L, `+${n} more`] : L)) { L.pop(); n++; } if (n) L.push(`+${n} more`); }
    const y = TF.scroll.y + TF.scroll.ch + 9 + 4, t = L.length ? `${pr.drawPile ? '' : 'SYNERGY: '}${L.join(' · ')}` : (SY.near && SY.near.length ? `Almost: ${SY.near[0]}` : 'No synergy yet: 4 of one element, or 6 elements');
    const t2 = L.length && SY.near && SY.near.length && textW(t + ' · almost: ' + SY.near[0], 7) + 12 <= PAGE_L.w - 16 ? ' · almost: ' + SY.near[0] : '';
    const tw = PAGE_L.w - 16;   // (full width: it covers the page's own hint line)
    ctx.fillStyle = '#1a110b'; rrect(ctx, PAGE_L.x + PAGE_L.w / 2 - tw / 2, y - 8, tw, 16, 4); ctx.fill();
    text(t + t2, PAGE_L.x + PAGE_L.w / 2, y, L.length ? '#ffd860' : SY.near && SY.near.length ? '#9fe8ff' : '#c9c1a8', 7);
    if ((full.length > L.length || near.length > 1 || (near.length && !t2 && L.length)) && hovered(PAGE_L.x + 8, y - 8, tw, 16)) {
      const R = [...full.map(x => [x, '#ffd860']), ...near.map(x => ['almost: ' + x, '#9fe8ff'])], w = Math.max(...R.map(r => textW(r[0], 7))) + 14, h = R.length * 10 + 6, bx = PAGE_L.x + PAGE_L.w / 2 - w / 2, by = y - 10 - h;
      ctx.fillStyle = 'rgba(10,8,18,0.95)'; rrect(ctx, bx, by, w, h, 3); ctx.fill(); ctx.strokeStyle = '#5a5040'; ctx.lineWidth = 0.8; rrect(ctx, bx + 0.4, by + 0.4, w - 0.8, h - 0.8, 3); ctx.stroke();
      R.forEach(([x, col], i) => text(x, bx + 7, by + 8 + i * 10, col, 7, 'left'));
    }
    return r;
  };
}
// the element chips above your cards narrow down when there are many, so they never run over the SPELLS count (inventory.js tfChips)
{
  const tc = tfChips;
  tfChips = pr => {
    const out = tc(pr), room = PAGE_L.w - 10 - 142, total = out.reduce((a, c) => a + c.w, 0) + 2 * (out.length - 1);
    if (total <= room || out.length < 3) return out;
    const fixed = out[0].w, cw = Math.max(9, Math.floor((room - fixed - (out.length - 1)) / (out.length - 1)));
    for (let i = 1; i < out.length; i++) out[i].w = cw;
    let x = PAGE_L.x + PAGE_L.w - 10; for (let i = out.length - 1; i >= 0; i--) { x -= out[i].w; out[i].x = x; x -= 1; }
    return out;
  };
}
// EASIER DECK BUILDING (the Spell Deck page): N fills the deck with your best cards (highest rank, then most passives, then power;
// one of each kind; your Q / E / R spells and the cards already there stay first); O cycles how your cards are listed
// (newest, rank, element, power: m.tfSort). The circuit's PASSIVES page already adds up what the deck gives.
const DECK_SORTS = ['newest', 'rank', 'element', 'power'];
// the cards N / Shift+N always keep: your Q / E / R spells, then the cards you locked (L)
function deckKeep(pr) {
  const own = u => u && pr.cards.some(c => c.uid === u && !c.fusion), out = [];
  for (const u of [...(pr.spells || []), ...(pr.deckLock || []).filter(x => (pr.deck || []).includes(x))]) if (own(u) && !out.includes(u)) out.push(u);
  return out.slice(0, deckMax(pr));
}
function bestDeck(game) {
  const pr = game.profile, max = deckMax(pr), keep = deckKeep(pr);
  const score = c => (c.tier || 0) * 1000 + cardPassives(c).length * 100 + ((cardSpell(c) || {}).power || 0) / 10;
  const kinds = new Set(keep.map(u => (pr.cards.find(c => c.uid === u) || {}).sp)), deck = keep.slice();
  for (const c of pr.cards.filter(c => !c.fusion && !deck.includes(c.uid)).sort((a, b) => score(b) - score(a))) {
    if (deck.length >= max) break; if (kinds.has(c.sp)) continue; kinds.add(c.sp); deck.push(c.uid);
  }
  const same = deck.length === pr.deck.length && deck.every(u => pr.deck.includes(u));
  pr.deck = deck; game.save(); game.refreshPlayer();
  game.toast(same ? 'Your deck is already your best' : `Best deck: ${deck.length} cards, your spells${(pr.deckLock || []).length ? ' and locked cards' : ''} kept`, '#8fffd0');
}
{
  const ud = updateDeckTab;
  updateDeckTab = (game, m) => {
    if (!m.circuit && !m.picker) {
      if (hit('KeyN')) { consume('KeyN'); if (isDown('ShiftLeft', 'ShiftRight')) focusDeck(game); else bestDeck(game); return; }
      if (hit('KeyO')) { consume('KeyO'); m.tfSort = ((m.tfSort || 0) + 1) % DECK_SORTS.length; m.sx = 0; game.toast(`Cards sorted by ${DECK_SORTS[m.tfSort]}`, '#c9c1a8'); return; }
    }
    return ud(game, m);
  };
  const tl = tfList;
  tfList = (pr, m) => {
    const L = tl(pr, m), k = m.tfSort || 0; if (!k) return L;
    const by = k === 1 ? (a, b) => (b.c.tier || 0) - (a.c.tier || 0) : k === 2 ? (a, b) => String(cardElement(a.c)).localeCompare(cardElement(b.c)) : (a, b) => ((cardSpell(b.c) || {}).power || 0) - ((cardSpell(a.c) || {}).power || 0);
    return L.slice().sort(by);
  };
}
// CHOOSE A SPELL, EASIER TO FIND (2026-12-01, the user: "Choose a spell should be easier to find spells, let's add a sort option"):
// the picker's header gets a SORT chip (O, or a tap: newest, rank, element, power; the same order the Spell Deck page uses, m.tfSort)
// and the element chips (F, or a tap: all, or one element; m.elFilter, as on the deck page). The card you were on stays chosen.
const PICK_SORT = () => ({ x: PICK.x + 12, y: PICK.y + 26, w: 96, h: 14 });
function pickChips(pr) {
  const fu = !!(window.GAME && GAME.menu && pickFuse(GAME.menu));   // (choosing for the FUSION slot: the fusion cards' own elements)
  const els = [...new Set(cardStacks(pr).filter(x => !!x.c.fusion === fu).map(x => cardElement(x.c)))].sort();
  const out = [{ id: null, label: 'ALL', w: 24 }, ...els.map(e => ({ id: e, label: EL_GLYPH[e] || '•', w: 16, col: TF_RING[e] }))];
  let x = PICK.x + PICK.w - 12; for (let i = out.length - 1; i >= 0; i--) { x -= out[i].w; out[i].x = x; out[i].y = PICK.y + 26; out[i].h = 14; x -= 2; }
  return out;
}
function pickReorder(pr, m, change) {
  const p = m.picker, before = pickerList(pr, m)[p.idx], uid = before && before.cards[0].uid;
  change();
  const L = pickerList(pr, m), i = uid ? L.findIndex(st => st.cards.some(c => c.uid === uid)) : -1;
  p.idx = Math.max(0, i); p.pos = p.idx;
}
{
  const up = updatePicker;
  updatePicker = (game, m) => {
    const pr = game.profile, p = m.picker;
    if (p) {
      const sortNext = () => pickReorder(pr, m, () => { m.tfSort = ((m.tfSort || 0) + 1) % DECK_SORTS.length; m.sx = 0; });
      const S = PICK_SORT();
      if (hit('KeyO') || clicked(S.x, S.y, S.w, S.h)) { consume('KeyO'); mouse.click = false; sortNext(); return; }
      const chips = pickChips(pr);
      if (hit('KeyF')) { consume('KeyF'); const i = chips.findIndex(c => c.id === (m.elFilter || null)); pickReorder(pr, m, () => { m.elFilter = chips[(i + 1) % chips.length].id; m.sx = 0; }); return; }
      for (const c of chips) if (clicked(c.x, c.y, c.w, c.h)) { mouse.click = false; pickReorder(pr, m, () => { m.elFilter = c.id; m.sx = 0; }); return; }
    }
    return up(game, m);
  };
  const dp = drawPicker;
  drawPicker = (game, m, now) => {
    dp(game, m, now);
    const pr = game.profile, S = PICK_SORT(), hov = hovered(S.x, S.y, S.w, S.h);
    ctx.fillStyle = hov ? '#5a3e26' : '#2c1d12'; rrect(ctx, S.x, S.y, S.w, S.h, 3); ctx.fill();
    ctx.strokeStyle = hov ? '#ffd860' : '#6a5440'; ctx.lineWidth = 0.9; rrect(ctx, S.x + 0.4, S.y + 0.4, S.w - 0.8, S.h - 0.8, 3); ctx.stroke();
    text(`SORT (O): ${DECK_SORTS[m.tfSort || 0].toUpperCase()}`, S.x + S.w / 2, S.y + 7.4, '#ffe9a8', 7);
    for (const c of pickChips(pr)) {
      const on = (m.elFilter || null) === c.id;
      ctx.fillStyle = on ? (c.col ? hexA(c.col, 0.35) : '#5a3e26') : '#2c1d12'; rrect(ctx, c.x, c.y, c.w, c.h, 3); ctx.fill();
      ctx.strokeStyle = on ? (c.col || '#ffd860') : '#5a4636'; ctx.lineWidth = 0.9; rrect(ctx, c.x + 0.4, c.y + 0.4, c.w - 0.8, c.h - 0.8, 3); ctx.stroke();
      text(c.label, c.x + c.w / 2, c.y + 7.4, c.col || (on ? '#ffe9a8' : '#c8d0de'), c.id ? 8 : 7);
    }
    const ch = pickChips(pr)[0]; text('F', ch.x - 6, ch.y + 7.4, '#c9c1a8', 7, 'right');
  };
}
// DRAW PILE (optional: K on the Spell Deck page, pr.drawPile): your Q / E / R start as set, the rest of the deck is shuffled into a
// pile, and each spell you cast from a slot goes to the bottom of the pile while the top card takes its place (keeping that slot's
// cooldown). Every card in the deck gets played, and spells cast in this mode hit DRAW_PILE.mul harder. Your own hero only; the
// pile lives on the hero in the fight (a.slotUids, a.pile) and starts again whenever the hero is rebuilt. The HUD shows NEXT.
const DRAW_PILE = { mul: 1.1 };
function drawPileInit(pr, a) {
  if (a.pile) return;
  a.slotUids = (pr.spells || []).slice(0, 3);
  const own = u => (pr.cards || []).find(c => c.uid === u);
  a.pile = (pr.deck || []).filter(u => !a.slotUids.includes(u) && own(u) && !own(u).fusion).sort(() => Math.random() - 0.5);
}
{
  const cs = castSpell;
  castSpell = (world, a, sp, ...rest) => {
    const G = window.GAME, pr = G && G.profile, slot = a && a.castSlot;
    if (!pr || !pr.drawPile || !a || world !== G.world || a !== world.player || slot == null || !sp || sp.sup || sp.echoed || a.spells[slot] !== sp) return cs(world, a, sp, ...rest);
    drawPileInit(pr, a);
    const r = cs(world, a, { ...sp, power: Math.round(sp.power * DRAW_PILE.mul) }, ...rest);
    if (a.pile.length) {
      const next = a.pile.shift(), card = (pr.cards || []).find(c => c.uid === next);
      if (a.slotUids[slot]) a.pile.push(a.slotUids[slot]);
      if (card) { a.slotUids[slot] = next; a.spells[slot] = cardSpell(card); a.drawFlip = { slot, t: performance.now() }; if (typeof cuePlay === 'function') cuePlay([587, 784]); }   // (the slot flips on the HUD: arcana2gift.js)
    }
    return r;
  };
  const ud = updateDeckTab;
  updateDeckTab = (game, m) => {
    if (!m.circuit && !m.picker && hit('KeyK')) { consume('KeyK'); const pr = game.profile; pr.drawPile = !pr.drawPile; game.save(); game.refreshPlayer();
      game.toast(pr.drawPile ? 'Draw pile ON: your spells rotate through the whole deck as you cast (+10% power)' : 'Draw pile off: Q / E / R stay as you set them', pr.drawPile ? '#ffd860' : '#c9c1a8'); return; }
    return ud(game, m);
  };
}
{  // VILLAGE FRIENDS: the partner's stats (heropartner.js partnerStats)
  const pst = partnerStats;
  partnerStats = P => { const St = pst(P), S = deckSynergy(window.GAME && GAME.profile); if (S.friends && St) { St.hp = Math.round(St.hp * S.friends.mul); St.atk = St.atk * S.friends.mul; } return St; };
}
// Shift + N: a FOCUS deck round the element you own the most cards of: as many of its best as fit (6 for the bigger focus), then the
// best of the rest; your Q / E / R spells stay
function focusDeck(game) {
  const pr = game.profile, max = deckMax(pr), keep = deckKeep(pr);
  const pool = pr.cards.filter(c => !c.fusion), count = {}; for (const c of pool) { const e = cardElement(c); count[e] = (count[e] || 0) + 1; }
  const el = Object.entries(count).sort((a, b) => b[1] - a[1])[0]; if (!el) return bestDeck(game);
  const score = c => (c.tier || 0) * 1000 + cardPassives(c).length * 100 + ((cardSpell(c) || {}).power || 0) / 10;
  const deck = keep.slice(), kinds = new Set(keep.map(u => (pr.cards.find(c => c.uid === u) || {}).sp));
  const add = list => { for (const c of list) { if (deck.length >= max) return; if (deck.includes(c.uid) || kinds.has(c.sp)) continue; kinds.add(c.sp); deck.push(c.uid); } };
  add(pool.filter(c => cardElement(c) === el[0]).sort((a, b) => score(b) - score(a)));
  add(pool.slice().sort((a, b) => score(b) - score(a)));
  pr.deck = deck; game.save(); game.refreshPlayer(); deckSynCache = { key: null };
  const S = deckSynergy(pr); game.toast(`${ELEMENTS[el[0]].name} focus deck: ${deck.length} cards${S.focus ? ` (${ELEMENTS[S.focus.el].name} focus +${Math.round(S.focus.pct * 100)}%)` : ' (not enough of one element for a focus yet)'}`, '#8fffd0');
}
// DECK ARCHITECT: a title for a deck with three or more synergies running at once (titles.js checks it once a second)
const deckSynCount = pr => { const S = deckSynergy(pr); return ['focus', 'newcd', 'rainbow', 'pack', 'friends', 'helpers'].filter(k => S[k]).length; };
if (typeof TITLE_BY !== 'undefined' && !TITLE_BY.architect) {
  const t = { id: 'architect', name: 'Deck Architect', tier: 2, how: 'Have 3 deck synergies at once', prog: pr => [Math.min(3, deckSynCount(pr)), 3] };
  TITLE_LIST.push(t); TITLE_BY.architect = t; TITLE_PASSIVES.architect = ['mana', 'crit', 'swift'];
}
// LOCKS (L on the Spell Deck page, pr.deckLock): a locked card in the deck stays there whenever N or Shift + N rebuild it. A small gold padlock marks it on the card.
// UNDO (U or Ctrl + Z on the Spell Deck page, the DECK circuit too): takes back the last change to your deck, spells or fusion card,
// up to DECK_UNDO.n steps; the list is kept while the book is open (m.deckUndo).
// ELEMENT COUNT: a small DECK column right of the R slot lists each element in the deck (its symbol and how many cards), most first;
// point at it for the element names. (It was a colour bar first, which read as a mystery to a new player.)
const DECK_UNDO = { n: 15 }, DECK_MIX = { x: PAGE_L.x + PAGE_L.w - 26, y: 124, w: 20, row: 12 };
// (2026-12-27, the user: "locked cards ... cant be sold if locked in any way", "always at the top": any card can be locked now, a fusion too, and a
// lock no longer puts a card into the deck; one already in the deck stays there when N rebuilds it. Locking a stack locks its top copy; unlocking frees all.)
function deckLockToggle(game, uid) {
  const pr = game.profile, all = [...pr.cards, ...((pr.storage && pr.storage.cards) || [])], c = all.find(x => x.uid === uid); if (!c) return;
  const L = pr.deckLock = (pr.deckLock || []).filter(u => all.some(x => x.uid === u)), st = cardStacks(pr).find(s => s.cards.includes(c)), had = (st ? st.cards : [c]).filter(x => L.includes(x.uid)).map(x => x.uid);
  if (had.length) pr.deckLock = L.filter(u => !had.includes(u)); else L.push(uid);
  game.save(); game.toast(had.length ? `${cardName(c)} unlocked` : `${cardName(c)} locked: it can't be sold and stays first in your lists`, had.length ? '#c9c1a8' : '#ffd860');
}
function drawLockMark(x, y) {
  ctx.fillStyle = 'rgba(10,8,18,0.9)'; rrect(ctx, x - 1, y - 1, 9, 10, 2); ctx.fill();
  ctx.strokeStyle = '#ffd860'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x + 3.5, y + 3.6, 2.1, Math.PI, 0); ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = '#ffd860'; ctx.fillRect(x + 0.5, y + 3.6, 6, 4.4);
}
function deckMix(pr) {
  const n = {}; for (const u of pr.deck || []) { const c = pr.cards.find(x => x.uid === u); if (c && !c.fusion) { const e = cardElement(c); n[e] = (n[e] || 0) + 1; } }
  return Object.entries(n).sort((a, b) => b[1] - a[1]);
}
const deckSnap = pr => JSON.stringify([pr.deck || [], pr.spells || [], pr.fusion || null]);
{
  const ui = updateInventory;
  updateInventory = (game, m) => {
    const pr = game.profile; if (!pr || m.tab !== 'deck') return ui(game, m);
    if (m.open == null && !m.picker && (hit('KeyU') || (hit('KeyZ') && isDown('ControlLeft', 'ControlRight')))) {
      consume('KeyU'); consume('KeyZ'); const U = m.deckUndo || [];
      if (!U.length) { game.toast('Nothing to undo', '#c9c1a8'); return; }
      const synU = deckSynText(deckSynergy(pr)), [deck, spells, fusion] = JSON.parse(U.pop()), own = new Set(pr.cards.map(c => c.uid));
      pr.deck = deck.filter(u => own.has(u)); pr.spells = spells.map(u => (u && own.has(u) ? u : null)); pr.fusion = fusion && own.has(fusion) ? fusion : null;
      deckSynCache = { key: null }; game.save(); game.refreshPlayer(); game.toast(`Undone (${U.length} more step${U.length === 1 ? '' : 's'} back)`, '#9fe8ff'); deckSynNote(game, synU); return;
    }
    if (!m.circuit && !m.picker && m.open == null && hit('KeyL')) { const hc = tfHovered(pr, m); if (hc) { consume('KeyL'); const b = deckSnap(pr); const sb = deckSynText(deckSynergy(pr)); deckLockToggle(game, hc.uid); if (deckSnap(pr) !== b) { m.deckUndo = (m.deckUndo || []).concat(b).slice(-DECK_UNDO.n); deckSynNote(game, sb); } return; } }
    const before = deckSnap(pr), synB = deckSynText(deckSynergy(pr)), r = ui(game, m);
    if (game.menu === m && deckSnap(pr) !== before) { m.deckUndo = (m.deckUndo || []).concat(before).slice(-DECK_UNDO.n); deckSynNote(game, synB); }
    return r;
  };
  const dd = drawDeckPage;
  drawDeckPage = (game, m, now) => {
    const r = dd(game, m, now), pr = game.profile; if (!pr) return r;
    const lock = new Set((pr.deckLock || []).filter(u => pr.cards.some(c => c.uid === u)));
    if (lock.size) {
      const S = TF.slot; for (let i = 0; i < 3; i++) if (lock.has(pr.spells[i])) drawLockMark(S.xs[i] + 3, S.y + 3);
      const list = tfList(pr, m); for (let i = 0; i < tfVisible(); i++) { const st = list[(m.sx || 0) + i], p = tfScrollPos(i); if (st && st.cards.some(x => lock.has(x.uid))) drawLockMark(p.x + 2, p.y + 2); }
    }
    const M = DECK_MIX, mix = deckMix(pr), tot = mix.reduce((a, e) => a + e[1], 0);
    text('DECK', M.x + M.w / 2, M.y - 6, '#c8d0de', 7);
    const rows = Math.max(1, mix.length), ph = rows * M.row + 4;
    ctx.fillStyle = '#1c120c'; rrect(ctx, M.x, M.y - 1, M.w, ph, 3); ctx.fill();
    mix.forEach(([e, n], i) => { const y = M.y + 5 + i * M.row, col = TF_RING[e] || '#c8c8d8'; text(EL_GLYPH[e] || "•", M.x + 6, y, col, 8); text(String(n), M.x + M.w - 3, y, '#ffffff', 7.5, 'right'); });
    if (!tot) text('—', M.x + M.w / 2, M.y + 5, '#b8ae96', 7);
    if (tot && !m.circuit && !m.picker && hovered(M.x - 2, M.y - 10, M.w + 4, ph + 10)) {
      const L = [["Your deck's elements", '#ffe9b0'], ...mix.map(([e, n]) => [`${EL_GLYPH[e] || '•'} ${ELEMENTS[e].name}: ${n} card${n === 1 ? '' : 's'}`, TF_RING[e] || '#fff'])], w = Math.max(...L.map(l => textW(l[0], 7))) + 12, h = L.length * 10 + 6, bx = M.x - w - 4;
      ctx.fillStyle = 'rgba(10,8,18,0.95)'; rrect(ctx, bx, M.y - 1, w, h, 3); ctx.fill();
      L.forEach(([t, col], i) => text(t, bx + 6, M.y + 7 + i * 10, col, 7, 'left'));
    }
    return r;
  };
}
// SYNERGY NOTES: when a change on the Spell Deck page turns a synergy on, a gold toast names it with a soft three-note chime; one
// that switches off gets a quiet grey toast. (The synergy names without numbers are compared, so 4 to 6 cards of one element
// reads as the focus growing, not as a new one.)
const synName = x => x.replace(/[+−-]\d+%.*$/, '').trim();
function deckSynNote(game, before) {
  const pr = game.profile, now = deckSynText(deckSynergy(pr)), bn = before.map(synName), nn = now.map(synName);
  const on = now.filter((x, i) => !bn.includes(nn[i])), up = now.filter((x, i) => bn.includes(nn[i]) && !before.includes(x)), off = before.filter((x, i) => !nn.includes(bn[i]));
  if (on.length || up.length) { game.toast(`Synergy ${on.length ? 'on' : 'stronger'}: ${[...on, ...up].join(' · ')}`, '#ffd860'); if (typeof cuePlay === 'function') cuePlay([523, 659, 784]); }
  else if (off.length) game.toast(`Synergy off: ${off.map(synName).join(' · ')}`, '#c9c1a8');
}
// WHAT A CARD DOES TO YOUR SYNERGIES: pointing at a card on the Spell Deck page adds a line under its name and passive: a card not
// in your deck says which synergy it would add (when there is room), a card in it says which one taking it out would lose.
function deckSynDelta(pr, uid) {
  const inDeck = (pr.deck || []).includes(uid), c = pr.cards.find(x => x.uid === uid); if (!c || c.fusion) return null;
  if (!inDeck && pr.deck.length >= deckMax(pr)) return null;
  const cur = deckSynText(deckSynergy(pr)).map(synName), alt = deckSynText(deckSynergy(pr, inDeck ? pr.deck.filter(u => u !== uid) : [...pr.deck, uid]));
  deckSynergy(pr);
  if (inDeck) { const lost = cur.filter(n => !alt.map(synName).includes(n)); return lost.length ? ['Taking it out loses ' + lost.join(', '), '#ffb88a'] : null; }
  const gain = alt.filter(x => !cur.includes(synName(x))); return gain.length ? ['Adding it gives ' + gain.join(', '), '#8fffd0'] : null;
}
{
  const dd = drawDeckPage;
  drawDeckPage = (game, m, now) => {
    const r = dd(game, m, now), pr = game.profile;
    if (!pr || m.circuit || m.picker || m.open != null) return r;
    const hc = tfHovered(pr, m), D2 = hc && deckSynDelta(pr, hc.uid); if (!D2) return r;
    const y = TF.scroll.y + TF.scroll.ch + 9 + 18, w = Math.min(PAGE_L.w - 16, textW(D2[0], 7) + 12);
    ctx.fillStyle = '#1a110b'; rrect(ctx, PAGE_L.x + PAGE_L.w / 2 - w / 2, y - 4, w, 9, 3); ctx.fill();
    text(D2[0], PAGE_L.x + PAGE_L.w / 2, y, D2[1], 7);
    return r;
  };
}
// FINISH A SYNERGY (H on the Spell Deck page): looks for one card from your collection that turns on a synergy you do not have yet
// without losing any you have: added when the deck has room, else swapped for a deck card that is not a Q / E / R spell and not
// locked (the weakest such card first). deckFinishSwap(pr, pool) also serves the new-card note (arcana2gift.js).
const deckCardScore = c => (c.tier || 0) * 1000 + cardPassives(c).length * 100 + ((cardSpell(c) || {}).power || 0) / 10;
function deckFinishSwap(pr, pool) {
  const own = u => pr.cards.find(c => c.uid === u), deck = (pr.deck || []).slice(), cur = deckSynText(deckSynergy(pr)).map(synName);
  const lock = new Set([...(pr.spells || []), ...(pr.deckLock || [])]), kinds = new Set(deck.map(u => (own(u) || {}).sp));
  const ins = (pool || pr.cards).filter(c => c && !c.fusion && !deck.includes(c.uid) && !kinds.has(c.sp));
  const outs = deck.filter(u => !lock.has(u) && own(u)).sort((a, b) => deckCardScore(own(a)) - deckCardScore(own(b)));
  const room = deck.length < deckMax(pr); let best = null;
  const tryDeck = (D, c, out) => {
    const T = deckSynText(deckSynergy(pr, D)), N = T.map(synName);
    if (!cur.every(n => N.includes(n))) return;
    const gain = T.filter((x, i) => !cur.includes(N[i])); if (!gain.length) return;
    const sc = gain.length * 1e6 + deckCardScore(c) - (out ? deckCardScore(own(out)) : 0);
    if (!best || sc > best.sc) best = { sc, in: c, out, gain };
  };
  for (const c of ins) { if (room) tryDeck([...deck, c.uid], c, null); else for (const o of outs) tryDeck(deck.map(u => (u === o ? c.uid : u)), c, o); }
  deckSynergy(pr);
  return best;
}
function deckFinish(game) {
  const pr = game.profile, B = deckFinishSwap(pr);
  if (!B) { const n = deckSynergy(pr).near || []; game.toast(n.length ? `No card you own finishes it yet: ${n[0]}` : 'No single card can add a synergy right now', '#c9c1a8'); return; }
  if (B.out) pr.deck[pr.deck.indexOf(B.out)] = B.in.uid; else pr.deck.push(B.in.uid);
  deckSynCache = { key: null }; game.save(); game.refreshPlayer();
  const o = B.out && pr.cards.find(c => c.uid === B.out);
  game.toast(`${cardName(B.in)} in${o ? ` for ${cardName(o)}` : ''}`, '#8fffd0');
}
{
  const ud = updateDeckTab;
  updateDeckTab = (game, m) => {
    if (!m.circuit && !m.picker && hit('KeyH')) { consume('KeyH'); deckFinish(game); return; }
    return ud(game, m);
  };
  // LOADOUT COLOURS: a saved loadout's button gets a thin line in the colour of the element it holds most of
  const dd = drawDeckPage;
  drawDeckPage = (game, m, now) => {
    const r = dd(game, m, now), pr = game.profile; if (!pr || typeof loadoutsOf !== 'function') return r;
    loadoutsOf(pr).forEach((L, i) => {
      if (!L) return; const top = deckMix({ deck: L.deck, cards: pr.cards })[0]; if (!top) return;
      const B = loadoutBtn(i); ctx.fillStyle = TF_RING[top[0]] || '#c8c8d8'; ctx.fillRect(B.x + 3, B.y + B.h - 2.5, B.w - 6, 1.6);
    });
    return r;
  };
}

;
// ==== js/charsheet.js ====
'use strict';
// CHARACTER SHEET (the inventory's right page, every tab but Layer, Titles and Ki): replaces the dense sheet of inventory.js
// drawEquipPage with a calmer one the user chose from two mock-ups (2026-11-06, "A: character sheet"):
//   - a header: your hero (idle, small) in a frame, name, level and class, an EXP bar with how far you are
//   - the six gear slots in two rows of three, each with its slot name and what you wear beside it (EQ_POS moved to match)
//   - MAIN STATS: six tiles (HP, MP, Attack, Defense, Speed, Crit) with big numbers
//   - PASSIVES: the active passives in two columns, and an ALL STATS button (or C) that opens every stat grouped
//     (Offense, Defense, Recovery, Movement) with a line saying what the one you point at does
// Spells and the fusion card are no longer repeated here: the Spell Deck page shows them.
const CSHEET = {
  head: { x: PAGE_R.x + 12, y: 76, w: 40, h: 44 },
  // (2026-12-05: 4 px higher and rows 1 px closer, so the rank badges under the lower row no longer sit on the MAIN STATS ribbon)
  gear: { x: PAGE_R.x + 12, y: 122, dx: 82, dy: 37 },
  tiles: { y: 213, w: 80, h: 18, gap: 3 },
  pas: { y: 264 },
  btn: { x: PAGE_R.x + PAGE_R.w - 84, y: 257, w: 72, h: 13 },
  all: { x: PAGE_R.x + 8, y: 74, w: PAGE_R.w - 16, h: 250 },
};
GEAR_SLOTS.forEach((sl, i) => { EQ_POS[sl] = [CSHEET.gear.x + (i % 3) * CSHEET.gear.dx, CSHEET.gear.y + Math.floor(i / 3) * CSHEET.gear.dy]; });
STAT_BADGE.x = PAGE_R.x + PAGE_R.w - 82; STAT_BADGE.y = 78;
// every stat, as the old sheet worked them out (passives from deck, gear and fusion included)
function csheetStats(pr) {
  const st = profileStats(pr), pv = k => st.passives[k] || 0, pc = v => `${Math.round(v)}%`;
  const crit = st.crit + Math.round(pv('crit')), mamp = Math.round((CLASSES[pr.cls].style === 'mage' ? 1.3 : 1) * (1 + st.atk / 40) * 100);
  return { st, rows: {
    hp: ['Max HP', st.hp, '#ff8a7a', 'How much damage you can take'],
    mp: ['Max MP', st.mp, '#8ab8ff', 'Magic for casting your spells'],
    atk: ['Attack', st.atk, '#ffb07a', 'Damage of your attacks and spells'],
    def: ['Defense', st.def, '#c8d0de', 'Takes damage off every hit'],
    spd: ['Speed', st.spd, '#c8f0c0', 'How quickly you attack'],
    crit: ['Crit', crit + '%', '#ffd27a', 'Chance of a critical hit'],
    patk: ['Physical attack', Math.round(st.atk * (1 + pv('brutal') / 100)), null, 'Attack with Brutal added'],
    mamp: ['Magic amp', mamp + '%', '#d8b0ff', 'How much stronger your spells hit'],
    aspd: ['Attack speed', '+' + pc(pv('frenzy')), null, 'Faster swings (Frenzy)'],
    move: ['Move', '+' + pc(pv('swift')), null, 'Faster walking (Swift)'],
    guard: ['Guard', '−' + pc(pv('hide')), null, 'Less damage taken (Thick Hide)'],
    dodge: ['Dodge', pc(pv('evade')), null, 'Chance to dodge a hit'],
    vamp: ['Life steal', pc(pv('vamp')), null, 'HP back from the damage you deal'],
    regen: ['HP regen', pv('regen').toFixed(2) + '%/s', null, 'HP back every second'],
    mpregen: ['MP regen', (MP_REGEN + MANA_FONT_MP * pv('mana') / 100).toFixed(2) + '/s', null, 'MP back every second'],
    thorns: ['Thorns', pc(pv('thorns')), null, 'Hurts monsters that hit you'],
    shield: ['Shield', pc(pv('barrier')), null, 'A barrier that soaks up damage'],
    last: ['Last stand', '+' + pc(pv('last')), null, 'Stronger when your HP is low'],
  } };
}
const CSHEET_MAIN = ['hp', 'mp', 'atk', 'def', 'spd', 'crit'];
const CSHEET_SHORT = { hp: 'HP', mp: 'MP', atk: 'ATK', def: 'DEF', spd: 'SPD', crit: 'CRIT' };   // (a stat box's name when the full one doesn't fit)
const CSHEET_GROUPS = [
  [['OFFENSE', ['atk', 'patk', 'mamp', 'crit', 'aspd']], ['RECOVERY', ['regen', 'mpregen', 'vamp']], ['MOVEMENT', ['spd', 'move']]],
  [['DEFENSE', ['hp', 'mp', 'def', 'guard', 'dodge', 'shield', 'thorns', 'last']]],
];
const csZero = v => typeof v === 'string' && /^[+−]?0(\.0+)?%/.test(v);
const csHov = (x, y, w, h) => mouse.x >= x && mouse.x < x + w && mouse.y >= y && mouse.y < y + h;
function csFit(str, w, size) { let s = String(str); if (textW(s, size, false) <= w) return s; while (s.length > 1 && textW(s + '…', size, false) > w) s = s.slice(0, -1); return s + '…'; }
drawEquipPage = function (game, m, now) {
  const pr = game.profile, P = PAGE_R, X0 = P.x + 12, X1 = P.x + P.w - 12, S = csheetStats(pr), R = S.rows;
  goldTitle('CHARACTER', P.x + P.w / 2, 66, 12, now);
  // header: the hero in a frame, name, level, EXP
  const H = CSHEET.head;
  inset3D(H.x, H.y, H.w, H.h);
  ctx.save(); ctx.beginPath(); ctx.rect(H.x + 1, H.y + 1, H.w - 2, H.h - 2); ctx.clip();
  try { drawPlayerPreview(pr.cls, pr.look, (pr.look && pr.look.wart != null) ? pr.look.wart : S.st.look, 'idle', 2, H.x + H.w / 2, H.y + H.h - 5, 0.95, now, true); } catch (e) {}
  ctx.restore();
  const lv = pr.lv || 1, tx = H.x + H.w + 8, need = expBarNeed(pr), have = Math.max(0, pr.exp || 0), k = Math.min(1, have / need);
  ink(csFit((pr.look && pr.look.name) || 'Hero', 116, 10), tx, 84, '#fff4dc', 10);
  ink(`Lv ${lv} · ${className(pr.cls)}`, tx, 97, '#d8c8a8', 8, 'left', false);
  const bw = X1 - tx; ctx.fillStyle = '#1c120c'; rrect(ctx, tx, 104, bw, 6, 2); ctx.fill();
  ctx.fillStyle = '#6ad0ff'; if (k > 0) { rrect(ctx, tx, 104, Math.max(3, bw * k), 6, 2); ctx.fill(); }
  ink(k >= 1 && need <= have ? 'EXP full' : `EXP ${Math.floor(k * 100)}%  ·  ${have} / ${need}`, tx, 117, '#b8c8d8', 7, 'left', false);
  if (statPoints(pr) > 0) drawStatBadge(statPoints(pr), now);
  else { const W = wornSets(pr), St = Object.keys(W).sort((a, b) => W[b].n - W[a].n)[0]; if (St) ink(`${GEAR_SETS[St].name} ${W[St].n}/6`, X1, 84, '#9fd8ff', 7.5, 'right'); }
  // gear: two rows of three, the slot's name and what you wear beside each
  for (const slot of GEAR_SLOTS) {
    const [x, y] = EQ_POS[slot], g = pr.gear.find(it => it.uid === pr.eq[slot]);
    const up = pr.gear.some(it => it.slot === slot && it !== g && isUpgrade(pr, it));
    drawGearSlot(g, x, y, EQ_S, now, { up, sel: m.tab === 'bag' && m.slotFilter === slot, slot });
    const lx = x + EQ_S + 4, room = CSHEET.gear.dx - EQ_S - 6;
    const sl = String(SLOT_LABEL[slot]), big = typeof TOUCH !== 'undefined' && TOUCH.on;
    // (2026-12-21: on a phone the bigger letters cut a name to "Swift J…": there it is put on two lines under the slot's name)
    ink(csFit(sl.charAt(0) + sl.slice(1).toLowerCase(), room + 4, 7), lx, y + (big ? 8 : 11), '#d8c8a8', 7, 'left');
    if (g && big) {   // (two lines; a word too long for its line is cut with …, so it never runs onto the next slot's icon)
      const L = wrap(g.name, room, 7); let l2 = L.slice(1).join(' ');
      const two = [csFit(L[0] || '', room, 7)].concat(l2 ? [csFit(l2, room, 7)] : []);
      if (L.length > 1 && two[0] !== L[0] && !two[1].endsWith('…')) two[1] = csFit(two[1] + '…', room, 7);
      two.forEach((s, i) => ink(s, lx, y + 18 + i * 11, '#ffffff', 7, 'left', false));
    }
    else ink(g ? csFit(g.name, room, 7) : 'empty', lx, y + 23, g ? '#ffffff' : '#a89a80', 7, 'left', false);
  }
  // main stats: six tiles
  sectionHead('MAIN STATS', CSHEET.tiles.y - 9);
  const T = CSHEET.tiles, PV = csPreview(game, m), R2 = PV && csheetStats(PV.pr).rows;
  if (PV) { const w = textW(PV.label, 7, false) + 10; ctx.fillStyle = '#1c120c'; rrect(ctx, X1 - w, CSHEET.tiles.y - 15, w, 12, 3); ctx.fill(); ink(PV.label, X1 - 5, CSHEET.tiles.y - 9, '#9fe8ff', 7, 'right', false); }
  CSHEET_MAIN.forEach((id, i) => {
    const x = X0 + (i % 3) * (T.w + T.gap), y = T.y + Math.floor(i / 3) * (T.h + T.gap), [name, v, col] = R[id];
    inset3D(x, y, T.w, T.h);
    // (2026-12-21, the user: the bag "gets over lapped by the menu to the right in phone": with a phone's bigger letters the gain
    // (+8.6) was drawn over the name, "Atta+8.6". The name, the gain and the value are measured first: the name goes short (ATK)
    // when they don't fit, and if even that doesn't fit while a gain shows, the gain takes the name's place)
    const d = R2 ? parseFloat(R2[id][1]) - parseFloat(v) : 0, vw = textW(String(v), 9.5);
    const ds = d ? (d > 0 ? '+' : '−') + (Math.abs(d) < 10 && Math.abs(d) % 1 ? Math.abs(d).toFixed(1) : Math.round(Math.abs(d))) + (String(v).endsWith('%') ? '%' : '') : '';
    const dw = ds ? textW(ds, 7.5) + 4 : 0, room = T.w - 10 - vw - dw - 3;
    let nm = name.replace('Max ', ''); if (textW(nm, 7, false) > room) nm = CSHEET_SHORT[id] || nm;
    const cy = y + T.h / 2 + 0.5;
    if (!ds || textW(nm, 7, false) <= room) {
      ink(csFit(nm, T.w - 14 - vw - dw, 7), x + 5, cy, '#d8c8a8', 7, 'left', false);
      ink(String(v), x + T.w - 5, cy, col || '#ffffff', 9.5, 'right');
      if (ds) ink(ds, x + T.w - 9 - vw, cy, d > 0 ? '#8fffa0' : '#ff9a8a', 7.5, 'right');
    } else {   // (no room for name, gain and value: the short name and the value you would have, ▲ green or ▼ red)
      ink(CSHEET_SHORT[id] || nm, x + 5, cy, '#d8c8a8', 7, 'left', false);
      ink((d > 0 ? '▲' : '▼') + String(R2[id][1]), x + T.w - 5, cy, d > 0 ? '#8fffa0' : '#ff9a8a', 9.5, 'right');
    }
  });
  // passives, two columns, and the ALL STATS button
  const pas = Object.entries(S.st.passives).sort((a, b) => b[1] / PASSIVES[b[0]].cap - a[1] / PASSIVES[a[0]].cap);
  sectionHead(`PASSIVES  (${pas.length})`, CSHEET.pas.y);
  const B = CSHEET.btn, bh = csHov(B.x, B.y, B.w, B.h) || m.allStats;
  ctx.fillStyle = bh ? '#5a3e26' : '#2c1d12'; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill();
  ctx.strokeStyle = bh ? '#ffd860' : '#7a6450'; ctx.lineWidth = 0.8; rrect(ctx, B.x + 0.4, B.y + 0.4, B.w - 0.8, B.h - 0.8, 3); ctx.stroke();
  text('ALL STATS (C)', B.x + B.w / 2, B.y + B.h / 2 + 0.4, bh ? '#ffe9a8' : '#e8e2cf', 7);
  // (2026-12-05: with more than ten, eight are shown and the '+N more' line takes the fifth row, inside the page; it used to sit on its edge)
  const shown = pas.slice(0, pas.length > 10 ? 8 : 10);
  shown.forEach(([id, v], i) => {
    const cx = X0 + (i % 2) * 124, y = CSHEET.pas.y + 11 + Math.floor(i / 2) * 10, capped = v >= PASSIVES[id].cap - 0.01;
    ink(csFit(PASSIVES[id].name, 80, 7.5), cx, y, '#9fd8ff', 7.5, 'left', false);
    ink((v < 10 ? v.toFixed(1) : Math.round(v)) + (capped ? ' max' : ''), cx + 118, y, capped ? '#ffb070' : '#ffffff', 7.5, 'right');
  });
  if (pas.length > shown.length) ink(`+${pas.length - shown.length} more in ALL STATS`, X1, CSHEET.pas.y + 51, '#b8ae96', 7, 'right', false);
  if (!pas.length) ink('Put cards in your deck to gain their passives', X0, CSHEET.pas.y + 12, '#b8ae96', 7.5, 'left', false);
  if (m.allStats) drawAllStats(game, m, S, pas, now);
};
// STAT PREVIEW: on the Bag page the gear under the cursor (when it is not what you wear) and on the Stats page the stat you are on
// (one more point) show what would change on the MAIN STATS tiles: green for more, red for less, and a note saying what is shown.
function csPreview(game, m) {
  const pr = game.profile;
  if (m.allStats) return null;
  if (m.tab === 'bag' && m.slotFilter !== 'goods') {
    const list = sortedGear(pr, m.slotFilter), G = BAG_GRID; let it = list[m.cur];
    for (let i = 0; i < G.cols * G.rows; i++) { const g = list[m.scroll * G.cols + i]; if (g && csHov(G.x + (i % G.cols) * G.cs, G.y + Math.floor(i / G.cols) * G.cs, G.cs - 4, G.cs - 4)) { it = g; break; } }   // (the piece you point at, else the selected one)
    if (!it || pr.eq[it.slot] === it.uid) return null;
    return { pr: { ...pr, eq: { ...pr.eq, [it.slot]: it.uid } }, label: `if you wear ${csFit(it.name, 90, 7)}` };
  }
  if (m.tab === 'stats' && typeof ATTRS !== 'undefined' && ATTRS[m.cur]) {
    const A = ATTRS[m.cur]; return { pr: { ...pr, attr: { ...(pr.attr || {}), [A.id]: ((pr.attr || {})[A.id] || 0) + 1 } }, label: `with 1 more ${A.full || A.name}` };
  }
  return null;
}
// ALL STATS: every stat, grouped, over the page; pointing at a row says what it does
function drawAllStats(game, m, S, pas, now) {
  const A = CSHEET.all, R = S.rows;
  ctx.fillStyle = 'rgba(24,16,10,0.97)'; rrect(ctx, A.x, A.y, A.w, A.h, 5); ctx.fill();
  ctx.strokeStyle = '#7a6450'; ctx.lineWidth = 1; rrect(ctx, A.x + 0.5, A.y + 0.5, A.w - 1, A.h - 1, 5); ctx.stroke();
  text('ALL STATS', A.x + A.w / 2, A.y + 11, '#ffd860', 9);
  let hov = null, hiDesc = null; const cw = (A.w - 24) / 2, rowH = 11;
  CSHEET_GROUPS.forEach((col, ci) => {
    let y = A.y + 28; const x = A.x + 10 + ci * (cw + 4);
    for (const [title, ids] of col) {
      text(title, x, y, '#b8ae96', 7, 'left'); y += rowH;
      for (const id of ids) {
        const [name, v, c, desc] = R[id], on = csHov(x - 2, y - 5, cw, rowH);
        if (on) { hov = desc; ctx.fillStyle = 'rgba(143,216,255,0.12)'; ctx.fillRect(x - 2, y - 5, cw, rowH); }
        else if (id === m.allHi) { hiDesc = hiDesc || desc; ctx.fillStyle = 'rgba(255,216,96,0.14)'; ctx.fillRect(x - 2, y - 5, cw, rowH); }
        text(name, x + 4, y + 0.5, '#e8e2cf', 7.5, 'left'); text(String(v), x + cw - 6, y + 0.5, csZero(v) ? '#8a8270' : c || '#ffffff', 7.5, 'right');
        y += rowH;
      }
      y += 4;
    }
  });
  // passives beyond the first ten, under the defense column
  if (pas.length > 10) { const x = A.x + 10 + cw + 4; let y = A.y + 28 + 9 * rowH + 4; text('MORE PASSIVES', x, y, '#b8ae96', 7, 'left'); y += rowH;
    pas.slice(10, Object.keys(wornSets(game.profile)).length ? 14 : 16).forEach(([id, v]) => { text(csFit(PASSIVES[id].name, cw - 40, 7.5), x + 4, y + 0.5, '#9fd8ff', 7.5, 'left'); text(v < 10 ? v.toFixed(1) : Math.round(v), x + cw - 6, y + 0.5, '#ffffff', 7.5, 'right'); y += rowH; }); }
  // gear sets you wear: each with its pieces and the passives it gives (a tick for the ones on)
  const W = wornSets(game.profile), sets = Object.keys(W).sort((a, b) => W[b].n - W[a].n).slice(0, 2);
  if (sets.length) { let y = A.y + A.h - 26 - sets.length * 10; text('GEAR SETS', A.x + 10, y, '#b8ae96', 7, 'left'); y += 10;
    for (const id of sets) { const on = csHov(A.x + 8, y - 5, A.w - 16, 10); if (on) hov = 'Wear more pieces of a set for more of its passives'; text(csFit(setLine(game.profile, id), A.w - 28, 7), A.x + 14, y + 0.5, GEAR_SETS[id].col || '#d8b0ff', 7, 'left'); y += 10; } }
  ctx.fillStyle = '#1a110b'; rrect(ctx, A.x + 6, A.y + A.h - 20, A.w - 12, 14, 3); ctx.fill();
  hov = hov || hiDesc;
  text(hov || 'Point at a stat to see what it does  ·  C or Esc: close', A.x + A.w / 2, A.y + A.h - 13, hov ? '#9fe8ff' : '#c9c1a8', 7.5);
}
{
  const ui = updateInventory;
  updateInventory = (game, m) => {
    const onSheet = m.open == null && !m.picker && !m.circuit && !['layer', 'titles', 'ki'].includes(m.tab);
    if (!onSheet) { m.allStats = false; return ui(game, m); }
    const B = CSHEET.btn;
    if (hit('KeyC') || clicked(B.x, B.y, B.w, B.h)) { consume('KeyC'); mouse.click = false; m.allStats = !m.allStats; m.allHi = null; return; }
    if (!m.allStats && mouse.click) { const T = CSHEET.tiles, X0 = PAGE_R.x + 12;   // a main stat tile opens ALL STATS on that stat
      const i = CSHEET_MAIN.findIndex((id, k) => clicked(X0 + (k % 3) * (T.w + T.gap), T.y + Math.floor(k / 3) * (T.h + T.gap), T.w, T.h));
      if (i >= 0) { mouse.click = false; m.allStats = true; m.allHi = CSHEET_MAIN[i]; return; } }
    if (m.allStats) {
      const A = CSHEET.all;
      if (hit('Escape')) { consume('Escape'); m.allStats = false; m.allHi = null; return; }
      if (mouse.click && mouse.x >= A.x && mouse.x < A.x + A.w && mouse.y >= A.y && mouse.y < A.y + A.h) { mouse.click = false; return; }
    }
    return ui(game, m);
  };
}
// GEAR ON THE SHEET: pointing at a worn piece shows a small card with its name, rank and what it gives (and its set, if any).
{
  const de = drawEquipPage;
  drawEquipPage = function (game, m, now) {
    const r = de(game, m, now), pr = game.profile;
    if (m.allStats || m.tooltip) return r;
    for (const slot of GEAR_SLOTS) {
      const [x, y] = EQ_POS[slot]; if (!csHov(x, y, EQ_S, EQ_S)) continue;
      const g = pr.gear.find(it => it.uid === pr.eq[slot]); if (!g) break;
      m.tooltip = () => {
        const L = [[g.name, '#ffffff', 8.5], [`${SLOT_LABEL[slot]} · RANK ${RANKS[g.tier]}`, rankColor(g.tier, now), 7], ...gearLines(g).map(t => [t, '#9fd8ff', 7.5])];
        if (g.set) L.push([setLine(pr, g.set), '#d8b0ff', 7]);
        const w = Math.min(230, Math.max(...L.map(l => textW(l[0], l[2], false))) + 14), h = L.length * 11 + 6;
        const bx = Math.max(PAGE_R.x + 4, Math.min(x, PAGE_R.x + PAGE_R.w - 4 - w)), by = y + EQ_S + 4;
        ctx.fillStyle = 'rgba(10,8,18,0.95)'; rrect(ctx, bx, by, w, h, 4); ctx.fill(); ctx.strokeStyle = '#8a94a8'; ctx.lineWidth = 0.8; rrect(ctx, bx + 0.4, by + 0.4, w - 0.8, h - 0.8, 4); ctx.stroke();
        L.forEach(([t, c, sz], i) => text(csFit(t, w - 12, sz), bx + 7, by + 9 + i * 11, c, sz, 'left'));
      };
      break;
    }
    return r;
  };
}
// BAG SORT (O on the Bag page, pr.bagSort): by slot (as before), by rank (best first) or newest first.
const BAG_SORTS = ['slot', 'rank', 'newest'];
{
  const sg = sortedGear;
  sortedGear = (pr, slot) => {
    const L = sg(pr, slot), k = (pr && pr.bagSort) || 0; if (!k) return L;
    if (k === 1) return L.slice().sort((a, b) => b.tier - a.tier || gearScore(b) - gearScore(a));
    const at = new Map(pr.gear.map((g, i) => [g, i])); return L.slice().sort((a, b) => at.get(b) - at.get(a));
  };
}
// SELL WEAKER (V twice on the Bag page): sells every piece you do not wear that scores lower than what you wear in its slot,
// leaving out set pieces, socketed gear and weapons for other classes. The first V says how many and for how much.
function weakerGear(pr) {
  return pr.gear.filter(g => {
    if (GEAR_SLOTS.some(s => pr.eq[s] === g.uid) || g.set || g.sock || (g.slot === 'weapon' && g.cls !== pr.cls)) return false;
    const w = pr.gear.find(x => x.uid === pr.eq[g.slot]); return !!w && gearScore(g) < gearScore(w);
  });
}
{
  const ub = updateBagTab;
  updateBagTab = (game, m) => {
    const pr = game.profile;
    if (m.slotFilter !== 'goods') {
      if (hit('KeyO')) { consume('KeyO'); pr.bagSort = ((pr.bagSort || 0) + 1) % BAG_SORTS.length; m.cur = 0; m.scroll = 0; game.save(); game.toast(`Bag sorted by ${BAG_SORTS[pr.bagSort]}`, '#c9c1a8'); return; }
      if (hit('KeyV')) {
        consume('KeyV'); const W = weakerGear(pr), gold = W.reduce((a, g) => a + sellGear(g), 0);
        if (!W.length) { m.confirm = null; game.toast('No weaker gear to sell', '#c9c1a8'); return; }
        if (m.confirm !== 'weaker') { m.confirm = 'weaker'; game.toast(`Sell ${W.length} weaker piece${W.length > 1 ? 's' : ''} for ${gold} G? Press V again`, '#ffd27a'); return; }
        const out = new Set(W); pr.gear = pr.gear.filter(g => !out.has(g)); pr.gold = (pr.gold || 0) + gold;
        m.confirm = null; m.cur = 0; m.scroll = 0; game.save(); game.toast(`Sold ${W.length} weaker piece${W.length > 1 ? 's' : ''} for ${gold} G`, '#ffd23f'); return;
      }
      if (m.confirm === 'weaker' && (hit('KeyX', 'Delete', 'Escape') || mouse.click)) m.confirm = null;
    }
    return ub(game, m);
  };
}

;
// ==== js/invextras.js ====
'use strict';
// NEW ITEMS: gear and cards you have not looked at yet carry a small gold dot in the Bag and the Card Collection, and the BAG and
// CARDS tabs get a dot while any wait there. pr.invKnown lists the uids you have seen (started from everything you own the first
// time, so an old hero starts with no dots). An item counts as seen once you point at it or select it, and leaving the tab marks
// everything on that tab as seen.
// CARD SORT (O on the Card Collection page, pr.cardSort): by rank (as before), by element, or newest first. Fusion cards stay first.
const INV_NEW = { col: '#ffd23f' };
let invKnownCache = { arr: null, n: -1, set: null };
function invKnown(pr) {
  if (!pr.invKnown) pr.invKnown = [...pr.gear.map(g => g.uid), ...pr.cards.map(c => c.uid)];
  if (invKnownCache.arr !== pr.invKnown || invKnownCache.n !== pr.invKnown.length) invKnownCache = { arr: pr.invKnown, n: pr.invKnown.length, set: new Set(pr.invKnown) };
  return invKnownCache.set;
}
const invIsNew = (pr, uid) => !invKnown(pr).has(uid);
function invSee(pr, uids) { const K = invKnown(pr); for (const u of uids) if (u && !K.has(u)) { pr.invKnown.push(u); K.add(u); } invKnownCache.n = pr.invKnown.length; }
const invNewGear = pr => pr.gear.filter(g => invIsNew(pr, g.uid)).length;
const invNewCards = pr => pr.cards.filter(c => invIsNew(pr, c.uid)).length;
function invDot(x, y) {
  ctx.fillStyle = 'rgba(10,8,18,0.9)'; ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = INV_NEW.col; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
}
{
  const ui = updateInventory;
  updateInventory = (game, m) => {
    const pr = game.profile, before = m.tab;
    if (pr) {
      if (!m.invPruned) { m.invPruned = true; const own = new Set([...pr.gear.map(g => g.uid), ...pr.cards.map(c => c.uid)]); pr.invKnown = (pr.invKnown || [...own]).filter(u => own.has(u)); }
      if (m.tab === 'bag' && m.slotFilter !== 'goods') {
        const list = sortedGear(pr, m.slotFilter), G = BAG_GRID, seen = [list[m.cur] && list[m.cur].uid];
        for (let i = 0; i < G.cols * G.rows; i++) { const g = list[m.scroll * G.cols + i]; if (g && hovered(G.x + (i % G.cols) * G.cs, G.y + Math.floor(i / G.cols) * G.cs, G.cs - 4, G.cs - 4)) seen.push(g.uid); }
        invSee(pr, seen);
      }
      if (m.tab === 'cards') {
        const st = cardStacks(pr), G = CARD_GRID, seen = [];
        if (st[m.cur]) seen.push(...st[m.cur].cards.map(c => c.uid));
        for (let i = 0; i < G.cols * G.rows; i++) { const s = st[m.scroll * G.cols + i]; if (s && hovered(G.x + (i % G.cols) * G.cw, G.y + Math.floor(i / G.cols) * G.ch, G.cw - 8, G.ch - 14)) seen.push(...s.cards.map(c => c.uid)); }
        invSee(pr, seen);
        if (hit('KeyO')) { consume('KeyO'); pr.cardSort = ((pr.cardSort || 0) + 1) % CARD_SORTS.length; m.cur = 0; m.scroll = 0; game.save(); game.toast(`Cards sorted by ${CARD_SORTS[pr.cardSort]}`, '#c9c1a8'); return; }
      }
    }
    const r = ui(game, m);
    if (pr && game.menu === m && m.tab !== before) {
      if (before === 'bag') invSee(pr, pr.gear.map(g => g.uid));
      if (before === 'cards') invSee(pr, pr.cards.map(c => c.uid));
    }
    return r;
  };
  const db = drawBagPage;
  drawBagPage = (game, m, now) => {
    const r = db(game, m, now), pr = game.profile; if (!pr || m.slotFilter === 'goods') return r;
    const list = sortedGear(pr, m.slotFilter), G = BAG_GRID;
    for (let i = 0; i < G.cols * G.rows; i++) { const g = list[m.scroll * G.cols + i]; if (g && invIsNew(pr, g.uid)) invDot(G.x + (i % G.cols) * G.cs + 4, G.y + Math.floor(i / G.cols) * G.cs + 4); }
    return r;
  };
  const dc = drawCardsPage;
  drawCardsPage = (game, m, now) => {
    const r = dc(game, m, now), pr = game.profile; if (!pr) return r;
    const st = cardStacks(pr), G = CARD_GRID;
    for (let i = 0; i < G.cols * G.rows; i++) { const s = st[m.scroll * G.cols + i]; if (s && s.cards.some(c => invIsNew(pr, c.uid))) invDot(G.x + (i % G.cols) * G.cw + 3, G.y + Math.floor(i / G.cols) * G.ch + 3); }
    return r;
  };
  const di = drawInventory;
  drawInventory = (game, m, now) => {
    const r = di(game, m, now), pr = game.profile; if (!pr || m.tooltip) return r;
    for (const [id, n] of [['bag', invNewGear(pr)], ['cards', invNewCards(pr)]]) {
      if (!n || m.tab === id) continue; const t = INV_TABS.find(x => x.id === id); if (t) invDot(t.x + INV_TAB.w - 6, BOOK.y - 12);
    }
    return r;
  };
}
const CARD_SORTS = ['rank', 'element', 'newest'];
{
  const sc = sortedCards;
  sortedCards = pr => {
    const k = (pr && pr.cardSort) || 0; if (!k) return sc(pr);
    const at = new Map(pr.cards.map((c, i) => [c, i])), fz = (a, b) => (b.fusion ? 1 : 0) - (a.fusion ? 1 : 0);
    return pr.cards.slice().sort(k === 1 ? (a, b) => fz(a, b) || String(cardElement(a)).localeCompare(cardElement(b)) || b.tier - a.tier : (a, b) => fz(a, b) || at.get(b) - at.get(a));
  };
}
// GEAR LOCKS (L on the Bag page, pr.gearLock): a locked piece shows a small gold padlock and cannot be sold, by X or by
// "sell weaker" (V). L again unlocks it.
function gearLockToggle(game, it) {
  const pr = game.profile, all = [...pr.gear, ...((pr.storage && pr.storage.gear) || [])], L = pr.gearLock = (pr.gearLock || []).filter(u => all.some(g => g.uid === u)), i = L.indexOf(it.uid);
  if (i >= 0) L.splice(i, 1); else L.push(it.uid);
  game.save(); game.toast(i >= 0 ? `${it.name} unlocked` : `${it.name} locked: it can't be sold and stays first in your bag`, i >= 0 ? '#c9c1a8' : '#ffd860');
}
const gearLocked = (pr, g) => !!g && (pr.gearLock || []).includes(g.uid);
{
  const ub = updateBagTab;
  updateBagTab = (game, m) => {
    const pr = game.profile;
    if (m.slotFilter !== 'goods') {
      const it = sortedGear(pr, m.slotFilter)[m.cur];
      if (it && hit('KeyL')) {
        consume('KeyL'); gearLockToggle(game, it); m.confirm = null; return;
      }
      if (it && gearLocked(pr, it) && hit('KeyX', 'Delete')) { consume('KeyX'); consume('Delete'); m.confirm = null; game.toast(`${it.name} is locked · L: unlock`, '#ffd27a'); return; }
    }
    return ub(game, m);
  };
  if (typeof weakerGear === 'function') { const wg = weakerGear; weakerGear = pr => wg(pr).filter(g => !gearLocked(pr, g)); }
  const db = drawBagPage;
  drawBagPage = (game, m, now) => {
    const r = db(game, m, now), pr = game.profile; if (!pr || m.slotFilter === 'goods' || !(pr.gearLock || []).length) return r;
    const list = sortedGear(pr, m.slotFilter), G = BAG_GRID;
    for (let i = 0; i < G.cols * G.rows; i++) { const g = list[m.scroll * G.cols + i]; if (gearLocked(pr, g)) drawLockMark(G.x + (i % G.cols) * G.cs + G.cs - 15, G.y + Math.floor(i / G.cols) * G.cs + G.cs - 16); }
    return r;
  };
}
// CARD COLLECTION: pointing at a card shows a small info card (name, rank, its spell, first passive and where it is used), and
// L locks it (the same lock as the Spell Deck page, deckplus.js pr.deckLock: N / Shift+N keep it). A locked card can't be sold
// or discarded, from the grid (X) or from its details (the copy that would go is checked, so a spare copy still can).
const cardLocked = (pr, c) => !!c && (pr.deckLock || []).includes(c.uid);
function cardInfoTip(pr, st, x, y) {
  const c = st.c, sp = c.fusion ? null : cardSpell(c), pv = cardPassives(c)[0], si = pr.spells.indexOf(c.uid);
  const where = c.fusion ? (pr.fusion === c.uid ? 'Your fusion card' : 'Fusion card') : si >= 0 ? `On spell ${'QER'[si]}` : st.cards.some(x => pr.deck.includes(x.uid)) ? 'In your deck' : 'Not in your deck';
  const L = [[`${cardName(c)}${st.n > 1 ? `  ×${st.n}` : ''}`, '#ffffff', 8.5], [`${rankLabel(c)} · ${ELEMENTS[cardElement(c)].name}`, rankColor(c.tier, performance.now()), 7]];
  if (sp) L.push([`${sp.name}: ${sp.stat || `${sp.power} pow`} · ${sp.mp} MP · ${(sp.cd / 1000).toFixed(1)}s`, '#9fd8ff', 7.5]);
  else if (c.fusion) L.push([`Fusion · ${c.fusion.length} monsters · power ${fusionPower(c)}`, '#ffb84a', 7.5]);
  if (pv) L.push([`${passiveName(pv)}: ${PASSIVES[pv.id].fmt(passiveValue(pv.id, pv.tier))}`, '#c8f0c0', 7.5]);
  L.push([where + (cardLocked(pr, c) ? ' · locked' : ''), '#d8c8a8', 7]);
  const w = Math.min(240, Math.max(...L.map(l => textW(l[0], l[2], false))) + 14), h = L.length * 11 + 6;
  const bx = Math.max(4, Math.min(x + 10, VW - w - 4)), by = Math.max(4, Math.min(y + 12, VH - h - 4));
  ctx.fillStyle = 'rgba(10,8,18,0.95)'; rrect(ctx, bx, by, w, h, 4); ctx.fill(); ctx.strokeStyle = '#8a94a8'; ctx.lineWidth = 0.8; rrect(ctx, bx + 0.4, by + 0.4, w - 0.8, h - 0.8, 4); ctx.stroke();
  L.forEach(([t, col, sz], i) => text(csFit(t, w - 12, sz), bx + 7, by + 9 + i * 11, col, sz, 'left'));
}
{
  const ui = updateInventory;
  updateInventory = (game, m) => {
    const pr = game.profile;
    if (pr && m.tab === 'cards' && !m.picker && m.fillSlot == null) {
      const stacks = cardStacks(pr), st = stacks[m.open != null ? m.open : m.cur];
      if (st && m.open == null && hit('KeyL')) { consume('KeyL'); deckLockToggle(game, st.c.uid); m.confirm = null; return; }
      if (st && hit('KeyX', 'Delete')) { const t = spareOf(pr, st) || st.c; if (cardLocked(pr, t)) { consume('KeyX'); consume('Delete'); m.confirm = null; game.toast(`${cardName(t)} is locked · L: unlock`, '#ffd27a'); return; } }
    }
    return ui(game, m);
  };
  const dc = drawCardsPage;
  drawCardsPage = (game, m, now) => {
    const r = dc(game, m, now), pr = game.profile; if (!pr) return r;
    const st = cardStacks(pr), G = CARD_GRID;
    for (let i = 0; i < G.cols * G.rows; i++) {
      const s = st[m.scroll * G.cols + i]; if (!s) continue; const x = G.x + (i % G.cols) * G.cw, y = G.y + Math.floor(i / G.cols) * G.ch;
      if (s.cards.some(c => cardLocked(pr, c))) drawLockMark(x + 1, y + 10);
      if (m.open == null && !m.tooltip && hovered(x, y, G.cw - 8, G.ch - 14)) m.tooltip = () => cardInfoTip(pr, s, mouse.x, mouse.y);
    }
    return r;
  };
}
// CARD FILTER (F on the Card Collection page, m.cardEl): shows only one element's cards, cycling through the elements you own and
// back to all. The page title names it. Only the Cards page is filtered (cardStacks checks the open menu), so its popup indexes,
// new-card dots and the deck page all stay in step.
{
  const cs = cardStacks;
  cardStacks = pr => {
    const L = cs(pr), M = window.GAME && GAME.menu;
    return M && M.type === 'inv' && M.tab === 'cards' && M.cardEl && GAME.profile === pr ? L.filter(s => cardElement(s.c) === M.cardEl) : L;
  };
  const ui = updateInventory;
  updateInventory = (game, m) => {
    const pr = game.profile;
    if (pr && m.tab === 'cards' && m.open == null && !m.picker && hit('KeyF')) {
      consume('KeyF'); const els = [null, ...[...new Set(pr.cards.filter(c => !c.fusion).map(c => cardElement(c)))].sort()], i = els.indexOf(m.cardEl || null);
      m.cardEl = els[(i + 1) % els.length]; m.cur = 0; m.scroll = 0; m.confirm = null;
      game.toast(m.cardEl ? `Showing ${ELEMENTS[m.cardEl].name} cards · F: next` : 'Showing all cards', '#c9c1a8'); return;
    }
    return ui(game, m);
  };
}
// BAG BORDER (the user's pick, 2026-11-07): on the Bag pages the book is warm brown with gold, like Storage and the shops, instead
// of steel. Every other tab keeps steel.
const BAG_LOOK = { fill: '#1e150e', page: '#2a1d13', line: '#c9a24a', soft: 'rgba(201,162,74,0.35)' };
// (redrawn calmer on 2026-11-07, "not too much going on": one thin gold line round the book, flat pages, a hairline between them)
{
  const dbc = drawBookChrome;
  drawBookChrome = (m, now) => {
    const r = dbc(m, now); if (m.tab !== 'bag') return r;
    const B = BOOK;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 10 * RES; ctx.shadowOffsetY = 3 * RES;
    ctx.fillStyle = BAG_LOOK.fill; ctx.fillRect(B.x, B.y, B.w, B.h); ctx.restore();
    ctx.strokeStyle = BAG_LOOK.line; ctx.lineWidth = 1.4; ctx.strokeRect(B.x + 1.5, B.y + 1.5, B.w - 3, B.h - 3);
    for (const P of [PAGE_L, PAGE_R]) { ctx.fillStyle = BAG_LOOK.page; ctx.fillRect(P.x, P.y, P.w, P.h); }
    ctx.strokeStyle = BAG_LOOK.soft; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(320, PAGE_L.y + 10); ctx.lineTo(320, PAGE_L.y + PAGE_L.h - 10); ctx.stroke();
    return r;
  };
}

;
// ==== js/layers.js ====
'use strict';
// LAYER MASTERY: every Layer element (Divine, Storm, Inferno, Tidal, Terra, Verdant) has its own EXP. Only kills earn
// it: every monster that falls while you are transcended in that layer gives 3 + 2 per rank (bosses ×3). The EXP is
// spent on that layer's skills on the inventory's LAYER page.
// A fresh layer gives its +40% boost (attack, defence, move speed, MP regen) and LAYERING (pick cards on the HUD, V
// again fuses them into one skill); everything else is unlocked:
//   POWER            +10% more boost per level (up to +90%)
//   AWAKENING BURST  the blast and pillars when you transcend (stronger with each level)
//   ELEMENT STRIKE   the element's own attack while transcended (Light Storm, Storm Lash, …), faster with each level
//   ASCENDED BLOWS   faster, longer melee blows that land like meteors (shockwave + echo)
//   ENDURANCE        lasts longer (15 s, +3 s per level)
//   RECOVERY         shorter cooldown and exhaustion
// Saved on the profile as pr.layerM = { [element]: { xp (to spend), total (ever earned), sk: { key: level } } }.
// Opponents without a profile of their own (arena CPU) fight with every skill maxed.

const LAYER_SKILLS = {
  power:   { name: 'Power',           max: 5, cost: [40, 80, 140, 220, 320], desc: l => `+${40 + l * 10}% attack, defence, speed, MP regen` },
  burst:   { name: 'Awakening Burst', max: 3, cost: [50, 120, 220],          desc: l => l ? `a blast as you transcend · ${100 + (l - 1) * 25}% power` : 'a blast as you transcend' },
  strike:  { name: 'Element Strike',  max: 3, cost: [60, 140, 240],          desc: (l, el) => `${LAYER_STRIKE[el]} every ${[3.5, 3.5, 3.0, 2.5][l]} s` },
  ascend:  { name: 'Ascended Blows',  max: 1, cost: [120],                   desc: () => 'faster, longer blows that land like meteors' },
  endure:  { name: 'Endurance',       max: 3, cost: [60, 120, 200],          desc: l => `lasts ${15 + l * 3} s` },
  wideParry: { name: 'Wide Parry',    max: 3, cost: [50, 110, 190],          desc: l => `perfect parry window ${GUARD.perfect + 60 * l} ms` },
  iron:    { name: 'Iron Bubble',     max: 3, cost: [60, 130, 210],          desc: l => `shield stamina ${100 + 25 * l}${l ? `, refills ${20 * l}% faster` : ''}` },
  sburst:  { name: 'Shield Burst',    max: 3, cost: [80, 160, 260],          desc: l => `let go of a full shield: a ${l ? [0, 100, 140, 180][l] + '% ' : ''}blast round you` },
  recover: { name: 'Recovery',        max: 3, cost: [80, 160, 260],          desc: l => `cooldown ${Math.round(30 * (1 - 0.1 * l))} s · exhausted ${+(LAYER.exhaustDur / 1000 * (1 - 0.25 * l)).toFixed(2)} s` },
  // ONE MAN ARMY (onemanarmy.js, 2026-12-07): 300 XP a level (2026-12-08, the user: "cut the upgrade needed for one man army from 1000
  // to 300"; it was 1000), a 10% chance at level 0, +5% a level, 75% at level 13
  // (2026-12-08, rebuilt: a circuit field on the ground, the fusion card's cards circling its rim, lances from all round it into every
  // foe inside; at 13 the field is bigger and fires twice the lances: onemanarmy.js)
  army:    { name: 'One Man Army',    max: 13, cost: Array(13).fill(300),     desc: l => l >= 13 ? '100% · grand field, 2× beams' : `${Math.round(10 + 90 * l / 13)}% chance: a domed field of beams` },
};
const LAYER_SK_KEYS = Object.keys(LAYER_SKILLS);
const LAYER_UNLOCK = ['burst', 'strike', 'ascend', 'sburst'];   // these do nothing at level 0
const LAYER_STRIKE = { holy: 'Light Storm', lightning: 'Storm Lash', fire: 'Inferno Shot', water: 'Tidal Crash', earth: 'Stone Spike', grass: 'Vine Snare' };
const STRIKE_MS = [0, 3500, 3000, 2500];   // (3.5 s at level 1, quicker with each level)

function layerMastery(store, el) {
  const M = store[el] || (store[el] = { xp: 0, total: 0, sk: {} });
  if (M.sk.layered) { M.xp += 150; delete M.sk.layered; }   // layering is part of every layer now: its old unlock is refunded
  for (const k of LAYER_SK_KEYS) M.sk[k] = M.sk[k] || 0;
  return M;
}
// a skill's level for an actor's current layer (the CPU, with no mastery of its own, has everything)
function lsk(a, key) {
  if (!a.layerM) return LAYER_SKILLS[key].max;
  return layerMastery(a.layerM, layerNow(a)).sk[key];
}
// the layer that counts: the one it is transcended in, else the one picked on the LAYER page
const layerNow = a => a.transcend > 0 && a.layerEl ? a.layerEl : layerElementOf(a);
const layerBoost = a => 1.4 + 0.1 * lsk(a, 'power');
const layerDur = a => 15000 + 3000 * lsk(a, 'endure');
const layerCdOf = a => LAYER.cd * (1 - 0.1 * lsk(a, 'recover'));
const layerExhaust = a => LAYER.exhaustDur * (1 - 0.25 * lsk(a, 'recover'));
// EXCESS TO THE LEVEL CARDS (2026-12-07, the user: "Any excess layer stat can be give to level cards"): once every skill of a layer
// is maxed its XP has nothing left to buy, so what it earns (and anything left over) feeds the level cards in your deck and spell
// slots instead, as kills (hollowsoul.js hsoulGain): LAYER_FEED.per XP = 1 kill. Only your own hero's mastery (a co-op guest's
// layer stays theirs).
const LAYER_FEED = { per: 10 };
const layerAllMax = M => LAYER_SK_KEYS.every(k => M.sk[k] >= LAYER_SKILLS[k].max);
function gainLayerXp(a, n) {
  if (!a.layerM || !(n > 0)) return;
  const M = layerMastery(a.layerM, layerNow(a)); M.xp += n; M.total += n; a.lxpRun = (a.lxpRun || 0) + n;
  const G = window.GAME;
  if (G && G.profile && a.layerM === G.profile.layerM && typeof hsoulGain === 'function' && layerAllMax(M)) {
    const k = Math.floor(M.xp / LAYER_FEED.per); if (k < 1) return;
    M.xp -= k * LAYER_FEED.per; a.lxpCards = (a.lxpCards || 0) + k; hsoulGain(G, G.world, k);
  }
}
// the transcendence ended: tell the player what it earned
function layerRunDone(a) {
  if (!a.layerM || !a.lxpRun || !window.GAME) return;
  const M = layerMastery(a.layerM, a.layerEl), L = LAYER_ELS[a.layerEl];
  if (a.lxpCards) GAME.toast(`${L.name} Layer maxed: +${Math.round(a.lxpRun)} XP fed your level cards (+${a.lxpCards} kills)`, L.mote);
  else GAME.toast(`${L.name} Layer +${Math.round(a.lxpRun)} XP (${Math.floor(M.xp)} to spend) — Tab ▸ LAYER to upgrade`, L.mote);
  a.lxpRun = 0; a.lxpCards = 0; GAME.save();
}
function upgradeLayerSkill(game, el, key) {
  const M = layerMastery(game.profile.layerM = game.profile.layerM || {}, el), S = LAYER_SKILLS[key], l = M.sk[key];
  if (l >= S.max) { game.toast(`${S.name} is already maxed`, '#c9c1a8'); return; }
  const c = S.cost[l];
  if (M.xp < c) { game.toast(`${S.name} needs ${c} ${LAYER_ELS[el].name} XP — you have ${Math.floor(M.xp)}. Use this layer more!`, '#ff8a8a'); return; }
  M.xp -= c; M.sk[key]++;
  game.toast(`${LAYER_ELS[el].name} · ${S.name} ${l ? 'Lv ' + M.sk[key] : 'UNLOCKED'} — ${S.desc(M.sk[key], el)}`, LAYER_ELS[el].mote);
  game.save(); if (typeof game.refreshPlayer === 'function') game.refreshPlayer();
}

// ---- the right-hand page of LAYER: the highlighted element's mastery
const LSK_ROW = i => ({ x: PAGE_R.x + 12, y: 96 + i * 22, w: PAGE_R.w - 24, h: 20 });   // (ten skills: the shield's three and One Man Army too)
const LSK_BTN = i => { const R = LSK_ROW(i); return { x: R.x + R.w - 58, y: R.y + 3, w: 52, h: 14 }; };
function updateLayerSkills(game, m) {
  const el = LAYER_CHOICES[m.cur], k = navInput();
  if (!el) { m.col = 0; return false; }
  if (m.col === 1) {
    if (k.u) m.sk = (m.sk + LAYER_SK_KEYS.length - 1) % LAYER_SK_KEYS.length;
    if (k.d) m.sk = (m.sk + 1) % LAYER_SK_KEYS.length;
    if (k.ok) upgradeLayerSkill(game, el, LAYER_SK_KEYS[m.sk]);
    if (k.l || k.back) m.col = 0;
  }
  LAYER_SK_KEYS.forEach((key, i) => {
    const B = LSK_BTN(i), R = LSK_ROW(i);
    if (clicked(B.x, B.y, B.w, B.h)) { m.col = 1; m.sk = i; upgradeLayerSkill(game, el, key); }
    else if (clicked(R.x, R.y, R.w, R.h)) { m.col = 1; m.sk = i; }
  });
  return m.col === 1;
}
function drawLayerSkillsPage(game, m, now) {
  const P = PAGE_R, el = LAYER_CHOICES[m.cur], L = LAYER_ELS[el], M = layerMastery(game.profile.layerM = game.profile.layerM || {}, el);
  goldTitle(`${L.name.toUpperCase()} MASTERY`, P.x + P.w / 2, 66, 12, now);
  // (2026-11-30, the user: "Divine mastery hard to see earned points": the points were dim 8 px green and a 6.6 px tan line on the dark
  // page. Now a dark plate under the title: the XP to spend big and bright, in the layer's own colour when there is any, and what was
  // earned in all beside it, both at least 7.5 px)
  { const y0 = 76, h = 17, xp = Math.floor(M.xp), mx = layerAllMax(M), any = xp > 0 || mx;
    ctx.fillStyle = 'rgba(8,6,14,0.78)'; rrect(ctx, P.x + 10, y0, P.w - 20, h, 6); ctx.fill();
    ctx.strokeStyle = any ? '#ffd860' : 'rgba(255,214,120,0.45)'; ctx.lineWidth = 0.8; rrect(ctx, P.x + 10.5, y0 + 0.5, P.w - 21, h - 1, 6); ctx.stroke();
    if (mx) {   // (every skill maxed: its XP feeds the level cards, gainLayerXp)
      text('ALL MAXED', P.x + 18, y0 + h / 2 + 0.5, '#ffe46a', 7.5, 'left');
      text(`XP feeds your level cards · ${LAYER_FEED.per} XP = 1 kill`, P.x + P.w - 18, y0 + h / 2 + 0.5, '#bfe6ff', 7.5, 'right');
    } else {
      text('XP TO SPEND', P.x + 18, y0 + h / 2 + 0.5, '#e8e2cf', 7.5, 'left');
      text(xp.toLocaleString(), P.x + 18 + textW('XP TO SPEND', 7.5) + 6, y0 + h / 2 + 0.5, any ? '#ffe46a' : '#c9c1a8', 10.5, 'left');
      text(`earned ${Math.floor(M.total).toLocaleString()} in all`, P.x + P.w - 18, y0 + h / 2 + 0.5, '#bfe6ff', 7.5, 'right');
    } }
  LAYER_SK_KEYS.forEach((key, i) => {
    const S = LAYER_SKILLS[key], l = M.sk[key], R = LSK_ROW(i), B = LSK_BTN(i), max = l >= S.max, cost = S.cost[l], can = !max && M.xp >= cost;
    const locked = LAYER_UNLOCK.includes(key) && !l, sel = m.col === 1 && m.sk === i;
    ctx.fillStyle = sel ? 'rgba(120,140,180,0.28)' : locked ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.05)'; rrect(ctx, R.x, R.y, R.w, R.h, 5); ctx.fill();
    if (sel) { ctx.strokeStyle = '#ffd860'; ctx.lineWidth = 1; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 5); ctx.stroke(); }
    ink(`${locked ? '🔒 ' : ''}${S.name}`, R.x + 8, R.y + 7, locked ? '#7a6a5a' : id2col(el), 8);
    for (let p = 0; p < S.max; p++) { ctx.fillStyle = p < l ? L.body : 'rgba(80,60,40,0.3)'; ctx.fillRect(R.x + 8 + textW(`${locked ? '🔒 ' : ''}${S.name}`, 8) + 6 + p * 6, R.y + 4, 4, 5); }
    // one short line: what it does now — or, on the chosen row, what the next level gives
    const line = locked ? S.desc(1, el) : sel && !max ? `next: ${S.desc(l + 1, el)}` : S.desc(l, el);
    ink(line, R.x + 8, R.y + 16, sel && !max && !locked ? '#2a6a2a' : INK_SOFT, 7, 'left', false);
    ctx.fillStyle = max ? 'rgba(200,160,40,0.5)' : can ? '#3a8a3a' : 'rgba(110,90,70,0.45)'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill();
    text(max ? 'MAX' : `${locked ? 'UNLOCK' : 'UP'} ${cost}`, B.x + B.w / 2, B.y + B.h / 2 + 0.4, max ? '#fff6d0' : can ? '#ffffff' : '#e8dcc8', 7);
  });
  ink('Earn its XP by killing monsters while transcended in this layer.', P.x + P.w / 2, 320, INK_SOFT, 7, 'center', false);
}
const id2col = el => el === 'holy' ? '#8a5a00' : LAYER_ELS[el].halo;

;
// ==== js/guard.js ====
'use strict';
// GUARD STAMINA AND THE SHIELD SKILLS (combat.js block, world.js drawGuard).
//   STAMINA   the bubble can't be held forever: holding it drains a meter, a soaked blow costs more and a deflected spell more
//             again, while a perfect parry gives some back. At zero the guard BREAKS: you reel for a moment and can't raise it
//             again until the meter is back to 40%. It refills once you have lowered it for a moment. A thin bar under the hero
//             shows it whenever it isn't full.
//   SKILLS    three Layer skills (layers.js LAYER_SKILLS, bought per element with that Layer's XP on the LAYER page):
//             WIDE PARRY    a longer perfect-parry window
//             IRON BUBBLE   more stamina, refilling faster
//             SHIELD BURST  let go of a fully grown bubble and it bursts outward: a blast round you in your Layer's element
const GUARDX = { st: 100, per: 25, hold: 10, melee: 12, spell: 16, parry: 10, regen: 35, regenPer: 0.2, delay: 600, stun: 900, back: 0.4, parryMs: 60,
  burst: { hold: 600, cd: 4000, cost: 20, r: 52, mul: [0, 1, 1.4, 1.8], push: 130 } };
const guardMax = a => GUARDX.st + GUARDX.per * lsk(a, 'iron');
const guardPerfect = a => GUARD.perfect + GUARDX.parryMs * lsk(a, 'wideParry');
// every frame for a hero (combat.js updateActor)
function guardTick(world, a, dt) {
  const max = guardMax(a); if (a.gst == null) a.gst = max;
  if (a.burstCd > 0) a.burstCd -= dt;
  if (a.bashCd > 0) a.bashCd -= dt;
  if (a.counterT > 0) a.counterT -= dt;
  if (a.state === 'block') { a.gRest = 0; guardSpend(world, a, GUARDX.hold * dt / 1000); }
  else if ((a.gRest = (a.gRest || 0) + dt) > GUARDX.delay) a.gst = Math.min(max, a.gst + GUARDX.regen * (1 + GUARDX.regenPer * lsk(a, 'iron')) * dt / 1000);
  if (a.gBroken && a.gst >= max * GUARDX.back) a.gBroken = false;
  a.gstPct = Math.round(100 * a.gst / max);   // (what a co-op friend's screen draws: net.js)
}
// a cost to the guard (a negative one gives back); at zero it breaks
function guardSpend(world, a, n) {
  a.gst = Math.min(guardMax(a), (a.gst == null ? guardMax(a) : a.gst) - n);
  if (a.gst > 0 || a.state !== 'block') return;
  a.gst = 0; a.gBroken = true; a.state = 'hurt'; a.stun = GUARDX.stun; setAnim(a, 'hurt');
  floatText(world, a.x, a.y - 46, 'GUARD BREAK', '#ff9a6a', 10); guardSound('guardBreak'); guardTip(world, a, 'gbreak');
  world.rings.push({ x: a.x, y: a.y - 13, r: 24, t: 0, col: '#ff9a6a' }); world.shake = Math.max(world.shake || 0, 2);
}
// the guard was lowered (combat.js block): a full bubble with SHIELD BURST learnt bursts outward
function guardRelease(world, a) {
  const l = lsk(a, 'sburst'), B = GUARDX.burst; if (!l || a.blockT < B.hold || a.burstCd > 0 || a.gst < B.cost) return;
  a.gst -= B.cost; a.burstCd = B.cd;
  const el = a.layerEl || layerElementOf(a), L = LAYER_ELS[el] || LAYER_ELS.holy;
  strike(world, a, a.x, a.y, B.r, 0, { base: a.atk * B.mul[l], el: L.dmg, spell: true, pop: 100, push: B.push });
  world.rings.push({ x: a.x, y: a.y - 13, r: B.r, t: 0, col: L.bloom }, { x: a.x, y: a.y - 13, r: B.r * 0.6, t: -80, col: '#ffffff' });
  for (let i = 0; i < 16; i++) { const an = i / 16 * Math.PI * 2; world.particles.push({ x: a.x, y: a.y - 13, vx: Math.cos(an) * 160, vy: Math.sin(an) * 110, t: 0, life: 420, col: i % 2 ? L.bloom : L.inner, size: 2, streak: true, drag: 0.9 }); }
  floatText(world, a.x, a.y - 48, 'SHIELD BURST', L.mote, 9); guardSound('burst'); world.shake = Math.max(world.shake || 0, 3);
}
// a guard sound (sfx.js), and a first-time tip (tips.js) when it happens to you
const guardSound = k => { if (typeof SFX !== 'undefined' && SFX[k]) SFX[k](); };
function guardTip(world, a, id) { if (window.GAME && GAME.world === world && a === world.player && typeof tipEvent === 'function') tipEvent(GAME, id); }
// SHIELD BASH: press attack while guarding and you shove forward behind the bubble, a short heavy blow in your Layer's colour
// that knocks foes back. It costs guard stamina and keeps your guard up; against a monster's shield (foeguard.js) it counts
// as a heavy blow.
const GBASH = { after: 120, cost: 18, cd: 900, mul: 0.7, reach: 18, r: 20, lunge: 8, push: 170, pop: 110 };
function guardBash(world, a) {
  const B = GBASH; if (a.blockT < B.after || a.bashCd > 0 || (a.gst ?? guardMax(a)) < B.cost) return false;
  a.gst = (a.gst ?? guardMax(a)) - B.cost; a.bashCd = B.cd; a.blockFlash = 160;
  const [dx, dy] = DV[a.dir], L = heroLayer(a) || LAYER_ELS.holy;
  moveBy(world, a, dx * B.lunge, dy * B.lunge);
  strike(world, a, a.x + dx * B.reach, a.y + dy * B.reach, B.r, 0, { base: a.atk * B.mul, melee: true, bash: true, push: B.push, pop: B.pop });
  world.rings.push({ x: a.x + dx * B.reach, y: a.y - 12 + dy * B.reach * 0.6, r: 16, t: 0, col: L.bloom });
  for (let i = 0; i < 8; i++) { const an = Math.atan2(dy, dx) + (i / 7 - 0.5) * 1.6; world.particles.push({ x: a.x + dx * 12, y: a.y - 12 + dy * 8, vx: Math.cos(an) * 150, vy: Math.sin(an) * 100, t: 0, life: 260, col: i % 2 ? L.bloom : L.inner, size: 2, streak: true, drag: 0.88 }); }
  world.shake = Math.max(world.shake || 0, 1.5);
  guardSound('swing'); guardSound('block');
  return true;
}
// PERFECT DODGE: a blow that arrives in the first moment of a dash (while it is still fresh) is a perfect dodge. Time slows a
// beat, the hero flashes in their Layer's colour, the dash is ready again at once, and for a moment after it the next hit is a
// COUNTER for more damage. Once per dash.
const GDODGE = { window: 100, counter: 1200, mul: 1.6, stop: 90 };
function perfectDodge(world, a, att) {
  a.pdodge = true; a.dashCd = 0; a.counterT = GDODGE.counter;
  const L = heroLayer(a) || LAYER_ELS.holy;
  floatText(world, a.x, a.y - 50, 'PERFECT DODGE', L.mote, 10);
  world.rings.push({ x: a.x, y: a.y - 12, r: 26, t: 0, col: L.bloom }, { x: a.x, y: a.y - 12, r: 14, t: -60, col: '#ffffff' });
  for (let i = 0; i < 10; i++) { const an = i / 10 * Math.PI * 2; world.particles.push({ x: a.x, y: a.y - 12, vx: Math.cos(an) * 90, vy: Math.sin(an) * 60, t: 0, life: 380, col: i % 2 ? L.bloom : L.inner, size: 2, drag: 0.9 }); }
  world.hitStop = Math.max(world.hitStop || 0, GDODGE.stop);
  guardSound('parry');
  if (window.GAME && GAME.world === world) {
    if (a === world.player) { bumpStat('perfectDodges'); guardTip(world, a, 'pdodge'); }
    else if (a.netGid && typeof netStatTo === 'function') netStatTo(GAME, a.netGid, 'perfectDodges');
  }
}
{
  const dd = dealDamage;
  dealDamage = (world, att, def, opts) => {
    if (att && att !== def && opts && !opts.reflected) {
      const foe = att.kind === 'monster' ? !att.ally : att.kind === 'player' && att.team !== def.team;
      // a fresh dash (its i-frames still nearly full) and a real foe's blow: PERFECT DODGE (the dash's i-frames still stop the blow)
      if (foe && def.kind === 'player' && def.state === 'dashing' && !def.pdodge && !def.dead && def.invuln > DASH.iframes - GDODGE.window && def.invuln <= DASH.iframes) perfectDodge(world, def, att);
      // the counter: the hero's next hit after a perfect dodge
      if (att.counterT > 0 && att.kind === 'player' && !def.dead && !(def.invuln > 0) && !def.ally && def.team !== att.team && opts.base) {
        att.counterT = 0; opts = { ...opts, base: opts.base * GDODGE.mul };
        floatText(world, def.x, def.y - 48, 'COUNTER!', (heroLayer(att) || LAYER_ELS.holy).mote, 10);
      }
    }
    return dd(world, att, def, opts);
  };
}
// the counter window, on the hero (world.js): a ring pulsing at their feet and COUNTER blinking over their head, in their Layer's colour
function drawCounterCue(a, y, now) {
  if (!(a.counterT > 0) || a.dead) return;
  const L = heroLayer(a) || LAYER_ELS.holy, k = Math.min(1, a.counterT / GDODGE.counter), pl = 0.55 + 0.45 * Math.sin(now / 70);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 + 0.4 * pl;
  ctx.strokeStyle = L.bloom; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(a.x, a.y, 10 + 4 * (1 - k), 4 + 1.5 * (1 - k), 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  text('COUNTER', a.x, y - 52, L.mote, 7);
}
// UNTOUCHABLE: a title for 200 perfect dodges (titles.js)
{ const t = { id: 'untouchable', name: 'Untouchable', tier: 2, how: 'Land 200 perfect dodges', prog: pr => [titleStat(pr, 'perfectDodges'), 200] };
  TITLE_LIST.push(t); TITLE_BY[t.id] = t; TITLE_PASSIVES[t.id] = ['evade', 'swift', 'crit']; }
// the thin stamina bar under the hero (world.js), whenever it isn't full
function drawGuardBar(a, y) {
  const k = a.gstPct != null ? a.gstPct / 100 : 1; if (k >= 1 || a.dead) return;
  const w = 20, x = Math.round(a.x - w / 2), by = Math.round(y + 4);
  ctx.fillStyle = 'rgba(8,10,20,0.75)'; ctx.fillRect(x - 1, by - 1, w + 2, 4);
  ctx.fillStyle = a.gBroken ? '#ff7a5a' : (LAYER_ELS[a.layerEl || (typeof layerElementOf === 'function' ? layerElementOf(a) : 'holy')] || LAYER_ELS.holy).bloom; ctx.fillRect(x, by, Math.round(w * k), 2);
}
// GUARD CRUSHERS: every boss now and then winds up a heavy blow, a red ring flaring under it for most of a second ("!!"), that
// crashes through a raised guard: it drains most of the meter and only half of it is soaked. A PERFECT PARRY still turns it
// back, and stepping out of the ring dodges it; blocking alone is not always the answer.
const GCRUSH = { every: [7000, 11000], reach: 70, wind: 900, r: 46, mul: 2.2, drain: 60, soak: 0.5 };
function guardCrushTick(world, a, dt) {   // (combat.js updateActor, for a boss)
  if (a.dead || a.ally || world.peaceful) return;
  if (a.crushWind > 0) {
    a.crushWind -= dt; a.vx *= 0.5; a.vy *= 0.5;   // (planted while it winds up)
    if (a.crushWind <= 0) {
      a.crushWind = 0;
      strike(world, a, a.x, a.y, GCRUSH.r, 0, { base: a.atk * GCRUSH.mul, melee: true, crush: true, pop: 150, push: 90 });
      world.rings.push({ x: a.x, y: a.y, r: GCRUSH.r, t: 0, col: '#ff4a3a' }, { x: a.x, y: a.y, r: GCRUSH.r * 0.6, t: -60, col: '#ffd0a0' }); world.shake = Math.max(world.shake || 0, 4); guardSound('crush');
    }
    return;
  }
  if (a.crushT == null) a.crushT = rand(GCRUSH.every[0], GCRUSH.every[1]);
  if ((a.crushT -= dt) > 0 || a.state !== 'free') return;
  const foe = enemiesOf(world, a).find(o => o.kind === 'player' && !o.dead && Math.hypot(o.x - a.x, o.y - a.y) < GCRUSH.reach); if (!foe) return;
  a.crushT = rand(GCRUSH.every[0], GCRUSH.every[1]); a.crushWind = GCRUSH.wind;
  floatText(world, a.x, a.y - (a.h || 26) * (a.scale || 1) - 12, 'GUARD CRUSHER!', '#ff5a4a', 9); guardSound('crushWarn');
  if (world.player && Math.hypot(world.player.x - a.x, world.player.y - a.y) < GCRUSH.reach * 2) guardTip(world, world.player, 'crusher');
}
// the warning under a boss winding up (world.js, monsters): a red ring filling in, and "!!" over its head
function drawCrushWarn(a, y, now) {
  const k = 1 - Math.max(0, a.crushWind) / GCRUSH.wind, R = GCRUSH.r, pl = 0.6 + 0.4 * Math.sin(now / 60);
  ctx.save();
  ctx.fillStyle = `rgba(255,40,30,${0.12 + 0.25 * k})`; ctx.beginPath(); ctx.ellipse(a.x, a.y, R * k, R * 0.45 * k, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(255,70,50,${pl})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(a.x, a.y, R, R * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  text('!!', a.x, y - (a.h || 26) * (a.scale || 1) - 22, `rgba(255,${90 + 80 * pl},70,1)`, 12);
}
// POISE: a hero can't be stun-locked by a crowd. Three flinches from monsters within 1.2 s and the next second shrugs flinches
// off and ends the flinch you are in (the damage still lands; launches and knockdowns still happen). Player-against-player combos are left as they were.
const POISE = { hits: 3, within: 1200, armour: 1500, rest: 1200 };   // (rest: after it, a while when flinches count again before poise can return)
function guardPoise(world, a, att) {   // (combat.js react: true = no flinch this time)
  if (a.kind !== 'player' || !att || att.kind !== 'monster' || att.ally) return false;
  const now = performance.now(); if (a.poiseUntil > now) return true;
  if (a.poiseUntil && now < a.poiseUntil + POISE.rest) return false;
  a.hurtAt = (a.hurtAt || []).filter(t => now - t < POISE.within); a.hurtAt.push(now);
  if (a.hurtAt.length < POISE.hits) return false;
  a.hurtAt = []; a.poiseUntil = now + POISE.armour; floatText(world, a.x, a.y - 50, 'STEADY', '#cfe4ff', 8); guardSound('steady');
  if (a.state === 'hurt') a.stun = 0;   // (out of the flinch at once: a moment to act)
  return true;
}

;
// ==== js/foeguard.js ====
'use strict';
// SHIELDED FOES: the other side of the guard (guard.js). Now and then a monster in the Wilds carries a shield. When a hero
// comes at it, it plants its feet and raises the shield, facing them: blows from the FRONT only chip it (a quarter of the damage),
// and each one wears its guard down. Ways through:
//   FLANK IT       the shield only covers the way it faces: a hit from the side or behind lands in full
//   HEAVY BLOWS    a combo finisher (the launcher) and spells wear the guard down much faster
//   BREAK IT       at zero the shield cracks: the monster reels for a moment and takes half again as much damage
//   BREAK RUSH     ...and for 2.5 s it is pinned: every hit lands without knocking it away and keeps it reeling, each one
//                  harder than the last (a RUSH counter climbs), and a combo finisher after a few hits SHATTERS it for a big finish
// It lowers the shield after a moment (it can't fight with it up) and raises it again after a rest. A co-op friend sees the
// shield too (net.js sends it with each monster).
const FOEGUARD = { chance: 0.15, minTier: 1, st: 100, reach: 70, up: [1200, 2200], rest: [2500, 4500], slow: 0.35,
  chip: 0.25, front: 0.35, drain: { melee: 18, heavy: 45, spell: 32 }, regen: 30, stun: 1500, broken: 2500, bonus: 1.5 };
const FG_FACE = [[0, -1], [1, 0], [0, 1], [-1, 0]];   // (dir: up, right, down, left)
const RUSH = { ms: 2500, per: 0.12, max: 1.2, finAfter: 2, shatter: 1.8 };   // (each rush hit +12%, to +120%; a finisher after 2 rush hits shatters)
const rushOn = a => a.rushUntil > performance.now();
// does this monster carry a shield? (decided once, the first time it thinks)
function foeGuardRoll(world, m) {
  if (m.fgRoll !== undefined) return m.fgRoll;
  const ok = m.kind === 'monster' && !m.boss && !m.ally && !m.pet && !m.dummy && !m.hunter && !m.animalBody && !m.netOf && (m.tier || 0) >= FOEGUARD.minTier && !world.dojoRoom && !world.peaceful;
  m.fgRoll = ok && Math.random() < FOEGUARD.chance;
  if (m.fgRoll) m.fgSt = FOEGUARD.st;
  return m.fgRoll;
}
// its thinking (combat.js monsterAI): raise the shield at a hero who comes close, hold it a while, then fight again
{
  const ai = monsterAI;
  monsterAI = (world, m, dt) => {
    if (!foeGuardRoll(world, m)) return ai(world, m, dt);
    if (m.fgBroken > 0) m.fgBroken -= dt;
    if (m.fgCd > 0) m.fgCd -= dt;
    if (!(m.fgUp > 0)) m.fgSt = Math.min(FOEGUARD.st, (m.fgSt || 0) + FOEGUARD.regen * dt / 1000);
    if (m.fgUp > 0) {
      m.fgUp -= dt;
      const foe = nearestEnemy(world, m, FOEGUARD.reach * 2);
      if (m.fgUp <= 0 || !foe || m.state !== 'free') { m.fgUp = 0; m.fgCd = rand(FOEGUARD.rest[0], FOEGUARD.rest[1]); return ai(world, m, dt); }
      const dx = foe.x - m.x, dy = foe.y - m.y, n = Math.hypot(dx, dy) || 1, sp = speedOf(m) * FOEGUARD.slow * dt / 1000;
      m.dir = dirTo(dx, dy); if (n > 22) moveBy(world, m, dx / n * sp, dy / n * sp);   // (edging in behind the shield)
      setAnim(m, n > 22 ? 'walk' : 'idle', true);
      return;
    }
    if (m.state === 'free' && !(m.fgCd > 0) && !(m.fgBroken > 0) && m.fgSt >= FOEGUARD.st * 0.5) {
      const foe = nearestEnemy(world, m, FOEGUARD.reach);
      if (foe && foe.kind === 'player') {
        m.fgUp = rand(FOEGUARD.up[0], FOEGUARD.up[1]); m.dir = dirTo(foe.x - m.x, foe.y - m.y); m.vx = m.vy = 0;
        if (window.GAME && GAME.world === world && foe === world.player && typeof tipEvent === 'function') tipEvent(GAME, 'foeguard');
        return;
      }
    }
    return ai(world, m, dt);
  };
}
// a blow on a shielded monster (combat.js dealDamage): the shield takes a blow from the front; a broken guard takes more
{
  const dd = dealDamage;
  dealDamage = (world, att, def, opts) => {
    if (rushOn(def) && att && att !== def && !def.dead && opts && opts.base && !opts.reflected) return foeRushHit(world, att, def, opts, dd);
    if (def.fgBroken > 0 && att && att !== def && opts && opts.base) opts = { ...opts, base: opts.base * FOEGUARD.bonus };
    if (def.fgUp > 0 && att && att !== def && !def.dead && !def.ward && !(def.invuln > 0) && def.state !== 'down' && opts && !opts.reflected && foeGuardHit(world, att, def, opts)) return true;   // (a ward or i-frames: the game's own rules first)
    return dd(world, att, def, opts);
  };
}
// a hit in the BREAK RUSH: pinned (no knock-away), harder with every hit, and a finisher after a few SHATTERS it
function foeRushHit(world, att, def, opts, dd) {
  const n = def.rush = (def.rush || 0) + 1, fin = opts.launch > 0 && n > RUSH.finAfter;
  let mul = FOEGUARD.bonus * (1 + Math.min(RUSH.max, (n - 1) * RUSH.per));
  const L = att.kind === 'player' && typeof heroLayer === 'function' ? heroLayer(att) : null, col = L ? L.bloom : '#ffb36a';
  if (fin) {   // SHATTER: the big finish keeps its launch, and the rush is over
    mul *= RUSH.shatter; def.rushUntil = 0;
    floatText(world, def.x, def.y - (def.h || 26) * (def.scale || 1) - 14, 'SHATTER!', L ? L.mote : '#ffd27a', 12);
    world.rings.push({ x: def.x, y: def.y - 12, r: 34, t: 0, col }, { x: def.x, y: def.y - 12, r: 20, t: -70, col: '#ffffff' });
    for (let i = 0; i < 14; i++) { const an = i / 14 * Math.PI * 2; world.particles.push({ x: def.x, y: def.y - 12, vx: Math.cos(an) * 170, vy: Math.sin(an) * 120, t: 0, life: 460, col: i % 2 ? col : '#ffffff', size: 2.5, streak: true, drag: 0.9 }); }
    world.hitStop = Math.max(world.hitStop, 140); world.shake = Math.max(world.shake || 0, 5);
    if (typeof SFX !== 'undefined') SFX.crush();
    return dd(world, att, def, { ...opts, base: opts.base * mul });
  }
  const r = dd(world, att, def, { ...opts, base: opts.base * mul, push: 0, launch: 0, pop: Math.min(opts.pop || 0, 60) });
  if (!def.dead && rushOn(def)) { def.state = 'hurt'; def.stun = Math.max(def.stun || 0, def.rushUntil - performance.now()); def.vx = def.vy = 0; if (def.anim !== 'hurt') setAnim(def, 'hurt'); }   // (held in the rush)
  return r;
}
function foeGuardHit(world, att, def, opts) {
  const tx = att.x - def.x, ty = att.y - def.y, tl = Math.hypot(tx, ty) || 1, f = FG_FACE[def.dir] || FG_FACE[2];
  if ((tx * f[0] + ty * f[1]) / tl < FOEGUARD.front) return false;   // from the side or behind: the shield doesn't cover it
  const cr = critRoll(critTick(att)), cx = cr ? critMul(critHero(att)) : 1, dmg = Math.max(1, Math.round(opts.base * FOEGUARD.chip * cx * 100 / (100 + (def.def || 0) * 4)));   // (a chip rolls the hunter's crit too: combat.js critHero)
  if (dmg >= def.hp) return false;   // (a blow that would finish it goes through)
  def.hp -= dmg; if (typeof dmgTally === 'function') dmgTally(att, def, dmg); if (def.dummy && typeof dummyHit === 'function') dummyHit(world, def, dmg);   // (the training board counts it: training.js)
  const hx = def.x + f[0] * 10, hy = def.y - 12 + f[1] * 6;
  def.fgSt -= (opts.spell ? FOEGUARD.drain.spell : opts.launch > 0 || opts.bash ? FOEGUARD.drain.heavy : FOEGUARD.drain.melee) * (opts.cut || 1);
  def.fgFlash = 140; def.vx = -tx / tl * 30; def.vy = -ty / tl * 30;
  if (def.fgSt <= 0) {   // GUARD BROKEN: it reels, and takes more until it recovers
    def.fgSt = 0; def.fgUp = 0; def.fgBroken = FOEGUARD.broken; def.fgCd = FOEGUARD.broken + rand(FOEGUARD.rest[0], FOEGUARD.rest[1]);
    def.state = 'hurt'; def.stun = Math.max(FOEGUARD.stun, RUSH.ms); setAnim(def, 'hurt'); def.rush = 0; def.rushUntil = performance.now() + RUSH.ms;   // (the BREAK RUSH opens)
    floatText(world, def.x, def.y - (def.h || 26) * (def.scale || 1) - 10, 'GUARD BROKEN! · RUSH!', '#ffb36a', 10);
    world.rings.push({ x: def.x, y: def.y - 12, r: 22, t: 0, col: '#ffb36a' }); impactBurst(world, hx, hy, '#ffd8a0', 12, tx || 1, ty);
    world.hitStop = Math.max(world.hitStop, 110); world.shake = Math.max(world.shake || 0, 3);
    fightSfx(world, att, 'guardBreak');
    foeGuardCredit(world, att);
    return true;
  }
  floatText(world, def.x, def.y - 34, `${dmg}${cr ? '!' : ''} GUARDED`, cr ? critCol(cx) : '#b8c8d8', 8);
  impactBurst(world, hx, hy, '#d8e4f0', 6, tx || 1, ty);
  world.hitStop = Math.max(world.hitStop, 40);
  fightSfx(world, att, 'block');
  return true;
}
// BOSS BREAK: a boss's GUARD CRUSHER (guard.js) turned back with a PERFECT PARRY opens a shorter BREAK RUSH on the boss itself
const BOSS_RUSH = { ms: 2000 };
{
  const dd = dealDamage;
  dealDamage = (world, att, def, opts) => {
    const parry = opts && opts.crush && att && att.boss && def && def.kind === 'player' && def.state === 'block' && def.blockT < guardPerfect(def);   // (the same window combat.js parries in)
    const r = dd(world, att, def, opts);
    if (parry && !att.dead) {
      att.rush = 0; att.rushUntil = performance.now() + BOSS_RUSH.ms; att.crushWind = 0; att.state = 'hurt'; att.stun = Math.max(att.stun || 0, BOSS_RUSH.ms); setAnim(att, 'hurt');
      floatText(world, att.x, att.y - (att.h || 26) * (att.scale || 1) - 18, 'CRUSHER BROKEN · RUSH!', '#ffb36a', 11);
      world.rings.push({ x: att.x, y: att.y - 12, r: 40, t: 0, col: '#ffb36a' }); world.hitStop = Math.max(world.hitStop, 160); world.shake = Math.max(world.shake || 0, 4);
      fightSfx(world, def, 'guardBreak');
    }
    return r;
  };
}
// SHIELDBREAKER: a title for breaking 150 guards (titles.js). Each break counts for the hero who landed it, a co-op friend too
const FG_TITLE = { id: 'shieldbreaker', name: 'Shieldbreaker', tier: 2, how: 'Break 150 monster guards', need: 150, pas: ['brutal', 'crit', 'unstop'] };
{ const T = FG_TITLE, t = { id: T.id, name: T.name, tier: T.tier, how: T.how, prog: pr => [titleStat(pr, 'guardBreaks'), T.need] };
  TITLE_LIST.push(t); TITLE_BY[T.id] = t; TITLE_PASSIVES[T.id] = T.pas; }
function foeGuardCredit(world, att) {
  if (!window.GAME || GAME.world !== world || !att) return;
  if (att === world.player) bumpStat('guardBreaks');
  else if (att.netGid && typeof netStatTo === 'function') netStatTo(GAME, att.netGid, 'guardBreaks');
}
// the BREAK RUSH on screen (world.js, monsters): a ring closing in under the monster as the window runs out, in a hot gold
function drawFoeRush(a, y, now) {
  const left = Math.max(0, a.rushUntil - performance.now()), k = left / RUSH.ms, pl = 0.6 + 0.4 * Math.sin(now / 50), s = a.scale || 1;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = `rgba(255,${150 + 60 * pl},70,${0.5 + 0.4 * pl})`; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(a.x, a.y, (10 + 14 * k) * s, (4 + 6 * k) * s, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  const bx = Math.round(a.x - 10), by = Math.round(y + 3);
  ctx.fillStyle = 'rgba(8,10,20,0.75)'; ctx.fillRect(bx - 1, by - 1, 22, 4); ctx.fillStyle = '#ffb36a'; ctx.fillRect(bx, by, Math.round(20 * k), 2);
  if (a.rush) text(`×${a.rush} RUSH`, a.x, y - (a.h || 26) * s - 28, a.rush >= 6 ? '#ff9a5a' : '#ffd27a', 7 + Math.min(4, a.rush * 0.5));   // (one counter, growing with the rush)
}
// the shield (world.js, monsters): a steel kite shield held out the way it faces (its guard left shows on the health capsule)
function drawFoeGuard(a, y, now) {
  const f = FG_FACE[a.dir] || FG_FACE[2], s = a.scale || 1, cx = a.x + f[0] * 9 * s, cy = y - 11 * s + f[1] * 5 * s, fl = a.fgFlash > 0;
  if (a.fgFlash > 0) a.fgFlash -= 16;
  const behind = a.dir === 0;   // (facing away from us: the shield is hidden behind the body, only its rim shows)
  ctx.save(); ctx.globalAlpha = behind ? 0.55 : 1;
  const w = 7 * s, h = 10 * s;
  ctx.fillStyle = fl ? '#ffffff' : '#7d8ea4'; ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy - h / 2); ctx.lineTo(cx + w / 2, cy - h / 2); ctx.lineTo(cx + w / 2, cy + h * 0.1); ctx.lineTo(cx, cy + h / 2); ctx.lineTo(cx - w / 2, cy + h * 0.1); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#d8e4f0'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#c9a24a'; ctx.fillRect(Math.round(cx - 1), Math.round(cy - h * 0.3), 2, Math.round(h * 0.55));   // (the boss in the middle)
  ctx.restore();
  if (!a.dummy) return;   // (a monster's guard shows on its health capsule: world.js drawNameplate; the training dummy has none, so it keeps this bar)
  const k = Math.max(0, Math.min(1, (a.fgSt ?? FOEGUARD.st) / FOEGUARD.st)), bx = Math.round(a.x - 9), by = Math.round(y + 3);
  ctx.fillStyle = 'rgba(8,10,20,0.75)'; ctx.fillRect(bx - 1, by - 1, 20, 4);
  ctx.fillStyle = k < 0.3 ? '#ffb36a' : '#c8d8ec'; ctx.fillRect(bx, by, Math.round(18 * k), 2);
}

;
// ==== js/foecharge.js ====
'use strict';
// CHARGERS: now and then a monster in the Wilds is a charger (never one that carries a shield: foeguard.js). When a hero stands a
// little way off, it plants its feet and winds up, a red lane showing exactly where it will go, then lunges down that lane fast:
// the first hero in its path takes a heavy blow and is knocked aside. Step out of the lane, or dash through the lunge as it
// lands for a PERFECT DODGE (guard.js). After the lunge it is DAZED for a moment, and if it slams into a wall it is dazed for
// longer: either way it takes extra damage while it reels. A co-op friend sees the lane too (net.js sends it with each monster).
const FCHARGE = { chance: 0.12, minTier: 1, near: 50, far: 140, over: 28, wind: 650, dash: 340, every: [3500, 6000], w: 12,
  mul: 1.6, push: 170, daze: 700, wall: 1400, bonus: 1.25 };
function foeChargeRoll(world, m) {
  if (m.fcRoll !== undefined) return m.fcRoll;
  const ok = m.kind === 'monster' && !m.boss && !m.ally && !m.pet && !m.dummy && !m.hunter && !m.animalBody && !foeGuardRoll(world, m) && (m.tier || 0) >= FCHARGE.minTier && !world.dojoRoom && !world.peaceful;
  m.fcRoll = ok && Math.random() < FCHARGE.chance;
  return m.fcRoll;
}
// its thinking (combat.js monsterAI): wind up, lunge down the lane, reel
{
  const ai = monsterAI;
  monsterAI = (world, m, dt) => {
    if (!foeChargeRoll(world, m)) return ai(world, m, dt);
    if (m.fcDaze > 0) { m.fcDaze -= dt; m.vx = m.vy = 0; setAnim(m, 'idle', true); return; }
    const C = m.fcCharge;
    if (C) {
      if (m.state !== 'free' || m.dead) { m.fcCharge = null; return; }   // (knocked out of it)
      C.t -= dt; m.vx = m.vy = 0;
      if (C.wind) { setAnim(m, 'idle', true); if (C.t <= 0) { C.wind = false; C.t = FCHARGE.dash; C.hit = new Set(); } return; }
      const step = C.len / FCHARGE.dash * dt, x0 = m.x, y0 = m.y;   // (the lane's whole length in the lunge's time)
      moveBy(world, m, C.dx * step, C.dy * step); setAnim(m, 'walk', true);
      for (const o of enemiesOf(world, m)) {
        if (o.dead || C.hit.has(o) || Math.hypot(o.x - m.x, (o.y - m.y) * 1.4) > FCHARGE.w + 6) continue;
        C.hit.add(o); dealDamage(world, m, o, { base: m.atk * FCHARGE.mul, melee: true, push: FCHARGE.push, pop: 140, charge: true });
      }
      const wall = Math.hypot(m.x - x0, m.y - y0) < step * 0.3;
      if (wall || C.t <= 0) {
        m.fcCharge = null; m.fcDaze = wall ? FCHARGE.wall : FCHARGE.daze; m.fcCd = rand(FCHARGE.every[0], FCHARGE.every[1]);
        if (wall) { floatText(world, m.x, m.y - (m.h || 26) * (m.scale || 1) - 8, 'CRASH!', '#ffd08a', 9); world.shake = Math.max(world.shake || 0, 2); }
        floatText(world, m.x, m.y - (m.h || 26) * (m.scale || 1) - 18, 'DAZED', '#c8d8ff', 8);
      }
      return;
    }
    if (m.fcCd == null) m.fcCd = rand(1000, FCHARGE.every[1]);
    if ((m.fcCd -= dt) <= 0 && m.state === 'free') {
      const foe = nearestEnemy(world, m, FCHARGE.far);
      const d = foe ? Math.hypot(foe.x - m.x, foe.y - m.y) : 0;
      if (foe && foe.kind === 'player' && d > FCHARGE.near) {
        const dx = (foe.x - m.x) / d, dy = (foe.y - m.y) / d;
        m.fcCharge = { wind: true, t: FCHARGE.wind, dx, dy, len: Math.min(FCHARGE.far + 20, d + FCHARGE.over) };   // (a little past where the hero stood)
        m.dir = dirTo(dx, dy); m.vx = m.vy = 0;
        floatText(world, m.x, m.y - (m.h || 26) * (m.scale || 1) - 8, '!', '#ff6a4a', 12);
        if (window.GAME && GAME.world === world && foe === world.player && typeof tipEvent === 'function') tipEvent(GAME, 'charger');
        if (typeof SFX !== 'undefined') SFX.crushWarn();
        return;
      }
      m.fcCd = 400;   // (no hero in reach: look again shortly)
    }
    return ai(world, m, dt);
  };
}
// a dazed charger takes more (combat.js dealDamage)
// (B13, 2026-11-27: a table entry now; the 'foe' table's one wrapper sits here in the chain, foeroles.js adds its entry)
dmgBonusStage('foe');
dmgBonusAdd('foe', (world, att, def, opts) => (def.fcDaze > 0 && att && att !== def && opts && opts.base ? { ...opts, base: opts.base * FCHARGE.bonus } : opts));
// the lane (world.js, under the monster): a red strip filling in while it winds up
function drawChargeLane(a, now) {
  const C = a.fcCharge || a.fcLane; if (!C) return;   // (the host's own charge, or the one a co-op host sent)
  const k = C.wind ? 1 - Math.max(0, C.t) / FCHARGE.wind : 1, ang = Math.atan2(C.dy, C.dx), pl = 0.6 + 0.4 * Math.sin(now / 60);
  ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(ang);
  ctx.fillStyle = `rgba(255,50,40,${C.wind ? 0.1 + 0.18 * k : 0.25})`; ctx.fillRect(0, -FCHARGE.w / 2, C.len, FCHARGE.w);
  ctx.fillStyle = `rgba(255,70,50,${0.35 + 0.3 * k})`; ctx.fillRect(0, -FCHARGE.w / 2, C.len * k, FCHARGE.w);
  ctx.strokeStyle = `rgba(255,90,60,${pl})`; ctx.lineWidth = 1; ctx.strokeRect(0.5, -FCHARGE.w / 2 + 0.5, C.len - 1, FCHARGE.w - 1);
  ctx.restore();
}

;
// ==== js/foeroles.js ====
'use strict';
// MONSTERS WITH A JOB: now and then a monster in the Wilds has a role (never one with a shield or a charge: foeguard.js,
// foecharge.js). The role is in its name, so you can pick your target:
//   ARCHER    keeps its distance, backing off when you close in, and looses an arrow after a short aim (a thin red line shows
//             where). Dash in to it, block the arrow, or parry it straight back.
//   SHAMAN    hangs back too, and every few seconds heals the most hurt monster near it (or wards one with a shield), a green
//             circle filling under it first. Strike it down first, or its pack keeps coming back.
//   WARLEADER fights in the thick of it; while it stands, the monsters around it hit a quarter harder (a red banner ring
//             shows how far it reaches). Take it out and the pack falters.
// A co-op friend sees the names and the rings (net.js sends the role with each monster).
const FROLE = {
  chance: { archer: 0.08, shaman: 0.05, leader: 0.04 }, minTier: 1,
  archer: { near: 80, far: 150, sight: 220, every: [1800, 2800], aim: 450, speed: 230, life: 1000, mul: 0.9 },
  shaman: { near: 100, far: 160, sight: 240, every: [4000, 6000], cast: 600, reach: 140, heal: 0.25, ward: 0.15 },
  leader: { reach: 100, mul: 1.25, every: 400, hold: 900 },
};
const FROLE_NAME = { archer: 'Archer', shaman: 'Shaman', leader: 'Warleader' };
function foeRoleRoll(world, m) {
  if (m.foeRole !== undefined) return m.foeRole;
  const ok = m.kind === 'monster' && !m.boss && !m.ally && !m.pet && !m.dummy && !m.hunter && !m.animalBody && !m.netOf && !m.miniBoss && (m.tier || 0) >= FROLE.minTier && !world.dojoRoom && !world.peaceful
    && !(typeof foeGuardRoll === 'function' && foeGuardRoll(world, m)) && !(typeof foeChargeRoll === 'function' && foeChargeRoll(world, m));
  let role = null;
  if (ok) { let r = Math.random(); for (const k of ['archer', 'shaman', 'leader']) { if (r < FROLE.chance[k]) { role = k; break; } r -= FROLE.chance[k]; } }
  m.foeRole = role;
  if (role) m.label = `${(SPECIES[m.sp] || {}).name || 'Monster'} ${FROLE_NAME[role]}`;
  return role;
}
// keep a hero at arm's length (archer, shaman): back off when they close in, come closer when they drift away
function foeKeepAway(world, m, foe, R, dt) {
  const dx = foe.x - m.x, dy = foe.y - m.y, d = Math.hypot(dx, dy) || 1, sp = speedOf(m) * dt / 1000;
  m.dir = dirTo(dx, dy);
  if (d < R.near) { moveBy(world, m, -dx / d * sp, -dy / d * sp); setAnim(m, 'walk', true); }
  else if (d > R.far) { moveBy(world, m, dx / d * sp, dy / d * sp); setAnim(m, 'walk', true); }
  else setAnim(m, 'idle', true);
}
{
  const ai = monsterAI;
  monsterAI = (world, m, dt) => {
    const role = foeRoleRoll(world, m); if (!role || m.state !== 'free') return ai(world, m, dt);
    if (role === 'leader') {   // fights as usual; every moment its aura lifts the monsters near it
      if ((m.ldT = (m.ldT || 0) - dt) <= 0) { m.ldT = FROLE.leader.every; const until = performance.now() + FROLE.leader.hold;
        for (const o of world.actors) if (o !== m && o.kind === 'monster' && !o.dead && !o.ally && o.team === m.team && Math.hypot(o.x - m.x, o.y - m.y) < FROLE.leader.reach) o.ldBuff = until; }
      return ai(world, m, dt);
    }
    const R = FROLE[role], foe = nearestEnemy(world, m, R.sight);
    if (!foe) return ai(world, m, dt);
    if (Math.hypot(foe.x - m.x, foe.y - m.y) < 24) return ai(world, m, dt);   // (cornered: it lashes out like any monster)
    if (role === 'archer') {
      if (m.arAim > 0) {   // aiming: still, a red line to where it will loose
        m.arAim -= dt; m.vx = m.vy = 0; m.dir = dirTo(foe.x - m.x, foe.y - m.y); m.arAt = { x: foe.x, y: foe.y }; setAnim(m, 'idle', true);
        if (m.arAim <= 0) {
          const a = Math.atan2(foe.y - m.y, foe.x - m.x);
          world.projs.push({ owner: m, team: m.team, x: m.x + Math.cos(a) * 10, y: m.y, z: 14, vx: Math.cos(a) * R.speed, vy: Math.sin(a) * R.speed,
            life: R.life, r: 7, opts: { base: m.atk * R.mul, push: 25, pop: 60 }, hit: new Set(), sp: null, el: null, t: 0, pierce: false, arrow: true });
          if (typeof SFX !== 'undefined') SFX.bow(false);
          m.arT = rand(R.every[0], R.every[1]); m.arAt = null;
        }
        return;
      }
      if ((m.arT = (m.arT == null ? rand(800, R.every[1]) : m.arT) - dt) <= 0 && Math.hypot(foe.x - m.x, foe.y - m.y) < R.sight) { m.arAim = R.aim; return; }
      foeKeepAway(world, m, foe, R, dt); return;
    }
    if (role === 'shaman') {
      if (m.shCast > 0) {   // casting: still, a green circle filling under it
        m.shCast -= dt; m.vx = m.vy = 0; setAnim(m, 'idle', true);
        if (m.shCast <= 0) foeShamanCast(world, m);
        return;
      }
      if ((m.shT = (m.shT == null ? rand(1500, R.every[1]) : m.shT) - dt) <= 0) { m.shT = rand(R.every[0], R.every[1]); if (foeShamanTarget(world, m)) { m.shCast = R.cast; return; } }
      foeKeepAway(world, m, foe, R, dt); return;
    }
    return ai(world, m, dt);
  };
}
// the shaman's mend: the most hurt monster near it, or, with none hurt, one without a ward
function foeShamanTarget(world, m) {
  const R = FROLE.shaman, near = world.actors.filter(o => o.kind === 'monster' && !o.dead && !o.ally && o.team === m.team && Math.hypot(o.x - m.x, o.y - m.y) < R.reach);
  const hurt = near.filter(o => o.hp < o.maxHp * 0.8).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  return hurt ? { o: hurt, heal: true } : (near.find(o => o !== m && !(o.shield > 0)) ? { o: near.find(o => o !== m && !(o.shield > 0)), heal: false } : null);
}
function foeShamanCast(world, m) {
  const R = FROLE.shaman, T = foeShamanTarget(world, m); if (!T) return;
  const o = T.o;
  if (T.heal) { const n = Math.round(o.maxHp * R.heal); o.hp = Math.min(o.maxHp, o.hp + n); floatText(world, o.x, o.y - (o.h || 26) * (o.scale || 1) - 6, `+${n}`, '#8fffb0', 9); }
  else { o.shield = Math.max(o.shield || 0, Math.round(o.maxHp * R.ward)); floatText(world, o.x, o.y - (o.h || 26) * (o.scale || 1) - 6, 'WARD', '#9fd8ff', 8); }
  world.rings.push({ x: o.x, y: o.y, r: 20, t: 0, col: T.heal ? '#8fffb0' : '#9fd8ff' }, { x: m.x, y: m.y, r: 14, t: 0, col: '#8fffb0' });
  world.bolts.push({ x1: m.x, y1: m.y - 14, x2: o.x, y2: o.y - 14, t: 0, dur: 260, seed: Math.random() * 1000, w: 1.5, col: T.heal ? '#8fffb0' : '#9fd8ff' });
}
// a warleader's pack hits harder (combat.js dealDamage)
// (B13, 2026-11-27: an entry in the 'foe' damage bonus table, combat.js dmgBonusAdd; it runs before the charger's, as before)
dmgBonusAdd('foe', (world, att, def, opts) => (att && att.ldBuff > performance.now() && att.kind === 'monster' && opts && opts.base ? { ...opts, base: opts.base * FROLE.leader.mul } : opts));
// on screen (world.js, under each monster): the archer's aim line, the shaman's filling circle, the warleader's banner ring
function drawFoeRole(a, y, now) {
  const r = a.foeRole; if (!r || a.dead) return;
  ctx.save();
  if (r === 'archer' && a.arAim > 0 && a.arAt) {
    const k = 1 - a.arAim / FROLE.archer.aim;
    ctx.strokeStyle = `rgba(255,70,50,${0.25 + 0.6 * k})`; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y - 12); ctx.lineTo(a.arAt.x, a.arAt.y - 12); ctx.stroke(); ctx.setLineDash([]);
  }
  if (r === 'shaman' && a.shCast > 0) {
    const k = 1 - a.shCast / FROLE.shaman.cast;
    ctx.fillStyle = `rgba(120,255,170,${0.15 + 0.3 * k})`; ctx.beginPath(); ctx.ellipse(a.x, a.y, 16 * k + 4, (16 * k + 4) * 0.45, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (r === 'leader') {
    const pl = 0.5 + 0.5 * Math.sin(now / 300);
    ctx.strokeStyle = `rgba(255,80,60,${0.18 + 0.15 * pl})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(a.x, a.y, FROLE.leader.reach, FROLE.leader.reach * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

;
// ==== js/combopay.js ====
'use strict';
// COMBO BONUS: the hit counter's grades (hud.js: GOOD 5, GREAT 10, AWESOME 20, ZENONIA!! 40) now pay. When a chain of 5 or
// more ends, the hero who landed it gets gold and EXP for every hit in it, sized to the zone the story has reached and
// multiplied by the grade, with a float over their head. A co-op friend's chains pay them (net.js netShare to that friend).
const COMBO_PAY = { min: 5, gold: 1, exp: 0.3, grades: [[40, 4, 'ZENONIA!!'], [20, 2.5, 'AWESOME'], [10, 1.5, 'GREAT'], [5, 1, 'GOOD']] };
function comboPay(world, a, n) {
  const G = window.GAME, pr = G && G.profile; if (!pr || G.world !== world) return;
  const g = COMBO_PAY.grades.find(x => n >= x[0]); if (!g) return;
  const rank = ZONES[storyZone(pr)].ranks[0], gold = Math.round(n * COMBO_PAY.gold * (1 + rank) * g[1]), exp = Math.round(n * killExp(rank) * COMBO_PAY.exp * g[1]);
  if (a === world.player && typeof logAdd === 'function') logAdd(G, `${g[2]} ×${n} · +${gold} G +${exp} EXP`, '#ffd23f');   // (in the log, not over the hero, 2026-12-27)
  if (a === world.player) { pr.gold = (pr.gold || 0) + gold; G.gainExp(exp); pr.stats = pr.stats || {}; pr.stats.comboBest = Math.max(pr.stats.comboBest || 0, n); }   // (the longest chain ever)
  else if (a.netGid && typeof netShare === 'function') { netShare(G, 'statMax', { k: 'comboBest', n }, a.netGid);   // (their longest chain, on their save: net.js)
    netShare(G, 'gold', gold, a.netGid); netShare(G, 'exp', exp, a.netGid); }
}
// watched each frame for every hero (guard.js guardTick runs in combat.js updateActor): the chain's peak, paid when it ends
{
  const gt = guardTick;
  guardTick = (world, a, dt) => {
    const r = gt(world, a, dt);
    if (a.kind === 'player') {
      if ((a.combo || 0) > (a.comboPeak || 0)) a.comboPeak = a.combo;
      if (!(a.comboT > 0) || !(a.combo > 0)) { if ((a.comboPeak || 0) >= COMBO_PAY.min) comboPay(world, a, a.comboPeak); a.comboPeak = 0; }
    }
    return r;
  };
}

;
// ==== js/riposte.js ====
'use strict';
// RIPOSTE: a perfect parry (combat.js) or a perfect dodge (guard.js) opens the counter window; press attack in it and,
// instead of a plain swing (or a Shield Bash while still guarding), your class answers with its own riposte:
//   melee     a lunging cleave that launches whatever it hits        fist      a four-blow flurry, the last one lifting
//   archer    three piercing arrows fanned out at point blank        mage      a blink back that leaves a blast where you stood
//   summoner  a shockwave all round you, flinging foes away
// All in your Layer's colour, called out on screen as PAYBACK! (the user's name for it). One per window.
const RIPOSTE = {
  melee: { mul: 2.2, r: 26, reach: 20, lunge: 18, launch: 220 }, fist: { mul: 0.75, n: 4, gap: 70, r: 20, reach: 14 },
  archer: { mul: 1.4, n: 3, fan: 0.2, speed: 360 }, mage: { mul: 2.0, r: 40, blink: 30 }, summoner: { mul: 1.8, r: 36, push: 180 },
};
function riposte(world, a) {
  a.counterT = 0;   // (the window is spent: the counter bonus, guard.js, does not stack on it)
  const st = RIPOSTE[a.style] ? a.style : 'melee', R = RIPOSTE[st], [dx, dy] = DV[a.dir], L = heroLayer(a) || LAYER_ELS.holy, base = a.atk;
  floatText(world, a.x, a.y - 54, 'PAYBACK!', L.mote, 10);
  world.hitStop = Math.max(world.hitStop || 0, 60); world.shake = Math.max(world.shake || 0, 1.5);   // (a small bump: a calm game)
  if (st === 'melee') {
    moveBy(world, a, dx * R.lunge, dy * R.lunge);
    strike(world, a, a.x + dx * R.reach, a.y + dy * R.reach, R.r, 0, { base: base * R.mul, melee: true, launch: R.launch, pop: 170, push: 80 });
    world.rings.push({ x: a.x + dx * R.reach, y: a.y - 10, r: R.r, t: 0, col: L.bloom });
    fightSfx(world, a, 'swing', true);
  } else if (st === 'fist') {
    for (let i = 0; i < R.n; i++) {
      const last = i === R.n - 1;
      world.timers.push({ t: i * R.gap, fn: () => { if (a.dead) return; const [ex, ey] = DV[a.dir];
        strike(world, a, a.x + ex * R.reach, a.y + ey * R.reach, R.r, 0, { base: base * R.mul * (last ? 1.6 : 1), melee: true, fist: true, launch: last ? 240 : 0, pop: last ? 180 : 90, push: last ? 60 : 10 });
        world.rings.push({ x: a.x + ex * R.reach, y: a.y - 12, r: 10 + i * 3, t: 0, col: last ? '#ffffff' : L.bloom }); fightSfx(world, a, 'swing', last); } });
    }
  } else if (st === 'archer') {
    const ang = Math.atan2(dy, dx);
    for (let i = 0; i < R.n; i++) {
      const g = ang + (i - (R.n - 1) / 2) * R.fan;
      world.projs.push({ owner: a, team: a.team, x: a.x + Math.cos(g) * 10, y: a.y, z: 14, vx: Math.cos(g) * R.speed, vy: Math.sin(g) * R.speed,
        life: 520, r: 9, opts: { base: base * R.mul, pop: 120, push: 50 }, hit: new Set(), sp: null, el: null, t: 0, pierce: true, arrow: true });
    }
    fightSfx(world, a, 'bow', true);
  } else if (st === 'mage') {
    const x0 = a.x, y0 = a.y; moveBy(world, a, -dx * R.blink, -dy * R.blink);
    strike(world, a, x0, y0, R.r, 0, { base: base * R.mul, spell: true, el: L.dmg, launch: 180, pop: 150, push: 90 });
    world.rings.push({ x: x0, y: y0, r: R.r, t: 0, col: L.bloom }, { x: x0, y: y0, r: R.r * 0.5, t: -60, col: '#ffffff' });
    for (let i = 0; i < 6; i++) a.trail && a.trail.push({ x: x0 + (a.x - x0) * i / 6, y: y0 + (a.y - y0) * i / 6, t: 0 });
    fightSfx(world, a, 'cast', true);
  } else {   // summoner
    strike(world, a, a.x, a.y, R.r, 0, { base: base * R.mul, spell: true, el: L.dmg, push: R.push, pop: 120 });
    world.rings.push({ x: a.x, y: a.y - 8, r: R.r, t: 0, col: L.bloom }, { x: a.x, y: a.y - 8, r: R.r * 1.4, t: -80, col: L.inner });
    fightSfx(world, a, 'burst');
  }
  if (window.GAME && GAME.world === world && a.netGid && typeof netStatTo === 'function') netStatTo(GAME, a.netGid, 'ripostes');   // (a co-op friend's Payback counts on their save)
  if (window.GAME && GAME.world === world && a === world.player) { const pr = GAME.profile; pr.stats = pr.stats || {}; pr.stats.ripostes = (pr.stats.ripostes || 0) + 1; if (typeof cuePlay === 'function') cuePlay([659, 784]); }   // (a soft two-note music-box chime under the hit, cues.js)
}
// the attack press in the window (combat.js playerFree), and while still guarding in place of the Shield Bash (guard.js)
{
  const pf = playerFree;
  playerFree = (world, a, dt, input) => {
    if (input && input.atk && a.counterT > 0 && a.kind === 'player') { riposte(world, a); return; }
    return pf(world, a, dt, input);
  };
  const gb = guardBash;
  guardBash = (world, a) => (a.counterT > 0 ? (riposte(world, a), true) : gb(world, a));
}
// a perfect parry opens the window too (as a perfect dodge does: guard.js)
{
  const dd = dealDamage;
  dealDamage = (world, att, def, opts) => {
    const parry = att && def && att !== def && def.kind === 'player' && def.state === 'block' && def.blockT < guardPerfect(def) && opts && !opts.reflected;
    const r = dd(world, att, def, opts);
    if (parry && !def.dead) def.counterT = Math.max(def.counterT || 0, GDODGE.counter);
    return r;
  };
}
// PAYBACK! on screen: a hit card in the summon machine's 3D lettering (pachinko.js feverWord), made for a fight. Each letter
// slams in a beat after the last, oversized, squashes as it lands and settles, extruded deep with a fiery face, a white
// gloss and the Layer's colour as its outline glow. Under it a shockwave ring and radial speed lines burst out, the camera
// jolts, and at the end the word swells and bursts upward into sparks. The float is still made (so a co-op friend's game,
// which rebuilds relayed floats through floatText, draws the same card: world.js skips drawing it as text).
// Kept small and brief on purpose: this is a calm game to play before bed (the user's words), so it pops, it doesn't take
// over the screen: no camera jolt, no speed lines, one faint ring.
const PAYBACK_FX = { ms: 900, size: 16, gap: 30, pop: 140, depth: 3, out: 240, font: '"Fredoka", "Dela Gothic One", sans-serif' };   // (the cozy round font, 2026-11-06)
{
  const ft = floatText;
  floatText = (world, x, y, str, col, size) => {
    if (str === 'PAYBACK!') (world.paybacks = world.paybacks || []).push({ x, y, t0: performance.now(), col: col || '#ffd27a' });
    return ft(world, x, y, str, col, size);
  };
  const tf = drawTitleFx;
  drawTitleFx = (game, now) => { const r = tf(game, now); drawPaybacks(game, now); return r; };
}
// one letter of the word: extruded, a fiery face, white gloss, the Layer's glow round its outline
function paybackLetter(ch, size, w, D, col) {
  ctx.strokeStyle = '#12020a'; ctx.lineWidth = size * 0.16; ctx.strokeText(ch, D * 0.7, D);
  for (let d = D; d >= 1; d -= 1) { ctx.fillStyle = `hsl(${14 + (d / D) * 12},100%,${46 - (d / D) * 30}%)`; ctx.fillText(ch, d * 0.7, d); }   // (the depth: ember red going dark)
  ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 2 * RES; ctx.strokeStyle = mixCol(col, '#3a1206', 0.45); ctx.lineWidth = size * 0.09; ctx.strokeText(ch, 0, 0); ctx.restore();   // (a soft rim, no white: less glare)
  ctx.strokeStyle = 'rgba(255,240,200,0.55)'; ctx.lineWidth = size * 0.03; ctx.strokeText(ch, 0, 0);   // (a thin warm edge: a little glare)
  const g = ctx.createLinearGradient(0, -size / 2, 0, size / 2); g.addColorStop(0, '#ffe08a'); g.addColorStop(0.5, '#f5b52a'); g.addColorStop(1, '#e0601c');
  ctx.fillStyle = g; ctx.fillText(ch, 0, 0);
  const gloss = ctx.createLinearGradient(0, -size / 2, 0, 0); gloss.addColorStop(0, 'rgba(255,255,255,0.45)'); gloss.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gloss; ctx.fillText(ch, 0, 0);
}
function drawPaybacks(game, now) {
  const w = game.world, F = PAYBACK_FX; if (!w || !w.paybacks || !w.paybacks.length || !w.cam || game.scene !== 'world') return;
  const Z = w.zoom || ZOOM;
  w.paybacks = w.paybacks.filter(P => now - P.t0 < F.ms);
  for (const P of w.paybacks) {
    // (lag report AUWS5D, 2026-12-26: a counter made after this frame's clock was read is a hair in the future: its rings came out
    // smaller than nothing, and the rest of that frame was lost)
    const t = Math.max(0, now - P.t0), sx = (P.x - w.cam.x) * Z, sy = Math.max(40, (P.y - w.cam.y) * Z - 8 - 6 * (t / F.ms)), out = Math.max(0, (t - (F.ms - F.out)) / F.out);
    ctx.save(); ctx.globalAlpha = 1 - out;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (t < 300) {   // one faint ring opening out as it appears
      const k = t / 300, e = 1 - Math.pow(1 - k, 3);
      ctx.globalAlpha = (1 - out) * (1 - k) * 0.45; ctx.strokeStyle = P.col; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(sx, sy, 14 + e * 40, 7 + e * 18, 0, 0, Math.PI * 2); ctx.stroke();
    }
    if (out > 0) {   // a few small sparks drifting up as it fades
      ctx.globalAlpha = (1 - out) * 0.8;
      for (let i = 0; i < 8; i++) { const px = sx + (i / 7 - 0.5) * 70, py = sy - 4 - out * (14 + (i % 3) * 8); ctx.fillStyle = i % 2 ? '#ffd23f' : P.col; ctx.fillRect(px - 1, py - 1, 2, 2); }
    }
    ctx.restore();
    // the word: letters popping in one after another, a little squash as each lands
    ctx.translate(sx, sy); ctx.rotate(-0.04); const swell = 1 + out * 0.08; ctx.scale(swell, swell);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.font = `700 ${F.size}px ${F.font}`;
    const chars = [...'PAYBACK!'], widths = chars.map(ch => ctx.measureText(ch).width), W = widths.reduce((a, b) => a + b, 0) * 0.92;
    let lx = -W / 2;
    chars.forEach((ch, i) => {
      const cw = widths[i] * 0.92, at = lx + cw / 2; lx += cw;
      const p = Math.min(1, (t - i * F.gap) / F.pop); if (p <= 0) return;
      const e = 1 - Math.pow(1 - p, 3), land = p > 0.75 ? Math.sin((p - 0.75) / 0.25 * Math.PI) : 0;   // (eases in, then a little squash as it lands)
      const sc = 1.5 - 0.5 * e, drop = (1 - e) * -8;
      ctx.save(); ctx.translate(at, drop); ctx.scale(sc * (1 + land * 0.08), sc * (1 - land * 0.07));
      ctx.globalAlpha *= Math.min(1, p * 2.5);
      paybackLetter(ch, F.size, cw, F.depth, P.col);
      ctx.restore();
    });
    // one gentle shine across the letters once they are down (faint: a little glare)
    const sweep = (t - 420) / 300;
    if (sweep > 0 && sweep < 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const x = -W / 2 + sweep * W * 1.2 - W * 0.1, g = ctx.createLinearGradient(x - 10, 0, x + 10, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,240,210,0.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; lx = -W / 2; chars.forEach((ch, i) => { const cw = widths[i] * 0.92; ctx.fillText(ch, lx + cw / 2, 0); lx += cw; }); ctx.restore(); }
    ctx.restore();
  }
}

;
//# sourceMappingURL=zch_17.js.map
