'use strict';
// OMEGAKINGX IN THE RANKED ARENA (2026-12-25, the user: "OmegakingX can also show up in ranked fights, every 2 to 3 fights he shows up game
// isnt over until he loses even if you beat the opponent").
//   WHEN      every 2nd or 3rd ranked fight (pvp.omgN counts down), a few seconds into round 1 or 2; at once if the rival falls first.
//             The Crown Seal keeps him away here too.
//   HOW       the same arrival as in the world (martialgod.js): the omen, the fall, three waves of pressure, Layer Ki, the Ki Bomb drawn in.
//             He is on nobody's side (a team of his own): all three can hit each other, and he and the rival choose whom they go for.
//   ROUNDS    a round is only yours when the rival AND he are down. He keeps his wounds into the next round and powers up again there,
//             until he has fallen once: then he is gone for this match. If you fall, the round is lost, as always.
//   NO STANDOFF  ranked blows land for 5%, so his wounds stay open, he has no Barrier that comes back, and after OMR.calm of a round his
//             blows and the ones he takes grow heavier together (omrHeavy)
//   REWARD    as in the world (omgPaid): 100 summon coins, 10 R coins, his card the first time, a win toward the seal.
// The state is game.arena.omr, kept apart from game.omg (the world's visit).
const OMR = { gap: [2, 3], at: [6000, 12000], swap: [4500, 8000], me: 0.6, team: 2, over: 5200, calm: 60000, step: 30000, more: 0.5, most: 6 };
const omrOf = game => (game && game.arena && game.arena.ranked && game.arena.omr) || null;
const omrBody = (O, w) => (O && w ? w.actors.find(a => a.omg === O.id && !a.remove) || null : null);
// is he part of this match, and not beaten yet?
const omrStands = O => !!O && O.due && O.phase !== 'over';
// one number per match: is this the fight he comes to?
function omrBegin(game) {
  const A = game.arena, P = pvpOf(game.profile), O = A.omr = { id: 'omr' + Date.now(), phase: 'wait', t: 0, hit: {}, due: false };
  Object.defineProperty(O, 'world', { enumerable: false, writable: true, value: null });
  if (P.omgN == null) P.omgN = randi(OMR.gap[0], OMR.gap[1]);
  P.omgN = Math.max(0, P.omgN - 1); O.due = P.omgN === 0 && !omgSealed(game.profile);
  O.round = randi(1, 2); O.at = rand(OMR.at[0], OMR.at[1]); return O;
}
// he drops in: a new body in this round's world (the first time from the sky, later at his spot, with the wounds he had)
function omrEnter(game, w, O, again) {
  const p = w.player, pr = game.profile, at = omgSpot(w, p, 74), P = O.P || (O.P = omgProfile(pr)), a = makePlayerActor(P, 1, at.x, at.y);
  omgMirror(a, pr, p); a.passives.barrier = 0; a.shield = 0; O.lv = pr.lv || 1; if (O.hp > 0) a.hp = Math.min(a.maxHp, O.hp);
  Object.assign(a, { omg: O.id, team: OMR.team, coop2: true, pvp: 2, marker: OMG.col, label: OMG.name, z: again ? 0 : OMG.fallZ, vz: 0, invuln: 1e9, dir: 2, layerCd: 1e9, chiLv: 1, kiPower: OMG.kiPower, driving: null });
  O.world = w; O.land = { x: at.x, y: at.y }; O.brain = O.flow = O.foe = O.bombFx = null; O.rings = []; w.actors.push(a);
  if (again) { O.phase = 'fight'; O.wave = 3; omgAgain(O, a); w.rings.push({ x: at.x, y: at.y, r: 24, t: 0, col: OMG.col }); return a; }
  O.phase = 'fall'; O.t = 0; pvpOf(pr).omgN = randi(OMR.gap[0], OMR.gap[1]); game.save();
  if (typeof invSound === 'function') invSound('arrive');
  game.toast(`${OMG.short} joins the match: it isn't over until he falls`, OMG.col); omgSay(O, 'So this is where you were. Show me how far you have come.');
  return a;
}
// no duel flags here: in the arena a fighter really falls
const omrFree = w => { for (const h of w.actors) if (h.kind === 'player' && h.duelId) { h.duelLive = false; h.duelId = null; } };
// one frame of him while a round is being fought
function omrStep(game, w, A, dt) {
  const O = A.omr || omrBegin(game), p = w.player, rival = w.p2; dt = Math.min(dt, 60);
  if (O.say) O.say.t += dt;
  if (!O.due) return;
  let a = omrBody(O, w);
  if (O.phase === 'over') { O.t += dt; if (a) { a.alpha = clamp(1 - (O.t - 1400) / 1400, 0, 1); a.vx = a.vy = 0; if (O.t > 2900) w.actors = w.actors.filter(x => x !== a); } return; }
  if (p.dead) return;
  if (O.phase === 'wait') {
    if (A.round < O.round) { if (!rival.dead) return; if (A.wins[0] < 1) return; }
    if (!(A.banner && A.banner.str.startsWith('Round'))) O.t += dt;
    if (O.t < O.at && !rival.dead) return;
    O.phase = 'omen'; O.t = 0; if (typeof invSound === 'function') invSound('drone'); game.toast('The air grows heavy. Someone is coming for you', OMG.col); return;
  }
  if (O.phase === 'omen') { if ((O.t += dt) >= OMG.omen) omrEnter(game, w, O, false); return; }
  // (a new round: the court is built anew, and he comes back to it)
  if (O.world !== w || !a) { if (A.banner && A.banner.str.startsWith('Round')) return; a = omrEnter(game, w, O, true); }
  if (a.dead || a.hp <= 0) { omrFell(game, w, O, a); return; }
  // (his wounds stay: ranked blows land for so little that his own healing would outrun them, and the match could never end)
  a.hp = O.hp = O.hp > 0 ? Math.min(O.hp, a.hp) : a.hp; O.t += dt;
  if (O.phase === 'fall') {
    const k = Math.min(1, O.t / OMG.fall), e = 1 - Math.pow(1 - k, 2); Object.assign(a, { z: Math.round(OMG.fallZ * (1 - e)), vz: 0, x: O.land.x, y: O.land.y, vx: 0, vy: 0, invuln: 1e9 });
    if (k >= 1) { a.z = 0; O.phase = 'rite'; O.t = 0; O.wave = 0; w.shake = Math.max(w.shake || 0, 2); w.rings.push({ x: a.x, y: a.y, r: 40, t: 0, col: OMG.col }); if (typeof invSound === 'function') invSound('land'); game.toast('Nothing can hurt him yet. Raise your guard against the waves', OMG.col); }
    return;
  }
  if (O.phase === 'rite') {
    // (his line is said once, in the strip under his panel, without the message the world shows as well)
    const first = !O.told; O.told = 1; omgRite(game, w, O, a, p, dt); if (O.phase !== 'fight') O.told = first ? 0 : 1; else if (first) omgSay(O, 'I have regressed so many times I lost count. Will this be the day I fall?');
    // (the waves press the rival as well: nobody has him for a friend)
    for (const R of O.rings || []) if (!rival.dead && !R.done.has(rival) && Math.hypot(rival.x - R.x, rival.y - R.y) <= R.t / 1000 * OMG.waveSpd) { R.done.add(rival); omgPress(w, rival); }
    omrFree(w);
  }
}
function omrFell(game, w, O, a) {
  O.phase = 'over'; O.t = 0; O.how = 'won'; O.hp = 0; if (O.bombFx) { O.bombFx.dur = 0; O.bombFx = null; }
  Object.assign(a, { chiT: 0, kiSurge: false, cannonCharge: null });
  for (const h of [w.player, w.p2]) if (h.status) { if (h.status.pressure > 0) h.hushT = 0; for (const k of ['pressure', 'silence']) delete h.status[k]; }
  if (O.hit.h) O.got = omgPaid(game);
  omgSay(O, omgWinsOf(game.profile) >= OMG.keyWins ? 'Ten times. Keep my seal. Use it if you ever want peace.' : 'So this is how it feels. Until next time.');
  if (!w.p2.dead) game.arena.banner = { str: 'HE HAS FALLEN', sub: `Now beat ${arenaName(1)}`, t: 1800, t0: 1800 };
  game.save();
}
// who has lost this round, if it is over (main.js updateArenaScene): the hunter, or the rival once OmegaKingX is down too
function omrLoser(game, w, A, dt) {
  const p = w.player, q = w.p2; if (!A.ranked) return [p, q].find(a => a.dead);
  try { omrStep(game, w, A, dt); } catch (e) { console.warn('omega ranked', e); if (A.omr) { A.omr.due = false; const a = omrBody(A.omr, w); if (a) w.actors = w.actors.filter(x => x !== a); omrFree(w); } }
  if (p.dead) return p; if (!q.dead) return undefined;
  const O = A.omr; if (!omrStands(O) || (O.phase === 'wait' && A.round < O.round && A.wins[0] < 1)) return q;
  if (O.downRound !== A.round) { O.downRound = A.round; A.banner = { str: `${arenaName(1)} is down`, sub: `It isn't over until ${OMG.short} falls`, t: 2200, t0: 2200 }; }
  return undefined;
}
// who strikes the winner's pose: the rival, or him if he alone is left standing
const omrPose = (game, w, winner) => { const O = omrOf(game), a = omrBody(O, w); return winner.dead && omrStands(O) && a && !a.dead ? a : winner; };
// the camera holds you and the rival, or you and him once the rival is down
const omrSeen = (game, w) => { const O = omrOf(game), a = w.p2.dead && omrStands(O) ? omrBody(O, w) : null; return a || w.p2; };
// whom he and the rival go for: chosen again every few seconds
function omrPick(o, key, me, other, now) {
  if (!other || other.dead) return me; if (me.dead) return other;
  if (!(now < (o[key + 'At'] || 0))) { o[key + 'At'] = now + rand(OMR.swap[0], OMR.swap[1]); o[key] = Math.random() < OMR.me ? 0 : 1; }
  return o[key] ? other : me;
}
// (the rival's choice; he is no target while nothing can hurt him)
function omrFoe(game, w, a) { const O = omrOf(game), him = O && O.phase === 'fight' ? omrBody(O, w) : null; return a === w.p2 && him ? omrPick(O, 'rv', w.player, him, performance.now()) : w.player; }
function omrInput(game, w, a, dt) {
  const A = game.arena, O = omrOf(game); if (!O || O.phase !== 'fight' || A.state !== 'fight' || a.dead || w.player.dead) return NO_INPUT;
  const p = omrPick(O, 'foe', w.player, w.p2, performance.now()), d = Math.hypot(p.x - a.x, p.y - a.y);
  if (O.was !== p) { O.was = p; if (O.brain) { O.brain.was = p.state; O.brain.act = null; O.brain.clearAt = 0; } }
  const still = Math.hypot(a.x - (a.omgX ?? a.x), a.y - (a.omgY ?? a.y)) < 0.05 * dt / 16 && a.state === 'free'; a.omgX = a.x; a.omgY = a.y; a.omgStuck = d > 60 && still ? (a.omgStuck || 0) + dt : 0;
  const B = O.brain;
  if (a.omgStuck > 500 || (B && !omkClear(w, a, p, B))) if (a.state === 'free' || !B) { if (B) B.t += dt; const q = invPathDir(w, a, p, O); return { mx: q.x, my: q.y, atk: false, spell: [false, false, false], fusion: false }; }
  return omgThink(w, a, p, O, dt);
}
{ const base = omgInput; omgInput = (w, a, dt) => { const G = window.GAME, O = omrOf(G); return O && a.omg === O.id ? omrInput(G, w, a, dt) : base(w, a, dt); }; }
const omrHeavy = O => (O.phase === 'fight' ? Math.min(OMR.most, 1 + Math.floor(Math.max(0, O.t - OMR.calm + OMR.step) / OMR.step) * OMR.more) : 1);
// (your own blow on him: the win is yours to be paid for)
{ const base = dealDamage; dealDamage = (world, att, def, opts) => {
  const O = def && att && (def.omg || att.omg) ? omrOf(window.GAME) : null; if (!O || (O.id !== def.omg && O.id !== att.omg)) return base(world, att, def, opts);
  const hv = opts && !opts.reflected ? omrHeavy(O) : 1; if (hv > 1) opts = { ...opts, base: opts.base * hv }; if (!def.omg) return base(world, att, def, opts);
  const h0 = def.hp, r = base(world, att, def, opts), by = att.kind === 'player' ? att : att.owner; if (by && by === world.player && def.hp < h0) O.hit.h = 1; return r;
}; }
// the results: what beating him paid
{ const base = finishRanked; finishRanked = (game, won) => {
  const O = omrOf(game), done = game.arena && game.arena.resolved; base(game, won);
  const m = game.menu; if (!done && O && O.got && m && m.type === 'pvpres') m.rewards.push(`${OMG.short} beaten: ${O.got.join(' · ')}`);
}; }
// his panel between the two fighters' own, and his words under it
function omrDraw(game, w, now) {
  const O = omrOf(game); if (!O || !O.due || O.phase === 'wait' || O.phase === 'omen') return;
  const a = omrBody(O, w), x = VW / 2, W = 236, y = 5;
  if (O.phase !== 'over' || O.t < OMR.over) {
    ctx.fillStyle = 'rgba(16,10,4,0.88)'; rrect(ctx, x - W / 2, y, W, 38, 4); ctx.fill(); ctx.strokeStyle = 'rgba(255,210,63,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, x - W / 2 + 0.4, y + 0.4, W - 0.8, 37.2, 4); ctx.stroke();
    if (O.phase === 'over') { text('THE MARTIAL GOD HAS FALLEN', x, y + 12, OMG.col, 9); text(O.got ? O.got.join(' · ') : 'Strike him yourself for a share of the win', x, y + 27, '#fff4d8', Math.min(7.5, 7.5 * (W - 12) / Math.max(1, textW(O.got ? O.got.join(' · ') : 'Strike him yourself for a share of the win', 7.5)))); }
    else {
      const k = a ? clamp(a.hp / Math.max(1, a.maxHp), 0, 1) : 1, safe = O.phase !== 'fight';
      text(OMG.name, x - W / 2 + 7, y + 9, OMG.col, 7.5, 'left'); text(`${Math.round(100 * k)}%`, x + W / 2 - 7, y + 9, '#f0e0b8', 7.5, 'right');
      ctx.fillStyle = '#3a2e1a'; ctx.fillRect(x - W / 2 + 7, y + 17, W - 14, 5); ctx.fillStyle = safe ? '#9a9a9a' : '#e8a83a'; ctx.fillRect(x - W / 2 + 7, y + 17, Math.round((W - 14) * k), 5);
      text(O.phase === 'fall' ? 'HE IS COMING' : safe ? 'INVINCIBLE · he is gathering power' : omrHeavy(O) > 1 ? `Every blow lands harder: ×${omrHeavy(O)}` : 'The match ends only when he falls', x, y + 30, safe && Math.sin(now / 300) > 0 ? '#ffffff' : '#ffe9a8', 7.5);
    }
  }
  if (O.say && O.say.t < 5200) {
    const t = O.say.t, al = Math.min(1, t / 300, (5200 - t) / 500), wd = Math.min(VW - 40, Math.max(180, textW(O.say.s, 8) + 24)); ctx.save(); ctx.globalAlpha = Math.max(0, al);
    ctx.fillStyle = 'rgba(16,10,4,0.92)'; rrect(ctx, x - wd / 2, y + 50, wd, 17, 4); ctx.fill(); text(O.say.s, x, y + 58.5, '#fff4d8', 8); ctx.restore();
  }
}
