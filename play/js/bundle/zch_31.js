'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_31.js'] = 1;
// ==== js/confirmask.js ====
'use strict';
// J3: ONE CLEAR CONFIRM STEP FOR RARE CARDS (2026-11-27, the user: BUILD IT). Selling, melting and awakening a card used
// "press twice in 4 s" only. For a card of rank A and up (RARE.from, defs.js) that step is now a small panel in the game's
// own popup style: the card's name, what will happen, and YES / NO. Enter or Y: yes · Esc, Backspace or N: no · left / right
// or Tab: move between them · a click or tap on a button · a click outside: no. A gamepad works through its menu keys
// (A = Enter, B = Escape, the d-pad = arrows). Below rank A the old press-twice stays.
// Used by inventory.js (sell / discard), soulawaken.js (awaken), levelsell.js (level-card sale), bigsummon.js (melt) and
// market.js (quick sell); J3 the rest (2026-11-27): soulengrave.js (engraving), soulframes.js (Soul Frames) and the fusion altar
// (its wrapper at the end of this file). While the panel is up, the menu under it gets no input (the wrappers at the end of this file).
const ZASK = { cur: null, w: 340, h: 124, guard: 150 };
const zAskRare = c => !!(c && typeof RARE !== 'undefined' && (c.tier || 0) >= RARE.from);
// o: { title, name, lines: [up to three short lines], yes, no, col, onYes, onNo }
function zAsk(o) {
  const g = window.GAME; if (!g) return;
  ZASK.cur = Object.assign({ title: 'ARE YOU SURE?', name: '', lines: [], yes: 'YES', no: 'NO', col: '#ffd27a' }, o, { sel: 0, at: performance.now(), menu: g.menu, idle: 0 });
}
function zAskBox() { const w = ZASK.w, h = ZASK.h; return { x: Math.round((VW - w) / 2), y: Math.round((VH - h) / 2), w, h }; }
function zAskBtn(i) {
  const A = ZASK.cur, B = zAskBox(), on = A && A.sel === i;
  return { x: VW / 2 - 104 + i * 110, y: B.y + B.h - 30, w: 98, h: 18, label: i ? `${A ? A.no : 'NO'} [Esc]` : `${A ? A.yes : 'YES'} [Enter]`, primary: on, col: i ? '#c8d0de' : (A && A.col) || '#ffd27a' };
}
// true while the panel is up (the caller then skips its own menu's update)
function zAskUpdate(game) {
  const A = ZASK.cur; if (!A) return false;
  if (game.menu !== A.menu) { ZASK.cur = null; return false; }   // (the screen changed under it: nothing happens)
  A.idle = 0;
  const eat = () => { pressed.clear(); typed.length = 0; mouse.click = false; };
  if (performance.now() - A.at < ZASK.guard) { eat(); return true; }   // (the press or tap that opened it never answers it)
  const Y = zAskBtn(0), N = zAskBtn(1), B = zAskBox();
  let pick = null;
  if (clicked(Y.x, Y.y, Y.w, Y.h)) pick = 0;
  else if (clicked(N.x, N.y, N.w, N.h)) pick = 1;
  else if (hit('Escape', 'Backspace', 'KeyN')) pick = 1;
  else if (hit('KeyY')) pick = 0;
  else if (hit('Enter', 'NumpadEnter', 'Space')) pick = A.sel;
  else if (hit('ArrowLeft', 'ArrowRight', 'Tab', 'KeyA', 'KeyD')) A.sel = 1 - A.sel;
  else if (mouse.click && !clicked(B.x, B.y, B.w, B.h)) pick = 1;
  // (the pointer over a button picks it, so Enter after a hover does what the eye sees)
  if (mouse.x >= Y.x && mouse.x < Y.x + Y.w && mouse.y >= Y.y && mouse.y < Y.y + Y.h) A.sel = 0;
  else if (mouse.x >= N.x && mouse.x < N.x + N.w && mouse.y >= N.y && mouse.y < N.y + N.h) A.sel = 1;
  eat();
  if (pick != null) {
    ZASK.cur = null;
    const fn = pick === 0 ? A.onYes : A.onNo;
    try { if (fn) fn(); } catch (e) { console.warn('confirmask', e); }
  }
  return true;
}
function drawZAsk(now) {
  const A = ZASK.cur; if (!A) return;
  const g = window.GAME;
  // (a screen whose update is not wrapped here would never answer it: after a few silent frames it quietly closes, doing nothing)
  if (!g || g.menu !== A.menu || ++A.idle > 4) { ZASK.cur = null; return; }
  const B = zAskBox();
  ctx.save();
  ctx.fillStyle = 'rgba(6,6,14,0.7)'; ctx.fillRect(0, 0, VW, VH);
  drawIronFrame(B, '#3a2a1e', '#1a120c'); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 }, '#2e2218', '#18110b');
  goldTitle(A.title, VW / 2, B.y + 24, 12, now);
  let y = B.y + 42;
  // (each line shrinks to fit, never under 7 px, and is cut with an ellipsis if it is still too long)
  const fit = (str, big) => { const mw = B.w - 30; let L = String(str), sz = typeof fitSize === 'function' ? fitSize(L, mw, big, 7) : big; while (L.length > 4 && textW(L, sz) > mw) L = L.slice(0, -2) + '…'; return [L, sz]; };
  if (A.name) { const [L, sz] = fit(A.name, 9); petInk(L, VW / 2, y, A.nameCol || '#ffe9a8', sz, 'center'); y += 14; }
  for (const S of (A.lines || []).slice(0, 3)) { const [L, sz] = fit(S, 8); petInk(L, VW / 2, y, '#f0e6d2', sz, 'center'); y += 11; }
  popupButton(zAskBtn(0), now); popupButton(zAskBtn(1), now);
  ctx.restore();
}
// the panel draws over every menu, under the toasts
{ const base = drawToasts; drawToasts = (dt, ...a) => { try { drawZAsk(performance.now()); } catch (e) { ZASK.cur = null; } return base(dt, ...a); }; }
// the screens that can open it: while it is up their own update is skipped (this file loads last, so these wrap outermost)
{ const base = updateInventory; updateInventory = (game, m, ...a) => (zAskUpdate(game) ? undefined : base(game, m, ...a)); }
{ const base = updateGacha; updateGacha = (game, m, ...a) => (zAskUpdate(game) ? undefined : base(game, m, ...a)); }
{ const base = updateMarket; updateMarket = (game, m, ...a) => (zAskUpdate(game) ? undefined : base(game, m, ...a)); }
{ const base = updateStorage; updateStorage = (game, m, ...a) => (zAskUpdate(game) ? undefined : base(game, m, ...a)); }
// J3, the rest (2026-11-27): engraving (soulengrave.js) and Soul Frames (soulframes.js) open it from the card popup, inside the
// inventory (wrapped above; the popup is wrapped too in case another screen ever opens it); the fusion altar has its own screen
if (typeof updateCardPopup === 'function') { const base = updateCardPopup; updateCardPopup = (game, m, ...a) => (zAskUpdate(game) ? undefined : base(game, m, ...a)); }
// J3: FUSION. A merge with a card of rank A and up among those going in asks once here: the first press arms the altar as
// before (m.confirm), then this panel says what is made, the odds and what a failure costs. YES merges at once (the altar's own
// merge step runs, given one G press); NO disarms it. A Ki enhance, and merges of lower cards, keep the altar's press twice.
if (typeof updateFusion === 'function') { const base = updateFusion; updateFusion = (game, m, ...a) => {
  if (zAskUpdate(game)) return undefined;
  const was = m.confirm, r = base(game, m, ...a);
  if (was || m.confirm !== true || game.menu !== m) return r;
  const pr = game.profile, cards = (m.sel || []).map(u => pr.cards.find(c => c.uid === u)).filter(Boolean);
  if (cards.length < 2 || (typeof kiPlan === 'function' && kiPlan(cards)) || !cards.some(zAskRare)) return r;
  const fz = fuseCards(cards), fail = Math.round(mergeFail(fz.tier) * 100), cost = PROTECT_COST[fz.tier];
  const go = () => {
    // (the altar's own merge step, exactly as a second press would run it)
    m.confirm = true; pressed.add('KeyG');
    try { base(game, m, 0); } finally { pressed.delete('KeyG'); }
  };
  zAsk({ title: 'MERGE THESE CARDS?', name: cards.map(c => `${cardName(c)} (${RANKS[c.tier]})`).join(' + '), nameCol: '#ffe9a8',
    lines: [`They become ${fz.name}, rank ${RANKS[fz.tier]}. The cards that go in are used up.`,
      m.protect ? `${fail}% chance it fails: your protection (${cost} G) keeps the cards safe.` : `${fail}% chance it fails, and then the cards break. T: protection.`],
    yes: 'MERGE', no: 'NOT NOW', col: '#9fd8ff', onYes: go, onNo: () => { m.confirm = false; } });
  return r;
}; }

;
// ==== js/navrepeat.js ====
'use strict';
// HOLD TO SCROLL (2026-11-30, the user: "Unable to just scroll through with holding up or down", then BUILD IT). Every input turned a
// key into one press: the keyboard dropped the browser's repeats (core.js keydown: a key already down adds no press), the gamepad and
// the touch stick press once and then only hold (gamepad.js padPress, touch.js setDirs), and menus read presses (ui.js navInput, hit).
// Now, while a menu is open, a direction held down presses again on its own: first after NAVREP.wait, then every NAVREP.step, a little
// faster once held past NAVREP.fast. It works at the input itself (the presses are added just after a frame's input is cleared, for
// the next frame), so every list, grid and menu in the game scrolls this way, from the keyboard, a gamepad or the touch stick alike.
// Not over a talk box (up and down do nothing there), and never in the world, where a held direction walks.
const NAVREP = { wait: 380, step: 95, fast: 1600, fastStep: 55,
  dirs: [['ArrowUp', 'KeyW'], ['ArrowDown', 'KeyS'], ['ArrowLeft', 'KeyA'], ['ArrowRight', 'KeyD']], held: null, t0: 0, next: 0 };
function navRepeatTick() {
  const G = window.GAME, m = G && G.menu, now = performance.now();
  if (!m || m.type === 'dialog') { NAVREP.held = null; NAVREP.menu = null; return; }
  // the one direction held (the first found), by the key that is down
  let code = null;
  for (const pair of NAVREP.dirs) { const k = pair.find(c => keys.has(c)); if (k) { code = k; break; } }
  // (a key already held when the menu opened, from walking, never repeats until it is let go)
  if (m !== NAVREP.menu) { NAVREP.menu = m; NAVREP.held = code; NAVREP.next = Infinity; return; }
  if (code !== NAVREP.held) { NAVREP.held = code; NAVREP.t0 = now; NAVREP.next = now + NAVREP.wait; return; }
  if (!code || now < NAVREP.next) return;
  pressed.add(code);
  NAVREP.next = now + (now - NAVREP.t0 > NAVREP.fast ? NAVREP.fastStep : NAVREP.step);
}
{ const base = endFrameInput; endFrameInput = (...a) => { const r = base(...a); try { navRepeatTick(); } catch (e) {} return r; }; }

;
// ==== js/homeroad.js ====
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
  ZONES.forEach((Z, z) => {
    const col = SAFE_COLS[z % 6], mine = stones.filter(S => S.z === z).sort((a, b) => a.k - b.k), places = [];
    for (const S of mine) {
      const G = GODDESSES[S.gi] || ['the goddess', ''];
      if (tps[S.key]) places.push({ key: 'm' + S.key, icon: ITEM2_BASE + 940, gi: S.gi, name: `Travel Point · area ${S.k + 1}`, sub: `${G[0]} waits beside it`, dest: { mid: S.key }, col: TP.col,
        about: [`${G[0]}, ${G[1]}, stands beside it.`, 'She heals you, keeps a free blessing for you', 'each day, and sells a weapon of her own.'] });
    }
    if (safe[z]) places.push({ key: 's' + z, icon: ITEM2_BASE + 940, name: 'Safe Point · the far end', sub: Z.desc, dest: { z }, col,
      about: [`The far west end of the ${Z.name}.`, 'Monsters keep away from its light.'] });
    for (const i of TRAVELW.townAfter[z] || []) {
      const O = OUTPOSTS[i]; if (!O || !town[O.i]) continue;
      places.push({ key: 't' + O.i, icon: ITEM2_BASE + 941, name: `${O.name} · Waystone`, sub: ownsTownHome(pr, O.i) ? 'Your house and its farm' : `A house for sale · ${fmtG(O.price)}`, dest: { town: O.i }, col: '#ffd27a',
        about: [OUTPOST_TOWNS[O.i].sub || 'A town on the road west.', ownsTownHome(pr, O.i) ? 'Your house and farm are here.' : `Its house is for sale: ${fmtG(O.price)}.`] });
    }
    const total = mine.length + 1 + (TRAVELW.townAfter[z] || []).length, found = places.length;
    out.push({ head: true, name: Z.name, col, found, total, reached: found > 0 });
    out.push(...places);
    if (found && found < total) out.push({ note: true, name: `${total - found} more to find in the ${Z.name}` });
  });
  return out;
}
// which stop the hero stands at now (within 90 px), by row key
function roadHere(game) {
  const w = roadWorld(game), p = w && w.player; if (!p || !w.overworld) return null;
  if (game.world && game.world.interior) return null;
  if (typeof inTown === 'function' && inTown(p.x)) return 'home';
  for (const S of (typeof midStones === 'function' ? midStones(w) : [])) if (Math.hypot(S.x - p.x, S.y - p.y) < 90) return 'm' + S.key;
  for (const S of safePoints(w)) if (S && Math.hypot(S.x - p.x, S.y - p.y) < 90) return 's' + S.z;
  for (const H of homeStones(w)) if (H.town != null && Math.hypot(H.x - p.x, H.y - p.y) < 90) return 't' + H.town;
  return null;
}
const roadPicks = rows => rows.map((r, i) => (r.head || r.note ? -1 : i)).filter(i => i >= 0);
travelMenu = () => ({ type: 'travel', cur: -1, scroll: 0, here: undefined });
function roadStart(game, m, rows) {
  m.here = roadHere(game);
  const picks = roadPicks(rows), hi = rows.findIndex(r => r.key === m.here);
  // at home: the farthest stop found; anywhere else: Hearthvale
  m.cur = m.here === 'home' || hi === 0 ? picks[picks.length - 1] : picks[0];
  if (m.cur == null) m.cur = 0;
}
const roadRowY = k => TRAVELW.y + 40 + k * TRAVELW.rowH;
const TRAVELW_GO = () => ({ x: TRAVELW.x + TRAVELW.listW + 40, y: TRAVELW.y + TRAVELW.h - 50, w: TRAVELW.w - TRAVELW.listW - 60, h: 24 });
function roadGo(game, m, rows) {
  const r = rows[m.cur]; if (!r || r.head || r.note) return;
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
  const lx = TRAVELW.x + 14, lw = TRAVELW.listW - 8;
  for (let j = 0; j < TRAVELW.rows; j++) {
    const i = m.scroll + j, r = rows[i]; if (!r) break;
    const y = roadRowY(j), h = TRAVELW.rowH - 2, cy = y + h / 2;
    if (r.head) {
      // a zone's heading: its name in its colour, a rule, and how many of its stops are found
      text(r.name.toUpperCase(), lx + 4, cy + 1, r.reached ? r.col : '#8a826e', 8.5, 'left');
      const tag = r.reached ? `${r.found} of ${r.total} found` : 'not reached yet', tw = textW(tag, 7.5);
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
    else if (r.draw) r.draw(lx + 13, cy); else if (r.icon != null) iconCentered('items', r.icon, lx + 13, cy, 15);
    text(r.name, lx + 26, cy - 4, sel ? '#ffe9a8' : r.col || '#f4ecd8', 8, 'left');
    let sub = r.sub || ''; while (sub.length > 8 && textW(sub, 7) > lw - 90) sub = sub.slice(0, -2) + '…';
    text(sub, lx + 26, cy + 5, '#d8cfb8', 7, 'left');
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
    else if (r.draw) { ctx.save(); ctx.translate(cx, py + 26); ctx.scale(1.6, 1.6); r.draw(0, 0); ctx.restore(); } else if (r.icon != null) iconCentered('items', r.icon, cx, py + 26, 30);
    const zone = r.key === 'home' ? 'Hearthvale' : (rows.slice(0, m.cur).reverse().find(q => q.head) || {}).name || '';
    hubWrap(r.name, 9.5, pw - 16, 2).forEach((s, i) => text(s, cx, py + 54 + i * 12, '#ffe9a8', 9.5));
    if (zone && r.key !== 'home') text(zone, cx, py + 80, '#bfe6ff', 7.5);
    (r.about || []).forEach((s, i) => text(s, cx, py + 98 + i * 11, '#e8e2cf', 7.5));
    if (r.key === m.here) text('You are here now.', cx, py + 98 + (r.about || []).length * 11 + 6, '#bfffd0', 7.5);
    popupButton({ ...TRAVELW_GO(), label: m.here === r.key ? 'YOU ARE HERE' : 'TRAVEL  ▸', primary: m.here !== r.key, col: '#ffd27a' }, now);
  }
  text(typeof TOUCH !== 'undefined' && TOUCH.on ? 'Tap a place to choose it · tap it again or TRAVEL to go' : '↑↓ choose (hold to scroll) · wheel: scroll · Enter or click again: travel · Esc: close', VW / 2, TRAVELW.y + TRAVELW.h - 12, '#c9c1a8', 7);
};

;
// ==== js/goddessvisit.js ====
'use strict';
// THE GODDESSES' CARDS AND THEIR DAILY BLESSING (2026-11-30, the user: "Goddess cards arnt at the travel points" and "Give people
// more of a reason to visit the goddess", then BUILD IT).
//   6 Every travel point floated the plain card back. Now its card is the goddess's own: her picture on a card washed in her colour
//     with a gold rim (safepoints.js drawWaystone's face, travelpoints.js). And the first time you speak to each goddess she gives
//     you her card (Seraphine's, the goddess art's own card, nz081), at the rank of her lands: twelve to collect along the road.
//   7 The only reason to come back was paying for her gifts. Now the first goddess you speak to each day gives her blessing for
//     free: you are healed in full and her favour gives +10% EXP until the day ends; and every different goddess you visit that day
//     (up to three) gives 1 summon coin. Her screen shows what today's visits have given.
// Saved: pr.gdCards = { stop key: 1 } (her card given), pr.gdDay = { day, seen: [stop keys] } (today's visits).
const GDV = { card: 'nz081', favour: 0.1, coins: 1, coinMax: 3 };
const gdvToday = pr => { const d = dayNo(); if (!pr.gdDay || pr.gdDay.day !== d) pr.gdDay = { day: d, seen: [] }; return pr.gdDay; };
const gdvTotal = w => (w && typeof midStones === 'function' ? midStones(w).length : 10);
const gdvFavour = pr => !!(pr && pr.gdDay && pr.gdDay.day === dayNo() && pr.gdDay.seen.length);

// ---------------------------------------------------------------- 6. her card, floating at the travel point
function goddessCardFace(gi, W, H, now, lit) {
  const [r, g, b] = typeof gdHue === 'function' ? gdHue(gi) : [255, 236, 170];
  const bg = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  bg.addColorStop(0, `rgb(${Math.round(r * 0.55)},${Math.round(g * 0.45)},${Math.round(b * 0.6)})`); bg.addColorStop(1, `rgb(${Math.round(r * 0.22)},${Math.round(g * 0.16)},${Math.round(b * 0.3)})`);
  ctx.fillStyle = bg; rrect(ctx, -W / 2, -H / 2, W, H, 3); ctx.fill();
  // a soft halo behind her
  const hl = ctx.createRadialGradient(0, -2, 1, 0, -2, W * 0.55); hl.addColorStop(0, `rgba(${r},${g},${b},0.75)`); hl.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = hl; ctx.fillRect(-W / 2, -H / 2, W, H);
  ctx.save(); rrect(ctx, -W / 2 + 2, -H / 2 + 2, W - 4, H - 4, 2); ctx.clip(); ctx.imageSmoothingEnabled = false;
  if (typeof drawGoddessSprite === 'function') drawGoddessSprite(gi, 0, H / 2 - 5, 0.62, now);
  ctx.restore();
  ctx.strokeStyle = '#ffd860'; ctx.lineWidth = 1.2; rrect(ctx, -W / 2 + 0.6, -H / 2 + 0.6, W - 1.2, H - 1.2, 3); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,246,210,0.6)'; ctx.lineWidth = 0.5; rrect(ctx, -W / 2 + 2.2, -H / 2 + 2.2, W - 4.4, H - 4.4, 2); ctx.stroke();
  // a little gold star at the top
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 1.2 : 2.8; ctx.lineTo(Math.cos(a) * rr, -H / 2 + 4.5 + Math.sin(a) * rr); } ctx.closePath(); ctx.fill();
}

// ---------------------------------------------------------------- 6 and 7. speaking to her
function goddessVisit(game, key) {
  const pr = game.profile, w = game.world; if (!pr || !w || !w.overworld) return;
  const S = (typeof midStones === 'function' ? midStones(w) : []).find(q => q.key === key); if (!S) return;
  const G = GODDESSES[S.gi], Z = ZONES[S.z], p = w.player, notes = [];
  // her card, once per goddess
  pr.gdCards = pr.gdCards || {};
  if (!pr.gdCards[key] && SPECIES[GDV.card] && typeof makeCard === 'function') {
    const c = makeCard(GDV.card, Math.min(9, Z.ranks[0] + 1));
    if (pr.cards.length < CARD_BAG_MAX) pr.cards.push(c); else { pr.storage = pr.storage || { cards: [], gear: [] }; pr.storage.cards.push(c); }
    pr.gdCards[key] = 1;
    notes.push(`her card (rank ${RANKS[c.tier]}) · ${Object.keys(pr.gdCards).length} of ${gdvTotal(w)} goddess cards`);
  }
  // her blessing of the day
  const T = gdvToday(pr);
  if (!T.seen.includes(key)) {
    const first = !T.seen.length; T.seen.push(key);
    if (first) { p.hp = p.maxHp; if (p.maxMp) p.mp = p.maxMp; notes.push(`healed · her favour: +${Math.round(GDV.favour * 100)}% EXP today`); }
    if (T.seen.length <= GDV.coinMax) { pr.coins = (pr.coins || 0) + GDV.coins; notes.push(`+${GDV.coins} summon coin (${T.seen.length}/${GDV.coinMax} goddesses today)`); }
  }
  if (!notes.length) return;
  w.rings.push({ x: S.gx, y: S.gy - 10, r: 30, t: 0, col: '#ffc8e8' }, { x: p.x, y: p.y, r: 20, t: -120, col: '#ffffff' });
  try { if (typeof fgoalChime === 'function') fgoalChime([523, 659, 784]); } catch (e) {}
  game.toast(`${G[0]}’s blessing: ${notes.join(' · ')}`, '#ffc8e8');
  game.save();
}
{ const base = goddessMenu; goddessMenu = key => { const m = base(key); try { if (window.GAME) goddessVisit(GAME, key); } catch (e) { console.warn('goddessvisit', e); } return m; }; }
// her favour: +10% EXP for the rest of the day
{ const base = GAME.gainExp; GAME.gainExp = function (n, ...r) { if (gdvFavour(this.profile) && n > 0) n = Math.round(n * (1 + GDV.favour)); return base.call(this, n, ...r); }; }
// on her screen: what today's visits have given (a plate under TODAY'S GIFTS)
{ const base = drawGoddess; drawGoddess = (game, m, now) => {
  const r = base(game, m, now), pr = game.profile; if (!pr) return r;
  const T = gdvToday(pr), n = T.seen.length, s1 = n ? `Her favour today: +${Math.round(GDV.favour * 100)}% EXP` : 'Her blessing waits for you', s2 = `Goddesses today ${Math.min(n, GDV.coinMax)}/${GDV.coinMax} · cards ${Object.keys(pr.gdCards || {}).length}/${gdvTotal(game.world && game.world.overworld ? game.world : game.outside)}`;
  // (on TODAY'S GIFTS, under the three gifts: on the left it covered her words)
  if (m.tab !== 1) return r;
  const x = gdX0(), w = gdW() - 150, y = GD.y + GD.h - 60;
  ctx.fillStyle = 'rgba(10,6,16,0.82)'; rrect(ctx, x, y, w, 24, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,232,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.4, y + 0.4, w - 0.8, 23.2, 5); ctx.stroke();
  text(s1, x + w / 2, y + 7.5, '#ffd8ee', 7.5);
  text(s2, x + w / 2, y + 17, '#e8e2cf', 7.5);
  return r;
}; }

;
// ==== js/goddessmail.js ====
'use strict';
// THE GODDESS'S UPDATE LETTER (2026-12-07, the user: "able to ding people while in adventure to update game in a form of a goddess
// mail she falls down and tells you to update game etc"; when: "both", every new version and a ding sent by hand; the words:
// "Always the same line"; then BUILD IT).
// While you are out on an adventure the game reads the website's version.json (tools/build_site.py) every few minutes. When a
// newer game is out ('build', or for the phone app a newer 'apk_build'), or a new ding was sent (python tools/build_site.py
// --ding renews 'ding'), Seraphine comes down in a soft beam beside the hero with a music-box chime, says her one line, leaves a
// letter and rises away. The letter opens with UPDATE (saves and reloads: the web game and the phone app's live copy load the
// newest build; the app's title card then offers a newer APK) and LATER (puts it back: it stays in the Mailbox, where UPDATE
// still works). She never comes mid-hunt (an invasion), near a boss, in a menu or a level-up card, and only once for each
// version or ding (localStorage GDM.seen). Saved on the letter: M.upd = { build, apk } (what it asks you to update to).
const GDM = { seen: 'zch_gd_seen', first: 5000, visitAfter: 40000, every: 300000, gi: 8, line: 'A new version has come, hunter. Update to keep your path clear.',
  title: 'A new version', from: 'Seraphine', text: 'A newer version of the game is ready. Press UPDATE and it loads at once, your progress kept safe. ' +
  'If now is not the moment, LATER puts this letter back in your Mailbox.', down: 1600, talk: 4600, up: 1300, safeFor: 2500, test: null };
GDM.btns = { up: { x: VW / 2 - 132, y: 0, w: 124, h: 20 }, later: { x: VW / 2 + 8, y: 0, w: 124, h: 20 } };
const gdmNative = () => typeof appIsNative === 'function' && appIsNative();
// is the version.json answer newer than the game running here?
function gdmOutdated(info) {
  if (!info || typeof appBuildNewer !== 'function') return false;
  const own = window.ZCH_BUILD || '';
  if (info.build && appBuildNewer(info.build, own)) return true;
  return gdmNative() && !!info.apk_build && appBuildNewer(info.apk_build, window.ZCH_APK_BUILD || own);
}
const gdmKey = info => `${info.build || ''}|${info.apk_build || ''}|${info.ding || ''}`;
function gdmSeen() { try { return localStorage.getItem(GDM.seen) || ''; } catch (e) { return ''; } }
// should she come for this answer? Only to a game that is out of date, once for each version; a new ding (its stamp is part of
// the key) sends her once more to everyone still out of date. A game already on the newest version never sees her.
const gdmDue = info => !!info && gdmOutdated(info) && gdmSeen() !== gdmKey(info);
async function gdmFetch() {
  if (GDM.test) return GDM.test;   // (testing on a local server: no website to ask)
  if (!window.ZCH_SITE || !window.ZCH_BUILD) return null;
  try { return await (await fetch(`${window.ZCH_SITE}version.json?t=${Date.now()}`, { cache: 'no-store' })).json(); } catch (e) { return null; }
}
// a calm moment on an adventure: no menu, no hunt, no boss close by, no level-up card, the hero up and about
function gdmCalm(game) {
  const w = game.world, p = w && w.player;
  if (game.scene !== 'world' || !w || !p || game.menu || game.levelFx || game.holeBanner || p.dead || p.hp <= 0) return false;
  if (typeof invLive === 'function' && invLive(game)) return false;
  if (game.net && game.net.duel) return false;
  if (w.interior) return false;
  return !w.actors.some(a => a.boss && !a.dead && !a.ally && Math.hypot(a.x - p.x, a.y - p.y) < 320);
}
const GDS = { next: 0, busy: false, info: null, calm: 0, vis: null, out: null, t0: 0 };
// ---------------------------------------------------------------- asking the website, waiting for a calm moment
function gdmTick(game, dt) {
  const now = performance.now();
  if (game.scene !== 'world') { GDS.calm = 0; return; }
  if (!GDS.next) { GDS.next = now + GDM.first; GDS.t0 = now; }
  if (!GDS.busy && now >= GDS.next) {
    GDS.busy = true; GDS.next = now + GDM.every;
    gdmFetch().then(info => { GDS.busy = false; if (info) { GDS.out = gdmOutdated(info) ? info : null; if (!GDS.out) GDS.info = null; } if (gdmDue(info)) GDS.info = info; }).catch(() => { GDS.busy = false; });
  }
  if (GDS.vis) { gdmVisitTick(game, dt, now); return; }
  if (!GDS.info) return;
  const tw = game.world, inTownNow = !!(GDS.out && tw && tw.isTown && tw.player && !tw.interior && tw.isTown(tw.player.x));
  GDS.calm = gdmCalm(game) && !inTownNow ? GDS.calm + dt : 0;
  if (GDS.calm >= GDM.safeFor && now - GDS.t0 >= GDM.visitAfter) gdmBegin(game, GDS.info, now);
}
function gdmBegin(game, info, now) {
  const p = game.world.player, w = game.world;
  try { localStorage.setItem(GDM.seen, gdmKey(info)); } catch (e) {}
  // she lands beside the hero, on the side with more room
  const side = p.x + 28 < w.bounds.x1 - 20 ? 1 : -1;
  GDS.vis = { at: now, info, x: p.x + side * 26, y: p.y, letter: null, sent: false, motes: [] };
  GDS.info = null; GDS.calm = 0;
  [784, 988, 1175].forEach((f, i) => setTimeout(() => typeof letterNote === 'function' && letterNote(f, 0.035), i * 220));
}
function gdmVisitTick(game, dt, now) {
  const V = GDS.vis, t = now - V.at, T1 = GDM.down, T2 = T1 + GDM.talk;
  if (t >= T2 && !V.sent) {
    V.sent = true;
    const M = sendMail(game, { title: GDM.title, from: GDM.from, text: GDM.text });
    if (M) { M.upd = { build: V.info.build || '', apk: V.info.apk_build || '' }; gdmNewsOn(M, V.info); game.save(); V.letter = M; }
    [880, 784].forEach((f, i) => setTimeout(() => typeof letterNote === 'function' && letterNote(f, 0.03), i * 200));
  }
  if (t >= T2 + GDM.up) {
    GDS.vis = null;
    // the letter opens if all is still calm; if not, it waits in the Mailbox
    if (V.letter && gdmCalm(game) && typeof mailMenu === 'function') { const m = mailMenu(); m.open = letterOpen(game, [V.letter]); m.gdm = true; game.openMenu(m); }
  }
}
// ---------------------------------------------------------------- drawing her
function gdmDraw(game, now) {
  const V = GDS.vis, w = game.world; if (!V || !w || game.scene !== 'world') return;
  const t = now - V.at, T1 = GDM.down, T2 = T1 + GDM.talk, T3 = T2 + GDM.up;
  const cam = cameraFor(w, w.player), Z = w.zoom || ZOOM;
  const ease = k => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);
  // height above the ground: falling softly in, floating, then rising away
  const fall = 1 - ease(t / T1), rise = t > T2 ? Math.pow(Math.min(1, (t - T2) / GDM.up), 2) : 0;
  const hy = 150 * fall + 160 * rise + 3 + Math.sin(now / 420) * 1.5;
  const beam = t < T1 ? Math.min(1, t / 300) : t < T2 ? 1 - 0.4 * Math.min(1, (t - T1) / 600) : 0.6 * (1 - Math.min(1, (t - T2) / GDM.up));
  const fade = t > T2 ? 1 - Math.min(1, (t - T2) / GDM.up) : Math.min(1, t / 250);
  ctx.save(); resetView(); ctx.scale(Z, Z); ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  try {
    // a narrow soft beam where she comes down
    if (beam > 0.01) {
      const g = ctx.createLinearGradient(0, V.y - 170, 0, V.y + 4);
      g.addColorStop(0, 'rgba(255,240,190,0)'); g.addColorStop(0.7, `rgba(255,240,190,${0.22 * beam})`); g.addColorStop(1, `rgba(255,246,214,${0.34 * beam})`);
      ctx.fillStyle = g; ctx.fillRect(V.x - 9, V.y - 170, 18, 174);
      ctx.fillStyle = `rgba(255,240,190,${0.25 * beam})`; ctx.beginPath(); ctx.ellipse(V.x, V.y + 1, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
    }
    // a few drifting motes
    if (V.motes.length < 10 && t < T2 && Math.random() < 0.15) V.motes.push({ x: V.x + (Math.random() - 0.5) * 16, y: V.y - Math.random() * 30, at: now });
    V.motes = V.motes.filter(m => now - m.at < 1400);
    for (const m of V.motes) { const a = (now - m.at) / 1400; ctx.fillStyle = `rgba(255,236,170,${0.8 * (1 - a)})`; ctx.fillRect(Math.round(m.x), Math.round(m.y - a * 14), 1, 1); }
    ctx.globalAlpha = fade; ctx.imageSmoothingEnabled = false;
    drawGoddessSprite(GDM.gi, V.x, V.y - hy, 1, now, V.x < w.player.x ? 3 : 1);
  } finally { ctx.restore(); }
  // her line, in a dark box over her head (screen space, readable)
  if (t > T1 - 200 && t < T2 + 200) {
    const a = Math.min(1, (t - T1 + 200) / 300) * (t > T2 ? Math.max(0, 1 - (t - T2) / 200) : 1);
    const sx = (V.x - cam.x) * Z, sy = (V.y - hy - cam.y) * Z - 34;
    const lines = mailWrap(GDM.line, 7.5, 200, 3), lw = Math.max(...lines.map(l => textW(l, 7.5))) + 16, lh = lines.length * 10 + 16;
    const bx = Math.max(6, Math.min(VW - lw - 6, sx - lw / 2)), by = Math.max(6, sy - lh);
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(20,14,10,0.9)'; rrect(ctx, bx, by, lw, lh, 5); ctx.fill();
    ctx.strokeStyle = '#d8b060'; ctx.lineWidth = 1; rrect(ctx, bx + 0.5, by + 0.5, lw - 1, lh - 1, 5); ctx.stroke();
    text('Seraphine', bx + 8, by + 7, '#e8be64', 7, 'left');
    lines.forEach((l, i) => text(l, bx + 8, by + 18 + i * 10, '#fff4d8', 7.5, 'left'));
    ctx.restore();
  }
}
// ---------------------------------------------------------------- her letter: UPDATE and LATER
const gdmDone = M => !!(M && M.upd && window.ZCH_BUILD && !appBuildNewer(M.upd.build, window.ZCH_BUILD) && !(gdmNative() && M.upd.apk && appBuildNewer(M.upd.apk, window.ZCH_APK_BUILD || window.ZCH_BUILD)));
function gdmUpdateNow(game) {
  try { localStorage.removeItem('zch_update_later'); } catch (e) {}
  try { game.save(); } catch (e) {}
  game.toast('Updating…', '#ffe9a8');
  setTimeout(() => location.reload(), 500);
}
// (her letter is shorter than a gift letter: no gifts to show, so no empty middle)
const GDL = { x: VW / 2 - 155, y: 86, w: 310, h: 188 };
// WHAT THE UPDATE BRINGS (2026-12-12, the user picked mock-up E with the changelog, js/changelog.js; BUILD IT): the website's
// version.json carries the newest update's changes ('news': { build, items, total }, tools/build_site.py). The letter keeps them
// (M.news) and, while the update is still to come, lists the first four under her words with their tags, and how many more
// WHAT'S NEW holds. The letter is taller then (GDL_NEWS).
const GDL_NEWS = { x: VW / 2 - 170, y: 40, w: 340, h: 270 }, GDM_NEWS_TEXT = 'A newer version of the game is ready. Press UPDATE and it loads at once, your progress kept safe. Here is what it brings:';
function gdmNewsOn(M, info) {
  const N = info && info.news;
  if (N && Array.isArray(N.items) && N.items.length && (!N.build || N.build === info.build || N.build === info.apk_build))
    M.news = { items: N.items.slice(0, 4).map(it => ({ kind: String(it.kind || 'changed'), text: String(it.text || '').slice(0, 140) })), total: Math.max(N.items.length, N.total | 0) };
}
const gdmBox = M => M && M.news && !gdmDone(M) ? GDL_NEWS : GDL;
function gdmLetterBtns(M) { const X = gdmBox(M), y = X.y + X.h - 34; GDM.btns.up.y = y; GDM.btns.later.y = y; return GDM.btns; }
{
  const base = updateLetter;
  updateLetter = (game, m) => {
    const L = m.open, M0 = L && L.list.length === 1 && L.list[0];
    if (!M0 || !M0.upd) return base(game, m);
    const k = navInput(), B = gdmLetterBtns(M0), done = gdmDone(M0), X = gdmBox(M0);
    const close = () => { m.open = null; if (m.gdm) game.closeMenu(); };
    if (k.back || (mouse.click && !clicked(X.x, X.y, X.w, X.h))) { mouse.click = false; close(); return; }
    if (done) { if (k.ok || btnHit(B.later) || btnHit(B.up)) close(); return; }
    if (k.ok || btnHit(B.up)) { gdmUpdateNow(game); close(); return; }
    if (btnHit(B.later)) close();
  };
  const baseDraw = drawLetter;
  drawLetter = (game, m, now) => {
    const L = m.open, M0 = L && L.list.length === 1 && L.list[0];
    if (!M0 || !M0.upd) return baseDraw(game, m, now);
    gdmDrawLetter(game, M0, now);
  };
}
function gdmDrawLetter(game, M, now) {
  const X = gdmBox(M), pr = game.profile, done = gdmDone(M), B = gdmLetterBtns(M), news = X === GDL_NEWS;
  ctx.fillStyle = 'rgba(6,4,12,0.62)'; ctx.fillRect(0, 0, VW, VH);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 10 * RES; ctx.shadowOffsetY = 3 * RES;
  const bg = ctx.createLinearGradient(0, X.y, 0, X.y + X.h); bg.addColorStop(0, '#2c2016'); bg.addColorStop(1, '#1a120c');
  ctx.fillStyle = bg; rrect(ctx, X.x, X.y, X.w, X.h, 6); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#c89a4a'; ctx.lineWidth = 1.2; rrect(ctx, X.x + 0.6, X.y + 0.6, X.w - 1.2, X.h - 1.2, 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,190,100,0.35)'; ctx.lineWidth = 0.8; rrect(ctx, X.x + 4, X.y + 4, X.w - 8, X.h - 8, 4); ctx.stroke();
  mailSeal(VW / 2, X.y + 2, 12, !done, now);
  const name = (pr.look && pr.look.name) || 'Hunter', lx = X.x + 20;
  text(M.title, VW / 2, X.y + 24, '#ffe9a8', 8);
  let y = X.y + 40;
  text(`Dear ${name},`, lx, y, '#e8be64', 7.5, 'left'); y += 12;
  const body = done ? 'You have the newest version already. Thank you for keeping your path clear, hunter.' : news ? GDM_NEWS_TEXT : M.text;
  const lines = mailWrap(body, 7, X.w - 40, 6);
  lines.forEach((ln, i) => text(ln, lx, y + i * 10, '#f0e8d4', 7, 'left')); y += lines.length * 10 + 4;
  if (news) {   // the changes, each with its tag, two rows at most
    y += 4;
    for (const it of M.news.items) {
      const ls = mailWrap(it.text, 7.5, X.w - 40 - 56, 2);
      if (typeof drawNewsTag === 'function') drawNewsTag(it.kind, lx, y + 1);
      ls.forEach((ln, i) => text(ln, lx + 56, y + 1.5 + i * 10, '#fff6e4', 7.5, 'left')); y += ls.length * 10 + 5;
    }
    const more = M.news.total - M.news.items.length;
    if (more > 0) { text(`+ ${more} more in WHAT’S NEW (N on the hub)`, lx + 56, y + 1, '#ffd27a', 7.5, 'left'); y += 13; }
  }
  text(`— ${M.from}`, X.x + X.w - 20, y, '#e8be64', 7.5, 'right');
  // her picture, small, in a soft glow
  const py = X.y + X.h - 44, gl = ctx.createRadialGradient(VW / 2, py - 14, 2, VW / 2, py - 14, 30);
  gl.addColorStop(0, 'rgba(255,236,170,0.35)'); gl.addColorStop(1, 'rgba(255,236,170,0)'); ctx.fillStyle = gl; ctx.fillRect(VW / 2 - 30, py - 46, 60, 60);
  ctx.save(); ctx.imageSmoothingEnabled = false; drawGoddessSprite(GDM.gi, VW / 2, py + Math.sin(now / 500), 1, now); ctx.restore();
  const btn = (R, label, lit) => {
    const hov = mouse.x >= R.x && mouse.x < R.x + R.w && mouse.y >= R.y && mouse.y < R.y + R.h;
    ctx.fillStyle = hov ? 'rgba(70,48,24,0.95)' : 'rgba(42,28,16,0.95)'; rrect(ctx, R.x, R.y, R.w, R.h, 5); ctx.fill();
    ctx.strokeStyle = lit ? '#ffd27a' : '#a08a60'; ctx.lineWidth = 1; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 5); ctx.stroke();
    text(label, R.x + R.w / 2, R.y + R.h / 2 + 0.4, '#ffe9a8', 7);
  };
  if (done) btn({ x: VW / 2 - 62, y: B.up.y, w: 124, h: 20 }, 'CLOSE (Enter)', true);
  else { btn(B.up, 'UPDATE (Enter)', true); btn(B.later, 'LATER', false); }
  text(done ? 'Esc: close' : 'Esc: later (the letter stays in your Mailbox)', VW / 2, X.y + X.h - 8, '#9a917c', 7);
}
// ---------------------------------------------------------------- SHE WAITS IN EVERY TOWN
// (2026-12-08, the user: "make sure goddess for update appears in all towns until update happens", then BUILD IT)
// While the website has a newer game than this one (GDS.out, renewed at every check), Seraphine stands beside the waystone of
// Hearthvale and of each outpost town, floating in a soft beam. Enter (or a tap on her) opens her UPDATE / LATER letter. Once the
// game is up to date the next check clears GDS.out and she is gone.
const gdmTownOn = w => !!(GDS.out && !GDS.vis && w && w.overworld && !w.interior && w.player && typeof homeStones === 'function');
function gdmTownSpots(w) {
  if (w.gdmSpots) return w.gdmSpots;
  // (beside each waystone, clear of its name tag; Hearthvale's well stands close by on the right, so she waits a little further out)
  return (w.gdmSpots = homeStones(w).map(H => { const o = findOpen(w, H.x + (H.town == null ? 74 : 48), H.y + 4); return { x: Math.round(o.x), y: Math.round(o.y) }; }));
}
const gdmTownNear = w => gdmTownOn(w) ? gdmTownSpots(w).find(S => Math.hypot(w.player.x - S.x, w.player.y - S.y) < 22) || null : null;
function gdmTownTalk(game) {
  const pr = game.profile, info = GDS.out; if (!pr || !info) return;
  pr.mail = Array.isArray(pr.mail) ? pr.mail : [];
  let M = pr.mail.find(L => L.upd && L.upd.build === (info.build || '') && L.upd.apk === (info.apk_build || ''));
  if (!M) { M = sendMail(game, { title: GDM.title, from: GDM.from, text: GDM.text }, true); if (!M) return; M.upd = { build: info.build || '', apk: info.apk_build || '' }; gdmNewsOn(M, info); game.save(); }
  try { localStorage.setItem(GDM.seen, gdmKey(info)); } catch (e) {}
  GDS.info = null;
  [784, 988].forEach((f, i) => setTimeout(() => typeof letterNote === 'function' && letterNote(f, 0.03), i * 200));
  const m = mailMenu(); m.open = letterOpen(game, [M]); m.gdm = true; game.openMenu(m);
}
function gdmTownDraw(w, now, items) {
  const p = w.player;
  for (const S of gdmTownSpots(w)) {
    if (Math.abs(S.x - p.x) > 460 || Math.abs(S.y - p.y) > 320) continue;
    items.push({ y: S.y, draw: () => {
      const g = ctx.createLinearGradient(0, S.y - 120, 0, S.y + 4);
      g.addColorStop(0, 'rgba(255,240,190,0)'); g.addColorStop(0.75, 'rgba(255,240,190,0.13)'); g.addColorStop(1, 'rgba(255,246,214,0.22)');
      ctx.fillStyle = g; ctx.fillRect(S.x - 8, S.y - 120, 16, 124);
      ctx.fillStyle = 'rgba(255,240,190,0.2)'; ctx.beginPath(); ctx.ellipse(S.x, S.y + 1, 11, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      const k = Math.floor(now / 260) % 5, my = (now / 40) % 30;
      ctx.fillStyle = 'rgba(255,236,170,0.7)'; ctx.fillRect(S.x - 5 + k * 2, Math.round(S.y - 6 - my), 1, 1);
      ctx.save(); ctx.imageSmoothingEnabled = false;
      drawGoddessSprite(GDM.gi, S.x, S.y - 4 + Math.sin(now / 600) * 1.5, 1, now, p.x < S.x ? 3 : 1);
      ctx.restore();
      if (typeof worldTag === 'function') worldTag([['Seraphine', '#ffffff', 7.5], [GDM.title, '#ffe9a8', 7]], S.x, S.y - 40);
      if (Math.hypot(p.x - S.x, p.y - S.y) < 22) text('Enter: talk to her', S.x, S.y + 12, '#ffe9a8', 7);
    } });
  }
}
// ---------------------------------------------------------------- hooks
{
  const base = updateWorldScene;
  updateWorldScene = (dt, ...rest) => { const r = base(dt, ...rest); try { if (window.GAME) gdmTick(window.GAME, dt); } catch (e) {} return r; };
  // (an online co-op guest runs netGuestFrame instead: she visits them too)
  if (typeof netGuestFrame === 'function') { const baseG = netGuestFrame; netGuestFrame = (game, dt, ...rest) => { const r = baseG(game, dt, ...rest); try { gdmTick(game, dt); } catch (e) {} return r; }; }
  const baseDraw = drawScene;
  drawScene = (now, ...rest) => { const r = baseDraw(now, ...rest); try { if (window.GAME && GDS.vis) gdmDraw(window.GAME, now); } catch (e) {} return r; };
  // (her town spots: drawn with the waystones, and Enter by her before any other town talk)
  const baseSafe = drawSafePoints;
  drawSafePoints = (w, now, items) => { const r = baseSafe(w, now, items); try { if (gdmTownOn(w)) gdmTownDraw(w, now, items); } catch (e) {} return r; };
  const baseHome = homeInteract;
  homeInteract = (game, w) => { if (gdmTownNear(w)) { gdmTownTalk(game); return true; } return baseHome(game, w); };
}
// a test hook: gdmTest() sends her down at the next calm moment, as a new version would (on any server)
function gdmTest(info) { GDM.test = info || { build: 'test-29991231235959', ding: '' }; try { localStorage.removeItem(GDM.seen); } catch (e) {} GDS.next = 1; GDS.info = null; GDS.out = null; }

;
// ==== js/changelog.js ====
'use strict';
// WHAT'S NEW (2026-12-12, a player: "it would be good to add a changelog, since you seem to be removing, tweaking and adding a bunch
// of features frequently"; the user picked mock-ups D, E and F, then BUILD IT).
//   THE LIST    assets/changelog.json, the one source the game and the website share:
//                 { next: { approved, items }, released: [{ date: 'YYYY-MM-DD', build, items: [{ kind, text }] }] }
//               kind is new / changed / fixed / removed; text is one plain line for players. Newest first. 'next' gathers the
//               lines for the update being built (each BUILD IT adds its line); tools/build_release.py turns it into the newest
//               released entry in the build's own copy (and stops if it is empty or not approved), tools/deploy_github.py moves it
//               into 'released' here once the push is up, and tools/build_site.py shows the same list on the website.
//   THE PAGE    WHAT'S NEW (menu type 'news'): the updates down the left (newest first, a dot on each not read yet), the chosen
//               one's changes on the right, each with its tag. Opened from the hub (NEWS, key N), the pause menu, or from the
//               toast after an update. Opening it marks every update read (localStorage NEWS.seen, per device).
//   ON THE HUB  a small scroll with gold rods beside RANKING, its count the updates not read yet.
// (On this PC's test server the list still holds 'next': it shows first, as "Not out yet", so the wording can be checked in game.)
const NEWS = { url: 'assets/changelog.json', seen: 'zch_news_seen', list: null, busy: false, told: false,
  hub: { x: VW - 147, y: 22, r: 12, hit: { x: VW - 171, y: 4, w: 48, h: 44 } },
  kinds: { new: ['NEW', '#1c4a2a', '#9affb4'], changed: ['CHANGED', '#1c3460', '#a6d8ff'], fixed: ['FIXED', '#54400e', '#ffdc80'], removed: ['REMOVED', '#561c1c', '#ffaca0'] },
  P: { x: 96, y: 34, w: 448, h: 296 } };
const NEWS_MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const newsDate = E => { if (E.next) return 'Not out yet'; const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(E.date || ''); return m ? `${+m[3]} ${NEWS_MON[+m[2] - 1]} ${m[1]}` : (E.date || ''); };
const newsDateShort = E => E.next ? 'Next' : newsDate(E).replace(/ \d{4}$/, '');
function newsLoad() {
  if (NEWS.list || NEWS.busy) return; NEWS.busy = true;
  fetch(`${NEWS.url}?v=${encodeURIComponent(window.ZCH_BUILD || String(Date.now()))}`).then(r => r.json()).then(d => {
    const L = (Array.isArray(d.released) ? d.released : []).filter(E => E && Array.isArray(E.items) && E.items.length);
    if (d.next && Array.isArray(d.next.items) && d.next.items.length) L.unshift({ next: true, items: d.next.items });
    NEWS.list = L;
  }).catch(() => { NEWS.list = []; }).finally(() => { NEWS.busy = false; });
}
const newsSeen = () => { try { return localStorage.getItem(NEWS.seen) || ''; } catch (e) { return ''; } };
const newsReleased = () => (NEWS.list || []).filter(E => !E.next);
// the updates not read yet: those above the last one read (a device that never opened the page counts only the newest)
function newsUnread() {
  const L = newsReleased(); if (!L.length) return 0;
  const s = newsSeen(); if (!s) return 1;
  const i = L.findIndex(E => E.build === s); return i < 0 ? Math.min(9, L.length) : i;
}
function newsMarkRead() { const L = newsReleased(); if (L.length) try { localStorage.setItem(NEWS.seen, L[0].build || L[0].date || '1'); } catch (e) {} }
function newsMenu() { newsLoad(); const m = { type: 'news', cur: 0, iscroll: 0, unread: newsUnread() }; newsMarkRead(); return m; }
// the page's parts
const newsListRect = () => { const P = NEWS.P; return { x: P.x + 16, y: P.y + 36, w: 92, rowH: 22, rows: 9 }; };
const newsBtns = () => { const P = NEWS.P, y = P.y + P.h - 30; return { guide: { x: P.x + 16, y, w: 110, h: 18, label: 'GUIDE (G)' }, ok: { x: P.x + P.w - 126, y, w: 110, h: 18, label: 'OK (Enter)' } }; };
const newsItemsRect = () => { const P = NEWS.P; return { x: P.x + 120, y: P.y + 36, w: P.w - 136, h: P.h - 76 }; };
// one change, laid out: its tag, then its words wrapped to the room beside the tag (7.5 px; a long line takes two or three rows)
function newsItemLines(it, w) { return mailWrap(String(it.text || ''), 7.5, w - 58, 3); }
function newsItemRows(E, w) { return (E ? E.items : []).map(it => ({ it, lines: newsItemLines(it, w) })); }
function newsOpenGuide(game) { try { window.open('guide/index.html', '_blank'); } catch (e) {} game.toast('The guide opened in a new tab', '#b8e0a0'); }
function updateNews(game, m) {
  if (!NEWS.list) newsLoad();
  const L = NEWS.list || [], k = navInput(), B = newsBtns(), LR = newsListRect();
  if (k.back || k.ok || btnHit(B.ok)) { game.closeMenu(); return; }
  if (hit('KeyG') || btnHit(B.guide)) { newsOpenGuide(game); return; }
  const to = i => { i = clamp(i, 0, Math.max(0, L.length - 1)); if (i !== m.cur) { m.cur = i; m.iscroll = 0; } };
  if (k.u) to(m.cur - 1); if (k.d) to(m.cur + 1);
  const top = clamp(m.cur - LR.rows + 1, 0, Math.max(0, L.length - LR.rows));
  for (let r = 0; r < LR.rows; r++) if (clicked(LR.x, LR.y + r * LR.rowH, LR.w, LR.rowH - 3)) to(top + r);
  // a long update scrolls its changes with ←→ (or Q / E)
  const IR = newsItemsRect(), rows = newsItemRows(L[m.cur], IR.w), n = rows.length;
  if (k.r || hit('KeyE')) m.iscroll = Math.min(Math.max(0, n - 1), m.iscroll + 1);
  if (k.l || hit('KeyQ')) m.iscroll = Math.max(0, m.iscroll - 1);
}
function drawNewsTag(kind, x, cy) {
  const K = NEWS.kinds[kind] || NEWS.kinds.changed, w = textW(K[0], 7) + 10;
  ctx.fillStyle = K[1]; rrect(ctx, x, cy - 6, w, 12, 3); ctx.fill();
  ctx.strokeStyle = K[2]; ctx.lineWidth = 0.7; rrect(ctx, x + 0.4, cy - 5.6, w - 0.8, 11.2, 3); ctx.stroke();
  text(K[0], x + w / 2, cy + 0.5, K[2], 7);
}
function drawNews(game, m, now) {
  const P = NEWS.P, L = NEWS.list, LR = newsListRect(), IR = newsItemsRect(), B = newsBtns();
  ctx.fillStyle = 'rgba(14,8,4,0.68)'; ctx.fillRect(0, 0, VW, VH);
  zWindow(P.x, P.y, P.w, P.h);
  goldText('WHAT’S NEW', VW / 2, P.y + 17, 14, { spacing: 2, glow: 'rgba(255,200,80,0.5)' });
  if (!L) { text('Opening the list…', VW / 2, P.y + 120, '#f4ecd8', 8); return; }
  if (!L.length) { text('No updates listed yet.', VW / 2, P.y + 120, '#f4ecd8', 8); }
  // the updates, newest first
  const top = clamp(m.cur - LR.rows + 1, 0, Math.max(0, L.length - LR.rows));
  for (let r = 0; r < LR.rows && top + r < L.length; r++) {
    const i = top + r, E = L[i], y = LR.y + r * LR.rowH, on = i === m.cur, unread = !E.next && i - (L[0].next ? 1 : 0) < m.unread;
    ctx.fillStyle = on ? 'rgba(120,84,30,0.9)' : 'rgba(0,0,0,0.3)'; rrect(ctx, LR.x, y, LR.w, LR.rowH - 3, 4); ctx.fill();
    ctx.strokeStyle = on ? '#ffd23f' : 'rgba(201,168,90,0.45)'; ctx.lineWidth = on ? 0.9 : 0.6; rrect(ctx, LR.x + 0.5, y + 0.5, LR.w - 1, LR.rowH - 4, 4); ctx.stroke();
    const first = i === (L[0].next ? 1 : 0) && !E.next;
    text(newsDateShort(E), LR.x + 8, y + (first || E.next ? 6.5 : 9.5), on ? '#ffe9a8' : '#f4ecd8', 8, 'left');
    if (first) text('Newest', LR.x + 8, y + 14.5, on ? '#ffe2a0' : '#e8dcc0', 7, 'left');
    else if (E.next) text('test copy only', LR.x + 8, y + 14.5, '#e8dcc0', 7, 'left');
    if (unread) { ctx.fillStyle = '#ff7a64'; ctx.beginPath(); ctx.arc(LR.x + LR.w - 8, y + 6, 2.6, 0, 7); ctx.fill(); }
  }
  if (L.length > LR.rows) text(`${top + 1}–${Math.min(L.length, top + LR.rows)} of ${L.length}`, LR.x + LR.w / 2, LR.y + LR.rows * LR.rowH + 2, '#e8dcc0', 7);
  // the chosen update's changes
  const E = L[m.cur];
  if (E) {
    text(E.next ? 'Coming in the next update' : `${newsDate(E)}`, IR.x, IR.y + 5, '#ffd27a', 8, 'left');
    const rows = newsItemRows(E, IR.w); let y = IR.y + 20, shown = 0;
    for (let i = m.iscroll; i < rows.length; i++) {
      const R = rows[i], h = R.lines.length * 10 + 6; if (y + h > IR.y + IR.h - 4) break;
      drawNewsTag(R.it.kind, IR.x, y + 5);
      R.lines.forEach((ln, j) => text(ln, IR.x + 58, y + 5.5 + j * 10, '#fff6e4', 7.5, 'left'));
      y += h; shown++;
    }
    if (m.iscroll > 0 || m.iscroll + shown < rows.length) text(`${m.iscroll > 0 ? '◀ ' : ''}${m.iscroll + 1}–${m.iscroll + shown} of ${rows.length}${m.iscroll + shown < rows.length ? ' ▶' : ''}`, IR.x + IR.w, IR.y + IR.h - 2, '#e8dcc0', 7, 'right');
  }
  for (const b of [B.guide, B.ok]) {
    const hov = mouse.x >= b.x && mouse.x < b.x + b.w && mouse.y >= b.y && mouse.y < b.y + b.h;
    ctx.fillStyle = hov ? 'rgba(90,50,20,0.95)' : 'rgba(40,24,12,0.9)'; rrect(ctx, b.x, b.y, b.w, b.h, 5); ctx.fill();
    ctx.strokeStyle = goldFrameGrad(b.y, b.h); ctx.lineWidth = 1; rrect(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 5); ctx.stroke();
    text(b.label, b.x + b.w / 2, b.y + b.h / 2 + 0.4, '#ffe9a8', 7.5);
  }
  text('Newest first · the same list as on the website', VW / 2, B.ok.y + 9.4, '#f0e6d0', 7);
  text('↑↓ update · ←→ more changes · G guide · Enter / Esc close', VW / 2, P.y + P.h + 10, '#e8dcc0', 7);
}
MAIN_MENU_UPDATE.news = (g, m2) => updateNews(g, m2);
MAIN_MENU_DRAW.news = (g, m2, t) => drawNews(g, m2, t);
// ---- the hub: a small scroll with gold rods, its count, NEWS (N) under it
function newsScroll(x, y, hov, now) {
  const s = hov ? 1.08 : 1, w = 14 * s, h = 16 * s, bob = Math.sin(now / 800) * 0.8; y += bob;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(x, y + h / 2 + 5, 11, 2.5, 0, 0, 7); ctx.fill();
  // the parchment, a little lighter at the middle, its lines of writing
  const pg = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0); pg.addColorStop(0, '#cdb487'); pg.addColorStop(0.5, '#f6e8c4'); pg.addColorStop(1, '#c8ab78');
  ctx.fillStyle = pg; ctx.fillRect(x - w / 2, y - h / 2, w, h);
  ctx.strokeStyle = 'rgba(110,76,36,0.8)'; ctx.lineWidth = 0.7; ctx.strokeRect(x - w / 2 + 0.35, y - h / 2, w - 0.7, h);
  ctx.fillStyle = 'rgba(96,66,30,0.75)'; for (let i = 0; i < 4; i++) ctx.fillRect(x - w / 2 + 3, y - h / 2 + 3.5 + i * 3.2, (i === 3 ? 0.55 : 1) * (w - 6), 1);
  // the two rods, gold, with round knobs
  for (const ry of [y - h / 2, y + h / 2]) {
    ctx.fillStyle = rkGold(x - w / 2 - 3, ry - 2, x + w / 2 + 3, ry + 2); rrect(ctx, x - w / 2 - 2, ry - 2, w + 4, 4, 2); ctx.fill();
    ctx.strokeStyle = 'rgba(70,44,10,0.85)'; ctx.lineWidth = 0.6; rrect(ctx, x - w / 2 - 2, ry - 2, w + 4, 4, 2); ctx.stroke();
    ctx.fillStyle = '#ffe9a8'; for (const kx of [x - w / 2 - 3.2, x + w / 2 + 3.2]) { ctx.beginPath(); ctx.arc(kx, ry, 1.6, 0, 7); ctx.fill(); }
  }
}
function drawHubNews(game, now) {
  if (!NEWS.list) newsLoad();
  const S = NEWS.hub, H = S.hit, n = newsUnread(), hov = mouse.x >= H.x && mouse.x < H.x + H.w && mouse.y >= H.y && mouse.y < H.y + H.h;
  // NEWS ICON (2026-12-13, the user's painted scroll on a crystal stand, tools/art/newsicon): drawn like the RANKING icon beside
  // it, 31 px across and 33 when hovered, on the same line; the drawn scroll stands in until the picture loads
  const im = img('assets/news_icon.png'), IS = hov ? 33 : 31;
  if (im && im.complete && im.naturalWidth) { ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(im, S.x - IS / 2, S.y - 1 - IS / 2, IS, IS); ctx.restore(); }
  else newsScroll(S.x, S.y - 1, hov, now);
  if (n > 0) {   // the count, as the mail seal shows it
    const s = String(n), w = Math.max(11, textW(s, 7) + 6), bx = S.x + 6, by = S.y - S.r - 1;
    ctx.fillStyle = '#b8323a'; rrect(ctx, bx, by, w, 11, 5.5); ctx.fill();
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 0.8; rrect(ctx, bx + 0.4, by + 0.4, w - 0.8, 10.2, 5); ctx.stroke();
    text(s, bx + w / 2, by + 5.8, '#ffffff', 7);
  }
  // (the label's backing fits its words, so NEWS, RANKING and MAIL never run into each other: 2026-12-13)
  { const lw = textW('NEWS (N)', 7.5) + 8; ctx.fillStyle = 'rgba(8,6,16,0.8)'; rrect(ctx, S.x - lw / 2, S.y + S.r + 3, lw, 11, 4); ctx.fill(); }
  text('NEWS (N)', S.x, S.y + S.r + 8.8, n > 0 ? '#ffe9a8' : '#ffffff', 7.5);
}
{ const dh = drawHub; drawHub = (game, m, now) => { dh(game, m, now); if (game.profile) drawHubNews(game, now); };
  const uh = updateHub; updateHub = (game, m, dt) => {
    const H = NEWS.hub.hit;
    if (game.profile && (hit('KeyN') || clicked(H.x, H.y, H.w, H.h))) { game.openMenu(newsMenu()); return; }
    // (once per new update, a calm note on the hub: what's new is waiting)
    if (game.profile && !NEWS.told && NEWS.list) { NEWS.told = true; const n = newsUnread(); if (n && newsSeen()) game.toast(`What’s new: ${n} update${n > 1 ? 's' : ''} to read · press N or tap NEWS`, '#ffe9a8'); }
    uh(game, m, dt);
  }; }
// ---- the pause menu: WHAT'S NEW, under RANKING
{ const row = { id: 'news', title: 'WHAT’S NEW', sub: 'Every change to the game, newest first', col: '#ffe9a8' };
  pauseRowAdd(row, { after: 'rank' });
  // (endgaterows.js keeps the full list, loaded before this file: the row goes in there too, or the next trim drops it)
  if (typeof ROW_FULL === 'object' && !ROW_FULL.pause.some(o => o.id === 'news')) { const i = ROW_FULL.pause.findIndex(o => o.id === 'rank'); ROW_FULL.pause.splice(i >= 0 ? i + 1 : ROW_FULL.pause.length - 1, 0, row); }
  const up = updatePause;
  updatePause = (game, m, dt) => {
    if (!m.view) { const i = pauseRowIdx('news');
      if (i >= 0) { const B = PAUSE_BTN(i), k = navInput();
        if ((m.cur === i && k.ok) || clicked(B.x, B.y, B.w, B.h)) { game.closeMenu(); game.openMenu(newsMenu()); return; } } }
    return up(game, m, dt);
  }; }
newsLoad();

;
// ==== js/phonepills.js ====
'use strict';
// NO SIDE PILLS ON PHONES (2026-11-30, the user: "remove the letters on the side, the one that says partner etc remove all of them
// from phone version already has something els better on top"). On a phone the side pills (G: Partner, X: Log, Z: Workshop,
// O: Sets, U: Tower, P: Tier/CLAIM!) are not drawn: the phone's own buttons along the top reach the same screens. Their tap areas
// go too (moved off screen while touch is on, put back when it is off), so no invisible button catches a tap. Keyboards and the
// desktop keep them as they were.
const PPILLS = { saved: new Map() };
const ppPhone = () => typeof TOUCH !== 'undefined' && !!TOUCH.on;
const ppRects = () => [typeof HERO_P === 'object' && HERO_P.pill, typeof GLOG === 'object' && GLOG.pill, typeof CRAFT === 'object' && CRAFT.pill,
  typeof SETS === 'object' && SETS.pill, typeof TOWER === 'object' && TOWER.pill, typeof SEASON === 'object' && SEASON.pill].filter(Boolean);
function ppSync() {
  const phone = ppPhone();
  for (const P of ppRects()) {
    if (phone && !PPILLS.saved.has(P)) { PPILLS.saved.set(P, P.x); P.x = -9999; }
    else if (!phone && PPILLS.saved.has(P)) { P.x = PPILLS.saved.get(P); PPILLS.saved.delete(P); }
  }
}
for (const nm of ['drawPartnerPill', 'drawLogPill', 'drawCraftPill', 'drawSetsPill', 'drawTowerPill', 'drawSeasonPill']) {
  try {
    const base = window[nm]; if (typeof base !== 'function') continue;
    const wrapped = function (...a) { ppSync(); if (ppPhone()) return; return base.apply(this, a); };
    if (nm === 'drawPartnerPill') drawPartnerPill = wrapped; else if (nm === 'drawLogPill') drawLogPill = wrapped; else if (nm === 'drawCraftPill') drawCraftPill = wrapped;
    else if (nm === 'drawSetsPill') drawSetsPill = wrapped; else if (nm === 'drawTowerPill') drawTowerPill = wrapped; else drawSeasonPill = wrapped;
  } catch (e) {}
}
{ const uw = updateWorldScene; updateWorldScene = dt => { try { ppSync(); } catch (e) {} return uw(dt); }; }

;
// ==== js/puzzle.js ====
'use strict';
// THE HUNTERS' PORTRAIT (2026-11-30, the user: "add puzzles in-game kill 1000 of that enemy you get a puzzle piece ... shows
// up same way a black hole message shows up but shows a puzzle piece instead and adds to the portrait example: kirby games",
// then "i want 1 portait that fills the pieces after its complete you get a unique Level card for completing it"; of the
// mock-ups they took pop-up B (the Kirby fly-in) and Screen 2 (the night stage), and asked for the plop into place).
//   PIECES     one jigsaw of PUZ.cols x PUZ.rows pieces, cut from a picture (PUZ.pic: the user's Zenonia banner). Every
//              PUZ.per kills of ONE kind of monster (the Monster Book's count, pr.book, so co-op kills and kills from before
//              this existed count too) gives a piece, at 1000, 2000, 3000... of that kind; it fills a random empty spot.
//   THE POP-UP a piece pops up in the middle (a soft chime), a card under it names the monster; then it floats in an arc to
//              a small portrait in the top-right corner and plops into its spot (a squash, a sparkle ring, a three-note chime).
//              It waits for level-ups, banners, the black hole's message, title sweeps and open menus, and never shakes.
//   THE PAGE   the Journal's PORTRAIT tab (after MONSTERS): the portrait on a purple night stage, the count, and the three
//              kinds of monster closest to their next piece. Pieces you have not seen there yet drop into place, one by one.
//              Arrows (or the mouse / a tap) pick a piece: it says which monster gave it.
//   THE CARD   the last piece sends a letter with THE HUNTERS' PORTRAIT, a level card (hollowsoul.js: no rank, levels for ever
//              from kills, one per player). Its window shows the banner's winged logo. Its spell PIECE BY PIECE drops puzzle pieces
//              on the foes near you; Layer and Ki give it its own twists (FRAMED, MISSING PIECES; levelcast.js).
// Saved: pr.puz = { got: { slot: species }, by: { species: pieces given }, seen: { slot: 1 }, done: time }.
// THE PICTURE (2026-11-30, later: the user sent their Zenonia banner, "the image of the card for the portrait is the zenonia logo"):
// the winged ZENONIA logo and a fan of card backs on a starry night, 1360 x 480 (assets/puzzle_portrait.jpg, from
// discord_profile_banner45.png). It is wide, so the jigsaw is 8 x 3 (still 24 pieces, square ones), cut from the banner less
// 40 px each side (crop); focus is the logo's middle, which the card's window shows. (It was the Verdant Fields painting, 6 x 4.)
const PUZ = { cols: 8, rows: 3, per: 1000, pic: 'assets/puzzle_portrait.jpg', crop: [40, 0, 1280, 480], focus: [547, 240], name: "THE HUNTERS' PORTRAIT",
  mail: 'puzzlePortrait', col: '#c9a8ff', gold: '#ffe08a', mini: { x: VW - 212, y: 92, w: 192, h: 72 },
  page: { x: 110, y: 62, w: 420, h: 158 }, t: { pop: 380, hold: 1500, fly: 2300, plop: 2650, out: 3300, end: 3700 } };
PUZ.n = PUZ.cols * PUZ.rows;
// ---------------------------------------------------------------- the jigsaw's shape
// every inner edge gets a knob pushed one way or the other, from a fixed seed, so a piece always matches its neighbours
const PUZ_EDGE = (() => {
  let s = 20261130; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, H = [], V = [];
  for (let y = 0; y < PUZ.rows; y++) { H[y] = []; for (let x = 0; x < PUZ.cols - 1; x++) H[y][x] = r() < 0.5 ? 1 : -1; }
  for (let y = 0; y < PUZ.rows - 1; y++) { V[y] = []; for (let x = 0; x < PUZ.cols; x++) V[y][x] = r() < 0.5 ? 1 : -1; }
  return { H, V };
})();
// one edge from (x0,y0) to (x1,y1); k pushes its knob out to the left of the direction of travel (0: a flat border)
function puzEdge(g, x0, y0, x1, y1, k) {
  if (!k) { g.lineTo(x1, y1); return; }
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy * k, ny = ux * k;
  const P = (a, b) => [x0 + ux * L * a + nx * L * b, y0 + uy * L * a + ny * L * b];
  const p = [P(0.36, 0), P(0.40, 0.02), P(0.34, 0.22), P(0.5, 0.24), P(0.66, 0.22), P(0.60, 0.02), P(0.64, 0)];
  g.lineTo(...p[0]); g.bezierCurveTo(...p[1], ...p[2], ...p[3]); g.bezierCurveTo(...p[4], ...p[5], ...p[6]); g.lineTo(x1, y1);
}
// the outline of piece i of a portrait drawn at x, y, w, h
function puzPath(g, i, x, y, w, h) {
  const c = i % PUZ.cols, r = Math.floor(i / PUZ.cols), pw = w / PUZ.cols, ph = h / PUZ.rows, X = x + c * pw, Y = y + r * ph, E = PUZ_EDGE;
  const top = r ? -E.V[r - 1][c] : 0, right = c < PUZ.cols - 1 ? E.H[r][c] : 0, bot = r < PUZ.rows - 1 ? E.V[r][c] : 0, left = c ? -E.H[r][c - 1] : 0;
  g.beginPath(); g.moveTo(X, Y);
  puzEdge(g, X, Y, X + pw, Y, -top); puzEdge(g, X + pw, Y, X + pw, Y + ph, -right); puzEdge(g, X + pw, Y + ph, X, Y + ph, -bot); puzEdge(g, X, Y + ph, X, Y, -left);
  g.closePath();
}
const puzPic = () => { const im = img(PUZ.pic); return im && im.complete && im.naturalWidth ? im : null; };
function puzPaint(g, x, y, w, h) {
  const im = puzPic(), C = PUZ.crop;
  if (im) g.drawImage(im, C[0], C[1], C[2], C[3], x, y, w, h);
  else { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#f0d8a0'); gr.addColorStop(0.5, '#6a9a50'); gr.addColorStop(1, '#3a5a2a'); g.fillStyle = gr; g.fillRect(x, y, w, h); }
}
// ---------------------------------------------------------------- the save
function puzState(pr) { const P = pr.puz = pr.puz || {}; P.got = P.got || {}; P.by = P.by || {}; P.seen = P.seen || {}; return P; }
const puzCount = pr => Object.keys(puzState(pr).got).length;
// pieces owed to one kind of monster: one for every PUZ.per of its kills, while empty spots last
function puzCheck(game, sp) {
  const pr = game.profile; if (!pr || !sp || !pr.book) return 0;
  const P = puzState(pr), owed = Math.floor((pr.book[sp] || 0) / PUZ.per); let n = 0;
  while ((P.by[sp] || 0) < owed) {
    const free = []; for (let i = 0; i < PUZ.n; i++) if (P.got[i] == null) free.push(i);
    if (!free.length) break;
    const slot = free[Math.floor(Math.random() * free.length)];
    P.got[slot] = sp; P.by[sp] = (P.by[sp] || 0) + 1; n++;
    const cnt = puzCount(pr), last = cnt >= PUZ.n;
    if (last && !P.done) P.done = Date.now();
    (game.puzQ = game.puzQ || []).push({ slot, sp, kills: P.by[sp] * PUZ.per, n: cnt, last });
    if (last) { game.toast(`${PUZ.name} is whole! A level card is on its way to your mailbox`, PUZ.col); puzMailTick(game); }
  }
  if (n) game.save();
  return n;
}
{ const mk = mbookKill; mbookKill = (game, sp, where) => { const r = mk(game, sp, where); try { puzCheck(game, sp); } catch (e) { console.warn('puzzle', e); } return r; }; }
// once per hero loaded: kills from before (pr.book) settle up (their pop-ups come one by one)
function puzSync(game) {
  const pr = game.profile; if (!pr || game.puzSynced === pr) return; game.puzSynced = pr;
  for (const sp of Object.keys(pr.book || {})) puzCheck(game, sp);
}
// the whole portrait's letter, once
const PUZ_MAIL = { title: 'The portrait is whole', text: 'Piece by piece, monster by monster, you finished the Hunters\' Portrait. The painter framed it, and something stepped out of the frame for you: The Hunters\' Portrait, a level card. It grows with every kill, for ever. There is only one, and it is yours.' };
function puzMailTick(game) {
  const pr = game.profile; if (!pr || typeof sendMail !== 'function' || !(pr.puz && pr.puz.done) || (pr.mailKeys || {})[PUZ.mail] || (typeof hsOwned === 'function' && hsOwned(pr, 'portrait'))) return;
  sendMail(game, { key: PUZ.mail, ...PUZ_MAIL, gifts: { cards: [{ hl: 'portrait' }] } });
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); try { puzSync(game); puzMailTick(game); } catch (e) { console.warn('puzzle', e); } return r; }; }
// ---------------------------------------------------------------- a portrait, drawn once into its own canvas
// (the clipped pieces are drawn only when what shows changes: the page and the corner draw one picture a frame)
const PUZ_CACHE = new Map();
function puzCanvas(pr, w, h, hide, hole) {
  const got = puzState(pr).got, res = typeof RES === 'number' ? RES : 2, key = `${w}|${h}|${res}|${hole}|${Object.keys(got).join(',')}|${[...hide].join(',')}|${puzPic() ? 1 : 0}`;
  let C = PUZ_CACHE.get(key); if (C) return C;
  if (PUZ_CACHE.size > 6) PUZ_CACHE.clear();
  const pad = Math.ceil(Math.max(w / PUZ.cols, h / PUZ.rows) * 0.3);
  C = document.createElement('canvas'); C.width = Math.ceil((w + pad * 2) * res); C.height = Math.ceil((h + pad * 2) * res); C.pad = pad;
  const g = C.getContext('2d'); g.scale(res, res); g.translate(pad, pad); g.imageSmoothingQuality = 'high';
  g.fillStyle = hole; g.fillRect(0, 0, w, h);
  const ph = h / PUZ.rows, lw = Math.max(0.5, w / 420);
  for (let i = 0; i < PUZ.n; i++) {
    const have = got[i] != null && !hide.has(i), c = i % PUZ.cols, r = Math.floor(i / PUZ.cols);
    g.save(); puzPath(g, i, 0, 0, w, h);
    if (have) { g.clip(); puzPaint(g, 0, 0, w, h); g.restore(); g.save(); puzPath(g, i, 0, 0, w, h); g.strokeStyle = 'rgba(40,24,10,0.5)'; g.lineWidth = lw; g.stroke(); }
    else {
      g.fillStyle = (r + c) % 2 ? '#241c34' : '#2a2140'; g.fill();
      g.strokeStyle = 'rgba(200,180,255,0.4)'; g.lineWidth = lw; g.setLineDash([lw * 2.5, lw * 2.5]); g.stroke(); g.setLineDash([]);
      if (ph >= 20) { g.fillStyle = 'rgba(215,200,255,0.6)'; g.font = `700 ${Math.round(ph * 0.34)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', (c + 0.5) * w / PUZ.cols, (r + 0.5) * ph); }
    }
    g.restore();
  }
  PUZ_CACHE.set(key, C); return C;
}
function puzDrawPortrait(pr, x, y, w, h, hide = new Set(), hole = '#1a1426') {
  const C = puzCanvas(pr, w, h, hide, hole); ctx.drawImage(C, x - C.pad, y - C.pad, w + C.pad * 2, h + C.pad * 2);
}
// one piece on its own, its middle at cx, cy: drawn as part of a portrait w x h, squashed by sx, sy and turned by rot
function puzPiece(g, i, cx, cy, w, h, opt = {}) {
  const c = i % PUZ.cols, r = Math.floor(i / PUZ.cols), pw = w / PUZ.cols, ph = h / PUZ.rows, rim = opt.rim || '#ffe8a0';
  g.save(); g.globalAlpha *= opt.a == null ? 1 : opt.a; g.translate(cx, cy); g.rotate(opt.rot || 0); g.scale(opt.sx || 1, opt.sy || 1); g.translate(-(c + 0.5) * pw, -(r + 0.5) * ph);
  if (opt.glow !== false) { g.save(); g.shadowColor = rim; g.shadowBlur = Math.max(3, pw * 0.16) * (typeof RES === 'number' ? RES : 2); puzPath(g, i, 0, 0, w, h); g.fillStyle = rim; g.fill(); g.restore(); }
  g.save(); puzPath(g, i, 0, 0, w, h); g.clip(); puzPaint(g, 0, 0, w, h);
  const sh = g.createLinearGradient(c * pw, r * ph, c * pw + pw, r * ph + ph); sh.addColorStop(0, 'rgba(255,255,255,0.3)'); sh.addColorStop(0.45, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.22)');
  g.fillStyle = sh; g.fillRect(c * pw - pw, r * ph - ph, pw * 3, ph * 3); g.restore();
  // (a thin edge: the user found pw / 26 too thick on the big pop-up piece, 2026-11-30)
  const lw = Math.max(0.5, pw / 72); puzPath(g, i, 0, 0, w, h); g.strokeStyle = '#3a2208'; g.lineWidth = lw * 1.8; g.stroke(); g.strokeStyle = rim; g.lineWidth = lw; g.stroke();
  g.restore();
}
// little four-point twinkles round a point (fixed places, each breathing on its own)
function puzTwinkles(cx, cy, R, n, col, now, a = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const an = i * 2.399, rr = R * (0.45 + 0.55 * ((i * 0.618) % 1)), x = cx + Math.cos(an) * rr, y = cy + Math.sin(an) * rr * 0.75, s = 1 + (i % 2);
    ctx.globalAlpha = a * (0.35 + 0.65 * Math.abs(Math.sin(now / 420 + i * 1.7))); ctx.fillStyle = i % 3 ? col : '#ffffff';
    ctx.fillRect(x, y - s, 1, s * 2 + 1); ctx.fillRect(x - s, y, s * 2 + 1, 1);
  }
  ctx.restore();
}
function puzChime(notes, gap = 0.13, peak = 0.045) {
  if (typeof cueNote !== 'function' || (typeof SET !== 'undefined' && SET.chimes === false) || typeof SFX === 'undefined' || !SFX.audio) return;
  const A = SFX.audio(); if (A) notes.forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * gap, peak));
}
// ---------------------------------------------------------------- THE POP-UP (B: the Kirby fly-in)
const puzEase = k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
const puzBack = k => { const c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
function puzPopBusy(game) { return !!(game.menu || game.levelFx || game.banner || game.holeBanner || game.titleFx || game.unlockCard || game.goalCard || game.scene !== 'world'); }
function drawPuzzlePop(game, now) {
  const pr = game.profile; if (!pr) return;
  let F = game.puzFx;
  if (!F) { if (!game.puzQ || !game.puzQ.length || puzPopBusy(game)) return; F = game.puzFx = { ...game.puzQ.shift(), t: 0, last0: now }; puzChime([784], 0, 0.04); }
  if (game.menu || game.scene !== 'world') { F.last0 = now; return; }   // (a menu came up: the pop-up waits, hidden, and picks up where it was)
  const dt = Math.max(0, Math.min(50, now - F.last0)); F.last0 = now; F.t += dt;
  const T = PUZ.t, t = F.t, end = T.end + (F.last ? 1600 : 0); if (t > end) { game.puzFx = null; return; }
  const M = PUZ.mini, cx = VW / 2 - 40, cy = 128, BW = PUZ.cols * 50, BH = PUZ.rows * 50, big = 1.25;   // (the piece drawn as part of a portrait BW x BH: 50 px cells)
  // the slot's middle in the corner portrait, and the piece's size there
  const c = F.slot % PUZ.cols, r = Math.floor(F.slot / PUZ.cols), sx0 = M.x + (c + 0.5) * M.w / PUZ.cols, sy0 = M.y + (r + 0.5) * M.h / PUZ.rows, small = M.w / BW;
  const fade = Math.min(1, t / 250, (end - t) / 400);
  ctx.save();
  // the world dims a little (cozy: no shake, no flash)
  ctx.fillStyle = `rgba(16,8,4,${0.26 * fade})`; ctx.fillRect(0, 0, VW, VH);
  // the corner portrait: it comes in while the piece rests, and the slot waits, glowing
  const ma = Math.max(0, Math.min(1, (t - 1100) / 400, (end - t) / 400));
  if (ma > 0) {
    ctx.save(); ctx.globalAlpha = ma;
    ctx.fillStyle = 'rgba(14,9,6,0.9)'; rrect(ctx, M.x - 10, M.y - 22, M.w + 20, M.h + 32 + (F.last ? 12 : 0), 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,210,122,0.75)'; ctx.lineWidth = 1; rrect(ctx, M.x - 9.5, M.y - 21.5, M.w + 19, M.h + 31 + (F.last ? 12 : 0), 6); ctx.stroke();
    const landed = t >= T.fly, hide = new Set((game.puzQ || []).map(q => q.slot)); if (!landed) hide.add(F.slot);   // (pieces still waiting their turn stay out of the picture too)
    puzDrawPortrait(pr, M.x, M.y, M.w, M.h, hide);
    text(`THE PORTRAIT  ${landed ? F.n : F.n - 1} / ${PUZ.n}`, M.x + M.w / 2, M.y - 11, landed ? PUZ.gold : '#ffe9a8', 8);
    if (!landed) { ctx.save(); ctx.shadowColor = '#fff0a0'; ctx.shadowBlur = 8 * RES; puzPath(ctx, F.slot, M.x, M.y, M.w, M.h); ctx.strokeStyle = `rgba(255,240,160,${0.55 + 0.45 * Math.sin(now / 160)})`; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore(); }
    if (F.last && t > T.plop) { ctx.globalAlpha = ma * Math.min(1, (t - T.plop) / 400); text('WHOLE! Check your mailbox', M.x + M.w / 2, M.y + M.h + 10, PUZ.col, 7); }
    ctx.restore();
  }
  if (t < T.fly) {
    // the piece: it pops up, rests with a little bob, then floats in an arc to its spot, shrinking
    let x = cx, y = cy, s = big * puzBack(Math.min(1, t / T.pop)), rot = 0.12;
    if (t < T.pop) s = Math.max(0.01, s);
    else if (t < T.hold) y += Math.sin((t - T.pop) / 300) * 2;
    else { const k = puzEase((t - T.hold) / (T.fly - T.hold)); x = cx + (sx0 - cx) * k; y = cy + (sy0 - cy) * k - Math.sin(k * Math.PI) * 46; s = big + (small - big) * k; rot = 0.12 * (1 - k);
      // its trail of little lights
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let j = 1; j <= 14; j++) { const q = Math.max(0, k - j * 0.035); if (q <= 0) break; const tx = cx + (sx0 - cx) * q, ty = cy + (sy0 - cy) * q - Math.sin(q * Math.PI) * 46;
        ctx.globalAlpha = (1 - j / 15) * 0.7; ctx.fillStyle = j % 3 ? PUZ.gold : '#ffffff'; ctx.beginPath(); ctx.arc(tx, ty, 1.6 - j * 0.07, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore(); }
    if (t < T.hold + 200) puzTwinkles(cx, cy, 58, 16, PUZ.gold, now, Math.min(1, t / 300) * (t > T.hold ? 1 - (t - T.hold) / 200 : 1));
    puzPiece(ctx, F.slot, x, y, BW * s, BH * s, { rot });
  } else if (t < T.plop) {
    // the plop: a squash and a bounce in its spot, and a ring of sparkles
    const u = (t - T.fly) / (T.plop - T.fly), q = Math.sin(u * Math.PI * 2) * (1 - u) * 0.2;
    if (!F.plopped) { F.plopped = true; puzChime(F.last ? [659, 784, 988, 1319] : [659, 784, 988]); }
    puzPiece(ctx, F.slot, sx0, sy0, M.w, M.h, { sx: 1 + q, sy: 1 - q, glow: true });
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - u; ctx.strokeStyle = PUZ.gold; ctx.lineWidth = 1.2 * (1 - u) + 0.3;
    ctx.beginPath(); ctx.ellipse(sx0, sy0, 6 + u * 22, 5 + u * 16, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    puzTwinkles(sx0, sy0, 12 + u * 16, 8, PUZ.gold, now, 1 - u);
  }
  // the little card under the piece: what it is and where it came from
  const ca = Math.max(0, Math.min(1, (t - 180) / 300, (T.hold + 300 - t) / 300));
  if (ca > 0) {
    const bw = 200, bx = cx - bw / 2, by = cy + 40, name = SPECIES[F.sp] ? SPECIES[F.sp].name : 'monsters';
    ctx.save(); ctx.globalAlpha = ca;
    ctx.fillStyle = 'rgba(16,10,6,0.92)'; rrect(ctx, bx, by, bw, 38, 7); ctx.fill(); ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 1; rrect(ctx, bx + 0.5, by + 0.5, bw - 1, 37, 7); ctx.stroke();
    text(F.last ? 'THE LAST PIECE!' : 'A PUZZLE PIECE!', cx, by + 12, '#ffe9a8', 12);
    text(`${name} · ${F.kills} defeated`, cx, by + 27, '#fff4d8', 8);
    ctx.restore();
  }
  ctx.restore();
}
// A NEW TITLE OR AN UNLOCK CARD WAITS FOR THE PIECE (2026-11-30, the user's BUILD IT after a test showed the TITLE! sweep landing on
// top of the pop-up): the pop-up already waited for them; now a title sweep (titles.js) or unlock card (unlocks.js) does not start
// while a piece is showing, and starts as soon as it has plopped. One already showing carries on.
{ const tf = drawTitleFx; drawTitleFx = (game, now) => {
  if (!game.puzFx || game.titleFx) return tf(game, now);
  const q = game.titleQ; game.titleQ = null;
  try { return tf(game, now); } finally { game.titleQ = q && game.titleQ ? q.concat(game.titleQ) : q || game.titleQ; }
}; }
{ const uc = drawUnlockCard; drawUnlockCard = (game, now) => (game.puzFx && !game.unlockCard ? undefined : uc(game, now)); }
{ const hb = drawHoleBanner; drawHoleBanner = (game, now) => { const r = hb(game, now); try { drawPuzzlePop(game, now); } catch (e) { console.warn('puzzle pop', e); game.puzFx = null; } return r; }; }
// ---------------------------------------------------------------- THE PAGE (Journal ▸ PORTRAIT: the night stage)
JNL_TABS.splice(jnlIdx('monsters') + 1, 0, { id: 'portrait', label: 'PORTRAIT', col: '#e6d8ff' });
{ const jm = jnlMake; jnlMake = (game, id) => {
  if (id !== 'portrait') return jm(game, id);
  const m = { type: 'glog', tab: 0, cur: 0, scroll: 0, t: 0, jpage: 'portrait', sel: -1, drops: [] }, P = puzState(game.profile);
  // pieces not seen on this page yet drop into place, one after another; they count as seen from now
  let k = 0; for (let i = 0; i < PUZ.n; i++) if (P.got[i] != null && !P.seen[i]) { m.drops.push({ slot: i, at: 350 + k++ * 260 }); P.seen[i] = 1; }
  if (k) game.save();
  return m;
}; }
// the kinds of monster closest to their next piece
function puzClosest(pr, n = 3) {
  const B = pr.book || {};
  return Object.keys(B).filter(sp => SPECIES[sp] && SPECIES[sp].name).map(sp => ({ sp, k: B[sp] % PUZ.per })).sort((a, b) => b.k - a.k).slice(0, n);
}
function puzSlotAt(mx, my) {
  const G = PUZ.page; if (mx < G.x || mx >= G.x + G.w || my < G.y || my >= G.y + G.h) return -1;
  return Math.floor((my - G.y) / (G.h / PUZ.rows)) * PUZ.cols + Math.floor((mx - G.x) / (G.w / PUZ.cols));
}
{ const up = updateJnlPage; updateJnlPage = (game, m, dt) => {
  if (m.jpage !== 'portrait') return up(game, m, dt);
  m.t = (m.t || 0) + dt;
  if (hit(...KEYS_BACK)) { consume(...KEYS_BACK); game.closeMenu(); return; }
  const mv = (dx, dy) => { if (m.sel < 0) { m.sel = 0; return; } const c = (m.sel % PUZ.cols + dx + PUZ.cols) % PUZ.cols, r = (Math.floor(m.sel / PUZ.cols) + dy + PUZ.rows) % PUZ.rows; m.sel = r * PUZ.cols + c; };
  if (hit('ArrowLeft', 'KeyA')) mv(-1, 0); if (hit('ArrowRight', 'KeyD')) mv(1, 0); if (hit('ArrowUp', 'KeyW')) mv(0, -1); if (hit('ArrowDown', 'KeyS')) mv(0, 1);
  consume('ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS');
  const s = puzSlotAt(mouse.x, mouse.y); if (s >= 0 && (mouse.click || m.mx !== mouse.x || m.my !== mouse.y)) m.sel = s;
  m.mx = mouse.x; m.my = mouse.y; if (s >= 0 && mouse.click) mouse.click = false;
}; }
{ const dp = drawJnlPage; drawJnlPage = (game, m, now) => {
  if (m.jpage !== 'portrait') return dp(game, m, now);
  const pr = game.profile, P = puzState(pr), G = PUZ.page, n = puzCount(pr), whole = n >= PUZ.n, t = m.t || 0;
  // the night stage: a purple sky, a few stars breathing, soft rays behind the portrait
  const sky = ctx.createRadialGradient(VW / 2, 150, 20, VW / 2, 150, 420); sky.addColorStop(0, '#3a2468'); sky.addColorStop(1, '#0e0820'); ctx.fillStyle = sky; ctx.fillRect(0, 0, VW, VH);
  puzTwinkles(VW / 2, 175, 330, 60, '#c9a8ff', now, 0.8);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 14; i++) { const an = i / 14 * Math.PI * 2 + now / 9000, wd = 0.07, len = 260, gr = ctx.createRadialGradient(VW / 2, G.y + G.h / 2, 10, VW / 2, G.y + G.h / 2, len);
    gr.addColorStop(0, whole ? 'rgba(255,224,138,0.5)' : 'rgba(180,140,255,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.globalAlpha = 0.2;
    ctx.beginPath(); ctx.moveTo(VW / 2, G.y + G.h / 2); ctx.arc(VW / 2, G.y + G.h / 2, len, an - wd, an + wd); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  // the frame: a glow, then two thin lines (gold once it is whole)
  const fc = whole ? '#ffd27a' : '#c9a8ff', fc2 = whole ? '#fff0c0' : '#e6d8ff';
  ctx.save(); ctx.shadowColor = fc; ctx.shadowBlur = 14 * RES; ctx.fillStyle = '#0e0820'; ctx.fillRect(G.x - 6, G.y - 6, G.w + 12, G.h + 12); ctx.restore();
  ctx.strokeStyle = fc; ctx.lineWidth = 2; ctx.strokeRect(G.x - 5, G.y - 5, G.w + 10, G.h + 10); ctx.lineWidth = 1; ctx.strokeStyle = fc2; ctx.strokeRect(G.x - 2.5, G.y - 2.5, G.w + 5, G.h + 5);
  // the portrait, with the pieces still to drop held back; then each drops in and plops
  const falling = new Set(m.drops.filter(d => t < d.at + 520).map(d => d.slot));
  puzDrawPortrait(pr, G.x, G.y, G.w, G.h, falling, '#120a24');
  for (const d of m.drops) {
    const u = (t - d.at) / 520; if (u >= 1.6) continue;
    const c = d.slot % PUZ.cols, r = Math.floor(d.slot / PUZ.cols), cx = G.x + (c + 0.5) * G.w / PUZ.cols, cy = G.y + (r + 0.5) * G.h / PUZ.rows;
    if (u < -0.6) continue;
    if (u < 0) { ctx.save(); ctx.shadowColor = '#fff0a0'; ctx.shadowBlur = 6 * RES; puzPath(ctx, d.slot, G.x, G.y, G.w, G.h); ctx.strokeStyle = `rgba(255,240,160,${0.4 + 0.3 * Math.sin(now / 150)})`; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore(); continue; }
    if (u < 0.6) { const k = u / 0.6; puzPiece(ctx, d.slot, cx, cy - 34 * (1 - k * k), G.w, G.h, { a: Math.min(1, k * 3), rot: 0.08 * (1 - k) }); }
    else if (u < 1) { if (!d.chimed) { d.chimed = true; puzChime([784, 988], 0.1, 0.035); } const v = (u - 0.6) / 0.4, q = Math.sin(v * Math.PI * 2) * (1 - v) * 0.16; puzPiece(ctx, d.slot, cx, cy, G.w, G.h, { sx: 1 + q, sy: 1 - q }); }
    else { const v = (u - 1) / 0.6; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - v; ctx.strokeStyle = PUZ.gold; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(cx, cy, 10 + v * 30, 8 + v * 22, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); puzTwinkles(cx, cy, 20, 8, PUZ.gold, now, 1 - v); }
  }
  // the piece picked with the arrows or the mouse
  if (m.sel >= 0) { ctx.save(); ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 6 * RES; puzPath(ctx, m.sel, G.x, G.y, G.w, G.h); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore(); }
  // the name, the count and its bar
  text(PUZ.name + (whole ? '  ·  WHOLE' : ''), VW / 2, G.y + G.h + 18, whole ? '#ffe9a8' : '#e6d8ff', 13);
  const bx = VW / 2 - 110, by = G.y + G.h + 29; ctx.fillStyle = 'rgba(0,0,0,0.75)'; rrect(ctx, bx, by, 220, 9, 3); ctx.fill();
  ctx.fillStyle = whole ? '#e0b850' : '#b48cff'; if (n) { rrect(ctx, bx + 1, by + 1, 218 * n / PUZ.n, 7, 2.5); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 0.8; rrect(ctx, bx + 0.5, by + 0.5, 219, 8, 3); ctx.stroke();
  text(`${n} / ${PUZ.n}`, VW / 2, by + 4.5, '#ffffff', 7);
  // what the picked piece is, or how pieces come
  const sel = m.sel >= 0 ? P.got[m.sel] : undefined;
  const line = m.sel < 0 ? `Every ${PUZ.per} kills of one kind of monster adds a piece (${PUZ.per}, ${PUZ.per * 2}, ${PUZ.per * 3}…)`
    : sel != null ? `Piece ${m.sel + 1}: from ${SPECIES[sel] ? SPECIES[sel].name : 'a monster'}` : `Piece ${m.sel + 1}: still missing`;
  text(line, VW / 2, by + 19, sel != null ? PUZ.gold : '#e8e2f8', 8);
  // the three kinds closest to their next piece (or, once it is whole, what it gave)
  const top = whole ? [] : puzClosest(pr);
  if (whole) {
    const own = typeof hsOwned === 'function' && hsOwned(pr, 'portrait');
    text(own ? 'Whole! Its level card, The Hunters\' Portrait, is yours' : 'Whole! Its level card is waiting in your mailbox', VW / 2, by + 50, '#ffe9a8', 9);
  } else if (!top.length) text('Defeat monsters: their kills count toward their next piece', VW / 2, by + 50, '#e8e2f8', 8);
  else top.forEach((o, i) => {
    const w = 144, x = VW / 2 - (top.length * w + (top.length - 1) * 12) / 2 + i * (w + 12), y = by + 33;   // (just under the line above: the wide 8 x 3 portrait is short)
    ctx.fillStyle = 'rgba(14,8,32,0.9)'; rrect(ctx, x, y, w, 34, 6); ctx.fill(); ctx.strokeStyle = 'rgba(201,168,255,0.6)'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, 33, 6); ctx.stroke();
    text(SPECIES[o.sp].name, x + 8, y + 11, '#f3e8d6', 8, 'left'); text(`${o.k}/${PUZ.per}`, x + w - 8, y + 11, '#e6d8ff', 7, 'right');
    ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(x + 8, y + 20, w - 16, 6); ctx.fillStyle = '#b48cff'; ctx.fillRect(x + 9, y + 21, (w - 18) * o.k / PUZ.per, 4);
  });
  text(`${whole ? '' : 'Whole: a one-of-a-kind LEVEL CARD  ·  '}←↑↓→ look at a piece  ·  Q / E: Journal tabs  ·  Esc close`, VW / 2, 350, '#d8c8f0', 7);
}; }
// ---------------------------------------------------------------- THE LEVEL CARD: The Hunters' Portrait
const PZC = { sp: 'pzpt', art: '008', col: '#ffe08a', el: 'holy', mul: 1.2 };
SPECIES[PZC.sp] = { name: "The Hunters' Portrait", raid: true, hp: 400, dmg: 30, spd: 30, sig: 'crit', trait: 'Perfect Fit',
  spell: { n: 'Piece by Piece', a: 'nova', el: PZC.el, fx: FX.HOLY, icon: 31, sx: 'jigsaw', mp: 28, cd: 8000, always: true,
    d: 'Puzzle pieces fall on the foes near you', short: 'Piece by Piece: puzzle pieces fall on the foes near you.' } };
// its sprite where a card shows one (the Thorn Dryad); its window shows the picture itself
setTimeout(function wait() { if (!D.monsters[PZC.sp]) { if (D.monsters[PZC.art]) D.monsters[PZC.sp] = D.monsters[PZC.art]; else setTimeout(wait, 400); } }, 0);
HS_NAMES.portrait = "The Hunters' Portrait"; HS_SHORT.portrait = 'Portrait'; HS_SPECIES.portrait = PZC.sp;
HS_INK.portrait = { top: '#fffbe6', mid: '#ffd27a', line: '#14062a' };
HS_FOOT.portrait = L => `${PUZ.n} pieces, every one yours`;
HS_LADDERS.portrait = [[1, 'Falling pieces'], [3, 'Corner piece'], [5, 'Edge pieces'], [7, 'The missing piece'], [10, 'The whole picture']];
HS_POWER_SETS.portrait = [
  [1, 'Falling pieces', 'a puzzle piece falls on up to six foes near you', 0.8, 6],
  [3, 'Corner piece', L => `a moment untouchable, and ${3 + Math.floor(L / 2)}% of your HP back`, null, 0],
  [5, 'Edge pieces', 'a ring of eight pieces lands round you', 0.3, 8],
  [7, 'The missing piece', 'a great piece on the strongest foe', 1.2, 1],
  [10, 'The whole picture', L => 'the whole picture lands round you, growing every level', L => 1 + L * 0.08, 1],
];
{ const base = cardSpell; cardSpell = c => { const s = base(c); if (s && c && c.sp === PZC.sp) { s.name = 'Piece by Piece'; s.el = PZC.el; } return s; }; }
{ const base = cardPassives; cardPassives = c => c && c.sp === PZC.sp ? [['crit', 'Perfect Fit'], ['mana', 'Patient Hands'], ['regen', 'Quiet Evening'], ['last', 'The Last Piece']]
  .map(([id, trait]) => ({ id, tier: c.tier, mul: PZC.mul, trait })) : base(c); }
// ITS OWN FRAMES (2026-11-30, the user: "make the portrait its own level Card", "has to fit the theme Puzzle look"; of the puzzle
// mock-ups they took B, "Night puzzle box", and drew it with Gemini). Gemini's pictures are kept as drawn: a violet night cut into
// gold-seamed jigsaw pieces, one piece lifted out and floating over its hole, and the art window shaped as one big jigsaw piece
// (knobs out of its right and bottom). tools/cut_portrait_frame.js cut them out, opened the window, dimmed the socket's gem and
// gave the big card the usual block of three stat boxes (Gemini drew three tiny squares there). Boxes in the pictures' own pixels
// (792 x 1095); grid sets the text size: the big card's six rows fit its panel at 150 art pixels across (128 crowded them); the small
// card's 117 matches the others.
const PZF = { W: 792, H: 1095, win: [78, 194, 445, 471] };
HS_FRAMES.portrait = {
  big: { src: 'assets/card_frame_portrait_pixel.png', W: PZF.W, H: PZF.H, grid: PZF.W / 150, pixel: true, name: [60, 54, 567, 124], orb: [717, 85, 30],
    plaque: [518, 189, 729, 246], port: [261.5, 332.5, 140], win: PZF.win, spell: [72, 641, 721, 702], track: [229, 764, 565, 781], blurb: [64, 796, 729, 840],
    ladder: [64, 840, 497, 1036], cols: 1, pow: [517, 859, 601, 920], mp: [633, 859, 717, 920], cd: [517, 952, 717, 1020], ink: '#f4ecff', soft: '#d8d0f0' },
  mini: { src: 'assets/mini_frame_portrait_pixel.png', W: PZF.W, H: PZF.H, grid: PZF.W / 117, pixel: true, orb: [86, 85.5, 34], tag: [660, 55, 729, 124],
    port: [261.5, 332.5, 183.5, 138.5], win: PZF.win, name: [164, 54, 608, 124], bar: [72, 641, 721, 702],
    cells: [[64, 751, 371, 871], [422, 751, 729, 871], [64, 914, 371, 1033], [422, 914, 729, 1034]], badge: [430, 460] } };
// the card's window: the picture fills the jigsaw window, cut round its focus, the logo (the frame on top gives the window its
// rounded shape)
{ const hp = hsPortrait; hsPortrait = (F, P, cx, cy, rx, ry, k, now, c) => {
  if (hsTheme(c) !== 'portrait' || !puzPic()) return hp(F, P, cx, cy, rx, ry, k, now, c);
  const im = puzPic(), kk = k / F.grid, ox = cx - F.port[0] * kk, oy = cy - F.port[1] * kk;
  if (!F.win) {   // (a frame without a window of its own: the picture in the round window)
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.clip(); const h = ry * 2, w = h * PUZ.crop[2] / PUZ.crop[3]; puzPaint(ctx, cx - w / 2, cy - ry, w, h); ctx.restore(); return;
  }
  const m = 6, [x0, y0, x1, y1] = F.win, w = (x1 - x0 + 2 * m) * kk, h = (y1 - y0 + 2 * m) * kk, ar = w / h, IW = im.naturalWidth, IH = im.naturalHeight;
  let ch = IH, cw = ch * ar; if (cw > IW) { cw = IW; ch = cw / ar; }
  const sx = Math.max(0, Math.min(IW - cw, PUZ.focus[0] - cw / 2)), sy = Math.max(0, Math.min(IH - ch, PUZ.focus[1] - ch / 2));
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(im, sx, sy, cw, ch, ox + (x0 - m) * kk, oy + (y0 - m) * kk, w, h); ctx.restore();
}; }
// THE SPELL: pieces of the picture fall from the sky
{ const df = drawFx; drawFx = f => {
  if (!f.puzFall) return df(f);
  if (f.t < 0) return;
  const k = Math.min(1, f.t / 360), u = Math.max(0, (f.t - 360) / Math.max(1, f.dur - 360)), S = f.size, y = f.y - f.drop * (1 - k * k);
  const q = k >= 1 && u < 0.4 ? Math.sin(u / 0.4 * Math.PI * 2) * (1 - u / 0.4) * 0.18 : 0;
  puzPiece(ctx, f.slot, f.x, y - S * 0.2, S * PUZ.cols, S * PUZ.rows, { a: Math.min(1, f.t / 120) * (1 - Math.max(0, (u - 0.5) / 0.5)), sx: 1 + q, sy: 1 - q, rot: f.rot * (1 - k), glow: true });
}; }
{ const base = castSpell; castSpell = (world, a, sp, link, boost) => sp && sp.sx === 'jigsaw' ? jigsawCast(world, a, sp, link || 0, boost || 1) : base(world, a, sp, link, boost); }
function jigsawCast(world, a, sp, link, boost) {
  const L = sp.hlv || 1, col = PZC.col, b = sp.power * spellMult(a, sp, link, boost);
  const opts = (extra = {}) => Object.assign({ base: b, el: PZC.el, status: true, spell: true, pop: 150, push: 30 }, extra);
  const piece = (x, y, d, size = 20) => world.fx.push({ puzFall: true, slot: Math.floor(Math.random() * PUZ.n), x, y, t: -d, dur: 1000, size, drop: 70 + size, rot: (Math.random() - 0.5) * 0.8 });
  const say = (x, y, d, str, c2) => world.timers.push({ t: d, fn: () => floatText(world, x, y, str, c2 || col, 9) });
  a.castLen = 500; world.spellName = { str: L >= 10 ? 'PIECE BY PIECE · THE WHOLE PICTURE' : 'PIECE BY PIECE', col, t: 2000, team: a.team, big: true };
  const foes = enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 140 + L * 4).sort((p, q) => dist(p, a) - dist(q, a));
  // falling pieces: one on each of up to six foes near you
  foes.slice(0, 6).forEach((o, i) => { const d = 80 + i * 90; piece(o.x, o.y, d); strike(world, a, o.x, o.y, 22, d + 360, opts({ base: b * 0.8 })); });
  if (!foes.length) for (let i = 0; i < 3; i++) piece(a.x + (i - 1) * 26, a.y + 10, 80 + i * 90, 16);
  // corner piece: a moment untouchable, and a little HP back
  if (L >= 3) world.timers.push({ t: 380, fn: () => { if (a.dead) return; a.invuln = Math.max(a.invuln || 0, 700); heal(world, a, Math.round(a.maxHp * (3 + Math.floor(L / 2)) / 100)); say(a.x, a.y - 56, 0, 'corner piece', col); } });
  // edge pieces: a ring of eight lands round you
  if (L >= 5) for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2, x = a.x + Math.cos(an) * 70, y = a.y + Math.sin(an) * 42, d = 600 + i * 50; piece(x, y, d, 16); strike(world, a, x, y, 26, d + 360, opts({ base: b * 0.3, pop: 110 })); }
  // the missing piece: a great one on the strongest foe
  if (L >= 7 && foes.length) { const big = foes.reduce((p, q) => (q.maxHp || 0) > (p.maxHp || 0) ? q : p), d = 950; piece(big.x, big.y, d, 38); say(big.x, big.y - 60, d + 360, 'the missing piece!', '#ffffff');
    world.timers.push({ t: d + 360, fn: () => { world.rings.push({ x: big.x, y: big.y, r: 40, t: 0, col }); } }); strike(world, a, big.x, big.y, 50, d + 360, opts({ base: b * 1.2, pop: 200 })); }
  // the whole picture: pieces all round you, and one hit that grows every level
  if (L >= 10) { const d = 1300; for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI * 2, rr = 40 + (i % 3) * 26; piece(a.x + Math.cos(an) * rr, a.y + Math.sin(an) * rr * 0.6, d + i * 30, 18); }
    world.timers.push({ t: d + 700, fn: () => world.rings.push({ x: a.x, y: a.y, r: 110, t: 0, col }, { x: a.x, y: a.y, r: 70, t: -80, col: '#ffffff' }) });
    strike(world, a, a.x, a.y, 110, d + 700, opts({ base: b * (1 + L * 0.08), pop: 220 })); say(a.x, a.y - 80, d + 700, 'the whole picture!', '#ffffff'); }
}
// WITH LAYER AND KI (levelcast.js): its spectacle borrows the star card's soft gold light; its twists are its own
//   FRAMED (Layer)          foes near are drawn together into a frame and held still a moment, then a great piece lands on them
//   MISSING PIECES (Ki)     for 8 s each foe you defeat drops a little piece that gives back 3% of your HP
const PZC_KI = { ms: 8000, heal: 0.03 };
if (typeof LCOMBO === 'object') LCOMBO.ki.portrait = 20;
{ const lt = lcTheme; lcTheme = (a, sp) => { const pr = window.GAME && GAME.profile, c = typeof lvCard === 'function' ? lvCard(pr) : null; return c && hsTheme(c) === 'portrait' && !(sp && sp.hholy) ? 'star' : lt(a, sp); }; }
{ const lc = lcCombo; lcCombo = (world, a, sp, mode) => {
  const pr = window.GAME && GAME.profile, c = typeof lvCard === 'function' ? lvCard(pr) : null;
  if (!(c && hsTheme(c) === 'portrait' && sp && sp.sx === 'jigsaw')) return lc(world, a, sp, mode);
  const tag = (s2, col2) => { if (LCAST.cut0) { LCAST.cut0.tag = s2; LCAST.cut0.tagCol = col2; } floatText(world, a.x, a.y - 58, s2, col2, 10); };
  if (mode === 'ki') {
    const cost = LCOMBO.ki.portrait; if ((a.chi || 0) < cost) { floatText(world, a.x, a.y - 58, `Soul Burst needs ${cost} Ki`, '#ffe9a8', 8); return; }
    a.chi -= cost; tag('SOUL BURST', '#ffe9a8'); PZC_KI.until = performance.now() + PZC_KI.ms; floatText(world, a.x, a.y - 72, 'MISSING PIECES', PZC.col, 9); return;
  }
  tag('RESONANCE', PZC.col);
  const tp = lcTarget(world, a), el = a.layerEl || PZC.el, base = sp.power * (typeof spellMult === 'function' ? spellMult(a, sp) : 1);
  const near = enemiesOf(world, a).filter(o => !o.dead && Math.hypot(o.x - tp.x, o.y - tp.y) < 200);
  for (const o of near) { if (!o.heavy) { o.x += (tp.x - o.x) * 0.5; o.y += (tp.y - o.y) * 0.5; } o.state = 'hurt'; o.stun = Math.max(o.stun || 0, 1200); o.vx = o.vy = 0; if (typeof setAnim === 'function') setAnim(o, 'hurt'); }
  world.rings.push({ x: tp.x, y: tp.y, r: 60, t: 0, col: PZC.col });
  floatText(world, tp.x, tp.y - 50, 'FRAMED', PZC.col, 10);
  world.fx.push({ puzFall: true, slot: Math.floor(Math.random() * PUZ.n), x: tp.x, y: tp.y, t: -500, dur: 1100, size: 40, drop: 110, rot: 0.3 });
  world.timers.push({ t: 860, fn: () => { if (GAME.world !== world) return; for (const o of enemiesOf(world, a)) if (!o.dead && Math.hypot(o.x - tp.x, o.y - tp.y) < 90) dealDamage(world, a, o, { base: base * 0.9, el, spell: true, pop: 180 }); } });
}; }
{ const ok = onMonsterKill; onMonsterKill = (game, w, m) => {
  const r = ok(game, w, m);
  if (PZC_KI.until > performance.now() && m && !m.ally && w && w.player && !w.player.dead) {
    w.fx.push({ puzFall: true, slot: Math.floor(Math.random() * PUZ.n), x: m.x, y: m.y, t: 0, dur: 800, size: 14, drop: 30, rot: 0.4 });
    heal(w, w.player, Math.round(w.player.maxHp * PZC_KI.heal), true);
  }
  return r;
}; }
// THE SOUL ALTAR shows its path beside the others
if (typeof SALT === 'object') { SALT.order.push('portrait'); SALT.short.portrait = 'Portrait'; }
{ const sp0 = soulAltarPaths; soulAltarPaths = pr => {
  const out = sp0(pr), o = typeof hsOwned === 'function' && hsOwned(pr, 'portrait'), mailed = !!(pr.mailKeys || {})[PUZ.mail], n = puzCount(pr);
  out.portrait = { open: true, how: `Finish the Hunters' Portrait (Journal ▸ PORTRAIT): a piece for every ${PUZ.per} kills of one kind`,
    steps: [[n >= PUZ.n || mailed || o, `Pieces ${n} / ${PUZ.n}`], [mailed || o, 'The letter arrives'], [o, 'Take it from the mailbox']],
    line: o ? 'yours' : mailed ? 'waiting in your mailbox' : `pieces ${n} / ${PUZ.n}`, f: o ? 1 : mailed ? 0.9 : 0.85 * n / PUZ.n };
  return out;
}; }
{ const ss = saltShort; saltShort = (t, p, pr) => t === 'portrait' && !/yours|mailbox/.test(p.line) ? `${puzCount(pr)}/${PUZ.n}` : ss(t, p, pr); }

;
// ==== js/riftguard.js ====
'use strict';
// RIFT GUARD (2026-11-30, a player's report: "since the weekly reset every raid and the tower is a black screen"). It could not be
// made to happen here, so this is the safety net. A black screen is what drawScene leaves when it throws part-way through
// (main.js: it fills the screen dark first), and the game looks frozen though frame() keeps running. While you are in a raid,
// the tower, a rift or the Dark Court (w.rift), an error in the world's update or drawing is caught. After RGUARD.max frames in a
// row with an error, you are set back outside with a calm word, and the error is kept (localStorage zch_rifterr, the newest
// RGUARD.keep) so it can be read back and fixed. Anywhere else, errors go on exactly as before.
const RGUARD = { max: 3, keep: 5, bad: 0, key: 'zch_rifterr' };
function rguardNote(where, e) {
  const w = window.GAME && GAME.world, Rf = w && w.rift, pr = window.GAME && GAME.profile;
  const rec = { at: new Date().toISOString(), where, msg: String((e && e.message) || e), stack: String((e && e.stack) || '').split('\n').slice(0, 6).join(' | '),
    run: Rf ? (Rf.raid ? 'raid:' + Rf.raid + (Rf.weekly ? ':' + Rf.weekly : '') + (Rf.echo ? ':echo' : '') : Rf.tower ? 'tower:' + Rf.floor : Rf.evil ? 'court' : 'rift') : '-',
    lv: pr ? pr.lv : 0, build: window.ZCH_BUILD || 'dev', touch: typeof TOUCH !== 'undefined' && !!TOUCH.on };
  console.error('RIFT GUARD:', rec);
  try { const L = JSON.parse(localStorage.getItem(RGUARD.key) || '[]'); L.unshift(rec); localStorage.setItem(RGUARD.key, JSON.stringify(L.slice(0, RGUARD.keep))); } catch (e2) {}
}
// out of the run: the run's own way out first; if even that fails, straight back to the world outside, at your door
function rguardOut() {
  const game = window.GAME; RGUARD.bad = 0;
  try { exitRift(game); }
  catch (e) {
    rguardNote('exit', e);
    try { const out = game.outside, p = game.world.player; if (out && p) { if (!out.actors.includes(p)) out.actors.push(p); out.player = p; p.dead = false; p.state = 'free'; p.hp = Math.max(1, p.hp || 1); game.world = out; game.outside = null; sendHome(out, p); } } catch (e2) {}
  }
  try { game.menu = null; game.toast('Something went wrong in there, so you are back outside. Nothing you earned was lost.', '#ffe9a8'); game.toast('SETTINGS ▸ DISPLAY ▸ SEND LAG REPORT sends what went wrong, so it can be fixed', '#c9c1a8'); } catch (e) {}
}
const rguardIn = () => !!(window.GAME && GAME.scene === 'world' && GAME.world && GAME.world.rift);
function rguardFail(where, e) {
  rguardNote(where, e);
  if (++RGUARD.bad >= RGUARD.max) rguardOut();
}
{
  const up = updateWorldScene;
  // (a frame counts as good only when both its update and its drawing ran without an error)
  updateWorldScene = dt => { RGUARD.upErr = false; if (!rguardIn()) return up(dt); try { return up(dt); } catch (e) { RGUARD.upErr = true; rguardFail('update', e); } };
  const dr = drawScene;
  drawScene = now => {
    if (!rguardIn()) { RGUARD.bad = 0; return dr(now); }
    try { const r = dr(now); if (!RGUARD.upErr) RGUARD.bad = 0; return r; } catch (e) { rguardFail('draw', e); }
  };
}

;
// ==== js/langpick.js ====
'use strict';
// LANGUAGE PICKER + KEEP / REVERT (2026-12-02, the user: "able to pick what language you choose before you start the game,
// 1st time have to go into settings to change back add a revert button with 5 second screen to make sure").
//   FIRST RUN  before the title screen, a list of the game's languages, each written in its own language (Español, 日本語…)
//              with its English name beside it; the cursor starts on the device's own language. It shows once: on a browser or
//              phone with no hero saved and no language chosen yet (SET.langPicked, settings.js's zch_settings). A player who
//              already has a hero never sees it (they are marked as having chosen).
//   SETTINGS   the LANGUAGE row (DISPLAY tab) opens the same list (it used to step through the languages with left / right).
//   KEEP?      choosing a language that changes the words on screen shows them at once, with a 5 second countdown: "Keep this
//              language?" in the new language and in English, KEEP and REVERT. Nothing pressed in 5 seconds = back to the
//              language before (like a screen-resolution confirm), so a player who picked one they cannot read gets back.
//              Revert (or Esc) returns to the list. Only KEEP saves the choice (SET.lang), so closing the game mid-countdown
//              keeps the old language too.
// Keys: up / down choose, Enter picks (Space too while nothing is typed; letters go into the SEARCH below), Esc back (Settings only); on KEEP?: left / right / Tab move,
// Enter picks the lit button, Esc reverts. A gamepad works through its menu keys. Mouse: pointing lights a row or button, a
// click picks it. Touch: a tap picks. The first press after a screen opens is ignored (LPK.guard), so a double press can't
// keep a language by accident; REVERT is the lit button at first.
// Loaded last (boot.js), so it wraps the title screen and the Settings page from outside.
const LPK = { cur: null, guard: 350, wait: 5000, W: 316, rh: 17, qMax: 16 };
// the few lines of these two screens, in every language (the dictionaries do not know new text yet, and these must read right
// before a dictionary has loaded)
const LPK_T = {
  en:  { keep: 'Keep', revert: 'Revert', ask: 'Keep this language?', back: 'Going back in {n}…', pick: 'Choose your language' },
  es:  { keep: 'Mantener', revert: 'Revertir', ask: '¿Mantener este idioma?', back: 'Volviendo en {n}…', pick: 'Elige tu idioma' },
  pt:  { keep: 'Manter', revert: 'Reverter', ask: 'Manter este idioma?', back: 'Voltando em {n}…', pick: 'Escolha seu idioma' },
  fr:  { keep: 'Garder', revert: 'Annuler', ask: 'Garder cette langue ?', back: 'Retour dans {n}…', pick: 'Choisissez votre langue' },
  de:  { keep: 'Behalten', revert: 'Zurück', ask: 'Diese Sprache behalten?', back: 'Zurück in {n}…', pick: 'Wähle deine Sprache' },
  fil: { keep: 'Panatilihin', revert: 'Ibalik', ask: 'Panatilihin ang wikang ito?', back: 'Babalik sa loob ng {n}…', pick: 'Piliin ang iyong wika' },
  ja:  { keep: 'このまま', revert: '元に戻す', ask: 'この言語にしますか？', back: '{n}秒後に元に戻ります…', pick: '言語を選んでください' },
  vi:  { keep: 'Giữ', revert: 'Hoàn tác', ask: 'Giữ ngôn ngữ này?', back: 'Quay lại sau {n} giây…', pick: 'Chọn ngôn ngữ của bạn' },
};
const LPK_EN = { en: '', auto: 'Device language', es: 'Spanish', pt: 'Portuguese', fr: 'French', de: 'German', fil: 'Filipino', ja: 'Japanese', vi: 'Vietnamese' };
// SEARCH (2026-12-02, the user: "have an easy search function for language"): typing filters the list at once. A language is
// found by its own name, its English name, its code or a few other names people type (accents and capitals do not matter:
// "espanol", "castellano", "tagalog", "nihongo", "brasil"...). On a phone a tap on the search box brings up its keyboard
// (phonetype.js). Backspace takes off a letter, Esc clears the search first (then goes back, in Settings).
const LPK_ALSO = { en: 'english ingles anglais englisch eigo 英語', auto: 'auto device system phone automatic',
  es: 'spanish castellano espanol espagnol spanisch スペイン語', pt: 'portuguese portugues brasil brazil brazilian ポルトガル語',
  fr: 'french francais francaise フランス語', de: 'german deutsch allemand aleman ドイツ語',
  fil: 'filipino pilipino tagalog philippines pinoy tl', ja: 'japanese nihongo nippongo japan japones japonais 日本語 にほんご',
  vi: 'vietnamese tieng viet viet nam vietnam vietnamien vietnamita ベトナム語' };
const lpkFold = str => String(str).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// the rows that match the search (indices into LANGS)
function lpkMatches(q) {
  const f = lpkFold(q).trim(), all = LANGS.map((L, i) => i); if (!f) return all;
  const words = i => { const L = LANGS[i]; return lpkFold(`${L[0]} ${L[1]} ${LPK_EN[L[0]] || ''} ${LPK_ALSO[L[0]] || ''}`); };
  // (a name that STARTS with what was typed first: "e" finds English and Español, not every name with an e in it; if no
  // name starts so, any name that holds it)
  const starts = all.filter(i => words(i).split(/[\s·]+/).some(w => w.startsWith(f)) || words(i).startsWith(f));
  return starts.length ? starts : all.filter(i => words(i).includes(f));
}
const lpkCode = want => (want === 'auto' ? langAuto() : want || 'en');
const lpkT = code => LPK_T[code] || LPK_T.en;
// text drawn as written: tr() (i18n.js) leaves alone what is already in I18N.out, so "Keep" stays English on the English line
function lpkText(str, x, y, col, size, align = 'center') { str = String(str); try { I18N.out.add(str); } catch (e) {} text(str, x, y, col, size, align); }
function lpkTitle(str, y, size) { str = String(str); try { I18N.out.add(str); } catch (e) {} goldTitle(str, VW / 2, y, size, performance.now()); }
const lpkMoved = S => { const mv = mouse.x !== S.mx || mouse.y !== S.my; S.mx = mouse.x; S.my = mouse.y; return mv; };
const lpkEat = () => { pressed.clear(); typed.length = 0; mouse.click = false; };
// open the list. mode 'first' (before the title) or 'settings' (m: the pause menu showing Settings)
function lpkOpen(mode, m) {
  const want = mode === 'first' ? langAuto() : SET.lang || 'en';
  LPK.cur = { mode, m, stage: 'list', q: '', typing: false, sel: Math.max(0, LANGS.findIndex(L => L[0] === want)), at: performance.now(), mx: mouse.x, my: mouse.y };
  if (m) m.view = 'langpick';
}
function lpkClose() {
  const C = LPK.cur; LPK.cur = null; if (!C) return;
  if (C.mode === 'first') { SET.langPicked = 1; setSave(); }
  else if (C.m) { C.m.view = 'settings'; C.m.t = 0; }
}
// (the panel keeps its height while the search narrows the list, so it never jumps; the search box sits under the heading)
function lpkListBox() {
  const n = LANGS.length, W = LPK.W, H = 76 + n * LPK.rh + 22, x = Math.round((VW - W) / 2), y = Math.round((VH - H) / 2);
  return { x, y, w: W, h: H, rowY: i => y + 76 + i * LPK.rh + LPK.rh / 2, field: { x: x + 26, y: y + 49, w: W - 52, h: 17 } };
}
function lpkAskBox() { const W = 330, H = 158; return { x: Math.round((VW - W) / 2), y: Math.round((VH - H) / 2), w: W, h: H }; }
function lpkBtn(i) {
  const C = LPK.cur, B = lpkAskBox(), code = C ? C.code : 'en', T = lpkT(code), E = LPK_T.en;
  const label = code === 'en' ? (i ? E.revert : E.keep) : (i ? `${T.revert} · ${E.revert}` : `${T.keep} · ${E.keep}`);
  return { x: VW / 2 - 132 + i * 140, y: B.y + B.h - 32, w: 124, h: 20, label, primary: !!C && C.bsel === i, col: i ? '#c8d0de' : '#8fffb0' };
}
// a language was chosen from the list
function lpkChoose(want) {
  const C = LPK.cur; C.typing = false;
  const prev = SET.lang || 'en';
  if (lpkCode(want) === lpkCode(prev)) {   // (the words on screen stay the same: nothing to confirm)
    if (want !== prev) { SET.lang = want; setSave(); langSet(want); }
    return lpkClose();
  }
  Object.assign(C, { stage: 'ask', want, prev, code: lpkCode(want), bsel: 1, at: performance.now() });
  langSet(want);   // (shown at once; SET.lang is saved only on KEEP)
}
function lpkKeep() { const C = LPK.cur; SET.lang = C.want; setSave(); try { GAME.toast(`${langLabel(C.want)} ✓`, '#8fffb0'); } catch (e) {} lpkClose(); }
function lpkRevert() {
  const C = LPK.cur; langSet(C.prev);
  Object.assign(C, { stage: 'list', at: performance.now() });
}
// true while one of the two screens is up (the screen under it then gets no input)
function lpkUpdate() {
  const C = LPK.cur; if (!C) return false;
  const now = performance.now(), mv = lpkMoved(C);
  if (C.stage === 'ask' && now - C.at >= LPK.wait) { lpkEat(); lpkRevert(); return true; }   // (5 seconds, nothing pressed: back)
  if (now - C.at < LPK.guard) { lpkEat(); return true; }
  const ok = hit('Enter', 'NumpadEnter', 'Space', 'KeyJ', 'KeyF'), back = hit('Escape', 'Backspace');
  if (C.stage === 'list') {
    const B = lpkListBox(), F = B.field, inF = mouse.x >= F.x && mouse.x < F.x + F.w && mouse.y >= F.y && mouse.y < F.y + F.h;
    // the search: typed letters (a keyboard, or the phone's keyboard through phonetype.js) go into it (a space only after a letter)
    const q0 = C.q;
    for (const ch of typed) if (ch.length === 1 && ch >= ' ' && (ch !== ' ' || C.q) && C.q.length < LPK.qMax) C.q += ch;
    let doBack = false;
    if (hit('Backspace')) { if (C.q) C.q = C.q.slice(0, -1); else doBack = C.mode === 'settings'; }
    if (hit('Escape')) { if (C.q) C.q = ''; else doBack = C.mode === 'settings'; }
    // (a click or tap on the box starts typing, which brings a phone's keyboard up; the ✕ at its end clears it)
    if (mouse.click && inF) { if (C.q && mouse.x > F.x + F.w - 16) C.q = ''; else C.typing = true; }
    const vis = lpkMatches(C.q); C.vis = vis;
    if (C.q !== q0 && vis.length && !vis.includes(C.sel)) C.sel = vis[0];   // (the cursor goes to the first match)
    const at = vis.indexOf(C.sel), n = vis.length;
    if (n && hit('ArrowUp')) C.sel = vis[at < 0 ? 0 : (at + n - 1) % n];
    if (n && hit('ArrowDown')) C.sel = vis[at < 0 ? 0 : (at + 1) % n];
    // (Enter picks the lit row, or the first match; Space picks only while nothing is typed, so it can go into the search)
    const go = hit('Enter', 'NumpadEnter') || (hit('Space') && !q0 && !C.q);
    let pick = go && n ? (vis.includes(C.sel) ? C.sel : vis[0]) : null;
    vis.forEach((li, i) => {
      const ry = B.rowY(i), inRow = mouse.x >= B.x + 10 && mouse.x < B.x + B.w - 10 && mouse.y >= ry - LPK.rh / 2 && mouse.y < ry + LPK.rh / 2;
      if (inRow && mv) C.sel = li;
      if (inRow && mouse.click) pick = li;
    });
    lpkEat();
    if (pick != null) lpkChoose(LANGS[pick][0]);
    else if (doBack) lpkClose();
    return true;
  }
  const K = lpkBtn(0), R = lpkBtn(1), over = b => mouse.x >= b.x && mouse.x < b.x + b.w && mouse.y >= b.y && mouse.y < b.y + b.h;
  let pick = null;
  if (mouse.click && over(K)) pick = 0; else if (mouse.click && over(R)) pick = 1;
  else if (back) pick = 1; else if (ok) pick = C.bsel;
  else if (hit('ArrowLeft', 'ArrowRight', 'Tab', 'KeyA', 'KeyD')) C.bsel = 1 - C.bsel;
  if (mv && over(K)) C.bsel = 0; else if (mv && over(R)) C.bsel = 1;
  lpkEat();
  if (pick === 0) lpkKeep(); else if (pick === 1) lpkRevert();
  return true;
}
function lpkDraw(now) {
  const C = LPK.cur; if (!C) return;
  ctx.save();
  const fade = Math.min(1, (now - C.at) / 220);   // (a soft fade in for each screen)
  ctx.fillStyle = `rgba(6,6,14,${C.mode === 'first' ? 0.55 : 0.7})`; ctx.fillRect(0, 0, VW, VH);
  ctx.globalAlpha = 0.35 + 0.65 * fade;
  if (C.stage === 'list') lpkDrawList(C, now); else lpkDrawAsk(C, now);
  ctx.restore();
}
function lpkDrawList(C, now) {
  const B = lpkListBox(), cur = lpkCode(SET.lang || 'en');
  drawIronFrame(B, '#3a2a1e', '#1a120c'); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 }, '#2e2218', '#18110b');
  lpkTitle(lpkT(cur).pick, B.y + 22, 12);
  // under it, "choose your language" gently in each of the others in turn
  const others = Object.keys(LPK_T).filter(c => c !== cur), k = Math.floor(now / 2400) % others.length, ph = (now % 2400) / 2400;
  const a = ctx.globalAlpha; ctx.globalAlpha = a * Math.min(1, ph * 5, (1 - ph) * 5);
  lpkText(LPK_T[others[k]].pick, VW / 2, B.y + 38, '#d8d0e8', 8);
  ctx.globalAlpha = a;
  // the search box: what is typed, a soft blinking caret and a ✕ to clear; empty, it says how to search
  { const F = B.field, on = C.typing || !!C.q, touch = typeof TOUCH !== 'undefined' && TOUCH.on, cy = F.y + F.h / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; rrect(ctx, F.x, F.y, F.w, F.h, 4); ctx.fill();
    ctx.strokeStyle = on ? '#9fd8ff' : 'rgba(200,192,216,0.45)'; ctx.lineWidth = 1; rrect(ctx, F.x + 0.5, F.y + 0.5, F.w - 1, F.h - 1, 4); ctx.stroke();
    lpkText('⌕', F.x + 9, cy, '#c8c0d8', 9);
    if (C.q) {
      lpkText(C.q, F.x + 18, cy, '#ffffff', 8.5, 'left');
      if (Math.floor(now / 530) % 2 === 0) { ctx.fillStyle = '#9fd8ff'; ctx.fillRect(F.x + 19 + textW(C.q, 8.5), cy - 5, 1, 10); }
      lpkText('✕', F.x + F.w - 9, cy, '#e8e2cf', 8);
    } else lpkText(touch ? 'Tap here to search' : 'Type to search…', F.x + 18, cy, '#b8b0c8', 7.5, 'left');
  }
  const vis = C.vis || lpkMatches(C.q || '');
  if (!vis.length) {
    lpkText(`No language matches "${C.q}"`, VW / 2, B.rowY(2), '#ffe9a8', 8.5);
    lpkText('Backspace or ✕ clears the search', VW / 2, B.rowY(3), '#c8c0d8', 7.5);
  }
  vis.forEach((li, i) => {
    const L = LANGS[li], ry = B.rowY(i), sel = li === C.sel, mine = C.mode === 'settings' && L[0] === (SET.lang || 'en');
    if (sel) { ctx.fillStyle = 'rgba(159,216,255,0.16)'; rrect(ctx, B.x + 14, ry - LPK.rh / 2 + 1, B.w - 28, LPK.rh - 2, 4); ctx.fill(); }
    lpkText(L[0] === 'auto' ? langLabel('auto') : L[1], B.x + 26, ry, sel ? '#ffffff' : '#e8e2cf', 9, 'left');
    lpkText(`${LPK_EN[L[0]] || ''}${mine ? '  ✓' : ''}`, B.x + B.w - 26, ry, sel ? '#9fd8ff' : '#c8c0d8', 7.5, 'right');
  });
  lpkText(C.mode === 'first' ? 'Type to search · ↑↓ choose · Enter or tap to pick' : 'Type to search · ↑↓ choose · Enter or tap to pick · Esc back', VW / 2, B.y + B.h - 14, '#c8c0b0', 7);
}
function lpkDrawAsk(C, now) {
  const B = lpkAskBox(), T = lpkT(C.code), E = LPK_T.en, en = C.code === 'en';
  const left = Math.max(0, LPK.wait - (now - C.at)), n = Math.max(1, Math.ceil(left / 1000));
  drawIronFrame(B, '#3a2a1e', '#1a120c'); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 }, '#2e2218', '#18110b');
  lpkTitle(T.ask, B.y + 25, 12);
  if (!en) lpkText(E.ask, VW / 2, B.y + 42, '#e8e2cf', 8);
  lpkText(String(n), VW / 2, B.y + 64, '#ffe9a8', 16);
  lpkText(T.back.replace('{n}', n), VW / 2, B.y + 86, '#f0e6d2', 8);
  lpkText(`Going back to ${langLabel(C.prev)} in ${n}…`, VW / 2, B.y + 99, '#c8c0d8', 7);
  // the time left, as a calm line that shortens
  const bw = B.w - 60, bx = B.x + 30, by = B.y + B.h - 44;
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; rrect(ctx, bx, by, bw, 3, 1.5); ctx.fill();
  ctx.fillStyle = '#9fd8ff'; rrect(ctx, bx, by, Math.max(2, bw * left / LPK.wait), 3, 1.5); ctx.fill();
  for (const i of [0, 1]) { const b = lpkBtn(i); try { I18N.out.add(b.label); } catch (e) {} popupButton(b, now); }
}
// FIRST RUN: the title screen's first frame opens the list (a player with a hero is marked as having chosen, and never sees it)
{
  const bu = MAIN_MENU_UPDATE.title, bd = MAIN_MENU_DRAW.title; let checked = false;
  MAIN_MENU_UPDATE.title = (g, m, d) => {
    if (!checked) {
      checked = true;
      if (!SET.langPicked) { if (g.saved) { SET.langPicked = 1; setSave(); } else lpkOpen('first', null); }
    }
    if (LPK.cur && LPK.cur.mode === 'first') { lpkUpdate(); return; }
    return bu(g, m, d);
  };
  // (the title's own menu waits underneath until a language is chosen; the town behind it still shows)
  MAIN_MENU_DRAW.title = (g, m, t) => (LPK.cur && LPK.cur.mode === 'first' ? lpkDraw(t) : bd(g, m, t));
}
// SETTINGS: the LANGUAGE row opens the list (the pause menu's own view 'langpick', so the menu under it is never swapped out)
{
  const R = SET_ROWS.find(r => r.id === 'lang');
  if (R) { R.steps = null; R.label = () => langLabel(SET.lang || 'en'); R.act = () => { const g = window.GAME; if (g && g.menu) lpkOpen('settings', g.menu); }; }
  const up = updatePause, dp = drawPause;
  updatePause = (game, m, dt) => {
    if (m.view === 'langpick') { if (!LPK.cur || LPK.cur.m !== m) { m.view = 'settings'; return; } lpkUpdate(); return; }
    return up(game, m, dt);
  };
  drawPause = (game, m, now) => {
    if (m.view !== 'langpick') return dp(game, m, now);
    m.view = 'settings'; try { dp(game, m, now); } finally { m.view = 'langpick'; }   // (the Settings page, under the dim)
    lpkDraw(now);
  };
}
// (a phone shows its keyboard only from inside a tap: a tap on the search box opens phonetype.js's hidden text box at once)
addEventListener('pointerup', e => {
  const C = LPK.cur; if (!C || C.stage !== 'list' || e.pointerType === 'mouse' || typeof window.ptOpen !== 'function') return;
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * VW / r.width, y = (e.clientY - r.top) * VH / r.height, F = lpkListBox().field;
  if (x >= F.x && x < F.x + F.w && y >= F.y && y < F.y + F.h) { C.typing = true; window.ptOpen(); }
});

// FONTS PER LANGUAGE (2026-12-02, Vietnamese added): the cozy font, Fredoka, has no ơ, ư, ạ, ệ and most other Vietnamese
// letters, so a Vietnamese word would mix two fonts letter by letter. While a language listed here is on, the game's text uses
// a font that has all its letters: Baloo 2 (assets/fonts/Baloo2.ttf, SIL Open Font License; round and soft like Fredoka, the
// user said "yes download it" for a rounder one, 2026-12-02), with Lato ("ZCH Lato", talkcircuit.js) behind it until it has
// loaded; any other language gets the font back. core.js FONT is swapped and its label caches dropped (TEXT_MEMO follows FONT by itself). Checked each
// frame, so Fredoka finishing its load later (core.js sets FONT then) can't undo it.
const LPK_FONT = { vi: '"ZCH Baloo 2", "ZCH Lato", Tahoma, Verdana, sans-serif' };
try { new FontFace('ZCH Baloo 2', 'url(assets/fonts/Baloo2.ttf)', { weight: '400 800' }).load().then(f => { document.fonts.add(f); LPK_FS.ready = false; }).catch(() => {}); } catch (e) {}
// (its line in the credits, beside the game's other fonts)
try { if (typeof CREDITS !== 'undefined' && Array.isArray(CREDITS) && !CREDITS.some(r => /^Baloo/.test(r.name))) { const at = CREDITS.findIndex(r => /^Fredoka/.test(r.name)) + 1; CREDITS.splice(at > 0 ? at : CREDITS.length, 0, { name: 'Baloo 2 (the font for Vietnamese)', sub: 'The Baloo 2 Project Authors (Ek Type) · SIL Open Font License 1.1' }); } } catch (e) {}
const LPK_FS = { base: null, ready: false };
(function lpkFontTick() {
  requestAnimationFrame(lpkFontTick);
  try {
    const want = typeof I18N !== 'undefined' && LPK_FONT[I18N.lang], over = Object.values(LPK_FONT).includes(FONT);
    if (!over) LPK_FS.base = FONT;
    const set = f => { FONT = f; PIX.clear(); TEXTW_MEMO.clear(); };
    if (want && FONT !== want) set(want);
    else if (!want && over) set(LPK_FS.base || '"Fredoka", Tahoma, Verdana, sans-serif');
    // (labels drawn before Lato had loaded used Tahoma: all drawn again once, when it is there)
    if (!LPK_FS.ready && document.fonts && document.fonts.check('12px "ZCH Baloo 2"')) { LPK_FS.ready = true; PIX.clear(); TEXTW_MEMO.clear(); }
  } catch (e) {}
})();
// (and a single label with Vietnamese letters while another language is on, such as "Tiếng Việt" in the language list or the
// LANGUAGE row, is drawn in that font too, so no word is half one font and half another)
const LPK_VI_RE = /[ăđơưĂĐƠƯẠ-ỹ]/;
{
  const pt = pixText, tw = textW;
  const withLato = (str, fn) => {
    if (typeof str !== 'string' || !LPK_VI_RE.test(str) || FONT === LPK_FONT.vi) return fn();
    const f = FONT; FONT = LPK_FONT.vi; try { return fn(); } finally { FONT = f; }
  };
  pixText = (str, ...a) => withLato(str, () => pt(str, ...a));
  textW = (str, ...a) => withLato(str, () => tw(str, ...a));
}

;
// ==== js/invcards.js ====
'use strict';
// TWO INVASION LEVEL CARDS (2026-12-02, the user's design; plan, mock-ups and every answer in DESIGN.md "Invasion level cards").
// Level cards like the Star and the Moon (hollowsoul.js, starmoon.js): no rank, they level for ever from kills, one each,
// and they only work while they sit in the level slot (lvslot.js, key 4). Both come by letter from the God of War:
//   THE GATE CARD (armoury)  survive 10 invasions (the Pact of the Gods, invasion.js). Its spell opens golden gates in the
//                            air behind you and looses a volley of weapons, drawn from the game's own weapon icons, at foes.
//                            Frame: Gemini's weapon throne with the king's sword in its arch (the user's picks).
//   THE COMBO CARD (chain)   win 10 invasions as the invader. Always on while equipped: longer strings, higher launchers,
//                            juggles that last, blows that slam airborne foes into the ground, spells cast mid-combo that hit
//                            harder; key 4 casts its finisher, which lifts the foes round you and slams them down.
//                            Frame: Gemini's fight scene (a launch, an air juggle, a slam).
// The user will choose the names later: every name lives in IVC.names, nowhere else.
const IVC = {
  names: { armoury: { card: "War God's Armoury", short: 'Armoury', spell: 'Hundred Gates' },
    chain: { card: 'The Unbroken Chain', short: 'Chain', spell: 'Last Link' } },
  need: 10,
  armoury: { sp: 'ivgate', art: '017', col: '#ffd76a', el: 'holy', key: 'invArmoury' },
  chain: { sp: 'ivchain', art: '021', col: '#ff6a5a', el: 'earth', key: 'invChain' },
  // the weapon icons the gates throw (Zenonia 2 item sheet, rows 0-1: swords, sabres, daggers)
  weapons: [2, 5, 9, 11, 12, 15, 20, 24, 27, 30, 33, 36, 39, 40, 43, 47, 50],
  // the combo card: how many blows before the launcher (it swaps the 3rd-blow launcher for more blows until then)
  string: 6, slamAfter: 6,
};
const ivName = (th, k) => IVC.names[th][k];

// ---------------------------------------------------------------- the two species (their cards' spells)
SPECIES[IVC.armoury.sp] = { name: ivName('armoury', 'card'), raid: true, hp: 400, dmg: 30, spd: 30, sig: 'crit', trait: 'Treasury Eye',
  spell: { n: ivName('armoury', 'spell'), a: 'nova', el: 'holy', fx: FX.HOLY, icon: 31, sx: 'ivgates', mp: 30, cd: 9000, always: true,
    d: 'Golden gates open in the air behind you and loose a volley of weapons at your foes',
    short: `${ivName('armoury', 'spell')}: golden gates loose a volley of weapons.` } };
SPECIES[IVC.chain.sp] = { name: ivName('chain', 'card'), raid: true, hp: 400, dmg: 30, spd: 30, sig: 'crit', trait: 'Open Guard',
  spell: { n: ivName('chain', 'spell'), a: 'nova', el: 'earth', fx: FX.HOLY, icon: 31, sx: 'ivlastlink', mp: 26, cd: 8000, always: true,
    d: 'The foes round you are lifted into the air and slammed into the ground; a longer combo hits harder',
    short: `${ivName('chain', 'spell')}: lift the foes round you and slam them down.` } };
// their pictures where a card shows a creature (the Cursed Blade and the Dark Knight; the banks may load a moment after this)
setTimeout(function ivWait() {
  let ok = true;
  for (const k of ['armoury', 'chain']) { const S = IVC[k]; if (!D.monsters[S.sp]) { if (D.monsters[S.art]) D.monsters[S.sp] = D.monsters[S.art]; else ok = false; } }
  if (!ok) setTimeout(ivWait, 400);
}, 0);
for (const th of ['armoury', 'chain']) { HS_NAMES[th] = ivName(th, 'card'); HS_SHORT[th] = ivName(th, 'short'); HS_SPECIES[th] = IVC[th].sp; }
HS_PALS.armoury = HS_HOLY;
HS_INK.armoury = { top: '#fff6d0', mid: '#f0b838', line: '#3a0408' };
HS_INK.chain = { top: '#ffffff', mid: '#d8dce8', line: '#3a060c' };
HS_PANEL.armoury = { edge: ['#0a0100', '#f5dc7a', '#e6c64a', '#a8303e', '#1e0500'], fill: '#16102a' };
HS_PANEL.chain = { edge: ['#0a0204', '#eceef4', '#9aa0b0', '#8a2234', '#1a0408'], fill: '#110c1c' };
HS_FOOT.armoury = L => `${IVG.count} gates${L >= 5 ? ', two volleys' : ''}`;
HS_FOOT.chain = L => 'full combos while equipped';

// ---------------------------------------------------------------- the frames (Gemini's pictures, cut by the build of 2026-12-02)
// Boxes in the pictures' own pixels. The throne's arch and the fight scene are part of the pictures, so no creature is drawn
// in their windows (hsPortrait, below). grid sets the text size (108 art pixels across the big card, 117 the small one).
// (2026-12-05: the ladder boxes' right edge was 390-392, past the stat plate's drawn edge at about 370 in both pictures, so the
// panel's words ran under the plate; now 362)
HS_FRAMES.armoury = {
  big: { src: 'assets/card_frame_armoury_pixel.png', W: 589, H: 891, grid: 589 / 108, pixel: true, name: [127, 29, 460, 81], orb: [525.5, 53, 30],
    plaque: [403, 125, 563, 179], port: [290.5, 360.5, 40], spell: [16, 506, 568, 541], track: [19, 557, 564, 567], blurb: [30, 580, 392, 670],
    ladder: [30, 672, 362, 862], cols: 1, pow: [402, 707, 467, 774], mp: [495, 708, 561, 773], cd: [402, 802, 562, 861], ink: '#fff4d8', soft: '#f0d8a8' },
  mini: { src: 'assets/mini_frame_armoury_pixel.png', W: 588, H: 887, grid: 588 / 117, pixel: true, orb: [64, 59.5, 34], tag: [492, 23, 561, 92],
    lvbox: [492, 23, 561, 92], port: [293, 365.5, 40, 40], name: [138, 18, 454, 92], bar: [16, 506, 571, 540],
    cells: [[26, 575, 278, 701], [308, 576, 561, 701], [26, 731, 278, 859], [308, 731, 561, 859]], badge: [420, 460] } };
HS_FRAMES.chain = {
  big: { src: 'assets/card_frame_chain_pixel.png', W: 589, H: 891, grid: 589 / 108, pixel: true, name: [123, 24, 465, 87], orb: [526, 56, 32],
    plaque: [399, 120, 569, 184], port: [300, 300, 40], spell: [10, 500, 578, 550], track: [45, 575, 540, 589], blurb: [45, 595, 390, 690],
    ladder: [45, 692, 362, 858], cols: 1, pow: [398, 706, 470, 776], mp: [492, 706, 564, 776], cd: [398, 798, 564, 864], ink: '#f4ecff', soft: '#d8d0f0' },
  mini: { src: 'assets/mini_frame_chain_pixel.png', W: 591, H: 888, grid: 591 / 117, pixel: true, orb: [65.5, 58, 34], tag: [489, 21, 564, 94],
    lvbox: [489, 21, 564, 94], port: [300, 300, 40, 40], name: [133, 13, 462, 96], bar: [13, 503, 578, 548],
    cells: [[23, 572, 285, 707], [306, 572, 567, 707], [21, 727, 285, 863], [306, 727, 571, 864]], badge: [430, 460] } };
// THE CHAIN CARD'S WINDOW (2026-12-05, the user: "a tekken combo or something similar in the rectangle frame"). The pictures
// have a steel window frame (tools/make_chain_frame.py) with a clear window; the game draws the fight in it with its own sprites:
// the Martial Artist punching an orc, a hit counter and the move's inputs. Every position comes from measured sprite boxes
// (the chain-card notes, PLACEMENT_RULES.md): both on one floor line, facing each other, one spark on the contact, nothing under
// the band. win = the window in art px; the big card's band steps round the LV plaque (the frame picture covers that corner).
HS_FRAMES.chain.big.win = [13, 27, 95, 85];
HS_FRAMES.chain.mini.win = [14, 31, 103, 90];
const IVC_SCENE = { G: 52, hx: 28, hits: 8,
  font: { 8: ['111', '101', '111', '101', '111'], H: ['101', '101', '111', '101', '101'], I: ['111', '010', '010', '010', '111'], T: ['111', '010', '010', '010', '010'], S: ['111', '100', '111', '001', '111'] } };
function ivChainScene(X, Y, a, W, H) {
  // X, Y: the window's top-left on screen; a: screen px per art px; W x H: the window in art px. The fight is laid out for
  // 82 x 58 and centred in a wider window (the small card's).
  const S = IVC_SCENE, ox = Math.floor((W - 82) / 2), G = S.G, hx = S.hx + ox, fx = hx + 10, hy = G - 2, fy = G - 33;
  const P = (x, y, w, h, col) => { const x0 = Math.round(X + x * a), y0 = Math.round(Y + y * a);
    ctx.fillStyle = col; ctx.fillRect(x0, y0, Math.max(1, Math.round(X + (x + w) * a) - x0), Math.max(1, Math.round(Y + (y + h) * a) - y0)); };
  const band = ['#2a0a10', '#4a1016', '#6c171b'];
  // the dojo wall: three crimson bands with checker rows between them
  for (let y = 0; y < 38; y++) {
    const b = y < 12 ? 0 : y < 14 ? -1 : y < 26 ? 1 : y < 28 ? -2 : 2;
    if (b >= 0) P(0, y, W, 1, band[b]);
    else { const lo = b === -1 ? 0 : 1; for (let x = 0; x < W; x++) P(x, y, 1, 1, band[(x + y) % 2 ? lo : lo + 1]); }
  }
  // the stone floor from the seam at y 38; the fighters' feet stand on G
  P(0, 38, W, 1, '#9a9ca0'); P(0, 39, W, 1, '#5d5b67'); P(0, 40, W, H - 40, '#3e3c48');
  for (let r = 0; 44 + r * 4 < H; r++) { const y = 44 + r * 4; P(0, y, W, 1, '#1e1f26'); for (let x = (r % 2 ? 3 : 9); x < W; x += 12) P(x, y - 3, 1, 3, '#1e1f26'); }
  P(hx - 6, G + 1, 11, 1, '#1e1f26'); P(fx + 12, G + 1, 18, 1, '#1e1f26');
  const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  // the orc faces left as drawn; the Martial Artist's dir 1 faces right
  monsterPreview('201', X + fx * a, Y + fy * a, 32 * a, 34 * a, 0, 300, 'hurt', 0.5 * a);
  drawPlayerPreview('5', null, null, 'atk2', 1, X + hx * a, Y + hy * a, a, 90, true);
  ctx.imageSmoothingEnabled = sm;
  // the spark, halfway between the fist and the orc's chest
  { const x = hx + 11, y = hy - 14; P(x - 1, y - 1, 3, 3, '#ffffff');
    for (let k = 2; k <= 4; k++) { const col = k < 4 ? '#ffd24a' : '#f77622'; P(x - k, y, 1, 1, col); P(x + k, y, 1, 1, col); P(x, y - k, 1, 1, col); P(x, y + k, 1, 1, col); }
    for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) P(x + dx, y + dy, 1, 1, '#ffd24a'); }
  // the hit counter and the inputs, top-left on the wall, each glyph with a dark edge
  const glyph = (ch, x, y, s, col) => { const g = S.font[ch], w = g[0].length;
    for (let r = 0; r < 5; r++) for (let c = 0; c < w; c++) if (g[r][c] === '1') for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) P(x + c * s + dx, y + r * s + dy, s, s, '#1e1f26');
    for (let r = 0; r < 5; r++) for (let c = 0; c < w; c++) if (g[r][c] === '1') P(x + c * s, y + r * s, s, s, col);
    return w * s + s; };
  { let x = ox + 3; for (const ch of String(S.hits)) x += glyph(ch, x, 3, 2, '#ffd24a'); x += 1; for (const ch of 'HITS') x += glyph(ch, x, 7, 1, '#ffffff'); }
  { const iy = 16, X0 = ox + 1, Wc = '#ffffff';
    const cap = (x, draw) => { P(x, iy, 7, 7, '#1e1f26'); P(x + 1, iy + 1, 5, 5, '#3e3c48'); P(x + 1, iy + 1, 5, 1, '#5d5b67'); draw(x + 1, iy + 1); };
    cap(X0, (x, y) => { P(x + 2, y, 1, 4, Wc); P(x + 1, y + 2, 3, 1, Wc); P(x + 2, y + 4, 1, 1, Wc); });
    cap(X0 + 8, (x, y) => { P(x + 1, y + 1, 1, 1, Wc); P(x + 2, y + 2, 1, 1, Wc); P(x + 3, y + 3, 1, 1, Wc); P(x + 1, y + 3, 3, 1, Wc); P(x + 3, y + 1, 1, 3, Wc); });
    cap(X0 + 16, (x, y) => { P(x, y + 2, 4, 1, Wc); P(x + 2, y + 1, 1, 3, Wc); P(x + 4, y + 2, 1, 1, Wc); });
    P(X0 + 25, iy + 3, 3, 1, '#ffd24a'); P(X0 + 26, iy + 2, 1, 3, '#ffd24a');
    const btn = (x, col, hi) => { P(x + 1, iy, 5, 7, '#1e1f26'); P(x, iy + 1, 7, 5, '#1e1f26'); P(x + 1, iy + 1, 5, 5, col); P(x + 2, iy + 1, 3, 1, hi); P(x + 1, iy + 2, 1, 2, hi); };
    btn(X0 + 30, '#e43b44', '#ff9a9a'); btn(X0 + 38, '#4ea8ff', '#bfe6ff'); }
}
{
  const base = hsPortrait;
  hsPortrait = (F, P, cx, cy, rx, ry, k, now, c) => {
    const th = hsTheme(c);
    if (th === 'chain' && F.win) {
      // back from the portrait's centre to the card's corner (k = screen px per art px), then the window
      const s = k / F.grid, x = cx - F.port[0] * s, y = cy - F.port[1] * s, [w0, h0, w1, h1] = F.win;
      const X = x + w0 * k, Y = y + h0 * k;
      ctx.save(); ctx.beginPath(); ctx.rect(X, Y, (w1 - w0) * k, (h1 - h0) * k); ctx.clip();
      try { ivChainScene(X, Y, k, w1 - w0, h1 - h0); } catch (e) { console.warn('ivChainScene', e); }
      ctx.restore(); return;
    }
    if (th === 'armoury' || th === 'chain') return;
    return base(F, P, cx, cy, rx, ry, k, now, c);
  };
}

// ---------------------------------------------------------------- what each level wakes, and the passives
HS_LADDERS.armoury = [[1, 'Six gates'], [3, 'Gate rain'], [5, 'Quick fire'], [7, 'The great gate'], [10, 'Twelve gates']];
// (2026-12-03 rework: the gates stay open, follow you and chase the foes; lvbalance.js moves these steps to levels 1-5 and sets
// the damage; the shares here only say how a cast's damage is split, the whole cast's damage is shared out over its weapons)
HS_POWER_SETS.armoury = [
  [1, 'Fifteen gates', L => `open one after another behind you for ${Math.round(IVG.openMs(L) / 1000)} s, following you; each fires at the foes near you`, 1, 1],
  [3, 'Gate rain', 'gates open over far foes and drop blades on them', null, 0],
  [5, 'Quick fire', 'the gates fire faster', null, 0],
  [7, 'The great gate', 'a great gate drops a giant blade on the strongest foe', null, 0],
  [10, 'The longest gates', L => `the gates stay open ${Math.round(IVG.openMs(L) / 1000)} s`, null, 0],
];
HS_LADDERS.chain = [[1, 'Ground, air, slam'], [3, 'Longer air string'], [5, 'Wider slam'], [7, 'Combo cast'], [10, ivName('chain', 'spell')]];
HS_POWER_SETS.chain = [
  [1, 'Ground, air, slam', 'always on: launcher, 4 air blows, then a slam', null, 0],
  [3, 'Longer air string', 'always on: 6 blows in the air before the slam', null, 0],
  [5, 'Wider slam', 'always on: 8 air blows, a wider slam shockwave', null, 0],
  [7, 'Combo cast', 'always on: Q / E / R cast in a combo of 5 or more hit 20% harder', null, 0],
  [10, ivName('chain', 'spell'), L => 'key 4: lift every foe round you and slam them down, growing every level', L => 1 + L * 0.08, 1],
];
{
  const base = cardSpell;
  cardSpell = c => {
    const s = base(c); if (!s || !c || !c.hl) return s;
    if (c.sp === IVC.armoury.sp) { s.name = ivName('armoury', 'spell'); s.el = 'holy'; }
    if (c.sp === IVC.chain.sp) { s.name = ivName('chain', 'spell'); s.el = 'earth'; }
    return s;
  };
}
{
  const base = cardPassives;
  cardPassives = c => {
    const set = c && c.sp === IVC.armoury.sp ? [['crit', 'Treasury Eye'], ['burst', 'Royal Volley'], ['mana', "King's Vault"], ['barrier', 'Gold Aegis']]
      : c && c.sp === IVC.chain.sp ? [['crit', 'Open Guard'], ['evade', 'Footwork'], ['regen', 'Second Wind'], ['thorns', 'Iron Knuckles']] : null;
    return set ? set.map(([id, trait]) => ({ id, tier: c.tier, mul: 1.2, trait })) : base(c);
  };
}
// the cut-in and the big-cast layers (levelcast.js): their colours, chimes, and some of the holy / twilight layers lent to
// them (only the aura and the ring: the bursts and the mark hid the gates and the fight)
if (typeof LCAST === 'object') {
  LCAST.theme.armoury = { col: '#ffd76a', light: '#fff4c8', notes: [523, 659, 784] };
  LCAST.theme.chain = { col: '#ff6a5a', light: '#ffd8d0', notes: [392, 494, 587] };
  setTimeout(function ivFx() {
    const S = window.SPELL_FX; if (!S || !S.lv_holy_aura) { setTimeout(ivFx, 500); return; }
    for (const part of ['aura', 'ring']) if (!S[`lv_armoury_${part}`] && S[`lv_holy_${part}`]) S[`lv_armoury_${part}`] = S[`lv_holy_${part}`];
    for (const part of ['aura', 'ring']) if (!S[`lv_chain_${part}`] && S[`lv_twilight_${part}`]) S[`lv_chain_${part}`] = S[`lv_twilight_${part}`];
  }, 0);
}

// ---------------------------------------------------------------- the gate card's spell: the gates and the volley
// Each gate is one entry in world.fx (drawn in the world, under the damage numbers): it opens, a weapon pokes out of it
// toward its target, flies (one or two volleys), and the gate closes. The damage is a strike where the weapon lands.
// (2026-12-03, the user: "when used the portal is supposed to stay open"; "follow behind you"; "timed, longer per level ... make sure
// it follows any enemies and lets fix the pixel of the weapons a bit", then BUILD IT): the gates now stay open IVG.openMs(L)
// (8 s at LV 1, 15 s by LV 10), hang in an arc behind you and move with you, and each fires again and again: a weapon that
// chases its foe until it lands. The cooldown starts when they close. Weapons are pre-turned pixel pictures (ivWeaponPic).
const IVG = { open: 180, close: 220, poke: 220, speed: 360, life: 1600, fire: 800, fireFast: 560, rain: 1800, range: L => 210 + L * 4,
  openMs: L => Math.min(15000, 8000 + (L - 1) * 778),
  // ONE AFTER ANOTHER (2026-12-05, the user: "the portal is suppose to randomly apear 1 after another", then "A, build it"): the
  // gates used to open together in a neat arc. Now each opens on its own in a random order, gap ms apart (gapMany with 12), at its
  // own random spot in a loose cloud behind you (an angle in an, a distance in r, at least apart px from the others), keeps that
  // spot while it follows you, fires only once it is open, and they close one by one in another random order.
  gap: [120, 180], gapMany: [80, 120],
  // FIFTEEN, NEVER TOUCHING, FIRING FASTER (2026-12-05, the user: "base 15 gates and no gates overlap they pick up speed longer the
  // gate are open caps firing speed 15%", then "15, build it"): count gates at every level (it was 6, 12 from LV 10). Their spots
  // are picked at random from a honeycomb of slots behind you, slot px apart on screen (a ring is 19 px across, so none touch),
  // inside a half-ellipse cloud (cloud: half-width, height; hole: the space kept clear round the hero); the nearest near slots
  // are drawn from, so the cloud stays close. Each fires faster the longer the gates have been open, up to rampMax (+15%).
  count: 15, slot: 22, cloud: [104, 76], hole: [30, 24], near: 26, rampMax: 0.15 };
// the honeycomb of slots behind the caster (screen offsets from the spot above their head), nearest first
const IVG_SLOTS = (() => {
  const S = [], s = IVG.slot, h = s * Math.sqrt(3) / 2, [cw, ch] = IVG.cloud, [hw, hh] = IVG.hole;
  for (let row = 0; row * h <= ch + 8; row++) for (let x = -cw; x <= cw; x += s) {
    const ox = x + (row & 1 ? s / 2 : 0), oy = 8 - row * h;
    if ((ox / cw) ** 2 + ((oy - 8) / ch) ** 2 > 1 || (ox / hw) ** 2 + ((oy - 8) / hh) ** 2 < 1) continue;
    S.push({ ox, oy });
  }
  return S.sort((p, q) => Math.hypot(p.ox, p.oy * 1.3) - Math.hypot(q.ox, q.oy * 1.3));
})();
// a gate's spot behind the caster, from its own slot (dv: the way they face)
function ivGateSpot(a, g, dv) { return { x: a.x + g.ox - dv[0] * 14, y: a.y - 34 + g.oy - dv[1] * 8 - (a.z || 0) }; }
// (this file loads after levelcast.js, whose castSpell wrapper adds the cut-in and the big layers: these two casts never reach it,
// so they call its spectacle themselves, the same way it would)
{
  const base = castSpell;
  castSpell = (world, a, sp, link, boost) => {
    const own = sp && (sp.sx === 'ivgates' || sp.sx === 'ivlastlink');
    if (!own) return base(world, a, sp, link, boost);
    if (sp.sx === 'ivgates') ivGatesCast(world, a, sp, link || 0, boost || 1); else ivLastLinkCast(world, a, sp, link || 0, boost || 1);
    if (sp.hlv && typeof lcSpectacle === 'function' && typeof LCAST === 'object' && !LCAST.echo && window.GAME && GAME.world && a === GAME.world.player && !a.dead) {
      try { lcSpectacle(world, a, sp); if (LCAST.mode && typeof lcCombo === 'function') lcCombo(world, a, sp, LCAST.mode); } catch (e) { console.warn('levelcast', e); }
    }
  };
}
function ivKit(world, a, sp, link, boost, el) {
  const b = sp.power * spellMult(a, sp, link, boost);
  return { b, opts: (extra = {}) => Object.assign({ base: b, el, status: true, spell: true, pop: 150, push: 30 }, extra),
    fx: (k, x, y, s, d) => { const f = vfxAt(k, x, y, s, { delay: d }); if (f) world.fx.push(f); } };
}
function ivGatesCast(world, a, sp, link, boost) {
  const L = sp.hlv || 1, Lr = sp.hlvShown || L, { b } = ivKit(world, a, sp, link, boost, 'holy');
  a.castLen = 500;
  world.spellName = { str: (L >= 10 ? `${ivName('armoury', 'spell')} · LV ${L}` : ivName('armoury', 'spell')).toUpperCase(), col: IVC.armoury.col, t: 2000, team: a.team, big: true };
  const n = IVG.count, open = IVG.openMs(Lr), every = L >= 5 ? IVG.fireFast : IVG.fire;
  // one cast's damage, shared out over every weapon it is expected to throw (the gates, the rain, the great gate's blade x4)
  // (the fire speeds up evenly to +rampMax over the open time: on average half that)
  const shots = n * open / every * (1 + IVG.rampMax / 2) + (L >= 3 ? open / IVG.rain : 0) + (L >= 7 ? 4 : 0);
  for (const f of world.fx) if (f.ivGates && f.mine === (a.kind === 'player')) f.open = Math.min(f.open, f.t);   // (older gates close)
  const W = IVC.weapons, w0 = Math.floor(Math.random() * W.length), G = { ivGates: true, mine: a.kind === 'player', owner: a, t: 0, open, dur: open + IVG.close + IVG.life,
    n, every, per: b / shots, el: 'holy', L, gates: [], drops: [], blades: [], rainT: IVG.rain * 0.4, great: L >= 7 ? 1100 : -1, fastUntil: 0, W0: w0 };
  // (each gate: its own spot, kept clear of the others; its own moment to open and to close, in random orders)
  const rr = ([lo, hi]) => lo + Math.random() * (hi - lo), gapR = n > 6 ? IVG.gapMany : IVG.gap, dv0 = DV[a.dir] || [1, 0];
  const order = [...Array(n).keys()].sort(() => Math.random() - 0.5), shut = [...Array(n).keys()].sort(() => Math.random() - 0.5);
  const openAt = [], closeOff = []; let at = 0, cl = 0;
  for (const i of order) { openAt[i] = at; at += rr(gapR); }
  for (const i of shut) { closeOff[i] = cl; cl += rr(gapR); }
  const slots = IVG_SLOTS.slice(0, Math.max(n, IVG.near)).sort(() => Math.random() - 0.5);
  for (let i = 0; i < n; i++) {
    const sl = slots[i % slots.length];
    const g = { ox: sl.ox, oy: sl.oy, openAt: openAt[i], closeOff: closeOff[i], cool: openAt[i] + IVG.open + 120 + Math.random() * every * 0.5, w: W[(w0 + i * 3) % W.length], ang: Math.PI * 0.5 };
    Object.assign(g, ivGateSpot(a, g, dv0)); G.gates.push(g);
  }
  G.closeSpan = cl; G.dur += cl;
  world.fx.push(G);
  // the cooldown counts from when the gates close (lvslot.js set it from now)
  if (window.GAME && GAME.world && a === GAME.world.player && typeof LV === 'object') { LV.readyAt += open; LV.cdMax = (LV.cdMax || 0) + open; }
  if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup();
  return G;
}
// the gates' work each frame: follow the caster, choose foes, fire, and steer each weapon to its foe
function ivGatesTick(w, G, dt) {
  const a = G.mine ? w.player : G.owner;
  if (!a || a.dead) { G.open = Math.min(G.open, G.t); }
  const opening = G.t < G.open, dv = a ? DV[a.dir] || [1, 0] : [1, 0], R = IVG.range(G.L);
  const foes = a ? enemiesOf(w, a).filter(o => !o.dead && Math.hypot(o.x - a.x, o.y - a.y) < R) : [];
  const fast = G.t < G.fastUntil ? 0.5 : 1;
  G.gates.forEach((g, i) => {
    if (a) {
      // its own spot in the cloud behind you, moving with you (a gate not open yet waits there, unseen)
      const { x: tx, y: ty } = ivGateSpot(a, g, dv);
      const k = G.t < (g.openAt || 0) ? 1 : Math.min(1, dt / 120); g.x += (tx - g.x) * k; g.y += (ty - g.y) * k;
    }
    if (!opening) return;
    // each gate takes its own foe: the i-th nearest, so the volley spreads
    const near = foes.slice().sort((p, q) => Math.hypot(p.x - g.x, p.y - g.y) - Math.hypot(q.x - g.x, q.y - g.y));
    const foe = near.length ? near[i % near.length] : null;
    if (foe) g.ang = Math.atan2(foe.y - 12 - (foe.z || 0) - g.y, foe.x - g.x);
    g.cool -= dt; if (g.cool > 0) return;
    if (!foe) { g.cool = 160; return; }
    g.cool = G.every * fast * (0.85 + Math.random() * 0.3) / (1 + IVG.rampMax * Math.min(1, G.t / G.open));
    G.blades.push({ x: g.x, y: g.y, foe, w: g.w, base: G.per, age: 0, ang: g.ang });
    g.w = IVC.weapons[(IVC.weapons.indexOf(g.w) + 5) % IVC.weapons.length];
  });
  // GATE RAIN (LV 3): a gate opens over a foe further out and drops its blade straight down
  if (opening && G.L >= 3 && (G.rainT -= dt) <= 0) {
    G.rainT = IVG.rain;
    const far = a ? enemiesOf(w, a).filter(o => !o.dead && Math.hypot(o.x - a.x, o.y - a.y) < R * 1.4).sort((p, q) => Math.hypot(q.x - a.x, q.y - a.y) - Math.hypot(p.x - a.x, p.y - a.y))[0] : null;
    if (far) { const d = { x: far.x, y: far.y - 64, t: 0, R: 8 }; G.drops.push(d); G.blades.push({ x: d.x, y: d.y, foe: far, w: IVC.weapons[(G.W0 + 7) % IVC.weapons.length], base: G.per, age: -IVG.poke, ang: Math.PI / 2, drop: d }); }
  }
  // THE GREAT GATE (LV 7): once, a giant blade on the strongest foe
  if (opening && G.great >= 0 && G.t >= G.great && a) {
    G.great = -1;
    const big = foes.reduce((p, q) => (!p || (q.maxHp || 0) > (p.maxHp || 0) ? q : p), null);
    if (big) { const d = { x: big.x, y: big.y - 86, t: 0, R: 15 }; G.drops.push(d); G.blades.push({ x: d.x, y: d.y, foe: big, w: 9, base: G.per * 4, age: -IVG.poke * 1.6, ang: Math.PI / 2, drop: d, big: true }); }
  }
  for (const d of G.drops) d.t += dt;
  G.drops = G.drops.filter(d => d.t < 900);
  // the weapons: each steers to where its foe is now; a foe that falls first hands it to the next one near
  G.blades = G.blades.filter(bl => {
    bl.age += dt; if (bl.age < 0) return true;
    if (bl.age > IVG.life) return false;
    let o = bl.foe;
    if (!o || o.dead) { o = a ? enemiesOf(w, a).filter(q => !q.dead && Math.hypot(q.x - bl.x, q.y - bl.y) < 120).sort((p, q) => Math.hypot(p.x - bl.x, p.y - bl.y) - Math.hypot(q.x - bl.x, q.y - bl.y))[0] : null; bl.foe = o; if (!o) return false; }
    const tx = o.x, ty = o.y - 12 - (o.z || 0), dx = tx - bl.x, dy = ty - bl.y, d = Math.hypot(dx, dy), step = IVG.speed * (bl.big ? 1.3 : 1) * dt / 1000;
    if (d <= step + 4) {
      if (a) dealDamage(w, a, o, { base: bl.base, el: G.el, status: true, spell: true, pop: bl.big ? 180 : 100, push: bl.big ? 40 : 18 });
      const f = vfxAt(bl.big ? 'xf_boom_gold' : 'xf_hit_white', tx, ty, bl.big ? 0.9 : 0.5, {}); if (f) w.fx.push(f);
      if (bl.big) w.shake = Math.max(w.shake || 0, 2);
      return false;
    }
    bl.ang = Math.atan2(dy, dx); bl.x += dx / d * step; bl.y += dy / d * step;
    return true;
  });
  if (!opening && !G.blades.length && G.t > G.open + (G.closeSpan || 0) + IVG.close) G.dur = 0;
}
{
  const base = stepWorld;
  stepWorld = (w, dt, inputFor) => { const r = base(w, dt, inputFor); try { for (const f of w.fx) if (f.ivGates) ivGatesTick(w, f, dt); } catch (e) { console.warn('ivGates', e); } return r; };
}
// a gate's ring, drawn once per size and ripple step on its own little canvas (the pixels of a gate: a solid gold rim and
// see-through amber ripples). 2026-12-03, the user: "the portal needs to be transparent but can see the ripples": the inside
// used to be a dark brown fill with a near-black core; now nothing is painted between the ripples, so the ground shows through.
const IVG_RING = {};
function ivRing(R, step) {
  const key = R + ':' + step; if (IVG_RING[key]) return IVG_RING[key];
  const S = R * 2 + 1, c = document.createElement('canvas'); c.width = S; c.height = S; const g = c.getContext('2d');
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const d = Math.hypot(dx, dy * 1.15); if (d > R + 0.5) continue;
    const rip = Math.sin(d * 1.3 - step * 0.9);
    let col = null, al = 1;
    if (d > R - 0.9) col = '#fff0a8'; else if (d > R - 1.9) col = '#f0b838'; else if (d > R - 2.9) col = '#a05a10';
    else if (rip > 0.6) { col = '#ffcf5a'; al = 0.7; } else if (rip > 0.1) { col = '#c07818'; al = 0.35; }
    if (!col) continue;
    g.globalAlpha = al; g.fillStyle = col; g.fillRect(dx + R, dy + R, 1, 1);
  }
  g.globalAlpha = 1;
  return (IVG_RING[key] = c);
}
// CRISP WEAPONS (2026-12-03, the user: "fix the pixel of the weapons a bit"): a weapon used to be turned to any angle and resized
// as it was drawn, which smeared its pixels. Now each icon is turned once into 16 directions at its own size, pixel for pixel
// (no smoothing, every pixel either there or not), kept, and drawn on whole pixels at 1x (2x for the great blade).
const IVW_PIC = {};
function ivWeaponPic(i, step) {
  const key = i + ':' + step; if (IVW_PIC[key] !== undefined) return IVW_PIC[key];
  const B = D.icons && D.icons.items2, rec = B && B.frames[i], im = rec && img(B.img); if (!im || !im.complete || !im.naturalWidth) return null;
  const S = 26, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.imageSmoothingEnabled = false; g.translate(S / 2, S / 2); g.rotate(step * Math.PI / 8 - Math.PI * 0.75);
  g.drawImage(im, rec[0], rec[1], rec[2], rec[3], -rec[2] / 2, -rec[3] / 2, rec[2], rec[3]);
  const id = g.getImageData(0, 0, S, S), px = id.data; for (let k = 3; k < px.length; k += 4) px[k] = px[k] > 110 ? 255 : 0;
  g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(id, 0, 0);
  return (IVW_PIC[key] = c);
}
function ivWeapon(i, x, y, ang, k = 1) {
  const step = ((Math.round(ang / (Math.PI / 8)) % 16) + 16) % 16, c = ivWeaponPic(i, step); if (!c) return;
  const s = c.width * k; ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, Math.round(x - s / 2), Math.round(y - s / 2), s, s); ctx.restore();
}
function ivGatesDraw(G) {
  const t = G.t, rip = Math.floor(t / 80) % 7;
  for (const g of G.gates) {
    // (each gate grows open at its own moment and shuts at its own moment)
    const tg = t - (g.openAt || 0), oc = G.open + (g.closeOff || 0);
    const og = tg < 0 ? 0 : tg < IVG.open ? tg / IVG.open : t > oc ? Math.max(0, 1 - (t - oc) / IVG.close) : 1;
    if (og <= 0.05) continue;
    const R = Math.max(1, Math.round(9 * og)), ring = ivRing(R, rip); ctx.drawImage(ring, Math.round(g.x - R), Math.round(g.y - R));
    // the next weapon pokes out of its gate toward its foe just before it flies
    if (t < G.open && g.cool < IVG.poke) { const p = 1 - Math.max(0, g.cool) / IVG.poke; ivWeapon(g.w, g.x + Math.cos(g.ang) * 4 * p, g.y + Math.sin(g.ang) * 4 * p, g.ang); }
  }
  for (const d of G.drops) { const k = d.t < IVG.open ? d.t / IVG.open : d.t > 700 ? Math.max(0, 1 - (d.t - 700) / 200) : 1; if (k > 0.05) { const R = Math.max(1, Math.round(d.R * k)), ring = ivRing(R, rip); ctx.drawImage(ring, Math.round(d.x - R), Math.round(d.y - R)); } }
  for (const bl of G.blades) {
    if (bl.age < 0) { if (bl.drop) ivWeapon(bl.w, bl.x, bl.y + 4 * (1 + bl.age / IVG.poke), bl.ang, bl.big ? 2 : 1); continue; }
    const ux = Math.cos(bl.ang), uy = Math.sin(bl.ang);
    // a short gold streak behind it, in single pixels
    for (let k = 5; k < 22; k++) {
      if ((k * 7) % 5 === 0) continue;
      ctx.fillStyle = k < 10 ? '#fff2b0' : k < 16 ? '#f0b840' : '#a06a1a'; ctx.globalAlpha = Math.max(0, 1 - k / 24);
      ctx.fillRect(Math.round(bl.x - ux * k), Math.round(bl.y - uy * k), 1, 1);
    }
    ctx.globalAlpha = 1;
    ivWeapon(bl.w, bl.x, bl.y, bl.ang, bl.big ? 2 : 1);
  }
}
{
  const base = drawFx;
  drawFx = f => f && f.ivGates ? ivGatesDraw(f) : base(f);
}
// ---------------------------------------------------------------- the combo card: always on while it is in the level slot
// The level of the combo card in your level slot, or 0 (only for the hero this screen plays).
function ivChainLv(a) {
  const G = window.GAME; if (!G || !G.world || a !== G.world.player || typeof lvCard !== 'function') return 0;
  // (its steps' level: lvbalance.js moves every step to levels 1-5, lvEff)
  const c = lvCard(G.profile); return c && hsTheme(c) === 'chain' ? (typeof lvEff === 'function' ? lvEff(c.hl.lv || 1) : c.hl.lv || 1) : 0;
}
// THE COMBO (2026-12-03, the user: "Chain changes your actual combo and goes from basic to an air attack in to a slam", the hero
// "leaps up too", then BUILD IT). While the card is in the level slot the attack button runs one string, from level 1: two
// ground blows; the launcher throws the foe up and you leap after it; air blows keep it hanging (IVCH.air: 4, then 6, then 8);
// the next press dives and slams it into the ground, a shockwave hitting the foes beside it (wider later). Dash cancels as ever.
// A launcher that lifts nothing starts the string again on the ground. Not for the ranged styles (mage, archer).
// (2026-12-05, the user: "longer air combo into the slam", picked twice as many air blows: 4, then 6, then 8)
const IVCH = { air: L => (L >= 5 ? 8 : L >= 3 ? 6 : 4), lift: 42, rise: 220, dive: 420, slamR: L => (L >= 5 ? 46 : 32), slamK: 1.8 };
const ivChainOn = a => { const L = ivChainLv(a); return L && a.style !== 'mage' && a.style !== 'archer' ? L : 0; };
{
  const pf = playerFree;
  playerFree = (world, a, ...rest) => { a.ivFresh = true; if (a.kind === 'player' && a.ivUp) a.ivUp = 0; return pf(world, a, ...rest); };
  const ss = startSwing;
  startSwing = (world, a, name) => {
    const L = a.kind === 'player' ? ivChainOn(a) : 0;
    if (!L) { a.ivFresh = false; return ss(world, a, name); }
    if (a.ivFresh) { a.ivN = 0; a.ivFresh = false; a.ivUp = 0; }
    a.ivN = (a.ivN || 0) + 1; a.ivSlamNow = false;
    // (its Soul Burst: for a while every string opens straight with the launcher)
    if (a.ivN === 1 && a.ivKiUntil > performance.now()) a.ivN = 3;
    const n = a.ivN, H = IVCH.air(L);
    if (n <= 2) name = n === 1 ? 'atk1' : 'atk2';
    else if (n === 3) name = 'atk3';
    else if (!a.ivUp) { a.ivN = 1; name = 'atk1'; }
    else if (n <= 3 + H) name = n % 2 ? 'atk1' : 'atk2';
    else { name = 'atk3'; a.ivSlamNow = true; a.ivN = 0; }
    return ss(world, a, name);
  };
}
{
  const base = dealDamage;
  dealDamage = (world, att, def, opts = {}) => {
    const L = att && att.kind === 'player' && opts.melee ? ivChainOn(att) : 0;
    if (!L || !def || def.kind === 'player') return base(world, att, def, opts);
    if (att.ivSlamNow) {
      // THE SLAM: no lift; the foe is driven down, the hero dives after it
      const r = base(world, att, def, Object.assign({}, opts, { launch: 0, pop: 0 }));
      if (r !== false && !att.ivDiving) {
        att.ivDiving = true; att.ivUp = 0;
        const dmg = att.atk * IVCH.slamK * (1 + (L - 1) * 0.05), rad = IVCH.slamR(L);
        if (!def.dead && def.state === 'air') ivSlamDown(world, att, def, dmg, rad);
        else world.timers.push({ t: 90, fn: () => ivSlamHit(world, att, def.x, def.y, dmg, rad) });
      }
      return r;
    }
    const was = def.state === 'air', r = base(world, att, def, opts);
    if (r === false || def.dead) return r;
    if (att.anim === 'atk3' && att.ivN === 3 && def.state === 'air') { att.ivUp = 1; att.ivZ = att.ivZ || 0; }   // the launcher: leap after it
    else if (att.ivUp && was && def.state === 'air') { def.vz = Math.max(def.vz || 0, 80); def.juggled = Math.max(0, (def.juggled || 0) - 0.6); }   // air blows: it hangs
    // (2026-12-05: with 8 air blows each blow's pop carried the foe up to ~50 px over the hero, so it hangs just above them)
    if (att.ivUp && was && def.state === 'air' && def.z > IVCH.lift + 12) def.vz = Math.min(def.vz || 0, 10);
    return r;
  };
}
// the hero's height through the string: up after the launcher, held in the air, a dive for the slam, then down
function ivChainTick(w, dt) {
  const a = w.player; if (!a || a.dead) return;
  if (!a.ivUp && !a.ivDiving && !(a.ivZ > 0)) return;
  if (a.state === 'hurt' || a.state === 'down' || a.state === 'dashing') { a.ivUp = 0; a.ivDiving = false; }
  let z = a.ivZ || 0;
  if (a.ivDiving) z = Math.max(0, z - IVCH.dive * dt / 1000);
  else if (a.ivUp) z = Math.min(IVCH.lift, z + IVCH.rise * dt / 1000);
  else z = Math.max(0, z - IVCH.rise * dt / 1000);
  if (a.ivDiving && z <= 0) {
    a.ivDiving = false;
    for (let k = 0; k < 6; k++) w.particles.push({ x: a.x + rand(-8, 8), y: a.y - 1, vx: rand(-34, 34), vy: rand(-20, -6), t: 0, life: 300, col: '#d8c8a8', size: 2.2, puff: true });
  }
  a.ivZ = z; a.z = z;
}
// a foe driven straight down into the ground: when it lands, the slam hits it and anything close beside it
function ivSlamDown(world, att, def, base, r) {
  def.vz = -380; def.hang = 0; def.bounced = true; def.ivAir = 0;
  def.ivSlam = { att, base, r: r || 26 };
  (world.ivSlams = world.ivSlams || []).push(def);
}
function ivSlamTick(world) {
  if (!world.ivSlams || !world.ivSlams.length) return;
  world.ivSlams = world.ivSlams.filter(o => {
    if (!o.ivSlam) return false;
    if (o.state === 'air' && !o.dead && o.z > 0.5) return true;
    const S = o.ivSlam; o.ivSlam = null;
    ivSlamHit(world, S.att, o.x, o.y, S.base, S.r);
    return false;
  });
}
// the slam's blow where it lands: it and the foes beside it (r), dust, a ring and SLAM!
function ivSlamHit(world, att, x, y, base, r) {
  {
    const o = { x, y };
    strike(world, att, o.x, o.y, r || 26, 0, { base, el: 'earth', spell: false, pop: 0, push: 40 });
    const f = vfxAt('xf_boom_gold', o.x, o.y - 4, 0.7, {}); if (f) world.fx.push(f);
    for (let k = 0; k < 8; k++) world.particles.push({ x: o.x + rand(-10, 10), y: o.y - 1, vx: rand(-40, 40), vy: rand(-26, -8), t: 0, life: 360, col: '#d8c8a8', size: 2.6, puff: true });
    world.rings.push({ x: o.x, y: o.y, r: r || 26, t: 0, col: '#e8d8b8' });
    world.shake = Math.max(world.shake || 0, 3);
    floatText(world, o.x, o.y - 40, 'SLAM!', '#ffd27a', 9);
  }
}
{
  const base = stepWorld;
  stepWorld = (w, dt, inputFor) => { const r = base(w, dt, inputFor); try { ivSlamTick(w); ivChainTick(w, dt); } catch (e) { console.warn('ivSlam', e); } return r; };
}
// COMBO CAST (LV 7): Q / E / R cast in a combo of 5 or more hit 20% harder
{
  const base = spellMult;
  spellMult = (a, sp, ...rest) => { const m = base(a, sp, ...rest); return a && ivChainLv(a) >= 7 && (a.combo || 0) >= 5 && !(sp && sp.hlv) ? m * 1.2 : m; };
}
// THE FINISHER (key 4): the foes round you are lifted, then slammed down; a longer combo hits harder
function ivLastLinkCast(world, a, sp, link, boost) {
  const L = sp.hlv || 1, { b, opts, fx } = ivKit(world, a, sp, link, boost, 'earth');
  const chainN = Math.min(40, a.combo > 0 && a.comboT > 0 ? a.combo : 0), mul = 1 + chainN * 0.025;
  a.castLen = 500;
  world.spellName = { str: (L >= 10 ? `${ivName('chain', 'spell')} · LV ${L}` : ivName('chain', 'spell')).toUpperCase(), col: IVC.chain.col, t: 2000, team: a.team, big: true };
  const foes = enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 80 + L * 2).sort((p, q) => dist(p, a) - dist(q, a)).slice(0, 8);
  fx('xf_hit_white', a.x, a.y - 14, 0.9, 0);
  foes.forEach((o, i) => {
    const d = 80 + i * 40;
    fx('xf_hit_white', o.x, o.y - 10, 0.7, d);
    strike(world, a, o.x, o.y, 18, d, opts({ base: b * 0.35, launch: 260, pop: 180, push: 10 }));
  });
  // the slam: every lifted foe is driven down (heavy ones that did not leave the ground take the blow where they stand)
  const slamBase = b * 0.9 * mul * (L >= 10 ? 1 + L * 0.08 : 1);
  world.timers.push({ t: 700, fn: () => {
    for (const o of foes) {
      if (o.dead) continue;
      if (o.state === 'air') ivSlamDown(world, a, o, slamBase);
      else strike(world, a, o.x, o.y, 22, 0, opts({ base: slamBase, pop: 0, push: 40 }));
    }
    if (chainN >= 10) floatText(world, a.x, a.y - 58, `${chainN}-HIT LINK`, IVC.chain.col, 9);
  } });
  if (!foes.length) fx('xf_boom_gold', a.x + (DV[a.dir] || [1, 0])[0] * 30, a.y, 0.7, 120);
  if (typeof SFX !== 'undefined' && SFX.swing) SFX.swing(true);
}

// ---------------------------------------------------------------- their Layer and Ki twists (levelcast.js lcCombo)
// (2026-12-03, with the rework: the two invasion cards had none)
//   Armoury  RESONANCE: the gates fire in your Layer's element and stay open 3 s longer   SOUL BURST: for 4 s the gates fire twice as fast
//   Chain    RESONANCE: the slam lands twice, the second in your Layer's element          SOUL BURST: for 8 s every string opens with the launcher
if (typeof LCOMBO === 'object') { LCOMBO.ki.armoury = 25; LCOMBO.ki.chain = 20; }
if (typeof lcCombo === 'function') {
  const base = lcCombo;
  lcCombo = (world, a, sp, mode) => {
    const th = typeof lcTheme === 'function' ? lcTheme(a, sp) : '';
    if (th !== 'armoury' && th !== 'chain') return base(world, a, sp, mode);
    if (mode === 'ki') { const cost = LCOMBO.ki[th] || 20; if ((a.chi || 0) < cost) { floatText(world, a.x, a.y - 58, `Soul Burst needs ${cost} Ki`, '#ffe9a8', 8); return; } a.chi -= cost; }
    const tag = mode === 'layer' ? 'RESONANCE' : 'SOUL BURST', col = mode === 'layer' ? LCAST.theme[th].col : '#ffe9a8';
    if (LCAST.cut0) { LCAST.cut0.tag = tag; LCAST.cut0.tagCol = col; } floatText(world, a.x, a.y - 58, tag, col, 10);
    if (th === 'armoury') {
      const G = world.fx.filter(f => f.ivGates && f.mine).pop(); if (!G) return;
      if (mode === 'layer') { G.el = a.layerEl || 'holy'; G.open += 3000; G.dur += 3000; if (typeof LV === 'object') LV.readyAt += 3000; }
      else G.fastUntil = G.t + 4000;
    } else if (mode === 'layer') {
      const el = a.layerEl || 'holy', b = sp.power * spellMult(a, sp);
      world.timers.push({ t: 1050, fn: () => { if (a.dead) return; for (const o of enemiesOf(world, a)) if (!o.dead && Math.hypot(o.x - a.x, o.y - a.y) < 90) { dealDamage(world, a, o, { base: b * 0.5, el, spell: true, pop: 0, push: 30 }); const f = vfxAt('xf_boom_gold', o.x, o.y - 4, 0.6, {}); if (f) world.fx.push(f); } } });
    } else a.ivKiUntil = performance.now() + 8000;
  };
}
// ---------------------------------------------------------------- how they come: by letter from the God of War
const IVC_MAIL = {
  armoury: { title: 'The God of War opens his vault', from: 'The God of War',
    text: `Ten times they crossed into your world, hunter, and ten times you stood your ground. A king keeps every weapon ever made; now some of them answer you. Take the ${ivName('armoury', 'card')}, a level card. It grows with every kill, for ever. There is only one.` },
  chain: { title: 'The God of War salutes an invader', from: 'The God of War',
    text: `Ten worlds you crossed into, hunter, and ten hunts you won. Your blows never stopped falling, so here is a card that never lets them: ${ivName('chain', 'card')}, a level card. It grows with every kill, for ever. There is only one.` },
};
function ivMailTick(game) {
  const pr = game.profile; if (!pr || typeof sendMail !== 'function' || typeof invPr !== 'function') return;
  const P = invPr(pr), keys = pr.mailKeys || {};
  if ((P.survived || 0) >= IVC.need && !keys[IVC.armoury.key] && !hsOwned(pr, 'armoury')) sendMail(game, { key: IVC.armoury.key, ...IVC_MAIL.armoury, gifts: { cards: [{ hl: 'armoury' }] } });
  if ((P.wins || 0) >= IVC.need && !keys[IVC.chain.key] && !hsOwned(pr, 'chain')) sendMail(game, { key: IVC.chain.key, ...IVC_MAIL.chain, gifts: { cards: [{ hl: 'chain' }] } });
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); try { ivMailTick(game); } catch (e) { console.warn('ivMail', e); } return r; }; }
// their paths on the level-card page (levelcards.js lvcPath reads the Soul Altar's list)
if (typeof soulAltarPaths === 'function') {
  const base = soulAltarPaths;
  soulAltarPaths = pr => {
    const out = base(pr), own = t => hsOwned(pr, t), P = typeof invPr === 'function' ? invPr(pr) : {}, mk = pr.mailKeys || {};
    for (const [th, n, word] of [['armoury', P.survived || 0, 'Survive'], ['chain', P.wins || 0, 'Win']]) {
      const o = own(th), mailed = !!mk[IVC[th].key], m = Math.min(n, IVC.need);
      out[th] = { open: true, how: th === 'armoury' ? `Survive ${IVC.need} invasions (the Pact of the Gods): the God of War writes to you`
        : `Win ${IVC.need} invasions as the invader (the Pact of the Gods): the God of War writes to you`,
        steps: [[n >= IVC.need || mailed || o, `${word} ${m} / ${IVC.need}`], [mailed || o, 'The letter arrives'], [o, 'Take it from the mailbox']],
        line: o ? 'yours' : mailed ? 'waiting in your mailbox' : `${m} / ${IVC.need}`, f: o ? 1 : mailed ? 0.9 : 0.8 * m / IVC.need };
    }
    return out;
  };
}

;
//# sourceMappingURL=zch_31.js.map
