'use strict';
// ONLINE RAID (2026-12-22, the user: "Replace coop with online raid play up to 4 people to defeat a boss as fast as possible this
// will require alot of net stability, when entering online raid drop down in a room waiting for 3 other people to drop in").
// Their choices: online co-op is gone (the hub's ONLINE tile is ONLINE RAID); rooms take strangers only (no codes); the gate opens
// when 4 are READY, or after 15 s of waiting the host may start with 2 or 3; one new raid-only boss, The Ashen Behemoth;
// each clear pays 2 Raid tokens (R; ORAID.pay). In the room everyone walks about freely ("able to walk around in the waiting room").
// It runs on the online play of net.js and netlink.js: the HOST's game runs the room and the fight, the others see it and send
// their keys. tools/serve.py matches the rooms (/net/raidfind, raidopen, raidcount, raidrec).
//   ROOM    the raid arena's court. Four pads: each hunter drops onto theirs in a beam of light. READY (Y, or the button).
//   FIGHT   the boss in the same arena. A clock counts up; the party panel shows each hunter's health and damage dealt.
//           A fallen hunter stays down until a friend holds Enter beside them (or a Revive Card: the Raid Trader). All down:
//           the raid is lost. The boss falls: everyone +2 R, the clear time, the week's record.
//   AFTER   back in the room with the same party, ready for another go.
// (solo: the user, 2026-12-22: "let solo start after 45 seconds": a lone hunter may START ALONE after 45 s; 2 or 3 still wait 60 s. 2026-12-24, the user: "Raid timer 15 seconds": both are 15 s now)
const ORAID = { pay: 2, resumeWait: 12000, take: 6000, takeBrb: 25000, turn: 2500, quiet: 2500, line: 2200, wait: 15000, solo: 15000, soloHold: 15000, min: 1, max: 4, count: 3000, back: 6000, mergeEvery: 5000, recEvery: 30000, padHold: 60000, enrage: 720000, hpX: 4, addHp: 0.003, hear: 8000, own: 20000, adds: 30000, nAdds: 2, maxAdds: 3, addScale: 0.8, sendOr: 1,
  fadeOut: 450, fadeIn: 700 };
// (take: a host silent this long loses the room to the next hunter; takeBrb: one whose phone said they only stepped away for a moment;
// turn: each hunter's turn to take it after the one before; quiet: silence shown on screen; line: no answer from the server for this
// long is this hunter's own signal, and then nobody 'left')
const OR_BOSS = { id: 'ash', sp: '001', name: 'The Ashen Behemoth', el: 'ice', col: '#5ae8d8', h: 67, scale: 1.9, hp: 60, atk: 0.1 };   // (2026-12-22: 2.4 -> 1.9, the user: "to much on screen")
// (2026-12-25, raid levels 1 to 15 (first 10; the same day, the user: "increase to level 15"), raidlevel.js: what each level past the first adds to the boss's health, attack and pace)
const OR_LV = { max: 15, hp: 0.25, atk: 0.15, haste: 0.04 }, orLvX = (k, l) => 1 + OR_LV[k] * (Math.max(1, Math.min(OR_LV.max, l || 1)) - 1);
// (the same day, the user: "amount of coin gained from level raid increases, base 2 and so on": 2 R at level 1, one more each level, 16 R at level 15)
const orPay = l => ORAID.pay + Math.max(1, Math.min(OR_LV.max, Math.floor(l) || 1)) - 1;
const OR_PADS = [[12, 17], [15, 17], [18, 17], [21, 17]];   // (tiles: under ARENA2's two start marks and between them)
const orPadXY = i => ({ x: OR_PADS[i][0] * T + 8, y: OR_PADS[i][1] * T + 8 });
// (the arena's start marks: under the pads, two rows further down the pit, the boss five rows above the pads)
const orMarkXY = i => ({ x: OR_PADS[i][0] * T + 8, y: (OR_PADS[i][1] + 2) * T + 8 });
// (2026-12-23, the user: "x4 the boss health": ORAID.hpX. Clear times start again with it, S.x: nobody could beat one from the old
// boss; the old best is kept in S.bestX1. The boss rages after 12 min instead of 5, and its adds are as tough as before, ORAID.addHp)
const orState = pr => { const S = pr.oraid || (pr.oraid = { clears: 0, best: 0, last: null, x: ORAID.hpX }); if (S.x !== ORAID.hpX) { if (S.best) S.bestX1 = S.best; S.best = 0; S.x = ORAID.hpX; } return S; };
// THE ROOMS' LOOK (2026-12-22, the user: "the maps look awful", then picked Szadi art's free packs, brighter level B): the
// waiting room is a castle hall (Rogue Fantasy Castle), the arena a crypt (Rogue Fantasy Catacombs), each one picture the
// court's size made by tools/build_szadi_rooms.py (assets/raid, credit in its LICENSE.txt). The court map stays under them
// for its size, but its walls are redrawn to the pictures' floor (tiles x 3-30, rows 8-22) and its statue and braziers go.
const OR_LOOK = { room: 'assets/raid/room_castle.png', arena: 'assets/raid/room_crypt.png', floor: { x0: 3, x1: 30, y0: 8, y1: 22 }, drop: ['039', '100'], map: null, cv: {} };
function orMap() {
  if (OR_LOOK.map) return OR_LOOK.map;
  const M0 = typeof evilCourtMap === 'function' ? evilCourtMap() : MAPS.arena2, F = OR_LOOK.floor, solid = M0.solid.slice();
  for (let y = 0; y < M0.h; y++) for (let x = 0; x < M0.w; x++) solid[y * M0.w + x] = x < F.x0 || x > F.x1 || y < F.y0 || y > F.y1 ? 1 : 0;
  return (OR_LOOK.map = Object.assign({}, M0, { solid }));
}
// the room's or the arena's picture as a canvas, once it has loaded (till then the world keeps what it had, and takes the
// picture the moment it arrives, if it is still that room)
function orLookBg(w, which) {
  if (OR_LOOK.cv[which]) { w.bg = OR_LOOK.cv[which]; return; }
  const im = img(OR_LOOK[which]); if (!im) return;
  const make = () => { if (!im.naturalWidth) return null; const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); return (OR_LOOK.cv[which] = c); };
  if (im.complete && make()) { w.bg = OR_LOOK.cv[which]; return; }
  im.addEventListener('load', () => { const c = OR_LOOK.cv[which] || make(); if (c && !!w.oraArena === (which === 'arena') && w.rift && w.rift.oraid) w.bg = c; }, { once: true });
}
// a raid world (the host's, or a friend's copy) dressed as the room or the arena: the redrawn walls, no court statue or braziers
function orDress(w, which) {
  const M = orMap(); w.map = M; w.blocked = blockedFn(w); w.tileSolid = (x, y) => mapSolidAt(M, x, y);
  w.objects = w.objects.filter(o => !OR_LOOK.drop.includes(String(o.bank))); w._grid = null;
  orLookBg(w, which);
}
// (2026-12-22, raid update item 9: the RAID DAMAGE board) the most damage this hero dealt in one raid fight, won or lost: S.dmg
function orDmgRec(game, d) { const S = orState(game.profile), v = Math.round(+d || 0); if (v > (S.dmg || 0)) { S.dmg = v; S.dmgCards = rkCardsNow(game.profile); return true; } return false; }
const orIn = game => { const w = game && game.world; return !!(w && w.rift && w.rift.oraid); };
const orHost = game => !!(game.net && game.net.role === 'host' && game.net.oraid);
// the rooms this game has hosted or left in the last moments: never matched into again (orFindMenu)
const orOwnList = S => (Array.isArray(S.own) ? S.own : []);
const orOwnRooms = pr => orOwnList(orState(pr)).filter(o => Date.now() - o.at < ORAID.own).map(o => o.room);
const orOwnRoom = (S, room) => { S.own = orOwnList(S).filter(o => o.room !== room && Date.now() - o.at < ORAID.own).concat({ room, at: Date.now() }); };
const orFmt = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// ---- FINDING A ROOM (the hub's ONLINE RAID tile)
function orFindMenu() { return { type: 'orfind', t: 0, msg: 'Looking for a raid room…', busy: false }; }
function orFind(game, m) {
  if (m.busy) return; m.busy = true; m.msg = 'Looking for a raid room…';
  const last = orState(game.profile).last, back = last && Date.now() - last.at < ORAID.padHold && !orOwnRooms(game.profile).includes(last.room) ? last.room : '';
  // (never back into the room this game was hosting a moment ago: the server may not have heard yet that it closed)
  const own = orOwnRooms(game.profile), not = own.length ? '&not=' + own.join(',') : '';
  const ask = q => netApi('raidfind?' + q + not + '&pv=' + NET_PROTO.v + '&pmin=' + NET_PROTO.min);
  // (a hunter who just lost their connection goes back to their own room first, fight or not)
  (back ? ask('want=' + back).catch(() => ask('x=1')) : ask('x=1')).then(r => {
    if (game.menu !== m) return;
    m.msg = r.back ? 'Back to your room…' : `Found a room with ${r.n} hunter${r.n === 1 ? '' : 's'} · dropping in…`;
    orState(game.profile).last = { room: r.room, at: Date.now() }; game.save();
    setTimeout(() => { location.href = zchHref(`index.html?join=${r.room}&seed=${r.seed}&raid=1`); }, 500);
  }).catch(e => {
    if (game.menu !== m) return;
    if (e === 404) orOpenRoom(game, m);
    else { m.busy = false; m.msg = srvBase() ? `${srvHost()} did not answer · trying again…` : 'The game server did not answer · trying again…'; m.retry = 4000; }
  });
}
function updateOrFind(game, m, dt) {
  m.t += dt;
  if (hit('Escape') || hit('Backspace') || clicked(VW / 2 - 50, 222, 100, 18)) { game.closeMenu(); return; }
  if (!m.started) { m.started = true; orFind(game, m); }
  if (m.retry != null && (m.retry -= dt) <= 0) { m.retry = null; orFind(game, m); }
}
function drawOrFind(game, m, now) {
  ctx.fillStyle = 'rgba(8,5,3,0.84)'; ctx.fillRect(0, 0, VW, VH);
  const B = { x: VW / 2 - 150, y: 120, w: 300, h: 126 };
  ctx.fillStyle = 'rgba(40,26,17,0.96)'; rrect(ctx, B.x, B.y, B.w, B.h, 8); ctx.fill();
  ctx.strokeStyle = hexA(OR_BOSS.col, 0.8); ctx.lineWidth = 1.2; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 8); ctx.stroke();
  goldText('ONLINE RAID', VW / 2, B.y + 20, 13, { spacing: 1 });
  text(m.msg, VW / 2, B.y + 48, '#e8e2cf', 8);
  for (let i = 0; i < 4; i++) { const on = Math.floor(now / 260) % 4 === i; ctx.fillStyle = on ? OR_BOSS.col : 'rgba(200,190,170,0.3)'; ctx.fillRect(VW / 2 - 21 + i * 12, B.y + 66, 6, 6); }
  text('Up to four hunters race one boss · strangers only', VW / 2, B.y + 86, '#c9c1a8', 7);
  popupButton({ x: VW / 2 - 50, y: 222, w: 100, h: 18, label: 'CANCEL  [Esc]' }, now);
}

// ---- HOSTING: no open room anywhere, so this hunter opens one and waits in it
function orOpenRoom(game, m) {
  const pr = game.profile; m.msg = 'No open room · opening one…'; netDataPaths();
  netApi('host', { seed: WORLD_SEED, profile: pr }).then(r => {
    if (game.menu !== m) { netApi('leave?room=' + r.room, {}).catch(() => {}); return; }
    game.net = { role: 'host', room: r.room, guests: {}, sendT: 0, pollT: 0, helloT: 0, busy: false, hbusy: false, oraid: true };
    addEventListener('pagehide', () => { const N = game.net; if (N && N.room) navigator.sendBeacon(srvUrl('net/' + netKeyed('leave?room=' + N.room))); });
    orState(pr).last = null;
    game.closeMenu(); game.goTown('home'); orEnterRoom(game);
  }).catch(() => { if (game.menu !== m) return; m.busy = false; m.msg = 'Could not open a room · trying again…'; m.retry = 4000; });
}
// the raid arena's court, with its four pads (the same on every computer: the recipe carries 'court')
function orRoomWorld() {
  const w = mapWorld('arena2');
  w.rift = { oraid: true }; orDress(w, 'room');
  w.netRecipe = Object.assign({}, w.netRecipe, { court: 1 });
  w.name = 'Raid Room'; w.portals = [];
  for (let i = 0; i < 4; i++) { const P = orPadXY(i); w.objects.push({ ground: true, x: P.x, y: P.y, bottom: P.y, orPad: i, draw: (o, now) => orDrawPad(o, now) }); }
  return w;
}
function orEnterRoom(game, rs) {
  const outside = game.world, p = outside.player, w = orRoomWorld(), P = orPadXY(0);
  const from = { x: p.x, y: p.y + 18 };   // (the way back out, taken before the move, as raids.js does)
  const party = outside.actors.filter(a => a === p || (a.ally && a.owner === p)); outside.actors = outside.actors.filter(a => !party.includes(a));
  for (const a of party) { a.x = P.x + (a === p ? 0 : rand(-14, 14)); a.y = P.y + (a === p ? 0 : 12); a.vx = a.vy = 0; a.state = 'free'; setAnim(a, 'idle', true); w.actors.push(a); }
  p.z = 150; orBeam(w, P.x, P.y);
  w.player = p; w.from = from;
  w.onKill = q => { if (q.oraidBoss) return; onMonsterKill(game, w, q); };
  w.onPlayerDown = () => {};   // (the host falls like anyone: a friend's hand, a Revive Card, or the whole party down)
  w.oraid = { ph: 'wait', since: performance.now(), ready: {}, pads: { h: 0 }, held: {}, dmg: {}, t0: 0, cd: 0, msgT: 0, rec: null, recT: 0, mergeT: ORAID.mergeEvery, rl: rs ? rs.rl || 1 : rlvKept(game.profile) };
  // (taken over from a host who left mid-fight: the fight carries on once the party is back, orTakeBoot)
  if (rs && rs.ph === 'fight') { w.oraid.resume = Object.assign({}, rs, { at: performance.now() }); w.oraid.mergeT = 1e9; }
  else if (rs) w.oraid.mergeT = 30000;
  game.outside = outside; game.world = w; orFadeHook(); orLeaveHook(game); orWarm(game);
  { const S = orState(game.profile); if (game.net) orOwnRoom(S, game.net.room); } try { sessionStorage.removeItem('zch_or_try'); } catch (e) {}
  game.toast(rs ? 'You took the raid room over · the others are coming back' : 'RAID ROOM · walk about while hunters drop in · Y: ready', OR_BOSS.col);
  orListing(game);
}
// a beam of light where a hunter lands (small and brief: a calm game)
function orBeam(w, x, y) {
  w.bolts.push({ x1: x, y1: y - 170, x2: x, y2: y, t: 0, dur: 520, seed: Math.random() * 1000, w: 2.6, col: '#c8fff6' });
  w.rings.push({ x, y, r: 22, t: -380, col: OR_BOSS.col });
}
// the room's place on the server's list: open while waiting with room to spare
function orListing(game) {
  const N = game.net, w = game.world; if (!N || N.role !== 'host' || !N.oraid || !w || !w.oraid) return;
  const n = 1 + Object.keys(N.guests).length, open = w.oraid.ph === 'wait' && n < ORAID.max;
  const key = `${open}|${n}`; if (N.orList === key) return; N.orList = key;
  netApi('raidopen?room=' + N.room, { open, n, seed: WORLD_SEED }).catch(() => { N.orList = null; });
}
// a pad: a stepped ring of light on the court, brighter when its hunter is READY
function orDrawPad(o, now) {
  const V = orView(window.GAME); if (!V) return;
  const pid = Object.keys(V.pads).find(k => V.pads[k] === o.orPad), on = pid && V.ready[pid], x = Math.round(o.x), y = Math.round(o.y);
  const col = pid ? (on ? '#8fffd0' : OR_BOSS.col) : '#d8c8a8', a = pid ? 0.85 + 0.15 * Math.sin(now / 400 + o.orPad) : 0.55;
  // (stepped pixel rows: a flat oval of light, never a smooth shape)
  const rows = [[8, -4], [13, -3], [16, -2], [17, -1], [17, 0], [16, 1], [13, 2], [8, 3]];
  ctx.save();
  ctx.globalAlpha = a * 0.3; ctx.fillStyle = col; for (const [hw, r] of rows) ctx.fillRect(x - hw, y + r, hw * 2, 1);
  ctx.globalAlpha = a; ctx.fillStyle = '#1a2a2a'; for (const [hw, r] of rows) { ctx.fillRect(x - hw - 1, y + r, 1, 1); ctx.fillRect(x + hw, y + r, 1, 1); }
  ctx.fillStyle = col; for (const [hw, r] of rows) { ctx.fillRect(x - hw, y + r, 2, 1); ctx.fillRect(x + hw - 2, y + r, 2, 1); }
  ctx.fillRect(x - 8, y - 4, 16, 1); ctx.fillRect(x - 8, y + 3, 16, 1);
  ctx.restore();
}
// ---- THE HOST'S ROOM, each frame
function orTick(game, w, dt) {
  const N = game.net, R = w.oraid; if (!R) return;
  w.actors = w.actors.filter(a => !a.remove);
  if (!N || N.role !== 'host' || N.taken) return;   // (taken: another hunter runs this fight now, orTaken)
  const now = performance.now(), heroes = orHeroes(game, w), n = heroes.length;
  // (a hunter's pad is theirs while they are in, and kept a minute for one who lost their connection: orGuestJoined)
  for (const k of Object.keys(R.pads)) if (k !== 'h' && !N.guests[k]) { const G = R.held[k]; if (!G) delete R.pads[k]; }
  for (const k of Object.keys(R.ready)) if (k !== 'h' && !N.guests[k]) delete R.ready[k];
  for (const k of Object.keys(R.held)) if (now - R.held[k].at > ORAID.padHold) delete R.held[k];
  if ((R.recT -= dt) <= 0) { R.recT = ORAID.recEvery; orFetchRec(R); }
  orListing(game);
  if (R.ph !== 'fight') orSafe(game, w, heroes, dt);
  // (the gate opened: the screen darkens, then the party is in the arena and the boss stands up: orToArena)
  if (R.ph === 'wait' && R.goAt) {
    if (now - R.goAt >= ORAID.fadeOut) { const Z = R.goZ; R.goAt = 0; R.goZ = null; orStartFight(game, w, orHeroes(game, w), Z); }
    return;
  }
  if (R.ph === 'wait' && R.resume) {
    const Z = R.resume, back = heroes.filter(h => Z.names.includes(h.name)).length;
    if (back >= Math.max(1, Z.names.length) || now - Z.at > ORAID.resumeWait) { R.resume = null; R.mergeT = ORAID.mergeEvery; R.goAt = now; R.goZ = Z; }
    return;
  }
  if (R.ph === 'wait') {
    // (a lone host looks for a room with more hunters every few seconds and moves into it, so two never wait apart)
    // (not once a lone hunter's own start is counting down, nor once they chose a level: others still find their room)
    if (n === 1 && !(R.cd > 0) && !R.go && !R.rlPick && (R.mergeT -= dt) <= 0) { R.mergeT = ORAID.mergeEvery; orMerge(game, w); }
    const all = n > 0 && heroes.every(h => R.ready[h.pid]);
    if (R.cd > 0) {
      if (!all || n < ORAID.min) { R.cd = 0; orSay(game, 'Someone is not ready · the countdown stops'); }
      else if ((R.cd -= dt) <= 0) { R.cd = 0; R.goAt = now; }
    } else if (all && n >= ORAID.max) { R.cd = ORAID.count; orSay(game, 'Four hunters ready · the gate opens in 3'); }
    else if (all && n >= ORAID.min && R.go) { R.cd = ORAID.count; orSay(game, n === 1 ? 'Ready alone · the gate opens in 3' : `${n} hunters ready · the gate opens in 3`); }
    R.go = false;
  } else if (R.ph === 'fight') {
    const m = w.orBoss;
    // a fallen host is stood up by a friend holding Enter beside them (net.js gives the guests the same: netReviveTick)
    const p = w.player; if (p && p.dead) { p.label = netName(game.profile); netReviveTick(game, w, p, dt); }
    if (m && (m.dead || m.hp <= 0)) { orWon(game, w, heroes); return; }
    if (heroes.length && heroes.every(h => h.a.dead || h.a.hp <= 0)) { orLost(game, w); return; }
    if (!R.rage && now - R.t0 > ORAID.enrage * orLvX('hp', R.rl) && m) { R.rage = true; m.atk *= 2; m.kitHaste *= 1.5; w.flash = { t: 0, dur: 600, col: '#ff5a5a' }; orSay(game, `${OR_BOSS.name} ENRAGES · double damage`); }
    if ((R.addT -= dt) <= 0 && m) { R.addT = ORAID.adds; orAdds(game, w, m, n); }
  } else if (R.ph === 'won' || R.ph === 'lost') {
    if ((R.backT -= dt) <= 0) orBackToRoom(game, w);
  }
}
// SAFE OUT OF THE FIGHT (2026-12-23, the user: "im at 0 health in raid room and cant do anything": a burn from the fight went on
// after the way back had filled their health, and the waiting room had no way to stand up). Once it is won or lost, and in the
// waiting room: debuffs go, no blow lands (the dealDamage wrapper below), and whoever is down in the room is up again in a moment.
let orBadKeys = null;   // (debuffs.js loads later: its list is read on first use)
function orSafe(game, w, heroes, dt) {
  const R = w.oraid; orBadKeys = orBadKeys || DB_OLD_KEYS.concat(Object.keys(DEBUFFS));
  for (const h of heroes) {
    const a = h.a; if (a.duelLive) continue;
    if (a.status) for (const k of orBadKeys) if (a.status[k]) delete a.status[k];
    if (R.ph !== 'wait' || !(a.dead || a.dying || a.hp <= 0)) { a.orDownT = 0; continue; }
    if ((a.orDownT = (a.orDownT || 0) + dt) < 1200) continue;
    a.orDownT = 0; Object.assign(a, { dead: false, dying: false, hp: a.maxHp, mp: a.maxMp, z: 0, vz: 0, coopDown: 0, invuln: 1500 }); orPlace(w, h, a.x, a.y, true);
  }
}
// everyone in the room: the host and each friend, with their id (pid: 'h' or a guest's gid)
function orHeroes(game, w) {
  const out = [], p = w.player; if (p) out.push({ pid: 'h', a: p, name: netName(game.profile) });
  for (const G of netGuestList(game)) { const a = netGuestActor(w, G.gid); if (a) out.push({ pid: G.gid, a, name: netName(G.prof), G }); }
  return out;
}
function orSay(game, s) { const w = game.world; if (w && w.oraid) { w.oraid.say = { s, at: performance.now(), n: (w.oraid.say ? w.oraid.say.n : 0) + 1 }; } game.toast(s, OR_BOSS.col); }
function orFetchRec(R) { netApi('raidrec?x=' + ORAID.hpX).then(r => { R.rec = r && r.x === ORAID.hpX ? r : null; }).catch(() => {}); }
// how long a room waits before its host may start short of four: 15 s, alone or with two or three (2026-12-24)
// (the user, 2026-12-23: "when solo you can just replay if you want to no need to wait": after a raid fought alone, at once, until
// another hunter drops in)
const orStartAfter = (n, R) => (n === 1 ? (R && R.solo ? 0 : ORAID.solo) : ORAID.wait);
// THE SOLO REPLAY: FIGHT AGAIN (G) on the result of a raid fought alone. The hero goes back through the room (loot picked up, health
// full) with the 3-second count already running; Y there still stops it
const orSoloEnd = game => { const N = game.net, w = game.world; return !!(N && N.role === 'host' && w && w.oraid && w.oraid.n === 1 && !Object.keys(N.guests).length); };
function orAgain(game) { const R = game.world.oraid; if (!R || R.again || !R.solo || (R.ph !== 'won' && R.ph !== 'lost')) return; R.again = true; R.backT = Math.min(R.backT, ORAID.fadeOut); }
function orMerge(game, w) {
  const N = game.net; if (!N || N.orMerging) return; N.orMerging = true;
  netApi(`raidfind?not=${N.room}&pv=${NET_PROTO.v}&pmin=${NET_PROTO.min}`).then(r => {
    N.orMerging = false; const R = w.oraid;
    if (game.net !== N || !R || R.ph !== 'wait' || Object.keys(N.guests).length) return;
    // (only into a room that has waited longer, or has more hunters: two lone hosts never swap into each other's rooms)
    if (r.n < 2 && !(r.room < N.room)) return;
    game.toast('Another raid room has hunters waiting · moving you there', OR_BOSS.col);
    N.orLeaving = true; netApi('leave?room=' + N.room, {}).catch(() => {});
    orState(game.profile).last = { room: r.room, at: Date.now() }; game.save();
    setTimeout(() => { location.href = zchHref(`index.html?join=${r.room}&seed=${r.seed}&raid=1`); }, 400);
  }).catch(() => { N.orMerging = false; });
}
// THE FIGHT: the boss stands up in the court; its health is four times (ORAID.hpX) the solo raid's for each hunter there, so a party of four needs
// four times the blows, shared out: how fast it falls is up to the hunters
function orStartFight(game, w, heroes, Z) {
  const R = w.oraid, P = orPadXY(0), Q = orPadXY(3), x = (P.x + Q.x) / 2, y = (ARENA2.p1[1] - 4) * T + 8;   // (one row lower than before the arena: clear of the raid's bar)
  orToArena(game, w, heroes);   // (another place: the waiting room stays as it was for after)
  const avgHp = heroes.reduce((s, h) => s + (h.a.maxHp || 100), 0) / Math.max(1, heroes.length);
  let hp = 0; for (const h of heroes) hp += raidBossHp(h.a, OR_BOSS) * ORAID.hpX * orLvX('hp', R.rl);
  const m = makeMonster(OR_BOSS.sp, 9, x, y);
  Object.assign(m, { boss: true, oraidBoss: true, heavy: true, aggro: true, label: OR_BOSS.name, h: OR_BOSS.h, scale: OR_BOSS.scale, home: { x, y },
    maxHp: Math.round(hp), atk: avgHp * OR_BOSS.atk * RAID.hit * orLvX('atk', R.rl), def: RAID.def, spd: 46, spell: cardSpell({ sp: OR_BOSS.sp, tier: 9 }) });
  m.hp = m.maxHp; m.ai.cast = 6000; giveKit(m, 'sovereign'); m.label = OR_BOSS.name; m.kitHaste = RAID.haste * orLvX('haste', R.rl);
  if (m.passives) delete m.passives.evade;   // (it never dodges: see THE STEADY BOSS below)
  // (2026-12-23, the user: "when boss explodeds it insta kills me": 6 in 10 bosses rolled the Death Burst passive, combat.js kill,
  // which hits for a share of the BOSS's own health. It never has it)
  if (m.passives) delete m.passives.burst;
  w.actors.push(m); w.orBoss = m; w.raidBoss = m;
  Object.assign(R, { ph: 'fight', t0: performance.now(), dmg: {}, rage: false, addT: ORAID.adds, cd: 0, n: heroes.length, names: Object.fromEntries(heroes.map(h => [h.pid, h.name])) });
  for (const h of heroes) R.dmg[h.pid] = 0;
  if (Z) {   // (carried on: the boss's health as a share of the new party's, the clock and each hunter's damage)
    m.hp = Math.max(1, Math.round(m.maxHp * clamp(Z.frac, 0.01, 1))); R.t0 = performance.now() - (Z.t || 0);
    for (const h of heroes) R.dmg[h.pid] = (Z.dmg && Z.dmg[h.name]) || 0;
    orSay(game, `The fight carries on · ${OR_BOSS.name} at ${Math.round(Z.frac * 100)}%`); orListing(game); return;
  }
  w.flash = { t: 0, dur: 700, col: OR_BOSS.col }; w.shake = 6;
  orSay(game, `THE GATE OPENS · ${OR_BOSS.name}${R.rl > 1 ? ` · level ${R.rl}` : ''} · ${heroes.length} hunter${heroes.length > 1 ? 's' : ''}`);
  orListing(game);
}
function orAdds(game, w, m, n) {
  const sp = 'r032';
  // (at most ORAID.maxAdds alive at once: a wave tops them up, it never piles more on)
  const alive = w.actors.filter(a => a.raidAdd && !a.dead && !a.remove && a.hp > 0).length;
  for (let i = 0; i < Math.min(ORAID.nAdds + Math.floor(n / 2), ORAID.maxAdds - alive); i++) {
    const an = Math.random() * Math.PI * 2, s = findOpen(w, m.x + Math.cos(an) * 70, m.y + Math.sin(an) * 40), a = makeMonster(sp, 8, s.x, s.y);
    Object.assign(a, { aggro: true, raidAdd: true, home: { x: s.x, y: s.y }, maxHp: Math.max(1, Math.round(m.maxHp * ORAID.addHp)), atk: m.atk * 0.4, scale: ORAID.addScale });
    a.hp = a.maxHp; w.actors.push(a); w.rings.push({ x: s.x, y: s.y, r: 18, t: -i * 80, col: OR_BOSS.col });
  }
}
function orWon(game, w, heroes) {
  const R = w.oraid, ms = Math.round(performance.now() - R.t0), names = heroes.map(h => h.name);
  R.ph = 'won'; R.won = ms; R.backT = ORAID.back; R.solo = orSoloEnd(game);
  for (const a of w.actors) if (a.kind === 'monster' && !a.ally && !a.dead && a.raidAdd) { a.hp = 0; a.remove = true; }
  // every hunter there: +2 R (ORAID.pay) and the clear time (the friends' in their own save: net.js rewards)
  for (const h of heroes) {
    const dmg = Math.round((R.dmg && R.dmg[h.pid]) || 0);
    if (h.pid === 'h') orPaid(game, { ms, n: heroes.length, dmg, x: ORAID.hpX, rl: R.rl || 1, fid: R.fid });
    else { const G = h.G; G.rwSeq++; G.rw.push({ n: G.rwSeq, k: 'orwin', v: { ms, n: heroes.length, dmg, x: ORAID.hpX, rl: R.rl || 1, fid: R.fid } }); }
  }
  // (2026-12-23, online stability item 7: a hunter whose signal dropped just before the end fought too: their +2 R waits for them)
  { const M = game.net.mem || {}, now = performance.now(); for (const gid in M) { const Q = M[gid], dmg = Math.round((R.dmg && R.dmg[gid]) || 0); if (!dmg || !Q.rw || now - Q.at > ORAID.padHold) continue; Q.rwSeq = (Q.rwSeq || 0) + 1; Q.rw.push({ n: Q.rwSeq, k: 'orwin', v: { ms, n: heroes.length, dmg, x: ORAID.hpX, rl: R.rl || 1, fid: R.fid } }); } }
  netApi('raidrec', { ms, names, x: ORAID.hpX }).then(r => { R.rec = r; }).catch(() => {});
  w.flash = { t: 0, dur: 900, col: '#ffffff' };
  orSay(game, `${OR_BOSS.name} FALLS in ${orFmt(ms)} · +${orPay(R.rl)} R for every hunter`);
}
function orLost(game, w) {
  const R = w.oraid; R.ph = 'lost'; R.backT = ORAID.back; R.solo = orSoloEnd(game);
  // (a lost fight's damage still counts for the RAID DAMAGE board: each hunter's own save)
  for (const h of orHeroes(game, w)) { const dmg = Math.round((R.dmg && R.dmg[h.pid]) || 0); if (!dmg) continue;
    if (h.pid === 'h') { if (orDmgRec(game, dmg)) game.save(); } else { const G = h.G; G.rwSeq++; G.rw.push({ n: G.rwSeq, k: 'ordmg', v: { dmg } }); } }
  orSay(game, 'Every hunter is down · the raid is lost · back to the room');
}
// what still lies on the arena's floor when the party goes back: shared out in turn, so nothing is left behind (a potion is not kept)
function orSweep(game, w) {
  const H = orHeroes(game, w), L = (w.drops || []).filter(d => !d.taken && d.kind !== 'potion'); w.drops = []; if (!H.length) return;
  L.forEach((d, i) => { const h = H[i % H.length];
    if (h.pid !== 'h') netShare(game, 'drop', { kind: d.kind, item: d.item }, h.pid); else if (d.kind === 'coin') pickCoin(game); else game.pickup(d); });
}
// back on the pads with the same party: the boss and its claws go, everyone stands up, nobody is ready yet
function orBackToRoom(game, w) {
  const R = w.oraid;
  orSweep(game, w);
  w.actors = w.actors.filter(a => !(a.kind === 'monster' && !a.ally)); w.orBoss = null; w.raidBoss = null;
  w.strikes = (w.strikes || []).filter(s => s.owner && s.owner.kind === 'player');   // (what the boss still had in the air stays behind)
  orToRoom(game, w);
  for (const h of orHeroes(game, w)) {
    const i = R.pads[h.pid] != null ? R.pads[h.pid] : 0, P = orPadXY(i), a = h.a;
    Object.assign(a, { dead: false, dying: false, hp: a.maxHp, mp: a.maxMp, coopDown: 0, invuln: 1500 }); orPlace(w, h, P.x, P.y, true);
  }
  Object.assign(R, { ph: 'wait', ready: {}, cd: 0, won: 0, since: performance.now() });
  // (a lone hunter who may go again at once is not moved to another room for the first moments)
  if (R.solo) R.mergeT = Math.max(R.mergeT || 0, ORAID.soloHold);
  if (R.again) { R.again = false; if (orSoloEnd(game)) { R.ready.h = true; R.cd = ORAID.count; } }
  orListing(game);
}
// a clear in this player's own save
function orPaid(game, v) {
  const pr = game.profile, S = orState(pr);
  pr.rtok = (pr.rtok || 0) + orPay(v.rl); S.clears = (S.clears || 0) + 1; const own = v.x === ORAID.hpX, first = !S.best; if (own && (!S.best || v.ms < S.best)) S.best = v.ms;   // (a clear in the room of a host still on the older game, with the small boss, is no record)
 
  orDmgRec(game, v.dmg);
  const rl = Math.max(1, Math.min(OR_LV.max, v.rl || 1)); S.top = Math.max(S.top || 0, rl);   // (the highest level beaten: raidlevel.js)
  if (typeof bumpStat === 'function') bumpStat('oraids');
  game.toast(`RAID CLEAR${rl > 1 ? ` · LEVEL ${rl}` : ''} · ${orFmt(v.ms)}${own && !first && v.ms <= S.best ? ' · a new personal best!' : ''} · +${orPay(rl)} R (you have ${pr.rtok})`, '#ffd23f');
  if (game.net && game.net.role === 'guest') saveGame(netMine(game)); else game.save();
}

// ---- THE ARENA (2026-12-22, the user: "to much on screen when fighting the raid boss and its better if we get transported to
// another instance this should be the waiting area"; they picked the ash pit, _mockups/raid_update/fight_arenaB.jpg). The gate
// takes the party out of the waiting room into the raid arena: the same floor plan, now the crypt (THE ROOMS' LOOK above),
// with no trader and no pads. A win or a loss brings everyone back to their pads. The host's world stays one world (the room's
// state, the party and the connection carry on): its look, its name and its things change, and the friends' screens build the
// same from the world's tag (T2.ora). In the arena the field's HUD is put away (orCalmHud).
// (2026-12-22: the arena was the court recoloured in ash and teal, orArenaBg, till the crypt picture replaced it)
const OR_ARENA = { name: 'Raid Arena', calm: false, held: null, later: /^New title|Monster Book|[Cc]ontract/ };
const orArena = game => orIn(game) && !!game.world.oraArena;
// a hero the host sets down somewhere new: a friend's own screen lets go of where it had them walking (netlink.js: their next
// report would pull them back), and a drop comes down on a beam of light
function orPlace(w, h, x, y, drop) {
  const a = h.a, q = findOpen(w, x, y);
  Object.assign(a, { x: q.x, y: q.y, vx: 0, vy: 0, state: 'free' }); setAnim(a, 'idle', true);
  if (h.G) { h.G.prj = (h.G.prj || 0) + 1; h.G.pAt = 0; }
  if (drop) { a.z = 120; orBeam(w, q.x, q.y); }
}
// (host) into the arena: each hunter on the start mark under their pad
function orToArena(game, w, heroes) {
  const R = w.oraid;
  if (!w.oraArena) {
    w.orRoom = { bg: w.bg, objects: w.objects, name: w.name };
    w.objects = w.objects.filter(o => o.orPad == null && !o.rtr); w.name = OR_ARENA.name; w.oraArena = true; orLookBg(w, 'arena');
    if (game.net) game.net.wObj = null;   // (a new world tag, so the friends' screens build the arena: net.js netWorldTag)
    orCalmHud(game);
  }
  heroes.forEach((h, k) => { const i = R.pads[h.pid] != null ? R.pads[h.pid] : k % 4, P = orMarkXY(i); orPlace(w, h, P.x, P.y, true); });
  w.orInAt = performance.now();
}
// (host) back to the waiting room as it was
function orToRoom(game, w) {
  if (w.oraArena && w.orRoom) { Object.assign(w, { bg: w.orRoom.bg, objects: w.orRoom.objects, name: w.orRoom.name }); w.orRoom = null; }
  w.oraArena = false; orLookBg(w, 'room'); if (game.net) game.net.wObj = null; w.orInAt = performance.now();
  orCalmLater(game);
}
// THE CALM FIGHT SCREEN: what the field's HUD shows that a boss fight doesn't need is put away in the arena (wrapped once, the
// first time a party goes in, on every screen: host and friends). Kept: the hero's plate, the raid's bar and clock, the party
// panel, the skill bar, the items, the buffs and the hound's button.
const OR_CALM = ['drawQuestTracker', 'drawStoryTracker', 'drawLogFeed', 'drawLogPill', 'drawRestChip', 'drawSeasonPill', 'drawTowerPill', 'drawSetsPill', 'drawCraftPill',
  'drawPartnerPill', 'drawVehicleChip', 'drawReturnPointer', 'drawZoneEventHud', 'drawComboCounter', 'drawDmgTally', 'drawHeroTitle', 'pearlOverHead'];
function orCalmHud(game) {
  if (OR_ARENA.calm) return; OR_ARENA.calm = true; orFadeHook();
  for (const nm of OR_CALM) { const base = window[nm]; if (typeof base !== 'function') continue; window[nm] = function (...a) { if (orArena(window.GAME)) return; return base.apply(this, a); }; }
  // (the little buttons down the sides: Mail, first goals, the waiting chip and the rest. None, and a tap where one was is no click)
  { const base = window.hudPill; if (typeof base === 'function') window.hudPill = function (P, ...a) { if (orArena(window.GAME)) { if (mouse.click && P && mouse.x >= P.x && mouse.x < P.x + P.w && mouse.y >= P.y && mouse.y < P.y + P.h) mouse.click = false; return; } return base.call(this, P, ...a); }; }
  // (the big NEW TITLE! sweep waits in its queue until the room: one already playing goes back to the front of it)
  { const base = window.drawTitleFx; if (typeof base === 'function') window.drawTitleFx = function (g, now) { if (orArena(g)) { if (g.titleFx) { (g.titleQ = g.titleQ || []).unshift(g.titleFx.id); g.titleFx = null; } return; } return base.call(this, g, now); }; }
  // (the boss's own plate over its head: its name and health are on the raid's bar)
  { const base = window.drawNameplate; if (typeof base === 'function') window.drawNameplate = function (a, ...r) { if (a && (a.oraidBoss || a.label === OR_BOSS.name) && orArena(window.GAME)) return; return base.call(this, a, ...r); }; }
  // (a new title, a Monster Book page, a daily contract: their notes wait for the way back to the room)
  const t0 = game.toast; game.toast = function (s, ...r) { if (orArena(game) && typeof s === 'string' && OR_ARENA.later.test(s)) { (OR_ARENA.held = OR_ARENA.held || []).push([s, ...r]); return; } return t0.call(this, s, ...r); };
}
function orCalmLater(game) { const L = OR_ARENA.held; OR_ARENA.held = null; if (L) for (const a of L.slice(-4)) game.toast(...a); }
// (the fade: wrapped once a room is entered, after every file has loaded, so it lies over all the room's draws: the trader's name too)
function orFadeHook() {
  if (OR_ARENA.fade) return; OR_ARENA.fade = true;
  const base = drawNetRevive; drawNetRevive = (g, w, now) => { base(g, w, now); if (w && w.rift && w.rift.oraid) try { orFade(g, w, now); } catch (e) {} };
}
// the screen darkens as the party goes and lightens where it lands (in the world, every frame, under the HUD)
function orFade(game, w, now) {
  const N = game.net, R = w.oraid, fo = ORAID.fadeOut; let out = 0;
  if (N && N.role === 'host' && R) out = R.goAt ? (now - R.goAt) / fo : (R.ph === 'won' || R.ph === 'lost') && R.backT < fo ? 1 - R.backT / fo : 0;
  else if (N && N.or && N.or.tr) { N.orOutAt = N.orOutAt || now; out = now - N.orOutAt > 2500 ? 0 : (now - N.orOutAt) / fo; }
  else if (N) N.orOutAt = 0;
  const inn = w.orInAt ? 1 - (now - w.orInAt) / ORAID.fadeIn : 0, k = clamp(Math.max(out, inn), 0, 1); if (!(k > 0)) return;
  ctx.fillStyle = `rgba(6,10,12,${k.toFixed(3)})`; ctx.fillRect(-600, -600, w.map.w * T + 1200, w.map.h * T + 1200);
}

// ---- WHAT EVERY SCREEN DRAWS FROM: the host's own state, or the copy in each snapshot (S.or)
function orView(game) {
  if (!game) return null; const w = game.world, N = game.net;
  if (N && N.role === 'host' && w && w.oraid) {
    const R = w.oraid, hs = orHeroes(game, w), now = performance.now(), m = w.orBoss;
    return { ph: R.ph, rl: R.rl || 1, n: hs.length, pg: Object.fromEntries(hs.map(h => [h.pid, h.G ? (now - (h.G.lastIn || now) > ORAID.quiet ? -1 : (h.G.inp && h.G.inp.pg) || 0) : orLineOk() ? Math.round(N.rtt || 0) : -1])), ready: R.ready, pads: R.pads, names: Object.fromEntries(hs.map(h => [h.pid, h.name])), lv: Object.fromEntries(hs.map(h => [h.pid, h.a.lv || 1])),
      hp: Object.fromEntries(hs.map(h => [h.pid, [Math.max(0, Math.round(h.a.hp)), h.a.maxHp, h.a.dead ? 1 : 0]])), dmg: R.dmg,
      rg: Object.fromEntries(hs.map(h => [h.pid, typeof pearlRg === 'function' ? pearlRg(h.pid === 'h' ? game.profile : h.G && h.G.prof) : 0]).filter(q => q[1])),
      t: R.ph === 'fight' ? now - R.t0 : R.ph === 'won' ? R.won : now - R.since, bh: m ? [Math.max(0, Math.round(m.hp)), m.maxHp] : null, sh: typeof orshView === 'function' ? orshView(m) : null, cd: R.cd, rec: R.rec, won: R.won, me: 'h',
      may: R.ph === 'wait' && hs.length >= ORAID.min && hs.length < ORAID.max && now - R.since >= orStartAfter(hs.length, R), wait: Math.max(0, orStartAfter(hs.length, R) - (now - R.since)), say: R.say, rage: R.rage, tr: R.goAt || ((R.ph === 'won' || R.ph === 'lost') && R.backT < ORAID.fadeOut) ? 1 : 0, resume: R.resume ? Math.max(0, ORAID.resumeWait - (now - R.resume.at)) : 0,
      again: (R.ph === 'won' || R.ph === 'lost') && R.solo && !R.again && ORAID.back - R.backT > 500 ? 1 : 0 };
  }
  if (N && N.role === 'guest' && N.or) return Object.assign({}, N.or, { me: N.gid, pg: orMyPings(N), t: N.or.t + (performance.now() - (N.orAt || performance.now())) * (N.or.ph === 'fight' || N.or.ph === 'wait' ? 1 : 0) });
  return null;
}
// (host) the view in every snapshot, so a friend's panel never waits for the boss to come near them
{
  const base = netSnapshot;
  netSnapshot = (game, w) => {
    const S = base(game, w);
    try { if (S && !S.away && w.oraid && game.net.oraid) { const V = orView(game); delete V.me; S.or = V; S.orHeir = orHeirOrder(game); } } catch (e) {}
    return S;
  };
}
{
  const base = netGuestSnap;
  netGuestSnap = (game, N, s) => {
    const r = base(game, N, s);
    if (r && s && s.or) { N.or = s.or; N.orAt = performance.now(); if (s.orHeir) N.orHeir = s.orHeir; if (s.or.say && (!N.orSaid || s.or.say.n !== N.orSaid)) { if (N.orSaid != null) game.toast(s.or.say.s, OR_BOSS.col); N.orSaid = s.or.say.n; } }
    return r;
  };
}
// the order friends take over the room in if the host goes (orHandOff): the lowest player number first
// (2026-12-23, item 95: the phone that can best run the fight first, in steps, so near equals keep their turn: netlight.js nltCost)
const orHostRank = G => Math.floor((G.hs == null ? 50 : G.hs) / 20);
const orHeirOrder = game => netGuestList(game).slice().sort((a, b) => (a.inp && a.inp.brb ? 1 : 0) - (b.inp && b.inp.brb ? 1 : 0) || orHostRank(a) - orHostRank(b) || a.slot - b.slot).map(G => G.gid);

// ---- JOINING: a friend's hero drops onto a free pad (or the one they had, coming back within a minute)
{
  const base = netGuestJoined;
  netGuestJoined = (game, gid, prof) => {
    const w = game.world, R = w && w.oraid;
    if (!R || !game.net.oraid) return base(game, gid, prof);
    const name = netName(prof); let pad = null;
    for (const [k, H] of Object.entries(R.held)) if (H.name === name) { pad = H.pad; delete R.held[k]; break; }
    const used = new Set(Object.values(R.pads)); if (pad == null || used.has(pad)) pad = [1, 2, 3, 0].find(i => !used.has(i));
    R.pads[gid] = pad == null ? 1 : pad; R.solo = false;
    const toast = game.toast; game.toast = () => {}; try { base(game, gid, prof); } finally { game.toast = toast; }
    orSay(game, `${name} dropped in · ${1 + Object.keys(game.net.guests).length} of 4 hunters${R.rl > 1 ? ` · raid level ${R.rl}` : ''}`);
    orListing(game); orWarm(game);
  };
}
{
  const base = netSpawnGuest;
  netSpawnGuest = (game, w, G) => {
    const a = base(game, w, G); const R = w && w.oraid; if (!a || !R) return a;
    const i = R.pads[G.gid] != null ? R.pads[G.gid] : 1, P = orPadXY(i), q = findOpen(w, P.x, P.y);
    Object.assign(a, { x: q.x, y: q.y, z: 150, oraid: true, label: netName(G.prof) }); orBeam(w, q.x, q.y);
    return a;
  };
}
// a friend left or lost their connection: their pad is kept a minute for them
{
  const base = netGuestGone;
  netGuestGone = (game, gid) => {
    const w = game.world, R = w && w.oraid, G = game.net && game.net.guests[gid];
    if (R && G && R.pads[gid] != null) R.held[gid] = { name: netName(G.prof), pad: R.pads[gid], at: performance.now() };
    if (R) { delete R.ready[gid]; delete R.pads[gid]; }
    const r = base(game, gid); if (R) orListing(game); return r;
  };
}
// READY (Y or the button) and START (the host, once allowed): a friend's press goes to the host as a message
{
  const base = netPlayMsg;
  netPlayMsg = (game, from, m) => {
    if (m && m.t === 'ordy') { const w = game.world, R = w && w.oraid; if (R && R.ph === 'wait') { if (m.on) R.ready[from] = true; else delete R.ready[from]; } return; }
    return base(game, from, m);
  };
}
function orToggleReady(game) {
  const V = orView(game); if (!V || V.ph !== 'wait') return;
  const on = !V.ready[V.me];
  if (game.net.role === 'host') { const R = game.world.oraid; if (on) R.ready.h = true; else delete R.ready.h; }
  else { netPlaySend(game, { t: 'ordy', on: on ? 1 : 0 }); (game.net.or.ready = game.net.or.ready || {})[V.me] = on || undefined; }
}
// the buttons under the room panel (screen space)
const OR_BTN = { ready: { x: VW / 2 - 62, y: 64, w: 124, h: 20 }, start: { x: VW / 2 + 70, y: 64, w: 110, h: 20 }, again: { x: VW / 2 - 66, y: 50, w: 132, h: 20 }, leave: { x: 8, y: VH - 30, w: 84, h: 18 }, leaveA: { x: 8, y: VH - 24, w: 50, h: 14 } };
// (in the arena the LEAVE button is a small one: the calm fight screen)
const orLeaveBtn = game => (orArena(game) ? OR_BTN.leaveA : OR_BTN.leave);
// keys in the room, read before the world takes its own (main.js updateWorldScene; a friend's netGuestFrame)
function orKeys(game) {
  const V = orView(game); if (!V) return;
  const B = OR_BTN;
  if (V.ph === 'wait' && !V.resume) {
    if (hit('KeyY') || clicked(B.ready.x, B.ready.y, B.ready.w, B.ready.h)) { consume('KeyY'); mouse.click = false; orToggleReady(game); }
    if (game.net.role === 'host' && V.may && (hit('KeyG') || clicked(B.start.x, B.start.y, B.start.w, B.start.h))) { consume('KeyG'); mouse.click = false; game.world.oraid.go = true; if (!V.ready.h) game.world.oraid.ready.h = true; }
  }
  if (V.again && (hit('KeyG') || clicked(B.again.x, B.again.y, B.again.w, B.again.h))) { consume('KeyG'); mouse.click = false; orAgain(game); return; }
  const L = orLeaveBtn(game); if (game.net.role === 'host' && clicked(L.x, L.y, L.w, L.h)) { mouse.click = false; orAskLeave(game); }
}
function orAskLeave(game) {
  const go = () => orLeave(game);
  if (typeof zAsk === 'function') zAsk({ title: orArena(game) ? 'LEAVE THE RAID?' : 'LEAVE THE RAID ROOM?', name: 'You go back home', nameCol: '#ffe9a8', lines: ['Another hunter in the room takes it over.'], yes: 'LEAVE', no: 'STAY', col: OR_BOSS.col, onYes: go });
  else go();
}
// EVERY WAY OUT CLOSES THE ROOM (2026-12-23, the user: "leaving and joining back make me join my own room results in freezing"). Only
// LEAVE did: RETURN TO MAIN MENU, HOME and SAVE & EXIT left the room open on the server, so ONLINE RAID a moment later found it,
// joined it as a friend and waited in an empty town for a host who was gone. Now going anywhere else from the room closes it.
function orCloseRoom(game) {
  const N = game.net, w = game.world; if (!N || N.role !== 'host' || !N.oraid) return;
  N.orLeaving = true; netApi('leave?room=' + N.room, {}).catch(() => {});
  if (w && w.oraid) { w.actors = w.actors.filter(a => !a.netGid); N.guests = {}; try { orSweep(game, w); } catch (e) {} w.oraid = null; }
  const S = orState(game.profile); S.last = null; orOwnRoom(S, N.room);
  game.net = null;
}
function orLeaveHook(game) {
  if (OR_ARENA.leaveHook) return; OR_ARENA.leaveHook = true;
  for (const k of ['goHub', 'goTown', 'backToTitle', 'goAdventure', 'goTraining', 'goArena']) { const base = game[k]; if (typeof base !== 'function') continue; game[k] = function (...a) { if (orIn(game) && orHost(game)) orCloseRoom(game); return base.apply(this, a); }; }
  // (and any way out not named here: a room its host has not been in for two looks closes)
  let out = 0; setInterval(() => { if (!orHost(game) || orIn(game)) { out = 0; return; } if (++out >= 2) { out = 0; orCloseRoom(game); } }, 1000);
}
function orLeave(game) {
  const N = game.net, w = game.world;
  if (N && N.role === 'host') { N.orLeaving = true; netApi('leave?room=' + N.room, {}).catch(() => {}); }
  if (N && N.role === 'guest') { netApi(`leave?who=guest&gid=${N.gid}&room=${N.room}`, {}).catch(() => {}); location.href = zchHref('index.html'); return; }
  if (w) { w.actors = w.actors.filter(a => !a.netGid && !(a.kind === 'monster' && !a.ally)); orSweep(game, w); }   // (alone in the list now: all of it is yours)
  { const S = orState(game.profile); S.last = null; if (N && N.room) orOwnRoom(S, N.room); } game.net = null;
  if (w && game.outside) exitRift(game); game.save();
  game.toast('You left the raid room', '#c9c1a8');
}
// THE ROOM'S WORLD each host frame: rifts.js runs a rift's own tick; this one is the room's
{
  const base = updateRift;
  // (2026-12-23, the user: "droped items arnt able to be picked up in raid": every rift's own tick ends by collecting the drops
  // near the heroes, and this one never did. The host's game does it for everyone: a friend's share goes to them, world.js)
  updateRift = (game, w, dt) => { if (w.rift && w.rift.oraid) { orTick(game, w, dt); if (game.world === w && w.oraid && game.net && game.net.role === 'host') collectDrops(game, w, dt); return; } return base(game, w, dt); };
}
{
  const base = updateWorldScene;
  updateWorldScene = dt => { const g = window.GAME; if (g && orIn(g) && g.net) orKeys(g); return base(dt); };
}
{
  const base = netGuestFrame;
  netGuestFrame = (game, dt) => { if (orIn(game) && !game.menu) try { orKeys(game); } catch (e) {} return base(game, dt); };
}
// a raid hit counts toward its hunter's damage (a pet, partner or summon's for its owner)
{
  const base = dealDamage;
  dealDamage = (world, att, def, opts) => {
    if (world.oraid && world.oraid.ph !== 'fight' && def && def.kind === 'player' && att !== def && !def.duelLive) return false;   // (no blow lands on a hunter once the fight is over: orSafe)
    if (!def || !def.oraidBoss || !world.oraid) return base(world, att, def, opts);
    const before = def.hp, r = base(world, att, def, opts), lost = Math.max(0, before - Math.max(0, def.hp));
    if (lost > 0) { let a = att, k = 0; while (a && a.owner && a.owner !== a && k++ < 4) a = a.owner; const pid = a === world.player ? 'h' : a && a.netGid; if (pid) world.oraid.dmg[pid] = (world.oraid.dmg[pid] || 0) + lost; }
    return r;
  };
}
// THE STEADY BOSS (2026-12-22, the user: "boss doesnt dodge in raid but cant be stun locked it can walk even after being hit
// repeatidly"; BUILD IT). Only the Ashen Behemoth: no Evasion (orStartFight) and no COMBO BREAK dash; a blow flashes and nudges it,
// and it goes on with what it was doing. Freeze still slows it, shock doesn't stop it. The two reels a hunter earns with a PERFECT
// PARRY (its blow reflected, its crusher broken) stay: one short reel each, and more blows don't make it longer.
const OR_STEADY = { nudge: 12, slide: 40 };
const orReeling = b => b.orReel > performance.now();
{
  const base = react;
  react = function (world, att, def, opts) {
    if (!def.oraidBoss || def.hp <= 0 || def.dying) return base.apply(this, arguments);
    if (orReeling(def)) return;
    const dx = def.x - att.x, dy = def.y - att.y, n = Math.hypot(dx, dy) || 1;
    def.vx = dx / n * OR_STEADY.nudge; def.vy = dy / n * OR_STEADY.nudge;
  };
  const brk = bossComboBreak;
  bossComboBreak = function (world, att, def) { if (!def.oraidBoss) return brk.apply(this, arguments); };
  const dd = dealDamage;
  dealDamage = function (world, att, def, opts) {
    const r = dd.apply(this, arguments);
    // (its own blow met a guard and it reels now: a perfect parry's reward)
    if (att && att.oraidBoss && !att.dead && att.hp > 0 && def && def.state === 'block' && att.state === 'hurt' && !orReeling(att)) { att.orReel = performance.now() + Math.min(2000, att.stun || 0); att.orWas = null; }   // (after it: a fresh start, not the parried swing)
    return r;
  };
  // what stops a foe without a blow (level cards, card forms, STEAM, a level-up's shockwave) sets its state from outside: before its
  // turn it is put back to what it was doing, its swing or cast where it was
  const STOP = { hurt: 1, air: 1, down: 1 }, KEEP = ['state', 'anim', 'loop', 't', 'dash', 'dashing', 'castLen', 'animMul', 'hitLanded'];
  const ua = updateActor;
  updateActor = function (world, b, dt, input) {
    if (!b.oraidBoss || b.dead || b.dying || b.hp <= 0.5) return ua.apply(this, arguments);
    const reel = orReeling(b);
    if (!reel && STOP[b.state]) {
      if (b.orWas) { Object.assign(b, b.orWas.k); for (const id of b.orWas.ids) b.hitIds.add(id); } else { b.state = 'free'; setAnim(b, 'idle', true); }
      b.z = b.vz = b.stun = b.downT = b.juggled = 0; b.bounced = false;
    }
    const v = Math.hypot(b.vx || 0, b.vy || 0); if (v > OR_STEADY.slide) { b.vx *= OR_STEADY.slide / v; b.vy *= OR_STEADY.slide / v; }
    const st = b.status, sh = st.shock || 0; if (sh) st.shock = 0;   // (its time still runs, for the icon and the reactions)
    const r = ua.apply(this, arguments);
    if (sh) { const left = Math.max(sh - dt, st.shock || 0); if (left > 0) st.shock = left; else delete st.shock; }
    if (!STOP[b.state]) { const W = b.orWas = { k: {}, ids: [...b.hitIds] }; for (const k of KEEP) W.k[k] = b[k]; }
    return r;
  };
}
// (the party's size is in the boss's own health, so the party scaling of net.js leaves the boss and its claws alone)
{
  const base = netPartyScale;
  netPartyScale = (att, def, dmg) => (def && (def.oraidBoss || def.raidAdd) && orIn(window.GAME)) || (att && (att.oraidBoss || att.raidAdd) && orIn(window.GAME)) ? dmg : base(att, def, dmg);
}
// in the raid a fallen friend is not stood up by the clock: a friend's hand (Enter), or a Revive Card
{
  const base = netGuestInputs;
  netGuestInputs = (game, w, safe, dt) => {
    if (w && w.oraid) for (const G of netGuestList(game)) { const a = netGuestActor(w, G.gid); if (a && (a.dead || a.hp <= 0)) a.coopDown = -1e9; }
    return base(game, w, safe, dt);
  };
}
// a friend's own save: the clear (+2 R)
{
  const base = netRewards;
  netRewards = (game, w, list) => {
    const N = game.net; try { for (const e of list || []) { if (e.n <= N.ack) continue; if (e.k === 'orwin') orPaid(game, e.v); else if (e.k === 'ordmg' && orDmgRec(game, e.v && e.v.dmg)) saveGame(netMine(game)); } } catch (e) { console.warn('raid reward', e); }
    return base(game, w, list);
  };
}
// (friend) the host's room: the court and its pads built here too
{
  const base = netWorldTag;
  netWorldTag = (game, w) => { const T2 = base(game, w); if (w.rift && w.rift.oraid) { T2.or = 1; if (w.oraArena) T2.ora = 1; } return T2; };
}
{
  const base = netGuestWorld;
  netGuestWorld = (game, T2) => {
    // (the room or the arena: no "Following the host into…" note, the screen fades instead)
    const t0 = game.toast; if (T2 && T2.or) game.toast = () => {}; let w; try { w = base(game, T2); } finally { game.toast = t0; }
    if (!w || !T2.or) return w;
    w.rift = { oraid: true }; w.name = 'Raid Room'; w.orInAt = performance.now(); orFadeHook();
    if (T2.ora) { w.oraArena = true; orDress(w, 'arena'); w.name = OR_ARENA.name; orCalmHud(game); return w; }
    orWarm(game); orDress(w, 'room');   // (the arena: no pads, THE ARENA above)
    for (let i = 0; i < 4; i++) { const P = orPadXY(i); w.objects.push({ ground: true, x: P.x, y: P.y, bottom: P.y, orPad: i, draw: (o, now) => orDrawPad(o, now) }); }
    orCalmLater(game); return w;
  };
}
// (friend) a reload with ?raid=1: this tab is a raid hunter
{
  const base = netGuestBoot;
  netGuestBoot = game => { if (netParams().get('raid') === '1') game.oraidGuest = true; return base(game); };
}

// ---- THE SCREEN
// names over every hunter, and READY marks, in the world (main.js draws this with the fallen friends' rings)
{
  const base = drawNetRevive;
  drawNetRevive = (game, w, now) => {
    base(game, w, now);
    if (!orIn(game)) return; const V = orView(game); if (!V) return;
    for (const a of w.actors) {
      if (a.kind !== 'player' || a.remove) continue;
      const pid = a === w.player ? V.me : a.netWho || a.netGid || (a === w.player ? 'h' : null), name = (pid && V.names[pid]) || a.label; if (!name) continue;
      const y = Math.round(a.y + 9), on = V.ph === 'wait' && pid && V.ready[pid];
      const wv = textW(name, 7) + (on ? 14 : 8);
      ctx.fillStyle = 'rgba(16,10,6,0.78)'; rrect(ctx, a.x - wv / 2, y - 6, wv, 11, 3); ctx.fill();
      text(name, a.x - (on ? 3 : 0), y - 0.3, a === w.player ? '#ffe9a8' : '#e8f4ff', 7);
      if (on) text('✓', a.x + wv / 2 - 6, y - 0.3, '#8fffd0', 7);
    }
  };
}
function orPanel(x, y, w, h, col) {
  ctx.fillStyle = 'rgba(22,14,8,0.86)'; rrect(ctx, x, y, w, h, 6); ctx.fill();
  ctx.strokeStyle = hexA(col || OR_BOSS.col, 0.7); ctx.lineWidth = 1; rrect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 6); ctx.stroke();
}
const orFitName = (s, max) => { s = String(s || ''); if (textW(s, 7) <= max) return s; while (s.length > 1 && textW(s + '…', 7) > max) s = s.slice(0, -1); return s + '…'; };
function orHud(game, w, now) {
  const V = orView(game); if (!V) return;
  const pids = Object.keys(V.names).sort((a, b) => (V.pads[a] ?? 9) - (V.pads[b] ?? 9));
  if (V.ph === 'wait') {
    // the room panel, top centre
    orPanel(VW / 2 - 130, 8, 260, 50);
    goldText(`RAID ROOM · LEVEL ${V.rl || 1}`, VW / 2, 19, 10, { spacing: 1 });
    const allR = V.n > 0 && pids.every(k => V.ready[k]);
    const line = V.resume ? `The fight carries on when the party is back · ${Math.ceil(V.resume / 1000)} s` : V.cd > 0 ? `The gate opens in ${Math.ceil(V.cd / 1000)}` : V.n >= ORAID.max ? (allR ? 'Everyone is ready' : 'Four hunters · press READY') :
      V.may ? (V.n === 1 ? (allR ? 'You may start alone' : 'Alone · ready up to start') : allR ? `The host may start with ${V.n}` : `${V.n} hunters · ready up to start`) :
      `Waiting for hunters · ${V.n} of 4${V.n >= ORAID.min ? ` · ${V.n === 1 ? 'start alone' : `start with ${V.n}`} in ${Math.ceil(V.wait / 1000)} s` : ''}`;
    text(line, VW / 2, 34, V.cd > 0 ? '#ffd23f' : '#ffffff', 8);
    const R = V.rec, mine = orState(game.profile).best;
    text(`Week's record ${R && R.wbest ? orFmt(R.wbest.ms) : '—'}  ·  Your best ${mine ? orFmt(mine) : '—'}`, VW / 2, 47, '#c9c1a8', 7);
    // the hunters, right
    orPanel(VW - 140, 92, 132, 18 + pids.length * 22);
    text('HUNTERS', VW - 74, 102, '#ffe9a8', 7.5);
    // (the signal mark stands before the name, as in the fight's DAMAGE panel)
    pids.forEach((k, i) => { const y = 117 + i * 22, on = V.ready[k]; orPingMark(VW - 133, y - 3.5, V.pg && V.pg[k]); if (V.rg && V.rg[k] && typeof pearlName === 'function') pearlName(V.names[k], VW - 120, y, 7.5, V.rg[k], 'left'); else text(V.names[k], VW - 120, y, k === V.me ? '#ffe9a8' : '#ffffff', 7.5, 'left'); text(`Lv ${V.lv ? V.lv[k] || 1 : 1}`, VW - 120, y + (V.rg && V.rg[k] ? 11 : 9), '#c9c1a8', 7, 'left'); text(on ? 'READY' : 'not ready', VW - 14, y + 4, on ? '#8fffd0' : '#c9c1a8', 7, 'right'); });
    // the buttons
    const me = V.ready[V.me];
    if (!V.resume) popupButton({ ...OR_BTN.ready, label: me ? '✓ READY  [Y]' : 'READY  [Y]', primary: !me, col: me ? '#8fffd0' : OR_BOSS.col }, now);
    if (V.may && game.net.role === 'host') popupButton({ ...OR_BTN.start, label: V.n === 1 ? 'START ALONE  [G]' : `START WITH ${V.n}  [G]`, primary: true, col: '#ffd23f' }, now);
  } else {
    // the boss bar and the clock, top centre
    const bh = V.bh, k = bh ? Math.max(0, bh[0] / Math.max(1, bh[1])) : V.ph === 'won' ? 0 : 1;
    // (2026-12-23, the user: "boss health takes up alot of the screen and should also add his shiled below health": was 300 x 36, now
    // 200 x 32 with the shield's line under the health, orshield.js. On a phone it starts right of the menu buttons, which sat on it)
    const BW = 200, bx = typeof TOUCH !== 'undefined' && TOUCH.on ? 258 : VW / 2 - BW / 2, bi = BW - 14, sh = V.sh;
    orPanel(bx, 5, BW, 32, V.rage ? '#ff5a5a' : OR_BOSS.col);
    const clock = V.ph === 'won' ? `CLEAR ${orFmt(V.won)}` : V.ph === 'lost' ? 'LOST' : orFmt(V.t);
    text(clock, bx + BW - 7, 12.5, V.ph === 'won' ? '#ffd23f' : '#ffffff', 8, 'right');
    // (the name, below half the DEBUFFS tag, and the clock share one line; a phone draws small text larger, so the longest pair that fits)
    const cw = textW(clock, 8), LV = V.rl > 1 ? ` LV ${V.rl}` : '', nm = OR_BOSS.name.toUpperCase() + LV, short = nm.replace('THE ', ''), tag = sh && sh[3] && V.ph === 'fight';
    const fit = (tag ? [[nm, 'DEBUFFS ×2'], [short, 'DEBUFFS ×2'], [short, 'DEBUFF ×2'], ['BEHEMOTH' + LV, 'DEBUFFS ×2'], ['BEHEMOTH' + LV, '×2']] : [[nm, ''], [short, '']]).find(q => textW(q[0], 7) + (q[1] ? textW(q[1], 7) + 6 : 0) + cw + 6 <= bi) || ['BEHEMOTH' + LV, tag ? '×2' : ''];
    text(fit[0], bx + 7, 12.5, OR_BOSS.col, 7, 'left');
    if (fit[1]) text(fit[1], bx + BW - 13 - cw, 12.5, '#ff9a8a', 7, 'right');
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(bx + 7, 18, bi, 8);
    ctx.fillStyle = V.rage ? '#ff5a5a' : OR_BOSS.col; ctx.fillRect(bx + 7, 18, Math.round(bi * k), 8);
    text(bh ? `${bh[0].toLocaleString('en-US')} / ${bh[1].toLocaleString('en-US')}` : '', bx + BW / 2, 22.3, '#ffffff', 7);
    // (the shield: bright while it stands; below half health a broken one fills dimly until it is whole again)
    ctx.fillStyle = '#16303a'; ctx.fillRect(bx + 7, 28, bi, 4);
    if (sh && V.ph === 'fight') {
      const up = sh[0] > 0, q = Math.round(bi * clamp(up ? sh[0] / Math.max(1, sh[1]) : sh[2], 0, 1));
      if (q > 0) { ctx.fillStyle = up ? '#bff4ff' : '#4a7f90'; ctx.fillRect(bx + 7, 28, q, 4); if (up) { ctx.fillStyle = '#ffffff'; ctx.fillRect(bx + 7, 28, q, 1); } }
    }
    // the party: health and damage dealt, right. (2026-12-22, the user: "party damage should be smaller and vertical less its
    // taking on the screen"; they picked A, _mockups/raid_update/party_dmg_A.jpg) One 12 px row a hunter: the name, the damage
    // shortened and its share, the health a 2 px line under it; up under the boss bar's right end (the arena has no Mail pill
    // or daily line there). It was 142 x 96 with four hunters; now 116 x 64.
    const tot = pids.reduce((s, q) => s + ((V.dmg && V.dmg[q]) || 0), 0) || 1, PW = 116, px0 = VW - PW - 6, py0 = 46, rh = 12;
    const kd = d => (d >= 1e6 ? (d / 1e6).toFixed(1) + 'm' : d >= 1000 ? (d / 1000).toFixed(1) + 'k' : String(Math.round(d)));
    orPanel(px0, py0, PW, 16 + pids.length * rh);
    text('DAMAGE', px0 + PW / 2, py0 + 7.5, '#ffe9a8', 7);
    pids.forEach((q, i) => {
      const y = py0 + 14 + i * rh, H = (V.hp && V.hp[q]) || [0, 1, 1], down = H[2], d = (V.dmg && V.dmg[q]) || 0;
      const rt = down ? 'DOWN' : `${kd(d)} · ${Math.round(d / tot * 100)}%`, pearl = V.rg && V.rg[q] && typeof pearlName === 'function';
      orPingMark(px0 + 5, y + 0.5, V.pg && V.pg[q]);
      const nm = orFitName(V.names[q], PW - 21 - textW(rt, 7) - 5 - (pearl ? 11 : 0));   // (a long name is cut with … so it never runs into the numbers)
      if (pearl) pearlName(nm, px0 + 16, y + 4, 7, V.rg[q], 'left');   // (a regressed hero's pearl name, pearl.js)
      else text(nm, px0 + 16, y + 4, q === V.me ? '#ffe9a8' : '#ffffff', 7, 'left');
      text(rt, px0 + PW - 5, y + 4, down ? '#ff9a8a' : '#ffd23f', 7, 'right');
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(px0 + 5, y + 8.5, PW - 10, 2);
      ctx.fillStyle = down ? '#7a3a3a' : '#7be38a'; ctx.fillRect(px0 + 5, y + 8.5, Math.round((PW - 10) * Math.max(0, H[0] / Math.max(1, H[1]))), 2);
    });
    if (V.again) popupButton({ ...OR_BTN.again, label: 'FIGHT AGAIN  [G]', primary: true, col: '#ffd23f' }, now);
    const me = V.hp && V.hp[V.me]; if (me && me[2] && V.ph === 'fight') text('You are down · a friend can hold Enter beside you', VW / 2, 120, '#ff9a8a', 9);
  }
  orNetBanner(game, V.ph === 'wait' ? 90 : 42);
  if (game.net.role === 'host') popupButton({ ...orLeaveBtn(game), label: 'LEAVE' }, now);
  else text(orArena(game) ? 'Esc: leave the raid' : 'Esc: leave the room', 50, VH - 21, '#c9c1a8', 7);
}
{
  const hb = netHostHud; netHostHud = (game, w, now) => orIn(game) ? orHud(game, w, now) : hb(game, w, now);
  const gb = netGuestHud; netGuestHud = (game, w, now) => orIn(game) ? orHud(game, w, now) : gb(game, w, now);
}
// (the room is a rift to the game, so no rift clock: its own HUD is above)
// (the day clock and its event banner sit where the room's own panel goes: the room is outside the day's time)
{ const base = drawClock; drawClock = (...a) => (orIn(window.GAME) ? undefined : base(...a)); }
{ const base = drawRiftOverlay; drawRiftOverlay = (w, now) => (w.rift && w.rift.oraid ? undefined : base(w, now)); }
MAIN_MENU_UPDATE.orfind = (g, m, d) => updateOrFind(g, m, d);
MAIN_MENU_DRAW.orfind = (g, m, n) => drawOrFind(g, m, n);
// ---- THE HUB: ONLINE CO-OP is now ONLINE RAID (the user: "Remove it completely")
{
  const o = HUB_OPTS.find(x => x.id === 'online'); if (o) Object.assign(o, { title: 'ONLINE RAID', sub: 'Four hunters race one boss · strangers drop in to fill your room', icon: '⚔', col: OR_BOSS.col });
  const base = hubChoose;
  hubChoose = (game, id) => { if (id === 'online') { game.openMenu(orFindMenu()); return; } return base(game, id); };
}
// (the room has its own panels where the day's event line and the co-op party quests would go: neither runs in a raid room)
{ const base = gevHud; gevHud = (game, now) => (orIn(game) ? undefined : base(game, now)); }
{ const base = drawNetPq; drawNetPq = (game, w, now) => (orIn(game) ? undefined : base(game, w, now)); }
// (2026-12-23, the user: "remove the raid name box from the left and also no need to show quest in this room so remove the quest from
// the right along with the holy goddess wording pill": no quest lines anywhere in the raid; the waiting pill, waitchip.js, is drawn
// with them. The THIS RAID box is gone from orHud)
{ const base = drawQuestTracker; drawQuestTracker = (game, now) => (orIn(game) ? undefined : base(game, now)); }
{ const base = drawStoryTracker; drawStoryTracker = (game, w, now, ...a) => (orIn(game) ? undefined : base(game, w, now, ...a)); }
// (the boss's health is on the raid's own bar, with the clock: not twice)
{ const base = drawBossBar; drawBossBar = (game, w, now) => (orIn(game) ? undefined : base(game, w, now)); }

// ---- WHEN THE HOST GOES (net stability): the next hunter in line takes the room over under the same code (the server's
// /net/raidtake), the others rejoin it as the same players, and a fight in progress carries on where it was
// (a friend) the room gone, or the host silent for ORAID.take: the hand-off starts
{
  const base = netGuestRoomGone;
  netGuestRoomGone = (game, N, code) => { if (game.oraidGuest && code !== 410) { orHandOff(game, N); return; } return base(game, N, code); };
}
// (2026-12-23, ONLINE_STABILITY_LIST.md items 6, 9 and 20; BUILD IT: first batch)
// WHOSE SIGNAL IS IT? The server answers every second or so (netlink.js netPing), so a hunter hearing nothing from anyone has lost
// their own signal: the screen says RECONNECTING with the time their place is kept, and nobody takes a room over. Only with the
// server answering and the host silent is it the host: then the room passes on, after 6 s, or 25 s for one who only stepped away.
const orLineOk = () => performance.now() - NETR.okAt < ORAID.line;
function orHandOff(game, N) {
  if (N.orHand || N.lost) return;
  N.orHand = { at: performance.now(), findT: 0, busy: false, tried: 0 }; netNote('host gone');
  game.toast(N.snap && N.snap.bh ? 'A faster game leads the raid from here · a moment' : 'The host is gone · the room passes to the next hunter', OR_BOSS.col);
}
// when the host was last known to be there: their last picture, or the moment this hunter's own signal came back
// (giveAt: a host who put the game away in a fight has handed the room on: nethand.js)
const orHostHeard = N => N.giveAt || Math.max(N.orAt || N.orJoinAt || 0, N.orLineAt || 0);
const orTakeAfter = N => (N.giveAt ? ORAID.takeGive : !N.orAt ? ORAID.hear : N.snap && N.snap.brb ? ORAID.takeBrb : ORAID.take);
function orGuestWatch(game, dt) {
  const N = game.net; if (!N || N.role !== 'guest' || !game.oraidGuest || N.lost) return;
  const now = performance.now();
  // (joined, and never a word from its host: this hunter takes the room over, or after a while looks for another: orAnew)
  if (!N.orJoinAt) N.orJoinAt = now;
  // (nothing heard for a second: the server is asked, so a quiet host and a lost signal are told apart, on an older server too)
  if (now - NETR.okAt > 1000 && now - (N.orAskAt || 0) > 1000) { N.orAskAt = now; netApi('ping').catch(() => {}); }
  const ok = orLineOk(); if (!ok) N.orOff = N.orOff || now; else if (N.orOff) { N.orOff = 0; N.orLineAt = now; N.orJoinAt = Math.max(N.orJoinAt, now - 1000); }
  if (N.orAt && !N.orHeard) { N.orHeard = true; try { sessionStorage.removeItem('zch_or_try'); } catch (e) {} }
  if (!ok || N.rejoining || NETR.outage) return;
  if (!N.orAt && now - N.orJoinAt > ORAID.hear * 4) { N.orJoinAt = now; if (orAnew(game)) return; }
  if (!N.orHand) { if (now - orHostHeard(N) > orTakeAfter(N)) orHandOff(game, N); return; }
  const H = N.orHand;
  if (N.orAt > H.at && !N.giveAt) { N.orHand = null; netNote('host back'); return; }   // (the host's pictures come again: theirs or the new host's)
  if (H.busy || (H.findT -= dt) > 0) return;
  // (is the room there, and whose is it? A new host's: back in as the same player, once, and their game is given time to start.
  // Nobody's: the next in line takes it, each hunter's turn ORAID.turn after the one before, so one who is gone too is passed over)
  H.findT = 1500; H.busy = true;
  netApi(`raidfind?want=${N.room}&q=1&pv=${NET_PROTO.v}&pmin=${NET_PROTO.min}`).then(r => {
    if (!r.back) throw 404;   // (another room's: their own has no host. An older server answers so)
    H.busy = false; if (game.net !== N || N.orHand !== H) return;
    H.free = 0; if (r.loading) H.wait = true;
    // (taken, and this hunter had asked for it: perhaps the yes got lost, so asked once more; a no means it is somebody else's)
    if (r.loading && H.tk && H.own !== r.gen) { H.own = r.gen; orTake(game, N, H); return; }
    if (!r.gen || r.gen !== N.gen) { if (!N.rejoining) { N.rejoining = true; N.holdAt = 0; netRejoin(game, N); } }
  }).catch(e => {
    H.busy = false; if (game.net !== N || N.orHand !== H || e !== 404) return;
    H.wait = false; const t = performance.now(); H.free = H.free || t;
    const order = N.orHeir || [], i = order.indexOf(N.gid);
    if (t - H.free >= (i < 0 ? order.length : i) * ORAID.turn) orTake(game, N, H);
  });
}
// (the host) another hunter runs this room now, as this game was silent too long (a call, another app, a lost signal): what was won
// here is saved, and the hunter goes back into the same fight as a friend. The two games used to fight over the room.
function orTaken(game, N) {
  const S = orState(game.profile), room = N.room; N.orLeaving = true; game.save();
  game.toast(N.bestTo ? 'A faster game leads the raid now · going back in' : 'You were away · another hunter leads the raid now · going back in', OR_BOSS.col);
  let left = 8;
  const go = () => {
    if (game.net !== N) return;
    netApi(`raidfind?want=${room}&pv=${NET_PROTO.v}&pmin=${NET_PROTO.min}`).then(r => {
      if (game.net !== N) return;
      S.last = { room, at: Date.now() }; S.own = orOwnList(S).filter(o => o.room !== room); game.save();
      location.href = zchHref(`index.html?join=${room}&seed=${r.seed}&raid=1`);
    }).catch(e => { if (game.net !== N) return; if (e !== 404 && --left > 0) { setTimeout(go, 1500); return; } netRoomLost(game); });
  };
  go();
}
// (the host) the room is gone for good: home, and a new search, instead of a raid room with nobody in it
{
  const base = netRoomLost;
  netRoomLost = game => {
    if (!orHost(game)) return base(game);
    netNote('room lost'); orCloseRoom(game); game.goHub(); game.toast('The raid room closed · looking for another', OR_BOSS.col); game.openMenu(orFindMenu());
  };
}
// WHAT THE CONNECTION IS DOING, in words, once it has been quiet for a moment (orHud): [the line, seconds left or null, colour]
function orNetLine(game) {
  const N = game.net, now = performance.now(); if (!N) return null;
  const s = (from, all) => Math.max(0, Math.ceil((all - (now - from)) / 1000));
  if (N.taken) return ['Going back into the raid…', null, '#ffd27a'];
  if (NETR.outage) return ['The game server is restarting · waiting for it', s(NETR.outageAt, NETR.hold), '#ffb07a'];
  if (!orLineOk()) {
    const from = NETR.okAt; if (N.role === 'host' && !Object.keys(N.guests).length) return ['Reconnecting…', null, '#ffb07a'];
    return N.role === 'host' ? ['Reconnecting · you lead the raid for', s(from, ORAID.take), '#ffb07a'] : ['Reconnecting · your place is kept for', s(from, NETR.drop), '#ffb07a'];
  }
  if (N.role !== 'guest' || !N.orAt) return null;
  if (N.rejoining) return ['Going back into the room…', null, '#ffd27a'];
  if (N.orHand) return [N.orHand.wait ? 'The next hunter takes over · the raid goes on in a moment' : 'The room passes to the next hunter', null, '#ffd27a'];
  if (N.snap && N.snap.bh) return ['A faster game leads the raid from here · a moment', null, '#ffd27a'];
  if (now - orHostHeard(N) < ORAID.quiet) return null;
  const left = s(orHostHeard(N), orTakeAfter(N));
  return N.snap && N.snap.brb ? ['The host stepped away · waiting', left, '#ffd27a'] : ['The host has a bad signal · waiting', left, '#ffd27a'];
}
function orNetBanner(game, y) {
  const L = orNetLine(game); if (!L) return;
  const s = L[1] == null ? L[0] : `${L[0]} ${L[1]} s`, wv = textW(s, 8) + 20;
  // (a long one moves left, clear of the hunters' list on the right)
  const x = Math.min(VW / 2 - wv / 2, VW - 144 - wv); orPanel(x, y, wv, 18, L[2]); text(s, x + wv / 2, y + 9.3, L[2], 8);
}
// A PING MARK beside each hunter's name: three pixel bars, green, amber or red, a red cross for one not heard from. Each hunter's own
// trip to the game server and back
const OR_PING = { ok: 130, mid: 260 };
const orMyPings = N => { const p = Object.assign({}, N.or.pg), now = performance.now(); p[N.gid] = orLineOk() ? Math.round(N.rtt || 0) : -1; if (now - (N.orAt || now) > ORAID.quiet) p.h = -1; return p; };
function orPingMark(x, y, ms) {
  if (!ms) return;
  x = Math.round(x); y = Math.round(y);
  if (ms < 0) { ctx.fillStyle = '#ff6a5a'; for (let i = 0; i < 5; i++) { ctx.fillRect(x + 1 + i, y + 1 + i, 1, 1); ctx.fillRect(x + 5 - i, y + 1 + i, 1, 1); } return; }
  const n = ms <= OR_PING.ok ? 3 : ms <= OR_PING.mid ? 2 : 1, col = n === 3 ? '#7be38a' : n === 2 ? '#ffd23f' : '#ff6a5a';
  for (let i = 0; i < 3; i++) { ctx.fillStyle = i < n ? col : 'rgba(200,190,170,0.35)'; ctx.fillRect(x + i * 3, y + 4 - i * 2, 2, 2 + i * 2); }
}
// start the search again from the hub, after a reload (?raidgo=1). At most three times in a row, then the title says why
function orAnew(game) {
  let n = 0; try { n = +sessionStorage.getItem('zch_or_try') || 0; if (n >= 3) { sessionStorage.removeItem('zch_or_try'); return false; } sessionStorage.setItem('zch_or_try', String(n + 1)); } catch (e) { return false; }
  const N = game.net; if (N && N.role === 'guest') { N.lost = 1; netApi(`leave?who=guest&gid=${N.gid}&room=${N.room}`, {}).catch(() => {}); }
  location.replace(zchHref('index.html?raidgo=1')); return true;
}
// (net.js: the join was refused: the room closed or filled up on the way in. A game of another version is told so, as before)
const orJoinFailed = (game, e) => netParams().get('raid') === '1' && e !== 426 && orAnew(game);
function orAnewBoot(game) {
  if (netParams().get('raidgo') !== '1' || game.orAnewed) return false;
  if (window.zchAllRun && !window.zchAllRunDone) { if (!window.zchAllRunHook) window.zchAllRunHook = window.zchAllRun.then(() => { window.zchAllRunDone = true; }); return true; }
  if (!game.world || game.scene !== 'title') return true;
  game.orAnewed = true; try { history.replaceState(null, '', zchHref('index.html')); } catch (e) {}
  const pr = game.saved || loadGame(); if (!pr) return false;
  game.profile = pr; game.closeMenu(); game.goHub(); game.openMenu(orFindMenu()); return true;
}
// (tk: asked again with the same mark when the answer got lost on the way, the server says yes again: before, the room then stood
// 30 s with nobody loading it)
function orTake(game, N, H) {
  H.busy = true; H.tried = performance.now(); H.tk = H.tk || netRnd();
  const mine = netMine(game);
  netApi(`raidtake?room=${N.room}&tk=${H.tk}`, { seed: WORLD_SEED, profile: mine }).then(r => {
    if (game.net !== N) return;
    netNote('taking the room over');
    // (what the new host's game carries on from: the boss's health and the clock as this screen last saw them)
    const V = N.or || {}, rs = { ph: V.ph, rl: V.rl || 1, frac: V.bh ? V.bh[0] / Math.max(1, V.bh[1]) : 1, t: V.t || 0, names: Object.entries(V.names || {}).filter(e => e[0] !== 'h').map(e => e[1]), dmg: {}, hk: r.hk };
    for (const [k, nm] of Object.entries(V.names || {})) rs.dmg[nm] = (V.dmg && V.dmg[k]) || 0;
    if (typeof nhBeforeTake === 'function') nhBeforeTake(game, N, rs);   // (the whole fight, and this hunter's own rewards: nethand.js)
    try { sessionStorage.setItem('zch_oraid_resume', JSON.stringify(rs)); } catch (e) {}
    saveGame(netMine(game)); N.lost = 1;
    location.href = zchHref(`index.html?oraidown=${r.room}&seed=${WORLD_SEED}`);
  }).catch(e => {
    netNote('take-over not answered', String(e && e.message || e));
    if (e !== 409 && e !== 503 && (H.again = (H.again || 0) + 1) <= 4) { setTimeout(() => { if (game.net === N && N.orHand === H) orTake(game, N, H); else H.busy = false; }, 400); return; }
    H.busy = false; H.free = 0;   // (someone was quicker, or the host is back: looked at again in a moment)
  });
}
{
  const base = netGuestFrame;
  netGuestFrame = (game, dt) => { try { orGuestWatch(game, dt); } catch (e) { console.warn('raid hand-off', e); } return base(game, dt); };
}
// (2026-12-23: while that game is still loading it already tells the server it is there, every 2 s, so a slow phone is not passed over
// and one that failed is missed within seconds)
if (new URLSearchParams(location.search).get('oraidown')) {
  const room = new URLSearchParams(location.search).get('oraidown'); let left = 45;
  try { const rs = JSON.parse(sessionStorage.getItem('zch_oraid_resume') || 'null'); if (rs && rs.hk) NET_KEYS[room] = rs.hk; } catch (e) {}
  const iv = setInterval(() => { if (!NET_KEYS[room] || (window.GAME && GAME.net) || --left < 0) { clearInterval(iv); return; } netApi('hello?room=' + room).catch(() => {}); }, 2000);
}
// (the new host) the reload with ?oraidown=CODE: the hunter's own save, the room by its code, the raid room, the fight to carry on
function orTakeBoot(game) {
  const room = netParams().get('oraidown'); if (!room || game.orTook) return false;
  if (window.zchAllRun && !window.zchAllRunDone) { if (!window.zchAllRunHook) window.zchAllRunHook = window.zchAllRun.then(() => { window.zchAllRunDone = true; }); return true; }
  if (!game.world || game.scene !== 'title') return true;
  game.orTook = true;
  try { history.replaceState(null, '', zchHref('index.html')); } catch (e) {}   // (a reload later is an ordinary start)
  let rs = null; try { rs = JSON.parse(sessionStorage.getItem('zch_oraid_resume') || 'null'); sessionStorage.removeItem('zch_oraid_resume'); } catch (e) {}
  const pr = game.saved || loadGame() || newProfile(0); game.profile = JSON.parse(JSON.stringify(pr));
  netDataPaths(); if (rs && rs.hk) NET_KEYS[room] = rs.hk;
  game.net = { role: 'host', room, guests: {}, sendT: 0, pollT: 0, helloT: 0, busy: false, hbusy: false, oraid: true };
  addEventListener('pagehide', () => { const N = game.net; if (N && N.room) navigator.sendBeacon(srvUrl('net/' + netKeyed('leave?room=' + N.room))); });
  game.closeMenu(); game.goTown('home'); orEnterRoom(game, rs && rs.ph ? rs : null);
  return true;
}
{
  const base = MAIN_MENU_UPDATE.title;
  MAIN_MENU_UPDATE.title = (g, m, d) => { if (orTakeBoot(g) || orAnewBoot(g)) return; return base(g, m, d); };
}
// ---- THE ASHEN BEHEMOTH'S LOOK (the user picked B on 2026-12-22, _mockups/raid_update/ru_boss_pick.jpg): the Inferno Behemoth
// (001, its third palette) in ash grey and bone, its fire turned cold teal, its eyes ember red, holding the Colossus' (026) great
// spear behind it. Every pixel is the game's own art, recoloured to stepped ramps (no smooth shades); the sheet is built here
// once the two sprites have loaded, the recipe of _mockups/raid_update/boss_mock.js. The boss carries it as its own bank (a.bank,
// world.js), so it moves with the Behemoth's own animations.
const OR_ASH = { bank: null, pad: 16, spearAt: [-6, -14],
  ramps: { main: ['#1c1a1e', '#34303a', '#55505c', '#7d7684', '#aaa2b0', '#d8d0dc'], fire: ['#0a4a4a', '#18a0a0', '#5ae8d8', '#d8fff8'], eye: ['#2a0a0a', '#8a1a1a', '#ff5a3a', '#ffd0a0'], st: ['#1a2a30', '#3a5a64', '#6a9aa4', '#b8e8f0', '#ffffff'] } };
function orAshRecol(data, pick) {
  const R = {}; for (const k in OR_ASH.ramps) R[k] = OR_ASH.ramps[k].map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  const p = data.data;
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] < 10) continue;
    const r = p[i], g = p[i + 1], b = p[i + 2], L = (0.3 * r + 0.59 * g + 0.11 * b) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; const s = mx ? d / mx : 0;
    const k = pick(h, s, L); if (!k) continue;
    const ramp = R[k], j = Math.max(0, Math.min(ramp.length - 1, Math.floor(L * ramp.length * 1.08)));
    p[i] = ramp[j][0]; p[i + 1] = ramp[j][1]; p[i + 2] = ramp[j][2];
  }
  return data;
}
// (2026-12-23, lag report XPGGX4: a fight's first seconds were its slowest. The sheet used to be made in one go in the frame the boss
// stood up, each of its frames read back from the graphics card. Now it is made a few frames at a time in the waiting room (orWarm),
// on canvases kept in plain memory, so nothing is read back; orAshBank finishes whatever is left if the boss comes sooner)
function orAshStep(n) {   // -> null: the sprites aren't loaded yet · false: more to do · true: done
  if (OR_ASH.bank) return true;
  const B = D.monsters[OR_BOSS.sp], C = D.monsters['026']; if (!B || !C) return null;
  const im = img(B.imgs[Math.min(2, B.imgs.length - 1)]), ic = img(C.imgs[0]);
  if (!im || !ic || !im.complete || !ic.complete || !im.naturalWidth || !ic.naturalWidth) return null;
  const P = OR_ASH.pad, soft = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  let J = OR_ASH.job;
  if (!J) {
    // the spear: the left strip of the Colossus' standing frame (facing down)
    const cs = (C.anims.idle || Object.values(C.anims)[0])[2] || (C.anims.idle || Object.values(C.anims)[0])[0], cr = C.frames[cs[0][0]];
    const [sp, sg] = soft(9, cr[3]);
    sg.drawImage(ic, cr[0], cr[1], 9, cr[3], 0, 0, 9, cr[3]); sg.putImageData(orAshRecol(sg.getImageData(0, 0, 9, cr[3]), (h, s, L) => (L < 0.1 ? null : 'st')), 0, 0);
    // every Behemoth frame, recoloured, with the spear behind it, laid out on one sheet
    const cells = B.frames.map(f => [f[2] + P * 2, f[3] + P * 2]), W = 1024;
    let x = 0, y = 0, rowH = 0; const at = cells.map(([w, h]) => { if (x + w > W) { x = 0; y += rowH; rowH = 0; } const a = [x, y]; x += w; rowH = Math.max(rowH, h); return a; });
    const [sheet, g] = soft(W, y + rowH); g.imageSmoothingEnabled = false;
    J = OR_ASH.job = { sp, at, sheet, g, i: 0 };
  }
  for (const end = Math.min(B.frames.length, J.i + n); J.i < end; J.i++) {
    const f = B.frames[J.i], [cx, cy] = J.at[J.i], [fc, fg] = soft(f[2], f[3]);
    fg.drawImage(im, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]);
    fg.putImageData(orAshRecol(fg.getImageData(0, 0, f[2], f[3]), (h, s, L) => (L < 0.1 ? null : s > 0.45 && h < 55 && L > 0.45 ? 'fire' : s > 0.4 && (h < 20 || h > 330) ? 'eye' : 'main')), 0, 0);
    J.g.drawImage(J.sp, cx + P + OR_ASH.spearAt[0], cy + P + OR_ASH.spearAt[1]); J.g.drawImage(fc, cx + P, cy + P);
  }
  if (J.i < B.frames.length) return false;
  // (the finished sheet on an ordinary canvas, which the graphics card keeps)
  const out = document.createElement('canvas'); out.width = J.sheet.width; out.height = J.sheet.height; out.getContext('2d').drawImage(J.sheet, 0, 0);
  const frames = B.frames.map((f, i) => [J.at[i][0], J.at[i][1], f[2] + P * 2, f[3] + P * 2, f[4] - P, f[5] - P]);
  OR_ASH.bank = { canvas: out, frames, anims: B.anims, h: B.h }; OR_ASH.job = null;
  return true;
}
function orAshBank() { return orAshStep(1e9) ? OR_ASH.bank : null; }
// THE FIGHT MADE READY IN THE WAITING ROOM (both screens), one small job per idle moment (perfmemo.js PWARM): the arena's picture, the
// boss's sheet, the minions, the spell sheets and the monsters of every hunter's cards, so none is decoded in the middle of a blow
function orWarm(game) {
  if (typeof pwarmAdd !== 'function') return;
  pwarmAdd('or:arena', () => {
    const im = img(OR_LOOK.arena); if (!im || !im.complete || !im.naturalWidth) return false;
    if (!OR_LOOK.cv.arena) { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); OR_LOOK.cv.arena = c; }
    pwarmGpu(OR_LOOK.cv.arena); return true;
  });
  pwarmAdd('or:ash', () => { const r = orAshStep(4); if (r === null) return false; if (!r) return 'step'; pwarmGpu(OR_ASH.bank.canvas); return true; });
  pwarmImg(D.spellFx); pwarmImg(D.spellcraft);
  const mon = sp => { const M = D.monsters[sp]; if (M && M.imgs) M.imgs.forEach(pwarmImg); }; mon('r032'); mon('026');
  const N = game.net || {}, prs = [game.profile].concat(Object.values(N.guests || {}).map(G => G.prof), N.hostP || []);
  for (const pr of prs) if (pr && Array.isArray(pr.cards)) for (const u of (pr.deck || [])) { const c = pr.cards.find(k => k && k.uid === u); if (c && typeof c.sp === 'string') mon(c.sp); }
}
// (both screens) the boss in the raid wears it: the host's actor, and each friend's copy from the snapshots
function orAshDress(w) {
  if (!w || !w.rift || !w.rift.oraid) return;
  for (const a of w.actors) if (a.kind === 'monster' && !a.bank && a.sp === OR_BOSS.sp && (a.oraidBoss || a.boss || a.label === OR_BOSS.name)) { const b = orAshBank(); if (b) { a.bank = b; a.pal = 0; } }
}
{
  const base = drawNetRevive;
  drawNetRevive = (game, w, now) => { try { orAshDress(w); } catch (e) {} return base(game, w, now); };
}
// (host) a menu open in the raid room (the bag, the Raid Trader) doesn't stop the room: main.js steps the world only with no menu
// up, so the room is stepped here with the host's keys held back (the menu has had them), and the friends never freeze
{
  const base = netHostTick;
  netHostTick = (game, w, dt) => {
    if (game.menu && orIn(game) && w === game.world && game.scene === 'world') {
      const K = [...keys], Pz = [...pressed], mc = mouse.click; keys.clear(); pressed.clear(); mouse.click = false;
      try { updateWorldScene(dt); } catch (e) { console.warn('raid room under a menu', e); }
      finally { for (const k of K) keys.add(k); for (const k of Pz) pressed.add(k); mouse.click = mc; }
    }
    return base(game, w, dt);
  };
}
