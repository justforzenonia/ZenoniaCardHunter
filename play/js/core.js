'use strict';
// Core: canvas, input, image cache, sprite/animation drawing, text & UI primitives, RNG, save.
const D = window.GAME_DATA;
// how many cards the bag holds; past it a found card waits in Storage at home (main.js HOME_STORE_CAP). 200 until 2026-11-30, written
// out in 14 places; a player with over 1,000 kinds of card found it too few
const CARD_BAG_MAX = 400;
// Layout is authored in a 640×360 "logical" space. The canvas backing store is RES× that, so text
// and UI render crisply, and the game world is drawn with an extra ZOOM so sprites appear larger.
const VW = 640, VH = 360, ZOOM = 0.95;   // the gameplay camera, pulled well back (1.05 until 2026-11-13: the user asked to see more)
// NATIVE RESOLUTION (2026-11-28, the user on a phone: "i cant read any text on mobile ... outline isnt smooth"). The drawing
// resolution was a fixed 2x (1280 x 720; 1x on FAST), shown stretched by any fraction with square-pixel scaling (x1.55 on their
// phone), so letter strokes came out 1 or 2 screen pixels wide, edges stepped and hairline seams showed. RES is now the number of
// the screen's own (device) pixels per game pixel where the game is shown, worked out once here at load, and resFit (below)
// shows the canvas 1:1 on those pixels, so nothing is resampled:
//   the size at load: the window (a desktop) or, on a touch screen, the window turned sideways (the game is landscape only)
//   RES = the canvas's CSS scale x devicePixelRatio, rounded down to a 1/40 step (so 640 x RES and 360 x RES are whole pixels,
//   exactly, even in floating point: see step);
//   it may be fractional (2.575, 3.1). A cap keeps the pixels drawn each frame in check: SHARP <= RES_FIT.cap.sharp, FAST <=
//   RES_FIT.cap.fast (FAST keeps its other savings, perfmemo.js). Over the cap the size is the screen's divided by a whole
//   number (shown x2, x3 with square pixels, exact) when that keeps at least RES_FIT.keep of the capped size, else the capped
//   size itself, shown smoothly scaled. Never below 1.
// A window resized or a phone turned after load keeps this RES (many drawings are baked at it, e.g. heart.js, townlife.js,
// deckcircuit.js): resFit then shows the canvas at a whole multiple where that fits, else smoothly scaled (not square-pixel
// stretched); the next load picks the new size. resPick is plain maths (no page), so tools can test it.
// (step: down to a 1/40 whose 640x and 360x come out as exact whole numbers in floating point, so code that sizes a canvas
// VW * RES, or checks one against it, daynight.js DARK, sees the very same whole number)
function resPick(o) {
  const C = 640 * 360, cap = o.fast ? o.capFast : o.capSharp, maxR = Math.sqrt(cap / C), exact = r => Number.isInteger(r * 640) && Number.isInteger(r * 360);
  const step = v => { let n = Math.floor(v * 40 + 1e-6); while (n > 40 && !exact(n / 40)) n--; return n / 40; };
  let W = o.W, H = o.H; if (o.touch && H > W) { const t = W; W = H; H = t; }
  const N = Math.min(W / 640, H / 360) * o.dpr;
  if (!(N > 0) || !(maxR > 0)) return { res: o.fast ? 1 : 2, mode: 'fallback', native: 0 };
  if (N <= maxR + 1e-9) return { res: Math.max(1, step(N)), mode: 'native', native: N };
  const k = Math.ceil(N / maxR - 1e-9), rk = step(N / k);
  if (rk >= o.keep * maxR && rk >= 1) return { res: rk, mode: 'x' + k, native: N };
  return { res: Math.max(1, step(maxR)), mode: 'capped', native: N };
}
// the size the game is given in CSS pixels: the window, or the visible part of it when that is smaller (a phone's keyboard)
function resAvail() {
  const vv = window.visualViewport;
  return { W: Math.min(innerWidth, vv && vv.width ? vv.width : innerWidth), H: Math.min(innerHeight, vv && vv.height ? vv.height : innerHeight) };
}
const RES_FIT = (() => {
  let fast = false; try { fast = !!JSON.parse(localStorage.getItem('zch_settings') || '{}').fast; } catch (e) {}
  const F = { fast, cap: { sharp: 2.6e6, fast: 1.0e6 }, keep: 0.85, dpr: 1, touch: false, pick: null, show: null };
  try {
    const A = resAvail(); F.dpr = window.devicePixelRatio || 1;
    F.touch = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
    F.pick = resPick({ W: A.W, H: A.H, dpr: F.dpr, touch: F.touch, fast, capSharp: F.cap.sharp, capFast: F.cap.fast, keep: F.keep });
  } catch (e) { F.pick = { res: fast ? 1 : 2, mode: 'fallback', native: 0 }; }
  return F;
})();
const RES = RES_FIT.pick.res;
// a logical position placed on a whole screen pixel (under the plain RES transform, resetView)
const resSnap = v => Math.round(v * RES) / RES;
// the letter spacing some card titles use was tuned in RES units at the old 2x (canvas letter spacing scales with the drawing):
// they use this fixed 2, so their look stays the same at any RES
const RES_LOOK = 2;
const WVW = VW / ZOOM, WVH = VH / ZOOM;          // world view size in map pixels
const cv = document.getElementById('c');
cv.width = Math.round(VW * RES); cv.height = Math.round(VH * RES);
// (let, 2026-11-29: hudbake.js hlBake points ctx at a small canvas for a moment to keep a copy of a still HUD part, then back)
let ctx = cv.getContext('2d');

// NATIVE RESOLUTION: the canvas shown at a whole number of screen pixels per canvas pixel (1 when nothing changed since load),
// placed on whole screen pixels (a half-pixel offset would blur it too), letterboxed in the dark page; when no whole multiple
// fits within PIXFIT.lose (main.js) of the full size, it fills the window smoothly scaled instead (image-rendering auto).
function resFit() {
  const A = resAvail(), dpr = window.devicePixelRatio || 1, bw = cv.width, bh = cv.height;
  const P = typeof PIXFIT !== 'undefined' ? PIXFIT : { lose: 0.15, on: true };
  const f = Math.min(A.W * dpr / bw, A.H * dpr / bh); if (!(f > 0)) return;
  const n = Math.floor(f + 1e-6), whole = P.on !== false && n >= 1 && n >= f * (1 - P.lose);
  const dw = whole ? bw * n : Math.max(1, Math.floor(bw * f)), dh = whole ? bh * n : Math.max(1, Math.floor(bh * f));
  const L = Math.max(0, Math.round((innerWidth * dpr - dw) / 2)), T = Math.max(0, Math.round((innerHeight * dpr - dh) / 2));
  const S = cv.style, set = (k, v) => { if (S[k] !== v) S[k] = v; };
  set('position', 'fixed'); set('left', L / dpr + 'px'); set('top', T / dpr + 'px');
  set('width', dw / dpr + 'px'); set('height', dh / dpr + 'px'); set('imageRendering', whole ? 'pixelated' : 'auto');
  RES_FIT.show = { k: whole ? n : f, whole, dw, dh, dpr };
}
function fitCanvas() { resFit(); }
addEventListener('resize', fitCanvas); fitCanvas();
new ResizeObserver(fitCanvas).observe(document.documentElement);
function resetView() { ctx.setTransform(RES, 0, 0, RES, 0, 0); ctx.imageSmoothingEnabled = false; }
// every frame starts from a clean drawing state (main.js frame): a colour filter, fade or blend left on by a drawing step that failed
// before its ctx.restore() would otherwise tint everything after it, frame after frame (the user once saw the whole game turn
// purple, 2026-11-18). Unclosed saves are unwound first, then each setting is put back to its default.
function frameReset() {
  for (let k = 0; k < 64 && (ctx.filter !== 'none' || ctx.globalAlpha !== 1 || ctx.globalCompositeOperation !== 'source-over'); k++) ctx.restore();
  ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0; ctx.shadowColor = 'rgba(0,0,0,0)';
  resetView();
}
resetView();

// ---------- images ----------
// Each page load asks for fresh copies (the stamp changes every load), so replaced art always shows after a reload
// instead of an old copy the browser kept from before.
const IMGS = {}, IMG_STAMP = D.version + '_' + (window.ZCH_BUILD || Date.now());   // (by build id on the website and app, so the browser can keep them)
// (the kind of picture by its first byte: FF a jpg, R (RIFF) a lossless WebP, else a png: tools/build_pack.py)
const packBlob = P => { const b = ASSET_PACK.bytes.subarray(P[0], P[0] + P[1]); return new Blob([b], { type: b[0] === 0xff ? 'image/jpeg' : b[0] === 0x52 ? 'image/webp' : 'image/png' }); };
// (js/boot.js, THE BEACH FIRST: a new player's pictures that are still on their way)
const imgLate = src => { const A = window.ASSET_PACK, P = A && A.index[src]; return !!(P && A.have !== undefined && A.have >= 0 && P[0] + P[1] > A.have); };
function img(src) {
  if (!src) return null;
  let i = IMGS[src];
  if (!i) {
    i = IMGS[src] = new Image(); i.tries = 0;
    i.addEventListener('error', () => { if (++i.tries < 6) setTimeout(() => { i.src = `${src}?v=${IMG_STAMP}&r=${i.tries}`; }, 300 * i.tries); });   // a dropped request tries again
    if (imgLate(src)) {   // (it says "not loaded" until its bytes are in, so nothing keeps an empty copy of it)
      Object.defineProperty(i, 'complete', { value: false, configurable: true });
      ASSET_PACK.wait.push(() => { delete i.complete; imgFill(i, src); }); return i;
    }
    imgFill(i, src);
  }
  return i;
}
function imgFill(i, src) {
    const P = window.ASSET_PACK && ASSET_PACK.have !== -1 && ASSET_PACK.index[src];   // from the pack if it's in there (tools/build_pack.py)
    if (!P && window.ZCH_LIVE) i.crossOrigin = 'anonymous';   // (the app running the website's game, boot.js: an image from the website, asked for so the canvas can still read its pixels)
    i.src = P ? URL.createObjectURL(packBlob(P)) : src + '?v=' + IMG_STAMP;
    // C7 (2026-11-27): a picture from the pack lets go of its blob address once it has loaded (or failed, and retries from the
    // server), so the blob's copy of its bytes can be freed; the loaded image itself stays usable for drawing and pixel reads
    if (P) { const url = i.src, drop = () => { i.removeEventListener('load', drop); i.removeEventListener('error', drop); URL.revokeObjectURL(url); }; i.addEventListener('load', drop); i.addEventListener('error', drop); }
}
const PRELOAD_MAX = 40000;
function preloadAll() {
  const srcs = [];
  const walk = o => {
    if (typeof o === 'string' && o.startsWith('assets/') && o.endsWith('.png')) srcs.push(o);
    else if (Array.isArray(o)) { if (o.length && typeof o[0] === 'number') return; o.forEach(walk); }
    else if (o && typeof o === 'object') Object.values(o).forEach(walk);
  };
  walk(D);
  if (typeof CLASSES !== 'undefined') CLASSES.forEach(C => C.bodySheet && srcs.push(C.bodySheet, 'assets/hero_hand.png'));   // heroes on their own sheet (OmegaKingX, Archer)
  if (typeof CARD_FRAMES !== 'undefined') srcs.push(...CARD_FRAMES.map(F => F.src));
  if (typeof MINI_FRAMES !== 'undefined') srcs.push(...MINI_FRAMES);   // the mini card frames (inventory.js)   // the trading-card frames (cards.js)
  if (typeof HOLE_PLATE_ART !== 'undefined') srcs.push(...HOLE_PLATE_ART.map(A => A.src), 'assets/fish_sheet.png', 'assets/ui_border_006.png', 'assets/ui_divider.png', 'assets/ki_orb.png', 'assets/ki_bomb.png', 'assets/ki_dragon.png', 'assets/ki_aura.png', 'assets/ki_rise.png', 'assets/quest_mark.png', 'assets/quest_star.png', 'assets/butcher.png',  'assets/spring_lily.png', 'assets/animals/chicken_walk.png', 'assets/animals/chicken_eat.png', 'assets/animals/cow_walk.png', 'assets/animals/cow_eat.png', 'assets/animals/llama_walk.png', 'assets/animals/llama_eat.png', 'assets/animals/pig_walk.png', 'assets/animals/pig_eat.png', 'assets/animals/sheep_walk.png', 'assets/animals/sheep_eat.png', 'assets/casino_fx.png', 'assets/casino_coin.png', 'assets/casino_hall.jpg', 'assets/hud_panel_warm.png', 'assets/hud_slot_warm.png', 'assets/hud_bar_a_warm.png', 'assets/hud_bar_b_warm.png');   // the black holes' painted plates and craters (caves.js), so they never pop in
  // LATER, NOT AT START (C3, 2026-11-27: every image was decoded before the title, ~393 MB of pixels, slow and heavy on phones):
  // the biggest sheets, used only in raids or by big casts, are left out here and warmed one at a time in the background once
  // the game runs (a sheet asked for sooner simply loads then)
  const LATER = /assets\/(raid\w*|hollow_fx|level_fx|extra_fx|spellcraft|fx_skill)[^/]*\.png$/;
  const later = [...new Set(srcs.filter(s => LATER.test(s)))]; for (let k = srcs.length - 1; k >= 0; k--) if (LATER.test(srcs[k])) srcs.splice(k, 1);
  // (the effect sheets first: casts happen in everyday play, raids less often)
  const FXS = ['assets/level_fx.png', 'assets/hollow_fx.png', 'assets/extra_fx.png', 'assets/spellcraft.png', 'assets/fx_skill.png'];
  for (const f of FXS.slice().reverse()) { const k = later.indexOf(f); if (k >= 0) later.splice(k, 1); later.unshift(f); }
  { const q = [...new Set(srcs.filter(imgLate))]; if (q.length) { for (let k = srcs.length - 1; k >= 0; k--) if (imgLate(srcs[k])) srcs.splice(k, 1); later.push(...q); } }   // (a new player: these come behind the title)
  const warm = () => { const s = later.shift(); if (!s) return; const i = img(s), go = () => setTimeout(warm, 1200); if (i.complete && i.naturalWidth) go(); else { i.addEventListener('load', go, { once: true }); i.addEventListener('error', go, { once: true }); } };
  setTimeout(warm, 8000);
  const status = document.getElementById('load'), head = status ? status.textContent.split(' (')[0] : ''; let done = 0;
  const tick = () => { done++; if (status) status.textContent = `${head} (${done} / ${srcs.length})`; };
  const all = Promise.all(srcs.map(s => new Promise(r => { const i = img(s), ok = () => { tick(); r(); }; if (i.complete && i.naturalWidth) return ok(); i.addEventListener('load', ok); i.addEventListener('error', () => { if (i.tries >= 6) ok(); }); })));   // (waits through the retries)
  // (2026-11-27: the world is built only once every script has run. Release bundles run one after another, and main.js's start
  // could otherwise begin before the later ones, e.g. desert.js's townsfolk: "list is not iterable". boot.js sets zchAllRun.)
  return Promise.race([all, new Promise(r => setTimeout(r, PRELOAD_MAX))]).then(() => window.zchAllRun).then(() => { if (status) status.textContent = 'Building the world…'; });   // (a stuck image finishes loading in play instead of holding up the game)
}

// ---------- input ----------
const keys = new Set(), pressed = new Set();
const typed = [];   // printable characters typed this frame (for name entry)
const mouse = { x: 0, y: 0, click: false, down: false };
const BLOCK = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'];
addEventListener('keydown', e => {
  if (BLOCK.includes(e.code)) e.preventDefault();
  if (!keys.has(e.code)) pressed.add(e.code);
  if (e.key && e.key.length === 1 && !e.ctrlKey && !e.metaKey) typed.push(e.key);
  keys.add(e.code);
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
cv.addEventListener('mousedown', e => {
  const r = cv.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * VW / r.width; mouse.y = (e.clientY - r.top) * VH / r.height;
  mouse.click = true; mouse.down = true;
});
addEventListener('mouseup', () => { mouse.down = false; });
cv.addEventListener('mousemove', e => {   // keep the pointer position current so held HUD buttons follow it
  const r = cv.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * VW / r.width; mouse.y = (e.clientY - r.top) * VH / r.height;
});
const isDown = (...c) => c.some(k => keys.has(k));
const hit = (...c) => c.some(k => pressed.has(k));
function consume(...c) { c.forEach(k => pressed.delete(k)); }
function endFrameInput() { pressed.clear(); typed.length = 0; mouse.click = false; }
function clicked(x, y, w, h) { return mouse.click && mouse.x >= x && mouse.x < x + w && mouse.y >= y && mouse.y < y + h; }

// ---------- animation ----------
// seq: [[frameIdx, ms, dx, dy], ...]
function seqDur(seq, speed = 1) { let t = 0; for (const f of seq) t += f[1]; return t / speed; }
function seqFrame(seq, t, loop, speed = 1) {
  if (!seq || !seq.length) return null;
  const total = seqDur(seq, speed);
  if (loop) t = ((t % total) + total) % total; else t = Math.min(t, total - 0.01);
  for (const f of seq) { const d = f[1] / speed; if (t < d) return f; t -= d; }
  return seq[seq.length - 1];
}

// rec: [x, y, w, h, offX, offY]
function drawRec(image, rec, x, y, flipX = false, scale = 1) {
  if (!rec || !image || image.complete === false) return;   // canvases have no .complete
  const dx = x + rec[4] * scale, dy = y + rec[5] * scale;
  if (flipX) {
    ctx.save(); ctx.translate(Math.round(x), 0); ctx.scale(-1, 1);
    ctx.drawImage(image, rec[0], rec[1], rec[2], rec[3], Math.round(-rec[4] * scale - rec[2] * scale), Math.round(dy), rec[2] * scale, rec[3] * scale);
    ctx.restore();
  } else {
    ctx.drawImage(image, rec[0], rec[1], rec[2], rec[3], Math.round(dx), Math.round(dy), rec[2] * scale, rec[3] * scale);
  }
}
// A FINER SHEET (2026-12-26, Aven): bank.den sheet pixels make one game pixel, so his pictures keep every pixel of the user's art.
// rec: [sheet x, sheet y, w, h, ox, oy, mirrored, size], w to oy in game pixels. CRISP (the user: "the frames arnt detailed and crisp"): the
// browser's own shrinking smeared him, so denShot makes each picture once at the exact screen size (a sharp filter, a touch of sharpening,
// its spot worked in to a part of a pixel so nothing shakes) and it is laid on whole screen pixels. draw(im, sx, sy, sw, sh, dx, dy, dw, dh)
const DENS = { ids: new WeakMap(), nid: 1, map: new Map(), cap: 220, frame: -1, made: 0, perFrame: 6 };
// BIG PORTRAITS (2026-12-26, the user on the title screen: "the way he looks here is ugly make character maller"): stretched to the other heroes' size
// his fine art went soft. A portrait shows him about DENP.big times the game's size (a small one DENP.small), at a whole number of screen pixels
// per sheet pixel when one lies between the two limits; else that size, softly.
const DENP = { from: 2.3, big: [2.4, 2, 2.85], small: [1.25, 1, 1.35] };
function denFit(bank, scale) {
  const a = Math.abs(ctx.getTransform().a) || 1, D = bank.den, [mid, lo, hi] = scale >= DENP.from ? DENP.big : DENP.small; if (scale <= mid && scale * a <= D) return scale;
  const s = Math.max(1, Math.round(mid * a / D)) * D / a; return s >= lo && s <= hi ? s : Math.min(scale, mid);
}
function denDraw(bank, rec, image, x, y, s, draw) {
  const D = bank.den, t = ctx.getTransform(), sm = ctx.imageSmoothingEnabled, q = ctx.imageSmoothingQuality, k = rec[7] || 1;
  const w = rec[2] * s, h = rec[3] * s, sw = Math.round(rec[2] * D / k), sh = Math.round(rec[3] * D / k);
  if (!t.b && !t.c && t.a > 0 && Math.abs(t.a - t.d) < 1e-6) {
    const N = DENS.crisp ? Math.round(t.a * s / D) : 0;
    if (N >= 1 && Math.abs(t.a * s / D - N) < 0.02) {   // (a portrait: his own pixels, each N screen pixels, nothing smoothed)
      const X = Math.round((Math.round(x) + rec[4] * s) * t.a + t.e), Y = Math.round((Math.round(y) + rec[5] * s + h) * t.d + t.f) - sh * N; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
      if (rec[6]) { ctx.translate(X + sw * N, Y); ctx.scale(-1, 1); draw(image, rec[0], rec[1], sw, sh, 0, 0, sw * N, sh * N); } else draw(image, rec[0], rec[1], sw, sh, X, Y, sw * N, sh * N);
      ctx.restore(); return;
    }
    const S = t.a * s, c = denShot(image, rec, sw, sh, S);
    if (c) {
      const X = Math.round(Math.round(x) * t.a + t.e) + c.dx, Y = Math.round(Math.round(y) * t.d + t.f) + c.dy;
      ctx.imageSmoothingEnabled = false; draw(c, 0, 0, c.width, c.height, (X - t.e) / t.a, (Y - t.f) / t.d, c.width / t.a, c.height / t.d); ctx.imageSmoothingEnabled = sm; return;
    }
  }
  const X = Math.round(x) + rec[4] * s, Y = Math.round(y) + rec[5] * s, fine = Math.hypot(t.a, t.b) * s * k < D;
  ctx.imageSmoothingEnabled = fine; if (fine) ctx.imageSmoothingQuality = 'medium';
  if (rec[6]) { ctx.save(); ctx.translate(X + w, Y); ctx.scale(-1, 1); draw(image, rec[0], rec[1], sw, sh, 0, 0, w, h); ctx.restore(); }
  else draw(image, rec[0], rec[1], sw, sh, X, Y, w, h);
  ctx.imageSmoothingEnabled = sm; ctx.imageSmoothingQuality = q;
}
// one picture at S screen pixels per game pixel: a canvas, and where its corner lies from his spot (dx, dy, whole screen pixels)
function denShot(image, rec, sw, sh, S) {
  if (rec[2] * rec[3] * S * S > 7e5 || !(sw > 0 && sh > 0)) return null;
  let id = DENS.ids.get(image); if (!id) DENS.ids.set(image, id = DENS.nid++);
  const key = id + '|' + rec[0] + ',' + rec[1] + ',' + rec[4] + ',' + rec[5] + (rec[6] ? 'm' : '') + '|' + Math.round(S * 1000), M = DENS.map; let c = M.get(key);
  if (c) { M.delete(key); M.set(key, c); return c; }
  const fr = Math.floor(performance.now() / 16); if (DENS.frame !== fr) { DENS.frame = fr; DENS.made = 0; } if (DENS.made++ >= DENS.perFrame) return null;
  try { c = denMake(image, rec, sw, sh, S); } catch (e) { return null; }
  M.set(key, c); if (M.size > DENS.cap) M.delete(M.keys().next().value);
  return c;
}
function denMake(image, rec, sw, sh, S) {
  const t = document.createElement('canvas'); t.width = sw; t.height = sh; const g = t.getContext('2d', { willReadFrequently: true });
  if (rec[6]) { g.translate(sw, 0); g.scale(-1, 1); } g.drawImage(image, rec[0], rec[1], sw, sh, 0, 0, sw, sh);
  const P = g.getImageData(0, 0, sw, sh).data, kx = rec[2] * S / sw, ky = rec[3] * S / sh, ox = rec[4] * S, oy = rec[5] * S;
  const dx = Math.floor(ox) - 1, dy = Math.floor(oy) - 1, W = Math.ceil(ox + sw * kx) - dx + 1, H = Math.ceil(oy + sh * ky) - dy + 1;
  // for each screen pixel along a side: the sheet pixels under it and their shares (Lanczos, 2 lobes)
  const lan = v => { v = Math.abs(v); if (v < 1e-6) return 1; if (v >= 2) return 0; const p = Math.PI * v; return 2 * Math.sin(p) * Math.sin(p / 2) / (p * p); };
  const shares = (n, N, k, o) => { const R = [], f = Math.max(1, 1 / k); for (let i = 0; i < N; i++) { const m = (i + 0.5 - o) / k - 0.5, a = Math.ceil(m - 2 * f), b = Math.floor(m + 2 * f), L = []; let u = 0; for (let j = a; j <= b; j++) { const v = lan((j - m) / f); u += v; if (j >= 0 && j < n) L.push(j, v); } for (let j = 1; j < L.length; j += 2) L[j] /= u; R.push(L); } return R; };
  const A = shares(sw, W, kx, ox - dx), B = shares(sh, H, ky, oy - dy), T = new Float32Array(W * sh * 4), O = new Float32Array(W * H * 4);
  for (let y = 0; y < sh; y++) for (let x = 0; x < W; x++) { const L = A[x], o = (y * W + x) * 4; for (let j = 0; j < L.length; j += 2) { const p = (y * sw + L[j]) * 4, al = P[p + 3] * L[j + 1]; if (!al) continue; T[o] += P[p] * al; T[o + 1] += P[p + 1] * al; T[o + 2] += P[p + 2] * al; T[o + 3] += al; } }
  for (let y = 0; y < H; y++) { const L = B[y]; for (let j = 0; j < L.length; j += 2) { let p = L[j] * W * 4, o = y * W * 4; const v = L[j + 1]; for (let e = o + W * 4; o < e; o++, p++) O[o] += T[p] * v; } }
  const c = document.createElement('canvas'); c.width = W; c.height = H; const cg = c.getContext('2d'), I = cg.createImageData(W, H), Q = I.data, C = new Float32Array(W * H * 3);
  for (let i = 0, n = W * H; i < n; i++) { const al = O[i * 4 + 3]; if (al > 1) for (let q = 0; q < 3; q++) C[i * 3 + q] = Math.max(0, Math.min(255, O[i * 4 + q] / al)); Q[i * 4 + 3] = Math.max(0, Math.min(255, (al - 127.5) * 1.7 + 127.5)); }
  // sharpen against the four neighbours that are part of him; the same step on all three colours, so no colour fringes
  const lum = i => 0.3 * C[i * 3] + 0.59 * C[i * 3 + 1] + 0.11 * C[i * 3 + 2];
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    if (!Q[i * 4 + 3]) continue; const l = lum(i); let s = 0, n = 0;
    if (x && Q[i * 4 - 1] > 90) { s += lum(i - 1); n++; } if (x < W - 1 && Q[i * 4 + 7] > 90) { s += lum(i + 1); n++; } if (y && Q[(i - W) * 4 + 3] > 90) { s += lum(i - W); n++; } if (y < H - 1 && Q[(i + W) * 4 + 3] > 90) { s += lum(i + W); n++; }
    const d = n ? (l - s / n) * 0.9 : 0; for (let q = 0; q < 3; q++) Q[i * 4 + q] = C[i * 3 + q] + d;
  }
  cg.putImageData(I, 0, 0); c.dx = dx; c.dy = dy; return c;
}
// bank: {img|imgs, frames}; entry: seq frame [fi, ms, dx, dy]
function drawBankFrame(bank, entry, x, y, opt = {}) {
  if (!entry) return;
  const image = bank.canvas || img(bank.imgs ? bank.imgs[Math.min(opt.pal || 0, bank.imgs.length - 1)] : bank.img);
  const rec = bank.frames[entry[0]];
  const s = opt.scale || 1;
  if (bank.den) { if (rec && image && image.complete !== false) denDraw(bank, rec, image, x + entry[2] * s, y + entry[3] * s, s, (...r) => ctx.drawImage(...r)); return; }
  drawRec(image, rec, x + entry[2] * s, y + entry[3] * s, false, s);
}

// ---------- text & UI ----------
// Game text: a sturdy, readable bold sans (Tahoma) at the screen's real resolution (TEXT_RES pixels per game pixel),
// a thin dark outline (about 1.5 screen pixels) and a gentle light-top / darker-bottom shade so it isn't flat. Each
// rendered label is cached (PIX), so it is only drawn once.
let FONT = 'Tahoma, Verdana, sans-serif';   // (let: fontpick.js can swap it)
const fontPx = size => Math.max(8, Math.round(size * 1.1));
// (NATIVE RESOLUTION, 2026-11-28: TEXT_RES was a fixed 2; labels are now drawn at the screen's own pixels, RES)
const PIX = new Map(), PIXC = document.createElement('canvas').getContext('2d'), TEXT_RES = RES;
// THE COZY FONT: Fredoka (assets/fonts, SIL Open Font License), soft and round. Until it has loaded (a moment) text uses Tahoma;
// then the cached labels are dropped so everything redraws in it. The phone buttons (touch.js) use it too.
try { new FontFace('Fredoka', 'url(assets/fonts/Fredoka.ttf)', { weight: '300 700' }).load().then(f => { document.fonts.add(f); FONT_ROUND = '"Fredoka", Tahoma, Verdana, sans-serif'; fontReady(); }).catch(() => {}); } catch (e) {}
// THE GAME'S LETTERS (2026-12-30, the user: "make all words except the title screen the same font as the damage, make sure its easily readable",
// "all letters/words in game"): the damage numbers' own pixel letters as a font file (assets/fonts/ZCHPixel.ttf, made by tools/build_pixel_font.py,
// small letters and accents drawn to match). Fredoka stays behind it for rare signs, and draws the title screen (pixfont.js).
let FONT_ROUND = FONT, FONT_PIXEL = '';
// (2026-12-31, the user: "give the option to swap back to original boubly font": SETTINGS → LETTERS. With Bubbly the pixel font leaves the page, so
// every place that names it falls back to Fredoka behind it; damage numbers are drawn, not written, and stay as they are)
let FACE_PIXEL = null; const lettersPixel = () => { try { return SET.letters !== 'bubbly'; } catch (e) { return true; } };
function lettersSet() {
  const on = !!FACE_PIXEL && lettersPixel(); if (FACE_PIXEL) try { if (on) document.fonts.add(FACE_PIXEL); else document.fonts.delete(FACE_PIXEL); } catch (e) {}
  FONT_PIXEL = on ? '"ZCH Pixel", ' : ''; fontReady(); try { qlLetGo(); HOLE_PIX.clear(); } catch (e) {}
}
function fontReady() { FONT = FONT_PIXEL ? FONT_PIXEL + FONT_ROUND : FONT_ROUND; PIX.clear(); TEXTW_MEMO.clear(); }
try { new FontFace('ZCH Pixel', 'url(assets/fonts/ZCHPixel.ttf)', { weight: '100 900' }).load().then(f => { FACE_PIXEL = f; lettersSet(); }).catch(() => {}); } catch (e) {}
function cssRgba(col) {   // any CSS colour -> [r, g, b, a]
  PIXC.fillStyle = '#000'; PIXC.fillStyle = col; const s = PIXC.fillStyle;
  if (s[0] === '#') return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16), 1];
  const v = s.slice(s.indexOf('(') + 1, -1).split(',').map(Number); return [v[0], v[1], v[2], v[3] ?? 1];
}
// shades: [top, middle, bottom] colours down the letters; outline: dark edge colour or null
// B6: a full memo drops only its oldest entries (a Map keeps insertion order), never everything at once
function memoTrim(M, max, drop) {
  if (M.size <= max) return;
  let n = drop; for (const k of M.keys()) { M.delete(k); if (--n <= 0) break; }
}
// TEXT STYLED LIKE PIXEL ART (2026-11-30; the user: the font "doesn't blend with the game", and picked option C of
// _mockups/text_blend_options.jpg, BUILD IT). Fredoka stays (smooth letters at the screen's own resolution, as readable as
// before), drawn a little bolder, in flat colour bands (light top, the colour, a darker foot) instead of a smooth gradient,
// over a hard blocky outline exactly one game pixel thick laid on the game-pixel grid, with a one-game-pixel drop shadow
// under it, no soft blur. Labels are placed on whole game pixels so the blocks line up with the pixel art.
// THINNER EDGE (2026-11-30, later the same day; the user played it: "looks smushed", the game-pixel-thick edge and the extra
// bold filled the gaps between letters and the holes of a, e, o. They picked B of _mockups/text_unsmush_options.jpg, BUILD IT):
// normal weight (bold 0), and the hard dark edge is now one SCREEN pixel thick, with a hard drop shadow one game pixel down
// (the edge's shape moved down round(RES) screen pixels, drawn behind). Flat colour bands, whole-game-pixel placement and
// normal letter spacing stay.
// TEXT_LOOK: bold (extra stroke, in game px; 0 = none), cut (how much a screen pixel must be covered by the letters to grow the
// edge from it), bands (where the top band and the foot band start, 0..1 down the letters), shadow (its colour), lightEdge (an
// outline brighter than this, 0..1, gets no shadow: pale ink with a cream edge on bubbles).
const TEXT_LOOK = { bold: 0, cut: 0.3, bands: [0.42, 0.8], shadow: 'rgba(0,0,0,0.55)', lightEdge: 0.6 };
// one work canvas the edges are laid out on (reused by every label, grown when a label is bigger)
const TEXT_EDGE = { c: null, g: null };
// textHardEdge(g, w, h, S, edge, shadow): the letters already drawn on g (w x h screen px, S screen px per game px) get a
// hard edge: every screen pixel the letters cover (by more than TEXT_LOOK.cut), grown by one pixel all round, takes the edge
// colour; that shape moved down round(S) pixels takes the shadow (if any) where it is not edge; both go in behind the letters
// (destination-over), so the letters' own soft rims sit on the edge. Runs once per cached label (never per frame).
// talkcircuit.js uses it for the talk box's words and name too.
function textHardEdge(g, w, h, S, edge, shadow) {
  if (!(w > 0 && h > 0)) return;
  const u = new Uint32Array(g.getImageData(0, 0, w, h).data.buffer), cut = Math.round(255 * TEXT_LOOK.cut), n = w * h;
  // (the pixel's alpha is its top byte: the screen's byte order is little-endian on every phone and PC the game runs on)
  const m = new Uint8Array(n), hr = new Uint8Array(n), e = new Uint8Array(n);
  for (let i = 0; i < n; i++) if ((u[i] >>> 24) > cut) m[i] = 1;
  // grown by one pixel: first along each row, then up and down
  for (let y = 0; y < h; y++) { const o = y * w; for (let x = 0; x < w; x++) hr[o + x] = m[o + x] | (x > 0 ? m[o + x - 1] : 0) | (x + 1 < w ? m[o + x + 1] : 0); }
  for (let y = 0; y < h; y++) { const o = y * w; for (let x = 0; x < w; x++) e[o + x] = hr[o + x] | (y > 0 ? hr[o + x - w] : 0) | (y + 1 < h ? hr[o + x + w] : 0); }
  const pack = c => (((Math.round(c[3] * 255) & 255) << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0;
  const E = pack(cssRgba(edge)), Z = shadow ? pack(cssRgba(shadow)) : 0, dy = Math.max(1, Math.round(S)), out = new Uint32Array(n);
  for (let i = 0; i < n; i++) if (e[i]) out[i] = E; else if (Z && i >= dy * w && e[i - dy * w]) out[i] = Z;
  const T = TEXT_EDGE;
  if (!T.c) { T.c = document.createElement('canvas'); T.g = T.c.getContext('2d', { willReadFrequently: true }); }
  if (T.c.width < w || T.c.height < h) { T.c.width = Math.max(T.c.width, w); T.c.height = Math.max(T.c.height, h); }
  T.g.putImageData(new ImageData(new Uint8ClampedArray(out.buffer), w, h), 0, 0);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over'; g.globalAlpha = 1; g.shadowBlur = 0; g.imageSmoothingEnabled = false;
  g.drawImage(T.c, 0, 0, w, h, 0, 0, w, h);
  g.restore();
}
// whether a colour is light (0..1 brightness over TEXT_LOOK.lightEdge), kept per colour
const TEXT_LIGHT = new Map();
function textLightCol(col) {
  let v = TEXT_LIGHT.get(col); if (v !== undefined) return v;
  const c = cssRgba(col); v = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255 > TEXT_LOOK.lightEdge; TEXT_LIGHT.set(col, v); return v;
}
function pixText(str, px, weight, shades, outline) {
  if (typeof tr === 'function') str = tr(str);   // (LANGUAGE, i18n.js: English passes straight through)
  // B6: sizes are rounded to half a pixel, so a size that wobbles a little reuses the same label
  px = Math.round(px * 2) / 2;
  const key = `${str}|${px}|${weight}|${shades.k || shades.join('/')}|${outline}|${FONT.length}`;   // (FONT.length: the title screen's round letters and the game's are kept apart)
  let P = PIX.get(key); if (P) return P;
  memoTrim(PIX, 900, 120);
  // (TEXT STYLED LIKE PIXEL ART: two game pixels of room on every side for the edge and the shadow; the label's corner is a
  // whole game pixel from the letters, so its cells are the game's pixels once drawPix places it on a whole game pixel)
  const S = TEXT_RES, fp = px * S, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), font = `${weight} ${fp}px ${FONT}`;
  g.font = font; const tw = g.measureText(str).width, padG = 2, pad = padG * S, w = Math.ceil(tw + pad * 2), h = Math.ceil(fp * 1.45 + pad * 2);
  c.width = w; c.height = h; g.font = font; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const gr = g.createLinearGradient(0, h / 2 - fp * 0.45, 0, h / 2 + fp * 0.45), B = TEXT_LOOK.bands;
  gr.addColorStop(0, shades[0]); gr.addColorStop(B[0], shades[0]); gr.addColorStop(B[0], shades[1]);
  gr.addColorStop(B[1], shades[1]); gr.addColorStop(B[1], shades[2]); gr.addColorStop(1, shades[2]);
  g.fillStyle = gr; g.strokeStyle = gr;
  if (TEXT_LOOK.bold > 0) { g.lineWidth = TEXT_LOOK.bold * S; g.strokeText(str, pad, h / 2); }
  g.fillText(str, pad, h / 2);
  if (outline) textHardEdge(g, w, h, S, outline, textLightCol(outline) ? null : TEXT_LOOK.shadow);
  // (w, pad, h: sizes in game pixels)
  P = { c, w: tw / S, pad: padG, h: h / S }; PIX.set(key, P); return P;
}
function drawPix(P, x, y, align) {
  const dx = align === 'center' ? x - P.w / 2 : align === 'right' ? x - P.w : x;
  // (NATIVE RESOLUTION: placed on a whole screen pixel, resSnap. TEXT STYLED LIKE PIXEL ART: under the plain game view, first
  // on a whole game pixel, so the blocky edge sits on the game's own pixel grid; scaled or turned drawings keep resSnap)
  const t = ctx.getTransform();
  if (t.a === RES && t.d === RES && !t.b && !t.c) ctx.drawImage(P.c, resSnap(Math.round(dx - P.pad)), resSnap(Math.round(y - P.h / 2)), P.c.width / TEXT_RES, P.c.height / TEXT_RES);
  else ctx.drawImage(P.c, resSnap(dx - P.pad), resSnap(y - P.h / 2), P.c.width / TEXT_RES, P.c.height / TEXT_RES);
}
// the colour lifted a little toward white at the top of the letters and deepened at the bottom
const SHADE_MEMO = new Map(), TEXTW_MEMO = new Map();   // (text runs ~150 times a frame: each colour's shades and each label's width are kept)
function shadeOf(col) {
  const hit = SHADE_MEMO.get(col); if (hit) return hit; memoTrim(SHADE_MEMO, 400, 60);
  const out = shadeOf0(col); out.k = out.join('/'); SHADE_MEMO.set(col, out); return out;   // (.k: the joined form pixText keys on)
}
function shadeOf0(col) {
  const c = cssRgba(col), mix = (k, t) => `rgba(${c.slice(0, 3).map(v => Math.round(v + (t - v) * k)).join(',')},${c[3]})`;
  return [mix(0.35, 255), col, mix(0.22, 0)];
}
// B7 (2026-11-27): text runs ~150 times a frame through its wrappers (settings.js: TEXT SIZE on pixText, BRIGHT HINTS on shadeOf;
// i18n's tr), each building strings and keys again. TEXT_MEMO keeps the finished label per colour, size, weight and string, so a
// repeat draw is three Map lookups. It is emptied whenever something those wrappers read changes (text size, bright hints,
// language and its dictionary, the font, or pixText / shadeOf being wrapped again), and when it grows past TEXT_MEMO.max.
const TEXT_MEMO = { m: new Map(), n: 0, max: 2500, ts: null, br: null, lang: null, dict: null, font: null, pt: null, sh: null, px: 0 };
function textMemoOk() {
  const M = TEXT_MEMO, S = typeof SET !== 'undefined' ? SET : null, I = typeof I18N !== 'undefined' ? I18N : null;
  const ts = S && S.textSize, br = S && S.bright, lang = I && I.lang, dict = I && I.dict;
  // (PIX shrinking means labels were dropped or redrawn, as langRedraw does: start again too)
  if (M.ts !== ts || M.br !== br || M.lang !== lang || M.dict !== dict || M.font !== FONT || M.pt !== pixText || M.sh !== shadeOf || PIX.size < M.px) {
    M.m.clear(); M.n = 0; M.ts = ts; M.br = br; M.lang = lang; M.dict = dict; M.font = FONT; M.pt = pixText; M.sh = shadeOf;
  }
}
// FADING WORDS (2026-12-25): a fade writes a new see-through amount into the colour every frame (0.8371…), so its label was drawn
// afresh each time, ~0.2 ms, and pushed other labels out of the store. An amount with more than two decimals goes to the nearest
// 1/20; colours written by hand (0.95) stay exactly as they are.
function textFade(col) {
  const i = col.lastIndexOf(','), d = col.indexOf('.', i); if (i < 0 || d < 0 || col.length - d < 5) return col;
  const a = parseFloat(col.slice(i + 1)); return a >= 0 && a <= 1 ? col.slice(0, i + 1) + Math.round(a * 20) / 20 + ')' : col;
}
function text(str, x, y, col = '#fff', size = 10, align = 'center', bold = true) {
  if (typeof col === 'string' && col.length > 14 && col.charCodeAt(3) === 97) col = textFade(col);
  textMemoOk();
  const M = TEXT_MEMO, s = typeof str === 'string' ? str : String(str), sz = bold ? size : -size;
  let a = M.m.get(col); if (!a) { a = new Map(); M.m.set(col, a); }
  let b = a.get(sz); if (!b) { b = new Map(); a.set(sz, b); }
  let P = b.get(s);
  if (!P) {
    P = pixText(s, fontPx(size), bold ? 700 : 400, shadeOf(col), 'rgba(16,10,6,0.95)');
    if (++M.n > M.max) { M.m.clear(); M.n = 0; }
    else b.set(s, P);
  }
  M.px = PIX.size;
  drawPix(P, x, y, align);
}
// text() squeezed into its own room (2026-12-30): a long word or translation is drawn narrower, never over its neighbour
function textIn(room, str, x, y, col, size, align = 'center', bold = true) {
  const w = textW(str, size, bold); if (w <= room) return text(str, x, y, col, size, align, bold);
  ctx.save(); ctx.translate(x, y); ctx.scale(Math.max(0.5, room / w), 1); text(str, 0, 0, col, size, align, bold); ctx.restore();
}
// (2026-12-30, the user: "make sure no words overlap and easy to read") for lines set out by hand: bigG() is 0 at the Normal text size and
// goes to 1 at a phone's Large, so rows can stand further apart as the letters grow; inkIn squeezes a parchment line into its room
const bigG = () => (typeof setTextPx === 'function' ? Math.min(1, (setTextPx(7) / 7 - 1) / 0.3) : 0);
function inkIn(room, str, x, y, col, size, align = 'left', bold = true, put = ink) {
  const w = textW(str, size, bold); if (w <= room) return put(str, x, y, col, size, align, bold);
  ctx.save(); ctx.translate(x, y); ctx.scale(Math.max(0.5, room / w), 1); put(str, 0, 0, col, size, align, bold); ctx.restore();
}
function textW(str, size = 10, bold = true) {
  if (typeof tr === 'function') str = tr(str);
  const px = fontPx(size), key = (bold ? 'b' : 'r') + px + FONT.length + '|' + str, hit = TEXTW_MEMO.get(key); if (hit !== undefined) return hit;
  memoTrim(TEXTW_MEMO, 3000, 300);
  ctx.font = `${bold ? 700 : 400} ${px}px ${FONT}`; const v = ctx.measureText(str).width; TEXTW_MEMO.set(key, v); return v;
}
// (LANGUAGE) for code that cuts lines by hand: trSplit translates the string, then splits it into words (Japanese: into
// characters, a run of Latin letters held together), and trSp() is what joins them again: ' ', or '' for Japanese
function trSplit(str) {
  str = typeof tr === 'function' ? tr(String(str)) : String(str);
  return typeof trNoSpaces === 'function' && trNoSpaces() ? (str.match(/[A-Za-z0-9{}%+.'\-]+|[\s\S]/g) || []) : str.split(' ');
}
const trSp = () => (typeof trNoSpaces === 'function' && trNoSpaces() ? '' : ' ');
function wrap(str, maxW, size = 9) {
  if (typeof tr === 'function') str = tr(String(str));
  const out = []; let line = '';
  // (Japanese has no spaces: its lines break between characters, a run of Latin letters or digits held together)
  const cjk = typeof trNoSpaces === 'function' && trNoSpaces(), sep = cjk ? '' : ' ';
  for (const w of cjk ? (str.match(/[A-Za-z0-9{}%+.'\-]+|[\s\S]/g) || []) : str.split(' ')) {
    const t = line ? line + sep + w : w;
    if (textW(t, size, false) > maxW && line) { out.push(line); line = w; } else line = t;
  }
  if (line) out.push(line);
  if (typeof trLines === 'function') trLines(out);   // (lines cut from a translation are not looked up again)
  return out;
}
function panel(x, y, w, h, border = '#c9a85a', fill = 'rgba(30,20,13,0.92)') {   // (dark cocoa, 2026-11-07: it was navy)
  ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = border; ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);
}
function bar(x, y, w, h, v, col, back = '#2a1d24') {
  ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = back; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = col; ctx.fillRect(x, y, Math.round(w * Math.max(0, Math.min(1, v))), h);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x, y, Math.round(w * Math.max(0, Math.min(1, v))), 1);
}
// Zenonia 2 item icons (18×18, 32-column grid, frame = item row) live at 'items' index ITEM2_BASE + row
const ITEM2_BASE = 10000;
D.icons.items2 = { img: 'assets/icons_items2.png', frames: [] };
for (const it of window.ITEMS2 || []) D.icons.items2.frames[it[0]] = [(it[0] % 32) * 18, Math.floor(it[0] / 32) * 18, 18, 18];
// Gold coins (assets/coins.png from tools/build_coins.py): 0-7 the spin of a dropped coin, 8 the shining coin used
// as the coin icon everywhere, 9 a pile of coins (the same art as the gold icon)
D.icons.coins = { img: 'assets/coins.png', frames: Array.from({ length: 10 }, (_, i) => [i * 32, 0, 32, 32]) };
const COIN_ICON = 8;
const coinIcon = (cx, cy, size) => iconCentered('coins', COIN_ICON, cx, cy, size);
// draw an item/skill icon centred on (cx, cy), scaled so its larger side is `size` px (icons differ: Zenonia 1 item
// icons are 8-14 px, Zenonia 2's 18 px). Many frames carry uneven transparent padding, so each icon is measured once
// (iconBox: the box around its visible pixels) and it is that box that sits dead centre in the slot.
const ICON_BOX = {};
function iconBox(b, rec, key) {
  if (ICON_BOX[key]) return ICON_BOX[key];
  const im = img(b.img); if (!im || !im.complete || !im.naturalWidth) return [0, 0, rec[2], rec[3]];
  // (LAG REPORT HF5FUT, 2026-12-03: a canvas kept on the CPU, willReadFrequently; one on the graphics card made each read wait for
  // the graphics card's work, 5-18 ms an icon on this PC, and the inventory's first opening read dozens of them: 270 ms here)
  const c = document.createElement('canvas'); c.width = rec[2]; c.height = rec[3];
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, rec[0], rec[1], rec[2], rec[3], 0, 0, rec[2], rec[3]);
  let d; try { d = g.getImageData(0, 0, rec[2], rec[3]).data; } catch (e) { return (ICON_BOX[key] = [0, 0, rec[2], rec[3]]); }
  let x0 = rec[2], y0 = rec[3], x1 = -1, y1 = -1;
  for (let y = 0; y < rec[3]; y++) for (let x = 0; x < rec[2]; x++) if (d[(y * rec[2] + x) * 4 + 3] > 24) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return (ICON_BOX[key] = x1 < 0 ? [0, 0, rec[2], rec[3]] : [x0, y0, x1 - x0 + 1, y1 - y0 + 1]);
}
function iconCentered(kind, idx, cx, cy, size) {
  let k = kind, i = idx;
  if (k === 'items' && typeof HOME_BASE !== 'undefined' && i >= HOME_BASE) { k = 'home'; i -= HOME_BASE; }
  else if (k === 'items' && i >= ITEM2_BASE) { k = 'items2'; i -= ITEM2_BASE; }
  const b = D.icons[k], rec = b && b.frames[i];
  if (!rec) return;
  const [bx, by, bw, bh] = iconBox(b, rec, k + ':' + i);
  const s = size / Math.max(14, rec[2], rec[3]), w = bw * s, h = bh * s;   // scale by the frame (sizes stay as before), centre the visible part
  ctx.drawImage(img(b.img), rec[0] + bx, rec[1] + by, bw, bh, resSnap(cx - w / 2), resSnap(cy - h / 2), w, h);
}
function icon(kind, idx, x, y, scale = 1) {
  if (kind === 'items' && idx >= ITEM2_BASE) { kind = 'items2'; idx -= ITEM2_BASE; scale *= 16 / 18; }
  const b = D.icons[kind];
  const rec = b.frames[idx];
  if (!rec) return;
  ctx.drawImage(img(b.img), rec[0], rec[1], rec[2], rec[3], Math.round(x), Math.round(y), rec[2] * scale, rec[3] * scale);
}

// ---------- rng ----------
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let UID = Date.now() % 100000 * 1000;
const uid = () => 'u' + (UID++).toString(36);

// ---------- save ----------
// J4 (2026-11-27): SAVE SLOTS. Up to SAVE_SLOT.n heroes on one device, picked on the title (saveslots.js). Slot 1 is the save
// every player already has, under the very same key; slots 2 and 3 add _s2 / _s3 to it (saveSlotTag: the backups, the app's
// copy and the online backup code follow the same rule). The slot in use is kept in localStorage 'zch_slot' and read once here:
// switching slots reloads the page, so a page only ever writes the one slot it started with.
const SAVE_SLOT = { n: 3, key: 'zch_slot', base: 'zenonia_card_hunters_v1', now: 1, gi: null };
SAVE_SLOT.now = (() => { try { const v = +localStorage.getItem(SAVE_SLOT.key); return v >= 1 && v <= SAVE_SLOT.n && v === Math.floor(v) ? v : 1; } catch (e) { return 1; } })();
const saveSlotTag = (name, n = SAVE_SLOT.now) => (n === 1 ? name : `${name}_s${n}`);
const saveSlotKey = n => saveSlotTag(SAVE_SLOT.base, n);
const SAVE_KEY = saveSlotKey(SAVE_SLOT.now);
// J4: worldgen.js reads the world seed from the slot 1 key by name as it loads; in slot 2 or 3 that one read is pointed at this
// slot's save instead. Only reads of that one key, and only until main.js loads (it puts getItem back).
if (SAVE_SLOT.now !== 1) {
  try {
    const gi = SAVE_SLOT.gi = Storage.prototype.getItem;
    Storage.prototype.getItem = function (k) { return gi.call(this, k === SAVE_SLOT.base && this === window.localStorage ? SAVE_KEY : k); };
  } catch (e) { SAVE_SLOT.gi = null; }
}
// SAVE QUEUE (D1, 2026-11-27): game.save runs on every pickup (~1,000 places), and each one wrote the whole hero. Now
// game.save hands the hero to saveQueue, which writes at most about once a second (the last state always lands, a moment
// later). It writes at once when the page is hidden or closing, on the way back to the title, before an export, and
// whenever anything calls saveGame itself (the queued hero goes first, so the order of writes never changes). The
// writes go through the global saveGame by name, so a test that stubs window.saveGame stops them too.
const SAVEQ = { gap: 1000, last: 0, timer: null, pend: null, busy: false, json: null, obj: null, warned: false };
// D2: the activity log (pr.glog, up to 80 lines in play) is saved with only its newest 30 lines
const SAVE_LOG_KEEP = 30;
// D5: every saved copy of a hero is made here. The compact form (savepack.js savePack: a new object, the hero is untouched)
// is used only where pack is true: the backups. The main save, the disk copy, exports and the online backup stay in the full
// form, because an older copy of the game (the app's built-in copy when the website's can't load, an older build importing
// a file) can only read that. (The coordinator, 2026-11-27.)
function saveJson(s, pack) {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return JSON.stringify(s);
  let o = pack && typeof savePack === 'function' ? savePack(s) : s;
  const g = s.glog;
  if (Array.isArray(g) && g.length > SAVE_LOG_KEEP) { if (o === s) o = Object.assign({}, s); o.glog = g.slice(0, SAVE_LOG_KEEP); }
  return JSON.stringify(o);
}
// D5: a saved hero read back from text, expanded to the form the game plays with (old full saves are read as they are)
function saveParse(str) { const p = JSON.parse(str); return typeof saveUnpack === 'function' ? saveUnpack(p) : p; }
// returns false when the browser would not store it (A6: storage full); savefile.js then makes room and tries again
function saveGame(s) {
  if (SAVEQ.pend && !SAVEQ.busy) {
    // D1: a queued hero is written first (or, when it is this same hero, this write covers it)
    if (SAVEQ.pend === s) saveDrop(); else saveFlush();
  }
  let str;
  try { str = saveJson(s); } catch (e) { console.warn('Save could not be prepared', e); return false; }
  SAVEQ.json = str; SAVEQ.obj = s;
  try { localStorage.setItem(SAVE_KEY, str); SAVEQ.last = Date.now(); return true; } catch (e) { console.warn('Save could not be stored (browser storage full or blocked)', e); return false; }
}
function loadGame() { try { return saveParse(localStorage.getItem(SAVE_KEY)); } catch (e) { return null; } }
// clears the queue without writing (only used when the very same hero is being written right now)
function saveDrop() { if (SAVEQ.timer) clearTimeout(SAVEQ.timer); SAVEQ.timer = null; SAVEQ.pend = null; }
// writes the queued hero now, if there is one
function saveFlush() {
  const p = SAVEQ.pend; saveDrop(); if (!p) return;
  SAVEQ.busy = true; SAVEQ.last = Date.now();
  try { saveGame(p); } catch (e) { console.warn('Queued save failed', e); } finally { SAVEQ.busy = false; }
}
function saveQueue(p) {
  if (!p) return;
  // a different hero waiting goes out first, so nothing is skipped
  if (SAVEQ.pend && SAVEQ.pend !== p) saveFlush();
  SAVEQ.pend = p;
  const hidden = typeof document !== 'undefined' && document.hidden, wait = SAVEQ.gap - (Date.now() - SAVEQ.last);
  // (a hidden page may never run a timer again: write now)
  if (hidden || wait <= 0) { saveFlush(); return; }
  if (!SAVEQ.timer) SAVEQ.timer = setTimeout(() => { SAVEQ.timer = null; saveFlush(); }, wait);
}
// A6: when the browser is out of room the hero is not lost from play, but the player should know, once per session
function saveFullWarn() {
  if (SAVEQ.warned) return; SAVEQ.warned = true;
  console.warn('Browser storage is full: the save could not be written');
  try { if (window.GAME && GAME.toast) GAME.toast('Your browser is out of room for saves — export your save from Settings', '#ffd27a'); } catch (e) {}
}
addEventListener('pagehide', () => { try { saveFlush(); } catch (e) {} });
addEventListener('beforeunload', () => { try { saveFlush(); } catch (e) {} });
document.addEventListener('freeze', () => { try { saveFlush(); } catch (e) {} });
document.addEventListener('visibilitychange', () => { if (document.hidden) try { saveFlush(); } catch (e) {} });
// D6: ask the browser to keep this site's storage (the save) instead of clearing it when space runs low; quiet if refused
try {
  const NS = navigator.storage;
  if (NS && NS.persist) Promise.resolve(NS.persisted ? NS.persisted() : false).then(on => on || NS.persist()).catch(() => {});
} catch (e) {}
