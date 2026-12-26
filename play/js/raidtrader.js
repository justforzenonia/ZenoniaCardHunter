'use strict';
// THE RAID TRADER (2026-12-22, the user's item 2, with items 7, 8, 12 and 13 that feed into it; mockups _mockups/raid_update/
// ru_2_trader.jpg, ru_7_raid_fight_revive.jpg, ru_12_smith_reforge_kit.jpg, ru_13_key_items_tab.jpg). A merchant in every raid
// room (onlineraid.js) who takes RAID TOKENS (R): each raid boss a hunter helps to fell gives 2 R (pr.rtok; ORAID.pay). The user's prices:
//   SSS+ ASCENSION CARD  12 R  you give it a card (any but a level card) and that card becomes rank SSS+
//   HUNTER'S GRIMOIRE    20 R  the "book upgrade": "truly mix and match cards and use it in any slot": a fusion card may sit on
//                              Q / E / R, and casting it casts every card it is mixed from, together. Fusing copies of one
//                              card stacks it: each copy casts.
//   AUTO PLANTER          8 R  a KEY item: seeds you pick up, and those already in your bag, go into free plots at home
//   MENDING KIT           6 R  a KEY item with 3 uses: the moment a piece of gear breaks it is mended. A Smith reforges it.
//   REVIVE CARD           2 R  raids only: beside a fallen partner, C (or the prompt) brings them straight back at full health
// KEY ITEMS sit in the bag's KEY page (K, or its button): they never sell and never go to the pantry.
const RTR = { npc: '125', name: 'Raid Trader', at: { x: 120, y: 246 }, near: 30, col: '#ffd27a',
  price: { asc: 12, grim: 20, plant: 8, mend: 6, rv: 2 }, mendUses: 3, reforgeG: 600, plantEvery: 1500 };
const rTok = pr => pr.rtok || 0;
const keyItems = pr => pr.keyItems || (pr.keyItems = {});
const grimOn = pr => !!(pr && pr.grimoire);
// the R coin (the Z coin's own pixels with an R: assets/rtoken.png), drawn at any size without smoothing
function drawRTok(cx, cy, s) {
  const im = img('assets/rtoken.png'); if (!im || im.complete === false || !im.naturalWidth) return;
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, Math.round(cx - s / 2), Math.round(cy - s / 2), s, s); ctx.restore();
}
// a round badge with a sign in it, for the rows with no item icon (the Grimoire, the Mending Kit)
function rtrGem(x, y, col, sign) {
  ctx.fillStyle = 'rgba(12,8,5,0.85)'; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, 7.5, 0, Math.PI * 2); ctx.stroke(); text(sign, x, y + 0.5, col, 8);
}

// ---- THE TRADER IN THE ROOM: drawn on every screen (each hunter shops with their own save), beside the pads
function rtrObject() {
  return { x: RTR.at.x, y: RTR.at.y, bottom: RTR.at.y, rtr: true, draw: (o, now) => {
    const B = D.npcs[RTR.npc]; if (!B) return;
    const seq = B.anims.idle[2] || B.anims.idle[0], e = seq[Math.floor(now / 260) % seq.length];
    drawBankFrameF(B, e, o.x, o.y, { pal: 0 });
  } };
}
{
  const base = orRoomWorld;
  orRoomWorld = () => { const w = base(); w.objects.push(rtrObject()); return w; };
}
{
  const base = netGuestWorld;
  netGuestWorld = (game, T2) => { const w = base(game, T2); if (w && T2 && T2.or && !T2.ora) w.objects.push(rtrObject()); return w; };   // (not in the arena: onlineraid.js)
}
const rtrNear = w => { const p = w && w.player; return !!p && !w.oraArena && !p.dead && Math.hypot(p.x - RTR.at.x, p.y - RTR.at.y) < RTR.near; };
// its name over its head, and "Enter: trade" when you stand by it (world space: onlineraid.js draws names here too)
{
  const base = drawNetRevive;
  drawNetRevive = (game, w, now) => {
    base(game, w, now);
    if (!orIn(game) || game.world.oraArena) return;   // (the trader stays in the waiting room)
    const y = RTR.at.y - 40, s = RTR.name, wv = textW(s, 7) + 22;
    ctx.fillStyle = 'rgba(16,10,6,0.8)'; rrect(ctx, RTR.at.x - wv / 2, y - 6, wv, 12, 4); ctx.fill();
    drawRTok(RTR.at.x - wv / 2 + 8, y, 9); text(s, RTR.at.x + 5, y + 0.2, RTR.col, 7);
    if (rtrNear(w)) { const t = 'Enter: trade', tw = textW(t, 7) + 10; ctx.fillStyle = 'rgba(16,10,6,0.8)'; rrect(ctx, RTR.at.x - tw / 2, RTR.at.y + 20, tw, 12, 4); ctx.fill(); text(t, RTR.at.x, RTR.at.y + 26.2, '#ffffff', 7); }
  };
}
// Enter beside it opens the counter (before the room's own keys: onlineraid.js orKeys)
{
  const base = orKeys;
  orKeys = game => {
    const w = game.world;
    if (!game.menu && rtrNear(w) && hit('Enter', 'NumpadEnter')) { consume('Enter'); consume('NumpadEnter'); game.openMenu(rtrMenu()); return; }
    return base(game);
  };
}

// ---- THE COUNTER
function rtrMenu() { return { type: 'rtrader', cur: 0, scroll: 0 }; }
function rtrRows(game) {
  const pr = game.profile, K = keyItems(pr), now = performance.now(), have = rTok(pr), P = RTR.price;
  const row = (id, o) => Object.assign({ id, right: `${P[id]} R`, rightCol: have >= P[id] ? '#ffd23f' : '#8a6a4a' }, o);
  const back = (x, y, col) => { try { drawCardBack(x - 7, y - 10, 14, 20, now, { glow: col, blur: 5 * RES }); } catch (e) {} };
  return [
    row('asc', { draw: (x, y) => back(x, y, 'rgba(255,120,240,0.8)'), name: 'SSS+ Ascension Card', sub: 'Give it any card (not a level card): that card becomes rank SSS+', col: '#ff9af0' }),
    grimOn(pr) ? row('grim', { draw: (x, y) => rtrGem(x, y, '#e0b0ff', '❖'), name: 'Hunter\'s Grimoire · yours', sub: 'Fusion cards fit Q/E/R and cast every card they are mixed from', right: 'OWNED', rightCol: '#8fffb0', col: '#e0b0ff' })
      : row('grim', { draw: (x, y) => rtrGem(x, y, '#e0b0ff', '❖'), name: 'Hunter\'s Grimoire (book upgrade)', sub: 'Fusion cards fit Q/E/R and cast every card they are mixed from', col: '#e0b0ff' }),
    K.planter ? row('plant', { icon: itemIcon('seed_wheat'), name: 'Auto Planter · KEY ITEM · yours', sub: 'Switch it on or off in your bag\'s KEY page (Tab, then K)', right: 'OWNED', rightCol: '#8fffb0', col: '#8fffb0' })
      : row('plant', { icon: itemIcon('seed_wheat'), name: 'Auto Planter · KEY ITEM', sub: 'Seeds you pick up, and those in your bag, go into free plots at home', col: '#8fffb0' }),
    row('rv', { draw: (x, y) => back(x, y, 'rgba(140,255,180,0.8)'), name: `Revive Card  (you have ${pr.rvCards || 0})`, sub: 'Raids only: C beside a fallen partner brings them straight back', col: '#8fffd0' }),
    K.mend ? row('mend', { draw: (x, y) => rtrGem(x, y, '#ffb84a', '⚒'), name: `Mending Kit · KEY ITEM · ${K.mend.uses}/${RTR.mendUses} uses`, sub: 'Out of uses? A Smith reforges it (REPAIR tab)', right: 'OWNED', rightCol: '#8fffb0', col: '#ffd27a' })
      : row('mend', { draw: (x, y) => rtrGem(x, y, '#ffb84a', '⚒'), name: 'Mending Kit · KEY ITEM', sub: `Mends gear the moment it breaks · ${RTR.mendUses} uses`, col: '#ffd27a' }),
  ];
}
// (while the counter or the card list is up, what happened is said inside the panel: a toast would cover its top row)
function rtrSay(game, s, col) {
  const m = game.menu; if (m && (m.type === 'rtrader' || m.type === 'rtrasc')) m.say = { s, col: col || '#ffe9a8', at: performance.now() }; else game.toast(s, col);
}
{
  const base = drawToasts;
  drawToasts = (...a) => { const g = window.GAME, m = g && g.menu; if (!m || (m.type !== 'rtrader' && m.type !== 'rtrasc')) return base(...a); const T = g.toasts; g.toasts = []; try { return base(...a); } finally { g.toasts = T; } };
}
function rtrSayDraw(m) {
  const S = m.say; if (!S || performance.now() - S.at > 4000) return;
  const y = PM.y + PM.h - 44, wv = Math.min(PM.w - 40, textW(S.s, 7.5) + 20);
  ctx.fillStyle = 'rgba(12,8,5,0.9)'; rrect(ctx, VW / 2 - wv / 2, y - 7, wv, 14, 4); ctx.fill();
  ctx.strokeStyle = hexA(S.col, 0.7); ctx.lineWidth = 1; rrect(ctx, VW / 2 - wv / 2 + 0.5, y - 6.5, wv - 1, 13, 4); ctx.stroke();
  text(S.s, VW / 2, y + 0.3, S.col, 7.5);
}
function rtrPay(game, id) {
  const pr = game.profile, cost = RTR.price[id];
  if (rTok(pr) < cost) { rtrSay(game, `Not enough Raid tokens: ${cost} R (you have ${rTok(pr)}). A raid win gives ${orPay(1)} to ${orPay(OR_LV.max)} R, by its level.`, '#ff9a8a'); return false; }
  pr.rtok = rTok(pr) - cost; return true;
}
function updateRtrader(game, m) {
  const pr = game.profile, rows = rtrRows(game), nav = panelNav(m, rows.length), r = rows[m.cur];
  if (nav.back) { game.closeMenu(); return; }
  if (!nav.ok || !r || r.right === 'OWNED') return;
  const K = keyItems(pr);
  if (r.id === 'asc') { if (rTok(pr) < RTR.price.asc) { rtrPay(game, 'asc'); return; } game.openMenu(rtrAscMenu(m)); return; }
  const P = RTR.price[r.id];
  zAsk({ title: `BUY · ${P} R`, name: r.name.replace(/ ·.*$| \(.*$/, ''), nameCol: r.col, lines: [r.sub, `You have ${rTok(pr)} R`], yes: 'BUY', no: 'NOT NOW', col: RTR.col, onYes: () => {
    if (!rtrPay(game, r.id)) return;
    if (r.id === 'grim') { pr.grimoire = true; rtrSay(game, 'THE HUNTER\'S GRIMOIRE is yours: fusion cards now fit Q / E / R', '#e0b0ff'); }
    else if (r.id === 'plant') { K.planter = { on: true, day: dayNo(), n: 0 }; rtrSay(game, 'AUTO PLANTER is on: seeds go straight into free plots at home', '#8fffb0'); }
    else if (r.id === 'mend') { K.mend = { uses: RTR.mendUses }; rtrSay(game, `MENDING KIT: broken gear is mended at once · ${RTR.mendUses} uses`, '#ffd27a'); }
    else if (r.id === 'rv') { pr.rvCards = (pr.rvCards || 0) + 1; rtrSay(game, `REVIVE CARD bought · you have ${pr.rvCards}`, '#8fffd0'); }
    game.refreshPlayer(); game.save();
  } });
}
function drawRtrader(game, m, now) {
  const pr = game.profile;
  panelMenu(m, { title: 'RAID TRADER', rows: rtrRows(game), info: `Each raid win gives ${orPay(1)} to ${orPay(OR_LV.max)} Raid tokens (R), more at higher levels.`, keys: '↑↓ choose · Enter buy · Esc close' }, now);
  const s = `× ${rTok(pr)}`; text(s, PM.x + PM.w - 18, PM.y + 16, '#ffe9a8', 8.5, 'right'); drawRTok(PM.x + PM.w - 28 - textW(s, 8.5), PM.y + 16, 14);
  rtrSayDraw(m);
}
MAIN_MENU_UPDATE.rtrader = (g, m, d) => updateRtrader(g, m, d);
MAIN_MENU_DRAW.rtrader = (g, m, n) => drawRtrader(g, m, n);
BG_MENU_FULL.add('rtrader');

// ---- THE SSS+ ASCENSION CARD: pick the card that becomes SSS+ (level cards show a level, not a rank: never; SSS+ already: no)
// (2026-12-26, the user: "has to be a better menu ... i have to scroll for my card": a grid of 24 cards, those you use first, chips to
// show only some, a sort, FIND by name (cardsearch.js), the card now and at SSS+ side by side with its numbers, one ASCEND button.
// It stays open afterwards, the new SSS+ card glowing. A fusion ascends with every card inside it: defs.js fuseInside.)
const rtrAscable = c => c && !c.hl && (c.tier || 0) < 9;
const RAS = {
  B: { x: 14, y: 22, w: 612, h: 312 }, col: '#ff9af0',
  now: { x: 32, y: 60, w: 72, h: 100 }, then: { x: 124, y: 60, w: 72, h: 100 }, mid: 114, lines: 196,
  chips: [['all', 'ALL', 34], ['deck', 'MY DECK', 56], ['fusion', 'FUSION', 50], ['ki', 'KI', 28]], chipX: 212, chipY: 52, chipH: 17,
  sort: { x: 392, w: 98 }, find: { x: 494, w: 116 }, sorts: ['rank', 'newest', 'element'],
  grid: { x: 212, y: 75, cw: 49.5, ch: 74, cols: 8, rows: 3 }, btn: { x: 34, y: 300, w: 160, h: 22 }, foot: 306,
};
const RAS_HAS = { all: () => true, deck: (c, pr) => inUse(pr, c) > 0, fusion: c => !!c.fusion, ki: c => isKi(c) };
function rtrAscMenu(back) { return { type: 'rtrasc', cur: 0, scroll: 0, only: 'all', sort: 0, back }; }
// one list per frame's worth of the same choices: the cards you use first, then the sort
function rtrAscList(pr, m = {}) {
  const at = new Map(pr.cards.map((c, i) => [c, i])), k = m.sort || 0, rank = (a, b) => (b.tier || 0) - (a.tier || 0);
  const by = k === 1 ? () => 0 : k === 2 ? (a, b) => String(cardElement(a)).localeCompare(String(cardElement(b))) || rank(a, b) : rank;
  return pr.cards.filter(c => rtrAscable(c) && RAS_HAS[m.only || 'all'](c, pr) && findMatch(cardName(c), m.findQ)).sort((a, b) => inUse(pr, b) - inUse(pr, a) || by(a, b) || at.get(b) - at.get(a));
}
function rtrAscSay(m, s, col) { m.say = { s, col, at: performance.now() }; }
const rtrAscPick = (pr, m, list) => (m.done && pr.cards.includes(m.done.c) ? m.done.c : list[m.cur]);
function rtrAscend(game, m, c) {
  const pr = game.profile;
  if (rTok(pr) < RTR.price.asc) { rtrAscSay(m, `You need ${RTR.price.asc} R (you have ${rTok(pr)}). Win raids for more.`, '#ff9a8a'); return; }
  zAsk({ title: `ASCEND TO SSS+ · ${RTR.price.asc} R`, name: cardName(c), nameCol: '#ffc8f6', lines: [`Rank ${RANKS[c.tier || 0]} becomes SSS+. This can't be undone.`, ...(c.fusion ? ['Every card inside it counts as SSS+ too.'] : []), `You have ${rTok(pr)} R`], yes: 'ASCEND', no: 'NOT NOW', col: RAS.col, onYes: () => {
    if (!pr.cards.includes(c) || !rtrAscable(c) || !rtrPay(game, 'asc')) return;
    const was = JSON.parse(JSON.stringify(c)); c.tier = 9; bumpStat('ascended');
    if (game.world && game.world.player) game.world.rings.push({ x: game.world.player.x, y: game.world.player.y, r: 24, t: 0, col: RAS.col });
    m.done = { c, was, at: performance.now() }; m.say = null; if (typeof cuePlay === 'function') cuePlay([523, 659, 784]);
    game.refreshPlayer(); game.save();
  } });
}
function updateRtrAsc(game, m) {
  if (zAskUpdate(game)) return;   // (the ASCEND? panel is open)
  const pr = game.profile, G = RAS.grid, back = () => game.openMenu(m.back || rtrMenu());
  if (findBarClick(m, m.findRect)) { m.done = null; return; }
  if (!m.findOn && (hit('Slash', 'NumpadDivide') || typed.includes('/'))) { m.done = null; findStart(m); return; }
  if (!m.findOn && m.findQ && hit('Escape')) { findClear(m); pressed.clear(); return; }   // (Esc clears a search before it goes back)
  findTyping(m);
  if (hit(...KEYS_BACK)) { back(); return; }
  const only = id => { m.only = id; m.cur = 0; m.scroll = 0; m.done = null; }, order = () => { m.sort = ((m.sort || 0) + 1) % RAS.sorts.length; m.cur = 0; m.scroll = 0; m.done = null; };
  let cx = RAS.chipX; for (const [id, , w] of RAS.chips) { if (clicked(cx, RAS.chipY, w, RAS.chipH)) { only(id); return; } cx += w + 3; }
  if (hit('KeyF')) { const i = RAS.chips.findIndex(q => q[0] === m.only); only(RAS.chips[(i + 1) % RAS.chips.length][0]); return; }
  if (hit('KeyO') || clicked(RAS.sort.x, RAS.chipY, RAS.sort.w, RAS.chipH)) { order(); return; }
  const list = rtrAscList(pr, m), n = list.length;
  if (mouse.wheel) { const top = Math.max(0, Math.ceil(n / G.cols) - G.rows); m.scroll = clamp(m.scroll + Math.sign(mouse.wheel), 0, top); mouse.wheel = 0; m.cur = clamp(m.cur, m.scroll * G.cols, Math.max(0, Math.min(n - 1, (m.scroll + G.rows) * G.cols - 1))); }
  for (let i = 0; i < G.cols * G.rows; i++) {
    const at = m.scroll * G.cols + i; if (at >= n) break;
    if (clicked(G.x + (i % G.cols) * G.cw, G.y + Math.floor(i / G.cols) * G.ch, G.cw - 3, G.ch - 3)) { m.cur = at; m.done = null; return; }
  }
  const was = m.cur, k = gridNav(m, n, G.cols); keepVisible(m, G.cols, G.rows); if (m.cur !== was || (m.done && (k.l || k.r || k.u || k.d))) m.done = null;
  const c = rtrAscPick(pr, m, list), B = RAS.btn, press = clicked(B.x, B.y, B.w, B.h);
  if (m.done) { if (press || k.ok) m.done = null; return; }
  if (c && (press || k.ok)) rtrAscend(game, m, c);
}
// what SSS+ gives this card, as short lines: [label, now, at SSS+]
function rtrAscGains(was) {
  const up = Object.assign({}, was, { tier: 9 }), L = [];
  if (was.fusion) L.push(['Power', fusionPower(was), fusionPower(up)]);
  const a = cardSpell(was), b = cardSpell(up);
  if (a && a.stat) L.push([a.sup.label, a.stat, b.stat]); else if (a) L.push(['Power', a.power, b.power]);
  if (a && !(a.sup && a.sup.flat)) L.push(['Cooldown', `${(a.cd / 1000).toFixed(1)}s`, `${(b.cd / 1000).toFixed(1)}s`]);
  const P = cardPassives(was), Q = cardPassives(up); P.slice(0, 2).forEach((p, i) => { const q = Q[i]; if (!q || !PASSIVES[p.id]) return; const f = z => (z.id === 'regen' || z.id === 'mana') && (z.tier || 0) < REGEN_TIER ? 'No regeneration before SSS+' : PASSIVES[z.id].fmt(passiveValue(z.id, z.tier) * (z.mul || 1)); L.push([null, f(p), f(q).replace(/ \(SSS\+.*\)$/, '')]); });
  return L;
}
function rtrAscChip(x, y, w, h, s, on, col) {
  const hov = hovered(x, y, w, h);
  ctx.fillStyle = on ? 'rgba(255,154,240,0.26)' : hov ? 'rgba(90,60,30,0.9)' : 'rgba(40,26,14,0.85)'; rrect(ctx, x, y, w, h, 4); ctx.fill();
  ctx.strokeStyle = on ? RAS.col : hov ? '#e8c878' : 'rgba(201,168,90,0.75)'; ctx.lineWidth = on ? 1.1 : 0.8; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 4); ctx.stroke();
  text(s, x + w / 2, y + h / 2 + 0.5, on ? '#ffffff' : col || '#ffe9a8', 7);
}
function drawRtrAsc(game, m, now) {
  const pr = game.profile, B = RAS.B, G = RAS.grid, list = rtrAscList(pr, m), n = list.length, touch = findTouch();
  for (let y = 0; y < VH; y += 16) for (let x = 0; x < VW; x += 16) { ctx.fillStyle = ((x + y) / 16) % 2 ? '#332215' : '#3d281a'; ctx.fillRect(x, y, 16, 16); }   // (the altar's checker floor)
  drawIronFrame(B); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 });
  goldTitle('SSS+ ASCENSION', VW / 2, B.y + 18, 13, now);
  const rs = `× ${rTok(pr)}`; text(rs, B.x + B.w - 18, B.y + 18, '#ffe9a8', 8.5, 'right'); drawRTok(B.x + B.w - 28 - textW(rs, 8.5), B.y + 18, 14);
  // left: the card now, and at SSS+
  const c = rtrAscPick(pr, m, list), D = m.done && c === m.done.c ? m.done : null, was = D ? D.was : c, N = RAS.now, T = RAS.then, mid = RAS.mid;
  if (c) {
    const up = Object.assign({}, was, { tier: 9 }), glow = D ? Math.max(0, 1 - (now - D.at) / 1600) : 0;
    text('NOW', N.x + N.w / 2, N.y - 6, '#c9c1a8', 7); text('SSS+', T.x + T.w / 2, T.y - 6, '#ffc8f6', 7);
    ctx.save(); if (D) ctx.globalAlpha = 0.45; drawCardArt(was, N.x, N.y, N.w, N.h, now, { small: true }); ctx.restore();
    ctx.save(); ctx.shadowColor = hexA(RAS.col, 0.55 + 0.45 * glow); ctx.shadowBlur = (6 + 12 * glow) * RES; drawCardArt(up, T.x, T.y, T.w, T.h, now, { small: true }); ctx.restore();
    text('→', mid, N.y + N.h / 2, '#ffe9a8', 12);
    const fit = (s, w, z) => { let L = String(s); while (L.length > 4 && textW(L, z) > w) L = L.slice(0, -2) + '…'; return L; };
    text(fit(cardName(c), 172, 8.5), mid, N.y + N.h + 13, '#fff4e0', 8.5);
    text(D ? 'is rank SSS+ now!' : `Rank ${RANKS[was.tier || 0]} → SSS+${inUse(pr, c) ? ' · in your deck' : ''}`, mid, N.y + N.h + 25, D ? '#ffc8f6' : '#e8d2a0', 7);
    let y = RAS.lines + 4;
    for (const [lab, a, b] of rtrAscGains(was)) {
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; rrect(ctx, 30, y - 7, 168, lab ? 14 : 24, 3); ctx.fill();
      if (lab) { text(fit(lab, 70, 7), 36, y + 0.3, '#c9c1a8', 7, 'left'); text(`${a} → ${b}`, 192, y + 0.3, a === b ? '#c9c1a8' : '#b8ffb0', 7.5, 'right'); y += 17; }
      else { text(fit(a, 158, 7), 36, y + 0.3, '#c9c1a8', 7, 'left'); text(fit(`→ ${b}`, 158, 7), 36, y + 10, a === b ? '#c9c1a8' : '#b8ffb0', 7, 'left'); y += 27; }
    }
    if (was.fusion) wrapLines('Cards inside count as SSS+ too', 160, 7).slice(0, 2).forEach((s, i) => text(s, mid, y + 4 + i * 10, '#ffd27a', 7));
    const can = rTok(pr) >= RTR.price.asc;
    popupButton({ ...RAS.btn, label: D ? 'CHOOSE ANOTHER' : `ASCEND · ${RTR.price.asc} R${touch ? '' : '  [Enter]'}`, primary: !D && can, col: RAS.col }, now);
  } else text('No card chosen', mid, 160, '#c9c1a8', 8);
  // right: the chips, the sort, FIND
  let cx = RAS.chipX; for (const [id, lab, w] of RAS.chips) { rtrAscChip(cx, RAS.chipY, w, RAS.chipH, lab, m.only === id); cx += w + 3; }
  rtrAscChip(RAS.sort.x, RAS.chipY, RAS.sort.w, RAS.chipH, `SORT${touch ? '' : ' (O)'}: ${RAS.sorts[m.sort || 0].toUpperCase()}`, false);
  m.findRect = findBar(m, RAS.find.x, RAS.chipY, RAS.find.w, RAS.chipH, now, { count: m.findQ ? n : null, chipW: 44 });
  // the cards
  if (!n) text(m.findQ ? `No card here has "${m.findQ}" in its name` : m.only !== 'all' ? 'No card here can ascend' : 'Every card you hold is SSS+ already, or a level card', G.x + G.cols * G.cw / 2, G.y + 90, '#e8dcc0', 8);
  for (let i = 0; i < G.cols * G.rows; i++) {
    const at = m.scroll * G.cols + i, x = G.x + (i % G.cols) * G.cw, y = G.y + Math.floor(i / G.cols) * G.ch, w = G.cw - 4.5, h = G.ch - 9; if (at >= n) break;
    const q = list[at]; drawCardArt(q, x, y, w, h, now, { small: true });
    if (inUse(pr, q) > 0) { ctx.fillStyle = 'rgba(12,8,5,0.9)'; rrect(ctx, x + 2, y + h - 5, w - 4, 10, 3); ctx.fill(); ctx.strokeStyle = 'rgba(255,210,122,0.8)'; ctx.lineWidth = 0.7; rrect(ctx, x + 2.4, y + h - 4.6, w - 4.8, 9.2, 3); ctx.stroke(); text('IN DECK', x + w / 2, y + h + 0.4, '#ffd27a', 7); }
    if (at === m.cur && !D) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; rrect(ctx, x - 1.5, y - 1.5, w + 3, h + (inUse(pr, q) > 0 ? 8 : 3), 4); ctx.stroke(); }
  }
  const rowsAll = Math.ceil(n / G.cols);
  if (rowsAll > G.rows) {
    const sx = G.x + G.cols * G.cw, sh = G.rows * G.ch - 8, kh = Math.max(12, sh * G.rows / rowsAll), ky = G.y + (sh - kh) * (m.scroll / (rowsAll - G.rows));
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; rrect(ctx, sx, G.y, 3, sh, 1.5); ctx.fill(); ctx.fillStyle = 'rgba(255,233,168,0.7)'; rrect(ctx, sx, ky, 3, kh, 1.5); ctx.fill();
  }
  const say = m.say && performance.now() - m.say.at < 3500 ? m.say : null, gx = G.x + G.cols * G.cw / 2;
  if (say) text(say.s, gx, RAS.foot, say.col, 7.5);
  else if (n) text(`${n} card${n === 1 ? '' : 's'}${rowsAll > G.rows ? touch ? ' · swipe for more' : ' · scroll for more' : ''} · level cards have no rank`, gx, RAS.foot, '#c9c1a8', 7);
  if (!touch) text('arrows / click: choose · F: show · O: sort · /: find · Enter: ascend · Esc: back', VW / 2, B.y + B.h + 10, '#c9c1a8', 7);
}
MAIN_MENU_UPDATE.rtrasc = (g, m, d) => updateRtrAsc(g, m, d);
MAIN_MENU_DRAW.rtrasc = (g, m, n) => drawRtrAsc(g, m, n);
BG_MENU_FULL.add('rtrasc');

// ---- THE HUNTER'S GRIMOIRE: a fusion card on a spell key is a spell made of every card it is mixed from (copies stack: each
// copy is cast), its power theirs added up, its cost a little under theirs together, its wait the longest of them
function grimSpell(c) {
  const parts = fusionSpells(c).filter(Boolean); if (!parts.length) return null;
  const S = Object.assign({}, parts[0]);
  return Object.assign(S, { name: c.name, parts, tier: c.tier, grim: true, power: parts.reduce((s, q) => s + q.power, 0),
    mp: Math.round(parts.reduce((s, q) => s + q.mp, 0) * 0.7), cd: Math.max(...parts.map(q => q.cd)), desc: `Casts ${parts.map(q => q.name).join(' + ')} together` });
}
{
  const base = profileStats;
  profileStats = pr => {
    const st = base(pr);
    if (grimOn(pr) && st && st.spells) st.spells = (pr.spells || []).map((u, i) => { const c = u && pr.cards.find(x => x.uid === u); return c && c.fusion ? grimSpell(c) : st.spells[i]; });
    return st;
  };
}
{
  const base = castSpell;
  castSpell = (world, a, sp, link, boost = 1) => {
    if (!sp || !sp.parts) return base(world, a, sp, link, boost);
    let r; sp.parts.forEach((q, i) => { const x = base(world, a, q, link, boost); if (!i) r = x; });
    world.spellName = { str: `GRIMOIRE · ${sp.name}`, col: '#e0b0ff', t: 1600, team: a.team };
    return r;
  };
}
// the Spell Deck's card list for a spell key: fusion cards too, with the Grimoire
{
  const base = pickerList;
  pickerList = (pr, m) => grimOn(pr) && !pickFuse(m) ? tfList(pr, m) : base(pr, m);   // (the FUSION place lists fusion cards only: inventory.js)
}
// (N / Shift+N, the best deck, keeps your spells: a fusion card on a key too)
{
  const base = deckKeep;
  deckKeep = pr => { const out = base(pr); if (grimOn(pr)) for (const u of pr.spells || []) if (u && !out.includes(u) && pr.cards.some(c => c.uid === u)) out.push(u); return out.slice(0, deckMax(pr)); };
}

// ---- THE MENDING KIT: the moment a piece breaks it is mended (a charge used); a Smith reforges an empty or used kit
{
  const base = gearWearOne;
  gearWearOne = (game, g, n) => {
    const K = keyItems(game.profile).mend;
    if (g && K && K.uses > 0 && K.auto !== false && !gearBroken(g) && gearDur(g) - n <= 0) {
      g.dur = gearDurMax(g); K.uses--;
      game.toast(`✦ Mending Kit mended ${g.name} · ${K.uses} use${K.uses === 1 ? '' : 's'} left${K.uses ? '' : ': a Smith can reforge it'}`, '#ffd27a'); game.save(); return;
    }
    return base(game, g, n);
  };
}
{
  const base = repairRows;
  repairRows = game => {
    const rows = base(game), pr = game.profile, K = keyItems(pr).mend; if (!K || K.uses >= RTR.mendUses) return rows;
    const price = (RTR.mendUses - K.uses) * RTR.reforgeG;
    rows.unshift({ reforge: true, icon: null, draw: (x, y) => rtrGem(x, y, '#ffb84a', '⚒'), name: 'Reforge Mending Kit', sub: `${K.uses}/${RTR.mendUses} uses · back to ${RTR.mendUses}`, right: `${price} G`, price, rightCol: (pr.gold || 0) >= price ? '#ffd23f' : '#8a6a4a' });
    return rows;
  };
}
{
  const base = repairPick;
  repairPick = (game, r) => {
    if (!r || !r.reforge) return base(game, r);
    const pr = game.profile, K = keyItems(pr).mend; if (!K) return;
    if ((pr.gold || 0) < r.price) { game.toast(`Not enough gold (${r.price} G)`, '#ff8a8a'); return; }
    pr.gold -= r.price; K.uses = RTR.mendUses; game.toast(`Mending Kit reforged · ${RTR.mendUses} uses`, '#ffd27a'); game.save();
  };
}

// CHOOSE WHAT TO MEND (2026-12-24, the user: "dont have an option to select what to repair with the mending repair kit"): Enter on the
// kit (bag, KEY page) lists every worn-down piece, what you wear first, the most worn at the top. Enter asks once, then mends it for
// one use. A switches the kit's own mending at the moment something breaks on or off.
const MEND_AUTO = () => ({ x: PM.x + 18, y: PM.y + PM.h - 26, w: 190, h: 17 });
function mendMenu(back) { return { type: 'mend', cur: 0, scroll: 0, back }; }
function mendRows(pr) {
  const worn = new Set(GEAR_SLOTS.map(k => pr.eq && pr.eq[k]).filter(Boolean)), part = g => gearDur(g) / Math.max(1, gearDurMax(g));
  return (pr.gear || []).filter(g => g && gearDur(g) < gearDurMax(g)).sort((a, b) => (worn.has(b.uid) - worn.has(a.uid)) || part(a) - part(b)).map(g => {
    const d = Math.max(0, Math.ceil(gearDur(g))), mx = gearDurMax(g), bad = gearBroken(g);
    return { ref: g, icon: g.icon, name: `[${RANKS[g.tier]}] ${g.name}`, col: rankColor(g.tier), sub: worn.has(g.uid) ? 'You wear this' : typeof partnerHolds === 'function' && partnerHolds(pr, g.uid) ? 'Your partner holds this' : 'In your bag', right: bad ? 'BROKEN' : `${d} / ${mx}`, rightCol: bad ? '#ff8a8a' : d < mx * 0.3 ? '#ffb060' : '#8fffb0' };
  });
}
MAIN_MENU_UPDATE.mend = (game, m) => {
  const pr = game.profile, K = keyItems(pr).mend, leave = () => { if (m.back) game.openMenu(m.back); else game.closeMenu(); }; if (!K) { leave(); return; }
  const B = MEND_AUTO();
  if (hit('KeyA') || clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; K.auto = K.auto === false; game.save(); return; }
  const rows = mendRows(pr), nav = panelNav(m, rows.length, 0);
  if (nav.back) { consume(...KEYS_BACK); leave(); return; }
  const r = nav.ok && rows[m.cur]; if (!r) return;
  consume(...KEYS_OK);
  if (!(K.uses > 0)) { game.toast(`The Mending Kit is used up: a Smith reforges it for ${RTR.mendUses * RTR.reforgeG} G`, '#ff9a8a'); return; }
  const g = r.ref;
  zAsk({ title: 'MEND THIS PIECE?', name: r.name, nameCol: r.col, lines: [`${r.right} now, good as new after.`, `Takes 1 use: ${K.uses} left, ${K.uses - 1} after.`], yes: 'MEND', no: 'NOT NOW', col: '#ffd27a', onYes: () => {
    if (!(K.uses > 0) || !pr.gear.includes(g)) return;
    const was = gearBroken(g); g.dur = gearDurMax(g); K.uses--; if (was && game.refreshPlayer) game.refreshPlayer();
    if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup();
    game.toast(`✦ Mended ${g.name} · ${K.uses} use${K.uses === 1 ? '' : 's'} left`, '#ffd27a'); game.save();
  } });
};
MAIN_MENU_DRAW.mend = (game, m, now) => {
  const pr = game.profile, K = keyItems(pr).mend; if (!K) return;
  panelMenu(m, { title: `MENDING KIT · ${K.uses} / ${RTR.mendUses} USES`, rows: mendRows(pr), empty: 'All your gear is as good as new.',
    buttons: [{ ...MEND_AUTO(), label: `Mend what breaks by itself: ${K.auto === false ? 'OFF' : 'ON'} [A]`, col: K.auto === false ? '#c9c1a8' : '#8fffb0' }], keys: '↑↓ choose · Enter mend · A auto · Esc back' }, now);
};

// ---- THE AUTO PLANTER: every so often, while it is on, seeds in the bag (just picked up, or there before) go into free plots at
// home: Hearthvale's, and each outpost home's you own. A free plot is empty soil with nothing growing.
function rtrPlantTick(game, dt) {
  const pr = game.profile, P = pr && keyItems(pr).planter; if (!P || !P.on) return;
  if ((rtrPlantTick.t = (rtrPlantTick.t || 0) - dt) > 0) return; rtrPlantTick.t = RTR.plantEvery;
  const seeds = seedIds(pr); if (!seeds.length) return;
  const farm = farmOf(pr), free = farm.map((F, i) => i).filter(i => !plotLocked(pr, i) && !(farm[i] && farm[i].crop));
  if (!free.length) return;
  if (P.day !== dayNo()) { P.day = dayNo(); P.n = 0; }
  let n = 0;
  for (const id of seeds) while (itemCount(pr, id) > 0 && free.length) {
    const i = free.splice(Math.floor(Math.random() * free.length), 1)[0];
    addItem(pr, id, -1); const F = farm[i] = { tilled: true, crop: ITEMS[id].crop, grown: 0, t: Date.now(), wet: 0 };
    if (typeof fertilize === 'function') fertilize(pr, F); n++;
  }
  if (!n) return;
  P.n += n; game.toast(`Auto Planter: ${n} seed${n === 1 ? '' : 's'} planted at home · ${P.n} today`, '#8fffb0'); game.save();
}
{
  const base = updateWorldScene;
  updateWorldScene = dt => { const g = window.GAME; if (g && g.profile) try { rtrPlantTick(g, dt); } catch (e) { console.warn('auto planter', e); } return base(dt); };
}
{
  const base = netGuestFrame;
  netGuestFrame = (game, dt) => { try { rtrPlantTick(game, dt); } catch (e) {} return base(game, dt); };
}

// ---- THE REVIVE CARD (raids): beside a fallen partner, C uses one: they stand up at full health at once. A friend's card goes
// to the host's game as a message; the host's own works on the spot.
function rtrReviveActor(game, w, a, by) {
  Object.assign(a, { dead: false, dying: false, hp: a.maxHp, mp: a.maxMp, state: 'free', coopDown: 0, reviveHold: 0, invuln: 1500 }); setAnim(a, 'idle', true);
  w.rings.push({ x: a.x, y: a.y, r: 24, t: 0, col: '#8fffd0' });
  orSay(game, `${a === w.player ? netName(game.profile) : a.label} is back at full health · ${by}'s Revive Card`);
}
function rtrFallenNear(w) {
  const me = w.player; if (!me || me.dead) return null;
  return w.actors.find(a => a !== me && a.kind === 'player' && a.dead && !a.remove && Math.hypot(a.x - me.x, a.y - me.y) < NPARTY.reviveR + 6) || null;
}
function rtrReviveKey(game) {
  const w = game.world, V = orView(game); if (!V || V.ph !== 'fight' || !hit('KeyC')) return;
  const pr = game.profile, a = rtrFallenNear(w); if (!a) return;
  consume('KeyC');
  if (!(pr.rvCards > 0)) { game.toast('No Revive Cards: the Raid Trader sells them for 2 R', '#ff9a8a'); return; }
  pr.rvCards--; game.save();
  if (game.net.role === 'host') rtrReviveActor(game, w, a, netName(pr));
  else netPlaySend(game, { t: 'orrv', who: a.netWho || a.netGid || 'h' });
  game.toast(`Revive Card used · ${pr.rvCards} left`, '#8fffd0');
}
{
  const base = orKeys;
  orKeys = game => { try { rtrReviveKey(game); } catch (e) { console.warn('revive card', e); } return base(game); };
}
{
  const base = netPlayMsg;
  netPlayMsg = (game, from, m) => {
    if (m && m.t === 'orrv') {
      const w = game.world, R = w && w.oraid; if (!R || R.ph !== 'fight') return;
      const a = m.who === 'h' ? w.player : netGuestActor(w, m.who), G = game.net.guests[from];
      if (a && a.dead) rtrReviveActor(game, w, a, G ? netName(G.prof) : 'a friend');
      return;
    }
    return base(game, from, m);
  };
}
// the prompt beside a fallen partner says so
{
  const base = drawNetRevive;
  drawNetRevive = (game, w, now) => {
    base(game, w, now);
    const V = orIn(game) && orView(game); if (!V || V.ph !== 'fight') return;
    const a = rtrFallenNear(w), n = game.profile.rvCards || 0; if (!a) return;
    text(n ? `C: Revive Card (${n})` : 'Revive Cards: the Raid Trader', a.x, a.y - 66, n ? '#ffffff' : '#c9c1a8', 7);
  };
}

// ---- THE BAG'S KEY PAGE (K on the bag tab, or its button): what each key item does, the Auto Planter's switch
const RTR_KEYBTN = { x: PAGE_L.x + PAGE_L.w - 58, y: PAGE_L.y + 4, w: 48, h: 13 };
function rtrKeyList(pr) {
  const K = keyItems(pr), L = [];
  if (K.planter) L.push({ id: 'planter', name: 'Auto Planter', col: '#8fffb0', icon: itemIcon('seed_wheat'), line: `${K.planter.on ? 'ON' : 'OFF'} · planted ${K.planter.day === dayNo() ? K.planter.n : 0} seeds today`, desc: 'Seeds you pick up or carry are planted in free plots at home.' });
  if (K.mend) L.push({ id: 'mend', name: 'Mending Kit', col: '#ffd27a', gem: '⚒', line: `${K.mend.uses} / ${RTR.mendUses} uses · Enter: choose what to mend`, desc: `Mends any piece you pick. Auto ${K.mend.auto === false ? 'OFF' : 'ON'}: also gear the moment it breaks. A Smith refills it.` });
  if (grimOn(pr)) L.push({ id: 'grim', name: 'Hunter\'s Grimoire', col: '#e0b0ff', gem: '❖', line: 'Fusion cards fit Q / E / R', desc: 'A fusion card on Q/E/R casts every card in it at once. Fused copies stack.' });
  if (pr.rvCards) L.push({ id: 'rv', name: `Revive Cards × ${pr.rvCards}`, col: '#8fffd0', card: true, line: 'Raids only', desc: 'Beside a fallen partner in a raid, C brings them back at full health.' });
  return L;
}
{
  const base = updateBagTab;
  updateBagTab = (game, m) => {
    const pr = game.profile;
    if (m.tab && m.tab !== 'bag') return base(game, m);   // (2026-12-24, the user: "can see key button in level card menu": the level tab borrows the bag's page)
    if (hit('KeyK') || clicked(RTR_KEYBTN.x, RTR_KEYBTN.y, RTR_KEYBTN.w, RTR_KEYBTN.h)) { m.slotFilter = m.slotFilter === 'key' ? null : 'key'; m.cur = 0; m.scroll = 0; mouse.click = false; return; }
    if (m.slotFilter !== 'key') return base(game, m);
    if (hit('KeyG')) { m.slotFilter = 'goods'; m.cur = 0; return; }
    if (hit('KeyF')) { m.slotFilter = null; m.cur = 0; return; }
    const L = rtrKeyList(pr), k = navInput();
    if (k.u) m.cur = Math.max(0, m.cur - 1); if (k.d) m.cur = Math.min(Math.max(0, L.length - 1), m.cur + 1);
    let ok = k.ok;
    const top0 = Math.max(0, m.cur - 3);   // (four rows fit: the list moves with the choice)
    L.forEach((e, i) => { if (i >= top0 && i < top0 + 4 && clicked(PAGE_L.x + 14, PAGE_L.y + 34 + (i - top0) * 54, PAGE_L.w - 28, 50)) { if (m.cur === i) ok = true; m.cur = i; } });
    const e = L[m.cur];
    if (ok && e && e.id === 'planter') { const P = keyItems(pr).planter; P.on = !P.on; game.toast(`Auto Planter ${P.on ? 'ON' : 'OFF'}`, '#8fffb0'); game.save(); }
    if (ok && e && e.id === 'mend') { consume(...KEYS_OK); game.openMenu(mendMenu(m)); return; }
    if (ok && e && e.use) e.use(game, e);
  };
}
{
  const base = drawBagPage;
  drawBagPage = (game, m, now) => {
    if (m.tab && m.tab !== 'bag') return base(game, m, now);
    if (m.slotFilter !== 'key') { base(game, m, now); rtrKeyButton(m, now); return; }
    const pr = game.profile, L = rtrKeyList(pr);
    pageHeader('KEY ITEMS', PAGE_L); rtrKeyButton(m, now);
    if (!L.length) { ink('No key items yet.', PAGE_L.x + PAGE_L.w / 2, 150, INK_SOFT, 9, 'center'); ink('The Raid Trader in every raid room sells them.', PAGE_L.x + PAGE_L.w / 2, 166, INK_SOFT, 7.5, 'center'); }
    const top0 = Math.max(0, m.cur - 3); if (L.length > 4) text(`${m.cur + 1} / ${L.length} ↑↓`, PAGE_L.x + 40, PAGE_L.y + 11, '#ffe9a8', 7);
    L.forEach((e, i) => {
      if (i < top0 || i >= top0 + 4) return;
      const x = PAGE_L.x + 14, y = PAGE_L.y + 34 + (i - top0) * 54, w = PAGE_L.w - 28, sel = i === m.cur;
      ctx.fillStyle = sel ? 'rgba(255,215,120,0.2)' : 'rgba(0,0,0,0.22)'; rrect(ctx, x, y, w, 50, 4); ctx.fill();
      if (sel) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, 49, 4); ctx.stroke(); }
      // (e.art: a picture as tall as the row, 2026-12-25, so the golden cards' coins sit inside their frames; its words move right)
      const ix = x + 14, iy = y + 14, tx = e.art ? x + 42 : x + 30, dx = e.art ? x + 42 : x + 8;
      if (e.art) e.art(x + 21, y + 25); else if (e.icon != null) iconCentered('items', e.icon, ix, iy, 17); else if (e.card) { try { drawCardBack(ix - 7, iy - 10, 14, 20, now, { glow: 'rgba(140,255,180,0.8)', blur: 4 * RES }); } catch (er) {} } else rtrGem(ix, iy, e.col, e.gem);
      text(e.name, tx, y + 9, e.col, 8, 'left'); text(e.line, tx, y + 20, '#ffffff', 7, 'left');
      wrap(e.desc, w - 6 - (dx - x), 7).slice(0, 2).forEach((ln, j) => text(ln, dx, y + 32 + j * 9, '#e8e2cf', 7, 'left'));
    });
    ink('Key items never sell, never go to the pantry', PAGE_L.x + PAGE_L.w / 2, PAGE_L.y + PAGE_L.h - 14, INK_SOFT, 7, 'center');
  };
}
function rtrKeyButton(m, now) {
  const B = RTR_KEYBTN, on = m.slotFilter === 'key', hov = hovered(B.x, B.y, B.w, B.h);
  ctx.fillStyle = on ? 'rgba(255,215,120,0.32)' : hov ? 'rgba(255,215,120,0.18)' : 'rgba(0,0,0,0.4)'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill();
  ctx.strokeStyle = on ? '#ffd23f' : 'rgba(201,168,90,0.7)'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 4); ctx.stroke();
  text('KEY [K]', B.x + B.w / 2, B.y + B.h / 2 + 0.4, '#ffe9a8', 7);
}
