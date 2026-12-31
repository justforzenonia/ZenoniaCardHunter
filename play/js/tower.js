'use strict';
// THE ABYSS TOWER: an endless climb with a personal best. Each floor is a sealed copy of a zone: clear every monster and
// the next floor opens, harder than the last, with a breather of healing between. Every fifth floor is a boss and a
// checkpoint you can start from later. It runs on the Survival Rift's world (rifts.js), with w.rift.tower set. A floor pays
// the first time it is cleared; falling sends you home and keeps everything earned. Open it with U.
// pr.tower = { best }: the highest floor cleared.
// (2026-12-28, the user: "abyssal tower spawn the same enemies spice it up please, add random golden enemies"): who stands on a floor is
// planned in towermix.js: all 52 monsters, themed floors, Wardens that don't repeat, golden enemies, and the ground follows the land.
// (2026-12-24, the user: "the tower is lack luster not alot of enemies they look to be the same amount spawns each round"): it was 5
// monsters, one more every two floors, in one trickle. Now 10 on floor 1, growing to 24, in two or three waves from all sides, and the
// floors take turns (TOWER_KINDS): a horde, a swarm of small ones, casters, elites, an ambush all at once, a treasure floor. A boss
// floor's Warden brings guards, and more of them at half its health.
const TOWER_KINDS = {
  horde:   { name: 'HORDE', n: 1 },
  swarm:   { name: 'SWARM', n: 1.35, hp: 0.5, atk: 0.75, scale: 0.82, ms: 130 },
  casters: { name: 'CASTERS', n: 0.9, casters: true },
  ambush:  { name: 'AMBUSH', n: 1, ms: 40, waves: 2 },
  elites:  { name: 'ELITES', n: 0.6, elite: 0.35 },
  hoard:   { name: 'TREASURE HOARD', n: 0.8, gold: 5, elite: 0.1 },
};
const TOWER_TURNS = ['horde', 'swarm', 'casters', 'ambush', 'elites', 'swarm', 'horde', 'hoard'];
const towerKindKey = f => TOWER_TURNS[(f - 1 - Math.floor((f - 1) / TOWER.boss)) % TOWER_TURNS.length];
// (the kind behind the gate you walked through, Rf.kd: abyss.js; else the floors take turns)
const towerKind = f => { const Rf = window.GAME && GAME.world && GAME.world.rift; return (Rf && Rf.tower && Rf.floor === f && TOWER_KINDS[Rf.kd]) || TOWER_KINDS[towerKindKey(f)]; };
const TOWER = { base: 10, perFloors: 0.75, maxMon: 24, alive: 13, alivePhone: 10, clearG: 40, elite: { hp: 2.2, atk: 1.25, scale: 1.28 }, hpStep: 0.15, atkStep: 0.08, boss: 5, bossHp: 6, bossScale: 1.8, gap: 1800, heal: 0.3, spawnMs: 260, tint: '#4a2a90', col: '#c8a0ff', seasonPts: 5, pill: { x: 6, y: VH - 94, w: 74, h: 14 } };
const towerOf = pr => pr.tower || (pr.tower = { best: 0 });
// (2026-12-31: no going back down, but a hero who has Regressed since their best was made is weak again: the floor their dummy test finds is
// offered then, for shards; its PERMANENT stats were won already. rg: how many Regressions they had when the best was made)
const towerWeak = pr => { const T2 = towerOf(pr), n = (pr.regress && pr.regress.n) || 0; if (T2.rg == null) T2.rg = n; return n > T2.rg; };
const towerZone = f => Math.floor((f - 1) / 8) % ZONES.length;   // (past the last land the climb goes round again; the desert for ever before, 2026-12-28)
const towerRank = f => Math.min(9, Math.floor((f - 1) / 4));
const towerBoss = f => f % TOWER.boss === 0;
// (since 2026-12-28 the climb starts from the season's own best: abyssseason.js)
const towerTop = pr => (typeof abSeasonBest === 'function' ? abSeasonBest(pr) : towerOf(pr).best);
const towerCheckpoint = pr => Math.min(9996, Math.floor(towerTop(pr) / TOWER.boss) * TOWER.boss + 1);   // (floor 10,000 is the top: abyss.js AB.top)
function towerMenu() { return { type: 'tower', cur: 0, scroll: 0 }; }
function towerRows(pr) {
  const best = towerOf(pr).best, cp = towerCheckpoint(pr), rows = cp > 1 ? [] : [{ floor: 1, icon: ITEM2_BASE + 1026, name: 'Enter at Floor 1', sub: 'Choose your paths to the top · every fifth floor is a boss', right: 'GO', rightCol: '#8fffb0' }];   // (2026-12-31, the user: "you cant go back in the tower: example, made to 1000 floor and start back to 1 for more stat points etc i want to prevent that")
  if (cp > 1) rows.unshift({ floor: cp, icon: ITEM2_BASE + 1042, name: `Enter at Floor ${cp}`, sub: `Your checkpoint · your best is Floor ${towerTop(pr)}`, right: 'GO', rightCol: '#ffd27a' });
  if ((abOf(pr).merch || 0) > 0) rows.push({ merch: abOf(pr).merch, icon: goldIcon('jewel'), name: 'Visit the merchant floor', sub: `Gold level cards and the Goldspark set · ${abOf(pr).jw} Abyssal Jewel${abOf(pr).jw === 1 ? '' : 's'}`, right: 'GO', rightCol: '#e0c8ff' });
  if (typeof abBoardMenu === 'function') rows.push({ board: true, icon: ITEM2_BASE + 1032, name: `Season board · ${abSeasonName()}`, sub: `Your best this season: Floor ${towerTop(pr)} · of all time: Floor ${best}`, right: 'LOOK', rightCol: '#ffd27a' });
  rows.push({ notes: true, icon: ITEM2_BASE + 1026, name: 'Odo’s notes', sub: `The old hunter’s story so far · ${apNotes(pr).length} of ${Object.keys(AP_STORY).length} found`, right: 'READ', rightCol: '#ffd27a' });
  return rows;
}
function updateTowerMenu(game, m) {
  const rows = towerRows(game.profile), nav = panelNav(m, rows.length, 0);
  if (nav.back || hit('KeyU')) { game.closeMenu(); return; }
  if (nav.ok && rows[m.cur]) { const r = rows[m.cur]; if (r.board) { game.openMenu(abBoardMenu()); return; } if (r.notes) { game.openMenu({ type: 'abnotes', cur: Math.max(0, apNotes(game.profile).length - 1), scroll: Math.max(0, apNotes(game.profile).length - 6) }); return; } game.closeMenu(); if (r.merch) { enterTower(game, r.merch, true); abMerchant(game, game.world, true); } else enterTower(game, r.floor); }
}
function drawTowerMenu(game, m, now) {
  const best = towerTop(game.profile), A = abOf(game.profile);
  panelMenu(m, { info: `Abyssal Shards ${fmtN(A.sh)} of ${fmtN(AB.jewel)} · Abyssal Jewels ${A.jw}`, title: `ABYSS TOWER · BEST FLOOR ${best}`, rows: towerRows(game.profile), empty: '', keys: 'Arrows choose · Enter climb · Esc close' }, now);
}
function enterTower(game, floor, quiet) {   // (quiet: no floor is started, abyss.js abMerchant follows)
  const outside = game.world, p = outside.player, from = { x: p.x, y: p.y }, z = towerZone(floor), w = abWorld(floor);   // (one stone hall since 2026-12-28, abyss.js; each land's tinted field before)
  w.rift = { tower: true, floor, kills: 0, left: 0, spawnT: 400, gap: 0, zone: z, t: 1 };
  w.name = 'Abyss Tower';
  const party = outside.actors.filter(a => a === p || (a.ally && a.owner === p)), sx = AB.start.x, sy = AB.start.y;
  outside.actors = outside.actors.filter(a => !party.includes(a));
  for (const a of party) { a.x = sx + (a === p ? 0 : rand(-14, 14)); a.y = sy + (a === p ? 0 : 10); a.vx = a.vy = 0; a.state = 'free'; setAnim(a, 'idle', true); w.actors.push(a); }
  w.player = p; w.portals = []; w.from = from;
  w.onKill = m => { onMonsterKill(game, w, m); w.rift.kills++; };
  w.onPlayerDown = () => { game.toast(`The tower throws you out · you reached Floor ${w.rift.floor}`, '#c8a0ff'); w.leaveT = 1600; w.rift.failed = true; };
  game.outside = outside; game.world = w; AB.fade = performance.now();
  if (!quiet) towerFloor(game, w);
}
function towerFloor(game, w) {
  const Rf = w.rift, f = Rf.floor; Rf.spawnT = 500; Rf.gap = 0;
  // (the waves are set out on the first tick, after online co-op has added its share to Rf.left: netdungeon.js)
  Rf.total = null; Rf.wave = 0; Rf.waveLeft = 0; Rf.bossOut = false; Rf.bossN = 0; Rf.hurt = false; Rf.shF = 0; w.towerBossA = null;
  const bs = towerBoss(f) ? (Rf.bsPick || (Rf.bsPick = abWardens(game, w, f)[0])).length : 0;
  Rf.left = towerBoss(f) ? bs + Math.min(10, 4 + Math.floor(f / TOWER.boss)) : Math.max(4, Math.min(TOWER.maxMon, Math.round((TOWER.base + (f - 1) * TOWER.perFloors) * towerKind(f).n)));
  towerPlan(game, w);   // (towermix.js)
  game.toast(towerBoss(f) ? `FLOOR ${f} · ${bs > 1 ? bs + ' BOSSES' : 'BOSS'}` : `FLOOR ${f} · ${towerTitle(Rf)}`, TOWER.col);
}
function towerSpawn(w) {
  const p = w.player, Rf = w.rift, f = Rf.floor, P = w.tplan || towerPlan(window.GAME, w), M = w.map, room = apInRoom(w), boss = towerBoss(f) && !Rf.bossOut && !room, K = apKindNow(w, towerBoss(f) ? TOWER_KINDS.horde : towerKind(f)), slot = Rf.slot = (Rf.slot || 0) + 1;
  for (let k = 0; k < 40; k++) {
    // (round you in turn, from every side; a spot that is blocked is tried anywhere)
    const a = k < 6 ? slot * 2.4 + k * 0.3 : Math.random() * Math.PI * 2, d = rand(95, 170), at = apSpot(w, k), x = at ? at.x : p.x + Math.cos(a) * d, y = at ? at.y : p.y + Math.sin(a) * d * 0.7;   // (in the room you fight in: abysspath.js)
    if (x < T || y < T * 2 || x > (M.w - 1) * T || y > (M.h - 1) * T || !mapReach(M, x, y) || w.blocked(x, y)) continue;
    const lead = !boss && !room && P.lead && !P.leadOut, gold = !boss && !lead && towerGolden(w), elite = lead || (!boss && !gold && K.elite && Math.random() < K.elite), bn = boss ? Rf.bossN || 0 : 0, sp = boss ? P.bosses[bn].sp : lead ? P.lead : pick(P.cast), m = makeMonster(sp, towerRank(f), x, y), hp = 1 + f * TOWER.hpStep;
    m.maxHp = m.hp = Math.round(m.maxHp * hp * (boss ? TOWER.bossHp : elite ? TOWER.elite.hp : K.hp || 1)); m.atk *= (1 + f * TOWER.atkStep) * (boss ? 1 : elite ? TOWER.elite.atk : K.atk || 1);
    if (!boss) m.scale = (m.scale || 1) * (elite ? TOWER.elite.scale : K.scale || 1);
    if (elite) Object.assign(m, { heavy: true, shiny: true, label: `${lead ? 'Captain' : 'Elite'} ${(SPECIES[sp] || {}).name || ''}`.trim() });
    if (lead) { P.leadOut = true; m.elite = null; m.eliteRoll = true; m.foeRole = null; }   // (it keeps its captain's name)
    if (gold) towerGild(w, m);
    m.home = { x, y }; m.dir = dirTo(p.x - x, p.y - y); m.aggro = true;
    if (boss) { const Q = P.bosses[bn]; m.maxHp = m.hp = Math.round(m.maxHp * Q.k[0] * Q.hp); m.atk *= Q.k[1] * Q.atk; }   // (a slighter one is made as strong as the land's strongest)
    if (boss) Object.assign(m, { boss: true, scale: TOWER.bossScale, heavy: true, label: P.bosses.length > 1 ? `Warden ${(SPECIES[sp] || {}).name || ''}`.trim() : `Warden of Floor ${f}`, shiny: true, abShare: P.bosses[bn].hp }), giveWildKit(m), abBossCards(m, P.bosses[bn].cards), Rf.bossN = bn + 1, Rf.bossOut = Rf.bossN >= P.bosses.length, w.towerBossA = m;   // (each Warden: abyss.js)
    if (elite) m.abEl = true;
    w.actors.push(m);
    for (let i = 0; i < 8; i++) w.particles.push({ x, y: y - 10, vx: rand(-40, 40), vy: rand(-60, -10), t: 0, life: 380, col: i % 2 ? TOWER.col : '#302014', size: 2, puff: true });
    return true;
  }
  return false;
}
// a floor's pay, the first time it is cleared
function towerCleared(game, w) {
  const pr = game.profile, T2 = towerOf(pr), f = w.rift.floor, p = w.player;
  for (const d of w.drops) if (d.kind === 'card' || d.kind === 'gear' || d.kind === 'goods') game.pickup(d);
  w.drops = [];
  p.hp = Math.min(p.maxHp, p.hp + p.maxHp * TOWER.heal); p.mp = Math.min(p.maxMp, p.mp + p.maxMp * TOWER.heal);
  { const gg = Math.round(TOWER.clearG * (1 + f * 0.25) * (towerBoss(f) ? 3 : towerKind(f).gold || 1)); pr.gold = (pr.gold || 0) + gg; floatText(w, p.x, p.y - 46, `+${gg} G`, '#ffd23f', 9); }   // (gold for every floor cleared, five times as much on a treasure floor)
  const firstEver = f > T2.best;   // (a season's new best pays again: everyone climbs from floor 1, abyssseason.js)
  if (f > towerTop(pr)) {
    if (firstEver) T2.best = f; abSeasonUp(game, f); const coins = 1 + Math.floor(f / TOWER.boss); pr.coins = (pr.coins || 0) + coins; seasonGain(game, TOWER.seasonPts);
    if (towerBoss(f)) { const sh = AB.first * abMul(f); abGain(game, sh); w.rift.shAll = (w.rift.shAll || 0) + sh; game.toast(`FLOOR ${f} CLEARED · new best · +${coins} coins and ${fmtN(sh)} shards`, '#ffd23f'); }   // (a card till 2026-12-28: the Abyss gives shards)
    else game.toast(`Floor ${f} cleared · new best · +${coins} coin${coins > 1 ? 's' : ''}`, TOWER.col);
    game.save();
  }
  w.rings.push({ x: p.x, y: p.y, r: 40, t: 0, col: TOWER.col }, { x: p.x, y: p.y, r: 24, t: -120, col: '#ffffff' });
}
function updateTower(game, w, dt) {
  const Rf = w.rift;
  if (Rf.failed) return;
  abRain(w, dt);
  if (Rf.ph) { abPhase(game, w, dt); return; }
  if (apStep(game, w, dt)) return;   // (the walk between fights: abysspath.js)
  if (Rf.gap > 0) {
    Rf.gap -= dt;
    if (Rf.gap <= 0) abOpen(game, w);   // (the gates open: abyss.js)
    return;
  }
  const f = Rf.floor, B = towerBoss(f) && !apInRoom(w), K = apKindNow(w, towerKind(f)), alive = w.actors.filter(a => a.kind === 'monster' && !a.ally && !a.dead && !rdWait(a)).length;   // (rdWait: a pack on the road that hasn't seen you, towerroad.js)
  if (Rf.total == null) { Rf.total = Rf.left; Rf.wave = 0; Rf.waveLeft = 0; Rf.waves = B ? 2 : K.waves || (f < 6 ? 2 : 3); }
  // the next wave: once two or fewer are left of the last one; a boss floor's second when the Warden is at half health
  const bosses = B ? w.actors.filter(a => a.kind === 'monster' && a.boss && !a.dead) : [], next = Rf.wave === 0 || (B ? Rf.bossOut && bosses.every(b => b.hp < b.maxHp * 0.5) : alive <= 2);
  if (Rf.left > 0 && Rf.waveLeft <= 0 && Rf.wave < Rf.waves && next) {
    Rf.wave++; Rf.waveLeft = Rf.wave >= Rf.waves ? Rf.left : Math.min(Rf.left, B ? 2 + ((Rf.bsPick || []).length || 1) : Math.ceil(Rf.total / Rf.waves)); Rf.slot = randi(0, 20); if (Rf.wave > 1) Rf.spawnT = 700;
    if (Rf.wave > 1) { floatText(w, w.player.x, w.player.y - 58, B ? 'MORE GUARDS!' : `WAVE ${Rf.wave} OF ${Rf.waves}`, TOWER.col, 11); w.rings.push({ x: w.player.x, y: w.player.y, r: 90, t: 0, col: TOWER.col }); }
  }
  const cap = (typeof TOUCH !== 'undefined' && TOUCH.on ? TOWER.alivePhone : TOWER.alive) + apSwarm(w);
  if (Rf.waveLeft > 0 && (Rf.spawnT -= dt) <= 0 && alive < cap) { Rf.spawnT = K.ms && !B ? K.ms : TOWER.spawnMs; if (towerSpawn(w)) { Rf.left--; Rf.waveLeft--; } return; }
  if (Rf.left <= 0 && !w.actors.some(a => a.kind === 'monster' && !a.ally && !a.dead && !rdWait(a))) { if (apWon(game, w)) return; towerCleared(game, w); Rf.gap = TOWER.gap; }
}
function drawTowerOverlay(w, now) {
  const Rf = w.rift, alive = Rf.left + w.actors.filter(a => a.kind === 'monster' && !a.ally && !a.dead && !rdWait(a)).length, C = TOWER.col, ph = typeof TOUCH !== 'undefined' && TOUCH.on, H = ph ? 66 : 82;   // (narrower on a phone: its two menu buttons stand beside it)
  ctx.fillStyle = 'rgba(30,20,13,0.75)'; rrect(ctx, VW / 2 - H, 8, H * 2, 34, 8); ctx.fill();
  ctx.strokeStyle = C; ctx.lineWidth = 1; rrect(ctx, VW / 2 - H + 0.5, 8.5, H * 2 - 1, 33, 8); ctx.stroke();
  { const tt = Rf.m ? 'REST' : towerBoss(Rf.floor) ? 'BOSS' : towerTitle(Rf), full = 'ABYSS TOWER · ' + tt; text(textW(full, 7) < H * 2 - 8 ? full : tt, VW / 2, 16, '#e0d0ff', 7); }
  if (Rf.m) { text('MERCHANT FLOOR', VW / 2, 30, '#ffd23f', 11); return; }
  if (Rf.wave && Rf.waves > 1 && !(Rf.gap > 0) && !Rf.ph && !(Rf.pt && !Rf.pt.fight)) text(`${ph ? '' : 'wave '}${Rf.wave}/${Rf.waves}`, VW / 2 - H + 7, 35, '#d8c8ff', 7, 'left');
  // (the floor number shrinks a little when the count beside it needs the room: 42 zombies on a phone)
  const say = Rf.gap > 0 || Rf.ph ? 'cleared!' : Rf.pt && !Rf.pt.fight ? '' : `${alive} left`, fl = `FLOOR ${Rf.floor}`; let fz = 13; while (fz > 9 && say && textW(fl, fz) / 2 + 4 > H - 7 - textW(say, 7)) fz -= 0.5;
  text(fl, VW / 2, 29, towerBoss(Rf.floor) ? '#ffd25a' : '#ffffff', fz);
  text(say, VW / 2 + H - 7, 35, '#d8c8ff', 7, 'right');
}
function drawTowerPill(game, now) {
  const P = TOWER.pill, pr = game.profile, w = game.world; if (!pr || !w || game.menu || w.rift || w.cave) return;
  hudPill(P, TOWER.col, `U: Tower ${towerTop(pr)}`, '#e0d0ff');   // (hud.js)
}
