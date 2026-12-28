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
