'use strict';
// LEVEL MILESTONES (2026-11-26, the user: "Yes, milestones"). A level card grows for ever; at three levels its frame keeps a
// lasting mark, calm like the rest of the game:
//   LV 25  a soft shimmer: a faint band of light drifts across the card every few seconds
//   LV 50  a glowing ring: a soft light round the card's edge, breathing slowly, in the card's own ink
//   LV 100 a golden edge: a pixel gold border round the card, with a small gem at each corner
// Marks build up (a LV 100 card has all three). Drawn over the big card (front and back, not mid-flip) and the small card.
// Reaching one says so once, with a gentle toast.
const LVM = { marks: [25, 50, 100], shimmerMs: 7000 };
const lvmRect = (F, x0, y0, w0, h0) => { let w = w0, h = w0 * F.H / F.W; if (h > h0) { h = h0; w = h0 * F.W / F.H; } return { x: x0 + (w0 - w) / 2, y: y0 + (h0 - h) / 2, w, h }; };
function lvmDraw(c, F, x0, y0, w0, h0) {
  const L = (c && c.hl && c.hl.lv) || 1; if (L < LVM.marks[0]) return;
  const r = lvmRect(F, x0, y0, w0, h0), t = performance.now(), ink = hsInk(c), ap = Math.max(1, r.w / F.W * F.grid);
  ctx.save();
  if (L >= 25 && r.w >= 40) {   // the shimmer: a slanted soft band crossing the card, then a long rest
    const p = (t % LVM.shimmerMs) / LVM.shimmerMs * 2.2 - 0.6, bx = r.x + p * r.w;
    if (p > -0.4 && p < 1.4) {
      ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
      const g = ctx.createLinearGradient(bx - r.w * 0.25, r.y, bx + r.w * 0.25, r.y + r.h * 0.35);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.13)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.restore(); ctx.save();
    }
  }
  if (L >= 50) {   // the glowing ring: the card's ink, breathing slowly round its edge
    const a = 0.28 + 0.14 * Math.sin(t / 1400);
    ctx.globalAlpha = a; ctx.strokeStyle = ink.mid; ctx.shadowColor = ink.mid; ctx.shadowBlur = 8 * RES; ctx.lineWidth = Math.max(1, ap);
    ctx.strokeRect(r.x + ap / 2, r.y + ap / 2, r.w - ap, r.h - ap); ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  }
  if (L >= 100) {   // the golden edge: three pixel rows of gold, light inside, dark outside, and a small gem in each corner
    [['#6a4208', 0], ['#ffd24a', 1], ['#fff4b0', 2]].forEach(([col, i]) => { ctx.strokeStyle = col; ctx.lineWidth = ap; ctx.strokeRect(r.x + (i + 0.5) * ap, r.y + (i + 0.5) * ap, r.w - (2 * i + 1) * ap, r.h - (2 * i + 1) * ap); });
    const gs = Math.max(2, ap * 3);
    for (const [gx, gy] of [[r.x, r.y], [r.x + r.w - gs, r.y], [r.x, r.y + r.h - gs], [r.x + r.w - gs, r.y + r.h - gs]]) {
      ctx.fillStyle = '#6a4208'; ctx.fillRect(gx, gy, gs, gs); ctx.fillStyle = ink.mid; ctx.fillRect(gx + ap * 0.75, gy + ap * 0.75, gs - ap * 1.5, gs - ap * 1.5); ctx.fillStyle = '#ffffff'; ctx.fillRect(gx + ap * 0.75, gy + ap * 0.75, Math.max(1, ap * 0.6), Math.max(1, ap * 0.6));
    }
  }
  ctx.restore();
}
{ const base = drawHollowCardBig; drawHollowCardBig = (c, x0, y0, w0, h0, now, opt = {}) => {
  const r = base(c, x0, y0, w0, h0, now, opt);
  const flipping = typeof HS_VIEW !== 'undefined' && HS_VIEW && c && HS_VIEW.uid === c.uid && performance.now() - HS_VIEW.t < (typeof HS_FLIP_MS === 'number' ? HS_FLIP_MS : 400);
  if (r !== false && c && c.hl && !flipping) lvmDraw(c, hsFrameBig(c), x0, y0, w0, h0);
  return r; }; }
{ const base = drawHollowMini; drawHollowMini = (c, x0, y0, w0, h0, now, opt = {}) => {
  const r = base(c, x0, y0, w0, h0, now, opt); if (r !== false && c && c.hl && !opt.dim) lvmDraw(c, hsFrameMini(c), x0, y0, w0, h0); return r; }; }
// reaching a mark: a gentle note, once
{ const base = hsoulLevelUp; hsoulLevelUp = (game, w, c) => {
  const r = base(game, w, c), L = c && c.hl && c.hl.lv, say = { 25: 'a soft shimmer now drifts across its frame', 50: 'a glowing ring now breathes round its frame', 100: 'its frame is edged in gold for good' }[L];
  if (say) game.toast(`${cardName(c)} reached LEVEL ${L}: ${say}`, '#ffe9a8');
  return r; }; }
