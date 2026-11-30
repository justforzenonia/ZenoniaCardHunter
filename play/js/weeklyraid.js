'use strict';
// END GAME, STEP 2 (2026-11-26): THE WEEKLY RAID CHALLENGE and THE RAID SHOP, both on the Raid Herald's board.
//   CHALLENGE  each week one raid boss you have reached comes back with a TWIST (WR.twists). Clearing it pays RAID MARKS: the
//              week's first clear 12, a new best time this week +3, any other clear 2. Your best time this week and your best
//              ever for that boss + twist stay on its row. Calm: no streak, no timer to miss; a new one every week.
//   SHOP       Raid Marks buy a Soul Shard (+100 kills for the level card in your level slot), an Ascension Tome (+1 Ascension
//              point, once a week), the card of a raid boss you have beaten, summon coins or gold.
// pr.wraid = { wk, cleared, best, bestEver: { 'boss:twist': ms }, tome }, pr.marks = Raid Marks.
const WR = { col: '#ffb86a', first: 12, again: 2, newBest: 3,
  twists: [
    { id: 'rage', name: 'Swift Rage', d: 'it enrages at 2 minutes, not 4', apply: (w, m) => { w.rift.t = 120000; } },
    { id: 'iron', name: 'Iron Hide', d: 'half as much health again', apply: (w, m) => { m.maxHp = m.hp = Math.round(m.maxHp * 1.5); } },
    { id: 'fury', name: 'Fury', d: 'its blows hit 40% harder', apply: (w, m) => { m.atk *= 1.4; } },
    { id: 'swarm', name: 'Swarm', d: 'claws crawl out every 12 seconds', apply: (w, m) => { w.rift.addT = 12000; } },
    { id: 'glass', name: 'Glass Cannon', d: 'less health, but its blows hit 80% harder', apply: (w, m) => { m.maxHp = m.hp = Math.round(m.maxHp * 0.7); m.atk *= 1.8; } },
  ],
  shop: [
    { id: 'shard', name: 'Soul Shard', d: '+100 kills for the level card in your level slot', cost: 8 },
    { id: 'tome', name: 'Ascension Tome', d: `+1 Ascension point (level ${MAX_LV}; one a week)`, cost: 30 },
    { id: 'card', name: 'Raid Card', d: 'the SSS card of a raid boss you have beaten', cost: 20 },
    { id: 'coins', name: 'Summon Coins ×5', d: 'five summon coins', cost: 5 },
    { id: 'gold', name: 'Gold ×20,000', d: 'twenty thousand gold', cost: 3 },
  ] };
const wrWeek = () => Math.floor((dayNo() + 3) / 7);   // (weeks turn on Monday)
// (2026-11-30: S.hfrag, the Raid Shop's one Hollow Fragment a week (altar.js), is cleared each Monday too; it never was, so one buy blocked it for good)
function wrState(pr) { const S = pr.wraid = pr.wraid || {}; if (S.wk !== wrWeek()) { S.wk = wrWeek(); S.cleared = 0; S.best = 0; S.tome = false; S.hfrag = false; } S.bestEver = S.bestEver || {}; return S; }
// this week's boss (one you have reached, by level; never the secret one) and twist
function wrChallenge(pr) {
  const open = RAIDS.filter(R => !R.secret && (pr.lv || 1) >= R.lv), pool = open.length ? open : [RAIDS[0]], k = wrWeek();
  return { R: pool[(k * 7) % pool.length], T: WR.twists[(k * 3) % WR.twists.length] };
}
const wrTime = ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
// the board: the challenge first, the shop second, then the raids as before
{ const base = raidRows; raidRows = game => {
  const pr = game.profile, rows = base(game), C = wrChallenge(pr), S = wrState(pr), key = C.R.id + ':' + C.T.id, ever = S.bestEver[key];
  const ch = { card: { sp: C.R.sp, tier: 9 }, name: `WEEKLY · ${C.R.name}: ${C.T.name}`, col: WR.col, right: (pr.lv || 1) >= C.R.lv ? 'ENTER' : '🔒', rightCol: WR.col,
    sub: `${C.T.d} · ${S.cleared ? `cleared ×${S.cleared}, best this week ${wrTime(S.best)}` : `first clear: ${WR.first} Raid Marks`}${ever ? ` · best ever ${wrTime(ever)}` : ''}`,
    R: { ...C.R, weekly: C.T.id } };
  const shop = { name: `RAID SHOP · ${pr.marks || 0} Raid Marks`, sub: 'Soul Shards, Ascension Tomes, raid cards, coins and gold', col: '#ffe9a8', right: 'OPEN', rightCol: '#ffe9a8', R: { id: '_shop', lv: 1, shop: true, name: 'Raid Shop' } };
  return [ch, shop, ...rows];
}; }
// entering: the shop row opens the shop; the challenge row enters the raid with its twist
{ const base = enterRaid; enterRaid = (game, R) => {
  if (R && R.shop) { game.openMenu(wrShopMenu()); return; }
  base(game, R);
  const T = R && R.weekly && WR.twists.find(t => t.id === R.weekly), w = game.world;
  if (T && w && w.rift && w.raidBoss) { T.apply(w, w.raidBoss); w.rift.weekly = T.id; game.toast(`WEEKLY CHALLENGE · ${T.name}: ${T.d}`, WR.col); }
}; }
// the swarm keeps its quicker claws
{ const base = raidTick; raidTick = (game, w, dt) => { const Rf = w.rift; if (Rf && Rf.weekly === 'swarm' && Rf.addT > 12000) Rf.addT = 12000; return base(game, w, dt); }; }
// the pay: Raid Marks for a challenge clear
{ const base = raidReward; raidReward = (game, w, R) => {
  const r = base(game, w, R); if (!w.rift || !w.rift.weekly) return r;
  const pr = game.profile, S = wrState(pr), ms = performance.now() - w.rift.start, key = R.id + ':' + w.rift.weekly;
  let marks = S.cleared ? WR.again : WR.first; const best = !S.best || ms < S.best; if (best && S.cleared) marks += WR.newBest;
  S.cleared++; if (best) S.best = ms; if (!S.bestEver[key] || ms < S.bestEver[key]) S.bestEver[key] = ms;
  pr.marks = (pr.marks || 0) + marks;
  game.toast(`WEEKLY CHALLENGE cleared in ${wrTime(ms)}${best && S.cleared > 1 ? ' (new best!)' : ''}: +${marks} Raid Marks (${pr.marks})`, WR.col); game.save();
  return r;
}; }
// ---- the shop
function wrShopMenu() { return { type: 'wrshop', cur: 0, scroll: 0 }; }
function wrShopRows(game) {
  const pr = game.profile, S = wrState(pr);
  return WR.shop.map(I => ({ name: `${I.name}`, sub: `${I.d}${I.id === 'tome' && S.tome ? ' · bought this week' : ''}`, right: `${I.cost} ✦`, rightCol: (pr.marks || 0) >= I.cost ? WR.col : '#7a7080', col: '#f4ecd8', I }));
}
function updateWrShop(game, m) {
  const rows = wrShopRows(game), nav = panelNav(m, rows.length, 0); if (nav.back) { game.closeMenu(); game.openMenu(raidMenu()); return; } if (!nav.ok) return;
  const pr = game.profile, I = rows[m.cur] && rows[m.cur].I, S = wrState(pr); if (!I) return;
  if ((pr.marks || 0) < I.cost) { game.toast(`${I.name} costs ${I.cost} Raid Marks: you have ${pr.marks || 0}`, '#ff9a7a'); return; }
  let ok = true;
  if (I.id === 'shard') { const c = typeof lvCard === 'function' && lvCard(pr); if (!c) { game.toast('Put a level card in your level slot first', '#ff9a7a'); return; }
    const H = c.hl; H.k = (H.k || 0) + 100; while (H.k >= HSOUL.need(H.lv || 1)) { H.k -= HSOUL.need(H.lv || 1); H.lv = (H.lv || 1) + 1; c.tier = hsoulTier(H.lv); if (typeof hsoulLevelUp === 'function') hsoulLevelUp(game, game.world, c); } }
  else if (I.id === 'tome') { if ((pr.lv || 1) < MAX_LV) { game.toast(`Ascension opens at level ${MAX_LV}`, '#ff9a7a'); return; } if (S.tome) { game.toast('One Ascension Tome a week: the next comes on Monday', '#ff9a7a'); return; } const A = ascOf(pr); A.pts++; S.tome = true; }
  else if (I.id === 'card') { const won = RAIDS.filter(R => !R.secret && ((raidState(pr)[R.id] || {}).clears || 0) > 0); if (!won.length) { game.toast('Beat a raid boss first', '#ff9a7a'); return; } game.pickup({ kind: 'card', item: makeCard(pick(won).sp, 8), force: true }); }
  else if (I.id === 'coins') { for (let n = 0; n < 5; n++) pickCoin(game); }
  else if (I.id === 'gold') pr.gold = (pr.gold || 0) + 20000;
  if (!ok) return;
  pr.marks -= I.cost; game.toast(`Bought ${I.name} (${pr.marks} Raid Marks left)`, WR.col); game.save();
}
function drawWrShop(game, m, now) {
  panelMenu(m, { title: 'RAID SHOP', rows: wrShopRows(game), info: `${game.profile.marks || 0} Raid Marks · earned from the weekly challenge on the Raid Herald's board`, keys: '↑↓ choose · Enter: buy · Esc: back' }, now);
}
