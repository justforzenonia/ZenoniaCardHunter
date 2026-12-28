'use strict';
// THE TOWER FINDS YOUR FLOOR (2026-12-28, the user: "the tower can check your stats to see where your are best placed", "floor wise", "weak floor your
// strong floor 100 super strong floor 1000 these are example", "it will tell you after yiu hit a training dummy as hard as you can withing 10 seconds").
// "Find my floor" on the tower's page opens a hall with a training dummy. The clock starts with your first hit; ten seconds later the tower says which
// floor fits, and you may start there at once, past your checkpoint too. Everything that hurts the dummy counts: blows, cards, the Layer, a partner, a pet.
//   A floor fits when your damage clears it in FIT.clear seconds and your health and defence last that long (FIT.in: the monsters' blows a second that
//   get through). The floors' own numbers are used (tower.js, towermix.js), so a change there moves the answer by itself.
// Always the first floor of a walk (1, 6, 11 ...), the highest whose five floors all fit. pr.tower.fit = { dps }: the last test, kept with the save.
// The most damage in ten seconds is a ranking of its own, with the three cards held (rank.js 'dummy': pr.fitBest, pr.fitCards).
// Tested against real floors: tools/test/tower_fit.js.
// (keep: how much of the dummy's damage a real fight gives: foes block, scatter, heal, and some are elites; measured at 0.35 to 0.5 with AUTO)
const FIT = { ms: 10000, clear: 75, boss: 75, in: 1.2, keep: 0.4, at: { x: 272, y: 236 }, panel: 74, touch: 64 };
const fitFoes = {};   // (a land's monsters at one rank: their middle health and attack, and the strongest's; the same for many floors)
function fitFloor(f) {
  const L = tmixWindow(f), t = towerRank(f), key = t + '|' + L[0] + '|' + L.length; let F = fitFoes[key];
  if (!F) { const S = L.map(id => SPECIES[id]), hp = HP_MULT[t] * MOB_BASE.hp * (100 + t * 1.5 * MOB_BASE.def * 4) / 100, atk = DMG_MULT[t] * MOB_BASE.atk, m = k => S.reduce((s, q) => s + q[k], 0) / S.length;
    F = fitFoes[key] = { hp: m('hp') * hp, atk: m('dmg') * atk, topHp: Math.max(...S.map(q => q.hp)) * hp, topAtk: Math.max(...S.map(q => q.dmg)) * atk }; }
  const h = 1 + f * TOWER.hpStep, k = 1 + f * TOWER.atkStep, n = Math.min(TOWER.maxMon, TOWER.base + (f - 1) * TOWER.perFloors);
  return towerBoss(f) ? { hp: F.topHp * h * TOWER.bossHp, atk: F.topAtk * k } : { hp: F.hp * h * n, atk: F.atk * k };
}
const fitBody = a => a.maxHp / (1 - Math.min(0.8, ((a.passives || {}).hide || 0) / 100)) * (100 + (a.def || 0) * 4) / 100;   // (health as a monster's blow finds it)
function fitOk(dps, body, f) { const F = fitFloor(f), t = F.hp / (dps * FIT.keep); return t <= (towerBoss(f) ? FIT.boss : FIT.clear) && F.atk * FIT.in * t <= body; }
function towerFit(dps, a) {
  if (!(dps > 0) || !a) return 1; const body = fitBody(a), ok = i => { for (let f = i * TOWER.boss + 1; f <= (i + 1) * TOWER.boss; f++) if (!fitOk(dps, body, f)) return false; return true; };
  let lo = 0, hi = Math.floor((AB.top - 5) / TOWER.boss); while (lo < hi) { const m = (lo + hi + 1) >> 1; if (ok(m)) lo = m; else hi = m - 1; }   // (floors only get harder, so halving finds it)
  return lo * TOWER.boss + 1;
}
// ---- the hall with the dummy: the merchant floor's golden hall, the way home on the left
function fitEnter(game) {
  enterTower(game, 1, true); fitStart(game, game.world);
}
function fitStart(game, w) {
  const Rf = w.rift, p = w.player; w.actors = w.actors.filter(a => !a.dummy);
  Object.assign(Rf, { ph: 'test', phT: 0, sh: 0, m: 0, pt: null, arm: false, gap: 0, left: 0, waveLeft: 0, doors: [{ x: 130, to: 'home' }], fit: { t: 0, sum: 0, on: false, done: 0 } });
  w.peaceful = false; abRelook(game, w, abLook(1, true)); abPlace(game, w); p.mp = p.maxMp; p.hp = p.maxHp;
  const d = makeMonster('016', 0, FIT.at.x, FIT.at.y);
  Object.assign(d, { dummy: true, lv: 1, label: 'Training Dummy', heavy: true, scale: 1, home: { x: FIT.at.x, y: FIT.at.y }, dir: 3, drawSelf: drawTrainingDummy, h: 34, atk: 0, def: 0, passives: {}, plist: [], shield: 0, spell: null });
  d.maxHp = d.hp = Math.max(2000, Math.round(p.atk * 60));   // (about a monster's of your own strength, so what takes a share of a foe's health counts as it would in a fight)
  w.actors.push(d); Rf.dm = d; game.toast('Hit the dummy as hard as you can for 10 seconds', '#ffe9a8');
}
function fitTick(game, w, dt) {
  const Rf = w.rift, F = Rf.fit, d = Rf.dm, p = w.player, lost = d.maxHp - d.hp; if (lost > 0) fitCount(Rf, lost);   // (a burn or a poison's tick)
  Object.assign(d, { x: d.home.x, y: d.home.y, z: 0, vx: 0, vy: 0, vz: 0, hp: d.maxHp, dead: false, dying: false, remove: false, alpha: 1, stun: 0, state: 'free', wob: Math.max(0, (d.wob || 0) - dt) }); if (!w.actors.includes(d)) w.actors.push(d);
  if (!F.on || F.done) return; F.t += dt; if (F.t < FIT.ms || p.dead) return;
  F.done = 1; const dps = F.sum / (FIT.ms / 1000), f = towerFit(dps, p); const pr = game.profile, best = F.sum > (pr.fitBest || 0); towerOf(pr).fit = { dps: Math.round(dps) }; if (best) { pr.fitBest = Math.round(F.sum); pr.fitCards = rkCardsNow(pr); } game.save(); SFX.open && SFX.open(); game.openMenu({ type: 'towerfit', cur: 0, scroll: 0, f, dps, sum: F.sum, best });
}
function fitCount(Rf, n) { const F = Rf.fit; if (!F || F.done || !(n > 0)) return; F.on = true; F.sum += n; }
{ const base = dummyHit; dummyHit = (w, def, dmg) => { const Rf = w && w.rift; if (Rf && Rf.ph === 'test') { fitCount(Rf, dmg); if (Rf.dm) Rf.dm.hp = Rf.dm.maxHp; } return base(w, def, dmg); }; }
{ const base = abPhase; abPhase = (game, w, dt) => { if (w.rift.ph === 'test' && w.rift.dm) fitTick(game, w, dt); return base(game, w, dt); }; }
function fitGo(game, f) {   // from the hall straight to the floor
  const w = game.world, Rf = w.rift; w.actors = w.actors.filter(a => !a.dummy); Rf.dm = Rf.fit = null; Rf.floor = f - 1; abNextFloor(game, w, { to: 'floor' });
}
// ---- the answer
function fitBoard(game, from) { const r = rankMenu(), g = RK_GROUPS.findIndex(G => G.boards.includes('dummy')); r.g = g; r.sub[g] = RK_GROUPS[g].boards.indexOf('dummy'); game.openMenu(r); FIT.back = from ? [r, from] : null; }
// (leaving the ranking comes back to the answer)
{ const base = updateRank; updateRank = (game, m) => { const r = base(game, m); if (FIT.back && FIT.back[0] === m && !game.menu) { game.openMenu(FIT.back[1]); FIT.back = null; } return r; }; }
const fitRows = m => [
  { icon: ITEM2_BASE + 1042, name: `Climb from Floor ${fmtN(m.f)}`, sub: 'The best floor for your damage, health and defence', right: 'GO', rightCol: '#ffd23f' },
  { icon: ITEM2_BASE + 1026, name: 'Try again', sub: 'Ten more seconds on the dummy', right: 'HIT', rightCol: '#8fffb0' },
  { icon: ITEM2_BASE + 1032, name: 'Dummy ranking', sub: m.best ? 'A new best! Share it on the board' : `Your best: ${fmtN(GAME.profile.fitBest || 0)} damage`, right: 'LOOK', rightCol: '#ffd27a' },
  { icon: ITEM2_BASE + 1032, name: 'Leave', sub: 'The tower’s page remembers your floor', right: '', rightCol: '#ffe9c0' }];
MAIN_MENU_UPDATE.towerfit = (game, m) => {
  // (you are still hitting when the time is up: a press counts only after half a second without one)
  const now = performance.now(), nav = panelNav(m, 4, 0), first = !m.t0; if (first) { m.t0 = now; m.last = now + 400; } if (!nav.ok && !nav.back) return; const calm = now - m.last > 500; m.last = Math.max(m.last, now); if (!calm) { m.cur = 0; return; } const k = nav.back ? 3 : m.cur; if (k === 2) { fitBoard(game, m); return; } game.closeMenu(); if (k === 0) fitGo(game, m.f); else if (k === 1) fitStart(game, game.world); else exitRift(game);
};
MAIN_MENU_DRAW.towerfit = (game, m, now) => panelMenu(m, { title: `YOUR FLOOR · ${fmtN(m.f)}`, info: `${fmtN(Math.round(m.sum))} damage in 10 seconds · ${fmtN(Math.round(m.dps))} a second`, rows: fitRows(m), empty: '', keys: 'Arrows choose · Enter pick · Esc leave' }, now);
// ---- the clock, in place of the floor's box
{ const base = drawTowerOverlay; drawTowerOverlay = (w, now) => {
  const Rf = w.rift, F = Rf.ph === 'test' && Rf.fit; if (!F) return base(w, now); const H = typeof TOUCH !== 'undefined' && TOUCH.on ? FIT.touch : FIT.panel, x = VW / 2, k = Math.max(0, 1 - F.t / FIT.ms);
  ctx.fillStyle = 'rgba(30,20,13,0.82)'; rrect(ctx, x - H, 8, H * 2, 46, 8); ctx.fill(); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1; rrect(ctx, x - H + 0.5, 8.5, H * 2 - 1, 45, 8); ctx.stroke();
  text(F.on ? 'KEEP HITTING!' : 'HIT THE DUMMY!', x, 16, '#ffe9c0', 7.5); text(`${((FIT.ms - Math.min(FIT.ms, F.t)) / 1000).toFixed(1)} s`, x, 29, '#ffffff', 13);
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x - H + 10, 38, H * 2 - 20, 3); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - H + 10, 38, Math.round((H * 2 - 20) * k), 3); text(`${fmtN(Math.round(F.sum))} damage`, x, 47.5, '#ffd23f', 7.5);
}; }
// ---- the tower's page: the test, and the floor it found
{ const base = towerRows; towerRows = pr => {
  const rows = base(pr), g = window.GAME, a = g && g.world && g.world.player, L = towerOf(pr).fit; if (!a) return rows;
  const test = { test: true, icon: ITEM2_BASE + 1032, name: 'Find my floor', sub: 'Hit a dummy for 10 seconds and see where you fit', right: 'TEST', rightCol: '#ffd23f' };
  if (!L) return [test, ...rows]; const f = towerFit(L.dps, a), had = rows.findIndex(r => r.floor === f), row = had >= 0 ? rows.splice(had, 1)[0] : { floor: f, icon: ITEM2_BASE + 1042 };
  Object.assign(row, { name: `Best for you: Floor ${fmtN(f)}`, sub: `From your last dummy test · ${fmtN(L.dps)} damage a second`, right: 'GO', rightCol: '#ffd23f' }); return [row, test, ...rows];
}; }
{ const base = updateTowerMenu; updateTowerMenu = (game, m) => {
  const was = enterTower; let go = false; enterTower = (g, f, q) => { if (f == null) { go = true; return; } return was(g, f, q); };   // (the test's row has no floor)
  try { base(game, m); } finally { enterTower = was; } if (go) fitEnter(game);
}; }
