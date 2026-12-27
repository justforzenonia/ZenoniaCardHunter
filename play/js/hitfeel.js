// A HIT YOU FEEL (2026-12-26, the user picked all of it from _mockups/damage_feel/damage_mockup.html, "BUILD IT, all"):
//   1 the number pops in over the foe's head (dmgfont.js), 2 the foe jolts back, squashes and kicks up dust, 3 a crisp cut across it
//   (effects.js drawSlash), 4 the health it lost breaks off its bar and drops away (world.js drawNameplate), 5 the finishing blow sends it
//   flying, with a puff where it lands, 6 a soft low thump under the hit sound (sfx.js). Critical hits are yellow; a double critical is fire-coloured and says DAMAGE (combat.js DCRIT).
// The jolt is only drawn: the foe itself stays where the fight needs it, so combos reach as before. MOTION reduced: no jolt, no falling health.
const HITF = {
  jolt: 4, heavy: 2, back: 200,     // (px away from the blow; a boss or heavy foe; ms until it is back)
  squash: 0.16, squashMs: 150,
  dust: 4, dustGap: 140, busy: 160, // (puffs a hit; ms between them for one foe; none with this many sparks about)
  fly: 105, flyZ: 185, puff: 9,     // (a small foe's last flight: speed along the ground, speed up; puffs where it lands)
  hold: 130, fall: 430, bits: 4,    // (the health that breaks off: white for hold ms, then it falls for fall ms; at most this many pieces a bar)
  headTall: 62,                     // (a foe taller than this keeps its numbers on its body: over its head they could leave the screen)
};
const hitStill = () => typeof SET !== 'undefined' && !!SET.motion;
const hitSmall = a => a.kind === 'monster' && !a.boss && !a.miniBoss && !a.heavy && !a.ally && !a.pet;
// where a hit's number starts: over the head and the bar of a foe that isn't tall, else the middle of its body as before
function hitNumY(def) {
  const h = (def.h || 26) * (def.scale || 1);
  return def.kind === 'monster' && !def.ally && !def.pet && !def.dummy && h <= HITF.headTall ? def.y - (def.z || 0) - h - (def.boss ? 43 : 33) : def.y - h * 0.55 - (def.z || 0);
}
function hitJolt(def, dx, dy) { const n = Math.hypot(dx, dy) || 1; def.jolt = { t0: performance.now(), x: dx / n, y: dy / n }; }
// called once for every blow that lands (combat.js dealDamage), after the foe has reacted
function hitFeel(world, att, def, opts) {
  if (def.kind !== 'monster' || def.ally || def.pet || def.dummy || !critHero(att)) return;
  const dx = def.x - att.x || 1, dy = def.y - att.y, now = performance.now(); hitJolt(def, dx, dy);
  if (def.hp <= 0) { if (hitSmall(def) && def.state === 'air') { const n = Math.hypot(dx, dy) || 1; def.vx = dx / n * HITF.fly; def.vy = dy / n * HITF.fly * 0.7; def.vz = Math.max(def.vz, HITF.flyZ); def.flung = true; } return; }
  if (opts.echo || def.z > 2 || now - (def.dustAt || -1e9) < HITF.dustGap || world.particles.length > HITF.busy) return;
  def.dustAt = now; const side = dx > 0 ? 1 : -1;
  for (let i = 0; i < HITF.dust; i++) world.particles.push({ x: def.x + rand(-6, 6), y: def.y + rand(-1, 1), vx: side * rand(4, 26), vy: rand(-14, -4), t: 0, life: rand(260, 420), col: '#d8c8a8', size: rand(1.4, 2.4), puff: true });
}
// the puff where a flung foe lands (combat.js kill)
function hitLand(world, a) {
  if (!a.flung || world.particles.length > HITF.busy) return; a.flung = false;
  for (let i = 0; i < HITF.puff; i++) { const an = i / HITF.puff * Math.PI * 2; world.particles.push({ x: a.x + Math.cos(an) * 4, y: a.y - 4 + Math.sin(an) * 2, vx: Math.cos(an) * 38, vy: Math.sin(an) * 18 - 8, t: 0, life: rand(320, 480), col: '#efe4cc', size: rand(1.8, 2.8), puff: true }); }
}
// drawing: the jolt and the squash, on top of the shudder (world.js drawActor)
function hitJoltDraw(a, now) {
  const J = a.jolt, e = now - J.t0; if (e >= HITF.back || hitStill()) { a.jolt = null; return; }
  const k = e < 40 ? e / 40 : 1 - (e - 40) / (HITF.back - 40), d = (hitSmall(a) ? HITF.jolt : HITF.heavy) * k * k; ctx.translate(J.x * d, J.y * d * 0.6);
  if (e < HITF.squashMs && hitSmall(a)) { const q = Math.sin(e / HITF.squashMs * Math.PI) * (1 - e / HITF.squashMs * 0.5) * HITF.squash; ctx.translate(a.x, a.y); ctx.scale(1 - q, 1 + q * 0.7); ctx.translate(-a.x, -a.y); }
}
// the health a blow took: a piece of the bar from `lo` to `hi` (0..1). Blows close together widen the piece that hasn't fallen yet
function hitBit(a, lo, hi, now) {
  const L = a.hpBits = a.hpBits || [], B = L[L.length - 1];
  if (B && now - B.t0 < HITF.hold) { B.lo = Math.min(B.lo, lo); return; }
  L.push({ lo, hi, t0: now }); if (L.length > HITF.bits) L.shift();
}
function hitBitsDraw(a, x, y, w, h, now) {
  const L = a.hpBits; if (!L || !L.length) return;
  const still = hitStill(), al = ctx.globalAlpha;
  for (const b of L) {
    const x0 = Math.round(w * b.lo), n = Math.round(w * b.hi) - x0, t = now - b.t0 - HITF.hold; if (n < 1) continue;
    if (t >= HITF.fall) continue;
    ctx.globalAlpha = al * (t > 0 ? 1 - t / HITF.fall : 1); ctx.fillStyle = t < 50 ? '#ffffff' : PIXBAR.trail;
    ctx.fillRect(x + x0, y + (t > 0 && !still ? Math.round(t * t * 0.00009) : 0), n, h);
  }
  ctx.globalAlpha = al; a.hpBits = L.filter(b => now - b.t0 < HITF.hold + HITF.fall);
}
