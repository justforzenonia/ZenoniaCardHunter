'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_04.js'] = 1;
// ==== js/worldgen.js ====
'use strict';
// World generation (runs before world.js): the randomized Wilds, the village of Hearthvale, and the Sun Temple arena.
//
// The Wilds are rebuilt from the decoded Zenonia maps every time the world seed changes (a new game gets a new
// seed). Each zone is a long chain of areas drawn at random from that zone's own maps — about three times as many
// areas as before, shuffled so no two neighbours repeat, set at random heights so every crossing lands somewhere
// different — and stitched west → east exactly like the old baked world (river gaps, one crossing between
// neighbours). Repeated maps get their own names ("Old Orchard II").

const WG_MAPS = D.world.maps, WG_T = 16;

// ---------------------------------------------------------------- seed
// Stable per save: the profile keeps its world seed, so the same hero always walks the same world.
const SAVE_KEY_WG = 'zenonia_card_hunters_v1';
function readWorldSeed() {
  try { const q = +new URLSearchParams(location.search).get('seed'); if (q) return q; } catch (e) {}   // a co-op guest plays in the host's world (net.js); their own seed is left alone
  try {
    const raw = localStorage.getItem(SAVE_KEY_WG);
    const pr = raw && JSON.parse(raw);
    if (pr && pr.worldSeed) return pr.worldSeed;
    const s = +localStorage.getItem('zch_world_seed');
    if (s) return s;
  } catch (e) {}
  const s = 1 + Math.floor(Math.random() * 2147483646);
  try { localStorage.setItem('zch_world_seed', String(s)); } catch (e) {}
  return s;
}
const WORLD_SEED = readWorldSeed();
function seededRng(seed) {   // mulberry32
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------------------------------------------------------------- map building helpers
function blankMap(w, h, tileset, fillTile) {
  const n = w * h;
  return { name: '', w, h, tileset, ground: new Array(n).fill(fillTile + 1), overlay: new Array(n).fill(0), objA: [], objB: [],
    solid: new Array(n).fill(0), reach: new Array(n).fill(0), spawn: [w * 8, h * 8], entry: [w * 8, h * 8], filler: fillTile + 1 };
}
const setTile = (M, x, y, tile, solid = 0) => { if (x < 0 || y < 0 || x >= M.w || y >= M.h) return; const i = y * M.w + x; M.ground[i] = (tile + 1) | (solid << 8); M.solid[i] = solid; };
const setRaw = (M, x, y, v) => { if (x < 0 || y < 0 || x >= M.w || y >= M.h) return; const i = y * M.w + x; M.ground[i] = v; M.solid[i] = (v >> 8) & 1; };
const setSolid = (M, x, y, s = 1) => { if (x < 0 || y < 0 || x >= M.w || y >= M.h) return; const i = y * M.w + x; M.solid[i] = s; M.ground[i] = (M.ground[i] & 0xff) | (s << 8); };
function objFrame(bank, fi) {
  const B = D.objects.banks[String(bank).padStart(3, '0')];
  return B && B.f[fi] != null ? D.objects.frames[B.f[fi]] : null;
}
// place an object so its sprite's bottom-centre sits at (bx, by) in pixels
function placeObj(M, bank, fi, bx, by) {
  const f = objFrame(bank, fi); if (!f) return null;
  const x = Math.round(bx - (f[4] + f[2] / 2)), y = Math.round(by - (f[5] + f[3]));
  M.objB.push([bank, fi, x, y]);
  return { x, y, w: f[2], h: f[3], left: bx - f[2] / 2 };
}
// copy a rectangle of another map's tiles (and the objects standing in it) into M
function stampMap(M, srcKey, sx, sy, w, h, dx, dy, keepObj = () => true) {
  const S = WG_MAPS[srcKey];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const tx = sx + x, ty = sy + y; if (tx < 0 || ty < 0 || tx >= S.w || ty >= S.h) continue;
    const i = ty * S.w + tx;
    setRaw(M, dx + x, dy + y, S.ground[i]);
    const j = (dy + y) * M.w + dx + x; if (j >= 0 && j < M.overlay.length) M.overlay[j] = S.overlay[i];
  }
  for (const o of S.objB) {
    const [bank, fi, ox, oy] = o;
    if (ox < sx * WG_T || ox >= (sx + w) * WG_T || oy < sy * WG_T || oy >= (sy + h) * WG_T || !keepObj(bank, fi)) continue;
    M.objB.push([bank, fi, ox + (dx - sx) * WG_T, oy + (dy - sy) * WG_T]);
  }
  for (const o of S.objA) {
    const [bank, fi, ox, oy] = o;
    if (ox < sx * WG_T || ox >= (sx + w) * WG_T || oy < sy * WG_T || oy >= (sy + h) * WG_T) continue;
    M.objA.push([bank, fi, ox + (dx - sx) * WG_T, oy + (dy - sy) * WG_T]);
  }
}
// reachable = the open area connected to (sx, sy)
function floodReach(M, sx, sy) {
  M.reach = new Array(M.w * M.h).fill(0);
  const st = [sy * M.w + sx]; if (M.solid[st[0]]) return;
  M.reach[st[0]] = 1;
  while (st.length) {
    const c = st.pop(), x = c % M.w, y = (c - x) / M.w;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (nx < 0 || ny < 0 || nx >= M.w || ny >= M.h) continue;
      const j = ny * M.w + nx; if (!M.solid[j] && !M.reach[j]) { M.reach[j] = 1; st.push(j); }
    }
  }
}

// ================================================================ the village of Hearthvale
// A small, simple town ringed by forest: a sandy main street running in from the west (where the road to the
// Wilds begins), a plaza with the Fusion Fountain, a row of merchants along the north side — Smith (weapons &
// armour), Grocer (potions, food, seeds), Card Hall (summons) and the Hunters' Guild (quests) — and your home in
// the south-east with its 7 × 3 farm beside it.
const VILLAGE = {
  W: 84, H: 40,   // (40 rows: the lake below the cliff bank is deep enough for the long pier)
  shops: [
    { id: 'smith',  bank: 13, fi: 10, bx: 9,  by: 10, npc: '104', label: 'Smith',        role: 'shop_gear', place: 'Smithy',        sym: '⚒' },
    { id: 'grocer', bank: 13, fi: 14, bx: 17, by: 10, npc: '116', label: 'Grocer',       role: 'shop_item', place: 'General Store', sym: '⚗' },
    { id: 'cards',  bank: 13, fi: 9,  bx: 31, by: 10, npc: '120', label: 'Card Oracle',  role: 'gacha',     place: 'Card Hall',     sym: '🂠' },
    { id: 'guild',  bank: 13, fi: 13, bx: 40, by: 10, npc: '111', label: 'Guild Master', role: 'quest',     place: "Hunters' Guild", sym: '' },
    { id: 'style',  bank: 13, fi: 6,  bx: 8,  by: 31, npc: '122', label: 'Stylist',      role: 'style',     place: 'Stylist',       sym: '✂' },
  ],
  home: { bank: 13, fi: 12, bx: 38, by: 31 },
  dojo: { bank: 13, fi: 1, bx: 24, by: 10 },   // the Dojo (dojo.js): a hall you walk into, between the General Store and the Card Hall
  fountain: { bx: 24, by: 18 },
  // I3 (batch 5, 2026-11-27): the Soul Altar's golden shrine (100:55) south-west of the fountain, near the Raid Herald, and the
  // Hall of Echoes' golden guardian statue (253:0) south-east of it: both on the plaza's open sand, clear of the benches,
  // the hedge ring, the spawn point and the Night Watch's spot. [tile x of its centre line (it covers tiles x - 1 and x), tile row of its base]. ztownspots.js reads them.
  soulAltar: [18, 21], echoHall: [32, 20],
  // top-left tile of each 2x2 farm plot: a 7 × 3 field right beside the house (west of it, a tile clear of the lake), a
  // one-tile path between plots; older saves keep their crops by plot number
  plots: [[15, 25], [18, 25], [21, 25], [24, 25], [27, 25], [30, 25], [33, 25], [15, 28], [18, 28], [21, 28], [24, 28], [27, 28], [30, 28], [33, 28], [15, 31], [18, 31], [21, 31], [24, 31], [27, 31], [30, 31], [33, 31]],
  board: [12, 26],   // the Farm Board (farming stats), at the field's west end
  pantry: [10, 24],  // MY CHEST (the food store), up and to the left of the Farm Board
  well: [12, 29],    // the stone well below the Farm Board: refills the watering can
  campfire: [14, 24],   // the campfire: roast farm food into snacks
  lakeY: 35, shoreY: 32,   // from lakeY down the town's south edge is lake, below a two-row cliff (33-34); shoreY is the grass shore above it (fill the watering can there)
  spawn: [24, 21], west: [5, 17],
  // the East End: neighbours' houses along the road, in art the game wasn't using yet; the farmyard buildings stand south of it
  houses: [[13, 2, 50, 10], [13, 5, 56, 10], [13, 3, 62, 10], [13, 7, 68, 10], [13, 8, 74, 10], [13, 4, 67, 28], [46, 0, 74, 28], [5, 0, 79, 25], [5, 1, 79, 31], [7, 0, 79, 10]],
  mill: [46, 13], statue: [64, 18], square: [64.5, 18.5, 7, 3.8],
  butcher: [62, 29],   // the butcher's cottage (animals.js): on the grass east of the terrace; the game's own cottage and its meat-and-cleaver sign
};
// (No longer used: the darker patches were the game's cloud-shadow tiles standing still — world.js drawCloudShadows
// now draws drifting cloud shadows instead.) Soft patches of darker grass on tileset 1's plain grass (tile 0), drawn with the tileset's own edge pieces so they
// blend in. Dark/light is decided per tile corner (a vertex grid); each tile then takes the piece whose four corners
// match. Only shapes the tileset has a piece for are kept: a tile that would need a missing piece (a diagonal, or the
// one inner corner it lacks) turns fully dark, and that repeats until every tile fits. Patches stay on plain grass
// (ok(x, y)), never touching streets, plots or buildings.
const GRASS_PIECE = {   // corners TL TR BL BR (1 = dark) -> tile(s)
  '0000': [0], '1111': [30, 30, 30, 40, 60],
  '1000': [31], '0100': [34], '0010': [51], '0001': [54],
  '1010': [35], '0101': [36], '0011': [45], '1100': [46],
  '1110': [32, 42], '1101': [43], '0111': [53, 55],
};
// C9 (2026-11-27): grassPatches() removed here, it was never called.
const LIGHT_BACKED = new Set([23, 29]);
// The decoded maps block some cells that are drawn as plain grass, with no scenery on them and no object over them
// (leftovers of the originals): invisible walls. Such cells open up here, before the world is built, and the map's
// walkable area is worked out again. Only the green lands' plain grass tiles count (never treetops, stairs or paths).
const PLAIN_GRASS = {
  1: new Set([0, 2, 3, 5, 6, 10, 11, 12, 13, 14, 15, 16, 20, 22, 23, 25, 26, 30, 31, 32, 33, 34, 35, 36, 40, 41, 42, 43, 44, 45, 46, 48, 50, 51, 52, 53, 54, 55, 58, 60, 61, 62, 63]),
  201: new Set([0, 1, 4, 7, 8, 10, 17, 18, 20, 21, 24, 27, 28, 30, 31, 32, 33, 34, 35, 36, 37, 38, 40, 41, 42, 43, 44, 45, 46, 48, 50, 51, 52, 53, 60, 61, 62, 63]),
};
function openInvisibleWalls() {
  for (const [key, M] of Object.entries(WG_MAPS)) {
    const G = PLAIN_GRASS[M.tileset]; if (!G || !/^z\d/.test(key) || !M.overlay) continue;
    const boxes = M.objA.concat(M.objB).map(([b, fi, x, y]) => { const f = objFrame(b, fi); return f && [x + f[4] - 2, y + f[5] - 2, x + f[4] + f[2] + 2, y + f[5] + f[3] + 2]; }).filter(Boolean);
    let opened = 0;
    for (let ty = 0; ty < M.h; ty++) for (let tx = 0; tx < M.w; tx++) {
      const i = ty * M.w + tx; if (!M.solid[i] || (M.overlay[i] & 0xff) || !G.has((M.ground[i] & 0xff) - 1)) continue;
      const cx = tx * WG_T + 8, cy = ty * WG_T + 8;
      if (boxes.some(([x0, y0, x1, y1]) => cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1)) continue;
      M.solid[i] = 0; M.ground[i] &= 0xff; opened++;
    }
    if (opened && M.spawn) floodReach(M, Math.floor(M.spawn[0] / WG_T), Math.floor(M.spawn[1] / WG_T));
  }
}
// Stairs that climb off a map's top or bottom edge led to the next map in the original game; here they would lead
// into the water. Each column of the stairs (within STAIR_BAND rows of that edge) takes a copy of the nearest column
// beside it that has no stair pieces — its ground, cliff art and collision — so the cliff runs on unbroken.
const STAIR_TILES = { 1: new Set([56, 57, 66, 67, 90, 93, 100, 103]) }, STAIR_BAND = 4;
function fixEdgeStairs() {
  for (const [key, M] of Object.entries(WG_MAPS)) {
    const S = STAIR_TILES[M.tileset]; if (!S || !/^z\d/.test(key) || !M.overlay) continue;
    let changed = false;
    for (const [y0, y1] of [[0, STAIR_BAND], [M.h - STAIR_BAND, M.h]]) {
      const hasStair = x => { for (let y = y0; y < y1; y++) if (S.has((M.overlay[y * M.w + x] & 0xff) - 1)) return true; return false; };
      const bad = []; for (let x = 0; x < M.w; x++) if (hasStair(x)) bad.push(x);
      for (const x of bad) {
        let src = -1;
        for (let d = 1; d < M.w && src < 0; d++) for (const c of [x - d, x + d]) if (c >= 0 && c < M.w && !hasStair(c)) { src = c; break; }
        if (src < 0) continue;
        for (let y = y0; y < y1; y++) { const i = y * M.w + x, j = y * M.w + src; M.ground[i] = M.ground[j]; M.overlay[i] = M.overlay[j]; M.solid[i] = M.solid[j]; }
        changed = true;
      }
    }
    if (changed && M.spawn) floodReach(M, Math.floor(M.spawn[0] / WG_T), Math.floor(M.spawn[1] / WG_T));
  }
}
fixEdgeStairs();
// Where the original game's path left a map, a short stub of land (cliff or ground) pokes out of the water in the
// map's outermost column, cut off at the edge. In the green lands (tileset 201, water tiles EDGE_WATER)
// such a stub — four cells or fewer of solid land in the first or last column, with water above and below — becomes water.
// (the green lands' water tiles: found by the game's own pixel test, world.js waterTile, plus the dithered sky 182–185)
const EDGE_WATER = { 201: new Set([5, 11, 12, 13, 14, 15, 16, 25, 26, 84, 88, 180, 181, 182, 183, 184, 185, 190, 191, 192, 193, 194, 195, 196, 197, 212]) }, STUB_MAX = 4;
const PURE_WATER = new Set([5, 180, 181, 182, 183, 184, 185]);   // all water, no shore in the picture
function trimEdgeStubs() {
  for (const [key, M] of Object.entries(WG_MAPS)) {
    const Wt = EDGE_WATER[M.tileset]; if (!Wt || !/^z\d/.test(key)) continue;
    const wet = (x, y) => y < 0 || y >= M.h || Wt.has((M.ground[y * M.w + x] & 0xff) - 1);
    let changed = false;
    for (const x of [0, M.w - 1]) {
      for (let y = 0; y < M.h; y++) {
        if (wet(x, y)) continue;
        let e = y; while (e < M.h && !wet(x, e)) e++;
        let solid = true; for (let k = y; k < e; k++) if (!M.solid[k * M.w + x]) solid = false;   // walkable stubs may be a crossing: keep them
        if (y > 0 && e < M.h && e - y <= STUB_MAX && solid)
          for (let k = y; k < e; k++) { const i = k * M.w + x; M.ground[i] = (180 + 1) | (1 << 8); M.overlay[i] = 0; M.solid[i] = 1; changed = true; }
        y = e;
      }
    }
    // shoreline tiles in the two outermost columns: their grass edge faces the cut, a thin green strip in the water
    for (const x of [0, 1, M.w - 2, M.w - 1]) for (let y = 0; y < M.h; y++) {
      const i = y * M.w + x, t = (M.ground[i] & 0xff) - 1;
      if (Wt.has(t) && !PURE_WATER.has(t)) { M.ground[i] = (180 + 1) | (M.ground[i] & 0xff00); M.overlay[i] = 0; changed = true; }
    }
    if (changed && M.spawn) floodReach(M, Math.floor(M.spawn[0] / WG_T), Math.floor(M.spawn[1] / WG_T));
  }
}
trimEdgeStubs();
// The green lands' water (EDGE_WATER) is walkable in some decoded maps — you could stroll out across a lake,
// and a river crossing could land on it. It becomes solid (bridges and decks, flag 0x20, stay walkable), and a thin
// strip of land in a map's outermost column with water just inside it becomes water too. A map where that would cut
// land off from its spawn keeps its water as it was.
function solidWater() {
  for (const [key, M] of Object.entries(WG_MAPS)) {
    const Wt = EDGE_WATER[M.tileset]; if (!Wt || !/^z\d/.test(key) || !M.spawn) continue;
    const g0 = M.ground.slice(), s0 = M.solid.slice(), o0 = M.overlay.slice();
    const isW = i => Wt.has((M.ground[i] & 0xff) - 1) && !((M.ground[i] >> 8) & 0x20);
    const flood = () => { const seen = new Uint8Array(M.w * M.h), st = [[Math.floor(M.spawn[0] / WG_T), Math.floor(M.spawn[1] / WG_T)]];
      while (st.length) { const [x, y] = st.pop(); if (x < 0 || y < 0 || x >= M.w || y >= M.h) continue; const i = y * M.w + x;
        if (seen[i] || M.solid[i]) continue; seen[i] = 1; st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); } return seen; };
    const before = flood();
    let changed = false;
    for (let i = 0; i < M.w * M.h; i++) if (isW(i) && !M.solid[i]) { M.solid[i] = 1; M.ground[i] = (M.ground[i] & 0xff) | (1 << 8); changed = true; }
    for (const [x, xin] of [[0, 1], [M.w - 1, M.w - 2]]) for (let y = 0; y < M.h; y++) {
      const i = y * M.w + x; if (isW(i) || !isW(y * M.w + xin)) continue;
      M.ground[i] = (180 + 1) | (1 << 8); M.overlay[i] = 0; M.solid[i] = 1; changed = true;
    }
    if (!changed) continue;
    const after = flood();
    let lost = 0; for (let i = 0; i < before.length; i++) if (before[i] && !after[i] && !Wt.has((g0[i] & 0xff) - 1) && !isW(i)) lost++;
    if (lost) { for (let i = 0; i < g0.length; i++) { M.ground[i] = g0[i]; M.solid[i] = s0[i]; M.overlay[i] = o0[i]; } continue; }   // this map needs its water to get around
    floodReach(M, Math.floor(M.spawn[0] / WG_T), Math.floor(M.spawn[1] / WG_T));
  }
}
solidWater();
openInvisibleWalls();
// THE SUN TEMPLE (z3m): its walls were cut-out objects that stand alone once the rest of the fortress is gone, which left patched edges, stray wall pieces,
// shadows of walls long gone, and bands of floor still marked solid. It stands in open water: the top and left edges are that water, the crossing from Frostmere
// comes in on rows 27-30, and the floor inside the great hall is clear. The long wall to the south, the pedestals and the east wall stay.
function tidySunTemple() {
  const M = WG_MAPS.z3m; if (!M) return;
  const set = (x, y, g, o, s) => { const i = y * M.w + x; M.ground[i] = (M.ground[i] & 0xff00) | (g + 1); M.overlay[i] = o; M.solid[i] = s; };
  const water = (x, y) => { const i = y * M.w + x; M.ground[i] = (180 + 1) | (1 << 8); M.overlay[i] = 0; M.solid[i] = 1; };
  for (let y = 0; y < 4; y++) for (let x = 0; x < M.w; x++) water(x, y);
  for (let y = 4; y < M.h; y++) for (const x of [0, 1]) { if (y >= 27 && y <= 30) set(x, y, 80, 0, 0); else water(x, y); }
  const STRAY = new Set([99, 113, 114, 115, 116, 120, 121]);
  for (let y = 4; y <= 30; y++) for (let x = 2; x <= 29; x++) {
    const i = y * M.w + x, t = (M.ground[i] & 0xff) - 1;
    if (STRAY.has(t) || (x >= 26 && (M.overlay[i] & 0xff))) set(x, y, 80, 0, 0);
    else if (M.solid[i] && !(M.overlay[i] & 0xff) && (t === 80 || t === 81)) M.solid[i] = 0;
  }
  for (let y = 4; y < M.h; y++) { const i = y * M.w + M.w - 1; if (((M.ground[i] & 0xff) - 1) < 0) set(M.w - 1, y, 80, 0, 1); }   // (three blank cells on the east edge)
  M.objB = M.objB.filter(o => o[3] >= 4 * WG_T);   // nothing stands out in the water
  floodReach(M, Math.floor(M.spawn[0] / WG_T), Math.floor(M.spawn[1] / WG_T));
}
tidySunTemple();
// DRESSING FROM ZENONIA'S OWN VILLAGE (the decoded map `town`, which the game doesn't use): its hedge rows (246/247 with a
// 250 cap on the row above), picket fences (177 rails, 187 at the end), and the small things by its houses: barrels 230,
// stumps 39, rocks 29, pebbles 26, mushrooms 179, white flowers 47. Laid as the same overlay tiles, on a random stream of
// their own, clear of the streets, plots, doors, lamps, the farm's tools and everyone's spots (folk.js, folkday.js, world.js).
const VILLAGE_DRESS = {
  keep: [[52, 32], [4, 15], [60, 20], [22, 22], [62, 22], [10, 20], [20, 15], [35, 16], [44, 22], [54, 20], [61, 15], [70, 22], [76, 16], [22, 21], [11, 27], [13, 30], [24, 24], [46, 16], [62, 20], [70, 13]],
  gardens: { n: 4, w: [5, 8], h: [4, 5] },   // hedged gardens like the original's: a hedge border (open at the front), flowers inside
  fences: [],                                // (none by the farm: along the plaza's south rim they ran into the benches and hedges)
  props: 70,
};
function villageDressing(M, V, busy, inSand) {
  const X = seededRng(0x7a11e), D = VILLAGE_DRESS, W = V.W, keep = [V.board, V.pantry, V.campfire, V.well, V.spawn, V.west, ...D.keep, ...V.shops.map(S => [S.bx + 1, S.by])];
  const ov = (x, y) => M.overlay[y * W + x] & 0xff;
  const ok = (x, y) => x >= 3 && y >= 4 && x < W - 3 && y < V.shoreY && !M.solid[y * W + x] && !ov(x, y) && !busy.has(x + ',' + y) && !inSand(x + 0.5, y + 0.5)
    && !V.plots.some(([px, py]) => x >= px - 1 && x <= px + 2 && y >= py - 1 && y <= py + 2) && !keep.some(([kx, ky]) => Math.abs(kx - x) <= 1 && Math.abs(ky - y) <= 1);
  const lay = (x, y, t, solid) => { M.overlay[y * W + x] = t + 1; if (solid) setSolid(M, x, y, 1); busy.add(x + ',' + y); };   // (the overlay layer, over the grass)
  // HEDGED GARDENS: a rectangle of clear grass gets a hedge border (its top row capped with 250 on the row above), a
  // two-tile opening in the middle of its front, and white flowers, mushrooms and pebbles inside
  const G = D.gardens, hedgeAt = (x, y) => lay(x, y, (x * 7 + y) % 3 ? 246 : 247, true);
  for (let k = 0, tries = 0; k < G.n && tries < 600; tries++) {
    const w = G.w[0] + Math.floor(X() * (G.w[1] - G.w[0] + 1)), h = G.h[0] + Math.floor(X() * (G.h[1] - G.h[0] + 1)), x0 = 3 + Math.floor(X() * (W - 6 - w)), y0 = 5 + Math.floor(X() * (V.shoreY - 6 - h)), x1 = x0 + w - 1, y1 = y0 + h - 1, gap = Math.floor((x0 + x1) / 2);
    let fits = true; for (let y = y0 - 1; y <= y1 + 1 && fits; y++) for (let x = x0 - 1; x <= x1 + 1; x++) if (!ok(x, y)) { fits = false; break; }   // (a tile of clear grass all round, the cap row and the way in included)
    if (!fits) continue;
    for (let x = x0; x <= x1; x++) { hedgeAt(x, y0); M.overlay[(y0 - 1) * W + x] = 250 + 1; if (x !== gap && x !== gap + 1) hedgeAt(x, y1); else busy.add(x + ',' + y1); }
    for (let y = y0 + 1; y < y1; y++) { hedgeAt(x0, y); hedgeAt(x1, y); }
    for (let y = y0 + 1; y < y1; y++) for (let x = x0 + 1; x < x1; x++) { const r = X(); if (r < 0.45) lay(x, y, 47, false); else if (r < 0.55) lay(x, y, 179, false); else if (r < 0.62) lay(x, y, 26, false); else busy.add(x + ',' + y); }
    k++;
  }
  for (const [x0, x1, y] of D.fences) { let run = []; const end = () => { if (run.length > 1) run.forEach((x, k) => lay(x, y, k === run.length - 1 ? 187 : 177, true)); run = []; };
    for (let x = x0; x <= x1; x++) { if (ok(x, y)) run.push(x); else end(); } end(); }
  const PROPS = [[230, true, 3], [39, true, 3], [29, true, 3], [26, false, 4], [179, false, 3], [47, false, 4]];   // [tile, solid, weight]
  const tot = PROPS.reduce((a, p) => a + p[2], 0), pickProp = () => { let r = X() * tot; for (const p of PROPS) { r -= p[2]; if (r <= 0) return p; } return PROPS[0]; };
  const homes = [...V.shops, V.home, ...V.houses.map(([b, fi, bx, by]) => ({ bx, by }))];
  for (let k = 0, tries = 0; k < D.props && tries < 900; tries++) {   // most beside a house (a barrel or stump at its corner), the rest out on the grass
    let x, y; if (X() < 0.55) { const H = homes[Math.floor(X() * homes.length)]; x = H.bx + (X() < 0.5 ? -3 : 3) + Math.floor(X() * 2) * (X() < 0.5 ? -1 : 1); y = H.by - 1 + Math.floor(X() * 2); }
    else { x = 3 + Math.floor(X() * (W - 6)); y = 4 + Math.floor(X() * (V.lakeY - 6)); }
    if (!ok(x, y)) continue; const [t, solid] = pickProp();
    if (solid) { let open = true; for (let dy = -1; dy <= 1 && open; dy++) for (let dx = -1; dx <= 1; dx++) if (M.solid[(y + dy) * W + x + dx]) { open = false; break; } if (!open) continue; }   // (a solid one only on open grass: never plugging a way between two things)
    lay(x, y, t, solid); k++;
  }
}
// THE BANK, after the river in Zenonia's own village: below the grass shore (V.shoreY, where the farm ends) a two-row
// cliff drops to the lake: its grass lip (107/108), then its lower face (118/117), then the water from V.lakeY. A plank
// pier (the village's own bridge planks, 12:0, stacked 7 px apart) runs from the shore down the cliff and out over the
// lake to a wide platform at the end, with a lamp either side of its foot, and a picket fence runs along the cliff top
// away from the farm, the house, the pier and the angler. The watering can and the fishing work from the shore and the
// pier (home.js nearLake).
// (2026-11-20, the user: "remove this" of the pier: pierOn false, no planks, no platform, the cliff below stays solid; the two lamps
// stay on the shore. The watering can and fishing still work from the shore.)
const VILLAGE_BANK = { pierOn: false, pier: 46, deck: 3, fences: [[4, 12], [57, 66], [70, 80]] };   // deck: the platform's rows at the far end
function villageBank(M, V) {
  const W = V.W, s = V.shoreY, P = VILLAGE_BANK.pier, end = V.H - 1, deck0 = end - VILLAGE_BANK.deck + 1;
  for (let x = 0; x < W; x++) { setTile(M, x, s + 1, x % 2 ? 108 : 107, 1); setTile(M, x, s + 2, x % 2 ? 117 : 118, 1); }
  const walk = (x, y) => setSolid(M, x, y, 0), plank = (cx, y0, y1) => { for (let py = y0 * WG_T - 2; py < (y1 + 1) * WG_T - 4; py += 7) M.objA.push([12, 0, cx, py + 6]); };   // (a plank is drawn 14 px either side of cx)
  if (VILLAGE_BANK.pierOn) {
    for (let y = s + 1; y <= end; y++) for (const x of [P, P + 1]) walk(x, y);   // the walk: two columns from the cliff top to the end
    plank((P + 1) * WG_T, s + 1, deck0 - 1);
    for (let y = deck0; y <= end; y++) for (let x = P - 2; x <= P + 3; x++) walk(x, y);   // the platform: six columns wide
    for (let k = 0; k < 4; k++) plank((P - 2) * WG_T + 14 + Math.round(k * (6 * WG_T - 28) / 3), deck0, end);   // (four columns of 28 px planks, overlapping, cover the six tiles with no water showing between)
  }
  placeObj(M, 6, 2, (P - 1) * WG_T + 8, s * WG_T + 14); setSolid(M, P - 1, s, 1);
  placeObj(M, 6, 2, (P + 2) * WG_T + 8, s * WG_T + 14); setSolid(M, P + 2, s, 1);
  for (const [x0, x1] of VILLAGE_BANK.fences) for (let x = x0; x <= x1; x++) { M.overlay[s * W + x] = (x === x1 ? 187 : 177) + 1; setSolid(M, x, s, 1); }
}
// HEARTHVALE'S TERRACE (2026-11-18, the user: towns "closer to the original zenonia towns", Hearthvale hand-built in that style): the
// meadow south of the road, between the farm and the East End, rises as a raised garden like the original town's, built from the same
// tiles_1 pieces the Wilds' plateaus use (plateaus.js PLAT_SETS[1]: the grassy lip, cliff sides, a two-row rock face and grass stairs in
// the middle of the face). What stood there (the little hedge pen, a lamp) goes; pines stand along its back, bushes at its corners and
// flowers along its foot. Its rim and face are solid (Hearthvale isn't a generated map, so world.js openBareWalls leaves them).
const HV_TERRACE = { x: 45, y: 21, w: 14, h: 8 };
function villageTerrace(M, V) {
  const { x: x0, y: y0, w, h } = HV_TERRACE, F = 2, sx = x0 + Math.floor(w / 2) - 1, alt = (a, i) => a[i % a.length];
  const put = (x, y, g, o, solid) => { const i = y * M.w + x; M.ground[i] = ((g == null ? 0 : g) + 1) | (solid << 8); M.overlay[i] = o == null ? 0 : o + 1; M.solid[i] = solid; };
  // clear the ground: whatever stands in it or just round it (the pen's bushes, a lamp, a tree)
  const px0 = (x0 - 1) * WG_T, px1 = (x0 + w + 1) * WG_T, py0 = (y0 - 1) * WG_T, py1 = (y0 + h + 1) * WG_T;
  M.objB = M.objB.filter(o => { const f = objFrame(o[0], o[1]); if (!f) return true; const cx = o[2] + f[4] + f[2] / 2, by = o[3] + f[5] + f[3]; return !(cx >= px0 && cx < px1 && by >= py0 && by < py1 + 8); });
  for (let y = y0 - 1; y <= y0 + h; y++) for (let x = x0 - 1; x <= x0 + w; x++) put(x, y, 0, null, 0);
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const cx = x - x0, cy = y - y0, L = cx === 0, R = cx === w - 1, fr = cy - (h - F);
    if (cy === 0) put(x, y, 0, L ? 76 : R ? 79 : alt([77, 78], cx), 1);                                   // the lip along its top
    else if (fr === 0) put(x, y, L ? 86 : R ? 89 : alt([107, 108], cx), L ? 106 : R ? 109 : null, 1);    // the rock face, upper row
    else if (fr === 1) put(x, y, L ? 96 : R ? 99 : alt([117, 118], cx), L ? 116 : R ? 119 : null, 1);    // and lower row
    else if (L) put(x, y, alt([86, 96], cy), null, 1);                                                    // the west side
    else if (R) put(x, y, alt([89, 99], cy), null, 1);                                                    // the east side
    else put(x, y, 0, null, 0);                                                                           // the high ground
  }
  for (let k = 0; k < F; k++) for (let j = 0; j < 2; j++) put(sx + j, y0 + h - F + k, [[56, 57], [66, 67]][k][j], null, 0);   // the stairs
  // dressing in the maps' own objects: pines along the back, a bush up top near each front corner, bushes round its foot corners,
  // flowers along its foot (never in front of the stairs)
  const add = (b, fi, tx, ty, dx = 0) => M.objB.push([b, fi, Math.round(tx * WG_T + 8 + dx - (objFrame(b, fi)[4] + objFrame(b, fi)[2] / 2)), Math.round(ty * WG_T + 14 - (objFrame(b, fi)[5] + objFrame(b, fi)[3]))]);
  for (const tx of [x0 + 2, x0 + 4, x0 + w - 5, x0 + w - 3]) add(1, 2, tx, y0 + 1);
  add(11, 0, x0 + 2, y0 + h - F - 2); add(11, 1, x0 + w - 3, y0 + h - F - 2);
  add(11, 1, x0 - 1, y0 + h - 1, -6); add(11, 0, x0 + w, y0 + h - 1, 6);
  for (const [tx, fi] of [[x0 + 1, 0], [x0 + 3, 2], [x0 + w - 4, 1], [x0 + w - 2, 0]]) add(66, fi, tx, y0 + h, 0);
}
// HEDGES AND FENCES, as the original town lines its roads and yards: a hedge is a row of round bushes in the tiles' own overlay
// pieces (250 the round cap on the row above, 247 the top half, 246 the bottom half below it), solid; a fence is a run of 177 ending in 187.
// Hedge runs go along both sides of the road, only on free grass (no lane, plot, lamp, bench, door or anything standing), 2-5 bushes
// long with a gap between; short fence runs stand beside each East End house. All by tile, so they join as the originals' do.
function villageHedges(M, V, inSand) {
  const W = M.w, occ = new Set();
  for (const o of M.objB.concat(M.objA || [])) { const f = objFrame(o[0], o[1]); if (!f) continue;
    for (let y = Math.floor((o[3] + f[5]) / WG_T); y <= Math.floor((o[3] + f[5] + f[3] - 1) / WG_T); y++) for (let x = Math.floor((o[2] + f[4]) / WG_T); x <= Math.floor((o[2] + f[4] + f[2] - 1) / WG_T); x++) occ.add(x + ',' + y); }
  const pts = [V.board, V.pantry, V.campfire, V.well, V.spawn, V.west, [V.statue[0], V.statue[1]]], T0 = HV_TERRACE;
  const free = (x, y) => x >= 3 && y >= 3 && x < W - 3 && y < V.shoreY && !M.solid[y * W + x] && !(M.overlay[y * W + x] & 0xff) && !inSand(x + 0.5, y + 0.5) && !inSand(x + 0.5, y + 1.2) && !inSand(x + 0.5, y - 0.2) && !inSand(x - 0.3, y + 0.5) && !inSand(x + 1.3, y + 0.5)   /* (the sand and its rim are painted over the tiles: a bush beside a lane was sliced, 2026-11-20 "bush cut off") */
    && !occ.has(x + ',' + y) && !V.plots.some(([px, py]) => x >= px - 1 && x <= px + 2 && y >= py - 1 && y <= py + 2) && !pts.some(([a, b]) => Math.abs(a - x) <= 1 && Math.abs(b - y) <= 1)
    && !(x >= T0.x - 1 && x <= T0.x + T0.w && y >= T0.y - 1 && y <= T0.y + T0.h);
  const lay = (x, y, o, solid) => { const i = y * W + x; M.overlay[i] = o + 1; if (solid) { M.solid[i] = 1; M.ground[i] = (M.ground[i] & 0xff) | (1 << 8); } };
  // 247's bush is cut flat along its top edge: the round cap (250) always goes on the row above it, as in the gardens.
  // (2026-11-18, "clipped bushes": the rows had no cap, and every third top was a bare 250 cap with no bush under it)
  for (const yT of [14, 21]) {   // the rows just above and below the road (the bush's top row, then its bottom row)
    let run = 0;
    for (let x = 3; x < W - 3; x++) {
      const ok = free(x, yT) && free(x, yT + 1) && !M.solid[(yT - 1) * W + x] && !(M.overlay[(yT - 1) * W + x] & 0xff) && !(yT === 14 && M.solid[(yT + 2) * W + x]);
      if (ok && run < 5) { M.overlay[(yT - 1) * W + x] = 250 + 1; lay(x, yT, 247, true); lay(x, yT + 1, 246, true); run++; }
      else { if (run === 1) { const px = x - 1; M.overlay[(yT - 1) * W + px] = 0; M.overlay[yT * W + px] = 0; M.overlay[(yT + 1) * W + px] = 0; for (const yy of [yT, yT + 1]) { M.solid[yy * W + px] = 0; M.ground[yy * W + px] &= 0xff; } }   // (a lone bush looks lost)
        run = ok ? -1 : 0; }   // (after five, a gap of one)
    }
  }
  for (const [, , bx, by] of V.houses.filter(h => h[3] < 20)) for (const [x0, x1] of [[bx - 5, bx - 3], [bx + 3, bx + 5]]) {   // the East End's yards
    if (![...Array(x1 - x0 + 1).keys()].every(k => free(x0 + k, by))) continue;
    for (let x = x0; x <= x1; x++) lay(x, by, x === x1 ? 187 : 177, true);
  }
}
function buildVillageMap() {
  const V = VILLAGE, M = blankMap(V.W, V.H, 1, 0), R = seededRng(7);
  M.name = 'Hearthvale';
  // ground: light grass (soft patches of darker grass are laid over it once the streets are in, see grassPatches)
  for (let y = 0; y < V.H; y++) for (let x = 0; x < V.W; x++) setTile(M, x, y, 0);
  // the sandy ground (west road, the round plaza, lanes to every door), as in Zenonia's own towns: soft-edged shapes
  // that world.js paints over the grass with the tileset's sand (M.sandShapes, in tiles), not square tiles.
  // ['rect', x0, y0, x1, y1, corner radius] · ['ellipse', cx, cy, rx, ry]
  const SH = M.sandShapes = [['rect', 0, 16.4, V.W - 3.4, 19.6, 1.4], ['ellipse', V.fountain.bx + 0.5, 18.5, 9.5, 5.4], ['ellipse', ...V.square]];
  for (const S of V.shops) SH.push(S.by < 20 ? ['rect', S.bx - 1.1, S.by - 0.6, S.bx + 2.1, 17, 0.9] : ['rect', S.bx - 1.1, 18.5, S.bx + 2.1, S.by + 0.6, 0.9]);
  SH.push(['rect', V.home.bx - 1.1, 18.5, V.home.bx + 2.1, V.home.by + 0.6, 0.9]);
  SH.push(['rect', V.dojo.bx - 1.1, V.dojo.by - 0.6, V.dojo.bx + 2.1, 17, 0.9]);
  for (const [, , bx, by] of V.houses) SH.push(by < 20 ? ['rect', bx - 1.1, by - 0.6, bx + 2.1, 17, 0.9] : ['rect', bx - 1.1, 18.5, bx + 2.1, by + 0.6, 0.9]);
  // (cobbled yards for the East End were tried, 2026-11-18: tiles_1's cobble set has a darker grass rim made for the original's darker
  // ground, and on Hearthvale's light grass it showed as dark boxes. Sand lanes kept.)
  const inSand = (x, y) => SH.some(s => s[0] === 'rect' ? x >= s[1] && x <= s[3] && y >= s[2] && y <= s[4] : ((x - s[1]) / s[3]) ** 2 + ((y - s[2]) / s[4]) ** 2 <= 1);
  // farm: the plots are plain grass on the map; home.js draws their soil (rough, tilled or wet) over it
  for (const [px, py] of V.plots) for (let y = 0; y < 2; y++) { setTile(M, px, py + y, 0); setTile(M, px + 1, py + y, 0); }
  setSolid(M, V.board[0], V.board[1], 1); setSolid(M, V.pantry[0], V.pantry[1], 1); setSolid(M, V.campfire[0], V.campfire[1], 1);
  // forest ring: a solid 3-tile band, open only where the west road leaves town; the south side is a lake instead
  // (a walkable grassy shore row, then water)
  for (let y = 0; y < V.H; y++) for (let x = 0; x < V.W; x++) {
    const edge = x < 3 || y < 3 || x >= V.W - 3 || y >= V.lakeY;
    if (y >= V.lakeY) setTile(M, x, y, 120);   // tileset 1's open water (drawn as Zenonia 2 water); before setSolid, which it would reset
    if (edge && !(x < 3 && y >= 14 && y <= 21)) setSolid(M, x, y, 1);   // the west opening matches the gap in the trees (rows 14–21)
  }
  const tree = (tx, ty, k) => placeObj(M, 1, k, tx * WG_T + 8, ty * WG_T + 14);
  for (let x = 0; x < V.W; x += 2) { tree(x, 1, 2); tree(x + 1, 2, 1); }
  for (let y = 4; y < V.lakeY - 1; y += 2) {
    if (!(y >= 14 && y <= 20)) { tree(1, y, 2); tree(0, y + 1, 1); }
    tree(V.W - 2, y, 2); tree(V.W - 1, y + 1, 1);
  }
  // no invisible walls: a tile of the forest band (above the lake) blocks only where a tree's trunk stands — the
  // lower part of its picture; you walk under the treetops (beside the west bridge, for one)
  const treeAt = (tx, ty) => M.objB.some(([b, fi, x, y]) => { const f = objFrame(b, fi); if (!f || +b !== 1) return false;
    const cx = tx * WG_T + 8, cy = ty * WG_T + 8; return cx >= x + f[4] - 2 && cx <= x + f[4] + f[2] + 2 && cy >= y + f[5] + f[3] - 18 && cy <= y + f[5] + f[3] + 2; });
  for (let y = 0; y < V.lakeY; y++) for (let x = 0; x < V.W; x++)
    if ((x < 3 || y < 3 || x >= V.W - 3) && M.solid[y * V.W + x] && !treeAt(x, y)) setSolid(M, x, y, 0);
  villageBank(M, V);
  // buildings: the sprite stands on its bottom line; its lower body blocks walking, the door is the middle of the front
  const building = (b, fi, bx, by) => {
    const o = placeObj(M, b, fi, bx * WG_T + 8, by * WG_T);
    const f = objFrame(b, fi), wT = Math.round(f[2] / WG_T), hT = Math.min(4, Math.round(f[3] * 0.55 / WG_T));
    for (let y = by - hT; y < by; y++) for (let x = bx - Math.floor(wT / 2); x <= bx + Math.floor((wT - 1) / 2); x++) setSolid(M, x, y, 1);
    return o;
  };
  for (const S of V.shops) building(S.bank, S.fi, S.bx, S.by);
  building(V.home.bank, V.home.fi, V.home.bx, V.home.by);
  building(V.dojo.bank, V.dojo.fi, V.dojo.bx, V.dojo.by);
  for (const [b, fi, bx, by] of V.houses) building(b, fi, bx, by);
  building(58, 0, V.mill[0], V.mill[1]);
  building(13, 5, V.butcher[0], V.butcher[1]); placeObj(M, 60, 5, (V.butcher[0] - 1) * WG_T + 4, V.butcher[1] * WG_T + 1);   // the butcher's (2026-11-18: it was a painted stall, the user found it out of place)
  placeObj(M, 39, 0, V.statue[0] * WG_T + 8, V.statue[1] * WG_T); for (let x = V.statue[0] - 1; x <= V.statue[0] + 1; x++) setSolid(M, x, V.statue[1] - 1, 1);
  // the Fusion Fountain in the plaza
  placeObj(M, 11, 2, V.fountain.bx * WG_T + 8, V.fountain.by * WG_T - 6);
  for (let y = V.fountain.by - 4; y < V.fountain.by; y++) for (let x = V.fountain.bx - 3; x <= V.fountain.bx + 3; x++) setSolid(M, x, y, 1);
  // dressing, after Zenonia's own town square: a ring of round hedges and flower shrubs around the plaza (open where
  // the road and the lanes come in), lamp posts in pairs along the road, benches on the plaza, clumps of pines on the
  // grass, flowers, a well by the home, a picket fence at the farm's corners
  const busy = new Set();   // tiles already used by a piece of dressing
  const put = (b, fi, tx, ty, solid, dy = 14) => {
    const k = tx + ',' + ty; if (busy.has(k) || M.solid[ty * V.W + tx] || inSand(tx + 0.5, ty + 0.5)) return false;
    if (V.plots.some(([px, py]) => tx >= px - 1 && tx <= px + 2 && ty >= py - 1 && ty <= py + 2)) return false;
    if ([V.board, V.pantry, V.campfire, V.well, V.spawn, V.west].some(([x, y]) => Math.abs(x - tx) <= 1 && Math.abs(y - ty) <= 1)) return false;
    busy.add(k); placeObj(M, b, fi, tx * WG_T + 8, ty * WG_T + dy); if (solid) setSolid(M, tx, ty, 1); return true;
  };
  const fx0 = V.fountain.bx + 0.5, n = 36;
  for (let i = 0; i < n; i++) {   // the hedge ring
    const a = i / n * Math.PI * 2, tx = Math.floor(fx0 + Math.cos(a) * 10.6), ty = Math.floor(18.5 + Math.sin(a) * 6.4);
    if (ty >= 15 && ty <= 20) continue;   // the road passes through east and west
    put(11, i % 4 === 2 ? 1 : 0, tx, ty, true);
  }
  for (const lx of [5, 36, 59, 77]) { put(6, 0, lx, 15, true, 2); put(6, 0, lx, 21, true, 2); }   // lamps where the ways meet, a pair either side of the road (2026-11-18: no longer a pair every few tiles and by every shop door: the original lights its crossings, hedges line the rest)
  for (const [bx, by] of [[20, 14], [29, 14], [20, 22], [29, 22], [60, 22], [69, 22]]) placeObj(M, 6, 1, bx * WG_T + 8, by * WG_T + 12);   // benches
  for (const [tx, ty] of [[22, 5], [24, 4], [26, 6], [23, 8], [27, 9], [25, 10], [5, 23], [4, 25], [6, 27],
    [44, 22], [43, 24], [44, 26], [44, 7], [35, 4], [13, 4], [4, 7], [34, 23], [49, 4], [59, 4], [65, 5], [71, 4], [77, 5], [80, 14], [70, 23], [72, 25], [62, 24], [80, 22]]) put(1, 2, tx, ty, true);   // pine clumps (whole trees)
  placeObj(M, 42, 0, V.well[0] * WG_T + 8, V.well[1] * WG_T + 14); setSolid(M, V.well[0], V.well[1], 1); busy.add(V.well.join(','));   // the well below the Farm Board (placed directly: dressing keeps clear of it)
  for (const [tx, ty] of [[10, 21], [15, 22], [33, 21], [41, 20], [11, 13], [37, 12], [20, 11], [29, 11], [8, 27], [41, 25], [52, 13], [58, 12], [65, 13], [71, 12], [64, 24], [76, 22]]) put(66, (tx + ty) % 3, tx, ty, false, 12);   // flowers
  for (const [tx, ty] of [[17, 24], [31, 24], [3, 12], [45, 15]]) put(43, 0, tx, ty, false, 12);
  villageDressing(M, V, busy, inSand);
  villageTerrace(M, V);
  villageHedges(M, V, inSand);
  // I3 (batch 5): placed after the dressing so its seeded layout is unchanged; each stands on its own solid base tiles
  // (2026-11-27, the user picked option C from a mock-up: the gold box 100:55 read as furniture) the Soul Altar is the white
  // soul-wisp shrine 305:0 between two soul-flame braziers 256:2, shifted a little east so the west brazier clears the bush
  { const ax = V.soulAltar[0] * WG_T, ay = V.soulAltar[1] * WG_T + 14;
    placeObj(M, 305, 0, ax + 6, ay); placeObj(M, 256, 2, ax - 16, ay - 2); placeObj(M, 256, 2, ax + 28, ay - 2);
    setSolid(M, V.soulAltar[0] - 1, V.soulAltar[1], 1); setSolid(M, V.soulAltar[0], V.soulAltar[1], 1); setSolid(M, V.soulAltar[0] + 1, V.soulAltar[1], 1); }
  placeObj(M, 253, 0, V.echoHall[0] * WG_T, V.echoHall[1] * WG_T + 14); setSolid(M, V.echoHall[0] - 1, V.echoHall[1], 1); setSolid(M, V.echoHall[0], V.echoHall[1], 1);
  M.spawn = [V.spawn[0] * WG_T + 8, V.spawn[1] * WG_T + 8];
  M.entry = [V.west[0] * WG_T + 8, V.west[1] * WG_T + 8];
  floodReach(M, V.spawn[0], V.spawn[1]);
  M.filler = 198;   // dense forest canopy outside town (stored as tile + 1)
  WG_MAPS.vtown = M;
  return M;
}

// ================================================================ the outpost towns
// A small village at the far (western) end of every zone, on the road between it and the next: a house you can buy
// (with a waystone in front of it), a farm beside it with a well, lamps along the road. Safe like Hearthvale: no
// monsters, no fighting. Town i stands after zone i (the last one past the Sun Temple, at the end of the world).
const OUTPOST_TOWNS = [
  { name: 'Mossbrook', price: 50000, sub: 'a mossy village at the edge of the Verdant Fields' },
  { name: 'Duskhollow', price: 100000, sub: 'lanterns in the twilight woods' },
  { name: 'Cloudhold', price: 150000, sub: 'a stone-walled stop beyond the Skyreach Isles' },
  { name: 'Frostmere', price: 200000, sub: 'the last hearth at the end of the world', where: 'The last town, past the Sunscorch Desert and the Sun Temple' },
  { name: 'Mirage Springs', price: 250000, sub: 'palm shade and cool water in the middle of the sands', where: 'The oasis town halfway across the Sunscorch Desert' },   // (the Sunscorch Desert's oasis town, halfway along it: desert.js)
];
const OUTPOST = {
  W: 70, H: 30, road: [15, 20],                   // the road's rows (open through the forest at both ends)
  spawn: [20, 17],
};
// the merchants (Hearthvale keeps its own shops): each trades from their doorstep
const OUTPOST_SHOP = {
  weapon: { bank: 13, fi: 10, npc: '104', label: 'Weaponsmith', role: 'shop_weapon', sym: '⚔' },
  armor:  { bank: 13, fi: 11, npc: '108', label: 'Armorer',     role: 'shop_armor',  sym: '◈' },
  item:   { bank: 13, fi: 14, npc: '116', label: 'Item Shop',   role: 'shop_item',   sym: '⚗' },
  inn:    { bank: 13, fi: 0,  npc: '107', label: 'Innkeeper',   role: 'inn',         sym: 'INN' },
};
const farmRow = (x0, y0) => [0, 1, 2, 3, 4].flatMap(k => [[x0 + k * 3, y0]]).concat([0, 1, 2, 3, 4].map(k => [x0 + k * 3, y0 + 3]));
// EACH TOWN ITS OWN PLACE: where the house for sale, its farm and well, the waystone, the square and the four shops
// stand (every building north of the road, its door onto it; the road itself is shared, so the crossings still meet
// it). Plot numbers stay 0–9, so crops planted earlier keep their numbers.
//   Mossbrook  — the farming village: shops at the west gate, the house and a big farm to the east
//   Duskhollow — inn and smithy by the west gate, the house in the middle, its farm across the road
//   Cloudhold — a market quarter in the west, a walled field mid-town, the house and inn to the east
//   Frostmere  — the house near the west gate with its field across the road, shops strung out east
const OUTPOST_LAYOUTS = [
  { home: 54, stone: [57.6, 17.4], plots: farmRow(37, 6), well: [35, 8], square: [24, 17.5, 6.5, 4], shops: { item: 10, inn: 18, weapon: 26, armor: 32 }, dojo: 61, flowers: 26, pines: 10, houses: [[5, 38], [8, 44], [7, 66]] },
  { home: 27, stone: [30.6, 17.4], plots: farmRow(30, 22), well: [46, 23], square: [38, 17.5, 5, 3.6], shops: { inn: 9, weapon: 17, armor: 45, item: 52 }, dojo: 36, flowers: 10, pines: 18, lamps: 5, houses: [[8, 22], [5, 58], [7, 64]] },
  { home: 46, stone: [49.6, 17.4], plots: farmRow(27, 6), well: [24, 7], square: [34, 17.5, 6.5, 4], shops: { weapon: 8, armor: 15, item: 21, inn: 59 }, dojo: 53, flowers: 8, pines: 12, houses: [[5, 30], [8, 36], [7, 65]] },
  { home: 17, stone: [20.6, 17.4], plots: farmRow(8, 22), well: [24, 23], square: [31, 17.5, 6, 4], shops: { armor: 9, weapon: 40, inn: 48, item: 56 }, dojo: 34, flowers: 12, pines: 22, houses: [[8, 23], [5, 28], [7, 63]] },
  //   Mirage Springs — the oasis in the middle: shops round the square by the west gate, the house to the east, its field north of the road
  { home: 54, stone: [57.6, 17.4], plots: farmRow(37, 6), well: [35, 8], square: [24, 17.5, 6.5, 4], shops: { item: 10, inn: 18, weapon: 26, armor: 32 }, dojo: 61, flowers: 0, pines: 12, houses: [[5, 38], [8, 44], [7, 66]] },
];
// EACH TOWN ITS OWN LAND: the ground and trees of the zone it stands in, and what it is known for (tree: bank, then
// the frames for the outer and inner rows of the forest ring)
//   Mossbrook  — windmills turning over the fields, washing on the line
//   Duskhollow — built under the giant hollow trees, spirit lamps glowing among them
//   Cloudhold — in the clouds (skyify): pale paving, cloud trees round it and at both gates, flowers down the road
//   Frostmere  — snow and igloos, ice crystals, a frozen well
const TOWN_LOOK = [
  { ts: 1, base: 0, tree: [1, 1, 2], flowers: true, filler: 198 }, { ts: 1, base: 0, tree: [1, 1, 2], flowers: true, filler: 198 },
  { ts: 8, base: 104, tree: [201, 0, 1], flowers: false, filler: 105, sand: 29, sandRim: ['rgba(255,110,30,0.22)', '#7a5040'], pathTint: 'rgba(255,120,40,0.16)' },
  { ts: 6, base: 11, tree: [40, 1, 1], flowers: false, filler: 12, cobble: true, sand: 11, sandRim: ['rgba(140,160,210,0.25)', '#ffffff'], pathTint: 'rgba(80,100,160,0.2)' },
  { ts: 3, base: 11, tree: [28, 1, 1], flowers: false, filler: 11, sand: 84, sandRim: ['rgba(160,110,40,0.3)', '#f0d898'], pathTint: null, pondTiles: true },   // (the desert: palms for its ring, packed-sand roads, its pond laid from the desert's own pond tiles)
];
const TOWN_PIECES = [
  [[58, 0, 8, 26, 1], [296, 0, 61, 26, 1], [58, 0, 34, 26, 1], [59, 0, 19, 23, 1], [59, 0, 47, 23, 1], [55, 11, 26, 24, 1], [60, 0, 13, 23, 0], [60, 0, 54, 23, 0]],
  [[46, 2, 12, 25, 1], [46, 3, 58, 25, 1], [201, 1, 22, 24, 1], [201, 0, 25, 26, 1], [201, 1, 50, 24, 1], [201, 0, 53, 25, 1], [55, 11, 7, 23, 1], [248, 0, 63, 23, 1]],
  [[201, 0, 7, 26, 1], [201, 0, 62, 26, 1], [202, 0, 16, 23, 0], [202, 1, 22, 23, 0], [202, 0, 28, 23, 0], [202, 1, 41, 23, 0], [202, 0, 47, 23, 0], [202, 1, 53, 23, 0], [201, 1, 34, 26, 1], [202, 1, 12, 23, 0], [202, 0, 57, 23, 0]],   // (Cloudhold is in the clouds now: cloud trees at its gates and flowers along the road; the foundry engines, statues and lava rocks went with the ash)
  [[41, 3, 34, 25, 2], [41, 1, 44, 25, 1], [41, 0, 51, 24, 1], [41, 2, 60, 25, 1], [264, 0, 27, 25, 0], [264, 7, 40, 26, 0], [264, 0, 64, 23, 0], [254, 0, 56, 26, 0], [50, 5, 30, 23, 0]],
  [[28, 1, 33, 22, 0], [28, 1, 48, 22, 0], [28, 1, 34, 27, 0], [28, 1, 47, 27, 0], [245, 2, 12, 25, 1], [245, 3, 62, 25, 1], [255, 2, 22, 23, 0], [255, 2, 58, 23, 0], [248, 0, 6, 23, 0], [28, 0, 52, 25, 0], [28, 0, 29, 25, 0]],   // (Mirage Springs: palms round its pond, buttes at both ends, golden pillars)
];
const TOWN_POND = [[40.5, 24.2, 3.6, 2.2], null, null, [28, 6.8, 4, 2], [40.5, 24.4, 5.2, 2.6]];
// ORIGINAL TOWNS (the user's pick, 2026-11-15: "make towns closer to the original zenonia towns"): a town listed here is
// Zenonia 1's own hand-made town map instead of a generated strip: its crossroads and fountain square, hedged gardens,
// terraces, river and bridges. The map is cropped to fit the world's height (WG top/rows), its east-west road through the
// square is the town's road (both crossings land on it), and its own buildings take the town's parts: the shops are the
// original's shop buildings (the same pictures our shops use), the house for sale and the Dojo are picked by picture and
// place, every other house is a townsfolk home. The farm is cleared in its old hedged garden (ten plots, as every town
// has: the farm list is shared by all towns, so the count must not change).
//   bld: [bank, fi, roughly the picture's left edge in tiles]   farm.clear: [x0, y0, x1, y1] in the cropped map, laid as plain
//   grass; farm.trees: a wider box whose standing things go too (the tree line below the garden hid the farm's lower row)
const ORIG_TOWNS = {
  // (rows 57: to the original's own bottom, 2026-11-20 "bad tile placement": at 53 the south bank was sliced into a strip, the stairs
  // down the cliff led into the water and the east meadow ended in a straight line; now the stairs reach the south bank and the
  // meadow ends on its own cliff)
  0: { src: 'town', top: 3, rows: 57, edge: 3, dropTiles: [236, 240], road: [23, 28], spawn: [18, 27], elderRow: 29, angler: [8, 37],   // (the forest above is cropped only 3 rows: 6 cut through the old north gate)
    home: [13, 2, 5.6], dojo: [7, 0, 36.4], shops: { weapon: [13, 10, 9.4], armor: [13, 11, 33.4], item: [13, 14, 13.4], inn: [13, 0, 37.5] },
    farm: { clear: [4, 5, 20, 11], at: [5, 5], trees: [4, 5, 20, 14] }, well: [20, 7], stone: [16, 24], square: [22.5, 25.5, 5, 3], drop: ['7:1'],
    // the butcher (worldgen.js butcherHouse): the original town's own butcher's shop, 13:9, its meat sign part of its picture
    butcher: { own: [13, 9] },
    // nudge: [bank, fi, source x, dx px] a picture moved sideways, its solid tiles and door with it (2026-12-07, the user: "houses
    // overlapping in town"): the house by the Inn stood 16 px inside the Inn's wider picture
    nudge: [[13, 2, 536, -16]],
    // sink: boxes [x0, y0, x1, y1] (cropped map tiles) turned to lake, with everything standing in them (2026-11-20, the user circled
    // them: "remove those areas"): the west islet with the tent camp and its plank bridge, and the south bank reached down the stairs.
    // waterAt: a lake cell to copy the water from. stairsShut: the cliff cells the stairs ran down, made solid again.
    sink: [[0, 41, 12, 53], [11, 44, 14, 46], [13, 51, 32, 56]], waterAt: [6, 53], stairsShut: [[22, 47, 23, 51]],
    // fill: [x0, y0, x1, y1, from] cells given back as land, each row copied from column `from` + (x - x0) of the same row (2026-11-20,
    // the user circled the square notch the plank-bridge box left in the shore: "fill this in"): grass beside the bank, and the cliff
    // face below it carried one tile further west, its end cap with it
    fill: [[13, 44, 14, 46, 15], [13, 47, 14, 50, 14]],
    // tiles: single cells set to one of the map's own cliff pieces, [x, y, stored tile] (picture + 1, as the map keeps them; solid). The user: "add side to the edge like the
    // rest of the edge" and "add edge here to" (2026-11-20): the straight grass-to-water side left by the filled notch gets the
    // cliff's side pieces (94 / 104: water on the left), with the cliff face carried along its top to turn the corner; and where
    // the south sink box broke the diagonal cliff east of the old stairs, the missing step is put back (corner, face, bottom)
    tiles: [[10, 40, 109], [11, 40, 108], [12, 40, 109], [13, 40, 92], [13, 41, 95], [13, 42, 105], [13, 43, 95], [13, 44, 105], [13, 45, 95], [13, 46, 105],
      [30, 51, 121], [31, 51, 111], [32, 51, 108], [31, 52, 121], [32, 52, 123]] },
  // Duskhollow: Zenonia 1's village (map 011), whole: its west way in at the top, its east way out across the middle; the farm
  // in the open meadow at its heart. Its six buildings are exactly the town's six: the house for sale is the village's own
  // (the same picture), the hall is the Dojo, the other four the shops.
  1: { src: 'z0c', top: 0, rows: 34, road: [3, 14], spawn: [21, 14], elderRow: 21, angler: [22, 26],
    home: [13, 12, 4.6], dojo: [7, 0, 19.5], shops: { weapon: [13, 13, 24.5], armor: [13, 5, 3.4], item: [13, 8, 3.4], inn: [13, 5, 6.4] },
    farm: { clear: [3, 12, 19, 17], at: [4, 12], trees: [3, 13, 19, 18], keepGround: true }, well: [19, 18], ownWell: true, stone: [22, 10], square: [17, 21, 4, 3], drop: ['7:1'],
    // dropAt: single objects left out, [bank, x, y] in the source map's pixels (the two crates against the inn's fence, 2026-11-20)
    dropAt: [[17, 168, 443], [17, 184, 443],
      [17, 312, 363], [26, 327, 367], [17, 344, 363],
      // (and the rock and the small pine where the butcher's cottage stands, 2026-12-05)
      [2, 156, 304], [1, 148, 318]],
    // the butcher (worldgen.js butcherHouse): the village has no spare house, so a cottage 13:5 is built for him on the grass between
    // the field and the Armorer, Item Shop and Inn, its door opening south toward them
    butcher: { at: [9, 22] },
    // shopAt: a shop's own cottage moved to [bx, by] (2026-12-07, the user: "houses overlapping in town"): the Armorer's stood
    // behind the Item Shop with its door under the shop's roof; it now stands beside the butcher's, a tile apart, its door on the
    // same walk. A pine fills the yard it left.
    shopAt: { armor: [13, 22] }, plantAt: [[3, 25]],
    // dojoShift: the Dojo picture moved this many px (its wider picture ran 5 px into the Weapon Shop)
    dojoShift: -6,
    // the bridges land on the village's own ways out: west at the top (rows 3-6), east across the middle (rows 13-17); both used to aim at row 9 and the east one cut through the cliff (2026-11-20)
    crossW: [3, 6], crossE: [13, 17],
    // the Dojo in the other towns' dojo hall (13:1), not the village's small red hall (2026-11-20, the user: "doesnt look like a dojo from other towns")
    dojoAs: [13, 1] },
};
const ORIG_LAYOUT = {};
function origLayout(i) {
  if (ORIG_LAYOUT[i]) return ORIG_LAYOUT[i];
  const O = ORIG_TOWNS[i], S = WG_MAPS[O.src]; if (!S) return null;
  const nud = o => ((O.nudge || []).find(n => +o[0] === n[0] && o[1] === n[1] && o[2] === n[2]) || [0, 0, 0, 0])[3];
  const door = o => { const f = objFrame(o[0], o[1]); return { bank: +o[0], fi: o[1], bx: (o[2] + nud(o) + f[4] + f[2] / 2 - 8) / WG_T, by: (o[3] + f[5] + f[3]) / WG_T - O.top }; };
  const pickB = ([b, fi, x]) => S.objB.find(o => +o[0] === b && o[1] === fi && Math.abs(o[2] / WG_T - x) < 1.5);
  const used = new Set(), take = d => { const o = pickB(d); if (o) used.add(o); return o ? door(o) : null; };
  const home = take(O.home), dojo = take(O.dojo), shops = Object.entries(O.shops).map(([k, d]) => {
    const S = { ...OUTPOST_SHOP[k], ...take(d), bank: OUTPOST_SHOP[k].bank, fi: OUTPOST_SHOP[k].fi }, at = O.shopAt && O.shopAt[k], o = at && pickB(d);
    if (o) Object.assign(S, { bx: at[0], by: at[1], move: { b: +o[0], fi: o[1], x: o[2], y: o[3] - O.top * WG_T } });   // (shopAt: its own picture, moved; buildOrigTown)
    return S; });
  const houses = S.objB.filter(o => +o[0] === 13 && !used.has(o) && o[3] / WG_T >= O.top).map(door);
  return (ORIG_LAYOUT[i] = { W: S.w, H: O.rows, road: O.road, spawn: O.spawn, home, dojo, shops, houses, plots: farmRow(O.farm.at[0], O.farm.at[1]), well: O.well, stone: O.stone,
    square: O.square, flowers: 0, pines: 0, lamps: 7, elderRow: O.elderRow, angler: O.angler, orig: true, butcherSpec: O.butcher });
}
function buildOrigTown(i) {
  const O = ORIG_TOWNS[i], V = withButcher(origLayout(i)), S = WG_MAPS[O.src], TL = TOWN_LOOK[i], M = blankMap(S.w, O.rows, S.tileset, 0);
  M.name = OUTPOST_TOWNS[i].name; M.town = true; M.road = O.road; M.noTrim = true; if (O.crossW) M.roadW = O.crossW; if (O.crossE) M.roadE = O.crossE;
  const drop = new Set(O.drop || []), [fx0, fy0, fx1, fy1] = O.farm.trees || O.farm.clear, [cx0, cy0, cx1, cy1] = O.farm.clear;
  const inFarm = (b, fi, ox, oy) => { const f = objFrame(b, fi); if (!f) return false; const cx = (ox + f[4] + f[2] / 2) / WG_T, by = (oy + f[5] + f[3]) / WG_T - O.top; return cx >= fx0 && cx <= fx1 + 1 && by >= fy0 && by <= fy1 + 1; };
  stampMap(M, O.src, 0, O.top, S.w, O.rows, 0, 0, (b, fi) => !drop.has(+b + ':' + fi));
  // (stampMap keeps what stands inside by its picture's top corner; a tree whose top pokes above the crop still stands in the town)
  for (const o of S.objB) { const f = objFrame(o[0], o[1]); if (!f || o[3] >= O.top * WG_T || o[3] + f[5] + f[3] <= O.top * WG_T + 4 || drop.has(+o[0] + ':' + o[1])) continue; M.objB.push([o[0], o[1], o[2], o[3] - O.top * WG_T]); }
  if (O.dropAt) M.objB = M.objB.filter(([b, fi, x, y]) => !O.dropAt.some(([db, dx, dy]) => +b === db && x === dx && y + O.top * WG_T === dy));
  // nudge (ORIG_TOWNS[i].nudge): the picture slides dx px; the solid tiles of its footprint slide with it (whole tiles), and the
  // tiles it leaves open again unless another building's picture covers them
  for (const [nb, nf, nx, ndx] of O.nudge || []) {
    const o = M.objB.find(o => +o[0] === nb && o[1] === nf && o[2] === nx), f = o && objFrame(nb, nf); if (!f) continue;
    const dt = Math.round(ndx / WG_T), tx0 = Math.floor((o[2] + f[4] + 8) / WG_T), tx1 = Math.floor((o[2] + f[4] + f[2] - 8) / WG_T), ty0 = Math.floor((o[3] + f[5] + 8) / WG_T), ty1 = Math.floor((o[3] + f[5] + f[3] - 1) / WG_T);
    const under = (tx, ty) => M.objB.some(q => { if (q === o || +q[0] !== 13) return false; const g = objFrame(q[0], q[1]); const px = tx * WG_T + 8, py = ty * WG_T + 8; return g && px >= q[2] + g[4] && px < q[2] + g[4] + g[2] && py >= q[3] + g[5] && py < q[3] + g[5] + g[3]; });
    const pat = []; for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) pat.push([x, y, M.solid[y * M.w + x]]);
    for (const [x, y] of pat) if (!under(x, y)) setSolid(M, x, y, 0);
    for (const [x, y, v] of pat) if (x + dt >= 0 && x + dt < M.w) setSolid(M, x + dt, y, under(x + dt, y) ? 1 : v);
    o[2] += ndx;
  }
  if (O.sink) {   // areas turned to lake: the water copied from O.waterAt, solid, and whatever stood there gone (the stairs down to them too)
    const wk = O.waterAt[1] * M.w + O.waterAt[0], wg = M.ground[wk] & 0xff, inBox = (B, tx, ty) => tx >= B[0] && tx <= B[2] && ty >= B[1] && ty <= B[3];
    for (const B of O.sink) for (let y = B[1]; y <= B[3]; y++) for (let x = B[0]; x <= B[2]; x++) { const k = y * M.w + x; if (x < M.w && y < M.h) { M.ground[k] = wg | (1 << 8); M.overlay[k] = 0; M.solid[k] = 1; } }
    const boxes = O.sink.concat(O.stairsShut || []);
    const standsIn = ([b, fi, x, y]) => { const f = objFrame(b, fi); if (!f) return false; const tx = (x + f[4] + f[2] / 2) / WG_T, ty = (y + f[5] + f[3] - 2) / WG_T; return boxes.some(B => inBox(B, Math.floor(tx), Math.floor(ty))); };
    M.objA = M.objA.filter(o => !standsIn(o)); M.objB = M.objB.filter(o => !standsIn(o));
    for (const B of O.stairsShut || []) for (let y = B[1]; y <= B[3]; y++) for (let x = B[0]; x <= B[2]; x++) M.solid[y * M.w + x] = 1;
  }
  if (O.fill) {   // land given back (copied from the stamped original before the lake was cut, so the copy is the real shore)
    const S0 = blankMap(S.w, O.rows, S.tileset, 0); stampMap(S0, O.src, 0, O.top, S.w, O.rows, 0, 0, () => false);
    for (const [x0, y0, x1, y1, from] of O.fill) for (let y = y0; y <= y1; y++) for (let x = x1; x >= x0; x--) {
      const k = y * M.w + x, j = y * M.w + from + (x - x0); M.ground[k] = S0.ground[j]; M.overlay[k] = S0.overlay[j]; M.solid[k] = S0.solid[j];
    }
  }
  if (O.tiles) for (const [x, y, t] of O.tiles) { const k = y * M.w + x; M.ground[k] = (M.ground[k] & ~0xff) | t; M.overlay[k] = 0; M.solid[k] = 1; }
  M.objB = M.objB.filter(([b, fi, x, y]) => !inFarm(b, fi, x, y + O.top * WG_T)); M.objA = M.objA.filter(([b, fi, x, y]) => !inFarm(b, fi, x, y + O.top * WG_T));
  // the top edge: the original's top rows were never meant to be seen (half empty), so a band of the town's own pines closes it, as the
  // generated towns' forest does (O.edge rows, solid under them)
  if (O.dropTiles) for (let k = 0; k < M.w * M.h; k++) if (O.dropTiles.includes((M.overlay[k] & 0xff) - 1)) M.overlay[k] = 0;   // (stone wall caps left on the cliff top by the crop: the wall they topped is cut away)
  const voids = new Set(); for (let k = 0; k < M.w * M.h; k++) if (!(M.ground[k] & 0xff)) voids.add(k);
  { // each empty cell takes the ground of the nearest real cell (spreading out ring by ring), so it blends with what is round it
    let front = [...voids]; const done = new Set(); for (let k = 0; k < M.w * M.h; k++) if (!voids.has(k)) done.add(k);
    while (front.length) { const next = [];
      for (const k of front) { const x = k % M.w, y = (k - x) / M.w; let src = -1;
        for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const nx = x + dx, ny = y + dy, j = ny * M.w + nx; if (nx >= 0 && ny >= 0 && nx < M.w && ny < M.h && done.has(j) && !(dy === -1 && false)) { src = j; break; } }
        if (src < 0) { next.push(k); continue; } }
      const fixed = []; for (const k of front) { if (next.includes(k)) continue; const x = k % M.w, y = (k - x) / M.w;
        for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const j = (y + dy) * M.w + x + dx; if (x + dx >= 0 && y + dy >= 0 && x + dx < M.w && y + dy < M.h && done.has(j)) { M.ground[k] = (M.ground[j] & 0xff) | (1 << 8); M.solid[k] = 1; M.overlay[k] = 0; fixed.push(k); break; } } }
      for (const k of fixed) done.add(k); if (!fixed.length) break; front = next; } }   // (only the empty cells: the original's own forest stays)
  {
    const covered = (px, py) => M.objB.some(([b, fi, x, y]) => { const f = objFrame(b, fi); return f && px >= x + f[4] && px <= x + f[4] + f[2] && py >= y + f[5] && py <= y + f[5] + f[3]; });
    for (let y = 1; y < M.h; y++) for (let x = (y % 2); x < M.w; x += 2) { const k = (y % 2) ? 1 : 2, px = x * WG_T + 8, py = y * WG_T + 14; if (voids.has(y * M.w + x) && !covered(px, py - 10)) placeObj(M, TL.tree[0], TL.tree[k], px, py); } }   // (only where the original top is empty, and nothing already stands)
  // trees standing in front of a building (their picture over its front) go, and the ground under their trunk opens: the original
  // map has pines right before some doors, which read as trees in the way
  // dojoAs: the original's hall (and its stone step, 7:1) swapped for the towns' dojo picture at the same door; the pines its wider
  // picture now covers go, and its lower rows are solid as the generated towns' buildings are (worldgen.js building)
  if (O.dojoAs && V.dojo) {
    const D = V.dojo, dx = D.bx * WG_T + 8, dy = D.by * WG_T, [nb, nf] = O.dojoAs, nfr = objFrame(nb, nf);
    M.objB = M.objB.filter(([b, fi, x, y]) => { const f = objFrame(b, fi); if (!f) return true; const cx = x + f[4] + f[2] / 2, by = y + f[5] + f[3];
      if (+b === D.bank && fi === D.fi && Math.abs(cx - dx) < 4 && Math.abs(by - dy) < 4) return false;
      if (+b === 7 && fi === 1 && Math.abs(cx - dx) < 40 && Math.abs(by - dy) < 40) return false;
      if (+b === 1 && cx > dx + nfr[4] - 4 && cx < dx + nfr[4] + nfr[2] + 4 && by > dy + nfr[5] && by < dy + 12) return false;
      return true; });
    placeObj(M, nb, nf, dx + (O.dojoShift || 0), dy); D.bank = nb; D.fi = nf;
    const wT = Math.round(nfr[2] / WG_T), hT = Math.min(4, Math.round(nfr[3] * 0.55 / WG_T)), bx = Math.round(D.bx), by = Math.round(D.by);
    for (let y = by - hT; y < by; y++) for (let x = bx - Math.floor(wT / 2); x <= bx + Math.floor((wT - 1) / 2); x++) setSolid(M, x, y, 1);
  }
  // a town with no spare house: the butcher's cottage is built (butcherHouse, ORIG_TOWNS[i].butcher.at), solid as the other buildings
  if (V.butcher && V.butcher.add) {
    const B = V.butcher, f = objFrame(B.bank, B.fi), wT = Math.round(f[2] / WG_T), hT = Math.min(4, Math.round(f[3] * 0.55 / WG_T));
    placeObj(M, B.bank, B.fi, B.bx * WG_T + 8, B.by * WG_T);
    for (let y = B.by - hT; y < B.by; y++) for (let x = B.bx - Math.floor(wT / 2); x <= B.bx + Math.floor((wT - 1) / 2); x++) setSolid(M, x, y, 1);
  }
  // shopAt: a shop's own cottage taken from where it stood (its footprint stays solid: the yard it leaves is closed in) and built
  // at its new door, solid as the butcher's
  const added = [];
  if (V.butcher && V.butcher.add) added.push(V.butcher);
  for (const S of V.shops) if (S.move) {
    const { b, fi, x, y } = S.move, f = objFrame(b, fi); M.objB = M.objB.filter(o => !(+o[0] === b && o[1] === fi && o[2] === x && o[3] === y));
    for (let ty = Math.floor((y + f[5] + 8) / WG_T); ty <= Math.floor((y + f[5] + f[3] - 1) / WG_T); ty++) for (let tx = Math.floor((x + f[4] + 8) / WG_T); tx <= Math.floor((x + f[4] + f[2] - 8) / WG_T); tx++) setSolid(M, tx, ty, 1);
    const wT = Math.round(f[2] / WG_T), hT = Math.min(4, Math.round(f[3] * 0.55 / WG_T));
    placeObj(M, b, fi, S.bx * WG_T + 8, S.by * WG_T);
    for (let ty = S.by - hT; ty < S.by; ty++) for (let tx = S.bx - Math.floor(wT / 2); tx <= S.bx + Math.floor((wT - 1) / 2); tx++) setSolid(M, tx, ty, 1);
    added.push({ bank: b, fi, bx: S.bx, by: S.by });
  }
  // a pine or rock whose picture runs into a built cottage goes (the trunk tile opens): the cottages were dropped on open grass with
  // the original's trees round them, and a pine half over a roof read as two things stacked
  if (added.length) {
    const ab = added.map(B => { const f = objFrame(B.bank, B.fi), x = B.bx * WG_T + 8 + f[4], y = B.by * WG_T + f[5]; return [x, y, x + f[2], y + f[3]]; });
    M.objB = M.objB.filter(([b, fi, x, y]) => { if (+b !== 1 && +b !== 2) return true; const f = objFrame(b, fi); if (!f) return true;
      const x0 = x + f[4], y0 = y + f[5], x1 = x0 + f[2], y1 = y0 + f[3];
      const hit = ab.some(([a0, b0, a1, b1]) => Math.min(x1, a1) - Math.max(x0, a0) > 4 && Math.min(y1, b1) - Math.max(y0, b0) > 4);
      if (hit) setSolid(M, Math.floor((x0 + f[2] / 2) / WG_T), Math.floor((y1 - 4) / WG_T), 0);
      return !hit; });
  }
  for (const [px, py] of O.plantAt || []) { placeObj(M, TL.tree[0], TL.tree[1], px * WG_T + 8, py * WG_T + 14); setSolid(M, px, py, 1); }
  const blds = M.objB.filter(([b, fi]) => +b === 13 || (+b === 7 && fi === 0)).map(([b, fi, x, y]) => { const f = objFrame(b, fi); return [x + f[4], y + f[5], x + f[4] + f[2], y + f[5] + f[3]]; });
  M.objB = M.objB.filter(([b, fi, x, y]) => { if (+b !== 1) return true; const f = objFrame(b, fi); if (!f) return true;
    const tx0 = x + f[4], ty0 = y + f[5], tx1 = tx0 + f[2], ty1 = ty0 + f[3];
    const hit = blds.some(([a0, b0, a1, b1]) => tx0 < a1 - 6 && tx1 > a0 + 6 && ty0 < b1 && ty1 > b1 - 4 && ty1 < b1 + 40);
    if (hit) { const cx = Math.floor((tx0 + f[2] / 2) / WG_T), cy = Math.floor((ty1 - 4) / WG_T); setSolid(M, cx, cy, 0); }
    return !hit; });
  // thin the pines: one whose picture mostly lies under another's (over half of it) goes; the forests stay thick but no tree is
  // drawn on top of another (the user found the stacked trees messy). Their trunk tiles stay solid: they stand in the woods.
  const pines = M.objB.filter(([b]) => +b === 1).map(o => { const f = objFrame(o[0], o[1]); return f && { o, x0: o[2] + f[4], y0: o[3] + f[5], x1: o[2] + f[4] + f[2], y1: o[3] + f[5] + f[3], a: f[2] * f[3] }; }).filter(Boolean).sort((p1, p2) => p2.y1 - p1.y1);
  const keep = [], gone = new Set();
  for (const P of pines) { if (keep.some(K => Math.max(0, Math.min(P.x1, K.x1) - Math.max(P.x0, K.x0)) * Math.max(0, Math.min(P.y1, K.y1) - Math.max(P.y0, K.y0)) > P.a * 0.5)) gone.add(P.o); else keep.push(P); }
  M.objB = M.objB.filter(o => !gone.has(o));
  // the field, in the map's own grass: the garden's own open ground tiles, mixed as they were (home.js draws the soil on it); the
  // hedge's rounded top on the row above goes too
  const hist = {}; for (let y = cy0; y <= cy1; y++) for (let x = cx0; x <= cx1; x++) { const k = y * M.w + x; if (!M.solid[k] && !(M.overlay[k] & 0xff)) hist[M.ground[k] & 0xff] = (hist[M.ground[k] & 0xff] || 0) + 1; }   // (sampled in the garden itself: the roads are open ground too)
  const grassT = +Object.entries(hist).sort((a, b) => b[1] - a[1])[0][0] - 1;   // (one tile: a random mix of its shades showed as a checker)
  { const todo = new Set(); for (let y = cy0; y <= cy1; y++) for (let x = cx0; x <= cx1; x++) { const k = y * M.w + x; M.overlay[k] = 0; if (!O.farm.keepGround) setTile(M, x, y, grassT); else if (M.solid[k]) todo.add(k); }   // (a garden field is all one grass; keepGround: a meadow field keeps its own ground, only cells that had something on them are filled)   // (keepGround: open ground keeps its tile, for a field in an open meadow)
    // a cell that had something on it takes the ground of an open neighbour (ring by ring), so no square patch shows
    for (let pass = 0; pass < 30 && todo.size; pass++) { const fixed = [];
      for (const k of todo) { const x = k % M.w, y = (k - x) / M.w; for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const nx = x + dx, ny = y + dy, j = ny * M.w + nx;
        if (nx >= cx0 - 1 && ny >= cy0 - 1 && nx <= cx1 + 1 && ny <= cy1 + 1 && nx >= 0 && ny >= 0 && nx < M.w && ny < M.h && !todo.has(j) && !M.solid[j]) { fixed.push([k, M.ground[j] & 0xff]); break; } } }
      if (!fixed.length) break; for (const [k, v] of fixed) { M.ground[k] = v; M.solid[k] = 0; todo.delete(k); } }
    for (const k of todo) { const x = k % M.w; setTile(M, x, (k - x) / M.w, grassT); } }   // (open ground keeps its own tile: the original's paths and patches run on through the field)
  if (cy0 > 0) for (let x = cx0; x <= cx1; x++) M.overlay[(cy0 - 1) * M.w + x] = 0;
  if (!O.ownWell) { placeObj(M, 42, 0, V.well[0] * WG_T + 8, V.well[1] * WG_T + 14); setSolid(M, V.well[0], V.well[1], 1); }   // (ownWell: the map has its own, at V.well)
  // the butcher's sign by its cottage door (butcherHouse)
  if (V.butcher) butcherSign(M, V.butcher);
  M.spawn = [V.spawn[0] * WG_T + 8, V.spawn[1] * WG_T + 8]; M.entry = M.spawn.slice();
  floodReach(M, V.spawn[0], V.spawn[1]);
  // the town's chest and campfire: the open tiles nearest the well, clear of any picture, off the farm (as the generated towns)
  const boxes = M.objA.concat(M.objB).map(([b, fi, x, y]) => { const f = objFrame(b, fi); return f && [x + f[4], y + f[5], x + f[4] + f[2], y + f[5] + f[3]]; }).filter(Boolean);
  const clear = (x, y) => { const px = x * WG_T + 8, py = y * WG_T + 8; return !boxes.some(([a, b, c, d]) => px + 22 > a && px - 22 < c && py + 12 > b && py - 26 < d); };
  const onFarm = (x, y) => V.plots.some(([px, py]) => x >= px - 1 && x <= px + 2 && y >= py - 1 && y <= py + 2);
  const open = (x, y) => !M.solid[y * M.w + x] && M.reach[y * M.w + x] && M.reach[(y + 1) * M.w + x] && !onFarm(x, y) && clear(x, y) && Math.hypot(x - V.well[0], y - V.well[1]) >= 2 && Math.hypot(x - V.well[0], y - V.well[1] - 2.5) >= 3;   // (nor on the Farm Board, 40 px below the well: Mossbrook's chest stood in front of it, 2026-11-20)
  const tiles = []; for (let y = 2; y < M.h - 2; y++) for (let x = 2; x < M.w - 2; x++) if (open(x, y)) tiles.push([x, y]);
  tiles.sort((a, b) => Math.hypot(a[0] - V.well[0], a[1] - V.well[1]) - Math.hypot(b[0] - V.well[0], b[1] - V.well[1]));
  const camp = OUTPOST_CAMP[i] = [tiles[0]]; camp.push(tiles.find(t => Math.hypot(t[0] - camp[0][0], t[1] - camp[0][1]) >= 3) || tiles[1]);
  for (const [x, y] of camp) setSolid(M, x, y, 1);
  M.filler = TL.filler;
  townOverlapCheck(M);
  WG_MAPS['otown' + i] = M;
  return M;
}
// THE OVERLAP CHECK (2026-12-07, the user: "new added houses overlapping in town"): two building pictures (13:*, the Dojo 7:0)
// running more than 4 px into each other are reported in the console when a town is built, so a layout change that jams a house
// into another shows at once. M.overlaps keeps the list for tests.
function townOverlapCheck(M) {
  const bs = M.objB.filter(([b, fi]) => +b === 13 || (+b === 7 && fi === 0)).map(([b, fi, x, y]) => { const f = objFrame(b, fi); return f && [b + ':' + fi, x + f[4], y + f[5], x + f[4] + f[2], y + f[5] + f[3]]; }).filter(Boolean);
  M.overlaps = [];
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const A = bs[i], B = bs[j];
    const ox = Math.min(A[3], B[3]) - Math.max(A[1], B[1]), oy = Math.min(A[4], B[4]) - Math.max(A[2], B[2]);
    if (ox > 4 && oy > 4) M.overlaps.push([A[0], A[1], A[2], B[0], B[1], B[2], ox, oy]); }
  if (M.overlaps.length) console.warn('town ' + M.name + ': building pictures overlap', JSON.stringify(M.overlaps));
  return M.overlaps;
}
// THE BUTCHER IN EVERY TOWN (2026-12-05, the user: "add butcher in every town"): each outpost's spare cottage 13:5, the same
// cottage as Hearthvale's butcher (VILLAGE.butcher), becomes its butcher's; failing that, the spare house nearest the farm.
// buildOutpostMap and buildOrigTown hang the meat-and-cleaver sign 60:5 beside its door, as Hearthvale's has. It follows the
// layout, so a new town layout keeps its butcher as long as it has a spare house.
// An original-map town says which (ORIG_TOWNS[i].butcher): own, a house of its own already a butcher's (its sign in its picture:
// no sign is added), or at, a spot [bx, by] where buildOrigTown builds the cottage. A town with no 13:5 and no such entry has none.
function butcherHouse(V) {
  const Sp = V.butcherSpec, H = V.houses || [];
  if (Sp && Sp.at) return { bank: 13, fi: 5, bx: Sp.at[0], by: Sp.at[1], add: true };
  if (Sp && Sp.own) { const h = H.find(h => +h.bank === Sp.own[0] && +h.fi === Sp.own[1]); if (h) { h.signed = true; return h; } }
  return H.find(h => +h.bank === 13 && +h.fi === 5) || null;
}
const withButcher = V => { if (!('butcher' in V)) { V.butcher = butcherHouse(V); if (V.butcher) V.butcher.butcher = true; } return V; };
// the sign: left of the door, where worldgen.js puts Hearthvale's (the cottage's door is the middle of its front)
const butcherSign = (M, B) => { if (!B.signed) placeObj(M, 60, 5, Math.round((B.bx - 1) * WG_T + 4), Math.round(B.by * WG_T + 1)); };
function outpostLayout(i) {
  if (ORIG_TOWNS[i]) { const L0 = origLayout(i); if (L0) return withButcher(L0); }
  const L = OUTPOST_LAYOUTS[i] || OUTPOST_LAYOUTS[0];
  return withButcher({ ...OUTPOST, home: { bank: 13, fi: 12, bx: L.home, by: 14 }, dojo: { bank: 13, fi: L.noDojo ? 6 : 1, bx: L.dojo, by: 14 },   /* (a town with no dojo master yet: a plain house there) */ plots: L.plots, well: L.well, stone: L.stone, square: L.square,
    shops: Object.entries(L.shops).map(([k, bx]) => ({ ...OUTPOST_SHOP[k], bx, by: 14 })), houses: L.houses.map(([fi, bx]) => ({ bank: 13, fi, bx, by: 14 })), flowers: L.flowers, pines: L.pines, lamps: L.lamps || 7 });
}
const OUTPOST_CAMP = [];
const OUTPOST_BARE = { Cloudhold: { top: true, bottom: true } };   // generated towns that leave out their top / bottom tree rows
// POND TILES (the desert's oases and its town): tiles_3's own pond set, chosen per cell by which neighbours are water: open
// water 57, shores 82/83 (top), 92/93 (bottom), 56/66 (left), 59/69 (right), outer corners 46 49 76 79, inner corners 47 48 77 78.
// Cells too thin for a shore (water on neither side) are dropped first, so every edge has a piece.
function layPondTiles(M, cellList) {
  const W = M.w, Wt = new Set(cellList), has = (x, y) => Wt.has(y * W + x);
  for (let changed = true; changed;) { changed = false; for (const i of [...Wt]) { const x = i % W, y = (i - x) / W; if ((!has(x - 1, y) && !has(x + 1, y)) || (!has(x, y - 1) && !has(x, y + 1))) { Wt.delete(i); changed = true; } } }
  for (const i of Wt) {
    const x = i % W, y = (i - x) / W, n = has(x, y - 1), s2 = has(x, y + 1), w2 = has(x - 1, y), e = has(x + 1, y), alt = (x + y) % 2;
    let t = 57;
    if (!n && !w2) t = 46; else if (!n && !e) t = 49; else if (!s2 && !w2) t = 76; else if (!s2 && !e) t = 79;
    else if (!n) t = alt ? 83 : 82; else if (!s2) t = alt ? 93 : 92; else if (!w2) t = alt ? 66 : 56; else if (!e) t = alt ? 69 : 59;
    else if (!has(x - 1, y - 1)) t = 47; else if (!has(x + 1, y - 1)) t = 48; else if (!has(x - 1, y + 1)) t = 77; else if (!has(x + 1, y + 1)) t = 78;
    setTile(M, x, y, t, 1);
  }
}
// THE GREEN OUTPOSTS DRESSED LIKE HEARTHVALE (villageDressing): Mossbrook and Duskhollow share Hearthvale's tileset, so
// they get its hedged gardens and its barrels, stumps, rocks, mushrooms, pebbles and flowers too. keep: where people
// stand (townlife.js TL_SPOT, folk.js FOLK.outposts, the shopkeepers, the Elder: those scripts load after this one, so
// their spots are copied here); nothing goes within a tile of them, nor on the rows beside the road.
// a town's pieces: hedge tiles (and the cap laid on the row above, if any), what grows inside a garden ([tile, share]), and
// the props ([tile, solid, weight]). Green: Hearthvale's own. Ice: the decoded ice maps' own (an icy shrub border, ice
// crystals 53, snow drifts 85/86, grey rocks 38/39, a snow boulder 9, ice shards 47, an old bone 46).
const DRESS_SETS = {
  green: { hedge: [246, 247], cap: 250, inside: [[47, 0.45], [179, 0.1], [26, 0.07]], props: [[230, true, 3], [39, true, 3], [29, true, 3], [26, false, 4], [179, false, 3], [47, false, 4]] },
  // the desert maps' own (tiles_3): sandstone rock clusters 86/87/88, a dark boulder 89, crossed stakes 94, a grey rock 81,
  // and loose pebbles 85, dry grass 17, a green shrub patch 9, a skull 12 (no gardens: the sands have no hedges)
  desert: { hedge: null, cap: null, inside: [], props: [[86, true, 3], [88, true, 3], [87, true, 2], [89, true, 2], [94, true, 2], [81, true, 1], [85, false, 4], [17, false, 4], [9, false, 3], [12, false, 1]] },
  ice: { hedge: [37, 37], cap: null, inside: [[47, 0.3], [53, 0.12], [85, 0.15]], props: [[9, true, 3], [39, true, 3], [38, true, 2], [53, true, 2], [86, false, 4], [85, false, 4], [47, false, 3], [46, false, 1]] },
};
const OUTPOST_DRESS = {
  4: { set: 'desert', gardens: 0, props: 45, keep: [[19, 18], [28, 24], [48, 18], [52, 19], [60, 18], [23, 18], [40, 21], [26, 21], [24, 16], [41, 22], [27, 22], [14, 22], [30, 23], [46, 22], [58, 22], [20, 19], [29, 25], [61, 19], [12, 15], [20, 15], [28, 15], [34, 15]] },
  3: { set: 'ice', gardens: 2, props: 40, keep: [[13, 18], [17, 22], [25, 18], [27, 22], [36, 18], [42, 18], [44, 22], [52, 18], [55, 22], [61, 19], [28, 10], [33, 22], [31, 16], [29, 10], [34, 22], [23, 22], [39, 22], [48, 22], [59, 22], [14, 19], [56, 23], [11, 15], [42, 15], [50, 15], [58, 15]] },
  0: { gardens: 2, props: 40, keep: [[19, 18], [28, 24], [34, 19], [36, 19], [48, 18], [52, 19], [60, 18], [23, 18], [42, 20], [44, 24], [40, 21], [26, 21], [24, 16], [41, 22], [27, 22], [15, 22], [31, 23], [46, 22], [58, 22], [29, 25], [43, 21], [45, 25], [12, 15], [20, 15], [28, 15], [34, 15]] },
  1: { gardens: 2, props: 40, keep: [[12, 18], [21, 18], [24, 18], [33, 18], [49, 19], [51, 24], [60, 18], [62, 21], [43, 20], [57, 19], [41, 24], [14, 24], [38, 22], [42, 22], [38, 16], [39, 22], [43, 22], [17, 22], [32, 22], [47, 22], [57, 22], [13, 19], [44, 21], [63, 22], [11, 15], [19, 15], [47, 15], [54, 15]] },
};
function outpostDressing(M, V, i, busy, inSand, onFarm) {
  const D = OUTPOST_DRESS[i], X = seededRng(0x7a11e + i * 977), W = V.W, P = TOWN_POND[i];
  const wet = (x, y) => P && ((x + 0.5 - P[0]) / (P[2] + 1.5)) ** 2 + ((y + 0.5 - P[1]) / (P[3] + 1.5)) ** 2 <= 1;
  const ok = (x, y) => x >= 3 && y >= 4 && x < W - 3 && y < V.H - 4 && !(y >= V.road[0] - 1 && y <= V.road[1] + 1) && !M.solid[y * W + x] && !(M.overlay[y * W + x] & 0xff) && !busy.has(x + ',' + y)
    && !inSand(x + 0.5, y + 0.5) && !onFarm(x, y) && !wet(x, y) && Math.hypot(x - V.well[0], y - V.well[1]) > 2 && Math.hypot(x - V.stone[0], y - V.stone[1]) > 3 && !D.keep.some(([kx, ky]) => Math.abs(kx - x) <= 1 && Math.abs(ky - y) <= 1);
  const lay = (x, y, t, solid) => { M.overlay[y * W + x] = t + 1; if (solid) setSolid(M, x, y, 1); busy.add(x + ',' + y); };
  const S = DRESS_SETS[D.set || 'green'], hedgeAt = (x, y) => lay(x, y, S.hedge[(x * 7 + y) % 3 ? 0 : 1], true);
  const boxes = M.objA.concat(M.objB).map(([b, fi, x, y]) => { const f = objFrame(b, fi); return f && [x + f[4], y + f[5], x + f[4] + f[2], y + f[5] + f[3]]; }).filter(Boolean);
  const underPicture = (x0, y0, x1, y1) => boxes.some(([a, b, c, d]) => (x0 - 1) * WG_T < c && (x1 + 2) * WG_T > a && (y0 - 2) * WG_T < d && (y1 + 1) * WG_T + 4 > b);   // (a roof or a treetop would stand over the garden)
  for (let k = 0, tries = 0; k < D.gardens && tries < 600; tries++) {   // hedged gardens, as Hearthvale's
    const w = 5 + Math.floor(X() * 3), h = 4 + Math.floor(X() * 2), x0 = 3 + Math.floor(X() * (W - 6 - w)), y0 = 5 + Math.floor(X() * (V.H - 10 - h)), x1 = x0 + w - 1, y1 = y0 + h - 1, gap = Math.floor((x0 + x1) / 2);
    let fits = !underPicture(x0, y0, x1, y1); for (let y = y0 - 1; y <= y1 + 1 && fits; y++) for (let x = x0 - 1; x <= x1 + 1; x++) if (!ok(x, y)) { fits = false; break; }
    if (!fits) continue;
    for (let x = x0; x <= x1; x++) { hedgeAt(x, y0); if (S.cap != null) M.overlay[(y0 - 1) * W + x] = S.cap + 1; if (x !== gap && x !== gap + 1) hedgeAt(x, y1); else busy.add(x + ',' + y1); }
    for (let y = y0 + 1; y < y1; y++) { hedgeAt(x0, y); hedgeAt(x1, y); }
    for (let y = y0 + 1; y < y1; y++) for (let x = x0 + 1; x < x1; x++) { let r = X(), t = null; for (const [tile, share] of S.inside) { if (r < share) { t = tile; break; } r -= share; } if (t != null) lay(x, y, t, false); else busy.add(x + ',' + y); }
    k++;
  }
  const PROPS = S.props, tot = PROPS.reduce((a, p) => a + p[2], 0);
  const pickProp = () => { let r = X() * tot; for (const p of PROPS) { r -= p[2]; if (r <= 0) return p; } return PROPS[0]; };
  const homes = [V.home, ...V.shops, ...V.houses, V.dojo].filter(Boolean);
  for (let k = 0, tries = 0; k < D.props && tries < 700; tries++) {   // most beside a building (clear of its shopkeeper's side), the rest on the grass
    let x, y; if (X() < 0.55) { const H = homes[Math.floor(X() * homes.length)]; x = H.bx + (X() < 0.5 ? -3 : 4); y = H.by - 1 - Math.floor(X() * 3); }
    else { x = 3 + Math.floor(X() * (W - 6)); y = 4 + Math.floor(X() * (V.H - 8)); }
    if (!ok(x, y)) continue; const [t, solid] = pickProp();
    if (solid) { let open = true; for (let dy = -1; dy <= 1 && open; dy++) for (let dx = -1; dx <= 1; dx++) if (M.solid[(y + dy) * W + x + dx]) { open = false; break; } if (!open) continue; }
    lay(x, y, t, solid); k++;
  }
}
function buildOutpostMap(i) {
  if (ORIG_TOWNS[i] && WG_MAPS[ORIG_TOWNS[i].src]) return buildOrigTown(i);
  const V = outpostLayout(i), TL = TOWN_LOOK[i], M = blankMap(V.W, V.H, TL.ts, TL.base), R = seededRng(900 + i);
  M.name = OUTPOST_TOWNS[i].name; M.town = true;
  for (let y = 0; y < V.H; y++) for (let x = 0; x < V.W; x++) setTile(M, x, y, TL.base);
  if (TL.sand) { M.sandTile = TL.sand; M.sandRim = TL.sandRim; M.pathTint = TL.pathTint; }
  if (TL.cobble) M.frostBase = TL.base;   // (Frostmere: its road laid in the snow tileset's cobbles, frostroad.js)
  const hb = V.home, SH = M.sandShapes = [['rect', -2, V.road[0] + 0.4, V.W + 2, V.road[1] - 0.4, 1.4], ['ellipse', ...V.square],
    ['rect', hb.bx - 1.1, hb.by - 0.6, hb.bx + 2.1, V.road[0] + 1, 0.9],
    ...[V.dojo, ...V.shops, ...V.houses].map(S => ['rect', S.bx - 1.1, S.by - 0.6, S.bx + 2.1, V.road[0] + 1, 0.9])];   // a sandy step from each door to the road
  const inSand = (x, y) => SH.some(s => s[0] === 'rect' ? x >= s[1] && x <= s[3] && y >= s[2] && y <= s[4] : ((x - s[1]) / s[3]) ** 2 + ((y - s[2]) / s[4]) ** 2 <= 1);
  const onFarm = (x, y) => V.plots.some(([px, py]) => x >= px - 1 && x <= px + 2 && y >= py - 1 && y <= py + 2);
  const buildings = [hb, V.dojo, ...V.shops, ...V.houses];
  const byBuilding = x => buildings.some(B => Math.abs(x - B.bx) <= 3);   // (no lamp in front of a door)
  // the forest ring, open where the road runs through at both ends
  for (let y = 0; y < V.H; y++) for (let x = 0; x < V.W; x++) {
    const edge = x < 3 || y < 3 || x >= V.W - 3 || y >= V.H - 3, road = y >= V.road[0] && y <= V.road[1];
    if (edge && !((x < 3 || x >= V.W - 3) && road)) setSolid(M, x, y, 1);
  }
  const tree = (tx, ty, k) => placeObj(M, TL.tree[0], TL.tree[k], tx * WG_T + 8, ty * WG_T + 14);
  // (Cloudhold: no tree rows along the top or bottom, 2026-11-20, the user: "remove the trees from top side of this town" / "the trees at
  // the bottom doesnt need to be there"; a top-row tree also stood on the camp chest. The edge rows stay solid, so the island's rim holds.)
  const bare = OUTPOST_BARE[OUTPOST_TOWNS[i] && OUTPOST_TOWNS[i].name] || {};
  for (let x = 0; x < V.W; x += 2) { if (!bare.top) { tree(x, 1, 2); tree(x + 1, 2, 1); } if (!bare.bottom) { tree(x, V.H - 2, 2); tree(x + 1, V.H - 1, 1); } }
  for (let y = 4; y < V.H - 3; y += 2) if (y < V.road[0] - 1 || y > V.road[1]) { tree(1, y, 2); tree(0, y + 1, 1); tree(V.W - 2, y, 2); tree(V.W - 1, y + 1, 1); }
  // (as in Hearthvale: the forest band blocks only under a tree's trunk — you walk under the treetops)
  const treeAt = (tx, ty) => M.objB.some(([b, fi, x, y]) => { const f = objFrame(b, fi); if (!f || +b !== TL.tree[0]) return false;
    const cx = tx * WG_T + 8, cy = ty * WG_T + 8; return cx >= x + f[4] - 2 && cx <= x + f[4] + f[2] + 2 && cy >= y + f[5] + f[3] - 18 && cy <= y + f[5] + f[3] + 2; });
  for (let y = 0; y < V.H; y++) for (let x = 0; x < V.W; x++)
    if ((x < 3 || y < 3 || x >= V.W - 3 || y >= V.H - 3) && M.solid[y * V.W + x] && !treeAt(x, y) && y > 2 && y < V.H - 3) setSolid(M, x, y, 0);
  // the house and the shops: each building's lower body blocks, its door (the middle of the front) opens onto the road
  for (const B of buildings) {
    placeObj(M, B.bank, B.fi, B.bx * WG_T + 8, B.by * WG_T);
    const f = objFrame(B.bank, B.fi), wT = Math.round(f[2] / WG_T), hT = Math.min(4, Math.round(f[3] * 0.55 / WG_T));
    for (let y = B.by - hT; y < B.by; y++) for (let x = B.bx - Math.floor(wT / 2); x <= B.bx + Math.floor((wT - 1) / 2); x++) setSolid(M, x, y, 1);
  }
  // the butcher's sign by its cottage door (butcherHouse)
  if (V.butcher) butcherSign(M, V.butcher);
  // the farm: plain grass on the map (home.js draws the soil over it); the well beside it
  placeObj(M, 42, 0, V.well[0] * WG_T + 8, V.well[1] * WG_T + 14); setSolid(M, V.well[0], V.well[1], 1);
  const P = TOWN_POND[i];   // the fishing water (townlife.js), solid before the dressing goes down
  if (P && TL.pondTiles) {   // (the desert town: its pond laid tile by tile from the desert's own pond pieces, as the oases are)
    const cells = []; for (let y = Math.floor(P[1] - P[3]); y <= P[1] + P[3]; y++) for (let x = Math.floor(P[0] - P[2]); x <= P[0] + P[2]; x++) if (((x + 0.5 - P[0]) / P[2]) ** 2 + ((y + 0.5 - P[1]) / P[3]) ** 2 <= 1) cells.push(y * V.W + x);
    layPondTiles(M, cells);
  } else if (P) {
    M.waterShapes = [['ellipse', ...P]]; M.poolTile = TL.ts === 6 ? 105 : 120;
    if (TL.sand) M.waterRim = ['rgba(120,150,200,0.5)', 'rgba(255,255,255,0.8)'];
    for (let y = Math.floor(P[1] - P[3]); y <= P[1] + P[3]; y++) for (let x = Math.floor(P[0] - P[2]); x <= P[0] + P[2]; x++) if (((x + 0.5 - P[0]) / P[2]) ** 2 + ((y + 0.5 - P[1]) / P[3]) ** 2 <= 1) setSolid(M, x, y, 1);
  }
  // dressing: lamps along the road, a few pines and flowers, benches by the square
  const busy = new Set(), put = (b, fi, tx, ty, solid, dy = 14) => {
    const k = tx + ',' + ty; if (busy.has(k) || M.solid[ty * V.W + tx] || inSand(tx + 0.5, ty + 0.5) || onFarm(tx, ty)) return false;
    if (Math.abs(tx - V.well[0]) <= 1 && Math.abs(ty - V.well[1]) <= 1) return false;
    if (Math.abs(tx - V.stone[0]) <= 2 && Math.abs(ty - V.stone[1]) <= 2) return false;
    busy.add(k); placeObj(M, b, fi, tx * WG_T + 8, ty * WG_T + dy); if (solid) setSolid(M, tx, ty, 1); return true;
  };
  // (lamps: a pair every 14 tiles at most, 2026-11-18: the original lights its crossings, not every few steps)
  for (let lx = 6; lx < V.W - 4; lx += Math.max(V.lamps, 14)) { if (!byBuilding(lx)) put(6, 0, lx, V.road[0] - 1, true, 2); put(6, 0, lx, V.road[1] + 1, true, 2); }
  for (const dx of [-4, 3]) { const bx = Math.round(V.square[0] + dx), by = V.road[1] + 2; put(6, 1, bx, by, false, 12);   // benches south of the square
    for (let y = by - 1; y <= by + 3; y++) for (let x = bx - 2; x <= bx + 2; x++) busy.add(x + ',' + y); }   // (room round a bench: no tree grows over it)
  for (const [b, fi, tx, ty, hw] of TOWN_PIECES[i]) {   // what this town is known for (fire never: FIRE_BANKS)
    placeObj(M, b, fi, tx * WG_T + 8, ty * WG_T + 14); busy.add(tx + ',' + ty);
    if (hw) for (let x = tx - hw; x <= tx + hw; x++) setSolid(M, x, ty, 1);
  }
  for (let k = 0; k < V.pines; k++) put(TL.tree[0], TL.tree[2], 4 + Math.floor(R() * (V.W - 8)), V.road[1] + 3 + Math.floor(R() * 4), true);   // pines south of the road
  for (let k = 0; k < 8; k++) put(TL.tree[0], TL.tree[2], 4 + Math.floor(R() * (V.W - 8)), 4 + Math.floor(R() * 3), true);                     // and a few behind the houses
  for (let k = 0; k < (TL.flowers ? V.flowers : 0); k++) put(66, k % 3, 4 + Math.floor(R() * (V.W - 8)), 4 + Math.floor(R() * (V.H - 8)), false, 12);   // flowers
  if (OUTPOST_DRESS[i]) outpostDressing(M, V, i, busy, inSand, onFarm);
  M.spawn = [V.spawn[0] * WG_T + 8, V.spawn[1] * WG_T + 8]; M.entry = M.spawn.slice();
  floodReach(M, V.spawn[0], V.spawn[1]);
  // the town's chest and campfire: the two open tiles nearest its well, in clear view (no object's picture over them, tree tops included),
  // off the road and the farm, and reachable on foot. Placed last, when everything else is down.
  const boxes = M.objA.concat(M.objB).map(([b, fi, x, y]) => { const f = objFrame(b, fi); return f && [x + f[4], y + f[5], x + f[4] + f[2], y + f[5] + f[3]]; }).filter(Boolean);
  const clear = (x, y) => { const px = x * WG_T + 8, py = y * WG_T + 8; return !boxes.some(([x0, y0, x1, y1]) => px + 22 > x0 && px - 22 < x1 && py + 12 > y0 && py - 26 < y1); };
  const P2 = TOWN_POND[i], wet = (x, y) => P2 && ((x + 0.5 - P2[0]) / (P2[2] + 2)) ** 2 + ((y + 0.5 - P2[1]) / (P2[3] + 2)) ** 2 <= 1;
  const open = (x, y) => !M.solid[y * V.W + x] && M.reach[(y + 1) * V.W + x] && !inSand(x + 0.5, y + 0.5) && !inSand(x + 0.5, y + 1.5) && !onFarm(x, y) && !wet(x, y) && clear(x, y) && Math.hypot(x - V.well[0], y - V.well[1]) >= 3 && Math.hypot(x - V.well[0], y - V.well[1] - 2.5) >= 3;
  const tiles = []; for (let y = 4; y < V.H - 4; y++) for (let x = 4; x < V.W - 4; x++) if (open(x, y)) tiles.push([x, y]);
  tiles.sort((a, b) => Math.hypot(a[0] - V.well[0], a[1] - V.well[1]) - Math.hypot(b[0] - V.well[0], b[1] - V.well[1]));
  const camp = OUTPOST_CAMP[i] = [tiles[0]]; camp.push(tiles.find(t => Math.hypot(t[0] - camp[0][0], t[1] - camp[0][1]) >= 3));
  for (const [x, y] of camp) setSolid(M, x, y, 1);
  M.filler = TL.filler;
  townOverlapCheck(M);
  WG_MAPS['otown' + i] = M;
  return M;
}
OUTPOST_TOWNS.forEach((_, i) => buildOutpostMap(i));

// ================================================================ the Sun Temple arena
// The ranked arena is a coliseum built from the temple's own tiles and the game's furniture: tiered stone seating packed
// with townsfolk on three sides, a royal box in the north stands where the winged statue looks down, and in the middle a
// sunken pit of sand trimmed in gold, with a fighters' gate in each side wall, pillars at its corners, weapon racks and
// armour stands along the north wall, shields hung above, and lantern posts round the edge. (world.js draws the crowd,
// the banners and the chalk duelling circle.) The raids and the Dark Court use the same map.
const ARENA2 = { W: 34, H: 27, p1: [12, 16], p2: [21, 16], pit: { x0: 3, y0: 5, x1: 30, y1: 23 }, ring: { x0: 10, y0: 11, x1: 23, y1: 21 }, box: { x0: 14, x1: 19 } };
function buildArenaMap() {
  const A = ARENA2, P = A.pit, M = blankMap(A.W, A.H, 4, 70), W = A.W, H = A.H, rnd = seededRng(11);
  M.name = 'Sun Temple Arena';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) setTile(M, x, y, 51, 1);   // everything outside the pit is stone (solid)
  // the stands: a wall top, three tiers of seats, then the pit wall's face (north); the same mirrored to the south
  for (let x = 0; x < W; x++) {
    setTile(M, x, 0, x === 0 ? 0 : x === W - 1 ? 5 : x % 2 ? 2 : 3, 1);
    for (const y of [1, 2, 3]) setTile(M, x, y, 52, 1);
    setTile(M, x, 4, x % 2 ? 14 : 13, 1);
    setTile(M, x, 24, 52, 1);
    setTile(M, x, 25, x === 0 ? 1 : x === W - 1 ? 6 : 3, 1); setTile(M, x, 26, x === 0 ? 11 : x === W - 1 ? 16 : x % 2 ? 14 : 13, 1);
  }
  for (let y = 1; y < 4; y++) for (let x = A.box.x0; x <= A.box.x1; x++) setTile(M, x, y, y === 3 ? (x % 2 ? 105 : 104) : 94, 1);   // the royal box
  // the side stands: the temple's wall columns, two deep
  const S = WG_MAPS.cave2;
  for (let y = 5; y < 24; y++) { const sy = 19 + ((y - 5) % 4); for (const [dx, sx] of [[0, 0], [1, 1], [W - 2, 32], [W - 1, 33]]) setRaw(M, dx, y, S.ground[sy * S.w + sx] | 0x100); setTile(M, 2, y, 108, 1); setTile(M, W - 3, y, 109, 1); }
  // the pit: sand with its gold trim
  for (let y = P.y0; y <= P.y1; y++) for (let x = P.x0; x <= P.x1; x++) {
    const L = x === P.x0, R = x === P.x1, T0 = y === P.y0, B = y === P.y1;
    const r = rnd(); setTile(M, x, y, T0 ? (L ? 60 : R ? 62 : 61) : B ? (L ? 80 : R ? 82 : 81) : L ? 70 : R ? 72 : r < 0.035 ? [63, 64, 73, 74][Math.floor(r / 0.035 * 4)] : 71, 0);   // (a few scuffs in the sand)
  }
  const G = A.ring;   // the duelling ring: a second gold border inside the pit, where the fighters start
  for (let y = G.y0; y <= G.y1; y++) for (let x = G.x0; x <= G.x1; x++) {
    const L = x === G.x0, R = x === G.x1, T0 = y === G.y0, B = y === G.y1; if (!(L || R || T0 || B)) continue;
    setTile(M, x, y, T0 ? (L ? 60 : R ? 62 : 61) : B ? (L ? 80 : R ? 82 : 81) : L ? 70 : 72, 0);
  }
  // the fighters' gates: dark archways in the side walls, level with each fighter's mark
  // (removed 2026-11-20, the user: "remove that": they read as two black holes in the walls)
  // furniture (bank 100 like the Dojo, bank 39 the statue, bank 35 the wall lamps), placed by their own size
  const put = (bank, fi, cx, by, solid = 1) => {
    const r = objFrame(bank, fi); if (!r) return;
    M.objB.push([bank, fi, Math.round(cx - r[4] - r[2] / 2), Math.round(by - r[5] - r[3])]);
    if (solid) for (let x = Math.floor((cx - r[2] * 0.3) / WG_T); x <= Math.floor((cx + r[2] * 0.3) / WG_T); x++) setSolid(M, x, Math.floor((by - 4) / WG_T));
  };
  const C = W * WG_T / 2, wallY = 5 * WG_T, top = P.y0 * WG_T, bot = (P.y1 + 1) * WG_T, lft = P.x0 * WG_T, rgt = (P.x1 + 1) * WG_T;
  put(39, 0, C, top + 92);                                                             // the winged statue at the head of the pit, below the royal box
  put(100, 55, C, 4 * WG_T + 2, 0); put(100, 40, C - 34, 4 * WG_T - 2, 0); put(100, 41, C + 34, 4 * WG_T - 2, 0);   // the royal box: the golden shrine and its candles
  for (const s of [-1, 1]) {
    put(100, 5, C + s * 80, wallY + 20); put(100, 3, C + s * 112, wallY + 20); put(100, 4, C + s * 140, wallY + 20); put(100, 5, C + s * 172, wallY + 20);   // racks and armour along the north wall
    for (const [x, y] of [[s < 0 ? lft + 12 : rgt - 12, top + 22], [s < 0 ? lft + 12 : rgt - 12, bot - 6]]) put(100, 38, x, y);   // lantern posts at the pit's corners
    for (const y of [top + 120, bot - 70]) put(100, 38, s < 0 ? lft + 10 : rgt - 10, y);
  }
  for (const [fi, dx] of [[9, -190], [6, -150], [0, -100], [0, 100], [6, 150], [9, 190]]) { const r = objFrame(100, fi); if (r) M.objB.push([100, fi, Math.round(C + dx - r[4] - r[2] / 2), Math.round(4 * WG_T + 8 - r[5] - r[3] / 2)]); }   // shields and swords on the pit wall
  M.spawn = [A.p1[0] * WG_T + 8, A.p1[1] * WG_T + 8];
  floodReach(M, A.p1[0], A.p1[1]);
  WG_MAPS.arena2 = M;
  return M;
}

// ---------------------------------------------------------------- map slices
// A rectangle cut out of a decoded map becomes a little map of its own (its largest open patch is the walkable
// part). Used to fill the empty bands above and below the Wilds' maps with more land.
// C9 (2026-11-27): largestReach() removed here, it was never called.
// C9 (2026-11-27): cropMap() removed here, it was never called.

// per row, how far in from a map's left or right edge the first open ground is (Infinity: none in that row). A
// crossing between two maps cuts through that much of each, so the rows where it is smallest join them best.
const EDGE_DIST = {};
function edgeDist(key, side) {
  if (EDGE_DIST[key + side]) return EDGE_DIST[key + side];
  const M = WG_MAPS[key], out = new Array(M.h).fill(Infinity);
  for (let y = 0; y < M.h; y++) for (let k = 0; k < M.w; k++) if (M.reach[y * M.w + (side === 'L' ? k : M.w - 1 - k)]) { out[y] = k; break; }
  return (EDGE_DIST[key + side] = out);
}

// ================================================================ the Wilds
// zone pools: every decoded map of the zone; the far west end of the world stays the Sun Temple (z3m)
// Zenonia's own field maps mixed into each zone's areas (generateWilds pool), sorted by look: green fields; the dense pine forests and
// Zenonia 2's river woods for the Twilight Grove; the cloud isles; the ice caverns; the desert ruins. Only maps up to 53 tiles high,
// so the Wilds don't grow much taller (the ice-castle rooms, the steam factory and the lava maps don't suit an open zone).
// 2026-11-18: OFF. The user missed the world we made ("i kind just wanted the esthetic of this map on our original one … now its all ugly and separated"): the generated areas are back; the Zenonia 2 look is to be brought onto them instead.
const Z2V_ON = false, Z2V_KEYS = Object.keys(WG_MAPS).filter(k => WG_MAPS[k].z2field);   // every whole Zenonia 2 map (assets/z2fields.js)
// which of them make up each zone (the Twilight Grove, 2026-11-18: the user chose Zenonia 2's green maps under its dusk light)
const Z2_ZONE_KEYS = { 0: ['zv008', 'zv009', 'zv010', 'zv012', 'zv014', 'zv016', 'zv013', 'zv017', 'zv018', 'zv019'],
  1: ['zv097', 'zv098', 'zv153', 'zv016', 'zv009', 'zv014', 'zv010', 'zv012', 'zv008', 'zv018'],
  2: ['zv087', 'zv088', 'zv089', 'zv090', 'zv013', 'zv017', 'zv018', 'zv019'],
  3: ['zv034', 'zv035', 'zv037', 'zv038', 'zv039', 'zv040', 'zv041', 'zv042', 'zv043'],
  4: ['zv020', 'zv060', 'zv070', 'zv071', 'zv085'] };   // (021, 022 and 023 dropped: their ruined buildings decode with black blocks)   // (the Sunscorch Desert: Zenonia 2's desert canyons)   // (the Skyreach Isles: Zenonia 2's cloud isles and its green sky islands)
for (const z in Z2_ZONE_KEYS) Z2_ZONE_KEYS[z] = Z2_ZONE_KEYS[z].filter(k => WG_MAPS[k]);
const ORIG_FIELDS = [['z1', 'z1b', 'z0f'], ['z0b', 'z0g', 'z0h'], ['z2', 'z2b', 'z2d'], ['z3j', 'z3k'], ['z1f', 'z1g']];
// a few walkable cells of these maps have no ground tile (the original drew something under them we don't have): in the Wilds the
// sea showed through as bright blue squares. Each takes the ground most common round it.
for (const k of [...ORIG_FIELDS.flat(), ...Z2V_KEYS]) {
  const M = WG_MAPS[k]; if (!M || M.holesFilled) continue; M.holesFilled = true;
  for (let pass = 0; pass < 3; pass++) for (let y = 0; y < M.h; y++) for (let x = 0; x < M.w; x++) {
    const i = y * M.w + x; if ((M.ground[i] & 0xff) || (M.solid[i] && !M.z2field)) continue;   // (a whole Zenonia 2 map: its blocked holes too, or they show black)
    const n = {}; let best = 0, bv = 0;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= M.w || yy >= M.h) continue; const v = M.ground[yy * M.w + xx] & 0xff; if (v) { n[v] = (n[v] || 0) + 1; if (n[v] > bv) { bv = n[v]; best = v; } } }
    if (best) M.ground[i] = best;
  }
}
const ZONE_LEN = [20, 20, 20, 21, 11];   // (the fifth: the Sunscorch Desert, between the Frozen Abyss and the Sun Temple)   // areas per zone (was 16 · 16 · 16 · 18, before that 8 · 7 · 10 · 13)
const ROMAN = ['', ' II', ' III', ' IV', ' V', ' VI'];
// ================================================================ generated areas (every zone of the Wilds)
// The decoded maps were cut from bigger worlds, so their edges were full of cut-off cliffs, stairs and shores. The
// Wilds' areas are generated instead, bigger, and laid out like Zenonia's own fields: a winding trail from the west
// edge to the east, open clearings along it (some with side trails), pools with soft shores, a deep wall of the zone's
// trees along the top and bottom, clumps in the open, scattered detail, and now and then a camp. Trails and pools are
// soft shapes (M.sandShapes / M.waterShapes) painted over the floor with the zone's own tiles. Each zone is a theme:
//   ts tileset · base/alt floor tiles · path tile · pool tile (water, lava, ice) · band/clump objects [bank, fi] ·
//   hedge row object · deco list [weight, kind, ...] · lamps along the trail · paint colours for the rims
const ZONE_THEMES = [
  // (treeK: the share of the open-ground pines, clumps and lone trees, kept. 2026-12-04, the user: "way to many trees in the first 2
  // worlds": ~90 pines stood in the open in every area of the Verdant Fields and Twilight Grove; the walls of trees are as before)
  { name: 'fields', ts: 1, base: 0, alt: [], path: 7, pool: 120, lakes: [1, 2], poolP: 0.85, treeK: 0.5,
    band: [[1, 2], [1, 2]], clump: [[1, 2]], clumps: [12, 17], hedge: [11, 0], hedgeAlt: [11, 1], hedges: [4, 7],   // whole trees only (frames 0/1 are trunk-less tops)
    deco: [[0.45, 'obj', 66, 0, 2, false, 12], [0.15, 'obj', 43, 0, 0, false, 12], [0.1, 'obj', 1, 3, 3, false, 14], [0.12, 'ovl', 23], [0.08, 'ovl', 29], [0.1, 'obj', 2, 0, 0, true, 14]],   // (rock 2:1 stands in a pool: not out in the dry fields)
    decoN: [28, 40], camp: [70, 0], lampP: 0, sandRim: ['rgba(120,150,40,0.35)', '#e8dc9c'], waterRim: ['rgba(150,120,60,0.45)', 'rgba(255,255,255,0.55)'], patches: true },
  { name: 'grove', ts: 1, base: 0, alt: [], path: 7, pool: 120, lakes: [0, 1], poolP: 0.5, treeK: 0.5,
    band: [[1, 2], [1, 2]], bandDepth: [4, 8], clump: [[1, 2]], clumps: [18, 26], hedge: [11, 0], hedgeAlt: [43, 0], hedges: [2, 4],
    deco: [[0.5, 'obj', 43, 0, 0, false, 12], [0.2, 'obj', 66, 0, 2, false, 12], [0.15, 'ovl', 23], [0.15, 'obj', 2, 0, 0, true, 14]],
    decoN: [30, 44], camp: [70, 1], lampP: 0.6, tents: 0.4, sandRim: ['rgba(60,90,30,0.4)', '#d8cc8c'], waterRim: ['rgba(90,80,50,0.5)', 'rgba(220,240,255,0.45)'], patches: true },
  { name: 'ember', ts: 8, base: 104, alt: [28, 27, 17], altP: 0.12, path: 29, pool: 101, lakes: [1, 3], poolP: 0.95,
    band: [[18, 0], [18, 0]], clump: [[18, 1], [18, 1], [18, 0]], clumps: [4, 7], hedge: [18, 1], hedgeAlt: [18, 1], hedges: [2, 4],   // tall spires mostly in the walls; small spikes in the open (fire banks 20/61 are hidden in the Wilds: never use them here)
    deco: [[1, 'obj', 18, 1, 1, true, 14]],
    decoN: [14, 22], extra: { n: [18, 26], items: [[3, 248, 0, true, 14], [4, 18, 1, true, 14], [3, 286, 1, true, 14], [6, 286, 2, false, 14], [2, 18, 0, true, 14]] }, camp: [64, 4], lampP: 0, sandRim: ['rgba(255,110,30,0.22)', '#7a5040'], pathTint: 'rgba(255,120,40,0.16)', waterRim: ['rgba(30,8,0,0.7)', 'rgba(255,220,120,0.7)'], patches: false },
  { name: 'frost', ts: 6, base: 11, alt: [], path: 11, pool: 105, pathTint: 'rgba(80,100,160,0.2)', lakes: [1, 2], poolP: 0.8,
    band: [[40, 0], [40, 1]], clump: [[40, 1], [40, 1], [50, 5], [50, 6]],   // (40:0 is a trunk-less top: only for the back rows of the walls)
    clumps: [12, 17], hedge: [45, 0], hedgeAlt: [50, 1], hedges: [3, 5],
    deco: [[0.3, 'obj', 40, 2, 4, false, 12], [0.15, 'obj', 45, 1, 1, false, 12], [0.2, 'obj', 50, 1, 1, true, 14], [0.15, 'obj', 50, 3, 3, true, 14]],   // (no boulders: theirs sit on green grass tufts, out of place in snow)
    decoN: [26, 36], extra: { n: [9, 13], items: [[4, 40, 2, false, 12], [4, 40, 3, false, 12], [3, 45, 1, false, 12], [2, 50, 1, true, 14], [2, 40, 1, true, 14]] }, camp: [44, 0], lampP: 0, sandRim: ['rgba(140,160,210,0.25)', '#ffffff'], waterRim: ['rgba(120,150,200,0.5)', 'rgba(255,255,255,0.8)'], patches: false },
  // THE SUNSCORCH DESERT (tiles_3, the decoded desert maps' own sand): palms and cacti for its walls and clumps, rock spires,
  // bones and dry tufts on the sand, a few desert flowers
  { name: 'desert', ts: 3, base: 11, alt: [], altP: 0,   // (no floor variety: tiles_3's other sands are edge pieces with striped borders)
    path: 11, pool: 57, lakes: [0, 1], poolP: 0,
    band: [[28, 1], [28, 1]], clump: [[28, 1], [28, 1], [28, 0], [30, 1]], clumps: [6, 10], hedge: [28, 2], hedgeAlt: [28, 0], hedges: [2, 4],
    deco: [[0.3, 'obj', 1, 3, 3, false, 14], [0.15, 'obj', 29, 0, 1, false, 12], [0.25, 'ovl', 17], [0.15, 'ovl', 18], [0.1, 'obj', 1, 5, 5, true, 14], [0.1, 'obj', 30, 1, 1, true, 14]],
    decoN: [20, 30], camp: [70, 0], lampP: 0, oases: [0, 2], site: true, tents: 0.5, grass: 80,
    kinds: [   // the desert's own kinds of area: [weight, knobs]; extra: [bank, frame, solid, foot offset] placed in little groups
      [1.2, { name: 'dunes', clump: 0.35, singles: 0.4, pools: -1, deco: 1.2, bush: 0.4, flowers: 0.3, rocks: 0.4, extraN: [6, 10], extra: [[247, 3, 0, 12], [247, 3, 0, 12], [29, 0, 0, 12], [29, 1, 0, 12]] }],
      [1.0, { name: 'badlands', clump: 0.5, singles: 0.5, pools: -1, deco: 0.8, bush: 0.4, flowers: 0.3, rocks: 2.4, extraN: [5, 9], extra: [[245, 1, 1], [245, 0, 1], [30, 1, 1], [245, 1, 1], [245, 3, 1]] }],
      [1.0, { name: 'oasis valley', clump: 1.3, singles: 1.4, pools: 2, oasisPlus: 1, deco: 0.9, bush: 1.4, flowers: 1.3, rocks: 0.4, extraN: [2, 4], extra: [[28, 2, 1], [28, 1, 1]] }],
      [0.9, { name: 'bone flats', clump: 0.4, singles: 0.5, pools: -1, deco: 1.4, bush: 0.5, flowers: 0.3, rocks: 0.6, extraN: [5, 9], extra: [[248, 0, 1], [29, 0, 0, 12], [29, 1, 0, 12], [245, 1, 1], [29, 0, 0, 12]] }],
      [0.8, { name: 'ruins', clump: 0.6, singles: 0.7, pools: 0, deco: 1, bush: 0.6, flowers: 0.5, rocks: 0.6, extraN: [4, 8], extra: [[247, 2, 1], [247, 4, 1], [247, 5, 1], [247, 6, 1], [255, 1, 1], [247, 3, 0, 12]] }],
    ], grassRim: ['rgba(90,120,40,0.35)', '#c8d880'], sandRim: ['rgba(160,110,40,0.3)', '#f0d898'], waterRim: ['rgba(150,120,60,0.45)', 'rgba(255,255,255,0.55)'] },
];
const GEN_SIZE = { W: 64, H: 46 };
const GEN_NAMES = [
  ['Meadow Road', 'Old Orchard', 'Stream Hollow', "Hunter's Clearing", 'Wild Edge', 'Riverbend Glade', 'Willow Lake',
    'Old Forest Crossing', 'Sunny Hills', 'Fox Meadow', 'Pinewood Trail', 'Mossy Ford', 'Bramble Path', 'Lark Field'],
  ['Dusk Woods', 'Lantern Thicket', 'Fallen Shrine', 'Owl Hollow', 'Mistwood', 'Gloam Path', 'Witchlight Glade',
    'Moonfern Dell', 'Crow\'s Rest', 'Shadowpine', 'Twilight Ford', 'Elder Grove', 'Whisper Trail', 'Thornwood'],
  ['Cloud Road', 'Windmill Rise', 'Sky Steps', 'Rainbow Gorge', 'Mist Pass', 'Puffball Fields', 'Silver Lining',
    'Cirrus Hollow', 'Sunlit Gate', 'Gale Run', 'Stratus Deep', 'Dewdrop Springs', 'Feather Path', 'Heavens Basin'],
  ['Frost Gate', 'Glacier Path', 'Rime Woods', 'Frozen Lake', 'Whiteout Pass', 'Crystal Grotto', 'Snowbell Field',
    'Icefang Ridge', 'Silent Drift', 'Shiverpine', 'Hoarfrost Hollow', 'Polar Ford', 'Glimmer Ice', 'Frostbite Trail'],
  ['Sunscorch Road', 'Dune Sea', 'Oasis Rest', 'Bone Flats', 'Mirage Hollow', 'Palm Ford', 'Sandstorm Pass',
    'Scorpion Hollow', 'Golden Steps', 'Dry Wells', 'Sunken Caravan', 'Ember Dunes', 'Glass Plain', 'Pilgrim Way'],
];
const GEN_KEYS = [[], [], [], [], []];
// SIDE AREAS: most areas on the road have a smaller area stacked above it (gentler monsters: the heights) and/or
// below it (deadlier ones: the depths), joined to it by a short wooden bridge — places off the road to explore
const SIDE_KEYS = [[], [], [], [], []], SIDE_MAPS = 8, SIDE = { up: 0.5, down: 0.5, maxH: 33, rankUp: -2, rankDown: 2 };
// every area rolls its own size and a type that shifts the mix: open meadow, dense woods, lake country, rocky
// ground or a flower field (in the ember and frost themes the same knobs give their own variety)
const AREA_TYPES = [
  [1.2, { name: 'meadow',  clump: 0.45, singles: 1.2, pools: 0, deco: 1.1, bush: 1, flowers: 1, rocks: 0.6 }],
  [1.0, { name: 'woods',   clump: 1.7,  singles: 1.6, pools: -1, deco: 0.8, bush: 0.6, flowers: 0.5, rocks: 0.8 }],
  [1.0, { name: 'lakes',   clump: 0.8,  singles: 0.8, pools: 2, deco: 0.9, bush: 0.8, flowers: 0.8, rocks: 0.5 }],
  [0.8, { name: 'rocky',   clump: 0.6,  singles: 0.6, pools: 0, deco: 0.8, bush: 0.5, flowers: 0.4, rocks: 2.6 }],
  [0.8, { name: 'flowers', clump: 0.5,  singles: 0.8, pools: 0, deco: 1, bush: 1.4, flowers: 2.6, rocks: 0.4 }],
];
const WG_LINES = { n: [2, 4], gap: 3 };
// the rooms off the road (buildGenArea, POCKETS): how many (as many as fit, edge tiles in from the sides, gap tiles apart), their inside size in tiles (room
// for a site piece and its ring, sites.js), the rows an area needs for them, the opening's half-width; hubEvery: every third road
// area of a zone with camps has its tent by the road (tentfolk.js); swing: how far past a room's opening the road runs
// is tile x, y of a generated map on its road or in one of its rooms (M.keep, buildGenArea), g tiles of margin
const genKeep = (M, x, y, g = 0) => !!(M && M.keep) && M.keep.some(r => x + 0.5 >= r[0] - g && x + 0.5 <= r[2] + g && y + 0.5 >= r[1] - g && y + 0.5 <= r[3] + g);
const WG_POCKET = { n: [3, 4], w: [12, 14], h: [8, 9], edge: 4, gap: 6, minRows: 16, door: 2, hubEvery: 3, swing: [3, 9] };
function buildGenArea(key, name, R, TH, size = null) {
  const W = size ? size.W : 50 + Math.floor(R() * 29), H = size ? size.H : 38 + Math.floor(R() * 15), M = blankMap(W, H, TH.ts, TH.base);
  const KINDS = TH.kinds || AREA_TYPES;   // (a theme can have its own kinds of area: the desert's dunes, badlands, oasis valleys…)
  const AT = (() => { let r = R() * KINDS.reduce((t, a) => t + a[0], 0); for (const a of KINDS) { r -= a[0]; if (r <= 0) return a[1]; } return KINDS[0][1]; })();
  M.name = name; M.gen = true; M.areaType = AT.name; M.sandTile = TH.path; M.poolTile = TH.pool; M.sandRim = TH.sandRim; M.waterRim = TH.waterRim; M.pathTint = TH.pathTint;
  const rnd = (a, b) => a + R() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1)), pickW = L => { let r = R() * L.reduce((t, d) => t + d[0], 0); for (const d of L) { r -= d[0]; if (r <= 0) return d; } return L[0]; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) setTile(M, x, y, TH.base);
  // the floor's other textures come in small soft clusters (one kind each), not scattered tile by tile — single
  // odd tiles read as a checkerboard
  if (TH.alt.length) for (let k = 0, n = Math.round(W * H * (TH.altP || 0) / 14); k < n; k++) {
    const t = TH.alt[ri(0, TH.alt.length - 1)], cx = R() * W, cy = R() * H, rx = 1.2 + R() * 1.8, ry = 0.9 + R() * 1.2;
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
      if (x >= 0 && y >= 0 && x < W && y < H && ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) setTile(M, x, y, t);
  }
  // the walls of trees (or rock) along the top and bottom, of uneven depth
  const [bd0, bd1] = TH.bandDepth || [2.5, 6];
  const band = () => { const a = []; let v = rnd(bd0 + 0.5, (bd0 + bd1) / 2); for (let x = 0; x < W; x++) { v = Math.max(bd0, Math.min(bd1, v + (R() - 0.5) * 1.3)); a.push(v); } return a; };
  const topB = band(), botB = band(), inBand = (x, y) => y < topB[Math.max(0, Math.min(W - 1, Math.floor(x)))] || y >= H - botB[Math.max(0, Math.min(W - 1, Math.floor(x)))];
  // RS: the open ground kept clear for getting across (the old trail and clearings) — not painted any more, so the
  // areas are open country to wander; SH: painted ground (the pools' shores only); WS: the pools
  const SH = M.sandShapes = [], WS = M.waterShapes = [], RS = [];
  const inShape = (s, x, y, g = 0) => s[0] === 'rect' ? x >= s[1] - g && x <= s[3] + g && y >= s[2] - g && y <= s[4] + g : ((x - s[1]) / (s[3] + g)) ** 2 + ((y - s[2]) / (s[4] + g)) ** 2 <= 1;
  const inSand = (x, y, g = 0) => SH.some(s => inShape(s, x, y, g)) || RS.some(s => inShape(s, x, y, g)), inWater = (x, y, g = 0) => WS.some(s => inShape(s, x, y, g));
  // the main trail: west edge → a few waypoints → east edge, in straight legs with rounded corners
  const lo = Math.ceil(bd1) + 3, hi = H - Math.ceil(bd1) - 4;
  const leg = (x0, y0, x1, y1) => RS.push(['rect', Math.min(x0, x1) - 1.05, Math.min(y0, y1) - 1.05, Math.max(x0, x1) + 1.05, Math.max(y0, y1) + 1.05, 0.9]);   // a trail two tiles wide
  const legs = [], clear = [];
  let pts;
  // POCKETS (2026-12-04, the user: "the world still feels empty ... im just walking in a straight line", then "look online for what
  // MMORPGs mostly have in each area and how it's set up", BUILD IT). An MMO area is a handful of small places joined by a road, each
  // with a reason to go there. A road area here has WG_POCKET.n of them, by turns against the wall of trees above and below: an open
  // room ringed by trees with one opening toward the road. The road bends round each one (below a room above it, above a room below
  // it) and a short trail leads from it to the opening. What each room holds (M.pockets[i].kind) is decided here: a monster camp, a
  // cache, a ruin (sites.js) and the area's mini boss's den (world.js spawnMiniBoss); with three rooms there is no ruin.
  // M.trail: the road's corners, M.spurs: the trails to the openings, both in tiles (fieldpatches.js lays them as sand in the green
  // lands); M.trailW / M.trailE: the road's row at the west and east edges (the river crossings aim for them: generateWilds).
  const PK = WG_POCKET, pockets = [];
  // (not the Skyreach Isles: their land is cut into floating islands afterwards, skyShape, which broke the rooms' rings and openings)
  if (!size && hi - lo >= PK.minRows && TH.name !== 'ember') {
    // (rooms PK.edge tiles in from each edge, PK.gap tiles apart: ring, a road two tiles wide and a spare tile, ring)
    const room = W - 2 * PK.edge, nP = Math.max(PK.n[0], Math.min(PK.n[1], Math.floor((room + PK.gap) / (PK.w[0] + PK.gap))));
    const pw = Math.max(PK.w[0] - 2, Math.min(PK.w[1], Math.floor((room - PK.gap * (nP - 1)) / nP))), ph = Math.max(PK.h[0], Math.min(PK.h[1], hi - lo - 8));
    const slack = room - PK.gap * (nP - 1) - pw * nP;
    const kinds = nP >= 4 ? ['camp', 'cache', 'ruin', 'den'] : ['camp', 'cache', 'den'];
    for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    let up = R() < 0.5;
    for (let i = 0; i < nP; i++, up = !up) {
      const x0 = PK.edge + i * (pw + PK.gap) + Math.round(slack * (i + 0.5) / nP), x1 = x0 + pw - 1, cx = x0 + Math.floor(pw / 2), y0 = up ? lo : hi - ph + 1, y1 = y0 + ph - 1;
      // (the road swings well away from each room, into the open half of the land below or above it, so it winds and each room is a
      // walk up or down a trail of its own: 2026-12-04, with the road kept to the middle it still ran nearly straight)
      const road = up ? Math.min(hi - 1, y1 + 3 + ri(PK.swing[0], PK.swing[1])) : Math.max(lo + 1, y0 - 2 - ri(PK.swing[0], PK.swing[1])), door = up ? y1 + 1 : y0 - 1;
      pockets.push({ cx, cy: (y0 + y1 + 1) / 2, x0, x1, y0, y1, up, road, door, kind: kinds[i] });
    }
    pts = [[-1, pockets[0].road], ...pockets.map(q => [q.cx, q.road]), [W + 1, pockets[nP - 1].road]];
    const xms = [0, ...pockets.slice(1).map((q, i) => Math.floor((pockets[i].x1 + q.x0) / 2) + 1), W];
    M.trail = [];
    for (let i = 0; i < nP; i++) {
      const q = pockets[i], xa = i ? xms[i] : -1, xb = i + 1 < nP ? xms[i + 1] : W + 1;
      leg(xa, q.road, xb, q.road); legs.push([xa, q.road, xb]);
      if (i + 1 < nP) leg(xb, q.road, xb, pockets[i + 1].road);
      M.trail.push([xa, q.road], [xb, q.road]);
    }
    // the rooms (kept clear like the road) and the trails up or down to their openings
    M.spurs = [];
    for (const q of pockets) {
      RS.push(['rect', q.x0 - 0.05, q.y0 - 0.05, q.x1 + 1.05, q.y1 + 1.05, 0]);
      leg(q.cx, q.road, q.cx, q.door); M.spurs.push([q.cx, q.road, q.cx, q.up ? q.y1 : q.y0]);
    }
    // (an open strip by each edge, so the road can run on to wherever the river crossing lands)
    RS.push(['rect', 0, lo - 1, 2.05, hi + 1.05, 0], ['rect', W - 3.05, lo - 1, W, hi + 1.05, 0]);
    M.trailW = pockets[0].road; M.trailE = pockets[nP - 1].road;
    // M.keep: the road, the trails and the rooms, kept for them (the plateaus and set pieces stay off: genKeep)
    M.keep = RS.map(s => [s[1], s[2], s[3], s[4]]);
  } else {
    const nWp = ri(3, 4);
    pts = [[-1, rnd(lo + 3, hi - 3)]];
    for (let i = 1; i <= nWp; i++) pts.push([Math.round(i * W / (nWp + 1) + rnd(-4, 4)), Math.max(lo, Math.min(hi, pts[i - 1][1] + rnd(-12, 12)))]);
    pts.push([W + 1, Math.max(lo + 3, Math.min(hi - 3, pts[nWp][1] + rnd(-8, 8)))]);
    for (let i = 0; i + 1 < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], xm = Math.round((x0 + x1) / 2 + rnd(-3, 3));
      leg(x0, y0, xm, y0); leg(xm, y0, xm, y1); leg(xm, y1, x1, y1); legs.push([x0, y0, xm], [xm, y1, x1]);
    }
    // clearings on some waypoints, and side trails out to more of them
    for (let i = 1; i <= nWp; i++) if (R() < 0.5) { const [x, y] = pts[i], c = ['ellipse', x, y, rnd(3.2, 4.8), rnd(2.3, 3.2)]; RS.push(c); clear.push(c); }
    for (let k = 0, n = ri(1, 2); k < n; k++) {
      const [x, y] = pts[ri(1, nWp)], up = y > H / 2, ty = up ? Math.max(lo - 1, y - rnd(9, 13)) : Math.min(hi + 1, y + rnd(9, 13));
      if (Math.abs(ty - y) < 6) continue;
      leg(x, y, x, ty); const c = ['ellipse', x, ty, rnd(3, 4.2), rnd(2.2, 3)]; RS.push(c); clear.push(c);
    }
  }
  M.pockets = pockets;
  // (the desert) an open clearing kept for a set piece (a ruin, a caravan's end: landmarks.js), off the walls
  if (TH.site && W >= 40) { const cx = rnd(14, W - 14), cy = (lo + hi) / 2 + rnd(-2, 2); RS.push(['rect', cx - 10.5, cy - 7, cx + 10.5, cy + 7, 2]); }
  // pools with soft shores, clear of the trails and the walls
  const pools = 0;   // no ponds in the Wilds any more (they read as odd blue holes with walls round them)
  for (let k = 0, tries = 0; k < pools && tries < 60; tries++) {
    const cx = rnd(8, W - 8), cy = rnd(lo, hi), rx = rnd(4, 7), ry = rnd(2.8, 4.5);
    const blob = [['ellipse', cx, cy, rx, ry], ['ellipse', cx + rnd(-rx, rx) * 0.6, cy + rnd(-1.5, 1.5), rx * rnd(0.5, 0.8), ry * rnd(0.6, 0.9)]];
    let ok = true;
    for (let y = cy - ry - 4; y <= cy + ry + 4 && ok; y += 0.5) for (let x = cx - rx - 4; x <= cx + rx + 4 && ok; x += 0.5)
      if (blob.some(s => inShape(s, x, y, 2.6)) && (inSand(x, y) || inBand(x, y) || x < 2 || x > W - 2)) ok = false;
    if (!ok) continue;
    for (const s of blob) { WS.push(s); SH.push([s[0], s[1], s[2], s[3] + 1.3, s[4] + 1.3]); }   // shore first, pool over it
    k++;
  }
  // OASES (the desert): a small pool ringed with green grass, palms round it (placed below, after the walls); kept off the
  // trails and the walls; lake country gets one more
  const oases = [];
  if (TH.oases) {
    M.grassShapes = [];   // (kept empty: it only marks the map as an oasis map for the mesas, plateaus.js)
    for (let k = 0, n = ri(TH.oases[0], TH.oases[1]) + (AT.pools > 0 ? 1 : 0) + (AT.oasisPlus || 0), tries = 0; k < n && tries < 80; tries++) {
      const cx = rnd(11, W - 11), cy = rnd(lo + 3, hi - 3), rx = rnd(3.4, 5), ry = rnd(2.4, 3.4), gx = rx + 2.4, gy = ry + 1.9;   // (big enough that its tile steps read as a rounded pond)
      let ok = true;
      for (let y = cy - gy - 1; y <= cy + gy + 1 && ok; y += 0.5) for (let x = cx - gx - 1; x <= cx + gx + 1 && ok; x += 0.5)
        if (((x - cx) / (gx + 1)) ** 2 + ((y - cy) / (gy + 1)) ** 2 <= 1 && (inSand(x, y) || inBand(x, y) || inWater(x, y, 2) || oases.some(o => Math.hypot(o[0] - x, o[1] - y) < 9))) ok = false;
      if (!ok) continue;
      WS.push(['ellipse', cx, cy, rx, ry]); oases.push([cx, cy, rx, ry, gx, gy]); k++;   // (no painted green ring: a smooth shape looked out of place; tufts below)
    }
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (inWater(x + 0.5, y + 0.5)) { if (TH.oases) (M.oasisCells = M.oasisCells || []).push(y * W + x); else setTile(M, x, y, TH.pool, 1); }   // (an oasis is laid from the desert's own pond tiles below)
    else if (inBand(x + 0.5, y + 0.5)) setSolid(M, x, y, 1);
  }
  if (M.oasisCells) { layPondTiles(M, M.oasisCells); M.oasisCells = null; }   // (the oases' tiles: layPondTiles)
  const used = new Set(), free = (x, y, g = 1) => x >= 1 && y >= 1 && x < W - 1 && y < H - 1 && !used.has(x + ',' + y) && !M.solid[y * W + x] && !inSand(x + 0.5, y + 0.5, g) && !inWater(x + 0.5, y + 0.5, 1.5) && !inBand(x + 0.5, y + 0.5);
  const put = (o, x, y, solid, dy = 14) => { used.add(x + ',' + y); placeObj(M, o[0], o[1], x * WG_T + 8, y * WG_T + dy); if (solid) setSolid(M, x, y, 1); };
  // the walls: staggered rows, the bigger ones at the front
  // (2026-12-28: M.band their trees, M.bandCells their ground: zoneshapes.js takes them out again and plants natural ones)
  const band0 = M.objB.length; M.bandCells = new Set(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inBand(x + 0.5, y + 0.5)) M.bandCells.add(y * W + x);
  for (let x = 0; x < W; x += 2) {
    for (let y = 1; y < topB[x]; y += 2) put(TH.band[y + 2 >= topB[x] ? 1 : 0], x + (y % 4 === 1 ? 0 : 1), y, false);
    for (let y = H - 1; y >= H - botB[x]; y -= 2) put(TH.band[y <= H - botB[x] + 1 ? 1 : 0], x + (y % 4 === 1 ? 0 : 1), y, false);
  }
  M.band = new Set(M.objB.slice(band0).map(o => o.join()));
  // each room's ring of trees (the zone's own wall trees, or its rock), every second tile, the opening toward the road left free; on
  // the wall's side the wall itself closes it
  const box0 = M.objB.length, solid0 = pockets.length ? M.solid.slice() : null;
  for (const q of pockets) {
    const ring = [];
    for (let x = q.x0 - 1; x <= q.x1 + 1; x += 2) ring.push([x, q.y0 - 1], [x, q.y1 + 1]);
    for (let y = q.y0 + 1; y <= q.y1; y += 2) ring.push([q.x0 - 1, y], [q.x1 + 1, y]);
    ring.push([q.x1 + 1, q.y0 - 1], [q.x1 + 1, q.y1 + 1]);
    for (const [x, y] of ring) {
      if (y === q.door && Math.abs(x - q.cx) <= PK.door) continue;
      if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1 || used.has(x + ',' + y) || inBand(x + 0.5, y + 0.5) || inSand(x + 0.5, y + 0.5)) continue;
      put(TH.band[1], x, y, true);
    }
    // (the whole ring is wall, as the walls of trees are: no slipping between two trunks)
    for (let x = q.x0 - 1; x <= q.x1 + 1; x++) for (const y of [q.y0 - 1, q.y1 + 1]) if (!(y === q.door && Math.abs(x - q.cx) <= PK.door) && x >= 0 && y >= 0 && x < W && y < H && !inSand(x + 0.5, y + 0.5)) { setSolid(M, x, y, 1); used.add(x + ',' + y); }
    for (let y = q.y0; y <= q.y1; y++) for (const x of [q.x0 - 1, q.x1 + 1]) if (x >= 0 && x < W && !inSand(x + 0.5, y + 0.5)) { setSolid(M, x, y, 1); used.add(x + ',' + y); }
    // (behind the room, between its ring and the wall, the trees go on: the room reads as cut into the wood, with no strip of
    // grass to walk round behind it)
    for (let x = q.x0 - 1; x <= q.x1 + 1; x++) for (let y = q.up ? q.y0 - 2 : q.y1 + 2; y >= 1 && y < H - 1 && !inBand(x + 0.5, y + 0.5); y += q.up ? -1 : 1) {
      setSolid(M, x, y, 1);
      if (!used.has(x + ',' + y) && (x + y) % 2 === 0) put(TH.band[0], x, y, true); else used.add(x + ',' + y);
    }
  }
  // (2026-12-28: the rings and the wood behind them are remembered; openplaces.js takes them out again and plants natural shapes)
  if (solid0) { M.boxTrees = new Set(M.objB.slice(box0).map(o => o.join())); M.boxCells = []; for (let i = 0; i < solid0.length; i++) if (M.solid[i] && !solid0[i]) M.boxCells.push(i); }
  // A HUB (2026-12-04, POCKETS): every WG_POCKET.hubEvery-th road area has a camp by the road for sure, a tent and its tent folk
  // (tentfolk.js) as an MMO's small outpost: chosen before any tree or bush is set down, just above the road (its yard and door
  // facing it) or else just below, from the middle of each stretch of road outward
  M.hub = false;
  if (pockets.length && 'abcdefghijklmn'.indexOf(key[2]) % PK.hubEvery === 1) {
    const tf = objFrame(5, 0);
    search: for (const [xa, r, xb] of legs) {
      const mid = Math.round((Math.max(4, xa) + Math.min(W - 5, xb)) / 2);
      for (let d = 0; d <= (xb - xa) / 2; d++) for (const x of d ? [mid - d, mid + d] : [mid]) for (const y of [r - 4, r - 5, r + 6, r + 7]) {
        if (x < 4 || x > W - 5 || x < xa || x > xb || y < 5 || y >= H - 2) continue;
        let ok = free(x, y + 1, 1);
        for (let dy = -4; dy <= 0 && ok; dy++) for (let dx = -3; dx <= 3; dx++) if (!free(x + dx, y + dy, 0.6)) { ok = false; break; }
        if (!ok || !tf) continue;
        const bx = x * WG_T + 8, by = y * WG_T + 14, box = [bx - tf[2] / 2 - 6, by - tf[3] - 6, bx + tf[2] / 2 + 6, by + 30];
        if (M.objA.concat(M.objB).some(([b, fi, ox, oy]) => { const f = objFrame(b, fi); return f && ox + f[4] < box[2] && ox + f[4] + f[2] > box[0] && oy + f[5] < box[3] && oy + f[5] + f[3] > box[1]; })) continue;
        for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) used.add((x + dx) + ',' + (y + dy));
        placeObj(M, 5, 0, bx, by);
        for (let dy = -3; dy <= 0; dy++) for (let dx = -2; dx <= 2; dx++) setSolid(M, x + dx, y + dy, 1);
        M.hub = true; M.hubAt = [x, y];
        break search;
      }
    }
  }
  // round each oasis: the desert's own dry-grass tufts on the tiles of its shore (overlays, walked over), then palms and a shrub
  for (const [cx, cy, rx, ry, gx, gy] of oases) for (let y = Math.floor(cy - gy); y <= cy + gy; y++) for (let x = Math.floor(cx - gx); x <= cx + gx; x++) {
    if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1 || M.solid[y * W + x] || (M.overlay[y * W + x] & 0xff)) continue;
    const e = ((x + 0.5 - cx) / gx) ** 2 + ((y + 0.5 - cy) / gy) ** 2; if (e > 1 || R() > 0.55 * (1.2 - e)) continue;
    M.overlay[y * W + x] = (R() < 0.5 ? 17 : 18) + 1;   // (palms may still stand on a tufted tile)
  }
  for (const [cx, cy, rx, ry] of oases) for (let k = 0, n = ri(4, 7); k < n; k++) {
    const a = (k / n) * Math.PI * 2 + rnd(-0.3, 0.3), x = Math.round(cx + Math.cos(a) * (rx + 1.4)), y = Math.round(cy + Math.sin(a) * (ry + 1.1));
    if (free(x, y, 0)) put(R() < 0.75 ? [28, 1] : [28, 2], x, y, true);
  }
  // clumps in the open
  const area = W * H / (64 * 46);   // bigger areas get proportionally more of everything
  for (let k = 0, n = Math.round(ri(TH.clumps[0], TH.clumps[1]) * AT.clump * area * (TH.treeK ?? 1)), tries = 0; k < n && tries < 400; tries++) {
    const cx = ri(3, W - 4), cy = ri(lo - 2, hi + 2); if (!free(cx, cy, 2)) continue;
    for (let j = 0, m = ri(2, 8); j < m; j++) { const x = cx + ri(-2, 2), y = cy + ri(-2, 2); if (free(x, y, 1.5)) put(TH.clump[ri(0, TH.clump.length - 1)], x, y, true); }
    k++;
  }
  for (let k = 0, n = Math.round(ri(4, 12) * AT.singles * area * (TH.treeK ?? 1)), tries = 0; k < n && tries < 200; tries++) {   // lone trees here and there
    const x = ri(2, W - 3), y = ri(lo - 2, hi + 2); if (!free(x, y, 1.5)) continue;
    put(TH.clump[ri(0, TH.clump.length - 1)], x, y, true); k++;
  }
  // bushes in little clusters (not rows: with no trails to line, a straight row looked placed by hand)
  for (let k = 0, n = Math.round(ri(TH.hedges[0], TH.hedges[1]) * AT.bush * area * 1.4), tries = 0; k < n && tries < 220; tries++) {
    const cx = ri(3, W - 4), cy = ri(lo - 2, hi + 2); if (!free(cx, cy, 1)) continue;
    let placed = 0;
    for (let j = 0, m = ri(2, 5); j < m; j++) { const x = cx + ri(-1, 1), y = cy + ri(-1, 1); if (free(x, y, 0.6)) { put(R() < 0.3 ? TH.hedgeAlt : TH.hedge, x, y, true); placed++; } }
    if (placed >= 2) k++;
  }
  // flowers and rocks in patches too (the theme's first two detail kinds are its small flowers / snow bits / brush)
  const smalls = TH.deco.filter(d => d[1] === 'obj' && !d[5]), solids = TH.deco.filter(d => d[5] || d[1] === 'ovl');
  for (let k = 0, n = Math.round(ri(3, 6) * AT.flowers * area), tries = 0; k < n && tries < 200; tries++) {
    const cx = ri(2, W - 3), cy = ri(lo - 2, hi + 2); if (!free(cx, cy, 0.5) || !smalls.length) continue;
    const d = smalls[ri(0, smalls.length - 1)];
    for (let j = 0, m = ri(4, 9); j < m; j++) { const x = cx + ri(-2, 2), y = cy + ri(-1, 1); if (free(x, y, 0.3)) put([d[2], ri(d[3], d[4])], x, y, false, d[6]); }
    k++;
  }
  for (let k = 0, n = Math.round(ri(2, 5) * AT.rocks * area), tries = 0; k < n && tries < 200; tries++) {
    const cx = ri(2, W - 3), cy = ri(lo - 2, hi + 2); if (!free(cx, cy, 0.8) || !solids.length) continue;
    for (let j = 0, m = ri(1, 4); j < m; j++) { const x = cx + ri(-1, 1), y = cy + ri(-1, 1); if (!free(x, y, 0.5)) continue;
      const d = solids[ri(0, solids.length - 1)];
      if (d[1] === 'ovl') { used.add(x + ',' + y); M.overlay[y * W + x] = d[2] + 1; } else put([d[2], ri(d[3], d[4])], x, y, true, d[6]); }
    k++;
  }
  // scattered detail
  for (let k = 0, n = Math.round(ri(TH.decoN[0], TH.decoN[1]) * AT.deco * area), tries = 0; k < n && tries < 400; tries++) {
    const x = ri(1, W - 2), y = ri(2, H - 3); if (!free(x, y, 0.3)) continue;
    const d = pickW(TH.deco);
    if (d[1] === 'ovl') { used.add(x + ',' + y); M.overlay[y * W + x] = d[2] + 1; }   // a mark painted on the tile: walk over it (as a wall it was invisible)
    else put([d[2], ri(d[3], d[4])], x, y, d[5], d[6]);
    k++;
  }
  // the kind's own scenery (the desert's mounds and bones, rock spires, broken pillars…), in little groups
  if (AT.extra) for (let k = 0, n = Math.round(ri(AT.extraN[0], AT.extraN[1]) * area), tries = 0; k < n && tries < 300; tries++) {
    const cx = ri(3, W - 4), cy = ri(lo - 2, hi + 2); if (!free(cx, cy, 1)) continue;
    for (let j = 0, m = ri(1, 3); j < m; j++) { const x = cx + ri(-2, 2), y = cy + ri(-1, 1), d = AT.extra[ri(0, AT.extra.length - 1)]; if (free(x, y, 0.6)) put([d[0], d[1]], x, y, !!d[2], d[3] || 14); }
    k++;
  }
  // lamps along the trail (the grove's lanterns)
  if (TH.lampP) for (let k = 0, n = Math.round(ri(3, 7) * area), tries = 0; k < n && tries < 120; tries++) {
    const x = ri(3, W - 4), y = ri(lo, hi); if (free(x, y, 0.5)) { put([6, 0], x, y, true, 2); k++; }
  }
  // more scenery where the theme has little: its own random stream, so the rest of the world keeps its layout
  if (TH.extra) {
    const X = seededRng([...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, WORLD_SEED)), xi = (a, b) => a + Math.floor(X() * (b - a + 1)), items = TH.extra.items, tot = items.reduce((t, d) => t + d[0], 0);
    for (let k = 0, n = Math.round(xi(TH.extra.n[0], TH.extra.n[1]) * area), tries = 0; k < n && tries < 400; tries++) {
      const cx = xi(3, W - 4), cy = xi(lo - 2, hi + 2); if (!free(cx, cy, 1)) continue;
      for (let j = 0, m = xi(1, 4); j < m; j++) { const x = cx + xi(-2, 2), y = cy + xi(-2, 2); if (!free(x, y, 0.8)) continue; let r = X() * tot, d = items[0]; for (const it of items) { r -= it[0]; if (r <= 0) { d = it; break; } } put([d[1], d[2]], x, y, d[3], d[4]); }
      k++;
    }
  }
  // A CAMP (TH.tents: the chance an area has one): a tent off the trail with room round it and its door clear, for the tent
  // folk (tentfolk.js) to live in. The desert's are dyed sand cloth (desert.js). Its own stream, so the area keeps its layout.
  // (an area that has its hub, above, has its camp already)
  if (TH.tents && !size && !M.hub) {   // (road areas only)
    const X = seededRng([...key].reduce((h, c) => (h * 41 + c.charCodeAt(0)) >>> 0, WORLD_SEED ^ 0x7e47)), xi = (a, b) => a + Math.floor(X() * (b - a + 1));
    if (X() < TH.tents) for (let tries = 0; tries < 160; tries++) {
      const x = xi(4, W - 5), y = xi(lo, hi + 1);
      let ok = free(x, y + 1, 1);
      for (let dy = -4; dy <= 0 && ok; dy++) for (let dx = -3; dx <= 3; dx++) if (!free(x + dx, y + dy, 0.6)) { ok = false; break; }
      if (!ok) continue;
      const tf = objFrame(5, 0), bx = x * WG_T + 8, by = y * WG_T + 14, box = [bx - tf[2] / 2 - 6, by - tf[3] - 6, bx + tf[2] / 2 + 6, by + 30];   // (no other picture over the tent or the yard before its door)
      if (M.objA.concat(M.objB).some(([b, fi, ox, oy]) => { const f = objFrame(b, fi); return f && ox + f[4] < box[2] && ox + f[4] + f[2] > box[0] && oy + f[5] < box[3] && oy + f[5] + f[3] > box[1]; })) continue;
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) used.add((x + dx) + ',' + (y + dy));   // (and the yard below: a tree there would stand over the door)
      placeObj(M, 5, 0, x * WG_T + 8, y * WG_T + 14);
      for (let dy = -3; dy <= 0; dy++) for (let dx = -2; dx <= 2; dx++) setSolid(M, x + dx, y + dy, 1);
      break;
    }
  }
  // lines of trees (or rock) across the open ground, so an area is a route that bends and not one wide field. They never
  // cross a trail (free() keeps those clear), so the way through stays open. Their own stream again.
  if (!size) {
    const X = seededRng([...key].reduce((h, c) => (h * 37 + c.charCodeAt(0)) >>> 0, WORLD_SEED ^ 0x7A11)), xi = (a, b) => a + Math.floor(X() * (b - a + 1)), n = Math.round(xi(WG_LINES.n[0], WG_LINES.n[1]) * area * (TH.treeK ?? 1));
    for (let k = 1; k <= n; k++) {
      let x = Math.round(k * W / (n + 1)) + xi(-4, 4); const down = X() < 0.5, ys = [], gap = xi(lo + 3, hi - 3);
      for (let y = lo - 2; y <= hi + 2; y += 2) ys.push(y);
      if (down) ys.reverse();
      for (const y of ys) {
        x = Math.max(4, Math.min(W - 5, x + xi(-1, 1)));
        if (Math.abs(y - gap) < WG_LINES.gap) continue;   // and a gap of its own, somewhere along it
        for (const dx of [0, 1]) if (free(x + dx, y, 1.2)) put(TH.clump[xi(0, TH.clump.length - 1)], x + dx, y, true);
      }
    }
  }
  const sp = pts[Math.max(1, Math.floor(pts.length / 2) - 1)];
  M.spawn = [Math.round(sp[0]) * WG_T + 8, Math.round(sp[1]) * WG_T + 8];
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0]]) { const i = (Math.round(sp[1]) + dy) * W + Math.round(sp[0]) + dx; if (!M.solid[i]) { M.spawn = [(Math.round(sp[0]) + dx) * WG_T + 8, (Math.round(sp[1]) + dy) * WG_T + 8]; break; } }
  floodReach(M, Math.floor(M.spawn[0] / WG_T), Math.floor(M.spawn[1] / WG_T));
  WG_MAPS[key] = M;
  return M;
}
{
  const R = seededRng((WORLD_SEED ^ 0x5eed) >>> 0);
  ZONE_THEMES.forEach((TH, z) => z < 4 && GEN_NAMES[z].forEach((name, i) => { const key = 'g' + z + 'abcdefghijklmn'[i]; buildGenArea(key, name, R, TH); GEN_KEYS[z].push(key); }));
  // the side areas stacked above and below the road (generateWilds): smaller maps of each zone's own kind
  ZONE_THEMES.forEach((TH, z) => { if (z >= 4) return; for (let i = 0; i < SIDE_MAPS; i++) { const key = 'g' + z + 's' + i; buildGenArea(key, GEN_NAMES[z][i % GEN_NAMES[z].length], R, TH, { W: 34 + Math.floor(R() * 12), H: 24 + Math.floor(R() * 9) }); SIDE_KEYS[z].push(key); } });
  // the desert (zone 4) and its side areas on a stream of their own, after the rest (a world made before it keeps its layout)
  { const RD = seededRng((WORLD_SEED ^ 0xde5e7) >>> 0), TH = ZONE_THEMES[4];
    GEN_NAMES[4].forEach((name, i) => { const key = 'g4' + 'abcdefghijklmn'[i]; buildGenArea(key, name, RD, TH); GEN_KEYS[4].push(key); });
    for (let i = 0; i < SIDE_MAPS; i++) { const key = 'g4s' + i; buildGenArea(key, GEN_NAMES[4][i % GEN_NAMES[4].length], RD, TH, { W: 34 + Math.floor(RD() * 12), H: 22 + Math.floor(RD() * 11) }); SIDE_KEYS[4].push(key); } }
}
// GODDESS TOWNS (2026-11-19, the user: "remake every zone 5 into a safe little zone for the goddess, no monster in zone 5 make it into
// a small little town to repair gear and buy food etc but the main goal of the town is the goddess"; chose area 5 only, a small built
// village, and the waystone kept in town). The 5th area of every zone (counted from Hearthvale, where the first goddess stop is,
// travelpoints.js) is one of these maps instead of a wild area: a compact area of the zone's own ground, its tree walls at top and
// bottom, and in the middle a village: the goddess on a round plaza (travelpoints.js puts her at GT.g, the waystone at GT.w), a Smith
// (repair: the shop's REPAIR tab) and a Grocer (food) facing the plaza from the north, two houses beside them, lamps at the plaza's
// corners, flowers. The way through runs west to east across the plaza. No monsters: the goddess's sanctuary covers the whole area
// (goddess.js). goddesstown.js puts the shopkeepers at their doors.
const GTOWN = { W: 52, H: 36, names: ['Haru', 'Aki', 'Tsuki', 'Sora', 'Hikari'],
  shops: [{ id: 'smith', bank: 13, fi: 10, dx: -6, npc: '104', label: 'Smith', role: 'shop_gear', sym: '⚒' }, { id: 'grocer', bank: 13, fi: 14, dx: 6, npc: '116', label: 'Grocer', role: 'shop_item', sym: '⚗' }],
  houses: [[13, 2, -16], [13, 5, 16]], own: new Set([13, 6, 66]) };
const GTOWN_KEYS = [], isGoddessTown = R => !!(R && (WG_MAPS[R.map] || {}).goddessTown);   // (sites, crates and landmarks keep out of them)
function buildGoddessTown(z, R) {
  const TH = ZONE_THEMES[z], key = 'gv' + z, M = buildGenArea(key, `${GTOWN.names[z]}'s Haven`, R, TH, { W: GTOWN.W, H: GTOWN.H });
  const W = M.w, H = M.h, cx = Math.floor(W / 2), cy = Math.floor(H / 2) + 2, T = WG_T, floor = v => (v & 0xff) - 1;
  const base = new Set([TH.base, ...(TH.alt || [])]);
  // clear the village ground: every object standing in it goes, and plain floor under them walks again
  const box = [cx - 21, cy - 9, cx + 21, cy + 5], inBox = (x, y) => x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3];
  const road = (x, y) => y >= cy - 1 && y <= cy + 1;   // (and the way through, edge to edge)
  const keep = o => { const f = objFrame(o[0], o[1]); if (!f) return true; const x0 = Math.floor((o[2] + f[4]) / T), x1 = Math.floor((o[2] + f[4] + f[2] - 1) / T), y0 = Math.floor((o[3] + f[5]) / T), y1 = Math.floor((o[3] + f[5] + f[3] - 1) / T);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inBox(x, y) || road(x, y)) return false; return true; };
  M.objA = M.objA.filter(keep); M.objB = M.objB.filter(keep);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((inBox(x, y) || road(x, y)) && M.solid[y * W + x] && base.has(floor(M.ground[y * W + x]))) { setSolid(M, x, y, 0); M.overlay[y * W + x] = 0; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inBox(x, y) || road(x, y)) M.overlay[y * W + x] = 0;
  // the ground: a sandy plaza, the street through it, and a step to each door
  const SH = M.sandShapes = M.sandShapes || [];
  SH.push(['ellipse', cx + 0.5, cy + 0.5, 8.5, 4.2], ['rect', -1, cy - 0.9, W + 1, cy + 1.9, 0.9]);
  // buildings: their bottom line on the row above the plaza, the door in the middle of the front, the lower body solid
  const bline = cy - 4;
  const building = (b, fi, bx) => {
    placeObj(M, b, fi, bx * T + 8, bline * T);
    const f = objFrame(b, fi), wT = Math.round(f[2] / T), hT = Math.min(4, Math.round(f[3] * 0.55 / T));
    for (let y = bline - hT; y < bline; y++) for (let x = bx - Math.floor(wT / 2); x <= bx + Math.floor((wT - 1) / 2); x++) setSolid(M, x, y, 1);
    SH.push(['rect', bx - 1.1, bline - 0.6, bx + 2.1, cy - 0.5, 0.9]);
  };
  for (const S of GTOWN.shops) building(S.bank, S.fi, cx + S.dx);
  for (const [b, fi, dx] of GTOWN.houses) building(b, fi, cx + dx);
  // lamps at the plaza's corners, flowers along its south rim
  for (const [dx, dy] of [[-10, -2], [10, -2], [-10, 3], [10, 3]]) { placeObj(M, 6, 0, (cx + dx) * T + 8, (cy + dy) * T + 14); setSolid(M, cx + dx, cy + dy, 1); }
  for (let dx = -6; dx <= 6; dx += 3) if (Math.abs(dx) > 1) placeObj(M, 66, Math.abs(dx) % 4, (cx + dx) * T + 8, (cy + 4) * T + 12);
  M.goddessTown = { z, box, road: [cy - 1, cy + 1], g: [cx, cy - 1], w: [cx - 4, cy + 1], shops: GTOWN.shops.map(S => ({ ...S, bx: cx + S.dx, by: bline })) };
  M.spawn = [cx * T + 8, (cy + 1) * T + 8];
  M.goddessTown.solidKeep = new Set(); for (let i = 0; i < W * H; i++) { const x = i % W, y = (i - x) / W; if (M.solid[i] && x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3]) M.goddessTown.solidKeep.add(i); }
  M.reach = new Array(W * H).fill(0); floodReach(M, cx, cy + 1);
  GTOWN_KEYS[z] = key;
  return M;
}
{ const R = seededRng((WORLD_SEED ^ 0x60dde5) >>> 0); for (let z = 0; z < 5; z++) buildGoddessTown(z, R); }
// SKYREACH ISLES: the fire lands turned into a kingdom in the clouds, in the game's own unused cloud art (tileset 209 and the map z3l, which no zone ever used).
// Each map keeps its shape: where you could walk becomes cloud, and all else opens onto the sky. The cloud's edges are learned from z3l itself: for every neighbourhood of
// land and sky there, what tile it has, so the puffs, corners and drips hanging off the edges are the ones its artist laid. Objects give way to its trees, flowers and windmills.
const ISLES = { ts: 209, src: 'z3l', cell: 4, gaps: 0.2, open: new Set([1, 14, 74, 94]), keep: new Set([3, 13, 17, 26, 42, 54]) };
// the cloud art has straight edges, outer corners and inner corners and nothing else, so an island must be made of those: its shape is laid out on a coarse grid, as the islands of z3l are.
// Blocks that touch only at a corner are joined, since no tile draws that (the bit a blob autotile ignores).
function skyShape(M, r) {
  const c = ISLES.cell, W = M.w, H = M.h, CW = Math.ceil(W / c), CH = Math.ceil(H / c), G = new Uint8Array(CW * CH), at = (x, y) => x >= 0 && y >= 0 && x < CW && y < CH ? G[y * CW + x] : 0;
  for (let cy = 0; cy < CH; cy++) for (let cx = 0; cx < CW; cx++) { let n = 0; for (let y = cy * c; y < Math.min(H, (cy + 1) * c); y++) for (let x = cx * c; x < Math.min(W, (cx + 1) * c); x++) { const i = y * W + x; if (!M.solid[i] && (!M.reach || M.reach[i])) n++; } if (n >= c * c * 0.35) G[cy * CW + cx] = 1; }
  const sx = Math.min(CW - 1, Math.floor((M.spawn ? M.spawn[0] / WG_T : W / 2) / c)), sy = Math.min(CH - 1, Math.floor((M.spawn ? M.spawn[1] / WG_T : H / 2) / c)); G[sy * CW + sx] = 1;
  const flood = () => { const seen = new Uint8Array(CW * CH), st = [sy * CW + sx]; seen[st[0]] = 1; while (st.length) { const i = st.pop(), x = i % CW, y = (i - x) / CW; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy; if (at(a, b) && !seen[b * CW + a]) { seen[b * CW + a] = 1; st.push(b * CW + a); } } } return seen; };
  const whole = () => { const s = flood(); for (let i = 0; i < G.length; i++) if (G[i] && !s[i]) return false; return true; };
  // every part joins the rest by a straight road of blocks
  for (let guard = 0; guard < 60; guard++) {
    const s = flood(); let lost = -1; for (let i = 0; i < G.length; i++) if (G[i] && !s[i]) { lost = i; break; } if (lost < 0) break;
    const lx = lost % CW, ly = (lost - lx) / CW; let best = null, bd = 1e9; for (let i = 0; i < G.length; i++) if (s[i]) { const x = i % CW, y = (i - x) / CW, d = Math.abs(x - lx) + Math.abs(y - ly); if (d < bd) { bd = d; best = [x, y]; } }
    for (let x = Math.min(lx, best[0]); x <= Math.max(lx, best[0]); x++) G[ly * CW + x] = 1; for (let y = Math.min(ly, best[1]); y <= Math.max(ly, best[1]); y++) G[y * CW + best[0]] = 1;
  }
  const corners = () => { let bad = false; for (let y = 0; y < CH - 1; y++) for (let x = 0; x < CW - 1; x++) { const a = at(x, y), b = at(x + 1, y), d = at(x, y + 1), e = at(x + 1, y + 1); if ((a && e && !b && !d) || (b && d && !a && !e)) bad = true; } return bad; };
  // the sky let in: whole blocks, wherever what is left stays joined and nothing meets at a bare corner
  const list = []; for (let y = 1; y < CH - 1; y++) for (let x = 1; x < CW - 1; x++) if (at(x, y) && Math.abs(x - sx) + Math.abs(y - sy) > 2) list.push(y * CW + x);
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = list[i]; list[i] = list[j]; list[j] = t; }
  let left = Math.round(list.length * ISLES.gaps); for (const i of list) { if (left <= 0) break; G[i] = 0; if (whole() && !corners()) left--; else G[i] = 1; }
  for (let guard = 0; guard < 80 && corners(); guard++) for (let y = 0; y < CH - 1; y++) for (let x = 0; x < CW - 1; x++) { const a = at(x, y), b = at(x + 1, y), d = at(x, y + 1), e = at(x + 1, y + 1); if (a && e && !b && !d) G[y * CW + x + 1] = 1; else if (b && d && !a && !e) G[y * CW + x] = 1; }
  const L = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) L[y * W + x] = G[Math.floor(y / c) * CW + Math.floor(x / c)];
  return L;
}
// one tile of an island, laid as z3l lays them. On the land: 20 21 22 / 40 41 42 / 60 61 62, and 30 32 50 52 where the sky bites into a corner (NW NE SW SE).
// Round it, one tile out and solid: 80 and 82 down the sides, 90 91 92 along the foot, the rim 70 71 72 painted on the sky above (not the drips 100 101 102: they read as a waterfall).
// Where the land turns a corner round the sky: 110 and 111 painted on the sky, 112 and 113 at the foot.
function skyCell(at, x, y) {
  const n = at(x, y - 1), s = at(x, y + 1), e = at(x + 1, y), w = at(x - 1, y), ne = at(x + 1, y - 1), nw = at(x - 1, y - 1), se = at(x + 1, y + 1), sw = at(x - 1, y + 1);
  if (at(x, y)) { const t = !n ? (!w ? 20 : !e ? 22 : 21) : !s ? (!w ? 60 : !e ? 62 : 61) : !w ? 40 : !e ? 42 : !ne ? 32 : !nw ? 30 : !sw ? 50 : !se ? 52 : 41; return { t, o: -1, land: true, plain: t === 41 }; }
  if (w && s) return { t: 1, o: 110 }; if (e && s) return { t: 1, o: 111 }; if (w && n) return { t: 112, o: -1 }; if (e && n) return { t: 113, o: -1 };
  if (e) return { t: 80, o: -1 }; if (w) return { t: 82, o: -1 }; if (s) return { t: 1, o: 71 }; if (n) return { t: 91, o: -1 };
  if (se) return { t: 1, o: 70 }; if (sw) return { t: 1, o: 72 }; if (ne) return { t: 90, o: -1 }; if (nw) return { t: 92, o: -1 };
  return { t: 1, o: -1 };
}
// a half of the two-tile flower bush whose other half was laid over (a hedge, a crossing) becomes a whole small flower
function skyBushFix(M) { for (let i = 0; i < M.w * M.h; i++) { const x = i % M.w, o = M.overlay[i] - 1; if (o === 124 && (x + 1 >= M.w || M.overlay[i + 1] - 1 !== 125)) M.overlay[i] = 119 + 1; else if (o === 125 && (x < 1 || M.overlay[i - 1] - 1 !== 124)) M.overlay[i] = 123 + 1; } }
function skyify(key) {
  const M = WG_MAPS[key], town = /^o?town/.test(key), W = M.w, H = M.h, r = seededRng([...key].reduce((a, c) => a * 31 + c.charCodeAt(0), WORLD_SEED) >>> 0), inner = new Uint8Array(W * H), PLAIN = 41 + 1;
  const L = town ? new Uint8Array(W * H).fill(1) : skyShape(M, r), solid = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x < 1 || x >= W - 1 || y < 1 || y >= H - 2) L[y * W + x] = 0;   // room for the rim and the drips
  const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !!L[y * W + x];
  let bush = -1;   // the big flower bush is two tiles (124 125): its right half goes on the next cell
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, c = skyCell(at, x, y); let t = c.t, o = c.o;
    if (c.plain) { const v = r(); if (v < 0.05) t = 17; else if (v < 0.075) t = 19; else if (v < 0.095) { const k = Math.floor(r() * 7); o = k < 5 ? 119 + k : x + 1 < W && skyCell(at, x + 1, y).plain ? 124 : 119 + k - 5; } }   // cloud wisps and flowers, all walkable
    if (bush === i) o = 125; if (o === 124) bush = i + 1;
    M.ground[i] = (t + 1) | (c.land ? 0 : 1 << 8); M.overlay[i] = o + 1; solid[i] = c.land ? 0 : 1;
  }
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; let all = 1; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (solid[i + dy * W + dx]) all = 0; inner[i] = all; }
  for (let i = 0; i < W * H; i++) if (!town || solid[i]) M.solid[i] = solid[i];
  M.tileset = ISLES.ts; M.filler = 0; if (!town) M.objA = [];
  // a town's street in the cloud art: the pale paving stones (its old ash tile, 29, is a checker in this sheet and showed brown under the ash tint)
  if (town && M.sandShapes) { M.sandTile = 97; M.sandRim = ['rgba(120,150,210,0.3)', '#ffffff']; M.pathTint = null; }
  const taken = new Set(), free = (tx, ty, rad) => { for (let y = ty - rad; y <= ty + rad; y++) for (let x = tx - rad; x <= tx + rad; x++) { if (x < 0 || y < 0 || x >= W || y >= H || !inner[y * W + x] || taken.has(y * W + x)) return false; } return true; };
  const put = (b, f, tx, ty) => { taken.add(ty * W + tx); return [b, f, tx * WG_T + 8, ty * WG_T + 14]; }, out = [];
  // (a goddess town keeps its own buildings, lamps and flowers: GTOWN.own)
  for (const o of M.objB) { if (town || ISLES.keep.has(o[0]) || (M.goddessTown && GTOWN.own.has(+o[0]))) { out.push(o); continue; } const tx = Math.floor(o[2] / WG_T), ty = Math.floor(o[3] / WG_T); if (o[0] === 248 && tx >= 0 && ty >= 0 && tx < W && ty < H && free(tx, ty, 1)) out.push(put(201, 1, tx, ty)); }
  if (!town && !/s\d/.test(key)) {   // (road areas only: a side area's camp would give its folk the wrong job area) A CAMP on the clouds (about 4 areas in 10): the plain tent, well inside an island with an open yard before its door. Its own stream, so the islands keep their layout.
    const X = seededRng([...key].reduce((h, c) => (h * 43 + c.charCodeAt(0)) >>> 0, WORLD_SEED ^ 0x5c4a)), xi = (a, b) => a + Math.floor(X() * (b - a + 1));
    if (X() < 0.4) for (let k = 0; k < 300; k++) {
      const tx = xi(5, W - 6), ty = xi(6, H - 7); if (!free(tx, ty - 2, 3) || !free(tx, ty + 3, 2)) continue;
      out.push(put(5, 0, tx, ty));
      for (let y = ty - 5; y <= ty + 5; y++) for (let x = tx - 4; x <= tx + 4; x++) taken.add(y * W + x);
      for (let y = ty - 3; y <= ty; y++) for (let x = tx - 2; x <= tx + 2; x++) M.solid[y * W + x] = 1;
      break;
    }
  }
  if (!town) {
    const area = inner.reduce((a, b) => a + b, 0), scatter = (n, f) => { for (let i = 0; i < n * 6 && n > 0; i++) { const tx = Math.floor(r() * W), ty = Math.floor(r() * H); if (free(tx, ty, 1)) { const q = f(); out.push(put(q[0], q[1], tx, ty)); n--; } } };
    scatter(Math.round(area / 110), () => [202, Math.floor(r() * 3)]); scatter(Math.round(area / 1500), () => [205, 0]); scatter(Math.round(area / 320), () => [201, 1]);
    for (let n = Math.round(area / 150), k = 0; k < n * 8 && n > 0; k++) {   // a short hedge, planter or fence, as in z3l
      const tx = 2 + Math.floor(r() * (W - 6)), ty = 2 + Math.floor(r() * (H - 4)); if (!free(tx, ty, 1) || !free(tx + 2, ty, 1)) continue; const o = 116 + Math.floor(r() * 3), len = 2 + Math.floor(r() * 2);
      for (let q = 0; q < len; q++) { const i = ty * W + tx + q; M.overlay[i] = o + 1; M.solid[i] = 1; taken.add(i); } n--;
    }
    if (area > 500) for (let k = 0; k < 400; k++) { const tx = 4 + Math.floor(r() * (W - 8)), ty = 5 + Math.floor(r() * (H - 8)); if (free(tx, ty, 3)) { out.push(put(k % 2 ? 296 : 58, 0, tx, ty)); break; } }
    const sky = (tx, ty) => { for (let y = ty - 2; y <= ty + 1; y++) for (let x = tx - 3; x <= tx + 3; x++) if (x >= 0 && y >= 0 && x < W && y < H && L[y * W + x]) return false; return true; }; let c = Math.round(W * H / 120);
    for (let k = 0; k < 300 && c > 0; k++) { const tx = Math.floor(r() * W), ty = Math.floor(r() * H); if (sky(tx, ty)) { out.push([49, Math.floor(r() * 4), tx * WG_T, ty * WG_T]); c--; } }
    for (let k = 0; k < 200; k++) { const tx = 4 + Math.floor(r() * (W - 8)), ty = 3 + Math.floor(r() * (H - 6)); if (sky(tx, ty)) { out.push([305, 0, tx * WG_T, ty * WG_T]); break; } }
  }
  skyBushFix(M); M.skyL = L; M.objB = out; let sx = Math.floor((M.spawn ? M.spawn[0] : 0) / WG_T), sy = Math.floor((M.spawn ? M.spawn[1] : 0) / WG_T);
  if (!inner[sy * W + sx] || M.solid[sy * W + sx]) { const i = inner.findIndex((v, q) => v && !M.solid[q]); sx = i % W; sy = (i - sx) / W; M.spawn = [sx * WG_T + 8, sy * WG_T + 8]; }   // (a spawn the clouds left in the sky)
  floodReach(M, sx, sy);
}
for (const k of Object.keys(WG_MAPS)) if (WG_MAPS[k].tileset === 8) skyify(k);
// a goddess town in the clouds: the cloud's own trees and windmills keep off its square and its street (skyify lays them after the village)
for (const k of GTOWN_KEYS) { const M = WG_MAPS[k]; if (!M || !M.skyL) continue; const G = M.goddessTown, [x0, y0, x1, y1] = G.box, W = M.w;
  const inV = (x, y) => (x >= x0 && x <= x1 && y >= y0 && y <= y1) || (y >= G.road[0] && y <= G.road[1]);
  const off = o => { if (GTOWN.own.has(+o[0])) return false; const f = objFrame(o[0], o[1]); if (!f) return false; const fx = Math.floor((o[2] + f[4] + f[2] / 2) / WG_T), fy = Math.floor((o[3] + f[5] + f[3] - 2) / WG_T); return inV(fx, fy); };
  M.objB = M.objB.filter(o => !off(o)); M.objA = (M.objA || []).filter(o => !off(o));
  for (let y = y0; y <= y1; y++) for (let x = 0; x < W; x++) if (inV(x, y) && M.skyL[y * W + x] && !G.solidKeep.has(y * W + x)) setSolid(M, x, y, 0);
  floodReach(M, G.w[0], G.w[1]); }
// once the road is laid out: the crossings become part of the islands, so the cloud's edges turn into them with proper corners. The same map can come up twice along the road,
// each time with its crossings elsewhere, so each place gets its own copy.
function skyJoin(W2) {
  const regs = W2.regions, cells = new Set(), id = (x, y) => y * W2.w + x, sky = r => r && r.tileset === ISLES.ts;
  W2.bridges.forEach((bd, i) => { if (!bd || !(sky(regs[i]) || sky(regs[i + 1]))) return; for (let r = 0; r < (bd.h || 2); r++) for (let x = bd.x0; x <= bd.x1; x++) cells.add(id(x, bd.y + r)); });
  for (const r of regs) if (sky(r)) for (const u of r.subs || []) for (const [x, y] of u.path || []) cells.add(id(x, y));
  regs.forEach((r, n) => { if (!sky(r)) return; for (const q of [r, ...(r.subs || [])]) {
    const S = WG_MAPS[q.map]; if (!S || !S.skyL) continue; const key = `${q.map}@${n}`, M = Object.assign({}, S, { ground: S.ground.slice(), overlay: S.overlay.slice(), skyL: S.skyL.slice() }), W = M.w, H = M.h, L = M.skyL, touched = new Set();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (cells.has(id(q.ox + x, q.oy + y)) && !L[y * W + x]) { L[y * W + x] = 1; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (x + dx >= 0 && y + dy >= 0 && x + dx < W && y + dy < H) touched.add((y + dy) * W + x + dx); }
    for (let y = 0; y < H; y++) for (const x of [0, W - 1]) if (cells.has(id(q.ox + (x ? W : -1), q.oy + y))) for (let dy = -3; dy <= 3; dy++) if (y + dy >= 0 && y + dy < H) touched.add((y + dy) * W + x);
    for (let x = 0; x < W; x++) for (const y of [0, H - 1]) if (cells.has(id(q.ox + x, q.oy + (y ? H : -1)))) for (let dx = -3; dx <= 3; dx++) if (x + dx >= 0 && x + dx < W) touched.add(y * W + x + dx);
    const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H ? !!L[y * W + x] : cells.has(id(q.ox + x, q.oy + y));
    for (const i of touched) { const x = i % W, y = (i - x) / W, c = skyCell(at, x, y); if (c.plain && !(M.ground[i] >> 8) && !((M.ground[i] & 0xff) - 1 >= 20 && (M.ground[i] & 0xff) - 1 <= 62 && (M.ground[i] & 0xff) - 1 !== 41 && (M.ground[i] & 0xff) - 1 !== 17 && (M.ground[i] & 0xff) - 1 !== 19)) continue; M.ground[i] = (c.t + 1) | (c.land ? 0 : 1 << 8); M.overlay[i] = c.o + 1; }
    skyBushFix(M); WG_MAPS[key] = M; q.map = key;
  } });
}
// the set pieces of the old fire lands, in the isles' own art (landmarks.js, sites.js)
const SKY_SWAP = { 272: [296, 0], 273: [58, 0], 293: [205, 0], 33: [201, 1], 247: [205, 0], 29: [202, 1], 47: [49, 0], 5: [201, 1], 246: [202, 0] };
// random area variants: a little extra flavour on top of the map itself
const AREA_VARIANTS = [
  { id: 'normal', w: 6 },
  { id: 'elite', w: 1.4, name: 'Elite Grounds', tag: 'stronger monsters roam here' },
  { id: 'swarm', w: 1.6, name: 'Swarming', tag: 'monsters gather in great numbers' },
  { id: 'treasure', w: 1.0, name: 'Treasure Trove', tag: 'hidden chests lie scattered about' },
  { id: 'calm', w: 1.2, name: 'Quiet Glade', tag: 'few monsters — a place to breathe' },
];
function generateWilds(seed) {
  const R0 = seededRng(seed), RD = seededRng((seed ^ 0xd35e7) >>> 0), RB = seededRng((seed ^ 0xbeac4) >>> 0); let R = R0; const pick1 = a => a[Math.floor(R() * a.length)];   // (R: the stream in use; the desert's entries use RD, so a world made before the desert keeps its layout)
  // every zone: its generated areas, and (2026-11-13, the user: "zones still feel flat", chose both) a few of Zenonia's own hand-made
  // field maps of the same look, with their raised ledges, steps and mixed ground (the Sun Temple, z3m, still closes the far end)
  // (Zenonia's own field maps, ORIG_FIELDS, were mixed in here on 2026-11-13 and taken out the same day, the user: "EXTREMLY BAD tile
  // placement": they were cut from bigger worlds, so in the Wilds their cliffs stopped dead at the edges and the bridges landed in cliff
  // faces. The generated areas get the originals' look instead: fieldpatches.js.)
  // (2026-11-18, the user chose "whole Z2 maps": the Verdant Fields are Zenonia 2's own green field maps, uncut, in their own art,
  // joined by their own exits (z2links.js) instead of bridges. Z2V_ON false brings the generated areas back.)
  const pool = z => Z2V_ON && (Z2_ZONE_KEYS[z] || []).length ? Z2_ZONE_KEYS[z].slice() : GEN_KEYS[z].slice();
  // order: west (zone 3, ending at the Sun Temple) … east (zone 0), then the village
  const seq = [{ map: 'otown3', zone: -1, town: 4, key: 'town4' }, { map: 'z3m', zone: 4 }];   // (the Sun Temple closes the desert, the last zone)
  { const P = pool(4), out = []; let bag = [];   // the Sunscorch Desert, between the Frozen Abyss and the Sun Temple
    while (out.length < ZONE_LEN[4] - 1) {   // (the temple is its last stage)
      if (!bag.length) { bag = P.slice(); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(RD() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } }
      let k = bag.findIndex(m => m !== (out[out.length - 1] || {}).map); if (k < 0) k = 0;
      out.push({ map: bag.splice(k, 1)[0], zone: 4 });
    }
    out.splice(Math.floor(out.length / 2), 0, { map: 'otown4', zone: -1, town: 5, key: 'town5' });   // Mirage Springs, halfway along
    seq.push(...out); }
  for (let z = 3; z >= 0; z--) {
    if (z < 3) seq.push({ map: 'otown' + z, zone: -1, town: z + 1, key: 'town' + (z + 1) });   // the town at this zone's far end
    const P = pool(z), n = ZONE_LEN[z], out = [];
    let bag = [];
    while (out.length < n) {
      if (!bag.length) { bag = P.slice(); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } }
      let k = bag.findIndex(m => m !== (out[out.length - 1] || {}).map);
      if (k < 0) k = 0;
      out.push({ map: bag.splice(k, 1)[0], zone: z });
    }
    seq.push(...out);
  }
  // Driftwood Shore, the beach where a new hero wakes (beachmap.js), just west of the village. It is pushed after every zone
  // area, so the areas, their heights and their bridges come out exactly as before; only Hearthvale moves east.
  if (WG_MAPS.beach) seq.push({ map: 'beach', zone: -1, key: 'beach' });
  seq.push({ map: 'vtown', zone: -1, key: 'town' });
  // each zone's 5th area from Hearthvale (journey order: zoneAreas) is its goddess town (GODDESS TOWNS, above)
  for (let z = 0; z < 5; z++) { if (!GTOWN_KEYS[z]) continue; const idx = seq.map((q, i) => q.zone === z && q.map !== 'z3m' ? i : -1).filter(i => i >= 0); let i = idx[idx.length - 5]; const nextToTown = j => [seq[j - 1], seq[j + 1]].some(q => q && q.town);   // (never right beside an outpost town: Hikari's Haven was, by Mirage Springs, 2026-11-19)
    for (let back = 6; i != null && nextToTown(i) && back <= idx.length; back++) i = idx[idx.length - back];
    if (i != null) seq[i] = { map: GTOWN_KEYS[z], zone: z, goddessTown: true }; }
  const SUB_GAP = 3, BAND = SIDE.maxH + SUB_GAP + 1, MH = Math.max(...seq.map(s => WG_MAPS[s.map].h)) + 2, H = MH + BAND * 2, GAP = 4;   // (BAND: the room above and below the road)
  const seen = {}, regs = [];
  let ox = 0;
  for (const s of seq) {
    R = s.zone === 4 || s.town === 5 ? RD : s.key === 'beach' ? RB : R0;   // (the desert's areas and its town draw from their own stream; so does Driftwood Shore, so every older world keeps its rolls)
    const m = WG_MAPS[s.map];
    const occ = (seen[s.map] = (seen[s.map] || 0) + 1);
    const slack = MH - m.h;
    let oy = BAND + (s.zone < 0 ? Math.floor(slack / 2) : Math.floor(slack * (0.2 + R() * 0.6)));
    // the crossing needs a pair of rows where both this map and the previous one have open ground, and it should cut
    // as little as possible into either map (a long cut is a walkway over the map's own cliffs and water). Every
    // height is scored by its shortest crossing, plus a little for straying from the random pick; the best one wins.
    const prev = regs[regs.length - 1];
    if (prev) {
      const pr = edgeDist(prev.map, 'R'), cr = edgeDist(s.map, 'L');
      const cut = y0 => { let c = Infinity;
        for (let y = Math.max(prev.oy, y0) + 1; y < Math.min(prev.oy + prev.h, y0 + m.h) - 2; y++)
          c = Math.min(c, Math.max(pr[y - prev.oy], pr[y + 1 - prev.oy]) + Math.max(cr[y - y0], cr[y + 1 - y0]));
        return c; };
      let best = null, bc = Infinity;
      for (let y0 = BAND; y0 <= BAND + slack; y0++) { const c = cut(y0) * 4 + Math.abs(y0 - oy) * 0.3; if (c < bc) { bc = c; best = y0; } }
      if (best != null) oy = best;
    }
    // the empty band above or below a short map gets a second, smaller map of the same zone stacked into it
    // (joined to the main one by a short path); it stays clear of the river columns at both sides
    // The empty band above or below the map gets more land: a whole smaller map of the same zone when one fits
    // (otherwise it stays open water). It is joined to the main map by a short path and
    // stays clear of the river columns at both sides. (The main map keeps its height, so crossings still line up.)
    // the side areas: one above (the heights) and/or one below (the depths), clear of the river columns at both sides
    const subs = [];
    // every road area gets at least one (above or below, at random), often both
    const want = { up: R() < SIDE.up, down: R() < SIDE.down }; if (!want.up && !want.down) want[R() < 0.5 ? 'up' : 'down'] = true;
    if (s.zone >= 0 && s.map !== 'z3m' && !m.z2field) for (const below of [false, true]) {   // (a whole Zenonia 2 map has no side areas)
      if (!want[below ? 'down' : 'up']) continue;
      const C = SIDE_KEYS[s.zone].filter(k => WG_MAPS[k].w <= m.w - 6 && !subs.some(u => u.map === k)); if (!C.length) continue;
      const k = pick1(C), sm = WG_MAPS[k];
      const sy = below ? oy + m.h + SUB_GAP : oy - SUB_GAP - sm.h, sxo = 3 + Math.floor(R() * (m.w - sm.w - 6 + 1));
      if (sy < 1 || sy + sm.h > H - 1) continue;
      subs.push({ map: k, dx: sxo, oy: sy, w: sm.w, h: sm.h, tileset: sm.tileset, below });
    }
    let v = AREA_VARIANTS[0];
    if (s.zone >= 0 && s.map !== 'z3m') { let r = R() * AREA_VARIANTS.reduce((t, a) => t + a.w, 0); for (const a of AREA_VARIANTS) { r -= a.w; if (r <= 0) { v = a; break; } } }
    if (s.goddessTown) v = AREA_VARIANTS[0];   // (a goddess town is never a haunted or treasure area: the roll above still runs, so the rest of the world keeps its rolls)
    regs.push({ key: s.key || `${s.map}#${regs.length}`, map: s.map, town: s.town || 0, occ, zone: s.zone, ox, oy, w: m.w, h: m.h, tileset: m.tileset, filler: m.filler, variant: v.id, gen: !!m.gen,
      subs: subs.map(u => ({ ...u, ox: ox + u.dx })) });
    ox += m.w + GAP;
  }
  const W = ox - GAP;
  const solid = new Uint8Array(W * H).fill(1);
  for (const r of regs) {
    const m = WG_MAPS[r.map];
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) solid[(r.oy + y) * W + r.ox + x] = m.solid[y * m.w + x];
    for (const u of r.subs) { const sm = WG_MAPS[u.map]; for (let y = 0; y < sm.h; y++) for (let x = 0; x < sm.w; x++) solid[(u.oy + y) * W + u.ox + x] = sm.solid[y * sm.w + x]; }
  }
  // join each stacked map to its main map: the column where both have open ground closest to the facing edges,
  // carved two tiles wide through the gap (the tiles carved are remembered so they can be painted as a path)
  const mreach = (key, x, y) => { const mm = WG_MAPS[key]; return x >= 0 && y >= 0 && x < mm.w && y < mm.h && mm.reach[y * mm.w + x]; };
  for (const r of regs) {
    r.subs = r.subs.filter(u => {
      let best = null;
      for (let gx = u.ox + 1; gx < u.ox + u.w - 2; gx++) {
        // distance to open ground in the main map (from its facing edge inward) and in the stacked map (up to 14
        // tiles: the twilight woods' tree walls run deep)
        let dm = null, ds = null;
        for (let k = 0; k < 14; k++) { const my = u.below ? r.h - 1 - k : k; if (mreach(r.map, gx - r.ox, my) && mreach(r.map, gx + 1 - r.ox, my)) { dm = k; break; } }
        for (let k = 0; k < 14; k++) { const sy = u.below ? k : u.h - 1 - k; if (mreach(u.map, gx - u.ox, sy) && mreach(u.map, gx + 1 - u.ox, sy)) { ds = k; break; } }
        if (dm == null || ds == null) continue;
        const cost = dm + ds + R() * 1.5;
        if (!best || cost < best.cost) best = { cost, gx, dm, ds };
      }
      if (!best) {   // could not join: take the map back out
        const sm = WG_MAPS[u.map]; for (let y = 0; y < sm.h; y++) for (let x = 0; x < sm.w; x++) solid[(u.oy + y) * W + u.ox + x] = 1;
        return false;
      }
      const y0 = u.below ? r.oy + r.h - 1 - best.dm : u.oy + u.h - 1 - best.ds, y1 = u.below ? u.oy + best.ds : r.oy + best.dm;
      u.path = []; u.src = [best.gx - r.ox, u.below ? r.h - 1 - best.dm : best.dm];   // the main map's ground tile there paints the path
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (const x of [best.gx, best.gx + 1]) { if (solid[y * W + x]) u.path.push([x, y]); solid[y * W + x] = 0; }
      return true;
    });
  }
  const reachAt = (r, x, y) => { const m = WG_MAPS[r.map]; return x >= 0 && y >= 0 && x < m.w && y < m.h && m.reach[y * m.w + x]; };
  const bridges = [], BRIDGE_ROWS = 4;
  // each crossing is BRIDGE_ROWS tiles tall (fewer only where the two maps share no taller open stretch)
  for (let i = 0; i + 1 < regs.length; i++) {
    const a = regs[i], b = regs[i + 1];
    if (WG_MAPS[a.map].z2field || WG_MAPS[b.map].z2field) { bridges.push(null); continue; }   // (joined by their own exits instead: z2links.js)
    let best = null;
    // the way on winds: crossings alternate between the upper and the lower part of the land the two maps share, so
    // walking straight west only finds the river — each area has to be crossed up or down to the next bridge
    const sy0 = Math.max(a.oy, b.oy) + 1, sy1 = Math.min(a.oy + a.h, b.oy + b.h) - 1;
    // a town's crossings land on its road (Hearthvale's where it always was; an outpost's on both its ends)
    // (Hearthvale's west road: rows 16-19; an original-map town may name its own way in on each side, M.roadW / M.roadE, ORIG_TOWNS crossW / crossE)
    // (a goddess town's street runs edge to edge too, buildGoddessTown: its bridges land on it, 2026-11-20 the user: "path doesnt connect to it")
    const townRoad = (r, side) => { if (r.key === 'town') return r.oy + 18; if (r.key === 'beach') return r.oy + BEACH.roadRow; const m = WG_MAPS[r.map], gt = m && m.goddessTown; if (!r.town && !gt) return null; const rd = gt ? gt.road : m['road' + side] || m.road || OUTPOST.road; return r.oy + (rd[0] + rd[1] + 1) / 2; };
    // (an area with rooms off its road, buildGenArea POCKETS: the crossing lands where its road meets the edge)
    const trailRow = (r, side) => { const m = WG_MAPS[r.map], t = m && m['trail' + side]; return t == null ? null : r.oy + t + 0.5; };
    const ta = trailRow(a, 'E'), tb = trailRow(b, 'W'), tt = ta != null && tb != null ? (ta + tb) / 2 : ta ?? tb;
    const tw = townRoad(b, 'W') ?? townRoad(a, 'E') ?? tt;
    const want = tw != null ? tw : sy0 + (sy1 - sy0) * (i % 2 ? 0.18 + R() * 0.1 : 0.72 + R() * 0.1);
    for (let h = BRIDGE_ROWS; h >= 2 && !best; h--) {
      for (let y = sy0; y + h <= sy1; y++) {
        const xa = [], xb = [];   // per row: the last walkable column of the left map, the first of the right one
        for (let r = 0; r < h; r++) {
          let ea = null, eb = null;
          for (let x = a.w - 1; x >= 0; x--) if (reachAt(a, x, y + r - a.oy)) { ea = x; break; }
          for (let x = 0; x < b.w; x++) if (reachAt(b, x, y + r - b.oy)) { eb = x; break; }
          if (ea == null || eb == null) break;
          xa.push(a.ox + ea); xb.push(b.ox + eb);
        }
        if (xa.length < h) continue;
        const span = xa.reduce((t, x, r) => t + xb[r] - x, 0) / h;
        const cost = span * 4 + Math.abs(y + h / 2 - want) * (tw != null ? 8 : 1.6) + R() * 6;   // near the wanted height, a short cut through the banks
        if (!best || cost < best.cost) best = { cost, y, h, xa, xb };
      }
    }
    if (!best) {   // no shared walkable rows: carve a causeway
      const h = BRIDGE_ROWS, y = Math.floor(H / 2 - h / 2), xa = [], xb = [];
      for (let r = 0; r < h; r++) {
        let ea = a.w - 1, eb = 0;
        for (let x = a.w - 1; x >= 0; x--) if (reachAt(a, x, y + r - a.oy)) { ea = x; break; }
        for (let x = 0; x < b.w; x++) if (reachAt(b, x, y + r - b.oy)) { eb = x; break; }
        xa.push(a.ox + ea); xb.push(b.ox + eb);
      }
      best = { y, h, xa, xb };
    }
    const { y, h, xa, xb } = best;
    for (let r = 0; r < h; r++) for (let x = xa[r]; x <= xb[r]; x++) solid[(y + r) * W + x] = 0;
    bridges.push({ x0: Math.min(...xa), x1: Math.max(...xb), y, h });
  }
  // flood fill from the village so monsters only appear where the hero can walk
  const town = regs[regs.length - 1], s0 = WG_MAPS.vtown.spawn;
  const reach = new Uint8Array(W * H), st = [(town.oy + (s0[1] >> 4)) * W + town.ox + (s0[0] >> 4)];
  reach[st[0]] = 1;
  while (st.length) {
    const c = st.pop(), x = c % W, y = (c - x) / W;
    if (x + 1 < W && !solid[c + 1] && !reach[c + 1]) { reach[c + 1] = 1; st.push(c + 1); }
    if (x > 0 && !solid[c - 1] && !reach[c - 1]) { reach[c - 1] = 1; st.push(c - 1); }
    if (y + 1 < H && !solid[c + W] && !reach[c + W]) { reach[c + W] = 1; st.push(c + W); }
    if (y > 0 && !solid[c - W] && !reach[c - W]) { reach[c - W] = 1; st.push(c - W); }
  }
  for (const r of regs) { const m = WG_MAPS[r.map]; if (m.z2field) for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (m.reach[y * m.w + x]) reach[(r.oy + y) * W + r.ox + x] = 1; }   // (a whole Zenonia 2 map is reached through its exits, not by walking)
  for (const r of regs) { const [sx, sy] = WG_MAPS[r.map].spawn; r.spawn = [sx + r.ox * WG_T, sy + r.oy * WG_T]; }
  return { w: W, h: H, regions: regs, bridges, solid, reach, seed };
}

buildVillageMap();
buildArenaMap();

;
// ==== js/beachmap.js ====
'use strict';
// DRIFTWOOD SHORE (2026-11-30, the user: "lets do a path of exile begging play through, start on a beach ... build the tutorial zone
// to the left of the beginer town", then BUILD IT). A hand-built beach between the last Verdant Fields area and Hearthvale
// (worldgen.js generateWilds puts it in the chain just west of the village). Loaded after worldgen.js and before world.js.
// Its look, after many mock-ups (_mockups/beach_*.jpg): "whole zone beach with out the side, and make the plaements of the palm
// trees look nice", the foam shoreline down the side edges, then "build it". Only Zenonia 1's own tiles_1 pieces and objects,
// placed the way its maps place them (the user's standing rule: everything must blend with the game; no drawn shapes):
//   - the forest wall along the top over a thin strip of grass, ending in the grass-to-sand edge (2/3) with rounded sand tongues
//     (junction pieces 1 and 4, the rounded tip 16);
//   - sand everywhere below (7 with a few of its speckled pieces 8, 17, 27, 37) down to the sea's foam shore (131/132), one row of
//     shallows (124-127) and the open water (120, the river's water);
//   - down both side edges below the bridges, the foam shoreline 145 (water to the left) / 144 (water to the right), topped by the
//     corner piece where the sand meets the bridge rows (133 / 130); rocks (2:1) stand in the shallows at both bottom corners and off the middle;
//   - palms laid like a coast: a fringe along the grass edge with uneven gaps, a single palm frame up each river edge (the bridge
//     rows left open), three groves of different sizes with bushes round them, a pair by the wreck, a lone palm on the open sand;
//   - the wreck of Grandpa's boat (75:0) at the waterline, its timber (29:0), white driftwood (286:5/6), sand mounds (247:3),
//     shells (40:2/3) along the tide line, and the golden goddess statue (39:0) near the east end;
//   - beachstart.js warms the sand's own pixels (never the grass or the water).
// Rules kept: no original field map stitched in, no green moss (222), no black pillars (18).
const BEACH = {
  W: 72, H: 40, roadRow: 18, grass: 5, shore: 37, sideFrom: 20,
  tongues: [9, 22, 37, 50, 61],
  // the quest's stations (beachstart.js), in tiles, on open sand west to east
  wake: [17, 34], wreck: [20, 37], crates: [[24, 31], [25.6, 32.3], [23.4, 33.4]], slimes: [31, 28], crabs: [38, 21], dash: [44, 24],
  big: [51, 31], shrine: [64, 11],
};
const BEACH_SAND = [7, 8, 17, 27, 37];
function buildBeachMap() {
  const B = BEACH, W = B.W, H = B.H, GT = B.grass, SH = B.shore, M = blankMap(W, H, 1, 0), R = seededRng(23);
  M.name = 'Driftwood Shore'; M.beach = true; M.warmFrom = GT - 1;
  const put = (x, y, g, s) => setTile(M, x, y, g, s ? 1 : 0);
  const sandMid = () => (R() < 0.88 ? 7 : BEACH_SAND[1 + Math.floor(R() * 4)]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) put(x, y, 0, 0);
  // the grass edge, the sand, the sea's shore, the shallows, the open water
  for (let x = 0; x < W; x++) {
    put(x, GT, x % 2 ? 3 : 2, 0);
    for (let y = GT + 1; y < SH; y++) put(x, y, sandMid(), 0);
    put(x, SH, x % 2 ? 132 : 131, 1); put(x, SH + 1, 124 + (x % 4), 1);
    for (let y = SH + 2; y < H; y++) put(x, y, 120, 1);
  }
  for (const x of B.tongues) { put(x - 1, GT, 1, 0); put(x, GT, 7, 0); put(x + 1, GT, 4, 0); put(x, GT - 1, 16, 0); }
  // the side edges below the bridges: the foam shoreline, its corner piece at the top
  for (let y = B.sideFrom; y < SH; y++) { put(0, y, 145, 1); put(W - 1, y, 144, 1); }
  // and above the bridges, from the grass strip down to the bridge rows
  for (let y = GT + 1; y <= 15; y++) { put(0, y, 145, 1); put(W - 1, y, 144, 1); }
  // (2026-11-30, the user: "the edge of the beach cuts off i want it going all the way": the shoreline runs on past the bridge rows
  // too; there it is walkable, so the bridges still land)
  for (let y = 16; y < B.sideFrom; y++) { put(0, y, 145, 0); put(W - 1, y, 144, 0); }
  // the forest wall along the top (solid under its trunks: the top rows)
  for (let x = 0; x < W; x += 2) { placeObj(M, 1, 2, x * WG_T + 8, 1 * WG_T + 14); placeObj(M, 1, 1, (x + 1) * WG_T + 8, 2 * WG_T + 14); }
  for (let y = 0; y < 3; y++) for (let x = 0; x < W; x++) setSolid(M, x, y, 1);
  const busy = new Set(), keep = [B.wake, B.wreck, B.slimes, B.crabs, B.big, B.dash, ...B.crates];
  const near = (x, y, r) => keep.some(([a, b]) => Math.abs(a - x) <= r && Math.abs(b - y) <= r);
  // (both bridges land on rows 16-19 at the map's sides: nothing stands there)
  const open = (x, y) => (x < 3 || x > W - 4) && y >= 14 && y <= 21;
  const place = (b, fi, tx, ty, solid = true, dy = 14, jx = 0) => {
    const k = tx + ',' + ty; if (busy.has(k) || tx < 0 || ty < 0 || tx >= W || ty >= H || M.solid[ty * W + tx] || open(tx, ty) || near(tx, ty, 1)) return false;
    busy.add(k); placeObj(M, b, fi, tx * WG_T + 8 + jx, ty * WG_T + dy); if (solid) setSolid(M, tx, ty, 1); return true;
  };
  const palm = (x, y, big) => place(28, big ? 1 : 2, x, y, true, 14, Math.round((R() - 0.5) * 6));
  // a fringe of palms along the grass edge, uneven gaps, big and small
  for (let x = 2, i = 0; x < W - 2; i++) { palm(x, GT + 1 + (i % 3 === 1 ? 1 : 0), i % 3 !== 2); x += 3 + Math.floor(R() * 3); }
  // a single palm frame up each river edge, the bridge rows open
  for (const x of [1, W - 2]) for (const y of [8, 11, 24, 28, 32]) palm(x, y, true);
  // three groves of different sizes, tall palms at the heart, small ones and bushes round the rim
  const grove = (cx, cy, pts) => pts.forEach(([dx, dy, k]) => (k === 'b' ? place(1, 3, cx + dx, cy + dy, true, 12) : palm(cx + dx, cy + dy, k === 1)));
  grove(14, 11, [[0, 0, 1], [2, -1, 1], [1, 2, 1], [-2, 1, 2], [3, 2, 2], [-1, 3, 'b'], [4, 0, 'b']]);
  grove(46, 9, [[0, 0, 1], [2, 1, 1], [-2, 2, 2], [1, 3, 2], [4, 2, 'b']]);
  grove(59, 26, [[0, 0, 1], [-2, 1, 1], [1, 2, 1], [3, 0, 2], [-1, 4, 2], [2, 4, 'b'], [-3, 3, 'b']]);
  // a pair by the wreck, a lone palm on the open sand
  palm(11, 33, true); palm(13, 34, false); palm(33, 17, true);
  // (2026-11-30, the user: "bit more palm tress a bit empty": a small grove on the west side and pairs and singles through the open
  // sand, kept three tiles or more from the quest's stations so the fights have room)
  grove(8, 22, [[0, 0, 1], [2, 1, 2], [-1, 2, 'b'], [1, 3, 1]]);
  for (const [x, y, big] of [[24, 22, true], [26, 23, false], [55, 15, true], [57, 16, false], [36, 32, true], [38, 33, false], [63, 20, true], [27, 13, true], [40, 15, false], [58, 33, true], [19, 27, false], [66, 31, true]])
    if (![B.wake, B.slimes, B.crabs, B.dash, B.big, [B.dash[0] + 3, B.dash[1]], ...B.crates].some(([a, c]) => Math.abs(a - x) < 3 && Math.abs(c - y) < 3)) palm(x, y, big);
  // the wreck at the waterline, its timber, driftwood, mounds, shells along the tide line
  { const [wx, wy] = B.wreck; placeObj(M, 75, 0, wx * WG_T + 8, wy * WG_T + 4); for (let x = wx - 2; x <= wx + 3; x++) setSolid(M, x, wy - 1, 1); }
  for (const [b, fi, x, y, dy] of [[29, 0, 15, 35, 12], [286, 5, 28, 34, 12], [247, 3, 25, 16, 6], [247, 3, 53, 18, 6], [286, 5, 36, 13, 12]]) place(b, fi, x, y, false, dy);
  // (2026-11-30, the user: "dont use those 3 brown sprites at the bottom use the rock": rocks standing in the shallows, 2:1, at both
  // bottom corners and one off the middle of the beach, instead of the driftwood logs)
  for (const [x, y] of [[0, SH], [1, SH + 1], [W - 1, SH], [W - 2, SH + 1], [41, SH + 1]]) placeObj(M, 2, 1, x * WG_T + 8, y * WG_T + 12);
  for (let i = 0; i < 22; i++) place(40, 2 + (i % 2), 4 + Math.floor(R() * 64), SH - 1 - Math.floor(R() * 2), false, 12);
  // the goddess statue (39:0) on a broad base; beachstart.js makes her a shrine
  { const [sx, sy] = B.shrine; placeObj(M, 39, 0, sx * WG_T + 8, sy * WG_T + 6); for (let y = sy - 2; y <= sy; y++) for (let x = sx - 2; x <= sx + 2; x++) setSolid(M, x, y, 1); }
  M.spawn = [B.wake[0] * WG_T + 8, B.wake[1] * WG_T + 8];
  M.entry = [WG_T * 2, B.roadRow * WG_T + 8];
  floodReach(M, 2, B.roadRow);
  M.filler = 198;
  WG_MAPS.beach = M;
  return M;
}
buildBeachMap();

;
// ==== js/world.js ====
'use strict';
// Tilemap, camera, world rendering, and the three scenes: Town, Field (adventure), Arena (PvP).

const T = 16;
const MAPS = D.world.maps;
const pad3 = n => String(n).padStart(3, '0');

// Decoded game map: ground layer (u8 tile | flags<<8), overlay (tile+1, 0 = empty), objects, collision.
function mapSolidAt(map, x, y) {
  const tx = Math.floor(x / T), ty = Math.floor(y / T);
  if (tx < 0 || ty < 0 || tx >= map.w || ty >= map.h) return true;
  return !!map.solid[ty * map.w + tx];
}
function mapReach(map, x, y) {
  const tx = Math.floor(x / T), ty = Math.floor(y / T);
  return tx >= 0 && ty >= 0 && tx < map.w && ty < map.h && !!map.reach[ty * map.w + tx];
}

// All water is Zenonia 2's bright water (tileset 201, tile 5 — the Waterfall Terraces lake). Each tileset is copied
// once: tiles that are all water become that tile, and the blue water in shoreline tiles is repainted in its colours
// (darkest blue → its darkest, lightest → its lightest), so shores and open water match everywhere. Lava stays lava.
const WATER_REF = { ts: 201, tile: 5 }, LAVA_TS = new Set([8, 208]);
let WATER = null;
function waterRef() {
  if (WATER) return WATER;
  const im = img(D.world.tilesets[WATER_REF.ts]); if (!im || !im.complete || !im.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = c.height = T;
  const g = c.getContext('2d'); g.drawImage(im, (WATER_REF.tile % 16) * T, Math.floor(WATER_REF.tile / 16) * T, T, T, 0, 0, T, T);
  SOFT_ART.add(c);
  const px = g.getImageData(0, 0, T, T).data, cols = [];
  for (let i = 0; i < px.length; i += 4) cols.push([px[i], px[i + 1], px[i + 2]]);
  const lum = q => q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11;
  const pal = [...new Map(cols.map(q => [q.join(','), q])).values()].sort((a, b) => lum(a) - lum(b));
  return (WATER = { tile: c, pal, px });
}
const isWaterPx = (r, g, b) => { const [h, s2, l] = rgb2hsl(r, g, b); return h >= 188 && h <= 232 && s2 >= 0.42 && l >= 0.22 && l <= 0.78; };
// the Skyreach Isles' tileset keeps out of all that: its blue is open sky, so it is cut away and the sky below (drawSkyBelow) shows through
const TILESET_FIX = {}, REF_FLAT_WATER = [180, 181, 182, 183, 184, 185];   // 182–185: the same cyan, dithered lighter (the original's sky)
function tilesetImg(ts) {
  if (TILESET_FIX[ts]) return TILESET_FIX[ts];
  const im = img(D.world.tilesets[ts]), W = waterRef();
  if (!im || !im.complete || !im.naturalWidth || !W) return im;
  if (LAVA_TS.has(+ts)) return (TILESET_FIX[ts] = im);
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = +ts === DESERT_ROCK.ts ? 16 * T : +ts === ISLES.ts ? Math.max(im.naturalHeight, 11 * T) : im.naturalHeight;   // (tiles_3 gets room for the sandstone plateau pieces: desertRockRecolor)
  const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  SOFT_ART.add(c);
  if (+ts === WATER_REF.ts) {   // the reference tileset: only its flat cyan water tiles become the shared water (its
    for (const t of REF_FLAT_WATER) g.drawImage(W.tile, (t % 16) * T, Math.floor(t / 16) * T);   // blue-green trees must stay as drawn)
    return (TILESET_FIX[ts] = c);
  }
  // (2026-12-27, lag report JEAW4Y: up to 381 ms at the title. The pixels were read back from the graphics card, here and once more for the CPU copy,
  // each time waiting for all of its work. They are read from a copy in plain memory now, and the CPU copy is made from the same pixels)
  const soft = () => { const s = document.createElement('canvas'); s.width = c.width; s.height = c.height; return [s, s.getContext('2d', { willReadFrequently: true })]; };
  let id; try { const [, tg] = soft(); tg.drawImage(im, 0, 0); id = tg.getImageData(0, 0, c.width, c.height); } catch (e) { return (TILESET_FIX[ts] = im); }
  const d = id.data, cw = c.width, sky = +ts === ISLES.ts;
  for (let ty = 0; ty < c.height; ty += T) for (let tx = 0; tx < cw; tx += T) {
    let water = 0, solid = 0;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const i = ((ty + y) * cw + tx + x) * 4; if (d[i + 3] > 200) { solid++; if (isWaterPx(d[i], d[i + 1], d[i + 2])) water++; } }
    if (!water) continue;
    const whole = solid === T * T && water >= T * T * 0.86;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const i = ((ty + y) * cw + tx + x) * 4;
      if (whole && sky) { d[i + 3] = 0; continue; }
      if (whole) { const j = (y * T + x) * 4; d[i] = W.px[j]; d[i + 1] = W.px[j + 1]; d[i + 2] = W.px[j + 2]; d[i + 3] = 255; continue; }
      if (d[i + 3] <= 200 || !isWaterPx(d[i], d[i + 1], d[i + 2])) continue;
      if (sky) { d[i + 3] = 0; continue; }
      const l = rgb2hsl(d[i], d[i + 1], d[i + 2])[2], pal = W.pal, q = pal[clamp(Math.round((l - 0.22) / 0.56 * (pal.length - 1)), 0, pal.length - 1)];
      d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2];
    }
  }
  if (+ts === DESERT_ROCK.ts) { desertRockRecolor(d, cw); desertPlateauPieces(d, cw); }
  if (sky) islesPlateauPieces(d, cw);   // (Skyreach Isles' cloud-stone cliffs: plateaus.js, 2026-11-07)
  g.putImageData(id, 0, 0); { const [s, sg] = soft(); sg.putImageData(id, 0, 0); TILESET_SOFT.set(c, s); }
  return (TILESET_FIX[ts] = c);
}
// PHONE FRAME WORK (2026-11-28): a CPU copy of a piece of static art (the tilesets of tilesetImg, the water tile, the stone bridges:
// SOFT_ART), for the maps and ground chunks painted on the CPU (world.js chunkSteps): drawn from the graphics card's copy once (the
// same pixels; made afresh on the CPU a tileset came out a shade different), so a CPU canvas never reads the art back from the
// graphics card again. (The art itself stays on the graphics card: a CPU water tile made the other zones' chunks 20 ms slower.)
const TILESET_SOFT = new Map(), SOFT_ART = new WeakSet();
function tilesetSoft(c) {
  if (!(c instanceof HTMLCanvasElement)) return c;
  let s = TILESET_SOFT.get(c);
  // (LAG REPORT HF5FUT, 2026-12-03: the copy is made from the art's pixels (putImageData), as tilesetClean below was. One drawn with
  // drawImage from the graphics card's art tied every canvas it was drawn into to the graphics card, the ground chunks' work canvases
  // too: each one-pixel read of those then waited for all the graphics card's work, the game's own frame included (2-20 ms on this
  // PC, 95-110 ms on the user's phone, hundreds of reads a chunk). Now nothing ties them: a read is ~0.1 ms. Hashed against the old
  // ground: every chunk the same, but for the rounded tips of the trails beside the stone bridges in two Verdant Fields areas
  // (18 smoothing pixels each) and a +-1 shade under the bridges' worn stripe). The pixels are read from a throwaway copy, never
  // from the art itself: Chrome moves a canvas read more than once off the graphics card, and the art drawn from there (the water
  // fill of every other zone's chunks) then took 20-120 ms a fill on this PC.
  if (!s) {
    const tmp = document.createElement('canvas'); tmp.width = c.width; tmp.height = c.height;
    const tg = tmp.getContext('2d'); tg.drawImage(c, 0, 0);
    s = document.createElement('canvas'); s.width = c.width; s.height = c.height;
    s.getContext('2d', { willReadFrequently: true }).putImageData(tg.getImageData(0, 0, c.width, c.height), 0, 0);
    TILESET_SOFT.set(c, s);
  }
  return s;
}
// PHONE FRAME WORK, ROUND 2 (2026-11-29): a canvas that has drawn the copy above (art drawn from the graphics card's) stays tied
// to the graphics card: every read of it waits on the graphics card (~1 ms on this PC however little was drawn; measured: a
// one-pixel read after one tile 1.6 ms, after a hundred 1.9 ms, after none 0.8 ms), and the old maps paid that for every row of
// tiles (a 57-row map 83 ms in its steps, 18 ms in one go). A copy made from that copy's pixels (putImageData) is a plain CPU
// canvas: a map drawn from it is drawn and read on the CPU (the same map 12.6 ms in its steps, a row 0.2 ms). Used only for the
// maps with nothing but whole tiles on them (mapPlain): every one of their pixels is a copy of a tile pixel, the same on the CPU
// as on the graphics card (all 27 such maps and every chunk hashed). A map with soft shapes (the sand paths' and lakes' rounded
// edges, gv0 and vtown) keeps the copy above: its edges' smoothing came out a shade different on the CPU.
const TILESET_CLEAN = new Map();
function tilesetClean(c) {
  if (!(c instanceof HTMLCanvasElement)) return c;
  let s = TILESET_CLEAN.get(c);
  if (!s) {
    const d = tilesetSoft(c), w = c.width, h = c.height;
    s = document.createElement('canvas'); s.width = w; s.height = h;
    s.getContext('2d', { willReadFrequently: true }).putImageData(d.getContext('2d').getImageData(0, 0, w, h), 0, 0);
    TILESET_CLEAN.set(c, s);
  }
  return s;
}
// the art a map's tiles come from (renderMapBgSteps), and whether the map is only whole tiles (no shapes, shell, trimmed shore
// or objects painted on: mapPlain)
const mapArt0 = map => map.z2field ? img(D.world.tilesets[map.tileset]) : tilesetImg(map.tileset);
const mapPlain = (map, noObjA = true) => noObjA && map.tileset !== 100 && !(map.sandShapes && map.sandShapes.length) && !(map.grassShapes && map.grassShapes.length) && !(map.waterShapes && map.waterShapes.length) && !edgeTrim(map);
// (A CPU canvas that has drawn from another canvas is slow to read the first time, ~10-15 ms, and ~1 ms each time after: Chrome,
// measured 2026-11-28. Pictures (<img>) made of the art would avoid that, but a CPU canvas drawn only from pictures is kept as a
// recording and replayed where it is drawn, and maps and paths came out a shade different that way (chunk hashes); so the art is
// drawn from CPU canvases, and the chunks' work canvas is kept and used again (BG_POOL), which pays the first read once.)
// a CPU canvas's drawImage that takes the art's CPU copy (set on a ground chunk's own context while it is painted)
const CTX_DRAW = CanvasRenderingContext2D.prototype.drawImage;
function softDrawImage(im) {
  const s = im && (TILESET_SOFT.get(im) || (SOFT_ART.has(im) ? tilesetSoft(im) : null));
  if (s) { arguments[0] = s; }
  return CTX_DRAW.apply(this, arguments);
}

// THE DESERT'S ROCK ON PALE SAND: tiles_3's sandstone cliff pieces were drawn on the darker orange high ground (tile 84). In
// those pieces every pixel of that orange sand is made see-through, so the Sunscorch Desert's own pale sand shows through
// with its own grain and no seams (the mesas, plateaus.js). The art has no stairs, so four step tiles are painted into its
// empty slots (166-169: upper left, upper right, lower left, lower right) in the rock's own colours.
const DESERT_ROCK = { ts: 3, from: 84, tiles: [[96, 127], [160, 165]], steps: 166, rock: 107 };
function desertRockRecolor(d, cw) {
  const at = (t, x, y) => ((Math.floor(t / 16) * T + y) * cw + (t % 16) * T + x) * 4;
  const sand = new Set(); for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const i = at(DESERT_ROCK.from, x, y); sand.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]); }
  for (const [a, b] of DESERT_ROCK.tiles) for (let t = a; t <= b; t++) for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const i = at(t, x, y); if (d[i + 3] > 0 && sand.has(d[i] + ',' + d[i + 1] + ',' + d[i + 2])) d[i + 3] = 0;
  }
  // the rock's colours, dark to light (from a face piece)
  const lum = q => q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11, cols = [];
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const i = at(DESERT_ROCK.rock, x, y); if (d[i + 3] > 200) cols.push([d[i], d[i + 1], d[i + 2]]); }
  const pal = [...new Map(cols.map(q => [q.join(','), q])).values()].sort((p, q) => lum(p) - lum(q)); if (pal.length < 3) return;
  const dark = pal[0], mid = pal[Math.floor(pal.length * 0.5)], light = pal[Math.floor(pal.length * 0.85)], top = pal[pal.length - 1];
  const set = (t, x, y, c) => { const i = at(t, x, y); d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
  // the steps: tiles_1's grass stairs (56 57 / 66 67, the game's own step art), recoloured by brightness from rock (dark) to the
  // desert's sand (light), into 166-169; painted steps stand in only if that tileset is not loaded yet
  const g1 = img(D.world.tilesets[1]);
  if (g1 && g1.complete && g1.naturalWidth) {
    const c1 = document.createElement('canvas'); c1.width = g1.naturalWidth; c1.height = g1.naturalHeight; const x1 = c1.getContext('2d'); x1.drawImage(g1, 0, 0);
    const s1 = x1.getImageData(0, 0, c1.width, c1.height).data, w1 = c1.width, src = [56, 57, 66, 67], sp = [];
    const at1 = (t, x, y) => ((Math.floor(t / 16) * T + y) * w1 + (t % 16) * T + x) * 4;
    for (const t of src) for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const i = at1(t, x, y); if (s1[i + 3] > 128) sp.push(lum([s1[i], s1[i + 1], s1[i + 2]])); }
    const sand = []; for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const i = at(11, x, y); sand.push([d[i], d[i + 1], d[i + 2]]); }
    const ramp = [...pal.slice(0, Math.ceil(pal.length * 0.7)), ...[...new Map(sand.map(q => [q.join(','), q])).values()].sort((p2, q2) => lum(p2) - lum(q2))];
    const lo = Math.min(...sp), hi = Math.max(...sp);
    src.forEach((t, k) => { const dt = DESERT_ROCK.steps + k; for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const i = at1(t, x, y), j = at(dt, x, y); if (s1[i + 3] <= 128) { d[j + 3] = 0; continue; }
      const f = (lum([s1[i], s1[i + 1], s1[i + 2]]) - lo) / Math.max(1, hi - lo), q = ramp[Math.min(ramp.length - 1, Math.round(f * (ramp.length - 1)))];
      d[j] = q[0]; d[j + 1] = q[1]; d[j + 2] = q[2]; d[j + 3] = 255; } });
    return;
  }
  for (let k = 0; k < 4; k++) {   // 166 upper left, 167 upper right, 168 lower left, 169 lower right: four steps per tile (tread, edge, riser)
    const t = DESERT_ROCK.steps + k, right = k % 2 === 1;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const r = y % 4, edge = right ? x === T - 1 : x === 0, edge2 = right ? x === T - 2 : x === 1;
      set(t, x, y, edge ? dark : edge2 ? mid : r === 0 ? top : r === 1 ? light : r === 2 ? mid : dark);
    }
  }
}
// SANDSTONE PLATEAU PIECES: the grass lands' own plateau tiles (tiles_1: lip, sides, face, stairs) recoloured for the desert,
// grass to the zone's pale sand and earth to sandstone (each by brightness), into tiles_3's new rows from slot 176 on
// (the desert's plateaus are built exactly like the grass ones: plateaus.js set 3)
const DESERT_PIECES = { at: 176, src: [76, 77, 78, 79, 86, 96, 89, 99, 106, 107, 108, 109, 116, 117, 118, 119, 56, 57, 66, 67, 90, 91, 92, 93, 100, 103], shades: 20 };   // (90-103: the slanted front corners, cliffshapes.js; shades: only the first 20 set the brightness ranges, so the older pieces' colours stay as they were)
const desertPiece = t => DESERT_PIECES.at + DESERT_PIECES.src.indexOf(t);
function desertPlateauPieces(d, cw) {
  const g1 = img(D.world.tilesets[1]); if (!g1 || !g1.complete || !g1.naturalWidth) return;
  const c1 = document.createElement('canvas'); c1.width = g1.naturalWidth; c1.height = g1.naturalHeight; const x1 = c1.getContext('2d'); x1.drawImage(g1, 0, 0);
  const s1 = x1.getImageData(0, 0, c1.width, c1.height).data, w1 = c1.width;
  const at = (t, x, y, w) => ((Math.floor(t / 16) * T + y) * w + (t % 16) * T + x) * 4, lum = q => q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11;
  const pal = (t, w, src) => { const L = []; for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const i = at(t, x, y, w); if (src[i + 3] > 200) L.push([src[i], src[i + 1], src[i + 2]]); } return [...new Map(L.map(q => [q.join(','), q])).values()].sort((a, b) => lum(a) - lum(b)); };
  const sand = pal(11, cw, d), rock = pal(DESERT_ROCK.rock, cw, d); if (!sand.length || !rock.length) return;
  const green = (r, g, b) => g > r + 6 && g > b;
  // brightness ranges of the source's green and earth pixels, so each maps across its whole target ramp
  let gl = 1e9, gh = -1e9, el = 1e9, eh = -1e9;
  for (const t of DESERT_PIECES.src.slice(0, DESERT_PIECES.shades)) for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const i = at(t, x, y, w1); if (s1[i + 3] <= 128) continue; const L = lum([s1[i], s1[i + 1], s1[i + 2]]);
    if (green(s1[i], s1[i + 1], s1[i + 2])) { gl = Math.min(gl, L); gh = Math.max(gh, L); } else { el = Math.min(el, L); eh = Math.max(eh, L); } }
  const pick = (ramp, f) => ramp[Math.max(0, Math.min(ramp.length - 1, Math.round(f * (ramp.length - 1))))];
  const sandRamp = [...rock.slice(Math.floor(rock.length * 0.6)), ...sand];   // (grass shadows fall toward warm rock, its light toward sand)
  DESERT_PIECES.src.forEach((t, k) => { const dt = DESERT_PIECES.at + k;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const i = at(t, x, y, w1), j = at(dt, x, y, cw); if (s1[i + 3] <= 128) { d[j + 3] = 0; continue; }
      const L = lum([s1[i], s1[i + 1], s1[i + 2]]), g = green(s1[i], s1[i + 1], s1[i + 2]);
      const q = g ? pick(sandRamp, (L - gl) / Math.max(1, gh - gl)) : pick(rock, (L - el) / Math.max(1, eh - el));
      d[j] = q[0]; d[j + 1] = q[1]; d[j + 2] = q[2]; d[j + 3] = 255;
    } });
}
// SKYREACH ISLES' CLIFFS (2026-11-07): the grass plateau pieces (tiles_1) recoloured into tileset 209 from slot 144 (two new
// rows): the grass becomes the isles' own pale cloud ground (the palette of its floor tile, 41), the earth a soft lavender-grey
// cloud stone. plateaus.js PLAT_SETS[209] uses them (IP() gives a grass piece's slot here).
const ISLES_PIECES = { at: 144, src: DESERT_PIECES.src, floor: 41,
  stone: [[62, 64, 92], [84, 88, 120], [108, 112, 146], [134, 138, 170], [162, 166, 196], [192, 196, 222], [222, 226, 242]] };
function islesPlateauPieces(d, cw) {
  const g1 = img(D.world.tilesets[1]); if (!g1 || !g1.complete || !g1.naturalWidth) return;
  const c1 = document.createElement('canvas'); c1.width = g1.naturalWidth; c1.height = g1.naturalHeight; const x1 = c1.getContext('2d'); x1.drawImage(g1, 0, 0);
  const s1 = x1.getImageData(0, 0, c1.width, c1.height).data, w1 = c1.width;
  const at = (t, x, y, w) => ((Math.floor(t / 16) * T + y) * w + (t % 16) * T + x) * 4, lum = q => q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11;
  const L0 = []; for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const i = at(ISLES_PIECES.floor, x, y, cw); if (d[i + 3] > 200) L0.push([d[i], d[i + 1], d[i + 2]]); }
  const cloud = [...new Map(L0.map(q => [q.join(','), q])).values()].sort((a, b) => lum(a) - lum(b)); if (!cloud.length) return;
  const stone = ISLES_PIECES.stone, green = (r, g, b) => g > r + 6 && g > b;
  let gl = 1e9, gh = -1e9, el = 1e9, eh = -1e9;
  for (const t of ISLES_PIECES.src.slice(0, DESERT_PIECES.shades)) for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const i = at(t, x, y, w1); if (s1[i + 3] <= 128) continue; const L = lum([s1[i], s1[i + 1], s1[i + 2]]);
    if (green(s1[i], s1[i + 1], s1[i + 2])) { gl = Math.min(gl, L); gh = Math.max(gh, L); } else { el = Math.min(el, L); eh = Math.max(eh, L); } }
  const pick = (ramp, f) => ramp[Math.max(0, Math.min(ramp.length - 1, Math.round(f * (ramp.length - 1))))];
  const cloudRamp = [...stone.slice(3), ...cloud];   // (the grass's shadows fall toward the stone, its light toward the cloud ground)
  ISLES_PIECES.src.forEach((t, k) => { const dt = ISLES_PIECES.at + k;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const i = at(t, x, y, w1), j = at(dt, x, y, cw); if (j + 3 >= d.length) return; if (s1[i + 3] <= 128) { d[j + 3] = 0; continue; }
      const L = lum([s1[i], s1[i + 1], s1[i + 2]]), g = green(s1[i], s1[i + 1], s1[i + 2]);
      const q = g ? pick(cloudRamp, (L - gl) / Math.max(1, gh - gl)) : pick(stone, (L - el) / Math.max(1, eh - el));
      d[j] = q[0]; d[j + 1] = q[1]; d[j + 2] = q[2]; d[j + 3] = 255;
    } });
}
// (on a CPU canvas the water tile's CPU copy: PHONE FRAME WORK, tilesetSoft)
const waterPattern = g => { const W = waterRef(); return W ? g.createPattern(softCtx(g) ? tilesetSoft(W.tile) : W.tile, 'repeat') : '#2a8ae8'; };

// Pre-render ground + overlay + ground-level objects (layer A) into one canvas.
// PHONE FRAME WORK (2026-11-28): the work is done by renderMapBgSteps, a generator that stops after every row of tiles and
// between the last parts, so a map can be drawn a slice at a time in idle time (world.js chunkSteps); renderMapBg runs it in
// one go (or takes a map already drawn that way, MAP_PRE). soft: a canvas kept on the CPU (willReadFrequently), for the
// overworld maps that the Verdant Fields' chunks are painted from (mapSoft): those chunks are painted on the CPU. The pixels are
// the same as on the graphics card (all 147 overworld maps checked, 2026-11-28). flush: a CPU canvas draws what it has been given
// only when something reads it, so a map drawn a slice at a time reads one pixel after each row, to draw that row there and
// then (otherwise the whole map was drawn, 17-27 ms, by the first slice that used it).
const MAP_PRE = new Map();
// noObjA: the overworld draws the big painted objects itself, after the rivers
function renderMapBg(map, noObjA = false, soft = false) {
  const P = MAP_PRE.get(map);
  let G = null;
  if (P && P.noObjA === noObjA && P.soft === soft) { MAP_PRE.delete(map); if (P.c) return P.c; G = P.gen; }
  else G = renderMapBgSteps(map, noObjA, soft);
  let r = G.next(); while (!r.done) r = G.next();
  // (a job still holding this map's steps sees it finished)
  if (P && G === P.gen) P.c = r.value;
  return r.value;
}
// draws out what a canvas has been given so far, so the work lands in this step: a CPU canvas by reading one pixel, one of the
// graphics card by drawing it into a one-pixel canvas (which sends its drawing on without waiting for it)
let MAP_FLUSH = null;
function mapFlush(g) {
  if (softCtx(g)) { g.getImageData(0, 0, 1, 1); return; }
  if (!MAP_FLUSH) { const c = document.createElement('canvas'); c.width = c.height = 1; MAP_FLUSH = c.getContext('2d'); }
  MAP_FLUSH.drawImage(g.canvas, 0, 0, 1, 1, 0, 0, 1, 1);
}
function* renderMapBgSteps(map, noObjA = false, soft = false, flush = false) {
  const c = document.createElement('canvas');
  c.width = map.w * T; c.height = map.h * T;
  const g = c.getContext('2d', soft ? { willReadFrequently: true } : undefined);
  g.imageSmoothingEnabled = false;
  // (a whole Zenonia 2 map keeps its tiles as drawn: its sky stays sky)
  // (ROUND 2: a map of whole tiles only, on the CPU, is drawn from the plain CPU copy: tilesetClean)
  const plain = soft && mapPlain(map, noObjA), ts0 = mapArt0(map), ts = soft && ts0 ? (plain ? tilesetClean(ts0) : tilesetSoft(ts0)) : ts0;
  const tile = (t, fl, x, y) => {
    const sx = (t % 16) * T, sy = Math.floor(t / 16) * T;
    if (fl & 3) {
      g.save(); g.translate(x + (fl & 1 ? T : 0), y + (fl & 2 ? T : 0)); g.scale(fl & 1 ? -1 : 1, fl & 2 ? -1 : 1);
      g.drawImage(ts, sx, sy, T, T, 0, 0, T, T); g.restore();
    } else g.drawImage(ts, sx, sy, T, T, x, y, T, T);
  };
  const shell = map.tileset === 100 ? interiorShell(map) : null;
  const ov = map.overlay, trim = edgeTrim(map);
  // (Verdant Fields and Twilight Grove: the ground in map 088's tiles, the overlays from the copy with no plain ground colour, GROUND088)
  const G88 = map088(map) ? ground088Cells(map) : null, A88 = G88 ? BANK088.art : null;
  const cpu = a => soft && a ? (plain ? tilesetClean(a) : tilesetSoft(a)) : a;
  const ts88 = A88 ? cpu(A88.ts) : null, ov88 = A88 ? cpu(A88.over) : null;
  const tileFrom = (im, t, x, y) => g.drawImage(im, (t % 16) * T, Math.floor(t / 16) * T, T, T, x, y, T, T);
  yield;
  // (ROUND 2: drawn a slice at a time (flush), a step is as many tiles as the step size for this kind of map says (bgTune: about
  // BG_TUNE.ms on this device), each step drawn out at its end; in one go, a row a stop as before. The same tiles in the same order.)
  const kind = soft ? (plain ? 'map' : 'mapS') : 'mapG';
  let left = flush ? bgTuneSize(kind) : 0, n = 0;
  for (let ty = 0; ty < map.h; ty++) {
    for (let tx = 0; tx < map.w; tx++) {
      const i = ty * map.w + tx;
      if (flush && n >= left) { mapFlush(g); bgTuneMark(kind, n); yield; n = 0; left = bgTuneSize(kind); }
      n++;
      // (INTERIORS FRAMED, 2026-11-30: the black outside of a house, the shell and the void tile 25, is left clear: the room's
      // backdrop, interiorBackdrop, shows there; it was painted black)
      if (shell && shell[i]) continue;
      if (shell && (map.ground[i] & 0xff) - 1 === 25 && !(ov[i] & 0xff)) continue;
      // (left clear: the open water under the map shows through)
      if (trim && trim[i]) continue;
      const v = map.ground[i];
      // both layers store tile + 1; the ground's high byte is collision, not a flip
      if (G88 && G88[i]) tileFrom(ts88, G88[i] - 1, tx * T, ty * T);
      else if (v & 0xff) tile((v & 0xff) - 1, 0, tx * T, ty * T);
      const o = ov[i];
      if (o & 0xff) { if (ov88) tileFrom(ov88, (o & 0xff) - 1, tx * T, ty * T); else tile((o & 0xff) - 1, 0, tx * T, ty * T); }
    }
    if (!flush) yield;
  }
  if (flush) { mapFlush(g); bgTuneMark(kind, n); yield; }
  if (map.sandShapes && ts) { if (ts88) paintSand(g, map.sandShapes, ts88, GROUND088.sandTile, map.sandRim, map.pathTint); else paintSand(g, map.sandShapes, ts, map.sandTile, map.sandRim, map.pathTint); if (flush) mapFlush(g); yield; }
  // (green rings round the desert's oases: worldgen.js)
  if (map.grassShapes && map.grassShapes.length && ts) { paintSand(g, map.grassShapes, ts, map.grassTile, map.grassRim); if (flush) mapFlush(g); yield; }
  if (map.waterShapes && map.waterShapes.length && ts && !map.grassShapes) { paintWater(g, map.waterShapes, ts, map.poolTile, map.waterRim); if (flush) mapFlush(g); yield; }
  if (!noObjA) drawObjA(g, map, 0, 0);
  if (trim) (map.sea ? seaShores : trimShores)(g, map, trim);
  return c;
}

// is a context on the CPU (willReadFrequently)? Art made for it is kept on the CPU too (PHONE FRAME WORK, 2026-11-28)
const softCtx = g => !!(g && g.getContextAttributes && g.getContextAttributes().willReadFrequently);
// Soft sandy ground (Hearthvale's road, plaza and lanes): the shapes filled with the tileset's own sand (tile 7) as a
// pattern, over a darker worn rim and a pale lip, so the paths have the rounded, grassy edges of Zenonia's towns.
function paintSand(g, shapes, ts, tile = 7, rim = ['rgba(120,150,40,0.35)', '#e8dc9c'], tint = null) {
  const t = document.createElement('canvas'); t.width = t.height = T;
  t.getContext('2d', softCtx(g) ? { willReadFrequently: true } : undefined).drawImage(ts, (tile % 16) * T, Math.floor(tile / 16) * T, T, T, 0, 0, T, T);
  const pat = g.createPattern(t, 'repeat');
  const path = (grow) => { g.beginPath(); for (const s of shapes) {
    if (s[0] === 'ellipse') { g.moveTo(s[1] * T + s[3] * T + grow, s[2] * T); g.ellipse(s[1] * T, s[2] * T, s[3] * T + grow, s[4] * T + grow, 0, 0, Math.PI * 2); g.closePath(); }   // (each its own shape, or a line joins them and cuts a strip out of the road)
    else { const x = s[1] * T - grow, y = s[2] * T - grow, w = (s[3] - s[1]) * T + grow * 2, h = (s[4] - s[2]) * T + grow * 2, r = Math.min(s[5] * T + grow, w / 2, h / 2);
      g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  } };
  g.save();
  path(3); g.fillStyle = rim[0]; g.fill();    // worn ground round the edge
  path(1.5); g.fillStyle = rim[1]; g.fill();  // a lip
  path(0); g.fillStyle = pat; g.fill();                        // the sand
  if (tint) { path(0); g.fillStyle = tint; g.fill(); }        // a glow over it (the ember zone's ash roads)
  g.restore();
}
// Lakes in the generated areas: soft shapes filled with the shared water (tileset 1's water tile, already turned into
// Zenonia 2's bright water), a dark wet edge on the sand and a pale foam line just inside.
function paintWater(g, shapes, ts, tile = 120, rim = ['rgba(150,120,60,0.45)', 'rgba(255,255,255,0.55)']) {
  const t = document.createElement('canvas'); t.width = t.height = T;
  t.getContext('2d', softCtx(g) ? { willReadFrequently: true } : undefined).drawImage(ts, (tile % 16) * T, Math.floor(tile / 16) * T, T, T, 0, 0, T, T);
  const pat = g.createPattern(t, 'repeat');
  const path = grow => { g.beginPath(); for (const s of shapes) { g.moveTo(s[1] * T + s[3] * T + grow, s[2] * T); g.ellipse(s[1] * T, s[2] * T, s[3] * T + grow, s[4] * T + grow, 0, 0, Math.PI * 2); } };
  g.save();
  path(2); g.fillStyle = rim[0]; g.fill();   // the wet (or scorched, or frozen) edge
  path(0); g.fillStyle = pat; g.fill();
  path(-1.5); g.strokeStyle = rim[1]; g.lineWidth = 1; g.stroke();   // foam / glow / frost line
  g.restore();
}
// The maps come from the original games, where their edges led on to other maps: doorways and stairs at an edge now
// lead into open water. Doorway objects there are left out (stairs are mended in worldgen.js, fixEdgeStairs).
// A map's top and bottom rows are where it once continued into the next map: cliff ledges, fence ends and paths cut
// off by the edge. In the TRIM_ROWS rows at each end, every blocked cell with brown or grey scenery painted on it
// (cliff, post or step overlay tiles; green treetops stay) is left clear, so it becomes part of the open water, and a lake shore runs wherever that water meets walkable
// ground. (Those cells were blocked already, so where you can walk doesn't change.)
const TRIM_ROWS = 3;
function edgeTrim(map) {
  if (map.sea) return map.sea;   // (an area with a cut coast: zoneshapes.js)
  if (map._trim !== undefined) return map._trim;
  if (map.noTrim || map.z2field || map.tileset === 100 || map.tileset === ISLES.ts || LAVA_TS.has(map.tileset) || map === MAPS.vtown || !map.overlay) return (map._trim = null);   // (noTrim: an original-map town, worldgen.js ORIG_TOWNS: its edges are the town's, not a shore)
  { const im = img(D.world.tilesets[map.tileset]); if (!im || !im.complete || !im.naturalWidth) return null; }   // decide once the tile art is in
  const t = new Uint8Array(map.w * map.h); let any = false;
  for (let ty = 0; ty < map.h; ty++) {
    if (ty >= TRIM_ROWS && ty < map.h - TRIM_ROWS) continue;
    for (let tx = 0; tx < map.w; tx++) { const i = ty * map.w + tx, o = (map.overlay[i] & 0xff) - 1; if (map.solid[i] && o >= 0 && obstacleTile(map.tileset, o)) { t[i] = 1; any = true; } }   // cliffs, posts, steps — not green treetops
  }
  // a clear cell is only kept if it touches the map's edge through other clear cells (no lakes inside the map)
  const keep = new Uint8Array(t.length), st = [];
  for (let tx = 0; tx < map.w; tx++) for (const ty of [0, map.h - 1]) { const i = ty * map.w + tx; if (t[i] && !keep[i]) { keep[i] = 1; st.push(i); } }
  while (st.length) { const i = st.pop(), x = i % map.w, y = (i - x) / map.w;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { if (nx < 0 || ny < 0 || nx >= map.w || ny >= map.h) continue; const j = ny * map.w + nx; if (t[j] && !keep[j]) { keep[j] = 1; st.push(j); } } }
  return (map._trim = any ? keep : null);
}
// the lake shore around the cleared cells, on the sides that face walkable ground
function trimShores(g, map, trim) {
  const open = (x, y) => x >= 0 && y >= 0 && x < map.w && y < map.h && !trim[y * map.w + x] && !map.solid[y * map.w + x], bare = map.tileset !== 1 && map.tileset !== 201;   // (no lime bank on snow or stone)
  for (let ty = 0; ty < map.h; ty++) for (let tx = 0; tx < map.w; tx++) {
    if (!trim[ty * map.w + tx]) continue;
    if (open(tx, ty + 1)) edgeShore(g, tx * T, T, (ty + 1) * T, -1, bare);   // ground below, water above
    if (open(tx, ty - 1)) edgeShore(g, tx * T, T, ty * T, 1, bare);          // ground above, water below
    if (open(tx + 1, ty)) edgeShoreV(g, (tx + 1) * T, ty * T, T, -1, bare);   // ground right, water left
    if (open(tx - 1, ty)) edgeShoreV(g, tx * T, ty * T, T, 1, bare);          // ground left, water right
  }
}
// THE COAST CUT INTO AN AREA (zoneshapes.js, M.sea): the same shore bands as edgeShore round every cut cell, and its corners: each point
// of a corner takes the band of the side nearer to it, so the lines turn it without a gap. Behind trees only the water's own edge
function seaShores(g, map, sea) {
  const W = map.w, H = map.h, land = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !sea[y * W + x], green = map.tileset === 1 || map.tileset === 201, bank = () => green;   // (the grass rim runs on under the trees: they stand back from the water)
  const dot = (d, x, y) => { const b = SHORE_BANDS.find(([a, w]) => d >= a && d < a + w); if (b) { g.fillStyle = b[2]; g.fillRect(x, y, 1, 1); } };
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
    if (!sea[ty * W + tx]) continue;
    if (land(tx, ty + 1)) edgeShore(g, tx * T, T, (ty + 1) * T, -1, !bank(tx, ty + 1));
    if (land(tx, ty - 1)) edgeShore(g, tx * T, T, ty * T, 1, !bank(tx, ty - 1));
    if (land(tx + 1, ty)) edgeShoreV(g, (tx + 1) * T, ty * T, T, -1, !bank(tx + 1, ty));
    if (land(tx - 1, ty)) edgeShoreV(g, tx * T, ty * T, T, 1, !bank(tx - 1, ty));
  }
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const X = (tx + (sx > 0 ? 1 : 0)) * T, Y = (ty + (sy > 0 ? 1 : 0)) * T, px = (a, s, o) => s > 0 ? o + a : o - 1 - a, a = land(tx + sx, ty), b = land(tx, ty + sy), c = land(tx + sx, ty + sy);
    if (land(tx, ty)) { if (a || b || (map.riverSides && (tx + sx < 0 || tx + sx >= W))) continue;   // a point of land (but not at a river: its rocks turn the corner)
      if (!c) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) dot(Math.max(i, j), px(i, sx, X), px(j, sy, Y));
      if (bank(tx, ty)) for (let j = 1; j <= 6; j++) for (let i = 1; i <= 6; i++) dot(-Math.min(i, j), px(-i, sx, X), px(-j, sy, Y));
    } else if (a && b) {   // the end of a bay
      for (let j = 1; j <= 4; j++) for (let i = 1; i <= 4; i++) dot(Math.min(i, j) - 1, px(-i, sx, X), px(-j, sy, Y));
      if (c && bank(tx + sx, ty + sy) && bank(tx + sx, ty) && bank(tx, ty + sy)) for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) dot(-1 - Math.max(i, j), px(i, sx, X), px(j, sy, Y));
    }
  }
}
const seaAt = (R, x, y) => { const M = regMap(R); return !!(M && M.sea && x >= 0 && y >= 0 && x < M.w && y < M.h && M.sea[y * M.w + x]); };
const EXIT_OBJS = new Set(['244:0', '100:48']), EDGE_EXIT = 6;
function edgeExit(map, bank, fi, x, y) {
  if (!EXIT_OBJS.has(`${pad3(bank)}:${fi}`) || map.tileset === 100) return false;
  const r = objRec(pad3(bank), fi); if (!r) return false;
  const x0 = (x + r[4]) / T, y0 = (y + r[5]) / T, x1 = x0 + r[2] / T, y1 = y0 + r[3] / T;
  return x0 < EDGE_EXIT || y0 < EDGE_EXIT || x1 > map.w - EDGE_EXIT || y1 > map.h - EDGE_EXIT;
}
// The green lands' maps were cut from a bigger world, so their left and right edges are full of cut-off cliffs, rocks
// and shore pieces. As in Zenonia's own maps, a line of pines closes each edge instead: a staggered wall of the town's
// pine trees stands on the edge columns' solid, dry cells (walkable cells, water and the bridge landings stay open,
// so no path is blocked — the trees only hide what was already a wall).
function edgeForest(w) {
  const near = (gx, gy) => WILDS.bridges.some(b => b && gx >= b.x0 - 2 && gx <= b.x1 + 2 && gy >= b.y - 2 && gy <= b.y + bridgeRows(b) + 1);
  for (const R of REGIONS) for (const q of [R, ...(R.subs || [])]) {
    if (q.tileset !== 1 && q.tileset !== 201) continue;
    const M = MAPS[q.map]; if (!M || q.map === 'vtown' || M.town || M.z2field) continue;   // (a whole Zenonia 2 map has its own edges: z2links.js)
    const dry = (x, y) => { if (x < 0 || y < 0 || x >= M.w || y >= M.h) return false; const i = y * M.w + x, t = (M.ground[i] & 0xff) - 1;
      return M.solid[i] && !REF_FLAT_WATER.includes(t) && t !== 120 && !(EDGE_WATER[M.tileset] && EDGE_WATER[M.tileset].has(t)) && !waterTile(M.tileset, t); };
    for (const [x0, step] of [[0, 1], [M.w - 1, -1]]) for (let y = 1; y < M.h; y++) {
      for (const [dx, k, odd] of [[0, 2, 0], [step, 2, 1]]) {   // whole pines on the outer column and a step in, alternating rows (the trunk-less tops looked cut in half)
        const x = x0 + dx; if ((y + odd) % 2 || !dry(x, y) || !dry(x0, y) || near(q.ox + x, q.oy + y)) continue;
        const o = makeMapObject([1, k, (q.ox + x) * T + 8, (q.oy + y) * T + 14]);
        if (o) { o.box = null; o.edgeTree = true; w.objects.push(o); }
      }
    }
  }
}
// a map's ground-level painted objects (trees, statues, rocks…) at an offset (no fires, no doorways off the edge)
function drawObjA(g, map, ox, oy) {
  const oimg = img(D.objects.img);
  for (const [bank, fi, x, y] of map.objA) {
    if (FIRE_BANKS.has(pad3(bank))) continue;
    if (edgeExit(map, bank, fi, x, y)) continue;   // a doorway at the map's edge would lead into the open water
    const rec = objRec(pad3(bank), fi);
    if (rec) g.drawImage(oimg, rec[0], rec[1], rec[2], rec[3], ox + x + rec[4], oy + y + rec[5], rec[2], rec[3]);
  }
}
// Interiors: the decoded homes paint blocked wood floor all around the rooms (above the walls, down the sides).
// In the original that is the black outside of the house: every blocked floor cell that connects to the void
// without furniture standing on it is drawn black.
function interiorShell(map) {
  if (map._shell) return map._shell;
  const W = map.w, H = map.h, n = W * H, t = i => (map.ground[i] & 0xff) - 1, FLOOR = new Set([24, 27, 28]);
  const cov = new Uint8Array(n);
  for (const [bank, fi, x, y] of map.objB.concat(map.objA)) {
    const r = objRec(pad3(bank), fi); if (!r) continue;
    const x0 = x + r[4], y0 = y + r[5];
    for (let ty = Math.floor(y0 / T); ty <= Math.floor((y0 + r[3] - 1) / T); ty++)
      for (let tx = Math.floor(x0 / T); tx <= Math.floor((x0 + r[2] - 1) / T); tx++)
        if (tx >= 0 && ty >= 0 && tx < W && ty < H) cov[ty * W + tx] = 1;
  }
  const out = new Uint8Array(n), st = [];
  for (let i = 0; i < n; i++) if (t(i) === 25) st.push(i);
  while (st.length) {
    const i = st.pop(), x = i % W, y = (i / W) | 0;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx;
      if (!out[j] && map.solid[j] && FLOOR.has(t(j)) && !cov[j]) { out[j] = 1; st.push(j); }
    }
  }
  return (map._shell = out);
}

// ---------------------------------------------------------------- objects
// object banks left out of the game entirely: Zenonia 2's green moss patches, the brown smoke wisps, the purple columns
// (with no wall behind them they stood floating in the open)
const HIDDEN_BANKS = new Set(['222', '076', '298']), HIDDEN_FRAMES = new Set(['248:1', '259:0']);   // (248:1: a black splotch; 259:0: stray lengths of the Sun Temple's wall)
function objRec(bank, fi = 0, t = null) {
  if (HIDDEN_BANKS.has(bank) || ((bank === '248' || bank === '259') && HIDDEN_FRAMES.has(`${bank}:${fi}`))) return null;   // (the key is only built for the two banks with a hidden frame: objRec runs ~200 times a frame)
  const b = D.objects.banks[bank];
  if (!b) return null;
  let idx = b.f[fi];
  // animated banks (fountains, windmills, torches) cycle when placed on their first animation frame
  if (t != null && b.anim && b.anim.length > 1 && b.anim[0][0] === fi) {
    const e = seqFrame(b.anim, t, true);
    if (e && b.f[e[0]] >= 0) idx = b.f[e[0]];
  }
  return idx >= 0 ? D.objects.frames[idx] : null;
}
// Map objects are positioned by their origin; frame offsets place the sprite.
// No fire in the world: torches & campfires (020), fire pots & braziers (037), flames (051), fireplaces & bonfires (061)
// and fire pillars (297) are left out of every map.
// (2026-12-21, the user: "dont use those black circles add to exclude list like the fire": the big dark pits of the original
// twilight caves (214) are left out too; origcaves.js ocaveOpenPits makes the floor under them walkable)
const FIRE_BANKS = new Set(['020', '037', '051', '061', '297', '214']);
function makeMapObject([bank, fi, x, y, solid]) {
  if (FIRE_BANKS.has(pad3(bank))) return null;
  const o = { bank: pad3(bank), fi, x, y };
  const rec = objRec(o.bank, fi);
  if (!rec) return null;
  o.bottom = y + rec[5] + rec[3];
  if (o.bank === '006' && fi === 0) o.sortY = o.bottom - 14;   // a lamp post is thin: beside its base you stand in front of it, only well behind it does it pass over you
  if (o.bank === '011' && fi === 2) o.ground = true;   // the plaza fountain is one wide, flat picture (plaza, pool, bushes): you always stand on top of it, and worldgen walls off the pool
  applyPropSpec(o, rec);
  if (solid && !o.box) {
    const w = rec[2], h = rec[3];
    const bh = Math.min(14, Math.max(6, h * 0.3));
    o.box = { x: x + rec[4] + w * 0.18, y: o.bottom - bh, w: w * 0.64, h: bh };
  }
  return o;
}
// a solid object big enough to swallow the hero whole (a tent, a tree stump) turns see-through while they're behind it
const SEE_THROUGH = { minW: 36, minH: 34, alpha: 0.45, side: 6 };
function behindObj(o, rec) {
  const p = o.box && rec[2] >= SEE_THROUGH.minW && rec[3] >= SEE_THROUGH.minH && window.GAME && GAME.world && GAME.world.player; if (!p) return false;
  const x0 = o.x + rec[4], y0 = o.y + rec[5], S = SEE_THROUGH.side, y1 = o.sortY ?? o.bottom;
  const hid = a => a.x > x0 - S && a.x < x0 + rec[2] + S && a.y < y1 && a.y > y0;
  if (hid(p)) return true;
  // a monster behind it shows through too (2026-11-13, the user: "enemies below tree": a foe in the canopy was hidden)
  const L = GAME.world.foesNear; if (!L) return false;
  for (let i = 0; i < L.length; i++) if (hid(L[i])) return true;
  return false;
}
// trees that sway in the breeze (grass pines, snow pines, and 201's trees) and how far: a shear of k, about 2 px at a pine's top
// (2026-11-20, the user: "trees are still swaying make them static not moving": the breeze is off, every tree stands still)
const TREE_SWAY = Object.assign(new Set([]), { k: 0 });
// THE DRAW LIST POOL (2026-11-08, performance): drawWorld used to make a fresh { y, draw: closure } for every visible object and
// actor each frame (~300, the biggest share of the game's per-frame garbage). Objects and actors now reuse pooled entries that
// only say what to draw (k: 1 object, 2 actor; r: the thing); other code still pushes its own { y, draw } entries as before.
const DRAW_POOL = { list: [], objs: [], n: 0 };
function drawPoolTake(y, k, r) { let it = DRAW_POOL.objs[DRAW_POOL.n]; if (!it) it = DRAW_POOL.objs[DRAW_POOL.n] = { y: 0, k: 0, r: null, draw: null }; DRAW_POOL.n++; it.y = y; it.k = k; it.r = r; return it; }
// an object in the depth-sorted list: the sprite, and a well's or quest well's mark and prompt
function drawObjItem(o, world, now) {
  drawObj(o, now);
  const open = wellOpen(GAME, o);
  if ((isQuestWell(o) && questMarkWell(GAME)) || open) { const r = objRec(o.bank, o.fi); if (r) drawQuestMark(o.x + r[4] + r[2] / 2, o.y + r[5] - 12, now); }
  if (open && wildWellNear(world) === o) text('Enter: lower the bucket', o.x, o.y - 40, '#9fd8ff', 7);
}
const DRAW_BY_Y = (a, b) => a.y - b.y;
// the picture an object is cut from (z2tint.js swaps in Verdant Fields' Zenonia 2 colours)
function objAtlas(o) { return img(D.objects.img); }
function drawObj(o, now) {  if (o.draw) return o.draw(o, now);   // home furniture draws itself
  const rec = objRec(o.bank, o.fi, now);
  if (!rec) return;
  const see = behindObj(o, rec), dim = o.alpha != null || see;
  if (dim) { ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(o.alpha ?? 1, see ? SEE_THROUGH.alpha : 1)); }
  if (o._sway === undefined || o._swayFi !== o.fi) { o._sway = TREE_SWAY.has(Number(o.bank) + ':' + o.fi); o._swayFi = o.fi; }   // (worked out once per object, not every frame)
  const sway = now && o._sway ? Math.sin(now / 1700 + o.x * 0.013) * TREE_SWAY.k + Math.sin(now / 610 + o.x * 0.031) * TREE_SWAY.k * 0.25 : 0;
  if (sway) {   // THE BREEZE: a tree leans a touch about its foot, slowly, each on its own beat (its top moves 2 px at most)
    const bx = o.x + rec[4] + rec[2] / 2, by = o.y + rec[5] + rec[3];
    ctx.transform(1, 0, sway, 1, -sway * by, 0);   // (lean about its foot, then lean straight back: cheaper than saving the whole canvas state)
    ctx.drawImage(objAtlas(o), rec[0], rec[1], rec[2], rec[3], Math.round(o.x + rec[4]), Math.round(o.y + rec[5]), rec[2], rec[3]);
    ctx.transform(1, 0, -sway, 1, sway * by, 0);
  } else ctx.drawImage(objAtlas(o), rec[0], rec[1], rec[2], rec[3], Math.round(o.x + rec[4]), Math.round(o.y + rec[5]), rec[2], rec[3]);
  if (o.mimic && !o.opened) drawMimicTell(o, rec, now);
  if (dim) ctx.restore();
}

// ---------------------------------------------------------------- actor rendering
// FILTERED SPRITES, CACHED (2026-11-27, improvement list B1). A canvas filter (a boss's glow, a status tint, the transcended
// rim, the dash trail, the wolf...) is costly when run on every sprite every frame. Now a sprite frame is run through its filter
// once, into a small canvas at the screen's real pixel size (so the glow's blur is the same as before), and that copy is just
// stamped after. Keyed by (image, frame rect, size on screen, smoothing, filter); the 300 most recent are kept (and at most about
// 16 M pixels). Callers set ctx.filter exactly as before and call drawFiltered / drawBankFrameF, which read it: on Fast
// (perfmemo.js) the filter is never set, so nothing is filtered, as before. A turned or mirrored draw, or a frame that would make
// more than FCACHE.perFrame new copies, is drawn the old way.
const FCACHE = { map: new Map(), ids: new WeakMap(), nid: 1, px: 0, maxN: 300, maxPx: 16e6, made: 0, frame: -1, perFrame: 24, pads: new Map() };
function fcPad(f) {
  let v = FCACHE.pads.get(f); if (v !== undefined) return v;
  let sum = 0; if (/drop-shadow|blur/.test(f)) for (const m of f.matchAll(/(-?[\d.]+)px/g)) sum += Math.abs(parseFloat(m[1])) || 0;
  v = sum ? Math.ceil(sum * 2 + 2) : 0;
  if (FCACHE.pads.size > 400) FCACHE.pads.clear();
  FCACHE.pads.set(f, v); return v;
}
// COLOUR-ONLY FILTERS AT THE ART'S OWN SIZE (2026-11-28, phone lag fix). Hue, saturation, sepia, brightness, contrast, greyscale,
// invert and opacity change each pixel's colour on its own, so filtering the art first and then scaling it comes out the same as
// scaling and then filtering. Such a filter (a skill effect's element tint, a hit's white flash, a burn or freeze tint) is run
// once over the whole sheet (or, for a sheet over FC_SHEET_PX, over the one frame) at the art's own size, and that copy is drawn
// with the usual transform, smoothing and seam. Before, each frame of each effect was filtered again at its size on screen, and a
// squashed or turned sprite (a monster shuddering from a hit, a rotated beam) ran the filter live on the screen every frame:
// many fresh filter passes in the moment a skill or an attack landed, the hitch on phones.
const FC_COLOR = /^(\s*(hue-rotate|saturate|sepia|brightness|contrast|grayscale|invert|opacity)\(\s*-?[\d.]+(deg|%)?\s*\))+\s*$/, FC_SHEET_PX = 1.1e6;
FCACHE.col = new Map();
function fcColorOnly(f) {
  let v = FCACHE.col.get(f); if (v !== undefined) return v;
  v = FC_COLOR.test(f); if (FCACHE.col.size > 400) FCACHE.col.clear();
  FCACHE.col.set(f, v); return v;
}
// the filtered copy of im (or of its sw x sh frame at sx, sy) for colour filter f; build: false only looks (fcWarm builds ahead)
function fcTinted(im, sx, sy, sw, sh, f, build = true) {
  const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height; if (!(W > 0 && H > 0)) return null;
  let id = FCACHE.ids.get(im); if (!id) { id = FCACHE.nid++; FCACHE.ids.set(im, id); }
  const whole = W * H <= FC_SHEET_PX, key = id + '|' + W + 'x' + H + '|' + (whole ? 'sheet' : sx + ',' + sy + ',' + sw + ',' + sh) + '|c|' + f;
  const M = FCACHE.map; let e = M.get(key);
  if (e) { M.delete(key); M.set(key, e); return e; }
  if (!build) return null;
  const fr = typeof PMEMO !== 'undefined' ? PMEMO.f : Math.floor(performance.now() / 16);
  if (FCACHE.frame !== fr) { FCACHE.frame = fr; FCACHE.made = 0; }
  if (FCACHE.made >= FCACHE.perFrame) return null;
  FCACHE.made++;
  const c = document.createElement('canvas'); c.width = whole ? W : Math.ceil(sw); c.height = whole ? H : Math.ceil(sh);
  const g = c.getContext('2d'); g.filter = f;
  try { if (whole) g.drawImage(im, 0, 0); else g.drawImage(im, sx, sy, sw, sh, 0, 0, sw, sh); } catch (err) { return null; }
  e = { c, whole, n: c.width * c.height }; M.set(key, e); FCACHE.px += e.n;
  while (M.size > FCACHE.maxN || (FCACHE.px > FCACHE.maxPx && M.size > 1)) { const k0 = M.keys().next().value; FCACHE.px -= M.get(k0).n; M.delete(k0); }
  return e;
}
// draws through the colour copy; false when it can't (no copy this frame, or a whole-image draw of a sheet too big to copy whole)
function fcTintDraw(im, sx, sy, sw, sh, dx, dy, dw, dh, seam, f) {
  if (seam && !(sw > 0 && sh > 0)) return false;
  const e = fcTinted(im, sx, sy, sw, sh, f); if (!e || (!seam && !e.whole)) return false;
  ctx.filter = 'none';
  try { if (!seam) ctx.drawImage(e.c, dx, dy); else if (e.whole) ctx.drawImage(e.c, sx, sy, sw, sh, dx, dy, dw, dh); else ctx.drawImage(e.c, 0, 0, sw, sh, dx, dy, dw, dh); }
  finally { ctx.filter = f; }
  return true;
}
// builds a sheet's colour copy ahead of need, in idle time (perfmemo.js PWARM): the first cast of a skill then finds it ready
function fcWarm(im, f) { if (!im || !im.complete || !im.naturalWidth || !fcColorOnly(f)) return; FCACHE.frame = -2; FCACHE.made = 0; fcTinted(im, 0, 0, im.naturalWidth, im.naturalHeight, f); }
// draws im's (sx, sy, sw, sh) to (dx, dy, dw, dh) through the current ctx.filter; seam: the old call was a 9-argument drawImage
// (laid a hair larger while the world is drawn, seamlessImage); without it the old call was drawImage(im, dx, dy)
function drawFiltered(im, sx, sy, sw, sh, dx, dy, dw, dh, seam = true) {
  const f = ctx.filter;
  const old = () => { if (seam) ctx.drawImage(im, sx, sy, sw, sh, dx, dy, dw, dh); else ctx.drawImage(im, dx, dy); };
  if (!f || f === 'none') return old();
  // (phone lag fix 2026-11-28: a colour-only filter goes through fcTintDraw, one copy at the art's own size for any size or turn)
  if (fcColorOnly(f) && fcTintDraw(im, sx, sy, sw, sh, dx, dy, dw, dh, seam, f)) return;
  const t = ctx.getTransform();
  if (t.b || t.c || t.a <= 0 || t.a !== t.d || !(sw > 0 && sh > 0)) return old();   // (not while squashed by a hit: that size changes every frame)
  const sk = seam && ctx.drawImage === seamlessImage ? SEAM_W : 0, DW = (dw + sk) * t.a, DH = (dh + sk) * t.d;
  if (!(DW > 0 && DH > 0) || DW * DH > 1e6) return old();
  let id = FCACHE.ids.get(im); if (!id) { id = FCACHE.nid++; FCACHE.ids.set(im, id); }
  const sm = ctx.imageSmoothingEnabled;
  const key = id + '|' + (im.width | 0) + 'x' + (im.height | 0) + '|' + sx + ',' + sy + ',' + sw + ',' + sh + '|' + Math.round(DW * 8) + ',' + Math.round(DH * 8) + (sm ? '|s|' : '|p|') + f;
  const M = FCACHE.map;
  let e = M.get(key);
  if (e) { M.delete(key); M.set(key, e); }
  else {
    const fr = typeof PMEMO !== 'undefined' ? PMEMO.f : Math.floor(performance.now() / 16);
    if (FCACHE.frame !== fr) { FCACHE.frame = fr; FCACHE.made = 0; }
    if (FCACHE.made >= FCACHE.perFrame) return old();
    FCACHE.made++;
    const pad = fcPad(f), c = document.createElement('canvas');
    c.width = Math.ceil(DW) + pad * 2; c.height = Math.ceil(DH) + pad * 2;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = sm; g.filter = f;
    try { g.drawImage(im, sx, sy, sw, sh, pad, pad, DW, DH); } catch (err) { return old(); }
    e = { c, pad, n: c.width * c.height }; M.set(key, e); FCACHE.px += e.n;
    while (M.size > FCACHE.maxN || (FCACHE.px > FCACHE.maxPx && M.size > 1)) { const k0 = M.keys().next().value; FCACHE.px -= M.get(k0).n; M.delete(k0); }
  }
  // stamp the copy 1:1 on the screen's pixels, where the sprite's corner falls
  const X = Math.round(t.a * dx + t.e) - e.pad, Y = Math.round(t.d * dy + t.f) - e.pad, sm0 = ctx.imageSmoothingEnabled;
  ctx.filter = 'none'; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(e.c, X, Y);
  // (put back from its six numbers: faster than handing over the DOMMatrix, lag report 5ZJ98E)
  ctx.setTransform(t.a, t.b, t.c, t.d, t.e, t.f); ctx.imageSmoothingEnabled = sm0; ctx.filter = f;
}
// drawBankFrame (core.js), through drawFiltered when a filter is set
function drawBankFrameF(bank, entry, x, y, opt = {}) {
  if (!entry) return;
  const f = ctx.filter; if (!f || f === 'none') return drawBankFrame(bank, entry, x, y, opt);
  const image = bank.canvas || img(bank.imgs ? bank.imgs[Math.min(opt.pal || 0, bank.imgs.length - 1)] : bank.img);
  const rec = bank.frames[entry[0]];
  if (!rec || !image || image.complete === false) return;
  const s = opt.scale || 1, X = x + entry[2] * s, Y = y + entry[3] * s;
  if (bank.den) { denDraw(bank, rec, image, X, Y, s, (...r) => drawFiltered(...r)); return; }
  drawFiltered(image, rec[0], rec[1], rec[2], rec[3], Math.round(X + rec[4] * s), Math.round(Y + rec[5] * s), rec[2] * s, rec[3] * s);
}
const STATUS_FILTER = { freeze: 'saturate(0.4) brightness(1.35) hue-rotate(170deg)', burn: 'sepia(0.8) saturate(3) hue-rotate(-25deg)',
  poison: 'hue-rotate(70deg) saturate(1.6)', shock: 'brightness(1.8) saturate(0.5)' };
function actorFilter(a) {
  const s = a.status;
  for (const k of ['freeze', 'shock', 'burn', 'poison']) if (s[k]) return STATUS_FILTER[k];
  if (typeof goldie === 'function' && goldie(a)) return TGOLD.filter;   // (a golden enemy, towermix.js)
  if (a.shiny) return VARIANT_FILTER.shiny;
  if (a.eliteEvt) return VARIANT_FILTER.elite;
  return 'none';
}
function drawShadow(a) {
  const k = Math.max(0.45, 1 - a.z / 120), w = Math.max(8, (a.h || 26) * 0.36) * (a.scale || 1);
  // (a stamped oval: perflight.js)
  const ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.3 * k; plOval(a.x, a.y, w * k, w * 0.38 * k, '#000000'); ctx.globalAlpha = ga;
}
// ---- bosses: a violet glow round the sprite and a pulsing aura at its feet; while it winds up a spell the glow
// burns white-hot, a ring closes in on it, an "!" bobs over its head, and in the last 0.2 s — the moment to
// block — it flashes PARRY!
function bossGlow(a, now) {
  // (B1: the pulse and the wind-up are taken in small steps, 1/8 and 1/16, so the glowing frames can be cached: drawFiltered)
  const w = a.windup ? Math.round((1 - a.windup.t / BOSS_WINDUP) * 16) / 16 : 0, p = Math.round((0.5 + 0.5 * Math.sin(now / 220)) * 8) / 8;
  const col = w > 0 ? `rgb(255,${Math.round(255 - 80 * (1 - w))},${Math.round(255 - 40 * (1 - w))})` : '#c070ff';
  return `drop-shadow(0 0 ${(3 + 2 * p + w * 6) * RES}px ${col}) drop-shadow(0 0 ${(1 + w * 2) * RES}px ${w > 0 ? '#ffffff' : '#ff80ff'})`;
}
function drawBossAura(a, y, now) {
  const R = Math.max(18, a.h * 0.5) * (a.scale || 1), p = 0.5 + 0.5 * Math.sin(now / 260);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (a.windup) {
    const w = 1 - a.windup.t / BOSS_WINDUP, now2 = a.windup.t < 200, mid = y - a.h * (a.scale || 1) * 0.5;   // (the cue sits on its body and the floor in front: a big boss's head can be off the top)
    ctx.strokeStyle = now2 ? '#ffffff' : `rgba(255,${Math.round(200 + 55 * w)},120,${0.5 + 0.5 * w})`; ctx.lineWidth = now2 ? 3 : 2;   // the ring closes in
    const rr = R * (2.6 - 1.6 * w); ctx.beginPath(); ctx.ellipse(a.x, a.y - 4, rr, rr * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(a.x, a.y - 4, R, R * 0.45, 0, 0, Math.PI * 2); ctx.stroke();
    const sg = ctx.createRadialGradient(a.x, y - a.h * 0.5, 2, a.x, y - a.h * 0.5, R * 1.4); sg.addColorStop(0, `rgba(255,255,255,${0.15 + 0.35 * w})`); sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(a.x, y - a.h * 0.5, R * 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    text('!', a.x, mid + Math.sin(now / 80) * 2, now2 ? '#ffffff' : '#ffd23f', 16 + w * 6);
    text(now2 ? 'PARRY!' : 'BLOCK…', a.x, a.y + 16, now2 ? `rgba(255,255,255,${0.75 + 0.25 * Math.sin(now / 40)})` : 'rgba(255,220,140,0.85)', now2 ? 11 : 7);
    return;
  }
  ctx.restore();
}
// a full set: motes rising round the hero (defs.js gearShine)
function shineMotes(a, y, now) {
  ctx.save(); ctx.fillStyle = a.shine.col;
  for (let i = 0; i < 5; i++) { const q = (now / 1500 + i / 5) % 1; ctx.globalAlpha = Math.sin(q * Math.PI) * 0.85; ctx.fillRect(Math.round(a.x + Math.sin(i * 2.4 + now / 500) * 11), Math.round(y - 3 - q * 32), 2, 2); }
  ctx.restore();
}
function drawActor(a, now, opts = {}) {
  if (a.away) return;   // indoors for the night (folkday.js)
  if (a.driving && typeof drawDrivenVehicle === 'function') { drawDrivenVehicle(a, now); return; }   // at the wheel (vehicles.js)
  if (a.riding) return;   // a partner or pet riding in the car (vehicles.js)
  if (a.drawSelf) { drawShadow(a); a.drawSelf(a, now); return; }   // drawn by its own hand (the training dummy, training.js)
  drawShadow(a);
  if (a.kind === 'monster' && !a.dead && !a.ally && !a.boss) {
    // rarity aura
    const col = rankColor(a.tier, now);
    const pulse = a.tier >= 6 ? 0.5 + 0.5 * Math.sin(now / 160) : 0.4;
    const ga = ctx.globalAlpha; ctx.globalAlpha = 0.25 + 0.35 * pulse;
    const w = Math.max(10, a.h * 0.42) * a.scale;
    plOval(a.x, a.y, w, w * 0.4, col, a.tier >= 6 ? 2 : 1); ctx.globalAlpha = ga;
  }
  const seq = animSeq(a, a.anim);
  const e = seqFrame(seq, a.t, a.loop, animSpeed(a));
  const blink = a.invuln > 0 && a.state !== 'cast' && a.state !== 'dashing' && Math.floor(a.invuln / 70) % 2 === 0;
  if (a.trail && a.trail.length && a.kind === 'player') {
    // dash afterimages
    const B = a.banks;
    ctx.save(); ctx.filter = `sepia(1) saturate(4) hue-rotate(${Math.round(hueOf(heroLayer(a).body) - 38)}deg) brightness(1.4)`;   // (in the hero's Layer colour: sepia sits at about 38 degrees)
    a.trail.forEach((g, i) => {
      if (i % 2) return;
      ctx.globalAlpha = 0.35 * (1 - g.t / 160);
      for (const b of [B.body, B.weapon].filter(Boolean)) drawBankFrameF(b, e, g.x, g.y - a.z);
    });
    ctx.restore();
  }
  ctx.save();
  const pn = performance.now();
  if (a.vibUntil > pn) {   // just hit: shudder side to side (and a touch of squash) through the freeze frame
    const k = (a.vibUntil - pn) / 200;
    ctx.translate((Math.floor(pn / 28) % 2 ? 1 : -1) * Math.min(2.2, 2.2 * k + 0.6), 0);
    ctx.translate(a.x, a.y); ctx.scale(1 + 0.08 * Math.min(1, k), 1 - 0.06 * Math.min(1, k)); ctx.translate(-a.x, -a.y);
  }
  if (a.jolt) hitJoltDraw(a, pn);   // (hitfeel.js)
  ctx.globalAlpha = (blink ? 0.4 : 1) * (a.alpha ?? 1);
  const f = a.flashT > 0 ? 'brightness(3.2) saturate(0)' : actorFilter(a);
  if (f !== 'none') ctx.filter = f;
  const y = a.y - a.z;
  if (a.kind === 'player') {
    const tr = a.transcend > 0;
    if (tr) transcendAura(a, y, true);
    const sigFront = tr && a.ghalo && typeof lsigilBack === 'function' && (DV[a.dir] || [0, 1])[1] < 0;   // (facing away: the seal is drawn after you, over your back)
    if (tr && a.ghalo && typeof drawLayerSigil === 'function') { if (!sigFront) drawLayerSigil(a, y, pn); if (typeof drawGuardianHalo === 'function') drawGuardianHalo(a, pn); }   // fusion in the Layer: its seal and its guarding ring, behind you (layerswords.js)
    else if (a.banks && a.banks.aura) drawAura(a.x, y, a.banks.aura, pn);
    if (a.chiT > 0) kiAura(a, y, true, pn);   // a Ki release (chi.js)
    // transcended: hair and outfit turn white; the weapon/slash layers are bleached white too
    const L = layerPal(a);
    if (tr && (!a.banksWhite || a.banksWhiteEl !== a.layerEl)) { a.banksWhite = whiteBanks(a.banks, a.layerEl); a.banksWhiteEl = a.layerEl; }
    const B = tr ? a.banksWhite : a.banks;
    const e0 = e, order = (weaponBehind(a.cls, a.dir, a.anim, e0 && e0[0]) ? [B.weapon, B.body, B.fx] : [B.body, B.weapon, B.fx]).filter(Boolean);
    if (B.focus && a.dir === 0) drawFocus(a, B, y, e);
    for (const b of order) {
      const e = b === B.fx ? fxEntry(e0) : e0;   // (a held blank frame keeps its own effect: style.js fxEntry)
      // ascended: a crisp white rim and a thin glow in the layer's colour; the weapon brightens instead of bleaching
      if (tr && b === B.body && f === 'none') { ctx.save(); ctx.filter = `drop-shadow(0 0 0.6px #ffffff) drop-shadow(0 0 2px rgba(${L.glow},0.9))`; drawBankFrameF(b, e, a.x, y); ctx.restore(); }
      else if (tr && b !== B.body && f === 'none') { ctx.save(); ctx.filter = `saturate(0.45) brightness(1.4) drop-shadow(0 0 2px ${L.mote})`; drawBankFrameF(b, e, a.x, y); ctx.restore(); }
      else if (a.chiT > 0 && b === B.body && f === 'none') { ctx.save(); ctx.filter = kiFormFilter(pn, kiIsBlue(a)); drawBankFrameF(b, e, a.x, y); ctx.restore(); }
      else if (b === B.weapon && B.glow && f === 'none') { ctx.save(); ctx.filter = B.glow; drawBankFrameF(b, e, a.x, y); ctx.restore(); }
      else drawBankFrameF(b, e, a.x, y);
    }
    if (sigFront) drawLayerSigil(a, y, pn);
    if (tr) transcendAura(a, y, false);
    if (tr && a.lswords && typeof drawLayerSwords === 'function') { const W = window.GAME && GAME.world; if (W) (W.lateDraw = W.lateDraw || []).push(() => drawLayerSwords(a, performance.now())); }   // (over trees and roofs: they fly)
    if (a.lpow && typeof drawLayerPower === 'function') { const W = window.GAME && GAME.world; if (W) (W.lateDraw = W.lateDraw || []).push(() => drawLayerPower(a, performance.now())); }   // the transformation's power-up (layerswords.js)
    if (a.zl && typeof drawLayerSlash === 'function') { const W = window.GAME && GAME.world; if (W) (W.lateDraw = W.lateDraw || []).push(() => drawLayerSlash(W, a)); }   // the x4 Layer's cuts (layerslash.js)
    if (a.shine && a.shine.n >= 6 && !tr) shineMotes(a, y, pn);
    if (a.chiT > 0) kiAura(a, y, false, pn);
    if (B.focus && a.dir !== 0) drawFocus(a, B, y, e);
    if (B.fist && a.state === 'attack') drawFists(a, y);
    if (a.state === 'block') drawGuard(a, y); drawGuardBar(a, y); drawCounterCue(a, y, now);   // (guard stamina and the counter window: guard.js)
  } else if (a.kind === 'monster' && a.mimic) drawMimic(a, y, now);
  else if (a.kind === 'monster') {
    if (a.boss && !a.dead) ctx.filter = bossGlow(a, now);   // a boss glows (brighter while it winds up a spell)
    else if ((a.wolf || a.evoGlow) && !a.form) ctx.filter = `${a.wolf ? WOLF_FILTER : ''} ${a.evoGlow || ''}`;   // the Loyal Wolf and an evolved partner's glow (pet.js)
    drawBankFrameF(a.bank || D.monsters[a.sp] || charBank(a.sp), e, a.x, y, { pal: a.pal, scale: a.scale });
  } else drawBankFrameF(D.npcs[a.npc], e, a.x, y);
  ctx.restore();
  if (a.boss && !a.dead) drawBossAura(a, y, now);   // its aura, and the wind-up telegraph
  // (no ring for a shield: a barrier card keeps one up nearly all the time; the HUD's HP bar shows it as a pale line)
  if (a.kind === 'player' && !a.dead && typeof drawHeadIcons === 'function') drawHeadIcons(a, y, now);
  if (a.kind === 'player' && !a.dead && typeof drawHeroTitle === 'function') { const W = window.GAME && GAME.scene === 'world' && GAME.world; if (W) (W.lateDraw = W.lateDraw || []).push(() => drawHeroTitle(a, y, now)); else drawHeroTitle(a, y, now); }   // (over the furniture and trees, not behind them)   // the title you wear   // buffs and debuffs over the head
  if (a.crushWind > 0 && !a.dead) drawCrushWarn(a, y, now);   // a boss winding up its guard crusher (guard.js)
  if (a.fgUp > 0 && !a.dead && typeof drawFoeGuard === 'function') drawFoeGuard(a, y, now);   // a monster's raised shield (foeguard.js)
  else if (a.rushUntil > performance.now() && !a.dead && typeof drawFoeRush === 'function') drawFoeRush(a, y, now);   // its BREAK RUSH (foeguard.js)
  if (a.foeRole && typeof drawFoeRole === 'function') drawFoeRole(a, y, now);   // an archer's aim, a shaman's cast, a warleader's ring (foeroles.js)
  if (a.pet && !a.dead && typeof drawPetBars === 'function') drawPetBars(a, y);   // the dog: HP and hunger
  else if (a.kind === 'monster' && !a.dead && !a.sucked && (opts.tags || a.hp < a.maxHp)) drawNameplate(a, y - a.h * a.scale - 6, now);
  if (a.kind === 'npc' && a.label && !(window.GAME && GAME.scene === 'title')) worldTag([[a.label, '#ffe9a8', 8]], a.x, y - Math.max(36, Math.min(46, D.npcs[a.npc].h + 5)));   // (on a soft pill: hud.js worldTag)   // (not behind the title screen)
  if (a.say && window.GAME && GAME.world) (GAME.world.lateDraw = GAME.world.lateDraw || []).push(() => drawFolkSay(a, y));   // (over the night's tint)
  const qm = a.kind === 'npc' && window.GAME && GAME.scene === 'world' && questMarkNpc(GAME, a);
  if (qm && !(window.GAME && GAME.world && GAME.world.storyGoal && Math.hypot(GAME.world.storyGoal.x - a.x, GAME.world.storyGoal.y - a.y) < 40)) drawQuestMark(a.x, y - QMARK.npcTop, now);   // (the story's goal wears the star instead)
  else if ((a.marker || a.netWho === 'h') && typeof visOver === 'function' && visOver(a, y)) {}
  else if (a.marker) { ctx.fillStyle = a.marker; ctx.beginPath(); ctx.moveTo(a.x - 3, y - 42); ctx.lineTo(a.x + 3, y - 42); ctx.lineTo(a.x, y - 38); ctx.fill(); }
  if (a.kind === 'player' && typeof pearlOverHead === 'function') pearlOverHead(a, y);   // a regressed hero's pearl name (pearl.js)
}

// ---------------------------------------------------------------- transcended form & lightning
function whiteBanks(B, el) { return { ...B, body: recolorBank(B.body, 'ascendHair', LAYER_ELS[el || 'lightning'].cloth), focusGlow: '#ffffff' }; }
// Lightning: a midpoint-displaced main channel with forked branches. The shape holds for ~90 ms, then re-forms,
// so it flickers like real lightning instead of buzzing every frame.
function boltPath(x1, y1, x2, y2, seed, segs = 8, jag = 7) {
  const r = rng(Math.floor(seed * 7 + performance.now() / 90));
  let pts = [[x1, y1], [x2, y2]], off = jag * 1.4;
  for (let level = 0; level < 4; level++) {   // midpoint displacement: halve the offset each pass
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
      const o = (r() - 0.5) * 2 * off;
      out.push([(ax + bx) / 2 - dy / len * o, (ay + by) / 2 + dx / len * o], pts[i]);
    }
    pts = out; off *= 0.52;
  }
  pts.r = r;
  return pts;
}
function boltBranches(pts, n, scale) {
  const r = pts.r, out = [];
  for (let k = 0; k < n; k++) {
    const i = 3 + Math.floor(r() * (pts.length - 6)), [sx, sy] = pts[i], [nx, ny] = pts[i + 2];
    const ang = Math.atan2(ny - sy, nx - sx) + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6);
    const len = (8 + r() * 14) * scale;
    out.push(boltPath(sx, sy, sx + Math.cos(ang) * len, sy + Math.sin(ang) * len, r() * 1000, 4, len * 0.25));
  }
  return out;
}
function strokeBolt(pts, w, alpha, tint, pal) {
  const P = pal || LAYER_ELS.lightning;
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // dark halo (keeps it readable on bright ground) -> body colour -> additive bloom -> pale inner -> white-hot core
  for (const [col, lw, al, op] of [[P.halo, w * 4.2, 0.28, 'source-over'], [tint || P.body, w * 2.4, 0.8, 'source-over'],
    [tint || P.bloom, w * 5, 0.25, 'lighter'], [P.inner, w * 1.3, 0.95, 'source-over'], ['#ffffff', w * 0.55, 1, 'source-over']]) {
    ctx.globalCompositeOperation = op; ctx.globalAlpha = alpha * al; ctx.strokeStyle = col; ctx.lineWidth = lw;
    ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  }
  ctx.restore();
}
function strokeLightning(x1, y1, x2, y2, seed, w, alpha, tint, branches = 2, pal) {
  const len = Math.hypot(x2 - x1, y2 - y1), main = boltPath(x1, y1, x2, y2, seed, 8, Math.min(14, 3 + len * 0.12));
  for (const br of boltBranches(main, branches, Math.min(1.4, len / 50))) strokeBolt(br, w * 0.5, alpha * 0.8, tint, pal);
  strokeBolt(main, w, alpha, tint, pal);
  // a flash of light where it lands
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x2, y2, 0, x2, y2, 6 + w * 3);
  g.addColorStop(0, `rgba(220,240,255,${0.7 * alpha})`); g.addColorStop(1, 'rgba(80,150,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x2, y2, 6 + w * 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function drawBolt(b) {
  if (b.t < 0) return;
  if (b.px) return drawPixelBolt(b);
  const k = b.t / b.dur, flick = b.t % 90 < 60 ? 1 : 0.55;   // strobe as it fades
  strokeLightning(b.x1, b.y1, b.x2, b.y2, b.seed, b.w, (1 - k * k) * flick, b.col, 3, b.el ? LAYER_ELS[b.el] : null);
}
// Pixel lightning: crisp 1-px zigzags (white core, cyan edge, no blur) that match the sprites. Used for the
// Ascended form's sparks and for its lash at nearby foes.
function pixelZig(x1, y1, x2, y2, seed, segs, jag) {
  const r = rng(Math.floor(seed)), pts = [[x1, y1]], dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
  for (let i = 1; i < segs; i++) { const k = i / segs, o = (r() - 0.5) * 2 * jag; pts.push([Math.round(x1 + dx * k + nx * o), Math.round(y1 + dy * k + ny * o)]); }
  pts.push([Math.round(x2), Math.round(y2)]);
  return pts;
}
function strokePixel(pts, alpha, el) {
  ctx.save(); ctx.lineCap = 'square'; ctx.lineJoin = 'miter';
  for (const [col, lw, a, ox] of [[LAYER_ELS[el || 'lightning'].edge, 2, 0.7, 0.5], ['#ffffff', 1, 1, 0]]) {
    ctx.globalAlpha = alpha * a; ctx.strokeStyle = col; ctx.lineWidth = lw;
    ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x + 0.5 + ox, y + 0.5) : ctx.moveTo(x + 0.5 + ox, y + 0.5)); ctx.stroke();
  }
  ctx.restore();
}
function drawPixelBolt(b) {
  const k = b.t / b.dur;
  strokePixel(pixelZig(b.x1, b.y1, b.x2, b.y2, b.seed + Math.floor(b.t / 50), b.segs || 5, b.jag || 3), 1 - k * k, b.el);
}
// Ascended aura: a soft halo on the ground, motes of light drifting up, and one small crisp spark crackling
// somewhere on the body a few times a second. Nothing big or noisy.
function transcendAura(a, y, behind) {
  const now = performance.now(), cx = a.x, cy = y - 14, L = layerPal(a);
  const fade = Math.min(1, a.transcend / 500);
  if (behind) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, 16);
    g.addColorStop(0, `rgba(${L.glow},${0.45 * fade})`); g.addColorStop(1, `rgba(${L.glow},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(a.x, a.y, 16, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }
  ctx.save();
  for (let i = 0; i < 7; i++) {   // rising motes of light
    const k = ((now / 1500) + i / 7) % 1, x = Math.round(cx + Math.sin(i * 2.6 + now / 900) * (6 + (i % 3) * 3)), yy = Math.round(a.y - 2 - k * 34);
    ctx.globalAlpha = Math.sin(k * Math.PI) * 0.9 * fade; ctx.fillStyle = i % 3 ? '#ffffff' : L.mote;
    ctx.fillRect(x, yy, 1, 1);
  }
  ctx.restore();
  const slot = Math.floor(now / 320), t = now % 320;   // a small spark every ~0.3 s, lasting ~0.1 s
  if (t < 110) {
    const r = rng(slot * 17 + Math.floor(a.x)), ang = r() * Math.PI * 2, R = 7 + r() * 5;
    const x1 = cx + Math.cos(ang) * R, y1 = cy + Math.sin(ang) * R * 1.4, a2 = ang + (r() < 0.5 ? 1 : -1) * (0.6 + r() * 0.5);
    if (a.layerEl === 'holy') {   // a four-point twinkle
      const al = fade * (1 - t / 110), px = Math.round(x1), py = Math.round(y1);
      ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = '#fff6c8'; ctx.fillRect(px - 2, py, 5, 1); ctx.fillRect(px, py - 2, 1, 5); ctx.fillStyle = '#ffffff'; ctx.fillRect(px, py, 1, 1); ctx.restore();
    } else strokePixel(pixelZig(x1, y1, cx + Math.cos(a2) * (R + 3), cy + Math.sin(a2) * (R + 3) * 1.4, slot, 3, 2), fade * (1 - t / 110), a.layerEl);
  }
}

// Block: a translucent arc of light held in front of the hero; flares when it takes a hit
// BLOCK: a bubble all round the hero (the user's art, assets/block_bubble.png, cut by tools/build_block_bubble.py). It grows
// through its seven frames as the guard goes up (that is the perfect-parry window), then shimmers on the last three. Its shading
// is stored grey and recoloured through the equipped Layer's palette, see-through inside so the hero shows: rim, glow, light.
const BUBBLE = { src: 'assets/block_bubble.png', size: 38, frames: 7, grow: 45, shimmer: 130, lift: 13, tints: {} };
function bubbleTint(el) {
  if (BUBBLE.tints[el]) return BUBBLE.tints[el];
  const im = img(BUBBLE.src); if (!im || !im.complete || !im.naturalWidth) return null;
  const L = LAYER_ELS[el] || LAYER_ELS.holy, hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), stops = [[0, hex(L.halo)], [0.15, hex(L.edge)], [0.4, hex(L.body)], [0.7, hex(L.bloom)], [0.9, hex(L.inner)], [1, [255, 255, 255]]];
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const D = g.getImageData(0, 0, c.width, c.height), p = D.data;
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue; const l = p[i] / 255; let k = 1; while (k < stops.length - 1 && stops[k][0] < l) k++;
    const [t0, c0] = stops[k - 1], [t1, c1] = stops[k], f = Math.min(1, Math.max(0, (l - t0) / (t1 - t0)));
    for (let j = 0; j < 3; j++) p[i + j] = Math.round(c0[j] + (c1[j] - c0[j]) * f);
    p[i + 3] = Math.round(255 * (l < 0.2 ? 0.95 : 0.4 + 0.4 * Math.max(0, l - 0.4) / 0.6));   // (a strong rim, a see-through inside, brighter where it shines)
  }
  g.putImageData(D, 0, 0); return (BUBBLE.tints[el] = c);
}
function drawGuard(a, y) {
  const el = a.layerEl || (typeof layerElementOf === 'function' ? layerElementOf(a) : 'holy'), sheet = bubbleTint(el);
  if (sheet) {
    const now = performance.now(); if (!a.guardAt || now - a.guardLast > 150) a.guardAt = now; a.guardLast = now;   // (its own clock from when the guard went up: a co-op friend's screen has no blockT)
    const t = now - a.guardAt, n = BUBBLE.frames, f = t < BUBBLE.grow * n ? Math.min(n - 1, Math.floor(t / BUBBLE.grow)) : n - 3 + Math.floor(t / BUBBLE.shimmer) % 3;
    const hit = Math.max(0, a.blockFlash || 0) / 160, S = BUBBLE.size, x = Math.round(a.x - S / 2), top = Math.round(y - BUBBLE.lift - S / 2);
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(sheet, f * S, 0, S, S, x, top, S, S);
    if (hit > 0 || t < guardPerfect(a)) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, 0.35 + hit * 0.6); ctx.drawImage(sheet, f * S, 0, S, S, x, top, S, S); }   // (a flare as a blow lands, and while a perfect parry is still on)
    ctx.restore(); return;
  }
  const [dx, dy] = DV[a.dir], ang = Math.atan2(dy, dx), cx = a.x + dx * 9, cy = y - 14 + dy * 4;   // (the old front arc, until the art has loaded)
  const hit = Math.max(0, a.blockFlash || 0) / 160, perfect = a.blockT < GUARD.perfect;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = perfect ? 'rgba(255,230,150,0.9)' : `rgba(140,210,255,${0.55 + 0.4 * hit})`; ctx.lineWidth = 2 + hit * 2;
  ctx.beginPath(); ctx.ellipse(cx, cy, 6 + Math.abs(dy) * 6, 12 - Math.abs(dy) * 5, 0, ang - 1.1, ang + 1.1); ctx.stroke();
  ctx.globalAlpha = 0.18 + 0.3 * hit; ctx.fillStyle = '#9fd8ff';
  ctx.beginPath(); ctx.ellipse(cx, cy, 6 + Math.abs(dy) * 6, 12 - Math.abs(dy) * 5, 0, ang - 1.1, ang + 1.1); ctx.fill();
  ctx.restore();
}
// Martial Artist: chi-wrapped fists flare forward on every punch
// an arrow pointing along +x with its tip at (x, y), in the current transform
function drawArrowShape(x, y) {
  ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - 12, y); ctx.lineTo(x - 1, y); ctx.stroke();
  ctx.fillStyle = '#e8eef5'; ctx.beginPath(); ctx.moveTo(x + 1.5, y); ctx.lineTo(x - 2.5, y - 2); ctx.lineTo(x - 2.5, y + 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e04a3a'; ctx.fillRect(x - 13, y - 1.8, 3, 1.2); ctx.fillRect(x - 13, y + 0.6, 3, 1.2);
}

function drawFists(a, y) {
  const k = Math.min(1, a.t / Math.max(1, animLen(a)));
  const ext = Math.sin(k * Math.PI);   // punch out and back
  const [dx, dy] = DV[a.dir];
  const up = a.anim === 'atk3' ? -10 * ext : 0;
  const fx = a.x + dx * (12 + ext * 10), fy = y - 5 + dy * (4 + ext * 8) + up;   // (out in front at hand height: drawn on the body it washed over the hair and face)
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {   // motion trail
    const tx = fx - dx * i * 4 * ext, ty = fy - dy * i * 3 * ext - up * i * 0.2;
    const r = ((a.anim === 'atk3' ? 4 : 3) - i * 0.7) * 0.75;
    const g = ctx.createRadialGradient(tx, ty, 0, tx, ty, r * 2);
    g.addColorStop(0, `rgba(255,240,190,${0.9 - i * 0.25})`); g.addColorStop(0.5, `rgba(255,150,40,${0.6 - i * 0.18})`); g.addColorStop(1, 'rgba(255,80,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(tx, ty, r * 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// the hero's chosen aura (customization): a soft glow on the ground and a few sparks drifting up
function drawAura(x, y, col, now) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const br = 0.75 + 0.25 * Math.sin(now / 380), g = ctx.createRadialGradient(x, y, 0, x, y, 14);
  g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.35 * br; ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = col;
  for (let i = 0; i < 4; i++) { const k = ((now / 1300) + i / 4) % 1, sx = x + Math.sin(i * 2.4 + now / 600) * 8;
    ctx.globalAlpha = Math.sin(k * Math.PI) * 0.8; ctx.fillRect(Math.round(sx), Math.round(y - 2 - k * 26), 1, 1); }
  ctx.restore();
}
// Mage orb / Summoner tome: held in the hand at the hero's side (a small fist grips its base), glowing; thrust
// forward while attacking.
function drawFocus(a, B, y, e) {
  const atk = a.state === 'attack' || a.state === 'cast';
  const reach = atk ? 3 + 4 * Math.sin(Math.min(1, a.t / 200) * Math.PI) : 0;
  const [fx, fy] = focusHand(a.dir, reach);
  drawHeldFocus(B, a.x + fx, y + fy, atk, performance.now());
}
// where the hand holding the focus is, from the hero's feet (facing up it is behind him)
function focusHand(dir, reach = 0) {
  return dir === 1 ? [6 + reach, -8] : dir === 3 ? [-6 - reach, -8] : dir === 2 ? [7, -7 + reach * 0.5] : [-7, -8 - reach * 0.5];
}
function drawHeldFocus(B, hx, hy, atk, now) {
  const sway = Math.sin(now / 420) * 0.6, cx = hx, cy = hy - 5 + sway;   // the orb / tome sits just above the fist
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const r = atk ? 10 : 6.5, rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  rg.addColorStop(0, B.focusGlow); rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = atk ? 0.8 : 0.45; ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  iconCentered('items', B.focus, cx, cy, 11);
  // the fist: dark outline, skin, a shaded knuckle row (the body's own skin tones)
  const x = Math.round(hx) - 2, y = Math.round(hy + sway) - 1;
  ctx.fillStyle = '#18100a'; ctx.fillRect(x - 1, y - 1, 6, 5);
  ctx.fillStyle = '#ceae84'; ctx.fillRect(x, y, 4, 3);
  ctx.fillStyle = '#a57939'; ctx.fillRect(x, y + 2, 4, 1); ctx.fillRect(x + 2, y, 1, 2);
}

// A GIANT'S GLOW (2026-12-28, lag report THF4B6; BUILD IT): a summoned raid boss larger than drawFiltered keeps (1 M pixels on screen) had its
// glow worked out live every frame: three Oblivion Maws nearly doubled a frame on Sharp (Fast draws no glows at all). Such a one is drawn
// in two: the soft gold round it, made once at half size and kept, and the giant itself over it, through its kept brighter copy.
const SUMH = { on: true, from: 1e6, max: 6e6, px: 0, map: new Map(), n: { make: 0, use: 0 } };
function sumHalo(bank, e, s) {
  const rec = e && bank.frames[e[0]], t = ctx.getTransform(); if (!rec || bank.den || !s.glow || t.b || t.c || !(t.a > 0) || t.a !== t.d || rec[2] * t.a * rec[3] * t.d <= SUMH.from) return false;
  ctx.filter = 'brightness(1.15)'; if (ctx.filter === 'none') return false;   // (Fast)
  const im = bank.canvas || img(bank.imgs ? bank.imgs[Math.min(s.pal || 0, bank.imgs.length - 1)] : bank.img); if (!im || im.complete === false) { ctx.filter = 'none'; return false; }
  const H = t.a / 2, key = s.sp + '|' + e[0] + '|' + (s.pal || 0) + '|' + Math.round(H * 1000), M = SUMH.map, pad = 12; let c = M.get(key);
  if (c) { M.delete(key); M.set(key, c); } else {
    c = document.createElement('canvas'); c.width = Math.ceil(rec[2] * H) + pad * 2; c.height = Math.ceil(rec[3] * H) + pad * 2; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.filter = 'drop-shadow(0 0 1.5px #ffd23f) brightness(1.15)'; g.drawImage(im, rec[0], rec[1], rec[2], rec[3], pad, pad, rec[2] * H, rec[3] * H);
    SUMH.n.make++; SUMH.px += c.width * c.height; M.set(key, c); while (SUMH.px > SUMH.max && M.size > 1) { const k0 = M.keys().next().value, o = M.get(k0); SUMH.px -= o.width * o.height; M.delete(k0); }
  }
  const x = Math.round(s.x + e[2] + rec[4]), y = Math.round(s.y + e[3] + rec[5]), sm = ctx.imageSmoothingEnabled; SUMH.n.use++;
  ctx.filter = 'none'; ctx.imageSmoothingEnabled = true; ctx.drawImage(c, x - pad / H, y - pad / H, c.width / H, c.height / H); ctx.imageSmoothingEnabled = sm;
  ctx.filter = 'brightness(1.15)'; drawBankFrameF(bank, e, s.x, s.y, { pal: s.pal }); return true;
}
function drawSummon(s, now) {
  if (s.t < 0) return;
  const bank = charBank(s.sp); if (!bank) return;   // monster or villager; spell cards have no one to call
  const seq = bank.anims.attack ? bank.anims.attack[s.dir] : bank.anims.idle[s.dir];
  const e = seqFrame(seq, Math.max(0, s.t - 150), false, 0.9);
  ctx.save();
  ctx.globalAlpha = Math.min(1, s.t / 150, (s.dur - s.t) / 250);
  if (SUMH.on && sumHalo(bank, e, s)) { ctx.restore(); return; }
  ctx.filter = s.glow ? 'drop-shadow(0 0 3px #ffd23f) brightness(1.15)' : 'drop-shadow(0 0 2px #fff)';
  drawBankFrameF(bank, e, s.x, s.y, { pal: s.pal });
  ctx.restore();
}
function drawProj(p) {
  if (p.vfx && window.SPELL_FX && SPELL_FX[p.vfx]) {   // Arcana bolt / Inferno fireball: its effect, looping, turned along its flight
    const M = SPELL_FX[p.vfx], k = Math.floor(p.t / fxMs(M)) % (M.atlas ? M.n : Math.max(1, Math.min(M.n, M.peak + 4)));
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(p.x, p.y - p.z); ctx.rotate(Math.atan2(p.vy, p.vx)); drawSpellFxFrame(p.vfx, k, 0, 0, p.vfxScale || 0.55); ctx.restore();
    return;
  }
  if (p.arrow) {   // Archer arrow: a pale streak behind it, the arrow itself turned along its flight
    ctx.save(); ctx.translate(p.x, p.y - p.z); ctx.rotate(Math.atan2(p.vy, p.vx));
    const g = ctx.createLinearGradient(-30, 0, -10, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,250,220,0.45)');
    ctx.strokeStyle = g; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(-10, 0); ctx.stroke();
    drawArrowShape(4, 0); ctx.restore();
    return;
  }
  if (p.orb) {
    // mage bolt: glowing arcane orb
    const k = 0.6 + 0.4 * Math.sin(p.t / 40);
    ctx.fillStyle = 'rgba(150,180,255,0.35)'; ctx.beginPath(); ctx.arc(p.x, p.y - p.z, 7 + k * 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8f0ff'; ctx.beginPath(); ctx.arc(p.x, p.y - p.z, 3, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (p.dish) {   // Order Up: a spinning plate with a hot dish on it
    const y = p.y - p.z, a = p.t / 60;
    ctx.save(); ctx.translate(p.x, y); ctx.scale(1, 0.55 + 0.25 * Math.sin(a));
    ctx.fillStyle = 'rgba(255,240,180,0.35)'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f4f4f8'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#9aa0b0'; ctx.lineWidth = 0.8; ctx.stroke();
    ctx.fillStyle = '#d8dce8'; ctx.beginPath(); ctx.arc(0, 0, 4.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c8642a'; ctx.beginPath(); ctx.arc(-1, -0.5, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6ad04a'; ctx.fillRect(0.5, -2, 2, 1.4);
    ctx.restore();
    return;
  }
  const bank = charBank(p.sp);   // the card's monster or villager flies at the foe
  if (!bank) {   // no one to throw: a glowing orb of the element
    const col = ELEMENTS[p.el].col;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = col; ctx.globalAlpha = 0.4;
    ctx.beginPath(); ctx.arc(p.x, p.y - p.z, 8, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(p.x, p.y - p.z, 3, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    return;
  }
  const dir = dirTo(p.vx, p.vy);
  const e = seqFrame((bank.anims.walk || bank.anims.idle)[dir], p.t, true);
  ctx.save();
  ctx.fillStyle = ELEMENTS[p.el].col; ctx.globalAlpha = 0.35;
  ctx.beginPath(); ctx.arc(p.x, p.y - p.z, 9, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1; ctx.filter = 'drop-shadow(0 0 2px ' + ELEMENTS[p.el].col + ')';
  drawBankFrameF(bank, e, p.x, p.y - p.z + 10, { scale: 0.7 });
  ctx.restore();
}
// the Spirit Cannon: the orb swelling at the caster's hands with sparks pouring into it, then the beam — its root at
// the hands, the body stretched out to its length, a flaring burst at the tip, swelling then thinning away
function drawCannonCharge(f) {
  const a = f.owner, held = a.cannonCharge, k = held ? Math.min(1, held.t / CANNON.max) : Math.min(1, f.t / CANNON.charge), [dx, dy] = DV[a.dir], x = a.x + dx * 12, y = a.y - 16 - (a.z || 0) + dy * 4;
  if (held) {   // the power gauge: a ring that fills to full power, with the multiplier
    const full = held.t >= CANNON.max - 1;
    ctx.save(); ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(a.x, a.y - 44, 6, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = full ? '#ffffff' : '#9fe8ff'; ctx.beginPath(); ctx.arc(a.x, a.y - 44, 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke(); ctx.restore();
    text(`×${cannonMul(held.t).toFixed(1)}`, a.x + 14, a.y - 43.6, full ? '#ffffff' : '#bfefff', 5.6, 'left');
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 10; i++) { const q = ((f.t / 320) + i / 10) % 1, an = i * 2.4, d = (1 - q) * (34 + k * 26);
    ctx.globalAlpha = q; ctx.fillStyle = i % 2 ? '#9fe8ff' : '#ffffff'; ctx.fillRect(x + Math.cos(an) * d - 1, y + Math.sin(an) * d * 0.8 - 1, 2, 2); }
  ctx.globalAlpha = 1;
  // the orb itself: eight painted stages (assets/ki_orb.png), from a spark to a crackling gold sphere, drifting
  // forward off the hands as it grows and shaking near full power
  const im = img('assets/ki_orb.png'), stage = Math.min(7, Math.floor(k * 8)), jig = k > 0.7 ? 1 : 0, S = 64;
  ctx.globalCompositeOperation = 'source-over';
  if (im && im.complete && im.naturalWidth) { ctx.imageSmoothingEnabled = false; ctx.drawImage(im, stage * S, 0, S, S, Math.round(x + dx * k * 16 - S / 2 + (Math.floor(f.t / 40) % 2 ? jig : -jig)), Math.round(y + dy * k * 10 - S / 2), S, S); }
  else drawSpellFxFrame('kb_charge', Math.floor(f.t / 90) % 2, x, y, 0.12 + k * (held ? 0.36 : 0.26) + Math.sin(f.t / 60) * 0.02);
  ctx.restore();
}
function drawCannonBeam(f) {
  const k = f.t / f.dur, th = (k < 0.15 ? k / 0.15 : 1 - Math.max(0, (k - 0.55) / 0.45)) * (1 + Math.sin(f.t / 30) * 0.08);
  const an = [-Math.PI / 2, 0, Math.PI / 2, Math.PI][f.dir], B = window.SPELL_FX && SPELL_FX.kb_beam, S0 = SPELL_FX && SPELL_FX.kb_start; if (!B || !S0 || th <= 0) return;
  ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(an); ctx.scale(1, th); ctx.globalCompositeOperation = 'lighter';
  const s = 0.55 * (f.size || 1), startW = S0.w * s, segW = B.w * s, len = f.len * Math.min(1, k / 0.12);
  drawSpellFxFrame('kb_start', 0, 0, 0, s);
  const x0 = startW * 0.6, im = img(B.img || D.spellcraft), edge = 12, sm = ctx.imageSmoothingEnabled;   // the body: one stretch of the strip's solid middle (its ends fade out, and showed as a split when the strip was tiled)
  if (len > x0 && im && im.complete) { ctx.imageSmoothingEnabled = false; ctx.drawImage(im, edge, B.y, B.w - edge * 2, B.h, x0, -B.py * B.k * s, len - x0, B.h * B.k * s); ctx.imageSmoothingEnabled = sm; }
  drawSpellFxFrame('kb_burst', 1, len, 0, s * (1 + 0.12 * Math.sin(f.t / 40)));
  ctx.restore();
}
// one frame of an atlas animation, centred on (cx, cy). A Spellcraft effect has its own frame size and is drawn
// crisp, with its pivot (ground point / projectile head) at (cx, cy) unless `center` is asked for (card art).
function drawSpellFxFrame(key, k, cx, cy, scale, center) {
  const M = window.SPELL_FX && SPELL_FX[key]; if (!M) return;
  if (M.atlas) {
    const im = img(M.img || D.spellcraft); if (!im || !im.complete) return;
    const s = scale * M.k, ox = center ? M.w / 2 : M.px, oy = center ? M.h / 2 : M.py, sm = ctx.imageSmoothingEnabled, fl = ctx.filter, op = ctx.globalCompositeOperation;
    if (M.solid) ctx.globalCompositeOperation = 'source-over';   // (a card's accent stays strong on bright ground)
    if (M.tint) ctx.filter = M.tint;
    ctx.imageSmoothingEnabled = false;
    drawFiltered(im, Math.min(k, M.n - 1) * M.w, M.y, M.w, M.h, cx - ox * s, cy - oy * s, M.w * s, M.h * s);
    ctx.imageSmoothingEnabled = sm; ctx.filter = fl; ctx.globalCompositeOperation = op; return;
  }
  const im = img(D.spellFx); if (!im || !im.complete) return;
  const s = 64 * scale; ctx.drawImage(im, Math.min(k, M.n - 1) * 64, M.row * 64, 64, 64, cx - s / 2, cy - s / 2, s, s);
}
function drawFx(f) {
  if (f.t < 0) return;
  if (f.kcharge) { drawCannonCharge(f); return; }
  if (f.kibomb || f.kibombfly || f.kiblast) { drawKiBomb(f); return; }
  if (f.tybomb || f.tyfly || f.tyopen) { drawThanksBomb(f); return; }   // (the Thank You card's letter: thankyou.js)
  if (f.kigather) { drawKiGather(f); return; }
  if (f.kiburst) { drawKiBurst(f); return; }
  if (f.kbeam) { drawCannonBeam(f); return; }
  if (f.vfx) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; if (f.flip) { ctx.translate(f.x, 0); ctx.scale(-1, 1); ctx.translate(-f.x, 0); } drawSpellFxFrame(f.vfx, Math.floor(f.t / fxMs(SPELL_FX[f.vfx] || {})), f.x, f.y, f.scale); ctx.restore(); return; }
  const e = seqFrame(f.seq, f.t, false);
  ctx.save();
  if (f.filter && f.filter !== 'none') ctx.filter = f.filter;
  drawBankFrameF(f.bank, e, f.x, f.y, { scale: f.scale });
  ctx.restore();
}
function drawSpark(s) {
  const seq = D.fx.battle.anims[0];
  const e = seqFrame(seq, s.t, false);
  ctx.save();
  if (s.el) ctx.filter = elementFilter(s.el);
  ctx.globalAlpha = 0.85;
  drawBankFrameF(D.fx.battle, e, s.x, s.y, { scale: 0.7 });
  ctx.restore();
}

// Draw everything in a world, depth sorted by y, inside the camera transform.
// CLOUD SHADOWS: soft shadows of clouds drifting over the land on the wind, in the chunky stepped style of the
// game's own shadow tiles (the dark grass patches used to be painted on, standing still; now they move). A lattice
// of cells in world space, one cloud per cell (its shape and place hashed from the cell), all of it sliding west.
// Outdoors in the overworld only; none over the Skyreach Isles (smoke, not sky).
const CLOUD_SHADOW = { cell: [430, 320], speed: [-11, 3], alpha: 0.17, step: 2, col: '#0d3a12', sky: '#24407a', shapes: 8 };   // sky: the same shapes in blue-grey over the cloud islands (green on white cloud read as a stain)
let CLOUD_SHAPES = null;
function cloudShapes() {
  if (CLOUD_SHAPES) return CLOUD_SHAPES;
  const R = seededRng(2024), S = CLOUD_SHADOW.step;
  CLOUD_SHAPES = [];
  for (let k = 0; k < CLOUD_SHADOW.shapes; k++) {
    const w = 150 + R() * 130, h = 80 + R() * 70, gw = Math.ceil(w / S), gh = Math.ceil(h / S);
    const blobs = Array.from({ length: 3 + Math.floor(R() * 3) }, () => ({ x: 0.2 + R() * 0.6, y: 0.3 + R() * 0.4, rx: 0.18 + R() * 0.2, ry: 0.22 + R() * 0.2 }));
    // SOFT EDGES (2026-11-28, the user on a phone: "lines on the ground"): the shape used to be hard 4-px steps, which read
    // as straight lines and blocks drifting over the grass. Now it is drawn at a finer step with a feathered rim
    // (a smooth fade over the outer ~35% of each blob), and drawn smoothed below, so a cloud's shadow has no edge to see.
    const c = document.createElement('canvas'); c.width = gw; c.height = gh; const g = c.getContext('2d');
    const img = g.createImageData(gw, gh), col = CLOUD_SHADOW.col, cr = parseInt(col.slice(1, 3), 16), cg = parseInt(col.slice(3, 5), 16), cb = parseInt(col.slice(5, 7), 16);
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      const u = (x + 0.5) / gw, v = (y + 0.5) / gh;
      let d = 9; for (const b of blobs) d = Math.min(d, Math.sqrt(((u - b.x) / b.rx) ** 2 + ((v - b.y) / b.ry) ** 2));
      // (d: 0 at a blob's middle, 1 at its old hard rim; full shade inside 0.65, fading to nothing at 1)
      const e = Math.max(0, Math.min(1, (1 - d) / 0.35)), a = e * e * (3 - 2 * e), o = (y * gw + x) * 4;
      img.data[o] = cr; img.data[o + 1] = cg; img.data[o + 2] = cb; img.data[o + 3] = Math.round(a * 255);
    }
    g.putImageData(img, 0, 0);
    const sky = document.createElement('canvas'); sky.width = gw; sky.height = gh; const q = sky.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = CLOUD_SHADOW.sky; q.fillRect(0, 0, gw, gh);
    CLOUD_SHAPES.push({ c, sky, w: gw * S, h: gh * S });
  }
  return CLOUD_SHAPES;
}
function drawCloudShadows(world, cam, vw, vh, now) {
  if (!world.overworld || world.interior || world.cave || world.rift) return;
  const t = now / 1000, ox = t * CLOUD_SHADOW.speed[0], oy = t * CLOUD_SHADOW.speed[1], [cw, ch] = CLOUD_SHADOW.cell, shapes = cloudShapes();
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  ctx.save(); ctx.globalAlpha = CLOUD_SHADOW.alpha; ctx.imageSmoothingEnabled = true;
  const i0 = Math.floor((cam.x - ox - 300) / cw), i1 = Math.floor((cam.x + vw - ox + 40) / cw), j0 = Math.floor((cam.y - oy - 200) / ch), j1 = Math.floor((cam.y + vh - oy + 40) / ch);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const r = hash(i, j); if (r < 0.25) continue;   // a clear patch of sky
    const S = shapes[Math.floor(hash(j, i) * shapes.length)], x = i * cw + ox + hash(i + 7, j) * (cw - S.w * 0.5), y = j * ch + oy + hash(i, j + 7) * (ch - S.h * 0.5);
    if (x > cam.x + vw || x + S.w < cam.x || y > cam.y + vh || y + S.h < cam.y) continue;
    const reg = regionAt(x + S.w / 2); if (reg && (reg.zone === 3 || reg.town === 4 || (MAPS[reg.map] || {}).z2field)) continue;   // (and a whole Zenonia 2 map: on its busy ground the stepped shadows read as patches laid over it, the user: 'overlapping')
    // (the Frozen Abyss and Frostmere skipped above:: on snow their shadows read as grey squares (the Skyreach Isles keep them: clouds passing over the islands)
    const px = (ZOOM * RES);   // (placed to the screen pixel, not the map pixel: whole map pixels made the slow drift step)
    ctx.drawImage((typeof z2CloudArt === 'function' && z2CloudArt(reg, S)) || (reg && reg.tileset === ISLES.ts ? S.sky : S.c), Math.round(x * px) / px, Math.round(y * px) / px, S.w, S.h);
  }
  ctx.restore();
}
// THE GLOOM: the zones beyond a seal that still holds lie under the Sun Sovereign's curse — dimmer and greyer,
// deepening westward (Twilight Grove a dusk, the Skyreach Isles an ashen murk, the Frozen Abyss a dead grey). When a
// zone's Guardian falls, the curse lifts: a dawn sweeps across it from east to west over a few seconds, and it is
// bright from then on. (Verdant Fields and the towns are never under it.)
const GLOOM = { col: ['', 'rgba(70,60,110,A)', 'rgba(90,60,60,A)', 'rgba(90,96,120,A)'], str: [0, 0.32, 0, 0.44], dawn: 4000 };
// B9: a zone's [west, east] edge in world pixels, from the regions of that zone (null: no such zone), kept per zone
const GLOOM_SPAN = {};
function gloomSpan(z) {
  if (GLOOM_SPAN[z] !== undefined && GLOOM_SPAN[z].n === REGIONS.length) return GLOOM_SPAN[z].v;
  const regs = REGIONS.filter(r => r.zone === z);
  const v = regs.length ? [Math.min(...regs.map(r => r.ox)) * T, Math.max(...regs.map(r => r.ox + r.w)) * T] : null;
  GLOOM_SPAN[z] = { n: REGIONS.length, v }; return v;
}
function drawGloom(w, cam, now) {
  const pr = window.GAME && GAME.profile; if (!pr) return;
  const Z = w.zoom || ZOOM, cleared = pr.cleared || {};
  w.dawnT = w.dawnT || {};
  ctx.save();
  for (let z = 1; z < 4; z++) {
    if (cleared[z] && w.dawnT[z] == null) { if (w.wasDark && w.wasDark[z]) w.dawnT[z] = now; else continue; }   // a fresh dawn only if you saw it dark
    (w.wasDark = w.wasDark || {})[z] = !cleared[z];
    const lift = w.dawnT[z] != null ? Math.min(1, (now - w.dawnT[z]) / GLOOM.dawn) : 0; if (lift >= 1) continue;
    // B9 (2026-11-27): each zone's span is worked out once (REGIONS is fixed for the world seed), not every frame
    const span = gloomSpan(z); if (!span) continue;
    const x0 = span[0], x1 = span[1];
    const sx0 = (x0 - cam.x) * Z, sx1 = (x1 - cam.x) * Z; if (sx1 < 0 || sx0 > VW) continue;
    const edge = sx1 - (sx1 - sx0) * lift;   // the dawn sweeps from the east end (nearest the town behind) westward
    const col = GLOOM.col[z], s0 = GLOOM.str[z], solid = col.replace('A', s0), clear = col.replace('A', 0);
    // B9: a zone of strength 0 skips its (invisible) tint
    if (s0 > 0) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = solid; ctx.fillRect(Math.max(0, sx0), 0, Math.max(0, Math.min(VW, edge) - Math.max(0, sx0)), VH);   // the zone under the curse
    const fade = (fx, dir) => { const g = ctx.createLinearGradient(fx, 0, fx + dir * 60, 0); g.addColorStop(0, solid); g.addColorStop(1, clear); ctx.fillStyle = g; ctx.fillRect(Math.min(fx, fx + dir * 60), 0, 60, VH); };
    fade(sx0, -1); fade(edge, 1);   // soft edges into the lands either side
    }
    // B9: the grey (saturation blend) only over the cursed part itself, with no clip, and not at all for a zone of strength 0
    // (zone 2, GLOOM.str 0: its tint and grey were drawn at zero strength, full-screen blends that showed nothing)
    const gw = Math.max(0, Math.min(VW, edge) - Math.max(0, sx0));
    if (s0 > 0 && gw > 0) { ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = `rgba(128,128,128,${s0 * 0.9})`; ctx.fillRect(Math.max(0, sx0), 0, gw, VH); }
    if (lift > 0) {   // the dawn's edge: a band of warm light
      ctx.globalCompositeOperation = 'lighter';
      const dg = ctx.createLinearGradient(edge - 50, 0, edge + 30, 0); dg.addColorStop(0, 'rgba(255,220,150,0)'); dg.addColorStop(0.7, `rgba(255,220,150,${0.35 * (1 - lift)})`); dg.addColorStop(1, 'rgba(255,220,150,0)');
      ctx.fillStyle = dg; ctx.fillRect(edge - 50, 0, 80, VH);
    }
  }
  ctx.restore();
}
// SEAMS: at a zoom of 1.15 a map pixel is 2.3 screen pixels, so the edges of pieces drawn side by side (a bridge's stones, a
// sign's panels, shore strips) fall between screen pixels and whatever is underneath shows through as a thin line. While the
// world is drawn, every cut-out piece is laid a hair larger, so it overlaps the next one.
// NATIVE RESOLUTION (2026-11-28, the user: "lines on the ground"): an overlap of 0.25 map px is under one screen pixel at most
// scales (0.5 at 2x), and two pieces' soft edges falling in the same screen pixel still let a faint line through. While the world
// is drawn the overlap is SEAM_W: at least one screen pixel (wSnap sets it from the drawing scale), never under SEAM, at most
// SEAM_MAX (one screen pixel even at 1x). On screen the overlap is always about one screen pixel, whatever the scale.
const SEAM = 0.25, SEAM_MAX = 1.1, ctxImage = ctx.drawImage;
let SEAM_W = SEAM;
function seamlessImage(im, sx, sy, sw, sh, dx, dy, dw, dh) {
  if (arguments.length === 9) return ctxImage.call(this, im, sx, sy, sw, sh, dx, dy, dw + SEAM_W, dh + SEAM_W);
  return ctxImage.apply(this, arguments);
}
// NATIVE RESOLUTION: after the camera's translate, the world's origin is moved (by under half a screen pixel) onto a whole screen
// pixel. Everything still in the world then keeps its own place on the screen's pixels as the camera moves a map pixel at a
// time, so the square-pixel pattern of the art at a fractional scale stays put (no shimmer), and the ground chunks, placed on
// whole screen pixels too (wGround), stay a fixed fraction of a pixel from the things standing on them.
function wSnap() {
  const t = ctx.getTransform(); if (t.b || t.c || !(t.a > 0 && t.d > 0)) { SEAM_W = SEAM; return; }
  ctx.translate((Math.round(t.e) - t.e) / t.a, (Math.round(t.f) - t.f) / t.d);
  SEAM_W = Math.min(SEAM_MAX, Math.max(SEAM, 1.02 / Math.min(t.a, t.d)));
}
// NATIVE RESOLUTION: the ground chunks laid on whole screen pixels, each one a screen pixel wider than its share, under the next:
// chunk k covers from round(a * x + e) to at least round(a * (x + w) + e) + 0.5, where chunk k + 1 begins, so no screen pixel
// between two chunks is left part-covered at any scale (tools/test/nativeres_math.js checks it). Drawn in screen pixels with
// square pixels; false when the drawing is turned or skewed (the caller lays them the old way then).
function wGround(bg, cam, vw) {
  const t = ctx.getTransform(); if (t.b || t.c || !(t.a > 0 && t.d > 0)) return false;
  // (E, F: the origin, a whole screen pixel after wSnap, so each chunk's place is the same fraction off every frame)
  const E = Math.round(t.e), F = Math.round(t.f);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
  try {
    for (const ch of bg.chunks) if (ch.x < cam.x + vw + 4 && ch.x + ch.w > cam.x - 4) {
      const im = bg.lazy ? chunkCanvas(bg, ch) : ch.c; if (!im) continue;
      const L = Math.round(t.a * ch.x) + E, T = F;
      ctxImage.call(ctx, im, 0, 0, ch.w, im.height, L, T, ch.w * t.a + 1, im.height * t.d);   // (the plain drawImage: exact sizes, no seam added)
    }
  } finally { ctx.restore(); }
  return true;
}
// THE SKY BELOW the Skyreach Isles: under the see-through sky a deep blue falls away, with two layers of pixel cloud far below
// drifting on the wind and sliding slower than the islands as you walk (the nearer layer faster), and every island casting its
// shadow down onto it, so the islands float.
const SKY_BELOW = { top: '#2f62c4', bottom: '#86c2f4', shadow: [10, 26], shade: 'rgba(14,34,92,0.32)',
  layers: [{ par: 0.2, cell: [120, 74], px: 2, a: 0.5, wind: -5 }, { par: 0.42, cell: [210, 120], px: 3, a: 0.85, wind: -11 }] };
let SKY_PUFFS = null;
function skyPuffs() {   // little clouds in the game's pixel style: white on top, a pale blue underside, a flat-ish base
  if (SKY_PUFFS) return SKY_PUFFS;
  const R = seededRng(77); SKY_PUFFS = [];
  for (let k = 0; k < 7; k++) {
    const W = 22 + Math.floor(R() * 26), H = 9 + Math.floor(R() * 6), bl = Array.from({ length: 3 + Math.floor(R() * 3) }, (_, n, a) => ({ x: 0.15 + 0.7 * (n + R() * 0.6) / 4, y: 0.55 + R() * 0.1, r: 0.22 + R() * 0.16 }));
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W, v = (y + 0.5) / H; if (v > 0.9) continue;
      const d = Math.min(...bl.map(b => Math.hypot((u - b.x) * W / H * 0.5, v - b.y) / b.r)); if (d > 1) continue;
      g.fillStyle = v > 0.68 ? '#c9dcf6' : d > 0.82 && v < 0.5 ? '#eef5ff' : '#ffffff'; g.fillRect(x, y, 1, 1);
    }
    SKY_PUFFS.push(c);
  }
  return SKY_PUFFS;
}
const SKY_HASH = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const skyInView = (cam, vw) => REGIONS.some(r => r.tileset === ISLES.ts && (r.ox - 3) * T < cam.x + vw && (r.ox + r.w + 3) * T > cam.x);
function drawSkyBelow(cam, now) {
  const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, SKY_BELOW.top); g.addColorStop(1, SKY_BELOW.bottom);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  const P = skyPuffs(), hash = SKY_HASH;   // (B15: made once, below skyInView, not every frame)
  ctx.save(); ctx.imageSmoothingEnabled = false;
  SKY_BELOW.layers.forEach((L, n) => {
    const [cw, ch] = L.cell, ox = -cam.x * ZOOM * L.par + now / 1000 * L.wind, oy = -cam.y * ZOOM * L.par;
    ctx.globalAlpha = L.a;
    for (let i = Math.floor(-ox / cw) - 1; i <= Math.floor((VW - ox) / cw) + 1; i++) for (let j = Math.floor(-oy / ch) - 1; j <= Math.floor((VH - oy) / ch) + 1; j++) {
      if (hash(i + n * 97, j) < 0.3) continue;
      const im = P[Math.floor(hash(j, i + n * 31) * P.length)], x = Math.round(ox + i * cw + hash(i + 5, j) * cw * 0.6), y = Math.round(oy + j * ch + hash(i, j + 5) * ch * 0.6);
      ctx.drawImage(im, x, y, im.width * L.px, im.height * L.px);
    }
  });
  ctx.restore();
}
function chunkShadow(ch) {   // a chunk of the world in one dark tint: laid offset under it, it is the islands' shadow on the sky below
  if (!ch.sh) { const c = document.createElement('canvas'); c.width = ch.c.width; c.height = ch.c.height; const g = c.getContext('2d'); g.drawImage(ch.c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = SKY_BELOW.shade; g.fillRect(0, 0, c.width, c.height); ch.sh = c; }
  return ch.sh;
}
const OBJ_CULL = { side: 12, top: 52 };
// INTERIORS FRAMED (2026-11-30): round a house's room, in place of flat black, a warm dark backdrop: dim cocoa lit softly from the
// room, darker toward the screen's edges (the home's wood, by lamplight). Screen space, under the room.
function interiorBackdrop(world, cam, Z) {
  const F = world.ifit, b = world.bounds, R = F ? F.room : [b.x0, b.y0, b.x1, b.y1];
  const x0 = (R[0] - cam.x) * Z, y0 = (R[1] - cam.y) * Z, x1 = (R[2] - cam.x) * Z, y1 = (R[3] - cam.y) * Z;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r0 = Math.max(20, Math.min(x1 - x0, y1 - y0) * 0.45), r1 = Math.hypot(VW, VH) * 0.62;
  const g = ctx.createRadialGradient(cx, cy, r0, cx, cy, r1);
  g.addColorStop(0, '#3a291b'); g.addColorStop(0.4, '#21170f'); g.addColorStop(1, '#070503');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
}
function drawWorld(world, cam, bg, now) {
  world.cam = cam;
  const Z = world.zoom || ZOOM, vw = VW / Z, vh = VH / Z;
  if (world.interior && world.map && world.map.tileset === 100) interiorBackdrop(world, cam, Z);
  if (world.dimFarm) drawDimSky(world, cam, now);   // (the open sky round the Dimensional Farm: dimfarm.js)
  const skyView = world.overworld && bg && bg.chunks && skyInView(cam, vw);
  if (skyView) drawSkyBelow(cam, now);
  ctx.save();
  // (2026-12-10, the user: "reduce pause screen/screen shake by 80%": the shake moves the view a fifth as far, SHAKE_K)
  const sk = (world.shake || 0) * SHAKE_K, sx = sk ? rand(-sk, sk) : 0, sy = sk ? rand(-sk, sk) : 0;
  ctx.scale(Z, Z);
  ctx.translate(Math.round(-cam.x + sx), Math.round(-cam.y + sy));
  wSnap();   // (NATIVE RESOLUTION: the origin on a whole screen pixel, and the seam overlap for this scale)
  if (skyView) for (const ch of bg.chunks) if (ch.c && ch.x < cam.x + vw + 4 && ch.x + ch.w > cam.x - 40) ctx.drawImage(chunkShadow(ch), ch.x + SKY_BELOW.shadow[0], SKY_BELOW.shadow[1]);
  // B8 (2026-11-27): the seam fix (seamlessImage) is put on only from the ground chunks through the objects and people (the
  // pieces laid side by side: ground strips, bridges, signs, shores) and taken off after world.decor; the sky, effects, particles,
  // the overlays and the damage numbers are drawn with the plain drawImage
  ctx.drawImage = seamlessImage;
  // (NATIVE RESOLUTION: wGround lays them on whole screen pixels; the old way below only if the drawing is turned)
  if (bg && bg.chunks) { if (!wGround(bg, cam, vw)) for (const ch of bg.chunks) if (ch.x < cam.x + vw + 4 && ch.x + ch.w > cam.x - 4) { const im = bg.lazy ? chunkCanvas(bg, ch) : ch.c; ctx.drawImage(im, ch.x, 0, ch.w + 0.5, im.height); } if (bg.lazy) tendChunks(bg, cam, vw); }   // (a hair wider than it is, under the next chunk: at this zoom their edges fall between screen pixels and left a line)
  else ctx.drawImage(bg, world.bgX, world.bgY);
  if (world.decorBehind) world.decorBehind(world, now);
  for (const d of world.drops) if (d.x > cam.x - 40 && d.x < cam.x + vw + 40 && d.y > cam.y - 30 && d.y < cam.y + vh + 60) drawDropHop(d, now);   // (only what is on screen)
  for (const r of world.rings) {
    if (r.t < 0) continue;
    const k = r.t / 450;
    ctx.strokeStyle = r.col; ctx.globalAlpha = 1 - k; ctx.lineWidth = 3 * (1 - k) + 1;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * (0.3 + k), r.r * 0.45 * (0.3 + k), 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  drawDust(world, now);   // little puffs at the hero's feet (below)
  if (world.overworld && !world.interior) drawRipples(world, cam, now);   // rings and the odd fish on the water (below)
  const items = DRAW_POOL.list; items.length = 0; DRAW_POOL.n = 0; const tagOpt = { tags: world.showTags };
  { const F = world.foesNear = world.foesNear || []; F.length = 0; const px = cam.x, pw = vw + 64; for (const a of world.actors) if (a.kind === 'monster' && !a.dead && !a.ally && a.x > px - 32 && a.x < px + pw) F.push(a); }   // (for behindObj: the monsters on screen, gathered once a frame)
  for (const P of world.portals || []) drawPortal(P, now);
  drawCaves(world, now, items);   // the black hole hangs in the air: depth-sorted with everyone
  if (typeof drawSafePoints === 'function') drawSafePoints(world, now, items);
  if (typeof drawParkedCar === 'function') drawParkedCar(world, now, items);   // your car, parked (vehicles.js)
  if (typeof drawSideShrines === 'function') drawSideShrines(world, now, items);
  if (typeof drawStoryBeats === 'function') drawStoryBeats(world, now, items);   // a chapter's shrines and the one it sent you to find (storybeats.js)   // side areas' shrines (sideareas.js)
  if (typeof drawDojoRing === 'function') drawDojoRing(world, now);   // the Dojo's sparring ring (dojo.js)   // each zone's safe point, and the Waystone at home
  if (world.overworld) drawTotems(world, now);   // the skull totems' cursed ground
  if (typeof drawZoneEvents === 'function') drawZoneEvents(world, now);   // a spring's pool, meteor marks
  if (typeof drawWandererPrompt === 'function' && world.overworld) drawWandererPrompt(world);   // 'Enter: talk' over a traveller
  drawChestBeacons(world, now);
  drawJourney(world, now);

  for (const o of objsBetween(world, cam.x - 200, cam.x + vw + 200)) {
    if (o.remove || o.x < cam.x - 200 || o.x > cam.x + vw + 200 || (o.bottom ?? o.y) < cam.y - 20 || o.y > cam.y + vh + 260) continue;
    // PHONE FRAME WORK (2026-11-28, item 3b): a plain object whose picture lies wholly off the screen is left out (about 230 a frame
    // in the Verdant Fields were drawn, ~100 of them off it); OBJ_CULL.top above it is kept for a well's mark and prompt
    if (!o.draw && !o.mimic) { const r = objRec(o.bank, o.fi, now); if (r) { const x0 = o.x + r[4], y0 = o.y + r[5], S = OBJ_CULL.side; if (x0 + r[2] + S < cam.x || x0 - S > cam.x + vw || y0 + r[3] + S < cam.y || y0 - OBJ_CULL.top > cam.y + vh) continue; } }
    if (o.ground) { drawObj(o, now); continue; }   // decks and bridges lie under everyone
    items.push(drawPoolTake(o.sortY ?? o.bottom ?? o.y, 1, o));
  }
  for (const a of world.actors) {
    if (a.animalBody || a.x < cam.x - 60 || a.x > cam.x + vw + 60 || a.y < cam.y - 40 || a.y > cam.y + vh + 80) continue;
    items.push(drawPoolTake(a.y, 2, a));
  }
  if (world.animals) drawAnimals(world, cam, vw, vh, items);   // herds and the farm's animals (animals.js)
  if (world.nodes && window.GAME) drawNodes(world, GAME, cam, vw, vh, items, now);   // herb patches and ore veins (nodes.js)
  // (B15, 2026-11-27: summons, projectiles and the evil gate take pooled entries too, k 3 / 4 / 5, instead of a new { y, draw } and closure each a frame)
  for (const s of world.summons) items.push(drawPoolTake(s.y, 3, s));
  for (const p of world.projs) items.push(drawPoolTake(p.y, 4, p));
  if (world.overworld && world.evilGate && typeof drawEvilGate === 'function') items.push(drawPoolTake(world.evilGate.y + 2, 5, null));   // the dark teleporter's archway stands among everyone (evilgate.js)
  if (typeof drawChargeLane === 'function') for (const a of world.actors) if ((a.fcCharge || a.fcLane) && !a.dead) drawChargeLane(a, now);   // chargers' lanes lie on the ground under everyone (foecharge.js)
  const tf = ctx.getTransform();   // (once, not per item: getTransform makes a new matrix object each time, ~300 a frame of garbage)
  items.sort(DRAW_BY_Y);
  for (let ii = 0; ii < items.length; ii++) { const i = items[ii]; try { if (i.k === 1 && !i.draw) drawObjItem(i.r, world, now); else if (i.k === 2 && !i.draw) drawActor(i.r, now, tagOpt); else if (i.k === 3 && !i.draw) drawSummon(i.r, now); else if (i.k === 4 && !i.draw) drawProj(i.r); else if (i.k === 5 && !i.draw) drawEvilGate(world, now); else i.draw(); } catch (e) { ctx.setTransform(tf); ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0; if (!drawWorld.warned) { drawWorld.warned = true; console.warn('a thing failed to draw', e); } } } items.length = 0; drawHeroGhost(world, cam, vw, vh);   // (one broken thing can't blank the whole frame and the HUD)
  if (typeof drawHoleCompass === 'function' && world.overworld && !world.interior) drawHoleCompass(world, now);   // the dog sniffs out black holes (over everyone, so it reads)
  if (world.decor) world.decor(world, now);
  delete ctx.drawImage;   // (B8: the seam fix ends here)
  for (const bt of world.bolts) drawBolt(bt);
  // fusion cast: dim the world, then ground circle -> caster -> orbital rings on top (layer system)
  for (const c of world.circles) {
    const k = Math.min(1, c.t / 300, (c.dur - c.t) / 300);
    ctx.fillStyle = `rgba(4,4,12,${0.62 * k})`;
    ctx.fillRect(cam.x - 40, cam.y - 40, vw + 80, vh + 80);
    drawFusionCircle(ctx, c, 'ground');
    if (c.owner) drawActor(c.owner, now);
    drawFusionCircle(ctx, c, 'orbits');
  }
  for (const f of world.fx) { if (f.kbeam && world.tint) (world.lateDraw = world.lateDraw || []).push(() => drawCannonBeam(f)); else drawFx(f); }   // (the Spirit Cannon is its own light: the night's tint turned it a dull grey)
  for (const s of world.sparks) drawSpark(s);
  for (const s of world.slashes) drawSlash(ctx, s);
  // (2026-12-23, lag report FJZQE9: the streaks are drawn after the dots in one go, so the blend is switched once and not per spark)
  let streaks = 0;
  for (const p of world.particles) {
    if (p.streak) { streaks++; continue; }
    const k = p.t / p.life;
    ctx.globalAlpha = (p.puff ? 0.45 : 1) * Math.min(1, 1 - k); ctx.fillStyle = p.col;
    if (p.puff) { ctx.beginPath(); ctx.arc(p.x, p.y, (p.size || 2) * (1 + k * 1.5), 0, Math.PI * 2); ctx.fill(); }
    else { const s = p.size || 2; ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s); }
  }
  if (streaks) {   // motion-stretched sparks
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (const p of world.particles) {
      if (!p.streak) continue;
      const k = p.t / p.life; ctx.globalAlpha = Math.min(1, 1 - k); ctx.strokeStyle = p.col; ctx.lineWidth = (p.size || 1.4) * (1 - k * 0.5);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  if (world.tint) {
    // zone mood (e.g. night): multiply the whole scene, then redraw floating numbers on top
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = world.tint; ctx.fillRect(0, 0, VW, VH); ctx.restore();
  }
  if (world.overworld) drawGloom(world, cam, now);   // the curse over the zones whose seal still holds (below)
  if (world.overworld) drawDread(world, now);   // near a high-rank black hole the world darkens and drains (caves.js)
  ctx.save();
  ctx.scale(Z, Z);
  ctx.translate(Math.round(-cam.x), Math.round(-cam.y));
  wSnap(); SEAM_W = SEAM;   // (NATIVE RESOLUTION: the same whole-pixel origin; the seam fix is off here)
  drawCloudShadows(world, cam, vw, vh, now);   // over everything on the ground, under the damage numbers
  if (world.lateDraw) { for (const f of world.lateDraw) f(); world.lateDraw = []; }   // labels kept clear of the night's tint (a black hole's plate)
  if (world.platePops && world.platePops.length) drawPlatePops(world, performance.now());
  if (world.glints && world.glints.length) drawGlints(world, performance.now());
  if (world.overworld && !world.interior) drawButterflies(world, cam, now);   // a few butterflies over the towns by day (below)
  if (typeof zsDraw === 'function') zsDraw(world, performance.now());   // (the Z over a foe, the cuts and Z DAMAGE: zspark.js)
  const fT = world.floats.length && typeof dmgDraw === 'function' ? ctx.getTransform() : null; let fN = 0; if (fT) for (const f of world.floats) if (f.num) fN++;
  for (const f of world.floats) {
    if (fT && dmgDraw(f, fT, fN)) continue;   // (fire numbers, DAMAGE and miss!: dmgfont.js)
    if (f.str === 'PAYBACK!' || (typeof f.str === 'string' && f.str[0] === '~')) continue;   // (drawn as their own effects: riposte.js drawPaybacks, elemreact.js reaction icons)
    if (!f.num) { ctx.globalAlpha = Math.min(1, (800 - f.t) / 200); text(f.str, f.x, f.y - f.t * 0.035, f.col, Math.max(7, f.size - 1)); ctx.globalAlpha = 1; continue; }   // (labels fade out at the end instead of blinking off)
    // damage numbers punch in big, settle, hop up and drift aside, then fade
    const pop = 1 + 0.45 * Math.max(0, 1 - f.t / 110), hop = f.t < 260 ? Math.sin(f.t / 260 * Math.PI) * 6 : 0;   // (a soft pop: cozy, not punchy)
    ctx.globalAlpha = Math.min(1, (800 - f.t) / 250);
    text(f.str, f.x + (f.vx || 0) * f.t / 1000, f.y - hop - Math.max(0, f.t - 260) * 0.02, f.col, f.size * pop);
    ctx.globalAlpha = 1;
  }
  if (world.paybacks && world.paybacks.length && typeof drawPaybacks === 'function') drawPaybacks(world, performance.now());   // (PAYBACK!: riposte.js)
  ctx.restore();
  if (world.flash && world.flash.t >= 0) {
    const k = world.flash.t / world.flash.dur;
    ctx.fillStyle = world.flash.col; ctx.globalAlpha = 0.2 * Math.max(0, 1 - k) * (k < 0.1 ? k * 10 : 1);   // (a soft wash, cozy: it was 0.35)
    ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = 1;
  }
  if (world.weeds && world.weeds.t > 0) drawWeeds(world.weeds, now);
  if (ctx.hasOwnProperty('drawImage')) delete ctx.drawImage;   // (B8: in case something above put it back)
}
// In the Weeds: the edges of the screen go cold and still, a slow pulse rolls in, and a clock ring ticks
function drawWeeds(W, now) {
  const k = Math.min(1, W.t / 400, (W.dur - W.t) / 300 + 0.2);
  ctx.save();
  const g = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.3, VW / 2, VH / 2, VW * 0.62);
  g.addColorStop(0, 'rgba(120,200,255,0)'); g.addColorStop(0.6, `rgba(60,120,170,${0.18 * k})`); g.addColorStop(1, `rgba(20,60,110,${0.6 * k})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(160,230,255,${0.35 * k})`; ctx.lineWidth = 1.2;
  const r = (now / 6) % 260;
  ctx.globalAlpha = 1 - r / 260; ctx.beginPath(); ctx.ellipse(VW / 2, VH / 2, r * 1.6, r, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  text(`IN THE WEEDS · ${(W.t / 1000).toFixed(1)}s`, VW / 2, 62, '#bfefff', 10);
}

// LOOT HOPS OUT: the first time a drop is seen it springs up in a little arc and lands with a tiny bounce (0.42 s), its
// ground shadow staying put; drops the hero is already pulling in skip it.
// (D4) a drop in its last 10 s is drawn through a gentle fade: every alpha it sets is scaled for that one draw
const DROP_GA = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'globalAlpha');
function drawDropHop(d, now) {
  const fk = d.age ? dropFadeK(d) : 1;
  if (fk < 1 && DROP_GA && DROP_GA.set) {
    if (fk <= 0) return;
    ctx.save(); Object.defineProperty(ctx, 'globalAlpha', { configurable: true, get() { return DROP_GA.get.call(ctx) / fk; }, set(v) { DROP_GA.set.call(ctx, v * fk); } });
    try { ctx.globalAlpha = DROP_GA.get.call(ctx); drawDropHop0(d, now); } finally { delete ctx.globalAlpha; ctx.restore(); }
    return;
  }
  drawDropHop0(d, now);
}
function drawDropHop0(d, now) {
  if (window.GAME && GAME.net && GAME.net.role === 'guest') return drawDrop(d, now);   // (an online guest's drops are rebuilt from every snapshot: no hop there)
  if (d.born == null) d.born = d.pulled ? 0 : now;
  const k = d.born ? (now - d.born) / 420 : 1;
  if (!(k < 1)) return drawDrop(d, now);
  const h = k < 0.75 ? Math.sin(k / 0.75 * Math.PI) * 13 : Math.sin((k - 0.75) / 0.25 * Math.PI) * 2.5, s = Math.min(1, 0.5 + k * 3);
  ctx.fillStyle = `rgba(0,0,0,${0.3 * (1 - h / 16)})`; ctx.beginPath(); ctx.ellipse(d.x, d.y, 7 * (1 - h / 30), 2.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.translate(d.x, d.y - h); ctx.scale(s, s); ctx.translate(-d.x, -d.y); drawDrop(d, now); ctx.restore();
}
function drawDrop(d, now) {
  if (d.kind === 'card') return drawCardDrop(d, now);
  const bob = Math.sin(now / 220 + d.x) * 2;
  const col = rankColor(d.item.tier, now);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(d.x, d.y, 7, 2.5, 0, 0, Math.PI * 2); ctx.fill();
  // rank-coloured light pillar so drops are easy to spot
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const tall = 26 + d.item.tier * 3;
  const pg = ctx.createLinearGradient(0, d.y, 0, d.y - tall);
  pg.addColorStop(0, col); pg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.35 + 0.15 * Math.sin(now / 180 + d.x);
  ctx.fillStyle = pg; ctx.fillRect(d.x - 4, d.y - tall, 8, tall);
  ctx.globalAlpha = 0.6; ctx.strokeStyle = col; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(d.x, d.y, 7 + 2 * Math.sin(now / 200), 2.5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  if (d.kind === 'coin') {
    iconCentered('coins', Math.floor(now / 90 + d.x) % 8, d.x, d.y - 12 + bob, 13);   // the coin turns as it floats
    gleam(d.x + 4, d.y - 16 + bob, 2.5, '#ffffff', 0.8);
  } else if (d.kind === 'potion') {
    icon('items', 128, d.x - 8, d.y - 20 + bob);
  } else {
    iconCentered('items', d.item.icon, d.x, d.y - 14 + bob, 16);
  }
}

// A dropped card lies still, face down, and its rarity shows as a loot beam: a soft glow on the ground in the
// rank colour; from C up a light beam rises (taller and brighter each rank) with a few motes drifting up it.
function drawCardDrop(d, now) {
  const t = d.item.tier, prism = t === 9;
  const col = prism ? `hsl(${(now / 10) % 360},90%,70%)` : RANK_COL[t];
  const cx = d.x, cy = d.y - 9, w = 11, h = 15;
  const breathe = 0.9 + 0.1 * Math.sin(now / 420 + d.x);
  // ground glow
  ctx.save();
  const gr = 9 + t;
  const gg = ctx.createRadialGradient(cx, d.y, 0, cx, d.y, gr);
  gg.addColorStop(0, col); gg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = (0.35 + t * 0.035) * breathe; ctx.fillStyle = gg;
  ctx.beginPath(); ctx.ellipse(cx, d.y, gr, gr * 0.38, 0, 0, Math.PI * 2); ctx.fill();
  // loot beam (C and up)
  if (t >= 3) {
    const tall = 22 + (t - 3) * 9, bw = 3 + (t - 3) * 0.6;
    ctx.globalCompositeOperation = 'lighter';
    const bg = ctx.createLinearGradient(0, d.y, 0, d.y - tall);
    bg.addColorStop(0, col); bg.addColorStop(0.7, col); bg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.28 * breathe; ctx.fillStyle = bg; ctx.fillRect(cx - bw * 1.8, d.y - tall, bw * 3.6, tall);
    ctx.globalAlpha = 0.55 * breathe; ctx.fillRect(cx - bw / 2, d.y - tall, bw, tall);
    for (let i = 0; i < Math.min(5, t - 2); i++) {   // motes
      const k = (now / 1600 + i / 5) % 1;
      ctx.globalAlpha = Math.sin(k * Math.PI) * 0.8; ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx + Math.sin(i * 2.1 + now / 700) * bw * 1.4, d.y - 3 - k * tall, 1, 1);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
  // the card, still and face down, with a thin rank-coloured edge
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(cx, d.y, 6, 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = col; rrect(ctx, cx - w / 2 - 0.7, cy - h / 2 - 0.7, w + 1.4, h + 1.4, 1.5); ctx.fill();
  drawCardBack(cx - w / 2, cy - h / 2, w, h, now);
}

// INTERIORS FRAMED (2026-11-30, the user on the phone: "inside houses too much black/empty tiles"). A small room (the home, a
// house, the cellar / workshop / trophy room, the Relic Hall) was drawn at the world's ZOOM in the middle of the screen, with dark
// all round it. Now a calm room (not a dojo fight, not a rock cave) that fits is drawn larger: its own extent (the cells drawn and
// its furniture, not the black outside) scaled to fill the free box of the screen: below the HUD's top row (plate, chips), above
// the hint line at the bottom, right of the buffs' column and the phone's stick, and left of the right-hand column (the trackers,
// the Mail and goddess pills, the FIRST STEPS panel at x 482), at most IFIT.max, each tile a whole number of screen pixels;
// the room is centred in that box. Kept on the world (world.ifit, world.zoom), worked out once. A room too big keeps the old camera.
const IFIT = { top: 74, bot: 338, x0: 118, x1: 476, max: 1.35 };
function interiorFit(world) {
  if (world.ifit !== undefined) return world.ifit;
  world.ifit = null;
  const m = world.map, b = world.bounds;
  if (!world.interior || world.dojoRoom || world.rockCave || !m || !b || !m.ground) return null;
  const sh = m.tileset === 100 ? interiorShell(m) : null;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  const add = (ax, ay, bx, by) => { x0 = Math.min(x0, ax); y0 = Math.min(y0, ay); x1 = Math.max(x1, bx); y1 = Math.max(y1, by); };
  for (let i = 0; i < m.w * m.h; i++) {
    const g = (m.ground[i] & 0xff) - 1, o = m.overlay ? (m.overlay[i] & 0xff) - 1 : -1;
    if ((sh && sh[i]) || ((g < 0 || g === 25) && o < 0)) continue;
    const x = (i % m.w) * T, y = Math.floor(i / m.w) * T; add(x, y, x + T, y + T);
  }
  for (const o of world.objects || []) { const r = objRec(o.bank, o.fi); if (r) add(o.x + r[4], o.y + r[5], o.x + r[4] + r[2], o.y + r[5] + r[3]); }
  x0 = Math.max(x0, b.x0); y0 = Math.max(y0, b.y0); x1 = Math.min(x1, b.x1); y1 = Math.min(y1, b.y1);
  // (and the way out: the carpet and the "▼ Exit" under it, main.js, always in the box)
  if (world.entry) add(world.entry.x - 16, world.entry.y - 8, world.entry.x + 16, world.entry.y + 15);
  const rw = x1 - x0, rh = y1 - y0; if (!(rw > 0 && rh > 0)) return null;
  const band = IFIT.bot - IFIT.top, px = RES * T;
  let z = Math.min(IFIT.max, (IFIT.x1 - IFIT.x0) / rw, band / rh);
  z = Math.floor(z * px) / px;
  if (z <= ZOOM + 0.01) return null;
  const top = IFIT.top + (band - rh * z) / 2;
  world.zoom = z;
  return (world.ifit = { z, x: Math.round((x0 + x1) / 2 - (IFIT.x0 + IFIT.x1) / 2 / z), y: Math.round(y0 - top / z), room: [x0, y0, x1, y1] });
}
function cameraFor(world, target) {
  if (world.interior) { const F = interiorFit(world); if (F) return { x: F.x, y: F.y }; }
  const b = world.bounds, Z = world.zoom || ZOOM, vw = VW / Z, vh = VH / Z;
  // maps smaller than the view (house interiors) are centred
  const cx = b.x1 - b.x0 < vw ? (b.x0 + b.x1 - vw) / 2 : clamp(target.x - vw / 2, b.x0, b.x1 - vw);
  const cy = b.y1 - b.y0 < vh ? (b.y0 + b.y1 - vh) / 2 : clamp(target.y - vh / 2 - 8, b.y0, b.y1 - vh);
  return { x: Math.round(cx), y: Math.round(cy) };
}

// Zenonia 2 heroes hold their weapon across the face when standing, walking or casting, and every hero facing the
// camera rests it over a shoulder (the Paladin's greatsword would cover his face): draw it behind the body then (it
// still shows past the body's edges), and in front only while swinging. Facing away, it is always behind.
// UP-FACING HILTS (2026-12-08, BUILD IT): facing up the weapon goes behind the hero, but in these swing frames the blade is down in
// front of him and the hilt in his hands was hidden: [sprite set] -> body frames drawn with the weapon in front
const WEAPON_FRONT_UP = { 0: new Set([90]), 1: new Set([73, 80]), 2: new Set([70, 73]) };
const weaponBehind = (cls, dir, anim, frame) => {
  const C = CLASSES[cls], F = C && WEAPON_FRONT_UP[C.sprite];
  if (dir === 0 && F && F.has(frame) && /^atk/.test(anim || '') && !C.bodySheet && !C.sheet) return false;
  return dir === 0 || ((dir === 2 || (C && C.z2)) && !/^(atk|skill)/.test(anim || ''));
};
// Monster health bar (below): a bubbly pixel capsule with its label above.
const PLATE_FONT = FONT;   // nameplates share the game's fantasy serif
// The health bar over a monster: a bubbly pixel capsule that flashes and bounces when hit and fades a while after; a shield-bearer's guard shows as a small blue capsule under it. Rounded ends and a thick white outline, white lines at 75% and 50%; inside, a juicy fill
// (red for a monster, green for an ally) with a big glossy shine along its top, a little sparkle and a darker foot, a soft
// yellow chunk for what your last hit took before it drains away, and a deep plum track with its own faint shine. Its label
// sits above the bar's left end in bold outlined letters: the rank letter in the rank's colour, then the name; a boss,
// Guardian or alpha also gets its tag in gold above.
// The yellow chunk a hit leaves on a health bar: it stays put for a moment, then fades out. Quick hits in a row keep
// it lit and let it grow. A heal past it clears it. key keeps the HUD's and the name plate's chunks apart.
// Returns { v: the top of the chunk (0..1), a: its opacity }.
const HP_GHOST = { hold: 450, fade: 450, col: '255,224,102' };
function hpGhost(a, key, k, now) {
  let G = a[key];
  if (!G) { const f = a.hitAt && now - a.hitAt < 300 ? 1 : k; G = a[key] = { top: f, last: f, at: -1e9 }; }   // (a plate that first shows for a hit: it was full a moment ago)
  const live = now - G.at < HP_GHOST.hold + HP_GHOST.fade;
  if (k < G.last - 1e-6) { G.top = live ? Math.max(G.top, G.last) : G.last; G.at = now; }   // a fresh hit
  else if (k >= G.top) G.top = k;   // healed past it
  G.last = k;
  const t = now - G.at, al = t < HP_GHOST.hold ? 1 : Math.max(0, 1 - (t - HP_GHOST.hold) / HP_GHOST.fade);
  if (al <= 0) G.top = k;
  return { v: Math.max(k, G.top), a: al };
}
const PIXBAR = { w: 32, wBoss: 48, h: 10, hBoss: 12, line: '#ffffff', ticks: [0.75, 0.5], tick: 'rgba(255,255,255,0.8)', stay: 3500, fade: 700, near: 70, nearA: 0.55, bounce: 260, flash: 150, track: '#4a2a1c', trackTop: '#6a4430', trail: '#ffe066',
  fill: '#ff4a62', fillFoot: '#c8243e', ally: '#46d07a', allyFoot: '#24985a', low: '#ff8a7a', shine: 'rgba(255,255,255,0.75)', shine2: 'rgba(255,255,255,0.35)' };
// STATUS CHIPS beside a monster's bar: a little white-outlined chip per status it suffers (combat.js a.status), each with a
// 5x5 pixel symbol: burning, poisoned, frozen, slowed, shocked, cracked
const STATUS_CHIPS = [
  ['burn',   '#ff8a2a', ['..#..', '.###.', '##.##', '#####', '.###.']],
  ['poison', '#58c84a', ['..#..', '.###.', '#####', '#####', '.###.']],
  ['freeze', '#6ad0ff', ['#.#.#', '.###.', '##.##', '.###.', '#.#.#']],
  ['slow',   '#8a7aff', ['#####', '.###.', '..#..', '.###.', '#####']],
  ['shock',  '#ffd23a', ['...##', '..##.', '.###.', '.##..', '##...']],
  ['crack',  '#9a8a7a', ['#...#', '.#.#.', '..#..', '.#.#.', '#...#']],
];
function drawStatusChips(a, x, top, H) {
  const S = a.status; if (!S) return;
  let cx = x - 8;
  for (const [k, col, g] of STATUS_CHIPS) {
    if (!S[k]) continue;
    const cy = top + Math.round((H - 7) / 2);
    // (2026-12-22: the debuff icon tiles, debuffs.js dbIcon, drawn over the 7 px chip's place so statustimer.js's line still sits under
    // it; the old 5x5 marks stay as the fallback before the sheet has loaded)
    if (typeof dbIcon === 'function' && dbIcon(k, cx - 1.25, cy - 1.5, 10)) { cx -= 8; continue; }
    ctx.fillStyle = PIXBAR.line; pxRound(cx, cy, 7, 7, 1); ctx.fillStyle = col; ctx.fillRect(cx + 1, cy + 1, 5, 5);
    ctx.fillStyle = mixCol(col, '#1a0a14', 0.7); for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (g[r][c] === '#') ctx.fillRect(cx + 1 + c, cy + 1 + r, 1, 1);
    cx -= 8;
  }
}
// a small health capsule in the same style, for the heroes' companions (the dog, the partner, a friend's pets): white-outlined,
// rounded, a glossy green fill that turns red under 30%
function drawMiniCapsule(cx, top, w, f) {
  const x = Math.round(cx - w / 2), y = Math.round(top), h = 6, iw = w - 2, fw = Math.round(iw * Math.max(0, Math.min(1, f)));
  ctx.fillStyle = 'rgba(20,8,16,0.35)'; pxRound(x + 1, y + 1, w, h, 1);
  ctx.fillStyle = PIXBAR.line; pxRound(x, y, w, h, 1);
  ctx.fillStyle = PIXBAR.track; ctx.fillRect(x + 1, y + 1, iw, h - 2);
  if (fw > 0) { const low = f < 0.3; ctx.fillStyle = low ? PIXBAR.fill : PIXBAR.ally; ctx.fillRect(x + 1, y + 1, fw, h - 2); ctx.fillStyle = low ? PIXBAR.fillFoot : PIXBAR.allyFoot; ctx.fillRect(x + 1, y + h - 2, fw, 1); ctx.fillStyle = PIXBAR.shine; ctx.fillRect(x + 2, y + 1, Math.max(0, fw - 2), 1); }
}
// a pixel-rounded box (corners cut a step at a time, r 1 or 2)
function pxRound(x, y, w, h, r) { for (let i = 0; i <= r; i++) ctx.fillRect(x + r - i, y + i, w - (r - i) * 2, h - i * 2); }
// RIPPLES: now and then, somewhere on the water in view (a river, a map's own pond or lake, the open water round the maps),
// a soft ring spreads and fades; once in a while a little fish leaps and drops back in. Just for the calm.
const RIPPLE = { every: 420, life: 1600, fish: 0.12, max: 10 };
function waterAtPx(x, y) {
  if (inRiverAt(x, y)) return !WILDS.bridges.some(b => b && x >= b.x0 * T - 8 && x <= (b.x1 + 1) * T + 8 && y >= b.y * T - 16 && y <= (b.y + bridgeRows(b)) * T + 16);
  const tx = Math.floor(x / T), ty = Math.floor(y / T);
  for (const R of REGIONS) for (const q of [R, ...(R.subs || [])]) {
    if (tx < q.ox || tx >= q.ox + (q.w || MAPS[q.map].w) || ty < q.oy || ty >= q.oy + (q.h || MAPS[q.map].h)) continue;
    const M = MAPS[q.map], i = (ty - q.oy) * M.w + tx - q.ox; if (M._trim && M._trim[i]) return true;   // (trimmed edges are open water)
    return waterTile(M.tileset, (M.ground[i] & 0xff) - 1);
  }
  const R = REGIONS[Math.max(0, Math.min(REGIONS.length - 1, regionIndexAt(x)))];   // between the maps: open water, but not the sky or the lava lands
  return !!R && R.tileset !== ISLES.ts && !LAVA_TS.has(R.tileset);
}
function drawRipples(world, cam, now) {
  const L = world.ripples = (world.ripples || []).filter(r => now - r.t0 < RIPPLE.life);
  if (cam && now - (world.rippleAt || 0) > RIPPLE.every && L.length < RIPPLE.max) {
    world.rippleAt = now;
    const x = cam.x + 10 + Math.random() * (WVW - 20), y = cam.y + 10 + Math.random() * (WVH - 20);
    if (waterAtPx(x, y) && waterAtPx(x - 12, y) && waterAtPx(x + 12, y) && waterAtPx(x, y + 8)) L.push({ x, y, t0: now, fish: Math.random() < RIPPLE.fish });
  }
  ctx.save(); ctx.lineWidth = 1;
  for (const r of L) {
    const t = now - r.t0;
    if (r.fish && t < 520) {   // the leap: a tiny dark fish on an arc, with a glint
      const k = t / 520, fx = r.x - 6 + k * 12, fy = r.y - Math.sin(k * Math.PI) * 10;
      ctx.fillStyle = 'rgba(40,60,80,0.85)'; ctx.fillRect(Math.round(fx) - 1, Math.round(fy), 3, 1.5);
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(Math.round(fx), Math.round(fy) - 1, 1, 1);
      continue;
    }
    const t2 = r.fish ? t - 520 : t, k = Math.max(0, t2) / (RIPPLE.life - (r.fish ? 520 : 0));
    for (const [d, a] of [[0, 0.5], [0.22, 0.32]]) {   // two rings, the second a beat behind
      const kk = k - d; if (kk <= 0 || kk >= 1) continue;
      const rr = 2 + kk * 9; ctx.strokeStyle = `rgba(232,246,255,${a * (1 - kk)})`;
      ctx.beginPath(); ctx.ellipse(r.fish ? r.x + 6 : r.x, r.y, rr, rr * 0.4, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.restore();
}
// FOOTSTEP DUST: every 12 px the hero walks, a tiny soft puff rises at the feet and fades (0.38 s), drifting back the way
// they came; none in the air, at the wheel, or riding along. Drawn on the ground, under everyone.
// (quality.js step 2 leaves the puffs out. Asked here, not round drawDust: the cave mouths, spikes and traps are drawn through it too)
function drawDust(world, now) {
  if (typeof QL !== 'undefined' && QL.lv >= 2) return;
  const p = world.player, D = world.dust = world.dust || [];
  if (p && !p.dead && !p.driving && !p.riding && !(p.z > 0.5)) {
    if (p.dustX == null || Math.hypot(p.x - p.dustX, p.y - p.dustY) > 40) { p.dustX = p.x; p.dustY = p.y; }   // (a teleport or a new map: start fresh)
    const dx = p.x - p.dustX, dy = p.y - p.dustY, d = Math.hypot(dx, dy);
    if (p.state === 'dashing' && p.dashing && !p.dustDash) {   // a dash kicks off with a little burst behind the hero
      p.dustDash = true; const L = Math.hypot(p.dashing.dx, p.dashing.dy) || 1, bx = -p.dashing.dx / L, by = -p.dashing.dy / L;
      for (let i = 0; i < 4; i++) { const sp = (i - 1.5) * 0.45; D.push({ x: p.x + bx * 3, y: p.y - 1, vx: bx * 2 - by * sp * 2, vy: by * 2 + bx * sp * 2, t0: now - i * 15, big: 1.4 }); }
      while (D.length > 20) D.shift();
    } else if (p.state !== 'dashing') p.dustDash = false;
    if (d >= 12) { p.dustFoot = !p.dustFoot; D.push({ x: p.x + (p.dustFoot ? 2.5 : -2.5), y: p.y - 1, vx: -dx / d, vy: -dy / d, t0: now }); p.dustX = p.x; p.dustY = p.y; if (D.length > 16) D.shift(); }
  }
  world.dust = D.filter(u => now - u.t0 < 380);
  for (const u of world.dust) {
    const k = Math.max(0, (now - u.t0) / 380), r = (1.2 + 2.3 * Math.sqrt(k)) * (u.big || 1), a = 0.32 * (1 - k);
    ctx.fillStyle = `rgba(236,226,206,${a})`;
    ctx.beginPath(); ctx.arc(u.x + u.vx * k * 4, u.y + u.vy * k * 2 - k * 2.5, r, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(u.x + u.vx * k * 4 + 1.8, u.y + u.vy * k * 2 - k * 1.5, r * 0.6, 0, Math.PI * 2); ctx.fill();
  }
}
// BUTTERFLIES: by day, over Hearthvale and the outpost towns, a few small butterflies drift in lazy loops, wings beating, with a
// faint shadow under them; they fade at dusk. Each lives in a 150 px cell of the map that has one (a quarter of them), so they
// stay put as the camera moves. Just for the calm: they never touch anything.
const BFLY = { cell: 150, cols: ['#fff6e0', '#ffe27a', '#ffc0dc', '#b8e4ff', '#d8c0ff'] };
// (quality.js step 1 leaves these out. Asked here: the golden butterfly you can catch, wildfinds.js, is drawn through it too)
function drawButterflies(world, cam, now) {
  if (typeof QL !== 'undefined' && QL.lv >= 1) return;
  const pr = window.GAME && GAME.profile, day = 1 - (typeof nightK === 'function' ? nightK(pr) : 0); if (day <= 0.05 || !cam) return;
  const C = BFLY.cell, x0 = Math.floor((cam.x - 20) / C), x1 = Math.floor((cam.x + WVW + 20) / C), y0 = Math.floor((cam.y - 20) / C), y1 = Math.floor((cam.y + WVH + 20) / C);
  for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) {
    const hsh = Math.abs(Math.sin(cx * 127.1 + cy * 311.7) * 43758.5453) % 1; if (hsh > 0.26) continue;
    const ax = (cx + 0.2 + hsh * 2.4) * C, ay = (cy + 0.3 + ((hsh * 7.3) % 0.5)) * C; if (world.dimFarm ? !dimOnLand(ax, ay, 40) : !inTown(ax)) continue;
    const t = now / 1000 + hsh * 50, x = ax + Math.sin(t * 0.37) * 34 + Math.sin(t * 0.91) * 10, y = ay + Math.sin(t * 0.53 + 1) * 18 + Math.cos(t * 1.3) * 5, alt = 10 + Math.sin(t * 1.7) * 3;
    const flap = Math.abs(Math.sin(t * 14 + hsh * 9)), col = BFLY.cols[Math.floor(hsh * 100) % BFLY.cols.length], dir = Math.cos(t * 0.37) >= 0 ? 1 : -1;
    ctx.save(); ctx.globalAlpha = day * 0.9;
    ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(Math.round(x - 1), Math.round(y), 3, 1);   // (its shadow on the ground)
    ctx.translate(Math.round(x), Math.round(y - alt)); ctx.scale(dir, 1);
    const fx = 0.25 + flap * 0.75, tip = mixCol(col, '#5a3a50', 0.45);
    for (const sg of [-1, 1]) {   // (a pair of wings each side: a rounded upper one with a darker tip, a small lower one; they fold toward the body as they beat)
      ctx.save(); ctx.translate(sg < 0 ? 0 : 1, 0); ctx.scale(sg * fx, 1);
      ctx.fillStyle = col; ctx.fillRect(0, -4, 2, 1); ctx.fillRect(0, -3, 3, 1); ctx.fillRect(0, -2, 3, 1); ctx.fillRect(0, 0, 2, 1); ctx.fillRect(0, 1, 1, 1);
      ctx.fillStyle = tip; ctx.fillRect(2, -4, 1, 1); ctx.fillRect(3, -3, 1, 2); ctx.fillRect(2, 0, 1, 1);
      ctx.restore();
    }
    ctx.fillStyle = '#3a2a30'; ctx.fillRect(0, -3, 1, 4); ctx.fillStyle = 'rgba(58,42,48,0.7)'; ctx.fillRect(-1, -5, 1, 1); ctx.fillRect(1, -5, 1, 1);   // (its body and two antennae)
    ctx.restore();
  }
}
// PICKED UP: each drop the hero takes leaves a tiny four-point twinkle over their head that grows, spins a little and shrinks (0.32 s)
function drawGlints(world, now) {
  world.glints = world.glints.filter(g => now - g.t0 < 320);
  for (const g of world.glints) {
    const k = (now - g.t0) / 320, sz = 4.5 * Math.sin(k * Math.PI), rot = k * 0.8;
    ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(rot); ctx.globalAlpha = 1 - k * 0.4;
    ctx.fillStyle = g.col; ctx.beginPath();
    for (let i = 0; i < 8; i++) { const r = i % 2 ? sz * 0.28 : sz, an = i * Math.PI / 4; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-0.5, -0.5, 1, 1);
    ctx.restore();
  }
}
// THE LAST HIT: a dying monster's capsule pops (an empty capsule that swells and fades, with four white specks) instead of blinking out
function drawPlatePops(world, now) {
  world.platePops = world.platePops.filter(p => now - p.t0 < 260);
  for (const p of world.platePops) {
    const k = (now - p.t0) / 260, s = 1 + 0.35 * Math.sin(k * Math.PI / 2), cy = p.top + p.h / 2;
    ctx.save(); ctx.globalAlpha = p.a * (1 - k) * (1 - k);
    ctx.translate(p.cx, cy); ctx.scale(s, s); ctx.translate(-p.cx, -cy);
    ctx.fillStyle = PIXBAR.line; pxRound(p.x, p.top, p.w, p.h, 2);
    ctx.fillStyle = PIXBAR.track; pxRound(p.x + 2, p.top + 2, p.w - 4, p.h - 4, 1);
    ctx.restore();
    ctx.save(); ctx.globalAlpha = p.a * (1 - k); ctx.fillStyle = '#ffffff';
    const d = 4 + k * 12;
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ctx.fillRect(Math.round(p.cx + dx * (p.w / 2 + d * 0.6)), Math.round(cy + dy * d * 0.5), 2, 2);
    ctx.restore();
  }
}
function drawNameplate(a, y, now) {
  const boss = a.boss, ally = a.ally, B = PIXBAR, name = a.label || (SPECIES[a.sp] || {}).name || (a.heroPartner ? 'Partner' : '???');
  const W = boss ? B.wBoss : B.w, H = boss ? B.hBoss : B.h, x = Math.round(a.x - W / 2), top = Math.round(y - H);
  // a hit (its health went down since the last look): the bar flashes white and bounces, popping back in if it had faded
  if (a.hpSeen == null) a.hpSeen = a.hp;
  if (a.hp < a.hpSeen - 0.01) { if (a.hpShow == null || !(a.plateA > 0)) a.hpShow = clamp(a.hpSeen / a.maxHp, 0, 1); a.plateWasHidden = !(a.plateA > 0.3); a.hitAt = now; if (!ally && window.GAME) GAME.plateTarget = a; }   // (the latest monster hit is the target: only it shows its full name)
  if (!ally && a.hp < a.hpSeen - 0.01) hitBit(a, clamp(a.hp / a.maxHp, 0, 1), clamp(a.hpSeen / a.maxHp, 0, 1), now);   // (the health it lost breaks off: hitfeel.js)
  a.hpSeen = a.hp;
  // IDLE BARS FADE: a monster's bar stays for a while after its last hit, then fades; one close to your hero keeps a soft
  // bar, so a fight only shows the bars that matter. Bosses and allies always show theirs.
  const gold = !ally && typeof goldie === 'function' && goldie(a);   // (towermix.js: always its bar and its name, in gold)
  let alpha = 1;
  if (!boss && !ally) {
    const since = a.hitAt ? now - a.hitAt : Infinity, p = window.GAME && GAME.world && GAME.world.player;
    alpha = since < B.stay ? 1 : since < B.stay + B.fade ? 1 - (since - B.stay) / B.fade : 0;
    if (p && Math.hypot(p.x - a.x, p.y - a.y) < B.near) alpha = Math.max(alpha, B.nearA);
    if (a.fgUp > 0) alpha = 1;   // (a raised shield always shows its guard)
    if (a.shield > 0 || a.iceShield > 0 || a.ward || gold) alpha = 1;   // (2026-12-07: a foe behind a shield or a ward always shows it)
  }
  a.plateA = alpha;
  if (alpha <= 0) { a.plateBox = null; return; }
  a.plateBox = { x, top, w: W, h: H };   // (the bar's box: book.js puts its NEW tag just to the right of it)
  ctx.save(); ctx.globalAlpha = alpha;
  const hk = a.hitAt ? (now - a.hitAt) / B.bounce : 1;
  if (hk < 1) {   // the bounce: a quick squash and stretch about the bar's middle (bigger when it pops back in)
    const e = Math.sin(hk * Math.PI) * (1 - hk) * (a.plateWasHidden ? 1.6 : 1), sx = 1 + 0.12 * e, sy = 1 - 0.1 * e + (a.plateWasHidden ? 0.15 * (1 - hk) : 0), cy = top + H / 2;
    ctx.translate(a.x, cy); ctx.scale(sx, sy); ctx.translate(-a.x, -cy);
  }
  // a gold tag above a boss
  const rc = rankColor(a.tier, now), rk = ally ? '' : RANKS[a.tier], fs = boss ? 6.6 : 6;
  if (boss) text(a.guardian != null ? 'GUARDIAN' : a.alphaKey ? 'ALPHA' : a.miniBoss ? 'MINI BOSS' : 'BOSS', x + 2, top - 10.5 - bigG() * 1.6, a.alphaKey ? ALPHA.col : '#ffd24a', 5, 'left');
  // the label: only the monster you hit last (and bosses, allies) shows a line above its bar, rank then name; the others keep just the bar
  const tgt = ally || boss || gold || !window.GAME || GAME.plateTarget === a, rcol = rc === 'rainbow' ? '#ffffff' : rc;
  a.plateName = null;   // (where its name is written: hud.js headIconSpot keeps your status icon off it)
  if (tgt) { const tw = textW(rk ? rk + ' ' : '', fs) + textW(name, fs); let lx = a.x - tw / 2; a.plateName = { x: lx, y: top - 3.5, w: tw }; if (rk) { text(rk, lx, top - 3.5, rcol, fs, 'left'); lx += textW(rk + ' ', fs); } text(name, lx, top - 3.5, gold ? '#ffd23f' : ally ? '#c8ffd8' : '#fff4d8', fs, 'left'); }
  // the capsule
  const k = clamp(a.hp / a.maxHp, 0, 1), dtr = Math.min(80, now - (a.hpTrailT || now)); a.hpTrailT = now;
  if (!ally) drawStatusChips(a, x, top, H);
  ctx.fillStyle = 'rgba(20,8,16,0.35)'; pxRound(x + 1, top + 1, W, H, 2);   // (a soft drop shadow)
  ctx.fillStyle = a.lastStretch && !ally ? `rgba(255,${200 + Math.round(30 * Math.sin(now / 220))},80,1)` : B.line; pxRound(x, top, W, H, 2);   // (on its last stretch the pill's own outline glows gold, laststretch.js)
  a.hpShow = !ally || a.hpShow == null || k > a.hpShow ? k : Math.max(k, a.hpShow - dtr * 0.004);   // (a friend's health slides down over about a quarter-second; a foe's breaks off at once)
  const ix = x + 2, iy = top + 2, iw = W - 4, ih = H - 4, fw = Math.round(iw * a.hpShow);
  ctx.fillStyle = B.track; pxRound(ix, iy, iw, ih, 1);
  ctx.fillStyle = B.trackTop; ctx.fillRect(ix + 2, iy + 1, iw - 4, 1);
  ctx.save(); ctx.beginPath(); ctx.rect(ix, iy, iw, ih); ctx.clip();
  if (fw > 0) {
    const blink = !ally && k < 0.25 && Math.floor(now / 160) % 2;
    ctx.save(); ctx.beginPath(); ctx.rect(ix, iy, fw, ih); ctx.clip();
    ctx.fillStyle = ally ? B.ally : blink ? B.low : B.fill; pxRound(ix, iy, Math.max(fw, 3), ih, 1);
    ctx.fillStyle = ally ? B.allyFoot : B.fillFoot; ctx.fillRect(ix + 1, iy + ih - 1, Math.max(0, fw - 2), 1);   // (a darker foot)
    ctx.restore();
    if (fw > 4) { ctx.fillStyle = B.shine; ctx.fillRect(ix + 2, iy + 1, fw - 4, 1); ctx.fillStyle = B.shine2; ctx.fillRect(ix + 2, iy + 2, Math.max(0, fw - 6), 1); }   // the glossy shine
    if (fw > 3) { ctx.fillStyle = '#ffffff'; ctx.fillRect(ix + 1, iy + 1, 1, 1); }   // a sparkle at its rounded start
  }
  const fl = ally && a.hitAt ? 1 - (now - a.hitAt) / B.flash : 0;
  if (fl > 0) { ctx.fillStyle = `rgba(255,255,255,${0.85 * fl})`; pxRound(ix, iy, iw, ih, 1); }   // the hit flash
  ctx.restore();
  if (!ally) hitBitsDraw(a, ix, iy, iw, ih, now);
  if (!ally && (a.fgRoll || a.fgUp > 0) && typeof FOEGUARD !== 'undefined' && !(a.fgBroken > 0)) {   // a shield-bearer's GUARD: a small blue capsule tucked under the health one, orange when nearly broken (foeguard.js)
    const g = clamp((a.fgSt ?? FOEGUARD.st) / FOEGUARD.st, 0, 1), gx = x + 3, gyy = top + H - 1, gW = W - 6, gH = 5, gi = gW - 2, gw = Math.round(gi * g);
    ctx.fillStyle = B.line; pxRound(gx, gyy, gW, gH, 1);
    ctx.fillStyle = '#26365a'; ctx.fillRect(gx + 1, gyy + 1, gi, gH - 2);
    if (gw > 0) { ctx.fillStyle = g < 0.3 ? '#ffb36a' : '#6ad0ff'; ctx.fillRect(gx + 1, gyy + 1, gw, gH - 2); ctx.fillStyle = g < 0.3 ? '#ffe0b8' : '#d8f6ff'; ctx.fillRect(gx + 1, gyy + 1, gw, 1); }
  }
  // ENEMY SHIELDS (2026-12-07, the user: "A bar below health showing enemy shields"): a foe's damage shield (a.shield, from a ward
  // spell, a boss phase or a status; combat.js takes hits off it first) is a white-cyan capsule under the health one (under the
  // guard capsule when it has one too), as full as the shield is against the biggest it has been since it went up. A WARD (a
  // guardian you are too low for: no hit lands) is the same capsule full and violet.
  if (!ally) {
    const shv = (a.shield || 0) + (a.iceShield || 0);   // (a boss's ice shield too, 2026-12-28)
    if (!(shv > 0)) a.shieldPeak = 0; else if (shv > (a.shieldPeak || 0)) a.shieldPeak = shv;
    if (shv > 0 || a.ward) {
      const under = (a.fgRoll || a.fgUp > 0) && typeof FOEGUARD !== 'undefined' && !(a.fgBroken > 0);
      const g = a.ward ? 1 : clamp(shv / Math.max(1, a.shieldPeak), 0, 1), sx = x + 3, sy = top + H - 1 + (under ? 4 : 0), sW = W - 6, sH = 5, si = sW - 2, sw = Math.max(1, Math.round(si * g));
      ctx.fillStyle = B.line; pxRound(sx, sy, sW, sH, 1);
      ctx.fillStyle = a.ward ? '#2e1e4a' : '#1e3a44'; ctx.fillRect(sx + 1, sy + 1, si, sH - 2);
      ctx.fillStyle = a.ward ? '#b48cff' : '#bff4ff'; ctx.fillRect(sx + 1, sy + 1, sw, sH - 2);
      ctx.fillStyle = a.ward ? '#e8d8ff' : '#ffffff'; ctx.fillRect(sx + 1, sy + 1, sw, 1);
    }
  }
  ctx.restore();
}
// Big objects (trees, statues, machines, lava rocks…) that stand on ground the map marks as walkable get a solid
// footprint at their base, so you bump into the trunk but can still walk behind the top. Houses keep their doors.
// Zenonia 2 marks the cells of bridges and wooden decks with flag 0x20 (walkable, "over" the ground below).
// An object lying on such cells is a deck: you walk across it, so it is drawn beneath characters and is not solid.
// Objects you walk ON, drawn under everyone: wooden plank bridges (224), ice-plank bridges (267), rail tracks (275),
// metal grates (270), golden floor tiles (259), broken stone bridge pieces (075) and a ground splash (262).
// Zenonia 2 maps also flag their decks in the tile data (0x20), which catches any others.
const DECK_BANKS = new Set(['224', '267', '275', '270', '259', '075', '262']);
function isDeckObject(M, bank, fi, x, y) {
  if (DECK_BANKS.has(pad3(bank))) return true;
  const rec = objRec(pad3(bank), fi); if (!rec) return false;
  const x0 = Math.floor((x + rec[4]) / T), y0 = Math.floor((y + rec[5]) / T), x1 = Math.floor((x + rec[4] + rec[2] - 1) / T), y1 = Math.floor((y + rec[5] + rec[3] - 1) / T);
  let deck = 0;
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (tx < 0 || ty < 0 || tx >= M.w || ty >= M.h) continue;
    if ((M.ground[ty * M.w + tx] >> 8) & 0x20) deck++;
  }
  return deck >= 2;
}
// the giant trees: their whole canopy is solid, so nothing walks behind one and vanishes under it
const GIANT_TREE = o => o.bank === '046' && o.fi >= 2 && o.fi <= 4;
function giantTreeBox(o) { const r = objRec(o.bank, o.fi), cx = o.x + r[4] + r[2] / 2, bw = r[2] * 0.82, bh = r[3] * 0.92; o.box = { x: cx - bw / 2, y: o.bottom - bh, w: bw, h: bh }; }
function autoSolid(o, m) {
  if (o && !o.box && GIANT_TREE(o) && objRec(o.bank, o.fi)) { giantTreeBox(o); return; }
  if (!o || o.box || o.chest || o.breakable || o.push || +o.bank === 13 || +o.bank === 7) return;
  const rec = objRec(o.bank, o.fi); if (!rec || rec[3] < 24 || rec[2] > 200) return;
  const cx = o.x + rec[4] + rec[2] / 2;
  if (mapSolidAt(m, cx, o.bottom - 4)) return;   // the map already blocks it
  const bw = Math.max(10, Math.min(rec[2] * 0.5, 30)), bh = Math.min(10, Math.max(6, rec[3] * 0.18));
  o.box = { x: cx - bw / 2, y: o.bottom - bh, w: bw, h: bh }; o.autoSolid = true;
}
// objects with a footprint, bucketed by 128-px column (rebuilt when objects come and go, and every half second
// for pushed stones) — the long overworld holds thousands of objects
function objGrid(world) {
  const objs = world.objects, now = performance.now();
  if (world._grid && world._gridN === objs.length && now - world._gridT < 500) return world._grid;
  const g = new Map();
  for (const o of objs) {
    const b = o.box; if (!b) continue;
    for (let c = Math.floor((b.x - 4) / 128), c1 = Math.floor((b.x + b.w + 4) / 128); c <= c1; c++) { let L = g.get(c); if (!L) g.set(c, L = []); L.push(o); }
  }
  world._grid = g; world._gridN = objs.length; world._gridT = now;
  return g;
}
// every object bucketed by 128-px column of its x, plus the short lists the per-frame code walks (chests with a beacon; crates
// and chests that animate). The long overworld holds over 36,000 objects, and walking them all several times a frame cost
// about 3 ms; this is rebuilt only when objects come or go (and every few seconds, for pushed stones).
function objCols(world) {
  const objs = world.objects || [], now = performance.now();
  if (world._cols && world._colsOf === objs && world._colsN === objs.length && now - world._colsT < 4000) return world._cols;
  const c = new Map(), special = [], props = [];
  for (let i = 0; i < objs.length; i++) {
    const o = objs[i]; o._i = i;
    const k = Math.floor(o.x / 128); let L = c.get(k); if (!L) c.set(k, L = []); L.push(o);
    if (o.randChest || o.sideCache || o.campChest) special.push(o);
    if (o.breakable || o.chest || o.breaking != null) props.push(o);
  }
  Object.assign(world, { _cols: c, _colsOf: objs, _colsN: objs.length, _colsT: now, _special: special, _props: props });
  return c;
}
// the objects whose x lies between x0 and x1, in their order in world.objects (so overlapping ones draw as before)
function objsBetween(world, x0, x1) {
  const c = objCols(world), out = [];
  for (let k = Math.floor(x0 / 128), k1 = Math.floor(x1 / 128); k <= k1; k++) { const L = c.get(k); if (L) for (const o of L) if (o.x >= x0 && o.x <= x1) out.push(o); }
  return out.length > 1 ? out.sort((a, b) => a._i - b._i) : out;
}
const objSpecial = world => (objCols(world), world._special);
const objProps = world => (objCols(world), world._props);
function blockedFn(world) {
  return (x, y, a) => {
    if (a && a.state === 'air') return false;
    const m = world.map;
    if (mapSolidAt(m, x - 4, y) || mapSolidAt(m, x + 4, y)) return true;
    const L = objGrid(world).get(Math.floor(x / 128));
    if (L) for (const o of L) {
      const b = o.box;
      if (b && x > b.x - 3 && x < b.x + b.w + 3 && y > b.y && y < b.y + b.h + 2) return true;
    }
    return false;
  };
}

function mapWorld(key, bounds) {
  const map = MAPS[key];
  const b = bounds || { x0: 0, y0: 0, x1: map.w * T, y1: map.h * T };
  const w = newWorld(b);
  w.map = map;
  w.bg = renderMapBg(map);
  // (2026-12-21, the user: "are some caves just black? with no tiles?": the first visit to a cave whose tiles had not finished
  // loading drew a floor with no tiles, black till the next visit. The floor is drawn again the moment its tiles arrive.)
  { const art = map.tileset != null && D.world.tilesets[map.tileset] ? img(D.world.tilesets[map.tileset]) : null, bg0 = w.bg;
    if (art && !(art.complete && art.naturalWidth)) art.addEventListener('load', () => { if (w.map === map && w.bg === bg0) w.bg = renderMapBg(map); }, { once: true }); }
  w.bgX = 0; w.bgY = 0;
  w.objects = map.objB.map(makeMapObject).filter(Boolean);
  for (const o of w.objects) if (isDeckObject(map, o.bank, o.fi, o.x, o.y)) { o.ground = true; o.box = null; }   // bridges & decks under you
  if (map.tileset !== 100 && key !== 'town') for (const o of w.objects) if (!o.ground) autoSolid(o, map);
  w.blocked = blockedFn(w);
  w.tileSolid = (x, y) => mapSolidAt(map, x, y);
  return w;
}

// ================================================================ THE OVERWORLD
// One seamless map, west to east: Frozen Abyss · Skyreach Isles · Twilight Grove · Verdant Fields · Castle Town.
// Walking out of town's west road crosses a bridge straight into Verdant Fields. The town is peaceful.
const WILDS = generateWilds(WORLD_SEED);   // see worldgen.js: rebuilt from the decoded maps for every world seed
const REGIONS = WILDS.regions; skyJoin(WILDS);
const regMap = R => MAPS[R.map || R.key];
const TOWN_REG = REGIONS.find(r => r.key === 'town');   // Hearthvale (the outpost towns are towns too: zone -1, r.town 1-4)
// the outpost towns (worldgen.js OUTPOST): where their house door, waystone, farm plots and well stand in the world
const OUTPOSTS = REGIONS.filter(r => r.town).map(r => {
  const i = r.town - 1, ox = r.ox * T, oy = r.oy * T, V = outpostLayout(i), H = OUTPOST_TOWNS[i];
  return { i, R: r, name: H.name, price: H.price, sub: H.sub, x0: ox, x1: ox + r.w * T,
    door: { x: ox + V.home.bx * T + 8, y: oy + V.home.by * T }, dojo: { x: ox + V.dojo.bx * T + 8, y: oy + V.dojo.by * T }, stone: { x: ox + V.stone[0] * T, y: oy + V.stone[1] * T },
    well: { x: ox + V.well[0] * T + 8, y: oy + V.well[1] * T + 12 }, camp: { chest: { x: ox + OUTPOST_CAMP[i][0][0] * T + 8, y: oy + OUTPOST_CAMP[i][0][1] * T + 12 }, fire: { x: ox + OUTPOST_CAMP[i][1][0] * T + 8, y: oy + OUTPOST_CAMP[i][1][1] * T + 12 } },
    plots: V.plots.map(([px, py]) => ({ x: ox + (px + 1) * T, y: oy + (py + 1) * T })),
    // the butcher's cottage door (worldgen.js butcherHouse; animals.js and butcher.js use it)
    butcher: V.butcher ? { x: ox + V.butcher.bx * T + 8, y: oy + V.butcher.by * T } : null };
}).sort((a, b) => a.i - b.i);
const outpostAt = x => OUTPOSTS.find(O => x >= O.x0 - 4 && x < O.x1 + 4) || null;
const TOWN_OX = TOWN_REG.ox * T, TOWN_OY = TOWN_REG.oy * T;
const SPAWN_RESPAWN_MS = 1000;   // a new monster every second while a region is below its count

// village-local positions (map vtown, see worldgen.js); the overworld offsets them by TOWN_OX/OY
const ALTAR = { x: VILLAGE.fountain.bx * T + 8, y: VILLAGE.fountain.by * T + 4 };   // the plaza fountain serves as the Fusion Altar
const ALTAR_W = { x: ALTAR.x + TOWN_OX, y: ALTAR.y + TOWN_OY };
const HOME_DOOR = { x: VILLAGE.home.bx * T + 8, y: VILLAGE.home.by * T };            // village-local
const TOWN_NPCS = [
  // each merchant stands beside the door of their shop
  ...VILLAGE.shops.map(S => ({ npc: S.npc, x: S.bx * T + 8 + 22, y: S.by * T + 14, label: `${S.label}  ${S.sym}`, role: S.role, still: true })),
  { npc: '123', x: ALTAR.x + 44, y: ALTAR.y + 18, label: 'Altar Keeper', role: 'altar', still: true },
  { npc: '105', x: 4 * T + 8, y: 16 * T - 2, label: 'Gate Warden', role: 'gate', still: true },
  { npc: '124', x: 60 * T + 8, y: 20 * T + 8, label: 'Curio Collector', role: 'collector', still: true },
  { npc: '125', x: ALTAR.x - 44, y: ALTAR.y + 18, label: 'Raid Herald', role: 'raid', still: true },   // the end-game raids (raids.js)
  { npc: '106', x: 52 * T + 8, y: 32 * T + 8, label: 'Lake Angler', role: 'angler', still: true },
  // out only after dark (folkday.js)
  { npc: '105', x: 22 * T + 8, y: 22 * T + 8, label: 'Night Watch', role: 'folk', still: true, nightOnly: true, line: 'All quiet. That is what worries me. Go on, hunter, the lamps are lit.' },
  { npc: '110', x: 62 * T + 8, y: 22 * T + 8, label: 'Stargazer', role: 'folk', still: true, nightOnly: true, line: 'That bright one over the Wilds was not there last season. Nobody ever believes me.' },
];
// the rest of the town: only some of them are out today (folk.js)
const TOWN_CROWD = [
  ...[['100', 14, 21], ['101', 34, 20], ['109', 15, 24], ['110', 11, 14], ['115', 36, 14], ['102', 33, 23]].map(([npc, x]) => ({ npc, x })),
  ...FOLK.hearthvale.map(([npc, label, x, y, line, still]) => ({ npc, label, x, role: 'folk', line, still })),
];
const townCrowdToday = () => folkToday(TOWN_CROWD, TOWN_SLOTS.length, n => n.x, 0).map((n, i) => ({ ...n, x: TOWN_SLOTS[i][0] * T + 8, y: TOWN_SLOTS[i][1] * T + 8, roam: !n.still, nightOff: true }));
const NPC_LINES = {
  cards: 'Cards hold a monster\'s soul. Equip ten — but only three can be cast. Choose wisely!',
  shop_gear: 'Blades, helms and boots — honest steel for honest gold. And I buy what you drag back from the Wilds.',
  shop_item: 'Potions for the road, bread for the belly, seeds for your garden. What will it be?',
  shop_weapon: 'Every blade here was forged for the road ahead. Sharper than anything back in Hearthvale — have a look.',
  shop_armor: 'Helms, mail, boots and charms, fitted for the Wilds out here. And I buy what you have outgrown.',
  inn: 'Rest a while, traveller. Your strength returns and your journey is recorded.',
  altar: 'Offer two or three cards to the fountain. What it returns is far stronger…',
  arena: 'The Arena awaits. Test your build against a friend or our champion!',
  style: 'New hair? A fresh outfit? Sit down, hero — let me work my magic.',
  quest: 'Looking for work, hunter? The board holds bounties from every corner of the Wilds. Bring proof and I pay well.',
  gacha: 'The stars hold countless cards. Offer a Summon Coin and let fate choose one for you.',
  dojo: 'Welcome to my dojo. Beat me, and I will teach you the SPIRIT CANNON — a technique you will find nowhere else. Ready? (Enter)',
  gate: 'West of here the road runs into the Wilds — a long, long way. Pack food: an empty belly makes a weak arm.',
};

const regionIndexAt = x => { let r = 0; REGIONS.forEach((g, i) => { if (x >= g.ox * T - 24) r = i; }); return r; };
const regionAt = x => REGIONS[regionIndexAt(x)];
const inTown = x => x >= TOWN_OX - 4 || !!outpostAt(x);   // Hearthvale (the east end) or an outpost town

// The overworld is ~20 000 px wide, so its background is painted in 2048-px chunks (only the chunks on screen are
// drawn each frame). Each chunk paints just the regions that overlap it.
const BG_CHUNK = 512;   // (2026-11-08: was 2048; the first draw of a 2048 x 1776 strip stalled 45-75 ms as it went to the graphics card)
const BG_KEEP = 4096;   // (strips this far out of view may be dropped)
// Rivers run in the gaps between maps and follow each map's edge row by row: in every row the water reaches over
// the map's wall of trees / cliffs up to (never onto) reachable ground, and on the crossing rows up to where the
// walkway starts — so the bridge spans only water. The banks slope at most one tile per row and are drawn as smooth
// curves. riverShape(i) gives per-row pixel edges L[y], R[y].
const RIVERS = [], RIVER_MAX_WIDEN = 0;   // banks follow the maps' own edges (cutting into them sliced through cliffs and doorways)
function riverShape(i) {
  if (RIVERS[i]) return RIVERS[i];
  const a = REGIONS[i], b = REGIONS[i + 1], bd = WILDS.bridges[i], W = WILDS.w, H = WILDS.h;
  const reach = (x, y) => WILDS.reach[y * W + x];
  const ea = a.ox + a.w - 1, eb = b.ox;   // last column of the left map, first of the right one
  const dA = [], dB = [];
  for (let y = 0; y < H; y++) {
    let k = 0; while (k < RIVER_MAX_WIDEN && ea - k >= a.ox && !reach(ea - k, y)) k++; dA.push(k);
    k = 0; while (k < RIVER_MAX_WIDEN && eb + k < b.ox + b.w && !reach(eb + k, y)) k++; dB.push(k);
  }
  const fill = (d, R) => { for (let y = 0; y < H; y++) d[y] = d[clamp(y, R.oy, R.oy + R.h - 1)]; };   // rows beyond a map copy its edge row
  fill(dA, a); fill(dB, b);
  if (bd) for (const y of bridgeRowList(bd)) { dA[y] = clamp(ea - bd.x0, 0, RIVER_MAX_WIDEN); dB[y] = clamp(bd.x1 - eb, 0, RIVER_MAX_WIDEN); }
  for (const d of [dA, dB]) {   // gentle banks: at most one tile in or out per row
    for (let y = 1; y < H; y++) d[y] = Math.min(d[y], d[y - 1] + 1);
    for (let y = H - 2; y >= 0; y--) d[y] = Math.min(d[y], d[y + 1] + 1);
  }
  const L = dA.map(k => (ea + 1 - k) * T), R = dB.map(k => (eb + k) * T);
  return (RIVERS[i] = { L, R, x0: Math.min(...L), x1: Math.max(...R) });
}
// A tree left out by a bridge (it would stand over the deck) takes its trunk's blocked tiles with it — the town's
// forest wall marks those tiles solid itself, so without this an invisible wall stays by the bridge.
function openUnder(map, o) {
  const y = Math.floor((o.bottom - 6) / T);
  for (let x = Math.floor((o.x - 20) / T); x <= Math.floor((o.x + 20) / T); x++) for (const ty of [y, y - 1]) {
    if (x < 0 || ty < 0 || x >= map.w || ty >= map.h || inRiverAt(x * T + 8, ty * T + 8)) continue;
    map.solid[ty * map.w + x] = 0; if (map.reach) map.reach[ty * map.w + x] = 1;
  }
}
// does an object's sprite reach over a river bridge's deck (the stretch from bank to bank, plus its landings)?
let RIVER_DECKS = null;   // (worked out once: this runs for every object on the map)
function onRiverBridge(o) {
  const r = objRec(o.bank, o.fi); if (!r) return false;
  const x0 = o.x + r[4], y0 = o.y + r[5], x1 = x0 + r[2], y1 = y0 + r[3];
  RIVER_DECKS = RIVER_DECKS || WILDS.bridges.flatMap((bd, i) => { if (!bd || i + 1 >= REGIONS.length) return []; const S = riverShape(i); return [{ L: bankL(S, bd) - 14, R: bankR(S, bd) + 14, top: bd.y * T - 4, bot: (bd.y + bridgeRows(bd)) * T + 6 }]; });
  // (2026-12-03, lag report HF5FUT: ~70,000 calls while the Wilds are built, each going through every crossing; now only the crossings
  // in the columns of DECK_BIN px the picture spans. Two stretches that overlap share a column, so the answer is the same)
  if (!RIVER_DECKS.bins) { const B = new Map(); for (const D of RIVER_DECKS) for (let b = Math.floor(D.L / DECK_BIN); b <= Math.floor(D.R / DECK_BIN); b++) { if (!B.has(b)) B.set(b, []); B.get(b).push(D); } RIVER_DECKS.bins = B; }
  for (let b = Math.floor(x0 / DECK_BIN), e = Math.floor(x1 / DECK_BIN); b <= e; b++) { const L = RIVER_DECKS.bins.get(b); if (L && L.some(D => x0 < D.R && x1 > D.L && y0 < D.bot && y1 > D.top)) return true; }
  return false;
}
const DECK_BIN = 1024;
// is (x, y) on a walkable deck object (bridge planks, rails, grates)? Props and mini bosses stay off them.
function onDeck(w, x, y) {
  if (!w.deckRects) w.deckRects = w.objects.filter(o => o.ground && DECK_BANKS.has(o.bank)).map(o => { const r = objRec(o.bank, o.fi); return r && [o.x + r[4] - 12, o.y + r[5] - 12, o.x + r[4] + r[2] + 12, o.y + r[5] + r[3] + 12]; }).filter(Boolean);
  return w.deckRects.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d);
}
// (2026-12-03, lag report HF5FUT: the rivers in order, listed once; the same first match as asking riverShape(i) for every i each call)
let RIVER_LIST = null;
function inRiverAt(px, py) {
  const y = clamp(Math.floor(py / T), 0, WILDS.h - 1);
  if (!RIVER_LIST || RIVER_LIST.length !== Math.max(0, REGIONS.length - 1)) { RIVER_LIST = []; for (let i = 0; i + 1 < REGIONS.length; i++) RIVER_LIST.push(riverShape(i)); }
  for (let i = 0; i < RIVER_LIST.length; i++) { const S = RIVER_LIST[i]; if (px >= S.x0 && px < S.x1) return px >= S.L[y] && px < S.R[y]; }
  return false;
}
// Paint river i between y0 and y1: smooth curved banks; green lands get the Zenonia look (deep-blue channel, darker
// water, Zenonia 2 lake shores), other lands a coloured flow. Still water: painted once into the background.
// MAP 088 RIVER BANKS (2026-12-04, the user: "the river edges for the bridge needs to be used in the first 2 world", then "make
// sure it blends"). Between two green maps of Verdant Fields or Twilight Grove the river is drawn the way Zenonia 1's windmill
// town (map 088, tileset 7) draws its river: a rocky bank tile on each side (77 left, 76 right) and its water tile (113, already
// the shared water: tilesetImg). The bank tiles' own grass is keyed out and the neighbouring map's floor tile goes under them, so
// only the rocky lip shows. A bank runs only alongside its own map (above and below it the river is open lake), and the lake's
// shoreline is carried across the bank tile at the map's corners. Planters (bank 60 frame 1, as by 088's bridge) replace the
// little drawn posts at these crossings' ends (drawRivers). Collision is unchanged. Mock-ups: _mockups/river088_*.
const BANK088 = { ts: 7, L: 77, R: 76, water: 113, planter: ['060', 1], zones: [0, 1], art: null, asked: 0, waitMs: 10000 };
const bank088River = (a, b) => !!(a && b && BANK088.zones.includes(a.zone) && BANK088.zones.includes(b.zone) && greenLand(a) && greenLand(b));
// the bank tiles with their grass keyed out (null until tileset 7 is loaded)
function bank088Art() {
  if (BANK088.art) return BANK088.art;
  const ts = tilesetImg(BANK088.ts); if (!ts || !TILESET_FIX[BANK088.ts]) return null;
  const key = t => { const c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d');
    g.drawImage(ts, (t % 16) * T, Math.floor(t / 16) * T, T, T, 0, 0, T, T);
    const d = g.getImageData(0, 0, T, T); for (let k = 0; k < d.data.length; k += 4) { const r = d.data[k], gg = d.data[k + 1], b = d.data[k + 2]; if (gg > r + 25 && gg > b + 25) d.data[k + 3] = 0; }
    g.putImageData(d, 0, 0); SOFT_ART.add(c); return c; };
  const t1 = tilesetImg(1); if (!t1 || !TILESET_FIX[1]) return null;   // (the ground below needs tileset 1 too)
  return (BANK088.art = Object.assign({ ts, L: key(BANK088.L), R: key(BANK088.R) }, ground088Art(t1)));
}
// MAP 088 GRASS AND PATHS (2026-12-04, the user sent map 088 again: "the first 2 worlds use the grass tile set and path tile set as
// image", then chose Zenonia 1's green pines). The green maps of Verdant Fields and Twilight Grove keep their tileset-1 tiles in
// their data (so collision, shores, cliffs and every other check that reads them are unchanged) but are DRAWN with map 088's
// ground: each grass or sand cell (whichever covers more of its tile) is re-laid the way map 088 lays its paths: whole sand tiles
// (102/103), the edge on the grass next to it as a thin sand lip (93/94 below it, 83/84 above, 88/98 left, 89/99 right) and plain
// grass with a few tufts (105, 104, now and then 135/96/86/87). No corner pieces: they stuck out as little ears at path ends.
// Overlay tiles are drawn from a copy of tileset 1 with its plain grass and sand colours made see-through, so pebbles, stumps
// and ledge lips sit on the new ground (they showed as pale squares). Mock-ups: _mockups/ground088_*.
const GROUND088 = { sand: [103, 103, 103, 103, 102], grass: [105, 105, 105, 105, 105, 105, 105, 105, 105, 105, 105, 105, 105, 105, 105, 105, 105, 105, 105, 105, 105, 105, 105, 105, 105, 105, 104, 104, 104, 104, 104, 104, 104, 104, 104, 104, 135, 96, 86, 87],
  lipS: [93, 94], lipN: [83, 84], lipW: [88, 88, 88, 98], lipE: [89, 89, 89, 99], floor: 105, sandTile: 103, plain: [0, 7], maps: null };
// which tileset-1 tiles are mostly grass ('G') or mostly sand ('S'); the overlay copy
function ground088Art(t1) {
  const c = document.createElement('canvas'); c.width = t1.width; c.height = t1.height; const g = c.getContext('2d'); g.drawImage(t1, 0, 0);
  const id = g.getImageData(0, 0, c.width, c.height), d = id.data, W = c.width;
  const kind = (r, gg, b) => { const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), e = mx - mn, v = mx / 255, s = mx ? e / mx : 0; let h = 0;
    if (e) h = (mx === r ? ((gg - b) / e + 6) % 6 : mx === gg ? (b - r) / e + 2 : (r - gg) / e + 4) * 60;
    return h >= 70 && h <= 160 && s > 0.25 ? 'G' : h >= 25 && h < 70 && v > 0.6 && s < 0.6 ? 'S' : 'x'; };
  const mat = {};
  for (let t = 0; t < (c.width / T) * (c.height / T); t++) {
    const x0 = (t % 16) * T, y0 = Math.floor(t / 16) * T, k = { G: 0, S: 0, x: 0 };
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const i = ((y0 + y) * W + x0 + x) * 4; k[d[i + 3] < 128 ? 'x' : kind(d[i], d[i + 1], d[i + 2])]++; }
    if (k.x <= 40) mat[t] = k.S > k.G ? 'S' : 'G';   // (a tile with anything else on it, cliff, water, tree, is left as it is)
  }
  const pal = new Set();
  for (const t of GROUND088.plain) for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const i = ((Math.floor(t / 16) * T + y) * W + (t % 16) * T + x) * 4; pal.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]); }
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] && pal.has((d[i] << 16) | (d[i + 1] << 8) | d[i + 2])) d[i + 3] = 0;
  g.putImageData(id, 0, 0); SOFT_ART.add(c);
  return { mat, over: c };
}
// is this map drawn with map 088's ground? (a green map of Verdant Fields or Twilight Grove, or one stacked inside it; never a town)
function map088(map) {
  if (!map) return false;
  if (!GROUND088.maps) { const S = GROUND088.maps = new Set();
    for (const R of REGIONS) { if (!BANK088.zones.includes(R.zone) || R.town || !greenLand(R)) continue;
      for (const q of [R, ...(R.subs || [])]) { const M = MAPS[q.map]; if (M && M.tileset === 1 && !M.z2field) S.add(M); } } }
  return GROUND088.maps.has(map);
}
// the map's cells re-laid in map 088's tiles (tile + 1; 0 = drawn as before), worked out once the art is ready
function ground088Cells(map) {
  if (map.g088) return map.g088;
  const A = bank088Art(); if (!A) return null;
  const W = map.w, H = map.h, m = new Array(W * H), out = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) { const t = (map.ground[i] & 0xff) - 1; m[i] = t >= 0 ? (A.mat[t] || null) : null; }
  const S = (x, y) => x >= 0 && y >= 0 && x < W && y < H && m[y * W + x] === 'S';
  const pick = (L, x, y) => L[(((x * 73856093) ^ (y * 19349663)) >>> 0) % L.length];
  const G = GROUND088;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (!m[i]) continue;
    const t = m[i] === 'S' ? pick(G.sand, x, y) : S(x, y + 1) ? pick(G.lipS, x, y) : S(x, y - 1) ? pick(G.lipN, x, y) : S(x - 1, y) ? pick(G.lipW, x, y) : S(x + 1, y) ? pick(G.lipE, x, y) : pick(G.grass, x, y);
    out[i] = t + 1;
  }
  return (map.g088 = out);
}
// the plain floor of a region's map (as drawn): map 088's grass on those maps, else the map's own most common tile
function floorArt(R) {
  const M = MAPS[R.map], A = map088(M) ? bank088Art() : null;
  return A ? { ts: A.ts, t: GROUND088.floor } : { ts: tilesetImg(R.tileset), t: groundTile(R.map) };
}
// one cell of a map as drawn (map 088's tile where it was re-laid)
function cellArt(R, M, i) {
  const G = map088(M) ? ground088Cells(M) : null;
  if (G && G[i]) return { ts: BANK088.art.ts, t: G[i] - 1 };
  return { ts: tilesetImg(R.tileset), t: (M.ground[i] & 0xff) - 1 };
}
// a chunk waits (painted plain, chunkCanvas) until the bank art is ready, for at most waitMs: never cached without it
function bank088Wait() {
  if (bank088Art()) return false;
  const now = performance.now(); if (!BANK088.asked) BANK088.asked = now;
  return now - BANK088.asked < BANK088.waitMs;
}
function paintRiver088(g, i, y0, y1, A) {
  const S = riverShape(i), a = REGIONS[i], b = REGIONS[i + 1];
  const r0 = Math.max(0, Math.floor(y0 / T) - 1), r1 = Math.min(WILDS.h - 1, Math.floor(y1 / T) + 1);
  const put = (im, t, tx, ty) => { if (im) g.drawImage(im, (t % 16) * T, Math.floor(t / 16) * T, T, T, tx * T, ty * T, T, T); };
  const fa = floorArt(a), fb = floorArt(b), ga = fa.t, gb = fb.t, ta = fa.ts, tb = fb.ts;
  const lxAt = y => Math.round(S.L[y] / T), rxAt = y => Math.round(S.R[y] / T) - 1;
  for (let y = r0; y <= r1; y++) {
    const lx = lxAt(y), rx = rxAt(y);
    for (let x = lx; x <= rx; x++) put(A.ts, BANK088.water, x, y);
    if (y >= a.oy && y < a.oy + a.h && !seaAt(a, a.w - 1, y - a.oy)) { if (ga != null) put(ta, ga, lx, y); g.drawImage(A.L, lx * T, y * T); }
    if (y >= b.oy && y < b.oy + b.h && !seaAt(b, 0, y - b.oy)) { if (gb != null) put(tb, gb, rx, y); g.drawImage(A.R, rx * T, y * T); }
  }
  // the lake's shoreline across the bank tile at each map's top and bottom (as the map's own shore beside it: just the water's
  // edge where that map's edge cell is trees or cliff, mapShore)
  for (const [R, left] of [[a, true], [b, false]]) {
    const M = regMap(R); if (!M) continue;
    const ex = left ? M.w - 1 : 0; let r0 = 0, r1 = M.h; while (r0 < r1 - 1 && seaAt(R, ex, r0)) r0++; while (r1 > r0 + 1 && seaAt(R, ex, r1 - 1)) r1--;   // (where the land begins and ends beside a cut coast)
    for (const [y, dir] of [[R.oy + r0, -1], [R.oy + r1, 1]]) {
      const yy = clamp(dir < 0 ? y : y - 1, 0, WILDS.h - 1), x = left ? lxAt(yy) : rxAt(yy);
      const ly = dir < 0 ? r0 : r1 - 1, lx = left ? M.w - 1 : 0;
      edgeShore(g, x * T, T, y * T, dir, !M.sea && !!M.solid[ly * M.w + lx]);
    }
  }
}
// the planter by a map 088 crossing's ends, in the land's mood tint (drawRivers draws over the tinted ground)
const PLANTER088 = {};
function planter088(tint) {
  const k = tint || '', r = objRec(BANK088.planter[0], BANK088.planter[1]), im = img(D.objects.img);
  if (PLANTER088[k]) return PLANTER088[k];
  if (!r || !im || !im.complete || !im.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = r[2]; c.height = r[3]; const g = c.getContext('2d');
  g.drawImage(im, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
  if (tint) { g.globalCompositeOperation = 'multiply'; g.fillStyle = tint; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(im, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]); }
  return (PLANTER088[k] = c);
}
// TOWN CROSSINGS GET THE ROCKY BANKS TOO (2026-12-05, the user: "River doesnt have the edge i said all river edges needed", then BUILD IT).
// Where a town meets Verdant Fields or Twilight Grove (Duskhollow, the outpost town's two crossings, Driftwood Shore) the river
// had the old drawn lake shore. Now it is painted like the other 38 rivers there (paintRiver088). The town's wooden bridge, lamps
// and signs (towngates.js) stay, so no planters here. Driftwood Shore keeps its own surf on the beach side (bank088Beach): rock
// only on the grass side, the old painting clipped to the beach half. Mock-ups: _mockups/rivers_town_*.jpg, rivers_beach.jpg (B).
const bank088Town = (a, b) => !!(a && b && a.zone < 0 !== b.zone < 0 && [a, b].some(R => R.zone >= 0 && BANK088.zones.includes(R.zone) && !R.town && greenLand(R)));
const bank088Beach = R => !!R && R.key === 'beach';
function paintRiver(g, i, y0, y1) {
  const a = REGIONS[i], b = REGIONS[i + 1], A = (bank088River(a, b) || bank088Town(a, b)) ? bank088Art() : null;
  if (!A) return paintRiverPlain(g, i, y0, y1);
  paintRiver088(g, i, y0, y1, A);
  const beach = bank088Beach(a) ? -1 : bank088Beach(b) ? 1 : 0;
  if (beach) { const S = riverShape(i), mid = (S.x0 + S.x1) / 2; g.save(); g.beginPath(); g.rect(beach > 0 ? mid : mid - 1e5, y0 - 4 * T, 1e5, y1 - y0 + 8 * T); g.clip(); paintRiverPlain(g, i, y0, y1); g.restore(); }
}
function paintRiverPlain(g, i, y0, y1) {
  const S = riverShape(i), a = REGIONS[i];
  const r0 = Math.max(0, Math.floor(y0 / T) - 1), r1 = Math.min(WILDS.h - 1, Math.floor(y1 / T) + 1);
  const side = A => { const p = [[A[r0], r0 * T]]; for (let y = r0; y <= r1; y++) p.push([A[y], y * T + T / 2]); p.push([A[r1], (r1 + 1) * T]); return p; };
  const Lp = side(S.L), Rp = side(S.R), Mp = Lp.map((p, k) => [(p[0] + Rp[k][0]) / 2, p[1]]);
  const curve = (pts, first) => {
    first ? g.moveTo(pts[0][0], pts[0][1]) : g.lineTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length - 1; k++) g.quadraticCurveTo(pts[k][0], pts[k][1], (pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2);
    g.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
  };
  const body = () => { g.beginPath(); curve(Lp, true); curve(Rp.slice().reverse(), false); g.closePath(); };
  // each bank runs only alongside its own map: above or below a map the river is just part of the open water
  const b = REGIONS[i + 1], span = R => [R.oy * T, (R.oy + (R === REGIONS[REGIONS.length - 1] ? VILLAGE.lakeY : R.h)) * T];   // Hearthvale: down to its lake
  // land: the grassy bank only where the map's edge tile is open ground; water: its dark edge and foam all along the map
  const banks = (style, lw, land = true) => { g.strokeStyle = style; g.lineWidth = lw; for (const [P, R, ex] of [[Lp, a, a.w - 1], [Rp, b, 0]]) {
    const [s0, s1] = span(R), M = regMap(R), on = []; g.save(); g.beginPath();
    for (let ty = Math.floor(s0 / T); ty < Math.ceil(s1 / T); ty++) {
      const i = (ty - R.oy) * M.w + ex, edgeWet = seaAt(R, ex, ty - R.oy) || REF_FLAT_WATER.includes((M.ground[i] & 0xff) - 1) || waterTile(R.tileset, (M.ground[i] & 0xff) - 1);
      // the water's edge only where the map ends in land; the grassy bank only on open ground (other lands: their dark lip runs along all their land, not just the walkable rows, so it is not broken into stubs)
      on.push(land && green ? !M.solid[i] : !edgeWet);
    }
    // a land bank only along 3 or more rows: a lone open cell between trees drew a one-tile grey stub on the shore (2026-11-20)
    for (let k = 0, ty0 = Math.floor(s0 / T); k < on.length;) { if (!on[k]) { k++; continue; } let e = k; while (e < on.length && on[e]) e++; if (!land || e - k >= 3) g.rect(-1e5, (ty0 + k) * T, 2e5, (e - k) * T); k = e; }
    g.clip(); g.beginPath(); curve(P, true); g.stroke(); g.restore(); } };
  const green = greenLand(a) && greenLand(REGIONS[i + 1]);
  g.save(); g.lineJoin = 'round'; g.lineCap = 'butt';
  if (!LAVA_TS.has(a.tileset)) {   // water: the bright Zenonia 2 water, with Zenonia 2's own lake shore
    // the shore as Zenonia 2 paints its lakes (tileset 201): on the land a lime rim, a pale band and a thin grass line;
    // in the water a dark navy edge, a blue line and a bright foam line. Strokes straddle the bank, so half of each
    // width lands on the ground and the water fill below covers the other half.
    if (green) { banks('#ade363', 12); banks('#c6fba5', 8); banks('#52c394', 4); }
    else if (a.tileset !== ISLES.ts && b.tileset !== ISLES.ts) banks('rgba(0,0,0,0.2)', 8);   // other lands: a shade on the ground at the lip (the cloud islands have their own edges)
    const skyGap = a.tileset === ISLES.ts || b.tileset === ISLES.ts;   // (between cloud islands the sky is already there, step 1, and a bank line drew a seam down the cloud bridges)
    if (!skyGap) { body(); g.fillStyle = waterPattern(g); g.fill(); }
    g.save(); body(); g.clip();
    if (green) { banks('#5af3ff', 8, false); banks('#0051ad', 6, false); banks('#084594', 4, false); }
    else if (a.tileset !== ISLES.ts && b.tileset !== ISLES.ts) banks('rgba(10,40,120,0.28)', 7);   // deeper water by the banks
    g.restore();
    if (!green && !skyGap) banks('rgba(0,0,0,0.45)', 2);
  } else {
    body(); g.fillStyle = lavaPattern(g); g.fill();
    g.save(); body(); g.clip();
    banks('rgba(0,0,0,0.3)', 7);
    g.restore();
    banks('rgba(0,0,0,0.45)', 2);
  }
  g.restore();
}
// The world is far too long to paint up front: each 2048-px chunk is painted the first time it comes near the
// camera (one per frame), and chunks long out of view are dropped again. Map canvases are cached per map, so a
// map that appears several times along the road is only rendered once.
const MAP_BG = {};
// (only the most recently used MAP_BG_KEEP are kept: each is a few MB and they are only needed to paint ground strips nearby; one
// dropped is drawn again in ~5 ms. Every map ever passed used to stay, ~100 MB after a long walk, 2026-11-08)
const MAP_BG_KEEP = 10, MAP_BG_USED = new Map();
const mapBg = key => {
  MAP_BG_USED.delete(key); MAP_BG_USED.set(key, 1);
  if (MAP_BG_USED.size > MAP_BG_KEEP) { const old = MAP_BG_USED.keys().next().value; MAP_BG_USED.delete(old); delete MAP_BG[old]; }
  if (MAP_BG[key]) return MAP_BG[key]; const c = renderMapBg(MAPS[key], key !== 'arena2', mapSoft(key)); if (waterRef() && (!map088(MAPS[key]) || BANK088.art)) MAP_BG[key] = c; return c;
};   // (overworld maps: tiles only, see paintOverworld)   // (never cache before the tiles are ready)
// a map drawn into the chunks that are painted on the CPU (chunkNeedsPixels) is kept on the CPU too (renderMapBg soft)
const MAP_SOFT = {}; let MAP_SOFT_OW = null;
function mapSoft(key) {
  // (LAG REPORT 4UX4EW, 2026-12-26: on a phone whose graphics chip is behind, every draw-out of a map on the graphics card waited for it,
  // up to 141 ms. Once that is seen (BG_JOB.cpu) the lands' maps are drawn by the processor, as the Verdant Fields' are: the same pixels)
  if (BG_JOB.cpu) { if (!MAP_SOFT_OW) { MAP_SOFT_OW = new Set(); for (const r of REGIONS) for (const q of [r, ...(r.subs || [])]) MAP_SOFT_OW.add(q.map); } if (MAP_SOFT_OW.has(key)) return true; }
  if (key in MAP_SOFT) return MAP_SOFT[key];
  // (not before z2tint.js has loaded)
  if (typeof Z2TINT === 'undefined') return false;
  let soft = false;
  for (const r of REGIONS) for (const q of [r, ...(r.subs || [])]) {
    if (q.map !== key || soft) continue;
    const x0 = Math.floor(Math.min(r.ox, q.ox) * T / BG_CHUNK) * BG_CHUNK, x1 = Math.ceil(Math.max(r.ox + r.w, q.ox + q.w) * T / BG_CHUNK) * BG_CHUNK;
    if (chunkNeedsPixels(null, { x: x0, w: x1 - x0 })) soft = true;
  }
  return (MAP_SOFT[key] = soft);
}
function renderOverworldBg() {
  const W = WILDS.w * T, H = WILDS.h * T, chunks = [];
  for (let cx0 = 0; cx0 < W; cx0 += BG_CHUNK) chunks.push({ x: cx0, w: Math.min(BG_CHUNK, W - cx0), c: null, used: 0 });
  return { chunks, width: W, height: H, lazy: true };
}
function chunkCanvas(bg, ch) {
  if (!ch.c) {
    // (tiles not ready yet: painted plain for this frame, and again next frame)
    if (!waterRef() || bank088Wait()) {
      const c = document.createElement('canvas'); c.width = ch.w; c.height = bg.height;
      const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.translate(-ch.x, 0);
      paintOverworld(g, ch.x, ch.x + ch.w, bg.height);
      ch.used = performance.now(); return c;
    }
    // (needed now: its job's steps left, or the whole chunk, in one go; BG_JOB.syncs counts these, BG_JOB.early those not started)
    BG_JOB.syncs++; if (!ch.job) BG_JOB.early++;
    bgJobRun(bg, ch, Infinity);
  }
  ch.used = performance.now();
  return ch.c;
}
// PHONE FRAME WORK (2026-11-28, item 1; the user's phone had idle chunk paints of 58-114 ms, its worst stutters). A chunk is
// painted by a job of small steps (chunkSteps, a generator), run in idle time a slice at a time: BG_JOB.slice ms at most per idle
// call and never past the idle deadline, so no idle call runs long. The steps:
//   1 the maps it shows that are not drawn yet (MAP_BG), a row of tiles a step (renderMapBgSteps), each drawn out (mapFlush);
//   2 the ground, a part at a time (paintOverworldSteps, the same drawing in the same order). A chunk that other files work on
//     pixel by pixel (chunkNeedsPixels: z2tint.js's recolouring and fieldgrass.js's grass, the Verdant Fields) is painted on a CPU
//     canvas (willReadFrequently: its pixels are then read without a read-back from the graphics card, which cost ~25-35 ms a
//     chunk), the work canvas kept for the next chunk (BG_POOL), and drawn out by a one-pixel read in a step of its own; the
//     tilesets and the water tile are drawn there from CPU copies (tilesetSoft); the other chunks on a canvas of the graphics
//     card, as before;
//   3 the pixel passes (chunkPixelSteps, which z2tint.js and fieldgrass.js wrap), a band of rows a step;
//   4 the finished pixels put on a canvas of the graphics card a band of rows a step (so what is drawn each frame is as before).
// Same pixels as before: every chunk of the world hashed before and after, painted both ways. The chunk is used (ch.c) only once
// its job is done. Chunks up to BG_JOB.ahead chunks past the view get jobs, nearest first. A chunk needed on screen before its job
// is done is finished at once (chunkCanvas): the steps left run in one go; one not started is painted the quickest way (J.sync:
// each step in one go, no one-pixel reads).
// (lag: the usual time between frames now. Over struggle ms, lag report QHQ732 2026-12-25, only the ground next to the view is painted
// ahead, and a step that ran long gives the game a quarter second before the next: such a step waited up to 0.5 s on the graphics chip)
const BG_JOB = { cpu: false, lag: 16, struggle: 50, rest: 250, slice: 2.5, ahead: 2, aheadTouch: 3, px: 131072, dl: Infinity, last: null, syncs: 0, early: 0 };
// PHONE FRAME WORK, ROUND 2 (2026-11-29; the user's phone, report PFY67D: 150 idle calls of 20-43 ms, the phone ~10-15x slower
// than this PC at this work). STEPS SIZED BY THE DEVICE (bgTune): each kind of step whose size can be chosen (tiles of a map, the
// ground's parts between two draw-outs, z2tint's bands, the bands put on the graphics card) measures how long it took (bgJobRun
// times every step, the step says what it was: bgTuneMark) and its next size is set from that, so a step takes about BG_TUNE.ms
// on whatever device this is: size = last size x goal / time (at most x1.5 up, x0.5 down a step). A step that must wait on the
// graphics card has a floor no size can go under (the wait itself, ~1 ms here); its goal is then 1.5 x that floor, so it does not
// shrink into many waits for nothing. Never more than fits before the idle deadline (bgTuneSize scales it down to what is left).
// Touch devices start each kind small (touch), others at the old sizes (def). BG_TUNE.log (an array, tests only) keeps
// [kind, size, ms] of each step.
const BG_TUNE = { ms: 2, mark: null, units: 0, log: null, s: {}, kinds: {
  map: { def: 128, touch: 24, min: 4, max: 16384 }, mapS: { def: 64, touch: 16, min: 4, max: 16384 }, mapG: { def: 64, touch: 16, min: 4, max: 16384 },
  po: { def: 4, touch: 1, min: 1, max: 256 }, wf: { def: 1 << 20, touch: 32768, min: 4096, max: 1 << 22 },
  z2r: { def: 1 << 19, touch: 131072, min: 8192, max: 1 << 22 }, z2t: { def: 65536, touch: 8192, min: 2048, max: 1 << 21 }, z2f: { def: 16384, touch: 2048, min: 1024, max: 1 << 21 },
  out: { def: 131072, touch: 16384, min: 4096, max: 1 << 21 } } };
function bgTuneState(kind) {
  let s = BG_TUNE.s[kind];
  if (!s) { const K = BG_TUNE.kinds[kind]; s = BG_TUNE.s[kind] = { n: monCapOn() ? K.touch : K.def, floor: Infinity, ms: 0, steps: 0, worst: 0 }; }
  return s;
}
const bgTuneGoal = s => Math.max(BG_TUNE.ms, s.floor === Infinity ? 0 : s.floor * 1.5);
// the size for the next step of this kind (what is left of the idle slice permitting)
function bgTuneSize(kind) {
  const s = bgTuneState(kind), K = BG_TUNE.kinds[kind], dl = BG_JOB.dl;
  if (dl === Infinity || !s.steps) return s.n;
  const room = dl - performance.now(), goal = bgTuneGoal(s);
  return room >= goal ? s.n : Math.max(K.min, Math.floor(s.n * Math.max(0, room) / goal));
}
// a step says what it was, just before it stops (bgJobRun notes its time)
function bgTuneMark(kind, units) { BG_TUNE.mark = kind; BG_TUNE.units = units; }
function bgTuneNote(kind, units, ms) {
  const s = bgTuneState(kind), K = BG_TUNE.kinds[kind];
  s.steps++; s.ms = ms; if (ms > s.worst) s.worst = ms;
  // (the floor: the quickest step seen, let rise slowly so it follows the device)
  s.floor = Math.min(s.floor === Infinity ? ms : s.floor * 1.02 + 0.002, ms);
  if (BG_TUNE.log) BG_TUNE.log.push([kind, units, +ms.toFixed(3)]);
  const goal = bgTuneGoal(s);
  // (a short last step of a map or a band says little, unless it ran long)
  if (units < s.n * 0.5 && ms <= goal) return;
  // (one long step alone may be the graphics card or the collector, not the size: the size goes down after two long steps in a
  // row, or one over 4 x the goal; at most to a half a time)
  if (ms > goal) { const once = !s.over && ms < goal * 4; s.over = true; if (once) return; } else s.over = false;
  const f = Math.min(1.5, Math.max(0.5, goal / Math.max(ms, 0.01)));
  s.n = Math.max(K.min, Math.min(K.max, Math.round(Math.max(units, 1) * f)));
}
// ROUND 2: while a menu is open the hero stands still (the inventory, the pause menu...): the ground jobs wait, unless a chunk
// near the view (half a screen past either side) is still unpainted
// (LAG REPORT 5ZJ98E, 2026-12-04: the phone's longest idle job, 88 ms, ran with the inventory open. A menu that covers the whole
// screen (BG_MENU_FULL) hides the world, so nothing is painted behind it, not even the ground next to the view)
const BG_MENU_FULL = new Set(['inv', 'invpact', 'fusion', 'custom', 'class', 'title', 'layerscene']);
function bgMenuWait(bg, cam, vw) {
  if (!(window.GAME && GAME.menu) || !bg || !bg.chunks) return false;
  if (BG_MENU_FULL.has(GAME.menu.type) || GAME.scene === 'title') return true;
  const a = cam.x - vw / 2, b = cam.x + vw * 1.5;
  for (const ch of bg.chunks) if (!ch.c && ch.x < b && ch.x + ch.w > a) return false;
  return true;
}
const BG_SOFT = { willReadFrequently: true }, BG_POOL = [];
// does a chunk get pixel passes? (z2tint.js wraps this)
function chunkNeedsPixels(bg, ch) { return false; }
// the pixel passes on a chunk's CPU canvas J.c (J.g its context; J.sync: all at once, no stops); z2tint.js / fieldgrass.js wrap this
function* chunkPixelSteps(bg, ch, J) {}
// the maps paintOverworld draws from for a chunk (mapBg): the regions over it with their side areas, and both banks of a
// crossing over it (the same tests as paintOverworld)
function chunkMapKeys(ch) {
  const X0 = ch.x, X1 = ch.x + ch.w, hit = (a, b) => a * T < X1 && b * T > X0, out = new Set();
  for (const r of REGIONS) if (hit(r.ox, r.ox + r.w)) { out.add(r.map); for (const u of r.subs || []) out.add(u.map); }
  WILDS.bridges.forEach((bd, i) => { const a = REGIONS[i], b = REGIONS[i + 1]; if (bd && a && b && hit(bd.x0, bd.x1 + 1) && a.tileset !== ISLES.ts && b.tileset !== ISLES.ts) { out.add(a.map); out.add(b.map); } });
  return [...out];
}
function* chunkSteps(bg, ch, J) {
  // 1) the maps, a row of tiles a step (and one pixel read, so that row is drawn in the same step)
  for (const key of chunkMapKeys(ch)) {
    if (!MAPS[key] || J.done.has(key)) continue;
    const soft = mapSoft(key), map = MAPS[key], noObjA = key !== 'arena2';
    if (!MAP_BG[key] && !J.sync) {
      // (ROUND 2: the art's CPU copies a map is drawn from, each made in a step of its own)
      const a0 = soft ? mapArt0(map) : null;
      if (a0 instanceof HTMLCanvasElement) {
        if (!TILESET_SOFT.has(a0)) { tilesetSoft(a0); yield; }
        if (mapPlain(map, noObjA) && !TILESET_CLEAN.has(a0)) { tilesetClean(a0); yield; }
      }
      let P = MAP_PRE.get(map);
      if (!P || P.soft !== soft || P.noObjA !== noObjA) MAP_PRE.set(map, P = { gen: renderMapBgSteps(map, noObjA, soft, true), noObjA, soft, c: null });
      while (!P.c) { const r = P.gen.next(); if (r.done) { P.c = r.value; break; } yield; }
    }
    // (through mapBg and renderMapBg's wrappers, which take the map drawn here; one drawn some other way, in one go, is drawn out
    // here, in a step of its own)
    const M = mapBg(key);
    J.done.add(key);
    if (!J.sync) { yield; if (M) { mapFlush(M.getContext('2d')); yield; } }
  }
  while (MAP_PRE.size > 6) MAP_PRE.delete(MAP_PRE.keys().next().value);
  // 2) the ground, a part a step (paintOverworldSteps; a CPU canvas only records the drawing: it is drawn out by the one-pixel read
  //    after it, in a step of its own). On
  //    the CPU the tilesets and the water tile are drawn from their CPU copies (tilesetSoft), each made once, in a step of its own,
  //    on a work canvas kept for the next chunk (BG_POOL: a CPU canvas is slow to read the first time, ~10-15 ms)
  const H = bg.height, soft = chunkNeedsPixels(bg, ch);
  if (soft) {
    const art = [];
    for (const r of REGIONS) {
      if (!(r.ox * T < ch.x + ch.w + 4 * T && (r.ox + r.w) * T > ch.x - 4 * T)) continue;
      for (const q of [r, ...(r.subs || [])]) { const ts = tilesetImg(q.tileset); if (ts instanceof HTMLCanvasElement) art.push(ts); }
    }
    const W = waterRef(); if (W) art.push(W.tile);
    for (const a of art) if (!TILESET_SOFT.has(a)) { tilesetSoft(a); if (!J.sync) yield; }
  }
  let c = null;
  if (soft) { c = BG_POOL.find(q => !q.busy && q.width === ch.w && q.height === H) || null; if (!c && BG_POOL.length < 3) { c = document.createElement('canvas'); c.width = ch.w; c.height = H; BG_POOL.push(c); } }
  if (!c) { c = document.createElement('canvas'); c.width = ch.w; c.height = H; }
  c.busy = true; J.pool = c;
  const g = c.getContext('2d', soft ? BG_SOFT : undefined);
  // (ROUND 2: a new CPU work canvas first draws the water tile's CPU copy once and is read, in a step of its own, so it is tied to
  // the graphics card from the start, as every work canvas was before: the maps it now draws can be plain CPU canvases (tilesetClean),
  // and a fresh canvas that met those first drew the trails' and bridges' soft edges a shade different (chunk hashes); ctxFresh then
  // clears it)
  // (LAG REPORT HF5FUT, 2026-12-03: no longer tied to the graphics card first (the water tile drawn and read once): that tie made
  // every later read of the canvas wait on the graphics card; every work canvas now stays on the CPU from the start)
  // (a canvas used before starts afresh: cleared, and every drawing setting back to its default, as a new canvas has them)
  ctxFresh(g, c);
  g.imageSmoothingEnabled = false;
  if (soft) g.drawImage = softDrawImage;
  J.c = c; J.g = g;
  g.save(); g.translate(-ch.x, 0);
  // (ROUND 2: on the CPU work canvas the ground is drawn out every few parts (a one-pixel read, bgTune 'po'), so no single read at
  // the end draws the whole chunk: that read was 3-5 ms here, 40-75 ms on the phone)
  const fl = soft && !J.sync ? () => g.getImageData(0, 0, 1, 1) : null;
  try { if (J.sync) paintOverworld(g, ch.x, ch.x + ch.w, H); else { yield* paintOverworldSteps(g, ch.x, ch.x + ch.w, H, fl); paintOverworldAfter(g, ch.x, ch.x + ch.w, H); } } finally { g.restore(); }
  if (!soft) { c.busy = false; return c; }
  if (!J.sync) { yield; g.getImageData(0, 0, 1, 1); bgTuneMark('po', 1); yield; }
  // 3) the pixel passes
  yield* chunkPixelSteps(bg, ch, J);
  // 4) onto a canvas of the graphics card (what is drawn each frame, as before), a band of rows a step: the pixels a pass kept
  //    when it covers the whole chunk (the Verdant Fields), else read back from the CPU canvas
  const out = document.createElement('canvas'); out.width = ch.w; out.height = H;
  const o = out.getContext('2d'); o.imageSmoothingEnabled = false;
  const L = (J.px || []).find(q => q.x0 === ch.x && q.w === ch.w && q.H === H && q.d);
  // (ROUND 2: the band's size from bgTune 'out')
  for (let y = 0, rows = 0; y < H; y += rows) {
    rows = J.sync ? H : Math.max(1, Math.floor(bgTuneSize('out') / ch.w));
    const h = Math.min(rows, H - y);
    if (L) o.putImageData(new ImageData(new Uint8ClampedArray(L.d.buffer, L.d.byteOffset + y * ch.w * 4, h * ch.w * 4), ch.w, h), 0, y);
    else o.putImageData(g.getImageData(0, y, ch.w, h), 0, y);
    if (!J.sync && y + h < H) { bgTuneMark('out', h * ch.w); yield; }
  }
  c.busy = false;
  return out;
}
// a used canvas's context as a new one: every saved state let go (and so every clip), all settings at their defaults, cleared
// (g.reset() would do it too, but it frees and remakes the canvas's memory, which is what the pool is there to keep)
const CTX_DEFAULTS = { globalAlpha: 1, globalCompositeOperation: 'source-over', filter: 'none', fillStyle: '#000000', strokeStyle: '#000000',
  lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', miterLimit: 10, lineDashOffset: 0, shadowBlur: 0, shadowColor: 'rgba(0, 0, 0, 0)',
  shadowOffsetX: 0, shadowOffsetY: 0, font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic', direction: 'inherit',
  imageSmoothingEnabled: true, imageSmoothingQuality: 'low' };
function ctxFresh(g, c) {
  for (let i = 0; i < 64; i++) g.restore();
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (const k in CTX_DEFAULTS) if (k in g) g[k] = CTX_DEFAULTS[k];
  if (g.setLineDash) g.setLineDash([]);
  g.clearRect(0, 0, c.width, c.height);
}
// runs a chunk's job (made if need be) for up to `budget` ms (Infinity: to the end); true once the chunk is painted (ch.c). The
// next step is not started when one as long as the last would not fit in what is left. Each step runs inside PMEMO.asWorld, as
// drawWorld paints (PERFORMANCE = Fast: no filters).
function bgJobRun(bg, ch, budget) {
  const sync = budget === Infinity;
  let J = ch.job;
  if (!J || J.bg !== bg) J = ch.job = { bg, gen: null, sync: false, c: null, g: null, done: new Set(), step: 0, ms: 0, n: 0 };
  // (needed at once and not started yet: done the quickest way)
  if (sync && !J.gen) J.sync = true;
  if (!J.gen) J.gen = chunkSteps(bg, ch, J);
  const t0 = performance.now(), dl = BG_JOB.dl = sync ? Infinity : t0 + budget;
  let r = null;
  const step = () => { r = J.gen.next(); };
  try {
    for (;;) {
      BG_TUNE.mark = null;
      const ts = performance.now();
      if (typeof PMEMO !== 'undefined' && PMEMO.asWorld) PMEMO.asWorld(step); else step();
      const te = performance.now(); J.step = te - ts; J.n++;
      // (ROUND 2: the step's time sets the next size of its kind, bgTune; in one go nothing is measured)
      if (BG_TUNE.mark && !sync) bgTuneNote(BG_TUNE.mark, BG_TUNE.units, J.step);
      if (r.done || (!sync && te + Math.min(J.step, budget * 0.6) > dl)) break;
    }
  } catch (e) { if (J.pool) J.pool.busy = false; ch.job = null; BG_JOB.dl = Infinity; if (sync) throw e; return false; }
  BG_JOB.dl = Infinity; J.ms += performance.now() - t0;
  if (!r.done) return false;
  ch.c = r.value; ch.job = null; ch.used = performance.now();
  BG_JOB.last = { x: ch.x, ms: +J.ms.toFixed(2), steps: J.n, sync };
  return true;
}
// paint ahead in idle time (nearest first), and forget chunks nobody has looked at for a while
// B14 (2026-11-27): the chunks just out of view are painted in idle time (requestIdleCallback), so walking frames don't stall on
// painting and tinting them (on a busy phone the call still comes within 400 ms, between frames). Without requestIdleCallback the
// next one is painted in a frame, as before; a chunk that comes into view unpainted is still painted at once by drawWorld.
// PHONE FRAME WORK (2026-11-28): up to BG_JOB.ahead chunks past the view, one slice of jobs per idle call (bgJobRun above);
// BG_IDLE.ms keeps the last idle calls' times (tests).
const BG_IDLE = { bg: null, cam: { x: 0 }, vw: 0, id: 0, ms: [] };
function bgIdleNext(bg, cam, vw) {
  // (ROUND 2: a chunk takes longer on a phone, so a touch device starts its jobs a chunk further ahead: BG_JOB.aheadTouch)
  let best = null, bd = Infinity; const mid = cam.x + vw / 2, far = BG_CHUNK * (BG_JOB.lag > BG_JOB.struggle ? 1 : monCapOn() ? BG_JOB.aheadTouch : BG_JOB.ahead);
  for (const ch of bg.chunks) if (!ch.c && ch.x < cam.x + vw + far && ch.x + ch.w > cam.x - far) { const d = Math.abs(ch.x + ch.w / 2 - mid); if (d < bd) { bd = d; best = ch; } }
  return best;
}
function bgIdlePaint(dl) {
  const Q = BG_IDLE; Q.id = 0;
  const bg = Q.bg; if (!bg || !waterRef() || bank088Wait()) return;
  // (LAG REPORT HF5FUT, 2026-12-03: only the ground of the world on screen is painted ahead. In a rift, the arena, a house, the hub
  // or a menu over another world, these jobs went on painting the Wilds chunks left behind, 25 idle jobs a second; on the phone
  // 95-110 ms each. bgShown: drawWorld's tendChunks stamps the ground it draws, and asks again once it is drawn)
  if (!bgShown(bg)) { Q.stale = (Q.stale || 0) + 1; return; }
  // (ROUND 2: in a menu the jobs wait (bgMenuWait); drawWorld's tendChunks asks again once it is closed)
  if (bgMenuWait(bg, Q.cam, Q.vw)) { Q.waits = (Q.waits || 0) + 1; return; }
  const t0 = performance.now(), left = dl && !dl.didTimeout ? dl.timeRemaining() - 0.5 : BG_JOB.slice, budget = Math.min(BG_JOB.slice, left);
  if (budget < 1) { bgIdleAsk(); return; }
  // (one slice; a chunk finished early leaves the rest of the slice to the next one)
  for (let k = 0; k < 4; k++) {
    const ch = bgIdleNext(bg, Q.cam, Q.vw); if (!ch) break;
    const rest = budget - (performance.now() - t0); if (rest < 0.5) break;
    try { if (!bgJobRun(bg, ch, rest)) break; } catch (e) { ch.job = null; break; }
  }
  if (Q.ms.length > 200) Q.ms.length = 0;
  const took = performance.now() - t0;
  Q.ms.push(took);
  if (!bgIdleNext(bg, Q.cam, Q.vw)) return;
  // (LAG REPORT HF5FUT, 2026-12-03: a call that ran long (a step that could not be cut smaller) is followed by a frame before the
  // next one is asked for, so two long steps never run back to back between two frames)
  if (took > BG_JOB.slice * 2.4 && BG_JOB.lag > BG_JOB.struggle) { Q.id = -1; Q.held = (Q.held || 0) + 1; setTimeout(() => { if (Q.id === -1) Q.id = 0; bgIdleAsk(); }, BG_JOB.rest); return; }
  if (took > BG_JOB.slice * 2.4) { Q.id = -1; Q.held = (Q.held || 0) + 1; requestAnimationFrame(() => { if (Q.id === -1) Q.id = 0; bgIdleAsk(); }); return; }
  bgIdleAsk();
}
function bgIdleAsk() { if (!BG_IDLE.id) BG_IDLE.id = requestIdleCallback(bgIdlePaint, { timeout: 400 }); }
// is this ground being drawn now? (drawWorld's tendChunks stamps it each frame; 400 ms leaves room for a slow frame or two)
const bgShown = bg => !!bg && performance.now() - (bg.tendAt || 0) < 400;
function tendChunks(bg, cam, vw) {
  const now = performance.now(), gap = now - (bg.tendAt || 0);
  if (gap > 0 && gap < 1500) { BG_JOB.lag += (gap - BG_JOB.lag) * 0.1; if (BG_JOB.lag > BG_JOB.struggle) BG_JOB.cpu = true; }
  bg.tendAt = now;
  const ahead = bgIdleNext(bg, cam, vw);
  if (ahead) {
    if (typeof requestIdleCallback === 'function') { const Q = BG_IDLE; Q.bg = bg; Q.cam.x = cam.x; Q.vw = vw; bgIdleAsk(); }
    else chunkCanvas(bg, ahead);
  }
  for (const ch of bg.chunks) {
    if (ch.c && now - ch.used > 8000 && (ch.x > cam.x + vw + BG_KEEP || ch.x + ch.w < cam.x - BG_KEEP)) ch.c = ch.sh = null;
    // (a job left behind far away is dropped)
    if (ch.job && (ch.x > cam.x + vw + BG_KEEP || ch.x + ch.w < cam.x - BG_KEEP)) { if (ch.job.pool) ch.job.pool.busy = false; ch.job = null; }
  }
}
// LAVA: the Ember lands' rivers and the gaps round their maps are the game's own lava (tiles_8, the plain tile of its lava pools).
// Their maps end in rows of solid bare floor, which looked like ground you could walk on; those become lava too. Stone bridges
// are darkened to sit in the scorched land.
const LAVA_TILE = 101, LAVA_STONE = 'brightness(0.62) sepia(0.35)';
let lavaCell = null;
function lavaPattern(g) {
  if (!lavaCell) { const ts = tilesetImg(8), t = LAVA_TILE, c = document.createElement('canvas'); c.width = c.height = T; c.getContext('2d').drawImage(ts, (t % 16) * T, Math.floor(t / 16) * T, T, T, 0, 0, T, T); lavaCell = c; }
  return g.createPattern(lavaCell, 'repeat');
}
// the solid bare tiles reached from the map's edge (a rock in the middle of the floor stays as it is), with a burnt rim
function lavaEdge(g, q) {
  const M = MAPS[q.map], W = M.w, H = M.h, bare = i => M.solid[i] && !(M.overlay[i] & 0xff), on = new Uint8Array(W * H), todo = [];
  const add = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x; if (!on[i] && bare(i)) { on[i] = 1; todo.push(i); } };
  for (let x = 0; x < W; x++) { add(x, 0); add(x, H - 1); } for (let y = 0; y < H; y++) { add(0, y); add(W - 1, y); }
  while (todo.length) { const i = todo.pop(), x = i % W, y = (i - x) / W; add(x + 1, y); add(x - 1, y); add(x, y + 1); add(x, y - 1); }
  const ox = q.ox * T, oy = q.oy * T; g.fillStyle = lavaPattern(g);
  for (let i = 0; i < W * H; i++) if (on[i]) g.fillRect(ox + (i % W) * T, oy + Math.floor(i / W) * T, T, T);
  const open = (x, y) => x >= 0 && y >= 0 && x < W && y < H && !on[y * W + x];
  for (const [w0, col] of [[3, 'rgba(18,8,6,0.8)'], [1, 'rgba(255,170,70,0.55)']]) { g.fillStyle = col;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!on[y * W + x]) continue; const px = ox + x * T, py = oy + y * T, d = w0 === 3 ? 0 : 3;
      if (open(x, y - 1)) g.fillRect(px, py + d, T, w0); if (open(x, y + 1)) g.fillRect(px, py + T - d - w0, T, w0); if (open(x - 1, y)) g.fillRect(px + d, py, w0, T); if (open(x + 1, y)) g.fillRect(px + T - d - w0, py, w0, T); }
  }
}
// PHONE FRAME WORK (2026-11-28): the painting as steps (paintOverworldSteps, a generator: it stops between the parts and between
// regions once PO_STEP ms have gone by), so a chunk's job can paint it a slice at a time; paintOverworld runs it in one go. The
// same drawing in the same order. paintOverworldAfter runs after it (towngates.js adds its town blends there).
const PO_STEP = 1.5;
function paintOverworld(g, X0, X1, H) {
  const G = paintOverworldSteps(g, X0, X1, H); while (!G.next().done);
  paintOverworldAfter(g, X0, X1, H);
}
function paintOverworldAfter(g, X0, X1, H) {}
function* paintOverworldSteps(g, X0, X1, H, fl = null) {
  let ty = performance.now();
  // (ROUND 2, fl: the chunk job's draw-out (a one-pixel read). Given, a stop comes after every bgTune 'po' parts that drew
  // something here (a region near this chunk, a crossing, a river), each drawn out first; else after PO_STEP ms as before)
  let u = 0, lim = fl ? bgTuneSize('po') : 0;
  const due = (w = true) => fl ? w && ++u >= lim : performance.now() - ty > PO_STEP;
  const cut = () => { if (fl) { fl(); bgTuneMark('po', u); u = 0; } };
  const rest = () => { ty = performance.now(); if (fl) lim = bgTuneSize('po'); };
  const near = r => r.ox * T < X1 + 4 * T && (r.ox + r.w) * T > X0 - 4 * T;
  const hit = (a, b) => a * T < X1 && b * T > X0;   // tile columns [a, b) overlap this chunk?
  g.fillStyle = '#0b120e'; g.fillRect(X0, 0, X1 - X0, H);
  // (LAG REPORT YUF3UZ, 2026-11-30: the open water under a region, filled in one go, was the longest step a chunk's job had left:
  // 6-14 ms on this PC for one full-height strip, many times that on the user's phone. In a job (fl) it is filled a band of rows
  // a step (bgTune 'wf'), each drawn out; the same pattern at the same place, so the same pixels. Painted in one go, as before.)
  const fillRows = function* (x, w, h) {
    if (!fl || w <= 0) { g.fillRect(x, 0, w, h); return; }
    for (let y = 0, rows = 0; y < h; y += rows) {
      rows = Math.max(1, Math.floor(bgTuneSize('wf') / w));
      const n = Math.min(rows, h - y);
      g.fillRect(x, y, w, n); fl(); bgTuneMark('wf', n * w); yield;
    }
    rest();
  };
  // 1) the empty space around the maps is open water (the same Zenonia 2 water as everywhere); lava lands stand in
  //    the game's own lava instead
  const s1 = function* (r, i) {
    const z2n = j => REGIONS[j] && (MAPS[REGIONS[j].map] || {}).z2field && !WILDS.bridges[Math.min(i, j)];   // (beside a whole Zenonia 2 map the water stops at this map's edge: the gap stays dark)
    // (next to a cloud island the whole gap is the island's sky: half sky, half water read as a stripe, 2026-11-20 the user: "bad transition")
    const isle = j => REGIONS[j] && REGIONS[j].tileset === ISLES.ts && r.tileset !== ISLES.ts;
    const x0 = i === 0 ? 0 : r.ox - (z2n(i - 1) || isle(i - 1) ? 0 : 2), x1 = i === REGIONS.length - 1 ? WILDS.w : r.ox + r.w + (z2n(i + 1) || isle(i + 1) ? 0 : 2);
    const xi0 = r.tileset === ISLES.ts && REGIONS[i - 1] && REGIONS[i - 1].tileset !== ISLES.ts ? REGIONS[i - 1].ox + REGIONS[i - 1].w : null, xi1 = r.tileset === ISLES.ts && REGIONS[i + 1] && REGIONS[i + 1].tileset !== ISLES.ts ? REGIONS[i + 1].ox : null;
    if (xi0 != null || xi1 != null) { const c0 = Math.max(xi0 ?? x0, Math.floor(X0 / T)), c1 = Math.min(xi1 ?? x1, Math.ceil(X1 / T)); if (c1 > c0) g.clearRect(c0 * T, 0, (c1 - c0) * T, H); }
    if (!hit(x0, x1)) return;
    const a = Math.max(x0, Math.floor(X0 / T)), b = Math.min(x1, Math.ceil(X1 / T));
    if (typeof z2Surround === 'function' && (MAPS[r.map] || {}).z2field && z2Surround(g, r, a, b)) return;   // (a whole Zenonia 2 map: its own border ground all round, z2links.js)
    if (r.tileset === ISLES.ts) { g.clearRect(a * T, 0, (b - a) * T, H); return; }   // (cut open, base and all: the sky below shows through)
    if (!LAVA_TS.has(r.tileset)) { g.fillStyle = waterPattern(g); yield* fillRows(a * T, (b - a) * T, WILDS.h * T); return; }
    g.fillStyle = lavaPattern(g); yield* fillRows(a * T, (b - a) * T, WILDS.h * T);
  };
  for (let i = 0; i < REGIONS.length; i++) { yield* s1(REGIONS[i], i); if (due(near(REGIONS[i]))) { cut(); yield; rest(); } }
  if (!fl) { yield; ty = performance.now(); }
  // 2) the maps themselves, and any smaller map stacked above or below one (with the path that joins them)
  const s2 = (r, i) => {
    if (!hit(r.ox, r.ox + r.w)) return;
    g.drawImage(mapBg(r.map), r.ox * T, r.oy * T);
    for (const u of r.subs || []) g.drawImage(mapBg(u.map), u.ox * T, u.oy * T);
    if (LAVA_TS.has(r.tileset)) for (const q of [r, ...(r.subs || [])]) lavaEdge(g, q);
    // every map is an island in the open water: a lake shore along its top and bottom edges (the river banks are
    // its sides). Hearthvale's south edge is its own lake, so it has no shore there. Lava lands keep a plain edge.
    if (typeof z2ExitPaths === 'function' && (MAPS[r.map] || {}).z2field) z2ExitPaths(g, r);   // (its exits run on past its edge)
    if (!LAVA_TS.has(r.tileset) && r.tileset !== ISLES.ts && !(MAPS[r.map] || {}).z2field) for (const q of [r, ...(r.subs || [])]) {
      mapShore(g, q, 'top');
      if (i !== REGIONS.length - 1 || q !== r) mapShore(g, q, 'bottom');
      if (q !== r) { mapShore(g, q, 'left'); mapShore(g, q, 'right'); }   // a stacked map stands in open water all round
      else { if (i === 0) mapShore(g, q, 'left'); if (i === REGIONS.length - 1) mapShore(g, q, 'right'); }
    }
    const laid = typeof sidePathPaint === 'function' && sidePathPaint(g, r, X0, X1);   // (the whole way from the road, in the land's own road tiles: sidepaths.js)
    for (const u of r.subs || []) if (u.path && u.path.length) {   // the way to a side area: a worn trail through the carved
      const xs = u.path.map(q => q[0]), x0 = Math.min(...xs) * T, w = (Math.max(...xs) - Math.min(...xs) + 1) * T;   // tiles on land,
      const inMap = (R, y) => y >= R.oy && y < R.oy + R.h;                                                              // a stone bridge
      const rows = [...new Set(u.path.map(q => q[1]))].sort((a, b) => a - b), wet = rows.filter(y => !inMap(r, y) && !inMap(u, y));   // over the water
      for (const R of [r, u]) {   // the trail on each bank (grass lands only: elsewhere the map's own floor shows)
        const ry = rows.filter(y => inMap(R, y)); if (laid || !ry.length || R.tileset !== 1) continue;
        vTrail(g, x0, Math.min(...ry) * T, w, (Math.max(...ry) - Math.min(...ry) + 1) * T, wet.length && Math.min(...ry) > wet[0] ? 'top' : 'bottom');
      }
      if (r.tileset === ISLES.ts) {   // over the whole way up: the islands' gaps leave sky inside the maps as well
        const land = y => inMap(r, y) || inMap(u, y);   // (on the maps the path is part of the island, skyJoin)
        if (rows.length && cloudBridgeNS(g, x0, rows[0] * T, w, (rows[rows.length - 1] - rows[0] + 1) * T, land)) continue;
      }
      if (wet.length) { if (LAVA_TS.has(r.tileset)) g.filter = LAVA_STONE; stoneBridgeNS(g, x0, wet[0] * T - 6, w, wet.length * T + 12); g.filter = 'none'; }
    }
  };
  for (let i = 0; i < REGIONS.length; i++) { s2(REGIONS[i], i); if (due(near(REGIONS[i]))) { cut(); yield; rest(); } }
  if (!fl) { yield; ty = performance.now(); }
  // 2a) the lake shore along Hearthvale's south edge, in Zenonia 2's lake colours (as the river banks)
  const town = REGIONS[REGIONS.length - 1];
  if (hit(town.ox, town.ox + town.w)) {
    const sx = town.ox * T, sw = town.w * T, sy = (town.oy + VILLAGE.lakeY) * T;
    edgeShore(g, sx, sw, sy, 1);
  }
  // 2b) where a crossing has to pass through a map's edge (trees, cliffs), lay a ground path made of that map's
  //     own walkable tiles, copied from where the path starts, so the bridge only ever spans the river
  const s3 = (bd, i) => {
    const a = REGIONS[i], b = REGIONS[i + 1]; if (!bd || !a || !b || !hit(bd.x0, bd.x1 + 1)) return;
    if (a.tileset === ISLES.ts || b.tileset === ISLES.ts) return;   // (the cloud islands take the crossing into their own shape, skyJoin: no floor copied over it and no shade lines)
    const S = riverShape(i);   // only the bit of wall (if any) left between the walkway and the water
    const gs = bankL(S, bd) / T, ge = bankR(S, bd) / T - 1, rows = bridgeRows(bd);
    const trail = (x) => drawRoad(g, x * T, bd.y * T, rows);
    const copy = (src, R, sx, x) => {
      // (the green lands used to get a worn sandy trail here: a hard-edged sand block at every bridge end, 2026-11-13 the user: "bad tile
      // placement"; now they take their own grass like the other lands)
      const { t, ts } = floorArt(R);   // other lands: the map's own most common floor tile (map 088's grass in the first two, GROUND088)
      if (t == null || !ts) return;
      for (let r = 0; r < rows; r++) g.drawImage(ts, (t % 16) * T, Math.floor(t / 16) * T, T, T, x * T, (bd.y + r) * T, T, T);
    };
    // the path runs from the bank to the first walkable ground (no further: a trail ending in open grass looked
    // pasted on). Around the landing, painted obstacles on walkable cells (rocks, stumps: they had no collision)
    // are cleared; green grass detail stays, so no pale patch appears.
    const bare = (R, tx0, tx1) => { const M = MAPS[R.map], ts = tilesetImg(R.tileset); if (!ts) return;
      for (let ty = bd.y - 2; ty <= bd.y + rows + 1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
        const lx = tx - R.ox, ly = ty - R.oy; if (lx < 0 || ly < 0 || lx >= M.w || ly >= M.h) continue;
        const i = ly * M.w + lx, o = (M.overlay[i] & 0xff) - 1; if (M.solid[i] || o < 0 || !obstacleTile(R.tileset, o)) continue;
        const C = cellArt(R, M, i); if (C.t >= 0 && C.ts) g.drawImage(C.ts, (C.t % 16) * T, Math.floor(C.t / 16) * T, T, T, tx * T, ty * T, T, T);
      } };
    bare(a, bd.x0 - 4, a.ox + a.w - 1); bare(b, b.ox, bd.x1 + 4);
    // terrace lips (walkable ground drawn with a strip of cliff) on the landing rows, from the bank inward: the
    // path would seem to run through a cliff, so they become the map's plain floor up to the first clean tile
    const lips = (R, edge, step) => { const M = MAPS[R.map], ts = tilesetImg(R.tileset), t0 = groundTile(R.map); if (!ts || t0 == null) return;
      for (const ty of bridgeRowList(bd)) for (let k = 0, lx = edge; k < 6; k++, lx += step) {
        const ly = ty - R.oy; if (lx < 0 || ly < 0 || lx >= M.w || ly >= M.h) break;
        // (a cell already of the plain floor is clean: the desert's dune tile read as a cliff strip, and repainting it wiped Mirage Springs' paved road by the bridge, 2026-11-20)
        const i = ly * M.w + lx, t = (M.ground[i] & 0xff) - 1; if (M.solid[i] || t === t0 || !cliffTile(R.tileset, t)) break;
        const F = floorArt(R); g.drawImage(F.ts, (F.t % 16) * T, Math.floor(F.t / 16) * T, T, T, (R.ox + lx) * T, ty * T, T, T);
      } };
    lips(a, a.w - 1, -1); lips(b, 0, 1);
    for (let x = bd.x0 + 1; x < gs; x++) copy(mapBg(a.map), a, bd.x0, x);
    for (let x = ge + 1; x < bd.x1; x++) copy(mapBg(b.map), b, bd.x1, x);
    g.fillStyle = 'rgba(0,0,0,0.22)';
    if (gs > bd.x0 + 1) { g.fillRect((bd.x0 + 1) * T, bd.y * T - 2, (gs - bd.x0 - 1) * T, 2); g.fillRect((bd.x0 + 1) * T, (bd.y + rows) * T, (gs - bd.x0 - 1) * T, 2); }
    if (bd.x1 > ge + 1) { g.fillRect((ge + 1) * T, bd.y * T - 2, (bd.x1 - ge - 1) * T, 2); g.fillRect((ge + 1) * T, (bd.y + rows) * T, (bd.x1 - ge - 1) * T, 2); }
  };
  for (let i = 0; i < WILDS.bridges.length; i++) { s3(WILDS.bridges[i], i); if (due(!!WILDS.bridges[i] && hit(WILDS.bridges[i].x0, WILDS.bridges[i].x1 + 1))) { cut(); yield; rest(); } }
  if (!fl) { yield; ty = performance.now(); }
  // 3) rivers in the gaps between maps: the tileset's own water tiles in the green lands, coloured flow elsewhere
  for (let i = 0; i + 1 < REGIONS.length; i++) {
    if (!WILDS.bridges[i] && ((MAPS[REGIONS[i].map] || {}).z2field || (MAPS[REGIONS[i + 1].map] || {}).z2field)) continue;   // (no river between whole Zenonia 2 maps: they join by their exits)
    const S = riverShape(i);
    if (S.x0 > X1 || S.x1 < X0) continue;
    paintRiver(g, i, 0, H);
    if (due()) { cut(); yield; rest(); }
  }
  if (!fl) { yield; ty = performance.now(); }
  // 3b) the maps' big painted objects go on after the rivers, so a tree at a map's edge hangs over the water instead of
  //     being cut off along the edge
  const sObj = r => { if (!hit(r.ox - 4, r.ox + r.w + 4)) return; drawObjA(g, MAPS[r.map], r.ox * T, r.oy * T); for (const u of r.subs || []) drawObjA(g, MAPS[u.map], u.ox * T, u.oy * T); };
  for (let i = 0; i < REGIONS.length; i++) { sObj(REGIONS[i]); if (due(near(REGIONS[i]))) { cut(); yield; rest(); } }
  if (!fl) { yield; ty = performance.now(); }
  // 4) zone mood tints over each region's column
  const s4 = (r, i) => {
    const tint = r.zone >= 0 && ZONES[r.zone].tint;
    // across the river to each neighbour the tint fades out (it used to stop in a straight line down the middle of the water, two blues
    // side by side, 2026-11-20 the user: "bad placement"); the neighbour's fades in over the same water
    const pv = REGIONS[i - 1], nx = REGIONS[i + 1], g0 = pv ? Math.min(r.ox, pv.ox + pv.w) : 0, g1 = nx ? Math.max(r.ox + r.w, nx.ox) : WILDS.w;
    const x0 = i === 0 ? 0 : g0, x1 = i === REGIONS.length - 1 ? WILDS.w : g1;
    if (!tint || !hit(x0, x1)) return;
    g.save(); g.globalCompositeOperation = 'multiply';
    g.fillStyle = tint; g.fillRect(r.ox * T, 0, r.w * T, H);
    const fade = (a, b) => { if (b <= a) return; const gr = g.createLinearGradient(a * T, 0, b * T, 0), inL = a < r.ox; gr.addColorStop(inL ? 1 : 0, tint); gr.addColorStop(inL ? 0 : 1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(a * T, 0, (b - a) * T, H); };
    // (no fade into a gap beside a cloud island: that gap is cut-away sky, and a multiply over its empty pixels left a grey film, 2026-11-20 "bad transition")
    const skyBy = q => q && (q.tileset === ISLES.ts || r.tileset === ISLES.ts);
    // (between two lands of the SAME tint the water takes it whole: each fading out over it left the river's banks half-tinted, a
    // lighter strip down both edges in Twilight Grove, 2026-12-04 the user: "isnt blending it on the edges of the river". The land
    // on the left fills the gap; the one on the right leaves it)
    const same = q => q && !skyBy(q) && q.zone >= 0 && ZONES[q.zone].tint === tint;
    if (i === 0) g.fillRect(0, 0, r.ox * T, H); else if (same(pv)) {} else if (!skyBy(pv)) fade(x0, r.ox);
    if (i === REGIONS.length - 1) { g.fillStyle = tint; g.fillRect((r.ox + r.w) * T, 0, (WILDS.w - r.ox - r.w) * T, H); }
    else if (same(nx)) { g.fillStyle = tint; g.fillRect((r.ox + r.w) * T, 0, (x1 - r.ox - r.w) * T, H); }
    else if (!skyBy(nx)) fade(r.ox + r.w, x1);
    g.restore();
  };
  for (let i = 0; i < REGIONS.length; i++) { s4(REGIONS[i], i); if (due(near(REGIONS[i]))) { cut(); yield; rest(); } }
  if (!fl) { yield; ty = performance.now(); }
}
let OVERWORLD_BG = null;
// only grass lands get the lime bank: the Frozen Abyss and Frostmere share a green land's tileset
const greenLand = r => !r || ((r.tileset === 1 || r.tileset === 201) && r.zone !== 3 && r.town !== 4);
// A straight lake shore at height y across [x, x + w): on the land side a lime rim, a pale band and a thin grass line,
// on the water side a dark navy edge, a blue line and a bright foam line (Zenonia 2's lake colours, as the river
// banks). dir +1: the water is below y; -1: above.
const SHORE_BANDS = [[-6, 2, '#ade363'], [-4, 2, '#c6fba5'], [-2, 2, '#52c394'], [0, 2, '#084594'], [2, 1, '#0051ad'], [3, 1, '#5af3ff']];
// water tiles the pixel test misses (tileset 1's 112: the original lake's patterned water; Mossbrook's south edge drew a shoreline across it, 2026-11-20)
const SHORE_WATER = { 1: new Set([112]) };
// a map's lake shore along one side, tile by tile, only where its edge tile is open ground (not trees or cliffs)
function mapShore(g, q, side) {
  const M = WG_MAPS[q.map]; if (!M) return;
  const horiz = side === 'top' || side === 'bottom', n = horiz ? M.w : M.h;
  for (let k = 0; k < n; k++) {
    const tx = horiz ? k : side === 'left' ? 0 : M.w - 1, ty = horiz ? (side === 'top' ? 0 : M.h - 1) : k;
    // the map's own water runs on into the open water: no edge (REF_FLAT_WATER too: the Sun Temple map's flat blue border is not judged water by its pixels, and drew a shoreline across the open sea)
    const i = ty * M.w + tx, gt = (M.ground[i] & 0xff) - 1; if (M.sea && M.sea[i]) continue; if (!(M.overlay[i] & 0xff) && (waterTile(M.tileset, gt) || REF_FLAT_WATER.includes(gt) || (SHORE_WATER[M.tileset] && SHORE_WATER[M.tileset].has(gt)))) continue;
    const waterOnly = (!M.sea && !!M.solid[i]) || !greenLand({ tileset: M.tileset, zone: (regionAt(q.ox * T) || q).zone, town: q.town });   // trees or cliff at the edge, or a land with no grass: just the water's edge, no grassy bank
    if (horiz) edgeShore(g, (q.ox + k) * T, T, (q.oy + (side === 'top' ? 0 : M.h)) * T, side === 'top' ? -1 : 1, waterOnly);
    else edgeShoreV(g, (q.ox + (side === 'left' ? 0 : M.w)) * T, (q.oy + k) * T, T, side === 'left' ? -1 : 1, waterOnly);
  }
}
// the same bands running up and down at x across [y, y + h): dir +1 the water is right of x, -1 left
function edgeShoreV(g, x, y, h, dir, waterOnly) {
  for (const [dx, w, col] of SHORE_BANDS) { if (waterOnly && dx < 0) continue; g.fillStyle = col; g.fillRect(dir > 0 ? x + dx : x - dx - w, y, w, h); }
}
function edgeShore(g, x, w, y, dir, waterOnly) {
  for (const [dy, h, col] of SHORE_BANDS) { if (waterOnly && dy < 0) continue; g.fillStyle = col; g.fillRect(x, dir > 0 ? y + dy : y - dy - h, w, h); }
}
// is a tile (mostly) water? judged by its pixels in the original tileset
const WATER_T = {};
function waterTile(ts, t) {
  if (t < 0) return false; const key = ts + ':' + t; if (key in WATER_T) return WATER_T[key];
  const im = img(D.world.tilesets[ts]); if (!im || !im.complete || !im.naturalWidth) return false;
  // (HF5FUT, 2026-12-03: on the CPU, so the read does not wait on the graphics card)
  const c = document.createElement('canvas'); c.width = T; c.height = T; const cg = c.getContext('2d', { willReadFrequently: true });
  cg.drawImage(im, (t % 16) * T, Math.floor(t / 16) * T, T, T, 0, 0, T, T);
  const d = cg.getImageData(0, 0, T, T).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (isWaterPx(d[i], d[i + 1], d[i + 2])) n++;
  return (WATER_T[key] = n > T * T * 0.6);
}
// does a ground tile show a strip of cliff (brown or purple rock: red above green) over a fair part of it?
const CLIFF_T = {};
function cliffTile(ts, t) {
  if (t < 0) return false; const key = ts + ':' + t; if (key in CLIFF_T) return CLIFF_T[key];
  const im = img(D.world.tilesets[ts]); if (!im || !im.complete || !im.naturalWidth) return false;
  // (HF5FUT, 2026-12-03: on the CPU, so the read does not wait on the graphics card)
  const c = document.createElement('canvas'); c.width = T; c.height = T; const cg = c.getContext('2d', { willReadFrequently: true });
  cg.drawImage(im, (t % 16) * T, Math.floor(t / 16) * T, T, T, 0, 0, T, T);
  const d = cg.getImageData(0, 0, T, T).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128 && d[i] > d[i + 1] + 10) n++;
  return (CLIFF_T[key] = n > 40);
}
// is an overlay tile an obstacle-looking thing (rock, stump, post) rather than green grass detail? by its colour:
// grass detail is mostly green; obstacles are grey or brown
const OBSTACLE = {};
// one small canvas for looking at a tile's pixels, kept in memory (willReadFrequently): reading pixels back from an ordinary
// canvas forces a slow trip to the graphics card, and groundTile used to do that for dozens of tiles, freezing up to a second
let TILE_PEEK = null;
const tilePeek = () => { if (!TILE_PEEK) { const c = document.createElement('canvas'); c.width = T; c.height = T; TILE_PEEK = c.getContext('2d', { willReadFrequently: true }); } return TILE_PEEK; };
const WATERY = {};
function obstacleTile(ts, t) {
  const key = ts + ':' + t; if (key in OBSTACLE) return OBSTACLE[key];
  const im = img(D.world.tilesets[ts]); if (!im || !im.complete || !im.naturalWidth) return false;
  const cg = tilePeek(); cg.clearRect(0, 0, T, T);
  cg.drawImage(im, (t % 16) * T, Math.floor(t / 16) * T, T, T, 0, 0, T, T);
  const d = cg.getImageData(0, 0, T, T).data; let green = 0, other = 0;
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 128) continue; if (d[i + 1] > d[i] + 8 && d[i + 1] > d[i + 2]) green++; else other++; }
  return (OBSTACLE[key] = other > green && other > 30);
}
// a map's most common ground tile among the cells you can walk on (its plain floor)
const GROUND_TILE = {};
function groundTile(key) {
  if (key in GROUND_TILE) return GROUND_TILE[key];
  const M = MAPS[key], n = {};
  for (let i = 0; i < M.w * M.h; i++) if (M.reach[i] && !(M.overlay && M.overlay[i])) { const t = (M.ground[i] & 0xff) - 1; if (t >= 0) n[t] = (n[t] || 0) + 1; }
  // leave out tiles that are mostly water (some maps' most common walkable tile is shallow water)
  const im = img(D.world.tilesets[M.tileset]); if (!im || !im.complete || !im.naturalWidth) return null;
  const cg = tilePeek();
  const watery = t => { const wk = M.tileset + ':' + t; if (wk in WATERY) return WATERY[wk]; cg.clearRect(0, 0, T, T); cg.drawImage(im, (t % 16) * T, Math.floor(t / 16) * T, T, T, 0, 0, T, T);
    const d = cg.getImageData(0, 0, T, T).data; let wv = 0; for (let i = 0; i < d.length; i += 4) if (isWaterPx(d[i], d[i + 1], d[i + 2])) wv++; return (WATERY[wk] = wv > T * T * 0.3); };
  let best = null; for (const t of Object.keys(n).sort((a, b) => n[b] - n[a])) if (!watery(+t)) { best = +t; break; }   // (most common first: usually one look)
  return (GROUND_TILE[key] = best);
}
// The game's stone bridge (object 065) drawn east–west on canvas c, from x L over bw pixels with its top at `top`;
// `extra` px of plain deck are added between the rails for a wider road. Sprite rows 0–52 are the bridge (53+ is a
// solid black underside we leave out). Its two ends stay as drawn and the flat middle of the railing repeats (or
// the ends shorten on a short span). Returns false while the sprite sheet isn't loaded.
function stoneSpan(c, L, top, bw, extra = 0) {
  const bridge = objRec('065', 0), oimg = img(D.objects.img); if (!bridge || !oimg) return false;
  const BH = 53;
  // the sprite in three bands: top rail + upper deck (0-24), a plain deck band repeated for the extra rows,
  // lower deck + bottom rail (24-53) moved down by them
  const slice = (sx, sw, dx, dw) => {
    c.drawImage(oimg, bridge[0] + sx, bridge[1], sw, 24, dx, top, dw, 24);
    for (let k = 0; k < extra; k += 8) { const hh = Math.min(8, extra - k); c.drawImage(oimg, bridge[0] + sx, bridge[1] + 24, sw, hh, dx, top + 24 + k, dw, hh); }
    c.drawImage(oimg, bridge[0] + sx, bridge[1] + 24, sw, BH - 24, dx, top + 24 + extra, dw, BH - 24);
  };
  const CAP = Math.min(30, Math.floor((bw - 4) / 2)), MID = [40, 16];
  for (let xx = L + CAP; xx < L + bw - CAP; xx += MID[1]) { const ww = Math.min(MID[1], L + bw - CAP - xx); slice(MID[0], ww, xx, ww); }
  slice(0, CAP, L, CAP);
  slice(bridge[2] - CAP, CAP, L + bw - CAP, CAP);
  return true;
}
// each size of bridge is pieced together once, on its own canvas, then laid down whole: no joins to show at any zoom
const SPAN_ART = new Map();
function stoneSpanArt(bw, extra) {
  const key = `${bw}|${extra}`; if (SPAN_ART.has(key)) return SPAN_ART.get(key);
  const c = document.createElement('canvas'); c.width = Math.ceil(bw); c.height = 53 + extra; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  if (!stoneSpan(g, 0, 0, bw, extra)) return null;
  SOFT_ART.add(c);
  SPAN_ART.set(key, c); return c;
}
// The way up or down to a side area over (x, y, w, h): a stone bridge drawn to run north–south, in the river
// bridges' palette (object 065): a slab deck between two parapets of white-topped blocks, a big post at each corner,
// its shadow on the water. (Turning the river bridge's sprite 90° put its lit rail and front face on the sides.)
const NSB = { line: '#312839', top: '#efefef', light: '#ced7e7', mid: '#adbace', dark: '#8c96b5', face: '#6b6d6b' };
function stoneBridgeNS(g, x, y, w, h) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  const P = 7, X0 = x - P, X1 = x + w + P;
  g.fillStyle = 'rgba(0,20,50,0.4)'; g.fillRect(X0 + 4, y + 6, X1 - X0, h - 4);   // shadow on the water, down and right
  // the deck: rows of slabs with staggered joints, darker toward the parapets
  g.fillStyle = NSB.light; g.fillRect(x, y, w, h);
  g.fillStyle = NSB.mid; g.fillRect(x, y, 2, h); g.fillRect(x + w - 2, y, 2, h);
  for (let py = y + 7, k = 0; py < y + h; py += 8, k++) {
    g.fillStyle = NSB.mid; g.fillRect(x, py, w, 1);
    for (let px = x + (k % 2 ? 6 : 14); px < x + w - 2; px += 16) g.fillRect(px, py - 7, 1, 7);
  }
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + Math.floor(w / 2) - 3, y, 6, h);   // worn, lit middle
  // the parapets: white-topped blocks with a shaded south face and a dark outline, like the river bridges' rails
  const block = (bx, by, bw, bh, face) => {
    g.fillStyle = NSB.line; g.fillRect(bx - 1, by - 1, bw + 2, bh + face + 2);
    g.fillStyle = NSB.top; g.fillRect(bx, by, bw, bh);
    g.fillStyle = NSB.light; g.fillRect(bx, by + bh - 1, bw, 1); g.fillRect(bx + bw - 1, by, 1, bh);
    g.fillStyle = NSB.face; g.fillRect(bx, by + bh, bw, face);
  };
  for (const px of [X0, x + w]) {
    g.fillStyle = NSB.line; g.fillRect(px - 1, y, P + 2, h);
    g.fillStyle = NSB.dark; g.fillRect(px, y, P, h);
    for (let by = y + 6; by < y + h - 12; by += 9) block(px, by, P, 5, 2);
  }
  // corner posts, a little bigger than the blocks
  for (const px of [X0 - 1, x + w - 1]) for (const py of [y - 3, y + h - 11]) block(px, py, P + 2, 7, 3);
}
// A worn sandy trail running north–south over (x, y, w, h), in the river crossings' road colours: the tileset's sand
// with darker worn edges and a few pebbles, the end away from the bridge (`open`: 'top' or 'bottom' is the bridge
// side) rounded off into the grass
function vTrail(g, x, y, w, h, bridgeSide) {
  const ts = img(D.world.tilesets[1]); if (!ts) return;
  g.save(); g.beginPath();
  if (bridgeSide === 'top') rrect(g, x, y - 6, w, h + 6, 7); else rrect(g, x, y, w, h + 6, 7);
  g.clip();
  for (let ty = y - T; ty < y + h + T; ty += T) for (let tx = x; tx < x + w; tx += T) g.drawImage(ts, 7 * T, 0, T, T, tx, ty, T, T);
  g.fillStyle = 'rgba(110,80,40,0.45)'; g.fillRect(x, y - 6, 1, h + 12); g.fillRect(x + w - 1, y - 6, 1, h + 12);
  g.fillStyle = 'rgba(150,115,60,0.25)'; g.fillRect(x + 1, y - 6, 2, h + 12); g.fillRect(x + w - 3, y - 6, 2, h + 12);
  g.fillStyle = 'rgba(200,170,110,0.35)'; for (let k = 0; k * 7 < h; k++) g.fillRect(x + 6 + ((x / T * 7 + k * 5) % (w - 12)), y + 4 + k * 7, 2, 1);   // pebbles
  g.restore();
}
// A dirt road segment (16 x 32 px): the tileset's sand with worn, darker edges and a few grass tufts
function drawRoad(g, x, y, rows = 2) {
  const ts = img(D.world.tilesets[1]), H2 = rows * T;
  for (let r = 0; r < rows; r++) g.drawImage(ts, (7 % 16) * T, Math.floor(7 / 16) * T, T, T, x, y + r * T, T, T);
  g.fillStyle = 'rgba(110,80,40,0.45)'; g.fillRect(x, y, T, 1); g.fillRect(x, y + H2 - 1, T, 1);
  g.fillStyle = 'rgba(150,115,60,0.25)'; g.fillRect(x, y + 1, T, 2); g.fillRect(x, y + H2 - 3, T, 2);
  g.fillStyle = 'rgba(200,170,110,0.35)'; for (let k = 0; k < rows + 1; k++) g.fillRect(x + ((x / T * 7 + k * 5) % 14), y + 8 + k * 7, 2, 1);   // pebbles
}
// THE CLOUD BRIDGES of the Skyreach Isles, in the islands' own tiles: east-west a walkway with the rim above it and the foot and drips below; north-south one between two puffed sides
const CLOUD_ART = new Map(), skyTile = (g, im, t, x, y) => g.drawImage(im, (t % 16) * T, Math.floor(t / 16) * T, T, T, x, y, T, T);
function cloudSpan(cols, rows) {
  const key = `${cols}|${rows}`; if (CLOUD_ART.has(key)) return CLOUD_ART.get(key); const im = tilesetImg(ISLES.ts); if (!TILESET_FIX[ISLES.ts]) return null;
  const c = document.createElement('canvas'); c.width = cols * T; c.height = (rows + 3) * T; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  for (let x = 0; x < cols; x++) { const X = x * T; skyTile(g, im, 71, X, 0); for (let r = 0; r < rows; r++) skyTile(g, im, r === 0 ? 21 : r === rows - 1 ? 61 : 41, X, (r + 1) * T); skyTile(g, im, 91, X, (rows + 1) * T); }   // (no drips under the foot: they read as a waterfall)
  CLOUD_ART.set(key, c); return c;
}
function cloudBridgeNS(g, x, y, w, h, land = () => false) {
  const im = tilesetImg(ISLES.ts); if (!TILESET_FIX[ISLES.ts]) return false; const x0 = Math.floor(x / T), cols = Math.max(2, Math.round(w / T)), y0 = Math.floor(y / T), rows = Math.ceil(h / T);
  for (let r = 0; r < rows; r++) { if (land(y0 + r)) continue; const Y = (y0 + r) * T; skyTile(g, im, 80, (x0 - 1) * T, Y); skyTile(g, im, 82, (x0 + cols) * T, Y); for (let c = 0; c < cols; c++) skyTile(g, im, c === 0 ? 40 : c === cols - 1 ? 42 : 41, (x0 + c) * T, Y); }
  return true;
}
// a crossing's height in tiles (older layouts: two) and the rows it spans; the river banks at its narrowest
const bridgeRows = bd => bd.h || 2;
const bridgeRowList = bd => Array.from({ length: bridgeRows(bd) }, (_, r) => bd.y + r);
const bankL = (S, bd) => Math.max(...bridgeRowList(bd).map(y => S.L[y]));
const bankR = (S, bd) => Math.min(...bridgeRowList(bd).map(y => S.R[y]));
function drawRivers(w, now) {
  const cam = w.cam || { x: 0, y: 0 }, vw = VW / ZOOM, vh = VH / ZOOM;
  const bridge = objRec('065', 0);
  for (let i = 0; i + 1 < REGIONS.length; i++) {
    const S = riverShape(i);
    if (S.x0 > cam.x + vw + 60 || S.x1 < cam.x - 60) continue;
    // the crossing: the game's stone bridge fitted to the water at the crossing, landing just on each bank
    const bd = WILDS.bridges[i];
    if (bd && bridge) {
      const Lb = bankL(S, bd), Rb = bankR(S, bd), extra = (bridgeRows(bd) - 2) * T;
      if ((REGIONS[i].tileset === ISLES.ts || REGIONS[i + 1].tileset === ISLES.ts) && !(typeof tgOneCloud === 'function' && tgOneCloud(i))) { const A = REGIONS[i], B = REGIONS[i + 1], x0 = A.tileset === ISLES.ts ? A.ox + A.w : Math.floor(Lb / T) - 2, x1 = B.tileset === ISLES.ts ? B.ox : Math.ceil(Rb / T) + 2, art = x1 > x0 ? cloudSpan(x1 - x0, bridgeRows(bd)) : null;   // (only the open gap: on the maps the crossing is part of the island)
        if (art) { ctx.drawImage(art, x0 * T - 1, (bd.y - 1) * T, art.width + 2, art.height); continue; } }   // (a pixel into each island: at the camera's zoom a hairline of sky showed at the joins)
      const BH = 53, L = Lb - 6, bw = Rb - Lb + 12, cy = bd.y * T + T, top = Math.round(cy - 27);
      const sh = ctx.createLinearGradient(0, top + BH + extra - 4, 0, top + BH + extra + 8);   // soft shadow on the water
      sh.addColorStop(0, 'rgba(0,20,50,0.5)'); sh.addColorStop(1, 'rgba(0,20,50,0)');
      ctx.fillStyle = sh; ctx.fillRect(L + 8, top + BH + extra - 4, bw - 16, 12);
      const span = stoneSpanArt(bw, extra), lava = LAVA_TS.has(REGIONS[i].tileset); if (lava) ctx.filter = LAVA_STONE; if (span) drawFiltered(span, 0, 0, span.width, span.height, L, top, span.width, span.height, false); ctx.filter = 'none';
      // little stone posts flanking the road at each end (map 088's planters in Verdant Fields and Twilight Grove, BANK088)
      const pl = bank088River(REGIONS[i], REGIONS[i + 1]) ? planter088(REGIONS[i].zone >= 0 && ZONES[REGIONS[i].zone].tint) : null;
      for (const px of [L - 10, L + bw + 2]) for (const py of [bd.y * T - 6, (bd.y + bridgeRows(bd)) * T - 2]) {
        if (pl) { ctx.drawImage(pl, px - 4, py + 10 - pl.height); continue; }
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(px + 1, py + 7, 8, 2);
        ctx.fillStyle = '#9aa0ac'; ctx.fillRect(px, py, 8, 8); ctx.fillStyle = '#d8dce4'; ctx.fillRect(px, py, 8, 2); ctx.fillStyle = '#5a5f6a'; ctx.fillRect(px, py + 7, 8, 1);
      }
    }
  }
}

// HERO GHOST: anything standing in front of the hero (a big monster, a tree, a building) would hide them, so their outline is
// laid faintly back on top of it. Only then: drawn over the hero's own sprite it would dull a Ki or Layer glow.
const HERO_GHOST = { alpha: 0.45, body: 30, half: 8 };
function heroCovered(w, p) {
  const H = HERO_GHOST, x0 = p.x - H.half, x1 = p.x + H.half, y0 = p.y - H.body;
  for (const a of w.actors) { if (a === p || a.dead || a.animalBody || a.y <= p.y || a.y > p.y + 90) continue; const sc = a.scale || 1, hh = (a.h || 30) * sc, hw = hh * 0.45; if (a.x + hw > x0 && a.x - hw < x1 && a.y - hh < p.y) return true; }
  for (const o of objsBetween(w, p.x - 120, p.x + 120)) {
    if (o.ground || o.draw || Math.abs(o.x - p.x) > 120 || Math.abs(o.y - p.y) > 160 || (o.sortY ?? o.bottom ?? o.y) <= p.y) continue;
    const r = objRec(o.bank, o.fi); if (r && o.x + r[4] < x1 && o.x + r[4] + r[2] > x0 && o.y + r[5] < p.y && o.y + r[5] + r[3] > y0) return true;
  }
  return false;
}
function drawHeroGhost(w, cam, vw, vh) {
  const p = w.player; if (!p || p.dead || !p.banks || p.driving || w.interior || !heroCovered(w, p)) return;   // (at the wheel: no hero to show through)
  const e = seqFrame(animSeq(p, p.anim), p.t, p.loop, animSpeed(p)), B = p.transcend > 0 && p.banksWhite ? p.banksWhite : p.banks;
  ctx.save(); ctx.globalAlpha = HERO_GHOST.alpha; if (p.chiT > 0) ctx.filter = kiFormFilter(performance.now(), kiIsBlue(p));
  for (const b of [B.body, B.weapon].filter(Boolean)) drawBankFrameF(b, e, p.x, p.y - (p.z || 0));
  ctx.restore();
}
// spawn: town-local position {x, y, dir}
// does an object's picture reach over the boardwalk to a side area (u.path: the carved tiles, two wide)? Trees
// whose tops overhung it hid the way (and their trunks could stand on it)
function overBoardwalk(o, u) {
  if (!u.path || !u.path.length) return false;
  const r = objRec(o.bank, o.fi); if (!r) return false;
  // (2026-12-03, lag report HF5FUT: the path's box is worked out once per path; this runs ~39,000 times while the Wilds are built)
  let P = u.bwBox;
  if (!P || P.path !== u.path || P.n !== u.path.length) { const xs = u.path.map(q => q[0]), ys = u.path.map(q => q[1]); P = u.bwBox = { path: u.path, n: u.path.length, b: [Math.min(...xs) * T - 2, (Math.max(...xs) + 1) * T + 2, Math.min(...ys) * T - 8, (Math.max(...ys) + 1) * T + 4] }; }
  const [px0, px1, py0, py1] = P.b;
  const ox0 = o.x + r[4], ox1 = ox0 + r[2], oy0 = o.y + r[5], oy1 = oy0 + r[3];
  return ox0 < px1 && ox1 > px0 && oy0 < py1 && oy1 > py0;
}
// trunk-less treetops, cut flat at the bottom, only look right with another tree standing exactly in front of them, and in the
// forest walls gaps between the trees showed the cut. Every one of them is the whole tree, with its trunk, in every zone
const TRUNKLESS = { '001:0': 2, '001:1': 2, '040:0': 1 };
const wholeTree = (bank, fi) => TRUNKLESS[pad3(bank) + ':' + fi] ?? fi;
// the same anywhere else a treetop has no tree standing just in front of it (out in the open, or where the trees
// before it were cleared for a bridge or a path): it becomes the whole tree
// small things lying about with no footprint (snow clumps, flowers, ash) are part of the ground: they go under characters, not over
// anyone who stands behind them
const FLAT_H = 16;
function flatScatter(w) {
  for (const o of w.objects) { if (o.box || o.draw || o.chest || o.breakable || o.push || o.mimic || o.sideCache) continue; const r = objRec(o.bank, o.fi); if (r && r[3] <= FLAT_H) o.ground = true; }
}
function wholeExposedTops(w) {
  const trees = w.objects.filter(o => o.bank === '001' || o.bank === '040');
  for (const o of trees) {
    const to = TRUNKLESS[o.bank + ':' + o.fi]; if (to == null) continue;
    if (trees.some(q => q !== o && Math.abs(q.x - o.x) <= 20 && q.bottom - o.bottom >= 8 && q.bottom - o.bottom <= 44)) continue;
    const rec = objRec(o.bank, to); if (!rec) continue;
    o.fi = to; o.bottom = o.y + rec[5] + rec[3];
  }
}
// INVISIBLE WALLS: a generated area's forest band is solid as a whole, and the trees on it are what you see. Where
// trees were taken out (over the path to a side area, over a crossing's deck, out of the river) the band stayed solid
// under bare grass. Here every solid cell of a generated map that shows plain ground — no tree, rock or building
// drawn over it, and not water — opens up.
function openBareWalls(w) {
  // (cover: a byte per cell rather than a Set: lag report HF5FUT, 2026-12-03)
  const map = w.map, W = WILDS.w, cover = new Uint8Array(W * WILDS.h);
  for (const o of w.objects) {
    if (o.ground) continue;
    const rec = objRec(o.bank, o.fi); if (!rec) continue;
    const x0 = o.x + rec[4] + 3, x1 = o.x + rec[4] + rec[2] - 3, y0 = o.y + rec[5] + 3, y1 = o.y + rec[5] + rec[3] - 1;
    for (let ty = Math.floor(y0 / T); ty <= Math.floor(y1 / T); ty++) for (let tx = Math.floor(x0 / T); tx <= Math.floor(x1 / T); tx++) {
      const cx = tx * T + 8, cy = ty * T + 8; if (cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1) cover[ty * W + tx] = 1;
    }
  }
  let n = 0;
  for (const R of REGIONS) for (const q of [R, ...(R.subs || [])]) {
    const M = MAPS[q.map]; if (!M || !M.gen) continue;
    for (let y = 0; y < M.h; y++) for (let x = 0; x < M.w; x++) {
      const gi = (q.oy + y) * W + q.ox + x; if (!map.solid[gi] || cover[gi] || (typeof PLAT !== 'undefined' && PLAT.walls.has(gi))) continue;   // (a plateau's rim and rock face stay walls: plateaus.js)
      const t = (M.ground[y * M.w + x] & 0xff) - 1; if (t === M.poolTile || waterTile(M.tileset, t)) continue;
      map.solid[gi] = 0; n++;
    }
  }
  w.bareOpened = n;
}
// THE OVERWORLD'S OWN OBJECTS, WORKED OUT ONCE (LAG REPORTS CDHWUX + WKBECS, 2026-12-12, then BUILD IT): makeOverworld runs every
// time the world is entered from the hub (ADVENTURE), and making its ~44,000 objects from the maps and testing each one (the map's
// edge, the boardwalks, the bridges, the river, the decks, the water) was about half of its ~0.5 s on this PC, 1.5-3 s on the
// user's phone and tablet, a freeze each time. Those answers never change, so they are kept here: each object as the maps made it,
// with what is to be done with it. Every build makes fresh copies (owClone) and still asks what can change: whether it stands
// solid on the map as it is now (autoSolid), the temple's chest and the heaps of gold (by the day), and the openings under the
// bridges, in the same order as before.
let OW_PLAN = null;
const owClone = t => { const o = Object.assign({}, t); if (t.box) o.box = Object.assign({}, t.box); return o; };
// (each copy's plan entry, for tidyworld.js: what tidyOverlaps found for that object is kept on the entry, E.tidy)
const OW_SRC = new WeakMap();
function owPlan() {
  if (OW_PLAN) return OW_PLAN;
  const P = [];
  const onBridge = (x, y) => WILDS.bridges.some(b => b && x >= b.x0 * T - 14 && x <= (b.x1 + 1) * T + 14 && y >= b.y * T - 24 && y <= (b.y + bridgeRows(b)) * T + 64);
  for (const r of REGIONS) for (const [bank, fi, x, y] of regMap(r).objB) {
    if (edgeExit(regMap(r), bank, fi, x, y)) continue;   // no doorways leading off the map's edge
    const o = makeMapObject([bank, wholeTree(bank, fi), x + r.ox * T, y + r.oy * T]);
    if (!o || (r.zone >= 0 && o.chest)) continue;   // wild treasure only appears at random
    if (o.bank === '259' && o.fi === 1) continue;   // the Sun Temple's solid-black filler: without the temple wall in front of it, it was a black hole in the floor
    // the Sun Temple map's own chest (263:0) was only a picture, tucked under a pillar's base: now a real chest out in the aisle, refilled each in-game day (props.js templeChest)
    if (o.bank === '263' && o.fi === 0) { P.push({ k: 'temple', o }); continue; }
    const hoard = o.bank === '253' && o.fi === 1;   // (the heaps of gold: asked at every build, before the tests below, as before)
    if ((r.subs || []).some(u => overBoardwalk(o, u))) { if (hoard) P.push({ k: 'skip', o, hoard }); continue; }   // nothing standing on (or hanging over) the boardwalk to a side area
    if (onBridge(o.x, o.bottom)) { P.push({ k: 'open', o, hoard }); continue; }
    if (inRiverAt(o.x, o.bottom - 2)) { if (hoard) P.push({ k: 'skip', o, hoard }); continue; }
    // (isDeckObject worked out once for both tests below: lag report HF5FUT)
    const deck = isDeckObject(regMap(r), bank, fi, x, y);
    if (!deck && onRiverBridge(o)) { P.push({ k: 'open', o, hoard }); continue; }   // nothing standing over a crossing's deck
    if (r.zone >= 0 && bank === 26) { if (hoard) P.push({ k: 'skip', o, hoard }); continue; }   // the maps' stone blocks: the Wilds have mini bosses instead
    let lily = false;
    { const M = regMap(r), rec = objRec(o.bank, o.fi), lx = Math.floor((o.x - r.ox * T) / T), ly = Math.floor((o.bottom - 2 - r.oy * T) / T);   // lily pads, floating logs:
      if (rec && rec[2] <= 40 && rec[3] <= 26 && lx >= 0 && ly >= 0 && lx < M.w && ly < M.h && waterTile(M.tileset, (M.ground[ly * M.w + lx] & 0xff) - 1)) lily = true; }
    P.push({ k: 'obj', o, hoard, deck, solid: !deck && r.zone >= 0, lily });
  }
  for (const r of REGIONS) for (const u of r.subs || []) for (const [bank, fi, x, y] of MAPS[u.map].objB) {   // stacked maps' trees, rocks, houses…
    const o = makeMapObject([bank, wholeTree(bank, fi), x + u.ox * T, y + u.oy * T]);
    if (!o || o.chest || bank === 26 || overBoardwalk(o, u)) continue;
    const deck = isDeckObject(MAPS[u.map], bank, fi, x, y);
    P.push({ k: 'obj', o, hoard: false, deck, solid: !deck, lily: false });
  }
  return (OW_PLAN = P);
}
function makeOverworld(game, spawn) {
  const map = { w: WILDS.w, h: WILDS.h, solid: WILDS.solid, reach: WILDS.reach };
  const w = newWorld({ x0: 0, y0: 0, x1: WILDS.w * T, y1: WILDS.h * T });
  w.map = map; w.overworld = true;
  w.bg = OVERWORLD_BG || (OVERWORLD_BG = renderOverworldBg());
  w.decorBehind = (W, now) => { drawRivers(W, now); drawFarm(W, now); };
  w.bgX = 0; w.bgY = 0;
  w.objects = [];
  // (LAG REPORTS CDHWUX + WKBECS, 2026-12-12: the maps' own objects come from OW_PLAN, worked out once: owPlan above)
  for (const E of owPlan()) {
    if (E.k === 'temple') { const c = templeChest(game, owClone(E.o)); if (c) w.objects.push(c); continue; }
    const o = E.hoard || E.k === 'obj' ? owClone(E.o) : E.o;
    if (E.hoard && !makeHoard(game, o)) continue;   // the Sun Temple's heaps of gold: treasure to take (props.js); gone once taken today
    if (E.k === 'skip') continue;   // (a heap of gold that a later test leaves out: asked, as before, and left out)
    if (E.k === 'open') { openUnder(map, o); continue; }   // (whatever stood on a bridge or a crossing's deck leaves no invisible wall)
    if (E.deck) { o.ground = true; o.box = null; }   // bridges & decks: walked on, drawn under you
    else if (E.solid) autoSolid(o, map);
    if (E.lily) o.box = null;   // small things on water don't block
    if (E.k === 'obj') OW_SRC.set(o, E);
    w.objects.push(o);
  }
  edgeForest(w);
  wholeExposedTops(w);
  openBareWalls(w);
  placeLandmarks(w);   // each zone's set pieces (landmarks.js), before anything random lands on their ground
  flatScatter(w);
  placeSites(w);   // the small scenes in every area (sites.js)
  scatterProps(w);
  for (const R of REGIONS) if (R.variant === 'treasure') for (let k = 0; k < 3; k++) placeProp(w, R, 3);   // treasure troves: extra chests
  const base = blockedFn(w);
  // monsters never cross into town
  w.blocked = (x, y, a) => (a && a.kind === 'monster' && !a.ally && inTown(x)) || base(x, y, a);
  w.tileSolid = (x, y) => mapSolidAt(map, x, y);
  w.isTown = inTown;
  w.portals = [];   // no town portals in the Wilds: the road home is the way you came
  for (const n of [...TOWN_NPCS, ...townCrowdToday()]) {
    if (!D.npcs[n.npc]) continue;
    const at = findOpen(w, n.x + TOWN_OX, n.y + TOWN_OY);   // keep villagers on walkable ground
    const a = baseActor('npc', 2, at.x, at.y);
    Object.assign(a, { npc: n.npc, label: n.label, role: n.role, line: n.line, h: 26, home: { x: at.x, y: at.y }, favour: n.role === 'folk' && !n.nightOnly && !n.line.includes('('), ai: { t: rand(0, 2000), still: !!n.still, roam: n.roam, nightOff: n.nightOff, nightOnly: n.nightOnly } });
    w.actors.push(a);
  }
  for (const O of OUTPOSTS) {   // each outpost's Elder stands on its square: the main quest's next chapter (chapters.js)
    const E = elderSpot(O.i), at = findOpen(w, E.x, E.y), a = baseActor('npc', 2, at.x, at.y);
    Object.assign(a, { npc: '107', label: `Elder of ${O.name}`, role: 'story', storyTown: O.i, h: 26, home: { x: at.x, y: at.y }, ai: { t: 0, still: true } });
    w.actors.push(a);
  }
  townLifeSpawn(w);
  for (const O of OUTPOSTS) for (const S of outpostLayout(O.i).shops) {   // the outpost towns' merchants, each beside their door
    if (!D.npcs[S.npc]) continue;
    const at = findOpen(w, O.x0 + S.bx * T + 8 + 22, O.R.oy * T + S.by * T + 14);
    const a = baseActor('npc', 2, at.x, at.y);
    Object.assign(a, { npc: S.npc, label: `${S.label}  ${S.sym}`, role: S.role, h: 26, home: { x: at.x, y: at.y }, ai: { t: rand(0, 2000), still: true } });
    w.actors.push(a);
  }
  const s = findOpen(w, spawn.x + TOWN_OX, spawn.y + TOWN_OY);
  const p = makePlayerActor(game.profile, 0, s.x, s.y);
  p.dir = spawn.dir ?? 2;
  w.actors.push(p); w.player = p;
  spawnFamiliars(w, p);
  spawnDog(w, p);
  w.region = regionIndexAt(p.x); w.name = regionName(w.region);
  w.spawnT = 0;
  // (phones: up to the ceiling, nearest areas first: MON_CAP, tendPopulation)
  if (!monCapOn()) { for (const R of localRegions(w)) for (let k = 0; k < regionPop(R); k++) spawnMonster(w, R.zone, true, R); }
  else { const here = w.region; let room = MON_CAP.touch - monsNear(w); for (const R of localRegions(w).sort((a, b) => Math.abs(REGIONS.indexOf(a) - here) - Math.abs(REGIONS.indexOf(b) - here))) for (let k = 0; k < regionPop(R) && room > 0; k++) if (spawnMonster(w, R.zone, true, R)) room--; }
  w.onKill = m => { onMonsterKill(game, w, m); journeyKill(game, w, m); storyKill(game, w, m); };
  initJourney(game, w);
  initMiniBosses(w);
  for (const o of w.objects) if (o.region == null) o.netBase = true;   // (built from the world seed, the same on both computers in online co-op: net.js; the random crates (o.region, props.js) differ, so they travel whole)
  w.onPlayerDown = () => { game.toast('You were defeated…', '#ff8a8a'); w.reviveT = 1800; if (typeof gearLossOnDeath === 'function') gearLossOnDeath(game); };   // (dying in the Wilds costs all the gear you carry: durability.js)
  return w;
}
const regionName = i => areaLabel(REGIONS[i]);

// nearest open spot to (x, y), searching outward in rings
function findOpen(w, x, y) {
  for (let r = 0; r < 200; r += 4) {
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (px > w.bounds.x0 + 8 && px < w.bounds.x1 - 8 && py > w.bounds.y0 + 16 && py < w.bounds.y1 - 4 && !w.blocked(px, py)) return { x: px, y: py };
      if (r === 0) break;
    }
  }
  return { x, y };
}
// The world is long, so monsters live around the hero: about LOCAL_SPAN areas either side keep a population scaled
// by area size and the area's variant (swarming areas teem, quiet glades are sparse); monsters left far behind
// fade away and new ones appear out of sight ahead.
const zoneRegions = zi => REGIONS.filter(r => r.zone === zi);
const LOCAL_SPAN = 2, DESPAWN_DIST = 3400;
const VARIANT_MUL = { swarm: 1.7, calm: 0.45, elite: 1.0, treasure: 0.9, normal: 1 };
function localRegions(w) {
  const i = regionIndexAt(w.player.x), out = [];
  for (let k = i - LOCAL_SPAN; k <= i + LOCAL_SPAN; k++) if (REGIONS[k] && REGIONS[k].zone >= 0) out.push(REGIONS[k]);
  return out;
}
// a room's name (a site's piece names it, sites.js planSites; a den is named for its land) and what its banner says it holds
const POCKET_DEN = ['Bramble Den', 'Shadow Den', 'Gale Den', 'Frost Den', 'Dune Den'];
const POCKET_SUB = { camp: 'A monster camp · its chest waits for the last to fall', cache: 'A quiet hollow · something was left here', ruin: 'Old stones · the monsters here are tougher', den: "The Alpha's den · a mini boss keeps this place" };
const pocketName = (R, q) => q.name || (q.kind === 'den' ? POCKET_DEN[R.zone] || 'The Den' : 'A Clearing');
// the room off the road (worldgen.js POCKETS) that world point x, y lies in, in area R, or null
function pocketAt(R, x, y) {
  const M = R && R.gen && regMap(R); if (!M || !M.pockets || !M.pockets.length) return null;
  const tx = x / T - R.ox, ty = y / T - R.oy;
  return M.pockets.find(q => tx >= q.x0 && tx < q.x1 + 1 && ty >= q.y0 && ty < q.y1 + 1) || null;
}
const regionPop = R => Math.round(Math.min(3.2, (R.w * R.h + (R.subs || []).reduce((s2, u) => s2 + u.w * u.h, 0)) / 1800) * 5 * (VARIANT_MUL[R.variant] || 1));
function spawnMonster(w, zi, initial, Rforce) {
  const regs = Rforce ? [Rforce] : zoneRegions(zi), wt = r => r.w * r.h * (VARIANT_MUL[r.variant] || 1), tot = regs.reduce((s, r) => s + wt(r), 0);
  let pickA = Math.random() * tot, R = regs[0];
  for (const r of regs) { pickA -= wt(r); if (pickA <= 0) { R = r; break; } }
  const Z = ZONES[R.zone];
  const rects = [R, ...(R.subs || [])], area = rects.reduce((s2, q) => s2 + q.w * q.h, 0);
  for (let k = 0; k < 80; k++) {
    let q = rects[0], pa = Math.random() * area; for (const c of rects) { pa -= c.w * c.h; if (pa <= 0) { q = c; break; } }
    const x = (q.ox + rand(1, q.w - 1)) * T, y = (q.oy + rand(2, q.h - 1)) * T;
    if (!mapReach(w.map, x, y) || w.blocked(x, y) || mapSolidAt(w.map, x, y - 12)) continue;
    // appear out of sight, but not too far, so fights keep coming
    if (Math.hypot(x - w.player.x, y - w.player.y) < (initial ? 150 : WVW / 2 + 20)) continue;
    // never inside an open black hole's pull (it would just swallow them, which looked like endless spawning)
    if ((w.caves || []).some(c => c.open && Math.hypot(x - c.x, (y - c.y) / 0.4) < CAVE.pull * 1.4 + 60)) continue;
    // Zenonia 2 lands are home to Zenonia 2 monsters (and the other way round), with a little crossover
    const own = (R.gen ? Math.random() < 0.5 : (R.tileset >= 200) === (Math.random() < 0.8)) ? Z.mobs2 || Z.mobs : Z.mobs;   // generated areas: half and half
    // each area has its own favourite species (seeded by the area), so neighbouring areas feel different
    const mob = own.filter(id => D.monsters[id]), fav = mob[(R.ox * 7 + R.oy + (typeof wdFavShift === 'function' ? wdFavShift(R) : 0)) % mob.length];
    // (2026-12-20, wildsdaily.js: the favourite changes each day, and an area with visitors today gets a few from the zone next door)
    const vis = q === R && typeof wdVisitor === 'function' ? wdVisitor(R) : null;
    const sp = vis && Math.random() < WDAILY.visitShare ? vis.sp : Math.random() < 0.4 ? fav : pick(mob);
    const side = q === R ? 0 : q.below ? SIDE.rankDown : SIDE.rankUp;   // a side area: the heights are gentler, the depths deadlier
    // (2026-12-04, POCKETS: the road's monsters are the easy ones; a room off it holds a rank tougher, and the shiny and giant ones
    // turn up only there, as an MMO keeps its rares off the road)
    const pk = q === R ? pocketAt(R, x, y) : null, roomy = !!(R.gen && regMap(R) && (regMap(R).pockets || []).length);
    const m = makeMonster(sp, Math.max(0, Math.min(9, areaRank(R) + (R.variant === 'elite' ? 1 : 0) + side + (pk ? 1 : 0))), x, y);   // stronger the further from town
    if (R.variant === 'elite') { m.scale *= 1.12; m.maxHp = m.hp = Math.round(m.maxHp * 1.3); }
    m.home = { x, y }; m.dir = randi(0, 3); m.region = R.zone; m.area = R.key;
    if (typeof rollVariant === 'function' && (pk || !roomy)) rollVariant(m);   // now and then shiny or giant
    w.actors.push(m);
    return m;
  }
}
// PHONE FRAME WORK (2026-11-28, item 4): A CEILING ON MONSTERS, ON TOUCH SCREENS ONLY (TOUCH.on, or a coarse pointer: a phone or a
// tablet). The user's phone ran ~97 monsters at once at night in the Verdant Fields with a black hole open. Every monster alive
// within DESPAWN_DIST of the hero counts (the whole live population: the Wilds' own, the night's doubled numbers, a black hole's
// and rift's monsters, events' packs, mini bosses, guards, bosses; not allies or the fallen). While MON_CAP.touch or more are
// alive, the Wilds' routine spawns here wait: the fill of a newly reached stretch (nearest areas first) and the steady one-at-a-
// time spawn (looked at again every MON_CAP.retry ms). Nothing else is held back: bosses, mini bosses, quest and story monsters,
// black holes' guards and bosses, summons, events' packs and elites, plateau guards keep their own rules. A computer is unchanged.
// (LAG REPORT YUF3UZ, 2026-11-30: 60 -> 45. The user's phone sat at the ceiling, 57-60 alive, in nearly every stutter in the
// Verdant Fields; most of them are far off screen (within DESPAWN_DIST), so the screen looks as full, with a quarter less to move.)
const MON_CAP = { touch: 45, retry: 500, coarse: null, at: 0 };
function monCapOn() {
  if (typeof TOUCH !== 'undefined' && TOUCH.on) return true;
  const now = performance.now();
  if (MON_CAP.coarse === null || now - MON_CAP.at > 5000) { MON_CAP.at = now; MON_CAP.coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches); }
  return MON_CAP.coarse;
}
function monsNear(w) {
  const p = w.player; let n = 0;
  for (const a of w.actors) if (a.kind === 'monster' && !a.ally && !a.dead && !a.remove && Math.abs(a.x - p.x) <= DESPAWN_DIST) n++;
  return n;
}
function tendPopulation(w, dt) {
  const p = w.player;
  // fade out the ones left far behind (bosses and allies stay)
  for (const a of w.actors) if (a.kind === 'monster' && !a.ally && !a.boss && !a.dead && Math.abs(a.x - p.x) > DESPAWN_DIST) a.remove = true;
  // a newly reached stretch of the world fills at once, so the road ahead is never empty
  const here = regionIndexAt(p.x), target = R => Math.round(regionPop(R) * nightMul(NIGHT.pop)), live = R => w.actors.filter(a => a.kind === 'monster' && !a.ally && !a.boss && !a.dead && a.area === R.key).length;
  const cap = monCapOn(), near = R => Math.abs(REGIONS.indexOf(R) - here);
  if (w.popAt !== here) {
    w.popAt = here;
    // (phones: nearest areas first, and only up to the ceiling; the steady spawn below tops up later)
    if (!cap) { for (const R of localRegions(w)) for (let k = live(R), n = target(R); k < n; k++) spawnMonster(w, R.zone, true, R); }
    else { let room = MON_CAP.touch - monsNear(w); for (const R of localRegions(w).sort((a, b) => near(a) - near(b))) for (let k = live(R), n = target(R); k < n && room > 0; k++) if (spawnMonster(w, R.zone, true, R)) room--; }
  }
  w.spawnT -= dt;
  if (w.spawnT > 0) return;
  // (phones: at the ceiling the next spawn waits)
  if (cap && monsNear(w) >= MON_CAP.touch) { w.spawnT = MON_CAP.retry; return; }
  // one new monster every ~2.5 s (twice as often at night), nearest areas first, while an area is below its number
  w.spawnT = 2600 / nightMul(NIGHT.spawn);
  const regs = localRegions(w).sort((a, b) => near(a) - near(b));
  // (night: twice the numbers)
  for (const R of regs) if (live(R) < target(R)) { spawnMonster(w, R.zone, false, R); return; }
}
// Mini bosses: one in every wild area (where the stone blocks used to stand) — a bigger, tougher version of a
// local monster, one rank up, with a "MINI BOSS" tag and health bar. It always drops a card one rank higher plus
// gear and goods; a new one turns up elsewhere in that area 1½–2½ minutes after it falls.
const MINI_RESPAWN = [90000, 150000];
// (2026-12-04, POCKETS: in an area with rooms off its road the mini boss keeps to its den, the 'den' room, tried first)
function spawnMiniBoss(w, R) {
  const Z = ZONES[R.zone], M = R.gen && regMap(R), den = M && (M.pockets || []).find(q => q.kind === 'den');
  for (let k = 0; k < 120; k++) {
    const inDen = den && k < 60, x = inDen ? (R.ox + den.x0 + 1.5 + Math.random() * (den.x1 - den.x0 - 2)) * T : (R.ox + 3 + Math.random() * (R.w - 6)) * T;
    const y = inDen ? (R.oy + den.y0 + 1.5 + Math.random() * (den.y1 - den.y0 - 2)) * T : (R.oy + 3 + Math.random() * (R.h - 5)) * T;
    if (!mapReach(w.map, x, y) || w.blocked(x, y) || mapSolidAt(w.map, x, y - 12) || mapSolidAt(w.map, x + 12, y) || mapSolidAt(w.map, x - 12, y)) continue;
    if (w.player && Math.hypot(x - w.player.x, y - w.player.y) < WVW / 2 + 20) continue;
    if (onDeck(w, x, y)) continue;
    const tx = Math.floor(x / T), ty = Math.floor(y / T);
    if (WILDS.bridges.some(b => b && tx >= b.x0 - 3 && tx <= b.x1 + 3 && ty >= b.y - 2 && ty <= b.y + bridgeRows(b) + 1)) continue;
    const own = R.tileset >= 200 ? Z.mobs2 || Z.mobs : Z.mobs;
    const m = makeMonster(pick(own.filter(id => D.monsters[id])), Math.min(9, areaRank(R) + 1), x, y);
    Object.assign(m, { boss: true, miniBoss: true, scale: 1.45, heavy: true, region: R.zone, area: R.key, home: { x, y }, dir: randi(0, 3) });
    m.maxHp = m.hp = Math.round(m.maxHp * 4); m.atk *= 1.3; giveWildKit(m);
    w.actors.push(m);
    return m;
  }
  return null;
}
function initMiniBosses(w) { w.miniT = {}; for (const R of localRegions(w)) spawnMiniBoss(w, R); }
function updateMiniBosses(w, dt) {
  for (const a of w.actors) if (a.miniBoss && !a.dead && Math.abs(a.x - w.player.x) > DESPAWN_DIST + 800) { a.remove = true; delete w.miniT[a.area]; }   // far behind: gone until you return
  const alive = new Set(w.actors.filter(a => a.miniBoss && !a.dead && !a.remove).map(a => a.area));
  for (const R of localRegions(w)) {
    if (alive.has(R.key)) continue;
    w.miniT[R.key] = (w.miniT[R.key] ?? (R.seenBoss ? rand(MINI_RESPAWN[0], MINI_RESPAWN[1]) : 0)) - dt; R.seenBoss = true;
    if (w.miniT[R.key] <= 0 && spawnMiniBoss(w, R)) delete w.miniT[R.key];
  }
}
function miniBossLoot(game, w, m) {
  const pr = game.profile;
  if (Math.random() < 0.5) w.drops.push({ kind: 'card', item: makeCard(m.sp, rareGate(m.tier)), x: m.x - 10, y: m.y });
  if (Math.random() < 0.4) w.drops.push({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), dropRank(m.tier), pr.cls), x: m.x + 10, y: m.y });
  w.drops.push({ kind: 'goods', item: makeGoods(dropRank(m.tier)), x: m.x, y: m.y + 8 });
  if (Math.random() < RELIC_MINI_CHANCE) w.drops.push({ kind: 'relic', item: makeRelic(m.sp, m.tier, 'mini'), x: m.x, y: m.y - 8 });
  gainGold(game, w, m, 4);
  game.gainExp(killExp(m.tier) * 4);
  game.toast(`MINI BOSS DEFEATED — ${SPECIES[m.sp].name}!`, '#ffb84a');
  w.rings.push({ x: m.x, y: m.y, r: 34, t: 0, col: '#ffb84a' });
}
// Drops are rare and lean common. The stronger the monster, the rarer its card, and dropped cards and gear usually
// come a rank or two below the monster's own. Goods (potions, materials), gold and the odd bit of meat are the
// everyday loot.
const CARD_DROP = t => 0.11 * Math.pow(0.84, t);
const GEAR_DROP = 0.06;
const GOODS_DROP = 0.16, MEAT_DROP = 0.07;
// seeds for the farm (the Grocer sells them for 10 to 30 G a packet): wheat and berries are common, pumpkins rare and
// likelier from stronger monsters
const SEED_DROP = 0.08;
function dropSeed(tier) {
  const W = [['seed_wheat', 5], ['seed_berry', 4], ['seed_carrot', 4], ['seed_lettuce', 3], ['seed_tomato', 3], ['seed_nectarine', 2], ['seed_pumpkin', 1 + tier * 0.3]];
  let q = Math.random() * W.reduce((s, [, n]) => s + n, 0);
  for (const [id, n] of W) if ((q -= n) < 0) return id;
  return 'seed_wheat';
}
// ordinary monsters drop at a bit over half these rates; mini bosses, guardians and bosses keep the full ones
const DROP_MUL = 0.55;
const isBossKill = m => !!(m.miniBoss || m.boss || m.guardian != null || m.eliteEvt);
function dropRank(t) { let r = t; while (r > 0 && Math.random() < 0.55) r--; return rareGate(r); }
function gainGold(game, w, m, mul = 1) {
  const g = Math.round((2 + m.tier * 2 + Math.random() * (3 + m.tier * 2)) * mul * nightMul(NIGHT.gold));
  game.profile.gold = (game.profile.gold || 0) + g; netShare(game, 'gold', g);   // (an online co-op guest gets the same: net.js)
  floatText(w, m.x + 8, m.y - 26 - (m.z || 0), `+${g} G`, '#ffd23f', 6);
}
function onMonsterKill(game, w, m) {
  const pr = game.profile;
  pr.stats.kills++; if (typeof netPartyGuests === 'function' && netPartyGuests()) bumpStat('coopKills');   // (with friends: a party stat, netsocial.js)
  game.gainExp(killExp(m.tier));
  questEvent(game, 'kill', { sp: m.sp, tier: m.tier, zone: m.region != null ? m.region : w.rift ? w.rift.zone : w.zone, mini: !!m.miniBoss });
  netShare(game, 'kill', { sp: m.sp, tier: m.tier, zone: m.region != null ? m.region : w.rift ? w.rift.zone : w.zone, mini: !!m.miniBoss, guardian: m.guardian, elite: m.elite || undefined, gd: m.golden ? 1 : undefined, ash: m.abSh || undefined, x: Math.round(m.x), y: Math.round(m.y) });   // (online co-op: each friend's own EXP, quests and story count it too, net.js)
  if (typeof netPqEvent === 'function') netPqEvent(game, 'kill', { tier: m.tier, mini: !!m.miniBoss });   // (and the party's shared contracts, netquest.js)
  if (m.weeklyLord) lordKill(game, w, m);   // the weekly Black Hole Lord (daily.js)
  if (m.wellBoss) wellBossKill(game);   // the well quest (wellquest.js)
  if (m.sqBoss) sqBossKill(game, m);    // the side quests (sidequests.js)
  const p = w.player;
  if (p.transcend > 0 && typeof gainLayerXp === 'function') gainLayerXp(p, (3 + m.tier * 2) * (isBossKill(m) ? 3 : 1));   // Layer Mastery: only kills earn it
  if (p.passives.burst) heal(w, p, p.maxHp * p.passives.burst / 100 * 0.3);
  gainGold(game, w, m);
  if (Math.random() < COIN_DROP) w.drops.push({ kind: 'coin', item: { tier: 9 }, x: m.x + rand(-6, 6), y: m.y });
  const nd = nightMul(NIGHT.drops) * (isBossKill(m) ? 1 : DROP_MUL) * (typeof netPartyLoot === 'function' ? netPartyLoot() : 1);   // (online co-op: more loot for a bigger party, netparty.js)   // night: richer drops; ordinary monsters: leaner
  if (m.mimic) mimicLoot(game, w, m);
  else if (Math.random() < CARD_DROP(m.tier) * nd) w.drops.push({ kind: 'card', item: makeCard(m.sp, dropRank(m.tier)), x: m.x + rand(-6, 6), y: m.y + rand(-4, 4) });
  if (Math.random() < GEAR_DROP * nd) w.drops.push({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), dropRank(m.tier), pr.cls), x: m.x + rand(-8, 8), y: m.y + rand(-4, 4) });
  if (Math.random() < GOODS_DROP * nd) w.drops.push({ kind: 'goods', item: makeGoods(dropRank(m.tier)), x: m.x + rand(-8, 8), y: m.y + rand(-4, 4) });
  if (Math.random() < MEAT_DROP * nd) w.drops.push({ kind: 'item', item: { id: 'meat', tier: 0, icon: itemIcon('meat') }, x: m.x + rand(-8, 8), y: m.y + rand(-4, 4) });
  if (Math.random() < SEED_DROP * nd) { const id = dropSeed(m.tier); w.drops.push({ kind: 'item', item: { id, tier: 0, icon: itemIcon(id) }, x: m.x + rand(-8, 8), y: m.y + rand(-4, 4) }); }
  if (m.alphaKey) alphaLoot(game, w, m);
  if (m.wellGuard) miniBossLoot(game, w, m);
  if (m.miniBoss) { miniBossLoot(game, w, m); bumpStat('miniBosses'); }
  if (m.hunter) bumpStat('mercs');
  if (typeof eventKill === 'function') eventKill(game, w, m);   // zone events and rare variants
  if (typeof petKill === 'function') petKill(game, w, m);       // the dog learns from the fight
}
function revivePlayer(w, p, hpFrac) {
  Object.assign(p, { dead: false, dying: false, remove: false, state: 'free', hp: Math.round(p.maxHp * hpFrac), mp: p.maxMp, invuln: 1500, alpha: 1, status: {},
    z: 0, vz: 0, vx: 0, vy: 0, transcend: 0, exhausted: 0, layerSel: null, dash: null, dashing: null });
  setAnim(p, 'idle', true);
  if (!w.actors.includes(p)) w.actors.push(p);
}
// (2026-11-27, improvement list D4) GROUND DROPS FADE: ordinary loot (cards, gear, goods, food and seeds, potions; never coins) left
// lying for 5 minutes of play fades gently away over its last 10 s, so the ground doesn't fill up for good. Never: relics, rare
// finds (A rank and up), elite or giant drops, keys, quest things, forage, or anything flagged special / keep, and nothing
// already flying to you. Time only runs while that place is being played.
const DROP_LIFE = { ms: 300000, fade: 10000, kinds: new Set(['card', 'gear', 'goods', 'item', 'potion']) };
// (coins never fade: lost money feels harsh in a calm game)
function dropFades(d) {
  if (d._fades !== undefined) return d._fades;
  const it = d.item || {}, nm = String(it.name || it.id || '');
  const keep = !DROP_LIFE.kinds.has(d.kind) || d.special || d.keep || d.quest || d.key || d.elite || d.giant || d.forage || d.noExpire
    || it.special || it.quest || it.key || it.keep || /key|quest|relic/i.test(nm)
    || ((d.kind === 'card' || d.kind === 'gear') && (it.tier | 0) >= RARE.from);
  return (d._fades = !keep);
}
// how faded a drop is (1 = fully there)
function dropFadeK(d) { return d.age > DROP_LIFE.ms - DROP_LIFE.fade ? Math.max(0, (DROP_LIFE.ms - d.age) / DROP_LIFE.fade) : 1; }
// Item magnet: drops within MAGNET.r of the hero fly to them (faster the closer they get), through walls and over
// edges, so loot that lands somewhere you can't walk is still yours; within MAGNET.take it is picked up.
const MAGNET = { r: 96, take: 16, speed: 140, accel: 900 };
function collectDrops(game, w, dt) {
  const p0 = w.player; if (!p0) return;
  const gs = game.net && game.net.role === 'host' ? w.actors.filter(a => a.netGid && !a.dead && !(game.net.guests[a.netGid] || {}).vis) : [];   // (online co-op: a friend's loot goes to them, net.js)
  for (const d of w.drops) {
    if (!d.pulled && dropFades(d)) { d.age = (d.age || 0) + dt; if (d.age >= DROP_LIFE.ms) { d.taken = true; continue; } }   // (left lying too long: gone, D4 below)
    let p = p0; for (const g of gs) if (Math.hypot(g.x - d.x, g.y - d.y) < Math.hypot(p.x - d.x, p.y - d.y)) p = g;
    if (p.dead) continue;
    const dx = p.x - d.x, dy = p.y - d.y, dist = Math.hypot(dx, dy);
    if (dist < MAGNET.take) {
      d.taken = true;
      (w.glints = w.glints || []).push({ x: p.x + rand(-5, 5), y: p.y - (p.h || 26) * (p.scale || 1) - 4 + rand(-3, 3), t0: performance.now(), col: d.kind === 'coin' ? '#ffd23f' : d.kind === 'potion' ? '#ff9ab0' : '#c8f0ff' });   // a tiny twinkle over the hero's head (drawGlints)
      if (p.netGid && d.kind !== 'potion') netShare(game, 'drop', { kind: d.kind, item: d.item }, p.netGid);
      else if (d.kind === 'coin') { pickCoin(game); logIcon(game, homeIcon(21)); }
      else if (d.kind === 'potion') { heal(w, p, p.maxHp * 0.3); p.mp = Math.min(p.maxMp, p.mp + p.maxMp * 0.3); game.toast(`Potion! +30% HP & MP${fedNote(healFeeds(game, 0.3))}`, '#ff8aa0'); }
      else game.pickup(d);
    } else if (dist < MAGNET.r || d.pulled) {   // once pulled, it keeps coming
      d.pulled = true;
      d.pullV = Math.min(600, (d.pullV || MAGNET.speed) + MAGNET.accel * dt / 1000);
      const step = Math.min(dist, d.pullV * dt / 1000);
      d.x += dx / dist * step; d.y += dy / dist * step;
    }
  }
  w.drops = w.drops.filter(d => !d.taken);
}
function sendHome(w, p) {
  const s = (typeof homePointSpot === 'function' && window.GAME && homePointSpot(w, GAME.profile)) || findOpen(w, HOME_DOOR.x + TOWN_OX, HOME_DOOR.y + TOWN_OY + 18);   // (outside your home point's door: towns.js)
  p.x = s.x; p.y = s.y; p.z = 0; p.vz = 0; p.vx = p.vy = 0;
  for (const P of w.portals) P.armed = false;
  for (const a of w.actors) if (a.ally && a.owner === p) { a.x = p.x + rand(-20, 20); a.y = p.y + 8; }
}
function updateOverworld(game, w, dt) {
  tendPopulation(w, dt); partnerTick(w, dt);
  updateJourney(game, w, dt);
  updateMiniBosses(w, dt);
  w.actors = w.actors.filter(a => !a.remove);
  const p = w.player;
  collectDrops(game, w, dt);
  updateProps(w, dt);
  // entering a new region
  const r = regionIndexAt(p.x);
  if (r !== w.region) {
    const prev = REGIONS[w.region];
    w.region = r; w.name = regionName(r);
    journeyEnter(game, w, REGIONS[r], prev);
  }
  // stepping into a side area above or below the road (worldgen.js SIDE): a banner says which, and how dangerous
  { const R = REGIONS[r], u = (R.subs || []).find(q => p.y >= q.oy * T && p.y < (q.oy + q.h) * T && p.x >= q.ox * T && p.x < (q.ox + q.w) * T) || null;
    if (u !== (w.sideHere || null)) {
      w.sideHere = u;
      if (u) game.banner = { kind: 'area', title: `${u.below ? 'The Depths' : 'The Heights'} · ${MAPS[u.map].name}`, sub: sideBannerSub(game, R, u), t: 0, dur: 3000 };
    } }
  // (2026-12-04, POCKETS) stepping into a room off the road: its name and what it holds, as an MMO names each spot of a zone
  { const R = REGIONS[r], q = !w.interior && !w.sideHere ? pocketAt(R, p.x, p.y) : null;
    if (q !== (w.pocketHere || null)) {
      w.pocketHere = q;
      if (q) game.banner = { kind: 'area', title: pocketName(R, q), sub: POCKET_SUB[q.kind] || '', t: 0, dur: 2400 };
    } }
  // return portals: arm once you walk away, then stepping on one takes you to the fountain
  for (const P of w.portals) {
    const pd = Math.hypot(p.x - P.x, p.y - P.y);
    if (pd > 40) P.armed = true;
    if (P.armed && pd < 12 && !p.dead) { sendHome(w, p); game.toast('Back in town', '#ffe9a8'); return; }
  }
  if (w.reviveT != null) {
    w.reviveT -= dt;
    if (w.reviveT <= 0) {
      w.reviveT = null;
      revivePlayer(w, p, 1);
      setAnim(p, 'idle', true);
      sendHome(w, p); game.toast(`You wake at home in ${typeof homePlace === 'function' ? homePlace(game.profile) : 'Hearthvale'}`, '#ffe9a8'); if (typeof wakeHint === 'function') wakeHint(game);   // no checkpoints: a defeat always sends you home
    }
  }
}
function drawPortal(P, now) {
  const k = 0.5 + 0.5 * Math.sin(now / 200);
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = `rgba(120,200,255,${0.25 + 0.35 * k - i * 0.08})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(P.x, P.y, 13 + i * 4 + k * 2, 5 + i * 1.5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = `rgba(160,220,255,${0.15 + 0.15 * k})`;
  ctx.fillRect(P.x - 9, P.y - 40, 18, 40);
  text(P.label || 'Town', P.x, P.y - 46, '#bfe6ff', 8);
}
// Minimap of the whole overworld: regions, bridges, portals, monsters, you
// C9 (2026-11-27): drawMinimap() removed here, it was never called.

function townInteract(game, w) {
  const p = w.player;
  let best = null, bd = 30;
  for (const a of w.actors) if (a.role && !a.away) { const d = dist(a, p); if (d < bd) { bd = d; best = a; } }
  if (!best && !w.interior && Math.hypot(ALTAR_W.x - p.x, ALTAR_W.y - p.y) < 80) best = { role: 'altar', label: 'Fusion Fountain' };
  if (!best) return false;
  if (storyTalk(game, w, best)) return true;   // the main quest's givers (chapters.js)
  if (best.role === 'grandpa') { grandpaVisit(game); return true; }   // (homelife.js)
  if (best.role === 'partner') { partnerChat(game, best); return true; }
  if (best.role === 'raid' && typeof raidMenu === 'function') { game.openMenu(raidMenu()); return true; }   // (raids.js)
  if (best.role === 'collector') { game.openMenu(curioMenu()); return true; }   // (curios.js)
  if (best.role === 'angler') { game.openDialog(best.label, 'The lake is quiet tonight or noon, it makes no odds. Sit down, the rod is yours.', null); game.menu.onDone = () => game.openMenu(lakeFish()); return true; }
  if (favourTalk(game, best)) return true;        // a small favour for today (folkday.js)
  if (townLifeTalk(game, w, best)) return true;   // the towns' people and pastimes (townlife.js)
  if (tentTalk(game, w, best)) return true;       // whoever lives in a camp (tentfolk.js)
  if (treeTalk(game, w, best)) return true;       // whoever lives in a hollow tree (sidequests.js)
  game.openDialog(best.label || 'Villager', (best.role === 'folk' && typeof lookCompliment === 'function' && lookCompliment(game, best)) || best.line || NPC_LINES[best.role] || HOUSE_LINES[best.role], best.role);   // (plain folk notice a new look: lookchat.js)
  return true;
}

// ================================================================ ARENA (PvP): the Sun Temple
// The ranked arena is built from the game's own pixel art (map arena2, see worldgen.js): the sandstone temple court
// with its winged statue and twin pools at the north end, a wide duelling floor laid in temple stone with a
// patterned ring, side walls and a south rampart. A crowd of townsfolk lines the north wall and the rampart and
// jumps when the blows land; red and blue banners hang over the court; warm sunbeams slant across the stone; glowing rings mark each fighter's start; confetti falls on a K.O.
const ARENA_M = () => MAPS.arena2;
const ARENA_W = ARENA2.W * T, ARENA_H = ARENA2.H * T, ARENA_ZOOM = 1.15;
const ARENA_START = [{ x: ARENA2.p1[0] * T + 8, y: ARENA2.p1[1] * T + 8 }, { x: ARENA2.p2[0] * T + 8, y: ARENA2.p2[1] * T + 8 }];
// the whole arena (ground + every object) as one picture, for the hub backdrop
let ARENA_BG = null;
function renderArenaBg() {
  const M = ARENA_M(), c = document.createElement('canvas'); c.width = ARENA_W; c.height = ARENA_H;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  g.drawImage(mapBg('arena2'), 0, 0);
  const oimg = img(D.objects.img);
  for (const [bank, fi, x, y] of M.objB.slice().sort((a, b) => a[3] - b[3])) { if (FIRE_BANKS.has(pad3(bank))) continue; const r = objRec(pad3(bank), fi); if (r) g.drawImage(oimg, r[0], r[1], r[2], r[3], x + r[4], y + r[5], r[2], r[3]); }
  return c;
}
// spectators: three tiers of the north stands (the royal box left empty for its shrine), the south stands and rampart,
// and up on the side stands
function arenaCrowd() {
  const out = [], ids = ['100', '101', '102', '103', '106', '107', '108', '109', '110', '113', '115', '116', '117', '118', '120', '121'].filter(n => D.npcs[n]);
  const r = rng(9);
  for (const row of [1, 2, 3]) for (let x = 1; x < ARENA2.W - 1; x++) {
    if (x >= ARENA2.box.x0 && x <= ARENA2.box.x1) continue;
    if (r() < 0.78) out.push({ npc: ids[Math.floor(r() * ids.length)], x: x * T + 8 + (r() - 0.5) * 6, y: row * T + 12, dir: 2, ph: r() * 6 });
  }
  for (let x = 1; x < ARENA2.W - 1; x++) for (const row of [24, 25]) if (r() < 0.75) out.push({ npc: ids[Math.floor(r() * ids.length)], x: x * T + 8 + (r() - 0.5) * 8 + (row === 26 ? 6 : 0), y: row * T + 12, dir: 0, ph: r() * 6 });
  for (let y = 5; y < 24; y += 1) for (const [x, dir] of [[0.9, 1], [ARENA2.W - 0.9, 3]]) if (Math.abs(y - ARENA2.p1[1] + 0.5) > 1.5 && r() < 0.7) out.push({ npc: ids[Math.floor(r() * ids.length)], x: x * T + (r() - 0.5) * 6, y: y * T + 10, dir, ph: r() * 6 });   // up on the side walls
  return out.sort((a, b) => a.y - b.y);
}
const ARENA_BANNERS = [[3, '#b8262a'], [13, '#b8262a'], [20, '#2a56c0'], [30, '#2a56c0']];   // on the north pit wall, between the shields
function drawArenaBehind(w, now) {
  const p = 0.5 + 0.5 * Math.sin(now / 600);
  // (the fighters' glowing start rings were removed on 2026-11-20, the user: "remove that in ranked fights")
  // banners hanging on the north pit wall
  for (const [tx, col] of ARENA_BANNERS) {
    const x = tx * T + 2, y = 4 * T + 2, sway = Math.round(Math.sin(now / 900 + tx) * 1);
    ctx.fillStyle = '#3a2410'; ctx.fillRect(x - 2, y - 2, 16, 2);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 12, y); ctx.lineTo(x + 12 + sway, y + 26); ctx.lineTo(x + 6 + sway, y + 21); ctx.lineTo(x + sway, y + 26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x + 9, y, 3, 22);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 5 + sway, y + 7, 2, 7); ctx.fillRect(x + 3 + sway, y + 9, 6, 2);
  }
}
function drawArenaDecor(w, now) {
  const hype = (w.hitStop > 0 || w.shake > 1 || w.slowmo > 0);
  // the crowd (drawn over the walls, under the HUD)
  if (!w.crowd) w.crowd = arenaCrowd();
  for (const s of w.crowd) {
    const bank = D.npcs[s.npc], seq = bank.anims.idle[s.dir] || bank.anims.idle[2], e = seqFrame(seq, now + s.ph * 300, true);
    const hop = Math.max(0, Math.sin(now / (hype ? 90 : 260) + s.ph)) * (hype ? 4 : 1.2);
    drawBankFrame(bank, e, Math.round(s.x), Math.round(s.y - hop));
  }
  // warm sunbeams slanting across the stone
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const x0 = 60 + i * 130 + Math.sin(now / 4000 + i) * 10, a = 0.05 + 0.025 * Math.sin(now / 1500 + i * 2);
    const g = ctx.createLinearGradient(x0, 0, x0 + 120, ARENA_H); g.addColorStop(0, `rgba(255,230,170,${a * 1.6})`); g.addColorStop(1, 'rgba(255,230,170,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + 34, 0); ctx.lineTo(x0 + 150, ARENA_H); ctx.lineTo(x0 + 100, ARENA_H); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // confetti rains down after a K.O.
  if (w.slowmo > 0 || w.confetti > 0) {
    w.confetti = w.slowmo > 0 ? 2500 : w.confetti - 16;
    const cr = rng(7), cols = ['#ff5a4e', '#4ea8ff', '#ffd23f', '#ffffff', '#8fffb0', '#c890ff'];
    for (let i = 0; i < 90; i++) {
      const x0 = cr() * ARENA_W, sp = 30 + cr() * 40, ph = cr() * 1000;
      const yy = ((now + ph * 10) / 1000 * sp) % (ARENA_H + 20) - 10, xx = x0 + Math.sin(now / 300 + ph) * 8;
      ctx.fillStyle = cols[i % cols.length]; ctx.fillRect(Math.round(xx), Math.round(yy), 2, 2);
    }
  }
}
function makeArena(game, prA, prB, cpu) {
  const w = mapWorld('arena2');
  w.name = 'Sun Temple Arena'; w.zoom = ARENA_ZOOM; w.arena = true;
  const base = w.blocked;
  w.blocked = (x, y, a) => !(a && a.state === 'air') && (y > ARENA2.pit.y1 * T + 12 || base(x, y, a));   // nobody climbs into the south stands
  w.decor = drawArenaDecor; w.decorBehind = drawArenaBehind;
  const p1 = makePlayerActor(prA, 0, ARENA_START[0].x, ARENA_START[0].y), p2 = makePlayerActor(prB, 1, ARENA_START[1].x, ARENA_START[1].y);
  p1.dir = 1; p2.dir = 3; p1.marker = '#ff5a4e'; p2.marker = '#4ea8ff'; p1.pvp = 0; p2.pvp = 1;
  w.actors.push(p1, p2);
  w.player = p1; w.p2 = p2; w.cpu = cpu;
  spawnFamiliars(w, p1); spawnFamiliars(w, p2);
  return w;
}

// CPU opponent input for the arena
function cpuInput(w, me, foe, dt) {
  const ai = me.cpu || (me.cpu = { think: 0, mx: 0, my: 0, atk: false });
  const sk = (window.GAME && GAME.arena && GAME.arena.cpuSkill) || 1;   // ranked rivals: sharper in higher leagues
  ai.think -= dt * (0.7 + 0.3 * sk);
  const dx = foe.x - me.x, dy = foe.y - me.y, d = Math.hypot(dx, dy);
  const inp = { mx: ai.mx, my: ai.my, atk: false, spell: [false, false, false], fusion: false };
  if (ai.think <= 0) {
    ai.think = rand(110, 260);
    const retreat = me.hp < me.maxHp * 0.3 && Math.random() < 0.3;
    if (Math.abs(dx) > Math.abs(dy)) { ai.mx = Math.sign(dx); ai.my = Math.abs(dy) > 6 ? Math.sign(dy) : 0; }
    else { ai.my = Math.sign(dy); ai.mx = Math.abs(dx) > 6 ? Math.sign(dx) : 0; }
    if (retreat) { ai.mx = -ai.mx; ai.my = -ai.my; }
    if (d < 26 && !retreat) ai.mx = ai.my = 0;
    ai.atk = d < 36;
  }
  inp.mx = ai.mx; inp.my = ai.my;
  inp.atk = ai.atk && Math.random() < 0.09 * sk;
  if (d < 150 && Math.random() < 0.012 * sk) inp.spell[randi(0, 2)] = true;
  if (me.state === 'attack' && me.hitLanded && Math.random() < 0.05 * sk) inp.spell[randi(0, 2)] = true;
  if (!(me.layerCd > 0) && !(me.transcend > 0) && d < 80 && Math.random() < 0.01) inp.layer = true;
  if (me.transcend > 0 && d < 140 && Math.random() < 0.02) {   // CPU layers whatever is ready
    me.layerSel = [0, 1, 2].map(i => !!me.spells[i] && !(me.cds[i] > 0)).concat([!!me.fusion && !me.fusionUsed]);
    inp.layer = true;
  }
  // raise a guard against melee now and then (held for a moment)
  if (ai.blockT > 0) { ai.blockT -= dt; inp.block = true; inp.mx = Math.sign(dx); inp.my = 0; }
  else if (d < 40 && foe.state === 'attack' && Math.random() < 0.04 * sk) ai.blockT = rand(300, 700);
  // dodge incoming attacks/spells now and then
  if (d < 50 && (foe.state === 'attack' || foe.state === 'cast') && Math.random() < 0.06 * sk) {
    inp.dash = true; inp.mx = -Math.sign(dx) || 1; inp.my = Math.random() < 0.5 ? -1 : 1;
  }
  return inp;
}

;
//# sourceMappingURL=zch_04.js.map
