'use strict';
// CLIFFS WITHOUT SQUARES (2026-12-28, the user, of the raised squares with steps: "Yes, reshape them"). plateaus.js still lays each piece of high
// ground as a rectangle, so that every random roll after it stays as it was; once the land is finished this cuts the corners the way the
// original maps do (read tile for tile off z0, z1 and z3e): the back corners step down with a plain joint, the front corners slant one tile at a
// time (pieces 90-93, 100 and 103); the ice has no slanted pieces, so its front steps back in blocks. It only ever takes away from the old
// rectangle: the stairs, the chest and the cave door in its face (rockcaves.js) keep their spots. Each has a random stream of its own.
//   P.cells  1 where the high ground (or its cliff) is, 0 where a corner was cut off      P.foot  each column's first row of floor below its face
//   P.top    each column's rim row                                                        P.face  each column's first face row
const CSHAPE = { on: true, n: 0 };
{
  const add = (n, q) => { const S = PLAT_SETS[n]; if (S) S.cut = q; };
  const slant = f => ({ down: [f(91), f(90), f(100)], up: [f(92), f(93), f(103)] });
  add(1, slant(t => t)); add(3, slant(DP)); add(209, slant(IP));
  add(6, { joint: [18, 17] });
}
// the columns the cave door of this high ground stands in (rockcaves.js rcCaves: the same draw), kept flat and at the front
function cshapeCave(P) {
  const ri = regionIndexAt(P.x * T + 8), s = 'rc' + ri; let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }   // (rockcaves.js rcHash, which loads later)
  const r = seededRng((h ^ WORLD_SEED) >>> 0), cols = [];
  for (const gap of [3, 2]) { for (let c = P.x + 2; c <= P.x + P.w - 4; c++) if (c + 1 < P.sx - gap + 2 || c > P.sx + gap) cols.push(c); if (cols.length) break; }
  if (!cols.length) return []; const c0 = Math.floor(r() * cols.length), c = cols[c0] - P.x; return [c, c + 1];
}
function cshapeOne(P, rnd) {
  const R = platRegion(P); if (!R) return; const M = regMap(R), S = PLAT_SETS[M.tileset]; if (!S || !S.cut) return;
  const { w, h, f: F } = P, x0 = P.x - R.ox, y0 = P.y - R.oy, sx = P.sx - P.x, ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), alt = (a, i) => a[i % a.length];
  const keep = new Set([sx - 1, sx, sx + 1, sx + 2, ...cshapeCave(P)]), room = h - F - 2, t0 = h - F, floor = (M.ground[(y0 + 2) * M.w + x0 + sx] & 0xff) - 1;
  // 1. the outline: how far each side is cut in at the back (Lx, Rx: per row) and how high the face stands (t: per column)
  const t = Array(w).fill(t0), kind = Array(w).fill('flat'), back = [], slants = !!S.cut.down;
  for (const side of [0, 1]) {
    const at = c => side ? w - 1 - c : c; let free = 0; while (free + 1 < w && !keep.has(at(free + 1))) free++;   // (columns beside the corner that may move)
    const most = Math.min(slants ? 3 : 2, room - 1); let up = Math.max(0, Math.min(most, ri(1, 3)));
    if (slants) {
      let k = 0, cols = []; for (let c = 1; c <= free && k < up; c++) if (c === 1 ? rnd() < 0.7 : rnd() < 0.75 || free - c < up - k) { cols.push(c); k++; }
      up = k; let lift = up; t[at(0)] = t0 - lift;
      for (let c = 1; c <= free; c++) { t[at(c)] = t0 - lift; if (cols.includes(c)) { kind[at(c)] = side ? 'up' : 'down'; lift--; } }
    } else {   // the ice: a block of the front stands back, one or two tiles
      const n = Math.min(free, ri(2, 4)); if (n >= 2 && up) { for (let c = 0; c < n; c++) t[at(c)] = t0 - up; kind[at(n)] = side ? 'blockR' : 'blockL'; } else up = 0;
    }
    // the back corner: 1-3 steps, each one or two tiles in
    const steps = Math.max(1, Math.min(room - up, ri(1, 3))), E = Array(h).fill(0); let e = 0; const far = Math.max(1, (side ? w - 1 - (sx + 1) : sx) - 2);
    for (let y = steps - 1; y >= 0; y--) { e = Math.min(far, e + ri(1, 2)); E[y] = e; } back.push(E);
  }
  const Lx = y => back[0][y], Rx = y => w - 1 - back[1][y], cells = new Uint8Array(w * h), walls = PLAT.walls;
  const put = (x, y, c, solid) => {
    const i = (y0 + y) * M.w + x0 + x, g = c.g == null ? floor : c.g, o = c.o == null ? -1 : c.o, wi = (R.oy + y0 + y) * WILDS.w + R.ox + x0 + x;
    M.ground[i] = (g + 1) | (solid << 8); M.overlay[i] = o >= 0 ? o + 1 : 0; M.solid[i] = solid; M.reach[i] = solid ? 0 : 1; WILDS.solid[wi] = solid; if (WILDS.reach) WILDS.reach[wi] = solid ? 0 : 1;
    if (solid) walls.add(wi); else walls.delete(wi);
  };
  // (a side piece is laid over the ground, not as the ground: the first two zones' newer grass, world.js GROUND088, then shows round it; it was a pale strip)
  const side = (L, y) => { const c = alt(L, y); return c.o == null ? PC(undefined, c.g) : c; };
  const foot = t.map((v, x) => v + F + (kind[x] === 'down' || kind[x] === 'up' ? 1 : 0)), top = t.map((_, x) => { let y = 0; while (x < Lx(y) || x > Rx(y)) y++; return y; }), cut = [];
  const deco = new Map(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y0 + y) * M.w + x0 + x; if (!M.solid[i] && (M.overlay[i] & 0xff)) deco.set(y * w + x, (M.overlay[i] & 0xff) - 1); }   // (its flowers)
  // 2. the pieces
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (y >= t0 && (x === sx || x === sx + 1)) { cells[y * w + x] = 1; continue; }   // the stairs stay as they are
    if (x < Lx(y) || x > Rx(y) || y >= foot[x]) { cut.push([x, y]); continue; }
    cells[y * w + x] = 1; const L = x === Lx(y), Q = x === Rx(y), k = y - t[x], K = kind[x];
    if (k >= 0) {   // the face
      if (K === 'down' || K === 'up') { put(x, y, PC(undefined, S.cut[K][k]), 1); continue; }
      const endL = x === 0 || K === 'blockL', endR = x === w - 1 || K === 'blockR', next = endL ? kind[x + 1] : endR ? kind[x - 1] : '';
      if (slants && k === F - 1 && endL && next === 'down') put(x, y, PC(undefined, S.cut.down[2]), 1);
      else if (slants && k === F - 1 && endR && next === 'up') put(x, y, PC(undefined, S.cut.up[2]), 1);
      else put(x, y, endL ? S.face[k].l : endR ? S.face[k].r : alt(S.face[k].m, x), 1);
      continue;
    }
    if (y === top[x]) {   // the rim along the back, a step at each corner
      put(x, y, L ? S.top.l : Q ? S.top.r : alt(S.top.m, x), 1); continue;
    }
    if (L) { put(x, y, side(S.sideL, y), 1); continue; }
    if (Q) { put(x, y, side(S.sideR, y), 1); continue; }
    if (K === 'blockL' && y >= t[x - 1]) { put(x, y, side(S.sideL, y), 1); continue; }
    if (K === 'blockR' && y >= t[x + 1]) { put(x, y, side(S.sideR, y), 1); continue; }
    const jl = y > 0 && y === top[x] + 1 && x === Lx(y - 1) && Lx(y) < x, jr = y > 0 && y === top[x] + 1 && x === Rx(y - 1) && Rx(y) > x;
    put(x, y, S.cut.joint && (jl || jr) ? PC(undefined, S.cut.joint[jl ? 0 : 1]) : deco.has(y * w + x) ? PC(undefined, deco.get(y * w + x)) : PC(), 0);
  }
  // 3. the corners cut off are the ground below again (reached where the ground beside them is)
  M.cliffWas = M.cliffWas || new Set();   // (openplaces.js opBoxAt: the waystones keep off these, so none moves)
  for (const [x, y] of cut) { const i = (y0 + y) * M.w + x0 + x; if (M.solid[i]) M.cliffWas.add(i); put(x, y, PC(), 0); M.reach[i] = 0; if (WILDS.reach) WILDS.reach[(R.oy + y0 + y) * WILDS.w + R.ox + x0 + x] = 0; }
  if (S.base) for (let x = 0; x < w; x++) if (x < sx || x > sx + 1) {   // the ice's shadow lies at the new foot
    const i = (y0 + h) * M.w + x0 + x, c = PC(undefined, x === 0 || kind[x] === 'blockL' ? S.base.l : x === w - 1 || kind[x] === 'blockR' ? S.base.r : alt(S.base.m, x));
    if (foot[x] < h) { M.overlay[i] = 0; put(x, foot[x], c, 0); } else M.overlay[i] = c.o + 1;
  }
  for (let go = true; go;) { go = false; for (const [x, y] of cut) { const i = (y0 + y) * M.w + x0 + x; if (M.reach[i]) continue; if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const j = i + a + b * M.w, X = x + a, Y = y + b; return M.reach[j] && !M.solid[j] && !(X >= 0 && Y >= 0 && X < w && Y < h && cells[Y * w + X]); })) { M.reach[i] = 1; if (WILDS.reach) WILDS.reach[(R.oy + y0 + y) * WILDS.w + R.ox + x0 + x] = 1; go = true; } } }
  // 4. what stood on it: pines keep to the top, a row in from the rim; bushes keep back from the new edge; the flowers follow the foot
  M.objB = M.objB.filter(o => {
    const x = Math.floor(o[2] / T) - x0, y = Math.floor(o[3] / T) - y0; if (x < 0 || x >= w || y < 0 || y > h) return true;
    if (y === h) { if (foot[x] < h) o[3] -= (h - foot[x]) * T; return true; }
    if (y >= t0) return true;
    const lo = top[x] + 1, hi = t[x] - 2, L = x <= Lx(Math.max(y, lo)) , Q = x >= Rx(Math.max(y, lo)); if (hi < lo || L || Q) return false;
    const ny = Math.max(lo, Math.min(hi, y)); o[3] += (ny - y) * T; return true;
  });
  P.cells = cells; P.foot = foot; P.top = top; P.face = t; CSHAPE.n++;
}
function* cliffShapes() {
  for (const P of PLAT.list) { yield; cshapeOne(P, seededRng((WORLD_SEED ^ Math.imul(P.x + 7, 0x9e3779b1) ^ Math.imul(P.y + 3, 0x85ebca6b)) >>> 0)); }
}
// (?boxes=1 on the test port 8768: the old squares, to compare)
if (CSHAPE.on && !(location.port === '8768' && /[?&]boxes=1/.test(location.search))) {
  const it = cliffShapes(); if (!(window.zchBootJob && zchBootJob('cliffshapes', it))) { try { for (let r = it.next(); !r.done; r = it.next()) {} } catch (e) { console.warn('cliffshapes:', e); } }
}
