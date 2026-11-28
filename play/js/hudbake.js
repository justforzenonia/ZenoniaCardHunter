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
    if (t.b || t.c || S !== t.d || S !== RES || !(w > 0 && h > 0)) return base(src, x, y, w, h, k, ...rest);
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
