'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_20.js'] = 1;
// ==== js/rockcaves.js ====
'use strict';
// ROCK CAVES: real caves to wander, in the original game's own dark cave style: map z2f (tiles_2) is a true cave, rock walls
// with rounded corners round black rock on a dark stone floor. Rather than guess which wall piece goes where, the builder
// LEARNS it from that map (and z2g): for every 3x3 pattern of rock and floor, the tile the original uses there. A cave is
// laid out the way z2f is, square rooms joined by square tunnels (on a 2-tile grid, so every shape is one the original
// has), then each cell gets the learned tile for its pattern. Floors are the plain stone tiles only (no bones or skulls).
// Each cave is grown from a seed (so it is the same every visit) and entered like a house (houses.js enterHouse with role
// 'rockcave'): walk back onto the way in to leave. It is dark inside: a soft light goes with you.
// (The black holes are called "caves" in caves.js; these are a different thing: w.rockCave.)
const RCAVE = {
  ts: 2, learnFrom: ['z2f', 'z2g'], BW: 18, BH: 14, B: 2, rooms: [6, 8],
  floor: 29, floorVar: [30, 9, 10, 19, 20, 89], varChance: 0.1,   // (ground values: tile + 1; 39/40 are a ribcage and a bone, 130 a hole)
  dark: 0.6, light: 130,   // the darkness, and the radius of the light round the hero (screen px)
};
let RCAVE_TAB = null;
function rcLearn() {
  if (RCAVE_TAB) return RCAVE_TAB; const tab = {};
  for (const k of RCAVE.learnFrom) {
    const M = MAPS[k]; if (!M) continue; const W = M.w, H = M.h, S = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? 1 : M.solid[y * W + x] ? 1 : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!S(x, y)) continue;
      let key = 0, b = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { key |= S(x + dx, y + dy) << b; b++; }
      const pair = `${M.ground[y * W + x] & 0xff}:${M.overlay ? M.overlay[y * W + x] & 0xff : 0}`, T0 = tab[key] || (tab[key] = {}); T0[pair] = (T0[pair] || 0) + 1;
    }
  }
  for (const k in tab) tab[k] = Object.entries(tab[k]).sort((a, b) => b[1] - a[1])[0][0].split(':').map(Number);   // the commonest for each pattern
  return (RCAVE_TAB = tab);
}
function buildRockCave(seed, opt = {}) {
  const r = seededRng(seed >>> 0), BW = RCAVE.BW, BH = RCAVE.BH, B = RCAVE.B, W = BW * B, H = BH * B;
  const G = Array.from({ length: BH }, () => Array(BW).fill(1)), rooms = [], want = RCAVE.rooms[0] + Math.floor(r() * (RCAVE.rooms[1] - RCAVE.rooms[0] + 1));
  for (let k = 0; k < 80 && rooms.length < want; k++) {
    const w = 2 + Math.floor(r() * 4), h = 2 + Math.floor(r() * 3), x = 1 + Math.floor(r() * (BW - w - 2)), y = 1 + Math.floor(r() * (BH - h - 2));
    if (rooms.some(R => x < R.x + R.w + 1 && x + w + 1 > R.x && y < R.y + R.h + 1 && y + h + 1 > R.y)) continue;
    rooms.push({ x, y, w, h }); for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) G[yy][xx] = 0;
  }
  rooms.sort((a, b) => a.x - b.x);
  for (let i = 1; i < rooms.length; i++) {   // each room to the next by a tunnel with one bend
    const a = rooms[i - 1], b = rooms[i]; let x = a.x + (a.w >> 1), y = a.y + (a.h >> 1); const tx = b.x + (b.w >> 1), ty = b.y + (b.h >> 1);
    if (r() < 0.5) { while (x !== tx) { G[y][x] = 0; x += Math.sign(tx - x); } while (y !== ty) { G[y][x] = 0; y += Math.sign(ty - y); } }
    else { while (y !== ty) { G[y][x] = 0; y += Math.sign(ty - y); } while (x !== tx) { G[y][x] = 0; x += Math.sign(tx - x); } }
    G[y][x] = 0;
  }
  const S = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? true : G[Math.floor(y / B)][Math.floor(x / B)] === 1;
  const tab = rcLearn(), M = blankMap(W, H, RCAVE.ts, 0), full = tab[511] || [1, 0];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (!S(x, y)) { M.ground[i] = r() < RCAVE.varChance ? RCAVE.floorVar[Math.floor(r() * RCAVE.floorVar.length)] : RCAVE.floor; M.overlay[i] = 0; M.solid[i] = 0; continue; }
    let key = 0, b = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { key |= (S(x + dx, y + dy) ? 1 : 0) << b; b++; }
    const [g, o] = tab[key] || full; M.ground[i] = g | 0x100; M.overlay[i] = o; M.solid[i] = 1;
  }
  // the way in: the open spot lowest down (nearest the middle); the way on (deeper): the open spot farthest from it
  let ent = null, bd = 1e9;
  for (let y = H - 2; y > 1 && !ent; y--) for (let x = 1; x < W - 1; x++) if (!S(x, y) && !S(x, y - 1)) { const d = Math.abs(x - W / 2); if (d < bd) { bd = d; ent = [x, y]; } }
  if (!ent) ent = [W >> 1, H - 4];
  const entry = [ent[0] * T + 8, ent[1] * T + 12];
  let far = ent, fd = -1;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (!S(x, y) && !S(x, y + 1) && !S(x - 1, y) && !S(x + 1, y)) { const d = Math.hypot(x - ent[0], (y - ent[1]) * 1.2); if (d > fd) { fd = d; far = [x, y]; } }
  Object.assign(M, { name: opt.name || 'Cave', entry, spawn: entry, deep: [far[0] * T + 8, far[1] * T + 12], open: (x, y) => !S(x, y) });
  floodReach(M, ent[0], ent[1]);
  return M;
}
// the darkness: drawn over the cave, with a soft hole of light round the hero and any glowing thing (w.rockCave.lights)
const RCAVE_DARK = document.createElement('canvas');
const RC_DAY = { r: 84, a: 0.9, dy: 16, tint: 0.32 };   // the daylight at the way out: its reach, how much dark it lifts, how far below the exit spot it centres, its glow
function drawRockCaveDark(w) {
  const C = w.rockCave, cam = w.cam; if (!C || !cam) return;
  if (RCAVE_DARK.width !== VW * RES) { RCAVE_DARK.width = VW * RES; RCAVE_DARK.height = VH * RES; }
  const g = RCAVE_DARK.getContext('2d'); g.setTransform(RES, 0, 0, RES, 0, 0);
  g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, VW, VH);
  const dk = rcLook(C.cave).dark; g.fillStyle = `rgba(${dk},${RCAVE.dark})`; g.fillRect(0, 0, VW, VH);
  g.globalCompositeOperation = 'destination-out';
  const Z = w.zoom || ZOOM, hole = (wx, wy, r, a) => {
    const x = (wx - cam.x) * Z, y = (wy - cam.y) * Z; if (x < -r || y < -r || x > VW + r || y > VH + r) return;
    const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, `rgba(0,0,0,${a})`); rg.addColorStop(0.55, `rgba(0,0,0,${a * 0.75})`); rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  };
  const p = w.player; if (p) hole(p.x, p.y - 12, RCAVE.light, 0.95);
  for (const L of C.lights || []) hole(L.x, L.y, L.r || 40, L.a || 0.8);
  // DAYLIGHT AT THE WAY OUT (2026-11-07): on the first floor, light from outside spills in through the opening you came in by,
  // warm by day and a soft moonlit blue at night, so the way out is easy to find in the dark
  const out = C.floor === 0 && w.entry, nk = out && window.GAME && GAME.profile && typeof nightK === 'function' ? nightK(GAME.profile) : 0;
  if (out) hole(out.x, out.y + RC_DAY.dy, RC_DAY.r, RC_DAY.a * (1 - 0.45 * nk));
  resetView(); ctx.drawImage(RCAVE_DARK, 0, 0, VW, VH);
  if (out) { const x = (out.x - cam.x) * Z, y = (out.y + RC_DAY.dy - cam.y) * Z, rg = ctx.createRadialGradient(x, y, 0, x, y, RC_DAY.r * Z);
    const col = nk > 0.5 ? '150,175,255' : '255,238,196';
    rg.addColorStop(0, `rgba(${col},${RC_DAY.tint * (1 - 0.4 * nk)})`); rg.addColorStop(1, `rgba(${col},0)`);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rg; ctx.fillRect(0, 0, VW, VH); ctx.restore(); }
  // a faint warm tint where the hero's light falls
  if (p) { const x = (p.x - cam.x) * Z, y = (p.y - 12 - cam.y) * Z, rg = ctx.createRadialGradient(x, y, 0, x, y, RCAVE.light * 0.8);
    rg.addColorStop(0, 'rgba(255,200,130,0.10)'); rg.addColorStop(1, 'rgba(255,200,130,0)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rg; ctx.fillRect(0, 0, VW, VH); ctx.restore(); }
}
{
  const dw = drawWorld;
  drawWorld = (world, cam, bg, now) => { const r = dw(world, cam, bg, now); if (world && world.rockCave) drawRockCaveDark(world); return r; };
}
// ================================================================ THE CAVES OUT IN THE WILDS
// About two areas in five have a cave mouth (the game's own mossy cave mouth, object 016), in the same spot every time
// (chosen by the world seed). Walk up into it to go in. A cave is three short floors: stairs down (object 062) at the far
// end of the first two, and at the bottom a calm CAVE KEEPER beside a chest that is yours once the keeper rests (once a day).
// Each floor has a few of the area's monsters, rocks and stalagmites, softly glowing crystals (their light shows in the dark),
// and two things to gather with Enter: a gold-ore pile and a small crystal (once a day each). Some caves hide an old
// temple archway on the last floor: the ANCIENT RUINS (the original game's unused sun-temple maps, cave0-cave3), lit,
// with a few monsters, two chests and a guardian. Caves are for solo play for now (online, the mouth stays shut).
const RC = {
  share: 0.4, floors: 3, mobs: [3, 4, 5], hold: 120, reach: 22,
  names: [['Mossy Hollow', 'Fern Grotto', 'Dewdrop Cave', 'Rootwind Burrow', 'Pebble Den'], ['Glowcap Grotto', 'Moonlit Hollow', 'Whisper Cave', 'Firefly Den', 'Twilight Burrow'],
          ['Ember Den', 'Dripstone Cavern', 'Sunken Hollow', 'Amber Grotto', 'Ash Burrow'], ['Frost Grotto', 'Crystal Hollow', 'Icicle Cave', 'Snowmelt Den', 'Shiver Burrow']],
  decor: [['292', 2, 1], ['292', 3, 1], ['292', 4, 1], ['292', 5, 1], ['032', 0, 1], ['245', 1, 1], ['205', 0, 1], ['226', 1, 0], ['226', 2, 0], ['245', 0, 1]],
  crystals: [['264', 15], ['264', 16], ['264', 17], ['264', 18], ['264', 19]],
  ore: { gold: z => 60 + 50 * z, coin: 0.12 }, crystal: { coins: 1, gold: z => 30 + 30 * z },
  keeperHp: 6, ruinsShare: 0.5,
};
const rcHash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h ^ WORLD_SEED) >>> 0; };
const rcToday = (pr, k) => !!(pr.rcDone && pr.rcDone[k] === dayNo());
const rcMark = (pr, k) => { const d = dayNo(); pr.rcDone = pr.rcDone || {}; for (const q in pr.rcDone) if (pr.rcDone[q] !== d) delete pr.rcDone[q]; pr.rcDone[k] = d; };
// the caves of this world (2026-11-07): a cave is a hole cut into the rock face of a plateau (plateaus.js), so only areas
// with a cliff have one (about one in four). One per area, in the same spot every time (chosen by the world seed), on the
// face away from its stairs. C.x / C.y: the ground just in front of the hole; C.fx: its centre, C.ft / C.fb: the face's top
// and bottom in px.
const RC_WALL = { w: 26, stairGap: 3, edge: 2 };
const RC_BOOK = { list: null };
function rcCaves(w) {
  if (w._rcCaves) return w._rcCaves; const out = [], seen = new Set();
  for (const P of (typeof PLAT !== 'undefined' ? PLAT.list : [])) {
    const ri = regionIndexAt(P.x * T + 8), R = REGIONS[ri]; if (!R || R.zone < 0 || seen.has(ri)) continue;
    const r = seededRng(rcHash('rc' + ri)), cols = [];
    for (const gap of [RC_WALL.stairGap, 2]) {   // (a narrow plateau: the hole may sit a column closer to the stairs)
      for (let c = P.x + RC_WALL.edge; c <= P.x + P.w - RC_WALL.edge - 2; c++) if (c + 1 < P.sx - gap + 2 || c > P.sx + 1 + gap - 1) cols.push(c);
      if (cols.length) break;
    }
    if (!cols.length) continue;
    const c = cols[Math.floor(r() * cols.length)], fb = (P.y + P.h) * T, ft = (P.y + P.h - P.f) * T, fx = (c + 1) * T;
    if (!mapReach(w.map, fx, fb + 8) || w.blocked(fx, fb + 8)) continue;
    seen.add(ri);
    const names = RC.names[R.zone] || RC.names[0], used = out.filter(o => o.zone === R.zone).map(o => o.name);
    // (2026-11-08: no two caves in one land share a name: from the seeded pick, the next free name; all used: "II", "III"...)
    const pickName = i0 => { for (let k = 0; k < names.length; k++) { const nm = names[(i0 + k) % names.length]; if (!used.includes(nm)) return nm; } let n = 2; while (used.includes(names[i0] + ' ' + ['', '', 'II', 'III', 'IV', 'V', 'VI'][n])) n++; return names[i0] + ' ' + (['', '', 'II', 'III', 'IV', 'V', 'VI'][n] || n); };
    out.push({ ri, zone: R.zone, ts: MAPS[P.map] && MAPS[P.map].tileset, x: fx, y: fb + 4, fx, ft, fb, name: pickName(Math.floor(r() * names.length)), ruins: r() < RC.ruinsShare, key: 'rc' + ri });
  }
  RC_BOOK.list = out;   // (kept for the Journal's CAVES page, which may open indoors)
  return (w._rcCaves = out);
}
const rcFoundIt = (C) => { const pr = window.GAME && GAME.profile; return !!(pr && pr.rcFound && pr.rcFound[C.key]); };
// their mouths, added to the world's objects, and their doors, added to the walk-in doors (tentfolk.js)
{
  const zd = zoneDoors;
  zoneDoors = w => {
    if (w._rcAll) return w._rcAll;
    const base = zd(w); if (!w.overworld || w.interior || w.home || !w.map || w.map.w < 200) return base;   // (the hero's home counts as overworld: no caves in there)
    const doors = [];
    for (const C of rcCaves(w)) {
      // (nothing standing right in front of the hole: a flower bush or rock from the plateau's dressing)
      const O = w.objects || []; for (let i = O.length - 1; i >= 0; i--) { const o = O[i]; if (Math.abs(o.x - C.fx) < 18 && (o.bottom || o.y) > C.fb - 4 && (o.bottom || o.y) < C.fb + 22) O.splice(i, 1); }
      doors.push({ get x() { return rcFoundIt(C) ? C.x : -1e9; }, y: C.y, rockCave: C, key: C.key, label: `${C.name}` });   // (hidden, not found yet: its door is "far away", so no name tag and no way in)
    }
    return (w._rcAll = base.concat(doors));
  };

  const zt = zoneDoorTick;
  zoneDoorTick = (game, w, dt, inp) => {
    const d = zoneDoorNear(w, w.player);
    if (!d || !d.rockCave) return zt(game, w, dt, inp);
    if (inp.my >= 0) { w.zoneHold = 0; return false; }
    w.zoneHold = (w.zoneHold || 0) + dt; if (w.zoneHold <= RC.hold) return false; w.zoneHold = 0;
    if (game.net) { game.toast('The cave is too narrow for a party. Caves are for solo play for now', '#c9c1a8'); return false; }
    const out = findOpen(w, d.x, d.y + 22);
    rcEnter(game, d.rockCave, 0, { x: out.x, y: out.y - 16 });
    return true;
  };
}
// a floor's map, built once and kept (MAPS[rc<ri>_<floor>])
function rcMap(C, f) {
  const key = `${C.key}_${f}`; if (MAPS[key]) return key;
  const M = MAPS[key] = buildRockCave(rcHash(key), { name: C.name }), r = seededRng(rcHash(key + 'd')), W = M.w;
  const open = (x, y) => M.reach[y * W + x] && M.open(x, y);
  const roomy = (x, y) => open(x, y) && open(x - 1, y) && open(x + 1, y) && open(x, y - 1) && open(x, y + 1);   // (room on every side, so nothing placed here shuts a path)
  const ex = M.entry[0] / T | 0, ey = M.entry[1] / T | 0, dx0 = M.deep[0] / T | 0, dy0 = M.deep[1] / T | 0;
  const used = [], spots = [];
  for (let y = 3; y < M.h - 2; y++) for (let x = 2; x < W - 2; x++) if (roomy(x, y) && Math.hypot(x - ex, y - ey) > 4 && Math.hypot(x - dx0, y - dy0) > 3) spots.push([x, y]);
  const take = () => {
    for (let k = 0; k < 60 && spots.length; k++) {
      const i = Math.floor(r() * spots.length), [x, y] = spots[i];
      if (used.some(([ux, uy]) => Math.abs(ux - x) < 2 && Math.abs(uy - y) < 2)) continue;
      used.push([x, y]); spots.splice(i, 1); return [x, y];
    }
    return null;
  };
  const put = (bank, fi, cx, by, solid) => { const rec = objRec(bank, fi); if (!rec) return; M.objB.push([+bank, fi, Math.round(cx - rec[4] - rec[2] / 2), Math.round(by - rec[5] - rec[3]), solid ? 1 : 0]); };
  M.rcLights = []; M.rcNodes = [];
  for (let n = 0; n < 5; n++) { const s = take(); if (!s) break; const Lk = rcLook(C), [b, fi] = Lk.crystals[Math.floor(r() * Lk.crystals.length)]; put(b, fi, s[0] * T + 8, s[1] * T + 14, 1); M.rcLights.push({ x: s[0] * T + 8, y: s[1] * T, r: 44, a: 0.7, glow: Lk.glow }); }
  for (const kind of ['ore', 'crystal']) {
    const s = take(); if (!s) continue; const x = s[0] * T + 8, y = s[1] * T + 14;
    if (kind === 'ore') put('242', 1, x, y, 0); else put('264', 16, x, y, 0);
    M.rcNodes.push({ kind, x, y, n: M.rcNodes.length }); M.rcLights.push({ x, y: y - 12, r: 36, a: 0.7, glow: kind === 'ore' ? '#ffd27a' : '#c8a8ff' });
  }
  for (let n = 0; n < 10; n++) { const s = take(); if (!s) break; const dec = RC.decor.concat(rcLook(C).decor), [b, fi, sol] = dec[Math.floor(r() * dec.length)]; put(b, fi, s[0] * T + 8, s[1] * T + 14, sol); }
  if (f < RC.floors - 1) { put('062', 0, M.deep[0], M.deep[1] + 6, 0); M.rcStairs = { x: M.deep[0], y: M.deep[1] }; M.rcLights.push({ x: M.deep[0], y: M.deep[1] - 6, r: 52, a: 0.85, glow: '#9fc8ff' }); }   // (a brighter, bluish pool of light: "cant really see the stairs", 2026-11-20)
  else {
    put('003', 0, M.deep[0], M.deep[1] + 4, 1); M.rcChest = { x: M.deep[0], y: M.deep[1] }; M.rcLights.push({ x: M.deep[0], y: M.deep[1] - 6, r: 40, a: 0.75, glow: '#ffd27a' });
    if (C.ruins) {   // the old archway: on the floor, against a run of rock face four tiles wide
      let best = null, bd = 1e9;
      for (let y = 4; y < M.h - 2; y++) for (let x = 3; x < W - 3; x++) {
        if (![-1, 0, 1, 2].every(k => open(x + k, y) && !M.open(x + k, y - 1) && !M.open(x + k, y - 2))) continue;
        const d = Math.abs(Math.hypot(x - ex, y - ey) - 10); if (d < bd) { bd = d; best = [x, y]; }
      }
      if (best) { const cx = best[0] * T + 16, by = best[1] * T + 2; M.objB = M.objB.filter(([b, fi, ox, oy]) => { const rec = objRec(String(b).padStart(3, '0'), fi); if (!rec) return true; const bx = ox + rec[4] + rec[2] / 2, bb = oy + rec[5] + rec[3]; return Math.abs(bx - cx) > 44 || Math.abs(bb - by) > 44; }); M.rcNodes = M.rcNodes.filter(N => Math.abs(N.x - cx) > 44 || Math.abs(N.y - by) > 44); M.rcLights = M.rcLights.filter(L => Math.abs(L.x - cx) > 44 || Math.abs(L.y - by) > 56); put('244', 0, cx, by, 0); M.rcArch = { x: cx, y: by + 8 }; M.rcLights.push({ x: cx, y: by - 20, r: 50, a: 0.8, glow: '#ffd27a' }); }
    }
  }
  return key;
}
// going in, or down a floor (from inside: out and straight back in to the next floor, so leaving always lands at the mouth)
function rcEnter(game, C, f, at) {
  const key = rcMap(C, f), w0 = game.world;
  if (w0 && w0.interior) { at = { x: w0.door.x, y: w0.door.y }; exitHouse(game); }
  enterHouse(game, { key, role: 'rockcave', place: f ? `${C.name} · Floor ${f + 1}` : C.name, x: at.x, y: at.y, rcCave: C, rcFloor: f });
}
function rcRuinsEnter(game, C) {
  const w0 = game.world, at = { x: w0.door.x, y: w0.door.y }, key = 'cave' + (C.ri % 4);
  exitHouse(game); enterHouse(game, { key, role: 'rcruins', place: `Ancient Ruins under ${C.name}`, x: at.x, y: at.y, rcCave: C });
}
// spawning a floor: its monsters, today's keeper and chest
function rcSpawn(game, w, door) {
  const C = door.rcCave, f = door.rcFloor || 0, M = MAPS[door.key], Z = ZONES[C.zone], pr = game.profile, ruins = door.role === 'rcruins';
  const mobs = Z.mobs.filter(id => D.monsters[id] && SPECIES[id]), tier = Math.min(9, Z.ranks[0] + f + (ruins ? 1 : 0));
  const cells = []; for (let i = 0; i < M.w * M.h; i++) if (M.reach[i]) { const x = (i % M.w) * T + 8, y = Math.floor(i / M.w) * T + 12; if (Math.hypot(x - M.entry[0], y - M.entry[1]) > 9 * T) cells.push({ x, y }); }
  const far = cells.slice().sort((a, b) => Math.hypot(b.x - M.entry[0], b.y - M.entry[1]) - Math.hypot(a.x - M.entry[0], a.y - M.entry[1]));
  const n = ruins ? 5 : RC.mobs[f] || 4;
  for (let k = 0; k < n && cells.length; k++) { const c = cells[Math.floor(Math.random() * cells.length)], m = makeMonster(pick(mobs), tier, c.x, c.y); m.rcMob = true; m.home = { x: c.x, y: c.y }; w.actors.push(m); }
  const doneKey = ruins ? C.key + '_ruins' : C.key, lastFloor = ruins || f === RC.floors - 1;
  if (lastFloor && !rcToday(pr, doneKey)) {   // the keeper
    const at = ruins ? far[0] : { x: M.deep[0] + 30, y: M.deep[1] };
    const big = mobs.slice().sort((a, b) => SPECIES[b].hp - SPECIES[a].hp)[0], q = findOpen(w, at.x, at.y), m = makeMonster(big, Math.min(9, tier + 1), q.x, q.y);
    m.maxHp = m.hp = Math.round(m.maxHp * RC.keeperHp); m.atk *= 0.85; m.scale = (m.scale || 1) * 1.35; m.boss = true; m.rcKeeper = doneKey; m.home = { x: q.x, y: q.y }; m.label = ruins ? 'Ruins Guardian' : 'Cave Keeper';
    w.actors.push(m); w.rcKeeperKey = doneKey;
  }
  if (ruins) {   // two chests in the far halls
    if (!rcToday(pr, doneKey)) for (const c of [far[0], far[Math.floor(far.length / 3)]]) {
      if (!c) continue; const q = findOpen(w, c.x + 20, c.y), rec = objRec('003', 0);
      const o = makeMapObject([3, 0, Math.round(q.x - rec[4] - rec[2] / 2), Math.round(q.y + 4 - rec[5] - rec[3]), 1]); if (o) { o.rcChest = doneKey; o.rcZone = C.zone; o.rcRich = true; w.objects.push(o); }
    }
  } else for (const o of w.objects) if (o.chest && M.rcChest && Math.abs(o.x - M.rcChest.x) < 40 && Math.abs(o.bottom - M.rcChest.y) < 40) { if (rcToday(pr, doneKey)) o.remove = true; else { o.rcChest = doneKey; o.rcZone = C.zone; } }
  w.objects = w.objects.filter(o => !o.remove);
}
{
  const eh = enterHouse;
  enterHouse = (game, door) => {
    const r = eh(game, door), w = game.world;
    if (door && (door.role === 'rockcave' || door.role === 'rcruins') && w && w.interior) {
      w.actors = w.actors.filter(a => a.role !== door.role);
      const M = MAPS[door.key]; w.peaceful = false; w.name = door.place;
      if (door.role === 'rockcave') w.rockCave = { key: door.key, cave: door.rcCave, floor: door.rcFloor || 0, lights: M.rcLights || [] };
      else w.rcRuins = { cave: door.rcCave };
      if (door.rcCave) rcSpawn(game, w, door);
    }
    return r;
  };
}
// each frame inside: the stairs, the archway, gathering, the keeper
function rcTick(game, w, dt = 16) {
  rcAmbient(game, w, dt);
  const C = w.rockCave || w.rcRuins; if (!C || !C.cave || game.menu) return;
  const p = w.player, M = MAPS[w.door.key], pr = game.profile; if (!p || p.dead) return;
  if (w.rockCave) {
    if (M.rcStairs && Math.hypot(p.x - M.rcStairs.x, p.y - M.rcStairs.y) < 12) { const f = C.floor + 1; rcEnter(game, C.cave, f); game.toast(`Down the stairs: Floor ${f + 1}`, '#c8d8ff'); return; }
    if (M.rcArch && Math.abs(p.x - M.rcArch.x) < 14 && Math.abs(p.y - M.rcArch.y) < 12 && hit('ArrowUp', 'KeyW')) { rcRuinsEnter(game, C.cave); game.toast('An old temple, buried under the rock. The air is warm and still', '#ffd27a'); return; }
    const N = (M.rcNodes || []).find(N => Math.hypot(p.x - N.x, p.y - N.y) < RC.reach);
    if (N && hit('Enter')) {
      consume('Enter'); const k = `${w.door.key}:${N.n}`;
      if (rcToday(pr, k)) { game.toast(N.kind === 'ore' ? 'Picked clean today. More will show tomorrow' : 'Its glow is spent for today', '#c9c1a8'); return; }
      rcMark(pr, k); const z = C.cave.zone;
      if (N.kind === 'ore') { const g = RC.ore.gold(z); pr.gold = (pr.gold || 0) + g; let s = `+${g} G`; if (Math.random() < RC.ore.coin) { pr.coins = (pr.coins || 0) + 1; s += ' · +1 coin'; } game.toast(`You chip at the gold ore: ${s}`, '#ffd23f'); }
      else { const g = RC.crystal.gold(z); pr.gold = (pr.gold || 0) + g; pr.coins = (pr.coins || 0) + RC.crystal.coins; game.toast(`A glow crystal comes loose: +${RC.crystal.coins} coin, +${g} G`, '#c8a8ff'); }
      for (let i = 0; i < 10; i++) w.particles.push({ x: N.x, y: N.y - 8, vx: rand(-40, 40), vy: rand(-70, -20), t: 0, life: rand(300, 600), col: N.kind === 'ore' ? '#ffd23f' : '#d8c8ff', size: 2, drag: 0.92 });
      game.save(); return;
    }
  }
  if (w.rcKeeperKey && !w.rcKeeperDown) {
    const K = w.actors.find(a => a.rcKeeper === w.rcKeeperKey);
    if (!K || K.dead || K.hp <= 0) { w.rcKeeperDown = true; pr.rcKeepers = (pr.rcKeepers || 0) + 1; game.toast(w.rcRuins ? 'The guardian sinks into the stone. The chests are yours' : 'The keeper settles down to rest. The chest is yours', '#ffd27a'); }
  }
}
{
  const t = dojoTick;
  dojoTick = (game, w, dt) => { rcTick(game, w, dt); if (game.world !== w) return; return t(game, w, dt); };
  const oc = openChest;   // a cave chest: shut while its keeper is up, with its own loot (props.js would roll the loot of the overworld area under the same x)
  openChest = (world, o) => {
    if (!o.rcChest) return oc(world, o);
    if (world.rcKeeperKey === o.rcChest && !world.rcKeeperDown) {
      if (!o.toldT || performance.now() - o.toldT > 2000) { o.toldT = performance.now(); floatText(world, o.x, o.bottom - 30, world.rcRuins ? 'THE GUARDIAN WATCHES IT' : 'THE KEEPER WATCHES IT', '#ffd27a', 9); }
      return;
    }
    const game = window.GAME, pr = game.profile, Z = ZONES[o.rcZone], rank = Math.min(9, Z.ranks[1] + (o.rcRich ? 1 : 0)), x = o.x, y = o.bottom + 6, mobs = Z.mobs.filter(id => D.monsters[id]);
    o.opened = true; o.openT = 0; world.rings.push({ x, y: o.bottom - 6, r: 22, t: 0, col: '#ffd23f' });
    world.drops.push({ kind: 'card', item: makeCard(pick(mobs), rareGate(rank)), x: x - 12, y });
    world.drops.push({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), rareGate(rank), pr.cls), x: x + 12, y });
    const g = (o.rcRich ? 600 : 400) + o.rcZone * 300; pr.gold = (pr.gold || 0) + g; floatText(world, x, o.bottom - 40, `+${g} G`, '#ffd23f', 10);
    if (!world.rcRuins || !world.objects.some(q => q.rcChest === o.rcChest && !q.opened)) rcMark(pr, o.rcChest);
    questEvent(game, 'chest'); game.save();
    game.toast(o.rcRich ? 'An old temple chest: a card, gear and gold (it fills again tomorrow)' : 'The cave chest: a card, gear and gold (it fills again tomorrow)', '#ffd27a');
  };
}
// the crystals' glow and the prompts by the ore, crystal and archway (over the darkness, in screen space)
function drawRcFront(w, now) {
  const C = w.rockCave || w.rcRuins, cam = w.cam; if (!C || !cam || !w.door) return;
  const Z = w.zoom || ZOOM, M = MAPS[w.door.key], p = w.player, pr = GAME.profile, S = (x, y) => [(x - cam.x) * Z, (y - cam.y) * Z];
  resetView(); ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const L of (w.rockCave && M.rcLights) || []) {
    if (!L.glow) continue; const [x, y] = S(L.x, L.y), r = 16 * Z * (1 + 0.08 * Math.sin(now / 600 + L.x)); if (x < -40 || y < -40 || x > VW + 40 || y > VH + 40) continue;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, L.glow + '55'); rg.addColorStop(1, L.glow + '00'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  if (!p || GAME.menu) return;
  const say = (wx, wy, s) => { const [x, y] = S(wx, wy); text(s, x, y, '#ffe9a8', 7); };
  if (w.rockCave) {
    const N = (M.rcNodes || []).find(N => Math.hypot(p.x - N.x, p.y - N.y) < RC.reach);
    if (N) say(N.x, N.y + 10, rcToday(pr, `${w.door.key}:${N.n}`) ? (N.kind === 'ore' ? 'picked clean today' : 'glow spent today') : N.kind === 'ore' ? 'Enter: chip the gold ore' : 'Enter: take the glow crystal');
    if (M.rcArch && Math.abs(p.x - M.rcArch.x) < 30 && Math.abs(p.y - M.rcArch.y) < 30) say(M.rcArch.x, M.rcArch.y + 12, '▲ Ancient Ruins');
    // the stairs down: a small sign over them, bobbing, on a dark backing, whenever they are on screen
    if (M.rcStairs) { const [x, y] = S(M.rcStairs.x, M.rcStairs.y - 26 + Math.sin(now / 420) * 1.5);
      if (x > -30 && y > -20 && x < VW + 30 && y < VH + 20) { const s = '▼ STAIRS DOWN', tw = textW(s, 7) + 10; ctx.fillStyle = 'rgba(10,8,20,0.8)'; rrect(ctx, x - tw / 2, y - 6, tw, 12, 4); ctx.fill(); ctx.strokeStyle = 'rgba(159,200,255,0.8)'; ctx.lineWidth = 0.7; rrect(ctx, x - tw / 2 + 0.4, y - 5.6, tw - 0.8, 11.2, 4); ctx.stroke(); text(s, x, y + 0.3, '#d8e8ff', 7); } }
  }
}
{
  const dw = drawWorld;
  drawWorld = (world, cam, bg, now) => { const r = dw(world, cam, bg, now); if (world && (world.rockCave || world.rcRuins)) drawRcFront(world, now); return r; };
}

// FINDING CAVES: the first time you come near a cave mouth it goes in your finds (pr.rcFound[key] = 1) with a soft note and a
// summon coin. The radar shows cave mouths in range as a little arch (dimmed once today's chest is taken). Titles: Spelunker
// (10 caves found) and Keeper's Friend (10 cave keepers or ruins guardians rested, pr.rcKeepers).
// (2026-11-07) A cave stays hidden behind a heap of rubble (vines over it in the green lands, snow in the frost) until you walk
// right up to it: then the stones tumble away with a puff of dust and two soft notes, and the hole is open from then on.
const RC_FIND = { near: 56, coin: 1, tumble: 800 };
function rcFindTick(game, w) {
  const pr = game.profile, p = w.player; if (!pr || !p || !w.overworld || w.interior || w.home || !w._rcCaves) return;
  for (const C of w._rcCaves) {
    if ((pr.rcFound && pr.rcFound[C.key]) || Math.abs(p.x - C.x) > RC_FIND.near || p.y - C.y > RC_FIND.near || p.y < C.ft) continue;
    (pr.rcFound = pr.rcFound || {})[C.key] = 1; pr.coins = (pr.coins || 0) + RC_FIND.coin;
    (w.rcOpened = w.rcOpened || {})[C.key] = performance.now();
    for (let i = 0; i < 14; i++) w.particles.push({ x: C.fx + rand(-12, 12), y: C.fb - rand(2, 18), vx: rand(-40, 40), vy: rand(-30, 4), t: 0, life: rand(400, 800), col: C.zone === 3 ? '#e8f0ff' : '#c8b898', size: rand(2, 4), puff: true });
    if (typeof SFX !== 'undefined' && SFX.notice) SFX.notice();
    const n = Object.keys(pr.rcFound).length;
    game.toast(`You found a cave: ${C.name}${C.ruins ? ' (something old lies deep inside)' : ''} · +${RC_FIND.coin} coin · ${n} found`, '#c8d8ff');
    game.save(); break;
  }
}
{
  const zt = zoneDoorTick;
  zoneDoorTick = (game, w, dt, inp) => { zoneDoors(w); rcFindTick(game, w); return zt(game, w, dt, inp); };
  for (const B of [{ id: 'spelunker', name: 'Spelunker', tier: 2, need: 10, how: 'Find 10 caves', prog: pr => Object.keys(pr.rcFound || {}).length, pas: ['regen', 'crit'] },
                   { id: 'keepersfriend', name: "Keeper's Friend", tier: 3, need: 10, how: 'Rest 10 cave keepers or ruins guardians', prog: pr => pr.rcKeepers || 0, pas: ['barrier', 'brutal', 'regen'] }]) {
    const t = { id: B.id, name: B.name, tier: B.tier, how: B.how, prog: pr => [B.prog(pr), B.need] };
    TITLE_LIST.push(t); TITLE_BY[B.id] = t; TITLE_PASSIVES[B.id] = B.pas;
  }
}

// EACH ZONE'S CAVES LOOK THEIR OWN: the green lands' caves have mossy logs and blue crystals; the warm lands' caves red crystals
// on embers and a warmer dark; the frost caves tall ice crystals and ice clusters and a cool blue dark. The dark's colour
// (r,g,b) goes into drawRockCaveDark. Every cave has soft motes drifting in your light (snowflakes in the frost caves), and
// now and then a drip of water: a tiny ripple near you and one very quiet music-box note (Settings ▸ CHIMES off: silent).
const RC_LOOKS = [
  { crystals: [['264', 15], ['264', 16], ['264', 17], ['264', 18], ['264', 19]], decor: [['226', 4, 0], ['226', 4, 0]], glow: '#8fd8ff', dark: '6,10,16', mote: '255,236,190' },
  { crystals: [['264', 15], ['264', 17], ['264', 19], ['254', 0]], decor: [['226', 4, 0]], glow: '#a8c8ff', dark: '8,6,20', mote: '220,210,255' },
  { crystals: [['292', 0], ['292', 0], ['264', 18]], decor: [['242', 2, 1], ['293', 1, 1]], glow: '#ffb07a', dark: '18,9,6', mote: '255,200,150' },
  { crystals: [['264', 0], ['264', 2], ['264', 4], ['264', 8], ['264', 11]], decor: [['264', 13, 1], ['264', 14, 1]], glow: '#bfe8ff', dark: '6,12,26', mote: '240,248,255', snow: true },
];
const rcLook = C => RC_LOOKS[Math.max(0, Math.min(RC_LOOKS.length - 1, (C && C.zone) || 0))];
const RC_DRIP = { gap: [6000, 11000], notes: [784, 880, 988, 1175], vol: 0.018 };
function rcAmbient(game, w, dt) {
  const C = w.rockCave; if (!C || !w.player) return;
  C.dripT = (C.dripT == null ? 3000 : C.dripT) - dt; if (C.dripT > 0) return;
  C.dripT = rand(...RC_DRIP.gap);
  const p = w.player, M = MAPS[w.door.key];
  for (let k = 0; k < 20; k++) {
    const x = p.x + rand(-110, 110), y = p.y + rand(-70, 60), tx = Math.floor(x / T), ty = Math.floor(y / T);
    if (!M.open || !M.open(tx, ty)) continue;
    w.rings.push({ x, y, r: 7, t: 0, col: 'rgba(190,215,255,0.55)' }, { x, y, r: 4, t: -160, col: 'rgba(190,215,255,0.4)' });
    if (typeof SET === 'undefined' || SET.chimes !== false) { const A = typeof SFX !== 'undefined' && SFX.audio && SFX.audio(); if (A && typeof cueNote === 'function') cueNote(A, pick(RC_DRIP.notes), A.ac.currentTime + 0.01, RC_DRIP.vol); }
    break;
  }
}
// the motes: drawn over the darkness around the hero, slowly drifting (screen space, no state kept)
{
  const df = drawRcFront;
  drawRcFront = (w, now) => {
    const r = df(w, now), C = w.rockCave, cam = w.cam, p = w.player; if (!C || !cam || !p) return r;
    const Lk = rcLook(C.cave), Z = w.zoom || ZOOM, cx = (p.x - cam.x) * Z, cy = (p.y - 12 - cam.y) * Z, R = RCAVE.light * 0.75;
    resetView(); ctx.save();
    for (let i = 0; i < 16; i++) {
      const a = auraHash ? auraHash(i * 3.1) : (i * 0.37) % 1, b = auraHash ? auraHash(i * 7.7) : (i * 0.61) % 1;
      const k = ((now / (Lk.snow ? 5200 : 9000)) + b) % 1, x = cx + (a - 0.5) * 2 * R + Math.sin(now / 1400 + i) * 6, y = Lk.snow ? cy - R + k * 2 * R : cy + R - k * 2 * R;
      const d = Math.hypot(x - cx, y - cy) / R; if (d > 1) continue;
      ctx.fillStyle = `rgba(${Lk.mote},${(0.45 * (1 - d) * Math.sin(k * Math.PI)).toFixed(3)})`; const sz = Lk.snow ? 1.6 : 1.1; ctx.fillRect(Math.round(x), Math.round(y), sz, sz);
    }
    ctx.restore(); return r;
  };
}

// THE HOLE IN THE WALL (2026-11-07): drawn over the plateau's rock face, on the ground layer (world.js drawDust), so the hero and
// everyone stand in front of it. An arched opening into soft darkness with a faint warm glow deep inside, a rim of lighter
// stones with a keystone, a shadow on the ground in front; moss strands hanging over it in the green lands, small icicles in
// the frost. Not found yet: a heap of rounded stones fills it (vines or a snow cap over them), which tumbles away when you
// come close (rcFindTick).
const RC_HOLE = {
  looks: { 0: { rim: '#a89a84', dark: '#4a4036', stone: '#8c8272', stoneDk: '#5a5246', over: '#5aa048' }, 3: { rim: '#d4e0f2', dark: '#6a7a98', stone: '#b4c2da', stoneDk: '#7484a4', over: '#f4f8ff' },
          4: { rim: '#e2c48e', dark: '#8a6a3a', stone: '#d0ae74', stoneDk: '#9a7a48', over: '#f2dca6' },
          2: { rim: '#c4c6de', dark: '#545878', stone: '#a6aac8', stoneDk: '#6c7094', over: '#ffffff' } },
};
const RC_ARCH = { hw: 12, open: 34, foot: 4, top: 44, ms: 260 };   // the arch's opening (half width, height) for the rubble, how far its frame reaches below its origin, ms per swirl frame
// (2026-11-07: it fits inside the rock face: scaled down so its top stays under the face's top edge, its foot on the ground)
const rcArchScale = C => Math.min(1, (C.fb - C.ft - 2) / RC_ARCH.top);   // (its sprite's rows 0-44 show: the pillars' pointed tips below are cut at the ground)
// SOFTENED WHITE (2026-11-07, the user's pick from a mock-up): so the arch sits in the cliff, its red outline becomes the cliff's
// darkest earth tone and its white stone is warmed a little toward the cliff's lightest; the purple swirl stays as it is. The
// colours are read off that zone's own plateau face tiles (PLAT_SETS), so each zone's arch matches its cliff. Made once per
// tileset, when its tiles have loaded (until then the plain arch).
const RC_TINT = { mix: 0.18, cache: {} };
const RC_GLIM = { near: 160, ms: 2400 };
const RC_HIDE = { rubble: false };   // (the old heap of stones over a hidden cave, kept but off: hidden caves are plain cliff)   // the hidden cave's glimmer: how near you must be, and the length of each glint's slow cycle
function rcArchFor(C) {
  const A = window.CAVE_ARCH, key = C.ts; if (!A || key == null) return A;
  if (RC_TINT.cache[key]) return RC_TINT.cache[key];
  const S = typeof PLAT_SETS !== 'undefined' && PLAT_SETS[key], ti = tilesetImg(key), ai = img(A.imgs[0]);
  if (!S || !ti || !(ti.width || ti.naturalWidth) || !ai || !ai.complete || !ai.naturalWidth) return A;
  try {
    const W = ti.width || ti.naturalWidth, H = ti.height || ti.naturalHeight, tc = document.createElement('canvas'); tc.width = W; tc.height = H;
    const tg = tc.getContext('2d'); tg.drawImage(ti, 0, 0); const td = tg.getImageData(0, 0, W, H).data;
    const tiles = new Set(); for (const P of [...S.face.flatMap(r => [r.l, r.r, ...r.m]), ...S.sideL, ...S.sideR]) for (const t of [P.g, P.o]) if (t != null) tiles.add(t);
    const lum = q => q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11, cols = [];
    for (const t of tiles) for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const i = ((Math.floor(t / 16) * T + y) * W + (t % 16) * T + x) * 4; if (i + 3 >= td.length || td[i + 3] < 200) continue;
      const r = td[i], g = td[i + 1], b = td[i + 2]; if (g > r + 6 && g > b) continue;   // (not the grass along its top)
      cols.push([r, g, b]);
    }
    if (cols.length < 8) return A;
    cols.sort((a, b) => lum(a) - lum(b));
    const dark = cols[Math.floor(cols.length * 0.04)], light = cols[Math.floor(cols.length * 0.96)];
    const c = document.createElement('canvas'); c.width = ai.naturalWidth; c.height = ai.naturalHeight; const g = c.getContext('2d'); g.drawImage(ai, 0, 0);
    const id = g.getImageData(0, 0, c.width, c.height), d = id.data, m = RC_TINT.mix;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue; const r = d[i], gg = d[i + 1], b = d[i + 2], mx = Math.max(r, gg, b), sat = mx ? (mx - Math.min(r, gg, b)) / mx : 0;
      if (r > 140 && gg < 100 && b < 100) { d[i] = dark[0]; d[i + 1] = dark[1]; d[i + 2] = dark[2]; }   // the red outline: the cliff's darkest
      else if (sat < 0.25 && lum([r, gg, b]) > 70) { d[i] = r * (1 - m) + light[0] * m; d[i + 1] = gg * (1 - m) + light[1] * m; d[i + 2] = b * (1 - m) + light[2] * m; }   // the white stone, warmed toward the cliff
    }
    g.putImageData(id, 0, 0);
    return (RC_TINT.cache[key] = { ...A, canvas: c });
  } catch (e) { return A; }
}
function rcHoleLook(C) { return RC_HOLE.looks[C.zone >= 2 && C.zone <= 4 ? C.zone : 0]; }   // (green lands, Skyreach cloud stone, frost, desert sandstone)
function rcArch(x, fb, hw, H) { ctx.beginPath(); ctx.moveTo(x - hw, fb); ctx.lineTo(x - hw, fb - H + hw); ctx.arc(x, fb - H + hw, hw, Math.PI, 0); ctx.lineTo(x + hw, fb); ctx.closePath(); }
function drawRcHole(w, C, now) {
  // THE ARCH (2026-11-07, the user's pick): Zenonia 2's white stone arch over a slowly turning purple swirl (assets/cave_arch.js,
  // tools/build_cave_arch.py) stands against the rock face as every cave's way in. Until its image has loaded, the drawn hole.
  const A = window.CAVE_ARCH, aim = A && img(A.imgs[0]), arch = !!(aim && aim.complete && aim.naturalWidth);
  const sc = arch ? rcArchScale(C) : 1, L = rcHoleLook(C), hw = arch ? RC_ARCH.hw * sc : RC_WALL.w / 2, H = arch ? RC_ARCH.open * sc : Math.min(30, C.fb - C.ft - 4), x = C.fx, fb = C.fb, found = rcFoundIt(C);
  const opened = w.rcOpened && w.rcOpened[C.key], k = opened ? Math.min(1, (performance.now() - opened) / RC_FIND.tumble) : 1;
  // PLAIN CLIFF (2026-11-08, the user's pick from a mock-up; the heap of stones looked ugly): a cave not yet found draws nothing at
  // all, just the cliff, until you walk right up to it; then, with the puff of dust, the arch fades in (over RC_FIND.tumble ms)
  if (!found) return;
  ctx.save(); ctx.globalAlpha = k;
  if (arch) {   // (2026-11-07: set into the ground, not floating: the sprite's pointed feet are cut off at the ground line, and a thin
    // contact shadow sits right along its base instead of an oval below it)
    const seq = A.anims.idle[2], fr = seq[Math.floor(now / RC_ARCH.ms) % seq.length];   // (the swirl turns slowly: cozy)
    ctx.save(); ctx.beginPath(); ctx.rect(x - 40, fb - 60, 80, 60); ctx.clip();
    drawBankFrame(rcArchFor(C), fr, x, fb - RC_ARCH.foot * sc, { scale: sc });
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(Math.round(x - 24 * sc), fb, Math.round(48 * sc), 2);
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x, fb + 3, hw + 6, 4, 0, 0, Math.PI * 2); ctx.fill();   // its shadow on the ground
  rcArch(x, fb, hw + 2.5, H + 2.5); ctx.fillStyle = L.dark; ctx.fill();   // the rim: a dark edge, then lighter stones
  rcArch(x, fb, hw + 1.5, H + 1.5); ctx.fillStyle = L.rim; ctx.fill();
  if (found) {
    const g = ctx.createLinearGradient(0, fb - H, 0, fb); g.addColorStop(0, '#07060a'); g.addColorStop(0.75, '#140f0e'); g.addColorStop(1, '#221a14');
    rcArch(x, fb, hw, H); ctx.fillStyle = g; ctx.fill();
    const glow = ctx.createRadialGradient(x, fb - 3, 0, x, fb - 3, hw); glow.addColorStop(0, `rgba(255,214,150,${0.10 + 0.03 * Math.sin(now / 900)})`); glow.addColorStop(1, 'rgba(255,214,150,0)');
    ctx.fillStyle = glow; rcArch(x, fb, hw, H); ctx.fill();   // (a faint warm glow, deep inside)
  }
  for (let i = -2; i <= 2; i++) {   // the stones round the arch, and its keystone
    const an = -Math.PI / 2 + i * 0.5, cx = x + Math.cos(an) * (hw + 1), cy = fb - H + hw + Math.sin(an) * (hw + 1);
    ctx.fillStyle = i === 0 ? L.rim : L.stone; ctx.strokeStyle = L.dark; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.rect(Math.round(cx - (i === 0 ? 3 : 2.5)), Math.round(cy - (i === 0 ? 3.5 : 2.5)), i === 0 ? 6 : 5, i === 0 ? 7 : 5); ctx.fill(); ctx.stroke();
  }
  if (C.zone === 3) { ctx.fillStyle = '#eef6ff'; for (const [dx, len] of [[-7, 5], [-1, 7], [5, 4]]) { ctx.beginPath(); ctx.moveTo(x + dx - 1.5, fb - H + 2); ctx.lineTo(x + dx + 1.5, fb - H + 2); ctx.lineTo(x + dx, fb - H + 2 + len); ctx.closePath(); ctx.fill(); } }   // icicles
  else if (C.zone !== 4 && C.zone !== 2) { ctx.strokeStyle = L.over; ctx.lineWidth = 1.2; for (const [dx, len] of [[-9, 7], [-4, 4], [6, 8], [10, 5]]) { ctx.beginPath(); ctx.moveTo(x + dx, fb - H + (Math.abs(dx) > 7 ? 6 : 1)); ctx.lineTo(x + dx + Math.sin(now / 1400 + dx) * 0.8, fb - H + (Math.abs(dx) > 7 ? 6 : 1) + len); ctx.stroke(); } }   // moss strands
  }
  if (RC_HIDE.rubble && (!found || k < 1)) {   // the rubble: rounded stones filling the hole (off since 2026-11-08: RC_HIDE)
    let sd = rcHash(C.key + 'rubble'); const r = () => ((sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0) / 4294967296);
    ctx.save(); rcArch(x, fb + 20, hw + 6, H + 20); ctx.clip();
    for (let row = 0; row < 4; row++) for (let col = 0; col < 3; col++) {
      const sx = x + (col - 1) * Math.min(9, hw * 0.72) + ((row % 2) - 0.5) * 3 + (r() - 0.5) * 2, sy = fb - 4 - row * 7 + (r() - 0.5) * 2, rr = (4 + r() * 1.5) * Math.max(0.7, Math.min(1, hw / 12));
      if (sy - rr < fb - H - 1) continue;
      const fall = found ? k : 0, dy = fall * fall * (18 + row * 6), dx = fall * (col - 1) * 8;
      ctx.globalAlpha = 1 - fall; ctx.fillStyle = (row + col) % 2 ? L.stone : L.rim; ctx.strokeStyle = L.stoneDk; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.arc(sx + dx, sy + dy, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // A GLIMMER (2026-11-07): while it is hidden and you are within RC_GLIM.near, a few tiny purple glints show softly, one at a
    // time, between the stones, as if the swirl behind them catches the light: a hint that something is there.
    const pl = w.player;
    if (!found && pl && Math.hypot(pl.x - x, pl.y - fb) < RC_GLIM.near) {
      for (let j = 0; j < 3; j++) {
        const ph = ((now / RC_GLIM.ms) + j / 3 + (rcHash(C.key) % 7) / 7) % 1, a = Math.max(0, Math.sin(ph * Math.PI * 2)) ** 3;
        if (a < 0.05) continue;
        const gx = x + [-0.45, 0.1, 0.5][j] * hw * 1.4, gy = fb - [0.3, 0.62, 0.42][j] * H;
        ctx.globalAlpha = a * 0.85; ctx.fillStyle = '#d8a8ff'; ctx.fillRect(Math.round(gx) - 0.5, Math.round(gy) - 1.5, 1, 3); ctx.fillRect(Math.round(gx) - 1.5, Math.round(gy) - 0.5, 3, 1);
      }
      ctx.globalAlpha = 1;
    }
    ctx.globalAlpha = found ? 1 - k : 1;
    if (C.zone >= 2 && C.zone <= 4) { ctx.fillStyle = L.over; ctx.beginPath(); ctx.ellipse(x, fb - H + hw - 2, hw - 2, 4, 0, Math.PI, 0); ctx.fill(); }   // a cap of snow (or drifted sand, or a wisp of cloud)
    else { ctx.strokeStyle = L.over; ctx.lineWidth = 1.4; for (const dx of [-8, -2, 4, 9]) { ctx.beginPath(); ctx.moveTo(x + dx, fb - H + 3); ctx.quadraticCurveTo(x + dx + 3, fb - H / 2, x + dx - 1, fb - 6); ctx.stroke(); } }   // vines hanging over it
    ctx.restore();
  }
  ctx.restore();
}
{
  const dd = drawDust;
  drawDust = (world, now) => {
    try { if (world && world.overworld && !world.interior && !world.home && world._rcCaves) { const p = world.player; for (const C of world._rcCaves) if (!p || (Math.abs(C.fx - p.x) < 420 && Math.abs(C.fb - p.y) < 300)) drawRcHole(world, C, now); } } catch (e) {}
    return dd(world, now);
  };
}

// THE CAVES PAGE (2026-11-08), in the pause menu's JOURNAL: every land with caves, how many of its caves you have found, and
// the found ones by name: a gold ◆ while today's chest is still waiting there, a dim ◇ once you have taken it. Caves not yet
// found stay unnamed ("2 still hidden"), so it is a gentle nudge, not a map.
const RC_PAGE = { W: 440, row: 44 };
if (typeof JOURNAL !== 'undefined') JOURNAL.splice(2, 0, { id: 'caves', title: 'CAVES', sub: 'The caves you have found, land by land', col: '#d8b8ff' });
{
  const jo = journalOpen;
  journalOpen = (game, m, id) => { if (id !== 'caves') return jo(game, m, id); m.view = 'caves'; m.t = 0; };
  const up = updatePause;
  updatePause = (game, m, dt) => {
    if (m.view !== 'caves') return up(game, m, dt);
    m.t += dt; const k = navInput();
    if ((k.back || k.ok || mouse.click) && m.t > 150) { m.view = 'journal'; m.t = 0; }
    return;
  };
  const dp = drawPause;
  drawPause = (game, m, now) => {
    if (m.view !== 'caves') return dp(game, m, now);
    dp(game, { ...m, view: 'journal' }, now);   // (the Journal underneath)
    const pr = game.profile || {}, L = RC_BOOK.list, lands = [];
    if (L) for (const z of [0, 1, 2, 3, 4]) { const cs = L.filter(c => c.zone === z); if (cs.length) lands.push({ z, cs, found: cs.filter(c => pr.rcFound && pr.rcFound[c.key]) }); }
    const W = RC_PAGE.W, H = 56 + Math.max(1, lands.length) * RC_PAGE.row + 18, x = VW / 2 - W / 2, y = Math.max(20, VH / 2 - H / 2);
    ctx.fillStyle = 'rgba(6,4,14,0.6)'; ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = '#100a18'; rrect(ctx, x, y, W, H, 6); ctx.fill();
    ctx.strokeStyle = goldFrameGrad(y, H); ctx.lineWidth = 1.2; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 6); ctx.stroke();
    goldText('CAVES', VW / 2, y + 16, 12, { spacing: 3 });
    const all = L ? L.length : 0, got = L ? L.filter(c => pr.rcFound && pr.rcFound[c.key]).length : 0;
    text(L ? `${got} of ${all} found · ◆ today's chest is waiting` : 'Step outside into the Wilds to see your caves', VW / 2, y + 32, '#d8d0e8', 7.5);
    lands.forEach((Ld, i) => {
      const ry = y + 48 + i * RC_PAGE.row, hid = Ld.cs.length - Ld.found.length;
      ctx.fillStyle = 'rgba(40,28,52,0.75)'; rrect(ctx, x + 10, ry, W - 20, RC_PAGE.row - 6, 4); ctx.fill();
      text((ZONES[Ld.z] && ZONES[Ld.z].name) || 'The Wilds', x + 18, ry + 9, '#ffe08a', 8.5, 'left');
      text(`${Ld.found.length} / ${Ld.cs.length} found${hid ? ` · ${hid} still hidden` : ''}`, x + W - 18, ry + 9, '#c8bfd8', 7, 'right');
      let tx = x + 18; const ty = ry + 25;
      if (!Ld.found.length) text('None found yet: walk along the foot of the cliffs', tx, ty, '#a8a0b8', 7, 'left');
      for (const C of Ld.found) {
        const taken = typeof rcToday === 'function' && rcToday(pr, C.key), label = `${taken ? '◇' : '◆'} ${C.name}`, tw = textW(label, 7) + 12;
        if (tx + tw > x + W - 14) { text('…', tx, ty, '#c8bfd8', 7, 'left'); break; }
        text(label, tx, ty, taken ? '#9890a8' : '#ffe9a8', 7, 'left'); tx += tw;
      }
    });
    text('Esc or Enter: back', VW / 2, y + H - 9, '#b8ae96', 7);
  };
}
// crates and chests in a rock cave: a broken crate plays its shatter and goes, an opened chest its lid (props.js updateProps;
// rooms entered like a house never ran it, so a broken crate stayed whole and could be walked onto)
{
  const ui = updateInterior;
  updateInterior = (game, w, dt, inp) => { if ((w.rockCave || w.rcRuins) && typeof updateProps === 'function') updateProps(w, dt); return ui(game, w, dt, inp); };
}
// A PARTNER'S HINT (2026-11-08): hidden caves are plain cliff, so when you pass close to one (RC_HINT.near, from in front of the
// cliff) your partner, or else your pet, says a quiet line in a speech bubble, once per cave each session. With no one along,
// a soft note in the corner instead. The cave still opens only when you walk right up to it.
const RC_HINT = { near: 120, show: 3400, lines: ['Do you feel that? A cool draught from the cliff.', 'Listen... wind whistling out of the rock.', 'This cliff hums softly. Let\'s look along its foot.', 'Something sparkled in the rock just now.'] };
function rcHintTick(game, w) {
  const pr = game.profile, p = w && w.player; if (!pr || !p || !w.overworld || w.interior || w.home || !w._rcCaves || game.menu) return;
  for (const a of w.actors) if (a.rcSayUntil && performance.now() > a.rcSayUntil) { if (a.say && a.say.rc) a.say = null; a.rcSayUntil = 0; }
  const H = (w.rcHinted = w.rcHinted || {});
  for (const C of w._rcCaves) {
    if (H[C.key] || (pr.rcFound && pr.rcFound[C.key]) || p.y < C.ft || Math.hypot(p.x - C.x, p.y - C.y) > RC_HINT.near) continue;
    H[C.key] = 1;
    const line = RC_HINT.lines[rcHash(C.key + 'hint') % RC_HINT.lines.length];
    const who = w.actors.find(a => a.heroPartner && !a.dead && !a.riding) || w.actors.find(a => a.ally && a.owner === p && !a.dead && !a.riding);
    if (who) { who.say = { s: line, t: RC_HINT.show, rc: true }; who.rcSayUntil = performance.now() + RC_HINT.show; }
    else game.toast(line, '#d8c8ff');
    break;
  }
}
{
  const zt = zoneDoorTick;
  zoneDoorTick = (game, w, dt, inp) => { try { rcHintTick(game, w); } catch (e) {} return zt(game, w, dt, inp); };
}

;
// ==== js/origcaves.js ====
'use strict';
// ORIGINAL CAVE LAYOUTS (the user's pick, 2026-11-07): each rock-cave floor (rockcaves.js) is now one of Zenonia 1's own hand-made
// cave maps that the game had never used (tools/build_cave_maps.py -> assets/cave_maps.js, keys oc004 ...), instead of a
// generated layout. rcMap still adds the crystals, the ore and crystal to gather, the stairs (or the keeper's chest on the last
// floor), the archway to the Ruins and the darkness; only the rock and floor come from the original.
// Which map: picked from the cave (its region) and the floor, so a cave keeps the same floors every visit and its floors are
// never the same map twice in a row. The way in is the lowest open spot (as the generated caves had it), the way on is the open
// spot farthest from it with room round it, and anything the player cannot reach from the way in is left as it is.
const OCAVE = { pool: ['oc004', 'oc032', 'oc033', 'oc034', 'oc040', 'oc055', 'oc057', 'oc087', 'oc005', 'oc036'],
  // each land's caves look their own (2026-11-07): the dusk woods' caves are Zenonia 2's purple twilight dungeon, the warm lands' caves are Zenonia 1's lava dungeon, the frost lands' its ice
  // castle's spare floors, the desert's its desert temple; the rest (and any land without a set) the plain caves above.
  // (Floors too small to hold the ore, crystals and traps are left out: 069, 048, 052; and Zenonia 2 maps our decoder only half
  // reads, with scattered tiles: purple 002, 003, 075, 077, 080, 081, exported but unused. Zenonia 2's lava fields (oe), crystal ice
  // caverns (oy) and golden sand temple (og) join the warm, frost and desert sets; the ones the overworld already uses (lava 064, 066,
  // ice 040, 042, gold 029) and the tiny ones (124, 145, 138, 139) are left out.)
  byZone: { 1: ['op001', 'op004', 'op072', 'op074', 'op076', 'op078', 'op079', 'op149'], 2: ['ol074', 'ol075', 'ol076', 'ol080', 'ol081', 'ol082', 'ol084', 'oe061', 'oe062', 'oe063', 'oe065', 'oe068', 'oe069', 'oe148'],
    3: ['oi064', 'oi065', 'oy034', 'oy035', 'oy037', 'oy038', 'oy039', 'oy041', 'oy043'],
    4: ['od007', 'od044', 'od049', 'og025', 'og026', 'og030', 'og031', 'og032', 'og033', 'og092', 'og093', 'og094', 'og095', 'og099', 'og146'] } };
let ocaveHint = null;
function ocaveMapFor(C, f) {
  const own = (OCAVE.byZone[(C && C.zone) || 0] || []).filter(k => D.world.maps[k]), pool = own.length ? own : OCAVE.pool.filter(k => D.world.maps[k]); if (!pool.length) return null;
  return pool[(((C && C.ri) || 0) * 7 + f) % pool.length];   // (7: so caves with a small set still differ from each other)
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
function ocaveBuild(src, name) {
  const O = D.world.maps[src], W = O.w, H = O.h, M = blankMap(W, H, O.tileset, 0);
  M.ground = O.ground.slice(); M.overlay = O.overlay.slice(); M.solid = O.solid.slice(); M.filler = O.filler || M.filler;
  M.objA = (O.objA || []).map(o => o.slice()); M.objB = (O.objB || []).map(o => o.slice());
  ocaveFillNotches(M);
  const S = (x, y) => x < 0 || y < 0 || x >= W || y >= H || !!M.solid[y * W + x];
  // the way in: the lowest open spot of the largest open area (nearest the middle); the way on: the open spot farthest from it
  const big = O.reach || []; let ent = null, bd = 1e9;
  for (let y = H - 2; y > 1 && !ent; y--) for (let x = 1; x < W - 1; x++) if (big[y * W + x] && !S(x, y) && !S(x, y - 1)) { const d = Math.abs(x - W / 2); if (d < bd) { bd = d; ent = [x, y]; } }
  if (!ent) ent = [O.entry[0] / 16 | 0, O.entry[1] / 16 | 0];
  floodReach(M, ent[0], ent[1]);
  let far = ent, fd = -1;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (M.reach[y * W + x] && !S(x, y + 1) && !S(x - 1, y) && !S(x + 1, y)) { const d = Math.hypot(x - ent[0], (y - ent[1]) * 1.2); if (d > fd) { fd = d; far = [x, y]; } }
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

;
// ==== js/cavetraps.js ====
'use strict';
// CAVE TRAPS: Zenonia 2's unused trap sprites (tools/build_traps.py, GAME_DATA.traps) placed on the deeper floors of the rock
// caves (rockcaves.js; never on the first floor, never near the way in, the stairs, the gathering spots or the keeper).
// They are gentle, in keeping with a calm game: each one shows what it is about to do, a sting takes a few percent of your
// HP, a trap can never knock you out, and after a sting you have half a second to step away.
//   FIRE PIPE  (char/012) a brick block that pushes out a pipe now and then and blasts flame four ways; a soft orange glow on
//              the floor warns first. Stand off its four arms.
//   GROUND FIRE (char/015) a small fire that burns on: it stings if you stand in it, and it lights the dark round it.
//   RED EYE    (char/013) watches; stay in its gaze too long and it zaps you and slows you for a moment.
//   SNARE      (char/076) dark tendrils round a floating orb: walk over it and they grab, holding you briefly.
// Floor 2 gets CTRAP.per[1] traps, floor 3 CTRAP.per[2], placed from the cave's seed so they are in the same spots every visit.
const CTRAP = {
  per: [0, 3, 4], gap: 5 * 16, clear: { entry: 8 * 16, stairs: 4 * 16, node: 3 * 16, deep: 5 * 16 },
  sting: 0.04, safe: 500,
  pipe: { quiet: 2600, warn: 700, arm: 44, w: 9, hot: [0.3, 0.85] },
  flame: { r: 11, every: 900, light: 46 },
  eye: { range: 72, stare: 1300, cd: 3200, slow: 1200 },
  snare: { r: 18, cd: 4500, hold: 1100 },
};
const CTRAP_KINDS = ['pipe', 'flame', 'eye'];   // (the SNARE was taken out of the caves on 2026-11-20 at the user's word: "remove from cave")
const ctrapBank = k => window.GAME_DATA && GAME_DATA.traps && GAME_DATA.traps[k];
const ctrapSeqLen = seq => (seq || []).reduce((s, e) => s + e[1], 0);
function ctrapPlace(w, door) {
  const f = door.rcFloor || 0, n = CTRAP.per[f] || 0, M = MAPS[door.key]; w.rcTraps = [];
  if (!n || !M || !M.reach || !GAME_DATA.traps) return;
  const r = seededRng(((door.rcCave && door.rcCave.ri) || 7) * 31 + f * 977 + 13), C = CTRAP.clear;
  const avoid = [[M.entry, C.entry], [M.rcStairs && [M.rcStairs.x, M.rcStairs.y], C.stairs], [M.deep && [M.deep[0] + 30, M.deep[1]], C.deep], ...(M.rcNodes || []).map(N => [[N.x, N.y], C.node])];
  // each kind has its own kind of spot (2026-11-07, the first random spots looked wrong):
  //   pipe  across a tunnel (walls close above and below, or left and right), so you time your way past it
  //   eye   set into a wall face: a floor cell with rock right above it and floor to both sides
  //   flame, snare  out in the open, with floor all round (a tile each way), not against a wall
  // and never on or beside a rock, stalagmite or crystal (w.objects)
  const open = (x, y) => x >= 0 && y >= 0 && x < M.w && y < M.h && !!M.reach[y * M.w + x];
  const objs = (w.objects || []).map(o => [o.x, o.bottom != null ? o.bottom : o.y]);
  // the cave's own decorations (rockcaves.js M.objB: rocks, stalagmites, logs, crystals), as the boxes they are drawn in
  const boxes = [...(M.objB || []), ...(M.objA || [])].map(([b, fi, x0, y0]) => { const rec = objRec(String(b).padStart(3, '0'), fi); return rec ? [x0 + rec[4], y0 + rec[5], rec[2], rec[3]] : null; }).filter(Boolean);
  const ok = (x, y) => !avoid.some(([P, d]) => P && Math.hypot(x - P[0], y - P[1]) < d) && !objs.some(([ox, oy]) => Math.hypot(x - ox, y - oy) < 22);
  // each kind's real outline round its foot point: every frame it can show (idle, and the burst / grab), so no rock, crystal or
  // stalagmite (drawn above the traps) ever covers any part of one; 'clearOf' is that outline against the decoration boxes
  const outline = {};
  for (const k of CTRAP_KINDS) {
    const B = ctrapBank(k); let x0 = 0, y0 = 0, x1 = 0, y1 = 0;
    if (B) for (const an of ['idle', 'attack']) for (const e of (B.anims[an] || [])[2] || []) { const rec = B.frames[e[0]]; if (!rec) continue;
      const lx = e[2] + rec[4], ly = e[3] + rec[5]; x0 = Math.min(x0, lx); y0 = Math.min(y0, ly); x1 = Math.max(x1, lx + rec[2]); y1 = Math.max(y1, ly + rec[3]); }
    outline[k] = [x0 - 4, y0 - 4, x1 + 4, y1 + 4];
  }
  for (const [ox, oy] of objs) boxes.push([ox - 16, oy - 32, 32, 34]);   // (the world's own objects too, roughly as big as a boulder)
  const clearOf = (k, x, y) => { const [a0, b0, a1, b1] = outline[k]; return !boxes.some(([bx, by, bw, bh]) => x + a1 > bx && x + a0 < bx + bw && y + b1 > by && y + b0 < by + bh); };
  const spots = { pipe: [], eye: [], flame: [], snare: [] };
  for (let ty = 1; ty < M.h - 1; ty++) for (let tx = 1; tx < M.w - 1; tx++) {
    if (!open(tx, ty)) continue; const x = tx * 16 + 8, y = ty * 16 + 12; if (!ok(x, y)) continue;
    const across = (open(tx - 1, ty) && open(tx + 1, ty) && !open(tx, ty - 2) && !open(tx, ty + 2) && (!open(tx, ty - 1) || !open(tx, ty + 1)))
      || (open(tx, ty - 1) && open(tx, ty + 1) && !open(tx - 2, ty) && !open(tx + 2, ty) && (!open(tx - 1, ty) || !open(tx + 1, ty)));
    if (across && clearOf('pipe', x, y)) spots.pipe.push({ x, y });
    if (!open(tx, ty - 1) && open(tx - 1, ty) && open(tx + 1, ty) && open(tx, ty + 1) && clearOf('eye', x, ty * 16 + 6)) spots.eye.push({ x, y: ty * 16 + 6 });
    let room = true; for (let dy = -1; dy <= 1 && room; dy++) for (let dx = -1; dx <= 1; dx++) if (!open(tx + dx, ty + dy)) { room = false; break; }
    if (room && clearOf('flame', x, y)) spots.flame.push({ x, y });
  }
  for (let k = 0; k < n * 10 && w.rcTraps.length < n; k++) {
    let kind = CTRAP_KINDS[(w.rcTraps.length + f + Math.floor(k / 6)) % CTRAP_KINDS.length], list = spots[kind].filter(c => !w.rcTraps.some(t => Math.hypot(t.x - c.x, t.y - c.y) < CTRAP.gap));
    if (!list.length || w.rcTraps.filter(t => t.kind === kind).length >= (n > 3 ? 2 : 1)) continue;   // (one of a kind, two on the deepest floor; a floor with no room for more simply has fewer)
    const c = list[Math.floor(r() * list.length)];
    w.rcTraps.push({ kind, x: c.x, y: c.y, t: r() * 2000, cd: 0, gaze: 0, anim: 'idle', at: 0 });
  }
  // the ground fires glow in the dark (a copy of the map's light list, so lights never pile up over visits)
  if (w.rockCave) w.rockCave.lights = [...(w.rockCave.lights || []).filter(l => !l.trap), ...w.rcTraps.filter(t => t.kind === 'flame').map(t => ({ x: t.x, y: t.y - 10, r: CTRAP.flame.light, a: 0.7, trap: true })),
    ...w.rcTraps.filter(t => t.kind === 'pipe').map(t => (t.light = { x: t.x, y: t.y - 8, r: 1, a: 0.01, trap: true }))];   // (a pipe lights up while it blasts: ctrapTick)
}
// a sting: a few percent of max HP, never below 1 HP, then a moment's grace
function ctrapSting(w, p, t, k = 1, col = '#ffb08a') {
  if (!p || p.dead || (p.invuln || 0) > 0 || (p.trapSafe || 0) > performance.now()) return false;
  const dmg = Math.max(1, Math.round((p.maxHp || 100) * CTRAP.sting * k));
  p.hp = Math.max(1, p.hp - dmg); p.trapSafe = performance.now() + CTRAP.safe; p.hitFlash = 1;
  floatText(w, p.x, p.y - 34, `-${dmg}`, col, 9); w.shake = Math.max(w.shake || 0, 2);
  return true;
}
function ctrapTick(game, w, dt) {
  const p = w.player; if (!w.rcTraps || !w.rcTraps.length || !p || p.dead || game.menu) return;
  for (const t of w.rcTraps) {
    const B = ctrapBank(t.kind); if (!B) continue;
    t.t += dt; t.cd = Math.max(0, t.cd - dt); const dx = p.x - t.x, dy = p.y - t.y, d = Math.hypot(dx, dy);
    if (t.kind === 'pipe') {
      const P = CTRAP.pipe, L = ctrapSeqLen(B.anims.attack[2]), cyc = P.quiet + L, ph = t.t % cyc;
      if (ph < P.quiet) {
        t.anim = 'idle'; if (t.light) { t.light.r = 1; t.light.a = 0.01; }
        if (ph > P.quiet - P.warn && !t.warned) { t.warned = true; w.rings.push({ x: t.x, y: t.y, r: P.arm * 0.8, t: 0, col: 'rgba(255,150,60,0.5)' }); }
      } else {
        if (t.anim !== 'attack') { t.anim = 'attack'; t.at = performance.now(); t.warned = false; t.stung = false; }
        const k = (ph - P.quiet) / L, hot = k > P.hot[0] && k < P.hot[1];
        if (t.light) { t.light.r = hot ? P.arm + 14 : 1; t.light.a = hot ? 0.85 : 0.01; }
        if (hot && !t.stung && ((Math.abs(dx) < P.w && Math.abs(dy) < P.arm) || (Math.abs(dy) < P.w && Math.abs(dx) < P.arm))) t.stung = ctrapSting(w, p, t, 1, '#ffb08a');   // (once per burst)
      }
    } else if (t.kind === 'flame') {
      t.anim = 'idle';
      if (d < CTRAP.flame.r && t.cd <= 0 && ctrapSting(w, p, t, 0.8, '#ffb08a')) t.cd = CTRAP.flame.every;
    } else if (t.kind === 'eye') {
      const E = CTRAP.eye;
      if (d < E.range && t.cd <= 0) {
        t.gaze += dt; t.anim = 'attack';
        if (t.gaze >= E.stare) {
          t.gaze = 0; t.cd = E.cd;
          w.bolts.push({ x1: t.x, y1: t.y - 14, x2: p.x, y2: p.y - 12, t: 0, dur: 220, seed: Math.random() * 1000, w: 1.6, col: '#ff6a6a' });
          // (its slow always lands, even when the sting can't: GOD mode, a dash, a moment after a hit; 2026-11-20 the user: "that doesnt do anything")
          ctrapSting(w, p, t, 1, '#ff8a8a'); p.status.slow = Math.max(p.status.slow || 0, E.slow); floatText(w, p.x, p.y - 46, 'SLOWED', '#ff9a9a', 8);
        }
      } else { t.gaze = Math.max(0, t.gaze - dt * 2); t.anim = 'idle'; }
    } else if (t.kind === 'snare') {
      const S = CTRAP.snare;
      if (d < S.r && t.cd <= 0) {
        t.cd = S.cd; t.anim = 'attack'; t.at = performance.now();
        // the tendrils grab and HOLD you in place for a moment (they only slowed you, and only when the sting landed: it read as nothing)
        ctrapSting(w, p, t, 0.6, '#c8a8ff'); p.snareUntil = performance.now() + S.hold; floatText(w, p.x, p.y - 46, 'SNARED', '#c8a8ff', 8);
        w.rings.push({ x: t.x, y: t.y, r: S.r + 6, t: 0, col: '#b088ff' });
      } else if (t.cd < S.cd - 600) t.anim = 'idle';
    }
  }
}
function drawCaveTraps(w, now) {
  if (!w.rcTraps) return;
  for (const t of w.rcTraps) {
    const B = ctrapBank(t.kind); if (!B) continue;
    const seq = (B.anims[t.anim] || B.anims.idle)[2] || B.anims.idle[0], loop = t.anim !== 'attack' || t.kind === 'eye';
    const e = seqFrame(seq, loop ? now + t.x * 7 : now - t.at, loop);
    ctx.save(); ctx.imageSmoothingEnabled = false; drawBankFrame(B, e, t.x, t.y); ctx.restore();
    if (t.kind === 'pipe' && t.anim === 'attack') ctrapPipeFire(t, now);
  }
}
// the fire pipe's blast, drawn along its four arms while it is hot (the sprite only pushed out grey pipe stubs, so a burst read as
// nothing at all: 2026-11-20, the user: "doesnt do anything or any damage"). It swells in, flickers, and dies back.
function ctrapPipeFire(t, now) {
  const P = CTRAP.pipe, B = ctrapBank('pipe'), L = ctrapSeqLen(B.anims.attack[2]), k = ((t.t % (P.quiet + L)) - P.quiet) / L;
  if (k <= P.hot[0] - 0.06 || k >= P.hot[1] + 0.04) return;
  const grow = Math.min(1, (k - (P.hot[0] - 0.06)) / 0.08) * Math.min(1, (P.hot[1] + 0.04 - k) / 0.08), len = P.arm * grow, cy = t.y - 8;
  // the game's own fire (the ground-fire trap's sprite, char/015) bursts out along each pipe, three flames to an arm, small at the
  // pipe's mouth and full at its end (2026-11-20, the user: "exactly like the zenonia games ... it leaves a weird squiggly": the
  // glowing dot chains are gone)
  const FB = ctrapBank('flame'); if (!FB) return; const seq = FB.anims.idle[2] || FB.anims.idle[0];
  for (const [dx, dy, dir] of [[1, 0, 0], [-1, 0, 1], [0, 1, 2], [0, -1, 3]]) for (let k = 1; k <= 3; k++) {
    const d = (P.arm * k / 3) * grow, x = t.x + dx * d, y = t.y + dy * d - (dy ? 4 : 0), sc = (0.32 + 0.12 * k) * grow, e = seqFrame(seq, now + k * 90 + dir * 140, true);
    if (sc < 0.05) continue; ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.imageSmoothingEnabled = false; drawBankFrame(FB, e, 0, 0); ctx.restore();
  }
}
{
  const eh = enterHouse;   // (wraps rockcaves.js' own wrapper, so the cave is set up first)
  enterHouse = (game, door) => {
    const r = eh(game, door), w = game.world;
    try { if (door && door.role === 'rockcave' && w && w.rockCave && !(game.net && game.net.role)) ctrapPlace(w, door); } catch (e) { console.warn('cavetraps', e); }
    return r;
  };
  const rt = rcTick;
  rcTick = (game, w, dt = 16) => { const r = rt(game, w, dt); try { ctrapTick(game, w, dt); } catch (e) {} return r; };
  const dd = drawDust;
  drawDust = (world, now) => { const r = dd(world, now); if (world && world.rockCave && world.rcTraps) drawCaveTraps(world, now); return r; };
}
// HOT FLOOR (2026-11-07): in the lava caves (origcaves.js, tileset 108) the red-hot mesh and lava-edge tiles burn while you stand
// on them: a small sting every CTRAP.hot.every ms (same rules as the traps: never below 1 HP), a soft "HOT!" the first time on
// each floor, and a few embers at your feet. Only the tile under your feet counts.
CTRAP.hot = { every: 800, k: 0.75, tiles: new Set([0, 1, 2, 3, 10, 11, 12, 13, 14, 15, 20, 21, 22, 23, 25, 60, 91, 101, 120, 122, 131, 134, 159]) };
function ctrapHotFloor(game, w, dt) {
  const p = w.player, M = w.rockCave && w.door && MAPS[w.door.key];
  const HOT = M && CTRAP.hotByTs[M.tileset]; if (!HOT || !p || p.dead || game.menu || p.z > 0.5) return;
  const tx = Math.floor(p.x / 16), ty = Math.floor(p.y / 16); if (tx < 0 || ty < 0 || tx >= M.w || ty >= M.h) return;
  const t = (M.ground[ty * M.w + tx] & 0xff) - 1; w.hotT = Math.max(0, (w.hotT || 0) - dt);
  if (!HOT.has(t) || w.hotT > 0) return;
  if (ctrapSting(w, p, null, CTRAP.hot.k, '#ff9a5a')) {
    w.hotT = CTRAP.hot.every;
    if (!w.hotTold) { w.hotTold = true; floatText(w, p.x, p.y - 46, 'HOT!', '#ffb070', 9); }
    for (let i = 0; i < 5; i++) w.particles.push({ x: p.x + rand(-6, 6), y: p.y - 2, vx: rand(-20, 20), vy: rand(-60, -25), t: 0, life: rand(300, 500), col: i % 2 ? '#ffb040' : '#ff6a2a', size: 1.6, drag: 0.92 });
  }
}
{
  const rt = rcTick;
  rcTick = (game, w, dt = 16) => { const r = rt(game, w, dt); try { ctrapHotFloor(game, w, dt); } catch (e) {} return r; };
}
// SLIPPERY ICE (2026-11-07): in the frost caves (the ice-castle maps, tileset 6) the shiny ice floor is slick. Walk on it and when
// you stop you keep gliding the way you were going, slowing to a halt in about half a second (never through rock, never while
// dashing, fighting or in a menu). A playful touch rather than a danger: it never hurts.
CTRAP.ice = { tiles: new Set([66, 69, 75, 76, 99, 100, 101, 105]), keep: 0.93, min: 6, catchK: 0.35 };
function ctrapIce(game, w, dt) {
  const p = w.player, M = w.rockCave && w.door && MAPS[w.door.key];
  const SLICK = M && CTRAP.iceByTs[M.tileset]; if (!SLICK || !p || p.dead || game.menu) { if (p) p.iceV = null; return; }
  const I = CTRAP.ice, tile = (x, y) => { const tx = Math.floor(x / 16), ty = Math.floor(y / 16); return tx < 0 || ty < 0 || tx >= M.w || ty >= M.h ? -1 : ty * M.w + tx; };
  const i = tile(p.x, p.y), onIce = i >= 0 && SLICK.has((M.ground[i] & 0xff) - 1), last = p.iceLast || { x: p.x, y: p.y };
  const mx = p.x - last.x, my = p.y - last.y, moved = Math.hypot(mx, my) > 0.3, s = Math.max(1, dt) / 1000;
  if (!onIce || p.state === 'dashing' || p.attacking) { p.iceV = null; }
  else if (moved) { const v = p.iceV || { x: 0, y: 0 }; p.iceV = { x: v.x + (mx / s - v.x) * I.catchK, y: v.y + (my / s - v.y) * I.catchK }; }
  else if (p.iceV && Math.hypot(p.iceV.x, p.iceV.y) > I.min) {
    const nx = p.x + p.iceV.x * s, ny = p.y + p.iceV.y * s, j = tile(nx, ny);
    if (j < 0 || M.solid[j] || !M.reach[j]) p.iceV = null;
    else { p.x = nx; p.y = ny; const k = Math.pow(I.keep, dt / 16); p.iceV.x *= k; p.iceV.y *= k; }
  } else p.iceV = null;
  p.iceLast = { x: p.x, y: p.y };
}
{
  const rt = rcTick;
  rcTick = (game, w, dt = 16) => { const r = rt(game, w, dt); try { ctrapIce(game, w, dt); } catch (e) {} return r; };
}
// the hot and slick tiles for each cave tileset: Zenonia 1's lava dungeon (108) and ice castle (6), and Zenonia 2's lava fields (208:
// the molten pools and edges, not the red-cracked rock) and crystal ice caverns (206: the glossy ice sheets, not the frosty floor)
CTRAP.hotByTs = { 108: CTRAP.hot.tiles, 208: new Set([7, 8, 9, 104, 114, 115, 143, 153, 154]) };
CTRAP.iceByTs = { 6: CTRAP.ice.tiles, 206: new Set([1, 2, 6, 7, 8, 9, 17, 18, 25, 82, 83, 167, 168, 169, 170, 171, 172, 173, 174]) };
// a snared hero barely moves until the tendrils let go (cavetraps: p.snareUntil)
{
  const so = speedOf;
  speedOf = a => { const s = so(a); return a && a.snareUntil > performance.now() ? s * 0.06 : s; };
}

;
// ==== js/cavemap.js ====
'use strict';
// CAVE MAP (2026-11-07): the cave floors are the original games' own big maps, and dark, so a small map in the top-right corner
// fills in as you explore: everything within CMAP.see tiles of you is marked seen (kept on the floor's map for the session, so
// coming back up a floor shows what you found). Rock is drawn dark, floor in the cave's own glow colour, and once seen: the way
// out (green), the stairs down or the keeper's chest (gold), the ore and crystal to gather (soft yellow / lilac). You are the
// blinking dot. Drawn over the darkness, on a dark backing, never larger than CMAP.max px.
const CMAP = { see: 6, max: [92, 68], x: 8, y: 74, a: 0.9 };
function cmapReveal(w) {
  const M = MAPS[w.door.key], p = w.player; if (!M || !p) return null;
  const S = M.cmSeen || (M.cmSeen = new Uint8Array(M.w * M.h)), tx = Math.floor(p.x / 16), ty = Math.floor(p.y / 16), R = CMAP.see;
  let changed = false;
  for (let y = Math.max(0, ty - R); y <= Math.min(M.h - 1, ty + R); y++) for (let x = Math.max(0, tx - R); x <= Math.min(M.w - 1, tx + R); x++) {
    if ((x - tx) ** 2 + (y - ty) ** 2 > R * R) continue; const i = y * M.w + x; if (!S[i]) { S[i] = 1; changed = true; }
  }
  if (changed) M.cmDirty = true;
  return M;
}
function cmapPicture(M, col) {
  if (M.cmPic && !M.cmDirty) return M.cmPic;
  const c = M.cmPic || document.createElement('canvas'); c.width = M.w; c.height = M.h;
  const g = c.getContext('2d'), im = g.createImageData(M.w, M.h), [fr, fg, fb] = col;
  for (let i = 0; i < M.w * M.h; i++) {
    if (!M.cmSeen[i]) continue; const o = i * 4;
    if (M.solid[i]) { im.data[o] = 34; im.data[o + 1] = 30; im.data[o + 2] = 44; im.data[o + 3] = 230; }
    else { im.data[o] = fr; im.data[o + 1] = fg; im.data[o + 2] = fb; im.data[o + 3] = 235; }
  }
  g.putImageData(im, 0, 0); M.cmPic = c; M.cmDirty = false; return c;
}
const cmapHex = h => { const n = parseInt(String(h || '#8fd8ff').slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.round(v * 0.55 + 40)); };
function drawCaveMap(w, now) {
  if (!w.rockCave || !w.door || !w.player) return;
  const M = cmapReveal(w); if (!M) return;
  const k = Math.min(CMAP.max[0] / M.w, CMAP.max[1] / M.h), mw = Math.round(M.w * k), mh = Math.round(M.h * k), x0 = VW - CMAP.x - mw, y0 = CMAP.y;
  const look = typeof rcLook === 'function' ? rcLook(w.rockCave.cave) : null, pic = cmapPicture(M, cmapHex(look && look.glow));
  resetView(); ctx.save();
  ctx.fillStyle = 'rgba(8,8,16,0.82)'; ctx.fillRect(x0 - 3, y0 - 3, mw + 6, mh + 6);
  ctx.strokeStyle = 'rgba(201,162,74,0.55)'; ctx.lineWidth = 1; ctx.strokeRect(x0 - 3.5, y0 - 3.5, mw + 7, mh + 7);
  ctx.imageSmoothingEnabled = false; ctx.globalAlpha = CMAP.a; ctx.drawImage(pic, x0, y0, mw, mh); ctx.globalAlpha = 1;
  const seen = (px, py) => { const i = Math.floor(py / 16) * M.w + Math.floor(px / 16); return !!M.cmSeen[i]; };
  const dot = (px, py, col, r = 1.6) => { if (!seen(px, py)) return; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x0 + px / 16 * k, y0 + py / 16 * k, r, 0, Math.PI * 2); ctx.fill(); };
  if (M.entry) dot(M.entry[0], M.entry[1], '#8fffa0', 2);
  if (M.rcStairs) dot(M.rcStairs.x, M.rcStairs.y, '#ffd23f', 2);
  if (M.rcChest) dot(M.rcChest.x, M.rcChest.y, '#ffd23f', 2);
  for (const N of M.rcNodes || []) dot(N.x, N.y, N.kind === 'ore' ? '#ffe08a' : '#d8b8ff', 1.4);
  const p = w.player; ctx.fillStyle = Math.floor(now / 350) % 2 ? '#ffffff' : '#ffd860';
  ctx.fillRect(Math.round(x0 + p.x / 16 * k) - 1.5, Math.round(y0 + p.y / 16 * k) - 1.5, 3, 3);
  ctx.restore();
}
{
  const df = drawRcFront;
  drawRcFront = (w, now) => { const r = df(w, now); try { drawCaveMap(w, now); } catch (e) {} return r; };
}

;
// ==== js/cavehazards.js ====
'use strict';
// CAVE HAZARDS (2026-11-13, the user: "tiles do no damage when stepping on poison, spike traps don't work, walk past blocks
// not push it"). The original cave floors (origcaves.js, Zenonia 1's own maps, tileset 2) came with a purple poison pool, rows of
// spike holes and stone blocks, but they were only pictures. Now they work, gently, in keeping with a calm game:
//   POISON POOL  the purple pools can be waded (they used to be walls round little islands): you move slower and a small sting
//                lands every CHAZ.poison.every ms while you stand in them. The plank bridges cross them safely.
//   SPIKES       each row of holes pushes up short metal spikes on a slow beat: the tips peek out first (the warning), then the
//                spikes stand for a moment. Standing on them when they are up stings once; then you have time to step off.
//   BLOCKS       the grey stone blocks and ice blocks that had no footprint now slide when you walk into them (props.js tryPush),
//                and the spare crates break like the others.
// Every sting uses the cave traps' rule (cavetraps.js ctrapSting): a few percent of your HP, never below 1 HP.
const CHAZ = {
  poison: { ts: 2, tiles: new Set([297, 298, 299, 300, 301, 302, 307, 309, 310, 311, 312, 317, 318, 319, 320, 321, 322]), every: 900, k: 0.6, slow: 250 },
  spike: { ts: 2, tile: 130, cycle: 3200, warn: 600, up: 800, k: 1.1, holes: [[3.5, 4], [11.5, 4], [3.5, 12], [11.5, 12]] },
};
Object.assign(PROP_SPEC, {
  '251:0': { wf: 0.95, h: 12, push: true },   // the second grey stone block
  '266:0': { wf: 0.95, h: 12, push: true },   // ice block
  '45:0': { wf: 0.95, h: 12, push: true },    // pale ice block
  '322:0': { wf: 0.92, h: 10, breakable: true },   // a crate like bank 17's
});
// the pool becomes floor (wading), so the islands inside it can be reached; the rock in the pool (308) stays solid
{
  const ob = ocaveBuild;
  ocaveBuild = (src, name) => {
    const M = ob(src, name), P = CHAZ.poison;
    if (M && M.tileset === P.ts) {
      let n = 0; for (let i = 0; i < M.w * M.h; i++) if (M.solid[i] && P.tiles.has(M.ground[i])) { M.solid[i] = 0; n++; }
      if (n) { M.reach = new Uint8Array(M.w * M.h); floodReach(M, M.entry[0] / 16 | 0, M.entry[1] / 16 | 0); M.chazPoison = true; }
    }
    return M;
  };
}
function chazMap(w) { const M = w && w.rockCave && w.door && MAPS[w.door.key]; return M && M.origCave ? M : null; }
// the spike rows: every hole tile of the floor, each row on its own beat (so a long row of rows ripples, and you can time your way)
function chazSpikes(w, M) {
  if (w.chazSpikes) return w.chazSpikes;
  const S = CHAZ.spike, L = w.chazSpikes = [];
  if (M.tileset === S.ts) for (let i = 0; i < M.w * M.h; i++) if (M.ground[i] === S.tile) { const x = i % M.w, y = (i - x) / M.w; L.push({ x, y, ph: (y * 700 + (x >> 2) * 350) % S.cycle }); }
  return L;
}
// 0 down, 0..1 rising tips (warning), 1 up
function chazSpikeUp(s, now) {
  const S = CHAZ.spike, t = (now + s.ph) % S.cycle, upAt = S.cycle - S.up, warnAt = upAt - S.warn;
  return t >= upAt ? 1 : t >= warnAt ? 0.3 * (t - warnAt) / S.warn : 0;
}
function chazTick(game, w, dt) {
  const M = chazMap(w), p = w.player; if (!M || !p || p.dead || game.menu) return;
  const tx = Math.floor(p.x / 16), ty = Math.floor(p.y / 16); if (tx < 0 || ty < 0 || tx >= M.w || ty >= M.h) return;
  const g = M.ground[ty * M.w + tx], now = performance.now(), air = p.z > 0.5 || p.state === 'air';
  // poison: wading is slow and stings now and then
  const P = CHAZ.poison;
  w.chazPT = Math.max(0, (w.chazPT || 0) - dt);
  if (M.tileset === P.ts && P.tiles.has(g) && !air && !onPlank(M, p)) {
    p.status.slow = Math.max(p.status.slow || 0, P.slow);
    if (w.chazPT <= 0 && ctrapSting(w, p, null, P.k, '#b07aff')) {
      w.chazPT = P.every;
      if (!w.chazPoisonTold) { w.chazPoisonTold = true; floatText(w, p.x, p.y - 46, 'Poison!', '#c8a0ff', 9); }
      for (let i = 0; i < 4; i++) w.particles.push({ x: p.x + rand(-6, 6), y: p.y - 1, vx: rand(-12, 12), vy: rand(-40, -18), t: 0, life: rand(350, 550), col: i % 2 ? '#b07aff' : '#7ad86a', size: 1.8, drag: 0.92 });
    }
  }
  // spikes: a sting when they stand under you
  if (g === CHAZ.spike.tile && !air) {
    const s = chazSpikes(w, M).find(q => q.x === tx && q.y === ty);
    if (s && chazSpikeUp(s, now) >= 1 && ctrapSting(w, p, null, CHAZ.spike.k, '#e8e8f0')) {
      if (!w.chazSpikeTold) { w.chazSpikeTold = true; floatText(w, p.x, p.y - 46, 'Spikes! Watch the tips', '#e8e8f0', 8); }
    }
  }
}
// the plank bridges (objA bank 12, drawn 14 px either side of their centre) are safe footing over the pool
function onPlank(M, p) {
  if (!M.chazPlanks) M.chazPlanks = (M.objA || []).filter(o => +o[0] === 12).map(o => { const r = objRec('012', o[1]); return r ? [o[2] + r[4] - 2, o[3] + r[5] - 4, r[2] + 4, r[3] + 8] : null; }).filter(Boolean);
  return M.chazPlanks.some(([x, y, bw, bh]) => p.x >= x && p.x <= x + bw && p.y >= y && p.y <= y + bh);
}
// four short spikes in each hole: grey metal with a dark edge and a light side, like the floor's own iron
function drawCaveSpikes(w) {
  const M = chazMap(w), now = performance.now(); if (!M) return;
  const L = chazSpikes(w, M); if (!L.length) return;
  for (const s of L) {
    const k = chazSpikeUp(s, now); if (k <= 0) continue;
    const ox = s.x * 16, oy = s.y * 16;
    for (const [hx, hy] of CHAZ.spike.holes) {
      const x = Math.round(ox + hx), y = Math.round(oy + hy) + 1, h = Math.max(1, Math.round(6 * k));
      ctx.fillStyle = '#3a3a46'; ctx.beginPath(); ctx.moveTo(x - 2.5, y); ctx.lineTo(x, y - h - 1); ctx.lineTo(x + 2.5, y); ctx.fill();
      ctx.fillStyle = '#c9c9d4'; ctx.beginPath(); ctx.moveTo(x - 1.6, y - 0.5); ctx.lineTo(x, y - h); ctx.lineTo(x + 1.6, y - 0.5); ctx.fill();
      ctx.fillStyle = '#f4f4fa'; ctx.fillRect(x - 0.5, y - h + 0.5, 1, Math.max(1, h * 0.5));
    }
  }
}
{
  const rt = rcTick;
  rcTick = (game, w, dt = 16) => { const r = rt(game, w, dt); try { chazTick(game, w, dt); } catch (e) { if (!chazTick.warned) { chazTick.warned = true; console.warn('cavehazards', e); } } return r; };
  const dd = drawDust;
  drawDust = (world, now) => { const r = dd(world, now); try { if (world && world.rockCave) drawCaveSpikes(world); } catch (e) {} return r; };
}

;
// ==== js/desert.js ====
'use strict';
// THE SUNSCORCH DESERT: a fifth zone of the Wilds (zone 4), between the Frozen Abyss and the Sun Temple, made from the
// decoded desert maps' own sand (tiles_3). Its areas are generated like the others' (worldgen.js ZONE_THEMES[4]), on a random
// stream of their own, and the Sun Temple is its last stage. It is the road to the temple in Chapter IV: the Frozen Abyss's
// Guardian seals the way into it, and it has no Guardian or seal of its own (Frostmere lies just past the temple). Here the
// per-zone tables get their fifth entry.
const DESERT = { zone: 4 };
{
  const z = DESERT.zone, put = (A, v) => { if (Array.isArray(A) && A[z] === undefined) A[z] = v; };
  put(CHAPTER, 'IV');
  put(ZONE_TAG, 'Sun-baked sands, and the golden temple shimmering at their edge.');
  put(GUARDIAN_LV, 52);
  put(GUARDIAN_LV_OLD, 1e9);   // (never counted cleared by level: it has no Guardian)
  put(ZONE_FIELD, 'the Sands');
  put(ZONE_COLS, '#ffc860');
  put(GUARDIAN_KITS, 'molten');
  put(LANDMARKS, [   // set pieces from the game's own desert and temple objects (items: [bank, frame, x, foot y] in tiles)
    { name: 'The Buried Shrine', w: 16, h: 11, n: 2, items: [[247, 4, 3, 5], [247, 5, 8, 4], [247, 4, 13, 5], [256, 2, 5, 9], [256, 2, 11, 9], [247, 3, 8, 10], [247, 2, 2, 10], [247, 6, 14, 10]] },
    { name: "Caravan's End", w: 16, h: 10, n: 2, items: [[248, 0, 3, 5], [322, 0, 7, 6], [322, 0, 8.2, 6.6], [245, 0, 11, 6], [247, 3, 5, 9], [29, 0, 9, 9], [29, 1, 12, 9.5], [245, 1, 14, 4]] },
    { name: 'The Twin Buttes', w: 16, h: 10, n: 1, items: [[245, 2, 4, 6], [245, 3, 12, 6], [245, 1, 8, 4], [245, 0, 8, 9], [248, 0, 14.5, 9.5], [246, 0, 1.5, 9]] },
    { name: 'The Fallen Colonnade', w: 18, h: 10, n: 2, items: [[255, 2, 3, 4.5], [255, 1, 7, 4.5], [255, 2, 11, 4.5], [255, 1, 15, 4.5], [255, 1, 3, 9.5], [255, 2, 7, 9.5], [247, 3, 11, 9.5], [255, 2, 15, 9.5], [256, 3, 9, 7.2]] },
  ]);
  put(HOLE_WORDS, ['SCORCHED', 'SUNKEN', 'BURNING']);
  put(DEBRIS_KIND, ['#c8a060', '#8a6a30', 2, 2]);
  put(HOLE_DREAD, HOLE_DREAD[3]);
  put(HOLE_PLATE_ART, HOLE_PLATE_ART[3]);
  put(HOLE_SCAR_ART, HOLE_SCAR_ART[3]);
  put(ANIMALS.zones, ['llama']);
  put(BGM.zones, 'ember');                                       // (the warm track)
  put(NODES.art, { herb: [28, 2], ore: [30, 1] });              // (a desert shrub, a rock spire: the desert maps' own objects)
  put(RC.names, ['Sand Hollow', 'Dune Cave', 'Scorpion Den', 'Sun Grotto', 'Buried Vault']);
  put(SITES.pieces, [{ name: 'Oasis Camp', w: 10, h: 6, items: [[28, 1, 2, 3], [28, 1, 8, 3], [28, 2, 5, 5], [28, 0, 3, 5.5]] },
                     { name: 'Bone Pit', w: 10, h: 6, items: [[29, 0, 3, 4], [29, 1, 7, 4], [30, 1, 5, 2], [28, 0, 8, 5.5]] }]);
  put(GLOOM.col, 'rgba(120,90,40,A)'); put(GLOOM.str, 0.36);
  put(SETS.bonus, { name: 'Sands Set', atk: 0.06, text: '+6% ATK' });
}
// the desert's palms and cacti (028), bones (029) and rock spires (030) make way for a set piece, as trees and rocks do elsewhere
for (const b of ['028', '029', '030']) LM_CLEAR.add(b);
// no Guardian, no seal: the desert is open road
{
  const ij = initJourney;
  initJourney = (game, w) => { ij(game, w); if (w.guardians) w.guardians = w.guardians.filter(G => G.zi !== DESERT.zone); };
}

// SANDSTORMS: now and then (about 50 s in every 4 minutes, on the clock, so co-op friends share it) a soft sandstorm drifts
// through the desert: warm haze, long streaks of blowing sand and a few drifting puffs, fading in and out over 6 s. Only a
// look; it never hurts or slows anyone (a calm game before bed).
const SANDSTORM = { every: 240000, dur: 50000, fade: 6000, streaks: 46, puffs: 7 };
function sandstormK(now = Date.now()) {
  const t = now % SANDSTORM.every; if (t > SANDSTORM.dur) return 0;
  return Math.min(1, t / SANDSTORM.fade, (SANDSTORM.dur - t) / SANDSTORM.fade);
}
{
  const dw = drawWeather;
  drawWeather = (w, now) => {
    dw(w, now);
    const R = w && w.overworld && !w.interior && REGIONS[w.region]; if (!R || R.zone !== DESERT.zone) { if (w) w.stormSaid = false; return; }
    const k = sandstormK(); if (k <= 0) { w.stormSaid = false; return; }
    if (!w.stormSaid && k > 0.2 && window.GAME) { w.stormSaid = true; GAME.toast('A soft sandstorm drifts across the dunes', '#f0d090'); }
    ctx.save();
    ctx.fillStyle = `rgba(214,160,80,${0.26 * k})`; ctx.fillRect(0, 0, VW, VH);   // (the warm haze)
    for (let i = 0; i < SANDSTORM.streaks; i++) {   // long streaks of sand, blown along low and fast
      const r = (i * 9301 + 49297) % 233280 / 233280, r2 = (i * 4271 + 1031) % 1000 / 1000, q = (now / (1400 + r * 900) + r) % 1;
      const x = VW + 40 - q * (VW + 120), y = (r2 * VH + Math.sin(now / 600 + i) * 4) % VH, L = 16 + r * 26;
      ctx.globalAlpha = 0.7 * k * Math.sin(q * Math.PI); ctx.fillStyle = i % 3 ? '#fff0c8' : '#c89850'; ctx.fillRect(x, y, L, i % 4 ? 1 : 2);
    }
    for (let i = 0; i < SANDSTORM.puffs; i++) {   // and a few soft puffs rolling by
      const r = (i * 7907 + 1013) % 1000 / 1000, q = (now / (6000 + r * 3000) + r) % 1, x = VW + 60 - q * (VW + 160), y = VH * (0.15 + 0.7 * ((i * 0.37) % 1)), rr = 26 + r * 22;
      const gg = ctx.createRadialGradient(x, y, 2, x, y, rr); gg.addColorStop(0, `rgba(200,150,80,${0.3 * k})`); gg.addColorStop(1, 'rgba(200,150,80,0)');
      ctx.globalAlpha = 1; ctx.fillStyle = gg; ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    ctx.restore();
  };
}

// MIRAGES: each desert area has a spot or two out on the open sand (chosen by the world seed) where a shimmering palm and a
// pale pool hang in the heat. Seen from a distance they waver into view; walk toward one and it fades away before you reach it.
// Only a look: nothing is there.
const MIRAGE = { per: 2, near: 150, far: 420 };
function mirageSpots() {
  if (DESERT.mirages) return DESERT.mirages;
  const out = [], r = seededRng((WORLD_SEED ^ 0x31a6e) >>> 0);
  for (const R of REGIONS) {
    if (R.zone !== DESERT.zone || R.map === 'z3m') continue;
    const M = regMap(R);
    for (let k = 0, t = 0; k < MIRAGE.per && t < 60; t++) {
      const x = 4 + Math.floor(r() * (M.w - 8)), y = 4 + Math.floor(r() * (M.h - 8)); let ok = true;
      for (let dy = -2; dy <= 2 && ok; dy++) for (let dx = -3; dx <= 3; dx++) { const i = (y + dy) * M.w + x + dx; if (M.solid[i] || !M.reach[i]) { ok = false; break; } }
      if (ok) { out.push({ x: (R.ox + x) * T + 8, y: (R.oy + y) * T + 8 }); k++; }
    }
  }
  return (DESERT.mirages = out);
}
{
  const dw = drawWeather;
  drawWeather = (w, now) => {
    const R = w && w.overworld && !w.interior && REGIONS[w.region], cam = w && w.cam, p = w && w.player;
    const day = 1 - (typeof nightNow === 'function' ? nightNow() : 0);   // (mirages need the day's heat: they fade through dusk and are gone at night)
    if (R && R.zone === DESERT.zone && cam && p && day > 0.02) {
      const palm = typeof makeMapObject === 'function' ? (DESERT.palm = DESERT.palm || makeMapObject([28, 1, 0, 0])) : null;
      ctx.save(); ctx.scale(ZOOM, ZOOM); ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
      for (const m of mirageSpots()) {
        const d = Math.hypot(m.x - p.x, m.y - p.y); if (d > MIRAGE.far + 80 || d < MIRAGE.near * 0.6) continue;
        const k = Math.max(0, Math.min(1, (d - MIRAGE.near) / 120, (MIRAGE.far - d) / 120)); if (k <= 0) continue;
        const wav = Math.sin(now / 260 + m.x) * 1.2, a = day * k * (0.45 + 0.15 * Math.sin(now / 700 + m.y));
        ctx.globalAlpha = a * 0.6; ctx.fillStyle = '#bfe4ff';   // the pool: pale, flat, wavering
        for (let i = 0; i < 4; i++) ctx.fillRect(m.x - 22 + Math.sin(now / 300 + i) * 2, m.y + 2 + i * 2, 44 - i * 6, 1.5);
        if (palm) { ctx.globalAlpha = a; palm.x = m.x - 14 + wav; palm.y = m.y; palm.bottom = m.y; drawObj(palm, 0); palm.x = m.x + 12 - wav; drawObj(palm, 0); }
      }
      ctx.restore();
    }
    dw(w, now);
  };
}

// MIRAGE SPRINGS (outpost town 4, halfway along the desert: worldgen.js builds it): its townsfolk, frame colours, errands and
// shop floor. Stage 1 of the town: the place itself, people and shops.
{
  const i = 4, put = (A, v) => { if (Array.isArray(A) && A[i] === undefined) A[i] = v; };
  put(TOWN_FRAME, { top: '#fff0c0', bot: '#d8a040', fill: '#22180c' });
  put(TL_FOLK, [
    { npc: '102', name: 'Water-Keeper Amira', x: 13, y: 21, line: 'Every drop in that pond is counted twice: once when it rises, once when it is shared.' },
    { npc: '115', name: 'Little Zaid', x: 29, y: 22, line: 'I saw a lake out on the dunes! Then I ran to it and it was just sand. Again.' },
    { npc: '109', name: 'Weaver Lune', x: 45, y: 21, line: 'Palm thread, sun-dyed. It will keep the sand off your neck and the wind off your thoughts.' },
    { npc: '106', name: 'Old Caravaneer Bastu', x: 57, y: 21, line: 'I crossed these sands forty times. The forty-first, I decided to stay by the water.' } ]);
  put(TL_JOBS, ['a skin of cool water', 'a bundle of dates']);
  put(TL_SPOT, [{ tl: 'fish', npc: '106', name: 'Oasis Angler', x: 40, y: 21.4 }, { tl: 'crier', npc: '105', name: 'Town Crier', x: 26, y: 21.2 }]);
  if (typeof FOLK !== 'undefined' && FOLK.outposts) put(FOLK.outposts, [   // the townsfolk about the place (a few come out each day)
    ['101', 'Date-Picker Noor', 19, 18, 'Climb the palm at dawn, before the trunk gets hot. Learned that one the hard way.'],
    ['103', 'Sand-Sweeper Kofi', 28, 24, 'I sweep the square every morning. The desert puts it back every night. We are old friends.'],
    ['110', 'Star-Reader Ysa', 48, 18, 'Out here the stars are so close you can hear them. Mostly they say: drink more water.'],
    ['118', 'Potter Haim', 52, 19, 'A good jar keeps water cool all day. A bad jar keeps it for about a minute.'],
    ['113', 'Caravan Guard Rhee', 60, 18, 'The mirages are harmless. It is the thing standing behind the mirage you watch for.'],
    ['117', 'Singer Esme', 23, 18, 'The wells sing at night if you listen. Low, like someone humming in another room.'],
  ]);
  put(TOWN_FLOOR, 6);
}

// THE SINGING WELL: Mirage Springs' side quest (sidequests.js format). Water-Keeper Amira hears the town pond singing at night,
// and the song leads out to the Buried Shrine, where something has been drinking the oases dry.
if (typeof SIDE_QUESTS !== 'undefined' && !SIDE_QUESTS.some(q => q.id === 'singing')) SIDE_QUESTS.push(
  { id: 'singing', name: 'The Singing Well', lv: 52, zone: 4, town: 4, giver: 'Water-Keeper Amira', steps: [
    { type: 'talk', who: 'Water-Keeper Amira', say: ['The pond sings at night. Low, like someone humming in another room. Every night it is a little quieter.', 'And every morning the water is a finger lower. Something out on the sands is drinking our springs dry.'], hint: 'Talk to Water-Keeper Amira in Mirage Springs' },
    { type: 'visit', lm: 'The Buried Shrine', say: ['The humming is loud here, coming up through the sand under the broken pillars.', 'Fresh tracks lead away from the shrine, wet ones, toward the oases.'], hint: 'Find the Buried Shrine in the Sunscorch Desert' },
    { type: 'hunt', zone: 4, n: 25, say: 'The creatures round the oases are drunk on stolen water and angry with it. Drive them off.', hint: 'Clear the Sunscorch Desert round its oases' },
    { type: 'boss', lm: 'The Buried Shrine', label: 'The Thirsting Sand', kit: 'molten', hint: 'Return to the Buried Shrine', say: 'The sand heaves. Something that was once a spring rises, all thirst and no water.' },
    { type: 'talk', who: 'Water-Keeper Amira', say: ['Listen. It is singing again, and the water is rising.', 'Take this: the first cup drawn from the deep spring. It never empties, they say. I have never dared to try.'], hint: 'Tell Water-Keeper Amira' },
  ], reward(game) { const pr = game.profile; pr.gold = (pr.gold || 0) + 30000; pr.coins = (pr.coins || 0) + 15; return '30,000 gold and 15 coins'; } });

// FRIEND OF THE FIVE TOWNS: with Mirage Springs there are five towns now. The old title (Renown 5 in the first four) stays as
// it was, so saves keep it; this one asks for all five and is a tier higher.
{
  const t = { id: 'fivetowns', name: 'Friend of the Five Towns', tier: 5, how: 'Reach Renown 5 in all five towns', prog: pr => [OUTPOST_TOWNS.map((_, i) => i).filter(i => tlLevel(pr, i) >= 5).length, OUTPOST_TOWNS.length] };
  TITLE_LIST.push(t); TITLE_BY.fivetowns = t; TITLE_PASSIVES.fivetowns = ['regen', 'hide', 'barrier', 'brutal', 'swift', 'mana'];
}
// NOMAD TENTS: the desert's camps (worldgen.js TH.tents) are the Verdant Fields' tent (bank 005) dyed sand cloth, drawn from a
// copy made once. The tent folk (tentfolk.js) live in them like any camp; out here the camp is called a Nomad Tent.
const NOMAD_TENT = { dye: 'sepia(0.75) saturate(1.5) hue-rotate(-8deg) brightness(1.02)', name: 'Nomad Tent' };
function nomadTentImg(rec) {
  const k = rec.join(','); NOMAD_TENT.cache = NOMAD_TENT.cache || {}; if (NOMAD_TENT.cache[k]) return NOMAD_TENT.cache[k];
  const im = img(D.objects.img); if (!im || !im.complete || !im.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = rec[2]; c.height = rec[3]; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  g.filter = NOMAD_TENT.dye; g.drawImage(im, rec[0], rec[1], rec[2], rec[3], 0, 0, rec[2], rec[3]);
  return (NOMAD_TENT.cache[k] = c);
}
{
  const dob = drawObj;
  drawObj = (o, now) => {
    if (o.bank === '005' && !o.draw) {
      if (o.nomad == null) { const R = typeof regionAt === 'function' && window.GAME && GAME.world && GAME.world.overworld ? regionAt(o.x) : null; o.nomad = !!(R && R.zone === DESERT.zone); }
      if (o.nomad) {
        const rec = objRec(o.bank, o.fi, now), c = rec && nomadTentImg(rec);
        if (c) { const see = behindObj(o, rec); if (see) { ctx.save(); ctx.globalAlpha = SEE_THROUGH.alpha; } ctx.drawImage(c, Math.round(o.x + rec[4]), Math.round(o.y + rec[5])); if (see) ctx.restore(); return; }
      }
    }
    return dob(o, now);
  };
  const zd = zoneDoors;
  zoneDoors = w => {   // (the camps added later, Twilight Grove's and the desert's, are counted after every other camp, so the older camps' folk keep their names)
    if (w._zoneDoors) return w._zoneDoors;
    const LATE = new Set([1, 2, DESERT.zone]), all = w.objects, isNomad = o => o.bank === '005' && o.fi === 0 && (() => { const R = regionAt(o.x); return !!(R && LATE.has(R.zone)); })();
    const nomads = all.filter(isNomad); w.objects = all.filter(o => !nomads.includes(o));
    let out; try { out = zd(w); } finally { w.objects = all; }
    const looks = TENT_LOOKS.filter(n => D.npcs[n]); let n = out.filter(d => d.camp).length;
    for (const o of nomads) {
      const r = objRec(o.bank, o.fi), who = `${TENT_TRADES[n % TENT_TRADES.length]} ${TENT_NAMES[n % TENT_NAMES.length]}`, R = regionAt(o.x), camp = R && R.zone === DESERT.zone ? NOMAD_TENT.name : 'Tent';
      out.push({ o, x: o.x + r[4] + r[2] / 2, y: o.bottom, key: tentKey(o), camp, who, npc: looks[n % looks.length], label: `${who}'s ${camp}` }); n++;
    }
    return (w._zoneDoors = out);
  };
}
;
// ==== js/vehsound.js ====
'use strict';
// VEHICLE SOUNDS (vehicles.js): a soft engine hum while you drive, and two music-box notes when you get in or out.
// Ticked from drawScene (main.js), which runs every frame, menus included, so the hum fades under the pause menu too.
// ENGINE HUM (2026-11-06): a soft, low hum while you drive, a little higher and fuller as the throttle opens, through a warm
// low-pass so it never buzzes; it fades out when you stop the engine (get out) or leave the world. Through the game's own
// master volume (sfx.js SFX.audio), so VOLUME and the 0 mute apply. Very quiet on purpose: a cozy car, not a race.
const VEH_HUM = { vol: 0.016, lo: 52, hi: 88, cut: 420, node: null };
function vehHumTick(game, w) {
  const A = typeof SFX !== 'undefined' && SFX.audio && SFX.audio(), p = w && w.player, on = !!(A && p && p.driving && game.scene === 'world' && !game.menu);
  let H = VEH_HUM.node;
  if (on && !H) {
    const ac = A.ac, o = ac.createOscillator(), o2 = ac.createOscillator(), lp = ac.createBiquadFilter(), g = ac.createGain();
    // (start at rest pitch, no swoop down from 440 Hz; and start silent, the gain eases up below)
    o.type = 'sawtooth'; o2.type = 'triangle'; o.frequency.value = VEH_HUM.lo; o2.frequency.value = VEH_HUM.lo * 1.5;
    lp.type = 'lowpass'; lp.frequency.value = VEH_HUM.cut; lp.Q.value = 0.3; g.gain.value = 0.0001;
    o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(A.master); o.start(); o2.start();
    H = VEH_HUM.node = { ac, o, o2, g, lp };
  }
  if (!H) return;
  const t = H.ac.currentTime, th = on ? (p.vThrottle || 0) : 0, f = VEH_HUM.lo + (VEH_HUM.hi - VEH_HUM.lo) * th;
  H.o.frequency.setTargetAtTime(f, t, 0.15); H.o2.frequency.setTargetAtTime(f * 1.5, t, 0.15);
  H.g.gain.setTargetAtTime(on ? VEH_HUM.vol * (0.45 + 0.55 * th) : 0.0001, t, on ? 0.2 : 0.25);
  if (!on) { if (!H.off) H.off = performance.now(); if (performance.now() - H.off > 1500) { try { H.o.stop(); H.o2.stop(); H.g.disconnect(); } catch (e) {} VEH_HUM.node = null; } }
  else H.off = 0;
}
{
  const ds = drawScene;
  drawScene = now => { const r = ds(now); try { const G = window.GAME; if (G) vehHumTick(G, G.world); } catch (e) {} return r; };
}
// getting in: two notes up; getting out: two notes settling down (sfx.js box voice)
{
  const gi = vehGetIn;
  vehGetIn = (game, w, p, at) => { const was = p.driving, r = gi(game, w, p, at); if (!was && p.driving && typeof SFX !== 'undefined' && SFX.carIn) SFX.carIn(); return r; };
  const tg = vehToggle;
  vehToggle = (game, w, p) => { const was = p.driving, r = tg(game, w, p); if (was && !p.driving && typeof SFX !== 'undefined' && SFX.carOut) SFX.carOut(); return r; };
}
// YOUR CAR ON THE RADAR (2026-11-06): once you step out, the parked car shows on the radar (radar.js) as a little sky-blue car;
// further away than the radar reaches, a small sky-blue notch on the rim points the way to it. Hidden while you drive,
// and whenever the radar itself is hidden (the same checks as drawRadar).
const VEH_RADAR = { col: '#8fd8ff', edge: 'rgba(143,216,255,0.85)' };
function drawRadarCar(world) {
  const G = window.GAME, p = world && world.player; if (!G || G.world !== world || !p || p.driving || !world.overworld || world.home || G.menu || G.scene !== 'world') return;
  if (typeof SET !== 'undefined' && SET.radar === false) return;
  const at = vehParked(G, world); if (!at) return;
  const { x: cx, y: cy } = RADAR.at(), R = RADAR.r, k = R / RADAR.range, dx = (at.x - p.x) * k, dy = (at.y - p.y) * k, d = Math.hypot(dx, dy);
  if (d < 2) return;   // (you are standing at it)
  resetView(); ctx.save();
  if (d <= R - 4) {   // in range: a little car, body and roof
    const x = cx + dx, y = cy + dy;
    ctx.fillStyle = '#0a1420'; ctx.fillRect(x - 3.4, y - 2.2, 6.8, 4.4);
    ctx.fillStyle = VEH_RADAR.col; ctx.fillRect(x - 2.6, y - 0.6, 5.2, 2.2); ctx.fillRect(x - 1.4, y - 1.6, 2.8, 1.2);
  } else {   // out of range: a notch on the rim, pointing out toward the car
    const a = Math.atan2(dy, dx), x = cx + Math.cos(a) * (R - 1), y = cy + Math.sin(a) * (R - 1);
    ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = VEH_RADAR.edge; ctx.strokeStyle = '#0a1420'; ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(3, 0); ctx.lineTo(-3, -3); ctx.lineTo(-3, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}
{
  const dr = drawRadar;
  drawRadar = (world, now) => { const r = dr(world, now); try { drawRadarCar(world); } catch (e) {} return r; };
}
// THE HORN (2026-11-06): you can't fight at the wheel, so the attack key (J or F, the gamepad attack button, the touch attack
// button) gives a soft music-box toot-toot instead (sfx.js horn), with two little pale-gold puffs over the bonnet. Just for fun.
// In towns main.js clears attacks before vehicleInput, so the attack keys are read straight from the keyboard there too.
// In online co-op a friend's horn (their attack press while driving, run on the host by net.js netGuestCar) toots on the
// host, and netsfx.js carries every horn to the friends, so everyone hears everyone's.
function vehHonk(w, a) {
  if (performance.now() - (a.vHornAt || 0) <= 450) return;
  a.vHornAt = performance.now();
  if (typeof SFX !== 'undefined' && SFX.horn) SFX.horn();
  const an = a.vAng ?? Math.atan2(VEH_DIRVEC[a.vDir ?? 1][1], VEH_DIRVEC[a.vDir ?? 1][0]), cx = Math.cos(an), cy = Math.sin(an) * 0.62;
  for (const s of [-1, 1]) w.particles.push({ x: a.x + cx * 12 + s * 4, y: a.y - 14 + cy * 6, vx: s * 10, vy: -22, t: 0, life: 520, col: '#fff0b0', size: 1.8, puff: true });
}
{
  const vi = vehicleInput;
  vehicleInput = (game, w, inp) => {
    const p = w && w.player, map = typeof coopOn === 'function' && coopOn(game) ? coop1Map() : SOLO;
    const honk = !!(p && p.driving && !game.menu && ((inp && inp.atk) || hit(...map.atk)));
    const r = vi(game, w, inp);
    if (honk && p.driving) vehHonk(w, p);
    return r;
  };
}
// (a friend's attack press is read from their raw key edges before net.js uses them up and, in a safe town, clears attacks)
{
  const ngi = netGuestInputs;
  netGuestInputs = (game, w, safe, dt) => {
    const pressed = [];
    try { for (const G of netGuestList(game)) if (G.edges && G.edges.atk) pressed.push(G.gid); } catch (e) {}
    const r = ngi(game, w, safe, dt);
    for (const gid of pressed) { const a = netGuestActor(w, gid); if (a && a.driving && !a.dead) vehHonk(w, a); }
    return r;
  };
}
// A FRIEND'S CAR HANDLES LIKE YOURS (2026-11-06): on the host, a co-op friend's car used to snap between eight headings at full
// speed. Now it runs the same handling (vehicles.js vehHandle: throttle, smooth turns, coasting, braking, a little drift) from
// their stick or keys, and speedOf scales it by their throttle like yours. Each trip starts at rest.
{
  const ng = netGuestCar;
  netGuestCar = (game, w, a, prof, inp, dt) => {
    const was = a.driving, r = ng(game, w, a, prof, inp, dt);
    if (!a.driving) { a.vThrottle = null; return r; }
    if (!was) { a.vAng = null; a.vThrottle = 0; }
    return vehHandle(a, r, null);
  };
}
// A FRIEND'S CAR GLANCES OFF TOO (2026-11-06): when a co-op friend's car, pressing on at speed, suddenly stops short against a
// tree or rock, it glances off sideways and slows (vehicles.js vehBump), like yours. Never the big CRASH stall for a friend,
// and their bumps don't jolt your screen.
{
  const va = vehicleAfter;
  vehicleAfter = (game, w, dt) => {
    const r = va(game, w, dt);
    if (!w || !w.actors || !(game.net && game.net.role === 'host')) return r;
    for (const a of w.actors) {
      if (!a.netGid || a.remove) continue;
      if (!a.driving || a.dead) { a.vPrev = null; continue; }
      const prev = a.vPrev; a.vPrev = { x: a.x, y: a.y };
      if (!prev || dt <= 0) continue;
      const now = Math.hypot(a.x - prev.x, a.y - prev.y) / dt * 1000, expect = speedOf(a), was = a.vSpd || 0;
      a.vSpd = was * 0.6 + now * 0.4;
      if (w.hitStop > 0) { a.vSpd = was; continue; }
      if (a.vWant && (a.vThrottle || 0) > 0.35 && was > expect * 0.6 && now < expect * VEH.crash.dead) { const sh = w.shake; vehBump(game, w, a); w.shake = sh; }
    }
    return r;
  };
}
// FIRST DRIVE CARD (2026-11-06): the first time a hero gets in after the new handling, a calm card (unlocks.js drawGoalCard)
// sums up how the car drives. Once per hero (pr.driveHint); skipped if another card is already up (then it waits for the next
// time you get in).
const DRIVE_CARD = { v: 1, head: 'YOUR CAR', title: 'Take it easy', show: 11000, lines: [
  'Hold a way to speed up · let go to coast to a stop',
  'Steer the opposite way to brake · sharp turns drift',
  'Attack key: a soft horn · 9: step out, it stays parked',
  'Far from it? 9 calls it to you · the radar shows it',
] };
{
  const gi = vehGetIn;
  vehGetIn = (game, w, p, at) => {
    const was = p.driving, r = gi(game, w, p, at), pr = game.profile;
    if (!was && p.driving && pr && (pr.driveHint || 0) < DRIVE_CARD.v && !game.goalCard && !(game.net && game.net.role === 'guest')) {
      pr.driveHint = DRIVE_CARD.v; game.goalCard = { at: performance.now(), head: DRIVE_CARD.head, title: DRIVE_CARD.title, show: DRIVE_CARD.show, lines: DRIVE_CARD.lines.slice() };
      if (typeof SFX !== 'undefined' && SFX.notice) setTimeout(() => SFX.notice(), 450);   // (after the get-in notes)
    }
    return r;
  };
}
// A SOFT RUMBLE (2026-11-06): with a gamepad in use (gamepad.js PAD.seen), your own car's bumps give a short, light buzz and a
// crash a slightly fuller one. Gentle on purpose; pads without rumble (or browsers without it) simply skip it.
const VEH_RUMBLE = { bump: [0.22, 0, 90], crash: [0.35, 0.25, 220] };
function vehRumble([weak, strong, ms]) {
  if (typeof PAD === 'undefined' || !PAD.seen || !navigator.getGamepads) return;
  try { for (const g of navigator.getGamepads()) if (g && g.connected && g.vibrationActuator && g.vibrationActuator.playEffect) g.vibrationActuator.playEffect('dual-rumble', { duration: ms, weakMagnitude: weak, strongMagnitude: strong }).catch(() => {}); } catch (e) {}
}
{
  const vb = vehBump, vc = vehCrash, mine = (w, p) => !!(w && p && p === w.player && window.GAME && GAME.world === w);
  vehBump = (game, w, p) => { const r = vb(game, w, p); if (mine(w, p)) vehRumble(VEH_RUMBLE.bump); return r; };
  vehCrash = (game, w, p) => { const r = vc(game, w, p); if (mine(w, p)) vehRumble(VEH_RUMBLE.crash); return r; };
}

;
// ==== js/phonetype.js ====
'use strict';
// PHONE TYPING: a phone or tablet only shows its on-screen keyboard for a real text box, and the game is all canvas. So while the
// game wants letters (the hero's NAME on the create screen, the 4-letter ROOM CODE in Online Co-op) a hidden text box waits:
// a tap on the game, or on the "⌨ Keyboard" button that shows at the top, focuses it and the phone's keyboard comes up. What you
// type there goes into the game exactly as a keyboard's letters would (core.js typed / pressed): letters, Backspace, Enter.
// A real keyboard plugged into the device still works as before (its keys are counted once, never twice).
const PTYPE = { pad: '##', realKeyMs: 60 };
const ptWant = () => {   // is the game waiting for letters right now?
  const G = window.GAME, m = G && G.menu; if (!m) return false;
  if (m.type === 'netmenu') return true;
  if (m.type === 'custom' && typeof customRows === 'function') return customRows(m)[m.row] === 'name';
  return false;
};
(function () {
  const box = document.createElement('input');
  Object.assign(box, { type: 'text', autocomplete: 'off', spellcheck: false, value: PTYPE.pad });
  box.setAttribute('autocapitalize', 'off'); box.setAttribute('autocorrect', 'off'); box.setAttribute('enterkeyhint', 'done'); box.setAttribute('aria-label', 'Type');
  // kept on screen (an off-screen box can stop some phones opening the keyboard) but invisible and tiny; 16px text stops iPhones zooming in
  box.style.cssText = 'position:fixed;left:50%;top:6px;width:1px;height:1px;opacity:0;font-size:16px;border:0;padding:0;background:transparent;color:transparent;caret-color:transparent;z-index:1;';
  const btn = document.createElement('div'); btn.textContent = '⌨ Keyboard';
  btn.style.cssText = 'position:fixed;left:50%;top:max(8px, env(safe-area-inset-top));transform:translateX(-50%);display:none;z-index:8;padding:7px 14px;border-radius:10px;font:700 14px "Fredoka","Trebuchet MS",system-ui,sans-serif;color:#fff4d8;background:rgba(34,22,14,0.8);border:2px solid rgba(255,216,96,0.8);touch-action:none;';
  const add = () => { document.body.appendChild(box); document.body.appendChild(btn); };
  if (document.body) add(); else addEventListener('DOMContentLoaded', add);
  const reset = () => { box.value = PTYPE.pad; try { box.setSelectionRange(PTYPE.pad.length, PTYPE.pad.length); } catch (e) {} };
  const open = () => { reset(); box.focus({ preventScroll: true }); };
  let realAt = -1e9;   // a plugged-in keyboard's key (core.js already counts it, so the box must not count it again)
  // (2026-11-20, the user: "back button for keyboard doesnt work in character creation") a phone keyboard's Backspace comes as
  // key 'Backspace' with an empty code, which core.js can't count: only a key with a real code (a plugged-in keyboard) counts as real
  addEventListener('keydown', e => { if (e.key && e.code && (e.key.length === 1 || e.key === 'Backspace') && e.keyCode !== 229) realAt = performance.now(); }, true);
  const tap = code => { pressed.add(code); keys.add(code); setTimeout(() => keys.delete(code), 50); };
  box.addEventListener('input', () => {
    const v = box.value, real = performance.now() - realAt < PTYPE.realKeyMs;
    if (!real) {
      if (v.length < PTYPE.pad.length) tap('Backspace');
      else if (v.startsWith(PTYPE.pad)) for (const ch of v.slice(PTYPE.pad.length)) { if (ch === '\n') tap('Enter'); else typed.push(ch); }
    }
    reset();
  });
  box.addEventListener('keydown', e => { if (e.key === 'Enter' || e.keyCode === 13) { if (!keys.has('Enter')) pressed.add('Enter'); e.preventDefault(); } });   // (the keyboard's Done / Enter key)
  btn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); open(); });
  btn.addEventListener('click', e => { e.preventDefault(); open(); });
  // a tap on the game while it waits for letters brings the keyboard up too (it has to happen inside the tap itself)
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse' && ptWant() && e.target !== btn) open(); });
  let was = false;
  (function tick() {
    requestAnimationFrame(tick);
    const want = ptWant(), touch = typeof TOUCH !== 'undefined' && TOUCH.on;
    btn.style.display = want && touch && document.activeElement !== box ? 'block' : 'none';
    if (want && !was && touch) open();   // (some phones let this through without a tap; the button and taps cover the rest)
    if (!want && was && document.activeElement === box) box.blur();
    was = want;
  })();
})();

;
// ==== js/savefile.js ====
'use strict';
// SAVE FILES AND BACKUPS (2026-11-08, before release): a browser can lose its storage (it has happened), and the disk copy
// (main.js diskSave) only exists with the local tools server. So:
//   EXPORT SAVE    (Esc ▸ SETTINGS) downloads your hero as a small .json file to keep anywhere
//   IMPORT SAVE    loads a hero from such a file (it asks first; the hero you had is kept as a backup)
//   RESTORE BACKUP the browser keeps three rolling backups (a new one at most every 10 minutes of saving); this brings back
//                  the newest one. At start-up, a save that can't be read falls back to the newest good backup (main.js safeLoad).
// Backups are [{ at, lv, name, data }], newest first.
// D3 (2026-11-27): they live in IndexedDB now (main.js BKDB: database zch_store, key 'zch_backups'), out of the ~5 MB of
// localStorage the main save needs. The ones already in localStorage 'zch_backups' move over once, and that copy is removed only
// after IndexedDB is read back holding them. Without IndexedDB (or when it fails) they stay in localStorage, as before.
// SAVEFILE.list is the IndexedDB list kept in memory, so the menu and RESTORE BACKUP read it at once.
// (J4: each hero slot keeps its own three: slot 1 'zch_backups', slot 2 'zch_backups_s2'... main.js SLOT_KEYS)
const SAVEFILE = { key: SLOT_KEYS.backups, keep: 3, every: 600000, list: null, idb: null, ready: null };
const sfLsBackups = () => { try { const L = JSON.parse(localStorage.getItem(SAVEFILE.key) || '[]'); return Array.isArray(L) ? L : []; } catch (e) { return []; } };
const sfBackups = () => (SAVEFILE.idb === true && Array.isArray(SAVEFILE.list) ? SAVEFILE.list : sfLsBackups());
const sfOk = p => p && typeof p === 'object' && p.lv && Array.isArray(p.gear);
// (D3: two lists as one, newest first, each backup once, at most SAVEFILE.keep)
function sfMerge(a, b) {
  const L = [], seen = new Set();
  for (const B of [].concat(a || [], b || [])) { if (!B || typeof B.data !== 'string' || !B.at) continue; const k = B.at + ':' + B.data.length; if (seen.has(k)) continue; seen.add(k); L.push(B); }
  L.sort((x, y) => y.at - x.at); L.length = Math.min(L.length, SAVEFILE.keep); return L;
}
// D1: the newest backup's time is kept in memory (read once), so an ordinary save no longer parses all three backups
SAVEFILE.at = null;
// D3: open IndexedDB, move any localStorage backups in (once), and keep the list in memory
SAVEFILE.ready = (typeof bkOpen === 'function' ? bkOpen() : Promise.resolve(null)).then(db => {
  if (!db) { SAVEFILE.idb = false; return; }
  const ls = sfLsBackups();
  const got = ls.length ? bkUpdate(SAVEFILE.key, cur => sfMerge(Array.isArray(cur) ? cur : [], ls)) : bkGet(SAVEFILE.key).then(v => (Array.isArray(v) ? v : []));
  return got.then(L => {
    // (the move failed: everything stays in localStorage for this session, and is tried again next time)
    if (!Array.isArray(L)) { SAVEFILE.idb = false; return; }
    SAVEFILE.list = L; SAVEFILE.idb = true;
    if (L[0] && (SAVEFILE.at == null || L[0].at > SAVEFILE.at)) SAVEFILE.at = L[0].at;
    if (!ls.length) return;
    // (the localStorage copy goes only once IndexedDB, read back, holds the newest of them and as many as there were, up to 3)
    return bkGet(SAVEFILE.key).then(V => {
      if (!Array.isArray(V) || !V.length || V[0].at < ls[0].at || V.length < Math.min(SAVEFILE.keep, ls.length)) return;
      try { if (localStorage.getItem(SAVEFILE.key) === JSON.stringify(ls)) localStorage.removeItem(SAVEFILE.key); } catch (e) {}
    });
  });
}).catch(e => { console.warn('Backups: IndexedDB unavailable', e); if (SAVEFILE.idb == null) SAVEFILE.idb = false; });
// (the old way, and the fallback: the list in localStorage; short on space, just the newest is kept)
function sfLsWrite(E) {
  const L = sfLsBackups(); L.unshift(E); while (L.length > SAVEFILE.keep) L.pop();
  try { localStorage.setItem(SAVEFILE.key, JSON.stringify(L)); return true; } catch (e) { try { L.length = 1; localStorage.setItem(SAVEFILE.key, JSON.stringify(L)); return true; } catch (e2) { console.warn('Backup could not be stored', e2); return false; } }
}
// D3: one backup written where the backups live; resolves true once it is stored
function sfBackupWrite(E) {
  if (SAVEFILE.idb !== true) return Promise.resolve(sfLsWrite(E));
  return bkUpdate(SAVEFILE.key, cur => { const L = Array.isArray(cur) ? cur.slice() : []; L.unshift(E); while (L.length > SAVEFILE.keep) L.pop(); return L; })
    .then(L => {
      if (Array.isArray(L)) { SAVEFILE.list = L; return true; }
      // (IndexedDB refused it: localStorage takes it instead, and the menu's list shows it too)
      const ok = sfLsWrite(E); if (ok) SAVEFILE.list = sfMerge([E], SAVEFILE.list); return ok;
    });
}
// a backup of pr, at most every SAVEFILE.every unless forced; returns a promise that resolves once it is stored (D3: IndexedDB
// is asynchronous, so sfUse waits for it before the page reloads)
function sfBackup(pr, force, json) {
  if (!sfOk(pr)) return Promise.resolve(false);
  if (SAVEFILE.at == null) { const L0 = sfBackups(); SAVEFILE.at = L0[0] && L0[0].at || 0; }
  if (!force && Date.now() - SAVEFILE.at < SAVEFILE.every) return Promise.resolve(false);
  // (D3: while IndexedDB is still opening, an ordinary backup waits for a later save; a forced one waits for it to open)
  if (SAVEFILE.idb == null && !force) return Promise.resolve(false);
  // (json: the text saveGame has just written, reused; the backup is the hero as it is now, even if it is stored a moment later)
  // (backups are kept compact: only this version and later read them)
  const data = typeof saveJson === 'function' ? saveJson(pr, true) : (json || JSON.stringify(pr));
  const E = { at: Date.now(), lv: pr.lv, name: (pr.look && pr.look.name) || 'Hero', data };
  SAVEFILE.at = E.at;
  return (SAVEFILE.idb == null ? SAVEFILE.ready.then(() => sfBackupWrite(E)) : sfBackupWrite(E)).catch(e => { console.warn('Backup could not be stored', e); return false; });
}
// every real save may also make a backup (a co-op guest's or a test's stubbed save never reaches saveGame through here)
// A6: when the browser is out of room for the save itself, the older backups make way (the newest one stays) and the save
// is tried once more; the player is told once per session (core.js saveFullWarn)
{ const sg = saveGame; saveGame = s => {
  let ok = sg(s);
  if (ok === false) {
    // (D3: only backups still kept in localStorage take room there; IndexedDB ones do not)
    try { const L = sfLsBackups(); if (L.length > 1) { L.length = 1; localStorage.setItem(SAVEFILE.key, JSON.stringify(L)); ok = sg(s); } } catch (e) {}
    try { saveFullWarn(); } catch (e) {}
  }
  try { sfBackup(s, false, SAVEQ.obj === s ? SAVEQ.json : null); } catch (e) {}
  return ok;
}; }
const sfAgo = at => { const m = Math.round((Date.now() - at) / 60000); return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
// D5: a save file holds the hero in the saved (compact) form, made by core.js saveJson like every other copy; IMPORT expands it
const sfFileText = pr => `{"zenoniaSave":1,"at":${Date.now()},"profile":${saveJson(pr)}}`;
function sfExport() {
  const pr = GAME.profile || GAME.saved; if (!sfOk(pr)) { GAME.toast('No hero to export yet', '#c9c1a8'); return; }
  if (GAME.profile) GAME.save();
  // D1: an export writes the queued save straight away
  try { saveFlush(); } catch (e) {}
  const name = ((pr.look && pr.look.name) || 'hero').replace(/[^a-z0-9]+/gi, '_'), d = new Date(), stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const url = URL.createObjectURL(new Blob([sfFileText(pr)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = `zenonia_${name}_lv${pr.lv}_${stamp}.json`; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  GAME.toast(`Saved ${a.download}: keep it somewhere safe`, '#8fffb0');
}
// put a hero in place and restart into the title (CONTINUE picks it up); the hero you had is backed up first
function sfUse(p, what) {
  let m; try { m = migrateProfile(JSON.parse(JSON.stringify(p))); } catch (e) { m = null; }
  if (!sfOk(m)) { GAME.toast(`That ${what} can't be read`, '#ff8a8a'); return; }
  // (D3: the backup is stored asynchronously; the reload below waits for it, at most 4 s)
  const cur = GAME.profile || GAME.saved, bk = sfOk(cur) ? sfBackup(cur, true) : null;
  if (!confirm(`Load ${(m.look && m.look.name) || 'this hero'} (Lv ${m.lv}) from the ${what}?\nThe hero you have now is kept as a backup.`)) return;
  // D1: the hero in play's queued save lands first (as it did when every save was written at once), then the new hero over it
  try { saveFlush(); } catch (e) {}
  try { localStorage.setItem(SAVE_KEY, saveJson(m)); } catch (e) { GAME.toast('The browser would not store it', '#ff8a8a'); return; }
  if (typeof diskSave === 'function') try { diskSave(m); } catch (e) {}
  GAME.save = () => {};   // (the hero in play must not write over it while the page reloads)
  // (diary.js's closing page must not write the old hero back either)
  GAME.heroMoving = true;
  Promise.race([Promise.resolve(bk).catch(() => {}), new Promise(r => setTimeout(r, 4000))]).then(() => setTimeout(() => location.reload(), 300));
}
function sfImport() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    if (f.size > 8e6) { GAME.toast('That file is too big to be a save', '#ff8a8a'); return; }
    f.text().then(s => { let j; try { j = JSON.parse(s); } catch (e) { j = null; } sfUse(j && j.profile ? j.profile : j, 'save file'); });
  };
  inp.click();
}
function sfRestore() {
  // (D3: the backups are still being read from IndexedDB, a moment after start-up)
  if (SAVEFILE.idb == null) { GAME.toast('Backups are still loading: try again in a moment', '#c9c1a8'); return; }
  const L = sfBackups(); if (!L.length) { GAME.toast('No backups yet: one is made as you play', '#c9c1a8'); return; }
  let p; try { p = JSON.parse(L[0].data); } catch (e) { p = null; }
  sfUse(p, `backup from ${sfAgo(L[0].at)}`);
}
SET_ROWS.push(
  { id: 'export', name: 'EXPORT SAVE', steps: null, label: () => 'Download a save file', act: () => sfExport() },
  { id: 'import', name: 'IMPORT SAVE', steps: null, label: () => 'Load a save file', act: () => sfImport() },
  { id: 'backup', name: 'RESTORE BACKUP', steps: null, label: () => { const L = sfBackups(); return L.length ? `Lv ${L[0].lv} · ${sfAgo(L[0].at)}` : 'None yet'; }, act: () => sfRestore() },
);

;
// ==== js/credits.js ====
'use strict';
// CREDITS and the VERSION (2026-11-08, release prep). Esc ▸ SETTINGS ▸ CREDITS lists everything the game is built from, with
// each licence; the version shows on the title screen and at the top of the credits. Licence texts sit in assets/ and
// assets/fonts/. CC-BY work (the farm animals) must stay credited here.
const GAME_VERSION = '1.0.0';
const GAME_RELEASE = 'November 20, 2026';
// H10: the date shown comes from the build stamp (window.ZCH_BUILD, e.g. '1.0.0-20261127184057', tools/build_release.py);
// with no stamp (a dev copy run from the folder) it says "dev build" and today's date.
const GAME_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function gameBuildDate() {
  const m = /(\d{4})(\d{2})(\d{2})\d*$/.exec(String(window.ZCH_BUILD || ''));
  if (m && +m[2] >= 1 && +m[2] <= 12) return `${GAME_MONTHS[+m[2] - 1]} ${+m[3]}, ${m[1]}`;
  const d = new Date(); return `dev build · ${GAME_MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}
function gameVersionLine() { return `Version ${GAME_VERSION} · ${gameBuildDate()}`; }
const CREDITS = [
  // H10: sub is filled in by creditRows (gameVersionLine)
  { name: 'Zenonia Card Hunters', sub: `Version ${GAME_VERSION}`, col: '#ffd23f', ver: true },
  { name: 'Original sprites, maps and music', sub: 'Zenonia and Zenonia 2 by Gamevil (2009). A fan project, not for sale' },
  { name: 'Fredoka (the game font)', sub: 'The Fredoka Project Authors · SIL Open Font License 1.1' },
  { name: 'Dela Gothic One (summon lettering)', sub: 'The Dela Gothic One Project Authors · SIL Open Font License 1.1' },
  { name: 'HUD art: Tiny RPG - Mana Soul GUI', sub: 'tiopalada · CC0' },
  { name: 'Window frames: Fantasy Borders', sub: 'Kenney (kenney.nl) · CC0' },
  { name: 'Glows: Particle Pack', sub: 'Kenney (kenney.nl) · CC0' },
  { name: 'Spell effects: Elemental Spellcraft', sub: 'NogitsuneGurl, made in The Pixel Loom · free for games' },
  { name: 'Ki aura: Aura38', sub: 'Soluna Software · CC0' },
  { name: 'Quest bubbles: Animated emote bubbles', sub: 'Romain Oltra (OpenGameArt) · CC0' },
  { name: 'Coins: 3D Spinning Gold Coin Sprite', sub: 'OpenGameArt · CC0' },
  { name: 'Farm animals: LPC style farm animals', sub: 'Daniel Eddeland (daneeklu), commissioned by tebruno99 · CC-BY 3.0' },
  // H10: the effect packs added 2026-11-26 (tools/art/vfx_dl/SOURCES.txt; all CC0, credited with thanks)
  { name: 'Level-card effects: PVFX Foundry', sub: 'nerijs (itch.io) · CC0 1.0' },
  { name: 'Raid spell effects: Gothicvania Magic Pack 9', sub: 'ansimuz (OpenGameArt) · CC0' },
  { name: 'Hit sparks and bursts: Free Pixel Effects', sub: 'cs5475 (Godot Asset Store) · CC0 1.0' },
  { name: 'Rare-drop twinkles: Pixel FX Pack', sub: 'CodeManu (OpenGameArt) · CC0' },
  { name: 'Casino hall backdrop', sub: 'Generated with Pollinations' },
  // H10: art the creator designed and painted with Google Gemini (DESIGN.md)
  { name: 'Painted art: title logo, Ki, journey map, Relic Hall, card frames, cars', sub: 'Designed by the creator, painted with Google Gemini' },
  { name: 'Made with care', sub: 'Thank you for playing. Rest well, hunter', col: '#9fe8a8' },
];
function creditsMenu() { return { type: 'credits', cur: 0, scroll: 0, tab: 0 }; }
function creditRows() { return CREDITS.map(c => ({ name: c.name, sub: c.ver ? gameVersionLine() : c.sub, col: c.col || '#f4ecd8' })); }
function updateCredits(game, m) { const nav = panelNav(m, CREDITS.length, 0); if (nav.back) game.closeMenu(); }
function drawCredits(game, m, now) { panelMenu(m, { title: 'CREDITS', rows: creditRows(), keys: '↑↓ scroll · Esc close' }, now); }
SET_ROWS.push({ id: 'credits', name: 'CREDITS', steps: null, label: () => `v${GAME_VERSION}`, act: () => GAME.openMenu(creditsMenu()) });

;
// ==== js/staticmode.js ====
'use strict';
// STATIC HOSTING (2026-11-08, release prep): the release build (tools/build_release.py) can be put on any plain web host
// (itch.io, GitHub Pages…), which has none of tools/serve.py's extras: online co-op rooms (/net/…), the disk copy of the save
// (/save) and hero codes (/save/share). The build sets window.ZCH_STATIC, and then those features say so kindly instead of
// failing. With the home server (python tools/serve.py) everything works as always; without the flag this file does nothing.
// (2026-11-19: with a game server known, co-op and hero codes work there: the public server the build names in
// window.ZCH_SERVER (the user's website), or a GAME SERVER set in SETTINGS. The disk copy of the save stays off: it is per PC.)
// (2026-11-20) a free public server sleeps when nobody has called for a while and takes up to a minute to wake: the game
// pokes it as soon as it loads, so it is awake by the time you open co-op, the market or hero codes
if (typeof srvBase === 'function' && /^https:/i.test(srvBase())) { try { fetch(srvUrl('health'), { cache: 'no-store' }).catch(() => {}); } catch (e) {} }
if (window.ZCH_STATIC) {
  const why = 'needs a game server (SETTINGS > GAME SERVER)';
  const srv = () => typeof srvBase === 'function' && !!srvBase();
  diskSave = () => {};
  { const hc = hubChoose; hubChoose = (game, id) => { if (id === 'online' && !srv()) { game.toast(`Online co-op ${why}`, '#ffd27a'); return; } return hc(game, id); }; }
  { const sh = setSendHero, gh = setGetHero;
    setSendHero = () => (srv() ? sh() : GAME.toast(`Sending a hero ${why}`, '#ffd27a'));
    setGetHero = () => (srv() ? gh() : GAME.toast(`Getting a hero ${why}`, '#ffd27a')); }
}

;
// ==== js/appupdate.js ====
'use strict';
// UPDATE READY (2026-11-20; the user picked "update notice"): the phone app is installed by hand from the website, so it never
// learns that a newer APK is out. When the app opens it reads the website's version.json (tools/build_site.py: the build tag the
// newest APK was made from) and, if that is newer than its own window.ZCH_BUILD (tools/build_release.py), shows one calm card
// in the title screen's top-right corner: DOWNLOAD downloads and opens the installer (ZenInstall), or in an older app opens the APK in the phone's browser,
// LATER hides it until an even newer one comes out. Only in the phone app: the website's game is always the newest already.
const APPUP = { later: 'zch_update_later', css: 'position:fixed;right:max(12px, env(safe-area-inset-right));top:max(10px, env(safe-area-inset-top));z-index:9;' +
  'display:flex;align-items:center;gap:10px;padding:10px 12px 10px 16px;border-radius:12px;border:1.5px solid #d8a850;background:rgba(18,12,8,0.94);' +
  'box-shadow:0 4px 18px rgba(0,0,0,0.55);font:600 14px "Fredoka","Trebuchet MS",system-ui,sans-serif;color:#fff4d8;max-width:calc(100vw - 32px);' +
  'transition:opacity 0.6s ease;opacity:0;' };
const appIsNative = () => !!(window.Capacitor && typeof Capacitor.isNativePlatform === 'function' && Capacitor.isNativePlatform());
// is build tag a newer than b? Tags are VERSION-YYYYMMDDhhmmss, so the time part orders them (a version alone counts as oldest)
function appBuildNewer(a, b) {
  const t = s => { const m = /-(\d{14})$/.exec(String(s || '')); return m ? m[1] : '0'; };
  return t(a) > t(b);
}
function appUpdateCard(info) {
  if (document.getElementById('appUpdate')) return;
  const box = document.createElement('div'); box.id = 'appUpdate'; box.style.cssText = APPUP.css;
  // E17 (2026-11-27): on mobile data the card says so, so the size is weighed before DOWNLOAD (the APK only downloads on a tap)
  let metered = false; try { const c = navigator.connection; metered = !!c && (c.type === 'cellular' || c.saveData === true || /^(slow-2g|2g|3g)$/.test(c.effectiveType || '')); } catch (e) {}
  const msg = document.createElement('span'); msg.textContent = `New version ready${info.mb ? ` · ${info.mb} MB` : ''}${metered ? ' · on mobile data' : ''}`; msg.style.whiteSpace = 'nowrap';
  const btn = (txt, bg, fg) => { const b = document.createElement('button'); b.textContent = txt;
    b.style.cssText = `font:inherit;font-size:13px;padding:7px 12px;border-radius:9px;border:1px solid #d8a850;background:${bg};color:${fg};cursor:pointer;white-space:nowrap;`; return b; };
  const get = btn('DOWNLOAD', '#6a4a1a', '#ffe9a8'), later = btn('Later', 'transparent', '#c9c1a8');
  const close = () => { box.style.opacity = '0'; setTimeout(() => box.remove(), 650); };
  // (2026-11-28, ONE-TAP UPDATE: an app with the ZenInstall plugin, ZenInstallPlugin.java, downloads the APK itself and opens
  // Android's install screen, so the player only taps Install; the first time Android asks once to allow installs from the game.
  // An older app without the plugin opens the download in the phone's browser, as before.)
  get.addEventListener('click', async e => {
    e.stopPropagation(); if (get.disabled) return;
    const url = window.ZCH_SITE + (info.apk || 'zenonia-card-hunters.apk');
    const C = window.Capacitor, P = C && typeof C.isPluginAvailable === 'function' && C.isPluginAvailable('ZenInstall') && C.Plugins && C.Plugins.ZenInstall;
    if (!P) { location.href = url; close(); return; }
    get.disabled = true; get.style.opacity = '0.6'; msg.textContent = 'Downloading the new version…';
    let h = null; try { h = await P.addListener('progress', d => { if (d && d.total > 0) msg.textContent = `Downloading… ${Math.floor(100 * d.got / d.total)}%`; }); } catch (er) {}
    try {
      const r = await P.install({ url });
      if (r && r.needsPermission) { msg.textContent = 'Allow installs from Zenonia, then tap INSTALL'; get.textContent = 'INSTALL'; get.disabled = false; get.style.opacity = '1'; }
      else { msg.textContent = 'Tap Install on the next screen'; setTimeout(close, 4000); }
    } catch (er) { msg.textContent = 'Download failed: try again'; get.disabled = false; get.style.opacity = '1'; }
    finally { try { if (h && h.remove) h.remove(); } catch (er) {} }
  });
  later.addEventListener('click', e => { e.stopPropagation(); try { localStorage.setItem(APPUP.later, info.apk_build); } catch (er) {} close(); });
  for (const el of [box, get, later]) el.addEventListener('pointerdown', e => e.stopPropagation());   // (a tap on the card is not a tap on the game)
  box.append(msg, get, later); document.body.appendChild(box);
  setTimeout(() => { box.style.opacity = '1'; }, 30);
  // only on the title screen: once you are playing it steps aside (it comes back the next time the app opens)
  const watch = setInterval(() => { const G = window.GAME; if (G && G.scene && G.scene !== 'title') { clearInterval(watch); close(); } }, 1000);
}
async function appUpdateCheck(force) {
  if (!force && !appIsNative()) return null;
  if (!window.ZCH_SITE || !window.ZCH_BUILD) return null;
  let info = null;
  try { info = await (await fetch(`${window.ZCH_SITE}version.json?t=${Date.now()}`, { cache: 'no-store' })).json(); } catch (e) { return null; }
  if (!info || !info.apk_build || !appBuildNewer(info.apk_build, window.ZCH_APK_BUILD || window.ZCH_BUILD)) return info;   // (ZCH_APK_BUILD: the app's own build, when boot.js runs the website's newer game)
  let later = null; try { later = localStorage.getItem(APPUP.later); } catch (e) {}
  if (later === info.apk_build && !force) return info;
  appUpdateCard(info);
  return info;
}
setTimeout(() => appUpdateCheck(false), 4000);   // (after the title screen is up; a slow or missing answer just means no card)

;
// ==== js/cloudsave.js ====
'use strict';
// ONLINE BACKUP (2026-11-20; the user said "next" after the update notice, the third thing on the list of what the game was missing).
// On the website and in the phone app the hero lives only on that one device, so clearing the browser or losing the phone
// lost them. Now the game keeps a copy on the public game server (tools/serve.py /cloud/save) under this device's private
// BACKUP CODE (16 letters, made once and kept in localStorage): at most every 5 minutes while you play, at once on Save & Exit,
// and when the app goes to the background. Esc ▸ SETTINGS ▸ ONLINE BACKUP shows the code (keep it somewhere safe); typing
// another code there brings that hero to this device (the hero here is kept as a local backup first) and this device then
// carries on backing up under that code. Only with a public game server (window.ZCH_STATIC + srvBase): on the home PC the
// disk copy in saves/ already does this job.
// J4: each hero slot has its own backup code (slot 1 keeps zch_cloud_key; slot 2 zch_cloud_key_s2...), so heroes never overwrite each other online
const CLOUDSAVE = { key: saveSlotTag('zch_cloud_key'), last: saveSlotTag('zch_cloud_last'), every: 300000, abc: 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' };
const cloudOn = () => !!(window.ZCH_STATIC && typeof srvBase === 'function' && srvBase());
const cloudFmt = c => String(c || '').replace(/(.{4})(?=.)/g, '$1-');   // ABCD-EFGH-JKLM-NPQR
function cloudKey() {
  let k = null; try { k = localStorage.getItem(CLOUDSAVE.key); } catch (e) {}
  if (k && /^[A-Z2-9]{16}$/.test(k)) return k;
  const r = new Uint32Array(16); crypto.getRandomValues(r);
  k = Array.from(r, n => CLOUDSAVE.abc[n % CLOUDSAVE.abc.length]).join('');   // (32 letters: 2^32 divides evenly, so every letter is as likely)
  try { localStorage.setItem(CLOUDSAVE.key, k); } catch (e) {}
  return k;
}
const cloudLast = () => { try { return JSON.parse(localStorage.getItem(CLOUDSAVE.last) || 'null'); } catch (e) { return null; } };
let cloudSent = '', cloudAt = 0, cloudBusy = false;
// send the hero now (keepalive: still goes out while the app is being put away); quiet unless asked to report
function cloudBackup(pr, report, keepalive) {
  if (!cloudOn() || !sfOk(pr) || cloudBusy) return;
  // (D5: the compact saved form, core.js saveJson)
  const body = saveJson(pr); if (body === cloudSent && !report) return;
  cloudBusy = true; cloudAt = Date.now();
  fetch(srvUrl('cloud/save?k=' + cloudKey()), { method: 'POST', body, keepalive: !!keepalive && body.length < 60000 })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(j => { cloudSent = body; try { localStorage.setItem(CLOUDSAVE.last, JSON.stringify({ at: j.at || Date.now(), lv: pr.lv, name: (pr.look && pr.look.name) || 'Hero' })); } catch (e) {}
      if (report) GAME.toast(`Backed up online: ${(pr.look && pr.look.name) || 'your hero'}, Lv ${pr.lv}`, '#8fffb0'); })
    .catch(() => { if (report) GAME.toast('Could not reach the game server for the backup', '#ff8a8a'); })
    .finally(() => { cloudBusy = false; });
}
// every save may send one (at most every 5 minutes); Save & Exit and going to the background send one at once
{ const sg = saveGame; saveGame = s => { sg(s); try { if (Date.now() - cloudAt > CLOUDSAVE.every) cloudBackup(s); } catch (e) {} }; }
{ const bt = game.backToTitle; game.backToTitle = function (...a) { try { cloudBackup(this.saved || this.profile, false, true); } catch (e) {} return bt.apply(this, a); }; }
addEventListener('visibilitychange', () => { if (document.hidden && window.GAME && GAME.profile) try { cloudBackup(GAME.profile, false, true); } catch (e) {} });
function cloudRow() {
  if (!cloudOn()) return GAME.toast('Online backup is for the website and the phone app: here, your hero is already kept on this PC (saves folder)', '#ffd27a');
  const mine = cloudKey(), pr = GAME.profile || GAME.saved;
  const typed = prompt(`Your hero is backed up online under this BACKUP CODE. Keep it somewhere safe (write it down or copy it).\n\n` +
    `To bring a hero here from another device, type that device's code instead and press OK.`, cloudFmt(mine));
  if (typed == null) return;
  const code = typed.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!code || code === mine) { if (sfOk(pr)) cloudBackup(pr, true); else GAME.toast('No hero to back up yet', '#c9c1a8'); return; }
  if (!/^[A-Z2-9]{16}$/.test(code)) return GAME.toast('A backup code is 16 letters and numbers, like ABCD-EFGH-JKLM-NPQR', '#ff8a8a');
  fetch(srvUrl('cloud/save?k=' + code)).then(r => (r.ok ? r.json() : null)).then(p => {
    if (!sfOk(p)) return GAME.toast('No backup found for that code', '#ff8a8a');
    const before = GAME.save;
    sfUse(p, 'online backup');
    if (GAME.save !== before) { try { localStorage.setItem(CLOUDSAVE.key, code); localStorage.removeItem(CLOUDSAVE.last); } catch (e) {} }   // (sfUse switched saving off: the hero is coming, so this device now backs up under that code)
  }).catch(() => GAME.toast('Could not reach the game server', '#ff8a8a'));
}
{ const i = SET_ROWS.findIndex(r => r.id === 'backup');
  SET_ROWS.splice(i < 0 ? SET_ROWS.length : i + 1, 0, { id: 'cloud', name: 'ONLINE BACKUP', steps: null,
    label: () => { if (!cloudOn()) return 'Website and phone app'; const L = cloudLast(); return L ? `Lv ${L.lv} · ${sfAgo(L.at)}  (code)` : 'Not yet  (code)'; }, act: () => cloudRow() }); }

;
// ==== js/feedback.js ====
'use strict';
// FEEDBACK (2026-11-20; the user picked "Feedback button"). Esc ▸ SETTINGS ▸ FEEDBACK copies a short line about this game
// (version and build, website / phone app / PC, the hero's class and level, the screen size) and opens the community Discord,
// where it can be pasted under a bug report or an idea, so whoever reads it knows which game it came from. The invite comes
// from tools/site_config.json: built into the website and the app (window.ZCH_DISCORD, tools/build_release.py), read from
// the file when the game runs from the PC's own server. No personal details are in the line.
const FEEDBACK = { cfg: 'tools/site_config.json' };
let feedbackUrl = window.ZCH_DISCORD || null;
if (!feedbackUrl && !window.ZCH_STATIC) {   // (the PC's own server serves the tools folder)
  fetch(FEEDBACK.cfg, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(c => {
    const d = c && String(c.discord || '').trim(); if (/^https:\/\/(discord\.gg|discord\.com\/invite)\/[A-Za-z0-9-]+$/.test(d)) feedbackUrl = d;
  }).catch(() => {});
}
function feedbackInfo() {
  const pr = (window.GAME && (GAME.profile || GAME.saved)) || null;
  const where = typeof appIsNative === 'function' && appIsNative() ? 'phone app' : window.ZCH_STATIC ? 'website' : 'PC';
  const hero = pr && CLASSES[pr.cls] ? `${CLASSES[pr.cls].name} Lv ${pr.lv || 1}` : 'no hero yet';
  return `Zenonia Card Hunters v${typeof GAME_VERSION !== 'undefined' ? GAME_VERSION : '?'}${window.ZCH_BUILD ? ' (build ' + window.ZCH_BUILD.split('-').pop() + ')' : ''} · ${where} · ${hero} · screen ${innerWidth}x${innerHeight}`;
}
function feedbackOpen() {
  const G = window.GAME, info = feedbackInfo();
  if (!feedbackUrl) { if (G) G.toast('No community link is set up yet (tools/site_config.json "discord")', '#ffd27a'); return; }
  const go = copied => {
    if (G) G.toast(copied ? 'Game info copied: paste it in your message on the Discord' : `Mention this in your message: ${info}`, '#9fd8ff');
    if (typeof appIsNative === 'function' && appIsNative()) location.href = feedbackUrl;   // (the app hands an outside address to the phone's browser)
    else { const w = window.open(feedbackUrl, '_blank', 'noopener'); if (!w) location.href = feedbackUrl; }
  };
  try { navigator.clipboard.writeText(info).then(() => go(true), () => go(false)); } catch (e) { go(false); }
}
{ const i = SET_ROWS.findIndex(r => r.id === 'credits');
  SET_ROWS.splice(i < 0 ? SET_ROWS.length : i, 0, { id: 'feedback', name: 'FEEDBACK', steps: null,
    label: () => (feedbackUrl ? 'Bugs and ideas: Discord' : 'Not set up'), act: () => feedbackOpen() }); }

;
// ==== js/playcount.js ====
'use strict';
// PLAYER COUNT (2026-11-20; the user: "next", the last idea on the list): so the user can see whether anyone plays. The website's
// game and the phone app say hello to the public game server once each time they start (tools/serve.py /stats/hello), with a
// random id made on this device and kept in localStorage: not the hero, not the save, nothing about the player. The server only
// counts different ids per day (/stats shows the totals). Not on the PC's own server.
const PLAYCOUNT = { key: 'zch_device', delay: 8000, beat: 240000 };
setTimeout(() => {
  try {
    if (!window.ZCH_STATIC || typeof srvBase !== 'function' || !/^https:/i.test(srvBase())) return;
    if (navigator.webdriver) return;   // (an automated browser, like tools/smoke_test.js, is not a player)
    let d = null; try { d = localStorage.getItem(PLAYCOUNT.key); } catch (e) {}
    if (!d || !/^[A-Za-z0-9]{12,40}$/.test(d)) {
      const r = new Uint32Array(4); crypto.getRandomValues(r); d = Array.from(r, n => n.toString(36).padStart(7, '0')).join('').slice(0, 24);
      try { localStorage.setItem(PLAYCOUNT.key, d); } catch (e) {}
    }
    const p = typeof appIsNative === 'function' && appIsNative() ? 'app' : 'web';
    fetch(srvUrl(`stats/hello?d=${d}&p=${p}`), { method: 'POST' }).catch(() => {});
    // (2026-11-28) PLAYING NOW on the website: every 4 minutes while the game is in view, a beat keeps this device counted
    // (tools/serve.py /stats/beat; a hidden or closed game drops out after 10 minutes)
    setInterval(() => { if (document.visibilityState === 'visible') fetch(srvUrl(`stats/beat?d=${d}`), { method: 'POST' }).catch(() => {}); }, PLAYCOUNT.beat);
  } catch (e) {}
}, PLAYCOUNT.delay);

;
// ==== js/fpsmeter.js ====
'use strict';
// FRAME-RATE METER for testing on a phone (2026-11-08): open the game with ?fps=1 at the end of the address and a small box in
// the top-left corner shows frames per second, the slowest frame in the last 5 seconds, and how many hitches (frames over
// 50 ms) there were in the last 30 seconds. Without ?fps=1 nothing is added. It times the browser's own frames, so it shows
// what the player feels.
if (/[?&]fps=1/.test(location.search)) {
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:max(4px, env(safe-area-inset-left));top:max(4px, env(safe-area-inset-top));z-index:20;padding:3px 6px;border-radius:5px;background:rgba(20,12,8,0.78);color:#ffe9a8;font:600 11px/1.3 monospace;pointer-events:none;white-space:pre';
  const add = () => document.body.appendChild(box); if (document.body) add(); else addEventListener('DOMContentLoaded', add);
  const gaps = []; let last = 0, shown = 0;
  (function tick(t) {
    requestAnimationFrame(tick);
    if (last) { gaps.push([t, t - last]); while (gaps.length && t - gaps[0][0] > 30000) gaps.shift(); }
    last = t;
    if (t - shown < 500) return; shown = t;
    const s1 = gaps.filter(g => t - g[0] <= 1000), s5 = gaps.filter(g => t - g[0] <= 5000);
    const fps = s1.length, worst = Math.round(Math.max(0, ...s5.map(g => g[1]))), hitches = gaps.filter(g => g[1] > 50).length;
    const mem = performance.memory ? `  ${Math.round(performance.memory.usedJSHeapSize / 1048576)} MB` : '';
    box.textContent = `${fps} fps  worst ${worst} ms\nhitches (30 s): ${hitches}${mem}`;
    box.style.color = fps >= 50 && worst < 60 ? '#9fe8a8' : fps >= 30 ? '#ffe9a8' : '#ff9a8a';
  })(performance.now());
}

;
// ==== js/deckcursor.js ====
'use strict';
// A KEYBOARD / GAMEPAD CURSOR ON THE SPELL DECK PAGE (2026-11-08): the page was built for the mouse (the card "pointed at" was the
// one under the pointer), so with keys or a controller nothing seemed to move. Now ← → pick a card in the strip (it scrolls to
// follow), and that card is the one Enter (details), Q/E/R (put on a spell key) and X (take out) act on. A gold frame shows it.
// Moving the mouse hands control back to the pointer.
const DECK_KC = { lastMx: -1, lastMy: -1 };
{
  const ud = updateDeckTab;
  updateDeckTab = (game, m) => {
    const pr = game.profile;
    if (mouse.x !== DECK_KC.lastMx || mouse.y !== DECK_KC.lastMy) { if (DECK_KC.lastMx >= 0) m.kcOn = false; DECK_KC.lastMx = mouse.x; DECK_KC.lastMy = mouse.y; }
    const list = tfList(pr, m), vis = tfVisible();
    if (list.length && hit('ArrowLeft', 'ArrowRight', 'KeyA')) {
      const d = hit('ArrowLeft', 'KeyA') ? -1 : 1;
      m.kc = m.kcOn ? Math.max(0, Math.min(list.length - 1, (m.kc || 0) + d)) : Math.max(0, Math.min(list.length - 1, m.sx || 0));
      m.kcOn = true;
      m.sx = Math.max(0, Math.min(Math.max(0, list.length - vis), m.kc < (m.sx || 0) ? m.kc : m.kc >= (m.sx || 0) + vis ? m.kc - vis + 1 : (m.sx || 0)));
      consume('ArrowLeft', 'ArrowRight', 'KeyA');   // (the page's own ←/→ scrolled the strip; the cursor does that now)
    }
    if (m.kcOn) m.kc = Math.max(0, Math.min(list.length - 1, m.kc || 0));
    return ud(game, m);
  };
  const th = tfHovered;
  tfHovered = (pr, m) => { const h = th(pr, m); if (h || !m.kcOn) return h; const st = tfList(pr, m)[m.kc || 0]; return st ? st.c : null; };
  const dd = drawDeckPage;
  drawDeckPage = function (game, m, now) {
    const r = dd.apply(this, arguments);
    if (m.kcOn) { const i = (m.kc || 0) - (m.sx || 0); if (i >= 0 && i < tfVisible()) { const P = tfScrollPos(i), SC = TF.scroll, k = 0.6 + 0.4 * Math.sin(now / 180);
      ctx.save(); ctx.strokeStyle = `rgba(255,216,96,${k})`; ctx.lineWidth = 2; rrect(ctx, P.x - 2, P.y - 2, SC.cw + 4, SC.ch + 4, 4); ctx.stroke(); ctx.restore(); } }
    return r;
  };
}

;
// ==== js/bigsummon.js ====
'use strict';
// BIG SUMMONS AND CARD SOULS (2026-11-13, the user's list: "add 100 & 1000 summons" and "other currency: using cards, convert
// them to souls or something; give a reason to hunt more cards").
//   ×100          (and ×1000 until 2026-11-18, "1000 might be too much"): a token on the console beside ×10 (gacha.js GBTN; key 2).
//                 Every ten cards still hold one B or better. The reveal shows the ten best, with a count of every rank across the
//                 top, then Enter pages through all of them. Cards past your 200 wait in Storage at home, as before.
//   SOULS         the panel on the left of the console. MELT SPARES turns spare cards into Souls by rank (F 1, E 2, D 4 … A 30);
//                 BUY COIN trades SOUL.coin Souls for one summon coin. So every card you hunt is worth something.
//                 What counts as a spare: a copy of a card you already hold a better (or equal) copy of, rank A or lower, and
//                 never a card in your deck, on a spell key, in a loadout, locked, the fusion or a fused card. Melting asks
//                 twice: the first press says how many and for how much.
const SOUL = { per: [1, 2, 4, 8, 15, 30, 60, 120, 250, 500], maxTier: 5, coin: 40, autoMax: 2 };   // (autoMax: auto-melt takes ranks F, E and D only)
const PITY = { n: 100, tier: 6 };   // an S (tier 6) or better within every 100 cards
// G9 (batch 5, 2026-11-27): a second ceiling for SS. pr.pitySS counts the cards since the last SS or better (0 for older saves);
// the card that reaches PITY_SS.n is rolled again at the same odds until it is SS or better. The usual odds are otherwise unchanged.
const PITY_SS = { n: 100, tier: 7 };
const MILE = { s: 300, ss: 600 };   // miles for a card of your choice at S, or at SS
// the Souls panel, dressed as part of the machine (2026-11-18, the user: "the ribbons doesnt match the casino feel"): a gold-framed plate like
// CREDITS with a green LED counter, and two lit glass dome buttons (cabinet.js cabDome) for MELT and COIN; the rects are where they click
const SOUL_BTN = { melt: { x: 22, y: 316, w: 40, h: 34, cx: 42, cy: 328, col: '#5ae0a8', key: 'KeyM' }, coin: { x: 70, y: 316, w: 40, h: 34, cx: 90, cy: 328, col: '#ffc21f', key: 'KeyB' } };
const overBox = B => mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
// every card id the save points at outside the card lists themselves (deck, spell keys, loadouts, locks, the fusion…)
function soulKeptUids(pr) {
  const rest = {}; for (const k in pr) if (k !== 'cards' && k !== 'storage') rest[k] = pr[k];
  return new Set(JSON.stringify(rest).match(/u[0-9a-z]{4,}/g) || []);
}
function soulSpares(pr) {
  const kept = soulKeptUids(pr), all = [...(pr.cards || []), ...((pr.storage && pr.storage.cards) || [])];
  const best = {}; for (const c of all) if (!best[c.sp] || c.tier > best[c.sp].tier) best[c.sp] = c;   // (the best copy of each card always stays)
  return all.filter(c => !c.fusion && !c.fused && c.tier <= SOUL.maxTier && best[c.sp] !== c && !kept.has(c.uid));
}
function soulMelt(game, m) {
  const pr = game.profile, list = soulSpares(pr), v = list.reduce((s, c) => s + SOUL.per[c.tier], 0);
  if (!list.length) { game.toast('No spares to melt: every card is your best copy, or in use', '#c8b8e8'); m.meltAsk = 0; return; }
  // J3: when rank A or higher spares are in the batch, one clear panel names them (confirmask.js); YES arms the old ask and goes on
  const rare = typeof zAskRare === 'function' ? list.filter(zAskRare) : [];
  if (rare.length && (!m.meltAsk || performance.now() - m.meltAsk > 4000)) {
    const names = rare.slice(0, 2).map(c => `${cardName(c)} (${RANKS[c.tier]})`).join(', ') + (rare.length > 2 ? ` and ${rare.length - 2} more` : '');
    zAsk({ title: 'MELT THESE SPARES?', name: `${list.length} spare card${list.length > 1 ? 's' : ''} into ${v} Souls`, nameCol: '#7ad8b0', lines: [`Rank A and up among them: ${names}.`, 'Your best copy of each card stays. Melted cards do not come back.'], yes: 'MELT', no: 'KEEP', col: '#7ad8b0',
      onYes: () => { m.meltAsk = performance.now(); soulMelt(game, m); } });
    return;
  }
  if (!m.meltAsk || performance.now() - m.meltAsk > 4000) { m.meltAsk = performance.now(); game.toast(`Melt ${list.length} spare card${list.length > 1 ? 's' : ''} into ${v} Souls? Press MELT again`, '#7ad8b0'); return; }
  const gone = new Set(list.map(c => c.uid));
  pr.cards = pr.cards.filter(c => !gone.has(c.uid)); if (pr.storage && pr.storage.cards) pr.storage.cards = pr.storage.cards.filter(c => !gone.has(c.uid));
  pr.souls = (pr.souls || 0) + v; m.meltAsk = 0; m.soulFx = performance.now();
  game.toast(`+${v} Souls (${list.length} spares melted)`, '#7ad8b0'); game.save();
}
function soulBuyCoin(game) {
  const pr = game.profile;
  if ((pr.souls || 0) < SOUL.coin) { game.toast(`A coin costs ${SOUL.coin} Souls (you have ${pr.souls || 0})`, '#ff8a8a'); return; }
  pr.souls -= SOUL.coin; pr.coins = (pr.coins || 0) + 1; game.toast('+1 summon coin', '#ffd23f'); game.save();
}
// the summon itself: as before, but the B-or-better promise holds for every ten, and a big summon keeps a tally
summon = function (game, m, n) {
  const pr = game.profile;
  if ((pr.coins || 0) < n) { game.toast(`Not enough coins (${pr.coins || 0}/${n})`, '#ff8a8a'); return; }
  pr.coins -= n;
  const rolls = Array.from({ length: n }, gachaRoll);
  for (let s = 0; s + GACHA_FLOOR.n <= n; s += GACHA_FLOOR.n) {
    const blk = rolls.slice(s, s + GACHA_FLOOR.n); if (blk.some(c => c.tier >= GACHA_FLOOR.tier)) continue;
    let c = rolls[s + GACHA_FLOOR.n - 1]; for (let k = 0; k < 200 && c.tier < GACHA_FLOOR.tier; k++) c = gachaRoll(); rolls[s + GACHA_FLOOR.n - 1] = c;
  }
  // THE CEILING (2026-11-18, the user said "lets begin" to: a ceiling, mileage, auto-melt): an S or better comes within every PITY.n
  // cards. pr.pity counts the cards since the last one; the card that reaches PITY.n is rolled again (at the same odds) until it is one.
  pr.pity = pr.pity || 0; m.pityHit = 0;
  pr.pitySS = pr.pitySS || 0; m.pitySSHit = 0;
  for (let i = 0; i < rolls.length; i++) {
    pr.pity++; pr.pitySS++;
    // G9: the SS ceiling first (an SS also counts as an S for the S ceiling below)
    if (rolls[i].tier < PITY_SS.tier && pr.pitySS >= PITY_SS.n) { let c = rolls[i]; for (let k = 0; k < 20000 && c.tier < PITY_SS.tier; k++) c = gachaRoll(); if (c.tier >= PITY_SS.tier) { rolls[i] = c; m.pitySSHit++; } }
    if (rolls[i].tier >= PITY_SS.tier) pr.pitySS = 0;
    if (rolls[i].tier >= PITY.tier) { pr.pity = 0; continue; }
    if (pr.pity >= PITY.n) { let c = rolls[i]; for (let k = 0; k < 2000 && c.tier < PITY.tier; k++) c = gachaRoll(); rolls[i] = c; pr.pity = 0; m.pityHit++; if (c.tier >= PITY_SS.tier) pr.pitySS = 0; }
  }
  pr.miles = (pr.miles || 0) + n;   // MILEAGE: a mile a card (traded for a card of your choice: MILE)
  // AUTO-MELT (pr.autoMelt, the AUTO switch on the Souls plate): a new card of rank D or lower that you already hold as well or better
  // (bag or Storage, or earlier in this same summon) melts straight into Souls instead of filling your bag
  const have = {}; for (const c of [...pr.cards, ...((pr.storage && pr.storage.cards) || [])]) if (!c.fusion) have[c.sp] = Math.max(have[c.sp] ?? -1, c.tier);
  let toBag = 0, toStore = 0; m.melted = 0; m.meltSouls = 0;
  for (const c of rolls) {
    if (pr.autoMelt && c.tier <= SOUL.autoMax && (have[c.sp] ?? -1) >= c.tier) { c.melted = true; m.melted++; m.meltSouls += SOUL.per[c.tier]; continue; }
    have[c.sp] = Math.max(have[c.sp] ?? -1, c.tier);
    if (pr.cards.length < 200) { pr.cards.push(c); toBag++; if (pr.deck.length < deckMax(pr)) pr.deck.push(c.uid); }
    else { pr.storage = pr.storage || { cards: [], gear: [] }; pr.storage.cards.push(c); toStore++; }
  }
  if (m.meltSouls) { pr.souls = (pr.souls || 0) + m.meltSouls; m.soulFx = performance.now(); }
  if (m.pitySSHit) game.toast(`The SS ceiling: ${m.pitySSHit > 1 ? m.pitySSHit + ' guaranteed SS cards' : 'a guaranteed SS card'}!`, '#ffe9a8');
  if (m.pityHit) game.toast(`The ceiling: ${m.pityHit > 1 ? m.pityHit + ' guaranteed S cards' : 'a guaranteed S card'}!`, '#ffd860');
  if (m.melted && n <= 10) game.toast(`Auto-melt: ${m.melted} spare${m.melted > 1 ? 's' : ''} → +${m.meltSouls} Souls`, '#7ad8b0');
  // (a big summon also keeps every card it made, strongest first, for the ALL CARDS pages after the reveal)
  m.all = n > 10 ? rolls.slice().sort((a, b) => b.tier - a.tier || String(cardName(a)).localeCompare(String(cardName(b)))) : null; m.allView = null; m.toBag = toBag; m.toStore = toStore;
  m.tally = n > 10 ? RANKS.map((_, t) => rolls.filter(c => c.tier === t).length) : null; m.bigN = n > 10 ? n : 0;
  m.results = n > 10 ? rolls.slice().sort((a, b) => b.tier - a.tier).slice(0, 10) : rolls;
  m.t = 0; m.best = Math.max(...m.results.map(c => c.tier)); pachinkoStart(m);
  pr.pulls = (pr.pulls || 0) + n; pr.pullBest = Math.max(pr.pullBest == null ? -1 : pr.pullBest, m.best);
  if (n > 10 && pr.cards.length >= 200) game.toast('Your card bag is full: the rest wait in Storage at home', '#c8b8e8');
  game.save();
};
// a ribbon like the summon tokens' (casino.js summonToken), as a button
// C9 (2026-11-27): shrineRibbon() removed here, it was never called.
{
  const ug = updateGacha;
  updateGacha = (game, m, dt) => {
    // ALL CARDS (2026-11-18, the user: "only 10 cards showed up for the 1000 card summon"): the reveal shows the ten best; the press that
    // used to leave opens every card of the summon instead, 40 a page (← → or Q / E, the wheel, or a click on either half), Enter / Esc done
    if (m.mileView) { mileUpdate(game, m); return; }
    if (m.allView) {
      const V = m.allView, pages = Math.max(1, Math.ceil(m.all.length / ALLV.per)), k = navInput();
      if (hit('ArrowRight', 'KeyD', 'KeyE') || (mouse.wheel > 0)) V.page = Math.min(pages - 1, V.page + 1);
      if (hit('ArrowLeft', 'KeyA', 'KeyQ') || (mouse.wheel < 0)) V.page = Math.max(0, V.page - 1);
      mouse.wheel = 0;
      if (mouse.click) { if (mouse.y > VH - 26) { m.allView = null; m.results = null; } else V.page = mouse.x > VW / 2 ? Math.min(pages - 1, V.page + 1) : Math.max(0, V.page - 1); mouse.click = false; return; }
      if (k.ok || k.back || hit('Escape', 'Enter', 'Space')) { m.allView = null; m.results = null; }
      return;
    }
    if (m.results && m.all && m.t > 300) {
      const done = m.t > m.intro + REVEAL.flipAt + m.results.length * REVEAL.flipEach + 500;
      if (done && (hit('Enter', 'Space', 'KeyJ', 'KeyF') || mouse.click)) { m.allView = { page: 0 }; mouse.click = false; return; }
    }
    if (!m.results && !hit('Escape')) {
      const pr = game.profile;
      // (x100 / x1000 are tokens on the console now, beside x10: gacha.js GBTN)
      if (hit(SOUL_BTN.melt.key) || clicked(SOUL_BTN.melt.x, SOUL_BTN.melt.y, SOUL_BTN.melt.w, SOUL_BTN.melt.h)) { soulMelt(game, m); mouse.click = false; return; }
      if (hit(SOUL_BTN.coin.key) || clicked(SOUL_BTN.coin.x, SOUL_BTN.coin.y, SOUL_BTN.coin.w, SOUL_BTN.coin.h)) { soulBuyCoin(game); mouse.click = false; return; }
      if (hit('KeyU') || clicked(SOUL_AUTO.x, SOUL_AUTO.y, SOUL_AUTO.w, SOUL_AUTO.h)) { pr.autoMelt = !pr.autoMelt; game.toast(pr.autoMelt ? 'Auto-melt on: spare F-D cards you already hold turn into Souls as you summon' : 'Auto-melt off: every card is kept', '#7ad8b0'); game.save(); mouse.click = false; return; }
      if (hit('KeyT') || clicked(MILE_BTN.x, MILE_BTN.y, MILE_BTN.w, MILE_BTN.h)) { mouse.click = false; if ((pr.miles || 0) < MILE.s) game.toast(`A card of your choice at ${MILE.s} miles (you have ${pr.miles || 0}) · a mile for every card summoned`, '#d8b8ff'); else if (!mileList(pr).length) game.toast('Hold a card first: the trade is for a card you have', '#d8b8ff'); else m.mileView = { cur: 0, scroll: 0, ss: false }; return; }
      void pr;
    }
    return ug(game, m, dt);
  };
  const dg = drawGacha;
  drawGacha = (game, m, now) => {
    const r = dg(game, m, now), pr = game.profile;
    if (m.mileView) { drawMileView(game, m, now); return r; }
    if (m.allView) { drawAllCards(m, now); return r; }
    if (m.results) {   // a big summon: the count of every rank over the ten best
      if (m.tally && m.t >= m.intro) {
        const parts = []; for (let t = 9; t >= 0; t--) if (m.tally[t]) parts.push(`${RANKS[t]} ×${m.tally[t]}`);
        ctx.fillStyle = 'rgba(16,6,22,0.82)'; rrect(ctx, 70, 6, VW - 140, 24, 6); ctx.fill(); ctx.strokeStyle = 'rgba(255,240,184,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, 70.5, 6.5, VW - 141, 23, 6); ctx.stroke();
        text(`×${m.bigN} SUMMON · the ten best below · Enter: see all ${m.bigN}${m.melted ? ` · ${m.melted} melted: +${m.meltSouls} Souls` : ''}`, VW / 2, 13, '#ffe9a8', 7); text(parts.join('  ·  '), VW / 2, 23, '#ffffff', 7);
      }
      return r;
    }
    const coins = pr.coins || 0;
    drawSoulPlate(pr, m, now); drawMilePlate(pr, now);
    return r;
  };
}

// THE ALL CARDS PAGES: every card of a big summon, strongest first, 40 to a page, with where they went
const ALLV = { per: 40, cols: 10, w: 50, h: 62, gx: 8, gy: 6, top: 42 };   // (four rows clear the lines at the foot)
function drawAllCards(m, now) {
  const V = m.allView, L = m.all, pages = Math.max(1, Math.ceil(L.length / ALLV.per)), x0 = (VW - (ALLV.cols * (ALLV.w + ALLV.gx) - ALLV.gx)) / 2;
  ctx.fillStyle = 'rgba(10,4,16,0.94)'; ctx.fillRect(0, 0, VW, VH);
  goldTitle(`×${m.bigN} SUMMON · ALL ${L.length} CARDS`, VW / 2, 14, 12, now);
  const parts = []; for (let t = 9; t >= 0; t--) if (m.tally[t]) parts.push(`${RANKS[t]} ×${m.tally[t]}`);
  text(parts.join('  ·  '), VW / 2, 29, '#ffffff', 7);
  L.slice(V.page * ALLV.per, (V.page + 1) * ALLV.per).forEach((c, i) => {
    const x = x0 + (i % ALLV.cols) * (ALLV.w + ALLV.gx), y = ALLV.top + Math.floor(i / ALLV.cols) * (ALLV.h + ALLV.gy);
    try { drawTFCard(c, x, y, ALLV.w, ALLV.h, now, {}); } catch (e) { ctx.fillStyle = '#302040'; rrect(ctx, x, y, ALLV.w, ALLV.h, 3); ctx.fill(); }
  });
  if (m.melted) text(`${m.melted} spares melted into ${m.meltSouls} Souls (auto-melt)`, VW / 2, VH - 44, '#7ad8b0', 7);
  const where = m.toStore ? `${m.toBag} went to your bag · ${m.toStore} wait in Storage at home (your bag holds 200)` : `all ${m.toBag} went to your bag`;
  text(where, VW / 2, VH - 34, '#bff0d8', 7);
  text(`Page ${V.page + 1} / ${pages}   ·   arrow keys or click a side: pages   ·   Enter / Esc: done`, VW / 2, VH - 16, '#e8dcff', 7);
}

function drawSoulPlate(pr, m, now) {
  const fx = 10, fy = 282, fw = 112, fh = 74, glow = m.soulFx && now - m.soulFx < 900 ? 1 - (now - m.soulFx) / 900 : 0;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 5 * RES; ctx.fillStyle = '#12061c'; rrect(ctx, fx, fy, fw, fh, 7); ctx.fill(); ctx.restore();
  const gg = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh); gg.addColorStop(0, '#fff0b8'); gg.addColorStop(0.5, '#c8861a'); gg.addColorStop(1, '#fff0b8'); ctx.strokeStyle = gg; ctx.lineWidth = 1.8; rrect(ctx, fx, fy, fw, fh, 7); ctx.stroke();
  text('SOULS', fx + fw / 2, fy + 7.5, '#ffe08a', 7);
  const x = fx + 8, y = fy + 13, w = 66, h = 18;   // the counter: the CREDITS LED, in soul green (the AUTO switch beside it)
  ctx.fillStyle = '#04120c'; rrect(ctx, x, y, w, h, 4); ctx.fill(); ctx.strokeStyle = `rgba(90,224,168,${0.45 + glow * 0.5})`; ctx.lineWidth = 1 + glow; rrect(ctx, x, y, w, h, 4); ctx.stroke();
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `13px ${FEVER.font}`; const v = String(pr.souls || 0).padStart(4, '0');
  ctx.fillStyle = 'rgba(90,224,168,0.12)'; ctx.fillText('8'.repeat(v.length), x + w / 2, y + h / 2 + 0.5); ctx.shadowColor = '#3affb0'; ctx.shadowBlur = (4 + glow * 6) * RES; ctx.fillStyle = '#6affc0'; ctx.fillText(v, x + w / 2, y + h / 2 + 0.5); ctx.restore();
  { const A = SOUL_AUTO, on = !!pr.autoMelt; ctx.fillStyle = on ? '#0a3a24' : '#1a1020'; rrect(ctx, A.x, A.y, A.w, A.h, 4); ctx.fill(); ctx.strokeStyle = on ? '#5ae0a8' : 'rgba(255,240,184,0.4)'; ctx.lineWidth = 1; rrect(ctx, A.x + 0.5, A.y + 0.5, A.w - 1, A.h - 1, 4); ctx.stroke();
    text('AUTO', A.x + A.w / 2, A.y + 6.5, on ? '#8affc8' : '#9a8aa8', 7); text(on ? 'ON' : 'OFF', A.x + A.w / 2, A.y + 14, on ? '#ffffff' : '#7a6a88', 7); }
  const ask = m.meltAsk && now - m.meltAsk < 4000;
  for (const [k, on, label] of [['melt', true, ask ? (Math.floor(now / 300) % 2 ? 'AGAIN?' : 'MELT?') : 'MELT (M)'], ['coin', (pr.souls || 0) >= SOUL.coin, `COIN ${SOUL.coin}✦`]]) {
    const B = SOUL_BTN[k]; cabDome(B.cx, B.cy, 13, 9, B.col, on, on && overBox(B), now);
    text(label, B.cx, B.cy + 18, on ? '#ffffff' : '#9a8aa8', 7);
  }
}

// ---- MILEAGE: the plate on the right of the console, and the page to pick a card
const SOUL_AUTO = { x: 86, y: 294, w: 28, h: 20 };   // (U, or a click: auto-melt on / off)
const MILE_BTN = { x: 528, y: 330, w: 96, h: 24, cx: 606, cy: 338 };   // (the dome and its label: either clicks)
function drawMilePlate(pr, now) {
  const fx = 514, fy = 282, fw = 116, fh = 74, miles = pr.miles || 0, ready = miles >= MILE.s;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 5 * RES; ctx.fillStyle = '#12061c'; rrect(ctx, fx, fy, fw, fh, 7); ctx.fill(); ctx.restore();
  const gg = ctx.createLinearGradient(fx, fy, fx + fw, fy + fh); gg.addColorStop(0, '#fff0b8'); gg.addColorStop(0.5, '#c8861a'); gg.addColorStop(1, '#fff0b8'); ctx.strokeStyle = gg; ctx.lineWidth = 1.8; rrect(ctx, fx, fy, fw, fh, 7); ctx.stroke();
  text('MILEAGE', fx + fw / 2, fy + 7.5, '#ffe08a', 7);
  const x = fx + 8, y = fy + 13, w = fw - 16, h = 18;   // miles on a violet LED, a bar filling toward the next trade
  ctx.fillStyle = '#0e0418'; rrect(ctx, x, y, w, h, 4); ctx.fill();
  const goal = miles >= MILE.s ? MILE.ss : MILE.s, k = Math.min(1, miles / goal); ctx.fillStyle = 'rgba(200,106,255,0.25)'; rrect(ctx, x + 1, y + 1, Math.max(0, (w - 2) * k), h - 2, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(200,106,255,0.6)'; ctx.lineWidth = 1; rrect(ctx, x, y, w, h, 4); ctx.stroke();
  // (past the top goal: just the miles)
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `12px ${FEVER.font}`; ctx.shadowColor = '#c86aff'; ctx.shadowBlur = 4 * RES; ctx.fillStyle = '#e6c8ff'; ctx.fillText(miles >= MILE.ss ? `${miles}` : `${miles}/${goal}`, x + w / 2, y + h / 2 + 0.5); ctx.restore();
  text(`S in at most ${Math.max(1, PITY.n - (pr.pity || 0))}`, fx + fw / 2, fy + 36.5, '#ffd860', 7);
  // G9: the SS ceiling's count, under the S one
  text(`SS in at most ${Math.max(1, PITY_SS.n - (pr.pitySS || 0))}`, fx + fw / 2, fy + 44.5, '#ffe9a8', 7);
  cabDome(MILE_BTN.cx, MILE_BTN.cy, 12, 8, '#c86aff', ready, ready && overBox(MILE_BTN), now);
  text('TRADE (T)', MILE_BTN.cx - 42, MILE_BTN.cy + 3, ready ? '#ffffff' : '#9a8aa8', 7);
}
// the cards you can pick: one of each kind you hold (bag or Storage), not fusions, by name
function mileList(pr) {
  const seen = new Map(); for (const c of [...pr.cards, ...((pr.storage && pr.storage.cards) || [])]) if (!c.fusion && SPECIES[c.sp] && !seen.has(c.sp)) seen.set(c.sp, c);
  return [...seen.keys()].sort((a, b) => String(SPECIES[a].name).localeCompare(String(SPECIES[b].name)));
}
const MILEV = { cols: 10, rows: 4, w: 50, h: 62, gx: 8, gy: 6, top: 52 };
function mileUpdate(game, m) {
  const pr = game.profile, V = m.mileView, L = mileList(pr), k = navInput(), per = MILEV.cols * MILEV.rows;
  if (k.back || hit('Escape')) { m.mileView = null; return; }
  if (hit('KeyQ', 'KeyE', 'Tab')) V.ss = !V.ss;
  if (k.l) V.cur = Math.max(0, V.cur - 1); if (k.r) V.cur = Math.min(L.length - 1, V.cur + 1);
  if (k.u) V.cur = Math.max(0, V.cur - MILEV.cols); if (k.d) V.cur = Math.min(L.length - 1, V.cur + MILEV.cols);
  if (mouse.wheel) { V.scroll = Math.max(0, Math.min(Math.max(0, Math.ceil(L.length / MILEV.cols) - MILEV.rows), V.scroll + Math.sign(mouse.wheel))); mouse.wheel = 0; }
  if (V.cur < V.scroll * MILEV.cols) V.scroll = Math.floor(V.cur / MILEV.cols); if (V.cur >= (V.scroll + MILEV.rows) * MILEV.cols) V.scroll = Math.floor(V.cur / MILEV.cols) - MILEV.rows + 1;
  const x0 = (VW - (MILEV.cols * (MILEV.w + MILEV.gx) - MILEV.gx)) / 2;
  for (let i = 0; i < per; i++) { const j = V.scroll * MILEV.cols + i; if (j >= L.length) break; const x = x0 + (i % MILEV.cols) * (MILEV.w + MILEV.gx), y = MILEV.top + Math.floor(i / MILEV.cols) * (MILEV.h + MILEV.gy); if (clicked(x, y, MILEV.w, MILEV.h)) { if (V.cur === j) k.ok = true; V.cur = j; } }
  [false, true].forEach((ss, i) => { if (clicked(VW / 2 - 104 + i * 108, 30, 100, 16)) V.ss = ss; });
  mouse.click = false;
  if (!k.ok || !L[V.cur]) return;
  const cost = V.ss ? MILE.ss : MILE.s, tier = V.ss ? 7 : 6;
  if ((pr.miles || 0) < cost) { game.toast(`${V.ss ? 'SS' : 'S'} costs ${cost} miles (you have ${pr.miles || 0})`, '#ff8a8a'); return; }
  const c = makeCard(L[V.cur], tier); pr.miles -= cost;
  if (pr.cards.length < 200) pr.cards.push(c); else { pr.storage = pr.storage || { cards: [], gear: [] }; pr.storage.cards.push(c); }
  game.toast(`Mileage: ${cardName(c)} at rank ${RANKS[tier]} is yours${pr.cards.includes(c) ? '' : ', waiting in Storage at home'}`, '#d8b8ff'); game.save();
  m.mileView = null;
}
function drawMileView(game, m, now) {
  const pr = game.profile, V = m.mileView, L = mileList(pr), per = MILEV.cols * MILEV.rows, tier = V.ss ? 7 : 6, cost = V.ss ? MILE.ss : MILE.s;
  ctx.fillStyle = 'rgba(10,4,16,0.95)'; ctx.fillRect(0, 0, VW, VH);
  goldTitle(`MILEAGE · ${pr.miles || 0} MILES · PICK A CARD`, VW / 2, 14, 12, now);
  [['S', false, MILE.s], ['SS', true, MILE.ss]].forEach(([lab, ss, c], i) => { const on = V.ss === ss, x = VW / 2 - 104 + i * 108; ctx.fillStyle = on ? 'rgba(200,106,255,0.85)' : 'rgba(40,24,56,0.95)'; rrect(ctx, x, 30, 100, 16, 4); ctx.fill(); text(`RANK ${lab} · ${c} miles`, x + 50, 38.5, on ? '#ffffff' : (pr.miles || 0) >= c ? '#e6c8ff' : '#7a6a88', 7); });
  m.mileCache = m.mileCache || {};
  const x0 = (VW - (MILEV.cols * (MILEV.w + MILEV.gx) - MILEV.gx)) / 2;
  for (let i = 0; i < per; i++) {
    const j = V.scroll * MILEV.cols + i; if (j >= L.length) break; const sp = L[j], key = sp + ':' + tier;
    const c = m.mileCache[key] || (m.mileCache[key] = makeCard(sp, tier)), x = x0 + (i % MILEV.cols) * (MILEV.w + MILEV.gx), y = MILEV.top + Math.floor(i / MILEV.cols) * (MILEV.h + MILEV.gy);
    try { drawTFCard(c, x, y, MILEV.w, MILEV.h, now, { sel: j === V.cur }); } catch (e) {}
    if (j === V.cur) { ctx.strokeStyle = `rgba(255,216,96,${0.6 + 0.4 * Math.sin(now / 180)})`; ctx.lineWidth = 2; rrect(ctx, x - 2, y - 2, MILEV.w + 4, MILEV.h + 4, 4); ctx.stroke(); }
  }
  const sel = L[V.cur]; if (sel) text(`${SPECIES[sel].name} at rank ${RANKS[tier]} for ${cost} miles`, VW / 2, VH - 30, (pr.miles || 0) >= cost ? '#ffe9a8' : '#ff9a8a', 8);
  text('Arrows choose · Q / E: S or SS · Enter: take it · Esc: back · one of each kind of card you hold', VW / 2, VH - 14, '#c8b8e8', 7);
}

;
// ==== js/travelpoints.js ====
'use strict';
// TRAVEL POINTS AND GODDESS SHRINES, EVERY FIVE AREAS (2026-11-13, the user's list: "add travel points in the stop at 5" and
// "every 5 something… spring goddess, buy 1 of a kind weapon from various anime"; "every 5 areas", "original, anime-style").
//   TRAVEL POINT  a waystone in the 5th and 10th area of every zone (counted from the town outward, as the journey map shows
//                 them; the safe point at the far end is about the 15th). Touch one to keep it. Enter at any lit waystone opens
//                 TRAVEL, which now lists them under their zone.
//   GODDESS       beside each travel point a crystal shrine of a goddess of the seasons. She has one weapon nobody else has, made
//                 for your class: an original anime-style name, a little stronger than the zone's best, with its bonus powers.
//                 One of each, ever; she asks gold for it.
//   JOURNEY MAP   darker behind the lanes; area names at 7 px; the next story goal shows a gold ★ NEXT; travel points (◆) and the
//                 goddess (✿) show on their areas, lit once found; and in a town the map says where you are.
const TP = { at: [4, 9], touch: 24, col: '#8fe8ff' };
const GODDESSES = [
  ['Haru', 'Goddess of Spring', 'Sakura Dawn'], ['Natsu', 'Goddess of Summer', 'Hoshikaze Starwind'],
  ['Aki', 'Goddess of Autumn', 'Kurenai Crimson'], ['Fuyu', 'Goddess of Winter', 'Yukihime Frostpetal'],
  ['Tsuki', 'Goddess of the Moon', 'Tsukuyomi Moonlight'], ['Hana', 'Goddess of Blossoms', 'Hanabira Petalstorm'],
  ['Sora', 'Goddess of the Sky', 'Sora Skywing'], ['Kaminari', 'Goddess of Thunder', 'Raijin Thunderspark'],
  ['Hikari', 'Goddess of Light', 'Taiyo Sunforge'], ['Kage', 'Goddess of Shadow', 'Shiranui Phantomflame'],
  ['Umi', 'Goddess of the Sea', 'Watatsumi Tidecaller'], ['Hoshi', 'Goddess of the Stars', 'Amaterasu Dawnstar'],
];
// the area a stop stands in: the first stop is the zone's goddess town wherever it lies (worldgen.js keeps it off an outpost town's side), else by count
const stopArea = (z, k) => { const L = zoneAreas(z); return (k === TP.at[0] && typeof isGoddessTown === 'function' && L.find(isGoddessTown)) || L[k]; };
function midStones(w) {
  if (w.midStones) return w.midStones;
  const out = [];
  ZONES.forEach((Z, z) => {
    const L = zoneAreas(z);
    TP.at.forEach((k, j) => {
      const R = stopArea(z, k); if (!R) return;
      const r = rng(WORLD_SEED * 11 + z * 173 + k * 29); let at = null;
      const GT = (WG_MAPS[R.map] || {}).goddessTown;   // (a goddess town: the waystone and the goddess stand on its plaza, worldgen.js)
      if (GT) at = findOpen(w, (R.ox + GT.w[0]) * T + 8, (R.oy + GT.w[1]) * T + 8);
      for (let i = 0; i < 400 && !at; i++) {
        const x = (R.ox + R.w * 0.3 + r() * R.w * 0.4) * T, y = (R.oy + 4 + r() * Math.max(2, R.h - 8)) * T;
        if (mapReach(w.map, x, y) && !w.blocked(x, y) && !mapSolidAt(w.map, x, y - 12) && !mapSolidAt(w.map, x + 14, y) && !mapSolidAt(w.map, x - 14, y)
          && mapReach(w.map, x + 60, y) && !w.blocked(x + 60, y) && !mapSolidAt(w.map, x + 60, y - 12)) at = { x, y };
      }
      if (!at) at = findOpen(w, (R.ox + R.w / 2) * T, (R.oy + R.h / 2) * T);
      const g = GT ? findOpen(w, (R.ox + GT.g[0]) * T + 8, (R.oy + GT.g[1]) * T + 8) : findOpen(w, at.x + 60, at.y), gi = (z * TP.at.length + j) % GODDESSES.length;
      out.push({ z, k, key: `${z}_${k}`, x: at.x, y: at.y, gx: g.x, gy: g.y, R, gi });
    });
  });
  return (w.midStones = out);
}
const tpNear = (w, S, d = 26) => w.player && Math.hypot(w.player.x - S.x, w.player.y - S.y) < d;
const tpGoddessNear = (w, S) => w.player && Math.hypot(w.player.x - S.gx, w.player.y - S.gy) < 28;
function tpTick(game, w) {
  if (!w.overworld || w.interior) return;
  const pr = game.profile, p = w.player; pr.travelPts = pr.travelPts || {};
  for (const S of midStones(w)) {
    if (Math.abs(S.x - p.x) > 400 || pr.travelPts[S.key] || !tpNear(w, S, TP.touch)) continue;
    pr.travelPts[S.key] = true; game.save();
    w.rings.push({ x: S.x, y: S.y, r: 50, t: 0, col: TP.col }, { x: S.x, y: S.y, r: 30, t: -120, col: '#ffffff' });
    game.toast(`TRAVEL POINT found: ${ZONES[S.z].name} · area ${S.k + 1} — travel here from any waystone`, TP.col);
  }
}
// the goddess's one weapon, made the first time you visit her (for the class you play then) and kept
function goddessWeapon(pr, S) {
  pr.goddess = pr.goddess || {};
  let e = pr.goddess[S.key];
  if (!e) {
    const Z = ZONES[S.z], tier = Math.min(9, Z.ranks[1] + (S.k >= 9 ? 1 : 0)), g = makeGear('weapon', tier, pr.cls);
    g.stats.atk = Math.round(g.stats.atk * 1.3); g.name = `${GODDESSES[S.gi][2]} ${CLASSES[pr.cls].weapon}`; g.unique = true; g.goddess = S.key;
    e = pr.goddess[S.key] = { g, sold: false, price: Math.round(gearPrice(g) * 3) };
  }
  return e;
}
function goddessMenu(key) { return { type: 'goddess', key, cur: 0, scroll: 0 }; }
function goddessStone(game, m) { const w = game.world; return w && w.overworld && midStones(w).find(S => S.key === m.key); }
function goddessRows(game, m) {
  const pr = game.profile, S = goddessStone(game, m); if (!S) return [];
  const e = goddessWeapon(pr, S), g = e.g;
  if (e.sold) return [{ icon: g.icon, name: g.name, sub: 'It is yours — there is no other like it', right: 'SOLD', rightCol: '#8fffd0', dim: true, locked: 'She has only the one, and you carry it' }];
  return [{ icon: g.icon, name: g.name, sub: `RANK ${RANKS[g.tier]} · ${gearLines(g).slice(0, 3).join(' · ')}`, right: `${fmtG(e.price)}`, rightCol: (pr.gold || 0) >= e.price ? '#ffd23f' : '#8a6a4a', col: rankColor(g.tier) }];
}
function updateGoddess(game, m) {
  const rows = goddessRows(game, m), nav = panelNav(m, rows.length, 0);
  if (nav.back || !rows.length) { game.closeMenu(); return; }
  if (!nav.ok) return;
  const r = rows[m.cur]; if (r.locked) { game.toast(r.locked, '#c9c1a8'); return; }
  const pr = game.profile, S = goddessStone(game, m), e = goddessWeapon(pr, S);
  if ((pr.gold || 0) < e.price) { game.toast(`Not enough gold (${fmtG(e.price)})`, '#ff8a8a'); return; }
  pr.gold -= e.price; e.sold = true; pr.gear.push({ ...e.g });
  const w = game.world; w.rings.push({ x: S.gx, y: S.gy, r: 40, t: 0, col: '#ffc8e8' }, { x: S.gx, y: S.gy, r: 24, t: -120, col: '#ffffff' });
  game.toast(`${GODDESSES[S.gi][0]} gives you the ${e.g.name} — find it in your bag (Tab)`, '#ffc8e8'); game.save();
}
function drawGoddess(game, m, now) {
  const S = goddessStone(game, m), G = S ? GODDESSES[S.gi] : ['', '', ''];
  panelMenu(m, { title: `${G[0].toUpperCase()} · ${G[1].toUpperCase()}`, rows: goddessRows(game, m), info: '"I keep one weapon, and only one. Take it, if your heart is set on the road ahead."', keys: 'Enter: buy · Esc: close' }, now);
}
{
  const st = safeTick;
  safeTick = (game, w, dt) => { const r = st(game, w, dt); try { tpTick(game, w); } catch (e) {} return r; };
  const ds = drawSafePoints;
  drawSafePoints = (w, now, items) => {
    const r = ds(w, now, items);
    if (!w.overworld || w.interior) return r;
    const pr = window.GAME && GAME.profile, got = (pr && pr.travelPts) || {}, p = w.player;
    for (const S of midStones(w)) {
      if (Math.abs(S.x - p.x) > 460 || Math.abs(S.y - p.y) > 320) continue;
      const lit = !!got[S.key], G = GODDESSES[S.gi];
      items.push({ y: S.y, draw: () => {
        drawWaystone(S.x, S.y, TP.col, lit, now, 'TRAVEL POINT', lit ? `${ZONES[S.z].name} · area ${S.k + 1}` : 'touch it to unlock');
        if (lit && tpNear(w, S)) text('Enter: Travel', S.x, S.y + 12, '#ffe9a8', 7);
      } });
      if (typeof goddessDrawItems === 'function') { goddessDrawItems(w, S, now, items); continue; }   // (the goddess herself, in her garden: goddess.js)
      items.push({ y: S.gy, draw: () => {
        drawWaystone(S.gx, S.gy, '#ffb8e0', true, now, 'SHRINE', `${G[0]} · ${G[1]}`);
        if (tpGoddessNear(w, S)) text('Enter: the goddess', S.gx, S.gy + 12, '#ffe9a8', 7);
      } });
    }
    return r;
  };
  // Enter at a lit travel point or by a goddess (main.js calls this in the Wilds: homeInteract only runs in safe places, so until
  // 2026-11-15 Enter did nothing there, the user: "enter doesnt work")
  window.tpInteract = (game, w) => {
    if (!w || !w.overworld || w.interior || !w.player) return false;
    const pr = game.profile, got = pr.travelPts || {};
    for (const S of midStones(w)) {
      if (Math.abs(S.x - w.player.x) > 80) continue;
      if (got[S.key] && tpNear(w, S)) { game.openMenu(travelMenu()); return true; }
      if (tpGoddessNear(w, S)) { game.openMenu(goddessMenu(S.key)); return true; }
    }
    return false;
  };
  const hi = homeInteract;
  homeInteract = (game, w) => tpInteract(game, w) || hi(game, w);
  // TRAVEL: each zone's travel points under its safe point
  const tr = travelRows;
  travelRows = game => {
    const rows = tr(game), pr = game.profile, got = pr.travelPts || {}, out = [];
    const w = game.world && game.world.overworld ? game.world : game.outside;
    const stones = w ? midStones(w) : [];
    for (const r of rows) {
      out.push(r);
      const z = r.dest && r.dest.z != null ? r.dest.z : r.locked && ZONES.findIndex(Z => r.name === Z.name);
      if (z == null || z < 0 || z === false) continue;
      for (const S of stones.filter(S => S.z === z)) out.push(got[S.key]
        ? { icon: ITEM2_BASE + 940, name: `${ZONES[z].name} · Travel Point ${S.k + 1}`, sub: `area ${S.k + 1} · ${GODDESSES[S.gi][0]}'s shrine stands beside it`, right: 'GO', rightCol: TP.col, dest: { mid: S.key } }
        : { icon: ITEM2_BASE + 1042, name: `${ZONES[z].name} · area ${S.k + 1}`, sub: 'Touch the travel point in that area to unlock it', right: '—', rightCol: '#7a7468', dim: true, locked: `Not found yet — walk to area ${S.k + 1} of the ${ZONES[z].name}` });
    }
    return out;
  };
  const tt = travelTo;
  travelTo = (game, dest) => {
    if (!dest || dest.mid == null) return tt(game, dest);
    game.goTown('home');
    const w = game.world, p = w.player, S = midStones(w).find(q => q.key === dest.mid); if (!S) return;
    p.x = S.x; p.y = S.y + 14; p.vx = p.vy = 0;
    for (const a of w.actors) if (a.ally && a.owner === p) { a.x = p.x + rand(-20, 20); a.y = p.y + 10; }
    w.region = regionIndexAt(p.x); w.name = regionName(w.region);
    w.rings.push({ x: p.x, y: p.y, r: 34, t: 0, col: TP.col }, { x: p.x, y: p.y, r: 20, t: -120, col: '#ffffff' });
    game.toast(`Travelled to the ${ZONES[S.z].name} · area ${S.k + 1}`, TP.col);
  };
}
// ---- the journey map's markers (travel points, shrines, the next story goal) are drawn by drawJourneyMenu in journey.js since the map became a parchment chart (2026-11-20)

;
// ==== js/goddess.js ====
'use strict';
// THE GODDESS MERCHANT AND HER SANCTUARY (2026-11-15, the user: "lets work on the middle zone aka zone 5 goddess merchant"; chose
// all four: a real goddess figure, a sanctuary area, a proper shop screen, more to buy; and Seraphine's sprite tinted per goddess).
// At each goddess stop (areas 5 and 10 of every zone, travelpoints.js):
//   FIGURE     Seraphine (villager sprite z081, the winged lady in white and gold) stands where the crystal shrine was, recoloured to
//              her goddess (Haru pink, Natsu gold, Aki crimson, Fuyu ice…; Hikari keeps her own white and gold), in a soft glow, a
//              ring of flowers round her feet.
//   SANCTUARY  her whole area is a calm stop: no monster appears there, and one that wanders in turns back at its edge (one placed
//              there by anything else, an area's mini boss, fades away); near her you mend slowly (SANCT.heal of HP and MP a second).
//              Walking in says so once.
//   SHOP       her own screen: her portrait and a word from her on the left; on the right HER WEAPON (shown big, with what it adds
//              or takes against the weapon you carry) and TODAY'S GIFTS: three things that change every day — a blessing that lasts
//              for good (a little of one stat, pr.perm, the same store as the travellers' blessings), a card of the zone's best
//              rank, and potions or summon coins. Each gift once a day.
const GODDESS_ART = 'z081';
const GODDESS_HUE = [0.95, 0.13, 0.02, 0.55, 0.72, 0.88, 0.58, 0.16, null, 0.78, 0.5, 0.66];   // (by GODDESSES index; null: her own colours)
const GODDESS_BLESS = [['hp', 12, 'max HP'], ['atk', 1, 'attack'], ['crit', 0.5, '% critical'], ['def', 1, 'defence'], ['mp', 10, 'max MP'], ['hp', 12, 'max HP'],
  ['spd', 1, 'speed'], ['atk', 1, 'attack'], ['def', 1, 'defence'], ['crit', 0.5, '% critical'], ['mp', 10, 'max MP'], ['atk', 1, 'attack']];
const GODDESS_LINES = ['Rest here a while. Nothing hunts in my garden.', 'The road is long, little hunter. Sit, and let the wind mend you.',
  'I keep one weapon, and only one. Take it, if your heart is set on the road ahead.', 'Come back tomorrow: I always have a small gift put by.',
  'Even monsters are tired, sometimes. They leave my garden be.'];
const SANCT = { heal: 0.03, r: 72, flowers: 9 };
// ---- her picture, recoloured per goddess (built once each, from the villager sprite's own sheet)
const GODDESS_BANKS = {};
function goddessBank(gi) {
  if (GODDESS_BANKS[gi]) return GODDESS_BANKS[gi];
  const B = D.npcs[GODDESS_ART]; if (!B) return null;
  const im = img(B.imgs ? B.imgs[0] : B.img); if (!im || !im.complete || !im.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const hue = GODDESS_HUE[gi % GODDESS_HUE.length];
  if (hue != null) {
    const d = g.getImageData(0, 0, c.width, c.height), px = d.data;
    for (let i = 0; i < px.length; i += 4) {
      if (!px[i + 3]) continue;
      const [h, s, l] = rgb2hsl(px[i], px[i + 1], px[i + 2]);
      if (s <= 0.3 || (h > 7 && h < 40 && l > 0.55)) continue;   // (whites, greys and skin stay)
      const [r, gg, b] = hsl2rgb(hue * 360, Math.min(1, s * 1.05), l); px[i] = r; px[i + 1] = gg; px[i + 2] = b;
    }
    g.putImageData(d, 0, 0);
  }
  return (GODDESS_BANKS[gi] = { canvas: c, frames: B.frames, anims: B.anims });
}
function drawGoddessSprite(gi, x, y, scale, now, dir = 2) {
  const B = goddessBank(gi); if (!B) return false;
  const seq = (B.anims.idle && (B.anims.idle[dir] || B.anims.idle.find(s => s && s.length))) || [], e = seqFrame(seq, now, true); if (!e) return false;
  const r = B.frames[e[0]]; if (!r) return false;
  ctx.drawImage(B.canvas, r[0], r[1], r[2], r[3], Math.round(x + (r[4] + (e[2] || 0)) * scale), Math.round(y + (r[5] + (e[3] || 0)) * scale), r[2] * scale, r[3] * scale);
  return true;
}
// ---- the garden: flowers on open ground round her (worked out once per stop)
function goddessGarden(w, S) {
  if (S.garden) return S.garden;
  const r = rng(WORLD_SEED * 5 + S.z * 97 + S.k * 13), out = [];
  for (let i = 0; i < SANCT.flowers * 4 && out.length < SANCT.flowers; i++) {
    const a = (out.length / SANCT.flowers) * Math.PI * 2 + r() * 0.5, d = 26 + r() * 18, x = S.gx + Math.cos(a) * d, y = S.gy + Math.sin(a) * d * 0.6;
    if (!mapReach(w.map, x, y) || w.blocked(x, y) || Math.hypot(x - S.x, y - S.y) < 24) continue;
    out.push({ x: Math.round(x), y: Math.round(y), fi: Math.floor(r() * 3) });
  }
  return (S.garden = out);
}
function goddessDrawItems(w, S, now, items) {
  const G = GODDESSES[S.gi], p = w.player, oimg = img(D.objects.img);
  for (const f of goddessGarden(w, S)) items.push({ y: f.y, draw: () => { const rec = objRec('066', f.fi); if (rec && oimg) ctx.drawImage(oimg, rec[0], rec[1], rec[2], rec[3], f.x + rec[4], f.y + rec[5], rec[2], rec[3]); } });
  items.push({ y: S.gy, draw: () => {
    const hueCol = GODDESS_HUE[S.gi] == null ? '255,236,170' : (() => { const [r, g, b] = hsl2rgb(GODDESS_HUE[S.gi] * 360, 0.8, 0.82).map(Math.round); return `${r},${g},${b}`; })();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gl = ctx.createRadialGradient(S.gx, S.gy - 14, 2, S.gx, S.gy - 14, 34); gl.addColorStop(0, `rgba(${hueCol},${0.32 + 0.06 * Math.sin(now / 700)})`); gl.addColorStop(1, `rgba(${hueCol},0)`);
    ctx.fillStyle = gl; ctx.fillRect(S.gx - 36, S.gy - 50, 72, 72); ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(S.gx, S.gy + 1, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
    if (!drawGoddessSprite(S.gi, S.gx, S.gy + Math.sin(now / 800) * 1.2 - 1, 1, now)) drawWaystone(S.gx, S.gy, '#ffb8e0', true, now, 'SHRINE', '');
    worldTag([[G[0], '#ffffff', 7.5], [G[1], `rgb(${hueCol})`, 7]], S.gx, S.gy - 46);   // (7 px and up: readable)
    if (tpGoddessNear(w, S)) text('Enter: talk to her', S.gx, S.gy + 12, '#ffe9a8', 7);
  } });
}
// ---- the sanctuary
let SANCT_KEYS = null, SANCT_SEED = null;
function sanctuaryKeys() {
  if (SANCT_KEYS && SANCT_SEED === WORLD_SEED) return SANCT_KEYS;   // (a new world has new areas)
  SANCT_SEED = WORLD_SEED; SANCT_KEYS = new Map(); ZONES.forEach((Z, z) => TP.at.forEach((k, j) => { const R = stopArea(z, k); if (R) SANCT_KEYS.set(R.key, { R, gi: (z * TP.at.length + j) % GODDESSES.length }); }));
  return SANCT_KEYS;
}
// the sanctuary at (x, y), if any: her own area only, not the side areas above and below it
// (a goddess town, worldgen.js, is safe from top to bottom: its side areas above and below too, 2026-11-19)
const sanctAt = (x, y) => { const R = REGIONS[regionIndexAt(x)], s = R && sanctuaryKeys().get(R.key); return s && ((typeof isGoddessTown === 'function' && isGoddessTown(R)) || (y >= R.oy * T && y < (R.oy + R.h) * T)) ? s : null; };
function sanctTick(game, w, dt) {
  if (!w.overworld || w.interior) return;
  const p = w.player, here = sanctAt(p.x, p.y);
  if (here && w.sanctIn !== here.R.key) { const G = GODDESSES[here.gi]; game.toast(`${G[0]}'s Sanctuary — no monster crosses here. Rest a while.`, '#ffc8e8'); }
  w.sanctIn = here ? here.R.key : null;
  for (const m of w.actors) {
    if (m.kind !== 'monster' || m.dead || m.ally || m.pet || m.remove) continue;
    const s = Math.abs(m.x - p.x) < 900 && sanctAt(m.x, m.y); if (!s) continue;
    // (2026-11-19, the user: "enemies still spawn in zone 5 and attack": a monster inside used to fade for 0.6 s, still attacking, and one at
    // the edge was only nudged back, slower than it chased. Now monsters can't step in at all (goddesstown.js), and one found inside by any
    // other way goes at once, with a puff.)
    m.remove = true; m.dead = true; if (w.rings) w.rings.push({ x: m.x, y: m.y - 8, r: 18, t: 0, col: '#ffc8e8' });
  }
  for (const S of midStones(w)) {   // near her, you mend
    if (Math.abs(S.gx - p.x) > SANCT.r || Math.hypot(S.gx - p.x, S.gy - p.y) > SANCT.r || p.dead) continue;
    p.hp = Math.min(p.maxHp, p.hp + p.maxHp * SANCT.heal * dt / 1000); if (p.maxMp) p.mp = Math.min(p.maxMp, p.mp + p.maxMp * SANCT.heal * dt / 1000);
  }
}
// ---- her gifts of the day
function goddessGifts(pr, S) {
  const day = dayNo(), r = rng(day * 31 + S.z * 977 + S.k * 61 + 7), Z = ZONES[S.z], G = GODDESSES[S.gi], [stat, amt, label] = GODDESS_BLESS[S.gi % GODDESS_BLESS.length];
  const mobs = (Z.mobs || []).filter(id => SPECIES[id] && D.monsters[id]), sp = mobs[Math.floor(r() * mobs.length)], tier = Math.min(9, Z.ranks[1]);
  const out = [{ kind: 'bless', stat, amt, name: `Blessing of ${G[0]}`, desc: `+${amt}${label.startsWith('%') ? '' : ' '}${label}, for good`, price: 3000 * (S.z + 1) }];
  if (sp) out.push({ kind: 'card', sp, tier, name: `${SPECIES[sp].name} card`, desc: `a rank ${RANKS[tier]} card from these lands`, price: Math.round(150 * (tier + 1) ** 2) });
  const pot = typeof potionIdx === 'function' ? potionIdx(26) ?? potionIdx(11) : null;
  if (r() < 0.6 && pot != null) out.push({ kind: 'goods', idx: pot, n: 3, name: `${(Z2_ITEM[pot] || {}).name || 'Potion'} ×3`, desc: 'from her own garden', price: 3 * ((POTION_PRICE && POTION_PRICE[26]) || 40) });
  else out.push({ kind: 'coins', n: 2, name: 'Summon Coins ×2', desc: 'for the Summoning Shrine', price: 2500 });
  pr.goddessDay = pr.goddessDay && pr.goddessDay.day === day ? pr.goddessDay : { day, got: {} };
  const got = pr.goddessDay.got[S.key] || [];
  return out.map((g, i) => ({ ...g, i, bought: got.includes(i) }));
}
function goddessBuyGift(game, S, g) {
  const pr = game.profile;
  if (g.bought) { game.toast('Already yours today — she will have another tomorrow', '#c9c1a8'); return; }
  if ((pr.gold || 0) < g.price) { game.toast(`Not enough gold (${fmtG(g.price)})`, '#ff8a8a'); return; }
  pr.gold -= g.price;
  if (g.kind === 'bless') { pr.perm = pr.perm || {}; pr.perm[g.stat] = Math.round(((pr.perm[g.stat] || 0) + g.amt) * 10) / 10; game.refreshPlayer && game.refreshPlayer(); }
  else if (g.kind === 'card') { const c = makeCard(g.sp, g.tier); if (pr.cards.length < 200) pr.cards.push(c); else { pr.storage = pr.storage || { cards: [], gear: [] }; pr.storage.cards.push(c); } }
  else if (g.kind === 'goods') { pr.goods = pr.goods || {}; pr.goods[g.idx] = (pr.goods[g.idx] || 0) + g.n; }
  else if (g.kind === 'coins') pr.coins = (pr.coins || 0) + g.n;
  const got = pr.goddessDay.got[S.key] = pr.goddessDay.got[S.key] || []; got.push(g.i);
  const w = game.world; if (w) w.rings.push({ x: S.gx, y: S.gy - 10, r: 30, t: 0, col: '#ffc8e8' });
  game.toast(`${GODDESSES[S.gi][0]}: "${g.kind === 'bless' ? 'Carry this always.' : 'Use it well.'}" — ${g.name}`, '#ffc8e8'); game.save();
}
updateGoddess = (game, m) => {
  const S = goddessStone(game, m); if (!S) { game.closeMenu(); return; }
  const pr = game.profile, k = navInput(), gifts = goddessGifts(pr, S); m.tab = m.tab || 0; m.cur = m.cur || 0;
  if (k.back) { game.closeMenu(); return; }
  if (hit('KeyE', 'Tab') || k.r) { m.tab = (m.tab + 1) % GD.tabs.length; m.cur = 0; }
  else if (hit('KeyQ') || k.l) { m.tab = (m.tab + GD.tabs.length - 1) % GD.tabs.length; m.cur = 0; }
  GD.tabs.forEach((_, i) => { const B = gdTab(i); if (clicked(B.x, B.y, B.w, B.h)) { m.tab = i; m.cur = 0; } });
  if (m.tab === 2) { updateFoodCardsTab(game, m, k); return; }   // (FOOD CARDS, foodcards.js; THE AEGIS tab was scrapped 2026-11-20)
  if (m.tab === 1) {
    if (k.u) m.cur = (m.cur + gifts.length - 1) % gifts.length; if (k.d) m.cur = (m.cur + 1) % gifts.length;
    gifts.forEach((_, i) => { const B = gdRow(i); if (clicked(B.x, B.y, B.w, B.h)) { if (m.cur === i) k.ok = true; m.cur = i; } });
    if (k.ok) goddessBuyGift(game, S, gifts[m.cur]);
    return;
  }
  const B = gdBuy(), e = goddessWeapon(pr, S);
  if (!(k.ok || clicked(B.x, B.y, B.w, B.h))) return;
  if (e.sold) { game.toast('She has only the one, and you carry it', '#c9c1a8'); return; }
  if ((pr.gold || 0) < e.price) { game.toast(`Not enough gold (${fmtG(e.price)})`, '#ff8a8a'); return; }
  pr.gold -= e.price; e.sold = true; pr.gear.push({ ...e.g });
  const w = game.world; if (w) w.rings.push({ x: S.gx, y: S.gy, r: 40, t: 0, col: '#ffc8e8' }, { x: S.gx, y: S.gy, r: 24, t: -120, col: '#ffffff' });
  game.toast(`${GODDESSES[S.gi][0]} gives you the ${e.g.name} — find it in your bag (Tab)`, '#ffc8e8'); game.save();
};
// ---- her screen (2026-11-19, the user: "the goddess store layout looks bad and flat"): a little shrine. A gold frame on a backdrop
// washed in her colour with petals drifting down; on the left an arched alcove of light, slow rays, her on a gold pedestal, her
// words on a scroll; on the right ribbon tabs, her weapon on a velvet cushion with chips for what it gives and what it changes,
// and her gifts as cards with round medallions and price tags.
const GD = { x: 30, y: 18, w: 580, h: 318, tabs: ['HER WEAPON', "TODAY'S GIFTS", 'FOOD CARDS'], L: 200 };
const gdX0 = () => GD.x + GD.L + 22, gdW = () => GD.w - GD.L - 36;
const gdTab = i => ({ x: gdX0() + i * (gdW() / GD.tabs.length + 2), y: GD.y + 16, w: gdW() / GD.tabs.length - 2, h: 20 });
const gdRow = i => ({ x: gdX0(), y: GD.y + 48 + i * 68, w: gdW(), h: 60 });
const gdBuy = () => ({ x: GD.x + GD.w - 124, y: GD.y + GD.h - 40, w: 104, h: 24, label: 'BUY', primary: true, col: '#ffd860' });
function gdHue(gi) { const hue = GODDESS_HUE[gi]; return hue == null ? [255, 236, 170] : hsl2rgb(hue * 360, 0.8, 0.8).map(Math.round); }
function gdPill(x, y, w, h, fill, edge) { ctx.fillStyle = fill; rrect(ctx, x, y, w, h, h / 2); ctx.fill(); if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, h / 2 - 0.5); ctx.stroke(); } }
function gdCoin(x, y, r) { const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r); g.addColorStop(0, '#fff3b0'); g.addColorStop(0.6, '#ffc21f'); g.addColorStop(1, '#a86a08'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#6a4006'; ctx.lineWidth = 0.8; ctx.stroke(); }
function gdPrice(xr, cy, price, can) {   // a price tag, right-aligned at xr: a coin and the gold
  const s = fmtG(price), w = textW(s, 8.5) + 26;
  gdPill(xr - w, cy - 9, w, 18, can ? 'rgba(60,36,8,0.92)' : 'rgba(40,30,24,0.9)', can ? 'rgba(255,210,63,0.75)' : 'rgba(150,120,90,0.5)');
  gdCoin(xr - w + 10, cy, 5); text(s, xr - 8, cy + 0.5, can ? '#ffe27a' : '#a08a6a', 8.5, 'right');
}
function gdArch(x, y, w, h) { ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2); ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath(); }
drawGoddess = (game, m, now) => {
  const S = goddessStone(game, m); if (!S) return;
  const pr = game.profile, G = GODDESSES[S.gi], F = GD, [hr, hg, hb] = gdHue(S.gi), hc = `${hr},${hg},${hb}`, tab = m.tab || 0;
  ctx.fillStyle = 'rgba(6,4,3,0.74)'; ctx.fillRect(0, 0, VW, VH);
  // the window: her colour washed down a deep cocoa, a soft vignette, petals drifting through, the gold frame
  const bgG = ctx.createLinearGradient(0, F.y, 0, F.y + F.h); bgG.addColorStop(0, `rgba(${Math.round(hr * 0.22)},${Math.round(hg * 0.16)},${Math.round(hb * 0.2)},1)`); bgG.addColorStop(0.55, '#21150e'); bgG.addColorStop(1, '#160e09');
  kFrame(F.x, F.y, F.w, F.h, { fill: '#1c120c' });
  ctx.save(); ctx.beginPath(); ctx.rect(F.x + 6, F.y + 6, F.w - 12, F.h - 12); ctx.clip();
  ctx.fillStyle = bgG; ctx.fillRect(F.x + 6, F.y + 6, F.w - 12, F.h - 12);
  const vg = ctx.createRadialGradient(F.x + F.w / 2, F.y + F.h / 2, F.h * 0.3, F.x + F.w / 2, F.y + F.h / 2, F.w * 0.62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)'); ctx.fillStyle = vg; ctx.fillRect(F.x, F.y, F.w, F.h);
  for (let k = 0; k < 16; k++) {   // petals: slow, few, faint
    const sp = 0.012 + (k % 4) * 0.004, px = F.x + ((k * 137 + now * sp * 0.6 + Math.sin(now / 1400 + k) * 18) % F.w + F.w) % F.w, py = F.y + ((k * 71 + now * sp) % F.h);
    ctx.save(); ctx.translate(px, py); ctx.rotate(now / 900 + k); ctx.globalAlpha = 0.28 + 0.12 * Math.sin(now / 700 + k); ctx.fillStyle = `rgb(${hc})`; ctx.beginPath(); ctx.ellipse(0, 0, 2.6, 1.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  // LEFT: the alcove
  const ax = F.x + 18, ay = F.y + 50, aw = F.L - 16, ah = 178, cx = ax + aw / 2;
  ctx.save(); gdArch(ax, ay, aw, ah); ctx.clip();
  const al = ctx.createLinearGradient(0, ay, 0, ay + ah); al.addColorStop(0, `rgba(${hc},0.30)`); al.addColorStop(1, 'rgba(20,12,8,0.6)'); ctx.fillStyle = al; ctx.fillRect(ax, ay, aw, ah);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 10; i++) {   // slow rays from behind her
    const a = now / 9000 + i * Math.PI / 5, ox = cx, oy = ay + 86;
    ctx.fillStyle = `rgba(${hc},0.07)`; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.arc(ox, oy, 150, a, a + 0.16); ctx.closePath(); ctx.fill();
  }
  const halo = ctx.createRadialGradient(cx, ay + 82, 4, cx, ay + 82, 70); halo.addColorStop(0, `rgba(${hc},0.55)`); halo.addColorStop(1, `rgba(${hc},0)`); ctx.fillStyle = halo; ctx.fillRect(ax, ay, aw, ah);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,224,138,0.75)'; ctx.lineWidth = 1.4; gdArch(ax + 0.5, ay + 0.5, aw - 1, ah - 1); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,224,138,0.25)'; ctx.lineWidth = 1; gdArch(ax + 4, ay + 4, aw - 8, ah - 8); ctx.stroke();
  const py0 = ay + ah - 30;
  // (no pedestal and no glow disc under her: the user had both taken away, 2026-11-19; she stands in the alcove's light)
  ctx.imageSmoothingEnabled = false; drawGoddessSprite(S.gi, cx, py0 + 6 + Math.sin(now / 900) * 1.5, 3, now);
  // her name and title above the alcove, her gold below the tabs' row
  goldTitle(G[0].toUpperCase(), cx, F.y + 22, 14, now); text(G[1], cx, F.y + 38, `rgb(${hc})`, 8);
  // her words on a scroll
  const qy = ay + ah + 8, qh = F.y + F.h - 16 - qy;
  const sg = ctx.createLinearGradient(0, qy, 0, qy + qh); sg.addColorStop(0, '#f3e2bd'); sg.addColorStop(1, '#d9c193'); ctx.fillStyle = sg; rrect(ctx, ax - 4, qy, aw + 8, qh, 5); ctx.fill();
  ctx.fillStyle = '#a8803e'; for (const sx of [ax - 7, ax + aw + 1]) { rrect(ctx, sx, qy - 2, 6, qh + 4, 3); ctx.fill(); }
  const line = GODDESS_LINES[(S.gi + Math.floor(now / 9000)) % GODDESS_LINES.length], ql = wrap(`"${line}"`, aw - 12, 9).slice(0, 4);
  // (ink on paper: outlined in the paper's own colour, not the usual dark edge, which smudged the letters)
  ql.forEach((s, i) => drawPix(pixText(s, fontPx(9), 700, shadeOf('#2e1604'), 'rgba(246,232,200,0.95)'), cx, qy + qh / 2 - (ql.length - 1) * 6.5 + i * 13, 'center'));   // (9 px, near-black ink: the user found 7.5 hard to read)
  // RIGHT: ribbon tabs, the gold you have
  const x0 = gdX0(), W = gdW();
  GD.tabs.forEach((t, i) => { const B = gdTab(i), on = tab === i, tg = ctx.createLinearGradient(0, B.y, 0, B.y + B.h);
    tg.addColorStop(0, on ? '#ffd860' : '#4a3220'); tg.addColorStop(1, on ? '#b8740f' : '#2e1e12'); ctx.fillStyle = tg; rrect(ctx, B.x, B.y, B.w, B.h, 5); ctx.fill();
    ctx.strokeStyle = on ? '#fff0b8' : 'rgba(201,168,90,0.55)'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 5); ctx.stroke();
    if (on) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,236,170,${0.10 + 0.06 * Math.sin(now / 500)})`; rrect(ctx, B.x, B.y, B.w, B.h, 5); ctx.fill(); ctx.restore(); }
    text(t, B.x + B.w / 2, B.y + B.h / 2 + 0.5, on ? '#ffffff' : '#ffe9a8', 8.5); });
  if (tab !== 2) { const s = fmtG(pr.gold || 0), w = textW(s, 8) + 26; gdPill(F.x + F.w - 16 - w, F.y + F.h - 72, w, 16, 'rgba(0,0,0,0.35)', 'rgba(255,210,63,0.4)'); gdCoin(F.x + F.w - 16 - w + 9, F.y + F.h - 64, 4.5); text(s, F.x + F.w - 24, F.y + F.h - 63.5, '#ffd23f', 8, 'right'); text('your gold', F.x + F.w - 22 - w, F.y + F.h - 63.5, '#a8987a', 7, 'right'); }
  if (tab === 0) {
    const e = goddessWeapon(pr, S), g = e.g, y0 = F.y + 46, stats = gearLines(g).filter(q => !q.startsWith('✧')), rc = rankColor(g.tier, now);
    // the display: a velvet cushion in her colour, light turning behind the weapon
    const dw = 104, dh = 112, dx = x0, dy = y0;
    const vel = ctx.createLinearGradient(0, dy, 0, dy + dh); vel.addColorStop(0, `rgba(${Math.round(hr * 0.45)},${Math.round(hg * 0.3)},${Math.round(hb * 0.4)},1)`); vel.addColorStop(1, '#1a0f0a');
    ctx.fillStyle = vel; rrect(ctx, dx, dy, dw, dh, 8); ctx.fill(); ctx.strokeStyle = 'rgba(255,224,138,0.6)'; ctx.lineWidth = 1.2; rrect(ctx, dx + 0.5, dy + 0.5, dw - 1, dh - 1, 8); ctx.stroke();
    ctx.save(); ctx.beginPath(); rrect(ctx, dx + 1, dy + 1, dw - 2, dh - 2, 7); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 8; i++) { const a = now / 6000 + i * Math.PI / 4; ctx.fillStyle = hexA(rc, 0.08); ctx.beginPath(); ctx.moveTo(dx + dw / 2, dy + 50); ctx.arc(dx + dw / 2, dy + 50, 90, a, a + 0.22); ctx.closePath(); ctx.fill(); }
    const ig = ctx.createRadialGradient(dx + dw / 2, dy + 50, 2, dx + dw / 2, dy + 50, 40); ig.addColorStop(0, hexA(rc, 0.45)); ig.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = ig; ctx.fillRect(dx, dy, dw, dh); ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(dx + dw / 2, dy + 78, 30, 6, 0, 0, Math.PI * 2); ctx.fill();
    iconCentered('items', g.icon, dx + dw / 2, dy + 50 + Math.sin(now / 1000) * 2, 52);
    gdPill(dx + dw / 2 - 26, dy + dh - 24, 52, 16, hexA(rc, 0.25), hexA(rc, 0.9)); text(`RANK ${RANKS[g.tier]}`, dx + dw / 2, dy + dh - 15.5, '#ffffff', 7.5);
    // its name and what it gives, as chips
    const tx = dx + dw + 12, tw = W - dw - 12;
    const nl = wrap(g.name, tw, 11); nl.slice(0, 2).forEach((s, i) => text(s, tx, y0 + 12 + i * 14, rc, 11, 'left'));
    let ty = y0 + 12 + Math.min(2, nl.length) * 14; text('one of a kind · made for you', tx, ty, '#c9b89a', 7.5, 'left'); ty += 12;
    const lines = []; stats.forEach(q => wrap(q, tw - 12, 8).forEach(l => lines.push(l)));
    lines.slice(0, 5).forEach((l, i) => { const yy = ty + i * 15; ctx.fillStyle = 'rgba(255,255,255,0.06)'; rrect(ctx, tx, yy - 6, tw, 13, 4); ctx.fill(); ctx.fillStyle = hexA(rc, 0.9); ctx.fillRect(tx, yy - 6, 2, 13); text(l, tx + 8, yy + 0.5, '#f4ead8', 8, 'left'); });
    // against the weapon you carry: a chip per stat, green up, red down
    const cy = y0 + dh + 12, cur = (pr.gear || []).find(q => q.uid === (pr.eq || {}).weapon), diffs = [];
    for (const k of new Set([...Object.keys(g.stats || {}), ...Object.keys((cur && cur.stats) || {})])) { const d = ((g.stats || {})[k] || 0) - ((cur && cur.stats || {})[k] || 0); if (d) diffs.push([k, d]); }
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; rrect(ctx, x0, cy, W, 44, 6); ctx.fill(); ctx.strokeStyle = 'rgba(201,168,90,0.35)'; ctx.lineWidth = 1; rrect(ctx, x0 + 0.5, cy + 0.5, W - 1, 43, 6); ctx.stroke();
    text(cur ? `Compared with your ${cur.name}` : 'You carry no weapon now', x0 + 10, cy + 11, '#c9b89a', 7.5, 'left');
    const cw = Math.min(76, (W - 20 - 6 * 3) / 4);
    diffs.slice(0, 4).forEach(([k, d], i) => { const up = d > 0, bx = x0 + 10 + i * (cw + 6), by = cy + 20;
      gdPill(bx, by, cw, 17, up ? 'rgba(40,110,60,0.55)' : 'rgba(130,40,36,0.55)', up ? 'rgba(143,255,176,0.7)' : 'rgba(255,154,138,0.7)');
      ctx.fillStyle = up ? '#8fffb0' : '#ff9a8a'; ctx.beginPath(); const ax2 = bx + 9, ay2 = by + 8.5; if (up) { ctx.moveTo(ax2 - 3.5, ay2 + 2.5); ctx.lineTo(ax2 + 3.5, ay2 + 2.5); ctx.lineTo(ax2, ay2 - 3); } else { ctx.moveTo(ax2 - 3.5, ay2 - 2.5); ctx.lineTo(ax2 + 3.5, ay2 - 2.5); ctx.lineTo(ax2, ay2 + 3); } ctx.closePath(); ctx.fill();
      text(`${k.toUpperCase()} ${up ? '+' : ''}${Math.round(d * 10) / 10}`, bx + cw / 2 + 5, by + 9, '#ffffff', 7.5); });
    if (!diffs.length) text('the same as yours', x0 + W / 2, cy + 29, '#c9b89a', 7.5);
    const B = gdBuy();
    if (e.sold) text('It is yours — there is no other like it', B.x + B.w, B.y + 12, '#8fffd0', 8, 'right');
    else { gdPrice(B.x - 8, B.y + 12, e.price, (pr.gold || 0) >= e.price); popupButton(B, now); text('BUY', B.x + B.w / 2, B.y + B.h / 2 + 0.5, '#ffffff', 8.5); }
  } else if (tab === 2) drawFoodCardsTab(game, m, now);
  else {
    goddessGifts(pr, S).forEach((g, i) => {
      const B = gdRow(i), sel = (m.cur || 0) === i, can = (pr.gold || 0) >= g.price;
      const rg = ctx.createLinearGradient(B.x, 0, B.x + B.w, 0); rg.addColorStop(0, sel ? `rgba(${hc},0.22)` : 'rgba(255,255,255,0.07)'); rg.addColorStop(1, 'rgba(255,255,255,0.02)');
      ctx.fillStyle = rg; rrect(ctx, B.x, B.y, B.w, B.h, 8); ctx.fill();
      ctx.strokeStyle = sel ? '#ffd860' : 'rgba(201,168,90,0.35)'; ctx.lineWidth = sel ? 1.4 : 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 8); ctx.stroke();
      if (sel) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,216,96,${0.05 + 0.04 * Math.sin(now / 450)})`; rrect(ctx, B.x, B.y, B.w, B.h, 8); ctx.fill(); ctx.restore(); }
      // the medallion
      const ix = B.x + 32, iy = B.y + B.h / 2, mg = ctx.createRadialGradient(ix - 6, iy - 6, 2, ix, iy, 22);
      mg.addColorStop(0, `rgba(${hc},0.55)`); mg.addColorStop(1, 'rgba(30,18,10,0.95)'); ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(ix, iy, 22, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#e0b860'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.strokeStyle = 'rgba(255,240,200,0.3)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(ix, iy, 18.5, 0, Math.PI * 2); ctx.stroke();
      if (g.kind === 'bless') text('✦', ix, iy + 1, '#ffffff', 20);
      else if (g.kind === 'card') drawCardBack(ix - 10, iy - 14, 20, 28, now);
      else if (g.kind === 'goods') iconCentered('items', ITEM2_BASE + g.idx, ix, iy, 30);
      else { gdCoin(ix - 4, iy + 3, 8); gdCoin(ix + 4, iy - 3, 8); }
      text(g.name, B.x + 64, B.y + 21, g.bought ? '#8a7a62' : '#ffffff', 9.5, 'left'); text(g.desc, B.x + 64, B.y + 38, '#c9b89a', 7.5, 'left');
      if (g.bought) { ctx.save(); ctx.translate(B.x + B.w - 46, B.y + B.h / 2); ctx.rotate(-0.12); ctx.strokeStyle = '#8fffd0'; ctx.lineWidth = 1.4; rrect(ctx, -32, -10, 64, 20, 4); ctx.stroke(); text('BOUGHT', 0, 0.5, '#8fffd0', 8.5); ctx.restore(); }
      else gdPrice(B.x + B.w - 10, B.y + B.h / 2, g.price, can);
    });
    text('New gifts every day · each one once a day', x0 + W / 2, F.y + F.h - 24, '#a8987a', 7);
  }
  ctx.restore();
  text(['Q / E tabs · Enter buy · Esc leave', 'Q / E tabs · up / down choose · Enter buy · Esc leave', 'Q / E tabs · 1 / 2 / 3 kind · up / down choose · Enter buy (once each) · Esc leave'][tab], VW / 2, F.y + F.h + 12, '#c9b89a', 7);
};
{
  const sm = spawnMonster;
  spawnMonster = (w, zi, initial, Rforce) => {
    const m = sm(w, zi, initial, Rforce);
    if (m && sanctAt(m.x, m.y)) { const i = w.actors.indexOf(m); if (i >= 0) w.actors.splice(i, 1); return null; }   // (no monster appears in a sanctuary)
    return m;
  };
  const st = safeTick;
  safeTick = (game, w, dt) => { const r = st(game, w, dt); try { sanctTick(game, w, dt); } catch (e) { if (!sanctTick.warned) { sanctTick.warned = true; console.warn('goddess', e); } } return r; };
}

// ---- (2026-11-18, the user: "lets scrap the anime gear idea"): the anime sets, their abilities and signature moves, Soul Gear and the
// MELT CARDS tab are gone (the code is kept in _scrapped/). Old saves: an unsold goddess weapon gets its own name back; anything already
// bought stays in the bag as plain gear, and Souls stay for the Summoning Shrine.
{
  const gw = goddessWeapon;
  goddessWeapon = (pr, S) => {
    const e = gw(pr, S);
    if (e && e.g && e.g.anime != null) { delete e.g.anime; if (!e.sold) e.g.name = `${GODDESSES[S.gi][2]} ${CLASSES[pr.cls].weapon}`; }
    return e;
  };
}

;
// ==== js/roadfolk.js ====
'use strict';
// TRAVELLERS ON THE ROAD (2026-11-18, the user: "lets finish making the world more alive", chose "Travellers on the road"). The Wilds had
// monsters, wanderers standing in place with tasks, and nobody simply going somewhere. Now a few peaceful folk walk the areas near you:
//   WHO      a merchant, a pilgrim, a courier (quick), a bard (little notes rise as they walk), a herbalist, an old couple (two of them,
//            side by side) and a child on an adventure; villager sprites from the wanderers' pool, a name tag like townsfolk.
//   HOW      one comes into view at an area's edge every so often (ROAD.every) while fewer than ROAD.want are about, and walks across
//            the area along open ground (a path found on the walkable grid), stopping now and then to look around, then leaves past
//            the far side. A pilgrim whose area holds a goddess (goddess.js) walks to her and rests there a while before going on.
//   GREETING when you pass close, they turn to you and say a line once (a speech bubble, like townsfolk). Enter beside one: a few words,
//            and now and then a small gift (bread, a potion, a little gold), once each.
// Monsters never target them (only players and monsters are foes). Online, only the host has them. Calm: no sound, small bubbles.
const ROAD = { want: 3, every: [6000, 11000], near: 1600, gone: 2200, speed: 26, greet: 64, talk: 30, giftP: 0.3 };
const ROAD_KINDS = [
  { role: 'Merchant', names: ['Bram', 'Odile', 'Corwin'], hi: ['Fine day for the road!', 'Mind the slimes — they nibble my cart wheels.'], talk: ['Buy low, sell high, and walk a great deal in between.', 'Hearthvale pays well for river pearls, if you find any.'] },
  { role: 'Pilgrim', names: ['Ana', 'Brother Tam', 'Ilse'], goddess: true, hi: ['Bless your road.', 'I walk to the goddess. Every step is a prayer.'], talk: ['Rest in her garden when you can. Nothing hunts there.', 'Some walk for wishes. I walk for the walking.'] },
  { role: 'Courier', names: ['Pip', 'Rook', 'Sela'], speed: 1.7, hi: ['Letters! Coming through!', 'Can\'t stop — the mail waits for no one!'], talk: ['Three towns before sundown. Easy.', 'If you see a lost parcel, it\'s probably mine.'] },
  { role: 'Bard', names: ['Lute', 'Melisande', 'Fennick'], notes: true, hi: ['♪ La-la-laa…', 'A song for the road, friend?'], talk: ['I am writing a ballad about a hero. Could be you.', 'Every road has its own tune. This one hums.'] },
  { role: 'Herbalist', names: ['Oona', 'Moss', 'Tilda'], hi: ['These meadows are full of healing leaves.', 'Careful where you step — that is mint!'], talk: ['A pinch of moonflower helps you sleep. Very calm.', 'The grove at dusk smells of rain and honey.'] },
  { role: 'Old couple', names: ['Hal & Greta', 'Wim & Rosa'], pair: true, speed: 0.75, hi: ['Fifty years we have walked this road.', 'Lovely weather, isn\'t it, dear?'], talk: ['We met on this very path. He was lost. Still is.', 'Take your time, young one. The road keeps.'] },
  { role: 'Young explorer', names: ['Nell', 'Toby', 'Kip'], speed: 1.2, hi: ['I\'m going all the way to the next town!', 'Have you seen a butterfly with blue wings?'], talk: ['Mum says I can explore as long as I\'m home for supper.', 'When I grow up I\'ll be a card hunter too!'] },
];
// a walking route across the area: open cells on the world grid, found once (breadth first, inside the area and its edges)
function roadPath(w, R, from, to) {
  const M = w.map, x0 = Math.max(0, R.ox - 2), x1 = Math.min(M.w - 1, R.ox + R.w + 1), y0 = Math.max(0, R.oy), y1 = Math.min(M.h - 1, R.oy + R.h - 1);
  const W = x1 - x0 + 1, ok = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && !M.solid[y * M.w + x] && (!M.reach || M.reach[y * M.w + x]);
  if (!ok(from[0], from[1]) || !ok(to[0], to[1])) return null;
  const prev = new Int32Array(W * (y1 - y0 + 1)).fill(-1), q = [(from[1] - y0) * W + from[0] - x0]; prev[q[0]] = q[0];
  for (let h = 0; h < q.length; h++) {
    const c = q[h], cx = c % W + x0, cy = Math.floor(c / W) + y0; if (cx === to[0] && cy === to[1]) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy; if (!ok(nx, ny)) continue; const j = (ny - y0) * W + nx - x0; if (prev[j] < 0) { prev[j] = c; q.push(j); } }
  }
  let c = (to[1] - y0) * W + to[0] - x0; if (prev[c] < 0) return null;
  const out = []; while (prev[c] !== c) { out.push([(c % W + x0) * T + 8, (Math.floor(c / W) + y0) * T + 10]); c = prev[c]; } out.reverse();
  return out.filter((p, i) => i % 2 === 0 || i === out.length - 1);   // (every other cell: they walk smoothly, not in steps)
}
// an open cell in the area's column band (left or right edge, or a given column), nearest the middle row
function roadCell(w, R, tx) {
  const M = w.map, open = (x, y) => !M.solid[y * M.w + x] && (!M.reach || M.reach[y * M.w + x]), mid = R.oy + Math.floor(R.h / 2);
  for (let d = 0; d < R.h / 2; d++) for (const y of [mid + d, mid - d]) if (y > R.oy && y < R.oy + R.h - 1 && open(tx, y)) return [tx, y];
  return null;
}
function roadSpawn(game, w) {
  const p = w.player, here = regionIndexAt(p.x), regs = [here - 1, here, here + 1].map(i => REGIONS[i]).filter(R => R && R.zone >= 0);
  if (!regs.length) return;
  const about = w.actors.filter(n => n.road), used = new Set(about.map(n => n.road.K.role));   // (a different kind each, so no two Merchant Corwins)
  const R = pick(regs), K = pick(ROAD_KINDS.filter(k => !used.has(k.role))), east = Math.random() < 0.5; if (!K) return;
  let a = roadCell(w, R, east ? R.ox + R.w - 2 : R.ox + 1), b = roadCell(w, R, east ? R.ox + 1 : R.ox + R.w - 2); if (!a || !b) return;
  if (Math.hypot(a[0] * T - p.x, a[1] * T - p.y) < VW / ZOOM / 2 + 40) { [a, b] = [b, a]; if (Math.hypot(a[0] * T - p.x, a[1] * T - p.y) < VW / ZOOM / 2 + 40) return; }   // (they come into view, never pop up beside you)
  if (about.some(n => Math.hypot(n.x - (a[0] * T + 8), n.y - (a[1] * T + 10)) < 90)) return;   // (never two setting out from one spot: their name tags overlapped)
  const S = K.goddess && typeof midStones === 'function' ? midStones(w).find(s => s.R === R) : null;
  let stop = null;   // (the open cell nearest a spot just beside her: the first try often landed on a tree or a flower bed's edge)
  if (S) { const M = w.map, gx = Math.floor(S.gx / T), gy = Math.floor(S.gy / T) + 1, side = Math.random() < 0.5 ? -2 : 2;
    for (let d = 0; d <= 4 && !stop; d++) for (let oy = -d; oy <= d && !stop; oy++) for (let ox = -d; ox <= d && !stop; ox++) { const x = gx + side + ox, y = gy + oy; if (x >= 0 && y >= 0 && x < M.w && y < M.h && !M.solid[y * M.w + x] && (!M.reach || M.reach[y * M.w + x])) stop = [x, y]; } }
  const p1 = stop && roadPath(w, R, a, stop), p2 = stop && roadPath(w, R, stop, b);
  if (!(p1 && p2)) stop = null;   // (no way to her: a plain walk across instead)
  const path = stop ? [...p1, ...p2] : roadPath(w, R, a, b); if (!path || path.length < 6) return;
  const npc = pick(WANDER_NPCS.filter(id => D.npcs[id])), name = pick(K.names), id = 'road' + Math.random().toString(36).slice(2, 7);
  const make = (dx, dy, nid) => { const n = baseActor('npc', 2, a[0] * T + 8 + dx, a[1] * T + 10 + dy); Object.assign(n, { npc: nid, label: `${K.role} ${name}`.replace('Old couple ', ''), role: 'road', h: 26, home: { x: n.x, y: n.y }, ai: { still: true }, road: { id, K, path, i: 0, wait: 0, stop: stop ? stop.map((v, j) => v * T + (j ? 10 : 8)) : null, rested: 0, greeted: false, talked: false, dx, dy } }); w.actors.push(n); return n; };
  const lead = make(0, 0, npc);
  if (K.pair) { const mate = make(14, 4, pick(WANDER_NPCS.filter(x => x !== npc && D.npcs[x]))); mate.road.follow = lead; mate.label = ''; }
}
function roadTick(game, w, dt) {
  if (!w.overworld || w.interior || (game.net && game.net.role === 'guest')) return;
  const p = w.player, folk = w.actors.filter(a => a.road);
  for (const n of folk) {
    const r = n.road; if (n.say && (n.say.t -= dt) <= 0) n.say = null;
    if (Math.abs(n.x - p.x) > ROAD.gone) { n.remove = true; continue; }
    // a partner keeps beside the lead
    if (r.follow) {
      const L = r.follow; if (L.remove || !w.actors.includes(L)) { n.remove = true; continue; }
      const tx = L.x + r.dx, ty = L.y + r.dy, d = Math.hypot(tx - n.x, ty - n.y); n.dir = L.dir;
      if (d > 2) { const sp = Math.min(d, ROAD.speed * 1.2 * dt / 1000); moveBy(w, n, (tx - n.x) / d * sp, (ty - n.y) / d * sp); setAnim(n, 'walk', true); } else setAnim(n, L.anim === 'walk' ? 'walk' : 'idle', true);
      continue;
    }
    const dp = Math.hypot(p.x - n.x, p.y - n.y);
    // greeting: turn to you, a line, once
    if (!r.greeted && dp < ROAD.greet && !p.dead) { r.greeted = true; r.wait = Math.max(r.wait, 1600); n.dir = dirTo(p.x - n.x, p.y - n.y); n.say = { s: pick(r.K.hi), t: 2600 }; }
    if (r.wait > 0) { r.wait -= dt; setAnim(n, 'idle', true); if (dp < ROAD.greet) n.dir = dirTo(p.x - n.x, p.y - n.y); continue; }
    // a pilgrim rests by the goddess a while
    if (r.stop && !r.rested && Math.hypot(r.stop[0] - n.x, r.stop[1] - n.y) < 12) { r.rested = 1; r.wait = 9000; n.dir = 0; if (dp < 200) n.say = { s: 'Thank you, goddess…', t: 2400 }; continue; }
    const q = r.path[r.i]; if (!q) { n.remove = true; continue; }   // (past the far side: on their way)
    const dx = q[0] - n.x, dy = q[1] - n.y, d = Math.hypot(dx, dy), sp = ROAD.speed * (r.K.speed || 1) * dt / 1000;
    if (d < 3) { r.i++; if (Math.random() < 0.03) r.wait = rand(1200, 2600); continue; }   // (now and then a look round)
    const x0 = n.x, y0 = n.y; moveBy(w, n, dx / d * Math.min(sp, d), dy / d * Math.min(sp, d)); n.dir = dirTo(dx, dy); setAnim(n, 'walk', true);
    if (Math.hypot(n.x - x0, n.y - y0) < sp * 0.2) { r.stuck = (r.stuck || 0) + dt; if (r.stuck > 1500) { n.x = q[0]; n.y = q[1]; r.stuck = 0; } } else r.stuck = 0;   // (nudged past whatever blocked them: a monster, a crate)
    if (r.K.notes && Math.random() < dt / 900) (w.particles = w.particles || []).push({ x: n.x + rand(-4, 4), y: n.y - 30, vx: rand(-6, 6), vy: -18, t: 0, life: 1400, col: '#fff3c8', size: 1.6, drag: 0.98 });
  }
  w.roadT = (w.roadT || rand(...ROAD.every)) - dt;
  if (w.roadT <= 0) { w.roadT = rand(...ROAD.every); if (folk.filter(n => !n.road.follow).length < ROAD.want) try { roadSpawn(game, w); } catch (e) {} }
}
// Enter beside one: a few words, and now and then a small gift
function roadTalk(game, w) {
  const p = w.player, n = w.actors.find(a => a.road && !a.road.follow && Math.hypot(a.x - p.x, a.y - p.y) < ROAD.talk + 8); if (!n) return false;
  const r = n.road; n.dir = dirTo(p.x - n.x, p.y - n.y); r.wait = 3000; n.say = { s: pick(r.K.talk), t: 3200 };
  if (!r.talked) {
    r.talked = true;
    if (Math.random() < ROAD.giftP) {
      const pr = game.profile, roll = Math.random();
      if (roll < 0.4 && typeof addItem === 'function') { addItem(pr, 'bread', 1); game.toast(`${n.label}: "Here, for the road." (+1 bread)`, '#ffe9a8'); }
      else if (roll < 0.7 && typeof potionIdx === 'function' && potionIdx(10) != null) { const i = potionIdx(10); pr.goods = pr.goods || {}; pr.goods[i] = (pr.goods[i] || 0) + 1; game.toast(`${n.label}: "Take this, just in case." (+1 potion)`, '#ffe9a8'); }
      else { const g = randi(20, 60); pr.gold = (pr.gold || 0) + g; game.toast(`${n.label}: "For your trouble." (+${g} G)`, '#ffd23f'); }
      game.save();
    }
  }
  return true;
}
{
  const nw = npcWander;
  npcWander = (world, n, dt) => { if (n.road) return; return nw(world, n, dt); };   // (they walk by roadTick)
  const st = safeTick;
  safeTick = (game, w, dt) => { const r = st(game, w, dt); try { roadTick(game, w, dt); } catch (e) { if (!roadTick.warned) { roadTick.warned = true; console.warn('roadfolk', e); } } return r; };
  const wi = wandererInteract;
  wandererInteract = (game, w) => (w && w.overworld && roadTalk(game, w)) || wi(game, w);
}

;
// ==== js/fusionguide.js ====
'use strict';
// THE FUSION HOW-TO (2026-11-13, the user: "when using fusion, show a how-to guide explaining everything"). Four short pages on a
// cocoa panel, shown the first time you open the merge altar (pr.fusionGuide), and again any time with H or the "? How it works"
// button on the altar. ← → (or click) turn the pages; Esc / Enter on the last page close it.
// It says what the game really does: merging makes the fusion card; the card works INSIDE the Layer (C raises the Guardian Halo,
// layerswords.js); the Layer's three swords come with the Layer itself. Outside the Layer, C used to do nothing at all: it now
// says so, once in a while, instead of silence.
const FGUIDE_PAGES = [
  { title: 'MERGING CARDS', lines: [
    'Pick 2 or 3 cards on this altar and merge them into one FUSION card.',
    'It takes the best rank among them, and one rank higher when you merge 3.',
    'Its power is all of their power together: x1.5 for two cards, x2.2 for three.',
    'A merge can fail (about 1 in 10 at rank F, nearly 1 in 2 at SSS+), and then the cards break.',
    'PROTECT (T) pays a little gold first: if the merge fails, your cards are kept.'] },
  { title: 'SETTING YOUR FUSION CARD', lines: [
    'Your fusion card is the 4th card on your skill bar, the one marked C.',
    'In the Spell Deck (Tab), point at a fusion card and press G or Space to set it.',
    'The gold bar over your skills fills as you land hits; spells fill it faster.',
    'The fusion card does its work inside the LAYER: see the next pages.'] },
  { title: 'THE LAYER', lines: [
    'Press V (or Space; LAYER on a phone) when it is ready: you transcend for 20 seconds.',
    'Your hair and outfit turn white, your spells hit harder,',
    'and three little swords of your element hover behind you, slicing the nearest foe now and then.',
    'Afterwards the Layer rests for a while before it is ready again.'] },
  { title: 'FUSION IN THE LAYER', lines: [
    'While Layered, press C (FUSE on a phone): your fusion card raises the GUARDIAN HALO.',
    'The halo takes the next hit for you, whole, and answers with a lance of light.',
    'Each block burns a fifth of its fuel; a stronger fusion card means more fuel. Once per Layer.',
    'Q / E / R also pick spells while Layered: press V again to fire them all at once, 1.8x as strong.'] },
];
const FGUIDE = { x: 90, y: 60, w: 460, h: 230, btn: { x: 14, y: 12, w: 132, h: 14 } };   // (top left: clear of the slots and the card grid)
function fguideOpen(m) { m.guide = { page: 0, t: performance.now() }; }
{
  const mm = mergeMenu;
  mergeMenu = (...a) => { const m = mm(...a); const pr = window.GAME && GAME.profile; if (pr && !pr.fusionGuide) { pr.fusionGuide = true; fguideOpen(m); } return m; };
  const uf = updateFusion;
  updateFusion = (game, m, dt) => {
    if (m.guide) {
      const G = m.guide, n = FGUIDE_PAGES.length;
      if (hit('ArrowRight', 'KeyD') || (mouse.click && mouse.x > VW / 2)) G.page = Math.min(n - 1, G.page + 1);
      else if (hit('ArrowLeft', 'KeyA') || (mouse.click && mouse.x <= VW / 2)) G.page = Math.max(0, G.page - 1);
      if (hit('Escape') || (hit('Enter', 'Space') && G.page === n - 1)) m.guide = null;
      else if (hit('Enter', 'Space')) G.page++;
      mouse.click = false; return;
    }
    if (!m.result && !m.fail && (hit('KeyH') || clicked(FGUIDE.btn.x, FGUIDE.btn.y, FGUIDE.btn.w, FGUIDE.btn.h))) { fguideOpen(m); mouse.click = false; return; }
    return uf(game, m, dt);
  };
  const df = drawFusion;
  drawFusion = (game, m, now) => {
    const r = df(game, m, now);
    if (!m.result && !m.fail) { const B = FGUIDE.btn; ctx.fillStyle = 'rgba(58,36,20,0.92)'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill(); text('? How fusion works (H)', B.x + B.w / 2, B.y + B.h / 2 + 0.5, '#ffe9a8', 7); }
    if (!m.guide) return r;
    const G = m.guide, P = FGUIDE_PAGES[G.page], F = FGUIDE, k = Math.min(1, (performance.now() - G.t) / 220);
    ctx.save(); ctx.globalAlpha = k;
    ctx.fillStyle = 'rgba(8,4,2,0.6)'; ctx.fillRect(0, 0, VW, VH);
    ctx.fillStyle = typeof WIN_FILL !== 'undefined' ? WIN_FILL : 'rgba(36,22,14,0.97)'; rrect(ctx, F.x, F.y, F.w, F.h, 8); ctx.fill();
    ctx.strokeStyle = '#c9a85a'; ctx.lineWidth = 1.2; rrect(ctx, F.x + 0.5, F.y + 0.5, F.w - 1, F.h - 1, 8); ctx.stroke();
    text(`HOW FUSION WORKS · ${G.page + 1} / ${FGUIDE_PAGES.length}`, F.x + F.w / 2, F.y + 16, '#c9b89a', 7);
    goldTitle(P.title, F.x + F.w / 2, F.y + 36, 12, now);
    let y = F.y + 62;
    for (const L of P.lines) {   // (wrapped to the panel)
      const words = trSplit(L), sp = trSp(); let cur = '';
      for (const wd of words) { const t = cur ? cur + sp + wd : wd; if (textW(t, 8) > F.w - 48 && cur) { text(cur, F.x + 24, y, '#f4ead8', 8, 'left'); y += 12; cur = wd; } else cur = t; }
      text(cur, F.x + 24, y, '#f4ead8', 8, 'left'); y += 17;
    }
    for (let i = 0; i < FGUIDE_PAGES.length; i++) { ctx.fillStyle = i === G.page ? '#ffd860' : '#6a5a48'; ctx.beginPath(); ctx.arc(F.x + F.w / 2 + (i - 1.5) * 12, F.y + F.h - 26, 3, 0, Math.PI * 2); ctx.fill(); }
    text(G.page < FGUIDE_PAGES.length - 1 ? '← → turn the page · Enter next · Esc close' : '← back · Enter / Esc close', F.x + F.w / 2, F.y + F.h - 12, '#c9b89a', 7);
    ctx.restore();
    return r;
  };
}
// C outside the Layer: a gentle word instead of nothing (at most every 4 s)
{
  const uw = updateWorldScene;
  updateWorldScene = (...a) => {
    const g = window.GAME, w = g && g.world, p = w && w.player;
    if (g && !g.menu && p && !p.dead && !(p.transcend > 0) && !p.driving && hit(...(SOLO.fsel || ['KeyC']))) {
      const now = performance.now();
      if (!(p.fuseHintT > now)) { p.fuseHintT = now + 4000; floatText(w, p.x, p.y - 44, p.fusion ? 'Fusion works in the Layer: V first, then C' : 'No fusion card yet: merge one at the altar', '#ffe9a8', 8); }
    }
    return uw(...a);
  };
}

;
// ==== js/bondpick.js ====
'use strict';
// AN EASIER WAY TO PICK PARTNER SKILLS (2026-11-13, the user's list: "better way to pick out partner skills"). The Bond Card list
// was one long scroll of up to 99 cards, five at a time, in level order.
//   KINDS     five little tabs under the card on the choosing screen: ALL · HIT · GUARD · HEAL · BOOST (Q / E, LB / RB, or click).
//             A card's kind comes from what it does (the last word of its name: Burst, Lance, Rain hit; Cry, Bulwark, Ward guard…).
//   ORDER     the cards you own come strongest first (rank, then the later, harder-hitting cards), the ones still to come last.
//   AUTO      on the Bond Cards page, AUTO (V) fills all six slots with a balanced set from what you own: three that hit, one that
//             guards, one that heals and one that boosts (a slot with no card of that kind takes the next strongest).
const BOND_KINDS = [
  { id: 'all', label: 'ALL' }, { id: 'hit', label: 'HIT', col: '#ff9a7a' }, { id: 'guard', label: 'GUARD', col: '#b8c8ff' },
  { id: 'heal', label: 'HEAL', col: '#8fffb0' }, { id: 'boost', label: 'BOOST', col: '#ffd27a' }];
const BOND_KIND_OF = { Burst: 'hit', Lance: 'hit', Rain: 'hit', Cry: 'guard', Bulwark: 'guard', Ward: 'guard', Light: 'heal', Purge: 'heal', Anthem: 'boost', Tempo: 'boost', Focus: 'boost' };
const BOND_STARTER_KIND = { rally: 'guard', iron: 'guard', mend: 'heal' };
function bondKind(c) { return BOND_STARTER_KIND[c.id] || BOND_KIND_OF[String(c.name).split(' ').pop()] || 'hit'; }
const bondStrength = (P, c) => bondRank(P, c.id) * 1000 + (c.lv || 0);
const bondChip = i => { const w = 36, gap = 2, x0 = PU_L.x + (PU_L.w - (w * 5 + gap * 4)) / 2; return { x: x0 + i * (w + gap), y: PU_L.y + 238, w, h: 12 }; };
const bondAutoBtn = () => ({ x: PU_R.x + PU_R.w - 136, y: PU_R.y + 250, w: 58, h: 16, label: 'AUTO (V)', primary: false, col: '#8fffd0' });
function bondAutoPick(game) {
  const P = partnerOf(game.profile), B = bondOf(P);
  const own = BOND_ALL.filter(c => bondOwned(P, c)).sort((a, b) => bondStrength(P, b) - bondStrength(P, a));
  const out = [], take = kind => { const c = own.find(q => !out.includes(q.id) && (!kind || bondKind(q) === kind)); if (c) out.push(c.id); };
  ['hit', 'guard', 'heal', 'boost', 'hit', 'hit'].forEach(take);
  while (out.length < BOND.slots && out.length < own.length) take(null);
  while (out.length < BOND.slots) out.push(null);
  B.on = out; game.save();
  game.toast(`${P.name}: a balanced set of Bond Cards — 3 hit, 1 guards, 1 heals, 1 boosts`, '#8fffd0');
}
{
  const br = bondRows;
  bondRows = (P, pick) => {
    const rows = br(P, pick); if (pick.kind !== 'bond') return rows;
    const f = BOND_KINDS[pick.f || 0].id, none = rows.filter(r => r.none), own = rows.filter(r => r.c && !r.locked), later = rows.filter(r => r.locked);
    const keep = r => f === 'all' || bondKind(r.c) === f;
    own.sort((a, b) => (b.c.id === bondOf(P).on[pick.slot]) - (a.c.id === bondOf(P).on[pick.slot]) || bondStrength(P, b.c) - bondStrength(P, a.c));
    return [...none, ...own.filter(keep), ...later.filter(keep)];
  };
  const up = updateBondPick;
  updateBondPick = (game, m) => {
    const pick = m.pick;
    if (pick && pick.kind === 'bond' && !pick.ask) {
      let f = pick.f || 0;
      if (hit('KeyE')) f = (f + 1) % BOND_KINDS.length; else if (hit('KeyQ')) f = (f + BOND_KINDS.length - 1) % BOND_KINDS.length;
      BOND_KINDS.forEach((_, i) => { const C = bondChip(i); if (clicked(C.x, C.y, C.w, C.h)) { f = i; mouse.click = false; } });
      if (f !== (pick.f || 0)) { pick.f = f; pick.cur = 0; pick.scroll = 0; return; }
    }
    return up(game, m);
  };
  const dp = drawBondPick;
  drawBondPick = (game, m, now) => {
    const r = dp(game, m, now), pick = m.pick; if (!pick || pick.kind !== 'bond' || pick.ask) return r;
    BOND_KINDS.forEach((K, i) => {
      const C = bondChip(i), on = (pick.f || 0) === i;
      ctx.fillStyle = on ? 'rgba(255,216,96,0.9)' : 'rgba(40,26,16,0.92)'; rrect(ctx, C.x, C.y, C.w, C.h, 3); ctx.fill();
      ctx.strokeStyle = on ? '#fff3c8' : (K.col || '#8a7a62'); ctx.lineWidth = 0.8; rrect(ctx, C.x + 0.4, C.y + 0.4, C.w - 0.8, C.h - 0.8, 3); ctx.stroke();
      text(K.label, C.x + C.w / 2, C.y + C.h / 2 + 0.5, on ? '#2a1808' : (K.col || '#e8e0d0'), 7);
    });
    return r;
  };
  const ut = updateBondTab;
  updateBondTab = (game, m, k) => {
    const A = bondAutoBtn();
    if (hit('KeyV') || clicked(A.x, A.y, A.w, A.h)) { bondAutoPick(game); mouse.click = false; return; }
    return ut(game, m, k);
  };
  const dt = drawBondTab;
  drawBondTab = (game, m, now, ...rest) => { const r = dt(game, m, now, ...rest); popupButton(bondAutoBtn(), now); return r; };
}

;
// ==== js/tidyworld.js ====
'use strict';
// NOTHING HANGS OVER WATER OR A BRIDGE (2026-11-13, the user: "trees overlapping other tiles, make sure in all zones tiles aren't
// placed bad and nothing overlaps anything"). Many trees of the Wilds stood so their picture reached past their own ground: the pines
// on a map's first row, or along its left and right edge (edgeForest), had their crowns over the river or the sea beside the area,
// and some stood over the bridges and the paths up to the side areas. Once the overworld is built (makeOverworld), every standing
// object taller than TIDY.minH is checked against a grid of the Wilds marking water, bridge decks and side-area paths:
//   - it slides the shortest way (up to TIDY.max px, in TIDY.step px steps) until no part of its picture covers one of them, but
//     only onto ground that is already solid (a wall), so no path is ever blocked and no trunk stands in the open without collision;
//   - if no slide clears it, it is left out; one standing in the open takes its trunk's solid cells with it (no invisible wall),
//     never opening water; one inside a wall leaves the wall as it is.
// Clouds (049) and things drawn flat on the ground (decks, bridges) are left as they are. The grid is built once per world (a few
// hundred ms); the result is the same for every player in a room (it depends only on the world).
const TIDY = { minH: 20, max: 40, step: 4, skip: new Set(['049']), inset: 0.12, top: 0.2, stepTiles: 96 };
let TIDY_GRID = null, TIDY_JOB = null;
// (2026-11-29, smoother start-up) the grid is built by tidyGridSteps, a row of tiles a step: main.js's start-up runs it a slice at a
// time with breaths for the loading screen (it took ~4 s in one go inside the first makeOverworld); tidyGrid finishes whatever is
// left at once. The same grid either way: the same checks, in the same order.
function* tidyGridSteps() {
  const W = WILDS.w, H = WILDS.h, g = new Uint8Array(W * H), seed = WORLD_SEED;   // 1 water, 2 bridge / path
  // (a step every TIDY.stepTiles tiles: a whole row was ~25 ms here, ~100 ms on a CPU four times slower)
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) { if (waterAtPx(tx * T + 8, ty * T + 8)) g[ty * W + tx] = 1; if ((tx + 1) % TIDY.stepTiles === 0 || tx === W - 1) yield; }
  for (const b of WILDS.bridges) if (b) for (let ty = b.y - 1; ty <= b.y + bridgeRows(b); ty++) for (let tx = b.x0; tx <= b.x1; tx++) if (tx >= 0 && ty >= 0 && tx < W && ty < H) g[ty * W + tx] = 2;
  for (const R of REGIONS) for (const u of R.subs || []) for (const [x, y] of u.path || []) for (const dx of [-1, 0, 1]) if (x + dx >= 0 && x + dx < W && y >= 0 && y < H) g[y * W + x + dx] = 2;
  TIDY_GRID = { seed, g, W, H }; TIDY_JOB = null;
}
// the job under way (one at a time, for this world seed), so a slice-by-slice build and an at-once finish share their work
function tidyGridJob() {
  if (TIDY_GRID && TIDY_GRID.seed === WORLD_SEED) return null;
  if (!TIDY_JOB || TIDY_JOB.seed !== WORLD_SEED) TIDY_JOB = { seed: WORLD_SEED, it: tidyGridSteps() };
  return TIDY_JOB.it;
}
function tidyGrid() {
  if (TIDY_GRID && TIDY_GRID.seed === WORLD_SEED) return TIDY_GRID;
  const it = tidyGridJob(); if (it) for (let s = it.next(); !s.done; s = it.next()) {}
  return TIDY_GRID;
}
// does the picture of o, moved by (dx, dy), cover water, a bridge or a path? (its outer edges and its top fifth may: leaves are thin there)
function tidyHits(G, o, r, dx, dy) {
  const x0 = o.x + dx + r[4] + r[2] * TIDY.inset, x1 = o.x + dx + r[4] + r[2] * (1 - TIDY.inset), y0 = o.y + dy + r[5] + r[3] * TIDY.top, y1 = o.y + dy + r[5] + r[3] - 2;
  for (let ty = Math.floor(y0 / T); ty <= Math.floor(y1 / T); ty++) for (let tx = Math.floor(x0 / T); tx <= Math.floor(x1 / T); tx++) {
    if (tx < 0 || ty < 0 || tx >= G.W || ty >= G.H) return true;
    if (G.g[ty * G.W + tx]) return true;
  }
  return false;
}
// the grid, and the game's own wider checks for a bridge's landings (onRiverBridge) and the boardwalks up to side areas (overBoardwalk)
function tidyBad(G, o, r, dx, dy, walks) {
  if (tidyHits(G, o, r, dx, dy)) return true;
  if (onRiverBridge({ bank: o.bank, fi: o.fi, x: o.x + dx, y: o.y + dy })) return true;
  const ox0 = o.x + dx + r[4], ox1 = ox0 + r[2], oy0 = o.y + dy + r[5], oy1 = oy0 + r[3];   // (overBoardwalk's own boxes, worked out once)
  return walks.some(([px0, px1, py0, py1]) => ox0 < px1 && ox1 > px0 && oy0 < py1 && oy1 > py0);
}
function tidyOverlaps(w) {
  const subs = REGIONS.flatMap(R => R.subs || []).filter(u => u.path && u.path.length).map(u => { const xs = u.path.map(q => q[0]), ys = u.path.map(q => q[1]); return [Math.min(...xs) * T - 2, (Math.max(...xs) + 1) * T + 2, Math.min(...ys) * T - 8, (Math.max(...ys) + 1) * T + 4]; });
  const G = tidyGrid(), map = w.map, solidAt = (px, py) => { const tx = Math.floor(px / T), ty = Math.floor(py / T); return tx >= 0 && ty >= 0 && tx < map.w && ty < map.h && !!map.solid[ty * map.w + tx]; };
  const shifts = []; for (let d = TIDY.step; d <= TIDY.max; d += TIDY.step) for (const [sx, sy] of [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) shifts.push([sx * d, sy * d]);
  shifts.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  let moved = 0, gone = 0; const keep = [];
  const z2 = REGIONS.filter(R => (WG_MAPS[R.map] || {}).z2field || (typeof isGoddessTown === 'function' && isGoddessTown(R))).map(R => [R.ox * T, (R.ox + R.w) * T]);   // (a whole Zenonia 2 map is laid out as its makers drew it, a goddess town as worldgen.js built it: nothing moved)
  for (const o of w.objects) {
    if (z2.some(([a, b]) => o.x >= a && o.x < b)) { keep.push(o); continue; }
    if (o.ground || o.draw || TIDY.skip.has(o.bank) || o.hoard || o.chest) { keep.push(o); continue; }
    const r = objRec(o.bank, o.fi); if (!r || r[3] < TIDY.minH || !tidyBad(G, o, r, 0, 0, subs)) { keep.push(o); continue; }
    const s = shifts.find(([dx, dy]) => !tidyBad(G, o, r, dx, dy, subs) && solidAt(o.x + dx, (o.bottom ?? o.y) + dy - 4));
    if (s) {
      const [dx, dy] = s; o.x += dx; o.y += dy; if (o.bottom != null) o.bottom += dy; if (o.sortY != null) o.sortY += dy;
      if (o.box) { o.box.x += dx; o.box.y += dy; }
      moved++; keep.push(o); continue;
    }
    if (o.box) {   // a tree out in the open leaves no invisible wall (its trunk's cells open, never over water); one inside a wall leaves the wall
      const fx = Math.floor(o.x / T), fy = Math.floor(((o.bottom ?? o.y) - 4) / T);
      const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !solidAt((fx + dx) * T + 8, (fy + dy) * T + 8));
      if (open) for (let x = Math.floor((o.x - 20) / T); x <= Math.floor((o.x + 20) / T); x++) for (const ty of [fy, fy - 1]) {
        if (x < 0 || ty < 0 || x >= map.w || ty >= map.h || G.g[ty * G.W + x] === 1) continue;
        map.solid[ty * map.w + x] = 0; if (map.reach) map.reach[ty * map.w + x] = 1;
      }
    }
    gone++;
  }
  w.objects = keep; w.tidy = { moved, gone };
}
{
  const mo = makeOverworld;
  makeOverworld = (...a) => { const w = mo(...a); try { tidyOverlaps(w); } catch (e) { console.warn('tidyworld:', e); } return w; };
}
// LAMPS LOST IN THE TREES (2026-11-20, the user: "make sure nothing overlaps"): in the Dark Woods about one lamp post in three stood
// inside a pine's picture, its head poking out of the needles. A lamp whose picture a tree covers is left out (it lit nothing there);
// the cell its post stood on opens again when it stands in the open, so it leaves no invisible wall.
function tidyLamps(w) {
  const rl = objRec('006', 0); if (!rl) return 0;
  const trees = new Map(); for (const o of w.objects) if (o.bank === '001' && !o.ground) { const r = objRec(o.bank, o.fi); if (!r || r[3] < 40) continue; const c = Math.floor(o.x / 64); (trees.get(c) || trees.set(c, []).get(c)).push([o.x + r[4], o.y + r[5], r[2], r[3]]); }
  const map = w.map, solidAt = (tx, ty) => tx >= 0 && ty >= 0 && tx < map.w && ty < map.h && !!map.solid[ty * map.w + tx];
  let gone = 0;
  w.objects = w.objects.filter(o => {
    if (o.bank !== '006' || o.fi !== 0 || o.tgLamp) return true;
    const lx = o.x + rl[4], ly = o.y + rl[5], c = Math.floor(o.x / 64);
    const hid = [c - 1, c, c + 1].some(k => (trees.get(k) || []).some(([tx, ty, tw, th]) => Math.min(lx + rl[2], tx + tw) - Math.max(lx, tx) > 4 && Math.min(ly + rl[3], ty + th) - Math.max(ly, ty) > 10));
    if (!hid) return true;
    const fx = Math.floor(o.x / T), fy = Math.floor(((o.bottom ?? o.y) - 4) / T);
    if (o.box && solidAt(fx, fy) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !solidAt(fx + dx, fy + dy)) && !waterAtPx(fx * T + 8, fy * T + 8)) { map.solid[fy * map.w + fx] = 0; if (map.reach) map.reach[fy * map.w + fx] = 1; }
    gone++; return false;
  });
  return gone;
}
{
  const mo = makeOverworld;
  makeOverworld = (...a) => { const w = mo(...a); try { w.tidyLamps = tidyLamps(w); } catch (e) { console.warn('tidyLamps:', e); } return w; };
}

;
// ==== js/goddesstown.js ====
'use strict';
// GODDESS TOWNS: the shopkeepers (2026-11-19). Each zone's 5th area is a small village round its goddess (worldgen.js
// buildGoddessTown); here its Smith (gear, and REPAIR) and Grocer (potions, food) stand at their doors, as Hearthvale's do.
{ const base = makeOverworld;
  makeOverworld = function (game, spawn) {
    const w = base(game, spawn);
    for (const R of REGIONS) {
      const GT = (WG_MAPS[R.map] || {}).goddessTown; if (!GT) continue;
      for (const S of GT.shops) {
        if (!D.npcs[S.npc]) continue;
        const at = findOpen(w, (R.ox + S.bx) * T + 8 + 22, (R.oy + S.by) * T + 14), a = baseActor('npc', 2, at.x, at.y);
        Object.assign(a, { npc: S.npc, label: `${S.label}  ${S.sym}`, role: S.role, h: 26, home: { x: at.x, y: at.y }, ai: { t: rand(0, 2000), still: true }, gtown: true });
        w.actors.push(a);
      }
    }
    // no monster steps into a goddess's sanctuary (her towns, and her area-10 shrines): it stops at the edge, as at a town's
    const bl = w.blocked;
    w.blocked = (x, y, a) => (a && a.kind === 'monster' && !a.ally && !a.pet && typeof sanctAt === 'function' && sanctAt(x, y)) || bl(x, y, a);
    return w;
  };
}
// and no monster's blow, spell or arrow hurts you (or your partner) while you stand in a sanctuary
{ const dd = dealDamage;
  dealDamage = function (world, att, def, opts) {
    if (world && world.overworld && !world.interior && att && att.kind === 'monster' && !att.ally && def && def.kind !== 'monster' && typeof sanctAt === 'function' && sanctAt(def.x, def.y)) return 0;
    return dd(world, att, def, opts);
  };
}
// and no area mini boss (the "Alpha" of an area) is ever put in a sanctuary or its side areas: it used to be placed, removed by the
// sanctuary, and placed again every frame (2026-11-19). Saying it was placed keeps the respawn timer on its usual slow clock.
{ const smb = spawnMiniBoss;
  spawnMiniBoss = function (w, R) {
    if (R && typeof sanctAt === 'function' && sanctAt((R.ox + R.w / 2) * T, (R.oy + R.h / 2) * T)) return true;
    return smb(w, R);
  };
}

;
// ==== js/towngates.js ====
'use strict';
// TOWN CROSSINGS (2026-11-19, the user: "lets work on town transition to zones it looks bad"; asked how, chose "Keep the river, dress
// it up"). Every town met its zone at the same straight river and grey stone bridge, the two lands stopping dead either side.
// Where a town (Hearthvale, an outpost town, a goddess town) meets a zone, the crossing is now dressed:
//   BRIDGE   a wooden one: a plank deck, a rail along the top, a beam and posts along the front (drawn over the stone bridge's place)
//   LAMPS    a lamp post at each end of the bridge, beside the road
//   SIGNS    a wooden signboard on each bank: on the zone's bank the town's name, on the town's bank the zone's
//   BLEND    the zone's colour (its mood tint) no longer stops in a line at the river: it fades out across the water and a few
//            tiles into the town (z2tint.js does the same for Verdant Fields' Zenonia 2 colours)
const TG = { fade: 4, plank: 6, post: 16, lampIn: 20, signIn: 46,
  wood: ['#b07a3e', '#a06c34', '#8a5a2a'], gap: '#4a2e14', beam: '#6a4220', beamTop: '#c99052', post: '#5a3818', postTop: '#b07a3e' };
const tgTownish = R => !!R && (R.zone < 0 || (typeof isGoddessTown === 'function' && isGoddessTown(R)));
let TG_LIST = null;
function townCrossings() {   // [{ i, bd, town, zone, townLeft }]: crossings between a town and a zone area
  if (TG_LIST) return TG_LIST;
  TG_LIST = [];
  WILDS.bridges.forEach((bd, i) => {
    const a = REGIONS[i], b = REGIONS[i + 1]; if (!bd || !a || !b) return;
    const ta = tgTownish(a), tb = tgTownish(b); if (ta === tb) return;
    TG_LIST.push({ i, bd, town: ta ? a : b, zone: ta ? b : a, townLeft: ta });
  });
  return TG_LIST;
}
// (cloud to cloud the islands join by their own cloud bridge; cloud to land the wooden bridge goes over the white cloud span, which
// smeared across the water at Cloudhold's gate)
const tgCloud = C => REGIONS[C.i].tileset === ISLES.ts && REGIONS[C.i + 1].tileset === ISLES.ts;
// a town on the ground beside a cloud zone (Duskhollow): its crossing gets the wooden bridge alone. The cloud walkway world.js lays
// for sky crossings ran two tiles onto the town's grass and showed past the bridge's end as a white patch under the lamp and sign
// (2026-11-20, the user: "there is clouds on duskhollow side")
const tgOneCloud = i => { const C = townCrossings().find(c => c.i === i); return !!C && !tgCloud(C) && (REGIONS[i].tileset === ISLES.ts) !== (REGIONS[i + 1].tileset === ISLES.ts); };
function tgName(R) {
  const M = WG_MAPS[R.map] || MAPS[R.map] || {};
  if (M.goddessTown) return M.name;
  if (R.zone >= 0) return ZONES[R.zone].name;
  const i = REGIONS.indexOf(R); try { const n = regionName(i); if (n) return String(n).replace(/@.*/, ''); } catch (e) {}
  return M.name || 'Town';
}
// ---- the wooden bridge, laid over the stone bridge's place (the same rectangle drawRivers fills)
function tgWoodSpan(c, L, top, bw, H) {
  const P = TG.plank;
  for (let x = 0; x < bw; x += P) { const w = Math.min(P, bw - x); c.fillStyle = TG.wood[(x / P) % 3]; c.fillRect(L + x, top, w, H); c.fillStyle = TG.gap; c.fillRect(L + x + w - 1, top, 1, H);
    c.fillStyle = 'rgba(255,230,180,0.18)'; c.fillRect(L + x, top, 1, H); if (((x / P) * 7) % 5 === 1) { c.fillStyle = 'rgba(60,30,10,0.35)'; c.fillRect(L + x + 2, top + 14 + ((x * 3) % 18), 1, 2); } }
  // the far rail: a beam on short posts
  c.fillStyle = TG.beam; c.fillRect(L, top + 3, bw, 4); c.fillStyle = TG.beamTop; c.fillRect(L, top + 3, bw, 1);
  for (let x = 2; x < bw - 2; x += TG.post) { c.fillStyle = TG.post; c.fillRect(L + x, top, 4, 12); c.fillStyle = TG.postTop; c.fillRect(L + x, top, 4, 2); }
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(L, top + 12, bw, 2);
  // the near side: the bridge's front beam, its rail and posts going down into the water
  const fy = top + H - 12;
  c.fillStyle = TG.beam; c.fillRect(L, fy, bw, 9); c.fillStyle = TG.beamTop; c.fillRect(L, fy, bw, 2); c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(L, fy + 8, bw, 1);
  for (let x = 2; x < bw - 2; x += TG.post) { c.fillStyle = TG.post; c.fillRect(L + x, fy - 8, 4, 20); c.fillStyle = TG.postTop; c.fillRect(L + x, fy - 8, 4, 2); }
  c.fillStyle = TG.beam; c.fillRect(L, fy - 6, bw, 3); c.fillStyle = TG.beamTop; c.fillRect(L, fy - 6, bw, 1);
}
const TG_ART = new Map();
function tgWoodArt(bw, H) {
  const key = bw + '|' + H; if (TG_ART.has(key)) return TG_ART.get(key);
  const c = document.createElement('canvas'); c.width = Math.ceil(bw); c.height = H; const g = c.getContext('2d'); tgWoodSpan(g, 0, 0, bw, H);
  TG_ART.set(key, c); return c;
}
{ const dr = drawRivers;
  drawRivers = function (w, now) {
    dr(w, now);
    const cam = w.cam || { x: 0, y: 0 }, vw = VW / ZOOM;
    for (const C of townCrossings()) {
      if (tgCloud(C) || LAVA_TS.has(REGIONS[C.i].tileset)) continue;
      const S = riverShape(C.i); if (S.x0 > cam.x + vw + 60 || S.x1 < cam.x - 60) continue;
      const bd = C.bd, Lb = bankL(S, bd), Rb = bankR(S, bd), extra = (bridgeRows(bd) - 2) * T, L = Lb - 6, bw = Rb - Lb + 12, top = Math.round(bd.y * T + T - 27), H = 53 + extra;
      ctx.drawImage(tgWoodArt(bw, H), L, top);
      // the little stone posts by the ends become wooden ones
      for (const px of [L - 10, L + bw + 2]) for (const py of [bd.y * T - 6, (bd.y + bridgeRows(bd)) * T - 2]) {
        ctx.fillStyle = TG.post; ctx.fillRect(px - 1, py - 2, 10, 11); ctx.fillStyle = TG.postTop; ctx.fillRect(px - 1, py - 2, 10, 2); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(px, py + 9, 9, 2);
      }
    }
  };
}
// ---- the signboards: drawn objects standing on each bank, one tile above the road
function tgSign(x, y, label) {
  return { x, y, bottom: y, sortY: y, netBase: true, tgSign: true, draw: (o, now) => {
    const tw = Math.ceil(textW(label, 7)) + 12, bx = Math.round(o.x - tw / 2), by = Math.round(o.y - 30);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(o.x, o.y - 1, 6, 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = TG.post; ctx.fillRect(o.x - 1.5, by + 10, 3, o.y - by - 10); ctx.fillStyle = TG.postTop; ctx.fillRect(o.x - 1.5, by + 10, 1, o.y - by - 10);
    ctx.fillStyle = '#4a2e14'; rrect(ctx, bx - 1, by - 1, tw + 2, 15, 3); ctx.fill();
    const gg = ctx.createLinearGradient(0, by, 0, by + 13); gg.addColorStop(0, '#c99052'); gg.addColorStop(1, '#8a5a2a'); ctx.fillStyle = gg; rrect(ctx, bx, by, tw, 13, 2.5); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.35)'; ctx.fillRect(bx + 2, by + 1, tw - 4, 1);
    text(label, o.x, by + 6.8, '#fff6e0', 7);
  } };
}
{ const mo = makeOverworld;
  makeOverworld = function (game, spawn) {
    const w = mo(game, spawn), rec = objRec('006', 0);
    for (const C of townCrossings()) {
      const S = riverShape(C.i), bd = C.bd, rows = bridgeRows(bd), Lb = bankL(S, bd), Rb = bankR(S, bd), above = bd.y * T - 6, below = (bd.y + rows) * T + 12;
      // lamps: at both ends, one above the road on the left bank and one below it on the right (as a pair either side of the way)
      if (rec && !tgCloud(C)) for (const [lx, ly] of [[Lb - TG.lampIn, above], [Rb + TG.lampIn, below]]) {
        const o = makeMapObject([6, 0, Math.round(lx - (rec[4] + rec[2] / 2)), Math.round(ly - (rec[5] + rec[3]))]); if (o) { o.netBase = true; o.tgLamp = true; w.objects.push(o); }
      }
      // signs: each bank names what lies over the water. A sign steps aside when a house, tree or rock stands where it would go
      // (Duskhollow's first house covered half its "Skyreach" board, 2026-11-20): above or below the road, then further out
      const leftName = tgName(REGIONS[C.i + 1]), rightName = tgName(REGIONS[C.i]);
      const clear = (x, y, label, strict) => { const tw = textW(label, 7) + 14, bx = x - tw / 2, by = y - 32;
        return !w.objects.some(o => { if (o.ground || o.tgSign || o.draw) return false; const r = objRec(o.bank, o.fi); if (!r || (!strict && r[2] * r[3] < 1200)) return false;   // (first a spot clear of everything, lamps and fences too; failing that, bushes and stumps may stand by a sign, houses and trees may not)
          const ox = o.x + r[4], oy = o.y + r[5]; return bx < ox + r[2] && bx + tw > ox && by < oy + r[3] && y + 2 > oy; }); };
      const spot = (x, y, other, side, label) => { for (const dx of [0, 24, 48, 72, 96, 120]) for (const yy of [y, other]) if (clear(x + side * dx, yy, label, true)) return [x + side * dx, yy]; return null; };   // (the lamps go in first, so a sign keeps off them: Skyreach Isles stood on Duskhollow's lamp and fence, 2026-11-20)
      const sl = spot(Lb - TG.signIn, below, above, -1, leftName), sr = spot(Rb + TG.signIn, above, below, 1, rightName);
      for (const [P, name] of [[sl, leftName], [sr, rightName]]) if (P) w.objects.push(tgSign(P[0], P[1], name));   // (no clear spot at all: no sign, rather than one standing in a fence)
    }
    return w;
  };
}
// ---- a cloud bank where a town on the ground meets the sky zone (2026-11-20, the user: "make sure there isnt any incorrect
// placement tiles or edges/ transition that doesnt work"). Duskhollow's map stopped in a straight cut against open sky, its sea
// meeting the sky in a hard vertical line; a band of puffy clouds now runs the whole height of that edge, so the town rests on cloud
const TG_FRINGE = { r: 9, step: 9, out: 10, shade: '#c4d6ee', rim: '#e6eefa' };
function tgFringe(g, ex, side, H) {
  const F = TG_FRINGE, h = i => { const s = Math.sin(i * 12.9898 + ex * 0.0123) * 43758.5453; return s - Math.floor(s); };
  for (const [col, dx, dy, k] of [[F.shade, side * 2, 3, 1], [F.rim, 0, 0, 1], ['#ffffff', -side * 1.5, -1.5, 0.8]]) {
    g.fillStyle = col;
    for (let i = 0, y = -F.r; y < H + F.r; i++, y += F.step) {
      const r = (F.r + h(i) * 4) * k, x = ex + side * (F.out * 0.4 + h(i + 99) * F.out * 0.6) + dx;
      g.beginPath(); g.arc(x, y + dy, r, 0, Math.PI * 2); g.fill();
    }
  }
}
// ---- the blend: a zone's mood tint fades out across the river into the town (it used to stop in a line two tiles out from the zone)
// (PHONE FRAME WORK, 2026-11-28: on paintOverworldAfter, which world.js runs right after the painting, as one go or in steps)
{ const po = paintOverworldAfter;
  paintOverworldAfter = function (g, X0, X1, H) {
    po(g, X0, X1, H);
    for (const C of townCrossings()) {
      const L = REGIONS[C.i], Rg = REGIONS[C.i + 1], cl = L.tileset === ISLES.ts, cr = Rg.tileset === ISLES.ts; if (cl === cr) continue;
      const ex = cl ? Rg.ox * T : (L.ox + L.w) * T; if (ex < X0 - 40 || ex > X1 + 40) continue;
      tgFringe(g, ex, cl ? -1 : 1, H);   // (the puffs bulge out over the sky side's edge, onto the town a little)
    }
    for (const C of townCrossings()) {
      const tint = C.zone.zone >= 0 && ZONES[C.zone.zone].tint; if (!tint) continue;
      // (not beside a cloud island: its river gap is cut-away sky, and a multiply over those empty pixels painted a solid pale band
      // down the whole map, at Cloudhold's gate and Duskhollow's bridge; 2026-11-20 the user: "remove that big long white tile strip")
      if (C.zone.tileset === ISLES.ts || C.town.tileset === ISLES.ts) continue;
      // the zone's own tint reaches 2 tiles past its edge (paintOverworld step 4); from there it fades to nothing over the rest of
      // the river and TG.fade tiles of the town
      const zEdge = C.townLeft ? (C.zone.ox - 2) * T : (C.zone.ox + C.zone.w + 2) * T, tEdge = C.townLeft ? (C.town.ox + C.town.w - TG.fade) * T : (C.town.ox + TG.fade) * T;
      const a = Math.min(zEdge, tEdge), b = Math.max(zEdge, tEdge); if (b < X0 || a > X1) continue;
      const gr = g.createLinearGradient(zEdge, 0, tEdge, 0); gr.addColorStop(0, tint); gr.addColorStop(1, '#ffffff');
      g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = gr; g.fillRect(a, 0, b - a, H); g.restore();
    }
  };
}
// ---- no sea under a town's trees (2026-11-20, the user circled "random blue there" by a Mossbrook roof): some of the original map's
// forest tiles have see-through corners, and where they lie on the ground layer the blue under the map showed through. A town map in the
// green lands gets a deep leafy green behind every see-through pixel (cloud towns keep their gaps: those are meant to show the sky)
{ const rb = renderMapBg;
  renderMapBg = function (M, ...rest) {
    const c = rb.call(this, M, ...rest);
    try { if (c && M && M.town && M.tileset === 1) { const g = c.getContext('2d'); g.save(); g.globalCompositeOperation = 'destination-over'; g.fillStyle = 'rgb(24,121,82)'; g.fillRect(0, 0, c.width, c.height); g.restore(); } } catch (e) {}
    return c;
  };
}

;
// ==== js/z2tint.js ====
'use strict';
// VERDANT FIELDS IN ZENONIA 2'S COLOURS (2026-11-18; the user missed our own world after the whole-Zenonia-2-maps trial: "i kind
// just wanted the esthetic of this map on our original one". From three mock-ups they chose "B: Zenonia 2's colours").
// Our generated areas keep their layout; only their colours change, matched to a real Zenonia 2 field map (map 010): the yellow-green
// grass and pines turn teal and blue-green, the brown cliffs and trunks purple-brown, and the pale sand a light stone-path tone.
// Z2TINT.chanG / chanB: a table per colour channel (0-255) from matching our area's greens / browns to map 010's; rampG / rampB:
// map 010's average green / brown at each brightness. Each colour takes half of each (mix). Pale sand goes toward a light stone path. Only the zone's ground (each background chunk, as it is painted) and its objects (a
// recoloured copy of the object atlas) change: heroes, monsters, effects, the HUD, Hearthvale and the other zones keep theirs.
const Z2TINT = Object.assign({"chanG":[[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,21,44,44,44,44,44,45,45,45,47,49,49,50,51,51,51,51,59,71,71,71,72,72,72,72,72,72,73,73,73,73,73,73,76,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,78,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,79,80,80,80,80,80,80,80,80,81,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,83,84,84,84,85,85,85,85,85,85,85,85,85,85,85,85,85,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,86,128,197,197,197,197,197,197,197,197,197,198,198,198,198,198,198,198,198,199,199,199,199,199,199,199,199,200,200,200,200,200,200,200,210,237,237,238,239,239,239,239,239,239,239,239,239,239,239,239,239,240,242,242,242,242,242,242,242,242,242,242,242,242,242,242,242,249],[1,1,1,1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,3,5,5,6,6,8,9,10,12,13,14,15,16,18,19,20,21,21,21,22,22,23,23,24,24,29,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,33,37,41,41,41,77,97,97,97,98,99,99,99,99,100,100,100,100,100,100,100,100,100,102,105,105,105,105,106,106,106,108,109,109,109,109,109,109,109,110,110,125,139,140,140,140,140,140,140,140,140,140,141,142,142,142,142,142,142,142,142,142,143,143,143,144,152,158,158,158,158,158,158,158,159,159,160,160,160,160,160,160,169,174,174,174,174,174,174,174,174,174,174,174,176,177,177,177,177,177,177,177,177,177,177,177,178,178,178,178,178,178,178,178,180,182,182,182,182,183,183,183,183,183,183,183,183,183,183,183,183,188,191,191,191,192,193,193,193,194,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,195,225,255,255,255,255,255,255,255,255,255,255,255,255],[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,4,6,6,6,6,6,7,8,9,9,9,9,9,9,9,19,31,31,31,31,31,31,32,84,110,110,111,113,113,113,113,115,116,119,121,121,121,121,121,121,128,133,133,133,133,133,136,138,144,148,148,148,148,148,148,148,149,150,150,150,150,150,151,151,162,201,201,201,201,201,201,201,202,202,203,203,203,203,203,203,203,204,204,204,204,204,204,204,204,204,204,204,204,204,204,204,204,205,205,205,205,205,206,206,206,206,206,206,206,206,206,206,206,206,206,206,206,206,206,206,206,207,207,208,208,208,208,208,208,208,219,240,240,241,242,242,244,247,248,248,249,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250,250]],"chanB":[[3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,13,48,53,55,59,61,63,67,70,73,75,75,75,75,76,76,76,77,77,77,84,87,87,87,87,87,87,87,87,87,87,87,87,88,88,88,89,90,90,90,90,91,92,92,92,92,92,92,93,94,94,94,94,94,94,94,94,94,94,94,94,95,96,96,96,96,97,97,97,98,98,98,98,98,104,110,110,110,110,110,110,110,110,114,117,117,117,117,117,117,117,117,118,118,118,118,118,118,118,127,136,136,136,136,136,136,136,137,137,137,137,137,137,137,137,137,137,137,137,137,137,137,137,137,139,142,142,142,142,142,142,142,142,142,142,142,142,142,142,142,149,157,157,157,157,157,157,157,157,158,158,158,158,158,158,158,158,159,160,160,160,160,160,160,160,167,181,181,181,181,181,181,181,187,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191,191],[0,0,0,0,0,0,0,0,0,0,0,15,31,35,36,37,37,38,40,42,44,52,56,57,57,57,57,57,58,58,58,59,60,61,61,61,61,61,62,63,64,65,65,65,65,65,66,67,72,76,76,77,77,77,77,77,77,77,77,77,77,78,78,78,78,84,90,90,90,90,90,90,90,91,91,91,91,91,91,91,91,91,91,91,91,91,91,91,91,93,95,95,95,95,95,95,95,101,107,107,107,109,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,112,113,114,114,114,114,114,114,114,114,114,114,114,114,120,134,134,134,134,134,134,134,135,135,135,135,141,168,168,169,169,170,170,170,170,170,170,170,171,171,171,171,171,171,172,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[0,0,0,0,0,0,0,0,17,26,28,30,31,32,33,33,34,35,36,37,37,39,41,41,44,45,45,45,51,55,55,55,55,55,59,62,62,62,62,63,63,65,66,69,72,72,72,72,72,73,74,75,75,75,75,75,75,86,91,91,91,91,91,91,91,92,94,96,96,96,96,96,96,96,103,109,109,109,109,109,109,109,116,132,132,132,132,132,132,132,132,133,133,133,133,133,133,133,133,133,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,134,138,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184,184]],"rampG":[[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,15,2],[0,16,1],[0,16,1],[0,16,1],[0,17,2],[0,17,2],[0,17,2],[0,18,2],[0,19,2],[0,19,2],[0,19,2],[0,21,2],[0,21,2],[0,21,2],[0,22,2],[0,22,2],[0,22,2],[0,23,2],[0,23,2],[0,24,2],[0,24,2],[0,32,3],[0,32,3],[0,32,3],[0,32,3],[0,32,3],[0,32,3],[0,32,3],[0,32,3],[0,32,3],[0,32,2],[0,35,4],[0,35,4],[0,35,4],[0,35,4],[0,43,5],[0,43,6],[0,43,6],[0,43,6],[12,103,38],[12,102,38],[12,102,39],[12,102,38],[12,102,38],[12,102,38],[12,102,38],[10,105,40],[10,106,39],[12,106,39],[11,107,38],[12,107,38],[12,106,39],[12,107,38],[16,108,41],[15,108,41],[17,107,47],[17,107,47],[17,107,47],[17,107,47],[16,107,46],[15,108,44],[55,134,79],[54,135,78],[52,137,75],[52,137,75],[52,137,75],[50,138,86],[51,138,85],[50,138,85],[51,138,84],[51,138,84],[52,138,84],[51,138,84],[52,138,84],[54,136,86],[54,136,87],[45,152,120],[45,152,119],[51,153,113],[50,155,114],[50,154,116],[51,154,116],[52,154,116],[52,154,115],[52,154,115],[51,155,114],[50,155,115],[51,155,111],[51,155,111],[51,156,111],[51,156,111],[54,174,137],[54,174,137],[56,177,143],[56,177,141],[57,177,140],[57,177,140],[57,177,140],[58,177,139],[57,177,140],[65,174,135],[65,174,135],[63,175,137],[63,175,138],[61,176,139],[61,176,138],[58,176,142],[59,177,139],[58,177,141],[58,177,140],[72,179,135],[75,179,135],[76,179,135],[76,179,135],[76,179,135],[76,179,136],[76,179,136],[76,179,136],[76,179,135],[77,178,135],[76,179,134],[75,179,135],[75,179,135],[73,181,133],[72,181,138],[77,181,138],[77,181,139],[77,181,138],[77,181,138],[77,181,138],[83,188,142],[83,188,141],[83,188,141],[83,188,141],[83,188,141],[84,188,140],[82,189,139],[84,188,137],[86,188,137],[86,188,138],[85,188,141],[85,188,141],[85,188,141],[85,188,141],[90,186,140],[89,186,140],[81,194,148],[81,194,148],[81,194,148],[85,192,146],[85,193,146],[84,193,146],[84,193,146],[84,193,146],[84,193,146],[84,193,146],[84,193,147],[83,195,148],[83,195,148],[83,194,148],[82,195,149],[82,195,149],[82,195,149],[85,194,147],[88,193,144],[86,194,145],[85,194,146],[85,194,146],[85,194,146],[86,194,145],[86,194,145],[85,194,147],[88,193,147],[90,192,145],[86,194,143],[86,194,143],[88,193,144],[91,192,142],[91,192,142],[90,192,142],[90,193,142],[90,193,141],[90,193,142],[89,193,143],[89,193,144],[89,193,145],[89,193,144],[145,248,185],[146,247,185],[146,247,184],[147,247,183],[147,247,183],[147,247,183],[147,247,188],[146,248,188],[146,248,189],[147,248,188],[146,249,186],[146,249,188],[146,249,188],[146,249,188],[148,248,189],[149,248,189],[153,248,188],[153,248,188],[153,248,188],[153,248,188],[154,247,187],[155,247,187],[177,250,173],[178,249,174],[178,249,174],[178,249,174],[179,251,173],[179,251,173],[179,251,173],[179,251,173],[179,251,173],[179,251,173],[179,251,173],[250,254,200],[250,254,200],[250,254,200],[250,254,200],[250,254,200],[250,254,200],[250,254,200],[250,254,200],[250,254,200]],"rampB":[[50,30,37],[50,30,37],[50,30,37],[50,30,37],[50,30,37],[50,30,37],[50,30,37],[50,30,37],[50,30,37],[50,30,37],[50,30,37],[50,30,37],[50,30,37],[50,31,37],[59,38,40],[60,38,40],[62,39,40],[63,40,41],[65,41,41],[67,43,42],[68,44,42],[69,45,43],[70,46,43],[73,48,44],[74,49,44],[74,49,44],[88,58,50],[88,59,50],[89,59,50],[89,59,50],[89,59,50],[89,59,51],[90,60,54],[92,63,58],[92,63,58],[92,63,58],[92,63,58],[92,63,58],[92,63,58],[92,63,58],[92,63,58],[92,63,58],[93,64,69],[93,64,69],[93,64,70],[93,64,70],[94,65,72],[94,65,72],[94,65,72],[94,65,72],[94,65,72],[96,66,75],[97,66,75],[97,66,75],[96,67,76],[96,67,76],[96,67,76],[96,67,76],[96,67,76],[96,68,76],[96,68,76],[96,68,76],[108,77,94],[108,77,94],[109,78,94],[109,78,94],[110,77,95],[110,77,95],[110,77,95],[110,77,95],[110,77,95],[110,77,95],[110,77,95],[110,77,96],[110,78,96],[110,78,97],[110,78,97],[110,78,96],[110,78,96],[110,78,97],[110,78,97],[129,90,103],[129,90,103],[129,90,103],[129,90,103],[129,90,103],[131,91,103],[131,91,103],[132,91,103],[132,91,103],[136,94,106],[136,94,107],[136,94,107],[136,94,107],[136,94,107],[136,94,107],[136,94,107],[136,94,107],[136,94,107],[136,95,108],[136,95,108],[136,95,107],[136,95,107],[136,95,107],[136,95,107],[136,95,107],[136,95,107],[136,95,107],[136,95,107],[136,95,107],[142,97,109],[142,97,109],[141,98,108],[156,111,108],[156,112,108],[157,111,108],[157,111,108],[158,111,108],[158,111,107],[158,111,108],[157,112,109],[157,112,109],[157,112,109],[157,112,109],[157,112,109],[157,112,110],[157,112,111],[158,112,110],[158,112,110],[158,112,110],[158,112,110],[158,112,110],[158,112,110],[159,113,111],[159,113,111],[159,113,111],[159,113,110],[160,113,110],[160,113,110],[159,113,110],[159,113,110],[160,113,110],[160,113,110],[175,133,130],[175,133,130],[175,133,130],[175,133,130],[175,133,130],[175,134,131],[175,134,131],[176,134,131],[176,134,131],[177,134,131],[177,134,131],[177,134,131],[177,134,131],[177,134,131],[177,134,131],[177,134,131],[177,134,131],[184,160,127],[184,160,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127],[184,161,127]]}, { zones: [0], sand: [214, 222, 196, 0.45], shadow: '#06302e', mix: 0.5 });
const Z2T_CACHE = new Map(), Z2T_FADE = 8 * 16;   // (the fade past the zone's ends: the river and a few tiles of the town, 2026-11-19)
function z2TintPx(r, g, b) {   // one colour -> its Zenonia 2 colour (packed rgb, cached: the art has few colours)
  const key = (r << 16) | (g << 8) | b, hit = Z2T_CACHE.get(key); if (hit !== undefined) return hit;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, v = mx / 255, s = mx ? d / mx : 0;
  let h = 0; if (d) h = (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
  let o = key;
  const blend = (C, R) => { const l = Math.round(r * 0.299 + g * 0.587 + b * 0.114), q = R[l], k = Z2TINT.mix;   // half the colour-by-channel match (the mock-up's
    return (Math.round(C[0][r] * (1 - k) + q[0] * k) << 16) | (Math.round(C[1][g] * (1 - k) + q[1] * k) << 8) | Math.round(C[2][b] * (1 - k) + q[2] * k); };   // look), half Zenonia 2's green at that brightness (no stray yellow-greens)
  if (h > 35 && h < 70 && s < 0.35 && v > 0.8) { const S = Z2TINT.sand, k = S[3]; o = (Math.round(r * (1 - k) + S[0] * k) << 16) | (Math.round(g * (1 - k) + S[1] * k) << 8) | Math.round(b * (1 - k) + S[2] * k); }
  else if (h > 55 && h < 175 && s > 0.18) o = blend(Z2TINT.chanG, Z2TINT.rampG);
  else if ((h < 45 || h > 300) && s > 0.2 && v < 0.75) o = blend(Z2TINT.chanB, Z2TINT.rampB);
  Z2T_CACHE.set(key, o); return o;
}
// B14 (2026-11-27): the pixels are read 4 bytes at a time, and a run of one colour (most of a tile) reuses the last answer
// instead of the cache lookup. The same colours come out. (Little-endian machines only, which is every phone and PC the game
// runs on; anything else takes the byte loop below.)
const Z2T_LE = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
function z2TintData(d) {
  if (Z2T_LE && d.byteOffset % 4 === 0) {
    const u = new Uint32Array(d.buffer, d.byteOffset, d.length >> 2);
    let pin = -1, pout = 0;
    for (let i = 0; i < u.length; i++) {
      const p = u[i]; if ((p >>> 24) < 8) continue;
      if (p === pin) { u[i] = pout; continue; }
      const o = z2TintPx(p & 255, (p >>> 8) & 255, (p >>> 16) & 255);
      pin = p; pout = ((p & 0xff000000) | ((o & 255) << 16) | (o & 0xff00) | (o >>> 16)) >>> 0; u[i] = pout;
    }
    return;
  }
  z2TintData0(d);
}
function z2TintData0(d) { for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 8) continue; const o = z2TintPx(d[i], d[i + 1], d[i + 2]); d[i] = o >> 16; d[i + 1] = (o >> 8) & 255; d[i + 2] = o & 255; } }
// the stretches of the world in these colours, in px: each zone's regions (not its towns), with the bridges and rivers between them
let Z2T_SPANS = null;
function z2Spans() {
  if (Z2T_SPANS) return Z2T_SPANS;
  const T = WG_T, on = r => r && Z2TINT.zones.includes(r.zone) && !r.town, R = REGIONS.slice().sort((a, b) => a.ox - b.ox), out = [];
  for (let i = 0; i < R.length; i++) { if (!on(R[i])) continue; let x0 = R[i].ox * T, x1 = (R[i].ox + R[i].w) * T; const prev = out[out.length - 1];
    if (prev && on(R[i - 1])) prev[1] = x1; else out.push([x0, x1]); }
  return (Z2T_SPANS = out);
}
const z2At = x => z2Spans().some(([a, b]) => x >= a && x < b);
// the ground: a chunk of background, recoloured where it lies in the zone, once, as it is painted
// PHONE FRAME WORK (2026-11-28): inside world.js's chunk job (chunkPixelSteps), a band of rows at a time on the chunk's CPU
// canvas (at most Z2T_BAND pixels a step; J.sync: the whole height at once), the same colours as the old one-go pass. Each
// stretch's recoloured pixels are kept for the passes after this one (J.px: fieldgrass.js lays its grass on them).
const Z2T_BAND = 65536;
{ const needs = chunkNeedsPixels;
  chunkNeedsPixels = function (bg, ch) { return needs(bg, ch) || z2Spans().some(([a, b]) => a - Z2T_FADE < ch.x + ch.w && b + Z2T_FADE > ch.x); };
  const base = chunkPixelSteps;
  chunkPixelSteps = function* (bg, ch, J) {
    yield* base(bg, ch, J);
    const g = J.g, H = J.c.height;
    for (const [a, b] of z2Spans()) {
      const x0 = Math.max(a, ch.x), x1 = Math.min(b, ch.x + ch.w); if (x1 <= x0) continue;
      // (ROUND 2: read and recoloured in separate steps. A read waits on the graphics card (~1 ms here however small), so the
      // pixels are read in big bands (world.js bgTune 'z2r'); the recolouring is the CPU's alone, in bands of bgTune 'z2t' (about
      // BG_TUNE.ms each on this device). A stretch over the whole chunk is not put back on the work canvas: world.js puts the kept
      // pixels (J.px) on the graphics card's canvas, and the work canvas is not read again. The same colours: each pixel is
      // recoloured on its own.)
      const w = x1 - x0, keep = x0 === ch.x && w === ch.w, tune = typeof bgTuneSize === 'function';
      let all = null;
      if (J.sync || !tune) {
        const rows = J.sync ? H : Math.max(8, Math.floor(Z2T_BAND / w));
        for (let y = 0; y < H; y += rows) {
          const h = Math.min(rows, H - y), id = g.getImageData(x0 - ch.x, y, w, h);
          z2TintData(id.data); if (!keep) g.putImageData(id, x0 - ch.x, y);
          if (h === H) all = id.data; else { if (!all) all = new Uint8ClampedArray(w * H * 4); all.set(id.data, y * w * 4); }
          if (!J.sync) yield;
        }
      } else {
        all = new Uint8ClampedArray(w * H * 4);
        for (let yr = 0, yt = 0; yt < H;) {
          if (yt >= yr) {
            const h = Math.min(H - yr, Math.max(1, Math.floor(bgTuneSize('z2r') / w)));
            all.set(g.getImageData(x0 - ch.x, yr, w, h).data, yr * w * 4); yr += h;
            bgTuneMark('z2r', w * h); yield; continue;
          }
          const h = Math.min(yr - yt, Math.max(1, Math.floor(bgTuneSize('z2t') / w))), band = new Uint8ClampedArray(all.buffer, yt * w * 4, h * w * 4);
          z2TintData(band); if (!keep) g.putImageData(new ImageData(band, w, h), x0 - ch.x, yt); yt += h;
          bgTuneMark('z2t', w * h); yield;
        }
      }
      (J.px = J.px || []).push({ x0, w, H, d: all });
    }
    // past each end of the stretch (over the river and into the town) the colours fade back to the town's own over Z2T_FADE px
    for (const [a, b] of z2Spans()) for (const [f0, dir] of [[a - Z2T_FADE, 1], [b, -1]]) {
      const x0 = Math.max(f0, ch.x), x1 = Math.min(f0 + Z2T_FADE, ch.x + ch.w); if (x1 <= x0) continue;
      const wd = x1 - x0, tune = typeof bgTuneSize === 'function';
      for (let y = 0, rows = 0; y < H; y += rows) {
        rows = J.sync ? H : Math.max(1, Math.floor((tune ? bgTuneSize('z2f') : Z2T_BAND) / wd));
        const h = Math.min(rows, H - y), id = g.getImageData(x0 - ch.x, y, wd, h), d = id.data;
        for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 8) continue; const px = x0 + ((i >> 2) % wd), k = dir > 0 ? (px - f0) / Z2T_FADE : 1 - (px - f0) / Z2T_FADE, o = z2TintPx(d[i], d[i + 1], d[i + 2]);
          d[i] += ((o >> 16) - d[i]) * k; d[i + 1] += (((o >> 8) & 255) - d[i + 1]) * k; d[i + 2] += ((o & 255) - d[i + 2]) * k; }
        g.putImageData(id, x0 - ch.x, y);
        if (!J.sync) { if (tune) bgTuneMark('z2f', wd * h); yield; }
      }
    }
  };
}
// the objects: trees, rocks, crates... cut from a recoloured copy of the atlas when they stand in the zone
let Z2T_ATLAS = null;
{ const base = objAtlas;
  objAtlas = function (o) {
    if (o._z2 === undefined) o._z2 = !!(window.GAME && GAME.world && GAME.world.overworld && z2At(o.x));
    if (!o._z2) return base(o);
    if (Z2T_ATLAS) return Z2T_ATLAS;
    const im = img(D.objects.img); if (!im || !im.complete || !im.naturalWidth) return im;
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    try { const id = g.getImageData(0, 0, c.width, c.height); z2TintData(id.data); g.putImageData(id, 0, 0); } catch (e) { return im; }
    return (Z2T_ATLAS = c);
  };
}
// the drifting cloud shadows: their dark green (#0d3a12, at 17%) read as yellow-green patches on teal grass; here a dark teal
function z2CloudArt(reg, S) {
  if (!reg || !Z2TINT.zones.includes(reg.zone) || reg.town) return null;
  if (!S.z2) { const c = document.createElement('canvas'); c.width = S.c.width; c.height = S.c.height; const g = c.getContext('2d'); g.drawImage(S.c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = Z2TINT.shadow; g.fillRect(0, 0, c.width, c.height); S.z2 = c; }
  return S.z2;
}

;
// ==== js/fieldgrass.js ====
'use strict';
// VERDANT FIELDS GRASS (2026-11-28). From the ground mock-ups (_mockups/ground_combined.jpg) the user chose the middle row,
// "A+B+C" at full strength: the beginner zone's one flat mint grass gets
//   A  soft teal / sunny yellow-green patches (noise at ~130 px), tufts and flower trios;
//   B  sun-and-shade pools (noise at ~180 px) with a soft shadow beside each tree (object bank '001'), clover and pebbles;
//   C  broad gentle bands, fine 2-3 px grass blades and little plus-shaped wildflowers where a third noise is high.
// Only grass-coloured pixels change (hue about 118-162): sand, paths, water, cliffs and the objects drawn over the ground keep
// theirs. Nothing moves and nothing is saved: everything comes from hashed world positions, so a chunk looks the same on every
// visit and two chunks meet without a seam.
// HOW IT HOOKS IN: on the ground chunks only, once per painted chunk, as a pass of world.js's chunk job (chunkPixelSteps) right
// after z2tint.js recolours the chunk: z2tint hands over the recoloured pixels it read (J.px), and the grass is laid on them and
// put back a band at a time (see THE HOOK below). Chunks are painted in idle time, a slice at a time (world.js bgIdlePaint), so
// this never runs in a walking frame unless a chunk comes into view unpainted.
// Not in Hearthvale or the other towns (zone -1 / town regions), not in the other zones, caves or houses (they have no chunks).
const FGRASS = {
  zone: 0,
  // the mint the Verdant Fields grass tiles have after z2tint (#6dd199): small things are painted only on it
  base: '#6dd199',
  // one hue level, in degrees (+ toward teal, - toward sunny yellow-green), and one light level (HSL lightness)
  hStep: 4, lStep: 0.022, hMin: -2, hMax: 2, lMin: -3, lMax: 2,
  // A: patch noise (scale, strength in levels); B: sun-and-shade noise; C: broad bands (period px, strength)
  aScale: 130, aGain: 8.5, bScale: 180, bGain: 11, cPeriod: 520, cHue: 0.55, cLight: 0.5,
  // the soft shadow beside each tree: an ellipse centred (x + 15, bottom + 3), radii 21 x 8, up to this many levels darker
  shadow: [15, 3, 21, 8, 3, 0.5],
  // small things: one 10 px cell in this many gets one (if every pixel under it is the base mint)
  cell: 10, cellRate: 0.07,
  // fine detail: a 5 px cell; at most this share of cells, where the third noise (scale) is above its threshold
  fine: 5, fineRate: 0.3, fineScale: 90, fineFrom: 0.5,
  // the last measured costs (ms), for tests
  last: null
};
const FG_BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const FG_LEVELS_H = FGRASS.hMax - FGRASS.hMin + 1, FG_LEVELS_L = FGRASS.lMax - FGRASS.lMin + 1;
// a packed pixel (as Uint32 on a little-endian machine: 0xAABBGGRR) from '#rrggbb'
function fgPack(hex) { const n = parseInt(hex.slice(1), 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >>> 16)) >>> 0; }
const FG_BASE = fgPack(FGRASS.base);
function fgHash(x, y, s) {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(s | 0, 0x3c6ef372);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// value noise, two octaves, 0..1 (mostly 0.25-0.75), from world px
function fgNoise1(x, y, sc, s) {
  const fx = x / sc, fy = y / sc, ix = Math.floor(fx), iy = Math.floor(fy);
  let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
  const a = fgHash(ix, iy, s), b = fgHash(ix + 1, iy, s), c = fgHash(ix, iy + 1, s), d = fgHash(ix + 1, iy + 1, s);
  return a + (b - a) * tx + (c - a + (d - c - b + a) * tx) * ty;
}
function fgNoise(x, y, sc, s) { return (fgNoise1(x, y, sc, s) + 0.45 * fgNoise1(x + 517, y - 311, sc * 0.5, s + 7)) / 1.45; }
// each grass colour's 30 versions (hue level x light level), worked out once per colour; null for every other colour
const FG_TABLES = new Map();
function fgRgb2Hsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  const h = (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
  return [h, s, l];
}
function fgHsl2Rgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, hp = (((h % 360) + 360) % 360) / 60, x = c * (1 - Math.abs(hp % 2 - 1)), m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (hp < 1) { r = c; g = x; } else if (hp < 2) { r = x; g = c; } else if (hp < 3) { g = c; b = x; }
  else if (hp < 4) { g = x; b = c; } else if (hp < 5) { r = x; b = c; } else { r = c; b = x; }
  const k = v => Math.max(0, Math.min(255, Math.round((v + m) * 255)));
  return [k(r), k(g), k(b)];
}
function fgTable(p) {
  let t = FG_TABLES.get(p); if (t !== undefined) return t;
  t = null;
  if ((p >>> 24) >= 8) {
    const r = p & 255, g = (p >>> 8) & 255, b = (p >>> 16) & 255, [h, s, l] = fgRgb2Hsl(r, g, b);
    if (h >= 118 && h <= 162 && s > 0.2 && l > 0.15 && l < 0.92) {
      t = new Uint32Array(FG_LEVELS_H * FG_LEVELS_L); const a = p & 0xff000000;
      for (let i = 0; i < FG_LEVELS_H; i++) for (let j = 0; j < FG_LEVELS_L; j++) {
        const hl = i + FGRASS.hMin, ll = j + FGRASS.lMin;
        if (!hl && !ll) { t[i * FG_LEVELS_L + j] = p; continue; }
        const o = fgHsl2Rgb(h + hl * FGRASS.hStep, s, Math.max(0, Math.min(1, l + ll * FGRASS.lStep)));
        t[i * FG_LEVELS_L + j] = (a | (o[2] << 16) | (o[1] << 8) | o[0]) >>> 0;
      }
    }
  }
  FG_TABLES.set(p, t); return t;
}
// the little pictures painted into the ground: [dx, dy, colour index] and their colours
const FG_ART = {
  tuft: { w: 5, h: 3, px: [[1, 0, 0], [3, 0, 1], [0, 1, 0], [1, 1, 0], [3, 1, 0], [1, 2, 0], [2, 2, 0], [3, 2, 0]], col: ['#4aa877', '#8fe2b2'] },
  trio: { w: 6, h: 5, px: [[1, 0, 0], [0, 1, 0], [1, 1, 1], [2, 1, 0], [1, 2, 0], [4, 2, 2], [3, 3, 2], [5, 3, 2], [4, 4, 2], [4, 3, 1]], col: ['#f7f4dc', '#f2c96a', '#f9f1e8'] },
  clover: { w: 5, h: 4, px: [[0, 0, 0], [1, 0, 0], [3, 0, 0], [4, 0, 0], [0, 1, 0], [1, 1, 1], [3, 1, 1], [4, 1, 0], [1, 2, 0], [2, 2, 0], [3, 2, 0], [2, 3, 2]], col: ['#45a46c', '#66c48b', '#3d8f60'] },
  pebbles: { w: 6, h: 3, px: [[0, 0, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1], [2, 1, 2], [4, 1, 0], [4, 2, 1], [5, 2, 2]], col: ['#cfd6cf', '#97a39d', '#6e7c77'] },
  bladeA: { w: 3, h: 2, px: [[0, 0, 0], [2, 0, 0], [1, 1, 0]], col: ['#4ba987'] },
  bladeB: { w: 2, h: 3, px: [[1, 0, 0], [0, 1, 0], [0, 2, 0]], col: ['#8ee3b0'] },
  bladeC: { w: 1, h: 2, px: [[0, 0, 0], [0, 1, 0]], col: ['#4fae7d'] },
  white: { w: 3, h: 3, px: [[1, 0, 0], [0, 1, 0], [1, 1, 1], [2, 1, 0], [1, 2, 0]], col: ['#f8f8ee', '#f5d75a'] },
  butter: { w: 3, h: 3, px: [[1, 0, 0], [0, 1, 0], [1, 1, 1], [2, 1, 0], [1, 2, 0]], col: ['#f7d64a', '#fff6c8'] },
  pink: { w: 3, h: 3, px: [[1, 0, 0], [0, 1, 0], [1, 1, 1], [2, 1, 0], [1, 2, 0]], col: ['#f3a9c6', '#fff0d0'] },
  lilac: { w: 3, h: 3, px: [[1, 0, 0], [0, 1, 0], [1, 1, 1], [2, 1, 0], [1, 2, 0]], col: ['#c4a8ef', '#fff0d0'] }
};
for (const k in FG_ART) FG_ART[k].c32 = FG_ART[k].col.map(fgPack);
const FG_SMALL = [['tuft', 0.35], ['trio', 0.15], ['clover', 0.25], ['pebbles', 0.25]];
const FG_FINE = [['bladeA', 0.35], ['bladeB', 0.15], ['bladeC', 0.15], ['white', 0.1], ['butter', 0.08], ['pink', 0.06], ['lilac', 0.06]];
function fgPick(list, r) { for (const [k, p] of list) { if (r < p) return FG_ART[k]; r -= p; } return FG_ART[list[0][0]]; }
// paints one picture at data (lx, ly) if every pixel it covers is the base mint and it lies wholly inside the data
function fgStamp(u, w, lx0, lx1, Y0, Y1, a, lx, ly) {
  if (lx < lx0 || ly < Y0 || lx + a.w > lx1 || ly + a.h > Y1) return false;
  for (const q of a.px) if (u[(ly + q[1]) * w + lx + q[0]] !== FG_BASE) return false;
  for (const q of a.px) u[(ly + q[1]) * w + lx + q[0]] = a.c32[q[2]];
  return true;
}
// the stretches of the world it covers, in px: the zone's regions (not its towns), with the rivers between them
let FG_SPANS = null;
// (time spent in each step of the last pass, ms: grid, shadows, blocks, small things, fine detail, colours)
const FG_T = [0, 0, 0, 0, 0, 0];
function fgSpans() {
  if (FG_SPANS) return FG_SPANS;
  const T = WG_T, on = r => r && r.zone === FGRASS.zone && !r.town, R = REGIONS.slice().sort((a, b) => a.ox - b.ox), out = [];
  for (let i = 0; i < R.length; i++) {
    if (!on(R[i])) continue;
    const x0 = R[i].ox * T, x1 = (R[i].ox + R[i].w) * T, prev = out[out.length - 1];
    if (prev && on(R[i - 1])) prev[1] = x1; else out.push([x0, x1]);
  }
  return (FG_SPANS = out);
}
// the rows that hold land between world x0 and x1 (the maps and their side areas, with a margin for the shore lines)
function fgRows(x0, x1, H) {
  const T = WG_T; let y0 = H, y1 = 0;
  for (const r of REGIONS) for (const q of [r, ...(r.subs || [])]) {
    if (q.ox * T >= x1 || (q.ox + q.w) * T <= x0) continue;
    y0 = Math.min(y0, q.oy * T - 16); y1 = Math.max(y1, (q.oy + q.h) * T + 16);
  }
  y0 = Math.max(0, y0 & ~7); y1 = Math.min(H, (y1 + 7) & ~7);
  return y1 > y0 ? [y0, y1] : null;
}
// the trees standing near world x0..x1 (bank '001'), for their shadows
function fgTrees(bg, x0, x1) {
  const w = window.GAME && GAME.world;
  if (!w || !w.overworld || (bg && w.bg && w.bg !== bg) || !Array.isArray(w.objects)) return [];
  // (the trees sorted into 512 px columns once per object list: the list has ~37,000 objects)
  const L = w.objects;
  if (FG_TREES.list !== L || FG_TREES.n !== L.length) {
    FG_TREES.list = L; FG_TREES.n = L.length; FG_TREES.cols = new Map();
    for (const o of L) if (o && o.bank === '001') { const k = Math.floor(o.x / 512); let a = FG_TREES.cols.get(k); if (!a) FG_TREES.cols.set(k, a = []); a.push(o); }
  }
  const out = [];
  for (let k = Math.floor((x0 - 60) / 512); k <= Math.floor((x1 + 40) / 512); k++) for (const o of FG_TREES.cols.get(k) || []) if (o.x > x0 - 60 && o.x < x1 + 40) out.push(o);
  return out;
}
const FG_TREES = { list: null, n: 0, cols: null };
// PHONE COSTS (2026-11-28): the grass colours are looked up in a small typed hash (FG_HK / FG_HV) whose values point into one flat
// table of versions (FG_TT, 30 per colour), instead of a Map lookup at every change of colour along a row. Same colours out.
const FG_HSIZE = 8192, FG_HK = new Uint32Array(FG_HSIZE), FG_HV = new Int32Array(FG_HSIZE).fill(-2);
let FG_TT = new Uint32Array(FG_LEVELS_H * FG_LEVELS_L * 512), FG_TN = 0, FG_HC = 0;
// the offset of colour p's versions in FG_TT, or -1 for a colour that is not grass
function fgTIdx(p) {
  let h = Math.imul(p, 0x9e3779b1) >>> 19;
  for (;;) {
    const v = FG_HV[h];
    if (v === -2) break;
    if (FG_HK[h] === p) return v;
    h = (h + 1) & (FG_HSIZE - 1);
  }
  const t = fgTable(p);
  let o = -1;
  if (t) {
    if (FG_TN + t.length > FG_TT.length) { const n = new Uint32Array(FG_TT.length * 2); n.set(FG_TT); FG_TT = n; }
    o = FG_TN; FG_TT.set(t, o); FG_TN += t.length;
  }
  FG_HK[h] = p; FG_HV[h] = o; FG_HC++;
  return o;
}
// (cleared between passes when it fills up; never during one, so offsets held by a pass stay good)
function fgTReset() { if (FG_HC > FG_HSIZE * 0.6) { FG_HV.fill(-2); FG_HC = 0; FG_TN = 0; } }
// THE PASS: u = the pixels (Uint32, 0xAABBGGRR) of world px x0..x0+w by rows 0..H (a chunk is the world's full height);
// only the part inside the zone's stretches changes.
function fgPass(u, x0, w, H, bg) {
  const t0 = performance.now(), F = FGRASS;
  for (const [a, b] of fgSpans()) {
    const s0 = Math.max(a, x0), s1 = Math.min(b, x0 + w); if (s1 <= s0) continue;
    const rows = fgRows(s0, s1, H); if (!rows) continue;
    fgPart(u, x0, w, s0 - x0, s1 - x0, rows[0], rows[1], bg);
  }
  F.last = { ms: +(performance.now() - t0).toFixed(2), fast: !!(typeof SET !== 'undefined' && SET.fast), parts: FG_T.map(v => +v.toFixed(2)) };
  FG_T.fill(0);
}
// THE PREPARATION of one stretch, world px X0..X1 (even) by Y0..Y1 (multiples of 8): each 2 x 2 block's levels and the list of
// small things to stamp. Needs no pixels, so it is worked out ahead in idle time, a slice at a time (fgPrep is a generator: it
// stops at a row's end once performance.now() passes FG_DL), and kept in FG_PRE until the chunk is painted.
const FG_PRE = new Map();
let FG_DL = Infinity;
const FG_ARTS = Object.values(FG_ART);
function* fgPrep(X0, X1, Y0, Y1, bg) {
  let tp = performance.now();
  const F = FGRASS, bw = (X1 - X0) >> 1, bh = (Y1 - Y0) >> 1;
  // 1) hue and light, in levels, on a world-aligned 8 px grid (the noises are far broader than 8 px)
  const gx0 = Math.floor(X0 / 8), gx1 = Math.ceil(X1 / 8) + 1, gy0 = Y0 >> 3, gy1 = (Y1 >> 3) + 1, gw = gx1 - gx0 + 1;
  const GH = new Float32Array(gw * (gy1 - gy0 + 1)), GL = new Float32Array(GH.length);
  const k2 = 2 * Math.PI / F.cPeriod;
  for (let j = gy0; j <= gy1; j++) {
    for (let i = gx0; i <= gx1; i++) {
      const X = i * 8, Y = j * 8, n = (j - gy0) * gw + (i - gx0);
      const C = Math.sin((X * 0.8 + Y * 0.45) * k2) * 0.6 + Math.sin((X * 0.23 - Y * 0.7) * k2 * 0.7 + 1.3) * 0.4;
      GH[n] = (fgNoise(X, Y, F.aScale, 11) - 0.5) * F.aGain + C * F.cHue;
      GL[n] = (fgNoise(X, Y, F.bScale, 23) - 0.5) * F.bGain + C * F.cLight;
    }
    if (performance.now() > FG_DL) { FG_T[0] += performance.now() - tp; yield; tp = performance.now(); }
  }
  FG_T[0] += performance.now() - tp; tp = performance.now();
  // 2) the trees' soft shadows, per 2 x 2 block
  const shade = new Float32Array(bw * bh), S = F.shadow;
  for (const o of fgTrees(bg, X0, X1)) {
    const cx = o.x + S[0], cy = o.bottom + S[1];
    const bx0 = Math.max(0, Math.floor((cx - S[2] - X0) / 2)), bx1 = Math.min(bw - 1, Math.ceil((cx + S[2] - X0) / 2));
    const by0 = Math.max(0, Math.floor((cy - S[3] - Y0) / 2)), by1 = Math.min(bh - 1, Math.ceil((cy + S[3] - Y0) / 2));
    for (let by = by0; by <= by1; by++) for (let bx = bx0; bx <= bx1; bx++) {
      const dx = (X0 + bx * 2 + 1 - cx) / S[2], dy = (Y0 + by * 2 + 1 - cy) / S[3], d = dx * dx + dy * dy;
      if (d < 1) { const k = 1 - d; shade[by * bw + bx] = Math.max(shade[by * bw + bx], k * (2 - k)); }
    }
  }
  FG_T[1] += performance.now() - tp;
  if (performance.now() > FG_DL) yield;
  tp = performance.now();
  // 3) each 2 x 2 block's levels, snapped to whole levels through a 4 x 4 Bayer pattern (pixel-art edges, not smooth)
  const blk = new Uint8Array(bw * bh), ti = new Int32Array(bw), tf = new Float32Array(bw);
  for (let bx = 0; bx < bw; bx++) { const f = (X0 + bx * 2 + 1) / 8 - gx0; ti[bx] = f | 0; tf[bx] = f - (f | 0); }
  for (let by = 0; by < bh; by++) {
    const Y = Y0 + by * 2, fy = (Y + 1) / 8 - gy0, j = fy | 0, s = fy - j, r0 = j * gw, r1 = r0 + gw, wy = (Y >> 1) & 3;
    for (let bx = 0; bx < bw; bx++) {
      const i = ti[bx], t = tf[bx], wx = ((X0 >> 1) + bx) & 3;
      const h0 = GH[r0 + i] + (GH[r0 + i + 1] - GH[r0 + i]) * t, h1 = GH[r1 + i] + (GH[r1 + i + 1] - GH[r1 + i]) * t;
      const l0 = GL[r0 + i] + (GL[r0 + i + 1] - GL[r0 + i]) * t, l1 = GL[r1 + i] + (GL[r1 + i + 1] - GL[r1 + i]) * t;
      const sh = shade[by * bw + bx];
      const hv = h0 + (h1 - h0) * s + sh * S[5], lv = l0 + (l1 - l0) * s - sh * S[4];
      const th = (FG_BAYER[wy * 4 + wx] + 0.5) / 16, tl = (FG_BAYER[((wy + 2) & 3) * 4 + ((wx + 1) & 3)] + 0.5) / 16;
      let hl = Math.floor(hv + th), ll = Math.floor(lv + tl);
      hl = hl < F.hMin ? F.hMin : hl > F.hMax ? F.hMax : hl; ll = ll < F.lMin ? F.lMin : ll > F.lMax ? F.lMax : ll;
      blk[by * bw + bx] = (hl - F.hMin) * FG_LEVELS_L + (ll - F.lMin);
    }
    if ((by & 15) === 15 && performance.now() > FG_DL) { FG_T[2] += performance.now() - tp; yield; tp = performance.now(); }
  }
  FG_T[2] += performance.now() - tp; tp = performance.now();
  // 4) where the small things go, in the order they are stamped: on a 10 px grid (A: tufts, flower trios; B: clover, pebbles),
  //    then the fine detail (C) on a 5 px grid; only those wholly inside this stretch (one across a chunk's edge is left out on
  //    both sides). Each entry: world x, world y, picture. Whether it is stamped (every pixel under it the base mint) is checked
  //    on the pixels when the chunk is painted.
  let st = new Int32Array(3 * 1024), sn = 0;
  const put = (x, y, a) => { if (sn + 3 > st.length) { const n = new Int32Array(st.length * 2); n.set(st); st = n; } st[sn++] = x; st[sn++] = y; st[sn++] = FG_ARTS.indexOf(a); };
  const inside = (a, px, py) => px >= X0 && py >= Y0 && px + a.w <= X1 && py + a.h <= Y1;
  const cs = F.cell, cx0 = Math.ceil(X0 / cs), cx1 = Math.floor(X1 / cs), cy0 = Math.ceil(Y0 / cs), cy1 = Math.floor(Y1 / cs);
  for (let cy = cy0; cy < cy1; cy++) for (let cx = cx0; cx < cx1; cx++) {
    if (fgHash(cx, cy, 101) >= F.cellRate) continue;
    const a = fgPick(FG_SMALL, fgHash(cx, cy, 102));
    const px = cx * cs + Math.floor(fgHash(cx, cy, 103) * (cs - a.w + 1)), py = cy * cs + Math.floor(fgHash(cx, cy, 104) * (cs - a.h + 1));
    if (inside(a, px, py)) put(px, py, a);
  }
  FG_T[3] += performance.now() - tp; tp = performance.now();
  const fine = sn;
  // (PERFORMANCE = Fast: no fine detail, if it ever costs too much on a phone; see FGRASS.last)
  {
    const fs = F.fine, fx0 = Math.ceil(X0 / fs), fx1 = Math.floor(X1 / fs), fy0 = Math.ceil(Y0 / fs), fy1 = Math.floor(Y1 / fs);
    for (let cy = fy0; cy < fy1; cy++) {
      for (let cx = fx0; cx < fx1; cx++) {
        const r = fgHash(cx, cy, 201); if (r >= F.fineRate) continue;
        const n = fgNoise1(cx * fs, cy * fs, F.fineScale, 31), dens = Math.min(1, Math.max(0, (n - F.fineFrom) / 0.25)) * F.fineRate;
        if (r >= dens) continue;
        const a = fgPick(FG_FINE, fgHash(cx, cy, 202));
        const px = cx * fs + Math.floor(fgHash(cx, cy, 203) * (fs - a.w + 1)), py = cy * fs + Math.floor(fgHash(cx, cy, 204) * (fs - a.h + 1));
        if (inside(a, px, py)) put(px, py, a);
      }
      if ((cy & 15) === 15 && performance.now() > FG_DL) { FG_T[4] += performance.now() - tp; yield; tp = performance.now(); }
    }
  }
  FG_T[4] += performance.now() - tp;
  return { blk, st, sn, fine };
}
// a preparation worked out in one go (FG_DL lifted for it)
function fgPrepNow(X0, X1, Y0, Y1, bg) {
  const dl = FG_DL; FG_DL = Infinity;
  try { const g = fgPrep(X0, X1, Y0, Y1, bg); let r = g.next(); while (!r.done) r = g.next(); return r.value; } finally { FG_DL = dl; }
}
// one stretch of the data: columns lx0..lx1 (even), rows Y0..Y1 (multiples of 8). With the preparation ready this is the cheap
// part: the stamps (a check of a few pixels each) and one table look-up per grass pixel.
function fgPart(u, x0, w, lx0, lx1, Y0, Y1, bg, pre) {
  const X0 = x0 + lx0, X1 = x0 + lx1, bw = (lx1 - lx0) >> 1, key = X0 + ',' + X1 + ',' + Y0 + ',' + Y1;
  let P = pre || FG_PRE.get(key);
  if (P) FG_PRE.delete(key); else P = fgPrepNow(X0, X1, Y0, Y1, bg);
  fgApply(u, x0, w, lx0, lx1, Y0, Y1, bw, P);
}
function fgApply(u, x0, w, lx0, lx1, Y0, Y1, bw, P) {
  fgStampAll(u, x0, w, lx0, lx1, Y0, Y1, P);
  fgTReset();
  fgColourRows(u, w, lx0, lx1, Y0, Y0, Y1, bw, P.blk);
}
// the small things, then the fine detail (left out on Fast only if FGRASS.fastSkipsFine), in their order
function fgStampAll(u, x0, w, lx0, lx1, Y0, Y1, P) {
  const tp = performance.now(), st = P.st, end = typeof SET !== 'undefined' && SET.fast && FGRASS.fastSkipsFine ? P.fine : P.sn;
  for (let k = 0; k < end; k += 3) fgStamp(u, w, lx0, lx1, Y0, Y1, FG_ARTS[st[k + 2]], st[k] - x0, st[k + 1]);
  FG_T[3] += performance.now() - tp;
}
// the colour pass over rows ya..yb of a stretch starting at row Y0: every grass-coloured pixel takes its block's version (a run
// of one colour reuses its look-up). Rows are independent, so a chunk can be coloured a band of rows at a time.
function fgColourRows(u, w, lx0, lx1, Y0, ya, yb, bw, blk) {
  const tp = performance.now();
  let TT = FG_TT;
  for (let y = ya; y < yb; y++) {
    const brow = ((y - Y0) >> 1) * bw - (lx0 >> 1), row = y * w;
    let lp = -1, lo = -1;
    for (let x = lx0; x < lx1; x++) {
      const i = row + x, p = u[i];
      if (p !== lp) { lp = p; lo = fgTIdx(p); TT = FG_TT; }
      if (lo >= 0) u[i] = TT[lo + blk[brow + (x >> 1)]];
    }
  }
  FG_T[5] += performance.now() - tp;
}
FGRASS.fastSkipsFine = false;
// (FGRASS.off = true: chunks painted from then on are left as they were; for tests)
FGRASS.off = false;
// THE HOOK (PHONE FRAME WORK, 2026-11-28; it replaces the chunkCanvas / z2TintData / drawWorld wrappers of the same day): a pass
// of world.js's chunk job (chunkPixelSteps), after z2tint.js's. z2tint hands over each stretch's recoloured pixels (J.px, the
// chunk's CPU canvas J.c); the grass is laid on them by fgLate: the preparation (ready from FG_PRE, the one being worked out
// ahead carried on, or made here) a slice at a time, then the stamps, then the colours a band of rows at a time, each band put
// back on the canvas. The chunk is shown only once the job is done, so it never changes in view; a chunk needed at once runs it
// all in one go (BG_JOB.dl = Infinity). Same pixels as before (every chunk hashed before and after).
const FG_LE = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
// the stretches of one span of pixels (world x0, width w, rows H), each with its key and rows, or null where there is no land
function fgParts(x0, w, H) {
  const out = [];
  for (const [a, b] of fgSpans()) {
    const s0 = Math.max(a, x0), s1 = Math.min(b, x0 + w); if (s1 <= s0) continue;
    const rows = fgRows(s0, s1, H); if (!rows) continue;
    out.push({ s0, s1, Y0: rows[0], Y1: rows[1], key: s0 + ',' + s1 + ',' + rows[0] + ',' + rows[1] });
  }
  return out;
}
// a generator stepped under the chunk job's deadline (FG_DL = BG_JOB.dl while it runs, then put back)
function* fgDriven(gen) {
  for (;;) {
    const dl = FG_DL; FG_DL = typeof BG_JOB !== 'undefined' ? BG_JOB.dl : Infinity;
    let r;
    try { r = gen.next(); } finally { FG_DL = dl; }
    if (r.done) return r.value;
    yield;
  }
}
if (FG_LE && typeof chunkPixelSteps === 'function') {
  const base = chunkPixelSteps;
  chunkPixelSteps = function* (bg, ch, J) {
    yield* base(bg, ch, J);
    if (FGRASS.off) return;
    for (const L of J.px || []) {
      if (!L.d || L.d.byteOffset % 4 || L.d.length !== L.w * L.H * 4) continue;
      const parts = fgParts(L.x0, L.w, L.H);
      if (!parts.length) continue;
      for (const p of parts) {
        p.pre = FG_PRE.get(p.key) || null;
        if (p.pre) { FG_PRE.delete(p.key); continue; }
        // (the one being worked out ahead carries on where it was)
        const Q = FG_AHEAD.job;
        if (Q && Q.key === p.key && Q.bg === bg) { p.gen = Q.gen; FG_AHEAD.job = null; } else p.gen = fgPrep(p.s0, p.s1, p.Y0, p.Y1, bg);
      }
      const u = new Uint32Array(L.d.buffer, L.d.byteOffset, L.d.length >> 2);
      // (ROUND 2, keep: these pixels cover the whole chunk, and world.js puts them (J.px) on the graphics card's canvas itself, so the
      // bands are not put back on the work canvas, which is not read again)
      yield* fgDriven(fgLate({ ch, c: J.c, bg, L: { u, x0: L.x0, w: L.w, H: L.H }, parts, keep: L.x0 === ch.x && L.w === ch.w && L.H === J.c.height }));
      FG_T.fill(0);
    }
  };
}
// lays the grass on one stretch of a chunk being painted (fgLate, a generator): its preparations a slice at a time, then the
// stamps, then the colours a band of rows at a time, each band put back on the canvas as it is done (so no slice runs long).
function* fgLate(J) {
  let worked = false;
  for (const p of J.parts) if (!p.pre) { p.pre = yield* p.gen; p.gen = null; worked = true; }
  if (worked) yield;
  const L = J.L, g = J.c.getContext('2d'), ox = L.x0 - J.ch.x;
  for (const p of J.parts) {
    const lx0 = p.s0 - L.x0, lx1 = p.s1 - L.x0, bw = (lx1 - lx0) >> 1;
    fgStampAll(L.u, L.x0, L.w, lx0, lx1, p.Y0, p.Y1, p.pre);
    if (performance.now() > FG_DL - 1) yield;
    let ya = p.Y0;
    while (ya < p.Y1) {
      fgTReset();
      let yb = ya;
      do { const yn = Math.min(p.Y1, yb + 8); fgColourRows(L.u, L.w, lx0, lx1, p.Y0, yb, yn, bw, p.pre.blk); yb = yn; } while (yb < p.Y1 && performance.now() <= FG_DL - 0.5);
      const d = new Uint8ClampedArray(L.u.buffer, L.u.byteOffset + ya * L.w * 4, (yb - ya) * L.w * 4);
      if (!J.keep) g.putImageData(new ImageData(d, L.w, yb - ya), ox, ya, lx0, 0, lx1 - lx0, yb - ya);
      ya = yb;
      if (ya < p.Y1) yield;
    }
  }
}
// AHEAD: while walking, the preparations of the unpainted chunks up to two chunks past the view are worked out in idle time, in
// slices of at most FG_AHEAD.slice ms (and never past the idle deadline), nearest first, so painting a chunk only stamps and
// recolours.
const FG_AHEAD = { id: 0, bg: null, cam: 0, vw: 0, keep: 8, slice: 2.5, job: null };
function fgAheadNext() {
  const Q = FG_AHEAD, bg = Q.bg; if (!bg || !bg.chunks) return null;
  const C = bg.chunks, w = C[0] ? C[0].w : 512, i0 = Math.max(0, Math.floor((Q.cam - 2 * w) / w)), i1 = Math.min(C.length - 1, Math.floor((Q.cam + Q.vw + 2 * w) / w));
  let best = null, bd = Infinity;
  for (let i = i0; i <= i1; i++) {
    const ch = C[i]; if (!ch || ch.c) continue;
    for (const [a, b] of fgSpans()) {
      const s0 = Math.max(a, ch.x), s1 = Math.min(b, ch.x + ch.w); if (s1 <= s0) continue;
      const rows = fgRows(s0, s1, bg.height); if (!rows) continue;
      const key = s0 + ',' + s1 + ',' + rows[0] + ',' + rows[1]; if (FG_PRE.has(key)) continue;
      const d = Math.abs(ch.x + ch.w / 2 - (Q.cam + Q.vw / 2)); if (d < bd) { bd = d; best = [key, s0, s1, rows[0], rows[1]]; }
    }
  }
  return best;
}
function fgIdleAsk() { const Q = FG_AHEAD; if (!Q.id && typeof requestIdleCallback === 'function') Q.id = requestIdleCallback(fgAheadRun, { timeout: 1500 }); }
function fgAheadRun(dl) {
  const Q = FG_AHEAD; Q.id = 0;
  if (FGRASS.off) return;
  // (ROUND 2: in a menu this waits too, as world.js's ground jobs do: bgMenuWait; asked again once the menu is closed)
  if (typeof bgMenuWait === 'function' && bgMenuWait(Q.bg, { x: Q.cam }, Q.vw)) { Q.paused = true; return; }
  Q.paused = false;
  const left = dl && !dl.didTimeout ? dl.timeRemaining() - 0.5 : Q.slice;
  if (left < 1) { fgIdleAsk(); return; }
  const dl0 = FG_DL; FG_DL = performance.now() + Math.min(Q.slice, left);
  try {
    let J = Q.job;
    // (a job for a stretch that has been painted meanwhile, or another world, is dropped)
    if (J && (J.bg !== Q.bg || J.ch.c)) J = Q.job = null;
    if (!J) {
      const n = fgAheadNext(); if (!n) return;
      const C = Q.bg.chunks, ch = C.find(c => c.x <= n[1] && c.x + c.w > n[1]);
      J = Q.job = { key: n[0], bg: Q.bg, ch, gen: fgPrep(n[1], n[2], n[3], n[4], Q.bg) };
    }
    const r = J.gen.next();
    if (r.done) {
      Q.job = null; FG_PRE.set(J.key, r.value); FG_T.fill(0);
      while (FG_PRE.size > Q.keep) FG_PRE.delete(FG_PRE.keys().next().value);
    }
  } catch (e) { Q.job = null; return; } finally {
    FG_DL = dl0;
    if (Q.job || fgAheadNext()) fgIdleAsk();
  }
}
if (typeof tendChunks === 'function' && typeof requestIdleCallback === 'function') {
  const base = tendChunks;
  tendChunks = function (bg, cam, vw) {
    base(bg, cam, vw);
    const Q = FG_AHEAD; if (Q.id || FGRASS.off || !fgSpans().length) return;
    const x = cam.x; if (Q.bg === bg && Math.abs(Q.cam - x) < 64 && Q.vw === vw && !(Q.paused && !(window.GAME && GAME.menu))) return;
    Q.bg = bg; Q.cam = x; Q.vw = vw;
    if (Q.job || fgAheadNext()) fgIdleAsk();
  };
}

;
//# sourceMappingURL=zch_20.js.map
