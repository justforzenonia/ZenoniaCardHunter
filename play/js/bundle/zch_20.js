'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_20.js'] = 1;
// ==== js/farmyard.js ====
'use strict';
// THE FARMYARD: the farm's animals work for their keep. Press Enter beside one to feed it a crop; half an in-game day later it has
// something for you (chicken: an egg, cow: milk, sheep: wool, pig: a truffle), and Enter collects it. Gold and Farm Levels build the
// yard up at the Farm Board with four upgrades (2026-12-20, the user's pick "only what fits": Hearthvale has no free ground
// for the buildings, which stood on Butcher Brom's door, the Lake Angler and the hedged garden, so none is drawn on the map now):
//   COOP   every chicken lays two eggs        SILO        every harvest gives one more crop
//   BARN   keeps animals you lead home        WATER MILL  waters Hearthvale's fields by itself
//          (they graze on the grass just north of Hearthvale's field, YARD.pen)
// pr.yard = { fed: { key: when (wellClock) }, built: { id: true }, kept: ['cow', …] }.
// (2026-12-21, outpost farms) every home's Farm Board builds its own four upgrades for its own field: Hearthvale's stay in
// pr.yard.built / .kept, an outpost's in pr.yard.tb[town] = { built, kept }. Each outpost's kept animals graze on free ground
// beside its field (YARD.penAt, from the field's middle, picked from screenshots); its Silo, Coop and Water Mill work there only.
const YARD = {
  make: DAY.len / 2, reach: 32, feed: ['feed', 'wheat', 'carrot', 'lettuce', 'berry', 'tomato', 'nectarine', 'pumpkin'], xp: 4, barnCap: 4, barnReach: 90, pen: [TOWN_OX + 24 * T + 8, TOWN_OY + 23 * T + 8],
  // outpost pens [dx, dy, leash, in a row], from the middle of each town's field: Mossbrook in one row on the grass strip
  // between its field and the fence, Duskhollow east on the open grass by the bridge, Cloudhold north on the open snow,
  // Frostmere in one row on the snow strip between the square and the field, Mirage Springs in one row on the sand east of
  // the field, between the palms and the houses
  penAt: [[-8, 54, 6, true], [250, 14, 18], [0, -74, 22], [-15, -50, 6, true], [197, -20, 6, true]], penReach: 70,
  goods: { chicken: 'egg', cow: 'milk', sheep: 'wool', pig: 'truffle' },
  goodsSay: { egg: 'an egg', milk: 'milk', wool: 'wool', truffle: 'a truffle' },
  // (2026-12-20, farm ideas 26-28) names and hearts (one heart a feeding, up to 5: five hearts give one more), chicks (with the
  // Coop, collecting eggs may hatch one: it grows into a laying hen in a game day, up to 3) and brushing (a fed sheep can be
  // brushed once while it waits: one more wool)
  names: ['Clover', 'Biscuit', 'Daisy', 'Pebble', 'Maple', 'Juniper', 'Button', 'Honey', 'Willow', 'Toffee', 'Sprout', 'Nutmeg', 'Bramble', 'Poppy', 'Hazel', 'Mochi'],
  hearts: 5, chickMax: 3, chickOdds: 0.2,   // (2026-12-20: "It will have Egg in 12 hours")
  builds: {
    coop: { name: 'Chicken Coop', icon: 47, gold: 1500, lv: 2, sprite: ['013', 6], desc: 'Every chicken here lays two eggs' },
    barn: { name: 'Barn', icon: 49, gold: 3000, lv: 3, sprite: ['013', 0], desc: 'Keeps up to 4 animals you lead to this field' },
    silo: { name: 'Silo', icon: 0, gold: 4000, lv: 5, sprite: ['272', 0], desc: 'Every harvest on this field gives one more crop' },
    mill: { name: 'Water Mill', icon: 23, gold: 6000, lv: 6, sprite: ['296', 0], desc: "This farm's field waters itself" },
  },
};
const YARD_KEYS = Object.keys(YARD.builds);
const yardOf = pr => { const Y = pr.yard || (pr.yard = {}); Y.fed = Y.fed || {}; Y.built = Y.built || {}; Y.kept = Y.kept || []; Y.tb = Y.tb || {}; return Y; };
// one farm's upgrades: Hearthvale's (town null or undefined) or an outpost's
const yardAt = (pr, town) => { const Y = yardOf(pr); if (town == null) return Y; const t = Y.tb[town] || (Y.tb[town] = {}); t.built = t.built || {}; t.kept = t.kept || []; return t; };
const built = (pr, id, town) => !!yardAt(pr, town).built[id];
const yardTowns = () => [null, ...OUTPOSTS.map(O => O.i)];
const farmName = town => town == null ? 'Hearthvale' : OUTPOSTS[town].name;
// where a farm's kept animals graze
const PEN_AT = {}, penLeash = t => (YARD.penAt[t] || [])[2] || 18;
const penOf = town => { if (town == null) return YARD.pen; if (PEN_AT[town]) return PEN_AT[town];
  const L = plotsOf(town).map(i => farmPlots()[i]), xs = L.map(c => c.x), ys = L.map(c => c.y), o = YARD.penAt[town] || [0, 60];
  return (PEN_AT[town] = [(Math.min(...xs) + Math.max(...xs)) / 2 + o[0], (Math.min(...ys) + Math.max(...ys)) / 2 + o[1]]); };
// where each kept animal lives: on the grass just north of Hearthvale's field (the sprite pictures are only the board's icons),
// or in an outpost's pen (a tighter square: those fields have less room)
const barnSpot = (i, town) => { const B = penOf(town); return town == null ? { x: B[0] - 30 + (i % 2) * 62, y: B[1] - 10 + Math.floor(i / 2) * 18 } : (YARD.penAt[town] || [])[3] ? { x: B[0] - 75 + i * 50, y: B[1] } : { x: B[0] - 26 + (i % 2) * 52, y: B[1] - 6 + Math.floor(i / 2) * 12 }; };
// each world frame (animals.js): the kept animals
function yardTick(game, w) {
  const pr = game.profile, Y = yardOf(pr);
  (Y.chicks || []).forEach((C, i) => { const key = `c${i}`; let A = w.animals.find(q => q.yardKey === key);
    if (!A) { const t = C.town ?? null, B = penOf(t), at = t == null ? findOpen(w, B[0] + 70 + i * 18, B[1]) : findOpen(w, B[0] - 16 + i * 16, B[1] + 2); addAnimal(w, 'chicken', at.x, at.y, { x: at.x, y: at.y }, t == null ? ANIMALS.farmLeash : penLeash(t)); A = w.animals[w.animals.length - 1]; A.farm = true; A.yardKey = key; if (t != null) A.town = t; }
    A.mini = wellClock(pr) - C.born < DAY.len ? 0.6 : 0; });
  for (const t of yardTowns()) { const H = t == null ? Y : Y.tb[t]; if (!H || !H.kept) continue;
    H.kept.forEach((k, i) => { const key = t == null ? `k${i}` : `t${t}k${i}`; if (w.animals.some(A => A.yardKey === key)) return; const s = barnSpot(i, t), at = findOpen(w, s.x, s.y); addAnimal(w, k, at.x, at.y, { x: at.x, y: at.y }, t == null ? ANIMALS.farmLeash : penLeash(t)); const A = w.animals[w.animals.length - 1]; A.farm = true; A.yardKey = key; if (t != null) A.town = t; }); }
  const p = w.player; let near = null, nd = YARD.reach;
  for (const A of w.animals) { if (!A.farm || !A.yardKey) continue; const d = Math.hypot(A.x - p.x, A.y - p.y); if (d < nd) { nd = d; near = A; } }
  w.yardNear = near;
}
// 'hungry', 'busy' or 'ready'
function yardState(pr, A) { const at = yardOf(pr).fed[A.yardKey]; return at == null ? 'hungry' : wellClock(pr) >= at + YARD.make ? 'ready' : 'busy'; }
// Enter beside a farm animal (home.js)
const yardName = (pr, A) => { const Y = yardOf(pr), N = Y.names = Y.names || {}; if (!N[A.yardKey]) { const used = Object.values(N); N[A.yardKey] = YARD.names.find(n => !used.includes(n)) || pick(YARD.names); } return N[A.yardKey]; };
const yardLove = (pr, A) => ((yardOf(pr).love || {})[A.yardKey]) || 0;
function yardTend(game, w) {
  const A = w.yardNear; if (!A) return false;
  const pr = game.profile, Y = yardOf(pr), st = yardState(pr, A), good = YARD.goods[A.k];
  if (A.mini) { const C = Y.chicks[+A.yardKey.slice(1)], m = Math.ceil((C.born + DAY.len - wellClock(pr)) / (DAY.len / 24)); game.toast(`${yardName(pr, A)} the chick grows into a laying hen in ${m} hour${m === 1 ? '' : 's'}`, '#ffe9a8'); return true; }
  if (st === 'busy' && A.k === 'sheep' && !(Y.brushed || {})[A.yardKey]) { (Y.brushed = Y.brushed || {})[A.yardKey] = true; w.rings.push({ x: A.x, y: A.y - 10, r: 14, t: 0, col: '#ffffff' }); farmXp(game, 1); game.save(); game.toast(`Brushed ${yardName(pr, A)}: soft and fluffy, one more wool next time`, '#f0f0ff'); return true; }
  if (st === 'hungry') {
    const food = YARD.feed.find(id => itemCount(pr, id) > 0);
    if (!food) { game.toast(`The ${A.k} is hungry. Feed it a crop: wheat, carrots, berries, tomatoes or pumpkins`, '#ff8a8a'); return true; }
    addItem(pr, food, -1); Y.fed[A.yardKey] = wellClock(pr); if (food === 'feed') (Y.rich = Y.rich || {})[A.yardKey] = true; farmXp(game, 1);
    { const L = Y.love = Y.love || {}; if ((L[A.yardKey] || 0) < YARD.hearts) { L[A.yardKey] = (L[A.yardKey] || 0) + 1; if (L[A.yardKey] === YARD.hearts) game.toast(`${yardName(pr, A)} loves you! Five hearts: one more ${ITEMS[good].name.toLowerCase()} every time`, '#ff9ab8'); } }
    game.save();
    game.toast(`Fed ${yardName(pr, A)} the ${A.k} ${ITEMS[food].name.toLowerCase()}. It will have ${YARD.goodsSay[good]} in ${Math.round(YARD.make / (DAY.len / 24))} hours`, '#b8ff8a'); return true;
  }
  if (st === 'busy') { const h = Math.ceil((Y.fed[A.yardKey] + YARD.make - wellClock(pr)) / (DAY.len / 24)); game.toast(`The ${A.k} is content. ${YARD.goodsSay[good][0].toUpperCase() + YARD.goodsSay[good].slice(1)} in ${h} hour${h === 1 ? '' : 's'}`, '#c9c1a8'); return true; }
  const coop = A.k === 'chicken' && built(pr, 'coop', A.town), rich = Y.rich && Y.rich[A.yardKey], brushed = Y.brushed && Y.brushed[A.yardKey], n = (coop ? 2 : 1) + (rich ? 1 : 0) + (brushed ? 1 : 0) + (yardLove(pr, A) >= YARD.hearts ? 1 : 0);
  addItem(pr, good, n); delete Y.fed[A.yardKey]; if (rich) delete Y.rich[A.yardKey]; if (brushed) delete Y.brushed[A.yardKey];
  if (coop && (Y.chicks = Y.chicks || []).length < YARD.chickMax && Math.random() < YARD.chickOdds) { Y.chicks.push({ born: wellClock(pr), town: A.town ?? null }); game.toast('An egg hatched! A little chick joined the yard', '#ffe9a8'); } farmXp(game, YARD.xp); seasonGain(game, SEASON.pts.harvest, 'farm');
  w.rings.push({ x: A.x, y: A.y, r: 18, t: 0, col: '#ffd27a' }); game.toast(`Collected ${n} × ${ITEMS[good].name}`, '#ffd27a'); game.save(); return true;
}
// Enter on the grass by the field with animals in tow: they move in (the Barn upgrade)
// barnAt: the farm whose pen you stand by (null is Hearthvale), or undefined
function barnAt(w) {
  if (!w.overworld || w.interior) return undefined;
  for (const t of yardTowns()) { const B = penOf(t); if (Math.hypot(w.player.x - B[0], w.player.y - B[1]) < (t == null ? YARD.barnReach : YARD.penReach)) return t; }
  return undefined;
}
const nearBarn = w => barnAt(w) !== undefined;
function barnKeep(game, w) {
  const t = barnAt(w); if (t === undefined) return false;
  const pr = game.profile, H = yardAt(pr, t), L = animalLeads(w); if (!H.built.barn || !L.length) return false;
  const room = YARD.barnCap - H.kept.length; if (room <= 0) { game.toast(`The ${farmName(t)} barn is full (${YARD.barnCap} animals)`, '#ff8a8a'); return true; }
  const go = L.slice(0, room); for (const A of go) { H.kept.push(A.k); animalFree(A); } w.animals = w.animals.filter(A => !go.includes(A)); game.ledAnimals = animalLeads(w).map(A => A.k);
  game.toast(`${go.length} animal${go.length > 1 ? 's' : ''} moved into the ${farmName(t)} barn (${H.kept.length}/${YARD.barnCap})`, '#ffd27a'); game.save(); return true;
}
// once a second, wherever you are (ripeTick): each farm's Water Mill keeps its own field wet
function millTick(pr) {
  if (!pr.farm) return; const on = {}; let any = false; for (const t of yardTowns()) if ((on[t] = built(pr, 'mill', t))) any = true; if (!any) return;
  farmPlots().forEach((c, i) => { const P = pr.farm[i]; if (!on[c.town] || !P || !P.crop || plotWet(P)) return; settlePlot(P, pr); P.wet = Date.now() + (CROPS[P.crop].long ? LONG_WET : wetMs(farmer(pr).sk.soak)); });
}
// buying a building (home.js, the Farm Board's lower rows)
function yardBuild(game, id, town) {
  const pr = game.profile, B = YARD.builds[id], Y = yardAt(pr, town), F = farmer(pr);
  if (town != null && !ownsTownHome(pr, town)) { game.toast(`Buy the house in ${farmName(town)} to build its farm`, '#ffd27a'); return; }
  if (Y.built[id]) { game.toast(`${B.name}: ${B.desc}`, '#c9c1a8'); return; }
  if (F.lv < B.lv) { game.toast(`${B.name} needs Farm Level ${B.lv}`, '#ff8a8a'); return; }
  if ((pr.gold || 0) < B.gold) { game.toast(`${B.name} costs ${fmtG(B.gold)}`, '#ff8a8a'); return; }
  pr.gold -= B.gold; Y.built[id] = true; game.toast(`${B.name} built in ${farmName(town)}! ${B.desc}`, '#ffd23f'); game.save();
}
const yardRows = (pr, town) => YARD_KEYS.map(id => { const B = YARD.builds[id], F = farmer(pr), has = built(pr, id, town), sale = town != null && !ownsTownHome(pr, town), can = !sale && F.lv >= B.lv && (pr.gold || 0) >= B.gold;
  return { draw: objRow(B.sprite[0], B.sprite[1]), name: `BUILD: ${B.name}`, sub: `${B.desc} · needs Farm Level ${B.lv}`, right: has ? 'BUILT' : sale ? 'LOCKED' : fmtG(B.gold), rightCol: has ? '#ffd23f' : can ? '#8fffb0' : '#9a917c', has, can, sale }; });
// what a farm animal shows over its head (animals.js)
function drawYardMark(pr, A, near) {
  if (!A.yardKey) return; const st = yardState(pr, A), y = A.y - (A.k === 'chicken' ? 22 : 40), good = YARD.goods[A.k];
  if (A.mini) { if (near) text(`${yardName(pr, A)} the chick: growing`, A.x, y - 4, '#ffe9a8', 7); return; }
  if (st === 'ready') iconCentered('items', itemIcon(good), A.x, y + Math.sin(performance.now() / 260) * 1.5, 14);
  else if (st === 'hungry') { ctx.save(); ctx.globalAlpha = 0.75; iconCentered('items', itemIcon('wheat'), A.x, y, 10); ctx.restore(); }
  if (near) { const Y = yardOf(pr), L = yardLove(pr, A), say = A.mini ? 'A chick: growing' : st === 'hungry' ? 'Enter: feed' : st === 'ready' ? `Enter: collect ${ITEMS[good].name}` : A.k === 'sheep' && !(Y.brushed || {})[A.yardKey] ? 'Enter: brush' : 'Content';
    text(say, A.x, y - 12, '#ffe9a8', 7); text(`${yardName(pr, A)}  ${'♥'.repeat(L)}${'·'.repeat(YARD.hearts - L)}`, A.x, y - 21, L >= YARD.hearts ? '#ff9ab8' : '#f0d8e0', 7); }
}
// PLOTS: every farm starts with four open plots. The rest are bought one at a time at that farm's own board, dearer each time.
// pr.yard.open[plot index] = true. Plots already in use when this arrived stay open.
const PLOTS = { start: 4, cost: n => 200 + (n - 4) * 120, boardUp: 40 };
const PLOTS_OF = {};
const plotsOf = town => PLOTS_OF[town] || (PLOTS_OF[town] = farmPlots().map((c, i) => (c.town == null ? town == null : c.town === town) ? i : -1).filter(i => i >= 0));
// (2026-12-21, outpost farms) RICH SOIL ROWS for an outpost: once all ten plots are open, its board sells its two rows of five
// as rich soil (every harvest there gives one more crop, like Hearthvale's Farm Level rows). pr.yard.richT[town] = rows bought.
const RICHT = { cost: [5000, 10000], row: 5 };
const richTown = (pr, town) => ((yardOf(pr).richT || {})[town]) || 0;
function plotsOpen(pr) {
  const Y = yardOf(pr); if (Y.open) return Y.open; Y.open = {};
  for (const t of [null, ...OUTPOSTS.map(O => O.i)]) plotsOf(t).slice(0, PLOTS.start).forEach(i => { Y.open[i] = true; });
  (pr.farm || []).forEach((P, i) => { if (P) Y.open[i] = true; });
  return Y.open;
}
const plotOpen = (pr, i) => !!plotsOpen(pr)[i];
const openCount = (pr, town) => plotsOf(town).filter(i => plotOpen(pr, i)).length;
function plotBuy(game, town) {
  const pr = game.profile, L = plotsOf(town), next = L.find(i => !plotOpen(pr, i)), n = openCount(pr, town);
  if (town != null && !ownsTownHome(pr, town)) { game.toast(`Buy the house in ${OUTPOSTS[town].name} to farm here`, '#ffd27a'); return; }
  if (next == null) {
    if (town == null) { game.toast('Every plot here is open', '#c9c1a8'); return; }
    const r = richTown(pr, town), Y = yardOf(pr); if (r >= RICHT.cost.length) { game.toast('Both rows here are rich soil', '#c9c1a8'); return; }
    const rg = RICHT.cost[r]; if ((pr.gold || 0) < rg) { game.toast(`The next rich row costs ${fmtG(rg)}`, '#ff8a8a'); return; }
    pr.gold -= rg; (Y.richT = Y.richT || {})[town] = r + 1; game.toast(`The ${r ? 'bottom' : 'top'} row is rich soil now: one more crop every harvest there`, '#b8ff8a'); game.save(); return;
  }
  const g = PLOTS.cost(n); if ((pr.gold || 0) < g) { game.toast(`The next plot costs ${fmtG(g)}`, '#ff8a8a'); return; }
  pr.gold -= g; plotsOpen(pr)[next] = true; game.toast(`Plot unlocked! ${n + 1} of ${L.length} open here`, '#b8ff8a'); game.save();
}
function plotRow(pr, town) {
  const L = plotsOf(town), n = openCount(pr, town), done = n >= L.length, sale = town != null && !ownsTownHome(pr, town), g = PLOTS.cost(n);
  if (done && town != null && !sale) { const r = richTown(pr, town), all = r >= RICHT.cost.length, rg = RICHT.cost[r];
    return { icon: ITEM2_BASE + 906, name: `RICH SOIL · ${OUTPOSTS[town].name}  (${r}/${RICHT.cost.length} rows)`, sub: all ? 'Both rows are rich: one more crop every harvest' : `All 10 plots open · the ${r ? 'bottom' : 'top'} row turns rich: +1 crop a harvest`,
      right: all ? 'ALL RICH' : fmtG(rg), rightCol: all ? '#ffd23f' : (pr.gold || 0) >= rg ? '#8fffb0' : '#9a917c' }; }
  return { icon: ITEM2_BASE + 906, name: `UNLOCK A PLOT · ${town == null ? 'Hearthvale' : OUTPOSTS[town].name}  (${n}/${L.length})`, sub: sale ? `Buy the house in ${OUTPOSTS[town].name} to farm here` : done ? 'Every plot here is open' : 'Opens the next plot on this farm · Enter to buy',
    right: done ? 'ALL OPEN' : sale ? 'LOCKED' : fmtG(g), rightCol: done ? '#ffd23f' : !sale && (pr.gold || 0) >= g ? '#8fffb0' : '#9a917c' };
}
// the outpost farms have their own boards, beside their wells
const townBoard = O => ({ x: O.well.x, y: O.well.y + PLOTS.boardUp });
const nearTownBoard = w => (w.overworld && !w.interior && OUTPOSTS.find(O => { const B = townBoard(O); return Math.hypot(w.player.x - B.x, w.player.y - B.y) < 26; })) || null;

;
// ==== js/farmrow.js ====
'use strict';
// GATHER THE ROW: harvesting a ripe plot (Enter, home.js plotInteract) also harvests every ripe plot next to it in the same row
// of the same field, outwards both ways until a plot that is not ripe. Each plot is harvested exactly as by hand (its yield,
// seeds back, Golden Harvest, Farm XP), but their messages are gathered into one: "Harvested 12 × Wheat, 3 × Carrot".
// Golden Harvest and Farm Level messages still show on their own.
{
  const pi = plotInteract;
  plotInteract = (game, i) => {
    const pr = game.profile, farm = farmOf(pr), P = farm[i], c = farmPlots()[i];
    if (!P || !P.crop || plotProgress(P, pr) < 1 || !c) return pi(game, i);
    const row = [i];
    for (const dir of [-1, 1]) for (let j = i + dir; ; j += dir) {
      const Q = farm[j], cj = farmPlots()[j];
      if (!cj || cj.town !== c.town || Math.abs(cj.y - c.y) > 2 || !Q || !Q.crop || plotProgress(Q, pr) < 1 || plotLocked(pr, j) || !plotOpen(pr, j)) break;
      row.push(j);
    }
    if (row.length === 1) return pi(game, i);
    const got = {}, seeds = {}, keep = [], toast = game.toast;
    game.toast = (s, col) => {   // the per-plot harvest lines are counted; anything else (Golden Harvest, Farm Level) shows as usual
      const h = /^Harvested (\d+) × (.+?)(?: \+ (\d+) (.+?))?! \(/.exec(s);
      if (h) { got[h[2]] = (got[h[2]] || 0) + +h[1]; if (h[3]) seeds[h[4]] = (seeds[h[4]] || 0) + +h[3]; return; }
      keep.push([s, col]);
    };
    try { for (const j of row) pi(game, j); } finally { game.toast = toast; }
    const list = Object.entries(got).map(([k, n]) => `${n} × ${k}`).join(', '), sl = Object.entries(seeds).map(([k, n]) => `${n} ${k}`).join(', ');
    const hot = typeof marketCrop === 'function' && got[ITEMS[marketCrop()].name] ? ` · ${ITEMS[marketCrop()].name} is in demand at the store today` : '';
    game.toast(`Harvested the row: ${list}${sl ? ` + ${sl}` : ''}!${hot}`, '#8fffb0');
    // (2026-12-20, farm bug check) two cards in one row: one message, not two the same
    const cards = keep.filter(([s]) => /^GOLDEN HARVEST!/.test(s)).length;
    for (const [s, col] of keep) if (!/^GOLDEN HARVEST!/.test(s)) game.toast(s, col);
    if (cards) game.toast(cards > 1 ? `GOLDEN HARVEST! ${cards} cards were buried in the soil` : 'GOLDEN HARVEST! A card was buried in the soil', '#ffd23f');
  };
}
// TEND THE YARD: Enter beside a farm animal (farmyard.js yardTend) also looks after every other farm animal within
// FARM_TEND.r of you, each exactly as by hand (fed from your crops, or its egg / milk / wool / truffle collected); one message
// sums it up: "Fed 2 animals · Collected 2 × Egg, 1 × Milk". "Still content" lines are left out when others were tended.
const FARM_TEND = { r: 70 };
{
  const yt = yardTend;
  yardTend = (game, w) => {
    const first = w.yardNear; if (!first) return yt(game, w);
    const p = w.player, more = (w.animals || []).filter(A => A !== first && A.farm && A.yardKey && Math.hypot(A.x - p.x, A.y - p.y) < FARM_TEND.r);
    if (!more.length) return yt(game, w);
    let fed = 0; const got = {}, other = [], toast = game.toast;
    game.toast = (s, col) => {
      let m;
      if (/^Fed the /.test(s)) { fed++; return; }
      if ((m = /^Collected (\d+) × (.+)$/.exec(s))) { got[m[2]] = (got[m[2]] || 0) + +m[1]; return; }
      other.push([s, col]);
    };
    let r;
    try { for (const A of [first, ...more]) { w.yardNear = A; const x = yt(game, w); if (A === first) r = x; } } finally { w.yardNear = first; game.toast = toast; }
    const parts = []; if (fed) parts.push(`Fed ${fed} animal${fed > 1 ? 's' : ''}`);
    const g = Object.entries(got).map(([k, n]) => `${n} × ${k}`).join(', '); if (g) parts.push(`Collected ${g}`);
    if (parts.length) { game.toast(parts.join(' · '), got && g ? '#ffd27a' : '#b8ff8a'); for (const [s, col] of other) if (!/is content/.test(s)) game.toast(s, col); }
    else if (other.length) game.toast(other[0][0], other[0][1]);   // (nothing done: the first animal's own message, e.g. still content or no food)
    return r;
  };
}
// ANIMALS READY: when an animal you fed has its egg, milk, wool or truffle waiting (farmyard.js: fed + YARD.make on the game
// clock), one soft message says so, like the ripe crops' one. Told once per feeding (Y.told), checked with the ripe check.
{
  const rt = ripeTick;
  ripeTick = (game, dt) => { const r = rt(game, dt); yardReadyTick(game); return r; };
}
function yardReadyTick(game) {
  const pr = game.profile; if (!pr || !pr.yard || !pr.yard.fed) return;
  const Y = yardOf(pr), T0 = Y.told = Y.told || {}, now = wellClock(pr); let n = 0;
  for (const k in Y.fed) { if (now >= Y.fed[k] + YARD.make && T0[k] !== Y.fed[k]) { T0[k] = Y.fed[k]; n++; } }
  for (const k in T0) if (!(k in Y.fed)) delete T0[k];   // (collected: forget it)
  if (n) game.toast(`${n > 1 ? `${n} of your farm animals have` : 'One of your farm animals has'} something for you: collect it at the farm (Enter)`, '#ffd27a');
}
// MARKET DAY: each real day one ordinary crop is in demand (the same for everyone, by the date) and sells for MARKET.mul times
// its price at the Grocer's sell list (shop.js shopRows), marked there and listed first; the Grocer now buys every crop you
// grow at its listed price (before, crops had no buyer and only paid through farm orders); the Farm Board's FARM page names it. Rare crops,
// meals and other goods are unchanged.
const MARKET = { mul: 2 };
function marketCrop(d = dayNo()) {
  const list = Object.keys(CROPS).filter(k => !CROPS[k].long && ITEMS[k] && ITEMS[k].sell).sort();
  let x = Math.imul(d ^ 0x5bd1e995, 0x27d4eb2d); x ^= x >>> 15; return list[(x >>> 0) % list.length];
}
{
  const sr = shopRows;
  shopRows = (game, m) => {
    const rows = sr(game, m), c = marketCrop(), pr = game.profile;
    // the Grocer (any shop that is not a smith) now buys your crops too: they had no buyer before, only farm orders
    if (m.tab === 1 && !(m.role in GEAR_SHOPS)) {
      const crops = Object.keys(pr.items || {}).filter(id => pr.items[id] > 0 && ITEMS[id] && ITEMS[id].sell && (ITEMS[id].kind === 'crop' || (ITEMS[id].kind === 'rare' && CROPS[id])));
      crops.sort((a, b) => (b === c) - (a === c) || ITEMS[b].sell - ITEMS[a].sell);
      rows.unshift(...crops.map(id => ({ item: id, icon: itemIcon(id), name: `${ITEMS[id].name}  ×${pr.items[id]}`, sub: ITEMS[id].desc.split(' SNACK')[0], right: `+${ITEMS[id].sell} G`, value: ITEMS[id].sell })));
    }
    for (const r of rows) if (r.item === c && r.value != null && !r.market) { r.market = true; r.value *= MARKET.mul; r.right = `+${r.value} G ★`; r.name = `${r.name}  · in demand today`; }
    return rows;
  };
}
// SELL THE STACK: in a non-gear shop's SELL tab, R sells every one of the chosen crop or farm item at once (at today's
// market price when it is in demand), so a big harvest isn't one press per piece. The key line says so (shop.js).
{
  const us = updateShop;
  updateShop = (game, m) => {
    if (m.tab === 1 && !(m.role in GEAR_SHOPS) && hit('KeyR')) {
      const pr = game.profile, r = shopRows(game, m)[m.cur];
      if (r && r.item && r.value != null) {
        const n = itemCount(pr, r.item), g = n * r.value;
        if (n > 0) { addItem(pr, r.item, -n); pr.gold = (pr.gold || 0) + g; game.save(); game.toast(`Sold ${n} × ${ITEMS[r.item].name} for ${g} G${r.market ? ' (in demand today)' : ''}`, '#ffd23f'); const left = shopRows(game, m).length; m.cur = Math.min(m.cur, Math.max(0, left - 1)); }
        return;
      }
    }
    return us(game, m);
  };
}

;
// ==== js/craft.js ====
'use strict';
// THE WORKSHOP (Z, anywhere): every material now leads somewhere. Ore and herbs come from the Wilds' nodes, leather, dust and gems from
// monsters and chests, wool, milk, eggs and truffles from the farmyard, water from fishing, bones and hides from the butcher.
//   MATERIALS  ore + wood become alloys, wool and wheat become thread and cloth, hides become worked leather
//   GEAR       those forge gear of a chosen slot and rank: always Fine or better, often part of a set
//   UPGRADE    raise a piece's quality, attune it to a set, set a stone in it, or salvage it back into metal
//   FARM       fertilizer, hoes, animal feed, cheese, rare seeds, and the potions and rope you carry
//   BOOK       every material: where it comes from and what it makes
// A need is [material, count]: a number is a Zenonia 2 good (pr.goods), a string a home item (pr.items).
const MAT = { copper: 949, iron: 950, mithril: 951, thorium: 952, linen: 955, woolCloth: 956, runicCloth: 957, thinL: 958, thickL: 959, strongL: 960, runicD: 961, mysticD: 962, fairyD: 963,
  herb: 964, leaf: 965, chive: 966, pine: 967, oak: 968, birch: 969, willow: 1066, pillar: 970, silver: 971, goldSt: 972, linenT: 976, woolT: 977, bottle: 982, waterP: 991, waterL: 992, waterLife: 993,
  bronze: 997, steel: 1000, adaman: 1001, orhalcon: 1002, knotL: 1006, enchL: 1007, runeL: 1008, bone: 1035, mirror: 1036, blue: 1037, yellow: 1038, green: 1039, red: 1040, orb: 1044, sky: 1045,
  fert: 1047, goldP: 1055, scrap: 1059, lava: 1060, salt: 1021, spice: 1022, supp: 943, lowHoe: 906, midHoe: 907, highHoe: 908, magicHoe: 1089, impact: 1076, swiftS: 1077, wealth: 1078, fortune: 1079,
  castIron: 998, sarona: 999, halcon: 953, orcon: 954, frameI: 973, frameM: 974, frameT: 975, runicT: 978, dyeA: 979, dyeS: 980, dyeE: 981, crystalB: 983, magicB: 984, marbleG: 985, marbleC: 986, marbleM: 987, paperT: 988, paperK: 989, parch: 990,
  waterE: 994, waterD: 995, waterU: 996, scrollL: 1003, scrollW: 1004, scrollR: 1005, hiltD: 1009, hiltR: 1010, hiltO: 1011, barS: 1012, barM: 1013, barL: 1014, ench1: 1015, ench2: 1016, ench3: 1017, gongB: 1018, gongC: 1019, gongS: 1020,
  sheS: 902, sheM: 903, sheL: 904, sheXL: 905, comW: 944, comA: 945, comI: 946, comO: 947, omni: 937, origin: 1069 };
const M = MAT;
const CR_BAND = { tier: [2, 4, 6, 8], alloy: [M.bronze, M.steel, M.adaman, M.orhalcon], leather: [M.knotL, M.enchL, M.runeL, M.runeL], cloth: [M.linen, M.woolCloth, M.runicCloth, M.runicCloth], gem: [M.yellow, M.blue, M.green, M.red], dust: [M.runicD, M.mysticD, M.fairyD, M.fairyD] };
const crBand = t => t <= 2 ? 0 : t <= 4 ? 1 : t <= 6 ? 2 : 3;
const CR_SLOT = { weapon: (b, l, c, g, d) => [[b, 3], [l, 1]], body: (b, l) => [[b, 2], [l, 2]], head: (b, l, c) => [[b, 2], [c, 1]], boots: (b, l, c) => [[l, 2], [c, 1]], accessory: (b, l, c, g) => [[b, 1], [g, 1]], trinket: (b, l, c, g, d) => [[g, 1], [d, 2]] };
const CRAFT = { goldPerRank: 60, setChance: 0.5, tabs: ['MATERIALS', 'GEAR', 'UPGRADE', 'FARM', 'BOOK'], dropChance: 0.65, gemChance: 0.08, nodeGem: 0.08, waterChance: 0.35, pill: { x: 6, y: VH - 126, w: 74, h: 14 }, col: '#ffc27a',
  hoe: [[M.magicHoe, 1], [M.highHoe, 0.5], [M.midHoe, 0.3], [M.lowHoe, 0.15]], fertGrow: 1.5,
  ore: [[M.copper, M.scrap], [M.iron, M.pillar], [M.mithril, M.silver, M.lava], [M.thorium, M.goldSt, M.lava]], herb: [[M.herb, M.pine], [M.chive, M.oak], [M.leaf, M.birch], [M.leaf, M.willow]],
  drops: [[M.thinL, M.runicD, M.bone], [M.thickL, M.mysticD, M.orb, M.bone], [M.strongL, M.fairyD, M.sky, M.goldP], [M.strongL, M.fairyD, M.sky, M.mirror]], water: [M.waterP, M.waterP, M.waterL, M.waterL, M.waterLife] };
const CRAFT_LIST = [
  [{ out: M.bronze, need: [[M.copper, 2], [M.pine, 1]] }, { out: M.steel, need: [[M.iron, 2], [M.oak, 1]] }, { out: M.adaman, need: [[M.mithril, 2], [M.birch, 1]] }, { out: M.orhalcon, need: [[M.thorium, 2], [M.willow, 1]] },
    { out: M.linenT, n: 2, need: [['wheat', 4]] }, { out: M.woolT, n: 2, need: [['wool', 1]] }, { out: M.linen, need: [[M.linenT, 2]] }, { out: M.woolCloth, need: [[M.woolT, 2]] }, { out: M.runicCloth, need: [[M.woolCloth, 1], [M.runicD, 2]] },
    { out: M.knotL, need: [[M.thinL, 2], [M.linenT, 1]] }, { out: M.enchL, need: [[M.thickL, 2], [M.mysticD, 1]] }, { out: M.runeL, need: [[M.strongL, 2], [M.fairyD, 1]] },
    { out: M.bottle, n: 2, need: [[M.pillar, 1]] }, { out: M.salt, n: 2, need: [[M.waterP, 1], [M.pillar, 1]] }, { out: M.supp, need: [['egg', 1], [M.herb, 1], [M.waterP, 1]] },
    { out: M.impact, need: [[M.lava, 2], [M.red, 1]] }, { out: M.swiftS, need: [[M.sky, 1], [M.green, 1]] }, { out: M.wealth, need: [[M.goldP, 1], [M.yellow, 1]] }, { out: M.fortune, need: [[M.orb, 2], [M.blue, 1]] },
    // the odd materials the monsters drop: these rows stay hidden until you hold something that goes into them, so the list stays short
    ...[{ out: M.castIron, need: [[M.iron, 2], [M.scrap, 1]] }, { out: M.sarona, need: [[M.mithril, 2], [M.silver, 1]] }, { out: M.halcon, need: [[M.thorium, 1], [M.silver, 2]] }, { out: M.orcon, need: [[M.halcon, 2], [M.lava, 1]] },
      { out: M.frameI, need: [[M.iron, 3]] }, { out: M.frameM, need: [[M.mithril, 3]] }, { out: M.frameT, need: [[M.thorium, 3]] }, { out: M.runicT, need: [[M.woolT, 2], [M.runicD, 1]] }, { out: M.hiltD, need: [[M.bronze, 1], [M.pine, 2]] }, { out: M.hiltR, need: [[M.steel, 1], [M.runicT, 1]] }, { out: M.hiltO, need: [[M.orcon, 1], [M.willow, 2]] },
      { out: M.barS, need: [[M.bronze, 2]] }, { out: M.barM, need: [[M.castIron, 2]] }, { out: M.barL, need: [[M.sarona, 2]] }, { out: M.gongB, need: [[M.bronze, 3]] }, { out: M.gongC, need: [[M.castIron, 3]] }, { out: M.gongS, need: [[M.sarona, 3]] },
      { out: M.paperT, need: [[M.linenT, 2]] }, { out: M.paperK, need: [[M.woolT, 2]] }, { out: M.parch, need: [[M.thinL, 1], [M.paperK, 1]] }, { out: M.crystalB, need: [[M.bottle, 2], [M.mysticD, 1]] }, { out: M.magicB, need: [[M.crystalB, 2], [M.fairyD, 1]] },
      { out: M.marbleG, need: [[M.bottle, 2]] }, { out: M.marbleC, need: [[M.marbleG, 2], [M.mysticD, 1]] }, { out: M.marbleM, need: [[M.marbleC, 2], [M.fairyD, 1]] }, { out: M.waterE, need: [[M.waterP, 2], [M.runicD, 1]] }, { out: M.waterD, need: [[M.waterL, 2], [M.mysticD, 1]] }, { out: M.waterU, need: [[M.waterLife, 1], [M.fairyD, 2]] },
      { out: M.ench1, need: [[M.waterE, 1], [M.marbleG, 1], [M.paperT, 1]] }, { out: M.ench2, need: [[M.waterD, 1], [M.marbleC, 1], [M.paperK, 1]] }, { out: M.ench3, need: [[M.waterU, 1], [M.marbleM, 1], [M.parch, 1]] },
      { out: M.scrollL, need: [[M.linen, 1], [M.paperT, 1]] }, { out: M.scrollW, need: [[M.woolCloth, 1], [M.paperK, 1]] }, { out: M.scrollR, need: [[M.runicCloth, 1], [M.parch, 1]] }, { out: M.comW, need: [[M.scrollL, 1], [M.runicD, 2]] }, { out: M.comA, need: [[M.scrollW, 1], [M.mysticD, 1]] }, { out: M.comO, need: [[M.scrollR, 1], [M.fairyD, 1]] }, { out: M.comI, need: [[M.paperT, 2], [M.runicD, 1]] },
      { out: M.sheS, need: [[M.scrap, 2], [M.pillar, 1]] }, { out: M.sheM, need: [[M.castIron, 1], [M.pillar, 2]] }, { out: M.sheL, need: [[M.sarona, 1], [M.silver, 2]] }, { out: M.sheXL, need: [[M.orcon, 1], [M.goldSt, 2]] },
      { out: M.dyeA, need: [[M.herb, 2], [M.waterP, 1]] }, { out: M.dyeS, need: [[M.salt, 2], [M.chive, 1]] }, { out: M.dyeE, need: [[M.comI, 1], [M.fairyD, 1]] }, { out: M.omni, need: [[M.crystalB, 1], [M.chive, 2], [M.herb, 2]] }, { out: M.origin, need: [[M.magicB, 1], [M.waterLife, 1]] }].map(R => ({ ...R, late: true }))],
  CR_BAND.tier.flatMap((tier, i) => GEAR_SLOTS.map(slot => ({ gear: slot, tier, gold: CRAFT.goldPerRank * (tier + 1), need: CR_SLOT[slot](CR_BAND.alloy[i], CR_BAND.leather[i], CR_BAND.cloth[i], CR_BAND.gem[i], CR_BAND.dust[i]) }))),
  null,
  [{ out: M.fert, n: 2, need: [[M.bone, 1], ['wheat', 2]] }, { out: 'feed', n: 3, need: [['wheat', 3], ['carrot', 2]] }, { out: M.lowHoe, need: [[M.bronze, 2], [M.pine, 2]] }, { out: M.midHoe, need: [[M.steel, 2], [M.oak, 2]] }, { out: M.highHoe, need: [[M.adaman, 2], [M.birch, 2]] }, { out: M.magicHoe, need: [[M.orhalcon, 2], [M.willow, 2], [M.fairyD, 2]] },
    { out: 'cheese', need: [['milk', 2], [M.salt, 1]] }, { out: M.spice, need: [['truffle', 1], [M.salt, 1]] }, { out: 'seed_moonflower', need: [['truffle', 1], [M.fairyD, 1], ['berry', 3]] }, { out: 'seed_dragonfruit', need: [['truffle', 2], [M.lava, 1], ['moonflower', 1]] },
    { out: potionIdx(10), n: 2, need: [[M.herb, 2], [M.bottle, 1]] }, { out: potionIdx(26), n: 2, need: [[M.chive, 2], [M.bottle, 1]] }, { out: 'rope', need: [[M.linenT, 4], ['wool', 1]] },
    // (2026-12-20, farm idea 35) for Hearthvale's field: they work while they are in your bag (home.js fieldHelpers)
    { out: 'scarecrow', need: [['wheat', 6], ['wool', 1], [M.pine, 2]] }, { out: 'beebox', need: [[M.oak, 3], ['berry', 4], ['nectarine', 2]] }],
];
const CR_STONES = { [M.impact]: 'brutal', [M.swiftS]: 'swift', [M.wealth]: 'regen', [M.fortune]: 'crit' };
const crNeedUp = g => { const i = crBand(g.tier); return { alloy: CR_BAND.alloy[i], dust: CR_BAND.dust[i] }; };
const crTopSet = () => { const W = wornSets(GAME.profile); return Object.keys(W).sort((a, b) => W[b].n - W[a].n)[0] || null; };
const crSpare = (pr, g) => !Object.values(pr.eq || {}).includes(g.uid);
const crTwin = g => { const pr = GAME.profile; return pr.gear.find(x => x !== g && x.slot === g.slot && x.tier === g.tier && crSpare(pr, x)); };
function crCombine(g) {   // a scroll, and the part that suits the slot
  const i = crBand(g.tier), W = g.slot === 'weapon', Bd = g.slot === 'body', Ar = Bd || g.slot === 'head' || g.slot === 'boots';
  const part = (W ? [M.hiltD, M.hiltR, M.hiltO, M.hiltO] : Bd ? [M.frameI, M.frameM, M.frameT, M.frameT] : Ar ? [M.barS, M.barM, M.barL, M.barL] : [M.gongB, M.gongC, M.gongS, M.gongS])[i];
  return [[W ? M.comW : Ar ? M.comA : M.comO, 1], [part, 1]];
}
const CR_UPS = [
  { id: 'polish', name: 'Polish', desc: 'One step up in quality, and stronger for it', fit: g => (g.q || 0) < GEAR_QUALITY.length - 1, need: g => [[crNeedUp(g).alloy, 2], [M.supp, 1]],
    apply: (pr, g) => { gearQuality(g, (g.q || 0) + 1); return `${g.name} is now ${GEAR_QUALITY[g.q].name}`; } },
  { id: 'attune', name: 'Attune', desc: 'Bind a piece with no set to a random set', fit: g => !g.set, need: g => [[M.mirror, 1], [crNeedUp(g).dust, 3]],
    apply: (pr, g) => { g.set = pick(Object.keys(GEAR_SETS)); return `${g.name} joins the ${GEAR_SETS[g.set].name} set`; } },
  ...Object.keys(CR_STONES).map(k => ({ id: 's' + k, stone: +k, name: `Set ${Z2_ITEM[k].name}`, desc: `A socket for it: ${PASSIVES[CR_STONES[k]].name}. One stone a piece`, fit: g => !g.sock, need: () => [[+k, 1]],
    apply: (pr, g) => { const id = CR_STONES[k]; g.sock = id; (g.bonus = g.bonus || []); if (!g.bonus.some(b => b.id === id)) g.bonus.push({ id, tier: Math.max(1, g.tier - 2), mul: 1 }); return `${Z2_ITEM[k].name} set in ${g.name}`; } })),
  { id: 'dye', icon: M.dyeA, name: 'Dye', desc: 'Change a set piece to the set you wear the most of', fit: g => !!g.set && !!crTopSet() && g.set !== crTopSet(), need: g => [[[M.dyeA, M.dyeS, M.dyeE, M.dyeE][crBand(g.tier)], 1]],
    apply: (pr, g) => { g.set = crTopSet(); return `${g.name} is dyed to the ${GEAR_SETS[g.set].name} set`; } },
  { id: 'hone', icon: M.sheS, name: 'Hone', desc: 'All its stats +10%. Once a piece', fit: g => !g.honed, need: g => [[[M.sheS, M.sheM, M.sheL, M.sheXL][crBand(g.tier)], 1]],
    apply: (pr, g) => { g.honed = true; for (const s in g.stats) g.stats[s] = Math.ceil(g.stats[s] * 1.1); return `${g.name} is honed`; } },
  { id: 'enchant', icon: M.ench1, name: 'Enchant', desc: 'Add a random passive. Up to three on a piece', fit: g => (g.bonus || []).length < 3, need: g => [[[M.ench1, M.ench2, M.ench3, M.ench3][crBand(g.tier)], 1]],
    apply: (pr, g) => { g.bonus = g.bonus || []; const id = pick(PASSIVE_IDS.filter(p => !g.bonus.some(b => b.id === p))); g.bonus.push({ id, tier: Math.max(1, g.tier - 3), mul: 1 }); return `${g.name} gains ${PASSIVES[id].name}`; } },
  { id: 'combine', icon: M.comW, name: 'Combine', desc: 'Two spare pieces, same slot and rank, make one a rank higher', bag: true, fit: g => g.tier < RANKS.length - 1 && !!crTwin(g), need: g => crCombine(g),
    apply: (pr, g) => { const t = crTwin(g), n = makeGear(g.slot, g.tier + 1, pr.cls); if (!n.q) gearQuality(n, 1); pr.gear = pr.gear.filter(x => x !== g && x !== t); pr.gear.push(n); return `Combined into ${n.name}! It's in your bag`; } },
  { id: 'salvage', name: 'Salvage', desc: 'Break a spare piece in your bag into metal and dust', bag: true, fit: () => true, need: () => [],
    apply: (pr, g) => { const { alloy, dust } = crNeedUp(g), a = 1 + (g.q || 0); matGive(pr, alloy, a); matGive(pr, dust, 1); pr.gear = pr.gear.filter(x => x !== g); return `Salvaged into ${a} × ${matName(alloy)} and ${matName(dust)}`; } },
];
const CR_FROM = { [M.copper]: 'Ore veins, Verdant Fields', [M.iron]: 'Ore veins, Twilight Grove', [M.mithril]: 'Ore veins, Skyreach Isles', [M.thorium]: 'Ore veins, Frozen Abyss', [M.scrap]: 'Ore veins, Verdant Fields', [M.pillar]: 'Ore veins, Twilight Grove', [M.silver]: 'Ore veins, Skyreach Isles', [M.goldSt]: 'Ore veins, Frozen Abyss', [M.lava]: 'Ore veins, Skyreach Isles and beyond',
  [M.herb]: 'Herb patches, Verdant Fields', [M.pine]: 'Herb patches, Verdant Fields', [M.chive]: 'Herb patches, Twilight Grove', [M.oak]: 'Herb patches, Twilight Grove', [M.leaf]: 'Herb patches, Ember and Frozen', [M.birch]: 'Herb patches, Skyreach Isles', [M.willow]: 'Herb patches, Frozen Abyss',
  [M.thinL]: 'Weak monsters, the butcher', [M.thickL]: 'Rank C–B monsters', [M.strongL]: 'Rank A and up monsters', [M.runicD]: 'Weak monsters', [M.mysticD]: 'Rank C–B monsters', [M.fairyD]: 'Rank A and up monsters', [M.bone]: 'Monsters, the butcher', [M.orb]: 'Rank C–B monsters', [M.sky]: 'Rank A and up monsters', [M.goldP]: 'Rank A–S monsters', [M.mirror]: 'Rank SS and up monsters',
  [M.blue]: 'Monsters, ore veins', [M.yellow]: 'Monsters, ore veins', [M.green]: 'Monsters, ore veins', [M.red]: 'Monsters, ore veins', [M.waterP]: 'Fishing', [M.waterL]: 'Fishing', [M.waterLife]: 'Fishing, rare catches',
  wheat: 'Farm', carrot: 'Farm', berry: 'Farm', moonflower: 'Farm', wool: 'Your sheep', milk: 'Your cows', egg: 'Your chickens', truffle: 'Your pigs' };
const crIsGood = r => typeof r === 'number';
const matName = r => crIsGood(r) ? (Z2_ITEM[r] || {}).name || 'Material' : ITEMS[r].name;
const matIcon = r => crIsGood(r) ? ITEM2_BASE + r : itemIcon(r);
const matHave = (pr, r) => crIsGood(r) ? (pr.goods || {})[r] || 0 : itemCount(pr, r);
function matGive(pr, r, n = 1) { if (!crIsGood(r)) { addItem(pr, r, n); return; } pr.goods = pr.goods || {}; pr.goods[r] = (pr.goods[r] || 0) + n; if (pr.goods[r] <= 0) delete pr.goods[r]; }
const crCan = (pr, need, gold = 0) => (pr.gold || 0) >= gold && need.every(([r, n]) => matHave(pr, r) >= n);
const crNeedText = (pr, need) => need.map(([r, n]) => `${matHave(pr, r) >= n ? '✓' : `${matHave(pr, r)}/`}${n} ${matName(r)}`).join('  ·  ');
// what a material makes, for the book and the bag
const CR_USES = {};
{ const add = (need, name) => need.forEach(([r]) => { const L = CR_USES[r] = CR_USES[r] || []; if (!L.includes(name)) L.push(name); });
  for (const L of CRAFT_LIST) if (L) for (const R of L) add(R.need, R.gear ? `${SLOT_LABEL[R.gear].toLowerCase()} gear` : matName(R.out));
  for (const U of CR_UPS) if (U.stone) add([[U.stone, 1]], 'a socket'); add([[M.mirror, 1]], 'attuning'); add([[M.supp, 1]], 'polishing');
  add([M.dyeA, M.dyeS, M.dyeE].map(r => [r]), 'dyeing a piece'); add([M.sheS, M.sheM, M.sheL, M.sheXL].map(r => [r]), 'honing'); add([M.ench1, M.ench2, M.ench3].map(r => [r]), 'enchanting');
  add([M.comW, M.comA, M.comO, M.hiltD, M.hiltR, M.hiltO, M.frameI, M.frameM, M.frameT, M.barS, M.barM, M.barL, M.gongB, M.gongC, M.gongS].map(r => [r]), 'combining gear'); }
const craftUses = r => (CR_USES[r] || []).slice(0, 4).join(', ');
const CR_BOOK = [...new Set([...Object.keys(CR_FROM).map(k => isNaN(k) ? k : +k), ...Object.keys(CR_USES).map(k => isNaN(k) ? k : +k)])].filter(r => crIsGood(r) ? Z2_ITEM[r] : ITEMS[r]);
// a piece's quality, moving its stats along with it
function gearQuality(g, q) {
  const k = GEAR_QUALITY[q].mul / GEAR_QUALITY[g.q || 0].mul; g.q = q;
  for (const s in g.stats) g.stats[s] = Math.ceil(g.stats[s] * k);
}
// ---------------------------------------------------------------- where materials come from (the hooks)
function craftDrop(tier) {
  if (Math.random() >= CRAFT.dropChance) return null;
  const r = Math.random() < CRAFT.gemChance ? pick(CR_BAND.gem) : pick(CRAFT.drops[crBand(tier)]);
  return { idx: r, name: matName(r), icon: matIcon(r), tier: 0 };
}
function craftNode(pr, kind, zone) {
  const r = pick((kind === 'ore' ? CRAFT.ore : CRAFT.herb)[zone] || CRAFT.ore[0]), n = randi(1, 2); matGive(pr, r, n); let msg = ` · ${n} × ${matName(r)}`;
  if (kind === 'ore' && Math.random() < CRAFT.nodeGem) { const g = pick(CR_BAND.gem); matGive(pr, g, 1); msg += ` and a ${matName(g)}!`; }
  return msg;
}
function craftFish(pr, rar) { if (Math.random() >= CRAFT.waterChance) return ''; const r = CRAFT.water[rar] || M.waterP; matGive(pr, r, 1); return r; }
function craftButcher(pr, n) { matGive(pr, M.thinL, n); matGive(pr, M.bone, n); }
const hoeBonus = pr => { const H = CRAFT.hoe.find(([r]) => matHave(pr, r) > 0); return H ? H[1] : 0; };
// (2026-12-20, farm bug check) the seed list's FERTILIZER ON/OFF switch (home.js, pr.farmer.fertOff): off keeps it in the bag
function fertilize(pr, P) { if ((pr.farmer && pr.farmer.fertOff) || matHave(pr, M.fert) <= 0) return false; matGive(pr, M.fert, -1); P.fert = true; return true; }
// ---------------------------------------------------------------- the menu
function craftMenu() { return { type: 'craft', tab: 0, cur: 0, scroll: 0, pick: null }; }
const crPieces = (pr, U) => pr.gear.filter(g => U.fit(g) && (!U.bag || !Object.values(pr.eq || {}).includes(g.uid)));
// (2026-12-19, tester: "Sheathe Stone XL vanished from MATERIALS") a late row used to show only while you held its output or a
// direct ingredient. Now it also stays listed once you have made it (pr.crafted, kept from now on; for older saves a honed piece
// counts for the stone its rank takes), and it shows when you hold an ingredient of one of its ingredients (one step down the
// chain: Halcon or Lava Stone for Orcon, so the XL stone). Rows you can't make yet stay greyed.
const CR_MAKES = {};
for (const R of CRAFT_LIST[0]) (CR_MAKES[R.out] = CR_MAKES[R.out] || []).push(R);
const CR_HONE = [M.sheS, M.sheM, M.sheL, M.sheXL];
function crShown(pr, R) {
  if (!R.late || matHave(pr, R.out) > 0 || (pr.crafted || {})[R.out]) return true;
  if (CR_HONE.includes(R.out) && (pr.gear || []).some(g => g.honed && CR_HONE[crBand(g.tier)] === R.out)) return true;
  return R.need.some(([r]) => matHave(pr, r) > 0 || (CR_MAKES[r] || []).some(S => S.need.some(([q]) => matHave(pr, q) > 0)));
}
const crMark = (pr, r) => { (pr.crafted = pr.crafted || {})[r] = true; };
function craftRows(game, m) {
  const pr = game.profile;
  if (m.pick) return crPieces(pr, m.pick).map(g => { const need = m.pick.need(g); return { ref: g, need, icon: g.icon, name: g.name, sub: need.length ? crNeedText(pr, need) : `${SLOT_LABEL[g.slot]} · rank ${RANKS[g.tier]}`, dim: !crCan(pr, need), col: rankColor(g.tier), right: Object.values(pr.eq || {}).includes(g.uid) ? 'WORN' : '' }; });
  if (m.tab === 4) return CR_BOOK.map(r => ({ icon: matIcon(r), name: `${matName(r)}  ×${matHave(pr, r)}`, sub: `From: ${CR_FROM[r] || 'Crafted'}${craftUses(r) ? `  ·  Makes: ${craftUses(r)}` : ''}`, dim: !matHave(pr, r) }));
  if (m.tab === 2) return CR_UPS.map(U => ({ up: U, icon: U.stone ? matIcon(U.stone) : ITEM2_BASE + (U.icon || (U.id === 'salvage' ? 939 : U.id === 'polish' ? M.supp : M.mirror)), name: U.name, sub: U.desc, right: `${crPieces(pr, U).length} pieces`, rightCol: '#c9c1a8', dim: !crPieces(pr, U).length }));
  return CRAFT_LIST[m.tab].filter(R => crShown(pr, R)).map(R => ({ recipe: R, icon: R.gear ? (GEAR_SLOTS.includes(R.gear) ? SLOT_GHOST[R.gear] : 0) : matIcon(R.out), name: R.gear ? `${RANKS[R.tier]} ${SLOT_LABEL[R.gear]}` : `${matName(R.out)}${R.n ? ` ×${R.n}` : ''}`, col: R.gear ? rankColor(R.tier) : null, sub: crNeedText(pr, R.need), right: R.gold ? `${R.gold} G` : '', rightCol: (pr.gold || 0) >= (R.gold || 0) ? '#ffd23f' : '#ff8a8a', dim: !crCan(pr, R.need, R.gold) }));
}
function craftMake(game, R) {
  const pr = game.profile; if (!crCan(pr, R.need, R.gold || 0)) { game.toast('Missing materials: open the BOOK tab to see where they come from', '#ff8a8a'); return; }
  R.need.forEach(([r, n]) => matGive(pr, r, -n)); pr.gold = (pr.gold || 0) - (R.gold || 0);
  if (R.gear) {
    const g = makeGear(R.gear, R.tier, pr.cls); if (!g.q) gearQuality(g, 1); if (!g.set && Math.random() < CRAFT.setChance) g.set = pick(Object.keys(GEAR_SETS));
    pr.gear.push(g); game.toast(`Forged ${g.name}${g.set ? ` (${GEAR_SETS[g.set].name} set)` : ''}! It's in your bag`, '#ffd27a');
  } else { matGive(pr, R.out, R.n || 1); crMark(pr, R.out); game.toast(`Made ${matName(R.out)}${R.n ? ` ×${R.n}` : ''}`, '#ffd27a'); }
  game.save();
}
function updateCraft(game, m) {
  const pr = game.profile, rows = craftRows(game, m), nav = panelNav(m, rows.length, m.pick ? 0 : CRAFT.tabs.length), r = rows[m.cur];
  if (nav.back) { if (m.pick) { m.pick = null; m.cur = 0; m.scroll = 0; } else game.closeMenu(); return; }
  if (hit('KeyZ') && !m.pick) { game.closeMenu(); return; }
  if (!nav.ok || !r) return;
  if (m.pick) {
    if (!crCan(pr, r.need)) { game.toast('Missing materials: open the BOOK tab to see where they come from', '#ff8a8a'); return; }
    // (2026-12-19) a stone or scroll used here keeps its recipe listed too (crShown)
    r.need.forEach(([q, n]) => { matGive(pr, q, -n); crMark(pr, q); }); game.toast(m.pick.apply(pr, r.ref), '#ffd27a'); game.save(); game.refreshPlayer(); return;
  }
  if (r.up) { if (crPieces(pr, r.up).length) { m.pick = r.up; m.cur = 0; m.scroll = 0; } else game.toast('No piece of gear fits that', '#c9c1a8'); return; }
  if (r.recipe) craftMake(game, r.recipe);
}
function drawCraft(game, m, now) {
  const pr = game.profile;
  panelMenu(m, { title: m.pick ? m.pick.name.toUpperCase() : 'WORKSHOP', gold: pr.gold || 0, tabs: m.pick ? null : CRAFT.tabs, rows: craftRows(game, m), empty: 'Nothing to work on.', keys: m.pick ? '↑↓ choose a piece · Enter apply · Esc back' : m.tab === 4 ? '←→ tab · ↑↓ read · Esc close' : '←→ tab · ↑↓ choose · Enter make · Esc close' }, now);
}
function drawCraftPill(game, now) {
  const P = CRAFT.pill, pr = game.profile, w = game.world; if (!pr || !w || game.menu || w.rift || w.cave) return;
  hudPill(P, CRAFT.col, 'Z: Workshop', '#ffe9c8');   // (hud.js)
}

;
// ==== js/folkday.js ====
'use strict';
// A TOWNSPERSON'S DAY: the folk who are out (folk.js) go somewhere instead of pacing about: to a shop, a stall, the fountain, the mill.
// When they arrive they say something, in a small bubble you only see when you are close by.
// FAVOURS: about half of them want something small today (a "!" over their head). Talk to them to hear what, bring it, and they pay
// you back in gold and a useful material; in the outposts it earns Renown too. New favours each day. Animals don't ask.
const FOLK_DAY = { range: 320, speed: 28, sayMs: 2800, sayMax: 2, sayNear: 240, y: 65,
  shop: ['What is fresh today?', 'Just looking, thanks.', 'How much for that one?', 'Put it on my tab.', 'Anything new in?'],
  chat: ['Lovely day for it.', 'Did you hear about the seals?', 'Mind the Wilds, friend.', 'Have you eaten yet?', 'Same as ever.'],
  night: ['Late, isn\'t it?', 'Can\'t sleep.', 'Stay in the light.', 'Quiet tonight.'],
  spots: [[22, 21, ['Still no decent card.', 'One more coin for luck.', 'I love this fountain.']], [11, 27, ['Smells good.', 'Save me some.', 'Warm enough for me.']], [13, 30, ['Good clean water.', 'The well is low.']],
    [24, 24, ['Coming along nicely.', 'That is a good crop.', 'Who planted these?']], [46, 16, ['Those sails never stop.', 'Fresh flour soon.']], [62, 20, ['Who was he, anyway?', 'He looks tired.']], [70, 13, ['Nice street, this.', 'Nobody home.']]] };
const FAVOUR = { gold: 80, renown: 20, xp: 0.04,
  asks: [['wheat', 5], ['carrot', 3], ['tomato', 3], ['berry', 3], ['pumpkin', 2], ['lettuce', 3], ['nectarine', 2], ['egg', 2], ['milk', 2], ['wool', 1], ['fish', 2], [M.copper, 3], [M.herb, 3], [M.pine, 3], [M.thinL, 2], [M.bone, 2]],
  gifts: [[M.linenT, 2], [M.herb, 2], [M.copper, 3], [M.pine, 2], [M.fert, 2], [M.salt, 1], [M.bottle, 2], ['feed', 3]],
  ask: [w => `I don't suppose you could spare ${w}? I would make it worth your while.`, w => `I need ${w} and I can't get away today. Could you bring some by?`, w => `You look like someone who has ${w} to hand. Bring it here and I'll see you right.`],
  thanks: ['Oh, perfect! Here, this is for your trouble.', 'You remembered! Take this, I insist.', 'Just what I needed. Fair is fair, take this.'] };
// who is out today and asks for something; everyone is the same all day, however often the world is rebuilt
function favourOf(pr, a) {
  if (!a.favour || !pr) return null;
  const h = Math.abs(hashStr(`${WORLD_SEED}:${a.label}:${dayNo()}`)); if (h % 2) return null;
  const S = pr.favours && pr.favours.day === dayNo() ? pr.favours : (pr.favours = { day: dayNo(), who: {} }), [r, n] = FAVOUR.asks[(h >>> 1) % FAVOUR.asks.length];
  return { r, n, gift: FAVOUR.gifts[(h >>> 5) % FAVOUR.gifts.length], words: `${n} ${matName(r)}`, st: S.who[a.label] || 0, S, h };
}
function favourMark(pr, a) { const F = favourOf(pr, a); return !!F && (F.st === 0 || (F.st === 1 && matHave(pr, F.r) >= F.n)); }
function favourTalk(game, a) {
  const pr = game.profile, F = favourOf(pr, a); if (!F || F.st === 2) return false;
  if (F.st === 0) { F.S.who[a.label] = 1; (F.S.ask = F.S.ask || {})[a.label] = F.words; game.openDialog(a.label, FAVOUR.ask[F.h % FAVOUR.ask.length](F.words), null); game.toast(`Favour: ${F.words} for ${a.label}`, '#ffe9a8'); game.save(); return true; }
  const have = matHave(pr, F.r);
  if (have < F.n) { game.openDialog(a.label, `Still hoping for ${F.words}. You have ${have} so far.`, null); return true; }
  const [gr, gn] = F.gift, gold = FAVOUR.gold * ((a.town || 0) + 1); matGive(pr, F.r, -F.n); matGive(pr, gr, gn); pr.gold = (pr.gold || 0) + gold; F.S.who[a.label] = 2;
  if (a.town != null) tlGain(game, a.town, FAVOUR.renown); game.gainExp(Math.round(expNeed(pr.lv || 1) * FAVOUR.xp));
  game.openDialog(a.label, FAVOUR.thanks[F.h % FAVOUR.thanks.length], null); game.toast(`Favour done: +${gold} G · +${gn} ${matName(gr)}`, '#ffd27a'); game.save(); return true;
}
// where to next: someone's stall or a place in town within reach of home, or just a stroll
function folkPlan(w, n) {
  const ai = n.ai, Z = FOLK_DAY, h = n.home, night = nightK(GAME.profile) > 0.5, near = (x, y) => Math.abs(x - h.x) < Z.range && Math.abs(y - h.y) < Z.range;
  const spots = w.actors.filter(a => a !== n && a.kind === 'npc' && a.ai && a.ai.still && near(a.x, a.y)).map(a => ({ x: a.x + (Math.random() < 0.5 ? -20 : 20), y: a.y + 12, say: Z.shop }));
  if (inTown(h.x)) for (const [x, y, say] of Z.spots) { const X = x * T + 8 + TOWN_OX, Y = y * T + 8 + TOWN_OY; if (near(X, Y)) spots.push({ x: X, y: Y, say }); }
  const to = spots.length && Math.random() < 0.7 ? pick(spots) : { x: h.x + rand(-100, 100), y: h.y + rand(-60, 60), say: Math.random() < 0.4 ? Z.chat : null };
  for (const S of campSpots()) if (Math.hypot(S.fire.x - to.x, S.fire.y - to.y) < 36) to.x = S.fire.x - 40;   // (nobody stands in the campfire)
  ai.tx = to.x + rand(-6, 6); ai.ty = to.y + rand(-4, 4); ai.walk = true; ai.stuck = 0; ai.line = to.say ? pick(night ? Z.night : to.say) : null;
  ai.t = Math.hypot(ai.tx - n.x, ai.ty - n.y) / Z.speed * 1000 + rand(1800, 4000);
}
function folkSay(w, n, s) { const Z = FOLK_DAY; if (!(n.line && n.line.includes('(')) && w.player && dist(n, w.player) < Z.sayNear && w.actors.filter(a => a.say).length < Z.sayMax) n.say = { s, t: Z.sayMs }; }
function drawFolkSay(a, y) {
  const INK = '#2a1a0a', P = pixText(a.say.s, fontPx(8), 700, [INK, INK, INK], null), wd = Math.ceil(P.w) + 12, x = Math.round(a.x - wd / 2), Y = Math.round(y - FOLK_DAY.y);   // (no dark outline: on a pale bubble it smears the letters)
  ctx.save(); ctx.fillStyle = '#fff8e6'; ctx.strokeStyle = INK; ctx.lineWidth = 1; rrect(ctx, x, Y, wd, 14, 3); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(a.x - 3, Y + 13.5); ctx.lineTo(a.x + 3, Y + 13.5); ctx.lineTo(a.x, Y + 17); ctx.closePath(); ctx.fill(); ctx.restore();
  drawPix(P, a.x, Y + 7, 'center');
}
// THE HOUSES: the East End and each outpost have homes with people in them. Everyone in a town's crowd lives in one (the same one every day),
// and whoever isn't out today is at home: two at most to talk to, with their own favours. A house with everyone out is locked.
function folkDoors(people, spots, town) {
  const houses = spots.map((S, i) => ({ ...S, key: HOMES[(i + (town || 0)) % HOMES.length], in: [] })).filter(H => MAPS[H.key]);
  if (!houses.length) return [];   // (a town with no homes to spare: Duskhollow's village has only its shops, hall and the house for sale)
  people.forEach((who, i) => { if (who.label && who.line && !who.line.includes('(')) { const H = houses[i % houses.length]; if (H.in.length < 2) H.in.push(who); } });
  return houses.map(({ x, y, key, in: [a, b] }) => a ? { x, y, key, role: 'folk', folkTown: town, npc: a.npc, label: a.label, line: a.line, favour: true, guest: b, place: `${a.label}${a.label.endsWith('s') ? "'" : "'s"} House`, sym: '⌂' } : { x, y, key, role: 'folk', empty: true, place: 'Nobody home', sym: '⌂' });
}
function eastDoors() {
  const out = new Set(folkToday(TOWN_CROWD, TOWN_SLOTS.length, n => n.x, 0));
  const people = TOWN_CROWD.map(n => { if (out.has(n)) return {}; const old = !n.label && n.npc !== '100' && HOME_FOLK.find(F => F.npc === n.npc && F.line); return old ? { npc: n.npc, label: old.label, line: old.line } : n; });
  return folkDoors(people, VILLAGE.houses.filter(h => h[0] === 13).map(([, , bx, by]) => ({ x: bx * T + 8 + TOWN_OX, y: by * T + TOWN_OY })), undefined);
}
function outpostDoors() {
  return OUTPOSTS.flatMap(O => { const out = new Set(folkToday(FOLK.outposts[O.i], OUTPOST_OUT, F => F[2], O.i + 1));
    const people = FOLK.outposts[O.i].map(F => out.has(F) ? {} : { npc: F[0], label: F[1], line: F[4] });
    return folkDoors(people, outpostLayout(O.i).houses.filter(H => !H.butcher).map(H => ({ x: O.x0 + H.bx * T + 8, y: O.R.oy * T + H.by * T })), O.i); });
}
// NIGHT IN TOWN: after dark the townsfolk walk to the nearest door and go in, and come out again in the morning. Shopkeepers, Elders and errand-givers
// keep working, and Hearthvale has two people who only come out at night.
function folkNight(w, n) {
  const ai = n.ai, night = nightK(GAME.profile) > 0.5;
  if (ai.nightOnly) { n.away = !night; return false; }
  if (!ai.nightOff) return false;
  if (!night) { n.away = false; ai.bed = null; return false; }
  if (n.away) return true;
  if (ai.still) { n.away = true; n.say = null; return true; }
  if (!ai.bed) { let best = { x: n.home.x, y: n.home.y }, bd = 1e9; for (const d of townDoors()) { const q = Math.hypot(d.x - n.x, d.y - n.y); if (q < bd) { bd = q; best = d; } } ai.bed = { x: best.x, y: best.y + 10, t: bd / FOLK_DAY.speed * 1500 + 1000 }; }
  const B = ai.bed, dx = B.x - n.x, dy = B.y - n.y, d = Math.hypot(dx, dy), x0 = n.x, y0 = n.y, sp = FOLK_DAY.speed * 16 / 1000;
  return { B, dx, dy, d, x0, y0, sp };
}

;
// ==== js/curios.js ====
'use strict';
// THE CURIO COLLECTOR (Hearthvale, the East End square): every odd find with no other use, the scrolls, keys, stones and trophies from the
// Zenonia 2 goods, has a place in their book. Hand in one of each for gold; coins come at milestones, and a full book earns a top-rank card.
const CURIO = { gold: 300, steps: [[5, 3], [10, 5], [20, 10], [30, 15]], last: 30, cardRank: 8 };
let CURIO_LIST = null;
function curioList() {
  if (CURIO_LIST) return CURIO_LIST;
  const mats = new Set(Object.values(MAT)), made = new Set(CRAFT_LIST[0].map(R => R.out)), byName = new Map();
  for (const it of Z2_GOODS) {
    if (GOODS_USE[it.sub] || mats.has(it.idx) || made.has(it.idx) || craftUses(it.idx)) continue;
    const C = byName.get(it.name); if (C) C.ids.push(it.idx); else byName.set(it.name, { name: it.name, tier: it.tier, ids: [it.idx] });
  }
  return CURIO_LIST = [...byName.values()].sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name));
}
const curioHeld = (pr, C) => C.ids.reduce((n, id) => n + ((pr.goods || {})[id] || 0), 0);
const curioDone = (pr, C) => !!(pr.curios && pr.curios[C.name]);
const curioCount = pr => Object.keys(pr.curios || {}).length;
const curioReady = pr => curioList().some(C => !curioDone(pr, C) && curioHeld(pr, C) > 0);
const curioPay = C => CURIO.gold * (C.tier + 1);
const isCurio = idx => curioList().some(C => C.ids.includes(idx));
// what you can hand in comes first
function curioRows(pr) {
  const rank = C => curioDone(pr, C) ? 2 : curioHeld(pr, C) ? 0 : 1;
  return curioList().slice().sort((a, b) => rank(a) - rank(b)).map(C => { const done = curioDone(pr, C), n = curioHeld(pr, C);
    return { C, icon: ITEM2_BASE + C.ids[0], name: done || n ? C.name : '???', sub: done ? 'In the collection' : n ? `You have ${n}. Hand one in` : 'Not found yet', right: done ? '✔' : `${curioPay(C)} G`, rightCol: done ? '#8fffd0' : n ? '#ffd23f' : '#9a917c', dim: !done && !n }; });
}
function curioMenu() { return { type: 'curio', cur: 0, scroll: 0 }; }
function updateCurio(game, m) {
  const pr = game.profile, rows = curioRows(pr), nav = panelNav(m, rows.length, 0), r = rows[m.cur]; if (nav.back) { game.closeMenu(); return; }
  if (!nav.ok || !r) return; const C = r.C;
  // I4 (batch 5): opened from the Journal's CURIOS tab it is the record only; curios are handed in to the collector in person
  if (m.jnlView && !curioDone(pr, C)) { game.toast(curioHeld(pr, C) ? 'Hand it in to the Curio Collector in town' : 'Find one out in the world first', '#c9c1a8'); return; }
  if (curioDone(pr, C)) { game.toast('That one is already in the collection', '#c9c1a8'); return; }
  const id = C.ids.find(i => (pr.goods || {})[i] > 0); if (id == null) { game.toast('Find one out in the world first', '#c9c1a8'); return; }
  matGive(pr, id, -1); (pr.curios = pr.curios || {})[C.name] = 1; const gold = curioPay(C); pr.gold = (pr.gold || 0) + gold; game.toast(`Collected ${C.name}: +${gold} G`, '#ffd27a');
  const n = curioCount(pr), step = CURIO.steps.find(s => s[0] === n);
  if (step) { pr.coins = (pr.coins || 0) + step[1]; game.toast(`${n} curios! +${step[1]} coins`, '#ffd27a'); }
  if (n === curioList().length) { pr.coins = (pr.coins || 0) + CURIO.last; game.pickup({ kind: 'card', item: makeCard(pick(ZONES[3].mobs.filter(s => D.monsters[s])), CURIO.cardRank) }); game.toast(`The book is full! +${CURIO.last} coins and a rare card`, '#ffd23f'); }
  game.save();
}
function drawCurio(game, m, now) {
  const pr = game.profile, n = curioCount(pr), all = curioList().length, step = CURIO.steps.find(s => s[0] > n);
  panelMenu(m, { title: `CURIOS  ${n} / ${all}`, rows: curioRows(pr), gold: pr.gold || 0, info: step ? `Next: ${step[0]} curios for ${step[1]} coins` : n < all ? 'Fill the book for a rare card' : 'The book is full. Thank you, hunter', keys: m.jnlView ? '↑↓ choose · hand curios in to the Curio Collector in town · Esc close' : '↑↓ choose · Enter hand in · Esc close' }, now);
}

;
// ==== js/farmboard.js ====
'use strict';
// THE FARM BOARD: the same iron frame and slate pages as the partner screens. The left page is your farm at a glance (level, XP, the watering can, the Blessing);
// the right page has three tabs: FARM (today's order and the next plot), SKILLS (what your Farm Points buy) and BUILD (the farmyard).
const FB = { fieldRows: [['wheat', 'wheat', 'carrot'], ['tomato', 'berry', 'lettuce'], ['pumpkin', 'carrot', 'wheat']], theme: '#4a9a58', tabs: ['FARM', 'SKILLS', 'BUILD', 'VEHICLES'], tabCol: ['#ffd27a', '#b8ff8a', '#8fd8ff', '#ff9a7a'], tile: { w: 165, h: 34, gap: 3 } };
// (2026-11-20, the user: "vehicle tab doesnt fit in farm board": the partner screens' PU_TAB is spaced for three tabs, so the
// fourth ran past the frame; the Farm Board spreads its four evenly over the right page)
const FB_TAB = i => { const n = FB.tabs.length, w = (PU_R.w - 8) / n - 4; return { x: PU_R.x + 4 + i * (w + 4), y: PU.y - 19, w, h: 19 }; };
const FARM_KEYS = Object.keys(FARM_SKILLS);
// (2026-12-20, farm idea 4) GATHER ALL RIPE: at a Farm Board, H (or the green button on the left page) harvests every ripe crop of
// that board's own field at once, the way Auto Harvest does (one summed-up message; Auto Seed still replants)
const fbOrdArrow = r => { const C = fbFarmCard(0); return { x: r ? C.x + 130 : C.x + 80, y: C.y + 84, w: 18, h: 14 }; };
const fbGatherBtn = () => ({ x: PU_L.x + 12, y: PU_L.y + 242, w: PU_L.w - 24, h: 15 });
const fbRipeHere = (pr, town) => farmPlots().map((c, i) => i).filter(i => farmPlots()[i].town === (town ?? null) && !plotLocked(pr, i) && plotOpen(pr, i) && pr.farm && pr.farm[i] && pr.farm[i].crop && CROPS[pr.farm[i].crop] && plotProgress(pr.farm[i], pr) >= 1);
function fbGather(game, m) {
  const pr = game.profile, L = fbRipeHere(pr, m.town); if (!L.length) { game.toast('Nothing is ripe in this field yet', '#c9c1a8'); return; }
  const got = {}; for (const i of L) { const crop = pr.farm[i].crop; got[crop] = (got[crop] || 0) + harvestPlot(game, i, true); }
  game.toast(`Gathered ${L.length} plot${L.length > 1 ? 's' : ''}: ${Object.entries(got).map(([k, v]) => `${v} × ${ITEMS[k].name}`).join(', ')}`, '#8fffb0');
  farmNoteFlush(game); game.save();
}
function farmMenu(town = null) { return { type: 'farm', tab: 0, cur: 0, town }; }
const fbCount = m => m.tab === 0 ? 2 : m.tab === 1 ? FARM_KEYS.length : m.tab === 3 ? VEHICLE_MODELS.length : YARD_KEYS.length;   // (VEHICLES: vehicles.js)
const fbFarmCard = i => i ? { x: PU_R.x + 12, y: PU_R.y + 172, w: PU_R.w - 24, h: 66 } : { x: PU_R.x + 12, y: PU_R.y + 34, w: PU_R.w - 24, h: 130 };
// (2026-12-09, the user: "farm skills repeat and need better ones add auto seed etc"): eight farming skills in four rows, then the
// two HOME skills (FARM_SKILLS[k].home, listed last) on their own row under a HOME heading, then the Now / Next box
const fbSkill = i => { const home = !!FARM_SKILLS[FARM_KEYS[i]].home, j = home ? i - FARM_KEYS.findIndex(k => FARM_SKILLS[k].home) : i;
  return { x: PU_R.x + 12 + (j % 2) * (FB.tile.w + 6), y: home ? PU_R.y + 187 + Math.floor(j / 2) * (FB.tile.h + FB.tile.gap) : PU_R.y + 25 + Math.floor(j / 2) * (FB.tile.h + FB.tile.gap), w: FB.tile.w, h: FB.tile.h }; };
// Auto Seed's KEEP 1 switch (free, any level): a small chip on its tile; K also flips it while Auto Seed is chosen
// (2026-12-19, tester fixes: with Large text on a phone "KEEP 1 OFF" ran out of its chip) the chip grows to fit its longest label
const fbKeep = () => { const R = fbSkill(FARM_KEYS.indexOf('seed')), w = Math.max(48, textW('KEEP 1 OFF', 7) + 5); return { x: R.x + R.w - 4 - w, y: R.y + R.h - 13, w, h: 10 }; };
function fbKeepToggle(game) {
  const F = farmer(game.profile); F.keepSeed = !F.keepSeed; game.save();
  game.toast(F.keepSeed ? 'Auto Seed keeps your last seed of each kind' : 'Auto Seed may use your last seed', '#b8ff8a');
}
// (2026-12-19, tester: "auto seed can't be turned off") Auto Seed's own ON/OFF switch, left of KEEP 1 (free, any level; O also
// flips it while Auto Seed is chosen). Saved as F.autoSeedOff: a save without it keeps Auto Seed on, as before.
// It reads AUTO ON / AUTO OFF; where that would run into the level marks (Large text) it is just ON / OFF.
const fbAuto = () => {
  const K = fbKeep(), R = fbSkill(FARM_KEYS.indexOf('seed')), long = K.x - 4 - (R.x + 63) >= textW('AUTO OFF', 7) + 5, w = long ? Math.max(44, textW('AUTO OFF', 7) + 5) : textW('OFF', 7) + 8;
  return { x: K.x - 4 - w, y: K.y, w, h: K.h, long };
};
function fbAutoToggle(game) {
  const F = farmer(game.profile); F.autoSeedOff = !F.autoSeedOff; game.save();
  game.toast(F.autoSeedOff ? 'Auto Seed is OFF: harvested plots stay empty for you to plant' : 'Auto Seed is ON: harvested plots are replanted from your bag', '#b8ff8a');
}
const fbYard = i => ({ x: PU_R.x + 12, y: PU_R.y + 36 + i * 58, w: PU_R.w - 24, h: 52 });
const fbRect = (m, i) => m.tab === 0 ? fbFarmCard(i) : m.tab === 1 ? fbSkill(i) : m.tab === 3 ? vehRow(i) : fbYard(i);
function fbAct(game, m) {
  const pr = game.profile, F = farmer(pr);
  if (m.tab === 0) { if (m.cur === 0) deliverOrder(game); else plotBuy(game, m.town ?? null); return; }
  if (m.tab === 2) { yardBuild(game, YARD_KEYS[m.cur], m.town ?? null); return; }
  if (m.tab === 3) { vehAct(game, m); return; }
  const key = FARM_KEYS[m.cur], S = FARM_SKILLS[key], cost = farmSkCost(key, F.sk[key]);
  if (F.sk[key] >= S.max) { game.toast(`${S.name} is already maxed`, '#c9c1a8'); return; }
  if (F.pts <= 0) { game.toast('No farming points — farm more to reach the next Farm Level', '#ff8a8a'); return; }
  if (F.pts < cost) { game.toast(`${S.name} needs ${cost} Farm Points — you have ${F.pts}`, '#ff8a8a'); return; }
  // growth so far counts at the old speed
  if (key === 'thumb') for (const P of farmOf(pr)) if (P && P.crop) settlePlot(P, pr);
  F.pts -= cost; F.sk[key]++; if (key === 'can') F.water++;
  if (key === 'sprink') F.sprinkAt = 0;
  if (key === 'hound') adoptPet(game);   // the dog arrives at once
  game.save(); game.toast(`${S.name} → ${F.sk[key]} · ${S.desc(F.sk[key])}`, '#b8ff8a');
}
function updateFarmMenu(game, m) {
  const k = navInput(), tabTo = t => { m.tab = (t + FB.tabs.length) % FB.tabs.length; m.cur = 0; }; if (k.back) { game.closeMenu(); return; }
  if (hit('Tab') || hit('KeyE')) tabTo(m.tab + 1); if (hit('KeyQ')) tabTo(m.tab - 1); FB.tabs.forEach((_, i) => { const B = FB_TAB(i); if (clicked(B.x, PU.y - 19, B.w, 20)) tabTo(i); });
  const n = fbCount(m), cols = m.tab === 1 ? 2 : 1;
  if (k.u) m.cur = (m.cur + n - cols) % n; if (k.d) m.cur = (m.cur + cols) % n; if (cols > 1 && k.l) m.cur = (m.cur + n - 1) % n; if (cols > 1 && k.r) m.cur = (m.cur + 1) % n;
  for (let i = 0; i < n; i++) { const R = fbRect(m, i); if (clicked(R.x, R.y, R.w, R.h)) { if (m.cur === i) k.ok = true; m.cur = i; } }
  if (m.tab === 3) vehCustom(game, m, k);   // paint and tint (vehicles.js)
  if (m.tab === 0 && m.cur === 0 && (k.l || k.r)) { const F = farmer(game.profile); farmOrder(game.profile); F.oi = (F.oi + (k.r ? 1 : F.orders.length - 1)) % F.orders.length; farmOrder(game.profile); }
  if (m.tab === 0) for (const [d, A] of [[-1, fbOrdArrow(0)], [1, fbOrdArrow(1)]]) if (clicked(A.x, A.y, A.w, A.h)) { const F = farmer(game.profile); farmOrder(game.profile); F.oi = (F.oi + d + F.orders.length) % F.orders.length; farmOrder(game.profile); m.cur = 0; return; }
  if (m.tab !== 3) { const G = fbGatherBtn(); if (hit('KeyH') || (fbRipeHere(game.profile, m.town).length && clicked(G.x, G.y, G.w, G.h))) { fbGather(game, m); return; } }
  if (m.tab === 1) { const K = fbKeep(); if (clicked(K.x, K.y, K.w, K.h) || (FARM_KEYS[m.cur] === 'seed' && hit('KeyK'))) { fbKeepToggle(game); return; } }
  // (2026-12-19, tester) the AUTO ON/OFF chip: a click or tap, or O while Auto Seed is chosen
  if (m.tab === 1) { const A = fbAuto(); if (clicked(A.x, A.y, A.w, A.h) || (FARM_KEYS[m.cur] === 'seed' && hit('KeyO'))) { fbAutoToggle(game); return; } }
  if (k.ok) fbAct(game, m);
}
// a framed card, gold-edged when it is the one chosen
function fbCard(R, sel, lit) {
  const g = ctx.createLinearGradient(0, R.y, 0, R.y + R.h); g.addColorStop(0, sel ? '#3f5a48' : '#34405a'); g.addColorStop(0.55, sel ? '#27382e' : '#3c2819'); g.addColorStop(1, '#1f140d'); ctx.fillStyle = g; rrect(ctx, R.x, R.y, R.w, R.h, 5); ctx.fill();
  ctx.save(); rrect(ctx, R.x, R.y, R.w, R.h, 5); ctx.clip(); ctx.fillStyle = lit || '#563924'; ctx.fillRect(R.x, R.y, 3, R.h); ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(R.x, R.y, R.w, 1.5); ctx.restore();
  ctx.strokeStyle = sel ? '#ffd860' : goldFrameGrad(R.y, R.h); ctx.lineWidth = sel ? 1.5 : 0.9; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 5); ctx.stroke();
}
function fbSocket(x, y, r, col, lit) { puSocket(x, y, r, '', col, lit, false); }
function fbChip(x, y, w, ic, v, col) { ctx.fillStyle = 'rgba(22,15,9,0.82)'; rrect(ctx, x, y, w, 17, 3); ctx.fill(); ctx.strokeStyle = '#563924'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.4, y + 0.4, w - 0.8, 16.2, 3); ctx.stroke(); if (typeof ic === 'number') iconCentered('items', ic, x + 10, y + 8.5, 12); else text(ic, x + 10, y + 8.5, col, 8); petInk(v, x + 20, y + 8.5, col, 8.5, 'left'); }
function drawFarmMenu(game, m, now) {
  const pr = game.profile, F = farmer(pr), sh = puShades({ col: FB.theme }), need = farmXpNeed(F.lv), cap = canCap(pr), town = m.town == null ? 'HEARTHVALE' : OUTPOST_TOWNS[m.town].name.toUpperCase();
  ctx.fillStyle = 'rgba(8,6,14,0.78)'; ctx.fillRect(0, 0, VW, VH); goldTitle('FARM BOARD', VW / 2, 12, 15, now);
  FB.tabs.forEach((t, i) => {
    const B = FB_TAB(i), on = m.tab === i, ty = PU.y - (on ? 19 : 15), c = FB.tabCol[i];
    ctx.save(); ctx.shadowColor = on ? hexA(c, 0.7) : 'rgba(0,0,0,0.55)'; ctx.shadowBlur = (on ? 6 : 3) * RES; const tg = ctx.createLinearGradient(0, ty, 0, ty + 22); tg.addColorStop(0, on ? '#4a5670' : '#422c1c'); tg.addColorStop(1, on ? '#3a2618' : '#24180f'); ctx.fillStyle = tg; rrect(ctx, B.x, ty, B.w, 24, 4); ctx.fill(); ctx.restore();
    ctx.fillStyle = on ? c : mixCol(c, '#000000', 0.45); ctx.fillRect(B.x + 3, ty + 2, B.w - 6, on ? 2.4 : 1.6); ctx.strokeStyle = on ? '#ffd860' : '#5a6478'; ctx.lineWidth = on ? 1.2 : 0.9; rrect(ctx, B.x + 0.5, ty + 0.5, B.w - 1, 23, 4); ctx.stroke();
    text(i === 1 && F.pts ? `SKILLS (${F.pts})` : t, B.x + B.w / 2, ty + 10, on ? '#ffffff' : '#9aa4b8', 8);
  });
  drawIronFrame(PU, sh.plate[0], sh.plate[1]); drawSlatePage(PU_L, sh.page[0], sh.page[1]); drawSlatePage(PU_R, sh.page[0], sh.page[1]);
  const hg = ctx.createLinearGradient(242, 0, 250, 0); hg.addColorStop(0, '#563924'); hg.addColorStop(0.5, '#9aa4b8'); hg.addColorStop(1, '#563924'); ctx.fillStyle = hg; ctx.fillRect(243, PU_L.y + 2, 6, PU_L.h - 4);
  if (m.tab === 3) { drawVehicleTab(game, m, now); return; }   // the garage (vehicles.js)
  // left page: a little field under the sky, with the Farm Level on a gold medal
  const A = { x: PU_L.x + 8, y: PU_L.y + 8, w: PU_L.w - 16, h: 112 }, cx = PU_L.x + PU_L.w / 2, my = A.y + 46;
  ctx.save(); rrect(ctx, A.x, A.y, A.w, A.h, 5); ctx.clip();
  const sky = ctx.createLinearGradient(0, A.y, 0, A.y + A.h); sky.addColorStop(0, '#6ab8e0'); sky.addColorStop(0.62, '#d8eeb0'); sky.addColorStop(0.64, '#5aa048'); sky.addColorStop(1, '#2a5a2a'); ctx.fillStyle = sky; ctx.fillRect(A.x, A.y, A.w, A.h);
  ctx.fillStyle = 'rgba(255,240,170,0.9)'; ctx.beginPath(); ctx.arc(A.x + 30, A.y + 24, 9, 0, Math.PI * 2); ctx.fill();
  // (2026-11-20, the user: "i dont know what those are change it to something that represents farming": the little coloured
  // bars are now the game's own crop icons, three rows of them growing in furrows of tilled soil, nodding in the breeze)
  // (2026-12-20, farm idea 17) the more Green Thumb you have learned, the fuller the little field: 5 crops a row, up to 8
  { const rows = FB.fieldRows, n = 5 + Math.floor((F.sk.thumb || 0) * 3 / 10), step = (A.w - 8) / n;
    for (let r = 0; r < rows.length; r++) {
      const y = A.y + 80 + r * 12; ctx.fillStyle = '#5a3a1e'; ctx.fillRect(A.x + 2, y + 4, A.w - 4, 4); ctx.fillStyle = '#7a5230'; ctx.fillRect(A.x + 2, y + 4, A.w - 4, 1);
      ctx.save(); ctx.imageSmoothingEnabled = false;
      for (let i = 0; i < n; i++) { const crop = rows[r][i % rows[r].length], bob = Math.round(Math.sin(now / 800 + i * 0.9 + r * 1.7)); if (ITEMS[crop]) iconCentered('items', itemIcon(crop), A.x + 4 + step * (i + 0.5) + (r % 2) * step * 0.25, y - 1 + bob, 13); }
      ctx.restore();
    } }
  ctx.restore(); ctx.strokeStyle = goldFrameGrad(A.y, A.h); ctx.lineWidth = 1.2; rrect(ctx, A.x + 0.6, A.y + 0.6, A.w - 1.2, A.h - 1.2, 5); ctx.stroke();
  ctx.fillStyle = 'rgba(22,15,9,0.92)'; ctx.beginPath(); ctx.arc(cx, my, 30, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#422c1c'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, my, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#8fffb0'; ctx.beginPath(); ctx.arc(cx, my, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, F.xp / need)); ctx.stroke(); ctx.strokeStyle = goldFrameGrad(my - 30, 60); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(cx, my, 30, 0, Math.PI * 2); ctx.stroke();
  petInk('FARM LV', cx, my - 11, '#9aa4b8', 7, 'center', false); goldTitle(String(F.lv), cx, my + 6, 18, now);
  const Nm = { x: PU_L.x + 14, y: PU_L.y + 124, w: PU_L.w - 28, h: 20 }, ng = ctx.createLinearGradient(0, Nm.y, 0, Nm.y + Nm.h); ng.addColorStop(0, '#3a2a14'); ng.addColorStop(1, '#17100a'); ctx.fillStyle = ng; rrect(ctx, Nm.x, Nm.y, Nm.w, Nm.h, 4); ctx.fill(); ctx.strokeStyle = goldFrameGrad(Nm.y, Nm.h); ctx.lineWidth = 1; rrect(ctx, Nm.x + 0.5, Nm.y + 0.5, Nm.w - 1, Nm.h - 1, 4); ctx.stroke(); goldTitle(`${town} FARM`, cx, Nm.y + 10, 9.5, now);
  const bx = PU_L.x + 12, bw = PU_L.w - 24; puBar(bx, PU_L.y + 150, bw, F.xp / need, '#8fffb0', '★', `Farm XP ${F.xp} / ${need}`); puBar(bx, PU_L.y + 165, bw, F.water / cap, '#58b8e8', '💧', `Watering can ${F.water} / ${cap}`);
  fbChip(bx, PU_L.y + 182, bw, '✦', F.pts ? `${F.pts} Farm Point${F.pts === 1 ? '' : 's'} to spend` : 'No Farm Points right now', F.pts ? '#8fffb0' : '#9aa4b8');
  const bless = blessingText(F.lv).split(': ')[1] || ''; ctx.fillStyle = 'rgba(70,50,12,0.5)'; rrect(ctx, bx, PU_L.y + 203, bw, 36, 4); ctx.fill(); ctx.strokeStyle = goldFrameGrad(PU_L.y + 203, 36); ctx.lineWidth = 0.9; rrect(ctx, bx + 0.5, PU_L.y + 203.5, bw - 1, 35, 4); ctx.stroke();
  petInk("Farmer's Blessing", cx, PU_L.y + 214, '#ffd27a', 8, 'center'); petInk(bless, cx, PU_L.y + 229, '#f0e6d2', 8, 'center', false);
  // this board's field at a glance (2026-12-21: only its own plots): ripe, dry and growing, with its Full Field bonus
  const ft = m.town ?? null, ff = fullField(pr, ft);
  let rp = 0, dr = 0, gr = 0; plotsOf(ft).forEach(i => { const P = (pr.farm || [])[i]; if (!P || !P.crop) return; if (plotProgress(P, pr) >= 1) rp++; else if (plotWet(P)) gr++; else dr++; });
  const rh = fbRipeHere(pr, m.town).length;
  if (rh) { const G = fbGatherBtn(); popupButton({ ...G, label: `GATHER ${rh} RIPE  [H]`, primary: true, col: '#8fffb0' }, now); }
  else if (rp + dr + gr) petInk(`Field: ${rp} ripe · ${dr} dry · ${gr} growing${ff ? ' · Full +30%' : ''}`, cx, PU_L.y + 250, dr ? '#ffd27a' : rp ? '#8fffb0' : '#c8e8a0', 7.5, 'center', false);
  else petInk(ff ? 'FULL FIELD: +30% growth' : `Plant ${fullNeed(ft)} plots for a Full Field bonus`, cx, PU_L.y + 250, ff ? '#8fffb0' : '#b8ae96', 7.5, 'center', false);
  petInk('Tab: next page · Esc: close', cx, PU_L.y + PU_L.h - 12, '#9aa4b8', 7.5, 'center', false);
  // right page
  const O = farmOrder(pr), have = (pr.items || {})[O.crop] || 0, ready = have >= O.n, midR = PU_R.x + PU_R.w / 2;
  if (m.tab === 0) {
    partnerHeading("TODAY'S ORDER", PU_R.y + 18, now);
    const C = fbFarmCard(0); fbCard(C, m.cur === 0, ready ? '#8fffb0' : '#ffb060'); fbSocket(C.x + 40, C.y + 44, 28, ready ? '#8fffb0' : '#ffd27a', true); iconCentered('items', itemIcon(O.crop), C.x + 40, C.y + 44, 34);
    goldTitle(`${O.n} × ${ITEMS[O.crop].name.toUpperCase()}`, C.x + 196, C.y + 18, 12, now); puBar(C.x + 82, C.y + 32, C.w - 96, have / O.n, ready ? '#8fffb0' : '#ffb060', '✓', `You have ${have} of ${O.n}`);
    { const F2 = farmer(pr), A0 = fbOrdArrow(0), A1 = fbOrdArrow(1); text('◀', A0.x + 9, A0.y + 7, '#ffd27a', 8); text('▶', A1.x + 9, A1.y + 7, '#ffd27a', 8); text(`Order ${F2.oi + 1}/${F2.orders.length}`, (A0.x + A1.x) / 2 + 9, A0.y + 7, '#f0e6d2', 7);
      petInk(`Today ${ordersToday(F2)}/3 · all 3: +${ORDER3.gold} G`, A1.x + 24, A0.y + 7, ordersToday(F2) >= 3 ? '#8fffb0' : '#9aa4b8', 7, 'left', false); }
    fbChip(C.x + 82, C.y + 50, 80, 200021, `${O.gold} G`, '#ffd23f'); fbChip(C.x + 166, C.y + 50, 62, '●', `${O.coins} coin${O.coins > 1 ? 's' : ''}`, '#ffe08a'); fbChip(C.x + 232, C.y + 50, 84, '★', `${O.xp} Farm XP`, '#8fffb0');
    popupButton({ x: C.x + C.w / 2 - 80, y: C.y + 98, w: 160, h: 22, label: ready ? 'DELIVER [Enter]' : `NEED ${O.n - have} MORE`, primary: ready, col: '#ffc07a' }, now);
    const P = plotRow(pr, m.town ?? null), D = fbFarmCard(1); fbCard(D, m.cur === 1, '#ffd27a'); fbSocket(D.x + 32, D.y + 33, 20, '#ffd27a', true); if (P.draw) P.draw(D.x + 32, D.y + 33); else if (P.icon != null) iconCentered('items', P.icon, D.x + 32, D.y + 33, 26);
    petInk(P.name, D.x + 60, D.y + 20, P.col || '#f0e6d2', 9.5, 'left'); petInk(P.sub || '', D.x + 60, D.y + 38, '#c8d0e0', 8, 'left', false); if (P.right) text(P.right, D.x + D.w - 12, D.y + 20, P.rightCol || '#ffd23f', 10, 'right');
    // (2026-12-20, farm ideas 8 and 11) your seed bag, in the order card's free band, and the hoe you farm with, at the foot
    { const S = seedIds(pr).slice(0, 7); petInk(S.length ? 'Seeds:' : 'Seeds: none · the Grocer sells them', C.x + 82, C.y + 76, '#9aa4b8', 7, 'left', false);
      ctx.save(); ctx.imageSmoothingEnabled = false; S.forEach((id, j) => { const sx = C.x + 118 + j * 30; iconCentered('items', itemIcon(id), sx, C.y + 76, 12); text(String(itemCount(pr, id)), sx + 8, C.y + 78, '#f0e6d2', 7, 'left'); }); ctx.restore(); }
    { const H = CRAFT.hoe.find(([r]) => matHave(pr, r) > 0); petInk(H ? `Hoe: ${matName(H[0])} · ${Math.round(H[1] * 100)}% chance of one more crop` : 'No hoe yet: craft one at the Workshop for more crops', midR, PU_R.y + 270, H ? '#c8e8a0' : '#9aa4b8', 7, 'center', false); }
    petInk(typeof marketCrop === 'function' ? `Market today: ${ITEMS[marketCrop()].name} sells for double at the Grocer` : 'Plant, water, harvest and tend animals for Farm XP', midR, PU_R.y + 256, typeof marketCrop === 'function' ? '#ffd27a' : '#9aa4b8', 7.5, 'center', false);
  } else if (m.tab === 1) {
    partnerHeading('FARM SKILLS', PU_R.y + 13, now);
    { const hy = PU_R.y + 180, hw = textW('HOME', 8) / 2 + 10; ctx.fillStyle = '#7a5a34'; ctx.fillRect(PU_R.x + 16, hy, midR - hw - PU_R.x - 16, 1); ctx.fillRect(midR + hw, hy, PU_R.x + PU_R.w - 16 - midR - hw, 1); petInk('HOME', midR, hy, '#ffd27a', 8, 'center'); }
    FARM_KEYS.forEach((k, i) => {
      const S = FARM_SKILLS[k], l = F.sk[k], R = fbSkill(i), max = l >= S.max, on = m.cur === i, cost = farmSkCost(k, l), cy = R.y + R.h / 2;
      fbCard(R, on, max ? '#ffd23f' : l ? '#8fffb0' : '#563924'); fbSocket(R.x + 19, cy, 13, max ? '#ffd23f' : '#8fffb0', l > 0);
      if (S.npc) npcRow(S.npc)(R.x + 19, cy); else iconCentered('items', homeIcon(S.icon), R.x + 19, cy, 16);
      petInk(S.name, R.x + 38, R.y + 10, on ? '#ffffff' : '#e0e6f0', 8.5, 'left');
      const w = Math.min(10, (R.w - 50) / S.max - 2); for (let p = 0; p < S.max; p++) { ctx.fillStyle = p < l ? (max ? '#ffd23f' : '#8fffb0') : 'rgba(0,0,0,0.55)'; ctx.fillRect(R.x + 38 + p * (w + 2), R.y + 20, w, 6); ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 0.5; ctx.strokeRect(R.x + 38.25 + p * (w + 2), R.y + 20.25, w - 0.5, 5.5); }
      if (!max) { const ok = F.pts >= cost; ctx.fillStyle = ok ? '#2a6a3a' : 'rgba(0,0,0,0.5)'; rrect(ctx, R.x + R.w - 27, R.y + 4, 23, 11, 3); ctx.fill(); text(`${cost} pt`, R.x + R.w - 15.5, R.y + 9.5, ok ? '#d8ffd8' : '#9aa4b8', 7); }
      if (k === 'seed') { const K = fbKeep(), kon = !!F.keepSeed; ctx.fillStyle = kon ? '#24505e' : 'rgba(0,0,0,0.55)'; rrect(ctx, K.x, K.y, K.w, K.h, 3); ctx.fill(); ctx.strokeStyle = kon ? '#8fd8ff' : '#563924'; ctx.lineWidth = 0.7; rrect(ctx, K.x + 0.4, K.y + 0.4, K.w - 0.8, K.h - 0.8, 3); ctx.stroke(); text(`KEEP 1 ${kon ? 'ON' : 'OFF'}`, K.x + K.w / 2, K.y + K.h / 2 + 0.5, kon ? '#d8f4ff' : '#b8ae96', 7); }
      // (2026-12-19, tester) Auto Seed's ON/OFF switch, the same chip look: green when on
      if (k === 'seed') { const A = fbAuto(), aon = !F.autoSeedOff; ctx.fillStyle = aon ? '#2a6a3a' : 'rgba(0,0,0,0.55)'; rrect(ctx, A.x, A.y, A.w, A.h, 3); ctx.fill(); ctx.strokeStyle = aon ? '#8fffb0' : '#a05a4a'; ctx.lineWidth = 0.7; rrect(ctx, A.x + 0.4, A.y + 0.4, A.w - 0.8, A.h - 0.8, 3); ctx.stroke(); text(`${A.long ? 'AUTO ' : ''}${aon ? 'ON' : 'OFF'}`, A.x + A.w / 2, A.y + A.h / 2 + 0.5, aon ? '#d8ffd8' : '#ffb8a8', 7); }
    });
    const key = FARM_KEYS[m.cur], S = FARM_SKILLS[key], l = F.sk[key], max = l >= S.max, cost = farmSkCost(key, l), X = PU_R.x + 12, Y = PU_R.y + 226, W = PU_R.w - 24;
    ctx.fillStyle = 'rgba(22,15,9,0.72)'; rrect(ctx, X, Y, W, 41, 5); ctx.fill(); ctx.strokeStyle = '#563924'; ctx.lineWidth = 0.8; rrect(ctx, X + 0.5, Y + 0.5, W - 1, 40, 5); ctx.stroke();
    const how = max ? 'Fully learned' : F.pts >= cost ? `Enter: spend ${cost} point${cost > 1 ? 's' : ''}` : `Needs ${cost} Farm Point${cost > 1 ? 's' : ''}: level up your farm`;
    petInk(`Now: ${key === 'seed' && l && F.autoSeedOff ? 'switched OFF, harvested plots stay empty' : S.desc(l)}`.slice(0, 66), X + 7, Y + 11, '#d8d8e0', 7, 'left', false); if (!max) petInk(`Next: ${S.desc(l + 1)}`.slice(0, 66), X + 7, Y + 23, '#8fffb0', 7, 'left', false);
    // (2026-12-19, tester) Auto Seed's hint names both of its switches
    petInk(key === 'seed' ? `${how} · O: Auto Seed ${F.autoSeedOff ? 'OFF' : 'ON'} · K: keep 1 ${F.keepSeed ? 'ON' : 'OFF'}` : how, X + 7, Y + 34, '#9aa4b8', 7, 'left', false);
  } else {
    partnerHeading(m.town == null ? 'THE FARMYARD' : `THE ${OUTPOSTS[m.town].name.toUpperCase()} FARMYARD`, PU_R.y + 18, now);
    yardRows(pr, m.town ?? null).forEach((r, i) => {
      const R = fbYard(i), id = YARD_KEYS[i], has = r.has, B = YARD.builds[id], can = r.can; fbCard(R, m.cur === i, has ? '#ffd23f' : can ? '#8fffb0' : '#563924'); fbSocket(R.x + 28, R.y + R.h / 2, 19, has ? '#ffd23f' : '#8fd8ff', has); r.draw(R.x + 28, R.y + R.h / 2);
      petInk(B.name, R.x + 56, R.y + 16, m.cur === i ? '#ffffff' : '#e0e6f0', 10, 'left'); petInk(B.desc, R.x + 56, R.y + 29, '#c8d0e0', 7.5, 'left', false); petInk(has ? 'Built: working for this farm' : r.sale ? `Buy the house in ${OUTPOSTS[m.town].name} first` : `Needs Farm Level ${B.lv}`, R.x + 56, R.y + 41, has ? '#ffd23f' : !r.sale && F.lv >= B.lv ? '#8fffb0' : '#ff9a8a', 7.5, 'left', false); text(r.right, R.x + R.w - 12, R.y + R.h / 2, r.rightCol, 10, 'right');
    });
  }
}

;
// ==== js/relichall.js ====
'use strict';
// THE RELIC HALL'S TWO RITES. RESONANCE: relics of one type on the pedestals power each other: 2, 4 and 6 of a type each give a stronger passive, and six
// different types give Harmony. Pedestals that match are joined to the circle by lines of light, and the circle takes their colour.
// THE RITUAL: stand on the circle and offer three spare relics (none on a pedestal). They fuse into one relic a rank above their average, of the type most of them were.
const RESO = { steps: [[2, 1], [4, 3], [6, 5]],
  types: { atk: { name: 'Ember Resonance', id: 'brutal', col: '#ff7a3a' }, def: { name: 'Titan Resonance', id: 'hide', col: '#b8c8ff' }, hp: { name: 'Bloom Resonance', id: 'regen', col: '#7aea8a' }, mp: { name: 'Prism Resonance', id: 'mana', col: '#6ac8ff' }, spd: { name: 'Feather Resonance', id: 'swift', col: '#8fffd0' }, crit: { name: 'Eye Resonance', id: 'crit', col: '#ffd23f' } },
  harmony: { name: 'Harmony', id: 'barrier', col: '#ffffff', tier: 3 } };
const RITE = { need: 3, mul: { guardian: 2.2, hole: 1.6 }, forge: 1700, reveal: 700, r: 34, col: '#ffd27a' };
const relicOn = pr => (pr.pedestals || []).map(id => id && (pr.relics || []).find(x => x.uid === id)).filter(Boolean);
function resonanceOf(pr) {
  const n = {}, on = relicOn(pr); for (const r of on) n[r.type] = (n[r.type] || 0) + 1;
  const out = [];
  for (const t in n) { const step = RESO.steps.filter(s => n[t] >= s[0]).pop(); if (step) out.push({ type: t, n: n[t], tier: step[1], ...RESO.types[t] }); }
  if (Object.keys(n).length >= PEDESTALS) out.push({ type: 'all', n: PEDESTALS, tier: RESO.harmony.tier, ...RESO.harmony });
  return out.sort((a, b) => b.n - a.n);
}
const relicPassives = pr => resonanceOf(pr).map(R => ({ id: R.id, tier: R.tier, mul: 1, trait: null }));
const resoText = R => `${PASSIVES[R.id].name} ${PASSIVES[R.id].fmt(passiveValue(R.id, R.tier))}`;
// what three relics become
function riteResult(list) {
  const n = {}; for (const r of list) n[r.type] = (n[r.type] || 0) + 1;
  const type = Object.keys(n).sort((a, b) => n[b] - n[a])[0], tier = Math.min(9, Math.floor(list.reduce((s, r) => s + r.tier, 0) / list.length) + 1), mul = Math.max(1, ...list.map(r => RITE.mul[r.src] || 1)), R = RELIC_TYPES[type];
  return { type, tier, val: Math.max(1, Math.round((tier + 1) * R.per * mul * 10) / 10), src: mul > 1.6 ? 'guardian' : mul > 1 ? 'hole' : 'rite', name: `Forged ${R.name}`, icon: homeIcon(R.icon) };
}
const riteSpare = pr => { const on = new Set((pr.pedestals || []).filter(Boolean)); return (pr.relics || []).filter(r => !on.has(r.uid)).sort((a, b) => a.tier - b.tier); };
// (2026-12-22, raid update item 11: the Ritual made easy, from the mockup the user picked. Numbered steps; the circle with three
// sockets (tap a socket to take its relic back); the spare relics as a grid of big icons with their rank (one tap puts a relic in
// a socket); the relic under the pointer said in full; the result shown before you begin; a big BEGIN button that asks once more.
// The Journal's tab bar no longer sits over it and Q / E no longer leave it: the screen keeps no Journal tag at all.)
const RITE_L = { x: 40, y: 26, w: 560, h: 310, cols: 6, rows: 3, cw: 42, ch: 43, gap: 4 };
const riteCell = i => { const L = RITE_L; return { x: L.x + 262 + (i % L.cols) * (L.cw + L.gap), y: L.y + 67 + Math.floor(i / L.cols) * (L.ch + L.gap), w: L.cw, h: L.ch }; };   // (i counts from the top row shown)
const riteSock = i => { const a = -Math.PI / 2 + i * Math.PI * 2 / 3; return { x: RITE_L.x + 130 + Math.cos(a) * 62, y: RITE_L.y + 134 + Math.sin(a) * 62, r: 17 }; };
const RITE_BEGIN = { x: RITE_L.x + 300, y: RITE_L.y + 258, w: 196, h: 24 };
const RITE_ARROW = { x: RITE_L.x + 539, up: RITE_L.y + 67, dn: RITE_L.y + 184, w: 14, h: 20 };
const riteAskBox = () => { const w = 270, h = 116, y = Math.round(VH / 2 - h / 2); return { x: VW / 2 - w / 2, y, w, h, yes: { x: VW / 2 - 104, y: y + 74, w: 100, h: 20 }, no: { x: VW / 2 + 4, y: y + 74, w: 100, h: 20 } }; };
const inBox = (B, x, y) => x >= B.x && x < B.x + B.w && y >= B.y && y < B.y + B.h;
function riteMenu() {
  const m = { type: 'ritual', cur: 0, scroll: 0, sel: [null, null, null], t: 0, st: 'pick', ask: false, say: null };
  Object.defineProperty(m, 'jnl', { get: () => null, set() {}, enumerable: false });   // (never a Journal screen: no tab bar, Q / E stay put)
  return m;
}
const riteChosen = (pr, m) => m.sel.map(u => u && (pr.relics || []).find(r => r.uid === u)).map(r => r || null);
function riteSay(m, s, col) { m.say = { s, col: col || '#ffe9a8', t: performance.now() }; }
function riteToggle(m, r) {
  const i = m.sel.indexOf(r.uid);
  if (i >= 0) { m.sel[i] = null; m.say = null; return; }
  const free = m.sel.indexOf(null);
  if (free < 0) { riteSay(m, 'All three sockets are full · tap a socket to take one back'); return; }
  m.sel[free] = r.uid; m.say = null;
}
function riteBegin(game, m) {
  const pr = game.profile, list = riteChosen(pr, m).filter(Boolean); if (list.length < RITE.need) return;
  const made = { uid: uid(), ...riteResult(list) }, ids = list.map(r => r.uid);
  m.gone = list; pr.relics = pr.relics.filter(x => !ids.includes(x.uid)); pr.relics.push(made); m.got = made; m.st = 'forge'; m.t = 0;
  game.toast(`The Ritual made ${made.name}: ${RELIC_TYPES[made.type].fmt(made.val)}`, RITE.col); game.save();
}
function updateRitual(game, m, dt) {
  const pr = game.profile;
  if (!Array.isArray(m.sel) || m.sel.length !== RITE.need) m.sel = [null, null, null];
  if (m.st === 'forge') { m.t += dt; if (m.t >= RITE.forge) { m.st = 'done'; m.t = 0; } return; }
  if (m.st === 'done') { m.t += dt; if (m.t > 300 && (hit('Enter', 'Space', 'Escape') || mouse.click)) { mouse.click = false; m.st = 'pick'; m.sel = [null, null, null]; m.cur = 0; m.scroll = 0; m.got = null; m.t = 0; } return; }
  m.t += dt;
  const L = RITE_L, spare = riteSpare(pr), n = spare.length, k = navInput(), full = !m.sel.includes(null);
  m.sel = m.sel.map(u => u && spare.some(r => r.uid === u) ? u : null);
  if (m.ask) {   // BEGIN asked once more: Enter / YES uses the three, Esc / NOT YET goes back to choosing
    const A = riteAskBox();
    if (k.back || clicked(A.no.x, A.no.y, A.no.w, A.no.h)) { m.ask = false; mouse.click = false; return; }
    if (k.ok || clicked(A.yes.x, A.yes.y, A.yes.w, A.yes.h)) { m.ask = false; mouse.click = false; riteBegin(game, m); }
    return;
  }
  if (k.back && m.t > 150) { game.closeMenu(); return; }
  const begin = () => { if (full) m.ask = true; else riteSay(m, `Put ${m.sel.filter(u => !u).length} more relic${m.sel.filter(u => !u).length === 1 ? '' : 's'} in the circle first`); };
  if (!n) m.cur = -1;
  // the keys walk the grid; down from its last row reaches BEGIN, up from BEGIN comes back
  if (m.cur < 0) { if (k.u && n) m.cur = Math.min(n - 1, (m.scroll + L.rows - 1) * L.cols); }
  else {
    if (k.l) m.cur = Math.max(0, m.cur - 1);
    if (k.r) m.cur = Math.min(n - 1, m.cur + 1);
    if (k.u && m.cur >= L.cols) m.cur -= L.cols;
    if (k.d) { if (m.cur + L.cols < n) m.cur += L.cols; else if (Math.floor(m.cur / L.cols) < Math.floor((n - 1) / L.cols)) m.cur = n - 1; else m.cur = -1; }
  }
  m.cur = Math.min(m.cur, n - 1);
  const maxS = Math.max(0, Math.ceil(n / L.cols) - L.rows);
  if (m.cur >= 0) { const row = Math.floor(m.cur / L.cols); m.scroll = Math.max(row - L.rows + 1, Math.min(m.scroll, row)); }
  m.scroll = Math.max(0, Math.min(maxS, m.scroll || 0));
  if (k.ok) { if (m.cur < 0) begin(); else if (spare[m.cur]) riteToggle(m, spare[m.cur]); }
  if (!mouse.click) return;
  // a tap: a relic goes in (or comes out), a socket gives its relic back, the arrows turn the grid, BEGIN asks
  for (let i = 0; i < L.cols * L.rows; i++) { const j = m.scroll * L.cols + i, B = riteCell(i); if (j < n && inBox(B, mouse.x, mouse.y)) { m.cur = j; riteToggle(m, spare[j]); mouse.click = false; return; } }
  for (let i = 0; i < RITE.need; i++) { const S = riteSock(i); if (m.sel[i] && Math.hypot(mouse.x - S.x, mouse.y - S.y) <= S.r + 3) { m.sel[i] = null; m.say = null; mouse.click = false; return; } }
  const A = RITE_ARROW;
  if (maxS && clicked(A.x, A.up, A.w, A.h)) { m.scroll = Math.max(0, m.scroll - 1); m.cur = Math.min(m.cur, n - 1) >= 0 ? m.scroll * L.cols : m.cur; mouse.click = false; return; }
  if (maxS && clicked(A.x, A.dn, A.w, A.h)) { m.scroll = Math.min(maxS, m.scroll + 1); m.cur = m.cur >= 0 ? Math.min(n - 1, m.scroll * L.cols) : m.cur; mouse.click = false; return; }
  if (clicked(RITE_BEGIN.x, RITE_BEGIN.y, RITE_BEGIN.w, RITE_BEGIN.h)) { m.cur = -1; begin(); mouse.click = false; }
}
function riteBox(x, y, w, h, col) {
  ctx.fillStyle = 'rgba(30,20,13,0.94)'; rrect(ctx, x, y, w, h, 5); ctx.fill();
  ctx.strokeStyle = hexA(col || '#e8be64', 0.75); ctx.lineWidth = 0.9; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 5); ctx.stroke();
}
const RITE_SRC = { guardian: ' · from a Guardian', hole: ' · from a black hole', rite: ' · forged' };
function drawRitePick(game, m, now) {
  const pr = game.profile, L = RITE_L, spare = riteSpare(pr), n = spare.length, chosen = riteChosen(pr, m), got = chosen.filter(Boolean), full = got.length === RITE.need;
  ctx.fillStyle = 'rgba(14,8,4,0.8)'; ctx.fillRect(0, 0, VW, VH); zWindow(L.x, L.y, L.w, L.h);
  goldText('THE RITUAL', VW / 2, L.y + 16, 14, { spacing: 2, glow: 'rgba(255,200,80,0.5)' });
  // the three steps: done ones get a tick, the one you are on is lit
  { const S = [['1', 'pick three relics', got.length < RITE.need ? 'on' : 'done'], ['2', 'see what they become', full ? 'on' : 'off'], ['3', 'begin', full ? 'on' : 'off']];
    const ws = S.map(([, s]) => 15 + textW(s, 7.5)), tot = ws.reduce((a, b) => a + b, 0) + 18 * (S.length - 1); let x = VW / 2 - tot / 2; const y = L.y + 33;
    S.forEach(([nb, s, st], i) => {
      const col = st === 'on' ? '#ffe9a8' : st === 'done' ? '#8fffb0' : '#d8cfb8';
      ctx.fillStyle = st === 'on' ? '#5a3a1a' : st === 'done' ? '#1f4628' : 'rgba(40,28,18,0.95)'; ctx.beginPath(); ctx.arc(x + 5, y, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = st === 'on' ? '#ffd27a' : st === 'done' ? '#8fffb0' : 'rgba(201,168,90,0.6)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(x + 5, y, 6, 0, Math.PI * 2); ctx.stroke();
      text(st === 'done' ? '✓' : nb, x + 5, y + 0.4, col, 7);
      text(s, x + 15, y, col, 7.5, 'left'); x += ws[i];
      if (i < S.length - 1) { text('·', x + 9, y, '#c9b48a', 7.5); x += 18; }
    });
  }
  // the circle and its three sockets
  const cx = L.x + 130, cy = L.y + 134;
  ctx.save(); ctx.translate(cx, cy); ctx.strokeStyle = hexA(RITE.col, full ? 0.9 : 0.7); ctx.lineWidth = 1.3;
  for (const r of [78, 64]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
  ctx.rotate(now / 6000); ctx.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI * 2; i ? ctx.lineTo(Math.cos(a) * 64, Math.sin(a) * 64) : ctx.moveTo(64, 0); } ctx.stroke(); ctx.restore();
  if (full) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 60); g.addColorStop(0, hexA(RITE.col, 0.12 + 0.05 * Math.sin(now / 700))); g.addColorStop(1, hexA(RITE.col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, 60, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  for (let i = 0; i < RITE.need; i++) {
    const S = riteSock(i), r = chosen[i], hov = r && Math.hypot(mouse.x - S.x, mouse.y - S.y) <= S.r + 3;
    ctx.fillStyle = 'rgba(20,12,6,0.96)'; ctx.beginPath(); ctx.arc(S.x, S.y, S.r, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.strokeStyle = hov ? '#ff9a8a' : r ? rankColor(r.tier, now) : 'rgba(201,168,90,0.75)'; ctx.lineWidth = r ? 1.5 : 1.1; if (!r) ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.arc(S.x, S.y, S.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    if (r) { iconCentered('items', r.icon, S.x, S.y - 1, 22); text(RANKS[r.tier], S.x, S.y + 11, rankColor(r.tier, now), 7); text('✕', S.x + 13, S.y - 13, '#ff9a8a', 7.5); }
    else text(String(i + 1), S.x, S.y, '#d8cfb8', 9);
  }
  text(`${got.length} / ${RITE.need} chosen`, cx, cy - 5, '#fff4e0', 8.5);
  text(got.length ? 'tap a socket to take it back' : 'tap a relic to put it in', cx, cy + 8, '#e0d6bf', 7);
  // the result, before you begin
  { const x = L.x + 30, y = L.y + 224, w = 200, h = 50; riteBox(x, y, w, h, full ? RITE.col : null);
    if (full) {
      const res = riteResult(got);
      text('THE THREE BECOME', x + w / 2, y + 10, '#ffe9a8', 7);
      text(res.name, x + w / 2, y + 23, rankColor(res.tier, now), 9);
      text(`${RELIC_TYPES[res.type].fmt(res.val)}  ·  rank ${RANKS[res.tier]}`, x + w / 2, y + 37, '#fff4e0', 8);
    } else {
      const left = RITE.need - got.length, cnt = {}; for (const r of got) cnt[r.type] = (cnt[r.type] || 0) + 1;
      text(`ADD ${left} MORE TO SEE THE RESULT`, x + w / 2, y + 11, '#ffe9a8', 7.5);
      let so = got.length ? 'so far: ' + Object.keys(cnt).map(t => `${RELIC_TYPES[t].name} ×${cnt[t]}`).join(' · ') : 'three relics fuse into one';
      if (textW(so, 7) > w - 14) so = `so far: ${got.length} relic${got.length === 1 ? '' : 's'}`;
      text(so, x + w / 2, y + 25, '#e8e2cf', 7);
      const low = Math.min(9, Math.floor(got.reduce((s, r) => s + r.tier, 0) / RITE.need) + 1);
      text(got.length ? `becomes rank ${RANKS[low]} or better` : 'a rank above their average', x + w / 2, y + 38, '#e8e2cf', 7);
    }
  }
  // the spare relics: a grid of big icons with their rank
  text('YOUR SPARE RELICS', L.x + 398, L.y + 49, '#ffe9a8', 8);
  text('(relics on pedestals are kept safe)', L.x + 398, L.y + 59, '#d8cfb8', 7);
  const per = L.cols * L.rows, maxS = Math.max(0, Math.ceil(n / L.cols) - L.rows);
  let hovI = -1;
  for (let i = 0; i < per; i++) {
    const j = (m.scroll || 0) * L.cols + i, r = spare[j]; if (!r) break;
    const B = riteCell(i), on = m.sel.includes(r.uid), cur = j === m.cur, hov = inBox(B, mouse.x, mouse.y); if (hov) hovI = j;
    ctx.fillStyle = on ? 'rgba(255,215,120,0.2)' : hov ? 'rgba(255,215,120,0.1)' : 'rgba(0,0,0,0.32)'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill();
    ctx.strokeStyle = cur ? '#ffd23f' : on ? rankColor(r.tier, now) : hov ? 'rgba(255,215,120,0.7)' : 'rgba(201,168,90,0.42)'; ctx.lineWidth = cur ? 1.6 : 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 4); ctx.stroke();
    iconCentered('items', r.icon, B.x + B.w / 2, B.y + 17, 22); text(RANKS[r.tier], B.x + B.w / 2, B.y + 36, rankColor(r.tier, now), 8);
    if (on) text('✓', B.x + B.w - 7, B.y + 7, '#8fffb0', 8);
  }
  if (!n) { text('No spare relics', L.x + 398, L.y + 120, '#fff4e0', 8.5); text('Guardians, mini bosses and black holes drop them', L.x + 398, L.y + 134, '#d8cfb8', 7); }
  if (maxS) {   // more relics than fit: the grid turns a row at a time
    const A = RITE_ARROW, s = m.scroll || 0;
    for (const [y, ch, can] of [[A.up, '▲', s > 0], [A.dn, '▼', s < maxS]]) {
      ctx.fillStyle = can ? 'rgba(70,50,30,0.9)' : 'rgba(30,20,12,0.6)'; rrect(ctx, A.x, y, A.w, A.h, 3); ctx.fill();
      text(ch, A.x + A.w / 2, y + A.h / 2, can ? '#ffe9a8' : '#8a7a62', 7.5);
    }
    text(`${s + 1}-${Math.min(s + L.rows, Math.ceil(n / L.cols))}`, A.x + A.w / 2, A.up + 58, '#d8cfb8', 7);
    text(`/${Math.ceil(n / L.cols)}`, A.x + A.w / 2, A.up + 68, '#d8cfb8', 7);
  }
  // the relic under the pointer (or the cursor), said in full
  { const x = L.x + 262, y = L.y + 212, w = 272, h = 37, h0 = spare[hovI >= 0 ? hovI : m.cur];
    riteBox(x, y, w, h);
    if (h0) {
      const on = m.sel.includes(h0.uid);
      text(h0.name, x + 10, y + 12, rankColor(h0.tier, now), 8.5, 'left');
      if (on) text('in the circle ✓', x + w - 10, y + 12, '#8fffb0', 7, 'right');
      text(`${relicLine(h0)}${RITE_SRC[h0.src] || ''}`, x + 10, y + 27, '#f0e6d2', 7.5, 'left');
    } else {
      text('BEGIN THE RITUAL', x + 10, y + 12, '#ffe9a8', 8.5, 'left');
      text('The three relics are used up and fuse into one', x + 10, y + 27, '#f0e6d2', 7.5, 'left');
    }
  }
  // BEGIN
  { const B = RITE_BEGIN, left = m.sel.filter(u => !u).length;
    popupButton({ ...B, label: full ? 'BEGIN THE RITUAL' : `BEGIN THE RITUAL  (needs ${left} more)`, col: full ? '#ffd27a' : '#9aa4b8', primary: full }, now);
    if (m.cur < 0) { ctx.strokeStyle = 'rgba(255,233,168,0.95)'; ctx.lineWidth = 1; rrect(ctx, B.x - 2.5, B.y - 2.5, B.w + 5, B.h + 5, 5); ctx.stroke(); }
  }
  // a short word (a full circle, BEGIN too early) in place of the key line for a moment
  const sy = L.y + L.h - 13, say = m.say && performance.now() - m.say.t < 2600 ? m.say : null;
  if (say) { const w = textW(say.s, 7.5) + 20; ctx.fillStyle = 'rgba(40,26,14,0.96)'; rrect(ctx, VW / 2 - w / 2, sy - 7, w, 14, 7); ctx.fill(); ctx.strokeStyle = hexA(say.col, 0.7); ctx.lineWidth = 0.8; rrect(ctx, VW / 2 - w / 2 + 0.4, sy - 6.6, w - 0.8, 13.2, 7); ctx.stroke(); text(say.s, VW / 2, sy, say.col, 7.5); }
  else text('tap or Enter: put a relic in · tap a socket to take it back · ↓ to BEGIN · Esc close', VW / 2, sy, '#d8cfb8', 7);
  // BEGIN asks once more
  if (m.ask) {
    const A = riteAskBox(), res = full && riteResult(got);
    ctx.fillStyle = 'rgba(6,4,10,0.6)'; ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = 'rgba(30,20,13,0.98)'; rrect(ctx, A.x, A.y, A.w, A.h, 6); ctx.fill();
    ctx.strokeStyle = goldFrameGrad(A.y, A.h); ctx.lineWidth = 1.2; rrect(ctx, A.x + 0.5, A.y + 0.5, A.w - 1, A.h - 1, 6); ctx.stroke();
    goldText('BEGIN THE RITUAL?', VW / 2, A.y + 14, 11, { spacing: 1 });
    text('These three are used up for good:', VW / 2, A.y + 29, '#fff4e0', 7.5);
    got.forEach((r, i) => { const x = VW / 2 + (i - 1) * 34; iconCentered('items', r.icon, x, A.y + 45, 18); text(RANKS[r.tier], x + 12, A.y + 51, rankColor(r.tier, now), 7); });
    if (res) text(`They become ${res.name} · ${RELIC_TYPES[res.type].fmt(res.val)} · rank ${RANKS[res.tier]}`, VW / 2, A.y + 64, rankColor(res.tier, now), 7.5);
    popupButton({ ...A.yes, label: 'YES, BEGIN', col: '#ffd27a', primary: true }, now);
    popupButton({ ...A.no, label: 'NOT YET', col: '#9aa4b8' }, now);
    text('Enter: begin · Esc: not yet', VW / 2, A.y + A.h - 10, '#d8cfb8', 7);
  }
}
function drawRitual(game, m, now) {
  const cx = VW / 2, cy = VH / 2 - 10;
  if (m.st === 'pick') { drawRitePick(game, m, now); return; }
  ctx.fillStyle = 'rgba(4,3,10,0.9)'; ctx.fillRect(0, 0, VW, VH);
  const k = m.st === 'forge' ? m.t / RITE.forge : 1, spin = now / 500;
  ctx.save(); ctx.translate(cx, cy); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 120 + k * 60); g.addColorStop(0, hexA(RITE.col, 0.25 + k * 0.5)); g.addColorStop(1, hexA(RITE.col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 180, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = hexA(RITE.col, 0.8); ctx.lineWidth = 1.4; for (const r of [100, 84]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
  ctx.rotate(spin / 3); ctx.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI * 2; i ? ctx.lineTo(Math.cos(a) * 84, Math.sin(a) * 84) : ctx.moveTo(84, 0); } ctx.stroke(); ctx.restore();
  if (m.st === 'forge') {
    (m.gone || []).forEach((r, i) => { const a = i / RITE.need * Math.PI * 2 + spin * (1 + k * 3), d = 84 * (1 - k * k); iconCentered('items', r.icon, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 20 * (1 - k * 0.5)); });
    if (k > 0.85) { ctx.fillStyle = `rgba(255,255,255,${(k - 0.85) / 0.15})`; ctx.fillRect(0, 0, VW, VH); }
    goldTitle('THE CIRCLE TAKES THEM', cx, 40, 13, now); return;
  }
  const r = m.got, a = Math.min(1, m.t / RITE.reveal); ctx.save(); ctx.globalAlpha = a; iconCentered('items', r.icon, cx, cy + Math.sin(now / 400) * 3, 44 + (1 - a) * 30); ctx.restore();
  goldTitle(r.name.toUpperCase(), cx, cy + 66, 13, now); text(`${RELIC_TYPES[r.type].fmt(r.val)} · rank ${RANKS[r.tier]}`, cx, cy + 84, rankColor(r.tier, now), 9); petInk('Enter: continue', cx, cy + 104, '#9aa4b8', 8, 'center', false);
}
// the hall: lines of light from matching pedestals to the circle, and the circle in their colour
function drawResoLines(o, pr, now) {
  const w = GAME.world, R = resonanceOf(pr); if (!w || !w.homeFeats || !R.length) return null;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const f of w.homeFeats) {
    if (f.kind !== 'pedestal') continue; const id = (pr.pedestals || [])[f.i], r = id && pr.relics.find(x => x.uid === id), res = r && R.find(q => q.type === r.type || q.type === 'all'); if (!res) continue;
    const x0 = f.x, y0 = f.y - 2, k = (now / 1300 + f.i * 0.17) % 1; ctx.strokeStyle = hexA(res.col, 0.34 + 0.16 * Math.sin(now / 300 + f.i)); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(o.x, o.y); ctx.stroke();
    ctx.fillStyle = hexA(res.col, 0.95); ctx.fillRect(x0 + (o.x - x0) * k - 1.5, y0 + (o.y - y0) * k - 1.5, 3, 3);
  }
  ctx.restore(); return R[0].col;
}
const nearRite = (w, p) => { const o = (w.homeFeats || []).find(f => f.kind === 'sigil'); return o && Math.hypot(p.x - o.x, (p.y - o.y) * 1.4) < RITE.r ? o : null; };
function drawRelicHud(game, now) {
  const w = game.world, pr = game.profile; if (!w || !w.hall || w.doorRoom || game.menu) return;
  const X = VW - 150, Y = 96, W = 144, bonus = relicStats(pr), stats = Object.keys(bonus), R = resonanceOf(pr), H = 36 + stats.length * 11 + (R.length ? 13 + R.length * 21 : 22);
  ctx.fillStyle = 'rgba(28,18,12,0.9)'; rrect(ctx, X, Y, W, H, 5); ctx.fill(); ctx.strokeStyle = goldFrameGrad(Y, H); ctx.lineWidth = 1; rrect(ctx, X + 0.5, Y + 0.5, W - 1, H - 1, 5); ctx.stroke();
  goldTitle('THE HALL GIVES', X + W / 2, Y + 11, 9, now); let y = Y + 26;
  if (!stats.length) { petInk('Set a relic on a pedestal', X + W / 2, y, '#9aa4b8', 7.5, 'center', false); y += 11; }
  for (const k of stats) { petInk(RELIC_TYPES[k].fmt(bonus[k]), X + 9, y, '#f0e6d2', 8, 'left'); y += 11; }
  y += 2; ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(X + 8, y - 3, W - 16, 1); y += 6;
  if (!R.length) { petInk('Match 2 relics of a type', X + W / 2, y, '#9aa4b8', 7.5, 'center', false); petInk('for Resonance', X + W / 2, y + 10, '#9aa4b8', 7.5, 'center', false); }
  for (const r of R) { petInk(`${r.name}${r.type === 'all' ? '' : ` ${r.n}/${PEDESTALS}`}`, X + 9, y, r.col, 7.5, 'left'); petInk(resoText(r).slice(0, 32), X + 9, y + 10, '#d8d8e0', 7, 'left', false); y += 21; }
}

;
// ==== js/bondcards.js ====
'use strict';
// BOND CARDS: cards only a partner can hold. Three come with every partner, and every partner level brings a new one, 99 in all. Up to six are active at once and the
// partner casts those on their own. Each of the 99 is its own pairing of what it does (BOND_MAIN) with what comes with it (BOND_RIDER), and later cards hit harder.
// Bond Cards are their own thing: normal cards never go near them. MERGING feeds one Bond Card to another to rank it up, stronger and quicker each rank; the one fed is gone for good
// (P.bond = { on, rank, xp, gone }; what you own follows the level).
const BOND = { slots: 6, gap: 1100, maxRank: 9, near: 170, rows: 5 };
const bondFoes = (w, a, r) => w.actors.filter(m => m.kind === 'monster' && !m.ally && !m.dead && Math.hypot(m.x - a.x, m.y - a.y) < r);
const bondParty = (w, a) => w.actors.filter(q => !q.dead && (q === a.owner || (q.ally && q.owner === a.owner)) && Math.hypot(q.x - a.x, q.y - a.y) < 140);
const bondHit = (w, a, m, k, el) => dealDamage(w, a, m, { base: a.atk * k, spell: true, el: el || 'holy' });
function bondBuff(q, id, key, val, ms, label, col) {
  if (!q.passives) return; q.sup = (q.sup || []).filter(b => { if (b.id !== id) return true; q.passives[b.k] -= b.v; return false; });
  const add = Math.min(val, Math.max(0, PASSIVES[key].cap - (q.passives[key] || 0))); q.passives[key] = (q.passives[key] || 0) + add; q.sup.push({ id, k: key, v: add, t: ms, max: ms, label, stat: `+${Math.round(add)}%`, col });
}
// what a card does: when: does the fight call for it; run: do it. pow grows with the card's level and rank
const BOND_MAIN = [
  { key: 'burst', word: 'Burst', icon: 1060, cd: 11000, text: p => `Hits every monster around them for ${Math.round(140 * p)}% ATK`, when: (w, a, F) => F.length, run: (w, a, p, F, c) => bondFoes(w, a, 90).forEach(m => bondHit(w, a, m, 1.4 * p, c.el)) },
  { key: 'lance', word: 'Lance', icon: 1001, cd: 8000, text: p => `Strikes one monster for ${Math.round(260 * p)}% ATK`, when: (w, a, F) => F.length, run: (w, a, p, F, c) => bondHit(w, a, F[0], 2.6 * p, c.el) },
  { key: 'rain', word: 'Rain', icon: 1044, cd: 10000, text: p => `Hits three monsters for ${Math.round(120 * p)}% ATK`, when: (w, a, F) => F.length, run: (w, a, p, F, c) => F.slice(0, 3).forEach(m => bondHit(w, a, m, 1.2 * p, c.el)) },
  { key: 'cry', word: 'Cry', icon: 1018, cd: 22000, text: p => `Turns every monster on them for ${Math.round(5 * p)} s`, when: (w, a, F) => F.length > 1, run: (w, a, p) => bondFoes(w, a, 220).forEach(m => { m.tauntBy = a; m.tauntT = 5000 * p; }) },
  { key: 'ward', word: 'Ward', icon: 1033, cd: 20000, text: p => `Shields the party for ${Math.round(14 * p)}% max HP`, when: (w, a, F) => F.length, run: (w, a, p) => bondParty(w, a).forEach(q => { q.shield = Math.max(q.shield || 0, Math.round(q.maxHp * 0.14 * p)); }) },
  { key: 'mend', word: 'Light', icon: 1069, cd: 15000, text: p => `Heals the party ${Math.round(12 * p)}% HP`, when: (w, a) => bondParty(w, a).some(q => q.hp < q.maxHp * 0.7), run: (w, a, p) => bondParty(w, a).forEach(q => heal(w, q, q.maxHp * 0.12 * p)) },
  { key: 'anthem', word: 'Anthem', icon: 1046, cd: 24000, text: p => `Party +${Math.round(15 * p)}% damage for 10 s`, when: (w, a, F) => F.length, run: (w, a, p, F, c) => bondParty(w, a).forEach(q => bondBuff(q, c.id, 'brutal', 15 * p, 10000, c.name, c.col)) },
  { key: 'tempo', word: 'Tempo', icon: 1074, cd: 24000, text: p => `Party +${Math.round(15 * p)}% attack speed for 10 s`, when: (w, a, F) => F.length, run: (w, a, p, F, c) => bondParty(w, a).forEach(q => bondBuff(q, c.id, 'frenzy', 15 * p, 10000, c.name, c.col)) },
  { key: 'bulwark', word: 'Bulwark', icon: 1063, cd: 26000, text: p => `Takes ${Math.round(20 * p)}% less damage for 12 s`, when: (w, a, F) => F.length && a.hp < a.maxHp * 0.85, run: (w, a, p, F, c) => bondBuff(a, c.id, 'hide', 20 * p, 12000, c.name, c.col) },
  { key: 'focus', word: 'Focus', icon: 1071, cd: 18000, text: p => `Gives you ${Math.round(14 * p)}% MP`, when: (w, a) => a.owner.mp < a.owner.maxMp * 0.7, run: (w, a, p) => { a.owner.mp = Math.min(a.owner.maxMp, a.owner.mp + a.owner.maxMp * 0.14 * p); } },
  { key: 'purge', word: 'Purge', icon: 1073, cd: 16000, text: p => `Cures the party and heals ${Math.round(6 * p)}%`, when: (w, a) => bondParty(w, a).some(q => q.status && (q.status.poison || q.status.burn || q.status.slow > 0 || q.status.freeze > 0)), run: (w, a, p) => bondParty(w, a).forEach(q => { for (const s of ['poison', 'burn', 'slow', 'freeze']) delete q.status[s]; heal(w, q, q.maxHp * 0.06 * p); }) },
];
// what comes with it, every time
const BOND_RIDER = [
  { word: 'Ember', col: '#ff8a4a', el: 'fire', text: 'burns monsters nearby', run: (w, a) => bondFoes(w, a, 80).forEach(m => applyStatus(m, 'fire', a.atk, a)) },
  { word: 'Frost', col: '#9fe8ff', el: 'ice', text: 'slows monsters nearby', run: (w, a) => bondFoes(w, a, 80).forEach(m => { m.status.slow = Math.max(m.status.slow || 0, 3000); }) },
  { word: 'Storm', col: '#ffe86a', el: 'lightning', text: 'jolts monsters nearby', run: (w, a) => bondFoes(w, a, 80).forEach(m => applyStatus(m, 'lightning', a.atk, a)) },
  { word: 'Venom', col: '#9ae04a', el: 'poison', text: 'poisons monsters nearby', run: (w, a) => bondFoes(w, a, 80).forEach(m => applyStatus(m, 'poison', a.atk, a)) },
  { word: 'Stone', col: '#d8b888', el: 'earth', text: 'cracks monsters\' armour', run: (w, a) => bondFoes(w, a, 80).forEach(m => applyStatus(m, 'earth', a.atk, a)) },
  { word: 'Blood', col: '#ff6a7a', el: 'dark', text: 'heals them 8%', run: (w, a) => heal(w, a, a.maxHp * 0.08) },
  { word: 'Star', col: '#c8b8ff', el: 'holy', text: 'gives you 5% MP', run: (w, a) => { a.owner.mp = Math.min(a.owner.maxMp, a.owner.mp + a.owner.maxMp * 0.05); } },
  { word: 'Gale', col: '#8fffd0', el: 'wind', text: 'blows monsters back', run: (w, a) => bondFoes(w, a, 80).forEach(m => { const d = Math.hypot(m.x - a.x, m.y - a.y) || 1; m.vx = (m.x - a.x) / d * 160; m.vy = (m.y - a.y) / d * 160; }) },
  { word: 'Keen', col: '#ffd23f', el: 'holy', text: 'sharpens your crits for 8 s', run: (w, a, c) => bondBuff(a.owner, c.id + 'k', 'crit', 12, 8000, 'Keen', '#ffd23f') },
];
const BOND_STARTERS = [
  { id: 'rally', lv: 0, name: 'Rally Cry', col: '#ff9a5a', icon: 1018, cd: 20000, text: () => 'Every monster nearby turns on them for 6 s', when: (w, a, F) => F.length, run: (w, a, p) => bondFoes(w, a, 220).forEach(m => { m.tauntBy = a; m.tauntT = 6000 * p; }) },
  { id: 'iron', lv: 0, name: 'Iron Will', col: '#b8c8ff', icon: 1033, cd: 60000, text: () => 'Double defence for 30 s', when: (w, a, F) => F.length && !(a.ironT > 0) && a.hp < a.maxHp * 0.75, run: (w, a) => { a.ironT = 30000; a.def *= 2; a.pet.guard = 0.5; } },   // (at low levels defence alone hardly shows, so it also halves what gets through)
  { id: 'mend', lv: 0, name: 'Mending Light', col: '#8fffb0', icon: 1069, cd: 15000, text: p => `Heals you, your pets and themselves ${Math.round(16 * p)}% HP`, when: (w, a) => bondParty(w, a).some(q => q.hp < q.maxHp * 0.7), run: (w, a, p) => bondParty(w, a).forEach(q => { heal(w, q, q.maxHp * 0.16 * p); w.rings.push({ x: q.x, y: q.y, r: 16, t: 0, col: '#8fffb0' }); }) },
];
// the 99: every main with every rider, dealt out in a fixed shuffled order so each level brings something different, each with an icon of its own
const BOND_ICONS = Array.from({ length: 116 }, (_, i) => 981 + i).filter(i => ![1018, 1033, 1068, 1069].includes(i));
const BOND_LEVELS = (() => {
  const L = []; BOND_MAIN.forEach((M, i) => BOND_RIDER.forEach((R, j) => L.push({ M, R, sort: (i * 37 + j * 61 + i * j * 13) % 197 + (i + j * 11) / 1000 })));
  return L.sort((a, b) => a.sort - b.sort).map(({ M, R }, i) => ({ id: 'b' + (i + 1), lv: i + 1, name: `${R.word} ${M.word}`, col: R.col, el: R.el, icon: BOND_ICONS[i * 37 % BOND_ICONS.length], cd: M.cd, grow: 1 + i * 0.012, text: p => `${M.text(p)}, and ${R.text}`, when: M.when, run: (w, a, p, F, c) => { M.run(w, a, p, F, c); R.run(w, a, c); } }));
})();
const BOND_ALL = [...BOND_STARTERS, ...BOND_LEVELS], bondCard = id => BOND_ALL.find(c => c.id === id);
function bondOf(P) { P.bond = P.bond || { on: BOND_STARTERS.map(c => c.id), rank: {}, xp: {} }; P.bond.gone = P.bond.gone || {}; delete P.cards; return P.bond; }
const bondOwned = (P, c) => c.lv <= P.lv && !bondOf(P).gone[c.id];
const bondRank = (P, id) => bondOf(P).rank[id] || 0;
const bondPow = (P, c) => (c.grow || 1) * (1 + bondRank(P, c.id) * 0.15);
const bondCd = (P, c) => c.cd * (1 - bondRank(P, c.id) * 0.04);
const bondNeed = r => r + 1;
function bondGrant(game, P) { const c = BOND_LEVELS[P.lv - 1]; if (!c) return; const B = bondOf(P); game.toast(`New Bond Card: ${c.name}!`, c.col); const i = B.on.indexOf(null); if (i >= 0) B.on[i] = c.id; else if (B.on.length < BOND.slots) B.on.push(c.id); }
function bondCast(w, a, c, P, F) {
  c.run(w, a, bondPow(P, c), F, c); a.bondT[c.id] = bondCd(P, c); a.bondGap = BOND.gap; floatText(w, a.x, a.y - (a.h || 26) - 16, c.name.toUpperCase(), c.col, 8.5); w.rings.push({ x: a.x, y: a.y, r: 30, t: 0, col: c.col }, { x: a.x, y: a.y, r: 16, t: -90, col: '#ffffff' });
  for (let i = 0; i < 10; i++) { const an = i / 10 * Math.PI * 2; w.particles.push({ x: a.x, y: a.y - 12, vx: Math.cos(an) * 80, vy: Math.sin(an) * 55, t: 0, life: 380, col: c.col, size: 2 }); }
}
// once a frame: the first active card the fight calls for
function partnerBondTick(w, dt) {
  const a = w.actors.find(q => q.heroPartner && !q.dead); if (!a) return; a.bondT = a.bondT || {}; for (const k in a.bondT) a.bondT[k] -= dt; a.bondGap = (a.bondGap || 800) - dt;
  if (a.ironT > 0 && (a.ironT -= dt) <= 0) { a.def /= 2; a.pet.guard = 0; floatText(w, a.x, a.y - 30, 'Iron Will fades', '#b8c8ff', 7); }
  if (a.bondGap > 0 || w.peaceful || (w.isTown && w.isTown(a.x)) || a.state === 'air' || a.state === 'down') return;
  const P = partnerOf(GAME.profile), F = bondFoes(w, a, BOND.near).sort((x, y) => Math.hypot(x.x - a.x, x.y - a.y) - Math.hypot(y.x - a.x, y.y - a.y));
  for (const id of bondOf(P).on) { const c = bondCard(id); if (!c || (a.bondT[id] || 0) > 0 || !c.when(w, a, F)) continue; bondCast(w, a, c, P, F); return; }
}
// ---------------------------------------------------------------- merging one Bond Card into another (it is gone for good). The three starters and active cards can't be fed.
const bondFodder = (P, id) => { const B = bondOf(P); return BOND_LEVELS.filter(c => bondOwned(P, c) && c.id !== id && !B.on.includes(c.id)); };
const bondWorth = (P, c) => 1 + bondRank(P, c.id);
function bondMerge(game, id, food) {
  const P = partnerOf(game.profile), B = bondOf(P), c = bondCard(id), got = bondWorth(P, food); if (bondRank(P, id) >= BOND.maxRank) { game.toast(`${c.name} is at its highest rank`, '#c9c1a8'); return; }
  B.gone[food.id] = true; delete B.rank[food.id]; delete B.xp[food.id]; B.xp[id] = (B.xp[id] || 0) + got; let up = false;
  while (bondRank(P, id) < BOND.maxRank && B.xp[id] >= bondNeed(bondRank(P, id))) { B.xp[id] -= bondNeed(bondRank(P, id)); B.rank[id] = bondRank(P, id) + 1; up = true; }
  game.toast(up ? `${c.name} reached rank ${B.rank[id]}!` : `${c.name} took in ${food.name}`, c.col); game.save();
}
// ---------------------------------------------------------------- the BOND tab: their six cards
const bondSlot = i => { const w = 104, h = 88, gap = 11, x0 = PU_R.x + (PU_R.w - w * 3 - gap * 2) / 2; return { x: x0 + (i % 3) * (w + gap), y: PU_R.y + 34 + Math.floor(i / 3) * (h + 6), w, h }; };
const bondMergeBtn = () => ({ x: PU_R.x + PU_R.w - 72, y: PU_R.y + 217 + 33, w: 54, h: 16, label: 'MERGE', primary: true, col: '#ffd27a' });
const bondOpen = (m, slot) => { m.pick = { kind: 'bond', slot, cur: 0, scroll: 0 }; };
const bondOpenMerge = (m, id) => { m.pick = { kind: 'merge', id, cur: 0, scroll: 0, ask: false, back: m.pick }; };
function updateBondTab(game, m, k) {
  const P = partnerOf(game.profile), B = bondOf(P); m.cur = clamp(m.cur || 0, 0, BOND.slots - 1);
  if (k.l) m.cur = (m.cur + BOND.slots - 1) % BOND.slots; if (k.r) m.cur = (m.cur + 1) % BOND.slots; if (k.u || k.d) m.cur = (m.cur + 3) % BOND.slots;
  for (let i = 0; i < BOND.slots; i++) { const R = bondSlot(i); if (clicked(R.x, R.y, R.w, R.h)) { m.cur = i; bondOpen(m, i); return; } }
  const c = bondCard(B.on[m.cur]), mb = bondMergeBtn();
  if (c && bondRank(P, c.id) < BOND.maxRank && (hit('KeyM') || clicked(mb.x, mb.y, mb.w, mb.h))) { bondOpenMerge(m, c.id); return; }
  if (k.ok) bondOpen(m, m.cur);
}
// the rows of the choosing screen
function bondRows(P, pick) {
  const B = bondOf(P); if (pick.kind === 'merge') return bondFodder(P, pick.id).map(c => ({ c }));
  const mine = B.on[pick.slot], rows = mine ? [{ none: true }] : [], free = BOND_ALL.filter(c => !B.gone[c.id] && (c.id === mine || !B.on.includes(c.id))).sort((a, b) => (b.id === mine) - (a.id === mine));
  return rows.concat(free.filter(c => bondOwned(P, c)).map(c => ({ c })), free.filter(c => !bondOwned(P, c)).map(c => ({ c, locked: true })));
}
const bondAskBtn = i => ({ x: VW / 2 - 104 + i * 110, y: VH / 2 + 22, w: 98, h: 18, label: i ? 'KEEP IT [Esc]' : 'MERGE [Enter]', primary: !i, col: i ? '#c8d0de' : '#ffd27a' });
function updateBondPick(game, m) {
  const P = partnerOf(game.profile), B = bondOf(P), pick = m.pick, k = navInput(), rows = bondRows(P, pick), n = rows.length;
  if (pick.ask) { const Y = bondAskBtn(0), N = bondAskBtn(1); if (k.back || clicked(N.x, N.y, N.w, N.h)) pick.ask = false; else if (k.ok || clicked(Y.x, Y.y, Y.w, Y.h)) { bondMerge(game, pick.id, rows[pick.cur].c); pick.ask = false; pick.cur = clamp(pick.cur, 0, Math.max(0, n - 2)); } return; }
  if (k.back) { m.pick = pick.back || null; return; }
  if (k.u && n) pick.cur = (pick.cur + n - 1) % n; if (k.d && n) pick.cur = (pick.cur + 1) % n;
  if (mouse.wheel) { pick.scroll += Math.sign(mouse.wheel); mouse.wheel = 0; pick.scroll = clamp(pick.scroll, 0, Math.max(0, n - BOND.rows)); pick.cur = clamp(pick.cur, pick.scroll, pick.scroll + BOND.rows - 1); }
  if (pick.cur < pick.scroll) pick.scroll = pick.cur; if (pick.cur >= pick.scroll + BOND.rows) pick.scroll = pick.cur - BOND.rows + 1;
  for (let i = 0; i < BOND.rows; i++) { const j = pick.scroll + i, R = bondRow(i); if (j < n && clicked(R.x, R.y, R.w, R.h)) { if (pick.cur === j) k.ok = true; pick.cur = j; } }
  const r = rows[pick.cur]; if (!r) return;
  if (pick.kind === 'merge') { if (k.ok) { if (bondRank(P, pick.id) >= BOND.maxRank) game.toast('That card is at its highest rank', '#c9c1a8'); else pick.ask = true; } return; }
  if (hit('KeyM') && r.c && !r.locked && bondRank(P, r.c.id) < BOND.maxRank) { bondOpenMerge(m, r.c.id); return; }
  if (!k.ok) return;
  if (r.locked) { game.toast(`${r.c.name} comes at partner level ${r.c.lv}`, '#ff8a8a'); return; }
  B.on[pick.slot] = r.none ? null : r.c.id; m.pick = null; game.save();
}
// a card's face: big on the choosing screen, compact in the six slots
function drawBondFace(c, P, x, y, w, h, now, status, sel) {
  const big = h > 120, cx = x + w / 2, r = bondRank(P, c.id), g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, mixCol(c.col, '#22160e', 0.5)); g.addColorStop(0.5, '#302014'); g.addColorStop(1, '#160f09');
  ctx.save(); ctx.shadowColor = sel ? '#ffffff' : hexA(c.col, 0.7); ctx.shadowBlur = (sel ? 7 : 4) * RES; ctx.fillStyle = g; rrect(ctx, x, y, w, h, 6); ctx.fill(); ctx.restore();
  ctx.strokeStyle = sel ? '#ffffff' : goldFrameGrad(y, h); ctx.lineWidth = 1.6; rrect(ctx, x + 0.8, y + 0.8, w - 1.6, h - 1.6, 6); ctx.stroke(); ctx.strokeStyle = hexA(c.col, 0.6); ctx.lineWidth = 0.8; rrect(ctx, x + 3.5, y + 3.5, w - 7, h - 7, 4); ctx.stroke();
  const sy = y + (big ? 46 : 25), sr = big ? 32 : 17; puSocket(cx, sy, sr, '', c.col, true, false); iconCentered('items', ITEM2_BASE + c.icon, cx, sy + (big ? Math.sin(now / 500) * 1.5 : 0), sr * 1.25);
  const ny = y + (big ? 90 : 51); drawPix(pixText(c.name, fontPx(big ? 10 : 8), 700, ['#ffffff', '#ffffff', '#ffffff'], '#14100c'), cx, ny, 'center');
  for (let i = 0; i < BOND.maxRank; i++) { const px = cx + (i - 4) * 7, py = ny + 10; ctx.save(); ctx.translate(px, py); ctx.rotate(Math.PI / 4); ctx.fillStyle = i < r ? '#ffd23f' : 'rgba(255,255,255,0.14)'; ctx.fillRect(-1.8, -1.8, 3.6, 3.6); ctx.restore(); }
  if (big) wrap(c.text(bondPow(P, c)), w - 20, 8).slice(0, 5).forEach((s, i) => petInk(s, cx, ny + 24 + i * 11, '#e4e6ee', 8, 'center', false));
  petInk(status, cx, y + h - 10, big ? c.col : '#c8d0e0', big ? 8 : 7.5, 'center');
}
function drawBondTab(game, m, now, a, infoY, cx2) {
  const P = partnerOf(game.profile), B = bondOf(P), have = BOND_ALL.filter(c => bondOwned(P, c)).length; m.cur = clamp(m.cur || 0, 0, BOND.slots - 1);
  partnerHeading(`BOND CARDS ${have} / ${BOND_ALL.length}`, PU_R.y + 18, now);
  for (let i = 0; i < BOND.slots; i++) {
    const R = bondSlot(i), c = bondCard(B.on[i]), sel = m.cur === i, left = c && a && a.bondT ? a.bondT[c.id] || 0 : 0;
    if (c) { drawBondFace(c, P, R.x, R.y, R.w, R.h, now, left > 0 ? `Ready in ${Math.ceil(left / 1000)}s` : `Every ${Math.round(bondCd(P, c) / 1000)}s`, sel); continue; }
    const g = ctx.createLinearGradient(0, R.y, 0, R.y + R.h); g.addColorStop(0, '#3c2819'); g.addColorStop(1, '#18100a'); ctx.fillStyle = g; rrect(ctx, R.x, R.y, R.w, R.h, 6); ctx.fill(); ctx.strokeStyle = sel ? '#ffffff' : '#4a5468'; ctx.lineWidth = sel ? 1.6 : 1; rrect(ctx, R.x + 0.8, R.y + 0.8, R.w - 1.6, R.h - 1.6, 6); ctx.stroke();
    puSocket(R.x + R.w / 2, R.y + 34, 17, '+', '#8a94a8', false, false); petInk('Empty', R.x + R.w / 2, R.y + 68, '#9aa4b8', 8, 'center');
  }
  partnerInfoBox(infoY); const c = bondCard(B.on[m.cur]);
  if (!c) { petInk('Empty slot', cx2, infoY + 19, '#c8d0e0', 10, 'center'); petInk('Enter: choose a Bond Card', cx2, infoY + 36, '#ffe9a8', 8, 'center', false); return; }
  const r = bondRank(P, c.id); text(`${c.name}${r ? ` +${r}` : ''}`, PU_R.x + 20, infoY + 11, c.col, 9, 'left');
  wrap(c.text(bondPow(P, c)), PU_R.w - 44, 8).slice(0, 2).forEach((s, i) => petInk(s, PU_R.x + 20, infoY + 23 + i * 10, '#e4e6ee', 8, 'left', false));
  petInk(r >= BOND.maxRank ? 'Highest rank · Enter: change' : 'Enter: change · M: merge', PU_R.x + 20, infoY + 45, '#ffe9a8', 8, 'left', false);
  if (r < BOND.maxRank) popupButton(bondMergeBtn(), now);
}
// the choosing screen: the card itself on the left, the list on the right
const bondRow = i => ({ x: PU_R.x + 10, y: PU_R.y + 30 + i * 49, w: PU_R.w - 28, h: 46 });
function drawBondRow(r, P, R, sel, pick, now) {
  const { x, y, w, h } = R, c = r.c, lock = r.locked, col = r.none ? '#c9c1a8' : c.col, g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, lock ? '#2c1d12' : sel ? '#4a5670' : '#34405a'); g.addColorStop(0.5, lock ? '#22160e' : '#3c2819'); g.addColorStop(1, '#1b120b');
  ctx.save(); if (sel) { ctx.shadowColor = hexA(col, 0.8); ctx.shadowBlur = 5 * RES; } ctx.fillStyle = g; rrect(ctx, x, y, w, h, 5); ctx.fill(); ctx.restore();
  ctx.save(); rrect(ctx, x, y, w, h, 5); ctx.clip(); ctx.fillStyle = lock ? '#563924' : col; ctx.fillRect(x, y, 3, h); ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(x, y, w, 1.5); ctx.restore();
  ctx.strokeStyle = sel ? '#ffffff' : lock ? '#563924' : goldFrameGrad(y, h); ctx.lineWidth = sel ? 1.5 : 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 5); ctx.stroke();
  if (r.none) { puSocket(x + 26, y + h / 2, 16, '✕', col, true, false); petInk('Take it off', x + 50, y + 17, '#ffffff', 10, 'left'); petInk('Leave this slot empty', x + 50, y + 31, '#c8d0e0', 8, 'left', false); return; }
  puSocket(x + 26, y + h / 2, 16, lock ? '?' : '', lock ? '#5a6478' : col, !lock, lock); if (!lock) iconCentered('items', ITEM2_BASE + c.icon, x + 26, y + h / 2, 21);
  petInk(c.name, x + 50, y + 11, lock ? '#7a8498' : col, 10, 'left');
  if (lock) petInk(`Comes at partner level ${c.lv}`, x + 50, y + 27, '#7a8498', 8, 'left', false);
  else wrap(c.text(bondPow(P, c)), w - 112, 8).slice(0, 2).forEach((s, i) => petInk(s, x + 50, y + 23 + i * 10, '#e4e6ee', 8, 'left', false));
  if (lock) return; const rk = bondRank(P, c.id);
  if (pick.kind === 'merge') { petInk(`+${bondWorth(P, c)}`, x + w - 12, y + 17, '#8fffb0', 12, 'right'); petInk(bondWorth(P, c) > 1 ? 'points' : 'point', x + w - 12, y + 32, '#c8d0e0', 7.5, 'right', false); return; }
  if (rk) petInk(`+${rk}`, x + w - 12, y + 15, '#ffd23f', 11, 'right'); petInk(`Every ${Math.round(bondCd(P, c) / 1000)}s`, x + w - 12, y + 32, '#c8d0e0', 7.5, 'right', false);
}
function drawBondPick(game, m, now) {
  const P = partnerOf(game.profile), pick = m.pick, merge = pick.kind === 'merge', rows = bondRows(P, pick), r = rows[pick.cur], sh = puShades({ col: HERO_P.theme }), target = merge ? bondCard(pick.id) : r && r.c, cx = PU_L.x + PU_L.w / 2;
  goldTitle(merge ? `MERGE INTO ${target.name.toUpperCase()}` : `BOND CARD FOR ${P.name.toUpperCase()}`, VW / 2, 16, 15, now);
  drawIronFrame(PU, sh.plate[0], sh.plate[1]); drawSlatePage(PU_L, sh.page[0], sh.page[1]); drawSlatePage(PU_R, sh.page[0], sh.page[1]);
  partnerHeading(merge ? 'SPARE BOND CARDS' : 'CHOOSE A CARD', PU_R.y + 16, now);
  if (!rows.length) { petInk('No spare Bond Cards yet', PU_R.x + PU_R.w / 2, PU_R.y + 120, '#f0e6d2', 10, 'center'); petInk('Starters and active cards can\'t be merged.', PU_R.x + PU_R.w / 2, PU_R.y + 138, '#c8d0e0', 8, 'center', false); }
  for (let i = 0; i < BOND.rows; i++) { const j = pick.scroll + i; if (rows[j]) drawBondRow(rows[j], P, bondRow(i), j === pick.cur, pick, now); }
  if (rows.length > BOND.rows) { const X = PU_R.x + PU_R.w - 14, Y = PU_R.y + 30, H = 49 * BOND.rows - 3; ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(X, Y, 3, H); ctx.fillStyle = '#ffd27a'; ctx.fillRect(X, Y + H * pick.scroll / rows.length, 3, Math.max(8, H * BOND.rows / rows.length)); }
  const W = 150, H = 208, Y = PU_L.y + 8;
  if (target && !(r && r.locked)) drawBondFace(target, P, cx - W / 2, Y, W, H, now, `Every ${Math.round(bondCd(P, target) / 1000)}s`, false);
  else { ctx.fillStyle = 'rgba(22,15,9,0.7)'; rrect(ctx, cx - W / 2, Y, W, H, 6); ctx.fill(); ctx.strokeStyle = '#563924'; ctx.lineWidth = 1; rrect(ctx, cx - W / 2 + 0.5, Y + 0.5, W - 1, H - 1, 6); ctx.stroke(); petInk(r && r.locked ? `Partner level ${r.c.lv}` : 'No card', cx, Y + H / 2, '#9aa4b8', 10, 'center'); }
  const bx = PU_L.x + 12, bw = PU_L.w - 24, rk = target ? bondRank(P, target.id) : 0, xp = target ? bondOf(P).xp[target.id] || 0 : 0;
  if (target && !(r && r.locked)) puBar(bx, Y + H + 8, bw, rk >= BOND.maxRank ? 1 : xp / bondNeed(rk), '#ffd27a', '★', rk >= BOND.maxRank ? 'Highest rank' : `Rank ${rk} · ${xp} / ${bondNeed(rk)} to the next`);
  petInk(merge ? 'Enter: merge · Esc: back' : 'Enter: choose · M: merge', cx, PU_L.y + PU_L.h - 26, '#ffe9a8', 8, 'center', false); if (!merge) petInk('Esc: back', cx, PU_L.y + PU_L.h - 13, '#9aa4b8', 7.5, 'center', false);
  if (pick.ask && r) {
    ctx.fillStyle = 'rgba(6,6,14,0.7)'; ctx.fillRect(0, 0, VW, VH); const Q = { x: VW / 2 - 170, y: VH / 2 - 56, w: 340, h: 112 }; drawIronFrame(Q, '#3a2230', '#1a1018'); drawSlatePage({ x: Q.x + 8, y: Q.y + 8, w: Q.w - 16, h: Q.h - 16 }, '#2a2030', '#161018');
    goldTitle(`FEED ${r.c.name.toUpperCase()}?`, VW / 2, Q.y + 26, 12, now); petInk(`It goes into ${target.name} for +${bondWorth(P, r.c)}.`, VW / 2, Q.y + 48, '#f0e6d2', 9, 'center'); petInk('It is gone for good.', VW / 2, Q.y + 63, '#ffb0a0', 9, 'center'); popupButton(bondAskBtn(0), now); popupButton(bondAskBtn(1), now);
  }
}

;
// ==== js/deckcircuit.js ====
'use strict';
// THE MAGIC CIRCUIT: the DECK page of the inventory book, on its two pages like every other tab. Your ten deck cards sit round the hero in a board of neon traces, each wired to the hero by a line in its element's colour that runs with light
// while a card is in the place; an empty place stays dark. Pick a place on the board, then a card on the right to set in it (a card already in the deck swaps places).
// The circle behind the hero can be changed (pr.heroBg, DC_SCENES), and PASSIVES adds up what the ten cards give together.
// m.circuit = { cur: place, list: choosing from the cards?, lc: card cursor, scroll: first row, pass: showing the passives? }.
const DC = { B: { x: PAGE_L.x + 6, y: 86, w: PAGE_L.w - 12, h: 236 }, hub: { x: PAGE_L.x + PAGE_L.w / 2, y: 204, r: 30 }, cw: 32, ch: 44, ring: 78, chain: 39, P: PAGE_R, L: { x: PAGE_R.x + 13, y: 102, cw: 36, ch: 50, gx: 6, gy: 4, cols: 6, rows: 2 }, info: 212 };
// the ten places, clockwise from the top. bend: where the trace turns towards the hero
const DC_SLOTS10 = [[0, -96, 0], [62, -90, 'v'], [104, -38, 'h'], [104, 38, 'h'], [62, 90, 'v'], [0, 96, 0], [-62, 90, 'v'], [-104, 38, 'h'], [-104, -38, 'h'], [-62, -90, 'v']].map(([x, y, bend]) => ({ x: DC.hub.x + x, y: DC.hub.y + y, bend }));
const DC_CORNERS = [[DC.B.x + 12, DC.B.y + 12, '#ff4ad8'], [DC.B.x + DC.B.w - 12, DC.B.y + 12, '#3ad8ff'], [DC.B.x + 12, DC.B.y + DC.B.h - 12, '#ff4ad8'], [DC.B.x + DC.B.w - 12, DC.B.y + DC.B.h - 12, '#4aff8a']];
// A BIGGER DECK (deckplus.js deckMax): with 11-15 places they spread evenly round an oval and the cards shrink a little; with 10 nothing changes
const DC_SLOT_SETS = {};
function dcSlots() {
  const n = typeof deckMax === 'function' ? deckMax(window.GAME && GAME.profile) : 10; if (n <= 10) return DC_SLOTS10;
  if (DC_SLOT_SETS[n]) return DC_SLOT_SETS[n];
  return (DC_SLOT_SETS[n] = Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + i / n * Math.PI * 2, x = Math.round(Math.cos(a) * 110), y = Math.round(Math.sin(a) * 96);
    return { x: DC.hub.x + x, y: DC.hub.y + y, bend: Math.abs(x) < 12 ? 0 : Math.abs(x) > Math.abs(y) * 1.1 ? 'h' : 'v' }; }));
}
const dcSize = () => (dcSlots().length > 10 ? { w: 27, h: 37 } : { w: DC.cw, h: DC.ch });
const dcRect = i => { const S = dcSlots()[i], Z = dcSize(); return { x: S.x - Z.w / 2, y: S.y - Z.h / 2, w: Z.w, h: Z.h }; };
const dcCell = i => ({ x: DC.L.x + (i % DC.L.cols) * (DC.L.cw + DC.L.gx), y: DC.L.y + Math.floor(i / DC.L.cols) * (DC.L.ch + DC.L.gy), w: DC.L.cw, h: DC.L.ch });
// (four buttons since 2026-11-20: UNEQUIP ALL joined them, the user: "put a unequip all button")
const dcTakeBtn = () => ({ x: DC.P.x + 12, y: 284, w: 58, h: 20 }), dcAllBtn = () => ({ x: DC.P.x + 74, y: 284, w: 66, h: 20 }), dcPassBtn = () => ({ x: DC.P.x + 144, y: 284, w: 66, h: 20 }), dcCloseBtn = () => ({ x: DC.P.x + 214, y: 284, w: 44, h: 20 });
const dcHubW = pr => Math.max(52, textW(((pr.look && pr.look.name) || 'HERO').toUpperCase(), 7.5) + 16), dcHubBtn = (pr, i) => ({ x: DC.hub.x + (i ? 1 : -1) * (dcHubW(pr) / 2 + 9) - 6, y: DC.hub.y + DC.hub.r - 7, w: 12, h: 13 });
function dcNextScene(game, step) { const pr = game.profile, n = DC_SCENES.length; pr.heroBg = ((pr.heroBg || 0) + step + n) % n; game.toast(`Background: ${DC_SCENES[pr.heroBg].name}`, '#ffe9a8'); game.save(); }
// the ten cards' passives added together, capped as they are in a fight, most cards first
function dcPassives(pr) {
  const count = {}, list = pr.deck.map(u => pr.cards.find(c => c.uid === u)).filter(Boolean).flatMap(cardPassives), sum = sumPassives(list); list.forEach(p => { count[p.id] = (count[p.id] || 0) + 1; });
  return Object.keys(sum).sort((a, b) => count[b] - count[a] || sum[b] / PASSIVES[b].cap - sum[a] / PASSIVES[a].cap).map(id => ({ id, v: sum[id], n: count[id], capped: sum[id] >= PASSIVES[id].cap }));
}
function dcChips(pr) {
  const els = [...new Set(cardStacks(pr).filter(x => !x.c.fusion).map(x => cardElement(x.c)))].sort(), out = [{ id: null, label: 'ALL', w: 22 }, ...els.map(e => ({ id: e, label: EL_GLYPH[e] || '•', w: 18, col: TF_RING[e] }))];
  let x = DC.P.x + 13; for (const c of out) { c.x = x; c.y = 86; c.h = 13; x += c.w + 2; } return out;
}
// the little disc behind the DECK button: a dark plate, a turning ring of the circuit's colours, a gold rim
function dcBadge(cx, cy, r, now) {
  ctx.save(); ctx.fillStyle = '#2a1c12'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#d8a850'; ctx.lineWidth = 1; ctx.stroke();
  ['#ff4ad8', '#4ad8ff', '#4aff8a', '#ffd23f'].forEach((c, i) => { const a = now / 1400 + i * Math.PI / 2; ctx.strokeStyle = c; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(cx, cy, r - 2.4, a, a + Math.PI / 2 - 0.25); ctx.stroke(); }); ctx.restore();
}
function circuitOpen(pr, m) { m.circuit = { cur: Math.min(pr.deck.length, deckMax(pr) - 1), list: false, lc: 0, scroll: 0 }; }
// a card into a place: a spare copy goes in; with no spare the one in the deck changes places
function dcPlace(game, m, st) {
  const pr = game.profile, C = m.circuit, D = pr.deck, spare = st.cards.find(x => !D.includes(x.uid)), had = st.cards.find(x => D.includes(x.uid));
  if (spare) { if (C.cur < D.length) { const old = D[C.cur]; D[C.cur] = spare.uid; pr.spells = pr.spells.map(u => u === old ? null : u); } else D.push(spare.uid); }
  else { const a = D.indexOf(had.uid), to = Math.min(C.cur, D.length - 1); D[a] = D[to]; D[to] = had.uid; }
  C.cur = D.length < deckMax(pr) ? D.length : C.cur; game.save();
}
function dcTakeOut(game, m) { const pr = game.profile, u = pr.deck[m.circuit.cur]; if (!u) return; pr.deck = pr.deck.filter(x => x !== u); pr.spells = pr.spells.map(x => x === u ? null : x); game.save(); }
// every card out of the deck (and off Q / E / R) at once: a first press asks, a second does it; U undoes it (deckplus.js)
function dcTakeAll(game, m) {
  const pr = game.profile, C = m.circuit; if (!pr.deck.length) { game.toast('The deck is already empty', '#c9c1a8'); return; }
  if (!(C.allAsk > performance.now())) { C.allAsk = performance.now() + 2500; return; }
  C.allAsk = 0;   // (deckplus.js keeps the undo step itself: it saves the deck before every change made on this page)
  const n = pr.deck.length; pr.deck = []; pr.spells = (pr.spells || []).map(() => null); game.save(); if (game.refreshPlayer) game.refreshPlayer();
  game.toast(`All ${n} cards taken out of the deck (U: undo)`, '#ffd27a');
}
function updateCircuit(game, m) {
  const pr = game.profile, C = m.circuit, list = pickerList(pr, m), n = list.length, L = DC.L, k = navInput();
  C.lc = clamp(C.lc, 0, Math.max(0, n - 1));
  const Pb = dcPassBtn(), Xb = dcCloseBtn(); if (hit('KeyP') || clicked(Pb.x, Pb.y, Pb.w, Pb.h)) { C.pass = !C.pass; return; }
  if (C.pass) { if (k.back || clicked(Xb.x, Xb.y, Xb.w, Xb.h)) C.pass = false; return; }
  for (let i = 0; i < 2; i++) { const B = dcHubBtn(pr, i); if (clicked(B.x, B.y, B.w, B.h)) { dcNextScene(game, i ? 1 : -1); return; } }
  if (hit('KeyB') || (mouse.click && Math.hypot(mouse.x - DC.hub.x, mouse.y - DC.hub.y) < DC.hub.r)) { dcNextScene(game, 1); return; }
  if (C.list) {
    if (k.back) { C.list = false; return; }
    if (k.l) C.lc = Math.max(0, C.lc - 1); if (k.r) C.lc = Math.min(n - 1, C.lc + 1); if (k.u) C.lc = Math.max(0, C.lc - L.cols); if (k.d) C.lc = Math.min(n - 1, C.lc + L.cols);
    const row = Math.floor(C.lc / L.cols); if (row < C.scroll) C.scroll = row; if (row >= C.scroll + L.rows) C.scroll = row - L.rows + 1;
    if (k.ok && list[C.lc]) dcPlace(game, m, list[C.lc]);
  } else {
    if (k.back) { m.circuit = null; return; }
    { const NS = dcSlots().length; if (k.l || k.u) C.cur = (C.cur + NS - 1) % NS; if (k.r || k.d) C.cur = (C.cur + 1) % NS; }
    if (k.ok && n) { C.list = true; return; }
    if (hit('KeyX', 'Delete')) dcTakeOut(game, m);
    const key = hit('KeyQ', 'Digit1') ? 0 : hit('KeyE', 'Digit2') ? 1 : hit('KeyR', 'Digit3') ? 2 : -1; if (key >= 0 && pr.deck[C.cur]) equipSpell(game, pr.deck[C.cur], key);
  }
  if (mouse.wheel) { C.scroll = clamp(C.scroll + Math.sign(mouse.wheel), 0, Math.max(0, Math.ceil(n / L.cols) - L.rows)); mouse.wheel = 0; }
  for (let i = 0; i < dcSlots().length; i++) { const R = dcRect(i); if (clicked(R.x, R.y, R.w, R.h)) { C.cur = i; C.list = true; return; } }
  for (const ch of dcChips(pr)) if (clicked(ch.x, ch.y, ch.w, ch.h)) { m.elFilter = ch.id; C.lc = 0; C.scroll = 0; return; }
  for (let i = 0; i < L.cols * L.rows; i++) { const j = C.scroll * L.cols + i, R = dcCell(i); if (list[j] && clicked(R.x, R.y, R.w, R.h)) { C.lc = j; dcPlace(game, m, list[j]); return; } }
  const T = dcTakeBtn(), X = dcCloseBtn(), Al = dcAllBtn(); if (clicked(T.x, T.y, T.w, T.h)) dcTakeOut(game, m); if (clicked(X.x, X.y, X.w, X.h)) m.circuit = null; if (clicked(Al.x, Al.y, Al.w, Al.h)) dcTakeAll(game, m);
}
// a neon trace: a wide soft glow, the colour, a white core
function dcTrace(g, pts, col, w = 1.6) {
  g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.strokeStyle = hexA(col, 0.22); g.lineWidth = w * 3.4; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = w * 0.35; g.stroke();
}
// A LIT TRACE AS A MAGIC CIRCUIT (2026-11-20, the user: "thinner lines like Fate/stay anime"; the rails, pads and chips tried before it
// were too heavy): a hair-thin line of light with a soft glow, fine veins branching off it at right angles, and streaks of light
// flowing along it to the hero
function dcVein(g, pts, col, now, i) {
  const line = (w, style) => { g.strokeStyle = style; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
  g.save(); g.lineCap = 'round'; g.lineJoin = 'miter'; g.globalCompositeOperation = 'lighter';
  line(3.2, hexA(col, 0.14)); line(0.9, hexA(col, 0.9)); line(0.35, 'rgba(255,255,255,0.85)');
  // the fine veins: short right-angled branches off each stretch, alternating sides, the same every frame
  const r = seededRng(1000 + i * 37); g.lineWidth = 0.45; g.strokeStyle = hexA(col, 0.55);
  for (let j = 0; j + 1 < pts.length; j++) {
    const [ax, ay] = pts[j], [bx, by] = pts[j + 1], d = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / (d || 1), uy = (by - ay) / (d || 1);
    for (let t = 8, side = r() < 0.5 ? 1 : -1; t < d - 6; t += 9 + r() * 7, side = -side) {
      const x = ax + ux * t, y = ay + uy * t, out = 2.5 + r() * 3, run = 3 + r() * 5;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - uy * side * out, y + ux * side * out); g.lineTo(x - uy * side * out + ux * run, y + ux * side * out + uy * run); g.stroke();
      g.fillStyle = hexA(col, 0.8); g.fillRect(x - uy * side * out + ux * run - 0.5, y + ux * side * out + uy * run - 0.5, 1, 1);
    }
  }
  // the light running through it: two soft streaks from the card to the hero
  const seg = pts.slice(1).map((q, j) => Math.hypot(q[0] - pts[j][0], q[1] - pts[j][1])), total = seg.reduce((a, b) => a + b, 0);
  const at = dd => { let t = Math.max(0, Math.min(total, dd)), j = 0; while (j < seg.length - 1 && t > seg[j]) t -= seg[j++]; const k = t / (seg[j] || 1); return [pts[j][0] + (pts[j + 1][0] - pts[j][0]) * k, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * k]; };
  for (let b = 0; b < 2; b++) {
    const head = ((now / 1500 + b / 2 + i * 0.13) % 1) * (total + 14);
    for (let k = 0; k < 7; k++) { const [x, y] = at(head - k * 2), a = (1 - k / 7); g.fillStyle = k ? hexA(col, 0.5 * a) : 'rgba(255,255,255,0.95)'; g.beginPath(); g.arc(x, y, k ? 1.3 * a + 0.3 : 1, 0, Math.PI * 2); g.fill(); }
  }
  g.restore();
}
// the trace of place i, from the card to the hero's rim
function dcPath(i) {
  const S = dcSlots()[i], H = DC.hub, a = Math.atan2(S.y - H.y, S.x - H.x), e = [H.x + Math.cos(a) * (H.r + 4), H.y + Math.sin(a) * (H.r + 4)];
  if (!S.bend) return [[S.x, S.y], e];
  const dy = Math.abs(S.y - H.y), dx = Math.abs(S.x - H.x), sx = Math.sign(S.x - H.x), sy = Math.sign(S.y - H.y);
  return [[S.x, S.y], S.bend === 'h' ? [H.x + sx * (dy + H.r * 0.8), S.y] : [S.x, H.y + sy * (dx + H.r * 0.3)], e];
}
// THE SCENES behind the hero, painted once at a low size so they come up as chunky pixels. dcBand: stripes of sky, top to bottom
const dcBand = (g, cols, s, y0 = 0) => cols.forEach((c, i) => { g.fillStyle = c; g.fillRect(0, y0 + Math.floor(i * s / cols.length), 56, Math.ceil(s / cols.length) + 1); });
const dcPeak = (g, x, base, w, h, col, cap) => { g.fillStyle = col; for (let i = 0; i < h; i++) { const hw = Math.ceil(w * (h - i) / h); g.fillRect(x - hw, base - i, hw * 2, 1); } if (cap) { g.fillStyle = cap; for (let i = Math.floor(h * 0.68); i < h; i++) { const hw = Math.ceil(w * (h - i) / h); g.fillRect(x - hw, base - i, hw * 2, 1); } } };
const dcCloud = (g, x, y, w) => { g.fillStyle = '#ffffff'; g.fillRect(x, y, w, 3); g.fillRect(x + 2, y - 2, w - 5, 2); g.fillStyle = '#d8ecff'; g.fillRect(x + 1, y + 3, w - 2, 1); };
const dcStars = (g, s, n, seed, col = '#ffffff') => { const r = seededRng(seed); g.fillStyle = col; for (let i = 0; i < n; i++) g.fillRect(Math.floor(r() * s), Math.floor(r() * s * 0.7), 1, 1); };
const dcPine = (g, x, base, h, col) => { g.fillStyle = '#4a2c14'; g.fillRect(x, base - 2, 1, 2); g.fillStyle = col; for (let i = 0; i < h; i++) { const hw = Math.ceil((h - i) / 2); g.fillRect(x - hw + 1, base - 2 - i, hw * 2 - 1, 1); } };
const DC_SCENES = [
  { name: 'Arcane', draw(g, s) { dcBand(g, ['#281a11', '#4e3321', '#3a1a78', '#6a2ca8', '#a84ae0', '#6a2ca8', '#3a1a78', '#4e3321', '#281a11'], s); dcStars(g, s, 26, 5, '#e0c8ff'); } },
  { name: 'Sky', draw(g, s) { dcBand(g, ['#2a78e0', '#3a8cf0', '#54a4f8', '#74bcff', '#98d0ff', '#bce2ff'], s); dcCloud(g, 6, 14, 18); dcCloud(g, 32, 24, 16); dcCloud(g, 12, 40, 20); dcCloud(g, 38, 46, 14); } },
  { name: 'Mountain', draw(g, s) { dcBand(g, ['#4a9ae8', '#6ab0f0', '#8cc8f8', '#b0dcff', '#d0ecff'], s); dcCloud(g, 34, 10, 14); dcPeak(g, 40, 46, 20, 30, '#8a94a8', '#ffffff'); dcPeak(g, 16, 46, 22, 36, '#6a7488', '#ffffff'); dcPeak(g, 30, 50, 22, 18, '#4a5668', '#d8e4f0'); g.fillStyle = '#4a8a3a'; g.fillRect(0, 48, s, s - 48); g.fillStyle = '#3a6e2e'; g.fillRect(0, 52, s, s - 52); } },
  { name: 'Forest', draw(g, s) { dcBand(g, ['#8cd0f0', '#b0e0f0', '#d8f0e0'], s); g.fillStyle = '#58a84a'; g.fillRect(0, 34, s, s - 34); for (let i = 0; i < 9; i++) dcPine(g, i * 7 + 1, 38, 12, '#2e7a3a'); g.fillStyle = '#3e8a3a'; g.fillRect(0, 38, s, s - 38); for (let i = 0; i < 7; i++) dcPine(g, i * 9 + 3, 46, 16, '#1e5e2e'); g.fillStyle = '#2e6e2a'; g.fillRect(0, 46, s, s - 46); } },
  { name: 'Sea', draw(g, s) { dcBand(g, ['#e8603a', '#f08a4a', '#f8b060', '#ffd080'], 31); g.fillStyle = '#ffe8a0'; g.fillRect(20, 22, 16, 9); g.fillRect(23, 19, 10, 3); dcBand(g, ['#2a78b0', '#1e62a0', '#164e88', '#0e3a6e', '#583a25'], s - 31, 31); g.fillStyle = '#ffd080'; for (let i = 0; i < 8; i++) g.fillRect(22 + (i * 7) % 12, 33 + i * 2, 6, 1); g.fillStyle = '#8cc8e8'; for (let i = 0; i < 9; i++) g.fillRect((i * 13) % s, 34 + (i * 5) % 20, 5, 1); } },
  { name: 'Night', draw(g, s) { dcBand(g, ['#20150d', '#302014', '#442d1d', '#18285a'], s); dcStars(g, s, 40, 9); g.fillStyle = '#f0ecc8'; g.fillRect(36, 8, 9, 9); g.fillRect(38, 6, 5, 13); g.fillRect(34, 10, 13, 5); g.fillStyle = '#302014'; g.fillRect(39, 7, 7, 8); dcPeak(g, 14, 50, 22, 18, '#281a11'); dcPeak(g, 42, 50, 22, 14, '#342216'); g.fillStyle = '#20150d'; g.fillRect(0, 50, s, s - 50); } },
  { name: 'Volcano', draw(g, s) { dcBand(g, ['#1a0808', '#3a0e0e', '#6a1a10', '#a03014', '#d85a1e'], s); dcPeak(g, 28, 48, 24, 28, '#2a1a1a'); g.fillStyle = '#ff7a2a'; g.fillRect(25, 20, 7, 2); g.fillRect(27, 22, 3, 14); g.fillStyle = '#ffd23f'; g.fillRect(28, 18, 1, 22); g.fillRect(26, 14, 1, 4); g.fillRect(31, 11, 1, 5); g.fillStyle = '#1a0e0e'; g.fillRect(0, 48, s, s - 48); g.fillStyle = '#ff5a1a'; for (let i = 0; i < 6; i++) g.fillRect((i * 11 + 3) % s, 50 + (i * 3) % 6, 6, 1); } },
  { name: 'Snow', draw(g, s) { dcBand(g, ['#a8c8e0', '#c0d8ec', '#d8e8f4', '#ecf4fa'], s); dcPeak(g, 42, 42, 18, 18, '#d0dcea', '#ffffff'); for (let i = 0; i < 5; i++) dcPine(g, i * 11 + 4, 46, 12, '#3e6a6a'); g.fillStyle = '#ffffff'; g.fillRect(0, 45, s, s - 45); g.fillStyle = '#d8e8f4'; g.fillRect(6, 50, 16, 1); g.fillRect(30, 53, 18, 1); dcStars(g, s, 24, 3); } },
  { name: 'Sunset', draw(g, s) { dcBand(g, ['#3a1a6a', '#7a2a8a', '#c83a7a', '#f06a5a', '#f8a84a', '#ffd86a'], 42); g.fillStyle = '#fff0a0'; g.fillRect(22, 30, 12, 9); g.fillRect(25, 27, 6, 3); g.fillStyle = '#2a1430'; for (let i = 0; i < s; i++) g.fillRect(i, 42 - Math.floor(Math.abs(Math.sin(i / 7)) * 5), 1, 16); g.fillRect(0, 42, s, s - 42); } },
];
const DC_SCENE_C = {};
function dcScene(i) { i = (i || 0) % DC_SCENES.length; if (DC_SCENE_C[i]) return DC_SCENE_C[i]; const s = 56, c = document.createElement('canvas'); c.width = c.height = s; DC_SCENES[i].draw(c.getContext('2d'), s); return (DC_SCENE_C[i] = c); }
// the board that never changes, painted once: the dark page, its rings, chain and corner traces
let DC_BG = null;
function dcBackdrop() {
  if (DC_BG) return DC_BG; const c = document.createElement('canvas'); c.width = VW * RES; c.height = VH * RES; const g = c.getContext('2d'), B = DC.B, H = DC.hub; g.scale(RES, RES);
  const pg = g.createRadialGradient(H.x, H.y, 20, H.x, H.y, 170); pg.addColorStop(0, '#48301e'); pg.addColorStop(1, '#1c120c'); g.fillStyle = pg; g.fillRect(B.x, B.y, B.w, B.h); g.strokeStyle = '#5a6478'; g.lineWidth = 1; g.strokeRect(B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1);
  g.save(); g.beginPath(); g.rect(B.x, B.y, B.w, B.h); g.clip();
  g.fillStyle = 'rgba(160,190,255,0.5)'; const r = seededRng(77); for (let i = 0; i < 60; i++) g.fillRect(B.x + r() * B.w, B.y + r() * B.h, r() < 0.2 ? 1.5 : 0.8, r() < 0.2 ? 1.5 : 0.8);
  // the rainbow ring and its faint echo
  const rc = g.createConicGradient(-Math.PI / 2, H.x, H.y); ['#ff4a8a', '#ffb04a', '#ffe84a', '#4aff8a', '#4ad8ff', '#8a6aff', '#ff4ad8', '#ff4a8a'].forEach((q, i) => rc.addColorStop(i / 7, q));
  g.strokeStyle = rc; g.globalAlpha = 0.2; g.lineWidth = 7; g.beginPath(); g.arc(H.x, H.y, DC.ring, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 0.85; g.lineWidth = 1.6; g.stroke(); g.globalAlpha = 0.3; g.lineWidth = 1; g.beginPath(); g.arc(H.x, H.y, DC.ring + 9, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
  // the corners: a lit node with its traces running out along the edges
  for (const [x, y, col] of DC_CORNERS) {
    const sx = x < H.x ? 1 : -1, sy = y < H.y ? 1 : -1;
    [[[x + sx * 8, y], [x + sx * 30, y], [x + sx * 36, y + sy * 6]], [[x, y + sy * 8], [x, y + sy * 30], [x + sx * 6, y + sy * 36]], [[x + sx * 7, y + sy * 7], [x + sx * 18, y + sy * 18], [x + sx * 18, y + sy * 26]]].forEach(p => { dcTrace(g, p, col, 0.9); const [ex, ey] = p[p.length - 1]; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ex, ey, 1.3, 0, Math.PI * 2); g.fill(); });
    g.fillStyle = hexA(col, 0.25); g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2); g.fill(); g.strokeStyle = col; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 5.5, 0, Math.PI * 2); g.stroke(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, 2.4, 0, Math.PI * 2); g.fill();
  }
  // the gold chain round the hero
  for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2, x = H.x + Math.cos(a) * DC.chain, y = H.y + Math.sin(a) * DC.chain; g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2 + (i % 2 ? 0 : Math.PI / 2)); g.fillStyle = 'rgba(40,20,4,0.8)'; g.fillRect(-2.2, -1.4, 4.4, 2.8); g.strokeStyle = i % 2 ? '#ffd860' : '#c88a2a'; g.lineWidth = 0.9; g.strokeRect(-1.9, -1.1, 3.8, 2.2); g.restore(); }
  g.restore();
  return (DC_BG = c);
}
// DEPTH, drawn live over the painted backdrop (so it moves): the board darkens toward its edges, two rune rings turn
// against each other behind the rainbow ring, a six-point star turns slowly inside it, a band of light runs round the
// ring, motes drift up through it all, and the hero's medallion glows from behind
const DC_RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
function dcDepth(now) {
  const B = DC.B, H = DC.hub;
  ctx.save(); ctx.beginPath(); ctx.rect(B.x + 1, B.y + 1, B.w - 2, B.h - 2); ctx.clip();
  const vg = ctx.createRadialGradient(H.x, H.y, 60, H.x, H.y, 175); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,3,10,0.6)'); ctx.fillStyle = vg; ctx.fillRect(B.x, B.y, B.w, B.h);
  ctx.globalCompositeOperation = 'lighter';
  const back = ctx.createRadialGradient(H.x, H.y, 10, H.x, H.y, DC.ring + 26); back.addColorStop(0, `rgba(120,90,255,${0.16 + 0.05 * Math.sin(now / 900)})`); back.addColorStop(0.7, 'rgba(60,140,255,0.06)'); back.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = back; ctx.fillRect(B.x, B.y, B.w, B.h);
  for (const [r, sp, n, col, al] of [[DC.ring + 18, 1, 24, '150,190,255', 0.32], [DC.ring - 16, -1.6, 16, '255,200,120', 0.26]]) {   // the rune rings
    ctx.save(); ctx.translate(H.x, H.y); ctx.rotate(now / 14000 * sp);
    ctx.strokeStyle = `rgba(${col},${al * 0.6})`; ctx.lineWidth = 0.6; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.arc(0, 0, r + 5, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, r - 5, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    // (the rune letters round these rings were taken off, 2026-11-13, the user's wish; the turning dashed rings stay)
    ctx.restore();
  }
  ctx.save(); ctx.translate(H.x, H.y); ctx.rotate(-now / 20000);   // the star: two triangles
  ctx.strokeStyle = 'rgba(190,170,255,0.22)'; ctx.lineWidth = 0.9;
  for (const o of [0, Math.PI]) { ctx.beginPath(); for (let k = 0; k < 3; k++) { const a = o + k * Math.PI * 2 / 3 - Math.PI / 2; ctx.lineTo(Math.cos(a) * (DC.ring - 8), Math.sin(a) * (DC.ring - 8)); } ctx.closePath(); ctx.stroke(); }
  ctx.restore();
  const sw = now / 1800 % (Math.PI * 2);   // light running round the ring
  for (let k = 0; k < 14; k++) { const a = sw - k * 0.045; ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - k / 14)})`; ctx.lineWidth = 2.6 - k * 0.12; ctx.beginPath(); ctx.arc(H.x, H.y, DC.ring, a - 0.05, a); ctx.stroke(); }
  for (let i = 0; i < 26; i++) {   // motes
    const k = ((now / (7000 + (i % 5) * 1300)) + i * 0.137) % 1, x = B.x + ((i * 53.7) % B.w) + Math.sin(now / 1500 + i) * 6, y = B.y + B.h - k * B.h;
    ctx.globalAlpha = Math.sin(k * Math.PI) * 0.7; ctx.fillStyle = ['#8ad8ff', '#c8a0ff', '#ffd27a', '#8fffc0'][i % 4]; ctx.fillRect(Math.round(x), Math.round(y), i % 6 ? 1 : 2, i % 6 ? 1 : 2);
  }
  ctx.globalAlpha = 1;
  const hg = ctx.createRadialGradient(H.x, H.y, H.r - 4, H.x, H.y, H.r + 20), pu = 0.5 + 0.5 * Math.sin(now / 600); hg.addColorStop(0, `rgba(255,220,140,${0.35 + 0.15 * pu})`); hg.addColorStop(1, 'rgba(255,180,80,0)'); ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(H.x, H.y, H.r + 20, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// under each card: a soft shadow, and a glow in its element's colour that breathes; an empty place gets a faint well of light
function dcSlotBase(i, c, now) {
  const R = dcRect(i), S = dcSlots()[i];
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.45)'; rrect(ctx, R.x + 2, R.y + 3, R.w, R.h, 4); ctx.fill();
  ctx.globalCompositeOperation = 'lighter'; const col = c ? TF_RING[cardElement(c)] || '#c8c8d8' : '#3a5a8a', k = 0.5 + 0.5 * Math.sin(now / 520 + i);
  const g = ctx.createRadialGradient(S.x, S.y, 4, S.x, S.y, R.h * 0.85); g.addColorStop(0, hexA(col, c ? 0.28 + 0.14 * k : 0.1)); g.addColorStop(1, hexA(col, 0)); ctx.fillStyle = g; ctx.fillRect(S.x - R.h, S.y - R.h, R.h * 2, R.h * 2);
  ctx.restore();
}
function drawCircuitHub(game, now) {
  const H = DC.hub, pr = game.profile;
  ctx.save(); ctx.translate(H.x, H.y); ctx.rotate(now / 9000); const gg = ctx.createLinearGradient(-H.r, -H.r, H.r, H.r); gg.addColorStop(0, '#ffe9a8'); gg.addColorStop(0.5, '#c88a2a'); gg.addColorStop(1, '#6a4010'); ctx.fillStyle = gg;
  for (let i = 0; i < 14; i++) { ctx.rotate(Math.PI / 7); ctx.fillRect(-5, -H.r - 4, 10, 8); } ctx.restore();
  ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(H.x, H.y, H.r, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#4a2a08'; ctx.lineWidth = 1; ctx.stroke();
  const st = ctx.createLinearGradient(0, H.y - H.r, 0, H.y + H.r); st.addColorStop(0, '#f4f7fc'); st.addColorStop(1, '#6a7488'); ctx.strokeStyle = st; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.arc(H.x, H.y, H.r - 5, 0, Math.PI * 2); ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.arc(H.x, H.y, H.r - 7, 0, Math.PI * 2); ctx.clip(); ctx.imageSmoothingEnabled = false; ctx.drawImage(dcScene(pr.heroBg || 0), H.x - H.r + 7, H.y - H.r + 7, (H.r - 7) * 2, (H.r - 7) * 2); ctx.restore();
  ['#ff4ad8', '#4ad8ff', '#4aff8a', '#ffb04a'].forEach((col, i) => { const a = Math.PI / 4 + i * Math.PI / 2, x = H.x + Math.cos(a) * (H.r - 2), y = H.y + Math.sin(a) * (H.r - 2); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 4, y); ctx.lineTo(x, y + 4); ctx.lineTo(x - 4, y); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#fff4c0'; ctx.lineWidth = 0.6; ctx.stroke(); });
  ctx.save(); ctx.beginPath(); ctx.arc(H.x, H.y, H.r - 7, 0, Math.PI * 2); ctx.clip(); try { drawPlayerPreview(pr.cls, pr.look || {}, profileStats(pr).look, 'idle', 2, H.x, H.y + 16, 1.15, now, true); } catch (e) {} ctx.restore();
  const name = ((pr.look && pr.look.name) || 'HERO').toUpperCase(), w = dcHubW(pr), y = H.y + H.r - 8, pg = ctx.createLinearGradient(0, y, 0, y + 15); pg.addColorStop(0, '#4a2a14'); pg.addColorStop(1, '#1e0e06'); ctx.fillStyle = pg; rrect(ctx, H.x - w / 2, y, w, 15, 6); ctx.fill(); ctx.strokeStyle = goldFrameGrad(y, 15); ctx.lineWidth = 1.2; rrect(ctx, H.x - w / 2 + 0.5, y + 0.5, w - 1, 14, 6); ctx.stroke(); text(name, H.x, y + 7.5, '#ffffff', 7.5);
  for (let i = 0; i < 2; i++) { const B = dcHubBtn(pr, i), hov = hovered(B.x, B.y, B.w, B.h); ctx.fillStyle = hov ? '#5a4630' : '#302014'; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill(); ctx.strokeStyle = hov ? '#ffd860' : '#c9a85a'; ctx.lineWidth = 0.9; rrect(ctx, B.x + 0.4, B.y + 0.4, B.w - 0.8, B.h - 0.8, 3); ctx.stroke(); ctx.fillStyle = '#ffe9a8'; const cx = B.x + B.w / 2, cy = B.y + B.h / 2, s = i ? 1 : -1; ctx.beginPath(); ctx.moveTo(cx + s * 2.6, cy); ctx.lineTo(cx - s * 2, cy - 3.4); ctx.lineTo(cx - s * 2, cy + 3.4); ctx.closePath(); ctx.fill(); }
}
function drawCircuitSlot(pr, i, c, now, sel, hov) {
  const R = dcRect(i), S = dcSlots()[i];
  if (c) { if (c.tier >= 6) drawWingPair(S.x, R.y + 16, c.tier >= 9 ? 'cosmic' : c.tier >= 8 ? 'gold' : 'whitegold', 14, 30, now, 1, c.tier >= 9); const si = pr.spells.indexOf(c.uid); drawTFCard(c, R.x, R.y - (hov ? 2 : 0), R.w, R.h, now, { sel: sel || hov, badge: si >= 0 ? 'QER'[si] : '' }); }
  else {
    const g = ctx.createLinearGradient(0, R.y, 0, R.y + R.h); g.addColorStop(0, '#3e291a'); g.addColorStop(1, '#20150d'); ctx.fillStyle = g; rrect(ctx, R.x, R.y, R.w, R.h, 3); ctx.fill(); ctx.strokeStyle = '#6a4a28'; ctx.lineWidth = 2; rrect(ctx, R.x + 1, R.y + 1, R.w - 2, R.h - 2, 3); ctx.stroke(); ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; rrect(ctx, R.x + 3.5, R.y + 3.5, R.w - 7, R.h - 7, 2); ctx.stroke();
    // (no rune in an empty slot any more, 2026-11-13 the user: "remove the runes and the undefined": the list had ten runes for more
    // than ten slots, so the rest printed 'undefined')
  }
  if (sel) { ctx.strokeStyle = `rgba(255,255,255,${0.7 + 0.3 * Math.sin(now / 160)})`; ctx.lineWidth = 1.5; rrect(ctx, R.x - 2.5, R.y - 2.5, R.w + 5, R.h + 5, 4); ctx.stroke(); }
}
function drawCircuit(game, m, now) {
  const pr = game.profile, C = m.circuit, byId = id => pr.cards.find(c => c.uid === id), H = DC.hub, list = pickerList(pr, m), L = DC.L;
  drawSlatePage(PAGE_L); drawSlatePage(PAGE_R); pageHeader('MAGIC CIRCUIT', PAGE_L); ctx.drawImage(dcBackdrop(), 0, 0, VW, VH); dcDepth(now);
  for (let i = 0; i < dcSlots().length; i++) {   // the traces: dark while the place is empty, lit and running towards the hero with a card in it
    const c = byId(pr.deck[i]), pts = dcPath(i), col = c ? TF_RING[cardElement(c)] || '#c8c8d8' : '#523622';
    if (!c) { dcTrace(ctx, pts, col, 0.7); continue; }   // (an empty place: a faint dark thread)
    dcVein(ctx, pts, col, performance.now(), i); continue;   // (the live clock: the book can hold its cards still)
  }
  drawCircuitHub(game, now);
  for (let i = 0; i < dcSlots().length; i++) dcSlotBase(i, byId(pr.deck[i]), now);
  for (let i = 0; i < dcSlots().length; i++) { const R = dcRect(i); drawCircuitSlot(pr, i, byId(pr.deck[i]), now, C.cur === i, hovered(R.x, R.y, R.w, R.h)); }
  // the right page: your cards
  const P = DC.P; pageHeader(`YOUR DECK  ${pr.deck.length}/${deckMax(pr)}`, P);
  for (const ch of dcChips(pr)) { const on = (m.elFilter || null) === ch.id; ctx.fillStyle = on ? (ch.col ? hexA(ch.col, 0.35) : '#5a3e26') : '#2c1d12'; rrect(ctx, ch.x, ch.y, ch.w, ch.h, 3); ctx.fill(); ctx.strokeStyle = on ? (ch.col || '#ffd860') : '#5a4636'; ctx.lineWidth = 0.9; rrect(ctx, ch.x + 0.4, ch.y + 0.4, ch.w - 0.8, ch.h - 0.8, 3); ctx.stroke(); text(ch.label, ch.x + ch.w / 2, ch.y + 6.8, ch.col || (on ? '#ffe9a8' : '#b8a48a'), 6.5); }
  let hc = null;
  for (let i = 0; i < L.cols * L.rows; i++) {
    const j = C.scroll * L.cols + i, st = list[j], R = dcCell(i), hov = hovered(R.x, R.y, R.w, R.h), sel = C.list && C.lc === j; if (!st) { drawTFSlot(R.x, R.y, R.w, R.h, '', false, now); continue; }
    const si = st.cards.findIndex(x => pr.spells.includes(x.uid)), inDeck = st.cards.filter(x => pr.deck.includes(x.uid)).length, full = inDeck >= st.n; if (hov || sel) hc = st.c;
    drawTFCard(st.c, R.x, R.y - (hov ? 2 : 0), R.w, R.h, now, { sel: hov || sel, badge: si >= 0 ? 'QER'[pr.spells.indexOf(st.cards[si].uid)] : '', dim: full }); if (sel) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.strokeRect(R.x - 1.5, R.y - 1.5 - (hov ? 2 : 0), R.w + 3, R.h + 3); } if (st.n > 1) text(`×${st.n}`, R.x + R.w - 3, R.y + R.h - 16, '#ffe9a8', 5.8, 'right');
  }
  const rows = Math.ceil(list.length / L.cols); if (rows > L.rows) { const X = P.x + P.w - 8, Y = L.y, Hh = L.rows * (L.ch + L.gy) - L.gy; ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fillRect(X, Y, 2.4, Hh); ctx.fillStyle = '#ffd27a'; ctx.fillRect(X, Y + Hh * C.scroll / rows, 2.4, Hh * L.rows / rows); }
  if (!list.length) text('No cards of this element', P.x + P.w / 2, L.y + 80, '#9aa4b8', 7.5);
  if (C.pass) {   // every passive the ten cards give, added up
    const Q = { x: P.x + 11, y: 84, w: P.w - 22, h: 196 }, L2 = dcPassives(pr); ctx.fillStyle = '#24180f'; rrect(ctx, Q.x, Q.y, Q.w, Q.h, 4); ctx.fill(); ctx.strokeStyle = goldFrameGrad(Q.y, Q.h); ctx.lineWidth = 1; rrect(ctx, Q.x + 0.5, Q.y + 0.5, Q.w - 1, Q.h - 1, 4); ctx.stroke();
    goldTitle('ALL PASSIVES COMBINED', P.x + P.w / 2, Q.y + 11, 8.5, now); if (!L2.length) petInk('No passives in this deck yet', P.x + P.w / 2, Q.y + 60, '#c8d0e0', 8, 'center', false);
    const rowH = Math.min(24, (Q.h - 26) / Math.max(1, L2.length)), two = rowH > 18; L2.forEach((e, i) => { const y = Q.y + 24 + i * rowH; if (i % 2) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(Q.x + 3, y - 1, Q.w - 6, rowH); } petInk(`${PASSIVES[e.id].name}${e.n > 1 ? ` ×${e.n}` : ''}`, Q.x + 8, y + rowH / 2 - 0.5 - (two ? 5 : 0), '#ffe9a8', 7.5, 'left'); petInk(PASSIVES[e.id].fmt(e.v) + (e.capped ? ' (MAX)' : ''), two ? Q.x + 8 : Q.x + Q.w - 8, y + rowH / 2 - 0.5 + (two ? 5 : 0), e.capped ? '#ffd23f' : '#9fd8ff', 7, two ? 'left' : 'right', false); });
    popupButton({ ...dcTakeBtn(), label: 'TAKE OUT', col: '#c8d0de' }, now); popupButton({ ...dcPassBtn(), label: 'PASSIVES [P]', primary: true, col: '#ffd860' }, now); popupButton({ ...dcCloseBtn(), label: 'BACK', col: '#c8d0de' }, now); text('P or Esc: back to your cards', VW / 2, 350, '#c9c1a8', 7); return;
  }
  // the card you point at, or the place's card
  const IY = DC.info, ib = { x: P.x + 12, y: IY, w: P.w - 24, h: 68 }; ctx.fillStyle = 'rgba(22,15,9,0.75)'; rrect(ctx, ib.x, ib.y, ib.w, ib.h, 4); ctx.fill(); ctx.strokeStyle = '#563924'; ctx.lineWidth = 0.8; rrect(ctx, ib.x + 0.4, ib.y + 0.4, ib.w - 0.8, ib.h - 0.8, 4); ctx.stroke();
  const shown = hc || byId(pr.deck[C.cur]), cx = P.x + P.w / 2;
  if (shown) { const sp = cardSpell(shown), pv = cardPassives(shown)[0]; text(`${cardName(shown)} · ${RANKS[shown.tier]}`, cx, IY + 11, rankColor(shown.tier), 8); if (sp) wrap(`${sp.name} (${ELEMENTS[sp.el].name}) · ${sp.stat ? sp.desc : `${sp.power} power`} · ${sp.mp} MP`, ib.w - 12, 7).slice(0, 2).forEach((s, i) => petInk(s, cx, IY + 24 + i * 9, '#f0c27a', 7, 'center', false)); if (pv) wrap(`${passiveName(pv)}: ${PASSIVES[pv.id].fmt(passiveValue(pv.id, pv.tier))}`, ib.w - 12, 7).slice(0, 2).forEach((s, i) => petInk(s, cx, IY + 45 + i * 9, '#9fd8ff', 7, 'center', false)); }
  else { petInk(`Place ${C.cur + 1} is empty`, cx, IY + 26, '#f0e6d2', 9, 'center'); petInk('Tap a card to set it here', cx, IY + 44, '#c8d0e0', 8, 'center', false); }
  petInk(`Place ${C.cur + 1}`, ib.x + 4, IY + 62, '#ffe9a8', 6.5, 'left', false);
  const ask = m.circuit && m.circuit.allAsk > performance.now();
  popupButton({ ...dcTakeBtn(), label: 'TAKE OUT', danger: true, col: '#c8d0de' }, now); popupButton({ ...dcAllBtn(), label: ask ? 'SURE? CLICK' : 'UNEQUIP ALL', danger: true, col: ask ? '#ff9a8a' : '#c8d0de' }, now); popupButton({ ...dcPassBtn(), label: 'PASSIVES [P]', col: '#ffd860' }, now); popupButton({ ...dcCloseBtn(), label: 'CLOSE', col: '#c8d0de' }, now);
  text(C.list ? 'Arrows: choose · Enter: set · Esc: back to the board' : 'Arrows: place · Enter: cards · X: take out · B: background · P: passives · Q/E/R: spell key · Esc: close', VW / 2, 350, '#c9c1a8', 7);
}
// the deck's synergies on the Magic Circuit too (deckplus.js), on a small dark label under the hero
{
  const dc = drawCircuit;
  drawCircuit = (game, m, now) => {
    const r = dc(game, m, now), pr = game.profile; if (!pr || typeof deckSynergy !== 'function') return r;
    const L = deckSynText(deckSynergy(pr)), B = DC.B, t = L.length ? L.join(' · ') : 'no synergy yet';
    const sz = textW(t, 7) + 12 > B.w - 8 ? 6.5 : 7, tw = Math.min(B.w - 8, textW(t, sz) + 12), H = DC.hub, y = H.y + 50;   // (under the hero, in the ring's open middle: clear of every card)
    ctx.fillStyle = 'rgba(26,17,11,0.94)'; rrect(ctx, H.x - tw / 2, y - 7, tw, 14, 4); ctx.fill(); text(t, H.x, y, L.length ? '#ffd860' : '#c9c1a8', sz);
    return r;
  };
}

;
// ==== js/evilgate.js ====
'use strict';
// THE DARK TELEPORTER: now and then one tears open out in the zones and stays three minutes. Step on it and you are taken to a small dark court with one evil NPC and their familiar,
// both scaled to you. Beat them and they may drop buff cards (the Support cards): three giant cards appear, you take one, and you are sent back to where you stepped in.
// It runs on the Survival Rift's world (rifts.js), with w.rift.evil set. The Crooked Gate (sidequests.js) asks for three of them, and while it runs teleporters come twice as often.
const EVIL = { gap: [60000, 110000], chance: 0.35, life: 180000, near: 14, drop: 0.75, hp: 4, atk: 1.1, famHp: 1.5, famAtk: 0.3, tint: '#4a2080', col: '#c88aff', card: { w: 124, h: 178, y: 62, gap: 38 },
  names: ['Warlock Vane', 'Hexer Moll', 'Grave-Binder Ash', 'Cultist Sorrel', 'The Pale Tutor', 'Black Ilsa', 'Doctor Rue', 'Oathbreaker Kett', 'Mother Thorn', 'The Ember Monk'] };
function evilGateAt(w, x, y) { w.evilGate = { x, y, t: EVIL.life }; }
function evilGateTick(game, w, dt) {
  const p = w.player, G = w.evilGate;
  if (G) { G.t -= dt; if (G.t <= 0) { w.evilGate = null; return false; } if (!p.dead && Math.hypot(p.x - G.x, p.y - G.y) < EVIL.near) { enterEvil(game, G); return true; } return false; }
  if (w.evilT == null) w.evilT = rand(...EVIL.gap); if ((w.evilT -= dt) > 0) return false; w.evilT = rand(...EVIL.gap);
  const job = SIDE_QUESTS.some(Q => { const st = sqStep(game.profile, Q); return st && st.type === 'evil'; }); if (Math.random() >= EVIL.chance * (job ? 2 : 1)) return false;
  const here = regionOfX(p.x), R = here && here.zone >= 0 && Math.random() < 0.7 ? here : pick(REGIONS.filter(r => r.zone >= 0));
  for (let k = 0; k < 300; k++) {
    const x = (R.ox + 2 + Math.random() * (R.w - 4)) * T, y = (R.oy + 3 + Math.random() * (R.h - 5)) * T;
    if (!mapReach(w.map, x, y) || w.blocked(x, y) || Math.hypot(x - p.x, y - p.y) < 80) continue;
    evilGateAt(w, x, y); game.toast(`A dark teleporter tore open in ${ZONES[R.zone].name}!`, EVIL.col); return false;
  }
  return false;
}
// the teleporter is the game's own door portal (object 244:0, the carved stone archway), its dark doorway filled with a slow violet whirl
const EVIL_DOOR = { obj: ['244', 0], dark: 40 };
let EVIL_DOOR_ART = null;
function evilDoorArt() {   // the archway, and a mask of its dark doorway (the near-black pixels), made once
  if (EVIL_DOOR_ART) return EVIL_DOOR_ART; const im = img(D.objects.img), B = D.objects.banks[EVIL_DOOR.obj[0]]; if (!im || !im.complete || !B) return null;
  const r = D.objects.frames[B.f[EVIL_DOOR.obj[1]]], [sx, sy, w, h] = r, frame = document.createElement('canvas'); frame.width = w; frame.height = h; const g = frame.getContext('2d'); g.drawImage(im, sx, sy, w, h, 0, 0, w, h);
  const id = g.getImageData(0, 0, w, h), mask = document.createElement('canvas'); mask.width = w; mask.height = h; const m = mask.getContext('2d'), md = m.createImageData(w, h);
  for (let i = 0; i < id.data.length; i += 4) if (id.data[i + 3] > 200 && id.data[i] + id.data[i + 1] + id.data[i + 2] < EVIL_DOOR.dark) md.data[i + 3] = 255;
  m.putImageData(md, 0, 0);
  const whirl = document.createElement('canvas'); whirl.width = w; whirl.height = h;
  return (EVIL_DOOR_ART = { frame, mask, whirl, w, h });
}
function drawEvilGate(w, now) {
  const G = w.evilGate; if (!G) return; const k = 0.5 + 0.5 * Math.sin(now / 160), A = evilDoorArt();
  ctx.save();   // a dark violet pool at its foot (laid over the ground, not added as light: on bright grass that came out white)
  ctx.fillStyle = `rgba(40,10,80,${0.32 + k * 0.1})`; ctx.beginPath(); ctx.ellipse(G.x, G.y + 1, 22 + k * 2, 6.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(170,90,255,${0.35 + k * 0.25})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(G.x, G.y + 1, 22 + k * 2, 6.5, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  if (A) {
    const x = Math.round(G.x - A.w / 2), y = Math.round(G.y + 3 - A.h), q = A.whirl.getContext('2d'), cx = A.w / 2, cy = A.h * 0.62;
    q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, A.w, A.h);   // the whirl, in whole pixels: a deep violet ground and two arms of light turning
    q.fillStyle = '#1a0630'; q.fillRect(0, 0, A.w, A.h);
    for (let n = 0; n < 90; n++) { const t = n / 90, a = t * Math.PI * 5 - now / 420 + (n % 2) * Math.PI, rr = 2 + t * 22; q.fillStyle = n % 2 ? `rgba(200,130,255,${0.9 - t * 0.6})` : `rgba(120,60,220,${0.9 - t * 0.5})`; q.fillRect(Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr * 0.8), 1, 1); }
    q.fillStyle = `rgba(255,230,255,${0.6 + k * 0.4})`; q.fillRect(Math.round(cx) - 1, Math.round(cy) - 1, 2, 2);
    q.globalCompositeOperation = 'destination-in'; q.drawImage(A.mask, 0, 0);
    ctx.drawImage(A.frame, x, y); ctx.drawImage(A.whirl, x, y);
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';   // motes drifting up out of the doorway
  for (let i = 0; i < 6; i++) { const q = (now / 900 + i / 6) % 1; ctx.globalAlpha = Math.sin(q * Math.PI); ctx.fillStyle = i % 2 ? '#ffffff' : EVIL.col; ctx.fillRect(G.x + Math.sin(i * 2.3) * 11, G.y - 10 - q * 48, 1.6, 1.6); } ctx.restore();
  text('Teleporter', G.x, G.y - (A ? A.h + 6 : 76), EVIL.col, 8);
}
// the court is the ranked arena's temple floor without its two pools: a copy of the map with the water paved over in the court's
// own floor tile and walkable (the pools read as a pond), made once
let EVIL_COURT = null;
function evilCourtMap() {
  if (EVIL_COURT) return EVIL_COURT; const M0 = MAPS.arena2, floor = groundTile('arena2'); if (floor == null) return M0;
  const M = Object.assign({}, M0, { ground: M0.ground.slice(), overlay: M0.overlay.slice(), solid: M0.solid.slice(), paved: new Set(), waterShapes: null });   // (the pools are painted again as shapes over the tiles: not here)
  for (let i = 0; i < M.w * M.h; i++) { const t = (M.ground[i] & 0xff) - 1; if (t < 0 || !(waterTile(M.tileset, t) || REF_FLAT_WATER.includes(t))) continue; M.ground[i] = floor + 1; M.overlay[i] = 0; M.solid[i] = 0; M.paved.add(i); }
  const ts = tilesetImg(M.tileset), tc = document.createElement('canvas'); tc.width = tc.height = T; const tg = tc.getContext('2d'), watery = t => { tg.clearRect(0, 0, T, T); tg.drawImage(ts, (t % 16) * T, Math.floor(t / 16) * T, T, T, 0, 0, T, T); const d = tg.getImageData(0, 0, T, T).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (isWaterPx(d[k], d[k + 1], d[k + 2])) n++; return n > T * T * 0.2; };
  for (let i = 0; i < M.w * M.h; i++) { const t = (M.ground[i] & 0xff) - 1; if (t >= 0 && !M.paved.has(i) && [1, -1, M.w, -M.w].some(d => M.paved.has(i + d)) && watery(t)) { M.ground[i] = floor + 1; M.overlay[i] = 0; M.solid[i] = 0; M.paved.add(i); } }   // (a pool's spout, half water: paved too)
  return (EVIL_COURT = M);
}
function enterEvil(game, G) {
  const outside = game.world, p = outside.player, pr = game.profile, R = regionOfX(G.x) || REGIONS.find(r => r.zone >= 0), Z = ZONES[Math.max(0, R.zone)], w = mapWorld('arena2'), name = pick(EVIL.names), who = pick(charList('n')), [sx, sy] = ARENA2.p1, [ex, ey] = ARENA2.p2;
  outside.evilGate = null; w.rift = { evil: true, zone: Math.max(0, R.zone), name, t: 1, kills: 0 }; w.name = 'The Dark Court'; const CM = evilCourtMap(); w.map = CM; w.blocked = blockedFn(w); w.tileSolid = (x, y) => mapSolidAt(CM, x, y); if (CM.paved) w.objects = w.objects.filter(o => !CM.paved.has(Math.floor(o.y / T) * CM.w + Math.floor(o.x / T))); w.bg = tintCanvas(tintCanvas(renderMapBg(CM), EVIL.tint), EVIL.tint);   // (whatever stood in the pools goes with them)
  const party = outside.actors.filter(a => a === p || (a.ally && a.owner === p)); outside.actors = outside.actors.filter(a => !party.includes(a));
  for (const a of party) { a.x = sx * T + 8 + (a === p ? 0 : rand(-14, 14)); a.y = sy * T + 8 + (a === p ? 0 : 10); a.vx = a.vy = 0; a.state = 'free'; setAnim(a, 'idle', true); w.actors.push(a); }
  const m = makeMercenary(pr, p, ex * T + 8, ey * T + 8), S = charSrc(who.id), rec = charRec(S, charSeq(S, 'idle', 2)[0][0]);
  Object.assign(m, { hunter: false, boss: true, evil: true, charId: who.id, label: name, bank: partnerBank(who.id), h: rec[3], maxHp: Math.round(p.maxHp * EVIL.hp), atk: m.atk * EVIL.atk }); m.hp = m.maxHp;
  const f = makeMonster(pick(Z.mobs.filter(id => D.monsters[id])), Math.max(0, Math.min(9, Math.floor((pr.lv || 1) / 8))), m.x + 30, m.y + 16);
  Object.assign(f, { evil: true, label: `${name}'s Familiar`, scale: 1.3, aggro: true, home: { x: f.x, y: f.y }, maxHp: Math.round(p.maxHp * EVIL.famHp), atk: p.atk * EVIL.famAtk }); f.hp = f.maxHp;
  giveKit(m, pick(WILD_KITS)); m.label = name; m.wildKit = true;   // a boss's way of fighting, under their own name
  w.actors.push(m, f); w.player = p; w.portals = []; w.from = { x: G.x, y: G.y + 18 };
  w.onKill = q => onMonsterKill(game, w, q);
  w.onPlayerDown = () => { game.toast(`${name} laughs as you are thrown out.`, '#ff8a8a'); w.leaveT = 1600; w.rift.failed = true; };
  game.outside = outside; game.world = w; w.flash = { t: 0, dur: 700, col: '#a040ff' }; game.toast(`The teleporter pulled you into ${name}'s Dark Court! Beat ${name} and the familiar to get out.`, EVIL.col);
  w.rift.lines = [`My door caught another hunter!`, `Beat me and my pet, and I'll let you out.`]; w.rift.lineT = 600;   // (spoken in turn, evilTick)
}
// a frame in the court: once both have fallen, a moment for it to land, then the reward
function evilTick(game, w, dt) {
  const Rf = w.rift; if (Rf.failed) return;
  const boss = w.actors.find(a => a.evil && a.boss && !a.dead);   // the court's keeper says their lines one after another, in a bubble
  if (boss && boss.say && (boss.say.t -= dt) <= 0) boss.say = null;
  if (boss && Rf.lines && Rf.lines.length && !boss.say && (Rf.lineT -= dt) <= 0) { boss.say = { s: Rf.lines.shift(), t: 2800 }; Rf.lineT = 250; }
  if (!boss && w.actors.some(a => a.say && a.evil)) for (const a of w.actors) if (a.evil) a.say = null;
  if (Rf.won == null) { if (!w.actors.some(a => a.evil && !a.dead && !a.remove)) { Rf.won = 900; for (const d of w.drops) if (d.kind !== 'coin') game.pickup(d); w.drops = w.drops.filter(d => d.kind === 'coin'); } return; }
  if ((Rf.won -= dt) > 0 || Rf.paid) return; Rf.paid = true;
  const Z = ZONES[Rf.zone], pr = game.profile, gold = 300 * (Rf.zone + 1) + (pr.lv || 1) * 20; pr.gold = (pr.gold || 0) + gold; game.gainExp(killExp(Z.ranks[1]) * 12); bumpStat('evils'); questEvent(game, 'evil'); game.toast(`${Rf.name} is beaten! +${gold} G`, '#ffd23f'); game.save();
  if (Math.random() >= EVIL.drop) { game.toast('They dropped no cards. The court starts to fade.', '#c9c1a8'); w.leaveT = 1800; return; }
  game.openMenu({ type: 'evilpick', cards: evilCards(Z), cur: 1, t: 0 });
}
// three different kinds of buff card, a rank above the zone at best
function evilCards(Z) {
  const kinds = Object.keys(SUPPORT).sort(() => Math.random() - 0.5).slice(0, 3);
  return kinds.map(k => makeCard(`sup_${k}${Math.floor(Math.random() * 10)}`, Math.min(9, rollRank(Z) + (Math.random() < 0.3 ? 1 : 0))));
}
const evilRect = i => { const C = EVIL.card; return { x: VW / 2 - C.w / 2 + (i - 1) * (C.w + C.gap), y: C.y, w: C.w, h: C.h }; };
function evilTake(game, m, i) { const c = m.cards[i]; game.pickup({ kind: 'card', item: c, force: true }); game.closeMenu(); game.toast(`You took ${cardName(c)}. The others crumble to ash.`, '#ffd23f'); game.save(); exitRift(game); }
function updateEvilPick(game, m, dt) {
  m.t += dt; if (m.t < 500) return; const k = navInput(); if (k.l) m.cur = (m.cur + 2) % 3; if (k.r) m.cur = (m.cur + 1) % 3;
  for (let i = 0; i < 3; i++) { const R = evilRect(i); if (clicked(R.x, R.y, R.w, R.h)) { evilTake(game, m, i); return; } if (hovered(R.x, R.y, R.w, R.h)) m.cur = i; }
  if (k.ok) evilTake(game, m, m.cur);
}
function drawEvilPick(game, m, now) {
  ctx.fillStyle = 'rgba(8,2,18,0.86)'; ctx.fillRect(0, 0, VW, VH); const rays = ctx.createRadialGradient(VW / 2, 150, 20, VW / 2, 150, 300); rays.addColorStop(0, 'rgba(170,80,255,0.35)'); rays.addColorStop(1, 'rgba(170,80,255,0)'); ctx.fillStyle = rays; ctx.fillRect(0, 0, VW, VH);
  goldTitle('CHOOSE ONE', VW / 2, 26, 18, now); petInk('The other two crumble to ash', VW / 2, 45, '#d8c8f0', 9, 'center', false);
  m.cards.forEach((c, i) => {
    const R = evilRect(i), sel = m.cur === i, k = Math.min(1, m.t / (300 + i * 100)), s = 1 - (1 - k) * (1 - k), sp = cardSpell(c), rise = (1 - s) * 40, lift = sel ? 4 : 0; ctx.save(); ctx.globalAlpha = s;
    if (sel) { ctx.save(); ctx.shadowColor = TF_RING[cardElement(c)] || '#ffd860'; ctx.shadowBlur = 16 * RES; ctx.fillStyle = '#141822'; rrect(ctx, R.x, R.y + rise - lift, R.w, R.h, 8); ctx.fill(); ctx.restore(); }
    drawTFCard(c, R.x, R.y + rise - lift, R.w, R.h, now, { name: true, sel }); if (!sel) { ctx.fillStyle = 'rgba(6,2,14,0.3)'; rrect(ctx, R.x, R.y + rise, R.w, R.h, 8); ctx.fill(); }
    const cx = R.x + R.w / 2, ty = R.y + R.h + 12; text(`${cardName(c)} · ${rankStr(c)}`, cx, ty, rankColor(c.tier), 8.5); wrap(sp.desc || '', R.w + 26, 7.5).slice(0, 3).forEach((s2, j) => petInk(s2, cx, ty + 13 + j * 10, '#f0e6d2', 7.5, 'center', false)); ctx.restore();
  });
  petInk('←/→: choose · Enter or tap: take it', VW / 2, VH - 8, '#c9c1a8', 8, 'center', false);
}
function drawEvilOverlay(w, now) {
  const Rf = w.rift, tw = Math.max(150, textW(Rf.name, 9) + 30), x = VW / 2 - tw / 2; ctx.fillStyle = 'rgba(20,4,36,0.75)'; rrect(ctx, x, 8, tw, 26, 7); ctx.fill(); ctx.strokeStyle = EVIL.col; ctx.lineWidth = 1; rrect(ctx, x + 0.5, 8.5, tw - 1, 25, 7); ctx.stroke();
  text(Rf.name, VW / 2, 16, '#ffffff', 9); text(Rf.won != null ? 'Beaten' : `${w.actors.filter(a => a.evil && !a.dead).length} left`, VW / 2, 27, EVIL.col, 6.5);
}

;
// ==== js/layerswords.js ====
'use strict';
// LAYER SWORDS: while the hero is LAYERED (transcended), three little swords of the layer's element hover behind them and,
// one after another, loop out through the nearest foe and back — like the Zenith's blades. Each pass nicks it for very
// little (12% of the hero's attack, in the layer's element); they are there for the look and a small steady chip.
const LSWORD = { n: 3, range: 160, fly: 520, rest: [260, 460], dmg: 0.12, trail: 6, fan: 0.5 };
const LSWORD_ART = {};
// the swords are the game's own sword icons (item icons 0-19, drawn on the diagonal, point up-right), one per layer in its colours
const LSWORD_ICON = { holy: 9, lightning: 4, fire: 17, water: 1, earth: 0, grass: 16, wind: 14, dark: 13 };
function lswordArt(el) {   // the icon at 2x, whole pixels; tilt turns it upright when drawn; with its dark silhouette for a drop shadow
  if (LSWORD_ART[el]) return LSWORD_ART[el];
  const b = D.icons.items, im = img(b.img), r = b.frames[LSWORD_ICON[el] ?? 4]; if (!im || !im.complete || !im.naturalWidth || !r) return lswordFallback();
  const k = 2, c = document.createElement('canvas'); c.width = r[2] * k; c.height = r[3] * k; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(im, r[0], r[1], r[2], r[3], 0, 0, c.width, c.height);
  const sh = document.createElement('canvas'); sh.width = c.width; sh.height = c.height; const q = sh.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = 'rgba(0,0,0,0.42)'; q.fillRect(0, 0, c.width, c.height);
  c.shadow = sh; c.tilt = -Math.PI / 4;
  return (LSWORD_ART[el] = c);
}
let LSWORD_BLANK = null;
const lswordFallback = () => LSWORD_BLANK || (LSWORD_BLANK = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }));   // (the icons not loaded yet: nothing, and no caching)
// draw a sword: its shadow a little down-right, then the sword turned on its long axis (spin: 1 face on, 0 edge on, below 0 the far face)
function swordBlit(im, x, y, rot, alpha, sc = 1, spin = 1) {
  const sx = Math.sign(spin || 1) * Math.max(0.22, Math.abs(spin)), w = im.width * sc, h = im.height * sc;
  const t = im.tilt || 0;   // (the icon lies on the diagonal: turned upright inside the spin, so it still spins along its blade)
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(Math.round(x) + 2 * sc, Math.round(y) + 3 * sc); ctx.rotate(rot); ctx.scale(sx, 1); ctx.rotate(t); if (im.shadow) ctx.drawImage(im.shadow, -w / 2, -h / 2, w, h); ctx.restore();
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(rot); ctx.scale(sx, 1); ctx.rotate(t); ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore();
}
// where a resting sword waits: on the FUSION CIRCLE behind the hero's back (the Layer sigil that stands up when C raises the Guardian
// Halo, drawLayerSigil), fanned round its upper rim, points out (2026-11-18, the user: "i meant the fusion circle that shows up
// after, so layer is used then fusion and swords fly from the circle behind the hero"). Only while that circle stands.
const lsigilCentre = (a, now) => ({ x: a.x + (a.lsigOff || 0), y: a.y - (a.z || 0) - LSIGIL.lift + Math.sin(now / 520) * 1.5 });
// (2026-11-18, the user: "swap swords to cards, the fusion card is what attacks not the swords"): what rests on the circle and flies
// out are the cards your fusion card was made from, each striking with its own spell (LCARD.k of its power, raised by attack like the
// Halo's fuel) in its own element.
// (2026-12-07, the user: "those cards only appear when 1 man army is trigered if not it just uses the basic skill of that fusion", BUILD IT):
// withHalo false: the Guardian Halo no longer brings the fusion card's cards out onto its circle; they come only with One Man Army
const LCARD = { k: 0.25, w: 12, h: 17, max: 4, withHalo: false };
const fusionParts = c => !c ? [] : c.fusion ? c.fusion.flatMap(x => x.fusion ? fusionParts(x) : [x]) : [c];
function lswordRest(a, i, now) {
  const n = (a.lswords && a.lswords.length) || LSWORD.n, c = lsigilCentre(a, now), th = -Math.PI / 2 + (i - (n - 1) / 2) * 0.8, R = LSIGIL.r + 9;
  return { x: c.x + Math.cos(th) * R * (a.lsigSq == null ? 1 : 0.55 + 0.45 * a.lsigSq), y: c.y + Math.sin(th) * R + Math.sin(now / 380 + i * 2) * 1.2, rot: (i - (n - 1) / 2) * 0.35 };   // (a card stands upright, tilted a little with its place in the fan)
}
function layerSwordsTick(world, a, dt) {
  if (a.kind !== 'player') return;
  if (!(a.transcend > 0) || a.dead) { a.lswords = null; a.lbeams = null; a.ghalo = null; return; }
  const now = performance.now();
  if (!a.lswords) { a.lswords = Array.from({ length: LSWORD.n }, (_, i) => ({ i, mode: 'rest', wait: 0, trail: [], intro: now + i * 70, cool: 0 })); a.lswordsOut = false; }   // (intro: they rise out of the hero, drawLayerSwords)
  if (a.fsword) { bigSwordTick(world, a, dt, now); return; }   // fused into the big sword (C): it fights alone until its fuel runs out
  for (const s of a.lswords) s.cool = Math.max(0, (s.cool || 0) - dt);
  if (a.ghalo) a.ghalo.cd = Math.max(0, a.ghalo.cd - dt);
  lswordsFly(world, a, dt, now);
  a.lbeams = (a.lbeams || []).filter(B => { B.t += dt; if (!B.hit && B.t >= B.delay + LBEAM.fly) { B.hit = true; const o = B.foe; if (!o.dead) dealDamage(world, a, o, B.dmg ? { base: B.dmg, el: layerPal(a).dmg, spell: true, status: true, pop: 160, push: 40 } : { base: (a.atk || 10) * LSWORD.dmg, el: layerPal(a).dmg, spell: true, plain: true, pop: 90 }); } return B.t < B.delay + LBEAM.fly + LBEAM.fade; });
}
// THE SWORDS FLY AGAIN (2026-11-18, the user: "magic circle has the swords that fly and hit the enemies, we had something like
// that"; the halo's beams had replaced them). Each sword rests in the fan behind the hero; when a foe is within LSWORD.range it
// loops out through it and home (lswordPos), nicking it once as it passes (LSWORD.dmg of attack, in the layer's element), then
// rests a moment. One sword leaves at a time; a basic attack sends every resting sword at once (fireLayerBeams).
function lswordLaunch(world, a, s, foe, now) {
  const r = lswordRest(a, s.i, now);
  Object.assign(s, { mode: 'fly', foe, u: 0, sx: r.x, sy: r.y, side: s.i % 2 ? 1 : -1, hit: false, trail: [] });
}
const LSFADE = 400;
function lswordsFly(world, a, dt, now) {
  if (a.fblade) return;
  // no fusion circle, no cards: when it ends they fade over LSFADE ms where they are (a flying one keeps drifting along its loop), then go
  // (2026-11-19: they used to vanish mid-flight)
  if (!a.ghalo || !LCARD.withHalo) {
    if (a.lswordsOut) {
      if (!a.lsFade) a.lsFade = now;
      for (const s of a.lswords) if (s.mode === 'fly') { s.u = Math.min(1, s.u + dt / LSWORD.fly); s.hit = true; const q = lswordPos(s, a, now); s.trail.unshift(q); s.trail.length = Math.min(s.trail.length, LSWORD.trail); }
      if (now - a.lsFade > LSFADE) { a.lswordsOut = false; a.lsFade = 0; for (const s of a.lswords) Object.assign(s, { mode: 'rest', trail: [], foe: null }); }
    }
    return;
  }
  a.lsFade = 0;
  if (!a.lswordsOut) { a.lswordsOut = true; const P = fusionParts(a.fusion).slice(0, LCARD.max); a.lswords = (P.length ? P : [null, null, null]).map((card, i) => ({ i, card, mode: 'rest', intro: now + 150 + i * 110, wait: 0, trail: [], cool: 0 })); }   // (the fusion card's cards come out of the circle as it appears)
  const foes = enemiesOf(world, a).filter(o => !o.dead && dist(a, o) < LSWORD.range).sort((p, q) => dist(a, p) - dist(a, q));
  for (const s of a.lswords) {
    if (s.mode === 'fly') {
      s.u += dt / LSWORD.fly;
      if (!s.hit && s.u >= 0.45) { s.hit = true; if (s.foe && !s.foe.dead) { const sp = s.card && cardSpell(s.card); dealDamage(world, a, s.foe, sp ? { base: sp.power * (1 + (a.atk || 10) / 40) * LCARD.k, el: sp.el, spell: true, plain: true, pop: 90 } : { base: (a.atk || 10) * LSWORD.dmg, el: layerPal(a).dmg, spell: true, plain: true, pop: 90 }); } }
      const q = lswordPos(s, a, now); s.trail.unshift(q); s.trail.length = Math.min(s.trail.length, LSWORD.trail);
      if (s.u >= 1) { s.mode = 'rest'; s.trail = []; s.foe = null; s.wait = now + LSWORD.rest[0] + Math.random() * (LSWORD.rest[1] - LSWORD.rest[0]); }
    }
  }
  if (!foes.length || a.lswords.some(s => s.mode === 'fly' && s.u < 0.3)) return;   // (one leaves at a time)
  const s = a.lswords.find(s => s.mode !== 'fly' && !(s.wait > now) && !(s.intro > now - 380)); if (!s) return;
  lswordLaunch(world, a, s, foes[s.i % foes.length], now);
}
// (old) THREE BEAMS OF LIGHT: with every basic attack while LAYERED (combat.js), each of the three beams behind the hero shoots a lance
// of light at a foe nearby (the nearest three, or all at the one), nicking it for 12% of the hero's attack in the layer's element
const LBEAM = { range: 170, fly: 110, fade: 260, cool: 380 };
function fireLayerBeams(world, a) {
  if (!a.lswords || a.fsword || !a.ghalo || !a.lswordsOut) return;
  const foes = enemiesOf(world, a).filter(o => !o.dead && dist(a, o) < LBEAM.range).sort((p, q) => dist(a, p) - dist(a, q)).slice(0, 3); if (!foes.length) return;
  const now = performance.now();
  a.lswords.forEach((s, k) => { if (s.mode === 'fly' || a.fblade) return; lswordLaunch(world, a, s, foes[k % foes.length], now); s.u = -k * 0.12; });   // (now: every resting sword flies, a beat apart)
}
// a flying sword's place on its loop: out from where it rested, through the foe and a little past, round and home
function lswordPos(s, a, now) {
  if (s.u < 0) { const r = lswordRest(a, s.i, now); return { x: r.x, y: r.y }; }
  const o = s.foe, r = lswordRest(a, s.i, now), tx = o ? o.x : r.x, ty = o ? o.y - (o.h || 26) * (o.scale || 1) * 0.45 : r.y;
  const dx = tx - s.sx, dy = ty - s.sy, len = Math.hypot(dx, dy) || 1, ax = dx / len, ay = dy / len, L = (len + 14) / 2, W = Math.max(10, L * 0.45) * s.side;
  const th = s.u * Math.PI * 2, cx = s.sx + ax * L, cy = s.sy + ay * L, home = Math.max(0, s.u - 0.8) / 0.2;   // (the last stretch eases into its resting place, which moves with the hero)
  const x = cx - ax * L * Math.cos(th) - ay * W * Math.sin(th), y = cy - ay * L * Math.cos(th) + ax * W * Math.sin(th);
  return { x: x + (r.x - s.sx) * home, y: y + (r.y - s.sy) * home };
}
// a small card in the world: the card's own mini face (drawCardFront), turned and spun on its upright axis (spin 1 face on)
function lcardBlit(c, x, y, rot, alpha, spin, now) {
  const w = LCARD.w, h = LCARD.h, sx = Math.sign(spin || 1) * Math.max(0.2, Math.abs(spin));
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(rot); ctx.scale(sx, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-w / 2 + 1.5, -h / 2 + 2, w, h);
  // (picture only, 2026-11-19, the user: "remove the letter from cards floating when using fusion"): a frame in the card's rank colour,
  // a dark face warmed by it, and the card's character filling it; no rank letter, name or numbers
  if (sx > 0) {
    // (then, the user: "the real card art but it doesn't have the rank on it": the game's own trading-card frame, without its rank)
    let ok = false; try { ok = typeof drawCardFrameArt === 'function' && drawCardFrameArt(c, -w / 2, -h / 2, w, h, now, { noRank: true, bare: true }); } catch (e) {}
    if (!ok) {   // (the frame art not loaded yet: the plain face)
      const face = ctx.createLinearGradient(0, -h / 2, 0, h / 2); face.addColorStop(0, '#4a3524'); face.addColorStop(1, '#1e140c');
      ctx.fillStyle = face; rrect(ctx, -w / 2, -h / 2, w, h, 2); ctx.fill();
      ctx.save(); rrect(ctx, -w / 2, -h / 2, w, h, 2); ctx.clip();
      try { monsterPreview(c.sp, -w / 2 + 1, -h / 2 + 1.5, w - 2, h - 3, c.tier || 0, 0, 'idle', 1); } catch (e) {}
      ctx.restore();
    }
  }
  else drawCardBack(-w / 2, -h / 2, w, h, now);
  ctx.restore();
}
function drawLayerSwords(a, now) {
  if (!a.lswords || !(a.transcend > 0)) return;
  drawLayerHalo(a, now);   // (the Guardian Halo's ring is drawn behind the hero instead: world.js, with the sigil)
  if (a.fsword) { drawBigSword(a, now); return; }
  if (a.fblade && performance.now() >= a.fblade.t0) { const e = performance.now() - a.fblade.t0; if (e < FBLADE.gather + FBLADE.merge + FBLADE.fall) return; }   // (while they are the Fusion Blade they are not behind you)
  const P = layerPal(a);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const shaft = (x, y, h, wd, al) => {   // a soft column of light, bright in the middle
    const g = ctx.createLinearGradient(x - wd, 0, x + wd, 0); g.addColorStop(0, `rgba(${P.glow},0)`); g.addColorStop(0.5, `rgba(${P.glow},${al})`); g.addColorStop(1, `rgba(${P.glow},0)`); ctx.fillStyle = g; ctx.fillRect(x - wd, y - h / 2, wd * 2, h);
    ctx.fillStyle = `rgba(255,255,255,${al * 0.8})`; ctx.fillRect(Math.round(x) - 0.5, y - h / 2 + 2, 1, h - 4);
  };
  ctx.restore();
  const im = lswordArt(a.layerEl || 'holy');
  if (!a.lswordsOut || (!a.ghalo && !a.lsFade)) return;   // (out only while the fusion circle stands, or fading after it)
  const fadeK = a.lsFade ? Math.max(0, 1 - (now - a.lsFade) / LSFADE) : 1; ctx.save(); ctx.globalAlpha *= fadeK;
  for (const s of a.lswords) {
    const k = s.intro ? Math.max(0, Math.min(1, (now - s.intro) / 380)) : 1;
    if (s.mode === 'fly' && s.u >= 0) {
      const q = lswordPos(s, a, now), nx = lswordPos({ ...s, u: Math.min(1, s.u + 0.03) }, a, now), rot = Math.atan2(nx.y - q.y, nx.x - q.x) + Math.PI / 2;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (let i = 1; i < s.trail.length; i++) { ctx.strokeStyle = `rgba(${P.glow},${0.45 * (1 - i / s.trail.length)})`; ctx.lineWidth = 3 * (1 - i / s.trail.length) + 0.5; ctx.beginPath(); ctx.moveTo(s.trail[i - 1].x, s.trail[i - 1].y); ctx.lineTo(s.trail[i].x, s.trail[i].y); ctx.stroke(); }
      ctx.restore();
      if (s.card) lcardBlit(s.card, q.x, q.y, now / 70 + s.i, 1, Math.cos(now / 55 + s.i), now); else swordBlit(im, q.x, q.y, rot, 1, 0.8, Math.cos(now / 60 + s.i));   // (a thrown card spins)
    } else {
      const r0 = lswordRest(a, s.i, now), c = lsigilCentre(a, now), r = { x: c.x + (r0.x - c.x) * k, y: c.y + (r0.y - c.y) * k };   // (sliding out of the circle's middle as they appear)
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(r.x, r.y, 0, r.x, r.y, 9); g.addColorStop(0, `rgba(${P.glow},${0.35 * k})`); g.addColorStop(1, `rgba(${P.glow},0)`); ctx.fillStyle = g; ctx.fillRect(r.x - 9, r.y - 9, 18, 18); ctx.restore();
      if (s.card) lcardBlit(s.card, r.x, r.y, r0.rot, k, 1, now); else swordBlit(im, r.x, r.y, r0.rot, k, 0.8, 1);
    }
  }
  ctx.restore();   // (the fade's save)
}
// THE HALO: a ring of light floating over the head while LAYERED, in the layer's colours, tilted like a disc and slowly glinting round
// a pixel ring, 11 x 4, one pixel thick: the far edge in the bright colour, the near edge in the body colour, outlined dark
const HALO_PX = ['..ooooooo..', '.o.......o.', '.o.......o.', '..ooooooo..'];
const haloTop = (a, now) => ({ x: Math.round(a.x) - 5, y: Math.round(a.y - a.z - (a.h || 28) * (a.scale || 1) + 1 + (Math.sin(now / 520) > 0.6 ? -1 : 0)) });
// the three lights on the halo, where the beams leave it: its left end, the middle of its far edge, its right end
function haloPoint(a, i, now) { const t = haloTop(a, now), [dx, dy] = [[1.5, 1.5], [5.5, 0.5], [9.5, 1.5]][i] || [5.5, 0.5]; return { x: t.x + dx, y: t.y + dy }; }
function drawLayerHalo(a, now) {
  const P = layerPal(a), { x, y } = haloTop(a, now);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x + 5.5, y + 2, 1, x + 5.5, y + 2, 9); g.addColorStop(0, `rgba(${P.glow},0.28)`); g.addColorStop(1, `rgba(${P.glow},0)`); ctx.fillStyle = g; ctx.fillRect(x - 4, y - 7, 19, 18);
  ctx.globalCompositeOperation = 'source-over';
  const px = (cx, cy, c) => { ctx.fillStyle = c; ctx.fillRect(x + cx, y + cy, 1, 1); };
  HALO_PX.forEach((row, r) => { for (let c = 0; c < row.length; c++) if (row[c] === 'o') { for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { const rr = r + dy, cc = c + dx; if (!(HALO_PX[rr] && HALO_PX[rr][cc] === 'o')) px(cc, rr, P.halo); } } });   // the dark outline
  HALO_PX.forEach((row, r) => { for (let c = 0; c < row.length; c++) if (row[c] === 'o') px(c, r, r === 0 ? P.inner : r === 3 ? P.body : P.bloom); });
  const k = Math.floor(now / 110) % 18, ring = [[2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [7, 0], [8, 0], [9, 1], [9, 2], [8, 3], [7, 3], [6, 3], [5, 3], [4, 3], [3, 3], [2, 3], [1, 2], [1, 1]];   // the glint going round, a pixel at a time
  px(ring[k][0], ring[k][1], '#ffffff');
  ctx.restore();
}


// THE FUSION BLADE: picking the fusion card into a LAYERED skill. The swords leave the hero, gather high over the foe, spin
// together into one giant sword of the layer's element and plunge it down through them. All of the fusion card's power:
// a tenth from each sword as it passes the foe on the way up, the rest when the blade lands.
const FBLADE = { gather: 380, merge: 300, fall: 170, hold: 520, up: 74, scale: 2.2, small: 0.1 };
function fusionBlade(world, a, tp, target, total, delay) {
  const el = a.layerEl || 'holy', P = LAYER_ELS[el] || LAYER_ELS.holy, t0 = performance.now() + delay, F = FBLADE, land = delay + F.gather + F.merge + F.fall;
  a.fblade = { x: tp.x, y: tp.y, t0, el, from: (a.lswords || []).map((s, i) => lswordRest(a, i, t0)) };
  if (!a.fblade.from.length) a.fblade.from = [0, 1, 2].map(i => lswordRest(a, i, t0));
  for (const s of a.lswords || []) { s.mode = 'rest'; s.wait = land + F.hold + 200; s.trail = []; s.foe = null; }   // (their places are empty while they are the blade)
  a.fblade.from.forEach((_, i) => strike(world, a, tp.x, tp.y, 30, delay + F.gather * 0.7 + i * 40, { base: total * F.small, el: P.dmg, spell: true, plain: true }));
  strike(world, a, tp.x, tp.y, 64, land, { base: total * (1 - F.small * a.fblade.from.length), el: P.dmg, status: true, spell: true, launch: 300, pop: 260 });
  world.timers.push({ t: land, fn: () => {
    world.shake = Math.max(world.shake || 0, 7);
    world.rings.push({ x: tp.x, y: tp.y, r: 64, t: 0, col: P.mote }, { x: tp.x, y: tp.y, r: 36, t: -90, col: '#ffffff' });
    world.fx.push(fxAt(FX.EXPLODE + 2, tp.x, tp.y, 1.4, { filter: elementFilter(P.dmg) }));
    for (let i = 0; i < 16; i++) { const an = Math.random() * Math.PI * 2, v = rand(60, 150); world.particles.push({ x: tp.x, y: tp.y - 4, vx: Math.cos(an) * v, vy: Math.sin(an) * v * 0.6 - 40, t: 0, life: rand(350, 650), col: i % 2 ? P.mote : P.inner, size: 2, streak: true }); }
  } });
}
// one frame of it, in the world (lateDraw): where each sword is, then the big one
function drawFusionBlade(a, now) {
  const B = a.fblade; if (!B) return; const F = FBLADE, e = now - B.t0, end = F.gather + F.merge + F.fall + F.hold; if (e > end) { a.fblade = null; return; } if (e < 0) return;
  const im = lswordArt(B.el), P = LAYER_ELS[B.el] || LAYER_ELS.holy, gx = B.x, gy = B.y - F.up, n = B.from.length;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  const blit = (img, x, y, rot, sc, al) => { ctx.save(); ctx.globalAlpha = al; ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(rot); ctx.drawImage(img, -img.width * sc / 2, -img.height * sc / 2, img.width * sc, img.height * sc); ctx.restore(); };
  const glow = (x, y, r, al) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${P.glow},${al})`); g.addColorStop(1, `rgba(${P.glow},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore(); };
  if (e < F.gather) {   // out from the hero, through the foe, up to the gathering point
    const k = e / F.gather;
    B.from.forEach((f, i) => {
      const side = (i - (n - 1) / 2) * 26, mx = B.x + side * 0.4, my = B.y - 10, q = 1 - k;
      const x = q * q * f.x + 2 * q * k * mx + k * k * (gx + side * (1 - k * 0.6)), y = q * q * f.y + 2 * q * k * my + k * k * gy;
      const dx = 2 * q * (mx - f.x) + 2 * k * (gx + side - mx), dy = 2 * q * (my - f.y) + 2 * k * (gy - my);
      glow(x, y, 9, 0.5); blit(im, x, y, Math.atan2(dy, dx) + Math.PI / 2, 1, 1);
    });
  } else if (e < F.gather + F.merge) {   // a spinning ring that closes in, and the great blade growing out of it
    const k = (e - F.gather) / F.merge, rr = 22 * (1 - k);
    glow(gx, gy, 18 + 24 * k, 0.35 + 0.4 * k);
    B.from.forEach((_, i) => { const an = i / n * Math.PI * 2 + k * Math.PI * 3; blit(im, gx + Math.cos(an) * rr, gy + Math.sin(an) * rr * 0.6, an + Math.PI / 2, 1, 1 - k * 0.6); });
    blit(im, gx, gy, Math.PI, F.scale * (0.3 + 0.7 * k), k);
  } else {   // down it comes, point first, then it stands in the ground and fades
    const k = Math.min(1, (e - F.gather - F.merge) / F.fall), y = gy + (B.y - 24 - gy) * k * k, fade = Math.max(0, (e - F.gather - F.merge - F.fall) / F.hold);
    if (k < 1) for (let j = 1; j <= 4; j++) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; blit(im, gx, y - j * 9, Math.PI, F.scale, 0.18 * (1 - j / 5)); ctx.restore(); }
    glow(gx, y, 30, 0.55 * (1 - fade)); blit(im, gx, y, Math.PI, F.scale, 1 - fade);
  }
  ctx.restore();
}

// THE POWER-UP: transforming should feel like power. While the circle charges the world dims, motes of the element stream in
// to the hero, a column of light thickens round them and the ground shakes harder; at the release a white flash, a beat of
// hit-stop, three shockwaves, speed lines, the column shooting up into the sky and the swords spinning out.
const LPOW = { release: 520, motes: 26 };
function layerPowerUp(world, a, C) {
  const L = layerPal(a), t0 = performance.now(); a.lpow = { t0, C };
  for (let k = 1; k <= 6; k++) world.timers.push({ t: C * k / 7, fn: () => { world.shake = Math.max(world.shake || 0, 0.6 + k * 0.45); } });   // the rumble builds
  world.timers.push({ t: C, fn: () => {
    if (a.dead) return;
    world.flash = { t: 0, dur: 300, col: '#ffffff' }; world.shake = Math.max(world.shake || 0, 4); world.hitStop = Math.max(world.hitStop || 0, 110);
    for (let k = 0; k < 3; k++) world.rings.push({ x: a.x, y: a.y, r: 40 + k * 34, t: -k * 80, col: k === 1 ? L.bloom : L.mote });
    for (let i = 0; i < 16; i++) { const an = Math.random() * Math.PI * 2, v = rand(70, 160); world.particles.push({ x: a.x, y: a.y - 16, vx: Math.cos(an) * v, vy: Math.sin(an) * v * 0.65 - 30, t: 0, life: rand(300, 600), col: i % 3 ? L.mote : L.inner, size: rand(1.2, 2), drag: 0.92 }); }   // (look A: soft square motes, no streaks)
  } });
}
// a column of light standing on (x, base): soft across, and soft along its height too, swelling in from the ground and thinning
// away to nothing well before its top, so it never ends in a hard line against the sky (drawn in bands, 'lighter')
const LPOW_COL = document.createElement('canvas');
function lpowColumn(x, base, h, wd, rgb, al) {   // drawn whole on a scratch canvas and faded with a mask (bands laid over each other left bright seams)
  if (h < 2 || al <= 0) return; const W = Math.max(2, Math.ceil(wd * 2)), H = Math.ceil(h), c = LPOW_COL; c.width = W; c.height = H; const g = c.getContext('2d');
  const hg = g.createLinearGradient(0, 0, W, 0); hg.addColorStop(0, `rgba(${rgb},0)`); hg.addColorStop(0.5, `rgba(${rgb},1)`); hg.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = hg; g.fillRect(0, 0, W, H);
  const vg = g.createLinearGradient(0, H, 0, 0); for (let i = 0; i <= 10; i++) { const v = i / 10, k = Math.min(1, v / 0.12) * Math.pow(1 - v, 1.6); vg.addColorStop(v, `rgba(0,0,0,${Math.min(1, k * 1.6)})`); }
  g.globalCompositeOperation = 'destination-in'; g.fillStyle = vg; g.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = al; ctx.drawImage(c, Math.round(x - W / 2), Math.round(base - H)); ctx.restore();
}
function drawLayerPower(a, now) {
  const P = a.lpow; if (!P) return; const e = now - P.t0, C = P.C, end = C + LPOW.release; if (e > end) { a.lpow = null; return; } if (e < 0) return;
  const L = layerPal(a), hx = a.x, hy = a.y - 16, charge = Math.min(1, e / C), out = e > C ? (e - C) / LPOW.release : 0;
  ctx.save();
  // (look A: the Layer circle already dims the world, world.js; this second veil on top of it made the screen near black)
  ctx.globalCompositeOperation = 'lighter';
  // (2026-12-08, the user: "redesign the font used for layer its bad" "and effects", picked look A: a soft column of the element's
  // light on the hero, square pixel motes drifting up off the ground, and a thin double ring on the ground in the element's colours;
  // the streaks rushing in and the speed lines tearing out are gone)
  const mote = (x, y, s, col, al) => { ctx.globalAlpha = al; ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), s, s); };
  const rings = (rx, al) => {
    ctx.lineWidth = 1; ctx.globalAlpha = al; ctx.strokeStyle = L.edge; ctx.beginPath(); ctx.ellipse(hx, a.y + 2, rx, rx / 3, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = al * 0.6; ctx.strokeStyle = L.inner; ctx.beginPath(); ctx.ellipse(hx, a.y + 2, rx + 6, (rx + 6) / 3, 0, 0, Math.PI * 2); ctx.stroke();
  };
  if (e <= C) {   // gathering: the column thickens, motes drift up off the ground round the hero, the double ring draws in tight
    lpowColumn(hx, a.y + 2, 80, 6 + 12 * charge, L.glow, 0.2 + 0.35 * charge);
    const n = Math.round(6 + 12 * charge);
    for (let i = 0; i < n; i++) {
      const q = ((now / 1400) + i * 0.618) % 1, sx = Math.sin(i * 12.9898) * 0.5, x = hx + sx * 36 + Math.sin(q * 5 + i) * 1.5, y = a.y + 2 - q * 64;
      mote(x, y, i % 4 === 0 ? 2 : 1, i % 3 ? L.mote : '#ffffff', (1 - q) * (0.5 + 0.5 * charge));
    }
    rings(34 - 10 * charge, 0.35 + 0.45 * charge);
  } else {   // the release: the column shoots into the sky, the double ring opens out and the motes rise faster, then all fade
    const f = 1 - out, up = Math.min(1, out * 3 + 0.3);   // the column shoots up past the top of the screen, fading into the sky long before its end
    lpowColumn(hx, a.y + 2, 420 * up, 20 * f + 5, L.glow, 0.6 * f);
    lpowColumn(hx, a.y + 2, 380 * up, 7 * f + 2, cssRgba(L.inner).slice(0, 3).join(','), 0.5 * f);   // (its core in the element's palest colour, not white)
    rings(24 + out * 70, 0.8 * f);
    for (let i = 0; i < 18; i++) {
      const q = Math.min(1, out * 1.6 + (i % 6) * 0.05), sx = Math.sin(i * 12.9898) * 0.5, x = hx + sx * 44, y = a.y - 4 - q * 90 - (i % 3) * 6;
      mote(x, y, i % 4 === 0 ? 2 : 1, i % 3 ? L.mote : '#ffffff', f * (1 - q * 0.6));
    }
  }
  ctx.restore();
}

// THE BIG SWORD (C while LAYERED, once a Layer): the three swords spiral together over the hero's head into one sword twice
// their size. The fusion card's energy is its fuel: the same total the fusion attack had (its power, raised by attack). Every
// strike burns BIGSWORD.spend of the fuel and deals that much, in the layer's element; empty, it splits back into three.
const BIGSWORD = { fuse: 420, scale: 1.6, range: 190, fly: 640, rest: [520, 760], spend: 0.12, trail: 7 };
// C9 (2026-11-27): fuseSwords() removed here, it was never called.
// (2026-12-22, Layer Art: it rests hovering beside the right shoulder, not over the head, where the Layer's buff tile and a
// title badge now sit and must stay readable)
const bigRest = (a, now) => ({ x: a.x + 24, y: a.y - (a.z || 0) - 24 + Math.sin(now / 420) * 2, rot: 0 });
function bigSwordTick(world, a, dt, now) {
  const B = a.fsword, L = layerPal(a);
  if (B.mode === 'rest') {
    if ((B.wait -= dt) > 0) return;
    const o = nearestEnemy(world, a, BIGSWORD.range); if (!o) { B.wait = 200; return; }
    const r = bigRest(a, now); Object.assign(B, { mode: 'fly', u: 0, sx: r.x, sy: r.y, foe: o, side: B.side === 1 ? -1 : 1, hit: false });
    return;
  }
  B.u += dt / BIGSWORD.fly;
  if (!B.hit && B.u >= 0.5) {
    B.hit = true; const o = B.foe, spend = Math.min(B.fuel, B.max * BIGSWORD.spend);
    if (!o.dead) { B.fuel -= spend; dealDamage(world, a, o, { base: spend, el: L.dmg, spell: true, status: true, pop: 160, launch: 120, push: 30 }); world.rings.push({ x: o.x, y: o.y, r: 26, t: 0, col: L.mote }); world.shake = Math.max(world.shake || 0, 2); }
  }
  if (B.u >= 1) {
    if (B.fuel <= 0.5) {   // spent: it breaks back into the three
      world.rings.push({ x: a.x, y: a.y - 40, r: 30, t: 0, col: L.bloom });
      for (let i = 0; i < 14; i++) { const an = Math.random() * Math.PI * 2, v = rand(60, 140); world.particles.push({ x: a.x, y: a.y - 44, vx: Math.cos(an) * v, vy: Math.sin(an) * v, t: 0, life: rand(300, 520), col: i % 2 ? L.mote : L.inner, size: 1.8, streak: true }); }
      floatText(world, a.x, a.y - 66, 'The blade splits apart', L.mote, 8);
      a.fsword = null; a.lswords = null; return;
    }
    Object.assign(B, { mode: 'rest', wait: rand(...BIGSWORD.rest), trail: [], foe: null });
  }
}
// where the big sword is on its swing: a wider loop than the small ones, through the foe and home
function bigPos(B, a, now) {
  const o = B.foe, r = bigRest(a, now), tx = o ? o.x : r.x, ty = o ? o.y - (o.h || 26) * (o.scale || 1) * 0.45 : r.y;
  const dx = tx - B.sx, dy = ty - B.sy, len = Math.hypot(dx, dy) || 1, ax = dx / len, ay = dy / len, L = (len + 22) / 2, W = Math.max(16, L * 0.55) * B.side;
  const th = B.u * Math.PI * 2, cx = B.sx + ax * L, cy = B.sy + ay * L, home = Math.max(0, B.u - 0.8) / 0.2;
  const x = cx - ax * L * Math.cos(th) - ay * W * Math.sin(th), y = cy - ay * L * Math.cos(th) + ax * W * Math.sin(th);
  return { x: x + (r.x - B.sx) * home, y: y + (r.y - B.sy) * home };
}
function drawBigSword(a, now) {
  const B = a.fsword, im = lswordArt(a.layerEl || 'holy'), P = layerPal(a), S = BIGSWORD.scale, e = now - B.t0;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  const blit = (x, y, rot, al, sc = S, spin = B.mode === 'fly' ? Math.cos(now / 110) : Math.cos(now / 900)) => swordBlit(im, x, y, rot, al, sc, spin);
  const aura = (x, y, r, al) => { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${P.glow},${al})`); g.addColorStop(1, `rgba(${P.glow},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore(); };
  const R = bigRest(a, now);
  if (e < BIGSWORD.fuse) {   // the fusing: the three swords spiral in over the head and the big one grows out of their light
    const k = e / BIGSWORD.fuse, rr = 18 * (1 - k);
    aura(R.x, R.y, 14 + 18 * k, 0.3 + 0.4 * k);
    for (let i = 0; i < 3; i++) { const an = i / 3 * Math.PI * 2 + k * Math.PI * 4; blit(R.x + Math.cos(an) * rr, R.y + Math.sin(an) * rr * 0.6, an + Math.PI / 2, 1 - k * 0.5, 1); }
    blit(R.x, R.y, 0, k, S * (0.4 + 0.6 * k));
    ctx.restore(); return;
  }
  let p = R, rot = 0;
  if (B.mode === 'fly') {
    p = bigPos(B, a, now); const last = B.trail[B.trail.length - 1]; rot = last ? Math.atan2(p.y - last.y, p.x - last.x) + Math.PI / 2 : 0;
    B.trail.push({ x: p.x, y: p.y, rot }); if (B.trail.length > BIGSWORD.trail) B.trail.shift();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; B.trail.forEach((q, k) => blit(q.x, q.y, q.rot, 0.1 + 0.28 * k / BIGSWORD.trail)); ctx.restore();
  } else {   // hovering: a shadow on the ground and a slow glint
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(Math.round(R.x), Math.round(a.y + 1), 7, 2.4, 0, 0, Math.PI * 2); ctx.fill();
  }
  aura(p.x, p.y, 22, 0.38 + 0.12 * Math.sin(now / 240));
  blit(p.x, p.y, rot, 1);
  if (B.mode === 'rest') {   // its fuel: a thin bar under the hilt, in the layer's colours
    const w = 26, x = Math.round(R.x - w / 2), y = Math.round(R.y + im.height * S / 2 + 3), k = Math.max(0, B.fuel / B.max);
    ctx.fillStyle = 'rgba(10,8,20,0.75)'; ctx.fillRect(x - 1, y - 1, w + 2, 4); ctx.fillStyle = P.body; ctx.fillRect(x, y, Math.round(w * k), 2); ctx.fillStyle = P.inner; ctx.fillRect(x, y, Math.round(w * k), 1);
  }
  ctx.restore();
}

// THE GUARDIAN HALO (C while LAYERED, once a Layer): the halo throws a ring of light round the hero, fuelled by the fusion card's
// energy (its power, raised by attack). While it holds, it takes the next hit whole, answers with a big lance of light at whoever
// threw it (a fifth of the full fuel, burnt from it), and needs a moment to come back; when the fuel is gone it fades.
const GHALO = { cd: 1400, spend: 0.2 };
function raiseGuardianHalo(world, a) {
  if (a.ghalo || !(a.transcend > 0)) return;
  const card = a.fusion, fuel = fusionPower(card) * (1 + (a.atk || 10) / 40), L = layerPal(a);
  a.fusionUsed = true; a.ghalo = { fuel, max: fuel, cd: 0, t0: performance.now(), flash: 0 };
  world.rings.push({ x: a.x, y: a.y - 14, r: 26, t: 0, col: L.mote }, { x: a.x, y: a.y - 14, r: 18, t: -90, col: L.inner });
  world.spellName = { str: 'GUARDIAN HALO — ' + card.name.toUpperCase(), col: L.inner, t: 1500, team: a.team, big: true };
}
function guardianBlock(world, att, def, opts) {
  const G = def.ghalo; if (!G || G.cd > 0 || !(def.transcend > 0)) return false;
  const L = layerPal(def), spend = Math.min(G.fuel, G.max * GHALO.spend);
  G.cd = GHALO.cd; G.flash = performance.now(); G.fuel -= spend;
  floatText(world, def.x, def.y - 50, 'BLOCKED', L.inner, 9); world.rings.push({ x: def.x, y: def.y - 14, r: 22, t: 0, col: L.inner });
  const foe = att && att !== def && !att.dead && (att.kind === 'monster' || att.kind === 'player') ? att : null;
  if (foe) { const h = haloPoint(def, 1, performance.now()); (def.lbeams = def.lbeams || []).push({ i: 1, t: 0, delay: 60, x0: h.x, y0: h.y, foe, hit: false, dmg: spend, big: true }); }
  if (G.fuel <= 0.5) { def.ghalo = null; floatText(world, def.x, def.y - 62, 'The halo dims', L.mote, 8); }
  return true;
}
function drawGuardianHalo(a, now) {
  const G = a.ghalo, L = layerPal(a), ready = G.cd <= 0, f = Math.max(0, 1 - (now - G.flash) / 300), cx = a.x, cy = a.y - 13, rx = 15, ry = 19;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const pulse = 0.6 + 0.4 * Math.sin(now / 240), al = (ready ? 0.45 + 0.25 * pulse : 0.15) + 0.6 * f;   // the ring round the hero: bright when it can take a hit, faint while it recovers, flaring when it blocks
  const g = ctx.createRadialGradient(cx, cy, rx * 0.6, cx, cy, ry + 3); g.addColorStop(0, `rgba(${L.glow},0)`); g.addColorStop(0.8, `rgba(${L.glow},${al * 0.35})`); g.addColorStop(1, `rgba(${L.glow},0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(cx, cy, rx + 3, ry + 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(${L.glow},${al})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  for (let k = 0; k < 3; k++) { const an = now / 700 + k * Math.PI * 2 / 3; ctx.fillStyle = `rgba(255,255,255,${ready ? 0.9 : 0.35})`; ctx.fillRect(Math.round(cx + Math.cos(an) * rx) - 0.5, Math.round(cy + Math.sin(an) * ry) - 0.5, 2, 2); }   // three motes circling on it
  ctx.restore();
  const t = haloTop(a, now), w = 11, k2 = Math.max(0, G.fuel / G.max);   // its fuel: a pixel bar just over the halo
  ctx.fillStyle = 'rgba(10,8,20,0.8)'; ctx.fillRect(t.x - 1, t.y - 4, w + 2, 3); ctx.fillStyle = L.body; ctx.fillRect(t.x, t.y - 3, Math.round(w * k2), 1);
}
// THE LAYER SIGIL: while the Guardian Halo is up (fusion, C), the Layer's rainbow magic circle (the one drawn on the ground
// when you transform: rings, a seven-point star, runes) stands upright behind your back, turning slowly and bobbing.
// Drawn before the hero's sprite (world.js), so it is always behind you.
const LSIGIL = { r: 18, lift: 33, alpha: 0.95, side: 12, edge: 0.6 };   // (edge: how wide it looks seen from the side)   // (smaller, its lower edge at your waist and its top just over your head: it stands behind your back, not round you)
// BEHIND YOUR BACK, WHICHEVER WAY YOU FACE (2026-11-19, the user: "the fusion circle when walking isn't behind the hero when walking
// a different direction"): facing left or right it slides LSIGIL.side px to the side your back is on (eased, so turning doesn't snap
// it); facing away from the camera your back is toward us, so it is drawn over you (world.js), lighter and without its dark disc so
// you still show through. lsigilBack: { off: its x offset now, front: drawn over the hero }.
function lsigilBack(a, now) {
  const d = DV[a.dir] || [0, 1], want = -d[0] * LSIGIL.side, t = now - (a.lsigT || now); a.lsigT = now;
  const k = Math.min(1, t / 120), sq = d[0] ? LSIGIL.edge : 1;   // (sideways the disc is seen edge-on: a narrow oval)
  a.lsigOff = a.lsigOff == null ? want : a.lsigOff + (want - a.lsigOff) * k;
  a.lsigSq = a.lsigSq == null ? sq : a.lsigSq + (sq - a.lsigSq) * k;
  return { off: a.lsigOff, sq: a.lsigSq, front: d[1] < 0 };
}
function drawLayerSigil(a, y, now) {
  const prev = CIRCLE_TINT; CIRCLE_TINT = null;   // (the full rainbow, as on the transformation's ground circle)
  const B = lsigilBack(a, now), x = a.x + B.off, cy = y - LSIGIL.lift + Math.sin(now / 520) * 1.5, R = LSIGIL.r;
  ctx.save(); ctx.filter = 'none';
  if (!B.front) {   // a dark disc behind it, so it glows on any ground (not over your back: you'd vanish behind it)
    const bg = ctx.createRadialGradient(x, cy, R * 0.3, x, cy, R * 1.25); bg.addColorStop(0, 'rgba(8,4,18,0.75)'); bg.addColorStop(0.8, 'rgba(8,4,18,0.6)'); bg.addColorStop(1, 'rgba(8,4,18,0)');
    ctx.fillStyle = bg; ctx.save(); ctx.translate(x, cy); ctx.scale(B.sq, 1); ctx.beginPath(); ctx.arc(0, 0, R * 1.25, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  ctx.globalCompositeOperation = 'lighter';
  drawGroundCircle(ctx, x, cy, R * B.sq, R, now, B.front ? LSIGIL.alpha * 0.6 : LSIGIL.alpha);
  ctx.restore(); CIRCLE_TINT = prev;
}

;
// ==== js/durability.js ====
'use strict';
// GEAR DURABILITY: every piece of gear wears down in fights. The weapon loses a little with every blow you land, and a random
// piece you wear loses a little with every blow you take (more for a heavy one). At 0 it is BROKEN: it stays on you but gives
// only half its stats (and none of its bonus passives) until it is mended. Any Smith in town mends it for gold (the REPAIR tab),
// more for higher ranks. LIST2 decision 6 (gentle, 2026-11-28): wear in fights is a third of what it was (hit 0.35, hurt 0.6,
// heavy 0.12 before), and broken gear keeps half its stats (it used to give nothing: defs.js profileStats skips it; wrapped below).
// A fall out in the Wilds wears the gear you are wearing down (gearLossOnDeath, below); nothing is destroyed.
// g.dur = what is left (missing on older gear = full); its most is gearDurMax(g).
const DUR = { base: 120, perTier: 30, hit: 0.35 / 3, hurt: 0.6 / 3, heavy: 0.12 / 3, warn: 0.2, cost: 1.4, brokenKeep: 0.5 };
const gearDurMax = g => DUR.base + (g.tier || 0) * DUR.perTier;
const gearDur = g => (g.dur == null ? gearDurMax(g) : g.dur);
const gearBroken = g => g.dur != null && g.dur <= 0;
function gearWearOne(game, g, n) {
  if (!g || gearBroken(g)) return; const was = gearDur(g), max = gearDurMax(g);
  g.dur = Math.max(0, was - n);
  if (g.dur <= 0) { game.toast(`${g.name} is broken: it gives half its stats until a Smith in town mends it`, '#ffb07a'); game.refreshPlayer(); }
  else if (was > max * DUR.warn && g.dur <= max * DUR.warn) game.toast(`${g.name} is badly worn (${Math.ceil(g.dur)}/${max})`, '#ffb07a');
}
// LIST2 decision 6: broken gear keeps half its stats. defs.js profileStats skips a piece at dur 0, so for that one call each broken
// piece the hero wears stands in as unbroken with its stats halved and no bonus passives, then is put back exactly as it was
// (try/finally; nothing saves in between).
{
  const base = profileStats;
  profileStats = (pr, ...rest) => {
    const swap = [];
    if (pr && pr.eq && Array.isArray(pr.gear)) {
      for (const s of GEAR_SLOTS) {
        const g = pr.gear.find(q => q.uid === pr.eq[s]);
        if (!g || !gearBroken(g) || !g.stats) continue;
        const half = {};
        for (const k in g.stats) { const v = g.stats[k]; half[k] = typeof v !== 'number' ? v : Number.isInteger(v) ? Math.round(v * DUR.brokenKeep) : Math.round(v * DUR.brokenKeep * 10) / 10; }
        swap.push({ g, stats: g.stats, dur: g.dur, bonus: g.bonus, hadBonus: Object.prototype.hasOwnProperty.call(g, 'bonus') });
        g.stats = half; g.dur = 1; g.bonus = [];
      }
    }
    try { return base(pr, ...rest); }
    finally { for (const S of swap) { S.g.stats = S.stats; S.g.dur = S.dur; if (S.hadBonus) S.g.bonus = S.bonus; else delete S.g.bonus; } }
  };
}
// LIST2 decision 6: the item line says what a broken piece still does (defs.js gearLines wrote "BROKEN — mend it at a Smith")
{ const base = gearLines; gearLines = (...a) => base(...a).map(t => (t === 'BROKEN — mend it at a Smith' ? 'BROKEN: half stats until a Smith mends it' : t)); }
// a blow landed or taken by the hero (dealDamage, after the damage is known)
function gearWear(world, att, def, dmg) {
  const game = window.GAME; if (!game || !game.profile || !game.world || !world.overworld && !world.cave && !world.rift) return;
  const pr = game.profile, worn = s => pr.gear.find(g => g.uid === pr.eq[s]);
  if (att && att.kind === 'player' && att === world.player) gearWearOne(game, worn('weapon'), DUR.hit);
  if (def && def.kind === 'player' && def === world.player && dmg > 0) {
    const slots = GEAR_SLOTS.filter(s => s !== 'weapon' && worn(s)); if (!slots.length) return;
    gearWearOne(game, worn(pick(slots)), DUR.hurt + DUR.heavy * Math.min(10, dmg / Math.max(1, def.maxHp) * 100));
  }
}
// the repair bill for one piece: what is missing, times its rank
const repairCost = g => Math.ceil((gearDurMax(g) - gearDur(g)) * DUR.cost * ((g.tier || 0) + 1));
function repairRows(game) {
  const pr = game.profile, worn = new Set(Object.values(pr.eq || {})), list = pr.gear.filter(g => gearDur(g) < gearDurMax(g)).sort((a, b) => gearDur(a) / gearDurMax(a) - gearDur(b) / gearDurMax(b));
  const all = list.reduce((s, g) => s + repairCost(g), 0), rows = [];
  if (list.length > 1) rows.push({ all: true, icon: null, name: `Mend everything (${list.length} pieces)`, sub: 'Every worn or broken piece back to full', right: `${all} G`, price: all });
  for (const g of list) rows.push({ mend: g, icon: g.icon, name: `${g.name}${gearBroken(g) ? '  · BROKEN' : ''}`, sub: `${SLOT_LABEL[g.slot]}${worn.has(g.uid) ? ' · worn' : ' · in your bag'} · ${Math.ceil(gearDur(g))}/${gearDurMax(g)}`, right: `${repairCost(g)} G`, price: repairCost(g), col: gearBroken(g) ? '#ff8a7a' : rankColor(g.tier) });
  for (const r of rows) r.rightCol = (pr.gold || 0) >= r.price ? '#ffd23f' : '#8a6a4a';
  return rows;
}
function repairPick(game, r) {
  const pr = game.profile; if ((pr.gold || 0) < r.price) { game.toast(`Not enough gold (${r.price} G)`, '#ff8a8a'); return; }
  pr.gold -= r.price; const list = r.all ? pr.gear.filter(g => gearDur(g) < gearDurMax(g)) : [r.mend];
  for (const g of list) g.dur = gearDurMax(g);
  game.toast(r.all ? `Everything mended for ${r.price} G` : `${r.mend.name} mended for ${r.price} G`, '#8fffd0'); game.refreshPlayer(); game.save();
}
// fallen in the Wilds: all you wear and carry breaks and is gone. A NEW HERO'S GRACE (as for their partner, heropartner.js):
// below Lv 10 a fall only wears each piece down by a quarter of its durability, so learning to fight can't strip you bare.
const DEATH_GRACE = { lv: 10, wear: 0.25 };
// A GENTLE FALL (2026-11-27, the user chose "durability only"): at every level a fall now only wears the gear you are wearing
// down by DEATH_WEAR of its durability (it can reach 0, BROKEN, and a Smith mends it); nothing is destroyed, and the bag is
// untouched. (It used to shatter everything worn and the whole bag from Lv 10.)
const DEATH_WEAR = 0.35;
function gearLossOnDeath(game) {
  const pr = game.profile; if (!pr || !pr.gear.length) return;
  const worn = new Set(Object.values(pr.eq || {}));
  let broke = 0;
  for (const g of pr.gear) { if (!worn.has(g.uid)) continue; g.dur = Math.max(0, Math.round(gearDur(g) - gearDurMax(g) * DEATH_WEAR)); if (g.dur <= 0) broke++; }
  game.toast(broke ? `Your gear is worn from the fall: ${broke} piece${broke === 1 ? '' : 's'} broke. A Smith can mend them.` : 'Your gear is a little worn from the fall. A Smith can mend it.', '#ffd0a0');
  game.refreshPlayer(); game.save();
}

;
// ==== js/raidcards.js ====
'use strict';
// RAID BOSSES AND THEIR CARDS (data only, so cards.html can read it with defs.js; the raids themselves are in raids.js).
// The first five are Zenonia 1 bosses the world never met (char/031-034, 036; tools/build_raid_bosses.py). Seven more were
// added on 2026-11-07, again art neither game ever put in front of a player: Zenonia 1's chest mimic (char/035) and
// Zenonia 2's ice dragon, golden mask, night fiend, clockwork spider, ember imp and demon lord (char/050, 052-055, 057;
// tools/build_raid_bosses2.py). Ordered by level: the haul's gold grows with the place in this list.
const RAIDS = [
  { id: 'mimic',   sp: 'r035',  name: 'The Gilded Mimic',     lv: 55, el: 'earth',     tint: '#3a2a08', col: '#ffd23f', h: 40,  scale: 2.2,  hp: 35, atk: 0.075 },
  { id: 'wyvern',  sp: 'r031',  name: 'Skyrender Wyvern',     lv: 60, el: 'fire',      tint: '#5a1a0a', col: '#ff8a3a', h: 120, scale: 1.0,  hp: 40, atk: 0.08 },
  { id: 'imp',     sp: 'rz055', name: 'Pyrewing, the Ember Imp', lv: 62, el: 'fire',   tint: '#4a1406', col: '#ff7a2a', h: 99,  scale: 1.0,  hp: 42, atk: 0.085 },
  { id: 'claw',    sp: 'r032',  name: 'Umbral Grasp',         lv: 65, el: 'dark',      tint: '#302014', col: '#b07aff', h: 60,  scale: 1.6,  hp: 45, atk: 0.09 },
  { id: 'spider',  sp: 'rz054', name: 'Clockwork Arachnis',   lv: 68, el: 'lightning', tint: '#2c1d12', col: '#bfe8ff', h: 91,  scale: 1.0,  hp: 50, atk: 0.095 },
  { id: 'wyrm',    sp: 'r034',  name: 'Terra Wyrm Gorvath',   lv: 70, el: 'earth',     tint: '#3a2208', col: '#e0a050', h: 110, scale: 1.0,  hp: 55, atk: 0.10 },
  { id: 'fiend',   sp: 'rz053', name: 'The Nightwing Fiend',  lv: 75, el: 'dark',      tint: '#20150d', col: '#7a9aff', h: 99,  scale: 1.0,  hp: 60, atk: 0.105 },
  { id: 'seraph',  sp: 'r036',  name: 'The Fallen Seraph',    lv: 80, el: 'holy',      tint: '#4a311f', col: '#ffe9a8', h: 90,  scale: 1.2,  hp: 65, atk: 0.11 },
  { id: 'oni',     sp: 'rz052', name: 'The Golden Oni Mask',  lv: 85, el: 'holy',      tint: '#2a2008', col: '#ffd860', h: 75,  scale: 1.4,  hp: 72, atk: 0.115 },
  { id: 'maw',     sp: 'r033',  name: 'Oblivion, the Horned Maw', lv: 90, el: 'dark',  tint: '#200818', col: '#ff6ad0', h: 130, scale: 0.9,  hp: 80, atk: 0.12 },
  { id: 'glacier', sp: 'rz050', name: 'Kaltheim, the Glacial Wyrm', lv: 95, el: 'ice', tint: '#302014', col: '#9fe8ff', h: 143, scale: 0.42, hp: 90, atk: 0.125, add: 'rz051' },
  { id: 'lord',    sp: 'rz057', name: 'Azgaroth, the Demon Lord', lv: 99, el: 'dark',  tint: '#200810', col: '#ff4a6a', h: 109, scale: 0.55, hp: 100, atk: 0.13 },
  // THE SECRET 13TH (2026-11-26): Zenonia 2's hooded sage (char/056, a shadow form and clones; tools/build_raid_bosses2.py),
  // the one who called the Demon Lord up. Hidden on the Raid Herald's board until Azgaroth's card is in your collection
  // (secret: the species to own; raids.js raidSecretOpen). Lv 99 like the Demon Lord, tougher still.
  { id: 'sage',    sp: 'rz056', name: 'Velmoth, the Hollow Sage', lv: 99, el: 'dark', tint: '#1a0c24', col: '#c9a8ff', h: 40,  scale: 2.2,  hp: 115, atk: 0.135, secret: 'rz057' },
];
// the cards: SSS-only bosses with signature skills (sx), long cooldowns and heavy MP, and a passive to match
const RAID_SPELLS = {
  r031: { n: 'Skyrender Descent', a: 'pillar', el: 'fire',  sig: 'brutal', d: 'The Wyvern dives out of the sky three times down a line of fire, then crashes in a firestorm', short: 'Skyrender Descent: the Wyvern dives three times through your foe and lands in a firestorm.' },
  r032: { n: 'Grasp of the Abyss', a: 'nova', el: 'dark',  sig: 'vamp',   d: 'Shadow claws tear up under six foes at once, drain them, and drag them together', short: 'Grasp of the Abyss: claws rise under six foes, drain their life and drag them together.' },
  r034: { n: 'Wyrmquake',          a: 'quake', el: 'earth', sig: 'unstop', d: 'The Wyrm bursts out of the ground ahead: a long fault of spikes that hurls everything skyward', short: 'Wyrmquake: the Wyrm erupts ahead, a long fault of spikes that hurls foes skyward.' },
  r036: { n: 'Seraphic Judgment',  a: 'rain', el: 'holy',  sig: 'regen',  d: 'The Seraph spreads its wings: you are healed a quarter and shielded, and eight lances of light fall on your foes', short: 'Seraphic Judgment: heal a quarter, a brief shield, and eight lances of light on your foes.' },
  r033: { n: 'Oblivion Maw',       a: 'nova', el: 'dark',  sig: 'last',   d: 'The Horned Maw looms over your foe: five pillars of white fire, then it devours everything in a great ring', short: 'Oblivion Maw: the Maw looms over your foe, five white pillars, then it devours everything around.' },
  r035:  { n: 'Treasure Bite',     a: 'nova', el: 'earth', sig: 'crit',   d: 'The Mimic hops at your foe three times, each landing a bite, and the last bursts in a shower of gold', short: 'Treasure Bite: three hops and bites at your foe, the last in a burst of gold.' },
  rz055: { n: 'Cinder Swarm',      a: 'rain', el: 'fire',  sig: 'burst',  d: 'The Imp beats its burning wings: ten embers rain on your foes and the ground under them catches fire', short: 'Cinder Swarm: ten falling embers on your foes, setting them alight.' },
  rz054: { n: 'Arc Lattice',       a: 'nova', el: 'lightning', sig: 'swift', d: 'The Arachnis spins a web of lightning: a bolt leaps from foe to foe through up to six of them, twice', short: 'Arc Lattice: lightning leaps foe to foe through six of them, twice.' },
  rz053: { n: 'Nightfall Rend',    a: 'nova', el: 'dark',  sig: 'evade',  d: 'Night falls round you and the Fiend swoops through four foes in turn, then the dark closes in a ring', short: 'Nightfall Rend: the Fiend swoops through four foes, then a ring of night.' },
  rz052: { n: 'Thousand-Eye Glare', a: 'pillar', el: 'holy', sig: 'frenzy', d: 'The Golden Mask opens its three eyes over your foe: three beams sweep down and a pillar of gold crashes after', short: 'Thousand-Eye Glare: three golden beams on your foe, then a pillar of gold.' },
  rz050: { n: 'Absolute Zero',     a: 'quake', el: 'ice',  sig: 'hide',   d: 'Kaltheim breathes winter: a ring of ice spikes round your foe freezes everything in it, then shatters', short: 'Absolute Zero: a ring of ice round your foe that freezes, then shatters.' },
  rz057: { n: 'Abyssal Dominion',  a: 'nova', el: 'dark',  sig: 'thorns', d: 'The Demon Lord rises behind you: six pillars of dark fire round your foe, then a crushing ring that pulls them in', short: 'Abyssal Dominion: six dark pillars round your foe, then a crushing ring.' },
  rz056: { n: 'Hollow Eclipse',    a: 'nova', el: 'dark',  sig: 'mana',   d: 'The Hollow Sage steps out of your shadow and splits in three round your foe: each casts a bolt of night, then the three fold into one quiet ring of dark', short: 'Hollow Eclipse: three shadow Sages round your foe, three bolts of night, then a ring of dark.' },
};
for (const R of RAIDS) {
  const S = RAID_SPELLS[R.sp];
  SPECIES[R.sp] = { name: R.name, raid: true, hp: 400, dmg: 30, spd: 30, sig: S.sig, trait: 'Raid Sovereign',
    spell: { n: S.n, a: S.a, el: S.el, fx: FX.HOLY, icon: 31, sx: 'raid_' + R.id, mp: 45, cd: 14000, d: S.d, short: S.short, always: true } };
}
// RAID MINIONS with cards of their own: Kaltheim's frost claws (Zenonia 2 char/051) crawl out in its raid instead of shadow
// claws (raids.js raidTick, R.add). A normal monster card, any rank, found by beating them.
SPECIES.rz051 = { name: 'Frost Claw', hp: 60, dmg: 14, spd: 40, sig: 'frost', spell: { n: 'Rime Grasp', a: 'nova', el: 'ice', fx: FX.ICE, icon: 23, d: 'Frost claws burst up round you, chilling everything close' } };

;
// ==== js/raids.js ====
'use strict';
// RAIDS: the end game. Twelve bosses (and a secret thirteenth, the Hollow Sage, once the Demon Lord's card is yours) no player ever met in Zenonia 1 or 2 (the list and their cards: raidcards.js)
// wait behind the Raid Herald by the Hearthvale fountain. A raid is one boss in a sealed arena, scaled to you and far beyond
// anything in the Wilds: health set from YOUR attack so a fight takes about two and a half minutes (more for the later
// bosses), a fixed defence so better gear and cards really do end it sooner, a blow that takes 5-8% of your health, every
// Guardian's hazards at once (the Sovereign's kit, faster), shadow claws crawling out every 25 s, and after four minutes it
// ENRAGES (triple damage). (Before 2026-11-26 it had 35-100x your health and a defence that copied your attack: too hard.)
// Beat it and it pays like nothing else: its own card (SSS, often SSS+, always SSS+ the first time), two SSS pieces of gear,
// a fortune in gold and summon coins. The full haul once a day per boss; after that a clear pays a tenth.
// Each raid card carries the boss's own signature skill, cast with its own spectacle (raidSkill, from castSpell).
// (RAIDS, RAID_SPELLS and the raid cards' SPECIES now live in raidcards.js, loaded before this file)
const RAID = { enrage: 240000, adds: 25000, nAdds: 3, haste: 1.3, gold: 20000, coins: 8, sssPlus: 0.25, again: 0.1,
  fight: 140, dps: 1.4, def: 9 * 1.5 * 1.25, hit: 0.62, addHp: 1, minHp: 6 };
// the boss's health: about RAID.fight seconds of your hits through its fixed defence (RAID.dps of your attack a second,
// counting skills and the game's other soaks: measured 2026-11-26, a plain hit lands for about 0.36x your attack, so
// RAID.dps 1.4 is about 450 plain hits for the Mimic: some 2.5 min of plain swings, less with skills), more for the later bosses (the square root of R.hp / 35: 1x for the Mimic, 1.7x for the Demon Lord)
function raidBossHp(p, R) {
  const through = (p.atk || 10) * 100 / (100 + RAID.def * 4), grow = Math.sqrt(R.hp / 35);
  return Math.round(Math.max(p.maxHp * RAID.minHp, through * RAID.dps * RAID.fight * grow));
}
const raidOf = id => RAIDS.find(R => R.id === id);
const raidState = pr => pr.raids || (pr.raids = {});

// ---- the Raid Herald's board
function raidMenu() { return { type: 'raid', cur: 0, scroll: 0 }; }
// a secret raid (R.secret: the species whose card opens it) stays off the board until that card is in your collection
// (cards or Storage); once seen it stays open for good (pr.raidSecret), even if the card is later discarded
function raidSecretOpen(game, R) {
  const pr = game.profile, got = pr.raidSecret = pr.raidSecret || {};
  if (got[R.id]) return true;
  if (typeof setOwned !== 'function' || !setOwned(pr).has(R.secret)) return false;
  got[R.id] = true; game.toast(`A thirteenth name appears on the Herald's board: ${R.name}`, R.col); game.save(); return true;
}
function raidRows(game) {
  const pr = game.profile, S = raidState(pr), today = dayNo();
  return RAIDS.filter(R => !R.secret || raidSecretOpen(game, R)).map(R => {
    const s = S[R.id] || {}, open = (pr.lv || 1) >= R.lv, paid = s.day === today;
    return { card: { sp: R.sp, tier: 9 }, name: R.name, sub: (R.secret ? 'SECRET · ' : '') + (!open ? `Opens at level ${R.lv}` : `Lv ${R.lv}+ · ${s.clears || 0} clears${s.best ? ` · best ${(s.best / 1000).toFixed(0)} s` : ''}${paid ? ' · today\'s haul taken' : ' · full haul today'}`),
      right: open ? 'ENTER' : '🔒', rightCol: open ? R.col : '#7a7080', col: R.col, R };
  });
}
function updateRaidMenu(game, m) {
  const rows = raidRows(game), nav = panelNav(m, rows.length, 0); if (nav.back) { game.closeMenu(); return; } if (!nav.ok) return;
  const r = rows[m.cur]; if (!r) return;
  if ((game.profile.lv || 1) < r.R.lv) { game.toast(`${r.R.name} will not answer until you reach level ${r.R.lv}`, '#ff9a7a'); return; }
  game.closeMenu(); enterRaid(game, r.R);
}
function drawRaidMenu(game, m, now) {
  const n = raidsBeaten(game.profile), all = RAIDS.filter(R => !R.secret).length;
  panelMenu(m, { title: 'THE RAID HERALD', rows: raidRows(game), info: `Raid bosses beaten: ${n} / ${all}${n >= all ? ' · RAID MASTER' : ''} · its card, SSS gear and a fortune for the victor`, keys: '↑↓ choose · Enter: enter the raid · Esc: close' }, now);
}
// RAID TITLES (2026-11-26): what comes after the raids. Earned like every title (titles.js checks prog), worn for passives.
//   Raid Hunter (EPIC) beat 3 different raid bosses · Raid Master (LEGENDARY) beat all twelve · Hollow Bane (MYTHIC) beat the secret Hollow Sage
const raidsBeaten = pr => RAIDS.filter(R => !R.secret && ((raidState(pr)[R.id] || {}).clears || 0) > 0).length;
for (const [id, name, tier, how, prog, pas] of [
  ['raidhunter', 'Raid Hunter', 3, 'Beat 3 different raid bosses', pr => [raidsBeaten(pr), 3], ['brutal', 'hide', 'crit', 'unstop']],
  ['raidmaster', 'Raid Master', 4, 'Beat all twelve raid bosses', pr => [raidsBeaten(pr), RAIDS.filter(R => !R.secret).length], ['brutal', 'crit', 'hide', 'vamp', 'last']],
  ['hollowbane', 'Hollow Bane', 5, 'Beat the secret thirteenth raid boss', pr => [((raidState(pr).sage || {}).clears || 0) > 0 ? 1 : 0, 1], ['brutal', 'crit', 'mana', 'hide', 'evade', 'last']],
]) { const t = { id, name, tier, how, prog }; TITLE_LIST.push(t); TITLE_BY[id] = t; TITLE_PASSIVES[id] = pas; }

// ---- into the arena
function enterRaid(game, R) {
  const outside = game.world, p = outside.player, pr = game.profile, w = mapWorld('arena2'), [sx, sy] = ARENA2.p1, [ex, ey] = ARENA2.p2;
  // the way back out: where you stood, taken BEFORE the party moves into the arena (2026-11-30: it was read after the move,
  // so a win, a Hall of Echoes run too, sent you to the arena's own spot in the overworld: the sea off the far west edge)
  const from = { x: p.x, y: p.y + 18 };
  w.rift = { raid: R.id, t: RAID.enrage, addT: RAID.adds, start: performance.now() }; w.name = R.name;
  if (typeof evilCourtMap === 'function') { const CM = evilCourtMap(); w.map = CM; w.blocked = blockedFn(w); w.tileSolid = (x, y) => mapSolidAt(CM, x, y); if (CM.paved) w.objects = w.objects.filter(o => !CM.paved.has(Math.floor(o.y / T) * CM.w + Math.floor(o.x / T))); w.bg = renderMapBg(CM); }
  w.bg = tintCanvas(tintCanvas(w.bg, R.tint), R.tint);
  const party = outside.actors.filter(a => a === p || (a.ally && a.owner === p)); outside.actors = outside.actors.filter(a => !party.includes(a));
  for (const a of party) { a.x = sx * T + 8 + (a === p ? 0 : rand(-14, 14)); a.y = sy * T + 8 + (a === p ? 0 : 10); a.vx = a.vy = 0; a.state = 'free'; setAnim(a, 'idle', true); w.actors.push(a); }
  const m = makeMonster(R.sp, 9, (sx + ex) / 2 * T + 8, (ey - 4) * T + 8);
  Object.assign(m, { boss: true, raid: R.id, heavy: true, aggro: true, label: R.name, h: R.h, scale: R.scale, home: { x: m.x, y: m.y },
    maxHp: raidBossHp(p, R), atk: p.maxHp * R.atk * RAID.hit, def: RAID.def, spd: 46, spell: cardSpell({ sp: R.sp, tier: 9 }) });
  m.hp = m.maxHp; m.ai.cast = 6000;
  giveKit(m, 'sovereign'); m.label = R.name; m.kitHaste = RAID.haste;
  w.actors.push(m); w.player = p; w.portals = []; w.from = from; w.raidBoss = m;
  w.onKill = q => onMonsterKill(game, w, q);
  w.onPlayerDown = () => { game.toast(`${R.name} stands over you. The raid is lost.`, '#ff8a8a'); w.leaveT = 1800; w.rift.failed = true; };
  game.outside = outside; game.world = w;
  w.flash = { t: 0, dur: 900, col: R.col }; w.shake = 8;
  game.toast(`RAID: ${R.name}. Four minutes before it enrages. Good luck, hunter.`, R.col);
}
// a frame in the raid: shadow claws crawl out on a timer, the enrage, and the haul when it falls
function raidTick(game, w, dt) {
  const Rf = w.rift, R = raidOf(Rf.raid), m = w.raidBoss; if (Rf.failed || Rf.done) return;
  if (!m || m.dead) { Rf.done = true; raidReward(game, w, R); w.leaveT = 4500; return; }
  if (Rf.t > 0) { Rf.t -= dt; if (Rf.t <= 0) { m.atk *= 3; m.kitHaste = RAID.haste * 1.6; w.flash = { t: 0, dur: 700, col: '#ff2a2a' }; w.shake = 10; game.toast(`${R.name} ENRAGES — triple damage!`, '#ff5a5a'); } }
  if ((Rf.addT -= dt) <= 0) {
    Rf.addT = RAID.adds; const p = w.player, sp = R.add && D.monsters[R.add] ? R.add : R.sp === 'r032' ? pick(ZONES[3].mobs.filter(id => D.monsters[id])) : 'r032';
    for (let i = 0; i < RAID.nAdds; i++) {
      const an = Math.random() * Math.PI * 2, s = findOpen(w, m.x + Math.cos(an) * 70, m.y + Math.sin(an) * 40), a = makeMonster(sp, 8, s.x, s.y);
      Object.assign(a, { aggro: true, raidAdd: true, home: { x: s.x, y: s.y }, maxHp: Math.round(p.maxHp * RAID.addHp), atk: p.maxHp * 0.04, scale: sp === 'r032' ? 1 : sp === 'rz051' ? 0.6 : a.scale });
      a.hp = a.maxHp; w.actors.push(a); w.rings.push({ x: s.x, y: s.y, r: 18, t: -i * 80, col: R.col });
    }
    game.toast(sp === 'rz051' ? 'Frost claws claw up out of the ice' : 'Shadow claws crawl out of the dark', sp === 'rz051' ? '#9fe8ff' : '#c89aff');
  }
}
function raidReward(game, w, R) {
  const pr = game.profile, S = raidState(pr), s = S[R.id] || (S[R.id] = { clears: 0 }), first = !s.clears, today = dayNo(), full = s.day !== today, ms = performance.now() - w.rift.start;
  s.clears++; s.best = s.best ? Math.min(s.best, ms) : ms; if (full) s.day = today;
  for (const d of w.drops) if (d.kind !== 'coin') game.pickup(d); w.drops = [];
  const k = full ? 1 : RAID.again, i = RAIDS.indexOf(R), gold = Math.round(RAID.gold * (1 + i * 0.5) * k);
  pr.gold = (pr.gold || 0) + gold; for (let n = 0; n < Math.round(RAID.coins * k); n++) pickCoin(game);
  if (full) {
    const tier = first || Math.random() < RAID.sssPlus ? 9 : 8;
    game.pickup({ kind: 'card', item: makeCard(R.sp, tier), force: true });
    for (let n = 0; n < 2; n++) game.pickup({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), 8, pr.cls) });
    game.toast(`${R.name} FALLS! Its card (${RANKS[tier]}), two SSS pieces and ${gold.toLocaleString('en-US')} G`, '#ffd23f');
  } else game.toast(`${R.name} falls again: ${gold.toLocaleString('en-US')} G (the full haul returns tomorrow)`, '#ffd23f');
  game.gainExp(killExp(9) * 40); w.flash = { t: 0, dur: 1200, col: '#ffffff' }; game.save();
}
// the raid's banner: the boss's name, the enrage clock and how many times it has fallen
function drawRaidOverlay(w, now) {
  const Rf = w.rift, R = raidOf(Rf.raid), secs = Math.max(0, Rf.t / 1000), rage = Rf.t <= 0 && !Rf.done;
  ctx.save(); ctx.fillStyle = 'rgba(14,4,20,0.78)'; rrect(ctx, VW / 2 - 90, 8, 180, 34, 8); ctx.fill();
  ctx.strokeStyle = rage ? '#ff3a3a' : R.col; ctx.lineWidth = 1.2; rrect(ctx, VW / 2 - 89.5, 8.5, 179, 33, 8); ctx.stroke(); ctx.restore();
  text(`RAID · ${R.name.toUpperCase()}`, VW / 2, 16, R.col, 7);
  text(Rf.done ? 'VICTORY' : rage ? 'ENRAGED' : `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}`, VW / 2, 31, rage ? `rgba(255,${80 + 60 * Math.sin(now / 90)},80,1)` : '#ffffff', 13);
}

// ---- the cards' signature skills (castSpell, any caster: you, or the boss itself)
// (2026-11-26: each skill also plays effects from the free packs, xf_*: tools/build_extra_fx.py; the user chose them for the raid cards)
function raidSkill(world, a, sp, base, opts, tp) {
  const R = RAIDS.find(q => 'raid_' + q.id === sp.sx); if (!R) return false;
  const col = R.col, big = (str) => { world.spellName = { str, col, t: 1800, team: a.team, big: true }; };
  const fx = (k, x, y, s, o) => { const f = vfxAt(k, x, y, s, o); if (f) world.fx.push(f); return f; };
  const show = (dx, dy, dur, delay = 0, sc) => world.summons.push({ sp: R.sp, x: tp.x + dx, y: tp.y + dy, dir: dirTo(-dx || 1, -dy || 0), t: -delay, dur, pal: 0, team: a.team, glow: true, scale: sc });
  a.castLen = 700; a.invuln = Math.max(a.invuln || 0, 800); world.shake = Math.max(world.shake || 0, 6);
  world.rings.push({ x: a.x, y: a.y, r: 46, t: 0, col }, { x: a.x, y: a.y, r: 28, t: -100, col: '#ffffff' });
  switch (R.id) {
    case 'wyvern': {   // three dives down a line through the foe, then the firestorm
      big('SKYRENDER DESCENT'); const ang = Math.atan2(tp.y - a.y, tp.x - a.x);
      for (let k = 0; k < 3; k++) {
        const x = tp.x + Math.cos(ang) * (k - 1) * 40, y = tp.y + Math.sin(ang) * (k - 1) * 26, dl = 250 + k * 260;
        world.fx.push(fxAt(FX.METEOR, x, y, 1.2, { delay: dl, filter: elementFilter('fire') })); fx('ex_meteor_strike', x, y, 0.9, { delay: dl }); fx('xf_gv_firebomb', x, y, 0.9, { delay: dl + 90 });
        strike(world, a, x, y, 40, dl + 120, opts({ base: base * 0.55, launch: 260, pop: 200 }));
      }
      show(0, -40, 1100, 100); world.timers.push({ t: 1150, fn: () => { world.flash = { t: 0, dur: 500, col: '#ff8a3a' }; world.shake = 9; } });
      world.fx.push(fxAt(FX.EXPLODE + 2, tp.x, tp.y, 2.2, { delay: 1100 })); fx('xf_phoenix', tp.x, tp.y - 8, 1, { delay: 1060 }); strike(world, a, tp.x, tp.y, 90, 1200, opts({ base: base * 1.2, launch: 320, pop: 260, push: 90 }));
      return true;
    }
    case 'claw': {   // claws under six foes at once, a drain, and everything dragged together
      big('GRASP OF THE ABYSS');
      const foes = enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 220).sort((p, q) => dist(a, p) - dist(a, q)).slice(0, 6);
      if (!foes.length) foes.push({ x: tp.x, y: tp.y });
      foes.forEach((o, k) => {
        const dl = 120 + k * 90; world.summons.push({ sp: R.sp, x: o.x, y: o.y + 4, dir: 2, t: -dl, dur: 800, pal: 0, team: a.team, glow: true });
        world.fx.push(fxAt(FX.VORTEX, o.x, o.y, 1.1, { delay: dl, filter: elementFilter('dark') })); fx('xf_gv_darkbolt', o.x, o.y, 0.9, { delay: dl + 60 });
        strike(world, a, o.x, o.y, 30, dl + 200, opts({ base: base * 0.7, pop: 160, status: true }));
        if (o.kind) world.timers.push({ t: dl + 260, fn: () => { if (!o.dead) { o.x += (tp.x - o.x) * 0.6; o.y += (tp.y - o.y) * 0.6; } } });
      });
      world.timers.push({ t: 800, fn: () => { if (!a.dead) heal(world, a, Math.round(base * 0.25 * foes.length)); } });
      return true;
    }
    case 'wyrm': {   // a long fault of spikes ahead, and the Wyrm bursting out along it
      big('WYRMQUAKE'); const d = DV[a.dir], ang = Math.atan2(tp.y - a.y, tp.x - a.x), ux = Math.cos(ang), uy = Math.sin(ang);
      for (let k = 0; k < 8; k++) {
        const x = a.x + ux * (24 + k * 22), y = a.y + uy * (24 + k * 15), dl = 140 + k * 70;
        world.fx.push(fxAt(FX.SPIKE, x, y, 1.3, { delay: dl, filter: elementFilter('earth') })); world.fx.push(fxAt(FX.ROCKS, x, y, 0.9, { delay: dl + 40 })); if (k % 2 === 0) fx('xf_hit_big', x, y - 6, 0.9, { delay: dl + 50 });
        strike(world, a, x, y, 26, dl + 60, opts({ base: base * 0.45, launch: 340, pop: 220 }));
      }
      world.summons.push({ sp: R.sp, x: a.x + ux * 110, y: a.y + uy * 80, dir: dirTo(ux, uy), t: -300, dur: 1000, pal: 0, team: a.team, glow: true });
      world.timers.push({ t: 700, fn: () => { world.shake = 10; } });
      return true;
    }
    case 'seraph': {   // the wings spread: a heal and a shield for the caster, and eight lances of light
      big('SERAPHIC JUDGMENT'); world.summons.push({ sp: R.sp, x: a.x, y: a.y - 30, dir: 2, t: -50, dur: 1300, pal: 0, team: a.team, glow: true });
      heal(world, a, Math.round(a.maxHp * 0.25)); a.invuln = Math.max(a.invuln, 2500); fx('ex_level_up_pillar', a.x, a.y, 1.0, {});
      const foes = enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 240);
      for (let k = 0; k < 8; k++) {
        const o = foes.length ? foes[k % foes.length] : null, x = (o ? o.x : tp.x) + rand(-16, 16), y = (o ? o.y : tp.y) + rand(-10, 10), dl = 300 + k * 110;
        fx('ex_holy_impact_large', x, y, 0.7, { delay: dl }); fx('xf_magic_holy', x, y - 6, 0.8, { delay: dl + 60 }); world.bolts.push({ x1: x, y1: y - 120, x2: x, y2: y, t: -dl, dur: 220, seed: Math.random() * 1000, w: 2.4, col: '#fff4c8' });
        strike(world, a, x, y, 26, dl + 100, opts({ base: base * 0.4, pop: 180, status: true }));
      }
      return true;
    }
    case 'maw': {   // the Maw over the foe, five white pillars, then it devours the ring round it
      big('OBLIVION MAW'); world.summons.push({ sp: R.sp, x: tp.x, y: tp.y - 50, dir: 2, t: -50, dur: 1700, pal: 0, team: a.team, glow: true });
      for (let k = 0; k < 5; k++) {
        const an = k / 5 * Math.PI * 2, x = tp.x + Math.cos(an) * 48, y = tp.y + Math.sin(an) * 30, dl = 350 + k * 120;
        fx('ex_level_up_pillar', x, y, 0.9, { delay: dl }); fx('xf_magic_arcane', x, y - 8, 0.9, { delay: dl + 80 }); strike(world, a, x, y, 26, dl + 150, opts({ base: base * 0.45, pop: 200 }));
      }
      world.timers.push({ t: 1300, fn: () => { world.flash = { t: 0, dur: 600, col: '#ff6ad0' }; world.shake = 12; world.rings.push({ x: tp.x, y: tp.y, r: 110, t: 0, col: '#ff6ad0' }, { x: tp.x, y: tp.y, r: 70, t: -80, col: '#ffffff' }); } });
      world.fx.push(fxAt(FX.VORTEX, tp.x, tp.y, 2.6, { delay: 1250, filter: elementFilter('dark') }));
      strike(world, a, tp.x, tp.y, 110, 1350, opts({ base: base * 1.4, launch: 300, pop: 280, push: 120, status: true }));
      return true;
    }
    // ---- the seven added on 2026-11-07 (raidcards.js)
    case 'mimic': {   // three hops at the foe, a bite on each landing, the last bursting in gold
      big('TREASURE BITE');
      for (let k = 0; k < 3; k++) {
        const x = tp.x + rand(-10, 10), y = tp.y + rand(-6, 6), dl = 150 + k * 280;
        world.summons.push({ sp: R.sp, x, y: y - 10, dir: 2, t: -dl, dur: 300, pal: 0, team: a.team, glow: true, scale: 2.2 });
        world.fx.push(fxAt(FX.ROCKS, x, y, 0.8, { delay: dl + 200 })); fx('xf_hit_big', x, y - 6, 0.9, { delay: dl + 200 }); strike(world, a, x, y, 28, dl + 220, opts({ base: base * 0.4, pop: 160 }));
      }
      world.fx.push(fxAt(FX.HOLY, tp.x, tp.y, 1.6, { delay: 1000, filter: elementFilter('earth') })); fx('xf_boom_gold', tp.x, tp.y - 8, 1.3, { delay: 1000 }); fx('xf_coin', tp.x, tp.y - 16, 1, { delay: 1050 }); world.rings.push({ x: tp.x, y: tp.y, r: 60, t: -1000, col: col });
      strike(world, a, tp.x, tp.y, 60, 1050, opts({ base: base * 0.9, launch: 260, pop: 220 }));
      return true;
    }
    case 'imp': {   // ten embers rain on the foes, setting them alight
      big('CINDER SWARM'); show(0, -30, 900, 0);
      const foes = enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 230);
      for (let k = 0; k < 10; k++) {
        const o = foes.length ? foes[k % foes.length] : null, x = (o ? o.x : tp.x) + rand(-20, 20), y = (o ? o.y : tp.y) + rand(-12, 12), dl = 250 + k * 90;
        world.fx.push(fxAt(FX.METEOR, x, y, 0.6, { delay: dl, filter: elementFilter('fire') })); fx('xf_gv_firebomb', x, y, 0.7, { delay: dl + 80 }); strike(world, a, x, y, 22, dl + 100, opts({ base: base * 0.32, pop: 140, status: true }));
      }
      return true;
    }
    case 'spider': {   // a bolt leaping foe to foe through six of them, twice
      big('ARC LATTICE'); show(0, -20, 1000, 0);
      const foes = enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 240).sort((p, q) => dist(a, p) - dist(a, q)).slice(0, 6);
      if (!foes.length) foes.push({ x: tp.x, y: tp.y });
      for (let pass = 0; pass < 2; pass++) {
        let from = { x: a.x, y: a.y - 20 };
        foes.forEach((o, k) => {
          const dl = 200 + pass * 650 + k * 80;
          world.bolts.push({ x1: from.x, y1: from.y, x2: o.x, y2: o.y - 8, t: -dl, dur: 200, seed: Math.random() * 1000, w: 2, col: '#bfe8ff' });
          world.fx.push(fxAt(FX.LIGHTNING, o.x, o.y, 0.8, { delay: dl })); fx('xf_gv_lightning', o.x, o.y, 0.8, { delay: dl }); strike(world, a, o.x, o.y, 22, dl + 40, opts({ base: base * 0.3, pop: 150, status: pass === 1 }));
          from = { x: o.x, y: o.y - 8 };
        });
      }
      return true;
    }
    case 'fiend': {   // night falls, the Fiend swoops through four foes, then a ring of night
      big('NIGHTFALL REND'); world.flash = { t: 0, dur: 500, col: '#0a0a20' };
      const foes = enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 230).sort((p, q) => dist(a, p) - dist(a, q)).slice(0, 4);
      if (!foes.length) foes.push({ x: tp.x, y: tp.y });
      foes.forEach((o, k) => {
        const dl = 200 + k * 220; world.summons.push({ sp: R.sp, x: o.x, y: o.y - 6, dir: 2, t: -dl, dur: 380, pal: 0, team: a.team, glow: true });
        world.fx.push(fxAt(FX.VORTEX, o.x, o.y, 0.9, { delay: dl + 100, filter: elementFilter('dark') })); fx('xf_gv_darkbolt', o.x, o.y, 1, { delay: dl + 60 }); strike(world, a, o.x, o.y, 28, dl + 150, opts({ base: base * 0.45, pop: 180 }));
      });
      world.rings.push({ x: a.x, y: a.y, r: 100, t: -1100, col }); strike(world, a, a.x, a.y, 100, 1200, opts({ base: base * 0.6, push: 90, status: true }));
      return true;
    }
    case 'oni': {   // three golden beams sweep down on the foe, then a pillar of gold
      big('THOUSAND-EYE GLARE'); world.summons.push({ sp: R.sp, x: tp.x, y: tp.y - 60, dir: 2, t: -50, dur: 1500, pal: 0, team: a.team, glow: true, scale: 1.4 });
      for (let k = 0; k < 3; k++) {
        const x = tp.x + (k - 1) * 22, dl = 350 + k * 180;
        world.bolts.push({ x1: tp.x + (k - 1) * 10, y1: tp.y - 70, x2: x, y2: tp.y, t: -dl, dur: 260, seed: Math.random() * 1000, w: 3, col: '#ffd860' });
        fx('ex_holy_impact_large', x, tp.y, 0.7, { delay: dl }); fx('xf_magic_holy', x, tp.y - 6, 0.8, { delay: dl + 40 }); strike(world, a, x, tp.y, 26, dl + 80, opts({ base: base * 0.4, pop: 180 }));
      }
      fx('ex_level_up_pillar', tp.x, tp.y, 1.2, { delay: 1100 }); world.timers.push({ t: 1150, fn: () => { world.shake = 9; world.flash = { t: 0, dur: 400, col: '#ffd860' }; } });
      strike(world, a, tp.x, tp.y, 70, 1200, opts({ base: base * 1.1, launch: 300, pop: 240 }));
      return true;
    }
    case 'glacier': {   // a ring of ice round the foe that freezes, then shatters
      big('ABSOLUTE ZERO'); world.summons.push({ sp: R.sp, x: tp.x, y: tp.y - 40, dir: 2, t: -50, dur: 1400, pal: 0, team: a.team, glow: true, scale: 0.42 });
      for (let k = 0; k < 8; k++) {
        const an = k / 8 * Math.PI * 2, x = tp.x + Math.cos(an) * 56, y = tp.y + Math.sin(an) * 36, dl = 250 + k * 60;
        world.fx.push(fxAt(FX.ICE, x, y, 1.1, { delay: dl })); fx('xf_gv_spark', x, y - 6, 0.8, { delay: dl + 40 }); strike(world, a, x, y, 26, dl + 60, opts({ base: base * 0.35, pop: 140, status: true }));
      }
      world.timers.push({ t: 1100, fn: () => { world.shake = 10; world.flash = { t: 0, dur: 500, col: '#cff4ff' }; world.rings.push({ x: tp.x, y: tp.y, r: 80, t: 0, col }); } });
      world.fx.push(fxAt(FX.ICE, tp.x, tp.y, 2.2, { delay: 1100 })); fx('xf_ice_shatter', tp.x, tp.y - 8, 1, { delay: 1100 }); fx('xf_frost_nova', tp.x, tp.y, 1, { delay: 1150 }); strike(world, a, tp.x, tp.y, 80, 1200, opts({ base: base * 1.2, launch: 260, pop: 240, push: 80 }));
      return true;
    }
    case 'sage': {   // three shadow Sages round the foe, a bolt of night from each in turn, then one quiet ring of dark
      if (sp.hlv && typeof hollowSoulCast === 'function') return hollowSoulCast(world, a, sp, base, opts, tp);   // the Soul of Velmoth, a level card (hollowsoul.js)
      big('HOLLOW ECLIPSE');
      for (let k = 0; k < 3; k++) {
        const an = k / 3 * Math.PI * 2 - Math.PI / 2, dx = Math.cos(an) * 46, dy = Math.sin(an) * 28, dl = 150 + k * 220;
        show(dx, dy, 1100 - k * 120, k * 120, 0.9);
        world.fx.push(fxAt(FX.EXPLODE, tp.x, tp.y, 0.8, { delay: dl + 200, filter: elementFilter('dark') }));
        strike(world, a, tp.x, tp.y, 30, dl + 260, opts({ base: base * 0.45, pop: 160 }));
      }
      world.timers.push({ t: 1050, fn: () => { world.shake = Math.max(world.shake || 0, 5); world.rings.push({ x: tp.x, y: tp.y, r: 80, t: 0, col }, { x: tp.x, y: tp.y, r: 50, t: -80, col: '#ffffff' }); } });
      world.fx.push(fxAt(FX.VORTEX, tp.x, tp.y, 1.6, { delay: 1050, filter: elementFilter('dark') }));
      strike(world, a, tp.x, tp.y, 80, 1150, opts({ base: base * 1.1, pop: 220, status: true }));
      world.timers.push({ t: 1200, fn: () => { if (!a.dead && a.mp != null && a.maxMp) a.mp = Math.min(a.maxMp, a.mp + Math.round(a.maxMp * 0.15)); } });
      return true;
    }
    case 'lord': {   // the Demon Lord rises behind: six dark pillars, then a crushing ring that pulls them in
      big('ABYSSAL DOMINION'); world.summons.push({ sp: R.sp, x: a.x, y: a.y - 40, dir: 2, t: -50, dur: 1700, pal: 0, team: a.team, glow: true, scale: 0.55 });
      for (let k = 0; k < 6; k++) {
        const an = k / 6 * Math.PI * 2, x = tp.x + Math.cos(an) * 52, y = tp.y + Math.sin(an) * 32, dl = 300 + k * 110;
        world.fx.push(fxAt(FX.EXPLODE, x, y, 1.0, { delay: dl, filter: elementFilter('dark') })); fx('xf_gv_darkbolt', x, y, 1, { delay: dl + 40 }); strike(world, a, x, y, 26, dl + 100, opts({ base: base * 0.4, pop: 200 }));
      }
      const pull = enemiesOf(world, a).filter(o => !o.dead && dist(o, tp) < 120);
      world.timers.push({ t: 1150, fn: () => { world.shake = 12; world.flash = { t: 0, dur: 600, col: '#ff4a6a' }; world.rings.push({ x: tp.x, y: tp.y, r: 110, t: 0, col }, { x: tp.x, y: tp.y, r: 70, t: -80, col: '#ffffff' });
        for (const o of pull) if (!o.dead) { o.x += (tp.x - o.x) * 0.5; o.y += (tp.y - o.y) * 0.5; } } });
      world.fx.push(fxAt(FX.VORTEX, tp.x, tp.y, 2.4, { delay: 1150, filter: elementFilter('dark') }));
      strike(world, a, tp.x, tp.y, 110, 1250, opts({ base: base * 1.4, launch: 300, pop: 280, status: true }));
      return true;
    }
  }
  return false;
}

;
// ==== js/hollowsoul.js ====
'use strict';
// THE SOUL OF VELMOTH (2026-11-26): a LEVEL card. The secret raid boss, Velmoth the Hollow Sage, sometimes leaves his
// soul behind as a card with NO RANK: it has a level instead (c.hl = { lv, k }), shown as "LV n" wherever a rank would be
// (defs.js rankStr / rankLabel). It levels up from kills made while it is in your deck or spell slots: 100 kills for
// level 2, 200 more for level 3, 300 more for level 4, 400 for level 5, then 500 a level from level 5 on (LIST2 decision 5,
// 2026-11-28: was up to 2,000 a level from level 20; LV 100 is now ~48,500 kills), and NO level cap: it levels forever
// (HSOUL.need). A card's saved level and kills are kept; it just needs fewer for its next levels. Inside, its level
// stands for a rank (level 1 = A, level 5 = SSS+, hsoulTier) so every system that reads c.tier still works; its spell
// hits harder again from level 6 (+12% a level to level 10, then +5% a level for ever, hsoulPow). It cannot be fused or fed (inventory.js). Its spell, Hollow Eclipse, is the showpiece:
// effects from PVFX Foundry by nerijs (CC0, tools/build_hollow_fx.py -> assets/hollow_fx.png), more of them each level.
// drop: the Fallen Goddess is extremely rare (1% of the day's full haul, 0.3% of the rest) and only ever once per player
const HSOUL = { sp: 'rz056h', max: Infinity, need: L => 100 * Math.min(L, 5), drop: 0.01, dropAgain: 0.003, col: '#c9a8ff', boost: 0.12 };
const hsoulTier = L => Math.min(9, 4 + L);
// every kill it takes to reach level L from level 1 (G6: the capped curve, for selling and any totals)
const hsoulTotal = L => { let t = 0; for (let i = 1; i < (L || 1); i++) t += HSOUL.need(i); return t; };
SPECIES[HSOUL.sp] = { name: 'Fallen Goddess', raid: true, hp: 400, dmg: 30, spd: 30, sig: 'evade', trait: 'Hollow Soul',
  spell: { ...SPECIES.rz056.spell, n: 'Hollow Eclipse', d: 'The goddess answers: a sigil opens under your foe, three shadow Sages strike, and the dark folds in. Every level wakes more of it', short: 'Hollow Eclipse: grows grander with every level the card gains.' } };
if (D.monsters && D.monsters.rz056) D.monsters[HSOUL.sp] = D.monsters.rz056;   // (his own art on the card)
// THE NAMES (2026-11-26, the user: "rename the cards"): the dark form is the Fallen Goddess, the holy form the Holy Goddess
// (the portrait shows the goddess fallen or in her light, hsGoddess); her spell is still Hollow Eclipse
// (a level card's kind: c.hl.theme, none for the Fallen Goddess; other kinds add their name, species, palette, ladder and powers
// to these tables: the Thank You card, thankyou.js)
const hsTheme = c => (c && c.hl && c.hl.theme) || 'dark';
const HS_NAMES = { dark: 'Fallen Goddess', holy: 'Holy Goddess' }, HS_SPECIES = {}, HS_SHORT = {}, HS_FOOT = {};
const hsName = c => HS_NAMES[hsTheme(c)] || HS_NAMES.dark;
{ const base = cardName; cardName = c => c && c.hl ? hsName(c) : base(c); }
// a box in the frames' own pixel border, from the outside in: black, light gold, gold, dark gold, a dark line, then the fill
// (ap: screen or layer pixels per art pixel), so anything laid on the card matches the picture's own windows
// the back's panel edge, per card (2026-11-26, to match the frames: silver on the Star, silver and crimson on the Moonwatch,
// gold and red on the Thank You card; the goddesses keep gold). Five rings, outside in, then the fill.
const HS_PANEL = {
  star: { edge: ['#05081a', '#f0f8ff', '#c4d6ec', '#7d8fae', '#0a1024'], fill: '#0e1430' },
  moon: { edge: ['#0a0204', '#eceef4', '#b8bcc8', '#8a2234', '#1a0408'], fill: '#110c1c' },
  thanks: { edge: ['#0a0100', '#f5dc7a', '#e6c64a', '#a8303e', '#1e0500'], fill: '#16102a' } };
function hsGoldBox(g, x, y, w, h, ap, fill, edge) {
  (edge || ['#0a0100', '#f5dc7a', '#e6c64a', '#9d8546', '#1e0500']).forEach((col, i) => { g.fillStyle = col; g.fillRect(x + i * ap, y + i * ap, w - 2 * i * ap, h - 2 * i * ap); });
  g.fillStyle = fill; g.fillRect(x + 5 * ap, y + 5 * ap, w - 10 * ap, h - 10 * ap);
}
// (2026-12-19, lead's decision on the tester's "the Heart feels like no value") a kind may start above level 1: HS_START[theme]
// (the Goddess's Heart: LV 6, one node lit on each of its six lines, heart.js); hl.start notes it, so a lift is done only once
const HS_START = { heart: 6 };
function makeHollowCard(theme) { const L = HS_START[theme] || 1, c = { uid: uid(), sp: HS_SPECIES[theme] || HSOUL.sp, tier: hsoulTier(L), hl: { lv: L, k: 0 } }; if (theme && theme !== 'dark') c.hl.theme = theme; if (L > 1) c.hl.start = L; return c; }
// EACH LEVEL CARD IS UNIQUE (the user): one Fallen Goddess and one Holy Goddess at most, counting cards and Storage
const hsOwned = (pr, theme) => [...(pr.cards || []), ...((pr.storage || {}).cards || [])].some(c => c && c.hl && hsTheme(c) === (theme || 'dark'));
// THE HOLY GODDESS comes only by mail, one real calendar month after the save first met this (pr.hsStart: older saves had no
// start date, so their month starts the first time they load with this): a letter carrying her card, sent once
const HS_HOLY_MAIL = { key: 'holyGoddess', title: 'A light from the stair', text: 'A month has passed since you set out, hunter. Something came down the golden stair for you: the Holy Goddess, a card with no rank. She grows with every kill, for ever. There is only one of her.' };
function hsHolyDue(pr) { pr.hsStart = pr.hsStart || Date.now(); const d = new Date(pr.hsStart); d.setMonth(d.getMonth() + 1); return Date.now() >= d.getTime(); }
function hsHolyTick(game) {
  const pr = game.profile; if (!pr || typeof sendMail !== 'function') return;
  if ((pr.mailKeys || {})[HS_HOLY_MAIL.key] || hsOwned(pr, 'holy') || !hsHolyDue(pr)) return;
  sendMail(game, { ...HS_HOLY_MAIL, gifts: { cards: [{ hl: 'holy' }] } });
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); hsHolyTick(game); return r; }; }
// the card's info page line (inventory.js)
function hsoulInfo(c) {
  const H = c.hl, L = H.lv || 1;
  return `A LEVEL card: it has no rank and no limit. It grows from kills made while it is in your deck or spell slots, for ever: an elite counts 3, a Guardian, boss or Alpha 10, a raid boss 50, each minute of play adds 1 (up to 60 a day), and a maxed Layer's XP feeds it (10 XP = 1 kill) (level ${L}, ${H.k || 0} / ${HSOUL.need(L)} kills to level ${L + 1}; spell power x${hsoulPow(L).toFixed(2)}). It cannot be fused or fed.`;
}
// its spell: the level rides along (sp.hlv), and past level 5 the power keeps climbing
const hsoulPow = L => 1 + HSOUL.boost * Math.max(0, Math.min(L, 10) - 5) + 0.05 * Math.max(0, L - 10);
{ const base = cardSpell; cardSpell = c => { const s = base(c); if (s && c && c.hl) { const L = c.hl.lv || 1; s.hlv = L; s.power = Math.round(s.power * hsoulPow(L)); if (c.hl.theme === 'holy') { s.hholy = true; s.el = 'holy'; s.name = 'Radiant Eclipse'; } } return s; }; }   // (the Holy Goddess: holy, Radiant Eclipse)

// ---- levelling by kills (2026-11-26, the user agreed: kills stay the main way, stronger foes count for more, and active play
// time adds a little, capped each day, so a quiet night of farming or fishing still nudges it and leaving the game open does not)
//   an elite counts 3 kills, a Guardian, boss, mini boss or Alpha 10, a raid boss 50 (HS_GAIN)
//   play time: 1 kill's worth per minute you are really playing (a key, click, touch or a step in the last minute), at most 60 a day
const HS_GAIN = { elite: 3, boss: 10, raid: 50, minute: 60000, idle: 60000, cap: 60 };
const hsKillWorth = m => m.raid ? HS_GAIN.raid : (m.boss || m.guardian != null || m.miniBoss || m.eliteEvt) ? HS_GAIN.boss : m.elite ? HS_GAIN.elite : 1;
{ const ok = onMonsterKill; onMonsterKill = (game, w, m) => { const r = ok(game, w, m); if (m && !m.ally) hsoulGain(game, w, hsKillWorth(m)); return r; }; }
function hsoulGain(game, w, n) {
  const pr = game.profile; if (!pr || !pr.cards || !(n > 0)) return;
  const live = new Set([...(pr.deck || []), ...(pr.spells || []).filter(Boolean)]);
  for (const c of pr.cards) {
    if (!c.hl || !live.has(c.uid)) continue;
    const H = c.hl; H.lv = H.lv || 1; if (H.lv >= HSOUL.max) continue;
    H.k = (H.k || 0) + n;
    while (H.k >= HSOUL.need(H.lv)) { H.k -= HSOUL.need(H.lv); H.lv++; c.tier = hsoulTier(H.lv); hsoulLevelUp(game, w, c); }
  }
}
const hsoulKill = (game, w) => hsoulGain(game, w, 1);
const HS_ACT = { at: 0, x: 0, y: 0 };
function hsoulTime(game, dt) {
  const pr = game.profile, w = game.world, p = w && w.player; if (!pr || game.scene !== 'world' || !p) return;
  const now = performance.now();
  if (keys.size || mouse.down || Math.abs(p.x - HS_ACT.x) + Math.abs(p.y - HS_ACT.y) > 2) HS_ACT.at = now;
  HS_ACT.x = p.x; HS_ACT.y = p.y;
  if (now - HS_ACT.at > HS_GAIN.idle) return;
  const T = pr.hsTime && pr.hsTime.day === dayNo() ? pr.hsTime : (pr.hsTime = { day: dayNo(), ms: 0, n: 0 });
  if (T.n >= HS_GAIN.cap) return;
  T.ms += dt;
  if (T.ms >= HS_GAIN.minute) { T.ms -= HS_GAIN.minute; T.n++; hsoulGain(game, w, 1); }
}
{ const ok = playTick; playTick = (game, dt) => { ok(game, dt); hsoulTime(game, dt); }; }
function hsoulLevelUp(game, w, c) {
  const p = w && w.player, L = c.hl.lv;
  if (game.refreshPlayer) game.refreshPlayer();
  game.toast(L === 10 ? `${cardName(c).toUpperCase()} reaches LEVEL ${L}: Hollow Eclipse is whole, and it keeps on growing` : `${cardName(c).toUpperCase()} rises to LEVEL ${L}! (${HSOUL.need(L)} kills to the next)`, HSOUL.col);
  if (p) { hsoulRise(w, p, L); floatText(w, p.x, p.y - 56, `SOUL LEVEL ${L}`, HSOUL.col, 12); }
  game.save();
}
// the level-up (and the drop): a summoning circle opens under you, the halo settles over your head, a burst of light
function hsoulRise(w, p, L) {
  const fx = (k, x, y, s, d) => { const f = vfxAt(k, x, y, s, { delay: d }); if (f) w.fx.push(f); };
  fx('hv_portal', p.x, p.y + 4, 1, 0); fx('hv_circle', p.x, p.y + 4, 0.9, 150);
  fx('hv_nova', p.x, p.y - 14, 0.9, 700); fx('hv_crown', p.x, p.y - 40, 0.9, 800);
  w.rings.push({ x: p.x, y: p.y, r: 40, t: -700, col: HSOUL.col }, { x: p.x, y: p.y, r: 24, t: -780, col: '#ffffff' });
  w.shake = Math.max(w.shake || 0, 3);
}

// ---- the drop: now and then, the Hollow Sage leaves his soul behind (a tenth of full clears, 4% of the rest)
{ const ok = raidReward; raidReward = (game, w, R) => {
  const s = raidState(game.profile)[R.id], full = !s || s.day !== dayNo(); ok(game, w, R);
  if (R.id !== 'sage' || hsOwned(game.profile, 'dark') || Math.random() >= (full ? HSOUL.drop : HSOUL.dropAgain)) return;
  game.pickup({ kind: 'card', item: makeHollowCard(), force: true });
  game.toast('Something stays behind where Velmoth fell: the FALLEN GODDESS, a card with no rank. It grows with every kill.', HSOUL.col);
  if (w.player) hsoulRise(w, w.player, 1); game.save();
}; }

// ---- Hollow Eclipse (raids.js raidSkill hands the Soul's cast here): the more levels, the more of it wakes
//  1+ a hex sigil under the foe, three shadow Sages and a burst of night from each, then the void implodes
//  3+ a gravity well drags the foes together first     5+ three void rifts tear open round them
//  7+ a ring of shadow spikes                          8+ shadow tendrils seize every foe close by
//  10 time stops: a clock face shatters before it all begins
function hollowSoulCast(world, a, sp, base, opts, tp) {
  const HL = !!sp.hholy, K = n => (HL && n !== 'time' ? 'hh_' : 'hv_') + n;   // (the Holy Goddess casts the same steps in light: hh_ effects, no shadow Sages)
  const L = sp.hlv || 1, col = sp.hholy ? '#ffe28a' : HSOUL.col, pre = L >= 10 ? 650 : 0;
  const fx = (k, x, y, s, d) => { const f = vfxAt(k, x, y, s, { delay: d }); if (f) world.fx.push(f); };
  world.spellName = { str: `${HL ? 'RADIANT' : 'HOLLOW'} ECLIPSE · LV ${L}`, col: HL ? '#ffe28a' : col, t: 2000, team: a.team, big: true };
  if (L >= 10) { fx(K('time'), tp.x, tp.y - 20, 1.1, 0); world.timers.push({ t: 520, fn: () => { world.flash = { t: 0, dur: 260, col: '#e8dcff' }; } }); }
  fx(K('circle'), a.x, a.y + 4, 0.8, pre); fx(K('sigil'), tp.x, tp.y, 1 + L * 0.04, pre + 80);
  if (L >= 3) {
    fx(K('well'), tp.x, tp.y, 1 + L * 0.05, pre + 200);
    const pull = enemiesOf(world, a).filter(o => !o.dead && dist(o, tp) < 110 + L * 6);
    world.timers.push({ t: pre + 600, fn: () => { for (const o of pull) if (!o.dead && !o.heavy) { o.x += (tp.x - o.x) * 0.45; o.y += (tp.y - o.y) * 0.45; } } });
  }
  for (let k = 0; k < 3; k++) {   // the three shadow Sages, each with its burst of night
    const an = k / 3 * Math.PI * 2 - Math.PI / 2, dx = Math.cos(an) * 50, dy = Math.sin(an) * 30, dl = pre + 250 + k * 200;
    if (!HL) world.summons.push({ sp: 'rz056', x: tp.x + dx, y: tp.y + dy, dir: dirTo(-dx || 1, -dy || 0), t: -dl + 100, dur: 1100 - k * 100, pal: 0, team: a.team, glow: true, scale: 1.1 });
    fx(K('burst'), tp.x + dx * 0.3, tp.y + dy * 0.3, 0.9 + L * 0.03, dl + 180);
    strike(world, a, tp.x, tp.y, 34, dl + 240, opts({ base: base * 0.4, pop: 150 }));
  }
  if (L >= 5) for (let k = 0; k < 3; k++) {
    const an = k / 3 * Math.PI * 2 + 0.5, x = tp.x + Math.cos(an) * 62, y = tp.y + Math.sin(an) * 36, dl = pre + 450 + k * 120;
    fx(K('rift'), x, y, 0.9, dl); strike(world, a, x, y, 26, dl + 200, opts({ base: base * 0.3, pop: 120 }));
  }
  if (L >= 7) for (let k = 0; k < 6; k++) {
    const an = k / 6 * Math.PI * 2, x = tp.x + Math.cos(an) * 46, y = tp.y + Math.sin(an) * 28;
    fx(K('spikes'), x, y + 6, 0.8, pre + 900 + k * 40);
  }
  if (L >= 7) strike(world, a, tp.x, tp.y, 70, pre + 1000, opts({ base: base * 0.5, launch: 220, pop: 180 }));
  if (L >= 8) for (const o of enemiesOf(world, a).filter(o => !o.dead && dist(o, tp) < 140).slice(0, 6)) {
    fx(K('tendrils'), o.x, o.y + 4, 0.9, pre + 820); strike(world, a, o.x, o.y, 20, pre + 1000, opts({ base: base * 0.3, status: true }));
  }
  const fin = pre + 1150;   // the finale: the void folds in on the foe
  fx(K('implode'), tp.x, tp.y - 6, 0.85 + L * 0.05, fin);
  world.timers.push({ t: fin + 120, fn: () => { world.shake = Math.max(world.shake || 0, 3 + Math.min(4, L * 0.4)); world.rings.push({ x: tp.x, y: tp.y, r: 70 + L * 6, t: 0, col }, { x: tp.x, y: tp.y, r: 44 + L * 3, t: -80, col: '#ffffff' }); } });
  strike(world, a, tp.x, tp.y, 70 + L * 5, fin + 200, opts({ base: base * (1 + L * 0.08), pop: 220, status: true }));
  world.timers.push({ t: fin + 300, fn: () => { if (!a.dead && a.maxMp) a.mp = Math.min(a.maxMp, (a.mp || 0) + Math.round(a.maxMp * (0.1 + L * 0.01))); } });
  return true;
}

// ---- THE LEVEL CARD'S OWN LOOK (2026-11-26, the user: "a different layout/look, same frame/card, a colour scheme that
// gives the feel it can infinitely level up"). Its own frame at every level (Gemini's ouroboros card, below), and inside: a tunnel of rings falling away to a bright vanishing point behind
// Velmoth, an infinity mark in place of the element gem, LEVEL n on the rank strip, and a new effect box: the kill bar to
// the next level and the ladder of what each level woke, running off into the infinity mark. Still images, like every card.
const HS_LOOK = { void: '#0e0820', deep: '#26104c', mid: '#6a3cc8', glow: '#b48cff', cyan: '#7fe8ff', pink: '#ff9ae6', gold: '#ffd860', hue: 265 };
// the HOLY colours (Gemini's gold-and-pearl card with wings and clouds, 2026-11-26): a level card with c.hl.theme 'holy'
const HS_HOLY = { void: '#5a4418', deep: '#b8903c', mid: '#e0b850', glow: '#fff0b0', cyan: '#bfe6ff', pink: '#ffe0f4', gold: '#ffd860', hue: 45 };
const HS_PALS = {};
const hsPal = c => HS_PALS[hsTheme(c)] || (hsTheme(c) === 'holy' ? HS_HOLY : HS_LOOK);
const HS_LADDER = [[1, 'Sigil and Sages'], [3, 'Gravity well'], [5, 'Void rifts'], [7, 'Shadow spikes'], [8, 'Shadow tendrils'], [10, 'Time stops']];
const HS_LADDERS = {};
const hsLadder = c => HS_LADDERS[hsTheme(c)] || HS_LADDER;
// the infinity mark: a lemniscate, drawn (fonts differ on the glyph)
function hsInfinity(x, y, r, lw, col) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.beginPath();
  for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2, d = 1 + Math.sin(a) ** 2, px = x + r * Math.cos(a) / d, py = y + r * Math.sin(a) * Math.cos(a) / d * 1.25; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
  ctx.closePath(); ctx.stroke(); ctx.restore();
}
// THE ORB'S INFINITY (2026-11-26, the user: "the infinity symbol doesn't match the card's look, isn't blending well and some
// aren't centred"). Drawn as pixel art at the frame's own pixel size (F.grid frame units per art pixel), about 60% of the orb's
// inner width, centred on the orb as measured from the art, in the card's own inks (HS_INK, like its name): a light top row,
// the main tone, a darker bottom row, and a one-pixel outline in the card's dark.
const HS_INF = ['.##...##.', '#..#.#..#', '#...#...#', '#..#.#..#', '.##...##.'];
// (2026-11-26, the user: "the infinity symbol and level aren't smoothly aligned or sized"): every block snaps to whole screen
// pixels, centred on the orb's own pixel; an orb too small for the 9x5 shape (a tiny card) gets a 5x3 one. hsInfGeom gives the
// shape, its block size and where it sits, so the small card's level can sit on the same line at the same height.
const HS_INF_S = ['.#.#.', '#.#.#', '.#.#.'];
// (2026-12-05, the user: "the infinity symbols aren't centred and aren't fitting in the circle frame in some of them", then BUILD IT)
// Each frame's round opening, measured from its own art (a circle fitted to the ring's inner edge on 96 rays): its centre and
// inner radius in the frame's units. F.orb was set by hand and was up to 1.5 art pixels off, with radii from 0.8 to 1.25 of the
// real opening, so the same rule gave a different look on every card. The Heart's frame shares the Star's opening.
const HS_HOLE = {
  'assets/card_frame_pixel.png': [110.2, 13.1, 7.7], 'assets/mini_frame_pixel.png': [13.1, 11.6, 7.5],
  'assets/card_frame_holy_pixel.png': [742.7, 82.4, 52.2], 'assets/mini_frame_holy_pixel.png': [93.6, 84.2, 56.4],
  'assets/card_frame_thanks_pixel.png': [745.6, 88.2, 53.2], 'assets/mini_frame_thanks_pixel.png': [94.9, 84.8, 56.8],
  'assets/card_frame_star_pixel.png': [746.3, 85.5, 46.2, 1], 'assets/mini_frame_star_pixel.png': [87.4, 86.3, 46.5, 1],
  'assets/card_frame_heart_pixel.png': [746.6, 85.4, 46.2, 1], 'assets/mini_frame_heart_pixel.png': [87.4, 86.4, 46.4, 1],
  'assets/card_frame_moon_pixel.png': [753.3, 83.8, 55.2, 1], 'assets/mini_frame_moon_pixel.png': [87, 85.9, 56.5, 1],
  'assets/card_frame_portrait_pixel.png': [717.5, 83.5, 24.4], 'assets/mini_frame_portrait_pixel.png': [86.6, 85.9, 25.4],
  'assets/card_frame_armoury_pixel.png': [524.8, 52.4, 37.3], 'assets/mini_frame_armoury_pixel.png': [63.5, 58.2, 40.4],
  'assets/card_frame_chain_pixel.png': [525.6, 56, 41.2, 1], 'assets/mini_frame_chain_pixel.png': [64.5, 58.2, 41.4, 1] };
// ONE RULE for every card: the ∞ is HS_INF_W of the opening's width (with its outline where that shows), its blocks are whole
// DEVICE pixels (the canvas runs at the screen's own resolution, so a block is no longer 3 screen pixels at a time) and it is
// centred on the opening's exact middle. A frame not in HS_HOLE falls back to F.orb.
const HS_INF_W = 0.6;
// The outline counts in the ∞'s width only where it can be seen (HS_HOLE's 4th value, 1): on the gold, purple and Armoury cards
// the dark outline melts into the dark opening, while the Moon's and Chain's dark red on navy and the Star's and Heart's dark
// outline on pale glass stand out, so there the rule measures the ∞ with its outline (checked side by side, 2026-12-05).
function hsInfGeom(F, x, y, k) {
  // (while a card turns over, the canvas is squeezed sideways: then the ∞ is drawn in the canvas's own units, unsnapped)
  const [ox, oy, orr] = HS_HOLE[F.src] || F.orb, T0 = ctx.getTransform(), dev = Math.abs(T0.a - T0.d) < 1e-3 && !T0.b && !T0.c && T0.a > 0;
  const T = dev ? T0 : { a: 1, e: 0, f: 0 }, s = T.a;
  const cxD = (x + ox * k) * s + T.e, cyD = (y + oy * k) * s + T.f, dD = 2 * orr * k * s;
  // (the block size nearest the rule, of the two whole sizes around it, as long as the ∞ with its outline stays inside the ring)
  const u = (HS_HOLE[F.src] || [])[3] ? 11 : 9, t = dD * HS_INF_W / u;
  let pat = HS_INF, P = dev ? [Math.floor(t), Math.ceil(t)].filter(p => p >= 1 && 11 * p <= dD * 0.95).sort((a, b) => Math.abs(a - t) - Math.abs(b - t))[0] || 1 : t;
  if (11 * P > dD * 0.95) pat = HS_INF_S;
  const cw = pat[0].length, ch = pat.length, rd = v => dev ? Math.round(v) : v, x0D = rd(cxD - cw * P / 2), y0D = rd(cyD - ch * P / 2);
  // (device pixels for the drawing; cy and h in the canvas's own units, for the small card's level that sits on the ∞'s line)
  return { pat, P, cw, ch, x0D, y0D, dev, cx: (x0D + cw * P / 2 - T.e) / s, cy: (y0D + ch * P / 2 - T.f) / s, h: ch * P / s };
}
function hsOrbInf(F, x, y, k, c) {
  const G = hsInfGeom(F, x, y, k), { pat, P, cw, ch, x0D: x0, y0D: y0 } = G, ink = hsInk(c), on = (i, j) => j >= 0 && j < ch && pat[j][i] === '#';
  ctx.save(); if (G.dev) ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = ink.line;
  for (let j = -1; j <= ch; j++) for (let i = -1; i <= cw; i++) if (!on(i, j) && (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1))) ctx.fillRect(x0 + i * P, y0 + j * P, P, P);
  for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) if (on(i, j)) { ctx.fillStyle = !on(i, j - 1) && j < ch / 2 - 0.5 ? ink.top : !on(i, j + 1) && j > ch / 2 ? shade(ink.mid, -0.22) : ink.mid; ctx.fillRect(x0 + i * P, y0 + j * P, P, P); }
  ctx.restore(); return G;
}
// a seeded random, so the stars never move between draws
const hsRng = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
// the endless tunnel behind the portrait: rings shrinking toward a white-hot vanishing point, the hue walking violet,
// blue and pink, and a scatter of stars
function hsTunnel(ax, ay, aw, ah, round, P = HS_LOOK, g2 = ctx) {
  const cx = ax + aw / 2, cy = ay + ah * 0.4, R = Math.hypot(aw, ah) * 0.6;
  const g = g2.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, '#ffffff'); g.addColorStop(0.05, P.cyan); g.addColorStop(0.16, P.glow); g.addColorStop(0.42, P.deep); g.addColorStop(1, P.void);
  g2.fillStyle = g; g2.fillRect(ax, ay, aw, ah);
  for (let i = 9; i >= 0; i--) {
    const s = Math.pow(0.74, i), rw = aw * 1.15 * s, rh = ah * 1.1 * s, hue = P.hue + Math.sin(i * 0.9) * (P.hue > 200 ? 40 : 14) + i * (P.hue > 200 ? 6 : 2);
    g2.strokeStyle = `hsla(${hue},90%,${62 + i * 3}%,${0.18 + (9 - i) * 0.05})`; g2.lineWidth = Math.max(0.5, 2.2 * s + 0.4);
    rrect(g2, cx - rw / 2, cy - rh / 2, rw, rh, Math.max(1, (round || 10) * s)); g2.stroke();
  }
  const r = hsRng(56), st = Math.max(0.6, aw / 90);
  for (let i = 0; i < 26; i++) { const sx = ax + r() * aw, sy = ay + r() * ah, b = r(), z = st * (b > 0.85 ? 1.6 : 1); g2.fillStyle = b > 0.8 ? '#ffffff' : b > 0.5 ? P.cyan : P.pink; g2.globalAlpha = 0.35 + b * 0.5; g2.fillRect(sx, sy, z, z); }
  g2.globalAlpha = 1;
}
// (grid: frame units per art pixel, for the pixel layer below; orb: the gem's dark middle, measured off the art, 2026-11-26)
// the frames. DARK: Gemini's PIXEL-ART ouroboros cards (2026-11-26, the painted ones "looked way too AI"), kept as drawn
// by tools/cut_pixel_frames.py; their windows are measured in the art's grid pixels (124 x 188 big, 118 x 158 small). HOLY:
// its pixel-art pair, measured in the pictures' own pixels (below).
// ladder: where the level list goes (cols to a row; the "for ever" line under it); blurb: the short line and the passive.
const HSF_PIX = { src: 'assets/card_frame_pixel.png', W: 124, H: 188, grid: 1, pixel: true, name: [5.6, 5.2, 99.2, 20.5], orb: [110.2, 13, 7.7], plaque: [84, 27, 119, 39],
  port: [40.5, 65.5, 26], spell: [5, 106, 119, 116], track: [7, 120, 118, 125], blurb: [6, 128, 119, 142], ladder: [6, 143, 80, 185], cols: 1,
  pow: [83, 146, 99, 164], mp: [102, 146, 118, 164], cd: [83, 167, 118, 183], ink: '#f4ecff', soft: '#c8b8e8' };
// HOLY: Gemini's pixel-art holy cards (a gold rune ring, clouds, the stair up to the gates; kept as drawn, cut by
// tools/cut_pixel_frames.py), measured in their pictures' own pixels. runes: the ring's glyphs (tools/holy_runes.py)
const HSF_HOLY = { src: 'assets/card_frame_holy_pixel.png', W: 835, H: 1263, grid: 6.577, pixel: true, runes: 'card_frame_holy_pixel', name: [38, 36, 668, 134], orb: [742.2, 82.5, 51.2],
  plaque: [565, 175, 800, 260], port: [290, 427, 164], spell: [25, 708, 817, 767], track: [40, 805, 795, 828], blurb: [40, 845, 820, 950], ladder: [40, 955, 520, 1240], cols: 1,
  pow: [558, 983, 675, 1092], mp: [688, 983, 805, 1092], cd: [558, 1108, 805, 1225], ink: '#f4ecff', soft: '#d8d0f0' };
// small cards: name (a rect), bar (where the kill bar goes: a rect, or the third cell), cells (power, MP, then the
// passive or the bar, then the cooldown)
const HSM_PIX = { src: 'assets/mini_frame_pixel.png', W: 118, H: 158, grid: 1, pixel: true, orb: [13.2, 11.5, 7.5], tag: [90, 4, 113, 17], port: [58, 50.5, 24, 24],
  name: [26, 4, 83, 18], bar: [6, 88, 112, 95], cells: [[5, 101, 56, 125], [62, 101, 112, 125], [5, 129, 56, 152], [62, 129, 112, 152]], badge: [93, 75] };
const HSM_HOLY = { src: 'assets/mini_frame_holy_pixel.png', W: 878, H: 1178, grid: 7.48, pixel: true, orb: [93.8, 84.3, 55.4], tag: [667, 25, 850, 142], port: [439, 380, 179, 179],
  name: [20, 655, 858, 708], cells: [[30, 745, 430, 933], [450, 745, 853, 933], [30, 955, 430, 1150], [450, 955, 853, 1150]], badge: [700, 560] };
// each kind's own frames (a kind with none uses the holy pair if gold, else the dark pair): the Thank You card's are in thankyou.js
const HS_FRAMES = {};
const hsFrameBig = c => (HS_FRAMES[hsTheme(c)] || {}).big || (hsPal(c) === HS_HOLY ? HSF_HOLY : HSF_PIX);
const hsFrameMini = c => (HS_FRAMES[hsTheme(c)] || {}).mini || (hsPal(c) === HS_HOLY ? HSM_HOLY : HSM_PIX);
// THE GODDESS IN THE PORTRAIT (2026-11-26, the user: "I want the hero in the centre to be an evil goddess form and a holy"):
// the dark card shows the goddess fallen (Seraphine's sprite, goddess.js, recoloured: her white robe and wings into
// violet-black, her gold into crimson, her skin pale and cold), the holy card the goddess in her own white and gold
// (goddessBank 8, Hikari, who keeps Seraphine's colours).
let HS_EVIL = null;
function hsEvilBank() {
  if (HS_EVIL) return HS_EVIL;
  const B = D.npcs[GODDESS_ART]; if (!B) return null;
  const im = img(B.imgs ? B.imgs[0] : B.img); if (!im || !im.complete || !im.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue;
    const [h, s2, l] = rgb2hsl(px[i], px[i + 1], px[i + 2]); let H, S, Lt;
    if ((h < 38 || h > 330) && l > 0.55 && s2 > 0.15) { H = 260; S = 0.12; Lt = l * 0.92; }   // (skin, pinkish to peach: pale, a little cold)
    else if (h >= 24 && h < 70 && s2 > 0.3) { H = 345; S = 0.7; Lt = 0.08 + l * 0.32; }   // (gold hair and trim: a deep dark wine, so her pale face shows)
    else if (l > 0.62 || s2 <= 0.3 || (h >= 170 && h < 300)) { H = 272; S = 0.5; Lt = 0.12 + l * 0.38; }   // (the pale lavender robe, wings and hat: violet-black, light enough to stand off the dark window)
    else { H = 345; S = Math.min(1, s2 * 1.1); Lt = l * 0.55; }   // (any other colour, her lips and cheeks: a darker crimson)
    const [r, gg, b] = hsl2rgb(H, S, Lt); px[i] = r; px[i + 1] = gg; px[i + 2] = b;
  }
  g.putImageData(d, 0, 0);
  return (HS_EVIL = { canvas: c, frames: B.frames, anims: B.anims });
}
// the goddess standing in the portrait window (centred, about two thirds of its height); false if her picture is not ready
function hsGoddess(holy, cx, cy, rx, ry, now) {
  const B = holy ? (typeof goddessBank === 'function' && goddessBank(8)) : hsEvilBank(); if (!B) return false;
  const seq = (B.anims.idle && (B.anims.idle[2] || B.anims.idle.find(q => q && q.length))) || [], e = seqFrame(seq, now, true); if (!e) return false;
  const r = B.frames[e[0]]; if (!r) return false;
  const sc = ry * 1.45 / r[3], sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(B.canvas, r[0], r[1], r[2], r[3], Math.round(cx - r[2] * sc / 2), Math.round(cy - r[3] * sc / 2 + ry * 0.04), r[2] * sc, r[3] * sc);
  ctx.imageSmoothingEnabled = sm; return true;
}
// the portrait: the pixel card keeps Gemini's plain night (its dark blue, a few square stars); the holy one has the tunnel
function hsPortrait(F, P, cx, cy, rx, ry, k, now, c) {
  ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
  if (F.pixel) {   // the pixel card keeps Gemini's plain night in the window: its own dark blue and a few square stars
    ctx.fillStyle = '#18173a'; ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    const r = hsRng(77); for (let i = 0; i < 9; i++) { const a = r() * Math.PI * 2, d = 0.45 + r() * 0.5, b = r(); ctx.fillStyle = b > 0.6 ? '#7fe8ff' : b > 0.3 ? '#ff7ad8' : '#ffffff'; ctx.fillRect(Math.round(cx + Math.cos(a) * rx * d), Math.round(cy + Math.sin(a) * ry * d * 0.9), Math.max(1, k), Math.max(1, k)); }
  } else hsTunnel(cx - rx, cy - ry, rx * 2, ry * 2, rx, P);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(cx, cy + ry * 0.62, rx * 0.45, ry * 0.09, 0, 0, Math.PI * 2); ctx.fill();
  if (HS_SPECIES[hsTheme(c)] || !hsGoddess(P === HS_HOLY, cx, cy, rx, ry, now)) monsterPreview(c.sp, cx - rx * 0.82, cy - ry * 0.8, rx * 1.64, ry * 1.5, 9, now, 'idle', 3);   // (Velmoth, until her picture loads)
  ctx.restore();
}
function hsFrameImg(F, im, x, y, w, h, glow, sel) {
  // (the pixel card is Gemini's full picture: drawn smooth so its pixels shrink evenly, and with no glow round it)
  ctx.save(); if (!F.pixel || sel) { ctx.shadowColor = sel ? 'rgba(255,255,255,0.9)' : glow; ctx.shadowBlur = (sel ? 8 : 6) * RES; }
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(im, x, y, w, h); ctx.restore();
}
// THE RUNES GLOW one at a time, going slowly round the ring (the user), and only on the big card, when it is being looked at;
// the small cards stay still like every card. Each glyph is lifted from its own picture (assets/<card>_runes.png) and laid
// over itself with added light and a soft halo, fading in and out over HS_RUNE.ms.
const HS_RUNE = { ms: 1700, glow: '#fff3b0' };
function hsRunes(F, x, y, k, u) {
  const R = window.HOLY_RUNES && HOLY_RUNES[F.runes], im = R && img(`assets/${F.runes}_runes.png`); if (!R || !im || !im.complete || !im.naturalWidth) return;
  hsRingWave(R, im, x, y, k, u, HS_WAVE.kinds[(F.runes.match(/star|moon|thanks|holy/) || ['holy'])[0]]);
}
// THE FLOWING WAVE (2026-11-26, the user on the star and moon rings: "doesn't seem smooth, just looks like a ball of light going
// around", then "do that to the other level cards"). No round halo: only the pieces themselves light (a rune, a star, the
// constellation lines, a moon), with a faint glow hugging their shape. A crest of light moves round the ring, about three pieces
// lit at once (the one ahead brightening, the one behind dimming), easing in and out, one piece every K.ms.
// over: pale pieces on a pale band (the star's silver, the Thank You card's gold) are drawn over it with their glow, plus a
// little added light; the others (the holy card's navy band, the moons) are added as light.
const HS_WAVE = { span: 1.5, kinds: {
  holy: { ms: 1900, peak: 0.85, glow: '#fff3b0', blur: 5, over: false },
  thanks: { ms: 1900, peak: 0.9, glow: '#fff8e0', blur: 7, over: true },
  star: { ms: 2400, peak: 0.85, glow: '#bfe8ff', blur: 7, over: true },
  moon: { ms: 2400, peak: 0.8, glow: '#bfe8ff', blur: 4, over: false } } };
function hsRingWave(R, im, x, y, k, u, K) {
  const n = R.glyphs.length, pos = performance.now() / K.ms % n;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.shadowColor = K.glow; ctx.shadowBlur = K.blur * u * RES;
  R.glyphs.forEach((g, j) => {
    let d = j - pos; d -= Math.round(d / n) * n;
    if (Math.abs(d) >= HS_WAVE.span) return;
    const c = Math.cos(Math.PI / 2 * d / HS_WAVE.span), a = K.peak * c * c, [bx0, by0, bx1, by1] = g.box, dx = x + bx0 * k, dy = y + by0 * k, dw = (bx1 - bx0) * k, dh = (by1 - by0) * k;
    ctx.globalCompositeOperation = K.over ? 'source-over' : 'lighter'; ctx.globalAlpha = a; ctx.drawImage(im, bx0, by0, bx1 - bx0, by1 - by0, dx, dy, dw, dh);
    if (K.over) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.35; ctx.drawImage(im, bx0, by0, bx1 - bx0, by1 - by0, dx, dy, dw, dh); }
  });
  ctx.restore();
}
// ---- THE PIXEL LAYER (2026-11-26, the user: "the details and layout of them and the gauge look bad; the gauge should match
// the card's aesthetic"). Every word, the gauge and the stat icons are drawn on a small canvas at the art's own pixel size
// (F.grid: frame units per art pixel; ls: layer pixels per art pixel), blown up over the card with hard edges; the words go
// on top in the game's own lettering (hsReplay). Two inks only (cream and gold). Kept per card state, so it is drawn once, not every frame.
const HSX = { cream: '#f4ead2', gold: '#ffd24a', dim: '#5a5478', shade: '#0a0816',
  dark: { hi: '#e0ccff', mid: '#9a6cf0', lo: '#5a34b0' }, holy: { hi: '#fff4a8', mid: '#ffcc33', lo: '#b8800c' }, empty: { top: '#2a2650', mid: '#15132e' } };
// tiny pixel icons, one character per art pixel (. clear, # main, + light, - dark)
const HS_ICON = {
  sword: ['.....+#', '....+#.', '.-.+#..', '..##...', '..-#...', '.#..-..', '#......'],
  drop:  ['..+..', '..#..', '.+##.', '.###.', '#+###', '####-', '.###.'],
  glass: ['#####', '.+#-.', '..#..', '..+..', '.-#+.', '.###.', '#####'],
  inf:   ['.##...##.', '#..#.#..#', '#...#...#', '#..#.#..#', '.##...##.'],
  dia:   ['..#..', '.#+#.', '#+##-', '.#-#.', '..#..'] };
const HS_ICON_COL = { sword: ['#f0e6c8', '#ffffff', '#8a8070'], drop: ['#5ab8ff', '#cfeeff', '#2a6ab0'], glass: ['#ffd24a', '#fff4a8', '#b8800c'], inf: ['#7fe8ff', '#ffffff', '#2a8aa8'] };
function hsIcon(g, name, x, y, ls, cols) {
  const [m, l, d] = cols || HS_ICON_COL[name]; HS_ICON[name].forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return; g.fillStyle = ch === '+' ? l : ch === '-' ? d : m; g.fillRect(Math.round(x + i * ls), Math.round(y + j * ls), ls, ls); }));
}
// WORDS (2026-11-26, the user: the pixel font "doesn't look like the other in-game cards"): the layer no longer draws
// letters. hsPxText records each word (where it goes, in layer pixels, its ink, alignment and room), the layer keeps the
// list, and hsReplay draws them on the card in the game's own lettering after the layer is laid down: the name in the
// card-title metal like every card (NAME_METAL 8, white into gold), the rest in the game's text, at the size the pixel
// letters had (never under 7). HS_SC: screen pixels per layer pixel for the layer being built.
let HS_SC = 1;
const hsSize = gs => Math.max(7, 7 * gs * HS_SC * 1.2);
const hsTW = (g, str, gs) => ctw(str, hsSize(gs)) / HS_SC;
function hsPxText(g, str, x, y, gs, col, align = 'left', maxW = 0) {
  const size = maxW ? fitSize(str, maxW * HS_SC, hsSize(gs), 5) : hsSize(gs);
  (g.hsTexts = g.hsTexts || []).push({ str, x, y, col, size, align, maxW: maxW * HS_SC });
  return ctw(str, size) / HS_SC;
}
// LEVEL-CARD NAMES (2026-11-26, the user: the name's "text and font size don't match the border", "names are too tiny and not
// centred", "make sure it blends well with the card"). The name is sized from its own bar (letters 0.68 of its height), centred
// both ways in it, and drawn in inks taken from that card's frame (HS_INK: a light top, the main tone, and an outline in the
// bar's darkest colour). A long name first tightens its spacing, may shrink to 85%, and past that the card's short name is used.
const HS_INK = {
  dark: { top: '#fff4ff', mid: '#d6bcff', line: '#14062a' }, twilight: { top: '#fff4ff', mid: '#e8c8ff', line: '#14062a' },
  holy: { top: '#fffbe6', mid: '#ffd24a', line: '#3a2406' }, thanks: { top: '#fff6dc', mid: '#ffcf6a', line: '#3e0a12' },
  star: { top: '#ffffff', mid: '#cfe6ff', line: '#101a40' }, moon: { top: '#ffffff', mid: '#c8ccda', line: '#34080f' } };
const hsInk = c => HS_INK[hsTheme(c)] || HS_INK.dark;
function hsNameFit(str, short, bw, bh) {
  // (NATIVE RESOLUTION 2026-11-28: letter spacing in RES_LOOK units, the 2x it was tuned at, so the title fits the same at any RES)
  const fs0 = bh * 0.68, room = bw - bh * 0.5, W = (s, fs, sp) => { ctx.save(); ctx.font = `700 ${fs}px ${CARD_TITLE}`; if ('letterSpacing' in ctx) ctx.letterSpacing = `${fs * sp * RES_LOOK}px`; const w = ctx.measureText(s).width; ctx.restore(); return w; };
  for (const s of [str, short].filter(Boolean)) for (const [k, sp] of [[1, 0.06], [1, 0.02], [0.93, 0.02], [0.85, 0.02]]) { const w = W(s, fs0 * k, sp); if (w <= room) return { str: s, fs: fs0 * k, sp, w }; }
  const s = short || str; let fs = fs0 * 0.85; while (fs > 4 && W(s, fs, 0.02) > room) fs -= 0.25; return { str: s, fs, sp: 0.02, w: W(s, fs, 0.02) };
}
function hsNameText(str, cx, cy, fs, sp, ink) {
  ctx.save(); ctx.font = `700 ${fs}px ${CARD_TITLE}`; if ('letterSpacing' in ctx) ctx.letterSpacing = `${fs * sp * RES_LOOK}px`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; const y = cy + fs * 0.05;
  ctx.globalAlpha = 0.55; ctx.fillStyle = ink.line; ctx.fillText(str, cx + fs * 0.05, y + fs * 0.09); ctx.globalAlpha = 1;
  ctx.lineWidth = Math.max(1, fs * 0.2); ctx.strokeStyle = ink.line; ctx.strokeText(str, cx, y);
  const g = ctx.createLinearGradient(0, y - fs * 0.45, 0, y + fs * 0.45); g.addColorStop(0, ink.top); g.addColorStop(0.5, ink.mid); g.addColorStop(1, shade(ink.mid, -0.12));
  ctx.fillStyle = g; ctx.fillText(str, cx, y); ctx.restore();
}
// a soft dark shade behind words laid over bright art (the holy banner's cloud): no edge, just enough to read them
function hsSoftShade(cx, cy, rw, rh) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(1, rh / rw); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rw);
  g.addColorStop(0, 'rgba(14,10,34,0.78)'); g.addColorStop(0.6, 'rgba(14,10,34,0.5)'); g.addColorStop(1, 'rgba(14,10,34,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rw, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
function hsReplay(L, x, y, sc) {
  for (const t of L.texts || []) {
    const px = x + t.x * sc, py = y + t.y * sc;
    if (t.shade && t.col !== 'HSNAME') hsSoftShade(px, py, Math.min(t.maxW || 999, ctw(t.str, t.size)) * 0.62 + 8, t.size * 0.95);
    if (t.col === 'HSNAME') { const sz = hsNameFit(t.str, t.short, t.bw * sc, t.bh * sc); if (t.shade) hsSoftShade(px, py, sz.w * 0.62 + 8, sz.fs * 0.95); hsNameText(sz.str, px, py, sz.fs, sz.sp, t.ink); }
    else if (t.col === 'NAME') cardNameText(t.str, px, py, t.maxW || 999, t.size / 1.1, 8, 0);
    else ct(t.str, px, py, t.col, t.size, t.align);
  }
}
// the gauge: square blocks in the gold track, each with a light top row and a dark bottom row, empty ones in the panel's blue
// THE KILLS BAR (2026-12-05, the user: "is the exp bar for level card not centered for the exp bar frame", then BUILD IT). The
// inside of each big frame's bar, measured from its art (the dark trough between the bar's light top line and its lower line):
// [left, top, right, bottom] in the frame's units. The old track boxes were typed by eye: the Armoury's sat on the rim above
// the bar, the Star/Moon/Holy/Thanks ones took in part of the top line, and the Chain's thin bar rounded its blocks down
// onto the lower line. The blocks are now drawn on the screen in whole device pixels, centred both ways in the measured inside,
// with the same share of margin on every card (DESIGN.md: RULE, place things inside frame art from measured pixels).
const HS_BAR = {
  'assets/card_frame_pixel.png': [6.7, 120.9, 116.9, 122.9], 'assets/card_frame_holy_pixel.png': [44, 809.5, 792, 828],
  'assets/card_frame_thanks_pixel.png': [39, 822, 796, 841], 'assets/card_frame_star_pixel.png': [33, 824.5, 799, 842.5],
  'assets/card_frame_heart_pixel.png': [33, 824.5, 799, 842.5], 'assets/card_frame_moon_pixel.png': [36, 826.5, 805, 845.5],
  'assets/card_frame_portrait_pixel.png': [226, 766, 568, 782], 'assets/card_frame_armoury_pixel.png': [23, 574.5, 561, 587.5],
  'assets/card_frame_chain_pixel.png': [45, 575.5, 539, 588.5] };
function hsBarDraw(F, x, y, k, f, pal) {
  const B = HS_BAR[F.src]; if (!B) return;
  // (while a card turns over the canvas is squeezed sideways: then it is drawn in the canvas's own units, unsnapped)
  const T0 = ctx.getTransform(), dev = Math.abs(T0.a - T0.d) < 1e-3 && !T0.b && !T0.c && T0.a > 0, T = dev ? T0 : { a: 1, e: 0, f: 0 }, s = T.a, rd = v => dev ? Math.round(v) : v;
  const X0 = (x + B[0] * k) * s + T.e, X1 = (x + B[2] * k) * s + T.e, Y0 = (y + B[1] * k) * s + T.f, Y1 = (y + B[3] * k) * s + T.f;
  const art = F.grid * k * s, Hd = Y1 - Y0, m = Math.max(1, rd(Hd * 0.2)), bh = Math.max(2, rd(Hd - 2 * m)), by = rd((Y0 + Y1) / 2 - bh / 2);
  const bw = Math.max(3, rd(art * 4)), gap = Math.max(1, rd(art)), mx = Math.max(m, rd(art)), W = X1 - X0 - 2 * mx;
  const n = Math.max(4, Math.floor((W + gap) / (bw + gap))), bx0 = rd(X0 + (X1 - X0 - (n * (bw + gap) - gap)) / 2), on = Math.round(Math.min(1, f) * n), row = Math.max(1, rd(bh * 0.2));
  ctx.save(); if (dev) ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = 0; i < n; i++) {
    const bx = bx0 + i * (bw + gap), C = i < on ? pal : null;
    ctx.fillStyle = C ? C.mid : HSX.empty.mid; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = C ? C.hi : HSX.empty.top; ctx.fillRect(bx, by, bw, row);
    if (C) { ctx.fillStyle = C.lo; ctx.fillRect(bx, by + bh - row, bw, row); }
  }
  ctx.restore();
}
function hsPxGauge(g, x, y, w, h, f, pal, ls) {
  const bw = 4 * ls, gap = ls, n = Math.max(4, Math.floor((w + gap) / (bw + gap))), x0 = Math.round(x + (w - (n * (bw + gap) - gap)) / 2), on = Math.round(f * n);
  for (let i = 0; i < n; i++) {
    const bx = x0 + i * (bw + gap), C = i < on ? pal : null;
    g.fillStyle = C ? C.mid : HSX.empty.mid; g.fillRect(bx, y, bw, h);
    g.fillStyle = C ? C.hi : HSX.empty.top; g.fillRect(bx, y, bw, ls);
    if (C) { g.fillStyle = C.lo; g.fillRect(bx, y + h - ls, bw, ls); }
  }
}
const HS_LAYER = new Map();
function hsLayer(key, w, h, draw) {
  let L = HS_LAYER.get(key); if (L) return L;
  if (HS_LAYER.size > 40) HS_LAYER.clear();
  L = document.createElement('canvas'); L.width = w; L.height = h; const g = L.getContext('2d'); g.imageSmoothingEnabled = false; g.hsTexts = []; draw(g); L.texts = g.hsTexts; HS_LAYER.set(key, L); return L;
}
function hsBlitLayer(L, x, y, w, h) { const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(L, x, y, w, h); ctx.imageSmoothingEnabled = sm; hsReplay(L, x, y, w / L.width); }
// the big card's layer
function hsLayerBig(c, F, P, ls, opt) {
  const L = c.hl.lv || 1, Hk = c.hl.k || 0, need = HSOUL.need(L), sp = cardSpell(c), holy = P === HS_HOLY, pal = holy ? HSX.holy : HSX.dark;
  const aw = Math.round(F.W / F.grid), ah = Math.round(F.H / F.grid), R = r => r.map(v => Math.round(v / F.grid * ls));
  const key = ['big', hsTheme(c), L, Hk, ls, sp.power, sp.mp, sp.cd, opt.bare ? 1 : 0, opt.w].join('|'); HS_SC = opt.w / (aw * ls);
  // text sizes: gb (headings: one art pixel per font pixel) and gm (the rest, two thirds of that), never mixed by shrinking
  const gb = ls, gm = Math.max(1, Math.round(ls * 2 / 3));
  return hsLayer(key, aw * ls, ah * ls, g => {
    if (opt.bare) return;
    const T = (str, r, col, size, align = 'center') => { const [x0, y0, x1, y1] = R(r); return hsPxText(g, str, align === 'center' ? (x0 + x1) / 2 : align === 'right' ? x1 - 2 * ls : x0 + 2 * ls, (y0 + y1) / 2, size * ls, col, align, x1 - x0 - 4 * ls); };
    { const [x0, y0, x1, y1] = R(F.name);   // the name: sized and centred in its own bar, in the card's own inks (hsNameText)
      (g.hsTexts = g.hsTexts || []).push({ str: cardName(c), short: HS_SHORT[hsTheme(c)] || '', x: (x0 + x1) / 2, y: (y0 + y1) / 2, col: 'HSNAME', ink: hsInk(c), bw: x1 - x0, bh: y1 - y0, shade: holy }); }
    T(`LV ${L}`, F.plaque, HSX.cream, gb / ls);
    T(`${sp.name} · ${ELEMENTS[sp.el].name}`, F.spell, HSX.cream, gm / ls);
    // (a frame whose bar was measured, HS_BAR, gets its blocks from hsBarDraw on the screen instead, centred in device pixels)
    if (!HS_BAR[F.src]) { const [x0, y0, x1, y1] = R(F.track); hsPxGauge(g, x0 + ls, y0 + ls, x1 - x0 - 2 * ls, Math.max(2 * ls, y1 - y0 - 2 * ls), Math.min(1, Hk / need), pal, ls); }
    // the panel: the count, the heading, the six powers as diamonds, the next power, the passive, and "for ever"
    const [bx0, by0, bx1] = R(F.blurb), [lx0, , lx1, ly1] = R(F.ladder), mid = (bx0 + bx1) / 2, lmid = (lx0 + lx1) / 2, rows = 6, step = (ly1 - by0) / (rows + 0.4);
    let yy = by0 + step * 0.55;
    hsPxText(g, `${Hk} / ${need} kills`, mid, yy, gm, HSX.cream, 'center'); yy += step;
    hsPxText(g, `LV ${L}  >  LV ${L + 1}`, lmid, yy, gb, HSX.gold, 'center', lx1 - lx0); yy += step;
    { const LAD = hsLadder(c), n = LAD.length, dw = 5 * ls, gap = 3 * ls, x0 = Math.round(lmid - (n * (dw + gap) - gap) / 2);
      LAD.forEach(([lv], i) => hsIcon(g, 'dia', x0 + i * (dw + gap), yy - dw / 2, ls, L >= lv ? [pal.mid, pal.hi, pal.lo] : [HSX.dim, '#7a7498', '#3a3458'])); }
    yy += step;
    const next = hsLadder(c).find(([lv]) => lv > L), pv = cardPassives(c)[0];
    hsPxText(g, hsTheme(c) === 'heart' && typeof heartNextAt === 'function' ? `Next node: level ${heartNextAt(L)}` : next ? `Next: ${next[1]}` : `More power every level`, lmid, yy, gm, HSX.cream, 'center', lx1 - lx0 - 2 * ls); yy += step;
    if (pv) hsPxText(g, `${HS_SPECIES[hsTheme(c)] && pv.trait ? pv.trait : PASSIVES[pv.id].name} ${(PASSIVES[pv.id].fmt(passiveValue(pv.id, pv.tier) * (pv.mul || 1)).match(/[\d.]+%?/) || [''])[0]}`, lmid, yy, gm, HSX.cream, 'center', lx1 - lx0 - 2 * ls); yy += step;
    // "∞ grows without end": the ∞ and the words laid out together and centred in the panel (2026-12-05, the user: on the War God's
    // Armoury the words ran under the stat box; its ladder box reached past the plate's drawn edge, invcards.js). Words that still
    // don't fit at the smallest size say "grows forever".
    { const iw = 9 * ls, gp = 2 * ls, room = lx1 - lx0 - iw - gp - ls;
      let str = 'grows without end'; if (ctw(str, fitSize(str, room * HS_SC, hsSize(gm), 5)) / HS_SC > room) str = 'grows forever';
      const tw = Math.min(room, ctw(str, fitSize(str, room * HS_SC, hsSize(gm), 5)) / HS_SC), xs = Math.round(lmid - (iw + gp + tw) / 2);
      hsPxText(g, str, xs + iw + gp + tw / 2, yy, gm, HSX.gold, 'center', room); hsIcon(g, 'inf', xs, yy - 2.5 * ls, ls, holy ? [pal.mid, pal.hi, pal.lo] : null); }
    // the stat plate: a pixel sword, drop and hourglass beside their numbers
    const stat = (r, icon, str) => { if (icon === 'sword') { const [a0, b0, a1, b1] = R(r); hsPxText(g, `⚔${str}`, (a0 + a1) / 2, (b0 + b1) / 2, gm, '#ffe2b0', 'center', a1 - a0 - 4 * ls); return; }   // (power: the ⚔ every other card uses, 2026-11-27, the user: the sword symbol looked bad)
      const [x0, y0, x1, y1] = R(r), iw = HS_ICON[icon][0].length * ls, ih = HS_ICON[icon].length * ls, tw = hsTW(g, str, gm), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      if (iw + 2 * ls + tw <= x1 - x0 - 4 * ls) { const sx = Math.round(cx - (iw + 2 * ls + tw) / 2); hsIcon(g, icon, sx, Math.round(cy - ih / 2), ls); hsPxText(g, str, sx + iw + 2 * ls, cy, gm, HSX.cream, 'left'); }
      else { const top = Math.round(cy - (ih + 2 * ls + hsSize(gm) / HS_SC) / 2); hsIcon(g, icon, Math.round(cx - iw / 2), top, ls); hsPxText(g, str, cx, top + ih + 2 * ls + hsSize(gm) / HS_SC / 2, gm, HSX.cream, 'center', x1 - x0 - 2 * ls); } };   // (a narrow cell: the icon above its number)
    if (hsTheme(c) === 'heart' && typeof heartWeb === 'function') { const W = heartWeb(c), T = (r, str) => { const [x0, y0, x1, y1] = R(r); hsPxText(g, str, (x0 + x1) / 2, (y0 + y1) / 2, gm, HSX.cream, 'center', x1 - x0 - 4 * ls); };   // (the Goddess's Heart is never cast: its web, not a spell)
      T(F.pow, `◆${W.nodes}`); T(F.mp, `LV${W.next}`); T(F.cd, W.best); }
    else { stat(F.pow, 'sword', String(spellPow(sp))); stat(F.mp, 'drop', String(sp.mp)); stat(F.cd, 'glass', `${(sp.cd / 1000).toFixed(1)}s`); }
  });
}
// the small card's layer (not at icon size: there the plain badge and big numbers stay)
function hsLayerMini(c, F, P, ls, opt) {
  const L = c.hl.lv || 1, Hk = c.hl.k || 0, need = HSOUL.need(L), sp = cardSpell(c), holy = P === HS_HOLY, pal = holy ? HSX.holy : HSX.dark;
  const aw = Math.round(F.W / F.grid), ah = Math.round(F.H / F.grid), R = r => r.map(v => Math.round(v / F.grid * ls));
  const key = ['mini', hsTheme(c), L, Hk, ls, sp.power, sp.mp, sp.cd, opt.name === false ? 0 : 1, opt.w].join('|'); HS_SC = opt.w / (aw * ls);
  return hsLayer(key, aw * ls, ah * ls, g => {
    const T = (str, r, col, size) => { const [x0, y0, x1, y1] = R(r); return hsPxText(g, str, (x0 + x1) / 2, (y0 + y1) / 2, size * ls, col, 'center', x1 - x0 - 4 * ls); };
    const NM = (str, short, r) => { const [x0, y0, x1, y1] = R(r); (g.hsTexts = g.hsTexts || []).push({ str, short, x: (x0 + x1) / 2, y: (y0 + y1) / 2, col: 'HSNAME', ink: hsInk(c), bw: x1 - x0, bh: y1 - y0 }); };
    if (opt.name !== false) NM(cardName(c), HS_SHORT[hsTheme(c)] || cardName(c).split(' ')[0], F.name);   // (the small card: name and LV in the card's own inks, sized from their bars, like the big card)
    NM(`LV ${L}`, '', F.tag);
    const stat = (r, icon, str) => { if (icon === 'sword') { const [a0, b0, a1, b1] = R(r); hsPxText(g, `⚔${str}`, (a0 + a1) / 2, (b0 + b1) / 2, ls * 1.4, '#ffe2b0', 'center', a1 - a0 - 4 * ls); return; }   // (power: the ⚔ every other card uses, 2026-11-27, the user: the sword symbol looked bad)
      const [x0, y0, x1, y1] = R(r), iw = HS_ICON[icon][0].length * ls, cy = (y0 + y1) / 2, sx = Math.round((x0 + x1) / 2 - (iw + 2 * ls + hsTW(g, str, ls * 1.4)) / 2);
      hsIcon(g, icon, sx, Math.round(cy - 3.5 * ls), ls); hsPxText(g, str, sx + iw + 2 * ls, cy, ls * 1.4, HSX.cream, 'left', x1 - sx - iw - 4 * ls); };
    if (hsTheme(c) === 'heart' && typeof heartWeb === 'function') { const W = heartWeb(c), T = (r, str) => { const [x0, y0, x1, y1] = R(r); hsPxText(g, str, (x0 + x1) / 2, (y0 + y1) / 2, ls * 1.4, HSX.cream, 'center', x1 - x0 - 4 * ls); };
      T(F.cells[0], `◆${W.nodes}`); T(F.cells[1], `LV${W.next}`); T(F.cells[3], W.bestV); T(F.cells[2], W.bestName); }
    else { stat(F.cells[0], 'sword', String(spellPow(sp))); stat(F.cells[1], 'drop', String(sp.mp)); stat(F.cells[3], 'glass', `${(sp.cd / 1000).toFixed(1)}s`); }
    const gr = F.bar || F.cells[2], [x0, y0, x1, y1] = R(gr), gh = Math.max(3 * ls, Math.min(y1 - y0 - 2 * ls, 5 * ls));
    hsPxGauge(g, x0 + 2 * ls, Math.round((y0 + y1) / 2 - gh / 2), x1 - x0 - 4 * ls, gh, Math.min(1, Hk / need), pal, ls);
    if (F.bar) { const pv = cardPassives(c)[0]; if (pv) { const [x0, y0, x1, y1] = R(F.cells[2]), v = (PASSIVES[pv.id].fmt(passiveValue(pv.id, pv.tier) * (pv.mul || 1)).match(/[\d.]+%?/) || [''])[0], tw = hsTW(g, v, ls * 1.4), sx = Math.round((x0 + x1) / 2 - (tw + 7 * ls) / 2), cy = (y0 + y1) / 2;
      hsIcon(g, 'dia', sx, Math.round(cy - 2.5 * ls), ls, [pal.mid, pal.hi, pal.lo]); hsPxText(g, v, sx + 7 * ls, cy, ls * 1.4, HSX.cream, 'left'); } }
  });
}
// the big card (info page, summon reveal, fusion)
function drawHollowCardBig(c, x0, y0, w0, h0, now, opt = {}) {
  const P = hsPal(c), F = hsFrameBig(c), im = img(F.src);
  if (!im || !im.complete || !im.naturalWidth) return false;
  let w = w0, h = w0 * F.H / F.W; if (h > h0) { h = h0; w = h0 * F.W / F.H; }
  const x = x0 + (w0 - w) / 2, y = y0 + (h0 - h) / 2, k = w / F.W, u = w / 230, detail = w >= 100, perArt = k * F.grid;
  ctx.save(); if (opt.dim) ctx.globalAlpha = 0.45;
  { const [pcx, pcy, pr] = F.port, r = (pr + F.grid) * k; hsPortrait(F, P, x + pcx * k, y + pcy * k, r, r, k * F.grid, now, c); }
  hsFrameImg(F, im, x, y, w, h, P.glow, opt.sel);
  if (F.runes && detail) hsRunes(F, x, y, k, u);
  hsOrbInf(F, x, y, k, c);
  hsBlitLayer(hsLayerBig(c, F, P, perArt >= 1.6 ? 3 : perArt >= 1 ? 2 : 1, { ...opt, w: Math.round(w) }), x, y, w, h);
  if (!opt.bare) { const L = c.hl.lv || 1; hsBarDraw(F, x, y, k, (c.hl.k || 0) / HSOUL.need(L), P === HS_HOLY ? HSX.holy : HSX.dark); }
  if (opt.badge) { const gx = x + w - 10 * u, gy = y + 10 * u; ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(gx, gy, Math.max(4, 8 * u), 0, Math.PI * 2); ctx.fill(); ct(opt.badge, gx, gy + 0.3, '#2a1404', Math.max(4, 8 * u)); }
  ctx.restore(); return true;
}
// the small card (collection grid, deck board, card strip, picker)
// LIST2 item 17 (2026-11-28): the small frames have quarter-size copies (tools/make_mini_quarter.py, <name>_q4.png). A card
// drawn no wider on screen than the copy uses it, so the full ~850 px picture is only decoded for a big small card; a copy that
// fails to load falls back to the full picture, and a full picture not loaded yet borrows the copy if that one is ready.
const HS_Q4 = new Set(['assets/mini_frame_pixel.png', 'assets/mini_frame_holy_pixel.png', 'assets/mini_frame_thanks_pixel.png', 'assets/mini_frame_star_pixel.png', 'assets/mini_frame_moon_pixel.png', 'assets/mini_frame_heart_pixel.png']);
const hsReady = i => !!(i && i.complete && i.naturalWidth);
function hsMiniImg(F, w) {
  const qs = HS_Q4.has(F.src) ? F.src.replace(/\.png$/, '_q4.png') : null;
  if (qs) { const q = img(qs), qw = hsReady(q) ? q.naturalWidth : Math.round(w * RES);
    if (w * RES <= qw) { if (hsReady(q)) return q; if (!q.tries) { const f = IMGS[F.src]; return hsReady(f) ? f : null; } }
    else { const f = img(F.src); if (hsReady(f)) return f; if (hsReady(q)) return q; return null; } }
  const f = img(F.src); return hsReady(f) ? f : null;
}
function drawHollowMini(c, x0, y0, w0, h0, now, opt = {}) {
  const P = hsPal(c), F = hsFrameMini(c);
  let w = w0, h = w0 * F.H / F.W; if (h > h0) { h = h0; w = h0 * F.W / F.H; }
  const im = hsMiniImg(F, w); if (!im) return false;
  const x = x0 + (w0 - w) / 2, y = y0 + (h0 - h) / 2, k = w / F.W, B = r => [x + r[0] * k, y + r[1] * k, (r[2] - r[0]) * k, (r[3] - r[1]) * k];
  const L = c.hl.lv || 1, sp = cardSpell(c), pow = spellPow(sp), small = w < 64, perArt = k * F.grid;
  ctx.save(); if (opt.dim) ctx.globalAlpha = 0.45;
  { const [pcx, pcy, rx, ry] = F.port; hsPortrait(F, P, x + pcx * k, y + pcy * k, (rx + F.grid) * k, (ry + F.grid) * k, k * F.grid, 0, c); }
  hsFrameImg(F, im, x, y, w, h, P.glow, false);
  if (opt.sel) { ctx.strokeStyle = '#ffd860'; ctx.lineWidth = 1.2; ctx.strokeRect(x + 0.6, y + 0.6, w - 1.2, h - 1.2); }
  // (no ∞ on the small card: too small to see, the user asked it gone 2026-11-27; the big card and its back keep theirs)
  if (small) {   // icon size (2026-11-26, the user: "4 squares at the bottom but 2 big numbers, it doesn't look good"): one value in
    // each square, centred in it and sized from it (never under 7 px), the level in its own tag, all in the card's own inks
    const ink = hsInk(c), pv = cardPassives(c)[0], pvs = pv ? (PASSIVES[pv.id].fmt(passiveValue(pv.id, pv.tier) * (pv.mul || 1)).match(/[\d.]+%?/) || [''])[0] : '';
    const put = (r, str, col) => { if (!str) return; const [cx, cy, cw, ch] = B(r), sz = hsNameFit(str, '', cw, ch), fs = Math.max(7, sz.fs); hsNameText(str, cx + cw / 2, cy + ch / 2, fs, sz.sp, col ? { ...ink, mid: col, top: shade(col, 0.45) } : ink); };
    { const G = hsInfGeom(F, x, y, k), [bx, , bw] = B(F.lvbox || F.tag), fs = Math.max(7, G.h / 0.7), lv = ctw(`LV ${L}`, fs) <= bw - 2 ? `LV ${L}` : String(L);   // (the level: in the top-right box on the orb's row, centred on the ∞'s line, as tall as it)
      hsNameText(lv, Math.round(bx + bw / 2), G.cy, fs, 0.02, ink); }
    if (hsTheme(c) === 'heart' && typeof heartWeb === 'function') { const W = heartWeb(c); put(F.cells[0], `◆${W.nodes}`); put(F.cells[1], `LV${W.next}`, '#8fd8ff'); put(F.cells[2], W.bestShort); put(F.cells[3], W.bestV); }
    else { put(F.cells[0], String(pow), '#ffd58a'); put(F.cells[1], String(sp.mp), '#8fd8ff'); put(F.cells[2], pvs); put(F.cells[3], `${(sp.cd / 1000).toFixed(1)}s`); }
  } else hsBlitLayer(hsLayerMini(c, F, P, perArt >= 1.6 ? 2 : 1, { ...opt, w: Math.round(w) }), x, y, w, h);
  if (opt.badge) dcKeyGem(opt.badge, x + F.badge[0] * k, y + F.badge[1] * k, Math.max(6, 16 * w / 215));
  ctx.restore(); return true;
}
{ const big = drawCardFrameArt; drawCardFrameArt = (c, ...a) => c && c.hl ? drawHollowCardBig(c, ...a) : big(c, ...a); }
{ const mini = drawMiniFrameArt; drawMiniFrameArt = (c, ...a) => c && c.hl ? drawHollowMini(c, ...a) : mini(c, ...a); }
// LIST2 item 17 (2026-11-28): the frames are no longer asked for at start (~80 MB of pixels for every level card's frames); each
// loads the first time a level card is drawn, and until then that card draws the plain card frame for a moment

// ---- THE BACK OF THE LEVEL CARD (2026-11-26, the user: "back side of the card shows all info on the unlocked skills and
// their stats"). In the card's big view (the info popup) a tap on the card, or B, turns it over with a short flip
// (HS_VIEW: which card, which side, when it turned). The back keeps the card's own frame, darkened under a panel listing
// every power of Hollow Eclipse in level order: what it does and its numbers, worked out from the card's spell and the
// hero's own spell strength (castSpell: base = power x spellMult), the ones not reached yet dimmed with the level that
// wakes them. Under the list: the whole cast's damage, MP, cooldown, and the MP it gives back.
let HS_VIEW = null;
const HS_FLIP_MS = 320;
// the powers, as hollowSoulCast casts them: [level, name, what it does, damage share of the base or null, hits]
// (the Holy Goddess's Radiant Eclipse does the same in light: its own names for each step, same numbers)
const HS_POWERS_HOLY = [['Three holy smites', 'a lance of light from each'], ['The light folds in', 'the finale, growing every level'], ['Purifying pull', null],
  ['Divine beams', 'three pillars of light'], ['Falling swords', 'a ring of holy swords'], ['Pillars of light', 'on up to six foes, with its status'], ['Time stops', 'a clock shatters before it all begins']];
const HS_POWER_SETS = {};
const HS_POWERS = [
  [1, 'Three shadow Sages', 'a burst of night from each', 0.4, 3],
  [1, 'The void folds in', L => `the finale, growing every level`, L => 1 + L * 0.08, 1],
  [3, 'Gravity well', L => `pulls in foes within ${110 + L * 6} px`, null, 0],
  [5, 'Void rifts', 'three tears in the air', 0.3, 3],
  [7, 'Shadow spikes', 'a ring that throws foes up', 0.5, 1],
  [8, 'Shadow tendrils', 'seize up to six foes, with its status', 0.3, 6],
  [10, 'Time stops', 'a clock shatters before it all begins', null, 0],
];
function hsBase(c) {
  const sp = cardSpell(c), p = window.GAME && GAME.world && GAME.world.player;
  return Math.round(sp.power * (p && typeof spellMult === 'function' ? spellMult(p, sp) : 1));
}
function drawHollowBack(c, x0, y0, w0, h0, now) {
  const P = hsPal(c), holy = P === HS_HOLY, F = hsFrameBig(c), im = img(F.src); if (!im || !im.complete || !im.naturalWidth) return false;
  let w = w0, h = w0 * F.H / F.W; if (h > h0) { h = h0; w = h0 * F.W / F.H; }
  const x = x0 + (w0 - w) / 2, y = y0 + (h0 - h) / 2, k = w / F.W, u = w / 230, L = c.hl.lv || 1, sp = cardSpell(c), base = hsBase(c);
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, x, y, w, h);
  const [nx, ny, nw, nh] = [x + F.name[0] * k, y + F.name[1] * k, (F.name[2] - F.name[0]) * k, (F.name[3] - F.name[1]) * k];
  // the panel over everything under the banner, in the card's own dark blue with a gold edge
  const px = x + 6 * u, py = ny + nh + 5 * u, pw = w - 12 * u, ph = y + h - py - 6 * u;
  { const PN = HS_PANEL[hsTheme(c)]; hsGoldBox(ctx, px, py, pw, ph, k * F.grid, PN ? PN.fill : holy ? '#14122e' : '#0e0a20', PN && PN.edge); }   // (the frame's own pixel border)
  { const sz = hsNameFit(sp.name, '', nw, nh); if (holy) hsSoftShade(nx + nw / 2, ny + nh / 2, sz.w * 0.62 + 8, sz.fs * 0.95); hsNameText(sz.str, nx + nw / 2, ny + nh / 2, sz.fs, sz.sp, hsInk(c)); }
  hsOrbInf(F, x, y, k, c);
  // (the words stay inside the pixel border: its five art pixels, plus a little room)
  const bd = 5 * k * F.grid, pad = bd + 4 * u, iw = pw - 2 * pad, s1 = Math.max(7, 8.6 * u), s2 = Math.max(7, 7.4 * u), lx = px + pad, rx = px + pw - pad;
  let yy = py + bd + 8 * u;
  { const hd = hsTheme(c) === 'heart' ? `LEVEL ${L}  ·  its passive web` : `LEVEL ${L}  ·  ${ELEMENTS[sp.el].name}  ·  base ${base}`; ct(hd, px + pw / 2, yy, HSX.gold, fitSize(hd, iw, s1)); } yy += 13 * u;
  let total = 0;
  for (const [pi, [lv, name0, what0, share, hits]] of (HS_POWER_SETS[hsTheme(c)] || HS_POWERS).entries()) {
    const HN = hsTheme(c) === 'holy' && HS_POWERS_HOLY[pi], name = HN ? HN[0] : name0, what = HN && HN[1] ? HN[1] : what0, on = L >= lv, sh = typeof share === 'function' ? share(L) : share, txt = typeof what === 'function' ? what(L) : what;
    const head = `${on ? '◆' : '◇'} LV ${lv}  ${name}`, dmg = sh ? `${hits > 1 ? hits + ' x ' : ''}${Math.round(base * sh)}` : '';
    if (on && sh) total += Math.round(base * sh) * (lv === 8 ? 1 : hits);   // (tendrils counted on one foe)
    ct(head, lx, yy, on ? HSX.cream : 'rgba(200,184,232,0.45)', fitSize(head, iw - 44 * u, s1), 'left');
    if (dmg) ct(dmg, rx, yy, on ? (holy ? '#ffe28a' : '#ffb0d8') : 'rgba(200,184,232,0.4)', s1, 'right');
    yy += s1 * 1.15;
    ct(on ? txt : `wakes at level ${lv}`, lx + 9 * u, yy, on ? HSX.soft || '#c8b8e8' : 'rgba(200,184,232,0.35)', fitSize(on ? txt : `wakes at level ${lv}`, iw - 10 * u, s2), 'left', false);
    yy += s2 * 1.5;
  }
  const beyond = hsTheme(c) === 'heart' ? 'Grows without end: a new node every few levels' : `Grows without end: power x${hsoulPow(L).toFixed(2)}`;
  hsInfinity(lx + 4 * u, yy, 4.5 * u, Math.max(0.6, 1.1 * u), holy ? HSX.gold : '#7fe8ff');
  ct(beyond, lx + 12 * u, yy, HSX.cream, fitSize(beyond, iw - 14 * u, s2), 'left', false); yy += s2 * 1.7;
  ctx.fillStyle = 'rgba(255,210,74,0.35)'; ctx.fillRect(lx, yy - s2 * 0.8, iw, Math.max(1, u));
  const foot = hsTheme(c) === 'heart' && typeof heartWeb === 'function' ? [`${heartWeb(c).nodes} nodes lit in its web`, `next node at level ${heartWeb(c).next}  ·  never cast, always counts`] : [`Whole cast ~${total} damage`, `${sp.mp} MP  ·  ${(sp.cd / 1000).toFixed(1)}s  ·  ${HS_FOOT[hsTheme(c)] ? HS_FOOT[hsTheme(c)](L) : `gives back ${10 + L}% MP`}`];
  ct(foot[0], px + pw / 2, yy + s1 * 0.4, HSX.gold, fitSize(foot[0], iw, s1)); ct(foot[1], px + pw / 2, yy + s1 * 1.6, HSX.cream, fitSize(foot[1], iw, s2));
  yy += s1 * 3;   // (then the card's passives, by their own names: the Thank You card's are its jokes)
  for (const pv of cardPassives(c)) { if (yy > py + ph - bd - s2) break; const t2 = `◆ ${pv.trait || PASSIVES[pv.id].name}: ${PASSIVES[pv.id].fmt(passiveValue(pv.id, pv.tier) * (pv.mul || 1))}`; ct(t2, lx, yy, HSX.cream, fitSize(t2, iw, s2), 'left', false); yy += s2 * 1.35; }
  ctx.restore(); return true;
}
// the flip: the card squeezes to an edge and opens on its other side
{ const front = drawHollowCardBig; drawHollowCardBig = (c, x0, y0, w0, h0, now, opt = {}) => {
  const V = HS_VIEW && c && HS_VIEW.uid === c.uid && w0 >= 100 ? HS_VIEW : null; if (!V) return front(c, x0, y0, w0, h0, now, opt);
  const t = Math.min(1, (performance.now() - V.t) / HS_FLIP_MS), back = t < 0.5 ? !V.back : V.back, sx = Math.max(0.03, Math.abs(Math.cos(t * Math.PI)));
  ctx.save(); ctx.translate(x0 + w0 / 2, 0); ctx.scale(sx, 1); ctx.translate(-(x0 + w0 / 2), 0);
  const ok = back ? drawHollowBack(c, x0, y0, w0, h0, now) : front(c, x0, y0, w0, h0, now, opt);
  ctx.restore(); return ok;
}; }
// the info popup: tap the card or press B to turn it; a hint under it; the view forgets the card when the popup closes
{ const up = updateCardPopup; updateCardPopup = (game, m) => {
  const st = cardStacks(game.profile)[m.open], c = st && st.c;
  if (c && c.hl) {
    if (!HS_VIEW || HS_VIEW.uid !== c.uid) HS_VIEW = { uid: c.uid, back: false, t: 0 };
    if (hit('KeyB') || clicked(POP.x, POP.y, POP.W, POP.H)) { HS_VIEW.back = !HS_VIEW.back; HS_VIEW.t = performance.now(); if (typeof SFX !== 'undefined' && SFX.click) SFX.click(); return; }
  } else HS_VIEW = null;
  const r = up(game, m); if (m.open == null) HS_VIEW = null; return r;
}; }
{ const dp = drawCardPopup; drawCardPopup = (game, m, c, now) => {
  const r = dp(game, m, c, now);
  if (c && c.hl) ct(HS_VIEW && HS_VIEW.back ? 'Tap the card (B) to turn it back' : 'Tap the card (B) to see its powers', POP.x + POP.W / 2, POP.y + POP.H + 7, '#e8dcc8', 7.4);
  return r;
}; }

;
// ==== js/thankyou.js ====
'use strict';
// THE THANK YOU CARD (2026-11-26, the user: "a thank you for playing card with an extremely good but funny passive/stats, and
// the ability shows a kind of thank you"; "rank isn't SSS, it's a level card"). A LEVEL card like the goddesses (hollowsoul.js):
// no rank, levels for ever from kills, one per player. Every player gets it once, in a letter in the mailbox. Its art is the
// little Puddle Slime ('006'), bowing. Its spell THANK YOU! costs 1 MP and cools in 4 s, hits hard for a card that silly, and
// says thank you: a bow, confetti, hearts and kind words over every foe it touches, and a little healing. It grows by level
// like Hollow Eclipse (TY_LADDER). Its passives are five real ones at half again their strength, with funny names.
const TY = { sp: 'tyfp', key: 'thanksCard', pow: 2.5, mp: 1, cd: 4000, heal: 0.08, col: '#ffb8e0', mul: 1.5,
  confetti: ['#ff6a8a', '#ffd24a', '#7fe8ff', '#9aff8a', '#c8a0ff', '#ffffff'],
  words: ['thank you!', 'thanks!', 'you rock!', 'see you tomorrow!', 'you\'re the best!', 'thanks for playing!', 'sweet dreams!'] };
SPECIES[TY.sp] = { name: 'Thank You for Playing!', raid: true, hp: 400, dmg: 30, spd: 30, sig: 'hide', trait: 'Warm Fuzzies',
  spell: { n: 'Thank You!', a: 'nova', el: 'holy', fx: FX.HOLY, icon: 31, sx: 'thanks', mp: TY.mp, cd: TY.cd, always: true,
    d: 'The little slime bows to everyone near you: confetti, hearts and a hit that says thanks, and you feel a bit better', short: 'Thank You!: a bow, confetti and hearts for every foe, and a little healing for you.' } };
if (D.monsters && D.monsters['006']) D.monsters[TY.sp] = D.monsters['006'];
HS_NAMES.thanks = 'Thank You for Playing!'; HS_SHORT.thanks = 'Thank You!'; HS_SPECIES.thanks = TY.sp; HS_PALS.thanks = HS_HOLY;   // (gold inks and gauge; its own frames below)
// its own frames (2026-11-26, Gemini's pixel art from the user: a rune ring with two crossed swords and a red ribbon, a sword in the
// stone, pink and cream behind; cut by tools/cut_pixel_frames.py, its runes found by tools/holy_runes.py, gold mode), measured
// in the pictures' own pixels. Its runes glow one by one on the big card like the holy card's.
HS_FRAMES.thanks = {
  big: { src: 'assets/card_frame_thanks_pixel.png', W: 833, H: 1266, grid: 6.362, pixel: true, runes: 'card_frame_thanks_pixel', name: [159, 48, 646, 136], orb: [745.6, 89.2, 52.7],
    plaque: [567, 183, 813, 275], port: [288, 437, 165], spell: [20, 713, 817, 783], track: [37, 817, 797, 842], blurb: [37, 850, 810, 965], ladder: [37, 970, 530, 1245], cols: 1,
    pow: [558, 997, 675, 1100], mp: [692, 997, 812, 1100], cd: [558, 1120, 812, 1233], ink: '#f4ecff', soft: '#d8d0f0' },
  mini: { src: 'assets/mini_frame_thanks_pixel.png', W: 878, H: 1178, grid: 7.48, pixel: true, orb: [94, 84.5, 55.2], tag: [667, 25, 850, 142], port: [439, 381, 176, 176],
    name: [197, 25, 642, 125], bar: [17, 655, 858, 717], cells: [[33, 747, 430, 942], [447, 747, 853, 942], [33, 958, 430, 1150], [447, 958, 853, 1150]], badge: [700, 560] } };
// LIST2 item 17 (2026-11-28): its frames are no longer asked for at start; they load the first time a level card is drawn (hollowsoul.js)
HS_FOOT.thanks = L => `heals you ${Math.round((TY.heal + L * 0.005) * 100)}%`;
// what each level wakes (front diamonds and "Next:"), and the back's list: [level, name, what, share of base or null, hits]
HS_LADDERS.thanks = [[1, 'A polite bow'], [3, 'Confetti cannon'], [5, 'Group hug'], [7, 'Standing ovation'], [8, 'Fan mail'], [10, 'See you tomorrow!']];
HS_POWER_SETS.thanks = [
  [1, 'A polite bow', 'a thank-you hit on every foe near you', 1, 1],
  [1, 'Feel-good', L => `heals you ${Math.round((TY.heal + L * 0.005) * 100)}% of your HP`, null, 0],
  [3, 'Confetti cannon', 'five pops of confetti', 0.25, 5],
  [5, 'Group hug', 'pulls foes in close for a hug', null, 0],
  [7, 'Standing ovation', 'foes jump up out of their seats', 0.5, 1],
  [8, 'Fan mail', 'hearts fly to up to six foes', 0.35, 6],
  [10, 'See you tomorrow!', L => `a last big wave goodbye, growing every level`, L => 1 + L * 0.08, 1],
];
// its numbers: much stronger than a card that silly has any right to be, for 1 MP
{ const base = cardSpell; cardSpell = c => { const s = base(c); if (s && c && c.sp === TY.sp) { s.power = Math.round(s.power * TY.pow); s.mp = TY.mp; s.cd = TY.cd; s.name = 'Thank You!'; s.el = 'holy'; } return s; }; }
// its passives: five real ones, half again as strong, with funny names
{ const base = cardPassives; cardPassives = c => c && c.sp === TY.sp ? [['hide', 'Warm Fuzzies'], ['crit', 'Standing Ovation'], ['vamp', 'Group Hug'], ['evade', 'Humble Bow'], ['frenzy', 'Too Excited to Wait']]
  .map(([id, trait]) => ({ id, tier: c.tier, mul: TY.mul, trait })) : base(c); }
// THE SPELL
{ const base = castSpell; castSpell = (world, a, sp, link, boost) => sp && sp.sx === 'thanks' ? thankYouCast(world, a, sp, link || 0, boost || 1) : base(world, a, sp, link, boost); }
function thankYouCast(world, a, sp, link, boost) {
  const L = sp.hlv || 1, b = sp.power * spellMult(a, sp, link, boost), el = 'holy', col = TY.col;
  const opts = (extra = {}) => Object.assign({ base: b, el, status: true, spell: true, pop: 150, push: 40 }, extra);
  const fx = (k, x, y, s, d) => { const f = vfxAt(k, x, y, s, { delay: d }); if (f) world.fx.push(f); };
  const say = (x, y, d, str, c2) => world.timers.push({ t: d, fn: () => floatText(world, x, y, str, c2 || col, 9) });
  const confetti = (x, y, d, n = 10) => world.timers.push({ t: d, fn: () => { for (const c2 of TY.confetti) impactBurst(world, x + rand(-10, 10), y + rand(-8, 4), c2, Math.ceil(n / 3), rand(-1, 1), -1); } });
  a.castLen = 600; a.invuln = Math.max(a.invuln || 0, 500);
  world.spellName = { str: L >= 10 ? 'THANK YOU FOR PLAYING!' : 'THANK YOU!', col, t: 2000, team: a.team, big: true };
  say(a.x, a.y - 52, 0, '♥ thank you! ♥', '#ffffff');
  const foes = enemiesOf(world, a).filter(o => !o.dead && dist(o, a) < 120 + L * 4);
  // a polite bow: a soft ring, a heart over the hero, and a thank-you hit on every foe near
  fx('xf_stars', a.x, a.y - 12, 1, 60); fx('xf_heart', a.x, a.y - 40, 0.9, 120);   // (the bow: a burst of stars and a heart over the hero; free packs, tools/build_extra_fx.py)
  world.rings.push({ x: a.x, y: a.y, r: 60, t: -100, col }, { x: a.x, y: a.y, r: 36, t: -160, col: '#ffffff' });
  foes.forEach((o, i) => { const d = 200 + i * 60; say(o.x, o.y - 34, d, pick(TY.words)); confetti(o.x, o.y - 14, d, 6); fx('xf_hit_white', o.x, o.y - 12, 0.9, d); strike(world, a, o.x, o.y, 22, d, opts({ base: b * 1 })); });
  // feel-good: a little healing for you
  world.timers.push({ t: 300, fn: () => { if (!a.dead) heal(world, a, Math.round(a.maxHp * (TY.heal + L * 0.005))); } });
  if (L >= 3) for (let k = 0; k < 5; k++) { const an = k / 5 * Math.PI * 2, x = a.x + Math.cos(an) * 50, y = a.y + Math.sin(an) * 30, d = 450 + k * 90; confetti(x, y, d, 12); fx('xf_firework', x, y - 10, 0.55, d); strike(world, a, x, y, 26, d, opts({ base: b * 0.25, pop: 120 })); }
  if (L >= 5) world.timers.push({ t: 520, fn: () => { for (const o of foes) if (!o.dead && !o.heavy) { o.x += (a.x - o.x) * 0.35; o.y += (a.y - o.y) * 0.35; } fx('xf_heart', a.x, a.y - 30, 1.1, 0); say(a.x, a.y - 64, 0, 'group hug!', '#ffd24a'); } });
  if (L >= 7) { strike(world, a, a.x, a.y, 70, 800, opts({ base: b * 0.5, launch: 200, pop: 160 })); say(a.x, a.y - 76, 800, 'standing ovation!', '#ffd24a'); confetti(a.x, a.y - 20, 820, 18); fx('xf_firework', a.x, a.y - 20, 1, 800); fx('xf_stars', a.x, a.y - 10, 1.1, 860); }
  if (L >= 8) foes.slice(0, 6).forEach((o, i) => { const d = 950 + i * 70; say(o.x, o.y - 46, d, '♥', '#ff6a8a'); fx('xf_heart', o.x, o.y - 24, 0.7, d); strike(world, a, o.x, o.y, 18, d, opts({ base: b * 0.35 })); });
  if (L >= 10) { const d = 1250; fx('xf_firework', a.x, a.y - 30, 1, d); fx('xf_firework', a.x - 40, a.y - 50, 0.7, d + 180); fx('xf_firework', a.x + 40, a.y - 50, 0.7, d + 320); fx('xf_magic_holy', a.x, a.y - 8, 1.2, d + 60); confetti(a.x, a.y - 24, d + 80, 24); say(a.x, a.y - 88, d, 'see you tomorrow!', '#ffffff');
    world.timers.push({ t: d + 100, fn: () => { world.shake = Math.max(world.shake || 0, 3); world.rings.push({ x: a.x, y: a.y, r: 110, t: 0, col }, { x: a.x, y: a.y, r: 70, t: -80, col: '#ffffff' }); } });
    strike(world, a, a.x, a.y, 110, d + 150, opts({ base: b * (1 + L * 0.08), pop: 220 })); }
  // (no pickup ding on every cast: it comes every 4 s; the user: "annoying seeing that pop up with the ding sound", 2026-11-27)
}
// THE LETTER: every player gets the card once, as soon as this reaches their save
const TY_MAIL = { key: TY.key, title: 'Thank you for playing!', text: 'From all of us: thank you for playing, hunter. Here is a little friend who wants to say it too. It is a level card, so it grows with every kill, for ever. There is only one, and it is yours.' };
function thankYouTick(game) {
  const pr = game.profile; if (!pr || typeof sendMail !== 'function' || (pr.mailKeys || {})[TY.key] || hsOwned(pr, 'thanks')) return;
  sendMail(game, { ...TY_MAIL, gifts: { cards: [{ hl: 'thanks' }] } });
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); thankYouTick(game); return r; }; }

;
// ==== js/tentfolk.js ====
'use strict';
// WALK-IN DOORS AND THE TENT FOLK: the giant trees and the camps out in the zones (tents, snow huts, ember huts) are walked into, like a town door, with no key to press.
// Someone lives in every camp. Each day they ask you to clear the monsters around it (the area it stands in and the areas either side) for 1 summon coin.
// pr.tents = { key: { day, region, have, state } }, state 0 not asked yet, 1 on the job, 2 paid.
const TENT = { pay: 1, need: 15, near: 90, reach: 1, hold: 120, marks: 2, banks: { '005:0': 'Tent', '041:1': 'Snow Hut', '272:4': 'Ember Hut' } };
// each camp has its own person: twelve walks of life and thirteen names give every camp a name no other camp has
const TENT_LOOKS = ['103', '105', '111', '112', '114', '118', '120', '121', '123', '124', '125', '126'], TENT_TRADES = ['Scout', 'Trapper', 'Camper', 'Ranger', 'Pilgrim', 'Forager', 'Tracker', 'Drifter', 'Hermit', 'Tanner', 'Sergeant', 'Prospector'], TENT_NAMES = ['Tam', 'Odd', 'Nell', 'Wyn', 'Ona', 'Rook', 'Bree', 'Sol', 'Lin', 'Vey', 'Holt', 'Dara', 'Finn'];
const TENT_ASKS = [
  a => `I have not slept in three nights. Everything in ${a} comes sniffing round this camp. Clear them out?`,
  a => `Monsters on every side of me. Thin out ${a} and the paths around it, and I can go out for water again.`,
  a => `I pitched here because it was quiet. ${a} is not quiet any more. See to it, would you?`,
  a => `They took my pack and my boots. Get rid of whatever is prowling ${a} before they come back for me.`,
];
const tentKey = o => `${o.x}:${o.bottom}`, tentHash = key => Math.abs(key.split(':').reduce((a, b) => (a * 31 + Math.round(+b) + WORLD_SEED) | 0, 11));
const tentArea = r => regionName(r).replace(/^.*· /, '').replace(/ \(.*$/, '');
// every door out in the wild, found once per world
function zoneDoors(w) {
  if (w._zoneDoors) return w._zoneDoors; const out = [], looks = TENT_LOOKS.filter(n => D.npcs[n]); let n = 0;
  for (const o of w.objects) {
    const camp = TENT.banks[`${o.bank}:${o.fi}`], tree = o.bank === '046' && (o.fi === 2 || o.fi === 3); if (!camp && !tree) continue;
    const r = objRec(o.bank, o.fi), R = regionAt(o.x), x = o.x + r[4] + r[2] / 2; if (camp && (!R || R.zone < 0)) continue;
    const key = tentKey(o); if (tree) { out.push({ o, x, y: o.bottom, tree: true, key: treeKey(o), label: `${treePerson(treeKey(o))[1]}'s Tree` }); continue; }
    const who = `${TENT_TRADES[n % TENT_TRADES.length]} ${TENT_NAMES[n % TENT_NAMES.length]}`; out.push({ o, x, y: o.bottom, key, camp, who, npc: looks[n % looks.length], label: `${who}'s ${camp}` }); n++;
  }
  return (w._zoneDoors = out);
}
const zoneDoorNear = (w, p) => zoneDoors(w).find(d => Math.abs(p.x - d.x) < 16 && p.y > d.y - 6 && p.y < d.y + 20) || null;
function tentState(pr, key, region) {
  const T = pr.tents || (pr.tents = {}), today = dayNo(); let S = T[key];
  if (!S || S.day !== today) { for (const k in T) if (T[k].day !== today) delete T[k]; S = T[key] = { day: today, region, have: 0, state: 0 }; }
  return S;
}
// inside a camp: one small room, not a house. Built once from the houses' own tiles and furniture (tileset 100): the back wall,
// a plank floor with a rug, the bed and a bench against the wall, a table, a plant, and the flap at the bottom
// each zone's camp folk have a few words of their own, and their own way of saying it is quiet again
const TENT_ZONE = {
  1: { asks: [a => `The lanterns in ${a} keep going out, and something moves between the trees when they do. Would you chase it off?`,
              a => `I came to ${a} to listen to the owls. Now all I hear is growling. Clear them away for me?`],
       quiet: 'The grove is hushed again. Listen: an owl. Come back tomorrow.' },
  2: { asks: [a => `Up here the wind carries every sound, and everything in ${a} sounds hungry. Thin them out?`,
              a => `I pitched my tent on the softest cloud in ${a}. The monsters found it soft too. Help me?`],
       quiet: 'Only the wind now. Come back tomorrow; the clouds drift, and so do they.' },
  3: { asks: [a => `My little fire is the only warm thing in ${a}, and the monsters know it. Drive them back?`,
              a => `The snow muffles everything in ${a}, so they creep right up to the flap. See them off?`],
       quiet: 'Just the snow falling now. Come back tomorrow, and bring something warm to drink.' },
  4: { asks: [a => `Water is precious out here, and the beasts of ${a} keep circling my water-skins. Drive them off?`,
              a => `I follow the cool night wind across ${a}. Lately the monsters follow me. Help a nomad?`],
       quiet: 'Quiet sands at last. Come back tomorrow, and sit in the shade a while.' },
};
const TENT_ROOM = { w: 11, h: 9, door: 5,
  objs: [[100, 51, 47, 72], [100, 44, 95, 46], [100, 45, 151, 58], [100, 53, 127, 92]],
  block: [[2, 2], [3, 2], [2, 3], [3, 3], [2, 4], [3, 4], [5, 2], [6, 2], [9, 2], [9, 3], [7, 4], [8, 4], [7, 5], [8, 5]] };
function tentMap() {
  if (MAPS.int_tent) return 'int_tent';
  const R = TENT_ROOM, W = R.w, H = R.h, n = W * H, ground = new Uint16Array(n), overlay = new Uint16Array(n), solid = new Uint8Array(n), reach = new Uint8Array(n);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, side = x === 0 || x === W - 1;
    let t = -1;
    if (!side && y === 0) t = x % 2 ? 8 : 9; else if (!side && y === 1) t = x % 2 ? 18 : 19;   // the wall: its top, then its face
    else if (!side && y < H - 1) t = y >= 3 && y <= 5 && x >= 3 && x <= 7 ? 23 : 24;   // planks, and the rug
    else if (y === H - 1 && x === R.door) t = 1;   // the way out
    ground[i] = t + 1; solid[i] = t < 0 || y < 2 ? 1 : 0;
  }
  for (const [x, y] of R.block) solid[y * W + x] = 1;
  for (let i = 0; i < n; i++) reach[i] = solid[i] ? 0 : 1;
  MAPS.int_tent = { name: 'int_tent', w: W, h: H, tileset: 100, ground, overlay, objA: [], objB: R.objs.map(o => o.slice()), solid, reach, spawn: [R.door * T + 8, (H - 2) * T + 8], entry: [R.door * T + 8, (H - 1) * T + 8], filler: 0 };
  return 'int_tent';
}
function tentEnter(game, w, d) {
  const out = findOpen(w, d.x, d.y + 22), R = regionIndexAt(d.x);
  enterHouse(game, { key: tentMap(), role: 'tent', npc: d.npc, label: d.who, tentKey: d.key, tentRegion: R, place: d.label, x: out.x, y: out.y - 16 });
}
// walk up into the door, as in town
function zoneDoorTick(game, w, dt, inp) {
  const d = zoneDoorNear(w, w.player); if (!d || inp.my >= 0) { w.zoneHold = 0; return false; }
  w.zoneHold = (w.zoneHold || 0) + dt; if (w.zoneHold <= TENT.hold) return false; w.zoneHold = 0;
  if (d.tree) return treeInteract(game, w, d.o);
  tentEnter(game, w, d); return true;
}
// talking to whoever lives there (world.js townInteract)
function tentTalk(game, w, a) {
  if (a.role !== 'tent' || !w.door) return false;
  const pr = game.profile, S = tentState(pr, w.door.tentKey, w.door.tentRegion), area = tentArea(S.region), r = tentHash(w.door.tentKey + ':' + dayNo());
  const Z = TENT_ZONE[(REGIONS[S.region] || {}).zone] || {}, asks = Z.asks ? TENT_ASKS.concat(Z.asks, Z.asks) : TENT_ASKS;   // (a camp's own zone colours its words: its lines come up twice as often as the plain ones)
  if (S.state === 2) { game.openDialog(a.label, Z.quiet || 'Quiet at last. Come back tomorrow, they never stay away for long.', null); return true; }
  if (S.state === 0) { S.state = 1; game.openDialog(a.label, `${asks[r % asks.length](area)} Defeat ${TENT.need} of them around here and I will give you a summon coin. It is all I have.`, null); game.save(); return true; }
  if (S.have < TENT.need) { game.openDialog(a.label, `I can still hear them out there. ${S.have} of ${TENT.need} so far.`, null); return true; }
  S.state = 2; pr.coins = (pr.coins || 0) + TENT.pay; game.openDialog(a.label, 'It has gone quiet out there. Thank you. Here, a summon coin, as promised.', null);
  game.toast(`★ +${TENT.pay} summon coin`, '#ffd23f'); game.save(); return true;
}
function tentEvent(game, type) {
  const T = game.profile.tents, w = game.world; if (!T || type !== 'kill' || !w || !w.overworld || w.interior) return; const at = regionIndexAt(w.player.x);
  for (const k in T) { const S = T[k]; if (S.state === 1 && S.day === dayNo() && S.have < TENT.need && Math.abs(at - S.region) <= TENT.reach) { S.have++; if (S.have >= TENT.need) game.toast('The camp is safe. Go back for your coin', '#8fffd0'); } }
}
function tentTracker(game, y) {
  const T = game.profile && game.profile.tents; if (!T) return y; const L = Object.values(T).filter(S => S.state === 1 && S.day === dayNo()).sort((a, b) => (b.have >= TENT.need) - (a.have >= TENT.need)).slice(0, TENT.marks);
  for (const S of L) { const ready = S.have >= TENT.need; text('◆ Clear the Camp', VW - 8, y, '#8fffd0', 7.5, 'right'); text(ready ? 'Go back to the camp for your coin' : `${tentArea(S.region)} and nearby (${S.have}/${TENT.need})`, VW - 8, y + 10, '#fff4d8', 6.6, 'right'); y += 22; }
  return y;
}
// the name over the door, and a mark while someone inside has a job for you
function drawZoneDoors(w, now) {
  const p = w.player, pr = GAME.profile, near = zoneDoorNear(w, p);
  for (const d of zoneDoors(w)) {
    const dist = Math.hypot(p.x - d.x, p.y - d.y); if (dist > TENT.near) continue; const y = d.y - 44 + Math.sin(now / 300 + d.x) * 1.5, tw = textW(d.label, 8) + 12;
    ctx.save(); ctx.globalAlpha = Math.min(1, (TENT.near - dist) / 40); ctx.fillStyle = 'rgba(20,12,6,0.8)'; ctx.fillRect(d.x - tw / 2, y - 7, tw, 13); ctx.strokeStyle = '#c9a85a'; ctx.lineWidth = 0.8; ctx.strokeRect(d.x - tw / 2 + 0.5, y - 6.5, tw - 1, 12); text(d.label, d.x, y, '#ffe9a8', 8);
    if (d.camp) { const S = pr.tents && pr.tents[d.key], today = S && S.day === dayNo(); if (!today || S.state === 0 || (S.state === 1 && S.have >= TENT.need)) drawQuestMark(d.x, y - 16, now, !!today && S.state === 1); }
    if (d === near) text('▲ Enter', d.x, y + 14, `rgba(255,255,255,${0.6 + 0.4 * Math.sin(now / 200)})`, 7);
    ctx.restore();
  }
}

;
// ==== js/homelife.js ====
'use strict';
// HOME LIFE: what makes the house yours. THE BED: sleep to morning, healed, and leave Well Rested, stronger the more Comfort the house has. FURNITURE: the catalogue by
// the back wall sells interior pieces and Zenonia 2's grander objects (assets/home_art.png); Decorate mode lets you put them anywhere, and each adds Comfort (pr.home.decor,
// .stock). ROOMS: gold opens a Trophy Room (it lights up by itself as you play), a Workshop and a Cellar, through new doors in the back wall (pr.home.rooms). COMPANY: your
// animals nap by the hearth and your partner waits by the table when you come home, and Grandpa drops in every other day.
const HA = D.homeArt = window.HOME_ART;   // in D so the picture is preloaded
function drawHomeArt(key, x, y, s = 1, ground = false) { const r = HA.frames[key], im = img(HA.img); if (!r || !im || !im.complete) return; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, r[0], r[1], r[2], r[3], Math.round(x + r[4] * s), Math.round(y + (ground ? -r[3] / 2 * s : r[5] * s)), r[2] * s, r[3] * s); }
const artLoop = (code, n, ms, now) => `${code}:${Math.floor(now / ms) % n}`;
const artRow = (key, n = 1) => (x, y) => { const k = n > 1 ? `${key}:0` : key, r = HA.frames[k]; if (!r) return; const s = Math.min(1, 20 / r[2], 20 / r[3]), im = img(HA.img); if (!im || !im.complete) return; ctx.imageSmoothingEnabled = false; ctx.drawImage(im, r[0], r[1], r[2], r[3], x - r[2] * s / 2, y - r[3] * s / 2, r[2] * s, r[3] * s); };
// id, name, gold, Comfort; b: a frame of the interior bank; art: a frame here (n: animated frames); flat: lies on the floor; need: [unlock test, what it asks]
const needZone = (i, name) => [pr => !!(pr.cleared || {})[i], `Beat the ${name} Guardian`];
const HOME_DECOR = [
  { id: 'flowers', name: 'Potted Flowers', b: 10, gold: 120, comfort: 1 }, { id: 'chair', name: 'Chair', b: 59, gold: 150, comfort: 1 }, { id: 'bush', name: 'Round Bush', art: '034:6', gold: 200, comfort: 2 }, { id: 'plant', name: 'Tall Plant', b: 45, gold: 200, comfort: 2 }, { id: 'barrel', name: 'Barrel', art: '040:2', gold: 200, comfort: 1 },
  { id: 'painting', name: 'Painting', b: 28, gold: 250, comfort: 2 }, { id: 'rug', name: 'Straw Mat', art: '006:5', gold: 300, comfort: 2, flat: true }, { id: 'lamp', name: 'Crystal Lamp', art: '034:0', gold: 350, comfort: 3 }, { id: 'pillar', name: 'Stone Pillar', art: '034:1', gold: 500, comfort: 3 }, { id: 'hbanner', name: 'Heraldic Banner', art: '034:7', gold: 400, comfort: 3 },
  { id: 'wrug', name: 'Woven Rug', b: 54, gold: 400, comfort: 3, flat: true }, { id: 'bench', name: 'Stone Bench', art: '034:4', gold: 450, comfort: 3 }, { id: 'books', name: 'Bookcase', b: 46, gold: 450, comfort: 3 }, { id: 'table', name: 'Table', b: 53, gold: 500, comfort: 3 }, { id: 'anvil', name: 'Anvil', art: '040:3', gold: 700, comfort: 4 },
  { id: 'banner', name: 'Crystal Banner', art: '038', n: 10, ms: 130, gold: 800, comfort: 5 }, { id: 'locker', name: 'Iron Lockers', art: '083:0', gold: 800, comfort: 4 }, { id: 'cauldron', name: 'Potion Cauldron', art: '020', n: 4, ms: 180, gold: 900, comfort: 5 }, { id: 'stand', name: 'Armour Stand', b: 3, gold: 900, comfort: 5 }, { id: 'fan', name: 'Great Fan', art: '071', n: 4, ms: 110, gold: 1000, comfort: 4 },
  { id: 'gbed', name: 'Guest Bed', b: 51, gold: 1200, comfort: 6 }, { id: 'stall1', name: 'Potion Stall', art: '040:0', gold: 1200, comfort: 6 }, { id: 'stall2', name: 'Harvest Stall', art: '040:1', gold: 1200, comfort: 6 }, { id: 'orb', name: 'Blue Orb', art: '035:1', gold: 1500, comfort: 8 }, { id: 'tank', name: 'Glowing Tank', art: '084', n: 4, ms: 170, gold: 2500, comfort: 8 },
  { id: 'pool', name: 'Crystal Pool', art: '032:1', gold: 3000, comfort: 12, flat: true, s: 0.7 }, { id: 'seat', name: 'Royal Seat', art: '039:0', gold: 3000, comfort: 12 }, { id: 'statue', name: 'Stone Statue', art: '037:0', gold: 4000, comfort: 14, need: needZone(0, 'Verdant') }, { id: 'fountain', name: 'Crystal Fountain', art: '032:2', gold: 6000, comfort: 20, need: needZone(1, 'Twilight') }, { id: 'throne', name: 'Red Throne', art: '039:1', gold: 8000, comfort: 25, need: needZone(2, 'Ember') }, { id: 'demon', name: 'Gold Demon Head', art: '061', n: 2, ms: 500, gold: 12000, comfort: 35, need: needZone(3, 'Frost') },
];
const decorOf = id => HOME_DECOR.find(d => d.id === id);
const decorKey = (d, now) => d.n ? artLoop(d.art, d.n, d.ms, now) : d.art;
const decorDraw = (d, x, y, now) => { if (d.art) drawHomeArt(decorKey(d, now), x, y, d.s || 1); else drawObjSprite(100, d.b, x, y); };
const decorRow = d => d.art ? artRow(d.art, d.n) : objRow('100', d.b);
const HOME_ROOMS = { trophy: { name: 'Trophy Room', gold: 3000, comfort: 10, floor: 33, door: ['060:0', 0.42], desc: 'Lights up by itself as you beat bosses' }, workshop: { name: 'Workshop', gold: 5000, comfort: 10, floor: 24, door: ['031:5', 0.8], desc: 'A bench at home for the Workshop' }, cellar: { name: 'Cellar', gold: 8000, comfort: 10, floor: 44, door: ['109:10', 0.42], desc: 'Ages something good for you every day' } };
const HL = { maxDecor: 24, restMs: 600000, rest0: 0.05, restPer: 0.002, restMax: 0.2, sleep: 2200, cellar: ['cheese', 'smokedmeat', 'smokedfish'] };
const homeBits = pr => { const H = homeOf(pr); H.decor = H.decor || []; H.stock = H.stock || {}; H.rooms = H.rooms || {}; return H; };
const homeComfort = pr => { const H = homeBits(pr); return H.decor.reduce((n, p) => n + (decorOf(p.id) ? decorOf(p.id).comfort : 0), 0) + Object.keys(H.rooms).reduce((n, k) => n + HOME_ROOMS[k].comfort, 0); };
const restPower = pr => Math.min(HL.restMax, HL.rest0 + homeComfort(pr) * HL.restPer);
function restStats(pr, st) { const R = pr.rested; if (!R || R.ms <= 0) return; st.atk = Math.round(st.atk * (1 + R.pow) * 10) / 10; st.hp = Math.round(st.hp * (1 + R.pow)); }
function restTick(game, dt) { const pr = game.profile, R = pr && pr.rested; if (!R) return; R.ms -= dt; if (R.ms <= 0) { pr.rested = null; game.toast('Well Rested wore off', '#c9c1a8'); game.refreshPlayer(); } }
function drawRestChip(game) { const pr = game.profile, R = pr && pr.rested, w = game.world; if (!R || !w || game.menu) return; ctx.fillStyle = 'rgba(30,20,13,0.86)'; rrect(ctx, 6, 98, 104, 12, 3); ctx.fill(); text(`☾ Well Rested +${Math.round(R.pow * 100)}% · ${Math.ceil(R.ms / 60000)} min`, 58, 104, '#c8d8ff', 6.5); }
// the bed: sleep until morning
function sleepMenu() { return { type: 'sleep', t: 0 }; }
function updateSleep(game, m, dt) {
  m.t += dt; const pr = game.profile;
  if (!m.done && m.t > HL.sleep / 2) { m.done = true; if (dayPhase(pr) > DAY.start) pr.day = (pr.day || 0) + 1; pr.clock = DAY.start * DAY.len; m.pow = restPower(pr); pr.rested = { ms: HL.restMs, pow: m.pow }; game.refreshPlayer(); const p = game.world.player; p.hp = p.maxHp; p.mp = p.maxMp; p.status = {}; game.save(); }
  if (m.t >= HL.sleep) { game.closeMenu(); game.toast(`Good morning! Well Rested: +${Math.round(m.pow * 100)}% ATK and HP for 10 minutes`, '#c8d8ff'); }
}
function drawSleep(game, m, now) {
  const k = Math.min(1, Math.min(m.t, HL.sleep - m.t) / 500); ctx.fillStyle = `rgba(4,4,14,${k})`; ctx.fillRect(0, 0, VW, VH); if (k < 0.6) return; ctx.save(); ctx.globalAlpha = (k - 0.6) / 0.4;
  if (m.done) { goldTitle('GOOD MORNING', VW / 2, VH / 2 - 8, 16, now); petInk(`Comfort ${homeComfort(game.profile)} · Well Rested +${Math.round(m.pow * 100)}%`, VW / 2, VH / 2 + 14, '#c8d8ff', 9, 'center'); } else for (let i = 0; i < 3; i++) text('z', VW / 2 + i * 14 - 14, VH / 2 - i * 10 + Math.sin(now / 300 + i) * 3, '#c8d8ff', 10 + i * 4);
  ctx.restore();
}
// the rooms: small halls of their own. feats: what stands in each ({ kind: 'art', solid tile }), the showpieces of the Trophy Room ({ kind: 'trophy', i })
const TROPHY_ART = ['035:1', '037:0', '114:0', '061:0', '035:4', '039:1', '037:1', '114:3'];
function buildRoomMap(id, R) {
  const W = 16, H = 12, M = blankMap(W, H, 100, R.floor), cx = 8;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (y === 0 || x === 0 || x === W - 1 || (y === H - 1 && !(x === cx - 1 || x === cx))) setTile(M, x, y, 40, 1); else if (y <= 2) setTile(M, x, y, 18, 1); else setTile(M, x, y, R.floor); }
  for (let y = 8; y <= 11; y++) for (const x of [cx - 1, cx]) setTile(M, x, y, 21);
  M.entry = [cx * WG_T, 10 * WG_T + 10]; M.feats = [];
  const art = (key, tx, ty, n, ms) => { M.feats.push({ kind: 'art', key, n, ms, tx, ty }); setSolid(M, tx, ty, 1); };
  if (id === 'trophy') { [[2, 4], [5, 4], [10, 4], [13, 4], [2, 7], [5, 7], [10, 7], [13, 7]].forEach(([tx, ty], i) => { M.feats.push({ kind: 'trophy', i, tx, ty }); setSolid(M, tx, ty, 1); }); M.feats.push({ kind: 'memorial', tx: 7.5, ty: 3 }); setSolid(M, 7, 3, 1); setSolid(M, 8, 3, 1); [3.5, 11.5].forEach(tx => M.feats.push({ kind: 'art', key: '038', n: 10, ms: 130, tx, ty: 2.9, wall: true })); }
  if (id === 'workshop') { M.feats.push({ kind: 'bench', tx: 7.5, ty: 3 }); setSolid(M, 7, 3, 1); setSolid(M, 8, 3, 1); art('071', 2, 3, 4, 110); art('071', 13, 3, 4, 110); art('084', 2, 7, 4, 170); art('084', 13, 7, 4, 170); art('083:0', 4, 3); art('083:0', 11, 3); art('040:3', 5, 7); }
  if (id === 'cellar') { M.feats.push({ kind: 'barrels', tx: 7.5, ty: 3 }); setSolid(M, 7, 3, 1); setSolid(M, 8, 3, 1); art('020', 3, 5, 4, 180); art('020', 12, 5, 4, 180); art('040:2', 2, 3); art('040:2', 13, 3); art('040:2', 2, 8); art('101:0', 5, 3); art('101:1', 10, 3); art('034:0', 13, 8); }
  floodReach(M, cx, 9); return M;
}
for (const k in HOME_ROOMS) WG_MAPS['home_room_' + k] = buildRoomMap(k, HOME_ROOMS[k]);
function enterRoom(game, id) {
  const home = game.world, p = home.player, key = 'home_room_' + id, M = MAPS[key], w = mapWorld(key); w.interior = true; w.peaceful = true; w.home = true; w.hall = true; w.doorRoom = id; w.name = HOME_ROOMS[id].name;
  const party = home.actors.filter(a => a === p || (a.ally && a.owner === p)); home.actors = home.actors.filter(a => !party.includes(a));
  const [ex, ey] = M.entry; for (const a of party) { a.x = ex + (a === p ? 0 : rand(-14, 14)); a.y = ey - (a === p ? 2 : 10); a.vx = a.vy = 0; a.dir = 0; a.state = 'free'; setAnim(a, 'idle', true); w.actors.push(a); }
  w.player = p; w.entry = { x: ex, y: ey }; placeHomeFeatures(w, M); game.hallFrom = home; game.world = w; game.toast(HOME_ROOMS[id].name, '#ffe9a8');
}
const featNear = o => { const p = GAME.world && GAME.world.player; return p && Math.hypot(p.x - o.x, p.y - o.y) < 26; };
// drawn here: anything of this file's; false leaves the feature to home.js
// The way down to the Relic Hall: an opening in the floor by the back wall, with stone steps going down and away, each one
// darker than the last until they sink into shadow; a wooden rim round it and a little railing post at each front corner.
function drawHallStairs(x, y) {
  const L = x - 16, T = y - 12, W = 32, H = 32, n = 6, sh = (H - 6) / n;
  ctx.fillStyle = '#4a2e1a'; ctx.fillRect(L - 2, T - 2, W + 4, H + 4);                       // the rim
  ctx.fillStyle = '#7a5232'; ctx.fillRect(L - 2, T - 2, W + 4, 2); ctx.fillRect(L - 2, T + H, W + 4, 2);
  ctx.fillStyle = '#0c0806'; ctx.fillRect(L, T, W, H);                                         // the dark well
  for (let i = 0; i < n; i++) {                                                                 // steps: the nearest at the front, lit; deeper ones further back, darker
    const k = i / (n - 1), sy = T + H - 3 - (i + 1) * sh, lit = 1 - k * 0.85;
    const c = (r, g, b) => `rgb(${Math.round(r * lit)},${Math.round(g * lit)},${Math.round(b * lit)})`;
    ctx.fillStyle = c(196, 170, 140); ctx.fillRect(L + 3 + i * 0.6, sy, W - 6 - i * 1.2, sh - 1.4);          // the tread
    ctx.fillStyle = c(232, 212, 184); ctx.fillRect(L + 3 + i * 0.6, sy + sh - 1.4, W - 6 - i * 1.2, 1);       // its front edge catches the light
  }
  const g = ctx.createLinearGradient(0, T, 0, T + H); g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.55, 'rgba(0,0,0,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(L, T, W, H);                                                  // shadow deepening toward the back
  ctx.fillStyle = '#2a1a10'; ctx.fillRect(L, T, 3, H); ctx.fillRect(L + W - 3, T, 3, H);       // the side walls of the well
  ctx.fillStyle = '#7a5232'; ctx.fillRect(L - 2, T + H - 9, 3, 11); ctx.fillRect(L + W - 1, T + H - 9, 3, 11);   // railing posts at the front corners
  ctx.fillStyle = '#b07c4a'; ctx.fillRect(L - 2, T + H - 9, 3, 1); ctx.fillRect(L + W - 1, T + H - 9, 3, 1);
}
function drawHomeRoomFeat(o, pr, now) {
  const x = o.x, y = o.y, hint = s => { if (featNear(o)) text(s, x, y - 44, '#ffffff', 7); };
  if (o.kind === 'chest') { drawObjSprite(3, 0, x, y + 3); hint('Enter: Storage'); return true; }
  if (o.kind === 'hall') { drawHallStairs(x, y); if (Math.hypot(GAME.world.player.x - x, GAME.world.player.y - (y + 12)) < 24) text('Enter: Down to the Relic Hall', x, y - 18, '#ffffff', 7); return true; }
  if (o.kind === 'bed') { if (featNear(o)) text('Enter: Sleep', x, y + 15, '#ffffff', 7); return true; }
  if (o.kind === 'catalog') { drawObjSprite(100, 38, x, y + 2); hint('Enter: Home Catalogue'); return true; }
  if (o.kind === 'roomdoor') { const R = HOME_ROOMS[o.room]; drawHomeArt(R.door[0], x, y + 4, R.door[1]); if (Math.hypot(GAME.world.player.x - x, GAME.world.player.y - (y + 12)) < 24) text(`Enter: ${R.name}`, x, y - 30, '#ffffff', 7); return true; }
  if (o.kind === 'art') { drawHomeArt(o.seq ? `${o.key}:${o.seq[Math.floor((now + o.tx * 90) / o.ms) % o.seq.length]}` : o.n ? artLoop(o.key, o.n, o.ms, now + o.tx * 90) : o.key, x, y + 2); return true; }   // (seq: play just these frames, in this order)
  if (o.kind === 'trophy') {
    const T = trophyList(pr)[o.i], k = TROPHY_ART[o.i]; ctx.fillStyle = '#48301e'; ctx.fillRect(x - 11, y - 2, 22, 5); ctx.fillStyle = '#d8a850'; ctx.fillRect(x - 11, y - 3, 22, 1.5); ctx.save(); if (!T.got) ctx.filter = 'brightness(0.18) saturate(0)'; drawHomeArt(k === '061:0' && T.got ? artLoop('061', 2, 500, now) : k, x, y - 2, 0.8); ctx.restore();
    if (T.got) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y - 18, 1, x, y - 18, 26); g.addColorStop(0, 'rgba(255,220,140,0.28)'); g.addColorStop(1, 'rgba(255,200,80,0)'); ctx.fillStyle = g; ctx.fillRect(x - 26, y - 44, 52, 52); ctx.restore(); }
    if (featNear(o)) text(T.got ? T.name : '???', x, y - 44, T.got ? '#ffe9a8' : '#9aa4b8', 7); return true;
  }
  if (o.kind === 'memorial') {
    const P = pr.partner; drawObjSprite(100, 53, x, y + 4); if (P && P.dead) { partnerPortrait(P, x, y - 8, 22, 26, true, now); if (featNear(o)) text(`In memory of ${P.name}`, x, y - 42, '#ff9a8a', 7); } else if (featNear(o)) text('Enter: Trophy Record', x, y - 42, '#ffffff', 7); return true;
  }
  if (o.kind === 'bench') { drawObjSprite(100, 53, x, y + 4); drawHomeArt('040:3', x - 8, y - 8, 0.7); hint('Enter: Workshop'); return true; }
  if (o.kind === 'barrels') { drawHomeArt('040:2', x - 12, y + 2); drawHomeArt('040:2', x + 12, y + 2); drawHomeArt('040:1', x, y + 4, 0.8); const ready = (homeBits(pr).cellarDay || 0) !== dayNo(); if (ready) drawQuestMark(x, y - 34, now); hint(ready ? 'Enter: Take what has aged' : 'Nothing ready today'); return true; }
  return false;
}
function trophyList(pr) {
  const c = pr.cleared || {}, stat = k => (pr.stats && pr.stats[k]) || 0, top = (pr.cards || []).reduce((b, q) => !b || (q.tier || 0) > (b.tier || 0) ? q : b, null), P = pr.partner, fish = pr.town ? Object.keys(pr.town.fish).length : 0, titles = Object.keys(pr.titles || {}).length, ic = i => ITEM2_BASE + i;
  return [...ZONES.map((Z, i) => ({ name: `${Z.name} Guardian`, sub: c[i] ? 'Defeated' : 'Still standing', got: !!c[i], icon: ic(1056) })),
    { name: 'Black Hole Boss', sub: `${stat('holeBosses')} defeated`, got: stat('holeBosses') > 0, icon: ic(1051) }, { name: 'Mini Bosses', sub: `${stat('miniBosses')} defeated`, got: stat('miniBosses') >= 10, icon: ic(1062) }, { name: 'Dojo Wins', sub: `${stat('dojoWins')} matches won`, got: stat('dojoWins') > 0, icon: ic(1083) }, { name: 'Titles Earned', sub: `${titles} of ${TITLE_LIST.length}`, got: titles >= 5, icon: ic(1058) },
    { name: 'Fish Book', sub: `${fish} of ${FISH.flat().length} pages`, got: fish > 0, icon: ic(1029) }, { name: 'Best Card', sub: top ? `Rank ${RANKS[top.tier]}` : 'None yet', got: !!top, icon: ic(1041) }, { name: 'Monsters Defeated', sub: `${stat('kills')}`, got: stat('kills') > 0, icon: ic(1035) },
    ...(P && P.dead ? [{ name: `In memory of ${P.name}`, sub: `Lv ${P.lv} · ${P.kills} kills · fell at ${P.fellAt}`, got: true, icon: ic(1050) }] : [])];
}
function trophyMenu() { return { type: 'trophies', cur: 0, scroll: 0 }; }
function updateTrophies(game, m) { const nav = panelNav(m, trophyList(game.profile).length, 0); if (nav.back) game.closeMenu(); }
function drawTrophies(game, m, now) { panelMenu(m, { title: 'TROPHY ROOM', rows: trophyList(game.profile).map(T => ({ icon: T.icon, name: T.name, sub: T.sub, right: T.got ? '✔' : '', rightCol: '#ffd23f', dim: !T.got })), keys: '↑↓ read · Esc close' }, now); }
function cellarTake(game) { const pr = game.profile, H = homeBits(pr); if (H.cellarDay === dayNo()) { game.toast('Nothing has finished aging today', '#c9c1a8'); return; } H.cellarDay = dayNo(); const id = pick(HL.cellar); addItem(pr, id, 1); game.toast(`The Cellar gave you ${ITEMS[id].name}`, '#ffd27a'); game.save(); }
function homeFeatAct(game, f) {
  if (f.kind === 'bed') game.openMenu(sleepMenu()); else if (f.kind === 'catalog') game.openMenu(decorMenu()); else if (f.kind === 'roomdoor') enterRoom(game, f.room); else if (f.kind === 'trophy' || f.kind === 'memorial') game.openMenu(trophyMenu()); else if (f.kind === 'bench') game.openMenu(craftMenu()); else if (f.kind === 'barrels') cellarTake(game); else if (f.kind === 'art') return true; else return false;
  return true;
}
const homeFeatShown = (pr, f) => f.kind !== 'roomdoor' || !!homeBits(pr).rooms[f.room];
function homeRefit(game) { const w = game.world; w.objects = w.objects.filter(o => !(w.homeFeats || []).includes(o) && !o.decor); placeHomeFeatures(w, w.map); placeDecor(w); }
// ---------------------------------------------------------------- the catalogue
const DECOR_TABS = ['BUY', 'PLACE', 'ROOMS'];
function decorMenu() { return { type: 'decor', tab: 0, cur: 0, scroll: 0 }; }
function decorRows(pr, m) {
  const H = homeBits(pr);
  if (m.tab === 0) return HOME_DECOR.map(d => { const locked = d.need && !d.need[0](pr); return { d, locked, draw: decorRow(d), name: d.name, sub: locked ? d.need[1] : `Comfort +${d.comfort}${H.stock[d.id] ? ` · ${H.stock[d.id]} unplaced` : ''}`, right: locked ? 'LOCKED' : fmtG(d.gold), rightCol: locked ? '#9a917c' : (pr.gold || 0) >= d.gold ? '#ffd23f' : '#ff8a8a', dim: locked }; });
  if (m.tab === 1) return [{ move: true, icon: homeIcon(22), name: 'Move or take back furniture', sub: `${H.decor.length} of ${HL.maxDecor} pieces placed`, col: '#ffe9a8' }, ...HOME_DECOR.filter(d => H.stock[d.id]).map(d => ({ d, draw: decorRow(d), name: d.name, sub: 'Enter: put it somewhere', right: `×${H.stock[d.id]}`, rightCol: '#8fffb0' }))];
  return Object.entries(HOME_ROOMS).map(([id, R]) => ({ room: id, draw: artRow(R.door[0]), name: R.name, sub: `${R.desc} · Comfort +${R.comfort}`, right: H.rooms[id] ? 'BUILT' : fmtG(R.gold), rightCol: H.rooms[id] ? '#ffd23f' : (pr.gold || 0) >= R.gold ? '#8fffb0' : '#ff8a8a' }));
}
function updateDecor(game, m) {
  const pr = game.profile, H = homeBits(pr), rows = decorRows(pr, m), nav = panelNav(m, rows.length, DECOR_TABS.length), r = rows[m.cur]; if (nav.back) { game.closeMenu(); return; } if (!nav.ok || !r) return;
  if (m.tab === 0) { if (r.locked) { game.toast(r.d.need[1], '#c9c1a8'); return; } if ((pr.gold || 0) < r.d.gold) { game.toast('Not enough gold', '#ff8a8a'); return; } pr.gold -= r.d.gold; H.stock[r.d.id] = (H.stock[r.d.id] || 0) + 1; game.toast(`Bought ${r.d.name}: open PLACE to set it down`, '#ffd27a'); game.save(); return; }
  if (m.tab === 1) { if (!r.move && H.decor.length >= HL.maxDecor) { game.toast('The house is full: take something back first', '#ff8a8a'); return; } const p = game.world.player; game.menu = { type: 'decorplace', id: r.move ? null : r.d.id, tx: Math.floor(p.x / T), ty: Math.floor(p.y / T) - 1, back: m }; return; }
  if (H.rooms[r.room]) { game.toast('Already built', '#c9c1a8'); return; } const R = HOME_ROOMS[r.room]; if ((pr.gold || 0) < R.gold) { game.toast('Not enough gold', '#ff8a8a'); return; }
  pr.gold -= R.gold; H.rooms[r.room] = true; game.toast(`${R.name} built! A new door stands in the back wall`, '#ffd27a'); game.save(); homeRefit(game);
}
function drawDecor(game, m, now) { const pr = game.profile; panelMenu(m, { title: 'HOME CATALOGUE', tabs: DECOR_TABS, rows: decorRows(pr, m), gold: pr.gold || 0, empty: 'Nothing here yet: try the BUY tab', info: `Comfort ${homeComfort(pr)} · sleep here for Well Rested +${Math.round(restPower(pr) * 100)}%`, keys: '←→ tab · ↑↓ choose · Enter · Esc close' }, now); }
// ---------------------------------------------------------------- decorating: a ghost of the piece, moved tile by tile
function decorOk(w, id, tx, ty) {
  const M = w.map, H = homeBits(GAME.profile), d = decorOf(id); if (!M.entry || !M.reach) return false;   // (only a home has a door to keep open: anywhere else nothing fits)
  if (tx < 1 || ty < 3 || tx >= M.w - 1 || ty >= M.h - 1 || !M.reach[ty * M.w + tx] || (ty >= 11 && Math.abs(tx - 9.5) < 2.6)) return false;
  if (H.decor.some(p => p.tx === tx && p.ty === ty)) return false; if ((w.homeFeats || []).some(o => Math.abs(o.x - (tx * T + 8)) < 16 && Math.abs(o.y - (ty * T + 12)) < 18)) return false;
  if (d.flat) return true; const block = new Set(H.decor.filter(p => !decorOf(p.id).flat).map(p => p.tx + ',' + p.ty)); block.add(tx + ',' + ty);   // it may not wall anything off
  const [ex, ey] = M.entry, st = [[Math.floor(ex / T), Math.floor(ey / T)]], seen = new Set([st[0].join()]);
  while (st.length) { const [x, y] = st.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy, k = a + ',' + b; if (a < 0 || b < 0 || a >= M.w || b >= M.h || seen.has(k) || block.has(k) || !M.reach[b * M.w + a]) continue; seen.add(k); st.push([a, b]); } }
  let open = 0; for (let i = 0; i < M.reach.length; i++) if (M.reach[i] && !block.has(`${i % M.w},${Math.floor(i / M.w)}`)) open++; return seen.size >= open;
}
function placeDecor(w) {
  const H = homeBits(GAME.profile); w.objects = w.objects.filter(o => !o.decor);
  for (const p of H.decor) { const d = decorOf(p.id); if (!d) continue; const x = p.tx * T + 8, y = p.ty * T + 14; w.objects.push({ decor: true, d, x, y, bottom: y, ground: !!d.flat, box: d.flat ? null : { x: x - 7, y: y - 6, w: 14, h: 6 }, draw: (o, now) => decorDraw(o.d, o.x, o.y, now) }); }
  w.objects.push({ decor: true, x: 0, y: 0, bottom: 1e6, box: null, draw: (o, now) => drawDecorGhost(w, now) });
}
function drawDecorGhost(w, now) { const m = GAME.menu; if (!m || m.type !== 'decorplace') return; const x = m.tx * T + 8, y = m.ty * T + 14, ok = m.id == null ? homeBits(GAME.profile).decor.some(p => p.tx === m.tx && p.ty === m.ty) : decorOk(w, m.id, m.tx, m.ty); ctx.save(); if (m.id != null) { ctx.globalAlpha = 0.7; decorDraw(decorOf(m.id), x, y, now); } ctx.globalAlpha = 0.9; ctx.strokeStyle = ok ? '#8fffb0' : '#ff7a6a'; ctx.lineWidth = 1.5; ctx.strokeRect(x - 8, y - 14, 16, 16); ctx.restore(); }
function updateDecorPlace(game, m) {
  const k = navInput(), w = game.world, pr = game.profile, H = homeBits(pr); if (k.l) m.tx--; if (k.r) m.tx++; if (k.u) m.ty--; if (k.d) m.ty++; m.tx = clamp(m.tx, 1, w.map.w - 2); m.ty = clamp(m.ty, 3, w.map.h - 2);
  if (k.back) { game.menu = m.back; return; }
  const at = H.decor.findIndex(p => p.tx === m.tx && p.ty === m.ty), lift = () => { const [p] = H.decor.splice(at, 1); H.stock[p.id] = (H.stock[p.id] || 0) + 1; placeDecor(w); game.save(); return p; };
  if (hit('KeyX') && at >= 0) { const p = lift(); game.toast(`${decorOf(p.id).name} taken back`, '#c9c1a8'); return; }
  if (!k.ok) return; if (m.id == null) { if (at >= 0) m.id = lift().id; return; }
  if (!decorOk(w, m.id, m.tx, m.ty)) { game.toast('It will not fit there', '#ff8a8a'); return; } H.decor.push({ id: m.id, tx: m.tx, ty: m.ty }); H.stock[m.id]--; const name = decorOf(m.id).name; if (H.stock[m.id] <= 0) { delete H.stock[m.id]; game.menu = m.back; } placeDecor(w); game.save(); game.toast(`${name} placed · Comfort ${homeComfort(pr)}`, '#8fffb0');
}
function drawDecorPlace(game, m, now) { const N = m.id == null ? 'Pick up a piece' : `Placing: ${decorOf(m.id).name}`; ctx.fillStyle = 'rgba(28,18,12,0.9)'; rrect(ctx, VW / 2 - 130, VH - 62, 260, 30, 5); ctx.fill(); ctx.strokeStyle = goldFrameGrad(VH - 62, 30); ctx.lineWidth = 1; rrect(ctx, VW / 2 - 129.5, VH - 61.5, 259, 29, 5); ctx.stroke(); petInk(N, VW / 2, VH - 53, '#ffe9a8', 9, 'center'); petInk('Arrows: move · Enter: place or pick up · X: take back · Esc: done', VW / 2, VH - 41, '#c8d0e0', 7.5, 'center', false); }
// ---------------------------------------------------------------- company
// what Grandpa talks about at the table, a new subject each time you speak to him: the rent, the farm, the homes nobody wants, your Layer
const GRANDPA_TALK = [
  pr => { const R = pr.rent || {}, left = R.due != null ? R.due - (pr.day || 0) : null; return R.owned ? 'No more rent! That deed on the shelf is the best thing this house has seen in years.' : R.owed ? `The landlord wants his ${fmtG(RENT.gold)} and his men are out looking for you. Pay him at the bridge before they find you.` : left != null ? `Rent falls due in ${Math.max(0, left)} day${left === 1 ? '' : 's'}: ${fmtG(RENT.gold)}. That landlord has never once been late, and neither should you.` : `The landlord will want ${fmtG(RENT.gold)} a month for this place. Start saving now, while you still can.`; },
  pr => { const F = farmer(pr), up = (pr.farm || []).filter(P => P && P.crop).length; return up ? `${up} plot${up === 1 ? '' : 's'} in the ground. Keep them watered: a dry plot grows at a quarter of the pace. Farm Level ${F.lv} already, is it?` : 'That field will not plant itself. Till it, sow it, water it. The Farm Board will tell you what folk are after.'; },
  pr => { const O = OUTPOSTS.find(T => !ownsTownHome(pr, T.i)); return O ? `There is a house going begging in ${O.name}. Nobody wants it, so it is only ${fmtG(O.price)}. A bed out on the road is worth more than you think.` : 'A house in every town. Your grandmother would have called that showing off. She would also have been proud.'; },
  () => 'Your Layer is the strongest thing you own, and you use it like it might break. Press V when it is ready. The more you use it, the more it teaches you.',
];
function homeCompany(game, w, party) {
  const pr = game.profile, p = w.player; for (const a of party) { if (a === p || !a.pet) continue; if (a.heroPartner) { a.x = 12 * T; a.y = 10 * T + 8; } else { a.x = 3 * T + rand(14, 40); a.y = 8 * T + rand(10, 26); } a.dir = 2; }
  if (pr.grandpa && dayNo() % 2 === 0 && D.npcs[GRANDPA.npc]) { const a = baseActor('npc', 2, 7 * T + 8, 10 * T + 8); Object.assign(a, { npc: GRANDPA.npc, label: 'Grandpa', role: 'grandpa', h: 26, home: { x: a.x, y: a.y }, ai: { t: 0, still: true } }); w.actors.push(a); }
}
function grandpaVisit(game) {
  const pr = game.profile, H = homeBits(pr), line = GRANDPA_TALK[(H.chat = (H.chat || 0) + 1) % GRANDPA_TALK.length](pr); game.openDialog('Grandpa', line, null);
  if (H.gift !== dayNo()) { H.gift = dayNo(); const g = 150 + (pr.lv || 1) * 25; pr.gold = (pr.gold || 0) + g; game.toast(`Grandpa slipped you ${g} G`, '#ffd27a'); } game.save();
}
function partnerChat(game, a) {
  const P = partnerOf(game.profile), f = a.hp / a.maxHp, L = f < 0.5 ? 'I can keep going. Just give me a minute.' : P.kills < 10 ? 'Stay close out there. I mean to see this through with you.' : P.kills < 100 ? `${P.kills} down. We are getting good at this.` : `${P.kills} so far. I am glad it was you I went with.`;
  game.openDialog(P.name, L, null);
}

;
// ==== js/gamelog.js ====
'use strict';
// THE LOG: what just happened. Every message the game shows lands here, along with cards, coins and level-ups: a short feed at the
// bottom right, above the item belt, fades after a few seconds, and X opens the full history, sorted into loot, farm and fights. Kept with the save
// (pr.glog, newest first). The same message within a few seconds counts up instead of repeating.
const GLOG = { max: 80, show: 6, life: 8000, fade: 900, merge: 4000, right: VW - 6, bottom: VH - 76, rowH: 11, tabs: ['ALL', 'LOOT', 'FARM', 'FIGHTS', 'HOST CODE'], pill: { x: 6, y: VH - 142, w: 74, h: 14 }, col: '#c8d8a0',
  kinds: [/\b(found|gear!|relic|card|coin|sold|bought|made|forged|salvaged|equipped|treasure|hoard|potion)\b/i, /\b(harvest\w*|planted|fertilizer|ripe|crop\w*|egg|milk|wool|truffle|fed|collected|butcher|farm|tilled|gathered|mined|caught)\b/i, /\b(level|black hole|boss|defeated|falls?|horde|guardian|starving|alpha|rift|mini boss|elite|died)\b/i] };
const logOf = pr => pr.glog || (pr.glog = []);
function logAdd(game, str, col = '#e8e2cf', icon = null) {
  const pr = game.profile; if (!pr || game.scene === 'arena') return null;
  const L = logOf(pr), top = L[0], now = Date.now();
  if (top && top.s === str && now - top.t < GLOG.merge) { top.n++; top.t = now; return top; }
  const e = { s: str, c: col, i: icon, n: 1, t: now, d: pr.day || 1 }; L.unshift(e); if (L.length > GLOG.max) L.length = GLOG.max; return e;
}
const logIcon = (game, icon) => { const e = logOf(game.profile)[0]; if (e) e.i = icon; };
function drawLogFeed(game, now) {
  const pr = game.profile, w = game.world; if (!pr || !w || game.menu || !pr.glog) return;
  const t = Date.now(), up = new Set((game.toasts || []).map(q => q.str)), L = pr.glog.slice(0, GLOG.show).filter(e => t - e.t < GLOG.life && !up.has(e.s));   // (a message still showing up top waits: never the same words twice on screen)
  L.forEach((e, i) => {
    // (on a phone the corner is under ATTACK, LAYER and the spells: the feed moves in, to the left of the buttons, 2026-11-20)
    const ph = typeof TOUCH !== 'undefined' && TOUCH.on, gR = ph ? 430 : GLOG.right, gB = ph ? 250 : GLOG.bottom;
    const y = gB - i * GLOG.rowH, left = GLOG.life - (t - e.t), label = e.s.length > 54 ? `${e.s.slice(0, 52)}…` : e.s, str = e.n > 1 ? `${label}  ×${e.n}` : label, tw = textW(str, 7) + (e.i != null ? 14 : 6), x = gR - tw;
    ctx.save(); ctx.globalAlpha = Math.min(1, left / GLOG.fade);
    ctx.fillStyle = 'rgba(46,28,18,0.6)'; rrect(ctx, x, y - 5, tw, 10, 5); ctx.fill();   // (warm cocoa, like the message pills)
    if (e.i != null) iconCentered('items', e.i, x + 6, y, 8);
    text(str, x + (e.i != null ? 12 : 3), y + 0.3, e.c, 7, 'left'); ctx.restore();
  });
}
function drawLogPill(game, now) {
  const P = GLOG.pill, pr = game.profile, w = game.world; if (!pr || !w || game.menu || w.rift || w.cave) return;
  hudPill(P, GLOG.col, 'X: Log', '#eef4d8');   // (hud.js)
}
function logMenu() { return { type: 'glog', tab: 0, cur: 0, scroll: 0 }; }
function logRows(game, m) {
  if (m.tab === 4) return netLogRows(game, m);   // (the online co-op room: net.js)
  const list = logOf(game.profile).filter(e => !m.tab || GLOG.kinds[m.tab - 1].test(e.s));
  return list.map(e => ({ icon: e.i, name: e.s.length > 74 ? `${e.s.slice(0, 72)}…` : e.s, col: e.c, sub: `Day ${e.d}`, right: e.n > 1 ? `×${e.n}` : '', rightCol: '#ffe9a8' }));
}
function updateLog(game, m) { const nav = panelNav(m, logRows(game, m).length, GLOG.tabs.length); if (nav.back || hit('KeyX')) game.closeMenu(); }
function drawLog(game, m, now) { panelMenu(m, { title: 'LOG', tabs: GLOG.tabs, rows: logRows(game, m), empty: 'Nothing here yet.', keys: '←→ tab · ↑↓ scroll · X or Esc close' }, now); }
// the buffs on you right now: what, how strong, seconds left, and a bar running down, under the status panel
const BUFF_CHIP = { x: 6, y: 78, w: 104, h: 11, gap: 2, warn: 3000 };
function drawBuffChips(game) {
  const w = game.world, p = w && w.player; if (!p || !p.sup || !p.sup.length || game.menu) return;
  const B = BUFF_CHIP, L = p.sup.slice().sort((a, b) => a.t - b.t), P = partnerOf(game.profile), top = game.profile.rested ? 112 : P && !P.dead ? 98 : B.y;   // (below the partner card and Well Rested)
  L.forEach((b, i) => {
    const y = top + i * (B.h + B.gap), k = Math.max(0, b.t / b.max), low = b.t < B.warn, a = low ? 0.6 + 0.4 * Math.sin(performance.now() / 90) : 1;
    ctx.save(); ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(20,13,8,0.8)'; rrect(ctx, B.x, y, B.w, B.h, 3); ctx.fill();
    ctx.fillStyle = hexA(b.col, 0.5); rrect(ctx, B.x, y, Math.max(3, B.w * k), B.h, 3); ctx.fill();
    ctx.strokeStyle = b.col; ctx.lineWidth = 0.8; rrect(ctx, B.x + 0.4, y + 0.4, B.w - 0.8, B.h - 0.8, 3); ctx.stroke();
    text(`${b.label} ${b.stat}`, B.x + 4, y + B.h / 2 + 0.3, '#ffffff', 6.5, 'left'); text(`${Math.ceil(b.t / 1000)}s`, B.x + B.w - 4, y + B.h / 2 + 0.3, low ? '#ffd27a' : '#ffffff', 6.5, 'right');
    ctx.restore();
  });
}

;
// ==== js/skillforms.js ====
'use strict';
// SKILL FORMS: every card fires its skill its own way. A skill type (bolt, nova, rain…) has several FORMS, each with its own pattern and its
// own words, and a MOD that trades power, reach, cost and cooldown. Each card is dealt a form and mod no other card of its type has, on
// top of its twist and its accent (defs.js). Support, Chef, Ki and OmegaKingX cards work their own way and take none.
const SKILL_MODS = [
  { pow: 1.3, cd: 1.25, text: 'Heavy: 30% more power, 25% longer cooldown.' }, { pow: 0.85, cd: 0.7, text: 'Quick: 30% shorter cooldown, 15% less power.' },
  { pow: 0.9, mp: 0.6, text: 'Thrifty: 40% less MP, 10% less power.' }, { pow: 1.3, mp: 1.5, text: 'Greedy: 30% more power, 50% more MP.' },
  { pow: 0.9, rad: 1.35, text: 'Broad: 35% wider, 10% less power.' }, { pow: 1.2, rad: 0.8, text: 'Sharp: 20% more power, 20% narrower.' },
  { cd: 0.9, mp: 0.9, text: 'Steady: 10% cheaper and quicker to ready.' }, { pow: 1.15, cd: 1.1, text: 'Wild: 15% more power, 10% longer cooldown.' },
];
// C: everything a form needs: world, the caster, the spell, the target spot, the angle to it, and the helpers below (castForm)
const SKILL_FORMS = {
  bolt: {
    lance: { text: 'Drives one fast lance through everything in line, 30% stronger.', cast: C => C.shot(C.ang, 1.3, { spd: 340, r: 10 }) },
    fan: { text: 'Sprays five shots in a wide fan.', cast: C => { for (let k = -2; k <= 2; k++) C.shot(C.ang + k * 0.3, 0.5); } },
    twin: { text: 'Fires two shots side by side.', cast: C => { C.shot(C.ang - 0.13, 0.65); C.shot(C.ang + 0.13, 0.65); } },
    ring: { text: 'Bursts eight shots out in every direction.', cast: C => { for (let k = 0; k < 8; k++) C.shot(k / 8 * Math.PI * 2, 0.4, { life: 650 }); } },
    seeker: { text: 'Looses three slow seekers that curve into your foes.', cast: C => { for (let k = 0; k < 3; k++) C.shot(C.ang + (k - 1) * 0.7, 0.45, { spd: 150, life: 1700, homing: true, delay: k * 90, pierce: false }); } },
    boomerang: { text: 'Throws a shot that flies out and comes back, hitting on both passes.', cast: C => C.shot(C.ang, 0.7, { spd: 260, life: 1100, back: 560 }) },
    bomb: { text: 'Lobs a slow shot that bursts where it lands.', cast: C => C.shot(C.ang, 0.65, { spd: 165, life: 620, pierce: false, boom: C.sp.radius + 8 }) },
    volley: { text: 'Fires four quick shots, one after another.', cast: C => { for (let k = 0; k < 4; k++) C.shot(C.ang, 0.4, { delay: k * 95, spd: 280 }); } },
  },
  nova: {
    pulse: { text: 'Pulses twice around you.', cast: C => { C.hitAt(C.a.x, C.a.y, C.R + 12, 0, 0.65, 190); C.hitAt(C.a.x, C.a.y, C.R + 12, 420, 0.65, 0); } },
    wide: { text: 'A huge ring that hits softer.', cast: C => C.hitAt(C.a.x, C.a.y, C.R * 1.6, 0, 0.7, 150) },
    tight: { text: 'A tight blast right beside you, 40% stronger.', cast: C => C.hitAt(C.a.x, C.a.y, C.R * 0.8, 0, 1.4, 240) },
    pull: { text: 'Drags nearby foes in, then blasts them.', cast: C => { C.drag(C.a.x, C.a.y, C.R * 2); C.hitAt(C.a.x, C.a.y, C.R + 6, 260, 1, 190); } },
    ripple: { text: 'Three rings ripple outward from you.', cast: C => { for (let k = 1; k <= 3; k++) C.hitAt(C.a.x, C.a.y, C.R * (0.45 + k * 0.4), (k - 1) * 200, 0.45, 0); } },
    cross: { text: 'Blasts out along four arms.', cast: C => { for (const [dx, dy] of DV) for (let k = 1; k <= 3; k++) C.hitAt(C.a.x + dx * k * 26, C.a.y + dy * k * 20, 22, k * 70, 0.5, 120); } },
    slam: { text: 'Hurls everyone around you far away.', cast: C => C.hitAt(C.a.x, C.a.y, C.R + 12, 0, 0.9, 300, { push: 220 }) },
    gather: { text: 'Gathers for a moment, then bursts at nearly double strength.', cast: C => C.hitAt(C.a.x, C.a.y, C.R + 14, 700, 1.8, 240) },
  },
  pillar: {
    single: { text: 'Drops one heavy column on your target.', cast: C => C.hitAt(C.tp.x, C.tp.y, C.R, 80, 1.2, 260) },
    triple: { text: 'Three columns in a row through your target.', cast: C => { for (let k = -1; k <= 1; k++) C.hitAt(C.tp.x + Math.cos(C.ang) * k * 36, C.tp.y + Math.sin(C.ang) * k * 26, C.R * 0.7, 60 + (k + 1) * 110, 0.45, 200); } },
    cage: { text: 'Four columns close in around your target.', cast: C => { for (const [dx, dy] of DV) C.hitAt(C.tp.x + dx * 32, C.tp.y + dy * 24, C.R * 0.65, 100, 0.32, 120); C.drag(C.tp.x, C.tp.y, 60); } },
    walk: { text: 'Columns walk from you to your target.', cast: C => { for (let k = 1; k <= 4; k++) C.hitAt(C.a.x + (C.tp.x - C.a.x) * k / 4, C.a.y + (C.tp.y - C.a.y) * k / 4, C.R * 0.65, k * 120, 0.4, 150); } },
    late: { text: 'A long warning, then a column at nearly double power.', cast: C => { C.mark(C.tp.x, C.tp.y, C.R, 700); C.hitAt(C.tp.x, C.tp.y, C.R + 4, 700, 1.9, 300); } },
    pair: { text: 'Strikes your target and the ground behind it.', cast: C => { C.hitAt(C.tp.x, C.tp.y, C.R * 0.8, 60, 0.7, 220); C.hitAt(C.tp.x + Math.cos(C.ang) * 44, C.tp.y + Math.sin(C.ang) * 32, C.R * 0.8, 260, 0.7, 220); } },
    self: { text: 'Calls a column down on yourself, hitting all around you.', cast: C => C.hitAt(C.a.x, C.a.y, C.R + 8, 120, 1.15, 260) },
    sweep: { text: 'Columns sweep sideways across your target.', cast: C => { for (let k = -1; k <= 1; k++) C.hitAt(C.tp.x - Math.sin(C.ang) * k * 40, C.tp.y + Math.cos(C.ang) * k * 30, C.R * 0.7, 60 + (k + 1) * 130, 0.5, 180); } },
  },
  rain: {
    scatter: { text: 'Strikes fall at random around your target.', cast: C => { for (let k = 0; k < C.n; k++) C.hitAt(C.tp.x + rand(-34, 34), C.tp.y + rand(-22, 22), 26, 120 + k * 170, 0.8, k ? 0 : 220); } },
    file: { text: 'Strikes fall in a line out to your target and past it.', cast: C => { for (let k = 0; k < C.n; k++) C.hitAt(C.a.x + Math.cos(C.ang) * (34 + k * 30), C.a.y + Math.sin(C.ang) * (26 + k * 22), 26, 80 + k * 110, 0.8, 0); } },
    halo: { text: 'Strikes fall in a ring around your target.', cast: C => { for (let k = 0; k < C.n; k++) { const q = k / C.n * Math.PI * 2; C.hitAt(C.tp.x + Math.cos(q) * 24, C.tp.y + Math.sin(q) * 17, 26, 100 + k * 100, 0.45, 0); } } },
    cluster: { text: 'Every strike lands on one spot.', cast: C => { for (let k = 0; k < C.n; k++) C.hitAt(C.tp.x, C.tp.y, 28, 120 + k * 150, 0.45, 0); } },
    onward: { text: 'Strikes march out ahead of you.', cast: C => { for (let k = 0; k < C.n; k++) { const q = C.ahead(30 + k * 26); C.hitAt(q.x, q.y, 28, 70 + k * 120, 0.55, 120); } } },
    canopy: { text: 'Strikes fall all around you.', cast: C => { for (let k = 0; k < C.n; k++) { const q = k / C.n * Math.PI * 2; C.hitAt(C.a.x + Math.cos(q) * 44, C.a.y + Math.sin(q) * 30, 26, 100 + k * 120, 0.8, 0); } } },
    hunt: { text: 'A strike finds each foe nearby.', cast: C => { const L = enemiesOf(C.world, C.a).filter(o => !o.dead && Math.hypot(o.x - C.a.x, o.y - C.a.y) < 190).slice(0, C.n + 1); (L.length ? L : [C.tp]).forEach((o, k) => C.hitAt(o.x, o.y, 24, 120 + k * 120, 0.9, 0)); } },
    storm: { text: 'A long storm of weak strikes.', cast: C => { for (let k = 0; k < C.n + 4; k++) C.hitAt(C.tp.x + rand(-50, 50), C.tp.y + rand(-34, 34), 24, 100 + k * 130, 0.45, 0); } },
  },
  dash: {
    charge: { text: 'Charges straight through your foes.', cast: C => C.dash(260, 360, 1) },
    double: { text: 'Dashes twice in quick succession.', cast: C => { C.dash(170, 340, 0.6); C.later(290, () => C.dash(170, 340, 0.6)); } },
    blink: { text: 'Vanishes and reappears behind your target with a blast.', cast: C => C.blink() },
    trail: { text: 'Charges and leaves a trail that keeps hitting.', cast: C => { C.dash(260, 340, 0.7); for (let k = 1; k <= 4; k++) { const q = C.ahead(k * 22); C.hitAt(q.x, q.y, 22, 320 + k * 60, 0.3, 0); } } },
    spin: { text: 'Charges in and ends with a spinning blast.', cast: C => { C.dash(220, 320, 0.6); C.later(240, () => C.hitAt(C.a.x, C.a.y, C.R + 8, 0, 0.8, 220)); } },
    retreat: { text: 'Leaps back and blasts the spot you left.', cast: C => { C.hitAt(C.a.x, C.a.y, C.R + 6, 180, 1, 200); C.dash(200, 330, 0, true); } },
    pierce: { text: 'A short, savage thrust, 40% stronger.', cast: C => C.dash(150, 420, 1.4) },
    ram: { text: 'Rams forward, shoving foes far back.', cast: C => C.dash(280, 330, 0.8, false, { push: 220, launch: 120 }) },
  },
  beam: {
    line: { text: 'Fires a straight beam.', cast: C => C.beam(170, 38, C.a.dir, 300, 1) },
    broad: { text: 'A short beam as wide as a wall.', cast: C => C.beam(110, 76, C.a.dir, 260, 0.95) },
    needle: { text: 'A long thin needle of a beam, 30% stronger.', cast: C => C.beam(250, 20, C.a.dir, 280, 1.3) },
    twin: { text: 'Fires two beams side by side.', cast: C => { C.beam(170, 26, C.a.dir, 260, 0.65, -22); C.beam(170, 26, C.a.dir, 340, 0.65, 22); } },
    cross: { text: 'Beams fire in all four directions.', cast: C => { for (let d = 0; d < 4; d++) C.beam(150, 34, d, 280, 0.6); } },
    charged: { text: 'Charges up, then fires at nearly double strength.', cast: C => { C.mark(C.ahead(80).x, C.ahead(80).y, 40, 620); C.beam(190, 44, C.a.dir, 640, 1.8); } },
    pulsing: { text: 'The beam pulses three times.', cast: C => { for (let k = 0; k < 3; k++) C.beam(170, 36, C.a.dir, 220 + k * 200, 0.45); } },
    trident: { text: 'Fires ahead and out to both sides.', cast: C => { const d = C.a.dir; for (const q of [d, (d + 1) % 4, (d + 3) % 4]) C.beam(140, 32, q, 280, 0.6); } },
  },
  quake: {
    crack: { text: 'A crack runs out ahead of you.', cast: C => { for (let k = 1; k <= 4; k++) { const q = C.ahead(k * 26); C.hitAt(q.x, q.y, 20, k * 90 + 90, 1, 250); } } },
    rift: { text: 'A long rift tears far ahead, weaker the whole way.', cast: C => { for (let k = 1; k <= 7; k++) { const q = C.ahead(k * 26); C.hitAt(q.x, q.y, 18, k * 70 + 60, 0.6, 180); } } },
    fan: { text: 'Three cracks fan out from you.', cast: C => { for (const s of [-0.5, 0, 0.5]) for (let k = 1; k <= 3; k++) { const q = C.ang0 + s; C.hitAt(C.a.x + Math.cos(q) * k * 30, C.a.y + Math.sin(q) * k * 24, 20, k * 90, 0.55, 200); } } },
    shock: { text: 'A shockwave spreads in a circle.', cast: C => { for (let k = 1; k <= 3; k++) for (let j = 0; j < 6 + k * 2; j++) { const q = j / (6 + k * 2) * Math.PI * 2; C.quiet(C.a.x + Math.cos(q) * k * 30, C.a.y + Math.sin(q) * k * 22, 20, k * 130, 0.35, 150); } } },
    both: { text: 'Cracks run ahead of you and behind you.', cast: C => { for (let k = 1; k <= 3; k++) for (const s of [1, -1]) { const q = C.ahead(s * k * 28); C.hitAt(q.x, q.y, 20, k * 90 + 80, 0.7, 220); } } },
    rows: { text: 'Two cracks run side by side.', cast: C => { const [dx, dy] = DV[C.a.dir]; for (let k = 1; k <= 4; k++) for (const s of [-13, 13]) { const q = C.ahead(k * 26); C.hitAt(q.x - dy * s, q.y + dx * s, 20, k * 90 + 80, 0.35, 220); } } },
    stomp: { text: 'One great stomp a little way ahead, 50% stronger.', cast: C => { const q = C.ahead(44); C.hitAt(q.x, q.y, C.R + 6, 240, 1.5, 300); } },
    zigzag: { text: 'A crack zigzags forward.', cast: C => { const [dx, dy] = DV[C.a.dir]; for (let k = 1; k <= 6; k++) { const q = C.ahead(k * 24), s = k % 2 ? 12 : -12; C.hitAt(q.x - dy * s, q.y + dx * s, 20, k * 80 + 60, 0.65, 200); } } },
  },
  summon: {
    strike: { text: 'Calls the card\'s creature down on your target.', cast: C => { C.call(C.tp.x - DV[C.a.dir][0] * 26, C.tp.y - DV[C.a.dir][1] * 26); C.hitAt(C.tp.x, C.tp.y, C.R + 6, 420, 1, 270); } },
    twin: { text: 'Calls it to both sides of your target.', cast: C => { C.call(C.tp.x - 30, C.tp.y); C.call(C.tp.x + 30, C.tp.y); C.hitAt(C.tp.x, C.tp.y, C.R + 2, 420, 0.65, 200); C.hitAt(C.tp.x, C.tp.y, C.R + 2, 640, 0.65, 200); } },
    ambush: { text: 'It strikes from behind your target, 25% stronger.', cast: C => { C.call(C.tp.x + Math.cos(C.ang) * 30, C.tp.y + Math.sin(C.ang) * 22); C.hitAt(C.tp.x, C.tp.y, C.R, 380, 1.25, 260); } },
    guard: { text: 'It appears beside you and strikes all around you.', cast: C => { C.call(C.a.x + 24, C.a.y); C.hitAt(C.a.x, C.a.y, C.R + 16, 340, 0.9, 220); } },
    stomp: { text: 'It lands hard, late and wide.', cast: C => { C.call(C.tp.x, C.tp.y - 8); C.hitAt(C.tp.x, C.tp.y, C.R * 1.5, 620, 1.1, 300); } },
    flurry: { text: 'It strikes three times in a row.', cast: C => { C.call(C.tp.x - 24, C.tp.y); for (let k = 0; k < 3; k++) C.hitAt(C.tp.x, C.tp.y, C.R, 320 + k * 220, 0.45, 150); } },
  },
};
{  // deal them: no two cards of a type share a form and a mod
  const byArch = {};
  for (const id of Object.keys(SPECIES).sort()) { const S = SPECIES[id], s = S.spell; if (!s || S.ki || S.support || S.chef || id === 'omega' || s.sx || !SKILL_FORMS[s.a]) continue; (byArch[s.a] = byArch[s.a] || []).push(s); }
  for (const [arch, list] of Object.entries(byArch)) { const F = Object.keys(SKILL_FORMS[arch]), n = F.length, m = SKILL_MODS.length; list.forEach((s, i) => { s.form = F[i % n]; s.mod = (i + Math.floor(i / n)) % m; }); }
}
const skillText = s => `${SKILL_FORMS[s.arch || s.a][s.form].text} ${SKILL_MODS[s.mod].text}`;
function castForm(world, a, sp, tp, base, opts, filter, FXA, ahead) {
  const F = SKILL_FORMS[sp.arch][sp.form], R = sp.radius, ang = Math.atan2(tp.y - a.y, tp.x - a.x) || 0, el = sp.el;
  const fxOf = (x, y, r, dl) => world.fx.push(FXA(fxDir(sp.fx, 2), x, y, clamp(r / 30, 0.6, 1.5), { delay: dl, filter }));
  const strikeAt = (x, y, r, dl, f, launch, o) => strike(world, a, x, y, r, dl + 160, opts(Object.assign({ base: base * f, launch }, o)));
  const C = { world, a, sp, tp, ang, ang0: Math.atan2(DV[a.dir][1], DV[a.dir][0]), R, ahead, n: sp.count,
    hitAt: (x, y, r, dl, f, launch, o) => { fxOf(x, y, r, dl); ring(world, x, y, r, el); strikeAt(x, y, r, dl, f, launch, o); },
    quiet: (x, y, r, dl, f, launch) => { if (Math.random() < 0.4) fxOf(x, y, r, dl); strikeAt(x, y, r, dl, f, launch); },
    still: (x, y, r, dl, f) => strikeAt(x, y, r, dl, f, 0, { push: 0, pop: 0 }),   // a hit with no effect and no knock-back: the lasting New Arcana (arcana2.js)
    mark: (x, y, r, t) => { for (let k = 0; k < 3; k++) world.rings.push({ x, y, r: r * (1 - k * 0.2), t: -k * t / 3, col: ELEMENTS[el].col }); },
    later: (t, fn) => world.timers.push({ t, fn }),
    drag: (x, y, r) => { for (const o of enemiesOf(world, a)) { const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy); if (d < r && d > 4 && !o.boss) { o.vx = dx / d * 260; o.vy = dy / d * 260; } } },
    shot: (q, f = 1, o = {}) => {
      const fire = () => world.projs.push({ owner: a, team: a.team, x: a.x + Math.cos(q) * 10, y: a.y, z: 14, vx: Math.cos(q) * (o.spd || 230), vy: Math.sin(q) * (o.spd || 230), life: o.life || 900, r: o.r || 13,
        opts: opts({ base: base * f, launch: 0, pop: 150 }), hit: new Set(), sp: sp.sp, el, t: 0, pierce: o.pierce ?? true, vfx: sp.vfx, burst: sp.burst || sp.vfx || sp.accent, vfxScale: sp.burst ? 0.75 : undefined, homing: o.homing, back: o.back, boom: o.boom, boomBase: base * f });
      if (o.delay) C.later(o.delay, fire); else fire();
    },
    beam: (L, W, d, dl, f, off = 0) => {
      const [dx, dy] = DV[d], rect = dx ? { x: dx > 0 ? a.x : a.x - L, y: a.y - 14 - W / 2 + off, w: L, h: W } : { x: a.x - W / 2 + off, y: dy > 0 ? a.y - 10 : a.y - L, w: W, h: L };
      if (sp.vfx) { for (let k = 1; k <= 4; k++) { const f2 = vfxAt(sp.vfx, a.x + dx * k * L / 4.4 + (dx ? 0 : off), a.y + dy * k * L / 4.4 + (dx ? off : 0), 0.9, { lift: 12, delay: dl - 240 + k * 60, flip: d === 3 }); if (f2) world.fx.push(f2); } }
      else world.fx.push(FXA(fxDir(sp.fx, d), a.x + (dx ? 0 : off), a.y + (dx ? off : 0), 1, { delay: Math.max(0, dl - 280), filter }));
      world.strikes.push({ owner: a, team: a.team, rect, delay: dl, opts: opts({ base: base * f, launch: 200 }), hit: new Set() });
    },
    dash: (t, speed, f, backward, o) => {
      if (backward) a.dir = (a.dir + 2) % 4;
      a.dash = { t, speed, hit: new Set(), opts: opts(Object.assign({ base: base * f, launch: 230 }, o)) }; a.invuln = Math.max(a.invuln || 0, t + 40); a.castLen = Math.max(a.castLen || 0, t + 60); a.state = 'cast'; dashSwing(a);   // (the whole swing over the dash: combat.js)
      world.fx.push(FXA(fxDir(sp.fx, a.dir), a.x + DV[a.dir][0] * 40, a.y, 1, { filter }));
    },
    blink: () => {
      const at = findOpen(world, tp.x + Math.cos(ang) * 26, tp.y + Math.sin(ang) * 18); world.rings.push({ x: a.x, y: a.y, r: 20, t: 0, col: ELEMENTS[el].col });
      a.x = at.x; a.y = at.y; a.dir = dirTo(tp.x - a.x, tp.y - a.y); a.invuln = Math.max(a.invuln || 0, 300); C.hitAt(a.x, a.y, R + 8, 90, 1, 230);
    },
    call: (x, y) => world.summons.push({ sp: sp.sp, x, y, dir: a.dir, t: 0, dur: 1100, pal: Math.min(3, Math.floor(sp.tier / 2.5)), team: a.team }),
  };
  F.cast(C);
}

;
// ==== js/arcana2.js ====
'use strict';
// NEW ARCANA: skill cards whose moves no other card has (twelve here, then six and five more below: ARCANA2 holds them all). Each is an Arcana (a skill card with no monster, from Summons,
// hoards and rich chests like the rest: ARCANA_CARDS) built on one of the usual skill types, with a FORM of its own added to
// skillforms.js after the other cards were dealt theirs, so no existing card changes. Effects are the game's own Spellcraft art.
// The lasting ones (orbit, mine, vortex, circle, hedge, cloud, wake, star) run on world timers and stop if the caster falls.
//   wv01 Chain Spark      lightning  bolt    the spark hops from foe to foe, a little weaker each hop
//   wv02 Gale Spiral      wind       bolt    shots wind out from you in a widening spiral
//   wv03 Frost Orbit      ice        nova    three shards circle you for four seconds, cutting what they touch
//   wv04 Ember Mine       fire       pillar  a mine waits on the ground and bursts when a foe steps near
//   wv05 Abyss Maelstrom  dark       pillar  a vortex keeps pulling foes in and grinding them, then bursts
//   wv06 Mending Circle   holy       nova    a circle at your feet heals you and your friends, and stings foes inside
//   wv07 Briar Hedge      poison     quake   a hedge of thorns across your path, hurting and slowing what crosses
//   wv08 Doom Brand       dark       pillar  brands a foe; a moment later the brand erupts for heavy damage
//   wv09 Root Snare       earth      quake   roots the three nearest foes in place
//   wv10 Hail Cloud       ice        rain    a cloud follows you, dropping hail on a foe near you again and again
//   wv11 Ember Wake       fire       nova    for a while your footsteps leave little flames behind
//   wv12 Sentinel Star    holy       pillar  a star hangs where you stood and zaps the nearest foe for a while
const ARCANA2 = {
  wv01: ['Chain Spark',     'bolt',   'lightning', 'crit',    FX.LIGHTNING, 'chain',    0, { vfx: 'ex_lightning_impact_small', art: 'ex_lightning_aura_loop' }],
  wv02: ['Gale Spiral',     'bolt',   'wind',      'swift',   FX.WIND,      'spiral',   4, { vfx: 'ex_wind_projectile', burst: 'ex_wind_impact_small', art: 'ex_wind_aura_loop' }],
  wv03: ['Frost Orbit',     'nova',   'ice',       'frost',   FX.ICE,       'orbit',    6, { vfx: 'ex_ice_impact_small', art: 'ex_ice_aura_loop' }],
  wv04: ['Ember Mine',      'pillar', 'fire',      'burst',   FX.EXPLODE,   'mine',     0, { vfx: 'ex_fire_impact_large', art: 'ex_fire_aura_loop' }],
  wv05: ['Abyss Maelstrom', 'pillar', 'dark',      'vamp',    FX.VORTEX,    'vortex',   7, { vfx: 'ex_void_portal_loop', art: 'ex_void_portal_loop' }],
  wv06: ['Mending Circle',  'nova',   'holy',      'regen',   FX.HOLY,      'mend',     2, { vfx: 'ex_heal_sparkle', art: 'ex_summoning_circle' }],
  wv07: ['Briar Hedge',     'quake',  'poison',    'thorns',  FX.SPIKE,     'hedge',    4, { vfx: 'ex_poison_impact_small', art: 'ex_poison_aura_loop' }],
  wv08: ['Doom Brand',      'pillar', 'dark',      'last',    FX.VORTEX,    'doom',     3, { vfx: 'ex_dark_impact_large', art: 'ex_debuff_aura' }],
  wv09: ['Root Snare',      'quake',  'earth',     'hide',    FX.SPIKE,     'snare',    1, { vfx: 'ex_earth_impact_small', art: 'ex_earth_aura_loop' }],
  wv10: ['Hail Cloud',      'rain',   'ice',       'mana',    FX.ICE,       'cloud',    5, { vfx: 'ex_water_impact_small', art: 'ex_water_aura_loop' }],
  wv11: ['Ember Wake',      'nova',   'fire',      'frenzy',  FX.FLAME,     'wake',     1, { vfx: 'ex_fire_impact_small', art: 'ex_fire_cast' }],
  wv12: ['Sentinel Star',   'pillar', 'holy',      'barrier', FX.HOLY,      'sentinel', 6, { vfx: 'ex_holy_impact_small', art: 'ex_holy_aura_loop' }],
};
// a lasting effect: fn(k) every `every` ms, n times, while the caster stands and the world is the same
const a2Repeat = (C, every, n, fn, start = 0) => { const w = C.world, step = k => { if (k >= n || C.a.dead || GAME.world !== w) return; fn(k); w.timers.push({ t: every, fn: () => step(k + 1) }); }; w.timers.push({ t: start, fn: () => step(0) }); };
const a2Foes = (C, x, y, r) => enemiesOf(C.world, C.a).filter(o => !o.dead && Math.hypot(o.x - x, o.y - y) < r).sort((p, q) => Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y));
const a2Mote = (C, x, y, n = 3, life = 380) => { const col = ELEMENTS[C.sp.el].col; for (let i = 0; i < n; i++) C.world.particles.push({ x: x + rand(-4, 4), y: y + rand(-3, 3), vx: rand(-10, 10), vy: rand(-30, -10), t: 0, life, col, size: 2 }); };
const a2Fx = (C, key, x, y, sc = 0.8, dl = 0) => { const f = vfxAt(key, x, y, sc, { lift: 8, delay: dl }); if (f) C.world.fx.push(f); };
// RANK BONUSES: from rank S (tier 6), and again at SSS (tier 8), each move grows (a2Up = 0, 1 or 2); ARCANA2_UP says how, in the card text
const a2Up = C => (C.sp.tier >= 8 ? 2 : C.sp.tier >= 6 ? 1 : 0);
const ARCANA2_UP = { chain: 'two more hops', spiral: 'eight more shots', orbit: 'one more shard', mine: 'a wider burst', vortex: 'a longer pull',
  mend: 'stronger healing', wake: 'a longer trail', doom: 'a bigger eruption', sentinel: 'two more seconds', hedge: 'a longer hedge', snare: 'one more foe', cloud: 'a longer storm' };
const ARCANA2_FORMS = {
  bolt: {
    chain: { text: 'A spark that hops from foe to foe, up to five, each hop a little weaker.', cast: C => {
      const seen = new Set(); let at = { x: C.a.x, y: C.a.y };
      for (let k = 0; k < 5 + 2 * a2Up(C); k++) {
        const o = a2Foes(C, at.x, at.y, k ? 90 : 170).find(q => !seen.has(q)); if (!o) break; seen.add(o);
        C.hitAt(o.x, o.y, 16, 60 + k * 120, 0.75 * Math.pow(0.85, k), 0);
        const from = at; C.later(60 + k * 120, () => { for (let j = 1; j < 5; j++) a2Mote(C, from.x + (o.x - from.x) * j / 5, from.y + (o.y - from.y) * j / 5 - 12, 1, 220); });
        at = { x: o.x, y: o.y };
      }
      if (!seen.size) C.hitAt(C.ahead(50).x, C.ahead(50).y, 18, 60, 0.6, 0);
    } },
    spiral: { text: 'Twenty-four shots wind out from you in a widening spiral, twice round.', cast: C => { for (let k = 0; k < 24 + 8 * a2Up(C); k++) C.shot(C.ang0 + k * 0.524, 0.3, { delay: k * 40, spd: 170 + k * 5, life: 800 }); } },
  },
  nova: {
    orbit: { text: 'Three shards circle you for four seconds, cutting whatever they touch.', cast: C => a2Repeat(C, 200, 20, k => {
      const N = 3 + a2Up(C); for (let j = 0; j < N; j++) { const q = k * 0.55 + j * Math.PI * 2 / N, x = C.a.x + Math.cos(q) * 36, y = C.a.y + Math.sin(q) * 25; if (k % 2 === j % 2) a2Fx(C, 'ex_ice_projectile', x, y - 6, 0.45); if (k % 2 === 0) C.still(x, y, 18, 0, 0.16); }
    }) },
    mend: { text: 'A circle at your feet for four seconds: it heals you and friends inside it, and stings foes.', cast: C => {
      const x = C.a.x, y = C.a.y, R = C.R + 10;
      a2Repeat(C, 500, 8, k => {
        C.world.rings.push({ x, y, r: R, t: 0, col: ELEMENTS.holy.col }); a2Mote(C, x + rand(-R, R) * 0.6, y, 2);
        for (const f of C.world.actors) if (!f.dead && (f === C.a || (f.team === C.a.team && (f.kind === 'player' || f.pet))) && Math.hypot(f.x - x, f.y - y) < R) heal(C.world, f, f.maxHp * (0.025 + 0.01 * a2Up(C)), true);
        C.still(x, y, R, 0, 0.12);
      });
    } },
    wake: { text: 'For four seconds your footsteps leave little flames that burn foes who walk through them.', cast: C => a2Repeat(C, 180, 22 + 8 * a2Up(C), k => {
      const x = C.a.x, y = C.a.y + 2; if (k % 3 === 0) a2Fx(C, 'ex_fire_impact_small', x, y, 0.45); else a2Mote(C, x, y, 1, 600); C.world.timers.push({ t: 0, fn: () => C.still(x, y, 14, 0, 0.1) }); C.world.timers.push({ t: 500, fn: () => C.still(x, y, 14, 0, 0.1) });
    }) },
  },
  pillar: {
    mine: { text: 'A mine waits on the ground for eight seconds and bursts, very hard, when a foe steps near.', cast: C => {
      const x = C.tp.x, y = C.tp.y; let gone = false;
      a2Repeat(C, 150, 54, k => {
        if (gone) return; if (k % 4 === 0) C.world.rings.push({ x, y, r: 10, t: 0, col: ELEMENTS.fire.col });
        if (a2Foes(C, x, y, 28).length || k === 53) { gone = true; C.hitAt(x, y, C.R + 12 + 10 * a2Up(C), 0, 1.7, 260); }
      });
    } },
    vortex: { text: 'A vortex keeps pulling foes in and grinding them for two seconds, then bursts.', cast: C => {
      const x = C.tp.x, y = C.tp.y;
      { const N = 8 + 3 * a2Up(C); a2Repeat(C, 300, N, k => { C.drag(x, y, 90); C.still(x, y, 32, 0, 0.14); if (k % 2 === 0) a2Fx(C, C.sp.vfx, x, y, 0.7); if (k === N - 1) C.hitAt(x, y, C.R + 6, 120, 0.7, 220); }); }
    } },
    doom: { text: 'Brands the nearest foe; two and a half seconds later the brand erupts, very hard, around it.', cast: C => {
      const o = a2Foes(C, C.a.x, C.a.y, 170)[0] || null, spot = o ? null : { x: C.tp.x, y: C.tp.y };
      a2Repeat(C, 500, 5, k => { const p = o && !o.dead ? o : spot || o; if (p) { C.world.rings.push({ x: p.x, y: p.y, r: 14, t: 0, col: ELEMENTS.dark.col }); if (k % 2 === 0) a2Fx(C, 'ex_debuff_aura', p.x, p.y, 0.5); } });
      C.later(2500, () => { if (C.a.dead) return; const p = o && !o.dead ? o : spot || o; if (p) C.hitAt(p.x, p.y, C.R + 10, 0, 2.2 + 0.5 * a2Up(C), 280); });
    } },
    sentinel: { text: 'A star hangs where you stood for six seconds, zapping the nearest foe twice a second.', cast: C => {
      const x = C.a.x, y = C.a.y - 26;
      a2Repeat(C, 500, 12 + 4 * a2Up(C), k => { a2Mote(C, x, y, 2, 420); if (k % 3 === 0) a2Fx(C, 'ex_holy_aura_loop', x, y + 20, 0.4);
        const o = a2Foes(C, x, y + 26, 150)[0]; if (o) { for (let j = 1; j < 4; j++) a2Mote(C, x + (o.x - x) * j / 4, y + (o.y - 14 - y) * j / 4, 1, 200); C.hitAt(o.x, o.y, 14, 40, 0.2, 0); } });
    } },
  },
  quake: {
    hedge: { text: 'A hedge of thorns across your path for four seconds, hurting and slowing all who cross it.', cast: C => {
      const q0 = C.ahead(46), [dx, dy] = DV[C.a.dir], pts = [-2, -1, 0, 1, 2].map(s => ({ x: q0.x - dy * s * 18, y: q0.y + dx * s * 14 }));
      a2Repeat(C, 400, 10 + 4 * a2Up(C), k => { for (const [pi, p] of pts.entries()) { if ((k + pi) % 3 === 0) a2Fx(C, 'ex_poison_impact_small', p.x, p.y, 0.4); C.still(p.x, p.y, 15, 0, 0.12); for (const o of a2Foes(C, p.x, p.y, 18)) { o.status = o.status || {}; o.status.slow = Math.max(o.status.slow || 0, 700); } } });
    } },
    snare: { text: 'Roots the three nearest foes in place for a moment and hurts them.', cast: C => {
      const L = a2Foes(C, C.a.x, C.a.y, 160).slice(0, 3 + a2Up(C)); if (!L.length) { C.hitAt(C.ahead(40).x, C.ahead(40).y, 20, 80, 0.6, 0); return; }
      L.forEach((o, k) => { C.hitAt(o.x, o.y, 16, 80 + k * 90, 0.55, 0); C.later(100 + k * 90, () => { if (!o.dead && !o.boss) { o.vx = o.vy = 0; o.state = 'hurt'; o.stun = Math.max(o.stun || 0, 1400); } }); });
    } },
  },
  rain: {
    cloud: { text: 'A cloud follows you for five seconds, dropping hail on a foe near you again and again.', cast: C => a2Repeat(C, 550, 9 + 3 * a2Up(C), k => {
      a2Fx(C, 'ex_water_aura_loop', C.a.x, C.a.y - 34, 0.5);
      const L = a2Foes(C, C.a.x, C.a.y, 130); const o = L.length ? L[k % L.length] : null; if (o) C.hitAt(o.x, o.y, 18, 60, 0.32, 0);
    }) },
  },
};
for (const [arch, forms] of Object.entries(ARCANA2_FORMS)) Object.assign(SKILL_FORMS[arch], forms);
for (const [id, [n, a, el, sig, fx, form, mod, o]] of Object.entries(ARCANA2)) {
  SPECIES[id] = { name: n, arcana: true, sig, spell: Object.assign({ n, a, el, fx, icon: 31, form, mod }, o) };
  if (!ARCANA_CARDS.includes(id)) ARCANA_CARDS.push(id);
}
{  // the card text says what rank S and SSS add (cardSpell's formText)
  const cs = cardSpell;
  cardSpell = c => { const sp = cs(c); if (sp && c && ARCANA2[c.sp] && sp.formText) { const u = ARCANA2_UP[sp.form]; sp.formText += ` Rank S: ${u}, twice at SSS${(c.tier || 0) >= 8 ? ' ✓✓' : (c.tier || 0) >= 6 ? ' ✓' : ''}.`; } return sp; };
}
// ---- the second wave: six more moves of their own (same rules as above: their own forms, rank S / SSS bonuses, Arcana pool)
//   wv13 Frozen Lane   ice        quake  a strip of ice ahead for four seconds freezes foes standing on it
//   wv14 Swap Step     wind       dash   you trade places with the nearest foe and strike it, leaving it dizzy
//   wv15 Life Tether   dark       beam   a tether to the nearest foe drains it for three seconds, healing you as it goes
//   wv16 Rewind        holy       nova   three seconds later your health goes back up to what it was when you cast it
//   wv17 Hex Link      poison     rain   links up to four foes for five seconds: a share of every hit on one spreads to the rest
//   wv18 Overcharge    lightning  nova   your next three spells give back the MP they cost
const ARCANA2B = {
  wv13: ['Frozen Lane',  'quake', 'ice',       'frost',   FX.ICE,       'lane',      3, { vfx: 'ex_ice_impact_small', art: 'ex_ice_cast' }],
  wv14: ['Swap Step',    'dash',  'wind',      'evade',   FX.WIND,      'swap',      5, { vfx: 'ex_teleport_in', art: 'ex_teleport_out' }],
  wv15: ['Life Tether',  'beam',  'dark',      'vamp',    FX.VORTEX,    'tether',    2, { vfx: 'ex_dark_impact_small', art: 'ex_dark_aura_loop' }],
  wv16: ['Rewind',       'nova',  'holy',      'last',    FX.HOLY,      'rewind',    6, { vfx: 'ex_heal_sparkle', art: 'ex_holy_cast' }],
  wv17: ['Hex Link',     'rain',  'poison',    'venom',   FX.ROCKS,     'hexlink',   1, { vfx: 'ex_poison_impact_small', art: 'ex_poison_cast' }],
  wv18: ['Overcharge',   'nova',  'lightning', 'mana',    FX.LIGHTNING, 'overcharge', 4, { vfx: 'ex_lightning_impact_small', art: 'ex_lightning_cast' }],
};
Object.assign(ARCANA2_UP, { lane: 'a longer lane', swap: 'a longer daze', tether: 'a longer drain', rewind: 'a little extra healing', hexlink: 'a bigger share', overcharge: 'one more free spell' });
const HEX = { share: 0.3, ms: 5000 };
Object.assign(SKILL_FORMS.quake, {
  lane: { text: 'A strip of ice ahead of you for four seconds; foes standing on it freeze.', cast: C => {
    const pts = [1, 2, 3, 4, 5].map(k => C.ahead(k * 22));
    a2Repeat(C, 400, 10 + 4 * a2Up(C), k => { for (const [pi, p] of pts.entries()) { if ((k + pi) % 3 === 0) a2Fx(C, 'ex_ice_impact_small', p.x, p.y, 0.4); for (const o of a2Foes(C, p.x, p.y, 16)) { o.status = o.status || {}; o.status.freeze = Math.max(o.status.freeze || 0, 900); } C.still(p.x, p.y, 15, 0, 0.08); } });
  } },
});
Object.assign(SKILL_FORMS.dash, {
  swap: { text: 'You trade places with the nearest foe and strike it, leaving it dizzy.', cast: C => {
    const o = a2Foes(C, C.a.x, C.a.y, 170).find(q => !q.boss); if (!o) { C.blink(); return; }
    const ax = C.a.x, ay = C.a.y; a2Fx(C, 'ex_teleport_out', ax, ay, 0.6); a2Fx(C, 'ex_teleport_in', o.x, o.y, 0.6);
    C.a.x = o.x; C.a.y = o.y; o.x = ax; o.y = ay; C.a.dir = dirTo(o.x - C.a.x, o.y - C.a.y); C.a.invuln = Math.max(C.a.invuln || 0, 300);
    C.hitAt(o.x, o.y, 18, 60, 1.1, 120); C.later(80, () => { if (!o.dead) { o.state = 'hurt'; o.stun = Math.max(o.stun || 0, 900 + 500 * a2Up(C)); } });
  } },
});
Object.assign(SKILL_FORMS.beam, {
  tether: { text: 'A tether to the nearest foe drains it for three seconds, healing you as it goes.', cast: C => {
    const o = a2Foes(C, C.a.x, C.a.y, 150)[0]; if (!o) { C.beam(150, 30, C.a.dir, 260, 0.6); return; }
    const n = 10 + 4 * a2Up(C), T = { a: C.a, o, until: performance.now() + n * 300 }; (C.world.tethers = C.world.tethers || []).push(T);   // (the line: drawn below)
    a2Repeat(C, 300, n, () => {
      if (Math.hypot(o.x - C.a.x, o.y - C.a.y) > 200) T.until = 0;
      if (o.dead || Math.hypot(o.x - C.a.x, o.y - C.a.y) > 200) return;
      const h0 = o.hp; C.still(o.x, o.y, 14, 0, 0.22); C.later(170, () => { const got = Math.max(0, h0 - o.hp); if (got > 0) heal(C.world, C.a, got, true); });
    });
  } },
});
Object.assign(SKILL_FORMS.nova, {
  rewind: { text: 'Three seconds later your health goes back up to what it was when you cast it.', cast: C => {
    const a = C.a, hp0 = a.hp; C.world.rings.push({ x: a.x, y: a.y, r: 20, t: 0, col: ELEMENTS.holy.col }); a2Fx(C, 'ex_heal_sparkle', a.x, a.y, 0.6);
    a2Repeat(C, 600, 5, k => { if (k < 4) a2Mote(C, a.x, a.y - 14, 2, 400); else { const back = Math.max(0, hp0 - a.hp) + a.maxHp * 0.04 * a2Up(C); if (back > 0) heal(C.world, a, back); a2Fx(C, 'ex_holy_cast', a.x, a.y, 0.7); } });
  } },
  overcharge: { text: 'Charges you up: your next three spells give back all the MP they cost.', cast: C => {
    const a = C.a; a.freeCasts = 3 + a2Up(C); a.freeCastT = 20000; a2Fx(C, 'ex_lightning_cast', a.x, a.y, 0.7); floatText(C.world, a.x, a.y - 46, `FREE SPELLS ×${a.freeCasts}`, ELEMENTS.lightning.col, 7);
  } },
});
Object.assign(SKILL_FORMS.rain, {
  hexlink: { text: 'Links up to four foes for five seconds: a share of every hit on one spreads to the rest.', cast: C => {
    const L = a2Foes(C, C.tp.x, C.tp.y, 110).slice(0, 4); if (!L.length) return; const link = { list: L, until: performance.now() + HEX.ms, share: HEX.share + 0.1 * a2Up(C), owner: C.a };
    for (const o of L) { o.hexLink = link; C.hitAt(o.x, o.y, 14, 60, 0.3, 0); }
    a2Repeat(C, 1000, 5, () => { for (const o of L) if (!o.dead && o.hexLink === link) { a2Fx(C, 'ex_poison_impact_small', o.x, o.y - 6, 0.3); } });
  } },
});
for (const [id, [n, a, el, sig, fx, form, mod, o]] of Object.entries(ARCANA2B)) {
  ARCANA2[id] = ARCANA2B[id];
  SPECIES[id] = { name: n, arcana: true, sig, spell: Object.assign({ n, a, el, fx, icon: 31, form, mod }, o) };
  if (!ARCANA_CARDS.includes(id)) ARCANA_CARDS.push(id);
}
{  // Hex Link: a share of a hit on a linked foe lands on the others too (not passed on again, not from a shared hit)
  const dd = dealDamage;
  dealDamage = (world, att, def, opts) => {
    const L = def && def.hexLink, h0 = def && def.hp, r = dd(world, att, def, opts);
    if (L && performance.now() < L.until && !(opts && opts.hexShared) && att && att.team === L.owner.team) {
      const lost = Math.max(0, h0 - def.hp);
      if (lost > 0) for (const o of L.list) if (o !== def && !o.dead && o.hexLink === L) { o.invuln = 0; dd(world, att, o, { base: lost * L.share, hexShared: true, pop: 0, push: 0, launch: 0 }); }
    }
    return r;
  };
  // Overcharge: the next spells give their MP back the moment they are cast
  const cs = castSpell;
  castSpell = (world, a, sp, ...rest) => {
    const free = a && a.freeCasts > 0 && sp && sp.form !== 'overcharge' && a.kind === 'player';
    const r = cs(world, a, sp, ...rest);
    if (free) { a.mp = Math.min(a.maxMp || a.mp, a.mp + (sp.mp || 0)); a.freeCasts--; if (!a.freeCasts) floatText(world, a.x, a.y - 46, 'charge spent', '#c9c1a8', 6.5); }
    return r;
  };
}
// A GOLD DOT on every card with a new move, wherever a card is drawn (deck, collection, summons), as in the Monster Book's ARCANA tab
{
  const df = drawCardFront;
  drawCardFront = (c, x0, y0, w0, h0, now, opt) => {
    const r = df(c, x0, y0, w0, h0, now, opt);
    if (c && !c.fusion && ARCANA2[c.sp] && w0 >= 24) {
      const rr = Math.max(1.6, w0 * 0.028), x = x0 + w0 * 0.13, y = y0 + h0 * 0.075;
      ctx.save(); ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(x, y, rr + 0.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd860'; ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    return r;
  };
}
// LIFE TETHER's line: a soft, gently waving dark beam from you to the foe being drained (world.tethers, drawn over the scene)
{
  const tf = drawTitleFx;
  drawTitleFx = (game, now) => {
    const r = tf(game, now), w = game.world; if (!w || !w.tethers || !w.tethers.length || game.scene !== 'world' || !w.cam) return r;
    w.tethers = w.tethers.filter(T => now < T.until && !T.a.dead && !T.o.dead); const Z = w.zoom || ZOOM;
    for (const T of w.tethers) {
      const ax = (T.a.x - w.cam.x) * Z, ay = (T.a.y - 14 - w.cam.y) * Z, bx = (T.o.x - w.cam.x) * Z, by = (T.o.y - 14 - w.cam.y) * Z, nx = -(by - ay), ny = bx - ax, L = Math.hypot(nx, ny) || 1;
      ctx.save(); ctx.lineCap = 'round';
      for (const [wd, col, al] of [[4 * Z, '#5a2a8a', 0.35], [1.6 * Z, '#c89aff', 0.8]]) {
        ctx.strokeStyle = col; ctx.globalAlpha = al * Math.min(1, (T.until - now) / 300); ctx.lineWidth = wd; ctx.beginPath();
        for (let k = 0; k <= 10; k++) { const t = k / 10, s = Math.sin(t * Math.PI) * Math.sin(now / 120 + t * 6) * 3 * Z; const x = ax + (bx - ax) * t + nx / L * s, y = ay + (by - ay) * t + ny / L * s; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.stroke();
      }
      ctx.restore();
    }
    return r;
  };
}
{  // the small card tiles (collection, deck circuit, the table games): the same dot, at the top middle (the corners hold element and rank)
  const tf = drawTFCard;
  drawTFCard = (c, x, y, w, h, now, opt) => {
    const r = tf(c, x, y, w, h, now, opt);
    if (c && !c.fusion && ARCANA2[c.sp] && w >= 16) { const rr = Math.max(1.5, w * 0.045), cx = x + w / 2, cy = y + Math.max(3, h * 0.05);
      ctx.save(); ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(cx, cy, rr + 0.8, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ffd860'; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    return r;
  };
}
// ---- the third wave: five more moves of their own
//   wv19 Echo           dark   nova    a moment later your last spell (not Echo) is cast again, at 60% power
//   wv20 Phase Shift    wind   dash    for 1.6 s nothing can touch you, you run faster and foes you pass through are cut
//   wv21 Guard Breaker  earth  quake   a shockwave around you that breaks every raised monster guard (a BREAK RUSH opens) and hurts the rest
//   wv22 Golden Touch   holy   pillar  a golden burst at your target: foes it marks drop twice the gold if they fall within 6 s
//   wv23 Ember Strikes  fire   nova    your next five normal attacks each set off a little burst of fire on the foe they hit
const ARCANA2C = {
  wv19: ['Echo',          'nova',   'dark',  'mana',   FX.VORTEX,  'echo',    1, { vfx: 'ex_arcane_impact_small', art: 'ex_arcane_portal_loop' }],
  wv20: ['Phase Shift',   'dash',   'wind',  'evade',  FX.WIND,    'phase',   6, { vfx: 'ex_wind_impact_small', art: 'ex_teleport_in' }],
  wv21: ['Guard Breaker', 'quake',  'earth', 'unstop', FX.ROCKS,   'breaker', 0, { vfx: 'ex_shield_break', art: 'ex_shield_break' }],
  wv22: ['Golden Touch',  'pillar', 'holy',  'brutal', FX.HOLY,    'midas',   2, { vfx: 'ex_buff_aura', art: 'ex_buff_aura' }],
  wv23: ['Ember Strikes', 'nova',   'fire',  'frenzy', FX.FLAME,   'strikes', 7, { vfx: 'ex_fire_impact_small', art: 'ex_fire_projectile' }],
};
Object.assign(ARCANA2_UP, { echo: 'a stronger echo', phase: 'a longer phase', breaker: 'a wider shockwave', midas: 'even more gold', strikes: 'two more strikes' });
const MIDAS = { ms: 6000 };
Object.assign(SKILL_FORMS.nova, {
  echo: { text: 'A moment later your last spell is cast again, at 60% power.', cast: C => {
    const a = C.a, last = a.lastSpell; a2Fx(C, 'ex_arcane_cast', a.x, a.y, 0.6);
    if (!last) { floatText(C.world, a.x, a.y - 44, 'Nothing to echo yet', '#c9c1a8', 7); return; }
    C.later(700, () => { if (a.dead || GAME.world !== C.world) return; const sp = { ...last, power: Math.round(last.power * (0.6 + 0.15 * a2Up(C))), echoed: true }; castSpell(C.world, a, sp, 0); floatText(C.world, a.x, a.y - 46, `ECHO: ${last.name}`, '#c8a8ff', 7); });
  } },
  strikes: { text: 'Your next five normal attacks each set off a little burst of fire on the foe they hit.', cast: C => {
    const a = C.a; a.emberHits = 5 + 2 * a2Up(C); a.emberSp = { power: C.sp.power, el: 'fire' }; a2Fx(C, 'ex_fire_cast', a.x, a.y, 0.6); floatText(C.world, a.x, a.y - 46, `EMBER STRIKES ×${a.emberHits}`, ELEMENTS.fire.col, 7);
  } },
});
Object.assign(SKILL_FORMS.dash, {
  phase: { text: 'For a moment nothing can touch you: you run faster, and foes you pass through are cut.', cast: C => {
    const a = C.a, ms = 1600 + 500 * a2Up(C), spd = a.spd; a.invuln = Math.max(a.invuln || 0, ms); a.spd = spd * 1.5; a.phaseUntil = performance.now() + ms; a2Fx(C, 'ex_teleport_out', a.x, a.y, 0.6);
    a2Repeat(C, 160, Math.round(ms / 160), k => { a2Mote(C, a.x, a.y - 10, 2, 300); C.still(a.x, a.y, 16, 0, 0.14); if (k === Math.round(ms / 160) - 1) { a.spd = spd; a2Fx(C, 'ex_teleport_in', a.x, a.y, 0.6); } });
    C.later(ms + 200, () => { if (a.spd > spd) a.spd = spd; });
  } },
});
Object.assign(SKILL_FORMS.quake, {
  breaker: { text: 'A shockwave around you breaks every raised monster guard and hurts everything it reaches.', cast: C => {
    const a = C.a, R = 70 + 15 * a2Up(C); a2Fx(C, 'ex_shield_break', a.x, a.y, 0.9);
    for (let k = 1; k <= 3; k++) C.world.rings.push({ x: a.x, y: a.y, r: R * k / 3, t: -k * 90, col: ELEMENTS.earth.col });
    for (const o of a2Foes(C, a.x, a.y, R)) {
      if (o.fgUp > 0 && typeof FOEGUARD !== 'undefined') {   // as when a guard is worn down (foeguard.js): it reels and a BREAK RUSH opens
        o.fgSt = 0; o.fgUp = 0; o.fgBroken = FOEGUARD.broken; o.fgCd = FOEGUARD.broken + rand(FOEGUARD.rest[0], FOEGUARD.rest[1]);
        o.state = 'hurt'; o.stun = Math.max(FOEGUARD.stun, RUSH.ms); setAnim(o, 'hurt'); o.rush = 0; o.rushUntil = performance.now() + RUSH.ms;
        floatText(C.world, o.x, o.y - (o.h || 26) * (o.scale || 1) - 10, 'GUARD BROKEN! · RUSH!', '#ffb36a', 9); if (typeof SFX !== 'undefined') SFX.guardBreak();
      }
      C.still(o.x, o.y, 16, 120, 0.7);
    }
  } },
});
Object.assign(SKILL_FORMS.pillar, {
  midas: { text: 'A golden burst at your target: foes it marks drop twice the gold if they fall within six seconds.', cast: C => {
    C.hitAt(C.tp.x, C.tp.y, C.R + 6, 120, 0.8, 200, { midas: 2 + a2Up(C) }); a2Fx(C, 'ex_buff_aura', C.tp.x, C.tp.y, 0.7, 120);
  } },
});
for (const [id, [n, a, el, sig, fx, form, mod, o]] of Object.entries(ARCANA2C)) {
  ARCANA2[id] = ARCANA2C[id];
  SPECIES[id] = { name: n, arcana: true, sig, spell: Object.assign({ n, a, el, fx, icon: 31, form, mod }, o) };
  if (!ARCANA_CARDS.includes(id)) ARCANA_CARDS.push(id);
}
{
  const cs = castSpell;   // Echo remembers the last spell you cast (never an echo, never Echo itself)
  castSpell = (world, a, sp, ...rest) => { const r = cs(world, a, sp, ...rest); if (a && sp && !sp.echoed && sp.form !== 'echo' && !sp.sup) a.lastSpell = sp; return r; };
  const dd = dealDamage;   // Golden Touch marks; Ember Strikes fire on normal hits
  dealDamage = (world, att, def, opts) => {
    if (opts && opts.midas && def && def.kind === 'monster') { def.midas = opts.midas; def.midasUntil = performance.now() + MIDAS.ms; }
    const r = dd(world, att, def, opts);
    if (att && att.emberHits > 0 && def && def !== att && def.kind === 'monster' && opts && !opts.spell && !opts.ember) {
      att.emberHits--; const S = att.emberSp || { power: 30 };
      world.timers.push({ t: 60, fn: () => { strike(world, att, def.x, def.y, 20, 0, { base: S.power * 0.35, el: 'fire', spell: true, ember: true, pop: 40, push: 10 }); const f = vfxAt('ex_fire_impact_small', def.x, def.y, 0.5, { lift: 8 }); if (f) world.fx.push(f); } });
    }
    return r;
  };
}
{  // Golden Touch: a marked foe that falls in time pays its gold again (x2 in all, x3 / x4 at rank S / SSS)
  const ok = onMonsterKill;
  onMonsterKill = (game, w, m) => {
    const r = ok(game, w, m);
    if (m && m.midas > 1 && performance.now() < (m.midasUntil || 0) && typeof gainGold === 'function') { gainGold(game, w, m, m.midas - 1); m.midas = 0; }
    return r;
  };
}
// ---- the fourth wave: five more moves of their own
//   wv24 Snowball      ice        quake   a snowball rolls ahead, growing bigger and hitting harder the further it goes
//   wv25 Time Warp     lightning  nova    your other two spells are ready again at once
//   wv26 Mana Spring   holy       nova    a spring at your feet for five seconds: standing in it refills your MP
//   wv27 Banish        dark       pillar  the nearest foe (not a boss) is sent away for a moment and comes back dazed and hurt
//   wv28 Grapple Hook  earth      beam    a hook yanks a far foe (not a boss) right up to you, stuns and hurts it
const ARCANA2D = {
  wv24: ['Snowball',     'quake',  'ice',       'frost',   FX.ICE,       'snowball', 2, { vfx: 'ex_ice_impact_small', art: 'ex_water_projectile' }],
  wv25: ['Time Warp',    'nova',   'lightning', 'frenzy',  FX.LIGHTNING, 'timewarp', 6, { vfx: 'ex_lightning_impact_small', art: 'ex_arcane_aura_loop' }],
  wv26: ['Mana Spring',  'nova',   'holy',      'mana',    FX.HOLY,      'spring',   3, { vfx: 'ex_heal_sparkle', art: 'ex_soul_wisp' }],
  wv27: ['Banish',       'pillar', 'dark',      'last',    FX.VORTEX,    'banish',   5, { vfx: 'ex_void_portal_close', art: 'ex_void_portal_open' }],
  wv28: ['Grapple Hook', 'beam',   'earth',     'unstop',  FX.ROCKS,     'grapple',  0, { vfx: 'ex_earth_impact_small', art: 'ex_earth_projectile' }],
};
Object.assign(ARCANA2_UP, { snowball: 'a longer roll', timewarp: 'a little MP back too', spring: 'a faster spring', banish: 'a longer banishment', grapple: 'a longer reach' });
Object.assign(SKILL_FORMS.quake, {
  snowball: { text: 'A snowball rolls ahead of you, growing bigger and hitting harder the further it goes.', cast: C => {
    const n = 7 + 2 * a2Up(C);
    for (let k = 1; k <= n; k++) { const q = C.ahead(k * 22), r = 10 + k * 2.5; C.later(k * 110, () => a2Fx(C, 'ex_ice_impact_small', q.x, q.y, 0.3 + k * 0.06)); C.still(q.x, q.y, r, k * 110, 0.2 + k * 0.07); }
  } },
});
Object.assign(SKILL_FORMS.nova, {
  timewarp: { text: 'Your other two spells are ready again at once.', cast: C => {
    const a = C.a, mine = a.castSlot; let n = 0; for (let i = 0; i < 3; i++) if (i !== mine && a.cds && a.cds[i] > 0) { a.cds[i] = 0; n++; }
    if (a2Up(C) && a.maxMp) a.mp = Math.min(a.maxMp, a.mp + a.maxMp * 0.05 * a2Up(C));
    a2Fx(C, 'ex_arcane_aura_loop', a.x, a.y, 0.7); C.world.rings.push({ x: a.x, y: a.y, r: 24, t: 0, col: ELEMENTS.lightning.col });
    floatText(C.world, a.x, a.y - 46, n ? 'SPELLS READY' : 'Nothing to hurry', n ? ELEMENTS.lightning.col : '#c9c1a8', 7);
  } },
  spring: { text: 'A spring at your feet for five seconds: while you stand in it your MP fills up.', cast: C => {
    const a = C.a, x = a.x, y = a.y, R = 30;
    a2Repeat(C, 500 - 100 * a2Up(C), 10 + 2 * a2Up(C), k => {
      C.world.rings.push({ x, y, r: R, t: 0, col: '#9fd8ff' }); if (k % 2 === 0) a2Fx(C, 'ex_heal_sparkle', x, y, 0.4);
      if (Math.hypot(a.x - x, a.y - y) < R && a.maxMp) { a.mp = Math.min(a.maxMp, a.mp + a.maxMp * 0.05); a2Mote(C, a.x, a.y - 16, 2, 380); }
    });
  } },
});
Object.assign(SKILL_FORMS.pillar, {
  banish: { text: 'The nearest foe (not a boss) is sent away for a moment, then comes back dazed and hurt.', cast: C => {
    const o = a2Foes(C, C.a.x, C.a.y, 160).find(q => !q.boss && !q.miniBoss && q.guardian == null); if (!o) { C.hitAt(C.tp.x, C.tp.y, C.R, 80, 0.6, 0); return; }
    const x = o.x, y = o.y, ms = 2200 + 800 * a2Up(C); a2Fx(C, 'ex_void_portal_close', x, y, 0.7);
    o.banishT = ms; o.x = x + 4000; o.y = y; o.vx = o.vy = 0; o.state = 'hurt'; o.stun = ms + 200;
    C.later(ms, () => { if (o.dead) return; o.x = x; o.y = y; o.banishT = 0; o.invuln = 0; a2Fx(C, 'ex_void_portal_open', x, y, 0.7); C.hitAt(x, y, 18, 40, 1.1, 120); o.state = 'hurt'; o.stun = Math.max(o.stun || 0, 900); });
  } },
});
Object.assign(SKILL_FORMS.beam, {
  grapple: { text: 'A hook yanks a far foe (not a boss) right up to you, then stuns and hurts it.', cast: C => {
    const a = C.a, reach = 220 + 40 * a2Up(C), o = a2Foes(C, a.x, a.y, reach).filter(q => !q.boss && !q.miniBoss && q.guardian == null).pop();
    if (!o) { C.beam(170, 26, a.dir, 260, 0.6); return; }
    const sx = o.x, sy = o.y, ang = Math.atan2(sy - a.y, sx - a.x), tx = a.x + Math.cos(ang) * 22, ty = a.y + Math.sin(ang) * 16;
    (C.world.tethers = C.world.tethers || []).push({ a, o, until: performance.now() + 360 });
    for (let k = 1; k <= 6; k++) C.later(k * 50, () => { if (o.dead) return; o.x = sx + (tx - sx) * k / 6; o.y = sy + (ty - sy) * k / 6; o.vx = o.vy = 0; });
    C.later(320, () => { if (o.dead) return; o.state = 'hurt'; o.stun = Math.max(o.stun || 0, 1100); o.invuln = 0; });
    C.hitAt(tx, ty, 16, 200, 0.9, 0); a2Fx(C, 'ex_earth_impact_small', tx, ty, 0.6, 340);
  } },
});
for (const [id, [n, a, el, sig, fx, form, mod, o]] of Object.entries(ARCANA2D)) {
  ARCANA2[id] = ARCANA2D[id];
  SPECIES[id] = { name: n, arcana: true, sig, spell: Object.assign({ n, a, el, fx, icon: 31, form, mod }, o) };
  if (!ARCANA_CARDS.includes(id)) ARCANA_CARDS.push(id);
}
// ARCANA PAIRS: some New Arcana work together. Cast the first, then the second within ARCANA_PAIR.ms, and the second lands
// ARCANA_PAIR.mul harder with a small callout naming the pair (your own hero only; counted in pr.pairsFound for the book).
const ARCANA_PAIR = { ms: 4000, mul: 1.4, col: '#ffd860', list: [
  ['wv09', 'wv08', 'Sealed Fate'], ['wv13', 'wv24', 'Avalanche'], ['wv17', 'wv01', 'Conduit'], ['wv28', 'wv04', 'Trap Door'],
  ['wv05', 'wv21', 'Crushing Depths'], ['wv25', 'wv19', 'Deja Vu'], ['wv06', 'wv16', 'Second Dawn'], ['wv20', 'wv14', 'Blinkstep'],
] };
const arcanaPairsOf = id => ARCANA_PAIR.list.filter(P => P[0] === id || P[1] === id);
{
  const cs = castSpell;
  castSpell = (world, a, sp, ...rest) => {
    const G = window.GAME, mine = G && world === G.world && a === world.player && sp && sp.sp && !sp.echoed;
    if (mine && a.lastArc && performance.now() - a.lastArc.t < ARCANA_PAIR.ms) {
      const P = ARCANA_PAIR.list.find(q => q[0] === a.lastArc.sp && q[1] === sp.sp);
      if (P) {
        sp = { ...sp, power: Math.round(sp.power * ARCANA_PAIR.mul) }; a.lastArc = null;
        floatText(world, a.x, a.y - 50, `PAIR · ${P[2]}`, ARCANA_PAIR.col, 8); world.rings.push({ x: a.x, y: a.y, r: 26, t: 0, col: ARCANA_PAIR.col });
        const pr = G.profile; if (pr) { pr.pairsFound = pr.pairsFound || {}; if (!pr.pairsFound[P[2]]) { pr.pairsFound[P[2]] = 1; G.toast(`New Arcana pair found: ${SPECIES[P[0]].name} then ${SPECIES[P[1]].name} = ${P[2]}`, ARCANA_PAIR.col); } }
        return cs(world, a, sp, ...rest);
      }
    }
    const r = cs(world, a, sp, ...rest);
    if (mine && ARCANA2[sp.sp]) a.lastArc = { sp: sp.sp, t: performance.now() };
    return r;
  };
}
// more pairs (a card can be in two), and the PAIR MASTER title for finding every one
ARCANA_PAIR.list.push(
  ['wv07', 'wv02', 'Thorn Storm'], ['wv03', 'wv12', 'Winter Sky'], ['wv11', 'wv23', 'Fire Dance'], ['wv18', 'wv10', 'Storm Front'],
  ['wv27', 'wv22', 'Pay Day'], ['wv26', 'wv18', 'Overflow'], ['wv15', 'wv06', 'Lifeline'],
);
if (typeof TITLE_BY !== 'undefined' && !TITLE_BY.pairmaster) {
  const t = { id: 'pairmaster', name: 'Pair Master', tier: 3, how: `Find all ${ARCANA_PAIR.list.length} Arcana pairs`, prog: pr => [Object.keys(pr.pairsFound || {}).length, ARCANA_PAIR.list.length] };
  TITLE_LIST.push(t); TITLE_BY.pairmaster = t; TITLE_PASSIVES.pairmaster = ['crit', 'mana', 'frenzy', 'burst'];
}

;
// ==== js/bgm.js ====
'use strict';
// MUSIC: the original games' own tracks (assets/bgm), looping seamlessly and crossfading as you cross into another zone or town.
// It runs through the sound effects' master volume (sfx.js), so 0 mutes it too. Which track goes where is the table below: the
// tracks were matched to the zones by how they measure (key, brightness, pace), so swapping one is a one-word change.
const BGM = {
  vol: 0.5, fade: 1.2, fadeFirst: 0.35, retry: 10000,
  tracks: { verdant: 'assets/bgm/verdant.ogg', twilight: 'assets/bgm/twilight.ogg', ember: 'assets/bgm/ember.ogg', frozen: 'assets/bgm/frozen.ogg', town: 'assets/bgm/town.ogg', home: 'assets/bgm/home.ogg' },
  zones: ['verdant', 'twilight', 'ember', 'frozen'],
  buf: {}, failed: {}, cur: null, now: null, gen: 0,
};
function bgmWant(w) {
  if (!w.overworld || !w.player) return BGM.cur;   // indoors, or down a rift: what was playing carries on
  const R = regionAt(w.player.x);
  if (!R || R.zone < 0 || inTown(w.player.x)) return R && R.key === 'town' ? 'home' : 'town';
  return BGM.zones[R.zone] || BGM.cur;
}
function bgmLoad(A, key) {
  return BGM.buf[key] || (BGM.buf[key] = fetch(BGM.tracks[key]).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => A.ac.decodeAudioData(b)));
}
// CHILL TONE (2026-12-03, the user: "lower the music base volume more, make it blend with a chill vibe, it's too high tone").
// Every track now plays through one soft chain before the master: the bright top is shelved down and rolled off (BGM_TONE.shelf,
// .cut), a touch of warmth is kept low down, and the tracks play a little slower (BGM_TONE.rate), which also lowers them about a
// semitone. The chain is made once per sound context and shared by the crossfading tracks.
const BGM_TONE = { rate: 0.94, shelfHz: 1800, shelf: -7, cutHz: 3200, cutQ: 0.6, warmHz: 220, warm: 2 };
function bgmBus(A) {
  if (BGM.bus && BGM.busAc === A.ac) return BGM.bus;
  const ac = A.ac, hs = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), ls = ac.createBiquadFilter();
  hs.type = 'highshelf'; hs.frequency.value = BGM_TONE.shelfHz; hs.gain.value = BGM_TONE.shelf;
  lp.type = 'lowpass'; lp.frequency.value = BGM_TONE.cutHz; lp.Q.value = BGM_TONE.cutQ;
  ls.type = 'lowshelf'; ls.frequency.value = BGM_TONE.warmHz; ls.gain.value = BGM_TONE.warm;
  hs.connect(lp); lp.connect(ls); ls.connect(A.main || A.master);
  BGM.busAc = ac; return (BGM.bus = hs);
}
function bgmStart(A, key, buf) {
  const old = BGM.now, t = A.ac.currentTime, g = A.ac.createGain(), s = A.ac.createBufferSource();
  const fade = old ? BGM.fade : BGM.fadeFirst;   // (the first track of a sitting comes in quickly, not over a long fade)
  s.buffer = buf; s.loop = true; s.playbackRate.value = BGM_TONE.rate; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(BGM.vol, t + fade); s.connect(g); g.connect(bgmBus(A)); s.start();   // (J2: the true master, so EFFECTS VOLUME leaves the music alone)
  if (old) { old.g.gain.cancelScheduledValues(t); old.g.gain.setValueAtTime(old.g.gain.value, t); old.g.gain.linearRampToValueAtTime(0.0001, t + BGM.fade); old.s.stop(t + BGM.fade + 0.05); }
  BGM.now = { key, s, g };
}
// each world frame (main.js)
function bgmTick(w) {
  const A = SFX.audio(); if (!A) return;
  const key = bgmWant(w); if (!key || key === BGM.cur || performance.now() < (BGM.failed[key] || 0)) return;
  BGM.cur = key; const gen = ++BGM.gen;
  bgmLoad(A, key).then(buf => { if (gen === BGM.gen) bgmStart(A, key, buf); }).catch(() => { delete BGM.buf[key]; BGM.failed[key] = performance.now() + BGM.retry; if (gen === BGM.gen) BGM.cur = BGM.now ? BGM.now.key : null; });
}

// MUSIC READY BEFORE YOU ARRIVE (2026-11-27, the user: "starting the game starts with silence and slowly gets up to normal
// level"). The tracks used to be fetched and decoded only when you first stepped into the world, so the first seconds were
// silent while they loaded, then the track faded in. Now every track is fetched and decoded in the background as soon as the
// sound is running (on the title or the hub), the home and town music first, so the first music of a sitting starts at once
// and comes in over BGM.fadeFirst (0.35 s).
(function bgmPreload() {
  const A = typeof SFX !== 'undefined' && SFX.audio(); if (!A) { setTimeout(bgmPreload, 400); return; }
  const order = ['home', 'town', ...BGM.zones]; let i = 0;
  const next = () => { if (i >= order.length) return; const k = order[i++]; bgmLoad(A, k).catch(() => { delete BGM.buf[k]; }).finally(next); };
  next();
})();

;
// ==== js/vehicles.js ====
'use strict';
// VEHICLES: unlocked on the Farm Board's VEHICLES tab and driven in the Wilds (never in a town, a house, a black hole or a
// rift) at three times your speed, facing up, down, left or right, and crashing if you hit something flat out. 9 (or the car chip over the menu pills) gets in and out; while you drive you can't
// fight, and driving into a town parks it. Each model has paint jobs (rows of the 8-direction sheet) and a tint on top,
// both chosen on the board.
// pr.garage = { owned: { id: true }, cur: id, paint: { id: n }, tint: { id: n } }
const VEH = { speed: 2.2, price: 500000, smash: { fast: 0.45 }, crash: { fast: 0.85, dead: 0.15, stun: 650, bounce: 8, shake: 4, anims: [5, 4] }, drive: { accel: 8, coast: 9, brake: 14, turn: 30, turnSlow: 40, grip: 80, gripFast: 80, minMul: 0.12 }, shield: { mul: 5, regen: 0.06, wait: 3000 }, key: 'Digit9', sheet: 'assets/vehicles8.png', tints: 8, foot: 6, chip: { x: 6, y: VH - 178, w: 104, h: 16 } };
// EIGHT DIRECTIONS: the user's Gemini sheet (tools/build_vehicles8.py -> assets/vehicles8.png, window.VEHICLE8): each
// vehicle has five views [down, down-left, right, up-right, up] (as Gemini drew them); the other three are mirrors. A heading (vDir) runs clockwise
// from right: 0 right, 1 down-right, 2 down, 3 down-left, 4 left, 5 up-left, 6 up, 7 up-right.
const VEH_SIDE_LEFT = new Set([0, 1, 2, 3, 4, 5]);   // sheet rows whose side view (view 2) is drawn facing left: Pickup x3, Cargo Truck x2, Hauler
const VEH_VIEW = [[2, false], [1, true], [0, false], [1, false], [2, true], [3, true], [4, false], [3, false]];   // vDir -> [view, mirrored]
const VEH_DIRVEC = [[1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.7], [0, -1], [0.7, -0.7]];
// paints: row = the vehicle's row in the sheet
const VEHICLE_ALL = [
  { id: 'pickup', name: 'Pickup', price: VEH.price, desc: 'A sturdy little truck for the open road', paints: [{ name: 'Teal', row: 0 }, { name: 'Slate', row: 1 }, { name: 'Snow', row: 2 }] },
  { id: 'bubble', name: 'Bubble Car', price: VEH.price, desc: 'Round, quick and very shiny', paints: [{ name: 'Sky', row: 7 }, { name: 'Aqua', row: 8 }, { name: 'Cream', row: 9 }] },
  { id: 'cargo', name: 'Cargo Truck', price: VEH.price, desc: 'Room in the back for every card you find', paints: [{ name: 'Peach Roof', row: 3 }, { name: 'Frost Roof', row: 4 }] },
  { id: 'hauler', name: 'Hauler', price: VEH.price, desc: 'Built for the long haul to the end of the world', paints: [{ name: 'Night Roof', row: 5 }] },
  { id: 'ice', name: 'Ice Truck', price: VEH.price, desc: 'Chains on the wheels for the Frozen Abyss', paints: [{ name: 'Steel', row: 6 }] },
];
// PICKUP ONLY (2026-11-20, the user: "only pick up in vehicle tab"): the VEHICLES tab sells and lists just the Pickup. The
// other models stay in VEHICLE_ALL so a friend's older game can still draw theirs; a save that bought one of them gets the
// Pickup in its place (same price, so nothing is lost), with that car's tint carried over.
const VEHICLE_MODELS = VEHICLE_ALL.filter(v => v.id === 'pickup');
const vehModel = id => VEHICLE_ALL.find(v => v.id === id);
const garageOf = pr => {
  const G = pr.garage || (pr.garage = { owned: {}, cur: null, paint: {}, tint: {} }); G.owned = G.owned || {}; G.paint = G.paint || {}; G.tint = G.tint || {};
  const old = Object.keys(G.owned).filter(id => G.owned[id] && !VEHICLE_MODELS.some(v => v.id === id));
  if (old.length) { const P = VEHICLE_MODELS[0].id; if (!G.owned[P] && G.tint[P] == null && G.tint[old[0]]) G.tint[P] = G.tint[old[0]]; G.owned[P] = true; for (const id of old) delete G.owned[id]; }
  if (G.cur && !G.owned[G.cur]) G.cur = G.owned[VEHICLE_MODELS[0].id] ? VEHICLE_MODELS[0].id : null;
  return G;
};   // (an older or partial garage gets its missing tables)
// TINT: a real repaint, not a filter. The body paint (the sprite's main colour, found by hue, or the greys of a white or
// slate car) is recoloured to the tint's hue, each pixel keeping its own light and shade; glass, tyres, lights and outlines
// are left alone. Made once per frame and tint, then kept (VEH_PAINTED).
const VEH_TINT_HUE = [null, 0, 28, 52, 120, 175, 215, 285];   // none, red, orange, gold, green, teal, blue, violet
const vehTintCss = i => i ? `hsl(${VEH_TINT_HUE[i]},70%,52%)` : '#9aa4b8';
const VEH_PAINTED = {};
// (rgb2hsl / hsl2rgb come from style.js: a second copy here used to override them for the whole game)
function vehPainted(im, r, tint) {
  const key = r.join(',') + ':' + tint; if (VEH_PAINTED[key]) return VEH_PAINTED[key];
  const c = document.createElement('canvas'); c.width = r[2]; c.height = r[3]; const g = c.getContext('2d'); g.drawImage(im, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
  const D = g.getImageData(0, 0, c.width, c.height), d = D.data, hues = new Array(36).fill(0); let grey = 0, coloured = 0;
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; const [h, s2, l] = rgb2hsl(d[i], d[i + 1], d[i + 2]); if (l < 0.18 || l > 0.97) continue; if (s2 > 0.22) { hues[Math.floor(h / 10) % 36]++; coloured++; } else grey++; }
  const main = hues.indexOf(Math.max(...hues)) * 10 + 5, greyCar = grey > coloured, T = VEH_TINT_HUE[tint];
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue; const [h, s2, l] = rgb2hsl(d[i], d[i + 1], d[i + 2]); if (l < 0.18 || l > 0.97) continue;   // (outlines, tyres, highlights stay)
    const body = greyCar ? !(s2 > 0.3 && h > 190 && h < 255 && l < 0.6) : s2 > 0.22 && Math.abs(((h - main + 540) % 360) - 180) < 32; if (!body) continue;
    const [nr, ng, nb] = hsl2rgb(T, greyCar ? 0.5 : Math.max(0.45, s2), greyCar ? 0.2 + l * 0.65 : l); d[i] = nr; d[i + 1] = ng; d[i + 2] = nb;
  }
  g.putImageData(D, 0, 0); return (VEH_PAINTED[key] = c);
}
// FOUR WAYS ONLY (2026-11-20, the user: "only use up, down, left, right for car direction no inbetween"): a car faces and
// drives right, down, left or up (vDir 0, 2, 4, 6); the in-between views of the sheet are no longer used.
const vehDirOf = (mx, my) => ((Math.round(Math.atan2(my, mx) / (Math.PI / 2)) * 2) % 8 + 8) % 8;
// a stick or two keys held at once: keep to one axis. The stronger axis wins; on a tie (two keys) the car keeps going the way
// it already faces if that is one of them, else it takes the newly pressed side way
function vehAxis(mx, my, ang) {
  const ax = Math.abs(mx), ay = Math.abs(my);
  if (ax > ay + 0.15) return [Math.sign(mx), 0];
  if (ay > ax + 0.15) return [0, Math.sign(my)];
  const hx = Math.round(Math.cos(ang)), hy = Math.round(Math.sin(ang));
  if (hx && Math.sign(mx) === hx) return [hx, 0];
  if (hy && Math.sign(my) === hy) return [0, hy];
  return ax >= ay ? [Math.sign(mx), 0] : [0, Math.sign(my)];
}
// any older in-between heading (a car parked before the four-way change, a friend's older game) shows as a straight one
const vehDir4 = dir => { const d = ((dir | 0) % 8 + 8) % 8; return d & 1 ? (d + 1) % 8 : d; };
// draw a vehicle heading dir (0-7) with its bottom centre at (x, y); it bobs as it moves
function drawVehicleSprite(V, paint, tint, dir, moving, x, y, now, scale = 1, rot = 0) {
  const im = img(VEH.sheet), S = window.VEHICLE8; if (!im || !im.complete || !S) return;
  const P = V.paints[Math.min(paint || 0, V.paints.length - 1)], [view, flip0] = VEH_VIEW[vehDir4(dir)], r = S.frames[(S.rows[P.row] || [])[view]]; if (!r) return;
  // (2026-11-20, the user: "car is backwards": the sheet's side view faces LEFT for the Pickup, Cargo Truck and Hauler rows and
  // right for the Ice Truck and Bubble Cars, so the left-facing ones are turned round)
  const flip = view === 2 && VEH_SIDE_LEFT.has(P.row) ? !flip0 : flip0;
  const w = r[2] * scale, h = r[3] * scale, bob = moving ? (Math.floor(now / (moving === true ? 140 : moving)) % 2) * scale : 0;   // (moving: true, or the bob period in ms)
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y - bob)); if (rot) ctx.rotate(rot); if (flip) ctx.scale(-1, 1);
  if (tint) ctx.drawImage(vehPainted(im, r, tint), 0, 0, r[2], r[3], Math.round(-w / 2), Math.round(-h), w, h);
  else ctx.drawImage(im, r[0], r[1], r[2], r[3], Math.round(-w / 2), Math.round(-h), w, h); ctx.restore();
}
// the hero at the wheel (drawActor hands the player over while driving)
const VEH_SWAY = { k: 0.2, max: 0.06, ease: 7 }, VEH_BOB = { slow: 300, fast: 140 };
function drawDrivenVehicle(a, now) {
  const pr = window.GAME && GAME.profile; if (!pr) return; const G = garageOf(pr), V = vehModel(a.driving); if (!V) return;
  // moving: the car steps the hero's x/y directly (vx/vy stay 0), so it is judged from the throttle, or for someone else's car
  // (online co-op: no throttle sent) from how far it moved since the last frame
  const L = a.vDrawnAt, stepped = L ? Math.hypot(a.x - L.x, a.y - L.y) : 0; a.vDrawnAt = { x: a.x, y: a.y };
  const moving = a.vThrottle != null ? a.vThrottle > 0.05 : stepped > 0.3 || Math.hypot(a.vx || 0, a.vy || 0) > 5, th = a.vThrottle != null ? a.vThrottle : moving ? 1 : 0;
  // (2026-11-06: the body bounces slower and the dust behind thins out at a crawl; quicker and fuller at full speed)
  const bobMs = moving ? Math.round(VEH_BOB.slow + (VEH_BOB.fast - VEH_BOB.slow) * th) : 0;
  const dustRgb = moving && typeof vehGround === 'function' ? vehGround(window.GAME && GAME.world, a.x).dustRgb : '220,210,190';
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(a.x, a.y + 2, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
  const shake = a.vStun > 0 ? Math.sin(now / 30) * 0.08 * (a.vStun / VEH.crash.stun) : 0;   // rattled after a crash
  // SWAY (2026-11-06): the body leans a touch on a sharp turn (with the drift) and rocks back level as it straightens; eased,
  // at most VEH_SWAY.max radians, so it reads as soft springs, not a tumble.
  const sec = Math.min(50, now - (a.vSwayAt || now)) / 1000, want = clamp(-(a.vDrift || 0) * VEH_SWAY.k, -VEH_SWAY.max, VEH_SWAY.max); a.vSwayAt = now;
  a.vSway = (a.vSway || 0) + (want - (a.vSway || 0)) * (1 - Math.exp(-VEH_SWAY.ease * sec));
  const look = a.vLook || [G.paint[V.id], G.tint[V.id]];   // (someone else's car keeps their own paint: online co-op, net.js)
  drawVehicleSprite(V, look[0], look[1], a.vDir ?? 2, bobMs, a.x, a.y + VEH.foot, now, 1, shake);   // (no sway tilt: rotating pixel art by a hair smudged it, 2026-11-08)
  if (window.GAME) drawVehShieldBar(a.x, a.y - 44, vehShield(GAME, a), now);
  if (a.vStun > 0) for (let i = 0; i < 3; i++) { const k = ((now / 500) + i / 3) % 1; ctx.fillStyle = `rgba(90,86,80,${0.5 * (1 - k)})`; ctx.beginPath(); ctx.arc(a.x + (i - 1) * 8, a.y - 22 - k * 18, 3 + k * 4, 0, Math.PI * 2); ctx.fill(); }   // smoke from the bonnet
  if (moving) for (let i = 0; i < 2; i++) { const k = ((now / 260) + i * 0.5) % 1; ctx.fillStyle = `rgba(${dustRgb},${0.45 * (1 - k) * (0.25 + 0.75 * th)})`; ctx.beginPath(); ctx.arc(a.x - VEH_DIRVEC[a.vDir ?? 2][0] * 24 * (1 + k * 0.4), a.y - 2 - VEH_DIRVEC[a.vDir ?? 2][1] * 12 - k * 6, (2 + k * 3) * (0.6 + 0.4 * th), 0, Math.PI * 2); ctx.fill(); }   // a puff of dust behind
}
// THE CRASH EFFECT: Zenonia's own, from the battle effects: the explosion cloud (anim 5) with the CRASH! word over it (anim 4)
function vehCrashFx(w, x, y) { const B = D.fx.battle; for (const k of VEH.crash.anims) { const seq = B.anims[k]; w.fx.push({ bank: B, seq, x, y, t: 0, dur: seq.reduce((n, f) => n + f[1], 0), scale: 1 }); } }
// THE CAR'S SHIELD: while you drive, every blow lands on the car, never on you: a big shield (five times your max HP) that
// refills after 3 s without a hit. Break it and the car explodes (CRASH!): you're thrown out, back on foot and open to
// blows again, and the car turns up again by your house, mended. game.vehShield = { hp, max, hitAt, broken }
function vehShield(game, p) { const max = Math.round((p.maxHp || 100) * VEH.shield.mul), S = p.coop2 ? (p.vShieldS || (p.vShieldS = { hp: max, max, hitAt: 0, broken: false })) : game.vehShield || (game.vehShield = { hp: max, max, hitAt: 0, broken: false });   /* (Player 2's car has its own: net.js) */ if (S.max !== max) { S.hp = Math.min(max, S.hp * max / S.max); S.max = max; } return S; }
function vehShieldHit(world, p, dmg) {
  const game = window.GAME; if (!game || !p.driving || world !== game.world) return dmg; const S = vehShield(game, p);
  S.hp -= dmg; S.hitAt = performance.now(); floatText(world, p.x, p.y - 34, `-${Math.round(dmg)} SHIELD`, '#8fd8ff', 8);
  if (S.hp <= 0) {   // wrecked
    vehCrashFx(world, p.x, p.y - 12); world.shake = Math.max(world.shake || 0, 10); world.flash = { t: 0, dur: 220, col: '#ffd8a0' };   // it explodes
    for (let i = 0; i < 18; i++) world.particles.push({ x: p.x + rand(-12, 12), y: p.y - rand(4, 20), vx: rand(-60, 60), vy: rand(-80, -20), t: 0, life: rand(600, 1200), col: i % 3 ? '#6a6660' : '#3a3632', size: rand(3, 6), puff: true });
    if (p.coop2) p.driving = null; else { p.driving = game.vehOn = null; game.vehPark = null; } p.vStun = 0; S.hp = S.max; S.broken = false;   // ...and the car turns up again by your house, mended
    const q = findOpen(world, p.x + 24, p.y + 14); p.x = q.x; p.y = q.y;
    game.toast('Your car exploded! It is back by your house', '#ff9a7a');
  }
  return 0;
}
function vehShieldTick(game, w, dt) {
  const p = w.player; if (!p) return; const S = vehShield(game, p);
  if (performance.now() - S.hitAt > VEH.shield.wait && S.hp < S.max) S.hp = Math.min(S.max, S.hp + S.max * VEH.shield.regen * dt / 1000);
  if (S.broken && S.hp >= S.max) { S.broken = false; game.toast('Your car is mended and ready to drive', '#8fd8ff'); }
}
function drawVehShieldBar(x, y, S, now) {
  const w = 40, k = S.max ? S.hp / S.max : 0;
  ctx.fillStyle = 'rgba(8,10,20,0.8)'; ctx.fillRect(Math.round(x - w / 2) - 1, Math.round(y) - 1, w + 2, 4);
  ctx.fillStyle = S.broken ? '#ff6a5a' : now - S.hitAt < 200 ? '#ffffff' : '#8fd8ff'; ctx.fillRect(Math.round(x - w / 2), Math.round(y), Math.round(w * k), 2);
}
// PARKED: your car waits beside your house (the home point's door, or Hearthvale's), facing the street; walk up and press
// Enter (or 9) to get in. Step out (9) anywhere and it stays parked right there, until a new trip puts it back by the house.
// You can drive anywhere outdoors, in towns too; never indoors, in a black hole or a rift (there it parks at the door).
const VEH_PARK = { dx: -54, dy: 26, reach: 34, dir: 3 };
const canDrive = (w, p) => !!(w && p && w.overworld && !w.interior && !w.cave && !w.rift);
// THE CAR'S HOUSE: pr.garage.at is the house the car waits by: an outpost's index, 'hv' for Hearthvale, or unset to follow
// your home point (towns.js). Chosen in the HOME menu (T), where it can be sent to any house you own.
function vehHouse(pr) {
  const at = garageOf(pr).at;
  if (at === 'hv') return null;
  if (at != null && typeof ownsTownHome === 'function' && ownsTownHome(pr, at) && OUTPOSTS[at]) return at;
  return typeof homePointOf === 'function' ? homePointOf(pr) : null;
}
function vehHomeSpot(w, pr) {
  const i = vehHouse(pr); if (w._vehHome && w._vehHomeAt === i) return w._vehHome;   // (worked out again once the car is sent elsewhere)
  const D = i != null ? OUTPOSTS[i].door : { x: HOME_DOOR.x + TOWN_OX, y: HOME_DOOR.y + TOWN_OY };
  const q = findOpen(w, D.x + VEH_PARK.dx, D.y + VEH_PARK.dy); w._vehHomeAt = i; return (w._vehHome = { x: q.x, y: q.y, dir: VEH_PARK.dir });
}
// where the car is now: where you left it in this world, or by the house
function vehParked(game, w) {
  const pr = game.profile, G = pr && garageOf(pr); if (!G || !G.cur || !G.owned[G.cur] || !w || !w.overworld || w.interior) return null;
  if (w.player && w.player.driving) return null;
  const P = game.vehPark; return P && P.w === w ? P : vehHomeSpot(w, pr);
}
function vehGetIn(game, w, p, at) {
  const G = garageOf(game.profile), S = vehShield(game, p);
  if (S.broken) { game.toast(`Your car is wrecked: mending ${Math.floor(S.hp / S.max * 100)}%`, '#ff9a7a'); return; }
  p.x = at.x; p.y = at.y; p.vx = p.vy = 0; p.driving = game.vehOn = G.cur; p.vDir = at.dir ?? 2; p.vStun = 0; p.vPrev = null; p.vSpd = 0; p.vAng = null; p.vThrottle = 0; game.vehPark = null;
  game.toast(`${vehModel(G.cur).name}: ×${VEH.speed} speed · 9 to get out · attack: horn`, '#8fd8ff');
}
function vehToggle(game, w, p) {
  const pr = game.profile, G = garageOf(pr);
  if (p.driving) { p.driving = game.vehOn = null; game.vehPark = { w, x: p.x, y: p.y, dir: p.vDir ?? 2 }; game.toast('You park and step out', '#c9c1a8'); return; }
  if (!G.cur || !G.owned[G.cur]) { game.toast('No vehicle yet: unlock one on the Farm Board (VEHICLES tab)', '#ff9a8a'); return; }
  const at = vehParked(game, w);
  if (!at || !canDrive(w, p)) { game.toast('You can only drive outdoors', '#c9c1a8'); return; }
  if (Math.hypot(at.x - p.x, at.y - p.y) > VEH_PARK.reach + 10) {   // CALL THE CAR (2026-11-06): far from it, it rolls up beside you
    const q = findOpen(w, p.x, p.y);
    for (let i = 0; i < 10; i++) w.particles.push({ x: q.x + rand(-14, 14), y: q.y + rand(-3, 3), vx: rand(-40, 40), vy: rand(-26, -6), t: 0, life: rand(300, 600), col: '#d8c8a8', size: rand(2, 4), puff: true });
    vehGetIn(game, w, p, { x: q.x, y: q.y, dir: [6, 0, 2, 4][p.dir | 0] ?? 0 });   // (facing the way you were: hero dir 0 up, 1 right, 2 down, 3 left)
    return;
  }
  vehGetIn(game, w, p, at);
}
// Enter beside the parked car (main.js)
function vehParkedInteract(game, w) {
  const p = w.player, at = vehParked(game, w); if (!p || !at || Math.hypot(at.x - p.x, at.y - p.y) > VEH_PARK.reach) return false;
  vehGetIn(game, w, p, at); return true;
}
// the parked car in the world, depth-sorted with everyone (world.js), with a prompt when you're beside it
function drawParkedCar(w, now, items) {
  const game = window.GAME; if (!game || !game.profile) return; const at = vehParked(game, w); if (!at) return;
  const p = w.player; if (Math.abs(at.x - p.x) > 420 || Math.abs(at.y - p.y) > 300) return;
  const G = garageOf(game.profile), V = vehModel(G.cur); if (!V) return;
  items.push({ y: at.y, draw: () => {
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(at.x, at.y + 2, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
    drawVehicleSprite(V, G.paint[V.id], G.tint[V.id], at.dir ?? 2, false, at.x, at.y + VEH.foot, now);
    const S = vehShield(game, p);
    if (S.broken || S.hp < S.max) drawVehShieldBar(at.x, at.y - 44, S, now);
    if (S.broken) for (let i = 0; i < 3; i++) { const k = ((now / 600) + i / 3) % 1; ctx.fillStyle = `rgba(70,66,62,${0.55 * (1 - k)})`; ctx.beginPath(); ctx.arc(at.x + (i - 1) * 7, at.y - 24 - k * 22, 3 + k * 5, 0, Math.PI * 2); ctx.fill(); }   // smoking wreck
    if (Math.hypot(at.x - p.x, at.y - p.y) < VEH_PARK.reach) text(S.broken ? `Wrecked · mending ${Math.floor(S.hp / S.max * 100)}%` : `Enter: Drive the ${V.name}`, at.x, at.y + 14, S.broken ? '#ff9a7a' : '#8fd8ff', 7);
  } });
}
// an analog stick's real tilt, when one is held (a gamepad's left stick, or the touch joystick): the keys it presses only give
// eight directions at full tilt, so the car reads the stick itself to steer at any angle and to go slower at part tilt
function vehStick() {
  try { const L = navigator.getGamepads ? navigator.getGamepads() : [], g = [...(L || [])].find(q => q && q.connected); if (g) { const x = g.axes[0] || 0, y = g.axes[1] || 0; if (Math.hypot(x, y) > 0.25) return { x, y }; } } catch (e) {}
  return typeof TOUCH !== 'undefined' && TOUCH.vec ? TOUCH.vec : null;
}
const vehAngDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
// the car's speed follows its throttle (combat.js speedOf already gives the x3 for driving)
{ const so = speedOf; speedOf = a => { const s = so(a); return a.driving && a.vThrottle != null ? s * Math.max(VEH.drive.minMul, a.vThrottle) : s; }; }
// each world frame (main.js): the key and the chip, parking when you leave the Wilds, and no fighting at the wheel
function vehicleInput(game, w, inp) {
  const p = w.player; if (!p) return inp;
  const B = VEH.chip, show = !!p.driving;
  if (hit(VEH.key) || (show && clicked(B.x, B.y, B.w, B.h))) vehToggle(game, w, p);
  if (game.vehOn && !p.driving) p.driving = game.vehOn;   // (the hero is sometimes rebuilt: still at the wheel)
  if (p.driving && !canDrive(w, p)) { p.driving = game.vehOn = null; game.toast('You park and step out', '#c9c1a8'); }
  if (!p.driving) return inp;
  p.vFroze = w.hitStop > 0;   // (the step about to run is frozen: no crash check after it)
  // (2026-11-20, the user: "movements arnt that good it glides": TIGHT ARCADE handling: full speed in ~0.12 s, stops in ~0.11 s when you let go,
  // turns snap round (30-40 rad/s) and the grip is total, so no drift; the earlier soft-car numbers are below for the record)
  // (2026-11-07, user: hard to handle and goes too fast: top speed x3 to x2.2, accel 1.4 to 0.85 (about 1.2 s to full), turns 4.2 / 9 to 3.2 / 6.5 rad/s, grip at speed 3.4 to 6.5 so it slides far less, coasting 0.8 to 1.0)
  // HANDLING (2026-11-06): the car has its own heading (vAng), the way it is actually travelling (vVel) and a throttle (0-1).
  // Holding a direction speeds it up over about 0.7 s and turns it smoothly toward that way (slower turns at speed); letting
  // go coasts to a stop; pulling the opposite way brakes first. At speed the travel lags the heading on a sharp turn: a
  // little drift. The game moves the hero along vVel; speedOf (below) scales the car's speed by the throttle.
  return vehHandle(p, inp, vehStick());
}
// the handling itself, for any car: yours (with an analog stick, st) and, on the host, a co-op friend's (net.js netGuestCar)
function vehHandle(p, inp, st) {
  const D = VEH.drive, t = performance.now(), sec = Math.min(50, t - (p.vT || t)) / 1000; p.vT = t;
  if (p.vAng == null) { const v = VEH_DIRVEC[p.vDir ?? 2]; p.vAng = p.vVel = Math.atan2(v[1], v[0]); p.vThrottle = 0; }
  const stalled = p.vStun > 0, mx = st ? st.x : inp.mx || 0, my = st ? st.y : inp.my || 0, want = !stalled && Math.hypot(mx, my) > 0.3;   // (an analog stick steers to any angle)
  if (stalled) p.vThrottle = 0;
  else if (want) {
    const [qx, qy] = vehAxis(mx, my, p.vAng), target = Math.atan2(qy, qx), diff = vehAngDiff(target, p.vAng);
    if (Math.abs(diff) > 2.4 && p.vThrottle > 0.08) p.vThrottle = Math.max(0, p.vThrottle - D.brake * sec);   // the other way: brake first
    else {
      if (p.vThrottle <= 0.08 && Math.abs(diff) > 2.4) p.vAng = p.vVel = target;   // (from a standstill it simply turns round)
      const rate = D.turnSlow + (D.turn - D.turnSlow) * p.vThrottle; p.vAng += clamp(diff, -rate * sec, rate * sec);
      const cap = Math.min(1, Math.hypot(mx, my));   // (a stick tilted part way drives slower: gamepad, touch; keys always give 1)
      p.vThrottle = p.vThrottle > cap ? Math.max(cap, p.vThrottle - D.coast * sec) : Math.min(cap, p.vThrottle + D.accel * sec);
    }
  } else p.vThrottle = Math.max(0, p.vThrottle - D.coast * sec);
  const grip = D.grip + (D.gripFast - D.grip) * p.vThrottle; p.vVel += clamp(vehAngDiff(p.vAng, p.vVel), -grip * sec, grip * sec);
  // once a turn is all but done, settle exactly on the axis so the car never creeps along at a slant
  { const sq = Math.round(p.vAng / (Math.PI / 2)) * (Math.PI / 2); if (Math.abs(vehAngDiff(sq, p.vAng)) < 0.12) p.vAng = sq; if (Math.abs(vehAngDiff(p.vAng, p.vVel)) < 0.12) p.vVel = p.vAng; }
  p.vDrift = vehAngDiff(p.vAng, p.vVel); p.vDir = vehDirOf(Math.cos(p.vAng), Math.sin(p.vAng));   // (the sprite shows the nearest of its four views)
  const go = p.vThrottle > 0.03;
  p.vWant = go && p.vThrottle > 0.3 ? { x: Math.cos(p.vVel), y: Math.sin(p.vVel) } : null;
  return { ...inp, mx: go ? Math.cos(p.vVel) : 0, my: go ? Math.sin(p.vVel) : 0, atk: false, spell: [false, false, false], fusion: false, layer: false, dash: false, block: false };
}
// after each step (main.js): a car at full speed that stops dead has hit something: CRASH. Zenonia's own CRASH! burst goes
// off at the front (the battle effects' combo crash), smoke rolls up, the screen jolts, the car bounces back a little and stalls for a moment, rattling.
function vehicleAfter(game, w, dt) {
  const p = w.player; if (!p) return;
  vehRiders(w, p);
  if (!p.driving) { p.vPrev = null; return; }
  const prev = p.vPrev; p.vPrev = { x: p.x, y: p.y };
  if (p.vStun > 0) { p.vStun -= dt; p.vSpd = 0; return; }
  if (!prev || dt <= 0) return;
  const now = Math.hypot(p.x - prev.x, p.y - prev.y) / dt * 1000, expect = speedOf(p), was = p.vSpd || 0, T = p.vThrottle || 0;
  p.vSpd = was * 0.6 + now * 0.4;
  if (Math.abs(p.vDrift || 0) > 0.35 && T > 0.5 && Math.random() < 0.5) { const b = VEH_DIRVEC[p.vDir ?? 2]; w.particles.push({ x: p.x - b[0] * 16 + rand(-5, 5), y: p.y + rand(-2, 2), vx: rand(-15, 15), vy: rand(-14, -4), t: 0, life: 380, col: vehGround(w, p.x).dust, size: 2.6, puff: true }); }   // drift dust
  const sm = p.vWant && T > VEH.smash.fast ? vehSmash(w, p) : false;
  const headOn = Math.abs(p.vDrift || 0) < 0.5;
  if (sm === 'crash') { if (T > VEH.crash.fast && headOn) vehCrash(game, w, p); else vehBump(game, w, p); return; }   // a chest, a giant tree: CRASH flat out, else a bump
  if (sm === true) return;   // ploughed through something: no crash
  if (p.vFroze || w.hitStop > 0) { p.vSpd = was; return; }   // (a freeze-frame is not a dead stop)
  if (p.vWant && was > expect * 0.6 && now < expect * VEH.crash.dead) { if (T > VEH.crash.fast && headOn) vehCrash(game, w, p); else if (T > 0.35) vehBump(game, w, p); }
}
// RIDERS: your partner and pets climb in with you: hidden, safe, carried along; they hop out where you get out
function vehRiders(w, p) {
  for (const a of w.actors) {
    if (!a.ally || !a.owner || a.owner.kind !== 'player' || a === p) continue;   // (the owner can be an older copy of the hero, rebuilt since)
    if (p.driving) { a.riding = true; a.x = p.x; a.y = p.y; a.vx = a.vy = 0; a.invuln = Math.max(a.invuln || 0, 200); a.state = a.state === 'dead' ? a.state : 'free'; }
    else if (a.riding) { a.riding = false; const q = findOpen(w, p.x + (a.heroPartner ? -20 : 18), p.y + 10); a.x = q.x; a.y = q.y; }
  }
}
// SMASHING: at speed the car ploughs through what stands in front of it: crates, boulders, bushes, lamp posts, small trees
// and rocks burst apart (crates drop their loot as if you'd broken them). Giant trees, chests, walls, cliffs and water don't
// give: those still CRASH.
// what a car can never break: tents and huts people live in, wells, and whatever leads somewhere (a door)
const vehUnbreakable = o => (typeof TENT !== 'undefined' && TENT.banks[`${o.bank}:${o.fi}`] != null) || (typeof WELLS !== 'undefined' && o.bank === WELLS.bank) || o.door || o.portal || o.landmark;
// a smashed rock or tree often stood on map tiles marked solid under it: clear those too, or an invisible wall stays where it was
// (water never: rivers stay rivers)
function vehClearUnder(w, b) {
  const M = w.map; if (!M || !M.solid) return;
  for (let ty = Math.floor(b.y / T); ty <= Math.floor((b.y + b.h - 1) / T); ty++) for (let tx = Math.floor(b.x / T); tx <= Math.floor((b.x + b.w - 1) / T); tx++) {
    if (tx < 0 || ty < 0 || tx >= M.w || ty >= M.h || inRiverAt(tx * T + 8, ty * T + 8)) continue;
    const i = ty * M.w + tx; M.solid[i] = 0; if (M.reach) M.reach[i] = 1;
  }
}
function vehSmash(w, p) {
  const v = VEH_DIRVEC[p.vDir ?? 2], R = { x: p.x + v[0] * 16 - 15, y: p.y + v[1] * 10 - 9, w: 30, h: 16 }; let hit = 0;
  for (let i = w.objects.length - 1; i >= 0; i--) {
    const o = w.objects[i], b = o.box; if (!b) continue;
    if (b.x > R.x + R.w || b.x + b.w < R.x || b.y > R.y + R.h || b.y + b.h < R.y) continue;
    if (o.chest || o.hoard || o.mimic || o.sideCache || o.edgeTree || (typeof GIANT_TREE === 'function' && GIANT_TREE(o)) || vehUnbreakable(o)) return 'crash';   // these don't give
    hit++;
    if (o.breakable) { breakCrate(w, o); continue; }
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2, tree = (o.autoSolid && b.h > 14), cols = tree ? ['#3a7a34', '#5aa048', '#6a4424'] : ['#8a8478', '#5e5a50', '#b8b0a0'];
    for (let k = 0; k < 16; k++) { const an = rand(0, Math.PI * 2), sp = rand(50, 150); w.particles.push({ x: cx, y: cy, vx: Math.cos(an) * sp + v[0] * 60, vy: Math.sin(an) * sp * 0.6 - 40, t: 0, life: rand(300, 650), col: cols[k % 3], size: rand(2, 4), drag: 0.9 }); }
    w.objects.splice(i, 1); vehClearUnder(w, b);
  }
  if (hit) { w.shake = Math.max(w.shake || 0, 4); w.hitStop = Math.max(w.hitStop || 0, 40); p.vSpd = speedOf(p); if (typeof SFX !== 'undefined' && SFX.hit) SFX.hit(); }
  return hit > 0;
}
// a BUMP (anything short of a flat-out head-on hit): the car glances off. It tries to slide round the thing, sideways toward
// whichever side is open, and slows; boxed in, it just slows right down. No stall, a tiny jolt, a puff of dust.
function vehBump(game, w, p) {
  const a = p.vVel, cx = Math.cos(a), cy = Math.sin(a), px = -cy, py = cx;
  w.particles.push({ x: p.x + cx * 18, y: p.y - 6 + cy * 8, vx: -cx * 30, vy: -20, t: 0, life: 420, col: '#b8b0a0', size: 3.2, puff: true });
  w.shake = Math.max(w.shake || 0, 1.5);
  for (const sgn of Math.random() < 0.5 ? [1, -1] : [-1, 1]) {
    if (!w.blocked(p.x + cx * 8 + px * sgn * 14, p.y + cy * 8 + py * sgn * 14, p)) { p.vVel = p.vAng = a + sgn * 0.75; p.vThrottle = Math.min(p.vThrottle, 0.55); p.vPrev = null; return; }
  }
  p.vThrottle = Math.min(p.vThrottle, 0.2); p.vPrev = null;
}
function vehCrash(game, w, p) {
  const C = VEH.crash, n = Math.hypot(p.vWant.x, p.vWant.y) || 1, dx = p.vWant.x / n, dy = p.vWant.y / n, hx = p.x + dx * 20, hy = p.y - 10 + dy * 10;
  vehCrashFx(w, hx, hy);
  for (let i = 0; i < 12; i++) w.particles.push({ x: hx + rand(-6, 6), y: hy + rand(-4, 4), vx: -dx * rand(20, 70) + rand(-30, 30), vy: rand(-60, -20), t: 0, life: rand(500, 1000), col: i % 3 ? '#7a7670' : '#4a4640', size: rand(3, 5), puff: true });
  w.shake = Math.max(w.shake || 0, C.shake); w.hitStop = Math.max(w.hitStop || 0, 90);
  const back = findOpen(w, p.x - dx * C.bounce, p.y - dy * C.bounce * 0.6); p.x = back.x; p.y = back.y; p.vx = p.vy = 0;
  p.vStun = C.stun; p.vSpd = 0; p.vPrev = null; p.vThrottle = 0;
  if (typeof SFX !== 'undefined' && SFX.hit) SFX.hit(true);
}
function drawVehicleChip(game, now) {
  const w = game.world, p = w && w.player, pr = game.profile; if (!p || !pr || game.menu) return; const G = garageOf(pr);
  if (!p.driving) return;   // (to get in, walk to the car)
  const B = VEH.chip, on = true, V = vehModel(p.driving);
  ctx.fillStyle = on ? 'rgba(40,90,130,0.9)' : 'rgba(18,14,30,0.86)'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill(); ctx.strokeStyle = on ? '#8fd8ff' : '#5a6478'; ctx.lineWidth = 0.9; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 4); ctx.stroke();
  text(on ? `9: Get out · ×${VEH.speed}` : `9: Drive ${V ? V.name : ''}`, B.x + B.w / 2, B.y + B.h / 2 + 0.5, on ? '#ffffff' : '#c8d0e0', 6.5);
}

// ---- the Farm Board's VEHICLES tab (farmboard.js): the garage on the right, the chosen one's paint shop on the left
const vehRow = i => ({ x: PU_R.x + 12, y: PU_R.y + 32 + i * 45, w: PU_R.w - 24, h: 41 });
const vehPaintBtn = s => ({ x: s < 0 ? PU_L.x + 14 : PU_L.x + PU_L.w - 32, y: PU_L.y + 168, w: 18, h: 16 });
const vehTintBtn = i => ({ x: PU_L.x + 14 + i * 22.5, y: PU_L.y + 204, w: 19, h: 14 });
function vehAct(game, m) {
  const pr = game.profile, G = garageOf(pr), V = VEHICLE_MODELS[m.cur];
  if (!G.owned[V.id]) {
    if ((pr.gold || 0) < V.price) { game.toast(`The ${V.name} costs ${fmtG(V.price)}`, '#ff8a8a'); return; }
    pr.gold -= V.price; G.owned[V.id] = true; G.cur = V.id; game.toast(`${V.name} unlocked! Press 9 in the Wilds to drive it`, '#8fd8ff'); game.save(); return;
  }
  G.cur = V.id; game.toast(`${V.name} is ready · 9 in the Wilds to drive`, '#8fd8ff'); game.save();
  const p = game.world && game.world.player; if (p && p.driving) p.driving = V.id;
}
function vehCustom(game, m, k) {
  const pr = game.profile, G = garageOf(pr), V = VEHICLE_MODELS[m.cur]; if (!V || !G.owned[V.id]) return;
  const paint = d => { G.paint[V.id] = ((G.paint[V.id] || 0) + d + V.paints.length) % V.paints.length; game.save(); };
  const tint = n => { G.tint[V.id] = n; game.save(); };
  if (k.l || hit('KeyZ')) paint(-1); if (k.r || hit('KeyX')) paint(1);
  for (const s of [-1, 1]) { const B = vehPaintBtn(s); if (clicked(B.x, B.y, B.w, B.h)) paint(s); }
  if (hit('KeyC')) tint(((G.tint[V.id] || 0) + 1) % VEH.tints);
  for (let i = 0; i < VEH.tints; i++) { const B = vehTintBtn(i); if (clicked(B.x, B.y, B.w, B.h)) tint(i); }
}
function drawVehicleTab(game, m, now) {
  const pr = game.profile, G = garageOf(pr), V = VEHICLE_MODELS[m.cur] || VEHICLE_MODELS[0], own = !!G.owned[V.id], cx = PU_L.x + PU_L.w / 2;
  // left page: the chosen one on a stretch of road, turning to show both sides, and its paint shop
  const A = { x: PU_L.x + 8, y: PU_L.y + 8, w: PU_L.w - 16, h: 120 };
  ctx.save(); rrect(ctx, A.x, A.y, A.w, A.h, 5); ctx.clip();
  const sky = ctx.createLinearGradient(0, A.y, 0, A.y + A.h); sky.addColorStop(0, '#6ab8e0'); sky.addColorStop(0.55, '#d8eeb0'); sky.addColorStop(0.56, '#5aa048'); sky.addColorStop(1, '#3a7a34'); ctx.fillStyle = sky; ctx.fillRect(A.x, A.y, A.w, A.h);
  ctx.fillStyle = '#8a7a62'; ctx.fillRect(A.x, A.y + 82, A.w, 26); ctx.fillStyle = '#f0e6c0'; for (let x = A.x + ((-now / 20) % 24); x < A.x + A.w; x += 24) ctx.fillRect(x, A.y + 94, 12, 2);   // the road, rolling by
  ctx.globalAlpha = own ? 1 : 0.45; drawVehicleSprite(V, G.paint[V.id], G.tint[V.id], [2, 0, 6, 4][Math.floor(now / 1100) % 4], true, cx, A.y + 108, now, 2); ctx.globalAlpha = 1;   // (a slow turn through its four directions, at a whole 2x so the pixels stay crisp)
  ctx.restore(); ctx.strokeStyle = goldFrameGrad(A.y, A.h); ctx.lineWidth = 1.2; rrect(ctx, A.x + 0.6, A.y + 0.6, A.w - 1.2, A.h - 1.2, 5); ctx.stroke();
  goldTitle(V.name.toUpperCase(), cx, PU_L.y + 140, 12, now); petInk(V.desc, cx, PU_L.y + 154, '#c8d0e0', 6.5, 'center', false);
  if (own) {
    const P = V.paints[(G.paint[V.id] || 0) % V.paints.length];
    for (const s of [-1, 1]) { const B = vehPaintBtn(s); ctx.fillStyle = '#2a3142'; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill(); text(s < 0 ? '◀' : '▶', B.x + B.w / 2, B.y + B.h / 2, '#ffd860', 8); }
    petInk(`PAINT · ${P.name}`, cx, PU_L.y + 176, '#ffd27a', 8, 'center'); petInk(`${(G.paint[V.id] || 0) + 1} / ${V.paints.length}   ← → or Z / X`, cx, PU_L.y + 190, '#9aa4b8', 6.5, 'center', false);
    for (let i = 0; i < VEH.tints; i++) { const B = vehTintBtn(i), on = (G.tint[V.id] || 0) === i; ctx.fillStyle = vehTintCss(i); rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill(); if (!i) text('—', B.x + B.w / 2, B.y + B.h / 2, '#ffffff', 7); ctx.strokeStyle = on ? '#ffffff' : 'rgba(0,0,0,0.6)'; ctx.lineWidth = on ? 1.6 : 0.8; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 3); ctx.stroke(); }
    petInk('TINT · click a colour or C', cx, PU_L.y + 228, '#9aa4b8', 6.5, 'center', false);
    popupButton({ x: cx - 70, y: PU_L.y + 240, w: 140, h: 20, label: G.cur === V.id ? 'READY TO DRIVE ✓' : 'DRIVE THIS ONE [Enter]', primary: G.cur !== V.id, col: '#8fd8ff' }, now);
  } else {
    petInk('Unlock it to paint it and drive it', cx, PU_L.y + 182, '#9aa4b8', 7, 'center', false);
    popupButton({ x: cx - 70, y: PU_L.y + 200, w: 140, h: 22, label: `UNLOCK · ${fmtG(V.price)}`, primary: (pr.gold || 0) >= V.price, col: '#ffd23f' }, now);
  }
  petInk('Tab: next page · Esc: close', cx, PU_L.y + PU_L.h - 12, '#9aa4b8', 7.5, 'center', false);
  // right page: the garage
  partnerHeading('THE GARAGE', PU_R.y + 16, now);
  VEHICLE_MODELS.forEach((V2, i) => {
    const R = vehRow(i), on = m.cur === i, has = !!G.owned[V2.id], cur = G.cur === V2.id;
    fbCard(R, on, cur ? '#8fd8ff' : has ? '#8fffb0' : '#3a4256');
    ctx.save(); ctx.beginPath(); ctx.rect(R.x + 4, R.y + 2, 74, R.h - 4); ctx.clip(); if (!has) ctx.globalAlpha = 0.5; drawVehicleSprite(V2, G.paint[V2.id], G.tint[V2.id], 0, on, R.x + 40, R.y + R.h - 1, now, 1); ctx.restore();
    petInk(V2.name, R.x + 84, R.y + 15, on ? '#ffffff' : '#e0e6f0', 9, 'left'); petInk(V2.desc, R.x + 84, R.y + 30, '#9aa4b8', 6.5, 'left', false);
    text(cur ? 'DRIVING' : has ? 'OWNED' : fmtG(V2.price), R.x + R.w - 10, R.y + 15, cur ? '#8fd8ff' : has ? '#8fffb0' : '#ffd23f', 8, 'right');
  });
  petInk(`×${VEH.speed} speed in the Wilds · 9 to get in and out`, PU_R.x + PU_R.w / 2, PU_R.y + 278 - 10, '#9aa4b8', 7, 'center', false);
}
// LOOK-AHEAD CAMERA (2026-11-06): at three times walking speed you met things before you could see them. While you drive,
// the view eases ahead the way the car is travelling, more the faster it goes (up to VEH_LOOK.x / .y at full throttle), and
// eases back to centre when you slow, stop or step out. Only for the camera on your own hero (co-op's shared view is untouched).
const VEH_LOOK = { x: 60, y: 36, ease: 1.8 };   // (2026-11-07: a little less look-ahead and a slower glide, to match the calmer car)
{
  const cf = cameraFor;
  cameraFor = (world, target) => {
    const p = world && world.player; if (!p || target !== p) return cf(world, target);
    const t = performance.now(), sec = Math.min(0.05, (t - (p.vLookT || t)) / 1000); p.vLookT = t;
    const L = p.vLookOff || (p.vLookOff = { x: 0, y: 0 }), th = p.driving ? (p.vThrottle || 0) : 0;
    const gx = th ? Math.cos(p.vVel || 0) * VEH_LOOK.x * th : 0, gy = th ? Math.sin(p.vVel || 0) * VEH_LOOK.y * th : 0, k = 1 - Math.exp(-VEH_LOOK.ease * sec);
    L.x += (gx - L.x) * k; L.y += (gy - L.y) * k;
    if (!p.driving && Math.abs(L.x) < 0.3 && Math.abs(L.y) < 0.3) { L.x = L.y = 0; return cf(world, target); }
    return cf(world, { x: p.x + L.x, y: p.y + L.y });
  };
}
// HEADLIGHTS (2026-11-06): after dark (daynight.js nightK) the car throws two soft warm beams ahead the way it faces, and its
// lamps glow; they fade in through dusk and out at dawn. Drawn over the night veil as gentle added light, so they show in
// photos too. Only outdoors (the night veil is too).
const VEH_LIGHT = { len: 92, spread: 0.2, gap: 7, beam: 0.22, lamp: 0.55 };
// TAIL LIGHTS (2026-11-06): two small red lamps at the back. They glow brighter while the car slows (letting go or braking),
// faintly at night the rest of the time; in daylight they only show while slowing. Easing in and out, never flashing.
const VEH_TAIL = { gap: 6, back: 14, night: 0.3, brake: 0.6, r: 4, ease: 8 };
function drawTailLights(w, cam, p, k, Z, dx, dy, px, py) {
  const T = p.vThrottle || 0, slowing = T < (p.vTailT ?? T) - 0.0005 && T > 0.02 ? 1 : 0; p.vTailT = T;
  const t = performance.now(), sec = Math.min(50, t - (p.vTailAt || t)) / 1000; p.vTailAt = t;
  p.vTailB = (p.vTailB || 0) + (slowing - (p.vTailB || 0)) * (1 - Math.exp(-VEH_TAIL.ease * sec));
  const al = VEH_TAIL.night * k + VEH_TAIL.brake * p.vTailB; if (al < 0.02 || dy > 0.4) return;   // (facing you, the back is hidden)
  const bx = (p.x - dx * VEH_TAIL.back - cam.x) * Z, by = (p.y - 6 - dy * 8 - cam.y) * Z, R = VEH_TAIL.r * Z / 1.5;
  for (const s of [-1, 1]) {
    const ox = bx + px * s * VEH_TAIL.gap * Z / 1.5, oy = by + py * s * VEH_TAIL.gap * Z / 1.5, rg = ctx.createRadialGradient(ox, oy, 0, ox, oy, R);
    rg.addColorStop(0, `rgba(255,90,80,${Math.min(0.85, al)})`); rg.addColorStop(1, 'rgba(255,60,60,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(ox, oy, R, 0, Math.PI * 2); ctx.fill();
  }
}
// every car on screen gets its lights: yours, and a friend's in co-op (their throttle isn't sent, so their tail lights only
// glow at night, without the brake glow)
function drawHeadlights(w, cam, now) {
  if (!w || w.interior || w.cave || !window.GAME || !GAME.profile) return;
  const k = nightK(GAME.profile);
  for (const a of w.actors || []) if (a && a.kind === 'player' && a.driving && !a.dead && !a.away) drawCarLights(w, cam, a, k);
  if (w.player && w.player.driving && !(w.actors || []).includes(w.player)) drawCarLights(w, cam, w.player, k);
}
function drawCarLights(w, cam, p, k) {
  const Z = w.zoom || ZOOM, L = VEH_LIGHT, a = p.vAng ?? Math.atan2(VEH_DIRVEC[p.vDir ?? 2][1], VEH_DIRVEC[p.vDir ?? 2][0]);
  let dx = Math.cos(a), dy = Math.sin(a) * 0.62; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;   // (the ground is seen at a slant)
  const px = -dy, py = dx, fx = (p.x + dx * 15 - cam.x) * Z, fy = (p.y - 7 + dy * 9 - cam.y) * Z;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  drawTailLights(w, cam, p, k, Z, dx, dy, px, py);
  if (k <= 0.05) { ctx.restore(); return; }
  for (const s of [-1, 1]) {
    const ox = fx + px * s * L.gap * Z / 1.5, oy = fy + py * s * L.gap * Z / 1.5, len = L.len * Z / 1.5, wid = len * L.spread;
    const ex = ox + dx * len, ey = oy + dy * len, g = ctx.createLinearGradient(ox, oy, ex, ey);
    g.addColorStop(0, `rgba(255,236,190,${L.beam * k})`); g.addColorStop(1, 'rgba(255,236,190,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ex + px * wid, ey + py * wid); ctx.lineTo(ex - px * wid, ey - py * wid); ctx.closePath(); ctx.fill();
    const rg = ctx.createRadialGradient(ox, oy, 0, ox, oy, 5); rg.addColorStop(0, `rgba(255,248,220,${L.lamp * k})`); rg.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(ox, oy, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
{
  const dn = drawDayNight;
  drawDayNight = (w, cam, now) => { const r = dn(w, cam, now); try { drawHeadlights(w, cam, now); } catch (e) {} return r; };
}
// (the engine hum and the get-in / get-out chimes live in vehsound.js, loaded after main.js)
// TYRE TRACKS (2026-11-06): while you drive, the back wheels leave faint marks on the ground that fade over a few seconds.
// Recorded after each step (a pair every 9 px of travel); drawn with the footstep dust (world.js drawDust), on the ground under
// trees and everyone. The newest VEH_TRACK.max are kept per world.
const VEH_TRACK = { step: 9, life: 5000, max: 260, alpha: 0.28, wheel: 6 };
// THE GROUND (2026-11-07): tracks and dust take the colour of where you drive. Snow in the Frozen Abyss (zone 3) keeps deeper,
// blue-grey ruts a little longer and throws up white powder; the Sunscorch Desert's sand (zone 4) leaves tan tracks and gold
// dust. Everywhere else: brown tracks and pale dust. Outdoors only (towns use the default).
const VEH_GROUND = {
  base:   { track: '58,46,32',   alpha: 0.28, life: 5000, dust: '#d8c8a8', dustRgb: '220,210,190' },
  3:      { track: '96,116,150', alpha: 0.36, life: 8000, dust: '#f4f8ff', dustRgb: '244,248,255' },
  4:      { track: '150,108,58', alpha: 0.32, life: 6000, dust: '#ecd09a', dustRgb: '236,208,154' },
};
function vehGround(w, x) {
  if (!w || !w.overworld || w.interior || (typeof inTown === 'function' && inTown(x))) return VEH_GROUND.base;
  const R = typeof regionAt === 'function' ? regionAt(x) : null;
  return (R && VEH_GROUND[R.zone]) || VEH_GROUND.base;
}
{
  const va = vehicleAfter;
  vehicleAfter = (game, w, dt) => {
    const r = va(game, w, dt), p = w && w.player;
    if (p && p.driving && (p.vThrottle || 0) > 0.15 && !w.interior) {
      const L = p.vTrackAt;
      if (!L || Math.hypot(p.x - L.x, p.y - L.y) >= VEH_TRACK.step) {
        p.vTrackAt = { x: p.x, y: p.y };
        const a = p.vVel || 0, cx = Math.cos(a), cy = Math.sin(a) * 0.62, n = Math.hypot(cx, cy) || 1, bx = p.x - cx / n * 12, by = p.y + 1 - cy / n * 7, t = performance.now();
        const T = w.vTracks || (w.vTracks = []);
        for (const s of [-1, 1]) { const mx = bx - cy / n * s * VEH_TRACK.wheel, my = by + cx / n * s * VEH_TRACK.wheel * 0.62; if (typeof inRiverAt === 'function' && inRiverAt(mx, my)) continue; T.push({ x: mx, y: my, a: Math.atan2(cy, cx), t, g: vehGround(w, mx) }); }   // (none on water: bridges)
        if (T.length > VEH_TRACK.max) T.splice(0, T.length - VEH_TRACK.max);
      }
    } else if (p) p.vTrackAt = null;
    return r;
  };
  const dd = drawDust;
  drawDust = (world, now) => {
    const T = world && world.vTracks;
    if (T && T.length) {
      const t = performance.now(); let drop = 0;
      for (const m of T) {
        const g = m.g || VEH_GROUND.base, k = 1 - (t - m.t) / g.life; if (k <= 0) { if (t - m.t > VEH_GROUND[3].life) drop++; continue; }
        ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.a); ctx.fillStyle = `rgba(${g.track},${g.alpha * k})`; ctx.fillRect(-2.5, -0.9, 5, 1.8); ctx.restore();
      }
      if (drop) T.splice(0, drop);   // (marks are in age order; only those older than the longest life are dropped, so snow ruts keep theirs)
    }
    return dd(world, now);
  };
}
// EXHAUST PUFFS (2026-11-06): small, soft, pale puffs from the back of the car that drift up and fade: a little run of them
// as you pull away (the throttle climbing from low), and now and then one while the engine idles. Not when the car faces
// you (its back is hidden). VEH_PUFF.idle ms between idle puffs, .go between pull-away puffs.
const VEH_PUFF = { idle: 1100, go: 120, upTo: 0.6, life: 700, size: 2.4, col: '#e8e4dc' };
{
  const va = vehicleAfter;
  vehicleAfter = (game, w, dt) => {
    const r = va(game, w, dt), p = w && w.player;
    if (p && p.driving && !w.interior && !(p.vStun > 0)) {
      const T = p.vThrottle || 0, rising = T > (p.vPuffT ?? T) + 0.0005, t = performance.now(); p.vPuffT = T;
      const gap = rising && T < VEH_PUFF.upTo ? VEH_PUFF.go : T < 0.03 ? VEH_PUFF.idle : 0;
      if (gap && t - (p.vPuffAt || 0) >= gap) {
        p.vPuffAt = t;
        const a = p.vAng ?? 0, cx = Math.cos(a), cy = Math.sin(a) * 0.62, n = Math.hypot(cx, cy) || 1;
        if (cy / n <= 0.4) w.particles.push({ x: p.x - cx / n * 17 + rand(-1.5, 1.5), y: p.y - 4 - cy / n * 8, vx: -cx / n * 10 + rand(-4, 4), vy: rand(-16, -9), t: 0, life: VEH_PUFF.life * rand(0.8, 1.2), col: VEH_PUFF.col, size: VEH_PUFF.size * rand(0.85, 1.2), puff: true });
      }
    } else if (p) p.vPuffT = null;
    return r;
  };
}

;
// ==== js/coop.js ====
'use strict';
// CO-OP (local, step 1 toward online co-op): a second hero on the same keyboard, fighting beside you outdoors and in black
// holes and rifts. = brings Player 2 in or sends them home. P2 is a copy of your hero (same class, cards and gear; nothing
// of theirs is saved), moves with the arrow keys and has its own HUD. The camera keeps you both in view; if P2 falls far
// behind they're pulled along, and if they fall they're back on their feet beside you a few seconds later. P2 waits outside
// houses and doors and rejoins when you come back out. Kills, EXP and loot all go to your save.
// While P2 plays, Player 1 keeps WASD (the arrows belong to P2).
const COOP = { key: 'Equal', leash: 260, pull: 520, revive: 4000 };
let COOP1_MAP = null;   // (made on first use: SOLO lives in main.js, which loads last)
const coop1Map = () => COOP1_MAP || (COOP1_MAP = Object.assign({}, SOLO, { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], dash: ['ShiftLeft', 'KeyK'] }));
const COOP2 = { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], atk: ['Slash', 'Numpad0'],
  spell: [['Comma', 'Numpad1'], ['Period', 'Numpad2'], ['Semicolon', 'Numpad3']], fusion: [], fsel: [], dash: ['ShiftRight', 'NumpadDecimal'], block: ['BracketLeft'], layer: ['BracketRight', 'NumpadEnter'],
  labels: [',', '.', ';', '\\', 'RShift', ']', '['] };
const coopOn = game => !!(game && game.coop);
const coopActor = w => w && w.actors.find(a => a.coop2 && !a.netGid && !a.remove);   // (online friends are net.js's)
const coopHere = w => !!(w && !w.interior && (w.overworld || w.cave || w.rift));
function coopToggle(game, w) {
  if (game.coop) { const a = coopActor(w); if (a) a.remove = true; game.coop = null; game.toast('Player 2 heads home', '#c9c1a8'); return; }
  const prof = JSON.parse(JSON.stringify(game.profile)); prof.look = Object.assign({}, prof.look, { name: 'Player 2' });
  game.coop = { profile: prof }; game.toast('Player 2 joins! Arrows move · / attack · , . ; spells · Right Shift dash · ] Layer', '#8fd8ff');
  coopSpawn(game, w);
}
function coopSpawn(game, w) {
  if (!coopOn(game) || !coopHere(w) || coopActor(w) || !w.player) return null;
  const p = w.player, q = findOpen(w, p.x + 24, p.y + 6), a = makePlayerActor(game.coop.profile, p.team, q.x, q.y);
  Object.assign(a, { coop2: true, pvp: 1, marker: '#4ea8ff', label: 'Player 2' }); a.dir = p.dir; w.actors.push(a); return a;
}
// each world frame (main.js): bring P2 into this world, keep them close, stand them back up after a fall, read their pad
function coopInput(game, w, safe, dt) {
  if (hit(COOP.key) && !(game.net && game.net.role === 'host')) coopToggle(game, w);   // (not while hosting online)
  if (!coopOn(game)) return null;
  const a = coopActor(w) || coopSpawn(game, w); if (!a) return null;
  const p = w.player, d = Math.hypot(a.x - p.x, a.y - p.y);
  if (a.dead || a.hp <= 0) {
    a.coopDown = (a.coopDown || 0) + dt;
    if (a.coopDown >= COOP.revive) { const q = findOpen(w, p.x + 20, p.y + 8); Object.assign(a, { x: q.x, y: q.y, dead: false, dying: false, hp: a.maxHp, mp: a.maxMp, state: 'free', coopDown: 0, invuln: 1500 }); setAnim(a, 'idle', true); game.toast('Player 2 is back on their feet', '#8fd8ff'); }
    return NO_INPUT;
  }
  if (d > COOP.pull) { const q = findOpen(w, p.x + 20, p.y + 8); a.x = q.x; a.y = q.y; a.vx = a.vy = 0; }   // left far behind: pulled along
  const inp = readPad(COOP2);
  if (d > COOP.leash) { const dx = a.x - p.x, dy = a.y - p.y; if (Math.sign(inp.mx) === Math.sign(dx)) inp.mx = 0; if (Math.sign(inp.my) === Math.sign(dy)) inp.my = 0; }   // can't wander off screen
  return safe ? { ...inp, atk: false, spell: [false, false, false], fusion: false, layer: false, block: false } : inp;
}
// the camera between you both
const coopCamTarget = w => { const a = coopActor(w), p = w.player; return a && !a.dead ? { x: (a.x + p.x) / 2, y: (a.y + p.y) / 2 } : p; };
function drawCoopHud(game, w, now) {
  const a = coopActor(w); if (!a) return;
  drawHUD(a, 1, now, `Player 2 · ${className(a.cls)}`);
  if (a.dead || a.hp <= 0) text(`Player 2 is down · back in ${Math.ceil((COOP.revive - (a.coopDown || 0)) / 1000)}s`, VW - 90, 76, '#ff9a8a', 7);
  else text('P2: arrows · / attack · , . ; spells · ] Layer · = leave', VW - 8, 76, 'rgba(200,220,255,0.7)', 6, 'right');
}

;
// ==== js/net.js ====
'use strict';
// ONLINE CO-OP: up to four players (the host and three friends). On the public game server (the website and the phone app,
// settings.js srvBase) friends meet from anywhere; on this PC's own server (tools/serve.py relays the messages; start it with
// --lan so the other computers can reach it) friends join from the same home network (H6, 2026-11-27: the words say so). The HOST's game
// runs the world; each GUEST sees it and sends only their keys.
//   HOST   Hub > ONLINE CO-OP > Host: a 4-letter room code. Each friend who joins walks in as Player 2, 3 or 4, driven by the
//          keys they send. Every 60 ms the host sends one SNAPSHOT of everyone near any of the heroes.
//   GUEST  Hub > ONLINE CO-OP > Join + the code: the page reloads into the host's world (same seed, passed in the address,
//          so the guest's own saved world is untouched), then draws the snapshots, smoothing between them, with the camera
//          on their own hero. Their own rewards, gear and cards are saved on their side (never the host's world). Tab: inventory, X: log, Esc leaves.
// REWARDS: every kill counts for everyone there: each guest's game works out its own EXP and moves its own quests, daily
// contracts, story chapter and journey along (with their own rewards); kill gold is shared and loot goes to whoever walks over
// it. Each guest's share rides in every snapshot (numbered, resent until that guest says it has it) and lands in the GUEST'S
// OWN save on their computer.
const NET = { send: 60, poll: 50, hello: 400, inSend: 50, lerp: 0.35, near: { x: 520, y: 340 }, hostEvery: 2000, gone: 5000, stale: 8000, obEvery: 500, maxGuests: 3 };   // (gone: a guest silent this long has left; stale: a host silent this long is not responding)   // (hostEvery: the host's full profile, for drawing their hero, goes out only this often)
// (2026-12-08, invasion audit: every call now gives up after a while, so one request lost when a phone swaps Wi-Fi for mobile
// data can't hold the polling (N.busy) for minutes and freeze the hunt. The frequent calls (keys, snapshots, hellos) give up
// after 8 s; the rest (opening a room, joining) wait 45 s, long enough for the free server to wake up)
// (2026-12-23: 4 s: a request sent into a dead connection held up the ones that would have got through)
const NET_TIMEOUT = { fast: 4000, slow: 45000 };
const netApi = (path, body) => {
  // (2026-12-23: a host's calls carry their room's key, netlink.js HOST KEY)
  if (typeof netKeyed === 'function') path = netKeyed(path);
  // (2026-12-12, invasion lag: a guest's keys and messages go over the fast connection when it is up, netlink.js)
  if (body !== undefined && typeof netWsIn === 'function') { const sent = netWsIn(path, body); if (sent) return sent; }
  const ac = typeof AbortController === 'function' ? new AbortController() : null, ms = /^(in|snap|hello)\?/.test(path) ? NET_TIMEOUT.fast : NET_TIMEOUT.slow;
  const tm = ac ? setTimeout(() => ac.abort(), ms) : 0, opt = body === undefined ? {} : { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) };
  if (ac) opt.signal = ac.signal;
  // (2026-12-13, online stability: every answer and failure is noted, netlink.js netSaw: whether the server is down, a room gone)
  const t0 = performance.now(), saw = (st, j) => { try { if (typeof netSaw === 'function') netSaw(path, st, j, performance.now() - t0); } catch (e) {} };
  return fetch(srvUrl('net/' + path), opt).then(r => { if (!r.ok) { saw(r.status); return Promise.reject(r.status); } return r.json().then(j => { saw(r.status, j); return j; }); }, e => { saw(0); throw e; }).finally(() => clearTimeout(tm));
};
// ONE PART AT A TIME (2026-12-13, online stability): a part of online play that throws is noted once a minute in the console and
// skipped for that frame, so the rest (keys, snapshots, the hunt) keeps going
const NET_TRY = {};
function netTry(name, fn) {
  try { return fn(); } catch (e) { const now = performance.now(); if (!(now - (NET_TRY[name] || -1e9) < 60000)) { NET_TRY[name] = now; console.warn('online part failed: ' + name, e); } }
}
// (2026-12-08: an address in this game, built from the page's own address. In the phone app with a newer website build a <base>
// tag points relative addresses at the website, and 'index.html?join=...' would leave the app for the phone's browser)
const zchHref = rel => new URL(rel, location.href).href;
const netParams = () => new URLSearchParams(location.search);
// what the guest SEES besides heroes and monsters: loot on the ground and every spell and hit effect, with how long each lives
// (the same timers as updateEntities in combat.js, so the guest can age them between snapshots)
const NET_VIS = { drops: 0, projs: 0, bolts: 'dur', fx: 'dur', rings: 450, sparks: 260, slashes: 'impact', particles: 'life', circles: 'dur', summons: 'dur' };
const NET_VIS_MAX = { particles: 50, other: 120 };   // (per list, the newest: a huge battle can't swamp the connection; dust and sparkle matter least)
// the game's own data (sprite banks, animations: D in defs) is the same on both computers, so an effect that points into it
// travels as its path, {$d: 'fx.battle'}, instead of a copy (one spell's bank alone was 21 KB)
let NET_DATA = null;
function netDataPaths() {
  if (NET_DATA) return NET_DATA;
  NET_DATA = { byObj: new Map(), byPath: {} };
  const walk = (o, path, depth) => {
    if (!o || typeof o !== 'object' || depth > 4 || NET_DATA.byObj.has(o)) return;
    if (path) { NET_DATA.byObj.set(o, path); NET_DATA.byPath[path] = o; }
    if (Array.isArray(o) && typeof o[0] !== 'object') return;
    for (const k of Object.keys(o)) walk(o[k], path ? path + '.' + k : k, depth + 1);
  };
  walk(D, '', 0);
  for (const [name, root] of [['REGIONS', typeof REGIONS !== 'undefined' && REGIONS], ['ZONES', typeof ZONES !== 'undefined' && ZONES], ['SPECIES', typeof SPECIES !== 'undefined' && SPECIES], ['ITEMS', typeof ITEMS !== 'undefined' && ITEMS], ['MAPS', typeof MAPS !== 'undefined' && MAPS]]) if (root) walk(root, name, 1);   // (the other shared tables: a random crate points at its whole region)
  return NET_DATA;
}
// the guest's own HUD: what their bars and spell slots read from their hero, which only the host's game keeps up to date
const NET_ME = ['cds', 'shield', 'combo', 'comboT', 'lastCombo', 'fusionUsed', 'dashCd', 'dashCdMax', 'blockT', 'blockHeld', 'blockFlash', 'layerCd', 'layerCdMax', 'layerSel', 'selReq', 'exhausted', 'sup', 'coopDown', 'chainN', 'chainSlot', 'chainLeft'];   // (chainN/Slot/Left: a friend's card chain, for their slot chips: cardchain.js)
let NET_ID = 0;
const netIdOf = a => a.netId || (a.netId = ++NET_ID);

// ---- WORLD RECIPES: caves, rifts, towers and raids are built from a fixed map (mapWorld) or the black hole (makeVoidWorld), plus
// tints on the ground. Every world built is labelled with how, so a guest's game can build the very same ground when the host goes in.
{
  const mw = mapWorld, vw = makeVoidWorld, tc = tintCanvas;
  const tagBase = w => { for (const o of w.objects || []) if (o.region == null) o.netBase = true; return w; };   // (same on both computers: net.js object sync)
  mapWorld = (key, bounds) => { const w = tagBase(mw(key, bounds)); w.netRecipe = { f: 'map', k: key, b: bounds || null }; return w; };
  makeVoidWorld = () => { const w = tagBase(vw()); w.netRecipe = { f: 'void' }; return w; };
  tintCanvas = (src, col) => { const c = tc(src, col); c.netTints = ((src && src.netTints) || []).concat([col]); return c; };
}
// can friends be in this world with the host? Anywhere their game can build the same ground: out of doors, black holes, rifts,
// towers, raids, and indoors too (houses, shops, your home and its rooms). Worlds built some other way (the training arena) are not.
const netShareable = w => !!w && (w.overworld || !!w.netRecipe);
function netWorldTag(game, w) {
  const N = game.net; if (N.wObj !== w) { N.wObj = w; N.wid = (N.wid || 0) + 1; }
  return { id: N.wid, r: w.overworld ? { f: 'ow' } : w.netRecipe, tints: (w.bg && w.bg.netTints) || [], name: w.name, cave: !!w.cave, zone: w.zone, zoom: w.zoom, interior: !!w.interior, peaceful: !!w.peaceful, home: !!w.home, hall: !!w.hall, ho: w.netHomeOf || undefined };   // (ho: a friend's home, built from their save: netsocial.js)
}

// ---- FRIENDS: each save remembers who it played with (pr.coopFriends: name, class, level, when, newest first, up to 8) and,
// for a guest, the last room it was in (pr.coopLast), so the menu can offer REJOIN for a while (rooms close after 10 idle minutes)
const NFRIEND = { keep: 8, rejoin: 15 * 60000 };
function netRemember(game, prof) {
  const pr = game.profile, name = netName(prof); if (!pr || !prof || name === netName(pr)) return;
  const L = (pr.coopFriends || []).filter(f => f.name !== name);
  L.unshift({ name, cls: prof.cls, lv: prof.lv || 1, at: Date.now() }); pr.coopFriends = L.slice(0, NFRIEND.keep);
}
const netAgo = t => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
const netRejoinable = pr => pr && pr.coopLast && Date.now() - pr.coopLast.at < NFRIEND.rejoin ? pr.coopLast : null;

// ---- the menu (Hub > ONLINE CO-OP)
function netMenu() { return { type: 'netmenu', cur: 0, code: '', msg: '', t: 0 }; }
function updateNetMenu(game, m, dt) {
  m.t += dt;
  if (hit('Escape')) { game.closeMenu(); return; }
  const rows = netRejoinable(game.profile) ? 3 : 2;
  if (hit('ArrowUp', 'KeyW') && !m.code) m.cur = (m.cur + rows - 1) % rows;
  if (hit('ArrowDown', 'KeyS') && !m.code) m.cur = (m.cur + 1) % rows;
  for (const ch of (typeof typed !== 'undefined' ? typed : [])) if (/^[a-z]$/i.test(ch) && m.code.length < 4) { m.code += ch.toUpperCase(); m.cur = 1; m.msg = ''; }   // any letter goes into the code
  if (hit('Backspace')) { m.code = m.code.slice(0, -1); m.cur = 1; }
  let go = hit('Enter', 'NumpadEnter') ? m.cur : -1;   // (only Enter or a click confirms: J and F are letters here)
  if (clicked(VW / 2 - 110, 120, 220, 34)) go = 0;
  if (clicked(VW / 2 - 110, 170, 220, 34)) go = 1;
  if (rows === 3 && clicked(VW / 2 - 110, 220, 220, 34)) go = 2;
  if (go === 2) { m.cur = 2; m.code = netRejoinable(game.profile).room; netJoin(game, m); return; }   // REJOIN the last room
  if (go === 0) { m.cur = 0; netHost(game, m); }
  else if (go === 1) { m.cur = 1; if (m.code.length === 4) netJoin(game, m); else m.msg = m.code.length ? `${4 - m.code.length} more letter${m.code.length === 3 ? '' : 's'} to go` : 'Type the 4-letter room code from the host, then click JOIN'; }
}
function drawNetMenu(game, m, now) {
  ctx.fillStyle = 'rgba(6,4,14,0.82)'; ctx.fillRect(0, 0, VW, VH);
  goldTitle('ONLINE CO-OP', VW / 2, 60, 18, now);
  // H6: the public server reaches friends anywhere; this PC's own server, the home network
  text(/^https:/.test(srvBase()) ? 'Up to four players, with friends anywhere' : 'Up to four players on your home network · a GAME SERVER in Settings reaches friends anywhere', VW / 2, 86, '#c9b89a', 8);
  const last = netRejoinable(game.profile), rows = [['HOST A GAME', 'Get a room code for up to three friends'], [`JOIN: ${(m.code + '____').slice(0, 4)}${m.cur === 1 && m.code.length < 4 && Math.floor(m.t / 400) % 2 ? '|' : ''}`, 'Type the host code, then click here or press Enter']];
  if (last) rows.push([`REJOIN ${last.room}`, `${last.host ? last.host + "'s room · " : ''}${netAgo(last.at)}`]);
  rows.forEach(([a, b], i) => {
    const y = 120 + i * 50, on = m.cur === i; ctx.fillStyle = on ? 'rgba(90,60,20,0.9)' : 'rgba(40,26,17,0.85)'; rrect(ctx, VW / 2 - 110, y, 220, 34, 6); ctx.fill();
    ctx.strokeStyle = goldFrameGrad(y, 34); ctx.lineWidth = 1.2; rrect(ctx, VW / 2 - 109.5, y + 0.5, 219, 33, 6); ctx.stroke();
    text(a, VW / 2, y + 12, on ? '#ffe9a8' : '#d8d0c0', 10); text(b, VW / 2, y + 25, '#a8a0b8', 6.5);
  });
  if (m.msg) text(m.msg, VW / 2, last ? 268 : 240, '#ffb07a', 8);
  if (/^https:/.test(srvBase())) {   // (the public game server: everyone meets there, wherever they are)
    text(`Everyone meets on the game server:  ${srvHost()}`, VW / 2, 290, '#9aa4b8', 7);
    text('Friends play on the website or in the phone app, then JOIN with your code', VW / 2, 304, '#9aa4b8', 7);
  } else {
    text('The host starts the server with:  python tools/serve.py 8766 --lan', VW / 2, 290, '#9aa4b8', 7);
    text('Friends open  http://<host computer IP>:8766  and join from here', VW / 2, 304, '#9aa4b8', 7);
  }
  const F = (game.profile && game.profile.coopFriends) || [];   // PLAYED WITH, on the right
  if (F.length) { const x = VW / 2 + 128; text('PLAYED WITH', x + 58, 116, '#ffd27a', 8); F.slice(0, 6).forEach((f, i) => { text(f.name, x, 132 + i * 22, '#e8e2cf', 7.5, 'left'); text(`Lv ${f.lv} ${className(f.cls)} · ${netAgo(f.at)}`, x, 141 + i * 22, '#9aa4b8', 6, 'left'); if (f.title) text(f.title, VW - 8, 132 + i * 22, '#c88aff', 6, 'right'); }); }   // (the title they wore: netsocial.js)
  drawNetRecord(game);   // your PARTY RECORD, on the left (netsocial.js)
  text('↑↓ choose · Enter · Esc: back', VW / 2, VH - 14, '#9a917c', 7);
}

// Log > HOST CODE: the room you are hosting (or joined), who is in it, and the address your friends open
function netLogRows(game, m) {
  if (!m.addr) { m.addr = [location.host]; fetch('/net/addr').then(r => r.json()).then(a => { if (a && a.ips && a.ips.length) m.addr = a.ips.map(ip => `${ip}:${a.port}`); }).catch(() => {}); }
  const N = game.net, rows = [];
  if (N && N.role === 'host') {
    const gs = Object.values(N.guests);
    rows.push({ name: `Room code:  ${N.room}`, col: '#8fd8ff', sub: gs.length ? `${gs.length} of ${NET.maxGuests} friends in` : 'Waiting for your friends to join', right: gs.length >= NET.maxGuests ? 'FULL' : 'OPEN', rightCol: gs.length >= NET.maxGuests ? '#9be38a' : '#ffe9a8' });
    for (const G of gs) rows.push({ name: `Player ${G.slot}:  ${netName(G.prof)}`, col: NET_SLOT_COL[G.slot], sub: `Lv ${G.prof.lv || 1} · ${className(G.prof.cls)}` });
  } else if (N && N.role === 'guest') rows.push({ name: `Joined room:  ${N.room}`, col: '#8fd8ff', sub: 'You are playing in your friend\'s world · Esc leaves' });
  else rows.push({ name: 'No room open', col: '#c9b89a', sub: 'Hub > ONLINE CO-OP > HOST A GAME gives you a code' });
  if (/^https:/.test(srvBase())) rows.push({ name: `Game server:  ${srvHost()}`, col: '#e8e2cf', sub: 'Friends anywhere: the website or the phone app, then Hub > ONLINE CO-OP > JOIN' });
  else for (const a of m.addr) rows.push({ name: `Friends open:  http://${a}`, col: '#e8e2cf', sub: 'On your home network, in their browser · friends far away: Settings > GAME SERVER' });   // (H6)
  return rows;
}
const netName = pr => (pr && pr.look && pr.look.name) || 'Your friend';
const NET_SLOT_COL = { 2: '#4ea8ff', 3: '#7be38a', 4: '#ffb84a' };   // (each friend's marker and panel colour)

// ---- HOST
function netHost(game, m) {
  const pr = game.profile; m.msg = 'Opening a room…'; netDataPaths();   // (the shared-data table, built now rather than mid-fight)
  netApi('host', { seed: WORLD_SEED, profile: pr }).then(r => {
    game.net = { role: 'host', room: r.room, guests: {}, sendT: 0, pollT: 0, helloT: 0, busy: false, hbusy: false };
    addEventListener('pagehide', () => navigator.sendBeacon(srvUrl('net/' + netKeyed('leave?room=' + r.room))));   // (closing the game closes the room, so the guests hear at once)
    game.closeMenu(); game.goTown('home'); game.toast(`Room ${r.room} is open: up to ${NET.maxGuests} friends join with this code`, '#8fd8ff');   // (outside your front door: friends can only walk in out of doors)
  }).catch(() => { m.msg = srvBase() ? `Could not open a room: ${srvHost()} did not answer · try again in a minute` : 'Could not open a room (is the game served by tools/serve.py?)'; });
}
const netGuestList = game => game.net && game.net.role === 'host' ? Object.values(game.net.guests) : [];
const netGuestActor = (w, gid) => w && w.actors.find(a => a.netGid === gid && !a.remove);
// each host world frame (main.js): learn who joined, read everyone's keys, send the world
function netHostTick(game, w, dt) {
  const N = game.net; if (!N || N.role !== 'host' || N.taken) return;
  N.pollT -= dt; N.sendT -= dt; N.helloT -= dt;
  // (2026-12-13: a room gone because the game server restarted is opened again with the same code, netlink.js netRoomGone)
  // (2026-12-23: 409, someone else hosts this room now, netlink.js netTaken)
  const lost = e => { if (e === 409 && game.net === N) { netTaken(game, N); return; } if (e === 404 && game.net === N) { if (typeof netRoomGone === 'function') netRoomGone(game, N); else netRoomLost(game); } };   // (the room is gone: the server restarted or it sat idle too long)
  if (N.helloT <= 0 && !N.hbusy) {   // (who is in: a new friend can arrive at any time)
    N.helloT = NET.hello; N.hbusy = true;
    // (2026-12-12, invasion lag: friends already in the room are named in 'known', so the server leaves their whole profile out of
    // the answer (it was 3 KB per friend, 2.5 times a second); 'ws' says which friends are on the fast connection, netlink.js)
    netApi('hello?room=' + N.room + '&known=' + Object.keys(N.guests).join(',')).then(list => { if (game.net !== N) return; for (const h of list || []) { if (!h) continue; if (N.guests[h.gid]) N.guests[h.gid].ws = !!h.ws; else if (h.hello && h.hello.profile) netGuestJoined(game, h.gid, h.hello.profile); } }).catch(lost).finally(() => { N.hbusy = false; });
  }
  const gs = Object.values(N.guests); if (!gs.length) return;
  // (the open line, netlink.js: only while friends are in)
  if (typeof netWsTick === 'function') netWsTick(game, N);
  if (N.pollT <= 0 && !N.busy) {
    // (2026-12-12: with the fast connection up, friends' keys come pushed (netlink.js) and this poll only notices who left,
    // and picks up the keys of a friend still on an older game, four times a second)
    N.pollT = N.wsUp ? NETWS.inPoll : NET.poll; N.busy = true;
    netApi('in?room=' + N.room).then(map => {
      if (game.net !== N) return; const now = performance.now();
      for (const G of Object.values(N.guests)) {
        const list = map && map[G.gid];
        // (2026-12-13: not while the server is down or friends are finding a reopened room, netlink.js netHolding)
        const held = typeof netHolding === 'function' && netHolding(game);
        if (list === undefined) { if (!held) netGuestGone(game, G.gid); continue; }   // (they left: Esc or closed the tab)
        // (silent: crashed or lost the network. 2026-12-13: waited for 15 s, a minute for a friend who said they stepped away
        // (netlink.js netDropAfter), as phones drop their signal for 5-10 s often)
        if (list.length) G.lastIn = now; else if (now - G.lastIn > (typeof netDropAfter === 'function' ? netDropAfter(G) : NET.gone) && !held) { netGuestGone(game, G.gid); continue; }
        for (const i of list) netHostInput(game, G, i);
      }
    }).catch(lost).finally(() => { N.busy = false; });
  }
  // (2026-12-13: each part on its own, netTry: one that breaks is noted and skipped, and the rest of the online play goes on)
  netTry('duel', () => netDuelTick(game, w, dt));   // a friendly duel (netduel.js)
  netTry('boss', () => netBossTick(game, w, dt));   // a party boss hunt (netboss.js)
  netTry('pets', () => netPetsTick(game, w, dt));   // each friend's own pets and partner (netpets.js)
  netTry('play', () => netPlayTick(game, w, dt));   // run requests, fishing, loot rolls (netplay.js)
  // (2026-12-08: one snapshot on its way at a time, so a slow upload can't pile them up and starve the polls)
  // (2026-12-12: over the fast connection each snapshot is pushed at once; one is skipped only while the last ones are still
  // leaving a slow phone, so they never pile up)
  if (N.sendT <= 0 && N.wsUp) { N.sendT = NET.send; if (!netLineBusy(N)) netWsSnap(N, JSON.stringify(netSnapshot(game, w))); else netStat('skip'); }
  else if (N.sendT <= 0 && !N.sendBusy) { N.sendT = NET.send; N.sendBusy = true; netApi('snap?room=' + N.room, netSnapshot(game, w)).catch(lost).finally(() => { N.sendBusy = false; }); }
}
// one message from a friend (their keys, a trade move, a chat line), whichever way it came: the keys poll or the fast connection
function netHostInput(game, G, i) {
  if (!i) return;
  // (2026-12-13: numbered messages, sent until the host has them, each taken once and in order: netlink.js SURE DELIVERY)
  if (i.sq && typeof netHostOutbox === 'function') netHostOutbox(game, G, i.sq);
  for (const t of i.tm || []) netTradeMsg(game, G.gid, t); for (const d of i.dm || []) netDuelMsg(game, G.gid, d); if (i.ch !== undefined) netChatHeard(game, G.gid, i.ch); if (i.fm) netFarmHelp(game, G.gid); if (i.cx) netPlayMsg(game, G.gid, i.cx);
  // (a trade move on its own)
  if (i.mx === undefined) return;
  // (an invader's own place on their screen, netlink.js: taken before the keys, so a swing starts where they stood)
  if (i.px != null && typeof netPredTake === 'function') netPredTake(game, G, i);
  G.inp = i; if (i.ack && netAckOk(G, i)) G.rw = G.rw.filter(e => e.n > i.ack); if (i.prof) netGuestProfile(game, G.gid, i.prof); for (const k of ['atk', 'dash', 'layer', 'fsel', 'veh']) if (i[k]) G.edges[k] = true; (i.spell || []).forEach((s, j) => { if (s) G.edges['s' + j] = true; });
}
// a friend is in: they get the lowest free player number (2 to 4) and walk in beside you
function netGuestJoined(game, gid, prof) {
  const N = game.net, used = new Set(Object.values(N.guests).map(G => G.slot)), slot = [2, 3, 4].find(s => !used.has(s)) || 4;
  N.guests[gid] = { gid, prof, slot, inp: { mx: 0, my: 0 }, edges: {}, rw: [], rwSeq: 0, lastIn: performance.now() };
  N.hostT = 0;   // (the next snapshot carries everyone's profiles, so the newcomer can draw the rest of you at once)
  netRemember(game, prof); game.save();   // (PLAYED WITH, in the menu)
  netPqFill(N);   // (the party's shared contracts, netquest.js)
  netSpawnGuest(game, game.world, N.guests[gid]);
  game.toast(`${netName(prof)} joined room ${N.room} as Player ${slot}!`, NET_SLOT_COL[slot]);
  game.toast(`Party of ${Object.keys(N.guests).length + 1}: monsters are tougher and drop more`, '#ffd27a');
}
function netSpawnGuest(game, w, G) {
  if (!w || !w.player || !netShareable(w) || netGuestActor(w, G.gid)) return null;
  const p = w.player, q = findOpen(w, p.x + 18 + (G.slot - 2) * 14, p.y + 6 + (G.slot - 2) * 10), a = makePlayerActor(G.prof, p.team, q.x, q.y); a.layerM = G.prof.layerM || {};   // (their own Layer skills, not every one maxed)
  Object.assign(a, { coop2: true, netGid: G.gid, pvp: 1, marker: NET_SLOT_COL[G.slot], label: `Player ${G.slot}` }); a.dir = p.dir; w.actors.push(a); return a;
}
// the rest of the party as small bars under the big panel on the right: name, level, health (red when down)
function netMiniBars(list) {
  list.forEach(({ a, name, col }, i) => {
    const x = VW - 112, y = 84 + i * 16, k = a.dead ? 0 : Math.max(0, a.hp / a.maxHp);
    ctx.fillStyle = 'rgba(20,13,8,0.8)'; rrect(ctx, x, y, 106, 13, 3); ctx.fill();
    ctx.fillStyle = hexA(col, 0.55); rrect(ctx, x + 1, y + 1, Math.max(0, 104 * k), 11, 3); ctx.fill();
    text(`${name} · Lv ${a.lv || 1}`, x + 4, y + 7, a.dead ? '#ff9a8a' : '#ffffff', 6.5, 'left'); text(a.dead ? 'DOWN' : `${Math.round(a.hp)}/${a.maxHp}`, x + 102, y + 7, a.dead ? '#ff9a8a' : '#ffffff', 6, 'right');
  });
}
// the room vanished (the server restarted, or 10 idle minutes): stop hosting and say how to start again
function netRoomLost(game) {
  const w = game.world; if (w) w.actors = w.actors.filter(x => !x.netGid);
  game.net = null;
  game.toast('Your co-op room closed (the game server restarted?) · open a new one: Hub > ONLINE CO-OP', '#ff9a8a');
}
// a friend left (Esc, closed the tab, lost the network): their hero walks off, the room stays open for them to come back
function netGuestGone(game, gid) {
  const N = game.net, G = N.guests[gid]; if (!G) return;
  for (const W of [game.world, game.outside]) if (W) { for (const a of W.actors) if (a.netGid === gid) a.remove = true; W.actors = W.actors.filter(a => a.netGid !== gid); }
  delete N.guests[gid];
  for (const T of Object.values(N.trades || {})) if (T.a === gid || T.b === gid) { delete N.trades[T.id]; if (game.menu && game.menu.type === 'ntrade' && game.menu.id === T.id) game.closeMenu(); }   // (their trades end with them)
  game.toast(`${netName(G.prof)} left · room ${N.room} stays open if they want back in`, '#8fd8ff');
}
// a friend levelled up or changed gear on their side: rebuild their hero from the new profile, where they stand
function netGuestProfile(game, gid, prof) {
  const N = game.net, w = game.world, G = N.guests[gid]; if (!G) return; G.prof = prof;
  const i = w ? w.actors.findIndex(x => x.netGid === gid && !x.remove) : -1; if (i < 0) return; const o = w.actors[i];
  const a = makePlayerActor(prof, o.team, o.x, o.y); a.layerM = prof.layerM || {};
  keepFightState(o, a);   // (mid-Layer, on cooldown or at the wheel: carries on, main.js)
  for (const b of a.sup || []) a.passives[b.k] = (a.passives[b.k] || 0) + b.v; if (a.kiSurge) kiSurgeStat(a, 2);   // (as refreshPlayer does)
  Object.assign(a, { coop2: true, netGid: gid, pvp: 1, marker: o.marker, label: o.label, netId: o.netId, coopDown: o.coopDown, vLook: o.vLook, vShieldS: o.vShieldS });
  // (2026-12-23: these were lost, and with the first two the friend's right to walk on their own screen: netlink.js netPredTake)
  for (const k of ['oraid', 'invader', 'hushT', 'dead']) if (o[k] !== undefined) a[k] = o[k];
  a.hp = o.dead ? 0 : Math.max(1, Math.round(a.maxHp * o.hp / Math.max(1, o.maxHp))); a.mp = Math.min(a.maxMp, o.mp);
  w.actors[i] = a;
}
// each host world frame (main.js, before the world steps): every friend's hero is here (or walks in), stands back up after a
// fall, stays near you, and gets their keys for this frame. Returns { gid: input }.
function netGuestInputs(game, w, safe, dt) {
  const out = {}, p = w.player; if (!p) return out;
  for (const G of netGuestList(game)) {
    const a = netGuestActor(w, G.gid) || netSpawnGuest(game, w, G); if (!a) continue;
    if (a.dead || a.hp <= 0) {
      if (netReviveTick(game, w, a, dt)) { out[G.gid] = NO_INPUT; continue; }   // a friend held Enter beside them (netparty.js)
      a.coopDown = (a.coopDown || 0) + dt;
      if (a.coopDown >= COOP.revive) { const q = findOpen(w, p.x + 20, p.y + 8); Object.assign(a, { x: q.x, y: q.y, dead: false, dying: false, hp: a.maxHp, mp: a.maxMp, state: 'free', coopDown: 0, invuln: 1500 }); setAnim(a, 'idle', true); game.toast(`${a.label} is back on their feet`, a.marker); }
      out[G.gid] = NO_INPUT; continue;
    }
    // an INVADER (invasion.js) roams the whole map on their own (never pulled along or leashed), stands still while they
    // fall from the sky (invArrive) and once their invasion is over (invDone)
    if (a.invader) { if (a.invDone || a.invArrive > 0) { out[G.gid] = NO_INPUT; continue; } const i = G.inp || {}, e = G.edges; G.edges = {}; out[G.gid] = { mx: i.mx || 0, my: i.my || 0, block: !!i.block, layerHeld: !!i.lh, atk: !!e.atk, dash: !!e.dash, layer: !!e.layer, fsel: !!e.fsel, veh: false, fusion: false, spell: [!!e.s0, !!e.s1, !!e.s2] }; continue; }
    const d = Math.hypot(a.x - p.x, a.y - p.y);
    if (d > COOP.pull) { const q = findOpen(w, p.x + 20, p.y + 8); a.x = q.x; a.y = q.y; a.vx = a.vy = 0; }   // left far behind: pulled along
    const i = G.inp || {}, e = G.edges; G.edges = {};   // (held keys as last sent; each press used once)
    const inp = { mx: i.mx || 0, my: i.my || 0, block: !!i.block, layerHeld: !!i.lh, atk: !!e.atk, dash: !!e.dash, layer: !!e.layer, fsel: !!e.fsel, veh: !!e.veh, fusion: false, spell: [!!e.s0, !!e.s1, !!e.s2] };
    if (d > COOP.leash) { const dx = a.x - p.x, dy = a.y - p.y; if (Math.sign(inp.mx) === Math.sign(dx)) inp.mx = 0; if (Math.sign(inp.my) === Math.sign(dy)) inp.my = 0; }   // can't wander off screen
    out[G.gid] = netGuestCar(game, w, a, G.prof, safe && !a.duelLive ? { ...inp, atk: false, spell: [false, false, false], fusion: false, layer: false, block: false } : inp, dt);
  }
  return out;
}
// A FRIEND'S CAR: 9 on their keyboard gets their hero in or out of the car they have equipped in their own garage, anywhere a
// car can go (they have no parked car in your world). At the wheel: car speed, no fighting, eight headings, and a shield of its
// own that mends after a while (vehicles.js)
function netGuestCar(game, w, a, prof, inp, dt) {
  const G = prof && prof.garage, car = G && G.cur && G.owned && G.owned[G.cur] ? G.cur : null, S = vehShield(game, a);
  if (performance.now() - S.hitAt > VEH.shield.wait && S.hp < S.max) S.hp = Math.min(S.max, S.hp + S.max * VEH.shield.regen * dt / 1000);
  if (S.broken && S.hp >= S.max) S.broken = false;
  if (inp.veh) {
    if (a.driving) { a.driving = null; game.toast(`${a.label} parks and steps out`, a.marker); }
    else if (!car) game.toast(`${a.label} has no car yet`, '#ff9a8a');
    else if (!canDrive(w, a)) game.toast('No driving here', '#ff9a8a');
    else if (S.broken) game.toast(`${a.label}'s car is still being mended`, '#ff9a8a');
    else { a.driving = car; a.vLook = [G.paint && G.paint[car], G.tint && G.tint[car]]; a.vDir = 2; a.vStun = 0; a.vx = a.vy = 0; game.toast(`${a.label} drives off in a ${vehModel(car).name}`, a.marker); }
  }
  if (a.driving && !canDrive(w, a)) a.driving = null;
  if (!a.driving) return inp;
  if (Math.abs(inp.mx || 0) > 0.2 || Math.abs(inp.my || 0) > 0.2) a.vDir = vehDirOf(inp.mx || 0, inp.my || 0);
  return { ...inp, atk: false, spell: [false, false, false], fusion: false, layer: false, dash: false, block: false };
}
// something for your friends (onMonsterKill, gainGold and collectDrops in world.js, the black hole boss in caves.js), kept until
// each confirms it: kills and kill gold go to everyone who is with you; loot (gid given) only to whoever picked it up
function netShare(game, k, v, gid) {
  const w = game.world; if (game.menu || !w) return;   // (only what is earned out in the world: not quest, login or menu rewards)
  // LIST2 item 20 (2026-11-28): a kill also says what it is worth to a level card (hw), and whether it was an Alpha (ak) or a
  // mimic (mi), read off the monster itself (NET_KILLM, set round onMonsterKill below); a guest on an older build ignores them
  if (k === 'kill' && NET_KILLM.m) { const m = NET_KILLM.m; v = Object.assign({}, v, { hw: typeof hsKillWorth === 'function' ? hsKillWorth(m) : undefined, ak: m.alphaKey ? 1 : undefined, mi: m.mimic ? 1 : undefined }); }
  for (const G of netGuestList(game)) {
    if (gid ? G.gid !== gid : !netGuestActor(w, G.gid)) continue;
    G.rwSeq++; G.rw.push({ n: G.rwSeq, k, v }); if (G.rw.length > 300) G.rw.shift();
  }
}
// drawn on the host's screen (main.js): each friend's panel (the first one as big as yours, the others as small bars) and their falls
function netHostHud(game, w, now) {
  const gs = netGuestList(game).map(G => ({ G, a: netGuestActor(w, G.gid) })).filter(x => x.a); if (!gs.length) return;
  const first = gs[0].a; drawHUD(first, 1, now, `${first.label} · ${className(first.cls)}`);
  netMiniBars(gs.slice(1).map(({ a }) => ({ a, name: a.label, col: a.marker })));
  gs.forEach(({ a }, i) => { if (a.dead || a.hp <= 0) text(`${a.label} is down · back in ${Math.max(0, Math.ceil((COOP.revive - (a.coopDown || 0)) / 1000))}s`, VW - 90, 76 + (gs.length - 1) * 16 + 12 + i * 10, '#ff9a8a', 7); });
}
// who an NPC is (sent every 2 s): their job, name and line, so a friend's game can talk to them and open the right shop
const netNpcInfo = a => ({ role: a.role, label: a.label, line: a.line, favour: a.favour, town: a.town, away: !!a.away, storyNpc: a.storyNpc, wanderer: a.wanderer ? JSON.parse(JSON.stringify(a.wanderer)) : undefined });
// a snapshot entry without what costs bytes and says nothing: false flags, empty fields, a monster's mana (a 40-monster fight
// was 15 KB a snapshot). Numbers the guest does sums with (z, scale, hp) always stay, even at 0 or 1.
function netSlim(e) {
  for (const k in e) if (e[k] === false || e[k] === null || e[k] === undefined || (k === 'pid' && !e[k]) || (k === 'who' && !e[k])) delete e[k];
  if (e.k === 'monster') { delete e.mp; delete e.mm; }
  return e;
}
function netSnapshot(game, w) {
  const p = w.player, gs = w.actors.filter(a => a.netGid && !a.remove), heroes = [p, ...gs].filter(Boolean), near = a => heroes.some(h => Math.abs(a.x - h.x) < NET.near.x && Math.abs(a.y - h.y) < NET.near.y);
  const N = game.net; let sendHost = !(N.hostT > 0); if (sendHost) N.hostT = NET.hostEvery; else N.hostT -= NET.send;
  // (2026-12-12: the townsfolk's jobs and lines keep their 2 s round; the profiles below may skip theirs)
  const sendNf = sendHost;
  const rw = {}; for (const G of netGuestList(game)) rw[G.gid] = G.rw;
  let profs = sendHost ? Object.fromEntries(netGuestList(game).map(G => [G.gid, G.prof])) : undefined;   // (so each friend can draw the others)
  // (2026-12-12, invasion lag: when every friend gets every snapshot (the fast connection), the profiles (10-20 KB) go only
  // when one changed, netlink.js; friends still on the keys poll get them every 2 s as before)
  if (sendHost && typeof netProfilesSame === 'function' && netProfilesSame(game, N, profs)) { sendHost = false; profs = undefined; }
  if (!netShareable(w)) return { at: performance.now(), clock: game.profile.clock, host: sendHost ? game.profile : undefined, gp: profs, away: true, acts: [], fl: [], rw, trades: Object.values(N.trades || {}) };   // (indoors: friends wait outside)
  const acts = w.actors.filter(a => !a.remove && (a.kind === 'player' || a.kind === 'monster' || a.kind === 'npc') && near(a)).map(a => ({
    i: netIdOf(a), k: a.kind, who: a === p ? 'h' : a.netGid || 0, sp: a.sp, tr: a.tier, npc: a.npc, pid: a.heroPartner ? (partnerOf(game.profile) || {}).id : a.netPartner || 0, ppt: a.heroPartner ? (partnerOf(game.profile) || {}).paint : a.netPartner ? a.netPaint : undefined, pet: !!a.pet && !a.heroPartner && !a.netPartner, nb: !!a.npcBody,
    x: Math.round(a.x), y: Math.round(a.y), z: Math.round(a.z || 0), d: a.dir, an: a.anim, t: Math.round(a.t || 0), am: a.animMul > 1 ? Math.round(a.animMul * 100) / 100 : undefined, lp: a.loop, hp: Math.round(a.hp), mh: a.maxHp, mp: Math.round(a.mp || 0), mm: a.maxMp,
    dd: !!a.dead, lv: a.kind === 'player' ? a.lv : undefined, lc: a.kind === 'player' ? a.layerChoice : undefined, gq: a.kind === 'player' && a.gstPct < 100 ? a.gstPct : undefined, ct: a.kind === 'player' && a.counterT > 0 ? Math.round(a.counterT) : undefined, cw: a.crushWind > 0 ? Math.round(a.crushWind) : undefined, fg: a.fgUp > 0 ? Math.round(a.fgSt) : undefined, wu: a.kind === 'monster' && a.windup ? [Math.round(a.windup.t), a.windup.small ? 1 : 0] : undefined, ss: a.kind === 'monster' && a.status ? Object.keys(a.status).filter(k => a.status[k]).map(k => { const v = a.status[k], t = typeof v === 'number' ? v : v && v.t; return t > 0 && t < 1e6 ? `${k}:${Math.round(t)}` : k; }).join(',') || undefined : undefined,   /* (with the ms left, so a friend sees the status timer lines: statustimer.js) */ ru: a.rushUntil > performance.now() ? Math.round(a.rushUntil - performance.now()) : undefined, rc: a.rushUntil > performance.now() ? a.rush || 0 : undefined, fr: a.foeRole || undefined, fa: a.arAim > 0 && a.arAt ? [Math.round(a.arAim), Math.round(a.arAt.x), Math.round(a.arAt.y)] : a.shCast > 0 ? [Math.round(a.shCast)] : undefined, fc: a.fcCharge ? [+a.fcCharge.dx.toFixed(3), +a.fcCharge.dy.toFixed(3), Math.round(a.fcCharge.len), a.fcCharge.wind ? Math.round(a.fcCharge.t) : -1] : undefined, lb: a.label || (a.heroPartner ? (partnerOf(game.profile) || {}).name : undefined), mk: a.netGid ? a.marker : undefined, b: !!a.boss, kt: a.kit || undefined, wk: a.wildKit || undefined, sc: a.scale, al: !!a.ally, tc: Math.round(a.transcend || 0), le: a.layerEl, dr: a.driving || null, vd: a.vDir, vl: a.driving ? (a.vLook || (a === p ? [garageOf(game.profile).paint[a.driving], garageOf(game.profile).tint[a.driving]] : undefined)) : undefined, rd: !!a.riding, st: a.state, rh: a.kind === 'player' && a.dead ? Math.round(a.reviveHold || 0) : undefined, nf: sendNf && (a.role || a.wanderer || a.storyNpc) ? netNpcInfo(a) : undefined })).map(netSlim);
  const fl = []; for (const f of w.floats || []) if (!f.netSent) { f.netSent = true; fl.push({ x: Math.round(f.x), y: Math.round(f.y), s: f.str, c: f.col, z: f.size }); }
  const vis = netVisPack(w, near);
  const me = {}; for (const a of gs) { const o = {}; for (const k of NET_ME) if (a[k] !== undefined) o[k] = a[k]; me[a.netGid] = JSON.parse(netPackJSON(o, w)); }
  let ob; if (!(N.obT > 0)) { N.obT = NET.obEvery; ob = netObjPack(w, heroes); } else N.obT -= NET.send;
  return { at: performance.now(), clock: game.profile.clock, host: sendHost ? game.profile : undefined, gp: profs, acts, fl, rw, vis, ob, me, chat: N.chat, pq: N.pq, trades: Object.values(N.trades || {}), duel: N.duel, duelAsk: N.duelAsk, duelNews: N.duelNews, wt: netWorldTag(game, w), rift: w.rift ? JSON.parse(netPackJSON(w.rift, w)) : null, shake: w.shake || 0, flash: w.flash || null, spell: w.spellName || null };
}
// WORLD OBJECTS near the heroes, every half second: the ones built with the world travel as just a key (type and place)
// plus '|o' when a chest stands open; what is missing from the list was broken, smashed or taken. Things that appeared
// since (random crates and chests, camps, landmarks) travel whole.
const netObjKey = o => `${o.bank},${Math.round(o.x)},${Math.round(o.bottom)}`;   // (no frame number: an opening chest animates)
function netObjPack(w, heroes) {
  const base = [], dyn = [];
  for (const o of w.objects) {
    if (o.decor || typeof o.draw === 'function' || o.breaking != null) continue;
    if (!heroes.some(h => Math.abs(o.x - h.x) < NET.near.x && Math.abs(o.bottom - h.y) < NET.near.y)) continue;
    if (o.netBase) base.push(netObjKey(o) + (o.opened ? '|o' : '')); else dyn.push(o);
  }
  return { at: heroes.map(h => [Math.round(h.x), Math.round(h.y)]), base, dyn: netPackJSON(dyn, w) };
}
// the guest's side: inside the same boxes, drop what the host no longer has, open what the host opened, swap in the new things
function netObjApply(game, w, ob) {
  const N = game.net, inBox = o => ob.at.some(([x, y]) => Math.abs(o.x - x) < NET.near.x && Math.abs(o.bottom - y) < NET.near.y);
  const keep = new Map(ob.base.map(s => s.split('|')));
  const dp = netDataPaths().byPath, dyn = JSON.parse(ob.dyn, (k, v) => !v || typeof v !== 'object' ? v : v.$a !== undefined ? (N.acts[v.$a] || null) : v.$d !== undefined ? (dp[v.$d] || null) : v);
  w.objects = w.objects.filter(o => {
    if (o.decor || typeof o.draw === 'function' || !inBox(o)) return true;
    if (!o.netBase) return false;   // (the host's new things from last time: replaced below)
    const k = netObjKey(o); if (!keep.has(k)) return false;
    if (keep.get(k) === 'o' && !o.opened) { o.opened = true; o.openT = 1e5; }
    return true;
  });
  for (const o of dyn) if (o) w.objects.push(o);
  w._grid = null;
}
// the effect lists as JSON: heroes and monsters inside them become {$a: id} (the guest swaps in its own copy), numbers lose
// their long tails, and anything the page can't send (functions, images, the world itself) is left out
function netVisPack(w, near) {
  const out = {};
  for (const k in NET_VIS) {
    let L = (w[k] || []).filter(o => o && (o.x == null || near(o)));
    const max = NET_VIS_MAX[k] || NET_VIS_MAX.other; if (L.length > max) L = L.slice(-max);
    if (L.length) out[k] = L;
  }
  return netPackJSON(out, w);
}
function netPackJSON(out, w) {
  const seen = new WeakSet(), data = netDataPaths().byObj;
  return JSON.stringify(out, function (key, v) {
    if (typeof v === 'number') return Math.round(v * 100) / 100;
    if (!v || typeof v !== 'object') return typeof v === 'function' ? undefined : v;
    if (v === w || (typeof HTMLElement !== 'undefined' && v instanceof HTMLElement) || (typeof ImageBitmap !== 'undefined' && v instanceof ImageBitmap) || v instanceof CanvasRenderingContext2D) return undefined;
    if (key !== '' && v.kind && 'hp' in v && v.x != null) return { $a: netIdOf(v) };
    if (data.has(v)) return { $d: data.get(v) };
    if (seen.has(v)) return undefined; seen.add(v); return v;
  });
}

// ---- GUEST
function netJoin(game, m) {
  m.msg = 'Looking for the room…';
  netApi('info?room=' + m.code).then(info => { if (info.full) { m.msg = `Room ${m.code} is full (four players) · if you just left it, try again in a few seconds`; return; } location.href = zchHref(`index.html?join=${m.code}&seed=${info.seed}`); }).catch(() => { m.msg = `No room ${m.code} here`; });
}
// on the title screen, after a reload into the host's world (?join=CODE&seed=N): join and start
function netGuestBoot(game) {
  // (2026-12-01: joined, but the end of loading put the title back up: straight back into the host's world)
  if (game.net && game.net.role === 'guest' && game.net.wObj) { game.world = game.net.wObj; game.scene = 'world'; game.menu = null; return true; }
  if (game.netBoot) return false; const room = netParams().get('join'); if (!room) return false;
  // (2026-12-01: not until every script has run, so all the game's parts, the invasion's too, are there when the join comes back)
  // (and not until the start-up has built the title's town: main.js puts the title up when it is done, which would undo a join made sooner)
  if (window.zchAllRun && !window.zchAllRunDone) { if (!window.zchAllRunHook) window.zchAllRunHook = window.zchAllRun.then(() => { window.zchAllRunDone = true; }); return true; }
  if (!game.world || game.scene !== 'title') return true;
  game.netBoot = true;
  const pr = game.saved || newProfile(0); game.profile = JSON.parse(JSON.stringify(pr));
  // an INVADER (invasion.js, ?inv=1): the join says so, and the host's game makes them one
  if (netParams().get('inv') === '1') {
    // (2026-12-08, the user: "when i go back into the game invasion is still active": the crossing's address stays in the tab, so a
    // reload, or a phone bringing the tab back, crossed into that world again. A crossing is used once: this tab remembers it)
    let used = null; try { used = sessionStorage.getItem('zch_inv_used'); } catch (e) {}
    if (used === room) { location.replace(zchHref('index.html')); return true; }
    try { sessionStorage.setItem('zch_inv_used', room); } catch (e) {}
    game.invGuest = true; game.profile.invasion = 1;
  }
  netDataPaths(); game.refreshPlayer = () => {};   // (a guest's hero on screen is the host's copy: nothing to rebuild here)
  game.save = () => { if (game.net) { saveGame(netMine(game)); game.net.profDirty = true; } };   // (only the guest's own profile, with their own clock; the host rebuilds Player 2 from it)
  { const cm = game.closeMenu.bind(game); game.closeMenu = () => { cm(); game.save(); }; }   // (gear or cards changed in a menu: saved and sent)
  for (const k of ['goTown', 'goHub', 'goAdventure', 'goTraining', 'goArena']) game[k] = () => game.toast('Only the host decides where you go · Esc leaves the room', '#ffb07a');   // (a guest stays in the host's world)
  game.backToTitle = () => { const N = game.net; if (N && !N.lost) netApi(`leave?who=guest&gid=${N.gid}&room=${N.room}`, {}).catch(() => {}); location.href = zchHref('index.html'); };   // (the main menu from the pause screen: leave the room properly)
  netApi('join?room=' + room, { profile: game.profile }).then(r => {
    const gid = r.gid, IN = `in?room=${room}&gid=${gid}`;
    game.profile.coopLast = { room, at: Date.now() };   // (REJOIN in the menu; saved with the first save below)
    game.net = { role: 'guest', room, gid, IN, gen: r.gen, snap: null, acts: {}, held: {}, sendT: 0, pollT: 0, busy: false, seen: false, ack: 0, myClock: game.profile.clock, heard: performance.now() };
    game.closeMenu(); game.world = makeOverworld(game, { x: ALTAR.x, y: ALTAR.y + 40 }); game.world.actors = []; game.scene = 'world'; game.net.wObj = game.world;   // (the one world a guest may be in: changed only by following the host)
    game.toast(`Joined room ${room}: waiting for the host…`, '#8fd8ff');
    addEventListener('pagehide', () => { if (!game.net.lost) navigator.sendBeacon(srvUrl(`net/leave?who=guest&gid=${gid}&room=${room}`)); });   // (closing the tab steps out of the room at once)
    setInterval(() => { const M = game.net; if (M && !M.lost && performance.now() - (M.sentAt || 0) > 900) { M.sentAt = performance.now(); netApi(IN, { mx: 0, my: 0, ack: M.ack }).catch(() => {}); } }, 1000);   // (a heartbeat while this tab is in the background and draws no frames, so the host doesn't think you left)
  }).catch(e => { if (typeof orJoinFailed === 'function' && orJoinFailed(game, e)) return; game.invGuest = false; game.toast(e === 409 ? `Room ${room} is full (four players) · if you just left it, try again in a few seconds` : e === 426 ? `Your game and the host's are different versions · update the game (the website: reload it; the phone: install the new app)` : `Room ${room} is gone`, '#ff9a8a'); try { history.replaceState(null, '', zchHref('index.html')); } catch (er) {} });
  delete game.profile.invasion;
  return true;
}
// each guest frame (main.js, in place of the world's own update): send keys, fetch the newest snapshot, move toward it
function netGuestFrame(game, dt) {
  const N = game.net, w = game.world; if (!w) return;
  if (typeof netWsTick === 'function') netWsTick(game, N);
  netTry('roll', () => netRollKeys(game)); netTry('chat', () => netChatKeys(game)); netTry('emote', () => netEmoteKeys(game)); netTry('watch', () => netSpectateKeys(game, w));   // the quick-chat and emote wheels first (their Esc only closes them), and whom to watch while down (netparty.js, netquest.js)
  if (hit('Escape') || N.lost > 2500) { if (!N.lost) netApi(`leave?who=guest&gid=${N.gid}&room=${N.room}`, {}).catch(() => {}); location.href = zchHref('index.html'); return; }   // (leaving frees the room for you to rejoin; the host keeps it)
  if (N.lost) { N.lost += dt; return; }
  if (N.wObj && (game.world !== N.wObj || game.scene !== 'world')) { game.world = N.wObj; game.scene = 'world'; game.outside = null; game.toast('Only the host decides where you go · Esc leaves the room', '#ffb07a'); return; }   // (a door, a raid or a ferry tried to take you somewhere on your own)
  if (netGuestTalk(game, w)) { N.sentAt = performance.now(); netApi(N.IN, { mx: 0, my: 0, ack: N.ack }).catch(() => {}); return; }   // (talking or shopping: your hero stands still meanwhile)
  if (hit('Tab', 'KeyI') || hit('KeyX')) { const inv = hit('Tab', 'KeyI'); N.sentAt = performance.now(); netApi(N.IN, { mx: 0, my: 0, ack: N.ack }).catch(() => {}); game.openMenu(inv ? inventoryMenu(game) : logMenu()); return; }   // (your own inventory and log; Player 2 stands still meanwhile)
  if (hit('KeyU') && w.overworld && !w.interior && !w.cave && !w.rift) { N.sentAt = performance.now(); netApi(N.IN, { mx: 0, my: 0, ack: N.ack }).catch(() => {}); game.openMenu(towerMenu()); return; }   // the Abyss Tower: your choice goes to the host as a request (netplay.js)
  if (hit('KeyT') && netTradeKey(game, w)) return;   // trade with the player beside you (nettrade.js)
  const pad = readPad(SOLO), H = N.held; for (const k of ['atk', 'dash', 'layer', 'fsel']) if (pad[k]) H[k] = true; if (hit(VEH.key)) H.veh = true; pad.spell.forEach((s, j) => { if (s) (H.spell = H.spell || [false, false, false])[j] = true; });
  N.sendT -= dt; N.pollT -= dt;
  if (N.sendT <= 0) { N.sendT = NET.inSend; N.sentAt = performance.now(); netApi(N.IN, { mx: pad.mx, my: pad.my, block: pad.block, lh: !!pad.layerHeld, atk: !!H.atk, dash: !!H.dash, layer: !!H.layer, fsel: !!H.fsel, veh: !!H.veh, rv: isDown('Enter'), spell: H.spell || [false, false, false], ack: N.ack, prof: N.profDirty ? netMine(game) : undefined }).catch(() => {}); N.held = {}; N.profDirty = false; }
  netGuestPoll(game, 0);
  if (N.snap) netApply(game, w, N.snap, dt);
  netTry('titles', () => netGuestTitles(game, dt));   // titles, the party ones too, on your own save (netsocial.js)
  for (const a of w.actors) a.t = (a.t || 0) + dt;
  netTry('vis', () => netAgeVis(w, dt));
  w.floats = (w.floats || []).filter(f => (f.t += dt) < 900); for (const f of w.floats) { f.y -= dt * 0.03; f.x += (f.vx || 0) * dt / 1000; }
}
// fetch the newest snapshot (each guest frame, and the trade window while it is open); the trades in it are kept at once
// (only answers that bring nothing new count as the host going quiet: a guest tab that sat in the background isn't the host's fault)
function netGuestPoll(game, dt) {
  const N = game.net; N.pollT -= dt;
  // (2026-12-12: on the fast connection the snapshots come pushed, netlink.js; only the host going quiet is watched for here)
  if (N.wsUp) { if (!N.slow && !game.oraidGuest && performance.now() - N.heard > NET.stale) { N.slow = true; game.toast('The host is not responding…', '#ffb07a'); } return; }
  if (N.pollT > 0 || N.busy) return;
  N.pollT = NET.poll; N.busy = true;
  netApi('snap?room=' + N.room).then(s => { if (!netGuestSnap(game, N, s) && !N.slow && !game.oraidGuest && performance.now() - N.heard > NET.stale) { N.slow = true; game.toast('The host is not responding…', '#ffb07a'); } }).catch(e => { if (e === 404 && !N.lost) { if (typeof netGuestRoomGone === 'function') netGuestRoomGone(game, N, 404); else { N.lost = 1; game.toast('The host closed the room · back to the title', '#ff9a8a'); } } }).finally(() => { N.busy = false; });
}
// a new snapshot from the host, polled or pushed: kept as the one to draw (true), or false when it brings nothing new
function netGuestSnap(game, N, s) {
  if (!s || (N.snap && s.at === N.snap.at)) return false;
  // (pushed snapshots can come two in one frame: the words, numbers and sounds of one not drawn yet ride on in the next)
  // (2026-12-23: each waits its turn now, and hands them on itself when it is passed over: netfeel.js nfJoin)
  const P = N.snap; if (typeof nfJoin !== 'function' && P && P !== N.applied && !P.away && !s.away) { if (P.fl && P.fl.length) s.fl = P.fl.concat(s.fl || []); if (P.sx && P.sx.length) s.sx = P.sx.concat(s.sx || []); }
  N.snap = s; N.trades = s.trades || []; N.duel = s.duel || null; N.pqShown = s.pq || []; N.heard = performance.now(); N.slow = false; netTradeOffered(game); netDuelHeard(game, s); netChatFromSnap(game, s);
  return true;
}
// a guest hears the duel news, and a challenge addressed to them opens its Y / N box
function netDuelHeard(game, s) {
  const N = game.net, n = s.duelNews; if (N.duelNewsSeen === undefined) N.duelNewsSeen = n ? n.id : 0;   // (news from before you joined stays unsaid)
  else if (n && n.id !== N.duelNewsSeen) { N.duelNewsSeen = n.id; game.toast(n.str, '#ffd27a'); }
  const A = s.duelAsk; if (A && A.to === N.gid && A.id !== N.duelAskSeen && !game.menu) { N.duelAskSeen = A.id; N.sentAt = performance.now(); netApi(N.IN, { mx: 0, my: 0, ack: N.ack }).catch(() => {}); game.openMenu(netDuelAskMenu(A.from, A.id)); }
}
// a friend opened a trade with you: the window opens (unless you are busy in another menu; it waits for you to close it)
function netTradeOffered(game) {
  const T = ntMine(game); if (!T || game.menu || T.id === game.net.tradeClosed) return;
  const N = game.net; N.sentAt = performance.now(); netApi(N.IN, { mx: 0, my: 0, ack: N.ack }).catch(() => {});   // (your hero stands still while you trade)
  game.openMenu(netTradeMenu(T.id));
}
// ENTER beside someone in the host's world: the same talk as playing alone (shops, quests, the notice boards, favours, wanderers'
// errands), all on the guest's own save. In town and indoors J, F and Space talk too, as they do alone.
function netGuestTalk(game, w) {
  const p = w.player, N = game.net; if (!p || p.dead || game.menu || (N.duel && (N.duel.a === N.gid || N.duel.b === N.gid)) || netNearDowned(game, w)) return false;   // (in a duel your keys fight; beside a fallen friend Enter revives)
  const safe = w.interior ? !w.dojoRoom : !w.cave && !w.rift && inTown(p.x);
  if (!(hit('Enter') || (safe && hit('KeyJ', 'KeyF', 'Space')))) return false;
  try {
    if (safe) return netFarmTalk(game, w) || netHomeInvite(game, w) || townInteract(game, w) || netFarmAnimal(game, w);   // (the host's farm and home: netfarm.js)
    return storyNpcInteract(game, w) || wandererInteract(game, w);
  } catch (e) { console.warn('co-op talk', e); return false; }
}
// drawn on the guest's screen (main.js): the host's health on the right, as local co-op shows Player 2, and your own countdown when you fall
function netGuestHud(game, w, now) {
  const h = w.actors.find(a => a.netWho === 'h'), me = w.player;
  if (h) drawHUD(h, 1, now, `Host · ${className(h.cls)}`);
  netMiniBars(w.actors.filter(a => a.kind === 'player' && a !== me && a.netWho && a.netWho !== 'h').map(a => ({ a, name: a.label || netName((game.net.peers || {})[a.netWho]), col: a.marker || '#8fd8ff' })));   // the other friends, small
  if (me && (me.dead || me.hp <= 0)) text(`You are down · back in ${Math.max(0, Math.ceil((COOP.revive - (me.coopDown || 0)) / 1000))}s`, VW / 2, 120, '#ff9a8a', 9);
}
// the host is now in another world: build the same ground here (no monsters or loot of its own: those arrive in the snapshots)
function netGuestWorld(game, T) {
  const N = game.net, old = game.world, R = T.r || { f: 'ow' }; let w;
  if (R.f === 'ow' && old && old.overworld) { N.wid = T.id; N.wObj = old; return old; }   // (already out of doors: nothing to build)
  if (old && old.overworld) N.ow = old;   // (kept for the way back out)
  try {
    if (R.f === 'map') w = mapWorld(R.k, R.b || undefined);
    else if (R.f === 'void') w = makeVoidWorld();
    else w = N.ow || makeOverworld(game, { x: ALTAR.x, y: ALTAR.y + 40 });
  } catch (e) { console.warn('co-op world', e); return null; }
  for (const col of T.tints || []) if (w.bg) w.bg = tintCanvas(w.bg, col);
  Object.assign(w, { name: T.name, cave: T.cave, zone: T.zone, interior: T.interior, peaceful: T.peaceful, home: T.home, hall: T.hall, portals: [], onKill: () => {}, onPlayerDown: () => {} }); if (T.zoom) w.zoom = T.zoom;
  if (R.f === 'map' && MAPS[R.k] && MAPS[R.k].entry) w.entry = { x: MAPS[R.k].entry[0], y: MAPS[R.k].entry[1] };   // (indoors: the Exit mark)
  w.netHomeOf = T.ho; if (T.home && R.f === 'map') { if (netHomeOwner(game, T.ho)) netHostHome(game, w, R.k, netHomeOwner(game, T.ho)); else w.netHomeKey = R.k; }   // (no host profile yet: furnished when it comes)
  w.actors = []; w.drops = []; w.player = old && old.player;   // (the old hero stands in until the snapshot brings yours)
  N.wid = T.id; N.acts = {}; N.seen = false; N.awayClear = false;
  game.world = w; N.wObj = w; game.toast(T.r && T.r.f !== 'ow' ? `Following the host into ${T.name}…` : 'Back outside with the host', '#8fd8ff');
  return w;
}
// the host's home (or Relic Hall, or one of its rooms): the furniture, pedestals and decor come from the HOST's save, so they are
// laid out, and drawn, with the host's profile in place of the guest's own for that moment
function netHostHome(game, w, key, owner) {
  const N = game.net, withHost = fn => { const mine = game.profile; game.profile = owner || N.host || mine; try { return fn(); } finally { game.profile = mine; } };
  try { withHost(() => { placeHomeFeatures(w, MAPS[key]); if (!w.hall) placeDecor(w); }); } catch (e) { console.warn('co-op home', e); }
  for (const o of w.objects) if (typeof o.draw === 'function' && !o.netHost) { const d = o.draw; o.draw = (...args) => withHost(() => d(...args)); o.netHost = true; }
}
// between snapshots the guest ages the effects itself, so they play smoothly and vanish on time
function netAgeVis(w, dt) {
  // (2026-12-23: a shot flies on by itself along its line, netfeel.js; it used to stand still between two pictures)
  if (w.projs && w.projs.length && typeof nfFly === 'function') { for (const p of w.projs) nfFly(p, dt); w.projs = w.projs.filter(p => p.life > 0); }
  for (const k in NET_VIS) {
    const L = w[k], life = NET_VIS[k]; if (!L || !L.length || !life) continue;
    for (const o of L) { o.t = (o.t || 0) + dt; if (k === 'particles') { o.x += (o.vx || 0) * dt / 1000; o.y += (o.vy || 0) * dt / 1000; } }
    w[k] = L.filter(o => o.t < (life === 'dur' ? o.dur : life === 'life' ? o.life : life === 'impact' ? IMPACT_MS : life));
  }
  if (w.flash) { w.flash.t += dt; if (w.flash.t > w.flash.dur) w.flash = null; }
}
// bring the local world in line with a snapshot: make what's new, ease what moved, drop what's gone
function netApply(game, w, S, dt) {   // (w can change: the host went down a black hole or into a rift)
  const N = game.net; if (S.clock != null) game.profile.clock = S.clock; if (S.host) N.host = S.host; if (S.gp) N.peers = S.gp;
  if (S.host || S.gp) { const known = N.known = N.known || new Set(), add = [N.host, ...Object.entries(N.peers || {}).filter(([k]) => k !== N.gid).map(([, v]) => v)].filter(pr => pr && !known.has(netName(pr)));   // (PLAYED WITH: the host and each friend, the first time they are seen)
    if (add.length) { for (const pr of add) { known.add(netName(pr)); netRemember(game, pr); } if (game.profile.coopLast && N.host) { game.profile.coopLast.host = netName(N.host); game.profile.coopLast.at = Date.now(); } game.save(); } }
  if (w.netHomeKey && netHomeOwner(game, w.netHomeOf)) { netHostHome(game, w, w.netHomeKey, netHomeOwner(game, w.netHomeOf)); w.netHomeKey = null; }
  if (!!S.away !== !!N.away) { N.away = !!S.away; game.toast(N.away ? 'The host went somewhere you cannot follow: you will be back with them when they come out' : 'You are back with the host!', '#8fd8ff'); }
  const myRw = S.rw && S.rw[N.gid]; if (myRw && myRw.some(e => e.n > N.ack)) netRewards(game, w, myRw);
  if (S.wt && S.wt.id !== N.wid && !S.away) { w = netGuestWorld(game, S.wt) || w; N.applied = null; }
  if (S.away) { if (!N.awayClear) { N.awayClear = true; for (const k in NET_VIS) w[k] = []; } return; }
  N.awayClear = false;
  if (S !== N.applied) {
    N.applied = S; const keep = new Set();
    for (const s of S.acts) {
      keep.add(s.i); let a = N.acts[s.i];
      if (!a) a = N.acts[s.i] = netMake(game, s, S); if (!a) continue;
      a.tx = s.x; a.ty = s.y; if (s.lv != null) a.lv = s.lv; if (s.mk) a.marker = s.mk;   // (the level on each hero's panel)
      Object.assign(a, { z: s.z, dir: s.d, anim: s.an, t: s.t, animMul: s.am || 1, loop: s.lp, hp: s.hp, maxHp: s.mh, dead: s.dd, label: s.lb, layerChoice: s.lc || a.layerChoice, gstPct: s.gq, counterT: s.ct, crushWind: s.cw, fgUp: s.fg != null ? 1 : 0, fgSt: s.fg, windup: s.wu ? { t: s.wu[0], small: !!s.wu[1], net: true } : null, /* (a spell wind-up: the boss telegraph or the small ! chip, foewindup.js; drawn only, the host casts) */ status: s.ss ? Object.fromEntries(s.ss.split(',').map(e => { const [k, ms] = e.split(':'), t = ms ? +ms : 9e9; return [k, k === 'burn' || k === 'poison' ? { t, dps: 0 } : t]; })) : {}, /* (the host's statuses, for the chips by the bar: world.js; placeholders, the host runs them) */ rushUntil: s.ru ? performance.now() + s.ru : 0, rush: s.rc || 0, foeRole: s.fr || null, arAim: s.fr === 'archer' && s.fa ? s.fa[0] : 0, arAt: s.fr === 'archer' && s.fa ? { x: s.fa[1], y: s.fa[2] } : null, shCast: s.fr === 'shaman' && s.fa ? s.fa[0] : 0, fcLane: s.fc ? { dx: s.fc[0], dy: s.fc[1], len: s.fc[2], wind: s.fc[3] >= 0, t: s.fc[3] } : null, boss: s.b, scale: s.sc, transcend: s.tc, layerEl: s.le, driving: s.dr, vDir: s.vd, vLook: s.vl, riding: s.rd, state: s.st });
      if (s.mp != null) { a.mp = s.mp; a.maxMp = s.mm || a.maxMp; }
      if (s.nf) Object.assign(a, s.nf);
      a.reviveHold = s.rh || 0;   // (the ring over a fallen friend)
      if (s.kt) { a.kit = s.kt; a.wildKit = s.wk; }   // (a boss's fighting kit: the guest gets its health bar)   // (an NPC's job and lines: the guest can talk to them)
      if (!w.actors.includes(a)) w.actors.push(a);
      a.netWho = s.who; if (s.who === N.gid) { w.player = a; if (S.me && S.me[N.gid]) Object.assign(a, S.me[N.gid]); }
      if (!N.seen && s.who === N.gid) { N.seen = true; a.x = s.x; a.y = s.y; if (!N.greeted) { N.greeted = true; game.toast('You are in the host\'s world! Esc leaves', '#8fd8ff'); } }   // (the welcome once, not after every black hole)
    }
    w.actors = w.actors.filter(a => keep.has(a.netId)); for (const id in N.acts) if (!keep.has(+id)) delete N.acts[id];
    for (const f of S.fl || []) { floatText(w, f.x, f.y, f.s, f.c, f.z); if (typeof netFloatChime === 'function') netFloatChime(game, w, f); }   // (a friend's own Rally or Flawless chimes on their side: rally.js)
    const dp = netDataPaths().byPath, V = S.vis ? JSON.parse(S.vis, (k, v) => !v || typeof v !== 'object' ? v : v.$a !== undefined ? (N.acts[v.$a] || null) : v.$d !== undefined ? (dp[v.$d] || null) : v) : {};
    for (const k in NET_VIS) w[k] = (V[k] || []).filter(o => o);
    w.shake = S.shake || 0; w.flash = S.flash; w.spellName = S.spell; w.rift = S.rift || null;
    if (S.ob) netObjApply(game, w, S.ob);
  }
  // (2026-12-12: the easing toward the host's places is by time, not by frame, so a 30 fps phone sees the same glide as a PC)
  const ease = 1 - Math.pow(1 - NET.lerp, Math.min(100, Math.max(0, dt || 0)) / 16.7);
  for (const a of w.actors) if (a.tx != null) { a.x += (a.tx - a.x) * ease; a.y += (a.ty - a.y) * ease; }
  if (!w.player) w.player = w.actors[0] || w.player;
}
// the guest's share of the fight, into their own save (with their own clock, not the host's)
const netMine = game => { const c = JSON.parse(JSON.stringify(game.profile)); c.clock = game.net.myClock; return c; };   // (the guest's own profile, with their own clock)
function netRewards(game, w, list) {
  const N = game.net, pr = game.profile, rp = game.refreshPlayer; game.refreshPlayer = () => {};   // (their hero on screen is the host's copy: nothing to rebuild here)
  try {
    for (const e of list) {
      if (e.n <= N.ack) continue; N.ack = e.n;
      if (e.k === 'gold') pr.gold = (pr.gold || 0) + e.v;
      else if (e.k === 'exp') netGainExp(game, e.v);
      else if (e.k === 'kill') netKill(game, w, e.v);
      else if (e.k === 'trade') netApplyTrade(game, e.v);
      else if (e.k === 'partyChest') netPartyChest(game, e.v);
      else if (e.k === 'partyQuest') netPqPaid(game, e.v);
      else if (e.k === 'dungeon') netDungeonPaid(game, e.v);
      else if (e.k === 'feast') netFeastGot(game, e.v);
      else if (e.k === 'stat') bumpStat(e.v);
      else if (e.k === 'statMax' && e.v && e.v.k) { const st = game.profile.stats = game.profile.stats || {}; st[e.v.k] = Math.max(st[e.v.k] || 0, e.v.n || 0); }   // (a record that keeps the highest, like the best combo: combopay.js)   // (a party stat: netsocial.js)
      else if (e.k === 'caveBoss') { netGainExp(game, killExp(e.v.rank) * (10 + e.v.rank)); bumpStat('holeBosses'); questEvent(game, 'cave'); }
      else if (e.k === 'drop') {
        if (e.v.kind === 'coin') { pr.coins = (pr.coins || 0) + 1; game.toast('A Summon Coin! (+1)', '#ffd23f'); }
        else { const d = JSON.parse(JSON.stringify(e.v)); if (d.item && d.item.uid) d.item.uid = uid(); game.pickup(d); N.profDirty = true; }   // (a fresh id from the guest's own counter: the host's could match a card they already have)
      }
    }
  } catch (err) { console.warn('co-op reward', err); }
  game.refreshPlayer = rp;
  saveGame(netMine(game));   // (game.save is off for a guest; this writes only their own profile)
}
// EXP on the guest's own profile (their hero on screen is the host's copy: the new level reaches it through netGuestProfile)
function netGainExp(game, n) {
  const N = game.net, pr = game.profile; if (pr.lv >= MAX_LV) return;
  // LIST2 item 20: the guest's own Heart Wisdom, as game.gainExp gives it alone (heart.js)
  if (n > 0 && typeof heartBonus === 'function' && typeof heartRoll === 'function') { const b = heartBonus(pr, 'wisdom'); if (b) n = heartRoll(n * (1 + b)); }
  pr.exp = (pr.exp || 0) + n; let ups = 0;
  while (pr.lv < MAX_LV && pr.exp >= expNeed(pr.lv)) { pr.exp -= expNeed(pr.lv); pr.lv++; ups++; }
  if (ups) { N.profDirty = true; logAdd(game, `LEVEL UP! You reached Lv ${pr.lv}`, '#ffd23f'); game.levelFx = { t: 0, lv: pr.lv, ups, gains: { hp: LV_GROWTH.hp * ups, mp: LV_GROWTH.mp * ups, atk: Math.round(LV_GROWTH.atk * ups), pts: POINTS_PER_LV * ups } }; }
}
// a kill in the host's world, counted on the guest's side as if they had played it alone: the EXP (a mini boss's bonus too), the
// kill count, and their own quests, daily contracts, season, side quests, story chapter and the zone guardians of their journey
function netKill(game, w, K) {
  const pr = game.profile, m = { sp: K.sp, tier: K.tier, x: K.x, y: K.y, miniBoss: K.mini, guardian: K.guardian, ally: false };
  netGainExp(game, killExp(K.tier) * (K.mini ? 5 : 1));
  pr.stats = pr.stats || {}; pr.stats.kills = (pr.stats.kills || 0) + 1; bumpStat('coopKills'); if (K.mini) bumpStat('miniBosses');
  questEvent(game, 'kill', { sp: K.sp, tier: K.tier, zone: K.zone, mini: !!K.mini });
  if (K.elite) { if (typeof dailyEvent === 'function') dailyEvent(game, 'bounty'); bumpStat('eliteKills'); }   // (an elite down: the daily bounty, foeelite.js)
  storyKill(game, w, m);
  if (K.guardian != null) journeyKill(game, w, m);
  try { netKillHooks(game, w, K); } catch (err) { console.warn('co-op kill hooks', err); }
}
// LIST2 item 20 (2026-11-28): THE HERO-SIDE KILL REWARDS FOR A GUEST. A solo kill runs onMonsterKill's wrapper chain; a guest's
// share of a kill in the host's world comes here instead, so the rewards that belong to the hero (their own save, nothing in the
// host's world) are run for the guest the same way:
//   hollowsoul.js  the level cards in the guest's deck and spell slots gain the kill's worth (hw from the host, else worked out
//                  here), with the guest's own Heart Kinship (heart.js wraps hsoulGain)
//   heart.js       Fortune: the guest's own second chance at the monster's card (a card straight into their collection, since a
//                  drop here would land in a copy of the host's world); Wisdom: in netGainExp above
//   foeelite.js    an elite's bonus EXP (its gold already comes as the host's kill gold; daily bounty and stat are in netKill)
//   morecards.js   the Monster Book's Elite and Giant pages (book.js already wraps netKill for the plain page)
// Not run for a guest, on purpose: everything that drops on the ground (the first card, the featured page's and the wish's second
// chance, a boss's Arcana, the elite's card: those land in the host's world, and whoever is nearest picks them up, as now), the
// host's gold (Golden Touch, Heart Bounty: the guest's gold is the host's figure, sent with it), Flawless (the host tracks each
// friend and sends their EXP), Soul Burst (its timer lives on the machine running the fight), and the host's own world (pets,
// zone events, Layer Mastery, the weekly lord, side-quest bosses). Each runs once, on the guest's machine, on the guest's profile.
function netKillHooks(game, w, K) {
  const N = game.net, pr = game.profile; if (!pr || !K) return;
  const m = { sp: K.sp, tier: K.tier || 0, x: K.x, y: K.y, miniBoss: K.mini, guardian: K.guardian, elite: K.elite, alphaKey: K.ak, mimic: K.mi, ally: false };
  if (typeof hsoulGain === 'function') {
    const lv = () => (pr.cards || []).reduce((t, c) => t + (c && c.hl ? c.hl.lv || 1 : 0), 0), l0 = lv();
    hsoulGain(game, w, K.hw > 0 ? K.hw : typeof hsKillWorth === 'function' ? hsKillWorth(m) : 1);
    if (lv() !== l0) N.profDirty = true;   // (a level card rose: the host's copy of this hero gets its new spell power)
  }
  if (!m.mimic && typeof heartBonus === 'function' && SPECIES[m.sp]) {
    const f = heartBonus(pr, 'fortune');
    if (f && Math.random() < CARD_DROP(m.tier) * f) { game.pickup({ kind: 'card', item: makeCard(m.sp, dropRank(m.tier)) }); N.profDirty = true; }
  }
  if (m.elite && typeof FELITE !== 'undefined') netGainExp(game, killExp(m.tier) * FELITE.exp);
  if (typeof mbookKill === 'function' && typeof mbookPlace === 'function') {
    if (m.elite && SPECIES['el_' + m.sp]) mbookKill(game, 'el_' + m.sp, mbookPlace(w, m.x));
    if (m.alphaKey && SPECIES['gi_' + m.sp]) mbookKill(game, 'gi_' + m.sp, mbookPlace(w, m.x));
  }
}
// (the monster of the kill being counted, for netShare above; kept as a stack so a kill inside a kill can't mix them up)
const NET_KILLM = { m: null };
{ const ok = onMonsterKill; onMonsterKill = (game, w, m, ...a) => { const was = NET_KILLM.m; NET_KILLM.m = m || null; try { return ok(game, w, m, ...a); } finally { NET_KILLM.m = was; } }; }
function netMake(game, s, S) {
  let a = null;
  try {
    if (s.k === 'player') { const N = game.net, pr = s.who === N.gid ? game.profile : s.who === 'h' ? N.host : (N.peers || {})[s.who]; if (!pr) return null; a = makePlayerActor(pr, 0, s.x, s.y); }   // (the host's and the other friends' heroes wait for their profiles, sent every 2 s)
    else if (s.k === 'npc') { if (!D.npcs[s.npc]) return null; a = baseActor('npc', 2, s.x, s.y); a.npc = s.npc; }
    else if (s.pet) { if (!D.npcs['100']) return null; a = baseActor('monster', 0, s.x, s.y); Object.assign(a, { sp: s.sp, pet: { lv: 1 }, petKind: 'pet', tier: s.tr || 0, h: D.npcs['100'].h || 19, scale: s.sc || 1.15, pal: 0, plist: [], passives: {}, ally: true }); }   // (a hound, wolf or drake: an NPC sprite, as pet.js builds it)
    else if (s.pid) { a = baseActor('monster', 0, s.x, s.y); Object.assign(a, { bank: partnerBank(s.pid, s.ppt), heroPartner: true, ally: true, h: 26, label: 'Partner' }); }
    else { if (!SPECIES[s.sp] || (!D.monsters[s.sp] && !s.pet && !s.nb)) return null; a = makeMonster(s.sp, s.tr || 0, s.x, s.y); if (s.pet) a.pet = { lv: 1 }; if (s.nb) a.npcBody = true; a.ally = s.al; }
  } catch (e) { return null; }
  a.netId = s.i; a.x = s.x; a.y = s.y; return a;
}

;
//# sourceMappingURL=zch_20.js.map
