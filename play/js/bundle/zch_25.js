'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_25.js'] = 1;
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
const yardAt = (pr, town) => { const Y = yardOf(pr); if (town == null || town === DIM) return Y; const t = Y.tb[town] || (Y.tb[town] = {}); t.built = t.built || {}; t.kept = t.kept || []; return t; };
// (the Dimensional Farm is joined to every field: a building on any of your farms works there too, its best level: js/dimfarm.js)
const built = (pr, id, town) => town === DIM ? builtLv(pr, id, DIM) > 0 : !!yardAt(pr, town).built[id];
const builtLv = (pr, id, town) => town === DIM ? Math.max(...yardTowns().map(t => t == null || ownsTownHome(pr, t) ? builtLv(pr, id, t) : 0)) : +(yardAt(pr, town).built[id] || 0);   // (0, 1, or 2 with its second level: farmplus.js, 2026-12-24)
// how long an animal takes: half as long for one kept in a Level 2 Barn
const yardMake = (pr, A) => YARD.make / (A && /^(k|t\d+k)\d/.test(A.yardKey || '') && builtLv(pr, 'barn', A.town) > 1 ? 2 : 1);
const yardTowns = () => [null, ...OUTPOSTS.map(O => O.i)];
const farmName = town => town === DIM ? 'the Dimensional Farm' : town == null ? 'Hearthvale' : OUTPOSTS[town].name;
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
function yardState(pr, A) { const at = yardOf(pr).fed[A.yardKey]; return at == null ? 'hungry' : wellClock(pr) >= at + yardMake(pr, A) ? 'ready' : 'busy'; }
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
    game.toast(`Fed ${yardName(pr, A)} the ${A.k} ${ITEMS[food].name.toLowerCase()}. It will have ${YARD.goodsSay[good]} in ${Math.round(yardMake(pr, A) / (DAY.len / 24))} hours`, '#b8ff8a'); return true;
  }
  if (st === 'busy') { const h = Math.ceil((Y.fed[A.yardKey] + yardMake(pr, A) - wellClock(pr)) / (DAY.len / 24)); game.toast(`The ${A.k} is content. ${YARD.goodsSay[good][0].toUpperCase() + YARD.goodsSay[good].slice(1)} in ${h} hour${h === 1 ? '' : 's'}`, '#c9c1a8'); return true; }
  const coop = A.k === 'chicken' && built(pr, 'coop', A.town), rich = Y.rich && Y.rich[A.yardKey], brushed = Y.brushed && Y.brushed[A.yardKey], n = (coop ? 1 + builtLv(pr, 'coop', A.town) : 1) + (rich ? 1 : 0) + (brushed ? 1 : 0) + (yardLove(pr, A) >= YARD.hearts ? 1 : 0) + (Math.random() < farmer(pr).sk.herd * FSK.herd ? 1 : 0);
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
  if (!pr.farm) return; const on = {}; let any = false; for (const t of [...yardTowns(), DIM]) { if ((on[t] = built(pr, 'mill', t)) || built(pr, 'green', t)) any = true; } if (!any) return;
  farmPlots().forEach((c, i) => { const P = pr.farm[i]; if (!P || !P.crop || plotWet(P) || !(on[c.town] || (typeof fpGreen === 'function' && fpGreen(pr, i)))) return; settlePlot(P, pr); P.wet = Date.now() + (CROPS[P.crop].long ? LONG_WET : wetMs(farmer(pr).sk.soak)); });
}
// buying a building (home.js, the Farm Board's lower rows)
function yardBuild(game, id, town, sure) {
  if (town === DIM) town = null;   // (its board builds in Hearthvale's farmyard)
  const pr = game.profile, Y = yardAt(pr, town), F = farmer(pr), B0 = YARD.builds[id], up = Y.built[id] && B0.up && builtLv(pr, id, town) < 2, B = up ? { name: `${B0.name} Lv 2`, ...B0.up } : B0;
  if (town != null && !ownsTownHome(pr, town)) { game.toast(`Buy the house in ${farmName(town)} to build its farm`, '#ffd27a'); return; }
  if (Y.built[id] && !up) { game.toast(`${B.name}: ${B0.up ? B0.up.desc : B.desc}`, '#c9c1a8'); return; }
  if (F.lv < B.lv) { game.toast(`${B.name} needs Farm Level ${B.lv}`, '#ff8a8a'); return; }
  if ((pr.gold || 0) < B.gold) { game.toast(`${B.name} costs ${fmtG(B.gold)}`, '#ff8a8a'); return; }
  // (the second level sits on the same row as the first: a click too many must not spend the gold)
  if (up && !sure && typeof zAsk === 'function') { zAsk({ title: `${B0.name.toUpperCase()} · LEVEL 2?`, name: fmtG(B.gold), nameCol: '#ffe9a8', lines: [B.desc, `For the farm in ${farmName(town)}.`], yes: 'BUILD', no: 'NOT NOW', col: '#ffd27a', onYes: () => yardBuild(game, id, town, true) }); return; }
  for (const P of farmOf(pr)) if (P && P.crop) settlePlot(P, pr);   // (growth so far counts at the old speed)
  pr.gold -= B.gold; Y.built[id] = up ? 2 : true; game.toast(`${B.name} built in ${farmName(town)}! ${B.desc}`, '#ffd23f'); game.save();
}
const yardRows = (pr, town0) => YARD_KEYS.map(id => { const town = town0 === DIM ? null : town0, B0 = YARD.builds[id], F = farmer(pr), one = built(pr, id, town), up = one && B0.up && builtLv(pr, id, town) < 2, has = one && !up, B = up ? { ...B0, ...B0.up, name: `${B0.name} · LEVEL 2` } : has && B0.up ? { ...B0, name: `${B0.name} · LEVEL 2`, desc: B0.up.desc } : B0, sale = town != null && !ownsTownHome(pr, town), can = !sale && F.lv >= B.lv && (pr.gold || 0) >= B.gold;
  return { B, one, draw: B.item ? (x, y) => iconCentered('items', itemIcon(B.item), x, y, 26) : objRow(B.sprite[0], B.sprite[1]), name: `BUILD: ${B.name}`, sub: `${B.desc} · needs Farm Level ${B.lv}`, right: has ? 'BUILT' : sale ? 'LOCKED' : fmtG(B.gold), rightCol: has ? '#ffd23f' : can ? '#8fffb0' : '#9a917c', has, can, sale }; });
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
const plotOpen = (pr, i) => (farmPlots()[i] || {}).town === DIM ? !plotLocked(pr, i) : !!plotsOpen(pr)[i];   // (the Dimensional Farm's all open with its skill)
const openCount = (pr, town) => plotsOf(town).filter(i => plotOpen(pr, i)).length;
function plotBuy(game, town) {
  if (town === DIM) { game.toast('Every plot here came with the skill', '#c9c1a8'); return; }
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
  if (town === DIM) { const n = plotsOf(DIM).length, k = plotsOf(DIM).filter(i => (pr.farm || [])[i] && pr.farm[i].crop).length; return { icon: ITEM2_BASE + 906, name: `DIMENSIONAL FARM  (${k}/${n} planted)`, sub: 'Every Farm Skill and building of yours works here too', right: 'ALL OPEN', rightCol: '#ffd23f' }; }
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
    const got = {}, seeds = {}, keep = [], toast = game.toast, save = game.save;
    game.save = () => {};   // (a whole row is saved once, not once a plot)
    game.toast = (s, col) => {   // the per-plot harvest lines are counted; anything else (Golden Harvest, Farm Level) shows as usual
      const h = /^Harvested (\d+) × (.+?)(?: \+ (\d+) (.+?))?! \(/.exec(s);
      if (h) { got[h[2]] = (got[h[2]] || 0) + +h[1]; if (h[3]) seeds[h[4]] = (seeds[h[4]] || 0) + +h[3]; return; }
      keep.push([s, col]);
    };
    try { for (const j of row) pi(game, j); } finally { game.toast = toast; game.save = save; }
    game.save();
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
  for (const k in Y.fed) { if (now >= Y.fed[k] + yardMake(pr, { yardKey: k, town: /^t\d+k/.test(k) ? +k.match(/\d+/)[0] : null }) && T0[k] !== Y.fed[k]) { T0[k] = Y.fed[k]; n++; } }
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
const crTopSet = () => { const W = wornSets(GAME.profile); delete W.gold; return Object.keys(W).sort((a, b) => W[b].n - W[a].n)[0] || null; };
const crSpare = (pr, g) => !g.gs && !Object.values(pr.eq || {}).includes(g.uid) && !(pr.gearLock || []).includes(g.uid);   // (a locked piece is never broken or combined)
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
  { id: 'dye', icon: M.dyeA, name: 'Dye', desc: 'Change a set piece to the set you wear the most of', fit: g => !!g.set && !g.gs && !!crTopSet() && g.set !== crTopSet(), need: g => [[[M.dyeA, M.dyeS, M.dyeE, M.dyeE][crBand(g.tier)], 1]],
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
const crPieces = (pr, U) => pr.gear.filter(g => U.fit(g) && (!U.bag || crSpare(pr, g)));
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
  if (n === curioList().length) { pr.coins = (pr.coins || 0) + CURIO.last; game.pickup({ kind: 'card', item: rwCard(ZONES[3].mobs.filter(s => D.monsters[s]), CURIO.cardRank) }); game.toast(`The book is full! +${CURIO.last} coins and a rare card`, '#ffd23f'); }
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
const FB = { fieldRows: [['wheat', 'wheat', 'carrot'], ['tomato', 'berry', 'lettuce'], ['pumpkin', 'carrot', 'wheat']], theme: '#4a9a58', tabs: ['FARM', 'SKILLS', 'BUILD', 'VEHICLES'], tabCol: ['#ffd27a', '#b8ff8a', '#8fd8ff', '#ff9a7a'], tile: { w: 165, h: 30, gap: 2 } };   // (tile 34 to 30 high, 2026-12-24: room for the Dimensional Farm's own row)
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
// (2026-12-25) twelve more on a SECOND PAGE (FARM_SKILLS[k].more, listed last, six rows): the page is the one the chosen skill is on, so the
// arrow keys walk on to it, and the button by the title turns it for a finger
const FB_MORE = FARM_KEYS.findIndex(k => FARM_SKILLS[k].more), fbPage = m => m.cur >= FB_MORE ? 1 : 0;
const fbMoreBtn = () => ({ x: PU_R.x + PU_R.w - 88, y: PU_R.y + 5, w: 76, h: 16 });
const fbSkill = i => { if (i >= FB_MORE) { const j = i - FB_MORE; return { x: PU_R.x + 12 + (j % 2) * (FB.tile.w + 6), y: PU_R.y + 25 + Math.floor(j / 2) * (FB.tile.h + FB.tile.gap), w: FB.tile.w, h: FB.tile.h }; }
  const home = !!FARM_SKILLS[FARM_KEYS[i]].home, j = home ? i - FARM_KEYS.findIndex(k => FARM_SKILLS[k].home) : i;
  return { x: PU_R.x + 12 + (j % 2) * (FB.tile.w + 6), y: home ? PU_R.y + 167 + Math.floor(j / 2) * (FB.tile.h + FB.tile.gap) : PU_R.y + 25 + Math.floor(j / 2) * (FB.tile.h + FB.tile.gap), w: FB.tile.w, h: FB.tile.h }; };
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
// (four fit, 2026-12-24: the list moves only when the choice leaves it, so a second click lands on the row it was meant for; the two
// arrows by the title turn it by four, for a finger)
const fbTop = m => { let t = m.yt || 0; const c = m.tab === 2 ? m.cur || 0 : 0; if (c < t) t = c; if (c > t + 3) t = c - 3; return (m.yt = Math.max(0, Math.min(YARD_KEYS.length - 4, t))); };
const fbYardArrow = d => ({ x: PU_R.x + PU_R.w - (d ? 32 : 56), y: PU_R.y + 9, w: 20, h: 18 });
const fbYard = i => ({ x: PU_R.x + 12, y: PU_R.y + 36 + i * 58, w: PU_R.w - 24, h: 52 });
const fbRect = (m, i) => m.tab === 0 ? fbFarmCard(i) : m.tab === 1 ? (i >= FB_MORE ? 1 : 0) === fbPage(m) ? fbSkill(i) : { x: -999, y: -999, w: 0, h: 0 } : m.tab === 3 ? vehRow(i) : i >= fbTop(m) && i < fbTop(m) + 4 ? fbYard(i - fbTop(m)) : { x: -999, y: -999, w: 0, h: 0 };
function fbAct(game, m) {
  const pr = game.profile, F = farmer(pr);
  if (m.tab === 0) { if (m.cur === 0) deliverOrder(game); else plotBuy(game, m.town ?? null); return; }
  if (m.tab === 2) { yardBuild(game, YARD_KEYS[m.cur], m.town ?? null); return; }
  if (m.tab === 3) { vehAct(game, m); return; }
  const key = FARM_KEYS[m.cur], S = FARM_SKILLS[key], cost = farmSkCost(key, F.sk[key]);
  if (F.sk[key] >= S.max) { game.toast(`${S.name} is already maxed`, '#c9c1a8'); return; }
  // (Godly Fisher asks for fish and no points)
  if (S.fish) {
    const have = fishHave(pr); if (have < S.fish) { game.toast(`${S.name} needs ${S.fish} fish in your bag, Fresh or Prize — you have ${have}`, '#ff8a8a'); return; }
    fishPay(pr); F.sk[key] = 1; F.fishAt = Date.now() + FISHER.every; game.save(); game.toast(`${S.name} unlocked · ${S.desc(1)}`, '#9fd8ff'); return;
  }
  if (F.pts <= 0) { game.toast('No farming points — farm more to reach the next Farm Level', '#ff8a8a'); return; }
  if (F.pts < cost) { game.toast(`${S.name} needs ${cost} Farm Points — you have ${F.pts}`, '#ff8a8a'); return; }
  // growth so far counts at the old speed
  if (key === 'thumb' || key === 'rare') for (const P of farmOf(pr)) if (P && P.crop) settlePlot(P, pr);
  F.pts -= cost; F.sk[key]++; if (key === 'can') F.water++;
  if (key === 'sprink') F.sprinkAt = 0;
  if (key === 'hound') adoptPet(game);   // the dog arrives at once
  if (key === 'gift' || key === 'power') game.refreshPlayer();
  game.save(); game.toast(`${S.name} → ${F.sk[key]} · ${S.desc(F.sk[key])}`, '#b8ff8a');
}
function updateFarmMenu(game, m) {
  const k = navInput(), tabTo = t => { m.tab = (t + FB.tabs.length) % FB.tabs.length; m.cur = 0; }; if (k.back) { game.closeMenu(); return; }
  if (hit('Tab') || hit('KeyE')) tabTo(m.tab + 1); if (hit('KeyQ')) tabTo(m.tab - 1); FB.tabs.forEach((_, i) => { const B = FB_TAB(i); if (clicked(B.x, PU.y - 19, B.w, 20)) tabTo(i); });
  const n = fbCount(m), cols = m.tab === 1 ? 2 : 1;
  if (k.u) m.cur = (m.cur + n - cols) % n; if (k.d) m.cur = (m.cur + cols) % n;
  if (cols > 1 && k.l) m.cur = (m.cur + n - 1) % n; if (cols > 1 && k.r) m.cur = (m.cur + 1) % n;
  if (m.tab === 1) { const B = fbMoreBtn(); if (clicked(B.x, B.y, B.w, B.h)) { m.cur = fbPage(m) ? 0 : FB_MORE; return; } }
  for (let i = 0; i < n; i++) { const R = fbRect(m, i); if (clicked(R.x, R.y, R.w, R.h)) { if (m.cur === i) k.ok = true; m.cur = i; } }
  if (m.tab === 2) for (const d of [0, 1]) { const A = fbYardArrow(d); if (clicked(A.x, A.y, A.w, A.h)) { const t = Math.max(0, Math.min(n - 4, fbTop(m) + (d ? 4 : -4))); m.yt = t; m.cur = Math.max(t, Math.min(t + 3, m.cur)); return; } }
  if (m.tab === 3) vehCustom(game, m, k);   // paint and tint (vehicles.js)
  if (m.tab === 0 && m.cur === 0 && (k.l || k.r)) { const F = farmer(game.profile); farmOrder(game.profile); F.oi = (F.oi + (k.r ? 1 : F.orders.length - 1)) % F.orders.length; farmOrder(game.profile); }
  if (m.tab === 0) for (const [d, A] of [[-1, fbOrdArrow(0)], [1, fbOrdArrow(1)]]) if (clicked(A.x, A.y, A.w, A.h)) { const F = farmer(game.profile); farmOrder(game.profile); F.oi = (F.oi + d + F.orders.length) % F.orders.length; farmOrder(game.profile); m.cur = 0; return; }
  if (m.tab !== 3) { const G = fbGatherBtn(); if (hit('KeyH') || (fbRipeHere(game.profile, m.town).length && clicked(G.x, G.y, G.w, G.h))) { fbGather(game, m); return; } }
  if (m.tab === 1 && !fbPage(m)) { const K = fbKeep(); if (clicked(K.x, K.y, K.w, K.h) || (FARM_KEYS[m.cur] === 'seed' && hit('KeyK'))) { fbKeepToggle(game); return; } }
  // (2026-12-19, tester) the AUTO ON/OFF chip: a click or tap, or O while Auto Seed is chosen
  if (m.tab === 1 && !fbPage(m)) { const A = fbAuto(); if (clicked(A.x, A.y, A.w, A.h) || (FARM_KEYS[m.cur] === 'seed' && hit('KeyO'))) { fbAutoToggle(game); return; } }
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
  const pr = game.profile, F = farmer(pr), sh = puShades({ col: FB.theme }), need = farmXpNeed(F.lv), cap = canCap(pr), town = m.town == null ? 'HEARTHVALE' : m.town === DIM ? 'DIMENSIONAL' : OUTPOST_TOWNS[m.town].name.toUpperCase();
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
  else petIn(PU_L.w - 20, ff ? 'FULL FIELD: +30% growth' : `Plant ${fullNeed(ft)} plots for a Full Field bonus`, cx, PU_L.y + 250, ff ? '#8fffb0' : '#b8ae96', 7.5, 'center', false);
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
    petIn(D.w - 78 - (P.right ? textW(P.right, 10) : 0), P.name, D.x + 60, D.y + 20, P.col || '#f0e6d2', 9.5, 'left'); petIn(D.w - 72, P.sub || '', D.x + 60, D.y + 38, '#c8d0e0', 8, 'left', false); if (P.right) text(P.right, D.x + D.w - 12, D.y + 20, P.rightCol || '#ffd23f', 10, 'right');
    // (2026-12-20, farm ideas 8 and 11) your seed bag, in the order card's free band, and the hoe you farm with, at the foot
    { const S = seedIds(pr).slice(0, 7); petInk(S.length ? 'Seeds:' : 'Seeds: none · the Grocer sells them', C.x + 82, C.y + 76, '#9aa4b8', 7, 'left', false);
      ctx.save(); ctx.imageSmoothingEnabled = false; S.forEach((id, j) => { const sx = C.x + 118 + j * 30; iconCentered('items', itemIcon(id), sx, C.y + 76, 12); text(String(itemCount(pr, id)), sx + 8, C.y + 78, '#f0e6d2', 7, 'left'); }); ctx.restore(); }
    { const H = CRAFT.hoe.find(([r]) => matHave(pr, r) > 0); petInk(H ? `Hoe: ${matName(H[0])} · ${Math.round(H[1] * 100)}% chance of one more crop` : 'No hoe yet: craft one at the Workshop for more crops', midR, PU_R.y + 270, H ? '#c8e8a0' : '#9aa4b8', 7, 'center', false); }
    petInk(typeof marketCrop === 'function' ? `Market today: ${ITEMS[marketCrop()].name} sells for double at the Grocer` : 'Plant, water, harvest and tend animals for Farm XP', midR, PU_R.y + 256, typeof marketCrop === 'function' ? '#ffd27a' : '#9aa4b8', 7.5, 'center', false);
  } else if (m.tab === 1) {
    const page = fbPage(m); partnerHeading(page ? 'MORE SKILLS' : 'FARM SKILLS', PU_R.y + 13, now);
    popupButton({ ...fbMoreBtn(), label: page ? '◀ PAGE 1' : 'PAGE 2 ▶', primary: false, col: '#b8ff8a' }, now);
    if (!page) { const hy = PU_R.y + 159, hw = textW('HOME', 8) / 2 + 10; ctx.fillStyle = '#7a5a34'; ctx.fillRect(PU_R.x + 16, hy, midR - hw - PU_R.x - 16, 1); ctx.fillRect(midR + hw, hy, PU_R.x + PU_R.w - 16 - midR - hw, 1); petInk('HOME', midR, hy, '#ffd27a', 8, 'center'); }
    FARM_KEYS.forEach((k, i) => {
      if ((i >= FB_MORE ? 1 : 0) !== page) return;
      const S = FARM_SKILLS[k], l = F.sk[k], R = fbSkill(i), max = l >= S.max, on = m.cur === i, cost = farmSkCost(k, l), cy = R.y + R.h / 2;
      fbCard(R, on, max ? '#ffd23f' : l ? '#8fffb0' : '#563924'); fbSocket(R.x + 19, cy, 13, max ? '#ffd23f' : '#8fffb0', l > 0);
      if (S.npc) npcRow(S.npc)(R.x + 19, cy); else iconCentered('items', S.item ? itemIcon(S.item) : homeIcon(S.icon), R.x + 19, cy, 16);
      petInk(S.name, R.x + 38, R.y + 10, on ? '#ffffff' : '#e0e6f0', 8.5, 'left');
      if (S.max === Infinity) petInk(`Level ${l} · no limit`, R.x + 38, R.y + 22.5, l ? '#8fffb0' : '#c9c1a8', 7, 'left', false);
      else { const w = Math.min(10, (R.w - 50) / S.max - 2); for (let p = 0; p < S.max; p++) { ctx.fillStyle = p < l ? (max ? '#ffd23f' : '#8fffb0') : 'rgba(0,0,0,0.55)'; ctx.fillRect(R.x + 38 + p * (w + 2), R.y + 20, w, 6); ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 0.5; ctx.strokeRect(R.x + 38.25 + p * (w + 2), R.y + 20.25, w - 0.5, 5.5); } }
      if (!max) { const ok = S.fish ? fishHave(pr) >= S.fish : F.pts >= cost, cs = S.fish ? `${S.fish} fish` : `${cost} pt`, bw = Math.max(23, textW(cs, 7) + 8), by = R.x + 38 + textW(S.name, 8.5) > R.x + R.w - 8 - bw ? R.y + R.h - 14 : R.y + 4;   // (a long name at the large text size: the price goes under it)
        ctx.fillStyle = ok ? '#2a6a3a' : 'rgba(0,0,0,0.5)'; rrect(ctx, R.x + R.w - 4 - bw, by, bw, 11, 3); ctx.fill(); text(cs, R.x + R.w - 4 - bw / 2, by + 5.5, ok ? '#d8ffd8' : '#9aa4b8', 7); }
      if (k === 'seed') { const K = fbKeep(), kon = !!F.keepSeed; ctx.fillStyle = kon ? '#24505e' : 'rgba(0,0,0,0.55)'; rrect(ctx, K.x, K.y, K.w, K.h, 3); ctx.fill(); ctx.strokeStyle = kon ? '#8fd8ff' : '#563924'; ctx.lineWidth = 0.7; rrect(ctx, K.x + 0.4, K.y + 0.4, K.w - 0.8, K.h - 0.8, 3); ctx.stroke(); text(`KEEP 1 ${kon ? 'ON' : 'OFF'}`, K.x + K.w / 2, K.y + K.h / 2 + 0.5, kon ? '#d8f4ff' : '#b8ae96', 7); }
      // (2026-12-19, tester) Auto Seed's ON/OFF switch, the same chip look: green when on
      if (k === 'seed') { const A = fbAuto(), aon = !F.autoSeedOff; ctx.fillStyle = aon ? '#2a6a3a' : 'rgba(0,0,0,0.55)'; rrect(ctx, A.x, A.y, A.w, A.h, 3); ctx.fill(); ctx.strokeStyle = aon ? '#8fffb0' : '#a05a4a'; ctx.lineWidth = 0.7; rrect(ctx, A.x + 0.4, A.y + 0.4, A.w - 0.8, A.h - 0.8, 3); ctx.stroke(); text(`${A.long ? 'AUTO ' : ''}${aon ? 'ON' : 'OFF'}`, A.x + A.w / 2, A.y + A.h / 2 + 0.5, aon ? '#d8ffd8' : '#ffb8a8', 7); }
    });
    const key = FARM_KEYS[m.cur], S = FARM_SKILLS[key], l = F.sk[key], max = l >= S.max, cost = farmSkCost(key, l), X = PU_R.x + 12, Y = PU_R.y + 233, W = PU_R.w - 24;
    ctx.fillStyle = 'rgba(22,15,9,0.72)'; rrect(ctx, X, Y, W, 41, 5); ctx.fill(); ctx.strokeStyle = '#563924'; ctx.lineWidth = 0.8; rrect(ctx, X + 0.5, Y + 0.5, W - 1, 40, 5); ctx.stroke();
    const how = max ? 'Fully learned' : S.fish ? `${fishHave(pr) >= S.fish ? 'Enter: give' : 'Needs'} ${S.fish} fish, Fresh or Prize in any mix (you have ${fishHave(pr)})` : F.pts >= cost ? `Enter: spend ${cost} point${cost > 1 ? 's' : ''}` : `Needs ${cost} Farm Point${cost > 1 ? 's' : ''}: level up your farm`;
    petInk(`Now: ${key === 'seed' && l && F.autoSeedOff ? 'switched OFF, harvested plots stay empty' : S.desc(l)}`.slice(0, 66), X + 7, Y + 11, '#d8d8e0', 7, 'left', false); if (!max) petInk(`Next: ${S.desc(l + 1)}`.slice(0, 66), X + 7, Y + 23, '#8fffb0', 7, 'left', false);
    // (2026-12-19, tester) Auto Seed's hint names both of its switches
    petInk(key === 'seed' ? `${how} · O: Auto Seed ${F.autoSeedOff ? 'OFF' : 'ON'} · K: keep 1 ${F.keepSeed ? 'ON' : 'OFF'}` : how, X + 7, Y + 34, '#9aa4b8', 7, 'left', false);
  } else {
    partnerHeading(m.town == null || m.town === DIM ? 'THE FARMYARD' : `THE ${OUTPOSTS[m.town].name.toUpperCase()} FARMYARD`, PU_R.y + 18, now);
    const top0 = fbTop(m); text(`${m.cur + 1} / ${YARD_KEYS.length}`, PU_R.x + 14, PU_R.y + 18, '#ffe9a8', 7.5, 'left');
    for (const d of [0, 1]) { const A = fbYardArrow(d), on = d ? top0 < YARD_KEYS.length - 4 : top0 > 0; ctx.fillStyle = 'rgba(22,15,9,0.82)'; rrect(ctx, A.x, A.y, A.w, A.h, 3); ctx.fill(); ctx.strokeStyle = on ? '#e8b84a' : '#563924'; ctx.lineWidth = 1; rrect(ctx, A.x + 0.5, A.y + 0.5, A.w - 1, A.h - 1, 3); ctx.stroke(); text(d ? '▼' : '▲', A.x + A.w / 2, A.y + A.h / 2, on ? '#ffe9a8' : '#7a6a58', 8); }
    yardRows(pr, m.town ?? null).forEach((r, i) => {
      if (i < top0 || i >= top0 + 4) return;
      const R = fbYard(i - top0), has = r.has, B = r.B, can = r.can; fbCard(R, m.cur === i, has ? '#ffd23f' : can ? '#8fffb0' : '#563924'); fbSocket(R.x + 28, R.y + R.h / 2, 19, has ? '#ffd23f' : '#8fd8ff', has); r.draw(R.x + 28, R.y + R.h / 2);
      petInk(B.name, R.x + 56, R.y + 16, m.cur === i ? '#ffffff' : '#e0e6f0', 10, 'left'); inkIn(R.w - 78 - textW(r.right, 10), B.desc, R.x + 56, R.y + 29, '#c8d0e0', 7.5, 'left', false, petInk); petInk(has ? 'Built: working for this farm' : r.sale ? `Buy the house in ${OUTPOSTS[m.town].name} first` : `Needs Farm Level ${B.lv}`, R.x + 56, R.y + 41, has ? '#ffd23f' : !r.sale && F.lv >= B.lv ? '#8fffb0' : '#ff9a8a', 7.5, 'left', false); text(r.right, R.x + R.w - 12, R.y + R.h / 2, r.rightCol, 10, 'right');
    });
  }
}

;
//# sourceMappingURL=zch_25.js.map
