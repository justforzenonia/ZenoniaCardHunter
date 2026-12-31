'use strict';
// THE ABYSS TOWER, MADE ANEW (2026-12-28, the user: "Abysmal tower needs a complete rehaul"; the numbers and the ★ picks are in ABYSS_PLAN.md).
// tower.js still runs the floors and towermix.js still plans who stands on them; here is everything round them:
//   SHARDS     every foe leaves Abyssal Shards (AB.sh), more the higher you are; 2,500 become an Abyssal Jewel by themselves (pr.abyss = { sh, jw, merch })
//   THE HALL   one calm dark stone hall in place of the lands' tinted fields, more golden after each merchant floor (assets/abyss, tools/make_abyss_halls.py)
//   TWO DOORS  after a floor two gates open: each tells what is behind it, and you walk into the one you want (AUTO chooses by itself)
//   BLESSINGS  about one floor in four has the goddess statue once it is cleared: one blessing of two, for ten floors, three at once at most
//   MERCHANTS  after every 50th floor, a floor with no fights: the goddess sells the gold level cards, the goldsmith the Goldspark set, for Jewels
//   A CLEAN FLOOR (never hit) pays half as many shards again
// Several Wardens and Wardens with cards: towermix.js towerPlan and tower.js towerSpawn. The run's state is in w.rift, which a friend's game gets
// as it is (net.js), so the doors, the statue and the merchants are drawn from it on every screen.
const AB = {
  every: 50, top: 10000, jewel: 2500, sh: { foe: 1, elite: 5, gold: 25, boss: 90 }, first: 100, clean: 0.5, col: '#b98cff', shrine: 0.25, most: 3, floors: 10,
  doors: [130, 414], doorY: 208, mid: 272, shrineAt: { x: 272, y: 214 }, start: { x: 272, y: 318 }, reach: 58, near: 54,
  price: { gear: 1, card: 3 },
  npc: { goddess: { x: 200, y: 262, name: 'Goddess of the Abyss', col: '#d8b8ff' }, smith: { x: 344, y: 262, name: 'The Goldsmith', col: '#ffd23f' }, statue: { x: 272, y: 222 } },
};
const abOf = pr => { const A = pr.abyss || (pr.abyss = { sh: 0, jw: 0, merch: 0 }); A.sh = A.sh || 0; A.jw = A.jw || 0; return A; };
const abChime = () => { try { cuePlay([659.3, 784, 1046.5]); } catch (e) {} };   // (the game's own soft music-box notes: cues.js)
const abIn = w => !!(w && w.rift && w.rift.tower);
const abMul = f => 1 + Math.floor((f - 1) / AB.every);   // (x2 from floor 51, x3 from 101 …)

// ---- THE BLESSINGS
const BLESS = {
  quick:  { n: 'Quick Sparks', ic: '✦', col: '#ffd23f', d: 'Your Z needs 2 fewer sparks' },
  sharp:  { n: 'Sharp Cuts', ic: '⚔', col: '#ff9a4a', d: '+30% Z DAMAGE' },
  twin:   { n: 'Twin Shards', ic: '◆', col: '#b98cff', d: 'Twice as many Abyssal Shards' },
  gold:   { n: 'Golden Scent', ic: '★', col: '#ffd23f', d: 'Golden enemies come three times as often' },
  rain:   { n: 'Soft Rain', ic: '❀', col: '#8fffb0', d: 'You heal 1% of your HP every second' },
  stone:  { n: 'Stone Skin', ic: '⛨', col: '#b8c8ff', d: 'You take 20% less damage' },
  breath: { n: 'Second Breath', ic: '↺', col: '#ffb8d8', d: 'The next time you would fall, you stand up again' },
  feet:   { n: 'Light Feet', ic: '»', col: '#8fffd0', d: 'You move 20% faster' },
  wind:   { n: 'Card Wind', ic: '◎', col: '#8fd0ff', d: 'Your cards rest 25% shorter' },
  heart:  { n: 'Pack Heart', ic: '♥', col: '#ff9ab8', d: 'Your dog hits twice as hard' },
  layer:  { n: 'Long Layer', ic: '∞', col: '#e0b0ff', d: 'Your Layer lasts 50% longer' },
  gamble: { n: 'Gambler', ic: '♛', col: '#ff8a8a', d: 'You hit 60% harder, but take 40% more damage' },
};
const abHas = (w, k) => { const B = w && w.rift && w.rift.tower && w.rift.bl; return !!B && B.some(b => b[0] === k && b[1] > 0); };
const abHere = k => !!(window.GAME && abHas(GAME.world, k));
function abBless(game, w, k) {
  const Rf = w.rift, L = (Rf.bl || []).filter(b => b[0] !== k && b[1] > 0); while (L.length >= AB.most) L.splice(L.indexOf(L.reduce((a, b) => (b[1] < a[1] ? b : a))), 1);
  Rf.bl = [...L, [k, AB.floors]]; Rf.sh = 2; const p = w.player, B = BLESS[k];
  w.rings.push({ x: p.x, y: p.y, r: 30, t: 0, col: B.col }, { x: p.x, y: p.y, r: 18, t: -140, col: '#ffffff' }); game.toast(`${B.n}: ${B.d}, for ${AB.floors} floors`, B.col);
  abChime();
}
// what they do to a blow (combat.js dealDamage), and the note that you were hit
function abDmg(w, att, def, dmg) {
  if (!abIn(w) || !att || !def) return dmg; const me = a => a && a.kind === 'player' && a.team === w.player.team;
  if (me(def) && att.team !== def.team && dmg > 0) { w.rift.hurt = true; if (abHas(w, 'stone')) dmg *= 0.8; if (abHas(w, 'gamble')) dmg *= 1.4; }
  if (me(att) && abHas(w, 'gamble')) dmg *= 1.6; if (att.pet && att.team === w.player.team && abHas(w, 'heart')) dmg *= 2;
  return dmg;
}
function abLast(w, def, dmg) {   // SECOND BREATH
  if (dmg < def.hp || !(def.hp > 0) || def.kind !== 'player' || !abIn(w) || def.team !== w.player.team || !abHas(w, 'breath')) return dmg;
  w.rift.bl = w.rift.bl.filter(b => b[0] !== 'breath'); def.invuln = Math.max(def.invuln || 0, 1500); w.rings.push({ x: def.x, y: def.y, r: 36, t: 0, col: BLESS.breath.col }); w.timers.push({ t: 60, fn: () => { if (!def.dead) { def.hp = Math.max(def.hp, def.maxHp * 0.4); floatText(w, def.x, def.y - 46, 'SECOND BREATH', BLESS.breath.col, 9); } } });
  return Math.max(0, def.hp - 1);
}

// ---- SHARDS AND JEWELS
function abGain(game, n, quiet) {
  const pr = game.profile, A = abOf(pr); n = Math.round(n); if (!(n > 0)) return; A.sh += n; let j = 0;
  while (A.sh >= AB.jewel) { A.sh -= AB.jewel; A.jw++; j++; }
  if (j) { game.toast(`${j > 1 ? j + ' ABYSSAL JEWELS' : 'AN ABYSSAL JEWEL'}! ${fmtN(AB.jewel)} shards have become one · you have ${A.jw}`, '#e0c8ff'); logAdd(game, 'An Abyssal Jewel', AB.col); abChime(); game.save(); }
  AB.popT = performance.now();
}
const fmtN = n => Math.round(n).toLocaleString('en-US');
const abNose = pr => 1 + (typeof petBest === 'function' ? petBest(pr, 'snose') * 0.03 : 0);   // (the dog's Gold Nose)
{ const base = onMonsterKill; onMonsterKill = (game, w, m, ...a) => {
  if (abIn(w) && m && m.kind === 'monster' && !m.ally && !m.abSh) {
    const Rf = w.rift, v = (m.other ? AB.sh.other : m.boss ? AB.sh.boss * (m.abShare || 1) : m.golden ? AB.sh.gold : m.abEl ? AB.sh.elite : AB.sh.foe) * abMul(Rf.floor) * (abHas(w, 'twin') ? 2 : 1);
    m.abSh = Math.max(1, Math.round(v)); const got = m.abSh * abNose(game.profile), frac = (AB.frac || 0) + got % 1; AB.frac = frac % 1; const n = Math.floor(got) + Math.floor(frac);
    abGain(game, n); Rf.shF = (Rf.shF || 0) + n; Rf.shAll = (Rf.shAll || 0) + n; abFly(w, m, Math.min(7, 1 + Math.floor(Math.sqrt(m.abSh))));
  }
  // (the user: "the abyss monster do not drop there cards only abyssal shards and thats it": no card, gear, coin, material, food or gold; EXP stays)
  if (!abIn(w)) return base(game, w, m, ...a); const had = new Set(w.drops), r = base(game, w, m, ...a); w.drops = w.drops.filter(d => had.has(d)); return r;
}; }
{ const base = gainGold; gainGold = (game, w, ...r) => (abIn(w) ? undefined : base(game, w, ...r)); }
{ const base = netKillHooks; netKillHooks = (game, w, K, ...a) => { const r = base(game, w, K, ...a); if (K && K.ash > 0 && game.profile) abGain(game, K.ash * abNose(game.profile)); return r; }; }
// little violet crystals that hop out of a fallen foe and come to you
function abFly(w, m, n) { for (let i = 0; i < n; i++) w.fx.push({ abShard: true, x: m.x, y: m.y - 6, t: -i * 40, dur: 760, dx: rand(-16, 16), dy: rand(-8, 6), up: rand(14, 24) }); }
{ const base = drawFx; drawFx = f => {
  if (!f || !f.abShard) return base(f); if (f.t < 0) return; const p = window.GAME && GAME.world && GAME.world.player; if (!p) return;
  const u = Math.min(1, f.t / f.dur), a = Math.min(1, u / 0.45), b = Math.max(0, (u - 0.5) / 0.5), q = b * b; let x = f.x + f.dx * a, y = f.y + f.dy * a - Math.sin(a * Math.PI) * f.up; x += (p.x - x) * q; y += (p.y - 14 - y) * q; x = Math.round(x); y = Math.round(y);
  ctx.fillStyle = '#2a1048'; ctx.fillRect(x - 1, y - 2, 3, 5); ctx.fillRect(x - 2, y - 1, 5, 3); ctx.fillStyle = '#9a62e0'; ctx.fillRect(x - 1, y - 1, 3, 3); ctx.fillStyle = '#f0e0ff'; ctx.fillRect(x, y - 1, 1, 2);
}; }

// ---- THE HALL
const abLook = (f, m) => Math.min(4, Math.floor((f - 1) / AB.every) + (m ? 1 : 0));
const AB_HALL = { cv: {}, map: null, src: i => `assets/abyss/hall_${i}.png` };
function abDress(w, i) {
  if (!AB_HALL.map) { const M0 = evilCourtMap(), F = OR_LOOK.floor, solid = M0.solid.slice(); for (let y = 0; y < M0.h; y++) for (let x = 0; x < M0.w; x++) solid[y * M0.w + x] = x < F.x0 || x > F.x1 || y < F.y0 || y > F.y1 ? 1 : 0; AB_HALL.map = Object.assign({}, M0, { solid }); }
  const M = AB_HALL.map; w.map = M; w.blocked = blockedFn(w); w.tileSolid = (x, y) => mapSolidAt(M, x, y); w.objects = []; w._grid = null; w.abLook = i;
  if (AB_HALL.cv[i]) { w.bg = AB_HALL.cv[i]; return; }
  const im = img(AB_HALL.src(i)), make = () => { if (!im.naturalWidth) return null; const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); return (AB_HALL.cv[i] = c); };
  if (im && im.complete && make()) { w.bg = AB_HALL.cv[i]; return; }
  if (!w.bg0) { const c = document.createElement('canvas'); c.width = 544; c.height = 432; const g = c.getContext('2d'); g.fillStyle = '#241e34'; g.fillRect(48, 134, 448, 234); w.bg = c; }
  if (im) im.addEventListener('load', () => { if (make() && w.abLook === i) w.bg = AB_HALL.cv[i]; }, { once: true });
}
function abWorld(floor) { const w = mapWorld('arena2'), i = abLook(floor); abDress(w, i); w.netRecipe = Object.assign({}, w.netRecipe, { abHall: i }); if (i < 4) img(AB_HALL.src(i + 1)); return w; }
function abRelook(game, w, i) { if (w.abLook === i) return; abDress(w, i); w.netRecipe = Object.assign({}, w.netRecipe, { abHall: i, abP: null }); if (game.net) game.net.wObj = null; }
// (the pictures are fetched when the tower's menu opens, so the hall is there at the first step)
{ const base = towerMenu; towerMenu = () => { for (const i of new Set([0, 1, abLook(towerTop(GAME.profile) + 1)])) img(AB_HALL.src(i)); img('assets/icons_gold.png'); return base(); }; }
{ const base = netGuestWorld; netGuestWorld = (game, T2) => { const w = base(game, T2); if (w && T2 && T2.r && T2.r.abHall != null) { abDress(w, T2.r.abHall); if (!w.rift) w.rift = { tower: true, floor: 1 }; } return w; }; }
// everyone to the hall's near end, looking up at the gates
function abPlace(game, w) {
  const p = w.player, S = w.apStart || AB.start; for (const a of w.actors) if (!a.dead && a.team === p.team && (a === p || a.netGid || a.ally)) { const own = a === p; a.x = S.x + (own ? 0 : rand(-22, 22)); a.y = S.y + (own ? 0 : rand(4, 20)); a.vx = a.vy = 0; if (own || a.netGid) a.dir = 0; if (a.netGid && game.net) { const G = game.net.guests && game.net.guests[a.netGid]; if (G) { G.prj = (G.prj || 0) + 1; G.pAt = 0; } } }
  p.steps = null; AB.fade = performance.now();
}
{ const base = drawTowerOverlay; drawTowerOverlay = (w, now) => { base(w, now); try { abOverlay(w, now); } catch (e) { if (!AB.warned) { AB.warned = true; AB.err = String(e && e.stack || e); console.warn('abyss', e); } } }; }

// ---- BETWEEN FLOORS: the gates and the statue. Rf.ph: 'doors' or 'merch'; Rf.doors: [{ x, k, shr, bs, to }]; Rf.sh: 1 the statue waits, 2 it has given
const abKinds = Object.keys(TOWER_KINDS), AB_KIND = { horde: 'many foes', swarm: 'a crowd of small ones', casters: 'foes that cast from afar', ambush: 'all at once', elites: 'strong foes, more shards', hoard: 'five times the gold' };
function abOpen(game, w) {
  const Rf = w.rift, f = Rf.floor, n = f + 1; Rf.ph = 'doors'; Rf.phT = 0; Rf.gap = 0; Rf.arm = false;
  Rf.sh = Rf.shr ? 1 : 0; Rf.shr = false;
  if (f % AB.every === 0) { Rf.doors = [{ x: AB.mid, to: 'merch' }]; Rf.sh = 0; return; }
  if (towerBoss(n)) { const L = abWardens(game, w, n); Rf.doors = AB.doors.map((x, i) => ({ x, to: 'floor', bs: L[i] })); }
  else { const own = towerKindKey(n), other = pick(abKinds.filter(k => k !== own && k !== Rf.kd)), two = Math.random() < 0.5 ? [own, other] : [other, own]; Rf.doors = AB.doors.map((x, i) => ({ x, to: 'floor', k: two[i] })); }
  if (Math.random() < AB.shrine * 2) pick(Rf.doors).shr = 1;   // (behind one gate of the two: one floor in four if you didn't look)
  SFX.open && SFX.open();
}
function abNextFloor(game, w, d) {
  const Rf = w.rift; Rf.floor++; Object.assign(Rf, { ph: null, doors: null, sh: 0, m: 0, kd: d.k || null, bsPick: d.bs || null, shr: !!d.shr, zone: towerZone(Rf.floor) }); w.peaceful = false;
  abRelook(game, w, abLook(Rf.floor)); abPlace(game, w); towerFloor(game, w);
}
function abMerchant(game, w, visit) {
  const Rf = w.rift, A = abOf(game.profile), f = Rf.floor; A.merch = Math.max(A.merch || 0, visit ? 0 : Math.floor(f / AB.every) * AB.every);
  Object.assign(Rf, { ph: 'merch', pt: null, sa: null, other: null, m: 1, phT: 0, sh: 0, arm: false, gap: 0, left: 0, waveLeft: 0, doors: [{ x: 130, to: 'home' }, ...(f < AB.top && (!visit || towerTop(game.profile) >= f) ? [{ x: 414, to: 'floor' }] : [])] });   // (a visit in a new season is no way past the floors)
  w.peaceful = true;
  abRelook(game, w, abLook(f, true)); abPlace(game, w); for (const a of w.actors) if (a.team === w.player.team && !a.dead) { a.hp = a.maxHp; if (a.maxMp) a.mp = a.maxMp; }
  game.toast('THE MERCHANT FLOOR · rest, look around, no one fights here', '#ffe9a8'); if (typeof abSeasonLook === 'function') abSeasonLook(game); game.save();
}
function abPhase(game, w, dt) {
  const Rf = w.rift, p = w.player; Rf.phT = (Rf.phT || 0) + dt; if (p.dead) return;
  if (Rf.sh || Rf.m) { const Q = Rf.m ? AB.npc.statue : Rf.sa || AB.shrineAt, dx = p.x - Q.x, dy = (p.y - Q.y + 3) * 1.7, d = Math.hypot(dx, dy); if (d < 20) { const k = 20 / (d || 1); p.x = Q.x + (d ? dx : 0) * k; p.y = Q.y - 3 + (d ? dy : 1) * k / 1.7; } }   // (you walk round the statue)
  const at = Rf.doors.find(d => Math.abs(d.x - p.x) < 17 && p.y < (d.y || AB.doorY) + 12 && p.y > (d.y || AB.doorY) - 30); if (!at && Rf.phT > 500) Rf.arm = true;
  if (at && Rf.arm && Rf.phT > 700) { abThrough(game, w, at); return; }
  if (Rf.ph === 'merch' && typeof AUTO === 'object' && AUTO.on && Rf.phT > 20000 && !game.menu) { const d = Rf.doors.find(q => q.to === 'floor'); if (d) abThrough(game, w, d); return; }   // (AUTO climbs on after a rest)
  if (Rf.ph === 'doors' && typeof AUTO === 'object' && AUTO.on && Rf.phT > 2200) {   // (AUTO: a blessing first, then a gate)
    if (Rf.sh === 1 && !Rf.sa) { const two = Rf.offer || (Rf.offer = abOffer(w)); abBless(game, w, pick(two)); Rf.offer = null; Rf.phT = 900; return; }
    abThrough(game, w, pick(Rf.doors));
  }
}
function abThrough(game, w, d) {
  SFX.warp && SFX.warp(); const Rf = w.rift;
  if (d.to === 'home') { exitRift(game); return; }
  if (d.to === 'merch') { abMerchant(game, w); return; }
  abNextFloor(game, w, d.k || d.bs ? d : Object.assign({}, d, { k: null }));
}
const abOffer = w => { const had = (w.rift.bl || []).map(b => b[0]), L = Object.keys(BLESS).filter(k => !had.includes(k)).sort(() => Math.random() - 0.5); return L.slice(0, 2); };
// a floor is done: the clean bonus, the blessings' count
{ const base = towerCleared; towerCleared = (game, w) => {
  const Rf = w.rift; base(game, w); const more = Rf.hurt ? 0 : Math.round((Rf.shF || 0) * AB.clean);
  if (more > 0) { abGain(game, more); Rf.shAll = (Rf.shAll || 0) + more; Rf.cleanN = more; for (const G of netDunHere(game)) G.rw.push({ n: ++G.rwSeq, k: 'dungeon', v: { kind: 'absh', n: more } }); } else Rf.cleanN = 0;
  if (Rf.bl) Rf.bl = Rf.bl.map(b => [b[0], b[1] - 1]).filter(b => b[1] > 0); Rf.shF = 0;
  if (typeof petBest === 'function') { const l = petBest(game.profile, 'grest'), p = w.player; if (l && !p.dead) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * l * 0.02); }
}; }
// (a friend's share of the clean bonus: online co-op)
{ const base = netDungeonPaid; netDungeonPaid = (game, v) => { if (v && v.kind === 'absh') { abGain(game, v.n); return; } return base(game, v); }; }
// SOFT RAIN, once a second for every hero in the hall
function abRain(w, dt) { const Rf = w.rift; if (!abHas(w, 'rain') || (Rf.rainT = (Rf.rainT || 0) + dt) < 1000) return; Rf.rainT = 0; for (const a of w.actors) if (a.kind === 'player' && a.team === w.player.team && !a.dead) a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.01); }

// ---- TALKING: Enter (TALK on a phone) or a tap by the statue, the goddess or the goldsmith; yours to use as a friend of the host too, but the statue is the host's
function abNearBy(w) {
  const Rf = w && w.rift, p = w && w.player; if (!Rf || !Rf.tower || !p || p.dead) return null; const d = q => Math.hypot(q.x - p.x, (q.y - p.y) * 1.2);
  if (Rf.sh === 1 && d(Rf.sa || AB.shrineAt) < AB.reach && !(GAME.net && GAME.net.role === 'guest')) return 'shrine';
  if (Rf.m) for (const k of ['goddess', 'smith']) if (d(AB.npc[k]) < AB.near) return k;
  if (Rf.m && d(AB.npc.statue) < AB.near) return 'statue';
  return null;
}
function abKeys(game) {
  const w = game.world; if (!abIn(w) || game.menu) return false; const k = abNearBy(w); if (!k || !hit('Enter', 'NumpadEnter')) return false; consume('Enter'); consume('NumpadEnter');
  if (k === 'shrine') { const Rf = w.rift; Rf.offer = Rf.offer || abOffer(w); game.openMenu({ type: 'abbless', cur: 0, L: Rf.offer, at: performance.now() }); }
  else if (k === 'statue') { if (typeof abBoardMenu === 'function') game.openMenu(abBoardMenu()); }
  else if (k === 'odo') game.openMenu({ type: 'abgoods', cur: 0, scroll: 0 });   // (Odo's pack, the Grand Market: towermarket.js)
  else game.openMenu({ type: 'abshop', who: k, cur: 0, scroll: 0 });
  return true;
}
{ const base = updateWorldScene; updateWorldScene = dt => { const g = window.GAME; if (g && g.world && g.world.rift) try { if (abKeys(g)) return; } catch (e) { console.warn('abyss', e); } return base(dt); }; }
{ const base = netGuestFrame; netGuestFrame = (game, dt) => { if (game.world && game.world.rift && !game.menu) try { abKeys(game); } catch (e) {} return base(game, dt); }; }

// ---- the statue's choice
const abPlateAt = i => ({ x: VW / 2 - 158 + i * 162, y: 128, w: 154, h: 104 });
MAIN_MENU_UPDATE.abbless = (game, m) => {
  const k = navInput(), w = game.world; if (!abIn(w) || k.back) { game.menu = null; return; } if (k.l) m.cur = 0; if (k.r) m.cur = 1; if (performance.now() - m.at < 250) return;
  let ok = k.ok ? m.cur : -1; m.L.forEach((b, i) => { const B = abPlateAt(i); if (clicked(B.x, B.y, B.w, B.h)) ok = i; }); if (ok >= 0) { mouse.click = false; game.menu = null; w.rift.offer = null; abBless(game, w, m.L[ok]); }
};
MAIN_MENU_DRAW.abbless = (game, m, now) => {
  ctx.fillStyle = 'rgba(10,6,20,0.72)'; ctx.fillRect(0, 0, VW, VH); goldTitle('A BLESSING FOR THE CLIMB', VW / 2, 92, 14, now); text(`Choose one. It lasts ${AB.floors} floors only`, VW / 2, 110, '#e8e0f8', 8);
  m.L.forEach((k, i) => {
    const B = abPlateAt(i), Q = BLESS[k], on = m.cur === i; ctx.fillStyle = on ? 'rgba(66,46,104,0.97)' : 'rgba(34,24,54,0.96)'; rrect(ctx, B.x, B.y, B.w, B.h, 6); ctx.fill(); ctx.strokeStyle = on ? '#ffd23f' : hexA(Q.col, 0.7); ctx.lineWidth = on ? 1.6 : 1; rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 6); ctx.stroke();
    puSocket(B.x + B.w / 2, B.y + 28, 15, Q.ic, Q.col, true, false); text(Q.n, B.x + B.w / 2, B.y + 57, '#ffffff', 10); wrap(Q.d, B.w - 18, 8).forEach((s, j) => text(s, B.x + B.w / 2, B.y + 74 + j * 11, '#e0d8f4', 8));
  });
  const B = game.world.rift.bl || []; text(B.length ? `You carry ${B.map(b => BLESS[b[0]].n).join(', ')}${B.length >= AB.most ? ' · the oldest makes room' : ''}` : 'You can carry three at once', VW / 2, 248, '#c8b8e8', 7.5); text('Arrows choose · Enter take it · Esc later', VW / 2, 264, '#c8b8e8', 7);
};

// ---- the merchants
function abRows(pr, who) {
  const A = abOf(pr);
  if (who === 'smith') return GSP.order.map(s => { const g = gsHas(pr, s), own = !!g && (g.sn || 0) >= rsNow(), old = g && !own ? g : null; return { slot: s, old, icon: gsIcon(s, pr.cls), name: old ? `Renew ${gsName(s, pr.cls)}` : gsName(s, pr.cls), sub: old ? `${rsName(old.sn || 0)} piece: make it the best of ${rsName(rsNow())}` : `${SLOT_LABEL[s]} · ${GSP.fx[s]}`, right: own ? 'YOURS' : `${AB.price.gear}`, own, cost: AB.price.gear, rightCol: own ? '#8fffb0' : A.jw >= AB.price.gear ? '#e0c8ff' : '#a08ac0', col: '#ffe08a', dim: false }; });
  return GOLDC.order.map(th => { const own = hsOwned(pr, th); return { th, draw: (x, y) => abMiniZ(x, y, GOLDC[th].col), name: GOLDC[th].name, sub: `Gold level card · ${GOLDC[th].what}`, right: own ? 'YOURS' : `${AB.price.card}`, own, cost: AB.price.card, rightCol: own ? '#8fffb0' : A.jw >= AB.price.card ? '#e0c8ff' : '#a08ac0', col: '#ffe08a' }; });
}
function abMiniZ(x, y, col) { const A = zsArt(1); ctx.save(); ctx.fillStyle = hexA(col, 0.35); rrect(ctx, x - 10, y - 10, 20, 20, 3); ctx.fill(); ctx.imageSmoothingEnabled = false; ctx.drawImage(A.full, x - 9, y - 9, 18, 18); ctx.restore(); }
function abBuy(game, r) {
  const pr = game.profile, A = abOf(pr); if (r.own) { game.toast(`You already have ${r.name}`, '#c9c1a8'); return; }
  if (A.jw < r.cost) { game.toast(`${r.name} costs ${r.cost} Abyssal Jewel${r.cost > 1 ? 's' : ''} · you have ${A.jw} (${fmtN(A.sh)} of ${fmtN(AB.jewel)} shards to the next)`, '#d8b8ff'); return; }
  zAsk({ title: r.th ? 'A GOLD LEVEL CARD' : 'THE GOLDSPARK SET', name: r.name, nameCol: '#ffd23f', lines: [r.th ? GOLDC[r.th].what : GSP.fx[r.slot], `Pay ${r.cost} Abyssal Jewel${r.cost > 1 ? 's' : ''}? You have ${A.jw}.`], yes: 'BUY', no: 'NOT NOW', col: '#ffd23f', onYes: () => {
    if (A.jw < r.cost) return; A.jw -= r.cost;
    if (r.th) { const c = makeHollowCard(r.th); pr.cards.push(c); try { const E = lvEarned(pr); E[r.th] = { at: Date.now(), by: 'abyss', sent: Date.now(), claimed: Date.now() }; } catch (e) {} game.toast(`${r.name} is yours! Put it in your level slot: CARDS page, LEVEL`, '#ffd23f'); logAdd(game, `Gold level card: ${r.name}`, '#ffd23f'); }
    else if (r.old) { gsRenew(game, r.old); game.toast(`${r.old.name} is the best of ${rsName(rsNow())} again`, '#ffd23f'); }
    else { const g = gsGive(game, r.slot); game.toast(`${g.name} is yours! It is in your bag, locked so it can't be sold`, '#ffd23f'); logAdd(game, `Goldspark: ${g.name}`, '#ffd23f'); }
    abChime(); if (game.net) game.net.profDirty = true; game.save();
  } });
}
MAIN_MENU_UPDATE.abshop = (game, m) => { const rows = abRows(game.profile, m.who), nav = panelNav(m, rows.length, 0); if (nav.back) { game.closeMenu(); return; } if (nav.ok && rows[m.cur]) abBuy(game, rows[m.cur]); };
// (jewels at the right, and before them the shards on their way to the next)
function abPurse(A) { const j = `${A.jw}`, x = PM.x + PM.purse, y = PM.y + 18, jx = x - textW(j, 10) - 10, q = `${fmtN(A.sh)} / ${fmtN(AB.jewel)}`, sx = jx - 22; text(j, x, y, '#f0e4ff', 10, 'right'); iconCentered('items', goldIcon('jewel'), jx, y - 0.5, 14); text(q, sx, y, '#d8c8f4', 8.5, 'right'); iconCentered('items', goldIcon('shard'), sx - textW(q, 8.5) - 9, y - 0.5, 12); }
MAIN_MENU_DRAW.abshop = (game, m, now) => {
  const pr = game.profile, A = abOf(pr), rows = abRows(pr, m.who), r = rows[m.cur], N = AB.npc[m.who], W = gsWorn(pr);
  const info = m.who === 'smith' ? `Best gear of ${rsName(rsNow())} · ${W.n} of 6 worn · two: 10% more cuts · four: a golden burn · six: 4 more foes, bosses hit a third harder` : r ? (HS_POWER_SETS[r.th] || []).filter(q => q[0] === 1 && !/^Golden edge$/.test(q[1])).map(q => q[2])[0] : '';
  for (const R of rows) if (!R.own) R.coin = goldIcon('jewel');
  panelMenu(m, { title: N.name.toUpperCase(), rows, empty: '', info, keys: '↑↓ choose · Enter buy · Esc close' }, now);
  // the purse, top right: jewels, and the shards on their way to the next
  abPurse(A);
};

// ---- WHAT STANDS IN THE HALL, drawn from the run's state on every screen
GODDESS_HUE.abyss = 0.755;
// THE TOWER'S DOOR (2026-12-28, the user: "the regression door should only be used for the regression door change it to the normal base color", "new
// tower door at the end"): the carved gate (object 260) in its own gold and brown, a dark doorway behind it. The white and gold one with the light in
// it is the Regression's alone (regression.js rgDrawDoor). Each frame is made once and kept.
const ABDR = { f: [], dark: '#140c04', deep: '#241808' };
function abDoorPic(i) {
  if (ABDR.f[i]) return ABDR.f[i]; const im = img(D.objects.img), B = D.objects.banks['260'], A = rgDoorArt(); if (!im || !im.width || !B || !A) return null;
  const f = D.objects.frames[B.f[i]], [c, g] = invgCanvas(INVG_DW, INVG_DH);
  for (const [x, y] of A.hole) { const e = Math.abs(x + 0.5 - INVG_DW / 2) / 14; g.fillStyle = e > 0.75 || (e > 0.45 && (x + y) % 2) ? ABDR.deep : ABDR.dark; g.fillRect(x, y, 1, 1); }
  g.drawImage(im, f[0], f[1], f[2], f[3], 0, 0, f[2], f[3]); return (ABDR.f[i] = c);
}
function abDrawDoor(x, y, open) {
  const c = abDoorPic(open <= 0 ? 3 : Math.min(9, 5 + Math.floor(open * 4.99))); if (c) ctx.drawImage(c, Math.round(x - INVG_DW / 2), Math.round(y - INVG_DH));
}
function abDoorTag(d) {
  if (d.to === 'home') return [['GO HOME', '#ffe9c0', 8], ['your best stays', '#e0d8c8', 7]];
  if (d.to === 'merch') return [['MERCHANT FLOOR', '#ffd23f', 8.5], ['rest and shop', '#ffe9c0', 7]];
  const L = d.bs ? [[`WARDEN${d.bs.length > 1 ? 'S × ' + d.bs.length : ''}`, '#ff9a8a', 8.5], [(SPECIES[d.bs[0]] || {}).name || '', '#ffd8d0', 7]] : d.k ? [[TOWER_KINDS[d.k].name, '#ffffff', 8.5], [AB_KIND[d.k], '#e0d0ff', 7]] : [['CLIMB ON', '#ffffff', 8.5], [`floor ${GAME.world.rift.floor + 1}${towerBoss(GAME.world.rift.floor + 1) ? ': a Warden' : ''}`, '#e0d0ff', 7]];
  if (d.shr) L.push(['a blessing after it', '#ffd23f', 7]); return L;
}
function abItems(w, now, items) {
  const Rf = w.rift, p = w.player, touch = typeof TOUCH !== 'undefined' && TOUCH.on, say = (k, s) => (abNearBy(w) === k ? [[`${touch ? 'TALK' : 'Enter'}: ${s}`, '#ffffff', 7.5]] : []);
  if (Rf.doors) for (const d of Rf.doors) { const open = Math.min(1, (Rf.phT || 1e4) / 600); const dy = d.y || AB.doorY; items.push({ y: dy - 2, draw: () => { abDrawDoor(d.x, dy, open); worldTagLate(w, abDoorTag(d), d.x, dy + 17); } }); }
  const SA = Rf.sa || AB.shrineAt; if (Rf.sh) items.push({ y: SA.y, draw: () => { swShade(SA.x, SA.y - 2, 17, 6); swObj('039', 0, SA.x, SA.y, 0.62, Rf.sh === 1 ? 1 : 0.75); if (Rf.sh === 1) worldTagLate(w, [['A blessing waits', '#ffd23f', 8], ...say('shrine', 'choose')], SA.x, SA.y - 66); } });
  if (!Rf.m) return;
  const G = AB.npc.goddess, S = AB.npc.smith, Q = AB.npc.statue;
  items.push({ y: G.y, draw: () => { swShade(G.x, G.y, 11, 4); drawGoddessSprite('abyss', G.x, G.y, 1, now); worldTagLate(w, [[G.name, G.col, 8], ...say('goddess', 'gold level cards')], G.x, G.y - 50); } });
  items.push({ y: S.y, draw: () => { const B = D.npcs['104']; if (B) { swShade(S.x, S.y, 11, 4); const L = B.anims.idle[2] || B.anims.idle[0]; drawBankFrameF(B, L[Math.floor(now / 260) % L.length], S.x, S.y, { pal: 0 }); } worldTagLate(w, [[S.name, S.col, 8], ...say('smith', 'the Goldspark set')], S.x, S.y - 50); } });
  items.push({ y: Q.y, draw: () => { if (typeof abStatue === 'function' && abStatue(w, Q, now, say('statue', 'season board'))) return; swObj('039', 0, Q.x, Q.y, 0.62, 1); worldTagLate(w, [['Statue of the first', '#ffd23f', 8], ['waits for the first champion', '#e0d8c8', 7], ...say('statue', 'season board')], Q.x, Q.y - 66); } });
}
{ const base = drawSideShrines; drawSideShrines = (w, now, items) => { const r = base(w, now, items); if (abIn(w)) try { abItems(w, now, items); } catch (e) { if (!AB.warned) { AB.warned = true; AB.err = String(e && e.stack || e); console.warn('abyss', e); } } return r; }; }

// ---- THE SCREEN: shards under the floor's box, the blessings beside them, a word for a clean floor, and a soft fade through a gate
function abOverlay(w, now) {
  const Rf = w.rift, pr = GAME.profile, A = abOf(pr), x = VW / 2, y = 45, s = `${fmtN(A.sh)} / ${fmtN(AB.jewel)}`, js = A.jw ? `${A.jw}` : '', W = textW(s, 7.5) + 20 + (js ? textW(js, 7.5) + 18 : 0), pop = performance.now() - (AB.popT || -1e9) < 220;
  ctx.fillStyle = 'rgba(24,14,40,0.82)'; rrect(ctx, x - W / 2 - 4, y, W + 8, 14, 5); ctx.fill(); ctx.strokeStyle = hexA(AB.col, pop ? 1 : 0.55); ctx.lineWidth = 0.8; rrect(ctx, x - W / 2 - 3.6, y + 0.4, W + 7.2, 13.2, 5); ctx.stroke();
  iconCentered('items', goldIcon('shard'), x - W / 2 + 6, y + 7, 11); text(s, x - W / 2 + 14, y + 7.4, pop ? '#ffffff' : '#e8dcff', 7.5, 'left'); if (js) { iconCentered('items', goldIcon('jewel'), x + W / 2 - textW(js, 7.5) - 7, y + 7, 11); text(js, x + W / 2, y + 7.4, '#f0e4ff', 7.5, 'right'); }
  (Rf.bl || []).forEach((b, i, L) => { const Q = BLESS[b[0]], bx = x + (i - (L.length - 1) / 2) * 34, by = y + 24; ctx.fillStyle = 'rgba(24,14,40,0.82)'; rrect(ctx, bx - 15, by - 6.5, 30, 13, 5); ctx.fill(); ctx.strokeStyle = hexA(Q.col, 0.7); rrect(ctx, bx - 14.6, by - 6.1, 29.2, 12.2, 5); ctx.stroke(); text(Q.ic, bx - 6, by + 0.4, Q.col, 8); text(String(b[1]), bx + 7, by + 0.4, '#ffffff', 7.5); });
  const c = Rf.phT || 0; if (c < 2600 && Rf.ph === 'doors' && Rf.cleanN > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, (2600 - c) / 500); text(`CLEAN FLOOR · +${fmtN(Rf.cleanN)} shards`, x, y + ((Rf.bl || []).length ? 42 : 24), '#ffd23f', 9); ctx.restore(); }
  const f = performance.now() - (AB.fade || -1e9); if (f < 420) { ctx.save(); ctx.globalAlpha = 1 - f / 420; ctx.fillStyle = '#0c0816'; ctx.fillRect(0, 0, VW, VH); ctx.restore(); }
}
