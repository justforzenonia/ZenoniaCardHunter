'use strict';
// J5: FIND A CARD BY NAME (2026-11-27, the user: BUILD IT). The card collection (CARDS tab) and the home Storage chest get a small
// FIND chip. Click it, or press / : the letters you type then filter the list by name (any part of the name, upper or lower
// case), Backspace takes one back, Enter stops typing and keeps the filter (so the usual letter keys work again on the shorter
// list), Esc clears it. On a touch screen a tap on the chip opens the phone's own text box (window.prompt); leave it empty to
// clear. While you are not typing, every letter key does what it always did.
// m.findQ: the words; m.findOn: typing now. Storage uses the same helpers from home.js (storageRows / updateStorage / drawStorage).
const FIND = { max: 24, col: '#ffe9a8', dim: '#c9c1a8', keep: /^(Arrow(Up|Down|Left|Right)|Tab|PageUp|PageDown)$/ };
const findNorm = s => String(s || '').toLowerCase();
const findMatch = (name, q) => !q || findNorm(name).includes(findNorm(q));
const findTouch = () => typeof TOUCH !== 'undefined' && !!TOUCH.on;
// start a search: the phone's text box on touch, typing straight into the game otherwise
function findStart(m) {
  if (findTouch()) {
    let v = null; try { v = window.prompt('Find by name (leave empty to show everything):', m.findQ || ''); } catch (e) {}
    if (v != null) { m.findQ = String(v).trim().slice(0, FIND.max); m.cur = 0; m.scroll = 0; m.confirm = null; }
    m.findOn = false;
  } else m.findOn = true;
  pressed.clear(); typed.length = 0; mouse.click = false;
}
function findClear(m) { m.findQ = ''; m.findOn = false; m.cur = 0; m.scroll = 0; m.confirm = null; }
// while typing: letters, Backspace, Enter and Esc go to the search; every other key but the arrows, Tab and Page keys is held back
function findTyping(m) {
  if (!m.findOn) return false;
  let q = m.findQ || '';
  if (hit('Escape')) { findClear(m); pressed.clear(); typed.length = 0; return true; }
  if (hit('Enter', 'NumpadEnter')) m.findOn = false;
  else {
    if (hit('Backspace')) q = q.slice(0, -1);
    for (const ch of typed) if (ch.length === 1 && ch >= ' ' && q.length < FIND.max) q += ch;
    if (q !== (m.findQ || '')) { m.findQ = q; m.cur = 0; m.scroll = 0; m.confirm = null; }
  }
  for (const k of [...pressed]) if (!FIND.keep.test(k)) pressed.delete(k);
  typed.length = 0;
  return true;
}
// the chip (no search yet) or the bar (a search is on): returns the rect it drew in, for the clicks
function findBar(m, x, y, w, h, now, opt = {}) {
  const on = m.findOn, q = m.findQ || '', full = on || q;
  const W = full ? w : (opt.chipW || 40), X = full || opt.chipLeft ? x : x + w - W, hov = mouse.x >= X && mouse.x < X + W && mouse.y >= y && mouse.y < y + h;
  ctx.save();
  ctx.fillStyle = full ? '#140c06' : hov ? 'rgba(90,60,30,0.9)' : 'rgba(40,26,14,0.85)'; rrect(ctx, X, y, W, h, 4); ctx.fill();
  ctx.strokeStyle = on ? '#ffd23f' : hov ? '#e8c878' : 'rgba(201,168,90,0.75)'; ctx.lineWidth = on ? 1.1 : 0.8; rrect(ctx, X + 0.5, y + 0.5, W - 1, h - 1, 4); ctx.stroke();
  const cy = y + h / 2 + 0.5;
  if (!full) text(findTouch() ? 'FIND' : 'FIND /', X + W / 2, cy, FIND.col, 7);
  else {
    const caret = on && Math.floor(now / 450) % 2 ? '|' : '';
    const n = opt.count != null ? `${opt.count} found` : '';
    let s = `Find: ${q}${caret}`;
    while (s.length > 8 && textW(s, 7.5) > W - 64) s = s.slice(0, 6) + '…' + s.slice(8);
    text(s, X + 6, cy, on ? '#ffffff' : FIND.col, 7.5, 'left');
    if (n) text(n, X + W - 20, cy, FIND.dim, 7, 'right');
    text('×', X + W - 8, cy, '#ffb88a', 9);
  }
  ctx.restore();
  return { x: X, y, w: W, h, full };
}
// a click or tap on the bar: × clears, anywhere else starts (or goes back to) typing
function findBarClick(m, R) {
  if (!R || !clicked(R.x, R.y, R.w, R.h)) return false;
  if (R.full && mouse.x >= R.x + R.w - 16) { findClear(m); mouse.click = false; return true; }
  findStart(m); return true;
}
// ---- the CARDS tab
// (the chip sits left of the page title; the bar, once a search is on, covers the title row)
const FIND_CARDS = { x: PAGE_L.x + 3, y: 60, w: PAGE_L.w - 6, h: 17 };
let findCardsRect = null;
{
  // the filtered list (one memo: same list in, same words, same list out, so the popup's indexes stay in step)
  const base = cardStacks; let memo = null;
  cardStacks = pr => {
    const L = base(pr), M = window.GAME && GAME.menu;
    if (!(M && M.type === 'inv' && M.tab === 'cards' && M.findQ && GAME.profile === pr)) return L;
    if (memo && memo.L === L && memo.q === M.findQ) return memo.out;
    const out = L.filter(st => st.c && findMatch(cardName(st.c), M.findQ)); memo = { L, q: M.findQ, out }; return out;
  };
}
{
  const base = updateInventory;
  updateInventory = (game, m, ...a) => {
    if (typeof ZASK !== 'undefined' && ZASK.cur) return base(game, m, ...a);   // (a confirm panel is up: it answers first)
    if (m.tab === 'cards' && m.open == null && !m.picker && !m.circuit) {
      if (findCardsRect && findBarClick(m, findCardsRect)) return;
      if (!m.findOn && (hit('Slash', 'NumpadDivide') || typed.includes('/'))) { findStart(m); return; }
      if (!m.findOn && m.findQ && hit('Escape')) { findClear(m); pressed.clear(); return; }   // (Esc clears a search before it closes the book)
      findTyping(m);
    } else if (m.findOn) m.findOn = false;
    return base(game, m, ...a);
  };
  const dc = drawCardsPage;
  drawCardsPage = (game, m, now) => {
    const r = dc(game, m, now); if (!game.profile) return r;
    const F = FIND_CARDS, n = (m.findQ || m.findOn) ? cardStacks(game.profile).length : null;
    findCardsRect = findBar(m, F.x, F.y, F.w, F.h, now, { count: n, chipW: findTouch() ? 28 : 34, chipLeft: true });
    if (m.findQ && n === 0) text(`No card name has "${m.findQ}" in it`, PAGE_L.x + PAGE_L.w / 2, CARD_GRID.y + 60, '#e8dcc0', 8);
    return r;
  };
}
