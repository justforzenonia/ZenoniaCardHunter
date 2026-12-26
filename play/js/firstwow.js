'use strict';
// THE FIRST TIMES (item 8 of the onboarding batch, 2026-11-28; BUILD IT): a hero's first summon and first level-up each get one
// special moment, once, bigger than the usual (like a level card's cast, but still calm): a soft golden light from above,
// sparkles drifting down, a banner, and a music-box arpeggio. After that, the usual moments as before.
// Once per hero: the first level-up is the one from Lv 1 (an older hero is long past it); the first summon is the first one the
// hero ever makes (pr.pulls was 0). Saved: pr.fwLv, pr.fwSummon (true once seen).
const FWOW = { lvMs: 4800, sumMs: 5200, notes: [392, 523, 659, 784, 880], vol: 0.055, n: 44 };
function fwowChime() {
  try {
    if (typeof cueNote !== 'function' || (typeof SET !== 'undefined' && SET.chimes === false) || typeof SFX === 'undefined' || !SFX.audio) return;
    const A = SFX.audio(); if (!A) return;
    FWOW.notes.forEach((f, i) => cueNote(A, f, A.ac.currentTime + 0.05 + i * 0.15, FWOW.vol * (i === FWOW.notes.length - 1 ? 1 : 0.85)));
  } catch (e) {}
}
// the shared moment: light from above, sparkles drifting down, a banner with a line under it (t: ms since it began)
// stay: the banner stays up after the light and sparkles have faded (the summon's cards are still on show)
function fwowDraw(t, D, head, sub, by, stay) {
  if (t < 0 || (t > D && !stay)) return;
  const k = Math.max(0, Math.min(1, t / 400, (D - t) / 700)), kb = stay ? Math.min(1, t / 400) : k, calm = typeof SET !== 'undefined' && SET.motion;
  if (k > 0) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(0, 0, 0, VH * 0.75); g.addColorStop(0, `rgba(255,226,150,${0.2 * k})`); g.addColorStop(1, 'rgba(255,226,150,0)');
  ctx.fillStyle = g; ctx.fillRect(VW / 2 - 170, 0, 340, VH * 0.75);
  for (let i = 0; i < FWOW.n; i++) {   // (seeded, so each sparkle keeps its own path; under REDUCED MOTION they only twinkle in place)
    const sx = ((i * 0.6180339) % 1) * VW, sp = 14 + (i % 7) * 4, sy = calm ? ((i * 0.41) % 1) * VH * 0.8 : ((i * 37 + t * sp / 1000) % (VH + 20)) - 10;
    const tw = 0.5 + 0.5 * Math.sin(t / 260 + i * 1.7), a = k * tw * 0.9, s = 1 + (i % 3) * 0.7;
    ctx.fillStyle = i % 4 ? `rgba(255,232,160,${a})` : `rgba(255,255,255,${a})`;
    ctx.fillRect(sx - s / 2, sy - s * 1.6, s, s * 3.2); ctx.fillRect(sx - s * 1.6, sy - s / 2, s * 3.2, s);
  }
  ctx.restore();
  }
  ctx.save(); ctx.globalAlpha = kb;
  const W = 270, H = 30, x = VW / 2 - W / 2, y = by - (1 - Math.min(1, t / 400)) * 8;
  ctx.fillStyle = 'rgba(30,18,8,0.88)'; rrect(ctx, x, y, W, H, 6); ctx.fill();
  ctx.strokeStyle = goldFrameGrad(y, H); ctx.lineWidth = 1.2; rrect(ctx, x + 0.5, y + 0.5, W - 1, H - 1, 6); ctx.stroke();
  goldText(head, VW / 2, y + 10, 10, { spacing: 1, glow: 'rgba(255,200,80,0.55)' });
  text(sub, VW / 2, y + 22, '#fff4d8', 7);
  ctx.restore();
}
// ---------------------------------------------------------------- the first level-up
{
  const base = drawLevelUp;
  drawLevelUp = (game, w, cam, now) => {
    const L = game.levelFx, pr = game.profile;
    if (L && pr && !pr.fwLv && !L.fwSeen) {
      L.fwSeen = true; pr.fwLv = true;
      if (Math.max(1, (L.lv || 2) - (L.ups || 1)) <= 1) { game.fwLvl = { at: now }; fwowChime(); }
    }
    base(game, w, cam, now);
    const F = game.fwLvl; if (!F) return;
    const t = now - F.at; if (t > FWOW.lvMs || game.scene === 'title') { game.fwLvl = null; return; }
    fwowDraw(t, FWOW.lvMs, '✦ YOUR FIRST LEVEL ✦', 'Every level makes you stronger, and opens something new', 22);
  };
}
// ---------------------------------------------------------------- the first summon
{
  const base = summon;
  summon = function (game, m, n) {
    const pr = game.profile, first = pr && !pr.fwSummon && !(pr.pulls > 0) && (pr.coins || 0) >= n;
    if (first) pr.fwSummon = true;   // (set before the summon saves, so its own save keeps it)
    const r = base(game, m, n);
    if (first && m.results) { m.fwFirst = true; m.fwRang = false; }
    return r;
  };
  const dg = drawGacha;
  drawGacha = (game, m, now) => {
    const r = dg(game, m, now);
    if (!m || !m.fwFirst || !m.results || m.allView || m.mileView) return r;
    const rt = m.flips && m.t >= m.intro ? m.rt : m.t - (m.intro || 0); if (rt < 0) return r;
    if (!m.fwRang) { m.fwRang = true; fwowChime(); }
    // (the banner stays up while the cards are shown; the light and sparkles fade after a while. A skip jumps m.t far ahead,
    // so they are simply over then. Over a big summon's rank count, the banner sits just below it.)
    fwowDraw(rt, FWOW.sumMs, '✦ YOUR FIRST SUMMON ✦', 'Every card you pull is yours to keep', m.tally ? 34 : 4, true);
    return r;
  };
}
