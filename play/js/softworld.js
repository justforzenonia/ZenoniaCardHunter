'use strict';
// A SOFTER WORLD WHILE THE GAME CRAWLS (2026-12-28, lag report MV974L; the user: "add 3 for good mesure"). When a device stays under about 12 frames a
// second even at the lightest effects, the world alone (ground, trees, people, spells) is drawn on a canvas of half the width and height, a quarter of
// the pixels, and stretched over the screen. The bars, buttons, menus and all HUD text are drawn after it at full sharpness, and SHARPNESS itself
// (RES, core.js) never changes. Once it has run well for a while the full picture comes back; if the crawl returns soon, the next try waits longer.
// Part of AUTO EFFECTS (quality.js): with that off, nothing happens here. Loaded last: it wraps every other drawWorld.
const SOFTW = { on: false, k: 0.5, g: null, slow: 83, good: 50, need: 2500, few: 8, calmMs: 8000, hold0: 15000, hold: 15000, max: 240000, since: 0, freed: -1e9, gaps: [], ms: 0, calm: 0, last: 0, n: 0, test: null };
const softOn = () => (SOFTW.test != null ? SOFTW.test : SOFTW.on);
function softStop(now) { const S = SOFTW; S.on = false; S.freed = now; S.gaps.length = 0; S.ms = S.calm = 0; }
// one played frame (menus, loading and a hidden page do not count)
function softFrame(now) {
  const S = SOFTW, G = window.GAME, gap = now - S.last; S.last = now;
  if (!SET.autoFx) { if (S.on) softStop(now); S.hold = S.hold0; S.freed = -1e9; return; }
  if (!G || G.menu || document.hidden || !G.world || G.scene !== 'world' || (typeof TFAST !== 'undefined' && TFAST.s) || (typeof ADVCARD !== 'undefined' && ADVCARD.s) || !(gap > 0 && gap < 3000)) { S.gaps.length = 0; S.ms = 0; return; }
  if (S.on) {
    S.calm = gap < S.good ? S.calm + gap : Math.max(0, S.calm - gap * 4);
    if (now - S.since > S.hold && S.calm > S.calmMs) softStop(now);
    return;
  }
  if (now - S.freed > S.hold * 2 + 60000) S.hold = S.hold0;
  if (QL.lv < 3) { S.gaps.length = 0; S.ms = 0; return; }
  S.gaps.push(gap); S.ms += gap; if (S.ms < S.need || S.gaps.length < S.few) return;
  // (the middle gap, so one long stop does not count as a crawl)
  const mid = S.gaps.sort((a, b) => a - b)[S.gaps.length >> 1]; S.gaps.length = 0; S.ms = 0;
  if (mid > S.slow) { if (now - S.freed < 60000) S.hold = Math.min(S.max, S.hold * 2); S.on = true; S.since = now; S.calm = 0; S.n++; }
}
{ const ef = endFrameInput; endFrameInput = (...a) => { softFrame(performance.now()); return ef(...a); }; }
{
  // (drawing code that sets the plain view back while the world is drawn small gets the small view)
  const rv = resetView;
  resetView = () => { if (SOFTW.g && ctx === SOFTW.g) { const k = SOFTW.g.canvas.width / VW; ctx.setTransform(k, 0, 0, k, 0, 0); ctx.imageSmoothingEnabled = false; } else rv(); };
  const dw = drawWorld;
  drawWorld = (...a) => {
    if (!softOn() || ctx.canvas !== cv || !GAME || GAME.scene !== 'world') return dw(...a);
    const own = ctx, W = Math.round(cv.width * SOFTW.k), H = Math.round(cv.height * SOFTW.k); let g = SOFTW.g;
    if (!g) { g = SOFTW.g = document.createElement('canvas').getContext('2d', { alpha: false }); }
    if (g.canvas.width !== W || g.canvas.height !== H) { g.canvas.width = W; g.canvas.height = H; }
    let r; ctx = g; g.save();
    try { resetView(); g.fillStyle = '#160f09'; g.fillRect(0, 0, VW, VH); r = dw(...a); } finally { g.restore(); ctx = own; }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low';
    ctx.drawImage(g.canvas, 0, 0, cv.width, cv.height); ctx.restore(); return r;
  };
}
// (a photo is always taken at full sharpness)
if (typeof photoTake === 'function') { const pt = photoTake; photoTake = (...a) => { const t = SOFTW.test; SOFTW.test = false; try { return pt(...a); } finally { SOFTW.test = t; } }; }
