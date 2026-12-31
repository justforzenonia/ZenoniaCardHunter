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
const fitBody = a => a.maxHp / (1 - hideOf(a.passives) / 100) * (100 + (a.def || 0) * 4) / 100;   // (health as a monster's blow finds it)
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
  F.done = 1; const dps = F.sum / (FIT.ms / 1000), f = towerFit(dps, p); const pr = game.profile, best = F.sum > (pr.fitBest || 0); towerOf(pr).fit = { dps: Math.round(dps) }; if (best) { pr.fitBest = Math.round(F.sum); pr.fitCards = rkCardsNow(pr); } game.save(); SFX.open && SFX.open(); game.openMenu({ type: 'towerfit', cur: 0, scroll: 0, f, go: towerWeak(pr) ? f : Math.max(f, towerCheckpoint(pr)), dps, sum: F.sum, best });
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
// THE PAGE (2026-12-30, the user, of the old one: "first work on this menu also"; they picked 1 of the mock-ups): in the tower page's look
// (towermenu.js), a picture of your floor's land, the damage, the cards you used, one big way up and three small buttons.
const FTP = { x: 90, y: 30, w: 460, h: 288 }, FTB = [{ x: 108, y: 243, w: 424, h: 30 }, ...[0, 1, 2].map(i => ({ x: 108 + i * (412 / 3 + 6), y: 279, w: 412 / 3, h: 25 }))];
MAIN_MENU_UPDATE.towerfit = (game, m) => {
  const now = performance.now(), k = navInput(), on = FTB.findIndex(tmuIn); if (!m.t0) { m.t0 = now; m.last = now + 400; }
  if (k.u) m.cur = 0; else if (k.d) m.cur = m.cur || 1; else if (m.cur && k.l) m.cur = Math.max(1, m.cur - 1); else if (m.cur && k.r) m.cur = Math.min(3, m.cur + 1); if (on >= 0) { m.cur = on; mouse.click = false; }
  // (you are still hitting when the time is up: a press counts only after half a second without one)
  if (!k.ok && !k.back && on < 0) return; const calm = now - m.last > 500; m.last = Math.max(m.last, now); if (!calm) { m.cur = 0; return; }
  const q = k.back ? 3 : m.cur; if (q === 2) { fitBoard(game, m); return; } game.closeMenu(); if (q === 0) fitGo(game, m.go || m.f); else if (q === 1) fitStart(game, game.world); else exitRift(game);
};
MAIN_MENU_DRAW.towerfit = (game, m, now) => {
  const pr = game.profile, { x, y, w, h } = FTP, rx = x + 230, rw = w - 248, c = rx + rw / 2, f = `FLOOR ${fmtN(m.f)}`, d = fmtN(Math.round(m.sum));
  if (!m.cards) { const by = new Map((pr.cards || []).map(q => [q.uid, q])); m.cards = (pr.spells || []).slice(0, 3).map(u => by.get(u)).filter(Boolean); }   // (as they were when the time was up)
  ctx.save(); zOpen(true); goldTitle('YOUR FLOOR', x + w / 2, y + 17, 18, now);
  tmuLand(m.f, x + 18, y + 36, 200, 170, 152, 0); ctx.fillStyle = 'rgba(20,12,7,0.88)'; ctx.fillRect(x + 18, y + 172, 200, 34); goldTitle(f, x + 118, y + 189, 16, now); ctx.strokeStyle = '#c9a85a'; ctx.lineWidth = 1; ctx.strokeRect(x + 18.5, y + 36.5, 199, 169);
  tmuBox({ x: rx, y: y + 36, w: rw, h: 78 }); text('Damage in 10 seconds', c, y + 49, '#e8dcc0', 8.5); goldTitle(d, c, y + 70, d.length > 13 ? 14 : 20, now); text(`${fmtN(Math.round(m.dps))} a second`, c, y + 89, '#e0d4bc', 8);
  if (m.best) text('★ New best!', c, y + 103, '#8fffb0', 9); else text(`Your best: ${fmtN(pr.fitBest || 0)}`, c, y + 103, '#e0d4bc', 8);
  tmuBox({ x: rx, y: y + 120, w: rw, h: 86 }); text(m.cards.length ? 'Cards you used' : 'You used no cards', c, y + 131, '#e8dcc0', 8.5); { const n = m.cards.length, x0 = c - (n * 51 - 9) / 2; m.cards.forEach((q, i) => drawMiniFrameArt(q, x0 + i * 51, y + 138, 42, 64, now, {})); }
  { const b = FTB[0], on = !m.cur; ctx.fillStyle = '#7a4a14'; ctx.fillRect(b.x, b.y, b.w, b.h); ctx.fillStyle = on || hovered(b.x, b.y, b.w, b.h) ? '#b8701f' : '#8a5218'; ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4); ctx.fillStyle = on ? '#d99a3a' : '#a8702a'; ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, 3);
    ctx.strokeStyle = on ? '#ffd23f' : 'rgba(201,168,90,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1); goldTitle(`CLIMB FROM FLOOR ${fmtN(m.go || m.f)}`, b.x + b.w / 2, b.y + b.h / 2 + 0.5, 14, now); }
  ['Try again', 'Dummy ranking', 'Leave'].forEach((s, i) => { const b = FTB[i + 1]; tmuBox(b, m.cur === i + 1, true); text(s, b.x + b.w / 2, b.y + b.h / 2 + 0.5, '#ffe9a8', 9.5); });
  tmuKeys('Arrows choose · Enter pick · Esc leave'); ctx.restore();
};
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
  if (!L) return [test, ...rows]; const f = towerFit(L.dps, a); if (f < towerCheckpoint(pr) && !towerWeak(pr)) return [test, ...rows]; const had = rows.findIndex(r => r.floor === f), row = had >= 0 ? rows.splice(had, 1)[0] : { floor: f, icon: ITEM2_BASE + 1042 };
  Object.assign(row, { name: `Best for you: Floor ${fmtN(f)}`, sub: `From your last dummy test · ${fmtN(L.dps)} damage a second`, right: 'GO', rightCol: '#ffd23f' }); return [row, test, ...rows];
}; }
{ const base = updateTowerMenu; updateTowerMenu = (game, m) => {
  const was = enterTower; let go = false; enterTower = (g, f, q) => { if (f == null) { go = true; return; } return was(g, f, q); };   // (the test's row has no floor)
  try { base(game, m); } finally { enterTower = was; } if (go) fitEnter(game);
}; }
