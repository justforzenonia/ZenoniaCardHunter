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
