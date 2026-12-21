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
