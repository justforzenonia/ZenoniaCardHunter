'use strict';
// THE ROAD HOME (2026-11-30, the user's list, then BUILD IT):
//   2 "All menus are shown with out unlocking in the hub just show what lvl they need to be": TRAINING was taken off the hub until
//     Lv 3 (endgaterows.js); now it stays on the hub, dimmed with its level like SUMMON and RANKED (pvp.js hubTile draws the
//     'LOCKED · OPENS AT Lv N' plate), and choosing it says when it opens (unlocks.js HUB_LOCK).
//   3 "Easier menu for back home": going home took the bag, its HOME tab, then a row. The pause menu (Esc, or ☰ Menu) now has
//     GO HOME right under RESUME: one choice, straight to your house (your home point, towns.js), as the bag's HOME did.
//   4 "Better travel menu": TRAVEL was one long list of about 21 rows, eight at a time, a third of them places not found yet, in
//     an odd order, with no way to see where you were. It is now a wide window: on the left the road in the order you walk it,
//     each zone a heading with how many of its stops you have found and only the found ones listed (area 5, area 10, the far
//     end, then the town past it); on the right the chosen place: what is there, who waits there and a big TRAVEL button. The
//     cursor starts on your farthest stop when you are at home, else on Hearthvale; where you stand is marked YOU ARE HERE. The
//     mouse wheel scrolls, a held direction scrolls (navrepeat.js), a tap picks and a second tap (or the button) travels.
const TRAVELW = { x: 34, y: 24, w: 572, h: 312, rowH: 21, rows: 11, listW: 352,
  townAfter: { 0: [0], 1: [1], 2: [2], 3: [], 4: [4, 3] } };   // (the outpost towns past each zone, OUTPOSTS index: worldgen.js seq)

// ---------------------------------------------------------------- 2. TRAINING on the hub, dimmed with its level
if (typeof HUB_LOCK === 'object' && typeof UNLOCK_BY === 'object' && UNLOCK_BY.training) HUB_LOCK.training = 'training';
if (typeof ROW_GATE === 'object' && ROW_GATE.hub) delete ROW_GATE.hub.training;

// ---------------------------------------------------------------- 3. GO HOME in the pause menu
{
  const row = { id: 'home', title: 'GO HOME', sub: 'Teleport to your house', col: '#9fe8ff' };
  const put = L => { if (!L || L.some(o => o.id === 'home')) return; const i = L.findIndex(o => o.id === 'resume'); L.splice(i + 1, 0, row); };
  put(PAUSE_OPTS); if (typeof ROW_FULL === 'object') put(ROW_FULL.pause);
  // (RETURN TO MAIN MENU had the house too: it takes the arena's crossed swords now, so the two never look alike)
  if (typeof PAUSE_ICONS === 'object') { PAUSE_ICONS.home = '⌂'; PAUSE_ICONS.hub = '⚔'; }
  const base = updatePause;
  updatePause = (game, m, dt) => {
    const i = PAUSE_OPTS.findIndex(o => o.id === 'home');
    if (i >= 0) {
      // the row's own line names the place
      PAUSE_OPTS[i].sub = `Teleport to your house in ${typeof homePlace === 'function' ? homePlace(game.profile) : 'Hearthvale'}`;
      const B = PAUSE_BTN(i), onIt = m.cur === i, w = game.world, inside = w && (w.cave || w.rift);
      const go = (onIt && hit(...KEYS_OK)) || (onIt && clicked(B.x, B.y, B.w, B.h));
      if (go) {
        consume(...KEYS_OK); mouse.click = false;
        // (leaving a black hole or a rift forfeits it: asked once, as RETURN TO MAIN MENU does)
        if (inside && m.confirm !== 'home') { m.confirm = 'home'; return; }
        if (typeof teleportHome === 'function') teleportHome(game);
        return;
      }
    }
    return base(game, m, dt);
  };
}

// ---------------------------------------------------------------- 4. TRAVEL
const roadWorld = game => (game.world && game.world.overworld ? game.world : game.outside) || null;
// the road as rows: { head } for a zone, { dest, ... } for a place you can go
function roadRows(game) {
  const pr = game.profile, w = roadWorld(game), stones = w && typeof midStones === 'function' ? midStones(w) : [];
  const safe = pr.safePts || {}, town = pr.townStones || {}, tps = pr.travelPts || {}, out = [];
  out.push({ key: 'home', draw: HOUSE_ROW, name: 'Hearthvale', sub: 'Your front door', dest: null, col: '#ffe9a8',
    about: ['Home: your house, the farm, the shops,', 'the Card Hall and the Soul Altar.', 'You arrive at your front door.'] });
  // (2026-12-21, the user: "teleporter seems hard to understand" / "the way it organize things seems hard to understand", then
  // BUILD IT on option A) every waystone of a zone is listed, found or not, in the order you walk west, by the name of the place it
  // stands in (as the area banner says it); one you have not found is a '? ? ?' row that says where to look
  const LOCK = '#a89f88';
  ZONES.forEach((Z, z) => {
    const col = SAFE_COLS[z % 6], stops = [];
    for (const S of stones.filter(S => S.z === z)) {
      const G = GODDESSES[S.gi] || ['the goddess', ''], P = placeOf(S.x);
      stops.push(tps[S.key]
        ? { x: S.x, key: 'm' + S.key, gi: S.gi, name: P.name, sub: `${P.stage} · ${G[0]}, the goddess`, dest: { mid: S.key }, stage: P.stage,
            about: [`${G[0]}, ${G[1]}, waits here.`, 'She heals you, keeps a free blessing for you', 'each day, and sells a weapon of her own.'] }
        : { x: S.x, key: '?m' + S.key, locked: true, name: '? ? ?', sub: `${P.stage} · not found yet`, stage: P.stage,
            about: [`Walk to ${P.stage.replace(/ of \d+$/, '')} of the ${Z.name}.`, 'A goddess keeps a waystone there:', 'touch it once to add it here.'] });
    }
    const SP = w && safePoints(w)[z];
    if (SP) { const P = placeOf(SP.x); stops.push(safe[z]
      ? { x: SP.x, key: 's' + z, icon: ITEM2_BASE + 940, name: P.name, sub: `${P.stage} · the far end · safe point`, dest: { z }, stage: P.stage,
          about: [`The far west end of the ${Z.name}.`, 'Monsters keep away from its light,', 'and you slowly heal beside it.'] }
      : { x: SP.x, key: '?s' + z, locked: true, name: '? ? ?', sub: `${P.stage} · the far end · not found yet`, stage: P.stage,
          about: [`The far west end of the ${Z.name}.`, 'Its waystone glows there:', 'touch it once to add it here.'] }); }
    for (const i of TRAVELW.townAfter[z] || []) {
      const O = OUTPOSTS[i]; if (!O) continue;
      const H = w && homeStones(w).find(q => q.town === O.i), x = H ? H.x : -1e9;
      stops.push(town[O.i]
        ? { x, key: 't' + O.i, icon: ITEM2_BASE + 941, name: O.name, sub: ownsTownHome(pr, O.i) ? 'town · your house and its farm' : `town · a house for sale · ${fmtG(O.price)}`, dest: { town: O.i }, stage: 'town',
            about: [OUTPOST_TOWNS[O.i].sub || 'A town on the road west.', ownsTownHome(pr, O.i) ? 'Your house and farm are here.' : `Its house is for sale: ${fmtG(O.price)}.`] }
        : { x, key: '?t' + O.i, locked: true, name: '? ? ?', sub: 'town · not found yet', stage: 'town',
            about: [OUTPOST_TOWNS[O.i].where || `The town past the ${Z.name}.`, 'Touch the waystone by its house', 'for sale to add it here.'] });
    }
    stops.sort((a, b) => b.x - a.x);   // (the road runs west from Hearthvale: the bigger x comes first)
    for (const s of stops) s.col = s.locked ? LOCK : '#f4ecd8';
    const found = stops.filter(s => !s.locked).length;
    out.push({ head: true, name: Z.name, col, found, total: stops.length, reached: found > 0 });
    out.push(...stops);
  });
  return out;
}
// which stop the hero stands at now (within 90 px), by row key
function roadHere(game) {
  const w = roadWorld(game), p = w && w.player; if (!p || !w.overworld) return null;
  if (game.world && game.world.interior) return null;
  // (2026-12-19, tester: "Hearthvale says YOU ARE HERE in another town and won't let me travel") inTown() is true in every
  // outpost town too, so they all counted as Hearthvale. An outpost town is now its own waystone's row (or nothing, if that
  // waystone isn't found yet), and only Hearthvale itself, the east end of the map, is 'home'.
  const O = typeof outpostAt === 'function' ? outpostAt(p.x) : null;
  if (O) return 't' + O.i;
  if (typeof TOWN_OX === 'number' && p.x >= TOWN_OX - 4) return 'home';
  for (const S of (typeof midStones === 'function' ? midStones(w) : [])) if (Math.hypot(S.x - p.x, S.y - p.y) < 90) return 'm' + S.key;
  for (const S of safePoints(w)) if (S && Math.hypot(S.x - p.x, S.y - p.y) < 90) return 's' + S.z;
  for (const H of homeStones(w)) if (H.town != null && Math.hypot(H.x - p.x, H.y - p.y) < 90) return 't' + H.town;
  return null;
}
// a stop not found yet: a '?' in a dim ring
function roadUnknown(x, y, r) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a826e'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(x, y, r - 0.5, 0, Math.PI * 2); ctx.stroke();
  text('?', x, y + 0.5, '#c9c1a8', Math.max(7, r * 1.4));
}
const roadPicks = rows => rows.map((r, i) => (r.head || r.note ? -1 : i)).filter(i => i >= 0);
travelMenu = () => ({ type: 'travel', cur: -1, scroll: 0, here: undefined });
function roadStart(game, m, rows) {
  m.here = roadHere(game);
  const picks = roadPicks(rows), hi = rows.findIndex(r => r.key === m.here);
  // at home: the farthest stop found; anywhere else: Hearthvale
  const open = picks.filter(i => !rows[i].locked);
  m.cur = m.here === 'home' || hi === 0 ? open[open.length - 1] : open[0];
  if (m.cur == null) m.cur = 0;
  // (2026-12-21: the chosen row was off the bottom of the list, so nothing looked chosen) scroll it into view, with its zone's heading
  const top = rows[m.cur - 1] && rows[m.cur - 1].head ? m.cur - 1 : m.cur;
  m.scroll = clamp(Math.min(top, Math.max(0, m.cur - TRAVELW.rows + 3)), 0, Math.max(0, rows.length - TRAVELW.rows));
}
const roadRowY = k => TRAVELW.y + 40 + k * TRAVELW.rowH;
const TRAVELW_GO = () => ({ x: TRAVELW.x + TRAVELW.listW + 40, y: TRAVELW.y + TRAVELW.h - 50, w: TRAVELW.w - TRAVELW.listW - 60, h: 24 });
function roadGo(game, m, rows) {
  const r = rows[m.cur]; if (!r || r.head || r.note) return;
  if (r.locked) { game.toast(`Not found yet. ${r.about[0]}`, '#c9c1a8'); return; }
  if (m.here === r.key) { game.toast('You are already here', '#c9c1a8'); return; }
  if (leadingBlocks(game)) return;
  game.closeMenu(); travelTo(game, r.dest);
}
updateTravel = (game, m) => {
  const rows = roadRows(game), picks = roadPicks(rows);
  if (m.cur < 0 || m.here === undefined) roadStart(game, m, rows);
  const k = navInput(), at = Math.max(0, picks.indexOf(m.cur));
  if (k.back) { game.closeMenu(); return; }
  if (k.u) m.cur = picks[Math.max(0, at - 1)];
  if (k.d) m.cur = picks[Math.min(picks.length - 1, at + 1)];
  if (picks.indexOf(m.cur) < 0) m.cur = picks[0] || 0;
  // keep the chosen row in view (with its zone's heading when it is the first under it); the wheel scrolls freely
  if (k.u || k.d) { const top = rows[m.cur - 1] && rows[m.cur - 1].head ? m.cur - 1 : m.cur; if (top < m.scroll) m.scroll = top; if (m.cur >= m.scroll + TRAVELW.rows) m.scroll = m.cur - TRAVELW.rows + 1; }
  if (mouse.wheel) { m.scroll += Math.sign(mouse.wheel) * 2; mouse.wheel = 0; }
  m.scroll = clamp(m.scroll, 0, Math.max(0, rows.length - TRAVELW.rows));
  let ok = k.ok;
  for (let j = 0; j < TRAVELW.rows; j++) {
    const i = m.scroll + j, r = rows[i]; if (!r || r.head || r.note) continue;
    if (clicked(TRAVELW.x + 14, roadRowY(j), TRAVELW.listW - 8, TRAVELW.rowH - 2)) { mouse.click = false; if (m.cur === i) ok = true; m.cur = i; }
  }
  if (btnHit(TRAVELW_GO())) { mouse.click = false; ok = true; }
  if (ok) roadGo(game, m, rows);
};
drawTravel = (game, m, now) => {
  const rows = roadRows(game); if (m.cur < 0 || m.here === undefined) roadStart(game, m, rows);
  ctx.fillStyle = 'rgba(14,8,4,0.7)'; ctx.fillRect(0, 0, VW, VH);
  zWindow(TRAVELW.x, TRAVELW.y, TRAVELW.w, TRAVELW.h);
  goldText('TRAVEL', VW / 2, TRAVELW.y + 17, 14, { spacing: 2, glow: 'rgba(255,200,80,0.5)' });
  text('Open this at any waystone. Touch a new waystone once to add it.', VW / 2, TRAVELW.y + 31, '#d8cfb8', 7);   // (2026-12-21)
  const lx = TRAVELW.x + 14, lw = TRAVELW.listW - 8;
  for (let j = 0; j < TRAVELW.rows; j++) {
    const i = m.scroll + j, r = rows[i]; if (!r) break;
    const y = roadRowY(j), h = TRAVELW.rowH - 2, cy = y + h / 2;
    if (r.head) {
      // a zone's heading: its name in its colour, a rule, and how many of its stops are found
      text(r.name.toUpperCase(), lx + 4, cy + 1, r.reached ? r.col : '#8a826e', 8.5, 'left');
      const tag = `${r.found} of ${r.total} found`, tw = textW(tag, 7.5);
      ctx.fillStyle = r.reached ? hexA(r.col, 0.45) : 'rgba(140,130,110,0.35)'; ctx.fillRect(lx + 10 + textW(r.name.toUpperCase(), 8.5), cy + 1, lw - 26 - textW(r.name.toUpperCase(), 8.5) - tw, 1);
      text(tag, lx + lw - 4, cy + 1, r.reached ? '#e8e2cf' : '#a89f88', 7.5, 'right');
      continue;
    }
    if (r.note) { text(`· ${r.name}`, lx + 26, cy, '#b8ae96', 7, 'left'); continue; }
    const sel = i === m.cur, here = r.key === m.here;
    ctx.fillStyle = sel ? 'rgba(255,215,120,0.2)' : j % 2 ? 'rgba(0,0,0,0.14)' : 'rgba(0,0,0,0.24)'; rrect(ctx, lx, y, lw, h, 4); ctx.fill();
    if (sel) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 0.9; rrect(ctx, lx + 0.5, y + 0.5, lw - 1, h - 1, 4); ctx.stroke(); }
    // (a travel point shows its goddess's card, goddessvisit.js)
    if (r.gi != null && typeof goddessCardFace === 'function') { ctx.save(); ctx.translate(lx + 13, cy); ctx.scale(0.44, 0.44); goddessCardFace(r.gi, 28, 39, now, true); ctx.restore(); }
    else if (r.locked) roadUnknown(lx + 13, cy, 6);   // (not found yet: a '?' in a dim ring)
    else if (r.draw) r.draw(lx + 13, cy); else if (r.icon != null) iconCentered('items', r.icon, lx + 13, cy, 15);
    text(r.name, lx + 26, cy - 4, sel ? '#ffe9a8' : r.col || '#f4ecd8', 8, 'left');
    let sub = r.sub || ''; while (sub.length > 8 && textW(sub, 7) > lw - 90) sub = sub.slice(0, -2) + '…';
    text(sub, lx + 26, cy + 5, r.locked ? '#b8ae96' : '#d8cfb8', 7, 'left');
    if (here) { const s = 'YOU ARE HERE', tw = textW(s, 7) + 10; ctx.fillStyle = 'rgba(40,90,60,0.9)'; rrect(ctx, lx + lw - tw - 4, cy - 6, tw, 12, 5); ctx.fill(); text(s, lx + lw - 4 - tw / 2, cy + 0.5, '#bfffd0', 7); }
  }
  // the scroll bar
  if (rows.length > TRAVELW.rows) {
    const bx = TRAVELW.x + TRAVELW.listW + 10, by = roadRowY(0), bh = TRAVELW.rows * TRAVELW.rowH - 2, th = Math.max(16, bh * TRAVELW.rows / rows.length), ty = by + (bh - th) * m.scroll / Math.max(1, rows.length - TRAVELW.rows);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; rrect(ctx, bx, by, 4, bh, 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,120,0.7)'; rrect(ctx, bx, ty, 4, th, 2); ctx.fill();
  }
  // the chosen place
  const r = rows[m.cur], px = TRAVELW.x + TRAVELW.listW + 26, pw = TRAVELW.w - TRAVELW.listW - 40, py = roadRowY(0);
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; rrect(ctx, px, py, pw, TRAVELW.h - 64, 6); ctx.fill();
  if (r && !r.head && !r.note) {
    const cx = px + pw / 2;
    if (r.gi != null && typeof goddessCardFace === 'function') { ctx.save(); ctx.translate(cx, py + 24); ctx.scale(0.95, 0.95); goddessCardFace(r.gi, 28, 39, now, true); ctx.restore(); }
    else if (r.locked) roadUnknown(cx, py + 26, 14);
    else if (r.draw) { ctx.save(); ctx.translate(cx, py + 26); ctx.scale(1.6, 1.6); r.draw(0, 0); ctx.restore(); } else if (r.icon != null) iconCentered('items', r.icon, cx, py + 26, 30);
    const zone = r.key === 'home' ? 'Hearthvale' : (rows.slice(0, m.cur).reverse().find(q => q.head) || {}).name || '';
    hubWrap(r.locked ? 'Not found yet' : r.name, 9.5, pw - 16, 2).forEach((s, i) => text(s, cx, py + 54 + i * 12, r.locked ? '#d8cfb8' : '#ffe9a8', 9.5));
    if (zone && r.key !== 'home') text(r.stage ? `${zone} · ${r.stage}` : zone, cx, py + 80, '#bfe6ff', 7.5);
    (r.about || []).forEach((s, i) => text(s, cx, py + 98 + i * 11, '#e8e2cf', 7.5));
    if (r.key === m.here) text('You are here now.', cx, py + 98 + (r.about || []).length * 11 + 6, '#bfffd0', 7.5);
    popupButton({ ...TRAVELW_GO(), label: r.locked ? 'NOT FOUND YET' : m.here === r.key ? 'YOU ARE HERE' : 'TRAVEL  ▸', primary: !r.locked && m.here !== r.key, col: '#ffd27a' }, now);
  }
  text(typeof TOUCH !== 'undefined' && TOUCH.on ? 'Tap a place to choose it · tap it again or TRAVEL to go' : '↑↓ choose (hold to scroll) · wheel: scroll · Enter or click again: travel · Esc: close', VW / 2, TRAVELW.y + TRAVELW.h - 12, '#c9c1a8', 7);
};
