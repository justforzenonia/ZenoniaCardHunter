'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_08.js'] = 1;
// ==== js/villagegrass.js ====
'use strict';
// HEARTHVALE'S GROUND LIKE THE ORIGINALS (2026-11-18, Hearthvale hand-built in the original towns' style): its grass was one flat
// tile. Like the Wilds' green areas (fieldpatches.js), it now gets the originals' little things (small flowers, pebbles, tufts) at
// the originals' rates, as single overlay tiles from tiles_1. Kept off the sand lanes and plaza (painted over
// the tiles: world.js paintSand), the farm plots, the terrace (worldgen.js HV_TERRACE) and anything solid. Seeded, so it is the
// same every visit. Runs at start-up, before the town's ground picture is first drawn.
function villageGrass() {
  const M = MAPS.vtown, V = VILLAGE; if (!M || M.tileset !== 1 || typeof fpatchLay !== 'function') return;
  let s = 0x5ea7a1; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296), rr = (a, b) => a + rnd() * (b - a);
  const SH = M.sandShapes || [], T0 = typeof HV_TERRACE !== 'undefined' ? HV_TERRACE : null;
  const sand = (x, y, m) => SH.some(q => q[0] === 'rect' ? x >= q[1] - m && x <= q[3] + m && y >= q[2] - m && y <= q[4] + m : ((x - q[1]) / (q[3] + m)) ** 2 + ((y - q[2]) / (q[4] + m)) ** 2 <= 1);
  const plot = (x, y) => V.plots.some(([px, py]) => x >= px - 1 && x <= px + 2 && y >= py - 1 && y <= py + 2);
  const terr = (x, y) => T0 && x >= T0.x - 1 && x <= T0.x + T0.w && y >= T0.y - 1 && y <= T0.y + T0.h;
  const base = (x, y) => x >= 0 && y >= 0 && x < M.w && y < M.h && (M.ground[y * M.w + x] & 0xff) - 1 === 0;
  const allow = (x, y) => base(x, y) && y < V.shoreY && !sand(x + 0.5, y + 0.5, 0.9) && !plot(x, y) && !terr(x, y);
  // (the originals' darker grass rings were tried here too, 2026-11-18: on Hearthvale's small tree patches the fitting left hard
  // straight sides (full dark tiles beside plain grass, a pair the originals allow but rarely show), which read as boxes. Left out.)
  // the little things, on open cells (not beside anything solid), never over something already laid
  const kind = t => t === 0 ? 'l' : null;
  for (let y = 1; y < V.shoreY; y++) for (let x = 1; x < M.w - 1; x++) {
    const i = y * M.w + x; if (M.solid[i] || (M.overlay[i] & 0xff) || !M.reach[i] || !allow(x, y)) continue;
    if (sand(x + 0.5, y + 0.5, 0.9) || plot(x, y) || terr(x, y)) continue;
    if (M.solid[i - 1] || M.solid[i + 1] || M.solid[i - M.w] || M.solid[i + M.w]) continue;
    const k = kind((M.ground[i] & 0xff) - 1), B = k && FPATCH.bits[k]; if (!B || rnd() >= B[0]) continue;
    M.overlay[i] = fpatchMix(B[1], rnd()) + 1;
  }
}
try { villageGrass(); } catch (e) { console.warn('villagegrass:', e); }

;
// ==== js/hearth088.js ====
'use strict';
// HEARTHVALE ON MAP 088'S GROUND (2026-12-04, the user: "the cream walk way layout in the towns i dont like it", "use the grass in
// image for the begginer town" and "and the same ground tileset", the picture being Zenonia 1's windmill town, map 088, tileset 7;
// then BUILD IT on the mock-up _mockups/hearth_088_ground.jpg). Hearthvale's ground picture (world.js renderMapBgSteps) is drawn
// tile by tile, then its road, plaza and lanes (MAPS.vtown.sandShapes) are painted over as soft cream sand (paintSand). For
// Hearthvale that last step is replaced by this:
//   1 GRASS: every cell of the old plain grass (tileset 1, tile 0, or any tile at least 90% of its colours) gets 088's grass
//     (104 / 105, mixed). In every other tile laid on the grass (an edge piece, a flower, a pebble: villagegrass.js) the old grass
//     colours are cut out and the tile is laid back over the new grass, so nothing sits on a square of the old lime green.
//   2 CLIFFS: the lake shore (rows VILLAGE.lakeY-2 and -1: tileset 1's 107/108 over 117/118) becomes 088's shore cliff (overlays
//     120/121 over 78/79 on its grass, 088 rows 28-29); the raised garden's front (the same tiles higher up) becomes 088's terrace
//     face (128/127 over 138/137, 088 rows 7-8). 088 has no cliff side pieces, so the garden's sides keep tileset 1's.
//   3 ROADS: 088's sandy road laid as 088 lays it. The road is a set of full-sand cells P (the old shapes shrunk half a tile, run on
//     to the gates at both ends); a grass cell beside P takes 088's edge piece for that side (sand on P's side, grass on its own),
//     one touching P only across a corner takes the matching corner speck, one with P on two sides turning a corner the inner
//     corner. From map 088's own grid (ground ids):
//       P 102/103 · P to the south 93/94 · north 83/84 · east 89/99 · west 88/98 · P east+south 95 · west+south 92
//       P only at the SE corner 86 · SW 87 · NE 96 · NW 97 (P north+east or north+west: 088 has no piece, sand 103)
// Only the picture changes: the shapes stay as they are for everything that asks where the road is (props, folk, farm). The town
// is not drawn before tileset 7 has loaded (world.js bank088Wait holds the chunks); a picture made earlier (props.js reads the
// ground once) is dropped and drawn again when it has.
const H088 = { on: true, ts: 7, shrink: 0.5, grass: [104, 105], road: [102, 103], plainShare: 0.9, edgeShare: 0.05, stale: false,
  shore: [[120, 121], [78, 79]], terrace: [[128, 127], [138, 137]], cliffTop: new Set([107, 108]), cliffFoot: new Set([117, 118]), cache: null };
const h088Hash = (x, y) => { let h = (x * 374761393 + y * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return (h ^ (h >>> 16)) / 4294967296; };
// the old grass's colours and the cut-out tiles, worked out once from tileset 1
function h088Art() {
  if (H088.cache) return H088.cache;
  const t7 = tilesetImg(H088.ts), t1 = tilesetImg(1); if (!t7 || !TILESET_FIX[H088.ts] || !t1 || !TILESET_FIX[1]) return null;
  const c1 = document.createElement('canvas'); c1.width = t1.width; c1.height = t1.height;
  const x1 = c1.getContext('2d', { willReadFrequently: true }); x1.drawImage(t1, 0, 0);
  const px = t => x1.getImageData((t % 16) * T, Math.floor(t / 16) * T, T, T), key = (d, k) => (d[k] << 16) | (d[k + 1] << 8) | d[k + 2];
  const P0 = new Set(); { const d = px(0).data; for (let k = 0; k < d.length; k += 4) P0.add(key(d, k)); }
  const share = {}, cut = {};
  const shareOf = t => { if (!(t in share)) { const d = px(t).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (P0.has(key(d, k))) n++; share[t] = n / (T * T); } return share[t]; };
  const cutOf = t => { if (cut[t]) return cut[t]; const id = px(t); for (let k = 0; k < id.data.length; k += 4) if (P0.has(key(id.data, k))) id.data[k + 3] = 0;
    const c = document.createElement('canvas'); c.width = c.height = T; c.getContext('2d').putImageData(id, 0, 0); SOFT_ART.add(c); return (cut[t] = c); };
  return (H088.cache = { t7, shareOf, cutOf });
}
function hearth088Paint(g, M, A) {
  const W = M.w, H = M.h, t7 = A.t7, put = (t, x, y) => g.drawImage(t7, (t % 16) * T, Math.floor(t / 16) * T, T, T, x * T, y * T, T, T);
  const gt = (x, y) => (M.ground[y * W + x] & 0xff) - 1, pick = (a, x, y) => a[h088Hash(x, y) < 0.5 ? 0 : 1];
  // 1 the grass
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, t = gt(x, y), ov = (M.overlay[i] & 0xff) - 1; if (t < 0) continue;
    const s = A.shareOf(t);
    if (s >= H088.plainShare) put(pick(H088.grass, x, y), x, y);
    else if (s > H088.edgeShare) { put(pick(H088.grass, x, y), x, y); g.drawImage(A.cutOf(t), x * T, y * T); }
    else continue;
    if (ov >= 0) g.drawImage(A.cutOf(ov), x * T, y * T);
  }
  // 2 the cliffs
  const shoreY = VILLAGE.lakeY - 2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = gt(x, y), set = y >= shoreY ? H088.shore : H088.terrace;
    if (H088.cliffTop.has(t)) { put(H088.grass[1], x, y); put(set[0][x % 2], x, y); }
    else if (H088.cliffFoot.has(t)) { put(H088.grass[0], x, y); put(set[1][x % 2], x, y); }
  }
  // 3 the roads
  const k = H088.shrink, S = (M.sandShapes || []).map(s => s[0] === 'rect' ? ['rect', s[1] + k, s[2] + k, s[3] - k, s[4] - k] : ['ellipse', s[1], s[2], s[3] - k, s[4] - k]);
  const inS = (x, y) => S.some(s => s[0] === 'rect' ? x >= s[1] && x <= s[3] && y >= s[2] && y <= s[4] : ((x - s[1]) / s[3]) ** 2 + ((y - s[2]) / s[4]) ** 2 <= 1);
  const grassy = (x, y) => x >= 0 && y >= 0 && x < W && y < H && A.shareOf(Math.max(0, gt(x, y))) >= H088.plainShare && gt(x, y) >= 0;
  const P = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (grassy(x, y) && inS(x + 0.5, y + 0.5)) P[y * W + x] = 1;
  for (let y = 0; y < H; y++) for (const [e, n] of [[0, 1], [W - 1, W - 2]]) if (P[y * W + n] && grassy(e, y)) P[y * W + e] = 1;   // (on to the gates)
  const p = (x, y) => x >= 0 && y >= 0 && x < W && y < H && P[y * W + x] === 1;
  // (no piece is sand on two opposite sides: such a one-cell gap is road)
  for (let r = 0; r < 3; r++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!p(x, y) && grassy(x, y) && ((p(x, y - 1) && p(x, y + 1)) || (p(x - 1, y) && p(x + 1, y)))) P[y * W + x] = 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!grassy(x, y)) continue;
    if (p(x, y)) { put(pick(H088.road, x, y), x, y); continue; }
    const n = p(x, y - 1), s2 = p(x, y + 1), w2 = p(x - 1, y), e = p(x + 1, y); let t = null;
    if (s2 && e) t = 95; else if (s2 && w2) t = 92; else if (n && (e || w2)) t = 103;
    else if (s2) t = x % 2 ? 93 : 94; else if (n) t = x % 2 ? 83 : 84; else if (e) t = y % 2 ? 89 : 99; else if (w2) t = y % 2 ? 88 : 98;
    else if (p(x + 1, y + 1)) t = 86; else if (p(x - 1, y + 1)) t = 87; else if (p(x + 1, y - 1)) t = 96; else if (p(x - 1, y - 1)) t = 97;
    if (t == null) continue;
    put(t, x, y);
    const ov = (M.overlay[y * W + x] & 0xff) - 1; if (ov >= 0) g.drawImage(A.cutOf(ov), x * T, y * T);   // (a flower by the road stays)
  }
}
{
  const base = paintSand;
  paintSand = function (g, shapes, ...rest) {
    const M = typeof MAPS !== 'undefined' && MAPS.vtown;
    if (H088.on && M && shapes === M.sandShapes) {
      const A = h088Art(); if (A) return hearth088Paint(g, M, A);
      H088.stale = true;   // (drawn the old way for now; dropped and drawn again once tileset 7 is in)
    }
    return base(g, shapes, ...rest);
  };
}
// the lake shore along Hearthvale's south edge (world.js paintOverworld 2a: Zenonia 2's lime, pale and navy bands) is left out: 088's
// shore cliff already ends in its own foam, and the bands sat out in the water below it as a stripe
{
  const base = edgeShore;
  edgeShore = function (g, x, w, y, dir, ...rest) {
    const R = H088.on && typeof REGIONS !== 'undefined' && REGIONS.find(r => r.map === 'vtown');
    if (R && dir === 1 && x === R.ox * T && w === R.w * T && y === (R.oy + VILLAGE.lakeY) * T) return;
    return base(g, x, w, y, dir, ...rest);
  };
}
// a picture of Hearthvale made before tileset 7 was in is dropped (with the world chunks it was painted into), once it is
{
  const tick = () => {
    if (!h088Art()) { setTimeout(tick, 400); return; }
    if (!H088.stale) return;
    H088.stale = false;
    try { delete MAP_BG.vtown; MAP_BG_USED.delete('vtown'); } catch (e) {}
    try { if (typeof GROUND_PX !== 'undefined') delete GROUND_PX.vtown; } catch (e) {}
    try { const w = window.GAME && GAME.world, R = REGIONS.find(r => r.map === 'vtown'); if (w && w.bg && w.bg.chunks && R) for (const ch of w.bg.chunks) if (ch.x < (R.ox + R.w) * T && ch.x + ch.w > R.ox * T && !ch.job) ch.c = null; } catch (e) {}   // (a chunk still being painted is left to finish: it paints after the wait, with tileset 7)
  };
  tilesetImg(H088.ts); setTimeout(tick, 400);
}

;
// ==== js/frostroad.js ====
'use strict';
// FROSTMERE'S COBBLED ROAD (2026-12-07, the user: "Zone 3 town path looks bad the path in the towns look bad"). Frostmere's road,
// square and door steps (MAPS.otown3.sandShapes, worldgen.js buildOutpostMap) were painted by paintSand as the town's own snow
// tile under a pale blue tint with a drawn white rim: smooth shapes that barely showed on the snow. They are laid instead with
// the snow tileset's own cobbled path (tileset 6), piece by piece, as the Frozen Abyss maps lay it:
//   cobbles 73 · snow above 67/68 · below 77/78 · left 99/101 · right 98/100 (the pairs mixed)
//   outer corners (the road only across a corner) 66 NW-of-road, 69 NE, 76 SW, 79 SE
//   inner corners (the road on two sides) 97 road S+E, 96 S+W, 95 N+E, 94 N+W
// The pieces' own snow is flat cyan (the abyss floor); the town's snow is white, so that cyan is cut out of each piece and the
// piece laid over the cell's own snow tile. The road is the old shapes shrunk a whole tile (the edge pieces are half cobbles; half a tile left a dark band 5 rows deep),
// run on to the gates at both ends. Only the picture changes: everything that asks where the road is still reads the shapes.
const FROAD = { on: true, ts: 6, core: 73, shrink: 1, snow: 75, cache: null };
const froadHash = (x, y) => { let h = (x * 374761393 + y * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return (h ^ (h >>> 16)) / 4294967296; };
// the pieces with the abyss's cyan snow cut out (worked out once from tileset 6)
function froadArt(ts) {
  if (FROAD.cache) return FROAD.cache;
  const c = document.createElement('canvas'); c.width = ts.width; c.height = ts.height;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(ts, 0, 0);
  const px = t => x.getImageData((t % 16) * T, Math.floor(t / 16) * T, T, T), key = (d, k) => (d[k] << 16) | (d[k + 1] << 8) | d[k + 2];
  const cyan = new Set(); { const d = px(FROAD.snow).data; for (let k = 0; k < d.length; k += 4) cyan.add(key(d, k)); }
  const cut = {};
  const cutOf = t => { if (cut[t]) return cut[t]; const id = px(t); for (let k = 0; k < id.data.length; k += 4) if (cyan.has(key(id.data, k))) id.data[k + 3] = 0;
    const o = document.createElement('canvas'); o.width = o.height = T; o.getContext('2d').putImageData(id, 0, 0); SOFT_ART.add(o); return (cut[t] = o); };
  return (FROAD.cache = { cutOf });
}
function frostRoadPaint(g, M, shapes, ts) {
  const A = froadArt(ts), W = M.w, H = M.h, sh = FROAD.shrink, base = M.frostBase;
  const put = (t, x, y) => g.drawImage(ts, (t % 16) * T, Math.floor(t / 16) * T, T, T, x * T, y * T, T, T);
  const gt = (x, y) => (M.ground[y * W + x] & 0xff) - 1;
  const snowy = (x, y) => x >= 0 && y >= 0 && x < W && y < H && gt(x, y) === base;
  const inS = (x, y) => shapes.some(s => s[0] === 'rect' ? x >= s[1] + sh && x <= s[3] - sh && y >= s[2] + sh && y <= s[4] - sh
    : ((x - s[1]) / Math.max(0.5, s[3] - sh)) ** 2 + ((y - s[2]) / Math.max(0.5, s[4] - sh)) ** 2 <= 1);
  const P = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (snowy(x, y) && inS(x + 0.5, y + 0.5)) P[y * W + x] = 1;
  for (let y = 0; y < H; y++) for (const [e, n] of [[0, 1], [W - 1, W - 2]]) if (P[y * W + n] && snowy(e, y)) P[y * W + e] = 1;   // (on to the gates)
  const p = (x, y) => x >= 0 && y >= 0 && x < W && y < H && P[y * W + x] === 1;
  // (no piece has cobbles on two opposite sides: such a one-cell gap is road)
  for (let r = 0; r < 3; r++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!p(x, y) && snowy(x, y) && ((p(x, y - 1) && p(x, y + 1)) || (p(x - 1, y) && p(x + 1, y)))) P[y * W + x] = 1;
  const mix = (a, b, x, y) => froadHash(x, y) < 0.5 ? a : b;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!snowy(x, y)) continue;
    if (p(x, y)) { put(FROAD.core, x, y); continue; }
    const n = p(x, y - 1), s = p(x, y + 1), w = p(x - 1, y), e = p(x + 1, y); let t = null;
    if (s && e) t = 97; else if (s && w) t = 96; else if (n && e) t = 95; else if (n && w) t = 94;
    else if (s) t = mix(67, 68, x, y); else if (n) t = mix(77, 78, x, y); else if (e) t = mix(99, 101, x, y); else if (w) t = mix(98, 100, x, y);
    else if (p(x + 1, y + 1)) t = 66; else if (p(x - 1, y + 1)) t = 69; else if (p(x + 1, y - 1)) t = 76; else if (p(x - 1, y - 1)) t = 79;
    if (t == null) continue;
    g.drawImage(A.cutOf(t), x * T, y * T);
  }
}
{
  const base = paintSand;
  paintSand = function (g, shapes, ts, ...rest) {
    const M = typeof MAPS !== 'undefined' && MAPS.otown3;
    if (FROAD.on && M && M.frostBase != null && shapes === M.sandShapes && ts) return frostRoadPaint(g, M, shapes, ts);
    return base(g, shapes, ts, ...rest);
  };
}

;
//# sourceMappingURL=zch_08.js.map
