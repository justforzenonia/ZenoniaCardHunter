'use strict';
// THE TOWER'S PAGE (2026-12-30, the user: "Tower needs its own icon, tower menu needs a way better menu so easy to navigate"; the tower's picture is
// theirs). Later that day: "tower menu doesnt blend with the game , mock ups", and they picked C: the game's own brown window with the gold pixel
// corners (ui.js zWindow), gold pixel letters, and each start as a card with a picture of the land that floor is in (mock-ups:
// _scrapped/2026-12-30_tower_look_mocks). The tower stands on the left; a press on a start picks it, a press on the picked one climbs; four tiles below
// (the dummy test, the merchant, the season board, Odo's notes).
//   What each does is unchanged: tower.js towerRows still lists it, towerfit.js still adds the test and the floor it found.
//   Pictures: assets/ui/tower_menu.png and hud_tower.png, made by _scrapped/2026-12-30_tower_menu/make_tower_art.py from the user's own picture;
//   tower_lands.png: the camp of each land of abysstrail.js TRAIL_LANDS, top to bottom, as the game draws it (408x170 of floors 1, 6, 11 … 26).
//   The window ends at x 600: a phone's round BACK and OK buttons begin just after it.
const TMU = { x: 28, y: 16, w: 572, h: 322, pic: 'assets/ui/tower_menu.png', lands: 'assets/ui/tower_lands.png', icon: 'assets/ui/hud_tower.png', box: { x: 42, y: 54, w: 120, h: 268 }, close: { x: 572, y: 27, w: 20, h: 18 },
  rx: 172, rw: 416, sy: 54, sh: 178, ty: 240, th: 39, icons: { fit: 12, board: 120, notes: 133 }, land: { w: 408, h: 170 } };
img(TMU.pic); img(TMU.icon); img(TMU.lands);
function tmuItems(pr) {
  const rows = towerRows(pr), cp = towerCheckpoint(pr), L = towerOf(pr).fit, S = [], A = abOf(pr);
  for (const r of rows) if (r.floor) { const best = /^Best for you/.test(r.name), at = r.floor === 1 ? 'start' : r.floor === cp ? 'check' : 'fit';
    S.push({ floor: r.floor, k: at, head: at === 'check' ? 'Checkpoint' : at === 'fit' ? 'Best for you' : 'From the start', sub: best && at !== 'fit' ? 'the best for you' : at === 'check' ? 'just under your best' : at === 'fit' ? 'from your dummy test' : 'the whole climb' }); }
  const O = { check: 0, fit: 1, start: 2 }; S.sort((a, b) => O[a.k] - O[b.k]);
  const N = apNotes(pr).length, T = [
    { k: 'fit', name: 'Find my floor', sub: L ? `${fmtN(L.dps)} damage a second` : '10 second test', ic: TMU.icons.fit, on: rows.some(r => r.test) },
    { k: 'merch', name: 'Merchant', sub: A.merch ? `${fmtN(A.jw)} Jewel${A.jw === 1 ? '' : 's'} to spend` : `Opens at Floor ${AB.every}`, ic: goldIcon('jewel'), on: A.merch > 0 },
    { k: 'board', name: 'Season board', sub: `You: Floor ${fmtN(towerTop(pr))}`, ic: TMU.icons.board, on: typeof abBoardMenu === 'function' },
    { k: 'notes', name: 'Odo’s notes', sub: `${N} of ${Object.keys(AP_STORY).length} found`, ic: TMU.icons.notes, on: true },
    // (2026-12-31, the user: "we need a way to let people know All stats gained from tower is permanent")
    { k: 'won', name: 'PERMANENT stats', sub: tmWon(pr).length ? 'Yours forever: ' + tmWonLine(pr) : 'Win them in the tower: yours forever', ic: ITEM2_BASE + 933, on: true }];
  return { S, T };
}
const tmuStart = (i, n) => { const g = 4, w = (TMU.rw - g * (n - 1)) / n; return { x: TMU.rx + i * (w + g), y: TMU.sy, w, h: TMU.sh }; };
const tmuTile = i => ({ x: TMU.rx + (i % 3) * 140, y: TMU.ty + (i > 2 ? 42 : 0), w: i === 4 ? 276 : 136, h: TMU.th });   // (three above; the notes and what is yours forever below)
// THE LOOK, for this page and the dummy test's answer (towerfit.js)
const tmuIn = b => clicked(b.x, b.y, b.w, b.h), tmuPhone = () => typeof TOUCH !== 'undefined' && TOUCH.on;
function tmuBox(b, on, line) {   // (a list row of the game's windows)
  ctx.fillStyle = on ? 'rgba(255,215,120,0.18)' : line !== undefined && hovered(b.x, b.y, b.w, b.h) ? 'rgba(255,215,120,0.09)' : 'rgba(255,230,170,0.07)'; rrect(ctx, b.x, b.y, b.w, b.h, 4); ctx.fill();
  if (on || line) { ctx.strokeStyle = on ? '#ffd23f' : 'rgba(201,168,90,0.5)'; ctx.lineWidth = on ? 1 : 0.8; rrect(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 4); ctx.stroke(); }
}
function tmuLand(f, x, y, w, h, sx, sy) {   // (a piece of the picture of floor f's land, one pixel to one pixel)
  const im = img(TMU.lands), L = TMU.land; if (!im || !im.complete || !im.naturalWidth) return; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, sx, sy + (Math.floor((f - 1) / 5) % TRAIL_LANDS.length) * L.h, w, h, x, y, w, h);
}
function tmuKeys(s) { if (!tmuPhone()) text(s, VW / 2, 350, '#e8dcc0', 7.5); }
updateTowerMenu = (game, m) => {
  const pr = game.profile, { S, T } = tmuItems(pr), k = navInput(), on = tmuIn, n = S.length; m.pick = clamp(m.pick || 0, 0, n - 1);
  const go = i => { mouse.click = false; const t = T[i]; if (!t.on) { game.toast(t.k === 'merch' ? `The merchants wait on Floor ${AB.every}: climb there once and this opens` : 'Not here', '#e0c8ff'); return; }
    if (t.k === 'board') { game.openMenu(abBoardMenu()); return; } if (t.k === 'won') { game.openMenu({ type: 'abwon', cur: 0, scroll: 0 }); return; } if (t.k === 'notes') { const q = apNotes(pr).length; game.openMenu({ type: 'abnotes', cur: Math.max(0, q - 1), scroll: Math.max(0, q - 6) }); return; }
    const f = abOf(pr).merch; game.closeMenu(); if (t.k === 'fit') fitEnter(game); else { enterTower(game, f, true); abMerchant(game, game.world, true); } };
  const climb = () => { const f = S[m.pick].floor; mouse.click = false; game.closeMenu(); enterTower(game, f); };
  if (k.back || hit('KeyU') || on(TMU.close)) { mouse.click = false; game.closeMenu(); return; }
  if (m.foc == null) {   // (on the starts)
    if (k.l) m.pick = Math.max(0, m.pick - 1); else if (k.r) m.pick = Math.min(n - 1, m.pick + 1); else if (k.d) m.foc = 0; else if (k.ok) { climb(); return; }
  } else if (k.l) m.foc = Math.max(m.foc > 2 ? 3 : 0, m.foc - 1); else if (k.r) m.foc = Math.min(m.foc > 2 ? 4 : 2, m.foc + 1); else if (k.d) m.foc = m.foc > 2 ? m.foc : m.foc ? 4 : 3; else if (k.u) m.foc = m.foc > 2 ? m.foc - 3 : null; else if (k.ok) { go(m.foc); return; }
  for (let i = 0; i < n; i++) if (on(tmuStart(i, n))) { mouse.click = false; const same = m.foc == null && m.pick === i; m.foc = null; m.pick = i; if (same) climb(); return; }   // (the picked one: climb)
  for (let i = 0; i < T.length; i++) if (on(tmuTile(i))) { m.foc = i; go(i); return; }
};
drawTowerMenu = (game, m, now) => {
  const pr = game.profile, { S, T } = tmuItems(pr), A = abOf(pr), n = S.length, pk = clamp(m.pick || 0, 0, n - 1), top = towerTop(pr);
  ctx.save(); zOpen(); goldTitle('ABYSS TOWER', 46 + textW('ABYSS TOWER', 19) / 2, 34, 19, now);
  { const s = `${fmtN(A.sh)} / ${fmtN(AB.jewel)}`, j = fmtN(A.jw), jx = 562 - textW(j, 9), sx = jx - 24 - textW(s, 8);   // (the purse, right against the ✕)
    iconCentered('items', goldIcon('shard'), sx - 9, 34, 13); text(s, sx, 34.5, '#ffe9a8', 8, 'left'); iconCentered('items', goldIcon('jewel'), jx - 9, 34, 13); text(j, jx, 34.5, '#ffe9a8', 9, 'left'); }
  text('✕', TMU.close.x + 10, TMU.close.y + 7.5, '#ffe9a8', 12);
  const B = TMU.box, im = img(TMU.pic); if (im && im.complete && im.naturalWidth) { ctx.imageSmoothingEnabled = false; ctx.drawImage(im, B.x + 7, B.y + 10, 106, 240); }
  { const s = top > 0 ? `Best: Floor ${fmtN(top)}` : 'Your climb'; text(s, B.x + B.w / 2, B.y + 259, '#ffd23f', fitSize(s, B.w - 10, 8, 7)); }
  // the starts
  S.forEach((s, i) => { const b = tmuStart(i, n), on = i === pk, c = b.x + b.w / 2, pw = b.w - 8, f = `FLOOR ${fmtN(s.floor)}`;
    ctx.fillStyle = on ? '#4a3018' : hovered(b.x, b.y, b.w, b.h) ? '#2e1d11' : '#1a100a'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.save(); if (!on) ctx.globalAlpha *= 0.8; tmuLand(s.floor, b.x + 4, b.y + 4, pw, 118, Math.min(50, TMU.land.w - pw), 10); ctx.restore();
    ctx.strokeStyle = on ? '#ffd23f' : 'rgba(201,168,90,0.55)'; ctx.lineWidth = on ? 1.6 : 0.9; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
    text(f, c, b.y + 136, on ? '#ffe9a8' : '#f4ecd8', fitSize(f, b.w - 12, 12, 8)); text(s.head, c, b.y + 151, on ? '#ffd23f' : '#e8dcc0', 8.5); if (on) goldTitle('▶ CLIMB', c, b.y + 166, 10, now); else text(s.sub, c, b.y + 165.5, '#e0d4bc', 7.5); });
  T.forEach((t, i) => { const b = tmuTile(i); tmuBox(b, m.foc === i, false); ctx.save(); if (!t.on) ctx.globalAlpha *= 0.5; iconCentered('items', t.ic, b.x + 20, b.y + 19.5, 22); ctx.restore(); textIn(b.w - 40, t.name, b.x + 36, b.y + 13.5, t.on ? '#ffe9a8' : '#c8bca0', 9.5, 'left'); textIn(b.w - 46, t.sub, b.x + 36, b.y + 27, t.on ? t.k === 'won' ? '#b4ec8a' : '#e0d4bc' : '#c8bca0', 8, 'left'); });
  tmuKeys(m.foc == null ? 'Arrows choose · Enter climb · Esc close' : 'Arrows choose · Enter pick · Esc close'); ctx.restore();
};
// the way in on a computer: the tower's own little picture on its pill (a phone has it on a button: touch.js)
{ const base = drawTowerPill; drawTowerPill = (game, now) => {
  const P = TOWER.pill, w = game.world; base(game, now); if (!game.profile || !w || game.menu || w.rift || w.cave || P.x < 0) return; if (typeof unlockedHere === 'function' && !unlockedHere('tower')) return;
  const im = img(TMU.icon); if (!im || !im.complete || !im.naturalWidth) return;
  ctx.save(); ctx.globalAlpha *= P.x < SIDE_FADE.x ? sideFadeAlpha() : 1; ctx.imageSmoothingEnabled = RES < 2; ctx.drawImage(im, P.x + P.w + 1, P.y - 1, im.naturalWidth / 2, im.naturalHeight / 2); ctx.restore();
}; }
