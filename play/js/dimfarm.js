'use strict';
// THE DIMENSIONAL FARM (2026-12-24, the user: "for 20 level farm points a skill for a demensional Farm that can enter clicking A card
// shows up same as the goddess location but its a sepreate card cant be teleported to ... 50 by 50 plot of land use the same grass tile
// as heartvale beginer area, a card to the bottom right is there to exit this area plot is also connected to all other plot so buffs you
// gain from the farm board is also applied", and "i want this instantace to look beutiful so clouds above etc").
//   THE SKILL     FARM_SKILLS.dim (home.js): one level, 20 Farm Points.
//   THE CARD      once learned, a card floats beside Hearthvale's field. Click or tap it beside you, or press Enter. It is not a
//                 waystone: TRAVEL does not list it and nothing takes you there but the card.
//   THE LAND      50 x 50 tiles of Hearthvale's own grass (tileset 7) floating in an open sky of the hour: clouds below, around and
//                 above, their shadows on the grass, small islands, butterflies by day, stars and fireflies at night. 154 plots in 11
//                 rows of 14, a Farm Board, a well and the fountain (both fill the can), and the card home at the bottom right.
//   THE GODDESS   Minori, Goddess of the Harvest, stands in the little square where the two roads cross (2026-12-25, the user: "in this
//                 farm world a goddess is in the middle"). She sells every FOOD CARD the other goddesses do and, she alone, the COMBINED ones
//                 (foodcards.js).
//   ITS PLOTS     are farmPlots() like any other, last in the list, town 'dim' (home.js DIM, DIMF): every Farm Skill works on them, and so
//                 does the best level of each building on any farm of yours (farmyard.js builtLv).
// It is a world like a house's room (houses.js enterHouse), marked w.dimFarm where mapWorld builds it, so a friend's game in online
// co-op builds the very same land. Nothing new is saved but the skill and the plots.
const DIMA = { key: 'dimfarm', card: [37, 25], out: [46, 47], spawn: [42, 47], board: [18, 5], well: [32, 5], fountain: [400, 44], reach: 110, near: 26, col: '#9fe0ff',
  isles: [[2, 12, 4, 3, 'pine'], [3, 40, 3, 2, 'bloom'], [62, 20, 4, 3, 'pine'], [63, 47, 3, 2, 'flower']], bg: null, clouds: null };
const dimX = tx => (DIMF.ox + tx) * T, dimY = ty => (DIMF.oy + ty) * T, dimAt = ([tx, ty]) => ({ x: dimX(tx) + 8, y: dimY(ty) + 12 });
const dimOnLand = (x, y, m = 0) => x > dimX(0) + m && x < dimX(DIMF.land) - m && y > dimY(0) + m && y < dimY(DIMF.land) - m;
const dimCardAt = w => w.dimFarm ? dimAt(DIMA.out) : { x: TOWN_OX + DIMA.card[0] * T + 8, y: TOWN_OY + DIMA.card[1] * T + 12 };
const dimNear = (w, c, d = DIMA.near) => !!w.player && Math.hypot(w.player.x - c.x, w.player.y - c.y) < d;
const dimNearBoard = w => dimNear(w, dimAt(DIMA.board)), dimNearCard = w => dimNear(w, dimCardAt(w));
const dimNearWell = w => dimNear(w, dimAt(DIMA.well)) || (w.player.y < dimY(6) && Math.abs(w.player.x - dimX(0) - DIMA.fountain[0]) < 72);
// (whose card it is: a friend sees the host's)
const dimOwner = () => { const G = window.GAME, N = G && G.net; return N && N.role === 'guest' ? N.host : G && G.profile; };
const dimHas = pr => !!(pr && pr.farmer && pr.farmer.sk && pr.farmer.sk.dim);

// ---------------------------------------------------------------- the land
{
  const M = blankMap(DIMF.w, DIMF.h, 7, 0), S = (tx, ty, s = 1) => { M.solid[(DIMF.oy + ty) * M.w + DIMF.ox + tx] = s; };
  M.ground.fill(0); M.solid.fill(1); M.name = 'Dimensional Farm';
  for (let y = 0; y < DIMF.land; y++) for (let x = 0; x < DIMF.land; x++) S(x, y, x < 1 || y < 1 || x >= DIMF.land - 1 || y >= DIMF.land - 1 ? 1 : 0);
  const put = (bank, fi, tx, ty, solid) => placeObj(M, bank, fi, dimX(tx) + 8, dimY(ty) + 14, solid);
  for (const [tx, ty] of [[2, 3], [5, 2], [8, 3], [11, 2], [14, 3]]) for (const x of [tx, DIMF.land - 1 - tx]) { put(1, 2, x, ty); S(x, ty); }   // pines along the back
  M.objB.push([11, 2, dimX(0) + DIMA.fountain[0], dimY(0) + DIMA.fountain[1], 0]);   // the fountain, where the road begins
  for (let x = 22; x < 28; x++) for (const y of [2, 3]) S(x, y);
  put(42, 0, ...DIMA.well); S(...DIMA.well); S(...DIMA.board);
  for (const y of [7, 16, 25, 33, 42]) for (const x of [22, 27]) { put(6, 0, x, y); S(x, y); }   // lamps down the road
  for (const x of [11, 38]) put(6, 1, x, 6);   // two benches
  for (const [f, x, y] of [[0, 3, 5], [1, 16, 6], [2, 7, 6], [0, 34, 6], [2, 41, 5], [1, 46, 6], [1, 5, 25], [2, 12, 30], [0, 18, 25], [2, 31, 30], [0, 37, 25], [1, 44, 30], [0, 6, 47], [2, 14, 48], [1, 19, 46], [2, 30, 49], [0, 36, 49]]) put(66, f, x, y);
  for (const [x, y] of [[1, 6], [48, 6], [1, 48], [48, 49], [10, 48]]) put(43, 0, x, y);
  for (const [x, y] of [[20, 4], [30, 4], [2, 48], [21, 48]]) put(11, 1, x, y);
  for (const x of [24, 25]) S(x, 27);   // the goddess of the farm
  M.spawn = M.entry = [dimX(DIMA.spawn[0]) + 8, dimY(DIMA.spawn[1]) + 8];
  floodReach(M, DIMF.ox + DIMA.spawn[0], DIMF.oy + DIMA.spawn[1]);
  MAPS[DIMA.key] = M;
}
// a tile of tileset 7 with its lake cut away (the originals' grass banks stand in water; here it is sky)
function dimCut(im, t) {
  const c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(im, (t % 16) * T, Math.floor(t / 16) * T, T, T, 0, 0, T, T);
  const id = g.getImageData(0, 0, T, T), d = id.data;
  for (let k = 0; k < d.length; k += 4) if ((d[k + 2] > d[k] + 14 && d[k + 2] > d[k + 1] + 4) || (d[k] > 170 && d[k + 1] > 190 && d[k + 2] > 170)) d[k + 3] = 0;   // (and its white foam)
  g.putImageData(id, 0, 0); return c;
}
// one floating island: grass with the originals' bank round it, and bare rock hanging below, ragged, darker toward its foot (in tiles)
function dimIsland(g, im, cut, tx, ty, w, h, deep) {
  const put = (t, x, y) => g.drawImage(im, (t % 16) * T, Math.floor(t / 16) * T, T, T, x, y, T, T), X = tx * T, Y = ty * T, W = w * T, H = h * T;
  // the rock, on its own canvas so its foot can be bitten away
  const c = document.createElement('canvas'); c.width = W; c.height = deep; const r = c.getContext('2d'); r.imageSmoothingEnabled = false;
  for (let x = 0; x < w; x++) {
    const s = 120 + (x % 2), sx = (s % 16) * T, sy = Math.floor(s / 16) * T;
    for (let y = T; y < deep; y += 9) r.drawImage(im, sx, sy + 7, T, 9, x * T, y, T, 9);
    r.drawImage(im, sx, sy, T, T, x * T, 0, T, T);
  }
  for (let k = 1; k < 7; k++) { r.fillStyle = 'rgba(34,18,48,0.15)'; r.fillRect(0, Math.round(deep * k / 7), W, deep); }
  let n = 0;
  for (let x = 0; x < W; x += 2) {
    // (broad hanging crags of uneven size, stepped a few pixels at a time)
    const u = (x + 1) / W, side = Math.min(1, Math.min(u, 1 - u) * W / 110);
    if (x % 6 === 0) n = h088Hash(tx * 31 + x, ty * 17);
    const crag = 0.5 + 0.28 * Math.sin(x / 31 + tx) + 0.16 * Math.sin(x / 13.7 + ty) + 0.12 * Math.sin(x / 71);
    const d = Math.max(5, Math.round((0.35 + 0.65 * Math.sin(Math.PI * u)) * side ** 0.7 * deep * (0.42 + 0.44 * crag + 0.12 * n) / 3) * 3);
    r.clearRect(x, d, 2, deep); r.fillStyle = '#3a2030'; r.fillRect(x, d - 2, 2, 2);
  }
  g.drawImage(c, X, Y + H);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const px = X + x * T, py = Y + y * T, L = x === 0, R = x === w - 1;
    if (y === 0 && (L || R)) g.drawImage(cut[L ? 74 : 75], px, py);
    else if (L || R) g.drawImage(cut[L ? 76 : 77], px, py);
    else put(y === 0 ? 114 + (x % 2) : H088.grass[h088Hash(tx + x, ty + y) < 0.5 ? 0 : 1], px, py);
  }
}
// the road, in the same tiles and by the same rules as Hearthvale's (hearth088.js): two tiles wide, its edge drawn on the grass beside it
function dimRoad(g, im) {
  const on = (x, y) => (x >= 23 && x <= 26 && y >= 26 && y <= 29) || (x >= 24 && x <= 25 && y >= 4 && y <= 47) || (y >= 27 && y <= 28 && x >= 2 && x <= 47) || (y >= 46 && y <= 47 && x >= 24 && x <= 46);
  for (let y = 0; y < DIMF.land; y++) for (let x = 0; x < DIMF.land; x++) {
    let t = null, flip = false;
    if (on(x, y)) t = H088.road[h088Hash(x, y) < 0.5 ? 0 : 1];
    else {
      const n = on(x, y - 1), s = on(x, y + 1), w = on(x - 1, y), e = on(x + 1, y);
      if (s && e) t = 95; else if (s && w) t = 92; else if (n && (e || w)) { t = e ? 95 : 92; flip = true; }   // (the tiles have no such inner corner: the other one, upside down)
      else if (s) t = x % 2 ? 93 : 94; else if (n) t = x % 2 ? 83 : 84; else if (e) t = y % 2 ? 89 : 99; else if (w) t = y % 2 ? 88 : 98;
      else if (on(x + 1, y + 1)) t = 86; else if (on(x - 1, y + 1)) t = 87; else if (on(x + 1, y - 1)) t = 96; else if (on(x - 1, y - 1)) t = 97;
    }
    if (t == null) continue;
    g.save(); g.translate(dimX(x), dimY(y) + (flip ? T : 0)); if (flip) g.scale(1, -1); g.drawImage(im, (t % 16) * T, Math.floor(t / 16) * T, T, T, 0, 0, T, T); g.restore();
  }
}
function dimGround() {
  if (DIMA.bg) return DIMA.bg;
  const im = tilesetImg(H088.ts), ob = img(D.objects.img); if (!im || !TILESET_FIX[H088.ts] || !ob || !ob.complete || !ob.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = DIMF.w * T; c.height = DIMF.h * T; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const cut = {}; for (const t of [74, 75, 76, 77]) cut[t] = dimCut(im, t);
  for (const [x, y, w, h, what] of DIMA.isles) {
    dimIsland(g, im, cut, x, y, w, h, 40 + w * 8);
    const r = objRec(what === 'pine' ? '001' : what === 'bloom' ? '043' : '066', what === 'pine' ? 2 : 0);
    if (r) g.drawImage(ob, r[0], r[1], r[2], r[3], Math.round((x + w / 2) * T - r[2] / 2), Math.round((y + h) * T - 8 - r[3]), r[2], r[3]);
  }
  dimIsland(g, im, cut, DIMF.ox, DIMF.oy, DIMF.land, DIMF.land, 168);
  dimRoad(g, im);
  return (DIMA.bg = c);
}
{
  const mw = mapWorld;
  mapWorld = (key, bounds) => {
    const w = mw(key, bounds); if (key !== DIMA.key) return w;
    w.dimFarm = true; w.ifit = null;
    // (its pictures may still be on their way the first time)
    const lay = () => { const b = dimGround(); if (b) w.bg = b; else setTimeout(lay, 200); }; lay();
    w.decorBehind = (W, now) => drawFarm(W, now);
    return w;
  };
}

// ---------------------------------------------------------------- the sky and its clouds
// big clouds at the game's own pixel size: heaped tops, a flat blue-shaded base
function dimClouds() {
  if (DIMA.clouds) return DIMA.clouds;
  const R = seededRng(1224), out = [];
  for (let k = 0; k < 7; k++) {
    const W = 84 + Math.floor(R() * 90), H = 30 + Math.floor(R() * 18), n = 5 + Math.floor(R() * 4), B = [];
    for (let i = 0; i < n; i++) { const u = (i + 0.5 + (R() - 0.5) * 0.5) / n, hill = Math.sin(Math.PI * u); const r = H * (0.2 + 0.3 * hill * (0.7 + R() * 0.5)); B.push([u * (W - 24) + 12, H * 0.8 - r * 0.75, r]); }
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    // (shaded by how deep under its own top edge a spot lies, so the heaps read round without hard wedges between them)
    const top = Array.from({ length: W }, (_, x) => Math.min(H, ...B.map(b => { const dx = (x - b[0]) * 0.8; return Math.abs(dx) < b[2] ? b[1] - Math.sqrt(b[2] * b[2] - dx * dx) : H; })));
    const soft = top.map((_, x) => { let s = 0, q = 0; for (let k = -7; k <= 7; k++) if (top[x + k] !== undefined) { s += top[x + k]; q++; } return s / q; });
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let best = 9; for (const b of B) best = Math.min(best, Math.hypot((x - b[0]) * 0.8, y - b[1]) / b[2]);
      const foot = y > H * 0.72 && y < H * 0.88 && x > 8 + (y - H * 0.72) * 1.5 && x < W - 8 - (y - H * 0.72) * 1.5;
      if (best > 1 && !foot) continue; if (y >= H * 0.88) continue;
      const lit = (y - soft[x]) / H;
      g.fillStyle = y > H * 0.8 ? '#bcd3f2' : lit > 0.42 ? '#d3e3f9' : lit > 0.24 ? '#e8f1fd' : '#ffffff'; g.fillRect(x, y, 1, 1);
    }
    out.push(c);
  }
  return (DIMA.clouds = out);
}
// one drifting layer, laid out from its cells (nothing kept per frame): fn(picture, x, y) in screen units
function dimLayer(cam, now, L, pics, fn) {
  const [cw, ch] = L.cell, ox = -cam.x * ZOOM * L.par + now / 1000 * L.wind, oy = -cam.y * ZOOM * L.par;
  for (let i = Math.floor((-ox - 180) / cw); i <= Math.floor((VW - ox) / cw); i++) for (let j = Math.floor((-oy - 60) / ch); j <= Math.floor((VH - oy) / ch); j++) {
    if (SKY_HASH(i + L.id * 97, j) < L.gap) continue;
    fn(pics[Math.floor(SKY_HASH(j, i + L.id * 31) * pics.length)], Math.round((ox + i * cw + SKY_HASH(i + 5, j) * cw * 0.6) * RES) / RES, Math.round((oy + j * ch + SKY_HASH(i, j + 5 + L.id) * ch * 0.6) * RES) / RES);
  }
}
const DIM_SKY = [{ id: 1, par: 0.12, cell: [90, 52], wind: -3, gap: 0.35, a: 0.55, small: true }, { id: 2, par: 0.3, cell: [230, 96], wind: -6, gap: 0.25, a: 0.8 }, { id: 3, par: 0.55, cell: [300, 150], wind: -10, gap: 0.3, a: 0.95 }];
const DIM_OVER = { id: 4, par: 1.2, cell: [420, 230], wind: -17, gap: 0.3, a: 0.5 };
const dimDay = () => { const pr = window.GAME && GAME.profile; return pr && typeof nightK === 'function' ? 1 - nightK(pr) : 1; };
function drawDimSky(w, cam, now) {
  const pr = window.GAME && GAME.profile, ff = pr ? dayPhaseInfo(pr).ff : 0.3, day = dimDay(), [a, b] = skyAt(ff), g = ctx.createLinearGradient(0, 0, 0, VH);
  // (the night's veil is laid over everything after: the night sky starts lighter, so it ends deep blue and not black)
  g.addColorStop(0, mixCol(a, '#3a58c0', (1 - day) * 0.75)); g.addColorStop(1, mixCol(b, '#8fa0f0', (1 - day) * 0.7)); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  ctx.save(); ctx.imageSmoothingEnabled = false;
  for (const L of DIM_SKY) { if (L.small && SET.fast) continue; ctx.globalAlpha = L.a * (0.55 + 0.45 * day); dimLayer(cam, now, L, L.small ? skyPuffs() : dimClouds(), (im, x, y) => ctx.drawImage(im, x, y)); }
  ctx.restore();
}
// over the land: the clouds' shadows, butterflies, and a few clouds drifting past above you, thin over the field and thinner still near you
function drawDimAbove(w, cam, now) {
  const Z = w.zoom || ZOOM, p = w.player, day = dimDay(); if (!p) return;
  ctx.save(); ctx.scale(Z, Z); ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  if (!SET.fast && day > 0.2) {
    ctx.save(); ctx.beginPath(); ctx.rect(dimX(0) + 4, dimY(0) + 2, DIMF.land * T - 8, DIMF.land * T - 2); ctx.clip(); ctx.globalAlpha = 0.13 * day;
    const sh = cloudShapes().filter((_, k) => [0, 2, 3, 6, 7].includes(k)), cw = 430, ch = 300, ox = -now / 1000 * 11, oy = now / 1000 * 3;
    for (let i = Math.floor((cam.x - ox - 300) / cw); i <= Math.floor((cam.x + WVW - ox) / cw); i++) for (let j = Math.floor((cam.y - oy - 200) / ch); j <= Math.floor((cam.y + WVH - oy) / ch); j++) {
      if (SKY_HASH(i, j) < 0.3) continue; const s = sh[Math.floor(SKY_HASH(j, i) * sh.length)]; ctx.drawImage(s.c, i * cw + ox + SKY_HASH(i + 7, j) * 160, j * ch + oy + SKY_HASH(i, j + 7) * 120, s.w, s.h);
    }
    ctx.restore();
  }
  drawButterflies(w, cam, now);
  ctx.restore();
  ctx.save(); ctx.imageSmoothingEnabled = false;
  const hx = (p.x - cam.x) * Z, hy = (p.y - 16 - cam.y) * Z;
  dimLayer(cam, now, DIM_OVER, dimClouds(), (im, x, y) => {
    const cx = x + im.width / 2, cy = y + im.height / 2, over = dimOnLand(cam.x + cx / Z, cam.y + cy / Z, -20), d = Math.max(0, Math.hypot(Math.max(0, Math.abs(cx - hx) - im.width / 2), Math.max(0, Math.abs(cy - hy) - im.height / 2)));
    ctx.globalAlpha = (over ? 0.34 : 0.8) * Math.min(1, 0.15 + d / 110); ctx.drawImage(im, x, y);
  });
  ctx.restore();
}
// after the night's veil, so they shine: stars where the sky is open, fireflies over the grass
function drawDimNight(w, cam, now) {
  const k = 1 - dimDay(), Z = w.zoom || ZOOM; if (k < 0.15) return;
  ctx.save();
  for (let i = 0; i < 90; i++) {
    const x = SKY_HASH(i, 3) * VW, y = SKY_HASH(i, 9) * VH, wx = cam.x + x / Z, wy = cam.y + y / Z;
    if (dimOnLand(wx, wy, -10) || (wx > dimX(0) && wx < dimX(DIMF.land) && wy > dimY(DIMF.land) - 10 && wy < dimY(DIMF.land) + 170)) continue;
    ctx.globalAlpha = k * (0.45 + 0.4 * Math.sin(now / 900 + i * 2.3)); ctx.fillStyle = i % 5 ? '#ffffff' : '#ffe9a8'; const s = i % 7 ? 1 : 2; ctx.fillRect(Math.round(x), Math.round(y), s, s);
  }
  if (!SET.fast) for (let i = 0; i < 46; i++) {
    const t = now / 1000 + i * 9, wx = dimX(1) + SKY_HASH(i, 21) * (DIMF.land - 2) * T + Math.sin(t * 0.4) * 22, wy = dimY(1) + SKY_HASH(i, 27) * (DIMF.land - 2) * T + Math.sin(t * 0.63) * 12, x = (wx - cam.x) * Z, y = (wy - cam.y) * Z;
    if (x < 0 || y < 0 || x > VW || y > VH) continue; const a = k * Math.max(0, Math.sin(t * 1.3)); if (a < 0.05) continue;
    ctx.fillStyle = '#c8ff7a'; ctx.globalAlpha = a * 0.3; ctx.fillRect(Math.round(x) - 1, Math.round(y), 3, 1); ctx.fillRect(Math.round(x), Math.round(y) - 1, 1, 3); ctx.globalAlpha = a; ctx.fillStyle = '#f4ffc0'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
  ctx.restore();
}
{
  const dw = drawWorld;
  drawWorld = (world, cam, bg, now) => { const r = dw(world, cam, bg, now); if (world && world.dimFarm) drawDimAbove(world, cam, now); return r; };
  const dn = drawDayNight;
  drawDayNight = (w, cam, now, ...a) => { const r = dn(w, cam, now, ...a); if (w && w.dimFarm) drawDimNight(w, cam, now); return r; };
}

// ---------------------------------------------------------------- the two cards
// the card's picture: a green island with its crops in the sky; the way home shows your house on Hearthvale's grass
function dimCardFace(W, H, now, home) {
  const x0 = -W / 2, y0 = -H / 2, g = ctx.createLinearGradient(0, y0, 0, -y0);
  g.addColorStop(0, home ? '#7ac0f0' : '#3f78d8'); g.addColorStop(1, home ? '#e8f6d0' : '#cdeaff'); ctx.fillStyle = g; rrect(ctx, x0, y0, W, H, 3); ctx.fill();
  // (the glow belongs to the card's edge alone: every little piece of the picture used to blur its own, ~14 a frame)
  ctx.shadowBlur = 0;
  ctx.save(); rrect(ctx, x0 + 2, y0 + 2, W - 4, H - 4, 2); ctx.clip(); ctx.imageSmoothingEnabled = false;
  const P = skyPuffs(), dr = (now / 260) % 60;
  ctx.globalAlpha = 0.9; ctx.drawImage(P[1], Math.round(x0 + 40 - dr), y0 + 8, P[1].width * 0.6, P[1].height * 0.6); ctx.drawImage(P[4], Math.round(x0 + 14 - dr * 0.6), y0 + 25, P[4].width * 0.6, P[4].height * 0.6); ctx.globalAlpha = 1;
  if (home) {
    ctx.fillStyle = '#5ad04a'; ctx.fillRect(x0, 9, W, 12); ctx.fillStyle = '#8fe060'; ctx.fillRect(x0, 9, W, 1);
    ctx.save(); ctx.translate(0, 3); ctx.scale(1.05, 1.05); HOUSE_ROW(0, 0); ctx.restore();
  } else {
    const y = 4;
    ctx.fillStyle = '#7a4a2a'; ctx.fillRect(-9, y + 5, 18, 3); ctx.fillRect(-7, y + 8, 14, 2); ctx.fillRect(-4, y + 10, 8, 2); ctx.fillRect(-2, y + 12, 3, 2); ctx.fillStyle = '#5a3220'; ctx.fillRect(-9, y + 7, 18, 1); ctx.fillRect(-4, y + 11, 8, 1);
    ctx.fillStyle = '#4ac83a'; ctx.fillRect(-10, y, 20, 5); ctx.fillStyle = '#8fe860'; ctx.fillRect(-10, y, 20, 1); ctx.fillStyle = '#c88a5a'; ctx.fillRect(-7, y + 2, 14, 2);
    for (const [k, x] of [['carrot', -6], ['wheat', 0], ['berry', 6]]) iconCentered('items', itemIcon(k), x, y - 2, 9);
  }
  ctx.restore();
  ctx.strokeStyle = '#ffd860'; ctx.lineWidth = 1.2; rrect(ctx, x0 + 0.6, y0 + 0.6, W - 1.2, H - 1.2, 3); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,246,210,0.6)'; ctx.lineWidth = 0.5; rrect(ctx, x0 + 2.2, y0 + 2.2, W - 4.4, H - 4.4, 2); ctx.stroke();
}
{
  const ds = drawSafePoints;
  drawSafePoints = (w, now, items) => {
    const r = ds(w, now, items); if (!w.dimFarm && (!w.overworld || w.interior || !dimHas(dimOwner()))) return r;
    const p = w.player, guest = GAME.net && GAME.net.role === 'guest';
    if (p && w.dimFarm && Math.abs(DIM_GOD.gx - p.x) < 400 && Math.abs(DIM_GOD.gy - p.y) < 320) goddessDrawItems(w, DIM_GOD, now, items);
    const c = dimCardAt(w); if (!p || Math.abs(c.x - p.x) > 460 || Math.abs(c.y - p.y) > 340) return r;
    items.push({ y: c.y, draw: () => {
      drawWaystone(c.x, c.y, w.dimFarm ? '#ffd27a' : DIMA.col, true, now, w.dimFarm ? 'WAY HOME' : 'DIMENSIONAL FARM', w.dimFarm ? 'back to Hearthvale' : guest ? "the host's farm in the sky" : 'your farm in the sky', (W, H) => dimCardFace(W, H, now, !!w.dimFarm));
      if (dimNear(w, c)) text(guest ? 'The host opens this card' : w.dimFarm ? 'Enter or click: go home' : 'Enter or click: go in', c.x, c.y + 12, '#ffe9a8', 7);
    } });
    return r;
  };
}
// ---------------------------------------------------------------- the goddess in the middle
GODDESSES.farm = ['Minori', 'Goddess of the Harvest', '']; GODDESS_HUE.farm = 0.29;   // (by name, not in the list: the goddesses of the Wilds are dealt by its length)
const DIM_GOD = { key: 'dimfarm', gi: 'farm', z: 0, k: 0, x: -999, y: -999, gx: dimX(25), gy: dimY(28) + 4,
  garden: [[22, 26, 0], [27, 26, 2], [22, 29, 1], [27, 29, 0], [22, 27, 2], [27, 28, 1]].filter(([x, y]) => y !== 27 && y !== 28).map(([x, y, fi]) => ({ x: dimX(x) + 8, y: dimY(y) + 12, fi })),
  lines: ['Every seed you water up here, I hear it grow.', 'A carrot is good. A carrot beside a warm skewer is better. Shall I show you?', 'Bring me your harvest and what you cook from it. I will make them one.',
    'No storm climbs this high. Take your time with your rows.', 'I knew this field when it was only a wish.'] };
const dimGodNear = w => tpGoddessNear(w, DIM_GOD);
function dimGodOpen(game) { game.openMenu(Object.assign(goddessMenu(DIM_GOD.key), { tab: 2, farmGod: true, fg: 3 })); }
{
  const gs = goddessStone;
  goddessStone = (game, m) => m && m.key === DIM_GOD.key ? (game.world && game.world.dimFarm ? DIM_GOD : null) : gs(game, m);
  // her shop is the one FOOD CARDS page: no weapon, gifts, heart or selling
  const ug = updateGoddess;
  updateGoddess = (game, m, ...a) => {
    if (!m.farmGod) return ug(game, m, ...a);
    if (!goddessStone(game, m)) { game.closeMenu(); return; }
    const k = navInput(); if (k.back) { game.closeMenu(); return; }
    if (hit('KeyE', 'Tab') || k.r) { m.fg = (m.fg + 1) % 4; m.fc = m.fcTop = 0; } else if (hit('KeyQ') || k.l) { m.fg = (m.fg + 3) % 4; m.fc = m.fcTop = 0; }
    updateFoodCardsTab(game, m, k);
  };
  const dg = drawGoddess;
  drawGoddess = (game, m, now) => {
    if (!m.farmGod) return dg(game, m, now);
    const tabs = GD.tabs, t0 = text; GD.tabs = [];
    text = (s, ...a) => t0(typeof s === 'string' && s.startsWith('Q / E tabs') ? 'Q / E or 1 to 4 kind · up / down choose · Enter buy (once each) · Esc leave' : s, ...a);
    try { dg(game, m, now); } finally { GD.tabs = tabs; text = t0; }
    goldTitle('FOOD CARDS', gdX0() + gdW() / 2 - 4, GD.y + 26, 12, now);
  };
}
// before anything else Enter or a click could mean (main.js updateWorldScene)
function dimTick(game, w, safe, calm) {
  const p = w && w.player; if (!p || p.dead || p.duelLive || (!w.dimFarm && (!safe || !w.overworld || w.interior || !dimHas(game.profile)))) return false;
  const c = dimCardAt(w), cam = w.cam, Z = w.zoom || ZOOM; let go = dimNear(w, c) && (hit('Enter') || (calm && hit('KeyJ', 'KeyF', 'Space')));
  if (!go && cam && clicked((c.x - 17 - cam.x) * Z, (c.y - 50 - cam.y) * Z, 34 * Z, 52 * Z)) {
    mouse.click = false;
    if (!dimNear(w, c, DIMA.reach)) { game.toast('Walk up to the card to use it', '#ffd27a'); return true; }
    go = true;
  }
  if (!go && w.dimFarm && cam && dimNear(w, { x: DIM_GOD.gx, y: DIM_GOD.gy }, DIMA.reach) && clicked((DIM_GOD.gx - 14 - cam.x) * Z, (DIM_GOD.gy - 40 - cam.y) * Z, 28 * Z, 42 * Z)) { mouse.click = false; dimGodOpen(game); return true; }
  if (!go) return false;
  if (w.dimFarm) dimLeave(game); else dimEnter(game);
  return true;
}
function dimEnter(game) {
  const at = dimCardAt(game.world);
  enterHouse(game, { key: DIMA.key, role: DIMA.key, place: 'Dimensional Farm', x: at.x, y: at.y });
  const w = game.world; w.actors = w.actors.filter(a => a.role !== DIMA.key);
  w.entry = { x: -9999, y: 1e9 };   // (no doormat to step on: only the card leads out)
  dimGlow(w);
}
function dimLeave(game) { exitHouse(game); dimGlow(game.world); game.toast('Back in Hearthvale', '#ffe9a8'); }
function dimGlow(w) {
  const p = w.player; w.flash = { t: 0, dur: 520, col: '#e8f6ff' };
  w.rings.push({ x: p.x, y: p.y, r: 30, t: 0, col: DIMA.col }, { x: p.x, y: p.y, r: 18, t: -120, col: '#ffffff' });
  try { if (typeof fgoalChime === 'function') fgoalChime([523, 659, 784]); } catch (e) {}
}

// ---------------------------------------------------------------- its board, well and field
// A HUNDRED PLOTS ARE IN VIEW AT ONCE here, so what a field draws piece by piece in a town (home.js drawFarm) is kept as pictures: all the
// soil on one layer, touched only where a plot changes, and the sprouts of each stage swaying in DIM_SWAY steps, one picture a plot.
const DIM_SWAY = 24;
function dimSoilDraw(w) {
  const L = DIMA.soil || (DIMA.soil = { c: Object.assign(document.createElement('canvas'), { width: DIMF.land * T, height: DIMF.land * T }), st: {} }), cam = w.cam; if (!cam) return;
  const x0 = Math.max(0, Math.floor(cam.x - dimX(0)) - 1), y0 = Math.max(0, Math.floor(cam.y - dimY(0)) - 1), x1 = Math.min(L.c.width, Math.ceil(x0 + WVW + 4 + Math.min(0, cam.x - dimX(0)))), y1 = Math.min(L.c.height, Math.ceil(y0 + WVH + 4 + Math.min(0, cam.y - dimY(0))));
  if (x1 > x0 && y1 > y0) ctx.drawImage(L.c, x0, y0, x1 - x0, y1 - y0, dimX(0) + x0, dimY(0) + y0, x1 - x0, y1 - y0);
}
function dimSprouts() {
  if (DIMA.sprouts) return DIMA.sprouts;
  const c = document.createElement('canvas'); c.width = DIM_SWAY * 32; c.height = 4 * 40; const g = c.getContext('2d');
  for (let stage = 0; stage < 4; stage++) for (let f = 0; f < DIM_SWAY; f++) for (let j = 0; j < 4; j++) {
    const x = f * 32 + 16 - 8 + (j % 2) * 16, y = stage * 40 + 24 - 4 + Math.floor(j / 2) * 14, sway = Math.sin(f / DIM_SWAY * Math.PI * 2 + j) * 0.8, R = (col, a, b, w, h) => { g.fillStyle = col; g.fillRect(Math.round(a), b, w, h); };
    R('#2a7a1a', x, y - 2 - stage * 2, 1, 3 + stage * 2);
    R('#4ab83a', x - 2 + sway, y - 3 - stage * 2, 2, 1); R('#4ab83a', x + 1 + sway, y - 4 - stage * 2, 2, 1);
    if (stage >= 1) { R('#5ad04a', x - 3 + sway, y - 5 - stage, 3, 2); R('#5ad04a', x + 1 + sway, y - 6 - stage, 3, 2); }
    if (stage === 2) R('#ffffff', x - 1 + sway, y - 9 - stage, 3, 3);
  }
  return (DIMA.sprouts = c);
}
// a ripe crop's little star, drawn once at the screen's own sharpness
function dimGleam() {
  if (DIMA.gleam && DIMA.gleam.s === RES) return DIMA.gleam.c;
  const S = Math.max(2, Math.ceil(RES * ZOOM)) * 2, c = document.createElement('canvas'); c.width = c.height = 8 * S; const keep = ctx; ctx = c.getContext('2d');
  try { ctx.scale(S, S); gleam(4, 4, 3, '#fff6c8', 0.9); } finally { ctx = keep; }
  DIMA.gleam = { s: RES, c }; return c;
}
function dimPlotArt(c, i, P, pr, now, near) {
  const L = DIMA.soil, wet = P && P.crop && plotWet(P), v = !P ? 2 : wet ? 1 : 0, im = img(D.farmTiles);
  if (L && L.st[i] !== v && im && im.complete && im.naturalWidth) { const g = L.c.getContext('2d'), x = c.x - T - dimX(0), y = c.y - T - dimY(0); g.clearRect(x, y, 32, 32); g.drawImage(soilArt(im, c.x - T, c.y - T, v), x, y); L.st[i] = v; }
  if (!P || !P.crop) return;
  const C = CROPS[P.crop], k = plotProgress(P, pr), stage = k >= 1 ? 3 : Math.floor(k * 3), f = Math.floor(now / 600 / (Math.PI * 2) * DIM_SWAY) % DIM_SWAY;
  ctx.drawImage(dimSprouts(), f * 32, stage * 40, 32, 40, c.x - 16, c.y - 24, 32, 40);
  if (k >= 1) { if (ITEMS[P.crop]) iconCentered('items', itemIcon(P.crop), c.x, c.y + 1, 15); ctx.drawImage(dimGleam(), c.x + 6, c.y - 20 + Math.sin(now / 300 + i) * 2, 8, 8); }
  else if (!wet) waterDrop(c.x, c.y - 20 + Math.sin(now / 280 + i) * 1.5);
  // (a rare crop's time left, only on the plots around you: over a whole field of them the numbers hid the farm)
  const p = GAME.world.player;
  if (C.long && Math.abs(c.x - p.x) < 80 && Math.abs(c.y - p.y) < 60) {
    const night = P.crop === 'moonflower' && k >= 1 && typeof isNight === 'function' && isNight(pr);
    for (let q = 0; q < (night ? 4 : 2); q++) gleam(c.x - 10 + ((q * 13) % 22), c.y - 10 - (q % 2) * 8, night ? 3 : 2, C.col, 0.35 + 0.45 * Math.max(0, Math.sin(now / 900 + q * 2.1 + i)));
    if (k < 1 && near !== i) text(timeLeft((C.grow - plotGrown(P, pr)) / plotMul(P, pr)), c.x, c.y - 28, C.col, 7);
    else if (night && near !== i) text('Blooming: +1 tonight', c.x, c.y - 26, C.col, 7);
  }
}
function dimFieldArt(w, pr, F, now) {
  const b = dimAt(DIMA.board), v = dimAt(DIMA.well), f = { x: dimX(0) + DIMA.fountain[0], y: dimY(5) };
  drawFarmBoard(F, b.x, b.y);
  if (dimNearBoard(w)) text(`Enter: Farm Board${F.pts ? `  (${F.pts} point${F.pts > 1 ? 's' : ''} to spend!)` : ''}`, b.x, farmPromptY(w, b.x, b.y - 36), F.pts ? '#b8ff8a' : '#ffffff', 7);
  else if (dimNearWell(w)) { const c = dimNear(w, v) ? v : f; text(`Enter: fill the watering can (${F.water}/${canCap(pr)})`, c.x, farmPromptY(w, c.x, c === v ? c.y - 40 : c.y + 14), '#9fd8ff', 7); }
  // (six sprinklers a level, in the gaps between the plots of every other row)
  sprinklers(w, F, now, DIMA.spr || (DIMA.spr = [10, 33, 19, 42, 22].flatMap(y => [4, 10, 16, 30, 36, 42].map(x => [dimX(x) + 8, dimY(y) + 10]))));
}
{
  const hi = homeInteract;
  homeInteract = (game, w) => {
    if (!w || !w.dimFarm) return hi(game, w);
    if (dimGodNear(w)) { dimGodOpen(game); return true; }
    if (dimNearBoard(w)) { game.openMenu(farmMenu(DIM)); return true; }
    if (dimNearWell(w)) { const F = farmer(game.profile); F.water = canCap(game.profile); game.save(); game.toast(`Filled the watering can · ${F.water}/${F.water}`, '#9fd8ff'); return true; }
    const i = nearPlot(w); if (i >= 0) { plotInteract(game, i); return true; }
    return false;
  };
}
