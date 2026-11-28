'use strict';
// VERDANT FIELDS GRASS (2026-11-28). From the ground mock-ups (_mockups/ground_combined.jpg) the user chose the middle row,
// "A+B+C" at full strength: the beginner zone's one flat mint grass gets
//   A  soft teal / sunny yellow-green patches (noise at ~130 px), tufts and flower trios;
//   B  sun-and-shade pools (noise at ~180 px) with a soft shadow beside each tree (object bank '001'), clover and pebbles;
//   C  broad gentle bands, fine 2-3 px grass blades and little plus-shaped wildflowers where a third noise is high.
// Only grass-coloured pixels change (hue about 118-162): sand, paths, water, cliffs and the objects drawn over the ground keep
// theirs. Nothing moves and nothing is saved: everything comes from hashed world positions, so a chunk looks the same on every
// visit and two chunks meet without a seam.
// HOW IT HOOKS IN: on the ground chunks only (world.js chunkCanvas), once per painted chunk, in the same pass where z2tint.js
// recolours them: z2tint's chunk wrapper reads the chunk's pixels (getImageData) and hands them to z2TintData; while a chunk
// is being painted, z2TintData here also lays this grass on the same pixels, before they are put back. So there is no second
// read-back from the graphics card (that read alone cost ~15 ms a chunk). If that ever stops happening (z2tint changed), the
// chunk wrapper below does its own read and write instead. Chunks are painted in idle time (world.js tendChunks / bgIdlePaint),
// so this never runs in a walking frame unless a chunk comes into view unpainted.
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
// THE HOOKS. While a chunk is painted (FG_JOB set), each z2TintData call z2tint's chunk wrapper makes is matched to the stretch it
// covers (z2tint walks z2Spans() in order and skips those outside the chunk), checked by size, and gets the grass on top.
// PHONE COSTS (2026-11-28): a chunk painted in idle time (out of view: world.js bgIdlePaint) is put back plain for now and kept
// in FG_LATE with its pixels: its preparation (if not ready) goes on in idle slices, then the grass is laid on the kept pixels a
// band of rows at a time and each band put back (fgLate). Before a frame draws such a chunk on screen, it is finished there and
// then (drawWorld is wrapped), so a chunk never changes in view. A chunk painted inside a frame gets its grass at once.
let FG_JOB = null, FG_INFRAME = 0;
const FG_LATE = [];
const FG_LE = new Uint8Array(new Uint32Array([1]).buffer)[0] === 1;
// the stretches of one z2TintData call (world x0, width w, rows H), each with its key and rows, or null where there is no land
function fgParts(x0, w, H) {
  const out = [];
  for (const [a, b] of fgSpans()) {
    const s0 = Math.max(a, x0), s1 = Math.min(b, x0 + w); if (s1 <= s0) continue;
    const rows = fgRows(s0, s1, H); if (!rows) continue;
    out.push({ s0, s1, Y0: rows[0], Y1: rows[1], key: s0 + ',' + s1 + ',' + rows[0] + ',' + rows[1] });
  }
  return out;
}
if (FG_LE && typeof z2TintData === 'function' && typeof chunkCanvas === 'function') {
  const tint = z2TintData;
  z2TintData = function (d) {
    tint(d);
    const J = FG_JOB; if (!J || J.done || FGRASS.off) return;
    const q = J.calls[J.k++]; if (!q) return;
    try {
      const H = J.bg.height, w = q[1] - q[0];
      if (d.length !== w * H * 4 || d.byteOffset % 4) { J.done = true; return; }
      const u = new Uint32Array(d.buffer, d.byteOffset, d.length >> 2);
      // (painted in idle time: kept for later, see FG_LATE)
      if (!FG_INFRAME) { J.late.push({ u, x0: q[0], w, H }); J.did = true; return; }
      fgPass(u, q[0], w, H, J.bg); J.did = true;
    } catch (e) { J.done = true; }
  };
  const base = chunkCanvas;
  chunkCanvas = function (bg, ch) {
    if (ch.c || FGRASS.off) return base(bg, ch);
    const x0 = ch.x, x1 = ch.x + ch.w;
    if (!fgSpans().some(([a, b]) => a < x1 && b > x0)) return base(bg, ch);
    const calls = typeof z2Spans === 'function' ? z2Spans().map(([a, b]) => [Math.max(a, x0), Math.min(b, x1)]).filter(q => q[1] > q[0]) : [];
    const J = FG_JOB = { bg, calls, k: 0, did: false, done: false, late: [] };
    let c;
    try { c = base(bg, ch); } finally { FG_JOB = null; }
    if (ch.c === c && !c.fg) {
      c.fg = true;
      for (const L of J.late) {
        const parts = fgParts(L.x0, L.w, L.H);
        for (const p of parts) {
          p.pre = FG_PRE.get(p.key) || null;
          if (p.pre) { FG_PRE.delete(p.key); continue; }
          // (the one being worked out ahead carries on where it was)
          const Q = FG_AHEAD.job;
          if (Q && Q.key === p.key && Q.bg === bg) { p.gen = Q.gen; FG_AHEAD.job = null; } else p.gen = fgPrep(p.s0, p.s1, p.Y0, p.Y1, bg);
        }
        FG_LATE.push({ ch, c, bg, L, parts });
      }
      if (FG_LATE.length) fgIdleAsk();
      // (z2tint didn't hand the pixels over: one read and write of our own)
      if (!J.did) try {
        for (const [a, b] of fgSpans()) {
          const s0 = Math.max(a, x0), s1 = Math.min(b, x1); if (s1 <= s0) continue;
          const g = c.getContext('2d'), id = g.getImageData(s0 - x0, 0, s1 - s0, c.height);
          fgPass(new Uint32Array(id.data.buffer), s0, s1 - s0, c.height, bg); g.putImageData(id, s0 - x0, 0);
        }
      } catch (e) {}
    }
    return c;
  };
  // a frame about to show a chunk still waiting in FG_LATE finishes it first
  if (typeof drawWorld === 'function') {
    const dw = drawWorld;
    drawWorld = function (world, cam, bg, now) {
      FG_INFRAME++;
      try {
        if (FG_LATE.length && cam) {
          const vw = VW / ((world && world.zoom) || ZOOM);
          for (let i = FG_LATE.length - 1; i >= 0; i--) { const J = FG_LATE[i]; if (J.ch.x < cam.x + vw + 4 && J.ch.x + J.ch.w > cam.x - 4) fgLateStep(J, true); }
        }
        return dw.apply(this, arguments);
      } finally { FG_INFRAME--; }
    };
  }
}
// works on one late chunk (fgLate, a generator): its preparations a slice at a time, then in a fresh idle call the stamps, then
// the colours a band of rows at a time, each band put back on the canvas as it is done (so no slice runs long). With now set it
// all runs at once (a frame is about to show the chunk). Returns true once it is done (or dropped).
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
      g.putImageData(new ImageData(d, L.w, yb - ya), ox, ya, lx0, 0, lx1 - lx0, yb - ya);
      ya = yb;
      if (ya < p.Y1) yield;
    }
  }
}
function fgLateStep(J, now) {
  if (J.ch.c !== J.c) { const i = FG_LATE.indexOf(J); if (i >= 0) FG_LATE.splice(i, 1); return true; }
  const dl = FG_DL; if (now) FG_DL = Infinity;
  let done = true;
  try {
    if (!J.gen) J.gen = fgLate(J);
    let r = J.gen.next();
    while (now && !r.done) r = J.gen.next();
    done = r.done;
  } catch (e) {
  } finally { FG_DL = dl; }
  if (done) { const i = FG_LATE.indexOf(J); if (i >= 0) FG_LATE.splice(i, 1); FG_T.fill(0); }
  return done;
}
// AHEAD: while walking, the preparations of the unpainted chunks up to two chunks past the view are worked out in idle time, in
// slices of at most FG_AHEAD.slice ms (and never past the idle deadline), nearest first, so painting a chunk only stamps and
// recolours. Late chunks (above) come first.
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
  const left = dl && !dl.didTimeout ? dl.timeRemaining() - 0.5 : Q.slice;
  if (left < 1) { fgIdleAsk(); return; }
  const dl0 = FG_DL; FG_DL = performance.now() + Math.min(Q.slice, left);
  try {
    if (FG_LATE.length) { fgLateStep(FG_LATE[0], false); return; }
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
    if (FG_LATE.length || Q.job || fgAheadNext()) fgIdleAsk();
  }
}
if (typeof tendChunks === 'function' && typeof requestIdleCallback === 'function') {
  const base = tendChunks;
  tendChunks = function (bg, cam, vw) {
    base(bg, cam, vw);
    const Q = FG_AHEAD; if (Q.id || FGRASS.off || !fgSpans().length) return;
    const x = cam.x; if (Q.bg === bg && Math.abs(Q.cam - x) < 64 && Q.vw === vw && !FG_LATE.length) return;
    Q.bg = bg; Q.cam = x; Q.vw = vw;
    if (FG_LATE.length || Q.job || fgAheadNext()) fgIdleAsk();
  };
}
