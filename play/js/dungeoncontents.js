'use strict';
// WHAT IS INSIDE A DUNGEON CAVE (2026-12-20, the user: "lets work on what should be inside", then "All of A–F" and the picks:
// the campfire, the thin strip, the vaults but the broken purple one, a dungeon-only material, and vault pieces of it).
// The rare dungeon cave (rockcaves.js, one cave in twenty) now holds:
//   A  POCKET CACHES   every pocket of floor you can only reach by pushing a block gets a miner's cache (cavetreasure.js), with
//                      a card in it for sure
//   B  DEEP RELICS     a material found only in dungeon caves: the keeper's chest gives 2-3, a ruins chest 1; at the Workshop
//                      (Z) two of them and an adamantite make orichalcon, three make a red gem
//   C  A CAMPFIRE      on floor 2, in a quiet corner: Enter rests (HP and MP back, the game saved) and opens the campfire's
//                      cooking (home.js campfireMenu)
//   D  A RARE FIND     the first time you go into a dungeon cave, a thin dark strip with its name and a music-box chime
//   F  A SECRET VAULT  on the last floor, three faint sparkles on one wall: Enter there and you are in a small hidden room (one
//                      of Zenonia's own small maps for that land) with gold piled round a chest of 3-5 Deep Relics, once a day.
//                      The warm, frost and desert lands have one; the plain and twilight caves have no small map yet.
// (E, the lore tablets, waits on the user.)
const DCON = {
  relic: { keeper: [2, 3], ruins: [1, 1], vault: [3, 5] },
  camp: { floor: 1, near: 26, gap: 40 },
  strip: { ms: 3200, fade: 500, y: 62 },
  glint: { near: 22, col: '#d8a8ff' },
  // the vault rooms by land (zone): Zenonia's own small maps, as mocked up and picked (_mockups/dungeon_contents F*)
  vaults: { 0: ['oy124'], 1: ['oy124', 'oy145'], 2: ['oe138'], 3: ['oy124', 'oy145'], 4: ['od048'] },
  // the plain and twilight lands have no small room of their own: they get the frost crystal room recoloured (the user's pick,
  // 2026-12-20, mock-ups V1 and V2): [hue, saturation kept, brightness kept, the tileset id its recoloured tiles go under, the frost
  // whites' saturation, their brightness kept]
  vaultTint: { 0: [0.08, 0.5, 0.55, 2061, 0.3, 0.52], 1: [0.74, 0.42, 1.0, 2062, 0.08, 1.0] },
  // a vault's treasure round its chest: [dx, dy, bank, frame, solid]
  hoard: [[-32, 4, '253', 1, 0], [32, 2, '253', 5, 0], [-4, 18, '253', 4, 0]],
};
const dconRoll = ([a, b]) => a + Math.floor(Math.random() * (b - a + 1));
const dconDungeon = w => !!(w && w.rockCave && w.rockCave.cave && !w.rockCave.cave.garden);

// B: the Deep Relic, and what the Workshop makes of it
ITEMS.deeprelic = { name: 'Deep Relic', icon: 0, icon2: 1062, kind: 'rare', use: 'use it at the Workshop (Z), or sell it', hunger: 0, sell: 400,
  desc: 'An old carved piece found only in dungeon caves. The Workshop makes orichalcon and red gems from it.' };
CRAFT_LIST[0].push({ out: MAT.orhalcon, need: [['deeprelic', 2], [MAT.adaman, 1]] }, { out: MAT.red, need: [['deeprelic', 3]] });
CR_FROM.deeprelic = 'Dungeon caves: the keeper\'s chest, ruins chests, secret vaults';
function dconRelics(world, x, y, n) {
  world.drops.push({ kind: 'item', item: { id: 'deeprelic', tier: 0, icon: itemIcon('deeprelic'), n }, x, y });
}

// A: the pockets behind push blocks. The floor is walked from the way in twice: once as if every block could be pushed away, once
// with the blocks standing. Floor the first walk reaches and the second does not lies behind a block; each such pocket (spots
// within two tiles of each other) gets one cache, on open floor as far from the blocks as the pocket allows.
function dconPockets(game, w, door) {
  const C = door.rcCave, f = door.rcFloor || 0, M = MAPS[door.key], pr = game.profile;
  if (!M || !M.reach || typeof cpathWalk !== 'function' || !w.objects.some(o => o.push)) return;
  const walk = keep => { const all = w.objects; w.objects = all.filter(keep); w._grid = null; try { return cpathWalk(w, M.entry[0], M.entry[1] - 2); } finally { w.objects = all; w._grid = null; } };
  const all = walk(o => !o.push && !o.breakable), stuck = walk(o => !o.breakable);
  // (a pocket is often a narrow nook: the cache needs its own tile, one either side and the one in front, not a whole room)
  const free = (x, y) => x >= 0 && y >= 0 && x < M.w && y < M.h && !M.solid[y * M.w + x] && M.reach[y * M.w + x];
  const open = (tx, ty) => free(tx, ty) && free(tx - 1, ty) && free(tx + 1, ty) && free(tx, ty + 1);
  const pushes = w.objects.filter(o => o.push), taken = w.objects.filter(o => o.chest || o.breakable || o.rcStairs).map(o => ({ x: o.x, y: o.bottom }));
  const cand = [];
  for (let ty = 1; ty < M.h - 1; ty++) for (let tx = 1; tx < M.w - 1; tx++) {
    if (!open(tx, ty)) continue; const x = tx * T + 8, y = ty * T + 12;
    if (!cpathCan(all, x, y + 6, 10) || cpathCan(stuck, x, y + 6, 10) || w.blocked(x, y)) continue;
    if (taken.some(q => Math.hypot(q.x - x, q.y - y) < 40) || (M.rcStairs && Math.hypot(M.rcStairs.x - x, M.rcStairs.y - y) < 40)) continue;
    cand.push({ tx, ty, x, y });
  }
  const left = new Set(cand.map((c, i) => i)), groups = [];
  while (left.size) {
    const first = left.values().next().value, g = [first]; left.delete(first);
    for (let k = 0; k < g.length; k++) for (const j of [...left]) if (Math.abs(cand[j].tx - cand[g[k]].tx) <= 2 && Math.abs(cand[j].ty - cand[g[k]].ty) <= 2) { left.delete(j); g.push(j); }
    groups.push(g.map(i => cand[i]));
  }
  groups.forEach((g, k) => {
    const id = `${C.key}_f${f}_p${k}`; if (rcToday(pr, id)) return;
    const c = g.reduce((b, q) => { const d = Math.min(...pushes.map(o => Math.hypot(o.x - q.x, o.bottom - q.y))); return d > b.d ? { q, d } : b; }, { q: g[0], d: -1 }).q;
    const rec = objRec('003', 0); if (!rec) return;
    const o = makeMapObject([3, 0, Math.round(c.x - rec[4] - rec[2] / 2), Math.round(c.y + 4 - rec[5] - rec[3]), 1]); if (!o) return;
    o.ctreas = id; o.caveCache = true; o.pocket = true; w.objects.push(o);
  });
  w._grid = null;
}

// C: the campfire's spot on floor 2: open floor with room on every side, well away from the way in, the stairs, the map's own
// pieces and the poison and spikes (cavehazards.js), the same spot every visit (the cave's seed)
// the pictures painted into a map itself (objA: pits, rugs, statues, wall art), as boxes in map pixels; a placed piece keeps clear of them
function dconPainted(M) {
  if (M._dconPainted) return M._dconPainted;
  return (M._dconPainted = (M.objA || []).map(([b, fi, x, y]) => { const R = objRec(pad3(b), fi); return R ? [x + R[4], y + R[5], x + R[4] + R[2], y + R[5] + R[3]] : null; }).filter(Boolean));
}
const dconOnPainted = (M, x, y, mx, up, down) => dconPainted(M).some(b => x > b[0] - mx && x < b[2] + mx && y > b[1] - up && y < b[3] + down);
function dconCampSpot(w, C, M) {
  if (M.dconCamp !== undefined) return M.dconCamp;
  const r = seededRng(rcHash(C.key + 'camp')), bad = new Set([...CHAZ.poison.tiles, CHAZ.spike.tile]), cells = [];
  const HOT = typeof CTRAP !== 'undefined' && CTRAP.hotByTs[M.tileset] || null, ICE = typeof CTRAP !== 'undefined' && CTRAP.iceByTs[M.tileset] || null;
  const hazAt = (S, x, y) => S && x >= 0 && y >= 0 && x < M.w && y < M.h && S.has((M.ground[y * M.w + x] & 0xff) - 1);
  const ok = (x, y) => x > 0 && y > 0 && x < M.w - 1 && y < M.h - 1 && M.reach[y * M.w + x] && !M.solid[y * M.w + x];
  // (a 3 by 3 patch of clear floor, DCON.camp.gap from the map's standing pieces, or a little closer on a crowded floor; off the
  // slick ice where the floor allows, an ice cave's floor being mostly ice)
  for (const [gap, noIce] of [[DCON.camp.gap, 1], [28, 1], [28, 0]]) { if (cells.length) break;
  for (let ty = 3; ty < M.h - 3; ty++) for (let tx = 3; tx < M.w - 3; tx++) {
    let fine = true;
    for (let dy = -1; dy <= 1 && fine; dy++) for (let dx = -1; dx <= 1 && fine; dx++) { const x = tx + dx, y = ty + dy, i = y * M.w + x; if (!ok(x, y) || (M.tileset === CHAZ.poison.ts && (bad.has(M.ground[i]) || bad.has(M.overlay[i])))) fine = false; }
    // (2026-12-21: never within two tiles of molten lava, cavetraps.js: a rest by the fire stung the hero from the lava next to it)
    for (let dy = -2; dy <= 2 && fine; dy++) for (let dx = -2; dx <= 2 && fine; dx++) if (hazAt(HOT, tx + dx, ty + dy) || (noIce && Math.abs(dx) < 2 && Math.abs(dy) < 2 && hazAt(ICE, tx + dx, ty + dy))) fine = false;
    if (!fine) continue; const x = tx * T + 8, y = ty * T + 12;
    if (Math.hypot(x - M.entry[0], y - M.entry[1]) < 6 * T || (M.rcStairs && Math.hypot(x - M.rcStairs.x, y - M.rcStairs.y) < 5 * T)) continue;
    // (flat pieces on the floor, a pit or a rug of moss, kept clear too, closer: the fire used to sit on a pit's rim)
    if (w.objects.some(o => Math.hypot(o.x - x, (o.bottom || o.y) - y) < (o.ground ? 30 : gap))) continue;
    // (and the pieces painted into the map itself (objA), a pit or a rug: the fire stays a tile clear of each one's picture)
    if (dconOnPainted(M, x, y, 16, 10, 18)) continue;
    cells.push([x, y]);
  } }
  return (M.dconCamp = cells.length ? cells[Math.floor(r() * cells.length)] : null);
}
function dconDrawCamp(o, now) {
  drawCampfire({ x: o.x, y: o.bottom }, now);
  // fireflies round it (pats.js draws them only at night; under the rock it is always night)
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const s = i * 1.7, fx = o.x + Math.sin(now / (1400 + i * 170) + s) * (16 + i * 4), fy = o.bottom - 16 + Math.cos(now / (1100 + i * 130) + s * 1.3) * (7 + i * 2);
    const a = 0.5 + 0.5 * Math.sin(now / (380 + i * 60) + s * 2), g = ctx.createRadialGradient(fx, fy, 0, fx, fy, 4);
    g.addColorStop(0, `rgba(230,255,150,${0.75 * a})`); g.addColorStop(1, 'rgba(180,255,120,0)'); ctx.fillStyle = g; ctx.fillRect(fx - 4, fy - 4, 8, 8);
  }
  ctx.restore();
}
const dconCampNear = w => { const p = w.player; return p && w.objects.find(o => o.rcCamp && Math.hypot(p.x - o.x, p.y - o.bottom) < DCON.camp.near); };

// F: the wall spot on the last floor: open floor with rock above it and floor to either side, away from the way in, the keeper's
// chest and the map's pieces; the cave's seed picks it
function dconGlintSpot(w, C, M) {
  if (M.dconGlint !== undefined) return M.dconGlint;
  const r = seededRng(rcHash(C.key + 'vault')), cells = [], W = M.w;
  const open = (x, y) => M.reach[y * W + x] && !M.solid[y * W + x], rock = (x, y) => M.solid[y * W + x];
  for (let ty = 3; ty < M.h - 2; ty++) for (let tx = 2; tx < W - 2; tx++) {
    if (!open(tx, ty) || !open(tx - 1, ty) || !open(tx + 1, ty) || !open(tx, ty + 1) || !rock(tx, ty - 1) || !rock(tx - 1, ty - 1) || !rock(tx + 1, ty - 1)) continue;
    const x = tx * T + 8, y = ty * T + 4;
    if (Math.hypot(x - M.entry[0], y - M.entry[1]) < 7 * T || (M.rcChest && Math.hypot(x - M.rcChest.x, y - M.rcChest.y) < 5 * T)) continue;
    if (w.objects.some(o => Math.hypot(o.x - x, (o.bottom || o.y) - y) < 32)) continue;
    // (2026-12-21: and not on a piece painted into the map, a statue or a pit by the wall)
    if (dconOnPainted(M, x, y, 8, 4, 12)) continue;
    cells.push([x, y]);
  }
  return (M.dconGlint = cells.length ? cells[Math.floor(r() * cells.length)] : null);
}
const dconVaultKey = C => C.key + '_vault';
const dconVaultMaps = C => (DCON.vaults[C.zone] || []).filter(k => D.world.maps[k]);
const dconGlintNear = w => { const G = w.dconGlint, p = w.player; return G && p && Math.hypot(p.x - G[0], p.y - G[1]) < DCON.glint.near ? G : null; };
// the vault room: the land's small map, its own chests out, the chest and its gold in the middle (rcPlacer keeps them clear
// of walls and paths)
function dconVaultMap(C) {
  const L = dconVaultMaps(C); if (!L.length) return null;
  const tint = DCON.vaultTint[C.zone], src = L[rcHash(C.key) % L.length], key = 'rcvault_' + src + (tint ? '_' + tint[3] : ''); if (MAPS[key]) return key;
  const M = MAPS[key] = ocaveBuild(src, 'A hidden vault');
  M.objB = (M.objB || []).filter(o => +o[0] !== 3 && +o[0] !== 18);
  // (no shore trim: a vault is a sealed room, and trimmed edge cells showed the open water under the map as bright blue lines)
  M.noTrim = true;
  if (tint) { dconTintTiles(M.tileset, tint); M.tileset = tint[3]; M.dconTint = tint; }
  const W = M.w, open = (x, y) => M.reach[y * W + x] && M.open(x, y), ex = M.entry[0] / T | 0, ey = M.entry[1] / T | 0;
  let sx = 0, sy = 0, n = 0; for (let i = 0; i < W * M.h; i++) if (M.reach[i] && !M.solid[i]) { sx += i % W; sy += (i / W) | 0; n++; }
  const P = rcPlacer(M, open, ex, ey), cx = sx / n, cy = sy / n;
  let best = [cx | 0, cy | 0], bd = 1e9;
  for (let y = 2; y < M.h - 2; y++) for (let x = 3; x < W - 3; x++) {
    if (!open(x, y) || !open(x - 2, y) || !open(x + 2, y) || !open(x, y + 1) || Math.hypot(x - ex, y - ey) < 4) continue;
    const d = Math.hypot(x - cx, y - cy); if (d < bd) { bd = d; best = [x, y]; }
  }
  const [x, y] = P.force('003', 0, best[0] * T + 8, best[1] * T + 14, 1);
  M.dconVault = { x, y };
  for (const [dx, dy, b, fi, sol] of DCON.hoard) P.force(b, fi, x + dx, y + dy, sol);
  return key;
}
function dconEnterVault(game, C) {
  const key = dconVaultMap(C); if (!key) return;
  const w0 = game.world, at = { x: w0.door.x, y: w0.door.y };
  exitHouse(game); enterHouse(game, { key, role: 'rcvault', place: `A hidden vault under ${C.name}`, x: at.x, y: at.y, rcCave: C });
  game.toast('Behind the loose stones, a small room nobody has opened in a long time', '#d8c8ff');
  if (typeof SFX !== 'undefined' && SFX.unlock) SFX.unlock();
}
const dconVaultChestNear = w => { const p = w.player; return p && w.objects.find(o => o.rcVault && !o.opened && Math.hypot(p.x - o.x, p.y - o.bottom) < 26); };

// going in: the floor's extras (after the cave, its traps and paths are set up: this wraps all their enterHouse wrappers)
{
  const eh = enterHouse;
  enterHouse = (game, door) => {
    const r = eh(game, door), w = game.world, pr = game.profile;
    if (!door || !w || !w.interior) return r;
    try {
      if (door.role === 'rcvault' && door.rcCave) {
        const C = door.rcCave, M = MAPS[door.key], V = M.dconVault, k = dconVaultKey(C);
        w.rcVault = { cave: C, key: k };
        for (const o of w.objects) if (o.chest && V && Math.abs(o.x - V.x) < 20 && Math.abs(o.bottom - V.y) < 24) { if (rcToday(pr, k)) o.remove = true; else { o.rcVault = k; o.rcZone = C.zone; } }
        // (a recoloured room: its standing pieces in the room's colour too, the chest and the gold as they are)
        if (M.dconTint) for (const o of w.objects) if (o.bank && !o.chest && pad3(o.bank) !== '253' && !o.draw) { o.dconTint = M.dconTint; o.draw = dconDrawTinted; }
        w.objects = w.objects.filter(o => !o.remove);
        return r;
      }
      if (!dconDungeon(w)) return r;
      const C = w.rockCave.cave, f = w.rockCave.floor || 0, M = MAPS[door.key];
      dconPockets(game, w, door);
      // D: the first time into this dungeon cave
      if (f === 0) { pr.dconSeen = pr.dconSeen || {}; if (!pr.dconSeen[C.key]) { pr.dconSeen[C.key] = 1; w.dconStrip = { t0: performance.now(), name: C.name }; if (typeof SFX !== 'undefined' && SFX.unlock) SFX.unlock(); } }
      // C: the campfire on floor 2, and no trap beside it
      if (f === DCON.camp.floor) {
        const s = dconCampSpot(w, C, M);
        if (s) {
          w.objects.push({ x: s[0], y: s[1], bottom: s[1], sortY: s[1], rcCamp: true, draw: dconDrawCamp, box: { x: s[0] - 7, y: s[1] - 5, w: 14, h: 6 } });
          if (w.rcTraps) w.rcTraps = w.rcTraps.filter(t => Math.hypot(t.x - s[0], t.y - s[1]) > 3 * T);
          w._grid = null;
        }
      }
      // F: the wall spot, unless the vault was opened today or this land has no vault room
      if (f === RC.floors - 1 && dconVaultMaps(C).length && !rcToday(pr, dconVaultKey(C))) w.dconGlint = dconGlintSpot(w, C, M);
    } catch (e) { console.warn('dungeon contents', e); }
    return r;
  };
  // Enter beside the campfire, the wall spot or the vault's chest
  const ti = townInteract;
  townInteract = (game, w) => {
    if (w && dconDungeon(w) && dconCampNear(w)) {
      const p = w.player; heal(w, p, p.maxHp); p.mp = p.maxMp; game.save();
      game.toast('You rest by the fire. HP and MP are back, and the game is saved', '#ffb060');
      game.openMenu(campfireMenu()); return true;
    }
    if (w && dconDungeon(w) && dconGlintNear(w)) { dconEnterVault(game, w.rockCave.cave); return true; }
    if (w && w.rcVault) { const o = dconVaultChestNear(w); if (o) { openChest(w, o); return true; } }
    return ti(game, w);
  };
  // the chests: Deep Relics from the keeper's, the ruins' and the vault's
  const oc = openChest;
  openChest = (world, o) => {
    if (o.rcVault) {
      if (o.opened) return;
      const game = window.GAME, pr = game.profile, n = dconRoll(DCON.relic.vault);
      o.opened = true; o.openT = 0; world.rings.push({ x: o.x, y: o.bottom - 6, r: 22, t: 0, col: '#d8a8ff' });
      dconRelics(world, o.x, o.bottom + 8, n); rcMark(pr, o.rcVault); questEvent(game, 'chest'); game.save();
      game.toast(`The vault's chest: ${n} Deep Relics (it fills again tomorrow)`, '#d8c8ff'); return;
    }
    const was = o.opened, r = oc(world, o);
    if (o.rcChest && !was && o.opened) dconRelics(world, o.x, o.bottom + 14, dconRoll(o.rcRich ? DCON.relic.ruins : DCON.relic.keeper));
    if (o.pocket && !was && o.opened) { const Z = ZONES[o.rcZone != null ? o.rcZone : ctreasZone(world)]; world.drops.push({ kind: 'card', item: makeCard(pick(Z.mobs.filter(id => D.monsters[id])), rareGate(rollRank(Z))), x: o.x, y: o.bottom + 16 }); }
    return r;
  };
  // the vault: its finds fly to you as in the caves
  const ui = updateInterior;
  updateInterior = (game, w, dt, inp) => { if (w.rcVault && w.drops && w.drops.length) collectDrops(game, w, dt); return ui(game, w, dt, inp); };
}
// drawn over the cave: the wall spot's sparkles and the prompts
{
  const dw = drawWorld;
  drawWorld = (world, cam, bg, now) => {
    const r = dw(world, cam, bg, now);
    if (!world || !(dconDungeon(world) || world.rcVault) || !cam || (window.GAME && GAME.menu)) return r;
    const Z = world.zoom || ZOOM, S = (x, y) => [(x - cam.x) * Z, (y - cam.y) * Z], say = (wx, wy, s) => { const [x, y] = S(wx, wy); text(s, x, y, '#ffe9a8', 7); };
    resetView();
    const G = world.dconGlint;
    if (G) {
      for (const [dx, dy, ph] of [[-5, -9, 0], [4, -4, 1.3], [-1, 2, 2.6]]) {
        const a = 0.45 + 0.45 * Math.sin(now / 500 + ph), [x, y] = S(G[0] + dx, G[1] + dy), q = 2.2 * Z;
        ctx.globalAlpha = a; ctx.fillStyle = DCON.glint.col; ctx.fillRect(x - q, y - 0.5 * Z, 2 * q, Z); ctx.fillRect(x - 0.5 * Z, y - q, Z, 2 * q); ctx.globalAlpha = 1;
      }
      if (dconGlintNear(world)) say(G[0], G[1] + 14, 'Enter: a draught from the wall');
    }
    const Cp = dconDungeon(world) && dconCampNear(world); if (Cp) say(Cp.x, Cp.bottom + 12, 'Enter: rest and cook');
    const Vc = world.rcVault && dconVaultChestNear(world); if (Vc) say(Vc.x, Vc.bottom + 12, 'Enter: open the chest');
    return r;
  };
}
// D: the strip, drawn over the HUD with the game's other banners
{
  const dhb = drawHoleBanner;
  drawHoleBanner = (game, now) => {
    dhb(game, now);
    const w = game.world, B = w && w.dconStrip; if (!B || game.menu) return;
    const t = now - B.t0, L = DCON.strip; if (t > L.ms) { w.dconStrip = null; return; }
    const a = Math.min(1, t / L.fade, (L.ms - t) / L.fade), y = L.y, h = 24, x0 = VW * 0.2, x1 = VW * 0.8;
    ctx.save(); ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, 'rgba(10,8,18,0)'); g.addColorStop(0.2, 'rgba(10,8,18,0.82)'); g.addColorStop(0.8, 'rgba(10,8,18,0.82)'); g.addColorStop(1, 'rgba(10,8,18,0)');
    ctx.fillStyle = g; ctx.fillRect(x0, y - h / 2, x1 - x0, h);
    ctx.fillStyle = 'rgba(255,210,122,0.55)'; ctx.fillRect(VW * 0.3, y + h / 2 - 1, VW * 0.4, 1);
    text(`✦ ${B.name.toUpperCase()} ✦`, VW / 2, y - 4, '#ffd27a', 9);
    text('a rare dungeon cave', VW / 2, y + 6, '#e8dcc0', 7);
    ctx.restore();
  };
}
// (cooking at the cave's fire: its sparks rise from that fire, not from the village campfire home.js would use)
{
  const cs = campSparks;
  campSparks = game => {
    const w = game.world, c = w && dconDungeon(w) && w.objects.find(o => o.rcCamp);
    if (!c) return cs(game);
    for (let k = 0; k < 8; k++) w.particles.push({ x: c.x + rand(-4, 4), y: c.bottom - 6, vx: rand(-20, 20), vy: rand(-60, -30), t: 0, life: rand(400, 700), col: k % 2 ? '#ffb060' : '#ffe0a0', size: 2, drag: 0.94 });
  };
}
// E: THE OLD TABLETS (2026-12-20, the user: "You draft, I approve"). Each dungeon cave has one carved tablet against a wall of its
// first floor, in its land's colour (bank 314:1 recoloured, as mocked up in E3). Enter reads it: the land's next tale you have
// not read yet, or once all three are read, one picked by the cave. The Journal's CAVE TALES page keeps the ones you have
// read, land by land, to read again.
// (approved by the user 2026-12-20: "Approve, switch on")
const DCON_TALE_ON = true;
const DCON_TALE = {
  near: 24, bank: '314', fi: 1,
  // per land (zone): the tablet's name and the colour it is tinted (null: as drawn, the frost tablet)
  look: { 0: ['Old tablet', '#d8c8a8'], 1: ['Dusk tablet', '#b898f0'], 2: ['Ember tablet', '#e88a6a'], 3: ['Frozen tablet', null], 4: ['Sun tablet', '#f2d070'] },
};
const DCON_TALES = {
  0: [
    { t: 'The troll', s: 'Children were told a troll lived in this cave, so they would keep out. There was no troll. There was a very old man who liked the quiet and paid the parents to tell the story. Nobody ever found out which parents.' },
    { t: 'The lost sword', s: 'A sword was dropped in the dark here and never found. Its owner searched for nine days. On the tenth he bought a new one, which was better, and he never forgave it for that.' },
    { t: 'The rabbits', s: 'A miner dug this hall looking for silver. He found a rabbit, then a second rabbit, then forty. He gave up on silver and sold rabbits for twenty years, and he told anyone who asked that it was the best bad luck he ever had.' },
  ],
  1: [
    { t: 'The moth on trial', s: 'The owls of the grove held a trial in this cave once. The charge was stealing moonlight. The accused was a moth. It was found guilty, sentenced to the lamp by the door, and has never been happier.' },
    { t: 'The lamplighter', s: 'A lamplighter walked these woods every dusk for sixty years. When he died nobody took the job, and the lamps went out one by one. The fireflies took over his route. They are not as punctual, but they do not need paying.' },
    { t: 'The wrong cave', s: 'Someone carved a name into this stone and then scratched it out so hard the stone cracked. Underneath, in much smaller letters: sorry, wrong cave.' },
  ],
  2: [
    { t: 'The fire that came along', s: 'When the islands rose into the sky, the fire under them came along, because nobody told it to stay behind. It still sulks down here. Do not mention the sea.' },
    { t: 'The smith', s: 'A smith built her forge in this hall to save on coal. It worked for three good years. In the fourth, the floor got ambitious.' },
    { t: 'The stairs', s: 'Ask the cloud folk why they never come down here and they will tell you it is the heat. Then watch them look at the stairs. They have wings. They have never climbed anything in their lives, and they do not plan to start.' },
  ],
  3: [
    { t: 'The ferryman', s: 'The lake froze in one night, they say, with the ferryman still halfway across. Spring came to the whole valley except the lake. He is out there still, waiting. The village slides him soup on Sundays, and he slides the bowls back washed.' },
    { t: 'The snowmen', s: 'Every snowman in the Abyss is built by the same old woman. She has made four thousand. She says she is looking for one face and will know it when she sees it. She has not said whose.' },
    { t: 'The bear', s: 'A bear went to sleep in this cave one autumn and woke in the spring of the year after next. It had slept through a whole summer. It still will not talk about it.' },
  ],
  4: [
    { t: 'The worst stair', s: 'The temple builders hid their best gold under the worst stair, so that thieves would trip on the way out. Nine thieves tripped. One of them was a builder.' },
    { t: 'The camel', s: 'A camel once carried a king\'s letter across this desert for forty days. The king had changed his mind by day two. Nobody told the camel. It delivered the letter anyway and was given a medal, which it ate.' },
    { t: 'The songs', s: 'Sand gets into everything in the Sunscorch: shoes, bread, beds, old songs. The singers stopped fighting it a hundred years ago. Every song in the desert has a verse about sand now, even the wedding ones.' },
  ],
};
// the tablet's picture in its land's colour: the sprite's light and shade kept, its colour swapped (made once per land)
const dconTabletPics = {};
function dconTabletPic(z) {
  if (dconTabletPics[z] !== undefined) return dconTabletPics[z];
  const rec = objRec(DCON_TALE.bank, DCON_TALE.fi), src = img(D.objects.img); if (!rec || !src || !src.complete) return null;
  const c = document.createElement('canvas'); c.width = rec[2]; c.height = rec[3]; const g = c.getContext('2d');
  g.drawImage(src, rec[0], rec[1], rec[2], rec[3], 0, 0, rec[2], rec[3]);
  const col = DCON_TALE.look[z] && DCON_TALE.look[z][1];
  if (col) {
    const d = g.getImageData(0, 0, c.width, c.height), p = d.data, R = parseInt(col.slice(1, 3), 16), G = parseInt(col.slice(3, 5), 16), B = parseInt(col.slice(5, 7), 16);
    for (let i = 0; i < p.length; i += 4) {
      if (!p[i + 3]) continue; const L = (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) / 255, k = Math.min(1.25, L * 1.25);
      p[i] = Math.min(255, R * k); p[i + 1] = Math.min(255, G * k); p[i + 2] = Math.min(255, B * k);
    }
    g.putImageData(d, 0, 0);
  }
  return (dconTabletPics[z] = { c, rec });
}
function dconDrawTablet(o) {
  const P = dconTabletPic(o.zone); if (!P) return;
  ctx.drawImage(P.c, Math.round(o.x + P.rec[4]), Math.round(o.bottom - P.rec[3]));
}
// the tablet's spot: against a wall (rock above, floor on both sides and in front), away from the way in and the stairs
function dconTabletSpot(w, C, M) {
  if (M.dconTablet !== undefined) return M.dconTablet;
  const r = seededRng(rcHash(C.key + 'tablet')), cells = [], W = M.w;
  const open = (x, y) => M.reach[y * W + x] && !M.solid[y * W + x], rock = (x, y) => M.solid[y * W + x];
  // (a crowded floor, the crystals of the frost caves or the temple pieces in the desert, gets a second, closer look)
  for (const gap of [40, 26]) { if (cells.length) break;
  for (let ty = 3; ty < M.h - 3; ty++) for (let tx = 2; tx < W - 2; tx++) {
    if (!open(tx, ty) || !open(tx - 1, ty) || !open(tx + 1, ty) || !open(tx, ty + 1) || !open(tx, ty + 2) || !rock(tx, ty - 1) || !rock(tx - 1, ty - 1) || !rock(tx + 1, ty - 1)) continue;
    const x = tx * T + 8, y = ty * T + 14;
    if (Math.hypot(x - M.entry[0], y - M.entry[1]) < 5 * T || (M.rcStairs && Math.hypot(x - M.rcStairs.x, y - M.rcStairs.y) < 5 * T)) continue;
    if (w.objects.some(o => !o.ground && Math.hypot(o.x - x, (o.bottom || o.y) - y) < gap)) continue;
    // (2026-12-21: and clear of the pieces painted into the map: one stood on a pit in a statue-flanked doorway)
    if (dconOnPainted(M, x, y, 12, 6, 20)) continue;
    cells.push([x, y]);
  } }
  return (M.dconTablet = cells.length ? cells[Math.floor(r() * cells.length)] : null);
}
// which tale this tablet tells: the land's first unread one, or, all read, one the cave picks
function dconTalePick(pr, C) {
  const L = DCON_TALES[C.zone] || DCON_TALES[0], read = (pr.dconTales = pr.dconTales || {});
  const i = L.findIndex((q, k) => !read[C.zone + ':' + k]);
  return i >= 0 ? i : rcHash(C.key + 'tale') % L.length;
}
const dconTabletNear = w => { const p = w.player; return p && w.objects.find(o => o.dconTablet && Math.hypot(p.x - o.x, p.y - o.bottom) < DCON_TALE.near); };
{
  const eh = enterHouse;
  enterHouse = (game, door) => {
    const r = eh(game, door), w = game.world;
    try {
      if (DCON_TALE_ON && w && w.interior && dconDungeon(w) && !(w.rockCave.floor || 0)) {
        const C = w.rockCave.cave, s = dconTabletSpot(w, C, MAPS[door.key]);
        if (s) { w.objects.push({ x: s[0], y: s[1], bottom: s[1], sortY: s[1], zone: C.zone in DCON_TALE.look ? C.zone : 0, dconTablet: true, draw: dconDrawTablet, box: { x: s[0] - 7, y: s[1] - 6, w: 14, h: 6 } }); w._grid = null; }
      }
    } catch (e) { console.warn('cave tablet', e); }
    return r;
  };
  const ti = townInteract;
  townInteract = (game, w) => {
    const o = w && dconDungeon(w) && dconTabletNear(w);
    if (!o) return ti(game, w);
    const C = w.rockCave.cave, z = o.zone, k = dconTalePick(game.profile, C), tale = DCON_TALES[z][k];
    game.profile.dconTales[z + ':' + k] = 1; game.save();
    game.openMenu(dialogMenu(DCON_TALE.look[z][0], tale.s)); return true;
  };
  const dw = drawWorld;
  drawWorld = (world, cam, bg, now) => {
    const r = dw(world, cam, bg, now);
    if (!world || !dconDungeon(world) || !cam || (window.GAME && GAME.menu)) return r;
    const o = dconTabletNear(world); if (!o) return r;
    const Z = world.zoom || ZOOM; resetView(); text('Enter: read the old tablet', (o.x - cam.x) * Z, (o.bottom + 12 - cam.y) * Z, '#ffe9a8', 7);
    return r;
  };
}
// THE CAVE TALES PAGE in the Journal: each land's three tales, the ones you have read by name (Up/Down picks one and shows it
// below), the rest as "an unread tablet"
if (DCON_TALE_ON && typeof JOURNAL !== 'undefined') JOURNAL.splice(3, 0, { id: 'tales', title: 'CAVE TALES', sub: 'The old tablets you have read', col: '#e8c8a0' });
{
  const W = 460, row = 30;
  const list = pr => { const out = []; for (const z of [0, 1, 2, 3, 4]) DCON_TALES[z].forEach((q, k) => { if (pr.dconTales && pr.dconTales[z + ':' + k]) out.push({ z, k, q }); }); return out; };
  const jo = journalOpen;
  journalOpen = (game, m, id) => { if (id !== 'tales') return jo(game, m, id); m.view = 'tales'; m.t = 0; m.tsel = 0; };
  const up = updatePause;
  updatePause = (game, m, dt) => {
    if (m.view !== 'tales') return up(game, m, dt);
    m.t += dt; const k = navInput(), n = list(game.profile || {}).length;
    if (n && k.u) m.tsel = (m.tsel + n - 1) % n;
    if (n && k.d) m.tsel = (m.tsel + 1) % n;
    if ((k.back || mouse.click) && m.t > 150) { m.view = 'journal'; m.t = 0; }
  };
  const dp = drawPause;
  drawPause = (game, m, now) => {
    if (m.view !== 'tales') return dp(game, m, now);
    dp(game, { ...m, view: 'journal' }, now);
    const pr = game.profile || {}, got = list(pr), H = 46 + 5 * row + 80, x = VW / 2 - W / 2, y = Math.max(12, VH / 2 - H / 2);
    ctx.fillStyle = 'rgba(6,4,14,0.6)'; ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = '#100a18'; rrect(ctx, x, y, W, H, 6); ctx.fill();
    ctx.strokeStyle = goldFrameGrad(y, H); ctx.lineWidth = 1.2; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 6); ctx.stroke();
    goldText('CAVE TALES', VW / 2, y + 16, 12, { spacing: 3 });
    text(`${got.length} of 15 read · the old tablets stand in the rare dungeon caves`, VW / 2, y + 32, '#d8d0e8', 7.5);
    const sel = got[Math.min(m.tsel || 0, got.length - 1)];
    let ry = y + 46;
    for (const z of [0, 1, 2, 3, 4]) {
      ctx.fillStyle = 'rgba(40,28,52,0.75)'; rrect(ctx, x + 10, ry, W - 20, row - 4, 4); ctx.fill();
      text(ZONES[z].name, x + 18, ry + 7, '#ffe08a', 7.5, 'left');
      // (the land's three tales side by side under its name)
      DCON_TALES[z].forEach((q, k) => {
        const read = pr.dconTales && pr.dconTales[z + ':' + k], on = sel && sel.z === z && sel.k === k;
        text(read ? `${on ? '▸ ' : ''}${q.t}` : 'an unread tablet', x + 18 + k * (W - 36) / 3, ry + 18, on ? '#ffffff' : read ? '#ffe9a8' : '#8a8298', 7, 'left');
      });
      ry += row;
    }
    ctx.fillStyle = 'rgba(24,16,34,0.9)'; rrect(ctx, x + 10, ry, W - 20, 56, 4); ctx.fill();
    if (sel) wrap(sel.q.s, W - 40, 7).slice(0, 5).forEach((l, i) => text(l, x + 20, ry + 9 + i * 10, '#f0e8d8', 7, 'left'));
    else text('Read a tablet in a dungeon cave and its tale is kept here', VW / 2, ry + 26, '#a8a0b8', 7);
    text('Up / Down: pick a tale · Esc: back', VW / 2, y + H - 9, '#b8ae96', 7);
  };
}

// THE RECOLOURED VAULT ROOMS (2026-12-20): the frost room's ice blues and cyans turned to another colour, light and shade kept;
// the near-white frost and highlights dimmed with it so no snow is left in a brown room. The gold, the chest and the dark edge are
// not blue and stay as drawn. Tiles: a recoloured copy of the tileset under its own id (world.js tilesetImg reads TILESET_FIX);
// pieces painted into the map (objA) and standing ones (objB): each picture recoloured once and kept.
function dconTintPx(d, tint) {
  const [hue, ks, kv, , fs = 0.18 * ks, fv = kv] = tint;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), v = mx, s = mx ? (mx - mn) / mx : 0;
    let h = 0; if (mx !== mn) { const c = mx - mn; h = mx === r ? ((g - b) / c) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4; h /= 6; if (h < 0) h += 1; }
    const blue = h >= 0.45 && h <= 0.7 && s > 0.12, frost = s <= 0.12 && v > 0.7;
    if (!blue && !frost) continue;
    const S = blue ? Math.min(1, s * ks) : fs, V = v * (blue ? kv : fv);
    const k = (n) => { const q = (n + hue * 6) % 6; return V - V * S * Math.max(0, Math.min(q, 4 - q, 1)); };
    d[i] = k(5) * 255; d[i + 1] = k(3) * 255; d[i + 2] = k(1) * 255;
  }
}
function dconTintTiles(ts, tint) {
  const id = tint[3]; if (TILESET_FIX[id]) return;
  const src = tilesetImg(ts); if (!src || !(src.width || src.naturalWidth)) return;
  const c = document.createElement('canvas'); c.width = src.width || src.naturalWidth; c.height = src.height || src.naturalHeight;
  const g = c.getContext('2d'); g.drawImage(src, 0, 0);
  const im = g.getImageData(0, 0, c.width, c.height); dconTintPx(im.data, tint); g.putImageData(im, 0, 0);
  D.world.tilesets[id] = D.world.tilesets[ts]; TILESET_FIX[id] = c; if (typeof SOFT_ART !== 'undefined') SOFT_ART.add(c);
}
const dconTintPics = {};
function dconTintRec(bank, fi, tint) {
  const key = pad3(bank) + ':' + fi + ':' + tint[3]; if (dconTintPics[key] !== undefined) return dconTintPics[key];
  const rec = objRec(pad3(bank), fi), src = img(D.objects.img); if (!rec || !src || !src.complete) return null;
  const c = document.createElement('canvas'); c.width = rec[2]; c.height = rec[3]; const g = c.getContext('2d');
  g.drawImage(src, rec[0], rec[1], rec[2], rec[3], 0, 0, rec[2], rec[3]);
  const im = g.getImageData(0, 0, c.width, c.height); dconTintPx(im.data, tint); g.putImageData(im, 0, 0);
  return (dconTintPics[key] = { c, rec });
}
function dconDrawTinted(o) {
  const P = dconTintRec(o.bank, o.fi, o.dconTint); if (!P) return;
  ctx.drawImage(P.c, Math.round(o.x + P.rec[4]), Math.round(o.y + P.rec[5]));
}
{
  const da = drawObjA;
  drawObjA = (g, map, ox, oy) => {
    if (!map || !map.dconTint) return da(g, map, ox, oy);
    for (const [bank, fi, x, y] of map.objA || []) {
      if (FIRE_BANKS.has(pad3(bank)) || edgeExit(map, bank, fi, x, y)) continue;
      const P = dconTintRec(bank, fi, map.dconTint); if (P) g.drawImage(P.c, ox + x + P.rec[4], oy + y + P.rec[5]);
    }
  };
}
