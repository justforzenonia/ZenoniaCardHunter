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
