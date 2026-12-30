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
// THE SEARCH STARTS OFF (2026-12-08, the user: "as soon as i got on invade was active, turn it off, i want to manually do it"):
// HUNT IN THE BACKGROUND (pr.pact.seek) used to stay on in the save, so it began looking the moment the game opened. Now it only
// lasts while the game stays open: invSeekSet marks this run in sessionStorage (it lives through a crossing and the way back,
// which reload the page, but not through closing the game or the app). A save that still says seek with no such mark is put
// back to off the first time it is looked at here.
const INV_SEEK_RUN = 'zch_seek_run', INV_SEEK_SEEN = new WeakSet();
const invSeekThisRun = () => { try { return sessionStorage.getItem(INV_SEEK_RUN) === '1'; } catch (e) { return false; } };
const invPr = pr => {
  const P = pr.pact || (pr.pact = { survived: 0, wins: 0, fights: 0, seals: 0 });
  if (P.seek && !INV_SEEK_SEEN.has(P)) { INV_SEEK_SEEN.add(P); if (!invSeekThisRun()) P.seek = false; }
  return P;
};
// (2026-12-07) who you are to the server's line and to CROSS BACK: a seeker id for this page, a crossing id kept in the save
const INV_SID = 's' + Math.random().toString(36).slice(2, 12);
function invCid(pr) { const P = invPr(pr); if (!P.cid) P.cid = 'c' + Math.random().toString(36).slice(2, 14); return P.cid; }
const invServer = () => !window.ZCH_STATIC || (typeof srvBase === 'function' && !!srvBase());
// the hunt on now: an online invader's (game.net.duel) or a Fallen Champion's (game.invChamp, no network needed)
const invLive = game => { if (!game) return null; const D = game.net && game.net.duel; if (D && D.inv) return D; const C = game.invChamp; return C && C.inv ? C : null; };
// FALLEN CHAMPIONS (2026-12-02, the user: "The God of War is sending Fallin Champions"): while your pact is open, out in the
// wilds (not a town), not resting, the game rolls once a minute (1 in 6, never in the first 2 minutes of the pact). A computer
// hero built like you (your level +-2, your cards' rank, your league's arena skill) drops from the sky circle and hunts you under
// the same rules. Smaller pay than a real player; it counts toward the 100 survived. Works offline too (no game server).
INV.champ = { roll: 60000, chance: 1 / 6, grace: 120000, gold: lv => 20 + lv * 3, rp: 5, near: 110, far: 1400, lost: 20000, stuck: 1600, sharper: 0.4 };
// (sharper: a champion fights 0.4 better than an arena rival of your league; at the Rookie league's 0.6 it barely struck back)
// (2026-12-02, BUILD IT: powMin / powMax, how far its strength follows your build's power; hpMin, no champion while you are
// under 60% HP; bossGap, none with a boss or Guardian this near; omen, the 5 s warning before it falls)
Object.assign(INV.champ, { powMin: 0.7, powMax: 1.35, hpMin: 0.6, bossGap: 600, miniGap: 220, omen: 5000 });
// (2026-12-04, the user: "offline invaders are weak ... they should scale with the players stats". Its HP and attack only
// followed the square root of your power against its own, 1.16x at most, and nothing else of yours. Now it MIRRORS your hero as
// it stands, gear, titles and blessings included: mirror is how much of each of your stats it takes; skillMin, the least
// fighting sense it has, whatever your league; gentle, how much softer it is after two champions in a row beat you.)
Object.assign(INV.champ, { mirror: { hp: 1.05, atk: 1, def: 1, crit: 1, spd: 1, mp: 1, spellAmp: 1, cdr: 1 }, skillMin: 1.2, gentle: 0.9 });
// HALF A HUNTER (2026-12-21, the user said BUILD IT to "when playing invasion offline make the fallen appear more frequent and
// make it count for .5 of a real person"). With the pact sealed OFFLINE (game.inv.offline) the once-a-minute roll is offMul times
// as likely (1 in 6 becomes 1 in 2; a Blood Moon's 1 in 3 becomes certain) and the quiet start is offGrace (1 minute, not 2).
// worth: every Fallen Champion, online or offline, counts half a living invader: invasions, survived (the 100 goal, the
// milestone titles, the Seal Armoury letter), the WINS total and the board (posted rounded down). rp went 5 -> 8 (half of 15,
// rounded up); seals are 1, then 2, then 1 ... (half of 3 on average, champSeal); gold was already half.
Object.assign(INV.champ, { offMul: 3, offGrace: 60000, worth: 0.5, rp: 8 });
// a count that can hold a half: 12 or 12.5
const invNum = n => { n = n || 0; return Number.isInteger(n) ? String(n) : n.toFixed(1); };
// (grace, 2026-12-03: how long a silent player is waited for before the hunt counts them as gone; quiet: after this long
// without the host's world, the invader's screen says it is reconnecting)
INV.grace = 15000; INV.quiet = 3000;
const INV_CHAMP_FIRST = ['Aldric', 'Garrow', 'Kaedra', 'Sevrin', 'Morwen', 'Talos', 'Ysolde', 'Brannoch', 'Veyla', 'Corvin', 'Ilsabet', 'Dagran', 'Ruthe', 'Osric', 'Maelis', 'Thorne'];
const INV_CHAMP_EPI = ['the Oathless', 'the Unburied', 'Ashborn', 'Coldmarch', 'of the Last Siege', 'the Hollow Crown', 'Emberfall', 'the Ninefold', 'the Broken Banner', 'Gravewalker', 'the Red Vow', 'of the Ashen Field'];
// THE GOD OF WAR speaks: a short strip above the hunt timer (5 s), a different line for a champion and for a living player
const INV_GOD = {
  champ: '"Rise, fallen one. Bring me this hunter\'s strength."',
  player: '"A living hunter walks into your world. Show me who is worthy."',
  champLost: '"Enough. Return to the dust, champion."',
  champWon: '"You fell. Rest, hunter. I will send another."',
  playerLost: '"You held your ground. I am watching you."',
  playerWon: '"The living took this one. Rise, and be ready."',
};
// the Fallen Champion's look (the user picked A, "Ember"): the hero sprite burnt to embers, a thin red rim (one drop-shadow only:
// the frames go through drawFiltered's cache, see Umbra's lag fix in shadowself.js)
const INV_CHAMP_FILTER = 'sepia(1) hue-rotate(-38deg) saturate(3.2) brightness(0.85) contrast(1.2) drop-shadow(0 0 2px #ff2a1a)';
// how blessed a hero is: 1 for one hundred (survived or won), 2 for both
const invBlessed = pr => { const P = pr && pr.pact; return P ? (P.survived >= INV.goal ? 1 : 0) + (P.wins >= INV.goal ? 1 : 0) : 0; };
const BY4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

// ---------------------------------------------------------------- the server side of the pact (host)
// not open to a new invader: mid-hunt, resting after one, or indoors (an invader can only land out in the world)
const invBusy = game => { const w = game.world, I = game.inv; return !!invLive(game) || !!game.omg || (I && performance.now() < I.coolUntil) || game.scene !== 'world' || !w || !w.overworld || !!w.interior; };
function invAnnounce(game) {
  const N = game.net, I = game.inv; if (!N || N.role !== 'host' || !I) return;
  const busy = invBusy(game);
  I.sentBusy = busy; I.sentAt = performance.now();
  netApi('invopen?room=' + N.room, { lv: game.profile.lv || 1, name: netName(game.profile), seed: WORLD_SEED, busy, cid: invCid(game.profile) }).catch(() => {});
}
// THE CHAMPIONS' CLOCK (2026-12-19, tester: "offline invaders never come"). The 2-minute grace (champAt), the once-a-minute roll
// (rollT) and the rest after a hunt (coolUntil) lived on game.inv, and a new game.inv is made on every mode change, every 20 s
// while an ONLINE pact can't reach the game server, and when the room is lost, so the grace began again and never ended. They
// live on game.invClock now, kept for the whole trip (the hub and the title clear it); invFresh makes each new game.inv with
// the rest still owed and the invaders already met, and invKeep saves them as the old one goes.
function invClock(game) { return game.invClock || (game.invClock = { champAt: null, rollT: 0, coolUntil: 0, done: new Set() }); }
function invKeep(game) { const I = game.inv; if (!I) return; const C = invClock(game); C.coolUntil = Math.max(C.coolUntil || 0, I.coolUntil || 0); if (I.done) C.done = I.done; }
function invFresh(game, o) { const C = invClock(game); return Object.assign({ open: true, mine: false, coolUntil: C.coolUntil > performance.now() ? C.coolUntil : 0, done: C.done }, o); }
// (quiet: the saved choice put back at the start of an ADVENTURE, with no sound or toast)
function invOpen(game, quiet) {
  invKeep(game);
  const pr = game.profile; game.inv = invFresh(game);
  const sealed = () => { invAnnounce(game); if (quiet) return; invSound('seal'); game.toast('The pact is sealed. Rival hunters may cross into your world', INV.col); };
  // (no game server: only the God of War's Fallen Champions can come, 2026-12-02)
  const alone = msg => { game.inv.offline = true; if (quiet) return; invSound('seal'); game.toast(msg, INV.col); };
  if (game.net && game.net.role === 'host') { sealed(); return; }
  if (game.net) { game.inv = null; return; }
  if (!invServer()) { alone("The pact is sealed. Offline, only the God of War's Fallen Champions can come"); return; }
  netDataPaths();
  netApi('host', { seed: WORLD_SEED, profile: pr }).then(r => {
    if (!game.inv) { netApi('leave?room=' + r.room, {}).catch(() => {}); return; }
    game.net = { role: 'host', room: r.room, guests: {}, sendT: 0, pollT: 0, helloT: 0, busy: false, hbusy: false };
    game.inv.mine = true;
    addEventListener('pagehide', () => { if (game.net && game.net.room === r.room) navigator.sendBeacon(srvUrl('net/' + netKeyed('leave?room=' + r.room))); });
    sealed();
  }).catch(() => {
    if (!game.inv) return;
    alone("The game server did not answer: only the God of War's Fallen Champions can come");
    // (2026-12-08: an ONLINE pact tries again every 20 s instead of staying champions-only for the whole trip; quiet, no toasts)
    const I = game.inv;
    setTimeout(() => { if (game.inv === I && I.offline && !game.net && game.scene === 'world' && invPr(game.profile).mode === 'on' && !invLive(game)) invOpen(game, true); }, 20000);
  });
}
// the trip is over (the hub, the title): the world is closed to invaders, and the room too if the pact opened it and no friend is in
function invShut(game) {
  const I = game.inv, N = game.net; if (!I) return; invKeep(game); game.inv = null;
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
  Object.assign(a, { invader: true, team: 1, coop2: true, pvp: 1, marker: INV.col, label: D && D.champ ? D.name : 'Invader', driving: null });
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
  invGod(game, 'player');
  return true;
}
// news of the hunt: shared with online friends when there are any, else a toast
function invNews(game, s) { if (game.net && typeof netDuelNews === 'function') netDuelNews(game, s); else game.toast(s, '#ffd27a'); }
// the opponent's body in the host's world: the champion, or the invader's actor
function invFoeActor(game, D) {
  const W = D.world || game.world; if (!W || !W.actors) return null;
  return D.champ ? W.actors.find(a => a.invChampId === D.id && !a.remove) || null : netGuestActor(W, D.b);
}

// ---------------------------------------------------------------- FALLEN CHAMPIONS (host, online or not)
let INV_CHAMP_SEQ = 0;
// a champion built like you: your level, your deck's best card rank, every stat point spent evenly (its stats then mirror yours)
function invChampProfile(pr) {
  const cls = pick(CLASS_PICKS()), deck = new Set(pr.deck || []), tiers = (pr.cards || []).filter(c => deck.has(c.uid)).map(c => c.tier || 0);
  const tier = clamp(tiers.length ? Math.max(...tiers) : Math.floor((pr.lv || 1) / 10), 0, 9);
  const P = randomProfile(cls, tier); P.lv = clamp(pr.lv || 1, 1, LV_TOP);
  const total = (P.lv - 1) * POINTS_PER_LV; P.attr = {}; let left = total;
  ATTRS.forEach((A, i) => { const n = i === ATTRS.length - 1 ? left : Math.floor(total / ATTRS.length); P.attr[A.id] = n; left -= n; });
  const first = pick(INV_CHAMP_FIRST);
  P.look = Object.assign({}, P.look, { name: first });
  return { P, name: `${first} ${pick(INV_CHAMP_EPI)}` };
}
function invChampStart(game) {
  const w = game.world, p = w && w.player;
  if (!p || p.dead || !w.overworld || w.interior || w.cave || w.rift || invLive(game) || (game.net && game.net.duel)) return false;
  const pr = game.profile, PP = invPr(pr), C = invChampProfile(pr), at = invLanding(w, p), a = makePlayerActor(C.P, 1, at.x, at.y);
  const id = 1e6 + (++INV_CHAMP_SEQ), L = typeof leagueOf === 'function' && typeof pvpOf === 'function' ? leagueOf(pvpOf(pr).sn > 0 ? Math.max(pvpOf(pr).rp || 0, pvpOf(pr).best || 0) : pvpOf(pr).rp || 0) : 0;   // (a new ranked season does not make the champions easier)
  // (after two champions in a row beat you, the next is a little gentler: a hidden count, never shown)
  const gentle = (PP.champLoss || 0) >= 2;
  const D = { id, inv: true, champ: true, a: 'h', b: 'champ', phase: 'fall', t: INV.time, fallT: 0, land: { x: Math.round(at.x), y: Math.round(at.y) }, dmg: { h: 0, i: 0 }, name: C.name, host: netName(pr), ilv: C.P.lv, hlv: pr.lv || 1, skill: Math.max(INV.champ.skillMin - (gentle ? 0.2 : 0), Math.min(2, (typeof cpuSkillFor === 'function' ? cpuSkillFor(L) : 0.6) + INV.champ.sharper - (gentle ? 0.2 : 0))) };
  for (const [k, v] of [['world', w], ['pos', { x: p.x, y: p.y }], ['hp', {}]]) Object.defineProperty(D, k, { value: v, writable: true, enumerable: false });
  game.invChamp = D;
  invFlags(a, D); Object.assign(a, { invChampId: id, invCpu: true, z: INV.fallZ, vz: 0, invArrive: INV.fall, invuln: INV.fall + 1500, dir: 2 });
  // (as strong as you: every stat mirrors your hero's own, as it stands now; a little softer after two losses in a row)
  try { invChampMirror(a, p, gentle ? INV.champ.gentle : 1); D.pow = Math.round(a.maxHp / Math.max(1, p.maxHp) * 100) / 100; } catch (e) { console.warn('champion mirror', e); }
  w.actors.push(a);
  p.duelId = id; p.duelLive = false;
  if (game.inv) invAnnounce(game);
  invSound('arrive');
  invNews(game, `The God of War sends a Fallen Champion: ${D.name} (Lv ${D.ilv})`);
  invGod(game, 'champ');
  return true;
}
// the champion takes your hero's stats (INV.champ.mirror of each), times k
function invChampMirror(a, p, k) {
  const M = INV.champ.mirror, num = v => typeof v === 'number' && isFinite(v);
  if (num(p.maxHp)) a.maxHp = a.hp = Math.max(1, Math.round(p.maxHp * M.hp * k));
  if (num(p.maxMp)) a.maxMp = a.mp = Math.max(1, Math.round(p.maxMp * M.mp));
  for (const s of ['atk', 'def']) if (num(p[s])) a[s] = Math.max(1, Math.round(p[s] * M[s] * k));
  for (const s of ['crit', 'spd', 'spellAmp', 'cdr']) if (num(p[s])) a[s] = p[s] * M[s];
}
// a quiet moment only: no zone event on, and the hero not hurt
// (2026-12-20, the user: "remove chapion boss restriction also": a boss, Guardian or mini boss nearby no longer keeps a Fallen
// Champion away; INV.champ.bossGap and miniGap are left unused)
function invChampCalm(game) {
  const w = game.world, p = w && w.player; if (!p) return false;
  return !(w.event || game.omg || p.hp < p.maxHp * INV.champ.hpMin);
}
// once a minute, out in the wilds with the pact open and nothing else going on: 1 in 6. Then 5 s of warning (the omen) first.
// (the practice hunt, FACE A CHAMPION on the INVADE screen, was removed 2026-12-04 at the user's word)
function invChampFrame(game, dt) {
  if (!game || game.scene !== 'world') return;
  const D = game.invChamp;
  if (D) { if (!(game.net && game.net.duel && game.net.duel.inv)) invTick(game, game.world, dt, D); return; }
  const I = game.inv, w = game.world, p = w && w.player, now = performance.now();
  if (game.invOmen) { invOmenTick(game, dt); return; }
  if (!(I && I.open) || !p || game.menu || (game.net && (game.net.role === 'guest' || game.net.duel))) return;
  // (2026-12-19: the grace and the roll are on the trip's clock, invClock, so a new game.inv no longer starts them again)
  const C = invClock(game);
  if (C.champAt == null) C.champAt = now + (I.offline ? INV.champ.offGrace : INV.champ.grace);
  if (now < C.champAt || now < (I.coolUntil || 0)) return;
  if (p.dead || !w.overworld || w.interior || w.cave || w.rift || inTown(p.x) || !invChampCalm(game)) return;
  if ((C.rollT = (C.rollT || 0) + dt) < INV.champ.roll) return;
  C.rollT = 0;
  if (Math.random() < Math.min(1, INV.champ.chance * (I.offline ? INV.champ.offMul : 1))) invOmenStart(game);
}
// why no champion can come right now, in a few calm words ('' when one may: the pause menu's THE PACT row shows it, 2026-12-19,
// tester: "offline invaders never come"). The same checks as invChampFrame, in the same order (the menu itself left out).
function invChampWhy(game) {
  const I = game && game.inv, w = game && game.world, p = w && w.player, now = performance.now();
  if (!(I && I.open) || !p || invLive(game) || game.invOmen || (game.net && (game.net.role === 'guest' || game.net.duel))) return '';
  const C = invClock(game);
  if (C.champAt != null && now < C.champAt) return I.offline ? 'Champions wait: the first minute' : 'Champions wait: the first 2 minutes';
  if (now < (I.coolUntil || 0)) return 'Champions wait: resting after a hunt';
  if (p.dead) return 'Champions wait: you are down';
  if (!w.overworld || w.interior || w.cave || w.rift) return 'Champions wait: only out in the open';
  if (inTown(p.x)) return 'Champions wait: you are in a town';
  if (w.event) return 'Champions wait: an event is on';
  if (p.hp < p.maxHp * INV.champ.hpMin) return 'Champions wait: your HP is low';
  return '';
}
// THE OMEN (2026-12-02, the user said BUILD IT to "a warning before a champion drops in"): for 5 s the world darkens a little
// and a heartbeat sounds ("The sky darkens... something is coming"). If the moment stops being quiet (a town, an event, a boss
// near, the hero hurt) it lifts and the champion waits for another roll.
function invOmenStart(game) {
  game.invOmen = { t: 0 };
  invSound('drone');
  game.toast('The sky darkens... something is coming', '#ff8a7a');
}
function invOmenTick(game, dt) {
  const O = game.invOmen, w = game.world, p = w && w.player;
  if (!p || p.dead || !w.overworld || w.interior || w.cave || w.rift || inTown(p.x) || !invChampCalm(game)) { game.invOmen = null; return; }
  O.t += dt;
  if (O.t >= INV.champ.omen) { game.invOmen = null; invChampStart(game); }
}
// the champion's moves: the arena's computer player up close (your league's skill), a path round trees and cliffs from afar
function invCpuInput(w, a, dt) {
  const game = window.GAME, D = game && game.invChamp, p = w.player;
  if (!D || D.id !== a.invChampId || D.phase !== 'fight' || a.invDone || !p || p.dead) return NO_INPUT;
  const d = Math.hypot(p.x - a.x, p.y - a.y);
  // (lost or stuck: the champion steps through the shadows to somewhere near you, never on top of you)
  const moved = Math.hypot(a.x - (a.invLastX ?? a.x), a.y - (a.invLastY ?? a.y)); a.invLastX = a.x; a.invLastY = a.y;
  const still = moved < 0.05 * dt / 16 && a.state === 'free';
  a.invStuckT = d > INV.champ.near && still ? (a.invStuckT || 0) + dt : 0;
  a.invFarT = d > INV.champ.far ? (a.invFarT || 0) + dt : 0;
  if (a.invStuckT > INV.champ.stuck || a.invFarT > INV.champ.lost) { invChampStep(w, a, p); return NO_INPUT; }
  // (close by but held up by a tree or a rock: it walks the path round for a moment)
  a.invNearStuck = d > 40 && d <= INV.champ.near && still ? (a.invNearStuck || 0) + dt : 0;
  if (a.invNearStuck > 600) a.invRoundT = 900;
  if (a.invRoundT > 0) { a.invRoundT -= dt; const s = invPathDir(w, a, p, D); return { mx: s.x, my: s.y, atk: false, spell: [false, false, false], fusion: false }; }
  if (d <= INV.champ.near) {
    const keep = game.arena; game.arena = { cpuSkill: D.skill || 1 };
    try { return cpuInput(w, a, p, dt); } finally { game.arena = keep; }
  }
  const s = invPathDir(w, a, p, D);
  return { mx: s.x, my: s.y, atk: false, spell: [false, false, false], fusion: false, dash: d > 220 && Math.random() < 0.004 };
}
function invChampStep(w, a, p) {
  w.rings.push({ x: a.x, y: a.y, r: 22, t: 0, col: INV.col });
  let q = null;
  for (let i = 0; i < 8 && !q; i++) { const ang = Math.random() * Math.PI * 2, c = findOpen(w, p.x + Math.cos(ang) * 150, p.y + Math.sin(ang) * 90); if (Math.hypot(c.x - p.x, c.y - p.y) >= 100 && !w.blocked(c.x, c.y)) q = c; }
  q = q || findOpen(w, p.x + 140, p.y);
  a.x = q.x; a.y = q.y; a.vx = a.vy = 0; a.invStuckT = a.invFarT = 0; a.invLastX = a.x; a.invLastY = a.y;
  w.rings.push({ x: a.x, y: a.y, r: 22, t: 0, col: INV.col });
}
// a walking map toward the host (tiles, breadth first, redrawn every 0.7 s), kept small: the box round you both, 24 tiles spare
function invPathDir(w, a, p, D) {
  const now = performance.now(), ptx = Math.floor(p.x / T), pty = Math.floor(p.y / T);
  let F = D.flow;
  if (!F || now - F.at > 700 || Math.abs(F.tx - ptx) + Math.abs(F.ty - pty) > 2 || a.x < F.x0 * T || a.x >= (F.x0 + F.W) * T || a.y < F.y0 * T || a.y >= (F.y0 + F.H) * T) {
    F = null;
    const B = w.bounds || { x0: 0, y0: 0, x1: 1e9, y1: 1e9 };
    const x0 = Math.max(Math.floor(B.x0 / T), Math.floor(Math.min(a.x, p.x) / T) - 24), x1 = Math.min(Math.ceil(B.x1 / T), Math.ceil(Math.max(a.x, p.x) / T) + 24);
    const y0 = Math.max(Math.floor(B.y0 / T), Math.floor(Math.min(a.y, p.y) / T) - 24), y1 = Math.min(Math.ceil(B.y1 / T), Math.ceil(Math.max(a.y, p.y) / T) + 24);
    const W = x1 - x0, H = y1 - y0;
    if (W > 0 && H > 0 && W * H <= 36000) {
      const pass = new Uint8Array(W * H), dist = new Int16Array(W * H).fill(-1), q = new Int32Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) pass[y * W + x] = w.blocked((x0 + x) * T + T / 2, (y0 + y) * T + T / 2) ? 0 : 1;
      const sx = ptx - x0, sy = pty - y0;
      if (sx >= 0 && sy >= 0 && sx < W && sy < H) {
        let h = 0, t = 0; dist[sy * W + sx] = 0; q[t++] = sy * W + sx;
        while (h < t) {
          const i = q[h++], x = i % W, y = (i - x) / W, nd = dist[i] + 1;
          if (x > 0 && pass[i - 1] && dist[i - 1] < 0) { dist[i - 1] = nd; q[t++] = i - 1; }
          if (x < W - 1 && pass[i + 1] && dist[i + 1] < 0) { dist[i + 1] = nd; q[t++] = i + 1; }
          if (y > 0 && pass[i - W] && dist[i - W] < 0) { dist[i - W] = nd; q[t++] = i - W; }
          if (y < H - 1 && pass[i + W] && dist[i + W] < 0) { dist[i + W] = nd; q[t++] = i + W; }
        }
      }
      F = { at: now, tx: ptx, ty: pty, x0, y0, W, H, pass, dist };
    }
    D.flow = F || { at: now, tx: ptx, ty: pty, x0: 0, y0: 0, W: 0, H: 0, none: true };
  }
  const straight = () => ({ x: Math.abs(p.x - a.x) > 3 ? Math.sign(p.x - a.x) : 0, y: Math.abs(p.y - a.y) > 3 ? Math.sign(p.y - a.y) : 0 });
  if (!F || F.none) return straight();
  const cx = Math.floor(a.x / T) - F.x0, cy = Math.floor(a.y / T) - F.y0, W = F.W, H = F.H, at = (x, y) => x >= 0 && y >= 0 && x < W && y < H ? F.dist[y * W + x] : -1;
  const here = at(cx, cy); if (here < 0) return straight();
  let best = null, bd = here;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    // (a corner is cut only when both sides of it are open)
    if (dx && dy && (at(cx + dx, cy) < 0 || at(cx, cy + dy) < 0)) continue;
    const v = at(cx + dx, cy + dy); if (v >= 0 && v < bd) { bd = v; best = [dx, dy]; }
  }
  if (!best) return straight();
  const gx = (F.x0 + cx + best[0]) * T + T / 2, gy = (F.y0 + cy + best[1]) * T + T / 2;
  return { x: Math.abs(gx - a.x) > 2 ? Math.sign(gx - a.x) : 0, y: Math.abs(gy - a.y) > 2 ? Math.sign(gy - a.y) : 0 };
}
{
  const base = stepWorld;
  stepWorld = (w, dt, inputFor) => base(w, dt, a => a && a.invCpu ? invCpuInput(w, a, dt) : inputFor(a));
}
// the champion looks burnt to embers, with a thin red rim
{
  const af = actorFilter;
  actorFilter = a => a && a.invChampId ? INV_CHAMP_FILTER : af(a);
}
// the God of War's line: what it says, shown for 5 s
function invGod(game, key) { if (INV_GOD[key]) game.invGodLine = { s: INV_GOD[key], at: performance.now() }; }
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
  // (a champion's hunt is ticked by invChampFrame, so an online friend's duel code never sees it)
  netDuelTick = (game, w, dt) => { const D = invLive(game); if (D && !D.champ) return invTick(game, w, dt, D); return base(game, w, dt); };
}
function invTick(game, w, dt, D) {
  const N = game.net, p = (D.world || w).player, a = invFoeActor(game, D);
  if (D.phase === 'over') {
    D.overT = (D.overT || 0) + dt;
    // (a beaten or victorious champion goes back to the dust: it fades out)
    if (D.champ && a) a.alpha = Math.max(0, 1 - D.overT / (INV.end - 800));
    if (D.overT > INV.end) invClear(game);
    return;
  }
  // (the champion's body went missing: the hunt is called off, nothing won or lost)
  if (D.champ && !a) { invClear(game); return; }
  if (!a || !p) return;
  invFlags(a, D);
  if (D.phase === 'fall') {
    invSeal(game, D);
    // (the fall waits for the invader's game to be in the world, sending keys, so they see their own arrival; 12 s at most)
    const G = !D.champ && N && N.guests[D.b];
    if (G && G.inp === G.inp0 && (D.waitT = (D.waitT || 0) + dt) < 12000) { a.z = INV.fallZ; a.x = D.land.x; a.y = D.land.y; a.vx = a.vy = 0; a.invArrive = INV.fall; return; }
    D.fallT += dt; const k = Math.min(1, D.fallT / INV.fall), e = 1 - Math.pow(1 - k, 2);
    a.z = Math.round(INV.fallZ * (1 - e)); a.vz = 0; a.x = D.land.x; a.y = D.land.y; a.vx = a.vy = 0; a.invArrive = Math.max(1, INV.fall - D.fallT);
    if (k >= 1) {
      D.phase = 'fight'; a.z = 0; a.invArrive = 0; a.invuln = 600;
      p.duelId = a.duelId = D.id; p.duelLive = a.duelLive = true; D.hp = { h: p.hp, i: a.hp };
      w.shake = Math.max(w.shake || 0, 2);
      invSound('land');
      invNews(game, `${D.name} has come through the gate. The hunt is on!`);
    }
    return;
  }
  // (the invader went silent: the hunt holds still, the timer stopped and nobody hurt, until they are back or INV.grace runs
  // out; D.pause, the seconds left, rides in the snapshot so both screens can say so)
  const G = !D.champ && N && N.guests[D.b], silent = G ? performance.now() - (G.lastIn || 0) : 0;
  // (2026-12-08: a backstop. The grace is settled by the keys poll (netGuestGone); if that poll itself got stuck the hunt was held
  // for ever, "waiting 1 s". Now it is settled here a moment after the grace runs out)
  // (2026-12-13, online stability: while the game server itself is down or restarting, and both games are finding each other
  // again, nobody fled: the hunt holds still with the time left to wait, netlink.js netHolding; past it the hunt is called off)
  const held = !!G && typeof netHolding === 'function' && netHolding(game);
  if (G && !held && silent >= INV.grace + 2000) { netGuestGone(game, D.b); if (invLive(game) === D && D.phase !== 'over') invEnd(game, 'h', `${D.name} fled`); return; }
  D.pause = held ? Math.max(1, Math.ceil(netHoldLeft(game) / 1000)) : G && silent >= NET.gone ? Math.max(1, Math.ceil((INV.grace - silent) / 1000)) : 0;
  if (D.pause) {
    p.invuln = Math.max(p.invuln || 0, 400); a.invuln = Math.max(a.invuln || 0, 400); a.vx = a.vy = 0;
    p.duelId = a.duelId = D.id; p.duelLive = a.duelLive = true;
    invTally(D, p, a); invSeal(game, D);
    return;
  }
  D.t -= dt;
  p.duelId = a.duelId = D.id; p.duelLive = a.duelLive = true;
  invTally(D, p, a);
  invSeal(game, D);
  if (D.t <= 0) invEnd(game, D.dmg.h >= D.dmg.i ? 'h' : D.b, 'time ran out');
}
// the damage each side has dealt, from how far each one's HP fell since the last look
function invTally(D, p, a) {
  if (!p || !a) return;
  if (D.hp.h == null) D.hp = { h: p.hp, i: a.hp };
  if (p.hp < D.hp.h) D.dmg.i += D.hp.h - p.hp;
  if (a.hp < D.hp.i) D.dmg.h += D.hp.i - a.hp;
  D.hp.h = p.hp; D.hp.i = a.hp;
  D.dmg.h = Math.round(D.dmg.h); D.dmg.i = Math.round(D.dmg.i);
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
    if (D.phase !== 'fight' || (!D.champ && game.net.role !== 'host')) return;
    const W = D.world || game.world, a = invFoeActor(game, D);
    // (the blow that ends it counts too: it lands before the next tally)
    invTally(D, W.player, a);
    if (def === W.player) invEnd(game, D.b, `${D.host} fell`);
    else if (def === a) invEnd(game, 'h', `${D.name} fell`);
  };
}
// the invader left (Esc, closed the game, lost the network): they fled, the host survived
{
  const base = netGuestGone;
  netGuestGone = (game, gid) => {
    const D = invLive(game), G0 = game.net && game.net.guests[gid];
    // RECONNECT GRACE (2026-12-03): an invader who went silent (a phone losing signal) is waited for INV.grace (15 s) before it
    // counts as fleeing; meanwhile invTick holds the hunt still. One who said goodbye (Esc, closed the game) while still sending
    // keys is gone at once, as before.
    if (D && !D.champ && D.b === gid && D.phase !== 'over' && G0 && G0.inv) {
      // (2026-12-13: the game server down or restarting, netlink.js: not fled, the hunt waits)
      if (typeof netHolding === 'function' && netHolding(game)) return;
      const silent = performance.now() - (G0.lastIn || 0);
      if (silent >= NET.gone && silent < INV.grace) return;
      // (past the grace: if it was the host's own connection that failed, the invader has it)
      if (silent >= INV.grace && !invNetFine()) { invEnd(game, D.b, `${D.host} lost the connection`); return; }
    }
    if (D && D.b === gid && D.phase !== 'over') invEnd(game, 'h', `${D.name} fled`);
    if (game.inv && game.net && game.net.guests[gid] && game.net.guests[gid].inv) {
      game.inv.done.add(gid);
      const N = game.net, Gq = N.guests[gid]; for (const W of [game.world, game.outside, D && D.world]) if (W && W.actors) W.actors = W.actors.filter(a => a.netGid !== gid);
      // (2026-12-08: the result rides in the next snapshots, which are made for the guests still listed: their place is kept 3 s
      // so an invader who can still hear the host gets it, instead of being left in that world with no way home but Esc)
      if (!Gq.leaving) { Gq.leaving = true; setTimeout(() => { if (game.net === N && N.guests[gid] === Gq) delete N.guests[gid]; }, 3000); }
      return;
    }
    return base(game, gid);
  };
}
function invEnd(game, winner, why) {
  const N = game.net, D = invLive(game); if (!D || D.phase === 'over') return;
  const W = D.world || game.world, p = W.player, a = invFoeActor(game, D), hostWon = winner === 'h';
  D.phase = 'over'; D.winner = hostWon ? 'h' : 'i'; D.why = why; D.overT = 0;
  for (const x of [p, a]) if (x) Object.assign(x, { duelLive: false, duelId: null, hp: x.maxHp, mp: x.maxMp, dead: false, dying: false, state: 'free' });
  // (no poison or burn ticking on after the hunt, and a moment's grace from a blow already on its way)
  for (const x of [p, a]) if (x && x.status) { delete x.status.poison; delete x.status.burn; }
  if (p) p.invuln = Math.max(p.invuln || 0, 2500);
  if (a) { a.invDone = true; a.invuln = 1e9; }
  const pr = game.profile, P = invPr(pr), one = D.champ ? INV.champ.worth : 1;
  P.fights = (P.fights || 0) + one;
  // (defLive: living invaders only, for the DEFENDERS board; the user, 2026-12-07: "only live")
  if (hostWon && !D.champ) P.defLive = (P.defLive || 0) + 1;
  if (hostWon) { P.survived = (P.survived || 0) + one; invLog(pr, { k: 's', who: D.name, lv: D.ilv, champ: !!D.champ, dmg: D.dmg.h }); invPay(game, pr, true, !!D.champ); } else invLoserSeal(game, pr);
  // (two champions in a row beating you make the next one gentler: invChampStart)
  if (D.champ) P.champLoss = hostWon ? 0 : (P.champLoss || 0) + 1;
  invTune(game, { side: 'h', champ: !!D.champ, won: hostWon, why, dur: INV.time - D.t, dealt: D.dmg.h, taken: D.dmg.i, foeLv: D.ilv, pow: D.pow, skill: D.skill });
  const G = !D.champ && N && N.guests[D.b];
  if (G) { G.rwSeq++; G.rw.push({ n: G.rwSeq, k: 'inv', v: { won: !hostWon, why, host: D.host, hlv: D.hlv, dmg: [D.dmg.h, D.dmg.i] } }); }
  if (game.inv) { game.inv.coolUntil = performance.now() + INV.cool; game.inv.done.add(D.b); invAnnounce(game); }
  invNews(game, hostWon ? `${D.host} SURVIVED THE INVASION! (${why})` : `${D.name} CLAIMS VICTORY! (${why})`);
  invGod(game, D.champ ? (hostWon ? 'champLost' : 'champWon') : (hostWon ? 'playerLost' : 'playerWon'));
  game.save();
}
// the result has been shown: the duel is cleared and the invader (who goes home by themselves) is let go
function invClear(game) {
  const N = game.net, D = invLive(game); if (!D) return;
  const W = D.world; if (W && W.player) Object.assign(W.player, { duelLive: false, duelId: null });
  if (D.champ) {
    game.invChamp = null;
    for (const X of [game.world, W]) if (X && X.actors) X.actors = X.actors.filter(a => a.invChampId !== D.id);
    if (game.inv) invAnnounce(game);
    return;
  }
  N.duel = null;
  const G = N.guests[D.b]; if (G && G.inv) { for (const X of [game.world, W]) if (X && X.actors) X.actors = X.actors.filter(a => a.netGid !== D.b); delete N.guests[D.b]; }
  if (game.inv) invAnnounce(game);
}
// rewards: gold, ranked points and a seal (the winner only); the Gods' blessing at one hundred
// REWARDS (2026-12-02, the user said BUILD IT). Given, never taken:
//   a living player won against: 40 + lv x 6 gold, 15 RP, 3 seals · a Fallen Champion: 20 + lv x 3 gold, 5 RP, 1 seal, and
//   1 in 4 a piece of gear of the zone's best rank · the loser: 1 seal for standing up to them.
//   The first win of each day doubles its seals. Milestones at 10 / 25 / 50 / 75 survived or claimed: a title and 5 / 10 /
//   20 / 30 seals. What was won shows in the spoils panel at the hunt's end (game.invSpoils), not as a toast.
const INV_SEALS = { player: 3, champ: 1, lose: 1, gearOdds: 0.25 };
const INV_MILES = [{ n: 10, seals: 5, tier: 1 }, { n: 25, seals: 10, tier: 2 }, { n: 50, seals: 20, tier: 3 }, { n: 75, seals: 30, tier: 4 }];
const INV_MILE_NAMES = { s: ['Stands Fast', 'Unbowed', 'Iron Hearth', 'Last Light'], i: ['Trespasser', 'Red Hand', 'Worldbreaker', 'Herald of War'] };
const invToday = () => typeof dayNo === 'function' ? dayNo() : Math.floor(Date.now() / 864e5);
function invPay(game, pr, survived, champ) {
  const P = invPr(pr), g = (champ ? INV.champ.gold : INV.gold)(pr.lv || 1), rp = champ ? INV.champ.rp : INV.rp;
  const first = P.sealDay !== invToday(); P.sealDay = invToday();
  // (a champion: 1 seal, then 2, then 1 ..., half a living player's 3 on average)
  if (champ) P.champSeal = !P.champSeal;
  let seals = (champ ? (P.champSeal ? INV_SEALS.champ : INV_SEALS.champ + 1) : INV_SEALS.player) * (first ? 2 : 1);
  pr.gold = (pr.gold || 0) + g;
  if (typeof pvpOf === 'function') { const V = pvpOf(pr); V.rp = (V.rp || 0) + rp; }
  const S = { won: true, gold: g, rp, first, at: performance.now() };
  // (a champion beaten: 1 in 4, a piece of gear of the best rank the zone it fell in gives)
  if (champ && (game.invGearRoll != null ? game.invGearRoll : Math.random()) < INV_SEALS.gearOdds) {
    game.invGearRoll = null;
    try {
      const w = game.world, p = w && w.player, R = p && REGIONS[regionIndexAt(p.x)], Z = R && ZONES[Math.max(0, R.zone)], tier = clamp(Z ? Z.ranks[1] : Math.floor((pr.lv || 1) / 10), 0, 9);
      const item = makeGear(pick(GEAR_SLOTS), tier, pr.cls); game.pickup({ kind: 'gear', item }); S.gear = item.name || 'a piece of gear';
    } catch (e) { console.warn('champion gear', e); }
  }
  // (a milestone just reached: its title comes by the titles' own check, its seals here)
  // (a champion moves the count by half, so a milestone is met when the count steps over it, not only onto it)
  const key = survived ? 's' : 'i', n = survived ? P.survived : P.wins, was = n - (champ && survived ? INV.champ.worth : 1), M = INV_MILES.find(x => was < x.n && n >= x.n);
  if (M) { seals += M.seals; S.mile = `${M.n} ${survived ? 'survived' : 'victories'}: the title ${INV_MILE_NAMES[key][INV_MILES.indexOf(M)]}`; }
  P.seals = (P.seals || 0) + seals; S.seals = seals;
  game.invSpoils = S;
  invBoardPost(game);
  invSound('win');
  const reached = n >= INV.goal;
  P.blessCard = P.blessCard || {};
  if (reached && !P.blessCard[key]) {
    { P.blessCard[key] = Date.now(); try { const c = makeCard(invBlessSpecies(key), RANKS.length - 1); c.godBless = key; game.pickup({ kind: 'card', item: c }); } catch (e) { console.warn('blessed card', e); } }
    game.toast('THE GODS HAVE BLESSED YOU: a gold halo, +5% to every stat and a blessed SSS+ card', '#ffe9a8');
    if (game.refreshPlayer) game.refreshPlayer();
  }
}
// TUNING NOTES (2026-12-03, the user said BUILD IT to "tuning from your real play"): every hunt, won or lost, is noted in
// pr.pact.tune (the last 30, never shown anywhere: losses stay hidden). Read from the save afterwards to tune champion strength,
// the timer and potions: how long it lasted, damage both ways, potions used (game.invPots), the champion's power and skill, how it
// ended. Nothing in the game reads it.
function invTune(game, e) {
  const P = invPr(game.profile);
  P.tune = [...(P.tune || []), Object.assign({ at: Date.now(), lv: game.profile.lv || 1, pots: game.invPots || 0 }, e)].slice(-30);
  game.invPots = 0;
}
{
  const base = useBeltEntry;
  useBeltEntry = (game, e) => { const D = invLive(game); if (D && D.phase === 'fight') game.invPots = (game.invPots || 0) + 1; return base(game, e); };
}
// the loser keeps everything and is given a seal for standing up to them
function invLoserSeal(game, pr) {
  const P = invPr(pr); P.seals = (P.seals || 0) + INV_SEALS.lose;
  game.invSpoils = { won: false, seals: INV_SEALS.lose, at: performance.now() };
  invSound('lose');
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
  { const Dn = game.net && game.net.duel; invTune(game, { side: 'i', champ: false, won: !!v.won, why: v.why || '', dur: Dn && Dn.t != null ? INV.time - Dn.t : 0, dealt: v.dmg ? v.dmg[1] : Dn && Dn.dmg ? Dn.dmg.i : 0, taken: v.dmg ? v.dmg[0] : Dn && Dn.dmg ? Dn.dmg.h : 0, foeLv: v.hlv || (Dn && Dn.hlv) || 0 }); }
  if (v.won) { P.wins++; invLog(pr, { k: 'c', who: v.host || 'a hunter', lv: v.hlv || 0, champ: false, dmg: (v.dmg && v.dmg[1]) || 0 }); invPay(game, pr, false, false); } else invLoserSeal(game, pr);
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
    // (the host's world went quiet mid-hunt: "reconnecting" with a countdown; past INV.grace the host counts as gone)
    const Dq = N && N.duel && N.duel.inv ? N.duel : null;
    if (game.invGuest && Dq && Dq.phase === 'fight' && !game.invRes && N.heard) {
      const quiet = performance.now() - N.heard;
      // (2026-12-13: while the game server is down or both games are finding each other again (netlink.js), the wait is longer
      // and nobody loses by it)
      const held = typeof netHolding === 'function' && netHolding(game);
      game.invQuiet = quiet >= INV.quiet ? Math.max(1, Math.ceil((held ? netHoldLeft(game) : INV.grace - quiet) / 1000)) : 0;
      if (quiet >= INV.grace && !held) { game.invQuiet = 0; invGuestResult(game, invNetFine() ? { won: true, why: 'the host was gone too long' } : { won: false, why: 'your connection was lost' }); }
    } else game.invQuiet = 0;
    // (2026-12-08: once in the hunt, if the host's snapshots stop carrying it for 8 s (the host's game dropped it), go home)
    if (game.invGuest && N && N.seen && !game.invRes) {
      if (Dq || (N.duel && N.duel.inv)) game.invGone = 0;
      else if ((game.invGone = (game.invGone || 0) + dt) > 8000) { game.toast('The hunt ended in that world. Back home', '#ffb07a'); game.invRes = { won: false, why: '', at: performance.now() - INV.end + 2500, none: true }; }
    }
    // (2026-12-08, invasion audit: on a phone, Back and the menu button send Esc, which left the hunt at once and counted as fleeing.
    // Mid-hunt the first press only asks; a second within 3 s leaves)
    if (game.invGuest && Dq && Dq.phase === 'fight' && !game.invRes && hit('Escape')) {
      const now = performance.now();
      if (!game.invEscAt || now - game.invEscAt > 3000) { consume('Escape'); game.invEscAt = now; game.toast('Leave the hunt? Leaving counts as fleeing · press Esc or Back again', '#ffb07a'); }
    }
    if (game.invGuest && game.invRes && !game.invRes.left && performance.now() - game.invRes.at > INV.end) {
      game.invRes.left = true;
      if (N && !N.lost) netApi(`leave?who=guest&gid=${N.gid}&room=${N.room}`, {}).catch(() => {});
      // (the way home's loading screen says how the hunt went: loadscreen.js CROSS)
      try { const R = game.invRes; sessionStorage.setItem('zch_cross', JSON.stringify({ d: 'home', won: !!R.won, none: !!R.none, why: R.why || '', at: Date.now() })); } catch (e) {}
      location.href = zchHref('index.html?invback=1'); return;
    }
    return base(game, dt);
  };
}

// WHOSE CONNECTION FAILED (2026-12-03): each game notes when its own calls to the game server last got an answer (INV_NET.ok).
// When the other side goes quiet past the grace, a game whose own calls kept working gives the hunt to itself (the other one
// left), and a game whose own calls were failing gives it to the other side: the one who lost their connection never wins by it.
const INV_NET = { ok: performance.now() };
{
  const f0 = window.fetch;
  window.fetch = function (u, ...a) {
    const pr = f0.call(this, u, ...a);
    try { if (/(^|\/)net\//.test(String((u && u.url) || u))) pr.then(r => { if (r && r.status < 500) INV_NET.ok = performance.now(); }, () => {}); } catch (e) {}
    return pr;
  };
}
const invNetFine = () => performance.now() - INV_NET.ok < NET.gone;
// AWAY TOO LONG (2026-12-03): a phone put to sleep (or the game hidden) stops the game itself, so neither side's countdown runs
// on that screen. On coming back after more than INV.grace, the hunt is settled the way the other side already settled it: a host
// who was away has lost it (the invader's screen claimed it), an invader who was away goes home with a loser's seal.
document.addEventListener('visibilitychange', () => {
  const G = window.GAME; if (!G) return; const now = performance.now();
  if (document.hidden) { G.invHiddenAt = now; return; }
  const away = G.invHiddenAt ? now - G.invHiddenAt : 0; G.invHiddenAt = 0;
  if (away < INV.grace) return;
  try {
    const D = invLive(G); if (!D || D.champ || D.phase !== 'fight') return;
    if (G.net && G.net.role === 'host') invEnd(G, D.b, `${D.host} was away`);
    else if (G.invGuest && !G.invRes) invGuestResult(G, { won: false, why: 'you were away too long' });
  } catch (e) { console.warn('invasion away', e); }
});
// ---------------------------------------------------------------- menus don't stop the hunt (2026-12-08)
// The user: "invasion pauses non-stop". A menu stops the world's own update (main.js), so whenever the HOST opened one (the
// menu button, a phone's Back, a letter popping up) the invader's screen froze until it closed, and when the INVADER opened one
// their game stopped fetching the host's world, and on closing it could even call the host gone. Now, mid-hunt:
//   the host: the world keeps moving under the menu (the host's own hero stands still, the invader plays on)
//   the invader: snapshots keep coming in under the menu, so the hunt's clock and the host's silence are judged right
{
  const base = netHostTick;
  netHostTick = (game, w, dt) => {
    const r = base(game, w, dt);
    try {
      const N = game.net, D = invLive(game);
      if (game.menu && game.scene === 'world' && N && N.role === 'host' && D && !D.champ && D.phase !== 'over' && N.guests[D.b] && w === game.world) {
        const netIn = netGuestInputs(game, w, false, dt);
        stepWorld(w, dt, a => (a.netGid ? ((netIn && netIn[a.netGid]) || NO_INPUT) : NO_INPUT));
      }
    } catch (e) { console.warn('hunt under a menu', e); }
    return r;
  };
}
{
  const base = playTick;
  playTick = (game, dt) => {
    base(game, dt);
    try {
      const N = game.net;
      if (game.menu && game.invGuest && N && N.role === 'guest' && !N.lost && game.scene === 'world') {
        if ((N.menuSendT = (N.menuSendT || 0) - dt) <= 0) { N.menuSendT = NET.inSend * 4; N.sentAt = performance.now(); netApi(N.IN, { mx: 0, my: 0, ack: N.ack }).catch(() => {}); }
        netGuestPoll(game, dt);
      }
    } catch (e) {}
  };
}
// the room vanished (the server restarted, or 10 idle minutes alone): the hunt is called off, nothing won or lost, and an ONLINE
// pact opens a new room a few seconds later instead of quietly staying shut for the rest of the trip (2026-12-08)
{
  const base = netRoomLost;
  netRoomLost = game => {
    const D = invLive(game), wasInv = !!game.inv;
    try { if (D && !D.champ) invClear(game); } catch (e) {}
    const r = base(game);
    if (wasInv && game.profile && invPr(game.profile).mode === 'on') {
      invKeep(game); game.inv = null;
      setTimeout(() => { if (!game.inv && !game.net && game.scene === 'world' && invPr(game.profile).mode === 'on') invOpen(game, true); }, 4000);
    }
    return r;
  };
}
// ---------------------------------------------------------------- the host can't slip away
{
  const g = GAME;
  for (const k of ['goHub', 'goTown', 'goTraining', 'goArena']) {
    const base = g[k]; if (typeof base !== 'function') continue;
    g[k] = function (...a) {
      const D = invLive(this);
      if (D && (D.champ || this.net.role === 'host') && D.phase !== 'over') { invSealToast(this); return; }
      if (k === 'goHub') { this.invPactDue = 0; invShut(this); this.invClock = null; }
      return base.apply(this, a);
    };
  }
  const bt = g.backToTitle;
  g.backToTitle = function (...a) {
    const D = invLive(this);
    if (D && (D.champ || (this.net && this.net.role === 'host')) && D.phase !== 'over') invEnd(this, D.b, `${D.host} fled`);
    if (this.invChamp) invClear(this);
    invShut(this); this.invClock = null;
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
      const D = invLive(game); if (D && !D.champ && !Object.keys(game.net.guests).length) invTick(game, w, dt, D);
    }
    return r;
  };
}

// ---------------------------------------------------------------- THE PACT page (menu type 'invpact')
// THE PACT'S TIMING (2026-12-02, the user: "option to make it online offline or not today comes up every 3-5 adventure days",
// then "between 18-30 min" of adventuring): the page asks ONLINE (living hunters and champions), OFFLINE (champions only, no
// room opened) or NOT TODAY, and the choice stays (pr.pact.mode: 'on' / 'off' / 'none') until the page comes back after a
// random 2-4 full in-game days spent out in the world (pr.pact.advMs counts up to pr.pact.nextMs; hub, menus and hunts don't count).
// The first ADVENTURE from Lv 10 asks; after that each ADVENTURE puts the saved choice back without asking.
// 2026-12-06, the user: make it come back after 2-4 full in-game days instead of 18-30 minutes. A day is DAY.len (daynight.js,
// 12 minutes of play), so this is 24-48 minutes out in the world. Older saves still waiting on a target below 2 days get a new
// one in invAskTick (the time they already spent keeps counting).
// (2026-12-19, tester: "it popped up again and I thought I could invade people". The page came back on that 2-4 day timer and
// read like an invitation to invade others. Now it is asked ONCE, at the first ADVENTURE from Lv 10, and plainly asks whether
// others may invade YOU; the choice is changed from then on in the pause menu's THE PACT row. invAskTick no longer counts or
// opens it; invPactDue is only set by that first ADVENTURE. pr.pact.advMs / nextMs are left alone in old saves.)
INV.ask = { days: [2, 4], get min() { return this.days[0] * invDayLen(); }, get max() { return this.days[1] * invDayLen(); } };
function invDayLen() { return typeof DAY === 'object' && DAY.len > 0 ? DAY.len : 720000; }
const INV_MODES = [
  { id: 'on', name: 'ONLINE', key: 'KeyY', fill: '#6a0e12', edge: '#ff5a4a', ink: '#ffe0d8', col: '#ffb0a0', say: 'Real hunters and Fallen Champions may come.' },
  { id: 'off', name: 'OFFLINE', key: 'KeyO', fill: '#2a1040', edge: '#c08aff', ink: '#f0e0ff', col: '#e0a0ff', say: 'Only Fallen Champions (computer heroes) may come.' },
  { id: 'none', name: 'NOT TODAY', key: 'KeyN', fill: '#2a2a2a', edge: '#bdbdbd', ink: '#ffffff', col: '#c9b8a8', say: 'Nobody comes. Your world stays your own.' },
];
function invPactMenu() { return { type: 'invpact', t: 0, cur: 0 }; }
const invNextAsk = () => Math.round(INV.ask.min + Math.random() * (INV.ask.max - INV.ask.min));
function invPactChoose(game, m, mode) {
  if (m.done) return; m.done = true;
  game.closeMenu();
  invSetMode(game, mode);
  game.save();
}
// put a choice in place: ONLINE opens a room (as before), OFFLINE opens the world to champions only, NOT TODAY closes it
function invSetMode(game, mode, quiet) {
  const P = invPr(game.profile); P.mode = mode; if (!quiet) P.auto = false;   // (their own choice now: the page never asks again)
  if (invLive(game)) return;
  if (mode === 'on') { if (game.inv && !game.inv.offline) return; invShut(game); invOpen(game, quiet); return; }
  invShut(game);
  if (mode === 'off') {
    game.inv = invFresh(game, { offline: true });
    if (!quiet) { invSound('seal'); game.toast("The pact is sealed offline: only the God of War's Fallen Champions may come", '#e0a0ff'); }
    return;
  }
  if (!quiet) game.toast('Not today. Your world stays your own (pause menu: THE PACT to change it)', '#c9b89a');
}
// THE PACT row in the pause menu (2026-12-02, the user said BUILD IT to "a way to close your world mid-trip"): it shows your
// choice and Enter (or a click on the chosen row) steps ONLINE -> OFFLINE -> NOT TODAY. Never while a rival hunts you.
// Only from Lv 10, out in the world, never as someone's guest. The row is put in or taken out of endgaterows.js's full list
// (ROW_FULL.pause) on world frames, so the menu has it the moment it opens.
const INV_PAUSE_ROW = { id: 'pact', title: 'THE PACT', sub: '', col: '#ff8a7a' };
if (typeof PAUSE_ICONS === 'object') PAUSE_ICONS.pact = '✦';
function invPauseRowSync(game) {
  const L = typeof ROW_FULL === 'object' ? ROW_FULL.pause : null; if (!L) return;
  const pr = game.profile, P = pr && invPr(pr), want = !!(pr && (pr.lv || 1) >= INV.minLv && P.mode && !(game.net && game.net.role === 'guest'));
  const i = L.indexOf(INV_PAUSE_ROW);
  if (want && i < 0) { const at = L.findIndex(o => o.id === 'inv'); L.splice(at >= 0 ? at + 1 : 1, 0, INV_PAUSE_ROW); }
  else if (!want && i >= 0) L.splice(i, 1);
  if (want) { const M = INV_MODES.find(x => x.id === P.mode) || INV_MODES[2]; INV_PAUSE_ROW.title = `THE PACT: ${M.name}`; INV_PAUSE_ROW.sub = invPauseSub(game); INV_PAUSE_ROW.col = M.col; }
}
// (2026-12-19) the row's small line: how to change it, or, while the pact is open but no champion can come, why not
function invPauseSub(game) {
  let why = ''; try { why = invChampWhy(game); } catch (e) {}
  return why || 'Enter: online, offline or not today';
}
{
  const base = updatePause;
  updatePause = (game, m, dt) => {
    const i = PAUSE_OPTS.indexOf(INV_PAUSE_ROW);
    if (i >= 0) INV_PAUSE_ROW.sub = invPauseSub(game);
    if (i >= 0 && !m.view) {
      const B = PAUSE_BTN(i), onIt = m.cur === i, go = (onIt && hit(...KEYS_OK)) || (onIt && clicked(B.x, B.y, B.w, B.h));
      if (go) {
        consume(...KEYS_OK); mouse.click = false;
        if (invLive(game)) { invSealToast(game); return; }
        const P = invPr(game.profile), order = ['on', 'off', 'none'], next = order[(order.indexOf(P.mode) + 1) % 3];
        invSetMode(game, next); invPauseRowSync(game); game.save();
        return;
      }
    }
    return base(game, m, dt);
  };
}
// the adventure clock: time out in the world (not the hub, not under a page, not mid-hunt) counts toward the page's return
// (2026-12-19: no longer counts; the page is asked once, at the first ADVENTURE from Lv 10. Kept so its callers still work.)
// (2026-12-25, the user: "pact online is on by default until the next time it ask the player": a hero who has not answered yet starts
// ONLINE (P.auto, set by goAdventure below, with one message saying so), and this clock counts their time in the world again; after
// 2-4 in-game days the page asks, once, and the answer stays. An answer already given, OFFLINE or NOT TODAY too, is never changed.)
function invAskTick(game, dt) {
  const pr = game && game.profile, P = pr && pr.pact; if (!P || !P.auto || game.scene !== 'world' || game.menu || game.invPactDue || invLive(game) || (game.net && game.net.role === 'guest')) return;
  if (!(P.nextMs > 0)) { P.nextMs = invNextAsk(); P.advMs = 0; }
  P.advMs = (P.advMs || 0) + dt; if (P.advMs >= P.nextMs) game.invPactDue = performance.now();
}
const INVP = { panel: { x: 18, y: 46, w: 286, h: 262 }, sky: { x: 0.74, y: 40 }, ground: 236, hero: { x: 0.53, y: 272 }, spot: { x: 0.6, y: 224 }, gap: 96, show: 600, open: 1500, fall: 3900, land: 4300, panelIn: 2800,
  // silBox: the box round the hero (logical px, their feet `foot` from its top) the falling hunter's shape is drawn in (invArt)
  silBox: { w: 200, h: 200, foot: 150 } };
function invPactBtns() { const P = INVP.panel, y = P.y + P.h - 40, w = 80, gap = 7, x0 = P.x + P.w / 2 - (w * 3 + gap * 2) / 2; return INV_MODES.map((M, i) => ({ x: x0 + i * (w + gap), y, w, h: 22, M })); }
function updateInvPact(game, m, dt) {
  m.t += dt;
  if (m.t < 500) { mouse.click = false; return; }
  if (m.rec) { updateInvRecords(game, m, INVP.panel); return; }
  if (m.t > INVP.panelIn) {
    const B = invRecRect(INVP.panel); m.recHot = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
    if (hit('KeyR') || clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; invRecOpen(game, m); return; }
  }
  if (m.t < INVP.panelIn && hit('Enter', 'Space', 'KeyJ', 'Escape')) { m.t = Math.max(INVP.land + 400, INVP.panelIn); return; }   // (a skip goes to the eye open, invgate.js)
  if (hit('ArrowLeft', 'KeyA', 'ArrowUp', 'KeyW')) m.cur = (m.cur + 2) % 3;
  if (hit('ArrowRight', 'KeyD', 'ArrowDown', 'KeyS')) m.cur = (m.cur + 1) % 3;
  if (hit('KeyY')) { invPactChoose(game, m, 'on'); return; }
  if (hit('KeyO')) { invPactChoose(game, m, 'off'); return; }
  if (hit('KeyN', 'Escape')) { invPactChoose(game, m, 'none'); return; }
  if (hit('Enter', 'Space', 'KeyJ')) { invPactChoose(game, m, INV_MODES[m.cur].id); return; }
  for (const B of invPactBtns()) if (clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; invPactChoose(game, m, B.M.id); return; }
  for (const [i, B] of invPactBtns().entries()) if (mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h) m.cur = i;
}
// ---------------------------------------------------------------- RECORDS (2026-12-02, the user: "dont show losses just invades and
// wins"): every invasion you were in and every win, your last 10 wins, and two top 10 boards, DEFENDERS and INVADERS (sharing is your choice).
// Opened with R (or the RECORDS button) on the pact page and on the INVADE screen. pr.pact.log keeps the last 10 wins.
const INV_LOG_MAX = 10;
function invLog(pr, e) { const P = invPr(pr); P.log = [Object.assign({ at: Date.now() }, e), ...(P.log || [])].slice(0, INV_LOG_MAX); }
const invWinsAll = P => (P.survived || 0) + (P.wins || 0);
const invRecRect = P => ({ x: P.x + P.w - 66, y: P.y + 9, w: 56, h: 15 });
function invRecBtn(P, hot, k) {
  const B = invRecRect(P);
  ctx.save(); ctx.globalAlpha = k;
  ctx.fillStyle = hot ? '#6a0e12' : '#3a080a'; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill();
  ctx.strokeStyle = hot ? '#ff5a4a' : '#a0242a'; ctx.lineWidth = 0.8; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 3); ctx.stroke();
  text('RECORDS', B.x + B.w / 2, B.y + 7.5, hot ? '#ffe0d8' : '#ffb0a8', 7.5);
  if (!(typeof TOUCH === 'object' && TOUCH.on)) text('R: records', P.x + P.w - 30, P.y + P.h - 8, '#8a7a78', 7);
  ctx.restore();
}
function invRecOpen(game, m) { m.rec = true; m.recTab = m.recTab || 'wins'; invSound('seal'); }
// TWO TOP 10s (2026-12-07, the user: "add ranking top 10 most defeated invaders and onther one for most succesful invades"): the
// one HUNTERS board (total wins) became DEFENDERS (the most living invaders defeated in their own world; Fallen Champions don't count, the user: "only live") and INVADERS (the
// most successful invasions), each a top 10 (tools/serve.py /invboard/list?by=def|inv). Sharing is still one choice for both.
const INV_REC_TABS = [['wins', 'WINS'], ['def', 'DEFENDERS'], ['inv', 'INVADERS'], ['shrine', 'SEAL SHRINE']];
const INV_BOARDS = { def: { col: 'DEFEATED', what: 'most living invaders defeated', mine: P => P.defLive || 0, unit: 'defeated' }, inv: { col: 'INVADED', what: 'most successful invasions', mine: P => P.wins || 0, unit: 'won' } };
const invIsBoard = id => !!INV_BOARDS[id];
const invRecTabs = P => { const w = Math.floor((P.w - 36 - 6) / INV_REC_TABS.length); return INV_REC_TABS.map(([id, nm], i) => ({ id, nm, x: P.x + 18 + i * (w + 2), y: P.y + 74, w, h: 15 })); };
function invRecTab(game, m, id) {
  m.recTab = id; if (!invIsBoard(id) || (m.board && m.board.by === id)) return;
  // (a shared hero's two counts go up first, once a visit: an entry from before the two boards only had its total)
  const P = invPr(game.profile);
  if (P.share && !m.boardSent && invServer()) { m.boardSent = true; m.board = { state: 'load', top: [], by: id }; invBoardPost(game, () => invBoardLoad(game, m, m.recTab)); return; }
  invBoardLoad(game, m, id);
}
function updateInvRecords(game, m, P) {
  if (hit('Escape', 'KeyR', 'Backspace')) { m.rec = false; return; }
  { const ti = Math.max(0, INV_REC_TABS.findIndex(T => T[0] === m.recTab)), n = INV_REC_TABS.length;
    if (hit('ArrowLeft', 'KeyA')) { invRecTab(game, m, INV_REC_TABS[(ti + n - 1) % n][0]); return; }
    if (hit('ArrowRight', 'KeyD', 'Tab')) { invRecTab(game, m, INV_REC_TABS[(ti + 1) % n][0]); return; } }
  for (const B of invRecTabs(P)) if (clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; invRecTab(game, m, B.id); return; }
  // (a BACK button for touch, bottom left)
  { const B = invRecBack(P); if (clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; m.rec = false; return; } }
  if (m.recTab === 'shrine') { if (updateInvShrine(game, m, P)) return; }
  if (invIsBoard(m.recTab)) {
    const S = invShareRect(P);
    if (hit('KeyS') || clicked(S.x, S.y, S.w, S.h)) { mouse.click = false; invShareToggle(game, m); return; }
    if (m.board && m.board.state === 'err' && hit('Enter', 'Space', 'KeyJ')) { invBoardLoad(game, m, m.recTab); return; }
  }
  // (a click outside the panel goes back)
  if (mouse.click && !(mouse.x >= P.x && mouse.x < P.x + P.w && mouse.y >= P.y && mouse.y < P.y + P.h)) { mouse.click = false; m.rec = false; }
}
function invAgo(at) {
  const s = Math.max(0, (Date.now() - (at || 0)) / 1000);
  if (s < 3600) return s < 120 ? 'just now' : `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 172800) return 'yesterday';
  return `${Math.floor(s / 86400)} days ago`;
}
const invShareRect = P => ({ x: P.x + 18, y: P.y + P.h - 40, w: P.w - 36, h: 14 });
function drawInvRecords(game, m, now, P) {
  const cx = P.x + P.w / 2, pr = game.profile, PP = invPr(pr);
  ctx.fillStyle = '#080306'; rrect(ctx, P.x, P.y, P.w, P.h, 4); ctx.fill();
  ctx.strokeStyle = '#6e0f12'; ctx.lineWidth = 1.5; rrect(ctx, P.x + 0.75, P.y + 0.75, P.w - 1.5, P.h - 1.5, 4); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,74,58,0.35)'; ctx.lineWidth = 0.6; rrect(ctx, P.x + 3, P.y + 3, P.w - 6, P.h - 6, 3); ctx.stroke();
  text('HUNTER RECORDS', cx, P.y + 18, '#ff4a3a', 13);
  // (the two totals: every invasion you were in, either side, and every win; losses are never shown)
  const box = (x, label, n, col) => {
    ctx.fillStyle = 'rgba(40,8,12,0.9)'; rrect(ctx, x, P.y + 32, 118, 34, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(176,36,42,0.7)'; ctx.lineWidth = 0.7; rrect(ctx, x + 0.5, P.y + 32.5, 117, 33, 3); ctx.stroke();
    text(invNum(n), x + 59, P.y + 45, col, 13); text(label, x + 59, P.y + 59, '#d8c8c0', 7.5);
  };
  box(P.x + 18, 'INVASIONS', PP.fights || 0, '#ff8a7a'); box(P.x + P.w - 136, 'WINS', invWinsAll(PP), '#ffd76a');
  for (const B of invRecTabs(P)) {
    const on = m.recTab === B.id;
    ctx.fillStyle = on ? '#4a0a0e' : '#1a0608'; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill();
    ctx.strokeStyle = on ? '#ff5a4a' : '#5a1a1e'; ctx.lineWidth = 0.8; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 3); ctx.stroke();
    text(B.nm, B.x + B.w / 2, B.y + 8, on ? '#ffe0d8' : '#a08a88', 7.5);
  }
  const y0 = P.y + 100;
  if (m.recTab === 'shrine') drawInvShrine(game, m, now, P);
  else if (!invIsBoard(m.recTab)) {
    const rows = PP.log || [];
    if (!rows.length) { text('No wins yet.', cx, y0 + 30, '#e8d8d0', 8); text('Each win will be written here.', cx, y0 + 44, '#a08a88', 7.5); }
    rows.slice(0, INV_LOG_MAX).forEach((r, i) => {
      const y = y0 + i * 12.5;
      if (i % 2 === 0) { ctx.fillStyle = 'rgba(60,10,14,0.35)'; ctx.fillRect(P.x + 14, y - 6, P.w - 28, 12); }
      text(r.k === 's' ? 'Survived' : 'Claimed', P.x + 18, y, r.k === 's' ? '#ffd76a' : '#ff8a7a', 7.5, 'left');
      text(r.champ ? r.who : r.lv ? `${r.who} (Lv ${r.lv})` : r.who, P.x + 66, y, r.lord ? '#ffd76a' : r.echo ? '#a8b4e0' : r.champ ? '#e0b0ff' : '#ffe9d8', 7.5, 'left');
      text(invAgo(r.at), P.x + 172, y, '#9a8a88', 7, 'left');
      text(`${r.dmg || 0} dmg`, P.x + P.w - 18, y, '#c9b0a8', 7, 'right');
    });
    if (rows.some(r => r.champ)) text('violet: a Fallen Champion of the God of War', cx, P.y + P.h - 24, '#b89ac8', 7);
  } else {
    const B = m.board || { state: 'load' };
    if (B.state === 'off') text('The hunter boards need a game server (SETTINGS > GAME SERVER).', cx, y0 + 30, '#e8d8d0', 7.5);
    else if (B.state === 'load') { text('Reading the board', cx, y0 + 30, '#e8d8d0', 8); for (let i = 0; i <= Math.floor(now / 400) % 3; i++) { ctx.fillStyle = '#ff8a7a'; ctx.fillRect(cx - 4 + i * 4, y0 + 40, 2, 2); } }
    else if (B.state === 'err') { text(B.msg || 'The board could not be reached.', cx, y0 + 30, '#e8d8d0', 7.5); text('Enter: try again', cx, y0 + 44, '#a08a88', 7.5); }
    else {
      const K = INV_BOARDS[m.recTab];
      text('RANK', P.x + 22, y0 - 4, '#8a7a78', 7, 'left'); text(`TOP 10 · ${K.what}`, cx + 6, y0 - 4, '#a08a88', 7); text(K.col, P.x + P.w - 22, y0 - 4, '#8a7a78', 7, 'right');
      if (!B.top.length) text('Nobody has shared yet. Be the first.', cx, y0 + 26, '#e8d8d0', 7.5);
      B.top.slice(0, 10).forEach((r, i) => {
        const y = y0 + 8 + i * 11;
        if (i % 2 === 0) { ctx.fillStyle = 'rgba(60,10,14,0.35)'; ctx.fillRect(P.x + 14, y - 5, P.w - 28, 10); }
        text(String(i + 1), P.x + 26, y, i === 0 ? '#ffd76a' : '#d8c8c0', 7.5, 'center');
        text(`${r.name}  (Lv ${r.lv})`, P.x + 54, y, '#ffe9d8', 7.5, 'left');
        text(String(r.n), P.x + P.w - 22, y, i < 3 ? '#ffd76a' : '#ff8a7a', 7.5, 'right');
      });
    }
    const S = invShareRect(P), on = !!PP.share;
    // (no server, nothing to share with)
    if (B.state === 'off') { invRecFooter(m, P); return; }
    ctx.fillStyle = on ? 'rgba(90,12,20,0.6)' : 'rgba(40,8,12,0.9)'; rrect(ctx, S.x, S.y, S.w, S.h, 3); ctx.fill();
    ctx.strokeStyle = on ? 'rgba(255,90,74,0.6)' : 'rgba(176,36,42,0.5)'; ctx.lineWidth = 0.7; rrect(ctx, S.x + 0.5, S.y + 0.5, S.w - 1, S.h - 1, 3); ctx.stroke();
    const me = `${(pr.look && pr.look.name) || 'Hero'} (Lv ${pr.lv || 1})`;
    const K = INV_BOARDS[m.recTab], mine = `${K.mine(PP)} ${K.unit}`;
    text(on ? (B.place ? `You: #${B.place}  ·  ${me}  ·  ${mine}  ·  S: stop sharing` : `Shared: ${me}  ·  ${mine}  ·  S: stop sharing`) : 'S: share my hero\'s name and wins on both boards', cx, S.y + 7.5, on ? '#ffe0d8' : '#c9a8a0', 7.5);
  }
  invRecFooter(m, P);
}
// THE BOARDS (tools/serve.py /invboard/list?by=def|inv, /invboard/post): only heroes who chose to share
async function invBoardCall(path, body) {
  const r = await fetch(srvUrl(path), body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  let j = null; try { j = await r.json(); } catch (e) {}
  if (!r.ok) throw new Error((j && j.err) || 'The board could not be reached.');
  return j || {};
}
// (the hero's look for their echo in other worlds, invmore2.js: short plain values only, no name: the board has it)
const invLookFlat = pr => Object.fromEntries(Object.entries(pr.look || {}).filter(([k, v]) => k !== 'name' && ((typeof v === 'string' && v.length <= 32) || (typeof v === 'number' && isFinite(v)) || typeof v === 'boolean')).slice(0, 24));
const invRid = () => typeof rankRid === 'function' ? rankRid() : 'r' + Math.random().toString(36).slice(2);
function invBoardLoad(game, m, by) {
  by = INV_BOARDS[by] ? by : 'def';
  if (!invServer()) { m.board = { state: 'off', top: [], by }; return; }
  const B = m.board = { state: 'load', top: [], by };
  invBoardCall('invboard/list?by=' + by + '&rid=' + encodeURIComponent(invRid())).then(r => { if (m.board !== B) return; Object.assign(B, { state: 'ok', top: r.top || [], place: r.place || 0, n: r.n || 0 }); })
    .catch(e => { if (m.board === B) Object.assign(B, { state: 'err', msg: String(e.message || e) }); });
}
function invShareToggle(game, m) {
  const pr = game.profile, P = invPr(pr);
  if (!invServer()) { game.toast('The hunter boards need a game server', '#ffd27a'); return; }
  if (P.share) {
    P.share = false; game.save();
    invBoardCall('invboard/post', { rid: invRid(), off: true }).then(() => invBoardLoad(game, m, m.recTab)).catch(() => {});
    game.toast('Your hero is off both hunter boards', '#c9b89a');
    return;
  }
  P.share = true; game.save();
  m.boardSent = true;
  invBoardPost(game, () => invBoardLoad(game, m, m.recTab));
}
// after each win (and when sharing is switched on): your hero's name, level and wins
// (fail: the ranking board, rank.js rankInvShare, shows the error on its own screen instead of a toast)
function invBoardPost(game, then, fail) {
  const pr = game.profile, P = invPr(pr); if (!P.share || !invServer()) return;
  invBoardCall('invboard/post', { rid: invRid(), name: (pr.look && pr.look.name) || 'Hero', lv: pr.lv || 1, wins: Math.floor(invWinsAll(P)), dl: P.defLive || 0, inv: P.wins || 0, cls: String(pr.cls || 0), look: invLookFlat(pr), rg: (pr.regress && pr.regress.n) || undefined })
    .then(() => { if (then) then(); })
    .catch(e => { if (fail) { fail(String(e.message || e)); return; } if (then) { game.toast(String(e.message || e), '#ff9a8a'); then(); } });
}
// the records' foot: a BACK button (for touch) and the keys
const invRecBack = P => ({ x: P.x + 10, y: P.y + P.h - 17, w: 46, h: 13 });
function invRecFooter(m, P) {
  const B = invRecBack(P), hot = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
  ctx.fillStyle = hot ? '#4a0a0e' : '#1a0608'; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill();
  ctx.strokeStyle = hot ? '#ff5a4a' : '#5a1a1e'; ctx.lineWidth = 0.7; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 3); ctx.stroke();
  text('◀ BACK', B.x + B.w / 2, B.y + 7, hot ? '#ffe0d8' : '#c9a8a0', 7);
  const hint = (typeof TOUCH === 'object' && TOUCH.on) ? (m.recTab === 'shrine' ? 'Tap a row twice to buy · tap a tab to switch' : 'Tap a tab to switch') : m.recTab === 'shrine' ? 'Enter: buy · Left / Right: switch · R or Esc: back' : 'Left / Right: switch · R or Esc: back';
  // (kept clear of the BACK button: centred in the room to its right, smaller only if it must be)
  const room = P.w - (B.x - P.x) - B.w - 16; let hs = 7; while (hs > 6 && textW(hint, hs) > room) hs -= 0.5;
  text(hint, B.x + B.w + 8 + room / 2, P.y + P.h - 10, '#8a7a78', hs);
}

// ---------------------------------------------------------------- THE SEAL SHRINE (2026-12-02, the user said BUILD IT)
// Invasion seals were counted but bought nothing. The Shrine (the third tab of the records) sells, for seals only:
//   Ember Frame (12)      a token: the Ember colour, put on a card at its FRAME page (K, soulframes.js), where Ember can also be
//                         bought straight away for 12 seals. A card keeps it like any frame colour.
//   Ember Card Back (20)  every card back, once (pr.backOwn, as the Souls colours)
//   Blood Moon Wallpaper (15)  the house's back wall, once (pr.wallpapers, hatgifts.js)
//   Soul Shard (6)        +100 kills on the level card in your level slot (as the Raid Shop's)
//   3 Summon Coins (4) · 2,000 gold (3)
// All three Ember pieces are the game's own art recoloured (no new pictures). pr.pact.emberTok = Ember Frame tokens.
const INV_EMBER = { id: 'ember', name: 'Ember', col: '#ff8a5a', cost: 12, back: 20, seal: true, f: 'sepia(1) hue-rotate(-30deg) saturate(2.6) brightness(0.95)', b: 'sepia(1) hue-rotate(-35deg) saturate(3) brightness(0.8)' };
const INV_WALL = { id: 'wp_bloodmoon', name: 'Blood Moon', from: 'the Seal Shrine', col: '#8a1a20', f: 'sepia(0.75) hue-rotate(-35deg) saturate(2.2) brightness(0.62)' };
const INV_SHRINE = [
  { id: 'frame', name: 'Ember Frame', d: 'a card frame colour: put it on at a card\'s FRAME page (K)', cost: 12, ember: true },
  { id: 'back', name: 'Ember Card Back', d: 'every card back, the whole game', cost: 20, ember: true, once: pr => (pr.backOwn || []).includes('ember') },
  { id: 'wall', name: 'Blood Moon Wallpaper', d: 'your house\'s back wall', cost: 15, ember: true, once: pr => Array.isArray(pr.wallpapers) && pr.wallpapers.includes(INV_WALL.id) },
  { id: 'shard', name: 'Soul Shard', d: '+100 kills on your level card', cost: 6 },
  { id: 'coins', name: '3 Summon Coins', d: '', cost: 4 },
  { id: 'gold', name: '2,000 gold', d: '', cost: 3 },
];
if (typeof SKIN === 'object' && !SKIN.list.some(s => s.id === 'ember')) SKIN.list.push(INV_EMBER);
// (hatgifts.js loads after this file: the wallpaper joins its list the first time it is needed)
function invWallJoin() { if (typeof HATG === 'object' && HATG.walls && !HATG.walls[INV_WALL.id]) HATG.walls[INV_WALL.id] = { name: INV_WALL.name, from: INV_WALL.from, col: INV_WALL.col, f: INV_WALL.f }; }
const invShrineRow = (P, i) => ({ x: P.x + 14, y: P.y + 117 + i * 19 - 8, w: P.w - 28, h: 17 });
function drawInvShrine(game, m, now, P) {
  invWallJoin();
  const pr = game.profile, PP = invPr(pr), y0 = P.y + 100, cur = m.shrineCur || 0;
  invSealIcon(P.x + 24, y0 - 1); text(`${PP.seals || 0} invasion seal${(PP.seals || 0) === 1 ? '' : 's'}`, P.x + 32, y0 - 1, '#ffb0a0', 7.5, 'left');
  text(PP.emberTok ? `${PP.emberTok} Ember Frame${PP.emberTok > 1 ? 's' : ''} to put on` : 'only the Shrine sells these', P.x + P.w - 18, y0 - 1, PP.emberTok ? '#ff8a5a' : '#8a7a78', 7, 'right');
  INV_SHRINE.forEach((I, i) => {
    const R = invShrineRow(P, i), y = R.y + 8, on = i === cur, owned = I.once && I.once(pr);
    ctx.fillStyle = on ? 'rgba(90,12,20,0.75)' : i % 2 ? 'rgba(40,8,12,0.5)' : 'rgba(60,10,14,0.35)'; rrect(ctx, R.x, R.y, R.w, R.h, 2); ctx.fill();
    if (on) { ctx.strokeStyle = '#ff5a4a'; ctx.lineWidth = 0.7; rrect(ctx, R.x + 0.5, R.y + 0.5, R.w - 1, R.h - 1, 2); ctx.stroke(); }
    const col = I.ember ? '#ff8a5a' : '#f4ecd8';
    // (2026-12-04: a row held its name and its note on two lines, which ran into each other at Large text on a phone. One line a
    // row now; the chosen row's note is written under the list.)
    text(I.name, P.x + 20, y, col, 7.5, 'left');
    if (owned) text('OWNED', P.x + P.w - 20, y, '#9ad88a', 7.5, 'right');
    else { invSealIcon(P.x + P.w - 30, y); text(String(I.cost), P.x + P.w - 22, y, (PP.seals || 0) >= I.cost ? '#ffd76a' : '#7a7080', 8, 'left'); }
  });
  const C = INV_SHRINE[cur], ny = invShrineRow(P, INV_SHRINE.length - 1).y + 26;
  if (C && C.d) wrap(C.d, P.w - 36, 7).slice(0, 2).forEach((l, i) => text(l, P.x + P.w / 2, ny + i * 9, '#c9b0a8', 7));
}
// up and down choose, Enter (or a second tap on the chosen row) buys. Returns true when it used the key or the tap.
function updateInvShrine(game, m, P) {
  const n = INV_SHRINE.length; m.shrineCur = m.shrineCur || 0;
  if (hit('ArrowUp', 'KeyW')) { m.shrineCur = (m.shrineCur + n - 1) % n; return true; }
  if (hit('ArrowDown', 'KeyS')) { m.shrineCur = (m.shrineCur + 1) % n; return true; }
  for (let i = 0; i < n; i++) { const R = invShrineRow(P, i); if (clicked(R.x, R.y, R.w, R.h)) { mouse.click = false; if (m.shrineCur === i) invShrineBuy(game, INV_SHRINE[i]); else m.shrineCur = i; return true; } }
  if (hit('Enter', 'Space', 'KeyJ')) { invShrineBuy(game, INV_SHRINE[m.shrineCur]); return true; }
  return false;
}
function invShrineBuy(game, I) {
  const pr = game.profile, PP = invPr(pr), have = PP.seals || 0;
  if (I.once && I.once(pr)) { game.toast(`You already have the ${I.name}`, '#c9c1a8'); return; }
  if (have < I.cost) { game.toast(`${I.name} costs ${I.cost} seals: you have ${have}`, '#ff9a7a'); return; }
  let said = `Bought ${I.name}`;
  if (I.id === 'frame') { PP.emberTok = (PP.emberTok || 0) + 1; said = 'An Ember Frame: put it on a card at its FRAME page (K)'; }
  else if (I.id === 'back') { pr.backOwn = [...(pr.backOwn || []), 'ember']; pr.backSkin = 'ember'; said = 'Every card back now wears Ember'; }
  else if (I.id === 'wall') { invWallJoin(); if (!Array.isArray(pr.wallpapers)) pr.wallpapers = []; pr.wallpapers.push(INV_WALL.id); said = 'Blood Moon Wallpaper: choose it at your house\'s wardrobe'; }
  else if (I.id === 'shard') {
    const c = typeof lvCard === 'function' && lvCard(pr); if (!c || !c.hl) { game.toast('Put a level card in your level slot first', '#ff9a7a'); return; }
    const H = c.hl; H.k = (H.k || 0) + 100; while (H.k >= HSOUL.need(H.lv || 1)) { H.k -= HSOUL.need(H.lv || 1); H.lv = (H.lv || 1) + 1; c.tier = hsoulTier(H.lv); if (typeof hsoulLevelUp === 'function') hsoulLevelUp(game, game.world, c); }
  }
  else if (I.id === 'coins') { for (let k = 0; k < 3; k++) pickCoin(game); }
  else if (I.id === 'gold') pr.gold = (pr.gold || 0) + 2000;
  PP.seals = have - I.cost;
  invSound('seal'); game.toast(`${said} (${PP.seals} seals left)`, '#ff8a5a'); game.save();
}
// the FRAME page (soulframes.js): Ember is paid with an Ember Frame token if you have one, else 12 seals; the Ember back with 20
// seals. The Souls colours are untouched.
{
  const rows = skinRows;
  skinRows = (pr, c) => rows(pr, c).map(R => {
    if (R.id !== 'ember' || R.on || R.own) return R;
    const PP = invPr(pr);
    return Object.assign({}, R, { right: R.k === 'frame' ? (PP.emberTok ? '1 TOKEN' : `${INV_EMBER.cost} SEALS`) : `${INV_EMBER.back} SEALS` });
  });
  const act = skinAct;
  skinAct = (game, m, c, R) => {
    if (!R || R.id !== 'ember' || R.on || R.own) return act(game, m, c, R);
    const pr = game.profile, PP = invPr(pr), have = PP.seals || 0;
    if (R.k === 'frame') {
      if (PP.emberTok) PP.emberTok--;
      else if (have >= INV_EMBER.cost) PP.seals = have - INV_EMBER.cost;
      else { game.toast(`Ember is bought with invasion seals: ${INV_EMBER.cost} (you have ${have}), or a token from the Seal Shrine`, '#ff9a7a'); return; }
      c.skinOwn = [...(c.skinOwn || []), 'ember']; c.skin = 'ember';
      game.toast(`${cardName(c)} now wears Ember`, INV_EMBER.col);
    } else {
      if (have < INV_EMBER.back) { game.toast(`The Ember back costs ${INV_EMBER.back} invasion seals (you have ${have})`, '#ff9a7a'); return; }
      PP.seals = have - INV_EMBER.back; pr.backOwn = [...(pr.backOwn || []), 'ember']; pr.backSkin = 'ember';
      game.toast('Every card back now wears Ember', INV_EMBER.col);
    }
    if (m && m.skin) { m.skin.ask = null; m.skin.fx = performance.now(); }
    invSound('seal'); game.save();
  };
}

// the pieces of the picture, made once: the night forest (the real Wilds, drawn by the game at night with nobody about), the
// sky circle, the beam, the ground circle and the falling hunter (your own hero's shape, black, rimmed red, red-eyed)
let INV_ART = null, INV_EDGE = null;
// the night under the pact: the very spot where you stand, drawn by the game at night with nobody about, then darkened and
// given dark edges. Your hero is placed where they really are, right of the panel, and the hunter lands beside them (A.heroX,
// A.heroY, A.sx, A.gy). Until 2026-12-04 it was always the Wilds west of Hearthvale; the user: "the area that the pact
// happens in doesnt make sense it takes me to a differnt map and does pact not where im at"; option A picked, BUILD IT.
function invArtBg(game, A) {
  const W = A.W, H = A.H, mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  if (!A.bg) A.bg = mk(W, H);
  { const g0 = A.bg.getContext('2d'); g0.setTransform(1, 0, 0, 1, 0, 0); g0.globalCompositeOperation = 'source-over'; g0.fillStyle = '#000'; g0.fillRect(0, 0, W, H); }
  const keepCtx = ctx, pr = game.profile, keepClock = pr.clock, ow = game.world, pl = ow && ow.player;
  A.heroX = Math.round(VW * INVP.hero.x); A.heroY = INVP.hero.y;
  try {
    if (!pl) throw new Error('no world');
    // (the camera puts your hero at INVP.spot on the page, beside the panel; at the map's left edge it may look past it (that
    // darkness is behind the panel), but never past the right, top or bottom, so the hunter always lands on real ground; a
    // room's own fitted view is kept)
    const Z = ow.zoom || ZOOM, b = ow.bounds, vw = VW / Z, vh = VH / Z;
    let cam = ow.interior ? cameraFor(ow, pl) : null;
    // (a room's view moves right when your hero would stand at the panel's edge, as at a dojo's door)
    if (cam && (pl.x - cam.x) * Z < INVP.panel.x + INVP.panel.w + 30) cam = { x: Math.round(cam.x - (VW * INVP.spot.x - (pl.x - cam.x) * Z) / Z), y: cam.y };
    if (!cam) {
      const cy = pl.y - INVP.spot.y / Z;
      cam = { x: Math.round(Math.min(pl.x - (VW * INVP.spot.x) / Z, b.x1 - vw)), y: Math.round(b.y1 - b.y0 < vh ? (b.y0 + b.y1 - vh) / 2 : clamp(cy, b.y0, b.y1 - vh)) };
    }
    A.heroX = Math.round((pl.x - cam.x) * Z); A.heroY = Math.round((pl.y - cam.y) * Z);
    const keepA = ow.actors, keepAn = ow.animals, keepD = ow.drops, keepR = drawRadar;
    ow.actors = []; ow.animals = []; ow.drops = []; drawRadar = () => {};
    pr.clock = 0.78 * DAY.len;
    try { ctx = A.bg.getContext('2d'); resetView(); drawWorld(ow, cam, ow.bg, performance.now()); }
    finally { ctx = keepCtx; ow.actors = keepA; ow.animals = keepAn; ow.drops = keepD; drawRadar = keepR; pr.clock = keepClock; }
  } catch (e) { const g = A.bg.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0c1020'; g.fillRect(0, 0, W, H); }
  // the hunter lands on your hero's row, to their right (to their left when the right is too near the screen's edge)
  A.gy = Math.max(INVP.sky.y + 90, Math.min(VH - 30, A.heroY));
  A.sx = A.heroX + INVP.gap <= VW - 50 ? A.heroX + INVP.gap : A.heroX - INVP.gap;
  {
    const g = A.bg.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = '#34305a'; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(4,2,12,0.24)'; g.fillRect(0, 0, W, H);
    // (the dithered dark edges are made once, as pixels in one go, and kept: painted a pixel at a time on every redraw they were
    // most of the page's freeze on a phone, lag report HF5FUT, 2026-12-02)
    if (!INV_EDGE || INV_EDGE.width !== VW || INV_EDGE.height !== VH) {
      INV_EDGE = mk(VW, VH); const l = INV_EDGE.getContext('2d'), D = l.createImageData(VW, VH), px = D.data;
      for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) {
        const dx = (x - VW / 2) / (VW / 2), dy = (y - VH / 2) / (VH / 2), d = Math.sqrt(dx * dx + dy * dy), lvl = Math.max(0, Math.min(16, Math.floor((d - 0.62) * 22)));
        if (BY4[y & 3][x & 3] < lvl) { const i = (y * VW + x) * 4; px[i] = 3; px[i + 1] = 1; px[i + 2] = 6; px[i + 3] = 255; }
      }
      l.putImageData(D, 0, 0);
    }
    g.imageSmoothingEnabled = false; g.drawImage(INV_EDGE, 0, 0, W, H);
  }
}
function invArt(game, redo) {
  if (INV_ART && INV_ART.W === cv.width && INV_ART.H === cv.height && !redo) return INV_ART;
  if (INV_ART && redo) { invArtBg(game, INV_ART); return INV_ART; }
  const W = cv.width, H = cv.height, R = W / VW, A = { W, H, R };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  invArtBg(game, A);
  const keepCtx = ctx, ow = game.world && game.world.overworld ? game.world : game.outside && game.outside.overworld ? game.outside : null;
  // the dark red glow behind the sky circle (logical pixels, 200 x 70; the circle itself is the Layer's, drawn live since
  // 2026-12-04, in drawInvPact)
  A.sky = mk(200, 70);
  {
    const l = A.sky.getContext('2d'), cx = 100, cy = 35, px = (x, y, c) => { l.fillStyle = c; l.fillRect(Math.round(x), Math.round(y), 1, 1); };
    for (let y = -30; y <= 30; y++) for (let x = -96; x <= 96; x++) { const d = (x * x) / 9216 + (y * y) / 900; if (d < 1 && BY4[(cy + y) & 3][(cx + x) & 3] < Math.floor((1 - d) * 8)) px(cx + x, cy + y, '#6a0c1c'); }
  }
  // the beam (logical pixels, 80 wide, from the circle to the ground)
  const beamH = INVP.ground - INVP.sky.y; A.beam = mk(80, beamH);
  {
    const l = A.beam.getContext('2d');
    for (let y = 0; y < beamH; y++) { const t = y / beamH, wd = 38 * (1 - t) + 9 * t; for (let k = Math.round(-wd); k <= Math.round(wd); k++) { const core = Math.abs(k) < wd * 0.35; if (BY4[y & 3][(40 + k) & 3] < (core ? 6 : 3)) { l.fillStyle = core ? '#e83a3a' : '#a01422'; l.fillRect(40 + k, y, 1, 1); } } }
    for (let i = 0; i < 26; i++) { l.fillStyle = '#ffb08a'; l.fillRect(40 + ((i * 29) % 50) - 25, 12 + ((i * 37) % (beamH - 20)), 1, 1); }
  }
  // the dark red glow under the ground circle (logical pixels, 170 x 80; its circle is the Layer's too)
  A.ground = mk(170, 80);
  {
    const l = A.ground.getContext('2d'), cx = 85, cy = 40, px = (x, y, c) => { l.fillStyle = c; l.fillRect(Math.round(x), Math.round(y), 1, 1); };
    for (let y = -34; y <= 34; y++) for (let x = -80; x <= 80; x++) { const d = (x * x) / 6400 + (y * y) / 1156; if (d < 1 && BY4[(cy + y) & 3][(cx + x) & 3] < Math.floor((1 - d) * 8)) px(cx + x, cy + y, '#8a1420'); }
  }
  // the hunter: your own hero drawn once, then turned to a black shape with a red rim
  try {
    const p = (game.world && game.world.player) || (ow && ow.player);
    if (p) {
      // (LAG REPORT 5ZJ98E, 2026-12-04: drawn on a box round the hero, INVP.silBox logical px, not the whole screen: reading back and
      // scanning the full screen's 1.4 million pixels for the shape was ~35 ms on a PC and most of the page's 965 ms on the phone)
      const BX = INVP.silBox, BW = Math.ceil(BX.w * R), BH = Math.ceil(BX.h * R);
      const oc = mk(BW, BH), o = oc.getContext('2d'), cam = { x: p.x - BX.w / 2, y: p.y - BX.foot };
      ctx = o; ctx.setTransform(R, 0, 0, R, -cam.x * R, -cam.y * R);
      // (invuln 0: a hero still blinking after a respawn is drawn as nothing half the time, which left no hunter, 2026-12-04)
      const c = Object.assign(Object.create(Object.getPrototypeOf(p)), p, { x: p.x, y: p.y, z: 0, dir: 2, hat: null, shine: 0, invBless: 0, anim: 'idle', t: 0, driving: null, riding: null, dead: false, alpha: 1, invuln: 0 });
      try { drawActor(c, 0); } finally { ctx = keepCtx; }
      o.setTransform(1, 0, 0, 1, 0, 0);
      const d = o.getImageData(0, 0, BW, BH).data; let x0 = BW, y0 = BH, x1 = 0, y1 = 0;
      for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) if (d[(y * BW + x) * 4 + 3] > 200) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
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
  // (the picture is kept between openings: the forest is drawn twice at most, the second time after the ground has finished
  // building, 0.6 s in; it was redrawn six times on every opening, the rest of HF5FUT's freeze)
  // (made again when the hero's look changed: the falling hunter is their shape)
  const lookKey = `${game.profile.cls}|${JSON.stringify(game.profile.look || {})}`;
  if (INV_ART && INV_ART.lookKey && INV_ART.lookKey !== lookKey) INV_ART = null;
  // (the picture is where you stand, so it is made again on every opening: at the start and once more at 0.6 s)
  if (!m.placed) { m.placed = true; m.fresh = true; if (INV_ART) invArt(game, true); }
  { const A1 = invArt(game); if (!A1.lookKey) { A1.lookKey = lookKey; m.fresh = true; } }
  if (m.fresh && !m.redrawn && m.t > 600) { m.redrawn = true; invArt(game, true); }
  const A = invArt(game), W = A.W, H = A.H, R = A.R, t = m.t, g = ctx;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.globalAlpha = Math.min(1, t / INVP.show); g.drawImage(A.bg, 0, 0); g.globalAlpha = 1;
  const sx = A.sx != null ? A.sx : Math.round(VW * INVP.sky.x), sy = INVP.sky.y, gy = A.gy != null ? A.gy : INVP.ground;
  // the Gate of the Gods rises, its chains snap, it opens and the hands reach out (invgate.js, 2026-12-05, the user: "Yes, the gate";
  // the sky circle, the beam and the falling hunter were drawn here before)
  try { invgPactBack(A, t, now, sx, gy); } catch (err) {}
  // your hero, small and lit, watching
  try {
    const p = game.world && game.world.player;
    if (p) {
      const hx = A.heroX != null ? A.heroX : Math.round(VW * INVP.hero.x), hy2 = A.heroY != null ? A.heroY : INVP.hero.y;
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
      for (let y = -24; y <= 24; y++) for (let x = -34; x <= 34; x++) { const d = (x * x) / 1156 + (y * y) / 576; if (d < 1 && BY4[(hy2 + y) & 3][(hx + x) & 3] < Math.floor((1 - d) * 5)) { g.fillStyle = '#ffe2a0'; g.fillRect((hx + x) * R, (hy2 - 6 + y) * R, Math.ceil(R), Math.ceil(R)); } }
      g.restore();
      const c = Object.assign(Object.create(Object.getPrototypeOf(p)), p, { x: p.x, y: p.y, z: 0, dir: 1, driving: null, riding: null });
      ctx.save(); ctx.setTransform(R, 0, 0, R, (hx - p.x) * R, (hy2 - p.y) * R); drawActor(c, now); ctx.restore();
    }
  } catch (e) {}
  // the hunter walks out of the gate, the hands clinging to them (invgate.js)
  try { invgPactFront(A, t, now, sx, gy); } catch (err) {}
  g.restore();
  // the pact itself
  const k = Math.max(0, Math.min(1, (t - INVP.panelIn) / 600)); if (k <= 0) return;
  if (m.rec) { ctx.save(); ctx.globalAlpha = k; drawInvRecords(game, m, now, INVP.panel); ctx.restore(); return; }
  const P = INVP.panel, pr = game.profile, PP = invPr(pr);
  ctx.save(); ctx.globalAlpha = k;
  ctx.fillStyle = 'rgba(8,3,6,0.9)'; rrect(ctx, P.x, P.y, P.w, P.h, 4); ctx.fill();
  ctx.strokeStyle = '#6e0f12'; ctx.lineWidth = 1.5; rrect(ctx, P.x + 0.75, P.y + 0.75, P.w - 1.5, P.h - 1.5, 4); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,74,58,0.35)'; ctx.lineWidth = 0.6; rrect(ctx, P.x + 3, P.y + 3, P.w - 6, P.h - 6, 3); ctx.stroke();
  const cx = P.x + P.w / 2;
  text('PACT OF THE GODS', cx, P.y + 18, '#ff4a3a', 13);
  // (2026-12-04, the user found words overlapping on a phone: at Large text the "next at 10" note ran over the count and the
  // last line was wider than the page. Each bar's note now has its own line under it, the long line wraps, and the lines sit a
  // little closer to make room.)
  const bar = (y, label, n, col, dark, key) => {
    text(label, P.x + 22, y, '#d8c8c0', 7.5, 'left'); text(`${invNum(Math.min(n, INV.goal))} / ${INV.goal}`, P.x + P.w - 22, y, col, 7.5, 'right');
    ctx.fillStyle = dark; ctx.fillRect(P.x + 22, y + 6, P.w - 44, 4); ctx.fillStyle = col; ctx.fillRect(P.x + 22, y + 6, Math.round((P.w - 44) * Math.min(1, n / INV.goal)), 4);
    // (the milestones: a notch at 10, 25, 50 and 75, lit once reached, and the next one named beside the label)
    for (const M of INV_MILES) { const x = Math.round(P.x + 22 + (P.w - 44) * M.n / INV.goal), got = n >= M.n; ctx.fillStyle = '#0a0204'; ctx.fillRect(x - 2, y + 4, 5, 8); ctx.fillStyle = got ? col : '#6a5a58'; ctx.fillRect(x - 1, y + 5, 3, 6); ctx.fillStyle = got ? '#fff3c0' : '#9a8a88'; ctx.fillRect(x, y + 6, 1, 1); }
    const nx = INV_MILES.find(M => n < M.n);
    if (nx) text(`next at ${nx.n}: ${INV_MILE_NAMES[key][INV_MILES.indexOf(nx)]}, ${nx.seals} seals`, P.x + P.w - 22, y + 17, key === 's' ? '#b8a080' : '#b88a80', 7, 'right');
  };
  // (2026-12-19, tester: "I thought it meant I could invade people". The page read like an invitation to invade others, with a
  // live count of open worlds and "claim 100 victories by invading others". It asks one plain question now: may others invade
  // YOU? Each choice is one line, the one under the cursor lit. Invading others is the hub's INVADE tile, and the page says so.)
  text('Open your world to invaders?', cx, P.y + 37, '#ffe6dc', 10);
  text('Rival hunters may cross into YOUR world and hunt you.', cx, P.y + 51, '#e8d8d0', 7.5);
  text('(To invade other worlds, use INVADE on the hub.)', cx, P.y + 61, '#b8aca8', 7);
  INV_MODES.forEach((M, i) => {
    const y = P.y + 79 + i * 13, on = m.cur === i, x = P.x + 76, room = P.x + P.w - 16 - x;
    if (on) { ctx.save(); ctx.globalAlpha *= 0.7; ctx.fillStyle = M.fill; rrect(ctx, P.x + 14, y - 6, P.w - 28, 12, 3); ctx.fill(); ctx.restore(); }
    text(M.name, P.x + 20, y, M.col, 7.5, 'left');
    const say = M.id === 'on' && !invServer() ? 'No game server here: only Fallen Champions.' : M.say;
    let fs = 7.5; while (fs > 7 && textW(say, fs) > room) fs -= 0.25;
    text(say, x, y, on ? '#fff0ea' : '#cbbcb6', fs, 'left');
  });
  text('Survive 100 invasions and the Gods will bless you.', cx, P.y + 124, '#ffe2c0', 7.5);
  bar(P.y + 136, 'Invasions survived', PP.survived || 0, '#ffd76a', '#3a2e1a', 's');
  text('The whole land is your battlefield. Travel and doors', cx, P.y + 170, '#c9a8a0', 7);
  text('are sealed while a rival hunts you. Nobody loses items.', cx, P.y + 179, '#c9a8a0', 7);
  text('You can change this any time: pause menu, THE PACT.', cx, P.y + 198, '#d8c8c0', 7);
  invPactBtns().forEach((B, i) => {
    const on = m.cur === i, M = B.M;
    ctx.fillStyle = on ? M.fill : '#140608'; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill();
    ctx.strokeStyle = on ? M.edge : '#5a3a3a'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 3); ctx.stroke();
    text(M.name, B.x + B.w / 2, B.y + B.h / 2 + 0.5, on ? M.ink : '#b8a8a8', 8.5);
  });
  // (on a touch screen the keys mean nothing, and their keycaps crowded the RECORDS hint: the buttons are tapped instead)
  if ((typeof TOUCH === 'object' && TOUCH.on)) text('Tap a choice · tap RECORDS for your records', cx, P.y + P.h - 8, '#8a7a78', 7);
  else text('Y: online · O: offline · N or Esc: not today', cx - 18, P.y + P.h - 8, '#8a7a78', 7);
  invRecBtn(P, m.recHot, k);
  ctx.restore();
}
// (joining by link, a co-op friend or an invader: the title's join check runs before anything else on the title, so no title
// wrapper that returns early (the event banner's open window, the save slots) can keep a joining player waiting there)
// THE MAIN MENU STOPS THE HUNT (2026-12-22, the user: "when clicking continue in main menu it goes to invade and not hub"; they saw
// A WORLD HAS OPENED): HUNT IN THE BACKGROUND, left on from earlier, lived on through the main menu, so CONTINUE opened the hub and
// the search crossed you over from there seconds later. The title screen now switches it off (invSeekTitleOff); a crossing or the
// way home (?join, ?invback) passes the title without stopping it. Turn it on again on the INVADE screen.
{ const ut = MAIN_MENU_UPDATE.title; MAIN_MENU_UPDATE.title = (g, m2, d) => { if (typeof netGuestBoot === 'function' && netParams().get('join') && netGuestBoot(g)) return; if (invBackBoot(g)) return; invSeekTitleOff(g); return ut(g, m2, d); }; }
function invSeekTitleOff(g) {
  const q = netParams(); if (q.get('join') || q.get('invback') === '1') return;
  if (!invSeekThisRun() && !(g.invSeek && g.invSeek.go)) return;
  try { sessionStorage.removeItem(INV_SEEK_RUN); } catch (e) {}
  g.invSeek = null;
  for (const pr of [g.saved, g.profile]) if (pr && pr.pact && pr.pact.seek) pr.pact.seek = false;
}
// BACK FROM A HUNT (2026-12-04): an invader's page comes home as index.html?invback=1 and goes straight into their own ADVENTURE
// (it used to stop at the title), with the background search still on. Waits, like a join, until the start-up is done.
function invBackBoot(g) {
  if (g.invBackDone || netParams().get('invback') !== '1') return false;
  if (window.zchAllRun && !window.zchAllRunDone) { if (!window.zchAllRunHook) window.zchAllRunHook = window.zchAllRun.then(() => { window.zchAllRunDone = true; }); return true; }
  if (!g.world || g.scene !== 'title') return true;
  g.invBackDone = true;
  try { history.replaceState(null, '', zchHref('index.html')); } catch (e) {}
  if (!g.saved) return false;
  g.profile = g.saved; g.closeMenu(); g.goAdventure();
  return true;
}
MAIN_MENU_UPDATE.invpact = (g, m2, d) => updateInvPact(g, m2, d);
MAIN_MENU_DRAW.invpact = (g, m2, t) => drawInvPact(g, m2, t);
// the pact is asked every time you go into ADVENTURE (from Lv 10, never as someone's guest; offline only champions come)
{
  const ga = GAME.goAdventure;
  GAME.goAdventure = function (...a) {
    const r = ga.apply(this, a);
    try {
      const pr = this.profile, N = this.net;
      if (pr && (pr.lv || 1) >= INV.minLv && !(N && N.role === 'guest') && !this.inv) {
        // (the first time it asks; after that the saved choice is put back quietly, and it is changed in the pause menu's THE PACT
        // row: the page no longer comes back on a timer, 2026-12-19)
        const P = invPr(pr);
        // (2026-12-25: not answered yet = ONLINE until the page asks, invAskTick)
        if (!P.mode) {
          P.auto = true; P.advMs = 0; P.nextMs = invNextAsk(); invSetMode(this, 'on', true); this.save();
          this.toast(invServer() ? 'THE PACT is ONLINE: rival hunters may come. Change it in the pause menu' : 'THE PACT is ONLINE: Fallen Champions may come. Change it in the pause menu', INV.col);
        } else if (P.mode !== 'none') invSetMode(this, P.mode, true);
      }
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
      invSeekTick(G, dt);
      invAskTick(G, dt);
      invPauseRowSync(G);
      invWallJoin();
      // (never over a hunt, or while a champion's coming is foretold: it waits for the next free moment)
      if (G && G.invPactDue && G.scene === 'world' && !G.menu && !invLive(G) && !G.invOmen) {
        G.invPactDue = 0; if (G.toasts) G.toasts.length = 0; G.openMenu(invPactMenu()); invSound('drone'); return;
      }
    } catch (e) { console.warn('pact', e); }
    const r = uw(dt);
    try { invChampFrame(G, dt); } catch (e) { console.warn('champion', e); }
    return r;
  };
}

// ---------------------------------------------------------------- INVADE (a hub tile, menu type 'invfind')
// (2026-12-04, the user: "i want it to take same amount of size as adventure but it at the bottom". It was a slim red strip;
// now it is a full-width tile under the hub's bottom row, as tall as ADVENTURE, with the hub tiles' frame. Its window shows
// Hearthvale at night (pvp.js HUB_L made the tiers shorter to fit it). Down from the bottom row selects it, up goes back; a click
// or tap anywhere chooses it.)
// (2026-12-05, the user: "the invasion image in the hub doesnt make sense", then, once invaders came through the Gate of the Gods
// (invgate.js), "C, build it": the window shows that gate open, its eleven hands reaching out of the dark and two red eyes in the
// doorway, no hero; the icon is the same door, small and open, eyes inside. It was a red sky circle, beam and ground circle with a
// black hunter of your shape, the old arrival. Mock-ups: tools/art/invasion/hub_tile_gate_mock.js.)
const INV_TILE = () => ({ x: HUB_L.right.x, y: HUB_L.util.y + HUB_L.util.h + HUB_L.gap, w: HUB_L.right.w, h: HUB_L.prim.h });
let INV_HUB_PIC = null;
// the tile's picture, made once (again only when the screen size or the town picture changes): the town darkened to night and
// faded in from the left at screen resolution, a red glow where the gate stands; P.gate is the gate's own canvas (invHubGate)
// (the gate drawn at s of its size, held at gate-clock t: hands out, eyes lit; it stands at P.cx, its spot 10 px below P.gy)
const INV_HUB_GATE = { s: 0.75, t: 4000 };
function invHubPic(game, w, h) {
  const R = cv.width / VW, key = `${w}x${h}@${R}|${HUB_SNAP ? 1 : 0}`;
  if (INV_HUB_PIC && INV_HUB_PIC.key === key) return INV_HUB_PIC;
  const mk = (a, b) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(a)); c.height = Math.max(1, Math.round(b)); return c; };
  const P = { key, R, w, h, bg: mk(w * R, h * R), gate: mk(w * R, h * R), cx: Math.round(w * 0.6), gy: h - 13 };
  const g = P.bg.getContext('2d'), W = P.bg.width, H = P.bg.height;
  if (HUB_SNAP) {
    const SR = HUB_SNAP.width / VW, sw = Math.min(VW, w * 2), sh = Math.min(VH, h * 2), sx = VW / 2 - sw / 2, sy = Math.min(VH - sh, VH / 2 - sh / 2 + 34);
    g.imageSmoothingEnabled = false; g.drawImage(HUB_SNAP, sx * SR, sy * SR, sw * SR, sh * SR, 0, 0, W, H);
  } else { const sk = g.createLinearGradient(0, 0, 0, H); sk.addColorStop(0, '#0a0c1c'); sk.addColorStop(1, '#1c1424'); g.fillStyle = sk; g.fillRect(0, 0, W, H); }
  // (night, the way the pact page darkens the Wilds)
  g.globalCompositeOperation = 'multiply'; g.fillStyle = '#34305a'; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(4,2,12,0.12)'; g.fillRect(0, 0, W, H);
  // (a red glow on the ground before the gate)
  { const gx = P.cx * R, gy = P.gy * R, rg = g.createRadialGradient(gx, gy, 2, gx, gy, 46 * R); rg.addColorStop(0, 'rgba(255,60,40,0.4)'); rg.addColorStop(1, 'rgba(255,60,40,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = rg; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  // (faded in from the left, so it melts into the tile)
  g.globalCompositeOperation = 'destination-in'; { const fg = g.createLinearGradient(0, 0, 60 * R, 0); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = fg; g.fillRect(0, 0, W, H); }
  g.globalCompositeOperation = 'source-over';
  INV_HUB_PIC = P;
  return P;
}
// the gate in the tile's window, painted into P.gate each frame (its hands sway): the Gate of the Gods' own drawing (invgate.js
// invgDrawBack/invgDrawFront) held open at INV_HUB_GATE.t, the stone shaded for night as on the Pact page. False until its art loads.
function invHubGate(P, now) {
  if (typeof invgArt !== 'function' || !invgArt()) return false;
  const G = INV_HUB_GATE, g = P.gate.getContext('2d'), keep = ctx;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, P.gate.width, P.gate.height);
  ctx = g;
  try {
    g.setTransform(P.R * G.s, 0, 0, P.R * G.s, 0, 0); g.imageSmoothingEnabled = false;
    const D = { phase: 'fall', fallT: G.t, land: { x: Math.round(P.cx / G.s), y: Math.round((P.gy + 10) / G.s) }, shade: INVG.pactShade };
    invgDrawBack(D, now); invgDrawFront(D, null, now);
  } catch (e) { return false; } finally { ctx = keep; }
  return true;
}
// the icon's gate (2026-12-05, the user: "the invade door on the banner doesnt blend wells", "i was talking about the door on the
// left", then "C, build it"): the open door (frame 9) at k screen px per art px, its doorway black, the stone shaded into the tile's
// dark reds and fading out at its foot instead of a flat cut; drawn at sc of that (mock-ups tools/art/invasion/hub_icon_gate_mock.js).
// Made once per screen resolution; null until the gate's art loads.
let INV_ICON_DOOR = null;
function invIconDoor() {
  if (INV_ICON_DOOR && INV_ICON_DOOR.res === RES) return INV_ICON_DOOR;
  const A = typeof invgArt === 'function' && invgArt(); if (!A) return null;
  const k = Math.max(1, Math.round(RES * 0.55)), w = INVG_DW * k, h = INVG_DH * k, c = document.createElement('canvas'); c.width = w; c.height = h;
  const o = c.getContext('2d'); o.imageSmoothingEnabled = false;
  o.fillStyle = INVG.red.blk; for (const [x, y] of A.hole) o.fillRect(x * k, y * k, k, k);
  o.drawImage(A.door[9].c, 0, 0, w, h);
  o.globalCompositeOperation = 'source-atop'; o.fillStyle = 'rgba(120,20,30,0.45)'; o.fillRect(0, 0, w, h); o.fillStyle = 'rgba(10,2,8,0.3)'; o.fillRect(0, 0, w, h);
  o.globalCompositeOperation = 'destination-out'; const fg = o.createLinearGradient(0, h * 0.72, 0, h); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,1)'); o.fillStyle = fg; o.fillRect(0, 0, w, h);
  return (INV_ICON_DOOR = { res: RES, c, k, sc: 0.72 });
}
// the tile, in the hub tiles' own look (pvp.js hubTile): dark glass, a wash of red from the left, the gold corners, and when
// chosen a lift, a red glow, the light sweep and an Enter cue
function drawInvTile(game, T, on, now) {
  const pr = game.profile, locked = (pr.lv || 1) < INV.minLv, col = INV.col, x = T.x, y = T.y + (on ? -2 : 0), seeking = !!invPr(pr).seek;
  ctx.save();
  ctx.shadowColor = on ? hexA(col, 0.7) : 'rgba(0,0,0,0.6)'; ctx.shadowBlur = (on ? 10 : 4) * RES; ctx.shadowOffsetY = on ? 0 : 1.5 * RES;
  const g = ctx.createLinearGradient(0, y, 0, y + T.h); g.addColorStop(0, on ? 'rgba(58,14,18,0.96)' : 'rgba(34,10,13,0.9)'); g.addColorStop(1, on ? 'rgba(26,6,10,0.93)' : 'rgba(10,4,10,0.88)');
  ctx.fillStyle = g; rrect(ctx, x, y, T.w, T.h, 6); ctx.fill();
  ctx.restore();
  // the window: Hearthvale at night, the gate open in it, the hands reaching out of the dark, the eyes in the doorway
  const vx = x + T.w * 0.48, vy = y + 4, vw = Math.round(T.w * 0.52 - 4), vh = T.h - 8, P = invHubPic(game, vw, vh);
  ctx.save(); rrect(ctx, vx, vy, vw, vh, 6); ctx.clip(); ctx.imageSmoothingEnabled = false;
  if (!on || locked) ctx.globalAlpha = locked ? 0.5 : 0.85;
  ctx.drawImage(P.bg, vx, vy, vw, vh);
  if (invHubGate(P, now)) ctx.drawImage(P.gate, vx, vy, vw, vh);
  ctx.restore();
  // a wash of red from the left, the inner line, the gold corners, the glassy top bevel
  const wg = ctx.createLinearGradient(x, 0, x + T.w * 0.7, 0); wg.addColorStop(0, hexA(col, locked ? 0.05 : on ? 0.22 : 0.12)); wg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = wg; rrect(ctx, x, y, T.w, T.h, 6); ctx.fill();
  ctx.strokeStyle = on ? hexA(col, 0.9) : locked ? 'rgba(150,140,120,0.3)' : 'rgba(176,36,42,0.6)'; ctx.lineWidth = on ? 1.2 : 0.7; rrect(ctx, x + 2.5, y + 2.5, T.w - 5, T.h - 5, 5); ctx.stroke();
  ctx.save(); if (locked) ctx.globalAlpha = 0.55; if (!hubFrame(x - 3, y - 3, T.w + 6, T.h + 6, 0.62)) { ctx.strokeStyle = goldFrameGrad(y, T.h); ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, T.w - 1, T.h - 1, 6); ctx.stroke(); } ctx.restore();
  { const bv = ctx.createLinearGradient(0, y + 3, 0, y + 10); bv.addColorStop(0, 'rgba(255,255,255,0.10)'); bv.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = bv; ctx.fillRect(x + 4, y + 3, T.w - 8, 7); }
  if (on) {
    ctx.save(); rrect(ctx, x, y, T.w, T.h, 6); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
    const k = ((now / 1800) % 1.4) - 0.2, sx = x + k * T.w, sg = ctx.createLinearGradient(sx - 34, 0, sx + 34, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,200,180,0.14)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg; ctx.fillRect(x, y, T.w, T.h); ctx.restore();
  }
  // the icon: a ring with the gate in it, open, in the tile's dark reds, red eyes in its dark
  const cx = x + 44, cy = y + T.h / 2, pulse = on ? 0.5 + 0.5 * Math.sin(now / 520) : 0;
  ctx.strokeStyle = hexA(col, locked ? 0.25 : 0.35 + 0.35 * pulse); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = hexA(locked ? '#8a826e' : col, 0.1 + 0.08 * pulse); ctx.beginPath(); ctx.arc(cx, cy, 22, 0, Math.PI * 2); ctx.fill();
  ctx.save(); if (locked) ctx.globalAlpha = 0.5;
  { const I = invIconDoor();
    if (I) {
      // (placed on whole screen pixels, clipped to the ring)
      const m = ctx.getTransform(), dw = I.c.width * I.sc / RES, dh = I.c.height * I.sc / RES, top = cy - dh * 0.55;
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, 21.5, 0, Math.PI * 2); ctx.clip(); ctx.imageSmoothingEnabled = false;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(I.c, Math.round(m.e + (cx - dw / 2) * m.a), Math.round(m.f + top * m.d), Math.round(I.c.width * I.sc), Math.round(I.c.height * I.sc));
      ctx.restore();
      if (Math.sin(now / 1300) > -0.9) { const ey = Math.round(top + 46 * I.k * I.sc / RES);
        ctx.fillStyle = '#ff3a2e'; ctx.fillRect(cx - 3, ey, 2, 1.2); ctx.fillRect(cx + 1, ey, 2, 1.2); ctx.fillStyle = '#ffd0b0'; ctx.fillRect(cx - 3, ey, 0.8, 1.2); ctx.fillRect(cx + 1, ey, 0.8, 1.2); }
    } else { ctx.fillStyle = '#030204'; ctx.fillRect(Math.round(cx) - 3, Math.round(cy) - 8, 6, 17); ctx.fillStyle = '#ff2a24'; ctx.fillRect(Math.round(cx) - 2, Math.round(cy) - 5, 1, 1); ctx.fillRect(Math.round(cx) + 1, Math.round(cy) - 5, 1, 1); }
  }
  ctx.restore();
  // the title and its line
  if (on && !locked) goldText('INVADE', x + 84 + goldTextW('INVADE', 17) / 2, y + T.h / 2 - 14, 17, { spacing: 2, glow: hexA(col, 0.7) });
  else headText('INVADE', x + 84, y + T.h / 2 - 14, locked ? '#8a826e' : '#ff8a7a', 17, 'left');
  const sub = seeking ? `Crossing worlds${'.'.repeat(1 + Math.floor(now / 500) % 3)}` : 'Cross into a hunter\'s world and claim victory';
  hubWrap(sub, 7.5, T.w * 0.48 - 70, 3).forEach((s, i) => text(s, x + 84, y + T.h / 2 + 6 + i * 10, locked ? '#8a826e' : seeking ? '#ff8a7a' : on ? '#ffe0d8' : '#c9a8a0', 7.5, 'left', false));
  if (on && !locked) { const ew = textW('Enter ▶', 8) + 12; ctx.fillStyle = 'rgba(10,4,8,0.75)'; rrect(ctx, x + T.w - 14 - ew, y + T.h - 22, ew, 13, 6.5); ctx.fill(); ctx.strokeStyle = hexA(col, 0.7); ctx.lineWidth = 0.7; rrect(ctx, x + T.w - 13.6 - ew, y + T.h - 21.6, ew - 0.8, 12.2, 6); ctx.stroke(); text('Enter ▶', x + T.w - 14 - ew / 2, y + T.h - 15.4, '#ff8a7a', 8); }
  // (below Lv 10: the level plate across the foot, as on the hub's other locked tiles)
  if (locked) {
    const s = `LOCKED · OPENS AT Lv ${INV.minLv}`, sz = 8, tw = textW(s, sz) + 14, ly = y + T.h - 17, lx = x + (T.w - tw) / 2;
    ctx.fillStyle = 'rgba(8,6,14,0.88)'; rrect(ctx, lx, ly, tw, 13, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,120,0.7)'; ctx.lineWidth = 0.8; rrect(ctx, lx + 0.4, ly + 0.4, tw - 0.8, 12.2, 6); ctx.stroke();
    text(s, lx + tw / 2, ly + 6.8, '#ffe9a8', sz);
  }
}
{
  const base = updateHub;
  updateHub = (game, m, dt) => {
    try { invSeekTick(game, dt); } catch (e) { console.warn('invade search', e); }
    if (game.invSeek && game.invSeek.go) return;
    const S = INV_TILE();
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
    try { drawInvTile(game, INV_TILE(), !!m.invOn, now); } catch (e) { console.warn('invade tile', e); }
    try { invSeekDraw(game, now); } catch (e) {}
    return r;
  };
}
{
  const hc = hubChoose;
  hubChoose = (game, id) => {
    if (id !== 'invade') return hc(game, id);
    if ((game.profile.lv || 1) < INV.minLv) { game.toast(`Invasions open at Lv ${INV.minLv}`, '#ffb07a'); return; }
    if (!invServer()) { game.openMenu({ type: 'invfind', t: 0, msg: '', state: 'offline' }); return; }
    game.openMenu(invFindMenu(game));
  };
}
// THE INVADE SCREEN (2026-12-04, the user: "remove the face of champion option ... and can have it serching in backround for
// people as you play. Example: player agrees and first person it finds auto joins that world"). It looks once at opening. If no
// world is open it offers HUNT IN THE BACKGROUND: once agreed (pr.pact.seek, kept in the save) the game keeps looking while you
// play (invSeekTick), and the first world it finds takes you in after a 5 s warning you can stay out of (the user chose the
// warning). The FACE A CHAMPION practice hunt is gone: champions only come through the pact.
function invFindMenu(game) { const m = { type: 'invfind', t: 0, msg: '', state: 'look' }; invSearch(game, m); return m; }
function invSearch(game, m) {
  m.state = 'look'; m.msg = ''; m.t = 0;
  invFind(game).then(r => {
    if (game.menu !== m) return;
    m.state = 'found'; m.found = r; m.t = 0;
    invSound('arrive');
  }).catch(() => { if (game.menu !== m) return; m.state = invPr(game.profile).seek ? 'seeking' : 'none'; m.t = 0; });
}
// ask the server for a world (2026-12-07): a found world, or { none, pact, ready } (pact: worlds online with a pact, ready: open
// right now), kept in game.invLook for the status line
// (peek: only look, holding nothing: CROSS BACK's card asks every 2 s whether the invader's world is open yet, invmore.js)
function invFind(game, want, peek) {
  invCid(game.profile);
  // (me: your own world's id, so the server keeps you apart from a hunter you just met through CROSS BACK, 2 minutes)
  const q = 'invfind?lv=' + (game.profile.lv || 1) + (typeof NET_PROTO !== 'undefined' ? '&pv=' + NET_PROTO.v + '&pmin=' + NET_PROTO.min : '') + (peek ? '' : '&claim=1') + '&sid=' + INV_SID + '&me=' + encodeURIComponent(invCid(game.profile)) + (want ? '&want=' + encodeURIComponent(want) : '') + invNotMine(game);
  return fetch(srvUrl('net/' + q)).then(r => r.json().catch(() => ({})).then(j => {
    if (r.ok && j && j.room) { if (!peek) game.invLook = { at: performance.now(), pact: null, ready: 1 }; return j; }
    if (want) return Promise.reject(j && j.wait ? { wait: j.wait } : j && j.gone ? 'gone' : 'closed');
    game.invLook = { at: performance.now(), pact: j && j.pact != null ? j.pact : null, ready: (j && j.ready) || 0, place: (j && j.place) || 0, line: (j && j.line) || 0 };
    return Promise.reject(r.status);
  }), e => { game.invLook = { at: performance.now(), err: true }; return Promise.reject(e); });
}
// ONE SIGN FOR THE SEARCH (2026-12-08, the user: "isn't it the same as the crossing symbol, why do we need 2", then BUILD IT to
// no bar, the CROSS mark showing the state, a tap on it for the reason): the red line under the clock is gone (invSeekLine says
// nothing; daynight.js still asks). The CROSS mark beside the health shows the state: its lights go round while it searches,
// stand still and dim while it waits, and turn grey while the game server doesn't answer. A tap or click on it (invSeekTick)
// says why in a toast. invSeekState gives both: k 'run' / 'wait' / 'err' and the words.
function invSeekLine() { return ''; }
function invSeekWhy(game) {
  const pr = game.profile, N = game.net, w = game.world, p = w && w.player;
  if (!invServer()) return 'there is no game server here';
  if (game.invGuest || (N && N.role === 'guest') || netGuestList(game).some(G => !G.inv)) return 'friends are in your world';
  if (invLive(game) || game.invOmen) return 'a hunt is on';
  if (game.invPactDue) return 'the pact page is about to open';
  if (game.scene === 'hub') return game.menu && game.menu.type !== 'hub' ? 'a menu is open' : '';
  if (game.scene !== 'world') return 'you are not out in the world';
  if (game.menu) return 'a menu is open';
  if (!p || p.dead) return 'you are down';
  if (w.event) return 'an event is playing';
  return (pr.lv || 1) < INV.minLv ? `it opens at Lv ${INV.minLv}` : 'it will go on in a moment';
}
function invSeekState(game) {
  const S = game.invSeek, L = game.invLook;
  if (!invSeekOk(game)) return { k: 'wait', why: 'Search paused: ' + invSeekWhy(game) };
  if (S && S.stayUntil && performance.now() < S.stayUntil) return { k: 'wait', why: 'Search resting: you chose to stay. It goes on in a while' };
  if (L && L.err) return { k: 'err', why: 'Search waiting: the game server is not answering' };
  if (!L || L.pact == null) return { k: 'run', why: 'Searching for an open world…' };
  if (!L.pact) return { k: 'run', why: 'Searching: no pact world online yet' };
  if (L.ready && L.place > 1) return { k: 'run', why: `Searching: ${invOrd(L.place)} in line for ${L.ready} open world${L.ready === 1 ? '' : 's'}` };
  return { k: 'run', why: `Searching: ${L.pact} pact world${L.pact === 1 ? '' : 's'} online, none open (indoors or mid-hunt)` };
}
// the CROSS mark's place (drawHUD below), for its tap: a little bigger than the mark, for a finger
const INV_CROSS_BOX = game => { const y = game.inv ? 25 : 9; return { x: 180, y: y - 7, w: 52, h: 22 }; };
const invOrd = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
// (never your own world, when your pact has opened one)
const invNotMine = game => (game.net && game.net.role === 'host' && game.net.room ? '&not=' + game.net.room : '');
// (the records sit in the middle of the INVADE screen)
const INV_FIND_PANEL = () => ({ x: Math.round(VW / 2 - 143), y: 46, w: 286, h: 262 });
function updateInvFind(game, m, dt) {
  m.t += dt;
  if (m.rec) { updateInvRecords(game, m, INV_FIND_PANEL()); return; }
  if (m.state === 'found') {
    if (m.t > 1600 && !m.gone) { m.gone = true; invCross(game, m.found); }
    return;
  }
  const act = id => {
    if (id === 'search') invSearch(game, m);
    else if (id === 'seek') invSeekSet(game, true);
    else if (id === 'stop') { invSeekSet(game, false); m.state = 'none'; }
    else if (id === 'rec') invRecOpen(game, m);
    else game.closeMenu();
  };
  for (const B of invFindBtns(m)) if (clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; act(B.id); return; }
  if (hit('KeyR')) { act('rec'); return; }
  if (hit('Escape')) { act('back'); return; }
  if (m.state === 'none' && hit('Enter', 'Space', 'KeyJ')) { act('seek'); return; }
  if (m.state === 'seeking' && hit('Enter', 'Space', 'KeyJ')) { act('search'); return; }
  if (m.state === 'seeking' && hit('KeyX')) { act('stop'); return; }
}
// the screen's buttons, tappable
function invFindBtns(m) {
  const ids = m.state === 'look' ? ['rec', 'back'] : m.state === 'none' ? ['seek', 'rec', 'back'] : m.state === 'seeking' ? ['search', 'stop', 'rec', 'back'] : ['rec', 'back'];
  const names = { seek: 'CROSS WORLDS', search: 'SEARCH NOW', stop: 'STOP CROSSING', rec: 'RECORDS', back: 'BACK' }, gap = 6;
  const wd = id => Math.max(50, Math.ceil(textW(names[id], 7.5)) + 16);
  const tot = ids.reduce((s, id) => s + wd(id), 0) + gap * (ids.length - 1); let x = Math.round(VW / 2 - tot / 2);
  return ids.map(id => { const w = wd(id), B = { id, name: names[id], x, y: Math.round(VH / 2 + 62), w, h: 18 }; x += w + gap; return B; });
}
// (2026-12-08, BUILD IT) the INVADE screen's figure: a pale kneeling figure in a red spray, from the user's own picture
// (assets/ui/inv_keeper.png, made by tools/make_inv_keeper.py), in place of the red rings. While crossing, a few of the
// spray's specks glow brighter and drift slowly from speck to speck.
const INV_KEEPER = { reds: null };
function invKeeperDraw(cx, footY, lit, now) {
  const im = img('assets/ui/inv_keeper.png');
  if (!im || !im.naturalWidth) return;
  const x = Math.round(cx - im.naturalWidth / 2), y = Math.round(footY - im.naturalHeight);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, x, y);
  if (lit) {
    if (!INV_KEEPER.reds) {
      INV_KEEPER.reds = [];
      try {
        const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
        const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data;
        for (let i = 0; i < d.length; i += 4) if (d[i + 3] && d[i] > 180 && d[i + 1] < 90) INV_KEEPER.reds.push(i / 4);
      } catch (e) {}
    }
    const R = INV_KEEPER.reds, w = im.naturalWidth, step = Math.floor(now / 450);
    ctx.fillStyle = '#ff9678';
    for (let k = 0; k < 14 && R.length; k++) {
      const n = R[((step + k * 7) * 2654435761 >>> 0) % R.length];
      ctx.fillRect(x + n % w, y + Math.floor(n / w), 1, 1);
    }
  }
  ctx.restore();
}
function drawInvFind(game, m, now) {
  ctx.fillStyle = 'rgba(4,1,4,0.94)'; ctx.fillRect(0, 0, VW, VH);
  if (m.rec) { drawInvRecords(game, m, now, INV_FIND_PANEL()); return; }
  const cx = VW / 2, cy = VH / 2 - 20;
  invKeeperDraw(cx, cy + 24, m.state === 'seeking' || m.state === 'look' || m.state === 'found', now);
  headText('INVADE', cx, 64, '#ff4a3a', 16);
  const dots = () => { for (let i = 0; i <= Math.floor(now / 400) % 3; i++) { ctx.fillStyle = '#ff8a7a'; ctx.fillRect(cx - 4 + i * 4, cy + 52, 2, 2); } };
  if (m.state === 'look') { text('Searching for a world to cross into', cx, cy + 40, '#e8d8d0', 9); dots(); }
  else if (m.state === 'found') { text(`A world has opened: ${m.found.name || 'a hunter'} (Lv ${m.found.lv || '?'})`, cx, cy + 40, '#ffe0d0', 9); text('Crossing over…', cx, cy + 56, '#ff8a7a', 8); }
  else if (m.state === 'offline') text('Invading needs a game server (SETTINGS > GAME SERVER).', cx, cy + 40, '#e8d8d0', 9);
  else if (m.state === 'seeking') { text('Crossing worlds.', cx, cy + 36, '#ffe0d0', 9); text('Keep playing: the first world that opens takes you in, after a 5 s warning.', cx, cy + 50, '#c9a8a0', 7.5); }
  else { text('No world is open to invaders right now.', cx, cy + 36, '#e8d8d0', 9); text('Cross worlds: keep playing, and the first world that opens takes you in.', cx, cy + 50, '#c9a8a0', 7.5); }
  // (2026-12-07, the user: "change it from backround hunt to Finding prey", then "Crossing Worlds": every word of it reads that now)
  // (2026-12-07) what the last look saw: a world only opens while its hunter is out in the Wilds or a town, not indoors or on the hub
  { const L = game.invLook; if ((m.state === 'seeking' || m.state === 'none') && L && L.pact != null) text(L.ready && L.place > 1 ? `You are ${invOrd(L.place)} in line: the hunters before you cross first` : L.pact ? `${L.pact} pact world${L.pact === 1 ? '' : 's'} online now, none open: their hunters are indoors, on the hub or mid-hunt` : 'No pact world online on this server yet', cx, cy + 62, '#e0b0a8', 7); }
  if (m.state !== 'found') {
    for (const B of invFindBtns(m)) {
      const hot = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h, main = B.id === 'seek' || (B.id === 'search' && m.state === 'seeking');
      ctx.fillStyle = hot || main ? '#4a0a0e' : '#1a0608'; rrect(ctx, B.x, B.y, B.w, B.h, 3); ctx.fill();
      ctx.strokeStyle = hot || main ? '#ff5a4a' : '#5a1a1e'; ctx.lineWidth = main ? 1 : 0.8; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 3); ctx.stroke();
      text(B.name, B.x + B.w / 2, B.y + 9.5, hot || main ? '#ffffff' : '#e0c8c0', 7.5);
    }
    const touch = typeof TOUCH === 'object' && TOUCH.on;
    const hint = touch ? 'Tap a choice' : m.state === 'look' ? 'R: records · Esc: back' : m.state === 'none' ? 'Enter: cross worlds · R: records · Esc: back' : m.state === 'seeking' ? 'Enter: search now · X: stop crossing · R: records · Esc: back' : 'R: records · Esc: back';
    text(hint, cx, VH / 2 + 92, '#9a8a88', 7);
  }
  text('Win and claim gold, ranked points and invasion seals · lose and you keep everything, and a seal', cx, VH - 22, '#8a7a78', 7);
}
// ---------------------------------------------------------------- HUNTING IN THE BACKGROUND
// While pr.pact.seek is on, the game asks the server for an open world every INV_SEEK.every as you play (the hub, towns and the
// wilds), never mid-hunt, in a menu, while the pact page is due or while co-op friends are in
// your room. The world it finds is held for you on the server (claim=1, 20 s), a banner warns for INV_SEEK.warn, and then you
// cross. Esc or a tap on the banner keeps you here (the search waits INV_SEEK.stay, then goes on). The search stays on until
// you stop it on the INVADE screen; after the hunt you come straight back into your own ADVENTURE (?invback=1).
// (2026-12-07, the user: "When you pick online is the hunt actively trying to find a world thats online non stop": it asked every
// 12 s; now every 5 s, the first ask 3 s after you start)
// (2026-12-07, the line on the server, first come first served: every 2 s, so you keep your place and cross soon after a world opens)
const INV_SEEK = { every: 2000, first: 1500, warn: 5000, stay: 90000 };
function invSeekSet(game, on) {
  const P = invPr(game.profile); P.seek = !!on; INV_SEEK_SEEN.add(P);
  try { if (on) sessionStorage.setItem(INV_SEEK_RUN, '1'); else sessionStorage.removeItem(INV_SEEK_RUN); } catch (e) {}
  game.save();
  game.invSeek = { t: INV_SEEK.first, busy: false, go: null };
  if (on) { game.closeMenu(); invSound('cross'); game.toast('Crossing worlds: keep playing. The first world that opens takes you in', INV.col); }
  else game.toast('You stopped crossing worlds', '#c9a8a0');
}
function invSeekOk(game) {
  const pr = game.profile, N = game.net; if (!pr || (pr.lv || 1) < INV.minLv || !invServer()) return false;
  if (game.invGuest || (N && N.role === 'guest') || netGuestList(game).some(G => !G.inv)) return false;
  if (invLive(game) || game.invOmen || game.invPactDue) return false;
  if (game.scene === 'hub') return !game.menu || game.menu.type === 'hub';
  if (game.scene !== 'world' || game.menu) return false;
  // (2026-12-20, the user: "remove that restriction": a boss or Guardian nearby no longer pauses the search; Fallen Champions
  // still keep away from bosses, invChampCalm)
  const w = game.world, p = w && w.player; return !(!p || p.dead || w.event);
}
function invCross(game, found) {
  try { game.save(); } catch (e) {}
  try { if (game.inv) invShut(game); } catch (e) {}
  // (the crossing's own loading screen reads this note: loadscreen.js CROSS)
  try { sessionStorage.setItem('zch_cross', JSON.stringify({ d: 'in', name: found.name || '', lv: found.lv || 0, at: Date.now() })); } catch (e) {}
  location.href = zchHref(`index.html?join=${found.room}&seed=${found.seed}&inv=1`);
}
// (below the area name and clock at the top of the world)
const INV_SEEK_BANNER = () => ({ x: Math.round(VW / 2 - 130), y: 50, w: 260, h: 40 });
function invSeekTick(game, dt) {
  if (!game || !game.profile) return;
  const P = invPr(game.profile), S = game.invSeek || (game.invSeek = { t: INV_SEEK.first, busy: false, go: null });
  // (a tap or click on the CROSS mark: why it is searching or waiting; the HUD only shows the mark out in the world, menus closed)
  if (P.seek && !S.go && !game.invGuest && game.scene === 'world' && !game.menu && mouse.click) {
    const B = INV_CROSS_BOX(game);
    if (mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h) {
      mouse.click = false; game.toast(invSeekState(game).why, '#ffb0a0');
    }
  }
  if (S.go) {
    if (!P.seek || !invSeekOk(game)) { S.go = null; S.t = INV_SEEK.every; game.toast('The way closed before you crossed. The search goes on', '#ffb07a'); return; }
    const B = INV_SEEK_BANNER();
    if (hit('Escape') || clicked(B.x, B.y, B.w, B.h)) {
      consume('Escape'); mouse.click = false; S.go = null; S.t = INV_SEEK.stay; S.stayUntil = performance.now() + INV_SEEK.stay;
      game.toast('You stay in your world. The search goes on in a while', '#c9a8a0'); return;
    }
    S.go.t -= dt;
    if (S.go.t <= 0 && !S.go.gone) { S.go.gone = true; invCross(game, S.go.found); }
    return;
  }
  if (!P.seek || !invSeekOk(game)) return;
  if ((S.t -= dt) > 0 || S.busy) return;
  S.t = INV_SEEK.every; S.busy = true;
  invFind(game).then(r => {
    S.busy = false;
    if (!r || !r.room || !P.seek || !invSeekOk(game) || game.invSeek !== S) return;
    S.go = { found: r, t: INV_SEEK.warn }; invSound('arrive');
  }).catch(() => { S.busy = false; });
}
// the warning banner, at the top of the screen: who, and the count
function invSeekDraw(game, now) {
  const S = game && game.invSeek, G = S && S.go; if (!G) return;
  const B = INV_SEEK_BANNER(), n = Math.max(1, Math.ceil(G.t / 1000)), f = G.found;
  resetView(); ctx.save();
  ctx.fillStyle = 'rgba(10,2,4,0.94)'; rrect(ctx, B.x, B.y, B.w, B.h, 4); ctx.fill();
  ctx.strokeStyle = Math.sin(now / 250) > 0 ? '#ff5a4a' : 'rgba(255,74,58,0.6)'; ctx.lineWidth = 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 4); ctx.stroke();
  goldText('A WORLD HAS OPENED', B.x + B.w / 2, B.y + 10, 9, { spacing: 1, glow: 'rgba(255,74,58,0.7)' });
  text(`${f.name || 'A hunter'} (Lv ${f.lv || '?'}) · crossing in ${n}`, B.x + B.w / 2, B.y + 22, '#ffe0d8', 8);
  text(typeof TOUCH === 'object' && TOUCH.on ? 'Tap here to stay' : 'Esc or click here: stay', B.x + B.w / 2, B.y + 32, '#c9a8a0', 7);
  ctx.restore();
}
MAIN_MENU_UPDATE.invfind = (g, m2, d) => updateInvFind(g, m2, d);
MAIN_MENU_DRAW.invfind = (g, m2, t) => drawInvFind(g, m2, t);
// ---------------------------------------------------------------- in the world: the circle and beam, the HUD, the radar, the halo
// THE ARRIVAL (2026-12-04, BUILD IT): the red sky circle, its dotted beam and the ground circle, the two circles drawn as the
// Layer's own ground circle (effects.js drawGroundCircle: runes, a seven-point star and nodes, slowly turning) in blood reds.
// The user first disliked the plain red rings ("lets use the Layer but make it evil"); a whole Blood Layer arrival (column,
// aura, upright circle) was built, then they said "the original was fine i just wanted the top and bottom circle layer
// cirlces", saw that mock-up (tools/art/invasion/mockups/lc_*.png) and said BUILD IT. The beam is the original one.
const INV_RING = { tint: ['#ff2a24', '#b0101e', '#ff6a5a', '#7a0010'], sky: [48, 13], ground: [38, 12], hold: 1500 };
// how strongly the arrival shows (0-1), or null once it is over: in over the fall's first 0.5 s, out over 1.5 s after landing
function invArrivalK(D) {
  if (D.phase === 'fall') return Math.min(1, (D.fallT || 0) / 500);
  if (D.phase === 'fight' && D.t > INV.time - INV_RING.hold) return Math.max(0, (D.t - (INV.time - INV_RING.hold)) / INV_RING.hold);
  return null;
}
// the invader's own body on this screen: the champion or the guest's actor for a host, your own hero for an invader
function invArrivalActor(game, D) { return D.champ || (game.net && game.net.role === 'host') ? invFoeActor(game, D) : game.world && game.world.player; }
// one Layer ground circle in blood reds
function invLayerRing(x, y, rx, ry, now, al) {
  const prev = CIRCLE_TINT; CIRCLE_TINT = INV_RING.tint;
  ctx.save();
  try { drawGroundCircle(ctx, x, y, rx, ry, now, al); } finally { ctx.restore(); CIRCLE_TINT = prev; }
}
// the arrival at the landing spot: the dark disc under the sky circle, the beam, a faint dark pool, then the two circles
function invDrawArrival(D, now) {
  const k = invArrivalK(D); if (k == null || !D.land) return;
  const x = D.land.x, gy = D.land.y, sy = gy - INV.fallZ - 22, al = Math.max(0.15, k);
  ctx.save(); ctx.globalAlpha = al;
  for (let yy = -14; yy <= 14; yy++) for (let xx = -50; xx <= 50; xx++) { const d = (xx * xx) / 2500 + (yy * yy) / 196; if (d < 1 && BY4[(Math.round(sy) + yy) & 3][(x + xx) & 3] < Math.floor((1 - d) * 7)) { ctx.fillStyle = '#6a0c1c'; ctx.fillRect(Math.round(x + xx), Math.round(sy + yy), 1, 1); } }
  for (let yy = Math.round(sy) + 4; yy < gy; yy++) { const t = (yy - sy) / (gy - sy), wd = 24 * (1 - t) + 8 * t; for (let xx = Math.round(-wd); xx <= Math.round(wd); xx++) { const core = Math.abs(xx) < wd * 0.35; if (BY4[yy & 3][(x + xx) & 3] < (core ? 7 : 3)) { ctx.fillStyle = core ? '#ff4a3a' : '#b01828'; ctx.fillRect(Math.round(x + xx), yy, 1, 1); } } }
  // (the pool keeps the ground circle red on bright sand)
  ctx.globalAlpha = 0.35 * al; ctx.fillStyle = '#3a0008'; ctx.beginPath(); ctx.ellipse(x, gy, INV_RING.ground[0] + 2, INV_RING.ground[1] + 1, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  invLayerRing(x, sy, INV_RING.sky[0], INV_RING.sky[1], now, al);
  invLayerRing(x, gy, INV_RING.ground[0], INV_RING.ground[1], now, al);
}
{
  const base = drawNetDuelRing;
  drawNetDuelRing = (game, now) => {
    const D = invLive(game); if (!D) return base(game, now);
    if (invArrivalK(D) == null) return;
    try { invDrawArrival(D, now); } catch (e) {}
    // (the arrival is drawn after the world's actors, so the beam and circles covered the invader: it is drawn again on top)
    // (the title above a hero is queued on w.lateDraw by drawActor: the second drawing's copy is dropped, or it showed twice)
    const L = game.world && game.world.lateDraw, n = L ? L.length : 0;
    try { const a = invArrivalActor(game, D); if (a && !a.remove && !a.dead) drawActor(a, now); } catch (e) {}
    if (L && game.world.lateDraw === L) L.length = n; else if (!L && game.world) game.world.lateDraw = null;
  };
}
// the small round red wax seal (the Seal Shrine, the spoils): a darker rim and a pale pair of crossed blades
function invSealIcon(x, y) {
  x = Math.round(x); y = Math.round(y);
  for (let yy = -4; yy <= 4; yy++) for (let xx = -4; xx <= 4; xx++) { const d = xx * xx + yy * yy; if (d <= 17) { ctx.fillStyle = d >= 11 ? '#6a0a10' : (xx + yy < -2 ? '#e0383a' : '#b0141e'); ctx.fillRect(x + xx, y + yy, 1, 1); } }
  ctx.fillStyle = '#ffd0b0'; for (let i = -2; i <= 2; i++) { ctx.fillRect(x + i, y + i, 1, 1); ctx.fillRect(x - i, y + i, 1, 1); }
}
// the HUD's PACT mark (2026-12-04): a tiny pact scroll, its wooden rods top and bottom, ink lines, and a wax seal hanging below
function invPactScroll(x, y, seal) {
  x = Math.round(x); y = Math.round(y);
  const p = (xx, yy, c) => { ctx.fillStyle = c; ctx.fillRect(x + xx, y + yy, 1, 1); };
  ctx.fillStyle = '#e8d8b8'; ctx.fillRect(x - 3, y - 4, 7, 7);
  ctx.fillStyle = '#b89a70'; ctx.fillRect(x - 4, y - 5, 9, 1); ctx.fillRect(x - 4, y + 3, 9, 1);
  p(-5, -5, '#8a6a40'); p(5, -5, '#8a6a40'); p(-5, 3, '#8a6a40'); p(5, 3, '#8a6a40');
  ctx.fillStyle = '#a08868'; ctx.fillRect(x - 2, y - 3, 5, 1); ctx.fillRect(x - 2, y - 1, 4, 1); ctx.fillRect(x - 2, y + 1, 5, 1);
  p(2, 4, seal); p(1, 5, seal); p(2, 5, seal); p(3, 5, seal); p(2, 6, '#3a0610');
  ctx.globalAlpha = 0.4; p(1, 5, '#ffffff'); ctx.globalAlpha = 1;
}
// the HUD's HUNT mark (2026-12-04): the pact page's sky circle in little, with three pale lights going round and a beam down
// (grey: the CROSS mark while the game server doesn't answer)
function invHuntRing(x, y, t, grey) {
  x = Math.round(x); y = Math.round(y);
  const p = (xx, yy, c) => { ctx.fillStyle = c; ctx.fillRect(xx, yy, 1, 1); };
  const C = grey ? ['#8a8a8a', '#d0d0d0', '#b4b4b4', '#8a8a8a', '#5a5a5a'] : ['#ff4a3a', '#ffd0a0', '#ff8a7a', '#ff4a3a', '#c0141e'];
  for (let a = 0; a < Math.PI * 2; a += 0.05) p(Math.round(x + Math.cos(a) * 4.5), Math.round(y + Math.sin(a) * 2), C[0]);
  for (let k = 0; k < 3; k++) { const a = t + k * 2.09; p(Math.round(x + Math.cos(a) * 4.5), Math.round(y + Math.sin(a) * 2), C[1]); }
  p(x, y - 4, C[2]); p(x, y - 3, C[3]); p(x, y - 1, C[4]);
}
// THE SPOILS (2026-12-02): the hunt's end, with what you were given (game.invSpoils, set by invPay / invLoserSeal)
function invDrawSpoils(game, D, me) {
  const won = (D.winner === 'h') === (me === 'h'), S = game.invSpoils && performance.now() - game.invSpoils.at < INV.end + 3000 ? game.invSpoils : null;
  const extra = S ? [S.first && S.won ? ['first win today: seals doubled', '#ff8a7a'] : null, S.gear ? [`the champion dropped ${S.gear}`, '#ffd27a'] : null, S.mile ? [S.mile, '#e0b0ff'] : null, S.note ? [S.note, '#ffb0a8'] : null].filter(Boolean) : [];
  const x = VW / 2, h = (S ? 40 : 26) + extra.length * 10, y = VH - 78 - h, w = 240;
  ctx.fillStyle = '#0a0306'; rrect(ctx, x - w / 2, y, w, h, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(255,74,58,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, x - w / 2 + 0.4, y + 0.4, w - 0.8, h - 0.8, 4); ctx.stroke();
  text(won ? (me === 'h' ? 'YOU SURVIVED' : 'VICTORY CLAIMED') : (me === 'h' ? 'YOU WERE BEATEN' : 'YOUR INVASION FAILED'), x, y + 10, won ? '#ffd76a' : '#ff8a7a', 10);
  text(D.why || '', x, y + 21, '#c9b0a8', 7);
  if (!S) return;
  ctx.fillStyle = 'rgba(255,74,58,0.25)'; ctx.fillRect(Math.round(x - w / 2 + 12), Math.round(y + 27), w - 24, 1);
  const ry = Math.round(y + 35);
  if (S.won) {
    // (gold: a little round coin; ranked points: a violet gem; seals: the wax seal)
    const cx0 = Math.round(x - 84);
    ctx.fillStyle = '#7a4a08'; ctx.fillRect(cx0 - 3, ry - 2, 7, 5); ctx.fillRect(cx0 - 2, ry - 3, 5, 7); ctx.fillStyle = '#ffd23f'; ctx.fillRect(cx0 - 2, ry - 2, 5, 5); ctx.fillStyle = '#fff3c0'; ctx.fillRect(cx0 - 1, ry - 2, 1, 1);
    text(`+${S.gold} G`, cx0 + 7, ry, '#ffe9a8', 8, 'left');
    const gx = Math.round(x - 22); ctx.fillStyle = '#3a1e5a'; for (let i = -3; i <= 3; i++) ctx.fillRect(gx - (3 - Math.abs(i)), ry + i, (3 - Math.abs(i)) * 2 + 1, 1); ctx.fillStyle = '#c8a0ff'; for (let i = -2; i <= 2; i++) ctx.fillRect(gx - (2 - Math.abs(i)), ry + i, (2 - Math.abs(i)) * 2 + 1, 1);
    text(`+${S.rp} RP`, gx + 7, ry, '#e0c8ff', 8, 'left');
    invSealIcon(x + 34, ry); text(`+${S.seals} seal${S.seals > 1 ? 's' : ''}`, x + 41, ry, '#ffb0a0', 8, 'left');
  } else { invSealIcon(x - 52, ry); text(`+${S.seals} seal for standing up to them`, x - 45, ry, '#ffb0a0', 8, 'left'); }
  extra.forEach(([s, c], i) => text(s, x, ry + 11 + i * 10, c, 7));
}
// the place the other one stands in, as the HUD names areas (journey.js areaLabel), or '' when there is none to name
function invWhere(game) {
  try {
    const f = invFoe(game), w = game.world; if (!f || !w || !w.overworld || typeof areaLabel !== 'function') return '';
    const R = REGIONS[regionIndexAt(f.x)]; const s = R ? areaLabel(R) : ''; return typeof s === 'string' ? s : '';
  } catch (e) { return ''; }
}
// the opponent: who they are on this screen
function invFoe(game) {
  const D = invLive(game), w = game.world; if (!D || !w) return null;
  if (D.champ || game.net.role === 'host') return invFoeActor(game, D);
  return w.actors.find(a => a.netWho === 'h' && !a.remove) || null;
}
{
  const base = drawNetDuelHud;
  drawNetDuelHud = (game, now) => {
    const D = invLive(game); if (!D) return base(game, now);
    const me = D.champ || game.net.role === 'host' ? 'h' : 'i', mm = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const x = VW / 2, y = VH - 92, w = 220;
    if (D.phase === 'over') { invDrawSpoils(game, D, me); return; }
    // (in the fight the panel has a third line: where the other one is, or the reconnect countdown, 2026-12-03)
    const ph = D.phase === 'fight' ? 38 : 28;
    ctx.fillStyle = 'rgba(10,3,6,0.82)'; rrect(ctx, x - w / 2, y - 9, w, ph, 4); ctx.fill();
    ctx.strokeStyle = 'rgba(255,74,58,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, x - w / 2 + 0.4, y - 8.6, w - 0.8, ph - 0.8, 4); ctx.stroke();
    if (D.phase === 'fall') { text(D.ilv ? `${D.name} IS COMING…` : 'A RIVAL IS COMING…', x, y + 5, '#ff8a7a', 9); return; }
    if (D.phase === 'over') {
      const won = (D.winner === 'h') === (me === 'h');
      text(won ? (me === 'h' ? 'YOU SURVIVED' : 'VICTORY CLAIMED') : (me === 'h' ? 'YOU WERE BEATEN' : 'YOUR INVASION FAILED'), x, y + 1, won ? '#ffd76a' : '#ff8a7a', 10);
      text(D.why || '', x, y + 12, '#c9b0a8', 7);
      return;
    }
    // (each name keeps clear of the clock: a long one, such as a Fallen Lord's, ends in … instead of running under it)
    const nmax = w / 2 - 8 - textW('00:00', 9) / 2 - 6, fit = s => { s = String(s || ''); if (textW(s, 7.5) <= nmax) return s; while (s.length > 1 && textW(s + '…', 7.5) > nmax) s = s.slice(0, -1); return s.trimEnd() + '…'; };
    text(fit(D.host), x - w / 2 + 8, y - 1, '#ffd76a', 7.5, 'left'); text(fit(D.name), x + w / 2 - 8, y - 1, '#ff8a7a', 7.5, 'right');
    const held = D.pause || (me === 'i' && game.invQuiet);
    text(mm(Math.max(0, Math.ceil(D.t / 1000))), x, y - 1, held ? '#9a8a88' : D.t < 30000 ? '#ff6a5a' : '#ffe9d8', 9);
    const tot = D.dmg.h + D.dmg.i, bw = w - 16, hw = tot > 0 ? Math.round(bw * D.dmg.h / tot) : Math.round(bw / 2);
    ctx.fillStyle = '#3a2e1a'; ctx.fillRect(x - w / 2 + 8, y + 8, bw, 4);
    ctx.fillStyle = '#ffd76a'; ctx.fillRect(x - w / 2 + 8, y + 8, hw, 4); ctx.fillStyle = '#e83a3a'; ctx.fillRect(x - w / 2 + 8 + hw, y + 8, bw - hw, 4);
    text(`damage ${D.dmg.h}`, x - w / 2 + 8, y + 16, '#d8c8b0', 7, 'left'); text(`${D.dmg.i} damage`, x + w / 2 - 8, y + 16, '#d8b0a8', 7, 'right');
    // (the third line: a reconnect countdown first, else where the other one is)
    const blink = Math.sin(now / 300) > 0 ? '#ffb07a' : '#ffd8b0';
    if (me === 'i' && game.invQuiet) text(`Reconnecting to ${D.host}'s world · ${game.invQuiet} s`, x, y + 25, blink, 7.5);
    else if (D.pause) text(me === 'h' ? `${D.name} lost the connection · waiting ${D.pause} s` : `The hunt waits for your connection · ${D.pause} s`, x, y + 25, blink, 7.5);
    else { const at = invWhere(game); if (at) text(me === 'i' ? `your prey is in ${at}` : `${D.name} is in ${at}`, x, y + 25, '#ffb0a0', 7.5); }
  };
}
// with no network (main.js draws the duel ring and panel only online), a champion's hunt is drawn from these two
{
  const base = drawDoorHints;
  drawDoorHints = (w, now) => {
    const r = base(w, now), G = window.GAME;
    try {
      if (G && !G.net && G.invChamp && G.world === w) drawNetDuelRing(G, now);
    } catch (e) {}
    return r;
  };
}
// the omen: the world (not the HUD) darkens to a dim red, a slow breath, over the 5 s before a champion falls. Laid on after
// the day and night shading, which is drawn over the world just before the HUD.
{
  const base = drawDayNight;
  drawDayNight = (w, cam, now, ...rest) => {
    const r = base(w, cam, now, ...rest), G = window.GAME, O = G && G.invOmen;
    try {
      if (O && G.world === w) {
        const k = Math.min(1, O.t / 1200) * (0.8 + 0.2 * Math.sin(now / 420));
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        ctx.fillStyle = `rgba(26,2,10,${(0.32 * k).toFixed(3)})`; ctx.fillRect(0, 0, cv.width, cv.height); ctx.restore();
      }
      // (the arrival at night: the night's veil dims everything under it, so the circles, the beam and the invader are drawn
      // again over it (drawNetDuelRing draws the invader too), lit in their own red; only for the ~4 s the arrival lasts)
      const D = G && G.world === w && invLive(G), nk = D && invArrivalK(D) != null && typeof nightK === 'function' ? nightK(G.profile) : 0;
      if (nk > 0.01 && D.land) {
        const Z = w.zoom || ZOOM;
        ctx.save(); resetView(); ctx.scale(Z, Z); ctx.translate(-Math.round(cam.x), -Math.round(cam.y)); ctx.globalAlpha = Math.min(1, nk * 1.1);
        try { drawNetDuelRing(G, now); } finally { ctx.restore(); }
      }
    } catch (e) {}
    return r;
  };
}
{
  const base = drawZoneEventHud;
  drawZoneEventHud = (game, now) => {
    const r = base(game, now);
    try {
      if (game && game.scene === 'world') {
        const D = invLive(game);
        if (D && D.champ && !game.net) drawNetDuelHud(game, now);
        invGodDraw(game, now);
      }
    } catch (e) {}
    return r;
  };
}
// THE HUNT ARROW (2026-12-03, the user: "the invader should be shown where the person they are hunting are"): whoever you face
// (a champion, the invader, or for an invader the host they hunt) gets a big red arrow at the screen's edge when out of sight,
// with their name and the distance on a dark plate (readable, 7.5 px). It replaces the small friend arrow (netparty.js) for them.
function invHuntArrow(game, D, now) {
  const w = game.world, p = w && w.player, f = invFoe(game); if (!f || !p || D.phase !== 'fight') return;
  if (D.world && w !== D.world) return;
  const z = w.zoom || ZOOM, dx = (f.x - p.x) * z, dy = (f.y - (f.z || 0) - p.y) * z;
  if (Math.abs(dx) < VW / 2 - 16 && Math.abs(dy) < VH / 2 - 16) return;
  const k = Math.min((VW / 2 - 26) / Math.max(1, Math.abs(dx)), (VH / 2 - 44) / Math.max(1, Math.abs(dy))), x = VW / 2 + dx * k, y = VH / 2 + dy * k, ang = Math.atan2(dy, dx);
  const pulse = Math.sin(now / 300) > 0 ? 1.5 : 0;
  resetView(); ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(ang);
  ctx.fillStyle = '#1a0204'; ctx.beginPath(); ctx.moveTo(13 + pulse, 0); ctx.lineTo(-8, -10); ctx.lineTo(-4, 0); ctx.lineTo(-8, 10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = INV.col; ctx.beginPath(); ctx.moveTo(10 + pulse, 0); ctx.lineTo(-6, -7); ctx.lineTo(-3, 0); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
  const me = D.champ || (game.net && game.net.role === 'host') ? 'h' : 'i', who = me === 'h' ? D.name : D.host;
  const s = `${who} · ${Math.round(Math.hypot(f.x - p.x, f.y - p.y) / T)} m`, tw = textW(s, 7.5) + 10;
  const lx = Math.round(Math.max(tw / 2 + 4, Math.min(VW - tw / 2 - 4, x - Math.cos(ang) * 34))), ly = Math.round(Math.max(10, Math.min(VH - 10, y - Math.sin(ang) * 18)));
  ctx.fillStyle = 'rgba(10,3,6,0.85)'; rrect(ctx, lx - tw / 2, ly - 6, tw, 12, 3); ctx.fill();
  text(s, lx, ly, '#ffb0a0', 7.5);
}
// (drawn after the Spirit Cannon's words, the last thing over every world screen, so the side buttons and panels never hide it)
{
  const base = drawCannonWords;
  drawCannonWords = (w, now, ...rest) => {
    const r = base(w, now, ...rest), G = window.GAME;
    try { const D = G && G.scene === 'world' && !G.menu && invLive(G); if (D) invHuntArrow(G, D, now); } catch (e) {}
    try { if (G && G.scene === 'world' && !G.menu) invSeekDraw(G, now); } catch (e) {}
    return r;
  };
}
// (netparty.js's friend arrow leaves the one you hunt, or who hunts you, to the hunt arrow)
{
  const base = drawNetPartyArrows;
  drawNetPartyArrows = (game, w, now, cam) => {
    const D = invLive(game), f = D && D.phase !== 'over' ? invFoe(game) : null, i = f && w && w.actors ? w.actors.indexOf(f) : -1;
    if (i < 0) return base(game, w, now, cam);
    w.actors.splice(i, 1);
    try { return base(game, w, now, cam); } finally { w.actors.splice(i, 0, f); }
  };
}
// THE GOD OF WAR's strip: above the hunt timer, fading in and out over 5 s
function invGodDraw(game, now) {
  const L = game.invGodLine; if (!L) return;
  // (its 5 s count only while it can be seen: a page opened over the world holds it back)
  const step = Math.max(0, Math.min(100, now - (L.last ?? now))); L.last = now;
  if (game.menu) return;
  const t = L.t = (L.t || 0) + step; if (t > 5000) { game.invGodLine = null; return; }
  // (above the spoils panel once the hunt is over, above the hunt's own panel before)
  const Dl = invLive(game), a = Math.min(1, t / 400, (5000 - t) / 500), x = VW / 2, y = Dl && Dl.phase === 'over' ? VH - 176 : VH - 130, wd = Math.max(240, Math.min(VW - 40, textW(L.s, 7.5) + 70));
  resetView(); ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(10,2,4,0.92)'; rrect(ctx, x - wd / 2, y - 12, wd, 32, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(255,74,58,0.7)'; ctx.lineWidth = 0.8; rrect(ctx, x - wd / 2 + 0.5, y - 11.5, wd - 1, 31, 4); ctx.stroke();
  // (two crossed blades, the God of War's mark)
  const ix = Math.round(x - wd / 2 + 16), iy = Math.round(y + 4);
  ctx.fillStyle = INV.col; for (let i = -5; i <= 5; i++) { ctx.fillRect(ix + i, iy + i, 1, 1); ctx.fillRect(ix - i, iy + i, 1, 1); }
  ctx.fillStyle = '#ffd76a'; ctx.fillRect(ix - 6, iy - 6, 2, 2); ctx.fillRect(ix + 5, iy - 6, 2, 2);
  goldText('THE GOD OF WAR', x + 8, y - 2, 9, { spacing: 1, glow: 'rgba(255,74,58,0.7)' });
  text(L.s, x + 8, y + 11, '#ffe9d8', 7.5);
  ctx.restore();
}
// the champion's red eyes (looking down or to the side; none from behind)
{
  const base = drawActor;
  drawActor = (a, now, opts) => {
    const r = base(a, now, opts);
    if (a && a.invChampId && !a.dead && (a.alpha == null || a.alpha > 0.3)) {
      try {
        const d = a.dir, hy = Math.round(a.y - (a.z || 0) - (a.h || 30) * INV_EYE.k), hx = Math.round(a.x), sx = d === 1 ? 1 : d === 3 ? -1 : 0;
        if (d !== 0) {
          // (each eye: two red pixels with a pale hot one at its heart, as the pact page's hunter has)
          const eye = ex => { ctx.fillStyle = '#ff2a24'; ctx.fillRect(ex, hy, 2, 1); ctx.fillStyle = '#ffd0b0'; ctx.fillRect(ex + (ex < hx ? 1 : 0), hy, 1, 1); };
          if (sx) eye(hx + sx * INV_EYE.side - (sx < 0 ? 1 : 0));
          else { eye(hx - INV_EYE.gap - 1); eye(hx + INV_EYE.gap - 1); }
        }
      } catch (e) {}
    }
    return r;
  };
}
const INV_EYE = { k: 0.55, gap: 3, side: 3 };
// THE RED EVIL AURA (2026-12-04, the user: the offline invaders "didnt have red evil aura"). Every invader wears it, the God of
// War's champions and living hunters alike: a dark red pool at the feet, dithered like the pact's rune circles (no smooth
// gradient), with embers and wisps of dark smoke rising round the body. Drawn behind the hero, outside the champion's ember
// filter so it stays red, in place of the hero's own chosen aura while they hunt. A living invader also gets the thin red rim
// the champions have. On the invader's own screen their hero wears it too (game.invGuest).
const INV_AURA = { rx: 15, ry: 5, motes: 12, rise: 34, period: 1150, rim: 'drop-shadow(0 0 2px #ff2a1a)' };
const invAuraOn = a => {
  if (!a || a.kind !== 'player' || a.dead || a.driving || (a.alpha != null && a.alpha < 0.3)) return false;
  if (a.invader || a.invChampId) return true;
  const G = window.GAME; return !!(G && G.invGuest && G.world && a === G.world.player && !(G.invRes && G.invRes.none));
};
function invEvilAura(a, now) {
  const x = Math.round(a.x), gy = Math.round(a.y), y = Math.round(a.y - (a.z || 0)), A = INV_AURA, br = 0.5 + 0.5 * Math.sin(now / 420);
  ctx.save(); ctx.filter = 'none'; ctx.globalAlpha = a.alpha ?? 1;
  // the pool at the feet: dense and bright red at the heart, sparse dark red at the rim, breathing
  for (let yy = -5; yy <= 5; yy++) for (let xx = -A.rx; xx <= A.rx; xx++) {
    const d = (xx * xx) / (A.rx * A.rx) + (yy * yy) / (A.ry * A.ry); if (d >= 1) continue;
    if (BY4[(gy + yy) & 3][(x + xx) & 3] < Math.floor((1 - d) * (11 + 4 * br)) + 1) { ctx.fillStyle = d < 0.25 ? '#ff3a2a' : d < 0.6 ? '#c0141e' : '#6a0a14'; ctx.fillRect(x + xx, gy + yy, 1, 1); }
  }
  // the glow: the game's own aura (as a hero's chosen aura is drawn, world.js drawAura), in blood red, twice over for strength
  if (typeof drawAura === 'function') { drawAura(a.x, a.y, '#ff2a1a', now); drawAura(a.x, a.y, '#b0101a', now + 600); }
  // embers and smoke rising round the body: hot at the bottom, dark smoke as they climb, gone at the top
  for (let i = 0; i < A.motes; i++) {
    const k = ((now / A.period) + i / A.motes) % 1, side = i % 2 ? 1 : -1, sx = Math.round(x + side * (5 + 3 * Math.sin(i * 2.1 + now / 500)) + Math.sin(k * 6 + i) * 1.5), sy = Math.round(y - 2 - k * A.rise);
    ctx.globalAlpha = (a.alpha ?? 1) * Math.sin(k * Math.PI);
    if (k < 0.45) { ctx.fillStyle = i % 3 ? '#ff4a3a' : '#ffb070'; ctx.fillRect(sx, sy, 1, i % 3 ? 2 : 1); }
    else { ctx.fillStyle = '#2a0408'; ctx.fillRect(sx, sy, 2, 1); ctx.fillStyle = '#6a0c14'; ctx.fillRect(sx, sy - 1, 1, 1); }
  }
  ctx.restore();
}
{
  const base = drawActor;
  drawActor = (a, now, opts) => {
    if (!invAuraOn(a)) return base(a, now, opts);
    try { invEvilAura(a, now || performance.now()); } catch (e) {}
    // (their own chosen aura steps aside while they hunt)
    const B = a.banks, keep = B && B.aura; if (keep) B.aura = null;
    try { return base(a, now, opts); } finally { if (keep) B.aura = keep; }
  };
}
// (the thin red rim, for a living invader: the champions already have it in their ember look)
{
  const af = actorFilter;
  actorFilter = a => { const f = af(a); return f === 'none' && invAuraOn(a) && !a.invChampId ? INV_AURA.rim : f; };
}
// the pact's mark beside your health while your world is open
{
  const base = drawHUD;
  drawHUD = (a, slot, now, ...rest) => {
    const r = base(a, slot, now, ...rest), game = window.GAME;
    try {
      if (slot === 0 && game && game.inv && a === (game.world && game.world.player) && !game.menu) {
        const x = 186, y = 9, lit = !!invLive(game);
        // (2026-12-04, the user found the old red bar ugly and picked the pact scroll: a little parchment with a wax seal hanging
        // from it. The seal is red online, bright while a hunt is on, violet offline.)
        ctx.fillStyle = 'rgba(10,3,6,0.85)'; rrect(ctx, x - 2, y - 3, 40, 14, 3); ctx.fill();
        invPactScroll(x + 5, y + 3, lit ? '#ff4a3a' : game.inv.offline ? '#9a4ae0' : '#c0141e');
        text('PACT', x + 24, y + 4, lit ? '#ff8a7a' : game.inv.offline ? '#d8b0ff' : '#d88a80', 7);
      }
      // (hunting in the background: a small HUNT mark under PACT. 2026-12-04, the user's pick: the pact page's sky circle in
      // little, its lights going round while the search runs.)
      if (slot === 0 && game && game.profile && invPr(game.profile).seek && !game.invGuest && a === (game.world && game.world.player) && !game.menu) {
        const x = 186, y = game.inv ? 25 : 9;
        // (its state, ONE SIGN FOR THE SEARCH: lights going round while it searches, still and dim while it waits, grey with no server)
        const st = invSeekState(game).k;
        ctx.fillStyle = 'rgba(10,3,6,0.85)'; rrect(ctx, x - 2, y - 3, 40, 14, 3); ctx.fill();
        ctx.save(); if (st === 'wait') ctx.globalAlpha = 0.4;
        invHuntRing(x + 4, y + 4, st === 'run' ? performance.now() / 400 : 0, st === 'err');
        ctx.globalAlpha = 1; text('CROSS', x + 24, y + 4, st === 'err' ? '#b4b4b4' : st === 'wait' ? '#a87068' : '#ff8a7a', 7);
        ctx.restore();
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
  // the milestone titles on the way (2026-12-02): 10 / 25 / 50 / 75 survived, and the same claimed as an invader
  INV_MILES.forEach((M, i) => {
    add(`invs${M.n}`, INV_MILE_NAMES.s[i], `Survive ${M.n} invasions (the Pact of the Gods)`, pr => [invPr(pr).survived || 0, M.n]);
    add(`invi${M.n}`, INV_MILE_NAMES.i[i], `Claim ${M.n} victories as an invader`, pr => [invPr(pr).wins || 0, M.n]);
    TITLE_BY[`invs${M.n}`].tier = M.tier; TITLE_BY[`invi${M.n}`].tier = M.tier;
    // (like the other titles, each carries passives: one more at each step, from the blessing titles' own lists)
    TITLE_PASSIVES[`invs${M.n}`] = ['regen', 'barrier', 'last', 'hide'].slice(0, i + 1);
    TITLE_PASSIVES[`invi${M.n}`] = ['brutal', 'crit', 'vamp', 'swift'].slice(0, i + 1);
  });
}

// ---------------------------------------------------------------- sound: a low drone, a heartbeat, the landing thud (Web Audio,
// quiet, through the effects bus like every other effect)
// THE CROSSING SOUND (2026-12-19, the user asked for the Re:Zero "Return by Death" sound when pressing the search; that one is the
// anime's, and the game is shared publicly, so this is an original in its mood, then "Yes, make one"): a soft heartbeat and slow clock
// ticks under a chord that swells in like time pulling backwards, opening onto a glassy music-box chime with a faint shimmer.
// Calm, about 3.4 s. It takes any audio context, so tools can render it offline (OfflineAudioContext) exactly as it plays.
function invCrossSnd(ac, out, t0) {
  const len = Math.floor(ac.sampleRate * 0.6), nb = ac.createBuffer(1, len, ac.sampleRate), d = nb.getChannelData(0);
  let seed = 7; for (let i = 0; i < len; i++) { seed = (seed * 16807) % 2147483647; d[i] = seed / 1073741823.5 - 1; }
  const bus = ac.createGain(); bus.gain.value = 0.9; bus.connect(out);
  const osc = (type, f0, f1, at, dur, peak, att, dest = bus) => {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t0 + at); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + at + dur);
    g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(peak, t0 + at + att); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
    o.connect(g); g.connect(dest); o.start(t0 + at); o.stop(t0 + at + dur + 0.05);
  };
  const hiss = (type, f, q, at, dur, peak, att = 0.003) => {
    const n = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = nb;
    fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(peak, t0 + at + att); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
    n.connect(fl); fl.connect(g); g.connect(bus); n.start(t0 + at); n.stop(t0 + at + dur + 0.05);
  };
  // the heartbeat (lub-dub, twice, the second softer)
  // (an upper layer, so phone and tablet speakers, which can't play the low thump, still hear the beat)
  for (const [at, k] of [[0, 1], [1.0, 0.7]]) {
    osc('sine', 72, 44, at, 0.26, 0.30 * k, 0.012); osc('sine', 64, 40, at + 0.22, 0.22, 0.20 * k, 0.012);
    osc('triangle', 150, 95, at, 0.14, 0.07 * k, 0.008); osc('triangle', 132, 85, at + 0.22, 0.12, 0.05 * k, 0.008);
  }
  // the clock, slowing as time stops
  [0.18, 0.52, 0.9, 1.34].forEach((at, i) => { hiss('bandpass', 3400 - i * 300, 9, at, 0.035, 0.05); osc('sine', 1760 - i * 120, 1760 - i * 120, at, 0.05, 0.012, 0.002); });
  // the backward swell: a soft minor chord rising out of the dark, its filter opening, cut at the top
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.7; lp.connect(bus);
  lp.frequency.setValueAtTime(320, t0); lp.frequency.exponentialRampToValueAtTime(2600, t0 + 1.62);
  const sw = ac.createGain(); sw.connect(lp);
  sw.gain.setValueAtTime(0.0001, t0 + 0.1); sw.gain.exponentialRampToValueAtTime(0.07, t0 + 1.6); sw.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.78);
  for (const [f, det] of [[220, -4], [220, 5], [261.63, 0], [329.63, 3], [440, -2]]) {
    const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = det; o.connect(sw); o.start(t0 + 0.1); o.stop(t0 + 1.85);
  }
  hiss('highpass', 2500, 0.5, 0.6, 1.1, 0.02, 1.0);
  // the chime at the top: two glass bells (each with its out-of-tune partial) and a shimmer of air
  for (const [f, at, pk] of [[1318.5, 1.6, 0.11], [987.8, 1.62, 0.08], [1975.5, 1.66, 0.05]]) {
    osc('sine', f, f, at, 1.9, pk, 0.006); osc('sine', f * 2.76, f * 2.76, at, 0.7, pk * 0.25, 0.004);
  }
  hiss('bandpass', 6500, 1.2, 1.6, 1.2, 0.025, 0.01);
  // and a low breath under it, fading away
  osc('sine', 55, 52, 1.6, 1.8, 0.05, 0.05); osc('sine', 110, 104, 1.6, 1.4, 0.025, 0.05);
}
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
    else if (kind === 'cross') invCrossSnd(ac, out, t0 + 0.02);
    else if (kind === 'seal') { tone(110, 55, 1.2, 0.08, 'sawtooth'); beat(0.4); }
    else if (kind === 'win') { tone(392, 392, 0.5, 0.06, 'triangle'); tone(523, 523, 0.7, 0.05, 'triangle', 0.18); }
    else if (kind === 'lose') { tone(196, 98, 1.0, 0.06, 'triangle'); }
  } catch (e) {}
}
