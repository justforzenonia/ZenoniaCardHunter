'use strict';
// THE EXTRA EFFECTS IN PLAY (2026-11-26, the user chose them: "hits and crits" and "statuses and drops"). Small, calm effects
// from the free CC0 packs (tools/build_extra_fx.py -> assets/extra_fx.png, xf_*):
//   HITS      your melee hits leave a small hit spark, a crit a bigger one (combat.js dealDamage calls xfHit)
//   STATUSES  a foe set burning, poisoned, frozen, shocked or cracked gets a little burst of that element, once as it starts
//   DROPS     a rare drop (a card or gear of rank SS or more, or a relic) twinkles as it lands and now and then while it waits
const XF = { hitK: 0.6, critK: 0.9, rareTier: 7, twinkleMs: 2600,
  status: { fire: ['xf_hit_fire', 0.9], poison: ['xf_boom_toxic', 0.5], ice: ['xf_magic_ice', 0.6], lightning: ['xf_gv_spark', 0.5], earth: ['xf_hit_big', 0.6] } };
const xfPush = (w, key, x, y, k) => { const f = typeof vfxAt === 'function' && vfxAt(key, x, y, k); if (f && w && w.fx) w.fx.push(f); };
function xfHit(world, att, x, y, crit) {
  if (!att || att.kind !== 'player') return;
  xfPush(world, crit ? 'xf_hit_big' : 'xf_hit', x, y + 6, crit ? XF.critK : XF.hitK);
}
// statuses: the element's burst, only when the status starts (not every time it is topped up)
{ const base = applyStatus; applyStatus = (def, el, b, att) => {
  const s = def && def.status, was = s && (el === 'fire' ? !!s.burn : el === 'poison' ? !!s.poison : el === 'ice' ? s.freeze > 0 : el === 'lightning' ? s.shock > 0 : el === 'earth' ? s.crack > 0 : true);
  const r = base(def, el, b, att);
  const X = XF.status[el], w = window.GAME && GAME.world;
  if (!was && X && w && def && !def.dead) xfPush(w, X[0], def.x, def.y - 14 - (def.z || 0), X[1]);
  return r;
}; }
// rare drops: a twinkle as one lands, then every couple of seconds while it lies there
const xfRare = d => d && ((d.kind === 'card' || d.kind === 'gear') && d.item && (d.item.tier || 0) >= XF.rareTier || d.kind === 'relic' || (d.item && d.item.hl));
{ const base = stepWorld; stepWorld = (w, dt, inputFor) => {
  const r = base(w, dt, inputFor);
  if (w && w.drops) for (const d of w.drops) {
    if (!xfRare(d)) continue;
    if (d.xfT == null) { d.xfT = XF.twinkleMs; xfPush(w, 'xf_stars', d.x, d.y - 10, 0.6); }
    else if ((d.xfT -= dt) <= 0) { d.xfT = XF.twinkleMs; xfPush(w, 'xf_twinkle', d.x + rand(-6, 6), d.y - 12 + rand(-4, 4), 1); }
  }
  return r;
}; }
