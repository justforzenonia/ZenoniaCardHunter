'use strict';
// PLACES WITHOUT BOXES (2026-12-28, the user: "it has small boxed areas with enemies in them", then BUILD IT: C, mix). The places off the
// road (worldgen.js POCKETS: camp, cache, ruin, den) each stood in the same rectangle of trees with one door. The builder still lays them
// out that way, so that every random roll after them, and with them every road, bridge, camp and area, stays as it was; once the land is
// finished (plateaus, sand) this takes out the rectangles (M.boxTrees, M.boxCells) and plants natural shapes with a stream of its own:
//   open   a clearing in open ground, a few loose clumps of trees and bushes round it
//   grove  a loose, uneven ring of trees with a wide way in from the road and one or two more gaps
//   den    the mini boss's: a rounder, closer ring, the wood behind it, a wide way in from the road
// The den is always a den; the others take turns, open and grove. A tree never closes a way: it is only set where the open cells round it
// stay joined (opJoined). OPLACE.on = false leaves the rectangles.
const OPLACE = { none: new Set(), on: true, door: 3.4, road: 2.7, count: { open: 0, grove: 0, den: 0 } };
function opJoined(open, x, y) {   // are the open cells of the eight round (x, y) one piece, going round?
  const N = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]].map(([a, b]) => open(x + a, y + b));
  let runs = 0; for (let i = 0; i < 8; i++) if (N[i] && !N[(i + 7) % 8]) runs++;
  return runs <= 1;
}
// (a map copied for its plateau, plateaus.js platOwnMap, keeps its own name's stream)
const R0key = R => String(R.map).split('~')[0];
// was this spot (or the ground just beside it) wall in an old rectangle? The waystones (safepoints.js, travelpoints.js) take the first spot of
// their own stream that is open: without this, ground opened here gave some of them another spot, and a waystone you know had moved
// (M.boxWall: the cells a tree's picture stood on; the rest of the ring was opened by world.js openBareWalls, so only a spot itself counts there)
function opBoxAt(R, x, y, side = true) {
  if (!OPLACE.done) return false; const M = R && R.zone >= 0 && regMap(R), none = OPLACE.none; if (!M || !(M.boxWall || M.cliffWas)) return false;   // (cliffWas: the rim and rock of a cliff's cut corners, cliffshapes.js)
  const at = (S, dx, dy) => { const tx = Math.floor((x + dx) / T) - R.ox, ty = Math.floor((y + dy) / T) - R.oy; return tx >= 0 && tx < M.w && S.has(ty * M.w + tx); };
  // (the same distances as the waystones' own test: blockedFn's 4 px to each side, 12 px up, 14 px to each side)
  const by = side ? [[0, 0], [4, 0], [-4, 0], [0, -12], [14, 0], [-14, 0]] : [[0, 0], [4, 0], [-4, 0], [0, -12]];
  return at(M.boxSet || none, 0, 0) || by.some(([dx, dy]) => at(M.boxWall || none, dx, dy) || at(M.cliffWas || none, dx, dy));
}
// the spots a zone's three waystones will take (the same streams, the first few open ones): no tree is planted there. In world tiles
function opStones() {
  const out = [], free = (x, y) => { const i = Math.floor(y / T) * WILDS.w + Math.floor(x / T); return !!WILDS.reach[i] && !WILDS.solid[i]; };
  ZONES.forEach((Z, z) => {
    const L = REGIONS.filter(r => r.zone === z).reverse(); if (!L.length) return; const look = (R, r, fx, fy, beside) => { for (let i = 0, n = 0; i < 400 && n < 8; i++) { const x = (R.ox + fx(r)) * T, y = (R.oy + fy(r)) * T; if (free(x, y) && !pocketAt(R, x, y) && free(x, y - 12) && free(x + 14, y) && free(x - 14, y) && (!beside || free(x + 60, y))) { out.push([x / T, y / T], [x / T + (beside ? 3.75 : 0), y / T]); n++; } } };
    { const R = L.reduce((a, b) => b.ox < a.ox ? b : a); look(R, rng(WORLD_SEED * 7 + z * 131), r => 3 + r() * Math.max(2, R.w * 0.45), r => 3 + r() * Math.max(2, R.h - 6), false); }
    for (const k of [4, 9]) { const R = L[k]; if (R && !isGoddessTown(R)) look(R, rng(WORLD_SEED * 11 + z * 173 + k * 29), r => R.w * 0.3 + r() * R.w * 0.4, r => 4 + r() * Math.max(2, R.h - 8), true); }
  });
  return out;
}
const opStoneNear = (x, y) => (OPLACE.stones || (OPLACE.stones = opStones())).some(([a, b]) => Math.abs(a * T - x) < 28 && Math.abs(b * T - y) < 28);
// (one area at a time, as plateaus.js: boot.js runs it in slices with breaths for the loading screen, before the next script)
function* openPlaces() {
  const W = WILDS.w, maps = new Map(), kept = new Set(), stones = OPLACE.stones = opStones(); OPLACE.done = true;
  for (const R of REGIONS) { const M = R.gen && regMap(R); if (M && M.boxCells && (M.pockets || []).length && !M.goddessTown) (maps.get(M) || maps.set(M, []).get(M)).push(R); }
  for (const [M, Rs] of maps) {
    yield;
    const TH = ZONE_THEMES[Rs[0].zone], key = R0key(Rs[0]), rnd = seededRng([...key].reduce((h, c) => (h * 43 + c.charCodeAt(0)) >>> 0, (WORLD_SEED ^ 0x0be9) >>> 0));
    const rr = (a, b) => a + rnd() * (b - a), ri = (a, b) => Math.floor(rr(a, b + 1)), floor = platFloor(M), w = M.w, h = M.h;
    const setAll = (i, v) => { const x = i % w, y = (i - x) / w; M.solid[i] = v; for (const R of Rs) { const g = (R.oy + y) * W + R.ox + x; WILDS.solid[g] = v; if (v && WILDS.reach) WILDS.reach[g] = 0; } if (v) M.reach[i] = 0; };
    // 1. the rectangles go (a cell a plateau has taken since keeps its wall)
    { const cov = new Set(); for (const [b, f, ox, oy] of M.objB) { const r = objFrame(b, f); if (!r || r[3] <= 16) continue; const x0 = ox + r[4] + 3, x1 = ox + r[4] + r[2] - 3, y0 = oy + r[5] + 3, y1 = oy + r[5] + r[3] - 1; for (let y = Math.ceil((y0 - 8) / 16); y * 16 + 8 <= y1; y++) for (let x = Math.ceil((x0 - 8) / 16); x * 16 + 8 <= x1; x++) cov.add(y * w + x); }
      M.boxSet = new Set(M.boxCells); M.boxWall = new Set(M.boxCells.filter(i => cov.has(i))); }
    M.objB = M.objB.filter(o => !M.boxTrees.has(o.join()));
    const opened = M.boxCells.filter(i => { const x = i % w, y = (i - x) / w; return !Rs.some(R => PLAT.walls.has((R.oy + y) * W + R.ox + x)); });
    for (const i of opened) setAll(i, 0);
    // (landmarks.js looks for its spots outside M.keep: the ground of the old rectangles was never one)
    if (M.keep && !kept.has(M.keep)) { kept.add(M.keep); for (const q of M.pockets) M.keep.push(q.up ? [q.x0 - 1, 0, q.x1 + 2, q.y1 + 2] : [q.x0 - 1, q.y0 - 1, q.x1 + 2, h]); }
    // 2. what a new tree keeps clear of: the road and the trails, crossings, paths to the side areas, plateaus, big things (tents)
    const segs = []; for (let k = 0; k + 1 < (M.trail || []).length; k++) segs.push([...M.trail[k], ...M.trail[k + 1]]); for (const s of M.spurs || []) segs.push(s);
    const road = (x, y) => segs.some(([ax, ay, bx, by]) => { const L = (bx - ax) ** 2 + (by - ay) ** 2, t = L ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / L)) : 0; return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) < OPLACE.road; });
    const big = M.objB.map(([b, f, ox, oy]) => { const r = objFrame(b, f); return r && r[2] > 44 ? [ox + r[4] - 6, oy + r[5] - 6, ox + r[4] + r[2] + 6, oy + r[5] + r[3] + 34] : null; }).filter(Boolean);
    const foot = new Set(M.objB.map(([b, f, ox, oy]) => { const r = objFrame(b, f); return r ? Math.floor((ox + r[4] + r[2] / 2) / 16) + ',' + Math.floor((oy + r[5] + r[3] - 2) / 16) : ''; }));
    const crossing = (x, y) => Rs.some(R => { const tx = R.ox + x, ty = R.oy + y; return platNear(tx, ty, 2) || stones.some(([a, b]) => Math.abs(a - tx - 0.5) < 2.4 && Math.abs(b - ty - 0.5) < 2.6) || WILDS.bridges.some(b => b && tx >= b.x0 - 4 && tx <= b.x1 + 4 && ty >= b.y - 4 && ty <= b.y + b.h + 4) || (R.subs || []).some(u => (u.path || []).some(([px, py]) => Math.abs(px - tx) <= 3 && Math.abs(py - ty) <= 4)); });
    const isOpen = (x, y) => x >= 0 && y >= 0 && x < w && y < h && !M.solid[y * w + x];
    const inside = (x, y) => M.pockets.some(q => Math.abs(x + 0.5 - (q.x0 + q.x1 + 1) / 2) < 5.6 && Math.abs(y + 0.5 - q.cy) < 3.7);   // (the place's own piece, sites.js, stands here)
    const plant = (o, fx, fy, solid, dy = 14) => {
      const x = Math.floor(fx), y = Math.floor(fy); if (x < 3 || y < 2 || x >= w - 3 || y >= h - 2 || !isOpen(x, y) || foot.has(x + ',' + y)) return false;
      const i = y * w + x; if ((M.ground[i] & 0xff) - 1 !== floor || (M.overlay[i] & 0xff) || inside(x, y) || road(x + 0.5, y + 0.5) || crossing(x, y)) return false;
      const f = objFrame(o[0], o[1]); if (!f) return false; const px = x * 16 + 8, py = y * 16 + dy;
      if (big.some(b => px + f[2] / 2 > b[0] && px - f[2] / 2 < b[2] && py > b[1] && py - f[3] < b[3])) return false;
      if (solid && !opJoined(isOpen, x, y)) return false;
      foot.add(x + ',' + y); placeObj(M, o[0], o[1], px + (solid ? 0 : ri(-3, 3)), py); if (solid) setAll(i, 1); return true;
    };
    const tree = () => TH.band[1], small = TH.deco.filter(d => d[1] === 'obj' && !d[5]);
    const clump = (x, y, n) => { let k = 0; for (let j = 0; j < n * 3 && k < n; j++) if (plant(tree(), x + rr(-1.6, 1.6), y + rr(-1.4, 1.4), true)) k++; return k; };
    const bits = (x, y) => { if (small.length) { const d = small[ri(0, small.length - 1)]; for (let j = ri(2, 5); j > 0; j--) plant([d[2], ri(d[3], d[4])], x + rr(-2, 2), y + rr(-1.5, 1.5), false, d[6] || 14); } };
    // 3. the new shapes
    let turn = rnd() < 0.5;
    for (const q of M.pockets) {
      const look = q.kind0 === 'den' || (q.kind0 === undefined && q.kind === 'den') ? 'den' : (turn = !turn) ? 'open' : 'grove'; q.look = look; OPLACE.count[look]++;
      const cx = (q.x0 + q.x1 + 1) / 2, cy = q.cy, rx = (q.x1 - q.x0 + 1) / 2 + rr(0.7, 2), ry = (q.y1 - q.y0 + 1) / 2 + rr(0.4, 1.4), door = q.up ? Math.PI / 2 : -Math.PI / 2;
      const p1 = rnd() * 6.28, p2 = rnd() * 6.28, away = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
      const at = (a, k = 1) => { const r = k * (1 + (look === 'den' ? 0.05 : 0.1) * Math.sin(2 * a + p1) + (look === 'den' ? 0.04 : 0.07) * Math.sin(3 * a + p2)); return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]; };
      if (look === 'open') {
        let last = null; for (let k = ri(3, 4), t = 0; k > 0 && t < 24; t++) { const a = rnd() * 6.28; if (away(a, door) < 0.75 || (last !== null && away(a, last) < 0.9)) continue; const [x, y] = at(a, rr(1.05, 1.3)); if (clump(x, y, ri(1, 3))) { last = a; k--; if (rnd() < 0.6) plant(TH.hedge, x + rr(-2.5, 2.5), y + rr(1, 2), true); } }
        for (let k = 0; k < 2; k++) { const [x, y] = at(rnd() * 6.28, rr(0.95, 1.2)); bits(x, y); }
      } else {
        const den = look === 'den', gaps = [[door, OPLACE.door / rx]], n = den ? 0 : ri(1, 2);
        for (let k = 0, t = 0; k < n && t < 20; t++) { const a = rnd() * 6.28; if (gaps.every(g => away(a, g[0]) > 1.15)) { gaps.push([a, rr(1.9, 2.6) / Math.hypot(Math.sin(a) * rx, Math.cos(a) * ry)]); k++; } }
        for (let a = rnd() * 0.2, end = a + 6.28; a < end;) {
          if (!gaps.some(g => away(a, g[0]) < g[1]) && (den || rnd() > 0.12)) {
            const [x, y] = at(a, rr(0.98, 1.07)); plant(tree(), x, y, true);
            if (rnd() < (den ? 0.6 : 0.3)) { const [x2, y2] = at(a + rr(-0.1, 0.1), rr(1.2, 1.34)); plant(tree(), x2, y2, true); }
            else if (!den && rnd() < 0.18) { const [x2, y2] = at(a, 0.86); plant(TH.hedge, x2, y2, true); }
          }
          a += (den ? rr(1.35, 1.75) : rr(1.7, 2.5)) / Math.hypot(Math.sin(a) * rx, Math.cos(a) * ry);
        }
        if (!den) { const [x, y] = at(rnd() * 6.28, 1.25); bits(x, y); }
      }
      // the wood's edge behind it, uneven: thick behind a den, a few trees elsewhere
      for (const i of opened) { const x = i % w, y = (i - x) / w; if (x < q.x0 - 1 || x > q.x1 + 1 || (q.up ? y >= q.y0 - 1 : y <= q.y1 + 1)) continue; const deep = M.solid[(y + (q.up ? -1 : 1)) * w + x], p = look === 'den' ? 0.5 : deep ? 0.3 : 0.07; if ((x + y) % 2 === 0 && rnd() < p) plant(tree(), x, y, true); }
    }
    // 4. the opened ground can be walked: reached from the open ground beside it, in the map and in the world
    const flood = (sol, rch, sw, sh, start) => { const st = start.filter(i => !sol[i]); while (st.length) { const i = st.pop(); if (rch[i]) { continue; } const x = i % sw; const nb = [x > 0 ? i - 1 : -1, x + 1 < sw ? i + 1 : -1, i - sw, i + sw].filter(j => j >= 0 && j < sw * sh); if (!nb.some(j => rch[j])) continue; rch[i] = 1; for (const j of nb) if (!sol[j] && !rch[j]) st.push(j); } };
    flood(M.solid, M.reach, w, h, opened);
    for (const R of Rs) if (WILDS.reach) flood(WILDS.solid, WILDS.reach, W, WILDS.h, opened.map(i => { const x = i % w; return (R.oy + (i - x) / w) * W + R.ox + x; }));
  }
}
// (?boxes=1 on the test port 8768: the old rectangles, to compare)
if (OPLACE.on && !(location.port === '8768' && /[?&]boxes=1/.test(location.search))) {
  const it = openPlaces(); if (!(window.zchBootJob && zchBootJob('openplaces', it))) { try { for (let r = it.next(); !r.done; r = it.next()) {} } catch (e) { console.warn('openplaces:', e); } }
}
