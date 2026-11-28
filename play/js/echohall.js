'use strict';
// THE HALL OF ECHOES (2026-11-26, end game with Souls, step 3; the user: "Yes, step 3"). A row on the Raid Herald's board. Pay
// ECHO.cost Souls and the raid bosses you have beaten come back as ECHOES, pale and a little weaker (ECHO.hp of a raid's health),
// one after another in the raid arena: a short breather between them (ECHO.breath, healing ECHO.heal of your HP), your health
// carried over. Choose how many (2 to ECHO.max, no more than you have beaten) and any of the weekly challenge's TWISTS
// (weeklyraid.js WR.twists): each twist on raises every reward by ECHO.twistK. Every echo felled pays Souls and a Raid Mark at
// once; felling them all pays a bonus. Falling ends the run and keeps what it already paid (no card or gear drops: echoes leave
// only their pay). pr.echo = { n, tw: [ids], runs, best: { score, n, tw, ms } }, score = echoes felled x reward multiplier.
const ECHO = { col: '#9fe8ff', cost: 300, max: 8, hp: 0.6, breath: 3500, heal: 0.3, twistK: 0.25, souls: 150, bonus: 100, marks: 1, alpha: 0.82 };
const echoOf = pr => { const E = pr.echo = pr.echo || {}; E.n = E.n || 3; E.tw = E.tw || []; E.runs = E.runs || 0; return E; };
// GUARDIANS AND UMBRA AS ECHOES (2026-11-27, the user: "next"): besides the raid bosses, each zone's Guardian you have
// felled (pr.cleared[z]) and Umbra, your Shadow, once the story is won (storyState(pr).shadowWon), leave echoes too. Each
// echo is an entry shaped like a raid (name, col, sp, hp, atk, scale) with a kind: 'raid' (R: its raid), 'guardian' (zi: its
// zone, its own Guardian kit) or 'umbra' (your Shadow, shadowself.js, fighting as a hero does).
function echoGuardian(z) {
  const mobs = ZONES[z].mobs.filter(id => D.monsters[id]), sp = mobs.slice().sort((a, b) => SPECIES[b].hp - SPECIES[a].hp)[0];
  return { id: '_g' + z, kind: 'guardian', zi: z, name: `Guardian of ${ZONE_FIELD[z]}`, col: '#ffd24a', sp, scale: 1.8, hp: 40, atk: 0.08 };
}
const echoBeaten = pr => [
  ...RAIDS.filter(R => ((raidState(pr)[R.id] || {}).clears || 0) > 0).map(R => ({ ...R, kind: 'raid', R })),
  ...[0, 1, 2, 3].filter(z => (pr.cleared || {})[z] && ZONES[z]).map(echoGuardian),
  // (K2, 2026-11-27: the desert's Sun Warden, desertguard.js, once beaten)
  ...(typeof sdgEcho === 'function' ? sdgEcho(pr) : []),
  ...(typeof storyState === 'function' && typeof spawnShadow === 'function' && storyState(pr).shadowWon ? [{ id: '_umbra', kind: 'umbra', name: 'Umbra, your Shadow', col: SHADOW.col }] : []),
];
const echoMul = tw => 1 + ECHO.twistK * tw.length;
// A8 (2026-11-27): a run is always 2 to ECHO.max echoes, as the guide says (one echo was possible); the Hall opens after two
ECHO.min = 2;
const echoCount = (E, beaten) => Math.max(ECHO.min, Math.min(E.n, beaten, ECHO.max));
const echoWait = beaten => beaten ? 'One echo waits here. The Hall opens after two: fell one more raid boss or Guardian' : 'Fell a raid boss or a Guardian and its echo waits here. The Hall opens after two';
// A8: a fair shuffle (Fisher-Yates); a sort with a random compare favoured some orders
function echoShuffle(L) { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; }

// ---- the Herald's board: a row for the Hall (after the weekly challenge and the shop)
{
  const base = raidRows;
  raidRows = game => {
    const rows = base(game), pr = game.profile, E = echoOf(pr), b = echoBeaten(pr).length, n = b >= ECHO.min;
    // A8: open from two beaten foes
    const row = { name: `HALL OF ECHOES · ${pr.souls || 0} Souls`, col: ECHO.col, right: n ? 'OPEN' : '🔒', rightCol: n ? ECHO.col : '#9a90a8',
      sub: n ? `face the echoes of the bosses you have beaten, one after another${E.best ? ` · best ${E.best.n} echoes ×${echoMul(E.best.tw).toFixed(2)}` : ''}` : echoWait(b),
      R: { id: '_echo', lv: 1, hall: true, name: 'Hall of Echoes' } };
    const i = rows.findIndex(r => r.R && r.R.shop); rows.splice(i >= 0 ? i + 1 : 0, 0, row); return rows;
  };
  const er = enterRaid;
  enterRaid = (game, R) => {
    if (R && R.hall) { const b = echoBeaten(game.profile).length; if (b < ECHO.min) { game.toast(echoWait(b), '#ffe9a8'); game.openMenu(raidMenu()); return; } game.openMenu(echoMenu()); return; }
    return er(game, R);
  };
}

// ---- the Hall's page: begin, how many, and the twists
function echoMenu() { return { type: 'echo', cur: 0, scroll: 0 }; }
function echoRows(game) {
  const pr = game.profile, E = echoOf(pr), beaten = echoBeaten(pr).length, n = echoCount(E, beaten), mul = echoMul(E.tw);
  const each = Math.round(ECHO.souls * mul), all = Math.round(ECHO.bonus * n * mul);
  return [
    { k: 'go', name: `BEGIN · ${n} echo${n > 1 ? 'es' : ''}`, sub: `${ECHO.cost} Souls to enter · ${each} Souls and ${echoMarks(E.tw)} Raid Mark${echoMarks(E.tw) > 1 ? 's' : ''} for each echo · all ${n}: +${all} Souls, +${n} Marks`, right: `${ECHO.cost}✦`, rightCol: (pr.souls || 0) >= ECHO.cost ? '#6affc0' : '#ff8a8a', col: ECHO.col },
    { k: 'n', name: `How many: ◀ ${n} ▶`, sub: `${beaten} echo${beaten > 1 ? 'es' : ''} wait: raid bosses, Guardians, your Shadow (${ECHO.min} to ${Math.max(ECHO.min, Math.min(ECHO.max, beaten))})`, right: '← →', rightCol: '#c9c1a8' },
    ...WR.twists.map(T => { const on = E.tw.includes(T.id); return { k: 'tw', T, name: `${on ? '✔ ' : ''}Twist: ${T.name}`, sub: `${T.d} · +${Math.round(ECHO.twistK * 100)}% rewards`, right: on ? 'ON' : 'OFF', rightCol: on ? '#ffd23f' : '#7a7080', col: on ? '#ffe9a8' : '#cfc4a8' }; }),
  ];
}
const echoMarks = tw => ECHO.marks + (tw.length >= 2 ? 1 : 0) + (tw.length >= 4 ? 1 : 0);
function updateEchoHall(game, m) {
  const pr = game.profile, E = echoOf(pr), rows = echoRows(game), nav = panelNav(m, rows.length, 0), r = rows[m.cur], beaten = echoBeaten(pr).length;
  // I3 (batch 5, 2026-11-27): opened at the Hall's statue in Hearthvale (m.shrine), Esc just closes; from the Herald, back to the board
  if (nav.back) { game.closeMenu(); if (!m.shrine) game.openMenu(raidMenu()); return; }
  // A8: fewer than two echoes: the page waits
  if (beaten < ECHO.min) { game.toast(echoWait(beaten), '#ffe9a8'); game.closeMenu(); if (!m.shrine) game.openMenu(raidMenu()); return; }
  const top = Math.min(ECHO.max, beaten);
  if (r && r.k === 'n') { if (hit('ArrowLeft', 'KeyA')) E.n = Math.max(ECHO.min, Math.min(E.n, top) - 1); if (hit('ArrowRight', 'KeyD')) E.n = Math.min(top, Math.max(ECHO.min, E.n) + 1); }
  if (!nav.ok || !r) return;
  if (r.k === 'n') { E.n = E.n >= top ? ECHO.min : Math.max(ECHO.min, E.n) + 1; return; }
  if (r.k === 'tw') { E.tw = E.tw.includes(r.T.id) ? E.tw.filter(x => x !== r.T.id) : [...E.tw, r.T.id]; game.save(); return; }
  if ((pr.souls || 0) < ECHO.cost) { game.toast(`The Hall asks ${ECHO.cost} Souls to wake the echoes (you have ${pr.souls || 0}): melt spares at the summon machine`, '#ff8a8a'); return; }
  pr.souls -= ECHO.cost; E.runs++; game.save();
  game.closeMenu(); echoStart(game, echoCount(E, beaten), [...E.tw]);
}
function drawEchoHall(game, m, now) {
  const E = echoOf(game.profile), B = E.best;
  panelMenu(m, { title: 'HALL OF ECHOES', rows: echoRows(game), gold: null,
    info: B ? `Best: ${B.n} echoes ×${echoMul(B.tw).toFixed(2)} (score ${B.score.toFixed(1)}) in ${wrTime(B.ms)} · ${E.runs} runs` : `The bosses you have beaten left echoes here. ${E.runs} runs so far.`,
    keys: `↑↓ choose · Enter: begin / toggle · ← → how many · Esc: ${m.shrine ? 'close' : 'back'}` }, now);
}

// ---- the run: the first echo comes through enterRaid, the rest walk into the same arena
function echoStart(game, n, tw) {
  const order = echoShuffle(echoBeaten(game.profile)).slice(0, n), first = order[0];
  enterRaid(game, first.R || RAIDS[0]);
  const w = game.world; if (!w || !w.rift || !w.raidBoss) return;
  // (the arena's own "RAID: ..." greeting is not this run's)
  const notRaid = t => !/^RAID: /.test(String(Array.isArray(t) ? t[0] : t && t.str));
  game.toasts = game.toasts.filter(notRaid); if (game.toastWait) game.toastWait = game.toastWait.filter(notRaid);
  w.rift.echo = { order, i: 0, tw, souls: 0, marks: 0, start: performance.now(), nextT: null };
  if (first.kind === 'raid') echoDress(game, w, first);
  else { const b = w.raidBoss; w.actors = w.actors.filter(a => a !== b); w.raidBoss = null; echoSpawn(game, w, true); }
  w.name = 'Hall of Echoes';
  game.toast(`HALL OF ECHOES: ${n} echo${n > 1 ? 'es' : ''}${tw.length ? ` · ${tw.map(id => WR.twists.find(T => T.id === id).name).join(', ')}` : ''}`, ECHO.col);
}
// an echo: pale, weaker, its twists on, and it leaves no drops
function echoDress(game, w, R) {
  const m = w.raidBoss, Ec = w.rift.echo;
  m.maxHp = m.hp = Math.round(m.maxHp * ECHO.hp); m.alpha = ECHO.alpha; m.label = `Echo of ${R.name}`; m.echo = true;
  w.rift.t = RAID.enrage; w.rift.addT = RAID.adds;
  for (const id of Ec.tw) { const T = WR.twists.find(t => t.id === id); if (T) T.apply(w, m); }
  w.rings.push({ x: m.x, y: m.y, r: 40, t: 0, col: ECHO.col });
}
function echoSpawn(game, w, quiet) {
  const Ec = w.rift.echo, E = Ec.order[Ec.i], p = w.player, [sx] = ARENA2.p1, [ex, ey] = ARENA2.p2, x = (sx + ex) / 2 * T + 8, y = (ey - 4) * T + 8;
  let m = null;
  // (your Shadow keeps its own kit, but gets a raid boss's health: a hero's health alone is gone in seconds)
  if (E.kind === 'umbra') { m = spawnShadow(game, w, x, y); if (!m) return; m.home = { x: m.x, y: m.y }; m.maxHp = m.hp = Math.max(m.maxHp, raidBossHp(p, { hp: 45 })); }
  else {
    m = makeMonster(E.sp, 9, x, y);
    Object.assign(m, { boss: true, heavy: true, aggro: true, label: E.name, h: E.h, scale: E.scale, home: { x: m.x, y: m.y },
      maxHp: raidBossHp(p, E), atk: p.maxHp * E.atk * RAID.hit, def: RAID.def, spd: 46, spell: cardSpell({ sp: E.sp, tier: 9 }) });
    if (E.R) m.raid = E.id;
    m.hp = m.maxHp; m.ai.cast = 6000; giveKit(m, E.kind === 'guardian' ? GUARDIAN_KITS[E.zi] : 'sovereign'); m.kitHaste = RAID.haste;
    w.actors.push(m);
  }
  w.raidBoss = m; if (E.R) w.rift.raid = E.id; w.rift.done = false; w.rift.fightStart = performance.now();
  echoDress(game, w, E); w.flash = { t: 0, dur: 700, col: E.col || ECHO.col }; w.shake = 4;
  if (!quiet) game.toast(`Echo ${Ec.i + 1} of ${Ec.order.length}: ${E.name}`, ECHO.col);
}
// a Guardian's or Umbra's echo: the raid's clock and claws, without the raid's own banner and haul
function echoTickOwn(game, w, dt, E, m) {
  const Rf = w.rift;
  if (Rf.t > 0) { Rf.t -= dt; if (Rf.t <= 0) { m.atk *= 3; m.kitHaste = RAID.haste * 1.6; w.flash = { t: 0, dur: 700, col: '#ff2a2a' }; w.shake = 6; game.toast(`${E.name} ENRAGES: triple damage!`, '#ff5a5a'); } }
  if (E.kind !== 'guardian' || (Rf.addT -= dt) > 0) return;
  Rf.addT = RAID.adds; const p = w.player, mobs = ZONES[E.zi].mobs.filter(id => D.monsters[id]);
  for (let n = 0; n < RAID.nAdds; n++) {
    const an = Math.random() * Math.PI * 2, s2 = findOpen(w, m.x + Math.cos(an) * 70, m.y + Math.sin(an) * 40), a = makeMonster(pick(mobs), 8, s2.x, s2.y);
    Object.assign(a, { aggro: true, raidAdd: true, home: { x: s2.x, y: s2.y }, maxHp: Math.round(p.maxHp * RAID.addHp), atk: p.maxHp * 0.04 });
    a.hp = a.maxHp; w.actors.push(a); w.rings.push({ x: s2.x, y: s2.y, r: 18, t: -n * 80, col: E.col });
  }
  game.toast(`The ${ZONE_FIELD[E.zi]}'s creatures answer their Guardian`, E.col);
}
// an echo felled: its pay at once, then the next one or the end of the run
function echoFelled(game, w) {
  const pr = game.profile, Ec = w.rift.echo, mul = echoMul(Ec.tw), souls = Math.round(ECHO.souls * mul), marks = echoMarks(Ec.tw);
  w.drops = []; for (const a of w.actors) if (a.raidAdd && !a.dead) a.remove = true;
  pr.souls = (pr.souls || 0) + souls; pr.marks = (pr.marks || 0) + marks; Ec.souls += souls; Ec.marks += marks; Ec.i++;
  if (Ec.i < Ec.order.length) {
    game.toast(`Echo felled: +${souls} Souls, +${marks} Raid Mark${marks > 1 ? 's' : ''}. Catch your breath…`, ECHO.col);
    Ec.nextT = ECHO.breath; const p = w.player; if (p && !p.dead) heal(w, p, p.maxHp * ECHO.heal);
  } else {
    const bs = Math.round(ECHO.bonus * Ec.order.length * mul), bm = Ec.order.length;
    pr.souls += bs; pr.marks += bm; Ec.souls += bs; Ec.marks += bm;
    game.toast(`EVERY ECHO FALLS: +${bs} Souls and +${bm} Raid Marks. This run: ${Ec.souls} Souls, ${Ec.marks} Marks`, '#ffd23f');
    echoRecord(game, w, Ec.order.length); w.leaveT = 4500; w.flash = { t: 0, dur: 1200, col: '#ffffff' };
  }
  game.save();
}
function echoRecord(game, w, felled) {
  const E = echoOf(game.profile), Ec = w.rift.echo, score = felled * echoMul(Ec.tw), ms = performance.now() - Ec.start;
  if (felled && (!E.best || score > E.best.score || (score === E.best.score && ms < E.best.ms))) { E.best = { score, n: felled, tw: [...Ec.tw], ms }; game.toast(`A new best in the Hall: ${felled} echoes ×${echoMul(Ec.tw).toFixed(2)}`, ECHO.col); }
}
{
  const base = raidTick;
  raidTick = (game, w, dt) => {
    const Rf = w.rift, Ec = Rf && Rf.echo; if (!Ec) return base(game, w, dt);
    if (Rf.failed || Ec.over) return;
    if (Ec.nextT != null) { Ec.nextT -= dt; if (Ec.nextT <= 0) { Ec.nextT = null; echoSpawn(game, w); } return; }
    if (Ec.tw.includes('swarm') && Rf.addT > 12000) Rf.addT = 12000;
    const m = w.raidBoss;
    if (!m || m.dead) { Rf.done = true; echoFelled(game, w); if (Ec.i >= Ec.order.length) Ec.over = true; return; }
    const E = Ec.order[Ec.i]; if (E && E.kind !== 'raid') { echoTickOwn(game, w, dt, E, m); return; }
    const had = Rf.done; base(game, w, dt); if (!had && Rf.done) { Rf.done = false; }
  };
  // falling ends the run: keep what it paid, and record how far it went
  const rr = raidReward;
  raidReward = (game, w, R) => (w.rift && w.rift.echo ? undefined : rr(game, w, R));
  const ov = drawRaidOverlay;
  drawRaidOverlay = (w, now) => {
    const Ec = w.rift && w.rift.echo; if (!Ec) return ov(w, now);
    // (an echo run's own banner: the echo's name, the enrage clock, in the Hall's pale blue)
    const Rf = w.rift, R = Ec.order[Math.min(Ec.i, Ec.order.length - 1)], secs = Math.max(0, Rf.t / 1000), rage = Rf.t <= 0 && !Rf.done && Ec.nextT == null && !Ec.over;
    ctx.save(); ctx.fillStyle = 'rgba(8,14,24,0.8)'; rrect(ctx, VW / 2 - 90, 8, 180, 34, 8); ctx.fill();
    ctx.strokeStyle = rage ? '#ff3a3a' : ECHO.col; ctx.lineWidth = 1.2; rrect(ctx, VW / 2 - 89.5, 8.5, 179, 33, 8); ctx.stroke(); ctx.restore();
    text(`ECHO · ${R.name.toUpperCase()}`, VW / 2, 16, ECHO.col, 7);
    text(Ec.over && Ec.i >= Ec.order.length ? 'ALL ECHOES FELLED' : Ec.nextT != null ? 'FELLED' : rage ? 'ENRAGED' : `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, '0')}`, VW / 2, 31, rage ? '#ff6a6a' : '#ffffff', Ec.over ? 10 : 13);
    ctx.fillStyle = 'rgba(8,14,20,0.8)'; rrect(ctx, VW / 2 - 90, 44, 180, 12, 4); ctx.fill();
    text(Ec.nextT != null ? `Next echo in ${Math.ceil(Ec.nextT / 1000)}…` : `ECHO ${Math.min(Ec.i + 1, Ec.order.length)} / ${Ec.order.length} · ${Ec.souls} Souls · ${Ec.marks} Marks`, VW / 2, 50.4, ECHO.col, 7);
  };
}
{
  const base = enterRaid;
  enterRaid = (game, R) => {
    base(game, R);
    const w = game.world; if (!w || !w.rift || !w.rift.raid) return;
    const pd = w.onPlayerDown;
    w.onPlayerDown = (...a) => { const Ec = w.rift.echo; if (Ec && !Ec.over) { Ec.over = true; echoRecord(game, w, Ec.i); game.toast(`The echoes fade. You felled ${Ec.i} of ${Ec.order.length}: ${Ec.souls} Souls and ${Ec.marks} Raid Marks kept`, ECHO.col); game.save(); } return pd(...a); };
  };
}
