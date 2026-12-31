'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_39.js'] = 1;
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
const ZASK = { cur: null, w: 340, h: 124, guard: 150, tapGuard: 350 };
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
  // (2026-12-23: a quick double tap on a row opened the panel and its second tap answered it: a tap this soon is let go)
  if (performance.now() - A.at < ZASK.tapGuard) mouse.click = false;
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
  zOpen(true);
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
// (M.news) and, while the update is still to come, lists them under her words with their tags, page by page
// (gdmPages). The letter is taller then (GDL_NEWS).
const GDL_NEWS = { x: VW / 2 - 170, y: 40, w: 340, h: 270 }, GDM_NEWS_TEXT = 'A newer version of the game is ready. Press UPDATE and it loads at once, your progress kept safe. Here is what it brings:';
function gdmNewsOn(M, info) {
  const N = info && info.news;
  if (N && Array.isArray(N.items) && N.items.length && (!N.build || N.build === info.build || N.build === info.apk_build))
    M.news = { items: N.items.slice(0, 40).map(it => ({ kind: String(it.kind || 'changed'), text: String(it.text || '').slice(0, 400) })), total: Math.max(N.items.length, N.total | 0) };
}
// EVERY LINE (2026-12-27, the user: "fix the missing"): the website sent only six lines and the letter listed four, "+ 3 more in WHAT'S
// NEW". Every line is sent now and the letter has pages, as many whole changes on each as fit: the arrows, Left / Right or a tap turn them.
const GDP = { h: 104, w: GDL_NEWS.w - 100, rows: 4, y: GDL_NEWS.y + 210 };
function gdmPages(M) {
  if (M.news.pages && M.news.pages.n === M.news.items.length) return M.news.pages.L;
  const L = []; let left = 0;
  for (const it of M.news.items) { const ls = mailWrap(it.text, 7.5, GDP.w, GDP.rows), h = ls.length * 10 + 5; if (!L.length || h > left) { L.push([]); left = GDP.h; } L[L.length - 1].push({ kind: it.kind, ls }); left -= h; }
  // (not saved with the letter)
  Object.defineProperty(M.news, 'pages', { value: { n: M.news.items.length, L }, enumerable: false, configurable: true, writable: true });
  return L;
}
const gdmArrow = d => ({ x: d < 0 ? GDL_NEWS.x + 20 : GDL_NEWS.x + GDL_NEWS.w - 54, y: GDP.y, w: 34, h: 20 });
function gdmTurn(L, M, d) { const n = gdmPages(M).length, q = clamp((L.gdPage || 0) + d, 0, n - 1); if (q !== (L.gdPage || 0)) { L.gdPage = q; letterNote(784, 0.02); } }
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
    if (X === GDL_NEWS && gdmPages(M0).length > 1) for (const d of [-1, 1]) if ((d < 0 ? k.l : k.r) || btnHit(gdmArrow(d))) { gdmTurn(L, M0, d); return; }
    if (done) { if (k.ok || btnHit(B.later) || btnHit(B.up)) close(); return; }
    if (k.ok || btnHit(B.up)) { gdmUpdateNow(game); close(); return; }
    if (btnHit(B.later)) close();
  };
  const baseDraw = drawLetter;
  drawLetter = (game, m, now) => {
    const L = m.open, M0 = L && L.list.length === 1 && L.list[0];
    if (!M0 || !M0.upd) return baseDraw(game, m, now);
    gdmDrawLetter(game, M0, now, L.gdPage || 0);
  };
}
function gdmDrawLetter(game, M, now, page = 0) {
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
  const PG = news ? gdmPages(M) : [];
  if (news) {   // the changes of this page, each with its tag
    y += 4;
    for (const it of PG[page] || []) {
      if (typeof drawNewsTag === 'function') drawNewsTag(it.kind, lx, y + 1);
      it.ls.forEach((ln, i) => text(ln, lx + 60, y + 1.5 + i * 10, '#fff6e4', 7.5, 'left')); y += it.ls.length * 10 + 5;
    }
    // (a letter from before the pages holds only its first lines)
    const more = page === PG.length - 1 ? M.news.total - M.news.items.length : 0;
    if (more > 0) { text(`+ ${more} more in WHAT’S NEW (N on the hub)`, lx + 60, y + 1, '#ffd27a', 7.5, 'left'); y += 13; }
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
  if (PG.length > 1) {
    for (const d of [-1, 1]) if (d < 0 ? page > 0 : page < PG.length - 1) btn(gdmArrow(d), d < 0 ? '◀' : '▶', true);
    text(`Page ${page + 1} of ${PG.length}`, X.x + 60, GDP.y + 10.4, '#ffd27a', 7.5, 'left');
  }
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
  else if (!M.news || (info.news && Array.isArray(info.news.items) && M.news.items.length < info.news.items.length)) gdmNewsOn(M, info);   // (an earlier letter with only its first lines)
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
function newsItemLines(it, w) { return mailWrap(String(it.text || ''), 7.5, w - 58, 5); }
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
      const R = rows[i], LS = 10 + bigG() * 1.4, h = R.lines.length * LS + 6; if (y + h > IR.y + IR.h - 4) break;
      drawNewsTag(R.it.kind, IR.x, y + 5);
      R.lines.forEach((ln, j) => text(ln, IR.x + 58, y + 5.5 + j * LS, '#fff6e4', 7.5, 'left'));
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
  textIn(B.ok.x - B.guide.x - B.guide.w - 12, 'Newest first · the same list as on the website', VW / 2, B.ok.y + 9.4, '#f0e6d0', 7);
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
  hubTag('NEWS (N)', S.x, S.y + S.r + 8.8, n > 0 ? '#ffe9a8' : '#ffffff', 58);   // (mail.js)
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
  [1, 'Falling pieces', 'six pieces, shared by the foes near', 0.8, 6],
  [3, 'Corner piece', L => `a moment untouchable, and ${3 + Math.floor(L / 2)}% of your HP back`, null, 0],
  [5, 'Edge pieces', 'eight more, shared by the foes near', 0.3, 8],
  [7, 'The missing piece', 'a great piece on the strongest foe', 1.2, 1],
  [10, 'The whole picture', L => 'on the strongest foe, grows every level', L => 1 + L * 0.08, 1],
];
{ const base = cardSpell; cardSpell = c => { const s = base(c); if (s && c && c.sp === PZC.sp) { s.name = 'Piece by Piece'; s.el = PZC.el; } return s; }; }
// (2026-12-19, tester: "soul engraving: nothing happens") its own list no longer drops an engraving (soulengrave.js, eng: true)
{ const base = cardPassives; cardPassives = c => c && c.sp === PZC.sp ? [['crit', 'Perfect Fit'], ['mana', 'Patient Hands'], ['regen', 'Quiet Evening'], ['last', 'The Last Piece']]
  .map(([id, trait]) => ({ id, tier: c.tier, mul: PZC.mul, trait })).concat(base(c).filter(p => p.eng)) : base(c); }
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
  // (a hit lands where its foe is by then, spare pieces go round again: stardebuffs.js, 2026-12-27)
  const big = foes.length ? foes.reduce((p, q) => (q.maxHp || 0) > (p.maxHp || 0) ? q : p) : null, off = i => [Math.cos(i * 2.4) * 9, Math.sin(i * 2.4) * 5];
  lcSpread(foes, 6, (o, i) => { const d = 80 + i * 90, [ox, oy] = i < foes.length ? [0, 0] : off(i); piece(o.x + ox, o.y + oy, d); lcHitFoe(world, a, o, d + 360, 22, opts({ base: b * 0.8 })); });
  if (!foes.length) for (let i = 0; i < 3; i++) piece(a.x + (i - 1) * 26, a.y + 10, 80 + i * 90, 16);
  // corner piece: a moment untouchable, and a little HP back
  if (L >= 3) world.timers.push({ t: 380, fn: () => { if (a.dead) return; a.invuln = Math.max(a.invuln || 0, 700); heal(world, a, Math.round(a.maxHp * (3 + Math.floor(L / 2)) / 100)); say(a.x, a.y - 56, 0, 'corner piece', col); } });
  // edge pieces: a ring of eight lands round you
  if (L >= 5) for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2, x = a.x + Math.cos(an) * 70, y = a.y + Math.sin(an) * 42; piece(x, y, 600 + i * 50, 16); }
  if (L >= 5) lcSpread(foes, 8, (o, i) => lcHitFoe(world, a, o, 960 + i * 50, 26, opts({ base: b * 0.3, pop: 110 })));
  // the missing piece: a great one on the strongest foe
  if (L >= 7 && big) { const d = 950; piece(big.x, big.y, d, 38); lcHitFoe(world, a, big, d + 360, 50, opts({ base: b * 1.2, pop: 200 }), q => { say(q.x, q.y - 60, 0, 'the missing piece!', '#ffffff'); world.rings.push({ x: q.x, y: q.y, r: 40, t: 0, col }); }); }
  // the whole picture: pieces all round the strongest foe, and one hit that grows every level
  if (L >= 10) { const d = 1300, c = big || a; for (let i = 0; i < 12; i++) { const an = i / 12 * Math.PI * 2, rr = 40 + (i % 3) * 26; piece(c.x + Math.cos(an) * rr, c.y + Math.sin(an) * rr * 0.6, d + i * 30, 18); }
    const land = q => { world.rings.push({ x: q.x, y: q.y, r: 110, t: 0, col }, { x: q.x, y: q.y, r: 70, t: -80, col: '#ffffff' }); say(q.x, q.y - 80, 0, 'the whole picture!', '#ffffff'); };
    if (big) lcHitFoe(world, a, big, d + 700, 110, opts({ base: b * (1 + L * 0.08), pop: 220 }), land); else world.timers.push({ t: d + 700, fn: () => land(a) }); }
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
    run: Rf ? (Rf.raid ? 'raid:' + Rf.raid + (Rf.weekly ? ':' + Rf.weekly : '') + (Rf.echo ? ':echo' : '') : Rf.tower ? 'tower:' + Rf.floor : Rf.evil ? 'court' : 'rift') : w && w.cave ? 'hole:' + w.name : '-',
    lv: pr ? pr.lv : 0, build: window.ZCH_BUILD || 'dev', touch: typeof TOUCH !== 'undefined' && !!TOUCH.on };
  console.error('RIFT GUARD:', rec);
  try { const L = JSON.parse(localStorage.getItem(RGUARD.key) || '[]'); L.unshift(rec); localStorage.setItem(RGUARD.key, JSON.stringify(L.slice(0, RGUARD.keep))); } catch (e2) {}
}
// out of the run: the run's own way out first; if even that fails, straight back to the world outside, at your door
function rguardOut() {
  const game = window.GAME; RGUARD.bad = 0;
  try { if (game.world && game.world.cave) exitCave(game); else exitRift(game); }
  catch (e) {
    rguardNote('exit', e);
    try { const out = game.outside, p = game.world.player; if (out && p) { if (!out.actors.includes(p)) out.actors.push(p); out.player = p; p.dead = false; p.state = 'free'; p.hp = Math.max(1, p.hp || 1); game.world = out; game.outside = null; sendHome(out, p); } } catch (e2) {}
  }
  try { game.menu = null; game.toast('Something went wrong in there, so you are back outside. Nothing you earned was lost.', '#ffe9a8'); game.toast('SETTINGS ▸ DISPLAY ▸ SEND LAG REPORT sends what went wrong, so it can be fixed', '#c9c1a8'); } catch (e) {}
}
// BLACK HOLES (2026-12-24, the user: "game freezes when entering black hole"). It could not be made to happen here (20 entries, with Ki in
// every state), so: the hole's sky and floor, a long stall the first time, are painted ahead in idle moments (one at a time), and if
// stepping in throws an error you are set back beside the hole, the hero cleared of whatever they were doing, instead of a frozen game.
function rguardVoid() {
  if (rguardVoid.on || typeof renderVoidSky !== 'function' || (VOID_BG && VOID_FLOOR)) return; rguardVoid.on = true;
  const idle = f => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 600));
  idle(() => { try { VOID_BG = VOID_BG || renderVoidSky(); } catch (e) {} idle(() => { try { VOID_FLOOR = VOID_FLOOR || renderVoidFloor(); } catch (e) {} rguardVoid.on = false; }); });
}
{
  const ec = enterCave;
  enterCave = function (game, c) {
    const out = game.world, p = out && out.player, at = p && { x: p.x, y: p.y };
    if (p) {   // (a Ki Bomb or Spirit Cannon being charged belongs to the world outside: it is let go before the step)
      if (p.cannonCharge) { if (p.cannonCharge.fx) p.cannonCharge.fx.dur = 0; p.cannonCharge = null; }
      p.kiCharge = 0; p.castLen = 0; p.stun = 0; p.z = 0; p.vz = 0; p.dash = null;
    }
    try { return ec.apply(this, arguments); }
    catch (e) {
      rguardNote('enter', e); if (!p) return;
      const inside = game.world !== out && game.world ? game.world.actors : [];
      for (const a of [p, ...inside.filter(q => q.ally && q.owner === p)]) if (!out.actors.includes(a)) out.actors.push(a);
      Object.assign(p, { x: at.x, y: at.y + 24, vx: 0, vy: 0, state: 'free' }); out.player = p; game.world = out; game.outside = null; game.menu = null;
      game.toast('The black hole closed before you could step in. Nothing was lost.', '#ffe9a8');
    }
  };
  const uc = updateCaves;
  updateCaves = function (game, w) { if (!rguardVoid.did && w && w.overworld) { rguardVoid.did = true; setTimeout(rguardVoid, 12000); } return uc.apply(this, arguments); };
}
const rguardIn = () => !!(window.GAME && GAME.scene === 'world' && GAME.world && (GAME.world.rift || GAME.world.cave));   // (2026-12-24: a black hole too)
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
    // (2026-12-19, tester: "soul engraving: nothing happens") its own list no longer drops an engraving (soulengrave.js, eng: true)
    return set ? set.map(([id, trait]) => ({ id, tier: c.tier, mul: 1.2, trait })).concat(base(c).filter(p => p.eng)) : base(c);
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
    if (!L || !def || (def.kind === 'player' && !rankedOn(world) && !att.omg)) return base(world, att, def, opts);   // (2026-12-27: in the Ranked Arena it works on the other fighter too, both ways)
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
// ==== js/regression.js ====
'use strict';
// REGRESSION (2026-12-13, the user's design; every answer and the mock-ups in notes regression/ and _mockups/regression).
//   LEVEL 101   the cap is 101 (defs.js MAX_LV). The first time you reach it, a giant white hand comes down out of a ring of
//               light (the user's own drawing, restyled to the game's pixels: tools/make_regression_art.py, assets/hand_sheet)
//               and touches your forehead; a great light; when it clears a gate stands behind you: the game's carved double
//               door (object 260, as the invasions' gate) in the gate of light's white and gold, its doorway full of light,
//               the goddess above it and angels coming down round it (the user: "use old door but same color scheme").
//   THE CHOICE  walk through: you wake outside your house in Hearthvale at level 1, keeping EVERYTHING (gear, cards, gold, pets,
//               farm, quests, places, Ascension points) and the stats of your 100 levels (defs.js statLv), and the DEVOUR level
//               card is yours. Not yet: the gate waits beside your house until you walk into it.
//   REGRESSED   foes have twice the HP and hit twice as hard; levels up to 101 need twice the EXP.
//   HIGHER      (2026-12-27) at 101, 150 and 200 the goddess asks: Regression, or the limit 50 levels up (150, 200, 250) with 42 new stars in
//               the constellation. At 250 only Regression is left. Regression can be done again and again: every time all the levels' stats
//               are kept (regress.keep adds up) and foes grow one step (x2, x3, x4). A raised limit stays (regress.cap).
//   SECOND 101  the King (OmegaKingX, whose card already holds King's Legion) comes down and gives you his card: COURT OF THE
//               DEVOURED. Then the level stays 101 and EXP goes to Ascension as before.
//   DEVOUR      (the user's 16-frame hand, assets/devour_hand; the dragon was scrapped the same day) key 4, every 30 s after it
//               ends: a dark hand rises out of the ground in front of you, the Dimensional Caves' black hole swells over its
//               palm for 10 s pulling the foes round it in (each one swallowed drops its card, 100%), then the hand clenches on
//               it. A boss is only crushed, and swallowed too if the crush leaves it under 5% health.
//   COURT       key 4, every 60 s: the King's crown over you, and a golden court of random monsters rises to fight beside you for 20 s.
//               (2026-12-27, the user: "should summon 10 as base level and goes up to 20, the enemies that is summoned are always gold and is
//               random they are x3 the stats of there counter parts"): 10 at Lv 1, one more a level, 20 from Lv 11. Until then: the six strongest it ate.
// Both cards are level cards (hollowsoul.js): one each, no rank, they level for ever from kills and work from the level slot.
// Their frames (tools/make_regression_frames.py) recolour approved ones: the Chain's steel window (Devour, the hand and its black
// hole shown in it) and the Armoury's throne (Court, its red turned royal violet).
const REGR = {
  keep: MAX_LV - 1, foeK: 2, expK: 2, exec: 0.05,
  names: { devour: { card: 'Devour', short: 'Devour', spell: 'Devour' },
    court: { card: 'Court of the Devoured', short: 'Court', spell: 'Court of the Devoured' } },
  devour: { sp: 'rgdevour', art: '024', col: '#e8b850', el: 'dark', cd: 30000, mp: 30 },
  court: { sp: 'rgcourt', art: 'omega', col: '#ffd76a', el: 'holy', cd: 60000, mp: 40, n: 10, most: 20, k: 3, ms: 20000, floor: 5 },
  // the gate of light's colours (the mock-up the user picked), darkest to brightest
  ramp: ['#8a5c1e', '#c08a30', '#e8b850', '#ffd76a', '#fff0b8', '#fffbe8', '#ffffff'],
  light: ['#fff0b8', '#fffbe8', '#ffffff'],
};
const rgName = (th, k) => REGR.names[th][k];
const rgOf = pr => (pr.regress = pr.regress || { n: 0 });
const rgOn = pr => !!(pr && pr.regress && pr.regress.n);
// twice the EXP for every level while regressed (not for Ascension past the cap)
function regExpMul() { const pr = window.GAME && GAME.profile; return pr && rgOn(pr) && (pr.lv || 1) < MAX_LV ? REGR.expK : 1; }
// foes at double strength: only in the world your own regressed hero plays (not duels, not as an online guest)
// (2026-12-27: Regression again and again: foes x2 after the first, x3 after the second, x4 after the third...)
const rgFoeK = pr => 1 + Math.max(0, (pr && pr.regress && pr.regress.n) || 0);
function rgFoesOn(w) { const G = window.GAME; return !!(G && G.profile && rgOn(G.profile) && w && w === G.world && G.scene === 'world' && !(G.net && G.net.role === 'guest')); }

// ---------------------------------------------------------------- the two species (their cards' spells)
SPECIES[REGR.devour.sp] = { name: rgName('devour', 'card'), raid: true, hp: 400, dmg: 30, spd: 30, sig: 'brutal', trait: 'Bottomless',
  spell: { n: rgName('devour', 'spell'), a: 'nova', el: 'dark', fx: FX.HOLY, icon: 31, sx: 'rgdevour', mp: REGR.devour.mp, cd: REGR.devour.cd, always: true,
    d: 'A hand rises out of the ground and a black hole swells over its palm for 10 s, swallowing the foes round it; each one drops its card',
    short: 'Devour: a black hole in a giant hand swallows the foes round it; each drops its card.' } };
SPECIES[REGR.court.sp] = { name: rgName('court', 'card'), raid: true, hp: 400, dmg: 30, spd: 30, sig: 'crit', trait: 'Royal Decree',
  spell: { n: rgName('court', 'spell'), a: 'nova', el: 'holy', fx: FX.HOLY, icon: 31, sx: 'rgcourt', mp: REGR.court.mp, cd: REGR.court.cd, always: true,
    d: 'The King\'s crown over you: 10 to 20 random golden monsters rise and fight beside you, each three times as strong as the wild ones',
    short: 'Court of the Devoured: a golden army rises to fight for you.' } };
setTimeout(function rgWait() {
  let ok = true;
  for (const k of ['devour', 'court']) { const S = REGR[k]; if (!D.monsters[S.sp]) { if (D.monsters[S.art]) D.monsters[S.sp] = D.monsters[S.art]; else ok = false; } }
  if (!ok) setTimeout(rgWait, 400);
}, 0);
for (const th of ['devour', 'court']) { HS_NAMES[th] = rgName(th, 'card'); HS_SHORT[th] = rgName(th, 'short'); HS_SPECIES[th] = REGR[th].sp; }
HS_INK.devour = { top: '#ffe9a8', mid: '#e8b850', line: '#1a0624' };
HS_INK.court = { top: '#fff6d0', mid: '#f0b838', line: '#22063a' };
HS_PANEL.devour = { edge: ['#0a0210', '#e8d8ff', '#a890c8', '#e8b850', '#160622'], fill: '#120a1c' };
HS_PANEL.court = { edge: ['#0a0100', '#f5dc7a', '#e6c64a', '#7a3aa8', '#160522'], fill: '#140c26' };
HS_FOOT.devour = L => 'every foe before it, swallowed';
const rgCourtN = L => Math.min(REGR.court.most, REGR.court.n + Math.max(0, (L || 1) - 1));
HS_FOOT.court = L => `${rgCourtN(L)} golden monsters, x${REGR.court.k} strong`;

// ---------------------------------------------------------------- the frames: the Chain's and the Armoury's, recoloured
// (same art, same measured boxes: only the pictures differ)
{
  const copy = (F, from, to) => JSON.parse(JSON.stringify(F).split(from).join(to));
  HS_FRAMES.devour = copy(HS_FRAMES.chain, '_chain_', '_devour_');
  // (2026-12-13: Court had the Armoury's throne and looked just like that card; the user: use the hand, the one that comes down.
  // It takes the Chain's window frame too, in royal violet and gold, the white hand of the gate in its window: rgCourtScene)
  HS_FRAMES.court = copy(HS_FRAMES.chain, '_chain_', '_court_');
  HS_FRAMES.devour.big.ink = '#fff0d0'; HS_FRAMES.devour.big.soft = '#e8d0a8';
  for (const [a, b] of [['chain', 'devour'], ['chain', 'court']]) for (const z of ['card', 'mini']) {
    const A = `assets/${z}_frame_${a}_pixel.png`, B = `assets/${z}_frame_${b}_pixel.png`;
    if (HS_HOLE[A]) HS_HOLE[B] = HS_HOLE[A].slice();
    if (HS_BAR[A]) HS_BAR[B] = HS_BAR[A].slice();
  }
}
// DEVOUR'S HAND (the user's own 16 frames, tools/make_devour_hand.py: 70 x 140 cells in one row, the wrist at the bottom middle)
// 0-2 the ground cracks, 3-5 the hand rises, 6 the open palm, 11 the palm lit gold, 12 the fingers closing on the orb, 13 the
// crush, 14 the fist, 15 the fist sinking. The black hole over the palm is the game's own: the Dimensional Caves' (caves.js).
const RGV_SHEET = { src: 'assets/devour_hand.png', w: 70, h: 140, ax: 35, ay: 132 };
function rgDvHandFrame(i, x, y, s = 1, alpha = 1) {
  const im = img(RGV_SHEET.src); if (!im || !im.complete || !im.naturalWidth) return;
  const S = RGV_SHEET; ctx.save(); ctx.imageSmoothingEnabled = false; if (alpha < 1) ctx.globalAlpha *= alpha;
  ctx.drawImage(im, i * S.w, 0, S.w, S.h, Math.round(x - S.ax * s), Math.round(y - S.ay * s), Math.round(S.w * s), Math.round(S.h * s));
  ctx.restore();
}
// the cave's black hole, r its size (30 is a cave hole of the lowest rank), rank 0-9 (its ring turns red-gold from rank 6)
function rgHole(cx, cy, r, rank, coreK, now) {
  if (r < 0.6) return;
  drawGalaxy(cx, cy, r, now, 1, false, coreK);
  drawPhotonRing(cx, cy, r, rank, now, r * 0.13 * coreK);
}
// THE CAST'S TIMELINE (ms from the cast; the mock-up the user approved, 2026-12-13: "BUILD IT")
const RGV = {
  rise: 900,                  // the crack (0-300, 100 ms a frame) and the hand coming up (300-900, 200 ms a frame)
  hold: 10000,                // the black hole swells over the palm for 10 s, pulling foes in
  sink: 420,                  // its last 0.42 s: yanked down into the palm, shrinking to the fist's orb
  shut: [[12, 110], [13, 120], [14, 290]],   // then the fingers snap shut, the crush, the fist
  gone: 900, fade: 400,       // the fist sinking, then fading
  ahead: 50,                  // the hand stands this far in front of you
  top: 96, palm: 48,          // the hole's middle over the wrist: over the fingertips, then in the palm
  r0: 3, r1: 31.5, rPalm: 7.2,     // its size: a spark, full, the orb in the fist
  pull0: 70, pull1: 190,      // how far it pulls (from the hand's foot), as it grows
};
RGV.end = RGV.rise + RGV.hold;
RGV.total = RGV.end + RGV.shut.reduce((n, [, ms]) => n + ms, 0) + RGV.gone + RGV.fade;
const rgEaseOut = u => 1 - Math.pow(1 - u, 1.6);
// where the cast stands at t: which frame, and the hole (null when there is none)
function rgDvAt(t) {
  const R = RGV; let fr = 15, hole = null, alpha = 1;
  if (t < 300) fr = Math.floor(t / 100);
  else if (t < R.rise) fr = 3 + Math.floor((t - 300) / 200);
  else if (t < R.end - R.sink) fr = 6;
  else if (t < R.end) fr = 11;
  else { let u = R.end; fr = 15; for (const [f, ms] of R.shut) { if (t < u + ms) { fr = f; break; } u += ms; }
    if (fr === 15 && t > u + R.gone) alpha = Math.max(0, 1 - (t - u - R.gone) / R.fade); }
  if (t >= R.rise && t < R.end + 70) {
    const g = rgEaseOut(Math.min(1, (t - R.rise) / (R.hold - R.sink)));
    let r = R.r0 + (R.r1 - R.r0) * g, dy = R.top, dx = 1, a = 1;
    if (t >= R.end - R.sink) { const k = Math.pow(Math.min(1, (t - (R.end - R.sink)) / R.sink), 3); r = R.r1 + (R.rPalm - R.r1) * k; dy = R.top + (R.palm - R.top) * k; dx = 1 - k; }
    if (t >= R.end) a = Math.max(0, 1 - (t - R.end) / 70);
    hole = { r, dx, dy, a, g, rank: Math.round(g * 9), coreK: 1 + g * ((typeof HOLE_GROW === 'object' ? HOLE_GROW.max : 1.6) - 1) };
  }
  return { fr, hole, alpha };
}
// THE DEVOUR CARD'S WINDOW: the hand rising out of its crack, the black hole swelling over its palm, the fist closing on it, in
// a loop (X, Y: the window's corner on screen; a: screen px per art px; W x H: the window in art px)
const RGD_CARD = { loop: 5200, bg: {} };
// (the hand's sheet is asked for a little after start-up, so the card's window is never empty the first time it is opened)
setTimeout(() => { try { img(RGV_SHEET.src); } catch (e) { } }, 4000);
function rgDevourScene(X, Y, a, W, H, now, still) {
  const P = (x, y, w, h, col) => { const x0 = Math.round(X + x * a), y0 = Math.round(Y + y * a);
    ctx.fillStyle = col; ctx.fillRect(x0, y0, Math.max(1, Math.round(X + (x + w) * a) - x0), Math.max(1, Math.round(Y + (y + h) * a) - y0)); };
  // the dark: four violet bands, dotted into one another, a violet glow where the black hole hangs
  // (made once per window size at one art pixel a pixel, then drawn scaled)
  const key = W + 'x' + H; let bg = RGD_CARD.bg[key];
  if (!bg) {
    bg = RGD_CARD.bg[key] = document.createElement('canvas'); bg.width = W; bg.height = H; const g = bg.getContext('2d');
    const band = ['#0c0412', '#160820', '#200c2e', '#2c1240'], halo = ['#3a1a52', '#552a72', '#7a44a0'];
    const hx = W / 2 + 2, hy = H * 0.36, hr = Math.min(W, H) * 0.62;
    for (let y = 0; y < H; y++) { const f = y / H * 4, b = Math.floor(f), k = f - b;
      for (let x = 0; x < W; x++) {
        const d = Math.hypot((x - hx) / 1.25, y - hy) / hr, t = BY4[y & 3][x & 3] / 16; let col = null;
        if (d < 1) { const lv = (1 - d) * 3 + t * 0.9 - 0.45; if (lv >= 0) col = halo[Math.min(2, Math.floor(lv))]; }
        g.fillStyle = col || band[Math.min(3, b + (BY4[y & 3][x & 3] < k * 16 ? 1 : 0))]; g.fillRect(x, y, 1, 1); } }
  }
  { const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(bg, Math.round(X), Math.round(Y), Math.round(W * a), Math.round(H * a)); ctx.imageSmoothingEnabled = sm; }
  // embers rising
  for (let i = 0; i < 9; i++) { const ex = (i * 37 + 11) % W, ey = H - ((now / 30 + i * 53) % (H + 10)); if (ey > 0 && ey < H) P(ex, ey, 1, 1, i % 3 ? '#e8b850' : '#fff0b8'); }
  // the cast squeezed into the loop: the swell takes 3.4 s here, not 10
  const u = now % RGD_CARD.loop, sq = RGV.rise + 3400; let t = u < RGV.rise ? u : u < sq ? RGV.rise + (u - RGV.rise) / 3400 * RGV.hold : RGV.end + (u - sq);
  // (the small card is kept as a still picture, hsMiniImg: it always shows the open palm under a grown black hole)
  if (still) t = RGV.rise + 6000;
  if (t > RGV.total) return;
  // a tall window shows the whole hand; a short wide one (the small card) comes in close on its fingers and the black hole
  // (the cell's rows 20-108), the wrist below the window's foot
  const tall = H >= W * 0.8, s = tall ? H / RGV_SHEET.h * 0.98 : H / 88, wx = X + W / 2 * a, wy = tall ? Y + (H - 1) * a : Y + (H + 24 * s) * a, S = rgDvAt(t);
  rgDvHandFrame(S.fr, wx, wy, s * a, S.alpha);
  if (S.hole && S.hole.a > 0) { ctx.save(); ctx.globalAlpha *= S.hole.a; rgHole(wx + S.hole.dx * s * a, wy - S.hole.dy * s * a, S.hole.r * s * a, S.hole.rank, S.hole.coreK, now); ctx.restore(); }
}
// THE COURT CARD'S WINDOW: the white hand of the gate (assets/hand_sheet.png, the one that comes down at level 101) in a loop:
// its ring of light, the hand coming down through it, the touch and its light, the hand drawing back, a star left behind
const RGC_CARD = { seq: [[0, 260], [1, 300], [2, 300], [3, 420], [4, 520], [5, 520], [6, 340], [7, 380], [-1, 260]], bg: {} };
RGC_CARD.loop = RGC_CARD.seq.reduce((n, [, ms]) => n + ms, 0);
setTimeout(() => { try { img(RGH_SHEET.src); } catch (e) { } }, 4200);
function rgCourtScene(X, Y, a, W, H, now, still) {
  // a royal night: violet bands, dotted into one another, warm gold light where the hand comes down
  const key = W + 'x' + H; let bg = RGC_CARD.bg[key];
  if (!bg) {
    bg = RGC_CARD.bg[key] = document.createElement('canvas'); bg.width = W; bg.height = H; const g = bg.getContext('2d');
    const band = ['#0e0620', '#170a30', '#22103e', '#2e1650'], halo = ['#4a2a62', '#7a5070', '#b88a5a'];
    const hx = W / 2, hy = H * 0.42, hr = Math.min(W, H) * 0.7;
    for (let y = 0; y < H; y++) { const f = y / H * 4, b = Math.floor(f), k = f - b;
      for (let x = 0; x < W; x++) {
        const d = Math.hypot((x - hx) / 1.3, y - hy) / hr, t = BY4[y & 3][x & 3] / 16; let col = null;
        if (d < 1) { const lv = (1 - d) * 3 + t * 0.9 - 0.6; if (lv >= 0) col = halo[Math.min(2, Math.floor(lv))]; }
        g.fillStyle = col || band[Math.min(3, b + (BY4[y & 3][x & 3] < k * 16 ? 1 : 0))]; g.fillRect(x, y, 1, 1); } }
  }
  { const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(bg, Math.round(X), Math.round(Y), Math.round(W * a), Math.round(H * a)); ctx.imageSmoothingEnabled = sm; }
  // gold motes drifting down
  for (let i = 0; i < 8; i++) { const ex = (i * 41 + 7) % W, ey = (now / 40 + i * 47) % (H + 10) - 5; if (ey > 0 && ey < H) { ctx.fillStyle = i % 3 ? '#ffd76a' : '#fff0b8'; ctx.fillRect(Math.round(X + ex * a), Math.round(Y + ey * a), Math.max(1, Math.round(a)), Math.max(1, Math.round(a))); } }
  // which frame (the small card, a still picture, always shows the hand reaching down)
  let fr = 3;
  if (!still) { let u = now % RGC_CARD.loop; for (const [f, ms] of RGC_CARD.seq) { if (u < ms) { fr = f; break; } u -= ms; } }
  if (fr < 0) return;
  const im = img(RGH_SHEET.src); if (!im || !im.complete || !im.naturalWidth) return;
  const S = RGH_SHEET, s = H / S.h * 1.12 * a, cx = X + W / 2 * a, ty = Y + H * 0.86 * a;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(im, (fr % S.cols) * S.w, Math.floor(fr / S.cols) * S.h, S.w, S.h, Math.round(cx - S.ax * s), Math.round(ty - S.ay * s), Math.round(S.w * s), Math.round(S.h * s));
  ctx.restore();
}
{
  const base = hsPortrait;
  hsPortrait = (F, P, cx, cy, rx, ry, k, now, c) => {
    const th = hsTheme(c);
    if (th === 'devour' && F.win) {
      const s = k / F.grid, x = cx - F.port[0] * s, y = cy - F.port[1] * s, [w0, h0, w1, h1] = F.win;
      const X = x + w0 * k, Y = y + h0 * k;
      ctx.save(); ctx.beginPath(); ctx.rect(X, Y, (w1 - w0) * k, (h1 - h0) * k); ctx.clip();
      try { rgDevourScene(X, Y, k, w1 - w0, h1 - h0, now || performance.now(), /mini_frame/.test(F.src || '')); } catch (e) { console.warn('rgDevourScene', e); }
      ctx.restore(); return;
    }
    if (th === 'court' && F.win) {
      const s = k / F.grid, x = cx - F.port[0] * s, y = cy - F.port[1] * s, [w0, h0, w1, h1] = F.win;
      const X = x + w0 * k, Y = y + h0 * k;
      ctx.save(); ctx.beginPath(); ctx.rect(X, Y, (w1 - w0) * k, (h1 - h0) * k); ctx.clip();
      try { rgCourtScene(X, Y, k, w1 - w0, h1 - h0, now || performance.now(), /mini_frame/.test(F.src || '')); } catch (e) { console.warn('rgCourtScene', e); }
      ctx.restore(); return;
    }
    if (th === 'devour' || th === 'court') return;
    return base(F, P, cx, cy, rx, ry, k, now, c);
  };
}

// ---------------------------------------------------------------- what each level wakes (lvbalance.js moves them to levels 1-5)
HS_LADDERS.devour = [[1, 'Devour'], [3, 'Tremor'], [5, 'Wider pull'], [7, 'Iron grip'], [10, 'Feast']];
HS_POWER_SETS.devour = [
  [1, 'Devour', 'key 4: a black hole in a giant hand pulls in the foes round it for 10 s, each one drops its card; a boss the clench leaves under 5% health is swallowed too', 1, 1],
  [3, 'Tremor', 'the hand rising stuns the foes beside you', null, 0],
  [5, 'Wider pull', 'it pulls from a third further', null, 0],
  [7, 'Iron grip', 'its clench crushes a boss 50% harder', null, 0],
  [10, 'Feast', 'every foe it swallows heals you 3% of your HP', null, 0],
];
HS_LADDERS.court = [[1, 'The Court rises'], [3, 'Royal guard'], [5, 'Crowned blades'], [7, 'Loyal unto death'], [10, "The King's own"]];
HS_POWER_SETS.court = [
  [1, 'The Court rises', L => `key 4: ${rgCourtN(L)} random golden monsters fight for you, with x${REGR.court.k} the stats of the wild ones (one more each level, up to ${REGR.court.most})`, 1, 1],
  [3, 'Royal guard', 'the spirits take 30% less damage', null, 0],
  [5, 'Crowned blades', 'the spirits hit 30% harder', null, 0],
  [7, 'Loyal unto death', 'a spirit that falls bursts in golden light', null, 0],
  [10, "The King's own", L => `the spirits stay ${Math.round(rgCourtMs(L) / 1000)} s`, null, 0],
];
const rgCourtMs = L => (L >= 10 ? 25000 : REGR.court.ms);
{
  const base = cardSpell;
  cardSpell = c => {
    const s = base(c); if (!s || !c || !c.hl) return s;
    if (c.sp === REGR.devour.sp) { s.name = rgName('devour', 'spell'); s.el = 'dark'; s.cd = REGR.devour.cd; }
    if (c.sp === REGR.court.sp) { s.name = rgName('court', 'spell'); s.el = 'holy'; s.cd = REGR.court.cd; }
    return s;
  };
}
{
  const base = cardPassives;
  cardPassives = c => {
    const set = c && c.sp === REGR.devour.sp ? [['crit', 'Bottomless'], ['burst', 'Event Horizon'], ['regen', 'Feast'], ['thorns', 'Iron Grip']]
      : c && c.sp === REGR.court.sp ? [['crit', 'Royal Decree'], ['barrier', 'Crown'], ['mana', 'Tribute'], ['regen', 'Court Rites']] : null;
    // (2026-12-19, tester: "soul engraving: nothing happens") its own list no longer drops an engraving (soulengrave.js, eng: true)
    return set ? set.map(([id, trait]) => ({ id, tier: c.tier, mul: 1.2, trait })).concat(base(c).filter(p => p.eng)) : base(c);
  };
}
if (typeof LCAST === 'object') {
  LCAST.theme.devour = { col: '#e8b850', light: '#f0d8ff', notes: [196, 247, 294] };
  LCAST.theme.court = { col: '#ffd76a', light: '#fff4c8', notes: [523, 659, 784] };
  setTimeout(function rgFx() {
    const S = window.SPELL_FX; if (!S || !S.lv_holy_aura) { setTimeout(rgFx, 500); return; }
    for (const part of ['aura', 'ring']) { if (!S[`lv_devour_${part}`] && S[`lv_dark_${part}`]) S[`lv_devour_${part}`] = S[`lv_dark_${part}`]; if (!S[`lv_court_${part}`] && S[`lv_holy_${part}`]) S[`lv_court_${part}`] = S[`lv_holy_${part}`]; }
  }, 0);
}
if (typeof LCOMBO === 'object') { LCOMBO.ki.devour = 25; LCOMBO.ki.court = 25; }
// lvbalance.js loads after this file: its damage goal and the always-on bonuses, once it is there
setTimeout(function rgLvb() {
  if (typeof LVB !== 'object') { setTimeout(rgLvb, 300); return; }
  LVB.dps.devour = 2.0; LVB.dps.court = 2.0;
  LVB.bonus.devour = ['Hunger', 'always on: a foe your blows leave under 5% health dies at once'];
  LVB.bonus.court = ["King's dignity", 'always on: +8% max HP and +8% attack'];
}, 0);
// the level card in your level slot, and its level (only for the hero this screen plays)
function rgSlotLv(a, th) {
  const G = window.GAME; if (!G || !G.world || a !== G.world.player || typeof lvCard !== 'function') return 0;
  const c = lvCard(G.profile); return c && hsTheme(c) === th ? (typeof lvEff === 'function' ? lvEff(c.hl.lv || 1) : c.hl.lv || 1) : 0;
}

// ---------------------------------------------------------------- the casts (they bypass levelcast.js's wrapper, so they call
// its spectacle themselves, as invcards.js does)
{
  const base = castSpell;
  castSpell = (world, a, sp, link, boost) => {
    const own = sp && (sp.sx === 'rgdevour' || sp.sx === 'rgcourt');
    if (!own) return base(world, a, sp, link, boost);
    if (sp.sx === 'rgdevour') rgDevourCast(world, a, sp, link || 0, boost || 1); else rgCourtCast(world, a, sp, link || 0, boost || 1);
    if (sp.hlv && typeof lcSpectacle === 'function' && typeof LCAST === 'object' && !LCAST.echo && window.GAME && GAME.world && a === GAME.world.player && !a.dead) {
      try { lcSpectacle(world, a, sp); if (LCAST.mode && typeof lcCombo === 'function') lcCombo(world, a, sp, LCAST.mode); } catch (e) { console.warn('levelcast', e); }
    }
  };
}
// a soft sound of our own (the effects bus): bells, a growl, a bite
function rgSound(kind) {
  try {
    const A = SFX.audio(); if (!A) return; const ac = A.ac, t0 = ac.currentTime, out = A.fx;
    const tone = (f0, f1, dur, vol, type, at = 0) => {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine';
      o.frequency.setValueAtTime(f0, t0 + at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + at + dur);
      g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(vol, t0 + at + Math.min(0.03, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
      o.connect(g); g.connect(out); o.start(t0 + at); o.stop(t0 + at + dur + 0.05);
    };
    if (kind === 'ring') [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, 1.6, 0.035, 'sine', i * 0.18));
    else if (kind === 'touch') { [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, f * 1.002, 2.4, 0.04, 'sine', i * 0.06)); tone(262, 262, 2.6, 0.05, 'triangle'); }
    else if (kind === 'gate') [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 1.8, 0.03, 'sine', 0.2 + i * 0.22));
    else if (kind === 'walk') [1319, 1047, 784, 523].forEach((f, i) => tone(f, f, 1.4, 0.03, 'sine', i * 0.15));
    else if (kind === 'rise') { tone(62, 48, 0.9, 0.08, 'sawtooth'); tone(41, 36, 1.0, 0.1, 'sine'); }
    else if (kind === 'roar') { tone(110, 58, 0.9, 0.07, 'sawtooth'); tone(82, 44, 1.1, 0.09, 'square'); tone(55, 40, 1.2, 0.1, 'sine'); }
    else if (kind === 'pull') tone(180, 60, 0.6, 0.04, 'triangle');
    else if (kind === 'bite') { tone(140, 40, 0.25, 0.12, 'square'); tone(70, 30, 0.35, 0.12, 'sine'); }
    else if (kind === 'king') [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, f, 1.6, 0.035, 'triangle', i * 0.16));
    else if (kind === 'court') { [523, 659, 784].forEach((f, i) => tone(f, f, 1.4, 0.035, 'triangle', i * 0.1)); tone(131, 131, 1.6, 0.05, 'sine'); }
  } catch (e) {}
}
// (the story's bosses and other set foes are not food, as for the black holes: caves.js holeFood; they are only bitten)
const rgBossy = m => !!(m.boss || m.miniBoss || m.guardian != null || m.eliteEvt || m.raidBoss || m.alphaKey || m.wellGuard || m.storyKeeper || m.storyFinal || m.trialSovereign || m.weeklyLord || m.wellBoss || m.sqBoss);

// ---- DEVOUR: a hand rises out of the ground in front of you; the Dimensional Caves' black hole swells over its palm for 10 s and
// pulls the foes round it in, each one swallowed (its card dropped) the moment it reaches the core; then the hand snaps shut on it
function rgDevourCast(world, a, sp, link, boost) {
  const L = sp.hlv || 1, b = sp.power * spellMult(a, sp, link, boost);
  a.castLen = 600;
  world.spellName = { str: (L >= 10 ? `${rgName('devour', 'spell')} · LV ${sp.hlvShown || L}` : rgName('devour', 'spell')).toUpperCase(), col: REGR.devour.col, t: 2200, team: a.team, big: true };
  // in front of you; looking straight up or down, on the nearer foe's side
  const dv = DV[a.dir] || [1, 0]; let face = Math.sign(dv[0]);
  if (!face) { const f = enemiesOf(world, a).filter(o => !o.dead).sort((p, q) => dist(p, a) - dist(q, a))[0]; face = f && f.x < a.x ? -1 : 1; }
  const G = { rgDevour: true, mine: a.kind === 'player', owner: a, t: 0, dur: RGV.total + 50, face, x: Math.round(a.x + face * RGV.ahead), y: Math.round(a.y + 2), b, L,
    wide: L >= 5 ? 1.33 : 1, caught: [], bosses: new Set(), did: {}, eaten: 0 };
  world.fx.push(G);
  // its cooldown counts from when the fist has gone (the user's OK, 2026-12-13), so the long cast doesn't eat into it
  if (a.kind === 'player' && typeof LV === 'object' && LV.castAt && performance.now() - LV.castAt < 100) { LV.readyAt += RGV.total; LV.cdMax += RGV.total; }
  rgSound('rise');
  return G;
}
// the hole's middle in the world (z: its height over the ground) and how far it pulls, at the cast's time
function rgHoleAt(G) {
  const S = rgDvAt(G.t); if (!S.hole) return null;
  const H = S.hole; return { x: G.x + H.dx, y: G.y, z: H.dy, r: H.r, reach: (RGV.pull0 + (RGV.pull1 - RGV.pull0) * H.g) * G.wide, H };
}
function rgDevourTick(w, G, dt) {
  const a = G.owner, t = G.t, at = (k, ms, f) => { if (t >= ms && !G.did[k]) { G.did[k] = true; f(); } };
  // the hand is up: a low rumble, and (LV 3) the foes beside you reel
  at('up', RGV.rise, () => {
    rgSound('pull'); w.shake = Math.max(w.shake || 0, 2);
    if (G.L >= 3 && a) for (const o of enemiesOf(w, a)) if (!o.dead && o.kind === 'monster' && dist(o, a) < 90) { o.stun = Math.max(o.stun || 0, 1500); if (o.state !== 'air') { o.state = 'hurt'; setAnim(o, 'hurt', true); } }
  });
  const O = rgHoleAt(G);
  // THE PULL: while the hole is open, every foe in its reach is caught and drawn up into it, spiralling and shrinking; one that
  // reaches the core is swallowed there and then. A boss is too big: it only feels the crush.
  if (O && a && t < RGV.end) {
    for (const o of enemiesOf(w, a)) {
      if (o.dead || o.remove || o.rgEat || o.dying) continue;
      const d = Math.hypot(o.x - O.x, (o.y - O.y) * 1.6); if (d > O.reach) continue;
      if (o.kind !== 'monster' || o.ally || o.pet || rgBossy(o) || o.mimic) { G.bosses.add(o); continue; }
      o.rgEat = { t: 0, x0: o.x, y0: o.y, s0: o.scale || 1, ang: Math.random() * 6.28, ms: 650 + Math.min(500, d * 2) };
      o.state = 'hurt'; o.stun = 99999; o.vx = o.vy = 0; setAnim(o, 'hurt', true);
      G.caught.push(o);
    }
    for (const o of G.caught) {
      if (o.dead || !o.rgEat) continue;
      const E = o.rgEat; E.t += dt; const k = Math.min(1, E.t / E.ms), kk = k * k; E.ang += dt / 1000 * (4 + 14 * k);
      const sw = (1 - k) * 12;
      o.x = E.x0 + (O.x - E.x0) * kk + Math.cos(E.ang) * sw; o.y = E.y0 + (O.y - E.y0) * kk; o.z = O.z * kk + Math.sin(E.ang) * sw * 0.4;
      o.vx = o.vy = 0; o.state = 'hurt'; o.stun = 99999; o.scale = E.s0 * (1 - 0.85 * kk); o.alpha = 1 - 0.6 * kk;
      if (k >= 1) { rgSwallow(w, a, o); G.eaten++; rgFeast(w, G, a, 1);
        for (let q = 0; q < 5; q++) w.particles.push({ x: O.x + rand(-4, 4), y: O.y - O.z + rand(-4, 4), vx: rand(-40, 40), vy: rand(-40, 20), t: 0, life: 300, col: q % 2 ? '#ffd76a' : '#b890e8', size: 1.6 }); }
    }
    G.caught = G.caught.filter(o => !o.dead && !o.remove && o.rgEat);
    // dust and light streaming into it
    if (Math.random() < dt / 40) { const an = Math.random() * 6.28, rr = O.reach * rand(0.5, 1), ox = O.x + Math.cos(an) * rr, oy = O.y + Math.sin(an) * rr * 0.6;
      w.particles.push({ x: ox, y: oy, vx: (O.x - ox) * 1.8, vy: (O.y - O.z - oy) * 1.8, t: 0, life: 480, col: Math.random() < 0.5 ? '#b890e8' : '#e8b850', size: 1.6 }); }
  }
  // THE CLENCH: what is still on its way in is swallowed; a boss in reach is crushed, and finished if left under 5% health
  at('shut', RGV.end, () => {
    rgSound('bite'); w.shake = Math.max(w.shake || 0, 3);
    const px = G.x, py = G.y - RGV.palm;
    w.rings.push({ x: px, y: py, r: 10, t: 0, col: '#b890e8' });
    for (let k = 0; k < 16; k++) { const an = k / 16 * Math.PI * 2, v = rand(50, 110); w.particles.push({ x: px, y: py, vx: Math.cos(an) * v, vy: Math.sin(an) * v * 0.6 - 20, t: 0, life: rand(300, 480), col: k % 3 ? '#b890e8' : k % 2 ? '#ffd76a' : '#fff0b8', size: 1.8 }); }
    let now = 0;
    for (const o of G.caught) { if (o.dead || o.remove) continue; rgSwallow(w, a, o); now++; }
    const reach = (RGV.pull1 * G.wide) * 1.1;
    for (const o of G.bosses) {
      if (o.dead || o.remove || Math.hypot(o.x - G.x, (o.y - G.y) * 1.6) > reach) continue;
      if (a) dealDamage(w, a, o, { base: G.b * (G.L >= 7 && o.kind === 'monster' ? 1.5 : 1), el: 'dark', spell: true, status: true, pop: 120, push: 30 });
      const f = vfxAt('xf_hit_white', o.x, o.y - 14, 0.8, {}); if (f) w.fx.push(f);
      if (o.kind === 'monster' && !o.dead && o.maxHp && o.hp > 0 && o.hp < o.maxHp * REGR.exec) { rgSwallow(w, a, o, true); now++; }
    }
    G.eaten += now; rgFeast(w, G, a, now);
    if (G.eaten > 1) floatText(w, px, py - 30, `${G.eaten} DEVOURED`, '#f0d8ff', 10);
    G.caught = [];
  });
  if (t >= RGV.total) G.dur = 0;
}
// FEAST (LV 10): every foe swallowed heals you 3% of your HP
function rgFeast(w, G, a, n) {
  if (!n || G.L < 10 || !a || a.dead) return;
  a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.03 * n);
  G.fed = (G.fed || 0) + n; if (!G.fedAt || performance.now() - G.fedAt > 700) { G.fedAt = performance.now(); floatText(w, a.x, a.y - 50, `FEAST +${G.fed}`, '#ffd76a', 9); G.fed = 0; }
}
// a foe swallowed: gone at once, credited as a kill (EXP, quests, drops), its card dropped for sure (onMonsterKill below), and
// the strongest are remembered for the King's Court
function rgSwallow(w, a, o, boss) {
  o.rgEaten = true; o.rgEat = null;
  if (o.hp > 0) o.hp = 0;
  try { kill(w, o); } catch (e) { console.warn('rgSwallow', e); }
  o.remove = true;
  floatText(w, o.x, o.y - 30, boss ? 'EXECUTED' : 'DEVOURED', boss ? '#ffd76a' : '#e0c8ff', boss ? 10 : 8);
  for (let k = 0; k < 6; k++) w.particles.push({ x: o.x + rand(-6, 6), y: o.y - 8, vx: rand(-30, 30), vy: rand(-50, -10), t: 0, life: 400, col: k % 2 ? '#e8b850' : '#9a6ac8', size: 1.8 });
  const G = window.GAME, pr = G && G.profile;
  if (pr && o.sp && SPECIES[o.sp] && !SPECIES[o.sp].raid) {
    const R = rgOf(pr), E = (R.eaten = R.eaten || []), s = Math.round((o.rgBase || o.maxHp || 1) * (1 + (o.tier || 0) * 0.5));
    const had = E.find(e => e.sp === o.sp);
    if (had) { if (s > had.s) { had.s = s; had.tier = o.tier || 0; } } else E.push({ sp: o.sp, tier: o.tier || 0, s });
    E.sort((p, q) => q.s - p.s); E.length = Math.min(E.length, 12);
    R.ate = (R.ate || 0) + 1;
  }
}
function rgDevourDraw(G) {
  const S = rgDvAt(G.t); if (S.alpha <= 0) return;
  rgDvHandFrame(S.fr, G.x, G.y, 1, S.alpha);
  // the black hole hangs high over the hand: drawn in the late pass, over the town's tall props (a bench behind the hand cut
  // through its ring)
  if (S.hole && S.hole.a > 0) {
    const H = S.hole, x = G.x + H.dx, y = G.y - H.dy, now = performance.now(), W = window.GAME && GAME.world;
    const draw = () => { ctx.save(); ctx.globalAlpha *= H.a; rgHole(x, y, H.r, H.rank, H.coreK, now); ctx.restore(); };
    if (W && W.fx.includes(G)) (W.lateDraw = W.lateDraw || []).push(draw); else draw();
  }
}
{
  const base = drawFx;
  drawFx = f => (f && f.rgDevour ? rgDevourDraw(f) : f && f.rgCrown ? rgCrownDraw(f) : f && f.rgRise ? rgRiseDraw(f) : base(f));
}

// ---- COURT OF THE DEVOURED: the crown, and the spirits of what Devour ate
function rgCourtCast(world, a, sp, link, boost) {
  const L = sp.hlv || 1, G = window.GAME, pr = G && G.profile;
  a.castLen = 600;
  world.spellName = { str: rgName('court', 'spell').toUpperCase(), col: REGR.court.col, t: 2200, team: a.team, big: true };
  // (2026-12-27: any monster of the Wilds, as strong as one of its kind would be right here, regressed foes' double health and blows counted, times three)
  const all = [...new Set(ZONES.flatMap(Z => Z.mobs.concat(Z.mobs2 || [])))].filter(id => D.monsters[id] && SPECIES[id] && D.monsters[id].h <= 48), N = rgCourtN(sp.hlvShown || L), pool = [];
  let deck = []; while (pool.length < N && all.length) { if (!deck.length) deck = all.slice().sort(() => Math.random() - 0.5); pool.push(deck.pop()); }
  const R0 = world.overworld && !world.interior ? regionAt(a.x) : G && G.outside && G.outside.overworld && world.from ? regionAt(world.from.x) : null, foe = world.actors.find(m => m.kind === 'monster' && !m.ally && !m.pet && !m.dead && !m.boss && m.tier != null);
  const rank = R0 && R0.zone >= 0 ? areaRank(R0) : foe ? foe.tier : Math.min(9, Math.floor(((pr && pr.lv) || 1) / 11)), K = REGR.court.k * (pr && rgOn(pr) ? rgFoeK(pr) : 1);
  // the old court goes before the new one rises
  for (const m of world.actors) if (m.rgCourt && m.owner === a && !m.dead) m.legionT = 1;
  const ms = rgCourtMs(L);
  world.fx.push({ rgCrown: true, owner: a, t: 0, dur: 2200 });
  rgSound('court');
  pool.forEach((id, i) => {
    world.timers.push({ t: 500 + i * 90, fn: () => {
      if (a.dead) return;
      // (in two rings round you, the inner one ten strong)
      const n = pool.length, out = i >= 10, inN = Math.min(10, n), an = out ? (i - 10 + 0.5) / (n - 10) * Math.PI * 2 : i / inN * Math.PI * 2, r = out ? 74 : 46, at = findOpen(world, a.x + Math.cos(an) * r, a.y + Math.sin(an) * r * 0.6), m = makeMonster(id, Math.max(REGR.court.floor, Math.min(9, rank)), at.x, at.y);
      Object.assign(m, { bank: rgGoldBank(id, m.pal) || undefined, ally: true, owner: a, team: a.team, slot: (i % 10 - 4.5) * 0.6, scale: 0.9, rgCourt: L, legionT: ms, rgAt: { x: Math.cos(an) * r, y: Math.sin(an) * r * 0.6 } });
      m.maxHp = Math.round(m.maxHp * K); m.def *= REGR.court.k; m.atk *= K * (L >= 5 ? 1.3 : 1) * (1 + 0.04 * ((sp.hlvShown || L) - 1)); m.spell = null; m.home = { x: m.x, y: m.y }; m.hp = m.maxHp;
      if (m.ai) m.ai.t = 0;
      m.alpha = 0; m.rgIn = 0;
      world.actors.push(m);
      world.fx.push({ rgRise: true, x: Math.round(m.x), y: Math.round(m.y), t: 0, dur: 900 });
      world.rings.push({ x: m.x, y: m.y, r: 18, t: 0, col: '#ffd76a' });
      for (let k = 0; k < 5; k++) world.particles.push({ x: m.x + rand(-8, 8), y: m.y, vx: rand(-10, 10), vy: rand(-70, -30), t: 0, life: 600, col: k % 2 ? '#fff0b8' : '#ffd76a', size: 1.6 });
    } });
  });
}
// the spirits: gold, taking less (LV 3), and bursting in light when they fall (LV 7)
// (bright gold with a one-pixel rim of pale light, 2026-12-13: plain sepia read as a dull brown, not a royal court)
const RG_GOLD_F = 'grayscale(1) sepia(1) saturate(3.4) hue-rotate(-4deg) brightness(1.42) contrast(1.08) drop-shadow(0 0 1px #fff3c0)';
// (a phone draws the same gold without the rim: colours alone need one copy of a monster's sheet, a rim needs one for every frame, and there can be 20)
const RG_GOLD_T = RG_GOLD_F.replace(/ drop-shadow.*$/, '');
// (2026-12-27, the user: "monster that is summoned arnt gold they are normal colors": PERFORMANCE = Fast draws no canvas filters at all, so
// the gold was gone there. Each monster's sheet is now painted gold once, pixel by pixel, and the Court wears that on every setting; also
// never under a level 50 monster's strength, REGR.court.floor, wherever you call it)
const RG_GOLD = { map: new Map(), max: 24, ramp: ['#3a1c06', '#7a4a10', '#b8801c', '#e8b030', '#ffd84a', '#ffee90', '#fffbe0'].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))) };
function rgGoldBank(sp, pal) {
  const B = D.monsters[sp]; if (!B || B.den) return null; const im = B.canvas || img(B.imgs ? B.imgs[Math.min(pal || 0, B.imgs.length - 1)] : B.img), W = im && (im.naturalWidth || im.width), H = im && (im.naturalHeight || im.height); if (!W || !H || im.complete === false) return null;
  const key = sp + '|' + (pal || 0), M = RG_GOLD.map; let G = M.get(key); if (G) { M.delete(key); M.set(key, G); return G; }
  try {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, W, H), q = d.data, hist = new Uint32Array(256); let n = 0;
    for (let i = 0; i < q.length; i += 4) if (q[i + 3] > 20) { hist[(q[i] * 77 + q[i + 1] * 150 + q[i + 2] * 29) >> 8]++; n++; }
    // (from its own darkest to its own brightest, so a dark monster turns as gold as a pale one)
    let lo = 0, hi = 255, s = 0; while (lo < 255 && (s += hist[lo]) < n * 0.04) lo++; s = 0; while (hi > lo + 1 && (s += hist[hi]) < n * 0.03) hi--;
    const R = RG_GOLD.ramp, lut = Array.from({ length: 256 }, (_, v) => { const k = Math.max(0, Math.min(1, (v - lo) / (hi - lo))) * (R.length - 1), i = Math.min(R.length - 2, Math.floor(k)), f = k - i; return R[i].map((a, j) => Math.round(a + (R[i + 1][j] - a) * f)); });
    for (let i = 0; i < q.length; i += 4) if (q[i + 3]) { const L = lut[(q[i] * 77 + q[i + 1] * 150 + q[i + 2] * 29) >> 8]; q[i] = L[0]; q[i + 1] = L[1]; q[i + 2] = L[2]; }
    g.putImageData(d, 0, 0); G = Object.assign({}, B, { canvas: c }); M.set(key, G); while (M.size > RG_GOLD.max) M.delete(M.keys().next().value); return G;
  } catch (e) { return null; }
}
{ const np = drawNameplate; drawNameplate = (a, ...r) => (a && a.rgCourt ? undefined : np(a, ...r)); }   // (no names or bars over the Court: up to 20 at once hid the fight)
{
  const af = actorFilter;
  // each stands in its own place in the two rings round you (all of them trailing behind made one heap)
  const fs = followSpot; followSpot = (o, m, ...r) => (m && m.rgAt && o ? { x: o.x + m.rgAt.x, y: o.y + m.rgAt.y } : fs(o, m, ...r));
  actorFilter = a => (a && a.rgCourt ? (a.bank && a.bank.canvas ? (TOUCH.on ? 'none' : 'drop-shadow(0 0 1px #fff3c0)') : TOUCH.on ? RG_GOLD_T : RG_GOLD_F) : af(a));
}
{
  const base = dealDamage;
  dealDamage = (world, att, def, opts = {}) => {
    // REGRESSED: foes hit twice as hard
    if (att && att.kind === 'monster' && !att.ally && !att.pet && def && (def.kind === 'player' || def.ally || def.pet) && opts && opts.base != null && rgFoesOn(world)) opts = Object.assign({}, opts, { base: opts.base * rgFoeK(window.GAME && GAME.profile) });
    if (def && def.rgCourt >= 3 && opts && opts.base != null) opts = Object.assign({}, opts, { base: opts.base * 0.7 });
    const r = base(world, att, def, opts);
    // HUNGER (Devour in the level slot): a foe your blows leave under 5% health dies at once
    if (r !== false && att && att.kind === 'player' && def && def.kind === 'monster' && !def.ally && !def.pet && !def.dead && !def.dying && def.hp > 0 && def.maxHp && def.hp < def.maxHp * REGR.exec && rgSlotLv(att, 'devour')) {
      def.hp = 0; def.dying = true; floatText(world, def.x, def.y - 34, 'FINISHED', '#e0c8ff', 8);
    }
    return r;
  };
}
// KING'S DIGNITY (Court in the level slot): +8% max HP and attack
{
  const base = profileStats;
  profileStats = pr => {
    const st = base(pr);
    try { const c = pr && typeof lvCard === 'function' ? lvCard(pr) : null; if (c && hsTheme(c) === 'court') { st.hp = Math.round(st.hp * 1.08); st.atk = Math.round(st.atk * 1.08 * 10) / 10; } } catch (e) {}
    return st;
  };
}
// the crown over the caster: a pixel crown in the King's gold and violet, rising, ringed with light
// (a pixel crown with the game's dark outline: o violet gems, p a gem's light, g gold, h its highlight, d its shade)
const RG_CROWN = [
  '...p.....p.....p...',
  '..ooo...ooo...ooo..',
  '..ggg...ggg...ggg..',
  '..hgg..ghggg..hgg..',
  '.ghggg.ghggg.ghggg.',
  '.ghggggghgggggghggg',
  '.hhhhhhhhhhhhhhhhhg',
  '.ggopggggopggggopgg',
  '.gggggggggggggggggg',
  '.dddddddddddddddddd',
];
const RG_CROWN_COL = { o: '#9a4ad8', p: '#e8c8ff', g: '#ffd76a', h: '#fff0b8', d: '#c08a30' };
// a spirit rising: a dotted column of gold light that grows up from the ground and thins away
function rgRiseDraw(F) {
  const t = F.t, k = Math.min(1, t / 260), out = t > 520 ? Math.max(0, 1 - (t - 520) / 380) : 1; if (out <= 0) return;
  const S = 2, half = 7, top = Math.round(70 * k);
  ctx.save(); ctx.globalAlpha = out;
  for (let y = 0; y < top; y += S) for (let x = -half; x < half; x += S) {
    const e = Math.abs(x + S / 2) / half, f = y / Math.max(1, top), v = (1 - e) * 13 * (1 - f * 0.7);
    const b = BY4[(y / S) & 3][((x + 64) / S) & 3]; if (b >= v) continue;
    ctx.fillStyle = b < v - 7 ? '#ffffff' : b < v - 3 ? '#fff0b8' : '#ffd76a'; ctx.fillRect(F.x + x, F.y - y, S, S); }
  ctx.restore();
}
// (2026-12-13: the user's own crown, the card backs' Z and cyan circuits on gold, assets/court_crown.png from
// tools/make_regression_frames.py; the small pixel crown RG_CROWN above was called ugly)
const RG_ZCROWN = 'assets/court_crown.png';
setTimeout(() => { try { img(RG_ZCROWN); } catch (e) { } }, 4400);
function rgCrownDraw(F) {
  const a = F.owner; if (!a) return; const t = F.t, k = Math.min(1, t / 400), out = t > 1700 ? Math.max(0, 1 - (t - 1700) / 500) : 1; if (out <= 0) return;
  const im = img(RG_ZCROWN); if (!im || !im.complete || !im.naturalWidth) return;
  // (game pixels 1:1, its foot where the old crown's foot was, over the hero's name and title tags)
  const W = im.naturalWidth, H = im.naturalHeight;
  const x0 = Math.round(a.x - W / 2), y0 = Math.round(a.y - 74 - H - (a.z || 0) - 12 * (1 - k));
  ctx.save(); ctx.globalAlpha = out * k;
  // its glow, dotted
  for (let y = -12; y < H + 10; y++) for (let x = -14; x < W + 14; x++) { const d = Math.hypot((x - W / 2) / (W / 2 + 12), (y - H / 2) / (H / 2 + 10)); if (d < 1 && BY4[(y + 64) & 3][(x + 64) & 3] < (1 - d) * 9) { ctx.fillStyle = '#fff4c8'; ctx.fillRect(x0 + x, y0 + y, 1, 1); } }
  ctx.imageSmoothingEnabled = false; ctx.drawImage(im, x0, y0);
  ctx.restore();
}
{
  const base = stepWorld;
  stepWorld = (w, dt, inputFor) => {
    const r = base(w, dt, inputFor);
    try {
      for (const f of w.fx) if (f.rgDevour) rgDevourTick(w, f, dt);
      // REGRESSED: foes come with twice the health (each once, the first time it is seen)
      if (rgFoesOn(w)) for (const m of w.actors) if (m.kind === 'monster' && !m.ally && !m.pet && !m.animalBody && !m.rgHp && !m.dead) { m.rgHp = 1; m.rgBase = m.maxHp; const fk = rgFoeK(window.GAME && GAME.profile); m.maxHp = Math.round(m.maxHp * fk); m.hp = Math.round(m.hp * fk); }
      // a court spirit rising: fading in over half a second
      for (const m of w.actors) if (m.rgCourt && m.rgIn != null && m.rgIn < 1) { m.rgIn = Math.min(1, m.rgIn + dt / 500); m.alpha = m.rgIn; }
      // (your hero is made anew when a menu closes: the Court follows the new one)
      if (w.player) for (const m of w.actors) if (m.rgCourt && m.owner !== w.player && m.team === w.player.team && !w.actors.includes(m.owner)) m.owner = w.player;
      // a court spirit that falls bursts in light (LV 7)
      for (const m of w.actors) if (m.rgCourt && (m.dead || m.remove) && !m.rgGone) {
        m.rgGone = 1;
        if (m.rgCourt >= 7 && m.owner) { strike(w, m.owner, m.x, m.y, 34, 0, { base: (m.atk || 10) * 3, el: 'holy', spell: true, pop: 80, push: 30 }); const f = vfxAt('xf_boom_gold', m.x, m.y - 10, 0.8, {}); if (f) w.fx.push(f); }
      }
    } catch (e) { console.warn('regression', e); }
    return r;
  };
}
// a swallowed foe always drops its card
{
  const base = onMonsterKill;
  onMonsterKill = (game, w, m, ...rest) => {
    const r = base(game, w, m, ...rest);
    try { if (m && m.rgEaten && !m.mimic && m.sp && w && w.drops) w.drops.push({ kind: 'card', item: makeCard(m.sp, dropRank(m.tier || 0)), x: m.x + rand(-6, 6), y: m.y + rand(-4, 4) }); } catch (e) { console.warn('rgDrop', e); }
    return r;
  };
}

// ---------------------------------------------------------------- the art of the events
// the gate: object 260's ten frames (0-2 chained, 3-4 closed, 5-9 opening) in the gate of light's colours, by brightness
// (as invgate.js makes them dark stone); with the doorway the open door leaves (filled with light as it is drawn)
const RGA = { door: null, hole: null, angel: null, angelW: 0, angelH: 0 };
function rgDoorArt() {
  if (RGA.door) return RGA;
  try {
    const im = img(D.objects.img), B = D.objects.banks['260']; if (!im || !im.width || !B) return null;
    const ramp = REGR.ramp.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), door = [];
    for (let i = 0; i < 10; i++) {
      const f = D.objects.frames[B.f[i]], [c, g] = invgCanvas(INVG_DW, INVG_DH); g.drawImage(im, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]);
      const d = g.getImageData(0, 0, INVG_DW, INVG_DH), q = d.data; let mn = 255, mx = 0;
      for (let k = 0; k < q.length; k += 4) if (q[k + 3]) { const L = 0.3 * q[k] + 0.59 * q[k + 1] + 0.11 * q[k + 2]; mn = Math.min(mn, L); mx = Math.max(mx, L); }
      for (let k = 0; k < q.length; k += 4) if (q[k + 3]) { const L = (0.3 * q[k] + 0.59 * q[k + 1] + 0.11 * q[k + 2] - mn) / (mx - mn + 1e-6); [q[k], q[k + 1], q[k + 2]] = ramp[Math.min(6, Math.floor(L * 7))]; }
      g.putImageData(d, 0, 0); door.push({ c, a: q });
    }
    const hole = []; for (let y = 6; y < INVG_DH; y++) for (let x = 6; x < INVG_DW - 6; x++) { const k = (y * INVG_DW + x) * 4 + 3; if (!door[9].a[k] && door[3].a[k]) hole.push([x, y]); }
    RGA.door = door; RGA.hole = hole;
    return RGA;
  } catch (e) { return null; }
}
// the gate standing with its foot's middle at (x, y): open (0..1 of its opening), lit (its doorway's light), alpha
function rgDrawDoor(x, y, open, lit, alpha, now) {
  const A = rgDoorArt(); if (!A) return;
  const X = Math.round(x - INVG_DW / 2), Y = Math.round(y - INVG_DH), fr = open <= 0 ? 3 : Math.min(9, 5 + Math.floor(open * 4.99));
  ctx.save(); ctx.globalAlpha = alpha;
  // its glow round it, dotted
  const g = 0.6 + 0.4 * Math.sin(now / 500);
  for (let yy = -8; yy < INVG_DH + 2; yy += 1) for (let xx = -10; xx < INVG_DW + 10; xx += 1) {
    const dx = Math.max(0, Math.abs(xx - INVG_DW / 2) - INVG_DW / 2 + 12), d = Math.hypot(dx, yy < 0 ? -yy : 0) / 10;
    if (d > 0 && d < 1 && BY4[(yy + 64) & 3][(xx + 64) & 3] < (1 - d) * 7 * g * lit) { ctx.fillStyle = '#fff6d0'; ctx.fillRect(X + xx, Y + yy, 1, 1); }
  }
  // the doorway's light, shimmering up through it
  if (open > 0 && lit > 0) {
    const sh = Math.floor(now / 90);
    for (const [hx, hy] of A.hole) {
      const dx = Math.abs(hx + 0.5 - INVG_DW / 2) / 14;
      const col = dx < 0.45 ? '#ffffff' : BY4[(hy + sh) & 3][hx & 3] < 12 ? '#fffbe8' : '#fff0b8';
      if (open < 1 && BY4[hy & 3][hx & 3] > open * 16) continue;
      ctx.fillStyle = col; ctx.fillRect(X + hx, Y + hy, 1, 1);
    }
  }
  ctx.drawImage(A.door[fr].c, X, Y);
  ctx.restore();
}
// a pool of light on the ground (dotted)
function rgPool(x, y, rx, ry, dens) {
  for (let yy = -ry; yy <= ry; yy++) for (let xx = -rx; xx <= rx; xx++) {
    const d = (xx * xx) / (rx * rx) + (yy * yy) / (ry * ry);
    if (d < 1 && BY4[(y + yy + 256) & 3][(x + xx + 256) & 3] < Math.floor((1 - d) * dens)) { ctx.fillStyle = d < 0.3 ? '#fffbe8' : d < 0.65 ? '#fff0b8' : '#ffd76a'; ctx.fillRect(Math.round(x + xx), Math.round(y + yy), 1, 1); }
  }
}
// an angel: the goddess's sprite in pale light with a gold rim (made once)
function rgAngelArt() {
  if (RGA.angel) return RGA;
  const B = typeof goddessBank === 'function' ? goddessBank(8) : null; if (!B) return null;
  const sq = (B.anims.idle && (B.anims.idle[2] || B.anims.idle.find(q => q && q.length))) || null; if (!sq) return null;
  const r = B.frames[sq[0][0]], W = r[2] + 2, H = r[3] + 2;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; return [c, g]; };
  const [tc, tg] = mk(r[2], r[3]); tg.drawImage(B.canvas, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
  const d = tg.getImageData(0, 0, r[2], r[3]), q = d.data;
  for (let i = 0; i < q.length; i += 4) if (q[i + 3]) { const L = (0.3 * q[i] + 0.59 * q[i + 1] + 0.11 * q[i + 2]) / 255; const c = L < 0.25 ? [150, 118, 70] : L < 0.5 ? [228, 206, 160] : L < 0.75 ? [250, 244, 228] : [255, 255, 255]; q[i] = c[0]; q[i + 1] = c[1]; q[i + 2] = c[2]; }
  tg.putImageData(d, 0, 0);
  const [rc, rg] = mk(r[2], r[3]); rg.drawImage(tc, 0, 0); rg.globalCompositeOperation = 'source-in'; rg.fillStyle = '#c8902a'; rg.fillRect(0, 0, r[2], r[3]);
  const [ac, ag] = mk(W, H); for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]]) ag.drawImage(rc, x, y); ag.drawImage(tc, 1, 1);
  Object.assign(RGA, { angel: ac, angelW: W, angelH: H });
  return RGA;
}
function rgWings(x, y, w) {
  if (typeof WING_IMG === 'undefined' || !WING_IMG.complete || !WING_IMG.naturalWidth) return;
  const S = WING_SPR.whitegold; ctx.save(); ctx.imageSmoothingEnabled = true;
  ctx.drawImage(WING_IMG, ...S.L, x - w, y - w * 0.55, w, w * 1.03); ctx.drawImage(WING_IMG, ...S.R, x, y - w * 0.55, w, w * 1.03); ctx.restore();
}
// an angel standing with its feet at (x, y), scale s
function rgAngel(x, y, s, flap) {
  const A = rgAngelArt(); if (!A) return;
  rgWings(x, y - 12 * s, 13 * s * (1 + 0.05 * flap));
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(A.angel, Math.round(x - A.angelW * s / 2), Math.round(y - A.angelH * s), A.angelW * s, A.angelH * s); ctx.restore();
}
// the gate's company: the goddess over it and eight angels; k: how far down they have come (0..1)
const RG_ANGELS = [[-46, -2], [46, -2], [-92, -40], [92, -40], [-70, -110], [70, -110], [-120, -80], [120, -80]];
function rgHost(x, y, k, now) {
  RG_ANGELS.forEach(([ox, oy], i) => {
    const ki = Math.max(0, Math.min(1, k * 1.6 - i * 0.08)); if (ki <= 0) return;
    const e = 1 - (1 - ki) ** 3, bob = Math.sin(now / 600 + i) * 2;
    ctx.save(); ctx.globalAlpha = Math.min(1, ki * 2); rgAngel(x + ox, y + oy - (1 - e) * 170 + bob, 1, Math.sin(now / 200 + i)); ctx.restore();
  });
  const kg = Math.max(0, Math.min(1, k * 1.3 - 0.25)); if (kg <= 0) return;
  const e = 1 - (1 - kg) ** 3, gy = y - INVG_DH - 26 - (1 - e) * 200 + Math.sin(now / 700) * 2;
  const B = goddessBank(8), sq = B && B.anims.idle && (B.anims.idle[2] || B.anims.idle.find(q => q && q.length));
  ctx.save(); ctx.globalAlpha = Math.min(1, kg * 2);
  rgWings(x, gy - 34, 30);
  if (B && sq) { const fr = B.frames[sq[0][0]], s = 2; ctx.imageSmoothingEnabled = false; ctx.drawImage(B.canvas, fr[0], fr[1], fr[2], fr[3], Math.round(x - fr[2] * s / 2), Math.round(gy - fr[3] * s), fr[2] * s, fr[3] * s); }
  ctx.restore();
}
// the hand (the user's drawing, assets/hand_sheet.png: 8 frames; ax, ay: the fingertip at the touch)
const RGH_SHEET = { src: 'assets/hand_sheet.png', w: 302, h: 275, cols: 4, ax: 153, ay: 207 };
// off (px, up is negative): the hand below the ring's front rim slides by it, while the ring and the arm inside it stay put; the
// arm comes straight down out of the ring in every picture, so the two halves always meet. RGH_RIM: the rim's lower edge, an
// ellipse fitted to the pictures (2026-12-19)
const RGH_RIM = { cx: 152, cy: 40, rx: 120, ry: 24 };
// sc: its size (the first 101 draws it at RGH_FIRST_SCALE: the user found it too big at full size, 2026-12-19); the fingertip
// stays on (x, y) at any size
const RGH_FIRST_SCALE = 0.6;
function rgHand(i, x, y, alpha, off = 0, sc = 1) {
  const im = img(RGH_SHEET.src); if (!im || !im.complete || !im.naturalWidth || alpha <= 0) return;
  const S = RGH_SHEET, sx = (i % S.cols) * S.w, sy = Math.floor(i / S.cols) * S.h;
  ctx.save(); ctx.globalAlpha = Math.min(1, alpha); ctx.imageSmoothingEnabled = false;
  let X = Math.round(x - S.ax), Y = Math.round(y - S.ay);
  if (sc !== 1) { ctx.translate(Math.round(x), Math.round(y)); ctx.scale(sc, sc); X = -S.ax; Y = -S.ay; }
  off = Math.round(off);
  if (!off) ctx.drawImage(im, sx, sy, S.w, S.h, X, Y, S.w, S.h);
  else {
    // the hand, seen only below the rim's curve; the ring and the arm above it, still
    const R = RGH_RIM, top = R.cy - R.ry;
    ctx.save(); ctx.beginPath(); ctx.moveTo(X, Y + R.cy); ctx.lineTo(X + R.cx - R.rx, Y + R.cy);
    ctx.ellipse(X + R.cx, Y + R.cy, R.rx, R.ry, 0, Math.PI, 0, true);
    ctx.lineTo(X + S.w, Y + R.cy); ctx.lineTo(X + S.w, Y + S.h); ctx.lineTo(X, Y + S.h); ctx.closePath(); ctx.clip();
    ctx.drawImage(im, sx, sy + top, S.w, S.h - top, X, Y + top + off, S.w, S.h - top); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.moveTo(X, Y); ctx.lineTo(X + S.w, Y); ctx.lineTo(X + S.w, Y + R.cy); ctx.lineTo(X + R.cx + R.rx, Y + R.cy);
    ctx.ellipse(X + R.cx, Y + R.cy, R.rx, R.ry, 0, 0, Math.PI, false);
    ctx.lineTo(X, Y + R.cy); ctx.closePath(); ctx.clip();
    ctx.drawImage(im, sx, sy, S.w, S.h, X, Y, S.w, S.h); ctx.restore();
  }
  ctx.restore();
}
// the hand at time t of the first 101: layers [picture, alpha, slide]; one picture blends into the next over a short moment
const rgHEaseOut = k => 1 - Math.pow(1 - k, 3), rgHEaseIn = k => k * k * k;
function rgHandAt(t) {
  const [h0, h1] = RGT.hand, L = [], B = 110, D = 100;
  const blend = (a, b, at, al = 1, oa = 0, ob = 0) => { const k = Math.max(0, Math.min(1, (t - at) / B)); if (k < 1) L.push([a, al, oa]); if (k > 0) L.push([b, al * k, ob]); };
  if (t < h0) { L.push([0, Math.min(1, t / 600), 0]); return L; }
  if (t < RGT.touch) {
    // the reach: fast out of the ring, easing in to the touch; the poses turn as it comes
    const u = (t - h0) / (h1 - h0), off = -D * (1 - rgHEaseOut(u)), a = Math.min(1, (t - h0) / 180);
    L.push([0, 1 - a, 0]);
    const at1 = h0 + (h1 - h0) * 0.42, at2 = h0 + (h1 - h0) * 0.76;
    if (t < at2) blend(1, 2, at1, a, off, off); else blend(2, 3, at2, a, off, off);
    return L;
  }
  if (t < RGT.ripple) {
    // the touch: a little press, and back
    const k = (t - RGT.touch) / (RGT.ripple - RGT.touch), off = 2 * Math.sin(Math.PI * Math.min(1, k * 1.6));
    blend(3, 4, RGT.touch - B * 0.5, 1, off, off); return L;
  }
  if (t < RGT.gone[0]) { blend(4, 5, RGT.ripple, 1); return L; }
  if (t < RGT.gone[1]) {
    // back up into the ring, faster as it goes, fading; then the last of the ring
    const k = (t - RGT.gone[0]) / (RGT.gone[1] - RGT.gone[0]), al = 1 - k, off = -90 * rgHEaseIn(Math.min(1, k * 1.3));
    if (k < 0.08) blend(5, 6, RGT.gone[0], al, 0, off);
    else if (k < 0.55) L.push([6, al, off]);
    else blend(6, 7, RGT.gone[0] + (RGT.gone[1] - RGT.gone[0]) * 0.55, al, off, 0);
  }
  return L;
}
// the King: OmegaKingX's own sheet, twice size, in gold light
function rgKing(x, y, now, alpha) {
  const B = D.monsters.omega; if (!B) return;
  const seq = (B.anims.idle && (Array.isArray(B.anims.idle[0]) && Array.isArray(B.anims.idle[0][0]) ? B.anims.idle[2] || B.anims.idle.find(q => q && q.length) : B.anims.idle)) || null;
  const e = seq && seqFrame(seq, now, true); if (!e) return;
  ctx.save(); ctx.globalAlpha = alpha;
  for (let yy = -64; yy < 4; yy++) for (let xx = -26; xx < 27; xx++) { const d = Math.hypot(xx / 26, (yy + 30) / 34); if (d < 1 && BY4[(yy + 64) & 3][(xx + 64) & 3] < (1 - d) * 8) { ctx.fillStyle = '#fff4c8'; ctx.fillRect(Math.round(x + xx), Math.round(y + yy), 1, 1); } }
  ctx.filter = 'brightness(1.12)'; drawBankFrameF(B, e, x, y, { scale: 2 }); ctx.filter = 'none';
  ctx.restore();
}

// ---------------------------------------------------------------- the events (menus: the world holds still under them)
// phases of the first 101 (ms)
// (2026-12-19: the user found the hand slow and not fluid; the reach is now one eased slide of 0.9 s, touching at 1.9 s, and
// everything after it comes 0.6 s sooner)
const RGT = { ring: 0, hand: [1000, 1900], touch: 1900, ripple: 2300, white: [2400, 2900, 3400, 4400], gone: [3400, 4200], open: [3700, 4500], host: [4300, 6700], talk: 6700 };
const RG_TALK = {
  first: [
    'Hunter. You have climbed as high as any soul may climb.',
    'Beyond this gate the road begins again: your house, your first steps, level 1. All you carry comes with you, and so does your strength.',
    'The world will meet you twice as fierce, and every level will ask twice the effort. In return, something old and hungry will answer your call: Devour.',
  ],
  // (2026-12-27, the user: "after hitting level 101 goddess will come down saying if you want to keep regressing and pushing your stats or
  // expand your constilation map and level cap to 150 ... max level 250": rgLines puts these together)
  go: next => `Or stay on this road: I will raise your limit to level ${next}, and new stars will join your constellation. Which will it be?`,
  next: lv => `Level ${lv}, hunter. The stars have watched every step of it.`,
  over: (n, dev) => `Walk through the gate and begin again at level 1. You keep all you carry and all your strength, and the world will meet you ${n} times as fierce.`,
  top: 'There is no higher road than this one. Only the gate remains, whenever you want to begin again. Will you walk through?',
  again: 'The gate has waited for you, hunter. Walk through and begin again at level 1, with all your strength?',
  raised: 'Then climb on, hunter. The sky has made room for you.',
  no: 'Then it will wait beside your house, for as long as you need.',
  king: [
    'So. You came back down to the bottom, and climbed it all again. Few ever do.',
    'What your black hole swallowed is not gone. It kneels now, and it will rise when you call.',
    'Take my card, regressor: the Court of the Devoured.',
  ],
};
// a NEW TITLE (Living Legend, The Eternal: earned at 101) waits while the event is about to open, so it never shows over the
// hand (2026-12-19); the menu itself holds it after that
{ const tf = drawTitleFx; drawTitleFx = (game, now) => {
  if (!game.titleFx && REGR.dueAt && game.titleQ && game.titleQ.length) { const q = game.titleQ; game.titleQ = null; try { return tf(game, now); } finally { game.titleQ = q; } }
  return tf(game, now);
}; }
function rgOpen(game, kind, extra) {
  const p = game.world && game.world.player; if (!p) return;
  game.openMenu(Object.assign({ type: kind === 'king' ? 'rgking' : 'regress', t: 0, line: 0, shown: 0, cur: 0, phase: 'show', x: p.x, y: p.y }, extra || {}));
  try { p.vx = p.vy = 0; if (p.state !== 'air') { p.state = 'free'; setAnim(p, 'idle', true); } } catch (e) {}
}
// where the gate stands at home: on the fenced lawn beside your house in Hearthvale, up its steps (measured 2026-12-13: the ground
// right of the door is the Waystone and the shore cliff, the left is your farm; the lawn is open grass a gate's width all round)
const rgHomeGate = () => ({ x: HOME_DOOR.x + TOWN_OX + 176, y: HOME_DOOR.y + TOWN_OY - 96 });
// the dialogue box (as drawDialog draws one), the words typing in; with choices under the last line
function rgSay(name, line, shown, now, choices, cur) {
  zWindow(48, 250, 544, 96);
  zTab(62, 238, Math.max(90, textW(name, 10) + 30), 22);
  text(name, 77, 249.5, '#e8eef8', 10, 'left');
  let left = shown;
  wrap(line, 500, 10).forEach((ln, i) => { if (left <= 0) return; text(ln.slice(0, left), 70, 280 + i * 15, '#f0ece2', 10, 'left', false); left -= ln.length + 1; });
  if (choices) choices.forEach((c, i) => { const B = rgBtn(i, choices.length); zTab(B.x, B.y, B.w, B.h); text((i === cur ? '▶ ' : '') + c, B.x + B.w / 2, B.y + 11.5, i === cur ? '#ffe08a' : '#e8eef8', 10); });
  else if (shown >= line.length) text('▼', 572, 332 + Math.sin(now / 150) * 1.5, '#d8e0ee', 9);
}
const rgBtn = (i, n = 2) => ({ x: (VW - (n * 150 - 12)) / 2 + i * 150, y: 318, w: 138, h: 22 });
// during the two events the camera glides up so the hero stands low on the screen: the hand comes down from far above them,
// and the gate, the goddess and her angels stand over them
{
  const base = cameraFor;
  cameraFor = (world, target) => {
    const g = window.GAME, m = g && g.menu;
    if (m && (m.type === 'regress' || m.type === 'rgking') && g.world === world && target === world.player) {
      const vh = VH / (world.zoom || ZOOM);
      return base(world, { x: target.x, y: target.y - vh * (m.camS || 0) });
    }
    return base(world, target);
  };
}
// the world's camera transform, to draw in the world under the menu
function rgWorldView(w) {
  const Z = w.zoom || ZOOM, cam = cameraFor(w, w.player);
  resetView(); ctx.save(); ctx.scale(Z, Z); ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
}
// typing and advancing the words; true once the last line is done
function rgTalkStep(m, lines, dt) {
  const line = lines[m.line] || '', k = navInput(), tap = mouse.click; if (tap) mouse.click = false;
  m.shown = Math.min(line.length, (m.shown || 0) + dt * 0.06);
  if (k.ok || tap) { if (m.shown < line.length) m.shown = line.length; else if (m.line < lines.length - 1) { m.line++; m.shown = 0; } else return true; }
  return false;
}

// ---- THE FIRST 101: the hand, the light, the gate, the goddess, the choice
// how far up the camera sits (rgCam): high while the hand comes down, lower while words are on screen (the box covers the foot of it)
// (2026-12-19: with the hand at 0.6 size the camera rose too far for it; while the hand shows it rises 0.12, and glides on up to
// 0.24 inside the white, unseen, for the gate and the goddess)
function rgCam(m, dt) { const want = m.phase === 'talk' || m.phase === 'choice' || m.phase === 'no' || m.phase === 'card' ? 0.08 : m.type === 'regress' && !m.house && m.t < RGT.white[1] ? 0.12 : 0.24; m.camS = (m.camS || 0) + (want - (m.camS || 0)) * Math.min(1, dt / 350); }
// what she says and what you may answer. The limit goes 101, 150, 200, 250 (defs.js LV_CAPS); at 250 only the gate is left
function rgLines(m, pr) {
  const next = lvCapNext(pr), last = next ? RG_TALK.go(next) : RG_TALK.top, n = rgFoeK(pr) + 1;
  if (m.quick) return [RG_TALK.next(pr.lv || 1), RG_TALK.over(n), last];
  return m.house ? [RG_TALK.again, last] : [...RG_TALK.first, last];
}
const rgOpts = pr => { const next = lvCapNext(pr); return next ? [['walk', 'Regression'], ['raise', `On to level ${next}`], ['no', 'Not yet']] : [['walk', 'Regression'], ['no', 'Not yet']]; };
function rgRaise(game) {
  const pr = game.profile, R = rgOf(pr), next = lvCapNext(pr); if (!next) { game.closeMenu(); return; }
  R.cap = next; R.seen = true; R.offer = false; R.asked = null; game.closeMenu();
  const w = game.world, p = w && w.player;
  if (p) { w.flash = { t: 0, dur: 900, col: '#fffdf2' }; for (let k = 0; k < 3; k++) w.rings.push({ x: p.x, y: p.y, r: 30 + k * 18, t: -k * 160, col: k ? '#fff6c8' : '#ffd76a' }); floatText(w, p.x, p.y - 56, `LEVEL LIMIT ${next}`, '#ffe9a8', 12); }
  game.toast(`Your level limit is ${next} now, and 42 new stars wait in your constellation (bag, STARS)`, '#ffe9a8');
  if (typeof logAdd === 'function') logAdd(game, `The goddess raised your level limit to ${next}`, '#ffe08a');
  if (game.net) game.net.profDirty = true; game.save();
}
function rgUpdate(game, m, dt) {
  m.t += dt; rgCam(m, dt);
  const p = game.world && game.world.player; if (!p) { game.closeMenu(); return; }
  const at = (k, ms, f) => { if (m.t >= ms && !m['s_' + k]) { m['s_' + k] = 1; f(); } };
  if (!m.house) {
    at('ring', 100, () => rgSound('ring'));
    at('touch', RGT.touch, () => rgSound('touch'));
    at('gate', RGT.open[0], () => rgSound('gate'));
  } else at('gate', 0, () => rgSound('gate'));
  const lines = m.lines || (m.lines = rgLines(m, game.profile)), O = m.opts || (m.opts = rgOpts(game.profile));
  if (m.phase === 'show' && m.t >= (m.house ? 900 : RGT.talk)) { m.phase = 'talk'; m.line = 0; m.shown = 0; }
  else if (m.phase === 'show' && !m.house && m.t > 600 && (hit(...KEYS_BACK))) m.t = Math.max(m.t, RGT.white[1]);   // (Esc: on to the gate)
  if (m.phase === 'talk') { if (rgTalkStep(m, lines, dt)) { m.phase = 'choice'; m.cur = O.length - 1; } return; }   // (on 'Not yet': a tap too many never chooses for you)
  if (m.phase === 'choice') {
    const k = navInput(); if (k.l || k.u) m.cur = (m.cur + O.length - 1) % O.length; else if (k.r || k.d) m.cur = (m.cur + 1) % O.length;
    let pick = k.ok ? m.cur : -1;
    if (hit('KeyN') || k.back) pick = O.length - 1;
    for (let i = 0; i < O.length; i++) { const B = rgBtn(i, O.length); if (clicked(B.x, B.y, B.w, B.h)) { pick = i; mouse.click = false; } }
    const what = pick >= 0 && O[pick][0];
    if (what === 'walk') { m.phase = 'walk'; m.t0 = m.t; rgSound('walk'); }
    else if (what === 'raise') { m.phase = 'raise'; rgSound('ring'); }
    else if (what === 'no') { m.phase = 'no'; m.shown = 0; }
    return;
  }
  if (m.phase === 'raise') { m.no = m.no || { line: 0, shown: 0 }; if (rgTalkStep(m.no, [RG_TALK.raised], dt)) rgRaise(game); return; }
  if (m.phase === 'no') { m.no = m.no || { line: 0, shown: 0 }; if (rgTalkStep(m.no, [RG_TALK.no], dt)) rgDecline(game); return; }
  if (m.phase === 'walk') {
    // the hero walks up into the light; then all is white, and they wake at home
    const k = m.t - m.t0;
    p.dir = 0; if (p.anim !== 'walk') setAnim(p, 'walk', true); p.t = (p.t || 0) + dt;
    const gy = m.gy != null ? m.gy : p.y; p.y = Math.max(gy - 22, p.y - dt * 0.03);
    if (k > 1600) rgRegress(game);
  }
}
function rgDraw(game, m, now) {
  const w = game.world, p = w && w.player; if (!p) return;
  const t = m.t, foreY = m.y - Math.round((p.h || 28) * 0.85);
  // the gate stands where it touched, its foot a little behind the hero (the comment on the camera: rgCam)
  if (m.gx == null) { m.gx = Math.round(m.x); m.gy = Math.round(m.y - 14); }
  // the light from above warms the scene
  { const warm = m.house ? Math.min(1, t / 900) * 0.6 : Math.min(1, t / 900) * (t > RGT.white[3] ? 0.6 : 1);
    resetView(); ctx.save(); ctx.globalAlpha = 0.22 * warm; ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = '#ffe6a0'; ctx.fillRect(0, 0, VW, VH); ctx.restore(); }
  rgWorldView(w);
  try {
    // the gate (once the light has cleared, or at once when you come back to it)
    const gk = m.quick ? Math.min(1, t / 700) : m.house ? 1 : Math.max(0, Math.min(1, (t - RGT.white[1]) / 600));
    if (gk > 0) {
      const open = m.house ? 1 : Math.max(0, Math.min(1, (t - RGT.open[0]) / (RGT.open[1] - RGT.open[0])));
      rgPool(m.gx, m.gy - 2, 56, 12, 9);
      rgDrawDoor(m.gx, m.gy, open, 1, gk, now);
      // the hero before it, drawn again on top
      drawActor(p, now);
      const hk = m.house ? Math.min(1, t / 900) : Math.max(0, Math.min(1, (t - RGT.host[0]) / (RGT.host[1] - RGT.host[0])));
      if (hk > 0) rgHost(m.gx, m.gy, hk, now);
    }
    if (!m.house) {
      // the hand: the ring, down to the forehead, the touch, the ripples, then back up into the ring and gone
      for (const [fr, al, off] of rgHandAt(t)) rgHand(fr, m.x, foreY, al, off, RGH_FIRST_SCALE);
    }
  } finally { ctx.restore(); resetView(); }
  // the great light
  if (!m.house) {
    const [w0, w1, w2, w3] = RGT.white, k = t < w0 ? 0 : t < w1 ? (t - w0) / (w1 - w0) : t < w2 ? 1 : t < w3 ? 1 - (t - w2) / (w3 - w2) : 0;
    if (k > 0) { ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = '#fffdf2'; ctx.fillRect(0, 0, VW, VH); ctx.restore(); }
  }
  if (m.phase === 'walk') { const k = Math.min(1, (t - m.t0) / 1500); ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = '#fffdf2'; ctx.fillRect(0, 0, VW, VH); ctx.restore(); }
  // the goddess's words
  const lines = m.lines || rgLines(m, game.profile), O = m.opts || rgOpts(game.profile);
  if (m.phase === 'talk') rgSay('The Goddess', lines[m.line], Math.floor(m.shown), now);
  else if (m.phase === 'choice') rgSay('The Goddess', lines[lines.length - 1], 9999, now, O.map(o => o[1]), m.cur);
  else if (m.phase === 'raise') rgSay('The Goddess', RG_TALK.raised, Math.floor((m.no && m.no.shown) || 0), now);
  else if (m.phase === 'no') rgSay('The Goddess', RG_TALK.no, Math.floor((m.no && m.no.shown) || 0), now);
  else if (m.phase === 'show' && t > 700) text('Esc: skip', VW - 10, VH - 10, 'rgba(255,248,224,0.75)', 7, 'right');
}
// THE OFFER, AGAIN (2026-12-24, the user: "you decline the offer ever 2 days she will send a screen message saying the offer to regress
// is still on the table yes or no option if yes telephones player next to the door"): every two real days after a "Not yet", in a quiet
// moment out in the open. Yes sets you down beside the gate of light by your house; no, and she asks again in two days.
const REGR_ASK = { every: 2 * 864e5, calm: 4000 };
function rgAskTick(g, w, p, R) {
  if (R.askAt == null) R.askAt = Date.now();   // (declined before this came: she asks in the next quiet moment)
  if (Date.now() < R.askAt || g.levelFx || typeof zAsk !== 'function' || (typeof ZASK !== 'undefined' && ZASK.cur) || g.net) { REGR_ASK.t = 0; return; }
  const busy = p.duelLive || g.invChamp || g.omg || g.invOmen || p.driving || p.state !== 'free' || p.hp < p.maxHp * 0.6 || w.event || w.actors.some(a => (a.chasing || a.boss) && !a.dead && Math.hypot(a.x - p.x, a.y - p.y) < 320);
  if (busy) { REGR_ASK.t = 0; return; }
  const now = performance.now(); if (!REGR_ASK.t) { REGR_ASK.t = now; return; } if (now - REGR_ASK.t < REGR_ASK.calm) return;
  REGR_ASK.t = 0; R.askAt = Date.now() + REGR_ASK.every; g.save();
  zAsk({ title: 'THE GODDESS', name: lvCapNext(g.profile) ? '"My offer still stands: begin again, or climb higher."' : '"The offer to regress is still on the table."', nameCol: '#ffe9a8', lines: ['Yes takes you to the gate of light beside your house.', 'You still choose there. No: she asks again in 2 days.'],
    yes: 'YES', no: 'NOT YET', col: '#ffe9a8', onYes: () => rgToGate(g) });
}
function rgToGate(g) {
  const w = g.world, p = w && w.player; if (!w || !w.overworld || w.interior || !p) return;
  const G = rgHomeGate(), at = findOpen(w, G.x - 44, G.y + 10), R = rgOf(g.profile);
  w.rings.push({ x: p.x, y: p.y, r: 26, t: 0, col: '#ffe9a8' });
  for (const a of w.actors) if (a === p || (a.ally && a.owner === p) || a.heroPartner) { a.x = at.x + (a === p ? 0 : rand(-14, 14)); a.y = at.y + (a === p ? 0 : rand(4, 10)); a.vx = a.vy = 0; if (a.steps) a.steps = null; }
  p.dir = 1; p.lastGoodPos = { x: at.x, y: at.y }; R.away = true;
  w.flash = { t: 0, dur: 500, col: '#fff8e0' }; w.rings.push({ x: at.x, y: at.y, r: 30, t: 0, col: '#ffe9a8' });
  g.toast('The gate of light is right beside you: walk into it when you are ready', '#ffe9a8');
}
function rgDecline(game) {
  const pr = game.profile, R = rgOf(pr); R.seen = true; R.offer = true; R.asked = lvCap(pr); R.away = false; R.askAt = Date.now() + REGR_ASK.every;
  game.closeMenu();
  game.toast('The gate of light waits beside your house in Hearthvale: walk into it when you are ready', '#ffe9a8');
  game.save();
}
function rgRegress(game) {
  const pr = game.profile, R = rgOf(pr);
  R.keep = (R.keep || (R.n ? REGR.keep : 0)) + Math.max(0, (pr.lv || 1) - 1); R.n = (R.n || 0) + 1; R.asked = null; R.at = Date.now(); R.seen = true; R.offer = false;
  pr.lv = 1; pr.exp = 0;
  const newD = !hsOwned(pr, 'devour');
  if (newD) { pr.cards.push(makeHollowCard('devour')); const E = typeof lvEarned === 'function' ? lvEarned(pr) : null; if (E) E.devour = { at: Date.now(), by: 'regression', claimed: Date.now() }; }
  game.closeMenu();
  game.goTown('home');
  game.refreshPlayer();
  const w = game.world, p = w && w.player;
  if (p) { p.hp = p.maxHp; p.mp = p.maxMp; w.flash = { t: 0, dur: 1600, col: '#fffdf2' }; for (let k = 0; k < 3; k++) w.rings.push({ x: p.x, y: p.y, r: 30 + k * 18, t: -k * 160, col: k ? '#fff6c8' : '#ffd76a' }); floatText(w, p.x, p.y - 56, 'REGRESSION', '#ffe9a8', 12); }
  game.toast(newD ? 'Level 1 again, with all you had. DEVOUR is yours: put it in your level slot (LEVEL tab, key 4)' : `Level 1 again, with all your strength. Foes are ${rgFoeK(pr)} times as fierce now`, '#ffe9a8');
  if (typeof logAdd === 'function') logAdd(game, newD ? 'Regression: back to level 1, and the Devour card' : `Regression ${R.n}: back to level 1, foes x${rgFoeK(pr)}`, '#ffe08a');
  game.save();
}

// ---- THE SECOND 101: the King comes down
const RGK = { ring: 0, down: [700, 2600], talk: 2900 };
function rgKingUpdate(game, m, dt) {
  m.t += dt; rgCam(m, dt);
  const at = (k, ms, f) => { if (m.t >= ms && !m['s_' + k]) { m['s_' + k] = 1; f(); } };
  at('ring', 50, () => rgSound('ring')); at('king', RGK.down[1] - 300, () => rgSound('king'));
  if (m.phase === 'show' && m.t >= RGK.talk) { m.phase = 'talk'; m.line = 0; m.shown = 0; }
  if (m.phase === 'talk' && rgTalkStep(m, RG_TALK.king, dt)) { m.phase = 'card'; m.t1 = m.t; rgSound('gate'); }
  if (m.phase === 'card' && m.t - m.t1 > 2200) rgKingGive(game);
}
function rgKingDraw(game, m, now) {
  const w = game.world, p = w && w.player; if (!p) return;
  const t = m.t, kx = Math.round(m.x + 46), ky = Math.round(m.y - 4);
  rgWorldView(w);
  try {
    // the ring of light opens high above (the hand's ring, empty), and the King comes down through it
    const rk = Math.min(1, t / 600) * (m.phase === 'card' ? Math.max(0, 1 - (t - m.t1) / 1500) : 1);
    // (the sheet's ring sits 167 px over its anchor, 100 at the first 101's size: this hangs it about 60 px over the King's head,
    // the same size as the hand's ring, 2026-12-19)
    if (rk > 0) rgHand(0, kx, ky + 50 - Math.round(167 * (1 - RGH_FIRST_SCALE)), rk * 0.9, 0, RGH_FIRST_SCALE);
    const k = Math.max(0, Math.min(1, (t - RGK.down[0]) / (RGK.down[1] - RGK.down[0]))), e = 1 - (1 - k) ** 3;
    if (k > 0) { rgPool(kx, ky, 26, 7, 8 * e); rgKing(kx, ky - (1 - e) * 110, now, Math.min(1, k * 2)); }
    drawActor(p, now);
  } finally { ctx.restore(); resetView(); }
  if (m.phase === 'talk') rgSay('OmegaKingX, the King', RG_TALK.king[m.line], Math.floor(m.shown), now);
  // his card, held out over his head (the real card, as the collection draws it), then flying down to you
  if (m.phase === 'card') {
    if (!m.card) m.card = makeHollowCard('court');
    const k = Math.min(1, (t - m.t1) / 700), fly = Math.max(0, Math.min(1, (t - m.t1 - 1500) / 700));
    const h = 104 * (1 - fly * 0.85), wd = h * 0.66, x = VW / 2 - wd / 2, y = 34 + (1 - k) * 14 + fly * 150;
    ctx.save(); ctx.globalAlpha = Math.min(1, k * 1.5) * (1 - fly * 0.9);
    // its glow, dotted
    for (let yy = -14; yy < h + 14; yy += 2) for (let xx = -14; xx < wd + 14; xx += 2) { const d = Math.hypot((xx - wd / 2) / (wd / 2 + 14), (yy - h / 2) / (h / 2 + 14)); if (d < 1 && d > 0.55 && BY4[(yy >> 1) & 3][(xx >> 1) & 3] < (1 - d) * 30) { ctx.fillStyle = '#fff4c8'; ctx.fillRect(Math.round(x + xx), Math.round(y + yy), 2, 2); } }
    try { drawHollowMini(m.card, x, y, wd, h, now); } catch (e) {}
    ctx.restore();
    if (fly < 0.3) text(rgName('court', 'card').toUpperCase(), VW / 2, 22, '#ffe08a', 11);
  }
}
function rgKingGive(game) {
  const pr = game.profile, R = rgOf(pr); R.king = Date.now();
  if (!hsOwned(pr, 'court')) { pr.cards.push(makeHollowCard('court')); const E = typeof lvEarned === 'function' ? lvEarned(pr) : null; if (E) E.court = { at: Date.now(), by: 'regression', claimed: Date.now() }; }
  game.closeMenu();
  const w = game.world, p = w && w.player;
  if (p) { w.flash = { t: 0, dur: 900, col: '#fff6c8' }; for (let k = 0; k < 3; k++) w.rings.push({ x: p.x, y: p.y, r: 30 + k * 18, t: -k * 140, col: k ? '#fff6c8' : '#ffd76a' }); }
  game.toast(`${rgName('court', 'card')} is yours: a level card for your level slot (LEVEL tab, key 4)`, '#ffe08a');
  if (typeof logAdd === 'function') logAdd(game, `The King gave you his card: ${rgName('court', 'card')}`, '#ffe08a');
  game.save();
}
MAIN_MENU_UPDATE.regress = (g, m, dt) => rgUpdate(g, m, dt);
MAIN_MENU_DRAW.regress = (g, m, now) => rgDraw(g, m, now);
MAIN_MENU_UPDATE.rgking = (g, m, dt) => rgKingUpdate(g, m, dt);
MAIN_MENU_DRAW.rgking = (g, m, now) => rgKingDraw(g, m, now);

// ---- when they happen: in the world, out of doors, nothing else open, playing on your own or hosting
{
  const base = stepWorld;
  stepWorld = (w, dt, inputFor) => {
    const r = base(w, dt, inputFor);
    try {
      const g = window.GAME, pr = g && g.profile;
      if (!g || !pr || g.scene !== 'world' || g.menu || w !== g.world || (g.net && g.net.role === 'guest') || w.interior) return r;
      const p = w.player; if (!p || p.dead || p.state === 'air' || w.rift || w.cave) return r;
      const R = rgOf(pr), now = performance.now();
      const king = (pr.lv || 1) >= MAX_LV && R.n && !R.king, ask = (pr.lv || 1) >= lvCap(pr) && R.asked !== lvCap(pr);
      if (king || ask) {
        // (a moment after the level-up's own light)
        if (!REGR.dueAt || REGR.dueAt > now + 4000) REGR.dueAt = now + 1800;
        // (2026-12-19: the LEVEL UP banner, 3 s, was still on screen as the hand came down: the user said fix it. While it shows,
        // the hand waits, and comes 0.7 s after it has gone)
        if (g.levelFx) REGR.dueAt = Math.max(REGR.dueAt, now + 700);
        if (now >= REGR.dueAt && !w.actors.some(a => a.invader && !a.dead)) { REGR.dueAt = 0; if (king) rgOpen(g, 'king'); else rgOpen(g, 'first', R.seen ? { house: true, quick: true } : null); }
        return r;
      }
      // the gate beside your house
      if (R.offer && w.overworld) {
        rgAskTick(g, w, p, R);
        const G = rgHomeGate(), d = Math.hypot(p.x - G.x, (p.y - G.y) * 1.6);
        if (d > 34) R.away = true;
        else if (d < 12 && R.away) { R.away = false; rgOpen(g, 'first', { house: true, gx: G.x, gy: G.y, phase: 'show' }); }
      }
    } catch (e) { console.warn('regression event', e); }
    return r;
  };
}
// the gate standing at home, depth-sorted with everyone
{
  const base = drawSideShrines;
  drawSideShrines = (w, now, items) => {
    const r = base(w, now, items);
    try {
      const g = window.GAME, pr = g && g.profile;
      if (pr && pr.regress && pr.regress.offer && w.overworld && !w.interior && !(g.menu && g.menu.type === 'regress')) {
        const G = rgHomeGate(), draw = () => { rgPool(G.x, G.y - 2, 40, 9, 7); rgDrawDoor(G.x, G.y, 1, 1, 1, now); };
        if (items) items.push({ y: G.y - 4, draw }); else draw();
      }
    } catch (e) {}
    return r;
  };
}

// ---------------------------------------------------------------- the Soul Altar, the letters, the safety re-send
if (typeof SALT === 'object') { SALT.order.push('devour', 'court'); SALT.short.devour = 'Devour'; SALT.short.court = 'Court'; }
if (typeof LVMAIL === 'object') { LVMAIL.from.devour = 'The goddess'; LVMAIL.from.court = 'OmegaKingX, the King'; }
if (typeof LV_RULES === 'object') { LV_RULES.devour = pr => rgOn(pr); LV_RULES.court = pr => !!(pr.regress && pr.regress.king); }
if (typeof soulAltarPaths === 'function') {
  const base = soulAltarPaths;
  soulAltarPaths = pr => {
    const out = base(pr), R = pr.regress || {}, top = lvPeak(pr) >= MAX_LV, oD = hsOwned(pr, 'devour'), oC = hsOwned(pr, 'court');
    out.devour = { open: true, how: `Reach level ${MAX_LV} and walk through the gate of light: Regression, back to level 1 with all you have`,
      steps: [[top, `Reach level ${MAX_LV}`], [!!R.n || oD, 'Walk through the gate'], [oD, 'Devour is yours']],
      line: oD ? 'yours' : top ? 'the gate waits' : `Lv ${Math.min(pr.lv || 1, MAX_LV)} / ${MAX_LV}`, f: oD ? 1 : top ? 0.9 : 0.8 * Math.min(1, (pr.lv || 1) / MAX_LV) };
    const lv2 = R.n ? Math.min(pr.lv || 1, MAX_LV) : 0;
    out.court = { open: !!R.n || oC, how: `After Regression, reach level ${MAX_LV} a second time: the King comes down with his card`,
      steps: [[!!R.n, 'Regress'], [!!R.n && (pr.lv || 1) >= MAX_LV, `Reach level ${MAX_LV} again`], [oC, 'The King gives you his card']],
      line: oC ? 'yours' : R.n ? `Lv ${lv2} / ${MAX_LV}` : 'secret', f: oC ? 1 : R.n ? 0.8 * lv2 / MAX_LV : 0 };
    return out;
  };
}

;
// ==== js/goldspark.js ====
'use strict';
// THE GOLDSPARK SET (2026-12-28, the user: "exclusive spark weapons that enhance the spark slashes damage or effects, make it a full set, we are
// going to need to do some redesign on some already existing gears and just make them all gold"; ABYSS_PLAN.md G1). Six gold pieces sold only on
// the Abyss Tower's merchant floors, for Abyssal Jewels. Their looks are the game's own best pieces in gold (tools/make_abyss_icons.py ->
// assets/icons_gold.png); the weapon is one of your class. A piece is Rank SSS+ and Masterwork (g.gs = 1, g.set = 'gold'), comes locked, and is
// never traded, broken, combined or dyed. What it does for the sparks is read in goldcards.js skMods. The set is kept out of the list of sets
// (not enumerable), so no drop, forge, attune, dye or rival can roll it.
const GOLD_BASE = 30000, GOLD_CELL = { head: 0, body: 1, boots: 2, accessory: 3, trinket: 4, weapon0: 5, weapon1: 6, weapon2: 7, weapon3: 8, shard: 9, jewel: 10 };
const goldIcon = k => GOLD_BASE + GOLD_CELL[k];
D.icons.gold = { img: 'assets/icons_gold.png', frames: Object.values(GOLD_CELL).map(i => [i * 18, 0, 18, 18]) };
{ const base = iconCentered; iconCentered = (kind, idx, ...r) => (kind === 'items' && idx >= GOLD_BASE && idx < GOLD_BASE + 100 ? base('gold', idx - GOLD_BASE, ...r) : base(kind, idx, ...r)); }
{ const base = icon; icon = (kind, idx, x, y, s = 1) => (kind === 'items' && idx >= GOLD_BASE && idx < GOLD_BASE + 100 ? base('gold', idx - GOLD_BASE, x, y, s * 16 / 18) : base(kind, idx, x, y, s)); }
const GSP = {
  col: '#ffd23f', order: ['weapon', 'head', 'body', 'boots', 'accessory', 'trinket'],
  name: { head: 'Goldspark Crown', body: 'Goldspark Plate', boots: 'Goldspark Boots', accessory: 'Goldspark Ring', trinket: 'Goldspark Amulet' },
  fx: {
    weapon: 'Z DAMAGE is 25% stronger',
    head: 'Your spark chain lasts half a second longer',
    body: 'A full Z gives you a shield worth 8% of your HP',
    boots: 'Each spark makes you a little faster, up to 15%',
    accessory: '+12 critical chance while a spark chain is running',
    trinket: 'Your Z is full at 9 sparks, not 10',
  },
  set: ['10% more cuts', 'the cuts leave a golden burn', 'the finisher reaches 4 more foes and hits bosses a third harder'],
};
Object.defineProperty(GEAR_SETS, 'gold', { enumerable: false, value: { name: 'Goldspark', col: GSP.col, steps: [] } });
// (its steps are for the sparks, not passives)
setPassives = pr => {
  const out = [], W = wornSets(pr);
  for (const id in W) GEAR_SET.at.forEach((need, i) => { const p = GEAR_SETS[id] && GEAR_SETS[id].steps[i]; if (p && W[id].n >= need) out.push({ id: p, tier: Math.max(1, W[id].low - 1), mul: 1 }); });
  return out;
};
{ const base = setLine; setLine = (pr, id) => { if (id !== 'gold') return base(pr, id); const n = (wornSets(pr).gold || { n: 0 }).n; return `Goldspark ${n}/6: ${GSP.set.map((s, i) => `${GEAR_SET.at[i]} ${s}${n >= GEAR_SET.at[i] ? ' ✔' : ''}`).join(' · ')}`; }; }
{ const base = gearLines; gearLines = g => (g && g.gs ? [GSP.fx[g.slot], ...base(g)] : base(g)); }
// what a hero wears of it: { weapon: true, …, n } (a broken piece gives nothing till a Smith mends it)
function gsWorn(pr) {
  const out = { n: 0 }; if (!pr || !pr.eq) return out;
  for (const s of GEAR_SLOTS) { const g = (pr.gear || []).find(x => x.uid === pr.eq[s]); if (g && g.gs && !(typeof gearBroken === 'function' && gearBroken(g))) { out[s] = true; out.n++; } }
  return out;
}
const gsHas = (pr, slot) => [...(pr.gear || []), ...((pr.storage || {}).gear || [])].find(g => g && g.gs && g.slot === slot && (slot !== 'weapon' || g.cls === pr.cls));
const gsIcon = (slot, cls) => goldIcon(slot === 'weapon' ? 'weapon' + (Z2_WEAPON_LINE[cls] || 0) : slot);
const gsName = (slot, cls) => GSP.name[slot] || `Goldspark ${CLASSES[cls].weapon}`;
// (2026-12-28, the user: "make those gears the highest you can obtain for that part of the set"): no rolls. A piece carries all six stats, each above
// the best any other piece of its slot can ever reach (measured over 20,000 top rolls, Masterwork, honed, and the special weapons' extra on top:
// a perfect Legend's or Foundry weapon), and four fixed passives at full rank, where others hold three or four at a lower one. Honed
// already, and reforged to +5 with five perfect strikes (townlife.js FORGE), so the Smith can't lift another piece past it.
const GSP_BEST = {
  weapon: { atk: 130, hp: 180, def: 16, crit: 14, mp: 80, spd: 18 }, head: { hp: 235, def: 24, atk: 34, crit: 14, mp: 80, spd: 18 }, body: { hp: 415, def: 34, atk: 34, crit: 14, mp: 80, spd: 18 },
  boots: { spd: 37, def: 16, hp: 180, atk: 34, crit: 14, mp: 80 }, accessory: { crit: 45, mp: 130, hp: 180, atk: 34, def: 16, spd: 18 }, trinket: { atk: 48, mp: 105, hp: 180, crit: 14, def: 16, spd: 18 } };
const GSP_PASS = { weapon: ['brutal', 'frenzy', 'crit', 'vamp'], head: ['hide', 'barrier', 'crit', 'unstop'], body: ['hide', 'barrier', 'thorns', 'vamp'], boots: ['swift', 'evade', 'frenzy', 'unstop'], accessory: ['crit', 'brutal', 'frenzy', 'last'], trinket: ['brutal', 'burst', 'vamp', 'crit'] };
function makeGoldspark(slot, cls) {
  const F = typeof FORGE === 'object' ? FORGE : { max: 5, boost: 0.08 }, sn = typeof rsNow === 'function' ? rsNow() : 0, k = Math.pow(1 + F.boost * 2, F.max) * 1.02 * (1 + sn * AB.renew), st = {}; for (const a in GSP_BEST[slot]) st[a] = Math.ceil(GSP_BEST[slot][a] * k);
  const g = { uid: uid(), slot, tier: 9, stats: st, plus: F.max, q: 3, honed: true, set: 'gold', gs: 1, sn, bonus: GSP_PASS[slot].map(id => ({ id, tier: 9, mul: 1 })), icon: gsIcon(slot, cls), name: gsName(slot, cls) };
  if (slot === 'weapon') { g.look = 9; g.cls = cls; } return g;
}
// (2026-12-28, the user: "the gear is best for the season"): g.sn is the season a piece was made in. A new season's are a step stronger (AB.renew), and
// the Goldsmith lifts an old piece to them: its stats only, so it stays worn, locked and in its place
function gsRenew(game, g) { const N = makeGoldspark(g.slot, g.cls == null ? game.profile.cls : g.cls); Object.assign(g, { stats: N.stats, bonus: N.bonus, sn: N.sn, q: 3, plus: N.plus }); if (game.refreshPlayer) game.refreshPlayer(); return g; }
function gsGive(game, slot) {
  const pr = game.profile, g = makeGoldspark(slot, pr.cls); pr.gear.push(g); pr.gearLock = pr.gearLock || []; pr.gearLock.push(g.uid); return g;
}
// the weapon shines gold in the hand
{ const base = makePlayerActor; makePlayerActor = (profile, ...r) => {
  const a = base(profile, ...r); Object.defineProperty(a, 'skp', { value: profile, writable: true, enumerable: false, configurable: true });
  try { if (a.banks && a.banks.weapon && !a.banks.glow && gsWorn(profile).weapon) a.banks = Object.assign({}, a.banks, { glow: 'sepia(1) saturate(3.2) hue-rotate(-6deg) brightness(1.15) drop-shadow(0 0 1.5px #ffd23f)' }); } catch (e) {}
  return a;
}; }

;
// ==== js/goldcards.js ====
'use strict';
// THE THREE GOLD LEVEL CARDS (2026-12-28, the user: "the first ever gold level cards, focuses on hitting alot to enhance the Zspark, 3 new level
// card will be focused on enhancing damage or adding effects to spark"; ABYSS_PLAN.md C1 C2 C3). Sold by the goddess on the Abyss Tower's merchant
// floors for Abyssal Jewels. Each changes what a spark chain does while it sits in the level slot, and its cast (key 4) turns that up for some seconds.
//   gcuts THE THOUSAND CUTS: every spark adds cuts, every 5th hit lands a free one  cast: a second cut follows each hit, then the marks burst
//   gecho THE GOLDEN ECHO: after Z DAMAGE the cuts jump on, or back to a lone foe   cast: a bell's ring; a spark on one foe in it is on all of them
//   gendz THE ENDLESS Z: the Z fills again behind the first, three in all          cast: the chain can't end, three Zs light up and drop on the foe
// (2026-12-30, round two: the casts, their pictures, the small passives and the Layer and Ki twists are in goldcast.js, loaded after zspark.js)
// Also here: skMods, everything that makes a hero's sparks better (these cards, the Goldspark gear, the dog, the tower's blessings), for zspark.js.
const GOLDC = {
  order: ['gcuts', 'gecho', 'gendz'],
  gcuts: { z: 0, sp: 'gdcuts', name: 'The Thousand Cuts', short: 'Thousand Cuts', col: '#ff9a4a', el: 'fire', sig: 'frenzy', trait: 'Sharp Edge', what: 'more cuts for every spark, free cuts', ms: E => (E >= 5 ? 7000 : 5000), notes: [659, 784, 988] },
  gecho: { z: 1, sp: 'gdecho', name: 'The Golden Echo', short: 'Golden Echo', col: '#6ac8ff', el: 'holy', sig: 'crit', trait: 'Ripple', what: 'Z DAMAGE echoes on', ms: E => (E >= 5 ? 7000 : 6000), notes: [523, 784, 1047] },
  gendz: { z: 0.5, sp: 'gdendz', name: 'The Endless Z', short: 'Endless Z', col: '#c890ff', el: 'dark', sig: 'brutal', trait: 'No Last Page', what: 'the Z fills again and again', ms: E => (E >= 5 ? 7000 : 5000), notes: [440, 659, 880] },
  cd: 30000, mp: 30, ring: 125,   // (z: how much stronger Z DAMAGE is from level 1)
};
{
  const DESC = {
    gcuts: ['For 5 s a second cut follows every hit; then all the marks burst open', 'Thousand Cuts: a second cut follows every hit.'],
    gecho: ['A golden ring rings like a bell for 6 s: its waves strike, and a spark on one foe inside is on all of them', 'Golden Echo: a ring that shares your sparks with every foe in it.'],
    gendz: ['For 5 s your chain cannot end; your hits light three Zs, then they drop on the foe', 'Endless Z: your hits light three Zs that drop on the foe.'],
  };
  const copy = (F, to) => JSON.parse(JSON.stringify(F).split('_chain_').join(`_${to}_`));
  for (const th of GOLDC.order) {
    const C = GOLDC[th];
    SPECIES[C.sp] = { name: C.name, raid: true, hp: 400, dmg: 30, spd: 30, sig: C.sig, trait: C.trait, spell: { n: C.name, a: 'nova', el: C.el, fx: FX.HOLY, icon: 31, sx: C.sp, mp: GOLDC.mp, cd: GOLDC.cd, always: true, d: DESC[th][0], short: DESC[th][1] } };
    HS_NAMES[th] = C.name; HS_SHORT[th] = C.short; HS_SPECIES[th] = C.sp;
    HS_INK[th] = { top: '#fff6c8', mid: '#ffcf3a', line: '#2a1600' };
    HS_PANEL[th] = { edge: ['#140a00', '#fff0a0', '#ffcf3a', C.col, '#241400'], fill: '#1c1206' };
    HS_FOOT[th] = () => C.what;
    HS_FRAMES[th] = copy(HS_FRAMES.chain, th); HS_FRAMES[th].big.ink = '#fff4d0'; HS_FRAMES[th].big.soft = '#f0d890';
    for (const z of ['card', 'mini']) { const A = `assets/${z}_frame_chain_pixel.png`, B = `assets/${z}_frame_${th}_pixel.png`; if (HS_HOLE[A]) HS_HOLE[B] = HS_HOLE[A].slice(); if (HS_BAR[A]) HS_BAR[B] = HS_BAR[A].slice(); }
    if (typeof LCAST === 'object') LCAST.theme[th] = { col: '#ffd23f', light: '#fff4c8', notes: C.notes };
    if (typeof LCOMBO === 'object') LCOMBO.ki[th] = 25;
    if (typeof SALT === 'object') { SALT.order.push(th); SALT.short[th] = C.short; }
    if (typeof LVMAIL === 'object') LVMAIL.from[th] = 'The goddess of the Abyss';
  }
}
setTimeout(function gdArt() { let ok = true; for (const th of GOLDC.order) { const sp = GOLDC[th].sp; if (!D.monsters[sp]) { if (D.monsters['024']) D.monsters[sp] = D.monsters['024']; else ok = false; } } if (!ok) setTimeout(gdArt, 400); }, 0);
setTimeout(function gdLvb() { if (typeof LVB !== 'object') { setTimeout(gdLvb, 300); return; } for (const th of GOLDC.order) { LVB.dps[th] = 0.6; LVB.bonus[th] = ['Golden edge', { gcuts: 'always on: Z DAMAGE +2% for each level after 1', gecho: 'always on: Z DAMAGE x2, +2% for each level', gendz: 'always on: Z DAMAGE +50%, +2% for each level' }[th]]; const S = HS_POWER_SETS[th], B = LVB.bonus[th]; if (S && !S.some(r => r[1] === B[0])) S.unshift([1, B[0], B[1], null, 0]); } }, 0);
// (2026-12-30: the Soul Altar had no path for these three, so its page threw an error on every frame from the first one on)
if (typeof soulAltarPaths === 'function') { const base = soulAltarPaths; soulAltarPaths = pr => { const out = base(pr);
  for (const th of GOLDC.order) { const o = hsOwned(pr, th); out[th] = { open: true, how: 'Sold by the goddess on the merchant floors of the Abyss Tower, for Abyssal Jewels', steps: [[o, 'Buy it from her with Abyssal Jewels']], line: o ? 'yours' : 'waiting in the Abyss Tower', f: o ? 1 : 0 }; }
  return out; }; }
// (each level's gift, by the old wake levels 1, 3, 5, 7, 10: lvbalance.js moves them to levels 1 to 5)
// (one line on the card's back holds about 46 letters)
HS_LADDERS.gcuts = [[1, 'More and more'], [3, 'Sharper'], [5, 'Longer hands'], [7, 'Quick blade'], [10, 'A thousand']];
HS_POWER_SETS.gcuts = [
  [1, 'More and more', 'every spark +5 cuts; every 5th hit a free cut', null, 0], [1, 'Key 4', '5 s: a second cut on each hit, then a burst', null, 0],
  [3, 'Sharper', 'Z DAMAGE is 10% stronger', null, 0], [5, 'Longer hands', 'its cast lasts 7 s', null, 0], [7, 'Quick blade', '8 cuts a spark, a free cut every 4th hit', null, 0], [10, 'A thousand', 'up to three times as many cuts', null, 0]];
HS_LADDERS.gecho = [[1, 'Echo'], [3, 'Clear tone'], [5, 'Long ring'], [7, 'Five voices'], [10, 'Loud echo']];
HS_POWER_SETS.gecho = [
  [1, 'Echo', 'jumps to 3 foes at 40%; alone, it comes back', null, 0], [1, 'Key 4', '6 s: a ring that strikes and shares sparks', null, 0],
  [3, 'Clear tone', 'Z DAMAGE is 10% stronger', null, 0], [5, 'Long ring', 'the ring stays 7 s', null, 0], [7, 'Five voices', 'the cuts jump to 5 foes', null, 0], [10, 'Loud echo', 'the echo hits at 60% strength', null, 0]];
HS_LADDERS.gendz = [[1, 'Again'], [3, 'Deep ink'], [5, 'Unbroken'], [7, 'Second wind'], [10, 'No last page']];
HS_POWER_SETS.gendz = [
  [1, 'Again', '3 fast Zs, 50% more each; all full: they hit', null, 0], [1, 'Key 4', '5 s: hits light three Zs, then they drop', null, 0],
  [3, 'Deep ink', 'Z DAMAGE is 10% stronger', null, 0], [5, 'Unbroken', 'its cast lasts 7 s', null, 0], [7, 'Second wind', 'each new Z heals 3% of your HP', null, 0], [10, 'No last page', 'each Z is 70% more, the drops hit harder', null, 0]];
{ const base = cardSpell; cardSpell = c => { const s = base(c); if (!s || !c || !c.hl) return s; const C = GOLDC[hsTheme(c)]; if (C && C.sp === c.sp) { s.name = C.name; s.el = C.el; s.cd = GOLDC.cd; } return s; }; }
{ const base = cardPassives; cardPassives = c => {
  const th = c && GOLDC.order.find(t => GOLDC[t].sp === c.sp), set = th && GKP[th];
  return set ? set.map(([id, trait]) => ({ id, tier: c.tier, mul: 1.2, trait })).concat(base(c).filter(p => p.eng)) : base(c);
}; }

// ---- the casts. What is running is kept per hero (yours apart from the hero object, which is made again whenever your stats change)
const GDK = {}, gdKey = h => (window.GAME && GAME.world && h === GAME.world.player ? GDK : h);
const gdOn = (h, th) => { const G = h && gdKey(h).goldK; return !!G && G.th === th && G.t < G.dur && !G.over && (!G.mine || G.w === GAME.world); };   // (it ends with the place it was cast in)
{
  const base = castSpell;
  castSpell = (world, a, sp, link, boost) => {
    const th = sp && GOLDC.order.find(t => GOLDC[t].sp === sp.sx); if (!th) return base(world, a, sp, link, boost);
    gkCast(world, a, th, sp.hlv || 1); a.castLen = 420;   // (goldcast.js)
    world.spellName = { str: GOLDC[th].name.toUpperCase(), col: '#ffd23f', t: 2000, team: a.team, big: true };
    if (sp.hlv && typeof lcSpectacle === 'function' && typeof LCAST === 'object' && !LCAST.echo && window.GAME && GAME.world && a === GAME.world.player && !a.dead) {
      try { lcSpectacle(world, a, sp); if (LCAST.mode && typeof lcCombo === 'function') lcCombo(world, a, sp, LCAST.mode); } catch (e) { console.warn('levelcast', e); }
    }
  };
}
// ---- EVERYTHING THAT MAKES A HERO'S SPARKS BETTER, added up (zspark.js SK0 tells what each part is)
function skMods(world, h) {
  const pr = h.skp || (window.GAME && GAME.world && h === GAME.world.player ? GAME.profile : null), S = Object.assign({}, SK0); if (!pr) return S;
  let dmg = 1;
  const c = typeof lvCard === 'function' ? lvCard(pr) : null, th = c && hsTheme(c);
  if (GOLDC[th] && GOLDC.order.includes(th)) {
    const L = c.hl.lv || 1, E = typeof lvEff === 'function' ? lvEff(L) : L; dmg += GOLDC[th].z + 0.02 * (L - 1) + (E >= 3 ? 0.1 : 0);
    if (th === 'gcuts') { S.extra = E >= 7 ? 8 : 5; S.most = E >= 10 ? 3 : 2; S.nth = E >= 7 ? 4 : 5; S.nthK = 0.4; }
    else if (th === 'gecho') { S.echo = E >= 7 ? 5 : 3; S.echoK = E >= 10 ? 0.6 : 0.4; }
    else { S.zs = 3; S.fast = true; S.more = E >= 10 ? 0.7 : 0.5; S.refill = E >= 7 ? 0.03 : 0; }
  }
  const W = gsWorn(pr);
  if (W.n) {
    if (W.weapon) dmg += 0.25; if (W.head) S.end += 500; if (W.body) S.shield += 0.08; if (W.boots) S.run = 0.015; if (W.accessory) S.crit += 12; if (W.trinket) S.full -= 1;
    if (W.n >= 2) S.cuts += 0.1; if (W.n >= 4) S.burn = 0.15; if (W.n >= 6) { S.foes += 4; S.cap *= 4 / 3; }
  }
  if (typeof petSpark === 'function') dmg += petSpark(pr, S);   // (the dog's Spark tree: pet.js)
  const B = world && world.rift && world.rift.tower && world.rift.bl;   // (the tower's blessings: abyss.js)
  if (B) { if (abHas(world, 'quick')) S.full -= 2; if (abHas(world, 'sharp')) dmg += 0.3; }
  S.full = Math.max(5, S.full); S.dmg = dmg; return S;
}
// a new spark
function skSpark(world, h, C, def, S) {
  if (S.extra && C.win < 0) C.extra = Math.min(Math.round(ZSP.cuts[0] * S.cuts * (S.most - 1)), C.extra + S.extra);   // (from the first spark on; zspark.js zsMore goes on from the full Z)
  if (S.fast && C.win >= 0 && C.zs < S.zs) C.over = Math.min(S.full - 1, C.over + 1);   // (the next Zs fill twice as fast)
  if (S.fast && C.win >= 0 && C.zs >= S.zs && !gdOn(h, 'gendz')) C.left = 0;   // (all of them full: they strike at once and the chain starts again)
  if (S.run) { h.skRun = Math.min(10, (h.skRun || 0) + 1) ; h.skRunK = S.run; h.skRunT = 1800; }
  if (gdOn(h, 'gecho')) for (const o of enemiesOf(world, h)) {   // (the ring: what one foe in it takes, they all do)
    if (o === def || !zsLive(o) || o.animalBody || o.ward || o.devGod || Math.hypot(o.x - h.x, (o.y - h.y) / 0.62) > gkRing(h)) continue;
    let F = C.foes.get(o); if (!F) C.foes.set(o, F = { q: [], sum: 0, hits: 0, sp: false, at: -1e9 }); if (!F.sp) { F.sp = true; world.rings.push({ x: o.x, y: o.y, r: 12, t: 0, col: '#ffd23f' }); }
  }
  if (S.howl && C.win < 0) {   // ABYSSAL HOWL (the dog, Lv 250): once a fight the Z is full at once
    const K = gdKey(h), now = performance.now(), d = now >= (K.howlAt || 0) && world.actors.find(a => a.pet && !a.dead && a.owner && (a.owner === h || critHero(a) === h) && a.petLv >= 250);
    if (d) { K.howlAt = now + 60000; C.n[C.last] = S.full; zsFull(world, h, C, C.last); world.rings.push({ x: d.x, y: d.y, r: 60, t: 0, col: '#c890ff' }, { x: d.x, y: d.y, r: 36, t: -120, col: '#ffd23f' }); floatText(world, d.x, d.y - 26, 'AWOOO!', '#ffd23f', 9); }
  }
}
// the Z is full
function skFull(world, h, C, S) { if (S.shield > 0 && !h.dead) { const n = Math.round(h.maxHp * S.shield); h.shield = Math.max(h.shield || 0, n); if (typeof abNote === 'function') abNote('shield'); } }

// ---- THE CARDS' WINDOWS: the game's own Z in gold over a dark ground, in the card's own colour, alive on the big card and still on the small one
function gdScene(th, X, Y, a, W, H, now, still) {
  const C = GOLDC[th], key = th + W + 'x' + H; let bg = (gdScene.bg = gdScene.bg || {})[key];
  if (!bg) {   // four dark bands, dotted into one another, with a glow of the card's colour in the middle
    bg = gdScene.bg[key] = document.createElement('canvas'); bg.width = W; bg.height = H; const g = bg.getContext('2d'), band = ['#0e0804', '#1a0f06', '#271708', '#36200a'], halo = [0.24, 0.4, 0.58].map(k => zsMix('#1a0f06', C.col, k)), hr = Math.min(W, H) * 0.7;
    for (let y = 0; y < H; y++) { const f = y / H * 4, b = Math.floor(f), k = f - b; for (let x = 0; x < W; x++) {
      const d = Math.hypot((x - W / 2) / 1.3, y - H / 2) / hr, t = BY4[y & 3][x & 3] / 16; let col = null; if (d < 1) { const lv = (1 - d) * 3 + t * 0.9 - 0.5; if (lv >= 0) col = halo[Math.min(2, Math.floor(lv))]; }
      g.fillStyle = col || band[Math.min(3, b + (BY4[y & 3][x & 3] < k * 16 ? 1 : 0))]; g.fillRect(x, y, 1, 1); } }
  }
  const A = zsArt(1), put = (cv0, x, y, w, h, al = 1) => { ctx.globalAlpha = al; ctx.drawImage(cv0, Math.round(X + x * a), Math.round(Y + y * a), Math.round(w * a), Math.round(h * a)); };
  ctx.save(); ctx.imageSmoothingEnabled = false; put(bg, 0, 0, W, H);
  const k = Math.max(1, Math.floor(H / 34)), S = ZS_W * k, cx = W / 2, cy = H / 2, z = (x, y, q, fill, al) => { const s = ZS_W * q; put(A.empty, x - s / 2, y - s / 2, s, s, al); if (fill > 0) { const top = fill >= 1 ? 0 : ZS_PAD + Math.round((1 - fill) * ZS_S); ctx.globalAlpha = al; ctx.drawImage(A.full, 0, top, ZS_W, ZS_W - top, Math.round(X + (x - s / 2) * a), Math.round(Y + (y - s / 2 + top * q) * a), Math.round(s * a), Math.round((ZS_W - top) * q * a)); } };
  const cut = (i, u) => { const P = zsCut(A, 1, i % ZS_WAYS, Math.min(ZS_RUN - 1, Math.floor(u * ZS_RUN)), i % 4 === 0), q = k / 2, x = cx + (zsRnd(i * 3.3) - 0.5) * W * 0.62, y = cy + (zsRnd(i * 7.1 + 2) - 0.5) * H * 0.5; put(P.c, x + P.x * q, y + P.y * q, P.c.width * q, P.c.height * q); };
  if (th === 'gcuts') {
    z(cx, cy, k, 1, 1);
    if (still) for (const [i, u] of [[4, 0.45], [9, 0.4], [14, 0.5], [19, 0.35], [23, 0.45]]) cut(i, u);
    else for (let j = 0; j < 6; j++) { const q = now / 420 + j / 6; cut(Math.floor(q) * 6 + j, q % 1); }
  } else if (th === 'gecho') {
    const u = still ? 0.55 : now % 3200 / 3200, sm = Math.max(1, k - 1), at = [[-0.33, 0.06], [0.33, 0.06], [0, -0.32]];
    for (let r = 0; r < 3; r++) { const v = u * 1.6 - r * 0.16; if (v <= 0 || v >= 1) continue; const R = v * W * 0.55; ctx.globalAlpha = 1 - v; for (let i = 0; i < 90; i++) { const an = i / 90 * Math.PI * 2; ctx.fillStyle = i % 3 ? '#ffd23f' : C.col; const px = X + (cx + Math.cos(an) * R) * a, py = Y + (cy + H * 0.12 + Math.sin(an) * R * 0.6) * a; ctx.fillRect(Math.round(px), Math.round(py), Math.max(1, Math.round(a)), Math.max(1, Math.round(a))); } }
    at.forEach(([dx, dy], i) => { const v = clamp((u - 0.3 - i * 0.08) / 0.12, 0, 1) * clamp((1 - u) / 0.12, 0, 1); if (v > 0) z(cx + dx * W, cy + dy * H + H * 0.1, sm * (W < 60 ? 0.75 : 1), 1, v * 0.85); });
    z(cx, cy + H * 0.12, k, 1, 1);
  } else {
    const u = still ? 2.6 : now % 5200 / 1400, n = Math.min(3, Math.floor(u)), f = u - Math.floor(u), o = Math.round(W * 0.15);
    for (let i = 2; i >= 0; i--) z(cx - o + i * o, cy + (1 - i) * H * 0.13, k, i < n ? 1 : i === n ? f : 0, 1);
  }
  ctx.restore();
}
{
  const base = hsPortrait;
  hsPortrait = (F, P, cx, cy, rx, ry, k, now, c) => {
    const th = hsTheme(c); if (!GOLDC.order.includes(th)) return base(F, P, cx, cy, rx, ry, k, now, c); if (!F.win) return;
    const s = k / F.grid, x = cx - F.port[0] * s, y = cy - F.port[1] * s, [w0, h0, w1, h1] = F.win, X = x + w0 * k, Y = y + h0 * k;
    ctx.save(); ctx.beginPath(); ctx.rect(X, Y, (w1 - w0) * k, (h1 - h0) * k); ctx.clip();
    try { gdScene(th, X, Y, k, w1 - w0, h1 - h0, now || performance.now(), /mini_frame/.test(F.src || '')); } catch (e) { console.warn('gdScene', e); }
    ctx.restore();
  };
}

;
// ==== js/lvreveal.js ====
'use strict';
// A NEW LEVEL CARD SHOWS UP LIKE A PUZZLE PIECE (2026-12-19, the user: "all level cards obtained should show up the same way a puzzle
// piece shows up and that animation"). puzzle.js's pop-up B, the Kirby fly-in, now plays for every level card the moment it is
// yours, however it came (a letter taken out of the mailbox, the gate, the King, the forge, the altar...):
//   the world dims a little; the card pops up in the middle with a soft chime and rests there, bobbing, in twinkles, a small card
//   under it naming it; then it floats in an arc, shrinking, trailing little lights, to the LEVEL SLOT left of the spell bar, and
//   plops into it (a squash, a ring of sparkles, a three-note chime, four for the first level card you ever had).
// If your level slot is empty, the new card is put in it; if another card is there, it stays, and the card under the pop-up says
// so (the new one is on the LEVEL tab).
// It waits as the puzzle piece does (menus, level-ups, banners, the black hole's message, titles, the welcome card), and a puzzle
// piece and a level card never show at once. Cards you already had when this came in are not shown again.
// Saved: pr.lvShown = { theme: time shown }.
const LVR = { col: '#c9a8ff', gold: '#ffe08a', w: 96, h: 145, t: { pop: 380, hold: 1900, fly: 2700, plop: 3050, out: 3600, end: 4000 } };
// every level card the hero holds (cards and storage), by theme
function lvrOwned(pr) {
  const out = new Map();
  for (const c of [...(pr.cards || []), ...((pr.storage || {}).cards || [])]) if (c && c.hl && typeof hsTheme === 'function') { const t = hsTheme(c); if (!out.has(t)) out.set(t, c); }
  return out;
}
function lvrTick(game) {
  const pr = game.profile; if (!pr || game.scene === 'title') return;
  const own = lvrOwned(pr);
  // (the first time: what the hero already holds is counted as shown)
  if (!pr.lvShown) { pr.lvShown = {}; for (const t of own.keys()) pr.lvShown[t] = 1; return; }
  for (const [t, c] of own) if (!pr.lvShown[t]) {
    pr.lvShown[t] = Date.now();
    const first = Object.keys(pr.lvShown).length === 1;
    (game.lvrQ = game.lvrQ || []).push({ theme: t, uid: c.uid, first });
  }
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); try { lvrTick(game); } catch (e) { console.warn('lvreveal', e); } return r; }; }
// a puzzle piece waits for a level card, and the other way round
{ const pb = puzPopBusy; puzPopBusy = game => pb(game) || !!game.lvrFx; }
function lvrCard(pr, F) { return [...(pr.cards || []), ...((pr.storage || {}).cards || [])].find(c => c && c.uid === F.uid) || null; }
function drawLevelReveal(game, now) {
  const pr = game.profile; if (!pr) return;
  let F = game.lvrFx;
  if (!F) {
    if (!game.lvrQ || !game.lvrQ.length || game.puzFx || puzPopBusy(game)) return;
    F = game.lvrFx = { ...game.lvrQ.shift(), t: 0, last0: now };
    const c = lvrCard(pr, F); if (!c) { game.lvrFx = null; return; }
    // (an empty level slot takes it; the slot it flies to is the one on the HUD)
    if (!lvCard(pr) && typeof lvEquip === 'function' && pr.cards.includes(c)) { const toast = game.toast; game.toast = () => {}; try { F.equipped = lvEquip(game, c.uid); } finally { game.toast = toast; } }
    F.heart = F.theme === 'heart' && pr.heartSlot === c.uid; F.inSlot = F.heart || lvCard(pr) === c;   // (the Goddess's Heart has a slot of its own: it flies into you)
    puzChime([784], 0, 0.04);
  }
  if (game.menu || game.scene !== 'world') { F.last0 = now; return; }   // (a menu came up: it waits, hidden, and picks up where it was)
  const c = lvrCard(pr, F); if (!c) { game.lvrFx = null; return; }
  const dt = Math.max(0, Math.min(50, now - F.last0)); F.last0 = now; F.t += dt;
  const T = LVR.t, t = F.t, end = T.end + (F.first ? 800 : 0); if (t > end) { game.lvrFx = null; return; }
  const cx = VW / 2, cy = 120, W = LVR.w, H = LVR.h;
  // where it lands: the level slot on the HUD (LV.hud, lvslot.js). In a town the spell bar is not shown, so the slot itself shows for
  // the moment, where it sits out in the world (2026-12-19, the user: "do 7"; before, it landed on the hints' Tab keycap)
  const fresh = o => o && performance.now() - o.t < 2500, live = F.heart || (typeof LV === 'object' && fresh(LV.hud));
  const hud = F.heart ? lvrHeroAt(game) : live ? LV.hud : lvrSlotAt();
  const sx0 = hud.x + hud.s / 2, sy0 = hud.y + hud.s / 2, small = hud.s / W;
  const fade = Math.min(1, t / 250, (end - t) / 400);
  ctx.save();
  // the world dims a little (cozy: no shake, no flash)
  ctx.fillStyle = `rgba(16,8,4,${0.26 * fade})`; ctx.fillRect(0, 0, VW, VH);
  const draw = (x, y, s, rot) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
    // its glow, the card's own violet
    ctx.save(); ctx.shadowColor = LVR.col; ctx.shadowBlur = 10 * (typeof RES === 'number' ? RES : 2); ctx.fillStyle = 'rgba(201,168,255,0.35)'; rrect(ctx, -W / 2, -H / 2, W, H, 5); ctx.fill(); ctx.restore();
    drawHollowCardBig(c, -W / 2, -H / 2, W, H, now); ctx.restore(); };
  // the town's slot: it fades in as the card sets off, holds it after the plop, and fades with the rest
  if (!live) {
    const sa = Math.max(0, Math.min(1, (t - T.hold + 200) / 400, (end - t) / 400));
    if (sa > 0) { ctx.save(); ctx.globalAlpha = sa; lvrSlotDraw(hud, t >= T.plop && F.inSlot ? c : t >= T.fly ? null : (F.inSlot ? null : lvCard(pr)), F.inSlot ? null : lvCard(pr), now); ctx.restore(); }
  }
  if (t < T.fly) {
    // the card: it pops up, rests with a little bob, then floats in an arc to the slot, shrinking
    let x = cx, y = cy, s = Math.max(0.01, puzBack(Math.min(1, t / T.pop))), rot = 0.06;
    if (t >= T.pop && t < T.hold) y += Math.sin((t - T.pop) / 300) * 2;
    else if (t >= T.hold) { const k = puzEase((t - T.hold) / (T.fly - T.hold)); x = cx + (sx0 - cx) * k; y = cy + (sy0 - cy) * k - Math.sin(k * Math.PI) * 46; s = 1 + (small - 1) * k; rot = 0.06 * (1 - k);
      // its trail of little lights
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let j = 1; j <= 14; j++) { const q = Math.max(0, k - j * 0.035); if (q <= 0) break; const tx = cx + (sx0 - cx) * q, ty = cy + (sy0 - cy) * q - Math.sin(q * Math.PI) * 46;
        ctx.globalAlpha = (1 - j / 15) * 0.7; ctx.fillStyle = j % 3 ? LVR.gold : '#ffffff'; ctx.beginPath(); ctx.arc(tx, ty, 1.6 - j * 0.07, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore(); }
    if (t < T.hold + 200) puzTwinkles(cx, cy, 86, 18, LVR.gold, now, Math.min(1, t / 300) * (t > T.hold ? 1 - (t - T.hold) / 200 : 1));
    draw(x, y, s, rot);
  } else if (t < T.plop) {
    // the plop: a squash and a bounce in the slot, and a ring of sparkles
    const u = (t - T.fly) / (T.plop - T.fly), q = Math.sin(u * Math.PI * 2) * (1 - u) * 0.2;
    if (!F.plopped) { F.plopped = true; puzChime(F.first ? [659, 784, 988, 1319] : [659, 784, 988]); }
    ctx.save(); ctx.translate(sx0, sy0); ctx.scale(1 + q, 1 - q); if (typeof lvBlock === 'function') lvBlock(c, -hud.s / 2, -hud.s / 2, hud.s); ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - u; ctx.strokeStyle = LVR.gold; ctx.lineWidth = 1.2 * (1 - u) + 0.3;
    ctx.beginPath(); ctx.ellipse(sx0, sy0, 8 + u * 24, 7 + u * 18, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    puzTwinkles(sx0, sy0, 14 + u * 18, 8, LVR.gold, now, 1 - u);
  } else if (!F.inSlot) {
    // (another card holds the slot: the new one goes back to the LEVEL tab, a soft fade where it landed)
    const u = Math.min(1, (t - T.plop) / 300); ctx.save(); ctx.globalAlpha = 1 - u; if (typeof lvBlock === 'function') lvBlock(c, hud.x, hud.y, hud.s); ctx.restore();
  }
  // the little card under it: what it is and where it went
  const ca = Math.max(0, Math.min(1, (t - 180) / 300, (T.hold + 300 - t) / 300));
  if (ca > 0) {
    const bw = 220, bx = cx - bw / 2, by = cy + H / 2 + 10, name = (typeof HS_NAMES === 'object' && HS_NAMES[F.theme]) || cardName(c);
    ctx.save(); ctx.globalAlpha = ca;
    ctx.fillStyle = 'rgba(16,10,6,0.92)'; rrect(ctx, bx, by, bw, 38, 7); ctx.fill(); ctx.strokeStyle = '#d8c0ff'; ctx.lineWidth = 1; rrect(ctx, bx + 0.5, by + 0.5, bw - 1, 37, 7); ctx.stroke();
    text(F.heart ? "THE GODDESS'S HEART" : F.first ? 'YOUR FIRST LEVEL CARD!' : 'A LEVEL CARD!', cx, by + 12, F.heart ? '#ffd8ec' : '#ffe9a8', 12);
    text(F.heart ? 'Always on · see it at Menu: HEART' : F.inSlot ? `${name} · in your level slot (${LV.label})` : `${name} · on your LEVEL tab`, cx, by + 27, '#fff4d8', 8);
    ctx.restore();
  }
  ctx.restore();
}
// where you stand on the screen (the Heart goes to you)
function lvrHeroAt(game) {
  const w = game.world, p = w && w.player, C = w && w.cam, s = 26; if (!p || !C) return { x: VW / 2 - s / 2, y: VH / 2, s };
  const k = VW / (typeof WVW === 'number' ? WVW : VW); return { x: clamp((p.x - C.x) * k, 40, VW - 40) - s / 2, y: clamp((p.y - C.y) * k - 18, 60, VH - 40) - s / 2, s };
}
// the level slot's place out in the world (lvslot.js's drawSpellBar wrap, with the solo bar's centre and height, main.js)
function lvrSlotAt() {
  const s = typeof SLOT === 'number' ? SLOT : 26, cx = VW / 2, gap = 5, side = 30 + 3 * s + 2 * gap;
  return { x: Math.min(cx - side - 10 - s - 8 - ((typeof LV === 'object' && LV.gap) || 8), VW / 2 - 154 - s - 8), y: VH - 44, s };
}
// the slot as the HUD draws it: its frame and key, a card's block (c), or the card already in it (old) under the new one
function lvrSlotDraw(h, c, old, now) {
  const card = c || old;
  try { skillSlot(h.x, h.y, h.s, null, null, now, { key: LV.label }); } catch (e) { ctx.fillStyle = 'rgba(16,10,24,0.85)'; rrect(ctx, h.x, h.y, h.s, h.s, 4); ctx.fill(); }
  if (card && typeof lvBlock === 'function') lvBlock(card, h.x, h.y, h.s);
  ctx.strokeStyle = LV.col; ctx.lineWidth = 1; rrect(ctx, h.x - 1.5, h.y - 1.5, h.s + 3, h.s + 3, 4); ctx.stroke();
  if (!card) text('LEVEL', h.x + h.s / 2, h.y + h.s / 2, 'rgba(200,170,255,0.5)', 5.5);
}
// it draws where the puzzle piece draws (over the world, under menus)
{ const hb = drawHoleBanner; drawHoleBanner = (game, now) => { const r = hb(game, now); try { drawLevelReveal(game, now); } catch (e) { console.warn('level reveal', e); game.lvrFx = null; } return r; }; }
// titles and unlock cards wait for it, as they do for a puzzle piece
{ const tf = drawTitleFx; drawTitleFx = (game, now) => {
  if (!game.lvrFx || game.titleFx) return tf(game, now);
  const q = game.titleQ; game.titleQ = null;
  try { return tf(game, now); } finally { game.titleQ = q && game.titleQ ? q.concat(game.titleQ) : q || game.titleQ; }
}; }
{ const uc = drawUnlockCard; drawUnlockCard = (game, now) => (game.lvrFx && !game.unlockCard ? undefined : uc(game, now)); }

;
//# sourceMappingURL=zch_39.js.map
