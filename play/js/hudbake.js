'use strict';
// BAKED HUD PANELS (2026-11-27, improvement list B3). hudNine (ui.js) lays a 9-slice panel as nine drawImage calls; under a
// shadow (the spell-bar slots' drop shadow, hud.js skillSlot) every piece was blurred on its own, for 5+ slots every frame.
// Now each panel, with whatever shadow is set, is drawn once into a small canvas at the screen's real pixels, the same nine
// pieces in the same order at the same sub-pixel place (so it comes out pixel for pixel the same), and that copy is stamped
// after. It is baked again when its size, place, art or shadow changes (a slot being picked, the bar moving). Only the moving
// parts (cards, cooldowns, glows, text) are drawn fresh each frame, as before.
// Falls back to the old drawing when the panel is faded, blended, turned or scaled (a slot's pop), or the art isn't loaded.
// (This copies hudNine's 3x3 layout: if hudNine's cutting changes in ui.js, change hbDraw to match.)
const HBAKE = { map: new Map(), max: 80, made: 0, frame: -1, perFrame: 8 };
function hbDraw(g, im, x, y, w, h, k) {
  const C = 32, D = C * k, X = [x, x + D, x + w - D], Y = [y, y + D, y + h - D], W = [D, w - D * 2, D], H = [D, h - D * 2, D];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) g.drawImage(im, c * C, r * C, C, C, X[c], Y[r], W[c], H[r]);
}
{
  const base = hudNine;
  hudNine = (src, x, y, w, h, k, ...rest) => {
    const im = img(src); if (!im || !im.complete || !im.naturalWidth) return base(src, x, y, w, h, k, ...rest);
    if (ctx.globalAlpha !== 1 || ctx.globalCompositeOperation !== 'source-over' || ctx.filter !== 'none' || ctx.drawImage !== CanvasRenderingContext2D.prototype.drawImage) return base(src, x, y, w, h, k, ...rest);
    const t = ctx.getTransform(), S = t.a;
    // (NATIVE RESOLUTION, 2026-11-28: RES may be fractional, 2.575; a browser keeping the drawing scale in single precision
    // reads it back a hair off, so the scale is compared within 1e-5)
    if (t.b || t.c || S !== t.d || Math.abs(S - RES) > 1e-5 || !(w > 0 && h > 0)) return base(src, x, y, w, h, k, ...rest);
    const blur = ctx.shadowBlur || 0, ox = ctx.shadowOffsetX || 0, oy = ctx.shadowOffsetY || 0, col = ctx.shadowColor;
    const pad = Math.ceil(blur * 1.5 + Math.max(Math.abs(ox), Math.abs(oy))) + 2;
    const dx = S * x + t.e, dy = S * y + t.f, ix = Math.floor(dx), iy = Math.floor(dy), fx = dx - ix, fy = dy - iy;
    const key = src + '|' + w + 'x' + h + '|' + k + '|' + S + '|' + Math.round(fx * 64) + ',' + Math.round(fy * 64) + '|' + blur + ',' + ox + ',' + oy + ',' + col;
    const M = HBAKE.map;
    let e = M.get(key);
    if (e) { M.delete(key); M.set(key, e); }
    else {
      const fr = typeof PMEMO !== 'undefined' ? PMEMO.f : Math.floor(performance.now() / 16);
      if (HBAKE.frame !== fr) { HBAKE.frame = fr; HBAKE.made = 0; }
      if (HBAKE.made >= HBAKE.perFrame) return base(src, x, y, w, h, k, ...rest);
      HBAKE.made++;
      const c = document.createElement('canvas'); c.width = Math.ceil(w * S + fx) + pad * 2; c.height = Math.ceil(h * S + fy) + pad * 2;
      const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
      g.shadowColor = col; g.shadowBlur = blur; g.shadowOffsetX = ox; g.shadowOffsetY = oy;
      g.setTransform(S, 0, 0, S, pad + fx - S * x, pad + fy - S * y);
      try { hbDraw(g, im, x, y, w, h, k); } catch (err) { return base(src, x, y, w, h, k, ...rest); }
      e = { c, pad }; M.set(key, e);
      while (M.size > HBAKE.max) M.delete(M.keys().next().value);
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.shadowColor = 'rgba(0,0,0,0)'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(e.c, ix - e.pad, iy - e.pad);
    ctx.restore();
    return true;
  };
}
// B5 (2026-11-27): BAKED HUD BITS. The side pills, the hint keycaps, the Enter keycaps and the LAYER seal's gold and crystal made
// fresh gradients and filled 3-5 paths each, every frame. hbStamp bakes such a still part once into a small canvas at the
// screen's real pixels, with the same drawing at the same sub-pixel place (as hudNine above), and stamps that copy after.
// key: everything the part's look depends on (size, colour, state); the place on screen is added here (scale and the 1/64 px
// phase). draw(g) draws the part through g at its usual coordinates. Returns false (the caller draws it the old way) when the
// part is faded, blended, filtered, shadowed, turned or skewed, or this frame's baking budget is spent.
const HBK = { map: new Map(), max: 200, made: 0, frame: -1, perFrame: 12 };
function hbStamp(key, x, y, w, h, pad, draw) {
  if (ctx.globalAlpha !== 1 || ctx.globalCompositeOperation !== 'source-over' || ctx.filter !== 'none') return false;
  if (ctx.shadowBlur || ctx.shadowOffsetX || ctx.shadowOffsetY) return false;
  const t = ctx.getTransform(), S = t.a;
  if (t.b || t.c || S !== t.d || !(S > 0) || !(w > 0 && h > 0)) return false;
  const dx = S * x + t.e, dy = S * y + t.f, ix = Math.floor(dx), iy = Math.floor(dy), fx = dx - ix, fy = dy - iy;
  // (the line style left set by earlier drawing is part of the look: copied into the bake and the key)
  const dash = ctx.getLineDash(), ls = ctx.lineCap + ctx.lineJoin + ctx.miterLimit + (dash.length ? dash.join(',') + '@' + ctx.lineDashOffset : '');
  const k = key + '|' + w + 'x' + h + '|' + S + '|' + Math.round(fx * 64) + ',' + Math.round(fy * 64) + '|' + pad + '|' + ls;
  const M = HBK.map;
  let e = M.get(k);
  if (e) { M.delete(k); M.set(k, e); }
  else {
    const fr = typeof PMEMO !== 'undefined' ? PMEMO.f : Math.floor(performance.now() / 16);
    if (HBK.frame !== fr) { HBK.frame = fr; HBK.made = 0; }
    if (HBK.made >= HBK.perFrame) return false;
    HBK.made++;
    const c = document.createElement('canvas'); c.width = Math.ceil(w * S + fx) + pad * 2; c.height = Math.ceil(h * S + fy) + pad * 2;
    const g = c.getContext('2d');
    g.lineCap = ctx.lineCap; g.lineJoin = ctx.lineJoin; g.miterLimit = ctx.miterLimit; if (dash.length) { g.setLineDash(dash); g.lineDashOffset = ctx.lineDashOffset; }
    g.setTransform(S, 0, 0, S, pad + fx - S * x, pad + fy - S * y);
    try { draw(g); } catch (err) { return false; }
    e = { c, pad }; M.set(k, e);
    while (M.size > HBK.max) M.delete(M.keys().next().value);
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(e.c, ix - e.pad, iy - e.pad);
  ctx.restore();
  return true;
}
// ---------------------------------------------------------------- HUD LAYER (2026-11-29, phone smoothness item 2)
// The HUD's still parts (the skill slots' frames under and over the card, the key gems, the side pills, the coin / gold / souls /
// hunger chips, the name plate, the HP and MP bars under and over their light sweep and their frames and numbers, the item
// belt's plate and sockets, the clock's frame and plaque) are kept as small pictures and stamped while nothing they show
// changes; the moving parts (light sweeps, pulses, cooldown sweeps, glows) and the scaled sprites (cards, icons) are drawn
// fresh each frame, in the same order. The inherited styles a part may use without setting them (smoothing, line width,
// ends, joins) are part of its key; the colours and fonts are always set by the drawings themselves.
// hlBake(slot, key, x, y, w, h, pad, draw): slot names one HUD part (one kept picture each, so memory stays small); key holds
// every value its look depends on. On a new key draw() runs once with ctx pointed at the slot's canvas (core.js ctx is a let
// for this), at the screen's real pixels and the same sub-pixel place, so it comes out as the live drawing. Then the copy is
// stamped. The drawing styles it leaves set (fill, stroke, line, font) are put on the screen's context after, as the live
// drawing would have left them. Returns false (the caller draws live, as before) when the part is faded, blended, filtered,
// shadowed or turned, while text or the card pictures are swapped for the moment (photo.js, touchwords.js, lvslot.js), when a
// picture it uses has not loaded yet (the copy is used once, not kept), or when this frame's baking budget is spent.
// The text size, language, font, resolution and screen size are part of every key (hlEnv). HUDL.on = false draws all live.
const HUDL = { on: true, slots: new Map(), made: 0, frame: -1, perFrame: 12, ids: new WeakMap(), nid: 0, txt: null, mp: null, n: { hit: 0, bake: 0, live: 0 }, inc: false, im0: null };
function hlId(o) {
  if (o == null) return '0';
  let v = HUDL.ids.get(o); if (!v) { v = ++HUDL.nid; HUDL.ids.set(o, v); }
  return v;
}
function hlEnv() {
  const S = typeof SET !== 'undefined' ? SET : null, I = typeof I18N !== 'undefined' ? I18N : null;
  return (RES + ',' + VW + 'x' + VH + ',' + cv.width + 'x' + cv.height + ',' + FONT + ',' + (S && S.textSize) + ',' + (S && S.bright) + ',' + (I && I.lang) + ',' + hlId(I && I.dict) + ',' + hlId(pixText) + ',' + hlId(shadeOf) + ',' + hlId(typeof tr === 'function' ? tr : null));
}
function hlImg(src) {
  const i = HUDL.im0(src);
  if (i && !(i.complete && i.naturalWidth)) HUDL.inc = true;
  return i;
}
const HL_ST = ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'miterLimit', 'lineDashOffset', 'font', 'textAlign', 'textBaseline', 'imageSmoothingEnabled', 'imageSmoothingQuality', 'direction'];
function hlBake(slot, key, x, y, w, h, pad, draw) {
  const c0 = ctx, N = HUDL.n;
  if (!HUDL.on) { N.live++; return false; }
  // (text or the card pictures swapped for the moment: photo.js, touchwords.js, lvslot.js. A kept part that writes text or draws a
  // card is then drawn live; one that does neither is still stamped)
  const swT = !!HUDL.txt && text !== HUDL.txt, swM = !!HUDL.mp && monsterPreview !== HUDL.mp;
  // (HUDL.alphaOk: the caller fades the stamp itself, hud.js side pills; the copy is still made at full strength, on its own canvas)
  if ((c0.globalAlpha !== 1 && !HUDL.alphaOk) || c0.shadowBlur || c0.shadowOffsetX || c0.shadowOffsetY || c0.globalCompositeOperation !== 'source-over' || c0.filter !== 'none') { N.live++; return false; }
  const t = c0.getTransform(), S = t.a;
  if (t.b || t.c || S !== t.d || !(S > 0) || !(w > 0 && h > 0)) { N.live++; return false; }
  const dx = S * x + t.e, dy = S * y + t.f, ix = Math.floor(dx), iy = Math.floor(dy), fx = dx - ix, fy = dy - iy, P = Math.ceil(pad * S) + 1;
  // (the inherited styles a drawing may use without setting them: smoothing for its pictures, the line's width, ends and joins;
  // the colours and the font are always set by the drawings that use them)
  const k = key + '|' + hlEnv() + '|' + w + 'x' + h + '|' + S + '|' + Math.round(fx * 64) + ',' + Math.round(fy * 64) + '|' + P + '|' + (c0.imageSmoothingEnabled ? c0.imageSmoothingQuality : 'off') + ',' + c0.lineWidth + c0.lineCap + c0.lineJoin + c0.miterLimit;
  let e = HUDL.slots.get(slot);
  if (e && ((swT && e.t) || (swM && e.m))) { N.live++; return false; }
  if (e && e.k === k) N.hit++;
  else {
    const fr = typeof PMEMO !== 'undefined' ? PMEMO.f : Math.floor(performance.now() / 16);
    if (HUDL.frame !== fr) { HUDL.frame = fr; HUDL.made = 0; }
    if (HUDL.made >= HUDL.perFrame) { N.live++; return false; }
    HUDL.made++;
    if (!e) { e = { c: document.createElement('canvas'), k: null, P: 0, ch: null, dash: null }; HUDL.slots.set(slot, e); }
    const c = e.c, cw = Math.ceil(w * S + fx) + P * 2, chh = Math.ceil(h * S + fy) + P * 2;
    // (a new size sets the canvas afresh; the same size is cleared and its context put back to its first state)
    if (c.width !== cw || c.height !== chh) { c.width = cw; c.height = chh; }
    const g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none';
    g.shadowColor = 'rgba(0,0,0,0)'; g.shadowBlur = 0; g.shadowOffsetX = 0; g.shadowOffsetY = 0; g.clearRect(0, 0, cw, chh);
    // (the drawing starts from the styles the screen's context has now, as the live drawing would)
    const dash = c0.getLineDash();
    for (const s of HL_ST) g[s] = c0[s];
    g.setLineDash(dash);
    const st0 = HL_ST.map(s => g[s]);
    g.setTransform(S, 0, 0, S, P + fx - S * x, P + fy - S * y);
    e.k = null;
    let ok = false;
    g.save();
    try { ctx = g; } catch (err) { g.restore(); HUDL.on = false; N.live++; return false; }
    // (a part baked inside another one's bake: the picture check is already on, and what it finds counts for both)
    const nested = img === hlImg, inc0 = HUDL.inc; HUDL.inc = false; if (!nested) { HUDL.im0 = img; img = hlImg; }
    // (and whether it writes text or draws a card, noted while it draws)
    const t1 = text, m1 = monsterPreview; let usedT = false, usedM = false;
    text = function () { usedT = true; return t1.apply(this, arguments); };
    monsterPreview = function () { usedM = true; return m1.apply(this, arguments); };
    try { draw(); ok = true; } catch (err) { ok = false; }
    finally { ctx = c0; if (!nested) img = HUDL.im0; text = t1; monsterPreview = m1; }
    e.t = usedT; e.m = usedM;
    const inc = HUDL.inc; HUDL.inc = inc0 || inc;
    // (what the drawing left set, measured before the save above is undone: kept as the list of styles it changed, put on the
    // screen's context after every stamp. A drawing that left a transform, a fade or a shadow behind is drawn live instead:
    // the live one would have left it on the screen)
    const t2 = g.getTransform();
    if (ok && (t2.a !== S || t2.d !== S || t2.b || t2.c || Math.abs(t2.e - (P + fx - S * x)) > 1e-6 || Math.abs(t2.f - (P + fy - S * y)) > 1e-6 || g.globalAlpha !== 1 || g.globalCompositeOperation !== 'source-over' || g.filter !== 'none' || g.shadowBlur || g.shadowOffsetX || g.shadowOffsetY)) ok = false;
    if (ok) {
      const ch = []; HL_ST.forEach((s, i) => { const v = g[s]; if (v !== st0[i]) ch.push(s, v); });
      const d2 = g.getLineDash(); e.ch = ch; e.dash = d2.join(',') !== dash.join(',') ? d2 : null;
    }
    g.restore();
    if (!ok) { N.live++; return false; }
    // (a copy made with a picture still loading, or with text or a card drawn while swapped, is used this once and not kept)
    e.P = P; e.k = inc || (swT && usedT) || (swM && usedM) ? null : k; N.bake++;
  }
  // (one whole-pixel copy, 1:1: the transform is put back after, the rest of the context is untouched)
  // (LAG REPORT 5ZJ98E, 2026-12-04: the transform is put back from its six numbers; handing setTransform the DOMMatrix itself cost
  // ~3.5 us more each time, and the HUD stamps ~46 parts a frame)
  c0.setTransform(1, 0, 0, 1, 0, 0);
  c0.drawImage(e.c, ix - e.P, iy - e.P);
  c0.setTransform(t.a, t.b, t.c, t.d, t.e, t.f);
  const ch = e.ch; for (let i = 0; i < ch.length; i += 2) c0[ch[i]] = ch[i + 1];
  if (e.dash) c0.setLineDash(e.dash);
  return true;
}
// the text and the card pictures as they are at the start of the frame: a part drawn while they are swapped is drawn live
{
  const ds = drawScene;
  drawScene = (...a) => { HUDL.txt = text; HUDL.mp = monsterPreview; return ds(...a); };
}
