'use strict';
// THE WAYS TO THE SIDE ZONES (2026-12-25, the user: "a better path that leads to side zones to show theres more to explore on the map").
// The way to the Heights or the Depths was a short strip of sand by its bridge, joined to nothing (none at all in the snow and the desert).
//   ROAD   it now branches off the area's own road, winds round the trees to the bridge and runs on a little way inside. Laid in each land's
//          own road tiles: map 088's sandy road in the green lands (the rules of hearth088.js), the frost cobbles in the snow (frostroad.js),
//          the brick road (tiles 4-6, 14-16, 24-26) in the desert, and on the cloud islands loose stepping stones cut from their own art (tiles
//          34 and 83), the user's pick C of 2026-12-25 ("path in the sky area is ugly it doesnt blend well with the cloud").
//   SIGN   a small signpost with a lantern where it leaves the road: an arrow up or down, and beside it what waits there.
// Only the picture changes: nothing here is solid and no ground opens or closes. Painted with the maps (world.js, paintOverworldSteps s2).
const SPATH = { on: true, inside: 9, near: 96, bend: 2.4 };
const spHash = (x, y) => { let h = (x * 374761393 + y * 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return (h ^ (h >>> 16)) / 4294967296; };
// gentle bends: a smooth noise the route prefers to follow
const spBend = (x, y) => { const s = 5, X = Math.floor(x / s), Y = Math.floor(y / s), fx = x / s - X, fy = y / s - Y, m = (a, b, k) => a + (b - a) * k; return m(m(spHash(X, Y), spHash(X + 1, Y), fx), m(spHash(X, Y + 1), spHash(X + 1, Y + 1), fx), fy); };
const spKind = ts => ts === 1 ? 'sand' : ts === 6 ? 'cobble' : ts === 3 ? 'brick' : ts === ISLES.ts ? 'cloud' : null;
// one map as a grid: what is open, what stands there, what is road already
function spGrid(q) {
  if (q.spG) return q.spG; const M = MAPS[q.map], W = M.w, H = M.h, stand = new Uint8Array(W * H), under = new Uint8Array(W * H), road = new Uint8Array(W * H), A = M.tileset === 1 && map088(M) ? bank088Art() : null;
  for (const [b, f, x, y] of M.objB || []) {
    const r = objRec(pad3(b), typeof wholeTree === 'function' ? wholeTree(pad3(b), f) : f); if (!r) continue; const x0 = x + r[4], y0 = y + r[5], x1 = x0 + r[2], y1 = y0 + r[3];
    const mark = (a, ax, ay, bx, by) => { for (let ty = Math.max(0, Math.floor(ay / T)); ty <= Math.min(H - 1, Math.floor((by - 1) / T)); ty++) for (let tx = Math.max(0, Math.floor(ax / T)); tx <= Math.min(W - 1, Math.floor((bx - 1) / T)); tx++) a[ty * W + tx] = 1; };
    mark(under, x0 + 3, y0 + 3, x1 - 3, y1); mark(stand, x0 + 3, Math.max(y0, y1 - 14), x1 - 3, y1);
  }
  if (A) for (let i = 0; i < W * H; i++) { const t = (M.ground[i] & 0xff) - 1; if (t >= 0 && A.mat[t] === 'S') road[i] = 1; }
  if (M.tileset === ISLES.ts) for (let i = 0; i < W * H; i++) { const t = (M.ground[i] & 0xff) - 1; if (t !== 41 && t !== 17 && t !== 19) under[i] = 1; }   // (the clouds' rounded rims: the way keeps to their flat top)
  const open = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return false; const i = (q.oy + y) * WILDS.w + q.ox + x; return !WILDS.solid[i] && (!WILDS.reach || !!WILDS.reach[i]); };
  const G = { M, W, H, stand, under, road, open, A }; if (!(M.tileset === 1 && map088(M) && !A)) q.spG = G;   // (not kept while the land's art is still loading)
  return G;
}
// the cheapest way, two tiles wide, from a cell to the first cell `goal` accepts
// (narrow: only its own cell has to be open, for gaps one tile wide)
function spRoute(G, sx, sy, goal, narrow) {
  const { W, H } = G, N = W * H, cost = new Float32Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), done = new Uint8Array(N), Q = [], s = sy * W + sx;
  const fits = (x, y) => x > 0 && y > 0 && x < W - 2 && y < H - 2 && G.open(x, y) && (narrow || G.open(x + 1, y) && G.open(x, y + 1) && G.open(x + 1, y + 1));
  const four = (a, i) => a[i] + a[i + 1] + a[i + W] + a[i + W + 1], put = (i, c) => { const k = Math.floor(c); (Q[k] = Q[k] || []).push(i); };
  cost[s] = 0; put(s, 0);
  for (let k = 0; k < Q.length; k++) for (let h = 0; Q[k] && h < Q[k].length; h++) {
    const i = Q[k][h]; if (done[i]) continue; done[i] = 1; const x = i % W, y = (i - x) / W;
    if (i !== s && goal(x, y)) { const out = []; for (let j = i; j !== s; j = prev[j]) out.push([j % W, Math.floor(j / W)]); out.push([sx, sy]); return out.reverse(); }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy; if (!fits(nx, ny)) continue; const j = ny * W + nx; if (done[j]) continue;
      const c = cost[i] + 1 + spBend(nx, ny) * SPATH.bend + four(G.stand, j) * 30 + four(G.under, j) * 1.5; if (c < cost[j]) { cost[j] = c; prev[j] = i; put(j, c); }
    }
  }
  return null;
}
// the line people walk through an area with no road of its own: from its west crossing to its east one
function spWalk(R, G) {
  if (R.spW) return R.spW; const i = REGIONS.indexOf(R), set = new Uint8Array(G.W * G.H), end = (bd, x, dir) => { if (!bd) return null; const y = bd.y + Math.floor(bridgeRows(bd) / 2) - R.oy; for (let d = 0; d < 14; d++) for (const o of [0, -1, 1, -2, 2]) if (G.open(x + dir * d, y + o) && G.open(x + dir * d + 1, y + o) && G.open(x + dir * d, y + o + 1) && G.open(x + dir * d + 1, y + o + 1)) return [x + dir * d, y + o]; return null; };
  const a = end(WILDS.bridges[i - 1], 1, 1), b = end(WILDS.bridges[i], G.W - 3, -1), L = a && b ? spRoute(G, a[0], a[1], (x, y) => Math.abs(x - b[0]) <= 1 && Math.abs(y - b[1]) <= 1) : null;
  for (const [x, y] of L || []) set[y * G.W + x] = 1; return (R.spW = { set, any: !!L });
}
// the cells in a column from a map's edge up to (not with) row `to`
const spLead = (x, from, to) => { const L = []; for (let y = from; y !== to; y += Math.sign(to - from)) L.push([x, y]); return L; };
// every way out of an area: { P: road cells by map, sign } worked out once
function spPlan(R) { if (R.spP) return R.spP; const it = R.spJ || spPlanSteps(R); while (!it.next().done); R.spJ = null; return R.spP; }
function* spPlanSteps(R) {
  const out = new Map(), signs = [], lines = [], cloud = R.tileset === ISLES.ts, put = (q, x, y) => { let S = out.get(q); if (!S) out.set(q, S = new Set()); const G = spGrid(q); if (x >= 0 && y >= 0 && x < G.W && y < G.H) S.add(y * G.W + x); };
  const wide = (q, L) => { for (const [x, y] of L) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (spGrid(q).open(x + dx, y + dy)) put(q, x + dx, y + dy); };
  const T1 = R.spT && R.spT.length ? R.spT : null;   // (a goddess town: its ways are part of its own road)
  spGrid(R); yield; if (!T1 && spKind(R.tileset) !== 'sand') { spWalk(R, spGrid(R)); yield; }
  for (const u of R.subs || []) {
    if (!u.path || !u.path.length) continue; const xs = u.path.map(p => p[0]), ys = u.path.map(p => p[1]), gx = Math.min(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), G = spGrid(R), g2 = spGrid(u);
    for (const [x, y] of u.path) for (const q of T1 ? (T1.some(w => w.u === u && w.inside) ? [] : [u]) : [R, u]) if (y >= q.oy && y < q.oy + q.h && x >= q.ox && x < q.ox + q.w) for (const dx of x === gx ? [0, 1] : [0]) put(q, x + dx - q.ox, y - q.oy);
    yield;
    // to the road
    const tw = T1 && T1.find(w => w.u === u); const sx = gx - R.ox, sy = (u.below ? y0 - 2 : y1 + 1) - R.oy, isRoad = (x, y) => G.road[y * G.W + x] && G.open(x, y);
    const anyRoad = G.road.includes(1), toRoad = (x, y) => isRoad(x, y) || isRoad(x + 1, y) || isRoad(x, y + 1) || isRoad(x + 1, y + 1); let L = tw ? [[tw.x, tw.y]] : null;
    for (const nar of [false, true]) if (!L) L = anyRoad ? spRoute(G, sx, sy, toRoad, nar) : null;
    if (!L) { const K = spWalk(R, G); const near = (x, y) => K.set[y * G.W + x] === 1; L = K.any && (spRoute(G, sx, sy, near) || spRoute(G, sx, sy, near, true)) || null; }
    if (L && !tw) wide(R, L);
    if (cloud && L) lines.push([R, tw ? tw.line : [...spLead(gx - R.ox, u.below ? R.h - 1 : 0, sy), ...L]]);   // (the way as a line, for the stones)
    // a little way inside, towards the middle
    const ix = gx - u.ox, iy = (u.below ? y1 + 1 : y0 - 2) - u.oy, cx = u.w / 2, cy = u.h / 2, mid = (x, y) => Math.hypot(x - cx, y - cy) < 5, I = spRoute(g2, ix, iy, mid) || spRoute(g2, ix, iy, mid, true);
    if (I && !(tw && tw.inside)) wide(u, I.slice(0, SPATH.inside)); u.spIn = tw && tw.inside ? tw.inside.n : I ? Math.min(I.length, SPATH.inside) : 0; u.spLen = tw && tw.line ? tw.line.length : L ? L.length : 0;
    if (cloud && I) lines.push([u, [...spLead(ix, u.below ? 0 : u.h - 1, iy), ...I.slice(0, SPATH.inside)]]);
    if (!tw) signs.push({ R, u, L: L || [[sx, sy]] });   // (no signpost in a goddess town: its side grounds are part of her sanctuary)
  }
  yield;
  // (no piece is road on two opposite sides: such a one-cell gap is road)
  for (const [q, S] of out) { const G = spGrid(q), on = (x, y) => x >= 0 && y >= 0 && x < G.W && y < G.H && (S.has(y * G.W + x) || !!G.road[y * G.W + x]); for (let n = 0; n < 2; n++) for (const i of [...S]) { const x = i % G.W, y = (i - x) / G.W; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (!on(nx, ny) && on(nx + dx, ny + dy) && G.open(nx, ny)) S.add(ny * G.W + nx); } } }
  // the signs: beside the path, close to where it leaves the road, on open ground with nothing over it
  const spots = [];
  for (const { u, L } of signs) {
    const G = spGrid(R), S = out.get(R) || new Set(), crate = (x, y) => { const w = typeof GAME !== 'undefined' && GAME && GAME.world, X = (R.ox + x) * T + 8, Y = (R.oy + y) * T + 14; return !!(w && w.overworld && w.objects.some(o => o.breakable && Math.abs(o.x - X) < 20 && Math.abs(o.y - Y) < 24)); },
      free = (x, y) => G.open(x, y) && !S.has(y * G.W + x) && !G.road[y * G.W + x] && !G.under[y * G.W + x] && (loose || G.open(x, y - 1) && !G.under[(y - 1) * G.W + x]); let at = null, loose = false;
    for (loose of [false, true]) for (let k = Math.max(0, L.length - 3); k >= 0 && !at; k--) for (const [dx, dy] of [[2, 0], [-1, 0], [2, 1], [-1, 1], [3, 0], [-2, 0], [0, -1], [0, 2], [3, 1], [-2, 1], [4, 0], [-3, 0], [0, -2], [1, 3]]) { const x = L[k][0] + dx, y = L[k][1] + dy; if (free(x, y) && !crate(x, y) && !spots.some(p => Math.abs(p.x - x) < 3 && Math.abs(p.y - y) < 3)) { at = { x, y }; break; } }
    if (at) spots.push({ ...at, u, wx: (R.ox + at.x) * T + 8, wy: (R.oy + at.y) * T + 14 });
  }
  R.spP = { cells: out, signs: spots, lines };
}
// THE GODDESS TOWNS (2026-12-25, the user: "the zones that lead a path at the goddess haru's haven 5/20 looks bad"): they have a road of their
// own, painted as soft shapes (M.sandShapes, worldgen.js), and a tiled way cut across it. Their ways are shapes of that same road instead:
// from the bridge straight to it, with at most one step aside round what stands in between. Added once, before the town is painted
const spTowns = () => REGIONS.filter(R => typeof isGoddessTown === 'function' && isGoddessTown(R) && (R.subs || []).length && (MAPS[R.map].sandShapes || []).length);
function spTownRoad(R) {
  if (R.spT) return R.spT; const M = MAPS[R.map], sky = R.tileset === ISLES.ts;
  // (the sky town's street was the ash lands' tile 29, pink with a brown rim up here: the clouds' carved stone, as the sky outpost has, worldgen.js skyify)
  if (sky) { M.sandTile = 97; M.sandRim = ['rgba(120,150,210,0.3)', '#ffffff']; M.pathTint = null; }
  const G = spGrid(R), SH = M.sandShapes, own = SH.slice(), ways = [];
  const on = (x, y) => own.some(s => s[0] === 'rect' ? x > s[1] && x < s[3] && y > s[2] && y < s[4] : ((x - s[1]) / s[3]) ** 2 + ((y - s[2]) / s[4]) ** 2 < 1), full = (x, y) => on(x + 0.5, y + 0.5) && on(x + 1.5, y + 0.5);
  const cost = (x, y) => { let c = 1; for (const X of [x, x + 1]) { if (!G.open(X, y)) return 1e9; const i = y * G.W + X; c += G.stand[i] * 30 + G.under[i] * 1.5; } return c; };
  for (const u of R.subs) {
    if (!u.path || !u.path.length) continue; const xs = u.path.map(p => p[0]), ys = u.path.map(p => p[1]), gx = Math.min(...xs) - R.ox, d = u.below ? -1 : 1, edge = u.below ? R.h - 1 : 0, lead = R.tileset === ISLES.ts ? 7 : 5; let best = null;
    const down = (x, y) => { let c = 0; const y0 = y; for (; y >= 0 && y < R.h; y += d) { if (full(x, y)) return { c, y }; c += cost(x, y); if (c > 1e8) return null; } return null; };
    // (straight, or aside at row t to column x: the aside is two tiles high as well)
    for (let x = 1; x < R.w - 2; x++) for (let t = edge + d; t > 0 && t < R.h - 1; t += d) {
      if (x === gx && t !== edge + d) break; let c = x === gx ? 0 : 6 + Math.abs(x - gx) * 0.5, ok = true; if (x !== gx && Math.abs(t - edge) < lead) c += 40;   // (no step aside right at the bridge)
      for (let y = edge; y !== t && ok; y += d) { if (full(gx, y)) ok = false; c += cost(gx, y); }
      if (x !== gx) for (let X = Math.min(x, gx); X <= Math.max(x, gx); X++) { c += (cost(X, t) + cost(X, t + d)) / 2; if (full(X, t) || full(X, t + d)) ok = false; }
      if (!ok || c > 1e8) continue; const e = down(x, t); if (e && (!best || c + e.c < best.c)) best = { c: c + e.c, x, t, y: e.y };
    }
    if (!best) continue; const r = 0.9, box = (x0, y0, x1, y1) => SH.push(['rect', Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1), r]), out = u.below ? R.h + 1 : -1, foot = v => v + (d > 0 ? 1.4 : -0.4);
    if (sky) ;   // (stepping stones: w.line)
    else if (best.x === gx) box(gx, out, gx + 2, foot(best.y));
    else { const a = best.t + (d > 0 ? 0 : 1), b = a + 2 * d; box(gx, out, gx + 2, b); box(Math.min(gx, best.x), a, Math.max(gx, best.x) + 2, b); box(best.x, a, best.x + 2, foot(best.y)); }
    // (over the bridge it goes on a little way in the town's own road, ending round: not in the wilds' cobbles or bricks. The green lands' sandy road is the same sand)
    const w = { u, gx, ...best }; if (sky) { w.line = []; for (let y = edge; y !== best.t; y += d) w.line.push([gx, y]); for (let x = gx; x !== best.x; x += Math.sign(best.x - gx)) w.line.push([x, best.t]); for (let y = best.t; y !== best.y + d; y += d) w.line.push([best.x, y]); }
    else if (spKind(u.tileset) !== 'sand' && u.tileset === R.tileset) {
      const g2 = spGrid(u), ux = gx + R.ox - u.ox, e2 = u.below ? 0 : u.h - 1, d2 = -d; let n = 0; for (let y = e2; n < 8; y += d2, n++) if (y < 0 || y >= u.h || !g2.open(ux, y) || !g2.open(ux + 1, y) || (n > 3 && (g2.stand[y * g2.W + ux] || g2.stand[y * g2.W + ux + 1]))) break;
      const a = u.below ? -1 : u.h + 1, b = u.below ? n : u.h - n; if (n > 3) w.inside = { n, shape: ['rect', ux + u.ox, Math.min(a, b) + u.oy, ux + u.ox + 2, Math.max(a, b) + u.oy, r] };
    }
    ways.push(w);
  }
  return (R.spT = ways);
}
for (const R of spTowns()) try { spTownRoad(R); } catch (e) { console.warn('sidepaths', e); }
// the desert's bricks without the pale sand they are drawn on, so they lie on any of its sands
let SP_BRICK = null;
function spBrick(ts) {
  if (SP_BRICK) return SP_BRICK; const c = document.createElement('canvas'); c.width = ts.width; c.height = ts.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(ts, 0, 0);
  const px = t => g.getImageData((t % 16) * T, Math.floor(t / 16) * T, T, T), key = (d, k) => (d[k] << 16) | (d[k + 1] << 8) | d[k + 2], sand = new Set(), cut = {}; { const d = px(11).data; for (let k = 0; k < d.length; k += 4) sand.add(key(d, k)); }
  return (SP_BRICK = t => { if (cut[t]) return cut[t]; const id = px(t), D0 = id.data; if (t !== 15) for (let k = 0; k < D0.length; k += 4) if (sand.has(key(D0, k))) D0[k + 3] = 0; const o = document.createElement('canvas'); o.width = o.height = T; o.getContext('2d').putImageData(id, 0, 0); SOFT_ART.add(o); return (cut[t] = o); });
}
// THE STEPPING STONES of the cloud islands: three flat stones (tile 34) and three pebbles (tile 83), cut out of their white. They lie along the
// middle of the way, big ones left and right in turn as feet would fall, a small one or a pebble across from each
const SP_STONE = { step: 11, off: 6, cut: null, at: [[34, 0, 0, 14, 8], [34, 6, 8, 10, 8], [34, 0, 10, 6, 6], [83, 2, 2, 6, 4], [83, 1, 8, 5, 4], [83, 10, 10, 6, 4]] };
function spStones(ts) {
  if (SP_STONE.cut) return SP_STONE.cut; return (SP_STONE.cut = SP_STONE.at.map(([t, x, y, w, h]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(ts, (t % 16) * T + x, Math.floor(t / 16) * T + y, w, h, 0, 0, w, h);
    if (t === 34) { const id = g.getImageData(0, 0, w, h), d = id.data; for (let k = 0; k < d.length; k += 4) if (d[k] > 250 && d[k + 1] > 250) d[k + 3] = 0; g.putImageData(id, 0, 0); } SOFT_ART.add(c); return c; }));
}
function spLayStones(g, R, plan, X0, X1) {
  const ts = tilesetImg(ISLES.ts); if (!ts || !TILESET_FIX[ISLES.ts]) return false; const st = spStones(ts), road = isGoddessTown(R) ? MAPS[R.map].sandShapes || [] : [], tile = (t, x, y) => g.drawImage(ts, (t % 16) * T, Math.floor(t / 16) * T, T, T, x, y, T, T);
  const paved = (x, y, m) => road.some(s => s[0] === 'rect' ? x > s[1] - m && x < s[3] + m && y > s[2] - m && y < s[4] + m : ((x - s[1]) / (s[3] + m)) ** 2 + ((y - s[2]) / (s[4] + m)) ** 2 < 1);
  for (const [q, L] of plan.lines || []) {
    const M = MAPS[q.map], W = M.w, H = M.h, flat = (x, y) => { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= W || y >= H) return false; const t = (M.ground[y * W + x] & 0xff) - 1; return t === 41 || t === 17 || t === 19; };
    if (!L || !L.length || !L.some(([x]) => (q.ox + x + 3) * T > X0 && (q.ox + x - 2) * T < X1)) continue;
    // no flowers or wisps under it (the big bush is two tiles, 124 125: both go)
    const clear = new Set(); for (const [x, y] of L) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const a = x + dx, b = y + dy, i = b * W + a; if (!flat(a, b) || (q === R && paved(a + 0.5, b + 0.5, 0.6))) continue; const o = (M.overlay[i] & 0xff) - 1; if (o >= 119 && o <= 125 || (M.ground[i] & 0xff) - 1 !== 41) clear.add(i); if (o === 124 && flat(a + 1, b)) clear.add(i + 1); if (o === 125 && flat(a - 1, b)) clear.add(i - 1); }
    for (const i of clear) tile(41, (q.ox + i % W) * T, (q.oy + Math.floor(i / W)) * T);
    // the line in pixels, its corners rounded off
    let P = L.map(([x, y]) => [(x + 1) * T, (y + 1) * T]); for (let n = 0; n < 2; n++) P = P.map((p, i) => i && i < P.length - 1 ? [(P[i - 1][0] + 2 * p[0] + P[i + 1][0]) / 4, (P[i - 1][1] + 2 * p[1] + P[i + 1][1]) / 4] : p);
    let left = 4, k = 0; for (let i = 1; i < P.length; i++) {
      const [ax, ay] = P[i - 1], dx = P[i][0] - ax, dy = P[i][1] - ay, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
      for (; left < len; left += SP_STONE.step, k++) {
        const h = spHash(L[i][0] * 7 + k, L[i][1] * 5 + 3), side = k & 1 ? 1 : -1, put = (c, o, a) => { const X = ax + ux * (left + a) - uy * o, Y = ay + uy * (left + a) + ux * o; if (!flat((X - 5) / T, Y / T) || !flat((X + 5) / T, Y / T) || (q === R && paved(X / T, Y / T, 0.45))) return; const x = Math.round(q.ox * T + X - c.width / 2), y = Math.round(q.oy * T + Y - c.height / 2); if (h < 0.5) { g.save(); g.translate(x + c.width, y); g.scale(-1, 1); g.drawImage(c, 0, 0); g.restore(); } else g.drawImage(c, x, y); };
        put(st[h < 0.62 ? 0 : 1], side * SP_STONE.off, (h - 0.5) * 2); if (h > 0.2) put(st[2 + Math.floor(h * 97) % 4], -side * (SP_STONE.off + 2), 1);
      }
      left -= len;
    }
  }
  return true;
}
// painted with the area; true when it has laid the ways (world.js then leaves its short strips out)
function sidePathPaint(g, R, X0 = -1e9, X1 = 1e9) {
  if (!SPATH.on || !(R.subs || []).length) return false; const kind = spKind(R.tileset); if (!kind) return false;
  const plan = spPlan(R);
  for (const w of R.spT || []) if (w.inside && w.inside.shape) { const M = MAPS[R.map], ts = tilesetImg(R.tileset), s = w.inside.shape; if (ts && s[3] * T > X0 && s[1] * T < X1) paintSand(g, [s], ts, M.sandTile, M.sandRim, M.pathTint); }
  if (kind === 'cloud') return spLayStones(g, R, plan, X0, X1);
  for (const [q, S] of plan.cells) {
    if (spKind(q.tileset) !== kind) continue; const seen = x => (q.ox + x + 1) * T > X0 && (q.ox + x) * T < X1, G = spGrid(q), M = G.M, W = G.W, H = G.H, X = x => (q.ox + x) * T, Y = y => (q.oy + y) * T, p = (x, y) => x >= 0 && y >= 0 && x < W && y < H && S.has(y * W + x), on = (x, y) => p(x, y) || (x >= 0 && y >= 0 && x < W && y < H && G.road[y * W + x] === 1);
    const ends = y => (y < 0 && q.oy > R.oy) || (y >= H && q.oy < R.oy) || (q === R && (y < 0 || y >= H));   // (off the map's edge the bridge goes on: no brick or cobble rim there)
    if (kind === 'brick') {
      const ts = tilesetImg(q.tileset); if (!ts) return false; const cut = spBrick(ts);
      for (const i of S) { const x = i % W; if (!seen(x)) continue; const y = (i - x) / W, n = p(x, y - 1) || ends(y - 1), s = p(x, y + 1) || ends(y + 1), w = p(x - 1, y), e = p(x + 1, y), t = (!n ? 4 : !s ? 24 : 14) + (!w ? 0 : !e ? 2 : 1); g.drawImage(cut(t), X(x), Y(y)); }
      continue;
    }
    const near = new Set(); for (const i of S) { const x = i % W, y = (i - x) / W; if (!seen(x) && !seen(x - 1) && !seen(x + 1)) continue; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < W && ny < H && !on(nx, ny)) near.add(ny * W + nx); } }
    if (kind === 'cobble') {
      const ts = tilesetImg(q.tileset); if (!ts || typeof froadArt !== 'function') return false; const cut = froadArt(ts).cutOf, mix = (a, b, x, y) => spHash(x, y) < 0.5 ? a : b;
      for (const i of S) { const x = i % W, y = (i - x) / W; if (seen(x)) g.drawImage(cut(FROAD.core), X(x), Y(y)); }
      for (const i of near) {
        const x = i % W, y = (i - x) / W, n = p(x, y - 1), s = p(x, y + 1), w = p(x - 1, y), e = p(x + 1, y); let t = null;
        if (s && e) t = 97; else if (s && w) t = 96; else if (n && e) t = 95; else if (n && w) t = 94; else if (s) t = mix(67, 68, x, y); else if (n) t = mix(77, 78, x, y); else if (e) t = mix(99, 101, x, y); else if (w) t = mix(98, 100, x, y);
        else if (p(x + 1, y + 1)) t = 66; else if (p(x - 1, y + 1)) t = 69; else if (p(x + 1, y - 1)) t = 76; else if (p(x - 1, y - 1)) t = 79;
        if (t != null) g.drawImage(cut(t), X(x), Y(y));
      }
      continue;
    }
    const A = G.A; if (!A) return false; const tile = (im, t, x, y, flip) => { if (!flip) { g.drawImage(im, (t % 16) * T, Math.floor(t / 16) * T, T, T, X(x), Y(y), T, T); return; } g.save(); g.translate(X(x), Y(y) + T); g.scale(1, -1); g.drawImage(im, (t % 16) * T, Math.floor(t / 16) * T, T, T, 0, 0, T, T); g.restore(); };
    for (const i of S) { const x = i % W, y = (i - x) / W; if (!G.road[i] && seen(x)) tile(A.ts, H088.road[spHash(x, y) < 0.5 ? 0 : 1], x, y); }
    for (const i of near) {
      const x = i % W, y = (i - x) / W, gt = (M.ground[i] & 0xff) - 1; if (gt < 0 || A.mat[gt] !== 'G') continue;   // (only grass takes a sandy edge: never a cliff, water or a wall's foot)
      const n = on(x, y - 1), s = on(x, y + 1), w = on(x - 1, y), e = on(x + 1, y); let t = null, flip = false;
      if (s && e) t = 95; else if (s && w) t = 92; else if (n && (e || w)) { t = e ? 95 : 92; flip = true; }
      else if (s) t = x % 2 ? 93 : 94; else if (n) t = x % 2 ? 83 : 84; else if (e) t = y % 2 ? 89 : 99; else if (w) t = y % 2 ? 88 : 98;
      else if (on(x + 1, y + 1)) t = 86; else if (on(x - 1, y + 1)) t = 87; else if (on(x + 1, y - 1)) t = 96; else if (on(x - 1, y - 1)) t = 97;
      if (t == null) continue; tile(A.ts, t, x, y, flip); const ov = (M.overlay[i] & 0xff) - 1; if (ov >= 0) tile(A.over, ov, x, y);
    }
  }
  return true;
}
// is this spot right by one of the signposts? (crates keep off it: props.js placeProp)
const sideSignNear = (R, x, y) => !!R.spP && R.spP.signs.some(s => Math.abs(s.wx - x) < 22 && Math.abs(s.wy - y) < 26);
// THE ROUTES ARE WORKED OUT AHEAD, a step an idle call, before the ground they lie on is painted (one area in one go could cost a phone a frame or two)
{ const idle = bgIdlePaint; bgIdlePaint = function (dl) {
  const Q = BG_IDLE, bg = Q.bg;
  if (SPATH.on && bg && bg === OVERWORLD_BG && waterRef() && !bank088Wait() && bgShown(bg) && !bgMenuWait(bg, Q.cam, Q.vw)) {
    const ch = bgIdleNext(bg, Q.cam, Q.vw), R = ch && REGIONS.find(r => !r.spP && (r.subs || []).length && r.ox * T < ch.x + ch.w + 4 * T && (r.ox + r.w) * T > ch.x - 4 * T);
    if (R) { Q.id = 0; try { const t0 = performance.now(); R.spJ = R.spJ || spPlanSteps(R); do { if (R.spJ.next().done) { R.spJ = null; break; } } while (performance.now() - t0 < 1.5); } catch (e) { R.spJ = null; R.spP = { cells: new Map(), signs: [] }; console.warn('sidepaths', e); } bgIdleAsk(); return; }
  }
  return idle(dl);
}; }
// the signpost, in the crates' browns: a board with an arrow, and a little lantern on its arm
const SP_SIGN = {};
function spSign(below) {
  if (SP_SIGN[below]) return SP_SIGN[below]; const c = document.createElement('canvas'); c.width = 26; c.height = 32; const g = c.getContext('2d'), f = (col, ...r) => { g.fillStyle = col; g.fillRect(...r); };
  f('#3a200e', 9, 3, 5, 29); f('#8a5428', 10, 4, 3, 27); f('#a8682e', 10, 4, 1, 27); f('#5a3416', 12, 4, 1, 27);
  f('#3a200e', 1, 7, 20, 13); f('#a8682e', 2, 8, 18, 11); f('#c8884a', 2, 8, 18, 2); f('#7a4820', 2, 13, 18, 1); f('#7a4820', 2, 18, 18, 1); f('#5a3416', 3, 9, 1, 1); f('#5a3416', 18, 9, 1, 1); f('#5a3416', 3, 17, 1, 1); f('#5a3416', 18, 17, 1, 1);
  const rows = [[10, 2], [9, 4], [8, 6], [7, 8]]; rows.forEach(([x, w], i) => { const y = below ? 16 - i : 10 + i; f('#5a3416', x - 1, y, w + 2, 1); f('#fff0c0', x, y, w, 1); });
  f('#3a200e', 13, 3, 9, 2); f('#8a5428', 13, 3, 8, 1); f('#3a200e', 20, 5, 1, 2); f('#2a1a10', 18, 7, 6, 7); f('#ffd860', 19, 8, 4, 5); f('#fff6c8', 20, 9, 2, 3); f('#6a4a20', 18, 7, 6, 1); f('#6a4a20', 18, 13, 6, 1);
  return (SP_SIGN[below] = c);
}
function drawSideSigns(w, now, items) {
  const p = w.player, here = regionIndexAt(p.x), night = nightK(GAME.profile);
  for (const i of [here - 1, here, here + 1]) {
    const R = REGIONS[i]; if (!R || R.zone < 0 || !(R.subs || []).length || (typeof isGoddessTown === 'function' && isGoddessTown(R))) continue; if (!R.spP && !SPATH.on) continue;
    for (const s of spPlan(R).signs) {
      if (Math.abs(s.wx - p.x) > 440 || Math.abs(s.wy - p.y) > 320) continue; const x = Math.round(s.wx), y = Math.round(s.wy);
      items.push({ y, draw: () => { plOval(x, y - 1, 7, 2.5, 'rgba(0,0,0,0.24)'); ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(spSign(!!s.u.below), x - 12, y - 32); ctx.restore(); } });
      if (night > 0.05) swGlow(w, x + 9, y - 22, 26, '#ffd070', 0.5 * night);
      if (Math.hypot(s.wx - p.x, s.wy - p.y) < SPATH.near && !GAME.menu && !GAME.banner) { const done = (GAME.profile.sideCache || {})[sideKey(R, s.u)] === sideToday(GAME.profile); worldTagLate(w, [[s.u.below ? 'THE DEPTHS' : 'THE HEIGHTS', '#ffe9a8', 7.5], [s.u.below ? 'stronger foes' + (done ? '' : ' · rich treasure') : 'gentle foes' + (done ? '' : ' · a supply chest'), s.u.below ? '#ffb8a0' : '#c8f0c0', 7]], x, y - 48); }
    }
  }
}
const worldTagLate = (w, L, x, y) => (w.nightDraw = w.nightDraw || []).push(() => worldTag(L, x, y));
{ const ds = drawSideShrines; drawSideShrines = (w, now, items) => { const r = ds(w, now, items); try { if (w.overworld && !w.interior) drawSideSigns(w, now, items); } catch (e) { if (!drawSideSigns.warned) { drawSideSigns.warned = true; console.warn('sidepaths', e); } } return r; }; }
