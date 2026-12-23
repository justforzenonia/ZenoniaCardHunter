'use strict';
// KI ENHANCE, MANY AT ONCE (2026-12-22, the user: "Easy way to upgrade or pick more then one for upgrading KI card").
// At the Fusion Altar, once a Ki card is in the MERGE slots, K or the PICK MANY button opens this screen:
// - tick as many cards as you like (a click or Enter on a card), or use a quick button: ALL RANK F–D or ALL DUPLICATES;
// - the Ki card's rank and Ki bar after feeding are shown before you press;
// - ENHANCE asks once more, then feeds them all through ki.js (kiPlan / kiEnhance): the Ki rules are unchanged, it never
//   fails and costs no gold, and the altar then plays its usual Ki result.
// The quick buttons never pick a card in your deck, spell slots or fusion socket, a locked card (L), or an SSS / SSS+ card; a
// click can still tick a deck card (the confirm line says so), but never a locked one. They also stop adding once the Ki is full.
const KPK = {
  B: { x: 40, y: 28, w: 560, h: 302 },
  card: { x: 62, y: 66, w: 92, h: 128 },
  chips: [{ id: 'low', label: 'ALL RANK F–D', x: 190, w: 100 }, { id: 'dupe', label: 'ALL DUPLICATES', x: 296, w: 104 }, { id: 'clear', label: 'CLEAR', x: 406, w: 62 }],
  chipY: 62, chipH: 16,
  grid: { x: 190, y: 86, cw: 50, ch: 64, cols: 8, rows: 3 },
  btn: { x: 250, y: 296, w: 140, h: 18 },
  col: '#9fe8ff',
};
const kpkLocked = (pr, c) => typeof cardLocked === 'function' && cardLocked(pr, c);
// a card the quick buttons leave alone
const kpkKeep = (pr, c) => inUse(pr, c) > 0 || kpkLocked(pr, c) || c.tier >= 8;
// the cards that can be fed to this Ki card: lowest rank first
function kpkList(pr, base) {
  return pr.cards.filter(c => c !== base && !c.hl && !isKi(c)).sort((a, b) => a.tier - b.tier || (a.fusion ? 1 : 0) - (b.fusion ? 1 : 0) || (a.sp || '').localeCompare(b.sp || ''));
}
const kpkCards = (pr, m) => m.sel.map(u => pr.cards.find(c => c.uid === u)).filter(Boolean);
const kpkPlan = (pr, m) => kiPlan([m.base, ...kpkCards(pr, m)]);
const kpkFull = plan => plan && !plan.error && plan.tier >= 9 && plan.xp >= KI.need(9);
// a short line under the cards (toasts would sit over the quick buttons)
function kpkSay(m, s, col) { m.say = { s, col, at: performance.now() }; }
function kiPickMenu(game, base, back) { return { type: 'kipick', base, back, sel: [], cur: 0, scroll: 0, confirm: false, t: 0 }; }
// add cards to the picks, one by one, until the Ki would be full
function kpkAdd(pr, m, cards) {
  let n = 0;
  for (const c of cards) { if (m.sel.includes(c.uid)) continue; if (kpkFull(kpkPlan(pr, m))) break; m.sel.push(c.uid); n++; }
  return n;
}
function kpkQuick(game, m, id) {
  const pr = game.profile, list = kpkList(pr, m.base); m.confirm = false;
  if (id === 'clear') { m.sel = []; return; }
  if (kpkFull(kpkPlan(pr, m))) { kpkSay(m, 'Its Ki is already full with these cards', '#ffd27a'); return; }
  let want = [];
  if (id === 'low') want = list.filter(c => c.tier <= 2 && !kpkKeep(pr, c));
  if (id === 'dupe') {   // every copy after the best one of each monster (the one in use, else the highest rank, else the most awakened)
    const by = new Map(); for (const c of pr.cards) { if (c === m.base || c.hl || isKi(c) || c.fusion) continue; const g = by.get(c.sp) || []; g.push(c); by.set(c.sp, g); }
    for (const g of by.values()) { if (g.length < 2) continue; g.sort((a, b) => inUse(pr, b) - inUse(pr, a) || b.tier - a.tier || (b.aw || 0) - (a.aw || 0)); want.push(...g.slice(1).filter(c => !kpkKeep(pr, c))); }
    want.sort((a, b) => a.tier - b.tier);
  }
  const n = kpkAdd(pr, m, want);
  kpkSay(m, n ? `Ticked ${n} card${n === 1 ? '' : 's'}${kpkFull(kpkPlan(pr, m)) ? ' (that fills its Ki)' : ''}` : id === 'low' ? 'No spare cards of rank F, E or D (deck, locked and SSS cards are left alone)' : 'No spare copies to feed', n ? KPK.col : '#ffd27a');
}
function updateKiPick(game, m, dt) {
  const pr = game.profile, G = KPK.grid, list = kpkList(pr, m.base); m.t += dt;
  if (typeof zAskUpdate === 'function' && zAskUpdate(game)) return;   // (the FEED? panel is open)
  if (!pr.cards.includes(m.base)) { game.openMenu(m.back || mergeMenu()); return; }   // (the Ki card is gone: back to the altar)
  m.sel = m.sel.filter(u => list.some(c => c.uid === u));
  if (hit(...KEYS_BACK)) { m.back ? game.openMenu(m.back) : game.closeMenu(); return; }
  if (mouse.wheel) { const top = Math.max(0, Math.ceil(list.length / G.cols) - G.rows); m.scroll = clamp(m.scroll + Math.sign(mouse.wheel), 0, top); mouse.wheel = 0; m.cur = clamp(m.cur, m.scroll * G.cols, Math.min(list.length - 1, (m.scroll + G.rows) * G.cols - 1)); }
  for (const C of KPK.chips) if (clicked(C.x, KPK.chipY, C.w, KPK.chipH)) { kpkQuick(game, m, C.id); return; }
  if (hit('Digit1')) { kpkQuick(game, m, 'low'); return; }
  if (hit('Digit2')) { kpkQuick(game, m, 'dupe'); return; }
  if (hit('Digit3')) { kpkQuick(game, m, 'clear'); return; }
  let pick = null;
  for (let i = 0; i < G.cols * G.rows; i++) {
    const idx = m.scroll * G.cols + i; if (idx >= list.length) break;
    if (clicked(G.x + (i % G.cols) * G.cw, G.y + Math.floor(i / G.cols) * G.ch, G.cw - 6, G.ch - 6)) { m.cur = idx; pick = list[idx]; }
  }
  const k = gridNav(m, list.length, G.cols); keepVisible(m, G.cols, G.rows);
  if (!pick && k.ok) pick = list[m.cur];
  if (pick) {
    const i = m.sel.indexOf(pick.uid); m.confirm = false;
    if (i >= 0) m.sel.splice(i, 1);
    else if (kpkLocked(pr, pick)) kpkSay(m, `${cardName(pick)} is locked (L): unlock it to feed it`, '#ffd27a');
    else if (kpkFull(kpkPlan(pr, m))) kpkSay(m, 'Its Ki is already full: more cards would be wasted', '#ffd27a');
    else m.sel.push(pick.uid);
    return;
  }
  const B = KPK.btn;
  if (hit('Space', 'KeyG') || clicked(B.x, B.y, B.w, B.h)) {
    const plan = kpkPlan(pr, m);
    if (!m.sel.length) { kpkSay(m, 'Tick the cards to feed first', '#ffd27a'); return; }
    if (!plan || plan.error) { kpkSay(m, plan ? plan.error : 'No Ki card', '#ffd27a'); return; }
    const feed = () => { const now2 = kpkPlan(pr, m); if (!now2 || now2.error) return; const alt = m.back || mergeMenu(); alt.sel = []; alt.confirm = false; kiEnhance(game, alt, now2); game.openMenu(alt); };
    if (typeof zAsk !== 'function') { if (!m.confirm) { m.confirm = true; return; } feed(); return; }
    zAsk({ title: 'FEED THESE CARDS?', name: `${cardName(m.base)}  ·  +${plan.gain} Ki${plan.up ? `  ·  rank ${RANKS[m.base.tier]} → ${RANKS[plan.tier]}` : ''}`, nameCol: KPK.col,
      lines: [kpkCostLine(pr, kpkCards(pr, m)), 'Feeding never fails and costs no gold.'], yes: 'FEED', no: 'NOT NOW', col: KPK.col, onYes: feed, onNo: () => { m.confirm = false; } });
  }
}
// one line on what the picks will cost you: how many, and any from the deck or of rank A and up
function kpkCostLine(pr, cards) {
  const deck = cards.filter(c => inUse(pr, c) > 0).length, hi = cards.filter(c => c.tier >= 5).length;
  return `${cards.length} card${cards.length === 1 ? '' : 's'} will be used up${deck ? ` · ${deck} from your deck` : ''}${hi ? ` · ${hi} of rank A or higher` : ''}`;
}
function drawKiPick(game, m, now) {
  const pr = game.profile, B = KPK.B, G = KPK.grid, list = kpkList(pr, m.base), cards = kpkCards(pr, m), plan = kpkPlan(pr, m), base = m.base;
  for (let y = 0; y < VH; y += 16) for (let x = 0; x < VW; x += 16) { ctx.fillStyle = ((x + y) / 16) % 2 ? '#332215' : '#3d281a'; ctx.fillRect(x, y, 16, 16); }   // (the altar's own checker floor)
  drawIronFrame(B); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 });
  goldTitle('KI ENHANCE', VW / 2, B.y + 18, 13, now);
  // the Ki card, and what feeding does to it
  const C = KPK.card, cx = C.x + C.w / 2;
  ctx.save(); ctx.shadowColor = hexA(KPK.col, 0.6); ctx.shadowBlur = (6 + 3 * Math.sin(now / 400)) * RES; drawCardArt(base, C.x, C.y, C.w, C.h, now, { label: false }); ctx.restore();
  text(cardName(base), cx, C.y + C.h + 12, KPK.col, 8.5);
  const ok = plan && !plan.error, tier = ok ? plan.tier : base.tier, xp = ok ? plan.xp : (base.kiXp || 0);
  text(ok && plan.up ? `RANK ${RANKS[base.tier]}  →  ${RANKS[tier]}` : `RANK ${RANKS[tier]}`, cx, C.y + C.h + 26, ok && plan.up ? '#ffd23f' : rankColor(tier, now), 8.5);
  const bw = 100, bx = cx - bw / 2, by = C.y + C.h + 36, kk = tier >= 9 ? Math.min(1, xp / KI.need(9)) : Math.min(1, xp / KI.need(tier)), k0 = ok && plan.up ? 0 : Math.min(1, (base.kiXp || 0) / KI.need(tier));
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, bx, by, bw, 7, 3.5); ctx.fill();
  if (kk > 0) { ctx.fillStyle = hexA(KPK.col, 0.55); rrect(ctx, bx, by, Math.max(7, bw * kk), 7, 3.5); ctx.fill(); }
  if (k0 > 0) { ctx.fillStyle = KPK.col; rrect(ctx, bx, by, Math.max(7, bw * k0), 7, 3.5); ctx.fill(); }
  text(tier >= 9 ? (kpkFull(plan) ? 'Ki full · SSS+' : `Ki ${Math.floor(xp)} / ${KI.need(9)}`) : `Ki ${Math.floor(xp)} / ${KI.need(tier)}`, cx, by + 16, '#bfefff', 7);
  text(cards.length ? `+${ok ? plan.gain : 0} Ki · ${cards.length} card${cards.length === 1 ? '' : 's'}` : 'tick cards to feed', cx, by + 28, cards.length ? '#ffffff' : '#c9c1a8', 7.5);
  text('never fails · no gold', cx, by + 40, '#c9c1a8', 7);
  // the quick buttons
  for (const Q of KPK.chips) {
    const hov = hovered(Q.x, KPK.chipY, Q.w, KPK.chipH), y = KPK.chipY;
    ctx.fillStyle = hov ? 'rgba(159,232,255,0.22)' : 'rgba(0,0,0,0.4)'; rrect(ctx, Q.x, y, Q.w, KPK.chipH, 4); ctx.fill();
    ctx.strokeStyle = hov ? KPK.col : 'rgba(201,168,90,0.7)'; ctx.lineWidth = 1; rrect(ctx, Q.x + 0.5, y + 0.5, Q.w - 1, KPK.chipH - 1, 4); ctx.stroke();
    text(Q.label, Q.x + Q.w / 2, y + KPK.chipH / 2 + 0.4, Q.id === 'clear' ? '#ffb0a0' : '#ffe9a8', 7.5);
  }
  text(`${cards.length} ticked`, G.x + G.cols * G.cw - 6, KPK.chipY + KPK.chipH / 2, cards.length ? KPK.col : '#c9c1a8', 7.5, 'right');
  // the cards
  if (!list.length) text('No other cards to feed', G.x + G.cols * G.cw / 2, G.y + 80, '#c9c1a8', 8.5);
  for (let i = 0; i < G.cols * G.rows; i++) {
    const idx = m.scroll * G.cols + i, x = G.x + (i % G.cols) * G.cw, y = G.y + Math.floor(i / G.cols) * G.ch, w = G.cw - 6, h = G.ch - 6;
    if (idx >= list.length) { ctx.strokeStyle = 'rgba(200,170,110,0.14)'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 3); ctx.stroke(); continue; }
    const c = list[idx], on = m.sel.includes(c.uid);
    drawCardArt(c, x, y, w, h, now, { small: true });
    if (on) {
      ctx.fillStyle = 'rgba(159,232,255,0.2)'; rrect(ctx, x, y, w, h, 3); ctx.fill();
      ctx.strokeStyle = KPK.col; ctx.lineWidth = 1.4; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 3); ctx.stroke();
      ctx.fillStyle = '#0e2a30'; ctx.beginPath(); ctx.arc(x + 7, y + 7, 5.6, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = KPK.col; ctx.lineWidth = 1; ctx.stroke(); text('✓', x + 7, y + 7.5, '#ffffff', 7.5);   // (top left: the rank stays readable top right)
    }
    if (inUse(pr, c) > 0) { ctx.fillStyle = 'rgba(12,8,5,0.85)'; rrect(ctx, x + 2, y + h - 11, 26, 9, 3); ctx.fill(); text('DECK', x + 15, y + h - 6.4, '#ffd27a', 7); }
    if (kpkLocked(pr, c) && typeof drawLockMark === 'function') drawLockMark(x + 1, y + 10);
    if (idx === m.cur) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; rrect(ctx, x - 1.5, y - 1.5, w + 3, h + 3, 4); ctx.stroke(); }
  }
  const rowsAll = Math.ceil(list.length / G.cols);
  if (rowsAll > G.rows) {   // a thin scroll bar right of the grid
    const sx = G.x + G.cols * G.cw - 2, sh = G.rows * G.ch - 6, kh = Math.max(12, sh * G.rows / rowsAll), ky = G.y + (sh - kh) * (m.scroll / (rowsAll - G.rows));
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; rrect(ctx, sx, G.y, 3, sh, 1.5); ctx.fill(); ctx.fillStyle = 'rgba(255,233,168,0.7)'; rrect(ctx, sx, ky, 3, kh, 1.5); ctx.fill();
  }
  const it = list[m.cur], say = m.say && performance.now() - m.say.at < 2600 ? m.say : null;
  if (say) text(say.s, G.x + G.cols * G.cw / 2 - 3, G.y + G.rows * G.ch + 5, say.col, 7.5);
  else if (it) text(`${cardName(it)} · ${rankLabel(it)} · +${KI.gain(it)} Ki${inUse(pr, it) > 0 ? ' · in your deck' : ''}${kpkLocked(pr, it) ? ' · locked' : ''}`, G.x + G.cols * G.cw / 2 - 3, G.y + G.rows * G.ch + 5, '#e8e2cf', 7.5);
  // the button
  const Bt = KPK.btn, can = cards.length > 0 && plan && !plan.error;
  if (m.confirm) text('PRESS AGAIN: ' + kpkCostLine(pr, cards), VW / 2, Bt.y - 9, '#ff9a8a', 7.5);
  popupButton({ ...Bt, label: m.confirm ? 'PRESS AGAIN TO FEED' : `ENHANCE${cards.length ? ' ×' + cards.length : ''}${TOUCH && TOUCH.on ? '' : '  [Space]'}`, primary: can, danger: m.confirm, armed: m.confirm, col: KPK.col }, now);
  if (!(TOUCH && TOUCH.on)) text('click / Enter: tick a card · 1: rank F–D · 2: duplicates · 3: clear · Space: enhance · Esc: back', VW / 2, B.y + B.h + 8, '#c9c1a8', 7);
}
// toasts wait while this screen is up, as at the altar (they sat over the quick buttons); the FEED? panel still draws
{ const base = drawToasts; drawToasts = (dt, ...a) => {
  const g = window.GAME; if (!(g && g.menu && g.menu.type === 'kipick')) return base(dt, ...a);
  const T = g.toasts; g.toasts = []; try { return base(dt, ...a); } finally { T.forEach(t => { t.t += dt; }); g.toasts = T.concat(g.toasts); }
}; }
if (typeof BG_MENU_FULL !== 'undefined') BG_MENU_FULL.add('kipick');   // (it covers the whole screen: no ground painting behind it)
MAIN_MENU_UPDATE.kipick = (g, m, d) => updateKiPick(g, m, d);
MAIN_MENU_DRAW.kipick = (g, m, n) => drawKiPick(g, m, n);
// THE ALTAR'S WAY IN: with a Ki card in the MERGE slots, K or the PICK MANY button (where PROTECT sits for a merge) opens the screen
const KPK_ALTAR = { x: 396, y: 240, w: 132, h: 14 };
const kpkAltarBase = (pr, m) => { if (m.result || m.fail || m.anim > 0 || m.guide || (typeof ZASK !== 'undefined' && ZASK.cur)) return null; const kp = kiPlan(m.sel.map(u => pr.cards.find(c => c.uid === u)).filter(Boolean)); return kp && kp.base && kp.base.tier < 9 ? kp.base : null; };
{ const base = updateFusion; updateFusion = (game, m, dt) => {
  const b = game.profile && kpkAltarBase(game.profile, m);
  if (b && (hit('KeyK') || clicked(KPK_ALTAR.x, KPK_ALTAR.y, KPK_ALTAR.w, KPK_ALTAR.h))) {
    const v = kiPickMenu(game, b, m); v.sel = m.sel.filter(u => u !== b.uid); m.confirm = false; game.openMenu(v); return;
  }
  return base(game, m, dt);
}; }
{ const base = drawFusion; drawFusion = (game, m, now) => {
  base(game, m, now);
  const b = game.profile && kpkAltarBase(game.profile, m); if (!b) return;
  const A = KPK_ALTAR, hov = hovered(A.x, A.y, A.w, A.h);
  ctx.fillStyle = hov ? '#2a6a8a' : '#1e4a62'; rrect(ctx, A.x, A.y, A.w, A.h, 4); ctx.fill();
  ctx.strokeStyle = `rgba(159,232,255,${0.6 + 0.3 * Math.sin(now / 300)})`; ctx.lineWidth = 1; rrect(ctx, A.x + 0.5, A.y + 0.5, A.w - 1, A.h - 1, 4); ctx.stroke();
  text(TOUCH && TOUCH.on ? 'PICK MANY' : 'PICK MANY  [K]', A.x + A.w / 2, A.y + A.h / 2 + 0.4, '#e8faff', 7.5);
}; }
