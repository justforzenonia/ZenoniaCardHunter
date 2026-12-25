'use strict';
// THE CURSE, IN ONE LIGHT LAYER (2026-12-25, lag reports QHQ732 and JQ8GFY: a TECNO phone at 9 frames a second in Twilight Grove
// and 44 to 55 in town; the S22 too runs that land at half the speed of the Verdant Fields; the user: "BUILD IT").
// A land whose seal still holds had three whole-screen layers: the gloom's multiply and its saturation (world.js drawGloom) and the
// land's own multiply (zonemood.js). Each of those blends makes a phone's graphics chip read the whole screen back before it can go
// on. On a phone (or with PERFORMANCE Fast) they are now one plain see-through picture. It is worked out per spot of the screen so
// that the land's usual colours (CURSE.see, measured from the undarkened ground) come out as the three layers made them, with the
// least error. The dawn after a Guardian falls, and every land without a curse, are drawn as before.
const CURSE = { on: true, w: 96, h: 54, key: '', c: null, mul: {}, painted: 0,
  // the average colour (0 to 1) of a land with no layers on, and how its colours spread and go together (rr, gg, bb, rg, rb, gb)
  see: { 1: { m: [0.255, 0.416, 0.304], v: [0.0368, 0.03, 0.0235, 0.0161, 0.0201, 0.0206] }, 3: { m: [0.523, 0.627, 0.727], v: [0.0537, 0.0511, 0.0799, 0.0409, 0.0456, 0.0596] } } };
const curseWanted = () => CURSE.on && ((typeof SET !== 'undefined' && SET.fast) || (typeof TOUCH !== 'undefined' && TOUCH.on)) && !(typeof QL !== 'undefined' && QL.lv >= 3);
// the land's own multiply, small: [r, g, b] 0 to 1 for each spot
function curseMul(key) {
  const D = ctx.canvas.width / VW, B = zmoodBake(key, D), M = CURSE.mul[key]; if (M && M.of === B) return M.d;
  const c = document.createElement('canvas'); c.width = CURSE.w; c.height = CURSE.h; const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high'; g.drawImage(B.mul, 0, 0, CURSE.w, CURSE.h); const p = g.getImageData(0, 0, CURSE.w, CURSE.h).data, d = new Float32Array(CURSE.w * CURSE.h * 3);
  for (let i = 0, j = 0; i < p.length; i += 4, j += 3) { d[j] = p[i] / 255; d[j + 1] = p[i + 1] / 255; d[j + 2] = p[i + 2] / 255; }
  CURSE.mul[key] = { of: B, d }; return d;
}
// the one layer for this frame, or null when the full layers must be drawn: no curse on screen, or a dawn sweeping over it
function cursePicture(w, cam) {
  const pr = window.GAME && GAME.profile; if (!pr || !w || !w.overworld || w.interior || w.cave || w.rift || w.arena || GAME.scene !== 'world') return null;
  const Z = w.zoom || ZOOM, cleared = pr.cleared || {}, L = [];
  for (let z = 1; z < 4; z++) {
    if (!(GLOOM.str[z] > 0)) continue; const s = gloomSpan(z); if (!s) continue;
    const a = (s[0] - cam.x) * Z, b = (s[1] - cam.x) * Z; if (b < -60 || a > VW + 60) continue;
    if (cleared[z]) { if (w.wasDark && w.wasDark[z] && (!w.dawnT || w.dawnT[z] == null || performance.now() - w.dawnT[z] < GLOOM.dawn + 200)) return null; continue; }
    L.push({ z, a: Math.max(-61, Math.round(a)), b: Math.min(VW + 61, Math.round(b)) });
  }
  if (!L.length) return null;
  const nk = typeof nightK === 'function' ? nightK(pr) : 0, W = zmoodWeights(cam.x + VW / Z / 2), moods = [];
  for (const z in W) { const key = ZMOOD_KEY[z], k = Math.round(W[z] * ZMOOD[key || 'grove'].a * (1 - 0.45 * nk) * 100) / 100; if (key && W[z] > 0.01 && k > 0) moods.push([key, k]); }
  const id = `${VW}x${VH}x${ctx.canvas.width}|${L.map(q => `${q.z},${q.a},${q.b}`)}|${moods}`;
  if (id !== CURSE.key) { cursePaint(L, moods); CURSE.key = id; CURSE.painted++; }
  return CURSE.c;
}
function cursePaint(L, moods) {
  const { w, h } = CURSE, c = CURSE.c || (CURSE.c = document.createElement('canvas')); if (c.width !== w) { c.width = w; c.height = h; }
  const g = c.getContext('2d'), im = g.createImageData(w, h), out = im.data, S = CURSE.see[L[0].z], [mr, mg, mb] = S.m, [rr, gg, bb, rg, rb, gb] = S.v, vs = rr + gg + bb;
  const lay = L.map(q => ({ q, c: GLOOM.col[q.z].match(/\d+/g).slice(0, 3).map(n => n / 255), s: GLOOM.str[q.z] })), M = moods.map(([key, k]) => [curseMul(key), k]);
  for (let x = 0; x < w; x++) {
    // how strong the gloom is in this column: whole inside the land, fading over 60 px outside it
    const X = (x + 0.5) / w * VW; let r1 = 1, g1 = 1, b1 = 1, grey = 0;
    for (const { q, c, s } of lay) { const f = X < q.a ? 1 - (q.a - X) / 60 : X > q.b ? 1 - (X - q.b) / 60 : 1; if (f <= 0) continue; const k = s * f; r1 *= 1 - k * (1 - c[0]); g1 *= 1 - k * (1 - c[1]); b1 *= 1 - k * (1 - c[2]); if (f === 1) grey = Math.max(grey, s * 0.9); }
    // after the grey a colour is (1 - grey) of itself and grey of its brightness (0.3, 0.59, 0.11)
    const R = 0.3 * grey * r1, G = 0.59 * grey * g1, B = 0.11 * grey * b1, kr = (1 - grey) * r1, kg = (1 - grey) * g1, kb = (1 - grey) * b1;
    const cr = kr * rr + R * rr + G * rg + B * rb, cg = kg * gg + R * rg + G * gg + B * gb, cb = kb * bb + R * rb + G * gb + B * bb, Y = R * mr + G * mg + B * mb;
    for (let y = 0; y < h; y++) {
      const i = y * w + x, j = i * 3; let ar = 1, ag = 1, ab = 1;
      for (const [d, k] of M) { ar *= 1 - k * (1 - d[j]); ag *= 1 - k * (1 - d[j + 1]); ab *= 1 - k * (1 - d[j + 2]); }
      // keep: how much of the picture under it stays (one number for all three colours, all a plain layer can do); the rest is its colour
      const keep = Math.max(0, Math.min(0.996, (ar * cr + ag * cg + ab * cb) / vs)), cov = 1 - keep, o = i * 4;
      out[o] = 255 * (ar * (kr * mr + Y) - keep * mr) / cov; out[o + 1] = 255 * (ag * (kg * mg + Y) - keep * mg) / cov; out[o + 2] = 255 * (ab * (kb * mb + Y) - keep * mb) / cov; out[o + 3] = 255 * cov;
    }
  }
  g.putImageData(im, 0, 0);
}
{
  const base = drawGloom, none = [0, 0, 0, 0];
  drawGloom = (w, cam, now) => {
    ZMOOD.graded = false; let c = null;
    if (curseWanted()) try { c = cursePicture(w, cam); } catch (e) { CURSE.on = false; console.warn('curse layer', e); }
    if (!c) return base(w, cam, now);
    // (the rest of the gloom's work goes on, with its own layers at no strength)
    const str = GLOOM.str; GLOOM.str = none; try { base(w, cam, now); } finally { GLOOM.str = str; }
    ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = true; ctx.drawImage(c, 0, 0, VW, VH); ctx.restore();
    ZMOOD.graded = true;   // (zonemood.js leaves its multiply out this frame)
  };
}
