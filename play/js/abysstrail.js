'use strict';
// THE HUNTER'S TRAIL (2026-12-28, the user: "i wanted a mini advemture and then we can just repeate it not walking ledt and right", "i wanted
// no limit to the climb", BUILD IT). The Abyss Tower's floors are no longer stone rooms with doors side by side: five floors are one walk up a
// night forest, from Odo's camp to the Warden's ground, and past the Warden the walk begins again, harder, for ever. The map is always the same,
// so you learn it; what waits on it changes (abysspath.js).
//   LEG 1 the camp, a fork, the first glade     LEG 2 the broken bridge: its planks lie in one of three nooks     LEG 3 a fork of three ways
//   LEG 4 a fork that can hold the wrong way, the ruins and a hidden chest     LEG 5 the Warden's ground and the gate
// Everything here is in tiles, y down, the camp at the bottom. Each walk is in another LAND (the user: "make sure thwre is differnt versions example:
// peacful like beginer area ice, lava, etc beach etc"): TRAIL_LANDS, in turn, the peaceful meadow first; once all six are walked they come round again
// with the map the other way about (trailUse). Ground, trees, cliffs and things are the game's own for that land; the road's ragged edge is map 088's.
const TRAIL = { W: 56, H: 172, seed: 88, cv: {}, side: 0, maps: [], pine: {}, sets: {},
  // the walk: [x, y] corners of each stretch
  camp: { x: 36, y: 131, rx: 7, ry: 4.6 },
  roads: [[[36, 131], [34, 124]], [[34, 124], [25, 122], [15, 120], [10, 112]], [[10, 112], [12, 104.5], [18, 101], [22, 100]], [[34, 124], [41, 121], [46, 116], [44, 109]], [[44, 109], [38, 104], [30, 101], [22, 100]],
    [[21, 99], [21, 91], [26, 89], [34, 86]], [[34, 86], [37, 82], [38, 75]], [[34, 86], [24, 87], [17, 85.5]], [[34, 86], [42, 88.5], [48, 88]], [[34, 86], [37, 91], [41, 94]],
    [[38, 75], [36, 70.5]], [[36, 70.5], [26, 70], [15, 69], [9, 63]], [[9, 63], [11, 57], [18, 54], [24, 53]], [[36, 70.5], [31, 66], [27, 61], [24, 53]], [[36, 70.5], [43, 69.5], [49, 64], [47, 57.5]], [[47, 57.5], [40, 53.5], [32, 52], [24, 53]],
    [[23, 52], [23, 45]], [[23, 45], [15, 44], [9, 40], [9, 35]], [[9, 35], [11, 30], [17, 27], [30, 26]], [[23, 45], [31, 45], [42, 43], [47, 36]], [[47, 36], [46, 29], [38, 27], [30, 26]],
    [[30, 26], [33, 21], [32, 12]]],
  width: 2.5, sand: 1.15, noSand: new Set([7, 8, 9]),   // (the nooks off the bridge glade have no road to them)
  // the glades where a leg's guards wait, the Warden's last
  glades: [{ x: 21, y: 99.5, rx: 9.5, ry: 5 }, { x: 34, y: 86, rx: 9, ry: 4.4 }, { x: 23, y: 52.5, rx: 9.5, ry: 4.8 }, { x: 29, y: 26.5, rx: 10.5, ry: 5 }, { x: 31, y: 11, rx: 12.5, ry: 7 }],
  // the stops on each leg's fork, left to right: lo, hi the column and row where the way in and the way out can be shut
  forks: [
    [{ x: 10, y: 112, rx: 6, ry: 4, lo: [13, 117], hi: [12, 105] }, { x: 46, y: 113.5, rx: 6, ry: 3.8, lo: [43, 119], hi: [41, 106] }], null,
    [{ x: 9.5, y: 62, rx: 5.5, ry: 3.2, lo: [12, 66], hi: [11, 57.8] }, { x: 28, y: 61.8, rx: 4.6, ry: 3, lo: [31, 66], hi: [26, 57.8] }, { x: 48.5, y: 62.6, rx: 5, ry: 3, lo: [47, 66], hi: [47, 58] }],
    [{ x: 9.5, y: 36.7, rx: 5.5, ry: 3.6, lo: [11, 40.8], hi: [10, 32] }, { x: 47, y: 36, rx: 5.5, ry: 3.8, lo: [43, 41], hi: [46, 30] }], null],
  steps: [[21, 92], null, [23, 46], [33, 19]],   // the terrace and its stairs at the end of a leg: [middle, row]
  bridge: { x: 37, w: 2, y: 76, h: 5 }, planks: [[17, 85.5], [48, 88], [41, 94]], nook: { rx: 3.4, ry: 2.6 },
  // the graveyard: far below the camp with deep wood between, reached only through its gate (abysspath.js 'zomb'); from row yardY on everything is in its own dusk
  yard: { x: 28, y: 158, rx: 13.5, ry: 7.4 }, yardY: 144, yardHue: '#9a94c4',
  chests: [[41, 23.5], [16, 24], [12, 51.6]],   // a hidden chest is in one of these
  begin: [[36, 132], [21, 90.5], [38, 74], [23, 44.6], [33, 17.6]],   // where a leg starts
  gate: { x: 31, y: 6 } };
// (2026-12-28, the user: "the path tile set doesnt blend well": the roads were square paving blocks; now each is worn ground, its land's own grain in a darker colour)
// ROOM (2026-12-28, the user: "the path needs to be a bit longer and wider so people have room to so whats going on"): the walk above is drawn small and
// made bigger here. far: how much longer every way is; stop, glade, nook: how much rounder the places you fight in; width, sand: half the open ground and
// half the worn road, in tiles; stairs: half a stair; bridge: all of it. The graveyard keeps its size and only moves down. tools/test/trail_map.js checks the result
// (2026-12-31, the user: "make the path longer": far 1.3 → 1.75. The places you fight in keep their size, so it is the roads between them that grew; packs wait along them now: towerroad.js)
const TRAIL_BIG = { far: 1.75, stop: 1.45, glade: 1.35, nook: 1.4, width: 3.8, sand: 1.9, stairs: 2, bridge: 4 }, TRAIL_PAD = { x: Math.round(28 * (TRAIL_BIG.far - 1)), y: Math.round(144 * (TRAIL_BIG.far - 1)) };
const trBig = (x, y) => (y < 144 ? [x * TRAIL_BIG.far, y * TRAIL_BIG.far] : [x + TRAIL_PAD.x, y + TRAIL_PAD.y]);   // (a spot of the small drawing on the big map)
{ const Q = TRAIL, G = TRAIL_BIG, r = Math.round, at = p => trBig(p[0], p[1]), row = p => at(p).map(r), spot = (o, k) => { const [x, y] = trBig(o.x, o.y); return Object.assign(o, { x, y }, o.rx ? { rx: o.rx * k, ry: o.ry * k } : {}); };
  Q.W = r(Q.W * G.far); Q.H += TRAIL_PAD.y; Q.yardY += TRAIL_PAD.y; Q.width = G.width; Q.sand = G.sand; Q.roads = Q.roads.map(P => P.map(at)); Q.chests = Q.chests.map((p, i) => { const g = Q.glades[i < 2 ? 3 : 2], [x, y] = trBig(g.x, g.y); return [x + (p[0] - g.x) * 1.34, y + (p[1] - g.y) * 1.34]; }); for (const k of ['planks', 'begin']) Q[k] = Q[k].map(at);   // (a hidden chest stays at its glade's edge)
  spot(Q.camp, G.glade); spot(Q.yard, 1); spot(Q.gate); Q.glades.forEach(o => spot(o, G.glade)); Q.nook = { rx: Q.nook.rx * G.nook, ry: Q.nook.ry * G.nook };
  Q.forks.forEach(F => F && F.forEach(o => { spot(o, G.stop); o.lo = row(o.lo); o.hi = row(o.hi); })); Q.steps = Q.steps.map(s => s && row(s)); { const B = Q.bridge, [x, y] = row([B.x + B.w / 2, B.y]); B.w = G.bridge; B.x = x - B.w / 2; B.y = y; } }
// THE LANDS. ground, road, water: [tileset, tile…]; cliff: whose terraces (0: map 088's); wood: [bank, frame, share] of its trees; sea: beyond the trees lies
// water (or lava) and not more wood; hue: one colour laid over all of it; swap: this land's own thing for one of the walk's set pieces; bits: small things
const TRAIL_LANDS = [
  { name: 'THE QUIET MEADOW', ground: [7, 104, 105], road: [7, 102, 103], water: [7, 113], cliff: 0, wood: [['001', 2, 1]], green: true, bits: [['066', 0], ['066', 1], ['043', 0], ['202', 1]], swap: {} },
  { name: 'DRIFTWOOD ISLE', ground: [1, 7], road: [3, 11], roadHue: '#e8bf86', water: [1, 120], cliff: 3, wood: [['028', 1, 0.7], ['028', 2, 1]], sea: true, thin: 0.75, bits: [['040', 3], ['247', 3], ['014', 0]], swap: { '002:0': ['286', 6], '055:11': ['286', 5], '068:0': ['033', 3], '068:1': ['255', 0] } },
  { name: 'THE DARK WOOD', ground: [7, 104, 105], road: [7, 102, 103], water: [7, 113], cliff: 0, wood: [['001', 2, 1]], green: true, hue: '#aeaaec', night: true, bits: [['066', 0], ['066', 1], ['043', 0], ['202', 1]], swap: {} },
  { name: 'THE BURIED ROAD', ground: [3, 11], road: [3, 11], roadHue: '#dcae76', water: [1, 120], cliff: 3, wood: [['028', 1, 0.62], ['245', 1, 0.86], ['028', 0, 1]], bits: [['029', 0], ['247', 3], ['029', 1]], swap: { '002:0': ['245', 1], '055:11': ['028', 0], '068:0': ['255', 0], '068:1': ['255', 2] } },
  { name: 'THE FROZEN CLIMB', ground: [6, 11], road: [6, 11], roadHue: '#a9c6de', water: [7, 113], cliff: 6, wood: [['040', 1, 1]], bits: [['040', 2], ['040', 3], ['045', 1]], swap: { '002:0': ['050', 5], '055:11': ['050', 6], '068:0': ['264', 0], '068:1': ['264', 1], '005:0': ['041', 0], '202:7': ['050', 0] } },
  { name: 'THE EMBER PATH', ground: [8, 104], road: [3, 11], roadHue: '#84685e', water: [8, 101], lava: true, cliff: 3, cliffHue: '#6e5c66', wood: [['248', 0, 0.6], ['245', 1, 0.85], ['242', 1, 1]], sea: true, thin: 0.82, bits: [['286', 2], ['242', 0]], swap: { '002:0': ['293', 0], '055:11': ['248', 0], '068:0': ['245', 3], '068:1': ['245', 2] } },
];
const trLand = a => TRAIL_LANDS[a % TRAIL_LANDS.length];
// the walk as it is, or the other way about (side 1); its map is worked out once for each
const TRAIL_WAYS = ['camp', 'roads', 'glades', 'forks', 'steps', 'bridge', 'planks', 'chests', 'begin', 'gate', 'yard'].reduce((o, k) => (o[k] = TRAIL[k], o), {});
function trailUse(side) {
  if (TRAIL.side === side) return; TRAIL.side = side; const W = TRAIL.W, f = o => (o == null ? o : Array.isArray(o) ? (typeof o[0] === 'number' ? [W - o[0], ...o.slice(1)] : o.map(f)) : Object.assign({}, o, { x: W - o.x - (o.w || 0) }, o.lo ? { lo: f(o.lo), hi: f(o.hi) } : {}));
  for (const k in TRAIL_WAYS) TRAIL[k] = side ? f(TRAIL_WAYS[k]) : TRAIL_WAYS[k]; if (side) TRAIL.forks = TRAIL.forks.map(q => (q ? q.slice().reverse() : q));
}
const trNoise = (x, y) => { const h = (a, b) => { let v = (a * 374761393 + b * 668265263 + TRAIL.seed * 9176) >>> 0; v = ((v ^ (v >>> 13)) * 1274126177) >>> 0; return ((v ^ (v >>> 16)) >>> 0) / 4294967296; }, X = Math.floor(x), Y = Math.floor(y), e = t => t * t * (3 - 2 * t), fx = e(x - X), fy = e(y - Y), m = (a, b, k) => a + (b - a) * k; return m(m(h(X, Y), h(X + 1, Y), fx), m(h(X, Y + 1), h(X + 1, Y + 1), fx), fy); };
// a road's corners rounded off (each corner cut twice)
const trCurve = P => { for (let k = 0; k < 2; k++) { const Q = [P[0]]; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]]; if (i) Q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]); if (i + 2 < P.length) Q.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } Q.push(P[P.length - 1]); P = Q; } return P; };
const trDist = (P, x, y) => { let d = 1e9; for (let i = 0; i + 1 < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[i + 1], dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); d = Math.min(d, Math.hypot(x - ax - dx * t, y - ay - dy * t)); } return d; };
const trStair = (s, x) => x >= s[0] - TRAIL_BIG.stairs && x < s[0] + TRAIL_BIG.stairs;
// ---- THE MAP. kind: 0 forest, 1 grass, 2 road, 3 water, 4 cliff, 5 stairs, 6 bridge (solid until it is mended: abysspath.js)
function trailMap() {
  const Q = TRAIL; if (Q.maps[Q.side]) return Q.maps[Q.side]; const mx = x => (Q.side ? Q.W - x : x), W = Q.W, H = Q.H, n = W * H, kind = new Uint8Array(n), I = (x, y) => y * W + x, R = Q.roads.map(trCurve), el = (o, x, y, g = 0) => ((x - o.x) / (o.rx + g)) ** 2 + ((y - o.y) / (o.ry + g)) ** 2;
  const E = [Q.camp, Q.yard, ...Q.glades, ...Q.forks.flatMap(f => f || []), ...Q.planks.map(p => ({ x: p[0], y: p[1], ...Q.nook })), ...Q.chests.map(p => ({ x: p[0], y: p[1], rx: 2.6, ry: 2 }))];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x + 0.5, Y = y + 0.5, wob = trNoise(mx(X) / 3.2, Y / 3.2) - 0.5; let open = E.some(o => el(o, X, Y) < 1 + wob * 0.42);
    if (!open) open = R.some(P => trDist(P, X, Y) < Q.width + wob * 1.5); if (x < 2 || y < 3 || x >= W - 2 || y >= H - 5) open = false; if (open) kind[I(x, y)] = 1;
  }
  // no one-tile gaps or spurs along the wood
  for (let k = 0; k < 3; k++) { const old = kind.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const c = old[I(x - 1, y)] + old[I(x + 1, y)] + old[I(x, y - 1)] + old[I(x, y + 1)]; if (!old[I(x, y)] && c >= 3) kind[I(x, y)] = 1; if (old[I(x, y)] && c <= 1) kind[I(x, y)] = 0; } }
  R.forEach((P, i) => { if (Q.noSand.has(i)) return; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (kind[I(x, y)] === 1 && trDist(P, x + 0.5, y + 0.5) < Q.sand) kind[I(x, y)] = 2; });
  // the river, wandering a little, from edge to edge
  const B = Q.bridge; for (let x = 0; x < W; x++) { const near = Math.abs(x + 0.5 - B.x - B.w / 2) < 6, d = near ? 0 : Math.round((trNoise(mx(x) / 6 + 40, 3) - 0.5) * 3); for (let y = B.y + d; y < B.y + d + B.h; y++) kind[I(x, y)] = 3; }
  for (let y = B.y; y < B.y + B.h; y++) for (let x = B.x; x < B.x + B.w; x++) kind[I(x, y)] = 6;
  // the terraces: a cliff across the open ground, and into the wood on both sides, with stairs in the road
  for (const s of Q.steps) if (s) { let a = s[0], b = s[0]; while (kind[I(a - 1, s[1])] || kind[I(a - 1, s[1] + 1)]) a--; while (kind[I(b + 1, s[1])] || kind[I(b + 1, s[1] + 1)]) b++; for (let x = a - 2; x <= b + 2; x++) for (let j = 0; j < 2; j++) kind[I(x, s[1] + j)] = trStair(s, x) ? 5 : 4; }
  const solid = new Uint8Array(n); for (let i = 0; i < n; i++) solid[i] = [1, 0, 0, 1, 1, 0, 0][kind[i]];
  // the trees: a pine on every second cell of the wood, rows staggered; a few in the glades' corners
  // (the third: one you can walk behind, drawn in turn with the hero)
  const trees = [], behind = (x, y) => { for (let j = -4; j <= 0; j++) for (let i = -2; i <= 2; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < W && Y < H && kind[I(X, Y)]) return true; } return false; };
  for (let y = 1; y < H + 3; y++) for (let x = (y % 2); x < W + 1; x += 2) { const inn = x < W && y < H; if (inn && kind[I(x, y)]) continue; const wet = (X, Y) => X >= 0 && X < W && Y >= 0 && Y < H && [3, 4, 5, 6].includes(kind[I(X, Y)]); if (wet(x, y) || wet(x, y + 1) || wet(x + 1, y) || wet(x - 1, y)) continue; const t = [x * 16 + 8, y * 16 + 14, behind(x, y)]; trees.push(t); }
  // (nothing stands where a stop's statue, spring or chest, a hidden chest or the planks do)
  const keep = [...Q.chests, ...Q.planks, ...Q.forks.flatMap((F, l) => (F ? F.map((q, i) => { const t = apThing(l, i); return [t.x / T, t.y / T]; }) : []))];
  // set pieces: [bank, frame, x, y (tiles, its foot), solid half-width]
  const props = [['005', 0, 31.4, 131, 2], ['020', 1, 39.4, 132, 0.6, 'fire'], ['202', 7, 38.6, 127.6, 0.6], ['068', 0, 23.4, 24.6, 0.8], ['068', 1, 37, 24.4, 0.8], ['075', 0, 27, 23.6, 2.2], ['075', 1, 34.6, 30.4, 1.8], ['075', 3, 27, 29.6, 0], ['075', 4, 24.2, 27.8, 0], ['075', 6, 38, 28, 0.6],
    ['002', 0, 14.6, 98.6, 0.8], ['002', 0, 28.2, 96.8, 0.8], ['002', 0, 28.6, 90, 0.8], ['002', 0, 50, 112, 0.8], ['002', 0, 29.6, 49.8, 0.8], ['002', 0, 6.6, 36.8, 0.8], ['068', 0, 22, 9.4, 0.8], ['068', 1, 40, 9.4, 0.8], ['068', 1, 24.6, 14.2, 0.8], ['068', 0, 37.6, 14.4, 0.8], ['055', 11, 39.4, 87.4, 1], ['055', 11, 17.4, 54, 1], ['055', 11, 7.6, 114, 1],
    ...[20, 24.6, 31.4, 36].map(x => ['207', 0, x, 152.6, 1.9]), ['285', 0, 22.3, 152.8, 0.4], ['285', 0, 33.7, 152.8, 0.4], ['248', 0, 17, 157, 0.6], ['248', 0, 39.6, 156.4, 0.6], ['248', 0, 20.4, 163, 0.6], ['301', 1, 37, 162.4, 0.4], ['285', 0, 17.6, 161, 0.4]].filter(p => objRec(p[0], p[1])).map(p => { const [x, y] = trBig(p[2], p[3]); return [p[0], p[1], mx(x), y, ...p.slice(4)]; }).filter(p => !keep.some(q => Math.abs(q[0] - p[2]) < p[4] + 1.6 && Math.abs(q[1] - p[3]) < 2.6));
  for (const p of props) if (p[4]) for (let x = Math.floor(p[2] - p[4]); x < p[2] + p[4]; x++) for (const y of p[4] > 1.5 ? [Math.floor(p[3]) - 1, Math.floor(p[3])] : [Math.floor(p[3])]) if (kind[I(x, y)] === 1) solid[I(x, y)] = 1;
  const M0 = MAPS.arena2; return (Q.maps[Q.side] = Object.assign({}, M0, { w: W, h: H, kind, solid, reach: Array.from(solid, v => (v ? 0 : 1)), ground: new Uint8Array(n), overlay: null, objA: [], objB: [], trees, props, tileset: 1, sandShapes: null, waterShapes: null }));
}
// the cells that shut a way: the open cells of row y next to column x (a barricade stands on them)
function trShut(x, y) { const M = trailMap(), k = X => M.kind[y * M.w + X]; let a = Math.floor(x), b = a; if (!k(a)) { for (let d = 1; d < 6; d++) { if (k(a + d)) { a = b = a + d; break; } if (k(a - d)) { a = b = a - d; break; } } } while (k(a - 1)) a--; while (k(b + 1)) b++; return { x0: a, x1: b, y }; }
// ---- THE PICTURE: ground, road, cliffs, water and the deep wood in one canvas; the trees near the way are drawn in turn with whoever walks there
function trTint(g, col, w, h) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 1; const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); q.drawImage(g.canvas, 0, 0); q.globalCompositeOperation = 'multiply'; q.fillStyle = col; q.fillRect(0, 0, w, h); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-over'; c.width = c.height = 0; }
function trObj(bank, f, col) {   // one object's own picture in the night's colour
  const k = bank + ':' + f + col; if (TRAIL.pine[k]) return TRAIL.pine[k]; const r = objRec(bank, f), im = img(D.objects.img); if (!r || !im || !im.complete || !im.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = r[2]; c.height = r[3]; const g = c.getContext('2d'); g.drawImage(im, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]); if (col) trTint(g, col, r[2], r[3]); return (TRAIL.pine[k] = { c, ox: r[4], oy: r[5], w: r[2], h: r[3] });
}
// one land's trees on this map: [x, y, front, bank, frame, cut]; cut: the painted trees that stand before a front one, taken out of its picture so that it never covers them
function trTrees(a) {
  const L = trLand(a), M = trailMap(), key = (a % TRAIL_LANDS.length) + '|' + TRAIL.side; if (TRAIL.sets[key]) return TRAIL.sets[key]; const at = new Map(), out = [];
  for (const [x, y, front] of M.trees) { const X = (x - 8) / 16, Y = (y - 14) / 16; if (L.sea && !trLandNear(M, X, Y, 1)) continue; if (L.thin && trNoise(X * 5 + 0.5, Y * 7 + 0.5) > L.thin) continue; const h = trNoise(X * 9 + 2, Y * 3 + 5), w = L.wood.find(q => h <= q[2]) || L.wood[0], t = [x, y, front || !!L.sea, w[0], w[1], '']; out.push(t); at.set(X + ',' + Y, t); }
  for (const t of out) if (t[2]) { const x = (t[0] - 8) / 16, y = (t[1] - 14) / 16, C = []; for (let j = 1; j <= 4; j++) for (let i = -3; i <= 3; i++) { const o = at.get((x + i) + ',' + (y + j)); if (o && !o[2]) C.push([i, j, o[3], o[4]].join('.')); } t[5] = C.join(' '); }
  return (TRAIL.sets[key] = out);
}
function trLandNear(M, x, y, r) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < M.w && Y < M.h && M.kind[Y * M.w + X] && M.kind[Y * M.w + X] !== 3) return true; } return false; }
// the road's edges for this land: map 088's own edge tiles, their sand made this road and their grass this ground, the darker line between kept
function trEdge(L, t, x, y) {
  const k = ['e', L.name, t, x % 2, y % 2].join('|'); if (TRAIL.pine[k]) return TRAIL.pine[k]; const c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d', { willReadFrequently: true }), get = (ts, n) => { g.clearRect(0, 0, T, T); g.drawImage(tilesetImg(ts), (n % 16) * T, Math.floor(n / 16) * T, T, T, 0, 0, T, T); return g.getImageData(0, 0, T, T); };
  const e = get(7, t), G = get(L.ground[0], L.ground[1]), R = get(L.road[0], L.road[1]), rh = L.roadHue ? [1, 3, 5].map(i => parseInt(L.roadHue.slice(i, i + 2), 16) / 255) : [1, 1, 1], sand = [], o = g.createImageData(T, T);
  for (let i = 0; i < 256; i++) sand[i] = e.data[i * 4] > e.data[i * 4 + 1] - 4; const s = (X, Y) => sand[clamp(Y, 0, 15) * 16 + clamp(X, 0, 15)];
  for (let Y = 0; Y < 16; Y++) for (let X = 0; X < 16; X++) { const i = (Y * 16 + X) * 4, me = s(X, Y), rim = !me && (s(X - 1, Y) || s(X + 1, Y) || s(X, Y - 1) || s(X, Y + 1)), q = me ? R : G, m = rim ? 0.72 : 1; for (let j = 0; j < 3; j++) o.data[i + j] = q.data[i + j] * m * (me ? rh[j] : 1); o.data[i + 3] = 255; }
  g.putImageData(o, 0, 0); return (TRAIL.pine[k] = c);
}
// the shores: sea, river and lava, the squares' edge smoothed into a ragged natural line pixel by pixel, with the shore's own bands along it (SHORE_BANDS,
// and on grass their lighter rim). A road, a cliff or a stair keeps its ground
const TR_COAST = { sea: ['#084594', '#084594', '#0051ad', '#5af3ff'], lava: ['#1c0f12', '#1c0f12', '#1c0f12', '#7a2410', '#ffd070'], bank: ['#52c394', '#52c394', '#c6fba5', '#c6fba5', '#ade363', '#ade363'] };
// one tile's own pixels, kept (read before a land is painted: a read in the middle of it waits for the graphics chip to finish everything so far)
function trTile(Q) { const k = 'px' + Q[0] + ':' + Q[1]; if (TRAIL.pine[k]) return TRAIL.pine[k]; const c = document.createElement('canvas'); c.width = c.height = T; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(tilesetImg(Q[0]), (Q[1] % 16) * T, Math.floor(Q[1] / 16) * T, T, T, 0, 0, T, T); return (TRAIL.pine[k] = q.getImageData(0, 0, T, T).data); }
function trCoast(g, L, M, wet) {
  const W = M.w, H = M.h, PW = W * T, at = (x, y) => wet[(y < 0 ? 0 : y >= H ? H - 1 : y) * W + (x < 0 ? 0 : x >= W ? W - 1 : x)], mix = [];
  const G = trTile(L.ground), R = trTile(L.water), rgb = Q => Q.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), B = rgb(L.lava ? TR_COAST.lava : TR_COAST.sea), K = L.green ? rgb(TR_COAST.bank) : [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) n += at(x + i, y + j); if (n > 0 && n < 9) mix.push([x, y]); }
  // (only the rows with a shore in them, and one more on each side: most lands have just the river, and this is the slow part of a new land)
  if (!mix.length) return; const Y0 = Math.max(0, mix[0][1] - 1), Y1 = Math.min(H, mix[mix.length - 1][1] + 2), PH = (Y1 - Y0) * T, wa = new Uint8Array(PW * PH), band = new Int8Array(PW * PH).fill(-1);
  for (let y = Y0; y < Y1; y++) for (let x = 0; x < W; x++) { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) n += at(x + i, y + j); if (n === 9) for (let j = 0; j < T; j++) wa.fill(1, ((y - Y0) * T + j) * PW + x * T, ((y - Y0) * T + j) * PW + x * T + T); }
  for (const [x, y] of mix) { if (!at(x, y) && M.kind[y * W + x] > 1) continue; const N = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) N.push((trNoise(x * 4 + i, y * 4 + j) - 0.5) * 0.2);
    for (let v = 0; v < 2; v++) for (let h = 0; h < 2; h++) { const a = at(x + h - 1, y + v - 1), b = at(x + h, y + v - 1), c = at(x + h - 1, y + v), e = at(x + h, y + v), one = a + b + c + e;   // (a quarter of the square at a time)
      for (let j = v * 8; j < v * 8 + 8; j++) for (let i = h * 8; i < h * 8 + 8; i++) { if (!one) continue; const u = (i + 0.5) / T + (h ? -0.5 : 0.5), w = (j + 0.5) / T + (v ? -0.5 : 0.5); if (one === 4 || (a * (1 - u) + b * u) * (1 - w) + (c * (1 - u) + e * u) * w + N[(j >> 2) * 4 + (i >> 2)] > 0.5) wa[((y - Y0) * T + j) * PW + x * T + i] = 1; } } }
  // how far each pixel near the line is from it, a step at a time
  let edge = []; const step = [1, -1, PW, -PW];
  for (const [x, y] of mix) for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const X = x * T + i, Y = (y - Y0) * T + j, o = Y * PW + X, me = wa[o]; if ((X && wa[o - 1] !== me) || (X < PW - 1 && wa[o + 1] !== me) || (Y && wa[o - PW] !== me) || (Y < PH - 1 && wa[o + PW] !== me)) { if (me || K.length) band[o] = 0; edge.push(o); } }
  for (let r = 1; r < Math.max(B.length, K.length); r++) { const next = []; for (const o of edge) { if (band[o] !== r - 1) continue; for (const q of step) { const p = o + q; if (p >= 0 && p < band.length && band[p] < 0 && wa[p] === wa[o] && r < (wa[o] ? B : K).length) { band[p] = r; next.push(p); } } } edge = next; }
  const over = document.createElement('canvas'); over.width = PW; over.height = PH; const og = over.getContext('2d', { willReadFrequently: true }), I = og.createImageData(PW, PH), d = I.data;   // (laid over the picture: reading the picture back is slow)
  for (const [x, y] of mix) { const was = at(x, y), firm = !was && M.kind[y * W + x] > 1; for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const p = ((y - Y0) * T + j) * PW + x * T + i, k = (j * T + i) * 4, o = p * 4, w = wa[p], e = band[p]; let c = null;
    if (w) c = e >= 0 ? B[e] : was ? null : [R[k], R[k + 1], R[k + 2]]; else if (firm) c = null; else c = e >= 0 ? K[e] : was ? [G[k], G[k + 1], G[k + 2]] : null;
    if (c) { d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; } } }
  og.putImageData(I, 0, 0); g.drawImage(over, 0, Y0 * T); over.width = over.height = 0;
}
function trailPic(a) {
  const ck = (a % TRAIL_LANDS.length) + '|' + TRAIL.side; if (TRAIL.cv.key === ck) return TRAIL.cv.c; const L = trLand(a), need = new Set([7, L.ground[0], L.road[0], L.water[0], L.cliff || 7]); for (const t of need) if (!tilesetImg(t) || !TILESET_FIX[t]) return null;
  const A = h088Art(); if (!A || !trObj('001', 2, '')) return null; if (need.has(3) && typeof desertPiece === 'function' && tilesetImg(3).height < 208) return null;
  trTile(L.ground); trTile(L.water); const M = trailMap(), W = M.w, H = M.h, c = document.createElement('canvas'); c.width = W * T; c.height = H * T; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const k = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : M.kind[y * W + x]), put = (ts, t, x, y) => g.drawImage(tilesetImg(ts), (t % 16) * T, Math.floor(t / 16) * T, T, T, x * T, y * T, T, T), any = (Q, x, y) => put(Q[0], Q[1 + (Q.length > 2 && h088Hash(x, y) < 0.5 ? 1 : 0)], x, y);
  // (a square of ground with road on three sides is worn away too: its edge would be a flat notch)
  const paved = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) if (M.kind[i] === 2 || M.kind[i] === 5 || M.kind[i] === 6) paved[i] = 1;
  const road = (x, y) => x >= 0 && y >= 0 && x < W && y < H && paved[y * W + x] === 1; for (let r = 0; r < 2; r++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (k(x, y) === 1 && !road(x, y) && road(x - 1, y) + road(x + 1, y) + road(x, y - 1) + road(x, y + 1) > 2) paved[y * W + x] = 1;
  const wet = new Uint8Array(W * H), tone = (x, y, h) => { if (!h) return; g.globalCompositeOperation = 'multiply'; g.fillStyle = h; g.fillRect(x * T, y * T, T, T); g.globalCompositeOperation = 'source-over'; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = k(x, y); if (v === 3 || v === 6 || (L.sea && !v && !trLandNear(M, x, y, trNoise(x / 3 + 9, y / 3) > 0.45 ? 2 : 1))) wet[y * W + x] = 1; }
  if (L.sea) for (let r = 0; r < 4; r++) { const o = wet.slice(), q = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 1 : o[y * W + x]); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!k(x, y)) { const n = q(x - 1, y) + q(x + 1, y) + q(x, y - 1) + q(x, y + 1); if (o[y * W + x] ? n <= 1 : n >= 3) wet[y * W + x] = o[y * W + x] ? 0 : 1; } }   // (no single cells of land or water)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = k(x, y); if (wet[y * W + x]) { any(L.water, x, y); continue; }
    any(L.ground, x, y); if (v === 4) continue; if (road(x, y)) { any(L.road, x, y); tone(x, y, L.roadHue); continue; }
    const n = road(x, y - 1), s = road(x, y + 1), w = road(x - 1, y), e = road(x + 1, y); let t = null;
    if (s && e) t = 95; else if (s && w) t = 92; else if (n && (e || w)) { any(L.road, x, y); tone(x, y, L.roadHue); const f = e ? 95 : 92; g.save(); g.translate(x * T, (y + 1) * T); g.scale(1, -1); if (L.cliff === 0) g.drawImage(tilesetImg(7), (f % 16) * T, Math.floor(f / 16) * T, T, T, 0, 0, T, T); else g.drawImage(trEdge(L, f, x, y), 0, 0); g.restore(); continue; }   /* (the lower side of a bend: the upper side's own tile, turned over) */ else if (s) t = x % 2 ? 93 : 94; else if (n) t = x % 2 ? 83 : 84; else if (e) t = y % 2 ? 89 : 99; else if (w) t = y % 2 ? 88 : 98;
    else if (road(x + 1, y + 1)) t = 86; else if (road(x - 1, y + 1)) t = 87; else if (road(x + 1, y - 1)) t = 96; else if (road(x - 1, y - 1)) t = 97; if (t != null) { if (L.cliff === 0) put(7, t, x, y); else g.drawImage(trEdge(L, t, x, y), x * T, y * T); }
  }
  // the terraces: the land's own cliff and stairs
  const S = L.cliff ? PLAT_SETS[L.cliff] : null; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = k(x, y); if (v !== 4 && v !== 5) continue; const low = k(x, y - 1) === v ? 1 : 0;
    if (v === 4 && !S) put(7, H088.terrace[low][x % 2], x, y);
    if (v === 4 && S) { const F = S.face[low ? S.face.length - 1 : 0].m, q = F[x % F.length]; if (q.g != null) put(L.cliff, q.g, x, y); if (q.o != null) put(L.cliff, q.o, x, y); tone(x, y, L.cliffHue); }
    if (v === 5) { const right = k(x - 1, y) === 5 ? 1 : 0; if (!S) { any(L.road, x, y); g.drawImage(A.cutOf((low ? 66 : 56) + right), x * T, y * T); } else { const q = S.stairs[low][right]; put(L.cliff, q.g, x, y); if (q.o != null) put(L.cliff, q.o, x, y); tone(x, y, L.cliffHue); } }
  }
  // the river, the sea and the lava (a green land's river a little darker)
  if (L.green) { g.fillStyle = 'rgba(40,56,96,0.18)'; for (let i = 0; i < wet.length; i++) if (wet[i]) g.fillRect((i % W) * T, Math.floor(i / W) * T, T, T); }
  trCoast(g, L, M, wet);
  // small things on the ground, few
  for (let y = 2; y < H; y++) for (let x = 0; x < W; x++) if (k(x, y) === 1 && !M.solid[y * W + x] && trNoise(x * 7 + 3, y * 5 + 1) < (L.green ? 0.09 : 0.045)) { const o = L.bits[Math.floor(trNoise(x * 3 + 9, y * 11 + 4) * L.bits.length)], P = trObj(o[0], o[1], ''); if (P) g.drawImage(P.c, x * T + 8 + P.ox, y * T + 12 + P.oy); }
  for (const [x, y, front, b, f] of trTrees(a)) if (!front) { const P = trObj(b, f, ''); if (P) g.drawImage(P.c, x + P.ox, y + P.oy); }
  const yY = TRAIL.yardY * T; if (L.hue) trTint(g, L.hue, c.width, yY); g.globalCompositeOperation = 'multiply'; g.fillStyle = TRAIL.yardHue; g.fillRect(0, yY, c.width, c.height - yY); g.globalCompositeOperation = 'source-over'; const old = TRAIL.cv.c; TRAIL.cv = { key: ck, c }; if (old && !(window.GAME && GAME.world && GAME.world.bg === old)) old.width = old.height = 0; return c;
}
// a front tree with the painted trees before it cut out of its picture
function trTree(b, f, col, cut) {
  const k = ['t', b, f, col, cut].join('|'), P = TRAIL.pine[k]; if (P) return P; const a = trObj(b, f, col); if (!a || !cut) return a; const c = document.createElement('canvas'); c.width = a.w; c.height = a.h; const g = c.getContext('2d');
  g.drawImage(a.c, 0, 0); g.globalCompositeOperation = 'destination-out'; for (const q of cut.split(' ')) { const [i, j, b2, f2] = q.split('.'), m = trObj(b2, +f2, ''); if (m) g.drawImage(m.c, i * T + m.ox - a.ox, j * T + m.oy - a.oy); } return (TRAIL.pine[k] = { c, ox: a.ox, oy: a.oy, w: a.w, h: a.h });
}
const trSwap = (a, p) => (p[3] < TRAIL.yardY && trLand(a).swap[p[0] + ':' + p[1]]) || p;   // (a set piece as this land has it)
// everything that stands up on the walk: [bank, frame, x, y (its foot), cut]
const trStands = a => [...trTrees(a).filter(t => t[2]).map(t => [t[3], t[4], t[0], t[1], t[5]]), ...trailMap().props.filter(p => p[5] !== 'fire').map(p => { const q = trSwap(a, p); return [q[0], q[1], p[2] * T, p[3] * T, '']; })];
// the whole of it in one picture, for looking at (guide, mock-ups)
function trailShow(a) {
  const b = trailPic(a), col = trLand(a).hue || ''; if (!b) return null; const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const g = c.getContext('2d'); g.drawImage(b, 0, 0);
  for (const [bk, f, x, y, cut] of trStands(a).sort((p, q) => p[3] - q[3])) { const P = trTree(bk, f, y > TRAIL.yardY * T ? TRAIL.yardHue : col, cut); if (P) g.drawImage(P.c, Math.round(x + P.ox), Math.round(y + P.oy)); } return c;
}
