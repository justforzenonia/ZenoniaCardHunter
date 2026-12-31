'use strict';
// THE MARTIAL GOD: OMEGAKINGX (2026-12-24, the user: "add a random event happens every day, player gets invaded by an invader called
// Martial God: OmegaKingX ... hes ment to make people want to get stronger"). Built into the game, nothing online: about 2 minutes into
// every day of the game (omgClock; a game day is 12 minutes) he comes for a hero of any level (his numbers are theirs), wherever they are: the wilds, a town, at home, a
// cave, a raid. (FIX_LIST_2026-12-24.md item 17)
//   ARRIVAL   a short warning, then he falls out of the sky, and nothing can hurt him until he is done gathering:
//   PRESSURE  three waves of SPIRITUAL PRESSURE: silenced for 30 s (no spells, level card, fusion or Layer), five zones wide.
//             A raised guard as it passes halves it. A cure potion lifts it, as any debuff.
//   POWER     he takes on his Layer Ki, then gathers a Ki Bomb and draws it into himself (his aura turns blue). Then his
//             invincibility ends and he speaks.
//   THE FIGHT the Assassin's body, your own numbers exactly (profileStats, as he lands), three cards: Ki Bomb, Spirit Cannon, one at
//             random. Nobody dies of it: a duel to 1 HP (duelLive, as an invasion), and losing costs nothing.
//   LEAVING   he follows through doors. The hub or the title lets him go, and he comes back a few minutes later (OMG.again).
//   REWARD    100 summon coins and 10 R coins; his card the first time, now and then after. The 10th win (the 4th until 2026-12-25) gives the CROWN SEAL, a
//             key item (bag, KEY page): ON keeps him away, OFF lets him come.
// ONLINE (2026-12-24, the user: "he appears whether its online or offline"): one of him per game, run by the host. He comes for the
// host, or for a friend if the host's Crown Seal is on. Everybody sees him and his panel (S.omg in the pictures, omgView), may fight
// him, and has their own rewards and seal. Whoever's seal is on is left alone, unless they strike him.
// Rival invasions stay as they were: they only wait while he is here.
const OMG = { sp: 'omgk', cls: 2, name: 'Martial God: OmegaKingX', short: 'OmegaKingX', col: '#ffd23f', dark: '#b8862a',
  dayAt: 0.25, again: 3 * 60000, omen: 4000, fall: 2600, fallZ: 100, time: 300000, end: 7500, follow: 900,
  waves: [600, 2300, 4000], silence: 30000, zones: 5, waveSpd: 330, layerAt: 6000, bombAt: 9200, bombMs: 2600, absorb: 1200, again2: 500,
  coins: 100, rtok: 10, keyWins: 10, cardAgain: 0.25, blow: 0.24, kiPower: -0.2 };
const omgOf = pr => { const O = pr.omg = pr.omg || {}; O.wins = O.wins || 0; return O; };
const omgLive = game => (game && game.omg) || null;
// (2026-12-26, the user: "omegakingx did not spwan at all in the day i played": the 10th win used to switch the seal ON by itself, and he
// never came again. It starts OFF now, and every seal that was on is switched off once: O.own marks that the switch is the player's)
const omgSealed = pr => {
  const O = pr && pr.omg; if (!O || !O.key) return false;
  if (!O.own) { O.own = 1; if (O.on) { O.on = false; const G = window.GAME; if (G && G.profile === pr && G.toast) G.toast('Crown Seal OFF: OmegaKingX visits again', OMG.col); } }
  return !!O.on;
};

// ---- his card: the Assassin's art, his Spiritual Pressure
SPECIES[OMG.sp] = { name: OMG.short, hero: OMG.cls, raid: true, hp: 400, dmg: 30, spd: 30, sig: 'brutal', trait: 'Countless Lives',
  spell: { n: 'Spiritual Pressure', a: 'nova', el: 'dark', fx: FX.VORTEX, icon: 31, sx: 'pressure', always: true, mp: 40, cd: 16000,
    d: 'Three waves of pressure roll out from you: each hits every foe near, and slows and weakens them', short: 'Three waves of pressure that hit, slow and weaken.' } };
{
  const base = castSpell;
  castSpell = (world, a, sp, link, boost) => {
    if (!sp || sp.sx !== 'pressure') return base(world, a, sp, link, boost);
    const b = sp.power * spellMult(a, sp, link || 0, boost || 1); a.castLen = 520; a.invuln = Math.max(a.invuln || 0, 420);
    world.spellName = { str: 'SPIRITUAL PRESSURE', col: OMG.col, t: 1500, team: a.team, big: true };
    [0, 1, 2].forEach(i => { const R = 80 + i * 35, d = 80 + i * 330;
      world.timers.push({ t: d, fn: () => { if (a.dead) return; omgRing(world, a.x, a.y, R + 20); world.shake = Math.max(world.shake || 0, 1.5);
        for (const o of enemiesOf(world, a)) if (Math.hypot(o.x - a.x, o.y - a.y) < R && o.status) { o.status.slow = Math.max(o.status.slow || 0, 2500); if (o.kind === 'monster') o.status.weak = Math.max(o.status.weak || 0, 5000); } } });
      strike(world, a, a.x, a.y, R, d, { base: b * 0.45, el: 'dark', spell: true, pop: 130, push: 60 }); });
    return undefined;
  };
}

// ---- Spiritual Pressure on a hunter: Silenced and hushed (orscream.js) for 30 s, under a name and icon of its own
DEBUFFS.pressure = { name: 'Spiritual Pressure', col: OMG.col, ms: OMG.silence, tier: 3, nostack: 1 };
if (typeof BUFFS !== 'undefined') {
  const L = BUFFS.find(B => B.key === 'silence'), at = BUFFS.findIndex(B => B.bad);
  if (L) { const g = L.get; L.get = a => (a.status && a.status.pressure > 0 ? 0 : g(a)); }   // (one row, not two)
  BUFFS.splice(at < 0 ? BUFFS.length : at, 0, { key: 'pressure', name: DEBUFFS.pressure.name, mark: '!', col: OMG.col, bad: true, get: a => (a.status && a.status.pressure > 0 ? a.status.pressure : 0) });
}
function omgPress(w, h) {
  if (!h || h.dead || !h.status) return;
  const guard = h.state === 'block', ms = guard ? OMG.silence / 2 : OMG.silence;
  h.status.pressure = Math.max(h.status.pressure || 0, ms); h.status.silence = Math.max(h.status.silence || 0, ms); h.hushT = Math.max(h.hushT || 0, ms);
  h._silT = performance.now() + 900;
  floatText(w, h.x, h.y - 50, guard ? 'GUARDED · 15 s' : 'SPIRITUAL PRESSURE', OMG.col, 9);
}
{
  const ua = updateActor;
  updateActor = function (world, a, dt) {
    const s = a && a.status; if (s && s.pressure > 0) { s.pressure -= dt; if (!(s.silence > 0) || s.pressure <= 0) delete s.pressure; else if (!(a.hushT > 0)) a.hushT = s.pressure; }   // (cured, or run out; a hero rebuilt by a level or new gear stays hushed)
    return ua.apply(this, arguments);
  };
}

// ---- when he comes: every day, OMG.dayAt into it (2 minutes after morning)
// who he comes for: 'h' (the host, or you alone), else the highest friend whose seal is not on; null: nobody here wants him
const omgRaidOk = w => w.oraid.ph === 'fight' || w.oraid.ph === 'wait';   // (not in the moments after a raid is won or lost)
function omgWho(game) {
  if (!omgSealed(game.profile)) return 'h';
  const L = netGuestList(game).filter(G => G.prof && !omgSealed(G.prof)).sort((a, b) => (b.prof.lv || 1) - (a.prof.lv || 1)); return L.length ? L[0].gid : null;
}
const omgActor = (game, w, who) => (!w ? null : !who || who === 'h' ? w.player : netGuestActor(w, who) || null);
const omgProfOf = (game, who) => (!who || who === 'h' ? game.profile : ((game.net && game.net.guests && game.net.guests[who]) || {}).prof || null);
const omgId = a => a.netGid || 'h';
// (2026-12-25, the user: "omega king should show up every day regardless of what you are doing once a day": an unfinished first day, low
// health, driving, standing still, a raid's waiting room and a cleared rift no longer hold him back. He waits only while a menu or a
// question is open, the hero is down, another invader is here or on the way, a dojo bout runs, or you are in a friend's game)
function omgCan(game) {
  const w = game.world, pr = game.profile, who = pr && w && game.scene === 'world' ? omgWho(game) : null, p = who && omgActor(game, w, who);
  if (!p || game.menu || p.dead || p.state === 'dead' || p.state === 'down' || game.omg) return false;
  if ((game.net && (game.net.role === 'guest' || game.net.duel)) || invLive(game) || game.invOmen || w.arena || w.dojo || w.train) return false;
  if (w.oraid && !omgRaidOk(w)) return false;
  if (w.rift && w.rift.failed) return false;
  if (p.duelLive) { p.duelLive = false; p.duelId = null; }   // (no duel is on: a mark left behind by one that ended badly)
  return !(typeof ZASK !== 'undefined' && ZASK.cur);
}
// (2026-12-24, the user: he never showed up, "suppose to show up at the end of the day every day", then "every night". It was once a
// real day, after 6 to 40 minutes of play that a menu, standing still and midnight all held back.) Which night of the game it is: one
// more at every nightfall, also one slept through
// (2026-12-26: by day now, not at nightfall, so a short evening of play meets him too. A new hero's very first day keeps nightfall)
const omgNight = pr => Math.floor((pr.day || 0) + (pr.clock != null ? pr.clock / DAY.len : DAY.start) - (pr.day ? OMG.dayAt : DAY.night));
function omgClock(game, dt) {
  const pr = game.profile, w = game.world, p = w && w.player; if (!pr || !p || game.scene !== 'world') return;
  const O = omgOf(pr), n = omgNight(pr);
  // (the old once-a-day clock's fields)
  if ('play' in O || 'done' in O) for (const k of ['day', 'play', 'due', 'done']) delete O[k];
  if (O.night == null || n < O.night) O.night = n;
  if (n > O.night) { O.night = n; O.wait = true; O.hold = 0; }
  const who = omgWho(game), h = who && omgActor(game, w, who); if (!who) O.wait = false;
  // (held back when his hour comes: he keeps waiting, and comes as soon as he can)
  if (!O.wait || !h || game.menu) return;
  if (O.hold > 0) { O.hold -= dt; return; }
  if (omgCan(game)) omgStart(game);
}
// ---- his body: the Assassin with your numbers
function omgProfile(pr) {
  const deck = new Set(pr.deck || []), T0 = (pr.cards || []).filter(c => deck.has(c.uid)).map(c => c.tier || 0), tier = clamp(T0.length ? Math.max(...T0) : 0, 0, 9);
  const P = randomProfile(OMG.cls, tier); P.lv = pr.lv || 1; P.look = Object.assign({}, P.look, { name: OMG.short });
  const cs = ['kibomb', 'spiritcannon', 'onechance'].map(sp => makeCard(sp, tier));
  P.cards.push(...cs); P.deck = cs.map(c => c.uid); P.spells = cs.map(c => c.uid);
  return P;
}
function omgMirror(a, pr, h) {
  // (a friend lifted to the host's level, netsidekick.js, is met as they stand)
  const st = h && h.sideLv ? Object.assign({}, h, { hp: h.maxHp, mp: h.maxMp }) : profileStats(pr);
  Object.assign(a, { maxHp: st.hp, hp: st.hp, maxMp: st.mp, mp: st.mp, atk: st.atk, def: st.def, crit: st.crit, spd: st.spd, spellAmp: st.spellAmp || 0, cdr: cdrOf(st.cdr), passives: Object.assign({}, st.passives), lv: pr.lv || 1 });
}
function omgStart(game) {
  if (!omgCan(game)) return false;
  const w = game.world;
  game.omg = { id: 'omg' + Date.now(), phase: 'omen', t: 0, world: w, cards: null, who: omgWho(game), hit: {} }; Object.defineProperty(game.omg, 'world', { enumerable: false, writable: true });
  if (typeof invSound === 'function') invSound('drone');
  omgNews(game, 'The air grows heavy. Someone is coming for you'); return true;
}
const omgBody = O => (O && O.world ? O.world.actors.find(a => a.omg === O.id && !a.remove) || null : null);
// an open spot a few steps from the hero
function omgSpot(w, p, r) {
  for (let i = 0; i < 14; i++) { const an = i * 2.4, k = i < 9 ? r : r * 0.6, x = p.x + Math.cos(an) * k, y = p.y + Math.sin(an) * k * 0.7; if (!w.blocked(x, y)) { const q = findOpen(w, x, y); if (Math.hypot(q.x - p.x, q.y - p.y) > 26) return q; } }
  return findOpen(w, p.x + 30, p.y);
}
function omgArrive(game, O) {
  const w = game.world, p = omgActor(game, w, O.who), pr = omgProfOf(game, O.who); if (!p || !pr) { omgGone(game); return; }
  // (at the wheel: you step out, and the car stays where it is)
  if (p.driving) { if (p === w.player) { game.vehOn = null; game.vehPark = { w, x: p.x, y: p.y, dir: p.vDir ?? 2 }; } p.driving = null; p.vx = p.vy = 0; }
  const at = omgSpot(w, p, 74), P = omgProfile(pr), a = makePlayerActor(P, 1, at.x, at.y);
  O.prof = { cls: OMG.cls, lv: P.lv, look: P.look, gear: P.gear, eq: P.eq };   // (what a friend's screen draws him from)
  omgMirror(a, pr, p); O.cards = P.cards.slice(-3).map(c => cardName(c)); O.lv = p.sideLv || pr.lv || 1;
  Object.assign(a, { omg: O.id, coop2: true, pvp: 1, marker: OMG.col, label: OMG.name, z: OMG.fallZ, vz: 0, invuln: 1e9, dir: 2, layerCd: 1e9, chiLv: 1, kiPower: OMG.kiPower, driving: null });
  O.world = w; O.phase = 'fall'; O.t = 0; O.land = { x: at.x, y: at.y }; w.actors.push(a);
  if (typeof invSound === 'function') invSound('arrive');
  omgNews(game, `${OMG.name} has found you`); omgSay(O, 'So this is where you were. Show me how far you have come.');
}
function omgNews(game, s) { if (game.net && typeof netDuelNews === 'function') netDuelNews(game, s); else game.toast(s, OMG.col); }
function omgSay(O, s) { O.say = { s, t: 0, n: (O.sayN = (O.sayN || 0) + 1) }; }
// the hunters he can reach: you, and in online play the friends in the same world
const omgHeroes = w => w.actors.filter(a => a.kind === 'player' && a.team === 0 && !a.dead && !a.heroPartner);
const omgZoneW = () => { try { const R = REGIONS.filter(r => r.x1 > r.x0); return R.length ? R.reduce((s, r) => s + r.x1 - r.x0, 0) / R.length : 1600; } catch (e) { return 1600; } };
// (a duel to 1 HP for whoever he came for; the friends may fight beside them in a town too, each under a number of their own, so they
// never count as each other's foes. Not in a raid or a rift: its boss must still be able to beat them)
function omgFlags(O, a, p) {
  for (const x of [a, p]) if (x) { x.duelId = O.id; x.duelLive = true; }
  const w = O.world; if (w && !w.rift) for (const h of omgHeroes(w)) if (h !== p) { const on = !omgSpared(h); if (on) { h.duelId = O.id + ':' + omgId(h); h.duelLive = true; } }
}
// a hunter whose own seal is on, and who has not struck him: he leaves them alone
function omgSpared(h) { const G = window.GAME, O = G && G.omg; if (!O || !h || h.kind !== 'player') return false; const id = omgId(h); return id !== O.who && !O.hit[id] && omgSealed(omgProfOf(G, id)); }
function omgTick(game, dt) {
  const O = game.omg; if (!O) return;
  const w = game.world, p = omgActor(game, w, O.who); dt = Math.min(dt, 60);
  if (O.say && !game.menu) O.say.t += dt;
  if (game.scene !== 'world' || !w || !w.player) { omgGone(game); return; }
  // (a friend he came for is out of sight for a moment, between two places, or has left)
  if (!p && O.phase !== 'over') { if ((O.lost = (O.lost || 0) + dt) > 4000) omgGone(game); return; }
  O.lost = 0;
  if (O.phase === 'omen') { if (game.menu) return; if (!(p.state !== 'dead') || p.dead) { omgGone(game); return; } if ((O.t += dt) >= OMG.omen) { if (w.oraid && !omgRaidOk(w)) omgGone(game); else omgArrive(game, O); } return; }
  let a = omgBody(O);
  if (O.phase === 'over') { O.t += dt; if (a) { a.alpha = Math.max(0, 1 - O.t / 2600); a.vx = a.vy = 0; } if (O.t > OMG.end) omgClear(game); return; }
  if (!a) { omgGone(game); return; }
  // (the visit's clock: from his first fight, or the first door, and on through every power-up, so doors can't stretch it)
  if (O.clock != null && !game.menu) O.clock += dt;
  // (through a door, down a hole, into a raid's court: he comes after you)
  if (O.world !== w) {
    if (w.oraid && !omgRaidOk(w)) { omgGone(game); return; }
    p.duelLive = false; if ((O.gap = (O.gap || 0) + dt) < OMG.follow) return; O.gap = 0;
    const q = omgSpot(w, p, 60); O.world.actors = O.world.actors.filter(x => x !== a); Object.assign(a, { x: q.x, y: q.y, vx: 0, vy: 0, steps: null, cannonCharge: null }); if (O.bombFx) { O.bombFx.dur = 0; O.bombFx = null; }
    omgAgain(O, a);
    O.flow = null; O.land = { x: q.x, y: q.y }; w.actors.push(a); O.world = w; w.rings.push({ x: q.x, y: q.y, r: 24, t: 0, col: OMG.col });
  }
  if (game.menu) return;
  O.t += dt;
  if (O.phase === 'fall') {
    const k = Math.min(1, O.t / OMG.fall), e = 1 - Math.pow(1 - k, 2); a.z = Math.round(OMG.fallZ * (1 - e)); a.vz = 0; a.x = O.land.x; a.y = O.land.y; a.vx = a.vy = 0;
    if (k >= 1) { a.z = 0; O.phase = 'rite'; O.t = 0; O.wave = 0; w.shake = Math.max(w.shake || 0, 2); w.rings.push({ x: a.x, y: a.y, r: 40, t: 0, col: OMG.col }); if (typeof invSound === 'function') invSound('land'); omgNews(game, 'Nothing can hurt him yet. Raise your guard against the waves'); }
    return;
  }
  // (powering up again after a door: the duel stands, so an old burn or a monster still can't kill you, and he still waits for the clock)
  if (O.back) { omgFlags(O, a, p); if (O.clock > OMG.time) { omgOver(game, 'time'); return; } if (p.hp <= 1) { omgOver(game, 'lost'); return; } }
  if (O.phase === 'rite') { omgRite(game, w, O, a, p, dt); return; }
  omgFlags(O, a, p); a.chiT = 1e9;
  if (O.clock > OMG.time) { omgOver(game, 'time'); return; }
  if (a.hp <= 1) omgOver(game, 'won'); else if (p.hp <= 1) omgOver(game, 'lost');
}
// he came through a door after you (2026-12-24, the user: "when omegakingx came out the door it didn't do the sequence KI layer, Ki bomb
// absorb, then he goes off to kill"): Layer Ki, the Ki Bomb and its absorbing once more, and only then he fights. The three waves are for
// his arrival alone; if a door cut them short, the ones left come first
function omgAgain(O, a) {
  if (O.phase !== 'fight' && O.phase !== 'rite') return;
  if (O.clock == null) O.clock = 0;
  O.back = O.phase === 'fight' || !!O.back; O.phase = 'rite'; O.ki = 0; O.absorbed = false; O.t = O.wave < 3 ? O.t : OMG.layerAt - OMG.again2;
  Object.assign(a, { chiT: 0, kiSurge: false, cannonCharge: null, state: 'free', stun: 0, z: 0, vz: 0, invuln: 1e9 });
}
// the gathering, in his own time: the three waves, his Layer Ki, the Ki Bomb drawn in
function omgRite(game, w, O, a, p, dt) {
  a.invuln = 1e9; a.vx = a.vy = 0; if (a.state === 'free' || a.state === 'cast') { a.state = 'cast'; a.castLen = 400; if (a.anim !== 'charge' && a.anim !== 'cast') setAnim(a, actorAnims(a).charge ? 'charge' : 'cast', true); }
  a.dir = dirTo(p.x - a.x, p.y - a.y);
  while (O.wave < 3 && O.t >= OMG.waves[O.wave]) { O.wave++; O.rings = O.rings || []; O.rings.push({ x: a.x, y: a.y, t: 0, done: new Set() }); omgRing(w, a.x, a.y, 460); w.shake = Math.max(w.shake || 0, 2.5); if (typeof rgSound === 'function') rgSound('roar'); }
  for (const R of O.rings || []) { R.t += dt; const r = Math.min(R.t / 1000 * OMG.waveSpd, OMG.zones * omgZoneW()); for (const h of omgHeroes(w)) if (!R.done.has(h) && Math.hypot(h.x - R.x, h.y - R.y) <= r) { R.done.add(h); if (!omgSpared(h)) omgPress(w, h); } }
  if (O.t >= OMG.layerAt && !O.ki) { O.ki = 1; omgSay(O, 'Layer: Ki.'); w.fx.push({ kigather: true, owner: a, t: 0, dur: KI_TRANS.gather }); }
  if (O.ki === 1 && O.t >= OMG.layerAt + KI_TRANS.gather) {
    O.ki = 2; a.chi = CHI.max; a.chiT = a.chiMax = 1e9; a.chiAt = performance.now(); w.fx.push({ kiburst: true, owner: a, t: 0, dur: KI_TRANS.burst });
    w.rings.push({ x: a.x, y: a.y, r: 60, t: 0, col: '#ffe08a' }, { x: a.x, y: a.y, r: 100, t: -100, col: '#ffffff' }); w.shake = Math.max(w.shake || 0, 4); floatText(w, a.x, a.y - 50, 'KI RELEASE', '#ffd23f', 11);
  }
  // (the Ki Bomb over his head: kibomb.js draws it from a.cannonCharge; the clock is this one, so it can never be thrown)
  const b = O.t - OMG.bombAt;
  if (b >= 0 && !O.absorbed) {
    if (!O.bombFx) { O.bombFx = { kibomb: true, owner: a, t: 0, dur: 1e9 }; w.fx.push(O.bombFx); omgSay(O, 'And this one is not for you.'); }
    a.cannonCharge = { t: Math.min(KIB.max, b / OMG.bombMs * KIB.max), over: Math.max(0, b - OMG.bombMs), dir: a.dir, fx: O.bombFx, show: true }; kiBombGather(w, a, a.cannonCharge);
    if (b >= OMG.bombMs + OMG.absorb) {
      O.absorbed = true; a.cannonCharge = null; O.bombFx.dur = 0; O.bombFx = null; a.kiSurge = true; a.kiSurgeAt = performance.now();   // (the blue aura; his numbers stay yours)
      w.rings.push({ x: a.x, y: a.y, r: 60, t: 0, col: '#9fe8ff' }, { x: a.x, y: a.y, r: 110, t: -100, col: '#ffffff' }); w.shake = Math.max(w.shake || 0, 4); floatText(w, a.x, a.y - 50, 'KI BOMB ABSORBED', '#9fe8ff', 11);
      if (!O.told) omgSay(O, 'I have regressed so many times I lost count. Will this be the day I fall?');
      if (!O.told) omgNews(game, `${OMG.short}: "I have regressed so many times I lost count. Will this be the day I fall?"`);
      O.told = 1; O.back = false; if (O.clock == null) O.clock = 0;
      O.phase = 'fight'; O.t = 0; a.invuln = 500; a.state = 'free'; setAnim(a, 'idle', true); omgFlags(O, a, p);
    }
  }
}
// ---- the end
function omgFree(O) { for (const W of [O.world, window.GAME && GAME.world]) for (const h of (W && W.actors) || []) if (h.kind === 'player' && !h.omg && String(h.duelId || '').startsWith(O.id)) Object.assign(h, { duelLive: false, duelId: null }); }
// what a win pays, on the winner's own save (the host's, or a friend's: net.js netRewards). Gives the words for the panel
function omgPaid(game) {
  const pr = game.profile, S = omgOf(pr), got = [`+${OMG.coins} summon coins`, `+${OMG.rtok} R coins`];
  S.wins++; pr.coins = (pr.coins || 0) + OMG.coins; pr.rtok = (pr.rtok || 0) + OMG.rtok;
  if (S.wins === 1 || Math.random() < OMG.cardAgain) { const own = S.wins === 1, c = own ? makeCard(OMG.sp, 9) : rwCard(null, 9); game.pickup({ kind: 'card', item: c, force: true }); got.push(own ? 'his card' : `${cardName(c)} (${RANKS[9]})`); }
  if (S.wins >= OMG.keyWins && !S.key) { S.key = true; S.on = false; S.own = 1; got.push('the Crown Seal'); game.toast('New key item: the Crown Seal (bag, KEY page)', OMG.col); }
  if (typeof logAdd === 'function') logAdd(game, `${OMG.name} defeated (${S.wins})`, OMG.col);
  if (game.net && game.net.role === 'guest') { game.net.omgGot = got; game.net.profDirty = true; }
  return got;
}
function omgOver(game, how) {
  const O = game.omg, w = game.world, a = omgBody(O), pr = game.profile, S = omgOf(pr); if (!O || O.phase === 'over') return;
  const p = omgActor(game, w, O.who);
  if (O.bombFx) { O.bombFx.dur = 0; O.bombFx = null; }
  O.phase = 'over'; O.t = 0; O.how = how; S.wait = false; omgFree(O);
  for (const x of [p, a]) if (x) Object.assign(x, { hp: x.maxHp, mp: x.maxMp, dead: false, dying: false, state: 'free', invuln: Math.max(x.invuln || 0, 2500) });
  for (const k of ['pressure', 'silence', 'poison', 'burn']) for (const h of omgHeroes(w)) if (h.status) delete h.status[k];
  if (a) Object.assign(a, { invuln: 1e9, duelLive: false, chiT: 0, kiSurge: false, cannonCharge: null });
  if (how === 'won') {
    // (each hunter who fought him, on their own save)
    const mine = O.who === 'h' || O.hit.h, first = O.who === 'h' ? pr : omgProfOf(game, O.who) || pr, wins = omgWinsOf(first) + 1;
    if (mine) O.got = omgPaid(game);
    for (const G of netGuestList(game)) if (G.gid === O.who || O.hit[G.gid]) netShare(game, 'omg', 1, G.gid);
    omgSay(O, wins >= OMG.keyWins ? 'Ten times. Keep my seal. Use it if you ever want peace.' : 'So this is how it feels. Until next time.');
    omgNews(game, `${OMG.short} has fallen!`);
  } else omgSay(O, how === 'time' ? 'Enough for tonight. You last longer than most.' : 'Not yet. Get stronger. I will be back.');
  game.save();
}
const omgWinsOf = pr => (pr && pr.omg && pr.omg.wins) || 0;
// he lets you go: the hub, the title, a raid that ended. He tries again a few minutes later
function omgGone(game) { const O = game.omg; if (!O) return; const S = game.profile && omgOf(game.profile); if (S && O.phase !== 'over') { S.wait = true; S.hold = OMG.again; } omgClear(game); }
function omgClear(game) { const O = game.omg; if (!O) return; omgFree(O); for (const W of [O.world, game.world, game.outside]) if (W && W.actors) { W.actors = W.actors.filter(a => a.omg !== O.id); for (const h of omgHeroes(W)) if (h.status && h.status.pressure) { delete h.status.pressure; delete h.status.silence; } } if (O.bombFx) O.bombFx.dur = 0; game.omg = null; }

// ---- his moves: his own brain (omegabrain.js), a path round walls from afar (invasion.js)
function omgInput(w, a, dt) {
  const G = window.GAME, O = G && G.omg, p = O && omgActor(G, w, O.who); if (!O || a.omg !== O.id || O.phase !== 'fight' || !p || p.dead || O.world !== w) return NO_INPUT;
  const d = Math.hypot(p.x - a.x, p.y - a.y), moved = Math.hypot(a.x - (a.omgX ?? a.x), a.y - (a.omgY ?? a.y)), still = moved < 0.05 * dt / 16 && a.state === 'free'; a.omgX = a.x; a.omgY = a.y;
  a.omgStuck = d > 60 && still ? (a.omgStuck || 0) + dt : 0; a.omgFar = d > 340 ? (a.omgFar || 0) + dt : 0;
  if (a.omgStuck > 2200 || a.omgFar > 4000) { const q = omgSpot(w, p, 80); w.rings.push({ x: a.x, y: a.y, r: 22, t: 0, col: OMG.col }, { x: q.x, y: q.y, r: 22, t: 0, col: OMG.col }); Object.assign(a, { x: q.x, y: q.y, vx: 0, vy: 0, omgStuck: 0, omgFar: 0 }); return NO_INPUT; }
  // (far off or behind a wall: the path round, invasion.js; else he fights, omegabrain.js)
  const B = O.brain, far = d > 175 || a.omgStuck > 500 || (B && !omkClear(w, a, p, B));
  if (far && (a.state === 'free' || !B)) { if (B) B.t += dt; const q = invPathDir(w, a, p, O); return { mx: q.x, my: q.y, atk: false, spell: [false, false, false], fusion: false, dash: d > 200 && Math.random() < 0.004 }; }
  return omgThink(w, a, p, O, dt);
}
{ const base = stepWorld; stepWorld = (w, dt, inputFor) => {
  // (in the freeze of a hard blow keys are only looked at, not used: he doesn't think then)
  const still = w.hitStop > 0, r = base(w, dt, a => (a && a.omg ? (still ? NO_INPUT : omgInput(w, a, dt)) : inputFor(a))), G = window.GAME;
  if (G && w === G.world) try { if (!(G.net && G.net.role === 'guest')) { if (G.omg) omgTick(G, dt); else omgClock(G, dt); } } catch (e) { console.warn('martial god', e); omgClear(G); }
  return r;
}; }
// (down to 1 HP: his own tick decides it, a moment later)
{ const base = netDuelDown; netDuelDown = def => { const G = window.GAME, O = G && G.omg; if (O && def && String(def.duelId || '').startsWith(O.id)) return; return base(def); }; }
// one blow of his, a Ki Bomb too, never takes more than OMG.blow of your health
{ const base = dealDamage; dealDamage = (world, att, def, opts) => {
  // (who has struck him, a card's helper for its owner: they have their share of the win, and he may strike back)
  if (def && def.omg && att && !att.omg) {
    const h0 = def.hp, r = base(world, att, def, opts), G = window.GAME, O = G && G.omg, by = att.kind === 'player' ? att : att.owner && att.owner.kind === 'player' ? att.owner : att.ally ? world.player : null;
    if (O && O.id === def.omg && by && !by.heroPartner && def.hp < h0) O.hit[omgId(by)] = 1; return r;
  }
  if (!att || !att.omg || !def || def.kind !== 'player') return base(world, att, def, opts);
  if (omgSpared(def)) return false;
  const h0 = def.hp, r = base(world, att, def, opts), most = Math.round(def.maxHp * OMG.blow); if (h0 - def.hp > most) def.hp = Math.max(1, h0 - most); return r;
}; }
// the hub and the title let him go
for (const k of ['goHub', 'goTraining', 'goArena', 'backToTitle']) { const base = GAME[k]; if (typeof base === 'function') GAME[k] = function (...a) { if (this.omg) omgGone(this); return base.apply(this, a); }; }

// ---- the key item (raidtrader.js KEY page)
{ const base = rtrKeyList; rtrKeyList = pr => {
  const L = base(pr), O = pr.omg; if (!O || !O.key) return L; omgSealed(pr);
  L.push({ id: 'crownseal', name: 'Crown Seal', col: OMG.col, gem: '♛', line: `${O.on ? 'ON · he stays away' : 'OFF · he may come'} · Enter: switch`, desc: `${OMG.short}'s own seal. ON keeps him from your world. Rival invaders can still come.`,
    use: game => { O.on = !O.on; game.toast(O.on ? 'Crown Seal ON: he stays away' : 'Crown Seal OFF: he comes once a day', OMG.col); game.save(); } });
  return L;
}; }

// ---- drawing: the waves, the beam he falls in, his words and the fight's panel
// THE RINGS AS KEPT PICTURES (2026-12-28, lag report THF4B6; BUILD IT): each ring was some 2,500 little squares drawn anew every frame, and a
// deck of fused cards has up to 11 rings out at once: at that phone's size 4 of them took a frame from 10 to 22 ms on a PC. A ring of each
// width (every OMGW.step game pixels as it grows) is now drawn once, one picture pixel for each 2 x 2 square, kept, and just laid down.
const OMGW_LINES = [[3, '#1a0f04', 0.6, 2.2], [1, '#fff4d0', 0.9, 2.2], [-1, OMG.col, 0.9, 2.2], [-3, OMG.dark, 0.8, 2.2], [-9, OMG.col, 0.35, 5], [-16, OMG.dark, 0.25, 8]];
const OMGW = { on: true, step: 4, max: 5e6, px: 0, map: new Map(), n: { make: 0, use: 0 } };
function omgWavePic(r) {
  const M = OMGW.map; let c = M.get(r); if (c) { M.delete(r); M.set(r, c); return c; }
  const hw = Math.ceil((r + 4) / 2) + 1, hh = Math.ceil((r + 4) * 0.36) + 1; c = document.createElement('canvas'); c.width = hw * 2 + 1; c.height = hh * 2 + 1; const g = c.getContext('2d');
  for (const [dr, col, k, gap] of OMGW_LINES) {
    const q = r + dr; if (q < 4) continue; const n = Math.ceil(Math.PI * 2 * q / gap); let px = null, py = null; g.globalAlpha = k; g.fillStyle = col; g.beginPath();
    for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, x = hw + Math.round(Math.cos(t) * q / 2), y = hh + Math.round(Math.sin(t) * q * 0.36); if (x === px && y === py) continue; px = x; py = y; g.rect(x, y, 1, 1); }
    g.fill();
  }
  c.ox = hw; c.oy = hh; OMGW.n.make++; OMGW.px += c.width * c.height; M.set(r, c);
  while (OMGW.px > OMGW.max && M.size > 1) { const k0 = M.keys().next().value, o = M.get(k0); OMGW.px -= o.width * o.height; M.delete(k0); }
  return c;
}
function omgWaveStamp(f, r, al) {
  const c = omgWavePic(Math.max(4, Math.round(r / OMGW.step) * OMGW.step)), sm = ctx.imageSmoothingEnabled, ga = ctx.globalAlpha; OMGW.n.use++;
  ctx.imageSmoothingEnabled = false; ctx.globalAlpha = al;
  ctx.drawImage(c, (Math.round(f.x / 2) - c.ox) * 2, (Math.round(f.y / 2) - c.oy) * 2, c.width * 2, c.height * 2);
  ctx.globalAlpha = ga; ctx.imageSmoothingEnabled = sm; return true;
}
function omgRing(w, x, y, R) { w.fx.push({ omgwave: true, x, y, R, t: 0, dur: Math.round(R / OMG.waveSpd * 1000) }); }
{
  const base = drawFx;
  drawFx = function (f) {
    if (!f || !f.omgwave) return base.apply(this, arguments); if (f.t < 0) return;
    const r = f.t / 1000 * OMG.waveSpd, al = Math.min(1, (1 - f.t / f.dur) * 2.2); if (r < 4 || al <= 0) return;
    if (OMGW.on && omgWaveStamp(f, r, al)) return;
    ctx.save();
    for (const [dr, col, k, gap] of OMGW_LINES) {
      const q = r + dr; if (q < 4) continue; const n = Math.ceil(Math.PI * 2 * q / gap); let px = null, py = null; ctx.globalAlpha = al * k; ctx.fillStyle = col; ctx.beginPath();
      for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, x = Math.round((f.x + Math.cos(t) * q) / 2) * 2, y = Math.round((f.y + Math.sin(t) * q * 0.72) / 2) * 2; if (x === px && y === py) continue; px = x; py = y; ctx.rect(x, y, 2, 2); }
      ctx.fill();
    }
    ctx.restore();
  };
}
// what the panel shows: the same on the host's screen and on a friend's
function omgView(game) {
  const O = game.omg;
  if (O) { const a = omgBody(O); return { phase: O.phase, how: O.how, say: O.say, lv: O.lv, got: O.got, k: a ? clamp(a.hp / Math.max(1, a.maxHp), 0, 1) : 1, left: Math.max(0, OMG.time - (O.clock || 0)) }; }
  const N = game.net, V = N && N.role === 'guest' && !N.lost ? N.omg : null; if (!V) return null;
  const now = performance.now();
  return { phase: V.ph, how: V.how, say: V.say ? { s: V.say[1], t: now - N.omgSayAt } : null, lv: V.lv, got: N.omgGot, k: V.k / 1000, left: Math.max(0, V.l * 1000 - (V.ph === 'fight' ? now - N.omgAt : 0)) };
}
function omgPanel(game, now) {
  const O = omgView(game); if (!O) return; resetView(); const x = VW / 2, W = 262, W0 = game.world, me = W0.player, boss = !!W0.rift || W0.actors.some(a => a.boss && !a.dead && me && Math.hypot(a.x - me.x, a.y - me.y) < 420), room = !!W0.interior || boss;   // (indoors the panel goes to the top: a small room is fought in where it stands; so it does with a boss about, whose own bar is down there)
  // his words, a strip as the God of War's is
  if (O.say && O.say.t < 5200) {
    const t = O.say.t, a = Math.min(1, t / 300, (5200 - t) / 500), y = boss ? 102 : room ? 72 : VH - 136, wd = Math.min(VW - 40, Math.max(200, textW(O.say.s, 8) + 28)); ctx.save(); ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = 'rgba(16,10,4,0.92)'; rrect(ctx, x - wd / 2, y - 12, wd, 32, 4); ctx.fill(); ctx.strokeStyle = 'rgba(255,210,63,0.7)'; ctx.lineWidth = 0.8; rrect(ctx, x - wd / 2 + 0.5, y - 11.5, wd - 1, 31, 4); ctx.stroke();
    text(OMG.name.toUpperCase(), x, y - 2, OMG.col, 7.5); text(O.say.s, x, y + 11, '#fff4d8', 8); ctx.restore();
  }
  if (O.phase === 'omen') return;
  const y = boss ? 50 : room ? 20 : VH - 92, h = 38, p = game.world.player; if (!p) return;
  ctx.fillStyle = 'rgba(16,10,4,0.86)'; rrect(ctx, x - W / 2, y - 9, W, h, 4); ctx.fill(); ctx.strokeStyle = 'rgba(255,210,63,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, x - W / 2 + 0.4, y - 8.6, W - 0.8, h - 0.8, 4); ctx.stroke();
  if (O.phase === 'over') { text(O.how === 'won' ? (O.got ? 'YOU BEAT THE MARTIAL GOD' : 'THE MARTIAL GOD HAS FALLEN') : O.how === 'time' ? 'HE LEAVES, UNDEFEATED' : 'HE WAS STRONGER TONIGHT', x, y + 1, O.how === 'won' ? OMG.col : '#ffb0a0', 9.5); text(O.how === 'won' ? (O.got ? O.got.join(' · ') : 'Strike him yourself for a share of the win') : 'Nothing lost. He comes again tomorrow night', x, y + 17, '#fff4d8', 7.5); return; }
  text(OMG.name, x - W / 2 + 8, y - 1, OMG.col, 7.5, 'left'); text(`Lv ${O.lv} · ??? regressions`, x + W / 2 - 8, y - 1, '#f0e0b8', 7, 'right');
  const k = O.k, safe = O.phase !== 'fight';
  ctx.fillStyle = '#3a2e1a'; ctx.fillRect(x - W / 2 + 8, y + 7, W - 16, 5); ctx.fillStyle = safe ? '#9a9a9a' : '#e8a83a'; ctx.fillRect(x - W / 2 + 8, y + 7, Math.round((W - 16) * k), 5);
  if (safe) text(O.phase === 'fall' ? 'HE IS COMING' : 'INVINCIBLE · he is gathering power', x, y + 21, Math.sin(now / 300) > 0 ? '#ffffff' : '#ffe9a8', 7.5);
  else { const s = Math.max(0, Math.ceil(O.left / 1000)); text(`You ${Math.round(100 * p.hp / Math.max(1, p.maxHp))}%  ·  him ${Math.round(100 * k)}%  ·  ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, x, y + 21, '#fff4d8', 7.5); }
}
{ const base = drawCannonWords; drawCannonWords = (w, now, ...r) => { const q = base(w, now, ...r); try { const G = window.GAME; if (G && G.scene === 'world' && !G.menu && omgView(G)) omgPanel(G, now); } catch (e) {} return q; }; }

// ---- ONLINE: what each picture tells a friend of him (net.js netSnapshot): how it stands, and now and then who he is
{
  const base = netSnapshot;
  netSnapshot = (game, w) => {
    const S = base(game, w), O = game.omg; if (!S || S.away || !O) return S;
    try {
      const a = omgBody(O), c = a && a.cannonCharge, pr = {};
      for (const h of omgHeroes(w)) if (h.netGid && h.status && h.status.pressure > 0) pr[h.netGid] = Math.ceil(h.status.pressure / 1000);
      S.omg = { id: O.id, ph: O.phase, how: O.how, lv: O.lv, k: a ? Math.round(1000 * clamp(a.hp / Math.max(1, a.maxHp), 0, 1)) : 1000, l: O.phase === 'fight' ? Math.ceil((OMG.time - (O.clock || 0)) / 1000) : 0,
        say: O.say ? [O.say.n, O.say.s] : undefined, i: a ? netIdOf(a) : 0, ki: a && a.chiT > 0 ? (a.kiSurge ? 2 : 1) : 0, b: c ? [Math.round(c.t), Math.round(c.over || 0)] : undefined, pr: Object.keys(pr).length ? pr : undefined };
      // (his looks are told once with the small pictures, which only carry what changed; else every two seconds)
      if (O.prof && (NPV.on || !(performance.now() - (O.toldAt || -1e9) < 2000))) { S.omgb = O.prof; O.toldAt = performance.now(); }
    } catch (e) { console.warn('martial god', e); }
    return S;
  };
}
// (a friend: his body, made from what the host told; the rest of a picture goes on as before)
{
  const base = netMake;
  netMake = (game, s, S) => {
    const N = game.net, V = S && S.omg; if (!V || !V.i || s.i !== V.i || s.k !== 'player') return base(game, s, S);
    const B = S.omgb || N.omgB; if (!B) return null;
    try { const a = makePlayerActor(Object.assign(newProfile(OMG.cls), JSON.parse(JSON.stringify(B))), 1, s.x, s.y); Object.assign(a, { netId: s.i, omg: V.id, marker: OMG.col, label: OMG.name }); return a; } catch (e) { console.warn('martial god', e); return null; }
  };
}
{
  const base = netApply;
  netApply = (game, w, S, dt) => {
    const N = game.net, V = S && !S.away ? S.omg : null, fresh = S !== N.applied;
    if (fresh) {
      if (S.omgb) N.omgB = S.omgb;
      if (V && (!N.omg || N.omg.id !== V.id)) N.omgGot = null;
      if (V && V.say && (!N.omg || N.omg.id !== V.id || !N.omg.say || N.omg.say[0] !== V.say[0])) N.omgSayAt = performance.now();
      if (V && (!N.omg || N.omg.l !== V.l || N.omg.ph !== V.ph)) N.omgAt = performance.now();
      N.omg = V || null;
    }
    const r = base(game, w, S, dt); if (!V) return r;
    const W = game.world, a = W && W.actors.find(x => x.omg === V.id), now = performance.now();
    if (a) {
      if (V.ki) { if (!(a.chiT > 0)) a.chiAt = now; a.chi = CHI.max; a.chiT = a.chiMax = 1e9; if (V.ki > 1 && !a.kiSurge) { a.kiSurge = true; a.kiSurgeAt = now; } } else { a.chiT = 0; a.kiSurge = false; }
      a.cannonCharge = V.b ? { t: V.b[0], over: V.b[1], dir: a.dir, show: true, fx: { dur: 1e9 } } : null;
    }
    const me = W && W.player, ms = V.pr && V.pr[N.gid] ? V.pr[N.gid] * 1000 : 0;
    if (me) { me.status = me.status || {}; if (ms) { me.status.pressure = me.status.silence = ms; me.hushT = ms; me.omgHush = 1; } else if (me.omgHush) { me.omgHush = 0; me.hushT = 0; delete me.status.pressure; delete me.status.silence; } }
    return r;
  };
}
