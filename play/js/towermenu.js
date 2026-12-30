'use strict';
// THE TOWER'S PAGE (2026-12-30, the user: "Tower needs its own icon, tower menu needs a way better menu so easy to navigate"; they made the
// tower's picture and picked the layout from mock-ups: _scrapped/2026-12-30_tower_mock). The tower stands on the left with your floors marked on it.
// On the right: pick a start, one big CLIMB button, and four tiles (the dummy test, the merchant, the season board, Odo's notes).
//   What each does is unchanged: tower.js towerRows still lists it, towerfit.js still adds the test and the floor it found.
//   Pictures: assets/ui/tower_menu.png and hud_tower.png, made by _scrapped/2026-12-30_tower_menu/make_tower_art.py from the user's own picture.
const TMU = { x: 24, y: 20, w: 592, h: 322, pic: 'assets/ui/tower_menu.png', icon: 'assets/ui/hud_tower.png', at: { x: 44, y: 66, w: 106, h: 240 }, close: { x: 586, y: 27, w: 22, h: 20 },
  rx: 234, rw: 366, sy: 74, sh: 70, climb: { x: 234, y: 154, w: 366, h: 44 }, ty: 210, th: 52, icons: { fit: 12, board: 120, notes: 133 }, pins: [296, 262, 228, 160, 127] };
img(TMU.pic); img(TMU.icon);
function tmuItems(pr) {
  const rows = towerRows(pr), cp = towerCheckpoint(pr), L = towerOf(pr).fit, S = [], A = abOf(pr);
  for (const r of rows) if (r.floor) { const best = /^Best for you/.test(r.name), at = r.floor === 1 ? 'start' : r.floor === cp ? 'check' : 'fit';
    S.push({ floor: r.floor, k: at, head: at === 'check' ? 'Checkpoint' : at === 'fit' ? 'Best for you' : 'From the start', sub: best && at !== 'fit' ? 'the best for you' : at === 'check' ? 'just under your best' : at === 'fit' ? 'from your dummy test' : 'the whole climb' }); }
  const O = { check: 0, fit: 1, start: 2 }; S.sort((a, b) => O[a.k] - O[b.k]);
  const N = apNotes(pr).length, T = [
    { k: 'fit', name: 'Find my floor', sub: L ? `${fmtN(L.dps)} damage a second` : '10 second test', ic: TMU.icons.fit, on: rows.some(r => r.test) },
    { k: 'merch', name: 'Merchant', sub: A.merch ? `${fmtN(A.jw)} Jewel${A.jw === 1 ? '' : 's'} to spend` : `Opens at Floor ${AB.every}`, ic: goldIcon('jewel'), on: A.merch > 0 },
    { k: 'board', name: 'Season board', sub: `You: Floor ${fmtN(towerTop(pr))}`, ic: TMU.icons.board, on: typeof abBoardMenu === 'function' },
    { k: 'notes', name: 'Odo’s notes', sub: `${N} of ${Object.keys(AP_STORY).length} found`, ic: TMU.icons.notes, on: true }];
  return { S, T };
}
const tmuStart = (i, n) => { const g = 8, w = (TMU.rw - g * (n - 1)) / n; return { x: TMU.rx + i * (w + g), y: TMU.sy, w, h: TMU.sh }; };
const tmuTile = i => ({ x: TMU.rx + (i % 2) * 186, y: TMU.ty + (i >> 1) * 60, w: 180, h: TMU.th });
// the marks on the tower: Floor 1 at the door, your best near the top above the clouds, the others between them in order
function tmuPins(pr, S) {
  const best = towerTop(pr), P = new Map([[1, ['Floor 1', '#ffffff']]]), add = (f, s, c) => { if (f > 1 && !P.has(f)) P.set(f, [s + ' ' + fmtN(f), c]); };
  add(best, 'Best', '#ffd23f'); const c = S.find(s => s.k === 'check'), f = S.find(s => s.k === 'fit'); if (c) add(c.floor, 'Start', '#8fffb0'); if (f) add(f.floor, 'For you', '#9fd8ff'); add(abOf(pr).merch || 0, 'Shop', '#e0c8ff');
  const L = [...P].sort((a, b) => a[0] - b[0]), Y = TMU.pins, n = L.length, slots = n === 5 ? [0, 1, 2, 3, 4] : n === 4 ? [0, 1, 3, 4] : n === 3 ? [0, 2, 4] : n === 2 ? [0, 4] : [0];
  return L.map(([floor, [s, col]], i) => ({ floor, s, col, y: Y[slots[i]] }));
}
updateTowerMenu = (game, m) => {
  const pr = game.profile, { S, T } = tmuItems(pr), k = navInput(), on = b => clicked(b.x, b.y, b.w, b.h), n = S.length; m.pick = clamp(m.pick || 0, 0, n - 1);
  const go = i => { mouse.click = false; const t = T[i]; if (!t.on) { game.toast(t.k === 'merch' ? `The merchants wait on Floor ${AB.every}: climb there once and this opens` : 'Not here', '#e0c8ff'); return; }
    if (t.k === 'board') { game.openMenu(abBoardMenu()); return; } if (t.k === 'notes') { const q = apNotes(pr).length; game.openMenu({ type: 'abnotes', cur: Math.max(0, q - 1), scroll: Math.max(0, q - 6) }); return; }
    const f = abOf(pr).merch; game.closeMenu(); if (t.k === 'fit') fitEnter(game); else { enterTower(game, f, true); abMerchant(game, game.world, true); } };
  const climb = () => { const f = S[m.pick].floor; mouse.click = false; game.closeMenu(); enterTower(game, f); };
  if (k.back || hit('KeyU') || on(TMU.close)) { mouse.click = false; game.closeMenu(); return; }
  if (m.foc == null) {   // (on the starts)
    if (k.l) m.pick = Math.max(0, m.pick - 1); else if (k.r) m.pick = Math.min(n - 1, m.pick + 1); else if (k.d) m.foc = m.pick < n / 2 ? 0 : 1; else if (k.ok) { climb(); return; }
  } else if (k.l) m.foc &= ~1; else if (k.r) m.foc |= 1; else if (k.d) m.foc = Math.min(3, m.foc | 2); else if (k.u) m.foc = m.foc >= 2 ? m.foc - 2 : null; else if (k.ok) { go(m.foc); return; }
  for (let i = 0; i < n; i++) if (on(tmuStart(i, n))) { mouse.click = false; m.foc = null; m.pick = i; return; }
  if (on(TMU.climb)) { climb(); return; }
  for (let i = 0; i < 4; i++) if (on(tmuTile(i))) { m.foc = i; go(i); return; }
};
drawTowerMenu = (game, m, now) => {
  const pr = game.profile, { S, T } = tmuItems(pr), A = abOf(pr), { x, y, w, h } = TMU, n = S.length, pk = clamp(m.pick || 0, 0, n - 1), phone = typeof TOUCH !== 'undefined' && TOUCH.on;
  const plate = (b, on, a = 1) => { ctx.fillStyle = on ? '#4e367a' : hovered(b.x, b.y, b.w, b.h) ? '#382a60' : '#281e46'; rrect(ctx, b.x, b.y, b.w, b.h, 6); ctx.fill(); ctx.strokeStyle = on ? '#ffd23f' : `rgba(160,136,214,${0.65 * a})`; ctx.lineWidth = on ? 1.6 : 1; rrect(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 6); ctx.stroke(); };
  ctx.save(); ctx.fillStyle = 'rgba(6,4,14,0.72)'; ctx.fillRect(0, 0, VW, VH);
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#2c2352'); g.addColorStop(1, '#191230'); ctx.fillStyle = g; rrect(ctx, x, y, w, h, 7); ctx.fill(); ctx.strokeStyle = '#e8be64'; ctx.lineWidth = 1.2; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 7); ctx.stroke();
  goldTitle('ABYSS TOWER', 300, 39, 14, now);
  { const s = `${fmtN(A.sh)} / ${fmtN(AB.jewel)}`, j = fmtN(A.jw), jx = 574 - textW(j, 9), sx = jx - 24 - textW(s, 8);   // (the purse, right against the ✕)
    iconCentered('items', goldIcon('shard'), sx - 9, 37, 13); text(s, sx, 37.5, '#e0d0ff', 8, 'left'); iconCentered('items', goldIcon('jewel'), jx - 9, 37, 13); text(j, jx, 37.5, '#f0e4ff', 9, 'left'); }
  plate(TMU.close, false); text('✕', TMU.close.x + 11, TMU.close.y + 10.5, '#ffffff', 9);
  // the tower and its marks
  plate({ x: 36, y: 34, w: 184, h: 296 }, false); text('YOUR CLIMB', 128, 49, '#ffe9a8', 9);
  const im = img(TMU.pic), P = TMU.at; if (im && im.complete && im.naturalWidth) { ctx.imageSmoothingEnabled = false; ctx.drawImage(im, P.x, P.y, P.w, P.h); }
  const cur = S[pk]; for (const q of tmuPins(pr, S)) { const on = m.foc == null && q.floor === cur.floor;
    ctx.fillStyle = on ? '#3c2c62' : 'rgba(10,6,20,0.92)'; rrect(ctx, 151, q.y - 7.5, 64, 15, 4); ctx.fill(); ctx.strokeStyle = q.col; ctx.lineWidth = on ? 1.6 : 0.8; rrect(ctx, 151.5, q.y - 7, 63, 14, 4); ctx.stroke(); text(q.s, 183, q.y + 0.5, q.col, fitSize(q.s, 58, 7.5, 6)); }
  // where to start
  text(n > 1 ? 'Pick where to start' : 'Your climb starts here', TMU.rx + 2, 64, '#ffffff', 9, 'left');
  S.forEach((s, i) => { const b = tmuStart(i, n), on = i === pk, c = b.x + b.w / 2; plate(b, on); text(s.head, c, b.y + 14, on ? '#ffe9a8' : '#e0d8f4', 8); text(`FLOOR ${fmtN(s.floor)}`, c, b.y + 34, '#ffffff', fitSize(`FLOOR ${fmtN(s.floor)}`, b.w - 10, 14, 9)); text(s.sub, c, b.y + 55, '#d8ccf4', 7.5); });
  { const b = TMU.climb, hov = hovered(b.x, b.y, b.w, b.h), cg = ctx.createLinearGradient(0, b.y, 0, b.y + b.h); cg.addColorStop(0, hov ? '#f8c050' : '#e8a838'); cg.addColorStop(1, hov ? '#c07828' : '#a8641c'); ctx.fillStyle = cg; rrect(ctx, b.x, b.y, b.w, b.h, 7); ctx.fill();
    ctx.strokeStyle = '#ffe9a0'; ctx.lineWidth = 1.4; rrect(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 7); ctx.stroke(); text(`CLIMB FROM FLOOR ${fmtN(cur.floor)}`, b.x + b.w / 2, b.y + b.h / 2 + 0.5, '#ffffff', 15); }
  T.forEach((t, i) => { const b = tmuTile(i); plate(b, m.foc === i, t.on ? 1 : 0.5); ctx.globalAlpha = t.on ? 1 : 0.45; iconCentered('items', t.ic, b.x + 24, b.y + 26, 26); ctx.globalAlpha = 1; text(t.name, b.x + 46, b.y + 19, t.on ? '#ffffff' : '#c0b4dc', 10, 'left'); text(t.sub, b.x + 46, b.y + 35, t.on ? '#d8ccf4' : '#c0b4dc', 8, 'left'); });
  if (!phone) text('Arrows choose · Enter pick · Esc close', VW / 2, 351, '#e8e0f8', 7.5);
  ctx.restore();
};
// the way in on a computer: the tower's own little picture on its pill (a phone has it on a button: touch.js)
{ const base = drawTowerPill; drawTowerPill = (game, now) => {
  const P = TOWER.pill, w = game.world; base(game, now); if (!game.profile || !w || game.menu || w.rift || w.cave || P.x < 0) return; if (typeof unlockedHere === 'function' && !unlockedHere('tower')) return;
  const im = img(TMU.icon); if (!im || !im.complete || !im.naturalWidth) return;
  ctx.save(); ctx.globalAlpha *= P.x < SIDE_FADE.x ? sideFadeAlpha() : 1; ctx.imageSmoothingEnabled = RES < 2; ctx.drawImage(im, P.x + P.w + 1, P.y - 1, im.naturalWidth / 2, im.naturalHeight / 2); ctx.restore();
}; }
