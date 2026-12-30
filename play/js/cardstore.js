'use strict';
// THE CARD STORAGE SCREEN (2026-12-19, tester: "The card inventory feels too limiting with potentially over 1k cards... I want to
// move cards around my inventory and storage more fluidly and view a larger number of cards from storage on one screen, more
// similar to card collection."). The CARDS tab of the Storage chest (home.js storageMenu: type 'storage', tab 0; the chest at home
// and the co-op home chest) was a text list of 8 rows that could only take one card at a time, and only into a deck with room.
// It is now two grids side by side, BAG | STORAGE, in the collection's own card faces, the copies of a kind on one tile with a
// count (8 x 5 = 40 tiles a side).
//   Tab (or left / right past the edge) picks a side · arrows choose · Enter moves one copy across · Shift+Enter the whole stack
//   Space ticks a tile, T ticks every tile shown, M moves the ticked ones · X sells (twice; rank A and up asks in a panel)
//   O sorts (rank / name / newest) · / finds by name · G the GEAR tab (home.js, unchanged) · Esc closes
//   Mouse and touch: a click picks a tile, a second click on it moves one copy; the buttons do the rest; the wheel scrolls the
//   side under the pointer, and each side's bar can be dragged.
// Cards in use never leave the bag (the deck, the spell keys, the fusion, locked, socketed or held by anything else: bigsummon.js
// soulKeptUids); their tiles are marked. The bag holds CARD_BAG_MAX (core.js) and Storage HOME_STORE_CAP (main.js): a move stops
// at the limit and says so. Ki cards (ki.js isKi, the Dojo Master's gift) and level cards are never sold here.
// The inventory's CARDS tab sends a stack's spare copies here from anywhere (M, or "Send to Storage" on the card): cstSendStack.
const CST = {
  win: { x: 6, y: 3, w: 628, h: 338 },
  pan: [{ x: 16, y: 48, w: 300, h: 252 }, { x: 324, y: 48, w: 300, h: 252 }],
  cols: 8, rows: 5, cw: 35, ch: 46, tw: 31, th: 42, gx: 7, gy: 18,
  tabs: [{ x: 32, y: 10, w: 66, h: 14 }, { x: 102, y: 10, w: 58, h: 14 }],
  sort: { x: 18, y: 29, w: 92, h: 14 }, find: { x: 452, y: 29, w: 172, h: 14 },
  btnY: 316, btnH: 16, gap: 5,
  sorts: ['rank', 'name', 'newest first'],
  ok: '#8fffd0', warn: '#ffd27a', dim: '#c9c1a8',
  ver: 0, memo: new Map(), kept: null, keptPr: null, keptAt: 0, keptVer: -1,
};
const CST_WHY = { FUSION: 'your fusion card', SPELL: 'on a spell key', 'IN DECK': 'in your deck', LOCKED: 'locked', 'IN USE': 'in use' };
const cstState = m => m.cs || (m.cs = { side: 0, cur: [0, 0], scroll: [0, 0], tick: new Set(), tickSide: 0, q: '', pick: null, drag: -1, hov: null });
function cstStore(pr) { const S = pr.storage = pr.storage || { cards: [], gear: [] }; S.cards = S.cards || []; S.gear = S.gear || []; return S; }
const cstList = (pr, side) => (side ? cstStore(pr).cards : pr.cards);
const cstCap = side => (side ? HOME_STORE_CAP : CARD_BAG_MAX);
const cstSound = () => { try { if (typeof SFX !== 'undefined' && SFX.pin) SFX.pin(); } catch (e) {} };
// the stack key: the collection's own (inventory.js cardStacks), so a stack here is the same stack there
const cstKey = c => (c.fusion || c.hl ? c.uid : c.sp + ':' + c.tier + (c.aw ? ':a' + c.aw : '') + (c.eng ? ':e' + c.eng.id + c.eng.tier : '') + (c.skin || (c.skinOwn && c.skinOwn.length) ? ':s' + (c.skin || '') + (c.skinOwn || []).join('') : ''));
// the uids that must stay in the bag (worked out a few times a second, and again after every move)
function cstKept(pr) {
  const now = performance.now();
  if (!CST.kept || CST.keptPr !== pr || CST.keptVer !== CST.ver || now - CST.keptAt > 700) {
    const K = typeof soulKeptUids === 'function' ? soulKeptUids(pr) : new Set();
    for (const u of [...(pr.deck || []), ...(pr.spells || []), ...(pr.deckLock || []), pr.fusion]) if (u) K.add(u);
    CST.kept = K; CST.keptPr = pr; CST.keptVer = CST.ver; CST.keptAt = now;
  }
  return CST.kept;
}
function cstWhy(pr, c) {
  if (pr.fusion === c.uid) return 'FUSION';
  if ((pr.spells || []).includes(c.uid)) return 'SPELL';
  if ((pr.deck || []).includes(c.uid)) return 'IN DECK';
  if ((pr.deckLock || []).includes(c.uid)) return 'LOCKED';
  return 'IN USE';
}
// a side's stacks (q: the FIND words), sorted by pr.storeSort; st.free: the copies that may move (every copy in Storage)
function cstStacks(pr, side, q) {
  const list = cstList(pr, side), sort = (pr.storeSort | 0) % 3, K = side ? null : cstKept(pr);
  const id = side + '|' + (q || '') + '|' + sort, sig = [list, list.length, CST.ver, side ? 0 : CST.keptAt, (pr.deckLock || []).join('|')], old = CST.memo.get(id);
  if (old && old.pr === pr && old.sig.every((v, i) => v === sig[i])) return old.out;
  const map = new Map(), out = [];
  for (let i = 0; i < list.length; i++) {
    const c = list[i]; if (!c) continue;
    if (q && typeof findMatch === 'function' && !findMatch(cardName(c), q)) continue;
    const key = cstKey(c); let st = map.get(key);
    if (!st) { st = { key, cards: [], free: [], last: i }; map.set(key, st); out.push(st); }
    st.cards.push(c); st.last = i;
    if (!K || !K.has(c.uid)) st.free.push(c);
  }
  for (const st of out) { st.n = st.cards.length; st.c = (K && st.cards.find(c => K.has(c.uid))) || st.cards[0]; st.name = cardName(st.c); }
  const byRank = (a, b) => (b.c.fusion ? 1 : 0) - (a.c.fusion ? 1 : 0) || (b.c.tier | 0) - (a.c.tier | 0) || a.name.localeCompare(b.name);
  out.sort(sort === 1 ? (a, b) => a.name.localeCompare(b.name) || (b.c.tier | 0) - (a.c.tier | 0) : sort === 2 ? (a, b) => b.last - a.last : byRank);
  { const lk = pr.deckLock || []; if (lk.length) { const f = st => (st.cards.some(c => lk.includes(c.uid)) ? 0 : 1); out.sort((a, b) => f(a) - f(b)); } }   // (locked cards first)
  CST.memo.set(id, { pr, sig, out });
  if (CST.memo.size > 12) CST.memo.delete(CST.memo.keys().next().value);
  return out;
}
// why a card can't be sold here ('' when it can)
function cstNoSell(pr, c) {
  if (typeof isKi === 'function' && isKi(c)) return "The Dojo Master's gift can't be sold";
  if (c.hl) return 'A level card is sold for Souls from your inventory (X on the card)';
  if ((pr.deckLock || []).includes(c.uid)) return `${cardName(c)} is locked · L on the CARDS page of your inventory unlocks it`;
  return '';
}
// the ticked stacks (on S.tickSide, searched or not) and every copy in them that may move
function cstTicked(pr, S) {
  if (!S.tick.size) return { side: S.tickSide, stacks: [], cards: [] };
  const stacks = cstStacks(pr, S.tickSide, '').filter(st => S.tick.has(st.key));
  return { side: S.tickSide, stacks, cards: stacks.flatMap(st => st.free) };
}
// move these cards (all on `side`) across, as many as there is room for; returns how many went
function cstMove(game, side, cards) {
  const pr = game.profile, St = cstStore(pr);
  if (!cards.length) return 0;
  const room = side ? CARD_BAG_MAX - pr.cards.length : HOME_STORE_CAP - St.cards.length;
  if (room <= 0) {
    game.toast(side ? `Your bag is full (${pr.cards.length}/${CARD_BAG_MAX}) · store or sell some cards first` : `Storage is full (${St.cards.length}/${HOME_STORE_CAP}) · take some out or sell some first`, CST.warn);
    return 0;
  }
  const go = cards.slice(0, room), out = new Set(go);
  if (side) {
    St.cards = St.cards.filter(c => !out.has(c)); pr.cards.push(...go);
    // (cards coming back are not "new" in the collection)
    if (typeof invSee === 'function' && pr.invKnown) invSee(pr, go.map(c => c.uid));
  } else { pr.cards = pr.cards.filter(c => !out.has(c)); St.cards.push(...go); }
  CST.ver++;
  const one = new Set(go.map(c => cardName(c))).size === 1, what = go.length === 1 ? cardName(go[0]) : one ? `${go.length} × ${cardName(go[0])}` : `${go.length} cards`;
  const cnt = side ? `Bag ${pr.cards.length}/${CARD_BAG_MAX}` : `Storage ${St.cards.length}/${HOME_STORE_CAP}`;
  if (go.length < cards.length) game.toast(`${side ? 'Your bag' : 'Storage'} is full: moved ${go.length} of ${cards.length} · ${cnt}`, CST.warn);
  else game.toast(`${side ? 'Took out' : 'Stored'} ${what} · ${cnt}`, CST.ok);
  game.save(); cstSound();
  return go.length;
}
// the inventory's CARDS tab (inventory.js: M, or "Send to Storage" on the card): every copy of the stack that is not in use goes to
// Storage. It works anywhere: Storage already takes the cards a full bag can't hold, wherever they are found; taking them out
// stays at the home chest.
function cstSendStack(game, st) {
  const pr = game.profile; if (!pr || !st) return 0;
  CST.keptAt = 0;
  const K = cstKept(pr), bag = new Set(pr.cards), free = st.cards.filter(c => bag.has(c) && !K.has(c.uid));
  if (!free.length) { const c = st.cards[0]; game.toast(`${cardName(c)} is ${CST_WHY[cstWhy(pr, c)]}: it stays in your bag`, CST.warn); return 0; }
  return cstMove(game, 0, free);
}
function cstSell(game, m, side, cards, key) {
  const pr = game.profile, St = cstStore(pr), S = cstState(m), v = cards.reduce((t, c) => t + sellCard(c), 0);
  const go = () => {
    const out = new Set(cards);
    if (side) St.cards = St.cards.filter(c => !out.has(c)); else pr.cards = pr.cards.filter(c => !out.has(c));
    pr.gold = (pr.gold || 0) + v; CST.ver++; m.confirm = null; S.tick.clear();
    game.toast(cards.length === 1 ? `Sold ${cardName(cards[0])} for ${v} G` : `Sold ${cards.length} cards for ${v} G`, '#ffd23f'); game.save();
  };
  const rare = typeof zAskRare === 'function' ? cards.filter(zAskRare) : [];
  if (cards.length > 1 && typeof zAsk === 'function') {
    const kinds = [...new Set(rare.map(c => `${cardName(c)} (${RANKS[c.tier]})`))], names = kinds.slice(0, 2).join(', ') + (kinds.length > 2 ? ` and ${kinds.length - 2} more` : '');
    zAsk({ title: 'SELL THESE CARDS?', name: `${cards.length} cards for ${v} G`, lines: [rare.length ? `Rank A and up among them: ${names}.` : `They leave your ${side ? 'Storage' : 'bag'}.`, 'This cannot be undone.'], yes: 'SELL', no: 'KEEP', onYes: go });
  } else if (rare.length && typeof zAsk === 'function') {
    const c = cards[0];
    zAsk({ title: 'SELL THIS CARD?', name: `${cardName(c)} (rank ${RANKS[c.tier]})`, lines: [`It is sold for ${v} G and leaves your ${side ? 'Storage' : 'bag'}.`, 'This cannot be undone.'], yes: 'SELL', no: 'KEEP', onYes: go });
  } else if (m.confirm === key) go();
  else { m.confirm = key; m.confirmV = v; game.toast(`Press X again to sell ${cardName(cards[0])} for ${v} G`, '#ffd23f'); }
}

// ---- layout
const cstCell = (side, i) => { const P = CST.pan[side]; return { x: P.x + CST.gx + (i % CST.cols) * CST.cw, y: P.y + CST.gy + Math.floor(i / CST.cols) * CST.ch }; };
const cstBar = side => { const P = CST.pan[side]; return { x: P.x + P.w - 10, y: P.y + CST.gy + 3, w: 5, h: CST.rows * CST.ch - 6 }; };
const cstMaxScroll = n => Math.max(0, Math.ceil(n / CST.cols) - CST.rows);
function cstScrollTo(S, side, n, s) {
  const C = CST.cols, R = CST.rows; s = clamp(s, 0, cstMaxScroll(n)); if (s === S.scroll[side]) return;
  S.cur[side] = clamp(S.cur[side] + (s - S.scroll[side]) * C, s * C, Math.max(0, Math.min(n - 1, (s + R) * C - 1))); S.scroll[side] = s;
}
function cstKeepVisible(S, side, n) {
  const C = CST.cols, R = CST.rows;
  S.cur[side] = clamp(S.cur[side], 0, Math.max(0, n - 1));
  const row = Math.floor(S.cur[side] / C);
  if (row < S.scroll[side]) S.scroll[side] = row;
  if (row >= S.scroll[side] + R) S.scroll[side] = row - R + 1;
  S.scroll[side] = clamp(S.scroll[side], 0, cstMaxScroll(n));
}
// the buttons along the foot (their labels follow the side you are on)
function cstButtons(pr, m, S, L) {
  const side = S.side, st = L[side][S.cur[side]], tk = cstTicked(pr, S), n = tk.cards.length, mine = tk.side === side && S.tick.size;
  const l = side ? '← ' : '', r = side ? '' : ' →', to = side ? 'TAKE' : 'STORE';
  const sellKey = m.confirm && String(m.confirm).startsWith('sell:') ? m.confirm : null;
  const B = [
    { id: 'one', w: 96, label: `${l}${to} ONE${r} (Enter)`, off: !st },
    { id: 'stack', w: 122, label: `${l}${to} STACK${r} (Shift+Enter)`, off: !st },
    { id: 'tick', w: 70, label: st && mine && S.tick.has(st.key) ? 'UNTICK (Space)' : 'TICK (Space)', off: !st },
    { id: 'all', w: 66, label: 'TICK ALL (T)', off: !L[side].length },
    { id: 'ticked', w: 112, label: n ? `${tk.side ? '← TAKE' : 'STORE'} ${n} TICKED${tk.side ? '' : ' →'} (M)` : 'MOVE TICKED (M)', off: !n, col: n ? CST.ok : null },
    { id: 'sell', w: 84, label: sellKey ? `AGAIN: +${m.confirmV || 0} G` : mine && n ? `SELL ${n} (X)` : 'SELL (X)', off: !st && !(mine && n), col: '#ff9a7a' },
  ];
  let x = VW / 2 - (B.reduce((t, b) => t + b.w, 0) + CST.gap * (B.length - 1)) / 2;
  for (const b of B) { b.x = Math.round(x); b.y = CST.btnY; b.h = CST.btnH; x += b.w + CST.gap; }
  return B;
}

// ---- input
function cstUpdate(game, m) {
  const pr = game.profile, S = cstState(m); cstStore(pr);
  // FIND (cardsearch.js), as the old list had it: a click or / starts it; while typing, the letters go to it
  if (typeof findTyping === 'function') {
    if (findBarClick(m, m.cstFind)) return;
    if (!m.findOn && (hit('Slash', 'NumpadDivide') || typed.includes('/'))) { findStart(m); return; }
    if (!m.findOn && m.findQ && hit('Escape')) { findClear(m); pressed.clear(); return; }
    findTyping(m);
  }
  if ((m.findQ || '') !== S.q) { S.q = m.findQ || ''; S.cur = [0, 0]; S.scroll = [0, 0]; S.pick = null; m.confirm = null; }
  if (!m.cstWheel) { m.cstWheel = true; mouse.wheel = 0; }
  const q = S.q, L = [cstStacks(pr, 0, q), cstStacks(pr, 1, q)], C = CST.cols, R = CST.rows;
  // the GEAR tab is the old list (home.js)
  const T = CST.tabs[1];
  if (clicked(T.x, T.y, T.w, T.h) || hit('KeyG', 'KeyE')) { m.tab = 1; m.cur = 0; m.scroll = 0; m.confirm = null; mouse.click = false; pressed.clear(); return; }
  const k = navInput(), shift = isDown('ShiftLeft', 'ShiftRight');
  if (k.back) { game.closeMenu(); return; }
  { const O = CST.sort; if (hit('KeyO') || clicked(O.x, O.y, O.w, O.h)) { pr.storeSort = ((pr.storeSort | 0) + 1) % 3; S.cur = [0, 0]; S.scroll = [0, 0]; S.pick = null; mouse.click = false; game.toast(`Cards sorted by ${CST.sorts[pr.storeSort]}`, CST.dim); return; } }
  // the wheel scrolls the side under the pointer; each side's bar can be dragged
  if (mouse.wheel) { for (const sd of [0, 1]) { const P = CST.pan[sd]; if (hovered(P.x, P.y, P.w, P.h)) cstScrollTo(S, sd, L[sd].length, S.scroll[sd] + mouse.wheel); } mouse.wheel = 0; }
  if (!mouse.down) S.drag = -1;
  else if (S.drag < 0) for (const sd of [0, 1]) { const B = cstBar(sd); if (cstMaxScroll(L[sd].length) > 0 && clicked(B.x - 4, B.y, B.w + 8, B.h)) S.drag = sd; }
  if (S.drag >= 0) { const B = cstBar(S.drag); cstScrollTo(S, S.drag, L[S.drag].length, Math.round((mouse.y - B.y) / B.h * cstMaxScroll(L[S.drag].length))); S.side = S.drag; mouse.click = false; return; }
  // keys: Tab or left / right past the edge change side; the arrows, Page Up / Down, Home / End move the cursor
  let moved = false;
  if (hit('Tab')) { S.side = 1 - S.side; moved = true; }
  else {
    const sd = S.side, n = L[sd].length; let cur = S.cur[sd];
    const jump = to => { const vr = Math.floor(cur / C) - S.scroll[sd], n2 = L[to].length; S.side = to; S.cur[to] = clamp((S.scroll[to] + Math.max(0, vr)) * C + (to ? 0 : C - 1), 0, Math.max(0, n2 - 1)); };
    if (k.r) { if (sd === 0 && (cur % C === C - 1 || cur >= n - 1)) jump(1); else cur = Math.min(n - 1, cur + 1); moved = true; }
    if (k.l) { if (sd === 1 && cur % C === 0) jump(0); else cur = Math.max(0, cur - 1); moved = true; }
    if (k.u) { cur = Math.max(0, cur - C); moved = true; }
    if (k.d) { cur = Math.min(Math.max(0, n - 1), cur + C); moved = true; }
    if (hit('PageDown')) { cur = Math.min(Math.max(0, n - 1), cur + C * R); moved = true; }
    if (hit('PageUp')) { cur = Math.max(0, cur - C * R); moved = true; }
    if (hit('Home')) { cur = 0; moved = true; }
    if (hit('End')) { cur = Math.max(0, n - 1); moved = true; }
    if (S.side === sd) S.cur[sd] = cur;
  }
  if (moved) { S.pick = null; m.confirm = null; }
  for (const sd of [0, 1]) cstKeepVisible(S, sd, L[sd].length);
  // a click picks a tile; a second click on the same tile moves one copy across
  let act = null;
  for (const sd of [0, 1]) for (let i = 0; i < C * R; i++) {
    const idx = S.scroll[sd] * C + i; if (idx >= L[sd].length) break;
    const p = cstCell(sd, i);
    if (clicked(p.x + 2, p.y + 3, CST.tw, CST.th)) {
      if (S.pick && S.pick.side === sd && S.pick.key === L[sd][idx].key && S.side === sd && S.cur[sd] === idx) act = 'one';
      else { S.side = sd; S.cur[sd] = idx; S.pick = { side: sd, key: L[sd][idx].key }; m.confirm = null; }
      mouse.click = false;
    }
  }
  for (const sd of [0, 1]) { const P = CST.pan[sd]; if (clicked(P.x, P.y, P.w, P.h)) { S.side = sd; mouse.click = false; } }
  for (const b of cstButtons(pr, m, S, L)) if (clicked(b.x, b.y, b.w, b.h)) { act = b.id; mouse.click = false; }
  if (!act) {
    if (k.ok) act = shift ? 'stack' : 'one';
    else if (hit('Space')) act = 'tick';
    else if (hit('KeyT')) act = 'all';
    else if (hit('KeyM')) act = 'ticked';
    else if (hit('KeyX', 'Delete')) act = 'sell';
  }
  if (!act) return;
  if (act !== 'sell') m.confirm = null;
  const side = S.side, st = L[side][S.cur[side]];
  const stuck = s => { const c = s.cards[0]; game.toast(s.n > 1 ? `Every copy of ${s.name} is ${CST_WHY[cstWhy(pr, c)]}: it stays in your bag` : `${s.name} is ${CST_WHY[cstWhy(pr, c)]}: it stays in your bag`, CST.warn); };
  if (act === 'one' || act === 'stack') {
    if (!st) return;
    if (!st.free.length) { stuck(st); return; }
    cstMove(game, side, act === 'one' ? [st.free[st.free.length - 1]] : st.free.slice());
    S.pick = null;
  } else if (act === 'tick') {
    if (!st) return;
    if (S.tickSide !== side) { S.tick.clear(); S.tickSide = side; }
    if (S.tick.has(st.key)) S.tick.delete(st.key); else if (st.free.length) S.tick.add(st.key); else stuck(st);
  } else if (act === 'all') {
    if (S.tickSide !== side) { S.tick.clear(); S.tickSide = side; }
    const can = L[side].filter(s => s.free.length);
    if (can.length && can.every(s => S.tick.has(s.key))) { for (const s of can) S.tick.delete(s.key); game.toast('Ticks cleared', CST.dim); }
    else { for (const s of can) S.tick.add(s.key); if (can.length) game.toast(`Ticked ${can.length} kind${can.length > 1 ? 's' : ''} · M moves them across`, CST.dim); }
  } else if (act === 'ticked') {
    const tk = cstTicked(pr, S);
    if (!S.tick.size) { game.toast('Tick tiles first (Space or TICK), then M moves them all across', CST.dim); return; }
    if (!tk.cards.length) { S.tick.clear(); return; }
    const went = cstMove(game, tk.side, tk.cards);
    if (went === tk.cards.length) S.tick.clear();
  } else if (act === 'sell') {
    const tk = S.tick.size && S.tickSide === side ? cstTicked(pr, S) : null;
    let cards = null, why = '';
    if (tk && tk.cards.length) { cards = tk.cards.filter(c => !cstNoSell(pr, c)); if (!cards.length) why = cstNoSell(pr, tk.cards[0]); }
    else if (st) {
      if (!st.free.length) { stuck(st); return; }
      const ok = st.free.filter(c => !cstNoSell(pr, c));
      if (ok.length) cards = [ok[ok.length - 1]]; else why = cstNoSell(pr, st.free[0]);
    }
    if (why) { m.confirm = null; game.toast(why, CST.warn); return; }
    if (cards && cards.length) cstSell(game, m, side, cards, `sell:${side}:${tk && tk.cards.length ? 'tick' : st.key}`);
  }
}

// ---- drawing
function cstTile(pr, side, st, x, y, now, sel, ticked) {
  const w = CST.tw, h = CST.th, c = st.c, stuck = !st.free.length;
  if (st.n > 1) for (let k = Math.min(2, st.n - 1); k >= 1; k--) { ctx.fillStyle = k === 2 ? 'rgba(60,40,20,0.45)' : 'rgba(60,40,20,0.7)'; rrect(ctx, x + 1 + k * 1.5, y + 1 - k * 1.5, w - 2, h, 3); ctx.fill(); }
  let badge = '', deck = false;
  if (!side) {
    const sp = (pr.spells || []).findIndex(u => u && st.cards.some(x2 => x2.uid === u));
    badge = st.cards.some(x2 => x2.uid === pr.fusion) ? 'G' : sp >= 0 ? 'QER'[sp] : '';
    deck = !badge && !stuck && st.cards.some(x2 => (pr.deck || []).includes(x2.uid));
  }
  drawCollectionTile(c, x, y, w, h, now, { sel, badge });
  // a copy of this stack is in your deck (the others can move): a small DECK tag on the portrait
  if (deck) {
    const tw = textW('DECK', 7) + 5, tx = x + w - tw - 2, ty = y + h - 22;
    ctx.fillStyle = 'rgba(10,8,6,0.88)'; rrect(ctx, tx, ty, tw, 9, 2.5); ctx.fill();
    ctx.strokeStyle = 'rgba(143,255,208,0.7)'; ctx.lineWidth = 0.7; rrect(ctx, tx + 0.35, ty + 0.35, tw - 0.7, 8.3, 2.5); ctx.stroke();
    text('DECK', tx + tw / 2, ty + 4.8, '#8fffd0', 7);
  }
  if (st.cards.some(x2 => (pr.deckLock || []).includes(x2.uid)) && typeof drawLockMark === 'function') drawLockMark(x + 1, y + 10);
  // every copy in use: a soft veil and a band naming why (it can't move)
  if (!side && stuck) {
    const why = cstWhy(pr, st.c);
    ctx.fillStyle = 'rgba(12,8,4,0.42)'; rrect(ctx, x, y, w, h, 3); ctx.fill();
    ctx.fillStyle = 'rgba(14,9,5,0.92)'; ctx.fillRect(x + 1, y + h - 13, w - 2, 10);
    textIn(w - 3, why, x + w / 2, y + h - 7.6, why === 'LOCKED' ? '#ffd27a' : why === 'IN USE' ? '#e8dcc0' : '#8fffd0', fitSize(why, w - 3, 7, 6));
  }
  if (ticked) {
    ctx.strokeStyle = '#8fffd0'; ctx.lineWidth = 1.4; rrect(ctx, x - 1, y - 1, w + 2, h + 2, 4); ctx.stroke();
    ctx.fillStyle = '#123a2a'; rrect(ctx, x - 2, y - 1, 11, 11, 2.5); ctx.fill();
    ctx.strokeStyle = '#8fffd0'; ctx.lineWidth = 0.9; rrect(ctx, x - 1.5, y - 0.5, 10, 10, 2.5); ctx.stroke();
    text('✓', x + 3.5, y + 4.7, '#bfffe4', 8);
  }
  if (st.n > 1) {
    const s = `×${st.n}`, cw = textW(s, 7) + 6, cx = x + w / 2 - cw / 2, cy = y - 4;
    ctx.fillStyle = '#24180f'; rrect(ctx, cx, cy, cw, 9, 3); ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 0.7; rrect(ctx, cx + 0.4, cy + 0.4, cw - 0.8, 8.2, 3); ctx.stroke();
    text(s, cx + cw / 2, cy + 4.7, '#ffe9a8', 7);
  }
}
function cstInfo(pr, side, st) {
  const c = st.c, parts = [`rank ${RANKS[c.tier | 0]}`, `×${st.n} in your ${side ? 'Storage' : 'bag'}`];
  if (!side && st.free.length < st.n) parts.push(st.free.length ? `${st.n - st.free.length} in use, ${st.free.length} can move` : `${CST_WHY[cstWhy(pr, c)]}, stays in your bag`);
  if (typeof isKi === 'function' && isKi(c)) parts.push("the Dojo Master's gift, never sold");
  else if (c.hl) parts.push('a level card');
  else parts.push(`${sellCard(c)} G each`);
  return parts.join(' · ');
}
function cstDraw(game, m, now) {
  const pr = game.profile, S = cstState(m), St = cstStore(pr), q = S.q, L = [cstStacks(pr, 0, q), cstStacks(pr, 1, q)], C = CST.cols, R = CST.rows, W = CST.win;
  ctx.fillStyle = 'rgba(14,8,4,0.68)'; ctx.fillRect(0, 0, VW, VH);
  zWindow(W.x, W.y, W.w, W.h);
  goldText('STORAGE', VW / 2, W.y + 15, 13, { spacing: 2, glow: 'rgba(255,200,80,0.5)' });
  { const gs = `${pr.gold || 0} G`; text(gs, W.x + W.w - 16, W.y + 15, '#ffd23f', 8, 'right'); iconCentered('items', homeIcon(21), W.x + W.w - 22 - textW(gs, 8), W.y + 15, 11); }
  // the CARDS / GEAR tabs
  [`CARDS (${St.cards.length})`, `GEAR (${St.gear.length})`].forEach((t, i) => {
    const T = CST.tabs[i], on = i === 0, hov = !on && hovered(T.x, T.y, T.w, T.h);
    ctx.fillStyle = on ? 'rgba(255,215,120,0.25)' : hov ? 'rgba(90,60,30,0.6)' : 'rgba(0,0,0,0.35)'; rrect(ctx, T.x, T.y, T.w, T.h, 4); ctx.fill();
    ctx.strokeStyle = on ? '#ffd23f' : 'rgba(201,168,90,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, T.x + 0.4, T.y + 0.4, T.w - 0.8, T.h - 0.8, 4); ctx.stroke();
    text(t, T.x + T.w / 2, T.y + T.h / 2 + 0.4, on ? '#ffe9a8' : '#c9c1a8', 7.5);
  });
  // SORT, the two counts, FIND
  { const O = CST.sort, hov = hovered(O.x, O.y, O.w, O.h);
    ctx.fillStyle = hov ? 'rgba(90,60,30,0.9)' : 'rgba(40,26,14,0.85)'; rrect(ctx, O.x, O.y, O.w, O.h, 4); ctx.fill();
    ctx.strokeStyle = hov ? '#e8c878' : 'rgba(201,168,90,0.75)'; ctx.lineWidth = 0.8; rrect(ctx, O.x + 0.5, O.y + 0.5, O.w - 1, O.h - 1, 4); ctx.stroke();
    text(`SORT · ${['RANK', 'NAME', 'NEWEST'][(pr.storeSort | 0) % 3]} (O)`, O.x + O.w / 2, O.y + O.h / 2 + 0.5, '#ffe9a8', 7); }
  { const a = `Bag ${pr.cards.length}/${CARD_BAG_MAX}`, b = `Storage ${St.cards.length}/${HOME_STORE_CAP}`, sep = '   ·   ', y = CST.sort.y + 7.5;
    const wa = textW(a, 8), ws = textW(sep, 8), wb = textW(b, 8), x0 = 281 - (wa + ws + wb) / 2;
    text(a, x0, y, pr.cards.length >= CARD_BAG_MAX ? '#ff9a7a' : '#f4ecd8', 8, 'left'); text(sep, x0 + wa, y, '#9a917c', 8, 'left');
    text(b, x0 + wa + ws, y, St.cards.length >= HOME_STORE_CAP ? '#ff9a7a' : '#f4ecd8', 8, 'left'); }
  if (typeof findBar === 'function') { const F = CST.find; m.cstFind = findBar(m, F.x, F.y, F.w, F.h, now, { count: m.findQ || m.findOn ? L[0].length + L[1].length : null, chipW: 40 }); }
  // the two sides
  S.hov = null;
  for (const sd of [0, 1]) {
    const P = CST.pan[sd], on = S.side === sd, list = L[sd], n = cstList(pr, sd).length, cap = cstCap(sd);
    ctx.fillStyle = on ? 'rgba(0,0,0,0.34)' : 'rgba(0,0,0,0.24)'; rrect(ctx, P.x, P.y, P.w, P.h, 5); ctx.fill();
    ctx.strokeStyle = on ? '#ffd23f' : 'rgba(201,168,90,0.45)'; ctx.lineWidth = on ? 1.1 : 0.8; rrect(ctx, P.x + 0.5, P.y + 0.5, P.w - 1, P.h - 1, 5); ctx.stroke();
    const name = sd ? 'STORAGE' : 'BAG', nw = textW(name, 8.5);
    text(name, P.x + 9, P.y + 9.5, on ? '#ffe9a8' : '#c9c1a8', 8.5, 'left');
    text(`${n}/${cap}`, P.x + 15 + nw, P.y + 9.5, n >= cap ? '#ff9a7a' : '#e8dcc0', 7.5, 'left');
    const tk = S.tickSide === sd && S.tick.size ? cstTicked(pr, S) : null;
    text(tk ? `${tk.stacks.length} ticked · ${tk.cards.length} card${tk.cards.length === 1 ? '' : 's'}` : `${list.length} kind${list.length === 1 ? '' : 's'}${q ? ' found' : ''}`, P.x + P.w - 12, P.y + 9.5, tk ? CST.ok : '#bcae94', 7, 'right');
    for (let i = 0; i < C * R; i++) {
      const idx = S.scroll[sd] * C + i, p = cstCell(sd, i), x = p.x + 2, y = p.y + 3;
      if (idx >= list.length) { ctx.strokeStyle = 'rgba(201,168,90,0.14)'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.5, y + 0.5, CST.tw - 1, CST.th - 1, 3); ctx.stroke(); continue; }
      const st = list[idx], hov = hovered(x, y, CST.tw, CST.th);
      if (hov) S.hov = { side: sd, st };
      cstTile(pr, sd, st, x, y, now, (on && idx === S.cur[sd]) || hov, S.tickSide === sd && S.tick.has(st.key));
    }
    if (!list.length) {
      const msg = q ? `No names here have "${q}" in them` : sd ? 'Storage is empty' : 'No cards in your bag';
      text(msg, P.x + P.w / 2, P.y + 110, '#e8dcc0', 8);
      if (!q) text(sd ? 'Enter or M sends cards here from your bag' : 'Enter or M brings cards back from Storage', P.x + P.w / 2, P.y + 124, '#bcae94', 7);
    }
    const max = cstMaxScroll(list.length), B = cstBar(sd);
    if (max > 0) {
      const th = Math.max(16, B.h * R / (max + R)), ty = B.y + (B.h - th) * S.scroll[sd] / max, g = ctx.createLinearGradient(B.x, 0, B.x + B.w, 0);
      g.addColorStop(0, '#fff0b8'); g.addColorStop(0.5, '#e0a832'); g.addColorStop(1, '#8a5a14');
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, B.x, B.y, B.w, B.h, 2.5); ctx.fill(); ctx.fillStyle = g; rrect(ctx, B.x, ty, B.w, th, 2.5); ctx.fill();
    }
  }
  // the line under the sides: the card pointed at (or the cursor's)
  { const H = S.hov || (L[S.side][S.cur[S.side]] ? { side: S.side, st: L[S.side][S.cur[S.side]] } : null), y = CST.btnY - 8;
    if (H) {
      const c = H.st.c, col = rankColor(c.tier | 0, CARD_STILL), nm = H.st.name, sz = 8;
      text(nm, 20, y, col[0] === '#' ? col : '#ffe9a8', sz, 'left');
      text('·  ' + cstInfo(pr, H.side, H.st), 26 + textW(nm, sz), y, '#e8e2cf', 7.5, 'left');
    } }
  // the buttons, in the panel style
  for (const b of cstButtons(pr, m, S, L)) {
    const hov = !b.off && hovered(b.x, b.y, b.w, b.h), armed = b.id === 'sell' && m.confirm && String(m.confirm).startsWith('sell:');
    ctx.save(); if (b.off) ctx.globalAlpha = 0.5;
    ctx.fillStyle = armed ? 'rgba(110,40,40,0.95)' : hov ? 'rgba(90,50,20,0.95)' : 'rgba(40,24,12,0.9)'; rrect(ctx, b.x, b.y, b.w, b.h, 5); ctx.fill();
    ctx.strokeStyle = goldFrameGrad(b.y, b.h); ctx.lineWidth = 1; rrect(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 5); ctx.stroke();
    textIn(b.w - 6, b.label, b.x + b.w / 2, b.y + b.h / 2 + 0.4, b.col || '#ffe9a8', fitSize(b.label, b.w - 8, 7.5, 7));
    ctx.restore();
  }
  text(m.findOn ? 'Type a name · Backspace: undo a letter · Enter: done · Esc: clear'
    : 'Tab: other side · Enter: move one · Shift+Enter: stack · Space: tick · T: tick all · M: move ticked · X: sell · O: sort · /: find · G: gear · P: auto-sell · Esc: close',
  VW / 2, W.y + W.h + 9, m.confirm ? '#ffb8a0' : '#c9c1a8', 7);
}

// ---- the chest's CARDS tab runs this screen; its GEAR tab stays home.js's list
{
  const ub = updateStorage, db = drawStorage;
  updateStorage = (game, m, ...a) => (m && !m.tab && game.profile ? cstUpdate(game, m) : ub(game, m, ...a));
  drawStorage = (game, m, now, ...a) => (m && !m.tab && game.profile ? cstDraw(game, m, now) : db(game, m, now, ...a));
}
