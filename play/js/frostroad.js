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
