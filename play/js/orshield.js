'use strict';
// THE BEHEMOTH'S SHIELD, AND ITS SECOND HALF (2026-12-23, the user: "boss health takes up alot of the screen and should also add his
// shiled below health and make it regen his shild when below 50% x2 the effect of base debuff"; then "BUILD IT: debuffs x2").
//   SHIELD       every fight starts with one (it used to be luck: a random Barrier passive, now taken off it), ORSH.size of its
//                health. It takes hits first (combat.js a.shield). It shows under the health on the raid's bar (onlineraid.js orHud).
//   BELOW HALF   from the first time its health is at half: a broken shield grows back in ORSH.back ms, filling dimly on the bar,
//                then stands again whole. And the debuffs its blows leave are doubled: burn and poison hurt twice as much, the
//                timed ones (freeze, shock, crack, slow) last twice as long. The scream's silence stays 10 s.
// A fight carried on by a new host starts with the shield down.
const ORSH = { size: 0.015, back: 25000, x: 2, col: '#bff4ff' };
const orHalf = b => !!b && (b.orOwe || 0) >= 1;   // (orscream.js: the marks passed; it stays so though the boss heals a little)
function orshTick(w, b, dt) {
  if (!b.orSh) {
    if (b.passives) delete b.passives.barrier;
    b.orSh = { max: Math.max(1, Math.round(b.maxHp * ORSH.size)), grow: 0, up: b.hp >= b.maxHp };
    b.shield = b.orSh.up ? b.orSh.max : 0;
  }
  const H = b.orSh, y = b.y - (b.h || 26) * (b.scale || 1) - 8;
  if (H.up) { if (!(b.shield > 0)) { H.up = false; H.grow = 0; b.shield = 0; floatText(w, b.x, y, 'SHIELD BROKEN', ORSH.col, 9); } return; }
  if (b.shield > 0) { H.up = true; return; }   // (a shield from somewhere else)
  if (!orHalf(b)) return;
  H.grow += dt;
  if (H.grow >= ORSH.back) { H.up = true; H.grow = 0; b.shield = H.max; floatText(w, b.x, y, 'SHIELD UP', ORSH.col, 9); w.rings.push({ x: b.x, y: b.y, r: 34, t: 0, col: ORSH.col }); }
}
// what the bar shows, on every screen: [shield, its most, how far it has grown back 0-1, below half]
const orshView = b => (b && b.orSh ? [Math.max(0, Math.round(b.shield || 0)), Math.max(b.orSh.max, Math.round(b.shield || 0)), b.orSh.up ? 0 : Math.round(b.orSh.grow / ORSH.back * 100) / 100, orHalf(b) ? 1 : 0] : null);
{
  const ua = updateActor;
  updateActor = function (world, a, dt) { if (a.oraidBoss && !a.dead && !a.dying && a.hp > 0.5) orshTick(world, a, dt); return ua.apply(this, arguments); };
}
// its blows below half: whatever they add to a debuff, they add twice (outside debuffs.js's own doubling and stacking)
{
  const dd = dealDamage;
  dealDamage = function (world, att, def, opts) {
    const on = att && att.oraidBoss && orHalf(att) && def && def.kind === 'player' && def.status && !(opts && opts.reflected);
    if (!on) return dd.apply(this, arguments);
    const was = DB_OLD_KEYS.map(k => { const v = def.status[k]; return { v, t: dbLeft(v), dps: v && v.dps, x2: v && v.orX2 }; });
    const r = dd.apply(this, arguments);
    if (def.status) DB_OLD_KEYS.forEach((k, i) => {
      const v = def.status[k], W = was[i], t = dbLeft(v); if (!(t > 0) || (v === W.v && t === W.t)) return;
      if (v && typeof v === 'object') { if (!(W.x2 && v.dps === W.dps)) v.dps = (v.dps || 0) * ORSH.x; v.orX2 = 1; return; }   // (the stronger tick already doubled: not again)
      const add = t > W.t ? t - W.t : t, one = DB_OLD[k] * (dbOnHero(def) ? DB_HERO_X : 1);
      def.status[k] = Math.min(Math.max(one, add) * ORSH.x * DBX.cap, t + add * (ORSH.x - 1));
    });
    return r;
  };
}
