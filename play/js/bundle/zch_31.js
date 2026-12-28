'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_31.js'] = 1;
// ==== js/rockcaves.js ====
'use strict';
// ROCK CAVES: real caves to wander, in the original game's own dark cave style: map z2f (tiles_2) is a true cave, rock walls
// with rounded corners round black rock on a dark stone floor. Rather than guess which wall piece goes where, the builder
// LEARNS it from that map (and z2g): for every 3x3 pattern of rock and floor, the tile the original uses there. A cave is
// laid out the way z2f is, square rooms joined by square tunnels (on a 2-tile grid, so every shape is one the original
// has), then each cell gets the learned tile for its pattern. Floors are the plain stone tiles only (no bones or skulls).
// Each cave is grown from a seed (so it is the same every visit) and entered like a house (houses.js enterHouse with role
// 'rockcave'): walk back onto the way in to leave. It is dark inside: a soft light goes with you.
// (The black holes are called "caves" in caves.js; these are a different thing: w.rockCave.)
const RCAVE = {
  ts: 2, learnFrom: ['z2f', 'z2g'], BW: 18, BH: 14, B: 2, rooms: [6, 8],
  floor: 29, floorVar: [30, 9, 10, 19, 20, 89], varChance: 0.1,   // (ground values: tile + 1; 39/40 are a ribcage and a bone, 130 a hole)
  dark: 0.5, light: 150,   // the darkness, and the radius of the light round the hero (screen px; 0.6 and 130 until 2026-12-01: "hard to see")
};
let RCAVE_TAB = null;
function rcLearn() {
  if (RCAVE_TAB) return RCAVE_TAB; const tab = {};
  for (const k of RCAVE.learnFrom) {
    const M = MAPS[k]; if (!M) continue; const W = M.w, H = M.h, S = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? 1 : M.solid[y * W + x] ? 1 : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!S(x, y)) continue;
      let key = 0, b = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { key |= S(x + dx, y + dy) << b; b++; }
      const pair = `${M.ground[y * W + x] & 0xff}:${M.overlay ? M.overlay[y * W + x] & 0xff : 0}`, T0 = tab[key] || (tab[key] = {}); T0[pair] = (T0[pair] || 0) + 1;
    }
  }
  for (const k in tab) tab[k] = Object.entries(tab[k]).sort((a, b) => b[1] - a[1])[0][0].split(':').map(Number);   // the commonest for each pattern
  return (RCAVE_TAB = tab);
}
function buildRockCave(seed, opt = {}) {
  const r = seededRng(seed >>> 0), BW = RCAVE.BW, BH = RCAVE.BH, B = RCAVE.B, W = BW * B, H = BH * B;
  const G = Array.from({ length: BH }, () => Array(BW).fill(1)), rooms = [], want = RCAVE.rooms[0] + Math.floor(r() * (RCAVE.rooms[1] - RCAVE.rooms[0] + 1));
  for (let k = 0; k < 80 && rooms.length < want; k++) {
    const w = 2 + Math.floor(r() * 4), h = 2 + Math.floor(r() * 3), x = 1 + Math.floor(r() * (BW - w - 2)), y = 1 + Math.floor(r() * (BH - h - 2));
    if (rooms.some(R => x < R.x + R.w + 1 && x + w + 1 > R.x && y < R.y + R.h + 1 && y + h + 1 > R.y)) continue;
    rooms.push({ x, y, w, h }); for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) G[yy][xx] = 0;
  }
  rooms.sort((a, b) => a.x - b.x);
  for (let i = 1; i < rooms.length; i++) {   // each room to the next by a tunnel with one bend
    const a = rooms[i - 1], b = rooms[i]; let x = a.x + (a.w >> 1), y = a.y + (a.h >> 1); const tx = b.x + (b.w >> 1), ty = b.y + (b.h >> 1);
    if (r() < 0.5) { while (x !== tx) { G[y][x] = 0; x += Math.sign(tx - x); } while (y !== ty) { G[y][x] = 0; y += Math.sign(ty - y); } }
    else { while (y !== ty) { G[y][x] = 0; y += Math.sign(ty - y); } while (x !== tx) { G[y][x] = 0; x += Math.sign(tx - x); } }
    G[y][x] = 0;
  }
  const S = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? true : G[Math.floor(y / B)][Math.floor(x / B)] === 1;
  const tab = rcLearn(), M = blankMap(W, H, RCAVE.ts, 0), full = tab[511] || [1, 0];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (!S(x, y)) { M.ground[i] = r() < RCAVE.varChance ? RCAVE.floorVar[Math.floor(r() * RCAVE.floorVar.length)] : RCAVE.floor; M.overlay[i] = 0; M.solid[i] = 0; continue; }
    let key = 0, b = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { key |= (S(x + dx, y + dy) ? 1 : 0) << b; b++; }
    const [g, o] = tab[key] || full; M.ground[i] = g | 0x100; M.overlay[i] = o; M.solid[i] = 1;
  }
  // the way in: the open spot lowest down (nearest the middle); the way on (deeper): the open spot farthest from it
  let ent = null, bd = 1e9;
  for (let y = H - 2; y > 1 && !ent; y--) for (let x = 1; x < W - 1; x++) if (!S(x, y) && !S(x, y - 1)) { const d = Math.abs(x - W / 2); if (d < bd) { bd = d; ent = [x, y]; } }
  if (!ent) ent = [W >> 1, H - 4];
  const entry = [ent[0] * T + 8, ent[1] * T + 12];
  let far = ent, fd = -1;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (!S(x, y) && !S(x, y + 1) && !S(x - 1, y) && !S(x + 1, y)) { const d = Math.hypot(x - ent[0], (y - ent[1]) * 1.2); if (d > fd) { fd = d; far = [x, y]; } }
  Object.assign(M, { name: opt.name || 'Cave', entry, spawn: entry, deep: [far[0] * T + 8, far[1] * T + 12], open: (x, y) => !S(x, y) });
  floodReach(M, ent[0], ent[1]);
  return M;
}
// the darkness: drawn over the cave, with a soft hole of light round the hero and any glowing thing (w.rockCave.lights)
const RCAVE_DARK = document.createElement('canvas');
const RC_DAY = { r: 84, a: 0.9, dy: 16, tint: 0.32 };
const RC_OUT = { top: 40, foot: 64 };   // the way-out sign's room on screen (2026-12-01): below the top HUD, above the spell bar   // the daylight at the way out: its reach, how much dark it lifts, how far below the exit spot it centres, its glow
function drawRockCaveDark(w) {
  const C = w.rockCave || w.rcGarden, cam = w.cam; if (!C || !cam) return;
  // (LAG REPORT XFVKAU, 2026-12-07: the veil is a flat colour with soft round holes, so it is drawn at one pixel per game pixel and
  // put down scaled up smoothly: the same look, a quarter or less of the pixels cleared, filled and cut every frame)
  const DR = Math.min(RES, DARK_RES);
  if (RCAVE_DARK.width !== VW * DR) { RCAVE_DARK.width = VW * DR; RCAVE_DARK.height = VH * DR; }
  const g = RCAVE_DARK.getContext('2d'); g.setTransform(DR, 0, 0, DR, 0, 0);
  g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, VW, VH);
  const dk = rcLook(C.cave).dark; g.fillStyle = `rgba(${dk},${C.cave && C.cave.garden ? RC_GARDEN.dark : RCAVE.dark})`; g.fillRect(0, 0, VW, VH);
  g.globalCompositeOperation = 'destination-out';
  const Z = w.zoom || ZOOM, hole = (wx, wy, r, a) => {
    const x = (wx - cam.x) * Z, y = (wy - cam.y) * Z; if (x < -r || y < -r || x > VW + r || y > VH + r) return;
    const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, `rgba(0,0,0,${a})`); rg.addColorStop(0.55, `rgba(0,0,0,${a * 0.75})`); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  };
  const p = w.player; if (p) hole(p.x, p.y - 12, RCAVE.light, 0.95);
  for (const L of C.lights || []) hole(L.x, L.y, L.r || 40, L.a || 0.8);
  // DAYLIGHT AT THE WAY OUT (2026-11-07): on the first floor, light from outside spills in through the opening you came in by,
  // warm by day and a soft moonlit blue at night, so the way out is easy to find in the dark
  // (2026-12-01, the user: "When entering Cave hard to see or know where the exits are": the way out is lit on every floor now,
  // a softer lantern glow below the first, and drawRcFront signs it)
  const out = w.entry, day = out && C.floor === 0, nk = day && window.GAME && GAME.profile && typeof nightK === 'function' ? nightK(GAME.profile) : 0;
  if (out) hole(out.x, out.y + RC_DAY.dy, day ? RC_DAY.r : RC_DAY.r * 0.75, day ? RC_DAY.a * (1 - 0.45 * nk) : RC_DAY.a * 0.8);
  resetView(); { const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true; ctx.drawImage(RCAVE_DARK, 0, 0, VW, VH); ctx.imageSmoothingEnabled = sm; }
  if (day) { const x = (out.x - cam.x) * Z, y = (out.y + RC_DAY.dy - cam.y) * Z, rg = ctx.createRadialGradient(x, y, 0, x, y, RC_DAY.r * Z);
    const col = nk > 0.5 ? '150,175,255' : '255,238,196';
    rg.addColorStop(0, `rgba(${col},${RC_DAY.tint * (1 - 0.4 * nk)})`); rg.addColorStop(1, `rgba(${col},0)`);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rg; ctx.fillRect(0, 0, VW, VH); ctx.restore(); }
  // a faint warm tint where the hero's light falls
  if (p) { const x = (p.x - cam.x) * Z, y = (p.y - 12 - cam.y) * Z, rg = ctx.createRadialGradient(x, y, 0, x, y, RCAVE.light * 0.8);
    rg.addColorStop(0, 'rgba(255,200,130,0.10)'); rg.addColorStop(1, 'rgba(255,200,130,0)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rg; ctx.fillRect(0, 0, VW, VH); ctx.restore(); }
}
{
  const dw = drawWorld;
  drawWorld = (world, cam, bg, now) => { const r = dw(world, cam, bg, now); if (world && (world.rockCave || world.rcGarden)) drawRockCaveDark(world); return r; };
}
// ================================================================ THE CAVES OUT IN THE WILDS
// About two areas in five have a cave mouth (the game's own mossy cave mouth, object 016), in the same spot every time
// (chosen by the world seed). Walk up into it to go in. A cave is three short floors: stairs down (object 062) at the far
// end of the first two, and at the bottom a calm CAVE KEEPER beside a chest that is yours once the keeper rests (once a day).
// Each floor has a few of the area's monsters, rocks and stalagmites, softly glowing crystals (their light shows in the dark),
// and two things to gather with Enter: a gold-ore pile and a small crystal (once a day each). Some caves hide an old
// temple archway on the last floor: the ANCIENT RUINS (the original game's unused sun-temple maps, cave0-cave3), lit,
// with a few monsters, two chests and a guardian. Caves are for solo play for now (online, the mouth stays shut).
const RC = {
  share: 0.4, floors: 3, mobs: [3, 4, 5], hold: 120, reach: 22,
  names: [['Mossy Hollow', 'Fern Grotto', 'Dewdrop Cave', 'Rootwind Burrow', 'Pebble Den'], ['Glowcap Grotto', 'Moonlit Hollow', 'Whisper Cave', 'Firefly Den', 'Twilight Burrow'],
          ['Ember Den', 'Dripstone Cavern', 'Sunken Hollow', 'Amber Grotto', 'Ash Burrow'], ['Frost Grotto', 'Crystal Hollow', 'Icicle Cave', 'Snowmelt Den', 'Shiver Burrow']],
  decor: [['292', 2, 1], ['292', 3, 1], ['292', 4, 1], ['292', 5, 1], ['032', 0, 1], ['245', 1, 1], ['205', 0, 1], ['226', 1, 0], ['226', 2, 0], ['245', 0, 1]],
  crystals: [['264', 15], ['264', 16], ['264', 17], ['264', 18], ['264', 19]],
  ore: { gold: z => 60 + 50 * z, coin: 0.12 }, crystal: { coins: 1, gold: z => 30 + 30 * z },
  keeperHp: 6, ruinsShare: 0.5,
};
const rcHash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h ^ WORLD_SEED) >>> 0; };
const rcToday = (pr, k) => !!(pr.rcDone && pr.rcDone[k] === dayNo());
const rcMark = (pr, k) => { const d = dayNo(); pr.rcDone = pr.rcDone || {}; for (const q in pr.rcDone) if (pr.rcDone[q] !== d) delete pr.rcDone[q]; pr.rcDone[k] = d; };
// the caves of this world (2026-11-07): a cave is a hole cut into the rock face of a plateau (plateaus.js), so only areas
// with a cliff have one (about one in four). One per area, in the same spot every time (chosen by the world seed), on the
// face away from its stairs. C.x / C.y: the ground just in front of the hole; C.fx: its centre, C.ft / C.fb: the face's top
// and bottom in px.
const RC_WALL = { w: 26, stairGap: 3, edge: 2 };
const RC_BOOK = { list: null };
// (2026-12-20, the user: "the food cave should appear 95% of the time and the dungeon cave should appear 5%": share 0.95, no
// minimum per land, so many worlds have no dungeon cave at all; the draw stays seeded per cave)
// GARDEN CAVES (2026-12-09, the user: "some caves are just a beautiful cave with plants and material"): about one cave in four
// (seeded, as C.ruins is) is a quiet garden: one floor, no monsters, keeper, traps or hazards, a softer dark, plants in small
// clusters round a bush, vines at the foot of the rock, soft glow crystals, a little lily pool, and herbs, gold ore and glow
// crystals to gather with Enter (once a day each; herbs as the Wilds' herb spots give, nodes.js, now and then a Moonflower Seed).
// Its floor: the dusk woods' own twilight caves and, in the desert, its temple with the pool (no spikes or poison there), else
// the plain earthy caves with their spike holes, bones and skulls floored over; chests, crates and black spires are taken out. Plants are the game's own objects (never bank
// 222's moss or bank 18's spires).
const RC_GARDEN = {
  share: 0.95, dark: 0.36, tag: 'a quiet garden cave', hello: 'a quiet garden cave. Herbs to gather',
  names: [['Fernlight Grotto', 'Bloomwell Hollow', 'Dewpetal Cave', 'Leafsong Den', 'Bellflower Grotto'], ['Glowpetal Grotto', 'Moonbloom Hollow', 'Starfern Cave', 'Nightlily Den', 'Lumen Garden'],
          ['Sunpetal Grotto', 'Emberbloom Hollow', 'Warmleaf Cave', 'Honeyfern Den', 'Amberbloom Garden'], ['Snowbell Grotto', 'Frostfern Hollow', 'Winterbloom Cave', 'Icepetal Den', 'Hearthleaf Garden'],
          ['Oasis Grotto', 'Palmshade Hollow', 'Sandlily Cave', 'Duneflower Den', 'Mirage Garden']],
  maps: { 1: ['op001', 'op004', 'op072', 'op074', 'op149'], 4: ['od049'], any: ['oc087', 'oc040'] },
  strip: new Set([3, 17, 18, 322]), bare: { 2: { ground: [130, 39, 40], overlay: [13] }, 202: { overlay: [129, 95] } },
  look: { crystals: [['264', 15], ['264', 16], ['264', 17], ['264', 18], ['264', 19]], decor: [], glow: '#a8f0d0', dark: '6,14,12', mote: '230,255,200' },
  lightsN: 5, clusters: 9, perCluster: [3, 6], scatter: 16, vines: 6, vineGap: 44, flowerGap: 9,
  bushes: [['202', 5], ['011', 1], ['001', 3], ['043', 0], ['202', 0]],
  flowers: [['202', 8], ['066', 1], ['066', 2]],
  vine: [['202', 3], ['202', 4]],
  pool: [[0, 0, '226', 3, 1], [-13, 3, '226', 3, 0], [12, 4, '226', 3, 0], [2, 9, '226', 2, 0]],
  nodes: [['herb', 3], ['ore', 2], ['crystal', 2]], art: { herb: ['202', 1], ore: ['242', 1], crystal: ['264', 16] },
  glow: { herb: '#b8ffc8', ore: '#ffd27a', crystal: '#c8a8ff' }, herbN: [2, 3], seed: 0.15,
  col: { hello: '#bff0c8', herb: '#a8f0c0', ore: '#ffd27a', crystal: '#c8a8ff', all: '#bff0c8' },
};
// THE FOOD CAVE'S CHEST (2026-12-20, the user: "in a food cave its 99% food laid out in 1 floor with a fast mimic in the middle its
// x2 the move speed and has x2 the attackspeed and damage as the one out side if defeated it drops random amount of food and seeds
// from 10-30, but most of the time 75% of the time its a regular chest with 5-10 seed types"; once a day; the full x2 bite, 60%).
// spots: gathering spots, each herbs but for other (ore or a glow crystal). The chest stands in the middle of the cave; opened, it
// is a fast mimic one time in four (mimic), else seedTypes different seeds, seedEach of each. The mimic: fast times the speed, the
// attack speed and the bite of a Wilds one (mimic.js), and beaten it drops loot food and seeds in all (crops and seeds).
const RC_FOOD = { spots: 7, other: 0.01, mimic: 0.25, seedTypes: [5, 10], seedEach: [1, 2], loot: [10, 30], fast: 2, near: 26, outT: 1800 };
const rcFoodRoll = ([a, b]) => a + Math.floor(Math.random() * (b - a + 1));
const rcFoodIds = kind => Object.keys(ITEMS).filter(id => ITEMS[id].kind === kind);
// the chest's spot: the open, reachable floor tile nearest the middle of everything reachable (rcPlacer keeps it clear of the
// walls and never lets it cut a path), then lit gold; used (rcMap's) keeps the garden's own dressing off it
function rcFoodChestSpot(M, open, ex, ey, used) {
  const W = M.w; let sx = 0, sy = 0, n = 0;
  for (let i = 0; i < W * M.h; i++) if (M.reach[i] && !M.solid[i]) { sx += i % W; sy += (i / W) | 0; n++; }
  if (!n) return;
  const P = rcPlacer(M, open, ex, ey), cx = sx / n, cy = sy / n;
  let best = null, bd = 1e9;
  for (let y = 2; y < M.h - 2; y++) for (let x = 2; x < W - 2; x++) {
    if (!open(x, y) || !open(x - 1, y) || !open(x + 1, y) || !open(x, y + 1) || Math.hypot(x - ex, y - ey) < 5) continue;
    const d = Math.hypot(x - cx, y - cy); if (d < bd) { bd = d; best = [x, y]; }
  }
  if (!best) return;
  const [x, y] = P.force('003', 0, best[0] * T + 8, best[1] * T + 14, 1);
  M.rcFood = { x, y: y - 4 }; M.rcLights.push({ x, y: y - 10, r: 40, a: 0.75, glow: '#ffd27a', food: true });
  const tx = Math.floor(x / T), ty = Math.floor((y - 6) / T); used.push([tx, ty], [tx - 1, ty], [tx + 1, ty], [tx, ty + 1]);
}
// THE WAY IN MUST WORK (2026-12-09, the user: "some caves cant enter"): a cave goes only where the hero can stand across the
// whole door (RC_DOOR.side either side of its middle, inside the band zoneDoorNear reads) and walk from there out to the area's
// ground (a small walk on an RC_DOOR.step grid through the map's reach, round anything solid, out to RC_DOOR.far). Whatever
// stands in the door's approach (its width plus RC_DOOR.margin, from the face's foot down RC_DOOR.bot) goes, measured by its
// real collision box (or, with none, by its picture's foot); camps, chests and bridges stay, and count as in the way.
const RC_DOOR = { hw: 16, margin: 6, top: 2, bot: 30, stand: [2, 6, 12, 18], side: 8, far: 72, room: 104, step: 4 };
const rcKeepObj = o => !!(o.ground || o.chest || o.rcChest || o.mimic || (o.bank === '046' && (o.fi === 2 || o.fi === 3)) || (typeof TENT !== 'undefined' && TENT.banks && TENT.banks[`${o.bank}:${o.fi}`]));
// (2026-12-22, lag report ERFDP8: the first frame of a new world ran rcCaves, ~15 door tests, each going through all ~44,000 of the
// world's objects for the ~200 near the door: 45 ms here, the town's 581-719 ms frames on the user's phone after ADVENTURE.
// rcCaves passes ix, rcDoorIndex: the objects in RC_IX.px wide columns by x, so a test reads only the columns round the door.
// The same objects are tested as before: any with an x that is not a number in every test, as the plain loop did, and none
// that rcDoorClear has taken out since, ix.gone. Their order differs, which nothing here reads: clear goes into a Set,
// near is only searched.)
const RC_IX = { px: 256 };
function rcDoorIndex(w) {
  const cols = new Map(), odd = [];
  for (const o of w.objects || []) {
    const c = Math.floor(o.x / RC_IX.px);
    if (!Number.isFinite(c)) { odd.push(o); continue; }
    let L = cols.get(c); if (!L) cols.set(c, L = []); L.push(o);
  }
  return { cols, odd, gone: new Set() };
}
function rcDoorTest(w, fx, fb, ix) {
  const Q = RC_DOOR, m = w.map, x0 = fx - Q.hw - Q.margin, x1 = fx + Q.hw + Q.margin, y0 = fb - Q.top, y1 = fb + Q.bot, clear = [], near = [];
  if (!m || !m.reach) return { ok: false, clear, why: 'no map' };
  let objs = w.objects || [];
  if (ix) {
    objs = ix.odd.slice();
    for (let c = Math.floor((fx - Q.room - 120) / RC_IX.px), c1 = Math.floor((fx + Q.room + 120) / RC_IX.px); c <= c1; c++) { const L = ix.cols.get(c); if (L) for (const o of L) if (!ix.gone.has(o)) objs.push(o); }
  }
  for (const o of objs) {
    if (Math.abs(o.x - fx) > Q.room + 120) continue;
    const b = o.box, rec = b ? null : objRec(o.bank, o.fi), foot = o.bottom != null ? o.bottom : o.y;
    const inBox = !!b && b.x < x1 && b.x + b.w > x0 && b.y < y1 && b.y + b.h > y0;
    const inPic = !b && !!rec && o.x + rec[4] < x1 && o.x + rec[4] + rec[2] > x0 && foot > fb - 4 && foot < y1;
    if ((inBox || inPic) && !rcKeepObj(o)) { clear.push(o); continue; }
    if (b && b.x < fx + Q.room + 8 && b.x + b.w > fx - Q.room - 8 && b.y < fb + Q.room + 8 && b.y + b.h > fb - 8) near.push(b);
  }
  const can = (x, y) => mapReach(m, x, y) && !mapSolidAt(m, x - 4, y) && !mapSolidAt(m, x + 4, y) && !near.some(b => x > b.x - 3 && x < b.x + b.w + 3 && y > b.y && y < b.y + b.h + 2);
  const ys = [-Q.side, 0, Q.side].map(dx => Q.stand.find(dy => can(fx + dx, fb + dy)));
  if (ys.some(v => v === undefined)) return { ok: false, clear, why: 'no room at the door' };
  const sx = fx, sy = fb + ys[1], S = Q.step, seen = new Set(['0,0']), q = [[sx, sy]];
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i]; if (Math.hypot(x - sx, y - sy) >= Q.far) return { ok: true, clear, at: { x: sx, y: sy } };
    for (const [dx, dy] of [[S, 0], [-S, 0], [0, S], [0, -S]]) {
      const nx = x + dx, ny = y + dy, k = `${(nx - sx) / S},${(ny - sy) / S}`;
      if (seen.has(k) || Math.abs(nx - fx) > Q.room || ny < fb - Q.top || ny > fb + Q.room) continue;
      seen.add(k); if (can(nx, ny)) q.push([nx, ny]);
    }
  }
  return { ok: false, clear, why: 'walled in' };
}
function rcDoorClear(w, list) {
  if (!list || !list.length) return; const gone = new Set(list), O = w.objects || [];
  for (let i = O.length - 1; i >= 0; i--) if (gone.has(O[i])) O.splice(i, 1);
  w._grid = null;
}
function rcCaves(w) {
  if (w._rcCaves) return w._rcCaves; const out = [], seen = new Set(), ix = rcDoorIndex(w);
  for (const P of (typeof PLAT !== 'undefined' ? PLAT.list : [])) {
    const ri = regionIndexAt(P.x * T + 8), R = REGIONS[ri]; if (!R || R.zone < 0 || seen.has(ri)) continue;
    const r = seededRng(rcHash('rc' + ri)), cols = [];
    for (const gap of [RC_WALL.stairGap, 2]) {   // (a narrow plateau: the hole may sit a column closer to the stairs)
      for (let c = P.x + RC_WALL.edge; c <= P.x + P.w - RC_WALL.edge - 2; c++) if (c + 1 < P.sx - gap + 2 || c > P.sx + 1 + gap - 1) cols.push(c);
      if (cols.length) break;
    }
    if (!cols.length) continue;
    const fb = (P.y + P.h) * T, ft = (P.y + P.h - P.f) * T, c0 = Math.floor(r() * cols.length);
    // (2026-12-09, the user: "some caves cant enter": the seeded column must pass rcDoorTest; if it does not, the next columns
    // along the same face are tried before this plateau is given up)
    let fx = 0, test = null;
    for (let k = 0; k < cols.length && !test; k++) { if (P.foot && [0, 1].some(d => { const c = cols[(c0 + k) % cols.length] - P.x + d; return P.foot[c] !== P.h || P.face[c] !== P.h - P.f; })) continue; const x = (cols[(c0 + k) % cols.length] + 1) * T, t = rcDoorTest(w, x, fb, ix); if (t.ok) { fx = x; test = t; } }
    if (!test) continue;
    rcDoorClear(w, test.clear); for (const o of test.clear) ix.gone.add(o);
    seen.add(ri);
    // (the seeded draws keep their old order, column, name, ruins, so every older cave keeps its name; the garden draw comes last)
    const names = RC.names[R.zone] || RC.names[0], ni = Math.floor(r() * names.length), ruins = r() < RC.ruinsShare, garden = r() < RC_GARDEN.share;
    const list = garden ? RC_GARDEN.names[R.zone] || RC_GARDEN.names[0] : names, used = out.filter(o => o.zone === R.zone).map(o => o.name);
    // (2026-11-08: no two caves in one land share a name: from the seeded pick, the next free name; all used: "II", "III"...)
    const pickName = i0 => { for (let k = 0; k < list.length; k++) { const nm = list[(i0 + k) % list.length]; if (!used.includes(nm)) return nm; } let n = 2; while (used.includes(list[i0] + ' ' + ['', '', 'II', 'III', 'IV', 'V', 'VI'][n])) n++; return list[i0] + ' ' + (['', '', 'II', 'III', 'IV', 'V', 'VI'][n] || n); };
    out.push({ ri, zone: R.zone, ts: MAPS[P.map] && MAPS[P.map].tileset, x: fx, y: fb + 4, fx, ft, fb, name: pickName(ni % list.length), ruins: ruins && !garden, garden, kind: garden ? 'garden' : 'cave', key: 'rc' + ri });
  }
  RC_BOOK.list = out;   // (kept for the Journal's CAVES page, which may open indoors)
  return (w._rcCaves = out);
}
const rcFoundIt = (C) => { const pr = window.GAME && GAME.profile; return !!(pr && pr.rcFound && pr.rcFound[C.key]); };
// their mouths, added to the world's objects, and their doors, added to the walk-in doors (tentfolk.js)
{
  const zd = zoneDoors;
  zoneDoors = w => {
    if (w._rcAll) return w._rcAll;
    const base = zd(w); if (!w.overworld || w.interior || w.home || !w.map || w.map.w < 200) return base;   // (the hero's home counts as overworld: no caves in there)
    const doors = [];
    for (const C of rcCaves(w)) {
      // (what stood in front of the hole was cleared when the cave was placed: rcCaves, rcDoorClear, 2026-12-09)
      doors.push({ get x() { return rcFoundIt(C) ? C.x : -1e9; }, y: C.y, rockCave: C, key: C.key, label: C.garden ? `${C.name} · ${RC_GARDEN.tag}` : `${C.name}` });   // (hidden, not found yet: its door is "far away", so no name tag and no way in)
    }
    return (w._rcAll = base.concat(doors));
  };

  const zt = zoneDoorTick;
  zoneDoorTick = (game, w, dt, inp) => {
    const d = zoneDoorNear(w, w.player);
    if (!d || !d.rockCave) return zt(game, w, dt, inp);
    if (inp.my >= 0) { w.zoneHold = 0; return false; }
    w.zoneHold = (w.zoneHold || 0) + dt; if (w.zoneHold <= RC.hold) return false; w.zoneHold = 0;
    // (2026-12-09, the user: "i had dogs 3 of them and i couldnt eneter i just want to enter with my dogs": opening the invasion pact
    // makes a host room even alone, invasion.js invOpen, and this refused it. Now only real players in the room keep the door shut)
    if (game.net && (game.net.role !== 'host' || netGuestList(game).length)) { game.toast('The cave is too narrow for a party. Caves are for solo play for now', '#c9c1a8'); return false; }
    const out = findOpen(w, d.x, d.y + 22);
    rcEnter(game, d.rockCave, 0, { x: out.x, y: out.y - 16 });
    return true;
  };
}
// a floor's map, built once and kept (MAPS[rc<ri>_<floor>])
function rcMap(C, f) {
  const key = `${C.key}_${f}`; if (MAPS[key]) return key;
  const M = MAPS[key] = C.garden ? rcGardenBase(C, key) : buildRockCave(rcHash(key), { name: C.name }), r = seededRng(rcHash(key + 'd')), W = M.w;
  // (2026-12-09) the original cave maps place the fire lands' black spires (bank 18): the user never wants them anywhere
  if (M.objB) M.objB = M.objB.filter(o => +o[0] !== 18);
  const open = (x, y) => M.reach[y * W + x] && M.open(x, y);
  const roomy = (x, y) => open(x, y) && open(x - 1, y) && open(x + 1, y) && open(x, y - 1) && open(x, y + 1);   // (room on every side, so nothing placed here shuts a path)
  const ex = M.entry[0] / T | 0, ey = M.entry[1] / T | 0, dx0 = M.deep[0] / T | 0, dy0 = M.deep[1] / T | 0;
  const used = [], spots = [];
  for (let y = 3; y < M.h - 2; y++) for (let x = 2; x < W - 2; x++) if (roomy(x, y) && Math.hypot(x - ex, y - ey) > 4 && Math.hypot(x - dx0, y - dy0) > 3) spots.push([x, y]);
  const take = () => {
    for (let k = 0; k < 60 && spots.length; k++) {
      const i = Math.floor(r() * spots.length), [x, y] = spots[i];
      if (used.some(([ux, uy]) => Math.abs(ux - x) < 2 && Math.abs(uy - y) < 2)) continue;
      used.push([x, y]); spots.splice(i, 1); return [x, y];
    }
    return null;
  };
  const put = (bank, fi, cx, by, solid) => { const rec = objRec(bank, fi); if (!rec) return; M.objB.push([+bank, fi, Math.round(cx - rec[4] - rec[2] / 2), Math.round(by - rec[5] - rec[3]), solid ? 1 : 0]); };
  M.rcLights = []; M.rcNodes = [];
  if (C.garden) { rcFoodChestSpot(M, open, ex, ey, used); rcGardenDress(C, M, r, take, put, open); return key; }
  // DUNGEON FLOORS (2026-12-20, the user: "we need to work on the dungeon caves alot of bad placements"): every added thing goes
  // through rcPlacer (below): its picture must stand clear of the walls, the map's own objects and the other added things, and
  // a solid one may never cut off floor the hero could reach. The stairs or the keeper's chest go down first, then the
  // crystals, the gathering spots and the decorations of the floor's own look (RC_DECOR_BY_SET).
  const P = rcPlacer(M, open, ex, ey);
  // (the way on moves with them if force() had to step aside, so the keeper, the light and the map's dot follow)
  if (f < RC.floors - 1) { const [x, y] = P.force('062', 0, M.deep[0], M.deep[1] + 6, 0); M.deep = [x, y - 6]; M.rcStairs = { x: M.deep[0], y: M.deep[1] }; M.rcLights.push({ x: M.deep[0], y: M.deep[1] - 6, r: 52, a: 0.85, glow: '#9fc8ff' }); }   // (a brighter, bluish pool of light: "cant really see the stairs", 2026-11-20)
  else { const [x, y] = P.force('003', 0, M.deep[0], M.deep[1] + 4, 1); M.deep = [x, y - 4]; M.rcChest = { x: M.deep[0], y: M.deep[1] }; M.rcLights.push({ x: M.deep[0], y: M.deep[1] - 6, r: 40, a: 0.75, glow: '#ffd27a' }); }
  const Lk = rcLook(C), set = String(M.origCave || '').slice(0, 2), dec = RC_DECOR_BY_SET[set] || RC.decor.concat(Lk.decor);
  const crystals = RC_CRYSTALS_BY_SET[set] || Lk.crystals;
  for (let n = 0; n < 5; n++) { const [b, fi] = crystals[Math.floor(r() * crystals.length)], s = P.drop(r, spots, b, fi, 1); if (!s) continue; M.rcLights.push({ x: s[0], y: s[1] - 14, r: 44, a: 0.7, glow: Lk.glow }); }
  for (const kind of ['ore', 'crystal']) {
    const s = kind === 'ore' ? P.drop(r, spots, '242', 1, 0) : P.drop(r, spots, '264', 16, 0); if (!s) continue; const [x, y] = s;
    M.rcNodes.push({ kind, x, y, n: M.rcNodes.length }); M.rcLights.push({ x, y: y - 12, r: 36, a: 0.7, glow: kind === 'ore' ? '#ffd27a' : '#c8a8ff' });
  }
  for (let n = 0; n < 10; n++) { const [b, fi, sol] = dec[Math.floor(r() * dec.length)]; P.drop(r, spots, b, fi, sol); }
  if (f === RC.floors - 1) {
    if (C.ruins) {   // the old archway: on the floor, against a run of rock face four tiles wide
      let best = null, bd = 1e9;
      for (let y = 4; y < M.h - 2; y++) for (let x = 3; x < W - 3; x++) {
        if (![-1, 0, 1, 2].every(k => open(x + k, y) && !M.open(x + k, y - 1) && !M.open(x + k, y - 2))) continue;
        const d = Math.abs(Math.hypot(x - ex, y - ey) - 10); if (d < bd) { bd = d; best = [x, y]; }
      }
      if (best) { const cx = best[0] * T + 16, by = best[1] * T + 2; M.objB = M.objB.filter(([b, fi, ox, oy]) => { const rec = objRec(String(b).padStart(3, '0'), fi); if (!rec) return true; const bx = ox + rec[4] + rec[2] / 2, bb = oy + rec[5] + rec[3]; return Math.abs(bx - cx) > 44 || Math.abs(bb - by) > 44; }); M.rcNodes = M.rcNodes.filter(N => Math.abs(N.x - cx) > 44 || Math.abs(N.y - by) > 44); M.rcLights = M.rcLights.filter(L => Math.abs(L.x - cx) > 44 || Math.abs(L.y - by) > 56); put('244', 0, cx, by, 0); M.rcArch = { x: cx, y: by + 8 }; M.rcLights.push({ x: cx, y: by - 20, r: 50, a: 0.8, glow: '#ffd27a' }); }
    }
  }
  return key;
}
// EACH FLOOR'S OWN LOOK (2026-12-20): the brown earth stalagmites and rubble were mixed into every land's caves, so the ice
// castle, the frost caverns and the gold temple had dirt in them. Decorations now come from the props the floor's own set of
// maps already uses (by its map key: oc plain caves, op purple dungeon, ol / oe lava, oi / oy ice, od / og desert temples).
// [bank, frame, solid]. Never bank 18 (black spires) or 222 (green moss); no fire banks (they are never drawn).
const RC_DECOR_BY_SET = {
  op: [['292', 4, 1], ['292', 5, 1], ['206', 3, 1], ['216', 5, 0], ['292', 5, 1]],
  ol: [['245', 1, 1], ['226', 2, 0], ['293', 1, 1], ['242', 2, 1], ['226', 1, 0]],
  oe: [['292', 4, 1], ['292', 5, 1], ['286', 5, 0], ['286', 2, 0], ['293', 1, 1], ['242', 2, 1]],
  oi: [['050', 8, 0], ['050', 1, 1], ['050', 9, 1], ['050', 2, 1], ['050', 4, 1]],
  oy: [['264', 7, 1], ['264', 6, 0], ['264', 13, 1], ['264', 14, 1]],
  od: [['245', 1, 1], ['226', 2, 0], ['035', 3, 0], ['226', 1, 0]],
  og: [['253', 3, 0], ['253', 4, 0], ['253', 2, 0], ['256', 0, 1], ['256', 1, 1], ['253', 6, 1]],
};
// the glowing crystals of the desert temples (they had the frost caves' ice): the gem crystal their own maps use
const RC_CRYSTALS_BY_SET = { od: [['254', 0]], og: [['254', 0]] };
// THE PLACER (2026-12-20): puts things on a dungeon floor only where they fit.
//   foot   the bottom 6 px of its picture, across its whole width, stands on open floor the hero can reach (no base on the wall)
//   clear  its picture keeps P.gap px from every other picture: the map's own objects (objA, objB) and what was added
//   path   a solid one is tried first: the tiles under its collision box are marked and the floor is flooded again from the way
//          in; if any tile that was reachable is not any more, it is taken back (nothing ever seals a corridor or a room)
// force() puts the stairs or the chest where they must go (still marking their box and picture for the rest).
const RC_PLACE = { gap: 2, tries: 40, pad: 6 };
function rcPlacer(M, open, ex, ey) {
  const W = M.w, H = M.h, rec3 = (b, fi) => objRec(String(b).padStart(3, '0'), +fi), boxes = [], blocked = new Uint8Array(W * H);
  // (its collision box as the world will give it: makeMapObject, then world.js autoSolid, which boxes anything 24 px or taller)
  const boxOf = (b, fi, x0, y0, solid) => { const o = makeMapObject([+b, +fi, x0, y0, solid ? 1 : 0]); if (o && typeof autoSolid === 'function') autoSolid(o, M); return o && o.box; };
  // (pad: px added round the box when testing a new piece, 2026-12-20, og033: a tile the box only clipped still counted as open,
  // but the gap left beside the keeper's chest was too narrow for the hero, and a nook behind it was shut off)
  const footOf = (b, fi, x0, y0, solid = 1, pad = 0) => {
    const B0 = boxOf(b, fi, x0, y0, solid), out = []; if (!B0) return out; const B = { x: B0.x - pad, y: B0.y - pad, w: B0.w + pad * 2, h: B0.h + pad * 2 };
    // (a tile counts only if the box covers its middle half: one only clipped at its rim can still be walked past)
    const mid = (a, l) => a + l > 4 && a < 12;
    for (let ty = Math.floor(B.y / T); ty <= Math.floor((B.y + B.h - 1) / T); ty++) for (let tx = Math.floor(B.x / T); tx <= Math.floor((B.x + B.w - 1) / T); tx++)
      if (tx >= 0 && ty >= 0 && tx < W && ty < H && mid(B.x - tx * T, B.w) && mid(B.y - ty * T, B.h)) out.push(ty * W + tx);
    return out;
  };
  for (const e of [...(M.objA || []), ...(M.objB || [])]) {
    if (FIRE_BANKS.has(pad3(e[0]))) continue; const q = rec3(e[0], e[1]); if (!q || q[2] < 3 || q[3] < 3) continue;
    boxes.push([e[2] + q[4], e[3] + q[5], q[2], q[3]]);
    // (floor trim, steps and decks the world lays flat with no box, world.js isDeckObject: og033's step edging is walked over)
    if (typeof isDeckObject === 'function' && isDeckObject(M, pad3(e[0]), +e[1], e[2], e[3])) continue;
    for (const i of footOf(e[0], e[1], e[2], e[3], e[4])) blocked[i] = 1;
  }
  const flood = () => {
    const seen = new Uint8Array(W * H), s0 = ey * W + ex, st = [s0]; seen[s0] = 1;
    while (st.length) { const i = st.pop(), x = i % W, y = (i - x) / W;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (seen[j] || blocked[j] || !open(X, Y)) continue; seen[j] = 1; st.push(j); } }
    return seen;
  };
  let reach = flood();
  const rectAt = (q, cx, by) => [Math.round(cx - q[2] / 2), Math.round(by - q[3]), q[2], q[3]];
  const add = (b, fi, cx, by, solid) => { const q = rec3(b, fi), x0 = Math.round(cx - q[4] - q[2] / 2), y0 = Math.round(by - q[5] - q[3]); M.objB.push([+b, +fi, x0, y0, solid ? 1 : 0]); boxes.push(rectAt(q, cx, by)); return [x0, y0]; };
  const fits = (b, fi, cx, by, solid) => {
    const q = rec3(b, fi); if (!q) return false; const R = rectAt(q, cx, by), g = RC_PLACE.gap;
    for (let x = R[0] + 1; x < R[0] + R[2] - 1; x += 3) for (const y of [by - 2, by - 6]) if (!open(Math.floor(x / T), Math.floor(y / T))) return false;
    if (boxes.some(B => R[0] - g < B[0] + B[2] && R[0] + R[2] + g > B[0] && R[1] - g < B[1] + B[3] && R[1] + R[3] + g > B[1])) return false;
    const x0 = Math.round(cx - q[4] - q[2] / 2), y0 = Math.round(by - q[5] - q[3]), foot = footOf(b, fi, x0, y0, solid, RC_PLACE.pad).filter(i => !blocked[i]);
    if (!foot.length) return true;
    if (foot.some(i => i === ey * W + ex)) return false;
    for (const i of foot) blocked[i] = 1;
    const now = flood();
    for (let i = 0; i < W * H; i++) if (reach[i] && !blocked[i] && !now[i]) { for (const j of foot) blocked[j] = 0; return false; }
    // (it fits: only its real foot stays blocked, the padding was for the test)
    const real = new Set(footOf(b, fi, x0, y0, solid)); for (const j of foot) if (!real.has(j)) blocked[j] = 0;
    reach = flood(); return true;
  };
  return {
    // the stairs or the keeper's chest: on the way on if it fits there, else the nearest spot within 3 tiles that does; a small loose
    // prop of the map's own under its picture (a twig, a bone, under 26 px and not solid) is lifted rather than covered
    force(b, fi, cx, by, solid) {
      const q = rec3(b, fi); if (!q) return [cx, by];
      const R = rectAt(q, cx, by), small = e => { const p = rec3(e[0], e[1]); return p && p[2] < 26 && p[3] < 26 && !e[4] && ![3, 17, 19, 26, 45, 251, 266, 322].includes(+e[0]); };
      for (let i = M.objB.length - 1; i >= 0; i--) { const e = M.objB[i], p = rec3(e[0], e[1]); if (!p || !small(e)) continue; const B = [e[2] + p[4], e[3] + p[5], p[2], p[3]];
        if (R[0] < B[0] + B[2] && R[0] + R[2] > B[0] && R[1] < B[1] + B[3] && R[1] + R[3] > B[1]) { M.objB.splice(i, 1); const k = boxes.findIndex(Q => Q[0] === B[0] && Q[1] === B[1] && Q[2] === B[2] && Q[3] === B[3]); if (k >= 0) boxes.splice(k, 1); } }
      const ring = [[0, 0]]; for (let d = 1; d <= 3; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === d) ring.push([dx, dy]);
      for (const [dx, dy] of ring) { const x = cx + dx * T, y = by + dy * T; if (fits(b, fi, x, y, solid)) { add(b, fi, x, y, solid); return [x, y]; } }
      // (2026-12-20, og033: nothing near fit and the chest went down in a narrow neck, shutting a nook off behind it) then the
      // nearest reachable spot on the whole floor that fits, so long as it is still at least two thirds as far from the way in
      const tx0 = Math.floor(cx / T), ty0 = Math.floor((by - 6) / T), far = Math.hypot(tx0 - ex, ty0 - ey) * 2 / 3, cand = [];
      for (let i = 0; i < W * H; i++) { if (!reach[i] || blocked[i]) continue; const x = i % W, y = (i - x) / W; if (Math.hypot(x - ex, y - ey) < far) continue; cand.push([Math.hypot(x - tx0, y - ty0), x, y]); }
      cand.sort((p, q) => p[0] - q[0]);
      for (const [, x, y] of cand) { const X = x * T + 8, Y = by - ty0 * T + y * T; if (fits(b, fi, X, Y, solid)) { add(b, fi, X, Y, solid); return [X, Y]; } }
      const [x0, y0] = add(b, fi, cx, by, solid); for (const i of footOf(b, fi, x0, y0, solid)) blocked[i] = 1; reach = flood(); return [cx, by];
    },
    // a random spot from spots ([tx, ty] tiles) where it fits; the spot is used up. Returns its foot [x, y] or null.
    drop(r, spots, b, fi, solid) {
      for (let k = 0; k < RC_PLACE.tries && spots.length; k++) {
        const i = Math.floor(r() * spots.length), [tx, ty] = spots[i], cx = tx * T + 8, by = ty * T + 14;
        if (!fits(b, fi, cx, by, solid)) continue;
        spots.splice(i, 1); add(b, fi, cx, by, solid); return [cx, by];
      }
      return null;
    },
  };
}
// a garden cave's floor (2026-12-09): one of RC_GARDEN.maps, its spike holes, bones and skulls floored over (RC_GARDEN.bare),
// its chests, crates and spires out
function rcGardenBase(C, key) {
  const G = RC_GARDEN, have = L => (L || []).filter(k => D.world.maps[k]), own = have(G.maps[C.zone]), pool = own.length ? own : have(G.maps.any);
  let M = null;
  if (pool.length && typeof ocaveBuild === 'function') { try { M = ocaveBuild(pool[(C.ri * 7) % pool.length], C.name); } catch (e) { console.warn('garden cave', e); } }
  if (!M) M = buildRockCave(rcHash(key), { name: C.name });
  const B = G.bare[M.tileset];
  if (B) for (let i = 0; i < M.w * M.h; i++) {
    if (B.ground && B.ground.includes(M.ground[i])) M.ground[i] = RCAVE.floor;
    if (B.overlay && !M.solid[i] && B.overlay.includes(M.overlay[i])) M.overlay[i] = 0;
  }
  M.objB = (M.objB || []).filter(o => !G.strip.has(+o[0]));
  M.rcGarden = true;
  return M;
}
// a garden cave's dressing (2026-12-09), all from the cave's own seed: soft glow crystals, the things to gather, a little lily
// pool, plants in small clusters round a bush, single flowers along the tunnels, vines at the foot of the rock; nothing close
// to the way in
function rcGardenDress(C, M, r, take, put, open) {
  const G = RC_GARDEN, one = L => L[Math.floor(r() * L.length)], px = s => [s[0] * T + 8, s[1] * T + 14], big = [], small = [];
  const ex = M.entry[0], ey = M.entry[1], clearOf = (x, y, L, d) => !L.some(([a, b]) => Math.hypot(a - x, b - y) < d);
  for (let n = 0; n < G.lightsN; n++) {
    const s = take(); if (!s) break; const [x, y] = px(s), [b, fi] = one(G.look.crystals);
    put(b, fi, x, y, 1); big.push([x, y]); M.rcLights.push({ x, y: y - 12, r: 46, a: 0.75, glow: G.look.glow });
  }
  if (M.rcFood) big.push([M.rcFood.x, M.rcFood.y]);
  // (2026-12-20, the user: a food cave is "99% food": every gathering spot is herbs, and only now and then, RC_FOOD.other, ore or
  // a glow crystal)
  for (let k = 0; k < RC_FOOD.spots; k++) {
    const kind = r() < RC_FOOD.other ? (r() < 0.5 ? 'ore' : 'crystal') : 'herb';
    const s = take(); if (!s) break; const [x, y] = px(s), [b, fi] = G.art[kind];
    put(b, fi, x, y, 0); big.push([x, y]); M.rcNodes.push({ kind, x, y, n: M.rcNodes.length }); M.rcLights.push({ x, y: y - 12, r: 36, a: 0.7, glow: G.glow[kind] });
  }
  const ps = take();
  if (ps) { const [x, y] = px(ps); for (const [dx, dy, b, fi, sol] of G.pool) put(b, fi, x + dx, y + dy, sol); big.push([x, y]); M.rcLights.push({ x, y: y - 4, r: 40, a: 0.6, glow: '#9fd8ff' }); }
  for (let n = 0; n < G.clusters; n++) {
    const s = take(); if (!s) break; const [x, y] = px(s), [b, fi] = one(G.bushes); put(b, fi, x, y, 1); big.push([x, y]);
    const want = G.perCluster[0] + Math.floor(r() * (G.perCluster[1] - G.perCluster[0] + 1));
    for (let k = 0, t = 0; k < want && t < 24; t++) {
      const fx = x + Math.round((r() * 2 - 1) * 24), fy = y + Math.round((r() * 2 - 1) * 14);
      if (!open(Math.floor(fx / T), Math.floor((fy - 2) / T)) || Math.hypot(fx - ex, fy - ey) < 44 || !clearOf(fx, fy, big, 14) || !clearOf(fx, fy, small, G.flowerGap)) continue;
      const [fb, ffi] = one(G.flowers); put(fb, ffi, fx, fy, 0); small.push([fx, fy]); k++;
    }
  }
  const cells = [];
  for (let y = 2; y < M.h - 1; y++) for (let x = 1; x < M.w - 1; x++) if (open(x, y) && open(x - 1, y) && open(x + 1, y)) cells.push([x, y]);
  for (let n = 0, t = 0; n < G.scatter && t < 240 && cells.length; t++) {
    const [cx, cy] = cells[Math.floor(r() * cells.length)], x = cx * T + 3 + Math.floor(r() * 10), y = cy * T + 10 + Math.floor(r() * 5);
    if (Math.hypot(x - ex, y - ey) < 44 || !clearOf(x, y, big, 14) || !clearOf(x, y, small, 18)) continue;
    const [b, fi] = one(G.flowers); put(b, fi, x, y, 0); small.push([x, y]); n++;
  }
  const walls = [], vines = [];
  for (let y = 3; y < M.h - 2; y++) for (let x = 2; x < M.w - 2; x++) if (open(x, y) && open(x - 1, y) && open(x + 1, y) && !M.open(x, y - 1)) walls.push([x, y]);
  for (let n = 0, t = 0; n < G.vines && t < 80 && walls.length; t++) {
    const i = Math.floor(r() * walls.length), [wx, wy] = walls[i]; walls.splice(i, 1);
    const x = wx * T + 8, y = wy * T + 6;
    if (Math.hypot(x - ex, y - ey) < 48 || !clearOf(x, y + 8, big, 16) || !clearOf(x, y, small, 22) || !clearOf(x, y, vines, G.vineGap)) continue;
    const [b, fi] = one(G.vine); put(b, fi, x, y, 0); small.push([x, y]); vines.push([x, y]); n++;
  }
}
// gathering in a garden cave (2026-12-09): herbs as the Wilds' herb spots give (nodes.js nodeGather: a crop, a craft herb, now and
// then a Moonflower Seed), gold ore and glow crystals as a rock cave's, each with a craft material (craft.js craftNode)
function rcGardenGather(game, w, N, z) {
  const pr = game.profile, G = RC_GARDEN, mat = kind => (typeof craftNode === 'function' ? craftNode(pr, kind, z) : '');
  let s;
  if (N.kind === 'herb') {
    const id = typeof NODES !== 'undefined' ? pick(NODES.crops) : 'berry', n = G.herbN[0] + Math.floor(Math.random() * (G.herbN[1] - G.herbN[0] + 1));
    addItem(pr, id, n); s = `You gather herbs: +${n} ${(typeof ITEMS !== 'undefined' && ITEMS[id] && ITEMS[id].name) || id}${mat('herb')}`;
    if (Math.random() < G.seed) { addItem(pr, 'seed_moonflower', 1); s += ' and a Moonflower Seed'; }
  } else if (N.kind === 'ore') { const g = RC.ore.gold(z); pr.gold = (pr.gold || 0) + g; s = `You chip at the gold ore: +${g} G${mat('ore')}`; }
  else { const g = RC.crystal.gold(z); pr.gold = (pr.gold || 0) + g; pr.coins = (pr.coins || 0) + RC.crystal.coins; s = `A glow crystal comes loose: +${RC.crystal.coins} coin, +${g} G${mat('ore')}`; }
  if (typeof seasonGain === 'function' && typeof NODES !== 'undefined') seasonGain(game, NODES.seasonPts);
  // (all gathered today: the cave is marked done, so the Journal's CAVES page and the radar show it dimmed)
  const M = MAPS[w.door.key];
  if ((M.rcNodes || []).every(Q => rcToday(pr, `${w.door.key}:${Q.n}`))) { rcMark(pr, w.rcGarden.cave.key); s += ' · all gathered here today'; }
  game.toast(s, G.col[N.kind] || G.col.all);
}
// SEEDS ON THE FLOOR (2026-12-24, the user: "the caves that appear 95% of the times also has random amount of seeds everywhere from
// 10-50"): each day a garden cave has n seeds lying all over its floor, one each. Walk near one and it comes to you. How many, which
// and where come from the cave and the day, so leaving and coming back changes nothing; what you took is kept in
// pr.rcSeeds = { d: day, got: { cave: '0110...' } }. Everyday seeds by weight (as dropSeed, world.js), now and then a rare one; the
// week's own seeds stay in the season's shop. reach: how near before it comes; size: its picture in px; save: ms after the last one
const RC_SEED = { n: [10, 50], reach: 34, take: 10, size: 13, apart: 20, tries: 14, near: 40, save: 900,
  kinds: [['seed_wheat', 50], ['seed_berry', 40], ['seed_carrot', 40], ['seed_lettuce', 34], ['seed_tomato', 32], ['seed_nectarine', 20], ['seed_pumpkin', 16], ['seed_moonflower', 4], ['seed_dragonfruit', 0.6]] };
const rcSeedGot = (pr, key) => { const d = dayNo(); if (!pr.rcSeeds || pr.rcSeeds.d !== d) pr.rcSeeds = { d, got: {} }; return pr.rcSeeds.got[key] || ''; };
function rcSeedLay(pr, w, M, key) {
  const Q = RC_SEED, r = seededRng(rcHash(`${key}:seeds:${dayNo()}`)), n = Q.n[0] + Math.floor(r() * (Q.n[1] - Q.n[0] + 1)), kinds = Q.kinds.filter(([id]) => ITEMS[id]), sum = kinds.reduce((a, k) => a + k[1], 0);
  // (the ground a seed may lie on: floor the hero can reach, and nothing standing or growing over it)
  const pics = (M.objA || []).concat(M.objB || []).map(e => { const q = objRec(pad3(e[0]), +e[1]); return q && [e[2] + q[4] - 5, e[3] + q[5] - 1, q[2] + 10, q[3] + 12]; }).filter(Boolean), cells = [];
  for (let y = 2; y < M.h - 1; y++) for (let x = 1; x < M.w - 1; x++) {
    if (!M.reach[y * M.w + x] || !M.open(x, y) || !M.open(x, y - 1)) continue; const px = x * T + 8, py = y * T + 10;
    if (Math.hypot(px - M.entry[0], py - M.entry[1]) < Q.near || pics.some(b => px > b[0] && px < b[0] + b[2] && py > b[1] && py < b[1] + b[3])) continue;
    cells.push([px, py]);
  }
  const out = [], got = rcSeedGot(pr, key);
  for (let i = 0; i < n && cells.length; i++) {
    // (of a few random spots the one farthest from the seeds already down: all over the cave, never in a heap)
    let best = 0, bd = -1;
    for (let k = 0; k < Q.tries; k++) { const c = Math.floor(r() * cells.length), [x, y] = cells[c]; let d = 1e9; for (const o of out) d = Math.min(d, Math.hypot(o.x0 - x, o.y0 - y)); if (d > bd) { bd = d; best = c; } }
    const [x, y] = cells.splice(best, 1)[0]; let q = r() * sum, id = kinds[0][0]; for (const [k, v] of kinds) if ((q -= v) < 0) { id = k; break; }
    const X = x + Math.floor(r() * 7) - 3, Y = y + Math.floor(r() * 5) - 2; out.push({ i, id, x: X, y: Y, x0: x, y0: y, gone: got[i] === '1' });
  }
  return out;
}
// each frame: the near ones come to the hero, and once the hero stops finding more, one quiet line says how many
function rcSeedTick(game, w, dt) {
  const L = w.rcSeeds, p = w.player, pr = game.profile, Q = RC_SEED; if (!L) return;
  for (const s of L) {
    if (s.gone) continue; const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy);
    if (d < Q.take) {
      s.gone = true; addItem(pr, s.id, 1); if (typeof SFX !== 'undefined') SFX.pickup();
      const key = w.rcGarden.key, got = rcSeedGot(pr, key).padEnd(L.length, '0'); pr.rcSeeds.got[key] = got.slice(0, s.i) + '1' + got.slice(s.i + 1);
      (w.glints = w.glints || []).push({ x: p.x + rand(-5, 5), y: p.y - (p.h || 26) * (p.scale || 1) - 4 + rand(-3, 3), t0: performance.now(), col: '#c8ffb0' });
      if (Q.kinds.some(k => k[0] === s.id && k[1] < 5)) game.toast(`A rare find: ${ITEMS[s.id].name}`, '#ffd27a');
      w.rcSeedN = (w.rcSeedN || 0) + 1; w.rcSeedT = Q.save;
    } else if (d < Q.reach || s.pull) { s.pull = Math.min(420, (s.pull || 60) + 700 * dt / 1000); const k = Math.min(1, s.pull * dt / 1000 / d); s.x += dx * k; s.y += dy * k; }
  }
  if (w.rcSeedT > 0 && (w.rcSeedT -= dt) <= 0) rcSeedDone(game, w);
}
function rcSeedDone(game, w) {
  const n = w.rcSeedN || 0; if (!n) return; const left = w.rcSeeds.filter(s => !s.gone).length; w.rcSeedN = 0; w.rcSeedT = 0;
  game.toast(`+${n} seed${n > 1 ? 's' : ''} · ${left ? `${left} more on the floor` : 'every seed here found, more tomorrow'}`, RC_GARDEN.col.herb); game.save();
}
// (out of the cave before that line came: it comes, and saves, on the way out)
{ const base = exitHouse; exitHouse = game => { const w = game.world; if (w && w.rcSeeds && w.rcSeedN) try { rcSeedDone(game, w); } catch (e) { console.warn('cave seeds', e); } return base(game); }; }
// lying on the floor, under everyone's feet: a small shadow, a soft light, a slow bob
function rcSeedDraw(w, now) {
  const cam = w.cam, Z = w.zoom || ZOOM; if (!cam) return;
  for (const s of w.rcSeeds) {
    if (s.gone || s.x < cam.x - 20 || s.y < cam.y - 20 || s.x > cam.x + VW / Z + 20 || s.y > cam.y + VH / Z + 20) continue;
    const bob = Math.sin(now / 700 + s.i * 1.9) * 0.8, rare = s.id === 'seed_moonflower' || s.id === 'seed_dragonfruit';
    ctx.fillStyle = rare ? 'rgba(255,220,130,0.28)' : 'rgba(210,255,190,0.16)'; ctx.beginPath(); ctx.ellipse(s.x, s.y, 9, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(s.x, s.y + 1, 5, 2, 0, 0, Math.PI * 2); ctx.fill();
    iconCentered('items', itemIcon(s.id), s.x, s.y - 5 + bob, RC_SEED.size);
  }
}
// the food cave's chest within reach of the hero, unopened (RC_FOOD)
const rcFoodChestNear = (w, p) => w.objects.find(o => o.rcFood && !o.opened && Math.hypot(p.x - o.x, p.y - o.bottom) < RC_FOOD.near);
// a stack of something dropped round x, y as a pickup (main.js pickup: n of it)
function rcFoodDrop(w, id, n, x, y, i, of) {
  const a = (i / Math.max(1, of)) * Math.PI * 2 + Math.random() * 0.4, d = 14 + Math.random() * 8;
  w.drops.push({ kind: 'item', item: { id, tier: 0, icon: itemIcon(id), n }, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.6 });
}
// opened: one time in four a fast mimic (mimic.js wakeMimic, o.mfast), else seedTypes kinds of seed; either way, done for today
function rcFoodOpen(world, o) {
  const game = window.GAME, pr = game.profile;
  rcMark(pr, o.rcFood);
  if (Math.random() < RC_FOOD.mimic) {
    o.mzone = o.rcZone; o.mfast = RC_FOOD.fast; o.mfood = true;
    wakeMimic(world, o); world.rcFight = true; world.peaceful = false; game.save(); return;
  }
  o.opened = true; o.openT = 0;
  world.rings.push({ x: o.x, y: o.bottom - 6, r: 22, t: 0, col: '#ffd23f' });
  for (let i = 0; i < 14; i++) { const a = rand(-Math.PI, 0), sp = rand(60, 140); world.particles.push({ x: o.x, y: o.bottom - 10, vx: Math.cos(a) * sp * 0.5, vy: Math.sin(a) * sp, t: 0, life: rand(400, 700), col: i % 2 ? '#c8ffb0' : '#fff6c8', size: 2, drag: 0.94 }); }
  const ids = rcFoodIds('seed').sort(() => Math.random() - 0.5), k = Math.min(ids.length, rcFoodRoll(RC_FOOD.seedTypes));
  for (let i = 0; i < k; i++) rcFoodDrop(world, ids[i], rcFoodRoll(RC_FOOD.seedEach), o.x, o.bottom + 8, i, k);
  questEvent(game, 'chest'); game.save();
  game.toast(`A chest of seeds: ${k} kinds to plant (it fills again tomorrow)`, RC_GARDEN.col.herb);
}
// the fast mimic beaten (mimic.js mimicLoot): loot food and seeds in all, in stacks round where it fell
function rcFoodLoot(game, w, m) {
  const pool = rcFoodIds('crop').concat(rcFoodIds('seed')), total = rcFoodRoll(RC_FOOD.loot), got = {};
  for (let i = 0; i < total; i++) { const id = pool[Math.floor(Math.random() * pool.length)]; got[id] = (got[id] || 0) + 1; }
  const keys = Object.keys(got); keys.forEach((id, i) => rcFoodDrop(w, id, got[id], m.x, m.y + 6, i, keys.length));
  floatText(w, m.x, m.y - 40, `${total} food and seeds`, '#c8ffb0', 9);
  game.toast(`The mimic spills its hoard: ${total} food and seeds`, RC_GARDEN.col.herb);
}
// going in, or down a floor (from inside: out and straight back in to the next floor, so leaving always lands at the mouth)
function rcEnter(game, C, f, at) {
  const key = rcMap(C, f), w0 = game.world;
  if (w0 && w0.interior) { at = { x: w0.door.x, y: w0.door.y }; exitHouse(game); }
  enterHouse(game, { key, role: 'rockcave', place: f ? `${C.name} · Floor ${f + 1}` : C.name, x: at.x, y: at.y, rcCave: C, rcFloor: f });
}
function rcRuinsEnter(game, C) {
  const w0 = game.world, at = { x: w0.door.x, y: w0.door.y }, key = 'cave' + (C.ri % 4);
  exitHouse(game); enterHouse(game, { key, role: 'rcruins', place: `Ancient Ruins under ${C.name}`, x: at.x, y: at.y, rcCave: C });
}
// spawning a floor: its monsters, today's keeper and chest
function rcSpawn(game, w, door) {
  const C = door.rcCave, f = door.rcFloor || 0, M = MAPS[door.key], Z = ZONES[C.zone], pr = game.profile, ruins = door.role === 'rcruins';
  const mobs = Z.mobs.filter(id => D.monsters[id] && SPECIES[id]), tier = Math.min(9, Z.ranks[0] + f + (ruins ? 1 : 0));
  const cells = []; for (let i = 0; i < M.w * M.h; i++) if (M.reach[i]) { const x = (i % M.w) * T + 8, y = Math.floor(i / M.w) * T + 12; if (Math.hypot(x - M.entry[0], y - M.entry[1]) > 9 * T) cells.push({ x, y }); }
  const far = cells.slice().sort((a, b) => Math.hypot(b.x - M.entry[0], b.y - M.entry[1]) - Math.hypot(a.x - M.entry[0], a.y - M.entry[1]));
  const n = ruins ? 5 : RC.mobs[f] || 4;
  for (let k = 0; k < n && cells.length; k++) { const c = cells[Math.floor(Math.random() * cells.length)], m = makeMonster(pick(mobs), tier, c.x, c.y); m.rcMob = true; m.home = { x: c.x, y: c.y }; w.actors.push(m); }
  const doneKey = ruins ? C.key + '_ruins' : C.key, lastFloor = ruins || f === RC.floors - 1;
  if (lastFloor && !rcToday(pr, doneKey)) {   // the keeper
    const at = ruins ? far[0] : { x: M.deep[0] + 30, y: M.deep[1] };
    const big = mobs.slice().sort((a, b) => SPECIES[b].hp - SPECIES[a].hp)[0], q = findOpen(w, at.x, at.y), m = makeMonster(big, Math.min(9, tier + 1), q.x, q.y);
    m.maxHp = m.hp = Math.round(m.maxHp * RC.keeperHp); m.atk *= 0.85; m.scale = (m.scale || 1) * 1.35; m.boss = true; m.rcKeeper = doneKey; m.home = { x: q.x, y: q.y }; m.label = ruins ? 'Ruins Guardian' : 'Cave Keeper';
    w.actors.push(m); w.rcKeeperKey = doneKey;
  }
  if (ruins) {   // two chests in the far halls
    if (!rcToday(pr, doneKey)) for (const c of [far[0], far[Math.floor(far.length / 3)]]) {
      if (!c) continue; const q = findOpen(w, c.x + 20, c.y), rec = objRec('003', 0);
      const o = makeMapObject([3, 0, Math.round(q.x - rec[4] - rec[2] / 2), Math.round(q.y + 4 - rec[5] - rec[3]), 1]); if (o) { o.rcChest = doneKey; o.rcZone = C.zone; o.rcRich = true; w.objects.push(o); }
    }
  } else for (const o of w.objects) if (o.chest && M.rcChest && Math.abs(o.x - M.rcChest.x) < 40 && Math.abs(o.bottom - M.rcChest.y) < 40) { if (rcToday(pr, doneKey)) o.remove = true; else { o.rcChest = doneKey; o.rcZone = C.zone; } }
  w.objects = w.objects.filter(o => !o.remove);
}
{
  const eh = enterHouse;
  enterHouse = (game, door) => {
    const r = eh(game, door), w = game.world;
    if (door && (door.role === 'rockcave' || door.role === 'rcruins') && w && w.interior) {
      w.actors = w.actors.filter(a => a.role !== door.role);
      const M = MAPS[door.key]; w.name = door.place;
      // a garden cave (2026-12-09): w.rcGarden in place of w.rockCave, so main.js and touch.js treat it as calm (as indoors, no
      // fighting) and the traps, hazards, crates and cave map leave it be; no monsters, no keeper
      if (door.role === 'rockcave' && door.rcCave && door.rcCave.garden) {
        w.peaceful = true; w.ifit = null; w.rcGarden = { key: door.key, cave: door.rcCave, floor: 0, lights: M.rcLights || [] };
        // (the chest in the middle, RC_FOOD: once a day; opened today, it is gone until tomorrow)
        const F = M.rcFood, fk = door.key + ':food';
        if (F) for (const o of w.objects) if (o.chest && Math.abs(o.x - F.x) < 20 && Math.abs(o.bottom - F.y) < 24) { if (rcToday(game.profile, fk)) o.remove = true; else { o.rcFood = fk; o.rcZone = door.rcCave.zone; } }
        w.objects = w.objects.filter(o => !o.remove);
        // (felled in here, by its mimic: a cave room had no fall of its own and you just lay there; you come to at the cave's mouth)
        w.onPlayerDown = () => { game.toast('Knocked out. You come to at the mouth of the cave', '#ff8a8a'); w.rcOutT = RC_FOOD.outT; };
        // (and a cave room had no kill of its own either: the mimic's EXP, gold and hoard come as in the Wilds, world.js onMonsterKill)
        w.onKill = m => onMonsterKill(game, w, m);
        // (its seeds, RC_SEED: drawn on the floor, before anyone; none is lost if you leave at once)
        w.rcSeeds = rcSeedLay(game.profile, w, M, door.key);
        { const under = w.decorBehind; w.decorBehind = (W, t) => { if (under) under(W, t); rcSeedDraw(W, t); }; }
        const left = w.rcSeeds.filter(s => !s.gone).length;
        if (game.toast) game.toast(`${door.rcCave.name}: ${RC_GARDEN.hello}${left ? `, and ${left} seed${left > 1 ? 's' : ''} on the floor` : ''}`, RC_GARDEN.col.hello);
        return r;
      }
      w.peaceful = false;
      // (2026-12-20) a dungeon floor or the ruins had no kill or fall of their own: its monsters and keeper gave no EXP or loot,
      // and a hero who fell just lay there. Now kills pay as in the Wilds (world.js onMonsterKill) and a fall ends the trip: you
      // come to at the mouth of the cave (rcTick, RC_FOOD.outT)
      w.onKill = m => onMonsterKill(game, w, m);
      w.onPlayerDown = () => { game.toast('Knocked out. You come to at the mouth of the cave', '#ff8a8a'); w.rcOutT = RC_FOOD.outT; };
      if (door.role === 'rockcave') w.rockCave = { key: door.key, cave: door.rcCave, floor: door.rcFloor || 0, lights: M.rcLights || [] };
      else w.rcRuins = { cave: door.rcCave };
      if (door.rcCave) rcSpawn(game, w, door);
    }
    return r;
  };
}
// each frame inside: the stairs, the archway, gathering, the keeper
function rcTick(game, w, dt = 16) {
  rcAmbient(game, w, dt);
  const C = w.rockCave || w.rcRuins || w.rcGarden; if (!C || !C.cave || game.menu) return;
  const p = w.player, M = MAPS[w.door.key], pr = game.profile;
  // (the food cave's mimic beaten, or gone: the cave is calm again)
  if (w.rcFight && !w.actors.some(a => a.mimic && !a.dead && a.hp > 0)) { w.rcFight = false; w.peaceful = true; }
  if (w.rcOutT != null) { w.rcOutT -= dt; if (w.rcOutT <= 0) { w.rcOutT = null; revivePlayer(w, p, 1); exitHouse(game); } return; }
  if (!p || p.dead) return;
  rcSeedTick(game, w, dt);
  if (w.rockCave || w.rcGarden) {
    if (M.rcStairs && Math.hypot(p.x - M.rcStairs.x, p.y - M.rcStairs.y) < 12) { const f = C.floor + 1; rcEnter(game, C.cave, f); game.toast(`Down the stairs: Floor ${f + 1}`, '#c8d8ff'); return; }
    if (M.rcArch && Math.abs(p.x - M.rcArch.x) < 14 && Math.abs(p.y - M.rcArch.y) < 12 && hit('ArrowUp', 'KeyW')) { rcRuinsEnter(game, C.cave); game.toast('An old temple, buried under the rock. The air is warm and still', '#ffd27a'); return; }
    // the food cave's chest (RC_FOOD): Enter, or J, F or Space as for gathering, beside it opens it
    const FC = w.rcGarden && !w.rcFight && rcFoodChestNear(w, p);
    if (FC && hit('Enter', 'KeyJ', 'KeyF', 'Space')) { consume('Enter'); consume('KeyJ', 'KeyF', 'Space'); openChest(w, FC); return; }
    const N = (M.rcNodes || []).find(N => Math.hypot(p.x - N.x, p.y - N.y) < RC.reach);
    // (in a garden cave the attack keys do nothing, so J, F and Space gather too)
    if (N && (hit('Enter') || (w.rcGarden && hit('KeyJ', 'KeyF', 'Space')))) {
      consume('Enter'); if (w.rcGarden) consume('KeyJ', 'KeyF', 'Space'); const k = `${w.door.key}:${N.n}`;
      if (rcToday(pr, k)) { game.toast(N.kind === 'ore' ? 'Picked clean today. More will show tomorrow' : N.kind === 'herb' ? 'Picked for today. More will grow by tomorrow' : 'Its glow is spent for today', '#c9c1a8'); return; }
      rcMark(pr, k); const z = C.cave.zone;
      if (w.rcGarden) rcGardenGather(game, w, N, z);
      else if (N.kind === 'ore') { const g = RC.ore.gold(z); pr.gold = (pr.gold || 0) + g; let s = `+${g} G`; if (Math.random() < RC.ore.coin) { pr.coins = (pr.coins || 0) + 1; s += ' · +1 coin'; } game.toast(`You chip at the gold ore: ${s}`, '#ffd23f'); }
      else { const g = RC.crystal.gold(z); pr.gold = (pr.gold || 0) + g; pr.coins = (pr.coins || 0) + RC.crystal.coins; game.toast(`A glow crystal comes loose: +${RC.crystal.coins} coin, +${g} G`, '#c8a8ff'); }
      for (let i = 0; i < 10; i++) w.particles.push({ x: N.x, y: N.y - 8, vx: rand(-40, 40), vy: rand(-70, -20), t: 0, life: rand(300, 600), col: N.kind === 'ore' ? '#ffd23f' : N.kind === 'herb' ? '#c8ffd8' : '#d8c8ff', size: 2, drag: 0.92 });
      game.save(); return;
    }
  }
  if (w.rcKeeperKey && !w.rcKeeperDown) {
    const K = w.actors.find(a => a.rcKeeper === w.rcKeeperKey);
    if (!K || K.dead || K.hp <= 0) { w.rcKeeperDown = true; pr.rcKeepers = (pr.rcKeepers || 0) + 1; game.toast(w.rcRuins ? 'The guardian sinks into the stone. The chests are yours' : 'The keeper settles down to rest. The chest is yours', '#ffd27a'); }
  }
}
{
  const t = dojoTick;
  dojoTick = (game, w, dt) => { rcTick(game, w, dt); if (game.world !== w) return; return t(game, w, dt); };
  // (a garden cave is calm, so Enter first talks to whoever is near, main.js; beside a thing to gather it gathers instead, even
  // with your partner or pet at your heels, 2026-12-09)
  const ti = townInteract;
  townInteract = (game, w) => { const p = w && w.player, M = w && w.rcGarden && w.door && MAPS[w.door.key]; if (M && p && ((M.rcNodes || []).some(N => Math.hypot(p.x - N.x, p.y - N.y) < RC.reach) || (!w.rcFight && rcFoodChestNear(w, p)))) return false; return ti(game, w); };
  const oc = openChest;   // a cave chest: shut while its keeper is up, with its own loot (props.js would roll the loot of the overworld area under the same x)
  openChest = (world, o) => {
    if (o.rcFood) return rcFoodOpen(world, o);
    if (!o.rcChest) return oc(world, o);
    if (world.rcKeeperKey === o.rcChest && !world.rcKeeperDown) {
      if (!o.toldT || performance.now() - o.toldT > 2000) { o.toldT = performance.now(); floatText(world, o.x, o.bottom - 30, world.rcRuins ? 'THE GUARDIAN WATCHES IT' : 'THE KEEPER WATCHES IT', '#ffd27a', 9); }
      return;
    }
    const game = window.GAME, pr = game.profile, Z = ZONES[o.rcZone], rank = Math.min(9, Z.ranks[1] + (o.rcRich ? 1 : 0)), x = o.x, y = o.bottom + 6, mobs = Z.mobs.filter(id => D.monsters[id]);
    o.opened = true; o.openT = 0; world.rings.push({ x, y: o.bottom - 6, r: 22, t: 0, col: '#ffd23f' });
    world.drops.push({ kind: 'card', item: rwCard(mobs, rareGate(rank)), x: x - 12, y });
    world.drops.push({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), rareGate(rank), pr.cls), x: x + 12, y });
    const g = (o.rcRich ? 600 : 400) + o.rcZone * 300; pr.gold = (pr.gold || 0) + g; floatText(world, x, o.bottom - 40, `+${g} G`, '#ffd23f', 10);
    if (!world.rcRuins || !world.objects.some(q => q.rcChest === o.rcChest && !q.opened)) rcMark(pr, o.rcChest);
    questEvent(game, 'chest'); game.save();
    game.toast(o.rcRich ? 'An old temple chest: a card, gear and gold (it fills again tomorrow)' : 'The cave chest: a card, gear and gold (it fills again tomorrow)', '#ffd27a');
  };
}
// the crystals' glow and the prompts by the ore, crystal and archway (over the darkness, in screen space)
function drawRcFront(w, now) {
  const C = w.rockCave || w.rcRuins || w.rcGarden, cam = w.cam; if (!C || !cam || !w.door) return;
  const Z = w.zoom || ZOOM, M = MAPS[w.door.key], p = w.player, pr = GAME.profile, S = (x, y) => [(x - cam.x) * Z, (y - cam.y) * Z];
  resetView(); ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const L of ((w.rockCave || w.rcGarden) && M.rcLights) || []) {
    if (!L.glow || (L.food && rcToday(pr, w.door.key + ':food'))) continue; const [x, y] = S(L.x, L.y), r = 16 * Z * (1 + 0.08 * Math.sin(now / 600 + L.x)); if (x < -40 || y < -40 || x > VW + 40 || y > VH + 40) continue;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, L.glow + '55'); rg.addColorStop(1, L.glow + '00'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  if (!p || GAME.menu) return;
  const say = (wx, wy, s) => { const [x, y] = S(wx, wy); text(s, x, y, '#ffe9a8', 7); };
  if (w.rockCave || w.rcGarden) {
    const N = (M.rcNodes || []).find(N => Math.hypot(p.x - N.x, p.y - N.y) < RC.reach);
    if (N) say(N.x, N.y + 10, rcToday(pr, `${w.door.key}:${N.n}`) ? (N.kind === 'ore' ? 'picked clean today' : N.kind === 'herb' ? 'picked for today' : 'glow spent today') : N.kind === 'ore' ? 'Enter: chip the gold ore' : N.kind === 'herb' ? 'Enter: gather the herbs' : 'Enter: take the glow crystal');
    const FC = w.rcGarden && !w.rcFight && rcFoodChestNear(w, p); if (FC) say(FC.x, FC.bottom + 12, 'Enter: open the chest');
    if (M.rcArch && Math.abs(p.x - M.rcArch.x) < 30 && Math.abs(p.y - M.rcArch.y) < 30) say(M.rcArch.x, M.rcArch.y + 12, '▲ Ancient Ruins');
    // the stairs down: a small sign over them, bobbing, on a dark backing, whenever they are on screen
    if (M.rcStairs) { const [x, y] = S(M.rcStairs.x, M.rcStairs.y - 26 + Math.sin(now / 420) * 1.5);
      if (x > -30 && y > -20 && x < VW + 30 && y < VH + 20) { const s = '▼ STAIRS DOWN', tw = textW(s, 7) + 10; ctx.fillStyle = 'rgba(10,8,20,0.8)'; rrect(ctx, x - tw / 2, y - 6, tw, 12, 4); ctx.fill(); ctx.strokeStyle = 'rgba(159,200,255,0.8)'; ctx.lineWidth = 0.7; rrect(ctx, x - tw / 2 + 0.4, y - 5.6, tw - 0.8, 11.2, 4); ctx.stroke(); text(s, x, y + 0.3, '#d8e8ff', 7); } }
    // THE WAY OUT (2026-12-01): a sign like the stairs' one over the way you came in, on every floor, and while it is off screen a
    // small marker on the screen's edge pointing to it. Close to it, how to leave.
    if (w.entry) {
      const E = w.entry, [ex, ey] = S(E.x, E.y - 22 + Math.sin(now / 420 + 1) * 1.5), lbl = '▲ WAY OUT', tw = textW(lbl, 7) + 10;
      const sign = (x, y, s) => { const t = textW(s, 7) + 10; ctx.fillStyle = 'rgba(10,8,20,0.8)'; rrect(ctx, x - t / 2, y - 6, t, 12, 4); ctx.fill(); ctx.strokeStyle = 'rgba(150,230,150,0.85)'; ctx.lineWidth = 0.7; rrect(ctx, x - t / 2 + 0.4, y - 5.6, t - 0.8, 11.2, 4); ctx.stroke(); text(s, x, y + 0.3, '#d8ffd8', 7); };
      // (the signs keep above the spell bar at the foot of the screen, RC_OUT.foot, and clear of the top HUD, RC_OUT.top)
      const top = RC_OUT.top, foot = VH - RC_OUT.foot;
      if (ex > -30 && ey > top && ex < VW + 30 && ey < foot) {
        sign(ex, ey, lbl);
        if (Math.hypot(p.x - E.x, p.y - E.y) < 44) sign(ex, Math.min(foot, ey + 13), 'walk down to leave');
      } else if (ex > -30 && ex < VW + 30 && ey >= foot && ey < VH + 40) {
        sign(ex, foot, '▼ WAY OUT');   // (just under the bar: the sign sits on the bar's top edge, pointing down)
      } else {
        const cx = VW / 2, cy = VH / 2, dx = ex - cx, dy = ey - cy, x0 = tw / 2 + 8, x1 = VW - tw / 2 - 8;
        const kx = dx > 0 ? (x1 - cx) / dx : dx < 0 ? (x0 - cx) / dx : Infinity, ky = dy > 0 ? (foot - cy) / dy : dy < 0 ? (top - cy) / dy : Infinity, k = Math.min(kx, ky);
        const ar = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? '▶' : '◀') : (dy > 0 ? '▼' : '▲');
        sign(cx + dx * k, cy + dy * k, ar + ' WAY OUT');
      }
    }
  }
}
{
  const dw = drawWorld;
  drawWorld = (world, cam, bg, now) => { const r = dw(world, cam, bg, now); if (world && (world.rockCave || world.rcRuins || world.rcGarden)) drawRcFront(world, now); return r; };
}

// FINDING CAVES: the first time you come near a cave mouth it goes in your finds (pr.rcFound[key] = 1) with a soft note and a
// summon coin. The radar shows cave mouths in range as a little arch (dimmed once today's chest is taken). Titles: Spelunker
// (10 caves found) and Keeper's Friend (10 cave keepers or ruins guardians rested, pr.rcKeepers).
// (2026-11-07) A cave stays hidden behind a heap of rubble (vines over it in the green lands, snow in the frost) until you walk
// right up to it: then the stones tumble away with a puff of dust and two soft notes, and the hole is open from then on.
const RC_FIND = { near: 56, coin: 1, tumble: 800 };
function rcFindTick(game, w) {
  const pr = game.profile, p = w.player; if (!pr || !p || !w.overworld || w.interior || w.home || !w._rcCaves) return;
  // (2026-12-09, testing "some caves cant enter": a prop, bone or bush placed after the caves were laid out could stand in a
  // doorway again, so the way in is cleared once more every 2 s while the hero is near)
  const tNow = performance.now();
  for (const C of w._rcCaves) if (Math.abs(p.x - C.fx) < 220 && Math.abs(p.y - C.fb) < 220 && !(tNow - (C.clearAt || 0) < 2000)) { C.clearAt = tNow; rcDoorClear(w, rcDoorTest(w, C.fx, C.fb).clear); }
  for (const C of w._rcCaves) {
    if ((pr.rcFound && pr.rcFound[C.key]) || Math.abs(p.x - C.x) > RC_FIND.near || p.y - C.y > RC_FIND.near || p.y < C.ft) continue;
    (pr.rcFound = pr.rcFound || {})[C.key] = 1; pr.coins = (pr.coins || 0) + RC_FIND.coin;
    (w.rcOpened = w.rcOpened || {})[C.key] = performance.now();
    for (let i = 0; i < 14; i++) w.particles.push({ x: C.fx + rand(-12, 12), y: C.fb - rand(2, 18), vx: rand(-40, 40), vy: rand(-30, 4), t: 0, life: rand(400, 800), col: C.zone === 3 ? '#e8f0ff' : '#c8b898', size: rand(2, 4), puff: true });
    if (typeof SFX !== 'undefined' && SFX.notice) SFX.notice();
    const n = Object.keys(pr.rcFound).length;
    game.toast(`You found a cave: ${C.name}${C.garden ? ` · ${RC_GARDEN.tag}` : C.ruins ? ' (something old lies deep inside)' : ''} · +${RC_FIND.coin} coin · ${n} found`, '#c8d8ff');
    game.save(); break;
  }
}
{
  const zt = zoneDoorTick;
  zoneDoorTick = (game, w, dt, inp) => { zoneDoors(w); rcFindTick(game, w); return zt(game, w, dt, inp); };
  // (2026-12-09, the user: "some caves cant enter": main.js can return before the camps' door check in a frame, events, black
  // holes; finding a cave is checked after every overworld update too, so standing at a hidden cave's door always finds it)
  const uo = updateOverworld;
  updateOverworld = (game, w, dt) => { const r = uo(game, w, dt); try { if (w && w.overworld && !w.interior && !w.home) { zoneDoors(w); rcFindTick(game, w); } } catch (e) {} return r; };
  for (const B of [{ id: 'spelunker', name: 'Spelunker', tier: 2, need: 10, how: 'Find 10 caves', prog: pr => Object.keys(pr.rcFound || {}).length, pas: ['regen', 'crit'] },
                   { id: 'keepersfriend', name: "Keeper's Friend", tier: 3, need: 10, how: 'Rest 10 cave keepers or ruins guardians', prog: pr => pr.rcKeepers || 0, pas: ['barrier', 'brutal', 'regen'] }]) {
    const t = { id: B.id, name: B.name, tier: B.tier, how: B.how, prog: pr => [B.prog(pr), B.need] };
    TITLE_LIST.push(t); TITLE_BY[B.id] = t; TITLE_PASSIVES[B.id] = B.pas;
  }
}

// EACH ZONE'S CAVES LOOK THEIR OWN: the green lands' caves have mossy logs and blue crystals; the warm lands' caves red crystals
// on embers and a warmer dark; the frost caves tall ice crystals and ice clusters and a cool blue dark. The dark's colour
// (r,g,b) goes into drawRockCaveDark. Every cave has soft motes drifting in your light (snowflakes in the frost caves), and
// now and then a drip of water: a tiny ripple near you and one very quiet music-box note (Settings ▸ CHIMES off: silent).
const RC_LOOKS = [
  { crystals: [['264', 15], ['264', 16], ['264', 17], ['264', 18], ['264', 19]], decor: [['226', 4, 0], ['226', 4, 0]], glow: '#8fd8ff', dark: '6,10,16', mote: '255,236,190' },
  { crystals: [['264', 15], ['264', 17], ['264', 19], ['254', 0]], decor: [['226', 4, 0]], glow: '#a8c8ff', dark: '8,6,20', mote: '220,210,255' },
  { crystals: [['292', 0], ['292', 0], ['264', 18]], decor: [['242', 2, 1], ['293', 1, 1]], glow: '#ffb07a', dark: '18,9,6', mote: '255,200,150' },
  { crystals: [['264', 0], ['264', 2], ['264', 4], ['264', 8], ['264', 11]], decor: [['264', 13, 1], ['264', 14, 1]], glow: '#bfe8ff', dark: '6,12,26', mote: '240,248,255', snow: true },
  // (2026-12-20) the desert's temples had no look and took the frost one (ice crystals, snow): a warm one of their own
  { crystals: [['254', 0]], decor: [], glow: '#ffd890', dark: '16,12,6', mote: '255,232,180' },
];
const rcLook = C => C && C.garden ? RC_GARDEN.look : RC_LOOKS[Math.max(0, Math.min(RC_LOOKS.length - 1, (C && C.zone) || 0))];
const RC_DRIP = { gap: [6000, 11000], notes: [784, 880, 988, 1175], vol: 0.018 };
function rcAmbient(game, w, dt) {
  const C = w.rockCave || w.rcGarden; if (!C || !w.player) return;
  C.dripT = (C.dripT == null ? 3000 : C.dripT) - dt; if (C.dripT > 0) return;
  C.dripT = rand(...RC_DRIP.gap);
  const p = w.player, M = MAPS[w.door.key];
  for (let k = 0; k < 20; k++) {
    const x = p.x + rand(-110, 110), y = p.y + rand(-70, 60), tx = Math.floor(x / T), ty = Math.floor(y / T);
    if (!M.open || !M.open(tx, ty)) continue;
    w.rings.push({ x, y, r: 7, t: 0, col: 'rgba(190,215,255,0.55)' }, { x, y, r: 4, t: -160, col: 'rgba(190,215,255,0.4)' });
    if (typeof SET === 'undefined' || SET.chimes !== false) { const A = typeof SFX !== 'undefined' && SFX.audio && SFX.audio(); if (A && typeof cueNote === 'function') cueNote(A, pick(RC_DRIP.notes), A.ac.currentTime + 0.01, RC_DRIP.vol); }
    break;
  }
}
// the motes: drawn over the darkness around the hero, slowly drifting (screen space, no state kept)
{
  const df = drawRcFront;
  drawRcFront = (w, now) => {
    const r = df(w, now), C = w.rockCave || w.rcGarden, cam = w.cam, p = w.player; if (!C || !cam || !p) return r;
    const Lk = rcLook(C.cave), Z = w.zoom || ZOOM, cx = (p.x - cam.x) * Z, cy = (p.y - 12 - cam.y) * Z, R = RCAVE.light * 0.75;
    resetView(); ctx.save();
    for (let i = 0; i < 16; i++) {
      const a = auraHash ? auraHash(i * 3.1) : (i * 0.37) % 1, b = auraHash ? auraHash(i * 7.7) : (i * 0.61) % 1;
      const k = ((now / (Lk.snow ? 5200 : 9000)) + b) % 1, x = cx + (a - 0.5) * 2 * R + Math.sin(now / 1400 + i) * 6, y = Lk.snow ? cy - R + k * 2 * R : cy + R - k * 2 * R;
      const d = Math.hypot(x - cx, y - cy) / R; if (d > 1) continue;
      ctx.fillStyle = `rgba(${Lk.mote},${(0.45 * (1 - d) * Math.sin(k * Math.PI)).toFixed(3)})`; const sz = Lk.snow ? 1.6 : 1.1; ctx.fillRect(Math.round(x), Math.round(y), sz, sz);
    }
    ctx.restore(); return r;
  };
}

// THE HOLE IN THE WALL (2026-11-07): drawn over the plateau's rock face, on the ground layer (world.js drawDust), so the hero and
// everyone stand in front of it. An arched opening into soft darkness with a faint warm glow deep inside, a rim of lighter
// stones with a keystone, a shadow on the ground in front; moss strands hanging over it in the green lands, small icicles in
// the frost. Not found yet: a heap of rounded stones fills it (vines or a snow cap over them), which tumbles away when you
// come close (rcFindTick).
const RC_HOLE = {
  looks: { 0: { rim: '#a89a84', dark: '#4a4036', stone: '#8c8272', stoneDk: '#5a5246', over: '#5aa048' }, 3: { rim: '#d4e0f2', dark: '#6a7a98', stone: '#b4c2da', stoneDk: '#7484a4', over: '#f4f8ff' },
          4: { rim: '#e2c48e', dark: '#8a6a3a', stone: '#d0ae74', stoneDk: '#9a7a48', over: '#f2dca6' },
          2: { rim: '#c4c6de', dark: '#545878', stone: '#a6aac8', stoneDk: '#6c7094', over: '#ffffff' } },
};
const RC_ARCH = { hw: 12, open: 34, foot: 4, top: 44, ms: 260 };   // the arch's opening (half width, height) for the rubble, how far its frame reaches below its origin, ms per swirl frame
// (2026-11-07: it fits inside the rock face: scaled down so its top stays under the face's top edge, its foot on the ground)
const rcArchScale = C => Math.min(1, (C.fb - C.ft - 2) / RC_ARCH.top);   // (its sprite's rows 0-44 show: the pillars' pointed tips below are cut at the ground)
// SOFTENED WHITE (2026-11-07, the user's pick from a mock-up): so the arch sits in the cliff, its red outline becomes the cliff's
// darkest earth tone and its white stone is warmed a little toward the cliff's lightest; the purple swirl stays as it is. The
// colours are read off that zone's own plateau face tiles (PLAT_SETS), so each zone's arch matches its cliff. Made once per
// tileset, when its tiles have loaded (until then the plain arch).
const RC_TINT = { mix: 0.18, cache: {} };
const RC_GLIM = { near: 160, ms: 2400 };
const RC_HIDE = { rubble: false };   // (the old heap of stones over a hidden cave, kept but off: hidden caves are plain cliff)   // the hidden cave's glimmer: how near you must be, and the length of each glint's slow cycle
function rcArchFor(C) {
  const A = window.CAVE_ARCH, key = C.ts; if (!A || key == null) return A;
  if (RC_TINT.cache[key]) return RC_TINT.cache[key];
  const S = typeof PLAT_SETS !== 'undefined' && PLAT_SETS[key], ti = tilesetImg(key), ai = img(A.imgs[0]);
  if (!S || !ti || !(ti.width || ti.naturalWidth) || !ai || !ai.complete || !ai.naturalWidth) return A;
  try {
    const W = ti.width || ti.naturalWidth, H = ti.height || ti.naturalHeight, tc = document.createElement('canvas'); tc.width = W; tc.height = H;
    const tg = tc.getContext('2d'); tg.drawImage(ti, 0, 0); const td = tg.getImageData(0, 0, W, H).data;
    const tiles = new Set(); for (const P of [...S.face.flatMap(r => [r.l, r.r, ...r.m]), ...S.sideL, ...S.sideR]) for (const t of [P.g, P.o]) if (t != null) tiles.add(t);
    const lum = q => q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11, cols = [];
    for (const t of tiles) for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const i = ((Math.floor(t / 16) * T + y) * W + (t % 16) * T + x) * 4; if (i + 3 >= td.length || td[i + 3] < 200) continue;
      const r = td[i], g = td[i + 1], b = td[i + 2]; if (g > r + 6 && g > b) continue;   // (not the grass along its top)
      cols.push([r, g, b]);
    }
    if (cols.length < 8) return A;
    cols.sort((a, b) => lum(a) - lum(b));
    const dark = cols[Math.floor(cols.length * 0.04)], light = cols[Math.floor(cols.length * 0.96)];
    const c = document.createElement('canvas'); c.width = ai.naturalWidth; c.height = ai.naturalHeight; const g = c.getContext('2d'); g.drawImage(ai, 0, 0);
    const id = g.getImageData(0, 0, c.width, c.height), d = id.data, m = RC_TINT.mix;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue; const r = d[i], gg = d[i + 1], b = d[i + 2], mx = Math.max(r, gg, b), sat = mx ? (mx - Math.min(r, gg, b)) / mx : 0;
      if (r > 140 && gg < 100 && b < 100) { d[i] = dark[0]; d[i + 1] = dark[1]; d[i + 2] = dark[2]; }   // the red outline: the cliff's darkest
      else if (sat < 0.25 && lum([r, gg, b]) > 70) { d[i] = r * (1 - m) + light[0] * m; d[i + 1] = gg * (1 - m) + light[1] * m; d[i + 2] = b * (1 - m) + light[2] * m; }   // the white stone, warmed toward the cliff
    }
    g.putImageData(id, 0, 0);
    return (RC_TINT.cache[key] = { ...A, canvas: c });
  } catch (e) { return A; }
}
function rcHoleLook(C) { return RC_HOLE.looks[C.zone >= 2 && C.zone <= 4 ? C.zone : 0]; }   // (green lands, Skyreach cloud stone, frost, desert sandstone)
function rcArch(x, fb, hw, H) { ctx.beginPath(); ctx.moveTo(x - hw, fb); ctx.lineTo(x - hw, fb - H + hw); ctx.arc(x, fb - H + hw, hw, Math.PI, 0); ctx.lineTo(x + hw, fb); ctx.closePath(); }
function drawRcHole(w, C, now) {
  // THE ARCH (2026-11-07, the user's pick): Zenonia 2's white stone arch over a slowly turning purple swirl (assets/cave_arch.js,
  // tools/build_cave_arch.py) stands against the rock face as every cave's way in. Until its image has loaded, the drawn hole.
  const A = window.CAVE_ARCH, aim = A && img(A.imgs[0]), arch = !!(aim && aim.complete && aim.naturalWidth);
  const sc = arch ? rcArchScale(C) : 1, L = rcHoleLook(C), hw = arch ? RC_ARCH.hw * sc : RC_WALL.w / 2, H = arch ? RC_ARCH.open * sc : Math.min(30, C.fb - C.ft - 4), x = C.fx, fb = C.fb, found = rcFoundIt(C);
  const opened = w.rcOpened && w.rcOpened[C.key], k = opened ? Math.min(1, (performance.now() - opened) / RC_FIND.tumble) : 1;
  // PLAIN CLIFF (2026-11-08, the user's pick from a mock-up; the heap of stones looked ugly): a cave not yet found draws nothing at
  // all, just the cliff, until you walk right up to it; then, with the puff of dust, the arch fades in (over RC_FIND.tumble ms)
  if (!found) return;
  ctx.save(); ctx.globalAlpha = k;
  if (arch) {   // (2026-11-07: set into the ground, not floating: the sprite's pointed feet are cut off at the ground line, and a thin
    // contact shadow sits right along its base instead of an oval below it)
    const seq = A.anims.idle[2], fr = seq[Math.floor(now / RC_ARCH.ms) % seq.length];   // (the swirl turns slowly: cozy)
    ctx.save(); ctx.beginPath(); ctx.rect(x - 40, fb - 60, 80, 60); ctx.clip();
    drawBankFrame(rcArchFor(C), fr, x, fb - RC_ARCH.foot * sc, { scale: sc });
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(Math.round(x - 24 * sc), fb, Math.round(48 * sc), 2);
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, fb + 3, hw + 6, 4, 0, 0, Math.PI * 2); ctx.fill();   // its shadow on the ground
  rcArch(x, fb, hw + 2.5, H + 2.5); ctx.fillStyle = L.dark; ctx.fill();   // the rim: a dark edge, then lighter stones
  rcArch(x, fb, hw + 1.5, H + 1.5); ctx.fillStyle = L.rim; ctx.fill();
  if (found) {
    const g = ctx.createLinearGradient(0, fb - H, 0, fb); g.addColorStop(0, '#07060a'); g.addColorStop(0.75, '#140f0e'); g.addColorStop(1, '#221a14');
    rcArch(x, fb, hw, H); ctx.fillStyle = g; ctx.fill();
    const glow = ctx.createRadialGradient(x, fb - 3, 0, x, fb - 3, hw); glow.addColorStop(0, `rgba(255,214,150,${0.10 + 0.03 * Math.sin(now / 900)})`); glow.addColorStop(1, 'rgba(255,214,150,0)');
    ctx.fillStyle = glow; rcArch(x, fb, hw, H); ctx.fill();   // (a faint warm glow, deep inside)
  }
  for (let i = -2; i <= 2; i++) {   // the stones round the arch, and its keystone
    const an = -Math.PI / 2 + i * 0.5, cx = x + Math.cos(an) * (hw + 1), cy = fb - H + hw + Math.sin(an) * (hw + 1);
    ctx.fillStyle = i === 0 ? L.rim : L.stone; ctx.strokeStyle = L.dark; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.rect(Math.round(cx - (i === 0 ? 3 : 2.5)), Math.round(cy - (i === 0 ? 3.5 : 2.5)), i === 0 ? 6 : 5, i === 0 ? 7 : 5); ctx.fill(); ctx.stroke();
  }
  if (C.zone === 3) { ctx.fillStyle = '#eef6ff'; for (const [dx, len] of [[-7, 5], [-1, 7], [5, 4]]) { ctx.beginPath(); ctx.moveTo(x + dx - 1.5, fb - H + 2); ctx.lineTo(x + dx + 1.5, fb - H + 2); ctx.lineTo(x + dx, fb - H + 2 + len); ctx.closePath(); ctx.fill(); } }   // icicles
  else if (C.zone !== 4 && C.zone !== 2) { ctx.strokeStyle = L.over; ctx.lineWidth = 1.2; for (const [dx, len] of [[-9, 7], [-4, 4], [6, 8], [10, 5]]) { ctx.beginPath(); ctx.moveTo(x + dx, fb - H + (Math.abs(dx) > 7 ? 6 : 1)); ctx.lineTo(x + dx + Math.sin(now / 1400 + dx) * 0.8, fb - H + (Math.abs(dx) > 7 ? 6 : 1) + len); ctx.stroke(); } }   // moss strands
  }
  if (RC_HIDE.rubble && (!found || k < 1)) {   // the rubble: rounded stones filling the hole (off since 2026-11-08: RC_HIDE)
    let sd = rcHash(C.key + 'rubble'); const r = () => ((sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0) / 4294967296);
    ctx.save(); rcArch(x, fb + 20, hw + 6, H + 20); ctx.clip();
    for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) {
      const sx = x + (col - 1) * Math.min(9, hw * 0.72) + ((row % 2) - 0.5) * 3 + (r() - 0.5) * 2, sy = fb - 4 - row * 7 + (r() - 0.5) * 2, rr = (4 + r() * 1.5) * Math.max(0.7, Math.min(1, hw / 12));
      if (sy - rr < fb - H - 1) continue;
      const fall = found ? k : 0, dy = fall * fall * (18 + row * 6), dx = fall * (col - 1) * 8;
      ctx.globalAlpha = 1 - fall; ctx.fillStyle = (row + col) % 2 ? L.stone : L.rim; ctx.strokeStyle = L.stoneDk; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.arc(sx + dx, sy + dy, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // A GLIMMER (2026-11-07): while it is hidden and you are within RC_GLIM.near, a few tiny purple glints show softly, one at a
    // time, between the stones, as if the swirl behind them catches the light: a hint that something is there.
    const pl = w.player;
    if (!found && pl && Math.hypot(pl.x - x, pl.y - fb) < RC_GLIM.near) {
      for (let j = 0; j < 3; j++) {
        const ph = ((now / RC_GLIM.ms) + j / 3 + (rcHash(C.key) % 7) / 7) % 1, a = Math.max(0, Math.sin(ph * Math.PI * 2)) ** 3;
        if (a < 0.05) continue;
        const gx = x + [-0.45, 0.1, 0.5][j] * hw * 1.4, gy = fb - [0.3, 0.62, 0.42][j] * H;
        ctx.globalAlpha = a * 0.85; ctx.fillStyle = '#d8a8ff'; ctx.fillRect(Math.round(gx) - 0.5, Math.round(gy) - 1.5, 1, 3); ctx.fillRect(Math.round(gx) - 1.5, Math.round(gy) - 0.5, 3, 1);
      }
      ctx.globalAlpha = 1;
    }
    ctx.globalAlpha = found ? 1 - k : 1;
    if (C.zone >= 2 && C.zone <= 4) { ctx.fillStyle = L.over; ctx.beginPath(); ctx.ellipse(x, fb - H + hw - 2, hw - 2, 4, 0, Math.PI, 0); ctx.fill(); }   // a cap of snow (or drifted sand, or a wisp of cloud)
    else { ctx.strokeStyle = L.over; ctx.lineWidth = 1.4; for (const dx of [-8, -2, 4, 9]) { ctx.beginPath(); ctx.moveTo(x + dx, fb - H + 3); ctx.quadraticCurveTo(x + dx + 3, fb - H / 2, x + dx - 1, fb - 6); ctx.stroke(); } }   // vines hanging over it
    ctx.restore();
  }
  ctx.restore();
}
{
  const dd = drawDust;
  drawDust = (world, now) => {
    try { if (world && world.overworld && !world.interior && !world.home && world._rcCaves) { const p = world.player; for (const C of world._rcCaves) if (!p || (Math.abs(C.fx - p.x) < 420 && Math.abs(C.fb - p.y) < 300)) drawRcHole(world, C, now); } } catch (e) {}
    return dd(world, now);
  };
}

// THE CAVES PAGE (2026-11-08), in the pause menu's JOURNAL: every land with caves, how many of its caves you have found, and
// the found ones by name: a gold ◆ while today's chest is still waiting there, a dim ◇ once you have taken it. Caves not yet
// found stay unnamed ("2 still hidden"), so it is a gentle nudge, not a map.
const RC_PAGE = { W: 440, row: 44 };
if (typeof JOURNAL !== 'undefined') JOURNAL.splice(2, 0, { id: 'caves', title: 'CAVES', sub: 'The caves you have found, land by land', col: '#d8b8ff' });
{
  const jo = journalOpen;
  journalOpen = (game, m, id) => { if (id !== 'caves') return jo(game, m, id); m.view = 'caves'; m.t = 0; };
  const up = updatePause;
  updatePause = (game, m, dt) => {
    if (m.view !== 'caves') return up(game, m, dt);
    m.t += dt; const k = navInput();
    if ((k.back || k.ok || mouse.click) && m.t > 150) { m.view = 'journal'; m.t = 0; }
    return;
  };
  const dp = drawPause;
  drawPause = (game, m, now) => {
    if (m.view !== 'caves') return dp(game, m, now);
    dp(game, { ...m, view: 'journal' }, now);   // (the Journal underneath)
    const pr = game.profile || {}, L = RC_BOOK.list, lands = [];
    if (L) for (const z of [0, 1, 2, 3, 4]) { const cs = L.filter(c => c.zone === z); if (cs.length) lands.push({ z, cs, found: cs.filter(c => pr.rcFound && pr.rcFound[c.key]) }); }
    const W = RC_PAGE.W, H = 56 + Math.max(1, lands.length) * RC_PAGE.row + 18, x = VW / 2 - W / 2, y = Math.max(20, VH / 2 - H / 2);
    ctx.fillStyle = 'rgba(6,4,14,0.6)'; ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = '#100a18'; rrect(ctx, x, y, W, H, 6); ctx.fill();
    ctx.strokeStyle = goldFrameGrad(y, H); ctx.lineWidth = 1.2; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 6); ctx.stroke();
    goldText('CAVES', VW / 2, y + 16, 12, { spacing: 3 });
    const all = L ? L.length : 0, got = L ? L.filter(c => pr.rcFound && pr.rcFound[c.key]).length : 0;
    text(L ? `${got} of ${all} found · ◆ today's chest is waiting` : 'Step outside into the Wilds to see your caves', VW / 2, y + 32, '#d8d0e8', 7.5);
    lands.forEach((Ld, i) => {
      const ry = y + 48 + i * RC_PAGE.row, hid = Ld.cs.length - Ld.found.length;
      ctx.fillStyle = 'rgba(40,28,52,0.75)'; rrect(ctx, x + 10, ry, W - 20, RC_PAGE.row - 6, 4); ctx.fill();
      text((ZONES[Ld.z] && ZONES[Ld.z].name) || 'The Wilds', x + 18, ry + 9, '#ffe08a', 8.5, 'left');
      text(`${Ld.found.length} / ${Ld.cs.length} found${hid ? ` · ${hid} still hidden` : ''}`, x + W - 18, ry + 9, '#c8bfd8', 7, 'right');
      let tx = x + 18; const ty = ry + 25;
      if (!Ld.found.length) text('None found yet: walk along the foot of the cliffs', tx, ty, '#a8a0b8', 7, 'left');
      for (const C of Ld.found) {
        const taken = typeof rcToday === 'function' && rcToday(pr, C.key), label = `${taken ? '◇' : '◆'} ${C.name}`, tw = textW(label, 7) + 12;
        if (tx + tw > x + W - 14) { text('…', tx, ty, '#c8bfd8', 7, 'left'); break; }
        text(label, tx, ty, taken ? '#9890a8' : '#ffe9a8', 7, 'left'); tx += tw;
      }
    });
    text('Esc or Enter: back', VW / 2, y + H - 9, '#b8ae96', 7);
  };
}
// crates and chests in a rock cave: a broken crate plays its shatter and goes, an opened chest its lid (props.js updateProps;
// rooms entered like a house never ran it, so a broken crate stayed whole and could be walked onto)
{
  const ui = updateInterior;
  // (2026-12-20) a food cave's chest and mimic drop seeds and food: they fly to you there too (cavetreasure.js does it for the rest)
  updateInterior = (game, w, dt, inp) => { if ((w.rockCave || w.rcRuins || w.rcGarden) && typeof updateProps === 'function') updateProps(w, dt); if (w.rcGarden && w.drops && w.drops.length) collectDrops(game, w, dt); return ui(game, w, dt, inp); };
}
// A PARTNER'S HINT (2026-11-08): hidden caves are plain cliff, so when you pass close to one (RC_HINT.near, from in front of the
// cliff) your partner, or else your pet, says a quiet line in a speech bubble, once per cave each session. With no one along,
// a soft note in the corner instead. The cave still opens only when you walk right up to it.
const RC_HINT = { near: 120, show: 3400, lines: ['Do you feel that? A cool draught from the cliff.', 'Listen... wind whistling out of the rock.', 'This cliff hums softly. Let\'s look along its foot.', 'Something sparkled in the rock just now.'] };
function rcHintTick(game, w) {
  const pr = game.profile, p = w && w.player; if (!pr || !p || !w.overworld || w.interior || w.home || !w._rcCaves || game.menu) return;
  for (const a of w.actors) if (a.rcSayUntil && performance.now() > a.rcSayUntil) { if (a.say && a.say.rc) a.say = null; a.rcSayUntil = 0; }
  const H = (w.rcHinted = w.rcHinted || {});
  for (const C of w._rcCaves) {
    if (H[C.key] || (pr.rcFound && pr.rcFound[C.key]) || p.y < C.ft || Math.hypot(p.x - C.x, p.y - C.y) > RC_HINT.near) continue;
    H[C.key] = 1;
    const line = RC_HINT.lines[rcHash(C.key + 'hint') % RC_HINT.lines.length];
    const who = w.actors.find(a => a.heroPartner && !a.dead && !a.riding) || w.actors.find(a => a.ally && a.owner === p && !a.dead && !a.riding);
    if (who) { who.say = { s: line, t: RC_HINT.show, rc: true }; who.rcSayUntil = performance.now() + RC_HINT.show; }
    else game.toast(line, '#d8c8ff');
    break;
  }
}
{
  const zt = zoneDoorTick;
  zoneDoorTick = (game, w, dt, inp) => { try { rcHintTick(game, w); } catch (e) {} return zt(game, w, dt, inp); };
}
// TEST HELPERS (2026-12-09), for the console: rcAudit() lists every cave of this world (from outdoors, or the world outside when
// indoors) with whether its way in works now (rcDoorTest on today's objects); rcGardenGo(n) walks straight into the n-th garden
// cave. Neither saves nor marks anything found.
window.rcAudit = () => {
  const g = window.GAME, w = g && g.world && (g.world.interior ? g.outside : g.world); if (!w || !w.overworld || w.home) return 'Step out into the Wilds first';
  zoneDoors(w); const pr = g.profile || {};
  const rows = rcCaves(w).map(C => { const t = rcDoorTest(w, C.fx, C.fb); return { key: C.key, name: C.name, zone: C.zone, kind: C.garden ? 'garden' : C.ruins ? 'cave + ruins' : 'cave', reachable: t.ok && !t.clear.length, why: t.ok ? (t.clear.length ? 'something stands in front' : '') : t.why, found: !!(pr.rcFound && pr.rcFound[C.key]), x: C.x, y: C.y }; });
  console.table(rows); return rows;
};
window.rcGardenGo = (n = 0) => {
  const g = window.GAME; if (!g || !g.world) return 'no game';
  if (g.world.interior) exitHouse(g);
  const w = g.world; if (!w.overworld || w.home) return 'Step out into the Wilds first';
  zoneDoors(w); const L = rcCaves(w).filter(C => C.garden), C = L[n]; if (!C) return `no garden cave ${n} (${L.length} in this world)`;
  const out = findOpen(w, C.x, C.y + 22); rcEnter(g, C, 0, { x: out.x, y: out.y - 16 }); g.menu = null;
  return `${C.name} (${C.key}, zone ${C.zone}): ${L.length} garden caves in this world`;
};

;
// ==== js/origcaves.js ====
'use strict';
// ORIGINAL CAVE LAYOUTS (the user's pick, 2026-11-07): each rock-cave floor (rockcaves.js) is now one of Zenonia 1's own hand-made
// cave maps that the game had never used (tools/build_cave_maps.py -> assets/cave_maps.js, keys oc004 ...), instead of a
// generated layout. rcMap still adds the crystals, the ore and crystal to gather, the stairs (or the keeper's chest on the last
// floor), the archway to the Ruins and the darkness; only the rock and floor come from the original.
// Which map: picked from the cave (its region) and the floor, so a cave keeps the same floors every visit and its floors are
// never the same map twice in a row. The way in is the lowest open spot (as the generated caves had it), the way on is the open
// spot farthest from it with room round it, and anything the player cannot reach from the way in is left as it is.
const OCAVE = { pool: ['oc004', 'oc032', 'oc033', 'oc034', 'oc040', 'oc055', 'oc057', 'oc087', 'oc036'],
  // each land's caves look their own (2026-11-07): the dusk woods' caves are Zenonia 2's purple twilight dungeon, the warm lands' caves are Zenonia 1's lava dungeon, the frost lands' its ice
  // castle's spare floors, the desert's its desert temple; the rest (and any land without a set) the plain caves above.
  // (Floors too small to hold the ore, crystals and traps are left out: 069, 048, 052; and Zenonia 2 maps our decoder only half
  // reads, with scattered tiles: purple 002, 003, 075, 077, 080, 081, exported but unused. Zenonia 2's lava fields (oe), crystal ice
  // caverns (oy) and golden sand temple (og) join the warm, frost and desert sets; the ones the overworld already uses (lava 064, 066,
  // ice 040, 042, gold 029) and the tiny ones (124, 145, 138, 139) are left out.)
  byZone: { 1: ['op001', 'op004', 'op072', 'op074', 'op078', 'op079', 'op149'], 2: ['ol074', 'ol075', 'ol076', 'ol080', 'ol081', 'ol082', 'ol084', 'oe061', 'oe062', 'oe063', 'oe065', 'oe068', 'oe069', 'oe148'],
    3: ['oi064', 'oi065', 'oy034', 'oy035', 'oy037', 'oy038', 'oy039', 'oy041', 'oy043'],
    4: ['od007', 'od044', 'od049', 'og025', 'og026', 'og030', 'og031', 'og032', 'og033', 'og094', 'og146'] } };
// (2026-12-20, the dungeon cave survey: op076 has broken half-read tiles along its bottom, where the way in fell, and og092, og093,
// og095 and og099 have walkable black holes in their floors, Zenonia 2 cells our decoder leaves empty. All five are out of the lists.
// oc005 too: one long corridor in a field of flat dark fill tiles (OCAVE_VOID); without the fill it is a bare corridor.)
let ocaveHint = null;
function ocaveMapFor(C, f) {
  const own = (OCAVE.byZone[(C && C.zone) || 0] || []).filter(k => D.world.maps[k]), pool = own.length ? own : OCAVE.pool.filter(k => D.world.maps[k]); if (!pool.length) return null;
  // (7: so caves with a small set still differ from each other. 2026-12-20: with 14 maps, 7 * ri only ever reached 2 of them per
  // floor, so 8 of the warm lands' 14 lava maps were never used: the step is now the first odd number from 7 that shares no factor with the set's size)
  const gcd = (a, b) => b ? gcd(b, a % b) : a; let k = 7; while (gcd(k, pool.length) > 1) k += 2;
  return pool[(((C && C.ri) || 0) * k + f) % pool.length];
}
// BLACK NOTCHES (2026-11-20, the user: "black tile"): the original floors have a few empty cells (no ground: drawn black) inside
// their wall art, worst in the ice castle's spare floors, where they showed as black squares in the ice. Each small pocket of
// empty cells (OCAVE_NOTCH cells or fewer: the big empty areas round some caves are their darkness and stay) takes the ground
// of its nearest wall cell (a floor cell only if no wall is near), and stays solid.
const OCAVE_NOTCH = 12, OCAVE_FILLALL = new Set([206]);
function ocaveFillNotches(M) {
  const W = M.w, H = M.h, n = W * H, empty = i => !(M.ground[i] & 0xff), seen = new Uint8Array(n);
  for (let i0 = 0; i0 < n; i0++) {
    if (seen[i0] || !empty(i0)) continue;
    const pocket = [], st = [i0]; seen[i0] = 1; let edge = false;
    while (st.length) { const i = st.pop(), x = i % W, y = (i - x) / W; pocket.push(i); if (x === 0 || y === 0 || x === W - 1 || y === H - 1) edge = true;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (!seen[j] && empty(j)) { seen[j] = 1; st.push(j); } } }
    if (!OCAVE_FILLALL.has(M.tileset) && (pocket.length > OCAVE_NOTCH || edge)) continue;   // (the ice caves: every pocket, their walls are light ice, not darkness)
    for (let pass = 0; pass < 40; pass++) for (const i of pocket) {
      if (!empty(i)) continue; const x = i % W, y = (i - x) / W; let pickSolid = -1, pickAny = -1;
      for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (empty(j)) continue; if (M.solid[j] && pickSolid < 0) pickSolid = j; if (pickAny < 0) pickAny = j; }
      const src = pickSolid >= 0 ? pickSolid : pickAny; if (src < 0) continue;
      M.ground[i] = (M.ground[src] & 0xff) | (1 << 8); M.overlay[i] = 0; M.solid[i] = 1;
    }
  }
}
// OPEN EDGES (2026-12-20, the dungeon cave survey: on 57 of the 60 maps the floor ran right off the map's edge into black, since
// the original maps were pieces of bigger dungeons and their halls led on to the next map). Closing them with wall tiles learned
// from the same maps was tried and did not blend (a flat band on the plain caves, black notches on the others), so no tile is
// changed: the outermost row of floor becomes solid (you can no longer step into the void) and drawRockCaveDark lays the cave's
// own darkness over each opening, OCAVE_EDGE.fade px deep, so the hall seems to go on into the dark.
const OCAVE_EDGE = { fade: 44, a: 0.97 };
// VOID FILL (2026-12-20, the user showed oc005: the hero, crystals, boulders and crates standing in an empty dark field under the
// corridor). Some maps fill the space round their halls with a plain fill tile, one flat dark colour with no floor art, and leave
// it walkable, so the way in, the decorations and the crates could land out there with no walls round them. These tiles (found by
// their pictures: a single flat colour, darker than 40 of 255) are void: solid, and never floor. By tileset, ground value - 1.
const OCAVE_VOID = { 2: [5], 202: [26, 69, 70], 6: [107], 205: [114] };
function ocaveVoid(M) {
  const L = OCAVE_VOID[M.tileset]; if (!L) return;
  for (let i = 0; i < M.w * M.h; i++) if (!M.solid[i] && !(M.overlay[i] & 0xff) && L.includes(M.ground[i] & 0xff)) M.solid[i] = 1;
}
// (keep: a point in px, the way in of a map whose way in is on its edge, as the Ancient Ruins rooms: that opening stays)
function ocaveEdges(M, keep) {
  const W = M.w, H = M.h, runs = [], kx = keep ? Math.floor(keep[0] / 16) : -9, ky = keep ? Math.floor(keep[1] / 16) : -9;
  // (any open edge cell, drawn or not: ol076 had one with only an overlay, no ground)
  const floor = i => !M.solid[i];
  for (const side of ['t', 'b', 'l', 'r']) {
    const n = side === 't' || side === 'b' ? W : H; let a = -1;
    const cell = k => side === 't' ? k : side === 'b' ? (H - 1) * W + k : side === 'l' ? k * W : k * W + W - 1;
    for (let k = 0; k <= n; k++) {
      const on = k < n && floor(cell(k));
      if (on) { if (a < 0) a = k; continue; }
      if (a < 0) continue;
      const near = [...Array(k - a).keys()].some(d => { const i = cell(a + d), x = i % W, y = (i - x) / W; return Math.abs(x - kx) <= 3 && Math.abs(y - ky) <= 3; });
      if (!near) { for (let d = a; d < k; d++) M.solid[cell(d)] = 1; runs.push({ side, a, b: k - 1 }); }
      a = -1;
    }
  }
  M.ocEdges = runs;
}
{
  // (2026-12-20: drawn first as one gradient strip per opening, it showed as hard-sided dark blocks over the floor; now a soft round
  // shadow on every edge cell, overlapping, so each opening fades out along its length and at its ends. Drawn once per map and
  // colour into a small picture in map pixels and put down each frame scaled, like the cave's darkness)
  const art = (M, col) => {
    if (M._ocEdgeArt && M._ocEdgeArt.col === col) return M._ocEdgeArt.list;
    const F = OCAVE_EDGE.fade, list = [];
    for (const e of M.ocEdges) {
      const across = e.side === 't' || e.side === 'b', edge = e.side === 't' ? 0 : e.side === 'b' ? M.h * 16 : e.side === 'l' ? 0 : M.w * 16;
      const lo = e.a * 16 - F, hi = (e.b + 1) * 16 + F, d0 = e.side === 't' || e.side === 'l' ? edge : edge - F;
      const x = across ? lo : d0, y = across ? d0 : lo, w = across ? hi - lo : F, h = across ? F : hi - lo;
      const cv = document.createElement('canvas'); cv.width = Math.max(1, w); cv.height = Math.max(1, h); const g = cv.getContext('2d');
      for (let k = e.a; k <= e.b; k++) {
        const c = k * 16 + 8, cx = (across ? c : edge) - x, cy = (across ? edge : c) - y, rg = g.createRadialGradient(cx, cy, 0, cx, cy, F);
        rg.addColorStop(0, `rgba(${col},${OCAVE_EDGE.a})`); rg.addColorStop(0.5, `rgba(${col},${OCAVE_EDGE.a * 0.4})`); rg.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = rg; g.fillRect(0, 0, w, h);
      }
      list.push({ x, y, w, h, cv });
    }
    M._ocEdgeArt = { col, list }; return list;
  };
  const dk = drawRockCaveDark;
  drawRockCaveDark = w => {
    const r = dk(w);
    const M = w && w.door && MAPS[w.door.key], cam = w && w.cam, C = w && (w.rockCave || w.rcGarden);
    if (!M || !M.ocEdges || !M.ocEdges.length || !cam || !C) return r;
    const Z = w.zoom || ZOOM, sx = x => (x - cam.x) * Z, sy = y => (y - cam.y) * Z;
    resetView(); const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true;
    for (const a of art(M, rcLook(C.cave).dark)) {
      if (sx(a.x + a.w) < 0 || sx(a.x) > VW || sy(a.y + a.h) < 0 || sy(a.y) > VH) continue;
      ctx.drawImage(a.cv, sx(a.x), sy(a.y), a.w * Z, a.h * Z);
    }
    ctx.imageSmoothingEnabled = sm;
    return r;
  };
}
// the Ancient Ruins rooms (the original game's sun-temple maps cave0-cave3) had openings in their side walls that led off into the
// void as well; they are closed the same way the first time each is entered, all but the one at its way in
{
  const re = rcRuinsEnter;
  rcRuinsEnter = (game, C) => { const M = MAPS['cave' + (C.ri % 4)]; if (M && !M.ocEdges) ocaveEdges(M, M.entry); return re(game, C); };
}
// THE DARK PITS (2026-12-21, the user: "dont use those black circles add to exclude list like the fire"): the twilight caves'
// big dark ovals (bank 214) are not drawn (world.js FIRE_BANKS), so the cells under them that were walled off as a pit open
// up again where their tile is one of this map's own floor tiles (a wall tile under a pit stays a wall)
function ocaveOpenPits(M) {
  const W = M.w, H = M.h, floor = new Set();
  for (let i = 0; i < W * H; i++) if (!M.solid[i] && !(M.overlay[i] & 0xff)) floor.add(M.ground[i] & 0xff);
  for (const e of M.objA || []) {
    if (+e[0] !== 214) continue; const r = objRec('214', e[1]); if (!r) continue;
    const x0 = e[2] + r[4], y0 = e[3] + r[5];
    for (let y = Math.max(0, Math.floor(y0 / T)); y <= Math.min(H - 1, Math.floor((y0 + r[3] - 1) / T)); y++)
      for (let x = Math.max(0, Math.floor(x0 / T)); x <= Math.min(W - 1, Math.floor((x0 + r[2] - 1) / T)); x++) {
        const i = y * W + x; if (M.solid[i] && !(M.overlay[i] & 0xff) && floor.has(M.ground[i] & 0xff)) M.solid[i] = 0;
      }
  }
}
function ocaveBuild(src, name) {
  const O = D.world.maps[src], W = O.w, H = O.h, M = blankMap(W, H, O.tileset, 0);
  M.ground = O.ground.slice(); M.overlay = O.overlay.slice(); M.solid = O.solid.slice(); M.filler = O.filler || M.filler;
  M.objA = (O.objA || []).map(o => o.slice()); M.objB = (O.objB || []).map(o => o.slice());
  ocaveOpenPits(M);
  ocaveFillNotches(M);
  ocaveVoid(M);
  ocaveEdges(M);
  const S = (x, y) => x < 0 || y < 0 || x >= W || y >= H || !!M.solid[y * W + x];
  // (2026-12-20: on the lava floor oe148 the way in fell inside the fire gate's bones, so you arrived in an object) a cell
  // counts for the way in or the way on only if no solid object of the map stands on it or right beside it
  // (boxes as the world gives them: makeMapObject, then world.js autoSolid, which boxes anything 24 px or taller; and every picture,
  // so the stairs or the keeper's chest set down on the way on never cover one of the map's own objects)
  const boxes = [], pics = [];
  for (const e of [...M.objA, ...M.objB]) {
    if (+e[0] === 18 || FIRE_BANKS.has(pad3(e[0]))) continue; const o = makeMapObject(e); if (!o) continue;
    if (typeof autoSolid === 'function') autoSolid(o, M); if (o.box && !(typeof isDeckObject === 'function' && isDeckObject(M, pad3(e[0]), +e[1], e[2], e[3]))) boxes.push(o.box);
    const q = objRec(pad3(e[0]), e[1]); if (q && q[2] > 2 && q[3] > 2) pics.push([e[2] + q[4], e[3] + q[5], q[2], q[3]]);
  }
  const clearAt = (x, y) => { const px = x * 16 + 8, py = y * 16 + 12; return !boxes.some(b => px > b.x - 10 && px < b.x + b.w + 10 && py > b.y - 6 && py < b.y + b.h + 12); };
  const picClear = (x, y) => { const px = x * 16 + 8, py = y * 16 + 12, R = [px - 14, py - 28, 28, 34]; return !pics.some(B => R[0] < B[0] + B[2] && R[0] + R[2] > B[0] && R[1] < B[1] + B[3] && R[1] + R[3] > B[1]); };
  // the way in: the lowest open spot of the largest open area (nearest the middle); the way on: the open spot farthest from it
  const big = O.reach || []; let ent = null, bd = 1e9;
  for (const strict of [true, false]) for (let y = H - 2; y > 1 && !ent; y--) for (let x = 1; x < W - 1; x++) if (big[y * W + x] && !S(x, y) && !S(x, y - 1) && (!strict || clearAt(x, y))) { const d = Math.abs(x - W / 2); if (d < bd) { bd = d; ent = [x, y]; } }
  if (!ent) ent = [O.entry[0] / 16 | 0, O.entry[1] / 16 | 0];
  floodReach(M, ent[0], ent[1]);
  let far = ent, fd = -1;
  // (the strictest test first; a floor with no such spot falls back a step at a time, never to the way in itself)
  for (const ok of [(x, y) => clearAt(x, y) && picClear(x, y), clearAt, () => true]) {
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (M.reach[y * W + x] && !S(x, y + 1) && !S(x - 1, y) && !S(x + 1, y) && ok(x, y)) { const d = Math.hypot(x - ent[0], (y - ent[1]) * 1.2); if (d > fd) { fd = d; far = [x, y]; } }
    if (fd > 6) break;
  }
  const entry = [ent[0] * 16 + 8, ent[1] * 16 + 12];
  Object.assign(M, { name: name || 'Cave', entry, spawn: entry, deep: [far[0] * 16 + 8, far[1] * 16 + 12], open: (x, y) => !S(x, y), origCave: src });
  return M;
}
{
  const rm = rcMap;
  rcMap = (C, f) => { ocaveHint = { C, f }; try { return rm(C, f); } finally { ocaveHint = null; } };
  const brc = buildRockCave;
  buildRockCave = (seed, opt = {}) => {
    const src = ocaveHint && ocaveMapFor(ocaveHint.C, ocaveHint.f);
    if (src) { try { return ocaveBuild(src, opt.name); } catch (e) { console.warn('origcaves', e); } }
    return brc(seed, opt);
  };
}
// C4 (2026-11-27): the original maps (assets/cave_maps.js, 1.2 MB) are no longer read at start-up. They are fetched in idle
// time a moment after the title is up (js/boot.js zchLateScript), so they are almost always in before a cave is reached.
// Entering a cave before they have arrived waits for them (a short "Lighting the lanterns" note), then goes in as before;
// if they cannot be fetched at all, the cave is entered anyway with the generated floors (as when the maps were missing).
const OCAVE_LATE = { url: 'assets/cave_maps.js', key: 'oc004', wait: null, note: 600 };
const ocaveReady = () => !!D.world.maps[OCAVE_LATE.key] || typeof window.zchLateScript !== 'function';
function ocaveFetch() {
  if (ocaveReady()) return Promise.resolve(true);
  return window.zchLateScript(OCAVE_LATE.url).catch(e => { console.warn('origcaves: cave maps', e); return false; });
}
{
  // the idle-time fetch: once the loading screen (#load) is gone, at the browser's next quiet moment
  const look = setInterval(() => {
    if (document.getElementById('load')) return;
    clearInterval(look);
    const go = () => { ocaveFetch(); };
    if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 4000 }); else setTimeout(go, 1500);
  }, 1000);
  const re = rcEnter;
  rcEnter = (game, C, f, at) => {
    if (ocaveReady()) return re(game, C, f, at);
    if (OCAVE_LATE.wait) return OCAVE_LATE.wait;
    const w0 = game.world, note = setTimeout(() => { if (game.world === w0 && game.toast) game.toast('Lighting the lanterns…', '#c9c1a8'); }, OCAVE_LATE.note);
    return (OCAVE_LATE.wait = ocaveFetch().then(() => {
      clearTimeout(note); OCAVE_LATE.wait = null;
      if (game.world === w0) re(game, C, f, at);
    }));
  };
}

;
// ==== js/cavetraps.js ====
'use strict';
// CAVE TRAPS: Zenonia 2's unused trap sprites (tools/build_traps.py, GAME_DATA.traps) placed on the deeper floors of the rock
// caves (rockcaves.js; never on the first floor, never near the way in, the stairs, the gathering spots or the keeper).
// They are gentle, in keeping with a calm game: each one shows what it is about to do, a sting takes a few percent of your
// HP, a trap can never knock you out, and after a sting you have half a second to step away.
//   FIRE PIPE  (char/012) a brick block that pushes out a pipe now and then and blasts flame four ways; a soft orange glow on
//              the floor warns first. Stand off its four arms.
//   GROUND FIRE (char/015) a small fire that burns on: it stings if you stand in it, and it lights the dark round it.
//   RED EYE    (char/013) watches; stay in its gaze too long and it zaps you and slows you for a moment.
//   SNARE      (char/076) dark tendrils round a floating orb: walk over it and they grab, holding you briefly.
// Floor 2 gets CTRAP.per[1] traps, floor 3 CTRAP.per[2], placed from the cave's seed so they are in the same spots every visit.
const CTRAP = {
  per: [0, 3, 4], gap: 5 * 16, clear: { entry: 8 * 16, stairs: 4 * 16, node: 3 * 16, deep: 5 * 16 },
  sting: 0.04, safe: 500,
  pipe: { quiet: 2600, warn: 700, arm: 44, w: 9, hot: [0.3, 0.85] },
  flame: { r: 11, every: 900, light: 46 },
  eye: { range: 72, stare: 1300, cd: 3200, slow: 1200 },
  snare: { r: 18, cd: 4500, hold: 1100 },
};
const CTRAP_KINDS = ['pipe', 'flame', 'eye'];   // (the SNARE was taken out of the caves on 2026-11-20 at the user's word: "remove from cave")
const ctrapBank = k => window.GAME_DATA && GAME_DATA.traps && GAME_DATA.traps[k];
const ctrapSeqLen = seq => (seq || []).reduce((s, e) => s + e[1], 0);
function ctrapPlace(w, door) {
  const f = door.rcFloor || 0, n = CTRAP.per[f] || 0, M = MAPS[door.key]; w.rcTraps = [];
  if (!n || !M || !M.reach || !GAME_DATA.traps) return;
  const r = seededRng(((door.rcCave && door.rcCave.ri) || 7) * 31 + f * 977 + 13), C = CTRAP.clear;
  const avoid = [[M.entry, C.entry], [M.rcStairs && [M.rcStairs.x, M.rcStairs.y], C.stairs], [M.deep && [M.deep[0] + 30, M.deep[1]], C.deep], ...(M.rcNodes || []).map(N => [[N.x, N.y], C.node])];
  // each kind has its own kind of spot (2026-11-07, the first random spots looked wrong):
  //   pipe  across a tunnel (walls close above and below, or left and right), so you time your way past it
  //   eye   set into a wall face: a floor cell with rock right above it and floor to both sides
  //   flame, snare  out in the open, with floor all round (a tile each way), not against a wall
  // and never on or beside a rock, stalagmite or crystal (w.objects)
  const open = (x, y) => x >= 0 && y >= 0 && x < M.w && y < M.h && !!M.reach[y * M.w + x];
  const objs = (w.objects || []).map(o => [o.x, o.bottom != null ? o.bottom : o.y]);
  // the cave's own decorations (rockcaves.js M.objB: rocks, stalagmites, logs, crystals), as the boxes they are drawn in
  const boxes = [...(M.objB || []), ...(M.objA || [])].map(([b, fi, x0, y0]) => { const rec = objRec(String(b).padStart(3, '0'), fi); return rec ? [x0 + rec[4], y0 + rec[5], rec[2], rec[3]] : null; }).filter(Boolean);
  // (2026-12-20, the cave checker: a trap now and then fell in a pocket the hero cannot walk to; only spots reached from the way in,
  // walking as the hero does, with pushable and breakable things lifted as cavetreasure.js does)
  let seen = null;
  if (typeof cpathWalk === 'function' && M.entry) { const keep = w.objects; w.objects = (keep || []).filter(o => !o.push && !o.breakable); w._grid = null; try { seen = cpathWalk(w, M.entry[0], M.entry[1] - 2); } finally { w.objects = keep; w._grid = null; } }
  const ok = (x, y) => !avoid.some(([P, d]) => P && Math.hypot(x - P[0], y - P[1]) < d) && !objs.some(([ox, oy]) => Math.hypot(x - ox, y - oy) < 22) && (!seen || cpathCan(seen, x, y, 16));
  // each kind's real outline round its foot point: every frame it can show (idle, and the burst / grab), so no rock, crystal or
  // stalagmite (drawn above the traps) ever covers any part of one; 'clearOf' is that outline against the decoration boxes
  const outline = {};
  for (const k of CTRAP_KINDS) {
    const B = ctrapBank(k); let x0 = 0, y0 = 0, x1 = 0, y1 = 0;
    if (B) for (const an of ['idle', 'attack']) for (const e of (B.anims[an] || [])[2] || []) { const rec = B.frames[e[0]]; if (!rec) continue;
      const lx = e[2] + rec[4], ly = e[3] + rec[5]; x0 = Math.min(x0, lx); y0 = Math.min(y0, ly); x1 = Math.max(x1, lx + rec[2]); y1 = Math.max(y1, ly + rec[3]); }
    outline[k] = [x0 - 4, y0 - 4, x1 + 4, y1 + 4];
  }
  for (const [ox, oy] of objs) boxes.push([ox - 16, oy - 32, 32, 34]);   // (the world's own objects too, roughly as big as a boulder)
  const clearOf = (k, x, y) => { const [a0, b0, a1, b1] = outline[k]; return !boxes.some(([bx, by, bw, bh]) => x + a1 > bx && x + a0 < bx + bw && y + b1 > by && y + b0 < by + bh); };
  const spots = { pipe: [], eye: [], flame: [], snare: [] };
  for (let ty = 1; ty < M.h - 1; ty++) for (let tx = 1; tx < M.w - 1; tx++) {
    if (!open(tx, ty)) continue; const x = tx * 16 + 8, y = ty * 16 + 12; if (!ok(x, y)) continue;
    const across = (open(tx - 1, ty) && open(tx + 1, ty) && !open(tx, ty - 2) && !open(tx, ty + 2) && (!open(tx, ty - 1) || !open(tx, ty + 1)))
      || (open(tx, ty - 1) && open(tx, ty + 1) && !open(tx - 2, ty) && !open(tx + 2, ty) && (!open(tx - 1, ty) || !open(tx + 1, ty)));
    if (across && clearOf('pipe', x, y)) spots.pipe.push({ x, y });
    if (!open(tx, ty - 1) && open(tx - 1, ty) && open(tx + 1, ty) && open(tx, ty + 1) && clearOf('eye', x, ty * 16 + 6)) spots.eye.push({ x, y: ty * 16 + 6 });
    let room = true; for (let dy = -1; dy <= 1 && room; dy++) for (let dx = -1; dx <= 1; dx++) if (!open(tx + dx, ty + dy)) { room = false; break; }
    if (room && clearOf('flame', x, y)) spots.flame.push({ x, y });
  }
  for (let k = 0; k < n * 10 && w.rcTraps.length < n; k++) {
    let kind = CTRAP_KINDS[(w.rcTraps.length + f + Math.floor(k / 6)) % CTRAP_KINDS.length], list = spots[kind].filter(c => !w.rcTraps.some(t => Math.hypot(t.x - c.x, t.y - c.y) < CTRAP.gap));
    if (!list.length || w.rcTraps.filter(t => t.kind === kind).length >= (n > 3 ? 2 : 1)) continue;   // (one of a kind, two on the deepest floor; a floor with no room for more simply has fewer)
    const c = list[Math.floor(r() * list.length)];
    w.rcTraps.push({ kind, x: c.x, y: c.y, t: r() * 2000, cd: 0, gaze: 0, anim: 'idle', at: 0 });
  }
  // the ground fires glow in the dark (a copy of the map's light list, so lights never pile up over visits)
  if (w.rockCave) w.rockCave.lights = [...(w.rockCave.lights || []).filter(l => !l.trap), ...w.rcTraps.filter(t => t.kind === 'flame').map(t => ({ x: t.x, y: t.y - 10, r: CTRAP.flame.light, a: 0.7, trap: true })),
    ...w.rcTraps.filter(t => t.kind === 'pipe').map(t => (t.light = { x: t.x, y: t.y - 8, r: 1, a: 0.01, trap: true }))];   // (a pipe lights up while it blasts: ctrapTick)
}
// a sting: a few percent of max HP, never below 1 HP, then a moment's grace
function ctrapSting(w, p, t, k = 1, col = '#ffb08a') {
  if (!p || p.dead || (p.invuln || 0) > 0 || (p.trapSafe || 0) > performance.now()) return false;
  if (p.chance && p.chance.left > 0) { p.trapSafe = performance.now() + CTRAP.safe; oneStop(w, p, t); return false; }   // (onechance.js)
  const dmg = Math.max(1, Math.round((p.maxHp || 100) * CTRAP.sting * k));
  p.hp = Math.max(1, p.hp - dmg); p.trapSafe = performance.now() + CTRAP.safe; p.hitFlash = 1;
  floatText(w, p.x, p.y - 34, `-${dmg}`, col, 9); w.shake = Math.max(w.shake || 0, 2);
  return true;
}
function ctrapTick(game, w, dt) {
  const p = w.player; if (!w.rcTraps || !w.rcTraps.length || !p || p.dead || game.menu) return;
  for (const t of w.rcTraps) {
    const B = ctrapBank(t.kind); if (!B) continue;
    t.t += dt; t.cd = Math.max(0, t.cd - dt); const dx = p.x - t.x, dy = p.y - t.y, d = Math.hypot(dx, dy);
    if (t.kind === 'pipe') {
      const P = CTRAP.pipe, L = ctrapSeqLen(B.anims.attack[2]), cyc = P.quiet + L, ph = t.t % cyc;
      if (ph < P.quiet) {
        t.anim = 'idle'; if (t.light) { t.light.r = 1; t.light.a = 0.01; }
        if (ph > P.quiet - P.warn && !t.warned) { t.warned = true; w.rings.push({ x: t.x, y: t.y, r: P.arm * 0.8, t: 0, col: 'rgba(255,150,60,0.5)' }); }
      } else {
        if (t.anim !== 'attack') { t.anim = 'attack'; t.at = performance.now(); t.warned = false; t.stung = false; }
        const k = (ph - P.quiet) / L, hot = k > P.hot[0] && k < P.hot[1];
        if (t.light) { t.light.r = hot ? P.arm + 14 : 1; t.light.a = hot ? 0.85 : 0.01; }
        if (hot && !t.stung && ((Math.abs(dx) < P.w && Math.abs(dy) < P.arm) || (Math.abs(dy) < P.w && Math.abs(dx) < P.arm))) t.stung = ctrapSting(w, p, t, 1, '#ffb08a');   // (once per burst)
      }
    } else if (t.kind === 'flame') {
      t.anim = 'idle';
      if (d < CTRAP.flame.r && t.cd <= 0 && ctrapSting(w, p, t, 0.8, '#ffb08a')) t.cd = CTRAP.flame.every;
    } else if (t.kind === 'eye') {
      const E = CTRAP.eye;
      if (d < E.range && t.cd <= 0) {
        t.gaze += dt; t.anim = 'attack';
        if (t.gaze >= E.stare) {
          t.gaze = 0; t.cd = E.cd;
          w.bolts.push({ x1: t.x, y1: t.y - 14, x2: p.x, y2: p.y - 12, t: 0, dur: 220, seed: Math.random() * 1000, w: 1.6, col: '#ff6a6a' });
          // (its slow always lands, even when the sting can't: GOD mode, a dash, a moment after a hit; 2026-11-20 the user: "that doesnt do anything")
          ctrapSting(w, p, t, 1, '#ff8a8a'); if (typeof dbAddSlow === 'function') dbAddSlow(p, E.slow); else p.status.slow = Math.max(p.status.slow || 0, E.slow); floatText(w, p.x, p.y - 46, 'SLOWED', '#ff9a9a', 8);
        }
      } else { t.gaze = Math.max(0, t.gaze - dt * 2); t.anim = 'idle'; }
    } else if (t.kind === 'snare') {
      const S = CTRAP.snare;
      if (d < S.r && t.cd <= 0) {
        t.cd = S.cd; t.anim = 'attack'; t.at = performance.now();
        // the tendrils grab and HOLD you in place for a moment (they only slowed you, and only when the sting landed: it read as nothing)
        ctrapSting(w, p, t, 0.6, '#c8a8ff'); p.snareUntil = performance.now() + S.hold; floatText(w, p.x, p.y - 46, 'SNARED', '#c8a8ff', 8);
        w.rings.push({ x: t.x, y: t.y, r: S.r + 6, t: 0, col: '#b088ff' });
      } else if (t.cd < S.cd - 600) t.anim = 'idle';
    }
  }
}
function drawCaveTraps(w, now) {
  if (!w.rcTraps) return;
  for (const t of w.rcTraps) {
    const B = ctrapBank(t.kind); if (!B) continue;
    const seq = (B.anims[t.anim] || B.anims.idle)[2] || B.anims.idle[0], loop = t.anim !== 'attack' || t.kind === 'eye';
    const e = seqFrame(seq, loop ? now + t.x * 7 : now - t.at, loop);
    ctx.save(); ctx.imageSmoothingEnabled = false; drawBankFrame(B, e, t.x, t.y); ctx.restore();
    if (t.kind === 'pipe' && t.anim === 'attack') ctrapPipeFire(t, now);
  }
}
// the fire pipe's blast, drawn along its four arms while it is hot (the sprite only pushed out grey pipe stubs, so a burst read as
// nothing at all: 2026-11-20, the user: "doesnt do anything or any damage"). It swells in, flickers, and dies back.
function ctrapPipeFire(t, now) {
  const P = CTRAP.pipe, B = ctrapBank('pipe'), L = ctrapSeqLen(B.anims.attack[2]), k = ((t.t % (P.quiet + L)) - P.quiet) / L;
  if (k <= P.hot[0] - 0.06 || k >= P.hot[1] + 0.04) return;
  const grow = Math.min(1, (k - (P.hot[0] - 0.06)) / 0.08) * Math.min(1, (P.hot[1] + 0.04 - k) / 0.08), len = P.arm * grow, cy = t.y - 8;
  // the game's own fire (the ground-fire trap's sprite, char/015) bursts out along each pipe, three flames to an arm, small at the
  // pipe's mouth and full at its end (2026-11-20, the user: "exactly like the zenonia games ... it leaves a weird squiggly": the
  // glowing dot chains are gone)
  const FB = ctrapBank('flame'); if (!FB) return; const seq = FB.anims.idle[2] || FB.anims.idle[0];
  for (const [dx, dy, dir] of [[1, 0, 0], [-1, 0, 1], [0, 1, 2], [0, -1, 3]]) for (let k = 1; k <= 3; k++) {
    const d = (P.arm * k / 3) * grow, x = t.x + dx * d, y = t.y + dy * d - (dy ? 4 : 0), sc = (0.32 + 0.12 * k) * grow, e = seqFrame(seq, now + k * 90 + dir * 140, true);
    if (sc < 0.05) continue; ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.imageSmoothingEnabled = false; drawBankFrame(FB, e, 0, 0); ctx.restore();
  }
}
{
  const eh = enterHouse;   // (wraps rockcaves.js' own wrapper, so the cave is set up first)
  enterHouse = (game, door) => {
    const r = eh(game, door), w = game.world;
    try { if (door && door.role === 'rockcave' && w && w.rockCave && !(game.net && game.net.role)) ctrapPlace(w, door); } catch (e) { console.warn('cavetraps', e); }
    return r;
  };
  const rt = rcTick;
  rcTick = (game, w, dt = 16) => { const r = rt(game, w, dt); try { ctrapTick(game, w, dt); } catch (e) {} return r; };
  const dd = drawDust;
  drawDust = (world, now) => { const r = dd(world, now); if (world && world.rockCave && world.rcTraps) drawCaveTraps(world, now); return r; };
}
// HOT FLOOR (2026-11-07): in the lava caves (origcaves.js, tileset 108) the red-hot mesh and lava-edge tiles burn while you stand
// on them: a small sting every CTRAP.hot.every ms (same rules as the traps: never below 1 HP), a soft "HOT!" the first time on
// each floor, and a few embers at your feet. Only the tile under your feet counts.
CTRAP.hot = { every: 800, k: 0.75, tiles: new Set([0, 1, 2, 3, 10, 11, 12, 13, 14, 15, 20, 21, 22, 23, 25, 60, 91, 101, 120, 122, 131, 134, 159]) };
function ctrapHotFloor(game, w, dt) {
  const p = w.player, M = w.rockCave && w.door && MAPS[w.door.key];
  const HOT = M && CTRAP.hotByTs[M.tileset]; if (!HOT || !p || p.dead || game.menu || p.z > 0.5) return;
  const tx = Math.floor(p.x / 16), ty = Math.floor(p.y / 16); if (tx < 0 || ty < 0 || tx >= M.w || ty >= M.h) return;
  const t = (M.ground[ty * M.w + tx] & 0xff) - 1; w.hotT = Math.max(0, (w.hotT || 0) - dt);
  if (!HOT.has(t) || w.hotT > 0) return;
  if (ctrapSting(w, p, null, CTRAP.hot.k, '#ff9a5a')) {
    w.hotT = CTRAP.hot.every;
    if (!w.hotTold) { w.hotTold = true; floatText(w, p.x, p.y - 46, 'HOT!', '#ffb070', 9); }
    for (let i = 0; i < 5; i++) w.particles.push({ x: p.x + rand(-6, 6), y: p.y - 2, vx: rand(-20, 20), vy: rand(-60, -25), t: 0, life: rand(300, 500), col: i % 2 ? '#ffb040' : '#ff6a2a', size: 1.6, drag: 0.92 });
  }
}
{
  const rt = rcTick;
  rcTick = (game, w, dt = 16) => { const r = rt(game, w, dt); try { ctrapHotFloor(game, w, dt); } catch (e) {} return r; };
}
// SLIPPERY ICE (2026-11-07): in the frost caves (the ice-castle maps, tileset 6) the shiny ice floor is slick. Walk on it and when
// you stop you keep gliding the way you were going, slowing to a halt in about half a second (never through rock, never while
// dashing, fighting or in a menu). A playful touch rather than a danger: it never hurts.
CTRAP.ice = { tiles: new Set([66, 69, 75, 76, 99, 100, 101, 105]), keep: 0.93, min: 6, catchK: 0.35 };
function ctrapIce(game, w, dt) {
  const p = w.player, M = w.rockCave && w.door && MAPS[w.door.key];
  const SLICK = M && CTRAP.iceByTs[M.tileset]; if (!SLICK || !p || p.dead || game.menu) { if (p) p.iceV = null; return; }
  const I = CTRAP.ice, tile = (x, y) => { const tx = Math.floor(x / 16), ty = Math.floor(y / 16); return tx < 0 || ty < 0 || tx >= M.w || ty >= M.h ? -1 : ty * M.w + tx; };
  const i = tile(p.x, p.y), onIce = i >= 0 && SLICK.has((M.ground[i] & 0xff) - 1), last = p.iceLast || { x: p.x, y: p.y };
  const mx = p.x - last.x, my = p.y - last.y, moved = Math.hypot(mx, my) > 0.3, s = Math.max(1, dt) / 1000;
  if (!onIce || p.state === 'dashing' || p.attacking) { p.iceV = null; }
  else if (moved) { const v = p.iceV || { x: 0, y: 0 }; p.iceV = { x: v.x + (mx / s - v.x) * I.catchK, y: v.y + (my / s - v.y) * I.catchK }; }
  else if (p.iceV && Math.hypot(p.iceV.x, p.iceV.y) > I.min) {
    const nx = p.x + p.iceV.x * s, ny = p.y + p.iceV.y * s, j = tile(nx, ny);
    if (j < 0 || M.solid[j] || !M.reach[j]) p.iceV = null;
    else { p.x = nx; p.y = ny; const k = Math.pow(I.keep, dt / 16); p.iceV.x *= k; p.iceV.y *= k; }
  } else p.iceV = null;
  p.iceLast = { x: p.x, y: p.y };
}
{
  const rt = rcTick;
  rcTick = (game, w, dt = 16) => { const r = rt(game, w, dt); try { ctrapIce(game, w, dt); } catch (e) {} return r; };
}
// the hot and slick tiles for each cave tileset: Zenonia 1's lava dungeon (108) and ice castle (6), and Zenonia 2's lava fields (208:
// the molten pools and edges, not the red-cracked rock) and crystal ice caverns (206: the glossy ice sheets, not the frosty floor)
CTRAP.hotByTs = { 108: CTRAP.hot.tiles, 208: new Set([7, 8, 9, 104, 114, 115, 143, 153, 154]) };
CTRAP.iceByTs = { 6: CTRAP.ice.tiles, 206: new Set([1, 2, 6, 7, 8, 9, 17, 18, 25, 82, 83, 167, 168, 169, 170, 171, 172, 173, 174]) };
// a snared hero barely moves until the tendrils let go (cavetraps: p.snareUntil)
{
  const so = speedOf;
  speedOf = a => { const s = so(a); return a && a.snareUntil > performance.now() ? s * 0.06 : s; };
}

;
// ==== js/cavemap.js ====
'use strict';
// CAVE MAP (2026-11-07): the cave floors are the original games' own big maps, and dark, so a small map in the top-right corner
// fills in as you explore: everything within CMAP.see tiles of you is marked seen (kept on the floor's map for the session, so
// coming back up a floor shows what you found). Rock is drawn dark, floor in the cave's own glow colour, and once seen: the way
// out (green), the stairs down or the keeper's chest (gold), the ore and crystal to gather (soft yellow / lilac). You are the
// blinking dot. Drawn over the darkness, on a dark backing, never larger than CMAP.max px.
const CMAP = { see: 6, max: [92, 68], x: 8, y: 74, a: 0.9 };
function cmapReveal(w) {
  const M = MAPS[w.door.key], p = w.player; if (!M || !p) return null;
  const S = M.cmSeen || (M.cmSeen = new Uint8Array(M.w * M.h)), tx = Math.floor(p.x / 16), ty = Math.floor(p.y / 16), R = CMAP.see;
  let changed = false;
  for (let y = Math.max(0, ty - R); y <= Math.min(M.h - 1, ty + R); y++) for (let x = Math.max(0, tx - R); x <= Math.min(M.w - 1, tx + R); x++) {
    if ((x - tx) ** 2 + (y - ty) ** 2 > R * R) continue; const i = y * M.w + x; if (!S[i]) { S[i] = 1; changed = true; }
  }
  if (changed) M.cmDirty = true;
  return M;
}
function cmapPicture(M, col) {
  if (M.cmPic && !M.cmDirty) return M.cmPic;
  const c = M.cmPic || document.createElement('canvas'); c.width = M.w; c.height = M.h;
  const g = c.getContext('2d'), im = g.createImageData(M.w, M.h), [fr, fg, fb] = col;
  for (let i = 0; i < M.w * M.h; i++) {
    if (!M.cmSeen[i]) continue; const o = i * 4;
    if (M.solid[i]) { im.data[o] = 34; im.data[o + 1] = 30; im.data[o + 2] = 44; im.data[o + 3] = 230; }
    else { im.data[o] = fr; im.data[o + 1] = fg; im.data[o + 2] = fb; im.data[o + 3] = 235; }
  }
  g.putImageData(im, 0, 0); M.cmPic = c; M.cmDirty = false; return c;
}
const cmapHex = h => { const n = parseInt(String(h || '#8fd8ff').slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.round(v * 0.55 + 40)); };
function drawCaveMap(w, now) {
  if (!w.rockCave || !w.door || !w.player) return;
  const M = cmapReveal(w); if (!M) return;
  const k = Math.min(CMAP.max[0] / M.w, CMAP.max[1] / M.h), mw = Math.round(M.w * k), mh = Math.round(M.h * k), x0 = VW - CMAP.x - mw, y0 = CMAP.y;
  const look = typeof rcLook === 'function' ? rcLook(w.rockCave.cave) : null, pic = cmapPicture(M, cmapHex(look && look.glow));
  resetView(); ctx.save();
  ctx.fillStyle = 'rgba(8,8,16,0.82)'; ctx.fillRect(x0 - 3, y0 - 3, mw + 6, mh + 6);
  ctx.strokeStyle = 'rgba(201,162,74,0.55)'; ctx.lineWidth = 1; ctx.strokeRect(x0 - 3.5, y0 - 3.5, mw + 7, mh + 7);
  ctx.imageSmoothingEnabled = false; ctx.globalAlpha = CMAP.a; ctx.drawImage(pic, x0, y0, mw, mh); ctx.globalAlpha = 1;
  const seen = (px, py) => { const i = Math.floor(py / 16) * M.w + Math.floor(px / 16); return !!M.cmSeen[i]; };
  const dot = (px, py, col, r = 1.6) => { if (!seen(px, py)) return; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x0 + px / 16 * k, y0 + py / 16 * k, r, 0, Math.PI * 2); ctx.fill(); };
  if (M.entry) dot(M.entry[0], M.entry[1], '#8fffa0', 2);
  if (M.rcStairs) dot(M.rcStairs.x, M.rcStairs.y, '#ffd23f', 2);
  if (M.rcChest) dot(M.rcChest.x, M.rcChest.y, '#ffd23f', 2);
  for (const N of M.rcNodes || []) dot(N.x, N.y, N.kind === 'ore' ? '#ffe08a' : '#d8b8ff', 1.4);
  const p = w.player; ctx.fillStyle = Math.floor(now / 350) % 2 ? '#ffffff' : '#ffd860';
  ctx.fillRect(Math.round(x0 + p.x / 16 * k) - 1.5, Math.round(y0 + p.y / 16 * k) - 1.5, 3, 3);
  ctx.restore();
}
{
  const df = drawRcFront;
  drawRcFront = (w, now) => { const r = df(w, now); try { drawCaveMap(w, now); } catch (e) {} return r; };
}

;
// ==== js/cavehazards.js ====
'use strict';
// CAVE HAZARDS (2026-11-13, the user: "tiles do no damage when stepping on poison, spike traps don't work, walk past blocks
// not push it"). The original cave floors (origcaves.js, Zenonia 1's own maps, tileset 2) came with a purple poison pool, rows of
// spike holes and stone blocks, but they were only pictures. Now they work, gently, in keeping with a calm game:
//   POISON POOL  the purple pools can be waded (they used to be walls round little islands): you move slower and a small sting
//                lands every CHAZ.poison.every ms while you stand in them. The plank bridges cross them safely.
//   SPIKES       each row of holes pushes up short metal spikes on a slow beat: the tips peek out first (the warning), then the
//                spikes stand for a moment. Standing on them when they are up stings once; then you have time to step off.
//   BLOCKS       the grey stone blocks and ice blocks that had no footprint now slide when you walk into them (props.js tryPush),
//                and the spare crates break like the others.
// Every sting uses the cave traps' rule (cavetraps.js ctrapSting): a few percent of your HP, never below 1 HP.
const CHAZ = {
  poison: { ts: 2, tiles: new Set([297, 298, 299, 300, 301, 302, 307, 309, 310, 311, 312, 317, 318, 319, 320, 321, 322]), every: 900, k: 0.6, slow: 250 },
  spike: { ts: 2, tile: 130, cycle: 3200, warn: 600, up: 800, k: 1.1, holes: [[3.5, 4], [11.5, 4], [3.5, 12], [11.5, 12]] },
};
Object.assign(PROP_SPEC, {
  '251:0': { wf: 0.95, h: 12, push: true },   // the second grey stone block
  '266:0': { wf: 0.95, h: 12, push: true },   // ice block
  '45:0': { wf: 0.95, h: 12, push: true },    // pale ice block
  '322:0': { wf: 0.92, h: 10, breakable: true },   // a crate like bank 17's
});
// the pool becomes floor (wading), so the islands inside it can be reached; the rock in the pool (308) stays solid
{
  const ob = ocaveBuild;
  ocaveBuild = (src, name) => {
    const M = ob(src, name), P = CHAZ.poison;
    if (M && M.tileset === P.ts) {
      // (2026-12-20: not on the map's edge, which origcaves.js ocaveEdges closes, or the pool there led off into the void)
      let n = 0; for (let i = 0; i < M.w * M.h; i++) { const x = i % M.w, y = (i - x) / M.w; if (x === 0 || y === 0 || x === M.w - 1 || y === M.h - 1) continue; if (M.solid[i] && P.tiles.has(M.ground[i])) { M.solid[i] = 0; n++; } }
      if (n) { M.reach = new Uint8Array(M.w * M.h); floodReach(M, M.entry[0] / 16 | 0, M.entry[1] / 16 | 0); M.chazPoison = true; }
    }
    return M;
  };
}
function chazMap(w) { const M = w && w.rockCave && w.door && MAPS[w.door.key]; return M && M.origCave ? M : null; }
// the spike rows: every hole tile of the floor, each row on its own beat (so a long row of rows ripples, and you can time your way)
function chazSpikes(w, M) {
  if (w.chazSpikes) return w.chazSpikes;
  const S = CHAZ.spike, L = w.chazSpikes = [];
  if (M.tileset === S.ts) for (let i = 0; i < M.w * M.h; i++) if (M.ground[i] === S.tile) { const x = i % M.w, y = (i - x) / M.w; L.push({ x, y, ph: (y * 700 + (x >> 2) * 350) % S.cycle }); }
  return L;
}
// 0 down, 0..1 rising tips (warning), 1 up
function chazSpikeUp(s, now) {
  const S = CHAZ.spike, t = (now + s.ph) % S.cycle, upAt = S.cycle - S.up, warnAt = upAt - S.warn;
  return t >= upAt ? 1 : t >= warnAt ? 0.3 * (t - warnAt) / S.warn : 0;
}
function chazTick(game, w, dt) {
  const M = chazMap(w), p = w.player; if (!M || !p || p.dead || game.menu) return;
  const tx = Math.floor(p.x / 16), ty = Math.floor(p.y / 16); if (tx < 0 || ty < 0 || tx >= M.w || ty >= M.h) return;
  const g = M.ground[ty * M.w + tx], now = performance.now(), air = p.z > 0.5 || p.state === 'air';
  // poison: wading is slow and stings now and then
  const P = CHAZ.poison;
  w.chazPT = Math.max(0, (w.chazPT || 0) - dt);
  if (M.tileset === P.ts && P.tiles.has(g) && !air && !onPlank(M, p)) {
    p.status.slow = Math.max(p.status.slow || 0, P.slow);
    if (w.chazPT <= 0 && ctrapSting(w, p, null, P.k, '#b07aff')) {
      w.chazPT = P.every;
      if (!w.chazPoisonTold) { w.chazPoisonTold = true; floatText(w, p.x, p.y - 46, 'Poison!', '#c8a0ff', 9); }
      for (let i = 0; i < 4; i++) w.particles.push({ x: p.x + rand(-6, 6), y: p.y - 1, vx: rand(-12, 12), vy: rand(-40, -18), t: 0, life: rand(350, 550), col: i % 2 ? '#b07aff' : '#7ad86a', size: 1.8, drag: 0.92 });
    }
  }
  // spikes: a sting when they stand under you
  if (g === CHAZ.spike.tile && !air) {
    const s = chazSpikes(w, M).find(q => q.x === tx && q.y === ty);
    if (s && chazSpikeUp(s, now) >= 1 && ctrapSting(w, p, null, CHAZ.spike.k, '#e8e8f0')) {
      if (!w.chazSpikeTold) { w.chazSpikeTold = true; floatText(w, p.x, p.y - 46, 'Spikes! Watch the tips', '#e8e8f0', 8); }
    }
  }
}
// the plank bridges (objA bank 12, drawn 14 px either side of their centre) are safe footing over the pool
function onPlank(M, p) {
  if (!M.chazPlanks) M.chazPlanks = (M.objA || []).filter(o => +o[0] === 12).map(o => { const r = objRec('012', o[1]); return r ? [o[2] + r[4] - 2, o[3] + r[5] - 4, r[2] + 4, r[3] + 8] : null; }).filter(Boolean);
  return M.chazPlanks.some(([x, y, bw, bh]) => p.x >= x && p.x <= x + bw && p.y >= y && p.y <= y + bh);
}
// four short spikes in each hole: grey metal with a dark edge and a light side, like the floor's own iron
function drawCaveSpikes(w) {
  const M = chazMap(w), now = performance.now(); if (!M) return;
  const L = chazSpikes(w, M); if (!L.length) return;
  for (const s of L) {
    const k = chazSpikeUp(s, now); if (k <= 0) continue;
    const ox = s.x * 16, oy = s.y * 16;
    for (const [hx, hy] of CHAZ.spike.holes) {
      const x = Math.round(ox + hx), y = Math.round(oy + hy) + 1, h = Math.max(1, Math.round(6 * k));
      ctx.fillStyle = '#3a3a46'; ctx.beginPath(); ctx.moveTo(x - 2.5, y); ctx.lineTo(x, y - h - 1); ctx.lineTo(x + 2.5, y); ctx.fill();
      ctx.fillStyle = '#c9c9d4'; ctx.beginPath(); ctx.moveTo(x - 1.6, y - 0.5); ctx.lineTo(x, y - h); ctx.lineTo(x + 1.6, y - 0.5); ctx.fill();
      ctx.fillStyle = '#f4f4fa'; ctx.fillRect(x - 0.5, y - h + 0.5, 1, Math.max(1, h * 0.5));
    }
  }
}
{
  const rt = rcTick;
  rcTick = (game, w, dt = 16) => { const r = rt(game, w, dt); try { chazTick(game, w, dt); } catch (e) { if (!chazTick.warned) { chazTick.warned = true; console.warn('cavehazards', e); } } return r; };
  const dd = drawDust;
  drawDust = (world, now) => { const r = dd(world, now); try { if (world && world.rockCave) drawCaveSpikes(world); } catch (e) {} return r; };
}

;
// ==== js/desert.js ====
'use strict';
// THE SUNSCORCH DESERT: a fifth zone of the Wilds (zone 4), between the Frozen Abyss and the Sun Temple, made from the
// decoded desert maps' own sand (tiles_3). Its areas are generated like the others' (worldgen.js ZONE_THEMES[4]), on a random
// stream of their own, and the Sun Temple is its last stage. It is the road to the temple in Chapter IV: the Frozen Abyss's
// Guardian seals the way into it, and it has no Guardian or seal of its own (Frostmere lies just past the temple). Here the
// per-zone tables get their fifth entry.
const DESERT = { zone: 4 };
{
  const z = DESERT.zone, put = (A, v) => { if (Array.isArray(A) && A[z] === undefined) A[z] = v; };
  put(CHAPTER, 'IV');
  put(ZONE_TAG, 'Sun-baked sands, and the golden temple shimmering at their edge.');
  put(GUARDIAN_LV, 52);
  put(GUARDIAN_LV_OLD, 1e9);   // (never counted cleared by level: it has no Guardian)
  put(ZONE_FIELD, 'the Sands');
  put(ZONE_COLS, '#ffc860');
  put(GUARDIAN_KITS, 'molten');
  put(LANDMARKS, [   // set pieces from the game's own desert and temple objects (items: [bank, frame, x, foot y] in tiles)
    { name: 'The Buried Shrine', w: 16, h: 11, n: 2, items: [[247, 4, 3, 5], [247, 5, 8, 4], [247, 4, 13, 5], [256, 2, 5, 9], [256, 2, 11, 9], [247, 3, 8, 10], [247, 2, 2, 10], [247, 6, 14, 10]] },
    { name: "Caravan's End", w: 16, h: 10, n: 2, items: [[248, 0, 3, 5], [322, 0, 7, 6], [322, 0, 8.2, 6.6], [245, 0, 11, 6], [247, 3, 5, 9], [29, 0, 9, 9], [29, 1, 12, 9.5], [245, 1, 14, 4]] },
    { name: 'The Twin Buttes', w: 16, h: 10, n: 1, items: [[245, 2, 4, 6], [245, 3, 12, 6], [245, 1, 8, 4], [245, 0, 8, 9], [248, 0, 14.5, 9.5], [246, 0, 1.5, 9]] },
    { name: 'The Fallen Colonnade', w: 18, h: 10, n: 2, items: [[255, 2, 3, 4.5], [255, 1, 7, 4.5], [255, 2, 11, 4.5], [255, 1, 15, 4.5], [255, 1, 3, 9.5], [255, 2, 7, 9.5], [247, 3, 11, 9.5], [255, 2, 15, 9.5], [256, 3, 9, 7.2]] },
  ]);
  put(HOLE_WORDS, ['SCORCHED', 'SUNKEN', 'BURNING']);
  put(DEBRIS_KIND, ['#c8a060', '#8a6a30', 2, 2]);
  put(HOLE_DREAD, HOLE_DREAD[3]);
  put(HOLE_PLATE_ART, HOLE_PLATE_ART[3]);
  put(HOLE_SCAR_ART, HOLE_SCAR_ART[3]);
  put(ANIMALS.zones, ['llama']);
  put(BGM.zones, 'ember');                                       // (the warm track)
  put(NODES.art, { herb: [28, 2], ore: [30, 1] });              // (a desert shrub, a rock spire: the desert maps' own objects)
  put(RC.names, ['Sand Hollow', 'Dune Cave', 'Scorpion Den', 'Sun Grotto', 'Buried Vault']);
  put(SITES.pieces, [{ name: 'Oasis Camp', w: 10, h: 6, items: [[28, 1, 2, 3], [28, 1, 8, 3], [28, 2, 5, 5], [28, 0, 3, 5.5]] },
                     { name: 'Bone Pit', w: 10, h: 6, items: [[29, 0, 3, 4], [29, 1, 7, 4], [30, 1, 5, 2], [28, 0, 8, 5.5]] }]);
  put(GLOOM.col, 'rgba(120,90,40,A)'); put(GLOOM.str, 0.36);
  put(SETS.bonus, { name: 'Sands Set', atk: 0.06, text: '+6% ATK' });
}
// the desert's palms and cacti (028), bones (029) and rock spires (030) make way for a set piece, as trees and rocks do elsewhere
for (const b of ['028', '029', '030']) LM_CLEAR.add(b);
// no Guardian, no seal: the desert is open road
{
  const ij = initJourney;
  initJourney = (game, w) => { ij(game, w); if (w.guardians) w.guardians = w.guardians.filter(G => G.zi !== DESERT.zone); };
}

// SANDSTORMS: now and then (about 50 s in every 4 minutes, on the clock, so co-op friends share it) a soft sandstorm drifts
// through the desert: warm haze, long streaks of blowing sand and a few drifting puffs, fading in and out over 6 s. Only a
// look; it never hurts or slows anyone (a calm game before bed).
const SANDSTORM = { every: 240000, dur: 50000, fade: 6000, streaks: 46, puffs: 7 };
function sandstormK(now = Date.now()) {
  const t = now % SANDSTORM.every; if (t > SANDSTORM.dur) return 0;
  return Math.min(1, t / SANDSTORM.fade, (SANDSTORM.dur - t) / SANDSTORM.fade);
}
{
  const dw = drawWeather;
  drawWeather = (w, now) => {
    dw(w, now);
    const R = w && w.overworld && !w.interior && REGIONS[w.region]; if (!R || R.zone !== DESERT.zone) { if (w) w.stormSaid = false; return; }
    const k = sandstormK(); if (k <= 0) { w.stormSaid = false; return; }
    if (!w.stormSaid && k > 0.2 && window.GAME) { w.stormSaid = true; GAME.toast('A soft sandstorm drifts across the dunes', '#f0d090'); }
    ctx.save();
    ctx.fillStyle = `rgba(214,160,80,${0.26 * k})`; ctx.fillRect(0, 0, VW, VH);   // (the warm haze)
    for (let i = 0; i < SANDSTORM.streaks; i++) {   // long streaks of sand, blown along low and fast
      const r = (i * 9301 + 49297) % 233280 / 233280, r2 = (i * 4271 + 1031) % 1000 / 1000, q = (now / (1400 + r * 900) + r) % 1;
      const x = VW + 40 - q * (VW + 120), y = (r2 * VH + Math.sin(now / 600 + i) * 4) % VH, L = 16 + r * 26;
      ctx.globalAlpha = 0.7 * k * Math.sin(q * Math.PI); ctx.fillStyle = i % 3 ? '#fff0c8' : '#c89850'; ctx.fillRect(x, y, L, i % 4 ? 1 : 2);
    }
    for (let i = 0; i < SANDSTORM.puffs; i++) {   // and a few soft puffs rolling by
      const r = (i * 7907 + 1013) % 1000 / 1000, q = (now / (6000 + r * 3000) + r) % 1, x = VW + 60 - q * (VW + 160), y = VH * (0.15 + 0.7 * ((i * 0.37) % 1)), rr = 26 + r * 22;
      const gg = ctx.createRadialGradient(x, y, 2, x, y, rr); gg.addColorStop(0, `rgba(200,150,80,${0.3 * k})`); gg.addColorStop(1, 'rgba(200,150,80,0)');
      ctx.globalAlpha = 1; ctx.fillStyle = gg; ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    ctx.restore();
  };
}

// MIRAGES: each desert area has a spot or two out on the open sand (chosen by the world seed) where a shimmering palm and a
// pale pool hang in the heat. Seen from a distance they waver into view; walk toward one and it fades away before you reach it.
// Only a look: nothing is there.
const MIRAGE = { per: 2, near: 150, far: 420 };
function mirageSpots() {
  if (DESERT.mirages) return DESERT.mirages;
  const out = [], r = seededRng((WORLD_SEED ^ 0x31a6e) >>> 0);
  for (const R of REGIONS) {
    if (R.zone !== DESERT.zone || R.map === 'z3m') continue;
    const M = regMap(R);
    for (let k = 0, t = 0; k < MIRAGE.per && t < 60; t++) {
      const x = 4 + Math.floor(r() * (M.w - 8)), y = 4 + Math.floor(r() * (M.h - 8)); let ok = true;
      for (let dy = -2; dy <= 2 && ok; dy++) for (let dx = -3; dx <= 3; dx++) { const i = (y + dy) * M.w + x + dx; if (M.solid[i] || !M.reach[i]) { ok = false; break; } }
      if (ok) { out.push({ x: (R.ox + x) * T + 8, y: (R.oy + y) * T + 8 }); k++; }
    }
  }
  return (DESERT.mirages = out);
}
{
  const dw = drawWeather;
  drawWeather = (w, now) => {
    const R = w && w.overworld && !w.interior && REGIONS[w.region], cam = w && w.cam, p = w && w.player;
    const day = 1 - (typeof nightNow === 'function' ? nightNow() : 0);   // (mirages need the day's heat: they fade through dusk and are gone at night)
    if (R && R.zone === DESERT.zone && cam && p && day > 0.02) {
      const palm = typeof makeMapObject === 'function' ? (DESERT.palm = DESERT.palm || makeMapObject([28, 1, 0, 0])) : null;
      ctx.save(); ctx.scale(ZOOM, ZOOM); ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
      for (const m of mirageSpots()) {
        const d = Math.hypot(m.x - p.x, m.y - p.y); if (d > MIRAGE.far + 80 || d < MIRAGE.near * 0.6) continue;
        const k = Math.max(0, Math.min(1, (d - MIRAGE.near) / 120, (MIRAGE.far - d) / 120)); if (k <= 0) continue;
        const wav = Math.sin(now / 260 + m.x) * 1.2, a = day * k * (0.45 + 0.15 * Math.sin(now / 700 + m.y));
        ctx.globalAlpha = a * 0.6; ctx.fillStyle = '#bfe4ff';   // the pool: pale, flat, wavering
        for (let i = 0; i < 4; i++) ctx.fillRect(m.x - 22 + Math.sin(now / 300 + i) * 2, m.y + 2 + i * 2, 44 - i * 6, 1.5);
        if (palm) { ctx.globalAlpha = a; palm.x = m.x - 14 + wav; palm.y = m.y; palm.bottom = m.y; drawObj(palm, 0); palm.x = m.x + 12 - wav; drawObj(palm, 0); }
      }
      ctx.restore();
    }
    dw(w, now);
  };
}

// MIRAGE SPRINGS (outpost town 4, halfway along the desert: worldgen.js builds it): its townsfolk, frame colours, errands and
// shop floor. Stage 1 of the town: the place itself, people and shops.
{
  const i = 4, put = (A, v) => { if (Array.isArray(A) && A[i] === undefined) A[i] = v; };
  put(TOWN_FRAME, { top: '#fff0c0', bot: '#d8a040', fill: '#22180c' });
  put(TL_FOLK, [
    { npc: '102', name: 'Water-Keeper Amira', x: 13, y: 21, line: 'Every drop in that pond is counted twice: once when it rises, once when it is shared.' },
    { npc: '115', name: 'Little Zaid', x: 29, y: 22, line: 'I saw a lake out on the dunes! Then I ran to it and it was just sand. Again.' },
    { npc: '109', name: 'Weaver Lune', x: 45, y: 21, line: 'Palm thread, sun-dyed. It will keep the sand off your neck and the wind off your thoughts.' },
    { npc: '106', name: 'Old Caravaneer Bastu', x: 57, y: 21, line: 'I crossed these sands forty times. The forty-first, I decided to stay by the water.' } ]);
  put(TL_JOBS, ['a skin of cool water', 'a bundle of dates']);
  put(TL_SPOT, [{ tl: 'fish', npc: '106', name: 'Oasis Angler', x: 40, y: 21.4 }, { tl: 'crier', npc: '105', name: 'Town Crier', x: 26, y: 21.2 }]);
  if (typeof FOLK !== 'undefined' && FOLK.outposts) put(FOLK.outposts, [   // the townsfolk about the place (a few come out each day)
    ['101', 'Date-Picker Noor', 19, 18, 'Climb the palm at dawn, before the trunk gets hot. Learned that one the hard way.'],
    ['103', 'Sand-Sweeper Kofi', 28, 24, 'I sweep the square every morning. The desert puts it back every night. We are old friends.'],
    ['110', 'Star-Reader Ysa', 48, 18, 'Out here the stars are so close you can hear them. Mostly they say: drink more water.'],
    ['118', 'Potter Haim', 52, 19, 'A good jar keeps water cool all day. A bad jar keeps it for about a minute.'],
    ['113', 'Caravan Guard Rhee', 60, 18, 'The mirages are harmless. It is the thing standing behind the mirage you watch for.'],
    ['117', 'Singer Esme', 23, 18, 'The wells sing at night if you listen. Low, like someone humming in another room.'],
  ]);
  put(TOWN_FLOOR, 6);
}

// THE SINGING WELL: Mirage Springs' side quest (sidequests.js format). Water-Keeper Amira hears the town pond singing at night,
// and the song leads out to the Buried Shrine, where something has been drinking the oases dry.
if (typeof SIDE_QUESTS !== 'undefined' && !SIDE_QUESTS.some(q => q.id === 'singing')) SIDE_QUESTS.push(
  { id: 'singing', name: 'The Singing Well', lv: 52, zone: 4, town: 4, giver: 'Water-Keeper Amira', steps: [
    { type: 'talk', who: 'Water-Keeper Amira', say: ['The pond sings at night. Low, like someone humming in another room. Every night it is a little quieter.', 'And every morning the water is a finger lower. Something out on the sands is drinking our springs dry.'], hint: 'Talk to Water-Keeper Amira in Mirage Springs' },
    { type: 'visit', lm: 'The Buried Shrine', say: ['The humming is loud here, coming up through the sand under the broken pillars.', 'Fresh tracks lead away from the shrine, wet ones, toward the oases.'], hint: 'Find the Buried Shrine in the Sunscorch Desert' },
    { type: 'hunt', zone: 4, n: 25, say: 'The creatures round the oases are drunk on stolen water and angry with it. Drive them off.', hint: 'Clear the Sunscorch Desert round its oases' },
    { type: 'boss', lm: 'The Buried Shrine', label: 'The Thirsting Sand', kit: 'molten', hint: 'Return to the Buried Shrine', say: 'The sand heaves. Something that was once a spring rises, all thirst and no water.' },
    { type: 'talk', who: 'Water-Keeper Amira', say: ['Listen. It is singing again, and the water is rising.', 'Take this: the first cup drawn from the deep spring. It never empties, they say. I have never dared to try.'], hint: 'Tell Water-Keeper Amira' },
  ], reward(game) { const pr = game.profile; pr.gold = (pr.gold || 0) + 30000; pr.coins = (pr.coins || 0) + 15; return '30,000 gold and 15 coins'; } });

// FRIEND OF THE FIVE TOWNS: with Mirage Springs there are five towns now. The old title (Renown 5 in the first four) stays as
// it was, so saves keep it; this one asks for all five and is a tier higher.
{
  const t = { id: 'fivetowns', name: 'Friend of the Five Towns', tier: 5, how: 'Reach Renown 5 in all five towns', prog: pr => [OUTPOST_TOWNS.map((_, i) => i).filter(i => tlLevel(pr, i) >= 5).length, OUTPOST_TOWNS.length] };
  TITLE_LIST.push(t); TITLE_BY.fivetowns = t; TITLE_PASSIVES.fivetowns = ['regen', 'hide', 'barrier', 'brutal', 'swift', 'mana'];
}
// NOMAD TENTS: the desert's camps (worldgen.js TH.tents) are the Verdant Fields' tent (bank 005) dyed sand cloth, drawn from a
// copy made once. The tent folk (tentfolk.js) live in them like any camp; out here the camp is called a Nomad Tent.
const NOMAD_TENT = { dye: 'sepia(0.75) saturate(1.5) hue-rotate(-8deg) brightness(1.02)', name: 'Nomad Tent' };
function nomadTentImg(rec) {
  const k = rec.join(','); NOMAD_TENT.cache = NOMAD_TENT.cache || {}; if (NOMAD_TENT.cache[k]) return NOMAD_TENT.cache[k];
  const im = img(D.objects.img); if (!im || !im.complete || !im.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = rec[2]; c.height = rec[3]; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  g.filter = NOMAD_TENT.dye; g.drawImage(im, rec[0], rec[1], rec[2], rec[3], 0, 0, rec[2], rec[3]);
  return (NOMAD_TENT.cache[k] = c);
}
{
  const dob = drawObj;
  drawObj = (o, now) => {
    if (o.bank === '005' && !o.draw) {
      if (o.nomad == null) { const R = typeof regionAt === 'function' && window.GAME && GAME.world && GAME.world.overworld ? regionAt(o.x) : null; o.nomad = !!(R && R.zone === DESERT.zone); }
      if (o.nomad) {
        const rec = objRec(o.bank, o.fi, now), c = rec && nomadTentImg(rec);
        if (c) { const see = behindObj(o, rec); if (see) { ctx.save(); ctx.globalAlpha = SEE_THROUGH.alpha; } ctx.drawImage(c, Math.round(o.x + rec[4]), Math.round(o.y + rec[5])); if (see) ctx.restore(); return; }
      }
    }
    return dob(o, now);
  };
  const zd = zoneDoors;
  zoneDoors = w => {   // (the camps added later, Twilight Grove's and the desert's, are counted after every other camp, so the older camps' folk keep their names)
    if (w._zoneDoors) return w._zoneDoors;
    const LATE = new Set([1, 2, DESERT.zone]), all = w.objects, isNomad = o => o.bank === '005' && o.fi === 0 && (() => { const R = regionAt(o.x); return !!(R && LATE.has(R.zone)); })();
    const nomads = all.filter(isNomad); w.objects = all.filter(o => !nomads.includes(o));
    let out; try { out = zd(w); } finally { w.objects = all; }
    const looks = TENT_LOOKS.filter(n => D.npcs[n]); let n = out.filter(d => d.camp).length;
    for (const o of nomads) {
      const r = objRec(o.bank, o.fi), who = `${TENT_TRADES[n % TENT_TRADES.length]} ${TENT_NAMES[n % TENT_NAMES.length]}`, R = regionAt(o.x), camp = R && R.zone === DESERT.zone ? NOMAD_TENT.name : 'Tent';
      out.push({ o, x: o.x + r[4] + r[2] / 2, y: o.bottom, key: tentKey(o), camp, who, npc: looks[n % looks.length], label: `${who}'s ${camp}` }); n++;
    }
    return (w._zoneDoors = out);
  };
}
;
// ==== js/vehsound.js ====
'use strict';
// VEHICLE SOUNDS (vehicles.js): a soft engine hum while you drive, and two music-box notes when you get in or out.
// Ticked from drawScene (main.js), which runs every frame, menus included, so the hum fades under the pause menu too.
// ENGINE HUM (2026-11-06): a soft, low hum while you drive, a little higher and fuller as the throttle opens, through a warm
// low-pass so it never buzzes; it fades out when you stop the engine (get out) or leave the world. Through the game's own
// master volume (sfx.js SFX.audio), so VOLUME and the 0 mute apply. Very quiet on purpose: a cozy car, not a race.
const VEH_HUM = { vol: 0.016, lo: 52, hi: 88, cut: 420, node: null };
function vehHumTick(game, w) {
  const A = typeof SFX !== 'undefined' && SFX.audio && SFX.audio(), p = w && w.player, on = !!(A && p && p.driving && game.scene === 'world' && !game.menu);
  let H = VEH_HUM.node;
  if (on && !H) {
    const ac = A.ac, o = ac.createOscillator(), o2 = ac.createOscillator(), lp = ac.createBiquadFilter(), g = ac.createGain();
    // (start at rest pitch, no swoop down from 440 Hz; and start silent, the gain eases up below)
    o.type = 'sawtooth'; o2.type = 'triangle'; o.frequency.value = VEH_HUM.lo; o2.frequency.value = VEH_HUM.lo * 1.5;
    lp.type = 'lowpass'; lp.frequency.value = VEH_HUM.cut; lp.Q.value = 0.3; g.gain.value = 0.0001;
    o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(A.master); o.start(); o2.start();
    H = VEH_HUM.node = { ac, o, o2, g, lp };
  }
  if (!H) return;
  const t = H.ac.currentTime, th = on ? (p.vThrottle || 0) : 0, f = VEH_HUM.lo + (VEH_HUM.hi - VEH_HUM.lo) * th;
  H.o.frequency.setTargetAtTime(f, t, 0.15); H.o2.frequency.setTargetAtTime(f * 1.5, t, 0.15);
  H.g.gain.setTargetAtTime(on ? VEH_HUM.vol * (0.45 + 0.55 * th) : 0.0001, t, on ? 0.2 : 0.25);
  if (!on) { if (!H.off) H.off = performance.now(); if (performance.now() - H.off > 1500) { try { H.o.stop(); H.o2.stop(); H.g.disconnect(); } catch (e) {} VEH_HUM.node = null; } }
  else H.off = 0;
}
{
  const ds = drawScene;
  drawScene = now => { const r = ds(now); try { const G = window.GAME; if (G) vehHumTick(G, G.world); } catch (e) {} return r; };
}
// getting in: two notes up; getting out: two notes settling down (sfx.js box voice)
{
  const gi = vehGetIn;
  vehGetIn = (game, w, p, at) => { const was = p.driving, r = gi(game, w, p, at); if (!was && p.driving && typeof SFX !== 'undefined' && SFX.carIn) SFX.carIn(); return r; };
  const tg = vehToggle;
  vehToggle = (game, w, p) => { const was = p.driving, r = tg(game, w, p); if (was && !p.driving && typeof SFX !== 'undefined' && SFX.carOut) SFX.carOut(); return r; };
}
// YOUR CAR ON THE RADAR (2026-11-06): once you step out, the parked car shows on the radar (radar.js) as a little sky-blue car;
// further away than the radar reaches, a small sky-blue notch on the rim points the way to it. Hidden while you drive,
// and whenever the radar itself is hidden (the same checks as drawRadar).
const VEH_RADAR = { col: '#8fd8ff', edge: 'rgba(143,216,255,0.85)' };
function drawRadarCar(world) {
  const G = window.GAME, p = world && world.player; if (!G || G.world !== world || !p || p.driving || !world.overworld || world.home || G.menu || G.scene !== 'world') return;
  if (typeof SET !== 'undefined' && SET.radar === false) return;
  const at = vehParked(G, world); if (!at) return;
  const { x: cx, y: cy } = RADAR.at(), R = RADAR.r, k = R / RADAR.range, dx = (at.x - p.x) * k, dy = (at.y - p.y) * k, d = Math.hypot(dx, dy);
  if (d < 2) return;   // (you are standing at it)
  resetView(); ctx.save();
  if (d <= R - 4) {   // in range: a little car, body and roof
    const x = cx + dx, y = cy + dy;
    ctx.fillStyle = '#0a1420'; ctx.fillRect(x - 3.4, y - 2.2, 6.8, 4.4);
    ctx.fillStyle = VEH_RADAR.col; ctx.fillRect(x - 2.6, y - 0.6, 5.2, 2.2); ctx.fillRect(x - 1.4, y - 1.6, 2.8, 1.2);
  } else {   // out of range: a notch on the rim, pointing out toward the car
    const a = Math.atan2(dy, dx), x = cx + Math.cos(a) * (R - 1), y = cy + Math.sin(a) * (R - 1);
    ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = VEH_RADAR.edge; ctx.strokeStyle = '#0a1420'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(3, 0); ctx.lineTo(-3, -3); ctx.lineTo(-3, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}
{
  const dr = drawRadar;
  drawRadar = (world, now) => { const r = dr(world, now); try { drawRadarCar(world); } catch (e) {} return r; };
}
// THE HORN (2026-11-06): you can't fight at the wheel, so the attack key (J or F, the gamepad attack button, the touch attack
// button) gives a soft music-box toot-toot instead (sfx.js horn), with two little pale-gold puffs over the bonnet. Just for fun.
// In towns main.js clears attacks before vehicleInput, so the attack keys are read straight from the keyboard there too.
// In online co-op a friend's horn (their attack press while driving, run on the host by net.js netGuestCar) toots on the
// host, and netsfx.js carries every horn to the friends, so everyone hears everyone's.
function vehHonk(w, a) {
  if (performance.now() - (a.vHornAt || 0) <= 450) return;
  a.vHornAt = performance.now();
  if (typeof SFX !== 'undefined' && SFX.horn) SFX.horn();
  const an = a.vAng ?? Math.atan2(VEH_DIRVEC[a.vDir ?? 1][1], VEH_DIRVEC[a.vDir ?? 1][0]), cx = Math.cos(an), cy = Math.sin(an) * 0.62;
  for (const s of [-1, 1]) w.particles.push({ x: a.x + cx * 12 + s * 4, y: a.y - 14 + cy * 6, vx: s * 10, vy: -22, t: 0, life: 520, col: '#fff0b0', size: 1.8, puff: true });
}
{
  const vi = vehicleInput;
  vehicleInput = (game, w, inp) => {
    const p = w && w.player, map = typeof coopOn === 'function' && coopOn(game) ? coop1Map() : SOLO;
    const honk = !!(p && p.driving && !game.menu && ((inp && inp.atk) || hit(...map.atk)));
    const r = vi(game, w, inp);
    if (honk && p.driving) vehHonk(w, p);
    return r;
  };
}
// (a friend's attack press is read from their raw key edges before net.js uses them up and, in a safe town, clears attacks)
{
  const ngi = netGuestInputs;
  netGuestInputs = (game, w, safe, dt) => {
    const pressed = [];
    try { for (const G of netGuestList(game)) if (G.edges && G.edges.atk) pressed.push(G.gid); } catch (e) {}
    const r = ngi(game, w, safe, dt);
    for (const gid of pressed) { const a = netGuestActor(w, gid); if (a && a.driving && !a.dead) vehHonk(w, a); }
    return r;
  };
}
// A FRIEND'S CAR HANDLES LIKE YOURS (2026-11-06): on the host, a co-op friend's car used to snap between eight headings at full
// speed. Now it runs the same handling (vehicles.js vehHandle: throttle, smooth turns, coasting, braking, a little drift) from
// their stick or keys, and speedOf scales it by their throttle like yours. Each trip starts at rest.
{
  const ng = netGuestCar;
  netGuestCar = (game, w, a, prof, inp, dt) => {
    const was = a.driving, r = ng(game, w, a, prof, inp, dt);
    if (!a.driving) { a.vThrottle = null; return r; }
    if (!was) { a.vAng = null; a.vThrottle = 0; }
    return vehHandle(a, r, null);
  };
}
// A FRIEND'S CAR GLANCES OFF TOO (2026-11-06): when a co-op friend's car, pressing on at speed, suddenly stops short against a
// tree or rock, it glances off sideways and slows (vehicles.js vehBump), like yours. Never the big CRASH stall for a friend,
// and their bumps don't jolt your screen.
{
  const va = vehicleAfter;
  vehicleAfter = (game, w, dt) => {
    const r = va(game, w, dt);
    if (!w || !w.actors || !(game.net && game.net.role === 'host')) return r;
    for (const a of w.actors) {
      if (!a.netGid || a.remove) continue;
      if (!a.driving || a.dead) { a.vPrev = null; continue; }
      const prev = a.vPrev; a.vPrev = { x: a.x, y: a.y };
      if (!prev || dt <= 0) continue;
      const now = Math.hypot(a.x - prev.x, a.y - prev.y) / dt * 1000, expect = speedOf(a), was = a.vSpd || 0;
      a.vSpd = was * 0.6 + now * 0.4;
      if (w.hitStop > 0) { a.vSpd = was; continue; }
      if (a.vWant && (a.vThrottle || 0) > 0.35 && was > expect * 0.6 && now < expect * VEH.crash.dead) { const sh = w.shake; vehBump(game, w, a); w.shake = sh; }
    }
    return r;
  };
}
// FIRST DRIVE CARD (2026-11-06): the first time a hero gets in after the new handling, a calm card (unlocks.js drawGoalCard)
// sums up how the car drives. Once per hero (pr.driveHint); skipped if another card is already up (then it waits for the next
// time you get in).
const DRIVE_CARD = { v: 1, head: 'YOUR CAR', title: 'Take it easy', show: 11000, lines: [
  'Hold a way to speed up · let go to coast to a stop',
  'Steer the opposite way to brake · sharp turns drift',
  'Attack key: a soft horn · 9: step out, it stays parked',
  'Far from it? 9 calls it to you · the radar shows it',
] };
{
  const gi = vehGetIn;
  vehGetIn = (game, w, p, at) => {
    const was = p.driving, r = gi(game, w, p, at), pr = game.profile;
    if (!was && p.driving && pr && (pr.driveHint || 0) < DRIVE_CARD.v && !game.goalCard && !(game.net && game.net.role === 'guest')) {
      pr.driveHint = DRIVE_CARD.v; game.goalCard = { at: performance.now(), head: DRIVE_CARD.head, title: DRIVE_CARD.title, show: DRIVE_CARD.show, lines: DRIVE_CARD.lines.slice() };
      if (typeof SFX !== 'undefined' && SFX.notice) setTimeout(() => SFX.notice(), 450);   // (after the get-in notes)
    }
    return r;
  };
}
// A SOFT RUMBLE (2026-11-06): with a gamepad in use (gamepad.js PAD.seen), your own car's bumps give a short, light buzz and a
// crash a slightly fuller one. Gentle on purpose; pads without rumble (or browsers without it) simply skip it.
const VEH_RUMBLE = { bump: [0.22, 0, 90], crash: [0.35, 0.25, 220] };
function vehRumble([weak, strong, ms]) {
  if (typeof PAD === 'undefined' || !PAD.seen || !navigator.getGamepads) return;
  try { for (const g of navigator.getGamepads()) if (g && g.connected && g.vibrationActuator && g.vibrationActuator.playEffect) g.vibrationActuator.playEffect('dual-rumble', { duration: ms, weakMagnitude: weak, strongMagnitude: strong }).catch(() => {}); } catch (e) {}
}
{
  const vb = vehBump, vc = vehCrash, mine = (w, p) => !!(w && p && p === w.player && window.GAME && GAME.world === w);
  vehBump = (game, w, p) => { const r = vb(game, w, p); if (mine(w, p)) vehRumble(VEH_RUMBLE.bump); return r; };
  vehCrash = (game, w, p) => { const r = vc(game, w, p); if (mine(w, p)) vehRumble(VEH_RUMBLE.crash); return r; };
}

;
// ==== js/phonetype.js ====
'use strict';
// PHONE TYPING: a phone or tablet only shows its on-screen keyboard for a real text box, and the game is all canvas. So while the
// game wants letters (the hero's NAME on the create screen, the 4-letter ROOM CODE in Online Co-op) a hidden text box waits:
// a tap on the game, or on the "⌨ Keyboard" button that shows at the top, focuses it and the phone's keyboard comes up. What you
// type there goes into the game exactly as a keyboard's letters would (core.js typed / pressed): letters, Backspace, Enter.
// A real keyboard plugged into the device still works as before (its keys are counted once, never twice).
const PTYPE = { pad: '##', realKeyMs: 60 };
const ptWant = () => {   // is the game waiting for letters right now?
  const G = window.GAME, m = G && G.menu; if (!m) return false;
  // (2026-12-02: the language list's search box, once it was tapped: langpick.js)
  if (typeof LPK !== 'undefined' && LPK.cur && LPK.cur.stage === 'list' && LPK.cur.typing) return true;
  if (m.type === 'netmenu') return true;
  if (m.type === 'custom' && typeof customRows === 'function') return customRows(m)[m.row] === 'name';
  return false;
};
(function () {
  const box = document.createElement('input');
  Object.assign(box, { type: 'text', autocomplete: 'off', spellcheck: false, value: PTYPE.pad });
  box.setAttribute('autocapitalize', 'off'); box.setAttribute('autocorrect', 'off'); box.setAttribute('enterkeyhint', 'done'); box.setAttribute('aria-label', 'Type');
  // kept on screen (an off-screen box can stop some phones opening the keyboard) but invisible and tiny; 16px text stops iPhones zooming in
  box.style.cssText = 'position:fixed;left:50%;top:6px;width:1px;height:1px;opacity:0;font-size:16px;border:0;padding:0;background:transparent;color:transparent;caret-color:transparent;z-index:1;';
  const btn = document.createElement('div'); btn.textContent = '⌨ Keyboard';
  btn.style.cssText = 'position:fixed;left:50%;top:max(8px, env(safe-area-inset-top));transform:translateX(-50%);display:none;z-index:8;padding:7px 14px;border-radius:10px;font:700 14px "Fredoka","Trebuchet MS",system-ui,sans-serif;color:#fff4d8;background:rgba(34,22,14,0.8);border:2px solid rgba(255,216,96,0.8);touch-action:none;';
  const add = () => { document.body.appendChild(box); document.body.appendChild(btn); };
  if (document.body) add(); else addEventListener('DOMContentLoaded', add);
  const reset = () => { box.value = PTYPE.pad; try { box.setSelectionRange(PTYPE.pad.length, PTYPE.pad.length); } catch (e) {} };
  const open = () => { reset(); box.focus({ preventScroll: true }); };
  window.ptOpen = open;   // (langpick.js opens it inside the tap on its search box: a phone only shows its keyboard from a tap)
  let realAt = -1e9;   // a plugged-in keyboard's key (core.js already counts it, so the box must not count it again)
  // (2026-11-20, the user: "back button for keyboard doesnt work in character creation") a phone keyboard's Backspace comes as
  // key 'Backspace' with an empty code, which core.js can't count: only a key with a real code (a plugged-in keyboard) counts as real
  addEventListener('keydown', e => { if (e.key && e.code && (e.key.length === 1 || e.key === 'Backspace') && e.keyCode !== 229) realAt = performance.now(); }, true);
  const tap = code => { pressed.add(code); keys.add(code); setTimeout(() => keys.delete(code), 50); };
  box.addEventListener('input', () => {
    const v = box.value, real = performance.now() - realAt < PTYPE.realKeyMs;
    if (!real) {
      if (v.length < PTYPE.pad.length) tap('Backspace');
      else if (v.startsWith(PTYPE.pad)) for (const ch of v.slice(PTYPE.pad.length)) { if (ch === '\n') tap('Enter'); else typed.push(ch); }
    }
    reset();
  });
  box.addEventListener('keydown', e => { if (e.key === 'Enter' || e.keyCode === 13) { if (!keys.has('Enter')) pressed.add('Enter'); e.preventDefault(); } });   // (the keyboard's Done / Enter key)
  btn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); open(); });
  btn.addEventListener('click', e => { e.preventDefault(); open(); });
  // a tap on the game while it waits for letters brings the keyboard up too (it has to happen inside the tap itself)
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse' && ptWant() && e.target !== btn) open(); });
  let was = false;
  (function tick() {
    requestAnimationFrame(tick);
    const want = ptWant(), touch = typeof TOUCH !== 'undefined' && TOUCH.on;
    btn.style.display = want && touch && document.activeElement !== box ? 'block' : 'none';
    if (want && !was && touch) open();   // (some phones let this through without a tap; the button and taps cover the rest)
    if (!want && was && document.activeElement === box) box.blur();
    was = want;
  })();
})();

;
// ==== js/savefile.js ====
'use strict';
// SAVE FILES AND BACKUPS (2026-11-08, before release): a browser can lose its storage (it has happened), and the disk copy
// (main.js diskSave) only exists with the local tools server. So:
//   EXPORT SAVE    (Esc ▸ SETTINGS) downloads your hero as a small .json file to keep anywhere
//   IMPORT SAVE    loads a hero from such a file (it asks first; the hero you had is kept as a backup)
//   RESTORE BACKUP the browser keeps three rolling backups (a new one at most every 10 minutes of saving); this brings back
//                  the newest one. At start-up, a save that can't be read falls back to the newest good backup (main.js safeLoad).
// Backups are [{ at, lv, name, data }], newest first.
// D3 (2026-11-27): they live in IndexedDB now (main.js BKDB: database zch_store, key 'zch_backups'), out of the ~5 MB of
// localStorage the main save needs. The ones already in localStorage 'zch_backups' move over once, and that copy is removed only
// after IndexedDB is read back holding them. Without IndexedDB (or when it fails) they stay in localStorage, as before.
// SAVEFILE.list is the IndexedDB list kept in memory, so the menu and RESTORE BACKUP read it at once.
// (J4: each hero slot keeps its own three: slot 1 'zch_backups', slot 2 'zch_backups_s2'... main.js SLOT_KEYS)
const SAVEFILE = { key: SLOT_KEYS.backups, keep: 3, every: 600000, list: null, idb: null, ready: null };
const sfLsBackups = () => { try { const L = JSON.parse(localStorage.getItem(SAVEFILE.key) || '[]'); return Array.isArray(L) ? L : []; } catch (e) { return []; } };
const sfBackups = () => (SAVEFILE.idb === true && Array.isArray(SAVEFILE.list) ? SAVEFILE.list : sfLsBackups());
const sfOk = p => p && typeof p === 'object' && p.lv && Array.isArray(p.gear);
// (D3: two lists as one, newest first, each backup once, at most SAVEFILE.keep)
function sfMerge(a, b) {
  const L = [], seen = new Set();
  for (const B of [].concat(a || [], b || [])) { if (!B || typeof B.data !== 'string' || !B.at) continue; const k = B.at + ':' + B.data.length; if (seen.has(k)) continue; seen.add(k); L.push(B); }
  L.sort((x, y) => y.at - x.at); L.length = Math.min(L.length, SAVEFILE.keep); return L;
}
// D1: the newest backup's time is kept in memory (read once), so an ordinary save no longer parses all three backups
SAVEFILE.at = null;
// D3: open IndexedDB, move any localStorage backups in (once), and keep the list in memory
SAVEFILE.ready = (typeof bkOpen === 'function' ? bkOpen() : Promise.resolve(null)).then(db => {
  if (!db) { SAVEFILE.idb = false; return; }
  const ls = sfLsBackups();
  const got = ls.length ? bkUpdate(SAVEFILE.key, cur => sfMerge(Array.isArray(cur) ? cur : [], ls)) : bkGet(SAVEFILE.key).then(v => (Array.isArray(v) ? v : []));
  return got.then(L => {
    // (the move failed: everything stays in localStorage for this session, and is tried again next time)
    if (!Array.isArray(L)) { SAVEFILE.idb = false; return; }
    SAVEFILE.list = L; SAVEFILE.idb = true;
    if (L[0] && (SAVEFILE.at == null || L[0].at > SAVEFILE.at)) SAVEFILE.at = L[0].at;
    if (!ls.length) return;
    // (the localStorage copy goes only once IndexedDB, read back, holds the newest of them and as many as there were, up to 3)
    return bkGet(SAVEFILE.key).then(V => {
      if (!Array.isArray(V) || !V.length || V[0].at < ls[0].at || V.length < Math.min(SAVEFILE.keep, ls.length)) return;
      try { if (localStorage.getItem(SAVEFILE.key) === JSON.stringify(ls)) localStorage.removeItem(SAVEFILE.key); } catch (e) {}
    });
  });
}).catch(e => { console.warn('Backups: IndexedDB unavailable', e); if (SAVEFILE.idb == null) SAVEFILE.idb = false; });
// (the old way, and the fallback: the list in localStorage; short on space, just the newest is kept)
function sfLsWrite(E) {
  const L = sfLsBackups(); L.unshift(E); while (L.length > SAVEFILE.keep) L.pop();
  try { localStorage.setItem(SAVEFILE.key, JSON.stringify(L)); return true; } catch (e) { try { L.length = 1; localStorage.setItem(SAVEFILE.key, JSON.stringify(L)); return true; } catch (e2) { console.warn('Backup could not be stored', e2); return false; } }
}
// D3: one backup written where the backups live; resolves true once it is stored
function sfBackupWrite(E) {
  if (SAVEFILE.idb !== true) return Promise.resolve(sfLsWrite(E));
  return bkUpdate(SAVEFILE.key, cur => { const L = Array.isArray(cur) ? cur.slice() : []; L.unshift(E); while (L.length > SAVEFILE.keep) L.pop(); return L; })
    .then(L => {
      if (Array.isArray(L)) { SAVEFILE.list = L; return true; }
      // (IndexedDB refused it: localStorage takes it instead, and the menu's list shows it too)
      const ok = sfLsWrite(E); if (ok) SAVEFILE.list = sfMerge([E], SAVEFILE.list); return ok;
    });
}
// a backup of pr, at most every SAVEFILE.every unless forced; returns a promise that resolves once it is stored (D3: IndexedDB
// is asynchronous, so sfUse waits for it before the page reloads)
function sfBackup(pr, force, json) {
  if (!sfOk(pr)) return Promise.resolve(false);
  if (SAVEFILE.at == null) { const L0 = sfBackups(); SAVEFILE.at = L0[0] && L0[0].at || 0; }
  if (!force && Date.now() - SAVEFILE.at < SAVEFILE.every) return Promise.resolve(false);
  // (D3: while IndexedDB is still opening, an ordinary backup waits for a later save; a forced one waits for it to open)
  if (SAVEFILE.idb == null && !force) return Promise.resolve(false);
  // (json: the text saveGame has just written, reused; the backup is the hero as it is now, even if it is stored a moment later)
  // (backups are kept compact: only this version and later read them)
  const data = typeof saveJson === 'function' ? saveJson(pr, true) : (json || JSON.stringify(pr));
  const E = { at: Date.now(), lv: pr.lv, name: (pr.look && pr.look.name) || 'Hero', data };
  SAVEFILE.at = E.at;
  return (SAVEFILE.idb == null ? SAVEFILE.ready.then(() => sfBackupWrite(E)) : sfBackupWrite(E)).catch(e => { console.warn('Backup could not be stored', e); return false; });
}
// every real save may also make a backup (a co-op guest's or a test's stubbed save never reaches saveGame through here)
// A6: when the browser is out of room for the save itself, the older backups make way (the newest one stays) and the save
// is tried once more; the player is told once per session (core.js saveFullWarn)
{ const sg = saveGame; saveGame = s => {
  let ok = sg(s);
  if (ok === false) {
    // (D3: only backups still kept in localStorage take room there; IndexedDB ones do not)
    try { const L = sfLsBackups(); if (L.length > 1) { L.length = 1; localStorage.setItem(SAVEFILE.key, JSON.stringify(L)); ok = sg(s); } } catch (e) {}
    try { saveFullWarn(); } catch (e) {}
  }
  try { sfBackup(s, false, SAVEQ.obj === s ? SAVEQ.json : null); } catch (e) {}
  return ok;
}; }
const sfAgo = at => { const m = Math.round((Date.now() - at) / 60000); return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
// D5: a save file holds the hero in the saved (compact) form, made by core.js saveJson like every other copy; IMPORT expands it
const sfFileText = pr => `{"zenoniaSave":1,"at":${Date.now()},"profile":${saveJson(pr)}}`;
function sfExport() {
  const pr = GAME.profile || GAME.saved; if (!sfOk(pr)) { GAME.toast('No hero to export yet', '#c9c1a8'); return; }
  if (GAME.profile) GAME.save();
  // D1: an export writes the queued save straight away
  try { saveFlush(); } catch (e) {}
  const name = ((pr.look && pr.look.name) || 'hero').replace(/[^a-z0-9]+/gi, '_'), d = new Date(), stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const url = URL.createObjectURL(new Blob([sfFileText(pr)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = `zenonia_${name}_lv${pr.lv}_${stamp}.json`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  GAME.toast(`Saved ${a.download}: keep it somewhere safe`, '#8fffb0');
}
// put a hero in place and restart into the title (CONTINUE picks it up); the hero you had is backed up first
function sfUse(p, what) {
  let m; try { m = migrateProfile(JSON.parse(JSON.stringify(p))); } catch (e) { m = null; }
  if (!sfOk(m)) { GAME.toast(`That ${what} can't be read`, '#ff8a8a'); return; }
  // (D3: the backup is stored asynchronously; the reload below waits for it, at most 4 s)
  const cur = GAME.profile || GAME.saved, bk = sfOk(cur) ? sfBackup(cur, true) : null;
  if (!confirm(`Load ${(m.look && m.look.name) || 'this hero'} (Lv ${m.lv}) from the ${what}?\nThe hero you have now is kept as a backup.`)) return;
  // D1: the hero in play's queued save lands first (as it did when every save was written at once), then the new hero over it
  try { saveFlush(); } catch (e) {}
  try { localStorage.setItem(SAVE_KEY, saveJson(m)); } catch (e) { GAME.toast('The browser would not store it', '#ff8a8a'); return; }
  if (typeof diskSave === 'function') try { diskSave(m); } catch (e) {}
  GAME.save = () => {};   // (the hero in play must not write over it while the page reloads)
  // (diary.js's closing page must not write the old hero back either)
  GAME.heroMoving = true;
  Promise.race([Promise.resolve(bk).catch(() => {}), new Promise(r => setTimeout(r, 4000))]).then(() => setTimeout(() => location.reload(), 300));
}
function sfImport() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    if (f.size > 8e6) { GAME.toast('That file is too big to be a save', '#ff8a8a'); return; }
    f.text().then(s => { let j; try { j = JSON.parse(s); } catch (e) { j = null; } sfUse(j && j.profile ? j.profile : j, 'save file'); });
  };
  inp.click();
}
function sfRestore() {
  // (D3: the backups are still being read from IndexedDB, a moment after start-up)
  if (SAVEFILE.idb == null) { GAME.toast('Backups are still loading: try again in a moment', '#c9c1a8'); return; }
  const L = sfBackups(); if (!L.length) { GAME.toast('No backups yet: one is made as you play', '#c9c1a8'); return; }
  let p; try { p = JSON.parse(L[0].data); } catch (e) { p = null; }
  sfUse(p, `backup from ${sfAgo(L[0].at)}`);
}
SET_ROWS.push(
  { id: 'export', name: 'EXPORT SAVE', steps: null, label: () => 'Download a save file', act: () => sfExport() },
  { id: 'import', name: 'IMPORT SAVE', steps: null, label: () => 'Load a save file', act: () => sfImport() },
  { id: 'backup', name: 'RESTORE BACKUP', steps: null, label: () => { const L = sfBackups(); return L.length ? `Lv ${L[0].lv} · ${sfAgo(L[0].at)}` : 'None yet'; }, act: () => sfRestore() },
);

;
// ==== js/credits.js ====
'use strict';
// CREDITS and the VERSION (2026-11-08, release prep). Esc ▸ SETTINGS ▸ CREDITS lists everything the game is built from, with
// each licence; the version shows on the title screen and at the top of the credits. Licence texts sit in assets/ and
// assets/fonts/. CC-BY work (the farm animals) must stay credited here.
const GAME_VERSION = '1.0.0';
const GAME_RELEASE = 'November 20, 2026';
// H10: the date shown comes from the build stamp (window.ZCH_BUILD, e.g. '1.0.0-20261127184057', tools/build_release.py);
// with no stamp (a dev copy run from the folder) it says "dev build" and today's date.
const GAME_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function gameBuildDate() {
  const m = /(\d{4})(\d{2})(\d{2})\d*$/.exec(String(window.ZCH_BUILD || ''));
  if (m && +m[2] >= 1 && +m[2] <= 12) return `${GAME_MONTHS[+m[2] - 1]} ${+m[3]}, ${m[1]}`;
  const d = new Date(); return `dev build · ${GAME_MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}
function gameVersionLine() { return `Version ${GAME_VERSION} · ${gameBuildDate()}`; }
const CREDITS = [
  // H10: sub is filled in by creditRows (gameVersionLine)
  { name: 'Zenonia Card Hunters', sub: `Version ${GAME_VERSION}`, col: '#ffd23f', ver: true },
  { name: 'Original sprites, maps and music', sub: 'Zenonia and Zenonia 2 by Gamevil (2009). A fan project, not for sale' },
  { name: 'Fredoka (the game font)', sub: 'The Fredoka Project Authors · SIL Open Font License 1.1' },
  { name: 'Dela Gothic One (summon lettering)', sub: 'The Dela Gothic One Project Authors · SIL Open Font License 1.1' },
  { name: 'HUD art: Tiny RPG - Mana Soul GUI', sub: 'tiopalada · CC0' },
  { name: 'Window frames: Fantasy Borders', sub: 'Kenney (kenney.nl) · CC0' },
  { name: 'Glows: Particle Pack', sub: 'Kenney (kenney.nl) · CC0' },
  { name: 'Spell effects: Elemental Spellcraft', sub: 'NogitsuneGurl, made in The Pixel Loom · free for games' },
  { name: 'Ki aura: Aura38', sub: 'Soluna Software · CC0' },
  { name: 'Quest bubbles: Animated emote bubbles', sub: 'Romain Oltra (OpenGameArt) · CC0' },
  { name: 'Coins: 3D Spinning Gold Coin Sprite', sub: 'OpenGameArt · CC0' },
  { name: 'Farm animals: LPC style farm animals', sub: 'Daniel Eddeland (daneeklu), commissioned by tebruno99 · CC-BY 3.0' },
  // H10: the effect packs added 2026-11-26 (tools/art/vfx_dl/SOURCES.txt; all CC0, credited with thanks)
  { name: 'Level-card effects: PVFX Foundry', sub: 'nerijs (itch.io) · CC0 1.0' },
  { name: 'Raid spell effects: Gothicvania Magic Pack 9', sub: 'ansimuz (OpenGameArt) · CC0' },
  { name: 'Hit sparks and bursts: Free Pixel Effects', sub: 'cs5475 (Godot Asset Store) · CC0 1.0' },
  { name: 'Rare-drop twinkles: Pixel FX Pack', sub: 'CodeManu (OpenGameArt) · CC0' },
  { name: 'Debuff icons: Status Effect Icons', sub: 'GlitchedSpirit (itch.io) · CC-BY 3.0, some recoloured' },
  { name: 'Relic icons: Ancient Artifacts, 30 Relics', sub: 'Kelano Studio (itch.io), free pack' },
  { name: 'WANDER icons: Free Pirate Stuff Icons', sub: 'CraftPix (craftpix.net), free pack' },
  { name: 'Phone button pictures', sub: '7Soul1 and ArlanTR (OpenGameArt) · CC0; the backpack by the creator, with Google Gemini' },
  { name: 'Casino hall backdrop', sub: 'Generated with Pollinations' },
  // H10: art the creator designed and painted with Google Gemini (DESIGN.md)
  { name: 'Painted art: title logo, Ki, journey map, Relic Hall, card frames, cars, event pictures', sub: 'Designed by the creator, painted with Google Gemini' },
  { name: 'Made with care', sub: 'Thank you for playing. Rest well, hunter', col: '#9fe8a8' },
];
function creditsMenu() { return { type: 'credits', cur: 0, scroll: 0, tab: 0 }; }
function creditRows() { return CREDITS.map(c => ({ name: c.name, sub: c.ver ? gameVersionLine() : c.sub, col: c.col || '#f4ecd8' })); }
function updateCredits(game, m) { const nav = panelNav(m, CREDITS.length, 0); if (nav.back) game.closeMenu(); }
function drawCredits(game, m, now) { panelMenu(m, { title: 'CREDITS', rows: creditRows(), keys: '↑↓ scroll · Esc close' }, now); }
SET_ROWS.push({ id: 'credits', name: 'CREDITS', steps: null, label: () => `v${GAME_VERSION}`, act: () => GAME.openMenu(creditsMenu()) });

;
// ==== js/staticmode.js ====
'use strict';
// STATIC HOSTING (2026-11-08, release prep): the release build (tools/build_release.py) can be put on any plain web host
// (itch.io, GitHub Pages…), which has none of tools/serve.py's extras: online co-op rooms (/net/…), the disk copy of the save
// (/save) and hero codes (/save/share). The build sets window.ZCH_STATIC, and then those features say so kindly instead of
// failing. With the home server (python tools/serve.py) everything works as always; without the flag this file does nothing.
// (2026-11-19: with a game server known, co-op and hero codes work there: the public server the build names in
// window.ZCH_SERVER (the user's website), or a GAME SERVER set in SETTINGS. The disk copy of the save stays off: it is per PC.)
// (2026-11-20) a free public server sleeps when nobody has called for a while and takes up to a minute to wake: the game
// pokes it as soon as it loads, so it is awake by the time you open co-op, the market or hero codes
if (typeof srvBase === 'function' && /^https:/i.test(srvBase())) { try { fetch(srvUrl('health'), { cache: 'no-store' }).catch(() => {}); } catch (e) {} }
if (window.ZCH_STATIC) {
  const why = 'needs a game server (SETTINGS > GAME SERVER)';
  const srv = () => typeof srvBase === 'function' && !!srvBase();
  diskSave = () => {};
  { const hc = hubChoose; hubChoose = (game, id) => { if (id === 'online' && !srv()) { game.toast(`Online co-op ${why}`, '#ffd27a'); return; } return hc(game, id); }; }
  { const sh = setSendHero, gh = setGetHero;
    setSendHero = () => (srv() ? sh() : GAME.toast(`Sending a hero ${why}`, '#ffd27a'));
    setGetHero = () => (srv() ? gh() : GAME.toast(`Getting a hero ${why}`, '#ffd27a')); }
}

;
// ==== js/appupdate.js ====
'use strict';
// UPDATE READY (2026-11-20; the user picked "update notice"): the phone app is installed by hand from the website, so it never
// learns that a newer APK is out. When the app opens it reads the website's version.json (tools/build_site.py: the build tag the
// newest APK was made from) and, if that is newer than its own window.ZCH_BUILD (tools/build_release.py), shows one calm card
// in the title screen's top-right corner: DOWNLOAD downloads and opens the installer (ZenInstall), or in an older app opens the APK in the phone's browser,
// LATER hides it until an even newer one comes out. Only in the phone app: the website's game is always the newest already.
const APPUP = { later: 'zch_update_later', css: 'position:fixed;right:max(12px, env(safe-area-inset-right));top:max(10px, env(safe-area-inset-top));z-index:9;' +
  'display:flex;align-items:center;gap:10px;padding:10px 12px 10px 16px;border-radius:12px;border:1.5px solid #d8a850;background:rgba(18,12,8,0.94);' +
  'box-shadow:0 4px 18px rgba(0,0,0,0.55);font:600 14px "Fredoka","Trebuchet MS",system-ui,sans-serif;color:#fff4d8;max-width:calc(100vw - 32px);' +
  'transition:opacity 0.6s ease;opacity:0;' };
const appIsNative = () => !!(window.Capacitor && typeof Capacitor.isNativePlatform === 'function' && Capacitor.isNativePlatform());
// is build tag a newer than b? Tags are VERSION-YYYYMMDDhhmmss, so the time part orders them (a version alone counts as oldest)
function appBuildNewer(a, b) {
  const t = s => { const m = /-(\d{14})$/.exec(String(s || '')); return m ? m[1] : '0'; };
  return t(a) > t(b);
}
function appUpdateCard(info) {
  if (document.getElementById('appUpdate')) return;
  const box = document.createElement('div'); box.id = 'appUpdate'; box.style.cssText = APPUP.css;
  // E17 (2026-11-27): on mobile data the card says so, so the size is weighed before DOWNLOAD (the APK only downloads on a tap)
  let metered = false; try { const c = navigator.connection; metered = !!c && (c.type === 'cellular' || c.saveData === true || /^(slow-2g|2g|3g)$/.test(c.effectiveType || '')); } catch (e) {}
  const msg = document.createElement('span'); msg.textContent = `New version ready${info.mb ? ` · ${info.mb} MB` : ''}${metered ? ' · on mobile data' : ''}`; msg.style.whiteSpace = 'nowrap';
  const btn = (txt, bg, fg) => { const b = document.createElement('button'); b.textContent = txt;
    b.style.cssText = `font:inherit;font-size:13px;padding:7px 12px;border-radius:9px;border:1px solid #d8a850;background:${bg};color:${fg};cursor:pointer;white-space:nowrap;`; return b; };
  const get = btn('DOWNLOAD', '#6a4a1a', '#ffe9a8'), later = btn('Later', 'transparent', '#c9c1a8');
  const close = () => { box.style.opacity = '0'; setTimeout(() => box.remove(), 650); };
  // (2026-11-28, ONE-TAP UPDATE: an app with the ZenInstall plugin, ZenInstallPlugin.java, downloads the APK itself and opens
  // Android's install screen, so the player only taps Install; the first time Android asks once to allow installs from the game.
  // An older app without the plugin opens the download in the phone's browser, as before.)
  get.addEventListener('click', async e => {
    e.stopPropagation(); if (get.disabled) return;
    const url = window.ZCH_SITE + (info.apk || 'zenonia-card-hunters.apk');
    const C = window.Capacitor, P = C && typeof C.isPluginAvailable === 'function' && C.isPluginAvailable('ZenInstall') && C.Plugins && C.Plugins.ZenInstall;
    if (!P) { location.href = url; close(); return; }
    get.disabled = true; get.style.opacity = '0.6'; msg.textContent = 'Downloading the new version…';
    let h = null; try { h = await P.addListener('progress', d => { if (d && d.total > 0) msg.textContent = `Downloading… ${Math.floor(100 * d.got / d.total)}%`; }); } catch (er) {}
    try {
      const r = await P.install({ url });
      if (r && r.needsPermission) { msg.textContent = 'Allow installs from Zenonia, then tap INSTALL'; get.textContent = 'INSTALL'; get.disabled = false; get.style.opacity = '1'; }
      else { msg.textContent = 'Tap Install on the next screen'; setTimeout(close, 4000); }
    } catch (er) { msg.textContent = 'Download failed: try again'; get.disabled = false; get.style.opacity = '1'; }
    finally { try { if (h && h.remove) h.remove(); } catch (er) {} }
  });
  later.addEventListener('click', e => { e.stopPropagation(); try { localStorage.setItem(APPUP.later, info.apk_build); } catch (er) {} close(); });
  for (const el of [box, get, later]) el.addEventListener('pointerdown', e => e.stopPropagation());   // (a tap on the card is not a tap on the game)
  box.append(msg, get, later); document.body.appendChild(box);
  setTimeout(() => { box.style.opacity = '1'; }, 30);
  // only on the title screen: once you are playing it steps aside (it comes back the next time the app opens)
  const watch = setInterval(() => { const G = window.GAME; if (G && G.scene && G.scene !== 'title') { clearInterval(watch); close(); } }, 1000);
}
async function appUpdateCheck(force) {
  if (!force && !appIsNative()) return null;
  if (!window.ZCH_SITE || !window.ZCH_BUILD) return null;
  let info = null;
  try { info = await (await fetch(`${window.ZCH_SITE}version.json?t=${Date.now()}`, { cache: 'no-store' })).json(); } catch (e) { return null; }
  if (!info || !info.apk_build || !appBuildNewer(info.apk_build, window.ZCH_APK_BUILD || window.ZCH_BUILD)) return info;   // (ZCH_APK_BUILD: the app's own build, when boot.js runs the website's newer game)
  let later = null; try { later = localStorage.getItem(APPUP.later); } catch (e) {}
  if (later === info.apk_build && !force) return info;
  appUpdateCard(info);
  return info;
}
setTimeout(() => appUpdateCheck(false), 4000);   // (after the title screen is up; a slow or missing answer just means no card)

;
// ==== js/cloudsave.js ====
'use strict';
// ONLINE BACKUP (2026-11-20; the user said "next" after the update notice, the third thing on the list of what the game was missing).
// On the website and in the phone app the hero lives only on that one device, so clearing the browser or losing the phone
// lost them. Now the game keeps a copy on the public game server (tools/serve.py /cloud/save) under this device's private
// BACKUP CODE (16 letters, made once and kept in localStorage): at most every 5 minutes while you play, at once on Save & Exit,
// and when the app goes to the background. Esc ▸ SETTINGS ▸ ONLINE BACKUP shows the code (keep it somewhere safe); typing
// another code there brings that hero to this device (the hero here is kept as a local backup first) and this device then
// carries on backing up under that code. Only with a public game server (window.ZCH_STATIC + srvBase): on the home PC the
// disk copy in saves/ already does this job.
// J4: each hero slot has its own backup code (slot 1 keeps zch_cloud_key; slot 2 zch_cloud_key_s2...), so heroes never overwrite each other online
const CLOUDSAVE = { key: saveSlotTag('zch_cloud_key'), last: saveSlotTag('zch_cloud_last'), every: 300000, abc: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' };
const cloudOn = () => !!(window.ZCH_STATIC && typeof srvBase === 'function' && srvBase());
const cloudFmt = c => String(c || '').replace(/(.{4})(?=.)/g, '$1-');   // ABCD-EFGH-JKLM-NPQR
function cloudKey() {
  let k = null; try { k = localStorage.getItem(CLOUDSAVE.key); } catch (e) {}
  if (k && /^[A-Z2-9]{16}$/.test(k)) return k;
  const r = new Uint32Array(16); crypto.getRandomValues(r);
  k = Array.from(r, n => CLOUDSAVE.abc[n % CLOUDSAVE.abc.length]).join('');   // (32 letters: 2^32 divides evenly, so every letter is as likely)
  try { localStorage.setItem(CLOUDSAVE.key, k); } catch (e) {}
  return k;
}
const cloudLast = () => { try { return JSON.parse(localStorage.getItem(CLOUDSAVE.last) || 'null'); } catch (e) { return null; } };
let cloudSent = '', cloudAt = 0, cloudBusy = false;
// send the hero now (keepalive: still goes out while the app is being put away); quiet unless asked to report
function cloudBackup(pr, report, keepalive) {
  if (!cloudOn() || !sfOk(pr) || cloudBusy) return;
  // (D5: the compact saved form, core.js saveJson)
  const body = saveJson(pr); if (body === cloudSent && !report) return;
  cloudBusy = true; cloudAt = Date.now();
  fetch(srvUrl('cloud/save?k=' + cloudKey()), { method: 'POST', body, keepalive: !!keepalive && body.length < 60000 })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(j => { cloudSent = body; try { localStorage.setItem(CLOUDSAVE.last, JSON.stringify({ at: j.at || Date.now(), lv: pr.lv, name: (pr.look && pr.look.name) || 'Hero' })); } catch (e) {}
      if (report) GAME.toast(`Backed up online: ${(pr.look && pr.look.name) || 'your hero'}, Lv ${pr.lv}`, '#8fffb0'); })
    .catch(() => { if (report) GAME.toast('Could not reach the game server for the backup', '#ff8a8a'); })
    .finally(() => { cloudBusy = false; });
}
// every save may send one (at most every 5 minutes); Save & Exit and going to the background send one at once
{ const sg = saveGame; saveGame = s => { sg(s); try { if (Date.now() - cloudAt > CLOUDSAVE.every) cloudBackup(s); } catch (e) {} }; }
{ const bt = game.backToTitle; game.backToTitle = function (...a) { try { cloudBackup(this.saved || this.profile, false, true); } catch (e) {} return bt.apply(this, a); }; }
addEventListener('visibilitychange', () => { if (document.hidden && window.GAME && GAME.profile) try { cloudBackup(GAME.profile, false, true); } catch (e) {} });
function cloudRow() {
  if (!cloudOn()) return GAME.toast('Online backup is for the website and the phone app: here, your hero is already kept on this PC (saves folder)', '#ffd27a');
  const mine = cloudKey(), pr = GAME.profile || GAME.saved;
  const typed = prompt(`Your hero is backed up online under this BACKUP CODE. Keep it somewhere safe (write it down or copy it).\n\n` +
    `To bring a hero here from another device, type that device's code instead and press OK.`, cloudFmt(mine));
  if (typed == null) return;
  const code = typed.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!code || code === mine) { if (sfOk(pr)) cloudBackup(pr, true); else GAME.toast('No hero to back up yet', '#c9c1a8'); return; }
  if (!/^[A-Z2-9]{16}$/.test(code)) return GAME.toast('A backup code is 16 letters and numbers, like ABCD-EFGH-JKLM-NPQR', '#ff8a8a');
  fetch(srvUrl('cloud/save?k=' + code)).then(r => (r.ok ? r.json() : null)).then(p => {
    if (!sfOk(p)) return GAME.toast('No backup found for that code', '#ff8a8a');
    const before = GAME.save;
    sfUse(p, 'online backup');
    if (GAME.save !== before) { try { localStorage.setItem(CLOUDSAVE.key, code); localStorage.removeItem(CLOUDSAVE.last); } catch (e) {} }   // (sfUse switched saving off: the hero is coming, so this device now backs up under that code)
  }).catch(() => GAME.toast('Could not reach the game server', '#ff8a8a'));
}
{ const i = SET_ROWS.findIndex(r => r.id === 'backup');
  SET_ROWS.splice(i < 0 ? SET_ROWS.length : i + 1, 0, { id: 'cloud', name: 'ONLINE BACKUP', steps: null,
    label: () => { if (!cloudOn()) return 'Website and phone app'; const L = cloudLast(); return L ? `Lv ${L.lv} · ${sfAgo(L.at)}  (code)` : 'Not yet  (code)'; }, act: () => cloudRow() }); }

;
// ==== js/feedback.js ====
'use strict';
// FEEDBACK (2026-11-20; the user picked "Feedback button"). Esc ▸ SETTINGS ▸ FEEDBACK copies a short line about this game
// (version and build, website / phone app / PC, the hero's class and level, the screen size) and opens the community Discord,
// where it can be pasted under a bug report or an idea, so whoever reads it knows which game it came from. The invite comes
// from tools/site_config.json: built into the website and the app (window.ZCH_DISCORD, tools/build_release.py), read from
// the file when the game runs from the PC's own server. No personal details are in the line.
const FEEDBACK = { cfg: 'tools/site_config.json' };
let feedbackUrl = window.ZCH_DISCORD || null;
if (!feedbackUrl && !window.ZCH_STATIC) {   // (the PC's own server serves the tools folder)
  fetch(FEEDBACK.cfg, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(c => {
    const d = c && String(c.discord || '').trim(); if (/^https:\/\/(discord\.gg|discord\.com\/invite)\/[A-Za-z0-9-]+$/.test(d)) feedbackUrl = d;
  }).catch(() => {});
}
function feedbackInfo() {
  const pr = (window.GAME && (GAME.profile || GAME.saved)) || null;
  const where = typeof appIsNative === 'function' && appIsNative() ? 'phone app' : window.ZCH_STATIC ? 'website' : 'PC';
  const hero = pr && CLASSES[pr.cls] ? `${CLASSES[pr.cls].name} Lv ${pr.lv || 1}` : 'no hero yet';
  return `Zenonia Card Hunters v${typeof GAME_VERSION !== 'undefined' ? GAME_VERSION : '?'}${window.ZCH_BUILD ? ' (build ' + window.ZCH_BUILD.split('-').pop() + ')' : ''} · ${where} · ${hero} · screen ${innerWidth}x${innerHeight}`;
}
function feedbackOpen() {
  const G = window.GAME, info = feedbackInfo();
  if (!feedbackUrl) { if (G) G.toast('No community link is set up yet (tools/site_config.json "discord")', '#ffd27a'); return; }
  const go = copied => {
    if (G) G.toast(copied ? 'Game info copied: paste it in your message on the Discord' : `Mention this in your message: ${info}`, '#9fd8ff');
    if (typeof appIsNative === 'function' && appIsNative()) location.href = feedbackUrl;   // (the app hands an outside address to the phone's browser)
    else { const w = window.open(feedbackUrl, '_blank', 'noopener'); if (!w) location.href = feedbackUrl; }
  };
  try { navigator.clipboard.writeText(info).then(() => go(true), () => go(false)); } catch (e) { go(false); }
}
{ const i = SET_ROWS.findIndex(r => r.id === 'credits');
  SET_ROWS.splice(i < 0 ? SET_ROWS.length : i, 0, { id: 'feedback', name: 'FEEDBACK', steps: null,
    label: () => (feedbackUrl ? 'Bugs and ideas: Discord' : 'Not set up'), act: () => feedbackOpen() }); }

;
// ==== js/playcount.js ====
'use strict';
// PLAYER COUNT (2026-11-20; the user: "next", the last idea on the list): so the user can see whether anyone plays. The website's
// game and the phone app say hello to the public game server once each time they start (tools/serve.py /stats/hello), with a
// random id made on this device and kept in localStorage: not the hero, not the save, nothing about the player. The server only
// counts different ids per day (/stats shows the totals). Not on the PC's own server.
const PLAYCOUNT = { key: 'zch_device', delay: 8000, beat: 240000 };
setTimeout(() => {
  try {
    if (!window.ZCH_STATIC || typeof srvBase !== 'function' || !/^https:/i.test(srvBase())) return;
    if (navigator.webdriver) return;   // (an automated browser, like tools/smoke_test.js, is not a player)
    let d = null; try { d = localStorage.getItem(PLAYCOUNT.key); } catch (e) {}
    if (!d || !/^[A-Za-z0-9]{12,40}$/.test(d)) {
      const r = new Uint32Array(4); crypto.getRandomValues(r); d = Array.from(r, n => n.toString(36).padStart(7, '0')).join('').slice(0, 24);
      try { localStorage.setItem(PLAYCOUNT.key, d); } catch (e) {}
    }
    const p = typeof appIsNative === 'function' && appIsNative() ? 'app' : 'web';
    fetch(srvUrl(`stats/hello?d=${d}&p=${p}`), { method: 'POST' }).catch(() => {});
    // (2026-11-28) PLAYING NOW on the website: every 4 minutes while the game is in view, a beat keeps this device counted
    // (tools/serve.py /stats/beat; a hidden or closed game drops out after 10 minutes)
    setInterval(() => { if (document.visibilityState === 'visible') fetch(srvUrl(`stats/beat?d=${d}`), { method: 'POST' }).catch(() => {}); }, PLAYCOUNT.beat);
  } catch (e) {}
}, PLAYCOUNT.delay);

;
// ==== js/fpsmeter.js ====
'use strict';
// FRAME-RATE METER for testing on a phone (2026-11-08): open the game with ?fps=1 at the end of the address and a small box in
// the top-left corner shows frames per second, the slowest frame in the last 5 seconds, and how many hitches (frames over
// 50 ms) there were in the last 30 seconds. Without ?fps=1 nothing is added. It times the browser's own frames, so it shows
// what the player feels.
if (/[?&]fps=1/.test(location.search)) {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:max(4px, env(safe-area-inset-left));top:max(4px, env(safe-area-inset-top));z-index:20;padding:3px 6px;border-radius:5px;background:rgba(20,12,8,0.78);color:#ffe9a8;font:600 11px/1.3 monospace;pointer-events:none;white-space:pre';
  const add = () => document.body.appendChild(box); if (document.body) add(); else addEventListener('DOMContentLoaded', add);
  const gaps = []; let last = 0, shown = 0;
  (function tick(t) {
    requestAnimationFrame(tick);
    if (last) { gaps.push([t, t - last]); while (gaps.length && t - gaps[0][0] > 30000) gaps.shift(); }
    last = t;
    if (t - shown < 500) return; shown = t;
    const s1 = gaps.filter(g => t - g[0] <= 1000), s5 = gaps.filter(g => t - g[0] <= 5000);
    const fps = s1.length, worst = Math.round(Math.max(0, ...s5.map(g => g[1]))), hitches = gaps.filter(g => g[1] > 50).length;
    const mem = performance.memory ? `  ${Math.round(performance.memory.usedJSHeapSize / 1048576)} MB` : '';
    box.textContent = `${fps} fps  worst ${worst} ms\nhitches (30 s): ${hitches}${mem}`;
    box.style.color = fps >= 50 && worst < 60 ? '#9fe8a8' : fps >= 30 ? '#ffe9a8' : '#ff9a8a';
  })(performance.now());
}

;
// ==== js/deckcursor.js ====
'use strict';
// A KEYBOARD / GAMEPAD CURSOR ON THE SPELL DECK PAGE (2026-11-08): the page was built for the mouse (the card "pointed at" was the
// one under the pointer), so with keys or a controller nothing seemed to move. Now ← → pick a card in the strip (it scrolls to
// follow), and that card is the one Enter (details), Q/E/R (put on a spell key) and X (take out) act on. A gold frame shows it.
// Moving the mouse hands control back to the pointer.
const DECK_KC = { lastMx: -1, lastMy: -1 };
{
  const ud = updateDeckTab;
  updateDeckTab = (game, m) => {
    const pr = game.profile;
    if (mouse.x !== DECK_KC.lastMx || mouse.y !== DECK_KC.lastMy) { if (DECK_KC.lastMx >= 0) m.kcOn = false; DECK_KC.lastMx = mouse.x; DECK_KC.lastMy = mouse.y; }
    const list = tfList(pr, m), vis = tfVisible();
    if (list.length && hit('ArrowLeft', 'ArrowRight', 'KeyA')) {
      const d = hit('ArrowLeft', 'KeyA') ? -1 : 1;
      m.kc = m.kcOn ? Math.max(0, Math.min(list.length - 1, (m.kc || 0) + d)) : Math.max(0, Math.min(list.length - 1, m.sx || 0));
      m.kcOn = true;
      m.sx = Math.max(0, Math.min(Math.max(0, list.length - vis), m.kc < (m.sx || 0) ? m.kc : m.kc >= (m.sx || 0) + vis ? m.kc - vis + 1 : (m.sx || 0)));
      consume('ArrowLeft', 'ArrowRight', 'KeyA');   // (the page's own ←/→ scrolled the strip; the cursor does that now)
    }
    if (m.kcOn) m.kc = Math.max(0, Math.min(list.length - 1, m.kc || 0));
    return ud(game, m);
  };
  const th = tfHovered;
  tfHovered = (pr, m) => { const h = th(pr, m); if (h || !m.kcOn) return h; const st = tfList(pr, m)[m.kc || 0]; return st ? st.c : null; };
  const dd = drawDeckPage;
  drawDeckPage = function (game, m, now) {
    const r = dd.apply(this, arguments);
    if (m.kcOn) { const i = (m.kc || 0) - (m.sx || 0); if (i >= 0 && i < tfVisible()) { const P = tfScrollPos(i), SC = TF.scroll, k = 0.6 + 0.4 * Math.sin(now / 180);
      ctx.save(); ctx.strokeStyle = `rgba(255,216,96,${k})`; ctx.lineWidth = 2; rrect(ctx, P.x - 2, P.y - 2, SC.cw + 4, SC.ch + 4, 4); ctx.stroke(); ctx.restore(); } }
    return r;
  };
}

;
// ==== js/bigsummon.js ====
'use strict';
// BIG SUMMONS AND CARD SOULS (2026-11-13, the user's list: "add 100 & 1000 summons" and "other currency: using cards, convert
// them to souls or something; give a reason to hunt more cards").
//   ×100          (and ×1000 until 2026-11-18, "1000 might be too much"): a token on the console beside ×10 (gacha.js GBTN; key 2).
//                 Every ten cards still hold one B or better. The reveal shows the ten best, with a count of every rank across the
//                 top, then Enter pages through all of them. Cards past your bag's limit (CARD_BAG_MAX) wait in Storage at home, as before.
//   SOULS         the panel on the left of the console. MELT SPARES turns spare cards into Souls by rank (F 1, E 2, D 4 … A 30);
//                 BUY COIN trades SOUL.coin Souls for one summon coin. So every card you hunt is worth something.
//                 What counts as a spare: a copy of a card you already hold a better (or equal) copy of, rank A or lower, and
//                 never a card in your deck, on a spell key, in a loadout, locked, the fusion or a fused card. Melting asks
//                 twice: the first press says how many and for how much.
const SOUL = { per: [1, 2, 4, 8, 15, 30, 60, 120, 250, 500], maxTier: 5, coin: 40, autoMax: 2 };   // (autoMax: auto-melt takes ranks F, E and D only)
const PITY = { n: 100, tier: 6 };   // an S (tier 6) or better within every 100 cards
// G9 (batch 5, 2026-11-27): a second ceiling for SS. pr.pitySS counts the cards since the last SS or better (0 for older saves);
// the card that reaches PITY_SS.n is rolled again at the same odds until it is SS or better. The usual odds are otherwise unchanged.
const PITY_SS = { n: 100, tier: 7 };
const MILE = { s: 300, ss: 600 };   // miles for a card of your choice at S, or at SS
// the Souls panel, dressed as part of the machine (2026-11-18, the user: "the ribbons doesnt match the casino feel"): a gold-framed plate like
// CREDITS with a green LED counter, and two lit glass dome buttons (cabinet.js cabDome) for MELT and COIN; the rects are where they click
const SOUL_BTN = { melt: { x: 22, y: 316, w: 40, h: 34, cx: 42, cy: 328, col: '#5ae0a8', key: 'KeyM' }, coin: { x: 70, y: 316, w: 40, h: 34, cx: 90, cy: 328, col: '#ffc21f', key: 'KeyB' } };
const overBox = B => mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
// every card id the save points at outside the card lists themselves (deck, spell keys, loadouts, locks, the fusion…)
// (2026-12-13, the user: "cards i still have in inventory still arnt being sold": lists that only remember what you have SEEN are not use.
// pr.invKnown, invextras.js's NEW-dot list, holds every card you have looked at, so every card looked kept and auto-sell's SELL BAG,
// MELT SPARES, SELL CARDS, the market and engraving found no spares. glog is the activity log's text; funnel, 2026-12-27, remembers a new hero's first cards.)
const SOUL_NOT_USE = new Set(['cards', 'storage', 'invKnown', 'glog', 'funnel']);
function soulKeptUids(pr) {
  const rest = {}; for (const k in pr) if (!SOUL_NOT_USE.has(k)) rest[k] = pr[k];
  return new Set(JSON.stringify(rest).match(/u[0-9a-z]{4,}/g) || []);
}
function soulSpares(pr) {
  const kept = soulKeptUids(pr), all = [...(pr.cards || []), ...((pr.storage && pr.storage.cards) || [])];
  const best = {}; for (const c of all) if (!best[c.sp] || c.tier > best[c.sp].tier) best[c.sp] = c;   // (the best copy of each card always stays)
  return all.filter(c => !c.fusion && !c.fused && c.tier <= SOUL.maxTier && best[c.sp] !== c && !kept.has(c.uid));
}
function soulMelt(game, m) {
  const pr = game.profile, list = soulSpares(pr), v = list.reduce((s, c) => s + SOUL.per[c.tier], 0);
  if (!list.length) { game.toast('No spares to melt: every card is your best copy, or in use', '#c8b8e8'); m.meltAsk = 0; return; }
  // J3: when rank A or higher spares are in the batch, one clear panel names them (confirmask.js); YES arms the old ask and goes on
  const rare = typeof zAskRare === 'function' ? list.filter(zAskRare) : [];
  if (rare.length && (!m.meltAsk || performance.now() - m.meltAsk > 4000)) {
    const names = rare.slice(0, 2).map(c => `${cardName(c)} (${RANKS[c.tier]})`).join(', ') + (rare.length > 2 ? ` and ${rare.length - 2} more` : '');
    zAsk({ title: 'MELT THESE SPARES?', name: `${list.length} spare card${list.length > 1 ? 's' : ''} into ${v} Souls`, nameCol: '#7ad8b0', lines: [`Rank A and up among them: ${names}.`, 'Your best copy of each card stays. Melted cards do not come back.'], yes: 'MELT', no: 'KEEP', col: '#7ad8b0',
      onYes: () => { m.meltAsk = performance.now(); soulMelt(game, m); } });
    return;
  }
  if (!m.meltAsk || performance.now() - m.meltAsk > 4000) { m.meltAsk = performance.now(); game.toast(`Melt ${list.length} spare card${list.length > 1 ? 's' : ''} into ${v} Souls? Press MELT again`, '#7ad8b0'); return; }
  const gone = new Set(list.map(c => c.uid));
  pr.cards = pr.cards.filter(c => !gone.has(c.uid)); if (pr.storage && pr.storage.cards) pr.storage.cards = pr.storage.cards.filter(c => !gone.has(c.uid));
  pr.souls = (pr.souls || 0) + v; m.meltAsk = 0; m.soulFx = performance.now();
  game.toast(`+${v} Souls (${list.length} spares melted)`, '#7ad8b0'); game.save();
}
function soulBuyCoin(game) {
  const pr = game.profile;
  if ((pr.souls || 0) < SOUL.coin) { game.toast(`A coin costs ${SOUL.coin} Souls (you have ${pr.souls || 0})`, '#ff8a8a'); return; }
  pr.souls -= SOUL.coin; pr.coins = (pr.coins || 0) + 1; game.toast('+1 summon coin', '#ffd23f'); game.save();
}
// the summon itself: as before, but the B-or-better promise holds for every ten, and a big summon keeps a tally
summon = function (game, m, n) {
  const pr = game.profile;
  if ((pr.coins || 0) < n) { game.toast(`Not enough coins (${pr.coins || 0}/${n})`, '#ff8a8a'); return; }
  pr.coins -= n;
  const rolls = Array.from({ length: n }, gachaRoll);
  for (let s = 0; s + GACHA_FLOOR.n <= n; s += GACHA_FLOOR.n) {
    const blk = rolls.slice(s, s + GACHA_FLOOR.n); if (blk.some(c => c.tier >= GACHA_FLOOR.tier)) continue;
    let c = rolls[s + GACHA_FLOOR.n - 1]; for (let k = 0; k < 200 && c.tier < GACHA_FLOOR.tier; k++) c = gachaRoll(); rolls[s + GACHA_FLOOR.n - 1] = c;
  }
  // THE CEILING (2026-11-18, the user said "lets begin" to: a ceiling, mileage, auto-melt): an S or better comes within every PITY.n
  // cards. pr.pity counts the cards since the last one; the card that reaches PITY.n is rolled again (at the same odds) until it is one.
  pr.pity = pr.pity || 0; m.pityHit = 0;
  pr.pitySS = pr.pitySS || 0; m.pitySSHit = 0;
  for (let i = 0; i < rolls.length; i++) {
    pr.pity++; pr.pitySS++;
    // G9: the SS ceiling first (an SS also counts as an S for the S ceiling below)
    if (rolls[i].tier < PITY_SS.tier && pr.pitySS >= PITY_SS.n) { let c = rolls[i]; for (let k = 0; k < 20000 && c.tier < PITY_SS.tier; k++) c = gachaRoll(); if (c.tier >= PITY_SS.tier) { rolls[i] = c; m.pitySSHit++; } }
    if (rolls[i].tier >= PITY_SS.tier) pr.pitySS = 0;
    if (rolls[i].tier >= PITY.tier) { pr.pity = 0; continue; }
    if (pr.pity >= PITY.n) { let c = rolls[i]; for (let k = 0; k < 2000 && c.tier < PITY.tier; k++) c = gachaRoll(); rolls[i] = c; pr.pity = 0; m.pityHit++; if (c.tier >= PITY_SS.tier) pr.pitySS = 0; }
  }
  pr.miles = (pr.miles || 0) + n;   // MILEAGE: a mile a card (traded for a card of your choice: MILE)
  // AUTO-MELT (pr.autoMelt, the AUTO switch on the Souls plate): a new card of rank D or lower that you already hold as well or better
  // (bag or Storage, or earlier in this same summon) melts straight into Souls instead of filling your bag
  const have = {}; for (const c of [...pr.cards, ...((pr.storage && pr.storage.cards) || [])]) if (!c.fusion) have[c.sp] = Math.max(have[c.sp] ?? -1, c.tier);
  let toBag = 0, toStore = 0; m.melted = 0; m.meltSouls = 0;
  for (const c of rolls) {
    if (pr.autoMelt && c.tier <= SOUL.autoMax && (have[c.sp] ?? -1) >= c.tier) { c.melted = true; m.melted++; m.meltSouls += SOUL.per[c.tier]; continue; }
    have[c.sp] = Math.max(have[c.sp] ?? -1, c.tier);
    if (pr.cards.length < CARD_BAG_MAX) { pr.cards.push(c); toBag++; if (pr.deck.length < deckMax(pr)) pr.deck.push(c.uid); }
    else { pr.storage = pr.storage || { cards: [], gear: [] }; pr.storage.cards.push(c); toStore++; }
  }
  if (m.meltSouls) { pr.souls = (pr.souls || 0) + m.meltSouls; m.soulFx = performance.now(); }
  if (m.pitySSHit) game.toast(`The SS ceiling: ${m.pitySSHit > 1 ? m.pitySSHit + ' guaranteed SS cards' : 'a guaranteed SS card'}!`, '#ffe9a8');
  if (m.pityHit) game.toast(`The ceiling: ${m.pityHit > 1 ? m.pityHit + ' guaranteed S cards' : 'a guaranteed S card'}!`, '#ffd860');
  if (m.melted && n <= 10) game.toast(`Auto-melt: ${m.melted} spare${m.melted > 1 ? 's' : ''} → +${m.meltSouls} Souls`, '#7ad8b0');
  // (a big summon also keeps every card it made, strongest first, for the ALL CARDS pages after the reveal)
  m.all = n > 10 ? rolls.slice().sort((a, b) => b.tier - a.tier || String(cardName(a)).localeCompare(String(cardName(b)))) : null; m.allView = null; m.toBag = toBag; m.toStore = toStore;
  m.tally = n > 10 ? RANKS.map((_, t) => rolls.filter(c => c.tier === t).length) : null; m.bigN = n > 10 ? n : 0;
  m.results = n > 10 ? rolls.slice().sort((a, b) => b.tier - a.tier).slice(0, 10) : rolls;
  m.t = 0; m.best = Math.max(...m.results.map(c => c.tier)); pachinkoStart(m);
  pr.pulls = (pr.pulls || 0) + n; pr.pullBest = Math.max(pr.pullBest == null ? -1 : pr.pullBest, m.best);
  if (n > 10 && pr.cards.length >= CARD_BAG_MAX) game.toast('Your card bag is full: the rest wait in Storage at home', '#c8b8e8');
  game.save();
};
// a ribbon like the summon tokens' (casino.js summonToken), as a button
// C9 (2026-11-27): shrineRibbon() removed here, it was never called.
{
  const ug = updateGacha;
  updateGacha = (game, m, dt) => {
    // ALL CARDS (2026-11-18, the user: "only 10 cards showed up for the 1000 card summon"): the reveal shows the ten best; the press that
    // used to leave opens every card of the summon instead, 40 a page (← → or Q / E, the wheel, or a click on either half), Enter / Esc done
    if (m.mileView) { mileUpdate(game, m); return; }
    if (m.allView) {
      const V = m.allView, pages = Math.max(1, Math.ceil(m.all.length / ALLV.per)), k = navInput();
      if (hit('ArrowRight', 'KeyD', 'KeyE') || (mouse.wheel > 0)) V.page = Math.min(pages - 1, V.page + 1);
      if (hit('ArrowLeft', 'KeyA', 'KeyQ') || (mouse.wheel < 0)) V.page = Math.max(0, V.page - 1);
      mouse.wheel = 0;
      if (mouse.click) { if (mouse.y > VH - 26) { m.allView = null; m.results = null; } else V.page = mouse.x > VW / 2 ? Math.min(pages - 1, V.page + 1) : Math.max(0, V.page - 1); mouse.click = false; return; }
      if (k.ok || k.back || hit('Escape', 'Enter', 'Space')) { m.allView = null; m.results = null; }
      return;
    }
    if (m.results && m.all && m.t > 300) {
      const done = m.t > m.intro + REVEAL.flipAt + m.results.length * REVEAL.flipEach + 500;
      if (done && (hit('Enter', 'Space', 'KeyJ', 'KeyF') || mouse.click)) { m.allView = { page: 0 }; mouse.click = false; return; }
    }
    if (!m.results && !hit('Escape')) {
      const pr = game.profile;
      // (x100 / x1000 are tokens on the console now, beside x10: gacha.js GBTN)
      if (hit(SOUL_BTN.melt.key) || clicked(SOUL_BTN.melt.x, SOUL_BTN.melt.y, SOUL_BTN.melt.w, SOUL_BTN.melt.h)) { soulMelt(game, m); mouse.click = false; return; }
      if (hit(SOUL_BTN.coin.key) || clicked(SOUL_BTN.coin.x, SOUL_BTN.coin.y, SOUL_BTN.coin.w, SOUL_BTN.coin.h)) { soulBuyCoin(game); mouse.click = false; return; }
      if (hit('KeyU') || clicked(SOUL_AUTO.x, SOUL_AUTO.y, SOUL_AUTO.w, SOUL_AUTO.h)) { pr.autoMelt = !pr.autoMelt; game.toast(pr.autoMelt ? 'Auto-melt on: spare F-D cards you already hold turn into Souls as you summon' : 'Auto-melt off: every card is kept', '#7ad8b0'); game.save(); mouse.click = false; return; }
      if (hit('KeyT') || clicked(MILE_BTN.x, MILE_BTN.y, MILE_BTN.w, MILE_BTN.h)) { mouse.click = false; if ((pr.miles || 0) < MILE.s) game.toast(`A card of your choice at ${MILE.s} miles (you have ${pr.miles || 0}) · a mile for every card summoned`, '#d8b8ff'); else if (!mileList(pr).length) game.toast('Hold a card first: the trade is for a card you have', '#d8b8ff'); else m.mileView = { cur: 0, scroll: 0, ss: false }; return; }
      void pr;
    }
    return ug(game, m, dt);
  };
  const dg = drawGacha;
  drawGacha = (game, m, now) => {
    const r = dg(game, m, now), pr = game.profile;
    if (m.mileView) { drawMileView(game, m, now); return r; }
    if (m.allView) { drawAllCards(m, now); return r; }
    if (m.results) {   // a big summon: the count of every rank over the ten best
      if (m.tally && m.t >= m.intro) {
        const parts = []; for (let t = 9; t >= 0; t--) if (m.tally[t]) parts.push(`${RANKS[t]} ×${m.tally[t]}`);
        ctx.fillStyle = 'rgba(16,6,22,0.82)'; rrect(ctx, 70, 6, VW - 140, 24, 6); ctx.fill(); ctx.strokeStyle = 'rgba(255,240,184,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, 70.5, 6.5, VW - 141, 23, 6); ctx.stroke();
        text(`×${m.bigN} SUMMON · the ten best below · Enter: see all ${m.bigN}${m.melted ? ` · ${m.melted} melted: +${m.meltSouls} Souls` : ''}`, VW / 2, 13, '#ffe9a8', 7); text(parts.join('  ·  '), VW / 2, 23, '#ffffff', 7);
      }
      return r;
    }
    const coins = pr.coins || 0;
    drawSoulPlate(pr, m, now); drawMilePlate(pr, now);
    return r;
  };
}

// THE ALL CARDS PAGES: every card of a big summon, strongest first, 40 to a page, with where they went
const ALLV = { per: 40, cols: 10, w: 50, h: 62, gx: 8, gy: 6, top: 42 };   // (four rows clear the lines at the foot)
function drawAllCards(m, now) {
  const V = m.allView, L = m.all, pages = Math.max(1, Math.ceil(L.length / ALLV.per)), x0 = (VW - (ALLV.cols * (ALLV.w + ALLV.gx) - ALLV.gx)) / 2;
  ctx.fillStyle = 'rgba(10,4,16,0.94)'; ctx.fillRect(0, 0, VW, VH);
  goldTitle(`×${m.bigN} SUMMON · ALL ${L.length} CARDS`, VW / 2, 14, 12, now);
  const parts = []; for (let t = 9; t >= 0; t--) if (m.tally[t]) parts.push(`${RANKS[t]} ×${m.tally[t]}`);
  text(parts.join('  ·  '), VW / 2, 29, '#ffffff', 7);
  L.slice(V.page * ALLV.per, (V.page + 1) * ALLV.per).forEach((c, i) => {
    const x = x0 + (i % ALLV.cols) * (ALLV.w + ALLV.gx), y = ALLV.top + Math.floor(i / ALLV.cols) * (ALLV.h + ALLV.gy);
    try { drawTFCard(c, x, y, ALLV.w, ALLV.h, now, {}); } catch (e) { ctx.fillStyle = '#302040'; rrect(ctx, x, y, ALLV.w, ALLV.h, 3); ctx.fill(); }
  });
  if (m.melted) text(`${m.melted} spares melted into ${m.meltSouls} Souls (auto-melt)`, VW / 2, VH - 44, '#7ad8b0', 7);
  const where = m.toStore ? `${m.toBag} went to your bag · ${m.toStore} wait in Storage at home (your bag holds ${CARD_BAG_MAX})` : `all ${m.toBag} went to your bag`;
  text(where, VW / 2, VH - 34, '#bff0d8', 7);
  text(`Page ${V.page + 1} / ${pages}   ·   arrow keys or click a side: pages   ·   Enter / Esc: done`, VW / 2, VH - 16, '#e8dcff', 7);
}

function drawSoulPlate(pr, m, now) {
  const fx = 10, fy = 282, fw = 112, fh = 74, glow = m.soulFx && now - m.soulFx < 900 ? 1 - (now - m.soulFx) / 900 : 0;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 5 * RES; ctx.fillStyle = '#12061c'; rrect(ctx, fx, fy, fw, fh, 7); ctx.fill(); ctx.restore();
  const gg = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh); gg.addColorStop(0, '#fff0b8'); gg.addColorStop(0.5, '#c8861a'); gg.addColorStop(1, '#fff0b8'); ctx.strokeStyle = gg; ctx.lineWidth = 1.8; rrect(ctx, fx, fy, fw, fh, 7); ctx.stroke();
  text('SOULS', fx + fw / 2, fy + 7.5, '#ffe08a', 7);
  const x = fx + 8, y = fy + 13, w = 66, h = 18;   // the counter: the CREDITS LED, in soul green (the AUTO switch beside it)
  ctx.fillStyle = '#04120c'; rrect(ctx, x, y, w, h, 4); ctx.fill(); ctx.strokeStyle = `rgba(90,224,168,${0.45 + glow * 0.5})`; ctx.lineWidth = 1 + glow; rrect(ctx, x, y, w, h, 4); ctx.stroke();
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `13px ${FEVER.font}`; const v = String(pr.souls || 0).padStart(4, '0');
  ctx.fillStyle = 'rgba(90,224,168,0.12)'; ctx.fillText('8'.repeat(v.length), x + w / 2, y + h / 2 + 0.5); ctx.shadowColor = '#3affb0'; ctx.shadowBlur = (4 + glow * 6) * RES; ctx.fillStyle = '#6affc0'; ctx.fillText(v, x + w / 2, y + h / 2 + 0.5); ctx.restore();
  { const A = SOUL_AUTO, on = !!pr.autoMelt; ctx.fillStyle = on ? '#0a3a24' : '#1a1020'; rrect(ctx, A.x, A.y, A.w, A.h, 4); ctx.fill(); ctx.strokeStyle = on ? '#5ae0a8' : 'rgba(255,240,184,0.4)'; ctx.lineWidth = 1; rrect(ctx, A.x + 0.5, A.y + 0.5, A.w - 1, A.h - 1, 4); ctx.stroke();
    text('AUTO', A.x + A.w / 2, A.y + 6.5, on ? '#8affc8' : '#9a8aa8', 7); text(on ? 'ON' : 'OFF', A.x + A.w / 2, A.y + 14, on ? '#ffffff' : '#7a6a88', 7); }
  const ask = m.meltAsk && now - m.meltAsk < 4000;
  for (const [k, on, label] of [['melt', true, ask ? (Math.floor(now / 300) % 2 ? 'AGAIN?' : 'MELT?') : 'MELT (M)'], ['coin', (pr.souls || 0) >= SOUL.coin, `COIN ${SOUL.coin}✦`]]) {
    const B = SOUL_BTN[k]; cabDome(B.cx, B.cy, 13, 9, B.col, on, on && overBox(B), now);
    text(label, B.cx, B.cy + 18, on ? '#ffffff' : '#9a8aa8', 7);
  }
}

// ---- MILEAGE: the plate on the right of the console, and the page to pick a card
const SOUL_AUTO = { x: 86, y: 294, w: 28, h: 20 };   // (U, or a click: auto-melt on / off)
const MILE_BTN = { x: 528, y: 333, w: 96, h: 23, cx: 606, cy: 342 };   // (the dome and its label: either clicks)
function drawMilePlate(pr, now) {
  const fx = 514, fy = 282, fw = 116, fh = 74, miles = pr.miles || 0, ready = miles >= MILE.s;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 5 * RES; ctx.fillStyle = '#12061c'; rrect(ctx, fx, fy, fw, fh, 7); ctx.fill(); ctx.restore();
  const gg = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh); gg.addColorStop(0, '#fff0b8'); gg.addColorStop(0.5, '#c8861a'); gg.addColorStop(1, '#fff0b8'); ctx.strokeStyle = gg; ctx.lineWidth = 1.8; rrect(ctx, fx, fy, fw, fh, 7); ctx.stroke();
  text('MILEAGE', fx + fw / 2, fy + 7.5, '#ffe08a', 7);
  const x = fx + 8, y = fy + 12.5, w = fw - 16, h = 15.5;   // miles on a violet LED, a bar filling toward the next trade
  ctx.fillStyle = '#0e0418'; rrect(ctx, x, y, w, h, 4); ctx.fill();
  const goal = miles >= MILE.s ? MILE.ss : MILE.s, k = Math.min(1, miles / goal); ctx.fillStyle = 'rgba(200,106,255,0.25)'; rrect(ctx, x + 1, y + 1, Math.max(0, (w - 2) * k), h - 2, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(200,106,255,0.6)'; ctx.lineWidth = 1; rrect(ctx, x, y, w, h, 4); ctx.stroke();
  // (past the top goal: just the miles)
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `12px ${FEVER.font}`; ctx.shadowColor = '#c86aff'; ctx.shadowBlur = 4 * RES; ctx.fillStyle = '#e6c8ff'; ctx.fillText(miles >= MILE.ss ? `${miles}` : `${miles}/${goal}`, x + w / 2, y + h / 2 + 0.5); ctx.restore();
  // the S and SS ceilings as two bars that fill after every summon (S13: slotplus.js, 2026-12-26)
  spBars(pr, x, fy + 29.6, w, now);
  cabDome(MILE_BTN.cx, MILE_BTN.cy, 12, 8, '#c86aff', ready, ready && overBox(MILE_BTN), now);
  text('TRADE (T)', MILE_BTN.cx - 42, MILE_BTN.cy + 3, ready ? '#ffffff' : '#9a8aa8', 7);
}
// the cards you can pick: one of each kind you hold (bag or Storage), not fusions, by name
function mileList(pr) {
  const seen = new Map(); for (const c of [...pr.cards, ...((pr.storage && pr.storage.cards) || [])]) if (!c.fusion && SPECIES[c.sp] && !seen.has(c.sp)) seen.set(c.sp, c);
  return [...seen.keys()].sort((a, b) => String(SPECIES[a].name).localeCompare(String(SPECIES[b].name)));
}
const MILEV = { cols: 10, rows: 4, w: 50, h: 62, gx: 8, gy: 6, top: 52 };
function mileUpdate(game, m) {
  const pr = game.profile, V = m.mileView, L = mileList(pr), k = navInput(), per = MILEV.cols * MILEV.rows;
  if (k.back || hit('Escape')) { m.mileView = null; return; }
  if (hit('KeyQ', 'KeyE', 'Tab')) V.ss = !V.ss;
  if (k.l) V.cur = Math.max(0, V.cur - 1); if (k.r) V.cur = Math.min(L.length - 1, V.cur + 1);
  if (k.u) V.cur = Math.max(0, V.cur - MILEV.cols); if (k.d) V.cur = Math.min(L.length - 1, V.cur + MILEV.cols);
  if (mouse.wheel) { V.scroll = Math.max(0, Math.min(Math.max(0, Math.ceil(L.length / MILEV.cols) - MILEV.rows), V.scroll + Math.sign(mouse.wheel))); mouse.wheel = 0; }
  if (V.cur < V.scroll * MILEV.cols) V.scroll = Math.floor(V.cur / MILEV.cols); if (V.cur >= (V.scroll + MILEV.rows) * MILEV.cols) V.scroll = Math.floor(V.cur / MILEV.cols) - MILEV.rows + 1;
  const x0 = (VW - (MILEV.cols * (MILEV.w + MILEV.gx) - MILEV.gx)) / 2;
  for (let i = 0; i < per; i++) { const j = V.scroll * MILEV.cols + i; if (j >= L.length) break; const x = x0 + (i % MILEV.cols) * (MILEV.w + MILEV.gx), y = MILEV.top + Math.floor(i / MILEV.cols) * (MILEV.h + MILEV.gy); if (clicked(x, y, MILEV.w, MILEV.h)) { if (V.cur === j) k.ok = true; V.cur = j; } }
  [false, true].forEach((ss, i) => { if (clicked(VW / 2 - 104 + i * 108, 30, 100, 16)) V.ss = ss; });
  mouse.click = false;
  if (!k.ok || !L[V.cur]) return;
  const cost = V.ss ? MILE.ss : MILE.s, tier = V.ss ? 7 : 6;
  if ((pr.miles || 0) < cost) { game.toast(`${V.ss ? 'SS' : 'S'} costs ${cost} miles (you have ${pr.miles || 0})`, '#ff8a8a'); return; }
  const c = makeCard(L[V.cur], tier); pr.miles -= cost;
  if (pr.cards.length < CARD_BAG_MAX) pr.cards.push(c); else { pr.storage = pr.storage || { cards: [], gear: [] }; pr.storage.cards.push(c); }
  game.toast(`Mileage: ${cardName(c)} at rank ${RANKS[tier]} is yours${pr.cards.includes(c) ? '' : ', waiting in Storage at home'}`, '#d8b8ff'); game.save();
  m.mileView = null;
}
function drawMileView(game, m, now) {
  const pr = game.profile, V = m.mileView, L = mileList(pr), per = MILEV.cols * MILEV.rows, tier = V.ss ? 7 : 6, cost = V.ss ? MILE.ss : MILE.s;
  ctx.fillStyle = 'rgba(10,4,16,0.95)'; ctx.fillRect(0, 0, VW, VH);
  goldTitle(`MILEAGE · ${pr.miles || 0} MILES · PICK A CARD`, VW / 2, 14, 12, now);
  [['S', false, MILE.s], ['SS', true, MILE.ss]].forEach(([lab, ss, c], i) => { const on = V.ss === ss, x = VW / 2 - 104 + i * 108; ctx.fillStyle = on ? 'rgba(200,106,255,0.85)' : 'rgba(40,24,56,0.95)'; rrect(ctx, x, 30, 100, 16, 4); ctx.fill(); text(`RANK ${lab} · ${c} miles`, x + 50, 38.5, on ? '#ffffff' : (pr.miles || 0) >= c ? '#e6c8ff' : '#7a6a88', 7); });
  m.mileCache = m.mileCache || {};
  const x0 = (VW - (MILEV.cols * (MILEV.w + MILEV.gx) - MILEV.gx)) / 2;
  for (let i = 0; i < per; i++) {
    const j = V.scroll * MILEV.cols + i; if (j >= L.length) break; const sp = L[j], key = sp + ':' + tier;
    const c = m.mileCache[key] || (m.mileCache[key] = makeCard(sp, tier)), x = x0 + (i % MILEV.cols) * (MILEV.w + MILEV.gx), y = MILEV.top + Math.floor(i / MILEV.cols) * (MILEV.h + MILEV.gy);
    try { drawTFCard(c, x, y, MILEV.w, MILEV.h, now, { sel: j === V.cur }); } catch (e) {}
    if (j === V.cur) { ctx.strokeStyle = `rgba(255,216,96,${0.6 + 0.4 * Math.sin(now / 180)})`; ctx.lineWidth = 2; rrect(ctx, x - 2, y - 2, MILEV.w + 4, MILEV.h + 4, 4); ctx.stroke(); }
  }
  const sel = L[V.cur]; if (sel) text(`${SPECIES[sel].name} at rank ${RANKS[tier]} for ${cost} miles`, VW / 2, VH - 30, (pr.miles || 0) >= cost ? '#ffe9a8' : '#ff9a8a', 8);
  text('Arrows choose · Q / E: S or SS · Enter: take it · Esc: back · one of each kind of card you hold', VW / 2, VH - 14, '#c8b8e8', 7);
}

;
// ==== js/travelpoints.js ====
'use strict';
// TRAVEL POINTS AND GODDESS SHRINES, EVERY FIVE AREAS (2026-11-13, the user's list: "add travel points in the stop at 5" and
// "every 5 something… spring goddess, buy 1 of a kind weapon from various anime"; "every 5 areas", "original, anime-style").
//   TRAVEL POINT  a waystone in the 5th and 10th area of every zone (counted from the town outward, as the journey map shows
//                 them; the safe point at the far end is about the 15th). Touch one to keep it. Enter at any lit waystone opens
//                 TRAVEL, which now lists them under their zone.
//   GODDESS       beside each travel point a crystal shrine of a goddess of the seasons. She has one weapon nobody else has, made
//                 for your class: an original anime-style name, a little stronger than the zone's best, with its bonus powers.
//                 One of each, ever; she asks gold for it.
//   JOURNEY MAP   darker behind the lanes; area names at 7 px; the next story goal shows a gold ★ NEXT; travel points (◆) and the
//                 goddess (✿) show on their areas, lit once found; and in a town the map says where you are.
const TP = { at: [4, 9], touch: 24, col: '#8fe8ff' };
const GODDESSES = [
  ['Haru', 'Goddess of Spring', 'Sakura Dawn'], ['Natsu', 'Goddess of Summer', 'Hoshikaze Starwind'],
  ['Aki', 'Goddess of Autumn', 'Kurenai Crimson'], ['Fuyu', 'Goddess of Winter', 'Yukihime Frostpetal'],
  ['Tsuki', 'Goddess of the Moon', 'Tsukuyomi Moonlight'], ['Hana', 'Goddess of Blossoms', 'Hanabira Petalstorm'],
  ['Sora', 'Goddess of the Sky', 'Sora Skywing'], ['Kaminari', 'Goddess of Thunder', 'Raijin Thunderspark'],
  ['Hikari', 'Goddess of Light', 'Taiyo Sunforge'], ['Kage', 'Goddess of Shadow', 'Shiranui Phantomflame'],
  ['Umi', 'Goddess of the Sea', 'Watatsumi Tidecaller'], ['Hoshi', 'Goddess of the Stars', 'Amaterasu Dawnstar'],
];
// the area a stop stands in: the first stop is the zone's goddess town wherever it lies (worldgen.js keeps it off an outpost town's side), else by count
const stopArea = (z, k) => { const L = zoneAreas(z); return (k === TP.at[0] && typeof isGoddessTown === 'function' && L.find(isGoddessTown)) || L[k]; };
function midStones(w) {
  if (w.midStones) return w.midStones;
  // (2026-12-24, lag report 7AZR6D: a black hole's world has no map, so no stones either; not kept, so nothing is remembered wrongly)
  if (!w.map) return [];
  const out = [];
  ZONES.forEach((Z, z) => {
    const L = zoneAreas(z);
    TP.at.forEach((k, j) => {
      const R = stopArea(z, k); if (!R) return;
      const r = rng(WORLD_SEED * 11 + z * 173 + k * 29); let at = null;
      const GT = (WG_MAPS[R.map] || {}).goddessTown;   // (a goddess town: the waystone and the goddess stand on its plaza, worldgen.js)
      if (GT) at = findOpen(w, (R.ox + GT.w[0]) * T + 8, (R.oy + GT.w[1]) * T + 8);
      for (let i = 0; i < 400 && !at; i++) {
        const x = (R.ox + R.w * 0.3 + r() * R.w * 0.4) * T, y = (R.oy + 4 + r() * Math.max(2, R.h - 8)) * T;
        // (2026-12-21: never inside a side room, a camp, cache, ruin or Alpha's den: the Dusk Woods stone stood in a den)
        if (mapReach(w.map, x, y) && !(typeof pocketAt === 'function' && pocketAt(R, x, y)) && !(typeof opBoxAt === 'function' && opBoxAt(R, x, y)) && !w.blocked(x, y) && !mapSolidAt(w.map, x, y - 12) && !mapSolidAt(w.map, x + 14, y) && !mapSolidAt(w.map, x - 14, y)
          && mapReach(w.map, x + 60, y) && !(typeof opBoxAt === 'function' && opBoxAt(R, x + 60, y, false)) && !w.blocked(x + 60, y) && !mapSolidAt(w.map, x + 60, y - 12)) at = { x, y };
      }
      if (!at) at = findOpen(w, (R.ox + R.w / 2) * T, (R.oy + R.h / 2) * T);
      const g = GT ? findOpen(w, (R.ox + GT.g[0]) * T + 8, (R.oy + GT.g[1]) * T + 8) : findOpen(w, at.x + 60, at.y), gi = (z * TP.at.length + j) % GODDESSES.length;
      out.push({ z, k, key: `${z}_${k}`, x: at.x, y: at.y, gx: g.x, gy: g.y, R, gi });
    });
  });
  return (w.midStones = out);
}
const tpNear = (w, S, d = 26) => w.player && Math.hypot(w.player.x - S.x, w.player.y - S.y) < d;
const tpGoddessNear = (w, S) => w.player && Math.hypot(w.player.x - S.gx, w.player.y - S.gy) < 28;
function tpTick(game, w) {
  if (!w.overworld || w.interior) return;
  const pr = game.profile, p = w.player; pr.travelPts = pr.travelPts || {};
  for (const S of midStones(w)) {
    if (Math.abs(S.x - p.x) > 400 || pr.travelPts[S.key] || !tpNear(w, S, TP.touch)) continue;
    pr.travelPts[S.key] = true; game.save();
    w.rings.push({ x: S.x, y: S.y, r: 50, t: 0, col: TP.col }, { x: S.x, y: S.y, r: 30, t: -120, col: '#ffffff' });
    game.toast(`WAYSTONE found: ${placeOf(S.x).name} in the ${ZONES[S.z].name}. Open TRAVEL at any waystone to come back`, TP.col);
  }
}
// the goddess's one weapon, made the first time you visit her (for the class you play then) and kept
function goddessWeapon(pr, S) {
  pr.goddess = pr.goddess || {};
  let e = pr.goddess[S.key];
  if (!e) {
    const Z = ZONES[S.z], tier = Math.min(9, Z.ranks[1] + (S.k >= 9 ? 1 : 0)), g = makeGear('weapon', tier, pr.cls);
    g.stats.atk = Math.round(g.stats.atk * 1.3); g.name = `${GODDESSES[S.gi][2]} ${CLASSES[pr.cls].weapon}`; g.unique = true; g.goddess = S.key;
    e = pr.goddess[S.key] = { g, sold: false, price: Math.round(gearPrice(g) * 3) };
  }
  return e;
}
function goddessMenu(key) { return { type: 'goddess', key, cur: 0, scroll: 0 }; }
function goddessStone(game, m) { const w = game.world; return w && w.overworld && midStones(w).find(S => S.key === m.key); }
function goddessRows(game, m) {
  const pr = game.profile, S = goddessStone(game, m); if (!S) return [];
  const e = goddessWeapon(pr, S), g = e.g;
  if (e.sold) return [{ icon: g.icon, name: g.name, sub: 'It is yours — there is no other like it', right: 'SOLD', rightCol: '#8fffd0', dim: true, locked: 'She has only the one, and you carry it' }];
  return [{ icon: g.icon, name: g.name, sub: `RANK ${RANKS[g.tier]} · ${gearLines(g).slice(0, 3).join(' · ')}`, right: `${fmtG(e.price)}`, rightCol: (pr.gold || 0) >= e.price ? '#ffd23f' : '#8a6a4a', col: rankColor(g.tier) }];
}
function updateGoddess(game, m) {
  const rows = goddessRows(game, m), nav = panelNav(m, rows.length, 0);
  if (nav.back || !rows.length) { game.closeMenu(); return; }
  if (!nav.ok) return;
  const r = rows[m.cur]; if (r.locked) { game.toast(r.locked, '#c9c1a8'); return; }
  const pr = game.profile, S = goddessStone(game, m), e = goddessWeapon(pr, S);
  if ((pr.gold || 0) < e.price) { game.toast(`Not enough gold (${fmtG(e.price)})`, '#ff8a8a'); return; }
  pr.gold -= e.price; e.sold = true; pr.gear.push({ ...e.g });
  const w = game.world; w.rings.push({ x: S.gx, y: S.gy, r: 40, t: 0, col: '#ffc8e8' }, { x: S.gx, y: S.gy, r: 24, t: -120, col: '#ffffff' });
  game.toast(`${GODDESSES[S.gi][0]} gives you the ${e.g.name} — find it in your bag (Tab)`, '#ffc8e8'); game.save();
}
function drawGoddess(game, m, now) {
  const S = goddessStone(game, m), G = S ? GODDESSES[S.gi] : ['', '', ''];
  panelMenu(m, { title: `${G[0].toUpperCase()} · ${G[1].toUpperCase()}`, rows: goddessRows(game, m), info: '"I keep one weapon, and only one. Take it, if your heart is set on the road ahead."', keys: 'Enter: buy · Esc: close' }, now);
}
{
  const st = safeTick;
  safeTick = (game, w, dt) => { const r = st(game, w, dt); try { tpTick(game, w); } catch (e) {} return r; };
  const ds = drawSafePoints;
  drawSafePoints = (w, now, items) => {
    const r = ds(w, now, items);
    if (!w.overworld || w.interior) return r;
    const pr = window.GAME && GAME.profile, got = (pr && pr.travelPts) || {}, p = w.player;
    for (const S of midStones(w)) {
      if (Math.abs(S.x - p.x) > 460 || Math.abs(S.y - p.y) > 320) continue;
      const lit = !!got[S.key], G = GODDESSES[S.gi];
      items.push({ y: S.y, draw: () => {
        // (in a goddess haven the name tag sits beside the card: above it, it was pushed up under the shop signs and the clock, 2026-12-21)
        const sub = lit ? placeOf(S.x).name : 'touch it to add it to TRAVEL', haven = (WG_MAPS[S.R.map] || {}).goddessTown;
        const tag = haven ? { dx: -(Math.max(textW('WAYSTONE', 7.5), textW(sub, 7)) / 2 + 24), dy: -33 } : null;
        drawWaystone(S.x, S.y, TP.col, lit, now, 'WAYSTONE', sub, typeof goddessCardFace === 'function' ? (W, H) => goddessCardFace(S.gi, W, H, now, lit) : null, tag);
        if (lit && tpNear(w, S)) text('Enter: Travel', S.x, S.y + 12, '#ffe9a8', 7);
      } });
      if (typeof goddessDrawItems === 'function') { goddessDrawItems(w, S, now, items); continue; }   // (the goddess herself, in her garden: goddess.js)
      items.push({ y: S.gy, draw: () => {
        drawWaystone(S.gx, S.gy, '#ffb8e0', true, now, 'SHRINE', `${G[0]} · ${G[1]}`);
        if (tpGoddessNear(w, S)) text('Enter: the goddess', S.gx, S.gy + 12, '#ffe9a8', 7);
      } });
    }
    return r;
  };
  // Enter at a lit travel point or by a goddess (main.js calls this in the Wilds: homeInteract only runs in safe places, so until
  // 2026-11-15 Enter did nothing there, the user: "enter doesnt work")
  window.tpInteract = (game, w) => {
    if (!w || !w.overworld || w.interior || !w.player) return false;
    const pr = game.profile, got = pr.travelPts || {};
    for (const S of midStones(w)) {
      if (Math.abs(S.x - w.player.x) > 80) continue;
      if (got[S.key] && tpNear(w, S)) { game.openMenu(travelMenu()); return true; }
      if (tpGoddessNear(w, S)) { game.openMenu(goddessMenu(S.key)); return true; }
    }
    if (typeof nearSafeStone === 'function' && nearSafeStone(w, pr)) { game.openMenu(travelMenu()); return true; }   // a found safe point's waystone (2026-12-21)
    return false;
  };
  const hi = homeInteract;
  homeInteract = (game, w) => tpInteract(game, w) || hi(game, w);
  // TRAVEL: each zone's travel points under its safe point
  const tr = travelRows;
  travelRows = game => {
    const rows = tr(game), pr = game.profile, got = pr.travelPts || {}, out = [];
    const w = game.world && game.world.overworld ? game.world : game.outside;
    const stones = w ? midStones(w) : [];
    for (const r of rows) {
      out.push(r);
      const z = r.dest && r.dest.z != null ? r.dest.z : r.locked && ZONES.findIndex(Z => r.name === Z.name);
      if (z == null || z < 0 || z === false) continue;
      for (const S of stones.filter(S => S.z === z)) out.push(got[S.key]
        ? { icon: ITEM2_BASE + 940, name: `${ZONES[z].name} · Travel Point ${S.k + 1}`, sub: `area ${S.k + 1} · ${GODDESSES[S.gi][0]}'s shrine stands beside it`, right: 'GO', rightCol: TP.col, dest: { mid: S.key } }
        : { icon: ITEM2_BASE + 1042, name: `${ZONES[z].name} · area ${S.k + 1}`, sub: 'Touch the travel point in that area to unlock it', right: '—', rightCol: '#7a7468', dim: true, locked: `Not found yet — walk to area ${S.k + 1} of the ${ZONES[z].name}` });
    }
    return out;
  };
  const tt = travelTo;
  travelTo = (game, dest) => {
    if (!dest || dest.mid == null) return tt(game, dest);
    game.goTown('home');
    const w = game.world, p = w.player, S = midStones(w).find(q => q.key === dest.mid); if (!S) return;
    p.x = S.x; p.y = S.y + 14; p.vx = p.vy = 0;
    for (const a of w.actors) if (a.ally && a.owner === p) { a.x = p.x + rand(-20, 20); a.y = p.y + 10; }
    w.region = regionIndexAt(p.x); w.name = regionName(w.region);
    w.rings.push({ x: p.x, y: p.y, r: 34, t: 0, col: TP.col }, { x: p.x, y: p.y, r: 20, t: -120, col: '#ffffff' });
    game.toast(`Travelled to ${placeOf(S.x).name} in the ${ZONES[S.z].name}`, TP.col);
  };
}
// ---- the journey map's markers (travel points, shrines, the next story goal) are drawn by drawJourneyMenu in journey.js since the map became a parchment chart (2026-11-20)

;
// ==== js/goddess.js ====
'use strict';
// THE GODDESS MERCHANT AND HER SANCTUARY (2026-11-15, the user: "lets work on the middle zone aka zone 5 goddess merchant"; chose
// all four: a real goddess figure, a sanctuary area, a proper shop screen, more to buy; and Seraphine's sprite tinted per goddess).
// At each goddess stop (areas 5 and 10 of every zone, travelpoints.js):
//   FIGURE     Seraphine (villager sprite z081, the winged lady in white and gold) stands where the crystal shrine was, recoloured to
//              her goddess (Haru pink, Natsu gold, Aki crimson, Fuyu ice…; Hikari keeps her own white and gold), in a soft glow, a
//              ring of flowers round her feet.
//   SANCTUARY  her whole area is a calm stop: no monster appears there, and one that wanders in turns back at its edge (one placed
//              there by anything else, an area's mini boss, fades away); near her you mend slowly (SANCT.heal of HP and MP a second).
//              Walking in says so once.
//   SHOP       her own screen: her portrait and a word from her on the left; on the right HER WEAPON (shown big, with what it adds
//              or takes against the weapon you carry) and TODAY'S GIFTS: three things that change every day — a blessing that lasts
//              for good (a little of one stat, pr.perm, the same store as the travellers' blessings), a card of the zone's best
//              rank, and potions or summon coins. Each gift once a day.
const GODDESS_ART = 'z081';
const GODDESS_HUE = [0.95, 0.13, 0.02, 0.55, 0.72, 0.88, 0.58, 0.16, null, 0.78, 0.5, 0.66];   // (by GODDESSES index; null: her own colours)
const GODDESS_BLESS = [['hp', 12, 'max HP'], ['atk', 1, 'attack'], ['crit', 0.5, '% critical'], ['def', 1, 'defence'], ['mp', 10, 'max MP'], ['hp', 12, 'max HP'],
  ['spd', 1, 'speed'], ['atk', 1, 'attack'], ['def', 1, 'defence'], ['crit', 0.5, '% critical'], ['mp', 10, 'max MP'], ['atk', 1, 'attack']];
const GODDESS_LINES = ['Rest here a while. Nothing hunts in my garden.', 'The road is long, little hunter. Sit, and let the wind mend you.',
  'I keep one weapon, and only one. Take it, if your heart is set on the road ahead.', 'Come back tomorrow: I always have a small gift put by.',
  'Even monsters are tired, sometimes. They leave my garden be.'];
const SANCT = { heal: 0.03, r: 72, flowers: 9 };
// ---- her picture, recoloured per goddess (built once each, from the villager sprite's own sheet)
const GODDESS_BANKS = {};
function goddessBank(gi) {
  if (GODDESS_BANKS[gi]) return GODDESS_BANKS[gi];
  const B = D.npcs[GODDESS_ART]; if (!B) return null;
  const im = img(B.imgs ? B.imgs[0] : B.img); if (!im || !im.complete || !im.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const hue = gi in GODDESS_HUE ? GODDESS_HUE[gi] : GODDESS_HUE[gi % GODDESS_HUE.length];   // (gi 'farm': Minori of the Dimensional Farm, dimfarm.js)
  if (hue != null) {
    const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
    for (let i = 0; i < px.length; i += 4) {
      if (!px[i + 3]) continue;
      const [h, s, l] = rgb2hsl(px[i], px[i + 1], px[i + 2]);
      if (s <= 0.3 || (h > 7 && h < 40 && l > 0.55)) continue;   // (whites, greys and skin stay)
      const [r, gg, b] = hsl2rgb(hue * 360, Math.min(1, s * (gi === 'farm' ? 0.52 : 1.05)), l); px[i] = r; px[i + 1] = gg; px[i + 2] = b;
    }
    g.putImageData(d, 0, 0);
  }
  return (GODDESS_BANKS[gi] = { canvas: c, frames: B.frames, anims: B.anims });
}
function drawGoddessSprite(gi, x, y, scale, now, dir = 2) {
  const B = goddessBank(gi); if (!B) return false;
  const seq = (B.anims.idle && (B.anims.idle[dir] || B.anims.idle.find(s => s && s.length))) || [], e = seqFrame(seq, now, true); if (!e) return false;
  const r = B.frames[e[0]]; if (!r) return false;
  ctx.drawImage(B.canvas, r[0], r[1], r[2], r[3], Math.round(x + (r[4] + (e[2] || 0)) * scale), Math.round(y + (r[5] + (e[3] || 0)) * scale), r[2] * scale, r[3] * scale);
  return true;
}
// ---- the garden: flowers on open ground round her (worked out once per stop)
function goddessGarden(w, S) {
  if (S.garden) return S.garden;
  const r = rng(WORLD_SEED * 5 + S.z * 97 + S.k * 13), out = [];
  for (let i = 0; i < SANCT.flowers * 4 && out.length < SANCT.flowers; i++) {
    const a = (out.length / SANCT.flowers) * Math.PI * 2 + r() * 0.5, d = 26 + r() * 18, x = S.gx + Math.cos(a) * d, y = S.gy + Math.sin(a) * d * 0.6;
    if (!mapReach(w.map, x, y) || w.blocked(x, y) || Math.hypot(x - S.x, y - S.y) < 24) continue;
    out.push({ x: Math.round(x), y: Math.round(y), fi: Math.floor(r() * 3) });
  }
  return (S.garden = out);
}
function goddessDrawItems(w, S, now, items) {
  const G = GODDESSES[S.gi], p = w.player, oimg = img(D.objects.img);
  for (const f of goddessGarden(w, S)) items.push({ y: f.y, draw: () => { const rec = objRec('066', f.fi); if (rec && oimg) ctx.drawImage(oimg, rec[0], rec[1], rec[2], rec[3], f.x + rec[4], f.y + rec[5], rec[2], rec[3]); } });
  items.push({ y: S.gy, draw: () => {
    const hueCol = GODDESS_HUE[S.gi] == null ? '255,236,170' : (() => { const [r, g, b] = hsl2rgb(GODDESS_HUE[S.gi] * 360, 0.8, 0.82).map(Math.round); return `${r},${g},${b}`; })();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gl = ctx.createRadialGradient(S.gx, S.gy - 14, 2, S.gx, S.gy - 14, 34); gl.addColorStop(0, `rgba(${hueCol},${0.32 + 0.06 * Math.sin(now / 700)})`); gl.addColorStop(1, `rgba(${hueCol},0)`);
    ctx.fillStyle = gl; ctx.fillRect(S.gx - 36, S.gy - 50, 72, 72); ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(S.gx, S.gy + 1, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
    if (!drawGoddessSprite(S.gi, S.gx, S.gy + Math.sin(now / 800) * 1.2 - 1, 1, now)) drawWaystone(S.gx, S.gy, '#ffb8e0', true, now, 'SHRINE', '');
    worldTag([[G[0], '#ffffff', 7.5], [G[1], `rgb(${hueCol})`, 7]], S.gx, S.gy - 46);   // (7 px and up: readable)
    if (tpGoddessNear(w, S)) text('Enter: talk to her', S.gx, S.gy + 12, '#ffe9a8', 7);
  } });
}
// ---- the sanctuary
let SANCT_KEYS = null, SANCT_SEED = null;
function sanctuaryKeys() {
  if (SANCT_KEYS && SANCT_SEED === WORLD_SEED) return SANCT_KEYS;   // (a new world has new areas)
  SANCT_SEED = WORLD_SEED; SANCT_KEYS = new Map(); ZONES.forEach((Z, z) => TP.at.forEach((k, j) => { const R = stopArea(z, k); if (R) SANCT_KEYS.set(R.key, { R, gi: (z * TP.at.length + j) % GODDESSES.length }); }));
  return SANCT_KEYS;
}
// the sanctuary at (x, y), if any: her own area only, not the side areas above and below it
// (a goddess town, worldgen.js, is safe from top to bottom: its side areas above and below too, 2026-11-19)
const sanctAt = (x, y) => { const R = REGIONS[regionIndexAt(x)], s = R && sanctuaryKeys().get(R.key); return s && ((typeof isGoddessTown === 'function' && isGoddessTown(R)) || (y >= R.oy * T && y < (R.oy + R.h) * T)) ? s : null; };
function sanctTick(game, w, dt) {
  if (!w.overworld || w.interior) return;
  const p = w.player, here = sanctAt(p.x, p.y);
  if (here && w.sanctIn !== here.R.key) { const G = GODDESSES[here.gi]; game.toast(`${G[0]}'s Sanctuary — no monster crosses here. Rest a while.`, '#ffc8e8'); }
  w.sanctIn = here ? here.R.key : null;
  for (const m of w.actors) {
    if (m.kind !== 'monster' || m.dead || m.ally || m.pet || m.remove) continue;
    const s = Math.abs(m.x - p.x) < 900 && sanctAt(m.x, m.y); if (!s) continue;
    // (2026-11-19, the user: "enemies still spawn in zone 5 and attack": a monster inside used to fade for 0.6 s, still attacking, and one at
    // the edge was only nudged back, slower than it chased. Now monsters can't step in at all (goddesstown.js), and one found inside by any
    // other way goes at once, with a puff.)
    m.remove = true; m.dead = true; if (w.rings) w.rings.push({ x: m.x, y: m.y - 8, r: 18, t: 0, col: '#ffc8e8' });
  }
  for (const S of midStones(w)) {   // near her, you mend
    if (Math.abs(S.gx - p.x) > SANCT.r || Math.hypot(S.gx - p.x, S.gy - p.y) > SANCT.r || p.dead) continue;
    p.hp = Math.min(p.maxHp, p.hp + p.maxHp * SANCT.heal * dt / 1000); if (p.maxMp) p.mp = Math.min(p.maxMp, p.mp + p.maxMp * SANCT.heal * dt / 1000);
  }
}
// ---- her gifts of the day
function goddessGifts(pr, S) {
  const day = dayNo(), r = rng(day * 31 + S.z * 977 + S.k * 61 + 7), Z = ZONES[S.z], G = GODDESSES[S.gi], [stat, amt, label] = GODDESS_BLESS[S.gi % GODDESS_BLESS.length];
  const mobs = (Z.mobs || []).filter(id => SPECIES[id] && D.monsters[id]), sp = mobs[Math.floor(r() * mobs.length)], tier = Math.min(9, Z.ranks[1]);
  const out = [{ kind: 'bless', stat, amt, name: `Blessing of ${G[0]}`, desc: `+${amt}${label.startsWith('%') ? '' : ' '}${label}, for good`, price: 3000 * (S.z + 1) }];
  if (sp) out.push({ kind: 'card', sp, tier, name: `${SPECIES[sp].name} card`, desc: `a rank ${RANKS[tier]} card from these lands`, price: Math.round(150 * (tier + 1) ** 2) });
  const pot = typeof potionIdx === 'function' ? potionIdx(26) ?? potionIdx(11) : null;
  if (r() < 0.6 && pot != null) out.push({ kind: 'goods', idx: pot, n: 3, name: `${(Z2_ITEM[pot] || {}).name || 'Potion'} ×3`, desc: 'from her own garden', price: 3 * ((POTION_PRICE && POTION_PRICE[26]) || 40) });
  else out.push({ kind: 'coins', n: 2, name: 'Summon Coins ×2', desc: 'for the Summoning Shrine', price: 2500 });
  pr.goddessDay = pr.goddessDay && pr.goddessDay.day === day ? pr.goddessDay : { day, got: {} };
  const got = pr.goddessDay.got[S.key] || [];
  return out.map((g, i) => ({ ...g, i, bought: got.includes(i) }));
}
function goddessBuyGift(game, S, g) {
  const pr = game.profile;
  if (g.bought) { game.toast('Already yours today — she will have another tomorrow', '#c9c1a8'); return; }
  if ((pr.gold || 0) < g.price) { game.toast(`Not enough gold (${fmtG(g.price)})`, '#ff8a8a'); return; }
  pr.gold -= g.price;
  if (g.kind === 'bless') { pr.perm = pr.perm || {}; pr.perm[g.stat] = Math.round(((pr.perm[g.stat] || 0) + g.amt) * 10) / 10; game.refreshPlayer && game.refreshPlayer(); }
  else if (g.kind === 'card') { const c = makeCard(g.sp, g.tier); if (pr.cards.length < CARD_BAG_MAX) pr.cards.push(c); else { pr.storage = pr.storage || { cards: [], gear: [] }; pr.storage.cards.push(c); } }
  else if (g.kind === 'goods') { pr.goods = pr.goods || {}; pr.goods[g.idx] = (pr.goods[g.idx] || 0) + g.n; }
  else if (g.kind === 'coins') pr.coins = (pr.coins || 0) + g.n;
  const got = pr.goddessDay.got[S.key] = pr.goddessDay.got[S.key] || []; got.push(g.i);
  const w = game.world; if (w) w.rings.push({ x: S.gx, y: S.gy - 10, r: 30, t: 0, col: '#ffc8e8' });
  game.toast(`${GODDESSES[S.gi][0]}: "${g.kind === 'bless' ? 'Carry this always.' : 'Use it well.'}" — ${g.name}`, '#ffc8e8'); game.save();
}
updateGoddess = (game, m) => {
  const S = goddessStone(game, m); if (!S) { game.closeMenu(); return; }
  const pr = game.profile, k = navInput(), gifts = goddessGifts(pr, S); m.tab = m.tab || 0; m.cur = m.cur || 0;
  if (k.back) { game.closeMenu(); return; }
  if (hit('KeyE', 'Tab') || k.r) { m.tab = (m.tab + 1) % GD.tabs.length; m.cur = 0; }
  else if (hit('KeyQ') || k.l) { m.tab = (m.tab + GD.tabs.length - 1) % GD.tabs.length; m.cur = 0; }
  GD.tabs.forEach((_, i) => { const B = gdTab(i); if (clicked(B.x, B.y, B.w, B.h)) { m.tab = i; m.cur = 0; } });
  if (m.tab === 2) { updateFoodCardsTab(game, m, k); return; }   // (FOOD CARDS, foodcards.js; THE AEGIS tab was scrapped 2026-11-20)
  if (m.tab === 1) {
    if (k.u) m.cur = (m.cur + gifts.length - 1) % gifts.length; if (k.d) m.cur = (m.cur + 1) % gifts.length;
    gifts.forEach((_, i) => { const B = gdRow(i); if (clicked(B.x, B.y, B.w, B.h)) { if (m.cur === i) k.ok = true; m.cur = i; } });
    if (k.ok) goddessBuyGift(game, S, gifts[m.cur]);
    return;
  }
  const B = gdBuy(), e = goddessWeapon(pr, S);
  if (!(k.ok || clicked(B.x, B.y, B.w, B.h))) return;
  if (e.sold) { game.toast('She has only the one, and you carry it', '#c9c1a8'); return; }
  if ((pr.gold || 0) < e.price) { game.toast(`Not enough gold (${fmtG(e.price)})`, '#ff8a8a'); return; }
  pr.gold -= e.price; e.sold = true; pr.gear.push({ ...e.g });
  const w = game.world; if (w) w.rings.push({ x: S.gx, y: S.gy, r: 40, t: 0, col: '#ffc8e8' }, { x: S.gx, y: S.gy, r: 24, t: -120, col: '#ffffff' });
  game.toast(`${GODDESSES[S.gi][0]} gives you the ${e.g.name} — find it in your bag (Tab)`, '#ffc8e8'); game.save();
};
// ---- her screen (2026-11-19, the user: "the goddess store layout looks bad and flat"): a little shrine. A gold frame on a backdrop
// washed in her colour with petals drifting down; on the left an arched alcove of light, slow rays, her on a gold pedestal, her
// words on a scroll; on the right ribbon tabs, her weapon on a velvet cushion with chips for what it gives and what it changes,
// and her gifts as cards with round medallions and price tags.
const GD = { x: 30, y: 18, w: 580, h: 318, tabs: ['WEAPON', 'GIFTS', 'FOOD'], L: 200 };
const gdX0 = () => GD.x + GD.L + 22, gdW = () => GD.w - GD.L - 36;
const gdTab = i => ({ x: gdX0() + i * (gdW() + 4) / GD.tabs.length, y: GD.y + 16, w: (gdW() + 4) / GD.tabs.length - 4, h: 20 });
const gdRow = i => ({ x: gdX0(), y: GD.y + 48 + i * 68, w: gdW(), h: 60 });
const gdBuy = () => ({ x: GD.x + GD.w - 124, y: GD.y + GD.h - 40, w: 104, h: 24, label: 'BUY', primary: true, col: '#ffd860' });
function gdHue(gi) { const hue = GODDESS_HUE[gi]; return hue == null ? [255, 236, 170] : hsl2rgb(hue * 360, 0.8, 0.8).map(Math.round); }
function gdPill(x, y, w, h, fill, edge) { ctx.fillStyle = fill; rrect(ctx, x, y, w, h, h / 2); ctx.fill(); if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, h / 2 - 0.5); ctx.stroke(); } }
function gdCoin(x, y, r) { const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.6, '#ffc21f'); g.addColorStop(1, '#a86a08'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#6a4006'; ctx.lineWidth = 0.8; ctx.stroke(); }
function gdPrice(xr, cy, price, can) {   // a price tag, right-aligned at xr: a coin and the gold
  const s = fmtG(price), w = textW(s, 8.5) + 26;
  gdPill(xr - w, cy - 9, w, 18, can ? 'rgba(60,36,8,0.92)' : 'rgba(40,30,24,0.9)', can ? 'rgba(255,210,63,0.75)' : 'rgba(150,120,90,0.5)');
  gdCoin(xr - w + 10, cy, 5); text(s, xr - 8, cy + 0.5, can ? '#ffe27a' : '#a08a6a', 8.5, 'right');
}
function gdArch(x, y, w, h) { ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2); ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath(); }
drawGoddess = (game, m, now) => {
  const S = goddessStone(game, m); if (!S) return;
  const pr = game.profile, G = GODDESSES[S.gi], F = GD, [hr, hg, hb] = gdHue(S.gi), hc = `${hr},${hg},${hb}`, tab = m.tab || 0;
  ctx.fillStyle = 'rgba(6,4,3,0.74)'; ctx.fillRect(0, 0, VW, VH);
  // the window: her colour washed down a deep cocoa, a soft vignette, petals drifting through, the gold frame
  const bgG = ctx.createLinearGradient(0, F.y, 0, F.y + F.h); bgG.addColorStop(0, `rgba(${Math.round(hr * 0.22)},${Math.round(hg * 0.16)},${Math.round(hb * 0.2)},1)`); bgG.addColorStop(0.55, '#21150e'); bgG.addColorStop(1, '#160e09');
  kFrame(F.x, F.y, F.w, F.h, { fill: '#1c120c' });
  ctx.save(); ctx.beginPath(); ctx.rect(F.x + 6, F.y + 6, F.w - 12, F.h - 12); ctx.clip();
  ctx.fillStyle = bgG; ctx.fillRect(F.x + 6, F.y + 6, F.w - 12, F.h - 12);
  const vg = ctx.createRadialGradient(F.x + F.w / 2, F.y + F.h / 2, F.h * 0.3, F.x + F.w / 2, F.y + F.h / 2, F.w * 0.62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)'); ctx.fillStyle = vg; ctx.fillRect(F.x, F.y, F.w, F.h);
  for (let k = 0; k < 16; k++) {   // petals: slow, few, faint
    const sp = 0.012 + (k % 4) * 0.004, px = F.x + ((k * 137 + now * sp * 0.6 + Math.sin(now / 1400 + k) * 18) % F.w + F.w) % F.w, py = F.y + ((k * 71 + now * sp) % F.h);
    ctx.save(); ctx.translate(px, py); ctx.rotate(now / 900 + k); ctx.globalAlpha = 0.28 + 0.12 * Math.sin(now / 700 + k); ctx.fillStyle = `rgb(${hc})`; ctx.beginPath(); ctx.ellipse(0, 0, 2.6, 1.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  // LEFT: the alcove
  const ax = F.x + 18, ay = F.y + 50, aw = F.L - 16, ah = 178, cx = ax + aw / 2;
  ctx.save(); gdArch(ax, ay, aw, ah); ctx.clip();
  const al = ctx.createLinearGradient(0, ay, 0, ay + ah); al.addColorStop(0, `rgba(${hc},0.30)`); al.addColorStop(1, 'rgba(20,12,8,0.6)'); ctx.fillStyle = al; ctx.fillRect(ax, ay, aw, ah);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 10; i++) {   // slow rays from behind her
    const a = now / 9000 + i * Math.PI / 5, ox = cx, oy = ay + 86;
    ctx.fillStyle = `rgba(${hc},0.07)`; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.arc(ox, oy, 150, a, a + 0.16); ctx.closePath(); ctx.fill();
  }
  const halo = ctx.createRadialGradient(cx, ay + 82, 4, cx, ay + 82, 70); halo.addColorStop(0, `rgba(${hc},0.55)`); halo.addColorStop(1, `rgba(${hc},0)`); ctx.fillStyle = halo; ctx.fillRect(ax, ay, aw, ah);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,224,138,0.75)'; ctx.lineWidth = 1.4; gdArch(ax + 0.5, ay + 0.5, aw - 1, ah - 1); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,224,138,0.25)'; ctx.lineWidth = 1; gdArch(ax + 4, ay + 4, aw - 8, ah - 8); ctx.stroke();
  const py0 = ay + ah - 30;
  // (no pedestal and no glow disc under her: the user had both taken away, 2026-11-19; she stands in the alcove's light)
  ctx.imageSmoothingEnabled = false; drawGoddessSprite(S.gi, cx, py0 + 6 + Math.sin(now / 900) * 1.5, 3, now);
  // her name and title above the alcove, her gold below the tabs' row
  goldTitle(G[0].toUpperCase(), cx, F.y + 22, 14, now); text(G[1], cx, F.y + 38, `rgb(${hc})`, 8);
  // her words on a scroll
  const qy = ay + ah + 8, qh = F.y + F.h - 16 - qy;
  const sg = ctx.createLinearGradient(0, qy, 0, qy + qh); sg.addColorStop(0, '#f3e2bd'); sg.addColorStop(1, '#d9c193'); ctx.fillStyle = sg; rrect(ctx, ax - 4, qy, aw + 8, qh, 5); ctx.fill();
  ctx.fillStyle = '#a8803e'; for (const sx of [ax - 7, ax + aw + 1]) { rrect(ctx, sx, qy - 2, 6, qh + 4, 3); ctx.fill(); }
  const GL = S.lines || GODDESS_LINES, line = GL[((+S.gi || 0) + Math.floor(now / 9000)) % GL.length], ql = wrap(`"${line}"`, aw - 12, 9).slice(0, 4);
  // (ink on paper: outlined in the paper's own colour, not the usual dark edge, which smudged the letters)
  ql.forEach((s, i) => drawPix(pixText(s, fontPx(9), 700, shadeOf('#2e1604'), 'rgba(246,232,200,0.95)'), cx, qy + qh / 2 - (ql.length - 1) * 6.5 + i * 13, 'center'));   // (9 px, near-black ink: the user found 7.5 hard to read)
  // RIGHT: ribbon tabs, the gold you have
  const x0 = gdX0(), W = gdW();
  GD.tabs.forEach((t, i) => { const B = gdTab(i), on = tab === i, tg = ctx.createLinearGradient(0, B.y, 0, B.y + B.h);
    tg.addColorStop(0, on ? '#ffd860' : '#4a3220'); tg.addColorStop(1, on ? '#b8740f' : '#2e1e12'); ctx.fillStyle = tg; rrect(ctx, B.x, B.y, B.w, B.h, 5); ctx.fill();
    ctx.strokeStyle = on ? '#fff0b8' : 'rgba(201,168,90,0.55)'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 5); ctx.stroke();
    if (on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,236,170,${0.10 + 0.06 * Math.sin(now / 500)})`; rrect(ctx, B.x, B.y, B.w, B.h, 5); ctx.fill(); ctx.restore(); }
    // (with five tabs, OFFERING added (2026-12-09, the user: "edit auto sell can select multiple cards and sell to goddess"), a long label shrinks to fit, never under 7 px)
    const tsz = Math.max(7, Math.min(8.5, 8.5 * (B.w - 6) / Math.max(1, textW(t, 8.5))));
    text(t, B.x + B.w / 2, B.y + B.h / 2 + 0.5, on ? '#ffffff' : '#ffe9a8', tsz); });
  if (tab !== 2) { const s = fmtG(pr.gold || 0), w = textW(s, 8) + 26; gdPill(F.x + F.w - 16 - w, F.y + F.h - 72, w, 16, 'rgba(0,0,0,0.35)', 'rgba(255,210,63,0.4)'); gdCoin(F.x + F.w - 16 - w + 9, F.y + F.h - 64, 4.5); text(s, F.x + F.w - 24, F.y + F.h - 63.5, '#ffd23f', 8, 'right'); text('your gold', F.x + F.w - 22 - w, F.y + F.h - 63.5, '#a8987a', 7, 'right'); }
  if (tab === 0) {
    const e = goddessWeapon(pr, S), g = e.g, y0 = F.y + 46, stats = gearLines(g).filter(q => !q.startsWith('✧')), rc = rankColor(g.tier, now);
    // the display: a velvet cushion in her colour, light turning behind the weapon
    const dw = 104, dh = 112, dx = x0, dy = y0;
    const vel = ctx.createLinearGradient(0, dy, 0, dy + dh); vel.addColorStop(0, `rgba(${Math.round(hr * 0.45)},${Math.round(hg * 0.3)},${Math.round(hb * 0.4)},1)`); vel.addColorStop(1, '#1a0f0a');
    ctx.fillStyle = vel; rrect(ctx, dx, dy, dw, dh, 8); ctx.fill(); ctx.strokeStyle = 'rgba(255,224,138,0.6)'; ctx.lineWidth = 1.2; rrect(ctx, dx + 0.5, dy + 0.5, dw - 1, dh - 1, 8); ctx.stroke();
    ctx.save(); ctx.beginPath(); rrect(ctx, dx + 1, dy + 1, dw - 2, dh - 2, 7); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 8; i++) { const a = now / 6000 + i * Math.PI / 4; ctx.fillStyle = hexA(rc, 0.08); ctx.beginPath(); ctx.moveTo(dx + dw / 2, dy + 50); ctx.arc(dx + dw / 2, dy + 50, 90, a, a + 0.22); ctx.closePath(); ctx.fill(); }
    const ig = ctx.createRadialGradient(dx + dw / 2, dy + 50, 2, dx + dw / 2, dy + 50, 40); ig.addColorStop(0, hexA(rc, 0.45)); ig.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = ig; ctx.fillRect(dx, dy, dw, dh); ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(dx + dw / 2, dy + 78, 30, 6, 0, 0, Math.PI * 2); ctx.fill();
    iconCentered('items', g.icon, dx + dw / 2, dy + 50 + Math.sin(now / 1000) * 2, 52);
    gdPill(dx + dw / 2 - 26, dy + dh - 24, 52, 16, hexA(rc, 0.25), hexA(rc, 0.9)); text(`RANK ${RANKS[g.tier]}`, dx + dw / 2, dy + dh - 15.5, '#ffffff', 7.5);
    // its name and what it gives, as chips
    const tx = dx + dw + 12, tw = W - dw - 12;
    const nl = wrap(g.name, tw, 11); nl.slice(0, 2).forEach((s, i) => text(s, tx, y0 + 12 + i * 14, rc, 11, 'left'));
    let ty = y0 + 12 + Math.min(2, nl.length) * 14; text('one of a kind · made for you', tx, ty, '#c9b89a', 7.5, 'left'); ty += 12;
    const lines = []; stats.forEach(q => wrap(q, tw - 12, 8).forEach(l => lines.push(l)));
    lines.slice(0, 5).forEach((l, i) => { const yy = ty + i * 15; ctx.fillStyle = 'rgba(255,255,255,0.06)'; rrect(ctx, tx, yy - 6, tw, 13, 4); ctx.fill(); ctx.fillStyle = hexA(rc, 0.9); ctx.fillRect(tx, yy - 6, 2, 13); text(l, tx + 8, yy + 0.5, '#f4ead8', 8, 'left'); });
    // against the weapon you carry: a chip per stat, green up, red down
    const cy = y0 + dh + 12, cur = (pr.gear || []).find(q => q.uid === (pr.eq || {}).weapon), diffs = [];
    for (const k of new Set([...Object.keys(g.stats || {}), ...Object.keys((cur && cur.stats) || {})])) { const d = ((g.stats || {})[k] || 0) - ((cur && cur.stats || {})[k] || 0); if (d) diffs.push([k, d]); }
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; rrect(ctx, x0, cy, W, 44, 6); ctx.fill(); ctx.strokeStyle = 'rgba(201,168,90,0.35)'; ctx.lineWidth = 1; rrect(ctx, x0 + 0.5, cy + 0.5, W - 1, 43, 6); ctx.stroke();
    text(cur ? `Compared with your ${cur.name}` : 'You carry no weapon now', x0 + 10, cy + 11, '#c9b89a', 7.5, 'left');
    const cw = Math.min(76, (W - 20 - 6 * 3) / 4);
    diffs.slice(0, 4).forEach(([k, d], i) => { const up = d > 0, bx = x0 + 10 + i * (cw + 6), by = cy + 20;
      gdPill(bx, by, cw, 17, up ? 'rgba(40,110,60,0.55)' : 'rgba(130,40,36,0.55)', up ? 'rgba(143,255,176,0.7)' : 'rgba(255,154,138,0.7)');
      ctx.fillStyle = up ? '#8fffb0' : '#ff9a8a'; ctx.beginPath(); const ax2 = bx + 9, ay2 = by + 8.5; if (up) { ctx.moveTo(ax2 - 3.5, ay2 + 2.5); ctx.lineTo(ax2 + 3.5, ay2 + 2.5); ctx.lineTo(ax2, ay2 - 3); } else { ctx.moveTo(ax2 - 3.5, ay2 - 2.5); ctx.lineTo(ax2 + 3.5, ay2 - 2.5); ctx.lineTo(ax2, ay2 + 3); } ctx.closePath(); ctx.fill();
      text(`${k.toUpperCase()} ${up ? '+' : ''}${Math.round(d * 10) / 10}`, bx + cw / 2 + 5, by + 9, '#ffffff', 7.5); });
    if (!diffs.length) text('the same as yours', x0 + W / 2, cy + 29, '#c9b89a', 7.5);
    const B = gdBuy();
    if (e.sold) text('It is yours — there is no other like it', B.x + B.w, B.y + 12, '#8fffd0', 8, 'right');
    else { gdPrice(B.x - 8, B.y + 12, e.price, (pr.gold || 0) >= e.price); popupButton(B, now); text('BUY', B.x + B.w / 2, B.y + B.h / 2 + 0.5, '#ffffff', 8.5); }
  } else if (tab === 2) drawFoodCardsTab(game, m, now);
  else {
    goddessGifts(pr, S).forEach((g, i) => {
      const B = gdRow(i), sel = (m.cur || 0) === i, can = (pr.gold || 0) >= g.price;
      const rg = ctx.createLinearGradient(B.x, 0, B.x + B.w, 0); rg.addColorStop(0, sel ? `rgba(${hc},0.22)` : 'rgba(255,255,255,0.07)'); rg.addColorStop(1, 'rgba(255,255,255,0.02)');
      ctx.fillStyle = rg; rrect(ctx, B.x, B.y, B.w, B.h, 8); ctx.fill();
      ctx.strokeStyle = sel ? '#ffd860' : 'rgba(201,168,90,0.35)'; ctx.lineWidth = sel ? 1.4 : 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 8); ctx.stroke();
      if (sel) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,216,96,${0.05 + 0.04 * Math.sin(now / 450)})`; rrect(ctx, B.x, B.y, B.w, B.h, 8); ctx.fill(); ctx.restore(); }
      // the medallion
      const ix = B.x + 32, iy = B.y + B.h / 2, mg = ctx.createRadialGradient(ix - 6, iy - 6, 2, ix, iy, 22);
      mg.addColorStop(0, `rgba(${hc},0.55)`); mg.addColorStop(1, 'rgba(30,18,10,0.95)'); ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(ix, iy, 22, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e0b860'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.strokeStyle = 'rgba(255,240,200,0.3)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(ix, iy, 18.5, 0, Math.PI * 2); ctx.stroke();
      if (g.kind === 'bless') text('✦', ix, iy + 1, '#ffffff', 20);
      else if (g.kind === 'card') drawCardBack(ix - 10, iy - 14, 20, 28, now);
      else if (g.kind === 'goods') iconCentered('items', ITEM2_BASE + g.idx, ix, iy, 30);
      else { gdCoin(ix - 4, iy + 3, 8); gdCoin(ix + 4, iy - 3, 8); }
      text(g.name, B.x + 64, B.y + 21, g.bought ? '#8a7a62' : '#ffffff', 9.5, 'left'); text(g.desc, B.x + 64, B.y + 38, '#c9b89a', 7.5, 'left');
      if (g.bought) { ctx.save(); ctx.translate(B.x + B.w - 46, B.y + B.h / 2); ctx.rotate(-0.12); ctx.strokeStyle = '#8fffd0'; ctx.lineWidth = 1.4; rrect(ctx, -32, -10, 64, 20, 4); ctx.stroke(); text('BOUGHT', 0, 0.5, '#8fffd0', 8.5); ctx.restore(); }
      else gdPrice(B.x + B.w - 10, B.y + B.h / 2, g.price, can);
    });
    text('New gifts every day · each one once a day', x0 + W / 2, F.y + F.h - 24, '#a8987a', 7);
  }
  ctx.restore();
  text(['Q / E tabs · Enter buy · Esc leave', 'Q / E tabs · up / down choose · Enter buy · Esc leave', 'Q / E tabs · 1 / 2 / 3 kind · up / down choose · Enter buy (once each) · Esc leave'][tab], VW / 2, F.y + F.h + 12, '#c9b89a', 7);
};
{
  const sm = spawnMonster;
  spawnMonster = (w, zi, initial, Rforce) => {
    const m = sm(w, zi, initial, Rforce);
    if (m && sanctAt(m.x, m.y)) { const i = w.actors.indexOf(m); if (i >= 0) w.actors.splice(i, 1); return null; }   // (no monster appears in a sanctuary)
    return m;
  };
  const st = safeTick;
  safeTick = (game, w, dt) => { const r = st(game, w, dt); try { sanctTick(game, w, dt); } catch (e) { if (!sanctTick.warned) { sanctTick.warned = true; console.warn('goddess', e); } } return r; };
}

// ---- (2026-11-18, the user: "lets scrap the anime gear idea"): the anime sets, their abilities and signature moves, Soul Gear and the
// MELT CARDS tab are gone (the code is kept in _scrapped/). Old saves: an unsold goddess weapon gets its own name back; anything already
// bought stays in the bag as plain gear, and Souls stay for the Summoning Shrine.
{
  const gw = goddessWeapon;
  goddessWeapon = (pr, S) => {
    const e = gw(pr, S);
    if (e && e.g && e.g.anime != null) { delete e.g.anime; if (!e.sold) e.g.name = `${GODDESSES[S.gi][2]} ${CLASSES[pr.cls].weapon}`; }
    return e;
  };
}

;
// ==== js/roadfolk.js ====
'use strict';
// TRAVELLERS ON THE ROAD (2026-11-18, the user: "lets finish making the world more alive", chose "Travellers on the road"). The Wilds had
// monsters, wanderers standing in place with tasks, and nobody simply going somewhere. Now a few peaceful folk walk the areas near you:
//   WHO      a merchant, a pilgrim, a courier (quick), a bard (little notes rise as they walk), a herbalist, an old couple (two of them,
//            side by side) and a child on an adventure; villager sprites from the wanderers' pool, a name tag like townsfolk.
//   HOW      one comes into view at an area's edge every so often (ROAD.every) while fewer than ROAD.want are about, and walks across
//            the area along open ground (a path found on the walkable grid), stopping now and then to look around, then leaves past
//            the far side. A pilgrim whose area holds a goddess (goddess.js) walks to her and rests there a while before going on.
//   GREETING when you pass close, they turn to you and say a line once (a speech bubble, like townsfolk). Enter beside one: a few words,
//            and now and then a small gift (bread, a potion, a little gold), once each.
// Monsters never target them (only players and monsters are foes). Online, only the host has them. Calm: no sound, small bubbles.
const ROAD = { want: 3, every: [6000, 11000], near: 1600, gone: 2200, speed: 26, greet: 64, talk: 30, giftP: 0.3 };
const ROAD_KINDS = [
  { role: 'Merchant', names: ['Bram', 'Odile', 'Corwin'], hi: ['Fine day for the road!', 'Mind the slimes — they nibble my cart wheels.'], talk: ['Buy low, sell high, and walk a great deal in between.', 'Hearthvale pays well for river pearls, if you find any.'] },
  { role: 'Pilgrim', names: ['Ana', 'Brother Tam', 'Ilse'], goddess: true, hi: ['Bless your road.', 'I walk to the goddess. Every step is a prayer.'], talk: ['Rest in her garden when you can. Nothing hunts there.', 'Some walk for wishes. I walk for the walking.'] },
  { role: 'Courier', names: ['Pip', 'Rook', 'Sela'], speed: 1.7, hi: ['Letters! Coming through!', 'Can\'t stop — the mail waits for no one!'], talk: ['Three towns before sundown. Easy.', 'If you see a lost parcel, it\'s probably mine.'] },
  { role: 'Bard', names: ['Lute', 'Melisande', 'Fennick'], notes: true, hi: ['♪ La-la-laa…', 'A song for the road, friend?'], talk: ['I am writing a ballad about a hero. Could be you.', 'Every road has its own tune. This one hums.'] },
  { role: 'Herbalist', names: ['Oona', 'Moss', 'Tilda'], hi: ['These meadows are full of healing leaves.', 'Careful where you step — that is mint!'], talk: ['A pinch of moonflower helps you sleep. Very calm.', 'The grove at dusk smells of rain and honey.'] },
  { role: 'Old couple', names: ['Hal & Greta', 'Wim & Rosa'], pair: true, speed: 0.75, hi: ['Fifty years we have walked this road.', 'Lovely weather, isn\'t it, dear?'], talk: ['We met on this very path. He was lost. Still is.', 'Take your time, young one. The road keeps.'] },
  { role: 'Young explorer', names: ['Nell', 'Toby', 'Kip'], speed: 1.2, hi: ['I\'m going all the way to the next town!', 'Have you seen a butterfly with blue wings?'], talk: ['Mum says I can explore as long as I\'m home for supper.', 'When I grow up I\'ll be a card hunter too!'] },
];
// a walking route across the area: open cells on the world grid, found once (breadth first, inside the area and its edges)
function roadPath(w, R, from, to) {
  const M = w.map, x0 = Math.max(0, R.ox - 2), x1 = Math.min(M.w - 1, R.ox + R.w + 1), y0 = Math.max(0, R.oy), y1 = Math.min(M.h - 1, R.oy + R.h - 1);
  const W = x1 - x0 + 1, ok = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && !M.solid[y * M.w + x] && (!M.reach || M.reach[y * M.w + x]);
  if (!ok(from[0], from[1]) || !ok(to[0], to[1])) return null;
  const prev = new Int32Array(W * (y1 - y0 + 1)).fill(-1), q = [(from[1] - y0) * W + from[0] - x0]; prev[q[0]] = q[0];
  for (let h = 0; h < q.length; h++) {
    const c = q[h], cx = c % W + x0, cy = Math.floor(c / W) + y0; if (cx === to[0] && cy === to[1]) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (!ok(nx, ny)) continue; const j = (ny - y0) * W + nx - x0; if (prev[j] < 0) { prev[j] = c; q.push(j); } }
  }
  let c = (to[1] - y0) * W + to[0] - x0; if (prev[c] < 0) return null;
  const out = []; while (prev[c] !== c) { out.push([(c % W + x0) * T + 8, (Math.floor(c / W) + y0) * T + 10]); c = prev[c]; } out.reverse();
  return out.filter((p, i) => i % 2 === 0 || i === out.length - 1);   // (every other cell: they walk smoothly, not in steps)
}
// an open cell in the area's column band (left or right edge, or a given column), nearest the middle row
function roadCell(w, R, tx) {
  const M = w.map, open = (x, y) => !M.solid[y * M.w + x] && (!M.reach || M.reach[y * M.w + x]), mid = R.oy + Math.floor(R.h / 2);
  for (let d = 0; d < R.h / 2; d++) for (const y of [mid + d, mid - d]) if (y > R.oy && y < R.oy + R.h - 1 && open(tx, y)) return [tx, y];
  return null;
}
function roadSpawn(game, w) {
  const p = w.player, here = regionIndexAt(p.x), regs = [here - 1, here, here + 1].map(i => REGIONS[i]).filter(R => R && R.zone >= 0);
  if (!regs.length) return;
  const about = w.actors.filter(n => n.road), used = new Set(about.map(n => n.road.K.role));   // (a different kind each, so no two Merchant Corwins)
  const R = pick(regs), K = pick(ROAD_KINDS.filter(k => !used.has(k.role))), east = Math.random() < 0.5; if (!K) return;
  let a = roadCell(w, R, east ? R.ox + R.w - 2 : R.ox + 1), b = roadCell(w, R, east ? R.ox + 1 : R.ox + R.w - 2); if (!a || !b) return;
  if (Math.hypot(a[0] * T - p.x, a[1] * T - p.y) < VW / ZOOM / 2 + 40) { [a, b] = [b, a]; if (Math.hypot(a[0] * T - p.x, a[1] * T - p.y) < VW / ZOOM / 2 + 40) return; }   // (they come into view, never pop up beside you)
  if (about.some(n => Math.hypot(n.x - (a[0] * T + 8), n.y - (a[1] * T + 10)) < 90)) return;   // (never two setting out from one spot: their name tags overlapped)
  const S = K.goddess && typeof midStones === 'function' ? midStones(w).find(s => s.R === R) : null;
  let stop = null;   // (the open cell nearest a spot just beside her: the first try often landed on a tree or a flower bed's edge)
  if (S) { const M = w.map, gx = Math.floor(S.gx / T), gy = Math.floor(S.gy / T) + 1, side = Math.random() < 0.5 ? -2 : 2;
    for (let d = 0; d <= 4 && !stop; d++) for (let oy = -d; oy <= d && !stop; oy++) for (let ox = -d; ox <= d && !stop; ox++) { const x = gx + side + ox, y = gy + oy; if (x >= 0 && y >= 0 && x < M.w && y < M.h && !M.solid[y * M.w + x] && (!M.reach || M.reach[y * M.w + x])) stop = [x, y]; } }
  const p1 = stop && roadPath(w, R, a, stop), p2 = stop && roadPath(w, R, stop, b);
  if (!(p1 && p2)) stop = null;   // (no way to her: a plain walk across instead)
  const path = stop ? [...p1, ...p2] : roadPath(w, R, a, b); if (!path || path.length < 6) return;
  const npc = pick(WANDER_NPCS.filter(id => D.npcs[id])), name = pick(K.names), id = 'road' + Math.random().toString(36).slice(2, 7);
  const make = (dx, dy, nid) => { const n = baseActor('npc', 2, a[0] * T + 8 + dx, a[1] * T + 10 + dy); Object.assign(n, { npc: nid, label: `${K.role} ${name}`.replace('Old couple ', ''), role: 'road', h: 26, home: { x: n.x, y: n.y }, ai: { still: true }, road: { id, K, path, i: 0, wait: 0, stop: stop ? stop.map((v, j) => v * T + (j ? 10 : 8)) : null, rested: 0, greeted: false, talked: false, dx, dy } }); w.actors.push(n); return n; };
  const lead = make(0, 0, npc);
  if (K.pair) { const mate = make(14, 4, pick(WANDER_NPCS.filter(x => x !== npc && D.npcs[x]))); mate.road.follow = lead; mate.label = ''; }
}
function roadTick(game, w, dt) {
  if (!w.overworld || w.interior || (game.net && game.net.role === 'guest')) return;
  const p = w.player, folk = w.actors.filter(a => a.road);
  for (const n of folk) {
    const r = n.road; if (n.say && (n.say.t -= dt) <= 0) n.say = null;
    if (Math.abs(n.x - p.x) > ROAD.gone) { n.remove = true; continue; }
    // a partner keeps beside the lead
    if (r.follow) {
      const L = r.follow; if (L.remove || !w.actors.includes(L)) { n.remove = true; continue; }
      const tx = L.x + r.dx, ty = L.y + r.dy, d = Math.hypot(tx - n.x, ty - n.y); n.dir = L.dir;
      if (d > 2) { const sp = Math.min(d, ROAD.speed * 1.2 * dt / 1000); moveBy(w, n, (tx - n.x) / d * sp, (ty - n.y) / d * sp); setAnim(n, 'walk', true); } else setAnim(n, L.anim === 'walk' ? 'walk' : 'idle', true);
      continue;
    }
    const dp = Math.hypot(p.x - n.x, p.y - n.y);
    // greeting: turn to you, a line, once
    if (!r.greeted && dp < ROAD.greet && !p.dead) { r.greeted = true; r.wait = Math.max(r.wait, 1600); n.dir = dirTo(p.x - n.x, p.y - n.y); n.say = { s: pick(r.K.hi), t: 2600 }; }
    if (r.wait > 0) { r.wait -= dt; setAnim(n, 'idle', true); if (dp < ROAD.greet) n.dir = dirTo(p.x - n.x, p.y - n.y); continue; }
    // a pilgrim rests by the goddess a while
    if (r.stop && !r.rested && Math.hypot(r.stop[0] - n.x, r.stop[1] - n.y) < 12) { r.rested = 1; r.wait = 9000; n.dir = 0; if (dp < 200) n.say = { s: 'Thank you, goddess…', t: 2400 }; continue; }
    const q = r.path[r.i]; if (!q) { n.remove = true; continue; }   // (past the far side: on their way)
    const dx = q[0] - n.x, dy = q[1] - n.y, d = Math.hypot(dx, dy), sp = ROAD.speed * (r.K.speed || 1) * dt / 1000;
    if (d < 3) { r.i++; if (Math.random() < 0.03) r.wait = rand(1200, 2600); continue; }   // (now and then a look round)
    const x0 = n.x, y0 = n.y; moveBy(w, n, dx / d * Math.min(sp, d), dy / d * Math.min(sp, d)); n.dir = dirTo(dx, dy); setAnim(n, 'walk', true);
    if (Math.hypot(n.x - x0, n.y - y0) < sp * 0.2) { r.stuck = (r.stuck || 0) + dt; if (r.stuck > 1500) { n.x = q[0]; n.y = q[1]; r.stuck = 0; } } else r.stuck = 0;   // (nudged past whatever blocked them: a monster, a crate)
    if (r.K.notes && Math.random() < dt / 900) (w.particles = w.particles || []).push({ x: n.x + rand(-4, 4), y: n.y - 30, vx: rand(-6, 6), vy: -18, t: 0, life: 1400, col: '#fff3c8', size: 1.6, drag: 0.98 });
  }
  w.roadT = (w.roadT || rand(...ROAD.every)) - dt;
  if (w.roadT <= 0) { w.roadT = rand(...ROAD.every); if (folk.filter(n => !n.road.follow).length < ROAD.want) try { roadSpawn(game, w); } catch (e) {} }
}
// Enter beside one: a few words, and now and then a small gift
function roadTalk(game, w) {
  const p = w.player, n = w.actors.find(a => a.road && !a.road.follow && Math.hypot(a.x - p.x, a.y - p.y) < ROAD.talk + 8); if (!n) return false;
  const r = n.road; n.dir = dirTo(p.x - n.x, p.y - n.y); r.wait = 3000; n.say = { s: pick(r.K.talk), t: 3200 };
  if (!r.talked) {
    r.talked = true;
    if (Math.random() < ROAD.giftP) {
      const pr = game.profile, roll = Math.random();
      if (roll < 0.4 && typeof addItem === 'function') { addItem(pr, 'bread', 1); game.toast(`${n.label}: "Here, for the road." (+1 bread)`, '#ffe9a8'); }
      else if (roll < 0.7 && typeof potionIdx === 'function' && potionIdx(10) != null) { const i = potionIdx(10); pr.goods = pr.goods || {}; pr.goods[i] = (pr.goods[i] || 0) + 1; game.toast(`${n.label}: "Take this, just in case." (+1 potion)`, '#ffe9a8'); }
      else { const g = randi(20, 60); pr.gold = (pr.gold || 0) + g; game.toast(`${n.label}: "For your trouble." (+${g} G)`, '#ffd23f'); }
      game.save();
    }
  }
  return true;
}
{
  const nw = npcWander;
  npcWander = (world, n, dt) => { if (n.road) return; return nw(world, n, dt); };   // (they walk by roadTick)
  const st = safeTick;
  safeTick = (game, w, dt) => { const r = st(game, w, dt); try { roadTick(game, w, dt); } catch (e) { if (!roadTick.warned) { roadTick.warned = true; console.warn('roadfolk', e); } } return r; };
  const wi = wandererInteract;
  wandererInteract = (game, w) => (w && w.overworld && roadTalk(game, w)) || wi(game, w);
}

;
// ==== js/wildfinds.js ====
'use strict';
// SMALL RANDOM FINDS (2026-12-20, the user: "lets add more randomness in the wilds", chose "small random finds" with the daily
// mix in wildsdaily.js). Walking into an area of the Wilds now and then (WFIND.chance) turns up one small surprise somewhere in it,
// rolled fresh on every trip (not from the seed), at most one per area each time the world is made:
//   A LONE CHEST     one more chest on open ground (props.js placeProp: the same checks and art; it can be a mimic as any chest)
//   A LOST SATCHEL   a traveller's dropped things lying in the grass: a trinket, a potion, sometimes gear or a coin (the game's own
//                    drops, which don't fade); a calm line when you first come near
//   A SLEEPING PACK  a few monsters of one kind asleep in a huddle, a soft "z" over them now and then. Walk past at a distance and
//                    they sleep on; come too close and they wake. Strike first and the pack wakes dazed for a moment (an ambush).
//   A GOLDEN BUTTERFLY  a gold butterfly drifting in lazy loops that flutters slowly away as you come near: catch it (walk into it)
//                    for gold and now and then a coin. It flies off after a few minutes. Drawn in pixels like the towns' butterflies.
// Calm, as the game is: no sound, no shake, small text. Online, only the host has them (the world is the host's).
const WFIND = {
  chance: 0.4, kinds: [['chest', 3], ['bag', 3], ['sleep', 2], ['fly', 2]], far: [150, 900],
  sleep: { n: [3, 5], hear: 34, daze: 1400, zEvery: [2600, 4200], zNear: 240 },
  fly: { catch: 14, shy: 72, speed: 24, life: 180000, gold: [80, 60], coin: 0.15, col: '#ffd84a', tip: '#a8700e' },
  bag: { near: 90, gear: 0.3, coin: 0.1 },
};
const wfHost = game => !(game.net && game.net.role === 'guest');
const wfMoody = R => R && R.zone != null && R.zone >= 0 && !R.town && !(typeof isGoddessTown === 'function' && isGoddessTown(R));
// an open spot in the area, a fair way from the hero (on reachable ground, out of rivers and off decks and bridges)
function wfSpot(w, R) {
  const p = w.player;
  for (let t = 0; t < 120; t++) {
    const x = (R.ox + 3 + Math.random() * (R.w - 6)) * T, y = (R.oy + 4 + Math.random() * (R.h - 7)) * T, d = p ? Math.hypot(x - p.x, y - p.y) : 400;
    if (d < WFIND.far[0] || d > WFIND.far[1]) continue;
    if (!mapReach(w.map, x, y) || w.blocked(x, y) || w.blocked(x, y - 12) || w.blocked(x + 12, y) || w.blocked(x - 12, y)) continue;
    if (typeof inRiverAt === 'function' && inRiverAt(x, y)) continue;
    if (typeof onDeck === 'function' && onDeck(w, x, y)) continue;
    let open = true; const tx = Math.floor(x / T), ty = Math.floor(y / T);
    for (let dy = -2; dy <= 2 && open; dy++) for (let dx = -2; dx <= 2; dx++) if (!mapReach(w.map, (tx + dx) * T + 8, (ty + dy) * T + 8)) { open = false; break; }
    if (open) return { x, y };
  }
  return null;
}
function wfRoll(game, w, R) {
  const tot = WFIND.kinds.reduce((t, k) => t + k[1], 0); let r = Math.random() * tot, kind = WFIND.kinds[0][0];
  for (const [k, n] of WFIND.kinds) { r -= n; if (r <= 0) { kind = k; break; } }
  const tier = Math.max(0, Math.min(9, areaRank(R)));
  if (kind === 'chest') { const o = placeProp(w, R, 3, w.player); if (o) { o.wfind = true; w._grid = null; } return; }
  const at = wfSpot(w, R); if (!at) return;
  if (kind === 'bag') {
    const pr = game.profile, B = WFIND.bag, put = (k, item, dx, dy) => w.drops.push({ kind: k, item, x: at.x + dx, y: at.y + dy, keep: true, wfBag: true });
    put('goods', makeGoods(dropRank(tier)), -7, 0); put('potion', { tier: 0 }, 6, 2);
    if (Math.random() < B.gear) put('gear', makeGear(pick(GEAR_SLOTS), dropRank(tier), pr.cls), 0, -6);
    if (Math.random() < B.coin) put('coin', { tier: 9 }, 2, 7);
    (w.wfBags = w.wfBags || []).push({ x: at.x, y: at.y });
  } else if (kind === 'sleep') {
    const Z = ZONES[R.zone], pool = [...Z.mobs, ...(Z.mobs2 || [])].filter(id => D.monsters[id]); if (!pool.length) return;
    const sp = pick(pool), id = 'wfs' + Math.random().toString(36).slice(2, 7), n = randi(WFIND.sleep.n[0], WFIND.sleep.n[1]);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, o = findOpen(w, at.x + Math.cos(a) * 18 + rand(-3, 3), at.y + Math.sin(a) * 10 + rand(-2, 2));
      const m = makeMonster(sp, tier, o.x, o.y); if (!m) continue;
      Object.assign(m, { region: R.zone, area: R.key, home: { x: o.x, y: o.y }, dir: randi(0, 3), sleepy: id });
      w.actors.push(m);
    }
  } else if (kind === 'fly') {
    (w.wfFlies = w.wfFlies || []).push({ x: at.x, y: at.y, hx: at.x, hy: at.y, R, t0: performance.now(), seed: Math.random() * 50, seen: false });
  }
}
// wake a sleeping pack: struck first, it wakes dazed (an ambush); woken by a step too close, it wakes ready
function wfWake(world, id, dazed) {
  for (const a of world.actors) if (a.sleepy === id && !a.dead) {
    a.sleepy = null; a.provoked = true;
    if (dazed) { a.wfDaze = WFIND.sleep.daze; floatText(world, a.x + rand(-4, 4), a.y - (a.h || 26) * (a.scale || 1) - 20, '?', '#fff2b0', 8); }
    else floatText(world, a.x + rand(-4, 4), a.y - (a.h || 26) * (a.scale || 1) - 20, '!', '#ffd0a0', 8);
  }
}
{
  const ai = monsterAI;
  monsterAI = (world, m, dt) => {
    if (m.sleepy) {
      if (m.maxHp && m.hp < m.maxHp) { wfWake(world, m.sleepy, true); }
      else {
        const H = world.actors.find(a => a.kind === 'player' && !a.dead && Math.hypot(a.x - m.x, a.y - m.y) < WFIND.sleep.hear);
        if (H) wfWake(world, m.sleepy, false);
        else {
          m.vx = m.vy = 0; m.state = 'free'; setAnim(m, 'idle', true);
          const p = world.player;
          if (p && Math.hypot(p.x - m.x, p.y - m.y) < WFIND.sleep.zNear && (m.zT = (m.zT == null ? rand(300, 3000) : m.zT) - dt) <= 0) {
            m.zT = rand(...WFIND.sleep.zEvery); floatText(world, m.x + rand(-4, 6), m.y - (m.h || 26) * (m.scale || 1) - 22, 'z', '#d8e4ff', 7);
          }
          return;
        }
      }
    }
    if (m.wfDaze > 0) { m.wfDaze -= dt; m.vx = m.vy = 0; m.state = 'free'; setAnim(m, 'idle', true); return; }
    return ai(world, m, dt);
  };
}
// the frame: the satchel's line, the butterflies' flight and their catching
function wfTick(game, w, dt) {
  const p = w.player; if (!w.overworld || w.interior || !p || !wfHost(game)) return;
  if (w.wfBags) for (const B of w.wfBags) if (!B.said && Math.hypot(B.x - p.x, B.y - p.y) < WFIND.bag.near) { B.said = true; game.toast("A traveller's lost satchel · finders keepers", '#f0dcae'); }
  if (!w.wfFlies || !w.wfFlies.length) return;
  const F = WFIND.fly, now = performance.now();
  for (const b of w.wfFlies) {
    if (now - b.t0 > F.life) { b.gone = true; continue; }
    const t = now / 1000 + b.seed;
    b.x = b.hx + Math.sin(t * 0.41) * 22 + Math.sin(t * 1.1) * 6; b.y = b.hy + Math.sin(t * 0.57 + 1) * 12 + Math.cos(t * 1.4) * 4;
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (!b.seen && d < 200) { b.seen = true; game.toast('A golden butterfly! Catch it', '#ffe27a'); }
    if (d < F.catch) {
      b.gone = true;
      const pr = game.profile, gold = F.gold[0] + b.R.zone * F.gold[1] + randi(0, 30); pr.gold = (pr.gold || 0) + gold;
      let msg = `You caught the golden butterfly! +${gold} G`;
      if (Math.random() < F.coin) { pr.coins = (pr.coins || 0) + 1; msg += ' and a coin'; }
      (w.glints = w.glints || []).push({ x: b.x, y: b.y - 10, t0: now, col: '#ffd23f' });
      game.toast(msg, '#ffe27a'); game.save();
      continue;
    }
    if (d < F.shy) {   // it drifts away from you, slower than you walk, and never onto ground you can't reach
      const k = F.speed * dt / 1000 / (d || 1), nx = b.hx + (b.x - p.x) * k, ny = b.hy + (b.y - p.y) * k * 0.7;
      if (mapReach(w.map, nx, ny) && !w.blocked(nx, ny)) { b.hx = nx; b.hy = ny; }
    }
  }
  w.wfFlies = w.wfFlies.filter(b => !b.gone);
}
function drawWildFlies(world, now) {
  const F = WFIND.fly;
  for (const b of world.wfFlies || []) {
    const t = now / 1000 + b.seed, flap = Math.abs(Math.sin(t * 13)), alt = 12 + Math.sin(t * 1.7) * 3, dir = Math.cos(t * 0.41) >= 0 ? 1 : -1;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(Math.round(b.x - 3), Math.round(b.y), 6, 2);
    ctx.translate(Math.round(b.x), Math.round(b.y - alt)); ctx.scale(dir * 2, 2);   // (twice the towns' butterflies, in whole pixels, so it can be spotted and chased)
    const fx = 0.25 + flap * 0.75;
    for (const sg of [-1, 1]) {
      ctx.save(); ctx.translate(sg < 0 ? 0 : 1, 0); ctx.scale(sg * fx, 1);
      ctx.fillStyle = F.col; ctx.fillRect(0, -4, 2, 1); ctx.fillRect(0, -3, 3, 1); ctx.fillRect(0, -2, 3, 1); ctx.fillRect(0, 0, 2, 1); ctx.fillRect(0, 1, 1, 1);
      ctx.fillStyle = F.tip; ctx.fillRect(2, -4, 1, 1); ctx.fillRect(3, -3, 1, 2); ctx.fillRect(2, 0, 1, 1);
      ctx.restore();
    }
    ctx.fillStyle = '#3a2a30'; ctx.fillRect(0, -3, 1, 4); ctx.fillStyle = 'rgba(58,42,48,0.7)'; ctx.fillRect(-1, -5, 1, 1); ctx.fillRect(1, -5, 1, 1);
    if (Math.sin(t * 2.3) > 0.6) { ctx.fillStyle = '#fff6c8'; ctx.fillRect(dir > 0 ? 3 : -4, -6, 1, 1); }   // (now and then a tiny gold twinkle)
    ctx.restore();
  }
}
{
  const db = drawButterflies;
  drawButterflies = (world, cam, now) => { const r = db(world, cam, now); try { if (world.wfFlies && world.wfFlies.length) drawWildFlies(world, now); } catch (e) {} return r; };
  const st = safeTick;
  safeTick = (game, w, dt) => { const r = st(game, w, dt); try { wfTick(game, w, dt); } catch (e) { if (!wfTick.warned) { wfTick.warned = true; console.warn('wildfinds', e); } } return r; };
  const je = journeyEnter;
  journeyEnter = (game, w, R, prevR, ...rest) => {
    const r = je(game, w, R, prevR, ...rest);
    try {
      if (w && w.overworld && !w.interior && prevR && wfMoody(R) && wfHost(game)) {
        w.wfDone = w.wfDone || {};
        if (!w.wfDone[R.key]) { w.wfDone[R.key] = true; if (Math.random() < WFIND.chance) wfRoll(game, w, R); }
        const V = typeof wdVisitor === 'function' && wdVisitor(R);
        if (V && ZONES[V.zone] && !(w.wfVis = w.wfVis || {})[R.key]) { w.wfVis[R.key] = true; game.toast(`Visitors from the ${ZONES[V.zone].name} roam here today`, '#cfe4ff'); }
      }
    } catch (e) { console.warn('wildfinds', e); }
    return r;
  };
}

;
// ==== js/fusionguide.js ====
'use strict';
// THE FUSION HOW-TO (2026-11-13, the user: "when using fusion, show a how-to guide explaining everything"). Four short pages on a
// cocoa panel, shown the first time you open the merge altar (pr.fusionGuide), and again any time with H or the "? How it works"
// button on the altar. ← → (or click) turn the pages; Esc / Enter on the last page close it.
// It says what the game really does: merging makes the fusion card; the card works INSIDE the Layer (holding LAYER raises the
// Guardian Halo, layerswords.js; Q + E + R bring it into the LAYERED ×4); the Layer's three swords come with the Layer itself.
// (2026-12-07: the C / FUSE button is gone; the old 'C outside the Layer' hint went with it.)
const FGUIDE_PAGES = [
  { title: 'MERGING CARDS', lines: [
    'Pick 2 or 3 cards on this altar and merge them into one FUSION card.',
    'It takes the best rank among them, and one rank higher when you merge 3.',
    'Its power is all of their power together: x1.5 for two cards, x2.2 for three.',
    'A merge can fail (about 1 in 10 at rank F, nearly 1 in 2 at SSS+), and then the cards break.',
    'PROTECT (T) pays a little gold first: if the merge fails, your cards are kept.'] },
  { title: 'SETTING YOUR FUSION CARD', lines: [
    'Your fusion card is the 4th card on your skill bar, right of the LAYER button.',
    'Tap FUSION in the Spell Deck (Tab) to choose the card, or equip it right after a merge.',
    'The gold bar over your skills fills as you land hits; spells fill it faster.',
    'The fusion card does its work inside the LAYER: see the next pages.'] },
  { title: 'THE LAYER', lines: [
    'Press V (or Space; LAYER on a phone) when it is ready: you transcend for 20 seconds.',
    'Your hair and outfit turn white, your spells hit harder,',
    'and three little swords of your element hover behind you, slicing the nearest foe now and then.',
    'Afterwards the Layer rests for a while before it is ready again.'] },
  { title: 'FUSION IN THE LAYER', lines: [
    'While Layered, Q / E / R pick spells: press V again to fire them all at once, 1.8x as strong.',
    'Pick all three and your fusion card joins too: the CARD ×4 LAYER slashes the enemy, up to 30 hits at SSS+.',
    'Or, with nothing picked, hold V: your fusion card raises the GUARDIAN HALO, which takes hits for you.',
    'Either way the fusion card works once per Layer; a stronger card hits harder and holds longer.',
    'ONE MAN ARMY: a chance as you transcend. A circuit field opens; your cards circle it, and lances hit every foe inside.'] },
];
const FGUIDE = { x: 90, y: 60, w: 460, h: 230, btn: { x: 14, y: 12, w: 132, h: 14 } };   // (top left: clear of the slots and the card grid)
function fguideOpen(m) { m.guide = { page: 0, t: performance.now() }; }
{
  const mm = mergeMenu;
  mergeMenu = (...a) => { const m = mm(...a); const pr = window.GAME && GAME.profile; if (pr && !pr.fusionGuide) { pr.fusionGuide = true; fguideOpen(m); } return m; };
  const uf = updateFusion;
  updateFusion = (game, m, dt) => {
    if (m.guide) {
      const G = m.guide, n = FGUIDE_PAGES.length;
      if (hit('ArrowRight', 'KeyD') || (mouse.click && mouse.x > VW / 2)) G.page = Math.min(n - 1, G.page + 1);
      else if (hit('ArrowLeft', 'KeyA') || (mouse.click && mouse.x <= VW / 2)) G.page = Math.max(0, G.page - 1);
      if (hit('Escape') || (hit('Enter', 'Space') && G.page === n - 1)) m.guide = null;
      else if (hit('Enter', 'Space')) G.page++;
      mouse.click = false; return;
    }
    if (!m.result && !m.fail && (hit('KeyH') || clicked(FGUIDE.btn.x, FGUIDE.btn.y, FGUIDE.btn.w, FGUIDE.btn.h))) { fguideOpen(m); mouse.click = false; return; }
    return uf(game, m, dt);
  };
  const df = drawFusion;
  drawFusion = (game, m, now) => {
    const r = df(game, m, now);
    if (!m.result && !m.fail) { const B = FGUIDE.btn; ctx.fillStyle = 'rgba(58,36,20,0.92)'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill(); text('? How fusion works (H)', B.x + B.w / 2, B.y + B.h / 2 + 0.5, '#ffe9a8', 7); }
    if (!m.guide) return r;
    const G = m.guide, P = FGUIDE_PAGES[G.page], F = FGUIDE, k = Math.min(1, (performance.now() - G.t) / 220);
    ctx.save(); ctx.globalAlpha = k;
    ctx.fillStyle = 'rgba(8,4,2,0.6)'; ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = typeof WIN_FILL !== 'undefined' ? WIN_FILL : 'rgba(36,22,14,0.97)'; rrect(ctx, F.x, F.y, F.w, F.h, 8); ctx.fill();
    ctx.strokeStyle = '#c9a85a'; ctx.lineWidth = 1.2; rrect(ctx, F.x + 0.5, F.y + 0.5, F.w - 1, F.h - 1, 8); ctx.stroke();
    text(`HOW FUSION WORKS · ${G.page + 1} / ${FGUIDE_PAGES.length}`, F.x + F.w / 2, F.y + 16, '#c9b89a', 7);
    goldTitle(P.title, F.x + F.w / 2, F.y + 36, 12, now);
    let y = F.y + 62;
    for (const L of P.lines) {   // (wrapped to the panel)
      const words = trSplit(L), sp = trSp(); let cur = '';
      for (const wd of words) { const t = cur ? cur + sp + wd : wd; if (textW(t, 8) > F.w - 48 && cur) { text(cur, F.x + 24, y, '#f4ead8', 8, 'left'); y += 12; cur = wd; } else cur = t; }
      text(cur, F.x + 24, y, '#f4ead8', 8, 'left'); y += 17;
    }
    for (let i = 0; i < FGUIDE_PAGES.length; i++) { ctx.fillStyle = i === G.page ? '#ffd860' : '#6a5a48'; ctx.beginPath(); ctx.arc(F.x + F.w / 2 + (i - 1.5) * 12, F.y + F.h - 26, 3, 0, Math.PI * 2); ctx.fill(); }
    text(G.page < FGUIDE_PAGES.length - 1 ? '← → turn the page · Enter next · Esc close' : '← back · Enter / Esc close', F.x + F.w / 2, F.y + F.h - 12, '#c9b89a', 7);
    ctx.restore();
    return r;
  };
}

;
// ==== js/bondpick.js ====
'use strict';
// AN EASIER WAY TO PICK PARTNER SKILLS (2026-11-13, the user's list: "better way to pick out partner skills"). The Bond Card list
// was one long scroll of up to 99 cards, five at a time, in level order.
//   KINDS     five little tabs under the card on the choosing screen: ALL · HIT · GUARD · HEAL · BOOST (Q / E, LB / RB, or click).
//             A card's kind comes from what it does (the last word of its name: Burst, Lance, Rain hit; Cry, Bulwark, Ward guard…).
//   ORDER     the cards you own come strongest first (rank, then the later, harder-hitting cards), the ones still to come last.
//   AUTO      on the Bond Cards page, AUTO (V) fills all six slots with a balanced set from what you own: three that hit, one that
//             guards, one that heals and one that boosts (a slot with no card of that kind takes the next strongest).
const BOND_KINDS = [
  { id: 'all', label: 'ALL' }, { id: 'hit', label: 'HIT', col: '#ff9a7a' }, { id: 'guard', label: 'GUARD', col: '#b8c8ff' },
  { id: 'heal', label: 'HEAL', col: '#8fffb0' }, { id: 'boost', label: 'BOOST', col: '#ffd27a' }];
const BOND_KIND_OF = { Burst: 'hit', Lance: 'hit', Rain: 'hit', Cry: 'guard', Bulwark: 'guard', Ward: 'guard', Light: 'heal', Purge: 'heal', Anthem: 'boost', Tempo: 'boost', Focus: 'boost' };
const BOND_STARTER_KIND = { rally: 'guard', iron: 'guard', mend: 'heal' };
function bondKind(c) { return BOND_STARTER_KIND[c.id] || BOND_KIND_OF[String(c.name).split(' ').pop()] || 'hit'; }
const bondStrength = (P, c) => bondRank(P, c.id) * 1000 + (c.lv || 0);
const bondChip = i => { const w = 36, gap = 2, x0 = PU_L.x + (PU_L.w - (w * 5 + gap * 4)) / 2; return { x: x0 + i * (w + gap), y: PU_L.y + 238, w, h: 12 }; };
const bondAutoBtn = () => ({ x: PU_R.x + PU_R.w - 136, y: PU_R.y + 250, w: 58, h: 16, label: 'AUTO (V)', primary: false, col: '#8fffd0' });
function bondAutoPick(game) {
  const P = partnerOf(game.profile), B = bondOf(P);
  const own = BOND_ALL.filter(c => bondOwned(P, c)).sort((a, b) => bondStrength(P, b) - bondStrength(P, a));
  const out = [], take = kind => { const c = own.find(q => !out.includes(q.id) && (!kind || bondKind(q) === kind)); if (c) out.push(c.id); };
  ['hit', 'guard', 'heal', 'boost', 'hit', 'hit'].forEach(take);
  while (out.length < BOND.slots && out.length < own.length) take(null);
  while (out.length < BOND.slots) out.push(null);
  B.on = out; game.save();
  game.toast(`${P.name}: a balanced set of Bond Cards — 3 hit, 1 guards, 1 heals, 1 boosts`, '#8fffd0');
}
{
  const br = bondRows;
  bondRows = (P, pick) => {
    const rows = br(P, pick); if (pick.kind !== 'bond') return rows;
    const f = BOND_KINDS[pick.f || 0].id, none = rows.filter(r => r.none), own = rows.filter(r => r.c && !r.locked), later = rows.filter(r => r.locked);
    const keep = r => f === 'all' || bondKind(r.c) === f;
    own.sort((a, b) => (b.c.id === bondOf(P).on[pick.slot]) - (a.c.id === bondOf(P).on[pick.slot]) || bondStrength(P, b.c) - bondStrength(P, a.c));
    return [...none, ...own.filter(keep), ...later.filter(keep)];
  };
  const up = updateBondPick;
  updateBondPick = (game, m) => {
    const pick = m.pick;
    if (pick && pick.kind === 'bond' && !pick.ask) {
      let f = pick.f || 0;
      if (hit('KeyE')) f = (f + 1) % BOND_KINDS.length; else if (hit('KeyQ')) f = (f + BOND_KINDS.length - 1) % BOND_KINDS.length;
      BOND_KINDS.forEach((_, i) => { const C = bondChip(i); if (clicked(C.x, C.y, C.w, C.h)) { f = i; mouse.click = false; } });
      if (f !== (pick.f || 0)) { pick.f = f; pick.cur = 0; pick.scroll = 0; return; }
    }
    return up(game, m);
  };
  const dp = drawBondPick;
  drawBondPick = (game, m, now) => {
    const r = dp(game, m, now), pick = m.pick; if (!pick || pick.kind !== 'bond' || pick.ask) return r;
    BOND_KINDS.forEach((K, i) => {
      const C = bondChip(i), on = (pick.f || 0) === i;
      ctx.fillStyle = on ? 'rgba(255,216,96,0.9)' : 'rgba(40,26,16,0.92)'; rrect(ctx, C.x, C.y, C.w, C.h, 3); ctx.fill();
      ctx.strokeStyle = on ? '#fff3c8' : (K.col || '#8a7a62'); ctx.lineWidth = 0.8; rrect(ctx, C.x + 0.4, C.y + 0.4, C.w - 0.8, C.h - 0.8, 3); ctx.stroke();
      text(K.label, C.x + C.w / 2, C.y + C.h / 2 + 0.5, on ? '#2a1808' : (K.col || '#e8e0d0'), 7);
    });
    return r;
  };
  const ut = updateBondTab;
  updateBondTab = (game, m, k) => {
    const A = bondAutoBtn();
    if (hit('KeyV') || clicked(A.x, A.y, A.w, A.h)) { bondAutoPick(game); mouse.click = false; return; }
    return ut(game, m, k);
  };
  const dt = drawBondTab;
  drawBondTab = (game, m, now, ...rest) => { const r = dt(game, m, now, ...rest); popupButton(bondAutoBtn(), now); return r; };
}

;
// ==== js/tidyworld.js ====
'use strict';
// NOTHING HANGS OVER WATER OR A BRIDGE (2026-11-13, the user: "trees overlapping other tiles, make sure in all zones tiles aren't
// placed bad and nothing overlaps anything"). Many trees of the Wilds stood so their picture reached past their own ground: the pines
// on a map's first row, or along its left and right edge (edgeForest), had their crowns over the river or the sea beside the area,
// and some stood over the bridges and the paths up to the side areas. Once the overworld is built (makeOverworld), every standing
// object taller than TIDY.minH is checked against a grid of the Wilds marking water, bridge decks and side-area paths:
//   - it slides the shortest way (up to TIDY.max px, in TIDY.step px steps) until no part of its picture covers one of them, but
//     only onto ground that is already solid (a wall), so no path is ever blocked and no trunk stands in the open without collision;
//   - if no slide clears it, it is left out; one standing in the open takes its trunk's solid cells with it (no invisible wall),
//     never opening water; one inside a wall leaves the wall as it is.
// Clouds (049) and things drawn flat on the ground (decks, bridges) are left as they are. The grid is built once per world (a few
// hundred ms); the result is the same for every player in a room (it depends only on the world).
const TIDY = { minH: 20, max: 40, step: 4, skip: new Set(['049']), inset: 0.12, top: 0.2, stepTiles: 96 };
let TIDY_GRID = null, TIDY_JOB = null;
// (2026-11-29, smoother start-up) the grid is built by tidyGridSteps, a row of tiles a step: main.js's start-up runs it a slice at a
// time with breaths for the loading screen (it took ~4 s in one go inside the first makeOverworld); tidyGrid finishes whatever is
// left at once. The same grid either way: the same checks, in the same order.
function* tidyGridSteps() {
  const W = WILDS.w, H = WILDS.h, g = new Uint8Array(W * H), seed = WORLD_SEED;   // 1 water, 2 bridge / path
  // (a step every TIDY.stepTiles tiles: a whole row was ~25 ms here, ~100 ms on a CPU four times slower)
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) { if (waterAtPx(tx * T + 8, ty * T + 8)) g[ty * W + tx] = 1; if ((tx + 1) % TIDY.stepTiles === 0 || tx === W - 1) yield; }
  for (const b of WILDS.bridges) if (b) for (let ty = b.y - 1; ty <= b.y + bridgeRows(b); ty++) for (let tx = b.x0; tx <= b.x1; tx++) if (tx >= 0 && ty >= 0 && tx < W && ty < H) g[ty * W + tx] = 2;
  for (const R of REGIONS) for (const u of R.subs || []) for (const [x, y] of u.path || []) for (const dx of [-1, 0, 1]) if (x + dx >= 0 && x + dx < W && y >= 0 && y < H) g[y * W + x + dx] = 2;
  TIDY_GRID = { seed, g, W, H }; TIDY_JOB = null;
}
// the job under way (one at a time, for this world seed), so a slice-by-slice build and an at-once finish share their work
function tidyGridJob() {
  if (TIDY_GRID && TIDY_GRID.seed === WORLD_SEED) return null;
  if (!TIDY_JOB || TIDY_JOB.seed !== WORLD_SEED) TIDY_JOB = { seed: WORLD_SEED, it: tidyGridSteps() };
  return TIDY_JOB.it;
}
function tidyGrid() {
  if (TIDY_GRID && TIDY_GRID.seed === WORLD_SEED) return TIDY_GRID;
  const it = tidyGridJob(); if (it) for (let s = it.next(); !s.done; s = it.next()) {}
  return TIDY_GRID;
}
// does the picture of o, moved by (dx, dy), cover water, a bridge or a path? (its outer edges and its top fifth may: leaves are thin there)
function tidyHits(G, o, r, dx, dy) {
  const x0 = o.x + dx + r[4] + r[2] * TIDY.inset, x1 = o.x + dx + r[4] + r[2] * (1 - TIDY.inset), y0 = o.y + dy + r[5] + r[3] * TIDY.top, y1 = o.y + dy + r[5] + r[3] - 2;
  for (let ty = Math.floor(y0 / T); ty <= Math.floor(y1 / T); ty++) for (let tx = Math.floor(x0 / T); tx <= Math.floor(x1 / T); tx++) {
    if (tx < 0 || ty < 0 || tx >= G.W || ty >= G.H) return true;
    if (G.g[ty * G.W + tx]) return true;
  }
  return false;
}
// the grid, and the game's own wider checks for a bridge's landings (onRiverBridge) and the boardwalks up to side areas (overBoardwalk)
function tidyBad(G, o, r, dx, dy, walks) {
  if (tidyHits(G, o, r, dx, dy)) return true;
  if (onRiverBridge({ bank: o.bank, fi: o.fi, x: o.x + dx, y: o.y + dy })) return true;
  const ox0 = o.x + dx + r[4], ox1 = ox0 + r[2], oy0 = o.y + dy + r[5], oy1 = oy0 + r[3];   // (overBoardwalk's own boxes, worked out once)
  return walks.some(([px0, px1, py0, py1]) => ox0 < px1 && ox1 > px0 && oy0 < py1 && oy1 > py0);
}
function tidyOverlaps(w) {
  const subs = REGIONS.flatMap(R => R.subs || []).filter(u => u.path && u.path.length).map(u => { const xs = u.path.map(q => q[0]), ys = u.path.map(q => q[1]); return [Math.min(...xs) * T - 2, (Math.max(...xs) + 1) * T + 2, Math.min(...ys) * T - 8, (Math.max(...ys) + 1) * T + 4]; });
  const G = tidyGrid(), map = w.map, solidAt = (px, py) => { const tx = Math.floor(px / T), ty = Math.floor(py / T); return tx >= 0 && ty >= 0 && tx < map.w && ty < map.h && !!map.solid[ty * map.w + tx]; };
  const shifts = []; for (let d = TIDY.step; d <= TIDY.max; d += TIDY.step) for (const [sx, sy] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) shifts.push([sx * d, sy * d]);
  shifts.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  let moved = 0, gone = 0; const keep = [];
  const z2 = REGIONS.filter(R => (WG_MAPS[R.map] || {}).z2field || (typeof isGoddessTown === 'function' && isGoddessTown(R))).map(R => [R.ox * T, (R.ox + R.w) * T]);   // (a whole Zenonia 2 map is laid out as its makers drew it, a goddess town as worldgen.js built it: nothing moved)
  for (const o of w.objects) {
    if (z2.some(([a, b]) => o.x >= a && o.x < b)) { keep.push(o); continue; }
    if (o.ground || o.draw || TIDY.skip.has(o.bank) || o.hoard || o.chest) { keep.push(o); continue; }
    // (LAG REPORTS CDHWUX + WKBECS, 2026-12-12: an object from the maps (world.js OW_PLAN, OW_SRC) is checked once; what was found is
    // kept on its plan entry, E.tidy, for the next build: 'ok', 'gone', or the slide { s }. The grid and the pictures never change and
    // the walls only ever open, so a slide that still lands on a wall is still the first that works, and one left out stays out;
    // a slide whose wall has opened since is looked for again, as before)
    const E = typeof OW_SRC !== 'undefined' ? OW_SRC.get(o) : null, K = E ? E.tidy : null;
    if (K === 'ok') { keep.push(o); continue; }
    const r = objRec(o.bank, o.fi);
    if (!K && (!r || r[3] < TIDY.minH || !tidyBad(G, o, r, 0, 0, subs))) { if (E) E.tidy = 'ok'; keep.push(o); continue; }
    const fits = ([dx, dy]) => !tidyBad(G, o, r, dx, dy, subs) && solidAt(o.x + dx, (o.bottom ?? o.y) + dy - 4);
    const s = K === 'gone' ? null : K && K.s && solidAt(o.x + K.s[0], (o.bottom ?? o.y) + K.s[1] - 4) ? K.s : shifts.find(fits);
    if (E) E.tidy = s ? { s } : 'gone';
    if (s) {
      const [dx, dy] = s; o.x += dx; o.y += dy; if (o.bottom != null) o.bottom += dy; if (o.sortY != null) o.sortY += dy;
      if (o.box) { o.box.x += dx; o.box.y += dy; }
      moved++; keep.push(o); continue;
    }
    if (o.box) {   // a tree out in the open leaves no invisible wall (its trunk's cells open, never over water); one inside a wall leaves the wall
      const fx = Math.floor(o.x / T), fy = Math.floor(((o.bottom ?? o.y) - 4) / T);
      const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !solidAt((fx + dx) * T + 8, (fy + dy) * T + 8));
      if (open) for (let x = Math.floor((o.x - 20) / T); x <= Math.floor((o.x + 20) / T); x++) for (const ty of [fy, fy - 1]) {
        if (x < 0 || ty < 0 || x >= map.w || ty >= map.h || G.g[ty * G.W + x] === 1) continue;
        map.solid[ty * map.w + x] = 0; if (map.reach) map.reach[ty * map.w + x] = 1;
      }
    }
    gone++;
  }
  w.objects = keep; w.tidy = { moved, gone };
}
{
  const mo = makeOverworld;
  makeOverworld = (...a) => { const w = mo(...a); try { tidyOverlaps(w); } catch (e) { console.warn('tidyworld:', e); } return w; };
}
// LAMPS LOST IN THE TREES (2026-11-20, the user: "make sure nothing overlaps"): in the Dark Woods about one lamp post in three stood
// inside a pine's picture, its head poking out of the needles. A lamp whose picture a tree covers is left out (it lit nothing there);
// the cell its post stood on opens again when it stands in the open, so it leaves no invisible wall.
function tidyLamps(w) {
  const rl = objRec('006', 0); if (!rl) return 0;
  const trees = new Map(); for (const o of w.objects) if (o.bank === '001' && !o.ground) { const r = objRec(o.bank, o.fi); if (!r || r[3] < 40) continue; const c = Math.floor(o.x / 64); (trees.get(c) || trees.set(c, []).get(c)).push([o.x + r[4], o.y + r[5], r[2], r[3]]); }
  const map = w.map, solidAt = (tx, ty) => tx >= 0 && ty >= 0 && tx < map.w && ty < map.h && !!map.solid[ty * map.w + tx];
  let gone = 0;
  w.objects = w.objects.filter(o => {
    if (o.bank !== '006' || o.fi !== 0 || o.tgLamp) return true;
    const lx = o.x + rl[4], ly = o.y + rl[5], c = Math.floor(o.x / 64);
    const hid = [c - 1, c, c + 1].some(k => (trees.get(k) || []).some(([tx, ty, tw, th]) => Math.min(lx + rl[2], tx + tw) - Math.max(lx, tx) > 4 && Math.min(ly + rl[3], ty + th) - Math.max(ly, ty) > 10));
    if (!hid) return true;
    const fx = Math.floor(o.x / T), fy = Math.floor(((o.bottom ?? o.y) - 4) / T);
    if (o.box && solidAt(fx, fy) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !solidAt(fx + dx, fy + dy)) && !waterAtPx(fx * T + 8, fy * T + 8)) { map.solid[fy * map.w + fx] = 0; if (map.reach) map.reach[fy * map.w + fx] = 1; }
    gone++; return false;
  });
  return gone;
}
{
  const mo = makeOverworld;
  makeOverworld = (...a) => { const w = mo(...a); try { w.tidyLamps = tidyLamps(w); } catch (e) { console.warn('tidyLamps:', e); } return w; };
}
// NO INVISIBLE WALLS (2026-12-05, the user: "WAY TO MANY INVISIBLE WALLS", then BUILD IT). Many blocked tiles of the Wilds had
// nothing on them. Most were left when a tree was taken away: placeSites (sites.js) clears the trees where a site goes, but their
// trunk tiles stayed blocked, as thin walls in open grass. The rest were blocked grass in the maps themselves, and gaps in a map's
// top or bottom row beside the lake. Once the Wilds are built, openWalls opens every such tile. A tile opens when:
//   - it is blocked, inside a zone's area (never a town), and not its map's first or last column (the river banks);
//   - nothing stands on it: no object's picture covers it, and it is not water or a river;
//   - its own map draws plain ground there: no overlay (cliffs, ledges, lips) and a ground tile that is walkable elsewhere in that map;
//   - it touches open ground (so a wall is opened from its open side, a tile at a time, until nothing is left).
// A map's top or bottom row also opens where the tile beyond it is water (the water blocks there). Bridge landings are left alone,
// because towngates.js puts its lamps and signs there. Mock-ups: _mockups/rivers_walls_*.jpg.
const OPEN_WALLS = { passes: 12, landing: 4 };
function openWalls(w) {
  const map = w.map, W = map.w, H = map.h, cov = new Uint8Array(W * H);
  for (const o of w.objects) {
    const r = objRec(o.bank, o.fi);
    if (r) { const x0 = o.x + r[4], y0 = o.y + r[5];
      for (let ty = Math.max(0, Math.floor((y0 + 2) / T)); ty <= Math.min(H - 1, Math.floor((y0 + r[3] - 3) / T)); ty++) for (let tx = Math.max(0, Math.floor((x0 + 2) / T)); tx <= Math.min(W - 1, Math.floor((x0 + r[2] - 3) / T)); tx++) cov[ty * W + tx] = 1; }
    const b = o.box; if (b) for (let ty = Math.max(0, Math.floor(b.y / T)); ty <= Math.min(H - 1, Math.floor((b.y + b.h) / T)); ty++) for (let tx = Math.max(0, Math.floor(b.x / T)); tx <= Math.min(W - 1, Math.floor((b.x + b.w) / T)); tx++) cov[ty * W + tx] = 1;
    if (!r && !b) { const tx = Math.floor(o.x / T), ty = Math.floor(((o.bottom ?? o.y) - 4) / T); for (let dy = -2; dy <= 0; dy++) for (let dx = -1; dx <= 1; dx++) if (tx + dx >= 0 && ty + dy >= 0 && tx + dx < W && ty + dy < H) cov[(ty + dy) * W + tx + dx] = 1; }
  }
  const L = OPEN_WALLS.landing;
  for (const bd of WILDS.bridges) if (bd) for (let ty = bd.y - L; ty <= bd.y + bridgeRows(bd) + L; ty++) for (let tx = bd.x0 - L; tx <= bd.x1 + L; tx++) if (tx >= 0 && ty >= 0 && tx < W && ty < H) cov[ty * W + tx] = 1;
  const sol = (x, y) => x < 0 || y < 0 || x >= W || y >= H || !!map.solid[y * W + x];
  const wet = (x, y) => waterAtPx(x * T + 8, y * T + 8) || inRiverAt(x * T + 8, y * T + 8);
  const walk = new Map(), walkable = M => { let s = walk.get(M); if (!s) { s = new Set(); for (let i = 0; i < M.w * M.h; i++) if (!M.solid[i]) s.add(M.ground[i] & 0xff); walk.set(M, s); } return s; };
  const plain = (R, x, y) => {   // the map (or stacked map) that draws (x, y): plain ground there?
    let q = R; for (const u of R.subs || []) if (x >= u.ox && x < u.ox + u.w && y >= u.oy && y < u.oy + u.h) q = u;
    const M = MAPS[q.map || q.key]; if (!M) return false; const i = (y - q.oy) * M.w + (x - q.ox); if (i < 0 || i >= M.w * M.h) return false;
    return !(M.overlay[i] & 0xff) && walkable(M).has(M.ground[i] & 0xff);
  };
  const areas = REGIONS.filter(R => R.zone >= 0 && !R.town && !(typeof isGoddessTown === 'function' && isGoddessTown(R)));
  const open = (x, y) => { map.solid[y * W + x] = 0; if (map.reach) map.reach[y * W + x] = 1; };
  let n = 0;
  // (2026-12-25: the tiles that may open are listed once, in the old order; only whether they are still blocked and touch open ground
  // changes from pass to pass, so each pass goes through that short list and not through the whole of the Wilds again)
  let may = null;
  for (let p = 0; p < OPEN_WALLS.passes; p++) {
    let k = 0;
    if (!may) { may = []; for (const R of areas) for (let y = R.oy + 1; y < R.oy + R.h - 1; y++) for (let x = R.ox + 1; x < R.ox + R.w - 1; x++) { const i = y * W + x; if (map.solid[i] && !cov[i] && !wet(x, y) && plain(R, x, y)) may.push(i); } }
    for (const i of may) {
      if (!map.solid[i]) continue; const x = i % W, y = (i - x) / W;
      if (!sol(x + 1, y) || !sol(x - 1, y) || !sol(x, y + 1) || !sol(x, y - 1)) { open(x, y); k++; }
    }
    n += k; if (!k) break;
  }
  for (const R of areas) for (const [y, out, inn] of [[R.oy, R.oy - 1, R.oy + 1], [R.oy + R.h - 1, R.oy + R.h, R.oy + R.h - 2]]) for (let x = R.ox + 1; x < R.ox + R.w - 1; x++) {
    const i = y * W + x; if (!map.solid[i] || cov[i] || sol(x, inn) || !wet(x, out) || wet(x, y) || !plain(R, x, y)) continue;
    open(x, y); n++;
  }
  w._grid = null;
  return n;
}
{
  const mo = makeOverworld;
  makeOverworld = (...a) => { const w = mo(...a); try { w.openedWalls = openWalls(w); } catch (e) { console.warn('openWalls:', e); } return w; };
}

;
// ==== js/wildswalk.js ====
'use strict';
// FEWER INVISIBLE WALLS IN THE WILDS (2026-12-07, the user: "Way to many invisible walls/collision", then "the walls are in the
// wilds"). Two kinds of block were found that you could not see coming:
//   1 WALLS LEFT BY TREES THAT ARE GONE: the area maps the Wilds are stitched from mark each tree's ground solid, and pines carry
//     no box of their own (their map cells are their collision). The thinning and tidying passes leave out about 4,000 of the
//     maps' trees, but their cells stayed solid: a wall on bare grass, or under the edge of a neighbour's leaves. A solid cell
//     opens when, in a Wild area: its ground is one of that area's common open-ground tiles (so cliffs, water and walls never
//     open), nothing is laid over it, it is no object's footprint (a tree's trunk, +-14 px round its foot; a rock's, hut's or
//     crate's whole base), at most one picture covers it (where crowns overlap, in a forest, it stays shut), it is not water,
//     and it touches open ground (or one more cell in from it).
//   2 LONE BUSHES: the white flower bush 43:0 and the small bush 11:0 are hedge pieces as well as scattered decoration. A hedge
//     (two or more side by side) still blocks; a lone one is walked through like the flowers.
// Run once per overworld (makeOverworld), after everything is placed. WALK.on = false leaves the Wilds as they were.
const WALK = { on: true, share: 0.04, bushes: new Set(['043:0', '011:0']), near: 22, nearY: 14, pad: 8, trunk: 14, trunkH: 28, tall: 1.4, depth: 2, skip: new Set(['049']) };
// which pixels of an object's picture are drawn (cut once per frame from the atlas; null if the atlas cannot be read: its box counts)
const WALK_MASK = new Map();
function walkMask(f) {
  if (WALK_MASK.has(f)) return WALK_MASK.get(f);
  let A = null;
  try {
    const im = img(D.objects.img);
    if (im && im.width) {
      const c = document.createElement('canvas'); c.width = f[2]; c.height = f[3];
      const g = c.getContext('2d'); g.drawImage(im, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]);
      const d = g.getImageData(0, 0, f[2], f[3]).data, a = new Uint8Array(f[2] * f[3]);
      for (let k = 0; k < a.length; k++) a[k] = d[k * 4 + 3] > 60 ? 1 : 0;
      A = { w: f[2], h: f[3], a };
    }
  } catch (e) { A = null; }
  WALK_MASK.set(f, A); return A;
}
function wildsWalk(w) {
  if (!WALK.on || !w || !w.map || !w.objects) return;
  const m = w.map, regs = REGIONS.filter(r => r.zone >= 0 && r.zone < 5 && !r.town && r.key !== 'town' && MAPS[r.map]);
  const inWild = x => regs.some(R => x >= R.ox * T && x < (R.ox + R.w) * T);
  // 2 lone bushes
  const hedge = w.objects.filter(o => o.box && (o.bank === '043' || o.bank === '011') && inWild(o.x)), bush = hedge.filter(o => WALK.bushes.has(o.bank + ':' + o.fi));
  let bushes = 0;
  // (2026-12-25: every bush was held against every hedge piece of the Wilds, ~60 ms a build; now only against those in its own and
  // the two neighbouring strips, WALK.near wide: the same answers)
  const strips = new Map(), strip = x => Math.floor(x / WALK.near); for (const q of hedge) { const k = strip(q.x), L = strips.get(k); if (L) L.push(q); else strips.set(k, [q]); }
  for (const o of bush) {   // (a hedge alternates 11:0 and 11:1: any hedge piece beside it makes it a hedge)
    const s = strip(o.x), twin = [s - 1, s, s + 1].some(k => (strips.get(k) || []).some(q => q !== o && Math.abs(q.x - o.x) < WALK.near && Math.abs(q.bottom - o.bottom) < WALK.nearY));
    if (!twin) { o.box = null; o.walkThrough = true; bushes++; }
  }
  // 1 walls left by trees that are gone (the map is kept between visits: its cells open once)
  let cells = 0;
  if (m._walked) { w._walkStats = { bushes, cells: m._walked }; return; }
  const foot = new Uint8Array(m.w * m.h), cover = new Uint8Array(m.w * m.h);   // some object's footprint / how many pictures are drawn over the cell's middle
  const mark = (x0, x1, y0, y1) => {
    for (let ty = Math.max(0, Math.ceil((y0 - 8) / T)); ty <= Math.min(m.h - 1, Math.floor((y1 - 8) / T)); ty++)
      for (let tx = Math.max(0, Math.ceil((x0 - 8) / T)); tx <= Math.min(m.w - 1, Math.floor((x1 - 8) / T)); tx++) foot[ty * m.w + tx] = 1;
  };
  for (const o of w.objects) {
    if (o.ground || o.walkThrough || !inWild(o.x)) continue;
    const b = o.box; if (b) mark(b.x - WALK.pad, b.x + b.w + WALK.pad, b.y - WALK.pad, b.y + b.h + WALK.pad);
    const f = objFrame(o.bank, o.fi), bt = o.bottom ?? o.y;
    if (f && !WALK.skip.has(o.bank)) {   // the cells whose middle its picture really covers (a pine is a cone: its box's corners are bare)
      const A = walkMask(f), X0 = o.x + f[4], Y0 = o.y + f[5];
      for (let ty = Math.max(0, Math.ceil((Y0 + f[3] * 0.15 - 8) / T)); ty <= Math.min(m.h - 1, Math.floor((Y0 + f[3] - 8) / T)); ty++)
        for (let tx = Math.max(0, Math.ceil((X0 - 8) / T)); tx <= Math.min(m.w - 1, Math.floor((X0 + f[2] - 8) / T)); tx++) {
          const ax = Math.floor(tx * T + 8 - X0), ay = Math.floor(ty * T + 8 - Y0);
          if (A && !A.a[Math.min(A.h - 1, ay) * A.w + Math.min(A.w - 1, ax)]) continue;
          const i = ty * m.w + tx; cover[i] = Math.min(9, cover[i] + 1);
        }
    }
    if (!f || f[3] > f[2] * WALK.tall) mark(o.x - WALK.trunk, o.x + WALK.trunk, bt - WALK.trunkH, bt + 6);   // a tree: its trunk
    else mark(o.x + f[4] + f[2] * 0.08 - 6, o.x + f[4] + f[2] * 0.92 + 6, bt - Math.max(WALK.trunkH, f[3] * 0.45), bt + 6);   // its base
  }
  const cand = new Set();
  for (const R of regs) {
    const M = MAPS[R.map], hist = {}; let tot = 0;
    for (let k = 0; k < M.w * M.h; k++) if (!M.solid[k] && !(M.overlay[k] & 0xff)) { const g = M.ground[k] & 0xff; hist[g] = (hist[g] || 0) + 1; tot++; }
    const open = new Set(Object.keys(hist).filter(g => hist[g] > tot * WALK.share).map(Number));
    for (let y = 1; y < M.h - 1; y++) for (let x = 1; x < M.w - 1; x++) {
      const tx = R.ox + x, ty = R.oy + y, i = ty * m.w + tx, k = y * M.w + x;
      if (tx >= m.w || ty >= m.h || !m.solid[i] || foot[i] || cover[i] > 1 || (M.overlay[k] & 0xff) || !open.has(M.ground[k] & 0xff)) continue;
      if (waterAtPx(tx * T + 8, ty * T + 8)) continue;
      cand.add(i);
    }
  }
  const side = [1, -1, m.w, -m.w], todo = new Set();
  let ring = [...cand].filter(i => side.some(d => !m.solid[i + d]));
  for (let step = 0; step < WALK.depth && ring.length; step++) {
    for (const i of ring) todo.add(i);
    ring = [...new Set(ring.flatMap(i => side.map(d => i + d)).filter(j => cand.has(j) && !todo.has(j)))];
  }
  for (const i of todo) m.solid[i] = 0;
  m._walkCells = [...todo];   // (kept for checks: which cells opened)
  for (const i of todo) { cells++; if (m.reach && side.some(d => m.reach[i + d])) m.reach[i] = 1; }
  m._walked = cells || 1; w._walkStats = { bushes, cells };
}
{
  const mo = makeOverworld;
  makeOverworld = (...a) => { const w = mo(...a); try { wildsWalk(w); } catch (e) { console.warn('wildswalk:', e); } return w; };
}

;
// ==== js/goddesstown.js ====
'use strict';
// GODDESS TOWNS: the shopkeepers (2026-11-19). Each zone's 5th area is a small village round its goddess (worldgen.js
// buildGoddessTown); here its Smith (gear, and REPAIR) and Grocer (potions, food) stand at their doors, as Hearthvale's do.
{ const base = makeOverworld;
  makeOverworld = function (game, spawn) {
    const w = base(game, spawn);
    for (const R of REGIONS) {
      const GT = (WG_MAPS[R.map] || {}).goddessTown; if (!GT) continue;
      for (const S of GT.shops) {
        if (!D.npcs[S.npc]) continue;
        const at = findOpen(w, (R.ox + S.bx) * T + 8 + 22, (R.oy + S.by) * T + 14), a = baseActor('npc', 2, at.x, at.y);
        Object.assign(a, { npc: S.npc, label: `${S.label}  ${S.sym}`, role: S.role, h: 26, home: { x: at.x, y: at.y }, ai: { t: rand(0, 2000), still: true }, gtown: true });
        w.actors.push(a);
      }
    }
    // no monster steps into a goddess's sanctuary (her towns, and her area-10 shrines): it stops at the edge, as at a town's
    const bl = w.blocked;
    w.blocked = (x, y, a) => (a && a.kind === 'monster' && !a.ally && !a.pet && typeof sanctAt === 'function' && sanctAt(x, y)) || bl(x, y, a);
    return w;
  };
}
// and no monster's blow, spell or arrow hurts you (or your partner) while you stand in a sanctuary
{ const dd = dealDamage;
  dealDamage = function (world, att, def, opts) {
    if (world && world.overworld && !world.interior && att && att.kind === 'monster' && !att.ally && def && def.kind !== 'monster' && typeof sanctAt === 'function' && sanctAt(def.x, def.y)) return 0;
    return dd(world, att, def, opts);
  };
}
// and no area mini boss (the "Alpha" of an area) is ever put in a sanctuary or its side areas: it used to be placed, removed by the
// sanctuary, and placed again every frame (2026-11-19). Saying it was placed keeps the respawn timer on its usual slow clock.
{ const smb = spawnMiniBoss;
  spawnMiniBoss = function (w, R) {
    if (R && typeof sanctAt === 'function' && sanctAt((R.ox + R.w / 2) * T, (R.oy + R.h / 2) * T)) return true;
    return smb(w, R);
  };
}

;
// ==== js/butcher.js ====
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
  panelMenu(m, { title: `BUTCHER · ${place.toUpperCase()}`, gold: pr.gold || 0, tabs: BUTCHER_TABS, rows: butcherRows(game, m),
    empty: m.tab === 0 ? 'Lead a wild animal here: Enter beside one in the Wilds' : m.tab === 2 ? 'Nothing to sell: he buys Raw Meat, eggs, milk and wool.' : 'No Raw Meat in your bag to sell.',
    info: `${butcherName(m.town)}: ${BUTCHER.lines[m.town == null ? 0 : m.town + 1] || BUTCHER.lines[0]}`,
    keys: '←→ trade in / buy / sell · ↑↓ choose · Enter confirm · Esc close' }, now);
}
MAIN_MENU_UPDATE.butcher = (g, m2, d) => updateButcher(g, m2, d);
MAIN_MENU_DRAW.butcher = (g, m2, t) => drawButcherMenu(g, m2, t);

;
// ==== js/towngates.js ====
'use strict';
// TOWN CROSSINGS (2026-11-19, the user: "lets work on town transition to zones it looks bad"; asked how, chose "Keep the river, dress
// it up"). Every town met its zone at the same straight river and grey stone bridge, the two lands stopping dead either side.
// Where a town (Hearthvale, an outpost town, a goddess town) meets a zone, the crossing is now dressed:
//   BRIDGE   a wooden one: a plank deck, a rail along the top, a beam and posts along the front (drawn over the stone bridge's place)
//   LAMPS    a lamp post at each end of the bridge, beside the road
//   SIGNS    a wooden signboard on each bank: on the zone's bank the town's name, on the town's bank the zone's
//   BLEND    the zone's colour (its mood tint) no longer stops in a line at the river: it fades out across the water and a few
//            tiles into the town (z2tint.js does the same for Verdant Fields' Zenonia 2 colours)
const TG = { fade: 4, plank: 6, post: 16, lampIn: 20, signIn: 46,
  wood: ['#b07a3e', '#a06c34', '#8a5a2a'], gap: '#4a2e14', beam: '#6a4220', beamTop: '#c99052', post: '#5a3818', postTop: '#b07a3e' };
const tgTownish = R => !!R && (R.zone < 0 || (typeof isGoddessTown === 'function' && isGoddessTown(R)));
let TG_LIST = null;
function townCrossings() {   // [{ i, bd, town, zone, townLeft }]: crossings between a town and a zone area
  if (TG_LIST) return TG_LIST;
  TG_LIST = [];
  WILDS.bridges.forEach((bd, i) => {
    const a = REGIONS[i], b = REGIONS[i + 1]; if (!bd || !a || !b) return;
    const ta = tgTownish(a), tb = tgTownish(b); if (ta === tb) return;
    TG_LIST.push({ i, bd, town: ta ? a : b, zone: ta ? b : a, townLeft: ta });
  });
  return TG_LIST;
}
// (cloud to cloud the islands join by their own cloud bridge; cloud to land the wooden bridge goes over the white cloud span, which
// smeared across the water at Cloudhold's gate)
const tgCloud = C => REGIONS[C.i].tileset === ISLES.ts && REGIONS[C.i + 1].tileset === ISLES.ts;
// a town on the ground beside a cloud zone (Duskhollow): its crossing gets the wooden bridge alone. The cloud walkway world.js lays
// for sky crossings ran two tiles onto the town's grass and showed past the bridge's end as a white patch under the lamp and sign
// (2026-11-20, the user: "there is clouds on duskhollow side")
const tgOneCloud = i => { const C = townCrossings().find(c => c.i === i); return !!C && !tgCloud(C) && (REGIONS[i].tileset === ISLES.ts) !== (REGIONS[i + 1].tileset === ISLES.ts); };
function tgName(R) {
  const M = WG_MAPS[R.map] || MAPS[R.map] || {};
  if (M.goddessTown) return M.name;
  if (R.zone >= 0) return ZONES[R.zone].name;
  const i = REGIONS.indexOf(R); try { const n = regionName(i); if (n) return String(n).replace(/@.*/, ''); } catch (e) {}
  return M.name || 'Town';
}
// ---- the wooden bridge, laid over the stone bridge's place (the same rectangle drawRivers fills)
function tgWoodSpan(c, L, top, bw, H) {
  const P = TG.plank;
  for (let x = 0; x < bw; x += P) { const w = Math.min(P, bw - x); c.fillStyle = TG.wood[(x / P) % 3]; c.fillRect(L + x, top, w, H); c.fillStyle = TG.gap; c.fillRect(L + x + w - 1, top, 1, H);
    c.fillStyle = 'rgba(255,230,180,0.18)'; c.fillRect(L + x, top, 1, H); if (((x / P) * 7) % 5 === 1) { c.fillStyle = 'rgba(60,30,10,0.35)'; c.fillRect(L + x + 2, top + 14 + ((x * 3) % 18), 1, 2); } }
  // the far rail: a beam on short posts
  c.fillStyle = TG.beam; c.fillRect(L, top + 3, bw, 4); c.fillStyle = TG.beamTop; c.fillRect(L, top + 3, bw, 1);
  for (let x = 2; x < bw - 2; x += TG.post) { c.fillStyle = TG.post; c.fillRect(L + x, top, 4, 12); c.fillStyle = TG.postTop; c.fillRect(L + x, top, 4, 2); }
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(L, top + 12, bw, 2);
  // the near side: the bridge's front beam, its rail and posts going down into the water
  const fy = top + H - 12;
  c.fillStyle = TG.beam; c.fillRect(L, fy, bw, 9); c.fillStyle = TG.beamTop; c.fillRect(L, fy, bw, 2); c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(L, fy + 8, bw, 1);
  for (let x = 2; x < bw - 2; x += TG.post) { c.fillStyle = TG.post; c.fillRect(L + x, fy - 8, 4, 20); c.fillStyle = TG.postTop; c.fillRect(L + x, fy - 8, 4, 2); }
  c.fillStyle = TG.beam; c.fillRect(L, fy - 6, bw, 3); c.fillStyle = TG.beamTop; c.fillRect(L, fy - 6, bw, 1);
}
const TG_ART = new Map();
function tgWoodArt(bw, H) {
  const key = bw + '|' + H; if (TG_ART.has(key)) return TG_ART.get(key);
  const c = document.createElement('canvas'); c.width = Math.ceil(bw); c.height = H; const g = c.getContext('2d'); tgWoodSpan(g, 0, 0, bw, H);
  TG_ART.set(key, c); return c;
}
{ const dr = drawRivers;
  drawRivers = function (w, now) {
    dr(w, now);
    const cam = w.cam || { x: 0, y: 0 }, vw = VW / ZOOM;
    for (const C of townCrossings()) {
      if (tgCloud(C) || LAVA_TS.has(REGIONS[C.i].tileset)) continue;
      const S = riverShape(C.i); if (S.x0 > cam.x + vw + 60 || S.x1 < cam.x - 60) continue;
      const bd = C.bd, Lb = bankL(S, bd), Rb = bankR(S, bd), extra = (bridgeRows(bd) - 2) * T, L = Lb - 6, bw = Rb - Lb + 12, top = Math.round(bd.y * T + T - 27), H = 53 + extra;
      ctx.drawImage(tgWoodArt(bw, H), L, top);
      // the little stone posts by the ends become wooden ones
      for (const px of [L - 10, L + bw + 2]) for (const py of [bd.y * T - 6, (bd.y + bridgeRows(bd)) * T - 2]) {
        ctx.fillStyle = TG.post; ctx.fillRect(px - 1, py - 2, 10, 11); ctx.fillStyle = TG.postTop; ctx.fillRect(px - 1, py - 2, 10, 2); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(px, py + 9, 9, 2);
      }
    }
  };
}
// ---- the signboards: drawn objects standing on each bank, one tile above the road
function tgSign(x, y, label) {
  return { x, y, bottom: y, sortY: y, netBase: true, tgSign: true, draw: (o, now) => {
    const tw = Math.ceil(textW(label, 7)) + 12, bx = Math.round(o.x - tw / 2), by = Math.round(o.y - 30);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(o.x, o.y - 1, 6, 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = TG.post; ctx.fillRect(o.x - 1.5, by + 10, 3, o.y - by - 10); ctx.fillStyle = TG.postTop; ctx.fillRect(o.x - 1.5, by + 10, 1, o.y - by - 10);
    ctx.fillStyle = '#4a2e14'; rrect(ctx, bx - 1, by - 1, tw + 2, 15, 3); ctx.fill();
    const gg = ctx.createLinearGradient(0, by, 0, by + 13); gg.addColorStop(0, '#c99052'); gg.addColorStop(1, '#8a5a2a'); ctx.fillStyle = gg; rrect(ctx, bx, by, tw, 13, 2.5); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.35)'; ctx.fillRect(bx + 2, by + 1, tw - 4, 1);
    text(label, o.x, by + 6.8, '#fff6e0', 7);
  } };
}
{ const mo = makeOverworld;
  makeOverworld = function (game, spawn) {
    const w = mo(game, spawn), rec = objRec('006', 0);
    for (const C of townCrossings()) {
      const S = riverShape(C.i), bd = C.bd, rows = bridgeRows(bd), Lb = bankL(S, bd), Rb = bankR(S, bd), above = bd.y * T - 6, below = (bd.y + rows) * T + 12;
      // lamps: at both ends, one above the road on the left bank and one below it on the right (as a pair either side of the way)
      if (rec && !tgCloud(C)) for (const [lx, ly] of [[Lb - TG.lampIn, above], [Rb + TG.lampIn, below]]) {
        const o = makeMapObject([6, 0, Math.round(lx - (rec[4] + rec[2] / 2)), Math.round(ly - (rec[5] + rec[3]))]); if (o) { o.netBase = true; o.tgLamp = true; w.objects.push(o); }
      }
      // signs: each bank names what lies over the water. A sign steps aside when a house, tree or rock stands where it would go
      // (Duskhollow's first house covered half its "Skyreach" board, 2026-11-20): above or below the road, then further out
      const leftName = tgName(REGIONS[C.i + 1]), rightName = tgName(REGIONS[C.i]);
      // (2026-12-03, lag report HF5FUT: every spot tried used to look at all ~35,000 objects of the Wilds, ~2 million look-ups each time
      // the Wilds were built; now only the boxes of the objects that reach the stretch of bank the signs can stand on, listed once per
      // crossing after its lamps went in. The same test on the same boxes, so the same spots)
      const twMax = Math.max(textW(leftName, 7), textW(rightName, 7)) + 14;
      const xa = Math.min(Lb - TG.signIn - 120, Rb + TG.signIn) - twMax, xb = Math.max(Lb - TG.signIn, Rb + TG.signIn + 120) + twMax;
      const near = [];
      for (const o of w.objects) {
        if (o.ground || o.tgSign || o.draw) continue;
        const r = objRec(o.bank, o.fi); if (!r) continue;
        const ox = o.x + r[4]; if (ox > xb || ox + r[2] < xa) continue;
        near.push([ox, o.y + r[5], r[2], r[3]]);
      }
      const clear = (x, y, label, strict) => { const tw = textW(label, 7) + 14, bx = x - tw / 2, by = y - 32;
        return !near.some(([ox, oy, rw, rh]) => { if (!strict && rw * rh < 1200) return false;   // (first a spot clear of everything, lamps and fences too; failing that, bushes and stumps may stand by a sign, houses and trees may not)
          return bx < ox + rw && bx + tw > ox && by < oy + rh && y + 2 > oy; }); };
      const spot = (x, y, other, side, label) => { for (const dx of [0, 24, 48, 72, 96, 120]) for (const yy of [y, other]) if (clear(x + side * dx, yy, label, true)) return [x + side * dx, yy]; return null; };   // (the lamps go in first, so a sign keeps off them: Skyreach Isles stood on Duskhollow's lamp and fence, 2026-11-20)
      const sl = spot(Lb - TG.signIn, below, above, -1, leftName), sr = spot(Rb + TG.signIn, above, below, 1, rightName);
      for (const [P, name] of [[sl, leftName], [sr, rightName]]) if (P) w.objects.push(tgSign(P[0], P[1], name));   // (no clear spot at all: no sign, rather than one standing in a fence)
    }
    return w;
  };
}
// ---- a cloud bank where a town on the ground meets the sky zone (2026-11-20, the user: "make sure there isnt any incorrect
// placement tiles or edges/ transition that doesnt work"). Duskhollow's map stopped in a straight cut against open sky, its sea
// meeting the sky in a hard vertical line; a band of puffy clouds now runs the whole height of that edge, so the town rests on cloud
const TG_FRINGE = { r: 9, step: 9, out: 10, shade: '#c4d6ee', rim: '#e6eefa' };
function tgFringe(g, ex, side, H) {
  const F = TG_FRINGE, h = i => { const s = Math.sin(i * 12.9898 + ex * 0.0123) * 43758.5453; return s - Math.floor(s); };
  for (const [col, dx, dy, k] of [[F.shade, side * 2, 3, 1], [F.rim, 0, 0, 1], ['#ffffff', -side * 1.5, -1.5, 0.8]]) {
    g.fillStyle = col;
    for (let i = 0, y = -F.r; y < H + F.r; i++, y += F.step) {
      const r = (F.r + h(i) * 4) * k, x = ex + side * (F.out * 0.4 + h(i + 99) * F.out * 0.6) + dx;
      g.beginPath(); g.arc(x, y + dy, r, 0, Math.PI * 2); g.fill();
    }
  }
}
// ---- the blend: a zone's mood tint fades out across the river into the town (it used to stop in a line two tiles out from the zone)
// (PHONE FRAME WORK, 2026-11-28: on paintOverworldAfter, which world.js runs right after the painting, as one go or in steps)
{ const po = paintOverworldAfter;
  paintOverworldAfter = function (g, X0, X1, H) {
    po(g, X0, X1, H);
    for (const C of townCrossings()) {
      const L = REGIONS[C.i], Rg = REGIONS[C.i + 1], cl = L.tileset === ISLES.ts, cr = Rg.tileset === ISLES.ts; if (cl === cr) continue;
      const ex = cl ? Rg.ox * T : (L.ox + L.w) * T; if (ex < X0 - 40 || ex > X1 + 40) continue;
      tgFringe(g, ex, cl ? -1 : 1, H);   // (the puffs bulge out over the sky side's edge, onto the town a little)
    }
    for (const C of townCrossings()) {
      const tint = C.zone.zone >= 0 && ZONES[C.zone.zone].tint; if (!tint) continue;
      // (not beside a cloud island: its river gap is cut-away sky, and a multiply over those empty pixels painted a solid pale band
      // down the whole map, at Cloudhold's gate and Duskhollow's bridge; 2026-11-20 the user: "remove that big long white tile strip")
      if (C.zone.tileset === ISLES.ts || C.town.tileset === ISLES.ts) continue;
      // the zone's own tint reaches 2 tiles past its edge (paintOverworld step 4); from there it fades to nothing over the rest of
      // the river and TG.fade tiles of the town
      const zEdge = C.townLeft ? (C.zone.ox - 2) * T : (C.zone.ox + C.zone.w + 2) * T, tEdge = C.townLeft ? (C.town.ox + C.town.w - TG.fade) * T : (C.town.ox + TG.fade) * T;
      const a = Math.min(zEdge, tEdge), b = Math.max(zEdge, tEdge); if (b < X0 || a > X1) continue;
      const gr = g.createLinearGradient(zEdge, 0, tEdge, 0); gr.addColorStop(0, tint); gr.addColorStop(1, '#ffffff');
      g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = gr; g.fillRect(a, 0, b - a, H); g.restore();
    }
  };
}
// ---- no sea under a town's trees (2026-11-20, the user circled "random blue there" by a Mossbrook roof): some of the original map's
// forest tiles have see-through corners, and where they lie on the ground layer the blue under the map showed through. A town map in the
// green lands gets a deep leafy green behind every see-through pixel (cloud towns keep their gaps: those are meant to show the sky)
{ const rb = renderMapBg;
  renderMapBg = function (M, ...rest) {
    const c = rb.call(this, M, ...rest);
    try { if (c && M && M.town && M.tileset === 1) { const g = c.getContext('2d'); g.save(); g.globalCompositeOperation = 'destination-over'; g.fillStyle = 'rgb(24,121,82)'; g.fillRect(0, 0, c.width, c.height); g.restore(); } } catch (e) {}
    return c;
  };
}

;
// ==== js/z2tint.js ====
'use strict';
// VERDANT FIELDS IN ZENONIA 2'S COLOURS (2026-11-18; the user missed our own world after the whole-Zenonia-2-maps trial: "i kind
// just wanted the esthetic of this map on our original one". From three mock-ups they chose "B: Zenonia 2's colours").
// Our generated areas keep their layout; only their colours change, matched to a real Zenonia 2 field map (map 010): the yellow-green
// grass and pines turn teal and blue-green, the brown cliffs and trunks purple-brown, and the pale sand a light stone-path tone.
// Z2TINT.chanG / chanB: a table per colour channel (0-255) from matching our area's greens / browns to map 010's; rampG / rampB:
// map 010's average green / brown at each brightness. Each colour takes half of each (mix). Pale sand goes toward a light stone path. Only the zone's ground (each background chunk, as it is painted) and its objects (a
// recoloured copy of the object atlas) change: heroes, monsters, effects, the HUD, Hearthvale and the other zones keep theirs.
// (2026-12-04: switched off, zones: []. The user chose map 088's Zenonia 1 grass and paths for Verdant Fields and Twilight Grove,
// with Zenonia 1's green pines: world.js GROUND088. The tables stay, so the Zenonia 2 colours can come back by putting 0 in zones.)
const Z2TINT = Object.assign({"chanG":[[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,21,44,44,44,44,44,45,45,45,47,49,49,50,51,51,51,51,59,71,71,71,72,72,72,72,72,72,73,73,73,73,73,73,76,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,80,80,80,80,80,80,80,80,81,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,84,84,84,85,85,85,85,85,85,85,85,85,85,85,85,85,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,128,197,197,197,197,197,197,197,197,197,198,198,198,198,198,198,198,198,199,199,199,199,199,199,199,199,200,200,200,200,200,200,200,210,237,237,238,239,239,239,239,239,239,239,239,239,239,239,239,239,240,242,242,242,242,242,242,242,242,242,242,242,242,242,242,242,249],[1,1,1,1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,3,5,5,6,6,8,9,10,12,13,14,15,16,18,19,20,21,21,21,22,22,23,23,24,24,29,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,37,41,41,41,77,97,97,97,98,99,99,99,99,100,100,100,100,100,100,100,100,100,102,105,105,105,105,106,106,106,108,109,109,109,109,109,109,109,110,110,125,139,140,140,140,140,140,140,140,140,140,141,142,142,142,142,142,142,142,142,142,143,143,143,144,152,158,158,158,158,158,158,158,159,159,160,160,160,160,160,160,169,174,174,174,174,174,174,174,174,174,174,174,176,177,177,177,177,177,177,177,177,177,177,177,178,178,178,178,178,178,178,178,180,182,182,182,182,183,183,183,183,183,183,183,183,183,183,183,183,188,191,191,191,192,193,193,193,194,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,225,255,255,255,255,255,255,255,255,255,255,255,255],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,4,6,6,6,6,6,7,8,9,9,9,9,9,9,9,19,31,31,31,31,31,31,32,84,110,110,111,113,113,113,113,115,116,119,121,121,121,121,121,121,128,133,133,133,133,133,136,138,144,148,148,148,148,148,148,148,149,150,150,150,150,150,151,151,162,201,201,201,201,201,201,201,202,202,203,203,203,203,203,203,203,204,204,204,204,204,204,204,204,204,204,204,204,204,204,204,204,205,205,205,205,205,206,206,206,206,206,206,206,206,206,206,206,206,206,206,206,206,206,206,206,207,207,208,208,208,208,208,208,208,219,240,240,241,242,242,244,247,248,248,249,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250]],"chanB":[[3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,13,48,53,55,59,61,63,67,70,73,75,75,75,75,76,76,76,77,77,77,84,87,87,87,87,87,87,87,87,87,87,87,87,88,88,88,89,90,90,90,90,91,92,92,92,92,92,92,93,94,94,94,94,94,94,94,94,94,94,94,94,95,96,96,96,96,97,97,97,98,98,98,98,98,104,110,110,110,110,110,110,110,110,114,117,117,117,117,117,117,117,117,118,118,118,118,118,118,118,127,136,136,136,136,136,136,136,137,137,137,137,137,137,137,137,137,137,137,137,137,137,137,137,137,139,142,142,142,142,142,142,142,142,142,142,142,142,142,142,142,149,157,157,157,157,157,157,157,157,158,158,158,158,158,158,158,158,159,160,160,160,160,160,160,160,167,181,181,181,181,181,181,181,187,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191],[0,0,0,0,0,0,0,0,0,0,0,15,31,35,36,37,37,38,40,42,44,52,56,57,57,57,57,57,58,58,58,59,60,61,61,61,61,61,62,63,64,65,65,65,65,65,66,67,72,76,76,77,77,77,77,77,77,77,77,77,77,78,78,78,78,84,90,90,90,90,90,90,90,91,91,91,91,91,91,91,91,91,91,91,91,91,91,91,91,93,95,95,95,95,95,95,95,101,107,107,107,109,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,113,114,114,114,114,114,114,114,114,114,114,114,114,120,134,134,134,134,134,134,134,135,135,135,135,141,168,168,169,169,170,170,170,170,170,170,170,171,171,171,171,171,171,172,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[0,0,0,0,0,0,0,0,17,26,28,30,31,32,33,33,34,35,36,37,37,39,41,41,44,45,45,45,51,55,55,55,55,55,59,62,62,62,62,63,63,65,66,69,72,72,72,72,72,73,74,75,75,75,75,75,75,86,91,91,91,91,91,91,91,92,94,96,96,96,96,96,96,96,103,109,109,109,109,109,109,109,116,132,132,132,132,132,132,132,132,133,133,133,133,133,133,133,133,133,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,138,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184]],"rampG":[[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,16,1],[0,16,1],[0,16,1],[0,17,2],[0,17,2],[0,17,2],[0,18,2],[0,19,2],[0,19,2],[0,19,2],[0,21,2],[0,21,2],[0,21,2],[0,22,2],[0,22,2],[0,22,2],[0,23,2],[0,23,2],[0,24,2],[0,24,2],[0,32,3],[0,32,3],[0,32,3],[0,32,3],[0,32,3],[0,32,3],[0,32,3],[0,32,3],[0,32,3],[0,32,2],[0,35,4],[0,35,4],[0,35,4],[0,35,4],[0,43,5],[0,43,6],[0,43,6],[0,43,6],[12,103,38],[12,102,38],[12,102,39],[12,102,38],[12,102,38],[12,102,38],[12,102,38],[10,105,40],[10,106,39],[12,106,39],[11,107,38],[12,107,38],[12,106,39],[12,107,38],[16,108,41],[15,108,41],[17,107,47],[17,107,47],[17,107,47],[17,107,47],[16,107,46],[15,108,44],[55,134,79],[54,135,78],[52,137,75],[52,137,75],[52,137,75],[50,138,86],[51,138,85],[50,138,85],[51,138,84],[51,138,84],[52,138,84],[51,138,84],[52,138,84],[54,136,86],[54,136,87],[45,152,120],[45,152,119],[51,153,113],[50,155,114],[50,154,116],[51,154,116],[52,154,116],[52,154,115],[52,154,115],[51,155,114],[50,155,115],[51,155,111],[51,155,111],[51,156,111],[51,156,111],[54,174,137],[54,174,137],[56,177,143],[56,177,141],[57,177,140],[57,177,140],[57,177,140],[58,177,139],[57,177,140],[65,174,135],[65,174,135],[63,175,137],[63,175,138],[61,176,139],[61,176,138],[58,176,142],[59,177,139],[58,177,141],[58,177,140],[72,179,135],[75,179,135],[76,179,135],[76,179,135],[76,179,135],[76,179,136],[76,179,136],[76,179,136],[76,179,135],[77,178,135],[76,179,134],[75,179,135],[75,179,135],[73,181,133],[72,181,138],[77,181,138],[77,181,139],[77,181,138],[77,181,138],[77,181,138],[83,188,142],[83,188,141],[83,188,141],[83,188,141],[83,188,141],[84,188,140],[82,189,139],[84,188,137],[86,188,137],[86,188,138],[85,188,141],[85,188,141],[85,188,141],[85,188,141],[90,186,140],[89,186,140],[81,194,148],[81,194,148],[81,194,148],[85,192,146],[85,193,146],[84,193,146],[84,193,146],[84,193,146],[84,193,146],[84,193,146],[84,193,147],[83,195,148],[83,195,148],[83,194,148],[82,195,149],[82,195,149],[82,195,149],[85,194,147],[88,193,144],[86,194,145],[85,194,146],[85,194,146],[85,194,146],[86,194,145],[86,194,145],[85,194,147],[88,193,147],[90,192,145],[86,194,143],[86,194,143],[88,193,144],[91,192,142],[91,192,142],[90,192,142],[90,193,142],[90,193,141],[90,193,142],[89,193,143],[89,193,144],[89,193,145],[89,193,144],[145,248,185],[146,247,185],[146,247,184],[147,247,183],[147,247,183],[147,247,183],[147,247,188],[146,248,188],[146,248,189],[147,248,188],[146,249,186],[146,249,188],[146,249,188],[146,249,188],[148,248,189],[149,248,189],[153,248,188],[153,248,188],[153,248,188],[153,248,188],[154,247,187],[155,247,187],[177,250,173],[178,249,174],[178,249,174],[178,249,174],[179,251,173],[179,251,173],[179,251,173],[179,251,173],[179,251,173],[179,251,173],[179,251,173],[250,254,200],[250,254,200],[250,254,200],[250,254,200],[250,254,200],[250,254,200],[250,254,200],[250,254,200],[250,254,200]],"rampB":[[50,30,37],[50,30,37],[50,30,37],[50,30,37],[50,30,37],[50,30,37],[50,30,37],[50,30,37],[50,30,37],[50,30,37],[50,30,37],[50,30,37],[50,30,37],[50,31,37],[59,38,40],[60,38,40],[62,39,40],[63,40,41],[65,41,41],[67,43,42],[68,44,42],[69,45,43],[70,46,43],[73,48,44],[74,49,44],[74,49,44],[88,58,50],[88,59,50],[89,59,50],[89,59,50],[89,59,50],[89,59,51],[90,60,54],[92,63,58],[92,63,58],[92,63,58],[92,63,58],[92,63,58],[92,63,58],[92,63,58],[92,63,58],[92,63,58],[93,64,69],[93,64,69],[93,64,70],[93,64,70],[94,65,72],[94,65,72],[94,65,72],[94,65,72],[94,65,72],[96,66,75],[97,66,75],[97,66,75],[96,67,76],[96,67,76],[96,67,76],[96,67,76],[96,67,76],[96,68,76],[96,68,76],[96,68,76],[108,77,94],[108,77,94],[109,78,94],[109,78,94],[110,77,95],[110,77,95],[110,77,95],[110,77,95],[110,77,95],[110,77,95],[110,77,95],[110,77,96],[110,78,96],[110,78,97],[110,78,97],[110,78,96],[110,78,96],[110,78,97],[110,78,97],[129,90,103],[129,90,103],[129,90,103],[129,90,103],[129,90,103],[131,91,103],[131,91,103],[132,91,103],[132,91,103],[136,94,106],[136,94,107],[136,94,107],[136,94,107],[136,94,107],[136,94,107],[136,94,107],[136,94,107],[136,94,107],[136,95,108],[136,95,108],[136,95,107],[136,95,107],[136,95,107],[136,95,107],[136,95,107],[136,95,107],[136,95,107],[136,95,107],[136,95,107],[142,97,109],[142,97,109],[141,98,108],[156,111,108],[156,112,108],[157,111,108],[157,111,108],[158,111,108],[158,111,107],[158,111,108],[157,112,109],[157,112,109],[157,112,109],[157,112,109],[157,112,109],[157,112,110],[157,112,111],[158,112,110],[158,112,110],[158,112,110],[158,112,110],[158,112,110],[158,112,110],[159,113,111],[159,113,111],[159,113,111],[159,113,110],[160,113,110],[160,113,110],[159,113,110],[159,113,110],[160,113,110],[160,113,110],[175,133,130],[175,133,130],[175,133,130],[175,133,130],[175,133,130],[175,134,131],[175,134,131],[176,134,131],[176,134,131],[177,134,131],[177,134,131],[177,134,131],[177,134,131],[177,134,131],[177,134,131],[177,134,131],[177,134,131],[184,160,127],[184,160,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127]]}, { zones: [], sand: [214, 222, 196, 0.45], shadow: '#06302e', mix: 0.5 });
const Z2T_CACHE = new Map(), Z2T_FADE = 8 * 16;   // (the fade past the zone's ends: the river and a few tiles of the town, 2026-11-19)
function z2TintPx(r, g, b) {   // one colour -> its Zenonia 2 colour (packed rgb, cached: the art has few colours)
  const key = (r << 16) | (g << 8) | b, hit = Z2T_CACHE.get(key); if (hit !== undefined) return hit;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, v = mx / 255, s = mx ? d / mx : 0;
  let h = 0; if (d) h = (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
  let o = key;
  const blend = (C, R) => { const l = Math.round(r * 0.299 + g * 0.587 + b * 0.114), q = R[l], k = Z2TINT.mix;   // half the colour-by-channel match (the mock-up's
    return (Math.round(C[0][r] * (1 - k) + q[0] * k) << 16) | (Math.round(C[1][g] * (1 - k) + q[1] * k) << 8) | Math.round(C[2][b] * (1 - k) + q[2] * k); };   // look), half Zenonia 2's green at that brightness (no stray yellow-greens)
  if (h > 35 && h < 70 && s < 0.35 && v > 0.8) { const S = Z2TINT.sand, k = S[3]; o = (Math.round(r * (1 - k) + S[0] * k) << 16) | (Math.round(g * (1 - k) + S[1] * k) << 8) | Math.round(b * (1 - k) + S[2] * k); }
  else if (h > 55 && h < 175 && s > 0.18) o = blend(Z2TINT.chanG, Z2TINT.rampG);
  else if ((h < 45 || h > 300) && s > 0.2 && v < 0.75) o = blend(Z2TINT.chanB, Z2TINT.rampB);
  Z2T_CACHE.set(key, o); return o;
}
// B14 (2026-11-27): the pixels are read 4 bytes at a time, and a run of one colour (most of a tile) reuses the last answer
// instead of the cache lookup. The same colours come out. (Little-endian machines only, which is every phone and PC the game
// runs on; anything else takes the byte loop below.)
const Z2T_LE = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
function z2TintData(d) {
  if (Z2T_LE && d.byteOffset % 4 === 0) {
    const u = new Uint32Array(d.buffer, d.byteOffset, d.length >> 2);
    let pin = -1, pout = 0;
    for (let i = 0; i < u.length; i++) {
      const p = u[i]; if ((p >>> 24) < 8) continue;
      if (p === pin) { u[i] = pout; continue; }
      const o = z2TintPx(p & 255, (p >>> 8) & 255, (p >>> 16) & 255);
      pin = p; pout = ((p & 0xff000000) | ((o & 255) << 16) | (o & 0xff00) | (o >>> 16)) >>> 0; u[i] = pout;
    }
    return;
  }
  z2TintData0(d);
}
function z2TintData0(d) { for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 8) continue; const o = z2TintPx(d[i], d[i + 1], d[i + 2]); d[i] = o >> 16; d[i + 1] = (o >> 8) & 255; d[i + 2] = o & 255; } }
// the stretches of the world in these colours, in px: each zone's regions (not its towns), with the bridges and rivers between them
let Z2T_SPANS = null;
function z2Spans() {
  if (Z2T_SPANS) return Z2T_SPANS;
  const T = WG_T, on = r => r && Z2TINT.zones.includes(r.zone) && !r.town, R = REGIONS.slice().sort((a, b) => a.ox - b.ox), out = [];
  for (let i = 0; i < R.length; i++) { if (!on(R[i])) continue; let x0 = R[i].ox * T, x1 = (R[i].ox + R[i].w) * T; const prev = out[out.length - 1];
    if (prev && on(R[i - 1])) prev[1] = x1; else out.push([x0, x1]); }
  return (Z2T_SPANS = out);
}
const z2At = x => z2Spans().some(([a, b]) => x >= a && x < b);
// the ground: a chunk of background, recoloured where it lies in the zone, once, as it is painted
// PHONE FRAME WORK (2026-11-28): inside world.js's chunk job (chunkPixelSteps), a band of rows at a time on the chunk's CPU
// canvas (at most Z2T_BAND pixels a step; J.sync: the whole height at once), the same colours as the old one-go pass. Each
// stretch's recoloured pixels are kept for the passes after this one (J.px: fieldgrass.js lays its grass on them).
const Z2T_BAND = 65536;
{ const needs = chunkNeedsPixels;
  chunkNeedsPixels = function (bg, ch) { return needs(bg, ch) || z2Spans().some(([a, b]) => a - Z2T_FADE < ch.x + ch.w && b + Z2T_FADE > ch.x); };
  const base = chunkPixelSteps;
  chunkPixelSteps = function* (bg, ch, J) {
    yield* base(bg, ch, J);
    const g = J.g, H = J.c.height;
    for (const [a, b] of z2Spans()) {
      const x0 = Math.max(a, ch.x), x1 = Math.min(b, ch.x + ch.w); if (x1 <= x0) continue;
      // (ROUND 2: read and recoloured in separate steps. A read waits on the graphics card (~1 ms here however small), so the
      // pixels are read in big bands (world.js bgTune 'z2r'); the recolouring is the CPU's alone, in bands of bgTune 'z2t' (about
      // BG_TUNE.ms each on this device). A stretch over the whole chunk is not put back on the work canvas: world.js puts the kept
      // pixels (J.px) on the graphics card's canvas, and the work canvas is not read again. The same colours: each pixel is
      // recoloured on its own.)
      const w = x1 - x0, keep = x0 === ch.x && w === ch.w, tune = typeof bgTuneSize === 'function';
      let all = null;
      if (J.sync || !tune) {
        const rows = J.sync ? H : Math.max(8, Math.floor(Z2T_BAND / w));
        for (let y = 0; y < H; y += rows) {
          const h = Math.min(rows, H - y), id = g.getImageData(x0 - ch.x, y, w, h);
          z2TintData(id.data); if (!keep) g.putImageData(id, x0 - ch.x, y);
          if (h === H) all = id.data; else { if (!all) all = new Uint8ClampedArray(w * H * 4); all.set(id.data, y * w * 4); }
          if (!J.sync) yield;
        }
      } else {
        all = new Uint8ClampedArray(w * H * 4);
        for (let yr = 0, yt = 0; yt < H;) {
          if (yt >= yr) {
            const h = Math.min(H - yr, Math.max(1, Math.floor(bgTuneSize('z2r') / w)));
            all.set(g.getImageData(x0 - ch.x, yr, w, h).data, yr * w * 4); yr += h;
            bgTuneMark('z2r', w * h); yield; continue;
          }
          const h = Math.min(yr - yt, Math.max(1, Math.floor(bgTuneSize('z2t') / w))), band = new Uint8ClampedArray(all.buffer, yt * w * 4, h * w * 4);
          z2TintData(band); if (!keep) g.putImageData(new ImageData(band, w, h), x0 - ch.x, yt); yt += h;
          bgTuneMark('z2t', w * h); yield;
        }
      }
      (J.px = J.px || []).push({ x0, w, H, d: all });
    }
    // past each end of the stretch (over the river and into the town) the colours fade back to the town's own over Z2T_FADE px
    for (const [a, b] of z2Spans()) for (const [f0, dir] of [[a - Z2T_FADE, 1], [b, -1]]) {
      const x0 = Math.max(f0, ch.x), x1 = Math.min(f0 + Z2T_FADE, ch.x + ch.w); if (x1 <= x0) continue;
      const wd = x1 - x0, tune = typeof bgTuneSize === 'function';
      for (let y = 0, rows = 0; y < H; y += rows) {
        rows = J.sync ? H : Math.max(1, Math.floor((tune ? bgTuneSize('z2f') : Z2T_BAND) / wd));
        const h = Math.min(rows, H - y), id = g.getImageData(x0 - ch.x, y, wd, h), d = id.data;
        for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 8) continue; const px = x0 + ((i >> 2) % wd), k = dir > 0 ? (px - f0) / Z2T_FADE : 1 - (px - f0) / Z2T_FADE, o = z2TintPx(d[i], d[i + 1], d[i + 2]);
          d[i] += ((o >> 16) - d[i]) * k; d[i + 1] += (((o >> 8) & 255) - d[i + 1]) * k; d[i + 2] += ((o & 255) - d[i + 2]) * k; }
        g.putImageData(id, x0 - ch.x, y);
        if (!J.sync) { if (tune) bgTuneMark('z2f', wd * h); yield; }
      }
    }
  };
}
// the objects: trees, rocks, crates... cut from a recoloured copy of the atlas when they stand in the zone
let Z2T_ATLAS = null;
{ const base = objAtlas;
  objAtlas = function (o) {
    if (o._z2 === undefined) o._z2 = !!(window.GAME && GAME.world && GAME.world.overworld && z2At(o.x));
    if (!o._z2) return base(o);
    if (Z2T_ATLAS) return Z2T_ATLAS;
    const im = img(D.objects.img); if (!im || !im.complete || !im.naturalWidth) return im;
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    try { const id = g.getImageData(0, 0, c.width, c.height); z2TintData(id.data); g.putImageData(id, 0, 0); } catch (e) { return im; }
    return (Z2T_ATLAS = c);
  };
}
// the drifting cloud shadows: their dark green (#0d3a12, at 17%) read as yellow-green patches on teal grass; here a dark teal
function z2CloudArt(reg, S) {
  if (!reg || !Z2TINT.zones.includes(reg.zone) || reg.town) return null;
  if (!S.z2) { const c = document.createElement('canvas'); c.width = S.c.width; c.height = S.c.height; const g = c.getContext('2d'); g.drawImage(S.c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = Z2TINT.shadow; g.fillRect(0, 0, c.width, c.height); S.z2 = c; }
  return S.z2;
}

;
// ==== js/fieldgrass.js ====
'use strict';
// VERDANT FIELDS GRASS (2026-11-28). From the ground mock-ups (_mockups/ground_combined.jpg) the user chose the middle row,
// "A+B+C" at full strength: the beginner zone's one flat mint grass gets
//   A  soft teal / sunny yellow-green patches (noise at ~130 px), tufts and flower trios;
//   B  sun-and-shade pools (noise at ~180 px) with a soft shadow beside each tree (object bank '001'), clover and pebbles;
//   C  broad gentle bands, fine 2-3 px grass blades and little plus-shaped wildflowers where a third noise is high.
// Only grass-coloured pixels change (hue about 118-162): sand, paths, water, cliffs and the objects drawn over the ground keep
// theirs. Nothing moves and nothing is saved: everything comes from hashed world positions, so a chunk looks the same on every
// visit and two chunks meet without a seam.
// HOW IT HOOKS IN: on the ground chunks only, once per painted chunk, as a pass of world.js's chunk job (chunkPixelSteps) right
// after z2tint.js recolours the chunk: z2tint hands over the recoloured pixels it read (J.px), and the grass is laid on them and
// put back a band at a time (see THE HOOK below). Chunks are painted in idle time, a slice at a time (world.js bgIdlePaint), so
// this never runs in a walking frame unless a chunk comes into view unpainted.
// Not in Hearthvale or the other towns (zone -1 / town regions), not in the other zones, caves or houses (they have no chunks).
const FGRASS = {
  zone: 0,
  // the mint the Verdant Fields grass tiles have after z2tint (#6dd199): small things are painted only on it
  base: '#6dd199',
  // one hue level, in degrees (+ toward teal, - toward sunny yellow-green), and one light level (HSL lightness)
  hStep: 4, lStep: 0.022, hMin: -2, hMax: 2, lMin: -3, lMax: 2,
  // A: patch noise (scale, strength in levels); B: sun-and-shade noise; C: broad bands (period px, strength)
  aScale: 130, aGain: 8.5, bScale: 180, bGain: 11, cPeriod: 520, cHue: 0.55, cLight: 0.5,
  // the soft shadow beside each tree: an ellipse centred (x + 15, bottom + 3), radii 21 x 8, up to this many levels darker
  shadow: [15, 3, 21, 8, 3, 0.5],
  // small things: one 10 px cell in this many gets one (if every pixel under it is the base mint)
  cell: 10, cellRate: 0.07,
  // fine detail: a 5 px cell; at most this share of cells, where the third noise (scale) is above its threshold
  fine: 5, fineRate: 0.3, fineScale: 90, fineFrom: 0.5,
  // the last measured costs (ms), for tests
  last: null
};
const FG_BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const FG_LEVELS_H = FGRASS.hMax - FGRASS.hMin + 1, FG_LEVELS_L = FGRASS.lMax - FGRASS.lMin + 1;
// a packed pixel (as Uint32 on a little-endian machine: 0xAABBGGRR) from '#rrggbb'
function fgPack(hex) { const n = parseInt(hex.slice(1), 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >>> 16)) >>> 0; }
const FG_BASE = fgPack(FGRASS.base);
function fgHash(x, y, s) {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(s | 0, 0x3c6ef372);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// value noise, two octaves, 0..1 (mostly 0.25-0.75), from world px
function fgNoise1(x, y, sc, s) {
  const fx = x / sc, fy = y / sc, ix = Math.floor(fx), iy = Math.floor(fy);
  let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
  const a = fgHash(ix, iy, s), b = fgHash(ix + 1, iy, s), c = fgHash(ix, iy + 1, s), d = fgHash(ix + 1, iy + 1, s);
  return a + (b - a) * tx + (c - a + (d - c - b + a) * tx) * ty;
}
function fgNoise(x, y, sc, s) { return (fgNoise1(x, y, sc, s) + 0.45 * fgNoise1(x + 517, y - 311, sc * 0.5, s + 7)) / 1.45; }
// each grass colour's 30 versions (hue level x light level), worked out once per colour; null for every other colour
const FG_TABLES = new Map();
function fgRgb2Hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
  return [h, s, l];
}
function fgHsl2Rgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, hp = (((h % 360) + 360) % 360) / 60, x = c * (1 - Math.abs(hp % 2 - 1)), m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (hp < 1) { r = c; g = x; } else if (hp < 2) { r = x; g = c; } else if (hp < 3) { g = c; b = x; }
  else if (hp < 4) { g = x; b = c; } else if (hp < 5) { r = x; b = c; } else { r = c; b = x; }
  const k = v => Math.max(0, Math.min(255, Math.round((v + m) * 255)));
  return [k(r), k(g), k(b)];
}
function fgTable(p) {
  let t = FG_TABLES.get(p); if (t !== undefined) return t;
  t = null;
  if ((p >>> 24) >= 8) {
    const r = p & 255, g = (p >>> 8) & 255, b = (p >>> 16) & 255, [h, s, l] = fgRgb2Hsl(r, g, b);
    if (h >= 118 && h <= 162 && s > 0.2 && l > 0.15 && l < 0.92) {
      t = new Uint32Array(FG_LEVELS_H * FG_LEVELS_L); const a = p & 0xff000000;
      for (let i = 0; i < FG_LEVELS_H; i++) for (let j = 0; j < FG_LEVELS_L; j++) {
        const hl = i + FGRASS.hMin, ll = j + FGRASS.lMin;
        if (!hl && !ll) { t[i * FG_LEVELS_L + j] = p; continue; }
        const o = fgHsl2Rgb(h + hl * FGRASS.hStep, s, Math.max(0, Math.min(1, l + ll * FGRASS.lStep)));
        t[i * FG_LEVELS_L + j] = (a | (o[2] << 16) | (o[1] << 8) | o[0]) >>> 0;
      }
    }
  }
  FG_TABLES.set(p, t); return t;
}
// the little pictures painted into the ground: [dx, dy, colour index] and their colours
const FG_ART = {
  tuft: { w: 5, h: 3, px: [[1, 0, 0], [3, 0, 1], [0, 1, 0], [1, 1, 0], [3, 1, 0], [1, 2, 0], [2, 2, 0], [3, 2, 0]], col: ['#4aa877', '#8fe2b2'] },
  trio: { w: 6, h: 5, px: [[1, 0, 0], [0, 1, 0], [1, 1, 1], [2, 1, 0], [1, 2, 0], [4, 2, 2], [3, 3, 2], [5, 3, 2], [4, 4, 2], [4, 3, 1]], col: ['#f7f4dc', '#f2c96a', '#f9f1e8'] },
  clover: { w: 5, h: 4, px: [[0, 0, 0], [1, 0, 0], [3, 0, 0], [4, 0, 0], [0, 1, 0], [1, 1, 1], [3, 1, 1], [4, 1, 0], [1, 2, 0], [2, 2, 0], [3, 2, 0], [2, 3, 2]], col: ['#45a46c', '#66c48b', '#3d8f60'] },
  pebbles: { w: 6, h: 3, px: [[0, 0, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1], [2, 1, 2], [4, 1, 0], [4, 2, 1], [5, 2, 2]], col: ['#cfd6cf', '#97a39d', '#6e7c77'] },
  bladeA: { w: 3, h: 2, px: [[0, 0, 0], [2, 0, 0], [1, 1, 0]], col: ['#4ba987'] },
  bladeB: { w: 2, h: 3, px: [[1, 0, 0], [0, 1, 0], [0, 2, 0]], col: ['#8ee3b0'] },
  bladeC: { w: 1, h: 2, px: [[0, 0, 0], [0, 1, 0]], col: ['#4fae7d'] },
  white: { w: 3, h: 3, px: [[1, 0, 0], [0, 1, 0], [1, 1, 1], [2, 1, 0], [1, 2, 0]], col: ['#f8f8ee', '#f5d75a'] },
  butter: { w: 3, h: 3, px: [[1, 0, 0], [0, 1, 0], [1, 1, 1], [2, 1, 0], [1, 2, 0]], col: ['#f7d64a', '#fff6c8'] },
  pink: { w: 3, h: 3, px: [[1, 0, 0], [0, 1, 0], [1, 1, 1], [2, 1, 0], [1, 2, 0]], col: ['#f3a9c6', '#fff0d0'] },
  lilac: { w: 3, h: 3, px: [[1, 0, 0], [0, 1, 0], [1, 1, 1], [2, 1, 0], [1, 2, 0]], col: ['#c4a8ef', '#fff0d0'] }
};
for (const k in FG_ART) FG_ART[k].c32 = FG_ART[k].col.map(fgPack);
const FG_SMALL = [['tuft', 0.35], ['trio', 0.15], ['clover', 0.25], ['pebbles', 0.25]];
const FG_FINE = [['bladeA', 0.35], ['bladeB', 0.15], ['bladeC', 0.15], ['white', 0.1], ['butter', 0.08], ['pink', 0.06], ['lilac', 0.06]];
function fgPick(list, r) { for (const [k, p] of list) { if (r < p) return FG_ART[k]; r -= p; } return FG_ART[list[0][0]]; }
// paints one picture at data (lx, ly) if every pixel it covers is the base mint and it lies wholly inside the data
function fgStamp(u, w, lx0, lx1, Y0, Y1, a, lx, ly) {
  if (lx < lx0 || ly < Y0 || lx + a.w > lx1 || ly + a.h > Y1) return false;
  for (const q of a.px) if (u[(ly + q[1]) * w + lx + q[0]] !== FG_BASE) return false;
  for (const q of a.px) u[(ly + q[1]) * w + lx + q[0]] = a.c32[q[2]];
  return true;
}
// the stretches of the world it covers, in px: the zone's regions (not its towns), with the rivers between them
let FG_SPANS = null;
// (time spent in each step of the last pass, ms: grid, shadows, blocks, small things, fine detail, colours)
const FG_T = [0, 0, 0, 0, 0, 0];
function fgSpans() {
  if (FG_SPANS) return FG_SPANS;
  const T = WG_T, on = r => r && r.zone === FGRASS.zone && !r.town, R = REGIONS.slice().sort((a, b) => a.ox - b.ox), out = [];
  for (let i = 0; i < R.length; i++) {
    if (!on(R[i])) continue;
    const x0 = R[i].ox * T, x1 = (R[i].ox + R[i].w) * T, prev = out[out.length - 1];
    if (prev && on(R[i - 1])) prev[1] = x1; else out.push([x0, x1]);
  }
  return (FG_SPANS = out);
}
// the rows that hold land between world x0 and x1 (the maps and their side areas, with a margin for the shore lines)
function fgRows(x0, x1, H) {
  const T = WG_T; let y0 = H, y1 = 0;
  for (const r of REGIONS) for (const q of [r, ...(r.subs || [])]) {
    if (q.ox * T >= x1 || (q.ox + q.w) * T <= x0) continue;
    y0 = Math.min(y0, q.oy * T - 16); y1 = Math.max(y1, (q.oy + q.h) * T + 16);
  }
  y0 = Math.max(0, y0 & ~7); y1 = Math.min(H, (y1 + 7) & ~7);
  return y1 > y0 ? [y0, y1] : null;
}
// the trees standing near world x0..x1 (bank '001'), for their shadows
function fgTrees(bg, x0, x1) {
  const w = window.GAME && GAME.world;
  if (!w || !w.overworld || (bg && w.bg && w.bg !== bg) || !Array.isArray(w.objects)) return [];
  // (the trees sorted into 512 px columns once per object list: the list has ~37,000 objects)
  const L = w.objects;
  if (FG_TREES.list !== L || FG_TREES.n !== L.length) {
    FG_TREES.list = L; FG_TREES.n = L.length; FG_TREES.cols = new Map();
    for (const o of L) if (o && o.bank === '001') { const k = Math.floor(o.x / 512); let a = FG_TREES.cols.get(k); if (!a) FG_TREES.cols.set(k, a = []); a.push(o); }
  }
  const out = [];
  for (let k = Math.floor((x0 - 60) / 512); k <= Math.floor((x1 + 40) / 512); k++) for (const o of FG_TREES.cols.get(k) || []) if (o.x > x0 - 60 && o.x < x1 + 40) out.push(o);
  return out;
}
const FG_TREES = { list: null, n: 0, cols: null };
// PHONE COSTS (2026-11-28): the grass colours are looked up in a small typed hash (FG_HK / FG_HV) whose values point into one flat
// table of versions (FG_TT, 30 per colour), instead of a Map lookup at every change of colour along a row. Same colours out.
const FG_HSIZE = 8192, FG_HK = new Uint32Array(FG_HSIZE), FG_HV = new Int32Array(FG_HSIZE).fill(-2);
let FG_TT = new Uint32Array(FG_LEVELS_H * FG_LEVELS_L * 512), FG_TN = 0, FG_HC = 0;
// the offset of colour p's versions in FG_TT, or -1 for a colour that is not grass
function fgTIdx(p) {
  let h = Math.imul(p, 0x9e3779b1) >>> 19;
  for (;;) {
    const v = FG_HV[h];
    if (v === -2) break;
    if (FG_HK[h] === p) return v;
    h = (h + 1) & (FG_HSIZE - 1);
  }
  const t = fgTable(p);
  let o = -1;
  if (t) {
    if (FG_TN + t.length > FG_TT.length) { const n = new Uint32Array(FG_TT.length * 2); n.set(FG_TT); FG_TT = n; }
    o = FG_TN; FG_TT.set(t, o); FG_TN += t.length;
  }
  FG_HK[h] = p; FG_HV[h] = o; FG_HC++;
  return o;
}
// (cleared between passes when it fills up; never during one, so offsets held by a pass stay good)
function fgTReset() { if (FG_HC > FG_HSIZE * 0.6) { FG_HV.fill(-2); FG_HC = 0; FG_TN = 0; } }
// THE PASS: u = the pixels (Uint32, 0xAABBGGRR) of world px x0..x0+w by rows 0..H (a chunk is the world's full height);
// only the part inside the zone's stretches changes.
function fgPass(u, x0, w, H, bg) {
  const t0 = performance.now(), F = FGRASS;
  for (const [a, b] of fgSpans()) {
    const s0 = Math.max(a, x0), s1 = Math.min(b, x0 + w); if (s1 <= s0) continue;
    const rows = fgRows(s0, s1, H); if (!rows) continue;
    fgPart(u, x0, w, s0 - x0, s1 - x0, rows[0], rows[1], bg);
  }
  F.last = { ms: +(performance.now() - t0).toFixed(2), fast: !!(typeof SET !== 'undefined' && SET.fast), parts: FG_T.map(v => +v.toFixed(2)) };
  FG_T.fill(0);
}
// THE PREPARATION of one stretch, world px X0..X1 (even) by Y0..Y1 (multiples of 8): each 2 x 2 block's levels and the list of
// small things to stamp. Needs no pixels, so it is worked out ahead in idle time, a slice at a time (fgPrep is a generator: it
// stops at a row's end once performance.now() passes FG_DL), and kept in FG_PRE until the chunk is painted.
const FG_PRE = new Map();
let FG_DL = Infinity;
const FG_ARTS = Object.values(FG_ART);
function* fgPrep(X0, X1, Y0, Y1, bg) {
  let tp = performance.now();
  const F = FGRASS, bw = (X1 - X0) >> 1, bh = (Y1 - Y0) >> 1;
  // 1) hue and light, in levels, on a world-aligned 8 px grid (the noises are far broader than 8 px)
  const gx0 = Math.floor(X0 / 8), gx1 = Math.ceil(X1 / 8) + 1, gy0 = Y0 >> 3, gy1 = (Y1 >> 3) + 1, gw = gx1 - gx0 + 1;
  const GH = new Float32Array(gw * (gy1 - gy0 + 1)), GL = new Float32Array(GH.length);
  const k2 = 2 * Math.PI / F.cPeriod;
  for (let j = gy0; j <= gy1; j++) {
    for (let i = gx0; i <= gx1; i++) {
      const X = i * 8, Y = j * 8, n = (j - gy0) * gw + (i - gx0);
      const C = Math.sin((X * 0.8 + Y * 0.45) * k2) * 0.6 + Math.sin((X * 0.23 - Y * 0.7) * k2 * 0.7 + 1.3) * 0.4;
      GH[n] = (fgNoise(X, Y, F.aScale, 11) - 0.5) * F.aGain + C * F.cHue;
      GL[n] = (fgNoise(X, Y, F.bScale, 23) - 0.5) * F.bGain + C * F.cLight;
    }
    if (performance.now() > FG_DL) { FG_T[0] += performance.now() - tp; yield; tp = performance.now(); }
  }
  FG_T[0] += performance.now() - tp; tp = performance.now();
  // 2) the trees' soft shadows, per 2 x 2 block
  const shade = new Float32Array(bw * bh), S = F.shadow;
  for (const o of fgTrees(bg, X0, X1)) {
    const cx = o.x + S[0], cy = o.bottom + S[1];
    const bx0 = Math.max(0, Math.floor((cx - S[2] - X0) / 2)), bx1 = Math.min(bw - 1, Math.ceil((cx + S[2] - X0) / 2));
    const by0 = Math.max(0, Math.floor((cy - S[3] - Y0) / 2)), by1 = Math.min(bh - 1, Math.ceil((cy + S[3] - Y0) / 2));
    for (let by = by0; by <= by1; by++) for (let bx = bx0; bx <= bx1; bx++) {
      const dx = (X0 + bx * 2 + 1 - cx) / S[2], dy = (Y0 + by * 2 + 1 - cy) / S[3], d = dx * dx + dy * dy;
      if (d < 1) { const k = 1 - d; shade[by * bw + bx] = Math.max(shade[by * bw + bx], k * (2 - k)); }
    }
  }
  FG_T[1] += performance.now() - tp;
  if (performance.now() > FG_DL) yield;
  tp = performance.now();
  // 3) each 2 x 2 block's levels, snapped to whole levels through a 4 x 4 Bayer pattern (pixel-art edges, not smooth)
  const blk = new Uint8Array(bw * bh), ti = new Int32Array(bw), tf = new Float32Array(bw);
  for (let bx = 0; bx < bw; bx++) { const f = (X0 + bx * 2 + 1) / 8 - gx0; ti[bx] = f | 0; tf[bx] = f - (f | 0); }
  for (let by = 0; by < bh; by++) {
    const Y = Y0 + by * 2, fy = (Y + 1) / 8 - gy0, j = fy | 0, s = fy - j, r0 = j * gw, r1 = r0 + gw, wy = (Y >> 1) & 3;
    for (let bx = 0; bx < bw; bx++) {
      const i = ti[bx], t = tf[bx], wx = ((X0 >> 1) + bx) & 3;
      const h0 = GH[r0 + i] + (GH[r0 + i + 1] - GH[r0 + i]) * t, h1 = GH[r1 + i] + (GH[r1 + i + 1] - GH[r1 + i]) * t;
      const l0 = GL[r0 + i] + (GL[r0 + i + 1] - GL[r0 + i]) * t, l1 = GL[r1 + i] + (GL[r1 + i + 1] - GL[r1 + i]) * t;
      const sh = shade[by * bw + bx];
      const hv = h0 + (h1 - h0) * s + sh * S[5], lv = l0 + (l1 - l0) * s - sh * S[4];
      const th = (FG_BAYER[wy * 4 + wx] + 0.5) / 16, tl = (FG_BAYER[((wy + 2) & 3) * 4 + ((wx + 1) & 3)] + 0.5) / 16;
      let hl = Math.floor(hv + th), ll = Math.floor(lv + tl);
      hl = hl < F.hMin ? F.hMin : hl > F.hMax ? F.hMax : hl; ll = ll < F.lMin ? F.lMin : ll > F.lMax ? F.lMax : ll;
      blk[by * bw + bx] = (hl - F.hMin) * FG_LEVELS_L + (ll - F.lMin);
    }
    if ((by & 15) === 15 && performance.now() > FG_DL) { FG_T[2] += performance.now() - tp; yield; tp = performance.now(); }
  }
  FG_T[2] += performance.now() - tp; tp = performance.now();
  // 4) where the small things go, in the order they are stamped: on a 10 px grid (A: tufts, flower trios; B: clover, pebbles),
  //    then the fine detail (C) on a 5 px grid; only those wholly inside this stretch (one across a chunk's edge is left out on
  //    both sides). Each entry: world x, world y, picture. Whether it is stamped (every pixel under it the base mint) is checked
  //    on the pixels when the chunk is painted.
  let st = new Int32Array(3 * 1024), sn = 0;
  const put = (x, y, a) => { if (sn + 3 > st.length) { const n = new Int32Array(st.length * 2); n.set(st); st = n; } st[sn++] = x; st[sn++] = y; st[sn++] = FG_ARTS.indexOf(a); };
  const inside = (a, px, py) => px >= X0 && py >= Y0 && px + a.w <= X1 && py + a.h <= Y1;
  const cs = F.cell, cx0 = Math.ceil(X0 / cs), cx1 = Math.floor(X1 / cs), cy0 = Math.ceil(Y0 / cs), cy1 = Math.floor(Y1 / cs);
  for (let cy = cy0; cy < cy1; cy++) for (let cx = cx0; cx < cx1; cx++) {
    if (fgHash(cx, cy, 101) >= F.cellRate) continue;
    const a = fgPick(FG_SMALL, fgHash(cx, cy, 102));
    const px = cx * cs + Math.floor(fgHash(cx, cy, 103) * (cs - a.w + 1)), py = cy * cs + Math.floor(fgHash(cx, cy, 104) * (cs - a.h + 1));
    if (inside(a, px, py)) put(px, py, a);
  }
  FG_T[3] += performance.now() - tp; tp = performance.now();
  const fine = sn;
  // (PERFORMANCE = Fast: no fine detail, if it ever costs too much on a phone; see FGRASS.last)
  {
    const fs = F.fine, fx0 = Math.ceil(X0 / fs), fx1 = Math.floor(X1 / fs), fy0 = Math.ceil(Y0 / fs), fy1 = Math.floor(Y1 / fs);
    for (let cy = fy0; cy < fy1; cy++) {
      for (let cx = fx0; cx < fx1; cx++) {
        const r = fgHash(cx, cy, 201); if (r >= F.fineRate) continue;
        const n = fgNoise1(cx * fs, cy * fs, F.fineScale, 31), dens = Math.min(1, Math.max(0, (n - F.fineFrom) / 0.25)) * F.fineRate;
        if (r >= dens) continue;
        const a = fgPick(FG_FINE, fgHash(cx, cy, 202));
        const px = cx * fs + Math.floor(fgHash(cx, cy, 203) * (fs - a.w + 1)), py = cy * fs + Math.floor(fgHash(cx, cy, 204) * (fs - a.h + 1));
        if (inside(a, px, py)) put(px, py, a);
      }
      if ((cy & 15) === 15 && performance.now() > FG_DL) { FG_T[4] += performance.now() - tp; yield; tp = performance.now(); }
    }
  }
  FG_T[4] += performance.now() - tp;
  return { blk, st, sn, fine };
}
// a preparation worked out in one go (FG_DL lifted for it)
function fgPrepNow(X0, X1, Y0, Y1, bg) {
  const dl = FG_DL; FG_DL = Infinity;
  try { const g = fgPrep(X0, X1, Y0, Y1, bg); let r = g.next(); while (!r.done) r = g.next(); return r.value; } finally { FG_DL = dl; }
}
// one stretch of the data: columns lx0..lx1 (even), rows Y0..Y1 (multiples of 8). With the preparation ready this is the cheap
// part: the stamps (a check of a few pixels each) and one table look-up per grass pixel.
function fgPart(u, x0, w, lx0, lx1, Y0, Y1, bg, pre) {
  const X0 = x0 + lx0, X1 = x0 + lx1, bw = (lx1 - lx0) >> 1, key = X0 + ',' + X1 + ',' + Y0 + ',' + Y1;
  let P = pre || FG_PRE.get(key);
  if (P) FG_PRE.delete(key); else P = fgPrepNow(X0, X1, Y0, Y1, bg);
  fgApply(u, x0, w, lx0, lx1, Y0, Y1, bw, P);
}
function fgApply(u, x0, w, lx0, lx1, Y0, Y1, bw, P) {
  fgStampAll(u, x0, w, lx0, lx1, Y0, Y1, P);
  fgTReset();
  fgColourRows(u, w, lx0, lx1, Y0, Y0, Y1, bw, P.blk);
}
// the small things, then the fine detail (left out on Fast only if FGRASS.fastSkipsFine), in their order
function fgStampAll(u, x0, w, lx0, lx1, Y0, Y1, P) {
  const tp = performance.now(), st = P.st, end = typeof SET !== 'undefined' && SET.fast && FGRASS.fastSkipsFine ? P.fine : P.sn;
  for (let k = 0; k < end; k += 3) fgStamp(u, w, lx0, lx1, Y0, Y1, FG_ARTS[st[k + 2]], st[k] - x0, st[k + 1]);
  FG_T[3] += performance.now() - tp;
}
// the colour pass over rows ya..yb of a stretch starting at row Y0: every grass-coloured pixel takes its block's version (a run
// of one colour reuses its look-up). Rows are independent, so a chunk can be coloured a band of rows at a time.
function fgColourRows(u, w, lx0, lx1, Y0, ya, yb, bw, blk) {
  const tp = performance.now();
  let TT = FG_TT;
  for (let y = ya; y < yb; y++) {
    const brow = ((y - Y0) >> 1) * bw - (lx0 >> 1), row = y * w;
    let lp = -1, lo = -1;
    for (let x = lx0; x < lx1; x++) {
      const i = row + x, p = u[i];
      if (p !== lp) { lp = p; lo = fgTIdx(p); TT = FG_TT; }
      if (lo >= 0) u[i] = TT[lo + blk[brow + (x >> 1)]];
    }
  }
  FG_T[5] += performance.now() - tp;
}
FGRASS.fastSkipsFine = false;
// (FGRASS.off = true: chunks painted from then on are left as they were; for tests)
FGRASS.off = false;
// THE HOOK (PHONE FRAME WORK, 2026-11-28; it replaces the chunkCanvas / z2TintData / drawWorld wrappers of the same day): a pass
// of world.js's chunk job (chunkPixelSteps), after z2tint.js's. z2tint hands over each stretch's recoloured pixels (J.px, the
// chunk's CPU canvas J.c); the grass is laid on them by fgLate: the preparation (ready from FG_PRE, the one being worked out
// ahead carried on, or made here) a slice at a time, then the stamps, then the colours a band of rows at a time, each band put
// back on the canvas. The chunk is shown only once the job is done, so it never changes in view; a chunk needed at once runs it
// all in one go (BG_JOB.dl = Infinity). Same pixels as before (every chunk hashed before and after).
const FG_LE = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
// the stretches of one span of pixels (world x0, width w, rows H), each with its key and rows, or null where there is no land
function fgParts(x0, w, H) {
  const out = [];
  for (const [a, b] of fgSpans()) {
    const s0 = Math.max(a, x0), s1 = Math.min(b, x0 + w); if (s1 <= s0) continue;
    const rows = fgRows(s0, s1, H); if (!rows) continue;
    out.push({ s0, s1, Y0: rows[0], Y1: rows[1], key: s0 + ',' + s1 + ',' + rows[0] + ',' + rows[1] });
  }
  return out;
}
// a generator stepped under the chunk job's deadline (FG_DL = BG_JOB.dl while it runs, then put back)
function* fgDriven(gen) {
  for (;;) {
    const dl = FG_DL; FG_DL = typeof BG_JOB !== 'undefined' ? BG_JOB.dl : Infinity;
    let r;
    try { r = gen.next(); } finally { FG_DL = dl; }
    if (r.done) return r.value;
    yield;
  }
}
if (FG_LE && typeof chunkPixelSteps === 'function') {
  const base = chunkPixelSteps;
  chunkPixelSteps = function* (bg, ch, J) {
    yield* base(bg, ch, J);
    if (FGRASS.off) return;
    for (const L of J.px || []) {
      if (!L.d || L.d.byteOffset % 4 || L.d.length !== L.w * L.H * 4) continue;
      const parts = fgParts(L.x0, L.w, L.H);
      if (!parts.length) continue;
      for (const p of parts) {
        p.pre = FG_PRE.get(p.key) || null;
        if (p.pre) { FG_PRE.delete(p.key); continue; }
        // (the one being worked out ahead carries on where it was)
        const Q = FG_AHEAD.job;
        if (Q && Q.key === p.key && Q.bg === bg) { p.gen = Q.gen; FG_AHEAD.job = null; } else p.gen = fgPrep(p.s0, p.s1, p.Y0, p.Y1, bg);
      }
      const u = new Uint32Array(L.d.buffer, L.d.byteOffset, L.d.length >> 2);
      // (ROUND 2, keep: these pixels cover the whole chunk, and world.js puts them (J.px) on the graphics card's canvas itself, so the
      // bands are not put back on the work canvas, which is not read again)
      yield* fgDriven(fgLate({ ch, c: J.c, bg, L: { u, x0: L.x0, w: L.w, H: L.H }, parts, keep: L.x0 === ch.x && L.w === ch.w && L.H === J.c.height }));
      FG_T.fill(0);
    }
  };
}
// lays the grass on one stretch of a chunk being painted (fgLate, a generator): its preparations a slice at a time, then the
// stamps, then the colours a band of rows at a time, each band put back on the canvas as it is done (so no slice runs long).
function* fgLate(J) {
  let worked = false;
  for (const p of J.parts) if (!p.pre) { p.pre = yield* p.gen; p.gen = null; worked = true; }
  if (worked) yield;
  const L = J.L, g = J.c.getContext('2d'), ox = L.x0 - J.ch.x;
  for (const p of J.parts) {
    const lx0 = p.s0 - L.x0, lx1 = p.s1 - L.x0, bw = (lx1 - lx0) >> 1;
    fgStampAll(L.u, L.x0, L.w, lx0, lx1, p.Y0, p.Y1, p.pre);
    if (performance.now() > FG_DL - 1) yield;
    let ya = p.Y0;
    while (ya < p.Y1) {
      fgTReset();
      let yb = ya;
      do { const yn = Math.min(p.Y1, yb + 8); fgColourRows(L.u, L.w, lx0, lx1, p.Y0, yb, yn, bw, p.pre.blk); yb = yn; } while (yb < p.Y1 && performance.now() <= FG_DL - 0.5);
      const d = new Uint8ClampedArray(L.u.buffer, L.u.byteOffset + ya * L.w * 4, (yb - ya) * L.w * 4);
      if (!J.keep) g.putImageData(new ImageData(d, L.w, yb - ya), ox, ya, lx0, 0, lx1 - lx0, yb - ya);
      ya = yb;
      if (ya < p.Y1) yield;
    }
  }
}
// AHEAD: while walking, the preparations of the unpainted chunks up to two chunks past the view are worked out in idle time, in
// slices of at most FG_AHEAD.slice ms (and never past the idle deadline), nearest first, so painting a chunk only stamps and
// recolours.
const FG_AHEAD = { id: 0, bg: null, cam: 0, vw: 0, keep: 8, slice: 2.5, job: null };
function fgAheadNext() {
  const Q = FG_AHEAD, bg = Q.bg; if (!bg || !bg.chunks) return null;
  const C = bg.chunks, w = C[0] ? C[0].w : 512, i0 = Math.max(0, Math.floor((Q.cam - 2 * w) / w)), i1 = Math.min(C.length - 1, Math.floor((Q.cam + Q.vw + 2 * w) / w));
  let best = null, bd = Infinity;
  for (let i = i0; i <= i1; i++) {
    const ch = C[i]; if (!ch || ch.c) continue;
    for (const [a, b] of fgSpans()) {
      const s0 = Math.max(a, ch.x), s1 = Math.min(b, ch.x + ch.w); if (s1 <= s0) continue;
      const rows = fgRows(s0, s1, bg.height); if (!rows) continue;
      const key = s0 + ',' + s1 + ',' + rows[0] + ',' + rows[1]; if (FG_PRE.has(key)) continue;
      const d = Math.abs(ch.x + ch.w / 2 - (Q.cam + Q.vw / 2)); if (d < bd) { bd = d; best = [key, s0, s1, rows[0], rows[1]]; }
    }
  }
  return best;
}
function fgIdleAsk() { const Q = FG_AHEAD; if (!Q.id && typeof requestIdleCallback === 'function') Q.id = requestIdleCallback(fgAheadRun, { timeout: 1500 }); }
function fgAheadRun(dl) {
  const Q = FG_AHEAD; Q.id = 0;
  if (FGRASS.off) return;
  // (LAG REPORT HF5FUT, 2026-12-03: only for the ground on screen, as world.js bgIdlePaint; paused, so tendChunks asks again)
  if (typeof bgShown === 'function' && !bgShown(Q.bg)) { Q.paused = true; return; }
  // (ROUND 2: in a menu this waits too, as world.js's ground jobs do: bgMenuWait; asked again once the menu is closed)
  if (typeof bgMenuWait === 'function' && bgMenuWait(Q.bg, { x: Q.cam }, Q.vw)) { Q.paused = true; return; }
  Q.paused = false;
  const left = dl && !dl.didTimeout ? dl.timeRemaining() - 0.5 : Q.slice;
  if (left < 1) { fgIdleAsk(); return; }
  const dl0 = FG_DL; FG_DL = performance.now() + Math.min(Q.slice, left);
  try {
    let J = Q.job;
    // (a job for a stretch that has been painted meanwhile, or another world, is dropped)
    if (J && (J.bg !== Q.bg || J.ch.c)) J = Q.job = null;
    if (!J) {
      const n = fgAheadNext(); if (!n) return;
      const C = Q.bg.chunks, ch = C.find(c => c.x <= n[1] && c.x + c.w > n[1]);
      J = Q.job = { key: n[0], bg: Q.bg, ch, gen: fgPrep(n[1], n[2], n[3], n[4], Q.bg) };
    }
    const r = J.gen.next();
    if (r.done) {
      Q.job = null; FG_PRE.set(J.key, r.value); FG_T.fill(0);
      while (FG_PRE.size > Q.keep) FG_PRE.delete(FG_PRE.keys().next().value);
    }
  } catch (e) { Q.job = null; return; } finally {
    FG_DL = dl0;
    if (Q.job || fgAheadNext()) fgIdleAsk();
  }
}
if (typeof tendChunks === 'function' && typeof requestIdleCallback === 'function') {
  const base = tendChunks;
  tendChunks = function (bg, cam, vw) {
    base(bg, cam, vw);
    const Q = FG_AHEAD; if (Q.id || FGRASS.off || !fgSpans().length) return;
    const x = cam.x; if (Q.bg === bg && Math.abs(Q.cam - x) < 64 && Q.vw === vw && !(Q.paused && !(window.GAME && GAME.menu))) return;
    Q.bg = bg; Q.cam = x; Q.vw = vw;
    if (Q.job || fgAheadNext()) fgIdleAsk();
  };
}

;
// ==== js/morecards.js ====
'use strict';
// MORE CARDS, their looks (the cards themselves are in defs.js: HERO_CARDS, NPC_CARDS2, VARIANT; 2026-11-18).
//   HERO cards show the class's own hero (drawPlayerPreview, the class's default look) on the card.
//   ELITE variants wear a gold rim round their monster; GIANT variants are recoloured (each its own hue, fixed per monster) and, when
//   one fights for you, 1.35 times the size.
const MORECARDS = { eliteRim: 'sepia(0.35) saturate(1.3) brightness(1.1) drop-shadow(2px 0 0 #ffd23f) drop-shadow(-2px 0 0 #ffd23f) drop-shadow(0 2px 0 #ffd23f) drop-shadow(0 -2px 0 #ffd23f) drop-shadow(0 0 4px rgba(255,200,60,0.95))', giantScale: 1.35 };
const giantFilter = id => { const b = String(SPECIES[id] && SPECIES[id].base || id), h = 90 + (([...b].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0) % 180); return `hue-rotate(${h}deg) saturate(1.25) contrast(1.05)`; };
// the other kinds (2026-11-18): the element kinds tint the monster into their element's colour, keeping its shading
const vtint = (h, b = 1.05) => `sepia(0.75) saturate(2.2) hue-rotate(${h - 38}deg) brightness(${b})`;
const VARIANT_LOOK = {
  frost: vtint(200, 1.12), ember: vtint(12), venom: vtint(95), storm: vtint(55, 1.15), gale: vtint(150, 1.08),
  shadow: 'brightness(0.5) saturate(0.5) contrast(1.2) drop-shadow(0 0 3px rgba(150,80,255,0.9))',
  // (retuned 2026-11-19 so each kind still reads on the rank palettes: Radiant pale gold-white, Stone cool grey, Ancient bronze, Little pastel)
  radiant: 'grayscale(0.6) sepia(0.6) saturate(1.4) brightness(1.45) drop-shadow(0 0 3px rgba(255,240,170,0.95))',
  stone: 'grayscale(1) contrast(1.25) brightness(0.92)',
  ancient: 'sepia(1) saturate(1.6) hue-rotate(-12deg) brightness(0.82) contrast(1.2)',
  little: 'saturate(0.7) brightness(1.3) contrast(0.9)',
  crystal: 'saturate(0.35) brightness(1.35) hue-rotate(180deg) drop-shadow(0 0 2px rgba(180,240,255,0.95))',
};
const VARIANT_SCALE = { giant: 1.35, little: 0.75 };
const variantFilter = sp => { const S = typeof sp === 'string' && SPECIES[sp]; return !S || !S.variant ? null : S.variant === 'elite' ? MORECARDS.eliteRim : S.variant === 'giant' ? giantFilter(sp) : VARIANT_LOOK[S.variant] || null; };
// TINTED SHEETS (2026-11-19): a canvas filter on every draw is slow (the glows most of all, and on a phone), and a variant may be on
// screen many times over, or 56 times in the Monster Book. So each variant's frames are coloured once, each in its own padded cell
// (the gold rim and the glows can't bleed into a neighbour's frame), into one sheet per palette; the variant's bank is then a copy of
// its monster's with those sheets (registered in IMGS under 'tint:<id>:<pal>') and the frames moved to their new cells.
// PHONE LAG FIX (2026-11-28): a variant spawning in the Wilds had all its sheets coloured on the spot the first time it was drawn,
// each frame through the filter on its own (40-80 filter passes per palette, three palettes), a hitch as it came into view. Now
// the frames are laid out plain and the filter runs once over each whole sheet (the padding keeps each glow in its own cell, so it
// comes out the same), and a variant spawned in the Wilds (out of sight) has its sheets coloured one palette at a time in idle
// time (tintStep, queued by spawnMonster below and run by perfmemo.js PWARM); until they are ready it is drawn through the filter.
// COLOURING IN SMALL STEPS (2026-11-28, DESIGN.md "Colouring in small steps"): one palette in one idle job took 16-22 ms on the
// user's phone. Now an idle job (tintStep with a deadline) does one small step and hands it to the graphics card without waiting
// (perfmemo.js pwarmGpu, no read-back): the frames laid out a few at a time, then the filter run in bands of rows (TINT.stepPx
// pixels a step). A filter with glows is run as its parts one after another (the colour part, each drop-shadow), which gives the
// same pixels as the one filter; the colour part and the sharp drop-shadows go in bands (a sharp shadow's band reads a few rows
// more and is clipped to its rows), a blurred drop-shadow is one whole pass (cut in bands its blur comes out a little different).
// Checked pixel for pixel against the one-pass sheets. Without a deadline (tintedBank, the Monster Book) it is all done at once.
const TINT = { pad: 6, banks: {}, part: {}, stepPx: 32768, stepMs: 2, dl: { timeRemaining: () => 4 } };
// the filter's passes: colour functions together, each drop-shadow / blur on its own; ov: 0 colour only (bands), n a sharp
// shadow reaching n rows (bands reading n rows more, clipped), -1 one whole pass
function tintPasses(f) {
  const r = [], re = /(drop-shadow\((?:[^()]|\([^()]*\))*\)|blur\((?:[^()]|\([^()]*\))*\)|url\((?:[^()]|\([^()]*\))*\))/g;
  let last = 0, m;
  while ((m = re.exec(f))) { const pre = f.slice(last, m.index).trim(); if (pre) r.push(pre); r.push(m[0]); last = re.lastIndex; }
  const post = f.slice(last).trim(); if (post) r.push(post);
  return r.map(p => {
    if (!/^(drop-shadow|blur|url)\(/.test(p)) return { f: p, ov: 0 };
    const d = /^drop-shadow\(\s*(-?[\d.]+)(?:px)?\s+(-?[\d.]+)(?:px)?(?:\s+([\d.]+)(?:px)?)?\s+[#a-z]/i.exec(p);
    if (d && !(+d[3] > 0)) return { f: p, ov: Math.ceil(Math.max(Math.abs(+d[1]), Math.abs(+d[2]))) + 2 };
    return { f: p, ov: -1 };
  });
}
// (2026-11-30: was tintCanvas, which replaced caves.js tintCanvas(src, col) and froze the dark teleporter, rifts, raids, the tower and tinted homes)
function tintSheetCanvas(W, H) { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; }
// one step of the palette being coloured; returns [pixels worked, the canvas drawn into, the finished sheet or null]
function tintUnit(Pt, B, im) {
  const P = TINT.pad, W = Pt.W, H = Pt.H;
  let J = Pt.J;
  if (!J) { const [a, ga] = tintSheetCanvas(W, H); J = Pt.J = { a, ga, fi: 0, pi: 0, y: 0, src: null, dst: null, g: null }; }
  // the plain frames in their padded cells, a few at a time
  if (J.fi < B.frames.length) {
    let px = 0;
    while (J.fi < B.frames.length && px < TINT.stepPx) {
      const i = J.fi++, r = B.frames[i]; if (!r) continue;
      J.ga.drawImage(im, r[0], r[1], r[2], r[3], Pt.cells[i][0] + P, Pt.cells[i][1] + P, r[2], r[3]); px += r[2] * r[3] + 64;
    }
    if (J.fi >= B.frames.length) J.src = J.a;
    return [px, J.a, null];
  }
  // then the filter's passes, each in bands of rows (or whole)
  const p = Pt.ps[J.pi];
  if (!J.dst) [J.dst, J.g] = tintSheetCanvas(W, H);
  const g = J.g;
  let px;
  if (p.ov < 0) { g.filter = p.f; g.drawImage(J.src, 0, 0); g.filter = 'none'; J.y = H; px = W * H; }
  else {
    const y0 = J.y, y1 = Math.min(H, y0 + Math.max(8, Math.floor(TINT.stepPx / W)));
    if (!p.ov) { g.filter = p.f; g.drawImage(J.src, 0, y0, W, y1 - y0, 0, y0, W, y1 - y0); g.filter = 'none'; px = W * (y1 - y0); }
    else {
      const s0 = Math.max(0, y0 - p.ov), s1 = Math.min(H, y1 + p.ov);
      g.save(); g.beginPath(); g.rect(0, y0, W, y1 - y0); g.clip(); g.filter = p.f; g.drawImage(J.src, 0, s0, W, s1 - s0, 0, s0, W, s1 - s0); g.restore();
      px = W * (s1 - s0);
    }
    J.y = y1;
  }
  const c = J.dst;
  if (J.y >= H) { J.src = c; J.dst = J.g = null; J.y = 0; J.pi++; }
  if (J.pi < Pt.ps.length) return [px, c, null];
  Pt.J = null;
  return [px, c, c];
}
// tintStep(sp): all of it now (true when done, false while its art is loading). tintStep(sp, deadline): one idle job's worth
// (TINT.stepPx pixels, at most TINT.stepMs or the idle time left); 0 when there is more to do
function tintStep(sp, dl) {
  if (TINT.banks[sp]) return true;
  const f = variantFilter(sp), B = D.monsters[sp]; if (!f || !B || !B.frames) return true;
  // (not loaded yet: next time)
  const ims = (B.imgs || [B.img]).map(src => img(src)); if (ims.some(im => !im || !im.complete || !im.naturalWidth)) return false;
  let Pt = TINT.part[sp];
  if (!Pt) {
    const P = TINT.pad, cells = [], frames = [];
    let x = 0, y = 0, rowH = 0, W = 0; const MAXW = 1024;
    B.frames.forEach((r, i) => {
      if (!r) { frames.push(r); cells.push(null); return; }
      const w = r[2] + P * 2, h = r[3] + P * 2;
      if (x + w > MAXW) { x = 0; y += rowH; rowH = 0; }
      cells.push([x, y]); frames.push([x, y, w, h, r[4] - P, r[5] - P]); x += w; rowH = Math.max(rowH, h); W = Math.max(W, x);
    });
    Pt = TINT.part[sp] = { cells, frames, W: Math.max(1, W), H: Math.max(1, y + rowH), keys: [], ps: tintPasses(f), J: null };
  }
  const t0 = performance.now(), P = TINT.pad;
  const lim = dl ? Math.min(TINT.stepMs, dl.timeRemaining ? dl.timeRemaining() - 0.5 : TINT.stepMs) : Infinity;
  let px = 0;
  while (Pt.keys.length < ims.length) {
    const k = Pt.keys.length, im = ims[k];
    let c;
    if (!dl && !Pt.J) {
      // all at once (nothing begun on this palette): the plain frames, then the whole sheet through the filter in one pass
      const [a, ga] = tintSheetCanvas(Pt.W, Pt.H);
      B.frames.forEach((r, i) => { if (r) ga.drawImage(im, r[0], r[1], r[2], r[3], Pt.cells[i][0] + P, Pt.cells[i][1] + P, r[2], r[3]); });
      const [c1, g] = tintSheetCanvas(Pt.W, Pt.H); g.filter = f; g.drawImage(a, 0, 0); c = c1;
    } else {
      const u = tintUnit(Pt, B, im); px += u[0]; c = u[2];
      // (the step goes to the graphics card now, without a wait; with no WebGL, a finished sheet is read once as before)
      if (dl && !(typeof pwarmGpu === 'function' && pwarmGpu(u[1])) && c && typeof pwarmFlush === 'function') pwarmFlush(c);
    }
    if (c) { const key = `tint:${sp}:${k}`; IMGS[key] = c; Pt.keys.push(key); }
    if (dl && (px >= TINT.stepPx || performance.now() - t0 >= lim)) break;
  }
  if (Pt.keys.length < ims.length) return 0;
  TINT.banks[sp] = { ...B, imgs: Pt.keys, frames: Pt.frames }; delete TINT.part[sp];
  return true;
}
function tintedBank(sp) {
  if (TINT.banks[sp]) return TINT.banks[sp];
  for (let n = 0; n < 8; n++) if (tintStep(sp)) break;
  return TINT.banks[sp] || null;
}
// queued for idle time (perfmemo.js pwarmAdd); without it, built at once as before
function tintSoon(sp) {
  if (TINT.banks[sp] || !variantFilter(sp)) return;
  if (typeof pwarmAdd !== 'function') { tintedBank(sp); return; }
  // (one small step per idle job, painted there and then by tintStep, not in the frame that first shows it; 'step': more to do,
  // so PWARM keeps this job first and the monster is finished before the next one is begun)
  pwarmAdd('tint:' + sp, dl => { const r = tintStep(sp, dl || TINT.dl); return r === 0 ? 'step' : r; });
}
{
  const mp = monsterPreview;
  monsterPreview = (sp, x, y, maxW, maxH, tier = 0, now = 0, anim = 'idle', maxScale = 1.5) => {
    const S = typeof sp === 'string' && SPECIES[sp];
    if (S && S.hero != null && typeof drawPlayerPreview === 'function') {   // a hero card: the hero, standing, facing you
      const s = Math.min(maxScale * 1.6, maxH / 34, maxW / 24);
      try { ctx.save(); drawPlayerPreview(S.hero, null, null, 'idle', 2, x + maxW / 2, y + maxH / 2 + 20 * s, s, now, true); } catch (e) {} finally { ctx.restore(); }
      return;
    }
    const f = variantFilter(sp); if (!f) return mp(sp, x, y, maxW, maxH, tier, now, anim, maxScale);
    // (the coloured sheet: no filter per draw. TINT.noBuild: a one-off picture, casino.js casinoWallBake, takes the filter instead)
    const TB = TINT.noBuild ? TINT.banks[sp] : tintedBank(sp); if (TB) return mp(TB, x, y, maxW, maxH, tier, now, anim, maxScale);
    // (until it is ready: the filter, with the caller's own going last, so the book's dark silhouette of a monster not met yet stays dark)
    const prev = ctx.filter && ctx.filter !== 'none' ? ' ' + ctx.filter : '';
    ctx.save(); ctx.filter = f + prev; try { return mp(sp, x, y, maxW, maxH, tier, now, anim, maxScale); } finally { ctx.restore(); }
  };
  // a variant fighting for you (a deck companion or a summon): the giant is bigger
  const mm = makeMonster;
  makeMonster = (sp, ...rest) => { const m = mm(sp, ...rest); const S = SPECIES[sp], k = S && VARIANT_SCALE[S.variant]; if (m && k) { m.scale = (m.scale || 1) * k; m.h = Math.round((m.h || 28) * k); } return m; };
  // and drawn in its colours in the world
  const da = drawActor;
  drawActor = (a, now, opts) => {
    const f = a && a.kind === 'monster' && variantFilter(a.sp); if (!f) return da(a, now, opts);
    // (world.js draws a.bank when set: the coloured sheet. In the world it is coloured in idle time: tintSoon above)
    if (!a.bank) { const TB = TINT.banks[a.sp]; if (TB) a.bank = TB; else tintSoon(a.sp); }
    if (a.bank) return da(a, now, opts);
    ctx.save(); ctx.filter = f; try { return da(a, now, opts); } finally { ctx.restore(); }
  };
}
// which card a foe drops: an elite foe its Elite card, an Alpha (a side area's giant) its Giant card
const variantCardOf = (sp, kind) => { const id = (kind === 'elite' ? 'el_' : 'gi_') + sp; return SPECIES[id] ? id : sp; };
// the Monster Book: beating an elite foe fills its Elite page as well, and beating a side area's Alpha its Giant page
{
  const ok = onMonsterKill;
  onMonsterKill = (game, w, m) => {
    const r = ok(game, w, m);
    try { if (m && !m.ally && typeof mbookKill === 'function') { if (m.elite && SPECIES['el_' + m.sp]) mbookKill(game, 'el_' + m.sp, mbookPlace(w, m.x)); if (m.alphaKey && SPECIES['gi_' + m.sp]) mbookKill(game, 'gi_' + m.sp, mbookPlace(w, m.x)); } } catch (e) {}
    return r;
  };
}
// VARIANTS IN THE WILDS: a few of a zone's spawns (MORESPAWN.chance) come as one of that zone's kinds, in its colours, with its own name
// and skill, and drop that kind's card (its m.sp is the variant's id). Not bosses or elites; the Elite and Giant come from elites/Alphas.
const MORESPAWN = { chance: 0.08, offZone: 0.2, kinds: [['gale', 'little', 'venom'], ['shadow', 'venom', 'ancient'], ['storm', 'gale', 'radiant'], ['frost', 'crystal', 'ancient'], ['ember', 'stone', 'radiant']] };
function makeVariantFoe(m, kind) {
  const vid = VARIANT[kind] && VARIANT[kind].pfx + m.sp; if (!vid || !SPECIES[vid]) return false;
  const v = makeMonster(vid, m.tier, m.x, m.y);
  for (const k of ['sp', 'plist', 'passives', 'maxHp', 'hp', 'atk', 'spd', 'spell', 'scale', 'h']) m[k] = v[k];
  return true;
}
{
  const sm = spawnMonster;
  // (a fifth of the Wilds' variants are any kind at all, so every variant can be met somewhere)
  spawnMonster = (w, zi, initial, Rforce) => {
    const m = sm(w, zi, initial, Rforce);
    try { if (m && !m.boss && !m.elite && !SPECIES[m.sp].variant && Math.random() < MORESPAWN.chance) { const K = Math.random() < MORESPAWN.offZone ? MORE_KINDS : MORESPAWN.kinds[zi] || MORESPAWN.kinds[0]; makeVariantFoe(m, K[Math.floor(Math.random() * K.length)]); } } catch (e) {}
    // (it spawns out of sight: its coloured sheets are made in idle time before it is seen)
    try { if (m && SPECIES[m.sp] && SPECIES[m.sp].variant) tintSoon(m.sp); } catch (e) {}
    return m;
  };
}
// (2026-11-18) only 292 of the 676 variants could be met: a monster took only the kinds of the zones it lives in. Now a fifth of the
// Wilds' variants are any kind (above), and a summoned monster card is a variant one time in eight (any of the eleven Wilds kinds;
// Elite and Giant stay with elites and Alphas). The Monster Book files each variant where it is most often met: a zone where it
// lives that has its kind, else its monster's own zone.
const MORE_KINDS = Object.keys(VARIANT).filter(k => k !== 'elite' && k !== 'giant');
const MORESUMMON = { chance: 0.125 };
{
  const gr = gachaRoll;
  gachaRoll = (...a) => {
    const c = gr(...a);
    try { if (c && !c.fusion && SPECIES[c.sp] && !SPECIES[c.sp].variant && Math.random() < MORESUMMON.chance) { const k = MORE_KINDS[Math.floor(Math.random() * MORE_KINDS.length)], vid = VARIANT[k].pfx + c.sp; if (SPECIES[vid]) c.sp = vid; } } catch (e) {}
    return c;
  };
}
// THE MONSTER BOOK AND VARIANTS (2026-11-19): variants are NOT in MBOOK_ZONE, which also feeds the zone-complete prize, the weekly hunts
// and the Monster of the Day (a hunt for five Frost moles would be cruel). They have their own home (MBOOK_VZONE), their own VARIANTS
// tab, stay out of OFF ROAD, and their page says where they turn up.
const MBOOK_VZONE = {}, MBOOK_VNATIVE = {};
if (typeof MBOOK_ZONE !== 'undefined') {
  const lives = {}; ZONES.forEach((Z, z) => [...(Z.mobs || []), ...(Z.mobs2 || [])].forEach(sp => { (lives[sp] = lives[sp] || []).push(z); }));
  for (const vid of VARIANT_IDS) {
    const S = SPECIES[vid], home = (lives[S.base] || []).find(z => (MORESPAWN.kinds[z] || []).includes(S.variant));
    const z = home != null ? home : MBOOK_ZONE[S.base]; if (z != null) MBOOK_VZONE[vid] = z; MBOOK_VNATIVE[vid] = home != null;
    delete MBOOK_ZONE[vid];
  }
  const off = MBOOK_FILTERS.find(F => F.name === 'OFF ROAD'); if (off) { const ok = off.ok; off.ok = (sp, ...r) => !(SPECIES[sp] && SPECIES[sp].variant) && ok(sp, ...r); }
  const at = MBOOK_FILTERS.findIndex(F => F.name === 'MISSING');
  MBOOK_FILTERS.splice(at < 0 ? MBOOK_FILTERS.length : at, 0, { name: 'VARIANTS', ok: sp => !!(SPECIES[sp] && SPECIES[sp].variant) });
  const mw = mbookWhere;
  mbookWhere = (sp, px, pw, y, at2) => {
    const S = SPECIES[sp]; if (!S || !S.variant) return mw(sp, px, pw, y, at2);
    const z = MBOOK_VZONE[sp], zn = z != null ? ZONES[z].name : 'the Wilds';
    const where = S.variant === 'elite' ? `Elite foes · ${zn}` : S.variant === 'giant' ? `The Alpha of the Heights or Depths · ${zn}` : MBOOK_VNATIVE[sp] ? `Mostly ${zn} · now and then anywhere · summons` : `Now and then in ${zn} · summons`;
    text('Turns up', px + 12, y, '#9a917c', 7, 'left');
    text(where, px + pw / 2, y + 12, '#9fe8a8', 7, 'center');
    if (at2) { text('First beaten at', px + 12, y + 30, '#9a917c', 7, 'left'); text(at2, px + pw / 2, y + 42, '#e8e2cf', 6, 'center'); }
  };
}

;
// ==== js/market.js ====
'use strict';
// THE MARKET (2026-11-19, the user: "let's add a menu where people can sell/trade cards and gears"; they chose a shared market board).
// A MARKET tile on the hub opens it. Its tabs:
//   CARDS / GEAR  every card / gear listing on this game server (tools/serve.py /market/*): buy one with Enter twice (or two clicks).
//             A listing of your own shows YOURS. SORT (the button or F, on every tab): newest, price low / high, best rank, name.
//   SELL CARDS / SELL GEAR (2026-12-04, the user: "sell option has both gear and cards lets seperate that": one SELL tab
//             listed both mixed together)
//             your spare cards / gear (not in your deck, spells, fusion, loadouts or locked, not worn or held by your partner):
//             ← → set a price (it starts at twice the item's worth), Enter twice lists it; S twice QUICK SELLS it to the game
//             for its worth, no buyer needed.
//   MY STALL  your listings (Enter twice takes one back). Gold from sales, and listings a week old, are collected each time
//             you open the market.
// The item leaves your save when you list it and comes back if the server says no. Each item gets a fresh id with its new owner.
// Every player is known to the server by pr.mid (made once) and their hero's name.
const MKT = { F: { x: 34, y: 26, w: 572, h: 300 }, rows: 6, rowH: 36, tabs: ['CARDS', 'GEAR', 'SELL CARDS', 'SELL GEAR', 'MY STALL'],
  // (2026-11-19, the user: "have a sorting in market and separate card and gear tab in market": BROWSE and its F filter became CARDS and
  // GEAR tabs; SORT, the button or F, orders any list)
  sorts: ['NEWEST', 'PRICE: LOW', 'PRICE: HIGH', 'BEST RANK', 'NAME A-Z'], confirm: 3500, maxPrice: 9999999 };
const mktId = pr => pr.mid || (pr.mid = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8));
const mktName = pr => ((pr.look && pr.look.name) || 'Hero').slice(0, 24);
// what an item is worth to the game (a quick sale), and a round number near a price
// (2026-11-20, the user: "market items seem low when being sold": a quick sale paid about a seventh of what the same thing costs
// in a shop (cards 20 x (rank+1)^2 against the goddess towns' 150 x; gear 8 x against the smith's 30 x). It now pays HALF the
// shop price (MKT_WORTH.k), and a new listing's price starts at twice that, so at about the shop price.)
const MKT_WORTH = { card: 150, k: 0.5 };
const cardWorth = c => Math.round(MKT_WORTH.card * Math.pow((c.tier || 0) + 1, 2) * MKT_WORTH.k * (c.fusion ? 2 : 1));
const mktWorth = (kind, it) => kind === 'card' ? cardWorth(it) : (typeof gearPrice === 'function' ? Math.round(gearPrice(it) * MKT_WORTH.k) : typeof sellGear === 'function' ? sellGear(it) : 10);
const mktRound = v => { const e = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - 1)); return Math.max(1, Math.round(v / e) * e); };
// the cards and gear you can sell: nothing in use
function mktSellables(pr, kind) {
  const kept = typeof soulKeptUids === 'function' ? soulKeptUids(pr) : new Set([...(pr.deck || []), ...(pr.spells || []), pr.fusion]);
  // (2026-12-19, tester) the Spirit Cannon guard: a Ki card (ki.js isKi), the Dojo Master's gift, is never offered for sale
  const cards = (pr.cards || []).filter(c => !kept.has(c.uid) && !(typeof isKi === 'function' && isKi(c))).map(c => ({ kind: 'card', it: c }));
  const worn = new Set(GEAR_SLOTS.map(s => pr.eq && pr.eq[s]).filter(Boolean));
  const gear = (pr.gear || []).filter(g => !g.gs && !worn.has(g.uid) && !(pr.gearLock || []).includes(g.uid) && !(typeof partnerHolds === 'function' && partnerHolds(pr, g.uid))).map(g => ({ kind: 'gear', it: g }));
  return (kind === 'card' ? cards : kind === 'gear' ? gear : [...cards, ...gear]).sort((a, b) => (b.it.tier || 0) - (a.it.tier || 0));
}
function mktTake(pr, kind, it) {   // the item leaves your save
  if (kind === 'card') { pr.cards = (pr.cards || []).filter(c => c !== it); pr.deck = (pr.deck || []).filter(u => u !== it.uid); }
  else pr.gear = (pr.gear || []).filter(g => g !== it);
}
function mktGive(pr, kind, it) {   // an item joins your save, with a fresh id (in storage when the bag is full)
  const k = JSON.parse(JSON.stringify(it)); k.uid = uid(); pr.storage = pr.storage || { cards: [], gear: [] };
  // (2026-12-19, tester: the bag holds CARD_BAG_MAX cards now, core.js; this still said 200 and sent cards to Storage too early)
  if (kind === 'card') { if ((pr.cards || []).length >= CARD_BAG_MAX) pr.storage.cards.push(k); else pr.cards.push(k); }
  else { if ((pr.gear || []).length >= 80) pr.storage.gear.push(k); else pr.gear.push(k); }
  return k;
}
const mktItemName = (kind, it) => kind === 'card' ? (typeof cardName === 'function' ? cardName(it) : 'Card') : it.name || 'Gear';
const mktSub = (kind, it) => kind === 'card' ? `Card · rank ${RANKS[it.tier || 0]}${it.fusion ? ' · fusion' : ''}` : `${SLOT_LABEL[it.slot] || 'Gear'} · rank ${RANKS[it.tier || 0]}`;
// talking to the server
async function mktCall(path, body) {
  const r = await fetch(typeof srvUrl === 'function' ? srvUrl(path) : path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  if (!r.ok && r.status !== 400) throw new Error('http ' + r.status);
  return r.json();
}
function mktRefresh(game, m) {
  m.loading = true;
  mktCall('/market/list?mid=' + encodeURIComponent(mktId(game.profile))).then(d => { m.list = d.listings || []; m.err = null; m.loading = false; }).catch(() => { m.err = (typeof srvNeeded === 'function' && srvNeeded() && !(typeof srvBase === 'function' ? srvBase() : SET && SET.server)) ? 'Set the GAME SERVER first: Esc > SETTINGS > GAME SERVER, and type the address of the PC running the game.' : (typeof srvBase === 'function' && /^https:/.test(srvBase()) ? `The game server at ${srvHost()} is not answering: try again in a minute` : `The game server${SET && SET.server ? ' at ' + SET.server : ''} is not answering: is it running, and are you on the same network (or Tailscale)?`); m.loading = false; });
}
function mktCollect(game, m) {   // gold from sales and listings sent back, waiting since your last visit
  const pr = game.profile;
  mktCall('/market/collect', { mid: mktId(pr) }).then(d => {
    if (!d) return;
    if (d.gold) pr.gold = (pr.gold || 0) + d.gold;
    for (const b of d.back || []) mktGive(pr, b.kind, b.item);
    for (const s of d.sold || []) game.toast(`MARKET: ${s.buyer} bought your ${(SPECIES[s.name] && SPECIES[s.name].name) || s.name} for ${fmtG(s.price)}`, '#ffd27a');   // (a card's listing knows its card id, not its name)
    if ((d.back || []).length) game.toast(`MARKET: ${d.back.length} listing${d.back.length > 1 ? 's' : ''} a week old came back to you`, '#c9c1a8');
    if (d.gold || (d.back || []).length) game.save();
  }).catch(() => {});
}
function marketMenu(game) {
  const m = { type: 'market', tab: 0, cur: 0, scroll: 0, f: 0, list: null, err: null, ask: 0, askKey: null, price: null, priceFor: null };
  mktRefresh(game, m); mktCollect(game, m); return m;
}
// a press that must come twice: the first arms it (a toast says what will happen), the second within MKT.confirm does it
function mktConfirm(game, m, key, msg, col) {
  const now = performance.now();
  if (m.askKey === key && now - m.ask < MKT.confirm) { m.askKey = null; return true; }
  m.askKey = key; m.ask = now; game.toast(msg, col || '#ffe9a8'); return false;
}
// which tab is which: 0 CARDS, 1 GEAR (buying), 2 SELL CARDS, 3 SELL GEAR, 4 MY STALL
const mktIsSell = m => m.tab === 2 || m.tab === 3, mktSellKind = m => (m.tab === 2 ? 'card' : 'gear');
// the rows each tab shows
function mktRows(game, m) {
  const pr = game.profile, me = mktId(pr);
  let rows; mktSort.idx = new Map((m.list || []).map((L, i) => [L.id, i]));
  if (m.tab <= 1) rows = (m.list || []).filter(L => L.kind === (m.tab === 0 ? 'card' : 'gear')).map(L => ({ L, kind: L.kind, it: L.item, mine: L.mine || L.seller === me }));
  else if (mktIsSell(m)) rows = mktSellables(pr, mktSellKind(m));
  else rows = (m.list || []).filter(L => L.mine || L.seller === me).map(L => ({ L, kind: L.kind, it: L.item, mine: true }));
  return mktSort(rows, m.sort || 0);
}
// SORT: a listing's price (in SELL, what the item is worth), its rank, its name, or newest first (a listing's time; in SELL the bag's order)
function mktSort(rows, how) {
  const price = r => r.L ? r.L.price : mktWorth(r.kind, r.it), name = r => String(mktItemName(r.kind, r.it)).toLowerCase(), rank = r => r.it.tier || 0;
  const pos = r => (r.L && mktSort.idx ? mktSort.idx.get(r.L.id) : 0) || 0;   // (the server's own order breaks ties within a second: it adds new ones last)
  const by = [(a, b) => (b.L ? b.L.at : 0) - (a.L ? a.L.at : 0) || pos(b) - pos(a), (a, b) => price(a) - price(b), (a, b) => price(b) - price(a), (a, b) => rank(b) - rank(a) || price(a) - price(b), (a, b) => name(a).localeCompare(name(b))][how];
  return how === 0 && !rows.some(r => r.L) ? rows : rows.slice().sort(by);
}
const mktRow = i => ({ x: MKT.F.x + 14, y: MKT.F.y + 46 + i * MKT.rowH, w: MKT.F.w - 28, h: MKT.rowH - 4 });
const mktTab = i => ({ x: MKT.F.x + 14 + i * 80, y: MKT.F.y + 14, w: 78, h: 20 });
// (2026-12-04, words overlapping on a phone: Large text made "SORT: PRICE: HIGH" wider than its 88 px button and the gold ran
// into it. The button is now as wide as its longest label at the current text size, right-aligned in the frame, and the gold
// moved up to the title line.)
const mktSortBtn = () => { const w = Math.ceil(Math.max(...MKT.sorts.map(s => textW(`SORT: ${s}`, 7)))) + 14; return { x: MKT.F.x + MKT.F.w - 14 - w, y: MKT.F.y + 15, w, h: 18 }; };
const mktBtn = (i, n = 2) => { const w = 150, gap = 10, x0 = MKT.F.x + MKT.F.w - 14 - n * w - (n - 1) * gap; return { x: x0 + i * (w + gap), y: MKT.F.y + MKT.F.h - 34, w, h: 22 }; };
function mktBuy(game, m, r) {
  const pr = game.profile;
  if (r.mine) { game.toast('That listing is yours: take it back in MY STALL', '#c9c1a8'); return; }
  if ((pr.gold || 0) < r.L.price) { game.toast(`Not enough gold (${fmtG(r.L.price)})`, '#ff8a8a'); return; }
  if (!mktConfirm(game, m, 'buy' + r.L.id, `Buy ${mktItemName(r.kind, r.it)} for ${fmtG(r.L.price)}? Press again`, '#ffd27a')) return;
  m.busy = true;
  mktCall('/market/buy', { mid: mktId(pr), bname: mktName(pr), id: r.L.id }).then(d => {
    m.busy = false;
    if (!d || d.err) { game.toast(d && d.err === 'gone' ? 'Someone else bought it first' : `Could not buy it${d && d.err ? ': ' + d.err : ''}`, '#ff8a8a'); mktRefresh(game, m); return; }
    pr.gold = Math.max(0, (pr.gold || 0) - d.price); mktGive(pr, d.kind, d.item); game.save(); if (game.refreshPlayer) game.refreshPlayer();
    game.toast(`Bought ${mktItemName(d.kind, d.item)} for ${fmtG(d.price)}`, '#8fffd0'); mktRefresh(game, m);
  }).catch(() => { m.busy = false; game.toast('The market server did not answer', '#ff8a8a'); });
}
function mktList(game, m, r) {
  const pr = game.profile, price = m.price;
  if (!mktConfirm(game, m, 'list' + r.it.uid + ':' + price, `List ${mktItemName(r.kind, r.it)} for ${fmtG(price)}? Press again`, '#ffd27a')) return;
  mktTake(pr, r.kind, r.it); game.save(); m.busy = true;
  mktCall('/market/post', { mid: mktId(pr), sname: mktName(pr), kind: r.kind, item: r.it, price }).then(d => {
    m.busy = false;
    if (!d || d.err) { (r.kind === 'card' ? pr.cards : pr.gear).push(r.it); game.save(); game.toast(`Not listed${d && d.err ? ': ' + d.err : ''}`, '#ff8a8a'); return; }
    game.toast(`Listed ${mktItemName(r.kind, r.it)} for ${fmtG(price)} · anyone on this server can buy it`, '#8fffd0'); mktRefresh(game, m);
  }).catch(() => { m.busy = false; (r.kind === 'card' ? pr.cards : pr.gear).push(r.it); game.save(); game.toast('The market server did not answer · nothing was listed', '#ff8a8a'); });
}
function mktQuickSell(game, m, r) {
  const pr = game.profile, v = mktWorth(r.kind, r.it);
  const sell = () => { mktTake(pr, r.kind, r.it); pr.gold = (pr.gold || 0) + v; game.save(); game.toast(`Sold ${mktItemName(r.kind, r.it)} for ${fmtG(v)}`, '#ffd23f'); };
  // J3: a card of rank A and up asks once, in a clear panel (confirmask.js); everything else keeps the press-twice
  if (r.kind === 'card' && typeof zAskRare === 'function' && zAskRare(r.it)) {
    m.askKey = null;
    zAsk({ title: 'QUICK SELL THIS CARD?', name: `${mktItemName(r.kind, r.it)} (rank ${RANKS[r.it.tier]})`, lines: [`The game pays ${fmtG(v)} for it.`, 'A quick sale cannot be undone.'], yes: 'SELL', no: 'KEEP',
      onYes: () => { if ((pr.cards || []).includes(r.it)) sell(); } });
    return;
  }
  if (!mktConfirm(game, m, 'quick' + r.it.uid, `Sell ${mktItemName(r.kind, r.it)} to the game for ${fmtG(v)}? Press again`, '#ffe9a8')) return;
  sell();
}
function mktCancel(game, m, r) {
  const pr = game.profile;
  if (!mktConfirm(game, m, 'back' + r.L.id, `Take ${mktItemName(r.kind, r.it)} off the market? Press again`, '#ffe9a8')) return;
  m.busy = true;
  mktCall('/market/cancel', { mid: mktId(pr), id: r.L.id }).then(d => {
    m.busy = false;
    if (!d || d.err) { game.toast(d && d.err === 'gone' ? 'Too late: it has just been sold' : 'Could not take it back', '#ff8a8a'); mktRefresh(game, m); mktCollect(game, m); return; }
    mktGive(pr, d.kind, d.item); game.save(); game.toast(`${mktItemName(d.kind, d.item)} is back in your bag`, '#8fffd0'); mktRefresh(game, m);
  }).catch(() => { m.busy = false; game.toast('The market server did not answer', '#ff8a8a'); });
}
function updateMarket(game, m, dt) {
  const k = navInput(), rows = mktRows(game, m), n = rows.length;
  if (k.back) { game.closeMenu(); return; }
  const nt = MKT.tabs.length;
  if (hit('KeyE', 'Tab')) { m.tab = (m.tab + 1) % nt; m.cur = 0; m.scroll = 0; }
  else if (hit('KeyQ')) { m.tab = (m.tab + nt - 1) % nt; m.cur = 0; m.scroll = 0; }
  MKT.tabs.forEach((_, i) => { const B = mktTab(i); if (clicked(B.x, B.y, B.w, B.h)) { m.tab = i; m.cur = 0; m.scroll = 0; } });
  { const B = mktSortBtn(); if (hit('KeyF') || clicked(B.x, B.y, B.w, B.h)) { m.sort = ((m.sort || 0) + 1) % MKT.sorts.length; m.cur = 0; m.scroll = 0; } }
  if (hit('KeyR') && !m.loading) mktRefresh(game, m);
  if (n) {
    if (k.u) m.cur = Math.max(0, m.cur - 1); if (k.d) m.cur = Math.min(n - 1, m.cur + 1);
    m.cur = Math.min(m.cur, n - 1);
    if (m.cur < m.scroll) m.scroll = m.cur; if (m.cur >= m.scroll + MKT.rows) m.scroll = m.cur - MKT.rows + 1;
    for (let i = 0; i < MKT.rows; i++) { const B = mktRow(i), idx = m.scroll + i; if (idx < n && clicked(B.x, B.y, B.w, B.h)) { if (m.cur === idx) k.ok = true; m.cur = idx; } }
  }
  const r = rows[m.cur];
  if (mktIsSell(m) && r) {   // the price of the picked item
    const key = r.it.uid; if (m.priceFor !== key) { m.priceFor = key; m.price = mktRound(mktWorth(r.kind, r.it) * 2); }
    const step = mktRound(Math.max(10, m.price * 0.1));
    if (k.l) m.price = Math.max(1, m.price - step); if (k.r) m.price = Math.min(MKT.maxPrice, m.price + step);
    const B0 = mktBtn(0), B1 = mktBtn(1);
    if (clicked(B0.x, B0.y, B0.w, B0.h)) mktQuickSell(game, m, r); else if (clicked(B1.x, B1.y, B1.w, B1.h)) k.ok = true;
    if (hit('KeyS') && !m.busy) mktQuickSell(game, m, r);
  }
  if (k.ok && r && !m.busy) { if (m.tab <= 1) mktBuy(game, m, r); else if (mktIsSell(m)) mktList(game, m, r); else mktCancel(game, m, r); }
}
function mktThumb(kind, it, x, y, now) {
  if (kind === 'card') { try { drawCardFront(it, x + 4, y + 1, 22, 30, now, { small: true }); } catch (e) {} }
  else { ctx.fillStyle = 'rgba(255,255,255,0.06)'; rrect(ctx, x + 2, y + 2, 28, 28, 4); ctx.fill(); iconCentered('items', it.icon, x + 16, y + 16, 24); }
}
function drawMarket(game, m, now) {
  const pr = game.profile, F = MKT.F, rows = mktRows(game, m);
  ctx.fillStyle = 'rgba(8,5,3,0.72)'; ctx.fillRect(0, 0, VW, VH);
  ctx.fillStyle = typeof WIN_FILL !== 'undefined' ? WIN_FILL : '#22160f'; rrect(ctx, F.x, F.y, F.w, F.h, 8); ctx.fill();
  ctx.strokeStyle = '#c9a85a'; ctx.lineWidth = 1.2; rrect(ctx, F.x + 0.5, F.y + 0.5, F.w - 1, F.h - 1, 8); ctx.stroke();
  // (a label too wide for its tab at Large text, or in another language, steps down to fit, never under 7)
  MKT.tabs.forEach((t, i) => { const B = mktTab(i), on = m.tab === i; ctx.fillStyle = on ? '#b8740f' : 'rgba(60,40,24,0.95)'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill(); ctx.strokeStyle = on ? '#ffe08a' : '#7a5a34'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 4); ctx.stroke();
    let sz = 8.5; while (sz > 7 && textW(t, sz) > B.w - 8) sz -= 0.5;
    text(t, B.x + B.w / 2, B.y + B.h / 2 + 0.5, on ? '#ffffff' : '#ffe9a8', sz); });
  // your gold: on the title line, at the frame's top right, on a dark plate
  { const g = fmtG(pr.gold || 0), gw = textW(g, 9) + 12, gx = F.x + F.w - 8 - gw, gy = F.y - 15;
    ctx.fillStyle = 'rgba(20,12,6,0.95)'; rrect(ctx, gx, gy, gw, 14, 4); ctx.fill(); ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 1; rrect(ctx, gx + 0.5, gy + 0.5, gw - 1, 13, 4); ctx.stroke();
    text(g, gx + gw / 2, gy + 7.5, '#ffd23f', 9); }
  { const B = mktSortBtn(), on = !!(m.sort || 0); ctx.fillStyle = on ? 'rgba(184,116,15,0.55)' : 'rgba(60,40,24,0.95)'; rrect(ctx, B.x, B.y, B.w, B.h, 9); ctx.fill(); ctx.strokeStyle = on ? '#ffe08a' : '#7a5a34'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 9); ctx.stroke();
    text(`SORT: ${MKT.sorts[m.sort || 0]}`, B.x + B.w / 2, B.y + B.h / 2 + 0.5, '#ffe9a8', 7); }
  // the list
  if (m.err && !mktIsSell(m)) wrap(m.err, F.w - 80, 8).forEach((l, i) => text(l, F.x + F.w / 2, F.y + 120 + i * 13, '#ff9a8a', 8));
  else if (m.loading && !m.list && !mktIsSell(m)) text('Opening the market…', F.x + F.w / 2, F.y + 130, '#c9b89a', 8);
  else if (!rows.length) text(m.tab <= 1 ? `No ${m.tab === 0 ? 'cards' : 'gear'} for sale yet · list something in SELL ${m.tab === 0 ? 'CARDS' : 'GEAR'}` : m.tab === 2 ? 'No spare cards to sell: cards in your deck, spells and loadouts stay with you' : m.tab === 3 ? 'No spare gear to sell: the gear you wear stays with you' : 'You have nothing listed', F.x + F.w / 2, F.y + 130, '#c9b89a', 8);
  for (let i = 0; i < MKT.rows; i++) {
    const idx = m.scroll + i, r = rows[idx]; if (!r) break;
    const B = mktRow(i), sel = m.cur === idx, it = r.it;
    ctx.fillStyle = sel ? 'rgba(255,216,96,0.14)' : 'rgba(255,255,255,0.05)'; rrect(ctx, B.x, B.y, B.w, B.h, 5); ctx.fill();
    if (sel) { ctx.strokeStyle = '#ffd860'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 5); ctx.stroke(); }
    mktThumb(r.kind, it, B.x, B.y, now);
    text(mktItemName(r.kind, it), B.x + 40, B.y + 11, typeof rankColor === 'function' ? rankColor(it.tier || 0, now) : '#ffffff', 9, 'left');
    text(mktSub(r.kind, it) + (r.L && m.tab <= 1 ? ` · from ${r.L.sname}` : ''), B.x + 40, B.y + 24, '#c9b89a', 7.5, 'left');
    if (m.tab <= 1) text(r.mine ? 'YOURS' : fmtG(r.L.price), B.x + B.w - 10, B.y + B.h / 2 + 0.5, r.mine ? '#8fffd0' : (pr.gold || 0) >= r.L.price ? '#ffd23f' : '#8a6a4a', 9, 'right');
    else if (mktIsSell(m)) text(`worth ${fmtG(mktWorth(r.kind, it))}`, B.x + B.w - 10, B.y + B.h / 2 + 0.5, '#c9b89a', 8, 'right');
    else text(`listed · ${fmtG(r.L.price)}`, B.x + B.w - 10, B.y + B.h / 2 + 0.5, '#ffd23f', 8.5, 'right');
  }
  if (rows.length > MKT.rows) text(`${m.scroll + 1}–${Math.min(rows.length, m.scroll + MKT.rows)} of ${rows.length}`, F.x + 20, F.y + F.h - 22, '#9a917c', 7, 'left');
  // the SELL tabs' price bar and buttons
  const r = rows[m.cur];
  if (mktIsSell(m) && r && m.price != null) {
    text(`Price  < ${fmtG(m.price)} >`, F.x + 130, F.y + F.h - 22, '#ffe9a8', 9, 'left');
    const B0 = mktBtn(0), B1 = mktBtn(1);
    popupButton(Object.assign({}, B0, { label: `QUICK SELL ${fmtG(mktWorth(r.kind, r.it))}` }), now);
    popupButton(Object.assign({}, B1, { label: 'LIST ON MARKET', primary: true }), now);
  }
  const buyHelp = 'Q / E tabs · up / down choose · Enter buy (twice) · F sort · R refresh · Esc leave';   // (words, not arrow glyphs: those draw blank)
  const sellHelp = 'Q / E tabs · up / down choose · left / right price · Enter list (twice) · S quick sell (twice) · F sort · Esc leave';
  const help = [buyHelp, buyHelp, sellHelp, sellHelp, 'Q / E tabs · up / down choose · Enter take back (twice) · F sort · Esc leave'][m.tab];
  text(help, VW / 2, F.y + F.h + 14, '#c9b89a', 7);
  if (typeof goldTitle === 'function') goldTitle('MARKET', F.x + F.w / 2, F.y - 8, 12, now);
}
// the hub tile
{
  const at = HUB_OPTS.findIndex(o => o.id === 'quit');
  HUB_OPTS.splice(at < 0 ? HUB_OPTS.length : at, 0, { id: 'market', title: 'ONLINE MARKET', sub: 'Trade cards and gear with players', icon: '⇋', col: '#ffd27a' });
  const row = HUB_GRID.find(r => r.includes('quit')); if (row && !row.includes('market')) row.splice(row.indexOf('quit'), 0, 'market');
  const hc = hubChoose;
  hubChoose = (game, id) => id === 'market' ? game.openMenu(marketMenu(game)) : hc(game, id);
}

;
// ==== js/marketcheck.js ====
'use strict';
// A SAFER MARKET (2026-11-20; the user said "next": item 4 of "what the game is missing"). The public market board trusted
// whatever item a player's game posted, so an edited game could list impossible gear (stats in the thousands) or a malformed
// item that breaks the buyer's save. The server now refuses anything that is not plainly shaped (tools/serve.py market_item_ok),
// and here each player's own game checks every listing with the game's real rules before showing it: a card must be a real
// species (or a fusion of real cards) at a real rank; gear must be a real slot and rank, with known stats no stronger than
// MKT_CHECK.room times the best the game rolls for that slot and rank (room for quality, forge, honing, legend and unique
// pieces: about 7x at the very most), and real passives and sets. Anything else is simply not listed, so it can't be bought.
const MKT_CHECK = { room: 10, plus: 10, depth: 6, json: 12000 };   // (plus: every boost rounds UP, so a stat of 1 gains about 1 a step: room for ten steps before multiplying)
// the best a fresh piece rolls for a stat at a rank (makeGear in defs.js: the slot's own stats, else the rolled ones), x1.15
function mktStatTop(slot, tier, k) {
  const t = tier, main = { weapon: { atk: 4 + 5 * t }, head: { hp: 8 + 9 * t, def: 1 + 0.72 * t }, body: { hp: 15 + 16 * t, def: 1 + 1.2 * t },
    boots: { def: 1 + 0.5 * t, spd: 2 + 1.2 * t }, accessory: { crit: 2 + 1.6 * t, mp: 5 + 5 * t }, trinket: { atk: 1 + 1.8 * t, mp: 4 + 4 * t } }[slot] || {};
  const roll = (GEAR_ROLLS.pool.find(a => a.k === k) || { v: () => 0 }).v(t);
  return Math.max(main[k] || 0, roll) * 1.15;
}
// plain data only: no functions, no odd keys, finite numbers, short strings, not too deep or too big
function mktPlain(v, d = 0) {
  if (d > MKT_CHECK.depth) return false;
  if (v === null || typeof v === 'boolean') return true;
  if (typeof v === 'number') return Number.isFinite(v);
  if (typeof v === 'string') return v.length <= 80;
  if (Array.isArray(v)) return v.length <= 12 && v.every(x => mktPlain(x, d + 1));
  if (typeof v !== 'object') return false;
  const K = Object.keys(v); if (K.length > 40) return false;
  return K.every(k => k.length <= 40 && k !== '__proto__' && k !== 'constructor' && k !== 'prototype' && mktPlain(v[k], d + 1));
}
const mktRank = t => Number.isInteger(t) && t >= 0 && t < RANKS.length;
function mktCardOk(c, d = 0) {
  if (!c || typeof c !== 'object' || !mktRank(c.tier)) return false;
  if (c.fusion) return d < 3 && Array.isArray(c.fusion) && c.fusion.length >= 2 && c.fusion.length <= 4 && typeof c.name === 'string' && c.fusion.every(x => mktCardOk(x, d + 1));
  return typeof c.sp === 'string' && Object.prototype.hasOwnProperty.call(SPECIES, c.sp);
}
function mktGearOk(g) {
  if (!g || !GEAR_SLOTS.includes(g.slot) || !mktRank(g.tier) || !g.stats || typeof g.stats !== 'object') return false;
  const known = new Set(['atk', 'hp', 'def', 'crit', 'mp', 'spd', ...GEAR_ROLLS.pool.map(a => a.k)]);
  for (const k in g.stats) {
    const v = g.stats[k];
    if (!known.has(k) || typeof v !== 'number' || v < 0 || v > (mktStatTop(g.slot, g.tier, k) + MKT_CHECK.plus) * MKT_CHECK.room) return false;
  }
  if (g.bonus != null && !(Array.isArray(g.bonus) && g.bonus.length <= 4 && g.bonus.every(b => b && PASSIVE_IDS.includes(b.id) && mktRank(b.tier) && typeof b.mul === 'number' && b.mul > 0 && b.mul <= 3))) return false;
  if (g.q != null && !(Number.isInteger(g.q) && g.q >= 0 && g.q < GEAR_QUALITY.length)) return false;
  if (g.set != null && !Object.prototype.hasOwnProperty.call(GEAR_SETS, g.set)) return false;
  if (g.plus != null && !(Number.isInteger(g.plus) && g.plus >= 0 && g.plus <= (typeof FORGE !== 'undefined' ? FORGE.max : 5))) return false;
  if (g.cls != null && !CLASSES[g.cls]) return false;
  return true;
}
function mktItemOk(kind, it) {
  let s; try { s = JSON.stringify(it); } catch (e) { return false; }
  if (!s || s.length > MKT_CHECK.json || !mktPlain(it)) return false;
  return kind === 'card' ? mktCardOk(it) : kind === 'gear' ? mktGearOk(it) : false;
}
// the CARDS and GEAR tabs list only what passes (your own listings always show, so you can take them back)
{ const rows = mktRows; mktRows = (game, m) => rows(game, m).filter(r => !r.L || r.mine || mktItemOk(r.kind, r.it)); }
// and buying checks again, so nothing odd can reach your save
{ const buy = mktBuy; mktBuy = (game, m, r) => { if (!r.mine && !mktItemOk(r.kind, r.it)) { game.toast("That listing can't be bought: it is not a real item", '#ff8a8a'); return; } return buy(game, m, r); }; }

;
// ==== js/cavepath.js ====
'use strict';
// CAVE PATHS (2026-11-19, the user: "cave doesnt seem to work very well"). Zenonia 1's own cave floors (origcaves.js) came with
// their puzzle pieces: stone blocks, rock barriers (bank 19) and old chests standing in narrow halls. The builder checked the way
// through on the tiles only, so on about one floor in four those pieces sealed the stairs or the keeper's chest away from the way
// in (Pebble Den's first floor among them), and monsters were set down in rock or in pockets nobody could reach.
// Now, each time a cave floor (or the Ruins) is entered, the floor is walked from where you stand (8 px steps, the game's own
// w.blocked). For each of the stairs, the chest, the gathering spots and the archway that cannot be reached, the cheapest way to
// it is found (a step through a piece costs CPATH.cost, rock cannot be crossed) and only the pieces on that way are lifted
// (1 to 4 on the 29 floors of 117 that needed it). Then any monster in rock or out of reach is moved to open floor away from
// the way in (the keeper to the nearest open floor). Pieces not in the way, and the cave's own chest, stay as they are.
const CPATH = { step: 8, rounds: 8, near: 14, mobGap: 9 * 16, cost: 40 };   // (cost: a step through a piece, against 1 over open floor)
function cpathWalk(w, sx, sy) {
  const S = CPATH.step, b = w.bounds, seen = new Set(), q = [[Math.round(sx / S), Math.round(sy / S)]];
  seen.add(q[0][0] + ',' + q[0][1]);
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = nx + ',' + ny, px = nx * S, py = ny * S;
      if (seen.has(k) || px < b.x0 + 4 || py < b.y0 + 8 || px > b.x1 - 4 || py > b.y1 - 2 || w.blocked(px, py)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  return seen;
}
// can the hero get within r px of (x, y)?
function cpathCan(seen, x, y, r = CPATH.near) {
  const S = CPATH.step;
  for (let dx = -r; dx <= r; dx += 4) for (let dy = -r; dy <= r; dy += 4) if (seen.has(Math.round((x + dx) / S) + ',' + Math.round((y + dy) / S))) return true;
  return false;
}
function cpathFix(game, w) {
  const M = w.door && MAPS[w.door.key], p = w.player; if (!M || !p) return;
  const W = M.w, S = CPATH.step;
  const goals = [];
  if (M.rcStairs) goals.push(M.rcStairs); if (M.rcChest) goals.push(M.rcChest); if (M.rcArch) goals.push(M.rcArch);
  for (const N of M.rcNodes || []) goals.push({ x: N.x, y: N.y, r: 18 });
  for (const o of w.objects) if (o.rcChest) goals.push({ x: o.x, y: o.bottom + 6, r: 18 });
  // (2026-12-20) the floor's crates and caches (cavetreasure.js) are places to reach too
  for (const o of w.objects) if (o.ctreas) goals.push({ x: o.x, y: o.bottom + 6, r: 18 });
  let seen = cpathWalk(w, p.x, p.y), lifted = 0;
  const keep = o => o.rcChest || (M.rcChest && o.chest && Math.abs(o.x - M.rcChest.x) < 40 && Math.abs(o.bottom - M.rcChest.y) < 40);
  for (let round = 0; round < CPATH.rounds; round++) {
    const miss = goals.filter(g => !cpathCan(seen, g.x, g.y, g.r || CPATH.near)); if (!miss.length) break;
    // the cheapest way to each missing goal, where a step through a piece costs CPATH.cost and rock cannot be crossed;
    // only the pieces on those ways are lifted (so the rest of the floor keeps its look)
    const b = w.bounds, gx0 = Math.ceil((b.x0 + 4) / S), gy0 = Math.ceil((b.y0 + 8) / S), GW = Math.floor((b.x1 - 4) / S) - gx0 + 1, GH = Math.floor((b.y1 - 2) / S) - gy0 + 1;
    const idx = (x, y) => (y - gy0) * GW + (x - gx0), wallAt = (px, py) => mapSolidAt(M, px - 4, py) || mapSolidAt(M, px + 4, py);
    const dist = new Float32Array(GW * GH).fill(1e9), from = new Int32Array(GW * GH).fill(-1);
    const s0 = idx(Math.round(p.x / S), Math.round(p.y / S)); dist[s0] = 0; const heap = [[0, s0]];
    const pushH = e => { heap.push(e); let i = heap.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (heap[j][0] <= heap[i][0]) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } };
    const popH = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } } return top; };
    while (heap.length) {
      const [d, i] = popH(); if (d > dist[i]) continue; const x = i % GW + gx0, y = (i / GW | 0) + gy0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy; if (nx < gx0 || ny < gy0 || nx >= gx0 + GW || ny >= gy0 + GH) continue;
        const px = nx * S, py = ny * S; if (wallAt(px, py)) continue;
        const j = idx(nx, ny), nd = d + (w.blocked(px, py) ? CPATH.cost : 1); if (nd < dist[j]) { dist[j] = nd; from[j] = i; pushH([nd, j]); }
      }
    }
    const lift = new Set();
    for (const g of miss) {
      let bestI = -1, bd = 1e9; const r = g.r || CPATH.near;
      for (let dx = -r; dx <= r; dx += 4) for (let dy = -r; dy <= r; dy += 4) { const cx = Math.round((g.x + dx) / S), cy = Math.round((g.y + dy) / S); if (cx < gx0 || cy < gy0 || cx >= gx0 + GW || cy >= gy0 + GH) continue; const j = idx(cx, cy); if (dist[j] < bd) { bd = dist[j]; bestI = j; } }
      for (let i = bestI; i >= 0 && i !== s0; i = from[i]) {
        const px = (i % GW + gx0) * S, py = ((i / GW | 0) + gy0) * S; if (!w.blocked(px, py)) continue;
        for (const o of w.objects) { const bx = o.box; if (bx && !keep(o) && px > bx.x - 3 && px < bx.x + bx.w + 3 && py > bx.y && py < bx.y + bx.h + 2) lift.add(o); }
      }
    }
    if (!lift.size) break;
    w.objects = w.objects.filter(o => !lift.has(o)); lifted += lift.size;
    seen = cpathWalk(w, p.x, p.y);
  }
  // monsters (and the keeper) in rock or out of reach: onto open floor away from the way in
  const cells = [...seen].map(k => k.split(',').map(n => +n * S)).filter(([x, y]) => Math.hypot(x - p.x, y - p.y) > CPATH.mobGap && !w.blocked(x - 4, y) && !w.blocked(x + 4, y));
  let moved = 0;
  for (const m of w.actors) {
    if (!(m.rcMob || m.rcKeeper)) continue;
    if (!w.blocked(m.x, m.y) && cpathCan(seen, m.x, m.y, 4)) continue;
    let best = null, bd = 1e9;
    if (m.rcKeeper) { for (const c of cells) { const d = Math.hypot(c[0] - m.x, c[1] - m.y); if (d < bd) { bd = d; best = c; } } }
    else if (cells.length) best = cells[Math.floor(Math.random() * cells.length)];
    if (!best) continue;
    m.x = best[0]; m.y = best[1]; m.home = { x: m.x, y: m.y }; moved++;
  }
  w.cpath = { lifted, moved };
}
{
  const eh = enterHouse;
  enterHouse = (game, door) => {
    const r = eh(game, door), w = game.world;
    if (door && (door.role === 'rockcave' || door.role === 'rcruins') && w && w.interior) { try { cpathFix(game, w); } catch (e) { console.warn('cavepath', e); } }
    return r;
  };
}

;
// ==== js/foodcards.js ====
'use strict';
// FOOD CARDS (2026-11-19, the user: "create new cards using food icon that can only be obtained from goddess for 1000 of that
// cards food, example carrot card 1000 they all give a decent buf that range from 5 seconds to 15").
// One card per farm food, drawn with that food's own icon. The goddess sells each on her FOOD CARDS tab for FOODC.price of
// that food from your bag (1000 carrots for the Carrot Card), once per hero (pr.foodCards). Cast like any card from the action
// bar, it gives YOU one short buff (5 to 15 s); a new food buff replaces the one before. A small icon and bar over the hero show
// what is up and how long is left.
// CAMPFIRE CARDS (the same day, the user: "do the same for food that can only be created from cooked fire but it cost 100"): one
// card for every dish cooked at the campfire (home.js CAMPFIRE_RECIPES), FOODC.firePrice of that dish each; their buffs are a
// little stronger, and often two at once, since the dishes take more to make.
// BUTCHER CARDS (the same day, the user: "and same for butchered card" / "cost 1,500 for 1 card, and sort them in there own tabs"):
// one card for each thing the butcher gives (animals.js butcherUse: Raw Meat, and craft.js's Thin Leather and Huge Bone),
// FOODC.butcherPrice of it each. The goddess's FOOD CARDS tab now has its own three tabs: FARM, CAMPFIRE, BUTCHER.
// COMBINED CARDS (2026-12-25, the user: "new cards are added these cards are combined versions of the other cards ... way better because
// they buff player with 2 to 3 different buffs the cost for these cards are 2500 per card"): a crop and a campfire dish in one card, two or
// three buffs at once, each at least as strong as on the cards it is made of. FOODC.comboPrice foods in all: FOODC.comboDish of the dish, the
// rest in the crop (or shared by its two crops). Only Minori, the goddess in the middle of the Dimensional Farm (dimfarm.js), sells them.
const FOODC = { price: 1000, firePrice: 100, butcherPrice: 1500, comboPrice: 2500, comboDish: 100, tier: 6, cd: 24000, mp: 12, rows: 5, rowH: 40 };
// id: [food, name, element, sig, buff label, secs, effect]
//   dmg: hits deal more · guard: blows hurt less · crit: + crit chance · speed: faster · heal: HP a second · mp: MP a second
//   cdr: cooldowns run faster · shield: a shield of max HP · steal: HP back from the damage you deal
const FOOD_CARDS = {
  fc_wheat:     ['wheat',     'Wheat Card',      'earth',     'barrier', 'Golden Grain',  10, { guard: 0.25 }],
  fc_carrot:    ['carrot',    'Carrot Card',     'wind',      'crit',    'Sharp Eyes',    10, { crit: 40 }],
  fc_tomato:    ['tomato',    'Tomato Card',     'fire',      'brutal',  'Ripe Fury',      8, { dmg: 0.35 }],
  fc_pumpkin:   ['pumpkin',   'Pumpkin Card',    'earth',     'barrier', 'Pumpkin Shell', 15, { shield: 0.3 }],
  fc_berry:     ['berry',     'Strawberry Card', 'wind',      'swift',   'Sweet Rush',    12, { speed: 0.35 }],
  fc_lettuce:   ['lettuce',   'Lettuce Card',    'poison',    'regen',   'Fresh Leaf',    15, { heal: 0.03 }],
  fc_nectarine: ['nectarine', 'Nectarine Card',  'lightning', 'mana',    'Sunny Spring',  10, { cdr: 1 }],
  fc_egg:       ['egg',       'Egg Card',        'holy',      'brutal',  'Yolk Burst',     5, { dmg: 0.8 }],
  fc_milk:      ['milk',      'Milk Card',       'holy',      'mana',    'Calcium Guard', 12, { mp: 0.04, guard: 0.15 }],
  fc_fish:      ['fish',      'Fish Card',       'ice',       'vamp',    'Fresh Catch',   10, { steal: 0.15 }],
  // the campfire's dishes
  fc_firecarrot:   ['firecarrot',   'Fire-Roasted Carrot Card', 'fire',      'crit',    'Keen Eye',       10, { crit: 50 }],
  fc_chartomato:   ['chartomato',   'Charred Tomato Card',      'fire',      'brutal',  'Charred Fury',    8, { dmg: 0.45 }],
  fc_toastberry:   ['toastberry',   'Toasted Berry Card',       'wind',      'swift',   'Toasted Rush',   12, { speed: 0.4 }],
  fc_emberpump:    ['emberpump',    'Ember Pumpkin Card',       'fire',      'barrier', 'Ember Shell',    15, { shield: 0.4 }],
  fc_flatbread:    ['flatbread',    'Flatbread Card',           'earth',     'barrier', 'Hearth Bread',   12, { guard: 0.3 }],
  fc_skewer:       ['skewer',       'Meat Skewer Card',         'fire',      'brutal',  'Skewer Strike',   8, { dmg: 0.3, crit: 20 }],
  fc_smokedmeat:   ['smokedmeat',   'Smoked Meat Card',         'dark',      'hide',    'Smoked Hide',    12, { guard: 0.35 }],
  fc_friedegg:     ['friedegg',     'Fried Egg Card',           'fire',      'burst',   'Sizzle',          5, { dmg: 1.0 }],
  fc_eggtoast:     ['eggtoast',     'Egg on Toast Card',        'holy',      'regen',   'Morning Toast',  10, { heal: 0.03, guard: 0.1 }],
  fc_warmmilk:     ['warmmilk',     'Warm Milk Card',           'holy',      'mana',    'Warm Calm',      12, { mp: 0.05 }],
  fc_cheesetoast:  ['cheesetoast',  'Cheese Toast Card',        'earth',     'barrier', 'Gooey Guard',    12, { shield: 0.3, guard: 0.15 }],
  fc_trailstew:    ['trailstew',    'Trail Stew Card',          'earth',     'swift',   'Trail Legs',     15, { speed: 0.3, heal: 0.015 }],
  fc_pumpsoup:     ['pumpsoup',     'Pumpkin Soup Card',        'holy',      'regen',   'Hearty Soup',    15, { heal: 0.04 }],
  fc_compote:      ['compote',      'Berry Compote Card',       'wind',      'mana',    'Sweet Focus',    10, { cdr: 1, mp: 0.03 }],
  fc_grillnect:    ['grillnect',    'Grilled Nectarine Card',   'lightning', 'mana',    'Sun Grill',      10, { cdr: 1.5 }],
  fc_lettucewrap:  ['lettucewrap',  'Lettuce Wrap Card',        'poison',    'regen',   'Green Wrap',     12, { heal: 0.025, speed: 0.2 }],
  fc_truffletoast: ['truffletoast', 'Truffle Toast Card',       'dark',      'vamp',    'Rich Bite',      10, { dmg: 0.4, steal: 0.1 }],
  fc_carrotcake:   ['carrotcake',   'Carrot Cake Card',         'wind',      'crit',    'Sweet Insight',  10, { crit: 30, cdr: 0.5 }],
  fc_moontea:      ['moontea',      'Moonflower Tea Card',      'dark',      'mana',    'Moonlit Mind',   15, { mp: 0.06, cdr: 0.5 }],
  fc_grilledfish:  ['grilledfish',  'Grilled Fish Card',        'ice',       'vamp',    'Crisp Catch',    10, { steal: 0.2 }],
  fc_fishskewer:   ['fishskewer',   'Fish Skewer Card',         'ice',       'brutal',  'Sea Strike',      8, { dmg: 0.35, steal: 0.1 }],
  fc_smokedfish:   ['smokedfish',   'Smoked Fish Card',         'ice',       'hide',    'Brine Hide',     12, { guard: 0.3, heal: 0.02 }],
  fc_fishstew:     ['fishstew',     'Fish Stew Card',           'ice',       'regen',   'Warm Tide',      15, { heal: 0.03, mp: 0.03 }],
  fc_fishpie:      ['fishpie',      'Fish Pie Card',            'earth',     'barrier', 'Proper Crust',   12, { shield: 0.35 }],
  fc_prizefillet:  ['prizefillet',  'Prize Fillet Card',        'ice',       'crit',    'Prize Form',     10, { dmg: 0.5, crit: 30 }],
  fc_seafeast:     ['seafeast',     'Feast of the Deep Card',   'ice',       'unstop',  'Deep Feast',     15, { dmg: 0.3, guard: 0.3, heal: 0.02 }],
  // the butcher's (a material is its number in the goods list, craft.js MAT)
  fc_meat:         ['meat',         'Raw Meat Card',            'fire',      'brutal',  "Butcher's Grit", 10, { dmg: 0.5, speed: 0.15 }],
  fc_leather:      [MAT.thinL,      'Thin Leather Card',        'earth',     'barrier', 'Tanned Hide',    15, { guard: 0.35, shield: 0.2 }],
  fc_bone:         [MAT.bone,       'Huge Bone Card',           'dark',      'brutal',  'Bone Breaker',    8, { dmg: 0.6, crit: 25 }],
};
// id: [crops, dish, name, element, sig, buff label, secs, effect]
for (const [id, [crops, dish, ...R]] of Object.entries({
  fc_lunch:   [['carrot'],             'skewer',       'Hunter Lunch',        'fire',      'crit',    "Hunter's Lunch",  12, { dmg: 0.5, crit: 60, speed: 0.25 }],
  fc_plough:  [['wheat'],              'smokedmeat',   'Farmer Plate',   'earth',     'barrier', "Farmer's Rest", 15, { guard: 0.45, shield: 0.4, heal: 0.02 }],
  fc_skillet: [['tomato'],             'friedegg',     'Sunny Skillet',     'fire',      'burst',   'Sunrise Sizzle',  10, { dmg: 1.1, crit: 40 }],
  fc_supper:  [['pumpkin'],            'cheesetoast',  'Warm Supper',      'earth',     'barrier', 'Harvest Hearth',  15, { shield: 0.6, guard: 0.35, heal: 0.03 }],
  fc_party:   [['berry'],              'carrotcake',   'Garden Party',        'wind',      'swift',   'Garden Party',    15, { speed: 0.5, crit: 50, cdr: 1 }],
  fc_broth:   [['lettuce'],            'fishstew',     'Spring Broth',        'poison',    'regen',   'Spring Warmth',   15, { heal: 0.05, mp: 0.05, guard: 0.25 }],
  fc_orchard: [['nectarine'],          'compote',      'Orchard Bowl',        'lightning', 'mana',    'Orchard Breeze',  15, { cdr: 2, mp: 0.06, speed: 0.3 }],
  fc_brunch:  [['egg'],                'truffletoast', 'Gold Brunch',       'holy',      'vamp',    'Golden Morning',  12, { dmg: 0.9, steal: 0.2 }],
  fc_cream:   [['milk'],               'pumpsoup',     'Creamy Soup',         'holy',      'regen',   'Creamy Comfort',  15, { heal: 0.05, mp: 0.08, guard: 0.3 }],
  fc_banquet: [['fish'],               'fishpie',      'Fish Banquet',    'ice',       'vamp',    'High Tide',       15, { steal: 0.25, shield: 0.5, dmg: 0.4 }],
  fc_pizza:   [['wheat', 'tomato'],    'flatbread',    'Farm Pizza',     'fire',      'unstop',  'Farmhouse Slice', 15, { dmg: 0.6, guard: 0.4, speed: 0.25 }],
  fc_platter: [['berry', 'nectarine'], 'grillnect',    'Sunset Fruit',      'lightning', 'swift',   'Sunset Sweetness', 15, { speed: 0.5, cdr: 1.75, dmg: 0.5 }],
})) if ([...crops, dish].every(f => ITEMS[f])) FOOD_CARDS[id] = [crops[0], ...R, [...crops.map(f => [f, (FOODC.comboPrice - FOODC.comboDish) / crops.length]), [dish, FOODC.comboDish]]];
const FIRE_FOODS = new Set(typeof CAMPFIRE_RECIPES !== 'undefined' ? CAMPFIRE_RECIPES.map(R => R.out) : []);
const BUTCHER_GOODS = new Set(['meat', MAT.thinL, MAT.bone]);
const foodGroup = id => { const f = FOOD_CARDS[id][0]; return FOOD_CARDS[id][7] ? 3 : BUTCHER_GOODS.has(f) ? 2 : FIRE_FOODS.has(f) ? 1 : 0; };   // 0 farm, 1 campfire, 2 butcher, 3 combined
const FOOD_GROUPS = [{ name: 'FARM', price: FOODC.price }, { name: 'CAMPFIRE', price: FOODC.firePrice }, { name: 'BUTCHER', price: FOODC.butcherPrice }, { name: 'COMBINED', price: FOODC.comboPrice }];
const fcGroups = m => m && m.farmGod ? 4 : 3;   // (the combined cards: only at the farm's own goddess)
const foodPrice = id => FOOD_GROUPS[foodGroup(id)].price;
const foodNeeds = id => FOOD_CARDS[id][7] || [[FOOD_CARDS[id][0], foodPrice(id)]];   // [food, how many], one or more
const foodCan = (pr, id) => foodNeeds(id).every(([f, n]) => fcHave(pr, f) >= n);
const fcCost = (id, x = ' × ') => foodNeeds(id).map(([f, n]) => `${n.toLocaleString()}${x}${fcName(f)}`).join(' + ');
// a card's food: its icon, its name, how many you have (a crop or dish in pr.items, or a material in pr.goods)
const fcIcon = f => matIcon(f), fcName = f => matName(f), fcHave = (pr, f) => matHave(pr, f);
const foodBuffText = (E, secs) => [E.dmg && `+${Math.round(E.dmg * 100)}% damage`, E.guard && `-${Math.round(E.guard * 100)}% damage taken`, E.crit && `+${E.crit}% critical`,
  E.speed && `+${Math.round(E.speed * 100)}% speed`, E.heal && `heal ${Math.round(E.heal * 100)}% HP a second`, E.mp && `${Math.round(E.mp * 100)}% MP a second`,
  E.cdr && (E.cdr === 1 ? 'cooldowns run twice as fast' : `cooldowns run ${1 + E.cdr}x as fast`), E.shield && `a ${Math.round(E.shield * 100)}% HP shield`, E.steal && `${Math.round(E.steal * 100)}% of damage dealt back as HP`].filter(Boolean).join(', ') + ` for ${secs}s`;
// (a combined card's row in her shop: short, so two or three buffs fit one line at the large text size too)
const foodBuffShort = (E, secs) => [E.dmg && `+${Math.round(E.dmg * 100)}% damage`, E.guard && `-${Math.round(E.guard * 100)}% damage taken`, E.crit && `+${E.crit}% crit`, E.speed && `+${Math.round(E.speed * 100)}% speed`, E.heal && `${Math.round(E.heal * 100)}% HP/s`,
  E.mp && `${Math.round(E.mp * 100)}% MP/s`, E.cdr && `cooldowns ${1 + E.cdr}x`, E.shield && `${Math.round(E.shield * 100)}% shield`, E.steal && `${Math.round(E.steal * 100)}% life steal`].filter(Boolean).join(' · ') + ` · ${secs}s`;
const FX_OF = { earth: FX.ROCKS, wind: FX.WIND, fire: FX.FLAME, poison: FX.STORM, lightning: FX.LIGHTNING, holy: FX.HOLY, ice: FX.ICE, dark: FX.VORTEX };
for (const [id, [food, name, el, sig, buff, secs, E]] of Object.entries(FOOD_CARDS)) {
  if (typeof food === 'number' ? !(Z2_ITEM[food]) : !ITEMS[food]) continue;
  SPECIES[id] = { name, food, foods: FOOD_CARDS[id][7] && FOOD_CARDS[id][7].map(([f]) => f), sig, trait: buff, spell: { n: buff, a: 'nova', el, fx: FX_OF[el] || FX.HOLY, icon: 31, sx: 'food', cd: FOODC.cd, mp: FOODC.mp, d: cap(foodBuffText(E, secs)) } };
}
const FOOD_CARD_IDS = Object.keys(FOOD_CARDS).filter(id => SPECIES[id]);
const fcList = g => FOOD_CARD_IDS.filter(id => foodGroup(id) === g);
// a card's picture: its food; a combined card's two or three foods side by side, the dish in front
function fcPicture(S, x, y, size) {
  if (!S.foods) { iconCentered('items', fcIcon(S.food), x, y, size); return; }
  const n = S.foods.length, k = n > 2 ? 0.58 : 0.7;
  S.foods.forEach((f, i) => iconCentered('items', fcIcon(f), x + (n > 2 ? [-0.24, 0.24, 0][i] : [-0.2, 0.2][i]) * size, y + (n > 2 ? [-0.18, -0.18, 0.2][i] : [-0.14, 0.14][i]) * size, size * k));
}
// the card's portrait: its food, big
{
  const mp = monsterPreview;
  monsterPreview = (sp, x, y, maxW, maxH, ...rest) => {
    const S = typeof sp === 'string' && SPECIES[sp]; if (!S || !S.food) return mp(sp, x, y, maxW, maxH, ...rest);
    ctx.save(); ctx.imageSmoothingEnabled = false; fcPicture(S, x + maxW / 2, y + maxH / 2, Math.min(maxW, maxH) * 0.78); ctx.restore();
  };
}
// casting: the buff on whoever cast it
{
  const cs = castSpell;
  castSpell = (world, a, sp, link, boost = 1) => {
    if (!sp || sp.sx !== 'food') return cs(world, a, sp, link, boost);
    foodBuffOn(world, a, sp.sp);
  };
}
function foodBuffOn(world, a, id) {
  const R = FOOD_CARDS[id]; if (!R) return; const [food, , el, , buff, secs, E] = R;
  if (a.foodBuff) foodBuffOff(a);
  a.foodBuff = { id, t: secs * 1000, max: secs * 1000, E, shield: 0 };
  if (E.shield) { const s = Math.round((a.maxHp || 100) * E.shield); a.foodBuff.shield = s; a.foodBuff.shield0 = a.shield || 0; a.shield = (a.shield || 0) + s; }
  const col = (ELEMENTS[el] || {}).col || '#ffd27a';
  world.spellName = { str: buff, col, t: 1000, team: a.team };
  world.rings.push({ x: a.x, y: a.y, r: 16, t: 0, col });
  for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2; world.particles.push({ x: a.x + Math.cos(an) * 10, y: a.y + Math.sin(an) * 4, vx: 0, vy: rand(-45, -20), t: 0, life: 500, col: i % 2 ? col : '#fff4d8', size: 2 }); }
  floatText(world, a.x, a.y - 46, `${buff}!`, col, 9);
}
function foodBuffOff(a) {
  const B = a.foodBuff; if (!B) return;
  if (B.shield) a.shield = Math.min(a.shield || 0, B.shield0 || 0);   // (what is left of the shield goes)
  a.foodBuff = null;
}
{
  const ua = updateActor;
  updateActor = (world, a, dt, input) => {
    const r = ua(world, a, dt, input), B = a.foodBuff;
    if (B) {
      const E = B.E, s = dt / 1000;
      if (E.heal && !a.dead) a.hp = Math.min(a.maxHp, a.hp + a.maxHp * E.heal * s);
      if (E.mp && a.maxMp) a.mp = Math.min(a.maxMp, a.mp + a.maxMp * E.mp * s);
      if (E.cdr && a.cds) for (let i = 0; i < a.cds.length; i++) if (a.cds[i] > 0) a.cds[i] = Math.max(0, a.cds[i] - dt * E.cdr);
      B.t -= dt; if (B.t <= 0 || a.dead) foodBuffOff(a);
    }
    return r;
  };
  const so = speedOf;
  speedOf = a => a.foodBuff && a.foodBuff.E.speed ? so(a) * (1 + a.foodBuff.E.speed) : so(a);
  const dd = dealDamage;
  dealDamage = (world, att, def, opts) => {
    let o = opts; const A = att && att.foodBuff && att.foodBuff.E, G = def && def.foodBuff && def.foodBuff.E;
    if (o && o.base && (A && (A.dmg || A.crit) || G && G.guard)) {
      o = Object.assign({}, o);
      if (A && A.dmg) o.base *= 1 + A.dmg;
      if (A && A.crit) o.critBonus = (o.critBonus || 0) + A.crit;
      if (G && G.guard) o.base *= 1 - G.guard;
    }
    const hp0 = def && def.hp, r = dd(world, att, def, o);
    if (A && A.steal && r && def && hp0 > def.hp && !att.dead) att.hp = Math.min(att.maxHp, att.hp + (hp0 - def.hp) * A.steal);
    return r;
  };
  // over the hero: the food's icon and a slim bar of the time left
  const da = drawActor;
  drawActor = (a, now, opts = {}) => {
    const r = da(a, now, opts), B = a.foodBuff; if (!B || a.away || a.dead) return r;
    const S = SPECIES[B.id], top = 50, x = Math.round(a.x), y = Math.round(a.y - top - (a.z || 0)), left = Math.max(0, B.t / B.max), col = (ELEMENTS[S.spell.el] || {}).col || '#ffd27a';
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = B.t < 2000 && Math.floor(now / 200) % 2 ? 0.55 : 1;
    ctx.fillStyle = 'rgba(20,14,18,0.7)'; ctx.beginPath(); ctx.arc(x, y, 6.5, 0, Math.PI * 2); ctx.fill();
    fcPicture(S, x, y, S.foods ? 13 : 11);
    ctx.fillStyle = 'rgba(20,14,18,0.75)'; ctx.fillRect(x - 9, y + 8, 18, 3); ctx.fillStyle = col; ctx.fillRect(x - 8, y + 9, Math.round(16 * left), 1);
    ctx.restore(); return r;
  };
}
// THE GODDESS'S FOOD CARDS TAB (goddess.js calls these): three small tabs of its own (FARM, CAMPFIRE, BUTCHER: 1 / 2 / 3 or a
// click), then that kind's cards in two columns, FOODC.rows rows at a time, each its food, its buff, and how much of the food
// you have of what it costs. Up / down step through them one by one (left / right are her tabs), the wheel scrolls, a click
// picks and a second click buys.
// (the farm goddess has a fourth, COMBINED, whose cards take the whole width: each asks for two or three foods)
const fcSub = (g, n = 3) => { const W = gdW() - 8, w = (W - 4 * (n - 1)) / n; return { x: gdX0() + g * (w + 4), y: GD.y + 44, w, h: 15 }; };
const fcCols = g => g === 3 ? 1 : 2;
const fcRow = (v, c = 2) => { const x0 = gdX0(), W = gdW() - 8, cw = (W - 8 * (c - 1)) / c; return { x: x0 + (v % c) * (cw + 8), y: GD.y + 64 + Math.floor(v / c) * FOODC.rowH, w: cw, h: FOODC.rowH - 3 }; };
const fcRowsMax = (L, c = 2) => Math.max(0, Math.ceil(L.length / c) - FOODC.rows);
function updateFoodCardsTab(game, m, k) {
  m.fg = m.fg || 0;
  const pick = g => { if (g !== m.fg) { m.fg = g; m.fc = 0; m.fcTop = 0; } };
  const N = fcGroups(m), C = fcCols(m.fg);
  ['Digit1', 'Digit2', 'Digit3', 'Digit4'].slice(0, N).forEach((key, g) => { if (hit(key)) pick(g); });
  for (let g = 0; g < N; g++) { const B = fcSub(g, N); if (clicked(B.x, B.y, B.w, B.h)) pick(g); }
  if (C !== fcCols(m.fg)) return;   // (another kind was picked: its cards lie elsewhere)
  const L = fcList(m.fg), n = L.length; if (!n) return; m.fc = Math.min(m.fc || 0, n - 1); m.fcTop = m.fcTop || 0;
  if (k.u) m.fc = (m.fc + n - 1) % n; if (k.d) m.fc = (m.fc + 1) % n;
  if (k.u || k.d) { const row = Math.floor(m.fc / C); if (row < m.fcTop) m.fcTop = row; if (row >= m.fcTop + FOODC.rows) m.fcTop = row - FOODC.rows + 1; }
  if (mouse.wheel) { m.fcTop = clamp(m.fcTop + Math.sign(mouse.wheel), 0, fcRowsMax(L, C)); mouse.wheel = 0; }
  for (let v = 0; v < FOODC.rows * C; v++) { const i = m.fcTop * C + v, B = fcRow(v, C); if (i < n && clicked(B.x, B.y, B.w, B.h)) { if (m.fc === i) k.ok = true; m.fc = i; } }
  if (k.ok) goddessBuyFoodCard(game, L[m.fc]);
}
function goddessBuyFoodCard(game, id) {
  const pr = game.profile, S = SPECIES[id], needs = foodNeeds(id); pr.foodCards = pr.foodCards || {};
  if (pr.foodCards[id]) { game.toast(`The ${S.name}${S.foods ? ' card' : ''} is already yours`, '#c9c1a8'); return; }
  if (!foodCan(pr, id)) { game.toast(`She asks ${fcCost(id)} for it (you have ${needs.map(([f]) => fcHave(pr, f).toLocaleString()).join(' and ')})`, '#ff8a8a'); return; }
  for (const [f, n] of needs) matGive(pr, f, -n); pr.foodCards[id] = 1;
  const c = makeCard(id, FOODC.tier); pr.cards = pr.cards || [];
  if (pr.cards.length < CARD_BAG_MAX) pr.cards.push(c); else { pr.storage = pr.storage || { cards: [], gear: [] }; (pr.storage.cards = pr.storage.cards || []).push(c); }
  game.toast(`The goddess turns ${fcCost(id)} into the ${S.name}${S.foods ? ' card' : ''}. Put it on your action bar`, '#ffc8e8'); game.save();
}
function drawFoodCardsTab(game, m, now) {
  const pr = game.profile, own = pr.foodCards || {}, fg = m.fg || 0, L = fcList(fg), top = m.fcTop || 0, N = fcGroups(m), C = fcCols(fg);
  // its own tabs: the kind, its price, how many of them are yours
  FOOD_GROUPS.slice(0, N).forEach((G, g) => {
    const B = fcSub(g, N), on = g === fg, L2 = fcList(g), got = L2.filter(id => own[id]).length;
    ctx.fillStyle = on ? 'rgba(255,216,96,0.22)' : 'rgba(255,255,255,0.05)'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill();
    ctx.strokeStyle = on ? '#ffd860' : 'rgba(201,168,90,0.4)'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 4); ctx.stroke();
    const s = `${N > 3 ? '' : g + 1 + ' '}${G.name} ${N > 3 ? '' : '· '}${got}/${L2.length}`;
    text(s, B.x + B.w / 2, B.y + B.h / 2 + 0.5, on ? '#ffffff' : '#e6d6b0', clamp(7.5 * (B.w - 6) / Math.max(1, textW(s, 7.5)), 7, 7.5));
  });
  L.slice(top * C, (top + FOODC.rows) * C).forEach((id, v) => {
    const i = top * C + v, B = fcRow(v, C), S = SPECIES[id], R = FOOD_CARDS[id], food = S.food, have = fcHave(pr, food), price = foodPrice(id), got = !!own[id], can = !got && foodCan(pr, id), sel = (m.fc || 0) === i;
    const col = (ELEMENTS[S.spell.el] || {}).col || '#ffd27a', cy = B.y + B.h / 2;
    ctx.fillStyle = sel ? 'rgba(255,216,96,0.14)' : 'rgba(255,255,255,0.06)'; rrect(ctx, B.x, B.y, B.w, B.h, 6); ctx.fill();
    ctx.strokeStyle = sel ? '#ffd860' : 'rgba(201,168,90,0.35)'; ctx.lineWidth = sel ? 1.3 : 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 6); ctx.stroke();
    ctx.fillStyle = 'rgba(20,12,8,0.75)'; ctx.beginPath(); ctx.arc(B.x + 19, cy, 14, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = hexA(col, 0.8); ctx.lineWidth = 1; ctx.stroke();
    ctx.save(); ctx.imageSmoothingEnabled = false; fcPicture(S, B.x + 19, cy, S.foods ? 25 : 20); ctx.restore();
    { const nm = textW(S.name, 8.5) > B.w - 46 ? S.name.replace(/ Card$/, '') : S.name; text(nm, B.x + 38, B.y + 8.5, got ? '#8a7a62' : '#ffffff', 8.5, 'left'); }
    text(S.foods ? foodBuffShort(R[6], R[5]) : `${R[4]} · ${R[5]}s`, B.x + 38, B.y + 19, col, S.foods ? 7 : 7.5, 'left');
    if (got) text('YOURS', B.x + B.w - 8, B.y + 29, '#8fffd0', 7.5, 'right');
    else if (S.foods) { let nx = B.x + 38; for (const [f, n] of R[7]) { const h = fcHave(pr, f), three = R[7].length > 2, s2 = `${Math.min(h, 99999).toLocaleString()} / ${n.toLocaleString()}${three ? '' : ' ' + fcName(f)}`; if (three) { ctx.save(); ctx.imageSmoothingEnabled = false; iconCentered('items', fcIcon(f), nx + 5, B.y + 29, 10); ctx.restore(); nx += 13; } text(s2, nx, B.y + 29.5, h >= n ? '#ffe27a' : '#c9b89a', 7, 'left'); nx += textW(s2, 7) + 12; } }
    else { let s2 = `${Math.min(have, 99999).toLocaleString()} / ${price.toLocaleString()} ${fcName(food)}`; while (textW(s2, 7) > B.w - 44 && s2.length > 8) s2 = s2.slice(0, -2) + '…'; text(s2, B.x + 38, B.y + 29.5, can ? '#ffe27a' : '#c9b89a', 7, 'left'); }
  });
  // the scroll bar (only when this kind has more than fits)
  if (fcRowsMax(L, C)) { const x = gdX0() + gdW() - 4, y = GD.y + 64, h = FOODC.rows * FOODC.rowH - 3, rows = Math.ceil(L.length / C), bh = Math.max(14, h * FOODC.rows / rows), by = y + (h - bh) * (top / fcRowsMax(L, C));
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; rrect(ctx, x, y, 4, h, 2); ctx.fill(); ctx.fillStyle = 'rgba(255,216,96,0.75)'; rrect(ctx, x, by, 4, bh, 2); ctx.fill(); }
  // the picked card's buff in full
  const id = L[Math.min(L.length - 1, m.fc || 0)]; if (!id) return; const R = FOOD_CARDS[id];
  const l = wrap(R[7] ? `Costs ${fcCost(id, ' ')} (${FOODC.comboPrice.toLocaleString()} in all)` : `${fcCost(id, ' ')} · ` + cap(foodBuffText(R[6], R[5])), gdW() - 20, 8);
  l.slice(0, 2).forEach((s2, i) => text(s2, gdX0(), GD.y + GD.h - 34 + i * 11, '#f4ead8', 8, 'left'));
}
// A menu closing rebuilds the hero (main.js refreshPlayer -> keepFightState): a food buff carries over, with the shield it added
// (this lived in mech.js, scrapped 2026-11-20)
{
  const kf = keepFightState;
  keepFightState = (old, fresh) => {
    kf(old, fresh);
    if (old.foodBuff) { fresh.foodBuff = old.foodBuff; if ((old.shield || 0) > (fresh.shield || 0)) fresh.shield = old.shield; }
  };
}
// THE AEGIS IS GONE (2026-11-20, the user: "remove the gundam and card from goddess and game just scrap it"; the code is in
// _scrapped/aegis/). A save that still holds ARK-01 Aegis cards loses them (from the bag, storage, deck, action bar, loadouts and
// fusion), and a hero who bought one from a goddess gets the 1,000,000 Souls back, once.
function aegisScrap(pr, any = false) {
  if (!pr) return pr;
  // (with any: also a card of any kind that no longer exists, so a scrapped card can never stop a save from loading; only once
  // every script has loaded, since later ones still add kinds)
  const gone = new Set(); const drop = L => (L || []).filter(c => { if (c && c.sp && !c.fusion && (c.sp === 'aegis' || (any && !SPECIES[c.sp]))) { gone.add(c.uid); return false; } return true; });
  pr.cards = drop(pr.cards); if (pr.storage) pr.storage.cards = drop(pr.storage.cards);
  if (gone.size) {
    if (pr.deck) pr.deck = pr.deck.filter(u => !gone.has(u));
    if (pr.spells) pr.spells = pr.spells.map(u => gone.has(u) ? null : u);
    if (pr.fusion && gone.has(pr.fusion)) pr.fusion = null;
    for (const L of Object.values(pr.loadouts || {})) if (L && typeof L === 'object') for (const k of Object.keys(L)) { const v = L[k]; if (Array.isArray(v)) L[k] = v.map(u => gone.has(u) ? null : u).filter((u, i, a) => k === 'spells' || u != null); else if (gone.has(v)) L[k] = null; }
  }
  if (pr.aegisBought) { pr.souls = (pr.souls || 0) + 1000000; delete pr.aegisBought; }
  pr.aegisScrapped = 1; return pr;   // (it runs on every load: cheap, and it also catches any other card whose kind was removed)
}
{
  const mp = migrateProfile;
  migrateProfile = (pr, ...rest) => aegisScrap(mp(pr, ...rest) || pr);
}
// main.js reads the save while the scripts are still loading (GAME.saved = safeLoad()), before this file wraps migrateProfile, so
// the save already read is cleaned here too (found 2026-11-20: an Aegis card left in the deck stopped the world from building)
if (window.GAME) { if (GAME.saved) aegisScrap(GAME.saved); if (GAME.profile) aegisScrap(GAME.profile); }
// the first time a save's stats are worked out (every script is loaded by then): any card of a kind that no longer exists goes
{
  const ps = profileStats, checked = new WeakSet();
  profileStats = (pr, ...rest) => { if (pr && !checked.has(pr)) { checked.add(pr); try { aegisScrap(pr, true); } catch (e) { console.warn('card check', e); } } return ps(pr, ...rest); };
}

;
// ==== js/cavetreasure.js ====
'use strict';
// CAVE TREASURE (2026-11-20, the user: "the cave seems to have nothing really in it"; chose: treasure). Each rock-cave floor
// (rockcaves.js rcSpawn; not the Ruins, which have their own two chests) now holds a few wooden CRATES and one or two small
// CACHES (a treasure chest) out in its rooms: open floor with room round it (never in a tunnel, so nothing can block the way),
// away from the way in, the stairs and each other. Their spots come from the cave's seed, so they are the same every visit.
// Each crate and cache is filled once per in-game day (rockcaves.js rcToday / rcMark); one already taken today is not there.
// LOOT comes from the cave's own land: crates drop as the Wilds' crates do (a card, gear, goods or a potion), and a cache holds
// gold, two goods and often a card. (Crates in caves used to roll the loot of the overworld under the same x, which in a
// cave meant the first region, a town: a potion every time. caveDrop fixes that for every crate in a cave.)
const CTREAS = { crates: [3, 5], caches: [1, 2], gap: 4 * 16, entry: 7 * 16, deep: 4 * 16, cacheGold: [140, 110] };
const ctreasCave = w => w && (w.rockCave || w.rcRuins);
const ctreasZone = w => { const C = ctreasCave(w), c = C && (C.cave || C); return c && c.zone != null ? c.zone : 0; };
// a crate or cache's loot, from the cave's land (props.js propDrop, with the cave's zone instead of the region under x)
function caveDrop(world, x, y, rich) {
  const Z = ZONES[ctreasZone(world)], game = window.GAME, mobs = Z.mobs.filter(id => D.monsters[id]);
  const card = () => rwCard(mobs, rareGate(Math.min(9, rollRank(Z) + (rich ? 1 : 0))));
  if (rich) {
    world.drops.push({ kind: 'card', item: card(), x: x - 8, y });
    world.drops.push({ kind: 'goods', item: makeGoods(Math.min(9, Z.ranks[1])), x: x + 8, y });
    return;
  }
  const roll = Math.random();
  if (roll < 0.3) world.drops.push({ kind: 'card', item: card(), x, y });
  else if (roll < 0.5) world.drops.push({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), rareGate(rollRank(Z)), game.profile.cls), x, y });
  else if (roll < 0.8) world.drops.push({ kind: 'goods', item: makeGoods(rollRank(Z)), x, y });
  else world.drops.push({ kind: 'potion', item: { tier: 0 }, x, y });
}
{
  const pd = propDrop;
  propDrop = (world, x, y, rich) => ctreasCave(world) ? caveDrop(world, x, y, rich) : pd(world, x, y, rich);
}
// lay a floor's crates and caches
function ctreasLay(game, w, door) {
  if (door.role === 'rcruins' || !door.rcCave) return;
  const C = door.rcCave, f = door.rcFloor || 0, M = MAPS[door.key], pr = game.profile; if (!M || !M.reach) return;
  const key = `${C.key}_f${f}`, R = seededRng([...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, WORLD_SEED ^ 0xc4e7));
  const open = (tx, ty) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = tx + dx, y = ty + dy; if (x < 0 || y < 0 || x >= M.w || y >= M.h) return false; const i = y * M.w + x; if (M.solid[i] || !M.reach[i]) return false; } return true; };
  const deep = M.deep ? { x: M.deep[0], y: M.deep[1] } : null, taken = w.objects.filter(o => o.chest || o.breakable || o.rcNode || o.node).map(o => ({ x: o.x, y: o.bottom }));
  const cells = [];
  for (let ty = 1; ty < M.h - 1; ty++) for (let tx = 1; tx < M.w - 1; tx++) {
    if (!open(tx, ty)) continue; const x = tx * T + 8, y = ty * T + 12;
    if (Math.hypot(x - M.entry[0], y - M.entry[1]) < CTREAS.entry || (deep && Math.hypot(x - deep.x, y - deep.y) < CTREAS.deep)) continue;
    cells.push({ x, y });
  }
  const placed = [];
  // (2026-12-20, the dungeon cave survey: 4 floors had a crate or cache in a pocket nobody could reach, walled in by the map's own
  // pieces; the spot was checked on the tiles only) the floor is walked from the way in through the objects, push blocks and
  // breakable crates counted as passable (they can be moved), and a spot must be reachable from that walk
  let seen = null;
  if (typeof cpathWalk === 'function') {
    const all = w.objects; w.objects = all.filter(o => !o.push && !o.breakable); w._grid = null;
    try { seen = cpathWalk(w, M.entry[0], M.entry[1] - 2); } finally { w.objects = all; w._grid = null; }
  }
  const put = (bank, k) => {
    for (let tries = 0; tries < 40 && cells.length; tries++) {
      const c = cells[Math.floor(R() * cells.length)];
      if (placed.concat(taken).some(q => Math.hypot(q.x - c.x, q.y - c.y) < CTREAS.gap)) continue;
      if (w.blocked(c.x, c.y)) continue;
      if (seen && !cpathCan(seen, c.x, c.y + 6, 10)) continue;
      placed.push(c); const id = `${key}_${bank === 3 ? 'c' : 'r'}${k}`; if (rcToday(pr, id)) return;   // (the spot stays used, so the others keep theirs)
      const rec = objRec(String(bank).padStart(3, '0'), 0); if (!rec) return;
      const o = makeMapObject([bank, 0, Math.round(c.x - rec[4] - rec[2] / 2), Math.round(c.y + 4 - rec[5] - rec[3]), 1]); if (!o) return;
      o.ctreas = id; if (bank === 3) o.caveCache = true; w.objects.push(o); return;
    }
  };
  const nCr = CTREAS.crates[0] + Math.floor(R() * (CTREAS.crates[1] - CTREAS.crates[0] + 1)), nCa = CTREAS.caches[0] + Math.floor(R() * (CTREAS.caches[1] - CTREAS.caches[0] + 1));
  for (let k = 0; k < nCa; k++) put(3, k);
  for (let k = 0; k < nCr; k++) put(17, k);
  w._grid = null;
}
{
  const rs = rcSpawn;
  rcSpawn = (game, w, door) => { const r = rs(game, w, door); try { ctreasLay(game, w, door); } catch (e) { console.warn('cave treasure', e); } return r; };
  const bc = breakCrate;   // a cave crate, once broken, stays gone until tomorrow
  breakCrate = (world, o) => { if (o.ctreas && window.GAME && GAME.profile) { rcMark(GAME.profile, o.ctreas); GAME.save(); } return bc(world, o); };
  const oc = openChest;   // a cache: gold, two goods and often a card, from the cave's land
  openChest = (world, o) => {
    if (!o.caveCache || o.opened) return oc(world, o);
    const game = window.GAME, pr = game.profile, z = ctreasZone(world), Z = ZONES[z], x = o.x, y = o.bottom + 6;
    o.opened = true; o.openT = 0; world.rings.push({ x, y: o.bottom - 6, r: 18, t: 0, col: '#ffd23f' });
    const g = CTREAS.cacheGold[0] + z * CTREAS.cacheGold[1]; pr.gold = (pr.gold || 0) + g; floatText(world, x, o.bottom - 36, `+${g} G`, '#ffd23f', 10);
    world.drops.push({ kind: 'goods', item: makeGoods(rollRank(Z)), x: x - 10, y }, { kind: 'goods', item: makeGoods(rollRank(Z)), x: x + 10, y });
    if (Math.random() < 0.6) world.drops.push({ kind: 'card', item: rwCard(Z.mobs.filter(id => D.monsters[id]), rareGate(rollRank(Z))), x, y: y + 8 });
    rcMark(pr, o.ctreas); if (typeof questEvent === 'function') questEvent(game, 'chest'); game.save();
    game.toast('A miner\'s cache: gold and a few finds (it fills again tomorrow)', '#ffd27a');
  };
}
// loot in a cave is picked up as in the Wilds (world.js collectDrops: it flies to you and is taken). Inside, nothing collected
// drops at all, so crate, cache and monster loot just floated where it fell (2026-11-20, the user: "items just float in cave").
{
  const ui = updateInterior;
  updateInterior = (game, w, dt, inp) => { if (ctreasCave(w) && w.drops && w.drops.length) collectDrops(game, w, dt); return ui(game, w, dt, inp); };
}

;
// ==== js/dungeoncontents.js ====
'use strict';
// WHAT IS INSIDE A DUNGEON CAVE (2026-12-20, the user: "lets work on what should be inside", then "All of A–F" and the picks:
// the campfire, the thin strip, the vaults but the broken purple one, a dungeon-only material, and vault pieces of it).
// The rare dungeon cave (rockcaves.js, one cave in twenty) now holds:
//   A  POCKET CACHES   every pocket of floor you can only reach by pushing a block gets a miner's cache (cavetreasure.js), with
//                      a card in it for sure
//   B  DEEP RELICS     a material found only in dungeon caves: the keeper's chest gives 2-3, a ruins chest 1; at the Workshop
//                      (Z) two of them and an adamantite make orichalcon, three make a red gem
//   C  A CAMPFIRE      on floor 2, in a quiet corner: Enter rests (HP and MP back, the game saved) and opens the campfire's
//                      cooking (home.js campfireMenu)
//   D  A RARE FIND     the first time you go into a dungeon cave, a thin dark strip with its name and a music-box chime
//   F  A SECRET VAULT  on the last floor, three faint sparkles on one wall: Enter there and you are in a small hidden room (one
//                      of Zenonia's own small maps for that land) with gold piled round a chest of 3-5 Deep Relics, once a day.
//                      The warm, frost and desert lands have one; the plain and twilight caves have no small map yet.
// (E, the lore tablets, waits on the user.)
const DCON = {
  relic: { keeper: [2, 3], ruins: [1, 1], vault: [3, 5] },
  camp: { floor: 1, near: 26, gap: 40 },
  strip: { ms: 3200, fade: 500, y: 62 },
  glint: { near: 22, col: '#d8a8ff' },
  // the vault rooms by land (zone): Zenonia's own small maps, as mocked up and picked (_mockups/dungeon_contents F*)
  vaults: { 0: ['oy124'], 1: ['oy124', 'oy145'], 2: ['oe138'], 3: ['oy124', 'oy145'], 4: ['od048'] },
  // the plain and twilight lands have no small room of their own: they get the frost crystal room recoloured (the user's pick,
  // 2026-12-20, mock-ups V1 and V2): [hue, saturation kept, brightness kept, the tileset id its recoloured tiles go under, the frost
  // whites' saturation, their brightness kept]
  vaultTint: { 0: [0.08, 0.5, 0.55, 2061, 0.3, 0.52], 1: [0.74, 0.42, 1.0, 2062, 0.08, 1.0] },
  // a vault's treasure round its chest: [dx, dy, bank, frame, solid]
  hoard: [[-32, 4, '253', 1, 0], [32, 2, '253', 5, 0], [-4, 18, '253', 4, 0]],
};
const dconRoll = ([a, b]) => a + Math.floor(Math.random() * (b - a + 1));
const dconDungeon = w => !!(w && w.rockCave && w.rockCave.cave && !w.rockCave.cave.garden);

// B: the Deep Relic, and what the Workshop makes of it
ITEMS.deeprelic = { name: 'Deep Relic', icon: 0, icon2: 1062, kind: 'rare', use: 'use it at the Workshop (Z), or sell it', hunger: 0, sell: 400,
  desc: 'An old carved piece found only in dungeon caves. The Workshop makes orichalcon and red gems from it.' };
CRAFT_LIST[0].push({ out: MAT.orhalcon, need: [['deeprelic', 2], [MAT.adaman, 1]] }, { out: MAT.red, need: [['deeprelic', 3]] });
CR_FROM.deeprelic = 'Dungeon caves: the keeper\'s chest, ruins chests, secret vaults';
function dconRelics(world, x, y, n) {
  world.drops.push({ kind: 'item', item: { id: 'deeprelic', tier: 0, icon: itemIcon('deeprelic'), n }, x, y });
}

// A: the pockets behind push blocks. The floor is walked from the way in twice: once as if every block could be pushed away, once
// with the blocks standing. Floor the first walk reaches and the second does not lies behind a block; each such pocket (spots
// within two tiles of each other) gets one cache, on open floor as far from the blocks as the pocket allows.
function dconPockets(game, w, door) {
  const C = door.rcCave, f = door.rcFloor || 0, M = MAPS[door.key], pr = game.profile;
  if (!M || !M.reach || typeof cpathWalk !== 'function' || !w.objects.some(o => o.push)) return;
  const walk = keep => { const all = w.objects; w.objects = all.filter(keep); w._grid = null; try { return cpathWalk(w, M.entry[0], M.entry[1] - 2); } finally { w.objects = all; w._grid = null; } };
  const all = walk(o => !o.push && !o.breakable), stuck = walk(o => !o.breakable);
  // (a pocket is often a narrow nook: the cache needs its own tile, one either side and the one in front, not a whole room)
  const free = (x, y) => x >= 0 && y >= 0 && x < M.w && y < M.h && !M.solid[y * M.w + x] && M.reach[y * M.w + x];
  const open = (tx, ty) => free(tx, ty) && free(tx - 1, ty) && free(tx + 1, ty) && free(tx, ty + 1);
  const pushes = w.objects.filter(o => o.push), taken = w.objects.filter(o => o.chest || o.breakable || o.rcStairs).map(o => ({ x: o.x, y: o.bottom }));
  const cand = [];
  for (let ty = 1; ty < M.h - 1; ty++) for (let tx = 1; tx < M.w - 1; tx++) {
    if (!open(tx, ty)) continue; const x = tx * T + 8, y = ty * T + 12;
    if (!cpathCan(all, x, y + 6, 10) || cpathCan(stuck, x, y + 6, 10) || w.blocked(x, y)) continue;
    if (taken.some(q => Math.hypot(q.x - x, q.y - y) < 40) || (M.rcStairs && Math.hypot(M.rcStairs.x - x, M.rcStairs.y - y) < 40)) continue;
    cand.push({ tx, ty, x, y });
  }
  const left = new Set(cand.map((c, i) => i)), groups = [];
  while (left.size) {
    const first = left.values().next().value, g = [first]; left.delete(first);
    for (let k = 0; k < g.length; k++) for (const j of [...left]) if (Math.abs(cand[j].tx - cand[g[k]].tx) <= 2 && Math.abs(cand[j].ty - cand[g[k]].ty) <= 2) { left.delete(j); g.push(j); }
    groups.push(g.map(i => cand[i]));
  }
  groups.forEach((g, k) => {
    const id = `${C.key}_f${f}_p${k}`; if (rcToday(pr, id)) return;
    const c = g.reduce((b, q) => { const d = Math.min(...pushes.map(o => Math.hypot(o.x - q.x, o.bottom - q.y))); return d > b.d ? { q, d } : b; }, { q: g[0], d: -1 }).q;
    const rec = objRec('003', 0); if (!rec) return;
    const o = makeMapObject([3, 0, Math.round(c.x - rec[4] - rec[2] / 2), Math.round(c.y + 4 - rec[5] - rec[3]), 1]); if (!o) return;
    o.ctreas = id; o.caveCache = true; o.pocket = true; w.objects.push(o);
  });
  w._grid = null;
}

// C: the campfire's spot on floor 2: open floor with room on every side, well away from the way in, the stairs, the map's own
// pieces and the poison and spikes (cavehazards.js), the same spot every visit (the cave's seed)
// the pictures painted into a map itself (objA: pits, rugs, statues, wall art), as boxes in map pixels; a placed piece keeps clear of them
function dconPainted(M) {
  if (M._dconPainted) return M._dconPainted;
  return (M._dconPainted = (M.objA || []).map(([b, fi, x, y]) => { const R = objRec(pad3(b), fi); return R ? [x + R[4], y + R[5], x + R[4] + R[2], y + R[5] + R[3]] : null; }).filter(Boolean));
}
const dconOnPainted = (M, x, y, mx, up, down) => dconPainted(M).some(b => x > b[0] - mx && x < b[2] + mx && y > b[1] - up && y < b[3] + down);
function dconCampSpot(w, C, M) {
  if (M.dconCamp !== undefined) return M.dconCamp;
  const r = seededRng(rcHash(C.key + 'camp')), bad = new Set([...CHAZ.poison.tiles, CHAZ.spike.tile]), cells = [];
  const HOT = typeof CTRAP !== 'undefined' && CTRAP.hotByTs[M.tileset] || null, ICE = typeof CTRAP !== 'undefined' && CTRAP.iceByTs[M.tileset] || null;
  const hazAt = (S, x, y) => S && x >= 0 && y >= 0 && x < M.w && y < M.h && S.has((M.ground[y * M.w + x] & 0xff) - 1);
  const ok = (x, y) => x > 0 && y > 0 && x < M.w - 1 && y < M.h - 1 && M.reach[y * M.w + x] && !M.solid[y * M.w + x];
  // (a 3 by 3 patch of clear floor, DCON.camp.gap from the map's standing pieces, or a little closer on a crowded floor; off the
  // slick ice where the floor allows, an ice cave's floor being mostly ice)
  for (const [gap, noIce] of [[DCON.camp.gap, 1], [28, 1], [28, 0]]) { if (cells.length) break;
  for (let ty = 3; ty < M.h - 3; ty++) for (let tx = 3; tx < M.w - 3; tx++) {
    let fine = true;
    for (let dy = -1; dy <= 1 && fine; dy++) for (let dx = -1; dx <= 1 && fine; dx++) { const x = tx + dx, y = ty + dy, i = y * M.w + x; if (!ok(x, y) || (M.tileset === CHAZ.poison.ts && (bad.has(M.ground[i]) || bad.has(M.overlay[i])))) fine = false; }
    // (2026-12-21: never within two tiles of molten lava, cavetraps.js: a rest by the fire stung the hero from the lava next to it)
    for (let dy = -2; dy <= 2 && fine; dy++) for (let dx = -2; dx <= 2 && fine; dx++) if (hazAt(HOT, tx + dx, ty + dy) || (noIce && Math.abs(dx) < 2 && Math.abs(dy) < 2 && hazAt(ICE, tx + dx, ty + dy))) fine = false;
    if (!fine) continue; const x = tx * T + 8, y = ty * T + 12;
    if (Math.hypot(x - M.entry[0], y - M.entry[1]) < 6 * T || (M.rcStairs && Math.hypot(x - M.rcStairs.x, y - M.rcStairs.y) < 5 * T)) continue;
    // (flat pieces on the floor, a pit or a rug of moss, kept clear too, closer: the fire used to sit on a pit's rim)
    if (w.objects.some(o => Math.hypot(o.x - x, (o.bottom || o.y) - y) < (o.ground ? 30 : gap))) continue;
    // (and the pieces painted into the map itself (objA), a pit or a rug: the fire stays a tile clear of each one's picture)
    if (dconOnPainted(M, x, y, 16, 10, 18)) continue;
    cells.push([x, y]);
  } }
  return (M.dconCamp = cells.length ? cells[Math.floor(r() * cells.length)] : null);
}
function dconDrawCamp(o, now) {
  drawCampfire({ x: o.x, y: o.bottom }, now);
  // fireflies round it (pats.js draws them only at night; under the rock it is always night)
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const s = i * 1.7, fx = o.x + Math.sin(now / (1400 + i * 170) + s) * (16 + i * 4), fy = o.bottom - 16 + Math.cos(now / (1100 + i * 130) + s * 1.3) * (7 + i * 2);
    const a = 0.5 + 0.5 * Math.sin(now / (380 + i * 60) + s * 2), g = ctx.createRadialGradient(fx, fy, 0, fx, fy, 4);
    g.addColorStop(0, `rgba(230,255,150,${0.75 * a})`); g.addColorStop(1, 'rgba(180,255,120,0)'); ctx.fillStyle = g; ctx.fillRect(fx - 4, fy - 4, 8, 8);
  }
  ctx.restore();
}
const dconCampNear = w => { const p = w.player; return p && w.objects.find(o => o.rcCamp && Math.hypot(p.x - o.x, p.y - o.bottom) < DCON.camp.near); };

// F: the wall spot on the last floor: open floor with rock above it and floor to either side, away from the way in, the keeper's
// chest and the map's pieces; the cave's seed picks it
function dconGlintSpot(w, C, M) {
  if (M.dconGlint !== undefined) return M.dconGlint;
  const r = seededRng(rcHash(C.key + 'vault')), cells = [], W = M.w;
  const open = (x, y) => M.reach[y * W + x] && !M.solid[y * W + x], rock = (x, y) => M.solid[y * W + x];
  for (let ty = 3; ty < M.h - 2; ty++) for (let tx = 2; tx < W - 2; tx++) {
    if (!open(tx, ty) || !open(tx - 1, ty) || !open(tx + 1, ty) || !open(tx, ty + 1) || !rock(tx, ty - 1) || !rock(tx - 1, ty - 1) || !rock(tx + 1, ty - 1)) continue;
    const x = tx * T + 8, y = ty * T + 4;
    if (Math.hypot(x - M.entry[0], y - M.entry[1]) < 7 * T || (M.rcChest && Math.hypot(x - M.rcChest.x, y - M.rcChest.y) < 5 * T)) continue;
    if (w.objects.some(o => Math.hypot(o.x - x, (o.bottom || o.y) - y) < 32)) continue;
    // (2026-12-21: and not on a piece painted into the map, a statue or a pit by the wall)
    if (dconOnPainted(M, x, y, 8, 4, 12)) continue;
    cells.push([x, y]);
  }
  return (M.dconGlint = cells.length ? cells[Math.floor(r() * cells.length)] : null);
}
const dconVaultKey = C => C.key + '_vault';
const dconVaultMaps = C => (DCON.vaults[C.zone] || []).filter(k => D.world.maps[k]);
const dconGlintNear = w => { const G = w.dconGlint, p = w.player; return G && p && Math.hypot(p.x - G[0], p.y - G[1]) < DCON.glint.near ? G : null; };
// the vault room: the land's small map, its own chests out, the chest and its gold in the middle (rcPlacer keeps them clear
// of walls and paths)
function dconVaultMap(C) {
  const L = dconVaultMaps(C); if (!L.length) return null;
  const tint = DCON.vaultTint[C.zone], src = L[rcHash(C.key) % L.length], key = 'rcvault_' + src + (tint ? '_' + tint[3] : ''); if (MAPS[key]) return key;
  const M = MAPS[key] = ocaveBuild(src, 'A hidden vault');
  M.objB = (M.objB || []).filter(o => +o[0] !== 3 && +o[0] !== 18);
  // (no shore trim: a vault is a sealed room, and trimmed edge cells showed the open water under the map as bright blue lines)
  M.noTrim = true;
  if (tint) { dconTintTiles(M.tileset, tint); M.tileset = tint[3]; M.dconTint = tint; }
  const W = M.w, open = (x, y) => M.reach[y * W + x] && M.open(x, y), ex = M.entry[0] / T | 0, ey = M.entry[1] / T | 0;
  let sx = 0, sy = 0, n = 0; for (let i = 0; i < W * M.h; i++) if (M.reach[i] && !M.solid[i]) { sx += i % W; sy += (i / W) | 0; n++; }
  const P = rcPlacer(M, open, ex, ey), cx = sx / n, cy = sy / n;
  let best = [cx | 0, cy | 0], bd = 1e9;
  for (let y = 2; y < M.h - 2; y++) for (let x = 3; x < W - 3; x++) {
    if (!open(x, y) || !open(x - 2, y) || !open(x + 2, y) || !open(x, y + 1) || Math.hypot(x - ex, y - ey) < 4) continue;
    const d = Math.hypot(x - cx, y - cy); if (d < bd) { bd = d; best = [x, y]; }
  }
  const [x, y] = P.force('003', 0, best[0] * T + 8, best[1] * T + 14, 1);
  M.dconVault = { x, y };
  for (const [dx, dy, b, fi, sol] of DCON.hoard) P.force(b, fi, x + dx, y + dy, sol);
  return key;
}
function dconEnterVault(game, C) {
  const key = dconVaultMap(C); if (!key) return;
  const w0 = game.world, at = { x: w0.door.x, y: w0.door.y };
  exitHouse(game); enterHouse(game, { key, role: 'rcvault', place: `A hidden vault under ${C.name}`, x: at.x, y: at.y, rcCave: C });
  game.toast('Behind the loose stones, a small room nobody has opened in a long time', '#d8c8ff');
  if (typeof SFX !== 'undefined' && SFX.unlock) SFX.unlock();
}
const dconVaultChestNear = w => { const p = w.player; return p && w.objects.find(o => o.rcVault && !o.opened && Math.hypot(p.x - o.x, p.y - o.bottom) < 26); };

// going in: the floor's extras (after the cave, its traps and paths are set up: this wraps all their enterHouse wrappers)
{
  const eh = enterHouse;
  enterHouse = (game, door) => {
    const r = eh(game, door), w = game.world, pr = game.profile;
    if (!door || !w || !w.interior) return r;
    try {
      if (door.role === 'rcvault' && door.rcCave) {
        const C = door.rcCave, M = MAPS[door.key], V = M.dconVault, k = dconVaultKey(C);
        w.rcVault = { cave: C, key: k };
        for (const o of w.objects) if (o.chest && V && Math.abs(o.x - V.x) < 20 && Math.abs(o.bottom - V.y) < 24) { if (rcToday(pr, k)) o.remove = true; else { o.rcVault = k; o.rcZone = C.zone; } }
        // (a recoloured room: its standing pieces in the room's colour too, the chest and the gold as they are)
        if (M.dconTint) for (const o of w.objects) if (o.bank && !o.chest && pad3(o.bank) !== '253' && !o.draw) { o.dconTint = M.dconTint; o.draw = dconDrawTinted; }
        w.objects = w.objects.filter(o => !o.remove);
        return r;
      }
      if (!dconDungeon(w)) return r;
      const C = w.rockCave.cave, f = w.rockCave.floor || 0, M = MAPS[door.key];
      dconPockets(game, w, door);
      // D: the first time into this dungeon cave
      if (f === 0) { pr.dconSeen = pr.dconSeen || {}; if (!pr.dconSeen[C.key]) { pr.dconSeen[C.key] = 1; w.dconStrip = { t0: performance.now(), name: C.name }; if (typeof SFX !== 'undefined' && SFX.unlock) SFX.unlock(); } }
      // C: the campfire on floor 2, and no trap beside it
      if (f === DCON.camp.floor) {
        const s = dconCampSpot(w, C, M);
        if (s) {
          w.objects.push({ x: s[0], y: s[1], bottom: s[1], sortY: s[1], rcCamp: true, draw: dconDrawCamp, box: { x: s[0] - 7, y: s[1] - 5, w: 14, h: 6 } });
          if (w.rcTraps) w.rcTraps = w.rcTraps.filter(t => Math.hypot(t.x - s[0], t.y - s[1]) > 3 * T);
          w._grid = null;
        }
      }
      // F: the wall spot, unless the vault was opened today or this land has no vault room
      if (f === RC.floors - 1 && dconVaultMaps(C).length && !rcToday(pr, dconVaultKey(C))) w.dconGlint = dconGlintSpot(w, C, M);
    } catch (e) { console.warn('dungeon contents', e); }
    return r;
  };
  // Enter beside the campfire, the wall spot or the vault's chest
  const ti = townInteract;
  townInteract = (game, w) => {
    if (w && dconDungeon(w) && dconCampNear(w)) {
      const p = w.player; heal(w, p, p.maxHp); p.mp = p.maxMp; game.save();
      game.toast('You rest by the fire. HP and MP are back, and the game is saved', '#ffb060');
      game.openMenu(campfireMenu()); return true;
    }
    if (w && dconDungeon(w) && dconGlintNear(w)) { dconEnterVault(game, w.rockCave.cave); return true; }
    if (w && w.rcVault) { const o = dconVaultChestNear(w); if (o) { openChest(w, o); return true; } }
    return ti(game, w);
  };
  // the chests: Deep Relics from the keeper's, the ruins' and the vault's
  const oc = openChest;
  openChest = (world, o) => {
    if (o.rcVault) {
      if (o.opened) return;
      const game = window.GAME, pr = game.profile, n = dconRoll(DCON.relic.vault);
      o.opened = true; o.openT = 0; world.rings.push({ x: o.x, y: o.bottom - 6, r: 22, t: 0, col: '#d8a8ff' });
      dconRelics(world, o.x, o.bottom + 8, n); rcMark(pr, o.rcVault); questEvent(game, 'chest'); game.save();
      game.toast(`The vault's chest: ${n} Deep Relics (it fills again tomorrow)`, '#d8c8ff'); return;
    }
    const was = o.opened, r = oc(world, o);
    if (o.rcChest && !was && o.opened) dconRelics(world, o.x, o.bottom + 14, dconRoll(o.rcRich ? DCON.relic.ruins : DCON.relic.keeper));
    if (o.pocket && !was && o.opened) { const Z = ZONES[o.rcZone != null ? o.rcZone : ctreasZone(world)]; world.drops.push({ kind: 'card', item: rwCard(Z.mobs.filter(id => D.monsters[id]), rareGate(rollRank(Z))), x: o.x, y: o.bottom + 16 }); }
    return r;
  };
  // the vault: its finds fly to you as in the caves
  const ui = updateInterior;
  updateInterior = (game, w, dt, inp) => { if (w.rcVault && w.drops && w.drops.length) collectDrops(game, w, dt); return ui(game, w, dt, inp); };
}
// drawn over the cave: the wall spot's sparkles and the prompts
{
  const dw = drawWorld;
  drawWorld = (world, cam, bg, now) => {
    const r = dw(world, cam, bg, now);
    if (!world || !(dconDungeon(world) || world.rcVault) || !cam || (window.GAME && GAME.menu)) return r;
    const Z = world.zoom || ZOOM, S = (x, y) => [(x - cam.x) * Z, (y - cam.y) * Z], say = (wx, wy, s) => { const [x, y] = S(wx, wy); text(s, x, y, '#ffe9a8', 7); };
    resetView();
    const G = world.dconGlint;
    if (G) {
      for (const [dx, dy, ph] of [[-5, -9, 0], [4, -4, 1.3], [-1, 2, 2.6]]) {
        const a = 0.45 + 0.45 * Math.sin(now / 500 + ph), [x, y] = S(G[0] + dx, G[1] + dy), q = 2.2 * Z;
        ctx.globalAlpha = a; ctx.fillStyle = DCON.glint.col; ctx.fillRect(x - q, y - 0.5 * Z, 2 * q, Z); ctx.fillRect(x - 0.5 * Z, y - q, Z, 2 * q); ctx.globalAlpha = 1;
      }
      if (dconGlintNear(world)) say(G[0], G[1] + 14, 'Enter: a draught from the wall');
    }
    const Cp = dconDungeon(world) && dconCampNear(world); if (Cp) say(Cp.x, Cp.bottom + 12, 'Enter: rest and cook');
    const Vc = world.rcVault && dconVaultChestNear(world); if (Vc) say(Vc.x, Vc.bottom + 12, 'Enter: open the chest');
    return r;
  };
}
// D: the strip, drawn over the HUD with the game's other banners
{
  const dhb = drawHoleBanner;
  drawHoleBanner = (game, now) => {
    dhb(game, now);
    const w = game.world, B = w && w.dconStrip; if (!B || game.menu) return;
    const t = now - B.t0, L = DCON.strip; if (t > L.ms) { w.dconStrip = null; return; }
    const a = Math.min(1, t / L.fade, (L.ms - t) / L.fade), y = L.y, h = 24, x0 = VW * 0.2, x1 = VW * 0.8;
    ctx.save(); ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, 'rgba(10,8,18,0)'); g.addColorStop(0.2, 'rgba(10,8,18,0.82)'); g.addColorStop(0.8, 'rgba(10,8,18,0.82)'); g.addColorStop(1, 'rgba(10,8,18,0)');
    ctx.fillStyle = g; ctx.fillRect(x0, y - h / 2, x1 - x0, h);
    ctx.fillStyle = 'rgba(255,210,122,0.55)'; ctx.fillRect(VW * 0.3, y + h / 2 - 1, VW * 0.4, 1);
    text(`✦ ${B.name.toUpperCase()} ✦`, VW / 2, y - 4, '#ffd27a', 9);
    text('a rare dungeon cave', VW / 2, y + 6, '#e8dcc0', 7);
    ctx.restore();
  };
}
// (cooking at the cave's fire: its sparks rise from that fire, not from the village campfire home.js would use)
{
  const cs = campSparks;
  campSparks = game => {
    const w = game.world, c = w && dconDungeon(w) && w.objects.find(o => o.rcCamp);
    if (!c) return cs(game);
    for (let k = 0; k < 8; k++) w.particles.push({ x: c.x + rand(-4, 4), y: c.bottom - 6, vx: rand(-20, 20), vy: rand(-60, -30), t: 0, life: rand(400, 700), col: k % 2 ? '#ffb060' : '#ffe0a0', size: 2, drag: 0.94 });
  };
}
// E: THE OLD TABLETS (2026-12-20, the user: "You draft, I approve"). Each dungeon cave has one carved tablet against a wall of its
// first floor, in its land's colour (bank 314:1 recoloured, as mocked up in E3). Enter reads it: the land's next tale you have
// not read yet, or once all three are read, one picked by the cave. The Journal's CAVE TALES page keeps the ones you have
// read, land by land, to read again.
// (approved by the user 2026-12-20: "Approve, switch on")
const DCON_TALE_ON = true;
const DCON_TALE = {
  near: 24, bank: '314', fi: 1,
  // per land (zone): the tablet's name and the colour it is tinted (null: as drawn, the frost tablet)
  look: { 0: ['Old tablet', '#d8c8a8'], 1: ['Dusk tablet', '#b898f0'], 2: ['Ember tablet', '#e88a6a'], 3: ['Frozen tablet', null], 4: ['Sun tablet', '#f2d070'] },
};
const DCON_TALES = {
  0: [
    { t: 'The troll', s: 'Children were told a troll lived in this cave, so they would keep out. There was no troll. There was a very old man who liked the quiet and paid the parents to tell the story. Nobody ever found out which parents.' },
    { t: 'The lost sword', s: 'A sword was dropped in the dark here and never found. Its owner searched for nine days. On the tenth he bought a new one, which was better, and he never forgave it for that.' },
    { t: 'The rabbits', s: 'A miner dug this hall looking for silver. He found a rabbit, then a second rabbit, then forty. He gave up on silver and sold rabbits for twenty years, and he told anyone who asked that it was the best bad luck he ever had.' },
  ],
  1: [
    { t: 'The moth on trial', s: 'The owls of the grove held a trial in this cave once. The charge was stealing moonlight. The accused was a moth. It was found guilty, sentenced to the lamp by the door, and has never been happier.' },
    { t: 'The lamplighter', s: 'A lamplighter walked these woods every dusk for sixty years. When he died nobody took the job, and the lamps went out one by one. The fireflies took over his route. They are not as punctual, but they do not need paying.' },
    { t: 'The wrong cave', s: 'Someone carved a name into this stone and then scratched it out so hard the stone cracked. Underneath, in much smaller letters: sorry, wrong cave.' },
  ],
  2: [
    { t: 'The fire that came along', s: 'When the islands rose into the sky, the fire under them came along, because nobody told it to stay behind. It still sulks down here. Do not mention the sea.' },
    { t: 'The smith', s: 'A smith built her forge in this hall to save on coal. It worked for three good years. In the fourth, the floor got ambitious.' },
    { t: 'The stairs', s: 'Ask the cloud folk why they never come down here and they will tell you it is the heat. Then watch them look at the stairs. They have wings. They have never climbed anything in their lives, and they do not plan to start.' },
  ],
  3: [
    { t: 'The ferryman', s: 'The lake froze in one night, they say, with the ferryman still halfway across. Spring came to the whole valley except the lake. He is out there still, waiting. The village slides him soup on Sundays, and he slides the bowls back washed.' },
    { t: 'The snowmen', s: 'Every snowman in the Abyss is built by the same old woman. She has made four thousand. She says she is looking for one face and will know it when she sees it. She has not said whose.' },
    { t: 'The bear', s: 'A bear went to sleep in this cave one autumn and woke in the spring of the year after next. It had slept through a whole summer. It still will not talk about it.' },
  ],
  4: [
    { t: 'The worst stair', s: 'The temple builders hid their best gold under the worst stair, so that thieves would trip on the way out. Nine thieves tripped. One of them was a builder.' },
    { t: 'The camel', s: 'A camel once carried a king\'s letter across this desert for forty days. The king had changed his mind by day two. Nobody told the camel. It delivered the letter anyway and was given a medal, which it ate.' },
    { t: 'The songs', s: 'Sand gets into everything in the Sunscorch: shoes, bread, beds, old songs. The singers stopped fighting it a hundred years ago. Every song in the desert has a verse about sand now, even the wedding ones.' },
  ],
};
// the tablet's picture in its land's colour: the sprite's light and shade kept, its colour swapped (made once per land)
const dconTabletPics = {};
function dconTabletPic(z) {
  if (dconTabletPics[z] !== undefined) return dconTabletPics[z];
  const rec = objRec(DCON_TALE.bank, DCON_TALE.fi), src = img(D.objects.img); if (!rec || !src || !src.complete) return null;
  const c = document.createElement('canvas'); c.width = rec[2]; c.height = rec[3]; const g = c.getContext('2d');
  g.drawImage(src, rec[0], rec[1], rec[2], rec[3], 0, 0, rec[2], rec[3]);
  const col = DCON_TALE.look[z] && DCON_TALE.look[z][1];
  if (col) {
    const d = g.getImageData(0, 0, c.width, c.height), p = d.data, R = parseInt(col.slice(1, 3), 16), G = parseInt(col.slice(3, 5), 16), B = parseInt(col.slice(5, 7), 16);
    for (let i = 0; i < p.length; i += 4) {
      if (!p[i + 3]) continue; const L = (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) / 255, k = Math.min(1.25, L * 1.25);
      p[i] = Math.min(255, R * k); p[i + 1] = Math.min(255, G * k); p[i + 2] = Math.min(255, B * k);
    }
    g.putImageData(d, 0, 0);
  }
  return (dconTabletPics[z] = { c, rec });
}
function dconDrawTablet(o) {
  const P = dconTabletPic(o.zone); if (!P) return;
  ctx.drawImage(P.c, Math.round(o.x + P.rec[4]), Math.round(o.bottom - P.rec[3]));
}
// the tablet's spot: against a wall (rock above, floor on both sides and in front), away from the way in and the stairs
function dconTabletSpot(w, C, M) {
  if (M.dconTablet !== undefined) return M.dconTablet;
  const r = seededRng(rcHash(C.key + 'tablet')), cells = [], W = M.w;
  const open = (x, y) => M.reach[y * W + x] && !M.solid[y * W + x], rock = (x, y) => M.solid[y * W + x];
  // (a crowded floor, the crystals of the frost caves or the temple pieces in the desert, gets a second, closer look)
  for (const gap of [40, 26]) { if (cells.length) break;
  for (let ty = 3; ty < M.h - 3; ty++) for (let tx = 2; tx < W - 2; tx++) {
    if (!open(tx, ty) || !open(tx - 1, ty) || !open(tx + 1, ty) || !open(tx, ty + 1) || !open(tx, ty + 2) || !rock(tx, ty - 1) || !rock(tx - 1, ty - 1) || !rock(tx + 1, ty - 1)) continue;
    const x = tx * T + 8, y = ty * T + 14;
    if (Math.hypot(x - M.entry[0], y - M.entry[1]) < 5 * T || (M.rcStairs && Math.hypot(x - M.rcStairs.x, y - M.rcStairs.y) < 5 * T)) continue;
    if (w.objects.some(o => !o.ground && Math.hypot(o.x - x, (o.bottom || o.y) - y) < gap)) continue;
    // (2026-12-21: and clear of the pieces painted into the map: one stood on a pit in a statue-flanked doorway)
    if (dconOnPainted(M, x, y, 12, 6, 20)) continue;
    cells.push([x, y]);
  } }
  return (M.dconTablet = cells.length ? cells[Math.floor(r() * cells.length)] : null);
}
// which tale this tablet tells: the land's first unread one, or, all read, one the cave picks
function dconTalePick(pr, C) {
  const L = DCON_TALES[C.zone] || DCON_TALES[0], read = (pr.dconTales = pr.dconTales || {});
  const i = L.findIndex((q, k) => !read[C.zone + ':' + k]);
  return i >= 0 ? i : rcHash(C.key + 'tale') % L.length;
}
const dconTabletNear = w => { const p = w.player; return p && w.objects.find(o => o.dconTablet && Math.hypot(p.x - o.x, p.y - o.bottom) < DCON_TALE.near); };
{
  const eh = enterHouse;
  enterHouse = (game, door) => {
    const r = eh(game, door), w = game.world;
    try {
      if (DCON_TALE_ON && w && w.interior && dconDungeon(w) && !(w.rockCave.floor || 0)) {
        const C = w.rockCave.cave, s = dconTabletSpot(w, C, MAPS[door.key]);
        if (s) { w.objects.push({ x: s[0], y: s[1], bottom: s[1], sortY: s[1], zone: C.zone in DCON_TALE.look ? C.zone : 0, dconTablet: true, draw: dconDrawTablet, box: { x: s[0] - 7, y: s[1] - 6, w: 14, h: 6 } }); w._grid = null; }
      }
    } catch (e) { console.warn('cave tablet', e); }
    return r;
  };
  const ti = townInteract;
  townInteract = (game, w) => {
    const o = w && dconDungeon(w) && dconTabletNear(w);
    if (!o) return ti(game, w);
    const C = w.rockCave.cave, z = o.zone, k = dconTalePick(game.profile, C), tale = DCON_TALES[z][k];
    game.profile.dconTales[z + ':' + k] = 1; game.save();
    game.openMenu(dialogMenu(DCON_TALE.look[z][0], tale.s)); return true;
  };
  const dw = drawWorld;
  drawWorld = (world, cam, bg, now) => {
    const r = dw(world, cam, bg, now);
    if (!world || !dconDungeon(world) || !cam || (window.GAME && GAME.menu)) return r;
    const o = dconTabletNear(world); if (!o) return r;
    const Z = world.zoom || ZOOM; resetView(); text('Enter: read the old tablet', (o.x - cam.x) * Z, (o.bottom + 12 - cam.y) * Z, '#ffe9a8', 7);
    return r;
  };
}
// THE CAVE TALES PAGE in the Journal: each land's three tales, the ones you have read by name (Up/Down picks one and shows it
// below), the rest as "an unread tablet"
if (DCON_TALE_ON && typeof JOURNAL !== 'undefined') JOURNAL.splice(3, 0, { id: 'tales', title: 'CAVE TALES', sub: 'The old tablets you have read', col: '#e8c8a0' });
{
  const W = 460, row = 30;
  const list = pr => { const out = []; for (const z of [0, 1, 2, 3, 4]) DCON_TALES[z].forEach((q, k) => { if (pr.dconTales && pr.dconTales[z + ':' + k]) out.push({ z, k, q }); }); return out; };
  const jo = journalOpen;
  journalOpen = (game, m, id) => { if (id !== 'tales') return jo(game, m, id); m.view = 'tales'; m.t = 0; m.tsel = 0; };
  const up = updatePause;
  updatePause = (game, m, dt) => {
    if (m.view !== 'tales') return up(game, m, dt);
    m.t += dt; const k = navInput(), n = list(game.profile || {}).length;
    if (n && k.u) m.tsel = (m.tsel + n - 1) % n;
    if (n && k.d) m.tsel = (m.tsel + 1) % n;
    if ((k.back || mouse.click) && m.t > 150) { m.view = 'journal'; m.t = 0; }
  };
  const dp = drawPause;
  drawPause = (game, m, now) => {
    if (m.view !== 'tales') return dp(game, m, now);
    dp(game, { ...m, view: 'journal' }, now);
    const pr = game.profile || {}, got = list(pr), H = 46 + 5 * row + 80, x = VW / 2 - W / 2, y = Math.max(12, VH / 2 - H / 2);
    ctx.fillStyle = 'rgba(6,4,14,0.6)'; ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = '#100a18'; rrect(ctx, x, y, W, H, 6); ctx.fill();
    ctx.strokeStyle = goldFrameGrad(y, H); ctx.lineWidth = 1.2; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 6); ctx.stroke();
    goldText('CAVE TALES', VW / 2, y + 16, 12, { spacing: 3 });
    text(`${got.length} of 15 read · the old tablets stand in the rare dungeon caves`, VW / 2, y + 32, '#d8d0e8', 7.5);
    const sel = got[Math.min(m.tsel || 0, got.length - 1)];
    let ry = y + 46;
    for (const z of [0, 1, 2, 3, 4]) {
      ctx.fillStyle = 'rgba(40,28,52,0.75)'; rrect(ctx, x + 10, ry, W - 20, row - 4, 4); ctx.fill();
      text(ZONES[z].name, x + 18, ry + 7, '#ffe08a', 7.5, 'left');
      // (the land's three tales side by side under its name)
      DCON_TALES[z].forEach((q, k) => {
        const read = pr.dconTales && pr.dconTales[z + ':' + k], on = sel && sel.z === z && sel.k === k;
        text(read ? `${on ? '▸ ' : ''}${q.t}` : 'an unread tablet', x + 18 + k * (W - 36) / 3, ry + 18, on ? '#ffffff' : read ? '#ffe9a8' : '#8a8298', 7, 'left');
      });
      ry += row;
    }
    ctx.fillStyle = 'rgba(24,16,34,0.9)'; rrect(ctx, x + 10, ry, W - 20, 56, 4); ctx.fill();
    if (sel) wrap(sel.q.s, W - 40, 7).slice(0, 5).forEach((l, i) => text(l, x + 20, ry + 9 + i * 10, '#f0e8d8', 7, 'left'));
    else text('Read a tablet in a dungeon cave and its tale is kept here', VW / 2, ry + 26, '#a8a0b8', 7);
    text('Up / Down: pick a tale · Esc: back', VW / 2, y + H - 9, '#b8ae96', 7);
  };
}

// THE RECOLOURED VAULT ROOMS (2026-12-20): the frost room's ice blues and cyans turned to another colour, light and shade kept;
// the near-white frost and highlights dimmed with it so no snow is left in a brown room. The gold, the chest and the dark edge are
// not blue and stay as drawn. Tiles: a recoloured copy of the tileset under its own id (world.js tilesetImg reads TILESET_FIX);
// pieces painted into the map (objA) and standing ones (objB): each picture recoloured once and kept.
function dconTintPx(d, tint) {
  const [hue, ks, kv, , fs = 0.18 * ks, fv = kv] = tint;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), v = mx, s = mx ? (mx - mn) / mx : 0;
    let h = 0; if (mx !== mn) { const c = mx - mn; h = mx === r ? ((g - b) / c) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4; h /= 6; if (h < 0) h += 1; }
    const blue = h >= 0.45 && h <= 0.7 && s > 0.12, frost = s <= 0.12 && v > 0.7;
    if (!blue && !frost) continue;
    const S = blue ? Math.min(1, s * ks) : fs, V = v * (blue ? kv : fv);
    const k = (n) => { const q = (n + hue * 6) % 6; return V - V * S * Math.max(0, Math.min(q, 4 - q, 1)); };
    d[i] = k(5) * 255; d[i + 1] = k(3) * 255; d[i + 2] = k(1) * 255;
  }
}
function dconTintTiles(ts, tint) {
  const id = tint[3]; if (TILESET_FIX[id]) return;
  const src = tilesetImg(ts); if (!src || !(src.width || src.naturalWidth)) return;
  const c = document.createElement('canvas'); c.width = src.width || src.naturalWidth; c.height = src.height || src.naturalHeight;
  const g = c.getContext('2d'); g.drawImage(src, 0, 0);
  const im = g.getImageData(0, 0, c.width, c.height); dconTintPx(im.data, tint); g.putImageData(im, 0, 0);
  D.world.tilesets[id] = D.world.tilesets[ts]; TILESET_FIX[id] = c; if (typeof SOFT_ART !== 'undefined') SOFT_ART.add(c);
}
const dconTintPics = {};
function dconTintRec(bank, fi, tint) {
  const key = pad3(bank) + ':' + fi + ':' + tint[3]; if (dconTintPics[key] !== undefined) return dconTintPics[key];
  const rec = objRec(pad3(bank), fi), src = img(D.objects.img); if (!rec || !src || !src.complete) return null;
  const c = document.createElement('canvas'); c.width = rec[2]; c.height = rec[3]; const g = c.getContext('2d');
  g.drawImage(src, rec[0], rec[1], rec[2], rec[3], 0, 0, rec[2], rec[3]);
  const im = g.getImageData(0, 0, c.width, c.height); dconTintPx(im.data, tint); g.putImageData(im, 0, 0);
  return (dconTintPics[key] = { c, rec });
}
function dconDrawTinted(o) {
  const P = dconTintRec(o.bank, o.fi, o.dconTint); if (!P) return;
  ctx.drawImage(P.c, Math.round(o.x + P.rec[4]), Math.round(o.y + P.rec[5]));
}
{
  const da = drawObjA;
  drawObjA = (g, map, ox, oy) => {
    if (!map || !map.dconTint) return da(g, map, ox, oy);
    for (const [bank, fi, x, y] of map.objA || []) {
      if (FIRE_BANKS.has(pad3(bank)) || edgeExit(map, bank, fi, x, y)) continue;
      const P = dconTintRec(bank, fi, map.dconTint); if (P) g.drawImage(P.c, ox + x + P.rec[4], oy + y + P.rec[5]);
    }
  };
}

;
// ==== js/rankladder.js ====
'use strict';
// THE RANKED LADDER, HARDER AS YOU CLIMB (2026-11-20, the user: "all npc progressively get stronger/harder/smarter as you rank up;
// last rank gives a card and gear only obtainable when reaching max rank").
//   STRONGER  a rival's level, cards and gear follow your league AND your points inside it (pvp.js makeRival made a Rookie
//             rival a Lv 1 with cards up to two ranks low and no stat points): level 4 + 10 per league (+ up to 9 more as you near
//             the next league), its stat points all spent (shares by class: hitters ATK, casters INT, everyone some VIT), every
//             card at least the league's rank, its three strongest spells on its keys, and from Platinum on its gear a rank up.
//   SMARTER   the arena CPU (world.js cpuInput) reads its league: it thinks faster and hits, guards and dodges more (cpuSkillFor
//             now climbs to 1.6), and three habits come in as you rise: from Iron it circles you instead of walking straight in,
//             from Gold it strikes back the moment its guard takes a blow, from Diamond it sidesteps your spells and dashes
//             through the gap after your swing.
//   LEGEND    the first time you reach the last league (Legend), two things nobody else can have: the LEGEND CARD (your league's
//             top card, SSS+, named "Legend's ..." with a quarter more power) and the LEGEND weapon for your class (SSS+, stats
//             a third higher). Once per save (pvp.legendGift); shown in the match results and in a toast.
const RLAD = { lv0: 4, lvPer: 10, lvIn: 9, gearUp: 5, legendCard: 1.25, legendGear: 1.33 };
{
  const mr = makeRival;
  makeRival = pr => {
    const R = mr(pr), L = R.league, p2 = R.p2, inL = (pvpOf(pr).rp % RP_PER_LEAGUE) / RP_PER_LEAGUE;
    p2.lv = clamp(RLAD.lv0 + L * RLAD.lvPer + Math.round(inL * RLAD.lvIn) + randi(0, 1), 1, MAX_LV);
    // its stat points, all spent, in its class's shares
    const C = CLASSES[p2.cls] || {}, caster = !!C.focus, total = (p2.lv - 1) * POINTS_PER_LV;
    const share = caster ? { int: 0.45, vit: 0.25, dex: 0.15, agi: 0.15 } : { str: 0.45, vit: 0.25, dex: 0.15, agi: 0.15 };
    p2.attr = {}; let left = total; const ids = ATTRS.map(A => A.id);
    for (const id of ids) { const n = Math.floor(total * (share[id] || 0)); p2.attr[id] = n; left -= n; }
    p2.attr[ids.includes('vit') ? 'vit' : ids[0]] += left;
    // every card at least the league's rank; its three strongest on its keys
    for (const c of p2.cards) if (!c.fusion) c.tier = Math.max(c.tier, Math.min(9, L));
    const best = p2.cards.filter(c => !c.fusion).sort((a, b) => cardSpell(b).power - cardSpell(a).power).slice(0, 3);
    p2.spells = best.map(c => c.uid);
    if (L >= RLAD.gearUp) for (const slot of GEAR_SLOTS) { const g = makeGear(slot, Math.min(9, L + 1), p2.cls), i = p2.gear.findIndex(q => q.uid === p2.eq[slot]); if (i >= 0) { g.uid = p2.gear[i].uid; p2.gear[i] = g; } }
    R.power = powerOf(p2);
    return R;
  };
}
{
  const ci = cpuInput;
  cpuInput = (w, me, foe, dt) => {
    const inp = ci(w, me, foe, dt), A = window.GAME && GAME.arena, L = A && A.ranked ? A.ranked.league : -1;
    if (L < 2 || !foe) return inp;
    const ai = me.cpu, dx = foe.x - me.x, dy = foe.y - me.y, d = Math.hypot(dx, dy);
    // Iron+: circle in rather than walk straight at you
    if (!inp.dash && !inp.block && d > 40 && d < 120) { ai.orbit = ai.orbit || (Math.random() < 0.5 ? 1 : -1); if (Math.random() < 0.004) ai.orbit = -ai.orbit;
      const k = Math.min(1, (L - 1) * 0.12); inp.mx = Math.sign(dx + (-dy / (d || 1)) * ai.orbit * 60 * k) || inp.mx; inp.my = Math.sign(dy + (dx / (d || 1)) * ai.orbit * 60 * k) || inp.my; }
    // Gold+: strike back the moment its guard takes a blow
    if (L >= 4 && me.guardHitT != null && performance.now() - me.guardHitT < 250 && d < 40) { inp.block = false; inp.atk = true; }
    // Diamond+: sidestep spells, and dash through the gap after your swing
    if (L >= 6) {
      if (foe.state === 'cast' && d < 160 && Math.random() < 0.08 + (L - 6) * 0.03) { inp.dash = true; inp.mx = Math.abs(dy) > Math.abs(dx) ? (Math.random() < 0.5 ? -1 : 1) : 0; inp.my = inp.mx ? 0 : (Math.random() < 0.5 ? -1 : 1); }
      if (ai.lastFoe === 'attack' && foe.state !== 'attack' && d < 60 && Math.random() < 0.35) { inp.dash = true; inp.mx = Math.sign(dx); inp.my = Math.sign(dy); inp.atk = true; }
    }
    ai.lastFoe = foe.state;
    return inp;
  };
}
// a guard taking a blow (for the counter above): combat.js applies blocked hits through dealDamage
{
  const dd = dealDamage;
  dealDamage = function (world, att, def, opts) { const r = dd(world, att, def, opts); if (def && def.state === 'block' && def.cpu) def.guardHitT = performance.now(); return r; };
}
// THE LEGEND GIFTS
{
  const cn = cardName;
  cardName = c => c && c.legend && c.name ? c.name : cn(c);
  const cs = cardSpell;
  cardSpell = c => { const s = cs(c); return c && c.legend && s ? { ...s, power: Math.round(s.power * RLAD.legendCard) } : s; };
  const fr = finishRanked;
  finishRanked = (game, won) => {
    const pr = game.profile, P = pvpOf(pr), done = game.arena && game.arena.resolved;
    fr(game, won);
    if (done || !won || P.legendGift || leagueOf(P.rp) < LEAGUES.length - 1) return;
    P.legendGift = true;
    const mobs = SPECIES_IDS.filter(id => D.monsters[id] && SPECIES[id]), sp = mobs.sort((a, b) => (SPECIES[b].hp || 0) - (SPECIES[a].hp || 0))[0];
    const c = makeCard(sp, 9); c.legend = true; c.name = `Legend's ${SPECIES[sp].name}`;
    const g = makeGear('weapon', 9, pr.cls); g.legend = true; g.name = `Legend's ${CLASSES[pr.cls].weapon}`;
    for (const k in g.stats) g.stats[k] = Math.round(g.stats[k] * RLAD.legendGear);
    game.pickup({ kind: 'card', item: c, force: true }); game.pickup({ kind: 'gear', item: g, force: true }); game.save();   // (force: a one-of-a-kind reward goes straight in, even into a full collection)
    const m = game.menu; if (m && m.type === 'pvpres') m.rewards.unshift(`👑 LEGEND CARD: ${c.name} (SSS+)`, `👑 LEGEND GEAR: ${g.name} (SSS+)`);
    game.toast('LEGEND! The Legend card and weapon are yours: nobody else can earn them', '#ffd23f');
  };
}

;
// ==== js/housevisitors.js ====
'use strict';
// HOUSE VISITORS (2026-11-20, the user: "some houses in town cant be entered add a random npc that gives random quest or permanent
// stat gold etc in those houses"). A town house whose people are all out today used to be locked ("Nobody home"). Now a visitor
// rests there: a traveller off the road (one of the Wilds' wanderers' faces), a different one each day. Walk in and talk once a
// day per house for one random gift:
//   BLESSING   a permanent stat (ATK, max HP, DEF or crit), as the travellers in the Wilds give, bigger in the later towns   35%
//   GOLD       a purse of gold, bigger in the later towns                                                                      30%
//   GEAR       a piece of gear of the town's zone's top rank                                                                  15%
//   COINS      a few summon coins                                                                                             10%
//   QUEST      a black hole quest (wanderers.js), when you carry fewer than three                                             10%
// Talk again the same day and they only chat. Tomorrow someone new may be staying.
const HV = { bless: 0.35, gold: 0.65, gear: 0.8, coins: 0.9, gold0: 220, goldPer: 180, coins0: 2, sym: '✦',
  lines: {
    hello: ['Oh! The family let me rest here while they are out. Here, take this for your trouble.', 'A hunter! Perfect. I have something for you.',
      'I am only passing through, but I can spare something for a friendly face.', 'Sit, sit. Travellers should help each other. This is for you.'],
    bless: 'Close your eyes a moment… there. A little of my strength, yours for good.',
    gold: 'Take this purse. Gold is heavy on the road, and you will use it better than me.',
    gear: 'I carried this all the way from the Wilds. It suits you more than me.',
    coins: 'A few coins for the summoning altar. Good luck with your draws!',
    quest: 'Will you do something for me? Out there, {q}. I will make it worth your while.',
    done: ['Safe travels, hunter. Come by tomorrow, someone else may be staying.', 'Thank you for the company!', 'I will rest a little longer before the road.'],
  } };
const hvDay = () => (typeof dayNo === 'function' ? dayNo() : Math.floor(Date.now() / 86400000));
const hvHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
// the visitor for a house today: the same face all day, chosen from the travellers' faces
// (never someone the town or the story already has: a visiting "Gate Warden" muddled the chapter's Gate Warden in Hearthvale)
let HV_TAKEN = null;
function hvTaken() {
  if (HV_TAKEN) return HV_TAKEN; HV_TAKEN = new Set(['Traveller']);
  try { for (const n of TOWN_CROWD) if (n.label) HV_TAKEN.add(n.label); } catch (e) {}
  try { for (const L of FOLK.outposts) for (const F of L) if (F[1]) HV_TAKEN.add(F[1]); } catch (e) {}
  try { for (const a of (GAME.world || {}).actors || []) if (a.label && a.kind === 'npc') HV_TAKEN.add(a.label); } catch (e) {}
  return HV_TAKEN;
}
function hvVisitor(x, y) {
  const ids = WANDER_NPCS.filter(i => D.npcs[i] && !hvTaken().has(wanderName(i)) && !/warden|elder/i.test(wanderName(i))); if (!ids.length) return null;
  const id = ids[hvHash(`${hvDay()}|${Math.round(x)}|${Math.round(y)}`) % ids.length];
  return { npc: id, label: wanderName(id) };
}
// houses with nobody home get a visitor instead of a locked door
{ const fd = folkDoors;
  folkDoors = function (people, spots, town) {
    return fd.call(this, people, spots, town).map(d => {
      if (!d.empty) return d;
      const V = hvVisitor(d.x, d.y); if (!V) return d;
      return { x: d.x, y: d.y, key: d.key, role: 'visitor', folkTown: town, npc: V.npc, label: V.label, line: '', visitorKey: `${Math.round(d.x)}|${Math.round(d.y)}`, place: `${V.label} (visiting)`, sym: HV.sym };
    });
  };
}
// in the house: the visitor stands where the owner would, with a gold "!" while today's gift is waiting
{ const eh = enterHouse;
  enterHouse = function (game, door) {
    const r = eh.call(this, game, door);
    if (door && door.role === 'visitor') { const k = game.world.actors.find(a => a.role === 'visitor'); if (k) { k.visitorKey = door.visitorKey; k.zoneT = door.folkTown; if (!hvDone(game.profile, door.visitorKey)) k.marker = '#ffd23f'; } }
    return r;
  };
}
function hvDone(pr, key) { const H = pr.hvDone; return !!(H && H.day === hvDay() && H.keys.includes(key)); }
function hvMark(pr, key) { if (!pr.hvDone || pr.hvDone.day !== hvDay()) pr.hvDone = { day: hvDay(), keys: [] }; pr.hvDone.keys.push(key); }
function visitorTalk(game, w, a) {
  const pr = game.profile, p = w.player, z = Math.max(0, Math.min(ZONES.length - 1, a.zoneT != null ? a.zoneT : 0));
  a.dir = dirTo(p.x - a.x, p.y - a.y);
  if (hvDone(pr, a.visitorKey)) { game.openDialog(a.label, pick(HV.lines.done), null); return true; }
  hvMark(pr, a.visitorKey); a.marker = null;
  pr.holeQuests = pr.holeQuests || [];
  let roll = Math.random(); if (roll >= HV.coins && pr.holeQuests.length >= HOLE_QUEST_MAX) roll = HV.bless + 0.01;   // (quests full: gold instead)
  const hello = pick(HV.lines.hello) + ' ';
  if (roll < HV.bless) {
    const B = pick(BLESSINGS), v = B.amt(z); pr.perm = pr.perm || {}; pr.perm[B.k] = (pr.perm[B.k] || 0) + v; game.refreshPlayer();
    w.rings.push({ x: p.x, y: p.y, r: 30, t: 0, col: '#ffd23f' });
    game.openDialog(a.label, hello + HV.lines.bless, null); game.toast(`Blessing: ${B.fmt(v)} — permanent!`, '#ffd23f');
  } else if (roll < HV.gold) {
    const g = Math.round((HV.gold0 + HV.goldPer * z) * (0.8 + Math.random() * 0.5)); pr.gold = (pr.gold || 0) + g;
    game.openDialog(a.label, hello + HV.lines.gold, null); game.toast(`+${g} G from ${a.label}`, '#ffd27a');
  } else if (roll < HV.gear) {
    const g = makeGear(pick(GEAR_SLOTS), Math.min(9, ZONES[z].ranks[1]), pr.cls); w.drops.push({ kind: 'gear', item: g, x: p.x, y: p.y + 8 });
    game.openDialog(a.label, hello + HV.lines.gear, null); game.toast(`${a.label} gave you ${g.name} [${RANKS[g.tier]}]`, rankColor(g.tier));
  } else if (roll < HV.coins) {
    const c = HV.coins0 + z; pr.coins = (pr.coins || 0) + c;
    game.openDialog(a.label, hello + HV.lines.coins, null); game.toast(`+${c} summon coins from ${a.label}`, '#ffd27a');
  } else {
    const q = makeHoleQuest(z, a.label); pr.holeQuests.push(q);
    game.openDialog(a.label, hello + HV.lines.quest.replace('{q}', q.line.charAt(0).toLowerCase() + q.line.slice(1)), null);
    game.toast(`BLACK HOLE QUEST: ${q.line} · reward ${q.gold} G, ${q.coins} coin${q.coins > 1 ? 's' : ''} and a card`, '#c890ff');
  }
  if (typeof logAdd === 'function') logAdd(game, `${a.label} (visiting) shared a gift`, '#ffd27a');
  game.save(); return true;
}
{ const ti = townInteract;
  townInteract = function (game, w) {
    if (w && w.interior) { const p = w.player; const a = w.actors.find(q => q.role === 'visitor' && dist(q, p) < 30); if (a) return visitorTalk(game, w, a); }
    return ti.apply(this, arguments);
  };
}

;
// ==== js/mail.js ====
'use strict';
// THE MAILBOX (2026-11-26): letters on the Hub, the way mobile games keep one. The card back's ringed Z floats in the Hub's top right
// corner (the same seal the shrines use, safepoints.js) and glows softly while a letter waits, with a small count beside it. Click it,
// tap it or press M: the mail screen lists every letter (title, date, what it carries), the letter's words sit under the list, and
// CLAIM (Enter, or click the chosen letter again) / CLAIM ALL (C) pay out. Claimed letters stay readable, greyed with a tick.
// pr.mail = [{ id, title, text, at, gifts, read, claimed }] (newest first), pr.mailKeys = { key: 1 } for one-off letters.
// gifts = { gold, coins, items: { itemId: n }, cards: [{ sp?, tier } or { hl: 'holy' }], gear: [gearObject] } (a card with no sp is a monster from your story zone,
// made when claimed; hl: a level card, hollowsoul.js, never a second one)
// Any system can send one: sendMail(game, { title, text, gifts, key }) (key: sent only once per save).
// Routed through it: the season's unclaimed rewards when a season ends (season.js seasonTick → seasonMail).
const MAIL = { max: 40, seal: { x: VW - 28, y: 22, r: 12 }, hit: { x: VW - 46, y: 4, w: 42, h: 44 }, textY: PM.y + PM.h - 26 };
MAIL.btns = { claim: { x: PM.x + 18, y: PM.y + PM.h - 54, w: 110, h: 18, label: 'OPEN (Enter)' }, all: { x: PM.x + PM.w - 128, y: PM.y + PM.h - 54, w: 110, h: 18, label: 'CLAIM ALL (C)' } };
const MAIL_WELCOME = { key: 'welcome', from: 'The Guild of Hearthvale', title: 'Welcome, Hunter!', text: 'Welcome to Hearthvale. Here is a little something to start your journey: some gold, summon coins, bread for the road and a card. Rest well, and good hunting.',
  gifts: { gold: 1000, coins: 10, items: { bread: 3 }, cards: [{ tier: 2 }] } };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const mailDate = t => { const d = new Date(t); return `${MON[d.getMonth()]} ${d.getDate()}`; };
const mailHasGifts = M => { const g = M.gifts || {}; return !!(g.gold || g.coins || g.souls || Object.keys(g.items || {}).length || (g.cards || []).length || (g.gear || []).length); };
const mailWaiting = M => !M.read || (mailHasGifts(M) && !M.claimed);
function mailBox(game) {
  const pr = game.profile; if (!pr) return [];
  if (!Array.isArray(pr.mail)) pr.mail = [];
  if (!(pr.mailKeys || {}).welcome) sendMail(game, MAIL_WELCOME, true);
  if (pr.mailDay !== dayNo() && typeof mailCalendar === 'function') mailCalendar(game);
  return pr.mail;
}
const mailCount = game => game.profile ? mailBox(game).filter(mailWaiting).length : 0;
function sendMail(game, spec, quiet) {
  const pr = game.profile; if (!pr) return null;
  pr.mail = Array.isArray(pr.mail) ? pr.mail : []; pr.mailKeys = pr.mailKeys || {};
  if (spec.key) { if (pr.mailKeys[spec.key]) return null; pr.mailKeys[spec.key] = 1; }
  const M = { id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: spec.title || 'A letter', from: spec.from || '', text: spec.text || '', at: Date.now(), gifts: spec.gifts || {}, read: false, claimed: false };
  pr.mail.unshift(M);
  // the oldest finished letter goes first; a letter still holding gifts is never deleted (2026-11-27: a full box used to drop the
  // oldest unclaimed letter, and a keyed one, season rewards or holiday gifts, was then lost for good): the box may grow past MAIL.max
  while (pr.mail.length > MAIL.max) { const i = pr.mail.map(mailWaiting).lastIndexOf(false); if (i < 0) break; pr.mail.splice(i, 1); }
  if (!quiet) game.toast(`New mail: ${M.title}`, '#ffe9a8');
  game.save(); return M;
}
function mailGiftLine(M) {
  const g = M.gifts || {}, out = [];
  if (g.gold) out.push(`${g.gold} G`); if (g.coins) out.push(`${g.coins} coins`); if (g.souls) out.push(`${g.souls} Souls`);
  for (const [id, n] of Object.entries(g.items || {})) if (ITEMS[id]) out.push(`${n} ${ITEMS[id].name}`);
  for (const c of g.cards || []) out.push(c.hl ? (typeof HS_NAMES === 'object' && HS_NAMES[c.hl] ? HS_NAMES[c.hl] : 'a level card') : `${RANKS[c.tier] || ''} card`);
  for (const G of g.gear || []) out.push(G.name || 'gear');
  return out.join(' · ');
}
function mailClaim(game, M, quiet) {
  if (!M || M.claimed || !mailHasGifts(M)) return false;
  const pr = game.profile, g = M.gifts;
  if (g.gold) pr.gold = (pr.gold || 0) + g.gold;
  if (g.coins) pr.coins = (pr.coins || 0) + g.coins;
  if (g.souls) pr.souls = (pr.souls || 0) + g.souls;
  for (const [id, n] of Object.entries(g.items || {})) if (ITEMS[id]) addItem(pr, id, n);
  for (const c of g.cards || []) {
    if (c.hl) { if (typeof makeHollowCard === 'function' && !hsOwned(pr, c.hl)) game.pickup({ kind: 'card', item: makeHollowCard(c.hl), force: true }); continue; }   // (a level card, hollowsoul.js: one per player)
    game.pickup({ kind: 'card', item: c.sp ? makeCard(c.sp, c.tier || 0) : rwCard(ZONES[storyZone(pr)].mobs.filter(id => D.monsters[id]), c.tier || 0) });
  }
  for (const G of g.gear || []) game.pickup({ kind: 'gear', item: G });
  M.claimed = M.read = true;
  if (!quiet) game.toast(`Claimed: ${mailGiftLine(M)}`, '#ffd27a');
  if (typeof SFX !== 'undefined' && SFX.pickup) SFX.pickup();
  game.save(); return true;
}
// the card back's ringed Z, cut out round (as the shrines do it: safepoints.js SHRINE_SEAL); lit glows softly in gold
function mailSeal(x, y, r, lit, now) {
  const im = img(CARD_BACK); if (!im || !im.complete || !im.naturalWidth) return;
  const W0 = im.naturalWidth, H0 = im.naturalHeight, sr = W0 * SHRINE_SEAL.k, sx = W0 * 0.5 - sr, sy = H0 * SHRINE_SEAL.cy - sr;
  ctx.save(); ctx.imageSmoothingEnabled = true;
  if (lit) { ctx.shadowColor = 'rgba(255,214,120,0.85)'; ctx.shadowBlur = (4 + 1.5 * Math.sin(now / 600)) * RES; ctx.fillStyle = 'rgba(255,214,120,0.35)'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0; }
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  if (!lit) ctx.filter = 'grayscale(0.6) brightness(0.75)';
  ctx.drawImage(im, sx, sy, sr * 2, sr * 2, x - r, y - r, r * 2, r * 2); ctx.restore();
  ctx.strokeStyle = lit ? 'rgba(255,236,190,0.9)' : 'rgba(170,160,140,0.8)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(x, y, r - 0.4, 0, Math.PI * 2); ctx.stroke();
}
// ---- on the Hub: the floating seal, its count, and M / a click or tap to open
function drawHubMail(game, now) {
  const S = MAIL.seal, n = mailCount(game), bob = Math.sin(now / 700) * 1.5, y = S.y + bob;
  const hov = mouse.x >= MAIL.hit.x && mouse.x < MAIL.hit.x + MAIL.hit.w && mouse.y >= MAIL.hit.y && mouse.y < MAIL.hit.y + MAIL.hit.h;
  mailSeal(S.x, y, S.r + (hov ? 1 : 0), n > 0, now);
  if (n > 0) {   // the count: a small gold-ringed pill at the seal's top right
    const s = String(Math.min(99, n)), w = Math.max(11, textW(s, 7) + 6), bx = S.x + S.r - 4, by = y - S.r - 1;
    ctx.fillStyle = '#b8323a'; rrect(ctx, bx, by, w, 11, 5.5); ctx.fill();
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 0.8; rrect(ctx, bx + 0.4, by + 0.4, w - 0.8, 10.2, 5); ctx.stroke();
    text(s, bx + w / 2, by + 5.8, '#ffffff', 7);
  }
  { const lw = textW('MAIL (M)', 7) + 8; ctx.fillStyle = 'rgba(8,6,16,0.7)'; rrect(ctx, S.x - lw / 2, S.y + S.r + 3, lw, 10, 4); ctx.fill(); }
  text('MAIL (M)', S.x, S.y + S.r + 8.3, n > 0 ? '#ffe9a8' : '#c9c1a8', 7);
}
{
  const dh = drawHub;
  drawHub = (game, m, now) => { dh(game, m, now); if (game.profile) drawHubMail(game, now); };
  const uh = updateHub;
  updateHub = (game, m, dt) => {
    if (game.profile && (hit('KeyM') || clicked(MAIL.hit.x, MAIL.hit.y, MAIL.hit.w, MAIL.hit.h))) { game.openMenu(mailMenu()); return; }
    uh(game, m, dt);
  };
}
// ---- the mail screen (the shared panel look: home.js panelMenu)
function mailMenu() { return { type: 'mail', cur: 0, scroll: 0 }; }
function mailRows(game) {
  return mailBox(game).map(M => { const gifts = mailHasGifts(M), done = gifts ? M.claimed : M.read, gl = mailGiftLine(M);
    return { M, draw: (x, y) => mailSeal(x, y, 8, !done, performance.now()), name: M.title, sub: mailWrap(`${mailDate(M.at)}${gl ? ` · ${gl}` : ''}`, 6, PM.w - 130, 1)[0],
      right: gifts ? (M.claimed ? '✔ CLAIMED' : 'CLAIM') : M.read ? '✔ READ' : 'NEW', rightCol: done ? '#9a917c' : '#ffd23f', col: done ? '#bcae94' : '#f4ecd8', dim: done }; });
}
function updateMail(game, m) {
  if (m.open) { updateLetter(game, m); return; }
  const rows = mailRows(game), nav = panelNav(m, rows.length, 0), r = rows[m.cur];
  if (nav.back) { game.closeMenu(); return; }
  if (r && !r.M.read) { r.M.read = true; game.save(); }   // looking at a letter reads it
  if (hit('KeyC') || btnHit(MAIL.btns.all)) {
    const got = mailBox(game).filter(M => mailHasGifts(M) && !M.claimed);
    if (!got.length) { game.toast('Nothing left to claim', '#c9c1a8'); return; }
    m.open = letterOpen(game, got, true); return;
  }
  if ((nav.ok || btnHit(MAIL.btns.claim)) && r) m.open = letterOpen(game, [r.M]);
}
// the chosen letter's words, wrapped to two lines under the list
function mailWrap(str, size, maxW, rows) {
  const out = [''];
  for (const wd of String(str).split(' ')) { const t = out[out.length - 1] ? out[out.length - 1] + ' ' + wd : wd; if (textW(t, size) <= maxW) out[out.length - 1] = t; else out.push(wd); }
  if (out.length > rows) { out.length = rows; out[rows - 1] = out[rows - 1].replace(/\s*\S*$/, '') + '…'; }
  return out;
}
function drawMail(game, m, now) {
  const rows = mailRows(game), r = rows[m.cur], left = mailBox(game).filter(M => mailHasGifts(M) && !M.claimed).length;
  const B = MAIL.btns, canClaim = r && mailHasGifts(r.M) && !r.M.claimed;
  panelMenu(m, { title: 'MAILBOX', rows, gold: game.profile.gold || 0, empty: 'No letters yet.',
    buttons: [{ ...B.claim, col: r ? '#ffe9a8' : '#8a8270' }, { ...B.all, col: left ? '#ffe9a8' : '#8a8270' }],
    keys: '↑↓ choose · Enter open the letter · C claim all · Esc close' }, now);
  // (a long list shows a page count at the bottom right, so the words then keep clear of it in three narrower lines)
  const paged = rows.length > PM.rows, wrapW = paged ? PM.w - 130 : PM.w - 44, gap = paged ? 8.5 : 10;
  if (r) mailWrap(r.M.text || '', 7, wrapW, paged ? 3 : 2).forEach((ln, i) => text(ln, VW / 2, MAIL.textY - (paged ? 1 : 0) + i * gap, '#e8e2cf', 7));
  text(left ? `${left} to claim` : 'All claimed', VW / 2, B.claim.y + B.claim.h / 2 + 0.4, left ? '#ffd23f' : '#9a917c', 7);
  if (m.open) drawLetter(game, m, now);
}
// ---- the season's leftovers (season.js seasonTick): every tier reached but not claimed, in one letter
function seasonMail(game) {
  const pr = game.profile, S = seasonState(pr), top = seasonTier(S), from = S.got; if (top <= from) return 0;
  const g = { gold: 0, coins: 0, items: {}, cards: [] };
  for (let t = from + 1; t <= top; t++) {
    const R = seasonReward(pr, t);
    if (R.coins) g.coins += R.coins; if (R.gold) g.gold += R.gold;
    if (R.item) g.items[R.item] = (g.items[R.item] || 0) + 1;
    if (R.egg) giveDrakeEgg(game);   // (the drake egg hatches a pet: it comes straight away, as before)
    if (R.card != null) g.cards.push({ tier: R.card });
  }
  S.got = top;
  sendMail(game, { from: 'The Hunters\' Guild', title: `Season ${S.no} rewards`, text: `Season ${S.no} has ended. These are the season rewards you reached but had not claimed yet. Well done, hunter.`, gifts: g });
  return top - from;
}
// ---- letters that come on their own (2026-11-26): one a day from someone in town, a welcome-back letter after days away,
// and holiday letters. pr.mailDay = the last real day (daily.js dayNo) the calendar was checked; holiday keys are hol-<id>-<year>.
// The daily letter is small on purpose (the attendance board, daily.js, is the real daily gift); Sunday's carries 5 summon coins.
const MAIL_FOLK = [
  { from: 'Farmer Tilda', text: 'The wheat came in early this year. I baked too much, so here is a loaf for you. Eat it warm.', item: 'bread', n: 2 },
  { from: 'Little Pip', text: 'I found this by the windmill and I think it is yours. If it is not yours, it is yours now!', item: 'berry', n: 4 },
  { from: 'Washer Bree', text: 'Your cloak came back from the Fields smelling of moss again. I washed it. You owe me nothing, but take these eggs.', item: 'egg', n: 3 },
  { from: 'Old Corvin', text: 'Caught one too many today. A hunter should eat well. Grill it slow, with a little salt.', item: 'fish', n: 2 },
  { from: 'Lamplighter Ves', text: 'Every lamp on your road was lit tonight. Walk safe. Here is something warm for the cold part of the night.', item: 'warmmilk', n: 1 },
  { from: 'Sable the Bard', text: 'I wrote a verse about you. It is not finished, because you are not finished. Here is a tart for the road.', item: 'tart', n: 1 },
  { from: 'Herbalist Oona', text: 'The spirit trees were humming your name this morning. I took it as a sign to send you supper.', item: 'stew', n: 1 },
  { from: 'Grandfather Rook', text: 'A good card player never plays hungry. Sit down at the Lantern Table some evening, and bring this.', item: 'cheesetoast', n: 1 },
  { from: 'Foundrywoman Hale', text: 'The engines are humming nicely tonight. I had a little extra coin from the week, so it is yours.', gold: 300 },
  { from: 'Auntie Ragna', text: 'Eat. You look like the wind has had you for a week. There is more where this came from.', item: 'pumpsoup', n: 1 },
  { from: 'Tam Two-Mittens', text: 'I still have not found my mitten. I did find these seeds. Plant them somewhere nice.', item: 'seed_pumpkin', n: 3 },
  { from: 'Young Bram', text: 'I held the hammer today and did not flinch once! I made you a skewer to celebrate. Well, the Master made it.', item: 'skewer', n: 2 },
];
const MAIL_AWAY = { days: 3, coinsPerDay: 3, coinsMax: 15, goldPerDay: 300, goldMax: 2000 };
// holidays: a window of days around each, so a player who misses the day itself still gets the letter (m: month 1-12)
const MAIL_HOLIDAYS = [
  { id: 'halloween', from: [10, 25], to: [11, 1], title: 'A Hollow-Night letter', text: 'The lanterns are carved and the Unseen keep their distance tonight. The town left you pumpkin treats and a little luck for the dark.',
    gifts: { coins: 10, items: { pie: 2, pumpsoup: 2, seed_pumpkin: 5 }, cards: [{ tier: 3 }] } },
  { id: 'christmas', from: [12, 18], to: [12, 31], title: 'A Winter Hearth letter', text: 'Snow on the roofs and every hearth lit. The whole town wishes you a warm winter. Come home and rest a while, hunter.',
    gifts: { gold: 3000, coins: 20, items: { warmmilk: 3, cheesetoast: 2, carrotcake: 2 }, cards: [{ tier: 4 }] } },
  { id: 'newyear', from: [1, 1], to: [1, 7], title: 'A New Year letter', text: 'A new year, and a new road. May it be kind to you. Here is a little something to begin it with.',
    gifts: { gold: 2000, coins: 15, items: { seed_moonflower: 1 } } },
];
function mailHoliday(t) {
  const d = new Date(t), md = (d.getMonth() + 1) * 100 + d.getDate();
  return MAIL_HOLIDAYS.find(H => md >= H.from[0] * 100 + H.from[1] && md <= H.to[0] * 100 + H.to[1]);
}
function mailCalendar(game, t = Date.now()) {
  const pr = game.profile, day = dayNo(t); if (!pr || pr.mailDay === day) return;
  pr.mailDay = day;
  const H = mailHoliday(t);
  if (H) sendMail(game, { key: `hol-${H.id}-${new Date(t).getFullYear()}`, from: 'Everyone in Hearthvale', title: H.title, text: H.text, gifts: H.gifts });
  const F = MAIL_FOLK[((day % MAIL_FOLK.length) + MAIL_FOLK.length) % MAIL_FOLK.length], sunday = new Date(t).getDay() === 0;
  const g = { gold: F.gold || 0, items: F.item ? { [F.item]: F.n || 1 } : {} }; if (sunday) g.coins = 5;
  sendMail(game, { from: F.from, title: `${sunday ? 'Sunday letter' : 'A letter'} from ${F.from}`, text: F.text + (sunday ? ' (It is Sunday, so the town put in a few summon coins too.)' : ''), gifts: g });
}
// after days away (sessionrecap.js welcomeTick marks the return): a letter with gifts that grow with the days, up to a cap
// I9 (2026-11-27): the WELCOME BACK card already greets you (it alone says your next goal and rested EXP), so this letter is
// the town's parcel: no second "Welcome back!" and no "New mail" toast; the card gets one line pointing to the mail instead.
function mailWelcomeBack(game, away) {
  const days = Math.floor(away / 864e5); if (days < MAIL_AWAY.days) return null;
  return sendMail(game, { from: 'Everyone in Hearthvale', title: 'A few things saved for you', text: `${days} days is a long while. The town kept a few things aside for you while you were gone. Take your time getting back into it.`,
    gifts: { coins: Math.min(MAIL_AWAY.coinsMax, days * MAIL_AWAY.coinsPerDay), gold: Math.min(MAIL_AWAY.goldMax, days * MAIL_AWAY.goldPerDay), items: { bread: 2 } } }, true);
}
{
  const wt = welcomeTick;
  welcomeTick = game => {
    const pr = game.profile, fresh = pr && game.welcomeRead !== pr, last = pr && pr.lastPlayed;
    wt(game);
    if (fresh && game.welcomeRead === pr && last && (pr.lv || 1) >= 2) {
      const M = mailWelcomeBack(game, Date.now() - last), C = game.goalCard;
      // I9: the one welcome (the card) points to the parcel; if the card is not up, a quiet toast says it instead
      const line = 'Gifts from the town wait in your mailbox at home';
      if (M && C && C.welcome && Array.isArray(C.lines)) C.lines.push(line);
      else if (M) game.toast(line, '#ffe9a8');
    }
  };
}
// ---- opening a letter (2026-11-26): so a gift feels like a gift. The letter opens on its own card, "Dear <your name>," and
// signed by who sent it; the gifts come out one by one, each with a soft music-box note (cues.js cueNote, CHIMES setting);
// THANK YOU takes them, a few gold motes drift up and the sender answers in a line. CLAIM ALL opens one card for every
// waiting letter, signed by all of them, with THANK EVERYONE. Esc puts the letter back without taking anything.
const LETTER = { x: VW / 2 - 155, y: 46, w: 310, h: 268, step: 300, notes: [523, 587, 659, 784, 880] };
LETTER.btn = { x: VW / 2 - 78, y: LETTER.y + LETTER.h - 34, w: 156, h: 20 };
const LETTER_REPLIES = ['Oh, you are welcome, dear. Come by some time.', 'It was nothing! Eat well, hunter.', 'That is what neighbours are for.',
  'Glad it found you. Stay safe out there.', 'Your thanks made my whole day.', 'Bah, no need. ...But I am glad you liked it.'];
const mailFrom = M => M.from || ((/ from (.+)$/.exec(M.title) || [])[1]) || 'Your friends in Hearthvale';
function letterGifts(list) {
  const g = { gold: 0, coins: 0, souls: 0, items: {}, cards: [], gear: [] };
  for (const M of list) {
    const x = M.gifts || {}; g.gold += x.gold || 0; g.coins += x.coins || 0; g.souls += x.souls || 0;
    for (const [id, n] of Object.entries(x.items || {})) g.items[id] = (g.items[id] || 0) + n;
    g.cards.push(...(x.cards || [])); g.gear.push(...(x.gear || []));
  }
  const out = [];
  if (g.gold) out.push({ k: 'gold', n: g.gold });
  if (g.coins) out.push({ k: 'coins', n: g.coins });
  if (g.souls) out.push({ k: 'souls', n: g.souls });
  for (const [id, n] of Object.entries(g.items)) if (ITEMS[id]) out.push({ k: 'item', id, n });
  for (const c of g.cards) out.push({ k: 'card', c });
  for (const G of g.gear) out.push({ k: 'gear', G });
  return { list: out, line: mailGiftLine({ gifts: g }) };
}
function letterOpen(game, list, all) {
  list.forEach(M => { M.read = true; }); game.save();
  const G = letterGifts(list.filter(M => mailHasGifts(M) && !M.claimed)), got = !G.list.length && list.some(M => mailHasGifts(M) && M.claimed);
  return { list, all: !!all, gifts: got ? letterGifts(list) : G, at: performance.now(), done: !G.list.length, got, thanked: null, chimed: 0, motes: [] };
}
const letterShown = (L, now) => L.done ? L.gifts.list.length : Math.min(L.gifts.list.length, 1 + Math.floor((now - L.at) / LETTER.step));
function letterNote(f, peak = 0.04) {
  if ((typeof SET !== 'undefined' && SET.chimes === false) || typeof cueNote !== 'function' || typeof SFX === 'undefined' || !SFX.audio) return;
  const A = SFX.audio(); if (A) cueNote(A, f, A.ac.currentTime + 0.01, peak);
}
function updateLetter(game, m) {
  const L = m.open, now = performance.now(), n = L.gifts.list.length, k = navInput();
  const onBtn = btnHit(LETTER.btn), tap = onBtn || clicked(LETTER.x, LETTER.y, LETTER.w, LETTER.h);
  if (k.back) { m.open = null; return; }
  // (while the gifts come out, a press shows the rest at once)
  if (!L.done && letterShown(L, now) < n) { if (k.ok || tap) L.at = now - LETTER.step * n; return; }
  if (!(k.ok || onBtn)) return;
  if (L.done || L.thanked) { m.open = null; return; }
  L.list.filter(M => mailHasGifts(M) && !M.claimed).forEach(M => mailClaim(game, M, true));
  L.thanked = { at: now, reply: L.all ? 'Your thanks go out to everyone. The whole town smiles back.' : pick(LETTER_REPLIES) };
  [659, 784, 880].forEach((f, i) => setTimeout(() => letterNote(f, 0.045), i * 180));
  for (let i = 0; i < n; i++) {
    const c = letterCell(L, i);
    for (let j = 0; j < 4; j++) L.motes.push({ x: c.x + (Math.random() - 0.5) * 14, y: c.y - 2, v: 10 + Math.random() * 10, d: Math.random() * 300 });
  }}
// where gift i sits: up to 8 a row, centred
function letterCell(L, i) {
  const n = L.gifts.list.length, per = 8, row = Math.floor(i / per), inRow = Math.min(per, n - row * per), cw = 32;
  return { x: VW / 2 - (inRow - 1) * cw / 2 + (i % per) * cw, y: (L.gy || LETTER.y + 168) + row * 30 };
}
function letterHeart(x, y, s, col) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.6, y - s * 1.1, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.9); ctx.fill();
}
function drawLetterGift(G, x, y) {
  if (G.k === 'gold') iconCentered('items', homeIcon(21), x, y, 16);
  else if (G.k === 'coins') coinIcon(x, y, 15);
  else if (G.k === 'souls') mailSoulIcon(x, y, 6);
  else if (G.k === 'item') iconCentered('items', itemIcon(G.id), x, y, 16);
  else { const im = img(CARD_BACK); if (im && im.complete && im.naturalWidth) ctx.drawImage(im, x - 6.5, y - 9, 13, 18); }
  const lab = G.k === 'gold' ? `${G.n} G` : G.k === 'souls' ? `${G.n}` : G.k === 'card' ? (G.c.hl ? 'Level' : (RANKS[G.c.tier || 0] || '')) : G.k === 'gear' ? 'Gear' : `×${G.n}`;
  text(lab, x, y + 13, G.k === 'souls' ? '#6affc0' : G.k === 'gold' || G.k === 'coins' ? '#ffd23f' : '#f4ecd8', 7);
}
function drawLetter(game, m, now) {
  const L = m.open, X = LETTER, pr = game.profile, M0 = L.list[0];
  ctx.fillStyle = 'rgba(6,4,12,0.62)'; ctx.fillRect(0, 0, VW, VH);
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 10 * RES; ctx.shadowOffsetY = 3 * RES;
  const bg = ctx.createLinearGradient(0, X.y, 0, X.y + X.h); bg.addColorStop(0, '#2c2016'); bg.addColorStop(1, '#1a120c');
  ctx.fillStyle = bg; rrect(ctx, X.x, X.y, X.w, X.h, 6); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#c89a4a'; ctx.lineWidth = 1.2; rrect(ctx, X.x + 0.6, X.y + 0.6, X.w - 1.2, X.h - 1.2, 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,190,100,0.35)'; ctx.lineWidth = 0.8; rrect(ctx, X.x + 4, X.y + 4, X.w - 8, X.h - 8, 4); ctx.stroke();
  mailSeal(VW / 2, X.y + 2, 12, !L.done, now);
  const name = (pr.look && pr.look.name) || 'Hunter', lx = X.x + 20;
  text(L.all ? 'Your letters' : M0.title, VW / 2, X.y + 24, '#ffe9a8', 8);
  let y = X.y + 40;
  text(`Dear ${name},`, lx, y, '#e8be64', 7.5, 'left'); y += 12;
  const body = L.all ? `Letters from ${[...new Set(L.list.map(mailFrom))].join(', ')} are waiting for you, each with a little something inside.` : (M0.text || '');
  const lines = mailWrap(body, 7, X.w - 40, 6);
  lines.forEach((ln, i) => text(ln, lx, y + i * 10, '#f0e8d4', 7, 'left')); y += lines.length * 10 + 4;
  if (!L.all) { text(`— ${mailFrom(M0)}`, X.x + X.w - 20, y, '#e8be64', 7.5, 'right'); y += 6; }
  // the gifts, coming out one by one (just under the words; L.gy is where their row sits, letterCell)
  const n = L.gifts.list.length, shown = letterShown(L, now), rowsN = Math.ceil(n / 8);
  L.gy = y + 34;
  if (n) {
    text(L.got ? 'Received with thanks' : L.all ? 'Inside the letters' : 'Inside the letter', VW / 2, y + 14, '#bcae94', 7);
    if (shown >= n) mailWrap(L.gifts.line, 7, X.w - 40, 2).forEach((ln, i) => text(ln, VW / 2, L.gy + rowsN * 30 - 2 + i * 10, '#cfc4a8', 7));
    while (!L.done && L.chimed < shown) { letterNote(X.notes[Math.min(L.chimed, X.notes.length - 1)], 0.035); L.chimed++; }
    for (let i = 0; i < shown; i++) {
      const c = letterCell(L, i), age = L.done ? 1 : Math.min(1, (now - L.at - i * X.step) / 240), s = 0.7 + 0.3 * age;
      ctx.save(); ctx.globalAlpha = (L.got ? 0.6 : 1) * Math.max(0.2, age);
      ctx.translate(c.x, c.y); ctx.scale(s, s); ctx.translate(-c.x, -c.y); drawLetterGift(L.gifts.list[i], c.x, c.y - 2 * (1 - age)); ctx.restore();
    }
  } else text('No gifts in this one, only kind words.', VW / 2, y + 16, '#bcae94', 7);
  // the thank-you: gold motes drift up, and the sender answers
  if (L.thanked) {
    const t = now - L.thanked.at;
    for (const p of L.motes) {
      const a = (t - p.d) / 1100; if (a <= 0 || a >= 1) continue;
      ctx.fillStyle = `rgba(255,226,150,${(1 - a) * 0.85})`; ctx.beginPath(); ctx.arc(p.x, p.y - a * p.v * 1.6, 1.1 + (1 - a) * 0.6, 0, Math.PI * 2); ctx.fill();
    }
    const a = Math.min(1, t / 400), ry = X.y + X.h - 50;
    const rl = mailWrap(L.all ? L.thanked.reply : `${mailFrom(M0)}: "${L.thanked.reply}"`, 7, X.w - 50, 1)[0], rw = textW(rl, 7);
    ctx.save(); ctx.globalAlpha = a;
    letterHeart(VW / 2 - rw / 2 - 2, ry - 0.5, 3.4 * (0.8 + 0.2 * a), '#ff9db4');
    text(rl, VW / 2 + 5, ry, '#ffe9a8', 7);
    ctx.restore();
  }
  const B = X.btn, ready = L.done || shown >= n, thank = ready && !L.thanked && !L.done;
  const label = L.done || L.thanked ? 'CLOSE (Enter)' : !ready ? '...' : L.all ? 'THANK EVERYONE (Enter)' : 'THANK YOU (Enter)';
  const hov = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
  ctx.fillStyle = hov ? 'rgba(70,48,24,0.95)' : 'rgba(42,28,16,0.95)'; rrect(ctx, B.x, B.y, B.w, B.h, 5); ctx.fill();
  ctx.strokeStyle = thank ? '#ffd27a' : '#a08a60'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 5); ctx.stroke();
  if (thank) letterHeart(VW / 2 - textW(label, 7) / 2 - 4, B.y + B.h / 2, 3, '#ff9db4');
  text(label, VW / 2 + (thank ? 5 : 0), B.y + B.h / 2 + 0.4, '#ffe9a8', 7);
  text(L.done || L.thanked ? 'Esc: close' : 'Esc: put it back for later', VW / 2, X.y + X.h - 7, '#9a917c', 7);
}
// a Soul, as the summon machine's counter shows them: a small green flame-drop with a soft glow
function mailSoulIcon(x, y, r) {
  ctx.save(); ctx.shadowColor = '#3affb0'; ctx.shadowBlur = 5 * RES;
  const g = ctx.createRadialGradient(x, y + r * 0.3, 0, x, y + r * 0.3, r * 1.2); g.addColorStop(0, '#eafff4'); g.addColorStop(0.45, '#6affc0'); g.addColorStop(1, '#1a8a5a');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y - r * 1.3);
  ctx.bezierCurveTo(x + r * 0.9, y - r * 0.2, x + r, y + r * 0.4, x, y + r); ctx.bezierCurveTo(x - r, y + r * 0.4, x - r * 0.9, y - r * 0.2, x, y - r * 1.3); ctx.fill();
  ctx.restore();
}

// CLICK OUTSIDE TO CLOSE (2026-11-27, the user: "clicking outside the frame closes the mail menu", then BUILD IT): a click
// outside the Mailbox's frame closes it, as Esc does; with a letter open, a click outside the letter does what Esc does there
// (before thanking it is put back with its gifts still in it, so nothing is claimed by accident)
{
  const base = updateMail;
  updateMail = (game, m) => {
    if (mouse.click) { const F = m.open ? LETTER : PM; if (!clicked(F.x, F.y, F.w, F.h)) { mouse.click = false; pressed.add('Escape'); } }
    return base(game, m);
  };
}

;
// ==== js/thankyoukind.js ====
'use strict';
// THE KIND CARD (2026-11-26, the user: "do all 4"): the Thank You card (thankyou.js) keeps its silly, strong spell, and becomes the
// card that looks after you:
//   GRATITUDE      every letter you say THANK YOU to (mail.js) gives the card TYK.grat growth, like kills do, wherever the card is.
//   FAN MAIL       from level TYK.fanLv the little slime writes to you itself, once a real day (mail.js mailCalendar), badly spelled,
//                  with a gift that grows with its level.
//   NOT YET!       with the card in your deck or spells, a blow that would knock you out leaves you on your feet at TYK.saveHp of
//                  your HP instead: the slime bows in the way, hearts float up. Once every TYK.saveCd of real time; never in the
//                  arena or a duel. pr.tySaveAt = when it last saved you.
//   THANKS, FRIEND THANK YOU! also heals a co-op friend near you (the same share it heals you) and thanks them in words over their head.
const TYK = { grat: 10, fanLv: 8, saveHp: 0.15, saveCd: 10 * 60000, saveInv: 2000, friendR: 160 };
const tyCard = pr => [...(pr.cards || []), ...((pr.storage || {}).cards || [])].find(c => c && c.hl && hsTheme(c) === 'thanks');
const tyLive = pr => { const c = (pr.cards || []).find(c2 => c2 && c2.hl && hsTheme(c2) === 'thanks'); return c && [...(pr.deck || []), ...(pr.spells || [])].includes(c.uid) ? c : null; };

// ---- GRATITUDE: thanking a letter grows the card
function tyGratitude(game, n) {
  const pr = game.profile, c = pr && tyCard(pr); if (!c || !(n > 0)) return 0;
  const H = c.hl, add = TYK.grat * n; H.lv = H.lv || 1; H.k = (H.k || 0) + add;
  while (H.k >= HSOUL.need(H.lv)) { H.k -= HSOUL.need(H.lv); H.lv++; c.tier = hsoulTier(H.lv); hsoulLevelUp(game, game.world, c); }
  game.save(); return add;
}
{
  const ul = updateLetter;
  updateLetter = (game, m) => {
    const L = m.open, was = L && L.thanked;
    ul(game, m);
    if (L && !was && L.thanked) {
      L.grat = tyGratitude(game, L.list.filter(mailHasGifts).length);
      if (!L.all && L.list[0].from === 'the little slime') L.thanked.reply = pick(TY_SLIME_REPLY);
    }
  };
  const dl = drawLetter;
  drawLetter = (game, m, now) => {
    dl(game, m, now);
    const L = m.open; if (!L || !L.grat || !L.thanked) return;
    ctx.save(); ctx.globalAlpha = Math.min(1, (now - L.thanked.at - 500) / 400); if (ctx.globalAlpha > 0) text(`Your Thank You card grew a little (+${L.grat})`, VW / 2, LETTER.y + LETTER.h - 40, '#ffb8e0', 7); ctx.restore();
  };
}

// ---- FAN MAIL: once a day from level 8, the slime's own letter
const TY_FAN = [
  'dear frend. i lernd to rite!! thank yu for being my frend. here is a presant. i did not eat it. (much)',
  'hi its me the slime. i bowd to a tree today by mistake. it did not bow bak. yu are better than a tree. love, slime',
  'dear hunter, i am rly proud of yu. i saved yu a snak. it is a bit squishy becaus i am a slime. sorry',
  'THANK YU!!! (i dont know for what. just in genral.) see yu tomorow!!',
  'i coundted all yur kills today. i lost count at 7. thats a lot. here is a gift for the rest of them',
];
const TY_SLIME_REPLY = ['*happy wobble*', 'yu said thank yu to ME?? *wobbles a lot*', '*bows so low it falls over*', 'no thank YU!!'];
const TY_FAN_FOOD =['tart', 'warmmilk', 'carrotcake', 'compote', 'cheesetoast', 'pumpsoup'];
function tyFanMail(game, t) {
  const pr = game.profile, c = pr && tyCard(pr), L = c ? c.hl.lv || 1 : 0; if (L < TYK.fanLv) return null;
  const day = dayNo(t), food = TY_FAN_FOOD[((day % TY_FAN_FOOD.length) + TY_FAN_FOOD.length) % TY_FAN_FOOD.length];
  return sendMail(game, { from: 'the little slime', title: 'Fan mail from the little slime', text: TY_FAN[((day % TY_FAN.length) + TY_FAN.length) % TY_FAN.length],
    gifts: { gold: 100 * L, coins: Math.min(10, Math.floor(L / 4)), items: { [food]: 1 + Math.floor(L / 10) } } });
}
{
  const mc = mailCalendar;
  mailCalendar = (game, t = Date.now()) => { const pr = game.profile, fresh = pr && pr.mailDay !== dayNo(t); mc(game, t); if (fresh) tyFanMail(game, t); };
}

// ---- NOT YET!: the slime catches a knock-out blow
function tySave(world, a) {
  const game = window.GAME, pr = game && game.profile;
  if (!pr || a !== world.player || a.coop2 || a.netGid || world.arena || a.duelLive || !tyLive(pr)) return false;
  if (pr.tySaveAt && Date.now() - pr.tySaveAt < TYK.saveCd) return false;
  pr.tySaveAt = Date.now();
  a.dying = false; a.dead = false; a.hp = Math.max(1, Math.round(a.maxHp * TYK.saveHp)); a.z = 0; a.vz = 0; a.vx = a.vy = 0;
  a.state = 'down'; a.downT = 700; setAnim(a, 'down', true); a.invuln = Math.max(a.invuln || 0, TYK.saveInv);
  const fx = (k, x, y, s, d) => { const f = typeof vfxAt === 'function' && vfxAt(k, x, y, s, { delay: d }); if (f) world.fx.push(f); };
  fx('xf_heart', a.x, a.y - 36, 0.9, 0); fx('xf_heart', a.x - 14, a.y - 26, 0.6, 160); fx('xf_heart', a.x + 14, a.y - 26, 0.6, 300);
  world.rings.push({ x: a.x, y: a.y, r: 34, t: 0, col: '#ffb8e0' });
  floatText(world, a.x, a.y - 52, 'not yet!', '#ffb8e0', 9);
  if (typeof cueNote === 'function' && !(typeof SET !== 'undefined' && SET.chimes === false) && SFX.audio) { const A = SFX.audio(); if (A) [784, 659, 880].forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.16, 0.045)); }
  game.toast('The little slime bowed in the way: back on your feet! (again in 10 minutes)', '#ffb8e0');
  game.save(); return true;
}
{
  const k0 = kill;
  kill = (world, a) => { if (a && a.kind === 'player' && tySave(world, a)) return; return k0(world, a); };
}

// ---- THANKS, FRIEND: the spell heals a co-op friend near you too
{
  const base = castSpell;
  castSpell = (world, a, sp, link, boost) => {
    const r = base(world, a, sp, link, boost);
    if (sp && sp.sx === 'thanks' && a && a.kind === 'player') {
      const foes = new Set(enemiesOf(world, a)), share = TY.heal + (sp.hlv || 1) * 0.005;
      for (const o of world.actors) {
        if (o === a || o.kind !== 'player' || o.dead || o.dying || foes.has(o) || dist(o, a) > TYK.friendR) continue;
        world.timers.push({ t: 350, fn: () => { if (!o.dead) { heal(world, o, Math.round(o.maxHp * share)); floatText(world, o.x, o.y - 44, 'thank you, friend!', '#ffb8e0', 8); const f = vfxAt('xf_heart', o.x, o.y - 30, 0.7, {}); if (f) world.fx.push(f); } } });
      }
    }
    return r;
  };
}

;
// ==== js/soulawaken.js ====
'use strict';
// SOUL AWAKENING (2026-11-26, end game with Souls, step 1; the user: "Yes, start step 1"). Souls (bigsummon.js: melted spare
// cards) now have a lasting use: AWAKEN any card, even SSS+, up to five stars. Each star makes that card AW.per stronger: its
// spell's power and every passive it carries. ★5 gives the card a soft glow. The cost grows with the star and the rank:
// AW.cost(tier, star) Souls, so every card you hunt keeps feeding your favourites.
// c.aw = stars (0-5). Not for level cards (they grow by kills, hollowsoul.js) or fusions (they carry their parts).
// The card screen (inventory.js card popup) gets AWAKEN beside Details and Fuse (or press A): the first press says the star and
// the price, a second press within 4 s awakens. An awakened copy stands apart in your cards (its own stack) and is never a spare
// to melt.
const AW = { max: 5, per: 0.08, col: '#6affc0', gold: '#ffe08a', ask: 4000, cost: (t, n) => Math.round((50 + 25 * (t || 0)) * n * n) };
const awOk = c => !!(c && !c.fusion && !c.hl && SPECIES[c.sp]);
const awMul = c => 1 + AW.per * ((c && c.aw) || 0);

// ---- the numbers: a stronger spell and stronger passives
{
  const base = cardPassives;
  cardPassives = c => { const P = base(c); return c && c.aw && !c.fusion ? P.map(p => ({ ...p, mul: (p.mul || 1) * awMul(c) })) : P; };
  const bs = cardSpell;
  cardSpell = c => { const s = bs(c); if (s && c && c.aw && s.power) s.power = Math.max(1, Math.round(s.power * awMul(c))); return s; };
}
// an awakened copy is never a spare (bigsummon.js MELT)
{ const base = soulSpares; soulSpares = pr => base(pr).filter(c => !c.aw); }

// ---- the stars on the card: a little row of them along the bottom; ★5 adds a soft, still glow round the card
function awStars(c, x, y, w, h) {
  const n = c.aw || 0; if (!n) return;
  const s = Math.max(2.4, Math.min(5, w / 22)), gap = s * 2.3, cx = x + w / 2, cy = y + h - s * 2.2, rw = gap * n + s;
  if (n >= AW.max) { ctx.save(); ctx.shadowColor = 'rgba(255,232,150,0.9)'; ctx.shadowBlur = 7 * RES; ctx.strokeStyle = 'rgba(255,232,150,0.75)'; ctx.lineWidth = 1.2; rrect(ctx, x + 0.6, y + 0.6, w - 1.2, h - 1.2, Math.max(2, w / 24)); ctx.stroke(); ctx.restore(); }
  // (a small card's bottom holds its numbers: there a "★n" badge sits in the top-left corner instead)
  if (w < 70) { const col = n >= AW.max ? AW.gold : AW.col, bw = textW(String(n), 7) + 13; ctx.fillStyle = 'rgba(10,6,16,0.85)'; rrect(ctx, x + 1.5, y + 1.5, bw, 10, 4); ctx.fill(); awStar(x + 7, y + 6.5, 3.2, col); text(String(n), x + 11.5, y + 7, col, 7, 'left'); return; }
  ctx.fillStyle = 'rgba(10,6,16,0.78)'; rrect(ctx, cx - rw / 2, cy - s * 1.15, rw, s * 2.3, s * 1.1); ctx.fill();
  for (let i = 0; i < n; i++) awStar(cx - (n - 1) * gap / 2 + i * gap, cy, s, n >= AW.max ? AW.gold : AW.col);
}
function awStar(x, y, r, col) {
  ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
}
{
  const df = drawCardFront;
  drawCardFront = (c, x0, y0, w0, h0, now, opt = {}) => { df(c, x0, y0, w0, h0, now, opt); if (c && c.aw && w0 >= 70 && !opt.small) awStars(c, x0, y0, w0, h0); };
  // (small cards go through drawTFCard, also called on its own by the card grid and the deck)
  const tf = drawTFCard;
  drawTFCard = (c, x, y, w, h, now, opt = {}) => { tf(c, x, y, w, h, now, opt); if (c && c.aw) awStars(c, x, y, w, h); };
  const dt = drawCardTile;
  drawCardTile = (c, x, y, w, h, now, opt = {}) => { dt(c, x, y, w, h, now, opt); if (c && c.aw) awStars(c, x, y, w, h); };
}

// ---- the card screen: AWAKEN beside Details and Fuse
function awButton(pr, c, m) {
  const n = (c.aw || 0) + 1, armed = m.awAsk && m.awAsk.uid === c.uid && performance.now() - m.awAsk.at < AW.ask;
  return { label: (c.aw || 0) >= AW.max ? '★5 MAX' : armed ? `${AW.cost(c.tier, n)}✦?` : 'Awaken', act: 'awaken', col: AW.col, primary: armed, hint: 'A' };
}
{
  const base = cardPopupButtons;
  cardPopupButtons = (pr, c, m) => {
    const B = base(pr, c, m); if (!awOk(c) || m.details) return B;
    const d = B.find(b => b.act === 'details'), f = B.find(b => b.act === 'merge'); if (!d || !f) return B;
    const W = f.x + f.w - d.x, w3 = (W - 8) / 3;
    d.w = w3; f.x = d.x + w3 + 4; f.w = w3;
    B.push({ ...awButton(pr, c, m), x: f.x + w3 + 4, y: d.y, w: w3, h: d.h });
    return B;
  };
}
function awAwaken(game, m, c) {
  const pr = game.profile, n = (c.aw || 0) + 1, cost = AW.cost(c.tier, n), now = performance.now();
  if ((c.aw || 0) >= AW.max) { game.toast(`${cardName(c)} is fully awakened (★5)`, AW.gold); return; }
  // J3: rank A and up (with the Souls in hand) asks once, in a clear panel (confirmask.js); YES arms the old ask and goes on
  if ((pr.souls || 0) >= cost && typeof zAskRare === 'function' && zAskRare(c) && !(m.awAsk && m.awAsk.uid === c.uid && now - m.awAsk.at < AW.ask)) {
    m.awAsk = null;
    zAsk({ title: 'AWAKEN THIS CARD?', name: `${cardName(c)} to ★${n}`, nameCol: AW.gold, lines: [`It costs ${cost} Souls (you have ${pr.souls || 0}).`, 'Souls spent on it do not come back.'], yes: 'AWAKEN', no: 'NOT NOW', col: AW.col,
      onYes: () => { m.awAsk = { uid: c.uid, at: performance.now() }; awAwaken(game, m, c); } });
    return;
  }
  if (!(m.awAsk && m.awAsk.uid === c.uid && now - m.awAsk.at < AW.ask)) {
    m.awAsk = { uid: c.uid, at: now };
    game.toast((pr.souls || 0) >= cost ? `Awaken ${cardName(c)} to ★${n} for ${cost} Souls (you have ${pr.souls || 0})? Press again` : `★${n} costs ${cost} Souls (you have ${pr.souls || 0}): melt spares at the summon machine`, (pr.souls || 0) >= cost ? AW.col : '#ff8a8a');
    return;
  }
  m.awAsk = null;
  if ((pr.souls || 0) < cost) { game.toast(`★${n} costs ${cost} Souls (you have ${pr.souls || 0})`, '#ff8a8a'); return; }
  pr.souls -= cost; c.aw = n;
  if (game.refreshPlayer) game.refreshPlayer();
  m.open = cardStacks(pr).findIndex(st => st.cards.includes(c)); m.awFx = now;
  if (typeof cueNote === 'function' && !(typeof SET !== 'undefined' && SET.chimes === false) && SFX.audio) { const A = SFX.audio(); if (A) (n >= AW.max ? [523, 659, 784, 880] : [659, 784]).forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.15, 0.045)); }
  game.toast(n >= AW.max ? `${cardName(c)} is fully awakened: ★5, +${Math.round(AW.per * n * 100)}% power` : `${cardName(c)} awakened to ★${n}: +${Math.round(AW.per * n * 100)}% power`, n >= AW.max ? AW.gold : AW.col);
  game.save();
}
{
  const base = updateCardPopup;
  updateCardPopup = (game, m) => {
    const st = m.open != null && cardStacks(game.profile)[m.open], c = st && st.c;
    if (awOk(c) && !m.details) {
      const b = cardPopupButtons(game.profile, c, m).find(x => x.act === 'awaken');
      if (b && (clicked(b.x, b.y, b.w, b.h) || hit('KeyA'))) { awAwaken(game, m, c); return; }
    }
    return base(game, m);
  };
  const dp = drawCardPopup;
  drawCardPopup = (game, m, c, now) => {
    dp(game, m, c, now);
    if (!awOk(c)) return;
    if (!m.details) { const n = c.aw || 0; text(n >= AW.max ? '★★★★★ fully awakened' : `★${n}/${AW.max} · next star ${AW.cost(c.tier, n + 1)} Souls`, POP.bx + POP.bw / 2, POP.y + 40, n ? AW.gold : '#9fd8c0', 7); }
    const t = m.awFx ? now - m.awFx : 1e9; if (t > 1000) return;
    const k = t / 1000, cx = POP.x + POP.W / 2, cy = POP.y + POP.H * 0.45;
    ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = (c.aw || 0) >= AW.max ? AW.gold : AW.col; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, 20 + k * 70, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + k; awStar(cx + Math.cos(a) * (14 + k * 60), cy + Math.sin(a) * (14 + k * 60) - k * 10, 2.4, AW.gold); }
    ctx.restore();
  };
}

;
// ==== js/soulengrave.js ====
'use strict';
// SOUL ENGRAVING (2026-11-26, end game with Souls, step 2; the user: "Yes, step 2"). A good passive stuck on a weak card can move
// to your favourite. On the card screen, ENGRAVE… opens the engraving page for that card:
//   DRAW OUT   uses up one spare copy of the card (not in your deck, on a key, in a loadout, locked or the fusion) and keeps its
//              passive, at that copy's rank, as an ENGRAVING on your shelf (pr.engr, up to ENG.shelf). It is free: the card is the price.
//   SET        puts an engraving from the shelf into this card's ENGRAVING SLOT, for ENG.cost(rank) Souls. The card then carries
//              it as an extra passive (awakening stars make it stronger too). One slot per card: setting a new one puts the old
//              one back on the shelf.
//   TAKE OFF   puts this card's engraving back on the shelf, free.
// Every action asks twice (the first press says what will happen); J3 (2026-11-27): for a card of rank A and up it asks once
// in the confirm panel instead (confirmask.js zAsk: the card's name and what will happen). c.eng = { id, tier, trait }; pr.engr = [{ id, tier, trait, uid }].
// Not for level cards or fusions. An engraved card stands apart in your cards and is never a spare to melt.
const ENG = { shelf: 20, col: '#c8a0ff', ask: 4000, rows: 5, cost: t => 100 + 60 * (t || 0) };
const engOk = c => !!(c && !c.fusion && !c.hl && SPECIES[c.sp]);
const engShelf = pr => (pr.engr = Array.isArray(pr.engr) ? pr.engr : []);
const engName = E => `${E.trait || PASSIVES[E.id].name} · ${RANKS[E.tier] || ''}`;
const engFull = E => `${PASSIVES[E.id].name}: ${PASSIVES[E.id].fmt(passiveValue(E.id, E.tier))}`;

// ---- the numbers: the engraving is one more passive on the card
{
  const base = cardPassives;
  cardPassives = c => {
    const P = base(c); if (!c || !c.eng || c.fusion || !PASSIVES[c.eng.id]) return P;
    // (2026-12-19) eng: true marks it, so the cards that bring their own passive list (invcards, regression, puzzle) can keep it
    return P.concat([{ id: c.eng.id, tier: c.eng.tier, mul: typeof awMul === 'function' ? awMul(c) : 1, trait: `Engraved ${c.eng.trait || PASSIVES[c.eng.id].name}`, eng: true }]);
  };
}
{ const base = soulSpares; soulSpares = pr => base(pr).filter(c => !c.eng); }
// WHAT IT CHANGES (2026-12-19, tester: "soul engraving: nothing happens"): the hero's total of that passive before and after, from
// the game's own sum (profileStats: deck and fusion only, the caps, regeneration and mana only from SSS+, the awakening stars),
// so the page and the toast can say "Critical 4% → 7%", or calmly why it adds nothing yet.
// (statsmemo.js keeps one answer per hero while a frame is drawn: it is switched off for this, so the try-on is really worked out)
function engTotal(pr, id) {
  const M = typeof PSMEMO === 'object' ? PSMEMO : null, was = M && M.on; if (M) M.on = false;
  try { return (profileStats(pr).passives || {})[id] || 0; } finally { if (M) M.on = was; }
}
const engVal = (id, v) => id === 'mana' ? `${(MANA_FONT_MP * v / 100).toFixed(2)} MP/s` : id === 'regen' ? `${v.toFixed(2)}%/s` : `${Math.round(v)}%`;
// E: the engraving to set into c's slot, or null for taking the slot's own one off
function engDiff(pr, c, E) {
  const keep = c.eng, X = E || keep, id = X && X.id, P = id && PASSIVES[id]; if (!P) return null;
  let a = 0, b = 0;
  try { a = engTotal(pr, id); if (E) c.eng = { id: E.id, tier: E.tier, trait: E.trait }; else delete c.eng; b = engTotal(pr, id); }
  finally { if (keep) c.eng = keep; else delete c.eng; }
  const inDeck = (pr.deck || []).includes(c.uid) || pr.fusion === c.uid, same = Math.abs(b - a) < 1e-6;
  const why = !same ? '' : (id === 'regen' || id === 'mana') && (X.tier || 0) < REGEN_TIER ? `${P.name} counts only from SSS+`
    : !inDeck ? 'Counts only while in your deck' : a >= P.cap - 1e-6 ? `${P.name} is already at its cap` : 'Adds nothing right now';
  return { id, a, b, why, s: why || `${P.name} ${engVal(id, a)} → ${engVal(id, b)}${E && b >= P.cap - 1e-6 ? ' (cap)' : ''}` };
}
// the engraving's own strength on this card, awakening stars included (×1.16 at ★2): the longest wording that fits the width w
function engOn(E, c, w) {
  const k = c && c.aw && typeof awMul === 'function' ? awMul(c) : 1, P = PASSIVES[E.id], v = passiveValue(E.id, E.tier) * k, st = k > 1 ? ` ★${c.aw}` : '', mul = k > 1 ? ` ×${k.toFixed(2)}` : '';
  const opts = [`${P.name}: ${P.fmt(v)}${st}${mul}`, `${P.name}: ${P.fmt(v)}${st}`, `${P.name} ${engVal(E.id, v)}${st}${mul}`, `${P.name} ${engVal(E.id, v)}${st}`];
  return opts.find(s => ctw(s, 7) <= w) || opts[3];
}

// ---- the card screen: the CARD rows become Details | Fuse and Awaken | Engrave (the panel grows a row to fit)
POP.ph += 22;
{
  const base = cardPopupButtons;
  cardPopupButtons = (pr, c, m) => {
    const B = base(pr, c, m); if (!engOk(c) || m.details) return B;
    const d = B.find(b => b.act === 'details'), f = B.find(b => b.act === 'merge'), a = B.find(b => b.act === 'awaken'); if (!d || !f) return B;
    const W = (a || f).x + (a || f).w - d.x, hw = (W - 4) / 2, y0 = d.y;
    for (const b of B) if (b.y > y0 + 1) b.y += 22;
    d.w = hw; f.x = d.x + hw + 4; f.w = hw;
    const row2 = y0 + 22;
    if (a) { a.x = d.x; a.y = row2; a.w = hw; }
    B.push({ label: c.eng ? 'Engraved…' : 'Engrave…', act: 'engrave', col: ENG.col, x: a ? d.x + hw + 4 : d.x, y: row2, w: a ? hw : W, h: d.h, hint: 'V' });
    return B;
  };
}

// ---- the engraving page (in place of the action panel)
function engSource(pr, st) {
  const kept = soulKeptUids(pr);
  return st.cards.find(x => !inUse(pr, x) && !kept.has(x.uid) && !x.eng);
}
function engRows(pr, c, st) {
  const sp = SPECIES[c.sp], src = engSource(pr, st), sig = sp.sigs ? sp.sigs[0] : [sp.sig, sp.trait];
  return [
    { k: 'slot', E: c.eng || null },
    { k: 'draw', E: { id: sig[0], tier: (src || c).tier, trait: sig[1] }, src },
    ...engShelf(pr).map((E, i) => ({ k: 'set', E, i })),
  ];
}
function engAct(game, m, c, st, R) {
  const pr = game.profile, now = performance.now(), sure = m.engr.ask && m.engr.ask.row === m.engr.cur && now - m.engr.ask.at < ENG.ask;
  const ask = (msg, col) => { m.engr.ask = { row: m.engr.cur, at: now }; game.toast(msg, col || ENG.col); };
  const done = () => { m.engr.ask = null; if (game.refreshPlayer) game.refreshPlayer(); const i = cardStacks(pr).findIndex(s => s.cards.includes(c)); m.open = i >= 0 ? i : null; game.save(); };
  const chime = notes => { if (typeof cueNote === 'function' && !(typeof SET !== 'undefined' && SET.chimes === false) && SFX.audio) { const A = SFX.audio(); if (A) notes.forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.15, 0.04)); } };
  // J3: for a card of rank A and up (the one the action changes or uses up) the confirm panel asks once; below A, press twice
  const rare = x => typeof zAsk === 'function' && typeof zAskRare === 'function' && zAskRare(x);
  const panel = (x, title, lines, yes, go, col) => { m.engr.ask = null; zAsk({ title, name: `${cardName(x)} (rank ${RANKS[x.tier]})`, nameCol: RANK_COL[x.tier] === 'rainbow' ? '#ffe9a8' : RANK_COL[x.tier], lines, yes, no: 'NOT NOW', col: col || ENG.col, onYes: go }); };
  if (R.k === 'slot') {
    if (!R.E) { game.toast('The slot is empty: choose an engraving from your shelf below', '#c9c1a8'); return; }
    if (engShelf(pr).length >= ENG.shelf) { game.toast(`Your shelf is full (${ENG.shelf})`, '#ff8a8a'); return; }
    const d = engDiff(pr, c, null);
    const go = () => { engShelf(pr).push({ ...R.E, uid: uid() }); delete c.eng; chime([784, 659]); game.toast(`${engName(R.E)} is back on your shelf${d && !d.why ? `: ${d.s}` : ''}`, ENG.col); done(); };
    if (rare(c)) return panel(c, 'TAKE OFF THE ENGRAVING?', [`${engName(R.E)} goes back on your shelf.`, d && !d.why ? d.s : 'The card keeps no extra passive until you set one.'], 'TAKE OFF', go);
    if (!sure) return ask(`Take ${engName(R.E)} off ${cardName(c)} and put it back on the shelf? Press again`);
    go(); return;
  }
  if (R.k === 'draw') {
    if (!R.src) { game.toast('No spare copy to draw from: every copy is in your deck, on a key, in a loadout, locked or engraved', '#ff8a8a'); return; }
    if (engShelf(pr).length >= ENG.shelf) { game.toast(`Your shelf is full (${ENG.shelf}): set or let go of one first`, '#ff8a8a'); return; }
    const go = () => {
      pr.cards = pr.cards.filter(x => x !== R.src); pr.deck = pr.deck.filter(u => u !== R.src.uid);
      engShelf(pr).push({ id: R.E.id, tier: R.E.tier, trait: R.E.trait, uid: uid() });
      m.engr.fx = now; chime([523, 659, 784]); game.toast(`${engName(R.E)} is now an engraving on your shelf`, ENG.col);
      if (!pr.cards.includes(c)) { m.open = null; m.engr = null; game.save(); return; }
      done();
    };
    if (rare(R.src)) return panel(R.src, 'DRAW OUT ITS PASSIVE?', [`A spare copy${R.src.aw ? ` (★${R.src.aw})` : ''} becomes ${engName(R.E)} on your shelf.`, 'That copy is used up and does not come back.'], 'DRAW OUT', go, '#ffb88a');
    if (!sure) return ask(`Draw out ${engName(R.E)} from a spare ${cardName(c)}${R.src.aw ? ` (★${R.src.aw})` : ''}? That copy is used up. Press again`, '#ffb88a');
    go(); return;
  }
  const cost = ENG.cost(R.E.tier);
  if ((pr.souls || 0) < cost) { game.toast(`Setting ${engName(R.E)} costs ${cost} Souls (you have ${pr.souls || 0})`, '#ff8a8a'); return; }
  // (2026-12-19) the toast after SET says what changed: "Critical 4% → 7%", or why it adds nothing yet
  const d = engDiff(pr, c, R.E);
  const go = () => {
    pr.souls -= cost; engShelf(pr).splice(R.i, 1);
    if (c.eng) engShelf(pr).push({ ...c.eng, uid: uid() });
    c.eng = { id: R.E.id, tier: R.E.tier, trait: R.E.trait };
    m.engr.cur = 0; m.engr.fx = now; chime([659, 784, 880]); game.toast(`${cardName(c)} now carries ${engName(R.E)}${d ? (d.why ? `. ${d.why}` : `: ${d.s}`) : ''}`, d && d.why ? '#ffc27a' : ENG.col); done();
  };
  if (rare(c)) return panel(c, 'SET THIS ENGRAVING?', [`${engName(R.E)} goes into its slot for ${cost} Souls (you have ${pr.souls || 0}).`, ...(d ? [d.s] : []), c.eng ? `${engName(c.eng)} goes back on your shelf. Souls spent do not come back.` : 'Souls spent on it do not come back.'], 'SET', go);
  if (!sure) return ask(`Set ${engName(R.E)} into ${cardName(c)} for ${cost} Souls${c.eng ? ` (${engName(c.eng)} goes back on the shelf)` : ''}? Press again`);
  go();
}
const ENGP = () => ({ x: POP.bx - 9, y: POP.y, w: POP.bw + 18, h: POP.ph });
const engRowY = i => { const P = ENGP(); return i === 0 ? P.y + 40 : i === 1 ? P.y + 76 : P.y + 120 + (i - 2) * 17; };
function updateEngrave(game, m, c, st) {
  const pr = game.profile, rows = engRows(pr, c, st), E = m.engr, k = navInput(), P = ENGP();
  if (k.back || hit('KeyV')) { m.engr = null; return; }
  if (k.u) E.cur = Math.max(0, E.cur - 1); if (k.d) E.cur = Math.min(rows.length - 1, E.cur + 1);
  E.cur = clamp(E.cur, 0, rows.length - 1); E.scroll = clamp(E.scroll || 0, Math.max(0, E.cur - 2 - ENG.rows + 1), Math.max(0, E.cur - 2));
  let ok = k.ok;
  for (let i = 0; i < rows.length; i++) {
    const vis = i < 2 || (i - 2 >= E.scroll && i - 2 < E.scroll + ENG.rows); if (!vis) continue;
    const y = engRowY(i < 2 ? i : 2 + (i - 2 - E.scroll));
    if (clicked(P.x + 8, y - 7, P.w - 16, 15)) { if (E.cur === i) ok = true; E.cur = i; }
  }
  if (mouse.click && !clicked(P.x, P.y, P.w, P.h) && !clicked(POP.x, POP.y, POP.W, POP.H)) { m.engr = null; return; }
  if (ok) engAct(game, m, c, st, rows[E.cur]);
}
function drawEngrave(game, m, c, st, now) {
  const pr = game.profile, rows = engRows(pr, c, st), E = m.engr, P = ENGP();
  popupPanel(P.x, P.y, P.w, P.h, ENG.col, now);
  text('SOUL ENGRAVING', P.x + P.w / 2, P.y + 15, '#e8d8ff', 8);
  const head = (s, y) => text(s, P.x + 12, y, '#9aa4b8', 7, 'left');
  const row = (i, y, left, right, col, rcol) => {
    const sel = E.cur === i;
    ctx.fillStyle = sel ? 'rgba(200,160,255,0.22)' : 'rgba(0,0,0,0.25)'; rrect(ctx, P.x + 8, y - 7, P.w - 16, 14, 3); ctx.fill();
    if (sel) { ctx.strokeStyle = ENG.col; ctx.lineWidth = 0.8; rrect(ctx, P.x + 8.4, y - 6.6, P.w - 16.8, 13.2, 3); ctx.stroke(); }
    text(left, P.x + 12, y + 0.4, col || '#f0e8d4', 7, 'left'); if (right) text(right, P.x + P.w - 12, y + 0.4, rcol || ENG.col, 7, 'right');
  };
  head('This card\'s engraving slot', P.y + 30);
  const S = rows[0].E; row(0, engRowY(0), S ? engName(S) : '(empty)', S ? 'TAKE OFF' : '', S ? '#f0e8d4' : '#8a8270');
  head('Draw out its passive', P.y + 66);
  const D = rows[1]; row(1, engRowY(1), engName(D.E), D.src ? 'DRAW OUT' : 'NO SPARE', D.src ? '#f0e8d4' : '#8a8270', D.src ? '#ffb88a' : '#8a8270');
  text(D.src ? 'uses up one spare copy' : 'every copy is in use', P.x + 12, P.y + 88, '#bcae94', 7, 'left');
  head(`Your shelf (${engShelf(pr).length}/${ENG.shelf}) · set for Souls`, P.y + 106);
  const shelf = rows.slice(2);
  if (!shelf.length) text('Draw out a passive to start', P.x + P.w / 2, engRowY(2), '#8a8270', 7);
  shelf.slice(E.scroll || 0, (E.scroll || 0) + ENG.rows).forEach((R, j) => { const i = 2 + (E.scroll || 0) + j; row(i, engRowY(2 + j), engName(R.E), `${ENG.cost(R.E.tier)}✦`, '#f0e8d4', (pr.souls || 0) >= ENG.cost(R.E.tier) ? '#6affc0' : '#ff8a8a'); });
  // (2026-12-19) under the shelf: what the chosen engraving is on this card (awakening stars included), and for the slot or a shelf
  // row what it does to your total, before → after, or calmly why it adds nothing (worked out once a second, not every frame)
  const cur = rows[E.cur];
  if (cur && cur.E) {
    const key = `${E.cur}|${rows.length}|${c.eng ? c.eng.id + c.eng.tier : ''}|${c.aw || 0}|${(pr.deck || []).join()}|${pr.fusion || ''}`;
    if (cur.k === 'draw') E.pv = null;
    else if (!E.pv || E.pv.key !== key || now - E.pv.at > 1000) E.pv = { key, at: now, d: engDiff(pr, c, cur.k === 'set' ? cur.E : null) };
    const w = P.w - 14, d = E.pv && E.pv.d, top = engOn(cur.E, cur.k === 'draw' ? null : c, w);
    text(top, P.x + P.w / 2, P.y + P.h - (d ? 36 : 24), '#e8be64', fitSize(top, w, 7, 7));
    if (d) text(d.s, P.x + P.w / 2, P.y + P.h - 24, d.why ? '#ffc27a' : '#6affc0', fitSize(d.s, w, 7.5, 7));
  }
  text(`${pr.souls || 0} Souls · Esc back`, P.x + P.w / 2, P.y + P.h - 12, '#9a917c', 7);
  const t = E.fx ? now - E.fx : 1e9;
  if (t < 900) { const k = t / 900, cx = POP.x + POP.W / 2, cy = POP.y + POP.H * 0.45; ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = ENG.col; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(cx, cy, 18 + k * 60, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
}
{
  const base = updateCardPopup;
  updateCardPopup = (game, m) => {
    const pr = game.profile, st = m.open != null && cardStacks(pr)[m.open], c = st && st.c;
    if (m.engr && engOk(c)) { if (hit('Escape')) { m.engr = null; return; } updateEngrave(game, m, c, st); return; }
    m.engr = null;
    if (engOk(c) && !m.details) {
      const b = cardPopupButtons(pr, c, m).find(x => x.act === 'engrave');
      if (b && (clicked(b.x, b.y, b.w, b.h) || hit('KeyV'))) { m.engr = { cur: c.eng ? 0 : 1, scroll: 0 }; return; }
    }
    return base(game, m);
  };
  const dp = drawCardPopup;
  drawCardPopup = (game, m, c, now) => {
    if (!m.engr || !engOk(c)) return dp(game, m, c, now);
    const st = cardStacks(game.profile)[m.open]; if (!st) return dp(game, m, c, now);
    ctx.fillStyle = 'rgba(8,4,14,0.86)'; ctx.fillRect(0, 0, VW, VH);
    drawCardFront(c, POP.x, POP.y, POP.W, POP.H, now, { detail: true, sel: true });
    drawEngrave(game, m, c, st, now);
  };
}

;
// ==== js/echohall.js ====
'use strict';
// THE HALL OF ECHOES (2026-11-26, end game with Souls, step 3; the user: "Yes, step 3"). A row on the Raid Herald's board. Pay
// ECHO.cost Souls and the raid bosses you have beaten come back as ECHOES, pale and a little weaker (ECHO.hp of a raid's health),
// one after another in the raid arena: a short breather between them (ECHO.breath, healing ECHO.heal of your HP), your health
// carried over. Choose how many (2 to ECHO.max, no more than you have beaten) and any of the weekly challenge's TWISTS
// (weeklyraid.js WR.twists): each twist on raises every reward by ECHO.twistK. Every echo felled pays Souls and a Raid Mark at
// once; felling them all pays a bonus. Falling ends the run and keeps what it already paid (no card or gear drops: echoes leave
// only their pay). pr.echo = { n, tw: [ids], runs, best: { score, n, tw, ms } }, score = echoes felled x reward multiplier.
const ECHO = { col: '#9fe8ff', cost: 300, max: 8, hp: 0.6, breath: 3500, heal: 0.3, twistK: 0.25, souls: 150, bonus: 100, marks: 1, alpha: 0.82 };
const echoOf = pr => { const E = pr.echo = pr.echo || {}; E.n = E.n || 3; E.tw = E.tw || []; E.runs = E.runs || 0; return E; };
// GUARDIANS AND UMBRA AS ECHOES (2026-11-27, the user: "next"): besides the raid bosses, each zone's Guardian you have
// felled (pr.cleared[z]) and Umbra, your Shadow, once the story is won (storyState(pr).shadowWon), leave echoes too. Each
// echo is an entry shaped like a raid (name, col, sp, hp, atk, scale) with a kind: 'raid' (R: its raid), 'guardian' (zi: its
// zone, its own Guardian kit) or 'umbra' (your Shadow, shadowself.js, fighting as a hero does).
function echoGuardian(z) {
  const mobs = ZONES[z].mobs.filter(id => D.monsters[id]), sp = mobs.slice().sort((a, b) => SPECIES[b].hp - SPECIES[a].hp)[0];
  return { id: '_g' + z, kind: 'guardian', zi: z, name: `Guardian of ${ZONE_FIELD[z]}`, col: '#ffd24a', sp, scale: 1.8, hp: 40, atk: 0.08 };
}
const echoBeaten = pr => [
  ...RAIDS.filter(R => ((raidState(pr)[R.id] || {}).clears || 0) > 0).map(R => ({ ...R, kind: 'raid', R })),
  ...[0, 1, 2, 3].filter(z => (pr.cleared || {})[z] && ZONES[z]).map(echoGuardian),
  // (K2, 2026-11-27: the desert's Sun Warden, desertguard.js, once beaten)
  ...(typeof sdgEcho === 'function' ? sdgEcho(pr) : []),
  ...(typeof storyState === 'function' && typeof spawnShadow === 'function' && storyState(pr).shadowWon ? [{ id: '_umbra', kind: 'umbra', name: 'Umbra, your Shadow', col: SHADOW.col }] : []),
];
const echoMul = tw => 1 + ECHO.twistK * tw.length;
// A8 (2026-11-27): a run is always 2 to ECHO.max echoes, as the guide says (one echo was possible); the Hall opens after two
ECHO.min = 2;
const echoCount = (E, beaten) => Math.max(ECHO.min, Math.min(E.n, beaten, ECHO.max));
const echoWait = beaten => beaten ? 'One echo waits here. The Hall opens after two: fell one more raid boss or Guardian' : 'Fell a raid boss or a Guardian and its echo waits here. The Hall opens after two';
// A8: a fair shuffle (Fisher-Yates); a sort with a random compare favoured some orders
function echoShuffle(L) { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; }

// ---- the Herald's board: a row for the Hall (after the weekly challenge and the shop)
{
  const base = raidRows;
  raidRows = game => {
    const rows = base(game), pr = game.profile, E = echoOf(pr), b = echoBeaten(pr).length, n = b >= ECHO.min;
    // A8: open from two beaten foes
    const row = { name: `HALL OF ECHOES · ${pr.souls || 0} Souls`, col: ECHO.col, right: n ? 'OPEN' : '🔒', rightCol: n ? ECHO.col : '#9a90a8',
      sub: n ? `face the echoes of the bosses you have beaten, one after another${E.best ? ` · best ${E.best.n} echoes ×${echoMul(E.best.tw).toFixed(2)}` : ''}` : echoWait(b),
      R: { id: '_echo', lv: 1, hall: true, name: 'Hall of Echoes' } };
    const i = rows.findIndex(r => r.R && r.R.shop); rows.splice(i >= 0 ? i + 1 : 0, 0, row); return rows;
  };
  const er = enterRaid;
  enterRaid = (game, R) => {
    if (R && R.hall) { const b = echoBeaten(game.profile).length; if (b < ECHO.min) { game.toast(echoWait(b), '#ffe9a8'); game.openMenu(raidMenu()); return; } game.openMenu(echoMenu()); return; }
    return er(game, R);
  };
}

// ---- the Hall's page: begin, how many, and the twists
function echoMenu() { return { type: 'echo', cur: 0, scroll: 0 }; }
function echoRows(game) {
  const pr = game.profile, E = echoOf(pr), beaten = echoBeaten(pr).length, n = echoCount(E, beaten), mul = echoMul(E.tw);
  const each = Math.round(ECHO.souls * mul), all = Math.round(ECHO.bonus * n * mul);
  return [
    { k: 'go', name: `BEGIN · ${n} echo${n > 1 ? 'es' : ''}`, sub: `${ECHO.cost} Souls to enter · ${each} Souls and ${echoMarks(E.tw)} Raid Mark${echoMarks(E.tw) > 1 ? 's' : ''} for each echo · all ${n}: +${all} Souls, +${n} Marks`, right: `${ECHO.cost}✦`, rightCol: (pr.souls || 0) >= ECHO.cost ? '#6affc0' : '#ff8a8a', col: ECHO.col },
    { k: 'n', name: `How many: ◀ ${n} ▶`, sub: `${beaten} echo${beaten > 1 ? 'es' : ''} wait: raid bosses, Guardians, your Shadow (${ECHO.min} to ${Math.max(ECHO.min, Math.min(ECHO.max, beaten))})`, right: '← →', rightCol: '#c9c1a8' },
    ...WR.twists.map(T => { const on = E.tw.includes(T.id); return { k: 'tw', T, name: `${on ? '✔ ' : ''}Twist: ${T.name}`, sub: `${T.d} · +${Math.round(ECHO.twistK * 100)}% rewards`, right: on ? 'ON' : 'OFF', rightCol: on ? '#ffd23f' : '#7a7080', col: on ? '#ffe9a8' : '#cfc4a8' }; }),
  ];
}
const echoMarks = tw => ECHO.marks + (tw.length >= 2 ? 1 : 0) + (tw.length >= 4 ? 1 : 0);
function updateEchoHall(game, m) {
  const pr = game.profile, E = echoOf(pr), rows = echoRows(game), nav = panelNav(m, rows.length, 0), r = rows[m.cur], beaten = echoBeaten(pr).length;
  // I3 (batch 5, 2026-11-27): opened at the Hall's statue in Hearthvale (m.shrine), Esc just closes; from the Herald, back to the board
  if (nav.back) { game.closeMenu(); if (!m.shrine) game.openMenu(raidMenu()); return; }
  // A8: fewer than two echoes: the page waits
  if (beaten < ECHO.min) { game.toast(echoWait(beaten), '#ffe9a8'); game.closeMenu(); if (!m.shrine) game.openMenu(raidMenu()); return; }
  const top = Math.min(ECHO.max, beaten);
  if (r && r.k === 'n') { if (hit('ArrowLeft', 'KeyA')) E.n = Math.max(ECHO.min, Math.min(E.n, top) - 1); if (hit('ArrowRight', 'KeyD')) E.n = Math.min(top, Math.max(ECHO.min, E.n) + 1); }
  if (!nav.ok || !r) return;
  if (r.k === 'n') { E.n = E.n >= top ? ECHO.min : Math.max(ECHO.min, E.n) + 1; return; }
  if (r.k === 'tw') { E.tw = E.tw.includes(r.T.id) ? E.tw.filter(x => x !== r.T.id) : [...E.tw, r.T.id]; game.save(); return; }
  if ((pr.souls || 0) < ECHO.cost) { game.toast(`The Hall asks ${ECHO.cost} Souls to wake the echoes (you have ${pr.souls || 0}): melt spares at the summon machine`, '#ff8a8a'); return; }
  pr.souls -= ECHO.cost; E.runs++; game.save();
  game.closeMenu(); echoStart(game, echoCount(E, beaten), [...E.tw]);
}
function drawEchoHall(game, m, now) {
  const E = echoOf(game.profile), B = E.best;
  panelMenu(m, { title: 'HALL OF ECHOES', rows: echoRows(game), gold: null,
    info: B ? `Best: ${B.n} echoes ×${echoMul(B.tw).toFixed(2)} (score ${B.score.toFixed(1)}) in ${wrTime(B.ms)} · ${E.runs} runs` : `The bosses you have beaten left echoes here. ${E.runs} runs so far.`,
    keys: `↑↓ choose · Enter: begin / toggle · ← → how many · Esc: ${m.shrine ? 'close' : 'back'}` }, now);
}

// ---- the run: the first echo comes through enterRaid, the rest walk into the same arena
function echoStart(game, n, tw) {
  const order = echoShuffle(echoBeaten(game.profile)).slice(0, n), first = order[0];
  enterRaid(game, first.R || RAIDS[0]);
  const w = game.world; if (!w || !w.rift || !w.raidBoss) return;
  // (the arena's own "RAID: ..." greeting is not this run's)
  const notRaid = t => !/^RAID: /.test(String(Array.isArray(t) ? t[0] : t && t.str));
  game.toasts = game.toasts.filter(notRaid); if (game.toastWait) game.toastWait = game.toastWait.filter(notRaid);
  w.rift.echo = { order, i: 0, tw, souls: 0, marks: 0, start: performance.now(), nextT: null };
  if (first.kind === 'raid') echoDress(game, w, first);
  else { const b = w.raidBoss; w.actors = w.actors.filter(a => a !== b); w.raidBoss = null; echoSpawn(game, w, true); }
  w.name = 'Hall of Echoes';
  game.toast(`HALL OF ECHOES: ${n} echo${n > 1 ? 'es' : ''}${tw.length ? ` · ${tw.map(id => WR.twists.find(T => T.id === id).name).join(', ')}` : ''}`, ECHO.col);
}
// an echo: pale, weaker, its twists on, and it leaves no drops
function echoDress(game, w, R) {
  const m = w.raidBoss, Ec = w.rift.echo;
  m.maxHp = m.hp = Math.round(m.maxHp * ECHO.hp); m.alpha = ECHO.alpha; m.label = `Echo of ${R.name}`; m.echo = true;
  w.rift.t = RAID.enrage; w.rift.addT = RAID.adds;
  for (const id of Ec.tw) { const T = WR.twists.find(t => t.id === id); if (T) T.apply(w, m); }
  w.rings.push({ x: m.x, y: m.y, r: 40, t: 0, col: ECHO.col });
}
function echoSpawn(game, w, quiet) {
  const Ec = w.rift.echo, E = Ec.order[Ec.i], p = w.player, [sx] = ARENA2.p1, [ex, ey] = ARENA2.p2, x = (sx + ex) / 2 * T + 8, y = (ey - 4) * T + 8;
  let m = null;
  // (your Shadow keeps its own kit, but gets a raid boss's health: a hero's health alone is gone in seconds)
  if (E.kind === 'umbra') { m = spawnShadow(game, w, x, y); if (!m) return; m.home = { x: m.x, y: m.y }; m.maxHp = m.hp = Math.max(m.maxHp, raidBossHp(p, { hp: 45 })); }
  else {
    m = makeMonster(E.sp, 9, x, y);
    Object.assign(m, { boss: true, heavy: true, aggro: true, label: E.name, h: E.h, scale: E.scale, home: { x: m.x, y: m.y },
      maxHp: raidBossHp(p, E), atk: p.maxHp * E.atk * RAID.hit, def: RAID.def, spd: 46, spell: cardSpell({ sp: E.sp, tier: 9 }) });
    if (E.R) m.raid = E.id;
    m.hp = m.maxHp; m.ai.cast = 6000; giveKit(m, E.kind === 'guardian' ? GUARDIAN_KITS[E.zi] : 'sovereign'); m.kitHaste = RAID.haste;
    w.actors.push(m);
  }
  w.raidBoss = m; if (E.R) w.rift.raid = E.id; w.rift.done = false; w.rift.fightStart = performance.now();
  echoDress(game, w, E); w.flash = { t: 0, dur: 700, col: E.col || ECHO.col }; w.shake = 4;
  if (!quiet) game.toast(`Echo ${Ec.i + 1} of ${Ec.order.length}: ${E.name}`, ECHO.col);
}
// a Guardian's or Umbra's echo: the raid's clock and claws, without the raid's own banner and haul
function echoTickOwn(game, w, dt, E, m) {
  const Rf = w.rift;
  if (Rf.t > 0) { Rf.t -= dt; if (Rf.t <= 0) { m.atk *= 3; m.kitHaste = RAID.haste * 1.6; w.flash = { t: 0, dur: 700, col: '#ff2a2a' }; w.shake = 6; game.toast(`${E.name} ENRAGES: triple damage!`, '#ff5a5a'); } }
  if (E.kind !== 'guardian' || (Rf.addT -= dt) > 0) return;
  Rf.addT = RAID.adds; const p = w.player, mobs = ZONES[E.zi].mobs.filter(id => D.monsters[id]);
  for (let n = 0; n < RAID.nAdds; n++) {
    const an = Math.random() * Math.PI * 2, s2 = findOpen(w, m.x + Math.cos(an) * 70, m.y + Math.sin(an) * 40), a = makeMonster(pick(mobs), 8, s2.x, s2.y);
    Object.assign(a, { aggro: true, raidAdd: true, home: { x: s2.x, y: s2.y }, maxHp: Math.round(p.maxHp * RAID.addHp), atk: p.maxHp * 0.04 });
    a.hp = a.maxHp; w.actors.push(a); w.rings.push({ x: s2.x, y: s2.y, r: 18, t: -n * 80, col: E.col });
  }
  game.toast(`The ${ZONE_FIELD[E.zi]}'s creatures answer their Guardian`, E.col);
}
// an echo felled: its pay at once, then the next one or the end of the run
function echoFelled(game, w) {
  const pr = game.profile, Ec = w.rift.echo, mul = echoMul(Ec.tw), souls = Math.round(ECHO.souls * mul), marks = echoMarks(Ec.tw);
  w.drops = []; for (const a of w.actors) if (a.raidAdd && !a.dead) a.remove = true;
  pr.souls = (pr.souls || 0) + souls; pr.marks = (pr.marks || 0) + marks; Ec.souls += souls; Ec.marks += marks; Ec.i++;
  if (Ec.i < Ec.order.length) {
    game.toast(`Echo felled: +${souls} Souls, +${marks} Raid Mark${marks > 1 ? 's' : ''}. Catch your breath…`, ECHO.col);
    Ec.nextT = ECHO.breath; const p = w.player; if (p && !p.dead) heal(w, p, p.maxHp * ECHO.heal);
  } else {
    const bs = Math.round(ECHO.bonus * Ec.order.length * mul), bm = Ec.order.length;
    pr.souls += bs; pr.marks += bm; Ec.souls += bs; Ec.marks += bm;
    game.toast(`EVERY ECHO FALLS: +${bs} Souls and +${bm} Raid Marks. This run: ${Ec.souls} Souls, ${Ec.marks} Marks`, '#ffd23f');
    echoRecord(game, w, Ec.order.length); w.leaveT = 4500; w.flash = { t: 0, dur: 1200, col: '#ffffff' };
  }
  game.save();
}
function echoRecord(game, w, felled) {
  const E = echoOf(game.profile), Ec = w.rift.echo, score = felled * echoMul(Ec.tw), ms = performance.now() - Ec.start;
  if (felled && (!E.best || score > E.best.score || (score === E.best.score && ms < E.best.ms))) { E.best = { score, n: felled, tw: [...Ec.tw], ms }; game.toast(`A new best in the Hall: ${felled} echoes ×${echoMul(Ec.tw).toFixed(2)}`, ECHO.col); }
}
{
  const base = raidTick;
  raidTick = (game, w, dt) => {
    const Rf = w.rift, Ec = Rf && Rf.echo; if (!Ec) return base(game, w, dt);
    if (Rf.failed || Ec.over) return;
    if (Ec.nextT != null) { Ec.nextT -= dt; if (Ec.nextT <= 0) { Ec.nextT = null; echoSpawn(game, w); } return; }
    if (Ec.tw.includes('swarm') && Rf.addT > 12000) Rf.addT = 12000;
    const m = w.raidBoss;
    if (!m || m.dead) { Rf.done = true; echoFelled(game, w); if (Ec.i >= Ec.order.length) Ec.over = true; return; }
    const E = Ec.order[Ec.i]; if (E && E.kind !== 'raid') { echoTickOwn(game, w, dt, E, m); return; }
    const had = Rf.done; base(game, w, dt); if (!had && Rf.done) { Rf.done = false; }
  };
  // falling ends the run: keep what it paid, and record how far it went
  const rr = raidReward;
  raidReward = (game, w, R) => (w.rift && w.rift.echo ? undefined : rr(game, w, R));
  const ov = drawRaidOverlay;
  drawRaidOverlay = (w, now) => {
    const Ec = w.rift && w.rift.echo; if (!Ec) return ov(w, now);
    // (an echo run's own banner: the echo's name, the enrage clock, in the Hall's pale blue)
    const Rf = w.rift, R = Ec.order[Math.min(Ec.i, Ec.order.length - 1)], secs = Math.max(0, Rf.t / 1000), rage = Rf.t <= 0 && !Rf.done && Ec.nextT == null && !Ec.over;
    ctx.save(); ctx.fillStyle = 'rgba(8,14,24,0.8)'; rrect(ctx, VW / 2 - 90, 8, 180, 34, 8); ctx.fill();
    ctx.strokeStyle = rage ? '#ff3a3a' : ECHO.col; ctx.lineWidth = 1.2; rrect(ctx, VW / 2 - 89.5, 8.5, 179, 33, 8); ctx.stroke(); ctx.restore();
    text(`ECHO · ${R.name.toUpperCase()}`, VW / 2, 16, ECHO.col, 7);
    text(Ec.over && Ec.i >= Ec.order.length ? 'ALL ECHOES FELLED' : Ec.nextT != null ? 'FELLED' : rage ? 'ENRAGED' : `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}`, VW / 2, 31, rage ? '#ff6a6a' : '#ffffff', Ec.over ? 10 : 13);
    ctx.fillStyle = 'rgba(8,14,20,0.8)'; rrect(ctx, VW / 2 - 90, 44, 180, 12, 4); ctx.fill();
    text(Ec.nextT != null ? `Next echo in ${Math.ceil(Ec.nextT / 1000)}…` : `ECHO ${Math.min(Ec.i + 1, Ec.order.length)} / ${Ec.order.length} · ${Ec.souls} Souls · ${Ec.marks} Marks`, VW / 2, 50.4, ECHO.col, 7);
  };
}
{
  const base = enterRaid;
  enterRaid = (game, R) => {
    base(game, R);
    const w = game.world; if (!w || !w.rift || !w.rift.raid) return;
    const pd = w.onPlayerDown;
    w.onPlayerDown = (...a) => { const Ec = w.rift.echo; if (Ec && !Ec.over) { Ec.over = true; echoRecord(game, w, Ec.i); game.toast(`The echoes fade. You felled ${Ec.i} of ${Ec.order.length}: ${Ec.souls} Souls and ${Ec.marks} Raid Marks kept`, ECHO.col); game.save(); } return pd(...a); };
  };
}

;
// ==== js/booksouls.js ====
'use strict';
// MONSTER BOOK SOULS (2026-11-26, end game with Souls; the user: "next"). The Monster Book (book.js) now pays Souls too, so every new
// monster you meet feeds Soul Awakening, Engraving and the Hall of Echoes:
//   each new page          +BKS.page Souls
//   every BKS.every pages  +BKS.bonus(n) Souls more (on top of the book's own coins and gold)
//   a whole zone's pages   +BKS.zone Souls (on top of the book's zone prize)
// Pages filled before this came in are paid once, by letter (mail.js; the gift carries Souls): BKS.key in pr.mailKeys.
const BKS = { page: 5, every: 10, bonus: n => 5 * n, zone: 500, key: 'bookSouls', col: '#6affc0' };
const bksOwed = (pages, zones) => pages * BKS.page + Array.from({ length: Math.floor(pages / BKS.every) }, (_, i) => BKS.bonus((i + 1) * BKS.every)).reduce((a, b) => a + b, 0) + zones * BKS.zone;
{
  const base = mbookKill;
  mbookKill = (game, sp, where) => {
    const pr = game.profile, first = pr && sp && SPECIES[sp] && !(pr.book || {})[sp], z0 = pr ? Object.keys(pr.bookZones || {}).length : 0;
    const r = base(game, sp, where); if (!first || !pr.book || !pr.book[sp]) return r;
    const n = Object.keys(pr.book).length, z1 = Object.keys(pr.bookZones || {}).length;
    let add = BKS.page; if (n % BKS.every === 0) add += BKS.bonus(n); if (z1 > z0) add += BKS.zone * (z1 - z0);
    pr.souls = (pr.souls || 0) + add;
    if (add > BKS.page) game.toast(`Monster Book: +${add} Souls (${pr.souls})`, BKS.col);
    return r;
  };
}
// the back pay: a letter once, for the pages already in the book
function bksBackPay(game) {
  const pr = game.profile; if (!pr || typeof sendMail !== 'function' || (pr.mailKeys || {})[BKS.key]) return;
  const pages = Object.keys(pr.book || {}).length, zones = Object.keys(pr.bookZones || {}).length, souls = bksOwed(pages, zones);
  if (!pages) { pr.mailKeys = pr.mailKeys || {}; pr.mailKeys[BKS.key] = 1; return; }
  sendMail(game, { key: BKS.key, from: 'the Monster Book', title: 'Your Monster Book pays in Souls now', gifts: { souls },
    text: `Every monster you meet is worth a little more now: ${BKS.page} Souls for each new page, more every ${BKS.every} pages and ${BKS.zone} for a whole zone. You have ${pages} pages already, so here are the Souls they would have paid.` });
}
{ const ok = collectionTick; collectionTick = game => { const r = ok(game); bksBackPay(game); return r; }; }

;
// ==== js/levelsell.js ====
'use strict';
// SELL A LEVEL CARD FOR SOULS (2026-11-26, the user: "these cards are 1 of a kind i want to give it the ability to grow
// infinitely on sell for souls of accumulated lvls worth"; they chose "reborn at LV 1"). A level card (hollowsoul.js, c.hl:
// the Goddesses, the Thank You card, Star, Moon, Twilight) still levels for ever. Now it can also be SOLD for Souls worth
// every kill it has gathered: LSELL.souls(L, k). It is not lost, because each one is one of a kind: it is REBORN at LV 1 in
// the same slot, keeping its stars, engraving and kind, and counts its rebirths (c.hl.reborn). Then it grows again.
// The card screen's Discard button becomes "Sell for N Souls" (or press X), and a second press within 4 s sells it. X on the
// card grid does the same.
const LSELL = { per: 5, minLv: 2, ask: 4000, col: '#6affc0' };
// every kill it took to reach level L (100 for LV 2, 200 more for LV 3 ..., capped at 500 a level: hollowsoul.js HSOUL.need) plus the
// kills toward the next, one Soul per LSELL.per (LIST2 decision 5, 2026-11-28: the same capped curve endgaterows.js uses)
const lsKills = (L, k) => (typeof hsoulTotal === 'function' ? hsoulTotal(L) : 50 * L * (L - 1)) + (k || 0);
LSELL.souls = (L, k) => Math.floor(lsKills(L, k) / LSELL.per);
const lsWorth = c => c && c.hl ? LSELL.souls(c.hl.lv || 1, c.hl.k) : 0;
const lsArmed = (m, c) => !!(m.lsAsk && m.lsAsk.uid === c.uid && performance.now() - m.lsAsk.at < LSELL.ask);
function lsSell(game, m, c) {
  const pr = game.profile, H = c.hl, L = H.lv || 1, n = lsWorth(c);
  if (L < LSELL.minLv) { game.toast(`${cardName(c)} must reach LV ${LSELL.minLv} before it can be sold for Souls`, '#c9c1a8'); return; }
  // J3: rank A and up asks once, in a clear panel (confirmask.js); YES arms the old ask and goes on
  if (!lsArmed(m, c) && typeof zAskRare === 'function' && zAskRare(c)) {
    zAsk({ title: 'SELL FOR SOULS?', name: `${cardName(c)} · LV ${L}`, nameCol: LSELL.col, lines: [`You get ${n} Souls. It is reborn at LV 1 and grows again.`, 'Its levels do not come back.'], yes: 'SELL', no: 'KEEP', col: LSELL.col,
      onYes: () => { m.lsAsk = { uid: c.uid, at: performance.now() }; lsSell(game, m, c); } });
    return;
  }
  if (!lsArmed(m, c)) { m.lsAsk = { uid: c.uid, at: performance.now() }; game.toast(`Sell ${cardName(c)} for ${n} Souls? It is reborn at LV 1 and grows again. Press again`, LSELL.col); return; }
  m.lsAsk = null;
  pr.souls = (pr.souls || 0) + n;
  H.reborn = (H.reborn || 0) + 1; H.soldSouls = (H.soldSouls || 0) + n; H.best = Math.max(H.best || 0, L);
  H.lv = 1; H.k = 0; c.tier = hsoulTier(1);
  if (game.refreshPlayer) game.refreshPlayer();
  m.lsFx = performance.now(); m.lsFxN = n;
  if (typeof cueNote === 'function' && !(typeof SET !== 'undefined' && SET.chimes === false) && SFX.audio) { const A = SFX.audio(); if (A) [784, 659, 523, 659, 784].forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.13, 0.04)); }
  game.toast(`${cardName(c)} is reborn at LV 1: +${n} Souls (${pr.souls}). Rebirth ${H.reborn}`, LSELL.col);
  game.save();
}
// ---- the card screen: Discard becomes Sell
{
  const base = cardPopupButtons;
  cardPopupButtons = (pr, c, m) => {
    const B = base(pr, c, m); if (!c || !c.hl || m.details) return B;
    const d = B.find(b => b.act === 'discard'); if (!d) return B;
    const n = lsWorth(c), ok = (c.hl.lv || 1) >= LSELL.minLv, armed = ok && lsArmed(m, c);
    Object.assign(d, { label: !ok ? `Sell (from LV ${LSELL.minLv})` : armed ? `Again: +${n} Souls` : `Sell for ${n} Souls`, act: 'lssell', col: LSELL.col, danger: false, armed, primary: armed, hint: 'X' });
    return B;
  };
}
{
  const base = updateCardPopup;
  updateCardPopup = (game, m) => {
    const st = m.open != null && cardStacks(game.profile)[m.open], c = st && st.c;
    if (c && c.hl && !m.details) {
      const b = cardPopupButtons(game.profile, c, m).find(x => x.act === 'lssell');
      if (b && (clicked(b.x, b.y, b.w, b.h) || hit('KeyX', 'Delete'))) { lsSell(game, m, c); m.confirm = null; return; }
    }
    return base(game, m);
  };
  const dp = drawCardPopup;
  drawCardPopup = (game, m, c, now) => {
    dp(game, m, c, now);
    if (!c || !c.hl) return;
    if (!m.details) {
      // (two lines in the empty space over the first heading)
      const H = c.hl, B = cardPopupButtons(game.profile, c, m), b = B.find(x => x.act === 'lssell'), hd = B.find(x => x.head);
      if (b && hd) {
        const s2 = H.reborn ? `Reborn ${H.reborn}x · best LV ${H.best} · ${H.soldSouls} Souls so far` : 'One of a kind: it is never lost';
        text('Sell: Souls for every kill, reborn at LV 1', POP.bx + POP.bw / 2, hd.y - 26, LSELL.col, 7);
        text(s2, POP.bx + POP.bw / 2, hd.y - 15, '#d8f4e8', 7);
      }
    }
    const t = m.lsFx ? now - m.lsFx : 1e9; if (t > 1400) return;
    // a soft ring folds in and a few green Souls rise from the card
    const k = t / 1400, cx = POP.x + POP.W / 2, cy = POP.y + POP.H * 0.45;
    ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = LSELL.col; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, 90 * (1 - k) + 10, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; if (typeof mailSoulIcon === 'function') mailSoulIcon(cx + Math.cos(a) * 26, cy + Math.sin(a) * 14 - k * 40, 4); }
    text(`+${m.lsFxN} Souls`, cx, cy - 30 - k * 20, LSELL.col, 9);
    ctx.restore();
  };
}
// ---- the card grid: X on a level card asks to sell it too (never the old gold sale, which threw the card away)
{
  const base = updateCardsTab;
  updateCardsTab = (game, m) => {
    const st = cardStacks(game.profile)[m.cur], c = st && st.c;
    if (c && c.hl && m.touched && m.fillSlot == null && hit('KeyX', 'Delete')) { pressed.delete('KeyX'); pressed.delete('Delete'); lsSell(game, m, c); m.confirm = null; }
    return base(game, m);
  };
}
// ---- the card's info line and the back of the card say so
{
  const base = hsoulInfo;
  hsoulInfo = c => `${base(c)} Sell it for Souls (${lsWorth(c)} now, worth every kill it gathered) and it is reborn at LV 1 to grow again${c.hl.reborn ? `; reborn ${c.hl.reborn} time${c.hl.reborn > 1 ? 's' : ''} so far, best LV ${c.hl.best}` : ''}.`;
}

;
// ==== js/soulframes.js ====
'use strict';
// SOUL FRAMES (2026-11-27, end game with Souls; the user picked from a mock-up: Soul Jade, Echo Frost and Engraved Violet,
// bought PER CARD). The approved card frames, recoloured (no new art): a card's frame (big and mini) can wear a colour bought
// for that card with Souls. A card keeps every colour bought for it (c.skinOwn) and wears one (c.skin); switching between
// owned colours or back to the normal look is free. The CARD BACK is not tied to one card (summons, the shrine, letters), so
// its colour is one choice for the whole game, bought once each in the same shop: pr.backOwn, pr.backSkin.
// The card screen gets FRAME (or K) beside Awaken and Engrave. The page previews the colour on the card as you move.
// Not for level cards (their pixel frames are their own). A card with a bought colour stands apart in your cards and is never
// a spare to melt.
const SKIN = { back: 1500, ask: 4000, col: '#6affc0', list: [
  { id: 'jade', name: 'Soul Jade', col: '#6affc0', cost: 800, f: 'sepia(0.7) hue-rotate(95deg) saturate(1.3)', b: 'hue-rotate(-75deg) saturate(1.1)' },
  { id: 'frost', name: 'Echo Frost', col: '#9fe8ff', cost: 800, f: 'sepia(0.7) hue-rotate(160deg) saturate(0.7) brightness(1.2)', b: 'saturate(0.45) brightness(1.3)' },
  { id: 'violet', name: 'Engraved Violet', col: '#c8a0ff', cost: 1200, f: 'sepia(0.7) hue-rotate(230deg) saturate(1.2)', b: 'hue-rotate(45deg) saturate(1.1)' },
] };
const skinOf = id => SKIN.list.find(s => s.id === id) || null;
const skinOk = c => !!(c && !c.hl && !c.fusion && SPECIES[c.sp]);

// ---- drawing: the frame images (and only them) take the colour's filter while that card is drawn
let SKIN_F = null, SKIN_PV = null;
const SKIN_IMGS = new Set();
function skinImgs() {
  if (!SKIN_IMGS.size) for (const n of ['common', 'rare', 'epic', 'legend']) { SKIN_IMGS.add(img(`assets/card_frame_${n}.png`)); SKIN_IMGS.add(img(`assets/mini_frame_${n}.png`)); }
  return SKIN_IMGS;
}
// (on the prototype: an own drawImage set on ctx was put back by something else)
{
  const P = CanvasRenderingContext2D.prototype, di = P.drawImage;
  P.drawImage = function (im, ...a) {
    if (SKIN_F && skinImgs().has(im)) { this.save(); this.filter = SKIN_F; const r = di.call(this, im, ...a); this.restore(); return r; }
    return di.call(this, im, ...a);
  };
}
function withSkin(c, fn) {
  const pv = SKIN_PV && c && SKIN_PV.uid === c.uid ? SKIN_PV : null, s = pv ? skinOf(pv.id) : c && skinOk(c) ? skinOf(c.skin) : null, prev = SKIN_F;
  SKIN_F = s ? s.f : null;
  try { return fn(); } finally { SKIN_F = prev; }
}
{ const b = drawCardFrameArt; drawCardFrameArt = (c, ...a) => withSkin(c, () => b(c, ...a)); }
{ const b = drawMiniFrameArt; drawMiniFrameArt = (c, ...a) => withSkin(c, () => b(c, ...a)); }
// the card back: the game-wide colour (or the one being previewed)
{
  const b = drawCardBack;
  drawCardBack = (...a) => {
    const pr = window.GAME && GAME.profile, id = SKIN_PV && SKIN_PV.back !== undefined ? SKIN_PV.back : pr && pr.backSkin, s = skinOf(id);
    if (!s) return b(...a);
    ctx.save(); ctx.filter = s.b; const r = b(...a); ctx.restore(); return r;
  };
}
// a card with a bought colour is never a spare (bigsummon.js MELT)
{ const base = soulSpares; soulSpares = pr => base(pr).filter(c => !c.skin && !(c.skinOwn && c.skinOwn.length)); }

// ---- the card screen: Awaken | Engrave | Frame
{
  const base = cardPopupButtons;
  cardPopupButtons = (pr, c, m) => {
    const B = base(pr, c, m); if (!skinOk(c) || m.details) return B;
    const a = B.find(b => b.act === 'awaken'), e = B.find(b => b.act === 'engrave'); if (!a || !e) return B;
    const W = e.x + e.w - a.x, w3 = (W - 8) / 3;
    a.w = w3; e.x = a.x + w3 + 4; e.w = w3; e.label = e.label.replace('…', '');
    B.push({ label: 'Frame', act: 'skin', col: (skinOf(c.skin) || SKIN).col, x: e.x + w3 + 4, y: a.y, w: w3, h: a.h, hint: 'K' });
    return B;
  };
}
// the card the colour goes on: the copy you use (deck, key, fusion), else the first
const skinTarget = (pr, st) => st.cards.find(x => inUse(pr, x)) || st.c;
function skinRows(pr, c) {
  const own = c.skinOwn || [], bown = pr.backOwn || [];
  return [
    { k: 'frame', id: null, name: 'Normal frame', right: !c.skin ? 'WEARING' : 'FREE', on: !c.skin },
    ...SKIN.list.map(s => ({ k: 'frame', id: s.id, s, name: s.name, right: c.skin === s.id ? 'WEARING' : own.includes(s.id) ? 'WEAR' : `${s.cost}✦`, on: c.skin === s.id, own: own.includes(s.id) })),
    { k: 'back', id: null, name: 'Normal back', right: !pr.backSkin ? 'ON' : 'FREE', on: !pr.backSkin },
    ...SKIN.list.map(s => ({ k: 'back', id: s.id, s, name: `${s.name} back`, right: pr.backSkin === s.id ? 'ON' : bown.includes(s.id) ? 'WEAR' : `${SKIN.back}✦`, on: pr.backSkin === s.id, own: bown.includes(s.id) })),
  ];
}
function skinAct(game, m, c, R) {
  const pr = game.profile, now = performance.now(), sure = m.skin.ask && m.skin.ask.row === m.skin.cur && now - m.skin.ask.at < SKIN.ask;
  const chime = notes => { if (typeof cueNote === 'function' && !(typeof SET !== 'undefined' && SET.chimes === false) && SFX.audio) { const A = SFX.audio(); if (A) notes.forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.01 + i * 0.15, 0.04)); } };
  const done = msg => { m.skin.ask = null; m.skin.fx = now; chime([659, 784]); game.toast(msg, (R.s || SKIN).col); const i = cardStacks(pr).findIndex(s => s.cards.includes(c)); m.open = i >= 0 ? i : null; game.save(); };
  // J3 (2026-11-27): on the page of a card of rank A and up, a purchase asks once in the confirm panel (confirmask.js zAsk);
  // below A, press twice as before. Switching between owned colours stays free and instant.
  const rare = typeof zAsk === 'function' && typeof zAskRare === 'function' && zAskRare(c);
  const panel = (title, lines, go) => { m.skin.ask = null; zAsk({ title, name: `${cardName(c)} (rank ${RANKS[c.tier]})`, nameCol: RANK_COL[c.tier] === 'rainbow' ? '#ffe9a8' : RANK_COL[c.tier], lines, yes: 'BUY', no: 'NOT NOW', col: R.s.col, onYes: go }); };
  if (R.on) { game.toast(R.k === 'back' ? 'Your card backs already wear this' : `${cardName(c)} already wears this`, '#c9c1a8'); return; }
  if (R.k === 'frame') {
    if (!R.id) { delete c.skin; return done(`${cardName(c)} wears its normal frame (its colours stay bought)`); }
    if (R.own) { c.skin = R.id; return done(`${cardName(c)} now wears ${R.s.name}`); }
    if ((pr.souls || 0) < R.s.cost) { game.toast(`${R.s.name} costs ${R.s.cost} Souls (you have ${pr.souls || 0})`, '#ff8a8a'); return; }
    const go = () => { pr.souls -= R.s.cost; c.skinOwn = [...(c.skinOwn || []), R.id]; c.skin = R.id; chime([523, 659, 784]); done(`${cardName(c)} now wears ${R.s.name}`); };
    if (rare) return panel('BUY THIS FRAME?', [`${R.s.name} for this card, ${R.s.cost} Souls (you have ${pr.souls || 0}).`, 'It stays bought for this card. Souls spent do not come back.'], go);
    if (!sure) { m.skin.ask = { row: m.skin.cur, at: now }; game.toast(`Buy ${R.s.name} for ${cardName(c)} for ${R.s.cost} Souls? Press again`, R.s.col); return; }
    return go();
  }
  if (!R.id) { delete pr.backSkin; return done('Your card backs are back to normal'); }
  if (R.own) { pr.backSkin = R.id; return done(`Every card back now wears ${R.s.name}`); }
  if ((pr.souls || 0) < SKIN.back) { game.toast(`A ${R.s.name} back costs ${SKIN.back} Souls (you have ${pr.souls || 0})`, '#ff8a8a'); return; }
  const go = () => { pr.souls -= SKIN.back; pr.backOwn = [...(pr.backOwn || []), R.id]; pr.backSkin = R.id; chime([523, 659, 784]); done(`Every card back now wears ${R.s.name}`); };
  if (rare) return panel('BUY THIS CARD BACK?', [`The ${R.s.name} back for every card, ${SKIN.back} Souls (you have ${pr.souls || 0}).`, 'It stays bought. Souls spent do not come back.'], go);
  if (!sure) { m.skin.ask = { row: m.skin.cur, at: now }; game.toast(`Buy the ${R.s.name} card back for ${SKIN.back} Souls? Every card back wears it. Press again`, R.s.col); return; }
  go();
}
const SKP = () => ({ x: POP.bx - 9, y: POP.y, w: POP.bw + 18, h: POP.ph });
const skinRowY = i => SKP().y + 40 + i * 17 + (i >= 4 ? 22 : 0);
function updateSkin(game, m, c) {
  const pr = game.profile, rows = skinRows(pr, c), S = m.skin, k = navInput(), P = SKP();
  if (k.back || hit('KeyK')) { m.skin = null; return; }
  if (k.u) S.cur = Math.max(0, S.cur - 1); if (k.d) S.cur = Math.min(rows.length - 1, S.cur + 1);
  let ok = k.ok;
  for (let i = 0; i < rows.length; i++) if (clicked(P.x + 8, skinRowY(i) - 7, P.w - 16, 15)) { if (S.cur === i) ok = true; S.cur = i; }
  if (mouse.click && !clicked(P.x, P.y, P.w, P.h) && !clicked(POP.x, POP.y, POP.W, POP.H)) { m.skin = null; return; }
  if (ok) skinAct(game, m, c, rows[S.cur]);
}
function drawSkin(game, m, c, now) {
  const pr = game.profile, rows = skinRows(pr, c), S = m.skin, P = SKP();
  popupPanel(P.x, P.y, P.w, P.h, SKIN.col, now);
  text('SOUL FRAMES', P.x + P.w / 2, P.y + 15, '#d8fff0', 8);
  text(`${cardName(c)}'s frame`, P.x + 12, P.y + 30, '#9aa4b8', 7, 'left');
  text('Card back (every card)', P.x + 12, skinRowY(4) - 14, '#9aa4b8', 7, 'left');
  rows.forEach((R, i) => {
    const y = skinRowY(i), sel = S.cur === i;
    ctx.fillStyle = sel ? 'rgba(106,255,192,0.18)' : 'rgba(0,0,0,0.25)'; rrect(ctx, P.x + 8, y - 7, P.w - 16, 14, 3); ctx.fill();
    if (sel) { ctx.strokeStyle = SKIN.col; ctx.lineWidth = 0.8; rrect(ctx, P.x + 8.4, y - 6.6, P.w - 16.8, 13.2, 3); ctx.stroke(); }
    if (R.s) { ctx.fillStyle = R.s.col; ctx.beginPath(); ctx.arc(P.x + 15, y + 0.4, 2.6, 0, Math.PI * 2); ctx.fill(); }
    text(R.name, P.x + (R.s ? 21 : 12), y + 0.4, '#f0e8d4', 7, 'left');
    const buy = /✦$/.test(R.right), cost = R.k === 'back' ? SKIN.back : R.s && R.s.cost;
    text(R.right, P.x + P.w - 12, y + 0.4, R.on ? '#ffd23f' : buy ? ((pr.souls || 0) >= cost ? '#6affc0' : '#ff8a8a') : '#d8d0c0', 7, 'right');
  });
  text('Bought colours stay: switching is free', P.x + P.w / 2, P.y + P.h - 24, '#bcae94', 7);
  text(`${pr.souls || 0} Souls · Esc back`, P.x + P.w / 2, P.y + P.h - 12, '#9a917c', 7);
  const t = S.fx ? now - S.fx : 1e9;
  if (t < 900) { const k = t / 900, cx = POP.x + POP.W / 2, cy = POP.y + POP.H * 0.45; ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = SKIN.col; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(cx, cy, 18 + k * 60, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
}
{
  const base = updateCardPopup;
  updateCardPopup = (game, m) => {
    const pr = game.profile, st = m.open != null && cardStacks(pr)[m.open], c0 = st && st.c, c = st && skinOk(c0) ? skinTarget(pr, st) : null;
    if (m.skin && c) { if (hit('Escape')) { m.skin = null; return; } updateSkin(game, m, c); return; }
    m.skin = null;
    if (c && !m.details && !m.engr) {
      const b = cardPopupButtons(pr, c0, m).find(x => x.act === 'skin');
      if (b && (clicked(b.x, b.y, b.w, b.h) || hit('KeyK'))) { m.skin = { cur: Math.max(0, skinRows(pr, c).findIndex(R => R.on && R.k === 'frame')), fx: 0 }; return; }
    }
    return base(game, m);
  };
  const dp = drawCardPopup;
  drawCardPopup = (game, m, c0, now) => {
    const pr = game.profile, st = m.skin && cardStacks(pr)[m.open];
    if (!m.skin || !st || !skinOk(c0)) return dp(game, m, c0, now);
    const c = skinTarget(pr, st), R = skinRows(pr, c)[m.skin.cur];
    ctx.fillStyle = 'rgba(8,4,14,0.86)'; ctx.fillRect(0, 0, VW, VH);
    // the preview: the frame row's colour on the card, or the back row's colour on a card back
    if (R && R.k === 'back') { SKIN_PV = { back: R.id }; const bw = POP.W * 0.8, bh = bw * 1.45; drawCardBack(POP.x + (POP.W - bw) / 2, POP.y + (POP.H - bh) / 2, bw, bh, now, { glow: SKIN.col, blur: 8 }); }
    else { SKIN_PV = R ? { uid: c.uid, id: R.id } : null; drawCardFront(c, POP.x, POP.y, POP.W, POP.H, now, { detail: true, sel: true }); }
    SKIN_PV = null;
    drawSkin(game, m, c, now);
  };
}

;
// ==== js/levelcards.js ====
'use strict';
// THE LEVEL CARDS TAB (2026-11-27). Level cards (hollowsoul.js, c.hl) are not in the CARDS grid: they have their own page of
// the inventory book, the ∞ LEVEL tab beside CARDS. THE SHOWCASE STAGE (the user: "the layout of the menu looks sad and flat";
// of three mock-ups they first took B, the circle of light, then "let's go with option A"): both pages become one dark stage.
// The chosen card stands big in the middle on a pedestal under a spotlight, with slow rays behind it; every other level card
// there is lies in a hand along the bottom (found ones as cards with their level, the rest as card backs with ?). Its level
// medallion and numbers run down the left, its buttons down the right: the level slot (Enter), sell for Souls (X twice:
// levelsell.js), turn the card (B or a tap on it), and the Goddess's Heart button. Arrows step through the cards; a tap on a
// card in the hand brings it up.
// heart.js hooks these by name: lvcRows, lvcButtons (act 'on'/'off'), updateLevelCards, drawLevelCards, levelCardsMenu.
// A9 (2026-11-27): its own words on this page come through the named word slot LVC_WORDS (lvcWord, below), not by matching
// the drawn strings: change a line here freely.
const LVC = { col: '#c9a8ff', S: { x: PAGE_L.x, y: PAGE_L.y, w: PAGE_R.x + PAGE_R.w - PAGE_L.x, h: PAGE_L.h }, sw: 38, sh: 54, spread: 200 };
LVC.cx = LVC.S.x + LVC.S.w / 2;
// A9: the word slot. LVC_WORDS.hook(key, c, d) may return a changed copy of d ({ s, col, ... }) for card c, or nothing to keep
// it. Keys: 'handLv' (a hand card's LV label), 'slotVal' (the SLOT plate's value; d.slot: in the level slot), 'grows' (the
// line under the plates), 'hint' (the bottom key line: d.enter, what Enter does), 'power' (the POWER plate: d.icon, d.label, d.val). heart.js fills it.
const LVC_WORDS = { hook: null };
function lvcWord(key, c, d) {
  if (typeof LVC_WORDS.hook !== 'function') return d;
  try { const r = LVC_WORDS.hook(key, c, d); return r ? Object.assign({}, d, r) : d; } catch (e) { return d; }
}
const lvcHint = enter => `←→↑↓: choose · Enter: ${enter} · X×2: sell for Souls · B: turn the card   ·   Tab / [ ]: page   ·   Esc: close`;
// THE DISPLAY CABINET (2026-12-03, the user: choosing level cards "doesn't feel right"; of four ideas they took the cabinet,
// "keep the aesthetic", mock-ups tools/art/levelcab/mockups/). Every level card stands in its own glass case, five to a shelf,
// two shelves (more shelves scroll); the chosen case lifts its card, unfound ones are dark silhouettes. On the right: the
// chosen card big, its level medallion and plates, its buttons, and the LEVEL SLOT well below showing what is in the slot;
// equipping flies the card out of its case into the well.
LVC.cab = { x: LVC.S.x + 8, y: LVC.S.y + 8, cols: 5, shelves: 2, cw: 56, ch: 92, gx: 6, gy: 10 };
LVC.cab.w = LVC.cab.cols * LVC.cab.cw + (LVC.cab.cols - 1) * LVC.cab.gx + 24;
LVC.cab.h = LVC.cab.shelves * LVC.cab.ch + (LVC.cab.shelves - 1) * LVC.cab.gy + 40;
LVC.rx = LVC.cab.x + LVC.cab.w + 10; LVC.rw = LVC.S.x + LVC.S.w - 8 - LVC.rx;
// the chosen card, big, at the top of the right side (its plates beside it), and the slot well at the bottom
LVC.card = { x: LVC.rx + 4, y: LVC.S.y + 26, w: 92, h: 138 };
LVC.cx = LVC.card.x + LVC.card.w / 2; LVC.cy = LVC.card.y + LVC.card.h / 2;
LVC.plates = { x: LVC.card.x + LVC.card.w + 8, w: LVC.rx + LVC.rw - (LVC.card.x + LVC.card.w + 8) };
LVC.btnY = LVC.card.y + LVC.card.h + 16;
LVC.well = { x: LVC.rx, y: LVC.S.y + 224, w: LVC.rw, h: 40 };
LVC.back = { x: LVC.S.x + LVC.S.w / 2 - 80, y: LVC.S.y + 6, w: 160, h: 242 };   // turned over, bigger, over the stage
LVC.left = { x: LVC.plates.x, w: LVC.plates.w }; LVC.right = { x: LVC.rx, w: LVC.rw };
// (LVC.P was the old full-screen page's frame; kept only so code that still reads LVC.P.y does not break. Use lvcLabelY.)
LVC.P = { x: 0, y: -10000, w: 0, h: 0 };
// THE GODDESS'S HEART BUTTON (the user: "still don't see a menu to take you to the Goddess's Heart"): under the buttons once
// you own the Heart (heart.js)
function lvcHeartBtn(pr) {
  if (typeof heartMenu !== 'function' || typeof HEART === 'undefined') return null;
  const c = lvcOwned(pr).find(x => hsTheme(x) === 'heart'); if (!c) return null;
  return { c, x: LVC.rx, y: LVC.btnY + 24, w: LVC.rw, h: 18 };
}
const lvcBackShown = c => !!(c && HS_VIEW && HS_VIEW.uid === c.uid && HS_VIEW.back);
const lvcOwned = pr => (pr.cards || []).filter(c => c && c.hl);
function lvcRows(pr) {
  const own = lvcOwned(pr), seen = new Set();
  const rows = Object.keys(HS_NAMES).map(th => { const c = own.find(x => hsTheme(x) === th); if (c) seen.add(c); return { th, c }; });
  for (const c of own) if (!seen.has(c)) rows.push({ th: hsTheme(c), c });
  return rows;
}
// the first shelf shown (more than two shelves of cards: the cabinet scrolls a shelf at a time to keep the chosen case in view)
function lvcTop(m, n) {
  const B = LVC.cab, last = Math.max(0, Math.ceil(n / B.cols) - B.shelves), sh = Math.floor((m.cur || 0) / B.cols);
  let t = m.cabTop || 0; if (sh < t) t = sh; if (sh >= t + B.shelves) t = sh - B.shelves + 1;
  return (m.cabTop = Math.max(0, Math.min(last, t)));
}
// a card's glass case in the cabinet (null when its shelf is scrolled out of view); px / py its middle
function lvcCell(i) {
  const B = LVC.cab, M = window.GAME && GAME.menu, top = M && M.tab === 'level' ? (M.cabTop || 0) : 0;
  const col = i % B.cols, sh = Math.floor(i / B.cols) - top; if (sh < 0 || sh >= B.shelves) return null;
  const x = B.x + 12 + col * (B.cw + B.gx), y = B.y + 26 + sh * (B.ch + B.gy);
  return { x, y, w: B.cw, h: B.ch, px: x + B.cw / 2, py: y + (B.ch - 14) / 2 };
}
// the card standing in a case (a little lifted when chosen)
const lvcCaseCard = (C, on) => ({ x: C.x + (C.w - 44) / 2, y: C.y + 6 - (on ? 4 : 0), w: 44, h: 62 });
// the page, opened on the first card you have (heart.js sets .cur after)
function levelCardsMenu() { const pr = window.GAME && GAME.profile, rows = pr ? lvcRows(pr) : [], I = inventoryMenu(); I.tab = 'level'; I.cur = Math.max(0, rows.findIndex(r => r.c)); I.touched = true; return I; }
// the buttons down the right of the stage: the level slot, sell, turn the card
function lvcButtons(pr, c, m) {
  // (the cabinet: three side by side under the chosen card)
  const bw = (LVC.rw - 8) / 3, y = LVC.btnY, at = i => LVC.rx + i * (bw + 4), B = [];
  if (!c) return B;
  const on = pr.lvSlot === c.uid, n = lsWorth(c), ok = (c.hl.lv || 1) >= LSELL.minLv, armed = ok && lsArmed(m, c);
  B.push({ label: on ? 'Take out' : 'Equip', act: on ? 'off' : 'on', col: on ? '#ffb88a' : LV.col, primary: !on, hint: 'Enter', x: at(0), y, w: bw, h: 18 });
  B.push({ label: !ok ? `Sell: LV ${LSELL.minLv}+` : armed ? `Again: +${n}` : `Sell: ${n}`, act: 'sell', col: LSELL.col, armed, primary: armed, hint: 'X', x: at(1), y, w: bw, h: 18 });
  B.push({ label: HS_VIEW && HS_VIEW.uid === c.uid && HS_VIEW.back ? 'Turn back' : 'Turn', act: 'flip', col: '#ffe9a8', hint: 'B', x: at(2), y, w: bw, h: 18 });
  return B;
}
// I2 (batch 5, 2026-11-27): the Soul Altar's path to a level card (altar.js soulAltarPaths), shown here for a card not yet
// yours, and a button to the Altar itself (its forge and every card's letter) that comes back here on Esc
function lvcPath(pr, th) {
  if (typeof soulAltarPaths !== 'function') return null;
  try { return soulAltarPaths(pr)[th] || null; } catch (e) { return null; }
}
function lvcAltarBtn(R) {
  if (typeof soulAltarMenu !== 'function' || typeof SALT !== 'object' || !SALT.order.includes(R.th)) return null;
  return { label: 'Soul Altar: its path', act: 'altar', col: '#d8c8ff', primary: true, hint: 'Enter', x: LVC.rx, y: LVC.btnY, w: LVC.rw, h: 18 };
}
function lvcOpenAltar(game, m, th) {
  const A = soulAltarMenu(); A.cur = Math.max(0, SALT.order.indexOf(th));
  const L = levelCardsMenu(); L.cur = m.cur; L.backTab = m.backTab; L.zBack = m.zBack; A.back = L;
  HS_VIEW = null; game.closeMenu(); game.openMenu(A);
}
function lvcFlip(c) {
  const back = !(HS_VIEW && HS_VIEW.uid === c.uid && HS_VIEW.back);
  HS_VIEW = { uid: c.uid, back, t: performance.now() }; if (typeof SFX !== 'undefined' && SFX.click) SFX.click();
}
// input on the tab (the book's own keys, Tab / Esc / the tabs, are handled before this by updateInventory)
function updateLevelCards(game, m) {
  if (m.type === 'lvcards') { const L = levelCardsMenu(); L.cur = m.cur || L.cur; game.closeMenu(); game.openMenu(L); return; }   // (an older way in: the full-screen page is gone)
  const pr = game.profile, rows = lvcRows(pr), n = rows.length, k = navInput(), n0 = m.cur;
  m.cur = clamp(m.cur || 0, 0, n - 1);
  // (the cabinet: left / right along the shelves, up / down a shelf)
  const cols = LVC.cab.cols;
  if (k.l) m.cur = (m.cur + n - 1) % n; if (k.r) m.cur = (m.cur + 1) % n;
  if (k.u && m.cur - cols >= 0) m.cur -= cols; if (k.d) m.cur = Math.min(n - 1, m.cur + cols);
  lvcTop(m, n);
  // the Goddess's Heart button: straight to her screen (set in her slot first, as heart.js does)
  const HB = lvcHeartBtn(pr);
  if (HB && !lvcBackShown(rows[m.cur] && rows[m.cur].c) && clicked(HB.x, HB.y, HB.w, HB.h)) {
    if (pr.heartSlot !== HB.c.uid) heartSet(game, HB.c);
    const H = heartMenu(); H.from = 'lvcards'; H.lvCur = m.cur; H.backTab = m.backTab; H.zBack = m.zBack; HS_VIEW = null; game.closeMenu(); game.openMenu(H); return;
  }
  // a tap on a case chooses it; a second tap on the chosen case puts its card in the level slot (taking it out stays on the
  // button and Enter, so a careless double tap never takes it back out)
  let again = false;
  if (!lvcBackShown(rows[m.cur] && rows[m.cur].c)) {
    let pick = -1;
    rows.forEach((r, i) => { const C = lvcCell(i); if (C && clicked(C.x - 2, C.y - 2, C.w + 4, C.h + 2)) pick = i; });
    if (pick >= 0 && pick !== m.cur) m.cur = pick; else if (pick >= 0) again = true;
  }
  if (m.cur !== n0) { m.lsAsk = null; HS_VIEW = null; lvcTop(m, n); return; }
  const c = rows[m.cur] && rows[m.cur].c;
  if (again && c && !(c.hl && c.hl.theme === 'heart')) { m.lsAsk = null; if (pr.lvSlot !== c.uid) lvcOn(game, m, c); return; }
  if (!c) { const AB = rows[m.cur] && lvcAltarBtn(rows[m.cur]); if (AB && (k.ok || clicked(AB.x, AB.y, AB.w, AB.h))) lvcOpenAltar(game, m, rows[m.cur].th); return; }   // I2
  let act = null;
  // (turned over, the card fills the middle of the stage: a tap on it turns it back, and the buttons are hidden)
  if (lvcBackShown(c)) { const KB = LVC.back; if (clicked(KB.x, KB.y, KB.w, KB.h)) act = 'flip'; }
  else { for (const b of lvcButtons(pr, c, m)) if (clicked(b.x, b.y, b.w, b.h)) act = b.act; const K = LVC.card; if (!act && clicked(K.x, K.y, K.w, K.h)) act = 'flip'; }
  if (!act) { if (k.ok) act = pr.lvSlot === c.uid ? 'off' : 'on'; else if (hit('KeyX', 'Delete')) act = 'sell'; else if (hit('KeyB')) act = 'flip'; }
  if (act !== 'sell' && act) m.lsAsk = null;
  if (act === 'on') lvcOn(game, m, c);
  else if (act === 'off') lvcOff(game, c);
  else if (act === 'sell') lsSell(game, m, c);
  else if (act === 'flip') lvcFlip(c);
}
// into the level slot: the card flies out of its case into the LEVEL SLOT well (LVC.fly, drawn by drawLevelCards)
function lvcOn(game, m, c) {
  if (!lvEquip(game, c.uid)) return;
  const rows = lvcRows(game.profile), i = rows.findIndex(r => r.c === c), C = i >= 0 ? lvcCell(i) : null;
  LVC.fly = { c, t0: performance.now(), from: C ? lvcCaseCard(C, true) : { ...LVC.card } };
}
function lvcOff(game, c) {
  const pr = game.profile; pr.deck = pr.deck.filter(u => u !== c.uid); pr.lvSlot = null; LVC.fly = null;
  game.toast(`${cardName(c)} taken out of the level slot`, '#c9c1a8'); if (game.refreshPlayer) game.refreshPlayer(); game.save();
}
// DEPTH (2026-11-27, the user: "the menu seems flat"; built from the mock-up they asked for): the numbers sit in a framed,
// sunken panel with small headings, the big card stands on a little wooden stand with a soft glow behind it, and each card of
// the collection sits in its own sunken slot. Still, nothing moves.
function lvcInset(x, y, w, h, r = 5) {
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(10,6,4,0.62)'); g.addColorStop(1, 'rgba(30,20,12,0.45)');
  ctx.fillStyle = g; rrect(ctx, x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,190,100,0.16)'; ctx.beginPath(); ctx.moveTo(x + r, y + h - 0.5); ctx.lineTo(x + w - r, y + h - 0.5); ctx.stroke();
}
// MAGIC-TECHNOLOGY LOOK (2026-11-27, the user: "menu seems flat still"; plan approved with BUILD IT through the home pedestal
// session, in the Goddess's Heart screen's style): an etched circuit with a few sparks and a faint rune-hex lattice behind
// the collection, cards in lit sockets glowing in their own frame colour (the chosen one lifts, with HUD corner brackets),
// the big card on a glowing pedestal with slow faint light rays, the level on a medallion, the other numbers on engraved
// plates with icons, and raised metal buttons. Calm and dim; the cards themselves stay still.
const LVC_INK = {};
// a card's glow colour: read once from its frame picture (heart.js hsFrameInk), else its palette (hsInk)
function lvcInk(c) {
  const th = hsTheme(c); if (LVC_INK[th]) return LVC_INK[th];
  let k = null; try { k = typeof hsFrameInk === 'function' ? hsFrameInk(hsFrameMini(c)) : null; } catch (e) {}
  if (k && k.mid) return (LVC_INK[th] = k.mid);
  return hsInk(c).mid;
}
// the circuit behind the collection: hair-thin right-angled traces with pads, made once from a fixed seed
let LVC_TRACES = null;
function lvcTraces() {
  if (LVC_TRACES) return LVC_TRACES;
  const r = seededRng(4242), P = PAGE_R, out = [];
  for (let n = 0; n < 9; n++) {
    let x = P.x + 8 + r() * (P.w - 16), y = P.y + 30 + r() * (P.h - 40); const pts = [[x, y]];
    for (let k = 0; k < 4; k++) { if (k % 2 === 0) x = Math.max(P.x + 6, Math.min(P.x + P.w - 6, x + (r() - 0.5) * 140)); else y = Math.max(P.y + 26, Math.min(P.y + P.h - 6, y + (r() - 0.5) * 110)); pts.push([Math.round(x) + 0.5, Math.round(y) + 0.5]); }
    out.push(pts);
  }
  return (LVC_TRACES = out);
}
// C9 (2026-11-27): lvcBackdrop() removed here, it was never called.
// HUD corner brackets round a box
function lvcBrackets(x, y, w, h, col, n = 6) {
  ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.beginPath();
  for (const [cx, cy, dx, dy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { ctx.moveTo(cx + dx * n, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * n); }
  ctx.stroke();
}
// a raised metal button: the book's button with a drop under it and a bevel over it
// THE THIN-LINE LOOK (the user: "the UI on left and right doesn't match the magic technology look"; from the mock-up they
// approved): dark see-through panels with a thin violet outline and HUD corner brackets, no wood, no gold, no glow
const LVC_V = '#c9a8ff', LVC_VL = '#e6d8ff', LVC_VD = '#b8a8d8';
function lvcFrame(x, y, w, h, bright) {
  ctx.fillStyle = 'rgba(10,6,20,0.72)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = hexA(LVC_V, bright ? 0.95 : 0.45); ctx.lineWidth = bright ? 1 : 0.7; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  lvcBrackets(x - 1.5, y - 1.5, w + 3, h + 3, hexA(LVC_V, 0.95), 5);
}
// a button: the frame (brighter when it is the main one or under the mouse), its colour as a thin line along the bottom, the
// label centred, and its key on a small tag over the top-right corner
function lvcButton(b, now) {
  const hov = mouse.x >= b.x && mouse.x < b.x + b.w && mouse.y >= b.y && mouse.y < b.y + b.h, main = b.primary || hov;
  lvcFrame(b.x, b.y, b.w, b.h, main);
  ctx.fillStyle = b.armed ? '#ff8a8a' : (b.col || LVC_V); ctx.fillRect(b.x + 6, b.y + b.h - 2.5, b.w - 12, 1);
  text(b.label, b.x + b.w / 2, b.y + b.h / 2 + 0.5, main ? '#ffffff' : LVC_VL, typeof fitSize === 'function' ? fitSize(b.label, b.w - 10, 7.5) : 7.5);
  if (b.hint) {
    const kw = textW(b.hint, 6.5) + 6, kx = b.x + b.w - kw - 2, ky = b.y - 5;
    ctx.fillStyle = 'rgba(10,6,20,0.95)'; ctx.fillRect(kx, ky, kw, 9); ctx.strokeStyle = hexA(LVC_V, 0.8); ctx.lineWidth = 0.6; ctx.strokeRect(kx + 0.3, ky + 0.3, kw - 0.6, 8.4);
    text(b.hint, kx + kw / 2, ky + 4.7, LVC_VL, 6.5);
  }
}
// an engraved plate: a recessed strip with a bevel, an icon and a value
function lvcPlate(x, y, w, h, icon, label, val, col) {
  lvcFrame(x, y, w, h, false);
  const b = h - 8, bx = x + 4, by = y + 4, dim = col === '#9a917c';
  ctx.strokeStyle = hexA(LVC_V, 0.7); ctx.lineWidth = 0.7; ctx.strokeRect(bx + 0.5, by + 0.5, b - 1, b - 1);
  lvcIcon(icon, bx + b / 2, by + b / 2, dim ? LVC_VD : col);
  const tx = bx + b + (x + w - (bx + b)) / 2, tw = x + w - (bx + b) - 6;
  text(label, tx, y + 7, LVC_VD, typeof fitSize === 'function' ? fitSize(label, tw, 6) : 6);
  text(val, tx, y + h - 7, dim ? '#cfc4e4' : col, typeof fitSize === 'function' ? fitSize(val, tw, 7) : 7);
}
// the plates' icons, drawn as shapes so they sit exactly in the middle of their box (font glyphs sat a little off)
function lvcIcon(k, x, y, col) {
  if (typeof k === 'function') return k(x, y);
  k = { '⚔': 'kills', '✦': 'power', '◆': 'slot' }[k] || k;   // (the old glyphs, as heart.js still passes them, get the drawn shapes too)
  ctx.save(); ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
  if (k === 'kills') {   // two crossed swords
    for (const s2 of [1, -1]) { ctx.beginPath(); ctx.moveTo(x - 4 * s2, y - 4); ctx.lineTo(x + 4 * s2, y + 4); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + 2 * s2, y + 4.5); ctx.lineTo(x + 4.5 * s2, y + 2); ctx.stroke(); }
  } else if (k === 'power') {   // a four-point star
    ctx.beginPath(); for (let a = 0; a < 8; a++) { const r = a % 2 ? 1.6 : 5, an = -Math.PI / 2 + a * Math.PI / 4; ctx[a ? 'lineTo' : 'moveTo'](x + Math.cos(an) * r, y + Math.sin(an) * r); } ctx.closePath(); ctx.fill();
  } else if (k === 'slot') {   // a diamond
    ctx.beginPath(); ctx.moveTo(x, y - 4.5); ctx.lineTo(x + 4, y); ctx.lineTo(x, y + 4.5); ctx.lineTo(x - 4, y); ctx.closePath(); ctx.fill();
  } else text(String(k), x, y + 0.4, col, 8);
  ctx.restore();
}
// the stage: one dark field over both pages, a faint rune-hex lattice, slow faint rays behind the middle
function lvcStage(now) {
  const S = LVC.S, g = ctx.createRadialGradient(LVC.cx, LVC.cy, 20, LVC.cx, LVC.cy, S.w * 0.62); g.addColorStop(0, '#1e1430'); g.addColorStop(1, '#07040c');
  ctx.fillStyle = g; rrect(ctx, S.x, S.y, S.w, S.h, 6); ctx.fill();
  ctx.strokeStyle = hexA(LVC.col, 0.35); ctx.lineWidth = 1; rrect(ctx, S.x + 0.5, S.y + 0.5, S.w - 1, S.h - 1, 6); ctx.stroke();
  ctx.save(); ctx.beginPath(); ctx.rect(S.x + 2, S.y + 2, S.w - 4, S.h - 4); ctx.clip();
  // B16 (2026-11-27): the still lattice is drawn once to its own canvas and stamped; each cell's outline is a ready-made path, and
  // only the cells in the moving bright ring are stroked each frame (it was ~300 hexes built and stroked twice every frame)
  const L = lvcLattice(), wave = now / 70;
  if (L.pic) ctx.drawImage(L.pic, S.x, S.y, S.w, S.h);
  else { ctx.strokeStyle = hexA(LVC.col, 0.07); ctx.lineWidth = 0.6; for (const c of L.cells) ctx.stroke(c.path); }
  ctx.lineWidth = 0.9;
  for (const c of L.cells) {
    const ph = ((c.d - wave) % 110 + 110) % 110, band = Math.max(0, 1 - Math.abs(ph - 55) / 30);
    if (band > 0) { ctx.strokeStyle = `hsla(${c.hue},90%,72%,${0.08 + band * 0.4})`; ctx.stroke(c.path); }
  }
  ctx.restore();
}
// B16: the stage's hex cells (centre distance, hue, outline path) and the faint lattice drawn once at the screen's resolution;
// made again only if the stage, the resolution or the (book-tinted) lattice colour changes
let LVC_LATTICE = null;
function lvcLattice() {
  const S = LVC.S, k = typeof RES === 'number' && RES > 0 ? RES : 1, base = hexA(LVC.col, 0.07);
  const col = typeof BT !== 'undefined' && BT.on && typeof btMap === 'function' ? btMap(base) : base;
  const key = [S.x, S.y, S.w, S.h, LVC.cx, LVC.cy, k, col].join('|');
  if (LVC_LATTICE && LVC_LATTICE.key === key) return LVC_LATTICE;
  const R = 11, hw = R * Math.sqrt(3), cells = [];
  let pic = null, g = null;
  try { pic = document.createElement('canvas'); pic.width = Math.max(1, Math.ceil(S.w * k)); pic.height = Math.max(1, Math.ceil(S.h * k)); g = pic.getContext('2d'); } catch (e) { pic = null; }
  if (g) { g.setTransform(pic.width / S.w, 0, 0, pic.height / S.h, -S.x * pic.width / S.w, -S.y * pic.height / S.h); g.strokeStyle = col; g.lineWidth = 0.6; } else pic = null;
  for (let row = 0, y = S.y; y < S.y + S.h + R; row++, y += R * 1.5) for (let x = S.x + (row % 2 ? hw / 2 : 0); x < S.x + S.w + hw; x += hw) {
    const d = Math.hypot(x - LVC.cx, y - LVC.cy), path = new Path2D();
    for (let a = 0; a < 6; a++) { const an = Math.PI / 6 + a * Math.PI / 3; path[a ? 'lineTo' : 'moveTo'](x + Math.cos(an) * R, y + Math.sin(an) * R); }
    path.closePath();
    if (g) g.stroke(path);
    cells.push({ d, hue: (190 + d * 0.4) % 360, path });
  }
  return (LVC_LATTICE = { key, pic, cells });
}
function lvcMedal(x, y, L, ink) {
  const R = 21;
  ctx.fillStyle = 'rgba(10,6,20,0.85)'; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = hexA(LVC_V, 0.95); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = hexA(LVC_V, 0.45); ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(x, y, R - 4, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, r2 = i % 6 ? R - 1.6 : R - 3; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * R, y + Math.sin(a) * R); ctx.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2); ctx.stroke(); }
  text('LEVEL', x, y - 6.5, LVC_VD, 5.5); text(String(L), x, y + 4, '#ffffff', L >= 100 ? 9 : L >= 10 ? 11 : 12);
}
// the whole tab: the cabinet on the left, the chosen card and its slot on the right
function drawLevelCards(game, m, now) {
  const pr = game.profile, rows = lvcRows(pr), R = rows[m.cur], c = R && R.c, found = rows.filter(r => r.c).length, S = LVC.S, ink = c ? lvcInk(c) : LVC.col;
  lvcStage(now);
  if (c && lvcBackShown(c)) {
    // turned over: its powers, big enough to read, in the middle of the stage
    const KB = LVC.back; drawCardFront(c, KB.x, KB.y, KB.w, KB.h, now, { detail: true });
    text('Tap the card or press B to turn it back', S.x + S.w / 2, S.y + S.h - 8, '#d8c8f0', 7);
    { const W = lvcWord('hint', c, { enter: 'level slot', col: '#c9c1a8' }); text(lvcHint(W.enter), VW / 2, 350, W.col, 7); }
    return;
  }
  lvcCabinet(pr, rows, m, now, found);
  // ---- the right side
  const RX = LVC.rx, RW = LVC.rw, K = LVC.card, P0 = !c && R ? lvcPath(pr, R.th) : null;
  goldTitle(c ? (HS_NAMES[R.th] || cardName(c)) : P0 && P0.open && R ? (HS_NAMES[R.th] || 'Not found yet') : 'Not found yet', RX + RW / 2, S.y + 12, 11, now);
  const fly = LVC.fly && now - LVC.fly.t0 < LVC.flyMs ? LVC.fly : null;
  if (c) {
    // (drawn at the size its words were laid out for, then shrunk as one picture: words never go below their readable size)
    { const FW = 124, FH = 186; ctx.save(); ctx.translate(K.x, K.y); ctx.scale(K.w / FW, K.h / FH); drawCardFront(c, 0, 0, FW, FH, now, { detail: true }); ctx.restore(); }
    const H = c.hl, L = H.lv || 1, slot = pr.lvSlot === c.uid, PX = LVC.plates.x, PW = LVC.plates.w;
    lvcMedal(PX + PW / 2, K.y + 21, L, ink);
    lvcPlate(PX, K.y + 46, PW, 22, 'kills', `KILLS TO LV ${L + 1}`, `${H.k || 0} / ${HSOUL.need(L)}`, '#f0e8d4');
    { const bx = PX + 24, bw = PW - 28, bar = Math.min(1, (H.k || 0) / HSOUL.need(L)); ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, bx, K.y + 66, bw, 2, 1); ctx.fill(); ctx.fillStyle = LVC_V; rrect(ctx, bx, K.y + 66, Math.max(2, bw * bar), 2, 1); ctx.fill(); }
    { const W = lvcWord('power', c, { icon: 'power', label: 'POWER', val: `x${hsoulPow(L).toFixed(2)}`, col: '#d8c8f0' }); lvcPlate(PX, K.y + 72, PW, 22, W.icon, W.label, W.val, W.col); }
    { const W = lvcWord('slotVal', c, { s: slot ? 'IN THE SLOT' : 'not equipped', col: slot ? '#ffd23f' : '#9a917c', slot }); lvcPlate(PX, K.y + 98, PW, 22, 'slot', 'SLOT', W.s, W.col); }
    lvcPlate(PX, K.y + 124, PW, 22, (x, y) => hsInfinity(x, y, 3.4, 0.9, '#7fe8ff'), H.reborn ? `REBORN · ${H.soldSouls}` : 'REBORN', H.reborn ? `${H.reborn}x · best ${H.best}` : 'not yet', H.reborn ? '#6affc0' : '#9a917c');
    for (const b of lvcButtons(pr, c, m)) lvcButton(b, now);
  } else if (K) {
    // not found yet: a dark silhouette, and the Soul Altar's path to it (altar.js soulAltarPaths / lvmail.js)
    ctx.fillStyle = '#0b0714'; rrect(ctx, K.x, K.y, K.w, K.h, 6); ctx.fill(); ctx.strokeStyle = hexA(LVC_V, 0.3); ctx.lineWidth = 0.8; rrect(ctx, K.x + 0.5, K.y + 0.5, K.w - 1, K.h - 1, 6); ctx.stroke();
    text('? ? ?', K.x + K.w / 2, K.y + K.h / 2, '#6a5a8a', 12);
    const PX = LVC.plates.x, PW = LVC.plates.w;
    if (P0) {
      const how = P0.open ? P0.how : (P0.hint || 'A path not yet found'), lines = wrap(how, PW, 7).slice(0, 6);
      lines.forEach((ln, i) => text(ln, PX, K.y + 6 + i * 10, '#e8dcc8', 7, 'left'));
      let y = K.y + 12 + lines.length * 10;
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, PX, y, PW, 4, 2); ctx.fill();
      ctx.fillStyle = P0.ready ? '#ffd860' : LVC.col; rrect(ctx, PX, y, Math.max(2, PW * clamp(P0.f || 0, 0, 1)), 4, 2); ctx.fill();
      y += 12; text(P0.line, PX, y, '#d8c8f0', fitSize(P0.line, PW, 7, 7), 'left'); y += 12;
      if (P0.open && P0.steps) for (const [d, s2] of P0.steps.slice(0, 3)) { const str = `${d ? '✓' : '○'} ${s2}`; text(str, PX, y, d ? '#9ff0d0' : '#cfc2e8', fitSize(str, PW, 7, 7), 'left'); y += 10; }
      if (typeof lvMailState === 'function' && R) { const ms = lvMailState(pr, R.th); text(`✉ ${ms.line}`, RX, K.y + K.h + 6, ms.k === 'waiting' ? '#ffd27a' : ms.k === 'got' ? '#9ff0d0' : '#b8aed0', fitSize(`✉ ${ms.line}`, RW, 7, 7), 'left'); }
    } else { text('Keep hunting:', PX, K.y + 10, '#bcae94', 7, 'left'); text('this level card', PX, K.y + 22, '#bcae94', 7, 'left'); text('is not yours yet', PX, K.y + 34, '#bcae94', 7, 'left'); }
    { const AB = R ? lvcAltarBtn(R) : null; if (AB) lvcButton(AB, now); }
  }
  { const HB = lvcHeartBtn(pr); if (HB) lvcButton({ label: "♥ Goddess's Heart", col: HEART.col, primary: true, x: HB.x, y: HB.y, w: HB.w, h: HB.h }, now); }
  // the LEVEL SLOT well: what is in the slot now (a card flying into it lands there)
  { const Wl = LVC.well, sc = typeof lvCard === 'function' ? lvCard(pr) : null;
    lvcFrame(Wl.x, Wl.y, Wl.w, Wl.h, !!fly);
    text(`LEVEL SLOT · key ${LV.label}`, Wl.x + 8, Wl.y + 9, LVC_VD, 7, 'left');
    if (sc && !fly) { drawTFCard(sc, Wl.x + Wl.w - 30, Wl.y + 3, 24, 34, now, {}); const nm = HS_NAMES[hsTheme(sc)] || cardName(sc); text(nm, Wl.x + 8, Wl.y + 26, '#ffd23f', fitSize(nm, Wl.w - 44, 8, 7), 'left'); }
    else if (!sc) text('empty: choose a card and press Enter', Wl.x + 8, Wl.y + 26, '#9a917c', 7, 'left'); }
  // the card flying out of its case into the well, a little arc up and a ring when it lands
  if (fly) {
    const q = Math.min(1, (now - fly.t0) / LVC.flyMs), e = 1 - Math.pow(1 - q, 3), A = fly.from, Wl = LVC.well, B = { x: Wl.x + Wl.w - 30, y: Wl.y + 3, w: 24, h: 34 };
    const x = A.x + (B.x - A.x) * e, y = A.y + (B.y - A.y) * e - Math.sin(Math.PI * e) * 26, w = A.w + (B.w - A.w) * e, h = A.h + (B.h - A.h) * e;
    ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = lvcInk(fly.c); ctx.fillRect(x - 2, y + h - 1, w + 4, 2); ctx.restore();
    drawTFCard(fly.c, x, y, w, h, now, {});
  } else if (LVC.fly && now - LVC.fly.t0 < LVC.flyMs + 380) {
    const q = (now - LVC.fly.t0 - LVC.flyMs) / 380, Wl = LVC.well, cx = Wl.x + Wl.w - 18, cy = Wl.y + 20;
    ctx.save(); ctx.globalAlpha = 1 - q; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, 10 + q * 16, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  // the Souls burst after a sale (levelsell.js keeps it on m)
  const t = m.lsFx ? now - m.lsFx : 1e9;
  if (t < 1400) { const q = t / 1400; ctx.save(); ctx.globalAlpha = 1 - q; ctx.strokeStyle = LSELL.col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(LVC.cx, LVC.cy, 70 * (1 - q) + 10, 0, Math.PI * 2); ctx.stroke(); text(`+${m.lsFxN} Souls`, LVC.cx, LVC.cy - 30 - q * 20, LSELL.col, 10); ctx.restore(); }
  // the hint line of the book (drawInventory has none for this tab; A9: heart.js changes its words through lvcWord 'hint')
  { const W = lvcWord('hint', c, { enter: c ? 'level slot' : 'the Soul Altar', col: '#c9c1a8' }); text(lvcHint(W.enter), VW / 2, 350, W.col, 7); }
}
LVC.flyMs = 520;
// the cabinet: a thin-line frame with corner brackets and a header plate, two lit glass shelves, one case per level card
function lvcCabinet(pr, rows, m, now, found) {
  const B = LVC.cab, n = rows.length, top = lvcTop(m, n), more = Math.ceil(n / B.cols) > B.shelves;
  lvcFrame(B.x, B.y, B.w, B.h, true);
  { const hw = 144, hx = B.x + B.w / 2 - hw / 2;
    ctx.fillStyle = 'rgba(10,6,20,0.92)'; ctx.fillRect(hx, B.y - 7, hw, 14); ctx.strokeStyle = hexA(LVC_V, 0.9); ctx.lineWidth = 0.8; ctx.strokeRect(hx + 0.5, B.y - 6.5, hw - 1, 13);
    text(`LEVEL CARD CABINET · ${found} / ${n}`, B.x + B.w / 2, B.y + 0.5, LVC_VL, 7); }
  for (let r = 0; r < B.shelves; r++) {
    const y = B.y + 26 + r * (B.ch + B.gy) + B.ch;
    ctx.fillStyle = 'rgba(40,24,70,0.75)'; ctx.fillRect(B.x + 6, y, B.w - 12, 4);
    ctx.fillStyle = hexA(LVC_V, 0.8); ctx.fillRect(B.x + 6, y, B.w - 12, 0.8);
  }
  rows.forEach((row, i) => {
    const C = lvcCell(i); if (!C) return;
    const on = i === m.cur, slot = row.c && pr.lvSlot === row.c.uid, gh = C.h - 14, flying = LVC.fly && LVC.fly.c === row.c && now - LVC.fly.t0 < LVC.flyMs;
    // the glass case and a soft sheen across it
    ctx.fillStyle = on ? 'rgba(120,90,200,0.16)' : 'rgba(90,70,160,0.08)'; ctx.fillRect(C.x, C.y, C.w, gh);
    ctx.strokeStyle = hexA(LVC_V, on ? 1 : 0.4); ctx.lineWidth = on ? 1 : 0.7; ctx.strokeRect(C.x + 0.5, C.y + 0.5, C.w - 1, gh - 1);
    ctx.save(); ctx.beginPath(); ctx.rect(C.x, C.y, C.w, gh); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(C.x + 6, C.y + gh + 14); ctx.lineTo(C.x + C.w, C.y + 10); ctx.stroke();
    ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(C.x + 16, C.y + gh + 14); ctx.lineTo(C.x + C.w + 10, C.y + 10); ctx.stroke(); ctx.restore();
    const K = lvcCaseCard(C, on);
    if (row.c) {
      if (!flying) {
        if (on) { ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = lvcInk(row.c); ctx.fillRect(K.x - 2, K.y + K.h + 1, K.w + 4, 2); ctx.restore(); }
        drawTFCard(row.c, K.x, K.y, K.w, K.h, now, {});
      }
      const W = lvcWord('handLv', row.c, { s: `LV ${row.c.hl.lv || 1}`, col: slot ? '#ffd23f' : LVC_VL });
      text(W.s, C.x + C.w / 2, C.y + C.h - 6, W.col, fitSize(W.s, C.w + 4, 7, 7));
      if (slot) { ctx.fillStyle = 'rgba(10,6,16,0.92)'; ctx.fillRect(C.x + C.w / 2 - 18, C.y - 5, 36, 10); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 0.6; ctx.strokeRect(C.x + C.w / 2 - 17.5, C.y - 4.5, 35, 9); text('IN SLOT', C.x + C.w / 2, C.y + 0.5, '#ffd23f', 7); }
    } else {
      // not found yet: a dark silhouette
      ctx.fillStyle = '#0b0714'; rrect(ctx, K.x, K.y, K.w, K.h, 3); ctx.fill();
      ctx.strokeStyle = hexA(LVC_V, 0.25); ctx.lineWidth = 0.7; rrect(ctx, K.x + 0.5, K.y + 0.5, K.w - 1, K.h - 1, 3); ctx.stroke();
      text('?', K.x + K.w / 2, K.y + K.h / 2, '#6a5a8a', 12); text('not found', C.x + C.w / 2, C.y + C.h - 6, '#8a7aa8', 7);
    }
    if (on) lvcBrackets(C.x - 2, C.y - 2, C.w + 4, gh + 4, LVC_VL, 5);
  });
  // more shelves than fit: small arrows at the cabinet's right edge
  if (more) {
    const last = Math.ceil(n / B.cols) - B.shelves;
    if (top > 0) text('▲', B.x + B.w - 8, B.y + 18, LVC_VL, 7);
    if (top < last) text('▼', B.x + B.w - 8, B.y + B.h - 10, LVC_VL, 7);
  }
  { const W = lvcWord('grows', rows[m.cur] && rows[m.cur].c, { s: 'They grow from kills while in the level slot, without end', col: '#d8f4e8' }); text(W.s, B.x + B.w / 2, B.y + B.h + 12, W.col, 7); }
}

// ---- the tab in the book: ∞ LEVEL, right after CARDS (nine tabs now, a little narrower, HOME still last)
{
  INV_TABS.splice(INV_TABS.findIndex(t => t.id === 'cards') + 1, 0, { id: 'level', label: '∞ LEVEL', col: LVC.col });
  INV_TAB.w = 55; INV_TABS.forEach((t, i) => { t.x = INV_TAB.x0 + i * (INV_TAB.w + INV_TAB.gap); });
  HOME_BTN.x = INV_TAB.x0 + INV_TABS.length * (INV_TAB.w + INV_TAB.gap); HOME_BTN.w = INV_TAB.w;
  // a click on the stage belongs to the tab: it is held while the book checks its equipment slots (which sit there on other
  // tabs), then given back to this tab, so heart.js's own clicked() checks on these buttons still work
  const ui = updateInventory;
  updateInventory = (game, m, ...a) => {
    LVC.rc = null;
    if (m && m.tab === 'level' && m.open == null && clicked(LVC.S.x, LVC.S.y, LVC.S.w, LVC.S.h)) { LVC.rc = true; mouse.click = false; }
    return ui(game, m, ...a);
  };
  const ub = updateBagTab;
  updateBagTab = (game, m, ...a) => { if (m.tab !== 'level') return ub(game, m, ...a); if (LVC.rc) { mouse.click = true; LVC.rc = null; } return updateLevelCards(game, m); };
  const db = drawBagPage;
  drawBagPage = (game, m, now, ...a) => m.tab === 'level' ? drawLevelCards(game, m, now) : db(game, m, now, ...a);
  const de = drawEquipPage;
  drawEquipPage = (game, m, ...a) => m.tab === 'level' ? undefined : de(game, m, ...a);
  // (drawInventory's own hint line knows no 'level' tab: it would read "undefined", so it is left out)
  const di = drawInventory;
  drawInventory = (game, m, ...a) => {
    if (!m || m.tab !== 'level') return di(game, m, ...a);
    const t0 = text; text = (s, ...b) => typeof s === 'string' && s.startsWith('undefined   ·') ? undefined : t0(s, ...b);
    try { return di(game, m, ...a); } finally { text = t0; }
  };
}

// ---- the CARDS grid and the DECK page (its card strip, the spell picker and the Magic Circuit's list) no longer hold level
// cards (2026-11-27, the user: "i shouldnt be able to equip level cards here"); the card popup reads the same list
{
  const base = cardStacks;
  cardStacks = pr => { const L = base(pr), M = window.GAME && GAME.menu; return M && M.type === 'inv' && (M.tab === 'cards' || M.tab === 'deck') ? L.filter(st => !(st.c && st.c.hl)) : L; };
}

// ---- THE LEVEL CARD TAKES NO DECK PLACE (2026-11-27, the user chose "free the place"). The equipped level card still sits in
// pr.deck (its kills, passives and kind cards all look there: hollowsoul.js, thankyoukind.js, heart.js, lvslot.js), but:
//   - it is always kept LAST in pr.deck (lvNormalize, below),
//   - the deck holds one more card while it is there (A9: DECK_GROW.bonus, deckplus.js, gives the +1),
//   - the Magic Circuit never sees it: while the circuit updates or draws, pr.deck is the deck without it, and it goes back
//     on the end afterwards (a save in between puts it back first, so the save is whole).
const LVD = { off: 0, force: 0, hidden: null };
const lvdIn = pr => !!(pr && pr.deck && pr.deck.some(u => lvIsLevel(pr, u)));
// A9: the explicit bonus hook in place of a getter on DECK_GROW.base (it reads the playing hero, as the getter did)
DECK_GROW.bonus = () => { const pr = window.GAME && GAME.profile; return !LVD.off && (LVD.force || lvdIn(pr)) ? 1 : 0; };
function lvdLast(pr) {
  if (!pr || !pr.deck) return;
  const lv = pr.deck.filter(u => lvIsLevel(pr, u)); if (!lv.length || pr.deck[pr.deck.length - 1] === lv[lv.length - 1] && lv.length === 1) return;
  pr.deck = pr.deck.filter(u => !lvIsLevel(pr, u)).concat(lv);
}
{
  const base = lvNormalize;
  lvNormalize = pr => {
    if (pr && LVD.hidden && pr.deck && !pr.deck.includes(LVD.hidden)) pr.deck.push(LVD.hidden);
    const r = base(pr); lvdLast(pr); return r;
  };
  // equipping one makes room for itself: the deck may hold one more while it does
  const eq = lvEquip;
  lvEquip = (...a) => { LVD.force++; try { return eq(...a); } finally { LVD.force--; } };
}
function lvdHide(pr, fn) {
  const u = pr && pr.deck && pr.deck.find(x => lvIsLevel(pr, x)); if (!u || LVD.hidden) return fn();
  pr.deck = pr.deck.filter(x => x !== u); LVD.hidden = u; LVD.off++;
  try { return fn(); } finally {
    LVD.off--; LVD.hidden = null;
    const d = (pr.deck || []).filter(x => x !== u); if (!pr.lvSlot || pr.lvSlot === u) { d.push(u); pr.lvSlot = u; } pr.deck = d;
  }
}
{
  const uc = updateCircuit;
  updateCircuit = (game, m, ...a) => lvdHide(game.profile, () => uc(game, m, ...a));
  const dc = drawCircuit;
  drawCircuit = (game, m, ...a) => lvdHide(game.profile, () => dc(game, m, ...a));
}

// ---- the Fusion Altar's card grid leaves level cards out too (2026-11-27, the user: "level card shouldn't be in this menu";
// they could never be fused or fed, a pick only said so)
{
  const base = sortedCards;
  sortedCards = pr => { const L = base(pr), M = window.GAME && GAME.menu; return M && M.type === 'fusion' ? L.filter(c => !(c && c.hl)) : L; };
}

;
// ==== js/levelcast.js ====
'use strict';
// THE LEVEL CARDS' BIG CASTS (2026-11-27, the user: "the level cards feel lackluster in terms of spectacle vfx"; asked big or
// compact, "Big, they're special"; then "use the newly downloaded vfx"). Level cards are the one exception to the game's
// small-effects rule. On top of each card's own spell (hollowsoul.js, starmoon.js, thankyou.js, twilight.js), every cast of
// the card in your level slot now gets, from LV 1:
//   - a CUT-IN: a band slides across the screen with the card and its spell's name (about a second; it replaces the plain
//     spell-name line for that cast)
//   - its own look, four layered effects from PVFX Foundry (tools/build_level_fx.py -> assets/level_fx.png, lv_<theme>_*):
//     a power aura round you, a mark under the foe, a burst, a shockwave ring and a last flourish (feathers, stars, hearts...),
//     a little bigger each level
//   - a soft flash in the card's colour, a firm shake and a chime of its own
// (2026-12-27, the user: "remove the every skill name shows up on screen": the band is off, band: true brings it back)
const LCAST = { band: false, cut: 1100, slide: 180, fade: 220, near: 300, cut0: null,
  theme: {
    dark: { col: '#c9a8ff', light: '#3a1a5a', notes: [392, 466, 587] },
    holy: { col: '#ffe28a', light: '#fff4c8', notes: [523, 659, 784] },
    twilight: { col: '#ffb08a', light: '#5a2a4a', notes: [440, 554, 659] },
    star: { col: '#fff2a8', light: '#fffbe0', notes: [587, 740, 880] },
    moon: { col: '#9fd8ff', light: '#d8f0ff', notes: [494, 587, 740] },
    thanks: { col: '#ffb8d8', light: '#ffe8f2', notes: [523, 659, 784] },
  } };
// (the sheet is warmed in the background a little after start, core.js preloadAll: no longer decoded at load)
// the theme of a cast: the Holy Goddess's spell says so; otherwise the card in your level slot
function lcTheme(a, sp) {
  if (sp && sp.hholy) return 'holy';
  const pr = window.GAME && GAME.profile, c = typeof lvCard === 'function' ? lvCard(pr) : null, th = c ? hsTheme(c) : 'dark';
  return LCAST.theme[th] ? th : 'dark';
}
function lcTarget(world, a) {
  let best = null, bd = LCAST.near;
  for (const o of enemiesOf(world, a)) { const d = Math.hypot(o.x - a.x, o.y - a.y); if (d < bd) { bd = d; best = o; } }
  if (best) return { x: best.x, y: best.y };
  const dir = [[0, -1], [1, 0], [0, 1], [-1, 0]][a.dir] || [1, 0];
  return { x: a.x + dir[0] * 60, y: a.y + dir[1] * 60 };
}
function lcSpectacle(world, a, sp) {
  const th = lcTheme(a, sp), T = LCAST.theme[th], L = sp.hlv || 1, s = 1 + Math.min(L, 20) * 0.02, tp = lcTarget(world, a);
  const fx = (part, x, y, k, d) => { const f = vfxAt(`lv_${th}_${part}`, x, y, k * s, { delay: d }); if (f) world.fx.push(f); };
  // (THE THANK YOU CARD IS QUIET, 2026-11-27, the user: "annoying seeing that pop up with the ding sound, let's incorporate the
  // thank you in the attack itself", then "make it look like it blends with the game well"): it casts every 4 s, so none of
  // this for it, no banner, chime, flash, shake or big layers (its own confetti, hearts and sparks already belong to the game);
  // its words pop out of the hit in the game's own floating text
  if (th === 'thanks') {
    world.timers.push({ t: 220, fn: () => floatText(world, tp.x, tp.y - 30, 'THANK YOU!', T.col, 11) });
    world.spellName = null; return;
  }
  fx('aura', a.x, a.y + 2, 1, 0);
  fx('mark', tp.x, tp.y + 4, 1, 60);
  fx('boom', tp.x, tp.y - 6, 1, 240);
  fx('ring', tp.x, tp.y + 2, 1, 380);
  fx('mist', tp.x, tp.y - 10, 1, 520); fx('mist', tp.x - 34, tp.y - 4, 0.7, 640); fx('mist', tp.x + 34, tp.y - 4, 0.7, 700);
  world.timers.push({ t: 260, fn: () => { world.flash = { t: 0, dur: 240, col: T.light }; world.shake = Math.max(world.shake || 0, 6); } });
  if (typeof cueNote === 'function' && !(typeof SET !== 'undefined' && SET.chimes === false) && typeof SFX !== 'undefined' && SFX.audio) {
    const A = SFX.audio(); if (A) T.notes.forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.02 + i * 0.12, 0.05));
  }
  // the cut-in, and the plain spell-name line steps aside for it
  const pr = GAME.profile, c = typeof lvCard === 'function' ? lvCard(pr) : null;
  LCAST.cut0 = { t0: performance.now(), th, c, name: (sp.name || 'Level card').toUpperCase(), L };
  world.spellName = null;
}
{
  const base = castSpell;
  castSpell = (world, a, sp, ...rest) => {
    const r = base(world, a, sp, ...rest);
    if (sp && sp.hlv && !LCAST.echo && window.GAME && GAME.world && a === GAME.world.player && !a.dead) { try { lcSpectacle(world, a, sp); if (LCAST.mode) lcCombo(world, a, sp, LCAST.mode); } catch (e) { console.warn('levelcast', e); } }
    return r;
  };
}
// ---- the cut-in band, drawn over the world (under the toasts)
function drawLevelCutIn(now) {
  const C = LCAST.cut0; if (!C || !LCAST.band) return;
  const t = now - C.t0; if (t > LCAST.cut) { LCAST.cut0 = null; return; }
  if (!window.GAME || GAME.scene !== 'world' || GAME.menu) return;
  const T = LCAST.theme[C.th], ease = q => 1 - Math.pow(1 - q, 3);
  const slide = ease(Math.min(1, t / LCAST.slide)), fade = t > LCAST.cut - LCAST.fade ? (LCAST.cut - t) / LCAST.fade : 1;
  const y = VH * 0.28, h = 54, x0 = -VW * (1 - slide);
  ctx.save(); ctx.globalAlpha = fade;
  // the band: dark, its edges in the card's colour, fading out to both sides
  const g = ctx.createLinearGradient(0, 0, VW, 0); g.addColorStop(0, 'rgba(8,4,16,0)'); g.addColorStop(0.12, 'rgba(8,4,16,0.82)'); g.addColorStop(0.75, 'rgba(8,4,16,0.82)'); g.addColorStop(1, 'rgba(8,4,16,0)');
  ctx.fillStyle = g; ctx.fillRect(x0, y - h / 2, VW, h);
  ctx.fillStyle = T.col; ctx.fillRect(x0 + VW * 0.08, y - h / 2, VW * 0.72, 1.4); ctx.fillRect(x0 + VW * 0.08, y + h / 2 - 1.4, VW * 0.72, 1.4);
  // a light streak running along it
  const sx = x0 + (t / LCAST.cut) * VW * 1.2 - 60, sg = ctx.createLinearGradient(sx, 0, sx + 120, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.18)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sg; ctx.fillRect(sx, y - h / 2 + 2, 120, h - 4);
  // the card, then the spell's name and level
  const cx = x0 + VW * 0.17;
  if (C.c) { ctx.save(); ctx.shadowColor = T.col; ctx.shadowBlur = 10 * RES; drawTFCard(C.c, cx - 22, y - 34, 44, 62, now, {}); ctx.restore(); }
  text(C.name, cx + 34, y - 7, T.col, 14, 'left');
  text(`LV ${C.L}${C.c ? ' · ' + cardName(C.c) : ''}`, cx + 36, y + 11, '#f4ecd8', 8, 'left');
  if (C.tag) { const tw2 = textW(C.tag, 8) + 12, tx = cx + 34 + textW(C.name, 14) + 10; ctx.fillStyle = 'rgba(10,6,20,0.9)'; rrect(ctx, tx, y - 13, tw2, 12, 3); ctx.fill(); ctx.strokeStyle = C.tagCol; ctx.lineWidth = 1; rrect(ctx, tx + 0.5, y - 12.5, tw2 - 1, 11, 3); ctx.stroke(); text(C.tag, tx + tw2 / 2, y - 6.6, C.tagCol, 8); }
  ctx.restore();
}
{
  const base = drawToasts;
  drawToasts = (dt, ...a) => { try { drawLevelCutIn(performance.now()); } catch (e) {} return base(dt, ...a); };
}

// ---- LEVEL CARDS WITH LAYER AND KI (2026-11-27, the user: "should do something else when combined with a system, it's a unique
// card", then BUILD IT on the per-card combos). Being Layered no longer blocks a level card: cast while Layered it becomes a
// RESONANCE (fused with your Layer's element, with a twist only that card has); cast in Ki form it becomes a SOUL BURST (it
// spends some of your Ki gauge, LCOMBO.ki, for its own twist; without enough Ki it is a plain cast).
//   card          RESONANCE (Layer)                                       SOUL BURST (Ki)
//   Fallen        a black hole in your Layer's element pulls foes in 3 s,  a free echo of Hollow Eclipse a moment later
//                 and your Layer's beams strike
//   Holy          +5 s of Layer and a heal                                 6 s: you and your partner heal, and the Ki gauge stops draining
//   Twilight      foes near: half slowed, half take double damage (6 s)    8 s: every kill gives Souls
//   Star          stars rain on foes on screen, in your Layer's element    stars strike, each refilling a little Ki
//   Moon          every foe near is frozen still for 2 s                   a frost shield; when it breaks, Ki comes back
//   Thank You     your partner and pets share your Layer's strength (10 s) friends near you gain Ki; your partner is healed
const LCOMBO = { ki: { dark: 30, holy: 20, twilight: 25, star: 15, moon: 20, thanks: 20 }, holyLayer: 5000, souls: 15 };
// the level slot casts while Layered too (lvslot.js lvCast refused); the cast knows which form it came from
{
  const base = lvCast;
  lvCast = (game, w, a) => {
    const lay = a.transcend > 0, ki = !lay && a.chiT > 0, t = a.transcend;
    LCAST.mode = lay ? 'layer' : ki ? 'ki' : null; LCAST.layerAdd = 0;
    if (lay) a.transcend = 0;
    try { return base(game, w, a); }
    finally { if (lay) a.transcend = Math.max(a.transcend || 0, t) + LCAST.layerAdd; LCAST.mode = null; }
  };
}
function lcCombo(world, a, sp, mode) {
  const th = lcTheme(a, sp), now = performance.now(), el = a.layerEl || 'holy', base = sp.power * (typeof spellMult === 'function' ? spellMult(a, sp) : 1);
  const foes = r => enemiesOf(world, a).filter(o => !o.dead && Math.hypot(o.x - a.x, o.y - a.y) < r);
  const fx = (k, x, y, sc, d) => { const f = vfxAt(k, x, y, sc, { delay: d || 0 }); if (f) world.fx.push(f); };
  const later = (t, fn) => world.timers.push({ t, fn: () => { if (GAME.world === world && !a.dead) fn(); } });
  const tag = (s2, col) => { if (LCAST.cut0) { LCAST.cut0.tag = s2; LCAST.cut0.tagCol = col; } floatText(world, a.x, a.y - 58, s2, col, 10); };
  const allies = () => world.actors.filter(o => !o.dead && o !== a && (o.heroPartner || (o.ally && o.owner === a)));
  if (mode === 'ki') {
    const cost = LCOMBO.ki[th] || 20; if ((a.chi || 0) < cost) { floatText(world, a.x, a.y - 58, `Soul Burst needs ${cost} Ki`, '#ffe9a8', 8); return; }
    a.chi -= cost;
  }
  if (mode === 'layer') tag('RESONANCE', LCAST.theme[th].col); else tag('SOUL BURST', '#ffe9a8');
  const tp = lcTarget(world, a);
  if (th === 'dark' && mode === 'layer') {   // a black hole in your Layer's element
    fx('lv_dark_mark', tp.x, tp.y, 1.4, 0);
    for (let i = 1; i <= 10; i++) later(i * 300, () => { for (const o of enemiesOf(world, a)) { const d = Math.hypot(o.x - tp.x, o.y - tp.y); if (o.dead || d > 150) continue; if (!o.heavy) { o.x += (tp.x - o.x) * 0.14; o.y += (tp.y - o.y) * 0.14; } if (i % 2 === 0) dealDamage(world, a, o, { base: base * 0.15, el, spell: true }); } });
    later(60, () => { if (typeof fireLayerBeams === 'function') fireLayerBeams(world, a); });
  } else if (th === 'dark') {   // a free echo of the whole spell
    later(700, () => { LCAST.echo = true; try { castSpell(world, a, { ...sp }, 0); } finally { LCAST.echo = false; } floatText(world, a.x, a.y - 58, 'ECHO', '#c9a8ff', 10); });
  } else if (th === 'holy' && mode === 'layer') {   // more Layer, and a heal
    LCAST.layerAdd = LCOMBO.holyLayer; heal(world, a, a.maxHp * 0.15); fx('lv_holy_mist', a.x, a.y - 10, 1, 0); floatText(world, a.x, a.y - 70, '+5 s LAYER', '#ffe28a', 9);
  } else if (th === 'holy') {   // healing, and the Ki gauge holds
    const c0 = a.chi;
    for (let i = 1; i <= 6; i++) later(i * 1000, () => { heal(world, a, a.maxHp * 0.04, true); for (const o of allies()) heal(world, o, o.maxHp * 0.04, true); if (a.chiT > 0 || a.chi > 0) a.chi = Math.max(a.chi || 0, c0); });
  } else if (th === 'twilight' && mode === 'layer') {   // day and dusk split the foes
    foes(240).forEach((o, i) => { if (i % 2) { o.lcMark = now + 6000; fx('lv_twilight_mist', o.x, o.y - 10, 0.5, 0); } else { o.status = o.status || {}; o.status.slow = Math.max(o.status.slow || 0, 6000); fx('lv_twilight_mark', o.x, o.y, 0.5, 0); } });
  } else if (th === 'twilight') {   // kills give Souls for a while
    LCAST.soulsUntil = now + 8000;
  } else if (th === 'star') {   // stars rain (Layer: in your Layer's element; Ki: each refills a little Ki)
    const n = mode === 'layer' ? 12 : 8;
    for (let i = 0; i < n; i++) later(120 + i * (mode === 'layer' ? 120 : 150), () => {
      const list = foes(300), o = list.length ? list[(Math.random() * list.length) | 0] : null, x = o ? o.x : a.x + (Math.random() - 0.5) * 240, y = o ? o.y : a.y + (Math.random() - 0.5) * 140;
      fx('lv_star_boom', x, y - 6, 0.6, 0);
      if (o) dealDamage(world, a, o, { base: base * 0.25, el: mode === 'layer' ? el : 'holy', spell: true });
      if (mode === 'ki' && typeof CHI !== 'undefined') a.chi = Math.min(CHI.max, (a.chi || 0) + 4);
    });
  } else if (th === 'moon' && mode === 'layer') {   // everything near stands frozen
    for (const o of foes(320)) { o.state = 'hurt'; o.stun = Math.max(o.stun || 0, 2000); o.vx = o.vy = 0; o.status = o.status || {}; o.status.freeze = Math.max(o.status.freeze || 0, 2000); if (typeof setAnim === 'function') setAnim(o, 'hurt'); fx('lv_moon_boom', o.x, o.y - 6, 0.5, 0); }
  } else if (th === 'moon') {   // a frost shield that gives Ki back when it breaks
    a.shield = (a.shield || 0) + a.maxHp * 0.25; let left = 100;
    const watch = () => later(200, () => { if (!(a.shield > 0)) { if (typeof CHI !== 'undefined') a.chi = Math.min(CHI.max, (a.chi || 0) + 30); floatText(world, a.x, a.y - 58, '+30 Ki', '#9fd8ff', 9); fx('lv_moon_mist', a.x, a.y - 10, 0.8, 0); } else if (--left > 0) watch(); });
    watch();
  } else if (th === 'thanks' && mode === 'layer') {   // your partner and pets share your strength
    for (const o of allies()) { const k = 1.4; o.atk *= k; fx('lv_thanks_aura', o.x, o.y, 0.8, 0); later(10000, () => { o.atk /= k; }); }
  } else if (th === 'thanks') {   // friends near gain Ki; your partner is healed
    for (const o of world.actors) if (o !== a && o.kind === 'player' && !o.dead && Math.hypot(o.x - a.x, o.y - a.y) < 220 && typeof CHI !== 'undefined') { o.chi = Math.min(CHI.max, (o.chi || 0) + 20); floatText(world, o.x, o.y - 50, '+20 Ki', '#ffb8d8', 9); }
    for (const o of allies()) heal(world, o, o.maxHp * 0.2);
  }
}
// Twilight's Resonance: marked foes take double damage from you; its Soul Burst: kills give Souls
{
  // (B13, 2026-11-27: an entry in the 'mastery' damage bonus table, combat.js dmgBonusAdd, run first in it. It used to wrap
  // dealDamage three wrappers further out, past goddesstown.js, foodcards.js and rankladder.js, none of which reads it: a x2
  // is exact in any order, so every number is the same, as the B13 test showed)
  dmgBonusAdd('mastery', (world, att, def, opts) => (def && def.lcMark > performance.now() && att && att.kind === 'player' && opts ? { ...opts, base: opts.base * 2 } : opts));
  const ok = onMonsterKill;
  onMonsterKill = (game, w, m) => {
    const r = ok(game, w, m);
    if (LCAST.soulsUntil > performance.now() && m && !m.ally && game.profile) { game.profile.souls = (game.profile.souls || 0) + LCOMBO.souls; if (w.player) floatText(w, m.x, m.y - 30, `+${LCOMBO.souls} Souls`, '#6affc0', 8); }
    return r;
  };
}

// ---- K11: "Can't use now: <reason>" (2026-11-27, BUILD IT). Whenever the level slot is pressed and the cast does not happen,
// a short calm toast says why, at most once every LCAST_WHY.gap ms. The checks mirror lvslot.js lvCast (same order); the rules
// themselves are unchanged. This wrapper sits outside the Layer/Ki one above, so it sees the hero as the player left them.
const LCAST_WHY = { gap: 1500, at: -1e9, col: '#ffe0b0' };
function lcWhy(reason) {
  const now = performance.now(); if (now - LCAST_WHY.at < LCAST_WHY.gap) return;
  LCAST_WHY.at = now; const g = window.GAME; if (!g) return;
  // (straight onto the toast list, as GAME.toast does, but kept out of the game log: it says what didn't happen)
  if (Array.isArray(g.toasts)) { g.toasts.push({ str: `Can't use now: ${reason}`, col: LCAST_WHY.col, t: 0 }); if (g.toasts.length > 5) g.toasts.shift(); }
  else if (g.toast) g.toast(`Can't use now: ${reason}`, LCAST_WHY.col);
}
function lcBlockReason(game, a) {
  const pr = game && game.profile, c = typeof lvCard === 'function' ? lvCard(pr) : null;
  if (!c) return 'no level card in the level slot (4)';
  if (!a || a.dead || a.state === 'dead') return 'you are knocked out';
  if (a.state === 'down') return 'you are getting back up';
  if (a.state === 'hurt') return 'you are catching your breath';
  const sp = cardSpell(c), now = performance.now();
  if (now < LV.readyAt) return `still recharging (${((LV.readyAt - now) / 1000).toFixed(1)} s)`;
  if (sp && a.mp < sp.mp) return `needs ${sp.mp} MP (you have ${Math.floor(a.mp || 0)})`;
  return null;
}
{
  const base = lvCast;
  lvCast = (game, w, a) => {
    let why = null; try { why = lcBlockReason(game, a); } catch (e) {}
    if (why) lcWhy(why);
    return base(game, w, a);
  };
}
// K11: in the arena (duels and the training drills) the level slot does not cast (lvslot.js lvSlotScene): say so. PRACTICE in the
// Training Hall is the exception: the level card casts there (2026-12-05)
{
  const base = stepWorld;
  stepWorld = (w, dt, inputFor) => {
    const g = window.GAME;
    try { if (g && g.scene === 'arena' && !(w.train && w.train.practice) && !g.menu && w === g.world && w.player && hit(LV.key, LV.key2) && lvCard(g.profile)) lcWhy('level cards rest during arena fights'); } catch (e) {}
    return base(w, dt, inputFor);
  };
}

;
// ==== js/bossreach.js ====
'use strict';
// A SWORD ALWAYS REACHES A BIG BOSS (2026-11-27, the user: "can't hit bear", the week's Ember Lord at a cliff edge; then BUILD
// IT). Plateaus (plateaus.js platApart) stop a blade between a fighter up on a plateau and one below its cliff, judged by the
// point each stands on. A big boss (scale 1.5 or more: the season Lords, raid bosses, Guardians) is drawn so large that its body
// covers the edge while its standing point is on the other level, so every swing was thrown away. For a big boss the cliff rule
// is lifted: if your blow reaches its body, it lands. Ordinary monsters keep the rule.
{
  const base = platApart;
  const big = o => !!(o && o.boss && (o.scale || 1) >= 1.5);
  platApart = (a, b) => (big(a) || big(b) ? false : base(a, b));
}

;
// ==== js/housemail.js ====
'use strict';
// A MAILBOX AT HOME (2026-11-27, the user chose "a mailbox at your house": mail lived only on the hub, so rewards sent there
// were missed). A little mailbox stands beside your Hearthvale house (see below for its look); Enter beside
// it opens the Mailbox (mail.js). And while unread mail waits, a small "✉ Mail" pill sits on the HUD under the quest tracker
// (click or tap it), out in the world too.
// (2026-11-27, the user: "on the left of the house and further up along side the wall", "doesnt blend with game", then
// picked option C, "the letter logo replaces the ! icon and chikens walk by it more when you got mail", "remove the red
// thing"): the mailbox is the game's own grey notice post (object frame 681) left of the house against the white wall, its
// "!" painted out and a little letter icon in its place: grey with no mail, the post's own blue while mail waits. No flag.
// While mail waits, a few chickens (the farm's own chicken sprites, animals.js drawAnimal) wander over and peck around it;
// once the mail is read they wander off again. They are only for looks (not led, not counted).
const HMAIL = { dx: -52, dy: -15, near: 30, pill: { x: VW - 84, y: 70, w: 78, h: 14 }, col: '#ffe9a8', frame: '681', hens: 3, roam: 26, walk: 15 };
function hmailSpot() {
  const L = typeof townDoors === 'function' ? townDoors() : null; if (!L) return null;
  const d = L.find(o => o.key === 'home' && o.town == null); return d ? { x: d.x + HMAIL.dx, y: d.y + HMAIL.dy } : null;
}
const hmailWaiting = game => typeof mailCount === 'function' && game.profile ? mailCount(game) : 0;
const hmailHere = w => !!(w && w.overworld && !w.interior && !w.rift && !w.cave);
// the post with the letter icon, made once from the object atlas (lit: the post's own blues; else greys)
const HMPOST = { on: null, off: null };
function hmailPost(lit) {
  const key = lit ? 'on' : 'off'; if (HMPOST[key]) return HMPOST[key];
  const O = D.objects, f = O && O.frames[HMAIL.frame], im = O && img(O.img); if (!f || !im || !im.complete || !im.naturalWidth) return null;
  const s = document.createElement('canvas'); s.width = f[2]; s.height = f[3]; const c = s.getContext('2d');
  c.drawImage(im, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]);
  try { for (let y = 3; y <= 10; y++) { const px = c.getImageData(6, y, 1, 1).data; c.fillStyle = `rgb(${px[0]},${px[1]},${px[2]})`; c.fillRect(7, y, 2, 1); } } catch (e) {}
  const K = lit ? '#04467a' : '#282824', L = lit ? '#6bcff7' : '#96968c', M = lit ? '#089ed6' : '#64645e';
  c.fillStyle = K; c.fillRect(4, 5, 8, 6); c.fillStyle = L; c.fillRect(5, 6, 6, 4); c.fillStyle = M;
  for (const [x, y] of [[5, 6], [6, 7], [7, 8], [8, 8], [9, 7], [10, 6]]) c.fillRect(x, y, 1, 1);
  HMPOST[key] = { c: s, ox: f[4], oy: f[5] }; return HMPOST[key];
}
// the visiting chickens: each walks to a spot near the post, pecks a while, picks another; with no mail they walk away and go
const HHENS = { list: [], last: 0 };
function hmailHens(S, mail, now) {
  const dt = Math.min(100, now - (HHENS.last || now)); HHENS.last = now; const L = HHENS.list, R = HMAIL.roam;
  const pick = () => ({ x: S.x - R + Math.random() * (R + 8), y: S.y + 4 + Math.random() * 14 });   // (west of the post, clear of the house wall)
  if (mail && L.length < HMAIL.hens && Math.random() < dt / 1500) {
    const g = pick();
    L.push({ k: 'chicken', x: S.x - 70, y: S.y + 10 + Math.random() * 10, act: 'walk', t: 0, dir: 3, goal: g, wait: 0 });
  }
  for (const A of L) {
    A.t += dt;
    if (!mail && !A.leave) { A.leave = true; A.goal = { x: S.x - 90, y: A.y + 6 }; A.act = 'walk'; }
    if (A.act === 'eat') { if ((A.wait -= dt) <= 0) { A.goal = pick(); A.act = 'walk'; } continue; }
    const vx = A.goal.x - A.x, vy = A.goal.y - A.y, d = Math.hypot(vx, vy), st = HMAIL.walk * dt / 1000;
    if (d <= st) { A.x = A.goal.x; A.y = A.goal.y; if (A.leave) { A.gone = true; continue; } A.act = 'eat'; A.t = 0; A.wait = 1800 + Math.random() * 3200; continue; }
    A.x += vx / d * st; A.y += vy / d * st; A.dir = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? 1 : 3) : (vy > 0 ? 2 : 0);
  }
  HHENS.list = L.filter(A => !A.gone);
}
// the post and its chickens go into the world's depth-sorted list (beside the farm animals, world.js drawAnimals), so the
// hero walks in front of or behind them like anything else; the chickens move and the prompt is drawn in drawWorld
{
  const da = drawAnimals;
  drawAnimals = (w, cam, vw, vh, items) => {
    const r = da(w, cam, vw, vh, items), G = window.GAME;
    if (!G || !hmailHere(w) || G.world !== w || !items) return r;
    const S = hmailSpot(); if (!S || S.x < cam.x - 100 || S.x > cam.x + vw + 100 || S.y < cam.y - 40 || S.y > cam.y + vh + 60) return r;
    const post = hmailPost(hmailWaiting(G) > 0);
    if (post) items.push({ y: S.y, draw: () => { const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(post.c, Math.round(S.x + post.ox), Math.round(S.y + post.oy)); ctx.imageSmoothingEnabled = sm; } });
    for (const A of HHENS.list) items.push({ y: A.y, draw: () => drawAnimal(A) });
    return r;
  };
}
{
  const dw = drawWorld;
  drawWorld = (world, cam, bg, now) => {
    const r = dw(world, cam, bg, now), G = window.GAME; cam = (world && world.cam) || cam;
    if (!G || !hmailHere(world) || G.world !== world || !cam) return r;
    const S = hmailSpot(); if (!S) return r;
    const Z = world.zoom || ZOOM, sx = (S.x - cam.x) * Z, sy = (S.y - cam.y) * Z; if (sx < -140 || sx > VW + 140 || sy < -100 || sy > VH + 100) { HHENS.list.length = 0; return r; }
    const n = hmailWaiting(G);
    hmailHens(S, n > 0, typeof now === 'number' ? now : performance.now());
    const p = world.player;
    if (p && Math.hypot(p.x - S.x, p.y - S.y) < HMAIL.near && !G.menu) text(n ? `Enter: Mailbox (${n})` : 'Enter: Mailbox', sx, sy - 30 * Z, HMAIL.col, 7);
    return r;
  };
}
// Enter beside it opens the Mailbox
{
  const ti = townInteract;
  townInteract = (game, w) => {
    const S = hmailSpot(), p = w && w.player;
    if (S && p && hmailHere(w) && Math.hypot(p.x - S.x, p.y - S.y) < HMAIL.near && typeof mailMenu === 'function') { game.openMenu(mailMenu()); return true; }
    return ti(game, w);
  };
}
// the HUD pill while unread mail waits (taken before the world reads the click, so it doesn't also swing a sword)
function hmailPillShown(game) { return !!(game && game.scene === 'world' && !game.menu && game.world && hmailWaiting(game) > 0); }
{
  const base = drawTowerPill;
  drawTowerPill = (game, now) => {
    const r = base(game, now); if (!hmailPillShown(game)) return r;
    // (under the list on the right, which can reach further down since the Weekly line joined it; in co-op that list sits lower by itself)
    HMAIL.pill.y = typeof WCHIP === 'object' && isFinite(WCHIP.low) && !(typeof tfoldDy === 'function' && tfoldDy(game)) ? Math.max(70, WCHIP.low + 8) : 70;
    hudPill(HMAIL.pill, HMAIL.col, `✉ Mail (${hmailWaiting(game)})`, '#fff4d8');
    return r;
  };
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const G = window.GAME, P = HMAIL.pill;
    if (G && hmailPillShown(G) && clicked(P.x, P.y, P.w, P.h) && typeof mailMenu === 'function') { mouse.click = false; G.openMenu(mailMenu()); return; }
    return uw(dt);
  };
}

;
// ==== js/appbridge.js ====
'use strict';
// THE ANDROID APP'S BRIDGE (2026-11-27, from the improvement list, F1-F3). Only acts inside the Capacitor app; on the website
// and on the PC nothing here changes anything.
//   F1  the phone's BACK button acts as Esc (BACK in menus, the pause menu in play); on the title screen a second press within
//       2 s quits. Needs the @capacitor/app plugin in android_app (until it is added, Android's default runs: the app closes).
//   F2  EXPORT SAVE in the app: with @capacitor/filesystem + @capacitor/share the save file is written and the share sheet
//       opens; without them the save is copied to the clipboard instead (an <a download> does nothing in the app).
//   F3  the game saves when the app goes to the background (appStateChange; also visibilitychange as before).
const APPB = (() => { try { return window.Capacitor && typeof Capacitor.isNativePlatform === 'function' && Capacitor.isNativePlatform(); } catch (e) { return false; } })();
// The app's pages aren't bundled, so Capacitor.Plugins stays empty: a plugin is reached through the native bridge itself
// (nativePromise / nativeCallback), when the APK carries it (its name is in Capacitor.PluginHeaders).
const appPlugin = n => {
  if (!APPB || !window.Capacitor) return null;
  if (Capacitor.Plugins && Capacitor.Plugins[n]) return Capacitor.Plugins[n];
  const H = Capacitor.PluginHeaders; if (!Array.isArray(H) || !H.some(h => h && h.name === n) || typeof Capacitor.nativePromise !== 'function') return null;
  return new Proxy({}, { get: (o, m) => m === 'then' ? undefined
    : m === 'addListener' ? (ev, cb) => Capacitor.nativeCallback(n, 'addListener', { eventName: ev }, cb)
    : opts => Capacitor.nativePromise(n, m, opts || {}) });
};
if (APPB) {
  const App = appPlugin('App');
  if (App && App.addListener) {
    let quitAt = 0;
    App.addListener('backButton', () => {
      // (F6: with the guide open, BACK closes it first)
      if (GUIDEV.el) { appGuideClose(); return; }
      const G = window.GAME; if (!G) return;
      if (G.scene === 'title' && !G.menu) {
        const t = performance.now(); if (t - quitAt < 2000 && App.exitApp) { App.exitApp(); return; }
        quitAt = t; if (G.toast) G.toast('Press back again to quit', '#c9c1a8'); return;
      }
      pressed.add('Escape'); keys.add('Escape'); setTimeout(() => keys.delete('Escape'), 60);
    });
    App.addListener('appStateChange', st => {
      if (!st || st.isActive) return;
      if (window.GAME && GAME.profile && GAME.save) { try { GAME.save(); } catch (e) {} }
      // (F5: the queued save lands now, and the app's own copy with it)
      try { saveFlush(); } catch (e) {}
      try { saveMirrorQueue(true); } catch (e) {}
    });
  }
  // F2: EXPORT SAVE
  if (typeof sfExport === 'function') {
    const base = sfExport;
    sfExport = async () => {
      const pr = GAME.profile || GAME.saved; if (!sfOk(pr)) { GAME.toast('No hero to export yet', '#c9c1a8'); return; }
      if (GAME.profile) GAME.save();
      const name = ((pr.look && pr.look.name) || 'hero').replace(/[^a-z0-9]+/gi, '_'), d = new Date(), stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      // (D5: the same compact save file as on the PC, savefile.js sfFileText)
      const file = `zenonia_${name}_lv${pr.lv}_${stamp}.json`, body = sfFileText(pr);
      const FS = appPlugin('Filesystem'), SH = appPlugin('Share');
      if (FS && SH) {
        try {
          const r = await FS.writeFile({ path: file, data: body, directory: 'CACHE', encoding: 'utf8' });
          await SH.share({ title: 'Zenonia save', text: 'My Zenonia hero', url: r.uri, dialogTitle: 'Keep your save somewhere safe' });
          GAME.toast(`Saved ${file}`, '#8fffb0'); return;
        } catch (e) { console.warn('app export', e); }
      }
      try { await navigator.clipboard.writeText(body); GAME.toast('Your save is copied: paste it into a note or a message to keep it safe', '#8fffb0'); }
      catch (e) { GAME.toast('This phone would not copy the save', '#ff8a8a'); }
    };
  }
}
// F5 (2026-11-27): THE APP'S OWN COPY OF THE SAVE. In the app the save is also written to the app's private storage with the
// Filesystem plugin (Directory DATA: zenonia_save.json, and every 10 minutes zenonia_save_prev.json too), which Android's own
// backup covers and the WebView's storage being cleared does not touch. At most every SAVEMIRROR.gap ms, and at once when the app
// goes to the background. At start-up, when the browser storage has no save, main.js appFileRestore brings it back.
// Fed only by real saves: it wraps saveGame, so a co-op guest's or a test's stubbed save (GAME.save, window.saveGame) never
// reaches it, and nothing is written while another hero is being put in place (sfUse, GET HERO). Inert outside the app.
// J4: each hero slot has its own pair of files (main.js APP_SAVE: zenonia_save.json for slot 1, zenonia_save_s2.json for slot 2...).
const SAVEMIRROR = { gap: 30000, last: 0, timer: null, json: null, busy: false, prevAt: 0, prevGap: 600000, fs: APPB ? appPlugin('Filesystem') : null };
const saveMirrorBlocked = () => { const G = window.GAME; return !G || !!G.heroMoving || (typeof heroMovedAway === 'function' && heroMovedAway()); };
function saveMirrorWrite() {
  SAVEMIRROR.timer = null;
  const json = SAVEMIRROR.json; if (!json || !SAVEMIRROR.fs || SAVEMIRROR.busy) return Promise.resolve(false);
  SAVEMIRROR.json = null;
  if (saveMirrorBlocked()) return Promise.resolve(false);
  SAVEMIRROR.busy = true; SAVEMIRROR.last = Date.now();
  const t = Date.now(), prev = t - SAVEMIRROR.prevAt > SAVEMIRROR.prevGap, opt = path => ({ path, data: json, directory: 'DATA', encoding: 'utf8' });
  return SAVEMIRROR.fs.writeFile(opt(APP_SAVE.file))
    .then(() => { SAVEMIRROR.okAt = Date.now(); if (prev) { SAVEMIRROR.prevAt = t; return SAVEMIRROR.fs.writeFile(opt(APP_SAVE.prev)); } })
    // (a failed write is tried again later, unless a newer save is already waiting)
    .then(() => true, e => { console.warn('App save copy failed', e); if (!SAVEMIRROR.json) SAVEMIRROR.json = json; return false; })
    .then(ok => { SAVEMIRROR.busy = false; if (SAVEMIRROR.json) saveMirrorQueue(document.hidden); return ok; });
}
function saveMirrorQueue(now) {
  if (!SAVEMIRROR.fs || !SAVEMIRROR.json) return;
  if (now) { clearTimeout(SAVEMIRROR.timer); SAVEMIRROR.timer = null; saveMirrorWrite(); return; }
  if (SAVEMIRROR.timer || SAVEMIRROR.busy) return;
  SAVEMIRROR.timer = setTimeout(saveMirrorWrite, Math.max(0, SAVEMIRROR.gap - (Date.now() - SAVEMIRROR.last)));
}
if (SAVEMIRROR.fs) {
  const sg = saveGame;
  saveGame = s => {
    const ok = sg(s);
    // (the text core.js has just written, reused; also when the browser storage was full, when this copy matters most)
    try { if (typeof sfOk !== 'function' || sfOk(s)) { SAVEMIRROR.json = SAVEQ.obj === s && SAVEQ.json ? SAVEQ.json : saveJson(s); saveMirrorQueue(document.hidden); } } catch (e) {}
    return ok;
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveMirrorQueue(true); });
}
// F6 (2026-11-27): THE SCREEN SLEEPS IN IDLE MENUS. The app kept the screen on all the time (MainActivity FLAG_KEEP_SCREEN_ON).
// Now it stays on only in play (the world or the arena with no menu open), in the few screens that play by themselves (a Layer
// scene, a summon, the credits) and while online with a friend; on the title, the hub and in menus the phone's own screen
// timeout applies again. Through the app's own ZenAwake plugin (MainActivity.java); an older APK without it keeps the screen on.
const AWAKE = { on: null, plug: APPB ? appPlugin('ZenAwake') : null, menus: new Set(['layerscene', 'gacha', 'credits', 'orfind']) };
if (AWAKE.plug) setInterval(() => {
  const G = window.GAME;
  const want = !!G && !document.hidden && !GUIDEV.el && (!!G.net || (!G.menu && (G.scene === 'world' || G.scene === 'arena')) || (!!G.menu && AWAKE.menus.has(G.menu.type)));
  if (want === AWAKE.on) return;
  AWAKE.on = want;
  try { Promise.resolve(AWAKE.plug.keep({ on: want })).catch(() => { AWAKE.on = null; }); } catch (e) { AWAKE.on = null; }
}, 1000);
// F6: THE GUIDE IN THE APP. The guide (the website's play/guide/, not copied into the APK) opened in "a new tab", which
// the app does not have. In the app it now opens over the game in a frame, with a CLOSE button (the phone's BACK closes it too).
const GUIDEV = { el: null, at: 0 };
function appGuideOpen(url) {
  if (GUIDEV.el) return;
  // (the guide is not inside the APK, to keep it small: the website's copy, play/guide/, is opened in the frame)
  if (window.ZCH_SITE) url = String(window.ZCH_SITE).replace(/\/?$/, '/') + 'play/' + String(url).replace(/^\.\//, '');
  if (navigator.onLine === false && window.GAME && GAME.toast) { GAME.toast('The guide needs the internet', '#c9c1a8'); return; }
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;inset:0;z-index:30;background:#0c0f16;';
  const fr = document.createElement('iframe'); fr.src = url; fr.title = 'Guide';
  fr.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:#0c0f16;';
  const x = document.createElement('button'); x.textContent = 'CLOSE';
  x.style.cssText = 'position:absolute;z-index:1;right:max(10px, env(safe-area-inset-right));top:max(8px, env(safe-area-inset-top));font:700 14px "Fredoka","Trebuchet MS",system-ui,sans-serif;' +
    'padding:8px 14px;border-radius:10px;border:1.5px solid #d8a850;background:rgba(18,12,8,0.92);color:#ffe9a8;';
  x.addEventListener('click', e => { e.stopPropagation(); appGuideClose(); });
  // (a tap on the guide is not a tap on the game)
  for (const ev of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'touchstart']) box.addEventListener(ev, e => e.stopPropagation());
  box.append(fr, x); document.body.appendChild(box); GUIDEV.el = box;
  try { if (typeof TOUCH !== 'undefined' && TOUCH.releaseAll) TOUCH.releaseAll(); } catch (e) {}
}
function appGuideClose() { if (GUIDEV.el) { GUIDEV.el.remove(); GUIDEV.el = null; } }
if (APPB) {
  const wo = window.open;
  window.open = function (url) {
    if (typeof url === 'string' && /^(\.\/)?guide\//.test(url)) { GUIDEV.at = performance.now(); appGuideOpen(url); return null; }
    return wo.apply(window, arguments);
  };
  // (the menus then say 'The guide opened in a new tab': not in the app)
  if (window.GAME && typeof GAME.toast === 'function') {
    const t0 = GAME.toast;
    GAME.toast = function (str) { if (str === 'The guide opened in a new tab' && performance.now() - GUIDEV.at < 1000) return; return t0.apply(this, arguments); };
  }
}
;
//# sourceMappingURL=zch_31.js.map
