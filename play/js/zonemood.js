'use strict';
// ZONE LOOKS (2026-11-28; the user picked all four from _mockups/zone_look_options.jpg). Each zone of the overworld gets its own
// light and colour and a few small, slow ambient touches. Calm and modest (a bedtime game): no flashing, no shake, never covering
// the screen, and the trees do not move.
//   1 Twilight Grove:   violet dusk grade, a soft dark edge, a warm pool of light round the hero, fireflies, a few purple leaves
//   2 Skyreach Isles:   sky-blue grade (takes the glare off the white clouds), warm sun glow top left, thin cloud wisps, feathers
//   3 Frozen Abyss:     cool grade, faint aurora ribbons along the top, light snowfall, a frosty edge, slow twinkles on the ice
//   4 Sunscorch Desert: golden grade, sun glow top right, thin wind streaks, dust motes, warm shade toward the bottom
// Drawn after the world and before the day/night veil and the weather (drawDayNight is wrapped: the look first, then the night).
// Only in the overworld's zones: never in towns, caves, interiors, rifts, arenas or the title. Between two zones (and into a town)
// the look fades by distance over ZMOOD.fade px, like z2tint.js's Z2T_FADE. The colour grade is one multiply fill; edges, glows and
// shade are baked once per zone and screen size into small canvases (drawn scaled up); particles come from fixed pools worked out
// from their index and the time (nothing is allocated per frame). Where the land's own weather (journey.js drawWeather) already
// has fireflies, leaves, snow or sand, this adds fewer or none of its own. PERFORMANCE Fast: no particles, only the light.
// mid: the grade's colour (multiplied over the world at strength a); edge / low: what it shades to at the edges / the bottom;
// sun: [side (-1 left, 1 right), colour, alpha]; frame: [colour, alpha, band width as a part of the screen]
const ZMOOD = {
  fade: 160,
  grove: { mid: [176, 158, 222], edge: [70, 52, 128], edgeFrom: 0.5, a: 0.5, firefly: 16, leaf: 4 },
  sky: { mid: [188, 210, 248], edge: [150, 178, 232], edgeFrom: 0.5, a: 0.55, sun: [-1, [255, 226, 160], 0.4], wisp: 4, feather: 6 },
  frost: { mid: [196, 214, 255], a: 0.5, frame: [[234, 244, 255], 0.42, 0.14], snow: 30, twinkle: 7 },
  desert: { mid: [255, 216, 150], low: [200, 128, 76], a: 0.45, sun: [1, [255, 236, 175], 0.38], streak: 7, mote: 14 },
  bake: {}, size: '',
};
const ZMOOD_KEY = { 1: 'grove', 2: 'sky', 3: 'frost', 4: 'desert' };
const zmClamp = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const zmMod = (a, n) => ((a % n) + n) % n;
// how much of each zone's look shows at world x: { zone: weight }, fading over ZMOOD.fade px across each border
function zmoodWeights(x) {
  const out = {};
  if (typeof REGIONS === 'undefined' || typeof regionIndexAt !== 'function') return out;
  if (typeof inTown === 'function' && inTown(x)) return out;
  const i = regionIndexAt(x), R = REGIONS[i]; if (!R) return out;
  const F = ZMOOD.fade, z = R.zone;
  let own = 1;
  const side = (N, d) => {
    if (!N || N.zone === z) return;
    if (z >= 0 && N.zone >= 0) { const t = zmClamp(0.5 + d / (2 * F)); own = Math.min(own, t); out[N.zone] = Math.max(out[N.zone] || 0, 1 - t); }
    else if (z >= 0) own = Math.min(own, zmClamp(d / F));
  };
  side(REGIONS[i - 1], x - R.ox * T);
  if (REGIONS[i + 1]) side(REGIONS[i + 1], REGIONS[i + 1].ox * T - x);
  if (z >= 0) out[z] = Math.max(out[z] || 0, own);
  return out;
}
// the land's own weather here (journey.js), so the looks don't stack the same particles twice
function zmoodWeatherKind(w) {
  const R = typeof REGIONS !== 'undefined' && REGIONS[w.region]; if (!R || R.zone < 0) return null;
  return (typeof WEATHER !== 'undefined' && WEATHER[R.tileset]) || (R.zone === 1 ? 'fireflies' : null);
}
function zmoodFireflyHere(w) {
  const R = typeof REGIONS !== 'undefined' && REGIONS[w.region]; if (!R) return false;
  const k = zmoodWeatherKind(w); return k === 'fireflies' || (R.zone === 1 && R.tileset === 1);
}
// ---- baked layers, at the canvas's full pixel size (drawn 1:1, no scaling: cheap even where the canvas is drawn without the
// graphics card). The grade: one opaque canvas drawn with multiply, its colour shading from the centre to the edges (the dark
// edge, the warm shade) so the grade and the edge are a single fill. Glows (lightening) are separate and baked only over the
// part of the screen they cover.
function zmCanvas(wd, ht) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(wd)); c.height = Math.max(1, Math.round(ht)); return c; }
function zmRadial(g, x, y, r, stops) { const rg = g.createRadialGradient(x, y, 0, x, y, r); for (const [o, c] of stops) rg.addColorStop(o, c); return rg; }
const zmRgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
function zmoodBake(key, D) {
  const size = `${VW}x${VH}x${D}`;
  if (ZMOOD.size !== size) { ZMOOD.size = size; ZMOOD.bake = {}; }
  if (ZMOOD.bake[key]) return ZMOOD.bake[key];
  const C = ZMOOD[key], W = Math.round(VW * D), H = Math.round(VH * D), B = {};
  // the grade
  const m = zmCanvas(W, H), g = m.getContext('2d');
  g.fillStyle = zmRgb(C.mid); g.fillRect(0, 0, W, H);
  if (C.edge) { g.fillStyle = zmRadial(g, W / 2, H / 2, Math.hypot(W, H) / 2, [[0, zmRgb(C.edge, 0)], [C.edgeFrom, zmRgb(C.edge, 0)], [1, zmRgb(C.edge, 1)]]); g.fillRect(0, 0, W, H); }
  if (C.low) { const lg = g.createLinearGradient(0, H * 0.5, 0, H); lg.addColorStop(0, zmRgb(C.low, 0)); lg.addColorStop(1, zmRgb(C.low, 1)); g.fillStyle = lg; g.fillRect(0, 0, W, H); }
  B.mul = m;
  // (LAG REPORT XFVKAU, 2026-12-07: a grade with no edge and no shade (the Frozen Abyss) is one flat colour: drawn as a flat fill,
  // so the multiply reads no picture over the whole screen each frame. Same pixels)
  B.flat = !C.edge && !C.low ? zmRgb(C.mid) : null;
  // a sun glow in one top corner: baked only over its square
  if (C.sun) {
    const [side, col, al] = C.sun, S = Math.round(Math.min(W, H) * 0.95), s = zmCanvas(S, S), sg = s.getContext('2d'), sx = side < 0 ? 0 : S;
    sg.fillStyle = zmRadial(sg, sx, 0, S, [[0, zmRgb(col, al)], [0.4, zmRgb(col, al * 0.4)], [1, zmRgb(col, 0)]]); sg.fillRect(0, 0, S, S);
    B.sun = s; B.sunX = side < 0 ? 0 : W - S;
    // PHONE COSTS (2026-11-28): the glow is a quarter disc in its square; it is drawn as 8 bands of rows, each only as wide as the
    // disc reaches at its top row (+1 px), so the empty far corner (about a sixth of the square) is not drawn at all
    B.sunBands = [];
    for (let i = 0, n = 8; i < n; i++) {
      const y0 = Math.round(S * i / n), y1 = Math.round(S * (i + 1) / n), ext = Math.min(S, Math.ceil(Math.sqrt(Math.max(0, S * S - y0 * y0))) + 1);
      B.sunBands.push([side < 0 ? 0 : S - ext, y0, ext, y1 - y0]);
    }
  }
  // the frosty edge: a frame of four soft bands (drawn as four strips, the clear middle skipped)
  if (C.frame) {
    const [col, al, fr] = C.frame, f = zmCanvas(W, H), fg = f.getContext('2d'), bx = Math.round(W * fr), by = Math.round(H * fr * 1.4);
    const band = (x0, y0, x1, y1, rx, ry, rw, rh) => { const lg = fg.createLinearGradient(x0, y0, x1, y1); lg.addColorStop(0, zmRgb(col, al)); lg.addColorStop(1, zmRgb(col, 0)); fg.fillStyle = lg; fg.fillRect(rx, ry, rw, rh); };
    band(0, 0, 0, by, 0, 0, W, by); band(0, H, 0, H - by, 0, H - by, W, by); band(0, 0, bx, 0, 0, 0, bx, H); band(W, 0, W - bx, 0, W - bx, 0, bx, H);
    B.frame = f; B.bx = bx; B.by = by;
  }
  if (key === 'frost') {
    // the aurora: a strip twice the screen wide (it tiles), two soft ribbons waving along it, built pixel by pixel once
    const AW = W * 2, AH = Math.ceil(H * 0.3), a = zmCanvas(AW, AH), ag = a.getContext('2d'), im = ag.createImageData(AW, AH), d = im.data;
    const rib = [[0.34, 0.16, 2, 0, [110, 255, 196], 0.62], [0.6, 0.13, 3, 1.7, [150, 196, 255], 0.5]];
    for (let x = 0; x < AW; x++) for (const [yc, amp, k, ph, col, al] of rib) {
      const u = (x / AW) * Math.PI * 2, mid = (yc + amp * Math.sin(u * k + ph) + 0.04 * Math.sin(u * k * 3 + ph)) * AH, th = AH * 0.11;
      const fade = 0.6 + 0.4 * Math.sin(u * (k + 1) + ph * 2);
      for (let y = 0; y < AH; y++) {
        const e = Math.exp(-(((y - mid) / th) ** 2)) * al * fade * (1 - y / AH * 0.6); if (e < 0.004) continue;
        const i = (y * AW + x) * 4, A0 = d[i + 3] / 255, A = e + A0 * (1 - e);
        for (let ch = 0; ch < 3; ch++) d[i + ch] = Math.round((col[ch] * e + d[i + ch] * A0 * (1 - e)) / A);
        d[i + 3] = Math.round(A * 255);
      }
    }
    ag.putImageData(im, 0, 0); B.aurora = a;
    // (PHONE COSTS: only the rows with any colour in them are drawn)
    let r0 = AH, r1 = 0;
    for (let y = 0; y < AH; y++) for (let x = 0; x < AW; x++) if (d[(y * AW + x) * 4 + 3]) { if (y < r0) r0 = y; r1 = y + 1; break; }
    B.auY0 = Math.min(r0, r1); B.auH = Math.max(0, r1 - B.auY0);
  }
  if (key === 'sky') {
    // a thin cloud wisp: a soft flat ellipse
    const s = zmCanvas(64, 10), sg = s.getContext('2d');
    sg.save(); sg.translate(32, 5); sg.scale(1, 10 / 64); sg.fillStyle = zmRadial(sg, 0, 0, 32, [[0, 'rgba(255,255,255,0.75)'], [0.5, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]); sg.fillRect(-32, -32, 64, 64); sg.restore();
    B.wisp = s;
  }
  if (key === 'grove') {
    const s = zmCanvas(16, 16), sg = s.getContext('2d');
    sg.fillStyle = zmRadial(sg, 8, 8, 8, [[0, 'rgba(220,255,140,0.55)'], [0.4, 'rgba(220,255,140,0.18)'], [1, 'rgba(220,255,140,0)']]); sg.fillRect(0, 0, 16, 16);
    B.fly = s;
    const p = zmCanvas(64, 64), pg = p.getContext('2d');
    pg.fillStyle = zmRadial(pg, 32, 32, 32, [[0, 'rgba(255,196,120,0.24)'], [0.5, 'rgba(255,186,110,0.10)'], [1, 'rgba(255,180,100,0)']]); pg.fillRect(0, 0, 64, 64);
    B.pool = p;
  }
  return (ZMOOD.bake[key] = B);
}
// ---- one zone's look at strength k
function zmoodDraw(key, k, w, cam, now, fast, Z) {
  const C = ZMOOD[key], D = ctx.canvas.width / VW, B = zmoodBake(key, D), nk = typeof nightK === 'function' && window.GAME ? nightK(GAME.profile) : 0, day = 1 - nk;
  const camX = cam.x * Z, camY = cam.y * Z;
  // the big layers in device pixels, 1:1
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  // the colour grade and its edge or shade: one multiply (lighter at night: the night's own veil does the rest)
  ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = k * C.a * (1 - 0.45 * nk);
  // (graded: the curse's one layer has it already, curselight.js)
  if (ZMOOD.graded) {} else if (B.flat) { ctx.fillStyle = B.flat; ctx.fillRect(0, 0, B.mul.width, B.mul.height); } else ctx.drawImage(B.mul, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  // the sun's glow (it fades out through dusk)
  // (1:1 copies of parts of the bakes: no smoothing, so a band's edge takes nothing from its neighbour)
  ctx.imageSmoothingEnabled = false;
  if (B.sun && day > 0) { ctx.globalAlpha = k * day; for (const [x, y, w, h] of B.sunBands) ctx.drawImage(B.sun, x, y, w, h, B.sunX + x, y, w, h); }
  if (B.frame) {
    const f = B.frame, W = f.width, H = f.height, bx = B.bx, by = B.by;
    ctx.globalAlpha = k; ctx.drawImage(f, 0, 0, W, by, 0, 0, W, by); ctx.drawImage(f, 0, H - by, W, by, 0, H - by, W, by);
    ctx.drawImage(f, 0, by, bx, H - by * 2, 0, by, bx, H - by * 2); ctx.drawImage(f, W - bx, by, bx, H - by * 2, W - bx, by, bx, H - by * 2);
  }
  if (B.aurora) {
    const AW = B.aurora.width, off = Math.round(zmMod((now / 90 + camX * 0.15) * D, AW));
    ctx.globalAlpha = k * (0.85 + 0.15 * Math.sin(now / 6000)) * (0.85 + 0.15 * nk);
    const y0 = B.auY0, h = B.auH;
    if (h > 0) { ctx.drawImage(B.aurora, 0, y0, AW, h, -off, y0, AW, h); if (AW - off < ctx.canvas.width) ctx.drawImage(B.aurora, 0, y0, AW, h, AW - off, y0, AW, h); }
  }
  ctx.restore();
  if (B.pool && w.player) {
    const p = w.player, R = 74 * Z / 1.5, x = (p.x - cam.x) * Z, y = (p.y - 12 - cam.y) * Z;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = k; ctx.drawImage(B.pool, x - R, y - R, R * 2, R * 2); ctx.globalCompositeOperation = 'source-over';
  }
  if (fast) return;
  const kind = zmoodWeatherKind(w), pad = 24, SW = VW + pad * 2, SH = VH + pad * 2;
  // a spot in screen space anchored to the world (it stays put as the camera moves), wrapping round the screen
  const sx = (u, par) => zmMod(u * SW - camX * par, SW) - pad, sy = (v, par) => zmMod(v * SH - camY * par, SH) - pad;
  const rnd = (i, s) => ((i * 9301 + 49297 + s * 7919) % 233280) / 233280;
  if (key === 'grove') {
    const nf = zmoodFireflyHere(w) ? 0 : C.firefly;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < nf; i++) {
      const x = sx(rnd(i, 1), 1) + Math.sin(now / 2300 + i * 1.7) * 18, y = sy(rnd(i, 2), 1) + Math.cos(now / 2900 + i * 2.3) * 12;
      const glow = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(now / 1400 + i * 1.3));
      ctx.globalAlpha = k * glow; ctx.drawImage(B.fly, x - 5, y - 5, 10, 10);
      ctx.globalAlpha = k * (0.4 + 0.5 * glow); ctx.fillStyle = '#f4ffc0'; ctx.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
    }
    ctx.globalCompositeOperation = 'source-over';
    const nl = kind === 'leaves' ? Math.min(3, C.leaf) : C.leaf;
    for (let i = 0; i < nl; i++) {
      const q = zmMod(now / (16000 + rnd(i, 3) * 8000) + rnd(i, 4), 1), sw = Math.sin(now / (1400 + rnd(i, 5) * 600) + i * 2);
      const x = zmMod(rnd(i, 6) * SW + q * 90 + sw * 8 - camX, SW) - pad, y = q * (VH + 20) - 10, flip = Math.cos(now / (900 + i * 130) + i);
      ctx.save(); ctx.globalAlpha = k * 0.8 * Math.sin(q * Math.PI); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(sw * 0.5); ctx.scale(Math.max(0.3, Math.abs(flip)), 1);
      ctx.fillStyle = i % 2 ? '#b48ae0' : '#9a6cc8'; ctx.fillRect(-2.5, -1.2, 5, 2.4); ctx.fillRect(-1.5, -2, 3, 0.8);
      ctx.fillStyle = '#6a4a98'; ctx.fillRect(-1.5, -0.3, 4, 0.6); ctx.restore();
    }
  }
  if (key === 'sky') {
    for (let i = 0; i < C.wisp; i++) {
      const L = 110 + rnd(i, 1) * 90, x = zmMod(rnd(i, 2) * (VW + L) + now / (140 + i * 30) - camX * 0.5, VW + L) - L, y = 20 + rnd(i, 3) * (VH - 60) - zmMod(camY * 0.3, 1);
      ctx.globalAlpha = k * (0.4 + 0.1 * Math.sin(now / 5000 + i)); ctx.drawImage(B.wisp, x, y, L, 10 + rnd(i, 4) * 6);
    }
    for (let i = 0; i < C.feather; i++) {
      const q = zmMod(now / (14000 + rnd(i, 5) * 7000) + rnd(i, 6), 1), sw = Math.sin(now / (1600 + i * 170) + i);
      const x = zmMod(rnd(i, 7) * SW + q * 120 + sw * 10 - camX, SW) - pad, y = q * (VH + 20) - 10, flip = Math.cos(now / (1100 + i * 90) + i);
      ctx.save(); ctx.globalAlpha = k * 0.8 * Math.sin(q * Math.PI); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(0.6 + sw * 0.4); ctx.scale(Math.max(0.3, Math.abs(flip)), 1);
      if (i % 2) { ctx.fillStyle = '#ffffff'; ctx.fillRect(-3, -0.8, 6, 1.6); ctx.fillStyle = '#c8d8f0'; ctx.fillRect(-3, -0.2, 6, 0.4); }
      else { ctx.fillStyle = '#ffc8dc'; ctx.fillRect(-1.5, -1.2, 3, 2.4); ctx.fillStyle = '#ff9ec0'; ctx.fillRect(-0.5, -0.5, 1, 1); }
      ctx.restore();
    }
  }
  if (key === 'frost') {
    const ns = kind === 'snow' ? 0 : C.snow;
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < ns; i++) {
      const q = zmMod(now / (11000 + rnd(i, 1) * 7000) + rnd(i, 2), 1), x = zmMod(rnd(i, 3) * SW + Math.sin(now / 1500 + i) * 10 + q * 26 - camX * 0.6, SW) - pad, y = q * (VH + 10) - 5;
      const big = i % 4 === 0; ctx.globalAlpha = k * (big ? 0.8 : 0.6);
      if (big) ctx.fillRect(x - 1, y - 1, 2, 2); else ctx.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
    }
    for (let i = 0; i < C.twinkle; i++) {
      const tw = 0.5 + 0.5 * Math.sin(now / 1800 + i * 2.4); if (tw < 0.25) continue;
      const x = sx(rnd(i, 4), 1), y = sy(rnd(i, 5), 1), L = 1.2 + 1.2 * tw;
      ctx.globalAlpha = k * 0.6 * tw; ctx.fillStyle = '#e8f6ff'; ctx.fillRect(x - L, y - 0.35, L * 2, 0.7); ctx.fillRect(x - 0.35, y - L, 0.7, L * 2);
    }
  }
  if (key === 'desert') {
    const storm = typeof sandstormK === 'function' ? 1 - sandstormK() : 1, sand = kind === 'sand';
    for (let i = 0; i < C.streak; i++) {
      const q = zmMod(now / (5200 + rnd(i, 1) * 2600) + rnd(i, 2), 1), L = 18 + rnd(i, 3) * 22, x = VW + 30 - q * (VW + 80), y = zmMod(rnd(i, 4) * SH - camY, SH) - pad;
      ctx.globalAlpha = k * storm * 0.22 * Math.sin(q * Math.PI); ctx.fillStyle = '#fff4d8'; ctx.fillRect(x, y, L, 0.8);
    }
    const nm = sand ? Math.round(C.mote / 2) : C.mote;
    ctx.fillStyle = '#ffe8b0';
    for (let i = 0; i < nm; i++) {
      const x = sx(rnd(i, 5), 1) + Math.sin(now / 2600 + i * 1.9) * 14 - zmMod(now / 160 + i * 40, 60), y = sy(rnd(i, 6), 1) + Math.cos(now / 3100 + i) * 8;
      ctx.globalAlpha = k * storm * (0.3 + 0.25 * Math.sin(now / 2000 + i)); ctx.fillRect(x, y, 1.1, 1.1);
    }
  }
}
// the whole thing, for the hero's spot in the overworld
function drawZoneMood(w, cam, now) {
  if (!w || !cam || !w.overworld || w.interior || w.cave || w.rift || w.arena) return;
  if (window.GAME && GAME.scene && GAME.scene !== 'world') return;
  const Z = w.zoom || ZOOM, cx = cam.x + VW / Z / 2, W = zmoodWeights(cx), fast = !!(typeof SET !== 'undefined' && SET.fast);
  ctx.save(); ctx.imageSmoothingEnabled = true;
  try { for (const z in W) { const key = ZMOOD_KEY[z], k = W[z]; if (key && k > 0.01) zmoodDraw(key, k, w, cam, now, fast, Z); } }
  finally { ctx.restore(); }
}
{
  const base = drawDayNight;
  drawDayNight = (w, cam, now, ...r) => {
    try { drawZoneMood(w, cam, now); } catch (e) { if (!drawZoneMood.warned) { drawZoneMood.warned = true; console.warn('zone mood', e); } }
    return base(w, cam, now, ...r);
  };
}
