'use strict';
// LANDMARKS: the set pieces that make each zone a place you remember, built from the game's own object art. Every zone
// has its own compositions, placed from the world seed a few areas apart along the road, so the same hero always finds
// them in the same spot:
//   Verdant Fields  Windmill Hill · the Great Oak · the Old Colonnade · a Hunters' Camp
//   Twilight Grove  Spirit Hollow · the Hollow Giant · the Sunken Cloister
//   Skyreach Isles    the Old Foundry · the Hall of Kings · the Titan Graveyard · a Dune Camp
//   Frozen Abyss    an Igloo Hamlet · the Crystal Garden · the Frozen Leviathan · the Ice Arches
// A piece only goes down on open ground with a walkable ring around it, so it can never close off a road.
// Walking up to one for the first time counts it as discovered (pr.landmarks), with a little EXP.
// Items: [bank, frame, x, y, ground?], x/y in tiles from the piece's top-left, at the sprite's bottom centre. No fire
// here, ever (FIRE_BANKS also refuses it).
const LANDMARKS = [
  [ { name: 'Windmill Hill', w: 18, h: 12, n: 2, items: [[58, 0, 4, 7.5], [296, 0, 14, 7.5], [58, 0, 9, 12], [59, 0, 2.5, 11.5], [59, 0, 15.5, 11.5], [42, 0, 9, 4]] },
    { name: 'The Great Oak', w: 18, h: 12, n: 2, items: [[46, 2, 9, 10], [55, 11, 2.5, 10], [55, 11, 15.5, 11], [60, 0, 3.5, 5], [60, 0, 14.5, 5]] },
    { name: 'The Old Colonnade', w: 16, h: 11, n: 2, items: [[68, 1, 2, 4.5], [68, 2, 6, 4.5], [68, 2, 10, 4.5], [68, 1, 14, 4.5], [68, 0, 2, 10], [68, 1, 6, 10], [68, 1, 10, 10], [68, 0, 14, 10], [75, 0, 8, 7.6]] },
    { name: "The Hunters' Camp", w: 16, h: 10, n: 1, items: [[5, 0, 5, 7], [5, 0, 12, 8.5], [59, 0, 3.5, 9.5], [42, 0, 13, 4]] } ],
  [ { name: 'Spirit Hollow', w: 18, h: 12, n: 2, items: [[201, 1, 4, 7], [201, 1, 14, 7], [201, 0, 9, 5], [201, 0, 3, 11], [201, 0, 15, 11], [201, 2, 9, 10], [60, 0, 6.5, 9.5], [60, 0, 11.5, 9.5]] },
    { name: 'The Hollow Giant', w: 18, h: 12, n: 2, items: [[46, 3, 9, 10], [46, 4, 3.5, 11], [55, 11, 15, 10], [248, 1, 14, 6]] },
    { name: 'The Sunken Cloister', w: 18, h: 12, n: 2, items: [[298, 0, 3, 5], [298, 0, 7, 5], [298, 0, 11, 5], [298, 0, 15, 5], [298, 0, 3, 11], [298, 0, 7, 11], [298, 0, 11, 11], [298, 0, 15, 11], [248, 0, 9, 9], [285, 0, 5, 8.5], [285, 0, 13, 8.5]] } ],
  [ { name: 'The Old Foundry', w: 18, h: 12, n: 2, items: [[272, 0, 4, 7], [272, 4, 13, 7.5], [272, 0, 5, 11.8], [273, 0, 9, 2.5], [293, 0, 11, 10.5], [293, 1, 13.5, 11]] },
    { name: 'The Hall of Kings', w: 18, h: 11, n: 2, items: [[33, 2, 2, 4.5], [33, 6, 5.5, 4.5], [33, 2, 9, 4.5], [33, 6, 12.5, 4.5], [33, 2, 16, 4.5], [33, 2, 2, 10], [33, 6, 5.5, 10], [33, 4, 9, 10], [33, 6, 12.5, 10], [33, 2, 16, 10]] },
    { name: 'The Titan Graveyard', w: 18, h: 11, n: 2, items: [[247, 1, 6, 6.5], [247, 0, 13, 10], [29, 0, 2, 10.5], [29, 1, 11, 4.5], [247, 4, 15.5, 4.5], [247, 5, 2.5, 4.5]] },
    { name: 'The Dune Camp', w: 16, h: 10, n: 1, items: [[47, 0, 8, 7, true], [47, 1, 3, 9, true], [5, 0, 5, 7], [5, 0, 12, 8], [246, 0, 14.5, 3.5], [29, 0, 2, 3.5]] } ],
  [ { name: 'The Igloo Hamlet', w: 18, h: 12, n: 2, items: [[41, 3, 6.5, 6.5], [41, 1, 14, 6], [41, 0, 3, 11], [41, 2, 14.5, 11], [42, 1, 9, 10.5], [40, 1, 1, 3.5], [40, 1, 17, 3]] },
    { name: 'The Crystal Garden', w: 18, h: 11, n: 2, items: [[264, 0, 4, 6], [264, 0, 9, 4.5], [264, 0, 14, 6], [264, 7, 3, 10], [264, 7, 15, 10], [254, 0, 9, 9.5], [264, 14, 6, 9], [264, 14, 12, 9]] },
    { name: 'The Frozen Leviathan', w: 16, h: 10, n: 1, items: [[262, 0, 8, 7], [264, 15, 2, 9], [264, 15, 14, 9], [264, 7, 8, 9.8], [50, 5, 2.5, 4], [50, 5, 13.5, 4]] },
    { name: 'The Ice Arches', w: 16, h: 9, n: 2, items: [[265, 0, 3, 5], [265, 1, 8, 5], [265, 2, 13, 5], [264, 7, 5.5, 8], [264, 7, 10.5, 8]] } ],
];
const LANDMARK_FOUND = { r: 130, exp: 0.1 };
const LM_RING = 1;   // walkable tiles kept clear all the way round a piece
const LM_CLEAR = new Set(['001', '002', '040', '043', '045', '050', '066']);   // trees, rocks and flowers make way for a set piece
// which tiles of an area can hold a piece, as a summed table so any rectangle is one lookup
// (2026-11-29, smoother start-up) the checks that depend only on the world seed (river, cliff ground, water, bridges, side-area
// paths, plateaus) are worked out ahead by lmStaticSteps, a row of tiles a step, which main.js's start-up runs a slice at a time
// with breaths for the loading screen (all of it ran inside the first makeOverworld: ~2 s). The two that look at the world being
// built (walkable ground, the decks) stay in landmarkTable, asked in the same order as before. Only made once the map art is
// ready (waterRef: cliffGround reads it), as it is when the first world is built; otherwise landmarkTable asks everything itself.
const LM_STEP_TILES = 32;
function* lmStaticSteps(R) {
  if (R._lm || R._lms || typeof waterRef !== 'function' || !waterRef()) return;
  const ML = regMap(R), W = R.w, H = R.h, river = new Uint8Array(W * H), rest = new Uint8Array(W * H);
  // (the map picture cliffGround reads: drawn a row of tiles a step, the way world.js's idle painter draws one (MAP_PRE), then read
  // once in a step of its own; cliffGround and mapBg take it from there exactly as if they had drawn it themselves)
  if ((R.tileset === 1 || R.tileset === 201) && typeof GROUND_PX === 'object' && !GROUND_PX[R.map]) {
    const key = R.map, M = MAPS[key];
    if (M && typeof MAP_BG === 'object' && !MAP_BG[key] && typeof renderMapBgSteps === 'function' && typeof MAP_PRE === 'object' && !MAP_PRE.has(M)) {
      // PHONE START-UP (2026-12-08): only a CPU map is drawn out step by step here (flush = soft). A graphics-card map is not: on the
      // user's phone each draw-out waited for the graphics card, ~375 waits a map, 32 of the 54 s before the title. Its row steps stay,
      // and cliffGround's one read below draws it out in a single wait. The same pixels either way.
      const noObjA = key !== 'arena2', soft = mapSoft(key), P = { gen: renderMapBgSteps(M, noObjA, soft, soft), noObjA, soft, c: null };
      MAP_PRE.set(M, P);
      let r = P.gen.next(); while (!r.done) { yield; r = P.gen.next(); }
      P.c = r.value;
    }
    cliffGround(R, R.ox * T + 8, R.oy * T + 8); yield;
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const tx = R.ox + x, ty = R.oy + y, px = tx * T + 8, py = ty * T + 8, i = y * W + x;
      river[i] = inRiverAt(px, py) ? 1 : 0;
      rest[i] = cliffGround(R, px, py) || waterTile(ML.tileset, (ML.ground[y * ML.w + x] & 0xff) - 1)
        || WILDS.bridges.some(b => b && tx >= b.x0 - 3 && tx <= b.x1 + 3 && ty >= b.y - 3 && ty <= b.y + bridgeRows(b) + 2)
        || (R.subs || []).some(u => (u.path || []).some(([qx, qy]) => Math.abs(qx - tx) <= 2 && Math.abs(qy - ty) <= 2))
        || (typeof platNear === 'function' && platNear(tx, ty, 3)) ? 1 : 0;
      // (a step every LM_STEP_TILES tiles, so a slower phone still gets its frames)
      if ((x + 1) % LM_STEP_TILES === 0 || x === W - 1) yield;
    }
  }
  if (!R._lms) R._lms = { river, rest };
}
// (old: the ground as it was before zoneshapes.js cut the coasts, so that every random pick falls as it always did)
function landmarkTable(w, R, old = false) {
  if (old ? R._lm0 : R._lm) return old ? R._lm0 : R._lm;
  const ML = regMap(R), W = R.w, H = R.h, S = new Int32Array((W + 1) * (H + 1)), St = R._lms;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const tx = R.ox + x, ty = R.oy + y, px = tx * T + 8, py = ty * T + 8, g = ty * WILDS.w + tx, was = old && ZSHAPE.old[g] !== ZSHAPE.now[g];
    const bad = was ? !ZSHAPE.old[g] : St ? !mapReach(w.map, px, py) || St.river[y * W + x] || onDeck(w, px, py) || St.rest[y * W + x]
      : !mapReach(w.map, px, py) || inRiverAt(px, py) || onDeck(w, px, py) || cliffGround(R, px, py) || waterTile(ML.tileset, (ML.ground[y * ML.w + x] & 0xff) - 1)
      || WILDS.bridges.some(b => b && tx >= b.x0 - 3 && tx <= b.x1 + 3 && ty >= b.y - 3 && ty <= b.y + bridgeRows(b) + 2)
      || (R.subs || []).some(u => (u.path || []).some(([qx, qy]) => Math.abs(qx - tx) <= 2 && Math.abs(qy - ty) <= 2))
      || (typeof platNear === 'function' && platNear(tx, ty, 3));   // (clear of the plateaus and their stairs: plateaus.js)
    // (and off the road and out of its rooms, worldgen.js POCKETS: a room's piece is put in by sites.js)
    const bad2 = bad || genKeep(ML, x, y);
    S[(y + 1) * (W + 1) + x + 1] = (bad2 ? 1 : 0) + S[y * (W + 1) + x + 1] + S[(y + 1) * (W + 1) + x] - S[y * (W + 1) + x];
  }
  if (old) return (R._lm0 = S);
  if (!ML.sea || R._lm0) R._lms = null;
  return (R._lm = S);
}
// (2026-11-29, smoother start-up) LM_FIX: while a plan is searched (planLandmarks, sites.js planSites) nothing is added to or taken
// from the world, so each area's fixed things are listed once for the whole search, not again for every try (~0.5-0.9 s of the
// first makeOverworld). Outside a search it is null and every call lists them itself, as before.
let LM_FIX = null;
// a random top-left tile where piece L and its ring fit in area R, on open ground with nothing fixed in the way
function landmarkSpot(w, R, L, r) {
  const cut = regMap(R).sea && typeof ZSHAPE !== 'undefined' && ZSHAPE.old, S = landmarkTable(w, R, !!cut), W = R.w, M = LM_RING, a = L.w + M * 2 + 1, b = L.h + M * 2 + 1, spots = [];
  for (let y = 1; y + b < R.h - 1; y++) for (let x = 1; x + a < W - 1; x++)
    if (!(S[(y + b) * (W + 1) + x + a] - S[y * (W + 1) + x + a] - S[(y + b) * (W + 1) + x] + S[y * (W + 1) + x])) spots.push([x, y]);
  const fix0 = LM_FIX && LM_FIX.objs === w.objects && LM_FIX.n === w.objects.length ? LM_FIX.m.get(R) : null;
  const mine = cut && regMap(R).shapeNew, isNew = o => mine && mine.has([o.bank === undefined ? '' : +o.bank, o.fi, Math.round(o.x) - R.ox * T, Math.round(o.y) - R.oy * T].join());   // (nor are its new bushes in the way)
  const fixed = fix0 || [...(cut ? w.objects.filter(o => !o.box || !isNew(o)) : w.objects), ...(cut ? (regMap(R).shapeGone || []).map(o => makeMapObject([o[0], o[1], o[2] + R.ox * T, o[3] + R.oy * T])).filter(Boolean) : [])].filter(o => o.box && !LM_CLEAR.has(o.bank) && o.box.x < (R.ox + R.w) * T && o.box.x + o.box.w > R.ox * T);
  if (LM_FIX && !fix0) { if (LM_FIX.objs !== w.objects || LM_FIX.n !== w.objects.length) { LM_FIX.m.clear(); LM_FIX.objs = w.objects; LM_FIX.n = w.objects.length; } LM_FIX.m.set(R, fixed); }
  for (let t = 0; t < 40 && spots.length; t++) {
    const [x, y] = spots.splice(Math.floor(r() * spots.length), 1)[0], x0 = (R.ox + x) * T, y0 = (R.oy + y) * T, x1 = x0 + a * T, y1 = y0 + b * T;
    if (fixed.some(o => o.box.x < x1 && o.box.x + o.box.w > x0 && o.box.y < y1 && o.box.y + o.box.h > y0)) continue;
    if ((w.guardians || []).some(G => G.at && Math.abs(G.at.x - (x0 + x1) / 2) < 260)) continue;
    // (the coast or its wood is there now: the nearest clear ground instead, zoneshapes.js)
    if (cut) { const N = landmarkTable(w, R), ok = (x, y) => !(N[(y + b) * (W + 1) + x + a] - N[y * (W + 1) + x + a] - N[(y + b) * (W + 1) + x] + N[y * (W + 1) + x]); let best = null, bd = 1e9;
      if (!ok(x, y)) { for (let v = 1; v + b < R.h - 1; v++) for (let u = 1; u + a < W - 1; u++) { const d = Math.hypot(u - x, v - y); if (d >= bd || !ok(u, v)) continue; const p = (R.ox + u) * T, q = (R.oy + v) * T; if (fixed.some(o => o.box.x < p + a * T && o.box.x + o.box.w > p && o.box.y < q + b * T && o.box.y + o.box.h > q)) continue; bd = d; best = [u, v]; } if (!best) continue; const at = [R.ox + best[0] + M, R.oy + best[1] + M]; at.was = [R.ox + x + M, R.oy + y + M]; return at; } }
    return [R.ox + x + M, R.oy + y + M];
  }
  return null;
}
// the ground a piece takes (its own tiles and LM_RING round them), and whether an object makes way for it there
function lmRect(rx, ry, L) { const M = LM_RING; return [(rx - M) * T, (ry - M) * T, (rx + L.w + M + 1) * T, (ry + L.h + M + 1) * T]; }
const lmGone = (o, r) => !o.chest && o.x >= r[0] && o.x < r[2] && o.bottom >= r[1] && o.bottom < r[3] && (!o.box || LM_CLEAR.has(o.bank));
function landmarkPlace(w, R, rx, ry, L, z, site = false) {
  const r = lmRect(rx, ry, L);
  // (2026-11-29: the same objects make way, in one pass; the list is only copied when something does)
  { const A = w.objects; let out = null;
    for (let i = 0; i < A.length; i++) { const o = A[i], gone = lmGone(o, r); if (gone) { if (!out) out = A.slice(0, i); } else if (out) out.push(o); }
    if (out) w.objects = out; }
  landmarkAdd(w, R, rx, ry, L, z, site);
}
// (2026-12-03, lag report HF5FUT: the putting in, apart from the making way, so sites.js placeSites can clear the ground of all its
// pieces in one pass)
function landmarkAdd(w, R, rx, ry, L, z, site = false) {
  for (const it of L.items) {
    const S = z === 2 && SKY_SWAP[it[0]], bank = S ? S[0] : it[0], fi = S ? S[1] : it[1], [, , tx, ty, ground] = it;
    const f = objFrame(bank, fi); if (!f) continue;
    const o = makeMapObject([bank, fi, Math.round((rx + tx) * T - (f[4] + f[2] / 2)), Math.round((ry + ty) * T - (f[5] + f[3]))]); if (!o) continue;
    o.region = R; if (!site) o.landmark = L.name;
    if (ground) { o.ground = true; o.box = null; }
    else if (GIANT_TREE(o)) giantTreeBox(o);
    else if (!o.box && f[3] >= 20) { const bw = Math.min(f[2] * 0.72, 90), bh = Math.min(f[3] * 0.3, 28); o.box = { x: rx * T + tx * T - bw / 2, y: o.bottom - bh, w: bw, h: bh }; }
    w.objects.push(o);
  }
  if (!site) (w.landmarks = w.landmarks || []).push({ name: L.name, z, x: (rx + L.w / 2) * T, y: (ry + L.h / 2) * T, key: `${z}:${L.name}:${w.landmarks ? w.landmarks.filter(q => q.name === L.name).length : 0}` });
  w._grid = null;
}
// the search runs once per world seed (a return to town rebuilds the Wilds, the same pieces in the same spots)
function lmSearch(f) { LM_FIX = { objs: null, n: -1, m: new Map() }; try { return f(); } finally { LM_FIX = null; } }
const LM_PLAN = {};
function placeLandmarks(w) {
  const plan = LM_PLAN[WORLD_SEED] || (LM_PLAN[WORLD_SEED] = lmSearch(() => planLandmarks(w)));
  for (const [z, i, ri, rx, ry] of plan) landmarkPlace(w, REGIONS[ri], rx, ry, LANDMARKS[z][i], z);
}
function planLandmarks(w) {
  const r = seededRng((WORLD_SEED ^ 0x51ED) >>> 0), out = [];
  for (let z = 0; z < LANDMARKS.length; z++) {
    const regs = zoneAreas(z).slice(1, -1).filter(R => !isGoddessTown(R)); if (!regs.length) continue;
    const pieces = LANDMARKS[z].flatMap((L, i) => Array.from({ length: L.n }, () => i)), step = regs.length / pieces.length;
    const order = pieces.map(i => [r(), i]).sort((a, b) => a[0] - b[0]).map(q => q[1]), taken = new Set();
    order.forEach((i, n) => {
      const first = Math.floor(n * step);   // spaced along the road: each looks in its own stretch of areas first, then on
      for (let k = 0; k < regs.length; k++) {
        const R = regs[(first + k) % regs.length]; if (taken.has(R)) continue;   // one to an area
        const at = landmarkSpot(w, R, LANDMARKS[z][i], r); if (!at) continue;
        taken.add(R); out.push([z, i, REGIONS.indexOf(R), at[0], at[1]]); break;
      }
    });
  }
  return out;
}
// each world frame (main.js): walking up to a landmark for the first time
function landmarkTick(game, w) {
  const pr = game.profile, p = w.player; if (!pr || !p || !w.landmarks || game.menu) return;
  wellTick(game, w);
  const seen = pr.landmarks || (pr.landmarks = {});
  for (const L of w.landmarks) {
    if (seen[L.key] || Math.abs(L.x - p.x) > LANDMARK_FOUND.r || Math.hypot(L.x - p.x, L.y - p.y) > LANDMARK_FOUND.r) continue;
    seen[L.key] = true; game.gainExp(Math.round(expNeed(pr.lv || 1) * LANDMARK_FOUND.exp));
    game.toast(`★ Discovered ${L.name} (${Object.keys(seen).length} of ${w.landmarks.length} landmarks)`, '#ffe9a8'); game.save();
  }
}
