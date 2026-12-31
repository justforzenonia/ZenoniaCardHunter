'use strict';
// ODO'S PACK, AND THE GRAND MARKET (2026-12-31, the user: "the merchants in the tower need more things to sell give me ideas", then of the list "5,6,7,8,9"
// and "Both": those and the picks beside them). A third seller on every merchant floor (50, 100, 150 …), beside the goddess and the Goldsmith:
//   for shards   a blessing you choose · a Graveyard Key · Odo's Map · a Quiet Bell · a Golden Lure · a Mystery Box · a Dog Treat
//   for Jewels   a Stat Tonic (three for every market you have reached) · Level Card Food
//   on every 100th floor, the GRAND MARKET: a Heart Petal (one for every Grand Market reached) · Goldspark Polish · Odo's hat and coat
// Too few loose shards for a price: a Jewel is broken for the rest, and what is over stays yours (tmPay).
// Kept in pr.abyss: hold { key, bell, lure, map (floors left) }, tn (tonics bought), hp (petals bought). A polished gold piece: g.gp (0 to 5).
// What the key, the map and the lure do belongs to whoever leads the climb; a friend's own wait for their own climb. The bell guards its owner anywhere.
const TMK = { grand: 100, near: 50, at: { x: 446, y: 326 }, col: '#ffcf80', tonics: 3, food: 1000, map: 10, polish: 5, polishZ: 0.02, polishK: 0.03,
  box: [[0.44, 'shards'], [0.18, 'coins'], [0.2, 'seeds'], [0.15, 'thing'], [0.03, 'jewel']], seeds: ['seed_tomato', 'seed_pumpkin', 'seed_berry', 'seed_nectarine'] };
AB.npc.odo = { x: TMK.at.x, y: TMK.at.y, name: 'Odo', col: TMK.col };
const TMG = {   // [name, words, shards or Jewels, price, icon]
  bless:  { n: 'A Blessing You Choose', d: 'Any of the twelve, for 10 floors only', sh: 500, ic: ITEM2_BASE + 991 },
  key:    { n: 'Graveyard Key', d: 'Your next fork past your best has a graveyard for sure', sh: 800, ic: ITEM2_BASE + 1042, one: 'key' },
  map:    { n: 'Odo’s Map', d: 'Shows the wrong ways for 10 floors', sh: 400, ic: ITEM2_BASE + 1041, one: 'map' },
  bell:   { n: 'Quiet Bell', d: 'Takes the next silence wave for you', sh: 300, ic: ITEM2_BASE + 1086, one: 'bell' },
  lure:   { n: 'Golden Lure', d: 'The next foe on your road is a golden one', sh: 600, ic: ITEM2_BASE + 961, one: 'lure' },
  box:    { n: 'Mystery Box', d: 'Shards, coins, seeds, a thing of mine, or a Jewel', sh: 500, ic: ITEM2_BASE + 1053 },
  treat:  { n: 'Dog Treat', d: 'A level’s worth of EXP for each partner beside you', sh: 300, ic: ITEM2_BASE + 1035 },
  tonic:  { n: 'Stat Tonic', d: 'PERMANENT: +1 to a stat you choose', jw: 1, ic: ITEM2_BASE + 933 },
  food:   { n: 'Level Card Food', d: '1,000 kills for a level card you choose', jw: 1, ic: ITEM2_BASE + 1058 },
  petal:  { n: 'Heart Petal', d: 'PERMANENT: +1 node of the Goddess’s Heart, on a line you choose', jw: 2, ic: ITEM2_BASE + 1069, grand: true },
  polish: { n: 'Goldspark Polish', d: 'A gold piece a little stronger for good, five times at most', jw: 1, ic: ITEM2_BASE + 1083, grand: true },
  odo:    { n: 'Odo’s Hat and Coat', d: 'Only for looks: a hat, and his coat’s colour at the Stylist', jw: 3, ic: ITEM2_BASE + 317, grand: true },
};
const TM_ORDER = ['tonic', 'food', 'bless', 'key', 'map', 'bell', 'lure', 'box', 'treat'], TM_GRAND = ['petal', 'polish', 'odo'];
const tmHold = pr => { const A = abOf(pr); return A.hold || (A.hold = {}); };
const tmFar = (pr, w) => Math.max(abOf(pr).merch || 0, (w && w.rift && w.rift.m && w.rift.floor) || 0);   // (the furthest merchant floor you stood on)
const tmIsGrand = w => { const Rf = w && w.rift; return !!(Rf && Rf.m && (Rf.floor % TMK.grand === 0 || (Rf.visit && Rf.floor >= TMK.grand))); };   // (from the tower's page every market you reached is open)
const tmLeft = { tonic: (pr, w) => TMK.tonics * Math.floor(tmFar(pr, w) / AB.every) - (abOf(pr).tn || 0), petal: (pr, w) => Math.floor(tmFar(pr, w) / TMK.grand) - (abOf(pr).hp || 0) };
const tmPets = pr => petsOf(pr).filter(k => { const P = petOf(pr, k); return P && !P.dead && P.lv < PET_TOP; });
const tmLvCards = pr => [...(pr.cards || []), ...((pr.storage || {}).cards || [])].filter(c => c && c.hl && (c.hl.lv || 1) < HSOUL.max);
const tmGold = pr => [...(pr.gear || []), ...((pr.storage || {}).gear || [])].filter(g => g && g.gs);
const tmGuest = () => !!(GAME.net && GAME.net.role === 'guest');
// why a thing can't be bought just now ('' : it can)
function tmNo(pr, w, k) {
  if (TMG[k].one && tmHold(pr)[TMG[k].one] > 0) return k === 'map' ? `${tmHold(pr).map} floors left` : 'You carry one';
  if (k === 'bless' && tmGuest()) return 'The leader picks';
  if (k === 'tonic' && tmLeft.tonic(pr, w) <= 0) return 'Sold out';
  if (k === 'petal') { if (!heartCard(pr)) return 'Needs her Heart'; if (tmLeft.petal(pr, w) <= 0) return 'Sold out'; }
  if (k === 'treat' && !tmPets(pr).length) return petsOf(pr).length ? 'Full grown' : 'No partner';
  if (k === 'food' && !tmLvCards(pr).length) return 'No level card';
  if (k === 'polish') { const L = tmGold(pr); if (!L.length) return 'No gold piece'; if (!L.some(g => (g.gp || 0) < TMK.polish)) return 'All polished'; }
  if (k === 'odo' && hatgHas(pr, 'hat:odo')) return 'YOURS';
  return '';
}
function tmRows(pr, w) {
  const A = abOf(pr); return [...(tmIsGrand(w) ? TM_GRAND : []), ...TM_ORDER].map(k => { const G = TMG[k], no = tmNo(pr, w, k), can = tmCan(A, G), n = tmLeft[k] && !no ? tmLeft[k](pr, w) : 0;
    return { k, icon: G.ic, name: n ? `${G.n} · ${n} left` : G.n, sub: G.d, no, cost: G, right: no || String(G.jw || G.sh), rightCol: no ? '#c9c1a8' : can ? '#ffffff' : '#ff9a8a', col: G.grand ? '#ffd23f' : '#ffe9c0', dim: !!no }; });
}
const tmCan = (A, G) => (G.jw ? A.jw >= G.jw : A.sh + A.jw * AB.jewel >= G.sh);
function tmPay(pr, G) {
  const A = abOf(pr); if (!tmCan(A, G)) return false; if (G.jw) { A.jw -= G.jw; return true; }
  if (A.sh < G.sh) { A.jw--; A.sh += AB.jewel; } A.sh -= G.sh; return true;
}
const tmPrice = G => (G.jw ? `${G.jw} Abyssal Jewel${G.jw > 1 ? 's' : ''}` : `${G.sh} shards`);
function tmAsk(game, k, name, line, then) {
  const pr = game.profile, A = abOf(pr), G = TMG[k]; if (!tmCan(A, G)) { game.toast(`${G.n} costs ${tmPrice(G)} · you have ${G.jw ? A.jw : fmtN(A.sh)}`, '#d8b8ff'); return; }
  zAsk({ title: G.grand ? 'THE GRAND MARKET' : 'ODO’S PACK', name, nameCol: '#ffd23f', lines: [line, `Pay ${tmPrice(G)}?${!G.jw && A.sh < G.sh ? ' It breaks a Jewel.' : ''} You have ${G.jw ? A.jw : fmtN(A.sh)}.`], yes: 'BUY', no: 'NOT NOW', col: '#ffd23f', onYes: () => {
    if (tmNo(pr, game.world, k) || !tmPay(pr, G)) return; then(); abChime(); if (game.net) game.net.profDirty = true; if (game.refreshPlayer) game.refreshPlayer(); game.save(); } });
}
// the things with a choice to make: { title, rows: [{ name, sub, right, icon | draw, go }] }
function tmPick(game, k) {
  const pr = game.profile, w = game.world, K = ATTR_K;
  if (k === 'bless') return { title: 'WHICH BLESSING?', rows: Object.keys(BLESS).map(b => ({ name: BLESS[b].n, sub: BLESS[b].d, col: BLESS[b].col, right: abHas(w, b) ? 'You have it' : '', draw: (x, y) => puSocket(x, y, 9, BLESS[b].ic, BLESS[b].col, true, false), go: () => tmAsk(game, k, BLESS[b].n, `${BLESS[b].d}, for ${AB.floors} floors only`, () => { const sh = w.rift.sh; abBless(game, w, b); w.rift.sh = sh; }) })) };
  if (k === 'tonic') { const full = { foc: attrAll(pr, 'foc') * K.foc >= FOCUS_CAP, dex: attrAll(pr, 'dex') * K.dex >= CRIT_CAP };
    return { title: 'WHICH STAT?', rows: ATTRS.map(A => ({ name: A.full, sub: A.desc + ' per point', col: A.col, right: full[A.id] ? 'FULL' : `+${attrGift(pr, A.id)} won`, no: full[A.id], draw: (x, y) => tmGem(x, y, A), go: () => tmAsk(game, k, `${A.full} +1`, 'PERMANENT: no reset or Regression takes it', () => { const Z = pr.zg || (pr.zg = {}); Z[A.id] = (Z[A.id] || 0) + 1; const Q = abOf(pr); Q.tn = (Q.tn || 0) + 1; game.toast(`PERMANENT: +1 ${A.full}, yours forever`, '#b4ec8a'); }) })) }; }
  if (k === 'petal') return { title: 'WHICH LINE OF HER HEART?', rows: HEART.branches.map((B, i) => ({ name: B.name, sub: `+${B.per}${B.unit} for each node`, col: HEART.col, right: `+${heartGift(pr, i)} won`, draw: (x, y) => puSocket(x, y, 9, '♥', HEART.col, true, false), go: () => tmAsk(game, k, `${B.name} +1 node`, 'PERMANENT: it stays lit whatever happens', () => { const Z = pr.zg || (pr.zg = {}); Z.h = Z.h || HEART.branches.map(() => 0); Z.h[i] = (Z.h[i] || 0) + 1; const Q = abOf(pr); Q.hp = (Q.hp || 0) + 1; game.toast(`PERMANENT: the Goddess’s Heart +1 node on ${B.name}`, HEART.col); }) })) };
  if (k === 'food') return { title: 'WHICH LEVEL CARD?', rows: tmLvCards(pr).map(c => ({ card: c, name: cardName(c), sub: `LV ${c.hl.lv || 1} · ${fmtN(c.hl.k || 0)} / ${fmtN(HSOUL.need(c.hl.lv || 1))} kills`, right: '', col: '#ffe9c0', go: () => tmAsk(game, k, cardName(c), `${fmtN(TMK.food)} kills at once`, () => tmFeed(game, c, TMK.food)) })) };
  if (k === 'polish') return { title: 'WHICH GOLD PIECE?', rows: tmGold(pr).map(g => ({ icon: g.icon, name: g.name, sub: `Stats and Z DAMAGE a little higher · polished ${g.gp || 0} of ${TMK.polish}`, right: (g.gp || 0) >= TMK.polish ? 'DONE' : '', no: (g.gp || 0) >= TMK.polish, col: '#ffe08a', go: () => tmAsk(game, k, g.name, `Its stats +${TMK.polishK * 100}%, Z DAMAGE +${TMK.polishZ * 100}%`, () => { tmShine(g, 1); game.toast(`${g.name} shines a little brighter (${g.gp} of ${TMK.polish})`, '#ffd23f'); }) })) };
  return null;
}
function tmGem(x, y, A) { ctx.fillStyle = A.col; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#3a2414'; ctx.lineWidth = 0.8; ctx.stroke(); text(A.name, x, y + 0.4, '#ffffff', 6.5); }
function tmFeed(game, c, n) {
  const H = c.hl, l0 = H.lv = H.lv || 1; H.k = (H.k || 0) + n; let up = false; while (H.k >= HSOUL.need(H.lv) && H.lv < HSOUL.max) { H.k -= HSOUL.need(H.lv); H.lv++; up = true; } if (up) { c.tier = hsoulTier(H.lv); const t = game.toast; game.toast = () => {}; try { hsoulLevelUp(game, game.world, c); } finally { game.toast = t; } }
  game.toast(up ? `${cardName(c)}: LV ${l0} → LV ${H.lv}` : `${cardName(c)}: ${fmtN(H.k)} / ${fmtN(HSOUL.need(H.lv))} kills`, '#c9a8ff');
}
// POLISH: g.gp steps, kept when the Goldsmith renews the piece for a new season
function tmShine(g, n) { const a = g.gp || 0, b = Math.min(TMK.polish, a + n), k = (1 + b * TMK.polishK) / (1 + a * TMK.polishK); for (const s in g.stats) g.stats[s] = Math.ceil(g.stats[s] * k); g.gp = b; }
{ const base = gsRenew; gsRenew = (game, g) => { const n = g.gp || 0; g.gp = 0; const r = base(game, g); if (n) { tmShine(g, n); if (game.refreshPlayer) game.refreshPlayer(); } return r; }; }
{ const base = skMods; skMods = (world, h) => { const S = base(world, h), pr = h.skp || (window.GAME && GAME.world && h === GAME.world.player ? GAME.profile : null); if (pr && pr.eq) { let n = 0; for (const s of GEAR_SLOTS) { const g = (pr.gear || []).find(x => x.uid === pr.eq[s]); if (g && g.gp && !(typeof gearBroken === 'function' && gearBroken(g))) n += g.gp; } S.dmg += n * TMK.polishZ; } return S; }; }
{ const base = gearLines; gearLines = g => (g && g.gp ? [`Polished ${g.gp} of ${TMK.polish}: Z DAMAGE +${Math.round(g.gp * TMK.polishZ * 100)}%`, ...base(g)] : base(g)); }

// ---- buying at once
function tmBox(game) {
  const pr = game.profile; let r = Math.random(), k = 'shards'; for (const [p, q] of TMK.box) { k = q; if ((r -= p) < 0) break; } let say = '';
  if (k === 'shards') { const n = randi(35, 90) * 10; abGain(game, n); say = `${n} shards`; } else if (k === 'coins') { const n = randi(3, 6); pr.coins = (pr.coins || 0) + n; say = `${n} summon coins`; }
  else if (k === 'seeds') { const s = pick(TMK.seeds), n = randi(6, 12); addItem(pr, s, n); say = `${n} ${ITEMS[s].name}`; } else if (k === 'jewel') { abOf(pr).jw++; say = 'an ABYSSAL JEWEL!'; }
  else { const H = tmHold(pr), t = pick(['bell', 'map', 'lure', 'key'].filter(q => !(H[q] > 0))) || 'bell'; H[t] = t === 'map' ? TMK.map : 1; say = TMG[t].n; }
  game.toast(`The box holds: ${say}`, k === 'jewel' ? '#ffd23f' : '#ffe9a8'); logAdd(game, `Mystery Box: ${say}`, '#ffe9a8');
}
function tmBuy(game, r) {
  const pr = game.profile, k = r.k, G = TMG[k]; if (r.no) { game.toast(`${G.n}: ${r.no}`, '#c9c1a8'); return; }
  if (['bless', 'tonic', 'petal', 'food', 'polish'].includes(k)) { if (!tmCan(abOf(pr), G)) { tmAsk(game, k); return; } game.openMenu({ type: 'abpick', k, cur: 0, scroll: 0 }); return; }
  tmAsk(game, k, G.n, G.d, () => {
    if (G.one) { tmHold(pr)[G.one] = k === 'map' ? TMK.map : 1; if (k === 'map' && !tmGuest()) game.world.rift.map = 1; game.toast(`${G.n}: ${G.d.toLowerCase().replace('odo', 'Odo')}`, TMK.col); }
    else if (k === 'box') tmBox(game);
    else if (k === 'treat') { for (const q of tmPets(pr)) { const P = petOf(pr, q), d = petActor(game.world, q); if (d) petLearn(game, game.world, q, P, d, petXpNeed(P.lv)); else P.xp += petXpNeed(P.lv); } game.toast('Gone in one bite', '#ffd27a'); }
    else if (k === 'odo') { hatgGrant(pr, 'hat:odo'); if (pr.look) pr.look.hat = 'odo'; tmCoat(pr); game.toast('You wear Odo’s hat. His coat’s colour is at the Stylist now', TMK.col); }
  });
}
MAIN_MENU_UPDATE.abgoods = (game, m) => { const w = game.world; if (!abIn(w)) { game.closeMenu(); return; } const rows = tmRows(game.profile, w), nav = panelNav(m, rows.length, 0); if (nav.back) { game.closeMenu(); return; } if (nav.ok && rows[m.cur]) tmBuy(game, rows[m.cur]); };
MAIN_MENU_UPDATE.abpick = (game, m) => { const w = game.world, P = abIn(w) && !tmNo(game.profile, w, m.k) && tmPick(game, m.k); if (!P) { game.openMenu({ type: 'abgoods', cur: 0, scroll: 0 }); return; } const nav = panelNav(m, P.rows.length, 0), r = P.rows[m.cur]; if (nav.back) { const L = tmRows(game.profile, w), i = L.findIndex(q => q.k === m.k); game.openMenu({ type: 'abgoods', cur: Math.max(0, i), scroll: 0 }); return; } if (nav.ok && r && !r.no) r.go(); };
function tmPurse(pr) {   // (as the goddess and the Goldsmith show it: abyss.js)
  abPurse(abOf(pr));
}
MAIN_MENU_DRAW.abgoods = (game, m, now) => {
  const pr = game.profile, w = game.world, rows = tmRows(pr, w), L = tmHeldSay(pr);
  for (const R of rows) if (!R.no) R.coin = goldIcon(R.cost.jw ? 'jewel' : 'shard');
  panelMenu(m, { title: tmIsGrand(w) ? 'THE GRAND MARKET' : 'ODO’S PACK', rows, empty: '', info: L ? `You carry: ${L}` : 'Blessings last 10 floors only. What says PERMANENT is yours forever.', keys: '↑↓ choose · Enter buy · Esc close' }, now); tmPurse(pr);
};
MAIN_MENU_DRAW.abpick = (game, m, now) => { const P = tmPick(game, m.k); if (!P) return; panelMenu(m, { title: P.title, rows: P.rows, empty: '', info: `${TMG[m.k].n} · ${tmPrice(TMG[m.k])}`, keys: '↑↓ choose · Enter pick · Esc back' }, now); tmPurse(game.profile); };
const tmHeldSay = pr => { const H = tmHold(pr); return [H.key > 0 && 'a Graveyard Key', H.map > 0 && `Odo’s Map (${H.map} floors)`, H.bell > 0 && 'a Quiet Bell', H.lure > 0 && 'a Golden Lure'].filter(Boolean).join(' · '); };

// ---- WHAT THEY DO
// the bell: before a silence lands (orscream.js orscHit), in the tower
function tmBell(w, a) {
  if (!abIn(w) || !a) return false; const ring = () => { floatText(w, a.x, a.y - 44, 'QUIET BELL', '#ffe9a8', 10); w.rings.push({ x: a.x, y: a.y, r: 24, t: 0, col: '#ffe9a8' }); abChime(); return true; };
  if (a === w.player) { const H = tmHold(GAME.profile); if (!(H.bell > 0)) return false; H.bell = 0; GAME.save(); return ring(); }
  const G = a.netGid && GAME.net && GAME.net.guests && GAME.net.guests[a.netGid], H = G && G.prof && G.prof.abyss && G.prof.abyss.hold; if (!H || !(H.bell > 0)) return false; H.bell = 0; G.rw.push({ n: ++G.rwSeq, k: 'dungeon', v: { kind: 'tmbell' } }); return ring();
}
{ const base = netDungeonPaid; netDungeonPaid = (game, v) => { if (v && v.kind === 'tmbell') { tmHold(game.profile).bell = 0; game.net.profDirty = true; game.save(); return; } return base(game, v); }; }
// the lure: the next foe made on the road (towerroad.js rdFoe)
function tmLure(w) { const H = tmHold(GAME.profile); if (!(H.lure > 0) || w.actors.some(a => a.golden && !a.dead)) return false; H.lure = 0; GAME.save(); return true; }
// the key: a graveyard at the next fork that still gives stats
{ const base = apFork; apFork = (f, n, wrong) => {
  const out = base(f, n, wrong), pr = window.GAME && GAME.profile, H = pr && tmHold(pr); if (!H || !(H.key > 0) || f < AP.zombFrom || !zgNew(pr, f) || out.some(o => o.k === 'zomb')) return out;
  const L = out.map((o, i) => i).filter(i => out[i].k !== 'wrong'); out[pick(L)] = { k: 'zomb' }; H.key = 0; return out;
}; }
// the map: its floors are counted as they are cleared
{ const base = towerFloor; towerFloor = (game, w) => { w.rift.map = tmHold(game.profile).map > 0 ? 1 : 0; return base(game, w); }; }
{ const base = towerCleared; towerCleared = (game, w) => { const pr = game.profile; towerWeak(pr); const r = base(game, w), H = tmHold(pr); if (w.rift.floor >= towerTop(pr)) towerOf(pr).rg = (pr.regress && pr.regress.n) || 0; if (H.map > 0) { H.map--; if (!H.map) game.toast('Odo’s Map has run out', '#c9c1a8'); } return r; }; }

// ---- ODO ON THE MERCHANT FLOOR
{ const base = abNearBy; abNearBy = w => { const Rf = w && w.rift, p = w && w.player; if (Rf && Rf.tower && Rf.m && p && !p.dead && Math.hypot(TMK.at.x - p.x, (TMK.at.y - p.y) * 1.2) < TMK.near) return 'odo'; return base(w); }; }
{ const base = abItems; abItems = (w, now, items) => {
  const r = base(w, now, items), Rf = w.rift; if (!Rf.m) return r; const { x, y } = TMK.at, touch = typeof TOUCH !== 'undefined' && TOUCH.on, big = tmIsGrand(w);
  items.push({ y, draw: () => { const N = D.npcs[AP_ODO]; if (!N) return; swShade(x + 20, y - 3, 9, 3.4); swObj('003', 0, x + 20, y - 2, 1.1, 1); swShade(x, y, 10, 4); const L = N.anims.idle[2] || N.anims.idle[0]; drawBankFrameF(N, L[Math.floor(now / 300) % L.length], x, y, { pal: 0 }); worldTagLate(w, [['Odo', TMK.col, 8], ...(abNearBy(w) === 'odo' ? [[`${touch ? 'TALK' : 'Enter'}: ${big ? 'the Grand Market' : 'his pack'}`, '#ffffff', 7.5]] : [])], x, y - 44); } }); return r;
}; }
{ const base = abMerchant; abMerchant = (game, w, visit) => {
  const pr = game.profile, r = base(game, w, visit), Rf = w.rift; Rf.visit = visit ? 1 : 0;
  // (a visit's way on is your checkpoint, never a lower floor: no going back)
  const d = Rf.doors.find(q => q.to === 'floor'); if (visit && d) d.f = towerCheckpoint(pr); if (tmIsGrand(w)) game.toast('THE GRAND MARKET · Odo has his best things out', '#ffd23f'); return r;
}; }
{ const base = abThrough; abThrough = (game, w, d) => { if (d.f) w.rift.floor = d.f - 1; return base(game, w, d); }; }
{ const base = abDoorTag; abDoorTag = d => {
  if (d.to === 'merch') return GAME.world.rift.floor % TMK.grand === 0 ? [['THE GRAND MARKET', '#ffd23f', 8.5], ['rest and shop', '#ffe9c0', 7]] : base(d);
  return d.f ? [['CLIMB ON', '#ffffff', 8.5], [`floor ${fmtN(d.f)}`, '#e0d0ff', 7]] : base(d);
}; }
{ const base = drawTowerOverlay; drawTowerOverlay = (w, now) => { const t0 = text, big = tmIsGrand(w); if (!big) return base(w, now); text = (s, ...a) => t0(s === 'MERCHANT FLOOR' ? 'GRAND MARKET' : s, ...a); try { return base(w, now); } finally { text = t0; } }; }

// ---- ODO'S HAT AND COAT (looks only): the hat with the others (hatgifts.js), the coat a colour at the Stylist for whoever bought it
HATG.hats.odo = { name: 'Odo’s Hat', from: 'the Grand Market', sink: 4, pal: { k: '#24140a', B: '#8a5a30', b: '#a87848', d: '#6a4020', P: '#7a4a9a', p: '#5a3078' },
  px: ['....kkkkkk.....', '...kbbBBBBk....', '..kbBBBBBBdk...', '..kBBBBBBBdk...', '..kPPPPPPPpk...', 'kkkPPPPPPPpkkk.', 'kbbBBBBBBBBBddk', '.kkdddddddddkk.', '...kkkkkkkkk...'] };
if (!HATG_IDS.includes('odo')) HATG_IDS.push('odo');
STYLE_COLORS.odo = { name: 'Odo’s Coat', swatch: '#8a6a9a', h: 285, s: 0.32, l: 0.95, hidden: true };
function tmCoat(pr) { const own = !!pr && hatgHas(pr, 'hat:odo'), i = STYLE_IDS.indexOf('odo'); if (own && i < 0) STYLE_IDS.push('odo'); else if (!own && i >= 0) STYLE_IDS.splice(i, 1); }
{ const base = collectionTick; collectionTick = game => { if (game.profile) { tmCoat(game.profile); towerWeak(game.profile); } return base(game); }; }

// ---- PERMANENT, FOR EVERYONE TO SEE (the user: "we need a way to let people know All stats gained from tower is permanent"): all of it in one list
const tmWon = pr => { const Z = (pr && pr.zg) || {}, L = ATTRS.filter(A => Z[A.id] > 0).map(A => ({ name: A.full, n: Z[A.id], col: A.col, A })); (Z.h || []).forEach((n, i) => { if (n > 0) L.push({ name: `Heart: ${HEART.branches[i].name}`, n, col: HEART.col }); }); return L; };
const tmWonLine = pr => { const L = tmWon(pr), h = L.filter(q => !q.A).reduce((n, q) => n + q.n, 0); return [...L.filter(q => q.A).map(q => `+${fmtN(q.n)} ${q.A.name}`), ...(h ? [`+${fmtN(h)} Heart`] : [])].join(' · '); };
MAIN_MENU_UPDATE.abwon = (game, m) => { const L = tmWon(game.profile), nav = panelNav(m, L.length, 0); if (nav.back || (nav.ok && !L.length)) game.openMenu(towerMenu()); };
MAIN_MENU_DRAW.abwon = (game, m, now) => { const L = tmWon(game.profile); panelMenu(m, { title: 'YOURS FOREVER', rows: L.map(q => ({ name: q.name, sub: 'PERMANENT · no reset, season or Regression takes it', right: `+${fmtN(q.n)}`, col: '#ffe9c0', rightCol: '#8fffb0', draw: (x, y) => (q.A ? tmGem(x, y, q.A) : puSocket(x, y, 9, '♥', HEART.col, true, false)) })), empty: 'Win the graveyard’s three waves in the tower: its stats are PERMANENT', info: 'Each floor gives its stats once. Climb higher for more.', keys: '↑↓ look · Esc back' }, now); };
