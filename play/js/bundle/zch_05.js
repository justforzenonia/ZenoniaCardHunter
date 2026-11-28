'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_05.js'] = 1;
// ==== js/plateaus.js ====
'use strict';
// PLATEAUS: a second level of walking ground in the Wilds. A plateau is high ground built from the game's own cliff tiles
// (the same pieces the original maps use for their raised terraces, tiles_1): a grassy lip along its top edge, cliff sides,
// a two-tile rock face along its south side, and grass stairs cut into that face. Its rim and face are solid, so the only
// way up or down is the stairs: the high ground is its own level, fenced off from the ground below.
//
// They are stamped into the region maps right after the world is built (before any map is painted), chosen by the world
// seed, so every player in an online room gets the same ones. A region whose map is shared with another region gets its
// own copy first. They are in the grass lands (Verdant Fields, Twilight Grove) and the ice lands of the Frozen Abyss: about
// two maps in five have one.
const PLAT = {
  w: [12, 20], h: [8, 11],                // size in tiles, rim and face included (the ice set adds a row for its taller face; was 12-16 x 8-10 until 2026-11-13)
  isles: { w: [11, 13], h: [6, 8], share: 0.75 },   // (many of its maps have no room, so more of them try)       // Skyreach Isles' smaller ones (its islands are small)
  margin: 3,                              // open ground kept all round it
  share: 0.85,                            // the part of the maps that have one (0.4 until 2026-11-13: the user found the zones flat)
  second: 0.5,                            // the chance a map with one tries for a second, apart from the first
  edgeGap: 8,                             // tiles kept clear of a map's left and right edges (where crossings and bridges are)
  list: [],                               // the plateaus placed: { x, y, w, h, f, sx, map } in world tiles (f: face rows, sx: the stairs' left column)
  walls: new Set(),                       // their rim and face cells (world index), kept solid by openBareWalls (world.js)
};
// THE PIECE SETS, one per tileset, read off that tileset's own original terraces. A cell is { g: ground tile, o: overlay tile }
// (a missing g means the map's floor). top: the edge along the north side; sideL / sideR: the cliff sides (cycled down the
// rows); face: its rows from top to bottom, each with left end, middle pieces (cycled) and right end; stairs: per face row, the
// two stair cells; base: overlays on the floor in the row below the face (its shadow), if the set has one.
const IP = t => 144 + [76, 77, 78, 79, 86, 96, 89, 99, 106, 107, 108, 109, 116, 117, 118, 119, 56, 57, 66, 67].indexOf(t);   // (IP: world.js ISLES_PIECES)
const PC = (g, o) => ({ g, o }), DP = t => 176 + [76, 77, 78, 79, 86, 96, 89, 99, 106, 107, 108, 109, 116, 117, 118, 119, 56, 57, 66, 67].indexOf(t);   // (DP: world.js DESERT_PIECES)
const PLAT_SETS = {
  1: {   // the grass lands (Verdant Fields, Twilight Grove): tiles_1, from z0c and the town map
    top: { l: PC(undefined, 76), m: [PC(undefined, 77), PC(undefined, 78)], r: PC(undefined, 79) },
    sideL: [PC(86), PC(96)], sideR: [PC(89), PC(99)],
    face: [{ l: PC(86, 106), m: [PC(107), PC(108)], r: PC(89, 109) },     // the face ends are laid over the sides, as the originals do
           { l: PC(96, 116), m: [PC(117), PC(118)], r: PC(99, 119) }],
    stairs: [[PC(56), PC(57)], [PC(66), PC(67)]],
    flower: 47,
    deco: { pine: [[1, 2]], shrub: [[11, 0]], bloom: [[1, 3], [11, 1], [43, 0]], flowers: [[66, 0], [66, 1], [66, 2]] },
  },
  3: {   // the Sunscorch Desert: built exactly like the grass plateaus, from the grass pieces recoloured to sand and sandstone
    // (world.js desertPlateauPieces puts them in tiles_3 from slot 176; DP() gives a grass piece's desert slot)
    top: { l: PC(undefined, DP(76)), m: [PC(undefined, DP(77)), PC(undefined, DP(78))], r: PC(undefined, DP(79)) },
    sideL: [PC(DP(86)), PC(DP(96))], sideR: [PC(DP(89)), PC(DP(99))],
    face: [{ l: PC(DP(86), DP(106)), m: [PC(DP(107)), PC(DP(108))], r: PC(DP(89), DP(109)) },
           { l: PC(DP(96), DP(116)), m: [PC(DP(117)), PC(DP(118))], r: PC(DP(99), DP(119)) }],
    stairs: [[PC(DP(56)), PC(DP(57))], [PC(DP(66)), PC(DP(67))]],
    deco: { pine: [[28, 1]], shrub: [[28, 2]], bloom: [[28, 0], [28, 2]], flowers: [[29, 0], [29, 1]] },
  },
  209: {   // Skyreach Isles (2026-11-07): the grass plateau recoloured to cloud ground and lavender cloud stone (world.js islesPlateauPieces;
    // IP() gives a grass piece's slot in tileset 209). Dressed like the grass lands.
    top: { l: PC(undefined, IP(76)), m: [PC(undefined, IP(77)), PC(undefined, IP(78))], r: PC(undefined, IP(79)) },
    sideL: [PC(IP(86)), PC(IP(96))], sideR: [PC(IP(89)), PC(IP(99))],
    face: [{ l: PC(IP(86), IP(106)), m: [PC(IP(107)), PC(IP(108))], r: PC(IP(89), IP(109)) },
           { l: PC(IP(96), IP(116)), m: [PC(IP(117)), PC(IP(118))], r: PC(IP(99), IP(119)) }],
    stairs: [[PC(IP(56)), PC(IP(57))], [PC(IP(66)), PC(IP(67))]],
    deco: { pine: [[1, 2]], shrub: [[11, 0]], bloom: [[1, 3], [11, 1], [43, 0]], flowers: [[66, 0], [66, 1], [66, 2]] },
  },
  6: {   // the Frozen Abyss's ice lands: tiles_6, from the freestanding snow blocks of z3e and the terraces of z3
    top: { l: PC(undefined, 0), m: [PC(undefined, 2)], r: PC(undefined, 5) },
    sideL: [PC(0, 10)], sideR: [PC(5, 15)],
    face: [{ l: PC(30), m: [PC(31), PC(32), PC(33), PC(34)], r: PC(35) },            // ice wall
           { l: PC(30), m: [PC(4), PC(14), PC(24)], r: PC(35) },                       // ice wall, lower
           { l: PC(64, 40), m: [PC(64, 41), PC(64, 42), PC(64, 43), PC(64, 44)], r: PC(64, 45) }],   // crystals at its foot
    stairs: [[PC(73, 13), PC(73, 13)], [PC(73, 23), PC(73, 23)], [PC(73, 23), PC(73, 23)]],          // white steps
    base: { l: 12, m: [21], r: 22 },                                              // the shadow below the face
    deco: { pine: [[40, 1], [40, 0]], shrub: [[50, 1]], bloom: [[50, 5], [50, 6], [50, 1]], flowers: [[45, 1], [40, 2], [40, 3]] },
  },
};
// a map's plain floor: its most common walkable ground tile with nothing laid over it
function platFloor(M) {
  const n = {}; for (let i = 0; i < M.w * M.h; i++) if (M.reach[i] && !M.solid[i] && !(M.overlay[i] & 0xff)) { const t = (M.ground[i] & 0xff) - 1; if (t >= 0) n[t] = (n[t] || 0) + 1; }
  let best = -1, bn = 0; for (const t in n) if (n[t] > bn) { bn = n[t]; best = +t; } return best;
}
// give a region its own copy of its map (others may share the original)
function platOwnMap(R, tag) {
  const key = R.map, shared = REGIONS.some(q => q !== R && (q.map === key || (q.subs || []).some(u => u.map === key)));
  if (!shared) return MAPS[key];
  const M = MAPS[key], C = { ...M, ground: M.ground.slice(), overlay: M.overlay.slice(), solid: M.solid.slice(), reach: M.reach.slice(), objB: M.objB.map(o => o.slice()) };
  const nk = key + '~' + tag; MAPS[nk] = C; R.map = nk; return C;
}
function platOpen(M, x, y, floor) {
  if (x < 1 || y < 1 || x >= M.w - 1 || y >= M.h - 1) return false;
  const i = y * M.w + x; if ((M.ground[i] & 0xff) - 1 !== floor) return false;
  if (M.reach[i] && !M.solid[i]) return true;
  let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (M.solid[(y + dy) * M.w + x + dx]) n++;
  return n <= 4;   // (a lone rock or a tree's trunk, with open floor round it)
}
// a w x h spot of open floor. Best of all, one backed by the forest: its north edge against the wall of trees along the map's
// back, so it reads as the land rising toward the woods rather than a box set down on the meadow. Its other three sides
// keep a margin of open floor, and it stays clear of the map's sides, bridges and side-area paths.
function platSpot(R, M, w, h, rnd) {
  const floor = platFloor(M); if (floor < 0) return null;
  const m = PLAT.margin, green = (x, y) => (M.waterShapes || []).some(q => ((x + 0.5 - q[1]) / (q[3] + 4)) ** 2 + ((y + 0.5 - q[2]) / (q[4] + 3.5)) ** 2 <= 1);   // (clear of the oases and their shores)
  const isle = M.tileset === 209, open = (x, y) => x >= 1 && y >= 1 && x < M.w - 1 && y < M.h - 1 && M.reach[y * M.w + x] && !M.solid[y * M.w + x];   // (Skyreach Isles: any walkable cloud ground, its tiles vary)
  const ok = (x, y) => (isle ? open(x, y) : platOpen(M, x, y, floor)) && !green(x, y);   // (never over an oasis's green ring)
  const busy = (x0) => WILDS.bridges.some(b => b && b.x1 + 2 >= R.ox + x0 - m && b.x0 - 2 <= R.ox + x0 + w + m) ||
    (R.subs || []).some(u => (u.path || []).some(([px]) => px >= R.ox + x0 - m - 2 && px <= R.ox + x0 + w + m + 2));
  const backed = [], free = [];
  for (let y0 = 2; y0 + h + m + 2 <= M.h; y0++) for (let x0 = PLAT.edgeGap; x0 + w + PLAT.edgeGap <= M.w; x0++) {
    let good = true;
    for (let y = y0; y < y0 + h + m && good; y++) for (let x = x0 - m; x < x0 + w + m; x++) {
      if (y < y0 + 2 && (x < x0 || x >= x0 + w)) continue;   // (beside its back corners the forest may come close)
      if (!ok(x, y)) { good = false; break; }
    }
    if (!good || busy(x0)) continue;
    let wall = 0, open = 0; for (let x = x0; x < x0 + w; x++) { if (!ok(x, y0 - 1)) wall++; for (let y = y0 - m; y < y0; y++) if (ok(x, y)) open++; }
    if (wall >= w * 0.6) backed.push([x0, y0]); else if (open === w * m) free.push([x0, y0]);
  }
  const C = backed.length ? backed : free; return C.length ? C[Math.floor(rnd() * C.length)] : null;
}
// lay the plateau's tiles into the map (and its walls into the world's wall grid)
function platStamp(R, M, S, x0, y0, w, h) {
  const P = PLAT, alt = (a, i) => a[i % a.length], sx = x0 + Math.floor(w / 2) - 1, floor = platFloor(M), F = S.face.length;
  const put = (x, y, c, solid) => {
    const g = c.g == null ? floor : c.g, o = c.o == null ? -1 : c.o, i = y * M.w + x;
    M.ground[i] = (g + 1) | (solid << 8); M.overlay[i] = o >= 0 ? o + 1 : 0; M.solid[i] = solid; M.reach[i] = solid ? 0 : 1;
    const wi = (R.oy + y) * WILDS.w + R.ox + x; WILDS.solid[wi] = solid; if (WILDS.reach) WILDS.reach[wi] = solid ? 0 : 1;
    if (solid) P.walls.add(wi); else P.walls.delete(wi);
  };
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const cx = x - x0, cy = y - y0, L = cx === 0, Rt = cx === w - 1, fr = cy - (h - F);
    if (cy === 0) put(x, y, L ? S.top.l : Rt ? S.top.r : alt(S.top.m, cx), 1);               // the edge along the top
    else if (fr >= 0) { const row = S.face[fr]; put(x, y, L ? row.l : Rt ? row.r : alt(row.m, cx), 1); }   // the face
    else if (L) put(x, y, alt(S.sideL, cy), 1);                                               // the west side
    else if (Rt) put(x, y, alt(S.sideR, cy), 1);                                              // the east side
    else put(x, y, PC(S.topFloor), 0);                                                        // the high ground itself
  }
  for (let k = 0; k < F; k++) for (let j = 0; j < 2; j++) put(sx + j, y0 + h - F + k, S.stairs[k][j], 0);   // the stairs, open both ways
  if (S.flower != null) { let s2 = (x0 * 73856093 ^ y0 * 19349663) >>> 0; const r2 = () => ((s2 = (s2 * 1664525 + 1013904223) >>> 0) / 4294967296);   // a few flowers up top
    for (let k = 0; k < Math.round((w - 2) * (h - F - 2) * 0.06); k++) { const fx = x0 + 1 + Math.floor(r2() * (w - 2)), fy = y0 + 1 + Math.floor(r2() * (h - F - 2)); if (fx === sx || fx === sx + 1) continue; M.overlay[fy * M.w + fx] = S.flower + 1; } }
  for (let y = y0; y <= y0 + h; y++) for (let x = x0 - 1; x <= x0 + w; x++) {   // open floor round its sides and foot (lone rocks there go; the woods behind stay)
    if (y < y0 + h && x >= x0 && x < x0 + w) continue;
    const i = y * M.w + x; if (M.solid[i] || (M.overlay[i] & 0xff)) put(x, y, PC(), 0);
  }
  if (S.base) for (let x = x0; x < x0 + w; x++) if (x < sx || x > sx + 1) { const cx = x - x0; put(x, y0 + h, PC(undefined, cx === 0 ? S.base.l : cx === w - 1 ? S.base.r : alt(S.base.m, cx)), 0); }   // its shadow on the floor
  // nothing left standing on it or in front of its face (trees, rocks, signs)
  const px0 = (x0 - 1) * T, px1 = (x0 + w + 1) * T, py0 = y0 * T, py1 = (y0 + h + 2) * T;   // (trees just behind it stay: their crowns hang over its rim)
  M.objB = M.objB.filter(o => !(o[2] >= px0 && o[2] < px1 && o[3] >= py0 && o[3] < py1));
  platDress(M, S.deco, x0, y0, w, h, F, sx);
  P.list.push({ x: R.ox + x0, y: R.oy + y0, w, h, f: F, sx: R.ox + sx, map: R.map });
}
// DRESSING, with the maps' own objects: a few pines toward its back (their crowns rise over the rim and into the woods), a bush
// or two up top, and flowering bushes and flowers gathered round its front corners and along its foot, so it sits in the land
function platDress(M, D, x0, y0, w, h, F, sx) {
  let s = (x0 * 2654435761 ^ y0 * 40503) >>> 0; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296), pick = a => a[Math.floor(r() * a.length)];
  const add = (o, tx, ty, dx = 0, dy = 0) => M.objB.push([o[0], o[1], Math.round(tx * T + 8 + dx), Math.round(ty * T + 12 + dy)]);
  const stair = tx => tx >= sx - 1 && tx <= sx + 2;
  const nPine = Math.max(2, Math.round(w / 5));   // pines along the back of the top
  for (let k = 0; k < nPine; k++) { let tx = x0 + 1 + Math.round((k + 0.5) * (w - 2) / nPine - 0.5 + (r() - 0.5)); tx = Math.min(x0 + w - 2, Math.max(x0 + 1, tx)); if (Math.abs(tx - (sx + 0.5)) < 2.5) tx = tx <= sx ? sx - 2 : sx + 3; add(pick(D.pine), tx, y0 + 1 + (r() < 0.4 ? 1 : 0), (r() - 0.5) * 6); }   // (the middle of the back is kept for the treasure chest)
  for (const tx of [x0 + 1 + Math.floor(r() * 2), x0 + w - 2 - Math.floor(r() * 2)]) if (!stair(tx)) add(r() < 0.5 ? pick(D.shrub) : pick(D.bloom), tx, y0 + h - F - 2);   // up top, near the front (a row back from the lip, so it stands on the top, not on the cliff edge: 2026-11-07)
  for (const [tx, ty] of [[x0 - 1, y0 + h - 1], [x0 + w, y0 + h - 1], [x0 - 1, y0 + h - F - 1], [x0 + w, y0 + h - F - 1]]) if (r() < 0.85) add(r() < 0.35 ? pick(D.shrub) : pick(D.bloom), tx, ty, (r() - 0.5) * 4 + (tx < x0 ? -7 : 7));   // round its corners (nudged out, clear of the cliff sides: 2026-11-07)
  for (let tx = x0; tx < x0 + w; tx++) if (!stair(tx) && r() < 0.3) add(pick(D.flowers), tx, y0 + h, (r() - 0.5) * 8, -2);   // flowers along its foot
}
// is world tile (tx, ty) on a plateau or within m tiles of one? (landmarks, chests and the like keep clear)
function platNear(tx, ty, m = 0) { return PLAT.list.some(P => tx >= P.x - m && tx < P.x + P.w + m && ty >= P.y - m && ty < P.y + P.h + m); }
// place them through the lands that have a piece set (the grass lands and the ice lands): always one in the map next to
// Hearthvale, then in about two maps out of five (PLAT.share), chosen by the world seed
function placePlateaus() {
  let s = (WORLD_SEED ^ 0x5a17e) >>> 0; const rnd1 = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const lands = REGIONS.filter(r => r.zone >= 0 && PLAT_SETS[regMap(r).tileset] && regMap(r).tileset !== 209).sort((a, b) => b.ox - a.ox);
  // (Skyreach Isles came later: its maps come after all the others, on a stream of their own, so nothing else moved)
  const isles = REGIONS.filter(r => r.zone >= 0 && regMap(r).tileset === 209).sort((a, b) => b.ox - a.ox);
  let s2 = (WORLD_SEED ^ 0x15e5) >>> 0; const rnd2 = () => ((s2 = (s2 * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (const [i, R] of [...lands, ...isles].entries()) {
    const rnd = i < lands.length ? rnd1 : rnd2;
    if (i > 0 && i !== lands.length && rnd() > (i < lands.length ? PLAT.share : PLAT.isles.share)) continue;
    const S = PLAT_SETS[regMap(R).tileset], extra = S.face.length - 2;
    const Z = regMap(R).tileset === 209 ? PLAT.isles : PLAT;   // (the isles' islands are smaller: smaller cliffs)
    const w = Z.w[0] + Math.floor(rnd() * (Z.w[1] - Z.w[0] + 1)), h = Z.h[0] + extra + Math.floor(rnd() * (Z.h[1] - Z.h[0] + 1));
    const M0 = regMap(R); if ((M0.sandShapes || []).length || ((M0.waterShapes || []).length && !M0.grassShapes)) continue;   // (the desert's oases are fine: platSpot keeps clear of them)
    if (typeof ORIG_FIELDS !== 'undefined' && ORIG_FIELDS.flat().includes(String(R.map).split('@')[0])) continue;   // (Zenonia's own maps have their own ledges)
    const at = platSpot(R, M0, w, h + (S.base ? 1 : 0), rnd); if (!at) continue;
    const M = platOwnMap(R, 'p' + PLAT.list.length);
    platStamp(R, M, S, at[0], at[1], w, h);
    if (rnd() < PLAT.second) {   // a second one, somewhere else in the same map: two levels of high ground to explore
      const w2 = Z.w[0] + Math.floor(rnd() * (Z.w[1] - Z.w[0] + 1)), h2 = Z.h[0] + extra + Math.floor(rnd() * (Z.h[1] - Z.h[0] + 1));
      for (let k = 0; k < 6; k++) { const b = platSpot(R, M, w2, h2 + (S.base ? 1 : 0), rnd); if (!b) break; if (platNear(R.ox + b[0], R.oy + b[1], PLAT.margin + 1) || platNear(R.ox + b[0] + w2, R.oy + b[1] + h2, PLAT.margin + 1) || platNear(R.ox + b[0] + w2, R.oy + b[1], PLAT.margin + 1) || platNear(R.ox + b[0], R.oy + b[1] + h2, PLAT.margin + 1)) continue; platStamp(R, M, S, b[0], b[1], w2, h2); break; }
    }
  }
}
try { placePlateaus(); } catch (e) { console.warn('plateaus:', e); }
// (no painted shadow round it: a dark band under the face made it look as if it floated; the face's own tiles carry the height)

// ---- STAGE 3: the high ground's own life
// which level is a spot on? 1 up on a plateau, 0 below, 0.5 on its stairs (between both)
function platLevelAt(x, y) {
  const tx = Math.floor(x / T), ty = Math.floor(y / T);
  for (const P of PLAT.list) {
    if (tx < P.x || tx >= P.x + P.w || ty < P.y || ty >= P.y + P.h) continue;
    if (ty >= P.y + P.h - (P.f || 2) && tx >= P.sx && tx <= P.sx + 1) return 0.5;
    return 1;
  }
  return 0;
}
// are two fighters on different levels (one up top, one below the cliff)? A blade can't reach across; spells and arrows still can
function platApart(a, b) {
  if (!PLAT.list.length) return false;
  const la = platLevelAt(a.x, a.y), lb = platLevelAt(b.x, b.y);
  return la !== 0.5 && lb !== 0.5 && la !== lb;
}
// GUARDS: when you come near a plateau, two or three of the area's monsters are up there (somewhat tougher: they keep the
// treasure). They come back a couple of minutes after they are beaten or left behind.
const PLAT_LIFE = { near: 520, guards: [2, 3], back: 120000, hpMul: 1.25 };
function platRegion(P) { return REGIONS.find(r => r.map === P.map); }
function platGuards(w) {
  const p = w.player; if (!p || !w.overworld || w.interior) return;
  const now = performance.now(); w.platGuardAt = w.platGuardAt || {};
  PLAT.list.forEach((P, i) => {
    const cx = (P.x + P.w / 2) * T, cy = (P.y + P.h / 2) * T; if (Math.abs(p.x - cx) > PLAT_LIFE.near || Math.abs(p.y - cy) > PLAT_LIFE.near) return;
    if (w.actors.some(a => a.platId === i && !a.dead && !a.remove)) return;
    if (now - (w.platGuardAt[i] || -1e9) < PLAT_LIFE.back) return;
    const R = platRegion(P); if (!R || typeof spawnMonster !== 'function') return;
    w.platGuardAt[i] = now;
    const n = PLAT_LIFE.guards[0] + Math.floor(Math.random() * (PLAT_LIFE.guards[1] - PLAT_LIFE.guards[0] + 1));
    for (let k = 0; k < n; k++) {
      const m = spawnMonster(w, R.zone, true, R); if (!m) continue;
      for (let t = 0; t < 30; t++) {   // a free spot on top, away from the stairs and the pines' trunks
        const x = (P.x + 2 + Math.random() * (P.w - 4)) * T, y = (P.y + 2 + Math.random() * (P.h - (P.f || 2) - 3)) * T;
        if (w.blocked(x, y) || Math.abs(x - (P.sx + 1) * T) < 24) continue;
        m.x = x; m.y = y; break;
      }
      if (platLevelAt(m.x, m.y) !== 1) { m.remove = true; continue; }
      m.home = { x: m.x, y: m.y }; m.platId = i; m.maxHp = m.hp = Math.round(m.maxHp * PLAT_LIFE.hpMul);
    }
  });
}
{
  const tp = tendPopulation;
  tendPopulation = (w, dt) => { tp(w, dt); platGuards(w); };
}
// TREASURE: each plateau keeps a chest at the back of its top, between the pines, once a day (rich loot, plus a second roll)
function platChestKey(P) { return P.map + ':' + P.x; }
function platChests(w, game) {
  const pr = game && game.profile, today = typeof dayNo === 'function' ? dayNo() : 0;
  const got = pr && pr.platChest && pr.platChest.day === today ? pr.platChest.got : [];
  PLAT.list.forEach(P => {
    if (got.includes(platChestKey(P))) return;
    const x = (P.sx + 1) * T, y = (P.y + 2) * T + 10, o = makeMapObject([3, 0, x, y]); if (!o) return;
    o.region = platRegion(P); o.platChest = platChestKey(P); w.objects.push(o);
  });
}
{
  const mo = makeOverworld;
  makeOverworld = (game, spawn) => { const w = mo(game, spawn); try { platChests(w, game); } catch (e) {} return w; };
}
// a plateau's chest was opened (props.js openChest): remember it for today, and its extra
function platChestOpened(world, o) {
  {
    const g = window.GAME, pr = g && g.profile; if (!pr) return;
    const today = typeof dayNo === 'function' ? dayNo() : 0;
    if (!pr.platChest || pr.platChest.day !== today) pr.platChest = { day: today, got: [] };
    if (!pr.platChest.got.includes(o.platChest)) pr.platChest.got.push(o.platChest);
    propDrop(world, o.x + 12, o.bottom + 6, false);   // (the high ground's extra)
    g.toast('High ground treasure!', '#ffd23f');
  }
}

// HOPPING DOWN: up on a plateau, lean into its front face or one of its sides for a moment and you hop down in a little arc,
// landing on the ground beside it (never over the back, where the woods are; going up is still by the stairs). Only where
// there is open ground to land on.
const PLAT_HOP = { lean: 260, dur: 420, lift: 10 };
function platAt(x, y) { const tx = Math.floor(x / T), ty = Math.floor(y / T); return PLAT.list.find(P => tx >= P.x && tx < P.x + P.w && ty >= P.y && ty < P.y + P.h); }
{
  const ua = updateActor;
  updateActor = (world, a, dt, input) => {
    const H = a.platHop;
    if (H) {   // mid-hop: glide along the arc, then land
      H.t += dt; const k = Math.min(1, H.t / H.dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      a.x = H.x0 + (H.x1 - H.x0) * e; a.y = H.y0 + (H.y1 - H.y0) * e; a.z = Math.sin(k * Math.PI) * PLAT_HOP.lift + (1 - k) * H.drop;
      if (k >= 1) { a.platHop = null; a.z = 0; world.rings.push({ x: a.x, y: a.y, r: 12, t: 0, col: '#e8e0c8' }); }
      return;
    }
    ua(world, a, dt, input);
    if (a.kind !== 'player' || !world.overworld || !input || a.state !== 'free' || a.driving || !(input.mx || input.my)) { a.platLean = 0; return; }
    const P = platAt(a.x, a.y); if (!P || platLevelAt(a.x, a.y) !== 1) { a.platLean = 0; return; }
    const ax = Math.abs(input.mx) >= Math.abs(input.my), dx = ax ? Math.sign(input.mx) : 0, dy = ax ? 0 : Math.sign(input.my);
    if (dy < 0 || !world.blocked(a.x + dx * 8, a.y + dy * 8, a)) { a.platLean = 0; return; }   // (only into the front or a side, and only when the edge stops you)
    const wall = (Math.floor((a.y + dy * 12) / T)) * WILDS.w + Math.floor((a.x + dx * 12) / T); if (!PLAT.walls.has(wall)) { a.platLean = 0; return; }   // (a pine or the chest isn't an edge; looked for a little past the feet, where the wall is)
    if ((a.platLean = (a.platLean || 0) + dt) < PLAT_HOP.lean) return;
    a.platLean = 0;
    // where to land: past the face (and its shadow row), or just past the side
    const cands = dy > 0 ? [[a.x, (P.y + P.h + 1) * T + 6]] : [[dx > 0 ? (P.x + P.w) * T + 12 : P.x * T - 12, a.y]];   // (12 px clear of the side, so the feet don't touch the wall)
    const land = cands.map(([x, y]) => [x, y]).find(([x, y]) => !world.blocked(x, y, a) && !world.blocked(x - 5, y, a) && !world.blocked(x + 5, y, a)); if (!land) return;
    a.platHop = { x0: a.x, y0: a.y, x1: land[0], y1: land[1], t: 0, dur: PLAT_HOP.dur, drop: 0 };
    a.invuln = Math.max(a.invuln || 0, PLAT_HOP.dur);
  };
}


;
// ==== js/townterrace.js ====
'use strict';
// RAISED GROUND IN THE OTHER TOWNS (2026-11-18, the user: towns "closer to the original zenonia towns"; Mossbrook and Duskhollow are
// Zenonia's own maps, Hearthvale hand-built with a terrace). Cloudhold, Frostmere and Mirage Springs get one too: a raised garden in
// their own land's cliff pieces (plateaus.js PLAT_SETS: cloud stone, ice wall, sandstone), stamped with the Wilds' plateau stamp so the
// lip, sides, face, stairs and dressing are the tested ones. It goes on open ground north of the road, backed against the forest,
// where nothing stands (no lane, plot, pond, lamp or building); the strip south of the road is too shallow. Its rim and face are solid in the world grid.
// (deco: per tileset, the town's own trees on its terrace; the desert's foot dressing is giant bones, fine in the Wilds, odd in a town)
// (Cloudhold, town 2, left out on 2026-11-20: the cloud stone's top tiles are cut away with the sky, so its top showed patchy white: "missing white tiles on the hill")
const TTERR = { towns: [3, 4], size: { 209: [11, 6], 6: [11, 6], 3: [10, 6] }, deco: { 209: { pine: [[201, 0]], shrub: [[202, 0]], bloom: [[202, 1], [202, 0]] }, 3: { flowers: [[28, 2]] } }, margin: 1 };
function townTerraces() {
  for (const R of REGIONS.filter(r => r.town && TTERR.towns.includes(r.town - 1))) {
    const M = MAPS[R.map], S = M && PLAT_SETS[M.tileset]; if (!S) continue;
    const [w, h] = TTERR.size[M.tileset] || [12, 8], m = TTERR.margin, W = M.w;
    // what may not be covered: buildings, lamps, benches, wells, set pieces. Trees, rocks, flowers and ground dressing give way:
    // platStamp clears what stands in its spot, and the trunk tiles they made solid are reopened round it
    const KEEP = new Set([13, 7, 58, 46, 42, 6, 5, 41, 39, 264, 254, 28, 245, 255, 248]), occ = new Set(), soft = new Set();
    for (const o of M.objB.concat(M.objA || [])) { const f = objFrame(o[0], o[1]); if (!f) continue; const hard = KEEP.has(+o[0]);
      for (let y = Math.floor((o[3] + f[5]) / T); y <= Math.floor((o[3] + f[5] + f[3] - 1) / T); y++) for (let x = Math.floor((o[2] + f[4]) / T); x <= Math.floor((o[2] + f[4] + f[2] - 1) / T); x++) (hard ? occ : soft).add(x + ',' + y); }
    const SH = M.sandShapes || [], WS = M.waterShapes || [], V = outpostLayout(R.town - 1);
    const inShape = (L, x, y, g) => L.some(q => q[0] === 'rect' ? x >= q[1] - g && x <= q[3] + g && y >= q[2] - g && y <= q[4] + g : ((x - q[1]) / (q[3] + g)) ** 2 + ((y - q[2]) / (q[4] + g)) ** 2 <= 1);
    const plot = (x, y) => V.plots.some(([px, py]) => x >= px - 2 && x <= px + 3 && y >= py - 2 && y <= py + 3);
    const camp = (OUTPOST_CAMP[R.town - 1] || []).filter(Boolean);
    const softHere = (x, y) => soft.has(x + ',' + y) && !occ.has(x + ',' + y);
    const ok = (x, y) => x >= 3 && y >= 3 && x < W - 4 && y < M.h - 3 && (softHere(x, y) || (!M.solid[y * W + x] && M.reach[y * W + x]) || (M.solid[y * W + x] && (M.overlay[y * W + x] & 0xff) && M.reach[y * W + x - 1] !== undefined)) && !occ.has(x + ',' + y)
      && !inShape(SH, x + 0.5, y + 0.5, 0.8) && !inShape(WS, x + 0.5, y + 0.5, 1.5) && !plot(x, y) && !camp.some(([cx, cy]) => Math.abs(cx - x) <= 2 && Math.abs(cy - y) <= 2)
      && Math.hypot(x - V.well[0], y - V.well[1]) > 3 && Math.hypot(x - V.stone[0], y - V.stone[1]) > 3;
    let best = null;
    // north of the road, behind the houses, its back against the forest (no margin needed above it), open ground on its other sides
    for (let y0 = 3; y0 + h + m <= V.road[0] - 1; y0++) for (let x0 = 4; x0 + w + 4 < W; x0++) {
      let good = true; for (let y = y0; y < y0 + h + m && good; y++) for (let x = x0 - m; x < x0 + w + m; x++) if (!ok(x, y)) { good = false; break; }
      if (good) { const d = Math.abs(x0 + w / 2 - W / 2); if (!best || d < best.d) best = { x0, y0, d }; }
    }
    if (!best) continue;
    // clear the spot and its margin first: the stamp takes away objects standing in it, but the trunks' solid tiles round it stay
    for (let y = best.y0; y < best.y0 + h + m; y++) for (let x = best.x0 - m; x < best.x0 + w + m; x++) { const i = y * W + x; if (M.solid[i] && (softHere(x, y) || (M.overlay[i] & 0xff))) { M.solid[i] = 0; M.ground[i] &= 0xff; M.reach[i] = 1; const wi = (R.oy + y) * WILDS.w + R.ox + x; WILDS.solid[wi] = 0; if (WILDS.reach) WILDS.reach[wi] = 1; } M.overlay[i] = 0; }
    const px0 = (best.x0 - m) * T, px1 = (best.x0 + w + m) * T, py0 = best.y0 * T, py1 = (best.y0 + h + m) * T;
    M.objB = M.objB.filter(o => { const f = objFrame(o[0], o[1]); if (!f || KEEP.has(+o[0])) return true; const cx = o[2] + f[4] + f[2] / 2, by = o[3] + f[5] + f[3]; return !(cx >= px0 && cx < px1 && by > py0 && by <= py1 + 4); });
    const D = TTERR.deco[M.tileset];   // (the town's own trees on its terrace: Cloudhold's are cloud trees, not the Isles' pines)
    const n0 = M.objB.length;   // (what the stamp adds comes after this: its own dressing stays)
    platStamp(R, M, D ? { ...S, deco: { ...S.deco, ...D } } : S, best.x0, best.y0, w, h);
    // the town's own trees in the way (2026-11-20, the user: "trees floating off", "bad tree placement"): the forest row standing on the
    // terrace's back lip, a tree on the camp's chest, and in Cloudhold the top row, which stood on the island's very edge over the sky
    const TB = +((TOWN_LOOK[R.town - 1] || {}).tree || [])[0], chest = camp[0], sky = M.tileset === 209;
    M.objB = M.objB.filter((o, k) => { if (k >= n0 || +o[0] !== TB) return true; const tx = o[2] / T, ty = o[3] / T;
      if (tx >= best.x0 - 1.5 && tx <= best.x0 + w + 1.5 && ty < best.y0 + 1.5) return false;
      if (chest && Math.abs(tx - chest[0] - 0.5) < 2 && ty > chest[1] - 2.5 && ty < chest[1] + 1) return false;
      if (sky && ty < 2) return false;
      return true; });
    PLAT.list.pop();   // (not a Wilds plateau: no guards or chest on it, plateaus.js platGuards / platChests; its walls stay in PLAT.walls)
    R.terrace = { x: best.x0, y: best.y0, w, h };
  }
}
try { townTerraces(); } catch (e) { console.warn('townterrace:', e); }

;
// ==== js/fieldpatches.js ====
'use strict';
// GROUND LIKE THE ORIGINALS (2026-11-13, the user: "zones still feel flat", then "make sure it looks close to the original game", then
// "bad tile placement"). Zenonia's own field maps (z0, z1…) lay three grounds in tiles_1: light grass, a darker grass under trees and
// along the forest walls, and pale clearings of sand. After the plateaus are placed (plateaus.js), each generated map of the Verdant
// Fields and the Twilight Grove gets them too, laid in the tileset's own tiles:
//   1. SAND CLEARINGS  a few soft shapes (a big oval with one to three smaller ones overlapping it) on open grass, clear of the
//      plateaus, the trees and rocks, and the area's left and right edges.
//   2. DARK GRASS      a soft ring under about half the trees (they merge where trees stand together) and under the forest walls,
//      kept a cell away from the sand (the two sets were never drawn to meet).
//   3. THE LITTLE THINGS  overlay flowers, tufts, pebbles and mushrooms at the originals' own rates.
// HOW THE PIECES ARE CHOSEN: (a) by picture: the shape is sampled at each cell's 4x4 parts, and the cell takes the piece whose sand (or
// dark grass) lies in the same parts (measured once from assets/tiles_1.png). (b) by neighbour: every pair of pieces side by side or
// one above the other must be a pair Zenonia's own green maps use (read from z0, z0b … z1c when the game starts). A cell in a pair the
// originals never use takes its next-best piece that does fit its neighbours (plain sand or grass only when none does), again and
// again until every pair is one the originals use. (Choosing by picture alone left stray lips and corners that didn't join, the user's "bad tile placement".)
const FPATCH = { zones: { 0: [3, 5], 1: [1, 3] }, rx: [4, 10], ry: [3, 6], edge: 6, clearPlat: 2, grass: 0, tall: 20,
  sandIn: [[7, 85], [27, 7], [17, 5], [37, 1.5], [8, 1.5]], darkIn: [[30, 97], [40, 3]], sandFull: [7, 27, 17, 37, 8, 9], darkFull: [30, 40],
  tree: 30, treeP: 0.45, treeR: [2, 2.8], treeRy: [1.5, 2.1], wallR: 2.4,
  orig: ['z0', 'z0b', 'z0c', 'z0d', 'z0e', 'z1', 'z1b', 'z1c'],
  // the originals' scatter, counted on z0, z0b, z1, z1b away from walls: light grass 47 small flowers, 26 white flowers and pebbles,
  // 10 tufts; dark grass 26 and 179 mushrooms; sand 49 tufts, 37 pebbles, 28 dark spots, 27 dots (their rocks and stumps are left
  // out: painted on the floor, you would walk through them)
  bits: { l: [0.118, [[47, 7.3], [26, 2.3], [10, 2.2]]], d: [0.107, [[26, 8.5], [179, 2.2]]], s: [0.023, [[49, 0.5], [37, 0.9], [28, 0.4], [27, 0.5]]] } };
const FPATCH_SAND = {   // sand in each 4x4 part (tiles_1)
  0: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 7: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  1: [0, 0, 0.12, 0.69, 0.19, 0.5, 1, 1, 0.25, 1, 1, 1, 0.88, 1, 1, 1], 4: [0.69, 0.12, 0, 0, 1, 1, 0.5, 0.19, 1, 1, 1, 0.25, 1, 1, 1, 0.88],
  21: [0.88, 1, 1, 1, 0.25, 1, 1, 1, 0.19, 0.5, 1, 1, 0, 0, 0.12, 0.69], 24: [1, 1, 1, 0.88, 1, 1, 1, 0.25, 1, 1, 0.5, 0.19, 0.69, 0.12, 0, 0],
  5: [0, 0, 0.12, 0.69, 0, 0.12, 1, 1, 0, 0.12, 1, 1, 0, 0, 0.12, 0.69], 6: [0.69, 0.12, 0, 0, 1, 1, 0.12, 0, 1, 1, 0.12, 0, 0.69, 0.12, 0, 0],
  15: [0.69, 1, 1, 0.69, 0.12, 1, 1, 0.12, 0, 0.12, 0.12, 0, 0, 0, 0, 0], 16: [0, 0, 0, 0, 0, 0.12, 0.12, 0, 0.12, 1, 1, 0.12, 0.69, 1, 1, 0.69],
  2: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.06, 0, 0.44, 0.62, 0.94, 0.94], 3: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.62, 0.75, 0.69, 0.62],
  22: [0.62, 0.69, 0.75, 0.62, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 23: [0.94, 0.94, 0.62, 0.44, 0, 0.06, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  11: [0, 0, 0, 0.62, 0, 0, 0, 0.75, 0, 0, 0, 0.69, 0, 0, 0, 0.62], 12: [0, 0, 0, 0.44, 0, 0, 0, 0.62, 0, 0, 0.06, 0.94, 0, 0, 0, 0.94],
  13: [0.44, 0, 0, 0, 0.62, 0, 0, 0, 0.94, 0.06, 0, 0, 0.94, 0, 0, 0], 14: [0.62, 0, 0, 0, 0.75, 0, 0, 0, 0.69, 0, 0, 0, 0.62, 0, 0, 0],
};
const FPATCH_DARK = {   // dark grass in each 4x4 part (tiles_1)
  0: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 30: [1, 1, 1, 1, 0.88, 1, 1, 1, 1, 1, 1, 1, 0.88, 1, 1, 1],
  31: [0.94, 0.88, 0.94, 0.31, 0.94, 0.75, 0.19, 0, 1, 0.31, 0, 0, 0.19, 0, 0, 0], 32: [1, 1, 1, 0.88, 1, 1, 1, 0.94, 1, 0.88, 1, 0.94, 0.44, 0.25, 0, 0.06],
  33: [1, 0.94, 1, 1, 1, 1, 0.94, 1, 0.88, 1, 0.94, 1, 0.38, 0.31, 0.31, 0.38], 34: [0.31, 0.94, 0.88, 0.94, 0, 0.19, 0.75, 0.94, 0, 0, 0.31, 1, 0, 0, 0, 0.19],
  35: [1, 0.88, 0.75, 0.31, 1, 0.81, 0, 0, 1, 0.81, 0, 0, 0.94, 0.94, 0.69, 0.25], 36: [0.31, 0.75, 0.88, 1, 0, 0, 0.81, 1, 0, 0, 0.81, 1, 0.25, 0.69, 0.94, 0.94],
  41: [1, 1, 1, 0.44, 1, 1, 0.94, 0.25, 1, 0.88, 1, 0.38, 1, 1, 1, 0.25], 42: [1, 1, 1, 0.44, 1, 1, 0.88, 0.19, 1, 1, 0.94, 0.06, 0.88, 1, 0.94, 0.06],
  43: [0.44, 1, 1, 1, 0.19, 0.88, 1, 1, 0.06, 0.94, 1, 1, 0.06, 0.94, 1, 0.88], 44: [0.44, 1, 1, 1, 0.25, 0.94, 1, 1, 0.38, 1, 0.88, 1, 0.25, 1, 1, 1],
  45: [0.25, 0, 0, 0.31, 0.69, 0, 0, 0.75, 0.94, 0.81, 0.81, 0.88, 0.94, 1, 1, 1], 46: [1, 1, 1, 0.94, 0.88, 0.81, 0.81, 0.94, 0.75, 0, 0, 0.69, 0.31, 0, 0, 0.25],
  51: [0.19, 0, 0, 0, 1, 0.31, 0, 0, 0.94, 0.75, 0.19, 0, 0.94, 0.88, 0.94, 0.31], 52: [0.38, 0.31, 0.31, 0.38, 1, 0.94, 1, 0.88, 1, 0.94, 1, 1, 1, 1, 0.94, 1],
  53: [0.06, 0, 0.25, 0.44, 0.94, 1, 0.88, 1, 0.94, 1, 1, 1, 0.88, 1, 1, 1], 54: [0, 0, 0, 0.19, 0, 0, 0.31, 1, 0, 0.19, 0.75, 0.94, 0.31, 0.94, 0.88, 0.94],
};
const N8 = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
const fpatchMix = (mix, r) => { let x = r * mix.reduce((s, m) => s + m[1], 0); for (const [t, w] of mix) { x -= w; if (x <= 0) return t; } return mix[0][0]; };
// which pieces sit side by side ('h': a left of b) or one above the other ('v') in Zenonia's own green maps (all full sand counted as 7,
// dark grass 40 as 30); only pairs within one set count
function fpatchPairs(table, full, fullAs) {
  const set = new Set(Object.keys(table).map(Number)), norm = t => (full.includes(t) ? fullAs : t), h = new Set(), v = new Set();
  for (const k of FPATCH.orig) {
    const M = WG_MAPS[k]; if (!M || M.tileset !== 1) continue;
    const g = (x, y) => norm((M.ground[y * M.w + x] & 0xff) - 1);
    for (let y = 0; y < M.h; y++) for (let x = 0; x < M.w; x++) {
      const a = g(x, y); if (!set.has(a)) continue;
      if (x + 1 < M.w) { const b = g(x + 1, y); if (set.has(b)) h.add(a * 1000 + b); }
      if (y + 1 < M.h) { const b = g(x, y + 1); if (set.has(b)) v.add(a * 1000 + b); }
    }
  }
  return { h, v };
}
const FPATCH_PAIRS = { sand: fpatchPairs(FPATCH_SAND, FPATCH.sandFull, 7), dark: fpatchPairs(FPATCH_DARK, FPATCH.darkFull, 30) };
function fpatchPick(table, want) {
  let best = 0, bd = Infinity;
  for (const t in table) { const c = table[t]; let d = 0; for (let i = 0; i < 16; i++) d += Math.abs(c[i] - want[i]); if (d < bd) { bd = d; best = +t; } }
  return best;
}
// a 4x-finer grid of the map: stamp ovals into it, then read each cell's 16 parts
function fpatchGrid(M) { return { W: M.w * 4, H: M.h * 4, a: new Uint8Array(M.w * 4 * M.h * 4) }; }
function fpatchOval(G, cx, cy, rx, ry) {
  for (let y = Math.max(0, Math.floor((cy - ry) * 4)); y <= Math.min(G.H - 1, Math.ceil((cy + ry) * 4)); y++)
    for (let x = Math.max(0, Math.floor((cx - rx) * 4)); x <= Math.min(G.W - 1, Math.ceil((cx + rx) * 4)); x++)
      if (((x + 0.5) / 4 - cx) ** 2 / (rx * rx) + ((y + 0.5) / 4 - cy) ** 2 / (ry * ry) <= 1) G.a[y * G.W + x] = 1;
}
function fpatchWant(G, x, y) { const w = []; for (let qy = 0; qy < 4; qy++) for (let qx = 0; qx < 4; qx++) w.push(G.a[(y * 4 + qy) * G.W + x * 4 + qx]); return w; }
// choose the pieces for the cells a shape touches ('allow': which cells may change), then make every neighbour pair one the originals use
function fpatchLay(G, M, set, table, fullAs, inside, allow, rnd) {
  const P = FPATCH_PAIRS[set], tile = new Map(), want = new Map(), wantQ = new Map();
  for (let y = 0; y < M.h; y++) for (let x = 0; x < M.w; x++) {
    if (!allow(x, y)) continue; const w = fpatchWant(G, x, y), n = w.reduce((a, v) => a + v, 0); if (!n) continue;
    tile.set(y * M.w + x, fpatchPick(table, w)); want.set(y * M.w + x, n / 16); wantQ.set(y * M.w + x, w);
  }
  const at = i => (tile.has(i) ? tile.get(i) : 0);   // (cells left alone are plain grass for this set)
  for (let pass = 0; pass < 12; pass++) {
    let changed = false;
    for (const [i, t] of tile) {
      if (t === 0 || t === fullAs) continue;
      const x = i % M.w, y = (i - x) / M.w;
      const fits = c => (x === 0 || P.h.has(at(i - 1) * 1000 + c)) && (x === M.w - 1 || P.h.has(c * 1000 + at(i + 1))) && (y === 0 || P.v.has(at(i - M.w) * 1000 + c)) && (y === M.h - 1 || P.v.has(c * 1000 + at(i + M.w)));
      if (fits(t)) continue;
      // the next-best pieces by picture, the first whose four neighbour pairs the originals use; plain sand or grass only as a last resort
      const w = wantQ.get(i), order = Object.keys(table).map(Number).filter(c => c !== t).map(c => { let d = 0; for (let q = 0; q < 16; q++) d += Math.abs(table[c][q] - w[q]); return [c, d]; }).sort((a, b) => a[1] - b[1]);
      const alt = order.find(([c]) => c !== 0 && c !== fullAs && fits(c));
      tile.set(i, alt ? alt[0] : want.get(i) >= 0.5 ? fullAs : 0); changed = true;
    }
    if (!changed) break;
  }
  const out = [];
  for (const [i, t] of tile) { if (t === 0) continue; M.ground[i] = (M.ground[i] & 0xff00) | ((t === fullAs ? fpatchMix(inside, rnd()) : t) + 1); out.push(i); }
  return out;
}
function fieldPatches() {
  let s = (WORLD_SEED ^ 0x7a7c4) >>> 0; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296), rr = (a, b) => a + rnd() * (b - a);
  const done = new Set();
  for (const R of REGIONS.filter(r => r.zone >= 0 && FPATCH.zones[r.zone] && r.gen).sort((a, b) => b.ox - a.ox)) {
    // (not a goddess town: its painted plaza and street went over the patches' blocky sand and dark grass, 2026-11-20, the user: "town
    // flooring looks like its just overlapping something")
    const M = regMap(R); if (!M || M.tileset !== 1 || done.has(M) || M.goddessTown) continue; done.add(M);
    const plats = PLAT.list.filter(P => P.map === R.map).map(P => [P.x - R.ox, P.y - R.oy, P.w, P.h]);
    const base = (x, y) => x >= 0 && y >= 0 && x < M.w && y < M.h && (M.ground[y * M.w + x] & 0xff) - 1 === FPATCH.grass;
    const plain = (x, y) => { if (x < FPATCH.edge || y < 2 || x >= M.w - FPATCH.edge || y >= M.h - 2) return false; const i = y * M.w + x; return !!M.reach[i] && !M.solid[i] && base(x, y); };
    const nearPlat = (x, y, m = FPATCH.clearPlat) => plats.some(([px, py, pw, ph]) => x > px - m - 1 && x < px + pw + m && y > py - m - 1 && y < py + ph + m);
    const objs = (M.objB || []).map(o => { const r = objRec(String(o[0]).padStart(3, '0'), o[1]); return r ? { x: (o[2] + r[4] + r[2] / 2) / 16, y: (o[3] + r[5] + r[3] - 2) / 16, h: r[3] } : null; }).filter(Boolean);
    const objAt = new Set(objs.filter(o => o.h >= FPATCH.tall).map(o => `${Math.floor(o.x)},${Math.floor(o.y)}`));   // (where trees and rocks stand)
    // 1. SAND
    const S = fpatchGrid(M), ok = new Uint8Array(M.w * M.h);
    for (let y = 0; y < M.h; y++) for (let x = 0; x < M.w; x++) ok[y * M.w + x] = plain(x, y) && !nearPlat(x, y) && !objAt.has(`${x},${y}`) ? 1 : 0;
    const okAt = (x, y) => x >= 0 && y >= 0 && x < M.w && y < M.h && ok[y * M.w + x];
    const seeds = []; for (let y = 5; y < M.h - 5; y++) for (let x = FPATCH.edge + 4; x < M.w - FPATCH.edge - 4; x++) if (okAt(x, y)) seeds.push([x, y]);
    const [lo, hi] = FPATCH.zones[R.zone], want = lo + Math.floor(rnd() * (hi - lo + 1));
    for (let k = 0, tries = 0; k < want && tries < 200; tries++) {
      const c0 = seeds[Math.floor(rnd() * seeds.length)]; if (!c0) break;
      const cx = c0[0] + rnd(), cy = c0[1] + rnd(), rx0 = rr(...FPATCH.rx), ry0 = rr(...FPATCH.ry);
      const lobes = []; for (let j = 0, n = 1 + Math.floor(rnd() * 3); j < n; j++) lobes.push([rr(-1, 1) * 0.85, rr(-1, 1) * 0.75, rr(0.4, 0.7), rr(0.45, 0.8)]);
      for (const sc of [1, 0.8, 0.6]) {   // as big as fits: the same shape, smaller, until it clears the trees round it
        const rx = rx0 * sc, ry = ry0 * sc, B = [[cx, cy, rx, ry], ...lobes.map(([ox, oy, kx, ky]) => [cx + ox * rx, cy + oy * ry, rx * kx, ry * ky])];
        const T = fpatchGrid(M); for (const e of B) fpatchOval(T, ...e);
        const cells = []; for (let y = Math.max(0, Math.floor(cy - ry * 2) - 1); y <= Math.min(M.h - 1, cy + ry * 2 + 1); y++) for (let x = Math.max(0, Math.floor(cx - rx * 2) - 1); x <= Math.min(M.w - 1, cx + rx * 2 + 1); x++) if (fpatchWant(T, x, y).some(Boolean)) cells.push([x, y]);
        if (cells.length < 8 || !cells.every(([x, y]) => N8.concat([[0, 0]]).every(([dx, dy]) => okAt(x + dx, y + dy)))) continue;
        for (const e of B) fpatchOval(S, ...e);
        for (const [x, y] of cells) for (const [dx, dy] of N8.concat([[0, 0]])) ok[(y + dy) * M.w + x + dx] = 0;   // (the next clearing keeps a cell of grass between)
        k++; break;
      }
    }
    const sandCells = new Set(fpatchLay(S, M, 'sand', FPATCH_SAND, 7, FPATCH.sandIn, (x, y) => plain(x, y), rnd));
    // 2. DARK GRASS: under about half the trees, and under the forest walls; only on light grass, a cell away from any sand
    const Dg = fpatchGrid(M);
    for (const o of objs) if (o.h >= FPATCH.tree && !nearPlat(o.x, o.y, 0) && rnd() < FPATCH.treeP) fpatchOval(Dg, o.x + rr(-0.3, 0.3), o.y + rr(-0.2, 0.4), rr(...FPATCH.treeR), rr(...FPATCH.treeRy));
    for (let x = 0; x < M.w; x++) for (const dir of [1, -1]) {   // the walls: from each edge to the first open cell, and a soft lip past it
      let y = dir > 0 ? 0 : M.h - 1; while (y >= 0 && y < M.h && !M.reach[y * M.w + x]) y += dir;
      if (y >= 0 && y < M.h && Math.abs(y - (dir > 0 ? 0 : M.h - 1)) > 1) fpatchOval(Dg, x + 0.5, y + 0.5 - dir * 0.5, FPATCH.wallR, rr(1.1, 1.9));
    }
    const nearSand = (x, y) => N8.concat([[0, 0]]).some(([dx, dy]) => sandCells.has((y + dy) * M.w + x + dx));
    fpatchLay(Dg, M, 'dark', FPATCH_DARK, 30, FPATCH.darkIn, (x, y) => base(x, y) && !nearSand(x, y), rnd);
    // 3. the little things, on open cells of a whole ground (not beside rock, water or a wall), never over something already painted
    const kind = t => t === 0 ? 'l' : FPATCH.darkFull.includes(t) ? 'd' : FPATCH.sandFull.includes(t) ? 's' : null;
    for (let y = 1; y < M.h - 1; y++) for (let x = 1; x < M.w - 1; x++) {
      const i = y * M.w + x; if (M.solid[i] || (M.overlay[i] & 0xff) || !M.reach[i]) continue;
      if (M.solid[i - 1] || M.solid[i + 1] || M.solid[i - M.w] || M.solid[i + M.w]) continue;
      const k = kind((M.ground[i] & 0xff) - 1), B = k && FPATCH.bits[k]; if (!B || rnd() >= B[0]) continue;
      M.overlay[i] = fpatchMix(B[1], rnd()) + 1;
    }
  }
}
try { fieldPatches(); } catch (e) { console.warn('fieldpatches:', e); }

;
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
// ==== js/props.js ====
'use strict';
// Interactive and solid props: collision boxes per object kind, pushable stone blocks,
// breakable crates and treasure chests with random drops.

// key "bank:frame" -> { wf: box width as a fraction of the sprite (or w: fixed px), h: box height, up: lift from the sprite's bottom }
const PROP_SPEC = {
  '2:0': { wf: 0.8, h: 14 }, '2:1': { wf: 0.8, h: 14 },          // boulders
  '3:0': { wf: 0.9, h: 10, chest: true },                         // treasure chest
  '6:0': { w: 6, h: 5 }, '6:2': { w: 6, h: 5 }, '6:1': { wf: 0.9, h: 7 },   // lamp posts, bench
  '8:0': { wf: 0.8, h: 10 }, '8:1': { wf: 0.7, h: 5 }, '8:3': { wf: 0.7, h: 5 },
  '11:0': { wf: 0.8, h: 8 }, '11:2': { wf: 0.8, h: 40, up: 4 },  // bush, plaza fountain
  '17:0': { wf: 0.92, h: 10, breakable: true },                   // wooden crate
  '18:0': { wf: 0.7, h: 10 }, '18:1': { wf: 0.7, h: 10 },        // stalagmites
  '26:0': { wf: 0.95, h: 12, push: true },                        // stone block
  '40:1': { wf: 0.4, h: 10 }, '42:0': { wf: 0.8, h: 14 }, '43:0': { wf: 0.8, h: 10 },
  '50:0': { wf: 0.7, h: 10 }, '50:3': { wf: 0.7, h: 10 }, '54:2': { wf: 0.7, h: 8 }, '56:0': { w: 8, h: 5 },
  '64:0': { wf: 0.8, h: 12 }, '64:1': { wf: 0.7, h: 10 }, '64:2': { wf: 0.7, h: 10 },
};
function setPropBox(o, rec) {
  const S = o.spec;
  const bw = S.w || rec[2] * S.wf, cx = o.x + rec[4] + rec[2] / 2;
  o.box = { x: cx - bw / 2, y: o.bottom - (S.up || 0) - S.h, w: bw, h: S.h };
}
function applyPropSpec(o, rec) {
  const S = PROP_SPEC[`${Number(o.bank)}:${o.fi}`];
  if (!S) return;
  o.spec = S; o.push = !!S.push; o.breakable = !!S.breakable; o.chest = !!S.chest;
  setPropBox(o, rec);
}

// Crates scattered at random through each wild region — a different layout every visit. Broken crates come back
// later somewhere else (respawnCrates). (The old pushable stone blocks are gone: each area has a mini boss instead.)
const CRATES_PER_REGION = 7;
function placeProp(w, R, bank, avoid) {
  // nor on top of what already stands there: a crate sat in a desert brazier (2026-11-20, the user: "make sure there isnt any
  // incorrect placement tiles"). The pictures of this area's things (lamps, braziers, statues, trees), to keep clear of
  const x0 = R.ox * T - 64, x1 = (R.ox + R.w) * T + 64, boxes = [];
  for (const o of w.objects) { if (o.x < x0 || o.x > x1 || o.ground || o.draw || !o.bank) continue; const r = objRec(o.bank, o.fi); if (r) boxes.push([o.x + r[4], o.y + r[5], r[2], r[3]]); }
  for (let tries = 0; tries < 120; tries++) {
    const x = (R.ox + 2 + Math.random() * (R.w - 4)) * T, y = (R.oy + 3 + Math.random() * (R.h - 5)) * T;
    if (!mapReach(w.map, x, y) || w.blocked(x, y) || w.blocked(x, y - 12) || w.blocked(x + 10, y) || w.blocked(x - 10, y)) continue;
    if (boxes.some(([bx, by, bw, bh]) => x - 10 < bx + bw && x + 10 > bx && y - 18 < by + bh && y + 2 > by)) continue;
    if (avoid && Math.hypot(x - avoid.x, y - avoid.y) < 140) continue;
    // never on a crossing, a narrow path or a ledge: the whole 5x5-tile patch around it must be open ground
    const tx = Math.floor(x / T), ty = Math.floor(y / T);
    if (WILDS.bridges.some(b => b && tx >= b.x0 - 3 && tx <= b.x1 + 3 && ty >= b.y - 2 && ty <= b.y + bridgeRows(b) + 1)) continue;
    if ((R.subs || []).some(u => (u.path || []).some(([px, py]) => Math.abs(px - tx) <= 2 && Math.abs(py - ty) <= 2))) continue;   // nor on the plank bridge to a stacked map
    if (onDeck(w, x, y)) continue;   // never on plank bridges, rail tracks or grates
    if (cliffGround(R, x, y)) continue;   // nor up on brown cliff tops in the green lands
    { const M = regMap(R), lx = Math.floor(x / T) - R.ox, ly = Math.floor(y / T) - R.oy;   // nor on (walkable, shallow) water
      if (waterTile(M.tileset, (M.ground[ly * M.w + lx] & 0xff) - 1)) continue; }
    let open = true;
    for (let dy = -2; dy <= 2 && open; dy++) for (let dx = -2; dx <= 2; dx++) if (!mapReach(w.map, (tx + dx) * T + 8, (ty + dy) * T + 8)) { open = false; break; }   // 5x5 open: never at a cliff edge you can't reach it from
    if (!open) continue;
    const o = makeMapObject([bank, 0, Math.round(x), Math.round(y)]);
    if (o && bank === 17 && regMap(R).z2field && objRec('322', 0)) o.bank = '322';   // (on a whole Zenonia 2 map, Zenonia 2's own box: the same frames, its own art)
    if (o) { o.region = R; if (bank === 3) maybeMimic(o); w.objects.push(o); return o; }
  }
  return null;
}
// in the green lands, is the ground under (x, y) brown cliff or dirt rather than grass? (judged by the colour of the
// map's own painted tile: a dark, warm brown)
const GROUND_PX = {};
function cliffGround(R, x, y) {
  if (!(R.tileset === 1 || R.tileset === 201) || !waterRef()) return false;   // (only once the map art is ready)
  let G = GROUND_PX[R.map];
  if (!G) { const c = mapBg(R.map); try { G = GROUND_PX[R.map] = { d: c.getContext('2d').getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height }; } catch (e) { return false; } }
  const lx = Math.round(x - R.ox * T), ly = Math.round(y - R.oy * T); let r = 0, gg = 0, b = 0, n = 0;
  for (let dy = -6; dy <= 2; dy += 2) for (let dx = -6; dx <= 6; dx += 2) {
    const px = lx + dx, py = ly + dy; if (px < 0 || py < 0 || px >= G.w || py >= G.h) continue;
    const i = (py * G.w + px) * 4; r += G.d[i]; gg += G.d[i + 1]; b += G.d[i + 2]; n++;
  }
  if (!n) return false; r /= n; gg /= n; b /= n;
  return r > gg && gg > b && r - b > 35 && r * 0.3 + gg * 0.59 + b * 0.11 < 150;
}
function scatterProps(w) {
  for (const R of REGIONS) {
    if (R.zone < 0 || isGoddessTown(R)) continue;
    for (let i = 0; i < CRATES_PER_REGION; i++) placeProp(w, R, 17);
  }
}
function respawnCrates(w, dt) {
  w.crateT = (w.crateT == null ? 15000 : w.crateT) - dt;
  if (w.crateT > 0) return;
  w.crateT = rand(12000, 22000);
  for (const R of REGIONS) {
    if (R.zone < 0 || isGoddessTown(R)) continue;
    const have = w.objects.filter(o => o.region === R && o.breakable && o.breaking == null).length;
    if (have < CRATES_PER_REGION) placeProp(w, R, 17, w.player);   // out of sight of the hero
  }
}

const boxHit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

// Pushing: walking into a stone slides it (at half speed) if the space behind it is free.
function tryPush(world, a, dx, dy) {
  const px = a.x + dx, py = a.y + dy;
  for (const o of objGrid(world).get(Math.floor(px / 128)) || []) {   // (only what has a footprint in this column: world.js objGrid)
    if (!o.push) continue;
    const b = o.box;
    if (!(px > b.x - 3 && px < b.x + b.w + 3 && py > b.y && py < b.y + b.h + 2)) continue;
    const mx = dx * 0.5, my = dy * 0.5;
    const nb = { x: b.x + mx, y: b.y + my, w: b.w, h: b.h };
    const solidAt = (x, y) => world.tileSolid ? world.tileSolid(x, y) : mapSolidAt(world.map, x, y);
    // the stone's footprint (lower half) must stay on open ground
    const fy1 = nb.y + nb.h * 0.5, fy2 = nb.y + nb.h - 1;
    if (solidAt(nb.x + 1, fy1) || solidAt(nb.x + nb.w - 1, fy1) || solidAt(nb.x + 1, fy2) || solidAt(nb.x + nb.w - 1, fy2)) return dx || dy;
    if (world.objects.some(q => q !== o && q.box && boxHit(nb, q.box))) return dx || dy;
    if (world.actors.some(q => q !== a && !q.dead && q.kind !== 'npc' && Math.abs(q.x - (nb.x + nb.w / 2)) < nb.w / 2 + 4 && q.y > nb.y && q.y < nb.y + nb.h + 6)) return dx || dy;
    o.x += mx; o.y += my; o.bottom += my; o.box = nb;
    o.dustT = (o.dustT || 0) - 16;
    if (o.dustT <= 0) {
      o.dustT = 90;
      world.particles.push({ x: nb.x + nb.w / 2 - Math.sign(dx) * nb.w / 2, y: nb.y + nb.h, vx: -mx * 20 + rand(-8, 8), vy: rand(-10, -3), t: 0, life: 320, col: '#c8b898', size: 2.4, puff: true });
    }
    return dx ? mx : my;
  }
  return dx || dy;
}

// Hitting props with attacks or spells: crates shatter, chests open. Anything that touches the prop's picture (plus a
// small margin) counts, not just its footprint, so a swing at the crate you see always lands.
function propHitArea(o) {
  const r = objRec(o.bank, o.fi), m = 4;
  if (!r) return { x: o.box.x - m, y: o.box.y - 14, w: o.box.w + m * 2, h: o.box.h + 14 + m };
  return { x: o.x + r[4] - m, y: o.y + r[5] - m, w: r[2] + m * 2, h: r[3] + m * 2 };
}
function hitProps(world, rect, att) {
  if (!att || att.kind !== 'player') return;
  for (const o of objsBetween(world, rect.x - 200, rect.x + rect.w + 200)) {   // (the objects near the swing: world.js objsBetween)
    if (o.hoard && !o.taken && boxHit(rect, propHitArea(o))) { takeHoard(world, o); continue; }
    if (!(o.breakable || (o.chest && !o.opened)) || o.breaking || !o.box) continue;
    if (!boxHit(rect, propHitArea(o))) continue;
    if (o.breakable) breakCrate(world, o);
    else openChest(world, o);
  }
}
// A HEAP OF GOLD (the Sun Temple's treasure piles, object 253:1): it looked like loot and could not be taken. Now a
// blow scatters it: gold coins, and a chest's worth of loot. Each heap refills every in-game day (pr.hoards[key] =
// the day it was taken); a taken heap is gone until then.
const HOARD = { gold: [60, 140] };
const hoardKey = o => `${Math.round(o.x)},${Math.round(o.y)}`;
function makeHoard(game, o) {
  const pr = game.profile; if (!pr) return true;
  if ((pr.hoards || {})[hoardKey(o)] === (pr.day || 0)) return false;   // already taken today
  const rec = objRec(o.bank, o.fi); o.hoard = true;
  o.box = { x: o.x + rec[4] + 8, y: o.bottom - 10, w: rec[2] - 16, h: 9 };
  return true;
}
// THE SUN TEMPLE'S CHEST (2026-11-20, the user: "chest is below pillar and cant open or use"): the temple map's chest picture
// becomes a real chest, moved off the pillar's base into the open aisle beside it; once opened it is gone until the next day
function templeChest(game, o) {
  const pr = game.profile, key = 'chest:' + hoardKey(o); if (!pr || (pr.hoards || {})[key] === (pr.day || 0)) return null;
  const c = makeMapObject([3, 0, Math.round(o.x + 25), Math.round(o.y + 20)]); if (!c) return null;
  c.templeChest = key; return c;
}
function takeHoard(world, o) {
  const game = window.GAME, pr = game.profile;
  o.taken = true; o.hoard = false; o.box = null; world.objects.splice(world.objects.indexOf(o), 1); world._grid = null;
  (pr.hoards = pr.hoards || {})[hoardKey(o)] = pr.day || 0;
  const rank = REGIONS[regionIndexAt(o.x)].zone + 1, gold = Math.round(rand(HOARD.gold[0], HOARD.gold[1]) * rank);
  pr.gold = (pr.gold || 0) + gold;
  floatText(world, o.x, o.bottom - 40, `+${gold} G`, '#ffd23f', 10);
  world.rings.push({ x: o.x, y: o.bottom - 6, r: 26, t: 0, col: '#ffd23f' });
  for (let i = 0; i < 26; i++) {
    const a = rand(-Math.PI, 0), sp = rand(60, 180);
    world.particles.push({ x: o.x + rand(-12, 12), y: o.bottom - 10, vx: Math.cos(a) * sp * 0.6, vy: Math.sin(a) * sp, t: 0, life: rand(400, 800), col: i % 3 ? '#ffd23f' : '#fff6c8', size: rand(1.5, 2.6), drag: 0.93 });
  }
  propDrop(world, o.x, o.bottom + 6, true);
  if (typeof SFX !== 'undefined' && SFX.coin) SFX.coin();
  game.toast(`A heap of gold! +${gold} G`, '#ffd23f'); game.save();
}
function breakCrate(world, o) {
  o.breaking = 0; o.box = null;
  const cx = o.x, cy = o.bottom - 8;
  for (let i = 0; i < 14; i++) {
    const a = rand(0, Math.PI * 2), sp = rand(40, 130);
    world.particles.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, t: 0, life: rand(250, 450), col: i % 3 ? '#b8743a' : '#6a3a14', size: rand(1.5, 3), drag: 0.9 });
  }
  world.shake = Math.max(world.shake, 2);
  propDrop(world, cx, o.bottom - 2, false);
}
function openChest(world, o) {
  if (o.mimic) { wakeMimic(world, o); return; }   // it was never a chest (mimic.js)
  if (o.sideCache && sideCacheBlocked(world, o)) return;   // a side area's cache (sideareas.js)
  o.opened = true; o.openT = 0;
  if (window.GAME && typeof netPqEvent === 'function') netPqEvent(GAME, 'chest');   // (online co-op: a party contract, netquest.js)
  world.rings.push({ x: o.x, y: o.bottom - 6, r: 22, t: 0, col: '#ffd23f' });
  for (let i = 0; i < 18; i++) {
    const a = rand(-Math.PI, 0), sp = rand(60, 160);
    world.particles.push({ x: o.x, y: o.bottom - 10, vx: Math.cos(a) * sp * 0.5, vy: Math.sin(a) * sp, t: 0, life: rand(400, 700), col: i % 2 ? '#ffd23f' : '#fff6c8', size: 2, drag: 0.94 });
  }
  propDrop(world, o.x, o.bottom + 6, true);
  if (o.sideCache) sideCacheLoot(world, o);
  if (typeof chestOpened === 'function') chestOpened(world, o);
  if (o.platChest && typeof platChestOpened === 'function') platChestOpened(world, o);   // a plateau's treasure (plateaus.js)
  questEvent(window.GAME, 'chest');}
// Random loot: chests always give a card (one rank above the region's best roll) plus gear
function propDrop(world, x, y, rich) {
  const ri = regionIndexAt(x), R = REGIONS[ri], game = window.GAME;
  if (R.zone < 0) { world.drops.push({ kind: 'potion', item: { tier: 0 }, x, y }); return; }
  const Z = ZONES[R.zone], roll = Math.random();
  const card = () => { const r = Math.random(); return makeCard(rich && r < 0.35 ? pick(ARCANA_CARDS) : r > 0.9 ? pick(NPC_CARD_IDS) : r > 0.78 ? pick(SUPPORT_CARDS) : pick(Z.mobs.filter(id => D.monsters[id])), rareGate(Math.min(9, rollRank(Z) + (rich ? 1 : 0)))); };   // chests: often an Arcana card, now and then a villager
  if (rich) {
    world.drops.push({ kind: 'card', item: card(), x: x - 8, y });
    world.drops.push({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), rareGate(Math.min(9, Z.ranks[1])), game.profile.cls), x: x + 8, y });
    world.drops.push({ kind: 'goods', item: makeGoods(Math.min(9, Z.ranks[1] + 1)), x, y: y + 6 });
  } else if (roll < 0.35) world.drops.push({ kind: 'card', item: card(), x, y });
  else if (roll < 0.55) world.drops.push({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), rareGate(rollRank(Z)), game.profile.cls), x, y });
  else if (roll < 0.75) world.drops.push({ kind: 'goods', item: makeGoods(rollRank(Z)), x, y });
  else world.drops.push({ kind: 'potion', item: { tier: 0 }, x, y });
}
// Per-frame: crate shatter frames and chest lid animation
function updateProps(world, dt) {
  let gone = false;
  for (const o of objProps(world)) {   // (only crates and chests animate: world.js objCols)
    if (o.breaking != null) { o.breaking += dt; o.fi = Math.min(4, 1 + Math.floor(o.breaking / 70)); if (o.breaking > 330) o.remove = gone = true; }
    if (o.chest && o.opened) {   // lid opens, loot pops out, then the chest vanishes in a puff
      o.openT += dt; o.fi = Math.min(4, Math.floor(o.openT / 90));
      if (o.openT > 1100) { o.alpha = 1 - (o.openT - 1100) / 350; o.box = null; }
      if (o.openT > 1450) {
        o.remove = gone = true;
        for (let i = 0; i < 10; i++) world.particles.push({ x: o.x + rand(-6, 6), y: o.bottom - 6, vx: rand(-30, 30), vy: rand(-40, -8), t: 0, life: rand(300, 500), col: i % 2 ? '#ffffff' : '#ffe9a8', size: rand(2, 3.5), puff: true });
      }
    }
  }
  // anything else flagged for removal (a random chest timing out, a quest object) is swept up a few times a second
  if (gone || (world._rmT = (world._rmT || 0) - dt) <= 0) { world._rmT = 200; if (world.objects.some(o => o.remove)) world.objects = world.objects.filter(o => !o.remove); }
}

;
// ==== js/caves.js ====
'use strict';
// Dimensional Caves are BLACK HOLES: one tears open somewhere random in each zone (lasts 3 minutes, reappears
// elsewhere 1–2 minutes later). It drags nearby monsters in on a spiral and swallows them, and feeding raises the
// hole a grade — each grade hungrier than the last (holeNeed: 2 monsters, then 3, 4…). Its rank (shown above it)
// is the zone's lowest rank + its grade, up to SSS+.
// Step into the core to fall inside: one huge boss of that rank waits there, guarding a hoard to match.

const CAVE = { life: 180000, gapMin: 60000, gapMax: 120000, pull: 170, lure: 2.6, horizon: 12, eat: 420 };
const caveRank = c => Math.min(9, ZONES[c.zi].ranks[0] + (c.grade || 0));
const holeNeed = c => 2 + (c.grade || 0);   // monsters it must swallow to rise from its grade to the next
const holeLift = c => 30 * (1 + caveRank(c) * 0.05);   // how high the core floats
// the way in: the core floats holeLift above its crater, so walking anywhere from the crater up to the core counts
// (it was only the crater's centre, which hid under the disk once the hole had grown)
function inHoleCore(p, c) {
  const top = c.y - holeLift(c) - 12, bottom = c.y + 12, half = 16 + caveRank(c);
  return Math.abs(p.x - c.x) < half && p.y > top && p.y < bottom;
}

function initCaves(w) {
  w.caves = ZONES.map((Z, zi) => ({ zi, t: rand(2000, 15000), open: false }));
}
function openCave(w, c) {
  const regs = zoneRegions(c.zi);
  for (let k = 0; k < 200; k++) {
    const R = pick(regs);
    const x = (R.ox + rand(2, R.w - 2)) * T, y = (R.oy + rand(3, R.h - 2)) * T;
    if (!mapReach(w.map, x, y) || w.blocked(x, y) || w.blocked(x, y - 14)) continue;
    Object.assign(c, { open: true, x, y, t: CAVE.life, grade: 0, eaten: 0, fed: 0, coreK: 1, announced: false, guarded: false });
    if (Math.abs(x - w.player.x) < 1200) window.GAME.toast(`A black hole has torn open in ${ZONES[c.zi].name}!`, '#c88aff');
    return;
  }
}
// gravity: monsters in range slide in on a spiral (faster the closer they get), helpless near the core, and are
// swallowed at the event horizon (shrinking, spinning, fading), which grades the hole up. Further out, inside the
// lure ring, wandering monsters drift slowly toward it. Its own guards resist (half the pull) but fall in all the
// same if you leave them: kill them first or the hole feeds on them.
function pullIntoHole(w, c, dt) {
  const cx = c.x, cy = c.y, R = CAVE.pull * (1 + caveRank(c) * 0.04);
  for (const m of w.actors) {
    if (m.kind !== 'monster' || m.ally || m.dead || m.remove || m.guardian != null || m.miniBoss || m.alphaKey || m.wellGuard || m.storyKeeper || m.storyFinal || m.trialSovereign || m.weeklyLord || m.wellBoss || m.sqBoss) continue;   // (the story's bosses are not food)
    if (m.sucked) {
      const S = m.sucked; S.t += dt;
      const k = Math.min(1, S.t / CAVE.eat);
      S.a += dt / 1000 * (6 + 14 * k);
      const r = S.r0 * (1 - k);
      m.x = cx + Math.cos(S.a) * r; m.y = cy + Math.sin(S.a) * r * 0.4; m.z = holeLift(c) * Math.min(1, k * 1.6) - 6; m.vx = m.vy = 0;
      m.state = 'hurt'; m.stun = 99999;
      m.scale = S.s0 * (1 - 0.85 * k); m.alpha = 1 - k * 0.9;
      if (k >= 1) {
        m.remove = true; m.dead = true;
        c.eaten++; c.fed = (c.fed || 0) + 1;
        const top = c.grade >= 9 - ZONES[c.zi].ranks[0];
        if (!top && c.fed < holeNeed(c)) holeText(w, c, 'devour');   // still hungry
        else if (!top) {
          c.grade++; c.fed = 0;
          // fed its way into a greater tier with the hero nearby: announced again, grander
          if (c.announced && holeTier(caveRank(c)) > (c.tier || 0) && Math.hypot(w.player.x - cx, w.player.y - cy) < 900 && window.GAME && !window.GAME.holeBanner) holeAnnounce(window.GAME, w, c, true);
          holeText(w, c, 'rank');
        } else holeText(w, c, 'devour');
        w.rings.push({ x: cx, y: cy, r: 34, t: 0, col: '#c890ff' });
        if (Math.hypot(w.player.x - cx, w.player.y - cy) < 260) { w.shake = Math.max(w.shake || 0, 2); if (typeof SFX !== 'undefined') SFX.smite(); }
      }
      continue;
    }
    const dx = cx - m.x, dy = cy - m.y, d = Math.hypot(dx, dy);
    if (d > R) {   // the lure: a slow drift toward the hole while it wanders
      if (d < R * CAVE.lure && !m.holeGuard && m.state === 'free') {   // (its home drifts too, or it would wander back)
        const sp = 24 * dt / 1000, ux = dx / d * sp, uy = dy / d * sp;
        if (!w.blocked(m.x + ux, m.y + uy, m)) { m.x += ux; m.y += uy; if (m.home) { m.home.x += ux; m.home.y += uy; } }
      }
      continue;
    }
    if (d < CAVE.horizon + 8) {
      m.sucked = { t: 0, a: Math.atan2(-dy, -dx), r0: Math.max(d, 6), s0: m.scale || 1 };
      m.state = 'hurt'; m.stun = 99999; setAnim(m, 'hurt'); continue;
    }
    const k = 1 - d / R, sp = (22 + 170 * k * k) * (m.heavy ? 0.65 : 1) * (m.holeGuard ? 0.5 : 1) * dt / 1000;
    const nx = dx / d, ny = dy / d;
    const tx = m.x + (nx - ny * 0.55) * sp, ty = m.y + (ny + nx * 0.55) * sp;   // inward + a swirl
    if (!w.blocked(tx, ty) || k > 0.6) { m.x = tx; m.y = ty; }
    else { m.x += nx * sp; m.y += ny * sp; }
    if (k > 0.4) { if (m.state !== 'hurt') setAnim(m, 'hurt'); m.state = 'hurt'; m.stun = Math.max(m.stun || 0, 250); }
  }
}
// Coming up on an open black hole: the big announcement, and ten low-rank creatures crawl out to guard it (they stay
// near the rift; the hole does not swallow them). Both happen once per opening, when you are close enough to see it.
function holeArrival(game, w, c) {
  const p = w.player, d = Math.hypot(c.x - p.x, c.y - p.y);
  if (!c.announced && d < 900) {
    c.announced = true; holeAnnounce(game, w, c, false);
  }
  if (!c.guarded && d < 700) {
    c.guarded = true; const R0 = regionAt(c.x);
    const pool = ZONES[c.zi].mobs.concat(ZONES[c.zi].mobs2 || []).filter(id => D.monsters[id]);
    for (let n = 0, tries = 0; n < 10 && tries < 160; tries++) {
      const a = Math.random() * Math.PI * 2, r = rand(150, 230), mx = c.x + Math.cos(a) * r, my = c.y + Math.sin(a) * r * 0.7;
      if (!mapReach(w.map, mx, my) || w.blocked(mx, my) || Math.hypot(mx - p.x, my - p.y) < 90) continue;
      const m = makeMonster(pick(pool), ZONES[c.zi].ranks[0], mx, my);
      Object.assign(m, { home: { x: mx, y: my }, dir: randi(0, 3), region: c.zi, area: R0 ? R0.key : null, holeGuard: true, smart: true });
      m.spell = m.spell || cardSpell({ sp: m.sp, tier: m.tier });   // smart: it combos you with its spell
      w.actors.push(m); n++;
      w.rings.push({ x: mx, y: my, r: 16, t: -n * 60, col: '#b06bff' });
    }
  }
}
function updateCaves(game, w, dt) {
  if (!w.caves) initCaves(w);
  const p = w.player;
  for (const c of w.caves) {
    if (c.open) holeArrival(game, w, c);
    c.t -= c.open ? dt : dt * nightMul(NIGHT.holes);   // night: black holes tear open twice as often
    if (!c.open && c.t <= 0) openCave(w, c);
    else if (c.open && c.t <= 0) { c.open = false; c.t = rand(CAVE.gapMin, CAVE.gapMax); }
    if (!c.open) continue;
    if (Math.abs(c.x - p.x) < 900 && Math.abs(c.y - p.y) < 700) pullIntoHole(w, c, dt);
    if (!p.dead && inHoleCore(p, c)) { enterCave(game, c); return true; }
  }
  return false;
}
// The black hole hangs over a dark crater: a violet lensing halo, the far half of a tilted white-hot accretion
// disk, the pitch-black core in its photon ring with the disk's far side lensed up over it, then the near half of
// the disk sweeping across. Streaks of light spiral in. It swells a little with every rank; the rank sits above it.
// ---------------------------------------------------------------- what a black hole does to the world round it
// THE SCAR: the land under a hole dies as it feeds. A ring of dead, greyed grass round a crater of cracked dark
// earth, its edge ragged (the same for a hole each time, seeded from where it opened), and fissures running out
// from its heart with a faint violet glow in them. It starts small and stays still; each time the hole climbs a
// rank, the ground breaks open in a jolt to its new size (holeCrackBurst).
const HOLE_WORLD = { scar0: 22, scarPer: 7, debris0: 18, debrisPer: 5, lens: 1.5 };
// THE PAINTED SCAR (from the user's artwork, turned into the game's pixel art: hard edges, five shades of each
// zone's own ground and a three-step violet for the fissures — assets/hole_scar_z<zone>_<stage>.png): five stages of
// the same crater, small to devastated. The scar's size picks its stage, cross-fading into the next as it spreads.
const HOLE_SCAR_ART = [0, 1, 2, 3].map(z => [1, 2, 3, 4, 5].map(i => `assets/hole_scar_z${z}_${i}.png`));
// C9 (2026-11-27): drawHoleScarArt() removed here, it was never called.
// the ground breaking open as the scar spreads: clods and chips of earth thrown out from its new edge, a cloud of
// dust, and a jolt underfoot when the hero is near
// C9 (2026-11-27): holeCrackBurst() removed here, it was never called.
// C9 (2026-11-27): drawHoleScar() removed here, it was never called.
// THE DEBRIS: the land torn up and drawn in. Tufts of grass, pebbles, leaves and clods of earth lift from all
// round the hole, spiral in on its pull (faster as they near), rise toward the floating core, and stretch into
// streaks as they cross its edge before vanishing — each piece reborn somewhere new each time round. More of it
// the higher the rank.
const DEBRIS_KIND = [['#5a8a3a', '#3e6a28', 2, 1], ['#8a8a86', '#5a5a58', 1, 1], ['#7ab040', '#c8b040', 2, 1], ['#6a4a2a', '#4a3018', 2, 2]];   // grass, pebble, leaf, clod
// C9 (2026-11-27): drawHoleDebris() removed here, it was never called.
// THE LENS: light bending round the core. What lies behind it — already drawn — is copied from round the core and
// laid back over a ring about it, magnified and turning very slowly, so the world seems to warp and swirl at its
// edge; then a thin, flickering photon ring of white light right at the edge of the dark.
let LENS_BUF = null;
function drawHoleLens(cx, cy, R, now) {
  const m = ctx.getTransform(), dx = m.a * cx + m.e, dy = m.d * cy + m.f, r = R * m.a * HOLE_WORLD.lens, S = Math.ceil(r * 2.6);
  if (S < 8 || dx < -S || dy < -S || dx > ctx.canvas.width + S || dy > ctx.canvas.height + S) return;
  const B = LENS_BUF || (LENS_BUF = document.createElement('canvas')); if (B.width < S || B.height < S) { B.width = B.height = Math.max(S, 256); }
  const g = B.getContext('2d'); g.clearRect(0, 0, S, S); g.drawImage(ctx.canvas, dx - S / 2, dy - S / 2, S, S, 0, 0, S, S);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.beginPath(); ctx.ellipse(dx, dy, r * 0.8, r * 0.62, 0, 0, Math.PI * 2); ctx.ellipse(dx, dy, r * 0.42, r * 0.32, 0, 0, Math.PI * 2); ctx.clip('evenodd');   // a tight ring round the core only
  ctx.translate(dx, dy); ctx.scale(1.1, 1.08); ctx.globalAlpha = 0.3; ctx.drawImage(B, 0, 0, S, S, -S / 2, -S / 2, S, S);   // still: bent light, not a swaying copy of the ground
  ctx.restore();
}
function drawPhotonRing(cx, cy, R, rank, now, coreR = 0) {
  const f = 0.75 + 0.25 * Math.sin(now / 90) * Math.sin(now / 37);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = `rgba(255,250,235,${0.55 * f})`; ctx.lineWidth = 0.8; ctx.shadowColor = rank >= 6 ? '#ff6a4a' : '#c8a8ff'; ctx.shadowBlur = 4 * RES;
  const gap = HOLE_GROW.gap, rx = Math.max(R * 0.34, coreR + gap), ry = Math.max(R * 0.34 * 0.92, coreR + gap);   // (once the core has grown past it, a true circle hugging the core)
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function drawCaves(w, now, items) {
  if (w.holeTexts && w.holeTexts.length) (w.lateDraw = w.lateDraw || []).push(() => drawHoleTexts(w, now));   // what the hole says as it feeds
  if (!w.caves) return;
  for (const c of w.caves) {
    if (!c.open) continue;
    const { x, y } = c, rank = caveRank(c), sc = 1 + rank * 0.05;   // (no dark pit on the ground under it any more)
    // the reach of its pull, marked on the ground
    const R = CAVE.pull * (1 + rank * 0.04);
    ctx.save(); ctx.strokeStyle = 'rgba(190,120,255,0.3)'; ctx.lineWidth = 1; ctx.setLineDash([3, 6]); ctx.lineDashOffset = -now / 40;
    ctx.beginPath(); ctx.ellipse(x, y, R, R * 0.55, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    const draw = () => drawBlackHole(c, x, y - holeLift(c), sc, rank, now);
    if (items) items.push({ y: y - 30, draw }); else draw();   // anything being swallowed draws over it
  }
}
// A ringed galaxy: a violet-blue nebula, three spiral arms of stars turning round a golden core with the black hole
// at its heart, and two tilted rings (like a planet's) that pass behind the core and in front of it.
function drawGalaxy(cx, cy, R, now, alpha = 1, backdrop = true, coreK = 1) {
  const tilt = 0.42, rot = now / 2600;
  if (backdrop) drawSpaceWindow(cx, cy, R, now, alpha);
  drawGalaxyLight(cx, cy, R, now, alpha, tilt, rot, false, backdrop, coreK);
}
// a window of deep space torn into the world, so the galaxy glows against the night whatever the ground (in the world
// this lies with the ground, under trees and people, so nothing standing beside the hole is cut off by it)
function drawSpaceWindow(cx, cy, R, now, alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha;
  const sp = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.75);
  sp.addColorStop(0, 'rgba(10,6,34,0.97)'); sp.addColorStop(0.6, 'rgba(14,8,44,0.88)'); sp.addColorStop(0.85, 'rgba(30,14,70,0.45)'); sp.addColorStop(1, 'rgba(30,14,70,0)');
  ctx.fillStyle = sp; ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.75, R * 1.75 * 0.72, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) { const an = i * 2.39996, rr = R * 1.6 * Math.sqrt((i * 0.618) % 1); ctx.globalAlpha = alpha * (0.35 + 0.5 * Math.abs(Math.sin(now / 500 + i)));
    ctx.fillStyle = '#ffffff'; ctx.fillRect(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr * 0.7, 1, 1); }   // distant stars
  ctx.restore();
}
// THE GALAXY'S TINT AS COLOURS (2026-11-28, phone lag fix). The black hole's banner tinted the galaxy with ctx.filter, run on each
// of its ~200 stars, rings and glows every frame for 3-4 s: on a phone each filtered draw is a pass of its own, the big hitch when
// a black hole appeared. The banner's filters are colour matrices (greyscale, sepia, saturate, hue-rotate, brightness), so each of
// the galaxy's colours is put through the same maths once (the spec's matrices, clamped after each step as the browser does: it
// matched the browser's own filter within 1 of 255) and the galaxy is drawn in those colours with no filter. galTint(f) returns
// that colour map for filter f, or null when f has anything else (then the banner keeps ctx.filter).
let GAL_TINT = null;
const galC = s => (GAL_TINT ? GAL_TINT(s) : s);
const GAL_MAPS = new Map();
function galMats(f) {
  const out = [], re = /([a-z-]+)\(\s*(-?[\d.]+)(deg|%)?\s*\)/g;
  if (f.replace(re, '').trim()) return null;
  let m;
  while ((m = re.exec(f))) {
    const fn = m[1]; let v = parseFloat(m[2]); if (m[3] === '%') v /= 100;
    if (fn === 'grayscale') { const a = 1 - Math.min(1, v); out.push([0.2126 + 0.7874 * a, 0.7152 - 0.7152 * a, 0.0722 - 0.0722 * a, 0.2126 - 0.2126 * a, 0.7152 + 0.2848 * a, 0.0722 - 0.0722 * a, 0.2126 - 0.2126 * a, 0.7152 - 0.7152 * a, 0.0722 + 0.9278 * a]); }
    else if (fn === 'sepia') { const a = 1 - Math.min(1, v); out.push([0.393 + 0.607 * a, 0.769 - 0.769 * a, 0.189 - 0.189 * a, 0.349 - 0.349 * a, 0.686 + 0.314 * a, 0.168 - 0.168 * a, 0.272 - 0.272 * a, 0.534 - 0.534 * a, 0.131 + 0.869 * a]); }
    else if (fn === 'saturate') out.push([0.213 + 0.787 * v, 0.715 - 0.715 * v, 0.072 - 0.072 * v, 0.213 - 0.213 * v, 0.715 + 0.285 * v, 0.072 - 0.072 * v, 0.213 - 0.213 * v, 0.715 - 0.715 * v, 0.072 + 0.928 * v]);
    else if (fn === 'hue-rotate') { const r = v * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); out.push([0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928, 0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.140, 0.072 - c * 0.072 - s * 0.283, 0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072]); }
    else if (fn === 'brightness') out.push([v, 0, 0, 0, v, 0, 0, 0, v]);
    else return null;
  }
  return out;
}
function galTint(f) {
  let F = GAL_MAPS.get(f); if (F !== undefined) return F;
  const Ms = galMats(f), memo = new Map();
  F = !Ms ? null : s => {
    let o = memo.get(s); if (o) return o;
    const q = cssRgba(s); let r = q[0] / 255, g = q[1] / 255, b = q[2] / 255;
    for (const m of Ms) { const R = m[0] * r + m[1] * g + m[2] * b, G = m[3] * r + m[4] * g + m[5] * b, B = m[6] * r + m[7] * g + m[8] * b; r = Math.min(1, Math.max(0, R)); g = Math.min(1, Math.max(0, G)); b = Math.min(1, Math.max(0, B)); }
    o = `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${q[3]})`; memo.set(s, o); return o;
  };
  // (the SSS+ banner's hue turns every frame: only the last few maps are kept)
  if (GAL_MAPS.size > 24) GAL_MAPS.delete(GAL_MAPS.keys().next().value);
  GAL_MAPS.set(f, F); return F;
}
function drawGalaxyLight(cx, cy, R, now, alpha, tilt, rot, bare, backdropStars = true, coreK = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'lighter';
  if (!bare) {
  const neb = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.5);   // the nebula glow
  neb.addColorStop(0, galC('rgba(255,220,180,0.55)')); neb.addColorStop(0.25, galC('rgba(170,110,255,0.35)')); neb.addColorStop(0.6, galC('rgba(70,90,220,0.18)')); neb.addColorStop(1, galC('rgba(30,20,90,0)'));
  ctx.fillStyle = neb; ctx.beginPath(); ctx.ellipse(cx, cy, R * 1.5, R * 1.5 * 0.7, 0, 0, Math.PI * 2); ctx.fill();
  }   // (bare: the banner wants the galaxy alone, with no glow round it)
  // spiral arms of stars, flattened to the galaxy's tilt
  ctx.save(); ctx.translate(cx, cy); ctx.scale(1, tilt + 0.15);
  for (let arm = 0; arm < 3; arm++) for (let i = 0; i < 46; i++) {
    const k = i / 46, r = R * (0.12 + k * 0.95), ang = rot + arm * Math.PI * 2 / 3 + k * 4.2 + Math.sin(i * 12.9 + arm) * 0.12;
    const x = Math.cos(ang) * r + Math.sin(i * 7.7) * 2.5, y = Math.sin(ang) * r + Math.cos(i * 5.3) * 2.5;
    const tw = 0.6 + 0.4 * Math.sin(now / 240 + i * 3 + arm);
    ctx.globalAlpha = alpha * (1 - k * 0.75) * tw; ctx.fillStyle = i % 5 === 0 ? galC('#ffffff') : k < 0.35 ? galC('#ffe0b0') : arm === 1 ? galC('#a8c0ff') : galC('#d8b0ff');
    const sz = i % 7 === 0 ? 2 : 1.2; ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
  }
  ctx.restore();
  ctx.restore();
  // the rings: back halves first
  const ring = (rr, w0, cols, front) => {
    ctx.save(); ctx.globalAlpha = alpha * (front ? 0.9 : 0.6); ctx.translate(cx, cy); ctx.rotate(-0.22); ctx.scale(1, 0.26);
    ctx.beginPath(); ctx.rect(-rr * 1.3, front ? 0 : -rr * 1.3, rr * 2.6, rr * 1.3); ctx.clip();
    const g = ctx.createRadialGradient(0, 0, rr - w0, 0, 0, rr + w0);
    g.addColorStop(0, galC('rgba(0,0,0,0)')); g.addColorStop(0.3, cols[0]); g.addColorStop(0.55, cols[1]); g.addColorStop(0.8, cols[2]); g.addColorStop(1, galC('rgba(0,0,0,0)'));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rr + w0, 0, Math.PI * 2); ctx.arc(0, 0, rr - w0, 0, Math.PI * 2, true); ctx.fill();
    ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = galC('#ffffff'); ctx.lineWidth = 1.4;
    for (let i = 0; i < 6; i++) { const an = now / (900 + i * 120) + i; ctx.globalAlpha = alpha * 0.5; ctx.beginPath(); ctx.arc(0, 0, rr + (i % 3 - 1) * w0 * 0.4, an, an + 0.4); ctx.stroke(); }   // glints racing round
    ctx.restore();
  };
  const rings = [[R * 1.05, R * 0.16, [galC('rgba(255,214,150,0.85)'), galC('rgba(255,170,110,0.7)'), galC('rgba(200,120,255,0.6)')]],
    [R * 1.38, R * 0.09, [galC('rgba(160,190,255,0.7)'), galC('rgba(220,200,255,0.65)'), galC('rgba(140,110,255,0.5)')]]];
  // the golden core first, so even the rings' back halves pass in front of its glow; then the black hole
  ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'lighter';
  const core = ctx.createRadialGradient(cx, cy, 1, cx, cy, R * 0.34); core.addColorStop(0, galC('rgba(255,255,240,1)')); core.addColorStop(0.4, galC('rgba(255,210,140,0.85)')); core.addColorStop(1, galC('rgba(255,150,80,0)'));
  ctx.fillStyle = core; ctx.beginPath(); ctx.arc(cx, cy, R * 0.34, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  for (const [rr, w0, cols] of rings) ring(rr, w0, cols, false);
  ctx.save(); ctx.globalAlpha = alpha; ctx.shadowColor = galC('#ffd8a0'); ctx.shadowBlur = 8 * RES; ctx.fillStyle = galC('#000000');
  ctx.beginPath(); ctx.arc(cx, cy, R * 0.13 * coreK, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = galC('rgba(255,240,210,0.95)'); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, R * 0.13 * coreK + 0.8, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  for (const [rr, w0, cols] of rings) ring(rr, w0, cols, true);
  if (backdropStars) {   // stars twinkling round it (the banner's galaxy; in the world the hole stands alone)
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 14; i++) { const an = i * 2.4 + now / 8000, rr = R * (1.5 + (i % 4) * 0.15), x = cx + Math.cos(an) * rr, y = cy + Math.sin(an) * rr * 0.6, tw = Math.max(0, Math.sin(now / 300 + i * 1.7));
      ctx.globalAlpha = alpha * tw; ctx.fillStyle = galC('#ffffff'); ctx.fillRect(x - 0.5, y - 2, 1, 4); ctx.fillRect(x - 2, y - 0.5, 4, 1); }
    ctx.restore();
  }
}
const HOLE_GROW = { per: 0.25, max: 4, ease: 0.06, gap: 1.6 };
function drawBlackHole(c, cx, cy, sc, rank, now) {
  const diskR = 42 * sc;
  drawHoleLens(cx, cy, 30 * sc, now);   // the world behind it bent round the core
  const G = HOLE_GROW, want = Math.min(G.max, 1 + (c.eaten || 0) * G.per); c.coreK = (c.coreK || 1) + (want - (c.coreK || 1)) * G.ease;   // the more it has swallowed, the bigger the dark
  drawGalaxy(cx, cy, 30 * sc, now, 1, false, c.coreK);
  drawPhotonRing(cx, cy, 30 * sc, rank, now, 30 * sc * 0.13 * c.coreK);
  const W = window.GAME && GAME.world, py = cy - diskR * 0.55 - 20, secs = Math.ceil(c.t / 1000), left = c.t / CAVE.life;
  if (W) (W.lateDraw = W.lateDraw || []).push(() => drawHolePlate(cx, py, rank, secs, now, left)); else drawHolePlate(cx, py, rank, secs, now, left);   // over the night's tint
}
// THE RANK PLATE over a black hole: a window onto the void, the rank gem on the left, the hole's name, the seconds
// it has left over a draining bar. The higher the rank, the graver it looks (HOLE_DREAD) — by restraint, not by
// decoration: the warm gold rounded plate of a common BLACK HOLE (F–C) hardens into bronze with cut corners (DEEP RIFT,
// B–A), then dark iron with a crimson hairline and a slow pulse (VOID MAW, S–SS), and at the top a sharp-ended
// obsidian blade (WORLD-EATER, SSS–SSS+): near-black, a single thin rift of red light across it, an obsidian shard
// for a gem with a red core, its name in pale bone letters set wide apart, and almost no movement but a deep, slow
// breath of light. Drawn after the night's tint (world.lateDraw).
const HOLE_DREAD = [
  { name: 'BLACK HOLE',  cut: 0, frame: ['#fff0b0', '#e0a63a', '#a8661c', '#ffd77a'], neb: [120, 70, 200], title: ['#fff6c8', '#ffd25a', '#d08a20'], edge: '#2a1206', glow: null,      w: 120 },
  { name: 'DEEP RIFT',   cut: 4, frame: ['#e8c8a0', '#a8743a', '#4a2a14', '#c89a6a'], neb: [110, 50, 130], title: ['#ffe8d0', '#e8a868', '#8a4a20'], edge: '#1e0c04', glow: '#c86a3a', w: 120 },
  { name: 'VOID MAW',    cut: 7, frame: ['#8a8a96', '#3a3a46', '#121218', '#5a5a66'], neb: [70, 10, 30],   title: ['#f0e0d8', '#d8b8b0', '#8a5a58'], edge: '#0a0000', glow: '#a01010', w: 124 },
  { name: 'WORLD-EATER', cut: -1, frame: ['#3a3a42', '#16161c', '#050508', '#2a2a32'], neb: [40, 0, 6],   title: ['#f4ece0', '#e0d4c4', '#a8988a'], edge: '#000000', glow: '#8a0000', w: 150 },
];
const dreadOf = rank => HOLE_DREAD[rank >= 8 ? 3 : rank >= 6 ? 2 : rank >= 4 ? 1 : 0];
// the plate's outline: rounded (cut 0), cut corners (cut > 0), or a blade pointed at both ends (cut -1)
function platePath(x, y, w, h, cut) {
  ctx.beginPath();
  if (cut === 0) { rrect(ctx, x, y, w, h, 7); return; }
  if (cut < 0) { const t = h / 2; ctx.moveTo(x, y + t); ctx.lineTo(x + t, y); ctx.lineTo(x + w - t, y); ctx.lineTo(x + w, y + t); ctx.lineTo(x + w - t, y + h); ctx.lineTo(x + t, y + h); ctx.closePath(); return; }
  ctx.moveTo(x + cut, y); ctx.lineTo(x + w - cut, y); ctx.lineTo(x + w, y + cut); ctx.lineTo(x + w, y + h - cut); ctx.lineTo(x + w - cut, y + h); ctx.lineTo(x + cut, y + h); ctx.lineTo(x, y + h - cut); ctx.lineTo(x, y + cut); ctx.closePath();
}
// letters set apart (the grave names), centred or left-aligned at x
function spacedPix(str, x, y, size, cols, edge, gap, align = 'left') {
  const im = [...str].map(ch => pixText(ch, fontPx(size), 700, cols, edge)), wd = [...str].map(ch => textW(ch, size));
  let tw = wd.reduce((a, b) => a + b, 0) + gap * (str.length - 1), cx = align === 'center' ? x - tw / 2 : x;
  im.forEach((I, i) => { drawPix(I, cx + wd[i] / 2, y, 'center'); cx += wd[i] + gap; });
  return tw;
}
// THE EVIL AURA round a plate, after the classic power-up aura (a hero lit up by his own energy): a darkness
// gathers round the plate so the light reads; a flame-shaped ENVELOPE of energy hugs it, its crown rising in
// flickering peaks and its sides flaring, in three nested layers that brighten toward the plate (a wide dark-crimson
// veil, a red body, a hot inner sheath); the plate's own edge burns with a thin white-hot RIM LIGHT; the whole
// aura FLICKERS like a living flame, and sparks lift off it. In the hole's colours: crimson and violet, not gold.
// It wakes with the rank (a faint shimmer on DEEP RIFT, full on VOID MAW, a storm round WORLD-EATER, with red
// lightning forking through it) and swells as time runs out. The front=true call draws the rim light over the plate.
const auraHash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// C9 (2026-11-27): auraEnvelope() removed here, it was never called.
// C9 (2026-11-27): drawHoleAura() removed here, it was never called.
// WHAT THE HOLE SAYS when it feeds, in its own voice rather than a plain floating word:
//   DEVOURED — slams in oversized and shaking, split into a blood-red ghost that snaps back into the letters, pale
//   bone lettering set wide over a smear of darkness and a crimson rift that tears open beneath it; under it the
//   hole's hunger as a row of diamonds (the meal just eaten flashes white). Then it rises and crumbles into ash.
//   ASCENDS — when it ranks up: the new rank huge in its colour over a burst of darkness, ASCENDS beneath, a
//   shock of red light, and the same crumbling end. Drawn after the night's tint (world.lateDraw).
const HOLE_TEXT = { life: 1700, slam: 160 };
function holeText(w, c, kind) {
  (w.holeTexts = w.holeTexts || []).push({ x: c.x, y: c.y - holeLift(c) - 70, cx: c.x, cy: c.y - holeLift(c), t0: performance.now(), kind, fed: c.fed || 0, need: holeNeed(c), rank: caveRank(c), top: c.grade >= 9 - ZONES[c.zi].ranks[0] });
  w.holeTexts = w.holeTexts.filter(h => performance.now() - h.t0 < HOLE_TEXT.life).slice(-4);
}
// DEVOURED, eaten: the word slams in (pale bone, a red ghost snapping into it), hangs a moment while the hole tugs
// at it (each letter leaning and trembling toward the core), then the hole swallows it letter by letter, the nearest
// first: each one spirals in, stretching into a streak along its fall, spinning, shrinking and reddening, a fading
// trail behind it, and is gone into the dark. The hunger diamonds under it are pulled in after the letters.
const DEVOUR = { hold: 520, eat: 1050 };
function drawDevoured(h, now, idx) {
  const age = now - h.t0, slam = Math.max(0, 1 - age / HOLE_TEXT.slam), word = 'DEVOURED', sz = 7.5 * (1 + slam * 0.6), gap = 2;
  const x = Math.round(h.x + slam * 3 * Math.sin(age * 0.9)), y = Math.round(h.y - idx * 4 - 4 * (1 - Math.min(1, age / 200)));
  const ws = [...word].map(ch => ctw(ch, sz)), tot = ws.reduce((a, b) => a + b, 0) + gap * (word.length - 1);
  const bone = ['#f6eee2', '#e2cfc0', '#9a6a60'];
  // the order it eats them: nearest the core first
  const pos = []; let px = x - tot / 2; ws.forEach((wd, i) => { pos.push([px + wd / 2, y]); px += wd + gap; });
  const order = pos.map((p, i) => [Math.hypot(p[0] - h.cx, p[1] - h.cy), i]).sort((a, b) => a[0] - b[0]).map(e => e[1]);
  const glyph = (ch, cols, edge) => pixText(ch, fontPx(sz), 700, cols, edge);
  ctx.save();
  pos.forEach(([lx, ly], i) => {
    const start = DEVOUR.hold + order.indexOf(i) * 70, q = Math.max(0, Math.min(1, (age - start) / (DEVOUR.eat - DEVOUR.hold - 300)));
    if (q >= 1) return;
    const dx = h.cx - lx, dy = h.cy - ly, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    // before it falls: a lean and a tremble toward the hole, growing as its turn nears
    const tug = Math.min(1, Math.max(0, (age - 180) / Math.max(1, start - 180))), tr = tug * 1.2 * Math.sin(now / 23 + i * 2);
    let gx = lx + ux * tug * 2 + tr * -uy, gy = ly + uy * tug * 2 + tr * ux, rot = 0, sx = 1, sy = 1, a = 1;
    if (q > 0) {   // falling in: a spiral, accelerating
      const e = q * q, ang = Math.atan2(-dy, -dx) + e * 1.8 * (i % 2 ? 1 : -1), r = d * (1 - e);   // starts right where the letter sits, curls in
      gx = h.cx + Math.cos(ang) * r; gy = h.cy + Math.sin(ang) * r * (1 - 0.3 * e);
      rot = e * 6 * (i % 2 ? 1 : -1); sx = Math.max(0.05, 1 - e * 0.95) * (1 + e * 2.2); sy = Math.max(0.05, 1 - e); a = 1 - e * 0.6;
      // the streak it leaves
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45 * (1 - e);
      const tg = ctx.createLinearGradient(lx, ly, gx, gy); tg.addColorStop(0, 'rgba(160,20,40,0)'); tg.addColorStop(1, 'rgba(255,90,70,0.9)');
      ctx.strokeStyle = tg; ctx.lineWidth = 1.4 * (1 - e) + 0.4; ctx.beginPath(); ctx.moveTo(lx + (gx - lx) * 0.4, ly + (gy - ly) * 0.4); ctx.lineTo(gx, gy); ctx.stroke(); ctx.restore();
    }
    ctx.save(); ctx.translate(gx, gy); ctx.rotate(rot + (q > 0 ? Math.atan2(uy, ux) * 0 : 0)); ctx.scale(sx, sy); ctx.globalAlpha = a;
    if (slam > 0) drawPix(glyph(word[i], ['#ff3a2a', '#b01010', '#500000'], null), 3 * slam, slam, 'center');   // the red ghost snapping in
    drawPix(glyph(word[i], q > 0.3 ? ['#ffb0a0', '#e04030', '#601010'] : bone, '#000000'), 0, 0, 'center');
    ctx.restore();
  });
  // the hunger diamonds, pulled in last
  if (!h.top) {
    const n = h.need, gp = 7, x0 = x - (n - 1) * gp / 2;
    for (let i = 0; i < n; i++) {
      const start = DEVOUR.hold + word.length * 70 + i * 40, q = Math.max(0, Math.min(1, (age - start) / 420)); if (q >= 1) continue;
      const bx = x0 + i * gp, by = y + 12, e = q * q, dx2 = bx + (h.cx - bx) * e, dy2 = by + (h.cy - by) * e, s2 = 1 - e;
      const full = i < h.fed, fresh = i === h.fed - 1 && age < 400;
      ctx.fillStyle = full ? (fresh ? '#ffffff' : '#d01818') : 'rgba(30,10,14,0.8)';
      ctx.beginPath(); ctx.moveTo(dx2, dy2 - 3 * s2); ctx.lineTo(dx2 + 2.5 * s2, dy2); ctx.lineTo(dx2, dy2 + 3 * s2); ctx.lineTo(dx2 - 2.5 * s2, dy2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = full ? '#ff6a4a' : 'rgba(180,40,40,0.7)'; ctx.lineWidth = 0.6; ctx.stroke();
    }
  }
  ctx.restore();
}
function drawHoleTexts(w, now) {
  const L = (w.holeTexts || []).filter(h => now - h.t0 < HOLE_TEXT.life); w.holeTexts = L;
  L.forEach((h, idx) => {
    const age = now - h.t0, k = age / HOLE_TEXT.life, slam = Math.max(0, 1 - age / HOLE_TEXT.slam);
    const fade = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4, rise = k < 0.55 ? 0 : (k - 0.55) * 26, shake = slam * 3 * Math.sin(age * 0.9);
    const x = Math.round(h.x + shake), y = Math.round(h.y - rise - idx * 4 - 4 * (1 - Math.min(1, age / 200)));
    ctx.save(); ctx.globalAlpha = fade;
    if (h.kind !== 'rank') { drawDevoured(h, now, idx); ctx.restore(); return; }   // eaten by the hole, letter by letter
    // a crimson rift tearing open beneath the words
    const tear = Math.min(1, age / 260) * 38, ry = y + (h.kind === 'rank' ? 9 : 6);
    const rg = ctx.createLinearGradient(x - tear, 0, x + tear, 0); rg.addColorStop(0, 'rgba(255,30,20,0)'); rg.addColorStop(0.5, 'rgba(255,60,40,0.95)'); rg.addColorStop(1, 'rgba(255,30,20,0)');
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rg; ctx.fillRect(x - tear, ry, tear * 2, 1);
    ctx.fillStyle = 'rgba(255,40,20,0.25)'; ctx.fillRect(x - tear * 0.7, ry - 1, tear * 1.4, 3);
    ctx.globalCompositeOperation = 'source-over';
    const sz = (h.kind === 'rank' ? 7 : 7.5) * (1 + slam * 0.6), bone = ['#f6eee2', '#e2cfc0', '#9a6a60'];
    if (h.kind === 'rank') {
      // the new rank, huge in its colour, over a burst of darkness and a shock of red
      const col = rankColor(h.rank, now), solid = col[0] === '#' ? col : rankSolid(h.rank), big = 16 * (1 + slam * 0.8);
      ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,40,30,${(1 - Math.min(1, age / 500)) * 0.8})`; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(x, y - 10, 10 + age * 0.08, 5 + age * 0.03, 0, 0, Math.PI * 2); ctx.stroke(); ctx.globalCompositeOperation = 'source-over';
      if (slam > 0) drawPix(pixText(RANKS[h.rank], fontPx(big), 700, ['#ff2a1a', '#a00a0a', '#400000'], null), x + 3 * slam, y - 10, 'center');   // the red ghost
      drawPix(pixText(RANKS[h.rank], fontPx(big), 700, ['#ffffff', solid, mixCol(solid, '#000000', 0.5)], '#000000'), x, y - 10, 'center');
      spacedPix('ASCENDS', x, y + 3, sz, bone, '#000000', 2.5, 'center');
    } else {
      if (slam > 0) spacedPix('DEVOURED', x + 3 * slam, y + 1 * slam, sz, ['#ff3a2a', '#b01010', '#500000'], null, 2, 'center');   // the red ghost snapping back in
      spacedPix('DEVOURED', x, y, sz, bone, '#000000', 2, 'center');
      if (!h.top) {   // its hunger: a diamond per meal it needs, filled as it feeds, the newest flashing white
        const n = h.need, gap = 7, x0 = x - (n - 1) * gap / 2;
        for (let i = 0; i < n; i++) {
          const dx = Math.round(x0 + i * gap), dy = y + 12, full = i < h.fed, fresh = i === h.fed - 1 && age < 400;
          ctx.fillStyle = full ? (fresh ? '#ffffff' : '#d01818') : 'rgba(0,0,0,0.6)';
          ctx.beginPath(); ctx.moveTo(dx, dy - 3); ctx.lineTo(dx + 2.5, dy); ctx.lineTo(dx, dy + 3); ctx.lineTo(dx - 2.5, dy); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = full ? '#ff6a4a' : 'rgba(180,40,40,0.6)'; ctx.lineWidth = 0.6; ctx.stroke();
        }
      }
    }
    // the end: the words crumble into ash, flakes peeling up off them
    if (k > 0.55) {
      const q = (k - 0.55) / 0.45;
      for (let i = 0; i < 18; i++) {
        const fx = x - 30 + (i * 37) % 60 + Math.sin(i * 2 + age / 200) * 3, fy = y - q * (10 + (i % 5) * 4) - (i % 3);
        ctx.globalAlpha = fade * (0.4 + 0.6 * ((i * 7) % 3) / 2); ctx.fillStyle = i % 4 ? '#3a2a28' : '#c02010'; ctx.fillRect(Math.round(fx), Math.round(fy), 1, 1);
      }
    }
    ctx.restore();
  });
}

// THE DREAD: a black hole of S rank or higher is felt before it is seen. Within range of one (and more the
// closer you stand, the higher its rank, the less time it has left), the world reacts: the colour drains out of
// everything and it darkens toward a bruised red; darkness seeps in unevenly from the screen's edges, swelling and
// receding.
// The plate over the hole is drawn after all this, so it alone stays clean and bright. (holeDread → dread 0..1)
const DREAD = { range: 620, min: 6 };
let DREAD_BUF = null;
function holeDread(w) {
  if (!w || !w.caves || !w.player || w.cave) return { d: 0 };
  let best = { d: 0 };
  for (const c of w.caves) {
    if (!c.open) continue;
    const rank = caveRank(c); if (rank < DREAD.min) continue;
    const dist = Math.hypot(c.x - w.player.x, c.y - w.player.y); if (dist > DREAD.range) continue;
    const near = 1 - dist / DREAD.range, tier = rank >= 8 ? 1 : 0.65, urg = 1 - c.t / CAVE.life;
    const d = Math.min(1, Math.pow(near, 0.7) * tier * (0.85 + 0.3 * urg));
    if (d > best.d) best = { d, urg, c };
  }
  return best;
}
function drawDread(w, now) {
  const D = holeDread(w); w.dread = D.d;
  if (D.d <= 0.01) return;
  const d = D.d, t = now / 1000;
  ctx.save();
  // the colour drains out of the world, and it darkens toward a bruised red — everywhere but the hole itself, which
  // keeps its colour: a clear zone round it, the drain fading in over a few soft bands out from its edge
  const drain = a => {
    ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = `rgba(128,128,128,${0.75 * d * a})`; ctx.fillRect(0, 0, VW, VH);
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(${Math.round(150 - 40 * d)},${Math.round(110 - 70 * d)},${Math.round(115 - 70 * d)},${0.55 * d * a})`; ctx.fillRect(0, 0, VW, VH);
    ctx.globalCompositeOperation = 'source-over';
  };
  const c = D.c, Z = w.zoom || ZOOM, cam = w.cam || { x: 0, y: 0 }, sc = 1 + caveRank(c) * 0.05;
  const hx = (c.x - cam.x) * Z, hy = (c.y - holeLift(c) - cam.y) * Z, rx = 56 * sc * Z, ry = rx * 0.62, BANDS = 6, step = 0.16;
  const ell = (k) => { ctx.moveTo(hx + rx * k, hy); ctx.ellipse(hx, hy, rx * k, ry * k, 0, 0, Math.PI * 2); };
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, VW, VH); ell(1 + BANDS * step); ctx.clip('evenodd'); drain(1); ctx.restore();   // outside the zone: the full drain
  for (let i = 0; i < BANDS; i++) {   // the soft edge: bands from the hole outward, each draining a little more
    ctx.save(); ctx.beginPath(); ell(1 + (i + 1) * step); ell(1 + i * step); ctx.clip('evenodd'); drain((i + 1) / (BANDS + 1)); ctx.restore();
  }
  // a vignette closing in
  const r0 = VH * (0.62 - 0.22 * d), vg = ctx.createRadialGradient(VW / 2, VH / 2, r0, VW / 2, VH / 2, VW * 0.72);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${0.85 * d})`);
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
  // darkness seeping in unevenly from the edges: soft black pools that swell and recede on slow, separate rhythms,
  // painted small and stretched smooth over the screen, so it has no shapes, only a creeping, breathing edge
  const B = DREAD_BUF || (DREAD_BUF = document.createElement('canvas')); B.width = 96; B.height = 54;
  const g = B.getContext('2d'); g.clearRect(0, 0, 96, 54);
  const n = 16;
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, per = i % 4, slow = Math.sin(t * (0.23 + (i % 5) * 0.07) + i * 2.7), slow2 = Math.sin(t * 0.13 + i * 1.3);
    const pos = per === 0 ? [u * 96, 0] : per === 1 ? [96, u * 54] : per === 2 ? [u * 96, 54] : [0, u * 54];
    const r = (6 + 20 * d) * (0.3 + 0.7 * (slow + 1) / 2) * (i % 3 === 0 ? 1.45 : i % 3 === 1 ? 0.75 : 1);   // very uneven: some pools reach far in, some barely show
    const inward = (i % 3 === 0 ? 4 : -3) * (0.5 + 0.5 * slow2), x = pos[0] + slow2 * 8 * (per % 2 ? 0 : 1) + (per === 1 ? -inward : per === 3 ? inward : 0), y = pos[1] + slow2 * 5 * (per % 2 ? 1 : 0) + (per === 0 ? inward : per === 2 ? -inward : 0);
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${0.9 * d})`); gr.addColorStop(0.55, `rgba(4,0,3,${0.55 * d})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.imageSmoothingEnabled = true; ctx.drawImage(B, 0, 0, 96, 54, 0, 0, VW, VH);
  ctx.restore();
}
// THE PAINTED PLATES (assets/hole_plate_*.png, cut from the user's artwork): one frame per tier of dread, each with
// its gem socket (centre found from the socket's dark interior), title window and timer groove measured in the
// art's own pixels; the game lays the rank gem, the
// name, the seconds and the draining bar into them. Until the art has loaded, the drawn plate below stands in.
const HOLE_PLATE_ART = [
  { src: 'assets/hole_plate_black.png',      gem: [91, 82, 50],  title: [255, 19, 544, 52],  bar: [262, 122, 537, 137] },
  { src: 'assets/hole_plate_rift.png',       gem: [89, 82, 50],  title: [255, 17, 540, 49],  bar: [260, 124, 535, 139] },
  { src: 'assets/hole_plate_maw.png',        gem: [94, 97, 52],  title: [257, 31, 548, 62],  bar: [245, 136, 547, 153] },
  { src: 'assets/hole_plate_worldeater.png', gem: [147, 90, 50], title: [305, 24, 600, 63],  bar: [312, 125, 598, 142] },
];
const HOLE_PLATE_SCALE = 0.15;   // art pixels → world pixels (about the width of the hole's disk)
function drawHolePlateArt(cx, ty, rank, secs, now, left) {
  const D = dreadOf(rank), lvl = HOLE_DREAD.indexOf(D), A = HOLE_PLATE_ART[lvl], im = img(A.src);
  if (!im || !im.complete || !im.naturalWidth) return false;
  const S = HOLE_PLATE_SCALE, w = im.naturalWidth * S, h = im.naturalHeight * S, x0 = Math.round(cx - w / 2), y0 = Math.round(ty - h / 2);
  const col = rankColor(rank, now), solid = col[0] === '#' ? col : rankSolid(rank), k = Math.max(0, Math.min(1, left)), glow = D.glow || solid;
  const breath = lvl >= 2 ? 0.5 + 0.5 * Math.sin(now / (lvl >= 3 ? 1500 : 900)) : 0.5 + 0.5 * Math.sin(now / 420);
  const R = (r4) => [x0 + r4[0] * S, y0 + r4[1] * S, (r4[2] - r4[0]) * S, (r4[3] - r4[1]) * S];
  ctx.save();
  // its shadow on the ground below, and a glow of its tier round it
  ctx.shadowColor = lvl ? glow : 'rgba(0,0,0,0.7)'; ctx.shadowBlur = (lvl >= 2 ? 4 + 8 * breath : 5) * RES; ctx.shadowOffsetY = lvl ? 0 : 2 * RES;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(im, x0, y0, w, h);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  // a glint travelling along the frame
  { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gx = x0 + w * (0.15 + 0.7 * ((now / 4200) % 1)), sg = ctx.createLinearGradient(gx - 10, 0, gx + 10, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, `rgba(255,240,220,${lvl >= 2 ? 0.25 : 0.4})`); sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg; ctx.fillRect(gx - 10, y0 + 2, 20, 1.5); ctx.restore(); }
  // the title window: the name, and the seconds left
  const [tx, tyy, tw, th] = R(A.title), mid = tyy + th / 2 + 0.5;
  if (lvl >= 2) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(160,10,10,${0.08 + 0.12 * breath})`; ctx.fillRect(tx + 2, tyy + 1, tw - 4, th - 2); ctx.restore(); }   // the window smoulders
  // the name, centred in the window and set as large (and as wide apart) as fits
  const ts = S / 0.24;   // text scales with the plate
  let fs = 7.2 * ts, gap = (lvl >= 2 ? (lvl >= 3 ? 1.6 : 1) : 0.4) * ts; const fitW = (f, g) => [...D.name].reduce((a2, ch) => a2 + textW(ch, f), 0) + g * (D.name.length - 1);
  while (fs > 4 && fitW(fs, gap) > tw - 5 * ts) { if (gap > 0.3) gap -= 0.2; else fs -= 0.2; }
  spacedPix(D.name, tx + tw / 2, mid + 1, fs, ['#000000', '#000000', '#000000'], null, gap, 'center'); spacedPix(D.name, tx + tw / 2, mid, fs, D.title, D.edge, gap, 'center');
  // the seconds left, in the open band on the right of the plate (between the window and the groove)
  const [bx0, by0, bw0] = R(A.bar), sy = (mid + by0) / 2 + 1, sxR = Math.min(x0 + w - 10 * ts - (lvl >= 3 ? 26 * ts : 0), bx0 + bw0 + 22 * ts);
  text(`${secs}s`, sxR, sy, secs <= 15 ? '#ff6a5a' : lvl >= 2 ? '#e0d0c8' : '#f4ecf8', Math.max(4.6, 7 * ts), 'right');
  // the timer groove: the bar draining, glossy, a spark at its end on the calmer ones
  const [bx, by, bw, bh] = R(A.bar), barCol = lvl >= 2 ? (lvl >= 3 ? '#b01408' : '#d02a1a') : solid;
  if (k > 0) {
    ctx.save(); rrect(ctx, bx + 1, by + 0.8, (bw - 2) * k, bh - 1.6, (bh - 1.6) / 2); ctx.clip();
    const bar = ctx.createLinearGradient(0, by, 0, by + bh); bar.addColorStop(0, mixCol(barCol, '#ffffff', 0.45)); bar.addColorStop(0.5, barCol); bar.addColorStop(1, mixCol(barCol, '#000000', 0.4));
    ctx.fillStyle = bar; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(bx, by + 1, bw, Math.max(0.8, bh * 0.25));
    ctx.restore();
    if (lvl < 2) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.shadowColor = barCol; ctx.shadowBlur = 5 * RES; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(bx + 1 + (bw - 2) * k, by + bh / 2, 1.3 + breath * 0.8, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  }
  // the rank gem in its socket: a cut stone for the common ones, an obsidian shard with a red core for the grave ones
  const gx = x0 + A.gem[0] * S, gy = y0 + A.gem[1] * S, gr = A.gem[2] * S * 0.78;
  if (lvl >= 2) {
    const ob = ctx.createLinearGradient(gx - gr, gy - gr, gx + gr, gy + gr); ob.addColorStop(0, '#2a2a34'); ob.addColorStop(0.5, '#08080c'); ob.addColorStop(1, '#16161e');
    ctx.fillStyle = ob; ctx.beginPath(); ctx.moveTo(gx, gy - gr); ctx.lineTo(gx + gr, gy); ctx.lineTo(gx, gy + gr); ctx.lineTo(gx - gr, gy); ctx.closePath(); ctx.fill();
    const core = ctx.createRadialGradient(gx, gy + 1, 0, gx, gy + 1, gr * 0.8); core.addColorStop(0, `rgba(255,70,30,${0.55 + 0.35 * breath})`); core.addColorStop(1, 'rgba(120,0,0,0)');
    ctx.fillStyle = core; ctx.beginPath(); ctx.arc(gx, gy + 1, gr * 0.8, 0, Math.PI * 2); ctx.fill();
  } else {
    const gem = ctx.createRadialGradient(gx - gr * 0.35, gy - gr * 0.4, 1, gx, gy, gr); gem.addColorStop(0, '#ffffff'); gem.addColorStop(0.3, solid); gem.addColorStop(1, mixCol(solid, '#000000', 0.65));
    ctx.fillStyle = gem; ctx.beginPath(); ctx.moveTo(gx, gy - gr); ctx.lineTo(gx + gr, gy); ctx.lineTo(gx, gy + gr); ctx.lineTo(gx - gr, gy); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.moveTo(gx - gr * 0.5, gy - gr * 0.1); ctx.lineTo(gx, gy - gr * 0.6); ctx.lineTo(gx + gr * 0.1, gy - gr * 0.45); ctx.lineTo(gx - gr * 0.35, gy); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // the rank, in the plate's own lettering (the same metal as its name), sized to fill the socket; the rank's colour
  // only as a glow behind it, and a "+" as a small raised mark so SSS+ still fits
  const R2 = RANKS[rank], plus = R2.endsWith('+'), core2 = plus ? R2.slice(0, -1) : R2;
  let rs = 11; while (rs > 3.8 && textW(core2, rs) > gr * 1.55) rs -= 0.3;
  ctx.save(); ctx.shadowColor = rank >= 9 ? `hsl(${(now / 6) % 360},90%,60%)` : solid; ctx.shadowBlur = (3 + 3 * breath) * RES;
  drawPix(pixText(core2, fontPx(rs), 700, D.title, D.edge), gx - (plus ? 1.5 : 0), gy + 1, 'center');
  ctx.restore();
  drawPix(pixText(core2, fontPx(rs), 700, D.title, D.edge), gx - (plus ? 1.5 : 0), gy + 1, 'center');   // crisp over its glow
  if (plus) drawPix(pixText('+', fontPx(rs * 0.7), 700, D.title, D.edge), gx + textW(core2, rs) / 2 + 0.5, gy - rs * 0.32, 'center');
  return true;
}
function drawHolePlate(cx, ty, rank, secs, now, left = 1) {
  if (drawHolePlateArt(cx, ty, rank, secs, now, left)) return;   // the painted frames (preloaded at startup)
  return;   // not loaded yet: show nothing rather than flash the old drawn plate (kept below)
  const D = dreadOf(rank), lvl = HOLE_DREAD.indexOf(D), col = rankColor(rank, now), solid = col[0] === '#' ? col : rankSolid(rank);
  const k = Math.max(0, Math.min(1, left));
  const breath = lvl >= 2 ? 0.5 + 0.5 * Math.sin(now / (lvl >= 3 ? 1500 : 900)) : 0.5 + 0.5 * Math.sin(now / 420);   // slower the graver
  const w = D.w, h = 30, x0 = Math.round(cx - w / 2 + 8), y0 = Math.round(ty - 15), cut = D.cut;
  const metal = (y, hh) => { const g = ctx.createLinearGradient(0, y, 0, y + hh); D.frame.forEach((c, i) => g.addColorStop(i / 3, c)); return g; };
  const glow = D.glow || solid;
  ctx.save();
  // its shadow on the ground below, so it floats
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(cx + 8, y0 + h + 20, w * 0.42, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 6 * RES; ctx.shadowOffsetY = 3 * RES;
  ctx.fillStyle = '#000'; platePath(x0, y0 + 1, w, h, cut); ctx.fill(); ctx.restore();
  // the plate and its glow
  ctx.shadowColor = glow; ctx.shadowBlur = (lvl >= 2 ? 4 + 8 * breath : 5 + 5 * breath) * RES;
  ctx.fillStyle = lvl >= 2 ? '#040306' : '#0a0616'; platePath(x0, y0, w, h, cut); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.save(); platePath(x0, y0, w, h, cut); ctx.clip();
  const [nr, ng, nb] = D.neb, neb = ctx.createRadialGradient(x0 + w * 0.6, y0 + h * 0.5, 2, x0 + w * 0.6, y0 + h * 0.5, w * 0.6);
  neb.addColorStop(0, `rgba(${nr},${ng},${nb},${lvl >= 2 ? 0.55 + 0.25 * breath : 0.7})`); neb.addColorStop(1, 'rgba(4,2,6,0)');
  ctx.fillStyle = neb; ctx.fillRect(x0, y0, w, h);
  if (lvl < 2) {   // stars drifting through the calmer windows
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 18; i++) {
      const sx = x0 + ((i * 53.7 - now / 90 * (0.4 + (i % 3) * 0.3)) % w + w) % w, sy = y0 + 3 + (i * 37.3) % (h - 6);
      ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(now / 600 + i)); ctx.fillStyle = i % 5 ? '#ffffff' : solid; ctx.fillRect(sx, sy, 1, 1);
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  if (lvl >= 3) {   // the world-eater: one thin rift of red light across the dark, breathing
    const ry = y0 + h * 0.62, rg = ctx.createLinearGradient(x0, 0, x0 + w, 0);
    rg.addColorStop(0, 'rgba(255,40,20,0)'); rg.addColorStop(0.35, `rgba(255,60,30,${0.35 + 0.4 * breath})`); rg.addColorStop(0.65, `rgba(255,90,40,${0.45 + 0.4 * breath})`); rg.addColorStop(1, 'rgba(255,40,20,0)');
    ctx.strokeStyle = rg; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(x0 + 10, ry + 1); ctx.lineTo(x0 + w * 0.42, ry - 1.5); ctx.lineTo(x0 + w * 0.55, ry + 0.5); ctx.lineTo(x0 + w - 10, ry - 1); ctx.stroke();
    ctx.fillStyle = `rgba(160,10,0,${0.06 + 0.06 * breath})`; ctx.fillRect(x0, ry - 6, w, 12);
  }
  const ins = ctx.createLinearGradient(0, y0, 0, y0 + h); ins.addColorStop(0, 'rgba(0,0,0,0.65)'); ins.addColorStop(0.28, 'rgba(0,0,0,0)'); ins.addColorStop(0.85, 'rgba(0,0,0,0)'); ins.addColorStop(1, 'rgba(255,255,255,0.10)');
  ctx.fillStyle = ins; ctx.fillRect(x0, y0, w, h);   // recessed: the frame's shadow falls on the top of the window
  const insX = ctx.createLinearGradient(x0, 0, x0 + w, 0); insX.addColorStop(0, 'rgba(0,0,0,0.45)'); insX.addColorStop(0.08, 'rgba(0,0,0,0)'); insX.addColorStop(0.92, 'rgba(0,0,0,0)'); insX.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = insX; ctx.fillRect(x0, y0, w, h);
  const glass = ctx.createLinearGradient(0, y0, 0, y0 + h * 0.5); glass.addColorStop(0, `rgba(255,255,255,${lvl >= 2 ? 0.07 : 0.13})`); glass.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glass; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + w, y0); ctx.lineTo(x0 + w, y0 + h * 0.32); ctx.quadraticCurveTo(x0 + w / 2, y0 + h * 0.5, x0, y0 + h * 0.38); ctx.closePath(); ctx.fill();   // a curved glass reflection
  ctx.restore();
  // the frame: its metal, a dark inner line, and for the graver ones a crimson hairline
  platePath(x0 + 1.2, y0 + 1.2, w - 2.4, h - 2.4, cut > 0 ? cut - 0.5 : cut); ctx.strokeStyle = metal(y0, h); ctx.lineWidth = lvl >= 3 ? 2.2 : 2.8; ctx.stroke();
  ctx.save(); platePath(x0, y0, w, h, cut); ctx.clip();
  const lit = ctx.createLinearGradient(x0, y0, x0 + w * 0.5, y0 + h); lit.addColorStop(0, 'rgba(255,255,255,0.75)'); lit.addColorStop(0.5, 'rgba(255,255,255,0)');
  platePath(x0 + 0.4, y0 + 0.4, w - 0.8, h - 0.8, cut > 0 ? cut : cut); ctx.strokeStyle = lit; ctx.lineWidth = 0.8; ctx.stroke();   // lit outer edge, top left
  const drk = ctx.createLinearGradient(x0 + w * 0.5, y0, x0 + w, y0 + h); drk.addColorStop(0, 'rgba(0,0,0,0)'); drk.addColorStop(1, 'rgba(0,0,0,0.8)');
  platePath(x0 + 0.4, y0 + 0.4, w - 0.8, h - 0.8, cut > 0 ? cut : cut); ctx.strokeStyle = drk; ctx.lineWidth = 0.8; ctx.stroke();   // shadowed outer edge, bottom right
  ctx.restore();
  { const gxs = x0 + w * (0.22 + 0.5 * ((now / 3800) % 1)), sg = ctx.createLinearGradient(gxs - 14, 0, gxs + 14, 0);   // a glint travelling along the top of the frame
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, `rgba(255,255,255,${lvl >= 2 ? 0.35 : 0.7})`); sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg; ctx.fillRect(gxs - 14, y0 + 0.6, 28, 1.4); }
  platePath(x0 + 3, y0 + 3, w - 6, h - 6, cut > 0 ? cut - 2 : cut); ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineWidth = 0.8; ctx.stroke();
  if (lvl >= 2) { platePath(x0 + 4, y0 + 4, w - 8, h - 8, cut > 0 ? cut - 3 : cut); ctx.strokeStyle = `rgba(200,20,10,${0.35 + 0.35 * breath})`; ctx.lineWidth = 0.6; ctx.stroke(); }
  else { platePath(x0 + 4, y0 + 4, w - 8, h - 8, cut > 0 ? cut - 3 : cut); ctx.strokeStyle = hexA(solid, 0.3 + 0.3 * breath); ctx.lineWidth = 0.7; ctx.stroke(); }
  // the pointer down to the hole
  ctx.fillStyle = metal(y0 + h - 2, 8); ctx.beginPath(); ctx.moveTo(cx - 5, y0 + h - 1); ctx.lineTo(cx + 5, y0 + h - 1); ctx.lineTo(cx, y0 + h + 6); ctx.closePath(); ctx.fill();
  // the gem: a cut stone in a bezel for the common ones; an obsidian shard with a red core for the grave ones
  const gx = x0 + (lvl >= 3 ? 4 : -2), gy = y0 + h / 2, gr = 12;
  if (lvl >= 2) {
    ctx.shadowColor = glow; ctx.shadowBlur = (3 + 6 * breath) * RES;
    ctx.fillStyle = metal(gy - gr - 3, gr * 2 + 6); ctx.beginPath(); ctx.moveTo(gx, gy - gr - 4); ctx.lineTo(gx + gr + 2, gy); ctx.lineTo(gx, gy + gr + 4); ctx.lineTo(gx - gr - 2, gy); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    const ob = ctx.createLinearGradient(gx - gr, gy - gr, gx + gr, gy + gr); ob.addColorStop(0, '#2a2a34'); ob.addColorStop(0.5, '#08080c'); ob.addColorStop(1, '#16161e');
    ctx.fillStyle = ob; ctx.beginPath(); ctx.moveTo(gx, gy - gr - 1.5); ctx.lineTo(gx + gr - 0.5, gy); ctx.lineTo(gx, gy + gr + 1.5); ctx.lineTo(gx - gr + 0.5, gy); ctx.closePath(); ctx.fill();
    const core = ctx.createRadialGradient(gx, gy + 1, 0, gx, gy + 1, gr * 0.75); core.addColorStop(0, `rgba(255,70,30,${0.55 + 0.35 * breath})`); core.addColorStop(1, 'rgba(120,0,0,0)');
    ctx.fillStyle = core; ctx.beginPath(); ctx.arc(gx, gy + 1, gr * 0.75, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(gx - gr * 0.5, gy - 2); ctx.lineTo(gx, gy - gr * 0.85); ctx.lineTo(gx + gr * 0.5, gy - 2); ctx.stroke();
  } else {
    ctx.shadowColor = glow; ctx.shadowBlur = (4 + 4 * breath) * RES;
    ctx.fillStyle = metal(gy - gr - 3, gr * 2 + 6); ctx.beginPath(); ctx.arc(gx, gy, gr + 3, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(20,8,4,0.9)'; ctx.beginPath(); ctx.arc(gx, gy, gr + 0.8, 0, Math.PI * 2); ctx.fill();
    const gem = ctx.createRadialGradient(gx - 4, gy - 5, 1, gx, gy, gr); gem.addColorStop(0, '#ffffff'); gem.addColorStop(0.28, solid); gem.addColorStop(1, mixCol(solid, '#000000', 0.7));
    ctx.fillStyle = gem; ctx.beginPath(); ctx.arc(gx, gy, gr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.beginPath(); ctx.ellipse(gx - 4, gy - 5, 3, 1.7, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 7; i++) { const an = now / 700 + i / 7 * Math.PI * 2; ctx.globalAlpha = Math.sin(an) > 0 ? 0.9 : 0.3; ctx.fillStyle = i % 2 ? '#ffffff' : solid; ctx.fillRect(gx + Math.cos(an) * (gr + 7) - 1, gy + Math.sin(an) * (gr + 7) * 0.35 - 1, 2, 2); }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  ctx.restore();
  const R2 = RANKS[rank];
  drawPix(pixText(R2, fontPx(R2.length > 2 ? (lvl >= 2 ? (R2.length > 3 ? 4.8 : 5.6) : 6.6) : lvl >= 2 ? 8 : 9), 700, lvl >= 2 ? ['#f4ece0', '#e8dccc', '#b8a898'] : ['#ffffff', '#ffffff', mixCol(solid, '#ffffff', 0.5)], 'rgba(0,0,0,0.9)'), gx, gy + 1, 'center');
  // the name (set wide apart on the graver ones), the time, the bar
  const tx = gx + gr + (lvl >= 3 ? 8 : 8), tw = x0 + w - (lvl >= 3 ? 16 : 9) - tx;
  if (lvl >= 2) { spacedPix(D.name, tx, y0 + 11, 7, ['#000000', '#000000', '#000000'], null, lvl >= 3 ? 2 : 1); spacedPix(D.name, tx, y0 + 10, 7, D.title, D.edge, lvl >= 3 ? 2 : 1); }   // embossed: a dark drop under the letters
  else { drawPix(pixText(D.name, fontPx(7.5), 700, ['#000000', '#000000', '#000000'], null), tx, y0 + 11, 'left'); drawPix(pixText(D.name, fontPx(7.5), 700, D.title, D.edge), tx, y0 + 10, 'left'); }
  text(`${secs}s`, x0 + w - (lvl >= 3 ? 16 : 9), y0 + 10, lvl >= 2 ? (secs <= 15 ? '#ff6a5a' : '#c8b8b0') : secs <= 15 ? '#ff8a8a' : '#e8eef8', 6.6, 'right');
  ctx.save();
  const by = y0 + 18, bh = lvl >= 2 ? 4 : 6, barCol = lvl >= 2 ? '#b01408' : solid;
  ctx.fillStyle = 'rgba(0,0,0,0.75)'; rrect(ctx, tx, by, tw, bh, bh / 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(tx + 2, by, tw - 4, 1);   // sunk: a shadow along its top edge
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(tx + 2, by + bh, tw - 4, 0.8);   // and a lip of light under it
  ctx.strokeStyle = lvl >= 2 ? 'rgba(160,140,130,0.25)' : 'rgba(255,214,140,0.35)'; ctx.lineWidth = 0.6; rrect(ctx, tx + 0.3, by + 0.3, tw - 0.6, bh - 0.6, bh / 2); ctx.stroke();
  if (k > 0) {
    ctx.save(); rrect(ctx, tx + 1, by + 1, (tw - 2) * k, bh - 2, (bh - 2) / 2); ctx.clip();
    const bar = ctx.createLinearGradient(0, by, 0, by + bh); bar.addColorStop(0, mixCol(barCol, '#ffffff', lvl >= 2 ? 0.3 : 0.5)); bar.addColorStop(1, mixCol(barCol, '#000000', 0.35));
    ctx.fillStyle = bar; ctx.fillRect(tx, by, tw, bh);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(tx, by + 1, tw, Math.max(1, bh * 0.3));   // glossy top of the fill
    if (lvl < 2) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; for (let sx = tx + 8; sx < tx + tw; sx += 8) ctx.fillRect(sx, by, 1, bh); }
    ctx.restore();
    if (lvl < 2) { ctx.globalCompositeOperation = 'lighter'; ctx.shadowColor = barCol; ctx.shadowBlur = 5 * RES; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(tx + 1 + (tw - 2) * k, by + bh / 2, 1.6 + breath, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
}

function enterCave(game, c) {
  const outside = game.world, p = outside.player;
  c.open = false; c.t = rand(CAVE.gapMin, CAVE.gapMax);
  const Z = ZONES[c.zi];
  const w = makeVoidWorld();
  w.cave = true; w.name = `Black Hole · ${Z.name}`; w.zone = c.zi;
  // party moves in
  const party = outside.actors.filter(a => a === p || (a.ally && a.owner === p));
  outside.actors = outside.actors.filter(a => !party.includes(a));
  const sx = VOID_C.x, sy = VOID_C.y + VOID_C.ry - 44;
  for (const a of party) { a.x = sx + (a === p ? 0 : rand(-14, 14)); a.y = sy + (a === p ? 0 : 10); a.vx = a.vy = 0; a.state = 'free'; setAnim(a, 'idle', true); w.actors.push(a); }
  w.player = p; w.portals = []; w.from = { x: c.x, y: c.y + 12 };   // no way out but through the boss (or a fall)
  // inside the black hole: no small fry, just one huge boss of the hole's rank at the far end of the platform
  const rank = caveRank(c), bx = VOID_C.x, by = VOID_C.y - VOID_C.ry + 56;
  const pool = Z.mobs.filter(id => D.monsters[id]);
  const bossSp = pool.slice().sort((p1, p2) => SPECIES[p2].hp - SPECIES[p1].hp)[0];
  const boss = makeMonster(bossSp, rank, bx, by);
  Object.assign(boss, { boss: true, scale: 2.1, heavy: true, dir: 0, smart: true }); giveWildKit(boss);
  boss.spell = boss.spell || cardSpell({ sp: bossSp, tier: rank });   // smart: it combos you with its spell
  boss.maxHp = boss.hp = Math.round(boss.maxHp * (8 + rank)); boss.atk *= 1.8; boss.def += rank * 2;
  boss.home = { x: bx, y: by };
  w.actors.push(boss); w.boss = boss;
  w.onKill = m => {
    onMonsterKill(game, w, m);
    if (m.boss) {
      bumpStat('holeBosses');
      questEvent(game, 'cave');
      game.toast(`BLACK HOLE BOSS DEFEATED: rank ${RANKS[rank]} treasure!`, '#ffd23f');
      const chest = makeMapObject([3, 0, Math.round(m.x), Math.round(m.y)]);
      if (chest) w.objects.push(chest);
      openChest(w, chest);
      blackHoleLoot(game, w, m, rank);
      game.gainExp(killExp(rank) * (10 + rank)); netShare(game, 'caveBoss', { rank });   // (online co-op: the hole's bonus for each friend too, net.js)
      if (typeof holeQuestBossKill === 'function') holeQuestBossKill(game, w, rank, m);   // travellers' black hole quests
      w.won = true; w.leaveT = HOLE_LEAVE_MS;   // the hole collapses: the hoard flies to you, then you are thrown back out
      game.toast('The black hole collapses — gather the hoard, you are thrown back out in a moment…', '#e0b0ff');
    }
  };
  w.onPlayerDown = () => { game.toast('The black hole spits you out…', '#ff8a8a'); w.leaveT = 1800; };
  game.outside = outside; game.world = w;
  game.toast(`Inside the black hole: one rank ${RANKS[rank]} boss guards its hoard`, '#e0b0ff');
}
function exitCave(game) {
  const w = game.world, out = game.outside, p = w.player;
  const party = w.actors.filter(a => a === p || (a.ally && a.owner === p));
  for (const a of party) { a.x = w.from.x + (a === p ? 0 : rand(-14, 14)); a.y = w.from.y + (a === p ? 0 : 8); a.vx = a.vy = 0; a.state = 'free'; setAnim(a, 'idle', true); out.actors.push(a); }
  const fell = p.dead;
  if (p.dead || p.remove || p.alpha < 1) revivePlayer(out, p, p.dead ? 0.5 : p.hp / p.maxHp);
  out.player = p; game.world = out; game.outside = null;
  unstick(out, p);   // the spot where the hole was may have filled up (crates, rocks): step to the nearest open ground
  if (fell) { sendHome(out, p); game.toast(`You wake at home in ${typeof homePlace === 'function' ? homePlace(game.profile) : 'Hearthvale'}`, '#ffe9a8'); if (typeof wakeHint === 'function') wakeHint(game); }   // no checkpoints: a defeat sends you home
}
// Is the hero boxed in (can't take a step in any direction)? Then move to the nearest open, reachable spot.
function boxedIn(w, p) { return [[6, 0], [-6, 0], [0, 6], [0, -6]].every(([dx, dy]) => w.blocked(p.x + dx, p.y + dy, p)); }
function unstick(w, p) {
  if (!boxedIn(w, p) && !w.blocked(p.x, p.y, p)) return false;
  const tx0 = Math.floor(p.x / T), ty0 = Math.floor(p.y / T);
  for (let r = 1; r <= 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const x = (tx0 + dx) * T + 8, y = (ty0 + dy) * T + 10;
    if (w.map && w.map.reach && !mapReach(w.map, x, y)) continue;
    if (w.blocked(x, y, p) || boxedIn(w, { ...p, x, y })) continue;
    p.x = x; p.y = y; p.vx = p.vy = 0; return true;
  }
  return false;
}
function updateCave(game, w, dt) {
  const p = w.player;
  w.caveTime = (w.caveTime || 0) + dt; if (!p.dead) w.minHpFrac = Math.min(w.minHpFrac ?? 1, p.hp / p.maxHp);   // for the SWIFT and UNSCATHED quests
  w.actors = w.actors.filter(a => !a.remove);
  collectDrops(game, w, dt);
  updateProps(w, dt);
  // nobody leaves the platform: anyone knocked or launched past its edge lands back on it (the edge only blocks
  // walking, so a boss thrown through the air used to land out in space)
  for (const a of w.actors) {
    if (inVoidFloor(a.x, a.y, 12)) continue;
    const rx = VOID_C.rx - 14, ry = VOID_C.ry - 14, dx = (a.x - VOID_C.x) / rx, dy = (a.y - VOID_C.y) / ry, r = Math.hypot(dx, dy) || 1;
    a.x = VOID_C.x + dx / r * rx; a.y = VOID_C.y + dy / r * ry; a.vx = a.vy = 0;
    if (a.home && !inVoidFloor(a.home.x, a.home.y, 12)) a.home = { x: a.x, y: a.y };
  }
  if (w.won) for (const d of w.drops) d.pulled = true;   // the hoard flies to you
  if (w.leaveT != null) { w.leaveT -= dt; if (w.leaveT <= 0) exitCave(game); }
}
function tintCanvas(src, col) {
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const g = c.getContext('2d'); g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = 0.5; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
  return c;
}

// the black hole boss's hoard: worth the fight, and richer the higher the hole's rank
function blackHoleLoot(game, w, m, rank) {
  const pr = game.profile, mobs = ZONES[w.zone].mobs.filter(id => D.monsters[id]), up = () => Math.min(9, rank + 1);
  const loot = [];
  for (let i = 0; i < 2 + Math.floor(rank / 3); i++) loot.push({ kind: 'card', item: makeCard(i === 0 ? m.sp : pick(mobs), i === 0 || Math.random() < 0.25 ? up() : rank) });
  loot.push({ kind: 'card', item: makeCard(pick(ARCANA_CARDS), rank) });   // every hoard holds an Arcana spell card
  for (let i = 0; i < 1 + Math.floor(rank / 4); i++) loot.push({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), Math.random() < 0.3 ? up() : rank, pr.cls) });
  for (let i = 0; i < 3; i++) loot.push({ kind: 'goods', item: makeGoods(up()) });
  for (let i = 0; i < 3 + Math.floor(rank / 2); i++) loot.push({ kind: 'coin', item: { tier: 9 } });
  loot.forEach((d, i) => { const a = i / loot.length * Math.PI * 2; w.drops.push({ ...d, x: m.x + Math.cos(a) * 22, y: m.y + Math.sin(a) * 11 }); });
  w.rings.push({ x: m.x, y: m.y, r: 60, t: 0, col: '#ffd23f' }, { x: m.x, y: m.y, r: 34, t: -150, col: '#c890ff' });
  w.drops.push({ kind: 'relic', item: makeRelic(m.sp, rank, 'hole'), x: m.x, y: m.y - 14 });
  w.flash = { t: 0, dur: 400, col: '#ffe8a0' };
}

// Inside the black hole: an obsidian arena floating in deep space. The singularity itself looms in the sky
// beyond the far edge: a pitch-black core, its lensed photon ring arching over and under it, and a white-hot
// accretion disk slicing across, all turning. The floor is polished black tiles with faintly glowing violet seams,
// a gold inlay ring and spokes, the hole's light reflected on the far side and a slowly turning rune circle at the
// centre. The platform's broken underside glows with crystal veins; debris and streaks of light spiral past.
const VOID_W = 760, VOID_H = 440, VOID_C = { x: 380, y: 300, rx: 250, ry: 105 }, VOID_HOLE = { x: 380, y: 152, r: 48 };   // short enough that the hole stays in view
const VOID_S = 2;
const HOLE_LEAVE_MS = 4500;   // after the boss falls: time for the chest and the hoard before you are thrown out   // backdrop canvases are drawn at 2× so edges stay crisp
const inVoidFloor = (x, y, pad = 0) => ((x - VOID_C.x) / (VOID_C.rx - pad)) ** 2 + ((y - VOID_C.y) / (VOID_C.ry - pad)) ** 2 < 1;
let VOID_BG = null, VOID_FLOOR = null;
function makeVoidWorld() {
  const w = newWorld({ x0: 0, y0: 0, x1: VOID_W, y1: VOID_H });
  w.zoom = 1.1;
  VOID_BG = VOID_BG || renderVoidSky(); VOID_FLOOR = VOID_FLOOR || renderVoidFloor();
  w.bg = document.createElement('canvas'); w.bg.width = w.bg.height = 1;   // the sky is drawn crisp, at 2×, in decorBehind
  w.bgX = 0; w.bgY = 0;
  w.objects = [];
  w.blocked = (x, y, a) => !(a && a.state === 'air') && !inVoidFloor(x, y, 10);
  w.decorBehind = drawVoidBehind;
  w.decor = drawVoidFront;
  return w;
}
function voidCanvas() {
  const c = document.createElement('canvas'); c.width = VOID_W * VOID_S; c.height = VOID_H * VOID_S;
  const g = c.getContext('2d'); g.scale(VOID_S, VOID_S);
  return [c, g];
}
// static sky: deep space, nebula clouds and stars
function renderVoidSky() {
  const [c, g] = voidCanvas(), r = rng(404);
  const sky = g.createLinearGradient(0, 0, 0, VOID_H);
  sky.addColorStop(0, '#07030f'); sky.addColorStop(0.5, '#0b0518'); sky.addColorStop(1, '#030108');
  g.fillStyle = sky; g.fillRect(0, 0, VOID_W, VOID_H);
  for (const [x, y, rad, col] of [[150, 140, 220, 'rgba(110,40,170,0.22)'], [640, 210, 240, 'rgba(40,60,170,0.2)'], [380, 120, 300, 'rgba(160,60,140,0.16)'], [120, 470, 200, 'rgba(70,20,120,0.2)'], [660, 500, 180, 'rgba(30,80,150,0.16)']]) {
    const n = g.createRadialGradient(x, y, 0, x, y, rad);
    n.addColorStop(0, col); n.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = n; g.fillRect(0, 0, VOID_W, VOID_H);
  }
  for (let i = 0; i < 700; i++) {
    const b = r(), x = r() * VOID_W, y = r() * VOID_H, s = b > 0.985 ? 1.6 : b > 0.9 ? 1 : 0.6;
    g.fillStyle = b > 0.97 ? '#ffe2b8' : b > 0.6 ? 'rgba(220,215,255,0.9)' : 'rgba(170,160,230,0.55)';
    g.fillRect(x, y, s, s);
    if (b > 0.993) {   // a few bright stars with a cross glint
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(x - 3, y + 0.5, 7.6, 0.5); g.fillRect(x + 0.5, y - 3, 0.5, 7.6);
    }
  }
  return c;
}
function renderVoidFloor() {
  const [c, g] = voidCanvas(), r = rng(909), { x: cx, y: cy, rx, ry } = VOID_C;
  // broken underside: a thick slab of dark rock with strata and glowing crystal veins, hanging spurs below
  const depth = 46;
  g.save();
  g.beginPath(); g.ellipse(cx, cy + depth, rx - 4, ry - 2, 0, 0, Math.PI); g.lineTo(cx - rx, cy); g.ellipse(cx, cy, rx, ry, 0, Math.PI, 0, true); g.closePath();
  const ug = g.createLinearGradient(0, cy, 0, cy + ry + depth);
  ug.addColorStop(0, '#2c2440'); ug.addColorStop(0.6, '#191326'); ug.addColorStop(1, '#0a0712');
  g.fillStyle = ug; g.fill(); g.clip();
  for (let k = 1; k < 5; k++) {   // strata
    g.strokeStyle = `rgba(0,0,0,${0.25 + k * 0.05})`; g.lineWidth = 1;
    g.beginPath(); g.ellipse(cx, cy + k * depth / 5 + 4, rx - 2, ry, 0, 0.05, Math.PI - 0.05); g.stroke();
  }
  for (let i = 0; i < 16; i++) {   // crystal veins
    const a = Math.PI * (0.08 + 0.84 * r()), x0 = cx + Math.cos(a) * rx * 0.98, y0 = cy + Math.sin(a) * ry + 6;
    g.strokeStyle = 'rgba(190,120,255,0.75)'; g.lineWidth = 1; g.shadowColor = '#c080ff'; g.shadowBlur = 6;
    g.beginPath(); g.moveTo(x0, y0);
    let x = x0, y = y0;
    for (let s = 0; s < 4; s++) { x += (r() - 0.5) * 10; y += 5 + r() * 7; g.lineTo(x, y); }
    g.stroke();
  }
  g.restore();
  for (let i = 0; i < 30; i++) {   // spurs hanging below
    const a = Math.PI * (0.04 + 0.92 * i / 29), x = cx + Math.cos(a) * (rx - 14), y = cy + depth - 4 + Math.sin(a) * (ry - 2);
    const h = 10 + r() * 26, wd = 6 + r() * 8;
    const sg = g.createLinearGradient(0, y, 0, y + h); sg.addColorStop(0, '#1a1426'); sg.addColorStop(1, '#07050c');
    g.fillStyle = sg; g.beginPath(); g.moveTo(x - wd, y); g.lineTo(x + wd, y); g.lineTo(x + (r() - 0.5) * 5, y + h); g.closePath(); g.fill();
    if (r() < 0.35) { g.fillStyle = 'rgba(200,140,255,0.9)'; g.beginPath(); g.moveTo(x - 2, y + h * 0.4); g.lineTo(x + 2, y + h * 0.4); g.lineTo(x, y + h * 0.75); g.closePath(); g.fill(); }
  }
  // the floor: polished obsidian tiles, glowing seams
  g.save();
  g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.clip();
  const TS = 24;
  for (let ty = cy - ry - TS; ty < cy + ry + TS; ty += TS) for (let tx = cx - rx - TS / 2; tx < cx + rx + TS; tx += TS) {
    const v = Math.floor(r() * 8);
    const tg = g.createLinearGradient(tx, ty, tx + TS, ty + TS);
    tg.addColorStop(0, `rgb(${34 + v},${28 + v},${52 + v})`); tg.addColorStop(1, `rgb(${18 + v},${14 + v},${30 + v})`);
    g.fillStyle = tg; g.fillRect(tx, ty, TS, TS);
    g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(tx + 1, ty + 1, TS - 2, 0.6);
    if (r() < 0.25) { g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.moveTo(tx + 3, ty + TS - 3); g.lineTo(tx + TS - 3, ty + 3); g.lineTo(tx + TS - 6, ty + 3); g.lineTo(tx + 3, ty + TS - 6); g.fill(); }   // glossy glint
  }
  g.strokeStyle = 'rgba(160,100,255,0.28)'; g.lineWidth = 0.7;   // seams
  g.beginPath();
  for (let ty = cy - ry - TS; ty < cy + ry + TS; ty += TS) { g.moveTo(cx - rx, ty); g.lineTo(cx + rx, ty); }
  for (let tx = cx - rx - TS / 2; tx < cx + rx + TS; tx += TS) { g.moveTo(tx, cy - ry); g.lineTo(tx, cy + ry); }
  g.stroke();
  // the hole's light reflected on the far side, darker toward the near edge
  const rf = g.createRadialGradient(cx, cy - ry, 10, cx, cy - ry, rx * 0.95);
  rf.addColorStop(0, 'rgba(255,190,120,0.32)'); rf.addColorStop(0.4, 'rgba(200,110,220,0.14)'); rf.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rf; g.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
  const vg = g.createRadialGradient(cx, cy, rx * 0.4, cx, cy, rx * 1.05);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)');
  g.fillStyle = vg; g.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
  // gold inlay: an inner ring, eight spokes to the edge, a medallion at the centre
  const gold = (lw, a) => { g.strokeStyle = `rgba(232,190,100,${a})`; g.lineWidth = lw; };
  gold(1.6, 0.8); g.beginPath(); g.ellipse(cx, cy, rx * 0.56, ry * 0.56, 0, 0, Math.PI * 2); g.stroke();
  gold(0.6, 0.6); g.beginPath(); g.ellipse(cx, cy, rx * 0.56 - 4, ry * 0.56 - 2.4, 0, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.ellipse(cx, cy, rx * 0.86, ry * 0.86, 0, 0, Math.PI * 2); g.stroke();
  gold(1, 0.55);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + Math.PI / 8;
    g.beginPath(); g.moveTo(cx + Math.cos(a) * rx * 0.56, cy + Math.sin(a) * ry * 0.56); g.lineTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); g.stroke();
  }
  gold(1.2, 0.7); g.beginPath(); g.ellipse(cx, cy, 22, 12, 0, 0, Math.PI * 2); g.stroke();
  g.restore();
  // rim: a gold band, a dark lip and a violet glow line
  g.strokeStyle = '#0a0612'; g.lineWidth = 5; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.stroke();
  const bg = g.createLinearGradient(0, cy - ry, 0, cy + ry);
  bg.addColorStop(0, '#fff0b8'); bg.addColorStop(0.5, '#c8963c'); bg.addColorStop(1, '#7a5420');
  g.strokeStyle = bg; g.lineWidth = 2.2; g.beginPath(); g.ellipse(cx, cy, rx - 1.5, ry - 1.5, 0, 0, Math.PI * 2); g.stroke();
  g.save(); g.shadowColor = '#c080ff'; g.shadowBlur = 8;
  g.strokeStyle = 'rgba(210,160,255,0.9)'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(cx, cy, rx + 2, ry + 2, 0, 0, Math.PI * 2); g.stroke();
  g.restore();
  return c;
}
// the singularity in the sky, drawn behind the platform
function drawVoidHole(now) {
  const { x: cx, y: cy, r: core } = VOID_HOLE, diskR = core * 3.6, rot = now / 1400;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const halo = ctx.createRadialGradient(cx, cy, core, cx, cy, diskR * 1.3);
  halo.addColorStop(0, 'rgba(255,180,120,0.45)'); halo.addColorStop(0.25, 'rgba(200,90,200,0.22)'); halo.addColorStop(1, 'rgba(40,10,90,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, diskR * 1.3, 0, Math.PI * 2); ctx.fill();
  // matter streaming in from all around
  for (let i = 0; i < 40; i++) {
    const k = ((now / 2600) + i / 40) % 1, a = i * 2.39 - k * 2.6, rr = diskR * 1.6 * (1 - k) + core * 1.2;
    ctx.globalAlpha = Math.sin(k * Math.PI) * 0.7; ctx.strokeStyle = i % 4 ? '#e0c0ff' : '#ffd8a8'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(cx, cy, rr, rr * 0.55, 0, a, a + 0.3); ctx.stroke();
  }
  ctx.restore();
  const disk = front => {   // thin tilted disk, Doppler-bright on the left
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 0.16);
    ctx.beginPath(); ctx.rect(-diskR * 1.1, front ? 0 : -diskR * 1.1, diskR * 2.2, diskR * 1.1); ctx.clip();
    const g = ctx.createRadialGradient(0, 0, core * 1.15, 0, 0, diskR);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.15, '#fff0c8'); g.addColorStop(0.4, '#ffb060'); g.addColorStop(0.7, 'rgba(210,80,170,0.8)'); g.addColorStop(1, 'rgba(80,20,140,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, diskR, 0, Math.PI * 2); ctx.arc(0, 0, core * 1.15, 0, Math.PI * 2, true); ctx.fill('evenodd');
    const dop = ctx.createLinearGradient(-diskR, 0, diskR, 0);
    dop.addColorStop(0, 'rgba(255,255,255,0.35)'); dop.addColorStop(0.5, 'rgba(0,0,0,0)'); dop.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = dop; ctx.fill('evenodd');
    ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5;
    for (let i = 0; i < 18; i++) {
      const a = rot * (1 + (i % 4) * 0.3) + i * 0.71, rr = core * 1.3 + (i % 6) * (diskR - core * 1.3) / 6;
      ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(0, 0, rr, a, a + 0.4); ctx.stroke();
    }
    ctx.restore();
  };
  disk(false);
  // lensed photon ring: the far side of the disk bent over the top and under the bottom of the core
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [lw, col] of [[9, 'rgba(255,140,80,0.25)'], [5, 'rgba(255,190,120,0.55)'], [2, 'rgba(255,245,225,0.95)']]) {
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.ellipse(cx, cy, core * 1.42, core * 1.3, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#000000'; ctx.beginPath(); ctx.arc(cx, cy, core, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,250,240,0.9)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, core + 0.6, 0, Math.PI * 2); ctx.stroke();
  disk(true);
}
function drawVoidBehind(w, now) {
  const { x: cx, y: cy, rx, ry } = VOID_C;
  ctx.drawImage(VOID_BG, 0, 0, VOID_W, VOID_H);
  drawVoidHole(now);
  // drifting rocks far behind the platform
  for (let i = 0; i < 9; i++) {
    const a = now / (14000 + i * 900) + i * 0.7, d = 1.25 + (i % 3) * 0.12;
    const x = cx + Math.cos(a) * rx * d, y = cy - 30 + Math.sin(a) * ry * d * 0.9;
    if (Math.sin(a) > 0.2) continue;   // the near ones are drawn in front
    drawVoidRock(x, y, 3 + (i % 4) * 1.5, now / 900 + i, 0.75);
  }
  ctx.drawImage(VOID_FLOOR, 0, 0, VOID_W, VOID_H);
  // the rune circle at the centre turns, and a spark runs round the gold ring
  ctx.save(); ctx.translate(cx, cy); ctx.scale(1, ry / rx); ctx.globalCompositeOperation = 'lighter';
  const pulse = 0.5 + 0.5 * Math.sin(now / 500);
  for (const [R, dir, n, col] of [[rx * 0.42, 1, 24, 'rgba(190,130,255,'], [rx * 0.3, -1, 16, 'rgba(255,200,120,']]) {
    ctx.strokeStyle = col + (0.35 + 0.25 * pulse) + ')'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, R - 6, 0, Math.PI * 2); ctx.stroke();
    const rot = dir * now / 4000;
    for (let i = 0; i < n; i++) {   // runes between the two rings
      const a = rot + i / n * Math.PI * 2, x = Math.cos(a) * (R - 3), y = Math.sin(a) * (R - 3);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(-1.5, -1.6); ctx.lineTo(1.5, -1.6); ctx.moveTo(0, -1.6); ctx.lineTo(0, 1.6);
      if (i % 2) { ctx.moveTo(-1.5, 1.6); ctx.lineTo(1.5, 0); }
      ctx.stroke(); ctx.restore();
    }
  }
  ctx.strokeStyle = `rgba(200,150,255,${0.25 + 0.2 * pulse})`; ctx.lineWidth = 1;   // star inside
  ctx.beginPath();
  for (let i = 0; i <= 6; i++) { const a = now / 6000 + i * Math.PI * 4 / 6, R = rx * 0.24; i ? ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R) : ctx.moveTo(Math.cos(a) * R, Math.sin(a) * R); }
  ctx.stroke();
  for (let s = 0; s < 2; s++) {   // sparks racing round the gold inlay
    const a = now / 1500 + s * Math.PI, x = Math.cos(a) * rx * 0.56, y = Math.sin(a) * rx * 0.56;
    const sg = ctx.createRadialGradient(x, y, 0, x, y, 14);
    sg.addColorStop(0, 'rgba(255,240,190,0.9)'); sg.addColorStop(1, 'rgba(255,200,100,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // motes rising off the rim
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 36; i++) {
    const k = (now / 3000 + i * 0.137) % 1, a = i * 2.13, x = cx + Math.cos(a) * rx * 0.98, y = cy + Math.sin(a) * ry * 0.98 - k * 40;
    ctx.globalAlpha = Math.sin(k * Math.PI) * 0.8; ctx.fillStyle = i % 3 ? '#c8a0ff' : '#ffe0b0';
    ctx.fillRect(x, y, 1.3, 1.3);
  }
  ctx.restore();
}
function drawVoidFront(w, now) {
  const { x: cx, y: cy, rx, ry } = VOID_C;
  for (let i = 0; i < 9; i++) {
    const a = now / (14000 + i * 900) + i * 0.7, d = 1.25 + (i % 3) * 0.12;
    if (Math.sin(a) <= 0.2) continue;
    drawVoidRock(cx + Math.cos(a) * rx * d, cy - 30 + Math.sin(a) * ry * d * 0.9, 4 + (i % 4) * 2, now / 900 + i, 1);
  }
}
function drawVoidRock(x, y, s, spin, lit) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(spin * 0.3);
  ctx.fillStyle = `rgba(${Math.round(40 * lit)},${Math.round(32 * lit)},${Math.round(58 * lit)},1)`;
  ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.9, -s * 0.2); ctx.lineTo(s * 0.5, s * 0.8); ctx.lineTo(-s * 0.7, s * 0.6); ctx.lineTo(-s, -s * 0.3); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(210,160,255,0.7)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-s, -s * 0.3); ctx.lineTo(0, -s); ctx.lineTo(s * 0.9, -s * 0.2); ctx.stroke();
  ctx.restore();
}

;
// ==== js/rifts.js ====
'use strict';
// Random treasure chests and the Survival Rift.
// Every 40–80 s a treasure chest appears at a random spot in a zone (at most 2 waiting per zone; they vanish
// after 4 minutes). Opening one gives the usual chest loot, but 20% of the time it is a trap: a crimson rift
// drags the hero into a copy of the zone where monsters pour in non-stop. Survive 30 seconds and you are sent
// back with a big reward; fall and you are thrown out empty-handed.

const CHESTS = { first: [6000, 15000], gap: [25000, 50000], perZone: 2, life: 240000, riftChance: 0.2 };
const RIFT = { dur: 30000, every: 550, burst: 2, maxMon: 24 };

function regionOfX(x) { return REGIONS.find(r => x >= r.ox * T && x < (r.ox + r.w) * T) || null; }

function updateRandomChests(game, w, dt) {
  respawnCrates(w, dt);
  if (w.chestT == null) w.chestT = rand(...CHESTS.first);
  w.chestT -= dt;
  if (w.chestT <= 0) { w.chestT = rand(...CHESTS.gap); spawnRandomChest(game, w); }
  for (const o of objSpecial(w)) if (o.randChest && !o.opened && (o.life -= dt) <= 0) o.remove = true;   // (world.js objCols)
}
function spawnRandomChest(game, w) {
  const p = w.player, wild = REGIONS.filter(r => r.zone >= 0);
  const here = regionOfX(p.x);
  const R = here && here.zone >= 0 && Math.random() < 0.65 ? here : pick(wild);
  if (w.objects.filter(o => o.randChest && !o.opened && regionOfX(o.x) === R).length >= CHESTS.perZone) return;
  for (let k = 0; k < 300; k++) {
    const x = (R.ox + 2 + Math.random() * (R.w - 4)) * T, y = (R.oy + 3 + Math.random() * (R.h - 5)) * T;
    if (!mapReach(w.map, x, y) || w.blocked(x, y) || w.blocked(x, y - 12) || w.blocked(x + 10, y) || w.blocked(x - 10, y)) continue;
    if (Math.hypot(x - p.x, y - p.y) < 80) continue;
    if (w.objects.some(q => { if (Math.abs(q.x - x) > 90 || q.ground || q.draw || !q.bank) return false; const r = objRec(q.bank, q.fi); return r && x - 12 < q.x + r[4] + r[2] && x + 12 > q.x + r[4] && y - 20 < q.y + r[5] + r[3] && y + 2 > q.y + r[5]; })) continue;   // (never on top of a lamp, brazier or statue: props.js placeProp)
    const o = makeMapObject([3, 0, Math.round(x), Math.round(y)]);
    if (!o) return;
    Object.assign(o, { randChest: true, life: CHESTS.life }); maybeMimic(o);
    w.objects.push(o);
    if (R === here) game.toast(`A treasure chest appeared in ${ZONES[R.zone].name}!`, '#ffd23f');
    return;
  }
}
// called by openChest(): random chests may be rift traps
function chestOpened(world, o) {
  const game = window.GAME; siteChestOpened(game, o);
  if (o.templeChest && game.profile) { const pr = game.profile; (pr.hoards = pr.hoards || {})[o.templeChest] = pr.day || 0; }   // (the Sun Temple's chest: props.js templeChest)
  if (!o.randChest || world.rift || Math.random() >= CHESTS.riftChance) return;
  game.toast('It was a trap! A dimensional rift drags you in…', '#ff6a6a');
  world.flash = { t: 0, dur: 900, col: '#ff2a4a' };
  for (let k = 0; k < 3; k++) world.rings.push({ x: o.x, y: o.bottom - 6, r: 30 + k * 18, t: -k * 120, col: '#ff3a5a' });
  world.player.invuln = Math.max(world.player.invuln || 0, 1400);
  world.timers.push({ t: 1000, fn: () => { if (game.world === world && !world.player.dead) enterRift(game, o); } });
}
// gold light beam + sparkles so random chests are easy to spot
function drawChestBeacons(w, now) {
  for (const o of objSpecial(w)) {
    if (!(o.randChest || o.sideCache || o.campChest) || o.opened || o.remove) continue;
    ctx.save(); ctx.globalCompositeOperation = o.sideCache && o.sideCache.below ? 'source-over' : 'lighter';   // (a red glow added onto green ground turned yellow)
    const tall = o.sideCache ? 110 : 70, pg = ctx.createLinearGradient(0, o.bottom, 0, o.bottom - tall), rgb = o.sideCache && o.sideCache.below ? '255,90,70' : '255,210,80';
    pg.addColorStop(0, `rgba(${rgb},0.55)`); pg.addColorStop(1, `rgba(${rgb},0)`);
    ctx.globalAlpha = 0.8 + 0.2 * Math.sin(now / 300 + o.x);
    ctx.fillStyle = pg; ctx.fillRect(o.x - 6, o.bottom - tall, 12, tall);
    for (let i = 0; i < 6; i++) {
      const k = (now / 1300 + i / 6) % 1;
      ctx.globalAlpha = Math.sin(k * Math.PI);
      gleam(o.x + Math.sin(i * 2.3) * 9, o.bottom - 6 - k * 40, 2, '#fff2b0', 1);
    }
    ctx.restore();
  }
}

// ---------------------------------------------------------------- the Survival Rift
function enterRift(game, chest) {
  const outside = game.world, p = outside.player;
  const R = regionOfX(chest.x) || REGIONS.find(r => r.zone >= 0), Z = ZONES[R.zone], M = regMap(R);
  const w = mapWorld(R.map);
  w.rift = { t: RIFT.dur, spawnT: 600, kills: 0, zone: R.zone };
  w.name = `Survival Rift · ${Z.name}`;
  w.bg = tintCanvas(w.bg, '#b03048');   // crimson dusk on the ground only; monsters keep their colours
  const party = outside.actors.filter(a => a === p || (a.ally && a.owner === p));
  outside.actors = outside.actors.filter(a => !party.includes(a));
  const [sx, sy] = M.spawn;
  for (const a of party) { a.x = sx + (a === p ? 0 : rand(-14, 14)); a.y = sy + (a === p ? 0 : 10); a.vx = a.vy = 0; a.state = 'free'; setAnim(a, 'idle', true); w.actors.push(a); }
  w.player = p; w.portals = []; w.from = { x: chest.x, y: chest.bottom + 14 };
  w.onKill = m => { onMonsterKill(game, w, m); w.rift.kills++; };
  w.onPlayerDown = () => { game.toast('The rift spits you out… no reward.', '#ff8a8a'); w.leaveT = 1600; w.rift.failed = true; };
  game.outside = outside; game.world = w;
  game.toast(`SURVIVAL RIFT — survive ${RIFT.dur / 1000} seconds!`, '#ff6a6a');
}
function riftSpawn(w) {
  const p = w.player, Z = ZONES[w.rift.zone], M = w.map;
  for (let k = 0; k < 40; k++) {
    const a = Math.random() * Math.PI * 2, d = rand(80, 150);
    const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * 0.7;
    if (x < T || y < T * 2 || x > (M.w - 1) * T || y > (M.h - 1) * T || !mapReach(M, x, y) || w.blocked(x, y)) continue;
    const m = makeMonster(pick(Z.mobs.filter(id => D.monsters[id])), Math.min(9, rollRank(Z) + (Math.random() < 0.25 ? 1 : 0)), x, y);
    m.home = { x, y }; m.dir = dirTo(p.x - x, p.y - y); m.aggro = true;
    w.actors.push(m);
    for (let i = 0; i < 8; i++) w.particles.push({ x, y: y - 10, vx: rand(-40, 40), vy: rand(-60, -10), t: 0, life: 380, col: i % 2 ? '#ff3a5a' : '#2a0010', size: 2, puff: true });
    return;
  }
}
function updateRift(game, w, dt) {
  const p = w.player, Rf = w.rift;
  w.actors = w.actors.filter(a => !a.remove);
  if (Rf.tower) updateTower(game, w, dt);
  else if (Rf.evil) evilTick(game, w, dt);   // the Dark Court (evilgate.js)
  else if (Rf.raid) raidTick(game, w, dt);   // a raid (raids.js)
  else if (!Rf.failed) {
    Rf.t -= dt;
    Rf.spawnT -= dt;
    const alive = w.actors.filter(a => a.kind === 'monster' && !a.ally && !a.dead).length;
    if (Rf.spawnT <= 0) { Rf.spawnT = RIFT.every; for (let i = 0; i < RIFT.burst && alive + i < RIFT.maxMon; i++) riftSpawn(w); }
    if (Rf.t <= 0) { riftReward(game, w); exitRift(game); return; }
  }
  collectDrops(game, w, dt);
  updateProps(w, dt);
  if (w.leaveT != null) { w.leaveT -= dt; if (w.leaveT <= 0) exitRift(game); }
}
function riftReward(game, w) {
  const Z = ZONES[w.rift.zone], pr = game.profile;
  for (const d of w.drops) if (d.kind === 'card' || d.kind === 'gear' || d.kind === 'goods') game.pickup(d);   // nothing left behind
  w.drops = [];
  const card = makeCard(pick(Z.mobs.filter(id => D.monsters[id])), Math.min(9, Z.ranks[1] + 1));
  game.pickup({ kind: 'card', item: card });
  game.pickup({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), Math.min(9, Z.ranks[1] + 1), pr.cls) });
  if (Math.random() < 0.3) pickCoin(game);
  game.gainExp(killExp(Z.ranks[1]) * (10 + w.rift.kills));
  questEvent(game, 'rift');
  game.toast(`RIFT SURVIVED! ${w.rift.kills} kills — rare card & gear claimed`, '#ffd23f');
}
function exitRift(game) {
  const w = game.world, out = game.outside, p = w.player;
  const party = w.actors.filter(a => a === p || (a.ally && a.owner === p));
  for (const a of party) { a.x = w.from.x + (a === p ? 0 : rand(-14, 14)); a.y = w.from.y + (a === p ? 0 : 8); a.vx = a.vy = 0; a.state = 'free'; setAnim(a, 'idle', true); out.actors.push(a); }
  const fell = p.dead;
  if (p.dead || p.remove || p.alpha < 1) revivePlayer(out, p, p.dead ? 0.5 : p.hp / p.maxHp);
  p.invuln = 1500;
  out.player = p; game.world = out; game.outside = null;
  if (fell) { sendHome(out, p); game.toast(`You wake at home in ${typeof homePlace === 'function' ? homePlace(game.profile) : 'Hearthvale'}`, '#ffe9a8'); if (typeof wakeHint === 'function') wakeHint(game); }   // no checkpoints: a defeat sends you home
  out.flash = { t: 0, dur: 600, col: '#ffffff' };
}
// big countdown + kill counter at the top of the screen
function drawRiftOverlay(w, now) {
  const Rf = w.rift, secs = Math.max(0, Rf.t / 1000), low = secs < 5;
  const pulse = low ? 1 + 0.12 * Math.abs(Math.sin(now / 120)) : 1;
  ctx.save();
  ctx.fillStyle = 'rgba(30,0,8,0.7)'; rrect(ctx, VW / 2 - 70, 8, 140, 34, 8); ctx.fill();
  ctx.strokeStyle = '#ff3a5a'; ctx.lineWidth = 1; rrect(ctx, VW / 2 - 69.5, 8.5, 139, 33, 8); ctx.stroke();
  ctx.restore();
  text('SURVIVE', VW / 2, 16, '#ffb0b8', 7);
  text(Rf.failed ? '—' : secs.toFixed(1), VW / 2, 30, low ? '#ffffff' : '#ff5a6a', Math.round(15 * pulse));
  text(`${Rf.kills} kills`, VW / 2 + 62, 30, '#ffd0d4', 6.5, 'right');
  // red vignette that tightens as time runs out
  const k = 0.25 + 0.25 * (1 - secs / (RIFT.dur / 1000));
  const vg = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.35, VW / 2, VH / 2, VH * 0.85);
  vg.addColorStop(0, 'rgba(120,0,20,0)'); vg.addColorStop(1, `rgba(120,0,20,${k})`);
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
}

;
// ==== js/journey.js ====
'use strict';
// The journey: the Wilds run west from Castle Town through four zones, each a chain of named areas.
// Monsters grow stronger the further an area lies from town. At the far end of every zone a Guardian boss stands
// before a magical seal on the bridge into the next zone; defeating it breaks the seal for good. The Frozen Abyss
// ends in the Ruined Citadel, where the final Guardian waits at the very end of the world.

const AREAS = {
  z0: 'Meadow Road', z0b: 'Old Orchard', z0c: 'Stream Hollow', z0d: "Hunter's Clearing", z0e: 'Wild Edge',
  z1: 'Greenwood Rise', z1b: 'Lantern Thicket', z1c: 'Fallen Shrine', z1d: 'Sunscorched Dunes', z1e: 'Dune Sea',
  z2: 'Cloud Road', z2b: 'Windmill Rise', z2c: 'Sky Steps', z2d: 'Rainbow Gorge', z2e: 'Mist Pass', z2f: 'Shadow Caverns', z2g: 'Hollow Deep',
  z3: 'Frost Gate', z3b: 'Glacier Path', z3c: 'Rime Woods', z3d: 'Ice Halls', z3e: 'Frozen Lake', z3f: 'Whiteout Pass',
  z3g: 'Crystal Grotto', z3h: 'Ruined Citadel', z3i: 'Throne of Winter',
  // lands from Zenonia 2
  z0f: 'Riverbend Glade', z0g: 'Waterfall Terraces', z0h: 'Old Forest Crossing',
  z1f: 'Sandstone Ruins', z1g: 'Bone Canyon',
  z2h: 'Lava Fields', z2i: 'Magma Lake', z2j: 'The Steam Works',
  z3j: 'Crystal Caves', z3k: 'Prism Hollow', z3l: 'Snowbell Village', z3m: 'Sun Temple',
};
const CHAPTER = ['I', 'II', 'III', 'IV'];
// an area's name: its map's name, numbered when the same land turns up again further along the road
const areaName = R => R.zone < 0 ? (R.town ? OUTPOST_TOWNS[R.town - 1].name : 'Hearthvale') : (AREAS[R.map] || AREAS[String(R.map).split('@')[0]] || (WG_MAPS[R.map] && WG_MAPS[R.map].name) || 'Wilds') + (ROMAN[(R.occ || 1) - 1] || '');
const VARIANT_INFO = Object.fromEntries(AREA_VARIANTS.map(v => [v.id, v]));
const ZONE_TAG = ['Where every hunter takes their first steps — and the first seal waits.', 'The light goes out of these woods a little more each night.', 'Islands of cloud, torn loose by whatever the seals were built to hold.', 'Ice to the horizon, and the temple where something sleeps.'];
const GUARDIAN_RESPAWN = 180000;

// areas of a zone, nearest town first (REGIONS run west → east)
const zoneAreas = zi => REGIONS.filter(r => r.zone === zi).reverse();
function areaStage(R) { const L = zoneAreas(R.zone); return { i: L.indexOf(R) + 1, n: L.length }; }
function areaLabel(R) {
  if (R.zone < 0) return R.town ? OUTPOST_TOWNS[R.town - 1].name : 'Hearthvale';
  const s = areaStage(R);
  return `${ZONES[R.zone].name} · ${areaName(R)} (${s.i}/${s.n})`;
}
// rank for a monster in an area: the zone's low ranks near town, its top ranks at the far end
function areaRank(R) {
  const Z = ZONES[R.zone], [a, b] = Z.ranks, s = areaStage(R), f = s.n > 1 ? (s.i - 1) / (s.n - 1) : 0;
  const lo = a + Math.floor(f * (b - a) * 0.7), hi = Math.min(b, lo + 1 + Math.round(f));
  let t = lo;
  while (t < hi && Math.random() < 0.4) t++;
  return t;
}

// ---------------------------------------------------------------- guardians and seals
function initJourney(game, w) {
  const pr = game.profile;
  pr.cleared = pr.cleared || {};
  // A ZONE IS CLEARED ONLY BY BEATING ITS GUARDIAN (2026-11-08). An old rule counted every zone a hero had out-levelled
  // (Lv 23+ for zone 1) as cleared, so a seal could vanish with its quest never done (the user saw it). That rule is gone, and
  // a zone marked cleared without its Guardian win (no milestone) while the story hasn't passed that chapter is sealed again.
  for (let z = 0; z < ZONES.length; z++) {
    if (!pr.cleared[z] || (pr.milestones && pr.milestones[z])) continue;
    const ci = typeof CHAPTERS !== 'undefined' ? CHAPTERS.findIndex(C => C.zone === z) : -1, S = typeof storyState === 'function' ? storyState(pr) : null;
    const storyPast = ci < 0 || !S || S.ch > ci || S.step === -2;
    if (!storyPast) delete pr.cleared[z];
  }
  w.guardians = ZONES.map((Z, zi) => {
    const L = zoneAreas(zi), last = L[L.length - 1], ri = REGIONS.indexOf(last);
    const bd = ri > 0 ? WILDS.bridges[ri - 1] : null;   // the bridge out of the zone (none for the last zone)
    let at;
    if (bd) at = { x: (bd.x1 + 3) * T, y: (bd.y + bridgeRows(bd) / 2) * T };
    else {   // the far west end of the world: the westmost reachable tile of the last area
      for (let tx = last.ox; tx < last.ox + last.w && !at; tx++)
        for (let ty = last.oy; ty < last.oy + last.h; ty++) if (WILDS.reach[ty * WILDS.w + tx]) { at = { x: (tx + 3) * T, y: ty * T + 8 }; break; }
    }
    const west = ri > 0 ? REGIONS[ri - 1] : null;   // first area of the next zone, across the river
    return { zi, bd, at, m: null, t: 0, rx0: west ? (west.ox + west.w) * T : 0, rx1: last.ox * T };
  });
  const base = w.blocked;
  w.blocked = (x, y, a) => {
    for (const G of w.guardians) {
      if (!ZONE_SEALS || !G.bd || pr.cleared[G.zi]) continue;
      if (x > G.rx0 - 4 && x < G.rx1 + 4 && y > G.bd.y * T - 20 && y < (G.bd.y + bridgeRows(G.bd)) * T + 20) return true;   // the seal across the bridge
    }
    return base(x, y, a);
  };
}
// THE SEALS (the week-long journey): each zone's bridge out stays sealed until its Guardian falls, and a Guardian is
// warded, taking no harm, until you reach its level. Each zone is a chapter, with the next town beyond the seal.
const ZONE_SEALS = true;
const GUARDIAN_LV = [12, 24, 36, 48];   // (were 15/30/45/60: Lv 12 -> 30 alone was ~68,000 EXP, ~1,300 kills; level by itself moves a Guardian fight only a few per cent)
const GUARDIAN_LV_OLD = [15, 30, 45, 60];   // (the levels older saves were made under: only for the outgrown-zone rule below)
function spawnGuardian(w, G) {
  const Z = ZONES[G.zi], mobs = Z.mobs.filter(id => D.monsters[id]);
  const sp = mobs.slice().sort((a, b) => SPECIES[b].hp - SPECIES[a].hp)[0];   // the zone's toughest species
  const at = findOpen(w, G.at.x, G.at.y);
  const T = trialTier(window.GAME && GAME.profile);   // after the ending, every Guardian is a Trial boss (trials.js)
  const m = makeMonster(sp, T ? 9 : Math.min(9, Z.ranks[1] + 1), at.x, at.y);
  Object.assign(m, { boss: true, guardian: G.zi, scale: 1.8, heavy: true, region: G.zi });
  m.maxHp = m.hp = Math.round(m.maxHp * 8); m.atk *= 1.6;
  m.home = { x: at.x, y: at.y }; m.dir = 1;
  giveKit(m, GUARDIAN_KITS[G.zi]);   // its own way of fighting (bosses.js)
  if (T) trialStats(m, T);
  w.actors.push(m); G.m = m;
}
function updateJourney(game, w, dt) {
  if (!w.guardians) return;
  for (const G of w.guardians) {
    if (!G.at) continue;
    if (G.m && !G.m.dead && inTown(G.m.x)) { G.m.x = G.m.home.x; G.m.y = G.m.home.y; G.m.hazards = []; }   // a Guardian never stays in a town
    if (G.m && !G.m.dead) { const low = (game.profile.lv || 1) < GUARDIAN_LV[G.zi]; G.m.ward = low || !storyKeyOk(game.profile, G.zi); G.m.wardWhy = low ? `reach Lv ${GUARDIAN_LV[G.zi]}` : 'find its Seal Key'; if (G.m.wardT > 0) G.m.wardT -= dt; }   // too weak yet, or no seal key (chapters.js): no harm done to it
    if (!G.m || G.m.remove || G.m.dead) {
      if (G.m && G.m.dead && !G.t) G.t = game.profile.cleared[G.zi] ? GUARDIAN_RESPAWN : 1500;
      if (!G.m) G.t = G.t || 1;
      G.t -= dt;
      if (G.t <= 0) { G.t = 0; spawnGuardian(w, G); }
    }
  }
}
function journeyKill(game, w, m) {
  if (m.trial) { trialKill(game, w, m); return; }
  if (m.guardian == null) return;
  const pr = game.profile, zi = m.guardian, Z = ZONES[zi], first = !pr.cleared[zi];
  const mobs = Z.mobs.filter(id => D.monsters[id]), tier = Math.min(9, Z.ranks[1] + 1);
  game.pickup({ kind: 'card', item: makeCard(pick(mobs), tier) });
  game.pickup({ kind: 'relic', item: makeRelic(m.sp, tier, 'guardian') });
  if (first) {
    pr.cleared[zi] = true;
    (pr.milestones = pr.milestones || {})[zi] = { ms: pr.playMs || 0, lv: pr.lv || 1 };   // how long the chapter took (the playtime clock)
    game.pickup({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), tier, pr.cls) });
    pr.coins = (pr.coins || 0) + 3;
    game.gainExp(killExp(tier) * 15);
    const next = ZONES[zi + 1];
    game.toast(next ? `GUARDIAN DEFEATED — the seal breaks! The road to ${next.name} is open.` : 'THE FINAL GUARDIAN FALLS — you have reached the end of the world!', '#ffd23f');
    w.flash = { t: 0, dur: 700, col: '#ffe9a8' };
  } else { game.gainExp(killExp(tier) * 5); game.toast(`Guardian of ${Z.name} defeated again`, '#ffe9a8'); }
  game.save();
}
// THE PLAYTIME CLOCK: time spent in the game (in the world or its menus, not the title screen), kept on the profile;
// each Guardian's first fall records the clock and your level (pr.milestones), shown on the journey map (M)
function playTick(game, dt) {
  const pr = game.profile; if (!pr || game.scene === 'title' || game.scene === 'hub') return;
  pr.playMs = (pr.playMs || 0) + dt;
  // TODAY'S PLAY TIME (2026-11-07, the user asked to see it): resets on a new day (daily.js dayNo), shown in the pause menu and on the Journey map
  const d = typeof dayNo === 'function' ? dayNo() : 0; if (!pr.playToday || pr.playToday.day !== d) { if (pr.playToday && pr.playToday.ms > 60000) pr.playPrev = { day: pr.playToday.day, ms: pr.playToday.ms }; pr.playToday = { day: d, ms: 0 }; }   // (the last day you played is kept for the welcome-back card)
  pr.playToday.ms += dt;
  const P = pr.playDays || (pr.playDays = {}); P[d] = Math.max(P[d] || 0, pr.playToday.ms);   // (per day, for THIS WEEK)
  if (P._pruned !== d) { P._pruned = d; for (const k in P) if (k !== '_pruned' && +k < d - 13) delete P[k]; if (pr.playPrev && !P[pr.playPrev.day]) P[pr.playPrev.day] = pr.playPrev.ms; }
}
// the last day played before today (its play time), for the welcome-back card; works before or after the day rolls over
const lastVisitMs = pr => { const d = typeof dayNo === 'function' ? dayNo() : 0, T = pr && pr.playToday; return T && T.day !== d && T.ms > 60000 ? T.ms : pr && pr.playPrev && pr.playPrev.day !== d ? pr.playPrev.ms : 0; };
const playTodayMs = pr => (pr && pr.playToday && typeof dayNo === 'function' && pr.playToday.day === dayNo() ? pr.playToday.ms : 0);
const fmtShort = ms => { const m = Math.floor(ms / 60000); return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`; };
// THIS WEEK (2026-11-08): minutes played on each of the last 7 days, as a little cozy bar chart in the pause menu. pr.playDays
// keeps { day: ms } for the last two weeks (playTick); today's bar glows gold.
function drawWeekStrip(pr, x, y) {
  if (!pr) return;
  const d = typeof dayNo === 'function' ? dayNo() : 0, P = pr.playDays || {}, W = 150, H = 92, days = [];
  for (let i = 6; i >= 0; i--) days.push({ day: d - i, ms: P[d - i] || (i === 0 ? playTodayMs(pr) : 0) });
  const top = Math.max(30 * 60000, ...days.map(q => q.ms)), total = days.reduce((s, q) => s + q.ms, 0);
  ctx.fillStyle = 'rgba(30,20,13,0.9)'; rrect(ctx, x, y, W, H, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(232,190,100,0.7)'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.4, y + 0.4, W - 0.8, H - 0.8, 6); ctx.stroke();
  text('THIS WEEK', x + 8, y + 9, '#ffd23f', 7, 'left'); text(fmtShort(total), x + W - 8, y + 9, '#e8d8b8', 7, 'right');
  const bx = x + 10, bw = 14, gap = (W - 20 - 7 * bw) / 6, by = y + H - 16, bh = H - 36;
  days.forEach((q, i) => {
    const X = bx + i * (bw + gap), h = Math.round(bh * Math.min(1, q.ms / top)), today = i === 6;
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; rrect(ctx, X, by - bh, bw, bh, 3); ctx.fill();
    if (h > 0) { ctx.fillStyle = today ? '#ffd23f' : '#c9864a'; rrect(ctx, X, by - h, bw, h, 3); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(X + 2, by - h + 1, bw - 4, 1); }
    const wd = 'SMTWTFS'[new Date(q.day * 864e5).getUTCDay()];
    text(wd, X + bw / 2, by + 7, today ? '#ffe9a8' : '#a8987c', 7);
  });
}
const fmtPlay = ms => { const m = Math.floor(ms / 60000); return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`; };
// ---------------------------------------------------------------- the story written on the land
// THE SEAL STONES: a pair of the game's own rune-carved pillars (object bank 212) flanks each zone's last bridge, one
// on each side of the road. While the seal holds their gold runes are recoloured violet and pulse; once the Guardian
// falls the runes are dead stone, the top is sheared off and lies at the pillar's foot, a wisp of smoke still rising.
const SEAL_ART = {};
// cut the pillar from the object sheet and split its rune pixels from its stone (kept once per frame)
function sealArt(fi) {
  if (SEAL_ART[fi]) return SEAL_ART[fi];
  const r = objRec('212', fi), im = img(D.objects.img); if (!r || !im || !im.complete || !im.naturalWidth) return null;
  const [sx, sy, W, H] = r, sheet = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const stone = sheet(), rune = sheet(), g = stone.getContext('2d', { willReadFrequently: true }), g2 = rune.getContext('2d');
  g.drawImage(im, sx, sy, W, H, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H), e = g2.createImageData(W, H);
  for (let i = 0; i < d.data.length; i += 4) {
    const R = d.data[i], G = d.data[i + 1], B = d.data[i + 2]; if (!d.data[i + 3] || !(R > 240 && G > 190 && B < 160) || i / 4 / W < 9) continue;   // the gold of the runes (below the cap's own highlight)
    const lum = R / 255; e.data[i] = 150 + 90 * lum; e.data[i + 1] = 90 + 110 * lum; e.data[i + 2] = 255; e.data[i + 3] = 255;
    d.data[i] = 66; d.data[i + 1] = 48; d.data[i + 2] = 40;   // the carving itself, cut into the stone
  }
  g.putImageData(d, 0, 0); g2.putImageData(e, 0, 0);
  return (SEAL_ART[fi] = { stone, rune, W, H });
}
function drawSealStones(w, now, pr) {
  const cam = w.cam || { x: 0, y: 0 };
  for (const G of w.guardians) {
    if (!G.bd || G.rx1 < cam.x - 80 || G.rx1 > cam.x + VW / ZOOM + 80) continue;
    const broken = pr && pr.cleared && pr.cleared[G.zi], x = Math.round(G.rx1 + 18), pulse = 0.5 + 0.5 * Math.sin(now / 500 + G.zi);
    [G.bd.y * T - 10, (G.bd.y + bridgeRows(G.bd)) * T + 22].forEach((y, i) => drawSealStone(x, Math.round(y), i, broken, pulse, now + G.zi * 780));
  }
}
function drawSealStone(x, y, fi, broken, pulse, now) {
  const A = sealArt(fi); if (!A) return;
  const { stone, rune, W, H } = A, left = x - Math.floor(W / 2), top = y - H, CUT = 24;   // CUT: rows lost when it is sheared off
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = 'rgba(10,8,24,0.3)'; ctx.beginPath(); ctx.ellipse(x + 3, y, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
  if (broken) {
    ctx.drawImage(stone, 0, CUT, W, H - CUT, left, top + CUT, W, H - CUT);
    ctx.save(); ctx.translate(x + 24, y - 6); ctx.rotate(Math.PI / 2 - 0.12); ctx.drawImage(stone, 0, 0, W, CUT, -W / 2, -CUT / 2, W, CUT); ctx.restore();   // the top, fallen
    const q = (now / 2600) % 1, sz = 2 + Math.floor(q * 3); ctx.globalAlpha = Math.sin(q * Math.PI) * 0.4; ctx.fillStyle = '#8a8a96';
    ctx.fillRect(Math.round(x + Math.sin(q * 6) * 2), Math.round(top + CUT - 4 - q * 18), sz, sz);
  } else {
    ctx.drawImage(stone, left, top);
    ctx.globalAlpha = 0.65 + 0.35 * pulse; ctx.shadowColor = '#b070ff'; ctx.shadowBlur = (2 + 3 * pulse) * RES; ctx.drawImage(rune, left, top);
  }
  ctx.restore();
}
// THE TEMPLE BEACON: a column of light rising from the Sun Temple at the end of the world, seen from anywhere in
// the Frozen Abyss — angry and red while the Sun Sovereign lives (brighter with every seal you break), a calm gold
// once the story is won.
function drawTempleBeacon(w, now, pr) {
  const R = REGIONS.find(r => r.map === 'z3m'); if (!R) return;
  const cam = w.cam || { x: 0, y: 0 }, x = (R.ox + R.w / 2) * T, top = cam.y - 40, bottom = (R.oy + R.h / 2) * T;
  if (Math.abs(x - (cam.x + VW / ZOOM / 2)) > 2600) return;
  const won = pr && pr.story && pr.story.won, broken = pr && pr.cleared ? Object.keys(pr.cleared).filter(k => pr.cleared[k]).length : 0;
  const pulse = 0.65 + 0.35 * Math.sin(now / (won ? 1400 : 380)), a = (won ? 0.4 : 0.35 + broken * 0.1) * pulse, wd = won ? 14 : 12 + broken * 3;
  const col = won ? '255,220,140' : '255,70,40';
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(x - wd * 2, 0, x + wd * 2, 0); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.5, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - wd * 2, top, wd * 4, bottom - top);
  ctx.fillStyle = `rgba(255,240,220,${Math.min(1, a * 1.6)})`; ctx.fillRect(x - 1.5, top, 3, bottom - top);   // its white-hot core
  const fl = ctx.createRadialGradient(x, bottom, 2, x, bottom, wd * 5); fl.addColorStop(0, `rgba(${col},${a * 1.4})`); fl.addColorStop(1, `rgba(${col},0)`);
  ctx.fillStyle = fl; ctx.beginPath(); ctx.ellipse(x, bottom, wd * 5, wd * 2, 0, 0, Math.PI * 2); ctx.fill();   // the flare where it rises from the ground
  ctx.restore();
}
// the seals: a shimmering wall of runes across the bridge until the zone's guardian falls
function drawJourney(w, now) {
  drawBossFx(w, now);   // the bosses' hazards, on the ground (bosses.js)
  if (!w.guardians) return;
  const pr = window.GAME && GAME.profile;
  drawSealStones(w, now, pr); (w.lateDraw = w.lateDraw || []).push(() => drawTempleBeacon(w, now, pr));   // the beacon shines over everything   // the story's landmarks (below)
  for (const G of w.guardians) {
    if (!ZONE_SEALS || !G.bd || !pr || (pr.cleared && pr.cleared[G.zi])) continue;
    const x = (G.rx0 + G.rx1) / 2, y0 = G.bd.y * T - 18, h = bridgeRows(G.bd) * T + 36;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(x - 10, 0, x + 10, 0);
    g.addColorStop(0, 'rgba(160,90,255,0)'); g.addColorStop(0.5, `rgba(200,150,255,${0.55 + 0.15 * Math.sin(now / 300)})`); g.addColorStop(1, 'rgba(160,90,255,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 10, y0, 20, h);
    for (let i = 0; i < 6; i++) {   // runes drifting up the wall
      const k = (now / 2200 + i / 6) % 1;
      ctx.globalAlpha = Math.sin(k * Math.PI); ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(x - 2 + (i % 2) * 3), Math.round(y0 + h - k * h), 2, 3);
    }
    ctx.restore();
    text('SEALED', x, y0 - 10, '#d8b8ff', 7);
    text(`defeat the Guardian · Lv ${GUARDIAN_LV[G.zi]}`, x, y0 - 2, 'rgba(216,184,255,0.8)', 5.5);
  }
  for (const G of w.guardians) {   // a warded Guardian says what it waits for
    const m = G.m; if (!m || m.dead || !m.ward) continue;
    const y = m.y - (m.h || 26) * (m.scale || 1) - 22;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(200,150,255,${0.45 + 0.2 * Math.sin(now / 250)})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(m.x, m.y - 20, 30, 40, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    const C = CHAPTERS.find(C => C.zone === G.zi), pr = GAME.profile, lvOk = (pr.lv || 1) >= GUARDIAN_LV[G.zi];
    text(lvOk && C ? `WARDED · needs the ${C.key}` : `WARDED · reach Lv ${GUARDIAN_LV[G.zi]}`, m.x, y, '#d8b8ff', 7);
  }
}

// ================================================================ the adventure layer
// Chapter title cards when you enter a zone, an area banner for each area, weather that fits the land
// that become your respawn point, a discovery bonus for new areas, and the journey map (M).
const WEATHER = {   // by tileset: kind of ambient particles
  1: 'leaves', 201: 'leaves', 4: 'leaves', 3: 'sand', 204: 'sand', 8: 'embers', 208: 'embers', 207: 'steam',
  6: 'snow', 206: 'crystal', 209: 'wisps', 7: 'snow', 205: 'gold', 2: 'spores', 202: 'spores', 203: 'snow',
};
function journeyEnter(game, w, R, prevR) {
  const pr = game.profile;
  pr.seen = pr.seen || {};
  if (R.zone < 0) { const O = R.town && OUTPOST_TOWNS[R.town - 1]; game.banner = { kind: 'area', title: O ? O.name : 'Hearthvale', sub: O ? O.sub : 'home, sweet home', t: 0, dur: 2600 }; return; }
  const s = areaStage(R), Z = ZONES[R.zone];
  if (s.i >= s.n - 1) tipEvent(game, 'guardian');
  if (!prevR || prevR.zone !== R.zone) {
    game.banner = { kind: 'chapter', ch: CHAPTER[R.zone], title: Z.name, sub: ZONE_TAG[R.zone] || Z.desc, ranks: `${RANKS[Z.ranks[0]]} – ${RANKS[Z.ranks[1]]}`, t: 0, dur: 4200 };
  } else {
    const V = VARIANT_INFO[R.variant];
    game.banner = { kind: 'area', title: areaName(R), sub: `${Z.name} · stage ${s.i} of ${s.n}${s.i === s.n ? (R.zone < ZONES.length - 1 ? ' · the Guardian waits' : ' · the end of the world') : V && V.name ? ` · ${V.name}: ${V.tag}` : ''}`, t: 0, dur: 2800 };
  }
  if (!pr.seen[R.key]) {   // discovery bonus
    pr.seen[R.key] = true;
    game.gainExp(killExp(areaRank(R)) * 4);
    game.banner.discovered = true;
    game.save();
  }
}
// LEVEL UP: a white flash and a pillar of light on the hero with rings bursting from his feet; golden wings unfold
// round a gold octagon badge where the level number rolls over; LEVEL UP! drops in letter by letter in forged gold
// on a ribbon, the gains pop in as coloured chips that count up, confetti bursts out, then FULLY RESTORED sweeps in.
const LV_THEME = { metal: ['#fffbe8', '#ffe9a0', '#e8962a', '#fff2c0', '#7a3a06'], edge: '#240c00', acc: '#ffd040', acc2: '#ff9a3a' };
const easeBack = k => { const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
function drawLevelUp(game, w, cam, now) {
  const L = game.levelFx; if (!L) return;
  const dt = Math.max(0, Math.min(50, now - (L.last || now))); L.last = now; L.t += dt;
  const D = 3000; if (L.t > D) { game.levelFx = null; return; }   // (cozy: a little shorter, 2026-11-06)
  const t = L.t, p = w && w.player, Z = (w && w.zoom) || ZOOM;
  if (p) {   // in the world: the pillar of light and rings bursting from the hero's feet
    const x = (p.x - cam.x) * Z, y = (p.y - cam.y) * Z, k = Math.max(0, 1 - t / 1600), HL = heroLayer(p), G = HL.glow, RC = cssRgba(HL.bloom);   // (the light in your Layer's colour)
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (k > 0) {
      const g = ctx.createLinearGradient(0, y - 240, 0, y); g.addColorStop(0, `rgba(${G},0)`); g.addColorStop(0.7, `rgba(${G},${0.28 * k})`); g.addColorStop(1, `rgba(255,255,255,${0.45 * k})`);
      const bw = 22 + 10 * Math.sin(t / 60); ctx.fillStyle = g; ctx.fillRect(x - bw / 2, y - 240, bw, 240);
      ctx.fillStyle = `rgba(255,255,255,${0.9 * k})`; ctx.fillRect(x - 2, y - 240, 4, 240);
      for (let i = 0; i < 18; i++) { const an = i / 18 * Math.PI * 2 + t / 300, r = 10 + (t / 6 + i * 13) % 50; ctx.fillStyle = `rgba(${G},${k})`; ctx.fillRect(x + Math.cos(an) * r * 0.6, y - (t / 4 + i * 17) % 140, 2, 2); }
    }
    for (let i = 0; i < 3; i++) { const rk = (t - i * 220) / 900; if (rk <= 0 || rk >= 1) continue;
      ctx.strokeStyle = `rgba(${RC[0]},${Math.min(255, RC[1] + i * 30)},${Math.min(255, RC[2] + i * 40)},${1 - rk})`; ctx.lineWidth = 3 * (1 - rk) + 0.5; ctx.beginPath(); ctx.ellipse(x, y, 12 + rk * 90, 5 + rk * 36, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  }
  const inK = Math.min(1, t / 220), outK = Math.min(1, (D - t) / 500), a = inK * outK, cx = VW / 2, cy = 126;
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(24,12,0,0.18)'; ctx.fillRect(0, 0, VW, VH);
  if (t < 260) { ctx.fillStyle = `rgba(255,250,230,${0.16 * (1 - t / 260)})`; ctx.fillRect(0, 0, VW, VH); }   // a soft warm glow (it was a bright flash)
  // gold rays wheeling behind, and rings racing out
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(cx, cy - 30); ctx.rotate(t / 2600);
  for (let i = 0; i < 20; i++) { ctx.rotate(Math.PI / 10); const l = i % 2 ? 150 : 210, g = ctx.createLinearGradient(0, 0, 0, -l); g.addColorStop(0, 'rgba(255,214,90,0.16)'); g.addColorStop(1, 'rgba(255,214,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(0, -l); ctx.lineTo(8, 0); ctx.fill(); }
  ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g0 = ctx.createRadialGradient(cx, cy - 30, 4, cx, cy - 30, 130); g0.addColorStop(0, 'rgba(255,230,150,0.25)'); g0.addColorStop(1, 'rgba(255,200,80,0)');
  ctx.fillStyle = g0; ctx.fillRect(cx - 140, cy - 160, 280, 260);
  for (let i = 0; i < 2; i++) { const rk = (t - 120 - i * 160) / 800; if (rk <= 0 || rk >= 1) continue;
    ctx.strokeStyle = `rgba(255,${220 - i * 30},120,${0.6 * (1 - rk)})`; ctx.lineWidth = 2.5 * (1 - rk); ctx.beginPath(); ctx.ellipse(cx, cy - 30, 30 + rk * 300, 16 + rk * 150, 0, 0, Math.PI * 2); ctx.stroke(); }
  // confetti bursting out from the badge, falling as it fades
  for (let i = 0; i < 30; i++) { const ft = t - 150; if (ft < 0 || ft > 2200) break;
    const an = i * 2.39996, sp = 70 + (i % 9) * 22, s = ft / 1000, fx = cx + Math.cos(an) * sp * s * 1.4, fy = cy - 40 + Math.sin(an) * sp * s * 0.9 + 60 * s * s;
    ctx.globalAlpha = a * Math.max(0, 1 - ft / 2200); ctx.fillStyle = ['#ffe08a', '#ffffff', '#ffb040', '#ff8ad8', '#8affd8'][i % 5];
    const sz = 1.5 + (i % 3); ctx.fillRect(fx, fy, sz, sz * (0.5 + 0.5 * Math.abs(Math.sin(t / 90 + i)))); }
  ctx.restore(); ctx.globalAlpha = a;
  // the golden wings unfold round the badge
  const bk = Math.min(1, Math.max(0, (t - 80) / 450)), by = cy - 44 + Math.sin(now / 500) * 1.2;
  if (bk > 0) drawWingPair(cx, by, 'gold', 64 * easeBack(bk), 22, now, easeBack(bk));
  // the badge: a gold octagon medallion in a soft pulse of light, the level rolling over
  if (bk > 0) {
    const bs = easeBack(bk);
    ctx.save(); ctx.translate(cx, by); ctx.scale(bs, bs);
    // a soft pulse of light behind it (no spinning)
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gp = ctx.createRadialGradient(0, 0, 8, 0, 0, 32); gp.addColorStop(0, `rgba(255,220,120,${0.5 + 0.2 * Math.sin(now / 260)})`); gp.addColorStop(1, 'rgba(255,200,80,0)');
    ctx.fillStyle = gp; ctx.beginPath(); ctx.arc(0, 0, 32, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    const mg = ctx.createLinearGradient(0, -15, 0, 15); mg.addColorStop(0, '#fffbe8'); mg.addColorStop(0.45, '#ffd860'); mg.addColorStop(0.5, '#e8962a'); mg.addColorStop(0.56, '#fff2c0'); mg.addColorStop(1, '#7a3a06');
    const oct = r => { ctx.beginPath(); for (let i = 0; i < 8; i++) { const an = Math.PI / 8 + i * Math.PI / 4; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(an) * r, Math.sin(an) * r); } ctx.closePath(); };
    oct(19); ctx.fillStyle = '#240c00'; ctx.fill();   // a gold octagon frame, like the black hole crests
    oct(18); ctx.fillStyle = mg; ctx.fill();
    oct(16.4); ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 0.6; ctx.stroke();
    const og = ctx.createRadialGradient(-4, -5, 1, 0, 0, 12); og.addColorStop(0, '#fff6c8'); og.addColorStop(0.4, '#ff9a20'); og.addColorStop(1, '#5a1a00');
    ctx.fillStyle = og; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.ellipse(-4, -6, 4, 2, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    const roll = t < 750, lvShown = roll ? Math.max(1, L.lv - (L.ups || 1)) : L.lv, ps = roll ? 1 : 1 + 0.5 * Math.max(0, 1 - (t - 750) / 250);
    text('LV', cx, by - 7 * bs, '#fff6c8', 5);
    ctx.save(); ctx.translate(cx, by + 3 * bs); ctx.scale(bs * ps, bs * ps); text(String(lvShown), 0, 0, '#ffffff', String(lvShown).length > 2 ? 9 : 12); ctx.restore();
    if (!roll && t < 1100) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const sk = (t - 750) / 350; ctx.strokeStyle = `rgba(255,255,220,${1 - sk})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, by, 16 + sk * 26, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
  }
  // LEVEL UP! on a ribbon, the letters dropping in one by one
  const str = 'LEVEL UP!', fsz = fontPx(24), parts = [...str].map(ch => ch === ' ' ? null : holeTitlePix(ch, fsz, LV_THEME, 3));
  const sp = fsz * 0.42, widths = parts.map(P => P ? P.w : sp), tw = widths.reduce((s, v) => s + v + 1, 0), ty = cy + 2;
  const rk = Math.min(1, Math.max(0, (t - 150) / 400));
  drawTitleRibbon(cx, ty, tw + 80, fsz * 1.2 + 4, 2, LV_THEME, 1 - (1 - rk) * (1 - rk));
  let lx = cx - tw / 2;
  parts.forEach((P, i) => {
    const wd = widths[i]; if (!P) { lx += wd + 1; return; }
    const k = Math.min(1, Math.max(0, (t - 200 - i * 70) / 320)); if (k > 0) {
      const drop = (1 - easeBack(k)) * -26, s = 1 + 0.5 * (1 - k);
      ctx.save(); ctx.translate(lx + wd / 2, ty + drop + Math.sin(now / 180 + i * 0.7) * 0.8); ctx.scale(s, s);
      ctx.drawImage(P.c, -P.w / 2 - P.pad, -P.y0, P.c.width / TEXT_RES, P.c.height / TEXT_RES); ctx.restore();
    }
    lx += wd + 1;
  });
  if (t > 900) {   // a sheen across the letters
    const sw = ((t - 900) / 1300) % 1.6 - 0.3, x0 = cx - tw / 2 + sw * tw;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.rect(cx - tw / 2, ty - fsz * 0.55, tw, fsz * 1.1); ctx.clip();
    const sg = ctx.createLinearGradient(x0 - 12, 0, x0 + 12, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.4)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg; ctx.fillRect(x0 - 12, ty - fsz * 0.55, 24, fsz * 1.1); ctx.restore();
  }
  // the gains pop in as chips and count up
  const G = L.gains, chips = [['HP', G.hp, '#ff5a6a'], ['MP', G.mp, '#5aa8ff'], ['ATK', G.atk, '#ffa040'], ['STAT', G.pts, '#ffd040']];
  const cw = 64, gap = 6, x0c = cx - (chips.length * cw + (chips.length - 1) * gap) / 2, chy = cy + 30;
  chips.forEach(([lab, v, col], i) => {
    const k = Math.min(1, Math.max(0, (t - 700 - i * 140) / 300)); if (k <= 0) return;
    const s = easeBack(k), x = x0c + i * (cw + gap) + cw / 2, n = Math.round(v * Math.min(1, (t - 700 - i * 140) / 600));
    ctx.save(); ctx.translate(x, chy); ctx.scale(s, s);
    ctx.fillStyle = 'rgba(16,8,4,0.85)'; rrect(ctx, -cw / 2, -7, cw, 14, 5); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 1; rrect(ctx, -cw / 2 + 0.5, -6.5, cw - 1, 13, 5); ctx.stroke();
    ctx.fillStyle = col; rrect(ctx, -cw / 2 + 2, -5, 24, 10, 4); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.globalAlpha = a * Math.min(1, k * 2);
    text(lab, x - cw / 2 + 14 * s, chy, '#ffffff', 6.5); text(`+${n}`, x + 12 * s, chy, '#fff6d8', 8);
    ctx.restore();
  });
  // FULLY RESTORED sweeps in, then the hint
  if (t > 1300) {
    const k = Math.min(1, (t - 1300) / 400), y = cy + 48;
    ctx.save(); ctx.globalAlpha = a * k; ctx.beginPath(); ctx.rect(cx - 120 * k, y - 8, 240 * k, 16); ctx.clip();
    text('✦ HP & MP FULLY RESTORED ✦', cx, y, `rgb(${170 + 60 * Math.sin(now / 200)},255,220)`, 8.5); ctx.restore();
    if (t > 1700) { ctx.save(); ctx.globalAlpha = a * Math.min(1, (t - 1700) / 400); text('Tab → STATS to spend your points', cx, y + 13, '#e8d8b0', 6.5); ctx.restore(); }
  }
  // sparkles drifting up
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) { const sx = (i * 97.3) % VW, sy = VH + 10 - ((t / 3 + i * 53) % (VH + 40)); ctx.globalAlpha = a * (0.3 + 0.7 * Math.abs(Math.sin(t / 200 + i)));
    ctx.fillStyle = i % 3 ? '#ffe08a' : '#ffffff'; const s = 1 + (i % 2); ctx.fillRect(sx, sy - s, 1, s * 2 + 1); ctx.fillRect(sx - s, sy, s * 2 + 1, 1); }
  ctx.restore();
  ctx.restore();
}
// A black hole tears open. The announcement grows with the hole's rank, in five tiers:
//   F–E  a rift          violet, a small vortex
//   D–C  a maw           blue, letterbox bars, more arcs
//   B–A  an abyss        crimson, god rays, a vignette
//   S–SS a calamity      gold, a turning rune ring, a crown on the rank seal
//   SSS  a world-eater   prismatic, split-colour title, the screen tearing, everything at once
// Its name is the one its plate wears (dreadOf, caves.js); the zone's own words and the tier's still roll an
// epithet for it (the molten maw, the glacial world-eater…), and it has a line of its own. A hole that feeds its way up into a new tier is announced again.
const HOLE_TIERS = [
  { cls: 'MINOR RIFT', nouns: ['RIFT', 'HOLLOW', 'TEAR'], shades: ['#ffffff', '#d8a8ff', '#7a3ad8'], metal: ['#ffffff', '#e6c8ff', '#8a4ad8', '#f0dcff', '#4a1290'], edge: '#14001e', acc: '#c890ff', acc2: '#7a5aff',
    lines: ['A small tear in the sky', 'Space buckles and gives way', 'Something hungry stirs'], tip: 'It grows on every monster it swallows — enter its core to face the boss within' },
  { cls: 'GREATER RIFT', nouns: ['MAW', 'VORTEX', 'WHIRLPOOL'], shades: ['#ffffff', '#a8c8ff', '#3a5ad8'], metal: ['#ffffff', '#cfe0ff', '#3a68d8', '#dce8ff', '#162e90'], edge: '#00081e', acc: '#8ab0ff', acc2: '#b08aff',
    lines: ['The air howls into the dark', 'Light bends toward it', 'The ground trembles at its edge'], tip: 'Its pull is strong now — the boss within has fed well' },
  { cls: 'ABYSSAL CLASS', nouns: ['ABYSS', 'DEVOURER', 'SINGULARITY'], shades: ['#fff0f4', '#ff7ab0', '#a01848'], metal: ['#fff0f4', '#ffb0cc', '#c82058', '#ffd0e0', '#600828'], edge: '#1e0010', acc: '#ff6a9a', acc2: '#c040ff',
    lines: ['The sky darkens — the abyss is awake', 'Even the stars lean closer', 'It drinks the light around it'], tip: 'A dangerous rift — bring your best deck before entering' },
  { cls: 'CALAMITY CLASS', nouns: ['CATACLYSM', 'ECLIPSE', 'STARFALL'], shades: ['#fffbe0', '#ffd25a', '#c0701a'], metal: ['#fffbe8', '#ffe9a0', '#c8801a', '#fff2c0', '#6a3006'], edge: '#240c00', acc: '#ffc040', acc2: '#ff6a3a',
    lines: ['The heavens crack open', 'A calamity descends on {zone}', 'Stars fall into its throat'], tip: 'Only seasoned hunters return from its core' },
  { cls: 'APOCALYPSE CLASS', nouns: ['WORLD-EATER', 'END OF STARS', 'GOD-DEVOURER'], shades: ['#ffffff', '#f4e0ff', '#ff8ad8'], metal: ['#ffffff', '#ffd8ff', '#7a5aff', '#d8ffff', '#2a1070'], edge: '#10001a', acc: '#ffffff', acc2: '#8affff',
    lines: ['The world holds its breath', 'Reality itself is being eaten', 'Not even legends came back from this'], tip: 'The end of all things waits in its core. Enter if you dare' },
];
const HOLE_WORDS = [['VERDANT', 'THORNED', 'WILD'], ['UMBRAL', 'MOONLESS', 'DUSK'], ['GALE', 'ZEPHYR', 'TEMPEST'], ['GLACIAL', 'HOARFROST', 'FROZEN']];
const holeTier = rank => Math.min(4, Math.floor(rank / 2));
function holeAnnounce(game, w, c, grown) {
  const rank = caveRank(c), T = holeTier(rank), H = HOLE_TIERS[T], R0 = regionAt(c.x), zone = ZONES[c.zi].name;
  const adj = pick(HOLE_WORDS[c.zi] || HOLE_WORDS[0]), noun = pick(H.nouns);
  c.tier = T;
  game.holeBanner = { t: 0, dur: 3400 + T * 300, T, rank, zone, area: R0 ? areaName(R0) : '', grown,
    name: dreadOf(rank).name,   // the same name its plate wears (BLACK HOLE · DEEP RIFT · VOID MAW · WORLD-EATER, caves.js)
    line: grown ? `The ${adj.toLowerCase()} ${noun.toLowerCase()} has fed — now rank ${RANKS[rank]}` : `The ${adj.toLowerCase()} ${noun.toLowerCase()}: ${pick(H.lines).replace('{zone}', zone)}` };
  w.shake = Math.max(w.shake || 0, 5 + T * 2.5);
  if (!grown && typeof tipEvent === 'function') { tipEvent(game, 'holeguard'); tipEvent(game, 'hole'); }   // first black hole: what it is, then its guards (urgent tips go to the front, so queued in reverse)
}
// The black hole's title, forged: a soft glow in the tier's colour, letters extruded into depth, a thick dark edge with
// a coloured rim, and a metal fill (light top, a dark band, a bright horizon line, a deep bottom). Cached per name.
const HOLE_PIX = new Map();
function holeTitlePix(str, px, H, T) {
  const key = `${str}|${px}|${T}|${H.acc}`;
  let P = HOLE_PIX.get(key); if (P) return P;
  if (HOLE_PIX.size > 60) HOLE_PIX.clear();
  const S = TEXT_RES, fp = px * S, c = document.createElement('canvas'), g = c.getContext('2d'), font = `900 ${fp}px ${FONT}`, sp = fp * 0.07;
  g.font = font; if ('letterSpacing' in g) g.letterSpacing = `${sp}px`;
  const tw = g.measureText(str).width, pad = Math.ceil(fp * 0.55), depth = Math.round((1.5 + T * 0.7) * S);
  c.width = Math.ceil(tw) + pad * 2; c.height = Math.ceil(fp * 1.3) + pad * 2 + depth;
  g.font = font; if ('letterSpacing' in g) g.letterSpacing = `${sp}px`; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const y0 = pad + fp * 0.65, M = H.metal;
  g.save(); g.shadowColor = H.acc; g.shadowBlur = fp * 0.55; g.fillStyle = H.acc; g.globalAlpha = 0.85; g.fillText(str, pad, y0); g.fillText(str, pad, y0); g.restore();
  g.fillStyle = H.edge; g.strokeStyle = H.edge; g.lineWidth = fp / 4.2;
  for (let d = depth; d >= 1; d--) { g.strokeText(str, pad, y0 + d); g.fillText(str, pad, y0 + d); }   // the extrusion
  g.fillStyle = M[4]; g.globalAlpha = 0.55; g.fillText(str, pad, y0 + depth * 0.5); g.globalAlpha = 1;          // its lit side
  g.strokeStyle = H.edge; g.lineWidth = fp / 4.2; g.strokeText(str, pad, y0);
  g.strokeStyle = H.acc; g.lineWidth = fp / 10; g.strokeText(str, pad, y0);
  const gr = g.createLinearGradient(0, y0 - fp * 0.42, 0, y0 + fp * 0.42);
  gr.addColorStop(0, M[0]); gr.addColorStop(0.42, M[1]); gr.addColorStop(0.5, M[2]); gr.addColorStop(0.56, M[3]); gr.addColorStop(1, M[4]);
  g.fillStyle = gr; g.fillText(str, pad, y0);
  P = { c, w: tw / S, h: c.height / S, pad: pad / S, y0: y0 / S }; HOLE_PIX.set(key, P); return P;
}
// The rank crest, in pixel art: built once per rank at one canvas pixel per game pixel, edges snapped hard and ringed
// with a white pixel outline, then drawn scaled up without smoothing: an octagon in the wings' metal with a faceted
// band and four round studs holds a glass orb in the rank's colour with a rounded letter; a crown from rank B up.
// The wings are the user's own wing sheet (assets/ui/wings.png, the background keyed out): nine pairs, one per rank
// from the little cloud wings at F to the cosmic ones at SSS. Boxes are [x, y, w, h] in the sheet.
const WING_IMG = new Image();
WING_IMG.onerror = () => { WING_IMG.tries = (WING_IMG.tries || 0) + 1; if (WING_IMG.tries < 8) setTimeout(() => { WING_IMG.src = 'assets/ui/wings.png?r=' + WING_IMG.tries; }, 400 * WING_IMG.tries); };   // a dropped request tries again
WING_IMG.src = 'assets/ui/wings.png';
const WING_SPR = {
  whitegold: { L: [41, 16, 149, 153], R: [190, 16, 149, 153] },
  pink: { L: [376, 18, 154, 152], R: [530, 18, 154, 152] },
  cloud: { L: [737, 43, 111, 105], R: [851, 43, 112, 104] },
  gold: { L: [18, 158, 173, 182], R: [191, 159, 172, 181] },
  cosmic: { L: [373, 177, 157, 167], R: [530, 177, 157, 170] },
  mint: { L: [694, 168, 156, 176], R: [850, 168, 157, 175] },
  lavender: { L: [14, 321, 179, 239], R: [193, 321, 179, 239] },
  peach: { L: [405, 385, 127, 162], R: [532, 385, 127, 162] },
  blueviolet: { L: [682, 346, 167, 193], R: [849, 345, 165, 194] },
};
const RANK_WINGS = ['cloud', 'peach', 'mint', 'whitegold', 'pink', 'blueviolet', 'gold', 'lavender', 'cosmic', 'cosmic'];
// each pair's colours, so the whole announcement (title, ribbon, crest, rays, galaxy) matches the wings above it
const WING_THEME = {
  cloud:      { metal: ['#ffffff', '#d8f0ff', '#6ab0e8', '#e0f4ff', '#2a5a98'], edge: '#0a1a38', acc: '#9ad8ff', acc2: '#6aa8ff' },
  peach:      { metal: ['#fffaf4', '#ffd8c8', '#f08a6a', '#ffe4d8', '#9a3a2a'], edge: '#2a0a06', acc: '#ffb09a', acc2: '#ff8a8a' },
  mint:       { metal: ['#ffffff', '#c8ffe8', '#3ac8a0', '#d8fff0', '#0e6a50'], edge: '#021a14', acc: '#8affd0', acc2: '#4ae0c0' },
  whitegold:  { metal: ['#ffffff', '#fff6dc', '#e8c060', '#fffbe8', '#9a6a1a'], edge: '#241404', acc: '#ffe8a8', acc2: '#ffd070' },
  pink:       { metal: ['#fff4fc', '#ffc8ec', '#e070c8', '#ffe0f6', '#7a2a8a'], edge: '#1e0624', acc: '#ffa8e8', acc2: '#d088ff' },
  blueviolet: { metal: ['#f4f4ff', '#b8c0ff', '#6a5ae8', '#d8dcff', '#2a1a90'], edge: '#0a0628', acc: '#9aa8ff', acc2: '#b080ff' },
  gold:       { metal: ['#fffbe8', '#ffe9a0', '#e8962a', '#fff2c0', '#7a3a06'], edge: '#240c00', acc: '#ffc040', acc2: '#ff9a3a' },
  lavender:   { metal: ['#ffffff', '#e0d8ff', '#8a78e8', '#efeaff', '#3a2a98'], edge: '#0e0830', acc: '#c8b8ff', acc2: '#9a8aff' },
  cosmic:     { metal: ['#ffffff', '#d8c8ff', '#7a4ae0', '#e8dcff', '#2a1070'], edge: '#0a0420', acc: '#b890ff', acc2: '#e070ff' },
};
const rgbaOf = (col, a) => { const c = cssRgba(col); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
function hueOf(col) { const [r0, g0, b0] = cssRgba(col).map(v => v / 255), mx = Math.max(r0, g0, b0), mn = Math.min(r0, g0, b0), d = mx - mn; if (!d) return 0;
  const h = mx === r0 ? ((g0 - b0) / d) % 6 : mx === g0 ? (b0 - r0) / d + 2 : (r0 - g0) / d + 4; return (h * 60 + 360) % 360; }
const holeTheme = (rank, T) => ({ ...HOLE_TIERS[T], ...WING_THEME[RANK_WINGS[rank]] });
function crestPal(rank) {
  const W = WING_THEME[RANK_WINGS[rank]], M = W.metal;
  return { line: W.edge, rimHi: M[0], rim: mixCol(M[1], M[2], 0.35), rimLo: M[4], band: [W.acc, W.acc2], glow: W.acc };
}
// a pair of wings from the sheet either side of x (R: half the gap between them); unfold opens them from the middle
function drawWingPair(x, y, name, hw, R, now, unfold = 1, spin = false) {
  if (!WING_IMG.naturalWidth) return;   // (complete can read false while it is already drawable)
  const Sp = WING_SPR[name], flap = Math.sin(now / 450) * 0.06;
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  if (spin) ctx.filter = `hue-rotate(${(now / 8) % 360}deg)`;
  for (const [b, sd] of [[Sp.L, -1], [Sp.R, 1]]) {
    const sc = hw / b[3], w = b[2] * sc;
    ctx.save(); ctx.translate(x + sd * R * 0.55, y - R * 0.3); ctx.rotate(sd * flap); ctx.scale(Math.max(0.05, unfold), 1);
    ctx.drawImage(WING_IMG, b[0], b[1], b[2], b[3], sd < 0 ? -w : 0, -hw * 0.55, w, hw);
    ctx.restore();
  }
  ctx.restore();
}
function drawRankWings(x, y, rank, R, pop, now) {
  drawWingPair(x, y, RANK_WINGS[rank], R * (2.4 + 0.13 * rank) * pop, R * pop, now, 1, rank >= 9);   // SSS+: the cosmic wings shift through every colour
}
const CREST = new Map();
const crestR = T => 16 + T * 2;
function mixCol(a, b, k) { const A = cssRgba(a), B = cssRgba(b); return `rgb(${A.slice(0, 3).map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; }
function buildCrest(rank, T) {
  const key = `${rank}|${T}`; let C = CREST.get(key); if (C) return C;
  const P = crestPal(rank), R = crestR(T);
  const W = Math.ceil(R * 18), Hh = Math.ceil(R * 9), ox = Math.round(W / 2), oy = Math.round(Hh * 0.6);   // roomy: cropped to the drawing at the end
  // (phone lag fix 2026-11-28: its pixels are read back below, so both canvases are kept in memory, willReadFrequently, not on the
  // graphics card, where reading them back stalled the frame; perfmemo.js PWARM also builds the crest ahead when a hole opens)
  const c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d', { willReadFrequently: true });
  g.translate(ox, oy);
  // --- the frame: gold rim, faceted band, gold ring, orb
  const octPt = (r, i) => { const an = Math.PI / 8 + i * Math.PI / 4; return [Math.cos(an) * r, Math.sin(an) * r]; };
  const oct = r => { g.beginPath(); for (let i = 0; i < 8; i++) g[i ? 'lineTo' : 'moveTo'](...octPt(r, i)); g.closePath(); };
  oct(R + 4); g.fillStyle = P.line; g.fill();
  const rg = g.createLinearGradient(0, -R - 3, 0, R + 3); rg.addColorStop(0, P.rimHi); rg.addColorStop(0.45, P.rim); rg.addColorStop(1, P.rimLo);
  oct(R + 3); g.fillStyle = rg; g.fill();
  oct(R + 0.5); g.fillStyle = P.line; g.fill();
  for (let i = 0; i < 8; i++) {   // eight facets, lit from above
    const [ax, ay] = octPt(R - 0.5, i), [bx, by] = octPt(R - 0.5, i + 1), [cx2, cy2] = octPt(R * 0.76, i + 1), [dx, dy] = octPt(R * 0.76, i);
    const up = -Math.sin(Math.PI / 8 + (i + 0.5) * Math.PI / 4);
    g.fillStyle = mixCol(P.band[i % 2], up > 0 ? '#ffffff' : P.line, Math.abs(up) * 0.3);
    g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(cx2, cy2); g.lineTo(dx, dy); g.closePath(); g.fill();
  }
  g.fillStyle = rg; g.beginPath(); g.arc(0, 0, R * 0.74, 0, Math.PI * 2); g.fill();
  g.fillStyle = P.line; g.beginPath(); g.arc(0, 0, R * 0.66, 0, Math.PI * 2); g.fill();
  const rc = T >= 4 ? '#c890ff' : rankSolid(rank), og = g.createRadialGradient(-R * 0.2, -R * 0.25, 1, 0, 0, R * 0.64);
  og.addColorStop(0, mixCol(rc, '#ffffff', 0.55)); og.addColorStop(0.45, rc); og.addColorStop(1, mixCol(rc, '#140428', 0.6));
  g.fillStyle = og; g.beginPath(); g.arc(0, 0, R * 0.62, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(-R * 0.26, -R * 0.34, R * 0.17, R * 0.09, -0.6, 0, Math.PI * 2); g.fill();
  g.fillRect(R * 0.3, R * 0.25, 1.5, 1.5);
  // four round studs on the band
  for (const [sx, sy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
    const px = sx * R * 0.89, py = sy * R * 0.89;
    g.fillStyle = P.line; g.beginPath(); g.arc(px, py, 2.6, 0, Math.PI * 2); g.fill();
    g.fillStyle = P.rim; g.beginPath(); g.arc(px, py, 2, 0, Math.PI * 2); g.fill();
    g.fillStyle = mixCol(rc, P.line, 0.25); g.beginPath(); g.arc(px, py, 1.3, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.fillRect(Math.round(px - 1), Math.round(py - 1), 1, 1);
  }
  // a crown from rank B up, grander every tier
  if (T >= 2) {
    const cw = 6 + (T - 2) * 2, ch = 6 + (T - 2) * 2, by = -R - 3;
    const crown = (e) => { g.beginPath(); g.moveTo(-cw - e, by + e); g.lineTo(-cw - e, by - ch * 0.8 - e); g.lineTo(-cw * 0.45, by - ch * 0.35); g.lineTo(0, by - ch - e * 1.4); g.lineTo(cw * 0.45, by - ch * 0.35); g.lineTo(cw + e, by - ch * 0.8 - e); g.lineTo(cw + e, by + e); g.closePath(); };
    crown(1); g.fillStyle = '#5a2a06'; g.fill();
    const cg = g.createLinearGradient(0, by - ch, 0, by); cg.addColorStop(0, '#fff6b0'); cg.addColorStop(0.5, '#ffd040'); cg.addColorStop(1, '#d08a10');
    crown(0); g.fillStyle = cg; g.fill();
    g.fillStyle = '#ff5aa8'; g.beginPath(); g.arc(0, by - ch * 0.3, 1.4, 0, Math.PI * 2); g.fill();
    if (T >= 3) { g.fillStyle = '#5ac8ff'; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * cw * 0.62, by - 1.5, 1, 0, Math.PI * 2); g.fill(); } }
    if (T >= 4) { g.fillStyle = '#ffffff'; for (const [x, y] of [[0, by - ch - 1.6], [-cw - 0.5, by - ch * 0.8 - 1], [cw + 0.5, by - ch * 0.8 - 1]]) { g.beginPath(); g.arc(x, y, 1.1, 0, Math.PI * 2); g.fill(); } }
  }
  // the letter: round and bubbly
  const rs = RANKS[rank], fs = Math.round(R * [0, 0.98, 0.74, 0.54, 0.44][rs.length]);
  g.font = `700 ${fs}px "Fredoka", "Arial Rounded MT Bold", "Trebuchet MS", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.strokeStyle = P.line; g.lineWidth = Math.max(2, fs * 0.2); g.strokeText(rs, 0, 1);
  const lg = g.createLinearGradient(0, -fs / 2, 0, fs / 2); lg.addColorStop(0, '#ffffff'); lg.addColorStop(1, '#e0ccff');
  g.fillStyle = lg; g.fillText(rs, 0, 1);
  // snap every edge to whole pixels, then ring the whole emblem in a white pixel outline and a soft coloured one
  const im0 = g.getImageData(0, 0, W, Hh), d0 = im0.data;
  let x0 = W, y0 = Hh, x1 = 0, y1 = 0;
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4 + 3; d0[i] = d0[i] >= 110 ? 255 : 0; if (d0[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  g.putImageData(im0, 0, 0);
  const M3 = 3, cw2 = x1 - x0 + 1 + M3 * 2, ch2 = y1 - y0 + 1 + M3 * 2, c2 = document.createElement('canvas'); c2.width = cw2; c2.height = ch2;
  const g2 = c2.getContext('2d', { willReadFrequently: true }); g2.drawImage(c, x0 - M3, y0 - M3, cw2, ch2, 0, 0, cw2, ch2);
  const im = g2.getImageData(0, 0, cw2, ch2), d = im.data;
  const ring = (col, al) => {
    const [r0, g0, b0] = cssRgba(col), src = new Uint8Array(cw2 * ch2);
    for (let i = 0; i < cw2 * ch2; i++) src[i] = d[i * 4 + 3] > 0 ? 1 : 0;
    for (let y = 1; y < ch2 - 1; y++) for (let x = 1; x < cw2 - 1; x++) { const i = y * cw2 + x; if (src[i]) continue;
      if (src[i - 1] || src[i + 1] || src[i - cw2] || src[i + cw2]) { d[i * 4] = r0; d[i * 4 + 1] = g0; d[i * 4 + 2] = b0; d[i * 4 + 3] = al; } }
  };
  ring('#fff8ff', 255); ring(P.glow, 130);
  g2.putImageData(im, 0, 0);
  C = { c: c2, W: cw2, Hh: ch2, ox: ox - x0 + M3, oy: oy - y0 + M3, R }; CREST.set(key, C); return C;
}
function drawRankCrest(x, y, rank, T, H, now, k) {
  const C = buildCrest(rank, T), P = crestPal(rank), R = C.R;
  const pop = k < 1 ? 1 + 0.35 * Math.sin(k * Math.PI) * (1 - k) + (k - 1) * 0.4 : 1;
  const by = y + Math.round(Math.sin(now / 600) * 1.5);
  // glow and slow rays behind
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const gl = ctx.createRadialGradient(x, by, R * 0.4, x, by, R * 3.6); gl.addColorStop(0, P.glow); gl.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha *= 0.4 + 0.1 * Math.sin(now / 300); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, by, R * 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // embers circling it, the far half behind the crest
  const n = 4 + T * 2, emb = (front) => {
    for (let i = 0; i < n; i++) { const a0 = now / 900 + i / n * Math.PI * 2; if ((Math.sin(a0) > 0) !== front) continue;
      for (let j = 3; j >= 0; j--) { const a = a0 - j * 0.09, ex = Math.round(x + Math.cos(a) * R * 1.95 * pop), ey = Math.round(by + Math.sin(a) * R * 1.3 * pop), s = j ? 2 - j * 0.4 : 2;
        ctx.globalAlpha = (1 - j * 0.22); ctx.fillStyle = ['#fff2a0', '#ffc040', '#ff8a30', '#ff5a20'][j]; ctx.fillRect(ex - s / 2, ey - s / 2, s, s); } }
    ctx.globalAlpha = 1; };
  ctx.save(); emb(false); ctx.restore();
  drawRankWings(x, by, rank, R, pop, now);
  // the crest itself, crisp
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.translate(x, by); ctx.scale(pop, pop); ctx.drawImage(C.c, -C.ox, -C.oy, C.W, C.Hh);
  ctx.restore();
  ctx.save(); emb(true); ctx.restore();
  // pixel sparkles twinkling round it
  ctx.save();
  for (let i = 0, m = 8 + T * 3; i < m; i++) {
    const ph = (now / 1400 + i * 0.29) % 1, an = i * 2.4, rr = R * (1.6 + (i % 4) * 0.55), sx = Math.round(x + Math.cos(an) * rr * 1.9), sy = Math.round(by + Math.sin(an) * rr * 0.75);
    const s = 1 + (i % 3), al = Math.sin(ph * Math.PI); if (al < 0.1) continue;
    ctx.globalAlpha = al; ctx.fillStyle = i % 3 ? '#ffffff' : P.glow;
    ctx.fillRect(sx, sy - s, 1, s * 2 + 1); ctx.fillRect(sx - s, sy, s * 2 + 1, 1);
  }
  ctx.restore();
}
// a dark ribbon behind the title that unrolls from the middle, swallowtail ends, trimmed in the tier's colour
function drawTitleRibbon(cx, cy, w, h, T, H, k) {
  const hw = w / 2 * k, n = h * 0.45;
  if (hw < 4) return;
  const shape = (ex) => { ctx.beginPath(); ctx.moveTo(cx - hw - ex, cy - h / 2 - ex); ctx.lineTo(cx + hw + ex, cy - h / 2 - ex); ctx.lineTo(cx + hw - n + ex * 0.4, cy); ctx.lineTo(cx + hw + ex, cy + h / 2 + ex); ctx.lineTo(cx - hw - ex, cy + h / 2 + ex); ctx.lineTo(cx - hw + n - ex * 0.4, cy); ctx.closePath(); };
  const g = ctx.createLinearGradient(0, cy - h / 2, 0, cy + h / 2); g.addColorStop(0, rgbaOf(H.edge, 0.78)); g.addColorStop(0.5, rgbaOf(H.edge, 0.42)); g.addColorStop(1, rgbaOf(H.edge, 0.78));   // see-through: the galaxy shows behind the name
  shape(0); ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = H.acc; ctx.lineWidth = 1; ctx.stroke();
  if (T >= 2) { shape(-2.5); ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 0.5; ctx.stroke(); }
  if (T >= 3) for (const sd of [-1, 1]) {   // filigree curls off the tips
    ctx.strokeStyle = H.acc; ctx.lineWidth = 0.8; const x0 = cx + sd * (hw + 1);
    for (const vy of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x0, cy + vy * h / 2); ctx.bezierCurveTo(x0 + sd * 10, cy + vy * (h / 2 + 6), x0 + sd * 16, cy + vy * 2, x0 + sd * 9, cy + vy * 1); ctx.stroke(); }
    ctx.fillStyle = H.acc; ctx.beginPath(); ctx.moveTo(x0 + sd * 12, cy - 2.5); ctx.lineTo(x0 + sd * 15, cy); ctx.lineTo(x0 + sd * 12, cy + 2.5); ctx.lineTo(x0 + sd * 9, cy); ctx.fill();
  }
}
function drawHoleBanner(game, now) {
  const B = game.holeBanner; if (!B) return;
  const dt = Math.max(0, Math.min(50, now - (B.last || now))); B.last = now; B.t += dt;
  if (B.t > B.dur) { game.holeBanner = null; return; }
  const T = B.T || 0, H = holeTheme(B.rank, T), kT = T / 4;
  const t = B.t, a = Math.min(1, t / 300, (B.dur - t) / 600), cx = VW / 2, cy = 134;
  ctx.save(); ctx.globalAlpha = a;
  // the world dims (darker and closer in as the rank climbs)
  ctx.fillStyle = rgbaOf(mixCol(H.edge, '#000000', 0.4), 0.42 + 0.3 * kT); ctx.fillRect(0, 0, VW, VH);
  if (T >= 2) { const vg = ctx.createRadialGradient(cx, cy, 60, cx, cy, VW * 0.7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${0.3 + 0.2 * kT})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH); }
  // letterbox bars slide in for a greater rift and up
  if (T >= 1) { const bar = (10 + T * 7) * Math.min(1, t / 500); ctx.fillStyle = 'rgba(0,0,0,0.9)'; ctx.fillRect(0, 0, VW, bar); ctx.fillRect(0, VH - bar, VW, bar);
    ctx.fillStyle = H.acc; ctx.globalAlpha = a * 0.6; ctx.fillRect(0, bar - 0.6, VW, 0.6); ctx.fillRect(0, VH - bar, VW, 0.6); ctx.globalAlpha = a; }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  // god rays wheeling out from the core (abyssal and up)
  if (T >= 2) {
    const n = 6 + T * 3, len = 260 + T * 40, grow = Math.min(1, t / 900);
    for (let i = 0; i < n; i++) {
      const an = i / n * Math.PI * 2 + now / (5000 - T * 600) * (i % 2 ? 1 : -0.6), wd = 0.05 + 0.04 * Math.sin(i * 3.7 + now / 700);
      const col = T >= 4 ? `hsla(${(i * 40 + now / 10) % 360},100%,70%,0.16)` : (i % 2 ? H.acc : H.acc2);
      const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, len * grow); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.globalAlpha = a * (T >= 4 ? 1 : 0.22);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, len * grow, an - wd, an + wd); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = a;
  }
  ctx.restore();
  // the galaxy, swelling in behind the title (bigger for a bigger hole)
  // (tinted to the tier: violet, blue, crimson, gold, and every colour at once for the apocalypse)
  // (phone lag fix 2026-11-28: the tint is worked into the galaxy's colours, caves.js galTint, instead of a filter on every draw)
  const gf = B.rank >= 9 ? `hue-rotate(${Math.round(now / 8) % 360}deg) saturate(1.6)` : `grayscale(1) sepia(1) saturate(3.5) hue-rotate(${Math.round(hueOf(H.acc2) - 38)}deg) brightness(1.15)`, GT = typeof galTint === 'function' ? galTint(gf) : null;
  // (tinted wholly to the wings' colour; just the galaxy: no space window or glow round it)
  ctx.save(); if (GT) GAL_TINT = GT; else ctx.filter = gf;
  try { drawGalaxyLight(cx, cy, (50 + T * 9) + (16 + T * 4) * Math.min(1, t / 700), now * (2 + T * 0.4), a, 0.42, now * (2 + T * 0.4) / 2600, true); }
  finally { GAL_TINT = null; }
  ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  // a ring of runes turning round it (calamity and up)
  if (T >= 3) {
    const rr = 104 + T * 6, k = Math.min(1, (t - 200) / 800); if (k > 0) for (let i = 0; i < 32; i++) {
      const an = i / 32 * Math.PI * 2 + now / 3000, x = cx + Math.cos(an) * rr, y = cy + Math.sin(an) * rr * 0.36;
      ctx.globalAlpha = a * k * (0.7 + 0.3 * Math.sin(an)); ctx.fillStyle = i % 4 ? H.acc : '#ffffff';
      ctx.save(); ctx.translate(x, y); ctx.rotate(an * 2); ctx.scale(1.6, 1.6);
      if (i % 3 === 0) { ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(2, 0); ctx.lineTo(0, 3); ctx.lineTo(-2, 0); ctx.fill(); }
      else if (i % 3 === 1) ctx.fillRect(-1.5, -2.5, 1, 5), ctx.fillRect(-1.5, -0.5, 3, 1);
      else { ctx.beginPath(); ctx.arc(0, 0, 1.5, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
    ctx.globalAlpha = a;
  }
  // motes drawn up toward the hole from the bottom of the screen
  for (let i = 0, n = 10 + T * 14; i < n; i++) { const k = ((now / (2600 - T * 300)) + i * 0.618) % 1, sx = (i * 97.3) % VW;
    const x = sx + (cx - sx) * k * k, y = VH + 10 - (VH + 10 - cy) * k; ctx.globalAlpha = a * Math.sin(k * Math.PI) * 0.8;
    ctx.fillStyle = T >= 4 ? `hsl(${(i * 37 + now / 8) % 360},100%,75%)` : i % 3 ? H.acc : '#ffffff'; ctx.fillRect(x, y, 1.5, 1.5); }
  ctx.globalAlpha = a;
  // shockwaves when the title lands: one more for every tier
  // (at most two soft rings: cozy)
  for (let s = 0; s <= Math.min(T, 1); s++) { const sk = (t - 350 - s * 160) / 800; if (sk <= 0 || sk >= 1) continue;
    ctx.strokeStyle = T >= 4 ? `hsla(${(s * 70 + now / 5) % 360},100%,80%,${1 - sk})` : H.acc; ctx.globalAlpha = a * (1 - sk); ctx.lineWidth = (3 + T) * (1 - sk);
    ctx.beginPath(); ctx.ellipse(cx, cy, 40 + sk * (260 + T * 40), 20 + sk * (130 + T * 20), 0, 0, Math.PI * 2); ctx.stroke(); }
  // a white flash on impact, brighter for the greater ranks
  const fl = (t - 330) / 260; if (fl > 0 && fl < 1) { ctx.globalAlpha = a * (1 - fl) * (0.07 + 0.03 * T); ctx.fillStyle = '#fff6e0'; ctx.fillRect(0, 0, VW, VH); }
  ctx.restore();
  // ---- the words
  // the rank crest drops in over the title
  const sk = Math.min(1, Math.max(0, (t - 150) / 450)), sealY = cy - 41 - crestR(T);
  if (sk > 0) { ctx.save(); ctx.globalAlpha = a * Math.min(1, sk * 2); drawRankCrest(cx, sealY, B.rank, T, H, now, sk); ctx.restore(); }
  // the class line between ornaments
  if (t > 250) {
    const k = Math.min(1, (t - 250) / 500), ly = cy - 30, cls = B.grown ? 'IT GROWS STRONGER' : `BLACK HOLE · ${H.cls}`;
    ctx.save(); ctx.globalAlpha = a * k;
    const hw = textW(cls, 7) / 2 + 8, lw = (30 + T * 14) * k;
    ctx.strokeStyle = H.acc; ctx.lineWidth = 0.8; ctx.fillStyle = H.acc;
    for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + sg * hw, ly); ctx.lineTo(cx + sg * (hw + lw), ly); ctx.stroke();
      const ex = cx + sg * (hw + lw); ctx.beginPath(); ctx.moveTo(ex, ly - 2.5); ctx.lineTo(ex + sg * 2.5, ly); ctx.lineTo(ex, ly + 2.5); ctx.lineTo(ex - sg * 2.5, ly); ctx.fill(); }
    text(cls, cx, ly, H.acc, 7);
    ctx.restore();
  }
  // the name slams in, bigger and heavier with the rank (no ribbon behind it)
  const s = t < 350 ? 2.6 - 1.6 * (t / 350) : 1 + (0.02 + 0.008 * T) * Math.sin(now / 90);
  const fsz = fontPx(B.name.length > 16 ? 18 + T : 21 + T * 1.5), jit = t < 600 + T * 150 ? (Math.random() - 0.5) * (3 + T) : 0;
  const P = holeTitlePix(B.name, fsz, H, T);
  ctx.save(); ctx.globalAlpha = a; ctx.translate(cx + jit, cy - 4); ctx.scale(s, s);
  if (T >= 4) {   // split-colour ghosts either side
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.6;
    const o = 1.5 + Math.sin(now / 60) * 1.2;
    drawPix(pixText(B.name, fsz, 900, ['#ff60c0', '#ff2090', '#a00060'], null), -o, 0, 'center');
    drawPix(pixText(B.name, fsz, 900, ['#60ffff', '#20d0ff', '#0060a0'], null), o, 0, 'center');
    ctx.restore();
  }
  ctx.drawImage(P.c, -P.w / 2 - P.pad, -P.y0, P.c.width / TEXT_RES, P.c.height / TEXT_RES);
  {   // a sheen sweeps across the letters
    const sw = ((now / (1500 - T * 120)) % 1.8) - 0.4, x0 = -P.w / 2 + sw * P.w;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.rect(-P.w / 2, -fsz * 0.55, P.w, fsz * 1.1); ctx.clip();
    const g = ctx.createLinearGradient(x0 - 12, 0, x0 + 12, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.3)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.transform(1, 0, -0.4, 1, 0, 0); ctx.fillRect(x0 - 12, -fsz * 0.55, 24, fsz * 1.1); ctx.restore();
  }
  ctx.restore();
  // the line types itself out, then where it is, then what it means
  if (t > 450) {
    const k = Math.min(1, (t - 450) / 400), n = Math.min(B.line.length, Math.floor((t - 450) / 28));
    ctx.save(); ctx.globalAlpha = a * k;
    const pl = ctx.createLinearGradient(cx - 220, 0, cx + 220, 0);   // a dark plate so the small lines read over the galaxy
    pl.addColorStop(0, 'rgba(6,0,16,0)'); pl.addColorStop(0.25, 'rgba(6,0,16,0.6)'); pl.addColorStop(0.75, 'rgba(6,0,16,0.6)'); pl.addColorStop(1, 'rgba(6,0,16,0)');
    ctx.fillStyle = pl; ctx.fillRect(cx - 220, cy + 13, 440, 42);
    text(B.line.slice(0, n), cx, cy + 22, mixCol(H.metal[1], '#ffffff', 0.5), 9);
    if (t > 900) { ctx.globalAlpha = a * Math.min(1, (t - 900) / 400);
      text(`${B.zone}${B.area ? ' · ' + B.area : ''}`, cx, cy + 36, H.acc, 7);
      text(H.tip, cx, cy + 48, mixCol(H.acc, '#9a9aa8', 0.45), 6.5); }
    ctx.restore();
  }
  ctx.restore();
}
function drawBanner(game, now, dt) {
  const B = game.banner; if (!B) return;
  B.t += dt;
  if (B.t > B.dur) { game.banner = null; return; }
  const k = Math.min(1, B.t / 400, (B.dur - B.t) / 500);
  if (B.kind === 'chapter') {
    // letterbox bars slide in, a gold title rises, light sweeps across
    const bar = 22 * k;   // (cozy: thinner, softer bars)
    ctx.fillStyle = 'rgba(20,12,8,0.6)'; ctx.fillRect(0, 0, VW, bar); ctx.fillRect(0, VH - bar, VW, bar);
    ctx.save(); ctx.globalAlpha = k;
    const g = ctx.createLinearGradient(0, VH / 2 - 50, 0, VH / 2 + 40);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(30,18,10,0.42)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, VH / 2 - 50, VW, 90);
    const rise = (1 - Math.min(1, B.t / 700)) * 10;
    text(`CHAPTER ${B.ch}`, VW / 2, VH / 2 - 36 + rise, '#e8d2a0', 9);
    goldTitle(B.title.toUpperCase(), VW / 2, VH / 2 - 14 + rise, 20, now);
    ctx.strokeStyle = 'rgba(232,180,90,0.8)'; ctx.lineWidth = 0.8;
    const lw = 120 * Math.min(1, B.t / 900);
    ctx.beginPath(); ctx.moveTo(VW / 2 - lw, VH / 2 + 6); ctx.lineTo(VW / 2 + lw, VH / 2 + 6); ctx.stroke();
    text(B.sub, VW / 2, VH / 2 + 18, '#f0e6d0', 8);
    text(`monsters rank ${B.ranks}`, VW / 2, VH / 2 + 30, '#c9b89a', 6.5);
    if (B.discovered) text('✦ NEW LAND DISCOVERED ✦', VW / 2, VH / 2 + 42, `rgba(255,224,138,${0.6 + 0.4 * Math.sin(now / 200)})`, 7);
    ctx.restore();
  } else {
    ctx.save(); ctx.globalAlpha = k;
    const y = 104, w = Math.max(160, textW(B.sub, 7) + 40);   // (below the clock and the message pills, so nothing overlaps)
    const g = ctx.createLinearGradient(VW / 2 - w / 2, 0, VW / 2 + w / 2, 0);
    g.addColorStop(0, 'rgba(46,28,18,0)'); g.addColorStop(0.2, 'rgba(46,28,18,0.7)'); g.addColorStop(0.8, 'rgba(46,28,18,0.7)'); g.addColorStop(1, 'rgba(46,28,18,0)');   // (warm cocoa, like the message pills)
    ctx.fillStyle = g; ctx.fillRect(VW / 2 - w / 2, y - 14, w, B.discovered ? 41 : 32);
    text(B.title, VW / 2, y - 3, '#ffe9a8', 12);
    text(B.sub, VW / 2, y + 10, '#e0d8c8', 7);
    if (B.discovered) text('✦ discovered ✦', VW / 2, y + 20, '#ffd23f', 7);   // (its own line: it used to sit on long names)
    ctx.restore();
  }
}
// weather: screen-space particles that fit the land under the hero (drawn over the world, under the HUD)
function drawWeather(w, now) {
  if (!w.overworld || w.interior) return;
  const R = REGIONS[w.region]; if (!R || R.zone < 0) return;
  const kind = WEATHER[R.tileset] || (R.zone === 1 ? 'fireflies' : null);
  const night = R.zone === 1 && (R.tileset === 1);
  ctx.save();
  if (night || kind === 'fireflies') {   // dusk: fireflies drift
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 18; i++) {
      const x = (i * 137 + Math.sin(now / 1700 + i) * 40) % VW, y = (i * 71 + Math.cos(now / 2100 + i * 2) * 30) % VH;
      const blink = 0.4 + 0.6 * Math.max(0, Math.sin(now / 600 + i * 1.3)) ** 2;   // (each one glows up and fades on its own beat)
      const hg = ctx.createRadialGradient(x, y, 0, x, y, 4.5); hg.addColorStop(0, `rgba(220,255,140,${0.45 * blink})`); hg.addColorStop(1, 'rgba(220,255,140,0)');
      ctx.globalAlpha = 1; ctx.fillStyle = hg; ctx.fillRect(x - 5, y - 5, 10, 10);
      ctx.globalAlpha = 0.5 + 0.5 * blink; ctx.fillStyle = '#f4ffb8'; ctx.beginPath(); ctx.arc(x, y, 0.9, 0, Math.PI * 2); ctx.fill();
    }
  }
  const N = { leaves: 14, sand: 40, embers: 30, steam: 10, snow: 46, crystal: 20, gold: 24, spores: 22, wisps: 16 }[kind] || 0;
  for (let i = 0; i < N; i++) {
    const r = (i * 9301 + 49297) % 233280 / 233280, r2 = (i * 4271 + 1031) % 1000 / 1000;
    let x, y, sz = 1.2, col = '#ffffff', a = 0.7;
    if (kind === 'leaves') {   // a little leaf (body, darker vein, stem) that sways like a pendulum and tumbles as it falls
      const k = (now / (9000 + r * 5000) + r) % 1, sw = Math.sin(now / (900 + r * 500) + i * 1.7);
      x = (r2 * VW + k * 140 + sw * 10) % VW; y = k * VH;
      const flip = Math.cos(now / (500 + r * 300) + i), P = [['#f0c858', '#a8782a'], ['#e89a48', '#a85a24'], ['#c8e070', '#6a9a3a']][i % 3];   // (gold, amber, light green: they read over grass)
      ctx.save(); ctx.globalAlpha = 0.85; ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(sw * 0.6); ctx.scale(Math.max(0.25, Math.abs(flip)), 1);
      ctx.fillStyle = 'rgba(40,30,10,0.35)'; ctx.fillRect(-2.5, -1, 5, 3);   // (a faint dark edge)
      ctx.fillStyle = P[0]; ctx.fillRect(-2.5, -1.5, 5, 2.5); ctx.fillRect(-1.5, -2.5, 3, 1); ctx.fillRect(-1.5, 1, 3, 1);
      ctx.fillStyle = P[1]; ctx.fillRect(-1.5, -0.4, 4, 0.8); ctx.fillRect(2.5, -0.4, 1.5, 0.8);   // (vein and stem)
      ctx.restore(); continue;
    }
    else if (kind === 'sand') { const k = (now / (2400 + r * 1600) + r) % 1; x = VW - k * (VW + 40); y = (r2 * VH + Math.sin(now / 500 + i) * 6) % VH; sz = 1.3; col = '#e8c890'; a = 0.45; }
    else if (kind === 'embers') { const k = (now / (4000 + r * 3000) + r) % 1; x = (r2 * VW + Math.sin(now / 700 + i) * 12) % VW; y = VH - k * (VH + 20); sz = 1.4; col = i % 3 ? '#ff8a3a' : '#ffd27a'; a = (1 - k) * 0.9; ctx.globalCompositeOperation = 'lighter'; }
    else if (kind === 'steam') { const k = (now / (7000 + r * 4000) + r) % 1; x = (r2 * VW) % VW; y = VH - k * (VH + 60); a = 0.12 * (1 - k); col = '#e8e8f0'; ctx.beginPath(); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.arc(x, y, 18 + k * 30, 0, Math.PI * 2); ctx.fill(); continue; }
    else if (kind === 'snow') {   // soft round flakes in two sizes, drifting and swaying; now and then a little star flake glints
      const k = (now / (8000 + r * 6000) + r) % 1; x = (r2 * VW + Math.sin(now / 1200 + i) * 14 + k * 30) % VW; y = k * (VH + 10) - 5;
      const big = i % 4 === 0, star = i % 9 === 4;
      ctx.globalAlpha = big ? 0.9 : 0.75; ctx.fillStyle = '#ffffff';
      if (star) { const g = 0.6 + 0.4 * Math.sin(now / 240 + i); ctx.globalAlpha = 0.95 * g; ctx.fillRect(x - 1.5, y - 0.4, 3, 0.8); ctx.fillRect(x - 0.4, y - 1.5, 0.8, 3); ctx.globalAlpha = 0.5 * g; ctx.fillRect(x - 1, y - 1, 2, 2); continue; }
      ctx.beginPath(); ctx.arc(x, y, big ? 1.3 : 0.8, 0, Math.PI * 2); ctx.fill();
      if (big) { ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill(); }   // (a soft halo on the bigger ones)
      continue;
    }
    else if (kind === 'crystal' || kind === 'gold') {   // little four-point sparkles rising, each twinkling as it goes
      const k = (now / (6000 + r * 4000) + r) % 1; x = (r2 * VW + Math.sin(now / 900 + i) * 10) % VW; y = VH - k * VH; col = kind === 'gold' ? '#ffe08a' : '#bfe8ff';
      const tw = 0.5 + 0.5 * Math.sin(now / 260 + i * 2.1), L = (i % 3 ? 1.6 : 2.4) * (0.6 + 0.4 * tw);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.sin(k * Math.PI) * (0.45 + 0.45 * tw); ctx.fillStyle = col;
      ctx.fillRect(x - L, y - 0.4, L * 2, 0.8); ctx.fillRect(x - 0.4, y - L, 0.8, L * 2); ctx.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
      ctx.globalCompositeOperation = 'source-over'; continue;
    }
    else if (kind === 'wisps') {   // soft little streaks of cloud riding the wind
      const k = (now / (14000 + r * 8000) + r) % 1; x = k * (VW + 40) - 20; y = (r2 * VH + Math.sin(now / 1800 + i) * 8) % VH; a = Math.sin(k * Math.PI) * 0.55;
      const L = i % 3 ? 7 : 11, wg = ctx.createLinearGradient(x - L, 0, x + L, 0); wg.addColorStop(0, 'rgba(255,255,255,0)'); wg.addColorStop(0.5, `rgba(255,255,255,${a})`); wg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = 1; ctx.fillStyle = wg; ctx.beginPath(); ctx.ellipse(x, y, L, i % 3 ? 1 : 1.5, 0, 0, Math.PI * 2); ctx.fill();
      continue;
    }   // the Skyreach Isles: pale motes on the wind, and no vignette (a dark rim round white cloud)
    else if (kind === 'spores') { const k = (now / (9000 + r * 5000) + r) % 1; x = (r2 * VW + Math.sin(now / 1500 + i) * 20) % VW; y = VH - k * VH; col = '#c8a0ff'; sz = 1.6; a = Math.sin(k * Math.PI) * 0.7; ctx.globalCompositeOperation = 'lighter'; }
    ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(x, y, sz, sz);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
  // soft vignette tinted to the land
  const tint = { embers: '60,10,0', steam: '30,20,10', snow: '20,30,60', crystal: '10,30,60', gold: '60,40,0', spores: '30,0,40', sand: '50,30,0' }[kind];
  if (tint) {
    const vg = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.45, VW / 2, VH / 2, VH * 0.95);
    vg.addColorStop(0, `rgba(${tint},0)`); vg.addColorStop(1, `rgba(${tint},0.45)`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
  }
}

// ---------------------------------------------------------------- the journey map (M)
const JOURNAL_MAP_BTN = { x: 12, y: 12, w: 118, h: 18 };   // on the journey map
function journeyMenu() { return { type: 'journey', t: 0 }; }
// the area dot nearest a point on the map (within 8 px), from the dots the last frame drew
const jmapDotAt = (m, x, y) => (m.dots || []).reduce((b, d) => { const r = Math.hypot(d.x - x, d.y - y); return r < 8 && (!b || r < b.r) ? { ...d, r } : b; }, null);
function updateJourneyMenu(game, m, dt) {
  m.t += dt;
  if (trialsOpen(game.profile) && (hit('KeyT') || clicked(...Object.values(TRIAL_MAP_BTN)))) { game.closeMenu(); game.openMenu(trialsMenu()); return; }
  if (hit('KeyJ') || clicked(...Object.values(JOURNAL_MAP_BTN))) { game.closeMenu(); game.openMenu(journalMenu(game)); return; }
  // a tap on an area dot shows its name instead of closing the map
  if (mouse.click && jmapDotAt(m, mouse.x, mouse.y)) { m.pick = jmapDotAt(m, mouse.x, mouse.y); return; }
  if (hit('Escape', 'KeyM', 'Tab') || (m.t > 200 && mouse.click)) game.closeMenu();
}
// The map is an old parchment chart (2026-11-20): one winding road runs from Hearthvale (bottom right) through every zone,
// each zone a painted lane with its own little ink drawings, the towns as house icons on the bends.
// Lanes snake: Verdant runs east to west, the next zone comes back the other way, and so on up the page.
// The map is painted art (assets/journey_map.jpg, made in Gemini from a prompt, 2026-11-20): five raised islands joined in a snake.
// The lanes, bends and towns below are measured on that picture (in 640x360 screen pixels); without it the map paints its own lands on the same layout.
const JMAP = { art: 'assets/journey_map.jpg', XL: 104, XR: 528, BL: 66, BR: 584, rows: [292, 234, 176, 120, 66],
    // each painted town: [x, y] of its houses, then where its name tag goes [x, y, align] (clear of the lanes' tags and the buttons)
  townAt: { Hearthvale: [553, 287, 566, 287, 'left'], Mossbrook: [74, 246, 74, 261, 'center'], Duskhollow: [556, 186, 556, 201, 'center'],
    Cloudhold: [76, 145, 76, 160, 'center'], 'Mirage Springs': [344, 59, 344, 75, 'center'], Frostmere: [94, 51, 82, 52, 'right'] },
  ink: '#5a3d1e', road: '#7a5328', unseen: '#e9dbb6', bg: null,
  // each zone's land: [lit top, middle, shade, cliff side]
  land: [['#d6eaa4', '#a9cb7c', '#7fa45a', '#5f7d41'], ['#d2c3e8', '#ab97cc', '#8670ad', '#5e4c80'], ['#dcedf8', '#abcfe8', '#82acd0', '#5f86aa'],
    ['#fbfdff', '#dde8f2', '#b4c8da', '#8aa0b6'], ['#f6e0aa', '#e2be7c', '#c69c58', '#946c34']],
  // each zone's drawings: [dark, middle, light]
  deco: [['#3f6a2c', '#5f9a42', '#9ccc6c'], ['#3e2c66', '#6a52a0', '#a68ad6'], ['#7f9fbf', '#e6f2fb', '#ffffff'],
    ['#6f88a2', '#c4d6e6', '#ffffff'], ['#a87634', '#dcb06a', '#f6dca0']] };
const jmapRowY = zi => JMAP.rows[zi] !== undefined ? JMAP.rows[zi] : 292 - zi * 56;
const jmapWave = (x, zi) => Math.sin(x / 46 + zi * 1.7) * 2.5;
function jmapNode(zi, i, n) {
  const t = n > 1 ? i / (n - 1) : 0.5, x = zi % 2 === 0 ? JMAP.XR - t * (JMAP.XR - JMAP.XL) : JMAP.XL + t * (JMAP.XR - JMAP.XL);
  return { x, y: jmapRowY(zi) + jmapWave(x, zi) };
}
function jmapRng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// a lane's land outline: an oval with a gently ragged coast (the same seed gives the same coast every time)
function jmapBlob(g, x, y, w, h, seed, grow = 0) {
  const q = jmapRng(seed), k = []; for (let a = 0; a <= 48; a++) k.push(1 + (q() - 0.5) * 0.07 + Math.sin(a * 0.9 + seed) * 0.02);
  g.beginPath();
  for (let a = 0; a <= 48; a++) {
    const t = a / 48 * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), sq = v => Math.sign(v) * Math.pow(Math.abs(v), 0.55);
    g.lineTo(x + sq(c) * (w / 2 * k[a] + grow), y + sq(s) * (h / 2 * k[a] + grow));
  }
  g.closePath();
}
// little drawings with a lit side, a shaded side and a soft shadow: 0 trees and hills, 1 pines, 2 clouds, 3 snowy peaks, 4 dunes and cacti
function jmapDeco(g, kind, x, y, s, q, P) {
  const [dk, md, lt] = P, sh = (w, h) => { g.fillStyle = 'rgba(40,24,8,0.22)'; g.beginPath(); g.ellipse(x + 2 * s, y + 1, w, h, 0, 0, 7); g.fill(); };
  if (kind === 0 && q() < 0.6) {
    sh(4 * s, 1.4 * s); g.fillStyle = '#6a4a2a'; g.fillRect(x - 0.6, y - 2 * s, 1.3, 3 * s);
    g.fillStyle = dk; g.beginPath(); g.arc(x, y - 4 * s, 3.4 * s, 0, 7); g.fill();
    g.fillStyle = md; g.beginPath(); g.arc(x - 0.8 * s, y - 4.8 * s, 2.6 * s, 0, 7); g.fill();
    g.fillStyle = lt; g.beginPath(); g.arc(x - 1.6 * s, y - 5.8 * s, 1.1 * s, 0, 7); g.fill();
  } else if (kind === 0) {
    g.fillStyle = dk; g.beginPath(); g.moveTo(x - 7 * s, y + 1); g.quadraticCurveTo(x, y - 7 * s, x + 7 * s, y + 1); g.fill();
    g.fillStyle = md; g.beginPath(); g.moveTo(x - 7 * s, y + 1); g.quadraticCurveTo(x - 2 * s, y - 6.4 * s, x + 1 * s, y - 2.6 * s); g.quadraticCurveTo(x - 2 * s, y - 1, x - 7 * s, y + 1); g.fill();
  } else if (kind === 1) {
    sh(3.5 * s, 1.2 * s); g.fillStyle = '#4a3428'; g.fillRect(x - 0.6, y - 1, 1.2, 2.5);
    g.fillStyle = dk; g.beginPath(); g.moveTo(x, y - 9 * s); g.lineTo(x + 3.6 * s, y); g.lineTo(x - 3.6 * s, y); g.fill();
    g.fillStyle = md; g.beginPath(); g.moveTo(x, y - 9 * s); g.lineTo(x, y); g.lineTo(x - 3.6 * s, y); g.fill();
    if (q() < 0.2) { g.fillStyle = '#fff2a0'; g.fillRect(x + 6 * s, y - 8 * s, 1.2, 1.2); }
  } else if (kind === 2) {
    g.fillStyle = 'rgba(60,90,130,0.28)'; g.beginPath(); g.ellipse(x + 1, y + 3 * s, 8 * s, 1.8 * s, 0, 0, 7); g.fill();
    const puff = (c, d) => { g.fillStyle = c; g.beginPath(); g.arc(x - 3 * s, y + d, 3 * s, 0, 7); g.arc(x + s, y - 2 * s + d, 4 * s, 0, 7); g.arc(x + 5 * s, y + d, 3 * s, 0, 7); g.fill(); };
    puff(dk, 0.8 * s); puff(md, 0); g.fillStyle = lt; g.beginPath(); g.arc(x, y - 3.4 * s, 2 * s, 0, 7); g.fill();
  } else if (kind === 3) {
    g.fillStyle = 'rgba(40,60,90,0.2)'; g.beginPath(); g.ellipse(x + 2 * s, y + 1, 7 * s, 1.4 * s, 0, 0, 7); g.fill();
    g.fillStyle = dk; g.beginPath(); g.moveTo(x, y - 8 * s); g.lineTo(x + 6.5 * s, y + 1); g.lineTo(x - 6.5 * s, y + 1); g.fill();
    g.fillStyle = md; g.beginPath(); g.moveTo(x, y - 8 * s); g.lineTo(x + 0.6 * s, y + 1); g.lineTo(x - 6.5 * s, y + 1); g.fill();
    g.fillStyle = lt; g.beginPath(); g.moveTo(x - 2.2 * s, y - 5.2 * s); g.lineTo(x, y - 8 * s); g.lineTo(x + 2.2 * s, y - 5.2 * s); g.lineTo(x + 1 * s, y - 5.8 * s); g.lineTo(x, y - 4.8 * s); g.lineTo(x - 1 * s, y - 5.8 * s); g.fill();
  } else if (q() < 0.72) {
    g.fillStyle = dk; g.beginPath(); g.moveTo(x - 8 * s, y + 1); g.quadraticCurveTo(x + 1 * s, y - 6 * s, x + 8 * s, y + 1); g.fill();
    g.fillStyle = lt; g.beginPath(); g.moveTo(x - 8 * s, y + 1); g.quadraticCurveTo(x - 2 * s, y - 5 * s, x + 1 * s, y - 2.4 * s); g.quadraticCurveTo(x - 1 * s, y - 0.5, x - 8 * s, y + 1); g.fill();
  } else {
    sh(3 * s, 1 * s); g.fillStyle = '#3f6e34'; g.fillRect(x - 0.9, y - 6 * s, 2, 6 * s); g.fillRect(x - 3 * s, y - 4 * s, 1.3, 2.6 * s); g.fillRect(x + 2 * s, y - 5 * s, 1.3, 2.6 * s);
    g.fillStyle = '#7cae5a'; g.fillRect(x - 0.9, y - 6 * s, 0.9, 6 * s);
  }
}
// the parchment, the raised lands and their drawings never change: painted once at full canvas size, then reused
function jmapBg() {
  if (JMAP.bg) return JMAP.bg;
  const c = document.createElement('canvas'); c.width = VW * 2; c.height = VH * 2; const g = c.getContext('2d'); g.scale(2, 2);
  const gr = g.createRadialGradient(VW / 2, VH / 2, 40, VW / 2, VH / 2, VW * 0.7); gr.addColorStop(0, '#efe0b8'); gr.addColorStop(1, '#dcc391');
  g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
  const q = jmapRng(7);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(110,70,30,${q() * 0.06})`; g.fillRect(q() * VW, q() * VH, 1 + q() * 2, 1 + q() * 2); }
  const W = JMAP.XR - JMAP.XL + 112, H = 40;
  // old-map coast ripples around every land first, so no ripple crosses a neighbour
  ZONES.forEach((Z, zi) => { const y = jmapRowY(zi); g.strokeStyle = 'rgba(90,58,24,0.16)'; g.lineWidth = 0.7; [4, 8].forEach(d => { jmapBlob(g, VW / 2, y + 2, W, H, 11 + zi, d); g.stroke(); }); });
  ZONES.forEach((Z, zi) => {
    const y = jmapRowY(zi), L = JMAP.land[zi % JMAP.land.length], P = JMAP.deco[zi % JMAP.deco.length];
    // a raised slab: a soft shadow, the cliff side, then the lit top with a darker south rim
    g.fillStyle = 'rgba(60,36,12,0.28)'; jmapBlob(g, VW / 2 + 3, y + 7, W, H, 11 + zi); g.fill();
    g.fillStyle = L[3]; jmapBlob(g, VW / 2, y + 4, W, H, 11 + zi); g.fill();
    g.save(); g.strokeStyle = 'rgba(30,18,6,0.25)'; g.lineWidth = 0.6;
    for (let x = VW / 2 - W / 2; x < VW / 2 + W / 2; x += 3) { g.beginPath(); g.moveTo(x, y + H / 2 - 4); g.lineTo(x - 1, y + H / 2 + 4); g.stroke(); }
    g.restore();
    jmapBlob(g, VW / 2, y, W, H, 11 + zi); const tg = g.createLinearGradient(0, y - H / 2, 0, y + H / 2);
    tg.addColorStop(0, L[0]); tg.addColorStop(0.45, L[1]); tg.addColorStop(1, L[2]); g.fillStyle = tg; g.fill();
    g.save(); jmapBlob(g, VW / 2, y, W, H, 11 + zi); g.clip();
    g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 3; jmapBlob(g, VW / 2, y + 2.5, W, H, 11 + zi); g.stroke();
    g.strokeStyle = 'rgba(40,20,0,0.18)'; g.lineWidth = 4; jmapBlob(g, VW / 2, y - 3, W, H, 11 + zi); g.stroke();
    // drawings, back to front so nearer ones overlap farther ones
    const pts = [];
    for (let i = 0; i < 80; i++) { const x = JMAP.XL - 30 + q() * (JMAP.XR - JMAP.XL + 60), yy = y - 16 + q() * 32; if (Math.abs(yy - (y + jmapWave(x, zi))) >= 7) pts.push([x, yy, 0.8 + q() * 0.5]); }
    pts.sort((a, b) => a[1] - b[1]).forEach(([x, yy, s]) => jmapDeco(g, zi % 5, x, yy, s, q, P));
    g.restore();
    g.strokeStyle = 'rgba(70,44,16,0.7)'; g.lineWidth = 0.8; jmapBlob(g, VW / 2, y, W, H, 11 + zi); g.stroke();
  });
  g.strokeStyle = 'rgba(90,58,24,0.8)'; g.lineWidth = 2; g.strokeRect(4, 4, VW - 8, VH - 8); g.lineWidth = 0.6; g.strokeRect(8, 8, VW - 16, VH - 16);
  const vg = g.createRadialGradient(VW / 2, VH / 2, VW * 0.35, VW / 2, VH / 2, VW * 0.62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(90,58,24,0.55)');
  g.fillStyle = vg; g.fillRect(0, 0, VW, VH);
  return (JMAP.bg = c);
}
// each lane's stops nearest-town-first; a town inside a zone (Mirage Springs) is a stop on its lane, a town between zones sits on the bend
// the painted road, traced on the picture (screen pixels, Hearthvale first, the Sun Temple last): the dashed road and the area dots follow it
const JMAP_ROAD = [
  533.8, 295.8, 532.1, 296, 527.9, 296.5, 522.5, 296.7, 517.1, 296.7, 511.5, 296.3, 506, 295.6, 500.5, 294.7, 494.9, 293.8, 489.2, 293.1, 483.5, 292.7, 477.8, 292.6, 472.1, 292.8, 466.5, 293.1, 461.5, 293.2, 456.8, 292.7,
  451, 291.2, 444.6, 289.5, 438.6, 288.4, 433.1, 287.9, 427.5, 287.5, 421.8, 287.1, 416, 286.7, 410.7, 286.4, 405.9, 286.1, 400.4, 285.7, 394.4, 285.2, 388.9, 284.7, 383.4, 284.2, 377.9, 283.6, 371.9, 283.4, 365.8, 283.5,
  360.3, 283.9, 355.4, 283.8, 349.8, 283.5, 343.5, 283.3, 338.8, 283.3, 334.3, 283.4, 327.9, 283.4, 321.4, 283.4, 316.1, 283.6, 311.2, 283.9, 306, 284.5, 301.1, 285.2, 296.3, 285.9, 289.7, 286.9, 283.3, 287.8, 278.6, 288.3,
  272.8, 288.9, 266.3, 289.9, 261.1, 290.8, 256.9, 291, 252.2, 290.6, 246.4, 289.2, 240.2, 287.9, 234.2, 287.2, 228.6, 287, 223, 286.7, 216.9, 286.6, 211, 286.7, 205.6, 286.7, 199.8, 286.2, 193.2, 285.7, 187.2, 285.1,
  182.5, 284.6, 177.3, 284, 171.4, 283.8, 165, 283.7, 159.2, 283.7, 153.9, 283.6, 148.4, 283.7, 142.7, 284.1, 136.9, 284.9, 131.7, 285.4, 126.9, 285.5, 121.9, 284.7, 115.8, 283, 108.7, 282, 102, 282, 96.3, 281.9,
  92.1, 280.9, 88, 278.2, 83.7, 273.6, 80.6, 268.6, 79.1, 264, 79, 259.8, 79.9, 254.9, 82.5, 249.6, 86.7, 245.3, 92, 243.1, 97.5, 241.8, 102.5, 240.7, 106.9, 239.7, 111.8, 238.7, 117.8, 237.8, 123.7, 237,
  129, 236.4, 134.3, 235.8, 140.1, 235.2, 146, 235, 151.5, 235, 157.6, 235.5, 163.4, 236.2, 168.7, 236.7, 173.7, 236.5, 178.5, 236.1, 184, 235.6, 190.4, 235.3, 196.9, 235.3, 202.3, 235.4, 206.8, 235.2, 211.8, 235.1,
  217.9, 235, 223.7, 235, 229.5, 235, 235.1, 235, 241.3, 234.6, 247.4, 233.9, 252.2, 233.4, 256.4, 233.6, 262.1, 234.3, 268.9, 235.1, 275, 235.5, 280, 235.7, 285.3, 235.7, 291.4, 235.8, 297.1, 236, 301.6, 236.1,
  306.8, 235.7, 313, 235.3, 319, 235, 324.6, 235, 330.4, 235, 336.3, 234.9, 341.8, 234.8, 346.8, 234.8, 353, 234.6, 358.9, 234.4, 363.1, 234.5, 368.6, 234.7, 374.8, 234.9, 381, 235.2, 387.1, 235.8, 392.9, 236.1,
  398.3, 235.9, 403.2, 235.3, 408.6, 234.7, 414.3, 234.1, 419.2, 233.7, 425.1, 234.1, 431.4, 234.9, 436.3, 235.4, 441.7, 235.1, 447.8, 234.4, 453.8, 234.1, 459.4, 234.1, 465, 234, 470.6, 233.9, 476.3, 233.9, 481.9, 233.8,
  487.8, 233.4, 493.6, 233, 498.7, 232.5, 504.4, 232.1, 510.5, 231.8, 516.2, 231.4, 521.3, 230.5, 526.5, 229.5, 531.3, 228.1, 536.4, 226.3, 541.9, 223.8, 546.4, 221, 550.5, 216.7, 554.7, 210.3, 557.3, 204.1, 557.2, 199.9,
  556, 196, 554.1, 191.3, 551, 185.8, 547.1, 181.1, 542.8, 178.6, 538.3, 177.7, 532.6, 177.6, 526.2, 178.1, 521.1, 178.2, 516.6, 178.2, 512, 178.1, 506.8, 178.1, 500.2, 178.1, 494.2, 178.1, 489.9, 178.1, 484.6, 178.1,
  478.1, 178.1, 471.9, 178.1, 466.9, 178.1, 461.9, 178.1, 456.3, 178.1, 450.5, 178.1, 445, 178.1, 439.3, 178.1, 433.6, 178.1, 428.3, 178.1, 423.5, 178.1, 417.7, 178.1, 411.6, 178.1, 406.6, 178.1, 401.5, 178.1, 395.4, 178.1,
  388.5, 178.1, 382.5, 178.1, 378, 178.4, 373.8, 179.3, 369, 179.7, 362.6, 178.3, 355.9, 177.2, 350, 177, 344.2, 177.1, 337.6, 178.1, 331.3, 179.4, 326.9, 179.8, 322.3, 179.4, 316.5, 178.3, 310.2, 177.4, 304.5, 176.8,
  298.9, 176.4, 293.1, 176.3, 287.7, 176.5, 282.4, 177, 277.5, 177.6, 272.3, 178.1, 266, 178.3, 259.6, 178.3, 253.8, 178.3, 248.1, 178.4, 242.5, 178.4, 236.9, 178.5, 231.3, 178.5, 225.6, 178.6, 220, 178.7, 214.4, 178.7,
  208.8, 178.7, 203.2, 178.7, 197.7, 178.8, 192.1, 178.8, 186.6, 178.8, 181, 178.8, 175.5, 178.8, 169.9, 178.8, 164.1, 178.8, 158.1, 179.1, 152.2, 179.5, 146.6, 179.9, 140.9, 180.1, 135.7, 180, 130.5, 179.7, 124.7, 179.1,
  119, 178.3, 113.5, 177.4, 107.7, 176.1, 102.1, 174.2, 97.1, 172.2, 92.7, 170.1, 88.5, 167.4, 84.7, 163.3, 82.6, 158.8, 81.8, 154.8, 82, 149.8, 83.3, 144.5, 85.1, 139.6, 88.2, 134.5, 92.1, 130.4, 97.2, 128.2,
  102.5, 129.5, 105, 129, 110, 128, 115, 127, 120, 126, 125, 125.1, 130, 124.3, 135, 123.6, 140, 123.1, 145, 122.8, 150, 122.5, 155, 122.3, 160, 122, 165, 121.9, 170, 121.9, 175, 122,
  180, 122.1, 185, 122.4, 190, 122.8, 195, 123.3, 200, 123.8, 205, 124.3, 210, 124.7, 215, 125.1, 220, 125.4, 225, 125.6, 230, 125.6, 235, 125.6, 240, 125.3, 245, 124.9, 250, 124.2, 255, 123.1,
  260, 121.9, 265, 120.8, 270, 119.8, 275, 118.8, 280, 118, 285, 117.3, 290, 116.7, 295, 116.1, 300, 115.8, 305, 115.6, 310, 115.6, 315, 115.6, 320, 115.6, 325, 115.8, 330, 116.1, 335, 116.7,
  340, 117.4, 345, 118.4, 350, 119.2, 355, 119.9, 360, 120.3, 365, 120.6, 370, 120.6, 375, 120.3, 380, 119.4, 385, 118.2, 390, 117, 395, 116, 400, 115.2, 405, 114.5, 410, 114, 415, 113.5,
  420, 113, 425, 112.6, 430, 112.3, 435, 112, 440, 111.9, 445, 111.9, 450, 112, 455, 112.4, 460, 112.9, 465, 113.7, 470, 114.6, 475.1, 115.6, 480.2, 116.5, 485.4, 117.3, 490.6, 118.1, 495.8, 119,
  501, 119.8, 506.2, 120.5, 511.3, 121.1, 516.3, 121.6, 521.5, 121.8, 526.8, 121.4, 532.2, 120.3, 537.2, 118.5, 541.7, 116.3, 546, 113.6, 550.1, 110.2, 553.2, 106.1, 555.1, 101.4, 555.9, 96.3, 555.5, 91, 553.8, 86.3,
  551.3, 82.5, 547.8, 79.5, 543.8, 76.6, 539.1, 74, 534, 71.8, 528.9, 70.5, 524.1, 69.7, 519.3, 69.1, 514.5, 68.6, 509.8, 68.3, 505.1, 68.1, 500.3, 67.8, 495.5, 67.5, 490.5, 67.3, 485.3, 67.2, 480.2, 67,
  475, 66.8, 470, 66.6, 465, 66.4, 460, 66.1, 455, 65.9, 450, 65.8, 445, 65.9, 440, 66.2, 435, 66.5, 430, 67, 425, 67.6, 420, 68.3, 415, 69, 410, 69.6, 405, 70.1, 400, 70.6,
  395, 70.9, 390, 71.1, 385, 71.2, 380, 71.3, 375, 71.3, 370, 71.3, 365, 71.2, 360, 71.1, 355, 70.9, 350, 70.6, 345, 70.4, 340, 70.1, 335, 69.7, 330, 69.3, 325, 68.8, 320, 68.3,
  315, 67.7, 310, 67.1, 305, 66.4, 300, 65.8, 295, 65.4, 290.1, 65.1, 285.5, 64.8, 281, 64.3, 276.3, 63.6, 271.3, 62.9, 266.3, 62.1, 261.3, 61.4, 256.3, 60.7, 251.3, 60.1, 246.3, 59.7, 241.3, 59.3,
  236.3, 59, 231.3, 58.9, 226.3, 59, 221.3, 59.3, 216.3, 59.5, 211.3, 59.8, 206.3, 60, 201.3, 60.3, 196.3, 60.5, 191.3, 60.9, 186.3, 61.4, 181.3, 62, 176.3, 62.6, 171.3, 63.4, 166.3, 64, 161.3, 64.5,
  156.3, 64.8, 151.3, 64.8, 146.3, 64.4, 141.4, 63.8, 136.7, 62.9, 132.1, 61.6, 129.8, 60.8
];
// where each zone's lane runs along the traced road: the longest stretch near the lane's row, between the bends (by arc length)
function jmapRoadRuns() {
  if (JMAP.runs) return JMAP.runs;
  const n = JMAP_ROAD.length / 2, S = [0];
  for (let i = 1; i < n; i++) S.push(S[i - 1] + Math.hypot(JMAP_ROAD[i * 2] - JMAP_ROAD[i * 2 - 2], JMAP_ROAD[i * 2 + 1] - JMAP_ROAD[i * 2 - 1]));
  const runs = ZONES.map((Z, zi) => {
    let best = null, st = -1;
    for (let i = 0; i <= n; i++) {
      const on = i < n && Math.abs(JMAP_ROAD[i * 2 + 1] - jmapRowY(zi)) <= 12 && JMAP_ROAD[i * 2] >= 118 && JMAP_ROAD[i * 2] <= 522;
      if (on && st < 0) st = i;
      if (!on && st >= 0) { if (!best || i - 1 - st > best[1] - best[0]) best = [st, i - 1]; st = -1; }
    }
    return best ? [S[best[0]], S[best[1]]] : null;
  });
  return (JMAP.runs = { S, runs });
}
// the point a given arc length along the traced road
function jmapRoadAt(d) {
  const { S } = jmapRoadRuns(); let i = 1;
  while (i < S.length - 1 && S[i] < d) i++;
  const k = S[i] > S[i - 1] ? Math.min(1, Math.max(0, (d - S[i - 1]) / (S[i] - S[i - 1]))) : 0;
  return { x: JMAP_ROAD[i * 2 - 2] + (JMAP_ROAD[i * 2] - JMAP_ROAD[i * 2 - 2]) * k, y: JMAP_ROAD[i * 2 - 1] + (JMAP_ROAD[i * 2 + 1] - JMAP_ROAD[i * 2 - 1]) * k };
}
function jmapLanes(art) {
  const E = REGIONS.slice().reverse(), lanes = ZONES.map(() => []), bends = [];
  E.forEach((R, j) => {
    if (R.zone >= 0) { lanes[R.zone].push({ R }); return; }
    const a = E[j - 1], b = E[j + 1];
    if (a && b && a.zone >= 0 && a.zone === b.zone) lanes[a.zone].push({ town: areaName(R), R });
    else if (a && b) bends[a.zone] = R;
  });
  const pts = [{ x: JMAP.XR + 22, y: jmapRowY(0), town: areaName(E[0]), R: E[0], end: true }];
  lanes.forEach((L, zi) => {
    const run = art && jmapRoadRuns().runs[zi];
    L.forEach((it, i) => { const p = run ? jmapRoadAt(run[0] + (run[1] - run[0]) * (L.length > 1 ? i / (L.length - 1) : 0.5)) : jmapNode(zi, i, L.length); it.x = p.x; it.y = p.y; pts.push(it); });
    if (zi < lanes.length - 1) { const B = bends[zi]; pts.push({ x: zi % 2 === 0 ? JMAP.BL : JMAP.BR, y: (jmapRowY(zi) + jmapRowY(zi + 1)) / 2, town: B ? areaName(B) : null, R: B, bend: true }); }
  });
  const e = pts[pts.length - 1], zl = lanes.length - 1, W = E[E.length - 1];
  pts.push({ x: zl % 2 === 0 ? JMAP.XL - 12 : JMAP.XR + 12, y: e.y - 4, town: areaName(W), R: W, end: true });
  return { lanes, pts };
}
function jmapTag(str, x, y, col, align = 'center') {
  const w = textW(str, 7) + 6, x0 = align === 'left' ? x - 3 : align === 'right' ? x - w + 3 : x - w / 2;
  ctx.fillStyle = 'rgba(22,14,30,0.8)'; rrect(ctx, x0, y - 6, w, 12, 3); ctx.fill(); text(str, x, y, col, 7, align);
}
// a town: two little cottages drawn with a lit front, a shaded side, a two-sided roof, a chimney and a warm window
function jmapCottage(x, y, s, roof) {
  const ink = JMAP.ink, fw = 7 * s, sw = 3.5 * s, wh = 5.5 * s, rh = 5 * s;
  ctx.fillStyle = 'rgba(40,24,8,0.3)'; ctx.beginPath(); ctx.ellipse(x + sw / 2 + 1, y + 1, fw * 0.8, 1.8 * s, 0, 0, 7); ctx.fill();
  // side wall (in shade), then the front wall
  ctx.fillStyle = '#c9b48c'; ctx.beginPath(); ctx.moveTo(x + fw / 2, y); ctx.lineTo(x + fw / 2 + sw, y - sw * 0.5); ctx.lineTo(x + fw / 2 + sw, y - wh - sw * 0.5); ctx.lineTo(x + fw / 2, y - wh); ctx.fill();
  ctx.fillStyle = '#f6ecd2'; ctx.fillRect(x - fw / 2, y - wh, fw, wh);
  ctx.fillStyle = '#7a5530'; ctx.fillRect(x - 1 * s, y - 3 * s, 2 * s, 3 * s);
  ctx.fillStyle = '#ffd27a'; ctx.fillRect(x + fw / 2 + sw * 0.35, y - wh * 0.7 - sw * 0.25, 1.4 * s, 1.4 * s);
  // the roof: the gable front, the long slope going back
  ctx.fillStyle = roof[1]; ctx.beginPath(); ctx.moveTo(x, y - wh - rh); ctx.lineTo(x + sw, y - wh - rh - sw * 0.5); ctx.lineTo(x + fw / 2 + sw + 1, y - wh - sw * 0.5 + 0.5); ctx.lineTo(x + fw / 2 + 1, y - wh + 0.5); ctx.fill();
  ctx.fillStyle = roof[0]; ctx.beginPath(); ctx.moveTo(x - fw / 2 - 1, y - wh + 0.5); ctx.lineTo(x, y - wh - rh); ctx.lineTo(x + fw / 2 + 1, y - wh + 0.5); ctx.fill();
  ctx.fillStyle = '#8a6a50'; ctx.fillRect(x + sw * 0.9, y - wh - rh - 0.5, 1.6 * s, 3 * s);
  ctx.strokeStyle = ink; ctx.lineWidth = 0.6; ctx.strokeRect(x - fw / 2, y - wh, fw, wh);
}
function jmapHouse(x, y) {
  ctx.fillStyle = 'rgba(246,236,210,0.6)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 15, 5, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(90,58,24,0.5)'; ctx.lineWidth = 0.6; ctx.stroke();
  jmapCottage(x + 7, y - 2, 1.05, ['#5a7aa8', '#3e5a80']);
  jmapCottage(x - 3, y + 4, 1.4, ['#d0584e', '#9a3a34']);
}
function drawJourneyMenu(game, m, now) {
  const pr = game.profile, w = game.outside || game.world, ow = w && w.overworld ? w : null, here = ow ? REGIONS[ow.region] : null;
  const A = img(JMAP.art), art = !!(A && A.complete && A.naturalWidth);
  if (art) { ctx.fillStyle = '#efe0bc'; ctx.fillRect(0, 0, VW, VH); ctx.drawImage(A, 0, 0, VW, VH); } else ctx.drawImage(jmapBg(), 0, 0, VW, VH);
  const { lanes, pts } = jmapLanes(art);
  // the road: a pale under-stroke, then dashed ink
  // on the painted map the dashes run down the middle of its own road (the traced line); without it, a road through the lanes and bends
  const path = () => {
    ctx.beginPath();
    if (art) { for (let i = 0; i < JMAP_ROAD.length; i += 2) { if (i) ctx.lineTo(JMAP_ROAD[i], JMAP_ROAD[i + 1]); else ctx.moveTo(JMAP_ROAD[i], JMAP_ROAD[i + 1]); } return; }
    pts.forEach((p, i) => { const a = pts[i - 1]; if (!i) ctx.moveTo(p.x, p.y); else if (p.bend) ctx.quadraticCurveTo(p.x, a.y, p.x, p.y); else if (a.bend) ctx.quadraticCurveTo(a.x, p.y, p.x, p.y); else ctx.lineTo(p.x, p.y); });
  };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (!art) { ctx.strokeStyle = 'rgba(255,248,224,0.7)'; ctx.lineWidth = 5; path(); ctx.stroke(); }
  ctx.strokeStyle = JMAP.road; ctx.lineWidth = art ? 1.6 : 2.2; ctx.setLineDash(art ? [4, 3] : [5, 3]); path(); ctx.stroke(); ctx.setLineDash([]);
  const stones = ow && typeof midStones === 'function' ? midStones(ow) : [], got = pr.travelPts || {};
  const goal = ow && ow.storyGoal ? REGIONS[regionIndexAt(ow.storyGoal.x)] : null, pulse = 0.5 + 0.5 * Math.sin(now / 200);
  // Labels never overlap (the user: "to many words are overlapping"). What must show claims its box first: YOU, the marker plates, NEXT,
  // the town names and the lanes' tags. A visited area's name then takes the first free row of three under its dot, or else stays
  // hidden until the pointer rests on (or a tap lands on) its dot, which shows the name in a tag.
  const marks = [], occ = [], tagQ = [], names = [], dots = [];
  const tagBox = (str, x, y, align) => { const w = textW(str, 7) + 6, x0 = align === 'left' ? x - 3 : align === 'right' ? x - w + 3 : x - w / 2; return [x0, y - 6, x0 + w, y + 6]; };
  const hits = b => occ.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]);
  const townOf = w && !ow && w.name ? String(w.name) : null;
  const towns = pts.filter(p => p.town).map(p => {
    // the painted map has its own houses: the name goes on them; without the art, the map draws its own cottages
    const at = art && JMAP.townAt[p.town], x = at ? at[0] : p.x, y = at ? at[1] : p.y;
    const tx = at ? at[2] : x, ty = at ? at[3] : y + (p.bend ? 15 : -20), align = at ? at[4] : x < 30 ? 'left' : x > VW - 30 ? 'right' : 'center';
    occ.push(tagBox(p.town, tx, ty, align));
    return { p, at, x, y, tx, ty, align, cur: (here && p.R === here) || (townOf && townOf === p.town) };
  });
  ZONES.forEach((Z, zi) => {
    const L = zoneAreas(zi), lane = lanes[zi], left = zi % 2 === 0;
    if (!lane.length) return;
    lane.forEach(it => {
      if (it.town) return;
      const R = it.R, i = L.indexOf(R), x = it.x, y = it.y, seen = pr.seen && pr.seen[R.key], cur = here === R, haven = typeof isGoddessTown === 'function' && isGoddessTown(R);
      if (haven) { ctx.fillStyle = 'rgba(255,184,224,0.4)'; ctx.beginPath(); ctx.arc(x, y, 8.5, 0, 7); ctx.fill(); }
      ctx.fillStyle = seen ? (cur ? '#ffffff' : rankColor(Z.ranks[0] + Math.round(i / Math.max(1, L.length - 1) * (Z.ranks[1] - Z.ranks[0])), now)) : JMAP.unseen;
      ctx.beginPath(); ctx.arc(x, y, cur ? 5.5 : seen ? 4 : 5, 0, 7); ctx.fill(); ctx.strokeStyle = JMAP.ink; ctx.lineWidth = 1; ctx.stroke();
      dots.push({ x, y, name: seen ? areaName(R) : 'Not visited yet' });
      if (cur) { text('YOU', x, y + 12, '#ffffff', 7); occ.push([x - 9, y + 8.5, x + 9, y + 15.5]); ctx.strokeStyle = `rgba(255,255,255,${pulse})`; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.stroke(); }
      else if (seen) names.push({ nm: areaName(R), x, y, i, pri: haven || (goal && goal === R) ? 0 : 1 });
      else text('?', x, y + 0.5, '#8a6a44', 7);
      // markers go on in a second pass, over everything else
      const S = stones.find(q => q.z === zi && q.k === i);
      if (S) occ.push([x - 14, y - 18, x + 14, y - 6]);
      if (goal && goal === R) occ.push([x - 22, (S ? y - 26 : y - 18) - 8, x + 22, (S ? y - 26 : y - 18) + 8]);
      marks.push(() => {
        // travel point and shrine on a dark pill so they read over the painted map; lit ones glow, unlit ones stay a soft grey
        if (S) {
          const lit = !!got[S.key];
          ctx.fillStyle = 'rgba(22,14,30,0.85)'; rrect(ctx, x - 14, y - 18, 28, 12, 5); ctx.fill();
          ctx.strokeStyle = lit ? 'rgba(143,232,255,0.8)' : 'rgba(200,190,170,0.5)'; ctx.lineWidth = 0.8; rrect(ctx, x - 14, y - 18, 28, 12, 5); ctx.stroke();
          text('◆', x - 6, y - 12, lit ? TP.col : '#a8b4c4', 8); text('✿', x + 6, y - 12, lit ? '#ffb8e0' : '#c8aec0', 8);
        }
        if (goal && goal === R) {
          const b = Math.sin(now / 220) * 1.5;
          jmapTag('★ NEXT', x, (S ? y - 26 : y - 18) + b, '#ffd860');
          ctx.strokeStyle = 'rgba(255,216,96,0.95)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y, 8 + b * 0.5, 0, 7); ctx.stroke();
        }
      });
    });
    // the zone's name where its lane begins, its Guardian (or the desert's Sun Temple) where it ends
    const s0 = lane[0], e = lane[lane.length - 1], ms = pr.milestones && pr.milestones[zi], cl = pr.cleared && pr.cleared[zi];
    tagQ.push([`${CHAPTER[zi] || ''} · ${Z.name}   ranks ${RANKS[Z.ranks[0]]}–${RANKS[Z.ranks[1]]}`, s0.x, jmapRowY(zi) - 23, '#ffe9a8', left ? 'right' : 'left']);
    if (typeof DESERT !== 'undefined' && zi === DESERT.zone) tagQ.push(['☀ the Sun Temple', e.x, e.y - 23, '#ffd27a', left ? 'left' : 'right']);
    else tagQ.push([cl ? (ms ? `✔ Guardian · ${fmtPlay(ms.ms)} (Lv ${ms.lv})` : '✔ Guardian') : `☠ Guardian · Lv ${GUARDIAN_LV[zi]}`, e.x, e.y - 23, cl ? '#8fffd0' : '#ff9a9a', left ? 'left' : 'right']);
  });
  tagQ.forEach(([str, x, y, col, align]) => {
    // first up or down a little, then along the lane (toward its middle) if that is still crowded
    const inward = align === 'right' ? -1 : 1, tries = [];
    [0, 20, 40, 60, 80, 100, 120, 140, 160].forEach(dx => [0, -4, 4, -8, 8, -12].forEach(dy => tries.push([dx * inward, dy])));
    const t = tries.find(([dx, dy]) => !hits(tagBox(str, x + dx, y + dy, align))) || [0, 0];
    occ.push(tagBox(str, x + t[0], y + t[1], align)); jmapTag(str, x + t[0], y + t[1], col, align);
  });
  // visited names: Havens and the story goal first, then the rest along the road; each takes the first free row, or waits for the pointer
  names.sort((a, b) => a.pri - b.pri).forEach(n => {
    const nw = textW(n.nm, 7) / 2 + 2, rows = [n.i % 3, (n.i + 1) % 3, (n.i + 2) % 3].map(k => n.y + 11 + k * 8);
    const ny = rows.find(v => !hits([n.x - nw, v - 4, n.x + nw, v + 4]));
    if (ny === undefined) return;
    occ.push([n.x - nw, ny - 4, n.x + nw, ny + 4]); text(n.nm, n.x, ny, '#f4ecdc', 7);
  });
  marks.forEach(f => f());
  towns.forEach(t => {
    if (!t.at) jmapHouse(t.x, t.y);
    jmapTag(t.p.town, t.tx, t.ty, t.cur ? '#ffffff' : '#fff1c8', t.align);
    if (t.cur) { ctx.strokeStyle = `rgba(255,255,255,${pulse})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(t.x, t.y - 3, 15, 0, 7); ctx.stroke(); }
  });
  m.dots = dots;
  // a compact title plate, so the top lane's name and Mirage Springs stay in view
  ctx.fillStyle = 'rgba(20,12,30,0.85)'; rrect(ctx, VW / 2 - 86, 5, 172, 33, 6); ctx.fill();
  goldTitle('THE JOURNEY', VW / 2, 16, 14, now);
  text('From Hearthvale to the end of the world', VW / 2, 31, '#e6d6b0', 7);
  // in a town, a house or a cave: say so under the title
  if (!(here && here.zone >= 0)) jmapTag(`YOU ARE IN ${String((w && w.name) || 'Hearthvale').toUpperCase()}`, VW / 2, 45, '#ffffff');
  { const B = JOURNAL_MAP_BTN; ctx.fillStyle = '#3a2a5a'; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill(); text('★ Story Journal (J)', B.x + B.w / 2, B.y + 9, '#ffe9a8', 7.5); }
  if (trialsOpen(pr)) { const B = TRIAL_MAP_BTN; ctx.fillStyle = '#7a5a14'; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill(); text('☀ Trials (T)', B.x + B.w / 2, B.y + 9, '#ffe9a8', 8); }
  ctx.fillStyle = 'rgba(20,12,30,0.85)'; rrect(ctx, 40, VH - 31, VW - 80, 27, 5); ctx.fill();
  text('◆ travel point   ✿ goddess shrine   ★ next story goal   ? not visited yet   ·   point at or tap a dot for its name', VW / 2, VH - 24, '#d8ccb0', 7);
  text(`Playtime ${fmtPlay(pr.playMs || 0)} (today ${fmtShort(playTodayMs(pr))})   ·   Landmarks ${Object.keys(pr.landmarks || {}).length}${w && w.landmarks ? '/' + w.landmarks.length : ''}   ·   Fall in battle and you wake at home in Hearthvale   ·   M / Esc: close`, VW / 2, VH - 12, '#d8ccb0', 7);
  // the dot under the pointer (or the last one tapped) shows its name, ringed in gold
  const pick = jmapDotAt(m, mouse.x, mouse.y) || m.pick;
  if (pick) { ctx.strokeStyle = '#ffd860'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(pick.x, pick.y, 7.5, 0, 7); ctx.stroke(); jmapTag(pick.name, pick.x, pick.y + 14, '#ffffff'); }
}

;
// ==== js/daynight.js ====
'use strict';
// Day and night. A full day is 12 minutes of play (kept on the profile as pr.clock, so it carries on after saving):
// day 06:00–19:12, dusk until 21:36, night until 04:05, then dawn. At night (nightK → 1) the Wilds turn dangerous and
// rich: monsters hit 30% harder and take 25% less damage, they appear twice as fast and in twice the numbers, black
// holes tear open twice as often, and drops (cards, gear, goods, meat) are 60% more likely, gold +30%. The world
// darkens to a deep blue with lamp posts and the hero carrying their own small pool of light.

const DAY = { len: 720000, dusk: 0.55, night: 0.65, dawn: 0.92, start: 0.08 };
const NIGHT = { dmg: 0.3, guard: 0.25, spawn: 2, pop: 2, holes: 2, drops: 1.6, gold: 1.3 };
function dayPhase(pr) { return ((pr && pr.clock != null ? pr.clock : DAY.start * DAY.len) / DAY.len) % 1; }
// 0 by day, 1 at night, easing through dusk and dawn
function nightK(pr) {
  const f = dayPhase(pr);
  if (f < DAY.dusk) return 0;
  if (f < DAY.night) return (f - DAY.dusk) / (DAY.night - DAY.dusk);
  if (f < DAY.dawn) return 1;
  return 1 - (f - DAY.dawn) / (1 - DAY.dawn);
}
const isNight = pr => nightK(pr) > 0.5;
const nightNow = () => window.GAME && GAME.profile ? nightK(GAME.profile) : 0;
// how much a night bonus applies right now: 1 by day, `full` at the dead of night
// LIST2 decision 3 (gentle, 2026-11-28): below Lv NIGHT_CALM.lv the night only looks like night: no stronger foes, no extra
// spawns or black holes (and so no night loot bonus either; every caller of nightMul is one of those boosts)
const NIGHT_CALM = { lv: 5 };
const nightCalm = pr => !!pr && (pr.lv || 1) < NIGHT_CALM.lv;
const nightMul = full => (window.GAME && nightCalm(GAME.profile) ? 1 : 1 + (full - 1) * nightNow());
function clockText(pr) {
  const h = (dayPhase(pr) * 24 + 6) % 24, hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}
function dayTick(game, w, dt) {
  const pr = game.profile; if (!pr) return;
  if (pr.clock == null) pr.clock = DAY.start * DAY.len;
  const was = isNight(pr);
  if (pr.clock + dt >= DAY.len) pr.day = (pr.day || 0) + 1;   // a new day (the rent counts these)
  pr.clock = (pr.clock + dt) % DAY.len;
  const now = isNight(pr);
  if (now && !was) game.toast(nightCalm(pr) ? `Night falls — a calm one: the Wilds stay gentle for you until Lv ${NIGHT_CALM.lv}` : 'Night falls — monsters grow stronger and bolder, but they carry more loot', '#9fb8ff');
  if (!now && was) game.toast('Dawn breaks — the Wilds grow calmer', '#ffe9a8');
}
// the darkness: a blue veil over the world with soft holes of light around the hero and every lit lamp; a warm
// glow at dusk and dawn
const DARK = document.createElement('canvas');
function drawDayNight(w, cam, now) {
  if (!w || w.interior || w.cave) return;
  const pr = GAME.profile, k = nightK(pr), f = dayPhase(pr);
  const warm = f > DAY.dusk - 0.04 && f < DAY.night + 0.02 ? 1 - Math.abs((f - (DAY.dusk + DAY.night) / 2) / 0.07) : f > DAY.dawn - 0.02 ? 1 - Math.abs((f - (DAY.dawn + 1) / 2) / 0.05) : 0;
  if (warm > 0) { ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = `rgba(255,140,60,${0.45 * Math.min(1, warm)})`; ctx.fillRect(0, 0, VW, VH); ctx.restore(); }
  if (k <= 0.01) return;
  if (DARK.width !== VW * RES) { DARK.width = VW * RES; DARK.height = VH * RES; }
  const g = DARK.getContext('2d'); g.setTransform(RES, 0, 0, RES, 0, 0);
  g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, VW, VH);
  g.fillStyle = `rgba(10,16,52,${0.62 * k})`; g.fillRect(0, 0, VW, VH);
  g.globalCompositeOperation = 'destination-out';
  const Z = w.zoom || ZOOM, hole = (wx, wy, r, a) => {
    const x = (wx - cam.x) * Z, y = (wy - cam.y) * Z; if (x < -r || y < -r || x > VW + r || y > VH + r) return;
    const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, `rgba(0,0,0,${a})`); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  };
  const p = w.player; hole(p.x, p.y - 14, 70 * Z / 1.5, 0.85);
  // (2026-11-27, improvement list B10) the lamp posts are found once per world, not by scanning every object every frame;
  // looked for again when the object list is replaced or changes length, and every 2 s in case one was swapped in place
  const OB = w.objects || [];
  if (w._lampSrc !== OB || w._lampN !== OB.length || !(now - w._lampT < 2000)) { w._lampSrc = OB; w._lampN = OB.length; w._lampT = now; w._lampAll = OB.filter(o => o.bank === '006'); }
  const lamps = w._lampAll.filter(o => o.fi !== 1);
  for (const o of lamps) hole(o.x, o.bottom - 40, 55 * Z / 1.5, 0.9);
  if (typeof campSpots === 'function') for (const S of campSpots()) hole(S.fire.x, S.fire.y - 6, 60 * Z / 1.5, 0.9);   // every town's campfire
  ctx.drawImage(DARK, 0, 0, VW, VH);
  // the lamps' own warm glow
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const o of lamps) {
    const x = (o.x - cam.x) * Z, y = (o.bottom - 40 - cam.y) * Z; if (x < -40 || y < -40 || x > VW + 40 || y > VH + 40) continue;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, 26 * Z / 1.5); rg.addColorStop(0, `rgba(255,220,140,${0.45 * k})`); rg.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, 26 * Z / 1.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
// the day/night sky under the area name, in pixel art: a wide window onto the sky of the hour — colours through dawn, day,
// sunset and night; the sun arcing across with its glow (orange near the horizon), a crescent moon by night; clouds
// drifting by day, stars twinkling and now and then a shooting star by night; two layers of hills with pines, and
// fireflies at dusk — in a gold frame, with the time and phase on a plaque hung from its foot and, at night, a ribbon
// with what night means
const PHASES = [
  { name: 'DAWN', from: DAY.dawn - 1, to: 0.06, col: '#ffc08a', sky: ['#6a7ad8', '#ffb07a'] },
  { name: 'DAY', from: 0.06, to: DAY.dusk, col: '#ffe08a', sky: ['#4aa8f0', '#bfe8ff'] },
  { name: 'DUSK', from: DAY.dusk, to: DAY.night, col: '#ff9a6a', sky: ['#5a3a8a', '#ff8a5a'] },
  { name: 'NIGHT', from: DAY.night, to: DAY.dawn, col: '#a8b8ff', sky: ['#070b26', '#1e2a64'] },
];
function dayPhaseInfo(pr) {
  const f = dayPhase(pr), ff = f >= DAY.dawn ? f - 1 : f;
  const P = PHASES.find(p => ff >= p.from && ff < p.to) || PHASES[1];
  return { P, f, ff, k: (ff - P.from) / (P.to - P.from) };
}
const SKY_KEYS = [   // [phase (from dawn's start), sky top, horizon]
  [-0.08, '#1a1a4a', '#e07a6a'], [0.02, '#6aa0e8', '#ffd0a0'], [0.1, '#3a98f0', '#bfe8ff'], [0.5, '#3a98f0', '#bfe8ff'],
  [0.57, '#4a3a8a', '#ff8a5a'], [0.64, '#141a4a', '#3a2a6a'], [0.7, '#060a24', '#16204a'], [0.88, '#060a24', '#16204a'], [0.92, '#1a1a4a', '#e07a6a'],
];
function skyAt(ff) {
  for (let i = 1; i < SKY_KEYS.length; i++) { const [f1, t1, b1] = SKY_KEYS[i], [f0, t0, b0] = SKY_KEYS[i - 1];
    if (ff <= f1) { const k = (ff - f0) / (f1 - f0); return [mixCol(t0, t1, k), mixCol(b0, b1, k)]; } }
  return [SKY_KEYS[0][1], SKY_KEYS[0][2]];
}
// The sky is painted as pixel art: one canvas pixel per game pixel, square blocks only (no smooth gradients or soft
// circles), then drawn up without smoothing so it sits with the game's sprites.
const SKY = { W: 120, H: 24, hz: 16, repaint: 100 };
const SKYC = document.createElement('canvas'); SKYC.width = SKY.W; SKYC.height = SKY.H;
const CLOUD = ['  ####    ', ' ######## ', '##########', ' ######## '];
const PINE = [1, 1, 3, 3, 5, 5, 7];
const DISC = [[-1, 1], [-2, 2], [-3, 3], [-3, 3], [-3, 3], [-2, 2], [-1, 1]];   // a radius-3 pixel disc, row by row
function paintSky(g, ff, nk, P, now) {
  const { W, H, hz } = SKY, [top, bot] = skyAt(ff), dusky = P.name === 'DUSK' || P.name === 'DAWN';
  const px = (x, y, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, 1, 1); };
  // banded sky, dithered where the bands meet
  const bands = 6, bh = hz / bands;
  for (let b = 0; b < bands; b++) {
    const c = mixCol(top, bot, b / (bands - 1)); g.fillStyle = c; g.fillRect(0, Math.round(b * bh), W, Math.ceil(bh) + 1);
    if (b < bands - 1) { const c2 = mixCol(top, bot, (b + 1) / (bands - 1)), y = Math.round((b + 1) * bh) - 1; g.fillStyle = c2; for (let x = (y & 1); x < W; x += 2) g.fillRect(x, y, 1, 1); }
  }
  // stars, one twinkling at a time, and now and then a shooting star
  if (nk > 0.2) {
    for (let i = 0; i < 22; i++) { const sx = (i * 37 + 5) % W, sy = (i * 11 + 2) % (hz - 3); if (Math.sin(now / (500 + i * 37) + i) < -0.6) continue;
      px(sx, sy, i % 5 ? '#ffffff' : '#ffe8a0'); if (i % 7 === 0 && Math.sin(now / 300 + i) > 0.7) { px(sx - 1, sy, '#9fb0ff'); px(sx + 1, sy, '#9fb0ff'); px(sx, sy - 1, '#9fb0ff'); px(sx, sy + 1, '#9fb0ff'); } }
    const sk = (now % 7000) / 7000; if (sk < 0.1) { const q = sk / 0.1, fx = 20 + q * 60, fy = 2 + q * 6; for (let t = 0; t < 4; t++) px(fx - t * 2, fy - t, t ? '#9fb0ff' : '#ffffff'); }
  }
  // the sun: a pixel disc with a dithered glow, gold by day and orange near the horizon
  const su = (ff + 0.03) / 0.65;
  if (su > -0.05 && su < 1.05) {
    const arc = Math.sin(Math.max(0, Math.min(1, su)) * Math.PI), sx = Math.round(6 + su * (W - 12)), sy = Math.round(hz + 1 - arc * (hz - 5)), low = arc < 0.35;
    const glow = mixCol(bot, '#fff6c0', 0.45); g.fillStyle = glow;
    for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) { const r = dx * dx + dy * dy; if (r > 16 && r <= 30 && ((dx + dy) & 1) === 0) g.fillRect(sx + dx, sy + dy, 1, 1); }
    DISC.forEach(([a, b], i) => { g.fillStyle = low ? '#ff8a3a' : '#ffd040'; g.fillRect(sx + a, sy - 3 + i, b - a + 1, 1); });
    DISC.slice(1, 5).forEach(([a, b], i) => { g.fillStyle = low ? '#ffc070' : '#fff6c0'; g.fillRect(sx + a + 1, sy - 2 + i, Math.max(1, b - a - 1), 1); });
  }
  // the moon: a pixel crescent
  const mu = ((ff - 0.58 + 1) % 1) / 0.42;
  if (mu >= 0 && mu <= 1) {
    const mx = Math.round(6 + mu * (W - 12)), my = Math.round(hz + 1 - Math.sin(mu * Math.PI) * (hz - 5));
    DISC.forEach(([a, b], i) => { g.fillStyle = '#eef0ff'; g.fillRect(mx + a, my - 3 + i, b - a + 1, 1); });
    DISC.forEach(([a, b], i) => { g.fillStyle = mixCol(top, bot, 0.25); g.fillRect(mx + a + 2, my - 4 + i, b - a + 1, 1); });   // the shadow bite
  }
  // clouds drifting (warm at dusk and dawn, dim by night)
  const cl = dusky ? '#ffd8c0' : mixCol('#ffffff', top, nk * 0.7), cs = mixCol(cl, top, 0.35);
  for (let i = 0; i < 3; i++) {
    const cx = Math.round(((now / (220 + i * 90) + i * 47) % (W + 24)) - 12), cy = 2 + i * 3;
    CLOUD.forEach((row, ry) => { for (let rx = 0; rx < row.length; rx++) if (row[rx] === '#') px(cx + rx, cy + ry, ry === CLOUD.length - 1 ? cs : cl); });
  }
  // far hills: stepped, with a light rim
  const far = nk > 0.5 ? '#1a2a5a' : dusky ? '#6a5a7a' : '#6ab06a', farHi = mixCol(far, '#ffffff', 0.25);
  for (let x = 0; x < W; x++) { const h = Math.round(3 + Math.sin(x * 0.09 + 1) * 2 + Math.sin(x * 0.23) * 1); g.fillStyle = far; g.fillRect(x, hz - h, 1, h + 2); px(x, hz - h, farHi); }
  // the near ground with pines
  const near = nk > 0.5 ? '#0a1430' : dusky ? '#3a3a4a' : '#3a8a3a', nearHi = mixCol(near, '#ffffff', 0.18), trunk = mixCol(near, '#000000', 0.4);
  g.fillStyle = near; g.fillRect(0, hz + 2, W, H - hz - 2); g.fillStyle = nearHi; g.fillRect(0, hz + 2, W, 1);
  for (const tx of [8, 14, 98, 106, 113]) {
    PINE.forEach((w2, i) => { g.fillStyle = near; g.fillRect(tx - (w2 >> 1), hz - 5 + i, w2, 1); });
    g.fillStyle = nearHi; g.fillRect(tx, hz - 5, 1, 2); g.fillStyle = trunk; g.fillRect(tx, hz + 2, 1, 2);
  }
  if (nk > 0.2 || dusky) for (let i = 0; i < 6; i++) { const q = (now / 2200 + i * 0.37) % 1; if (Math.sin(q * Math.PI) < 0.4) continue; px(10 + (i * 19) % (W - 20), hz - 1 - Math.floor(q * 5), '#e8ff8a'); }
}
function drawClock(now) {
  const pr = GAME.profile; if (!pr) return;
  const { P, ff, k } = dayPhaseInfo(pr), nk = nightK(pr), { W, H } = SKY, x0 = Math.round(VW / 2 - W / 2), y0 = 20;
  if (!(now - SKYC._at < SKY.repaint)) { SKYC._at = now; paintSky(SKYC.getContext('2d'), ff, nk, P, now); }   // (its clouds move a pixel every quarter second: no need to repaint it every frame)
  ctx.save(); ctx.imageSmoothingEnabled = false;
  // the frame: a dark outline, a gold bevel (light above, dark below), rivets at the corners
  ctx.fillStyle = '#1a0e06'; ctx.fillRect(x0 - 3, y0 - 3, W + 6, H + 6);
  ctx.fillStyle = '#e0a63a'; ctx.fillRect(x0 - 2, y0 - 2, W + 4, H + 4);
  ctx.fillStyle = '#fff2b8'; ctx.fillRect(x0 - 2, y0 - 2, W + 4, 1); ctx.fillRect(x0 - 2, y0 - 2, 1, H + 4);
  ctx.fillStyle = '#8a5210'; ctx.fillRect(x0 - 2, y0 + H + 1, W + 4, 1); ctx.fillRect(x0 + W + 1, y0 - 2, 1, H + 4);
  ctx.fillStyle = '#2a1408'; ctx.fillRect(x0 - 1, y0 - 1, W + 2, H + 2);
  ctx.drawImage(SKYC, x0, y0, W, H);
  for (const [rx, ry] of [[x0 - 3, y0 - 3], [x0 + W + 1, y0 - 3], [x0 - 3, y0 + H + 1], [x0 + W + 1, y0 + H + 1]]) { ctx.fillStyle = '#5a3208'; ctx.fillRect(rx, ry, 2, 2); ctx.fillStyle = '#fff2b8'; ctx.fillRect(rx, ry, 1, 1); }
  // the plaque hung from its foot: the time and the phase, with how far through it
  const pw = 72, px0 = Math.round(VW / 2 - pw / 2), py0 = y0 + H + 1;
  ctx.fillStyle = '#1a0e06'; ctx.fillRect(px0 - 1, py0 - 1, pw + 2, 14);
  ctx.fillStyle = '#e0a63a'; ctx.fillRect(px0, py0, pw, 12); ctx.fillStyle = '#fff2b8'; ctx.fillRect(px0, py0, pw, 1); ctx.fillStyle = '#8a5210'; ctx.fillRect(px0, py0 + 11, pw, 1);
  ctx.fillStyle = '#20121e'; ctx.fillRect(px0 + 2, py0 + 2, pw - 4, 8);
  text(clockText(pr), VW / 2 - 12, py0 + 6, '#fff6e0', 7.5);
  text(P.name, VW / 2 + 21, py0 + 6.2, P.col, 5.5);
  ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(px0 + 4, py0 + 9, pw - 8, 1);
  ctx.fillStyle = P.col; ctx.fillRect(px0 + 4, py0 + 9, Math.round((pw - 8) * Math.max(0, Math.min(1, k))), 1);
  ctx.restore();
  // the rent: owed (red) or coming up within 5 days
  const R = pr.rent;
  if (R && !R.owned && !R.paused && (R.owed || (R.due != null && R.due - (pr.day || 0) <= 5))) {
    const away = R.lordNext != null && typeof gameNow === 'function' ? Math.max(0, Math.ceil((R.lordNext - gameNow(pr)) / (DAY.len / 24) * 60)) : 0;
    const s = R.hunted ? `⚔ HUNTED · RENT ${RENT.gold} G${away ? ` · landlord back in ${away} min` : ''}` : R.owed && R.back != null ? `RENT DUE · mercenaries back in ${Math.max(0, R.back - (pr.day || 0))} d` : R.owed ? `RENT DUE · ${RENT.gold} G` : `rent in ${R.due - (pr.day || 0)} day${R.due - (pr.day || 0) === 1 ? '' : 's'}`;
    text(s, VW / 2, py0 + (nk > 0.5 ? 32 : 19), R.owed ? `rgba(255,${R.hunted ? 90 : 160},90,${0.75 + 0.25 * Math.sin(now / 250)})` : '#ffd8a0', 6);
  }
  // what night means
  if (nk > 0.5) {
    const ny = py0 + 20, nl = nightCalm(pr) ? `☾ NIGHT · calm until Lv ${NIGHT_CALM.lv}` : `☾ NIGHT · foes ×${(1 + NIGHT.dmg).toFixed(1)} · spawns ×${NIGHT.spawn} · loot ×${NIGHT.drops}`, nw = Math.round(textW(nl, 5.5) + 14);
    ctx.save(); ctx.globalAlpha = Math.min(1, (nk - 0.5) * 4);
    ctx.fillStyle = '#0a0820'; ctx.fillRect(Math.round(VW / 2 - nw / 2) - 1, ny - 6, nw + 2, 12);
    ctx.fillStyle = '#5a6ab8'; ctx.fillRect(Math.round(VW / 2 - nw / 2), ny - 5, nw, 10); ctx.fillStyle = '#141a40'; ctx.fillRect(Math.round(VW / 2 - nw / 2) + 1, ny - 4, nw - 2, 8);
    text(nl, VW / 2, ny, '#c8d4ff', 5.5);
    ctx.restore();
  }
}
const rgbaOfClock = (col, a) => { const c = cssRgba(col); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };

;
// ==== js/events.js ====
'use strict';
// Things happening in the Wilds, so no two trips feel the same.
//  · Rare monsters: about 1 in 20 is SHINY (gold, drops a card for sure, triple gold), about 1 in 25 a GIANT
//    (bigger, 2.5× HP, triple EXP).
//  · Zone events, one every 1–2½ minutes while you are out in the Wilds (each announced with a banner, tracked on the
//    HUD under the clock):
//      MONSTER HORDE   a pack of one kind pours in nearby; clear it for a reward pile
//      TREASURE RUNNER a golden creature that flees — catch it before it escapes (40 s) for a fortune
//      WANDERING ELITE a much stronger roamer with a red aura; drops gear like a mini boss
//      METEOR SHOWER   marked spots get hit for 20 s (anyone standing there is hurt); impacts leave loot
//      HEALING SPRING  a glowing pool appears for 45 s: stand in it to heal and hit harder

const EVT = { gapMin: 60000, gapMax: 150000 };
const EVENT_KINDS = [
  [1.2, 'horde', 'MONSTER HORDE', 'A pack pours in — clear it for a reward'],
  [1.0, 'runner', 'TREASURE RUNNER', 'A golden creature flees with a fortune — catch it!'],
  [1.0, 'elite', 'WANDERING ELITE', 'Something strong is roaming nearby'],
  [0.8, 'meteor', 'METEOR SHOWER', 'Stars are falling — keep off the marks, pick up what they leave'],
  [0.8, 'spring', 'HEALING SPRING', 'A spring wells up nearby — stand in it to heal and grow stronger'],
];

// a fresh monster rolls for a rare variant (called by spawnMonster)
function rollVariant(m) {
  const r = Math.random();
  if (r < 0.05) { m.shiny = true; m.maxHp = m.hp = Math.round(m.maxHp * 1.5); }
  else if (r < 0.09) { m.giant = true; m.scale = (m.scale || 1) * 1.45; m.maxHp = m.hp = Math.round(m.maxHp * 2.5); m.atk *= 1.3; m.heavy = true; }
}
const VARIANT_FILTER = { shiny: 'sepia(0.8) saturate(3) hue-rotate(-12deg) brightness(1.25) drop-shadow(0 0 2px #ffd23f)', elite: 'drop-shadow(0 0 2px #ff3a3a) drop-shadow(0 0 4px #ff3a3a)' };

function wildsHere(w) { const p = w.player; return w.overworld && !w.interior && !inTown(p.x) && regionAt(p.x) && regionAt(p.x).zone >= 0; }
// an open spot near the hero, out of sight but not far
// room for the spring: not on a bridge or against a river
const spotClear = (x, y) => { const tx = x / T, ty = y / T, P = SPRING; return !inRiverAt(x, y) && !inRiverAt(x - P.river, y) && !inRiverAt(x + P.river, y) && !WILDS.bridges.some(b => b && tx >= b.x0 - P.bridge && tx <= b.x1 + P.bridge && ty >= b.y - P.bridge && ty <= b.y + bridgeRows(b) + P.bridge); };
function eventSpot(w, dmin, dmax) {
  const p = w.player;
  for (let k = 0; k < 60; k++) {
    const a = Math.random() * Math.PI * 2, d = rand(dmin, dmax), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * 0.7;
    if (mapReach(w.map, x, y) && !w.blocked(x, y) && !w.blocked(x, y - 12) && !inTown(x) && spotClear(x, y) && SPRING.room.every(([dx, dy]) => !w.blocked(x + dx, y + dy))) return { x, y };
  }
  return null;
}
// the zone's monsters (an event remembers the area it started in, so walking into town mid-event is fine)
function zoneMobs(w, R = (w.event && w.event.R) || regionAt(w.player.x)) { const Z = ZONES[R.zone]; return { R, Z, pool: Z.mobs.concat(Z.mobs2 || []).filter(id => D.monsters[id]), rank: areaRank(R) }; }

function updateZoneEvents(game, w, dt) {
  if (!w.overworld || w.interior) return;
  const E = w.event;
  if (E) { tickEvent(game, w, E, dt); return; }
  w.eventT = (w.eventT == null ? rand(30000, 60000) : w.eventT) - dt;
  if (w.eventT > 0 || !wildsHere(w)) return;
  w.eventT = rand(EVT.gapMin, EVT.gapMax);
  let r = Math.random() * EVENT_KINDS.reduce((t, k) => t + k[0], 0), K = EVENT_KINDS[0];
  for (const k of EVENT_KINDS) { r -= k[0]; if (r <= 0) { K = k; break; } }
  startEvent(game, w, K);
}
// a spring beside the hero, on demand (the Developer panel)
function devSpring(game, w) {
  const p = w.player, at = devOpenSpot(w, p.x + 76, p.y + 20);
  w.event = { kind: 'spring', title: 'HEALING SPRING', t: 0, R: regionAt(p.x), x: at.x, y: at.y, dur: 45000, r: 34 };
}
function startEvent(game, w, K) {
  const { R, pool, rank } = zoneMobs(w, regionAt(w.player.x)), E = { kind: K[1], title: K[2], t: 0, R };
  const spot = eventSpot(w, 160, 260); if (!spot) return;
  E.x = spot.x; E.y = spot.y;
  if (E.kind === 'horde') {
    const sp = pick(pool); E.left = 0; E.ids = [];
    for (let i = 0; i < 12; i++) { const s = eventSpot(w, 140, 280); if (!s) continue; const m = makeMonster(sp, rank, s.x, s.y);
      Object.assign(m, { region: R.zone, area: R.key, home: { x: s.x, y: s.y }, horde: true }); w.actors.push(m); E.left++; w.rings.push({ x: s.x, y: s.y, r: 14, t: -i * 50, col: '#ff8a5a' }); }
    E.sub = `${E.left} ${SPECIES[sp].name} — clear them all`;
  } else if (E.kind === 'runner') {
    const fast = pool.slice().sort((a, b) => SPECIES[b].spd - SPECIES[a].spd)[0];
    const m = makeMonster(fast, rank, spot.x, spot.y);
    Object.assign(m, { region: R.zone, area: R.key, home: { ...spot }, runner: true, shiny: true, scale: (m.scale || 1) * 1.15 });
    m.maxHp = m.hp = Math.round(m.maxHp * 3); w.actors.push(m); E.mon = m; E.dur = 40000;
  } else if (E.kind === 'elite') {
    const sp = pool.slice().sort((a, b) => SPECIES[b].hp - SPECIES[a].hp)[Math.floor(Math.random() * 3)] || pick(pool);
    const m = makeMonster(sp, Math.min(9, rank + 2), spot.x, spot.y);
    Object.assign(m, { region: R.zone, area: R.key, home: { ...spot }, eliteEvt: true, scale: (m.scale || 1) * 1.35, heavy: true });
    m.maxHp = m.hp = Math.round(m.maxHp * 4); m.atk *= 1.4; w.actors.push(m); E.mon = m;
  } else if (E.kind === 'meteor') { E.dur = 20000; E.next = 600; E.marks = []; }
  else if (E.kind === 'spring') { E.dur = 45000; E.r = 34; }
  w.event = E;
  game.banner = { kind: 'event', title: `✦ ${E.title} ✦`, sub: E.sub || K[3], t: 0, dur: 3200 };
  w.shake = Math.max(w.shake || 0, 3);
}
function endEvent(game, w, E, msg, col) { w.event = null; if (msg) game.toast(msg, col || '#ffe9a8'); }
function tickEvent(game, w, E, dt) {
  E.t += dt;
  const p = w.player;
  if (E.kind === 'horde') {
    if (E.left <= 0) {   // cleared: a reward pile where the last one fell
      const at = E.lastAt || p, { rank } = zoneMobs(w);
      w.drops.push({ kind: 'card', item: makeCard(pick(zoneMobs(w).pool), rareGate(Math.min(9, rank + 1))), x: at.x - 10, y: at.y });
      w.drops.push({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), rareGate(Math.min(9, rank + 1)), game.profile.cls), x: at.x + 10, y: at.y });
      w.drops.push({ kind: 'goods', item: makeGoods(rank), x: at.x, y: at.y + 8 });
      game.gainExp(killExp(rank) * 8);
      endEvent(game, w, E, 'HORDE CLEARED! A reward pile drops', '#ffd23f'); return;
    }
    if (Math.hypot(E.x - p.x, E.y - p.y) > 1600) endEvent(game, w, E, 'The horde scatters…', '#c9c1a8');
  } else if (E.kind === 'runner') {
    const m = E.mon;
    if (!m || m.dead || m.remove) { if (m && m.dead) {} endEvent(game, w, E); return; }
    const dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy) || 1;
    if (d < 260 && m.state !== 'air' && m.state !== 'hurt') { m.vx = dx / d * 120; m.vy = dy / d * 120; m.dir = dirTo(dx, dy); }   // it flees
    if (Math.random() < 0.04) w.particles.push({ x: m.x + rand(-6, 6), y: m.y - 10, vx: 0, vy: -20, t: 0, life: 500, col: '#ffd23f' });
    if (E.t > E.dur) { m.remove = true; endEvent(game, w, E, 'The treasure runner got away…', '#c9c1a8'); }
  } else if (E.kind === 'elite') {
    const m = E.mon;
    if (!m || m.dead || m.remove) { endEvent(game, w, E); return; }
    if (Math.hypot(m.x - p.x, m.y - p.y) > 2000) { m.remove = true; endEvent(game, w, E); }
  } else if (E.kind === 'meteor') {
    E.next -= dt;
    if (E.next <= 0 && E.t < E.dur) {
      E.next = rand(500, 900);
      const s = eventSpot(w, 20, 230); if (s) E.marks.push({ x: s.x, y: s.y, t: 0 });
    }
    for (const mk of E.marks) {
      mk.t += dt;
      if (!mk.hit && mk.t > 1200) {   // impact: hurts everyone standing on the mark, leaves something behind
        mk.hit = true;
        w.fx.push(fxAt(FX.METEOR, mk.x, mk.y, 1.1)); w.fx.push(fxAt(FX.EXPLODE + 2, mk.x, mk.y, 1.2, { delay: 120 }));
        w.rings.push({ x: mk.x, y: mk.y, r: 34, t: 0, col: '#ff9a3a' }); w.shake = Math.max(w.shake || 0, 4);
        for (const a of w.actors) if ((a.kind === 'monster' || a === p) && !a.dead && !a.ally && Math.hypot(a.x - mk.x, (a.y - mk.y) * 1.3) < 30) {
          const dmg = Math.round(a.maxHp * (a === p ? 0.12 : 0.25)); a.hp = Math.max(a === p ? 1 : 0, a.hp - dmg); floatText(w, a.x, a.y - 36, String(dmg), '#ff9a3a', 9);
          if (a.hp <= 0 && a.kind === 'monster') { a.hp = 0; a.dying = true; }
        }
        const r = Math.random();
        if (r < 0.3) w.drops.push({ kind: 'goods', item: makeGoods(zoneMobs(w).rank), x: mk.x, y: mk.y });
        else if (r < 0.4) w.drops.push({ kind: 'coin', item: { tier: 9 }, x: mk.x, y: mk.y });
      }
    }
    E.marks = E.marks.filter(mk => mk.t < 1800);
    if (E.t > E.dur && !E.marks.length) endEvent(game, w, E, 'The meteor shower passes', '#ffe9a8');
  } else if (E.kind === 'spring') {
    if (Math.hypot(p.x - E.x, (p.y - E.y) * 1.4) < E.r && !p.dead) {
      p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.03 * dt / 1000); if (p.maxMp) p.mp = Math.min(p.maxMp, p.mp + p.maxMp * 0.03 * dt / 1000);
      p.buffAtk = Math.max(p.buffAtk || 0, 1500);
      if (Math.random() < 0.15) w.particles.push({ x: p.x + rand(-8, 8), y: p.y - rand(0, 20), vx: 0, vy: -30, t: 0, life: 600, col: '#8fffd0' });
    }
    if (E.t > E.dur) endEvent(game, w, E, 'The spring sinks back into the earth', '#9fd8ff');
  }
}
// a kill: event bookkeeping and rare-variant loot (called from onMonsterKill)
function eventKill(game, w, m) {
  const E = w.event;
  if (m.horde && E && E.kind === 'horde') { E.left--; E.lastAt = { x: m.x, y: m.y }; E.sub = `${Math.max(0, E.left)} left`; }
  if (m.shiny) {
    w.drops.push({ kind: 'card', item: makeCard(m.sp, rareGate(Math.min(9, m.tier + (m.runner ? 2 : 0)))), x: m.x, y: m.y });
    gainGold(game, w, m, m.runner ? 12 : 3);
    if (m.runner) { w.drops.push({ kind: 'coin', item: { tier: 9 }, x: m.x + 8, y: m.y }); w.drops.push({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), rareGate(Math.min(9, m.tier + 1)), game.profile.cls), x: m.x - 8, y: m.y });
      game.toast('TREASURE RUNNER CAUGHT! A fortune spills out', '#ffd23f'); }
  }
  if (m.giant) game.gainExp(killExp(m.tier) * 2);
  if (m.eliteEvt) { miniBossLoot(game, w, m); game.toast('The wandering elite falls!', '#ffd23f'); }
}
// the healing spring: a real little pond, drawn pixel by pixel once and kept. A ring of stones, shallow water at its edge,
// deep water and a bright well at its heart, lily pads, all in the art. Over it,
// green crosses rising. It wells up out of the ground as the event starts and sinks back as it ends.
const SPRING = { w: 120, h: 62, cy: 30, rx: 40, ry: 16, light: { h: 190, lean: 0.22, step: 3, top: 5, alpha: 0.27, col: [255, 246, 205], moon: [118, 166, 255], shafts: [[-20, 3, 22, 1], [6, -3, 28, 1.15], [28, 4, 15, 0.8]], motes: 10 }, shapes: [[0, 0, 50, 21], [-16, 4, 30, 15], [18, -3, 28, 14]], lily: 'assets/spring_lily.png', lw: 18, lh: 14, pads: [[-34, 7, 0], [-20, 11, 1], [22, -11, 2]], crosses: 12, river: 70, bridge: 7, room: [[46, 0], [-46, 0], [24, 14], [-24, 14], [24, -14], [-24, -14]] };
// the pond itself is the game's own: Zenonia 2's bright water that every river and lake uses (waterRef, world.js), with the
// zone's wet edge and foam line, in square pixels. The light at its heart and the lily pads are sprites on top.
const springArt = (() => { const cache = {}; return z => {
  if (cache[z]) return cache[z];
  const P = SPRING, W = waterRef(); if (!W) return null;
  const c = document.createElement('canvas'); c.width = P.w; c.height = P.h; const g = c.getContext('2d'), rim = (ZONE_THEMES[z] || ZONE_THEMES[0]).waterRim, pat = g.createPattern(W.tile, 'repeat');
  const cx = P.w / 2, inside = (x, y, d) => P.shapes.some(([sx, sy, rx, ry]) => ((x + 0.5 - cx - sx) / (rx + d)) ** 2 + ((y + 0.5 - P.cy - sy) / (ry + d)) ** 2 <= 1);
  for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) {
    if (!inside(x, y, 2)) continue;
    if (!inside(x, y, 0)) { g.fillStyle = rim[0]; g.fillRect(x, y, 1, 1); continue; }
    g.fillStyle = pat; g.fillRect(x, y, 1, 1);
    if (!inside(x, y, -1.5)) { g.fillStyle = rim[1]; g.fillRect(x, y, 1, 1); }
  }
  return (cache[z] = c);
}; })();
function drawSpringPond(E, now) {
  const P = SPRING, im = springArt(E.R && E.R.zone >= 0 ? E.R.zone : 0), lily = img(P.lily), k = Math.min(1, E.t / 600, (E.dur - E.t) / 800), sc = 0.72 + 0.28 * k, W = P.w * sc, H = P.h * sc, sm = ctx.imageSmoothingEnabled, x = Math.round(E.x), y = Math.round(E.y);
  ctx.save(); ctx.globalAlpha = k; ctx.imageSmoothingEnabled = false; if (im) ctx.drawImage(im, Math.round(x - W / 2), Math.round(y - P.cy * sc), W, H);
  if (lily && lily.complete && lily.naturalWidth) for (const [dx, dy, i] of P.pads) ctx.drawImage(lily, i * P.lw, 0, P.lw, P.lh, Math.round(x + dx * sc - P.lw / 2), Math.round(y + dy * sc - P.lh / 2), P.lw, P.lh);
  ctx.imageSmoothingEnabled = sm;
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < P.crosses; i++) { const q = ((now / 1700) + i / P.crosses) % 1, px = Math.round(x + Math.sin(i * 2.3) * P.rx * 0.7), py = Math.round(y + Math.cos(i * 1.7) * P.ry * 0.5 - q * 46); ctx.globalAlpha = k * Math.sin(q * Math.PI); ctx.fillStyle = i % 3 ? '#8fffc0' : '#ffffff'; ctx.fillRect(px - 2, py, 5, 1); ctx.fillRect(px, py - 2, 1, 5); }
  ctx.restore();
}
// light falling on the spring from above: slanted shafts in stepped bands, widening as they come down and dissolving on the water,
// a pool of light where they land, and motes drifting down through them. Drawn over the night's tint, so the spring glows in the dark.
function drawSpringLight(E, now) {
  const L = SPRING.light, k = Math.min(1, E.t / 900, (E.dur - E.t) / 800), x = Math.round(E.x), y = Math.round(E.y); if (k <= 0) return;
  const n = nightK(GAME.profile), col = L.col.map((c, i) => Math.round(c + (L.moon[i] - c) * n)).join(), beam = 1 - 0.3 * n;   // sunlight by day, a thin blue moonbeam by night, when the pond itself glows
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const pool = ctx.createRadialGradient(x, y, 2, x, y, SPRING.rx * 1.1); pool.addColorStop(0, `rgba(${col},${(0.34 + 0.16 * n) * k})`); pool.addColorStop(1, `rgba(${col},0)`);
  ctx.fillStyle = pool; ctx.beginPath(); ctx.ellipse(x, y, SPRING.rx * 1.1, SPRING.ry * 1.25, 0, 0, Math.PI * 2); ctx.fill();
  L.shafts.forEach(([dx, dy, wide, power], i) => {
    const shimmer = 0.8 + 0.2 * Math.sin(now / 800 + i * 2.1);
    for (let s = 0; s < L.h; s += L.step) {
      const t = s / L.h, up = L.h - s, half = Math.round((L.top + wide * t * (1 - 0.4 * n)) / 2) * 2, a = L.alpha * beam * power * shimmer * k * Math.min(1, t * 2.4) * Math.min(1, (1 - t) * 5);
      ctx.fillStyle = `rgba(${col},${a.toFixed(3)})`; ctx.fillRect(Math.round(x + dx + up * L.lean - half / 2), y + dy - up, half, L.step);
    }
  });
  for (let i = 0; i < L.motes; i++) { const q = (now / 2600 + i / L.motes) % 1, up = (1 - q) * L.h * 0.8, [dx, dy] = L.shafts[i % L.shafts.length]; ctx.globalAlpha = k * Math.sin(q * Math.PI) * 0.9; ctx.fillStyle = n > 0.5 ? '#bcd8ff' : '#fffbe0'; ctx.fillRect(Math.round(x + dx + up * L.lean + Math.sin(i * 3.3 + now / 700) * 8), Math.round(y + dy - up), 2, 2); }
  ctx.restore();
}
// ground marks: the spring's pool, meteor warnings (drawn with the ground, under everyone)
function drawZoneEvents(w, now) {
  const E = w.event; if (!E) return;
  if (E.kind === 'spring') {
    drawSpringPond(E, now); (w.lateDraw = w.lateDraw || []).push(() => drawSpringLight(E, now));
  }
  if (E.kind === 'meteor') for (const mk of E.marks) {
    if (mk.hit) continue;
    const k = mk.t / 1200;
    ctx.save(); ctx.strokeStyle = `rgba(255,90,40,${0.4 + 0.5 * k})`; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]); ctx.lineDashOffset = -now / 30;
    ctx.beginPath(); ctx.ellipse(mk.x, mk.y, 30, 12, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = `rgba(255,90,40,${0.25 * k})`; ctx.beginPath(); ctx.ellipse(mk.x, mk.y, 30 * k, 12 * k, 0, 0, Math.PI * 2); ctx.fill();
    // the meteor itself, falling in from the top right
    const fy = mk.y - 220 * (1 - k), fx = mk.x + 120 * (1 - k);
    ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(fx, fy, fx + 30, fy - 50); g.addColorStop(0, 'rgba(255,230,160,0.9)'); g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.strokeStyle = g; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + 30, fy - 50); ctx.stroke();
    ctx.fillStyle = '#fff4d0'; ctx.beginPath(); ctx.arc(fx, fy, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}
// the HUD line under the clock while an event runs
function drawZoneEventHud(game, now) {
  const w = game.world, E = w && w.event; if (!E || w.interior) return;
  let line = E.title;
  if (E.kind === 'horde') line += ` · ${Math.max(0, E.left)} left`;
  if (E.kind === 'runner' || E.kind === 'meteor' || E.kind === 'spring') line += ` · ${Math.max(0, Math.ceil(((E.dur || 0) - E.t) / 1000))}s`;
  const y = isNight(game.profile) ? 82 : 70, wd = textW(line, 6.5) + 16;
  ctx.save(); ctx.fillStyle = 'rgba(30,8,8,0.7)'; rrect(ctx, VW / 2 - wd / 2, y - 6, wd, 12, 5); ctx.fill();
  ctx.strokeStyle = `rgba(255,180,90,${0.6 + 0.3 * Math.sin(now / 250)})`; ctx.lineWidth = 0.8; rrect(ctx, VW / 2 - wd / 2 + 0.4, y - 5.6, wd - 0.8, 11.2, 5); ctx.stroke(); ctx.restore();
  text(line, VW / 2, y, '#ffd8a0', 6.5);
}
// SKULL TOTEMS (object 285): the ground around one is cursed. While the hero stands on it their DEF counts for 20% less.
const TOTEM = { bank: '285', reach: 120, def: 0.8, col: '#b070ff' };
const totemsOf = w => w.totems || (w.totems = (w.objects || []).filter(o => o.bank === TOTEM.bank));
const totemDef = a => (a.totemCurse ? TOTEM.def : 1);
function totemTick(w) {
  const p = w.player; if (!p) return;
  const at = totemsOf(w).find(o => Math.hypot(o.x - p.x, (o.y - p.y) * 1.3) < TOTEM.reach), on = !!at;
  if (on && !p.totemCurse) floatText(w, p.x, p.y - 46, 'CURSED GROUND · DEF -20%', TOTEM.col, 8);
  p.totemCurse = on;
  if (at && !p.dead) totemPack(w, at);
}
// THE TOTEM'S PACK: while you stand on its cursed ground, now and then a totem raises a pack of five (one kind, the area's rank)
// out of the earth around it, and they come straight for you. One pack per totem at a time, and it rests a while after.
const TOTEM_PACK = { n: 5, check: 3000, chance: 0.3, rest: 45000, r: [36, 70] };
function totemPack(w, o) {
  const now = performance.now(); if ((o.packCheck || 0) > now) return; o.packCheck = now + TOTEM_PACK.check;
  if ((o.packRest || 0) > now || (o.pack && o.pack.some(m => !m.dead && !m.remove)) || Math.random() >= TOTEM_PACK.chance) return;
  const R = regionAt(o.x); if (!R || R.zone < 0) return;
  const { pool, rank } = zoneMobs(w, R); if (!pool.length) return;
  const sp = pick(pool), out = [];
  for (let i = 0; i < TOTEM_PACK.n; i++) {
    const an = i / TOTEM_PACK.n * Math.PI * 2 + Math.random() * 0.6, d = rand(...TOTEM_PACK.r), s = findOpen(w, o.x + Math.cos(an) * d, o.y + Math.sin(an) * d * 0.7);
    const m = makeMonster(sp, rank, s.x, s.y); Object.assign(m, { region: R.zone, area: R.key, home: { x: s.x, y: s.y }, aggro: true, totemPack: true });
    w.actors.push(m); out.push(m); w.rings.push({ x: s.x, y: s.y, r: 14, t: -i * 70, col: TOTEM.col });
  }
  o.pack = out; o.packRest = now + TOTEM_PACK.rest;
  floatText(w, o.x, o.y - 50, 'THE TOTEM STIRS — A PACK RISES', TOTEM.col, 8);
}
function drawTotems(w, now) {
  const p = w.player, cam = w.cam, vw = VW / (w.zoom || ZOOM); if (!p || !cam) return;
  for (const o of totemsOf(w)) {
    if (o.x < cam.x - 90 || o.x > cam.x + vw + 90) continue;
    const lit = p.totemCurse && Math.hypot(o.x - p.x, (o.y - p.y) * 1.3) < TOTEM.reach, R = TOTEM.reach;
    ctx.save(); ctx.globalAlpha = lit ? 0.55 + 0.2 * Math.sin(now / 200) : 0.22; ctx.strokeStyle = TOTEM.col; ctx.lineWidth = lit ? 1.5 : 1; ctx.setLineDash([5, 4]); ctx.lineDashOffset = -now / 90;
    ctx.beginPath(); ctx.ellipse(o.x, o.bottom - 2, R, R / 1.3, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = lit ? 0.14 : 0.05; ctx.fillStyle = TOTEM.col; ctx.fill(); ctx.restore();
  }
}

;
// ==== js/dining.js ====
'use strict';
// MEAL TIME: its own screen for eating (B, or click the hunger bar), so it is plain what you are about to eat.
//  · left: a big hunger gauge with a ghost of where the selected food takes it, and the two buff slots (MEAL and
//    SNACK) with what is running and how long is left — marked when the selected food would replace it
//  · right: every food on its own plate card (big icon, name, ×count, MEAL / SNACK / FOOD tag, +hunger)
//  · bottom: the selected food's effect as chips (+30% ATK, +15% max HP…), its duration, and an EAT button
// Enter / click a selected plate / EAT: eat · arrows: choose · Esc / B: close

const DINE = { x: 196, y: 58, cols: 5, rows: 2, cw: 82, ch: 74, gap: 4, eat: { x: 516, y: 300, w: 96, h: 20 } };
function diningMenu() { return { type: 'dining', cur: 0, scroll: 0, t: 0 }; }
const dineKind = id => { const F = MEAL_FX[id]; return F ? F.slot : ITEMS[id].kind === 'crop' ? 'crop' : 'food'; };
const DINE_TAG = { meal: ['MEAL', '#ffc040'], snack: ['SNACK', '#8affb0'], crop: ['CROP', '#c8e8a0'], food: ['FOOD', '#e8d8b0'] };
function updateDining(game, m, dt) {
  m.t += dt;
  const list = foodList(game.profile), D2 = DINE;
  if (hit(...KEYS_BACK, 'KeyB')) { game.closeMenu(); return; }
  let mouseEat = false;
  for (let i = 0; i < D2.cols * D2.rows; i++) {
    const idx = m.scroll * D2.cols + i; if (idx >= list.length) break;
    const x = D2.x + (i % D2.cols) * (D2.cw + D2.gap), y = D2.y + Math.floor(i / D2.cols) * (D2.ch + D2.gap);
    if (clicked(x, y, D2.cw, D2.ch)) { mouseEat = m.cur === idx; m.cur = idx; }
  }
  const k = gridNav(m, list.length, D2.cols); keepVisible(m, D2.cols, D2.rows);
  const e = list[m.cur];
  if (e && (k.ok || mouseEat || clicked(D2.eat.x, D2.eat.y, D2.eat.w, D2.eat.h))) {
    if (useHomeItem(game, e.it.home)) { m.ate = { t: 0, id: e.it.home }; const n = foodList(game.profile).length; m.cur = Math.min(m.cur, Math.max(0, n - 1)); }
  }
  if (m.ate) { m.ate.t += dt; if (m.ate.t > 900) m.ate = null; }
}
function drawDining(game, m, now) {
  const pr = game.profile, list = foodList(pr), D2 = DINE, e = list[m.cur], sel = e && e.it.home;
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,4,0.72)'; ctx.fillRect(0, 0, VW, VH);
  // the table: warm wood with a cloth runner
  const tg = ctx.createLinearGradient(0, 30, 0, 340); tg.addColorStop(0, '#5a3a20'); tg.addColorStop(1, '#3a2412');
  ctx.fillStyle = tg; rrect(ctx, 10, 30, VW - 20, 318, 10); ctx.fill();
  ctx.strokeStyle = '#c89a4a'; ctx.lineWidth = 1.5; rrect(ctx, 10.75, 30.75, VW - 21.5, 316.5, 10); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1; for (let y = 44; y < 340; y += 14) { ctx.beginPath(); ctx.moveTo(14, y); ctx.lineTo(VW - 14, y + Math.sin(y) * 2); ctx.stroke(); }   // grain
  ctx.fillStyle = 'rgba(180,40,40,0.35)'; ctx.fillRect(186, 34, 436, 310);   // the runner
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; for (let x = 190; x < 618; x += 12) ctx.fillRect(x, 34, 6, 310);
  goldTitle('MEAL TIME', VW / 2, 18, 15, now);
  // ---- left: the hunger gauge
  const hu = pr.hunger ?? 80, add = sel ? ITEMS[sel].hunger || 0 : 0, after = Math.min(100, hu + add), hs = hungerState(hu);
  const lx = 22, ly = 46, lw = 158;
  ctx.fillStyle = 'rgba(16,8,4,0.8)'; rrect(ctx, lx, ly, lw, 74, 6); ctx.fill(); ctx.strokeStyle = 'rgba(200,154,74,0.6)'; ctx.lineWidth = 1; rrect(ctx, lx + 0.5, ly + 0.5, lw - 1, 73, 6); ctx.stroke();
  iconCentered('items', homeIcon(11), lx + 14, ly + 14, 14);
  text('HUNGER', lx + 26, ly + 14, '#e8d8b0', 8, 'left');
  const stCol = { starving: '#ff6a5a', hungry: '#ff9a5a', ok: '#ffd27a', full: '#8fffb0' }[hs];
  text(hs.toUpperCase(), lx + lw - 10, ly + 14, stCol, 7.5, 'right');
  const bx = lx + 10, by = ly + 28, bw = lw - 20, bh = 12;
  ctx.fillStyle = '#05030a'; rrect(ctx, bx, by, bw, bh, 5); ctx.fill();
  if (after > hu) { ctx.fillStyle = `rgba(143,255,176,${0.45 + 0.25 * Math.sin(now / 200)})`; rrect(ctx, bx, by, bw * after / 100, bh, 5); ctx.fill(); }   // the ghost: where this food takes you
  const hg = ctx.createLinearGradient(bx, 0, bx + bw, 0); hg.addColorStop(0, '#ff6a3a'); hg.addColorStop(0.35, '#ffd27a'); hg.addColorStop(1, '#8fffb0');
  ctx.fillStyle = hg; rrect(ctx, bx, by, Math.max(4, bw * hu / 100), bh, 5); ctx.fill();
  for (const v of [HUNGER.hungry, HUNGER.full]) { ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(bx + bw * v / 100, by - 2, 1, bh + 4); }
  text(`${Math.round(hu)}${after > hu ? `  →  ${Math.round(after)}` : ''} / 100`, lx + lw / 2, by + bh + 10, after > hu ? '#bfffd0' : '#e8d8b0', 7.5);
  if (sel && hu >= 100 && !MEAL_FX[sel]) text('You are full', lx + lw / 2, by + bh + 22, '#ff9a8a', 7);
  // ---- left: the two buff slots
  for (const [i, slot] of [[0, 'meal'], [1, 'snack']]) {
    const y = 128 + i * 62, cur = pr[slot] && pr[slot].ms > 0 && MEAL_FX[pr[slot].id] ? pr[slot] : null, F = cur && MEAL_FX[cur.id];
    const willReplace = sel && MEAL_FX[sel] && MEAL_FX[sel].slot === slot, [tag, tc] = DINE_TAG[slot];
    ctx.fillStyle = 'rgba(16,8,4,0.8)'; rrect(ctx, lx, y, lw, 56, 6); ctx.fill();
    ctx.strokeStyle = willReplace ? `rgba(255,${cur ? 140 : 220},90,${0.7 + 0.3 * Math.sin(now / 180)})` : 'rgba(200,154,74,0.5)'; ctx.lineWidth = willReplace ? 1.5 : 1; rrect(ctx, lx + 0.5, y + 0.5, lw - 1, 55, 6); ctx.stroke();
    text(`${tag} BUFF`, lx + 10, y + 10, tc, 7, 'left');
    if (cur) {
      iconCentered('items', itemIcon(cur.id), lx + 18, y + 31, 18);
      text(F.name, lx + 32, y + 25, '#fff6e0', 8, 'left');
      text(mmss(cur.ms) + ' left', lx + 32, y + 36, '#c8b890', 6.5, 'left');
      ctx.fillStyle = '#05030a'; ctx.fillRect(lx + 32, y + 43, lw - 44, 2.5); ctx.fillStyle = tc; ctx.fillRect(lx + 32, y + 43, (lw - 44) * Math.min(1, cur.ms / F.dur), 2.5);
    } else text('— empty —', lx + lw / 2, y + 30, '#8a7a60', 7.5);
    if (willReplace) text(cur ? '⟳ will be replaced' : '✚ will fill this slot', lx + lw - 10, y + 10, cur ? '#ffb08a' : '#bfffd0', 6, 'right');
  }
  // ---- right: the plates
  for (let i = 0; i < D2.cols * D2.rows; i++) {
    const idx = m.scroll * D2.cols + i, x = D2.x + (i % D2.cols) * (D2.cw + D2.gap), y = D2.y + Math.floor(i / D2.cols) * (D2.ch + D2.gap);
    if (idx >= list.length) { ctx.strokeStyle = 'rgba(255,230,180,0.12)'; ctx.setLineDash([3, 3]); rrect(ctx, x + 0.5, y + 0.5, D2.cw - 1, D2.ch - 1, 6); ctx.stroke(); ctx.setLineDash([]); continue; }
    const f = list[idx], id = f.it.home, kind = dineKind(id), [tag, tc] = DINE_TAG[kind], on = idx === m.cur;
    const lift = on ? -2 + Math.sin(now / 250) * 0.8 : 0;
    ctx.save(); ctx.translate(0, lift);
    ctx.fillStyle = on ? 'rgba(40,24,10,0.95)' : 'rgba(26,16,8,0.88)'; rrect(ctx, x, y, D2.cw, D2.ch, 6); ctx.fill();
    ctx.strokeStyle = on ? '#ffe08a' : 'rgba(200,154,74,0.45)'; ctx.lineWidth = on ? 1.6 : 1; rrect(ctx, x + 0.5, y + 0.5, D2.cw - 1, D2.ch - 1, 6); ctx.stroke();
    // the plate, with the food on it
    const px = x + D2.cw / 2, py = y + 30;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(px, py + 9, 26, 7, 0, 0, Math.PI * 2); ctx.fill();
    const pg = ctx.createRadialGradient(px - 6, py - 2, 2, px, py + 4, 26); pg.addColorStop(0, '#ffffff'); pg.addColorStop(0.7, '#e8e4dc'); pg.addColorStop(1, '#a8a098');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(px, py + 5, 24, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(120,110,100,0.6)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(px, py + 5, 17, 6, 0, 0, Math.PI * 2); ctx.stroke();
    if (on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,230,160,0.25)'; ctx.beginPath(); ctx.arc(px, py - 2, 16, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    iconCentered('items', itemIcon(id), px, py - 1, on ? 28 : 24);
    if (on && kind !== 'crop') for (let s = 0; s < 3; s++) { const k2 = ((now / 1200) + s / 3) % 1; ctx.strokeStyle = `rgba(255,255,255,${0.35 * Math.sin(k2 * Math.PI)})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px - 6 + s * 6, py - 12 - k2 * 12); ctx.quadraticCurveTo(px - 3 + s * 6, py - 16 - k2 * 12, px - 6 + s * 6, py - 20 - k2 * 12); ctx.stroke(); }   // steam
    // tag, name, count, hunger
    const tw2 = textW(tag, 6) + 10;   // the tag: a dark pill edged in the kind's colour, the word in that colour
    ctx.fillStyle = 'rgba(10,6,2,0.85)'; rrect(ctx, x + 4, y + 4, tw2, 11, 4); ctx.fill();
    ctx.strokeStyle = tc; ctx.lineWidth = 0.9; rrect(ctx, x + 4.45, y + 4.45, tw2 - 0.9, 10.1, 4); ctx.stroke();
    text(tag, x + 4 + tw2 / 2, y + 9.6, tc, 6);
    if (f.n > 1) text('×' + f.n, x + D2.cw - 6, y + 8.6, '#ffffff', 7, 'right');
    const nm = f.it.name, ns = textW(nm, 7) > D2.cw - 8 ? 6 : 7;
    text(nm, px, y + D2.ch - 18, on ? '#fff6e0' : '#e8d8b0', ns);
    text(`+${ITEMS[id].hunger || 0} hunger`, px, y + D2.ch - 8, '#9fe8b0', 6);
    ctx.restore();
  }
  if (!list.length) { text('Nothing to eat.', D2.x + 210, 110, '#e8d8b0', 10); text('Farm crops, cook meals in your kitchen, or buy bread in town.', D2.x + 210, 126, '#c8b890', 7.5); }
  const pages = Math.ceil(list.length / D2.cols) - D2.rows;
  if (pages > 0) { if (m.scroll > 0) text('▲', D2.x + 210, D2.y - 6, '#ffe08a', 7); if (m.scroll < pages) text('▼', D2.x + 210, D2.y + D2.rows * (D2.ch + D2.gap) - 1, '#ffe08a', 7); }
  // ---- bottom: what the selected food does
  const dy = 222, dx = D2.x, dw = 420;
  ctx.fillStyle = 'rgba(16,8,4,0.85)'; rrect(ctx, dx, dy, dw, 106, 6); ctx.fill(); ctx.strokeStyle = 'rgba(200,154,74,0.6)'; ctx.lineWidth = 1; rrect(ctx, dx + 0.5, dy + 0.5, dw - 1, 105, 6); ctx.stroke();
  if (e) {
    const id = sel, F = MEAL_FX[id], kind = dineKind(id), [tag, tc] = DINE_TAG[kind];
    iconCentered('items', itemIcon(id), dx + 22, dy + 22, 26);
    text(e.it.name, dx + 42, dy + 14, '#fff6e0', 10, 'left');
    text(F ? `${tag} · ${F.name} · ${Math.round(F.dur / 60000)} min` : `${tag} · fills you up, no buff`, dx + 42, dy + 27, tc, 7, 'left');
    text(`+${ITEMS[id].hunger || 0} hunger · heals ${F && F.slot === 'meal' ? 30 : 10}% HP`, dx + dw - 10, dy + 14, '#9fe8b0', 7, 'right');
    // the effect as chips
    const parts = F ? mealText(F).split(' · ') : [ITEMS[id].desc.split(' MEAL')[0].split(' SNACK')[0]];
    let cx = dx + 10, cy = dy + 44;
    for (const s of parts) {
      const w = textW(s, 7) + 14;
      if (cx + w > dx + dw - 10) { cx = dx + 10; cy += 16; }
      ctx.fillStyle = F ? 'rgba(60,40,10,0.9)' : 'rgba(40,30,20,0.9)'; rrect(ctx, cx, cy, w, 13, 5); ctx.fill();
      ctx.strokeStyle = F ? tc : 'rgba(200,180,140,0.5)'; ctx.lineWidth = 0.8; rrect(ctx, cx + 0.4, cy + 0.4, w - 0.8, 12.2, 5); ctx.stroke();
      text(s, cx + w / 2, cy + 6.6, '#fff2c8', 7);
      cx += w + 5;
    }
  } else text('Choose something to eat', dx + dw / 2, dy + 50, '#c8b890', 8);
  // the EAT button
  const B = D2.eat, ready = !!e && !(pr.hunger >= 100 && !MEAL_FX[sel]);
  ctx.fillStyle = ready ? '#3a8a3a' : '#4a4038'; rrect(ctx, B.x, B.y, B.w, B.h, 6); ctx.fill();
  ctx.strokeStyle = ready ? `rgba(190,255,190,${0.6 + 0.3 * Math.sin(now / 250)})` : 'rgba(160,150,130,0.5)'; ctx.lineWidth = 1.2; rrect(ctx, B.x + 0.6, B.y + 0.6, B.w - 1.2, B.h - 1.2, 6); ctx.stroke();
  text('EAT  [Enter]', B.x + B.w / 2, B.y + B.h / 2 + 0.5, ready ? '#ffffff' : '#9a9080', 8);
  // a bite: crumbs burst off the eaten plate
  if (m.ate) { const k2 = m.ate.t / 900; ctx.save(); ctx.globalAlpha = 1 - k2; text('Yum!', D2.x + 210, D2.y + 70 - k2 * 20, '#ffe08a', 14); ctx.restore(); }
  text('Arrows choose · Enter / click a selected plate: eat · Esc / B: close', VW / 2, 340, '#a89878', 6.5);
  ctx.restore();
}

;
// ==== js/pet.js ====
'use strict';
// THE DOG: a partner adopted with the Loyal Hound farm skill (Farm Board, one point). It follows you, fights with its
// own AI and casts the card you give it. Monsters fight it like they fight you; it has its own HP and hunger bars,
// and when it falls it stays down until you revive it with 20 food (PARTNER menu). It also sniffs out black holes.
//  · its FOOD BAG (PARTNER ▸ FOOD): food you put there keeps it alive — while the bag has food its HP never drops
//    below 1%, and every hit that would take it lower eats 1 food instead
//  · it earns XP from every monster that falls while it is out, and each of its levels makes it tougher and stronger
//    and gives a point for its own skills, which make it smarter:
//      OPENER     chance to open every new fight with its spell
//      FOCUS      casts its spell more often
//      FANGS      harder bites (+ATK)
//      THICK COAT more HP and less damage taken
//  · N opens the PARTNER menu: its level and skills, the card it casts and its food bag
//      TOUGH HIDE   takes less damage
//      LIGHT EATER  its hunger drains more slowly
//      QUICK MEND   it heals itself a little every second
//      HEALING LICK heals you when you are hurt and it is beside you (more, and more often, each level)
//      TRANSFORMATION  locked until you have used your Layer 100 times with it beside you; then, now and again in a
//                   fight, it TRANSFORMS into the character of the card it carries — with your stats and its own
//                   Layer, BEAST SOUL (an ember aura, paw motes, a howl that blasts foes) — for one in-game day,
//                   then rests for 12 in-game hours
// Saved on the profile as pr.pet = { lv, xp, pts, sk: { opener, focus, fangs, coat, hide, light, transform }, card,
//   bowl: { itemId: n }, layerUses, formT (ms of the form left), formCd (ms until it can transform again) }.

const DOG_SP = 'n100';
const PET_SKILLS = {
  opener: { name: 'Opener',     max: 5, desc: l => `${l * 18}% chance to open with its spell` },
  focus:  { name: 'Focus',      max: 5, desc: l => `casts ${l * 12}% more often` },
  fangs:  { name: 'Fangs',      max: 5, desc: l => `+${l * 12}% ATK` },
  coat:   { name: 'Thick Coat', max: 5, desc: l => `+${l * 15}% HP, −${l * 5}% damage` },
  hide:   { name: 'Tough Hide', max: 5, desc: l => `−${l * 6}% damage taken` },
  light:  { name: 'Light Eater', max: 5, desc: l => `hunger drains ${l * 15}% slower` },
  mend:   { name: 'Quick Mend', max: 5, desc: l => `heals itself ${petMendPct(l)}% HP every second` },
  heal:   { name: 'Healing Lick', max: 5, desc: l => `heals you ${petHealPct(l)}% HP every ${petHealSec(l)} s when you are hurt` },
  transform: { name: 'Transformation', max: 1, need: 100,
    desc: (l, P) => l ? 'turns into its card\'s character: your stats + Beast Soul layer · 1 day, 12 h rest'
      : `locked · use Layer ${PET_FORM.uses} times with it beside you (${Math.min(PET_FORM.uses, (P && P.layerUses) || 0)}/${PET_FORM.uses})` },
};
// the transformation: one in-game day (DAY.len) long, then 12 in-game hours to rest; in a fight there is a
// PET_FORM.chance each second that it happens
const PET_FORM = { uses: 100, chance: 0.05, dur: () => DAY.len, cd: () => DAY.len / 2, boost: 1.4, col: '#ff6a2a', glow: '255,110,50', mote: '#ffc07a' };
const PET_KEYS = Object.keys(PET_SKILLS);
// TWO PARTNERS: pr.pet (the hound) and pr.wolf (the Loyal Wolf, from the well quest, wellquest.js) are the same system
// and both walk with you. An actor says which it is in petKind; the wolf is the hound's sprite in winter colours, leaner
// and harder-biting.
// where each follows you, in steps of 22 px to your side (combat.js): the partner left, the hound right, the wolf and the drake further out
const PET_SLOT = { hero: -1.4, pet: 1.3, wolf: -3.4, drake: 2.9 }, PET_MAX = 3;
const PET_KINDS = ['pet', 'wolf', 'drake'], WOLF_FILTER = 'saturate(0.2) brightness(0.8) contrast(1.3) hue-rotate(190deg)';
const petWord = k => k === 'wolf' ? 'wolf' : k === 'drake' ? 'dog' : 'hound';
// EVOLUTION: the hound and wolf grow up with their level, stronger and bigger, with a glow in the world. (The golden dog has its own stages.)
const PET_EVO = [{ lv: 0, name: 'Loyal', mul: 1, scale: 1, glow: '' }, { lv: 30, name: 'Great', mul: 1.25, scale: 1.15, glow: 'drop-shadow(0 0 2px rgba(255,214,120,0.9))' }, { lv: 60, name: 'Dire', mul: 1.6, scale: 1.3, glow: 'drop-shadow(0 0 3px rgba(255,120,60,0.95))' }];
const petEvo = P => P.kind === 'drake' ? PET_EVO[0] : PET_EVO.reduce((e, s) => (P.lv >= s.lv ? s : e), PET_EVO[0]);
// THE GOLDEN DOG (pr.drake, its old name, kept for saves): a third partner that starts as an Old Bone at Season tier 5 (season.js). Rare crops bring it, not time:
// each adds to P.grown, three of them call a dog to the bone, and it grows through two more stages. What it eats shapes it (P.diet):
// ice crops more HP, fire crops more ATK, lightning and wind crops faster casting.
const DOG_GOLD = 'sepia(0.55) saturate(2) hue-rotate(-10deg) brightness(1.12)';   // the hound's own sprite, in gold
const DRAKE = { stages: [{ name: 'Old Bone', need: 0 }, { name: 'Pup', need: 3, scale: 0.85, h: 19, mul: 0.8, show: 2, glow: DOG_GOLD }, { name: 'Good Dog', need: 20, scale: 1.25, h: 19, mul: 1.2, show: 2.5, glow: DOG_GOLD }, { name: 'Great Dog', need: 60, scale: 1.7, h: 19, mul: 1.7, show: 3, glow: `${DOG_GOLD} drop-shadow(0 0 2px rgba(255,214,120,0.9))` }],
  food: { frostberry: ['ice', 1], emberroot: ['fire', 1], stormcorn: ['storm', 1], galeleaf: ['storm', 1], moonflower: ['ice', 3], dragonfruit: ['fire', 8] }, per: 0.02, casts: 0.01, minCast: 0.5 };
const drakeStage = P => DRAKE.stages.reduce((n, s, i) => ((P.grown || 0) >= s.need ? i : n), 0);
const drakeHatched = P => drakeStage(P) > 0;
const drakeDiet = (P, k) => (P.diet && P.diet[k]) || 0;
function giveDrakeEgg(game) {
  const pr = game.profile; if (pr.drake || !petRoom(game)) return; pr.drake = { lv: 1, xp: 0, pts: 1, sk: {}, card: null, grown: 0, diet: {} };
  game.toast('AN OLD BONE! Press N and bring rare crops to call a dog to it', '#ffd25a');
}
// F on the golden dog's page: the smallest rare crop you carry. False when there is nothing to do here (it can eat ordinary food)
function feedDrake(game) {
  const pr = game.profile, P = petOf(pr, 'drake'), was = drakeStage(P), last = DRAKE.stages.length - 1; if (was >= last) return false;
  const ids = Object.keys(DRAKE.food).filter(id => (pr.items || {})[id] > 0).sort((a, b) => DRAKE.food[a][1] - DRAKE.food[b][1]);
  if (!ids.length) { if (was) return false; game.toast('It needs rare crops: Moonflower, Dragonfruit, or the week\'s crop', '#ff8a8a'); return true; }
  const [id] = ids, [k, n] = DRAKE.food[id]; addItem(pr, id, -1); P.grown = (P.grown || 0) + n; P.diet = P.diet || {}; P.diet[k] = (P.diet[k] || 0) + n;
  const now = drakeStage(P), w = game.world, S = DRAKE.stages[now];
  if (now > was) { game.toast(was ? `Your dog has grown: ${S.name}!` : 'A dog comes for the bone! A Pup joins you', '#ffd25a'); respawnDog(game, 'drake'); const d = petActor(w, 'drake'); if (d) w.rings.push({ x: d.x, y: d.y, r: 40, t: 0, col: '#ffd25a' }, { x: d.x, y: d.y, r: 24, t: -120, col: '#ffffff' }); }
  else game.toast(`Fed it ${ITEMS[id].name} · ${P.grown} / ${DRAKE.stages[now + 1].need} to ${DRAKE.stages[now + 1].name}`, '#ffd27a');
  game.save(); return true;
}
// the Old Bone: the game's own bone icon; s = 1 is 28 px tall
const drawDrakeEgg = (cx, cy, s) => iconCentered('items', ITEM2_BASE + M.bone, cx, cy, 28 * s);
const petsOf = pr => PET_KINDS.filter(k => pr && pr[k]);
const petActor = (w, k) => w && w.actors.find(a => a.pet && !a.dead && !a.netOf && (a.petKind || 'pet') === k);   // (not a co-op friend's: netpets.js)
const petMendPct = l => 2 + l;   // Quick Mend: 3% of its HP a second at level 1 … 7% at 5
const petHealPct = l => 3 + l * 3, petHealSec = l => 11 - l;   // Healing Lick: 6% every 10 s … 18% every 6 s
const petXpNeed = lv => 12 + lv * 10;
function petOf(pr, kind = 'pet') {
  if (!pr || !pr[kind]) return null;   // (no profile yet on the title screen)
  const P = pr[kind]; P.kind = kind; P.sk = P.sk || {}; for (const k of PET_KEYS) P.sk[k] = P.sk[k] || 0;
  if (P.hunger == null) P.hunger = 100;
  return P;
}
function adoptPet(game) {
  const pr = game.profile;
  if (!pr.pet) { if (!petRoom(game)) return; pr.pet = { lv: 1, xp: 0, pts: 1, sk: {}, card: null }; }
  petOf(pr); spawnDog(game.world, game.world && game.world.player);
  game.toast(pr.grandpa ? 'Grandpa brings your dog back! Press N to give it a card and train it' : 'A loyal hound joins you! Press N to give it a card and train it', '#ffd27a');
  if (typeof tipEvent === 'function') tipEvent(game, 'dogpartner');
  game.save();
}
// the dog's stats from its level and skills
function petStats(P) {
  const lv = P.lv, sk = P.sk;
  const W = P.kind === 'wolf', Dr = P.kind === 'drake', St = Dr ? DRAKE.stages[drakeStage(P)] : null, m = St && St.mul || petEvo(P).mul;
  return { hp: Math.round((120 + lv * 28) * (1 + sk.coat * 0.15) * (W ? 0.8 : 1) * m * (1 + (Dr ? drakeDiet(P, 'ice') * DRAKE.per : 0))), atk: (5 + lv * 1.3) * (1 + sk.fangs * 0.12) * (W ? 1.35 : 1) * m * (1 + (Dr ? drakeDiet(P, 'fire') * DRAKE.per : 0)), def: lv * 0.8, guard: Math.min(0.8, sk.coat * 0.05 + sk.hide * 0.06),
    opener: sk.opener * 0.18, focus: (1 - sk.focus * 0.12) * (Dr ? Math.max(DRAKE.minCast, 1 - drakeDiet(P, 'storm') * DRAKE.casts) : 1) };
}
// the dog's sprite has only idle and walk: its bite and its tumble reuse those frames (memoised on the bank)
function fullAnims(bank) {
  if (bank._full) return bank._full;
  const A = bank.anims;
  return (bank._full = { ...A, attack: A.attack || A.walk, hurt: A.hurt || A.idle, die: A.die || A.idle, knock: A.knock || A.idle });
}
function spawnDog(world, owner, kind) {
  if (!kind) { let out = null; for (const k of PET_KINDS) out = spawnDog(world, owner, k) || out; return spawnPartner(world, owner) || out; }   // every partner you have
  const pr = window.GAME && GAME.profile, P = pr && petOf(pr, kind), wolf = kind === 'wolf';
  if (!world || !owner || !P || P.dead || !D.npcs['100'] || GAME.scene === 'arena' || (kind === 'drake' && !drakeHatched(P))) return null;
  if (world.actors.some(a => a.pet && a.owner === owner && !a.dead && (a.petKind || 'pet') === kind)) return null;
  const S = petStats(P), card = P.card && pr.cards.find(c => c.uid === P.card), St = kind === 'drake' ? DRAKE.stages[drakeStage(P)] : null;
  const a = baseActor('monster', owner.team, owner.x + (St ? 30 : wolf ? 18 : -18), owner.y + 6);
  Object.assign(a, {
    sp: DOG_SP, evoGlow: St ? St.glow : petEvo(P).glow, tier: Math.min(9, Math.floor(P.lv / 5)), plist: [], passives: {}, pet: S, petLv: P.lv, petKind: kind, wolf,
    maxHp: S.hp, atk: S.atk, def: S.def, crit: 5, spd: St ? 90 : wolf ? 86 : 78, h: St ? St.h : D.npcs['100'].h || 19, heavy: false, pal: 0, scale: St ? St.scale : (wolf ? 1.3 : 1.15) * petEvo(P).scale,
    ai: { mode: 'wander', t: 0, tx: owner.x, ty: owner.y, cast: rand(2000, 4000) },
    spell: card && !card.fusion ? cardSpell(card) : null,
    ally: true, owner, slot: PET_SLOT[kind] ?? 1.2, home: { x: owner.x, y: owner.y },   // (each its own spot beside you: PET_SLOT)
  });
  a.hp = a.maxHp;
  if (P.formT > 0) applyPetForm(a, P, owner);
  world.actors.push(a);
  return a;
}
// ---- the transformation
const petFormSp = P => { const pr = GAME.profile, c = P.card && pr.cards.find(x => x.uid === P.card); return c && !c.fusion && charBank(c.sp) ? c.sp : null; };
function applyPetForm(d, P, owner) {
  const sp = petFormSp(P); if (!sp) return false;
  const bank = charBank(sp), hp = d.hp / d.maxHp;
  Object.assign(d, { sp, bank: null, form: true, h: bank.h > 48 ? 34 : bank.h || 26, scale: 1, pal: 0,
    maxHp: Math.round(owner.maxHp || d.maxHp), atk: owner.atk || d.atk, def: owner.def || d.def, spd: Math.max(d.spd, owner.spd || 0), crit: owner.crit || 5 });
  d.hp = Math.max(1, d.maxHp * hp);
  return true;
}
function petTransform(game, w, d, P) {
  if (!applyPetForm(d, P, w.player)) return;
  P.formT = PET_FORM.dur(); d.howlT = 1500;
  world_flashForm(w, d);
  game.toast(`Your ${petWord(P.kind)} TRANSFORMS into ${SPECIES[d.sp] ? SPECIES[d.sp].name : 'its card'}! Beast Soul for one day`, PET_FORM.col); game.save();
}
function world_flashForm(w, d) {
  w.rings.push({ x: d.x, y: d.y, r: 44, t: 0, col: PET_FORM.col }, { x: d.x, y: d.y, r: 26, t: -120, col: '#ffffff' });
  for (let i = 0; i < 18; i++) { const an = i / 18 * Math.PI * 2; w.particles.push({ x: d.x, y: d.y - 12, vx: Math.cos(an) * 140, vy: Math.sin(an) * 90, t: 0, life: 520, col: i % 2 ? PET_FORM.col : PET_FORM.mote, size: 2, streak: true, drag: 0.92 }); }
  w.spellName = { str: 'BEAST SOUL — YOUR PARTNER TRANSFORMS', col: PET_FORM.mote, t: 1800, team: d.team, big: true };
}
function petRevert(game, w, P) {
  P.formT = 0; P.formCd = PET_FORM.cd();
  const d = petActor(w, P.kind);
  if (d) { w.rings.push({ x: d.x, y: d.y, r: 24, t: 0, col: PET_FORM.mote }); respawnDog(game, P.kind); }
  game.toast(`Your ${petWord(P.kind)} returns to its own shape — it needs 12 hours before it can transform again`, '#ffd27a'); game.save();
}
// a monster fell while the dog was out: it learns from the fight
function petKill(game, w, m) { for (const k of petsOf(game.profile)) petKillOne(game, w, m, k); partnerKill(game, w); }
function petKillOne(game, w, m, kind) {
  const pr = game.profile, P = petOf(pr, kind), d = petActor(w, kind); if (!P || !d) return;
  P.xp += 1 + m.tier;
  let up = false; const evo = petEvo(P);
  while (P.xp >= petXpNeed(P.lv) && P.lv < 99) { P.xp -= petXpNeed(P.lv); P.lv++; P.pts++; up = true; }
  if (up) {
    game.toast(`Your ${petWord(kind)} reached Lv ${P.lv}! +1 partner point — press N`, '#ffd27a');
    if (petEvo(P) !== evo) { const was = d; game.toast(`Your ${petWord(kind)} EVOLVED: ${petEvo(P).name} ${petWord(kind)}! Stronger and bigger`, '#ffd25a'); respawnDog(game, kind); const n = petActor(w, kind) || was; w.rings.push({ x: n.x, y: n.y, r: 40, t: 0, col: '#ffd25a' }, { x: n.x, y: n.y, r: 24, t: -120, col: '#ffffff' }); return; }
    { const hp = d.hp / d.maxHp, S = petStats(P); Object.assign(d, { pet: S, petLv: P.lv, maxHp: S.hp, atk: S.atk, def: S.def }); d.hp = d.maxHp * hp; w.rings.push({ x: d.x, y: d.y, r: 18, t: 0, col: '#ffd27a' }); }
  }
}
// rebuild the dog (after its card or skills change)
function respawnDog(game, kind = 'pet') {
  const w = game.world; if (!w || !w.player) return;
  const mine = a => a.pet && a.owner === w.player && (a.petKind || 'pet') === kind, old = w.actors.find(mine);
  const at = old && !old.dead ? { x: old.x, y: old.y } : null;
  w.actors = w.actors.filter(a => !mine(a));
  w.respawns = (w.respawns || []).filter(r => !r.pet);
  const d = spawnDog(w, w.player, kind); if (d && at) { d.x = at.x; d.y = at.y; }
}

// ---- the dog's FOOD BAG (P.bowl): food you set aside for it. While it holds food the dog's HP never drops below 1%:
// every hit that would take it lower eats 1 food (the cheapest) and leaves it at 1%.
const PET_BOWL_MAX = 99;
const isDogFood = id => ITEMS[id] && ['crop', 'food', 'meal'].includes(ITEMS[id].kind);
const bowlCount = P => Object.values(P.bowl || {}).reduce((s, n) => s + n, 0);
function petBowlGuard(world, d) {
  const P = window.GAME && petOf(GAME.profile, d.petKind), floor = Math.ceil(d.maxHp * 0.01);
  if (!P || d.hp >= floor || !bowlCount(P)) return;
  const id = Object.keys(P.bowl).filter(k => P.bowl[k] > 0).sort((a, b) => ITEMS[a].sell - ITEMS[b].sell)[0];
  if (--P.bowl[id] <= 0) delete P.bowl[id];
  d.hp = floor;
  floatText(world, d.x, d.y - 40, `−1 ${ITEMS[id].name}`, '#ffb040', 7);
  if (!bowlCount(P)) GAME.toast(`Your ${petWord(P.kind)} ate the last of its food bag — refill it (N ▸ FOOD)`, '#ff9a8a');
}
// FOOD tab rows: the bag itself (Enter: take it all back), then every food you carry (Enter: put 1 in, X: the stack)
function bowlRows(pr) { return Object.keys(ITEMS).filter(id => isDogFood(id) && (pr.items || {})[id] > 0); }
function updateBowlTab(game, m, P) {
  const pr = game.profile, ids = bowlRows(pr), id = ids[m.cur - 1];
  P.bowl = P.bowl || {};
  if (m.cur === 0) {   // take everything back out
    let n = 0; for (const k of Object.keys(P.bowl)) { addItem(pr, k, P.bowl[k]); n += P.bowl[k]; } P.bowl = {};
    game.toast(n ? `Took ${n} food back from your ${petWord(P.kind)}'s bag` : 'Its food bag is empty', '#ffd27a'); game.save(); return;
  }
  if (!id) return;
  const room = PET_BOWL_MAX - bowlCount(P);
  if (room <= 0) { game.toast(`The food bag is full (${PET_BOWL_MAX})`, '#ff8a8a'); return; }
  const k = Math.min(room, m.stack ? pr.items[id] : 1);
  addItem(pr, id, -k); P.bowl[id] = (P.bowl[id] || 0) + k;
  game.toast(`${k} × ${ITEMS[id].name} → your ${petWord(P.kind)}'s food bag (${bowlCount(P)})`, '#ffd27a'); game.save();
}
function bowlTabRows(pr, P) {
  const n = bowlCount(P);
  return [{ icon: homeIcon(14), name: `FOOD BAG  ·  ${n}/${PET_BOWL_MAX}`, sub: n ? 'Keeps it at 1% HP: each hit after that eats 1 food' : 'Empty — put food in so your hound cannot fall',
      right: n ? 'TAKE ALL' : '—', rightCol: n ? '#ffd27a' : '#9a917c' },
    ...bowlRows(pr).map(id => ({ icon: itemIcon(id), name: ITEMS[id].name, sub: `in your bag ×${pr.items[id]} · in its bag ×${(P.bowl || {})[id] || 0}`, right: '+1', rightCol: '#8fffb0' }))];
}

// ---- the PARTNER screen (N): the inventory's iron frame with two slate pages. Left: the partner on a lit pedestal, how it
// is doing (a mood line), HP / hunger / XP bars, its stats, the skill points to spend and a big FEED button. Right: three
// tabs — SKILLS (a 3×3 grid of tiles and one panel saying what the chosen skill does, with LEARN), CARD and FOOD BAG.
function petMenu(kind) { return { type: 'pet', cur: 0, scroll: 0, tab: 0, kind: kind || petsOf(GAME.profile)[0] || 'pet' }; }
// its card list, in the order the SORT button chose (pr.petSort: 0 rank high to low, 1 rank low to high, 2 name A to Z)
const PET_SORTS = ['RANK ▼', 'RANK ▲', 'NAME A–Z'];
const petCards = pr => { const L = pr.cards.filter(c => !c.fusion), k = pr.petSort || 0;
  return L.sort(k === 2 ? (a, b) => cardName(a).localeCompare(cardName(b)) || b.tier - a.tier : k === 1 ? (a, b) => a.tier - b.tier || cardSpell(a).power - cardSpell(b).power : (a, b) => b.tier - a.tier || cardSpell(b).power - cardSpell(a).power); };
const PU = { x: 26, y: 42, w: 588, h: 298 }, PU_L = { x: 36, y: 50, w: 206, h: 282 }, PU_R = { x: 250, y: 50, w: 354, h: 282 };
const PU_TABS = [{ col: '#ff9ab8' }, { col: '#9fd8ff' }, { col: '#ffc07a' }];
const PU_TAB = i => ({ x: PU_R.x + 4 + i * 92, y: PU.y - 19, w: 88, h: 19 });
const PU_FEED = { x: PU_L.x + 12, y: PU_L.y + 232, w: PU_L.w - 24, h: 22 };
const PET_SK_ICON = { mend: ['❤', '#ff6a8a'], heal: ['✚', '#5ad88a'], opener: ['⚡', '#ffd23f'], focus: ['◎', '#8fd0ff'], fangs: ['⚔', '#ff8a8a'], coat: ['♥', '#ff9ab8'], hide: ['⛨', '#b8c8ff'], light: ['🍖', '#ffc07a'], transform: ['✪', '#ff6a2a'] };
const PU_SWAP = { x: PU_L.x + 84, y: 23, w: 74, h: 15 };
const PU_ROWH = 26, PU_VIS = { 0: 9, 1: 9, 2: 10 };
const PU_SORT = { x: PU_R.x + PU_R.w - 92, y: PU_R.y + 6 + 9 * PU_ROWH + 1, w: 86, h: 17 };   // the card tab's SORT button, under its 9 rows
const puRow = (m, i) => ({ x: PU_R.x + 6, y: PU_R.y + 6 + (i - m.scroll) * PU_ROWH, w: PU_R.w - 12, h: PU_ROWH - 2 });
const PU_TILE = i => ({ x: PU_R.x + 10 + (i % 3) * 113, y: PU_R.y + 10 + Math.floor(i / 3) * 62, w: 107, h: 56 });
const PU_DETAIL = { x: PU_R.x + 10, y: PU_R.y + 196, w: PU_R.w - 20, h: 76 };
const PU_LEARN = { x: PU_DETAIL.x + PU_DETAIL.w - 72, y: PU_DETAIL.y + PU_DETAIL.h - 28, w: 64, h: 20 };
const puCount = (pr, P, tab) => tab === 0 ? PET_KEYS.length : tab === 1 ? petCards(pr).length + 1 : bowlRows(pr).length + 1;
function learnPetSkill(game, P, key) {
  const S = PET_SKILLS[key];
  if (P.dead) { game.toast(`Revive your ${petWord(P.kind)} first (${PET_REVIVE_FOOD} food)`, '#ff8a8a'); return; }
  if (P.sk[key] >= S.max) { game.toast(`${S.name} is already maxed`, '#c9c1a8'); return; }
  if (key === 'transform' && (P.layerUses || 0) < PET_FORM.uses) { game.toast(`Transformation is locked — use your Layer with your ${petWord(P.kind)} beside you ${PET_FORM.uses} times (${P.layerUses || 0}/${PET_FORM.uses})`, '#ff8a8a'); return; }
  if (P.pts <= 0) { game.toast(`No skill points — your ${petWord(P.kind)} earns one each time it levels up (monsters falling near it)`, '#ff8a8a'); return; }
  P.pts--; P.sk[key]++; game.toast(`${S.name} → Lv ${P.sk[key]} · ${S.desc(P.sk[key], P)}`, '#ffd27a');
  game.save(); respawnDog(game, P.kind);
}
function petAct(game, m, P) {
  const pr = game.profile;
  if (m.tab === 0) learnPetSkill(game, P, PET_KEYS[m.cur]);
  else if (m.tab === 1) {
    if (P.dead) { game.toast(`Revive your ${petWord(P.kind)} first (${PET_REVIVE_FOOD} food)`, '#ff8a8a'); return; }
    const c = m.cur === 0 ? null : petCards(pr)[m.cur - 1];
    P.card = c ? c.uid : null;
    game.toast(c ? `Your ${petWord(P.kind)} will cast ${cardSpell(c).name}` : `Your ${petWord(P.kind)} fights with bites only`, '#ffd27a');
    game.save(); respawnDog(game, P.kind);
  } else updateBowlTab(game, m, P);
}
function updatePetMenu(game, m) {
  const pr = game.profile, P = petOf(pr, m.kind), both = petsOf(pr);
  if (!P) { game.closeMenu(); return; }
  const k = navInput();
  if (k.back || hit('KeyN')) { game.closeMenu(); return; }
  if (both.length > 1 && (hit('Tab') || clicked(PU_SWAP.x, PU_SWAP.y, PU_SWAP.w, PU_SWAP.h))) { m.kind = both[(both.indexOf(m.kind) + 1) % both.length]; m.cur = 0; m.scroll = 0; return; }
  if (hit('KeyT') || clicked(PU_THEME.x, PU_THEME.y, PU_THEME.w, PU_THEME.h)) { cyclePetTheme(game, P); return; }
  if (hit('KeyL')) {   // let it go: press L twice
    if (!m.letGo) { m.letGo = performance.now(); game.toast(`Press L again to let your ${petWord(m.kind)} go for good`, '#ff9a7a'); return; }
    m.letGo = 0; releasePet(game, m.kind); return;
  }
  if (m.letGo && performance.now() - m.letGo > 3000) m.letGo = 0;
  const tabTo = t => { m.tab = t; m.cur = 0; m.scroll = 0; };
  PU_TABS.forEach((_, i) => { const B = PU_TAB(i); if (clicked(B.x, B.y, B.w, B.h)) tabTo(i); });
  const n = puCount(pr, P, m.tab);
  if (m.tab === 0) {   // the grid: the arrows walk the tiles, and off either side to the next tab
    const col = m.cur % 3;
    if (k.l) { if (col) m.cur--; else tabTo(2); } else if (k.r) { if (col < 2) m.cur++; else tabTo(1); }
    else if (k.u && m.cur >= 3) m.cur -= 3; else if (k.d && m.cur < 6) m.cur += 3;
  } else {
    if (k.l) tabTo((m.tab + 2) % 3); if (k.r) tabTo((m.tab + 1) % 3);
    if (k.u) m.cur = Math.max(0, m.cur - 1); if (k.d) m.cur = Math.min(n - 1, m.cur + 1);
  }
  const count = puCount(pr, P, m.tab);
  if (m.tab === 1 && (hit('KeyO') || clicked(PU_SORT.x, PU_SORT.y, PU_SORT.w, PU_SORT.h))) { pr.petSort = ((pr.petSort || 0) + 1) % PET_SORTS.length; m.cur = 0; m.scroll = 0; game.save(); return; }
  // the mouse wheel scrolls the list (2026-11-20, the user: "only 10 card shows up"): the chosen row follows into view
  if (m.tab !== 0 && mouse.wheel) { m.scroll = clamp(m.scroll + Math.sign(mouse.wheel) * 3, 0, Math.max(0, count - PU_VIS[m.tab])); mouse.wheel = 0;
    m.cur = clamp(m.cur, m.scroll, m.scroll + PU_VIS[m.tab] - 1); }
  m.cur = clamp(m.cur, 0, Math.max(0, count - 1));
  if (m.cur < m.scroll) m.scroll = m.cur; if (m.cur >= m.scroll + PU_VIS[m.tab]) m.scroll = m.cur - PU_VIS[m.tab] + 1;
  // feed / revive: the big button or F
  if (hit('KeyF') || clicked(PU_FEED.x, PU_FEED.y, PU_FEED.w, PU_FEED.h)) { if (P.dead) revivePet(game, m.kind); else if (!(m.kind === 'drake' && feedDrake(game))) { feedPet(game, false, m.kind); game.save(); } return; }
  m.stack = hit('KeyX');
  if (m.tab === 0) {   // a click on a tile only chooses it: a point is spent with LEARN or Enter
    for (let i = 0; i < PET_KEYS.length; i++) { const R = PU_TILE(i); if (clicked(R.x, R.y, R.w, R.h)) { m.cur = i; return; } }
    if (clicked(PU_LEARN.x, PU_LEARN.y, PU_LEARN.w, PU_LEARN.h)) { petAct(game, m, P); return; }
  } else for (let i = m.scroll; i < Math.min(count, m.scroll + PU_VIS[m.tab]); i++) {
    const R = puRow(m, i);
    if (clicked(R.x, R.y, R.w, R.h)) { m.cur = i; petAct(game, m, P); return; }
  }
  if (k.ok || (m.tab === 2 && m.stack)) petAct(game, m, P);
}
// little drawing helpers
function pawPrint(x, y, s, fill, col) {
  ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 0.7;
  const dot = (dx, dy, r) => { ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, r * s, r * s * 1.1, 0, 0, Math.PI * 2); fill ? ctx.fill() : ctx.stroke(); };
  dot(0, 1.2, 1.5); dot(-1.6, -0.9, 0.7); dot(-0.55, -1.7, 0.7); dot(0.55, -1.7, 0.7); dot(1.6, -0.9, 0.7);
}
// plain crisp text in the true colour (ink() lifts dark colours; the page wants them exact)
const petInk = (str, x, y, col = '#f0e6d2', size = 9, align = 'left', bold = true) => drawPix(pixText(String(str), fontPx(size), bold ? 700 : 400, [col, col, col], null), x, y, align);
const puHover = R => mouse.x >= R.x && mouse.x < R.x + R.w && mouse.y >= R.y && mouse.y < R.y + R.h;
function puBar(x, y, w, k, col, icon, label) {
  text(icon, x + 5, y + 5, col, 9);
  const bx = x + 14, bw = w - 14, h = 11; ctx.fillStyle = '#160f09'; rrect(ctx, bx, y, bw, h, 3); ctx.fill();
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, col); g.addColorStop(1, shadeOf(col));
  ctx.fillStyle = g; if (k > 0) { rrect(ctx, bx + 1, y + 1, Math.max(5, (bw - 2) * Math.min(1, k)), h - 2, 2.2); ctx.fill(); }
  ctx.strokeStyle = '#5a6478'; ctx.lineWidth = 1; rrect(ctx, bx + 0.5, y + 0.5, bw - 1, h - 1, 3); ctx.stroke();
  drawPix(pixText(label, fontPx(7.5), 700, ['#ffffff', '#ffffff', '#ffffff'], '#14100c'), bx + bw / 2, y + h / 2 + 0.2, 'center');
}
// a skill's round socket: dark, ringed in its colour, lit when it has been learned
function puSocket(x, y, r, ic, col, lit, locked) {
  ctx.fillStyle = '#160f09'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  if (lit) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, hexA(col, 0.5)); g.addColorStop(1, hexA(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = locked ? '#5a6478' : lit ? col : hexA(col, 0.45); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, r - 0.6, 0, Math.PI * 2); ctx.stroke();
  text(locked ? '🔒' : ic, x, y + 0.5, locked ? '#9aa4b8' : col, r * 0.95);
}
// THE PAGE'S THEME: each partner keeps its own (P.theme), cycled with T or the pill above the page. A theme tints the
// iron plate and the slate pages; the gold, the steel rim and the text stay as they are, so every theme reads the same.
const PET_THEMES = [
  { name: 'Cozy', col: '#c8688a' }, { name: 'Forest', col: '#4a9a58' }, { name: 'Ocean', col: '#3a8ac8' }, { name: 'Lavender', col: '#9a78d8' },
  { name: 'Sunset', col: '#d8843a' }, { name: 'Midnight', col: '#2a3060' }, { name: 'Ice Blue', col: '#58b8e8' }, { name: 'Neon', col: '#1a50e0' }, { name: 'Crimson', col: '#c8102e' },
];
const PU_THEME = { x: PU_L.x, y: 23, w: 80, h: 15 };
const petTheme = P => PET_THEMES[(P.theme || 0) % PET_THEMES.length];
const puShades = T => T.sh || (T.sh = { plate: [mixCol('#442d1d', T.col, 0.24), mixCol('#22160e', T.col, 0.1)], page: [mixCol('#3d281a', T.col, 0.18), mixCol('#251810', T.col, 0.07)] });
function cyclePetTheme(game, P) { P.theme = ((P.theme || 0) + 1) % PET_THEMES.length; game.save(); }
function drawPetMenu(game, m, now) {
  if (!petOf(game.profile, m.kind)) return;
  ctx.fillStyle = 'rgba(8,6,14,0.74)'; ctx.fillRect(0, 0, VW, VH);
  drawPetPage(game, m, now);
}
// the partner stands on the pedestal: monsterPreview centres a sprite in its box, so the box is placed to put the feet at y
const PU_FEET = 3;
function puStand(sp, cx, y, now, max = 3) {
  const bank = sp.frames ? sp : charBank(sp), rec = bank && bank.frames[seqFrame(bank.anims.idle[2], now, true)[0]]; if (!rec) return;
  const W = Math.max(68, rec[2] * Math.min(max, 1)), H = Math.max(66, rec[3] * Math.min(max, 1));
  monsterPreview(sp, cx - W / 2, y - H / 2 - rec[3] * Math.min(max, W / rec[2], H / rec[3]) / 2, W, H, 0, now, 'idle', max);
}
function drawPetPage(game, m, now) {
  const pr = game.profile, P = petOf(pr, m.kind); if (!P) return;
  const S = petStats(P), card = P.card && pr.cards.find(c => c.uid === P.card), w = game.world, d = petActor(w, m.kind), T = petTheme(P), sh = puShades(T);
  const Dr = m.kind === 'drake', St = Dr ? drakeStage(P) : 0, Sn = DRAKE.stages[St], egg = Dr && !St, both = petsOf(pr), nxt = both[(both.indexOf(m.kind) + 1) % both.length];
  goldTitle(Dr ? 'MY DOG' : m.kind === 'wolf' ? `${petEvo(P).name.toUpperCase()} WOLF` : 'MY PARTNER', VW / 2, 12, 15, now);
  popupButton({ ...PU_THEME, label: `T: ${T.name}`, col: T.col }, now);
  ctx.fillStyle = T.col; ctx.fillRect(PU_THEME.x + 6, PU_THEME.y + PU_THEME.h - 3, PU_THEME.w - 12, 1.2);
  if (petsOf(pr).length > 1) popupButton({ ...PU_SWAP, label: `Tab: ${petWord(nxt)}`, col: '#9fd8ff' }, now);
  // the tabs stand up from behind the frame, like the inventory's
  PU_TABS.forEach((t, i) => {
    const B = PU_TAB(i), on = m.tab === i, tl = i === 2 ? `FOOD BAG (${bowlCount(P)})` : i === 1 ? 'CARD' : 'SKILLS', ty = PU.y - (on ? 19 : 15);
    ctx.save(); ctx.shadowColor = on ? hexA(t.col, 0.7) : 'rgba(0,0,0,0.55)'; ctx.shadowBlur = (on ? 6 : 3) * RES;
    const tg = ctx.createLinearGradient(0, ty, 0, ty + 22); tg.addColorStop(0, on ? '#4a5670' : '#422c1c'); tg.addColorStop(1, on ? '#3a2618' : '#24180f');
    ctx.fillStyle = tg; rrect(ctx, B.x, ty, B.w, 24, 4); ctx.fill(); ctx.restore();
    ctx.fillStyle = on ? t.col : mixCol(t.col, '#000000', 0.45); ctx.fillRect(B.x + 3, ty + 2, B.w - 6, on ? 2.4 : 1.6);
    ctx.strokeStyle = on ? '#ffd860' : '#5a6478'; ctx.lineWidth = on ? 1.2 : 0.9; rrect(ctx, B.x + 0.5, ty + 0.5, B.w - 1, 23, 4); ctx.stroke();
    text(tl, B.x + B.w / 2, ty + 10, on ? '#ffffff' : '#9aa4b8', 8);
  });
  drawIronFrame(PU, sh.plate[0], sh.plate[1]);
  drawSlatePage(PU_L, sh.page[0], sh.page[1]); drawSlatePage(PU_R, sh.page[0], sh.page[1]);
  const hg = ctx.createLinearGradient(242, 0, 250, 0); hg.addColorStop(0, '#563924'); hg.addColorStop(0.5, '#9aa4b8'); hg.addColorStop(1, '#563924');
  ctx.fillStyle = hg; ctx.fillRect(243, PU_L.y + 2, 6, PU_L.h - 4);
  for (let y = PU_L.y + 14; y < PU_L.y + PU_L.h; y += 40) { ctx.fillStyle = '#2c1d12'; ctx.beginPath(); ctx.arc(246, y, 1.6, 0, Math.PI * 2); ctx.fill(); }
  // ---- left page: the partner on a lit pedestal
  const A = { x: PU_L.x + 8, y: PU_L.y + 8, w: PU_L.w - 16, h: 98 }, cx = PU_L.x + PU_L.w / 2, floor = A.y + 84;
  ctx.save(); rrect(ctx, A.x, A.y, A.w, A.h, 5); ctx.clip();
  const ag = ctx.createRadialGradient(cx, A.y + 52, 6, cx, A.y + 52, 104); ag.addColorStop(0, mixCol(T.col, '#422c1c', 0.45)); ag.addColorStop(1, '#0a0c12');
  ctx.fillStyle = ag; ctx.fillRect(A.x, A.y, A.w, A.h);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) {   // motes rising past it
    const k = (now / (3600 + (i % 4) * 700) + i * 0.37) % 1; ctx.globalAlpha = Math.sin(k * Math.PI) * 0.7; ctx.fillStyle = i % 2 ? '#ffd27a' : T.col;
    ctx.fillRect(A.x + 8 + (i * 47) % (A.w - 16), floor - k * 80, 1.4, 1.4);
  }
  if (P.formT > 0) { ctx.globalAlpha = 1; const fg = ctx.createRadialGradient(cx, floor - 30, 4, cx, floor - 30, 56); fg.addColorStop(0, `rgba(${PET_FORM.glow},0.6)`); fg.addColorStop(1, `rgba(${PET_FORM.glow},0)`); ctx.fillStyle = fg; ctx.fillRect(A.x, A.y, A.w, A.h); }
  ctx.restore();
  const pg = ctx.createLinearGradient(0, floor - 9, 0, floor + 9); pg.addColorStop(0, '#5a6478'); pg.addColorStop(1, '#2c1d12');
  ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(cx, floor, 50, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = goldFrameGrad(floor - 9, 18); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(cx, floor, 50, 9, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.65)'; ctx.lineWidth = 1.4; rrect(ctx, A.x + 0.7, A.y + 0.7, A.w - 1.4, A.h - 1.4, 5); ctx.stroke();
  ctx.save(); ctx.filter = P.dead ? 'grayscale(1) brightness(0.75)' : m.kind === 'wolf' ? WOLF_FILTER : Dr && !egg ? Sn.glow : 'none';
  if (egg) drawDrakeEgg(cx, floor - 16 + Math.sin(now / 500), 1.6); else puStand(d && d.form ? d.sp : DOG_SP, cx, floor + PU_FEET, now, Dr && !(d && d.form) ? Sn.show : 3); ctx.restore();
  // the level, on a gold-rimmed plate in the corner
  ctx.fillStyle = 'rgba(22,15,9,0.9)'; rrect(ctx, A.x + 5, A.y + 5, 42, 16, 4); ctx.fill();
  ctx.strokeStyle = goldFrameGrad(A.y + 5, 16); ctx.lineWidth = 1; rrect(ctx, A.x + 5.5, A.y + 5.5, 41, 15, 4); ctx.stroke();
  text(`Lv ${P.lv}`, A.x + 26, A.y + 13.4, '#ffe9a8', 8.5);
  goldTitle(Dr ? Sn.name.toUpperCase() : `${petEvo(P).name} ${petWord(m.kind)}`.toUpperCase(), cx, PU_L.y + 116, 11, now);
  // the mood line: what is going on with it right now
  const hp = d ? d.hp / d.maxHp : P.dead ? 0 : 1;
  const mood = egg ? ['Waiting. Bring rare crops and a dog may come', '#ffd27a'] : P.dead ? ['😢 It has fallen — revive it below', '#ff8a8a'] : P.formT > 0 ? [`🔥 TRANSFORMED! ${Math.ceil(P.formT / 60000)} min left`, '#ffa060']
    : P.hunger <= 0 ? ['😣 Starving! It is losing HP', '#ff8a8a'] : P.hunger < 30 ? ['🥺 Hungry — feed it!', '#ffb060'] : hp < 0.4 ? ['🤕 Hurt — keep it fed', '#ffb060']
    : P.formCd > 0 ? [`😴 Resting after its transformation (${Math.ceil(P.formCd / 60000)} min)`, '#b8a8e8'] : ['😊 Happy and ready to fight!', '#8fffb0'];
  petInk(mood[0], cx, PU_L.y + 128, mood[1], 7.5, 'center');
  // bars
  const bx = PU_L.x + 12, bw = PU_L.w - 24;
  puBar(bx, PU_L.y + 137, bw, hp, '#ff5a6a', '♥', d ? `${Math.ceil(d.hp)} / ${d.maxHp} HP` : P.dead ? 'fallen' : `${S.hp} HP`);
  puBar(bx, PU_L.y + 151, bw, P.hunger / 100, P.hunger < 30 ? '#ff7a3a' : '#f0a020', '🍖', `hunger ${Math.round(P.hunger)} / 100`);
  puBar(bx, PU_L.y + 165, bw, P.xp / petXpNeed(P.lv), '#4aa8f0', '★', `XP ${P.xp} / ${petXpNeed(P.lv)}`);
  // its numbers, on three small chips
  [['⚔', S.atk.toFixed(1), '#ff9a8a'], ['⛨', S.def.toFixed(1), '#b8c8ff'], ['🍱', `${bowlCount(P)}/${PET_BOWL_MAX}`, '#ffc07a']].forEach(([ic, v, col], i) => {
    const x = bx + i * 62; ctx.fillStyle = 'rgba(22,15,9,0.7)'; rrect(ctx, x, PU_L.y + 181, 58, 15, 3); ctx.fill();
    text(ic, x + 10, PU_L.y + 188.5, col, 8); petInk(v, x + 34, PU_L.y + 188.5, '#f0e6d2', 7.5, 'center');
  });
  // points to spend
  const pts = P.pts > 0, Q = { x: bx, y: PU_L.y + 201, w: bw, h: 26 };
  ctx.fillStyle = pts ? 'rgba(90,60,10,0.55)' : 'rgba(22,15,9,0.55)'; rrect(ctx, Q.x, Q.y, Q.w, Q.h, 4); ctx.fill();
  ctx.strokeStyle = pts ? goldFrameGrad(Q.y, Q.h) : '#563924'; ctx.lineWidth = 1; rrect(ctx, Q.x + 0.5, Q.y + 0.5, Q.w - 1, Q.h - 1, 4); ctx.stroke();
  if (pts) { goldTitle(`${P.pts} SKILL POINT${P.pts === 1 ? '' : 'S'} TO SPEND`, cx, Q.y + 9, 8.5, now); petInk('Pick a skill and press LEARN', cx, Q.y + 19, '#f0e6d2', 7, 'center', false); }
  else { petInk('No skill points right now', cx, Q.y + 9, '#c8d0e0', 8, 'center'); petInk('It earns one each level', cx, Q.y + 19, '#9aa4b8', 7, 'center', false); }
  // the big feed / revive button
  const canRevive = edibleCount(pr) >= PET_REVIVE_FOOD, growing = Dr && St < DRAKE.stages.length - 1 && Object.keys(DRAKE.food).some(id => (pr.items || {})[id] > 0);
  popupButton({ ...PU_FEED, label: P.dead ? `REVIVE (${PET_REVIVE_FOOD} food · have ${edibleCount(pr)}) [F]` : growing ? 'FEED A RARE CROP [F]' : P.hunger >= 100 ? 'FULL: no snack needed [F]' : 'FEED A SNACK [F]', primary: P.dead ? canRevive : growing || P.hunger < 100, col: '#ffc07a' }, now);
  petInk(card ? `casts ${cardSpell(card).name}` : 'no card: it just bites', cx, PU_L.y + 258, '#c8d0e0', 7.5, 'center');
  if (Dr) petInk(St < DRAKE.stages.length - 1 ? `${P.grown || 0} / ${DRAKE.stages[St + 1].need} to ${DRAKE.stages[St + 1].name}` : `Fully grown · HP +${drakeDiet(P, 'ice') * 2}% · ATK +${drakeDiet(P, 'fire') * 2}%`, cx, PU_L.y + 267, '#ffd27a', 7, 'center', false);
  // ---- right page
  if (m.tab === 0) { PET_KEYS.forEach((_, i) => drawPetSkillTile(P, i, m, now)); drawPetSkillDetail(P, PET_KEYS[m.cur] || PET_KEYS[0], now); }
  else {
    const n = puCount(pr, P, m.tab);
    for (let i = m.scroll; i < Math.min(n, m.scroll + PU_VIS[m.tab]); i++) {
      const R = puRow(m, i), sel = m.cur === i, rg = ctx.createLinearGradient(0, R.y, 0, R.y + R.h);
      rg.addColorStop(0, sel ? '#3a4460' : puHover(R) ? '#503522' : '#422c1c'); rg.addColorStop(1, '#24180f');
      ctx.fillStyle = rg; rrect(ctx, R.x, R.y, R.w, R.h, 4); ctx.fill();
      ctx.strokeStyle = sel ? '#ffd860' : '#563924'; ctx.lineWidth = sel ? 1.2 : 0.8; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 4); ctx.stroke();
      const B = { x: R.x + R.w - 62, y: R.y + 4, w: 56, h: 16 };
      if (m.tab === 1) {
        const c = i === 0 ? null : petCards(pr)[i - 1], on = c ? P.card === c.uid : !card;
        if (c) { drawCardArt(c, R.x + 6, R.y + 1, 15, R.h - 2, now, { small: true }); const sp = cardSpell(c);
          petInk(cardName(c), R.x + 28, R.y + 8, '#f4ecd8', 7.5); petInk(`${sp.name} · ${rankLabel(c)} · ${sp.power} pow · ${ELEMENTS[sp.el].name}`, R.x + 28, R.y + 17, '#9aa4b8', 7, 'left', false); }
        else { text('🦴', R.x + 13, R.y + R.h / 2, '#e8c8a0', 9); petInk('No card — it just bites', R.x + 28, R.y + R.h / 2, '#c8d0e0', 7.5); }
        if (on) popupButton({ ...B, label: 'EQUIPPED', primary: true, col: '#ffd860' }, now);
      } else {
        const row = bowlTabRows(pr, P)[i];
        if (row.icon != null) iconCentered('items', row.icon, R.x + 13, R.y + R.h / 2, 13);
        petInk(row.name, R.x + 28, R.y + 8, '#f4ecd8', 7.5); petInk(row.sub, R.x + 28, R.y + 17, '#9aa4b8', 7, 'left', false);
        popupButton({ ...B, label: row.right, primary: i > 0, col: '#ffc07a' }, now);
      }
    }
    if (m.tab === 1) { popupButton({ ...PU_SORT, label: `SORT: ${PET_SORTS[pr.petSort || 0]} [O]`, primary: false, col: '#ffd27a' }, now);
      petInk(`${pr.cards.filter(c => !c.fusion).length} cards · wheel or arrows to scroll`, PU_R.x + 10, PU_SORT.y + PU_SORT.h / 2, '#9aa4b8', 7, 'left', false); }
    petInk(m.tab === 1 ? 'Its card is the spell it casts, and the shape it transforms into' : 'Below 1% HP, each hit eats 1 food instead', PU_R.x + 10, PU_R.y + PU_R.h - 7, '#c8d0e0', 7, 'left', false);
    if (n > PU_VIS[m.tab]) petInk(`${m.scroll + 1}–${Math.min(n, m.scroll + PU_VIS[m.tab])} of ${n}`, PU_R.x + PU_R.w - 10, PU_R.y + PU_R.h - 7, '#9aa4b8', 7, 'right', false);
  }
  text(m.letGo ? 'Press L again to let it go · anything else keeps it' : m.tab === 2 ? 'Arrows move · Enter put 1 in · X the whole stack · F feed · L let go · N / Esc close' : m.tab === 1 ? 'Arrows move · Enter / click: give it that card · F feed · N / Esc close' : 'Arrows choose · Enter / LEARN spends a point · F feed · N / Esc close', VW / 2, PU.y + PU.h + 10, '#ffe9d8', 7.5);
}
// what a skill can do right now
function petSkillState(P, key) {
  const K = PET_SKILLS[key], l = P.sk[key], max = l >= K.max, locked = K.need && !l && (P.layerUses || 0) < K.need;
  return { K, l, max, locked, can: !max && !locked && P.pts > 0 && !P.dead };
}
// one tile of the grid: its socket, name and paw prints for its level, a pulsing + when a point can go here
function drawPetSkillTile(P, i, m, now) {
  const key = PET_KEYS[i], R = PU_TILE(i), { K, l, max, locked, can } = petSkillState(P, key), [ic, col] = PET_SK_ICON[key], sel = m.cur === i;
  ctx.save(); if (sel) { ctx.shadowColor = '#ffcc4a'; ctx.shadowBlur = 5 * RES; }
  const g = ctx.createLinearGradient(0, R.y, 0, R.y + R.h); g.addColorStop(0, sel ? '#3a4460' : puHover(R) ? '#503522' : '#422c1c'); g.addColorStop(1, '#24180f');
  ctx.fillStyle = g; rrect(ctx, R.x, R.y, R.w, R.h, 5); ctx.fill(); ctx.restore();
  ctx.strokeStyle = sel ? '#ffd860' : max ? goldFrameGrad(R.y, R.h) : '#4a5468'; ctx.lineWidth = sel ? 1.4 : 0.9; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 5); ctx.stroke();
  puSocket(R.x + 20, R.y + R.h / 2, 14, ic, col, l > 0, locked);
  petInk(K.name, R.x + 37, R.y + 18, locked ? '#a0a8b8' : '#f4ecd8', K.name.length > 12 ? 7 : 8);
  if (locked) {   // the unlock progress instead of paw prints
    const k = Math.min(1, (P.layerUses || 0) / K.need); ctx.fillStyle = '#160f09'; rrect(ctx, R.x + 38, R.y + 31, 62, 4, 2); ctx.fill();
    ctx.fillStyle = PET_FORM.col; if (k > 0) { rrect(ctx, R.x + 38, R.y + 31, Math.max(3, 62 * k), 4, 2); ctx.fill(); }
  } else for (let p = 0; p < K.max; p++) pawPrint(R.x + 43 + p * 12, R.y + 34, 1.5, p < l, p < l ? '#ffd25a' : '#5a6478');
  if (max) petInk('MAX', R.x + R.w - 7, R.y + R.h - 9, '#ffd25a', 7, 'right');
  else if (can) {
    const pk = 0.7 + 0.3 * Math.sin(now / 220); ctx.save(); ctx.globalAlpha = pk; ctx.fillStyle = '#ffd25a'; ctx.beginPath(); ctx.arc(R.x + R.w - 10, R.y + 10, 6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    petInk('+', R.x + R.w - 10, R.y + 9.6, '#2a1404', 9, 'center');
  }
}
// the panel under the grid: what the chosen skill does now, what the next level adds, and LEARN
function drawPetSkillDetail(P, key, now) {
  const D = PU_DETAIL, { K, l, max, locked, can } = petSkillState(P, key), [ic, col] = PET_SK_ICON[key];
  ctx.fillStyle = 'rgba(22,15,9,0.72)'; rrect(ctx, D.x, D.y, D.w, D.h, 5); ctx.fill();
  ctx.strokeStyle = goldFrameGrad(D.y, D.h); ctx.lineWidth = 1; rrect(ctx, D.x + 0.5, D.y + 0.5, D.w - 1, D.h - 1, 5); ctx.stroke();
  puSocket(D.x + 26, D.y + D.h / 2, 19, ic, col, l > 0, locked);
  const x = D.x + 54, tw = D.w - 54 - 80;
  drawPix(pixText(K.name, fontPx(11), 700, ['#fff6c8', '#ffd25a', '#d08a20'], '#2a1206'), x, D.y + 12, 'left');
  petInk(`Lv ${l} / ${K.max}`, D.x + D.w - 10, D.y + 12, '#c8d0e0', 7.5, 'right');
  const lines = [];
  if (locked) lines.push([`Unlocks after ${K.need} Layers with it beside you: ${Math.min(K.need, P.layerUses || 0)} / ${K.need}`, '#c8d0e0']);
  else if (key === 'transform' && l) { lines.push([K.desc(l, P), '#c8d0e0']); lines.push([P.formT > 0 ? `TRANSFORMED: ${Math.ceil(P.formT / 60000)} min left` : P.formCd > 0 ? `Resting: ready in ${Math.ceil(P.formCd / 60000)} min` : 'Ready: it may transform in any fight', '#ffa060']); }
  else { if (l) lines.push([`Now: ${K.desc(l, P)}`, '#c8d0e0']); if (!max) lines.push([`${l ? 'Next' : 'Learn it'}: ${K.desc(l + 1, P)}`, '#8fffb0']); }
  let y = D.y + 27;
  for (const [s, c] of lines) for (const t of wrap(s, tw, 7.5)) { petInk(t, x, y, c, 7.5, 'left', false); y += 10; }
  popupButton({ ...PU_LEARN, label: max ? 'MAXED' : locked ? 'LOCKED' : can ? 'LEARN' : P.dead ? 'REVIVE IT' : 'NO POINTS', primary: can, col: '#ffd860' }, now);
}

// ---- the dog's needs: hunger, a fallen dog, feeding and reviving
// Hunger drains 1 point every 5 s while the dog is out; an empty bowl halves its bite and it slowly loses HP. Feed it
// from the PARTNER menu (or let Auto Feast do it). When it falls it stays down until you spend 20 food on reviving it.
const PET_HUNGER_MS = 5000, PET_REVIVE_FOOD = 20;
const plainFoods = pr => Object.keys(pr.items || {}).filter(id => pr.items[id] > 0 && ITEMS[id] && (ITEMS[id].kind === 'crop' || ITEMS[id].kind === 'food'))
  .sort((a, b) => ITEMS[a].sell - ITEMS[b].sell);
const edibleCount = pr => Object.keys(pr.items || {}).filter(id => ITEMS[id] && ['crop', 'food', 'meal'].includes(ITEMS[id].kind)).reduce((t, id) => t + (pr.items[id] || 0), 0);
function payFood(pr, n) {
  if (edibleCount(pr) < n) return false;
  const ids = Object.keys(pr.items || {}).filter(id => ITEMS[id] && ['crop', 'food', 'meal'].includes(ITEMS[id].kind)).sort((a, b) => ITEMS[a].sell - ITEMS[b].sell);
  for (const id of ids) { const k = Math.min(n, pr.items[id]); addItem(pr, id, -k); n -= k; if (!n) break; }
  return true;
}
function feedPet(game, auto, kind = 'pet') {
  const pr = game.profile, P = petOf(pr, kind); if (!P || P.dead) return false;
  if (P.hunger >= 100) { if (!auto) game.toast(`Your ${petWord(kind)} is full`, '#c9c1a8'); return false; }
  const id = plainFoods(pr)[0];
  if (!id) { if (!auto) game.toast('No food to give it — crops, bread or meat', '#ff8a8a'); return false; }
  addItem(pr, id, -1); P.hunger = Math.min(100, P.hunger + (ITEMS[id].hunger || 10));
  game.toast(`${auto ? 'Auto Feast: f' : 'F'}ed your ${petWord(kind)} ${ITEMS[id].name} · hunger ${Math.round(P.hunger)}/100`, '#ffd27a');
  return true;
}
function revivePet(game, kind = 'pet') {
  const pr = game.profile, P = petOf(pr, kind); if (!P || !P.dead) return;
  const have = edibleCount(pr);
  if (have < PET_REVIVE_FOOD) { game.toast(`Reviving your ${petWord(kind)} takes ${PET_REVIVE_FOOD} food — you have ${have}`, '#ff8a8a'); return; }
  let need = PET_REVIVE_FOOD;   // the cheapest food goes first
  const ids = Object.keys(pr.items).filter(id => ITEMS[id] && ['crop', 'food', 'meal'].includes(ITEMS[id].kind)).sort((a, b) => ITEMS[a].sell - ITEMS[b].sell);
  for (const id of ids) { const k = Math.min(need, pr.items[id]); addItem(pr, id, -k); need -= k; if (!need) break; }
  P.dead = false; P.hunger = 100;
  game.toast(`Your ${petWord(kind)} is back on its feet!`, '#ffd27a'); game.save(); respawnDog(game, kind);
}
// once a second: hunger, starving, Auto Feast for the dog
function petTick(game, w, dt) { for (const k of petsOf(game.profile)) petTickOne(game, w, dt, k); }
function petTickOne(game, w, dt, kind) {
  const pr = game.profile, P = petOf(pr, kind); if (!P || P.dead) return;
  if (P.formCd > 0) P.formCd -= dt;
  if (P.formT > 0 && (P.formT -= dt) <= 0) petRevert(game, w, P);
  const d = petActor(w, kind); if (!d) return;
  P.hungerAcc = (P.hungerAcc || 0) + dt;
  const hungerMs = PET_HUNGER_MS / (1 - P.sk.light * 0.15);   // LIGHT EATER
  while (P.hungerAcc >= hungerMs) { P.hungerAcc -= hungerMs; P.hunger = Math.max(0, P.hunger - 1); }
  // TRANSFORMATION: now and again in a fight
  P.formRoll = (P.formRoll || 0) + dt;
  if (P.formRoll >= 1000) { P.formRoll = 0;
    if (P.sk.transform && !(P.formT > 0) && !(P.formCd > 0) && !w.peaceful && nearestEnemy(w, d, 150) && Math.random() < PET_FORM.chance) petTransform(game, w, d, P); }
  // QUICK MEND: it heals itself every second
  if (P.sk.mend && d.hp < d.maxHp && !d.dying) d.hp = Math.min(d.maxHp, d.hp + d.maxHp * petMendPct(P.sk.mend) / 100 * dt / 1000);
  // HEALING LICK: when you are hurt and it is beside you, it licks your wounds — more, and more often, each level
  const hl = P.sk.heal, owner = w.player;
  if (hl && (d.healT = (d.healT || 0) - dt) <= 0 && owner && !owner.dead && owner.hp < owner.maxHp * 0.9 && dist(d, owner) < 90) {
    d.healT = petHealSec(hl) * 1000;
    const amt = Math.round(owner.maxHp * petHealPct(hl) / 100);
    heal(w, owner, amt, true);
    floatText(w, owner.x, owner.y - 46, `+${amt} ♥`, '#8fffb0', 8);
    for (let i = 0; i < 6; i++) w.particles.push({ x: d.x, y: d.y - 10, vx: (owner.x - d.x) * 2 + rand(-20, 20), vy: (owner.y - d.y) * 2 - 40 + rand(-20, 20), t: 0, life: 520, col: i % 2 ? '#ff9ab8' : '#8fffb0', size: 2, drag: 0.92 });
    w.rings.push({ x: owner.x, y: owner.y, r: 18, t: 0, col: '#8fffb0' });
  }
  if (d.form && (d.howlT = (d.howlT || 0) - dt) <= 0) {   // Beast Soul: a howl that blasts the foes around it
    d.howlT = 2200;
    const foes = enemiesOf(w, d).filter(o => dist(o, d) < 60);
    if (foes.length) {
      w.rings.push({ x: d.x, y: d.y, r: 56, t: 0, col: PET_FORM.col }, { x: d.x, y: d.y, r: 34, t: -90, col: PET_FORM.mote });
      floatText(w, d.x, d.y - 40, 'HOWL!', PET_FORM.mote, 8);
      strike(w, d, d.x, d.y, 60, 60, { base: d.atk * 1.2, el: 'fire', spell: true, pop: 140, push: 70 });
    }
  }
  d.hungerMul = P.hunger <= 0 ? 0.5 : 1;   // an empty bowl: half bite…
  if (P.hunger <= 0 && !d.dying) d.hp = Math.max(1, d.hp - d.maxHp * 0.01 * dt / 1000);   // …and it slowly weakens
  P.feedT = (P.feedT || 0) + dt;
  if (P.feedT > 1000) { P.feedT = 0; const L = (pr.farmer && pr.farmer.sk && pr.farmer.sk.autoEat) || 0; if (L && P.hunger < autoEatAt(L)) feedPet(game, true, kind); }
}
// over the dog's head: just its HP as a small ring (green, red when low); hunger and level live on its HUD button
function drawPetBars(a, y) {
  if (a.netOf) { drawNetPetBars(a, y); return; }   // (a co-op friend's: netpets.js)
  if (a.heroPartner) { drawPartnerBars(a, y); return; }
  const P = window.GAME && petOf(GAME.profile, a.petKind); if (!P) return;
  if (a.form) drawBeastSoul(a, y);
  const cy = y - (a.h || 19) * (a.scale || 1) - 6, hp = Math.max(0, Math.min(1, a.hp / a.maxHp));
  drawMiniCapsule(a.x, cy - 3, 16, hp);   // (a small capsule like the other companions': world.js)
}
// BEAST SOUL, the hound's own Layer: an ember-orange ground glow, flickering flame tongues round its feet and paw-print
// motes drifting up
function drawBeastSoul(a, y) {
  const now = performance.now();
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, 22); g.addColorStop(0, `rgba(${PET_FORM.glow},0.5)`); g.addColorStop(1, `rgba(${PET_FORM.glow},0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(a.x, a.y, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 6; i++) {   // flame tongues
    const an = i / 6 * Math.PI * 2 + now / 600, fx = a.x + Math.cos(an) * 12, fy = a.y + Math.sin(an) * 4, hgt = 6 + 4 * Math.sin(now / 90 + i * 1.7);
    ctx.fillStyle = i % 2 ? PET_FORM.col : PET_FORM.mote; ctx.globalAlpha = 0.65;
    ctx.beginPath(); ctx.moveTo(fx - 2, fy); ctx.quadraticCurveTo(fx, fy - hgt * 1.3, fx + 2, fy); ctx.fill();
  }
  for (let i = 0; i < 4; i++) {   // paw motes
    const k = ((now / 1600) + i / 4) % 1, px = Math.round(a.x - 10 + i * 7 + Math.sin(k * 6 + i) * 2), py = Math.round(a.y - 4 - k * 34);
    ctx.globalAlpha = Math.sin(k * Math.PI) * 0.9; ctx.fillStyle = PET_FORM.mote;
    ctx.fillRect(px, py, 2, 2); ctx.fillRect(px - 2, py - 2, 1, 1); ctx.fillRect(px, py - 3, 1, 1); ctx.fillRect(px + 2, py - 2, 1, 1);
  }
  ctx.restore();
}
// the dog sniffs out black holes: a violet paw arrow on the ground round the hero, pointing to the nearest open one
const HOLE_SNIFF_M = 100;   // how far away the hound can smell a black hole
function drawHoleCompass(w, now) {
  const P = window.GAME && petOf(GAME.profile); if (!P || P.dead || !w.caves || !w.actors.some(a => a.pet && !a.dead)) return;
  const p = w.player; let best = null, bd = Infinity;
  for (const c of w.caves) if (c.open) { const d = Math.hypot(c.x - p.x, c.y - p.y); if (d < bd) { bd = d; best = c; } }
  if (!best || bd < 170 || bd / T > HOLE_SNIFF_M) return;   // only within HOLE_SNIFF_M metres (and not once you are on top of it)
  // a bold violet arrow on a ring well clear of the hero (drawn over everyone), its tip nudging toward the hole, with
  // the distance on a dark pill beside it
  const an = Math.atan2(best.y - p.y, best.x - p.x), r = 46 + Math.sin(now / 260) * 3, cx0 = p.x, cy0 = p.y - 12;
  const ax = cx0 + Math.cos(an) * r, ay = cy0 + Math.sin(an) * r * 0.7, pulse = 0.8 + 0.2 * Math.sin(now / 200);
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(an);
  ctx.shadowColor = '#b06bff'; ctx.shadowBlur = 6 * RES;
  const arrow = s => { ctx.beginPath(); ctx.moveTo(12 * s, 0); ctx.lineTo(-6 * s, -8 * s); ctx.lineTo(-2 * s, 0); ctx.lineTo(-6 * s, 8 * s); ctx.closePath(); };
  ctx.fillStyle = '#302014'; arrow(1.25); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = `rgba(200,140,255,${pulse})`; arrow(1); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-3, -5); ctx.lineTo(-1, -1); ctx.closePath(); ctx.fill();
  ctx.restore();
  const s = `🐾 black hole · ${Math.round(bd / T)} m`, tw = textW(s, 6) + 10, lx = ax, ly = ay + (Math.sin(an) > 0.3 ? 14 : -14);
  ctx.fillStyle = 'rgba(40,26,17,0.85)'; rrect(ctx, lx - tw / 2, ly - 5.5, tw, 11, 5.5); ctx.fill();
  ctx.strokeStyle = '#b06bff'; ctx.lineWidth = 0.8; rrect(ctx, lx - tw / 2 + 0.4, ly - 5.1, tw - 0.8, 10.2, 5.1); ctx.stroke();
  text(s, lx, ly + 0.3, '#ecd8ff', 6);
}

// ---- the dog's own HUD button, left of the skill bar: a round gold socket with the hound in it, its HP as the outer
// ring and its hunger as the inner one, its level, the N key; greyed with REVIVE when it has fallen. Click: PARTNER.
const DOG_BTN = { x: 142, y: VH - 39, yUp: VH - 66, r: 14 };
function drawDogButton(game, now) { petsOf(game.profile).forEach((k, i) => drawPetButton(game, now, k, i)); }
function drawPetButton(game, now, kind, slot) {
  const pr = game.profile, P = petOf(pr, kind), w = game.world; if (!P || !w || game.menu) return;
  // (2026-11-27, the user: "pet and level card slot over lap": the level slot, lvslot.js, sits where this button was; with a level
  // card set, the button moves up above it, its N key clear of the slot's top edge)
  const r = DOG_BTN.r, y = typeof lvCard === 'function' && lvCard(pr) ? DOG_BTN.yUp : DOG_BTN.y, x = DOG_BTN.x - slot * 40, d = petActor(w, kind), hp = P.dead ? 0 : d ? d.hp / d.maxHp : 1;
  const hov = Math.hypot(mouse.x - x, mouse.y - y) < r + 3;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 4 * RES; ctx.shadowOffsetY = 1.5 * RES;
  const rim = ctx.createLinearGradient(0, y - r - 4, 0, y + r + 4); rim.addColorStop(0, '#fff2b8'); rim.addColorStop(0.5, '#e0a63a'); rim.addColorStop(1, '#8a5210');
  ctx.fillStyle = rim; ctx.beginPath(); ctx.arc(x, y, r + 4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  const well = ctx.createRadialGradient(x, y - 4, 2, x, y, r + 2); well.addColorStop(0, P.dead ? '#3a3440' : '#3a2a18'); well.addColorStop(1, '#0e0806');
  ctx.fillStyle = well; ctx.beginPath(); ctx.arc(x, y, r + 2, 0, Math.PI * 2); ctx.fill();
  // HP (outer) and hunger (inner) rings
  const ring = (rr, frac, col, wd) => { ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = wd; ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.stroke();
    if (frac > 0) { ctx.strokeStyle = col; ctx.beginPath(); ctx.arc(x, y, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, frac)); ctx.stroke(); } };
  ring(r + 1, hp, hp > 0.3 ? '#5ad84a' : '#ff5a4a', 2.2); ring(r - 2.2, P.hunger / 100, P.hunger > 30 ? '#ffb040' : '#ff6a3a', 1.6);
  // the hound
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r - 3.5, 0, Math.PI * 2); ctx.clip();
  if (P.dead) ctx.filter = 'grayscale(1) brightness(0.6)'; else if (kind === 'wolf') ctx.filter = WOLF_FILTER; else if (kind === 'drake' && drakeHatched(P)) ctx.filter = DRAKE.stages[drakeStage(P)].glow;
  if (kind === 'drake' && !drakeHatched(P)) drawDrakeEgg(x, y, 0.62); else monsterPreview(DOG_SP, x - 10, y - 11, 20, 20, 0, 0, 'idle'); ctx.restore();   // (a still portrait: it doesn't breathe)
  if (P.dead) { text('REVIVE', x, y + 1, '#ff9a8a', 5.5); }
  if (hov) { ctx.strokeStyle = `rgba(255,240,180,${0.6 + 0.3 * Math.sin(now / 200)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, r + 4.5, 0, Math.PI * 2); ctx.stroke(); }
  // level badge and key
  ctx.fillStyle = '#302014'; ctx.beginPath(); ctx.arc(x + r - 1, y - r + 2, 5, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#e0a63a'; ctx.lineWidth = 0.8; ctx.stroke();
  text(String(P.lv), x + r - 1, y - r + 2.4, '#ffe9a8', 5);
  if (P.pts > 0) { ctx.fillStyle = `rgba(143,255,176,${0.7 + 0.3 * Math.sin(now / 200)})`; ctx.beginPath(); ctx.arc(x - r + 1, y - r + 2, 2.5, 0, Math.PI * 2); ctx.fill(); }   // points to spend
  if (!slot) keyGem('N', x - 4, y + r + 5);
  if (clicked(x - r - 4, y - r - 4, (r + 4) * 2, (r + 4) * 2)) game.openMenu(petMenu(kind));
}

// let a pet go: it leaves for good (its card goes back to your collection), and its place is free for another
function releasePet(game, kind) {
  const pr = game.profile, P = pr[kind]; if (!P) return; const w = game.world;
  if (w) for (const a of w.actors) if (a.pet && a.petKind === kind && a.owner === w.player) { a.remove = true; w.rings.push({ x: a.x, y: a.y, r: 20, t: 0, col: '#ffd27a' }); }
  delete pr[kind]; game.toast(`Your ${petWord(kind)} runs off into the Wilds. Farewell!`, '#ffd27a'); game.save();
  const left = petsOf(pr); game.closeMenu(); if (left.length) game.openMenu(petMenu(left[0]));
}
// a new pet only when there is room (three at most)
function petRoom(game) { const pr = game.profile; if (petsOf(pr).length < PET_MAX) return true; game.toast(`You already have ${PET_MAX} pets. Let one go first (N, then L)`, '#ff9a7a'); return false; }

;
// ==== js/wanderers.js ====
'use strict';
// WANDERERS: each trip out, every zone gets two travellers — villagers far from home, marked with a gold "!" — in two
// random areas of the zone, never next to each other. Walk up and press Enter for something random:
//   BLESSING    a permanent boost (ATK, max HP, DEF or crit), bigger in the later zones          ~45%
//   GEAR        a high-grade piece of gear (the zone's top rank +1), dropped at your feet         ~40%
//   QUEST       now and then a BLACK HOLE QUEST, only done inside a black hole                    ~15%
// Black hole quests: you carry up to three; they show in the quest tracker (violet), and the reward (gold, coins and
// a card) comes the moment the boss falls.
//   SLAY        defeat a black hole boss
//   RANKED      defeat a black hole boss of rank X or higher (let the hole feed first)
//   SWIFT       defeat a black hole boss within 60 s of stepping in
//   UNSCATHED   defeat a black hole boss without dropping below half HP

const WANDER_NPCS = ['101', '102', '103', '105', '106', '108', '109', '110', '112', '113', '114', '115', '117', '118', '119', '121', '124', '125', '126', 'z044', 'z048', 'z075', 'z079', 'z082', 'z084', 'z085', 'z113', 'z116', 'z117', '131'];
const HOLE_QUESTS = {
  slay:      { title: 'Into the Dark',    line: () => 'Defeat a black hole boss' },
  ranked:    { title: 'Fed to the Brim',  line: q => `Defeat a rank ${RANKS[q.rank]}+ black hole boss` },
  swift:     { title: 'In and Out',       line: () => 'Defeat a black hole boss within 60 s' },
  unscathed: { title: 'Not a Scratch',    line: () => 'Defeat a black hole boss above half HP' },
};
const HOLE_QUEST_MAX = 3;
// the permanent blessings a traveller can grant (pr.perm, added to your stats in profileStats); bigger in later zones
const BLESSINGS = [
  { k: 'atk', amt: z => 1 + z, fmt: v => `+${v} ATK` },
  { k: 'hp', amt: z => 12 + z * 10, fmt: v => `+${v} max HP` },
  { k: 'def', amt: z => 1 + z, fmt: v => `+${v} DEF` },
  { k: 'crit', amt: z => 1, fmt: v => `+${v}% crit` },
];
function permStats(pr, st) { const P = pr.perm; if (!P) return; for (const k in P) st[k] = (st[k] || 0) + P[k]; }
const WANDER_LINES = {
  give: ['A black hole swallowed my caravan. Go in and {q} — please!', 'They say heroes are made inside black holes. Prove it: {q}.',
         'I will pay well if you {q}. Only the brave come back out.'],
  full: ['You already carry three such tasks — finish one first.'],
  gear: ['I have no use for this any more. Take it — it is fine work.', 'Found this in a ruin. It will serve you better than me.'],
  bless: ['Kneel, hunter… there. A blessing from the old ways — it will never leave you.', 'Let me share a little of my strength. Keep it always.'],
  done: ['Safe travels, hunter.', 'Thank you again!', 'May the dark spit you back out.'],
};
const wanderName = id => { const c = NPC_CARDS && NPC_CARDS['n' + id]; return c ? c[1] : 'Traveller'; };

function updateWanderers(game, w, dt) {
  if (!w.overworld || w.interior) return;
  w.wanderT = (w.wanderT || 0) - dt; if (w.wanderT > 0) return; w.wanderT = 500;
  const p = w.player, R = regionAt(p.x);
  w.wanderers = w.wanderers || {}; w.wanderPlan = w.wanderPlan || {};
  if (inTown(p.x)) { w.wanderers = {}; w.wanderPlan = {}; return; }   // back home: a fresh set next trip
  if (!R || R.zone < 0) return;
  if (!w.wanderPlan[R.zone]) {   // this trip's two areas for the zone: random, at least one area apart
    const keys = zoneRegions(R.zone).filter(q => !q.subOf).sort((a, b) => a.ox - b.ox).map(q => q.key);
    const a = randi(0, keys.length - 1); let b = a;
    for (let k = 0; k < 40 && Math.abs(b - a) < 2; k++) b = randi(0, keys.length - 1);
    w.wanderPlan[R.zone] = Math.abs(b - a) >= 2 ? [keys[a], keys[b]] : [keys[a]];
  }
  if (!w.wanderPlan[R.zone].includes(R.key) || w.wanderers[R.key]) return;
  for (let k = 0; k < 80; k++) {   // somewhere open in this area
    const x = (R.ox + rand(3, R.w - 3)) * T, y = (R.oy + rand(3, R.h - 3)) * T;
    if (!mapReach(w.map, x, y) || w.blocked(x, y) || w.blocked(x, y - 10) || Math.hypot(x - p.x, y - p.y) < 90) continue;
    const id = pick(WANDER_NPCS.filter(i => D.npcs[i])), a = baseActor('npc', 2, x, y);
    Object.assign(a, { npc: id, label: wanderName(id), h: 26, home: { x, y }, ai: { t: rand(0, 2000), still: true },   // (they stand where you find them: some travellers' walking frames leave their gear floating)
      wanderer: { done: false, zone: R.zone, key: R.key }, marker: '#ffd23f' });
    w.actors.push(a); w.wanderers[R.key] = a;
    return;
  }
  w.wanderers[R.key] = 'none';
}
function nearWanderer(w) {
  const p = w.player; let best = null, bd = 34;
  for (const a of w.actors) if (a.wanderer && !a.remove) { const d = dist(a, p); if (d < bd) { bd = d; best = a; } }
  return best;
}
function makeHoleQuest(zone, from) {
  const kind = pick(Object.keys(HOLE_QUESTS)), Z = ZONES[zone];
  const q = { kind, from, zone, rank: Math.min(9, Z.ranks[0] + 2), gold: 120 + zone * 90, coins: 1 + zone, cardRank: Math.min(9, Z.ranks[0] + 1) };
  q.title = HOLE_QUESTS[kind].title; q.line = HOLE_QUESTS[kind].line(q);
  return q;
}
function wandererInteract(game, w) {
  const a = nearWanderer(w); if (!a) return false;
  const W = a.wanderer, pr = game.profile, p = w.player;
  a.dir = dirTo(p.x - a.x, p.y - a.y);
  if (W.done) { game.openDialog(a.label, pick(WANDER_LINES.done), null); return true; }
  pr.holeQuests = pr.holeQuests || [];
  const roll = Math.random(), z = W.zone;
  W.done = true; a.marker = null;
  if (roll < 0.15 && pr.holeQuests.length < HOLE_QUEST_MAX) {   // now and then: a black hole quest
    const q = makeHoleQuest(z, a.label); pr.holeQuests.push(q);
    game.openDialog(a.label, pick(WANDER_LINES.give).replace('{q}', q.line.charAt(0).toLowerCase() + q.line.slice(1)), null);
    game.toast(`BLACK HOLE QUEST: ${q.line} · reward ${q.gold} G, ${q.coins} coin${q.coins > 1 ? 's' : ''} and a card`, '#c890ff');
  } else if (roll < 0.55) {   // high-grade gear
    const g = makeGear(pick(GEAR_SLOTS), Math.min(9, ZONES[z].ranks[1] + 1), pr.cls);
    w.drops.push({ kind: 'gear', item: g, x: p.x, y: p.y + 8 });
    game.openDialog(a.label, pick(WANDER_LINES.gear), null);
    game.toast(`${a.label} gave you ${g.name} [${RANKS[g.tier]}]`, rankColor(g.tier));
  } else {   // a permanent blessing
    const B = pick(BLESSINGS), v = B.amt(z);
    pr.perm = pr.perm || {}; pr.perm[B.k] = (pr.perm[B.k] || 0) + v; game.refreshPlayer();
    w.rings.push({ x: p.x, y: p.y, r: 30, t: 0, col: '#ffd23f' });
    game.openDialog(a.label, pick(WANDER_LINES.bless), null);
    game.toast(`Blessing: ${B.fmt(v)} — permanent!`, '#ffd23f');
  }
  game.save();
  return true;
}
// a black hole boss fell (called from inside the hole): pay out every quest it satisfies
function holeQuestBossKill(game, w, rank, m) {
  const pr = game.profile; if (!pr.holeQuests || !pr.holeQuests.length) return;
  const ok = q => q.kind === 'slay' || (q.kind === 'ranked' && rank >= q.rank) || (q.kind === 'swift' && (w.caveTime || 0) <= 60000) || (q.kind === 'unscathed' && (w.minHpFrac ?? 1) >= 0.5);
  const done = pr.holeQuests.filter(ok);
  pr.holeQuests = pr.holeQuests.filter(q => !ok(q));
  done.forEach((q, i) => {
    pr.gold = (pr.gold || 0) + q.gold; pr.coins = (pr.coins || 0) + q.coins;
    const pool = ZONES[q.zone].mobs.filter(id => D.monsters[id]);
    w.drops.push({ kind: 'card', item: makeCard(pick(pool), q.cardRank), x: m.x + (i - 1) * 14, y: m.y + 10 });
    game.toast(`QUEST COMPLETE · ${q.title}: +${q.gold} G, +${q.coins} coin${q.coins > 1 ? 's' : ''} and a card (from ${q.from})`, '#ffd23f');
  });
}
// world-space: the talk prompt over a traveller you are standing by
function drawWandererPrompt(w) {
  const a = nearWanderer(w); if (!a) return;
  text(a.wanderer.done ? 'Enter: talk' : 'Enter: talk  !', a.x, a.y - 48, '#ffe9a8', 7);
}

;
// ==== js/story.js ====
'use strict';
// GRANDPA: the first time you head out on an adventure, your grandfather is waiting just before the first bridge out
// of Hearthvale. Rent is due, so he does what he swore he never would and unlocks your full potential (a talk, no
// EXP), and he hands over 300 G for supplies (the rest of the rent is on you). Once per save (pr.grandpa).

const GRANDPA = { npc: '107', name: 'Grandpa', gold: 300 };
const GRANDPA_LINES = [
  'There you are! Before you cross that bridge… sit down a moment, kid.',
  'The landlord came by again. RENT IS DUE. And you, my dear grandchild, are going to pay it.',
  'So I am doing what I swore I would never do. I am unlocking your full potential. Hold still!',
  'Ha! Feel that? That is the power of our family. But power is nothing if you do not know how to use it — you will have to learn that yourself.',
  'And listen: it is rough out there. Monsters, black holes, worse. Do not get cocky, and come home when you are hurt.',
  'Here is 300 G for supplies — the rest of the rent is on you. Now get out there and hunt!',
];
// the first bridge out of town: the easternmost one (Hearthvale sits at the world's east end)
function firstBridge() {
  const B = (WILDS.bridges || []).filter(Boolean); if (!B.length) return null;
  return B.reduce((a, b) => (b.x1 > a.x1 ? b : a));
}
function grandpaTick(game, w, dt) {
  const pr = game.profile; if (!pr || pr.grandpa || !w.overworld || w.interior || game.menu) return;
  // LIST2 item 1: a new hero on Grandpa's errand (firstday.js) meets him by the front door instead; his errand-done talk says
  // the useful parts of this one and sets pr.grandpa, so this bridge Grandpa never comes for them
  if (pr.firstDay && pr.firstDay.step !== 'done') return;
  const B = firstBridge(); if (!B) return;
  const p = w.player, bx = (B.x1 + 1) * T, by = B.y * T + 12;
  if (p.x < bx - 40 || p.x > bx + 320 || Math.abs(p.y - by) > 260) return;   // only on the way to the bridge
  let g = w.actors.find(a => a.grandpa);
  if (!g) {   // he waits at the bridgehead
    const at = findOpen(w, bx + 34, by);
    g = baseActor('npc', 2, at.x, at.y);
    Object.assign(g, { npc: GRANDPA.npc, label: GRANDPA.name, h: 26, home: { x: at.x, y: at.y }, ai: { t: 0, still: true }, grandpa: true, marker: '#ffd23f' });
    w.actors.push(g);
  }
  if (dist(g, p) > 64) return;
  g.dir = dirTo(p.x - g.x, p.y - g.y);
  const m = dialogMenu(GRANDPA.name, GRANDPA_LINES[0], null);
  m.pages = GRANDPA_LINES.slice(1);
  m.onDone = () => {
    pr.grandpa = true;
    pr.gold = (pr.gold || 0) + GRANDPA.gold;
    w.rings.push({ x: p.x, y: p.y, r: 40, t: 0, col: '#ffd23f' }, { x: p.x, y: p.y, r: 24, t: -120, col: '#ffffff' });
    game.toast(`Grandpa unlocked your full potential! +${GRANDPA.gold} G — rent is due, hunter`, '#ffd23f');
    g.marker = null; g.leaveT = 2500;
    game.save();
  };
  game.openMenu(m);
}
// after the talk he heads home (fades out), and calls back over his shoulder: he is keeping your dog until you farm
const GRANDPA_DOG_LINES = [
  'Oh! One more thing, kid — I am keeping your dog until you prove you can feed it.',
  'Grow some crops on the farm beside the house. When you reach Farm Level 2, put a point into LOYAL HOUND at the Farm Board, and I will bring the pup back to you.',
];
function grandpaFade(game, w, dt) {
  const g = w.actors.find(a => a.grandpa && a.leaveT != null); if (!g) return;
  g.leaveT -= dt; g.alpha = Math.max(0, Math.min(1, g.leaveT / 1000));
  if (g.leaveT <= 0 && !game.menu) {
    g.remove = true;
    const m = dialogMenu('Grandpa (calling from the road)', GRANDPA_DOG_LINES[0], null); m.pages = GRANDPA_DOG_LINES.slice(1);
    game.openMenu(m);
  }
}

;
//# sourceMappingURL=zch_05.js.map
