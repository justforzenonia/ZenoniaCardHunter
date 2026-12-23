'use strict';
// THE RAID CARRIES ON, AND EVERY REWARD COMES ONCE (2026-12-23, ONLINE_STABILITY_LIST.md items 77, 97, 102, with 11; the user: "build
// second batch").
//   THE WHOLE FIGHT (77, 11)   twice a second the host's pictures carry the fight as it stands (S.ofs): the boss's place, health,
//                    shield, scream marks and rage, its minions, every hunter's health, mana, cooldowns and debuffs, the damage board,
//                    and rewards still on their way. Whoever takes the room over goes on from exactly there.
//   HANDED OVER      a host who puts the game away in a fight hands the room on: their phone says so to the friends and to the server
//                    (raidgive), and after NHAND.give ms (a glance at a message is no hand-over) the next hunter takes it. The host
//                    comes back as a friend (onlineraid.js orTaken). LEAVE and closing the game hand it over at once, as before.
//                    In the waiting room, with no fight to save, a host who steps away is waited for as before.
//   REJOIN (97)      for NHAND.back ms after a crash the hub has a REJOIN YOUR RAID button, while that raid is still there.
//   REWARDS (102)    each has its own number (u), kept in the hero's save beside what it gave (pr.rwGot): the same one again gives
//                    nothing. The raid's own pay goes by the fight's number, and a hunter who saw the win but whose host was gone
//                    before the pay came is paid by their own game.
const NHAND = { every: 500, give: 3000, back: 180000, mark: 5000, look: 8000, keep: 120, owed: 60, late: 3000, key: 'zch_raid_live' };
ORAID.takeGive = NHAND.give;

// ---- REWARDS (102)
const nhGot = pr => (Array.isArray(pr.rwGot) ? pr.rwGot : (pr.rwGot = []));
function nhMark(pr, u) { const L = nhGot(pr); if (L.includes(u)) return false; L.push(u); if (L.length > NHAND.keep) L.splice(0, L.length - NHAND.keep); return true; }
// (the raid's own pay carries the fight's number, v.fid, and is told apart by that: orPaid below)
const nhStamp = L => { for (const e of L || []) if (!e.u && !(e.v && e.v.fid)) e.u = netRnd() + netRnd().slice(0, 2); };
{
  const base = netRewards;
  netRewards = (game, w, list) => {
    const N = game.net, pr = game.profile;
    const L = (list || []).map(e => (e.n > N.ack && e.u && !nhMark(pr, e.u) ? { n: e.n, k: 'got' } : e));
    return base(game, w, L);
  };
}
{
  const base = orPaid;
  orPaid = function (game, v) { if (v && v.fid && !nhMark(game.profile, 'w' + v.fid)) return; return base.apply(this, arguments); };
}
// (a friend) the win was on this screen and no pay came with it
function nhOwnPay(game, N, now) {
  const O = N.orWin; if (!O || (!now && performance.now() - O.at < NHAND.late)) return; N.orWin = null;
  if (!nhGot(game.profile).includes('w' + O.v.fid)) { netNote('paid itself'); orPaid(game, O.v); }
}

// ---- THE WHOLE FIGHT, in the host's pictures
const nhR = v => Math.round(v * 1000) / 1000;
// (only what is plain numbers: a status may point at who left it)
function nhStatus(st) {
  const o = {}; for (const k in st || {}) { const v = st[k]; if (typeof v === 'number') { if (v > 0) o[k] = Math.round(v); } else if (v && typeof v === 'object' && v.t > 0) { const q = {}; for (const j in v) if (typeof v[j] === 'number' || typeof v[j] === 'boolean') q[j] = typeof v[j] === 'number' ? nhR(v[j]) : v[j]; o[k] = q; } }
  return o;
}
function nhFight(game, w) {
  const R = w.oraid, m = w.orBoss, N = game.net, now = performance.now(), F = { fid: R.fid, ph: R.ph, t: Math.round(R.ph === 'fight' ? now - R.t0 : R.won || 0), rage: R.rage ? 1 : 0, addT: Math.round(R.addT || 0), h: {}, ow: {} };
  if (R.ph === 'fight' && m && !m.dead) {
    const H = m.orSh; F.b = { x: Math.round(m.x), y: Math.round(m.y), d: m.dir, hp: nhR(m.hp / m.maxHp), sh: H ? [nhR((m.shield || 0) / H.max), Math.round(H.grow), H.up ? 1 : 0] : null, owe: m.orOwe || 0, scr: m.orScr || 0, wait: Math.round(m.scrWait || 0), st: nhStatus(m.status) };
    F.a = w.actors.filter(a => a.raidAdd && !a.dead && !a.remove && a.hp > 0).map(a => [Math.round(a.x), Math.round(a.y), nhR(a.hp / a.maxHp)]);
  }
  for (const h of orHeroes(game, w)) {
    const a = h.a; F.h[h.pid] = { nm: h.name, dmg: Math.round((R.dmg && R.dmg[h.pid]) || 0), hp: a.dead ? 0 : nhR(a.hp / Math.max(1, a.maxHp)), mp: nhR((a.mp || 0) / Math.max(1, a.maxMp || 1)), x: Math.round(a.x), y: Math.round(a.y), cds: (a.cds || []).map(c => Math.round(c || 0)), lc: Math.round(a.layerCd || 0), fu: a.fusionUsed ? 1 : 0, hush: Math.round(a.hushT || 0), st: nhStatus(a.status) };
  }
  // (one who is out for a moment keeps their place on the board)
  for (const pid in R.dmg || {}) if (!F.h[pid] && R.dmg[pid] > 0) F.h[pid] = { nm: (R.names || {})[pid] || '', dmg: Math.round(R.dmg[pid]) };
  for (const G of netGuestList(game)) if (G.rw.length) F.ow[G.gid] = G.rw.slice(-NHAND.owed);
  for (const gid in N.mem || {}) if (N.mem[gid].rw && N.mem[gid].rw.length) F.ow[gid] = N.mem[gid].rw.slice(-NHAND.owed);
  return F;
}
const nhGiving = game => { const N = game.net, w = game.world; return !!(N && N.role === 'host' && N.oraid && w && w.oraid && w.oraid.ph === 'fight' && Object.keys(N.guests).length); };
{
  const base = netSnapshot;
  netSnapshot = (game, w) => {
    const N = game.net; netTry('numbers', () => { for (const G of netGuestList(game)) nhStamp(G.rw); });
    const S = base(game, w);
    netTry('the fight', () => {
      const R = w && w.oraid; if (!S || S.away || !N.oraid || !R) return;
      if (S.or && R.fid) S.or.fid = R.fid;
      const now = performance.now(), give = !!(N.brb && nhGiving(game)); if (give) S.give = 1;
      if (R.ph === 'wait' || !Object.keys(N.guests).length || (!give && now - (R.fsAt || 0) < NHAND.every)) return;
      R.fsAt = now; S.ofs = nhFight(game, w);
    });
    return S;
  };
}
{
  const base = netGuestSnap;
  netGuestSnap = (game, N, s) => {
    const r = base(game, N, s); if (!r || !s) return r;
    if (s.ofs) N.ofs = s.ofs;
    if (s.give) N.giveAt = N.giveAt || performance.now(); else if (!s.away) N.giveAt = 0;
    netTry('the win', () => {
      const V = s.or; if (!V) return;
      if (V.ph === 'won' && V.fid && N.orWinFid !== V.fid && V.names && V.names[N.gid]) { N.orWinFid = V.fid; N.orWin = { at: performance.now(), v: { ms: V.won, n: Object.keys(V.names).length, dmg: Math.round((V.dmg && V.dmg[N.gid]) || 0), x: ORAID.hpX, fid: V.fid } }; }
      nhOwnPay(game, N);
    });
    return r;
  };
}

// ---- THE NEXT HUNTER goes on from it
// before this hunter's game starts again as the host: what was still on its way to them is theirs now (onlineraid.js orTake)
function nhBeforeTake(game, N, rs) {
  netTry('own rewards', () => {
    const L = N.ofs && N.ofs.ow && N.ofs.ow[N.gid]; if (L && L.length) { const ack = N.ack; netRewards(game, game.world, L); N.ack = Math.max(ack, N.ack); }
    nhOwnPay(game, N, true);
  });
  if (!N.ofs) return;
  rs.me = N.gid; rs.fs = Object.assign({}, N.ofs, { ow: Object.assign({}, N.ofs.ow) }); delete rs.fs.ow[N.gid];
  // (the clock stood still while nobody led the fight)
  if (rs.ph === 'fight' && N.ofs.ph === 'fight') { rs.t = N.or && N.or.t ? N.or.t : N.ofs.t; if (rs.frac === 1 && N.ofs.b) rs.frac = N.ofs.b.hp; }
}
{
  const base = orEnterRoom;
  orEnterRoom = function (game, rs) {
    const r = base.apply(this, arguments), R = game.world && game.world.oraid;
    if (R && rs && rs.fs) R.carry = { fs: rs.fs, me: rs.me, h: rs.ph === 'fight' ? Object.assign({}, rs.fs.h) : {}, ow: rs.fs.ow || {} };
    return r;
  };
}
// each hunter as they were: by their player number, else by name (the old host has a new number now)
function nhMine(C, pid, name) {
  const L = C.h; if (!L) return null; let k = pid === 'h' ? C.me : pid; if (!(L[k] && L[k].nm === name)) k = Object.keys(L).find(q => L[q].nm === name && (q === 'h' || !/^g/.test(pid) || !L[pid]));
  const E = k && L[k]; if (!E) return null; delete L[k]; return E;
}
function nhHero(w, h, E, up) {
  const a = h.a, R = w.oraid; if (E.dmg && R.dmg) R.dmg[h.pid] = Math.max(R.dmg[h.pid] || 0, E.dmg);
  if (E.hp == null) return;
  a.mp = Math.round(a.maxMp * (E.mp || 0)); if (Array.isArray(E.cds) && a.cds) a.cds = a.cds.map((c, i) => Math.max(c || 0, E.cds[i] || 0));
  if (E.lc) { a.layerCd = Math.max(a.layerCd || 0, E.lc); a.layerCdMax = Math.max(a.layerCdMax || 0, a.layerCd); } if (E.fu) a.fusionUsed = true;
  a.status = Object.assign(a.status || {}, JSON.parse(JSON.stringify(E.st || {}))); if (E.hush > 0) a.hushT = E.hush;
  orPlace(w, h, E.x, E.y);
  const hp = up && !(E.hp > 0) ? 0.3 : E.hp;
  if (hp > 0) { a.hp = Math.max(1, Math.round(a.maxHp * hp)); a.invuln = Math.max(a.invuln || 0, NFEEL.safe); }
  else { Object.assign(a, { hp: 0, dead: true, state: 'dead', status: {}, hushT: 0 }); setAnim(a, 'die'); }
}
{
  const base = orStartFight;
  orStartFight = function (game, w, heroes, Z) {
    const r = base.apply(this, arguments), R = w.oraid, C = R.carry, F = C && C.fs;
    R.fid = (Z && F && F.fid) || netRnd() + netRnd();
    if (!Z || !F || !F.b) { R.carry = null; return r; }
    netTry('carry on', () => {
      const m = w.orBoss, b = F.b, q = findOpen(w, b.x, b.y);
      m.x = q.x; m.y = q.y; if (b.d != null) m.dir = b.d; m.hp = Math.max(1, Math.round(m.maxHp * clamp(b.hp, 0, 1)));
      m.orOwe = b.owe; m.orScr = b.scr; m.scrWait = Math.max(3000, b.wait || 0); m.status = Object.assign(m.status || {}, b.st);
      if (b.sh) { if (m.passives) delete m.passives.barrier; const max = Math.max(1, Math.round(m.maxHp * ORSH.size)); m.orSh = { max, grow: b.sh[1], up: !!b.sh[2] }; m.shield = Math.round(max * clamp(b.sh[0], 0, 1)); }
      if (F.rage) { R.rage = true; m.atk *= 2; m.kitHaste = RAID.haste * 1.5; }
      R.addT = Math.max(5000, F.addT || ORAID.adds);
      for (const [x, y, hp] of F.a || []) { const n = w.actors.length; const o = ORAID.nAdds; ORAID.nAdds = 1; try { orAdds(game, w, m, 0); } finally { ORAID.nAdds = o; } const a = w.actors[n]; if (a) { const s = findOpen(w, x, y); a.x = s.x; a.y = s.y; a.hp = Math.max(1, Math.round(a.maxHp * hp)); } }
      // (with nobody left standing, as the one who was has gone: everyone gets up again)
      const L = heroes.map(h => [h, nhMine(C, h.pid, h.name)]), up = !L.some(([, E]) => !E || E.hp == null || E.hp > 0);
      for (const [h, E] of L) if (E) nhHero(w, h, E, up);
    });
    return r;
  };
}
{
  const base = netGuestJoined;
  netGuestJoined = (game, gid, prof) => {
    const r = base(game, gid, prof);
    netTry('carried', () => {
      const w = game.world, R = w && w.oraid, C = R && R.carry, G = game.net && game.net.guests[gid]; if (!C || !G) return;
      const E0 = C.fs.h && C.fs.h[gid], ow = C.ow[gid];
      if (ow && E0 && E0.nm === netName(prof)) { delete C.ow[gid]; for (const e of ow) { G.rwSeq++; G.rw.push(Object.assign({}, e, { n: G.rwSeq })); } }
      // (in late, the fight already on: the old host coming back as a friend)
      if (R.ph !== 'fight') return; const E = nhMine(C, gid, netName(prof)), a = netGuestActor(w, gid); if (E && a) nhHero(w, { pid: gid, a, G, name: netName(prof) }, E, false);
    });
    return r;
  };
}
{ const base = orBackToRoom; orBackToRoom = function (game, w) { if (w.oraid && w.oraid.carry) w.oraid.carry.h = {}; return base.apply(this, arguments); }; }

// ---- THE HOST PUTS THE GAME AWAY: the server is told too, so it lets the next hunter have the room
document.addEventListener('visibilitychange', () => {
  const game = window.GAME, N = game && game.net; if (!N || N.role !== 'host' || N.taken) return;
  netTry('hand over', () => {
    if (document.hidden) { if (nhGiving(game)) { N.gave = true; navigator.sendBeacon(srvUrl('net/' + netKeyed('raidgive?room=' + N.room + '&on=1'))); } }
    else if (N.gave) { N.gave = false; netApi('raidgive?room=' + N.room + '&on=0', {}).catch(() => {}); }
  });
});

// ---- REJOIN YOUR RAID (97)
const NHB = { at: 0, busy: false, r: null };
const nhLive = () => { try { const M = JSON.parse(localStorage.getItem(NHAND.key) || 'null'); return M && Date.now() - M.at < NHAND.back && Date.now() >= M.at - 5000 ? M : null; } catch (e) { return null; } };
const nhForget = () => { NHB.r = null; try { localStorage.removeItem(NHAND.key); } catch (e) {} };
setInterval(() => { const g = window.GAME, N = g && g.net; if (!N || N.lost || N.taken || N.orLeaving || !orIn(g) || !(orHost(g) || g.oraidGuest)) return; try { localStorage.setItem(NHAND.key, JSON.stringify({ room: N.room, at: Date.now(), seed: WORLD_SEED })); } catch (e) {} }, NHAND.mark);
// (left on purpose: no button)
{ const base = orCloseRoom; orCloseRoom = function () { nhForget(); return base.apply(this, arguments); }; }
{ const base = orLeave; orLeave = function (game) { nhForget(); if (game.net) game.net.orLeaving = true; return base.apply(this, arguments); }; }
function nhLook(game, now) {
  const M = nhLive(); if (!M) { NHB.r = null; return; }
  if (NHB.busy || now - NHB.at < NHAND.look) return; NHB.busy = true; NHB.at = now;
  // (a hero who is new on this phone, or one with raids still locked, has no raid to go back to)
  netApi(`raidfind?want=${M.room}&q=1&pv=${NET_PROTO.v}&pmin=${NET_PROTO.min}`).then(r => { NHB.r = r && r.back && r.room === M.room ? r : null; }, () => { NHB.r = null; }).finally(() => { NHB.busy = false; });
}
function nhBox() {
  const M = nhLive(); if (!M || !NHB.r) return null; const s = Math.max(0, Math.ceil((NHAND.back - (Date.now() - M.at)) / 1000));
  const label = `REJOIN YOUR RAID${typeof TOUCH !== 'undefined' && TOUCH.on ? '' : ' (R)'} · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, w = Math.ceil(textW(label, 8)) + 22;
  return { x: 18, y: 14, w, h: 20, label };   // (over the hero card, left of the title: the seals have the right side)
}
function nhRejoin(game) {
  const r = NHB.r; if (!r || NHB.going) return; NHB.going = true; const S = orState(game.profile);
  S.last = { room: r.room, at: Date.now() }; S.own = orOwnList(S).filter(o => o.room !== r.room); game.save(); game.toast('Back to your raid…', OR_BOSS.col);
  setTimeout(() => { location.href = zchHref(`index.html?join=${r.room}&seed=${r.seed}&raid=1`); }, 300);
}
{
  const base = updateHub;
  updateHub = (game, m, dt) => {
    netTry('rejoin', () => { if (game.profile && !hubLocked(game.profile, 'online')) nhLook(game, performance.now()); else NHB.r = null; });
    const B = nhBox(); if (B && (hit('KeyR') || clicked(B.x - 2, B.y - 4, B.w + 4, B.h + 8))) { consume('KeyR'); mouse.click = false; nhRejoin(game); return; }
    return base(game, m, dt);
  };
  const dh = drawHub;
  drawHub = (game, m, now) => { dh(game, m, now); const B = nhBox(); if (B) { popupButton(B, now); ctx.strokeStyle = hexA(OR_BOSS.col, 0.55 + 0.35 * Math.sin(now / 600)); ctx.lineWidth = 1; rrect(ctx, B.x - 1.5, B.y - 1.5, B.w + 3, B.h + 3, 6); ctx.stroke(); } };
}
