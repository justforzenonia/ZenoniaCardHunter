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
// THE DISPLAY CABINET (2026-12-03, the user: choosing level cards "doesn't feel right"; of four ideas they took the cabinet,
// "keep the aesthetic", mock-ups tools/art/levelcab/mockups/). Every level card stands in its own glass case, five to a shelf,
// two shelves (more shelves scroll); the chosen case lifts its card, unfound ones are dark silhouettes. On the right: the
// chosen card big, its level medallion and plates, its buttons, and the LEVEL SLOT well below showing what is in the slot;
// equipping flies the card out of its case into the well.
LVC.cab = { x: LVC.S.x + 8, y: LVC.S.y + 8, cols: 5, shelves: 2, cw: 56, ch: 92, gx: 6, gy: 10 };
LVC.cab.w = LVC.cab.cols * LVC.cab.cw + (LVC.cab.cols - 1) * LVC.cab.gx + 24;
LVC.cab.h = LVC.cab.shelves * LVC.cab.ch + (LVC.cab.shelves - 1) * LVC.cab.gy + 40;
LVC.rx = LVC.cab.x + LVC.cab.w + 10; LVC.rw = LVC.S.x + LVC.S.w - 8 - LVC.rx;
// the chosen card, big, at the top of the right side (its plates beside it), and the slot well at the bottom
LVC.card = { x: LVC.rx + 4, y: LVC.S.y + 26, w: 92, h: 138 };
LVC.cx = LVC.card.x + LVC.card.w / 2; LVC.cy = LVC.card.y + LVC.card.h / 2;
LVC.plates = { x: LVC.card.x + LVC.card.w + 8, w: LVC.rx + LVC.rw - (LVC.card.x + LVC.card.w + 8) };
LVC.btnY = LVC.card.y + LVC.card.h + 16;
LVC.well = { x: LVC.rx, y: LVC.S.y + 224, w: LVC.rw, h: 40 };
LVC.back = { x: LVC.S.x + LVC.S.w / 2 - 80, y: LVC.S.y + 6, w: 160, h: 242 };   // turned over, bigger, over the stage
LVC.left = { x: LVC.plates.x, w: LVC.plates.w }; LVC.right = { x: LVC.rx, w: LVC.rw };
// (LVC.P was the old full-screen page's frame; kept only so code that still reads LVC.P.y does not break. Use lvcLabelY.)
LVC.P = { x: 0, y: -10000, w: 0, h: 0 };
// THE GODDESS'S HEART BUTTON (the user: "still don't see a menu to take you to the Goddess's Heart"): under the buttons once
// you own the Heart (heart.js)
function lvcHeartBtn(pr) {
  if (typeof heartMenu !== 'function' || typeof HEART === 'undefined') return null;
  const c = lvcOwned(pr).find(x => hsTheme(x) === 'heart'); if (!c) return null;
  return { c, x: LVC.rx, y: LVC.btnY + 24, w: LVC.rw, h: 18 };
}
const lvcBackShown = c => !!(c && HS_VIEW && HS_VIEW.uid === c.uid && HS_VIEW.back);
const lvcOwned = pr => (pr.cards || []).filter(c => c && c.hl);
function lvcRows(pr) {
  const own = lvcOwned(pr), seen = new Set();
  const rows = Object.keys(HS_NAMES).map(th => { const c = own.find(x => hsTheme(x) === th); if (c) seen.add(c); return { th, c }; });
  for (const c of own) if (!seen.has(c)) rows.push({ th: hsTheme(c), c });
  return rows;
}
// the first shelf shown (more than two shelves of cards: the cabinet scrolls a shelf at a time to keep the chosen case in view)
function lvcTop(m, n) {
  const B = LVC.cab, last = Math.max(0, Math.ceil(n / B.cols) - B.shelves), sh = Math.floor((m.cur || 0) / B.cols);
  let t = m.cabTop || 0; if (sh < t) t = sh; if (sh >= t + B.shelves) t = sh - B.shelves + 1;
  return (m.cabTop = Math.max(0, Math.min(last, t)));
}
// a card's glass case in the cabinet (null when its shelf is scrolled out of view); px / py its middle
function lvcCell(i) {
  const B = LVC.cab, M = window.GAME && GAME.menu, top = M && M.tab === 'level' ? (M.cabTop || 0) : 0;
  const col = i % B.cols, sh = Math.floor(i / B.cols) - top; if (sh < 0 || sh >= B.shelves) return null;
  const x = B.x + 12 + col * (B.cw + B.gx), y = B.y + 26 + sh * (B.ch + B.gy);
  return { x, y, w: B.cw, h: B.ch, px: x + B.cw / 2, py: y + (B.ch - 14) / 2 };
}
// the card standing in a case (a little lifted when chosen)
const lvcCaseCard = (C, on) => ({ x: C.x + (C.w - 44) / 2, y: C.y + 6 - (on ? 4 : 0), w: 44, h: 62 });
// the page, opened on the first card you have (heart.js sets .cur after)
function levelCardsMenu() { const pr = window.GAME && GAME.profile, rows = pr ? lvcRows(pr) : [], I = inventoryMenu(); I.tab = 'level'; I.cur = Math.max(0, rows.findIndex(r => r.c)); I.touched = true; return I; }
// the buttons down the right of the stage: the level slot, sell, turn the card
function lvcButtons(pr, c, m) {
  // (the cabinet: three side by side under the chosen card)
  const bw = (LVC.rw - 8) / 3, y = LVC.btnY, at = i => LVC.rx + i * (bw + 4), B = [];
  if (!c) return B;
  const on = pr.lvSlot === c.uid, n = lsWorth(c), ok = (c.hl.lv || 1) >= LSELL.minLv, armed = ok && lsArmed(m, c);
  B.push({ label: on ? 'Take out' : 'Equip', act: on ? 'off' : 'on', col: on ? '#ffb88a' : LV.col, primary: !on, hint: 'Enter', x: at(0), y, w: bw, h: 18 });
  B.push({ label: !ok ? `Sell: LV ${LSELL.minLv}+` : armed ? `Again: +${n}` : `Sell: ${n}`, act: 'sell', col: LSELL.col, armed, primary: armed, hint: 'X', x: at(1), y, w: bw, h: 18 });
  B.push({ label: HS_VIEW && HS_VIEW.uid === c.uid && HS_VIEW.back ? 'Turn back' : 'Turn', act: 'flip', col: '#ffe9a8', hint: 'B', x: at(2), y, w: bw, h: 18 });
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
  return { label: 'Soul Altar: its path', act: 'altar', col: '#d8c8ff', primary: true, hint: 'Enter', x: LVC.rx, y: LVC.btnY, w: LVC.rw, h: 18 };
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
  // (the cabinet: left / right along the shelves, up / down a shelf)
  const cols = LVC.cab.cols;
  if (k.l) m.cur = (m.cur + n - 1) % n; if (k.r) m.cur = (m.cur + 1) % n;
  if (k.u && m.cur - cols >= 0) m.cur -= cols; if (k.d) m.cur = Math.min(n - 1, m.cur + cols);
  lvcTop(m, n);
  // the Goddess's Heart button: straight to her screen (set in her slot first, as heart.js does)
  const HB = lvcHeartBtn(pr);
  if (HB && !lvcBackShown(rows[m.cur] && rows[m.cur].c) && clicked(HB.x, HB.y, HB.w, HB.h)) {
    if (pr.heartSlot !== HB.c.uid) heartSet(game, HB.c);
    const H = heartMenu(); H.from = 'lvcards'; H.lvCur = m.cur; H.backTab = m.backTab; H.zBack = m.zBack; HS_VIEW = null; game.closeMenu(); game.openMenu(H); return;
  }
  // a tap on a case chooses it; a second tap on the chosen case puts its card in the level slot (taking it out stays on the
  // button and Enter, so a careless double tap never takes it back out)
  let again = false;
  if (!lvcBackShown(rows[m.cur] && rows[m.cur].c)) {
    let pick = -1;
    rows.forEach((r, i) => { const C = lvcCell(i); if (C && clicked(C.x - 2, C.y - 2, C.w + 4, C.h + 2)) pick = i; });
    if (pick >= 0 && pick !== m.cur) m.cur = pick; else if (pick >= 0) again = true;
  }
  if (m.cur !== n0) { m.lsAsk = null; HS_VIEW = null; lvcTop(m, n); return; }
  const c = rows[m.cur] && rows[m.cur].c;
  if (again && c && !(c.hl && c.hl.theme === 'heart')) { m.lsAsk = null; if (pr.lvSlot !== c.uid) lvcOn(game, m, c); return; }
  if (!c) { const AB = rows[m.cur] && lvcAltarBtn(rows[m.cur]); if (AB && (k.ok || clicked(AB.x, AB.y, AB.w, AB.h))) lvcOpenAltar(game, m, rows[m.cur].th); return; }   // I2
  let act = null;
  // (turned over, the card fills the middle of the stage: a tap on it turns it back, and the buttons are hidden)
  if (lvcBackShown(c)) { const KB = LVC.back; if (clicked(KB.x, KB.y, KB.w, KB.h)) act = 'flip'; }
  else { for (const b of lvcButtons(pr, c, m)) if (clicked(b.x, b.y, b.w, b.h)) act = b.act; const K = LVC.card; if (!act && clicked(K.x, K.y, K.w, K.h)) act = 'flip'; }
  if (!act) { if (k.ok) act = pr.lvSlot === c.uid ? 'off' : 'on'; else if (hit('KeyX', 'Delete')) act = 'sell'; else if (hit('KeyB')) act = 'flip'; }
  if (act !== 'sell' && act) m.lsAsk = null;
  if (act === 'on') lvcOn(game, m, c);
  else if (act === 'off') lvcOff(game, c);
  else if (act === 'sell') lsSell(game, m, c);
  else if (act === 'flip') lvcFlip(c);
}
// into the level slot: the card flies out of its case into the LEVEL SLOT well (LVC.fly, drawn by drawLevelCards)
function lvcOn(game, m, c) {
  if (!lvEquip(game, c.uid)) return;
  const rows = lvcRows(game.profile), i = rows.findIndex(r => r.c === c), C = i >= 0 ? lvcCell(i) : null;
  LVC.fly = { c, t0: performance.now(), from: C ? lvcCaseCard(C, true) : { ...LVC.card } };
}
function lvcOff(game, c) {
  const pr = game.profile; pr.deck = pr.deck.filter(u => u !== c.uid); pr.lvSlot = null; LVC.fly = null;
  game.toast(`${cardName(c)} taken out of the level slot`, '#c9c1a8'); if (game.refreshPlayer) game.refreshPlayer(); game.save();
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
// the whole tab: the cabinet on the left, the chosen card and its slot on the right
function drawLevelCards(game, m, now) {
  const pr = game.profile, rows = lvcRows(pr), R = rows[m.cur], c = R && R.c, found = rows.filter(r => r.c).length, S = LVC.S, ink = c ? lvcInk(c) : LVC.col;
  lvcStage(now);
  if (c && lvcBackShown(c)) {
    // turned over: its powers, big enough to read, in the middle of the stage
    const KB = LVC.back; drawCardFront(c, KB.x, KB.y, KB.w, KB.h, now, { detail: true });
    text('Tap the card or press B to turn it back', S.x + S.w / 2, S.y + S.h - 8, '#d8c8f0', 7);
    { const W = lvcWord('hint', c, { enter: 'level slot', col: '#c9c1a8' }); text(lvcHint(W.enter), VW / 2, 350, W.col, 7); }
    return;
  }
  lvcCabinet(pr, rows, m, now, found);
  // ---- the right side
  const RX = LVC.rx, RW = LVC.rw, K = LVC.card, P0 = !c && R ? lvcPath(pr, R.th) : null;
  goldTitle(c ? (HS_NAMES[R.th] || cardName(c)) : P0 && P0.open && R ? (HS_NAMES[R.th] || 'Not found yet') : 'Not found yet', RX + RW / 2, S.y + 12, 11, now);
  const fly = LVC.fly && now - LVC.fly.t0 < LVC.flyMs ? LVC.fly : null;
  if (c) {
    // (2026-12-30, the user: "easy to read": the full card shrunk to this size had letters 5 px tall. It wears its small frame here, whose four
    // numbers are big, and the next power and the passive stand in two lines of their own under the buttons. B still turns it for all its powers)
    drawTFCard(c, K.x, K.y, K.w, K.h, now, {});
    { const next = hsLadder(c).find(([lv]) => lv > (c.hl.lv || 1)), pv = cardPassives(c)[0], v = pv ? (PASSIVES[pv.id].fmt(passiveValue(pv.id, pv.tier) * (pv.mul || 1)).match(/[\d.]+%?/) || [''])[0] : '';
      textIn(RW - 4, next ? `Next, LV ${next[0]}: ${next[1]}` : 'More power every level', RX + RW / 2, LVC.btnY + 26, '#f0e8d4', 7);
      if (pv) textIn(RW - 4, `${pv.trait || PASSIVES[pv.id].name} ${v}`, RX + RW / 2, LVC.btnY + 37, '#ffd98a', 7); }
    const H = c.hl, L = H.lv || 1, slot = pr.lvSlot === c.uid, PX = LVC.plates.x, PW = LVC.plates.w;
    lvcMedal(PX + PW / 2, K.y + 21, L, ink);
    lvcPlate(PX, K.y + 46, PW, 22, 'kills', `KILLS TO LV ${L + 1}`, `${H.k || 0} / ${HSOUL.need(L)}`, '#f0e8d4');
    { const bx = PX + 24, bw = PW - 28, bar = Math.min(1, (H.k || 0) / HSOUL.need(L)); ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, bx, K.y + 66, bw, 2, 1); ctx.fill(); ctx.fillStyle = LVC_V; rrect(ctx, bx, K.y + 66, Math.max(2, bw * bar), 2, 1); ctx.fill(); }
    { const W = lvcWord('power', c, { icon: 'power', label: 'POWER', val: `x${hsoulPow(L).toFixed(2)}`, col: '#d8c8f0' }); lvcPlate(PX, K.y + 72, PW, 22, W.icon, W.label, W.val, W.col); }
    { const W = lvcWord('slotVal', c, { s: slot ? 'IN THE SLOT' : 'not equipped', col: slot ? '#ffd23f' : '#9a917c', slot }); lvcPlate(PX, K.y + 98, PW, 22, 'slot', 'SLOT', W.s, W.col); }
    lvcPlate(PX, K.y + 124, PW, 22, (x, y) => hsInfinity(x, y, 3.4, 0.9, '#7fe8ff'), H.reborn ? `REBORN · ${H.soldSouls}` : 'REBORN', H.reborn ? `${H.reborn}x · best ${H.best}` : 'not yet', H.reborn ? '#6affc0' : '#9a917c');
    for (const b of lvcButtons(pr, c, m)) lvcButton(b, now);
  } else if (K) {
    // not found yet: a dark silhouette, and the Soul Altar's path to it (altar.js soulAltarPaths / lvmail.js)
    ctx.fillStyle = '#0b0714'; rrect(ctx, K.x, K.y, K.w, K.h, 6); ctx.fill(); ctx.strokeStyle = hexA(LVC_V, 0.3); ctx.lineWidth = 0.8; rrect(ctx, K.x + 0.5, K.y + 0.5, K.w - 1, K.h - 1, 6); ctx.stroke();
    text('? ? ?', K.x + K.w / 2, K.y + K.h / 2, '#6a5a8a', 12);
    const PX = LVC.plates.x, PW = LVC.plates.w;
    if (P0) {
      const how = P0.open ? P0.how : (P0.hint || 'A path not yet found'), lines = wrap(how, PW, 7).slice(0, 6);
      lines.forEach((ln, i) => text(ln, PX, K.y + 6 + i * 10, '#e8dcc8', 7, 'left'));
      let y = K.y + 12 + lines.length * 10;
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, PX, y, PW, 4, 2); ctx.fill();
      ctx.fillStyle = P0.ready ? '#ffd860' : LVC.col; rrect(ctx, PX, y, Math.max(2, PW * clamp(P0.f || 0, 0, 1)), 4, 2); ctx.fill();
      y += 12; text(P0.line, PX, y, '#d8c8f0', fitSize(P0.line, PW, 7, 7), 'left'); y += 12;
      if (P0.open && P0.steps) for (const [d, s2] of P0.steps.slice(0, 3)) { const str = `${d ? '✓' : '○'} ${s2}`; text(str, PX, y, d ? '#9ff0d0' : '#cfc2e8', fitSize(str, PW, 7, 7), 'left'); y += 10; }
      if (typeof lvMailState === 'function' && R) { const ms = lvMailState(pr, R.th); text(`✉ ${ms.line}`, RX, K.y + K.h + 6, ms.k === 'waiting' ? '#ffd27a' : ms.k === 'got' ? '#9ff0d0' : '#b8aed0', fitSize(`✉ ${ms.line}`, RW, 7, 7), 'left'); }
    } else { text('Keep hunting:', PX, K.y + 10, '#bcae94', 7, 'left'); text('this level card', PX, K.y + 22, '#bcae94', 7, 'left'); text('is not yours yet', PX, K.y + 34, '#bcae94', 7, 'left'); }
    { const AB = R ? lvcAltarBtn(R) : null; if (AB) lvcButton(AB, now); }
  }
  { const HB = lvcHeartBtn(pr); if (HB) lvcButton({ label: "♥ Goddess's Heart", col: HEART.col, primary: true, x: HB.x, y: HB.y, w: HB.w, h: HB.h }, now); }
  // the LEVEL SLOT well: what is in the slot now (a card flying into it lands there)
  { const Wl = LVC.well, sc = typeof lvCard === 'function' ? lvCard(pr) : null;
    lvcFrame(Wl.x, Wl.y, Wl.w, Wl.h, !!fly);
    text(`LEVEL SLOT · key ${LV.label}`, Wl.x + 8, Wl.y + 9, LVC_VD, 7, 'left');
    if (sc && !fly) { drawTFCard(sc, Wl.x + Wl.w - 30, Wl.y + 3, 24, 34, now, {}); const nm = HS_NAMES[hsTheme(sc)] || cardName(sc); text(nm, Wl.x + 8, Wl.y + 26, '#ffd23f', fitSize(nm, Wl.w - 44, 8, 7), 'left'); }
    else if (!sc) text('empty: choose a card and press Enter', Wl.x + 8, Wl.y + 26, '#9a917c', 7, 'left'); }
  // the card flying out of its case into the well, a little arc up and a ring when it lands
  if (fly) {
    const q = Math.min(1, (now - fly.t0) / LVC.flyMs), e = 1 - Math.pow(1 - q, 3), A = fly.from, Wl = LVC.well, B = { x: Wl.x + Wl.w - 30, y: Wl.y + 3, w: 24, h: 34 };
    const x = A.x + (B.x - A.x) * e, y = A.y + (B.y - A.y) * e - Math.sin(Math.PI * e) * 26, w = A.w + (B.w - A.w) * e, h = A.h + (B.h - A.h) * e;
    ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = lvcInk(fly.c); ctx.fillRect(x - 2, y + h - 1, w + 4, 2); ctx.restore();
    drawTFCard(fly.c, x, y, w, h, now, {});
  } else if (LVC.fly && now - LVC.fly.t0 < LVC.flyMs + 380) {
    const q = (now - LVC.fly.t0 - LVC.flyMs) / 380, Wl = LVC.well, cx = Wl.x + Wl.w - 18, cy = Wl.y + 20;
    ctx.save(); ctx.globalAlpha = 1 - q; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, 10 + q * 16, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  // the Souls burst after a sale (levelsell.js keeps it on m)
  const t = m.lsFx ? now - m.lsFx : 1e9;
  if (t < 1400) { const q = t / 1400; ctx.save(); ctx.globalAlpha = 1 - q; ctx.strokeStyle = LSELL.col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(LVC.cx, LVC.cy, 70 * (1 - q) + 10, 0, Math.PI * 2); ctx.stroke(); text(`+${m.lsFxN} Souls`, LVC.cx, LVC.cy - 30 - q * 20, LSELL.col, 10); ctx.restore(); }
  // the hint line of the book (drawInventory has none for this tab; A9: heart.js changes its words through lvcWord 'hint')
  { const W = lvcWord('hint', c, { enter: c ? 'level slot' : 'the Soul Altar', col: '#c9c1a8' }); text(lvcHint(W.enter), VW / 2, 350, W.col, 7); }
}
LVC.flyMs = 520;
// the cabinet: a thin-line frame with corner brackets and a header plate, two lit glass shelves, one case per level card
function lvcCabinet(pr, rows, m, now, found) {
  const B = LVC.cab, n = rows.length, top = lvcTop(m, n), more = Math.ceil(n / B.cols) > B.shelves;
  lvcFrame(B.x, B.y, B.w, B.h, true);
  { const hw = 144, hx = B.x + B.w / 2 - hw / 2;
    ctx.fillStyle = 'rgba(10,6,20,0.92)'; ctx.fillRect(hx, B.y - 7, hw, 14); ctx.strokeStyle = hexA(LVC_V, 0.9); ctx.lineWidth = 0.8; ctx.strokeRect(hx + 0.5, B.y - 6.5, hw - 1, 13);
    text(`LEVEL CARD CABINET · ${found} / ${n}`, B.x + B.w / 2, B.y + 0.5, LVC_VL, 7); }
  for (let r = 0; r < B.shelves; r++) {
    const y = B.y + 26 + r * (B.ch + B.gy) + B.ch;
    ctx.fillStyle = 'rgba(40,24,70,0.75)'; ctx.fillRect(B.x + 6, y, B.w - 12, 4);
    ctx.fillStyle = hexA(LVC_V, 0.8); ctx.fillRect(B.x + 6, y, B.w - 12, 0.8);
  }
  rows.forEach((row, i) => {
    const C = lvcCell(i); if (!C) return;
    const on = i === m.cur, slot = row.c && pr.lvSlot === row.c.uid, gh = C.h - 14, flying = LVC.fly && LVC.fly.c === row.c && now - LVC.fly.t0 < LVC.flyMs;
    // the glass case and a soft sheen across it
    ctx.fillStyle = on ? 'rgba(120,90,200,0.16)' : 'rgba(90,70,160,0.08)'; ctx.fillRect(C.x, C.y, C.w, gh);
    ctx.strokeStyle = hexA(LVC_V, on ? 1 : 0.4); ctx.lineWidth = on ? 1 : 0.7; ctx.strokeRect(C.x + 0.5, C.y + 0.5, C.w - 1, gh - 1);
    ctx.save(); ctx.beginPath(); ctx.rect(C.x, C.y, C.w, gh); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(C.x + 6, C.y + gh + 14); ctx.lineTo(C.x + C.w, C.y + 10); ctx.stroke();
    ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(C.x + 16, C.y + gh + 14); ctx.lineTo(C.x + C.w + 10, C.y + 10); ctx.stroke(); ctx.restore();
    const K = lvcCaseCard(C, on);
    if (row.c) {
      if (!flying) {
        if (on) { ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = lvcInk(row.c); ctx.fillRect(K.x - 2, K.y + K.h + 1, K.w + 4, 2); ctx.restore(); }
        drawTFCard(row.c, K.x, K.y, K.w, K.h, now, {});
      }
      const W = lvcWord('handLv', row.c, { s: `LV ${row.c.hl.lv || 1}`, col: slot ? '#ffd23f' : LVC_VL });
      text(W.s, C.x + C.w / 2, C.y + C.h - 6, W.col, fitSize(W.s, C.w + 4, 7, 7));
      if (slot) { ctx.fillStyle = 'rgba(10,6,16,0.92)'; ctx.fillRect(C.x + C.w / 2 - 18, C.y - 5, 36, 10); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 0.6; ctx.strokeRect(C.x + C.w / 2 - 17.5, C.y - 4.5, 35, 9); text('IN SLOT', C.x + C.w / 2, C.y + 0.5, '#ffd23f', 7); }
    } else {
      // not found yet: a dark silhouette
      ctx.fillStyle = '#0b0714'; rrect(ctx, K.x, K.y, K.w, K.h, 3); ctx.fill();
      ctx.strokeStyle = hexA(LVC_V, 0.25); ctx.lineWidth = 0.7; rrect(ctx, K.x + 0.5, K.y + 0.5, K.w - 1, K.h - 1, 3); ctx.stroke();
      text('?', K.x + K.w / 2, K.y + K.h / 2, '#6a5a8a', 12); text('not found', C.x + C.w / 2, C.y + C.h - 6, '#8a7aa8', 7);
    }
    if (on) lvcBrackets(C.x - 2, C.y - 2, C.w + 4, gh + 4, LVC_VL, 5);
  });
  // more shelves than fit: small arrows at the cabinet's right edge
  if (more) {
    const last = Math.ceil(n / B.cols) - B.shelves;
    if (top > 0) text('▲', B.x + B.w - 8, B.y + 18, LVC_VL, 7);
    if (top < last) text('▼', B.x + B.w - 8, B.y + B.h - 10, LVC_VL, 7);
  }
  { const W = lvcWord('grows', rows[m.cur] && rows[m.cur].c, { s: 'They grow from kills while in the level slot, without end', col: '#d8f4e8' }); text(W.s, B.x + B.w / 2, B.y + B.h + 12, W.col, 7); }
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
