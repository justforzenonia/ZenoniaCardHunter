'use strict';
// FIGHTS AND CARDS (2026-12-26, the 30 minute list, part 3: "Fights and cards"). After js/evening.js.
//   R35 AUTO        the hero hunts by itself: the ⚔ AUTO button (or ;). Any step of your own takes over; it rests after 5 minutes untouched
//   R34 TRICKS      each area has one trick of its own today: hoppers leap, splitters split, poppers go off after they fall, blinkers vanish
//   R40 POCKET      a five-minute dungeon: three rooms, a power after each, a boss. Pause menu, three full prizes a day
//   R43 MASTERY     a card grows the more you cast it: ten levels, +2% power each, for every card of that kind (pr.cardUse)
//   R45 ALBUM       a sticker for every card you ever owned, prizes for every ten (pr.album). Pause menu
//   R42 ON LOAN     after ten minutes of play, once a day: borrow one of three SSS+ cards for ten minutes (it sits on Q)
const huntPause = (id, title, sub, col, after, open) => { pauseRowAdd({ id, title, sub, col }, [{ after }, { after: 'journal' }]); const up = updatePause; updatePause = (game, m, dt) => { if (!m.view) { const i = pauseRowIdx(id); if (i >= 0) { const B = PAUSE_BTN(i), k = navInput(); if ((m.cur === i && k.ok) || clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; game.closeMenu(); open(game); return; } } } return up(game, m, dt); }; };

// ==== R35: AUTO
// (2026-12-26, the user: "auto overlaps pet icon": it sat on the pet's button and on the phone's stick. Now above the pet and the level slot, clear of both)
const AUTO = { on: false, box: { get x() { return TOUCH.on ? 150 : 102; }, y: VH - 82, w: 43, h: 24 }, see: 340, idle: 300000, low: 0.35, pot: 0, cast: 0, D: {}, lost: 0, used: {}, wait: 0, mixAt: 0, save: 3500 };
// (2026-12-26, the user: "auto is unlocked after 1 regression i want people to play normal first play through")
const autoOpen = g => !!(g && rgOn(g.profile));
const autoOk = g => autoOpen(g) && tripOut(g) && !g.menu && !g.world.player.dead && !g.world.player.driving && !(g.net && g.net.role === 'guest');
const autoFoe = (w, p) => { let b = null, bd = AUTO.see; for (const a of w.actors) { if (a.kind !== 'monster' || a.ally || a.pet || a.dead || a.dying || a.dummy || a.animalBody || (a.guardian && !a.chasing) || (a.autoSkip || 0) > performance.now()) continue; const d = Math.hypot(a.x - p.x, a.y - p.y) * (a.chasing ? 0.7 : 1); if (d < bd) { bd = d; b = a; } } return b; };
const autoLoot = (w, p) => { let b = null, bd = 130; for (const d of w.drops || []) { if (d.taken || (d.autoSkip || 0) > performance.now() || !['card', 'gear', 'coin', 'item'].includes(d.kind)) continue; const k = Math.hypot(d.x - p.x, d.y - p.y); if (k < bd) { bd = k; b = d; } } return b; };
// (2026-12-27, the user: "Auto stands still and doesnt walk around"): with nothing near, it walks: to the nearest monster of this area, or
// about it, keeping out of towns, other areas, black holes and stairs. What it can't reach in 3 s is left alone for a while.
function autoRoam(w, p, dt) {
  const R = AUTO.R, now = performance.now(), ow = w.overworld && !w.interior, area = ow ? regionIndexAt(p.x) : -1; R.t -= dt; R.look -= dt;
  const okAt = (x, y) => { const B = w.bounds; return !(B && (x < B.x0 + 16 || x > B.x1 - 16 || y < B.y0 + 24 || y > B.y1 - 10)) && !w.blocked(x, y) && !(ow && (inTown(x) || regionIndexAt(x) !== area)) && !(w.caves || []).some(c => Math.hypot(c.x - x, c.y - y) < 90) && !(w.portals || []).some(c => Math.hypot(c.x - x, c.y - y) < 60) && !(w.map && w.map.rcStairs && Math.hypot(w.map.rcStairs.x - x, w.map.rcStairs.y - y) < 40); };
  // a monster further off, in the same area
  if (R.look <= 0) { R.look = 1200; let b = null, bd = 1100; for (const a of w.actors) { if (a.kind !== 'monster' || a.ally || a.pet || a.dead || a.dying || a.dummy || a.animalBody || a.guardian || (a.autoSkip || 0) > now || (ow && (inTown(a.x) || regionIndexAt(a.x) !== area))) continue; const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < bd) { bd = d; b = a; } } if (b) { R.foe = b; R.goal = { x: b.x, y: b.y }; R.t = 5000; } else R.foe = null; }
  if ((R.at -= dt) <= 0) { const moved = Math.hypot(p.x - R.x, p.y - R.y); R.at = 700; if (R.goal && moved < 8) { if (R.foe) R.foe.autoSkip = now + 8000; R.goal = R.foe = null; R.a += 1.6 + Math.random() * 1.6; } R.x = p.x; R.y = p.y; }
  if (R.goal && (R.t <= 0 || Math.hypot(R.goal.x - p.x, R.goal.y - p.y) < 18)) R.goal = null;
  for (let k = 0; !R.goal && k < 24; k++) { const a = R.a + (Math.random() - 0.5) * (0.9 + k * 0.25), d = 110 + Math.random() * 130 - k * 2, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * 0.7; if (okAt(x, y)) { R.goal = { x, y }; R.a = a; R.t = 7000; } }
  return R.goal ? invPathDir(w, p, R.goal, R.D) : null;
}
// the target it walks to, watched: no nearer for 3 s and not in reach means it can't get there
function autoReach(T0, d, near, dt) {
  const C = AUTO.C; if (C.T !== T0) { C.T = T0; C.best = d; C.t = 0; return; } if (d < C.best - 6 || d <= near) { C.best = Math.min(C.best, d); C.t = d <= near && near > 20 ? 0 : C.t + (d <= near ? dt : 0); if (d > near) C.t = 0; } else C.t += dt;
  if (C.t > 3000) { T0.autoSkip = performance.now() + 8000; C.T = null; }
}
function autoSet(g, on, why) { AUTO.on = on; AUTO.D = {}; AUTO.R = { t: 0, look: 0, at: 700, x: 0, y: 0, a: Math.random() * 6.28, goal: null, foe: null, D: {} }; AUTO.C = {}; AUTO.lost = 0; if (why) g.toast(why, on ? '#a8f0b0' : '#c9c1a8'); }
// (2026-12-27, the user: "Auto mode doesnt use all the skills doesnt use layer or level card"): Q, E and R, the level card and the Layer (or the Ki
// in its place) take turns, the one rested longest first. One it lacks the MP for is saved up for, AUTO.save ms at most, so a dear spell gets its turn.
// While Layered it picks every rested card at once and layers them; the fusion card joins by itself as always.
function autoCast(g, w, p, foe, out) {
  if (p.hushT > 0 || p.stun > 0 || p.state === 'down' || p.state === 'hurt') return; const pr = g.profile, U = AUTO.used, now = performance.now(), face = () => { p.dir = dirTo(foe.x - p.x, foe.y - p.y); }, did = (k, ms) => { U[k] = now; AUTO.wait = 0; AUTO.cast = ms; };
  const rest = [0, 1, 2].filter(i => p.spells[i] && !(p.cds[i] > 0));
  if (p.transcend > 0) {
    if ((p.layeredT || 0) <= 0) {
      if (layeredPicks(p).length) { face(); out.layer = true; did('mix', 900); return; }
      if (!AUTO.mixAt) AUTO.mixAt = now; const all = p.spells.filter(Boolean).length;
      if (rest.length && (rest.length === all || now - AUTO.mixAt > 2500 || p.transcend < 2500)) { AUTO.mixAt = 0; p.selReq = [0, 1, 2].map(i => rest.includes(i)); AUTO.cast = 250; return; }
    }
  } else AUTO.mixAt = 0;
  const L = [], c = typeof lvCard === 'function' ? lvCard(pr) : null, lv = c && cardSpell(c);
  if (lv && now >= LV.readyAt) L.push({ k: 'lv', mp: lv.mp, go: () => { face(); lvCast(g, w, p); } });
  if (!(p.transcend > 0)) {
    for (const i of rest) L.push({ k: 's' + i, mp: p.spells[i].mp, go: () => { face(); out.spell = [i === 0, i === 1, i === 2]; } });
    if (unlocked(pr, 'layer') && (kiPicked(pr) ? (p.chi || 0) >= CHI.need && !(p.chiT > 0) && !(p.kiCharge > 0) : !((p.layerCd || 0) > 0))) L.push({ k: 'layer', mp: 0, go: () => { out.layer = true; } });
  }
  const can = q => p.mp >= Math.min(p.maxMp, q.mp + (q.mp ? p.maxMp * 0.1 : 0)); L.sort((a, b) => (U[a.k] || 0) - (U[b.k] || 0));
  let q = L[0]; if (!q) return; if (!can(q)) { if (!AUTO.wait) AUTO.wait = now; if (now - AUTO.wait < AUTO.save) return; q = L.find(can); if (!q) return; }
  q.go(); did(q.k, 900);
}
function autoInput(g, w, p, inp, dt) {
  // (your own hands first: any step, blow or card of yours plays as it is)
  if (inp.mx || inp.my || inp.atk || inp.fusion || inp.layer || inp.block || (inp.spell && inp.spell.some(Boolean))) return inp;
  if (performance.now() - STAY.at > AUTO.idle) { autoSet(g, false, 'AUTO is resting: five minutes with nobody at the keys'); return inp; }
  AUTO.pot -= dt; AUTO.cast -= dt; if (p.hp < p.maxHp * AUTO.low && AUTO.pot <= 0) { AUTO.pot = 4000; const q = quickPotion(g.profile); if (q) useBeltEntry(g, q); else if (p.hp < p.maxHp * 0.2) { autoSet(g, false, 'AUTO stopped: you are hurt and out of potions'); return inp; } }
  const C = CLASSES[g.profile.cls] || {}, far = C.style === 'mage' || C.style === 'bow' ? 95 : 26, foe = autoFoe(w, p), loot = autoLoot(w, p), fd = foe ? Math.hypot(foe.x - p.x, foe.y - p.y) : 1e9, out = { ...inp, spell: [false, false, false] };
  const T0 = loot && fd > 70 ? loot : foe; if (!AUTO.R) autoSet(g, true); if (!T0) { const q = p.state === 'free' ? autoRoam(w, p, dt) : null; if (q) { out.mx = q.x; out.my = q.y; } return out; }
  const dx = T0.x - p.x, dy = T0.y - p.y, d = Math.hypot(dx, dy);
  autoReach(T0, d, T0 === foe ? far + 14 : 12, dt);
  if (T0 !== foe || d > far || Math.abs(dy) > (far > 50 ? 40 : 16)) { const q = d > 40 ? invPathDir(w, p, T0, AUTO.D) : { x: Math.abs(dx) > 5 ? Math.sign(dx) : 0, y: Math.abs(dy) > 5 ? Math.sign(dy) : 0 }; out.mx = q.x; out.my = q.y; }
  if (T0 === foe && d < far + 8) { p.dir = dirTo(dx, dy); out.atk = Math.floor(performance.now() / 90) % 2 === 0; }
  if (foe && fd < 130 && AUTO.cast <= 0) autoCast(g, w, p, foe, out);
  return out;
}
{ const base = stepWorld; stepWorld = (w, dt, inputFor) => { const g = window.GAME; if (!AUTO.on || !g || w !== g.world || !autoOk(g)) return base(w, dt, inputFor); return base(w, dt, a => (a === w.player && a.duelLive !== true ? autoInput(g, w, a, inputFor(a) || NO_INPUT, dt) : inputFor(a))); }; }
function autoDraw(g, now) { const B = AUTO.box, on = AUTO.on; rgPlate(B.x, B.y, B.w, B.h, on ? '#8fffb0' : 'rgba(232,190,100,0.75)', on ? '#1c6a3a' : '#3a2a1c', on ? '#0e3a20' : '#1a120a'); text('⚔ AUTO', B.x + B.w / 2, B.y + 9, '#ffffff', 8); text(on ? 'ON' : TOUCH.on ? 'OFF' : 'OFF [;]', B.x + B.w / 2, B.y + 18, on ? '#b8ffd0' : '#e8d8b8', 7); }
const autoShown = g => !!(g && autoOpen(g) && g.scene === 'world' && !g.menu && g.world && tripOut(g) && !eveBare(g) && !(g.net && g.net.role === 'guest'));

// ==== R34: TRICKS. One in five common monsters of an area plays the area's trick of the day (none in some areas)
const TRICK = { chance: 0.2, minLv: 4, kinds: { hopper: ['Hopping', 'Hoppers leap at you. Step aside, then strike'], splitter: ['Splitting', 'Splitters break into two small ones when they fall'], popper: ['Popping', 'Poppers go off a moment after they fall. Step back!'], blinker: ['Blinking', 'Blinkers vanish when hurt and turn up behind you'] }, order: ['hopper', null, 'splitter', 'popper', null, 'blinker'] };
const trickOf = i => TRICK.order[(((i * 7 + jrnDay()) % TRICK.order.length) + TRICK.order.length) % TRICK.order.length];
function trickRoll(g, w, m) {
  if (m.trick !== undefined) return m.trick; m.trick = null; const i = regionIndexAt(m.x);
  if ((g.profile.lv || 1) < TRICK.minLv || m.boss || m.ally || m.pet || m.miniBoss || m.guardian || m.eve || m.shiny || m.giant || m.elite || m.horde || m.hunter || m.animalBody || m.dummy || m.netOf || m.foeRole || m.fcRoll || m.bsTag || inTown(m.x) || i < 0) return null;
  const k = trickOf(i); if (k && Math.random() < TRICK.chance) { m.trick = k; m.label = `${TRICK.kinds[k][0]} ${(SPECIES[m.sp] || {}).name || 'Monster'}`; } return m.trick;
}
{ const base = monsterAI; monsterAI = (world, m, dt) => {
  const g = window.GAME; if (g && g.world === world && world.overworld && !world.interior && !stayGuest(g)) {
    const k = trickRoll(g, world, m), p = world.player;
    if (k && p && !p.dead) { const d = Math.hypot(p.x - m.x, p.y - m.y);
      if (d < 150 && !(g.profile.trickSeen || {})[k] && !p.duelLive) { (g.profile.trickSeen = g.profile.trickSeen || {})[k] = 1; g.toast(TRICK.kinds[k][1], '#ffd0a0'); }
      if (k === 'hopper') {
        if (m.hop) { m.hop.t += dt; const H = m.hop, q = Math.min(1, (H.t - 420) / 480); if (H.t < 420) { m.vx = m.vy = 0; return; } const x = H.x0 + (H.x1 - H.x0) * q, y = H.y0 + (H.y1 - H.y0) * q; if (!world.blocked(x, y, m)) { m.x = x; m.y = y; } m.z = Math.sin(q * Math.PI) * 34; if (q >= 1) { m.z = 0; m.hop = null; m.hopT = rand(3200, 5200); world.rings.push({ x: m.x, y: m.y, r: 24, t: 0, col: '#ffb070' }); if (Math.hypot(p.x - m.x, (p.y - m.y) * 1.3) < 24 && !(p.z > 6)) dealDamage(world, m, p, { base: m.atk * 1.2, push: 60 }); } return; }
        m.hopT = (m.hopT == null ? rand(800, 2600) : m.hopT) - dt; if (m.hopT <= 0 && d > 34 && d < 120 && m.state === 'free' && !(m.stun > 0)) { m.hop = { t: 0, x0: m.x, y0: m.y, x1: p.x, y1: p.y }; world.rings.push({ x: p.x, y: p.y, r: 24, t: -200, col: '#ff7050' }); return; }
      }
      if (k === 'blinker') { m.blT = (m.blT || 0) - dt; if (m.blHp == null) m.blHp = m.hp; if (m.hp < m.blHp - m.maxHp * 0.2 && m.blT <= 0 && m.state !== 'air' && m.hp > 0) { const v = DV[p.dir] || [0, 1], q = findOpen(world, p.x - v[0] * 34, p.y - v[1] * 30); world.rings.push({ x: m.x, y: m.y, r: 16, t: 0, col: '#c8a0ff' }, { x: q.x, y: q.y, r: 16, t: 0, col: '#c8a0ff' }); m.x = q.x; m.y = q.y; m.blT = 3500; m.stun = Math.max(m.stun || 0, 350); } m.blHp = Math.min(m.blHp, m.hp); }
    } }
  return base(world, m, dt);
}; }
function trickKill(g, w, m) {
  if (m.trick === 'splitter') for (const s of [-1, 1]) { const q = findOpen(w, m.x + s * 14, m.y + 2), c = makeMonster(m.sp, m.tier || 0, q.x, q.y); Object.assign(c, { region: m.region, area: m.area, home: { x: q.x, y: q.y }, trick: null, foeRole: null, fcRoll: false, scale: (m.scale || 1) * 0.65, label: `Small ${(SPECIES[m.sp] || {}).name || ''}`, invuln: 350, noDrop: true }); c.maxHp = c.hp = Math.max(1, Math.round(c.maxHp * 0.3)); c.atk *= 0.5; w.actors.push(c); w.rings.push({ x: q.x, y: q.y, r: 12, t: 0, col: '#a8f0b0' }); }
  if (m.trick === 'popper') { const x = m.x, y = m.y, atk = m.atk, R = 42; for (let i = 0; i < 3; i++) w.rings.push({ x, y, r: R, t: -i * 280, col: i === 2 ? '#ff4030' : '#ffb040' }); w.timers.push({ t: 900, fn: () => { const p = w.player; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; w.particles.push({ x, y: y - 6, vx: Math.cos(a) * 90, vy: Math.sin(a) * 60 - 30, t: 0, life: 420, col: i % 2 ? '#ffb040' : '#ff5030' }); } w.shake = Math.max(w.shake || 0, 2); if (p && !p.dead && Math.hypot(p.x - x, (p.y - y) * 1.3) < R) dealDamage(w, m, p, { base: atk * 1.5, push: 90 }); } }); }
}

// ==== R40: THE POCKET DUNGEON, on the Survival Rift's world (rifts.js) like the Tower, with w.rift.pocket set
const PKT = { ms: 300000, rooms: 3, each: 7, prizes: 3, col: '#9fe8ff', tint: '#2a5a7a' };
const pktDay = pr => { const J = jrnRec(pr); J.pkt = J.pkt || 0; return J; };
function enterPocket(g) {
  const pr = g.profile, outside = g.world; if (!outside || g.scene !== 'world' || !outside.overworld || netShared(g) || !outside.player || outside.player.dead || outside.player.duelLive) { g.toast(g.net ? 'The pocket dungeon is for one hunter alone' : 'Step outside first', '#ffb0a0'); return false; }
  if (outside.interior) { g.toast('Step outside first', '#ffb0a0'); return false; }
  const p = outside.player, z = clamp((pr.daily && pr.daily.zone) || 0, 0, ZONES.length - 1), L = REGIONS.filter(r => r.zone === z && r.map !== 'z3m' && regMap(r) && regMap(r).spawn), R = L[Math.floor(Math.random() * L.length)] || REGIONS.find(r => r.zone === 0), M = regMap(R), w = mapWorld(R.map), from = { x: p.x, y: p.y }, [sx, sy] = M.spawn;
  if (p.driving) { p.driving = g.vehOn = null; } w.rift = { pocket: true, zone: z, t: PKT.ms, room: 0, left: 0, spawnT: 0, gap: 900, kills: 0 }; w.name = 'Pocket Dungeon'; w.bg = tintCanvas(w.bg, PKT.tint);
  const party = outside.actors.filter(a => a === p || (a.ally && a.owner === p)); outside.actors = outside.actors.filter(a => !party.includes(a));
  for (const a of party) { a.x = sx + (a === p ? 0 : rand(-14, 14)); a.y = sy + (a === p ? 0 : 10); a.vx = a.vy = 0; a.state = 'free'; setAnim(a, 'idle', true); w.actors.push(a); }
  w.player = p; w.portals = []; w.from = from; w.onKill = m => { onMonsterKill(g, w, m); w.rift.kills++; }; w.onPlayerDown = () => { g.toast('The pocket dungeon folds up and drops you outside', '#ff8a8a'); w.leaveT = 1600; w.rift.failed = true; if (!netShared(g)) g.eveRetry = { name: 'the pocket dungeon', again: () => enterPocket(g), at: performance.now() }; };
  g.outside = outside; g.world = w; w.flash = { t: 0, dur: 700, col: PKT.col }; g.toast('POCKET DUNGEON: three rooms and a boss, five minutes', PKT.col); return true;
}
function pktSpawn(w, boss) {
  const p = w.player, Rf = w.rift, Z = ZONES[Rf.zone], M = w.map, slot = (Rf.slot = (Rf.slot || 0) + 1), pool = Z.mobs.filter(id => D.monsters[id]);
  for (let k = 0; k < 60; k++) { const a = k < 6 ? slot * 2.4 + k * 0.3 : Math.random() * 6.283, d = rand(90, 165), x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * 0.7; if (x < T || y < T * 2 || x > (M.w - 1) * T || y > (M.h - 1) * T || !mapReach(M, x, y) || w.blocked(x, y)) continue;
    const m = makeMonster(boss ? pool.slice().sort((q, r) => SPECIES[r].hp - SPECIES[q].hp)[0] : pick(pool), Math.min(9, Z.ranks[0] + (boss ? 2 : Rf.room > 1 ? 1 : 0)), x, y); Object.assign(m, { home: { x, y }, aggro: true, trick: null, dir: dirTo(p.x - x, p.y - y) });
    if (boss) { Object.assign(m, { boss: true, heavy: true, scale: 1.8, label: 'Keeper of the Pocket' }); m.maxHp = m.hp = Math.round(m.maxHp * 7); giveWildKit(m); } w.actors.push(m); w.rings.push({ x, y, r: boss ? 40 : 14, t: 0, col: PKT.col }); return m; }
  return null;
}
function pktTick(g, w, dt) {
  const Rf = w.rift; if (Rf.failed || Rf.done) return; const alive = w.actors.filter(a => a.kind === 'monster' && !a.ally && !a.dead).length; Rf.t -= dt; if (Rf.t <= 0) { Rf.failed = true; w.leaveT = 1200; g.toast('Time is up. The pocket dungeon closes', '#ff8a8a'); return; }
  if (Rf.gap > 0) { Rf.gap -= dt; if (Rf.gap > 0 || g.menu) { if (Rf.gap <= 0) Rf.gap = 1; return; } if (Rf.power) { Rf.power = false; Rf.gap = 700; tripGive(g, true); return; } Rf.room++; Rf.left = Rf.room > PKT.rooms ? 1 : PKT.each; Rf.spawnT = 0; floatText(w, w.player.x, w.player.y - 58, Rf.room > PKT.rooms ? 'THE KEEPER' : `ROOM ${Rf.room} OF ${PKT.rooms}`, PKT.col, 12); return; }
  if (Rf.left > 0) { if ((Rf.spawnT -= dt) <= 0) { Rf.spawnT = 220; if (pktSpawn(w, Rf.room > PKT.rooms)) Rf.left--; } return; } if (alive) return;
  if (Rf.room > PKT.rooms) { Rf.done = true; pktPrize(g, w); w.leaveT = 3200; return; } const p = w.player; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.25); p.mp = Math.min(p.maxMp, p.mp + p.maxMp * 0.4); Rf.gap = 900; Rf.power = tripOf(g).L.length <= TRIP_POWERS.length - 3;
}
function pktPrize(g, w) {
  const pr = g.profile, Rf = w.rift, Z = ZONES[Rf.zone], J = pktDay(pr), full = J.pkt < PKT.prizes, quick = Rf.t > PKT.ms - 180000, used = PKT.ms - Rf.t; J.pkt++; for (const d of w.drops) if (['card', 'gear', 'goods', 'item'].includes(d.kind)) g.pickup(d); w.drops = [];
  const gold = 400 * (Rf.zone + 1) + (pr.lv || 1) * 10; pr.gold = (pr.gold || 0) + gold; g.gainExp(killExp(Z.ranks[1]) * 8); const got = [`+${gold} G`];
  if (full) { const c = rwCard(Z.mobs.filter(id => D.monsters[id]), Math.min(9, Z.ranks[1] + (quick ? 2 : 1))); g.pickup({ kind: 'card', item: c, force: true }); pr.coins = (pr.coins || 0) + 3; got.push('+3 coins', `${cardName(c)} (${RANKS[c.tier]})`); }
  const best = !pr.pktBest || used < pr.pktBest; if (best) pr.pktBest = Math.round(used); const mm = Math.floor(used / 60000), ss = Math.floor(used / 1000) % 60;
  g.goalCard = { at: performance.now(), head: 'POCKET DUNGEON CLEARED', title: `${mm}:${String(ss).padStart(2, '0')}${best ? ' · your best time' : ''}`, show: 5200, calmExempt: true, lines: [got.join(' · '), full ? (quick ? 'Under three minutes: the card is a rank better' : `${Math.max(0, PKT.prizes - J.pkt)} more full prizes today`) : 'Full prizes are back tomorrow'] }; try { fgoalChime(JRN.notes); } catch (e) {} g.save();
}
{ const base = updateRift; updateRift = (game, w, dt) => { if (!w.rift || !w.rift.pocket) return base(game, w, dt); w.actors = w.actors.filter(a => !a.remove); pktTick(game, w, dt); collectDrops(game, w, dt); updateProps(w, dt); if (w.leaveT != null) { w.leaveT -= dt; if (w.leaveT <= 0) exitRift(game); } }; }
{ const base = drawRiftOverlay; drawRiftOverlay = (w, now) => { if (!w.rift || !w.rift.pocket) return base(w, now); const Rf = w.rift, t = Math.max(0, Rf.t), x = VW / 2, n = Rf.left + w.actors.filter(a => a.kind === 'monster' && !a.ally && !a.dead).length; rgPlate(x - 76, 7, 152, 36, PKT.col, '#1c3a4c', '#0c1a24'); text(Rf.done ? 'CLEARED!' : Rf.room > PKT.rooms ? 'THE KEEPER' : `ROOM ${Math.max(1, Rf.room)} OF ${PKT.rooms}`, x, 16, '#d8f4ff', 8); text(`${Math.floor(t / 60000)}:${String(Math.floor(t / 1000) % 60).padStart(2, '0')}`, x, 31, t < 30000 ? '#ff9a8a' : '#ffffff', 13); text(`${n} left`, x + 68, 33, '#d8f4ff', 7.5, 'right'); }; }
// (its own clock stands where the day's clock and the event line are)
const inPocket = () => { const g = window.GAME; return !!(g && g.world && g.world.rift && g.world.rift.pocket); };
{ const base = drawClock; drawClock = (...a) => (inPocket() ? undefined : base(...a)); }
{ const base = gevHud; gevHud = (...a) => (inPocket() ? undefined : base(...a)); }
huntPause('pocket', 'POCKET DUNGEON', 'Five minutes: three rooms, a boss, a sure card', PKT.col, 'wish', g => { const n = pktDay(g.profile).pkt, b = g.profile.pktBest; zAsk({ title: 'POCKET DUNGEON', name: 'Three rooms and a boss in five minutes', lines: [n < PKT.prizes ? `Full prizes left today: ${PKT.prizes - n}` : 'Full prizes are back tomorrow. Gold and EXP still pay', b ? `Your best time: ${Math.floor(b / 60000)}:${String(Math.floor(b / 1000) % 60).padStart(2, '0')}` : 'Under three minutes makes the card a rank better'], yes: 'ENTER', no: 'LATER', col: PKT.col, onYes: () => enterPocket(g) }); });

// ==== R43: MASTERY. Casts are counted by the card's kind, so fusing, ranking up or selling one never loses it
const MAST = { at: [15, 40, 90, 170, 300, 480, 720, 1050, 1500, 2100], k: 0.02, col: '#ffb8e8' };
const mastLv = n => { let l = 0; while (l < MAST.at.length && n >= MAST.at[l]) l++; return l; };
const mastOf = (pr, sp) => mastLv(((pr && pr.cardUse) || {})[sp] || 0);
{ const base = castSpell; castSpell = (world, a, sp, ...r) => { const g = window.GAME, pr = g && g.profile, mine = pr && g.world === world && a === world.player && a.castSlot != null && sp && sp.sp && !sp.loan && !world.train; const out = base(world, a, sp, ...r);
  if (mine) { const U = pr.cardUse = pr.cardUse || {}, l0 = mastLv(U[sp.sp] || 0); U[sp.sp] = (U[sp.sp] || 0) + 1; const l1 = mastLv(U[sp.sp]); if (l1 > l0) { g.toast(`${(SPECIES[sp.sp] || {}).name || 'Your card'}: mastery ${l1} · +${Math.round(l1 * MAST.k * 100)}% power`, MAST.col); try { fgoalChime([784, 988]); } catch (e) {} } } return out; }; }
{ const base = spellMult; spellMult = (a, sp, ...r) => { const m = base(a, sp, ...r), g = window.GAME; return g && g.world && a === g.world.player && sp && sp.sp ? m * (1 + mastOf(g.profile, sp.sp) * MAST.k) : m; }; }
{ const base = drawCardPopup; drawCardPopup = (game, m, c, now) => { const r = base(game, m, c, now); try { if (c && !c.fusion && !c.hl && SPECIES[c.sp] && SPECIES[c.sp].spell) { const n = (game.profile.cardUse || {})[c.sp] || 0, l = mastLv(n), nx = MAST.at[l], s = `Mastery ${l}${l ? ` · +${Math.round(l * MAST.k * 100)}% power` : ''}${nx ? ` · ${n}/${nx} casts` : ' · the most there is'}`, W = textW(s, 8) + 18, x = POP.x + POP.W / 2, y = POP.y + POP.H + 10; ctx.fillStyle = 'rgba(12,8,20,0.9)'; rrect(ctx, x - W / 2, y - 8, W, 16, 5); ctx.fill(); ctx.strokeStyle = MAST.col; ctx.lineWidth = 0.8; ctx.stroke(); text(s, x, y + 0.5, '#ffffff', 8); } } catch (e) {} return r; }; }

// ==== R45: THE STICKER ALBUM. Every kind of card you have ever held; a page for each land, then the Arcana. Ten stickers, one prize
const ALB = { per: 12, col: '#ffe08a' };
const albPages = () => { if (ALB.P) return ALB.P; const P = [], used = new Set(); for (let z = 0; z < ZONES.length; z++) { const L = setMobs(z).filter(s => !used.has(s) && SPECIES[s]); L.forEach(s => used.add(s)); for (let i = 0; i < L.length; i += ALB.per) P.push({ name: ZONES[z].name, L: L.slice(i, i + ALB.per) }); } for (let i = 0, n = 1; i < ARCANA_CARDS.length; i += ALB.per, n++) P.push({ name: `Arcana ${n}`, L: ARCANA_CARDS.slice(i, i + ALB.per) }); return (ALB.P = P); };
const albAll = () => albPages().reduce((s, P) => s + P.L.length, 0), albHave = pr => { const A = pr.album || {}; let n = 0; for (const P of albPages()) for (const s of P.L) if (A[s]) n++; return n; };
function albScan(g, quiet) { const pr = g.profile, A = pr.album = pr.album || {}, all = new Set(albPages().flatMap(P => P.L)), fresh = []; for (const s of setOwned(pr)) if (all.has(s) && !A[s]) { A[s] = 1; fresh.push(s); } if (!fresh.length) return; pr.albNew = [...(pr.albNew || []), ...fresh].slice(-24); const n = albHave(pr); if (pr.albPaid == null) { pr.albPaid = 0; } const due = Math.floor(n / 10) - pr.albPaid; if (due > 0 && !quiet) g.toast(`Sticker album: ${n} stickers · a prize waits (pause menu)`, ALB.col); }
const albumMenu = () => ({ type: 'album', page: 0, t: 0 }), ALB_PRIZE = { x: VW / 2 - 90, y: 300, w: 180, h: 22 }, ALB_PG = d => ({ x: d < 0 ? 44 : VW - 88, y: 300, w: 44, h: 22 });
MAIN_MENU_UPDATE.album = (g, m, dt) => { m.t += dt; if (m.t < 200) return; const k = navInput(), n = albPages().length, pr = g.profile, due = Math.floor(albHave(pr) / 10) - (pr.albPaid || 0); if (k.back) { pr.albNew = []; g.closeMenu(); return; }
  if (k.l) m.page = (m.page + n - 1) % n; if (k.r) m.page = (m.page + 1) % n; for (const d of [-1, 1]) { const B = ALB_PG(d); if (clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; m.page = (m.page + n + d) % n; } }
  if (due > 0 && (k.ok || clicked(ALB_PRIZE.x, ALB_PRIZE.y, ALB_PRIZE.w, ALB_PRIZE.h))) { mouse.click = false; pr.albPaid = (pr.albPaid || 0) + 1; const lv = pr.albPaid; pr.coins = (pr.coins || 0) + 5; pr.gold = (pr.gold || 0) + 500 * lv; g.toast(`Prize ${lv}: +5 summon coins · +${(500 * lv).toLocaleString()} G`, ALB.col); try { fgoalChime(JRN.notes); } catch (e) {} g.save(); } };
MAIN_MENU_DRAW.album = (g, m, now) => { const pr = g.profile, A = pr.album || {}, P = albPages()[m.page], have = albHave(pr), due = Math.floor(have / 10) - (pr.albPaid || 0), got = P.L.filter(s => A[s]).length; ctx.fillStyle = 'rgba(16,10,6,0.95)'; ctx.fillRect(0, 0, VW, VH); goldTitle('STICKER ALBUM', VW / 2, 22, 15, now); text(`${P.name} · ${got} of ${P.L.length}`, VW / 2, 42, '#ffffff', 9); text(`${have} of ${albAll()} stickers`, VW - 44, 22, '#ffe9a8', 8, 'right'); text(`Page ${m.page + 1} of ${albPages().length}`, 44, 22, '#ffe9a8', 8, 'left');
  P.L.forEach((s, i) => { const B = { x: 44 + (i % 6) * 93, y: 56 + Math.floor(i / 6) * 118, w: 87, h: 112 }, on = !!A[s], nu = on && (pr.albNew || []).includes(s); ctx.fillStyle = on ? '#7a5230' : 'rgba(255,240,210,0.07)'; rrect(ctx, B.x, B.y, B.w, B.h, 6); ctx.fill(); ctx.strokeStyle = on ? '#ffe0a0' : 'rgba(255,240,210,0.35)'; ctx.lineWidth = 1; if (!on) ctx.setLineDash([4, 3]); rrect(ctx, B.x + 0.5, B.y + 0.5, B.w - 1, B.h - 1, 6); ctx.stroke(); ctx.setLineDash([]); if (on) { ctx.fillStyle = '#f4ead0'; rrect(ctx, B.x + 6, B.y + 6, B.w - 12, 74, 4); ctx.fill(); }
    ctx.save(); if (!on) { ctx.filter = 'brightness(0)'; ctx.globalAlpha = 0.45; } monsterPreview(s, B.x + 12, B.y + 10, B.w - 24, 66, 0, now, 'idle', 2); ctx.restore(); const nm = on ? SPECIES[s].name : '?'; text(nm, B.x + B.w / 2, B.y + 96, '#ffffff', fitSize(nm, B.w - 8, 8.5, 7)); if (nu) text('NEW', B.x + B.w - 8, B.y + 13, '#ffd23f', 8, 'right'); });
  for (const d of [-1, 1]) popupButton({ ...ALB_PG(d), label: d < 0 ? '◀' : '▶', col: '#ffd27a' }, now); popupButton({ ...ALB_PRIZE, label: due > 0 ? `TAKE PRIZE  (${due})` : `Next prize at ${((pr.albPaid || 0) + 1) * 10} stickers`, primary: due > 0, col: due > 0 ? '#ffd27a' : '#c9c1a8' }, now); };
huntPause('album', 'STICKER ALBUM', 'Every card you ever held, and prizes', ALB.col, 'pocket', g => { albScan(g, true); g.openMenu(albumMenu()); });

// ==== R42: ON LOAN. pr.tonight.loan = { sp, ms }: it takes Q's place for ten minutes in the world; your own card comes back by itself
const LOAN = { from: 600000, ms: 600000, col: '#c8f0ff' };
const loanOf = pr => { const J = jrnRec(pr); return J.loan && J.loan.ms > 0 ? J.loan : null; }, loanDue = pr => { const J = jrnRec(pr); return J.ms >= LOAN.from && !J.loan; };
function loanAsk(g) { const own = setOwned(g.profile), L = shuffled3(ARCANA_CARDS.filter(s => SPECIES[s] && SPECIES[s].spell && !SPECIES[s].spell.sup && !own.has(s))).map(sp => { const s = cardSpell(makeCard(sp, 9)); return { sp, name: SPECIES[sp].name, d: SPECIES[sp].spell.short || `${ELEMENTS[s.el].name} · ${ARCH[s.arch] ? ARCH[s.arch].name : 'Arcana'}`, col: LOAN.col, pay: 'SSS+ for 10 minutes' }; }); if (L.length === 3) g.openMenu(pick3Menu('loan', L)); else { jrnRec(g.profile).loan = { sp: ARCANA_CARDS[0], ms: 0 }; g.toast('You own every card she could lend you', LOAN.col); } }
function loanTick(g, dt) { const pr = g.profile, Q = loanOf(pr), p = g.world.player; if (!Q) { if (p.spells && p.spells[0] && p.spells[0].loan) g.refreshPlayer(); return; } if (!p.spells || g.world.train) return; if (!p.spells[0] || p.spells[0].loan !== Q.sp) { const s = cardSpell(makeCard(Q.sp, 9)); s.loan = Q.sp; p.spells = [s, p.spells[1], p.spells[2]]; } if (tripOut(g)) { Q.ms -= dt; if (Q.ms <= 0) { Q.ms = 0; g.refreshPlayer(); g.toast(`${SPECIES[Q.sp].name} goes back to the goddess. Wish for it, and it may come to stay`, LOAN.col); g.save(); } } }

// ==== the lines, taps and ticks
function huntPill(g) { const pr = g.profile, Q = loanOf(pr); if (Q) return [`On loan: ${SPECIES[Q.sp].name} ${Math.floor(Q.ms / 60000)}:${String(Math.floor(Q.ms / 1000) % 60).padStart(2, '0')}`, LOAN.col]; return loanDue(pr) ? ['✦ Borrow an SSS+ card', LOAN.col] : null; }
{ const base = drawQuestTracker; drawQuestTracker = (game, now) => { const r = base(game, now); try { if (autoShown(game)) autoDraw(game, now); } catch (e) {} return r; }; }
{ const base = onMonsterKill; onMonsterKill = function (game, w, m, ...r) { const out = base.call(this, game, w, m, ...r); try { if (m && m.trick && !m.ally && !stayGuest(game)) trickKill(game, w, m); } catch (e) { console.warn('trick', e); } return out; }; }
{ const base = GAME.pickup; GAME.pickup = function (d, ...r) { const out = base.call(this, d, ...r); try { if (d && d.kind === 'card' && this.profile) albScan(this); } catch (e) {} return out; }; }
{ const uw = updateWorldScene; updateWorldScene = dt => { const g = window.GAME;
  try { if (g && g.profile && g.scene === 'world' && g.world && g.world.player) {
    if (AUTO.on && !autoOpen(g)) autoSet(g, false); if (autoShown(g) && !g.profile.autoSaid) { g.profile.autoSaid = 1; g.toast('AUTO is open: your hero can hunt by itself now', '#a8f0b0'); g.save(); }
    if (autoShown(g)) { const B = AUTO.box; if (clicked(B.x, B.y, B.w, B.h) || hit('Semicolon')) { mouse.click = false; autoSet(g, !AUTO.on, AUTO.on ? 'AUTO off' : 'AUTO on: your hero hunts. Move to take over'); } } else if (AUTO.on && !g.menu && !tripOut(g)) autoSet(g, false, 'AUTO off: you are home');
    if (!stayGuest(g)) loanTick(g, dt); const R = TRIP.loan; if (R && !g.menu && performance.now() - TRIP.at < 250 && clicked(R.x, R.y, R.w, R.h) && loanDue(g.profile)) { mouse.click = false; loanAsk(g); }
  } } catch (e) { if (!huntPill.warned) { huntPill.warned = true; console.warn('hunt', e); } }
  return uw(dt); }; }
