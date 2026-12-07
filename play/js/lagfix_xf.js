'use strict';
// LAG REPORTS XFVKAU + GZ2VJY (2026-12-07, the user's phone and tablet, then BUILD IT). Loaded last, so these wrappers sit outside
// every other one. (The rest of this round is in place: zonemood.js flat grade, daynight.js / rockcaves.js veil at DARK_RES,
// main.js HUD TILES.)
//
// 1. RAINBOW LABELS IN STEPS. A rainbow colour (an hsl() whose hue turns with the time: SSS+ ranks, rainbow titles and their stars,
//    big combo counts) made a new label every time it was drawn, as no two frames had the same hue: the text drawn afresh, its
//    hard edge worked out pixel by pixel (core.js textHardEdge, a read of the label's pixels), ~180 labels a second on the HUD alone,
//    and the label store (PIX, 900 kept) churned, so ordinary labels were pushed out and made again too. The hue now moves in
//    LAGFIX.hueStep degree steps: each step's label is made once and kept. (At the fastest rainbow, now / 3, a step lasts 30 ms,
//    two frames: the colour still runs smoothly round.)
const LAGFIX = { hueStep: 10, made: 0 };
function hueStepCol(s) {
  if (typeof s !== 'string' || s.charCodeAt(0) !== 104 || s.charCodeAt(3) !== 40 || !s.startsWith('hsl(')) return s;
  return s.replace(/^hsl\(\s*(-?[\d.]+)/, (m, h) => 'hsl(' + ((((Math.round(+h / LAGFIX.hueStep) * LAGFIX.hueStep) % 360) + 360) % 360));
}
const hueStepShades = sh => {
  if (!Array.isArray(sh)) return sh;
  let any = false; for (const c of sh) if (typeof c === 'string' && c.charCodeAt(0) === 104) { any = true; break; }
  if (!any) return sh;
  const out = sh.map(hueStepCol); if (sh.k !== undefined) out.k = out.join('/'); return out;
};
{
  const base = text;
  text = function (str, x, y, col) {
    if (typeof col === 'string' && col.charCodeAt(0) === 104) { const a = Array.prototype.slice.call(arguments); a[3] = hueStepCol(col); return base.apply(this, a); }
    return base.apply(this, arguments);
  };
}
{ const base = shadeOf; shadeOf = col => base(hueStepCol(col)); }
{ const base = pixText; pixText = (str, px, weight, shades, outline) => base(str, px, weight, hueStepShades(shades), outline); }
// (goldText's colours, opt.cols, reach pixText as its shades: stepped there)
// 4a. LABEL WARM-UP without the rainbow. perfmemo.js notes the labels a page makes, to make them again at the next start; a rainbow
//     label was noted once per hue, so the list (400 kept) filled with colours of the same few words and the warm-up made hundreds
//     of labels nobody would draw again. Rainbow labels are no longer noted, and the old ones are taken off the list.
if (typeof PLABEL !== 'undefined' && typeof plabelNote === 'function') {
  const hasHsl = a => Array.isArray(a) && Array.isArray(a[3]) && a[3].some(c => typeof c === 'string' && c.indexOf('hsl(') >= 0);
  const n0 = PLABEL.list.length;
  PLABEL.list = PLABEL.list.filter(a => !hasHsl(a));
  if (PLABEL.list.length !== n0) {
    PLABEL.seen = new Set(PLABEL.list.map(a => JSON.stringify(a)));
    try { localStorage.setItem(PLABEL.key, JSON.stringify(PLABEL.list)); } catch (e) {}
  }
  const base = plabelNote;
  plabelNote = a => { if (!hasHsl(a)) base(a); };
}
// 4b. THE TILESETS' CPU COPIES AHEAD. A ground chunk painted on the CPU needs a CPU copy of each tileset it uses (world.js
//     tilesetSoft), made the first time from the graphics card's copy: a read that waits for everything the graphics card has to do,
//     on the phone the frame being shown too (the longest idle jobs in both reports, 60-150 ms, in the Wilds). They are now made in
//     idle time at the title screen and the hub, where a short wait shows nothing, for every tileset the Wilds and the water use.
//     (One by one, as PWARM jobs; one not loaded yet is tried again later.)
function lagfixWarmTilesets() {
  if (typeof REGIONS === 'undefined' || typeof tilesetImg !== 'function' || typeof tilesetSoft !== 'function' || typeof pwarmAdd !== 'function') return;
  const sets = new Set();
  for (const r of REGIONS) for (const q of [r, ...(r.subs || [])]) if (q && q.tileset !== undefined) sets.add(q.tileset);
  for (const t of sets) pwarmAdd('tsoft:' + t, () => {
    const c = tilesetImg(t); if (!(c instanceof HTMLCanvasElement)) return false;
    if (!TILESET_SOFT.has(c)) { tilesetSoft(c); LAGFIX.made++; }
    return true;
  });
  pwarmAdd('tsoft:water', () => {
    const W = typeof waterRef === 'function' ? waterRef() : null; if (!W || !W.tile) return false;
    if (W.tile instanceof HTMLCanvasElement && !TILESET_SOFT.has(W.tile)) { tilesetSoft(W.tile); LAGFIX.made++; }
    return true;
  });
}
// (once the title is up, as the label warm-up)
setTimeout(() => { try { lagfixWarmTilesets(); } catch (e) {} }, 4500);
