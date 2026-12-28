'use strict';
// ONE LIMIT FOR EVERYTHING YOUR SIDE SHOWS (2026-12-27, lag report DKM6AZ; BUILD IT). castlight.js holds your side's effects to
// CLIGHT.fx at once, but it only marked those that began DURING castSpell and xfHit. What a card sends a moment later (world.timers)
// and what each blow leaves behind went uncounted: the Abyss Tower showed 66 to 110 at once on a phone at 29 frames a second.
// Here a cast or a blow of your side marks all it makes, its timers' work too, however far down the line. Loaded late, so every
// card's own castSpell is inside. Pictures only: strikes, shots and damage are lists of their own. A foe's effects are never marked.
function clRun(w, fn) {
  if (!w || !w.fx || !w.timers) return fn();
  const n = w.fx.length, m = w.timers.length;
  try { return fn(); } finally {
    clTag(w, n);
    for (let i = m; i < w.timers.length; i++) { const tm = w.timers[i]; if (tm.cl || typeof tm.fn !== 'function') continue; const f = tm.fn; tm.cl = true; tm.fn = () => clRun(w, f); }
  }
}
{ const base = castSpell; castSpell = function (w, a) { return clSide(w, a) ? clRun(w, () => base.apply(this, arguments)) : base.apply(this, arguments); }; }
{ const base = dealDamage; dealDamage = function (w, a) { return clSide(w, a) ? clRun(w, () => base.apply(this, arguments)) : base.apply(this, arguments); }; }
{ const base = castLayer; castLayer = function (w, a) { return clSide(w, a) ? clRun(w, () => base.apply(this, arguments)) : base.apply(this, arguments); }; }
{ const base = castLayered; castLayered = function (w, a) { return clSide(w, a) ? clRun(w, () => base.apply(this, arguments)) : base.apply(this, arguments); }; }
if (typeof ivGatesTick === 'function') { const base = ivGatesTick; ivGatesTick = function (w, f) { return f && f.mine ? clRun(w, () => base.apply(this, arguments)) : base.apply(this, arguments); }; }
// (what is held first and let go later: the letter, the Ki Bomb, the Spirit Cannon)
{ const base = tyThrow; tyThrow = function (w, a) { return clSide(w, a) ? clRun(w, () => base.apply(this, arguments)) : base.apply(this, arguments); }; }
{ const base = fireKiBomb; fireKiBomb = function (w, a) { return clSide(w, a) ? clRun(w, () => base.apply(this, arguments)) : base.apply(this, arguments); }; }
{ const base = fireCannon; fireCannon = function (w, a) { return clSide(w, a) ? clRun(w, () => base.apply(this, arguments)) : base.apply(this, arguments); }; }

// THE PAUSE MENU'S BACKDROP: the world stands still behind it, 86% dark, and was drawn anew each time (28-42 ms a frame on that phone).
// It is drawn, kept as one picture and that is shown; a new one when the screen or a setting that changes it does, and twice a
// second while friends play on in it.
// (2026-12-28, lag report THF4B6; BUILD IT: the pet pages and the pet picker too, 35 frames a second in the Abyss Tower with the whole fight
// drawn behind them. Theirs is made anew once a second, as feeding and skills can change the pet in the world and the panels)
const PSTILL_MS = { pause: 0, pet: 1000, petpick: 1000 };
const PSTILL = { on: true, c: null, m: null, key: '', at: 0, n: 0 };
{
  const base = drawScene;
  drawScene = function (now) {
    const P = PSTILL, G = window.GAME, m = G && G.menu;
    if (!P.on || !m || !(m.type in PSTILL_MS) || G.scene !== 'world') { P.m = null; return base.apply(this, arguments); }
    const live = G.net && G.net.guests && Object.keys(G.net.guests).length, key = [cv.width, cv.height, SET.night, SET.fx, SET.nums, SET.radar, SET.hints, SET.textSize, SET.tsize].join();
    if (P.m === m && P.key === key && P.n > 1 && P.c && !(live && now - P.at > 500) && !(PSTILL_MS[m.type] && now - P.at > PSTILL_MS[m.type])) {
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none'; ctx.drawImage(P.c, 0, 0); ctx.restore(); return;
    }
    if (P.m !== m || P.key !== key) { P.m = m; P.key = key; P.n = 0; }
    const r = base.apply(this, arguments);
    if (++P.n > 1) {
      if (!P.c) P.c = document.createElement('canvas'); if (P.c.width !== cv.width || P.c.height !== cv.height) { P.c.width = cv.width; P.c.height = cv.height; }
      const g = P.c.getContext('2d'); g.globalCompositeOperation = 'copy'; g.drawImage(cv, 0, 0); P.at = now;
    }
    return r;
  };
}
