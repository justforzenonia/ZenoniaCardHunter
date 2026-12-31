'use strict';
// THE BUTCHER IN EVERY TOWN (2026-12-05, the user: "add butcher in every town", then picked keeper A and said BUILD IT).
// Hearthvale's butcher's cottage (worldgen.js VILLAGE.butcher) and one spare cottage in each outpost town (worldgen.js
// butcherHouse, with the same meat-and-cleaver sign) are butchers now. animals.js keeps the list (w.butchers) and the
// trade-in (butcherUse). Here: the butcher who stands at each door, and his counter.
//   TRADE IN  the animals you lead: meat, leather and bone, as at the door
//   BUY       Raw Meat for gold
//   SELL      Raw Meat, for a little more than the Grocer pays
// His look is townsman z090 in a cream butcher's apron (assets/npczbutch_p0.png), so he is not a copy of the townsfolk.
const BUTCHER = {
  npc: 'zbutch',
  // one name a town: Hearthvale, then the outposts in order (worldgen.js OUTPOST_TOWNS)
  names: ['Brom', 'Hollis', 'Dunstan', 'Cobb', 'Bjorn', 'Saffar'],
  lines: [
    'Bring me what you lead in from the Wilds and nothing goes to waste. Or buy a cut, if your arms are tired.',
    'Mossbrook folk like a good stew. Bring me a pig and I will see the whole village fed.',
    'It is always dusk here, so I keep the lamps low and the knives sharp.',
    'Up here the wind eats your supper if you let it. Smoke it, cook it, keep it close.',
    'Frost keeps meat good for a month. I keep it good for a week, then I eat it.',
    'Out in the sands, meat goes off by noon. Mine is fresh. Ask anyone at the springs.',
  ],
  buy: 25,
  sell: 9,
  pack: 10,
  // where he stands: beside his door, as the other merchants do
  dx: 22, dy: 14,
};
// his look: z090's frames and timings on the apron sheet
if (D.npcs.z090 && !D.npcs[BUTCHER.npc]) D.npcs[BUTCHER.npc] = { ...D.npcs.z090, imgs: ['assets/npczbutch_p0.png'] };

const butcherName = town => `Butcher ${BUTCHER.names[town == null ? 0 : town + 1] || BUTCHER.names[0]}`;
const butcherPlace = town => town == null ? 'Hearthvale' : (OUTPOSTS[town] ? OUTPOSTS[town].name : '');

// each butcher at his door
{ const base = makeOverworld;
  makeOverworld = function (game, spawn) {
    const w = base(game, spawn);
    if (D.npcs[BUTCHER.npc] && w.overworld && typeof butchersOf === 'function') for (const B of butchersOf(w)) {
      const at = findOpen(w, B.x + BUTCHER.dx, B.y + BUTCHER.dy - 8), a = baseActor('npc', 2, at.x, at.y);
      Object.assign(a, { npc: BUTCHER.npc, label: butcherName(B.town), role: 'butcher', butcherTown: B.town, h: 26, home: { x: at.x, y: at.y }, ai: { t: rand(0, 2000), still: true } });
      w.actors.push(a);
    }
    return w;
  };
}
// talking to him opens his counter (the door does too: home.js homeInteract)
{ const base = townInteract;
  townInteract = function (game, w) {
    const p = w.player; let best = null, bd = 30;
    for (const a of w.actors) if (a.role && !a.away) { const d = dist(a, p); if (d < bd) { bd = d; best = a; } }
    if (best && best.role === 'butcher') { game.openMenu(butcherMenu(best.butcherTown)); return true; }
    return base(game, w);
  };
}

function butcherMenu(town) {
  const w = window.GAME && GAME.world, led = w && typeof animalLeads === 'function' ? animalLeads(w).length : 0;
  return { type: 'butcher', town: town == null ? null : town, tab: led ? 0 : 1, cur: 0, scroll: 0 };
}
const BUTCHER_TABS = ['TRADE IN', 'BUY', 'SELL'];
function butcherRows(game, m) {
  const pr = game.profile, w = game.world, gold = pr.gold || 0, have = itemCount(pr, 'meat'), icon = itemIcon('meat');
  if (m.tab === 0) {
    const L = w ? animalLeads(w) : []; if (!L.length) return [];
    const meat = L.reduce((s, A) => s + ANIMALS.meat[A.k], 0), n = L.length;
    const rows = [{ trade: true, icon, name: `Trade in ${n === 1 ? `your ${L[0].k}` : `all ${n}`}`, sub: `${meat} Raw Meat, ${n} Thin Leather and ${n} Huge Bone`, right: 'TRADE', rightCol: '#8fffb0' }];
    for (const A of L) rows.push({ icon, name: A.k[0].toUpperCase() + A.k.slice(1), sub: `${ANIMALS.meat[A.k]} Raw Meat, 1 Thin Leather, 1 Huge Bone`, right: '', rightCol: '#c9c1a8' });
    return rows;
  }
  if (m.tab === 1) return [1, BUTCHER.pack].map(k => ({ buy: k, icon, name: `Buy ${k} Raw Meat`, sub: `For campfire cooking and the BUTCHER food cards. You have ${have}.`, right: `${BUTCHER.buy * k} G`, rightCol: gold >= BUTCHER.buy * k ? '#ffd23f' : '#8a6a4a' }));
  const rows = [];
  if (have) rows.push({ sell: 1, icon, name: 'Sell 1 Raw Meat', sub: `You have ${have}. The Grocer pays ${ITEMS.meat.sell} G, I pay ${BUTCHER.sell} G.`, right: `+${BUTCHER.sell} G`, rightCol: '#ffd23f' });
  if (have >= BUTCHER.pack) rows.push({ sell: BUTCHER.pack, icon, name: `Sell ${BUTCHER.pack} Raw Meat`, sub: `You have ${have}. ${BUTCHER.pack} at once.`, right: `+${BUTCHER.sell * BUTCHER.pack} G`, rightCol: '#ffd23f' });
  // (2026-12-20, farm idea 31) he buys your farmyard's eggs, milk and wool too, a little above the Grocer's price
  for (const id of ['egg', 'milk', 'wool']) { const n = itemCount(pr, id), each = Math.round(ITEMS[id].sell * 1.2); if (n) rows.push({ goods: id, icon: itemIcon(id), name: `Sell all ${n} ${ITEMS[id].name}`, sub: `The Grocer pays ${ITEMS[id].sell} G each, I pay ${each} G.`, right: `+${each * n} G`, rightCol: '#ffd23f' }); }
  return rows;
}
function updateButcher(game, m) {
  const pr = game.profile, w = game.world, rows = butcherRows(game, m), nav = panelNav(m, rows.length, BUTCHER_TABS.length), r = rows[m.cur];
  if (nav.back) { game.closeMenu(); return; }
  if (!nav.ok || !r) return;
  if (r.trade) {
    // the trade happens at this town's door, whichever of his you talked to
    const B = (w.butchers || []).find(b => b.town === m.town); if (B) w.butcher = B;
    game.closeMenu(); butcherUse(game, w); return;
  }
  if (r.buy) {
    const price = BUTCHER.buy * r.buy;
    if ((pr.gold || 0) < price) { game.toast(`Not enough gold (${price} G)`, '#ff8a8a'); return; }
    pr.gold -= price; addItem(pr, 'meat', r.buy); game.toast(`Bought ${r.buy} Raw Meat`, '#ffe9a8'); game.save(); return;
  }
  if (r.goods) { const n = itemCount(pr, r.goods), each = Math.round(ITEMS[r.goods].sell * 1.2); if (!n) return; addItem(pr, r.goods, -n); pr.gold = (pr.gold || 0) + each * n; game.toast(`Sold ${n} ${ITEMS[r.goods].name} for ${each * n} G`, '#ffd23f'); game.save(); return; }
  if (r.sell) {
    const k = Math.min(r.sell, itemCount(pr, 'meat')); if (!k) return;
    addItem(pr, 'meat', -k); pr.gold = (pr.gold || 0) + BUTCHER.sell * k; game.toast(`Sold ${k} Raw Meat for ${BUTCHER.sell * k} G`, '#ffd23f'); game.save();
  }
}
function drawButcherMenu(game, m, now) {
  const pr = game.profile, place = butcherPlace(m.town);
  panelMenu(m, { title: `BUTCHER · ${place.toUpperCase()}`, act: ['TRADE', 'BUY', 'SELL'][m.tab] || 'BUY', gold: pr.gold || 0, tabs: BUTCHER_TABS, rows: butcherRows(game, m),
    empty: m.tab === 0 ? 'Lead a wild animal here: Enter beside one in the Wilds' : m.tab === 2 ? 'Nothing to sell: he buys Raw Meat, eggs, milk and wool.' : 'No Raw Meat in your bag to sell.',
    info: `${butcherName(m.town)}: ${BUTCHER.lines[m.town == null ? 0 : m.town + 1] || BUTCHER.lines[0]}`,
    keys: '←→ trade in / buy / sell · ↑↓ choose · Enter confirm · Esc close' }, now);
}
MAIN_MENU_UPDATE.butcher = (g, m2, d) => updateButcher(g, m2, d);
MAIN_MENU_DRAW.butcher = (g, m2, t) => drawButcherMenu(g, m2, t);
