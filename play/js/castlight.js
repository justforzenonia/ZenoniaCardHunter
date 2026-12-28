'use strict';
// LIGHTER BIG CASTS (2026-12-23, lag report FJZQE9: in the Raid Arena the phone fell to 5-10 fps with 1000-2000 sparks and 50-90
// effects at once: fusion cards on Q / E / R, the Hunter's Grimoire, cast every card in them together, and each hit throws its own
// sparks). Only pictures are left out, never a blow: the strikes, projectiles and damage are lists of their own.
//   SPARKS    at most CLIGHT.sparks alive; past that the oldest go, which are nearly faded
//   EFFECTS   of your own side's spells and hits, as each one starts: one that is the twin of another (the same picture, place and
//             moment) is left out, and so is any past CLIGHT.fx showing at once. A foe's effects are never touched: they warn you.
const CLIGHT = { sparks: 450, sparksFast: 300, fx: 44, fxFast: 34, fxLow: 26, room: 6, near: 8, ms: 120, mine: new WeakSet(), shown: new WeakSet(), cut: { sparks: 0, twins: 0, over: 0 } };
const clFast = () => typeof SET !== 'undefined' && !!SET.fast;
// a plain picture effect: nothing holds on to it and nothing else is done with it (charges, beams, gates and the like are left be)
const clPlain = f => !!f && (!!f.vfx || !!(f.seq && f.bank) || !!f.puzFall) && !f.held && !f.owner && !f.kbeam && !f.kcharge && !f.ivGates && !f.rgDevour;
// the little ones: hit flashes, sparks, twinkles, falling puzzle pieces
const clSmall = f => !!f.puzFall || (f.vfx ? /hit|spark|twinkle|heart|small|mote|petal/.test(f.vfx) : f.scale < 0.6);
const clSide = (w, a) => !!a && !!w && !!w.player && a.team === w.player.team;
function clTag(w, from) { for (let i = from; i < w.fx.length; i++) if (clPlain(w.fx[i])) CLIGHT.mine.add(w.fx[i]); }
function clTwin(L, f) {
  for (const g of L) if (g !== f && CLIGHT.shown.has(g) && g.dur > 0 && (f.vfx ? g.vfx === f.vfx : g.seq === f.seq) && Math.abs(g.x - f.x) < CLIGHT.near && Math.abs(g.y - f.y) < CLIGHT.near
    && Math.abs(g.t - f.t) < CLIGHT.ms && Math.abs(g.scale - f.scale) < 0.15 && (g.filter || '') === (f.filter || '')) return true;
  return false;
}
{
  const base = castSpell;
  castSpell = (world, a, ...r) => { const n = world && world.fx ? world.fx.length : 0, out = base(world, a, ...r); if (world && world.fx && clSide(world, a)) clTag(world, n); return out; };
}
{
  const base = xfHit;
  xfHit = (world, att, ...r) => { const n = world && world.fx ? world.fx.length : 0, out = base(world, att, ...r); if (world && world.fx && clSide(world, att)) clTag(world, n); return out; };
}
{
  const base = updateEntities;
  updateEntities = (world, dt) => {
    const r = base(world, dt), P = world.particles, max = clFast() ? CLIGHT.sparksFast : CLIGHT.sparks;
    if (P && P.length > max) { CLIGHT.cut.sparks += P.length - max; P.splice(0, P.length - max); }
    const L = world.fx; if (!L || !L.length) return r;
    // (2026-12-27, lag report DKM6AZ: fxlimit.js now marks all your side shows, so the big pictures and the little sparks share the
    // room: a full screen leaves out or ends the little ones first, never a card's own big moment)
    const cap = typeof QL !== 'undefined' && QL.lv >= 3 ? CLIGHT.fxLow : clFast() ? CLIGHT.fxFast : CLIGHT.fx; let on = 0, cut = false;
    for (const f of L) if (CLIGHT.shown.has(f)) on++;
    for (const f of L) {
      if (f.t < 0 || CLIGHT.shown.has(f) || !CLIGHT.mine.has(f)) continue;
      const twin = clTwin(L, f);
      if (!twin && on >= cap && !clSmall(f)) { const old = L.find(g => CLIGHT.shown.has(g) && g.dur > 0 && clSmall(g)); if (old) { old.dur = -1; on--; cut = true; CLIGHT.cut.over++; } }
      if (twin || on >= (clSmall(f) ? cap : cap + CLIGHT.room)) { f.dur = -1; cut = true; CLIGHT.cut[twin ? 'twins' : 'over']++; } else { CLIGHT.shown.add(f); on++; }
    }
    if (cut) compactIn(L, f => f.t < f.dur);
    return r;
  };
}
