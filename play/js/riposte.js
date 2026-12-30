'use strict';
// RIPOSTE: a perfect parry (combat.js) or a perfect dodge (guard.js) opens the counter window; press attack in it and,
// instead of a plain swing (or a Shield Bash while still guarding), your class answers with its own riposte:
//   melee     a lunging cleave that launches whatever it hits        fist      a four-blow flurry, the last one lifting
//   archer    three piercing arrows fanned out at point blank        mage      a blink back that leaves a blast where you stood
//   summoner  a shockwave all round you, flinging foes away
// All in your Layer's colour, called out on screen as PAYBACK! (the user's name for it). One per window.
const RIPOSTE = {
  melee: { mul: 2.2, r: 26, reach: 20, lunge: 18, launch: 220 }, fist: { mul: 0.75, n: 4, gap: 70, r: 20, reach: 14 },
  archer: { mul: 1.4, n: 3, fan: 0.2, speed: 360 }, mage: { mul: 2.0, r: 40, blink: 30 }, summoner: { mul: 1.8, r: 36, push: 180 },
};
function riposte(world, a) {
  a.counterT = 0;   // (the window is spent: the counter bonus, guard.js, does not stack on it)
  const st = RIPOSTE[a.style] ? a.style : 'melee', R = RIPOSTE[st], [dx, dy] = DV[a.dir], L = heroLayer(a) || LAYER_ELS.holy, base = a.atk;
  floatText(world, a.x, a.y - 54, 'PAYBACK!', L.mote, 10);
  world.hitStop = Math.max(world.hitStop || 0, 60); world.shake = Math.max(world.shake || 0, 1.5);   // (a small bump: a calm game)
  if (st === 'melee') {
    moveBy(world, a, dx * R.lunge, dy * R.lunge);
    strike(world, a, a.x + dx * R.reach, a.y + dy * R.reach, R.r, 0, { base: base * R.mul, melee: true, launch: R.launch, pop: 170, push: 80 });
    world.rings.push({ x: a.x + dx * R.reach, y: a.y - 10, r: R.r, t: 0, col: L.bloom });
    fightSfx(world, a, 'swing', true);
  } else if (st === 'fist') {
    for (let i = 0; i < R.n; i++) {
      const last = i === R.n - 1;
      world.timers.push({ t: i * R.gap, fn: () => { if (a.dead) return; const [ex, ey] = DV[a.dir];
        strike(world, a, a.x + ex * R.reach, a.y + ey * R.reach, R.r, 0, { base: base * R.mul * (last ? 1.6 : 1), melee: true, fist: true, launch: last ? 240 : 0, pop: last ? 180 : 90, push: last ? 60 : 10 });
        world.rings.push({ x: a.x + ex * R.reach, y: a.y - 12, r: 10 + i * 3, t: 0, col: last ? '#ffffff' : L.bloom }); fightSfx(world, a, 'swing', last); } });
    }
  } else if (st === 'archer') {
    const ang = Math.atan2(dy, dx);
    for (let i = 0; i < R.n; i++) {
      const g = ang + (i - (R.n - 1) / 2) * R.fan;
      world.projs.push({ owner: a, team: a.team, x: a.x + Math.cos(g) * 10, y: a.y, z: 14, vx: Math.cos(g) * R.speed, vy: Math.sin(g) * R.speed,
        life: 520, r: 9, opts: { base: base * R.mul, pop: 120, push: 50 }, hit: new Set(), sp: null, el: null, t: 0, pierce: true, arrow: true });
    }
    fightSfx(world, a, 'bow', true);
  } else if (st === 'mage') {
    const x0 = a.x, y0 = a.y; moveBy(world, a, -dx * R.blink, -dy * R.blink);
    strike(world, a, x0, y0, R.r, 0, { base: base * R.mul, spell: true, el: L.dmg, launch: 180, pop: 150, push: 90 });
    world.rings.push({ x: x0, y: y0, r: R.r, t: 0, col: L.bloom }, { x: x0, y: y0, r: R.r * 0.5, t: -60, col: '#ffffff' });
    for (let i = 0; i < 6; i++) a.trail && a.trail.push({ x: x0 + (a.x - x0) * i / 6, y: y0 + (a.y - y0) * i / 6, t: 0 });
    fightSfx(world, a, 'cast', true);
  } else {   // summoner
    strike(world, a, a.x, a.y, R.r, 0, { base: base * R.mul, spell: true, el: L.dmg, push: R.push, pop: 120 });
    world.rings.push({ x: a.x, y: a.y - 8, r: R.r, t: 0, col: L.bloom }, { x: a.x, y: a.y - 8, r: R.r * 1.4, t: -80, col: L.inner });
    fightSfx(world, a, 'burst');
  }
  if (window.GAME && GAME.world === world && a.netGid && typeof netStatTo === 'function') netStatTo(GAME, a.netGid, 'ripostes');   // (a co-op friend's Payback counts on their save)
  if (window.GAME && GAME.world === world && a === world.player) { const pr = GAME.profile; pr.stats = pr.stats || {}; pr.stats.ripostes = (pr.stats.ripostes || 0) + 1; if (typeof cuePlay === 'function') cuePlay([659, 784]); }   // (a soft two-note music-box chime under the hit, cues.js)
}
// the attack press in the window (combat.js playerFree), and while still guarding in place of the Shield Bash (guard.js)
{
  const pf = playerFree;
  playerFree = (world, a, dt, input) => {
    if (input && input.atk && a.counterT > 0 && a.kind === 'player') { riposte(world, a); return; }
    return pf(world, a, dt, input);
  };
  const gb = guardBash;
  guardBash = (world, a) => (a.counterT > 0 ? (riposte(world, a), true) : gb(world, a));
}
// a perfect parry opens the window too (as a perfect dodge does: guard.js)
{
  const dd = dealDamage;
  dealDamage = (world, att, def, opts) => {
    const parry = att && def && att !== def && def.kind === 'player' && def.state === 'block' && def.blockT < guardPerfect(def) && opts && !opts.reflected;
    const r = dd(world, att, def, opts);
    if (parry && !def.dead) def.counterT = Math.max(def.counterT || 0, GDODGE.counter);
    return r;
  };
}
// PAYBACK! on screen (2026-12-30, the user: "make evey font thats like te payback into the same font as the numbers"): the word in the damage numbers'
// pixels and fire colours. It drops in like a number, stands still and fades with a few sparks in the Layer's colour; no smooth 3D letters, ring or
// tilt any more. The float is still made (so a co-op friend's game, which rebuilds relayed floats through floatText, draws it too: world.js skips it).
const PAYBACK_FX = { ms: 1100, out: 260, fall: 15, fallMs: 130, dip: 2.4, dipMs: 170, col: '#ff6102' };
{
  const ft = floatText;
  floatText = (world, x, y, str, col, size) => {
    if (str === 'PAYBACK!') (world.paybacks = world.paybacks || []).push({ x, y, t0: performance.now(), col: col || '#ffd27a' });
    return ft(world, x, y, str, col, size);
  };
}
// (called by world.js right after the numbers, in the world's own space, so it is always exactly their size, on a softened world too)
function drawPaybacks(w, now) {
  const F = PAYBACK_FX; if (!w.paybacks || !w.paybacks.length || !w.cam) return;
  const Z = w.zoom || ZOOM, T = ctx.getTransform(), n = Math.max(1, Math.round(T.a)), s = Math.max(1, Math.round(T.a * 0.6));
  w.paybacks = w.paybacks.filter(P => now - P.t0 < F.ms);
  for (const P of w.paybacks) {
    // (lag report AUWS5D, 2026-12-26: a counter made after this frame's clock was read is a hair in the future: its rings came out
    // smaller than nothing, and the rest of that frame was lost)
    const t = Math.max(0, now - P.t0), out = Math.max(0, (t - (F.ms - F.out)) / F.out), calm = typeof SET !== 'undefined' && SET.motion;
    const dy = calm ? 0 : t < F.fallMs ? -F.fall * (1 - (t / F.fallMs) ** 2) : t < F.fallMs + F.dipMs ? F.dip * Math.sin((t - F.fallMs) / F.dipMs * Math.PI) : 0;
    const x = P.x, y = Math.max(w.cam.y + 40 / Z, P.y - 8) + dy, im = dmgPic('PAYBACK!', dmgPaint(F.col), true, false);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = (1 - out) * Math.min(1, t / 60);
    if (out > 0) for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#ffd23f' : P.col; ctx.fillRect(Math.round(T.a * (x + (i / 7 - 0.5) * 56) + T.e), Math.round(T.d * (y - 4 - out * (14 + (i % 3) * 8)) + T.f), s, s); }   // (a few small sparks drifting up as it fades)
    dmgPut(T, im, x, y, n); ctx.restore();
  }
}
