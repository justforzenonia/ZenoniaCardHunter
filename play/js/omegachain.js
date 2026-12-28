'use strict';
// OMEGAKINGX'S LEVEL CARD AND HIS SPEED (2026-12-28, the user: "omegaking x has the level card chain equiped and attack speed will always
// be x2 then the player it invaes stats").
//   CHAIN   The Unbroken Chain is in his level slot: two ground blows, the launcher, air blows, the slam (invcards.js). The card's level
//           follows the hunter's (1 at level 1, 5 from level 60), as his skill does (omegabrain.js). He doesn't finish every string.
//   SPEED   he lands two swings in the time the hunter he came for needs for one, whatever their class, gear, buffs or Ascension give
//           them at that moment (their Frenzy counts, so his is always twice it). A hunter who is frozen doesn't slow him; being frozen himself does.
// Both in his invasions and in ranked. A friend's screen is told his speed (net.js am, from a.animMul).
const OMC = { x: 2, full: [0.4, 0.9], open: 0.75, reach: 60 };   // (full: how often a string goes all the way to the slam, at skill 0 and 1; open: how often he goes for the launcher)
const omcHost = () => !(window.GAME && GAME.net && GAME.net.role === 'guest');
const omcState = a => { const G = window.GAME; if (!G || !a || !a.omg) return null; if (G.omg && G.omg.id === a.omg) return G.omg; const O = typeof omrOf === 'function' && G.arena ? omrOf(G) : null; return O && O.id === a.omg ? O : null; };
// the hunter whose numbers he has
function omcHunter(a) { const G = window.GAME, O = omcState(a); if (!O) return null; return O === G.omg ? omgActor(G, O.world || G.world, O.who) : G.world && G.world.player; }
const omcCard = a => { const O = omcState(a); return O ? Math.round(1 + 4 * omkSkill(O.lv)) : 0; };
{
  const lv = ivChainLv, tick = ivChainTick;
  ivChainLv = a => (a && a.omg ? (omcHost() && omcCard(a) ? lvEff(omcCard(a)) : 0) : lv(a));
  ivChainTick = (w, dt) => { tick(w, dt); if (!omcHost()) return; for (const a of w.actors) if (a.omg && omcState(a)) tick({ player: a, particles: w.particles }, dt); };
}
// how fast his swing `name` runs: its own pictures fitted to half the hunter's time
function omcSpeed(a, name) {
  const p = omcHunter(a); if (!p) return 0; const now = performance.now(), M = a.omcM || (a.omcM = {}), c = M[name]; if (c && now - c.at < 120 && now >= c.at) return c.v;
  const me = Object.assign(Object.create(p), { state: 'attack', running: false, status: {} }), len = seqDur(animSeq(me, name), animSpeed(me)), own = seqDur(animSeq(a, name), 1);
  const v = len > 0 && own > 0 ? OMC.x * own / len : 0; M[name] = { at: now, v }; return v;
}
{
  const base = animSpeed;
  animSpeed = a => {
    if (!a.omg || a.state !== 'attack' && omcHost()) return base(a);
    if (!omcHost()) return a.animMul > 1 && /^atk/.test(a.anim) ? CLASSES[a.cls].anim * a.animMul : base(a);
    const v = /^atk/.test(a.anim) ? omcSpeed(a, a.anim) : 0; if (!v) return base(a);
    a.animMul = v / CLASSES[a.cls].anim; return v * (a.status.freeze ? 0.6 : 1);
  };
  const step = stepWorld;
  stepWorld = (w, ...r) => { const q = step(w, ...r); if (omcHost()) for (const a of w.actors) if (a.omg && a.state !== 'attack' && a.animMul !== 1) a.animMul = 1; return q; };
}
// his brain in the middle of the string (omegabrain.js, part 5): how many air blows this time, judged once as he leaps
function omcPress(a, B, dm) {
  if (!a.ivUp) { B.airTo = null; return null; }
  if (B.airTo == null) { const H = IVCH.air(ivChainLv(a)); B.airTo = Math.random() < omkMix(OMC.full, B.s) ? H + 1 : Math.floor(rand(1, H)); }
  return a.ivN - 3 < B.airTo && dm < OMC.reach;
}
