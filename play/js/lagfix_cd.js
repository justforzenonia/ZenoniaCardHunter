'use strict';
// LAG REPORTS CDHWUX + WKBECS (2026-12-12, the user's phone and tablet, then BUILD IT). Loaded last, after lagfix_xf.js.
//
// CARD PICTURES. The small card frames (inventory.js drawMiniFrameArt: the fusion screen, the inventory, the deck board, the
//    picker) were drawn from scratch every frame: the frame on a blurred shadow, the portrait's light, the monster, five labels.
//    ~0.14 ms a card on this PC, 28 cards on the fusion page (the tablet: ~23 ms a frame, 23 fps). A card is a still picture
//    (CARD_STILL), so once a card has been drawn at the same size twice, it is drawn once into a picture of its own and that is
//    put down after. A different card, rank, skin, size, language or pick gives a new picture; a card whose art was still loading
//    is drawn again (CCACHE.again).

// ---------------------------------------------------------------- card pictures
const CCACHE = { on: true, map: new Map(), seen: new Map(), keys: new WeakMap(), max: 140, refreshMs: 400, hits: 0, made: 0 };
function ccacheCardKey(c) {
  const rt = performance.now(); let k = CCACHE.keys.get(c);
  if (!k || rt - k.t > CCACHE.refreshMs) { k = { s: JSON.stringify(c), t: rt }; CCACHE.keys.set(c, k); }
  return k.s;
}
{
  const base = drawMiniFrameArt;
  drawMiniFrameArt = function (c, x0, y0, w0, h0, now, opt = {}) {
    const direct = () => base.call(this, c, x0, y0, w0, h0, now, opt);
    if (!CCACHE.on || !c || !(w0 > 0 && h0 > 0)) return direct();
    const t = ctx.getTransform(), S = t.a;
    // (a card drawn turned, scaled in a pop or through a filter or a blend is drawn as before)
    if (t.b || t.c || Math.abs(S - t.d) > 1e-6 || Math.abs(S - RES) > 1e-3 || ctx.filter !== 'none' || ctx.globalCompositeOperation !== 'source-over' || ctx.shadowBlur) return direct();
    let key;
    try {
      const pv = typeof SKIN_PV !== 'undefined' && SKIN_PV && SKIN_PV.uid === c.uid ? SKIN_PV.id : '';
      key = `${ccacheCardKey(c)}|${JSON.stringify(opt)}|${(w0 * S).toFixed(1)}x${(h0 * S).toFixed(1)}|${S}|${pv}|${(window.SET && SET.lang) || ''}`;
    } catch (e) { return direct(); }
    const rt = performance.now();
    let E = CCACHE.map.get(key);
    if (!E) {
      // (a size seen once may be a card growing in an animation: drawn as before until it is seen again)
      const n = CCACHE.seen.get(key);
      if (!n || rt - n > 1500) { if (CCACHE.seen.size > 3000) CCACHE.seen.clear(); CCACHE.seen.set(key, rt); return direct(); }
    }
    if (!E || rt > E.again) {
      const pad = Math.ceil(10 * RES + 3), cw = Math.ceil(w0 * S) + 2 * pad, chh = Math.ceil(h0 * S) + 2 * pad;
      const cv = E ? E.c : document.createElement('canvas'); cv.width = cw; cv.height = chh;
      const g = cv.getContext('2d'); g.setTransform(S, 0, 0, S, pad - x0 * S, pad - y0 * S);
      const keep = ctx, imgBase = img; let miss = false, r;
      img = src => { const i = imgBase(src); if (i instanceof HTMLImageElement && (!i.complete || !i.naturalWidth)) miss = true; return i; };
      ctx = g;
      try { r = base.call(this, c, x0, y0, w0, h0, now, opt); } catch (e) { r = false; } finally { ctx = keep; img = imgBase; }
      if (!r) { if (E) CCACHE.map.delete(key); return direct(); }
      const gen = E ? E.gen + 1 : 0;
      // (drawn again a little later, twice, in case a monster's sprite was still loading; at once while a picture is missing)
      E = { c: cv, pad, gen, again: miss ? rt + 250 : gen === 0 ? rt + 1200 : gen === 1 ? rt + 4000 : Infinity };
      CCACHE.made++;
    } else CCACHE.hits++;
    CCACHE.map.delete(key); CCACHE.map.set(key, E);
    while (CCACHE.map.size > CCACHE.max) CCACHE.map.delete(CCACHE.map.keys().next().value);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(E.c, Math.round(x0 * S + t.e) - E.pad, Math.round(y0 * S + t.f) - E.pad);
    ctx.restore();
    return true;
  };
}
