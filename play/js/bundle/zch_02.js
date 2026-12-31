'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_02.js'] = 1;
// ==== js/i18n.js ====
'use strict';
// LANGUAGE (2026-11-20, the user asked: "add auto translator English being default"; they picked Spanish, Japanese,
// Portuguese, French, German and Filipino, plus AUTO = follow the device's language).
// Every word the game draws goes through core.js pixText / textW / wrap, and each of those passes it through tr() here.
// English (the default) is untouched: tr() hands the string straight back.
// The translations are BUILT IN (offline, and in the phone app): assets/lang/<code>.json, made by tools/i18n_build.py from
// lang/_work (see DESIGN.md "Language"). Only the chosen language's file is loaded. A string the dictionary does not know
// stays English.
//   exact     "Fully rested" -> "Descansado"
//   patterns  a template literal `Healed ${n} HP` is stored as "Healed {0} HP"; the drawn "Healed 25 HP" matches it, and the
//             pieces that filled the gaps are translated too when they are known words (item names, places…)
//   CAPS      a name the code shouted with toUpperCase() is looked up as written, then matched against the known names
const LANGS = [['en', 'English'], ['auto', 'Auto'], ['es', 'Español'], ['pt', 'Português'], ['fr', 'Français'], ['de', 'Deutsch'], ['fil', 'Filipino'], ['ja', '日本語'], ['vi', 'Tiếng Việt']];   // (vi: Vietnamese, 2026-12-02; drawn in Lato, see langpick.js LPK_FONT)
const I18N = { lang: 'en', want: 'en', dict: null, pats: null, caps: null, out: new Set(), lines: new Set(), memo: new Map(), loading: null };
// AUTO: the first of the device's languages the game has, else English
function langAuto() {
  let list = []; try { list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en']; } catch (e) {}
  for (const l of list) {
    const b = String(l).toLowerCase();
    if (b.startsWith('fil') || b.startsWith('tl')) return 'fil';
    const c = b.slice(0, 2); if (LANGS.some(L => L[0] === c && c !== 'auto')) return c;
  }
  return 'en';
}
const langName = code => (LANGS.find(L => L[0] === code) || LANGS[0])[1];
// the label the LANGUAGE setting shows: a language in its own name; Auto says which one it found
const langLabel = v => (v === 'auto' ? `Auto · ${langName(langAuto())}` : langName(v));
function langRedraw() { I18N.memo.clear(); try { PIX.clear(); TEXTW_MEMO.clear(); } catch (e) {} }
function langSet(want) {
  I18N.want = want || 'en';
  const code = I18N.want === 'auto' ? langAuto() : I18N.want;
  I18N.lang = code; I18N.noPlural = code === 'ja' || code === 'fil' || code === 'vi'; I18N.dict = I18N.pats = I18N.caps = null; I18N.out.clear(); I18N.lines.clear(); langRedraw();
  if (code === 'en') return;
  const ask = I18N.loading = code;
  fetch(`assets/lang/${code}.json`).then(r => r.json()).then(d => {
    if (I18N.loading !== ask || I18N.lang !== code) return;
    langUse(d); langRedraw();
  }).catch(() => {});
}
function langUse(d) {
  const pats = [], caps = new Map();
  for (const k in d) {
    const v = d[k]; if (typeof v !== 'string' || !v) continue;
    I18N.out.add(v);
    if (/\{\d+\}/.test(k)) {
      const parts = k.split(/(\{\d+\})/), lit = parts.filter((p, i) => i % 2 === 0).join('');
      const src = '^' + parts.map((p, i) => (i % 2 ? '([\\s\\S]*?)' : p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('') + '$';
      const order = parts.filter((p, i) => i % 2).map(p => +p.slice(1, -1));
      try { pats.push({ re: new RegExp(src), order, to: v, n: lit.length, head: parts[0].slice(0, 2) }); } catch (e) {}
    } else if (k.toUpperCase() !== k) caps.set(k.toUpperCase(), v.toUpperCase());
  }
  pats.sort((a, b) => b.n - a.n);   // (the most specific pattern wins)
  const byHead = new Map(), loose = [];
  for (const p of pats) { if (p.head.length < 2) loose.push(p); else { if (!byHead.has(p.head)) byHead.set(p.head, []); byHead.get(p.head).push(p); } }
  I18N.dict = d; I18N.pats = { byHead, loose }; I18N.caps = caps;
}
function trPat(s) {
  const P = I18N.pats; if (!P) return null;
  const list = (P.byHead.get(s.slice(0, 2)) || []).concat(P.loose);
  let best = null;
  // (a loose pattern like "{0} set" must not swallow an English sentence: its own words are at least a quarter of the
  // string, and no gap holds more than four words)
  const ok = (p, m) => p.n * 4 >= s.length && m.slice(1).every(g => g.split(' ').length <= 4);
  for (const p of list) { if (best && p.n <= best.p.n) continue; const m = p.re.exec(s); if (m && ok(p, m)) best = { p, m }; }
  if (!best) return null;
  const vals = []; best.p.order.forEach((k, i) => { vals[k] = best.m[i + 1]; });
  return best.p.to.replace(/\{(\d+)\}/g, (_, k) => { const v = vals[+k]; return v == null ? '' : /^e?s$/.test(v) && I18N.noPlural ? '' : /[A-Za-z]{2}/.test(v) ? tr(v) : v; });   // (an English plural s, `card${n > 1 ? 's' : ''}`, is dropped where the language has none)
}
// translate one drawn string (English stays as it is)
function tr(str) {
  if (I18N.lang === 'en' || !I18N.dict || typeof str !== 'string' || str.length < 2) return str;
  const hit = I18N.memo.get(str); if (hit !== undefined) return hit;
  let out = str;
  if (!I18N.out.has(str) && !I18N.lines.has(str) && /[A-Za-z]{2}/.test(str)) {
    // core: the words without the decoration round them (spaces, arrows, ◀ ▶, bullets), which is put back as it was
    const D = I18N.dict, core = str.replace(/^[^A-Za-z0-9("'¡¿]+/, '').replace(/[^A-Za-z0-9)!?.%"']+$/, ''), lead = str.slice(0, str.indexOf(core)), tail = str.slice(lead.length + core.length);
    const t = D[str] || (core !== str && D[core] && lead + D[core] + tail) || I18N.caps.get(core) && lead + I18N.caps.get(core) + tail || trPat(str);
    if (t) out = t;
    else if (core && core !== str && core.length < str.length) { const c = tr(core); if (c !== core) out = lead + c + tail; }
  }
  if (I18N.memo.size > 6000) I18N.memo.clear();
  I18N.memo.set(str, out); if (out !== str) I18N.out.add(out);
  return out;
}
function trLines(lines) {
  if (I18N.lang === 'en' || !I18N.dict) return;
  if (I18N.lines.size > 4000) I18N.lines.clear();
  for (const l of lines) I18N.lines.add(l);
}
// Japanese has no spaces: wrap (core.js) breaks its lines between characters instead of words
const trNoSpaces = () => I18N.lang === 'ja';
langSet((() => { try { return JSON.parse(localStorage.getItem('zch_settings') || '{}').lang || 'en'; } catch (e) { return 'en'; } })());

;
// ==== js/core.js ====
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

;
// ==== js/savepack.js ====
'use strict';
// D5 (2026-11-27): COMPACT SAVES. Cards and gear were written into the save in full: every card {"uid":..,"sp":..,"tier":..} and
// every piece of gear with all its long key names, up to 200 cards, 80 gear and 500 more cards in Storage at home. Now the SAVED
// form (core.js saveJson: the browser save, the backups, the disk copy, the app's own copy, the online backup, EXPORT SAVE)
// writes them short, and every load expands them again before anything else sees them, so the hero in play is exactly as before.
//   a card  [uid, sp, tier]          (sp 0 when the card has none, a fusion) + { its other fields } when it has any
//   a gear  [uid, slot, tier, stats] (slot as its number in SAVEPACK.slots) + { its other fields, under short names }
//   a gear bonus { id, tier, mul: 1 } -> [id, tier] ([id, tier, mul] when mul is not 1)
// Only pr.cards, pr.gear, pr.storage.cards and pr.storage.gear are packed; a packed save says so with _zc: 1 at its top. A save
// without _zc (every save made before this) loads exactly as it always did. Anything that does not fit the short form exactly
// (an unknown shape, a field whose name would clash with a short name) stays written in full, so the round trip is always exact.
// Loaded right after core.js (boot.js FILES); no other game code is needed here (tools/test/savepack_test.js runs it in node).
const SAVEPACK = {
  v: 1,
  slots: ['head', 'body', 'weapon', 'accessory', 'boots', 'trinket'],
  // gear fields under short names (the rest keep their own)
  gk: { name: 'n', icon: 'i', look: 'l', cls: 'c', bonus: 'b', q: 'q', set: 's' },
  gu: null,
};
SAVEPACK.gu = Object.fromEntries(Object.entries(SAVEPACK.gk).map(([k, v]) => [v, k]));
const spPlain = o => !!o && typeof o === 'object' && !Array.isArray(o);
// one card, short; null when it does not fit (it is then written in full)
function spPackCard(c) {
  if (!spPlain(c) || typeof c.uid !== 'string' || typeof c.tier !== 'number' || !(c.sp === undefined || typeof c.sp === 'string')) return null;
  const out = [c.uid, c.sp === undefined ? 0 : c.sp, c.tier], ex = {};
  let more = false;
  for (const k in c) {
    if (k === 'uid' || k === 'sp' || k === 'tier' || c[k] === undefined) continue;
    let v = c[k];
    // (a fusion's own cards are packed the same way)
    if (k === 'fusion' && Array.isArray(v)) { v = spPackList(v, spPackCard); if (!v) return null; }
    ex[k] = v; more = true;
  }
  if (more) out.push(ex);
  return out;
}
function spUnpackCard(a) {
  const c = { uid: a[0] };
  if (a[1] !== 0) c.sp = a[1];
  c.tier = a[2];
  const ex = a[3];
  if (spPlain(ex)) for (const k in ex) c[k] = k === 'fusion' && Array.isArray(ex[k]) ? spUnpackList(ex[k], spUnpackCard) : ex[k];
  return c;
}
function spPackBonus(L) {
  const out = [];
  for (const b of L) {
    if (Array.isArray(b)) return null;
    const ks = spPlain(b) ? Object.keys(b).filter(k => b[k] !== undefined) : null;
    if (ks && ks.length === 3 && typeof b.id === 'string' && typeof b.tier === 'number' && typeof b.mul === 'number') out.push(b.mul === 1 ? [b.id, b.tier] : [b.id, b.tier, b.mul]);
    else out.push(b);
  }
  return out;
}
const spUnpackBonus = L => L.map(b => (Array.isArray(b) ? { id: b[0], tier: b[1], mul: b.length > 2 ? b[2] : 1 } : b));
function spPackGear(g) {
  if (!spPlain(g) || typeof g.uid !== 'string' || typeof g.slot !== 'string' || typeof g.tier !== 'number' || !spPlain(g.stats)) return null;
  const si = SAVEPACK.slots.indexOf(g.slot), out = [g.uid, si >= 0 ? si : g.slot, g.tier, g.stats], ex = {};
  let more = false;
  for (const k in g) {
    if (k === 'uid' || k === 'slot' || k === 'tier' || k === 'stats' || g[k] === undefined) continue;
    const sk = SAVEPACK.gk[k] || k;
    // (a field of its own whose name is one of the short names: this piece is written in full)
    if (!SAVEPACK.gk[k] && SAVEPACK.gu[k]) return null;
    let v = g[k];
    if (k === 'bonus' && Array.isArray(v)) { v = spPackBonus(v); if (!v) return null; }
    ex[sk] = v; more = true;
  }
  if (more) out.push(ex);
  return out;
}
function spUnpackGear(a) {
  const g = { uid: a[0], slot: typeof a[1] === 'number' ? SAVEPACK.slots[a[1]] : a[1], tier: a[2], stats: a[3] };
  const ex = a[4];
  if (spPlain(ex)) for (const sk in ex) { const k = SAVEPACK.gu[sk] || sk; g[k] = k === 'bonus' && Array.isArray(ex[sk]) ? spUnpackBonus(ex[sk]) : ex[sk]; }
  return g;
}
// a list: each item packed when it fits, kept whole when not; null when the list holds an array (that could not be told apart)
function spPackList(L, f) {
  const out = new Array(L.length);
  for (let i = 0; i < L.length; i++) { const x = L[i]; if (Array.isArray(x)) return null; const p = f(x); out[i] = p || x; }
  return out;
}
const spUnpackList = (L, f) => L.map(x => (Array.isArray(x) ? f(x) : x));
// the form a hero is written in: a new top-level object (the hero itself is never changed), or the hero as it is when it is
// already packed or does not fit
function savePack(s) {
  if (!spPlain(s) || s._zc) return s;
  try {
    const o = Object.assign({}, s);
    if (Array.isArray(s.cards)) { o.cards = spPackList(s.cards, spPackCard); if (!o.cards) return s; }
    if (Array.isArray(s.gear)) { o.gear = spPackList(s.gear, spPackGear); if (!o.gear) return s; }
    if (spPlain(s.storage)) {
      const st = o.storage = Object.assign({}, s.storage);
      if (Array.isArray(st.cards)) { st.cards = spPackList(st.cards, spPackCard); if (!st.cards) return s; }
      if (Array.isArray(st.gear)) { st.gear = spPackList(st.gear, spPackGear); if (!st.gear) return s; }
    }
    o._zc = SAVEPACK.v;
    return o;
  } catch (e) { console.warn('Save packing skipped', e); return s; }
}
// a packed hero expanded in place (and returned); anything else is returned untouched
function saveUnpack(pr) {
  if (!spPlain(pr) || pr._zc !== SAVEPACK.v) return pr;
  if (Array.isArray(pr.cards)) pr.cards = spUnpackList(pr.cards, spUnpackCard);
  if (Array.isArray(pr.gear)) pr.gear = spUnpackList(pr.gear, spUnpackGear);
  if (spPlain(pr.storage)) {
    if (Array.isArray(pr.storage.cards)) pr.storage.cards = spUnpackList(pr.storage.cards, spUnpackCard);
    if (Array.isArray(pr.storage.gear)) pr.storage.gear = spUnpackList(pr.storage.gear, spUnpackGear);
  }
  delete pr._zc;
  return pr;
}

;
// ==== js/objects2.js ====
'use strict';
// OBJECTS2: object sprites the main atlas (assets/objects.png) does not have (first: the Zenonia 2 purple dungeon's, for the dusk
// woods' caves; tools/build_cave_maps.py -> assets/objects2.png + GAME_DATA.objects2). At load their banks join D.objects.banks
// and their frames join D.objects.frames, placed BELOW the main atlas (y + its height). Once both images have loaded they are
// stitched into one picture that replaces the main atlas image in the image cache, so every place that draws objects
// (world.js drawObj, drawObjA, map bakes, props) draws these too, unchanged. Until then the new frames just don't show.
(function () {
  const O2 = window.GAME_DATA && GAME_DATA.objects2; if (!O2 || !D.objects) return;
  const first = D.objects.frames.length;
  for (const r of O2.frames) D.objects.frames.push(r ? [r[0], r[1] + O2.base, r[2], r[3], r[4], r[5]] : r);
  for (const [k, B] of Object.entries(O2.banks)) if (!D.objects.banks[k]) D.objects.banks[k] = { f: B.f.map(i => (i >= 0 ? first + i : -1)), anim: B.anim };
  const A = img(D.objects.img), N = img(O2.img);
  const stitch = () => {
    if (!A.complete || !A.naturalWidth || !N.complete || !N.naturalWidth || A.stitched) return;
    const H = A.naturalHeight;
    if (H !== O2.base) for (let i = first; i < D.objects.frames.length; i++) { const r = D.objects.frames[i]; if (r) r[1] += H - O2.base; }   // (the main atlas was rebuilt since: follow its new height)
    const c = document.createElement('canvas'); c.width = Math.max(A.naturalWidth, N.naturalWidth); c.height = H + N.naturalHeight;
    const g = c.getContext('2d'); g.drawImage(A, 0, 0); g.drawImage(N, 0, H);
    A.stitched = true;
    c.toBlob(b => { if (b) A.src = URL.createObjectURL(b); }, 'image/png');
  };
  for (const im of [A, N]) im.addEventListener('load', stitch);
  stitch();
})();

;
// ==== js/sfx.js ====
'use strict';
// Synthesized sound effects (Web Audio, no files): sword swings, meaty hits, crits, blocks/parries, kills, dashes,
// spell casts and pickups. Audio starts after the first key press or click (browser rule). 0 toggles mute.
const SFX = (() => {
  // J2 EFFECTS VOLUME (2026-11-27): main = the true master (VOLUME, the 0 mute); fx = the sound-effects bus under it, which
  // every effect connects to (SETTINGS > EFFECTS VOLUME sets its gain). Music (bgm.js) goes to main, so it is not touched by it.
  let ac = null, main = null, master = null, noiseBuf = null, muted = false, last = {};
  try { muted = localStorage.getItem('zch_mute') === '1'; } catch (e) {}
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    main = ac.createGain(); main.gain.value = muted ? 0 : 0.5;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
    main.connect(comp); comp.connect(ac.destination);
    // J2: the effects bus (named master inside, so every effect below and every A.master outside goes through it)
    master = ac.createGain(); master.gain.value = typeof SET !== 'undefined' && SET.fxVol != null ? SET.fxVol : 1; master.connect(main);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    loadWavs();
  }
  // THE ORIGINAL GAMES' FIGHT SOUNDS (2026-12-25, the user: "the games original attack and hit" sounds, "because the game currently
  // sounds hollow"). assets/sfx, made by tools/build_sfx.py: swings, hits, the critical and the blow a monster lands are Zenonia 1's,
  // the gun, magic and heavy finishing blow Zenonia 2's, each used where the original program uses it. Until they have loaded
  // (or if one can't), the made-up sounds below play as before, so a fight is never silent. Old file: _scrapped/2026-12-25_original_sfx.
  const WAVS = ['swing1', 'swing2', 'swing3', 'hit1', 'hit2', 'hit3', 'crit', 'hurt', 'heavy', 'gun', 'gunbig', 'cast', 'castbig', 'magic'], wav = {}, live = [];
  let heavyAt = 0;
  function loadWavs() {
    for (const n of WAVS) fetch('assets/sfx/' + n + '.wav').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => ac.decodeAudioData(b)).then(b => { wav[n] = b; }).catch(() => {});
  }
  // plays one, softer the more are still ringing; at most 7 ring at once (the oldest fades out), so hitting a crowd stays clear. false = not loaded: use the old sound
  function play(n, vol, vary = 0.03, rate = 1) {
    if (!wav[n]) return false;
    const t = ac.currentTime, s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = wav[n]; s.playbackRate.value = rate * rand(1 - vary, 1 + vary); g.gain.value = vol / (1 + 0.16 * live.length); s.connect(g); g.connect(master); s.start(t);
    const v = { s, g }; live.push(v); s.onended = () => { const i = live.indexOf(v); if (i >= 0) live.splice(i, 1); };
    if (live.length > 7) { const o = live.shift(); o.g.gain.setTargetAtTime(0, t, 0.015); o.s.stop(t + 0.08); }
    return true;
  }
  addEventListener('keydown', e => { init(); if (e.code === 'Digit0' && !e.repeat && !(window.GAME && GAME.menu && GAME.menu.type === 'custom')) toggle(); });
  addEventListener('pointerdown', init);
  function toggle() {
    muted = !muted;
    try { localStorage.setItem('zch_mute', muted ? '1' : '0'); } catch (e) {}
    if (main) main.gain.value = muted ? 0 : 0.5;
    if (window.GAME) GAME.toast(muted ? 'Sound off (0)' : 'Sound on (0)', '#c9c1a8');
  }
  const ok = (key, gap) => {   // rate limit so a crowd of hits doesn't turn into noise
    if (!ac || muted) return false;
    const t = performance.now(); if (t - (last[key] || 0) < gap) return false;
    last[key] = t; return true;
  };
  // one music-box phrase (see the story card sounds below)
  function box(notes, step = 0.17, peak = 0.055, ring = 0.95) {
    const t0 = ac.currentTime + 0.01;
    notes.forEach((f, i) => {
      const t = t0 + i * step, lp = ac.createBiquadFilter(), g = ac.createGain();
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(2200, t); lp.Q.setValueAtTime(0.4, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak * (i === notes.length - 1 ? 1 : 0.85), t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + ring);
      lp.connect(g); g.connect(master);
      for (const [mul, amp] of [[1, 1], [2, 0.18]]) { const o = ac.createOscillator(), og = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * mul, t); og.gain.setValueAtTime(amp, t); o.connect(og); og.connect(lp); o.start(t); o.stop(t + ring + 0.05); }
    });
  }
  // building blocks
  function env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  function noise(dur, type, f0, f1, peak, q = 1, delay = 0) {
    const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.playbackRate.value = rand(0.9, 1.1);
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, 0.004, peak, dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  function tone(type, f0, f1, dur, peak, delay = 0) {
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, 0.003, peak, dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  // THE SUMMON MACHINE'S MUSIC BOX (2026-12-05, the user: "the slot sound effect sounds flat with no soul", picked option A
  // "Music box cabinet" from a listening page, then "A, BUILD IT"). The old square-wave beeps are in
  // _scrapped/sfx.js.before_musicbox_slot_2026-12-05. These helpers add what they lacked: a small room echo, stereo, bell
  // notes with soft overtones and a held pad. Times are seconds from now, like tone() and noise().
  let room = null;
  // a soft generated room (a 1.8 s tail of darkening noise), made once on first use and fed into the effects bus
  function roomIn() {
    if (room) return room;
    const len = Math.floor(ac.sampleRate * 1.8), ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const k = i / len; lp += ((Math.random() * 2 - 1) - lp) * (0.55 - 0.4 * k); d[i] = lp * Math.pow(1 - k, 2.6); } }
    const conv = ac.createConvolver(); conv.buffer = ir; room = ac.createGain(); room.connect(conv); conv.connect(master);
    return room;
  }
  // where a sound goes: pan -1 (left) .. 1 (right), verb = how much of it also rings in the room
  function bus(pan, verb) {
    const g = ac.createGain();
    let to = g;
    if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); to = p; }
    to.connect(master);
    if (verb > 0) { const s = ac.createGain(); s.gain.value = verb; to.connect(s); s.connect(roomIn()); }
    return g;
  }
  // a music-box bell: sines (ratio, amp) that ring out, softened by a low-pass
  function bell(f, delay, peak, ring, pan = 0, verb = 0.35, parts = [[1, 1], [2, 0.22], [3, 0.06]]) {
    const t = ac.currentTime + 0.01 + delay, lp = ac.createBiquadFilter(), g = ac.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 3200; lp.Q.value = 0.4;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + ring);
    lp.connect(g); g.connect(bus(pan, verb));
    for (const [mul, amp] of parts) { const o = ac.createOscillator(), og = ac.createGain(); o.type = 'sine'; o.frequency.value = f * mul; og.gain.value = amp; o.connect(og); og.connect(lp); o.start(t); o.stop(t + ring + 0.05); }
  }
  // a soft held chord that swells and fades, its filter opening as it goes
  function pad(freqs, delay, dur, peak, type, lp0, lp1, rise) {
    const t = ac.currentTime + 0.01 + delay, lp = ac.createBiquadFilter(), g = ac.createGain();
    lp.type = 'lowpass'; lp.Q.value = 0.7; lp.frequency.setValueAtTime(lp0, t); lp.frequency.exponentialRampToValueAtTime(lp1, t + dur * 0.8);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + dur * rise); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    lp.connect(g); g.connect(bus(0, 0.5));
    for (const f of freqs) for (const det of [-9, 9]) { const o = ac.createOscillator(), og = ac.createGain(); o.type = type; o.frequency.value = f; o.detune.value = det; og.gain.value = 1 / (freqs.length * 2); o.connect(og); og.connect(lp); o.start(t); o.stop(t + dur + 0.05); }
  }
  // tone() and noise() placed in stereo (the reel stops)
  function tonePan(type, f0, f1, dur, peak, pan) {
    const t = ac.currentTime + 0.01, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, 0.003, peak, dur); o.connect(g); g.connect(bus(pan, 0)); o.start(t); o.stop(t + dur + 0.05);
  }
  function clickPan(pan) {
    const t = ac.currentTime + 0.01, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(2200, t); f.frequency.exponentialRampToValueAtTime(1400, t + 0.03);
    env(g, t, 0.004, 0.12, 0.03); s.connect(f); f.connect(g); g.connect(bus(pan, 0)); s.start(t, Math.random() * 0.5); s.stop(t + 0.08);
  }
  const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);   // MIDI note to Hz
  const PENTA = [0, 2, 4, 7, 9];                        // C major pentatonic: every note sounds good with every other
  const penta = i => 72 + 12 * Math.floor(i / 5) + PENTA[((i % 5) + 5) % 5];   // step i up from C5
  const REEL_PAN = [-0.55, 0, 0.55];                    // reel 0 left, 1 middle, 2 right
  return {
    // master: the effects bus (cues, chimes, world sounds); main: the true master, for the music (bgm.js) and VOLUME (settings.js)
    audio() { return ac && ac.state === 'running' ? { ac, master, main, fx: master } : null; },
    toggle,
    // blade cutting air (2026-11-30, the user: "Better sounds when attacking/hitting enemy"): a soft airy whoosh sweeping down, a thin
    // bright edge on top, each swing a little different in pitch (one noise sweep before, the same every time)
    swing(heavy) {
      if (!ok('swing', 60)) return;
      if (play(heavy ? 'swing2' : pick(['swing1', 'swing3']), heavy ? 0.4 : 0.34)) return;
      const v = rand(0.9, 1.1);
      noise(heavy ? 0.22 : 0.14, 'bandpass', (heavy ? 2200 : 2900) * v, (heavy ? 420 : 700) * v, heavy ? 0.46 : 0.32, 0.9);
      noise(heavy ? 0.09 : 0.06, 'highpass', 6500 * v, 3200 * v, heavy ? 0.16 : 0.12, 0.7, 0.012);
    },
    // Z SPARK's cuts (2026-12-28, the user: "just be the slashing sound effect dont include the player hit effect voice"): the swings alone,
    // light and quick for each cut, one long heavy swing for Z DAMAGE. Measured: the three swing files hold no voice, hit2 and hit3 do.
    zcut(last) {
      if (!ok(last ? 'zcutl' : 'zcut', 70)) return;
      if (play(last ? 'swing2' : pick(['swing1', 'swing3']), last ? 0.44 : 0.27, last ? 0.02 : 0.09, last ? 0.9 : 1.15)) return;
      const v = rand(0.9, 1.1);
      noise(last ? 0.26 : 0.1, 'bandpass', (last ? 2000 : 3100) * v, (last ? 380 : 800) * v, last ? 0.46 : 0.24, 0.9);
    },
    // KI SPARK's punches (2026-12-29): the start of the original first hit only, before anything in it has a pitch (measured: the first
    // 0.15 s hold none), over a soft low thump; a deeper, longer one for the last fist
    zpunch(last) {
      if (!ok(last ? 'zpunchl' : 'zpunch', 70)) return;
      const v = rand(0.92, 1.08), t = ac.currentTime;
      tone('sine', (last ? 120 : 165) * v, (last ? 38 : 60) * v, last ? 0.3 : 0.1, last ? 0.5 : 0.2);
      if (wav.hit1) { const s = ac.createBufferSource(), g = ac.createGain(), d = last ? 0.15 : 0.09; s.buffer = wav.hit1; s.playbackRate.value = (last ? 0.85 : 1.1) * v; g.gain.setValueAtTime(last ? 0.62 : 0.36, t); g.gain.setTargetAtTime(0.0001, t + d * 0.6, d * 0.2); s.connect(g); g.connect(master); s.start(t); s.stop(t + d + 0.05); return; }
      noise(last ? 0.12 : 0.05, 'bandpass', 1300 * v, 360 * v, last ? 0.5 : 0.3, 1.2);
    },
    // a golden enemy steps in (towermix.js): four soft music-box notes
    golden() { if (ok('golden', 1500)) box([659, 784, 988, 1319], 0.15, 0.05, 1.1); },
    // hit (2026-11-30, the same request): a layered, rounder thwack instead of one thump and a hiss. A tiny bright click on contact,
    // a punchy body that drops in pitch, a short woody knock, and a mid-band crunch of the blow itself; every hit varies a little.
    // A critical rings with a soft bell on top (it was a square-wave crack); a launch or a big blow adds a deeper boom. All within
    // the old loudness, through the effects bus (Settings' EFFECTS VOLUME), so the calm bedtime feel stays.
    hit(o = {}) {
      // (2026-11-30, the user: "the hit effect doesnt sound impactful", then BUILD IT: more punch. A sharp crack on contact, a deep
      // body thump that falls a long way and rings longer, a wooden knock and a crunchy mid burst; big blows and criticals add a low
      // kick that you feel. Pitch still varies per hit; the Effects volume in Settings sets it all)
      if (!ok('hit', wav.hit1 ? 45 : 30)) return;
      // (2026-12-26: a soft low thump under the original's own sound, a little deeper for a big blow: hitfeel.js)
      if (wav.hit1 && !o.hurtPlayer) { const d = o.big || o.crit; tone('sine', d ? 110 : 130, 48, d ? 0.22 : 0.15, d ? 0.34 : 0.22); }
      if (o.hurtPlayer ? play('hurt', 0.75) : o.crit ? play('crit', 0.95) : o.magic ? play('magic', 0.7) : o.big ? play('heavy', 0.85) : play(pick(['hit1', 'hit2', 'hit3']), 0.8)) { if (o.big && !o.crit) heavyAt = performance.now(); return; }
      const p = o.hurtPlayer ? 0.7 : 1, v = rand(0.92, 1.08);
      noise(0.022, 'highpass', 4200, 2200, 0.55 * p, 0.8);
      tone('sine', (o.big ? 130 : 165) * v, (o.big ? 34 : 44) * v, o.big ? 0.28 : 0.17, 1.0 * p);
      tone('square', 230 * v, 70 * v, 0.05, 0.12 * p, 0.002);
      tone('triangle', 480 * v, 240 * v, 0.06, 0.26 * p, 0.004);
      noise(o.big ? 0.14 : 0.09, 'bandpass', 1300 * v, 360 * v, 0.75 * p, 1.2, 0.003);
      if (o.big || o.crit) { tone('sine', 85, 30, 0.3, 0.9 * p, 0.006); noise(0.2, 'lowpass', 700, 90, 0.5 * p, 0.8, 0.01); }
      if (o.crit) { noise(0.04, 'highpass', 6500, 3500, 0.5); tone('sine', 1568, 1560, 0.3, 0.12, 0.014); tone('sine', 2349, 2340, 0.22, 0.06, 0.022); }
      if (o.magic) { tone('triangle', 660, 1320, 0.12, 0.16, 0.01); tone('sine', 1320, 1980, 0.16, 0.06, 0.03); }
    },
    block() { if (!ok('block', 50)) return; tone('triangle', 920, 860, 0.18, 0.4); tone('triangle', 1390, 1300, 0.14, 0.25); noise(0.05, 'highpass', 4000, 2000, 0.4); },
    parry() { if (!ok('parry', 50)) return; tone('triangle', 1300, 1250, 0.35, 0.45); tone('sine', 2600, 2500, 0.25, 0.25); noise(0.08, 'highpass', 7000, 3000, 0.5); },
    // the guard (guard.js): a shield cracking apart; a bubble bursting outward; a boss's growl winding up; its blow landing; poise
    guardBreak() { if (!ok('guardBreak', 300)) return; noise(0.12, 'highpass', 6000, 1800, 0.7); tone('square', 1100, 300, 0.18, 0.22); for (let i = 0; i < 4; i++) tone('triangle', 2000 - i * 300, 1800 - i * 300, 0.05, 0.1, 0.05 + i * 0.05); },
    burst() { if (!ok('burst', 200)) return; tone('sine', 260, 60, 0.3, 0.7); noise(0.28, 'bandpass', 600, 4000, 0.5, 0.8); tone('triangle', 880, 1760, 0.2, 0.18, 0.03); },
    crushWarn() { if (!ok('crushWarn', 500)) return; tone('sawtooth', 70, 140, 0.8, 0.35); noise(0.8, 'lowpass', 300, 1200, 0.3, 1.5); },
    crush() { if (!ok('crush', 200)) return; tone('sine', 90, 25, 0.5, 1); noise(0.4, 'lowpass', 2000, 80, 0.8, 0.6); noise(0.08, 'highpass', 5000, 2000, 0.5); },
    steady() { if (!ok('steady', 500)) return; tone('triangle', 660, 660, 0.12, 0.2); tone('triangle', 990, 990, 0.2, 0.18, 0.08); },
    // the story cards (each its own phrase, so none is mistaken for a fight or a pickup) (unlocks.js, sessionrecap.js) chime like the hunting alerts (cues.js): soft music-box notes, a sine with a
    // faint octave, warm low-pass, 30 ms rise and a long fade, C-major pentatonic between G4 and A5. Never a beep, even TRY AGAIN.
    unlock() { if (ok('unlock', 400)) box([523, 659, 784, 880]); },   // a gentle rising arpeggio: something new opened
    notice() { if (ok('notice', 400)) box([523, 659]); },             // two notes up: a goal or welcome card
    retry() { if (ok('retry', 400)) box([659, 587, 523]); },          // settling home, resolved: it's fine, try again
    photo() { if (ok('photo', 300)) box([880, 659], 0.07, 0.045, 0.6); },   // a little two-note shutter (photo.js)
    carIn() { if (ok('car', 300)) box([392, 587], 0.11, 0.045, 0.7); },    // getting in: G4 up to D5 (vehsound.js)
    carOut() { if (ok('car', 300)) box([587, 392], 0.11, 0.04, 0.7); },   // getting out: settling back down
    horn() { if (ok('horn', 450)) box([659, 659], 0.13, 0.04, 0.45); },   // the car horn: a soft toot-toot, two short E5s (vehsound.js)
    // (2026-12-20, farm idea 2) a whole row of crops is ripe: a soft three-note music-box rise (home.js ripeTick)
    ripeRow() { if (ok('ripeRow', 1500)) box([587, 740, 880], 0.15, 0.04, 0.9); },
    // (the killing blow: the original's heavy finishing blow under the hit, unless that is what just landed)
    kill() { if (!ok('kill', 60)) return; if (wav.heavy) { if (performance.now() - heavyAt > 60) play('heavy', 0.55); return; } tone('sine', 120, 35, 0.35, 0.9); noise(0.3, 'lowpass', 1800, 120, 0.6, 0.7); tone('triangle', 880, 1760, 0.12, 0.15, 0.08); },
    dash() { if (!ok('dash', 80)) return; noise(0.18, 'bandpass', 900, 3200, 0.4, 0.9); },
    bow(big) { if (!ok('bow', 60)) return; tone('triangle', big ? 260 : 320, big ? 120 : 150, 0.12, 0.3); noise(0.07, 'highpass', 5000, 2500, 0.3, 1.2); },
    shot(big) { if (!ok('shot', 60)) return; if (play(big ? 'gunbig' : 'gun', big ? 0.6 : 0.5)) return; noise(big ? 0.2 : 0.07, 'lowpass', big ? 1500 : 2600, 180, big ? 0.32 : 0.22, 0.8); tone('sine', big ? 170 : 240, 70, big ? 0.18 : 0.07, big ? 0.26 : 0.16); },   // Ecne's gun: a soft pop, a deeper one for her rocket (ecnegun.js)
    // a magician's own attack (combat.js): the original's cast, its bigger one on the last step of the combo
    mage(big) { if (!ok('cast', 70)) return; if (!play(big ? 'castbig' : 'cast', big ? 0.55 : 0.6)) { last.cast = 0; this.cast(big); } },
    cast(big) { if (!ok('cast', 70)) return; tone('triangle', 330, big ? 990 : 660, 0.22, 0.25); noise(0.2, 'bandpass', 1200, 5000, 0.2, 2); },
    // the pachinko summon (pachinko.js)
    // (2026-12-05, option A "Music box cabinet", see the helpers above)
    // a ball bouncing off a pin: a tiny high plink from the pentatonic scale, somewhere left to right
    pin() { if (!ok('pin', 45)) return; bell(NOTE(penta(10 + Math.floor(rand(0, 10)))), 0, 0.018, 0.25, rand(-0.7, 0.7), 0.4, [[1, 1]]); },
    // the reels spinning: soft plinks walking up the scale; step = the reel's position, so the walk follows its speed
    reelTick(step = 0) { if (!ok('reelTick', 45)) return; bell(NOTE(penta(step % 10) + 12), 0, 0.035, 0.16, 0, 0.25, [[1, 1], [2, 0.15]]); },
    // a reel landing: reel 0/1/2 = left/middle/right (its side in stereo), n = 0/1/2 = first/second/last to stop. A soft
    // thump and latch click, then a warm bell; the stops climb C5, E5, G5 so the three build into a chord
    reelStop(reel = 1, n = 0) {
      if (!ok('reelStop', 60)) return;
      const root = [72, 76, 79][Math.max(0, Math.min(2, n))], pan = REEL_PAN[reel] || 0;
      tonePan('sine', 170, 70, 0.14, 0.32, pan); clickPan(pan);
      bell(NOTE(root), 0.005, 0.11, 1.3, pan); bell(NOTE(root + 12), 0.005, 0.045, 0.9, pan);
    },
    // REACH: a gentle rising arpeggio over a swelling pad: anticipation, never an alarm
    reach() {
      if (!ok('reach', 300)) return;
      pad([NOTE(60), NOTE(67), NOTE(72)], 0, 2.0, 0.07, 'triangle', 400, 1800, 0.7);
      [72, 76, 79, 84, 88, 91, 96].forEach((n, i) => bell(NOTE(n), i * 0.17, 0.06 + i * 0.006, 1.1, i % 2 ? 0.3 : -0.3));
    },
    // the jackpot: a soft low bloom, a music-box fanfare sweeping left to right, a ringing chord over a warm pad, and a
    // shower of chimes (the balls pouring out). A big pull gets the longer fanfare and more chimes
    jackpot(big) {
      if (!ok('jackpot', 400)) return;
      tone('sine', 110, 50, 0.7, 0.55);
      const fan = big ? [72, 76, 79, 84, 88, 91, 96] : [72, 76, 79, 84];
      fan.forEach((n, i) => bell(NOTE(n), 0.05 + i * 0.11, 0.09, 1.6, -0.4 + 0.8 * i / (fan.length - 1)));
      const end = 0.05 + fan.length * 0.11;
      bell(NOTE(84), end, 0.1, 2.4); bell(NOTE(88), end, 0.07, 2.4); bell(NOTE(91), end, 0.06, 2.4);
      pad([NOTE(60), NOTE(64), NOTE(67), NOTE(72)], end - 0.1, big ? 3.2 : 2.4, 0.06, 'sawtooth', 900, 2600, 0.25);
      for (let i = 0; i < (big ? 22 : 12); i++) bell(NOTE(penta(10 + Math.floor(rand(0, 10)))), end + 0.15 + i * 0.08, 0.035, 0.6, rand(-0.8, 0.8), 0.5);
    },
    pickup() { if (!ok('pickup', 60)) return; tone('square', 990, 990, 0.06, 0.12); tone('square', 1480, 1480, 0.09, 0.12, 0.06); },
    // ascended smite: a deep boom under the hit, a thunder crack and a shimmering chime
    smite() {
      if (!ok('smite', 70)) return;
      tone('sine', 95, 30, 0.42, 1); noise(0.32, 'lowpass', 2400, 90, 0.75, 0.6);
      noise(0.07, 'highpass', 8000, 3000, 0.55);
      tone('triangle', 1320, 1980, 0.22, 0.14, 0.02); tone('sine', 2640, 2640, 0.3, 0.08, 0.05);
    },
    // you are hit: the hurt sound alone, soft (2026-12-25, own hit sounds: combat.js fightSfx)
    ouch() { if (!ok('ouch', 120) || play('hurt', 0.4)) return; tone('sine', 150, 60, 0.14, 0.35); noise(0.06, 'bandpass', 900, 350, 0.2, 1); },
    hurt() { if (wav.hurt || !ok('hurt', 120)) return; tone('sawtooth', 220, 90, 0.16, 0.2); },
    // a failed fusion: broken = a glassy crack, tinkling shards and a sad falling "wah-wah"; protected = a shield's
    // chime and a gentle two-note fall
    fusionFail(prot) {
      if (!ok('fusionFail', 400)) return;
      if (prot) { tone('triangle', 1320, 1320, 0.25, 0.3); tone('sine', 1980, 1980, 0.35, 0.15, 0.03); tone('triangle', 520, 440, 0.25, 0.3, 0.3); tone('triangle', 440, 330, 0.35, 0.3, 0.55); return; }
      noise(0.09, 'highpass', 7000, 2500, 0.7); tone('square', 1800, 600, 0.06, 0.2);
      for (let i = 0; i < 5; i++) tone('triangle', 2400 - i * 260, 2200 - i * 260, 0.05, 0.12, 0.08 + i * 0.07);
      tone('triangle', 392, 370, 0.3, 0.35, 0.5); tone('triangle', 370, 349, 0.3, 0.35, 0.82); tone('triangle', 349, 262, 0.7, 0.35, 1.14);
    },
  };
})();

;
//# sourceMappingURL=zch_02.js.map
