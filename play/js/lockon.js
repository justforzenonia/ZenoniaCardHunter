'use strict';
// AUTO LOCK-ON (2026-12-27, the user: "add auto lock on the nearest target i swing at nothing someties"; BUILD IT). A swing only
// turned to a foe within 46 px and never closed the gap: at 40 px fists hit 6 swings of 32 and swords 14, from 48 px nearly none.
//   PICK   each swing of your side's heroes takes the nearest foe within LOCK.r (shots: LOCK.far) and turns to it. The one the combo
//          is on stays the target. A direction held picks the foe on that side, or nobody: you can always switch or walk away.
//   STEP   a blade or fist takes a quick step, just far enough for the blow to land (moveBy: never through a wall or off a cliff).
// A foe behind a wall or on another level is left out, a calm animal unless you are right by it (calmfoes.js), and so is everybody
// when you stand at a crate or chest and no foe is close. combat.js startSwing and its 'attack' state call these; netfeel.js does the
// same on a friend's own screen. Rivals and invaders swing as before.
const LOCK = { on: true, r: 84, far: 170, keep: 24, hold: 900, near: 46, step: 64, speed: 480, till: 0.55, side: 0.35, ky: 1.15, sink: 5 };
const lonShoots = a => a.style === 'mage' || a.style === 'archer';
const lonPad = (a, input) => { a.lockX = input ? input.mx || 0 : 0; a.lockY = input ? input.my || 0 : 0; };
{ const base = updateActor; updateActor = function (world, a, dt, input) { if (a.kind === 'player') lonPad(a, input); return base.apply(this, arguments); }; }
const lonReach = a => (a.style === 'summoner' ? 24 : a.style === 'fist' ? 21 : 28) * (a.transcend > 0 && lsk(a, 'ascend') ? 1.35 : 1);
const lonBody = o => { const hb = hurtbox(o); return o.state === 'air' ? { x: hb.x, y: o.y - 26, w: hb.w, h: 30 } : hb; };   // (as combat.js meleeHits)
// (a friend's screen is not told which animals are calm: worked out as calmfoes.js does)
function lonCalm(w, a, o) {
  if (o.calm) return true;
  const G = window.GAME; if (!(G && G.net && G.net.role === 'guest') || w.rift || w.cave || w.dojo) return false;
  return !(o.boss || o.miniBoss || o.elite || o.alphaKey || o.guardian != null || o.dummy || o.hunter || o.evil) && o.hp >= o.maxHp && calmLv(a) >= 4 * (o.tier || 0) + CALM_FOES.gap;
}
function lonClear(w, a, o) {
  const dx = o.x - a.x, dy = o.y - a.y, d = Math.hypot(dx, dy);
  for (let s = 8; s < d - 12; s += 8) if (w.blocked(a.x + dx * s / d, a.y + dy * s / d, a)) return false;
  return true;
}
function lonAtProp(w, a) {
  if (!w.objects || typeof propHitArea !== 'function') return false;
  const b = meleeBox(a, lonReach(a));
  for (const o of objsBetween(w, b.x - 200, b.x + b.w + 200)) if (((o.hoard && !o.taken) || (o.box && !o.breaking && (o.breakable || (o.chest && !o.opened)))) && boxHit(b, propHitArea(o))) return true;
  return false;
}
// the foe this swing goes for, or null; undefined: not one of your side's heroes (combat.js then does as it always did)
function lonPick(w, a) {
  if (!LOCK.on || a.kind !== 'player' || !w.player || a.team !== w.player.team) return undefined;
  const now = performance.now(), hx = a.lockX || 0, hy = a.lockY || 0, hn = Math.hypot(hx, hy), R = lonShoots(a) ? LOCK.far : LOCK.r, was = a.lockT && now - (a.lockAt || -1e9) < LOCK.hold ? a.lockT : null, prop = !hn && lonAtProp(w, a);
  const L = [];
  for (const o of enemiesOf(w, a)) {
    if (o.state === 'down' || o.invuln > 0 || o.dying) continue;
    const dx = o.x - a.x, dy = o.y - a.y, d = Math.hypot(dx, dy * LOCK.ky);
    if (d > R + (o === was ? LOCK.keep : 0)) continue;
    if (d > LOCK.near && (prop || (o !== was && lonCalm(w, a, o)))) continue;
    // (standing in it, a foe has no side)
    if (hn && d > 14 && (dx * hx + dy * hy) / (Math.hypot(dx, dy) * hn) < LOCK.side) continue;
    L.push([o === was ? -1 : d, o]);
  }
  L.sort((p, q) => p[0] - q[0]);
  for (const [, o] of L) if (!(typeof platApart === 'function' && platApart(a, o)) && lonClear(w, a, o)) return o;
  return null;
}
// a swing begins: the target is kept, and the step it may take
function lonTake(a, o) { a.lockT = o || null; a.lockAt = performance.now(); a.lockGo = o && !lonShoots(a) ? LOCK.step : 0; }
// the step, a frame at a time, until the blow reaches. move: moveBy, or a friend's own netPredMove
function lonStep(w, a, dt, len, move) {
  const o = a.lockT; if (!(a.lockGo > 0) || !o) return;
  if (o.dead || a.t > len * LOCK.till) { a.lockGo = 0; return; }
  const b = meleeBox(a, lonReach(a)), h = lonBody(o), ox = Math.min(b.x + b.w, h.x + h.w) - Math.max(b.x, h.x), oy = Math.min(b.y + b.h, h.y + h.h) - Math.max(b.y, h.y);
  if (ox >= Math.min(LOCK.sink, h.w * 0.4) && oy >= Math.min(LOCK.sink, h.h * 0.4)) return;
  const dx = o.x - a.x, dy = o.y - a.y, d = Math.hypot(dx, dy); if (d < 8) { a.lockGo = 0; return; }
  const s = Math.min(LOCK.speed * dt / 1000, a.lockGo, d - 6); a.lockGo -= s; move(w, a, dx / d * s, dy / d * s);
}
// a shot goes for the same foe the hero turned to
const lonShot = a => (LOCK.on && a.lockT && !a.lockT.dead && performance.now() - (a.lockAt || -1e9) < LOCK.hold ? a.lockT : null);
