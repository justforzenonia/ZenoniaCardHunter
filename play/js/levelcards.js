'use strict';
// THE LEVEL CARDS TAB (2026-11-27). Level cards (hollowsoul.js, c.hl) are not in the CARDS grid: they have their own page of
// the inventory book, the ∞ LEVEL tab beside CARDS. THE SHOWCASE STAGE (the user: "the layout of the menu looks sad and flat";
// of three mock-ups they first took B, the circle of light, then "let's go with option A"): both pages become one dark stage.
// The chosen card stands big in the middle on a pedestal under a spotlight, with slow rays behind it; every other level card
// there is lies in a hand along the bottom (found ones as cards with their level, the rest as card backs with ?). Its level
// medallion and numbers run down the left, its buttons down the right: the level slot (Enter), sell for Souls (X twice:
// levelsell.js), turn the card (B or a tap on it), and the Goddess's Heart button. Arrows step through the cards; a tap on a
// card in the hand brings it up.
// heart.js hooks these by name: lvcRows, lvcButtons (act 'on'/'off'), updateLevelCards, drawLevelCards, levelCardsMenu.
// A9 (2026-11-27): its own words on this page come through the named word slot LVC_WORDS (lvcWord, below), not by matching
// the drawn strings: change a line here freely.
const LVC = { col: '#c9a8ff', S: { x: PAGE_L.x, y: PAGE_L.y, w: PAGE_R.x + PAGE_R.w - PAGE_L.x, h: PAGE_L.h }, sw: 38, sh: 54, spread: 200 };
LVC.cx = LVC.S.x + LVC.S.w / 2;
// A9: the word slot. LVC_WORDS.hook(key, c, d) may return a changed copy of d ({ s, col, ... }) for card c, or nothing to keep
// it. Keys: 'handLv' (a hand card's LV label), 'slotVal' (the SLOT plate's value; d.slot: in the level slot), 'grows' (the
// line under the plates), 'hint' (the bottom key line: d.enter, what Enter does), 'power' (the POWER plate: d.icon, d.label, d.val). heart.js fills it.
const LVC_WORDS = { hook: null };
function lvcWord(key, c, d) {
  if (typeof LVC_WORDS.hook !== 'function') return d;
  try { const r = LVC_WORDS.hook(key, c, d); return r ? Object.assign({}, d, r) : d; } catch (e) { return d; }
}
const lvcHint = enter => `←→↑↓: choose · Enter: ${enter} · X×2: sell for Souls · B: turn the card   ·   Tab / [ ]: page   ·   Esc: close`;
LVC.card = { x: LVC.cx - 50, y: LVC.S.y + 24, w: 100, h: 150 };   // the chosen card, centre stage
LVC.cy = LVC.card.y + LVC.card.h / 2;
LVC.handY = LVC.S.y + 200;                                          // the top of the hand along the bottom
LVC.back = { x: LVC.cx - 80, y: LVC.S.y + 6, w: 160, h: 242 };   // turned over, bigger, over the stage
LVC.left = { x: LVC.S.x + 14, w: 150 }; LVC.right = { x: LVC.S.x + LVC.S.w - 164, w: 150 };
// (LVC.P was the old full-screen page's frame; kept only so code that still reads LVC.P.y does not break. Use lvcLabelY.)
LVC.P = { x: 0, y: -10000, w: 0, h: 0 };
// THE GODDESS'S HEART BUTTON (the user: "still don't see a menu to take you to the Goddess's Heart"): under the buttons once
// you own the Heart (heart.js)
function lvcHeartBtn(pr) {
  if (typeof heartMenu !== 'function' || typeof HEART === 'undefined') return null;
  const c = lvcOwned(pr).find(x => hsTheme(x) === 'heart'); if (!c) return null;
  return { c, x: LVC.right.x, y: LVC.S.y + 136, w: LVC.right.w, h: 18 };
}
const lvcBackShown = c => !!(c && HS_VIEW && HS_VIEW.uid === c.uid && HS_VIEW.back);
const lvcOwned = pr => (pr.cards || []).filter(c => c && c.hl);
function lvcRows(pr) {
  const own = lvcOwned(pr), seen = new Set();
  const rows = Object.keys(HS_NAMES).map(th => { const c = own.find(x => hsTheme(x) === th); if (c) seen.add(c); return { th, c }; });
  for (const c of own) if (!seen.has(c)) rows.push({ th: hsTheme(c), c });
  return rows;
}
// a card's place in the hand along the bottom (the cards other than the chosen one, in order, in a gentle smile), and where
// its `LV n` line sits; the chosen card's own cell is the big card
function lvcCell(i) {
  const pr = window.GAME && GAME.profile, n = pr ? lvcRows(pr).length : 7, M = window.GAME && GAME.menu, cur = M && M.tab === 'level' ? (M.cur || 0) : -1;
  if (i === cur) { const K = LVC.card; return { ...K, px: K.x + K.w / 2, py: K.y + K.h / 2 }; }
  const others = n - (cur >= 0 ? 1 : 0), k = cur >= 0 && i > cur ? i - 1 : i, t = others > 1 ? k / (others - 1) * 2 - 1 : 0;
  const x = LVC.cx + t * LVC.spread, y = LVC.handY + t * t * 6;
  return { x: x - LVC.sw / 2, y, w: LVC.sw, h: LVC.sh, px: x, py: y + LVC.sh / 2 };
}
const lvcLabelY = i => lvcCell(i).y + LVC.sh + 6 + 0.4;
// the page, opened on the first card you have (heart.js sets .cur after)
function levelCardsMenu() { const pr = window.GAME && GAME.profile, rows = pr ? lvcRows(pr) : [], I = inventoryMenu(); I.tab = 'level'; I.cur = Math.max(0, rows.findIndex(r => r.c)); I.touched = true; return I; }
// the buttons down the right of the stage: the level slot, sell, turn the card
function lvcButtons(pr, c, m) {
  const x = LVC.right.x, w = LVC.right.w, y0 = LVC.S.y + 56, B = [];
  if (!c) return B;
  const on = pr.lvSlot === c.uid, n = lsWorth(c), ok = (c.hl.lv || 1) >= LSELL.minLv, armed = ok && lsArmed(m, c);
  B.push({ label: on ? 'Take out of slot' : 'Equip to slot', act: on ? 'off' : 'on', col: on ? '#ffb88a' : LV.col, primary: !on, hint: 'Enter', x, y: y0, w, h: 18 });
  B.push({ label: !ok ? `Sell (from LV ${LSELL.minLv})` : armed ? `Again: +${n} Souls` : `Sell: ${n} Souls`, act: 'sell', col: LSELL.col, armed, primary: armed, hint: 'X', x, y: y0 + 25, w, h: 18 });
  B.push({ label: HS_VIEW && HS_VIEW.uid === c.uid && HS_VIEW.back ? 'Turn it back' : 'Turn the card', act: 'flip', col: '#ffe9a8', hint: 'B', x, y: y0 + 50, w, h: 18 });
  return B;
}
// I2 (batch 5, 2026-11-27): the Soul Altar's path to a level card (altar.js soulAltarPaths), shown here for a card not yet
// yours, and a button to the Altar itself (its forge and every card's letter) that comes back here on Esc
function lvcPath(pr, th) {
  if (typeof soulAltarPaths !== 'function') return null;
  try { return soulAltarPaths(pr)[th] || null; } catch (e) { return null; }
}
function lvcAltarBtn(R) {
  if (typeof soulAltarMenu !== 'function' || typeof SALT !== 'object' || !SALT.order.includes(R.th)) return null;
  return { label: 'Soul Altar: its path', act: 'altar', col: '#d8c8ff', primary: true, hint: 'Enter', x: LVC.right.x, y: LVC.S.y + 56, w: LVC.right.w, h: 18 };
}
function lvcOpenAltar(game, m, th) {
  const A = soulAltarMenu(); A.cur = Math.max(0, SALT.order.indexOf(th));
  const L = levelCardsMenu(); L.cur = m.cur; L.backTab = m.backTab; L.zBack = m.zBack; A.back = L;
  HS_VIEW = null; game.closeMenu(); game.openMenu(A);
}
function lvcFlip(c) {
  const back = !(HS_VIEW && HS_VIEW.uid === c.uid && HS_VIEW.back);
  HS_VIEW = { uid: c.uid, back, t: performance.now() }; if (typeof SFX !== 'undefined' && SFX.click) SFX.click();
}
// input on the tab (the book's own keys, Tab / Esc / the tabs, are handled before this by updateInventory)
function updateLevelCards(game, m) {
  if (m.type === 'lvcards') { const L = levelCardsMenu(); L.cur = m.cur || L.cur; game.closeMenu(); game.openMenu(L); return; }   // (an older way in: the full-screen page is gone)
  const pr = game.profile, rows = lvcRows(pr), n = rows.length, k = navInput(), n0 = m.cur;
  m.cur = clamp(m.cur || 0, 0, n - 1);
  if (k.l || k.u) m.cur = (m.cur + n - 1) % n; if (k.r || k.d) m.cur = (m.cur + 1) % n;
  // the Goddess's Heart button: straight to her screen (set in her slot first, as heart.js does)
  const HB = lvcHeartBtn(pr);
  if (HB && !lvcBackShown(rows[m.cur] && rows[m.cur].c) && clicked(HB.x, HB.y, HB.w, HB.h)) {
    if (pr.heartSlot !== HB.c.uid) heartSet(game, HB.c);
    const H = heartMenu(); H.from = 'lvcards'; H.lvCur = m.cur; H.backTab = m.backTab; H.zBack = m.zBack; HS_VIEW = null; game.closeMenu(); game.openMenu(H); return;
  }
  if (!lvcBackShown(rows[m.cur] && rows[m.cur].c)) { let pick = -1; rows.forEach((r, i) => { if (i === m.cur) return; const C = lvcCell(i); if (clicked(C.x - 3, C.y - 3, C.w + 6, C.h + 14)) pick = i; }); if (pick >= 0) m.cur = pick; }
  if (m.cur !== n0) { m.lsAsk = null; HS_VIEW = null; return; }
  const c = rows[m.cur] && rows[m.cur].c;
  if (!c) { const AB = rows[m.cur] && lvcAltarBtn(rows[m.cur]); if (AB && (k.ok || clicked(AB.x, AB.y, AB.w, AB.h))) lvcOpenAltar(game, m, rows[m.cur].th); return; }   // I2
  let act = null;
  // (turned over, the card fills the middle of the stage: a tap on it turns it back, and the buttons are hidden)
  if (lvcBackShown(c)) { const KB = LVC.back; if (clicked(KB.x, KB.y, KB.w, KB.h)) act = 'flip'; }
  else { for (const b of lvcButtons(pr, c, m)) if (clicked(b.x, b.y, b.w, b.h)) act = b.act; const K = LVC.card; if (!act && clicked(K.x, K.y, K.w, K.h)) act = 'flip'; }
  if (!act) { if (k.ok) act = pr.lvSlot === c.uid ? 'off' : 'on'; else if (hit('KeyX', 'Delete')) act = 'sell'; else if (hit('KeyB')) act = 'flip'; }
  if (act !== 'sell' && act) m.lsAsk = null;
  if (act === 'on') lvEquip(game, c.uid);
  else if (act === 'off') { pr.deck = pr.deck.filter(u => u !== c.uid); pr.lvSlot = null; game.toast(`${cardName(c)} taken out of the level slot`, '#c9c1a8'); if (game.refreshPlayer) game.refreshPlayer(); game.save(); }
  else if (act === 'sell') lsSell(game, m, c);
  else if (act === 'flip') lvcFlip(c);
}
// DEPTH (2026-11-27, the user: "the menu seems flat"; built from the mock-up they asked for): the numbers sit in a framed,
// sunken panel with small headings, the big card stands on a little wooden stand with a soft glow behind it, and each card of
// the collection sits in its own sunken slot. Still, nothing moves.
function lvcInset(x, y, w, h, r = 5) {
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(10,6,4,0.62)'); g.addColorStop(1, 'rgba(30,20,12,0.45)');
  ctx.fillStyle = g; rrect(ctx, x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,190,100,0.16)'; ctx.beginPath(); ctx.moveTo(x + r, y + h - 0.5); ctx.lineTo(x + w - r, y + h - 0.5); ctx.stroke();
}
// MAGIC-TECHNOLOGY LOOK (2026-11-27, the user: "menu seems flat still"; plan approved with BUILD IT through the home pedestal
// session, in the Goddess's Heart screen's style): an etched circuit with a few sparks and a faint rune-hex lattice behind
// the collection, cards in lit sockets glowing in their own frame colour (the chosen one lifts, with HUD corner brackets),
// the big card on a glowing pedestal with slow faint light rays, the level on a medallion, the other numbers on engraved
// plates with icons, and raised metal buttons. Calm and dim; the cards themselves stay still.
const LVC_INK = {};
// a card's glow colour: read once from its frame picture (heart.js hsFrameInk), else its palette (hsInk)
function lvcInk(c) {
  const th = hsTheme(c); if (LVC_INK[th]) return LVC_INK[th];
  let k = null; try { k = typeof hsFrameInk === 'function' ? hsFrameInk(hsFrameMini(c)) : null; } catch (e) {}
  if (k && k.mid) return (LVC_INK[th] = k.mid);
  return hsInk(c).mid;
}
// the circuit behind the collection: hair-thin right-angled traces with pads, made once from a fixed seed
let LVC_TRACES = null;
function lvcTraces() {
  if (LVC_TRACES) return LVC_TRACES;
  const r = seededRng(4242), P = PAGE_R, out = [];
  for (let n = 0; n < 9; n++) {
    let x = P.x + 8 + r() * (P.w - 16), y = P.y + 30 + r() * (P.h - 40); const pts = [[x, y]];
    for (let k = 0; k < 4; k++) { if (k % 2 === 0) x = Math.max(P.x + 6, Math.min(P.x + P.w - 6, x + (r() - 0.5) * 140)); else y = Math.max(P.y + 26, Math.min(P.y + P.h - 6, y + (r() - 0.5) * 110)); pts.push([Math.round(x) + 0.5, Math.round(y) + 0.5]); }
    out.push(pts);
  }
  return (LVC_TRACES = out);
}
// C9 (2026-11-27): lvcBackdrop() removed here, it was never called.
// HUD corner brackets round a box
function lvcBrackets(x, y, w, h, col, n = 6) {
  ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.beginPath();
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { ctx.moveTo(cx + dx * n, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * n); }
  ctx.stroke();
}
// a raised metal button: the book's button with a drop under it and a bevel over it
// THE THIN-LINE LOOK (the user: "the UI on left and right doesn't match the magic technology look"; from the mock-up they
// approved): dark see-through panels with a thin violet outline and HUD corner brackets, no wood, no gold, no glow
const LVC_V = '#c9a8ff', LVC_VL = '#e6d8ff', LVC_VD = '#b8a8d8';
function lvcFrame(x, y, w, h, bright) {
  ctx.fillStyle = 'rgba(10,6,20,0.72)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = hexA(LVC_V, bright ? 0.95 : 0.45); ctx.lineWidth = bright ? 1 : 0.7; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  lvcBrackets(x - 1.5, y - 1.5, w + 3, h + 3, hexA(LVC_V, 0.95), 5);
}
// a button: the frame (brighter when it is the main one or under the mouse), its colour as a thin line along the bottom, the
// label centred, and its key on a small tag over the top-right corner
function lvcButton(b, now) {
  const hov = mouse.x >= b.x && mouse.x < b.x + b.w && mouse.y >= b.y && mouse.y < b.y + b.h, main = b.primary || hov;
  lvcFrame(b.x, b.y, b.w, b.h, main);
  ctx.fillStyle = b.armed ? '#ff8a8a' : (b.col || LVC_V); ctx.fillRect(b.x + 6, b.y + b.h - 2.5, b.w - 12, 1);
  text(b.label, b.x + b.w / 2, b.y + b.h / 2 + 0.5, main ? '#ffffff' : LVC_VL, typeof fitSize === 'function' ? fitSize(b.label, b.w - 10, 7.5) : 7.5);
  if (b.hint) {
    const kw = textW(b.hint, 6.5) + 6, kx = b.x + b.w - kw - 2, ky = b.y - 5;
    ctx.fillStyle = 'rgba(10,6,20,0.95)'; ctx.fillRect(kx, ky, kw, 9); ctx.strokeStyle = hexA(LVC_V, 0.8); ctx.lineWidth = 0.6; ctx.strokeRect(kx + 0.3, ky + 0.3, kw - 0.6, 8.4);
    text(b.hint, kx + kw / 2, ky + 4.7, LVC_VL, 6.5);
  }
}
// an engraved plate: a recessed strip with a bevel, an icon and a value
function lvcPlate(x, y, w, h, icon, label, val, col) {
  lvcFrame(x, y, w, h, false);
  const b = h - 8, bx = x + 4, by = y + 4, dim = col === '#9a917c';
  ctx.strokeStyle = hexA(LVC_V, 0.7); ctx.lineWidth = 0.7; ctx.strokeRect(bx + 0.5, by + 0.5, b - 1, b - 1);
  lvcIcon(icon, bx + b / 2, by + b / 2, dim ? LVC_VD : col);
  const tx = bx + b + (x + w - (bx + b)) / 2, tw = x + w - (bx + b) - 6;
  text(label, tx, y + 7, LVC_VD, typeof fitSize === 'function' ? fitSize(label, tw, 6) : 6);
  text(val, tx, y + h - 7, dim ? '#cfc4e4' : col, typeof fitSize === 'function' ? fitSize(val, tw, 7) : 7);
}
// the plates' icons, drawn as shapes so they sit exactly in the middle of their box (font glyphs sat a little off)
function lvcIcon(k, x, y, col) {
  if (typeof k === 'function') return k(x, y);
  k = { '⚔': 'kills', '✦': 'power', '◆': 'slot' }[k] || k;   // (the old glyphs, as heart.js still passes them, get the drawn shapes too)
  ctx.save(); ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
  if (k === 'kills') {   // two crossed swords
    for (const s2 of [1, -1]) { ctx.beginPath(); ctx.moveTo(x - 4 * s2, y - 4); ctx.lineTo(x + 4 * s2, y + 4); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + 2 * s2, y + 4.5); ctx.lineTo(x + 4.5 * s2, y + 2); ctx.stroke(); }
  } else if (k === 'power') {   // a four-point star
    ctx.beginPath(); for (let a = 0; a < 8; a++) { const r = a % 2 ? 1.6 : 5, an = -Math.PI / 2 + a * Math.PI / 4; ctx[a ? 'lineTo' : 'moveTo'](x + Math.cos(an) * r, y + Math.sin(an) * r); } ctx.closePath(); ctx.fill();
  } else if (k === 'slot') {   // a diamond
    ctx.beginPath(); ctx.moveTo(x, y - 4.5); ctx.lineTo(x + 4, y); ctx.lineTo(x, y + 4.5); ctx.lineTo(x - 4, y); ctx.closePath(); ctx.fill();
  } else text(String(k), x, y + 0.4, col, 8);
  ctx.restore();
}
// the stage: one dark field over both pages, a faint rune-hex lattice, slow faint rays behind the middle
function lvcStage(now) {
  const S = LVC.S, g = ctx.createRadialGradient(LVC.cx, LVC.cy, 20, LVC.cx, LVC.cy, S.w * 0.62); g.addColorStop(0, '#1e1430'); g.addColorStop(1, '#07040c');
  ctx.fillStyle = g; rrect(ctx, S.x, S.y, S.w, S.h, 6); ctx.fill();
  ctx.strokeStyle = hexA(LVC.col, 0.35); ctx.lineWidth = 1; rrect(ctx, S.x + 0.5, S.y + 0.5, S.w - 1, S.h - 1, 6); ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.rect(S.x + 2, S.y + 2, S.w - 4, S.h - 4); ctx.clip();
  // B16 (2026-11-27): the still lattice is drawn once to its own canvas and stamped; each cell's outline is a ready-made path, and
  // only the cells in the moving bright ring are stroked each frame (it was ~300 hexes built and stroked twice every frame)
  const L = lvcLattice(), wave = now / 70;
  if (L.pic) ctx.drawImage(L.pic, S.x, S.y, S.w, S.h);
  else { ctx.strokeStyle = hexA(LVC.col, 0.07); ctx.lineWidth = 0.6; for (const c of L.cells) ctx.stroke(c.path); }
  ctx.lineWidth = 0.9;
  for (const c of L.cells) {
    const ph = ((c.d - wave) % 110 + 110) % 110, band = Math.max(0, 1 - Math.abs(ph - 55) / 30);
    if (band > 0) { ctx.strokeStyle = `hsla(${c.hue},90%,72%,${0.08 + band * 0.4})`; ctx.stroke(c.path); }
  }
  ctx.restore();
}
// B16: the stage's hex cells (centre distance, hue, outline path) and the faint lattice drawn once at the screen's resolution;
// made again only if the stage, the resolution or the (book-tinted) lattice colour changes
let LVC_LATTICE = null;
function lvcLattice() {
  const S = LVC.S, k = typeof RES === 'number' && RES > 0 ? RES : 1, base = hexA(LVC.col, 0.07);
  const col = typeof BT !== 'undefined' && BT.on && typeof btMap === 'function' ? btMap(base) : base;
  const key = [S.x, S.y, S.w, S.h, LVC.cx, LVC.cy, k, col].join('|');
  if (LVC_LATTICE && LVC_LATTICE.key === key) return LVC_LATTICE;
  const R = 11, hw = R * Math.sqrt(3), cells = [];
  let pic = null, g = null;
  try { pic = document.createElement('canvas'); pic.width = Math.max(1, Math.ceil(S.w * k)); pic.height = Math.max(1, Math.ceil(S.h * k)); g = pic.getContext('2d'); } catch (e) { pic = null; }
  if (g) { g.setTransform(pic.width / S.w, 0, 0, pic.height / S.h, -S.x * pic.width / S.w, -S.y * pic.height / S.h); g.strokeStyle = col; g.lineWidth = 0.6; } else pic = null;
  for (let row = 0, y = S.y; y < S.y + S.h + R; row++, y += R * 1.5) for (let x = S.x + (row % 2 ? hw / 2 : 0); x < S.x + S.w + hw; x += hw) {
    const d = Math.hypot(x - LVC.cx, y - LVC.cy), path = new Path2D();
    for (let a = 0; a < 6; a++) { const an = Math.PI / 6 + a * Math.PI / 3; path[a ? 'lineTo' : 'moveTo'](x + Math.cos(an) * R, y + Math.sin(an) * R); }
    path.closePath();
    if (g) g.stroke(path);
    cells.push({ d, hue: (190 + d * 0.4) % 360, path });
  }
  return (LVC_LATTICE = { key, pic, cells });
}
function lvcMedal(x, y, L, ink) {
  const R = 21;
  ctx.fillStyle = 'rgba(10,6,20,0.85)'; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = hexA(LVC_V, 0.95); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = hexA(LVC_V, 0.45); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(x, y, R - 4, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r2 = i % 6 ? R - 1.6 : R - 3; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * R, y + Math.sin(a) * R); ctx.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2); ctx.stroke(); }
  text('LEVEL', x, y - 6.5, LVC_VD, 5.5); text(String(L), x, y + 4, '#ffffff', L >= 100 ? 9 : L >= 10 ? 11 : 12);
}
// the whole tab
function drawLevelCards(game, m, now) {
  const pr = game.profile, rows = lvcRows(pr), R = rows[m.cur], c = R && R.c, found = rows.filter(r => r.c).length, S = LVC.S, ink = c ? lvcInk(c) : LVC.col;
  lvcStage(now);
  if (c && lvcBackShown(c)) {
    // turned over: its powers, big enough to read, in the middle of the stage
    const KB = LVC.back; drawCardFront(c, KB.x, KB.y, KB.w, KB.h, now, { detail: true });
    text('Tap the card or press B to turn it back', LVC.cx, S.y + S.h - 8, '#d8c8f0', 7);
    { const W = lvcWord('hint', c, { enter: c ? 'level slot' : 'the Soul Altar', col: '#c9c1a8' }); text(lvcHint(W.enter), VW / 2, 350, W.col, 7); }
    return;
  }
  // I2 (batch 5, 2026-11-27): a card not yet yours shows the Soul Altar's path to it here (lvcPath), so this tab is the one home
  const P0 = !c && R ? lvcPath(pr, R.th) : null;
  goldTitle(c ? (HS_NAMES[R.th] || cardName(c)) : P0 && P0.open && R ? (HS_NAMES[R.th] || 'Not found yet') : 'Not found yet', LVC.cx, S.y + 12, 12, now);
  // the chosen card, big, on its pedestal
  const K = LVC.card;
  if (c) {
    // (drawn at the size its words were laid out for, then shrunk as one picture: words never go below their readable
    // size, so drawn small they spilled out of the frame; the user: "words are out the frame")
    { const FW = 124, FH = 186; ctx.save(); ctx.translate(K.x, K.y); ctx.scale(K.w / FW, (K.h - 6) / FH); drawCardFront(c, 0, 0, FW, FH, now, { detail: true }); ctx.restore(); }
  } else { lvcInset(K.x + 8, K.y + 8, K.w - 16, K.h - 16, 6); text('? ? ?', LVC.cx, K.y + K.h / 2, '#8a8270', 12); }
  // the hand: every other level card along the bottom
  rows.forEach((r, i) => {
    if (i === m.cur) return;
    const C = lvcCell(i), slot = r.c && pr.lvSlot === r.c.uid;
    if (r.c) {
      drawTFCard(r.c, C.x, C.y, C.w, C.h, now, {});
      { const W = lvcWord('handLv', r.c, { s: `LV ${r.c.hl.lv || 1}`, col: slot ? '#ffd23f' : LVC.col }); text(W.s, C.x + C.w / 2, lvcLabelY(i), W.col, 6.5); }
      if (slot) { ctx.fillStyle = 'rgba(10,6,16,0.9)'; rrect(ctx, C.px - 15, C.y - 9, 30, 8, 3); ctx.fill(); text('IN SLOT', C.px, C.y - 5, '#ffd23f', 5.5); }
    } else { lvcInset(C.x, C.y, C.w, C.h, 4); text('?', C.px, C.y + C.h / 2, '#6a6458', 10); }
  });
  // left: the level medallion and the numbers
  const L0 = LVC.left;
  if (c) {
    const H = c.hl, L = H.lv || 1, slot = pr.lvSlot === c.uid;
    lvcMedal(L0.x + L0.w / 2, S.y + 50, L, ink);
    lvcPlate(L0.x, S.y + 76, L0.w, 24, 'kills', `KILLS TO LV ${L + 1}`, `${H.k || 0} / ${HSOUL.need(L)}`, '#f0e8d4');
    { const bx = L0.x + 28, bw = L0.w - 34, bar = Math.min(1, (H.k || 0) / HSOUL.need(L)); ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, bx, S.y + 98, bw, 2, 1); ctx.fill(); ctx.fillStyle = LVC_V; rrect(ctx, bx, S.y + 98, Math.max(2, bw * bar), 2, 1); ctx.fill(); }
    { const W = lvcWord('power', c, { icon: 'power', label: 'POWER', val: `x${hsoulPow(L).toFixed(2)}`, col: '#d8c8f0' }); lvcPlate(L0.x, S.y + 104, L0.w, 24, W.icon, W.label, W.val, W.col); }
    { const W = lvcWord('slotVal', c, { s: slot ? 'IN THE LEVEL SLOT' : 'not equipped', col: slot ? '#ffd23f' : '#9a917c', slot }); lvcPlate(L0.x, S.y + 132, L0.w, 24, 'slot', 'SLOT', W.s, W.col); }
    lvcPlate(L0.x, S.y + 160, L0.w, 24, (x, y) => hsInfinity(x, y, 3.4, 0.9, '#7fe8ff'), H.reborn ? `REBORN · ${H.soldSouls} SOULS` : 'REBORN', H.reborn ? `${H.reborn}x · best LV ${H.best}` : 'not yet', H.reborn ? '#6affc0' : '#9a917c');
    { const W = lvcWord('grows', c, { s: 'Grows from kills while it is in the level slot', col: '#d8f4e8' }); text(W.s, LVC.cx, S.y + 189, W.col, 7); }
  } else if (P0) {
    // I2: how to win it, how close you are, its steps and its letter (from the Soul Altar, altar.js soulAltarPaths / lvmail.js)
    const cx0 = L0.x + L0.w / 2, how = P0.open ? P0.how : (P0.hint || 'A path not yet found'), lines = wrap(how, L0.w - 6, 7).slice(0, 4);
    lines.forEach((ln, i) => text(ln, cx0, S.y + 34 + i * 10, '#e8dcc8', 7));
    let y = S.y + 38 + lines.length * 10;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, L0.x + 10, y, L0.w - 20, 4, 2); ctx.fill();
    ctx.fillStyle = P0.ready ? '#ffd860' : LVC.col; rrect(ctx, L0.x + 10, y, Math.max(2, (L0.w - 20) * clamp(P0.f || 0, 0, 1)), 4, 2); ctx.fill();
    y += 12; text(P0.line, cx0, y, '#d8c8f0', fitSize(P0.line, L0.w, 7, 7)); y += 12;
    if (P0.open && P0.steps) for (const [d, s] of P0.steps.slice(0, 4)) { const str = `${d ? '✓' : '○'} ${s}`; text(str, L0.x + 4, y, d ? '#9ff0d0' : '#cfc2e8', 7, 'left'); y += 10; }
    if (typeof lvMailState === 'function' && R) { const ms = lvMailState(pr, R.th); text(`✉ ${ms.line}`, cx0, Math.max(y + 4, S.y + 178), ms.k === 'waiting' ? '#ffd27a' : ms.k === 'got' ? '#9ff0d0' : '#b8aed0', fitSize(`✉ ${ms.line}`, L0.w + 10, 7, 7)); }
  } else {
    text('Keep hunting:', L0.x + L0.w / 2, S.y + 70, '#bcae94', 7); text('this level card', L0.x + L0.w / 2, S.y + 82, '#bcae94', 7); text('is not yours yet', L0.x + L0.w / 2, S.y + 94, '#bcae94', 7);
  }
  // right: how many are found, the buttons, the Goddess's Heart
  const R0 = LVC.right;
  text(`${found} of ${rows.length} found`, R0.x + R0.w / 2, S.y + 38, '#d8c8f0', 7);
  if (c) for (const b of lvcButtons(pr, c, m)) lvcButton(b, now);
  { const AB = !c && R ? lvcAltarBtn(R) : null; if (AB) lvcButton(AB, now); }   // I2: the Soul Altar, for a card not yet yours
  { const HB = lvcHeartBtn(pr); if (HB) lvcButton({ label: "♥ Goddess's Heart", col: HEART.col, primary: true, x: HB.x, y: HB.y, w: HB.w, h: HB.h }, now); }
  text('They grow without end', R0.x + R0.w / 2, S.y + 168, LVC_VD, 7); text('sell one: reborn at LV 1', R0.x + R0.w / 2, S.y + 179, LVC_VD, 7);
  // the Souls burst after a sale (levelsell.js keeps it on m)
  const t = m.lsFx ? now - m.lsFx : 1e9;
  if (c && t < 1400) { const q = t / 1400; ctx.save(); ctx.globalAlpha = 1 - q; ctx.strokeStyle = LSELL.col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(LVC.cx, LVC.cy, 70 * (1 - q) + 10, 0, Math.PI * 2); ctx.stroke(); text(`+${m.lsFxN} Souls`, LVC.cx, LVC.cy - 30 - q * 20, LSELL.col, 10); ctx.restore(); }
  // the hint line of the book (drawInventory has none for this tab; A9: heart.js changes its words through lvcWord 'hint')
  { const W = lvcWord('hint', c, { enter: c ? 'level slot' : 'the Soul Altar', col: '#c9c1a8' }); text(lvcHint(W.enter), VW / 2, 350, W.col, 7); }
}

// ---- the tab in the book: ∞ LEVEL, right after CARDS (nine tabs now, a little narrower, HOME still last)
{
  INV_TABS.splice(INV_TABS.findIndex(t => t.id === 'cards') + 1, 0, { id: 'level', label: '∞ LEVEL', col: LVC.col });
  INV_TAB.w = 55; INV_TABS.forEach((t, i) => { t.x = INV_TAB.x0 + i * (INV_TAB.w + INV_TAB.gap); });
  HOME_BTN.x = INV_TAB.x0 + INV_TABS.length * (INV_TAB.w + INV_TAB.gap); HOME_BTN.w = INV_TAB.w;
  // a click on the stage belongs to the tab: it is held while the book checks its equipment slots (which sit there on other
  // tabs), then given back to this tab, so heart.js's own clicked() checks on these buttons still work
  const ui = updateInventory;
  updateInventory = (game, m, ...a) => {
    LVC.rc = null;
    if (m && m.tab === 'level' && m.open == null && clicked(LVC.S.x, LVC.S.y, LVC.S.w, LVC.S.h)) { LVC.rc = true; mouse.click = false; }
    return ui(game, m, ...a);
  };
  const ub = updateBagTab;
  updateBagTab = (game, m, ...a) => { if (m.tab !== 'level') return ub(game, m, ...a); if (LVC.rc) { mouse.click = true; LVC.rc = null; } return updateLevelCards(game, m); };
  const db = drawBagPage;
  drawBagPage = (game, m, now, ...a) => m.tab === 'level' ? drawLevelCards(game, m, now) : db(game, m, now, ...a);
  const de = drawEquipPage;
  drawEquipPage = (game, m, ...a) => m.tab === 'level' ? undefined : de(game, m, ...a);
  // (drawInventory's own hint line knows no 'level' tab: it would read "undefined", so it is left out)
  const di = drawInventory;
  drawInventory = (game, m, ...a) => {
    if (!m || m.tab !== 'level') return di(game, m, ...a);
    const t0 = text; text = (s, ...b) => typeof s === 'string' && s.startsWith('undefined   ·') ? undefined : t0(s, ...b);
    try { return di(game, m, ...a); } finally { text = t0; }
  };
}

// ---- the CARDS grid and the DECK page (its card strip, the spell picker and the Magic Circuit's list) no longer hold level
// cards (2026-11-27, the user: "i shouldnt be able to equip level cards here"); the card popup reads the same list
{
  const base = cardStacks;
  cardStacks = pr => { const L = base(pr), M = window.GAME && GAME.menu; return M && M.type === 'inv' && (M.tab === 'cards' || M.tab === 'deck') ? L.filter(st => !(st.c && st.c.hl)) : L; };
}

// ---- THE LEVEL CARD TAKES NO DECK PLACE (2026-11-27, the user chose "free the place"). The equipped level card still sits in
// pr.deck (its kills, passives and kind cards all look there: hollowsoul.js, thankyoukind.js, heart.js, lvslot.js), but:
//   - it is always kept LAST in pr.deck (lvNormalize, below),
//   - the deck holds one more card while it is there (A9: DECK_GROW.bonus, deckplus.js, gives the +1),
//   - the Magic Circuit never sees it: while the circuit updates or draws, pr.deck is the deck without it, and it goes back
//     on the end afterwards (a save in between puts it back first, so the save is whole).
const LVD = { off: 0, force: 0, hidden: null };
const lvdIn = pr => !!(pr && pr.deck && pr.deck.some(u => lvIsLevel(pr, u)));
// A9: the explicit bonus hook in place of a getter on DECK_GROW.base (it reads the playing hero, as the getter did)
DECK_GROW.bonus = () => { const pr = window.GAME && GAME.profile; return !LVD.off && (LVD.force || lvdIn(pr)) ? 1 : 0; };
function lvdLast(pr) {
  if (!pr || !pr.deck) return;
  const lv = pr.deck.filter(u => lvIsLevel(pr, u)); if (!lv.length || pr.deck[pr.deck.length - 1] === lv[lv.length - 1] && lv.length === 1) return;
  pr.deck = pr.deck.filter(u => !lvIsLevel(pr, u)).concat(lv);
}
{
  const base = lvNormalize;
  lvNormalize = pr => {
    if (pr && LVD.hidden && pr.deck && !pr.deck.includes(LVD.hidden)) pr.deck.push(LVD.hidden);
    const r = base(pr); lvdLast(pr); return r;
  };
  // equipping one makes room for itself: the deck may hold one more while it does
  const eq = lvEquip;
  lvEquip = (...a) => { LVD.force++; try { return eq(...a); } finally { LVD.force--; } };
}
function lvdHide(pr, fn) {
  const u = pr && pr.deck && pr.deck.find(x => lvIsLevel(pr, x)); if (!u || LVD.hidden) return fn();
  pr.deck = pr.deck.filter(x => x !== u); LVD.hidden = u; LVD.off++;
  try { return fn(); } finally {
    LVD.off--; LVD.hidden = null;
    const d = (pr.deck || []).filter(x => x !== u); if (!pr.lvSlot || pr.lvSlot === u) { d.push(u); pr.lvSlot = u; } pr.deck = d;
  }
}
{
  const uc = updateCircuit;
  updateCircuit = (game, m, ...a) => lvdHide(game.profile, () => uc(game, m, ...a));
  const dc = drawCircuit;
  drawCircuit = (game, m, ...a) => lvdHide(game.profile, () => dc(game, m, ...a));
}

// ---- the Fusion Altar's card grid leaves level cards out too (2026-11-27, the user: "level card shouldn't be in this menu";
// they could never be fused or fed, a pick only said so)
{
  const base = sortedCards;
  sortedCards = pr => { const L = base(pr), M = window.GAME && GAME.menu; return M && M.type === 'fusion' ? L.filter(c => !(c && c.hl)) : L; };
}
