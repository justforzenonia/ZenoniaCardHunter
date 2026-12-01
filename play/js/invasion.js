'use strict';
// INVASIONS: THE PACT OF THE GODS (2026-12-01; the user studied Dark Souls / Elden Ring invasions with Claude, shaped the rules and
// said "BUILD IT"; study notes in INVASION_STUDY.md, mock-ups in tools/art/invasion/mockups).
//   THE PACT    every time you go into ADVENTURE (Lv 10 and up, with a game server), a dark page asks whether rival hunters
//               may cross into your world. I AGREE opens your world for that trip and agrees to all of it: no more questions.
//               NOT TONIGHT keeps the trip peaceful. Survive 100 invasions, or claim 100 victories as an invader, and the
//               Gods bless you (a MYTHIC title, a gold halo everyone online sees, +5% HP / MP / ATK / DEF, a blessed SSS+ card).
//   INVADE      a hub tile. The game server picks a random open world near your level (their level from yours x 0.9 to
//               yours x 1.1 + 20) and the page crosses into it (online co-op's join, marked as an invader).
//   ARRIVAL     a red rune circle opens in the sky one area away from the host and the invader floats down its beam, lands
//               in a rune circle on the ground and the hunt is on. Each of you is a red mark on the other's radar, and an
//               arrow at the screen's edge points the way with the distance.
//   THE FIGHT   the whole map is the battlefield (towns too). Monsters ignore the invader (they are on the invader's side:
//               team 1) and keep fighting the host. Nobody dies: at 1 HP you are beaten (the duel rule, combat.js). The host
//               cannot run: travel points, teleporters, doors and the hub are sealed while a rival hunts them. Quitting is
//               losing. After 5 minutes whoever dealt more damage wins (a tie goes to the host).
//   REWARDS     given, never taken: the winner gets gold (40 + level x 6), 15 ranked points and an invasion seal; the loser
//               keeps everything. A host who just fought rests 3 minutes before the next invader can come.
// How: the host's pact opens an online co-op room (net.js) and marks it open on the server (tools/serve.py /net/invopen).
// An invader joins it like a co-op friend, flagged by the join; the host's game makes them an invader (team 1, a red marker,
// never pulled along: net.js netGuestInputs) and runs the fight as a special duel (game.net.duel with inv: true), so the
// snapshot carries it to the invader's screen. The rest of the duel code is untouched.
const INV = { minLv: 10, time: 300000, cool: 180000, fall: 2600, fallZ: 100, goal: 100, rp: 15, gold: lv => 40 + lv * 6, end: 6500, minGap: 520, col: '#ff4a3a', dark: '#5a0c14' };
const invPr = pr => pr.pact || (pr.pact = { survived: 0, wins: 0, fights: 0, seals: 0 });
const invServer = () => !window.ZCH_STATIC || (typeof srvBase === 'function' && !!srvBase());
const invLive = game => { const D = game && game.net && game.net.duel; return D && D.inv ? D : null; };
// how blessed a hero is: 1 for one hundred (survived or won), 2 for both
const invBlessed = pr => { const P = pr && pr.pact; return P ? (P.survived >= INV.goal ? 1 : 0) + (P.wins >= INV.goal ? 1 : 0) : 0; };
const BY4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

// ---------------------------------------------------------------- the server side of the pact (host)
// not open to a new invader: mid-hunt, resting after one, or indoors (an invader can only land out in the world)
const invBusy = game => { const w = game.world, I = game.inv; return !!invLive(game) || (I && performance.now() < I.coolUntil) || game.scene !== 'world' || !w || !w.overworld || !!w.interior; };
function invAnnounce(game) {
  const N = game.net, I = game.inv; if (!N || N.role !== 'host' || !I) return;
  const busy = invBusy(game);
  I.sentBusy = busy; I.sentAt = performance.now();
  netApi('invopen?room=' + N.room, { lv: game.profile.lv || 1, name: netName(game.profile), seed: WORLD_SEED, busy }).catch(() => {});
}
function invOpen(game) {
  const pr = game.profile; game.inv = { open: true, mine: false, coolUntil: 0, done: new Set() };
  const sealed = () => { invAnnounce(game); invSound('seal'); game.toast('The pact is sealed. Rival hunters may cross into your world', INV.col); };
  if (game.net && game.net.role === 'host') { sealed(); return; }
  if (game.net) { game.inv = null; return; }
  netDataPaths();
  netApi('host', { seed: WORLD_SEED, profile: pr }).then(r => {
    if (!game.inv) { netApi('leave?room=' + r.room, {}).catch(() => {}); return; }
    game.net = { role: 'host', room: r.room, guests: {}, sendT: 0, pollT: 0, helloT: 0, busy: false, hbusy: false };
    game.inv.mine = true;
    addEventListener('pagehide', () => { if (game.net && game.net.room === r.room) navigator.sendBeacon(srvUrl('net/leave?room=' + r.room)); });
    sealed();
  }).catch(() => { game.inv = null; game.toast('The pact could not be sealed: the game server did not answer', '#ff9a8a'); });
}
// the trip is over (the hub, the title): the world is closed to invaders, and the room too if the pact opened it and no friend is in
function invShut(game) {
  const I = game.inv, N = game.net; if (!I) return; game.inv = null;
  if (!N || N.role !== 'host') return;
  netApi('invclose?room=' + N.room, {}).catch(() => {});
  if (I.mine && !netGuestList(game).some(G => !G.inv)) {
    netApi('leave?room=' + N.room, {}).catch(() => {});
    for (const W of [game.world, game.outside]) if (W && W.actors) W.actors = W.actors.filter(a => !a.netGid);
    game.net = null;
  }
}

// ---------------------------------------------------------------- the invader arrives (host)
// one area away: the next wild area along the road (not a town), at its entry point, never closer than INV.minGap
function invLanding(w, p) {
  const far = q => Math.hypot(q.x - p.x, q.y - p.y) >= INV.minGap;
  try {
    const i = regionIndexAt(p.x), ok = R => R && R.zone >= 0 && !R.town && R.spawn;
    for (const k of [i - 1, i + 1, i - 2, i + 2, i - 3, i + 3]) { const R = REGIONS[k]; if (!ok(R)) continue; const q = findOpen(w, R.spawn[0], R.spawn[1]); if (q && far(q)) return q; }
  } catch (e) {}
  for (const dx of [-760, 760, -1100, 1100]) { const q = findOpen(w, p.x + dx, p.y); if (q && far(q)) return q; }
  return findOpen(w, p.x - 700, p.y);
}
function invFlags(a, D) {
  Object.assign(a, { invader: true, team: 1, coop2: true, pvp: 1, marker: INV.col, label: 'Invader', driving: null });
  if (D) { a.duelId = D.id; a.duelLive = D.phase === 'fight'; }
}
function invStart(game, G) {
  const N = game.net, w = game.world, p = w && w.player; if (!p || !w.overworld || w.interior) return false;
  const at = invLanding(w, p), a = makePlayerActor(G.prof, 1, at.x, at.y); a.layerM = G.prof.layerM || {};
  const id = (N.duelSeq = (N.duelSeq || 0) + 1);
  N.duelAsk = null;
  N.duel = { id, inv: true, a: 'h', b: G.gid, phase: 'fall', t: INV.time, fallT: 0, land: { x: Math.round(at.x), y: Math.round(at.y) }, dmg: { h: 0, i: 0 }, hp: {}, name: netName(G.prof), host: netName(game.profile), ilv: G.prof.lv || 1, hlv: game.profile.lv || 1 };
  invFlags(a, N.duel); Object.assign(a, { netGid: G.gid, z: INV.fallZ, vz: 0, invArrive: INV.fall, invuln: INV.fall + 1500, dir: 2 });
  w.actors.push(a);
  N.duel.world = w; N.duel.pos = { x: p.x, y: p.y };
  Object.defineProperty(N.duel, 'world', { enumerable: false });
  Object.defineProperty(N.duel, 'pos', { enumerable: false });
  Object.defineProperty(N.duel, 'hp', { enumerable: false });
  p.duelId = id; p.duelLive = false;
  invAnnounce(game);
  invSound('arrive');
  netDuelNews(game, `A rival has crossed into your world: ${N.duel.name} (Lv ${N.duel.ilv})`);
  return true;
}
{
  const base = netGuestJoined;
  netGuestJoined = (game, gid, prof) => {
    if (!prof || !prof.invasion) return base(game, gid, prof);
    delete prof.invasion;
    const N = game.net, I = game.inv;
    if (!I || (I.done && I.done.has(gid))) return;
    if (invLive(game) || !game.world || !game.world.overworld || game.world.interior) return;
    N.guests[gid] = { gid, prof, slot: 5, inv: true, inp: { mx: 0, my: 0 }, edges: {}, rw: [], rwSeq: 0, lastIn: performance.now() };
    N.guests[gid].inp0 = N.guests[gid].inp;
    N.hostT = 0;
    if (!invStart(game, N.guests[gid])) delete N.guests[gid];
  };
}
NET_SLOT_COL[5] = INV.col;
// a rebuilt hero (they levelled up or changed gear) stays an invader; one that went missing comes back where they were
{
  const base = netGuestProfile;
  netGuestProfile = (game, gid, prof) => { const r = base(game, gid, prof), G = game.net && game.net.guests[gid]; if (G && G.inv) { const a = netGuestActor(game.world, gid); if (a) invFlags(a, invLive(game)); } return r; };
}
{
  const base = netSpawnGuest;
  netSpawnGuest = (game, w, G) => {
    if (!G || !G.inv) return base(game, w, G);
    const D = invLive(game); if (!D || !w || w !== D.world || netGuestActor(w, G.gid)) return null;
    const q = findOpen(w, D.land.x, D.land.y), a = makePlayerActor(G.prof, 1, q.x, q.y); a.layerM = G.prof.layerM || {};
    a.netGid = G.gid; invFlags(a, D); if (D.phase === 'over') a.invDone = true; w.actors.push(a); return a;
  };
}

// ---------------------------------------------------------------- the fight (host): the fall, the hunt, the end
{
  const base = netDuelTick;
  netDuelTick = (game, w, dt) => { const D = invLive(game); if (D) return invTick(game, w, dt, D); return base(game, w, dt); };
}
function invTick(game, w, dt, D) {
  const N = game.net, p = w.player, a = netGuestActor(D.world || w, D.b);
  if (D.phase === 'over') { D.overT = (D.overT || 0) + dt; if (D.overT > INV.end) invClear(game); return; }
  if (!a || !p) return;
  invFlags(a, D);
  if (D.phase === 'fall') {
    invSeal(game, D);
    // (the fall waits for the invader's game to be in the world, sending keys, so they see their own arrival; 12 s at most)
    const G = N.guests[D.b];
    if (G && G.inp === G.inp0 && (D.waitT = (D.waitT || 0) + dt) < 12000) { a.z = INV.fallZ; a.x = D.land.x; a.y = D.land.y; a.vx = a.vy = 0; a.invArrive = INV.fall; return; }
    D.fallT += dt; const k = Math.min(1, D.fallT / INV.fall), e = 1 - Math.pow(1 - k, 2);
    a.z = Math.round(INV.fallZ * (1 - e)); a.vz = 0; a.x = D.land.x; a.y = D.land.y; a.vx = a.vy = 0; a.invArrive = Math.max(1, INV.fall - D.fallT);
    if (k >= 1) {
      D.phase = 'fight'; a.z = 0; a.invArrive = 0; a.invuln = 600;
      p.duelId = a.duelId = D.id; p.duelLive = a.duelLive = true; D.hp = { h: p.hp, i: a.hp };
      w.shake = Math.max(w.shake || 0, 2);
      invSound('land');
      netDuelNews(game, `${D.name} has landed. The hunt is on!`);
    }
    return;
  }
  D.t -= dt;
  p.duelId = a.duelId = D.id; p.duelLive = a.duelLive = true;
  if (D.hp.h == null) D.hp = { h: p.hp, i: a.hp };
  if (p.hp < D.hp.h) D.dmg.i += D.hp.h - p.hp;
  if (a.hp < D.hp.i) D.dmg.h += D.hp.i - a.hp;
  D.hp.h = p.hp; D.hp.i = a.hp;
  D.dmg.h = Math.round(D.dmg.h); D.dmg.i = Math.round(D.dmg.i);
  invSeal(game, D);
  if (D.t <= 0) invEnd(game, D.dmg.h >= D.dmg.i ? 'h' : D.b, 'time ran out');
}
// no running: the host stays in the world the hunt began in, and can't jump across it (travel points, teleporters)
function invSeal(game, D) {
  const W = D.world, p = W && W.player; if (!W || !p) return;
  if (game.world !== W || game.scene !== 'world') {
    // (the door or teleporter moved the hero and their pets and partner into the new place: all of them come back out)
    const X = game.world, party = X && X !== W && X.actors ? X.actors.filter(a => a === p || (a.ally && a.owner === p) || a.heroPartner) : [];
    if (X && X !== W && X.actors) X.actors = X.actors.filter(a => !party.includes(a));
    for (const a of party) if (!W.actors.includes(a)) { W.actors.push(a); if (a !== p) { a.x = D.pos.x + rand(-18, 18); a.y = D.pos.y + rand(6, 14); a.vx = a.vy = 0; } }
    if (!W.actors.includes(p)) W.actors.push(p);
    if (game.scene === 'world' || game.scene === 'hub') { game.world = W; game.outside = null; game.scene = 'world'; game.menu = null; }
    p.x = D.pos.x; p.y = D.pos.y; p.vx = p.vy = 0;
    invSealToast(game);
    return;
  }
  if (Math.hypot(p.x - D.pos.x, p.y - D.pos.y) > 260) { p.x = D.pos.x; p.y = D.pos.y; p.vx = p.vy = 0; invSealToast(game); return; }
  D.pos.x = p.x; D.pos.y = p.y;
}
function invSealToast(game) { const t = performance.now(); if (t - (game.invSealT || 0) < 2500) return; game.invSealT = t; game.toast('A rival is hunting you. The way is sealed: stand and fight', INV.col); }
// someone fell (combat.js holds a duelist at 1 HP and calls netDuelDown)
{
  const base = netDuelDown;
  netDuelDown = def => {
    const game = window.GAME, D = invLive(game);
    if (!D) return base(def);
    if (D.phase !== 'fight' || game.net.role !== 'host') return;
    const W = D.world || game.world, a = netGuestActor(W, D.b);
    if (def === W.player) invEnd(game, D.b, `${D.host} fell`);
    else if (def === a) invEnd(game, 'h', `${D.name} fell`);
  };
}
// the invader left (Esc, closed the game, lost the network): they fled, the host survived
{
  const base = netGuestGone;
  netGuestGone = (game, gid) => {
    const D = invLive(game);
    if (D && D.b === gid && D.phase !== 'over') invEnd(game, 'h', `${D.name} fled`);
    if (game.inv && game.net && game.net.guests[gid] && game.net.guests[gid].inv) {
      game.inv.done.add(gid);
      const N = game.net; for (const W of [game.world, game.outside, D && D.world]) if (W && W.actors) W.actors = W.actors.filter(a => a.netGid !== gid);
      delete N.guests[gid];
      return;
    }
    return base(game, gid);
  };
}
function invEnd(game, winner, why) {
  const N = game.net, D = invLive(game); if (!D || D.phase === 'over') return;
  const W = D.world || game.world, p = W.player, a = netGuestActor(W, D.b), hostWon = winner === 'h';
  D.phase = 'over'; D.winner = hostWon ? 'h' : 'i'; D.why = why; D.overT = 0;
  for (const x of [p, a]) if (x) Object.assign(x, { duelLive: false, duelId: null, hp: x.maxHp, mp: x.maxMp, dead: false, dying: false, state: 'free' });
  if (a) { a.invDone = true; a.invuln = 1e9; }
  const pr = game.profile, P = invPr(pr); P.fights++;
  if (hostWon) { P.survived++; invPay(game, pr, true); } else invSound('lose');
  const G = N.guests[D.b];
  if (G) { G.rwSeq++; G.rw.push({ n: G.rwSeq, k: 'inv', v: { won: !hostWon, why, host: D.host, dmg: [D.dmg.h, D.dmg.i] } }); }
  if (game.inv) { game.inv.coolUntil = performance.now() + INV.cool; game.inv.done.add(D.b); invAnnounce(game); }
  netDuelNews(game, hostWon ? `${D.host} SURVIVED THE INVASION! (${why})` : `${D.name} CLAIMS VICTORY! (${why})`);
  game.save();
}
// the result has been shown: the duel is cleared and the invader (who goes home by themselves) is let go
function invClear(game) {
  const N = game.net, D = invLive(game); if (!D) return; N.duel = null;
  const W = D.world; if (W && W.player) Object.assign(W.player, { duelLive: false, duelId: null });
  const G = N.guests[D.b]; if (G && G.inv) { for (const X of [game.world, W]) if (X && X.actors) X.actors = X.actors.filter(a => a.netGid !== D.b); delete N.guests[D.b]; }
  if (game.inv) invAnnounce(game);
}
// rewards: gold, ranked points and a seal (the winner only); the Gods' blessing at one hundred
function invPay(game, pr, survived) {
  const P = invPr(pr), g = INV.gold(pr.lv || 1);
  pr.gold = (pr.gold || 0) + g; P.seals = (P.seals || 0) + 1;
  if (typeof pvpOf === 'function') { const V = pvpOf(pr); V.rp = (V.rp || 0) + INV.rp; }
  game.toast(survived ? `You survived! +${g} G · +${INV.rp} RP · an invasion seal (${P.survived} / ${INV.goal})` : `Victory claimed! +${g} G · +${INV.rp} RP · an invasion seal (${P.wins} / ${INV.goal})`, '#ffd27a');
  invSound('win');
  const key = survived ? 's' : 'i', reached = (survived ? P.survived : P.wins) >= INV.goal;
  P.blessCard = P.blessCard || {};
  if (reached && !P.blessCard[key]) {
    { P.blessCard[key] = Date.now(); try { const c = makeCard(invBlessSpecies(key), RANKS.length - 1); c.godBless = key; game.pickup({ kind: 'card', item: c }); } catch (e) { console.warn('blessed card', e); } }
    game.toast('THE GODS HAVE BLESSED YOU: a gold halo, +5% to every stat and a blessed SSS+ card', '#ffe9a8');
    if (game.refreshPlayer) game.refreshPlayer();
  }
}
// the blessed card: a survivor is given The Twilight Goddess, an invader The Fallen Seraph (SSS+), else the strongest kind there is
function invBlessSpecies(key) {
  const want = key === 'i' ? 'r036' : 'gdss';
  if (SPECIES[want] && D.monsters[want]) return want;
  return Object.keys(SPECIES).filter(k => D.monsters[k]).sort((a, b) => (SPECIES[b].hp || 0) - (SPECIES[a].hp || 0))[0];
}

// ---------------------------------------------------------------- the invader's side (guest)
{
  const base = netRewards;
  netRewards = (game, w, list) => {
    const N = game.net;
    for (const e of list || []) if (e && e.k === 'inv' && e.n > N.ack) invGuestResult(game, e.v);
    return base(game, w, list);
  };
}
function invGuestResult(game, v) {
  if (game.invRes && !game.invRes.none) return;
  const pr = game.profile, P = invPr(pr); P.fights++;
  if (v.won) { P.wins++; invPay(game, pr, false); } else invSound('lose');
  game.invRes = { won: !!v.won, why: v.why || '', at: performance.now() };
  try { saveGame(netMine(game)); } catch (e) {}
}
{
  const base = netGuestFrame;
  netGuestFrame = (game, dt) => {
    const N = game.net;
    if (game.invGuest && N && N.lost && !game.invRes) { if (N.seen) invGuestResult(game, { won: true, why: 'the host fled' }); else game.invRes = { won: false, why: '', at: performance.now() - INV.end + 2500, none: true }; }
    // (that world closed before the hunt began: back home, nothing won or lost)
    if (game.invGuest && N && !N.seen && !game.invRes && (game.invWait = (game.invWait || 0) + dt) > 25000) { game.toast('That world closed before you could cross. Back home', '#ffb07a'); game.invRes = { won: false, why: '', at: performance.now() - INV.end + 2500, none: true }; }
    if (game.invGuest && game.invRes && !game.invRes.left && performance.now() - game.invRes.at > INV.end) {
      game.invRes.left = true;
      if (N && !N.lost) netApi(`leave?who=guest&gid=${N.gid}&room=${N.room}`, {}).catch(() => {});
      location.href = 'index.html'; return;
    }
    return base(game, dt);
  };
}

// ---------------------------------------------------------------- the host can't slip away
{
  const g = GAME;
  for (const k of ['goHub', 'goTown', 'goTraining', 'goArena']) {
    const base = g[k]; if (typeof base !== 'function') continue;
    g[k] = function (...a) {
      const D = invLive(this);
      if (D && this.net.role === 'host' && D.phase !== 'over') { invSealToast(this); return; }
      if (k === 'goHub') { this.invPactDue = 0; invShut(this); }
      return base.apply(this, a);
    };
  }
  const bt = g.backToTitle;
  g.backToTitle = function (...a) {
    const D = invLive(this);
    if (D && this.net && this.net.role === 'host' && D.phase !== 'over') invEnd(this, D.b, `${D.host} fled`);
    invShut(this);
    return bt.apply(this, a);
  };
}
// the per-frame host check: the pact's open/busy state stays true on the server
{
  const base = netHostTick;
  netHostTick = (game, w, dt) => {
    const r = base(game, w, dt), I = game.inv;
    if (I && game.net && game.net.role === 'host') {
      const busy = invBusy(game);
      if (busy !== I.sentBusy || performance.now() - (I.sentAt || 0) > 60000) invAnnounce(game);
      const D = invLive(game); if (D && !Object.keys(game.net.guests).length) invTick(game, w, dt, D);
    }
    return r;
  };
}

// ---------------------------------------------------------------- THE PACT page (menu type 'invpact')
function invPactMenu() { return { type: 'invpact', t: 0, cur: 0 }; }
function invPactChoose(game, m, yes) {
  if (m.done) return; m.done = true;
  game.closeMenu();
  if (yes) invOpen(game); else game.toast('Not tonight. Your world stays your own', '#c9b89a');
}
const INVP = { panel: { x: 18, y: 46, w: 286, h: 262 }, sky: { x: 0.74, y: 40 }, ground: 236, hero: { x: 0.53, y: 272 }, show: 600, open: 1500, fall: 3900, land: 4300, panelIn: 2800 };
function invPactBtns() { const P = INVP.panel, y = P.y + P.h - 40, w = 118; return [{ x: P.x + 18, y, w, h: 22, yes: true }, { x: P.x + P.w - 18 - w, y, w, h: 22, yes: false }]; }
function updateInvPact(game, m, dt) {
  m.t += dt;
  if (m.t < 500) { mouse.click = false; return; }
  if (m.t < INVP.land && hit('Enter', 'Space', 'KeyJ', 'Escape')) { m.t = INVP.land + 400; return; }
  if (hit('ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyS')) m.cur = 1 - m.cur;
  if (hit('KeyY')) { invPactChoose(game, m, true); return; }
  if (hit('KeyN', 'Escape')) { invPactChoose(game, m, false); return; }
  if (hit('Enter', 'Space', 'KeyJ')) { invPactChoose(game, m, m.cur === 0); return; }
  for (const B of invPactBtns()) if (clicked(B.x, B.y, B.w, B.h)) { invPactChoose(game, m, B.yes); return; }
  for (const [i, B] of invPactBtns().entries()) if (mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h) m.cur = i;
}
// the pieces of the picture, made once: the night forest (the real Wilds, drawn by the game at night with nobody about), the
// sky circle, the beam, the ground circle and the falling hunter (your own hero's shape, black, rimmed red, red-eyed)
let INV_ART = null;
// the night forest under the pact: the real Wilds west of Hearthvale, drawn by the game at night with nobody about, then
// darkened and given dark edges (redrawn a few times as it fades in, since the ground is built a piece at a time)
function invArtBg(game, A) {
  const W = A.W, H = A.H, mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  if (!A.bg) A.bg = mk(W, H);
  { const g0 = A.bg.getContext('2d'); g0.setTransform(1, 0, 0, 1, 0, 0); g0.globalCompositeOperation = 'source-over'; g0.fillStyle = '#000'; g0.fillRect(0, 0, W, H); }
  const keepCtx = ctx, pr = game.profile, keepClock = pr.clock, ow = game.world && game.world.overworld ? game.world : game.outside && game.outside.overworld ? game.outside : null;
  try {
    if (!ow) throw new Error('no overworld');
    const T0 = REGIONS.find(r => r.map === 'vtown'), spot = T0 && T0.spawn ? { x: T0.spawn[0] - 2100, y: T0.spawn[1] - 330 } : { x: ow.player.x, y: ow.player.y };
    const keepA = ow.actors, keepAn = ow.animals, keepD = ow.drops, keepR = drawRadar;
    ow.actors = []; ow.animals = []; ow.drops = []; drawRadar = () => {};
    pr.clock = 0.78 * DAY.len;
    try { ctx = A.bg.getContext('2d'); resetView(); drawWorld(ow, cameraFor(ow, spot), ow.bg, performance.now()); }
    finally { ctx = keepCtx; ow.actors = keepA; ow.animals = keepAn; ow.drops = keepD; drawRadar = keepR; pr.clock = keepClock; }
  } catch (e) { const g = A.bg.getContext('2d'); g.fillStyle = '#0c1020'; g.fillRect(0, 0, W, H); }
  {
    const g = A.bg.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = '#34305a'; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(4,2,12,0.24)'; g.fillRect(0, 0, W, H);
    const L = mk(VW, VH), l = L.getContext('2d');
    for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) {
      const dx = (x - VW / 2) / (VW / 2), dy = (y - VH / 2) / (VH / 2), d = Math.sqrt(dx * dx + dy * dy), lvl = Math.max(0, Math.min(16, Math.floor((d - 0.62) * 22)));
      if (BY4[y & 3][x & 3] < lvl) { l.fillStyle = '#030106'; l.fillRect(x, y, 1, 1); }
    }
    g.imageSmoothingEnabled = false; g.drawImage(L, 0, 0, W, H);
  }
}
function invArt(game, redo) {
  if (INV_ART && INV_ART.W === cv.width && INV_ART.H === cv.height && !redo) return INV_ART;
  if (INV_ART && redo) { invArtBg(game, INV_ART); return INV_ART; }
  const W = cv.width, H = cv.height, R = W / VW, A = { W, H, R };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  invArtBg(game, A);
  const keepCtx = ctx, ow = game.world && game.world.overworld ? game.world : game.outside && game.outside.overworld ? game.outside : null;
  // the sky circle (logical pixels, 200 x 70)
  A.sky = mk(200, 70);
  {
    const l = A.sky.getContext('2d'), cx = 100, cy = 35, px = (x, y, c) => { l.fillStyle = c; l.fillRect(Math.round(x), Math.round(y), 1, 1); };
    for (let y = -30; y <= 30; y++) for (let x = -96; x <= 96; x++) { const d = (x * x) / 9216 + (y * y) / 900; if (d < 1 && BY4[(cy + y) & 3][(cx + x) & 3] < Math.floor((1 - d) * 8)) px(cx + x, cy + y, '#6a0c1c'); }
    const ring = (rx, ry, c, th) => { for (let a = 0; a < Math.PI * 2; a += 0.004) for (let t = 0; t < th; t++) px(cx + Math.cos(a) * (rx - t), cy + Math.sin(a) * (ry - t * ry / rx), c); };
    ring(66, 18, '#ff4a3a', 2); ring(54, 14, '#b0141e', 1); ring(40, 10, '#ff4a3a', 1);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; px(cx + Math.cos(a) * 56, cy + Math.sin(a) * 15, '#ffd0a0'); px(cx + Math.cos(a) * 56 + 1, cy + Math.sin(a) * 15, '#ff8a5a'); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3, x0 = Math.round(cx + Math.cos(a) * 47), y0 = Math.round(cy + Math.sin(a) * 12); for (const [p, q] of [[0, -2], [0, -1], [0, 0], [0, 1], [0, 2], [-1, 0], [1, 0]]) px(x0 + p, y0 + q, '#ff6a4a'); }
  }
  // the beam (logical pixels, 80 wide, from the circle to the ground)
  const beamH = INVP.ground - INVP.sky.y; A.beam = mk(80, beamH);
  {
    const l = A.beam.getContext('2d');
    for (let y = 0; y < beamH; y++) { const t = y / beamH, wd = 38 * (1 - t) + 9 * t; for (let k = Math.round(-wd); k <= Math.round(wd); k++) { const core = Math.abs(k) < wd * 0.35; if (BY4[y & 3][(40 + k) & 3] < (core ? 6 : 3)) { l.fillStyle = core ? '#e83a3a' : '#a01422'; l.fillRect(40 + k, y, 1, 1); } } }
    for (let i = 0; i < 26; i++) { l.fillStyle = '#ffb08a'; l.fillRect(40 + ((i * 29) % 50) - 25, 12 + ((i * 37) % (beamH - 20)), 1, 1); }
  }
  // the ground circle (logical pixels, 170 x 80)
  A.ground = mk(170, 80);
  {
    const l = A.ground.getContext('2d'), cx = 85, cy = 40, px = (x, y, c) => { l.fillStyle = c; l.fillRect(Math.round(x), Math.round(y), 1, 1); };
    for (let y = -34; y <= 34; y++) for (let x = -80; x <= 80; x++) { const d = (x * x) / 6400 + (y * y) / 1156; if (d < 1 && BY4[(cy + y) & 3][(cx + x) & 3] < Math.floor((1 - d) * 8)) px(cx + x, cy + y, '#8a1420'); }
    const ring = (rx, ry, c, th) => { for (let a = 0; a < Math.PI * 2; a += 0.004) for (let t = 0; t < th; t++) px(cx + Math.cos(a) * (rx - t), cy + Math.sin(a) * (ry - t * ry / rx), c); };
    ring(54, 16, '#ff4a3a', 2); ring(40, 12, '#c01a20', 1); ring(24, 7, '#ff6a4a', 1);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; for (let r = 26; r < 54; r += 2) px(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.3, BY4[r & 3][i & 3] < 8 ? '#ff5a3a' : '#7a0c14'); }
  }
  // the hunter: your own hero drawn once, then turned to a black shape with a red rim
  try {
    const p = (game.world && game.world.player) || (ow && ow.player);
    if (p) {
      const oc = mk(W, H), o = oc.getContext('2d'), cam = { x: p.x - VW / 2, y: p.y - VH / 2 };
      ctx = o; ctx.setTransform(R, 0, 0, R, -cam.x * R, -cam.y * R);
      const c = Object.assign(Object.create(Object.getPrototypeOf(p)), p, { x: p.x, y: p.y, z: 0, dir: 2, hat: null, shine: 0, invBless: 0, anim: 'idle', t: 0, driving: null, riding: null, dead: false, alpha: 1 });
      try { drawActor(c, 0); } finally { ctx = keepCtx; }
      o.setTransform(1, 0, 0, 1, 0, 0);
      const d = o.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 200) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 > x0) {
        const rr = Math.max(1, Math.round(R)), sw = x1 - x0 + 1 + rr * 2, sh = y1 - y0 + 1 + rr * 2;
        const body = mk(sw, sh), b = body.getContext('2d'); b.drawImage(oc, x0, y0, sw - rr * 2, sh - rr * 2, rr, rr, sw - rr * 2, sh - rr * 2);
        const blk = mk(sw, sh), k = blk.getContext('2d'); k.drawImage(body, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#030204'; k.fillRect(0, 0, sw, sh);
        const red = mk(sw, sh), r2 = red.getContext('2d'); r2.drawImage(body, 0, 0); r2.globalCompositeOperation = 'source-in'; r2.fillStyle = '#ff3a2e'; r2.fillRect(0, 0, sw, sh);
        const S = mk(sw, sh), s = S.getContext('2d'); for (const [ax, ay] of [[-rr, 0], [rr, 0], [0, -rr], [0, rr]]) s.drawImage(red, ax, ay); s.drawImage(blk, 0, 0);
        A.sil = S; A.silEye = { x: sw / 2, y: rr + (y1 - y0) * 0.22 };
      }
    }
  } catch (e) { ctx = keepCtx; }
  INV_ART = A; return A;
}
function drawInvPact(game, m, now) {
  if (!m.bgN) m.bgN = 0;
  if (m.bgN < 6 && m.t > m.bgN * 260) { m.bgN++; invArt(game, m.bgN > 1); }
  const A = invArt(game), W = A.W, H = A.H, R = A.R, t = m.t, g = ctx;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.globalAlpha = Math.min(1, t / INVP.show); g.drawImage(A.bg, 0, 0); g.globalAlpha = 1;
  const sx = Math.round(VW * INVP.sky.x), sy = INVP.sky.y, gy = INVP.ground;
  // the circle opens
  if (t > INVP.show) {
    const k = Math.min(1, (t - INVP.show) / (INVP.open - INVP.show)), e = 1 - Math.pow(1 - k, 3);
    g.save(); g.beginPath(); g.ellipse(sx * R, sy * R, 100 * R * e + 1, 35 * R * e + 1, 0, 0, Math.PI * 2); g.clip();
    g.drawImage(A.sky, Math.round((sx - 100) * R), Math.round((sy - 35) * R), 200 * R, 70 * R); g.restore();
  }
  // the beam pours down, the hunter rides it
  const fallK = t < INVP.open ? 0 : Math.min(1, (t - INVP.open) / (INVP.fall - INVP.open)), fe = 1 - Math.pow(1 - fallK, 2), hy = sy + 8 + (gy - sy - 8) * fe;
  if (t > INVP.open) {
    g.save(); g.beginPath(); g.rect(0, (sy + 6) * R, W, Math.max(0, (hy - sy - 6)) * R + 1); g.clip();
    g.drawImage(A.beam, Math.round((sx - 40) * R), Math.round(sy * R), 80 * R, (gy - sy) * R); g.restore();
  }
  // the landing: the circle on the ground spreads, a few clods fly
  if (t > INVP.fall) {
    const k = Math.min(1, (t - INVP.fall) / 320);
    g.save(); g.beginPath(); g.ellipse(sx * R, gy * R, 85 * R * k + 1, 40 * R * k + 1, 0, 0, Math.PI * 2); g.clip();
    g.drawImage(A.ground, Math.round((sx - 85) * R), Math.round((gy - 40) * R), 170 * R, 80 * R); g.restore();
    const f = Math.min(1, (t - INVP.fall) / 700);
    if (f < 1) for (let i = 0; i < 14; i++) { const a = (i * 2.399) % (Math.PI * 2), r = (24 + (i * 17) % 40) * f, x = sx + Math.cos(a) * r * 1.3, y = gy - 6 - Math.abs(Math.sin(a)) * r * 0.7 + f * f * 26; g.fillStyle = i % 2 ? '#3a2418' : '#5a3a24'; g.fillRect(Math.round(x) * R, Math.round(y) * R, 2 * R, 2 * R); }
  }
  // your hero, small and lit, watching
  try {
    const p = game.world && game.world.player;
    if (p) {
      const hx = Math.round(VW * INVP.hero.x), hy2 = INVP.hero.y;
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
      for (let y = -24; y <= 24; y++) for (let x = -34; x <= 34; x++) { const d = (x * x) / 1156 + (y * y) / 576; if (d < 1 && BY4[(hy2 + y) & 3][(hx + x) & 3] < Math.floor((1 - d) * 5)) { g.fillStyle = '#ffe2a0'; g.fillRect((hx + x) * R, (hy2 - 6 + y) * R, Math.ceil(R), Math.ceil(R)); } }
      g.restore();
      const c = Object.assign(Object.create(Object.getPrototypeOf(p)), p, { x: p.x, y: p.y, z: 0, dir: 1, driving: null, riding: null });
      ctx.save(); ctx.setTransform(R, 0, 0, R, (hx - p.x) * R, (hy2 - p.y) * R); drawActor(c, now); ctx.restore();
    }
  } catch (e) {}
  // the hunter
  if (A.sil && t > INVP.open) {
    const x = Math.round(sx * R - A.sil.width / 2), y = Math.round(hy * R - A.sil.height + R);
    g.drawImage(A.sil, x, y);
    if (t > INVP.land) { const ex = x + A.silEye.x, ey = Math.round(y + A.silEye.y), s = Math.ceil(R); g.fillStyle = '#ff2a24'; g.fillRect(Math.round(ex - 3 * R), ey, 2 * s, s); g.fillRect(Math.round(ex + R), ey, 2 * s, s); g.fillStyle = '#ffb090'; g.fillRect(Math.round(ex - 3 * R), ey, s, s); g.fillRect(Math.round(ex + R), ey, s, s); }
  }
  g.restore();
  // the pact itself
  const k = Math.max(0, Math.min(1, (t - INVP.panelIn) / 600)); if (k <= 0) return;
  const P = INVP.panel, pr = game.profile, PP = invPr(pr);
  ctx.save(); ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(8,3,6,0.9)'; rrect(ctx, P.x, P.y, P.w, P.h, 4); ctx.fill();
  ctx.strokeStyle = '#6e0f12'; ctx.lineWidth = 1.5; rrect(ctx, P.x + 0.75, P.y + 0.75, P.w - 1.5, P.h - 1.5, 4); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,74,58,0.35)'; ctx.lineWidth = 0.6; rrect(ctx, P.x + 3, P.y + 3, P.w - 6, P.h - 6, 3); ctx.stroke();
  const cx = P.x + P.w / 2;
  text('PACT OF THE GODS', cx, P.y + 18, '#ff4a3a', 13);
  const lines = [['Something has noticed you.', '#e8d8d0'], ['Others walk this land with red in their eyes.', '#e8d8d0'], ['Open your world, and they will come for you.', '#e8d8d0'], ['', ''], ['Survive 100 invasions, or claim 100 victories', '#ffe2c0'], ['by invading others, and the Gods will bless you.', '#ffe2c0']];
  lines.forEach(([s, c], i) => { if (s) text(s, cx, P.y + 40 + i * 12, c, 8); });
  const bar = (y, label, n, col, dark) => {
    text(label, P.x + 22, y, '#d8c8c0', 7.5, 'left'); text(`${Math.min(n, INV.goal)} / ${INV.goal}`, P.x + P.w - 22, y, col, 7.5, 'right');
    ctx.fillStyle = dark; ctx.fillRect(P.x + 22, y + 6, P.w - 44, 4); ctx.fillStyle = col; ctx.fillRect(P.x + 22, y + 6, Math.round((P.w - 44) * Math.min(1, n / INV.goal)), 4);
  };
  bar(P.y + 124, 'Invasions survived', PP.survived || 0, '#ffd76a', '#3a2e1a');
  bar(P.y + 146, 'Victories as an invader', PP.wins || 0, '#ff8a7a', '#3a1e1e');
  text('Agree, and the whole land is your battlefield this trip.', cx, P.y + 176, '#c9a8a0', 7);
  text('Travel and doors are sealed while a rival hunts you.', cx, P.y + 187, '#c9a8a0', 7);
  text('There is no running. Nobody loses items.', cx, P.y + 198, '#c9a8a0', 7);
  invPactBtns().forEach((B, i) => {
    const on = m.cur === i;
    ctx.fillStyle = B.yes ? (on ? '#6a0e12' : '#3a080a') : (on ? '#3a3a3a' : '#1e1e1e'); rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill();
    ctx.strokeStyle = B.yes ? (on ? '#ff5a4a' : '#a0242a') : (on ? '#bdbdbd' : '#5a5a5a'); ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 3); ctx.stroke();
    text(B.yes ? 'I AGREE' : 'NOT TONIGHT', B.x + B.w / 2, B.y + B.h / 2 + 0.5, B.yes ? (on ? '#ffe0d8' : '#ffb0a8') : (on ? '#ffffff' : '#bdbdbd'), 9);
  });
  text('Y: agree · N or Esc: not tonight', cx, P.y + P.h - 8, '#8a7a78', 7);
  ctx.restore();
}
// (joining by link, a co-op friend or an invader: the title's join check runs before anything else on the title, so no title
// wrapper that returns early (the event banner's open window, the save slots) can keep a joining player waiting there)
{ const ut = MAIN_MENU_UPDATE.title; MAIN_MENU_UPDATE.title = (g, m2, d) => { if (typeof netGuestBoot === 'function' && netParams().get('join') && netGuestBoot(g)) return; return ut(g, m2, d); }; }
MAIN_MENU_UPDATE.invpact = (g, m2, d) => updateInvPact(g, m2, d);
MAIN_MENU_DRAW.invpact = (g, m2, t) => drawInvPact(g, m2, t);
// the pact is asked every time you go into ADVENTURE (from Lv 10, with a game server, never as someone's guest)
{
  const ga = GAME.goAdventure;
  GAME.goAdventure = function (...a) {
    const r = ga.apply(this, a);
    try {
      const pr = this.profile, N = this.net;
      if (pr && (pr.lv || 1) >= INV.minLv && invServer() && !(N && N.role === 'guest') && !this.inv) this.invPactDue = performance.now();
    } catch (e) { console.warn('pact', e); }
    return r;
  };
}
// (opened on the first world frame with no other page open: a welcome letter or a login reward goes first)
{
  const uw = updateWorldScene;
  updateWorldScene = dt => {
    const G = window.GAME;
    try {
      if (G && G.invPactDue && G.scene === 'world' && !G.menu) {
        if (G.inv || performance.now() - G.invPactDue > 120000) G.invPactDue = 0;
        else { G.invPactDue = 0; INV_ART = null; if (G.toasts) G.toasts.length = 0; G.openMenu(invPactMenu()); invSound('drone'); return; }
      }
    } catch (e) { console.warn('pact', e); }
    return uw(dt);
  };
}

// ---------------------------------------------------------------- INVADE (a hub tile, menu type 'invfind')
// (a slim red strip under the hub's bottom row, beside the key hint: a fourth tile in a row squeezed every tile's line to one
// word a line. Down from the bottom row selects it, up goes back; a click or tap anywhere on it chooses it.)
const INV_STRIP = () => ({ x: HUB_L.right.x, y: HUB_L.util.y + HUB_L.util.h + 7, w: HUB_L.right.w - 124, h: 19 });
{
  const base = updateHub;
  updateHub = (game, m, dt) => {
    const S = INV_STRIP();
    if (clicked(S.x, S.y, S.w, S.h)) { mouse.click = false; m.invOn = true; hubChoose(game, 'invade'); return; }
    if (m.invOn) {
      if (hit('ArrowUp', 'KeyW')) { m.invOn = false; return; }
      if (hit('Enter', 'Space', 'KeyJ')) { hubChoose(game, 'invade'); return; }
      if (hit('ArrowDown', 'KeyS', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD')) return;
      if (!mouse.click) return;
      m.invOn = false;
    } else if (m.cur >= 0 && HUB_OPTS[m.cur] && HUB_BTN(m.cur).row === HUB_GRID.length - 1 && hit('ArrowDown', 'KeyS')) { m.invOn = true; return; }
    return base(game, m, dt);
  };
}
{
  const base = drawHub;
  drawHub = (game, m, now) => {
    const c = m.cur; if (m.invOn) m.cur = -1;
    let r; try { r = base(game, m, now); } finally { m.cur = c; }
    try {
      const S = INV_STRIP(), on = !!m.invOn, x = S.x, y = S.y + (on ? -1 : 0);
      ctx.fillStyle = on ? 'rgba(70,10,14,0.95)' : 'rgba(26,6,9,0.9)'; rrect(ctx, x, y, S.w, S.h, 5); ctx.fill();
      ctx.strokeStyle = on ? '#ff5a4a' : 'rgba(176,36,42,0.75)'; ctx.lineWidth = on ? 1.1 : 0.7; rrect(ctx, x + 1.5, y + 1.5, S.w - 3, S.h - 3, 4); ctx.stroke();
      if (!hubFrame(x - 3, y - 3, S.w + 6, S.h + 6, 0.42)) { ctx.strokeStyle = goldFrameGrad(y, S.h); ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, S.w - 1, S.h - 1, 5); ctx.stroke(); }
      const ix = x + 16, iy = y + S.h / 2;
      for (let a = 0; a < Math.PI * 2; a += 0.09) { ctx.fillStyle = '#ff4a3a'; ctx.fillRect(Math.round(ix + Math.cos(a + now / 1500) * 8), Math.round(iy + Math.sin(a + now / 1500) * 3), 1, 1); }
      ctx.fillStyle = '#030204'; ctx.fillRect(Math.round(ix) - 2, Math.round(iy) - 6, 4, 9); ctx.fillStyle = '#ff2a24'; ctx.fillRect(Math.round(ix) - 1, Math.round(iy) - 4, 1, 1); ctx.fillRect(Math.round(ix) + 1, Math.round(iy) - 4, 1, 1);
      if (on) goldText('INVADE', x + 34 + goldTextW('INVADE', 9) / 2, iy + 0.5, 9, { spacing: 1, glow: 'rgba(255,74,58,0.7)' });
      else text('INVADE', x + 34, iy + 0.5, '#ff8a7a', 9, 'left');
      text('Cross into a hunter\'s world and claim victory', x + 34 + (on ? goldTextW('INVADE', 9) + 6 : textW('INVADE', 9)) + 10, iy + 0.5, on ? '#ffe0d8' : '#c9a8a0', 7, 'left', false);
    } catch (e) {}
    return r;
  };
}
{
  const hc = hubChoose;
  hubChoose = (game, id) => {
    if (id !== 'invade') return hc(game, id);
    if ((game.profile.lv || 1) < INV.minLv) { game.toast(`Invasions open at Lv ${INV.minLv}`, '#ffb07a'); return; }
    if (!invServer()) { game.toast('Invading needs a game server (SETTINGS > GAME SERVER)', '#ffd27a'); return; }
    game.openMenu(invFindMenu(game));
  };
}
function invFindMenu(game) { const m = { type: 'invfind', t: 0, msg: '', state: 'look' }; invSearch(game, m); return m; }
function invSearch(game, m) {
  m.state = 'look'; m.msg = ''; m.t = 0;
  netApi('invfind?lv=' + (game.profile.lv || 1), undefined).then(r => {
    if (game.menu !== m) return;
    m.state = 'found'; m.found = r; m.t = 0;
    invSound('arrive');
  }).catch(() => { if (game.menu !== m) return; m.state = 'none'; m.t = 0; });
}
function updateInvFind(game, m, dt) {
  m.t += dt;
  if (m.state === 'found') {
    if (m.t > 1600 && !m.gone) { m.gone = true; game.save(); location.href = `index.html?join=${m.found.room}&seed=${m.found.seed}&inv=1`; }
    return;
  }
  if (hit('Escape')) { game.closeMenu(); return; }
  if (m.state === 'none' && (hit('Enter', 'Space', 'KeyJ') || mouse.click)) { mouse.click = false; invSearch(game, m); }
}
function drawInvFind(game, m, now) {
  ctx.fillStyle = 'rgba(4,1,4,0.94)'; ctx.fillRect(0, 0, VW, VH);
  const cx = VW / 2, cy = VH / 2 - 20;
  ctx.save(); ctx.imageSmoothingEnabled = false;
  const pulse = 0.55 + 0.25 * Math.sin(now / 700);
  for (let a = 0; a < Math.PI * 2; a += 0.02) { ctx.fillStyle = `rgba(255,74,58,${pulse})`; ctx.fillRect(Math.round(cx + Math.cos(a + now / 4000) * 46), Math.round(cy + Math.sin(a + now / 4000) * 14), 1, 1); }
  for (let a = 0; a < Math.PI * 2; a += 0.03) { ctx.fillStyle = 'rgba(176,20,30,0.8)'; ctx.fillRect(Math.round(cx + Math.cos(a - now / 3000) * 34), Math.round(cy + Math.sin(a - now / 3000) * 10), 1, 1); }
  ctx.restore();
  text('INVADE', cx, 64, '#ff4a3a', 16);
  if (m.state === 'look') { text('Searching for a world to cross into', cx, cy + 40, '#e8d8d0', 9); for (let i = 0; i <= Math.floor(now / 400) % 3; i++) { ctx.fillStyle = '#ff8a7a'; ctx.fillRect(cx - 4 + i * 4, cy + 52, 2, 2); } }
  else if (m.state === 'found') { text(`A world has opened: ${m.found.name || 'a hunter'} (Lv ${m.found.lv || '?'})`, cx, cy + 40, '#ffe0d0', 9); text('Crossing over…', cx, cy + 56, '#ff8a7a', 8); }
  else { text('No world is open to invaders right now.', cx, cy + 40, '#e8d8d0', 9); text('Hunters open their worlds when they sign the Pact of the Gods.', cx, cy + 54, '#c9a8a0', 7.5); text('Enter: search again · Esc: back', cx, cy + 74, '#9a8a88', 7.5); }
  text('Win and claim gold, ranked points and an invasion seal · lose and you keep everything', cx, VH - 22, '#8a7a78', 7);
}
MAIN_MENU_UPDATE.invfind = (g, m2, d) => updateInvFind(g, m2, d);
MAIN_MENU_DRAW.invfind = (g, m2, t) => drawInvFind(g, m2, t);
// ---------------------------------------------------------------- in the world: the circle and beam, the HUD, the radar, the halo
{
  const base = drawNetDuelRing;
  drawNetDuelRing = (game, now) => {
    const D = invLive(game); if (!D) return base(game, now);
    if (D.phase !== 'fall' && !(D.phase === 'fight' && D.t > INV.time - 1500)) return;
    const x = D.land.x, gy = D.land.y, k = D.phase === 'fall' ? Math.min(1, D.fallT / 500) : Math.max(0, (D.t - (INV.time - 1500)) / 1500), sy = gy - INV.fallZ - 22;
    ctx.save(); ctx.globalAlpha = Math.max(0.15, k);
    for (let yy = -14; yy <= 14; yy++) for (let xx = -50; xx <= 50; xx++) { const d = (xx * xx) / 2500 + (yy * yy) / 196; if (d < 1 && BY4[(Math.round(sy) + yy) & 3][(x + xx) & 3] < Math.floor((1 - d) * 7)) { ctx.fillStyle = '#6a0c1c'; ctx.fillRect(Math.round(x + xx), Math.round(sy + yy), 1, 1); } }
    for (let yy = Math.round(sy) + 4; yy < gy; yy++) { const t = (yy - sy) / (gy - sy), wd = 24 * (1 - t) + 8 * t; for (let xx = Math.round(-wd); xx <= Math.round(wd); xx++) { const core = Math.abs(xx) < wd * 0.35; if (BY4[yy & 3][(x + xx) & 3] < (core ? 7 : 3)) { ctx.fillStyle = core ? '#ff4a3a' : '#b01828'; ctx.fillRect(Math.round(x + xx), yy, 1, 1); } } }
    for (let a = 0; a < Math.PI * 2; a += 0.01) { ctx.fillStyle = '#ff4a3a'; ctx.fillRect(Math.round(x + Math.cos(a) * 42), Math.round(sy + Math.sin(a) * 11), 1, 1); ctx.fillRect(Math.round(x + Math.cos(a) * 41), Math.round(sy + Math.sin(a) * 10.7), 1, 1); }
    for (let a = 0; a < Math.PI * 2; a += 0.016) { ctx.fillStyle = '#b0141e'; ctx.fillRect(Math.round(x + Math.cos(a) * 32), Math.round(sy + Math.sin(a) * 8), 1, 1); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ctx.fillStyle = '#ffd0a0'; ctx.fillRect(Math.round(x + Math.cos(a) * 37), Math.round(sy + Math.sin(a) * 9.5), 1, 1); }
    for (let a = 0; a < Math.PI * 2; a += 0.015) { ctx.fillStyle = '#ff4a3a'; ctx.fillRect(Math.round(x + Math.cos(a) * 30), Math.round(gy + Math.sin(a) * 9), 1, 1); }
    ctx.restore();
  };
}
// the opponent: who they are on this screen
function invFoe(game) {
  const D = invLive(game), w = game.world; if (!D || !w) return null;
  if (game.net.role === 'host') return netGuestActor(w, D.b);
  return w.actors.find(a => a.netWho === 'h' && !a.remove) || null;
}
{
  const base = drawNetDuelHud;
  drawNetDuelHud = (game, now) => {
    const D = invLive(game); if (!D) return base(game, now);
    const me = game.net.role === 'host' ? 'h' : 'i', mm = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const x = VW / 2, y = VH - 92, w = 220;
    ctx.fillStyle = 'rgba(10,3,6,0.82)'; rrect(ctx, x - w / 2, y - 9, w, 28, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(255,74,58,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, x - w / 2 + 0.4, y - 8.6, w - 0.8, 27.2, 4); ctx.stroke();
    if (D.phase === 'fall') { text(D.ilv ? `${D.name} IS COMING DOWN…` : 'A RIVAL IS COMING…', x, y + 5, '#ff8a7a', 9); return; }
    if (D.phase === 'over') {
      const won = (D.winner === 'h') === (me === 'h');
      text(won ? (me === 'h' ? 'YOU SURVIVED' : 'VICTORY CLAIMED') : (me === 'h' ? 'YOU WERE BEATEN' : 'YOUR INVASION FAILED'), x, y + 1, won ? '#ffd76a' : '#ff8a7a', 10);
      text(D.why || '', x, y + 12, '#c9b0a8', 7);
      return;
    }
    text(`${D.host}`, x - w / 2 + 8, y - 1, '#ffd76a', 7.5, 'left'); text(`${D.name}`, x + w / 2 - 8, y - 1, '#ff8a7a', 7.5, 'right');
    text(mm(Math.max(0, Math.ceil(D.t / 1000))), x, y - 1, D.t < 30000 ? '#ff6a5a' : '#ffe9d8', 9);
    const tot = D.dmg.h + D.dmg.i, bw = w - 16, hw = tot > 0 ? Math.round(bw * D.dmg.h / tot) : Math.round(bw / 2);
    ctx.fillStyle = '#3a2e1a'; ctx.fillRect(x - w / 2 + 8, y + 8, bw, 4);
    ctx.fillStyle = '#ffd76a'; ctx.fillRect(x - w / 2 + 8, y + 8, hw, 4); ctx.fillStyle = '#e83a3a'; ctx.fillRect(x - w / 2 + 8 + hw, y + 8, bw - hw, 4);
    text(`damage ${D.dmg.h}`, x - w / 2 + 8, y + 16, '#d8c8b0', 7, 'left'); text(`${D.dmg.i} damage`, x + w / 2 - 8, y + 16, '#d8b0a8', 7, 'right');
  };
}
// the pact's mark beside your health while your world is open
{
  const base = drawHUD;
  drawHUD = (a, slot, now, ...rest) => {
    const r = base(a, slot, now, ...rest), game = window.GAME;
    try {
      if (slot === 0 && game && game.inv && a === (game.world && game.world.player) && !game.menu) {
        const x = 186, y = 9, lit = !!invLive(game);
        ctx.fillStyle = 'rgba(10,3,6,0.85)'; rrect(ctx, x - 2, y - 2, 40, 12, 3); ctx.fill();
        ctx.fillStyle = '#2a0608'; ctx.fillRect(x + 1, y + 1, 9, 6); ctx.fillStyle = lit ? '#ff4a3a' : '#c0242a'; ctx.fillRect(x + 2, y + 2, 7, 4); ctx.fillStyle = '#060002'; ctx.fillRect(x + 5, y + 2, 1, 4); ctx.fillStyle = '#ffd0c0'; ctx.fillRect(x + 6, y + 2, 1, 1);
        text('PACT', x + 24, y + 4, lit ? '#ff8a7a' : '#d88a80', 7);
      }
    } catch (e) {}
    return r;
  };
}
{
  const base = drawRadar;
  drawRadar = (world, now) => {
    const r = base(world, now);
    try {
      const G = window.GAME, D = invLive(G); if (!D || D.phase === 'over' || G.world !== world || G.menu || (typeof SET !== 'undefined' && SET.radar === false)) return r;
      const f = invFoe(G), p = world.player; if (!f || !p || !world.overworld) return r;
      const { x: cx, y: cy } = RADAR.at(), RR = RADAR.r, k = RR / RADAR.range;
      let dx = (f.x - p.x) * k, dy = (f.y - p.y) * k; const d = Math.hypot(dx, dy); if (d > RR - 4) { dx *= (RR - 4) / d; dy *= (RR - 4) / d; }
      resetView(); const s = 3 + (Math.sin(now / 500) > 0 ? 1 : 0);
      ctx.fillStyle = '#1a0204'; ctx.fillRect(Math.round(cx + dx - s / 2 - 1), Math.round(cy + dy - s / 2 - 1), s + 2, s + 2);
      ctx.fillStyle = INV.col; ctx.fillRect(Math.round(cx + dx - s / 2), Math.round(cy + dy - s / 2), s, s);
    } catch (e) {}
    return r;
  };
}
// THE GODS' BLESSING: a gold halo over the hero (seen by everyone online: the halo comes from the hero's own save) and +5% stats
{
  const base = makePlayerActor;
  makePlayerActor = (pr, ...rest) => { const a = base(pr, ...rest); try { const b = invBlessed(pr); if (b) a.invBless = b; } catch (e) {} return a; };
}
{
  const base = profileStats;
  profileStats = (pr, ...rest) => {
    const st = base(pr, ...rest);
    if (st && invBlessed(pr)) { for (const k of ['hp', 'mp', 'atk', 'def']) if (typeof st[k] === 'number') st[k] = Math.round(st[k] * 1.05); }
    return st;
  };
}
{
  const base = drawActor;
  drawActor = (a, now, opts) => {
    const r = base(a, now, opts);
    if (a && a.invBless && a.kind === 'player' && !a.dead && !a.driving) {
      try {
        const n = a.invBless, hx = Math.round(a.x), hy = Math.round(a.y - (a.z || 0) - (a.h || 30) - 1);
        for (let i = 0; i < n; i++) {
          const rx = 7 - i, ry = 2.2, oy = hy - i * 4;
          ctx.fillStyle = 'rgba(40,24,0,0.55)';
          for (let t = 0; t < 40; t++) { const ang = t / 40 * Math.PI * 2; ctx.fillRect(Math.round(hx + Math.cos(ang) * rx), Math.round(oy + Math.sin(ang) * ry) + 1, 1, 1); }
          for (let t = 0; t < 40; t++) { const ang = t / 40 * Math.PI * 2, sh = (Math.sin(ang * 2 + now / 700) + 1) / 2; ctx.fillStyle = sh > 0.75 ? '#fff3c0' : sh > 0.35 ? '#ffd23f' : '#c8961e'; ctx.fillRect(Math.round(hx + Math.cos(ang) * rx), Math.round(oy + Math.sin(ang) * ry), 1, 1); }
        }
      } catch (e) {}
    }
    return r;
  };
}
// the blessed card: a gold rim and a small star on its face
{
  const base = drawCardFront;
  drawCardFront = (c, x, y, w, h, ...rest) => {
    const r = base(c, x, y, w, h, ...rest);
    if (c && c.godBless) { try { ctx.save(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); ctx.fillStyle = '#fff3c0'; ctx.fillRect(Math.round(x + w - 5), Math.round(y + 3), 2, 2); ctx.restore(); } catch (e) {} }
    return r;
  };
}
// the two MYTHIC titles
{
  const add = (id, name, how, prog) => { if (TITLE_BY[id]) return; const t = { id, name, tier: 5, how, prog }; TITLE_LIST.push(t); TITLE_BY[id] = t; };
  add('godsurvivor', 'God-Blessed Survivor', 'Survive 100 invasions (the Pact of the Gods)', pr => [invPr(pr).survived || 0, INV.goal]);
  add('godinvader', 'God-Blessed Invader', 'Claim 100 victories as an invader', pr => [invPr(pr).wins || 0, INV.goal]);
  TITLE_PASSIVES.godsurvivor = ['hide', 'regen', 'barrier', 'last', 'brutal', 'crit'];
  TITLE_PASSIVES.godinvader = ['brutal', 'crit', 'vamp', 'swift', 'frenzy', 'unstop'];
}

// ---------------------------------------------------------------- sound: a low drone, a heartbeat, the landing thud (Web Audio,
// quiet, through the effects bus like every other effect)
function invSound(kind) {
  try {
    const A = SFX.audio(); if (!A) return; const ac = A.ac, t0 = ac.currentTime, out = A.fx;
    const tone = (f0, f1, dur, vol, type, at = 0) => {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine';
      o.frequency.setValueAtTime(f0, t0 + at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + at + dur);
      g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(vol, t0 + at + Math.min(0.08, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
      o.connect(g); g.connect(out); o.start(t0 + at); o.stop(t0 + at + dur + 0.05);
    };
    const beat = at => { tone(70, 48, 0.18, 0.22, 'sine', at); tone(62, 44, 0.16, 0.16, 'sine', at + 0.24); };
    if (kind === 'drone') { tone(55, 52, 4.2, 0.07, 'sawtooth'); tone(82, 79, 4.2, 0.04, 'sine'); beat(1.2); beat(2.2); beat(3.2); }
    else if (kind === 'arrive') { tone(220, 110, 1.4, 0.05, 'triangle'); beat(0.3); beat(1.1); }
    else if (kind === 'land') { tone(90, 38, 0.5, 0.25, 'sine'); tone(140, 60, 0.3, 0.06, 'triangle', 0.02); }
    else if (kind === 'seal') { tone(110, 55, 1.2, 0.08, 'sawtooth'); beat(0.4); }
    else if (kind === 'win') { tone(392, 392, 0.5, 0.06, 'triangle'); tone(523, 523, 0.7, 0.05, 'triangle', 0.18); }
    else if (kind === 'lose') { tone(196, 98, 1.0, 0.06, 'triangle'); }
  } catch (e) {}
}
