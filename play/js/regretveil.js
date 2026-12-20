'use strict';
// HOOD'S VEIL (2026-12-19, BUILD IT): Regret's own skill card (the hooded swordsman, class 'Regret' in defs.js).
//   cast      for VEIL.ms he fades to VEIL.alpha with a few dark specks drifting off his cloak (calm: no flash, no shake)
//   unseen    monsters lose sight of him: nearestEnemy skips him, so chasers stop and wander and new ones don't notice him;
//             bosses / Guardians / dojo masters only for the first VEIL.bossMs. Pets and allies still see him.
//   out       his first hit out of the veil always crits ("CRIT!"), then the veil is gone. Swinging, casting another skill or
//             being hit ends the veil; the crit waits VEIL.critMs for that swing to land.
// A new Regret starts with the card on Q (newProfile below); a Regret without it gets it when his stats are next made.
// Its art is Zenonia 2's hooded Regret (the townsfolk bank z082, the same as the Nightshade card).
const VEIL = { sp: 'rgveil', ms: 4000, bossMs: 2000, alpha: 0.45, critMs: 700, mp: 20, cd: 14000 };
SPECIES[VEIL.sp] = { name: "Hood's Veil", npc: 'z082', own: 'Regret', sig: 'crit', trait: 'You Did Not See',
  spell: { n: "Hood's Veil", a: 'nova', el: 'dark', fx: FX.VORTEX, icon: 31, sx: 'veil', mp: VEIL.mp, cd: VEIL.cd, always: true,
    d: '4 s: foes lose sight of you. Your first hit out of the veil always crits.', short: "Hood's Veil: 4 s unseen, then a sure crit." } };
const isRegret = a => !!(a && CLASSES[a.cls] && CLASSES[a.cls].name === 'Regret');

function veilEnd(a, keepCrit) {
  if (!(a.veilT > 0)) return;
  a.veilT = 0; if (a.veilAlpha) { a.alpha = a.veilAlpha.was; a.veilAlpha = null; }
  if (keepCrit) a.veilCritT = VEIL.critMs; else a.veilCritT = 0;
}
// a veiled hero is unseen by this monster (bosses lose him only for the first bossMs)
const veiledFrom = (o, m) => o.veilT > 0 && (!(m.boss || m.miniBoss || m.guardian != null || m.alphaKey) || o.veilAge < VEIL.bossMs);

// the skill itself (combat.js castSpell runs a card's own code through chefSkill)
const _veilChefSkill = chefSkill;
chefSkill = function (world, a, sp, base, opts, tp) {
  if (sp.sx !== 'veil') return _veilChefSkill.apply(this, arguments);
  a.castLen = 360; a.veilT = VEIL.ms; a.veilAge = 0; a.veilCritT = 0;
  if (!a.veilAlpha) { a.veilAlpha = { was: a.alpha }; }
  a.alpha = VEIL.alpha;
  for (let i = 0; i < 10; i++) world.particles.push({ x: a.x + rand(-8, 8), y: a.y - rand(6, 26), vx: rand(-14, 14), vy: rand(-22, -6), t: 0, life: rand(500, 900), col: i % 2 ? '#1a1428' : '#463c64', size: rand(1.2, 2.2), drag: 0.95 });
  return true;
};

// monsters looking for a foe skip a veiled hero
const _veilNearest = nearestEnemy;
nearestEnemy = function (world, a, maxD = 999) {
  if (!a || a.kind === 'player' || a.ally) return _veilNearest(world, a, maxD);
  let best = null, bd = maxD;
  for (const o of enemiesOf(world, a)) { if (veiledFrom(o, a)) continue; const d = dist(a, o); if (d < bd) { bd = d; best = o; } }
  return best;
};

// the sure crit out of the veil; a veiled hero who is hit comes out of it
const _veilDeal = dealDamage;
dealDamage = function (world, att, def, opts) {
  if (def && def.veilT > 0) veilEnd(def, false);
  if (att && (att.veilCritT > 0 || att.veilT > 0) && def && def.kind === 'monster' && !def.ally) {
    if (att.veilT > 0) veilEnd(att, true);
    const r = _veilDeal.call(this, world, att, def, Object.assign({}, opts, { critBonus: ((opts && opts.critBonus) || 0) + 1000 }));
    if (r) { att.veilCritT = 0; floatText(world, def.x, def.y - (def.h || 26) * (def.scale || 1) - 14, 'CRIT!', '#ff9a5a', 9); }
    return r;
  }
  return _veilDeal.apply(this, arguments);
};

// each frame: time runs out, a swing or another skill ends it, the specks drift
const _veilUpdate = updateActor;
updateActor = function (world, a, dt, input) {
  const r = _veilUpdate.apply(this, arguments);
  if (a.veilCritT > 0) a.veilCritT -= dt;
  if (a.veilT > 0) {
    a.veilT -= dt; a.veilAge += dt;
    if (a.veilAge > 400 && (/^atk/.test(a.anim || '') || (a.state === 'cast' && a.veilAge > 500))) veilEnd(a, true);
    else if (a.veilT <= 0) { a.veilT = 1; veilEnd(a, false); }
    else {
      a.alpha = VEIL.alpha;
      if (Math.random() < dt / 260) world.particles.push({ x: a.x + rand(-7, 7), y: a.y - rand(4, 24), vx: rand(-8, 8), vy: rand(-16, -6), t: 0, life: rand(500, 800), col: Math.random() < 0.5 ? '#1a1428' : '#463c64', size: rand(1, 1.8), drag: 0.96 });
    }
  }
  return r;
};

// a new Regret starts with the card on Q (the first starter card stays in his deck)
const _veilNewProfile = newProfile;
newProfile = function (cls) {
  const pr = _veilNewProfile.apply(this, arguments);
  if (CLASSES[cls] && CLASSES[cls].name === 'Regret') veilGive(pr);
  return pr;
};
function veilGive(pr) {
  if (!pr || (pr.cards || []).some(c => c.sp === VEIL.sp)) return;
  const c = makeCard(VEIL.sp, 1); pr.cards.push(c); (pr.deck = pr.deck || []).push(c.uid);
  pr.spells = pr.spells || [null, null, null]; pr.spells[0] = c.uid;
}
// a Regret without the card (made before it existed, or it was sold or fused away) gets it back the next time his stats are made
const _veilStats = profileStats;
profileStats = function (pr) {
  if (pr && pr.cards && CLASSES[pr.cls] && CLASSES[pr.cls].name === 'Regret') veilGive(pr);
  return _veilStats.apply(this, arguments);
};
