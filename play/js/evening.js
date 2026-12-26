'use strict';
// THE NEXT HALF HOUR (2026-12-26, the 30 minute list, part 2: "Keep building first"). After js/trip.js. Numbers are the list's:
//   R12 a first real boss a few minutes in · R29 a roaming boss at minute 20 · R39 a slime rain at minute 12 (once a day each)
//   R15 the dog comes home at minute 8 · R19 OmegaKingX walks past · R24 the hunt chest · R25 "so close" before leaving · R41 the wish card
//   R36 gentler foes after two falls · R37 try a lost fight again at once · R46 one card short · R52 the dog digs · R69 less on a new screen
//   R76 falling costs nothing in the first hour
// The day's things sit on pr.tonight (stay.js): boss, rain, dig, chest, close. In a friend's game only the host gets them.
const EVE = { quiet: 0, chest: 60, chestMax: 3, col: '#ffd27a' };
// (a world open to visitors with nobody in it is still your own: 2026-12-26)
const eveShared = g => !!(g.net && (g.net.role === 'guest' || g.net.oraid || Object.keys(g.net.guests || {}).length));
const eveCalm = g => { const w = g.world, p = w.player; return tripOut(g) && w.overworld && !w.interior && !g.menu && !p.dead && !p.driving && !p.duelLive && !g.omg && !g.invChamp && !g.levelFx && !g.goalCard && !g.banner && !eveShared(g); };
const eveMark = m => { m.eve = true; return m; };

// ---- R12, R29: the bosses that find you. A big one of the area's own kind, with a name; it drops a sure card and gear
const EVE_NAMES = ['Old Mossback', 'Grumbling Tor', 'Lady Bramble', 'Big Hush', 'The Lost King', 'Sleepless Ode', 'Copper Maw'];
function eveBoss(g, big) {
  const w = g.world, s = eventSpot(w, 120, 190); if (!s) return null; const { R, pool, rank } = zoneMobs(w, regionAt(w.player.x)); if (!pool.length) return null;
  const sp = pool.slice().sort((a, b) => SPECIES[b].hp - SPECIES[a].hp)[Math.floor(Math.random() * Math.min(3, pool.length))], m = eveMark(makeMonster(sp, rank, s.x, s.y));
  Object.assign(m, { region: R.zone, area: R.key, home: { x: s.x, y: s.y }, heavy: true, aggro: true, scale: (m.scale || 1) * (big ? 1.9 : 1.6), label: EVE_NAMES[(jrnDay() + (big ? 3 : 0)) % EVE_NAMES.length], eveBoss: big ? 2 : 1 });
  m.maxHp = m.hp = Math.round(m.maxHp * (big ? 9 : 4)); m.atk *= big ? 1.25 : 0.9; w.actors.push(m); w.rings.push({ x: m.x, y: m.y, r: 40, t: 0, col: EVE.col }, { x: m.x, y: m.y, r: 24, t: -140, col: '#ffffff' }); w.shake = Math.max(w.shake || 0, 2);
  g.banner = { kind: 'event', title: `✦ ${m.label} ✦`, sub: big ? 'It has been looking for you. A sure A card or better' : 'Your first real boss. Dodge, then strike!', t: 0, dur: 3600 }; try { fgoalChime([392, 330, 262]); } catch (e) {} return m;
}
function eveBossLoot(g, m) {
  const big = m.eveBoss === 2, pr = g.profile, w = g.world, c = makeCard(m.sp, Math.max(big ? 5 : 4, m.tier || 0)), q = makeGear(pick(GEAR_SLOTS), Math.min(9, (m.tier || 0) + (big ? 2 : 1)), pr.cls);
  w.drops.push({ kind: 'card', item: c, x: m.x - 8, y: m.y, keep: true }, { kind: 'gear', item: q, x: m.x + 8, y: m.y, keep: true }); pr.coins = (pr.coins || 0) + (big ? 5 : 3); pr.gold = (pr.gold || 0) + (big ? 1500 : 500);
  g.toast(`${m.label} falls! +${big ? 5 : 3} summon coins · +${big ? '1,500' : 500} G`, EVE.col);
}
// ---- R39: slimes fall out of a clear sky, each with a little gold and now and then a coin
function eveRain(g) {
  const w = g.world, { R, rank } = zoneMobs(w, regionAt(w.player.x)); let n = 0;
  for (let i = 0; i < 16; i++) { const s = eventSpot(w, 40, 170); if (!s) continue; const m = eveMark(makeMonster('006', Math.max(0, rank - 1), s.x, s.y)); Object.assign(m, { region: R.zone, area: R.key, home: { ...s }, z: 130 + i * 22, vz: 0, state: 'air', juggled: 99, eveSlime: true, atk: m.atk * 0.2, spell: null }); w.actors.push(m); n++; }
  if (n) { g.banner = { kind: 'event', title: '✦ SLIME RAIN ✦', sub: 'They are full of gold. Catch them all!', t: 0, dur: 3000 }; try { fgoalChime([784, 659, 784, 880]); } catch (e) {} } return n;
}
// ---- R19: OmegaKingX walks past a new hero, once. Only a figure, never a fight
function eveCameoDraw(w, now) {
  const g = window.GAME, C = g && g.eveCam; if (!C || C.w !== w) return; const t = now - C.t0, p = w.player, walk = Math.min(1, t / 4200), x = C.x0 + (1 - walk) * 130, y = C.y0, up = t > 8200 ? (t - 8200) / 900 : 0;
  if (t > 9200) { g.eveCam = null; return; } ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.25)'; if (!up) { ctx.beginPath(); ctx.ellipse(x, y, 9, 3, 0, 0, 7); ctx.fill(); } slotMon('omega', walk < 1 ? 'walk' : 'idle', walk < 1 ? 3 : 2, x, y - up * up * 260, 34, now, 9); ctx.restore();
  if (t > 4300 && t < 8200) worldTag([['OmegaKingX', '#ffd23f', 8], ['You are still small. Come find me when you are strong.', '#ffffff', 8]], x, y - 48);
}
{ const base = drawSideShrines; drawSideShrines = (w, now, items) => { const r = base(w, now, items), g = window.GAME; if (g && g.eveCam && g.eveCam.w === w) items.push({ y: g.eveCam.y0 + 1, draw: () => eveCameoDraw(w, performance.now()) }); return r; }; }
// ---- R52: the dog noses about and digs something up, every 7 minutes of walking outdoors
function eveDig(g) {
  const w = g.world, d = w.actors.find(a => a.ally && a.owner === w.player && a.pet && !a.heroPartner && !a.dead); if (!d) return false;
  const r = Math.random(), z = Math.max(0, w.region != null && REGIONS[w.region] ? REGIONS[w.region].zone : 0), at = { x: d.x + 6, y: d.y + 2, keep: true };
  if (r < 0.4) { const id = dropSeed(z); w.drops.push({ kind: 'item', item: { id, tier: 0, icon: itemIcon(id) }, ...at }); } else if (r < 0.75) w.drops.push({ kind: 'goods', item: makeGoods(z + 1), ...at }); else if (r < 0.93) w.drops.push({ kind: 'coin', item: { tier: 9 }, ...at }); else w.drops.push({ kind: 'gear', item: makeGear(pick(GEAR_SLOTS), Math.min(9, z + 2), g.profile.cls), ...at });
  for (let i = 0; i < 8; i++) w.particles.push({ x: d.x + rand(-5, 9), y: d.y, vx: rand(-30, 30), vy: -rand(20, 60), t: 0, life: 450, col: '#8a5a30' }); floatText(w, d.x, d.y - 26, 'Dug something up!', '#ffe9a8', 8); return true;
}
// ---- R24: THE HUNT CHEST fills with every kill, sixty to a chest, three chests a day
const eveChest = pr => { const J = jrnRec(pr); J.chest = J.chest || { n: 0, got: 0 }; return J.chest; };
function eveKill(g, m) {
  if (!m || m.ally || m.pet || m.dummy) return; const pr = g.profile, w = g.world;
  if (m.eveBoss) eveBossLoot(g, m); if (m.eveSlime) { pr.gold = (pr.gold || 0) + 40 + 10 * (m.tier || 0); if (Math.random() < 0.12) w.drops.push({ kind: 'coin', item: { tier: 9 }, x: m.x, y: m.y }); }
  if (!tripOut(g)) return; const C = eveChest(pr); if (C.got >= EVE.chestMax) return; C.n++; if (C.n < EVE.chest) return; C.n = 0; C.got++;
  const t = Math.min(9, 3 + C.got + Math.floor((pr.lv || 1) / 40)), c = gachaRoll(); c.tier = Math.max(c.tier, t); w.drops.push({ kind: 'card', item: c, x: m.x, y: m.y, keep: true }); pr.coins = (pr.coins || 0) + 2; pr.souls = (pr.souls || 0) + 25;
  w.rings.push({ x: m.x, y: m.y, r: 30, t: 0, col: EVE.col }); try { fgoalChime(JRN.notes); } catch (e) {} g.toast(`Hunt chest open! A rank ${RANKS[c.tier]} card, +2 coins, +25 Souls${C.got < EVE.chestMax ? '' : ' · that was the last one today'}`, EVE.col);
}
{ const base = onMonsterKill; onMonsterKill = function (game, w, m, ...r) { const out = base.call(this, game, w, m, ...r); try { if (!stayGuest(game)) { eveKill(game, m); wishKill(game, w, m); } } catch (e) { console.warn('evening kill', e); } return out; }; }

// ---- R41: THE WISH CARD. Choose one monster card; it turns up in summons (about 1 card in 40, a little more with every ten without it) and
// its monster drops it four times as often. When it comes, wish again. pr.wish = { sp, n }
const WISH = { base: 0.025, step: 0.01, max: 0.2, drop: 4 };
const wishHas = (pr, sp) => setOwned(pr).has(sp);
{ const base = summon; summon = function (game, m, n, ...a) {
  const W = game.profile && game.profile.wish; if (!W || !SPECIES[W.sp]) return base.call(this, game, m, n, ...a); const roll = gachaRoll, p = Math.min(WISH.max, WISH.base + WISH.step * (W.n || 0)); let hitIt = false, k = 0;
  gachaRoll = () => { const c = roll(); if (k++ < n && !hitIt && Math.random() < p) { c.sp = W.sp; hitIt = true; } return c; };
  let r; try { r = base.call(this, game, m, n, ...a); } finally { gachaRoll = roll; }
  if (m && m.results) { const got = (m.all || m.results).some(c => c.sp === W.sp); if (got) { game.profile.wish = null; game.profile.wishGot = (game.profile.wishGot || 0) + 1; game.toast(`Your wish came true: ${SPECIES[W.sp].name}!`, '#ff9ae0'); } else W.n = (W.n || 0) + Math.max(1, Math.floor(n / 10)); game.save(); }
  return r;
}; }
function wishKill(g, w, m) { const W = g.profile.wish; if (W && m && m.sp === W.sp && !m.ally && Math.random() < CARD_DROP(m.tier) * (WISH.drop - 1)) w.drops.push({ kind: 'card', item: makeCard(m.sp, dropRank(m.tier)), x: m.x, y: m.y, keep: true }); }
{ const base = GAME.pickup; GAME.pickup = function (d, ...r) { const out = base.call(this, d, ...r), W = this.profile && this.profile.wish; if (W && d && d.kind === 'card' && d.item && d.item.sp === W.sp) { this.profile.wish = null; this.toast(`Your wish came true: ${SPECIES[W.sp].name}!`, '#ff9ae0'); this.save(); } return out; }; }
const wishPool = pr => { const own = setOwned(pr), L = []; for (let z = 0; z < ZONES.length; z++) for (const sp of setMobs(z)) if (SPECIES[sp].spell && !L.some(q => q.sp === sp)) L.push({ sp, z, own: own.has(sp) }); return L.sort((a, b) => a.own - b.own || a.z - b.z); };
const wishMenu = back => ({ type: 'wish', L: wishPool(GAME.profile), cur: 0, page: 0, t: 0, back });
const wishCell = i => ({ x: 44 + (i % 6) * 93, y: 74 + Math.floor(i / 6) * 118, w: 87, h: 112 }), WISH_PG = d => ({ x: VW / 2 + (d < 0 ? -92 : 52), y: 316, w: 40, h: 20 });
MAIN_MENU_UPDATE.wish = (g, m, dt) => {
  m.t += dt; const k = navInput(), n = m.L.length, pages = Math.ceil(n / 12); if (m.t < 250) return; if (k.back) { g.closeMenu(); return; }
  if (k.l) m.cur = (m.cur + n - 1) % n; if (k.r) m.cur = (m.cur + 1) % n; if (k.u) m.cur = Math.max(0, m.cur - 6); if (k.d) m.cur = Math.min(n - 1, m.cur + 6); if (k.l || k.r || k.u || k.d) m.page = Math.floor(m.cur / 12);
  for (const d of [-1, 1]) { const B = WISH_PG(d); if (clicked(B.x, B.y, B.w, B.h)) { m.page = (m.page + pages + d) % pages; m.cur = m.page * 12; mouse.click = false; return; } }
  const take = i => { const Q = m.L[i]; if (!Q) return; mouse.click = false; g.profile.wish = { sp: Q.sp, n: 0 }; g.save(); g.closeMenu(); g.toast(`You wished for ${SPECIES[Q.sp].name}. Summons and ${ZONES[Q.z].name} may answer`, '#ff9ae0'); try { fgoalChime([659, 784, 1047]); } catch (e) {} };
  for (let i = 0; i < 12; i++) { const B = wishCell(i); if (clicked(B.x, B.y, B.w, B.h)) return take(m.page * 12 + i); } if (k.ok) take(m.cur);
};
MAIN_MENU_DRAW.wish = (g, m, now) => {
  const pr = g.profile, W = pr.wish, pages = Math.ceil(m.L.length / 12); ctx.fillStyle = 'rgba(8,5,18,0.93)'; ctx.fillRect(0, 0, VW, VH); goldTitle('MAKE A WISH', VW / 2, 24, 15, now); const s = W ? `Now wishing for ${SPECIES[W.sp].name}. Pick another to change it.` : 'Pick one card. It comes up more in summons, and its monster drops it 4 times as often.'; text(s, VW / 2, 46, '#ffffff', fitSize(s, VW - 60, 8.5, 7.5));
  m.L.slice(m.page * 12, m.page * 12 + 12).forEach((Q, i) => { const B = wishCell(i), on = m.page * 12 + i === m.cur, mine = W && W.sp === Q.sp; rgPlate(B.x, B.y, B.w, B.h, mine ? '#ff9ae0' : on ? '#ffd23f' : 'rgba(150,130,230,0.5)', on ? '#4a3a78' : '#2a2244', '#120f22'); monsterPreview(Q.sp, B.x + 12, B.y + 10, B.w - 24, 62, 0, now, 'idle', 2); const nm = SPECIES[Q.sp].name; text(nm, B.x + B.w / 2, B.y + 84, '#ffffff', fitSize(nm, B.w - 8, 8, 7)); text(Q.own ? 'owned' : ZONES[Q.z].name, B.x + B.w / 2, B.y + 99, Q.own ? '#c9c1a8' : '#9fd8ff', fitSize(ZONES[Q.z].name, B.w - 8, 7.5, 7)); });
  for (const d of [-1, 1]) { const B = WISH_PG(d); rgPlate(B.x, B.y, B.w, B.h, 'rgba(170,150,255,0.8)', '#3a3258', '#1a1530'); text(d < 0 ? '◀' : '▶', B.x + B.w / 2, B.y + 10.5, '#ffffff', 9); } text(`${m.page + 1} / ${pages}`, VW / 2, 326, '#ffffff', 8.5);
};
pauseRowAdd({ id: 'wish', title: 'WISH CARD', sub: 'Pick a card you want: it comes to you more often', col: '#ff9ae0' }, [{ after: 'rank' }, { after: 'journal' }]);
{ const up = updatePause; updatePause = (game, m, dt) => { if (!m.view) { const i = pauseRowIdx('wish'); if (i >= 0) { const B = PAUSE_BTN(i), k = navInput(); if ((m.cur === i && k.ok) || clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; game.closeMenu(); game.openMenu(wishMenu()); return; } } } return up(game, m, dt); }; }

// ---- R36, R76: falls. Two within ten minutes and foes hit 30% softer for the next eight; in a hero's first hour a fall wears no gear
const SOFT = { ms: 480000, k: 0.7, span: 600000 };
function eveFall(g) { const L = g.eveFalls = (g.eveFalls || []).filter(t => performance.now() - t < SOFT.span); L.push(performance.now()); if (L.length >= 2) { g.eveSoft = performance.now() + SOFT.ms; L.length = 0; g.toast('Take a breath. Foes hit softer for a while', '#a8f0b0'); } }
{ const base = dealDamage; dealDamage = (world, att, def, opts, ...r) => { const g = window.GAME; if (def && g && g.eveSoft > performance.now() && g.world === world && def === world.player && att && att.kind === 'monster' && !att.ally && opts && opts.base) opts = { ...opts, base: opts.base * SOFT.k }; return base(world, att, def, opts, ...r); }; }
{ const base = gearLossOnDeath; gearLossOnDeath = (game, ...a) => (stayNew(game.profile) ? game.toast('A fall costs you nothing in your first hour', '#a8f0b0') : base(game, ...a)); }

// ---- R37: LOST A FIGHT? AGAIN, AT ONCE. A raid, a tower floor or a black hole that threw you out can be tried again from where you stand
{ const watch = (g, w0, name, again) => { const w = g.world; if (!w || !w.onPlayerDown || w === w0) return; const od = w.onPlayerDown; w.onPlayerDown = (...a) => { const r = od(...a); if (!netShared(g)) g.eveRetry = { name, again, at: performance.now() }; return r; }; };
  const er = enterRaid; enterRaid = (g, R, ...a) => { const w0 = g.world, r = er(g, R, ...a); if (R && !(g.world.rift && g.world.rift.echo)) watch(g, w0, R.name, () => enterRaid(g, R)); return r; };
  const et = enterTower; enterTower = (g, f, ...a) => { const w0 = g.world, r = et(g, f, ...a); watch(g, w0, `the Abyss Tower, floor ${(g.world.rift && g.world.rift.floor) || f}`, () => enterTower(g, f)); return r; };
  const ec = enterCave; enterCave = (g, c, ...a) => { const w0 = g.world, r = ec(g, c, ...a); watch(g, w0, 'the black hole', () => { const L = g.world.caves || []; if (L.includes(c)) enterCave(g, c); else g.toast('That black hole has closed', '#c9c1a8'); }); return r; }; }
function eveRetryTick(g) {
  const Q = g.eveRetry, w = g.world, p = w.player; if (!Q) return; if (performance.now() - Q.at > 30000) { g.eveRetry = null; return; }
  if (!w.overworld || w.interior || g.menu || !p || p.dead || p.hp <= 0 || w.reviveT > 0 || g.levelFx || ZASK.cur || performance.now() - Q.at < 1200) return;
  g.eveRetry = null; zAsk({ title: 'TRY AGAIN?', name: Q.name, lines: ['You start with full health.'], yes: 'AGAIN', no: 'NOT NOW', onYes: () => { p.hp = p.maxHp; p.mp = p.maxMp; Q.again(); } });
}

// ---- R46: one card short of a zone's set: said once a day
const eveShort = pr => { const own = setOwned(pr); let best = null; SETS.bonus.forEach((B, z) => { if (pr.sets && pr.sets[z]) return; const miss = setMobs(z).filter(id => !own.has(id)); if (miss.length && miss.length <= 2 && (!best || miss.length < best.miss.length)) best = { B, z, miss }; }); return best; };
// ---- R25: SO CLOSE. Leaving with something nearly done names it, once a day: up to three lines, and SAVE & EXIT is as easy as STAY
function eveClose(g) {
  const pr = g.profile, L = [], J = jrnRec(pr), S = JRN.steps[J.got], C = J.chest, need = expNeed(pr.lv || 1);
  if (S && S.m * 60000 - J.ms < 150000 && S.m * 60000 > J.ms) { const s = Math.ceil((S.m * 60000 - J.ms) / 1000); L.push([`Next gift in ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}: ${S.name}`, '#ffe08a']); }
  if ((pr.lv || 1) < MAX_LV && pr.exp / need >= 0.85) L.push([`Level ${pr.lv + 1} is ${Math.max(1, Math.round((1 - pr.exp / need) * 100))}% away`, '#a8f0b0']);
  if (pr.goal3) { const Q = goal3Of(pr.goal3.id); if (Q && pr.goal3.have / Q.need >= 0.6) L.push([`${Q.t}: ${pr.goal3.have} of ${Q.need} done`, Q.col]); } if (C && C.n >= EVE.chest * 0.8) L.push([`The hunt chest needs ${EVE.chest - C.n} more kills`, EVE.col]);
  const Z = eveShort(pr); if (Z && Z.miss.length === 1) L.push([`One card short of the ${Z.B.name}: ${SPECIES[Z.miss[0]].name}`, '#9fd8ff']); return L.slice(0, 3);
}
const CLOSE_BOX = { x: 150, y: 96, w: 340, h: 164 }, closeBtn = i => ({ x: VW / 2 - 124 + i * 130, y: CLOSE_BOX.y + 124, w: 118, h: 24 });
{ const bt = GAME.backToTitle; GAME.backToTitle = function (...a) {
  const pr = this.profile, w = this.world; if (!pr || this.scene === 'title' || this.net || this.eveLeave || !w || jrnRec(pr).close || pr.tuckedIn > Date.now() - 5000) return bt.apply(this, a); let L = []; try { L = eveClose(this); } catch (e) {} if (!L.length) return bt.apply(this, a);
  jrnRec(pr).close = 1; this.menu = { type: 'soclose', L, cur: 0, t: 0, back: this.menu, go: () => { this.eveLeave = true; try { this.save(); this.saved = pr; bt.apply(this, a); } finally { this.eveLeave = false; } } };
}; }
MAIN_MENU_UPDATE.soclose = (g, m, dt) => { m.t += dt; if (m.t < 350) return; const k = navInput(), stay = () => { mouse.click = false; if (g.scene === 'hub') { g.closeMenu(); g.goAdventure(); } else g.closeMenu(); }; if (k.l || k.r) m.cur ^= 1; if (k.back) return stay(); for (let i = 0; i < 2; i++) { const B = closeBtn(i); if (clicked(B.x, B.y, B.w, B.h)) { mouse.click = false; return i ? m.go() : stay(); } } if (k.ok) (m.cur ? m.go() : stay()); };
MAIN_MENU_DRAW.soclose = (g, m, now) => { const B = CLOSE_BOX; ctx.fillStyle = 'rgba(6,4,14,0.72)'; ctx.fillRect(0, 0, VW, VH); drawIronFrame(B); drawSlatePage({ x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 }); goldTitle('SO CLOSE', VW / 2, B.y + 26, 14, now); text('It all waits for you, tonight or tomorrow.', VW / 2, B.y + 46, '#ffffff', 8); m.L.forEach(([s, c], i) => text(s, VW / 2, B.y + 66 + i * 17, c, fitSize(s, B.w - 40, 9, 7.5))); ['STAY A LITTLE', 'SAVE & EXIT'].forEach((s, i) => popupButton({ ...closeBtn(i), label: s, primary: m.cur === i, on: m.cur === i, col: '#ffd27a' }, now)); };

// ---- R69: a new hero's first ten minutes: no event ticker and no item belt with one kind of potion in it
const eveBare = g => !!(g && g.profile && g.profile.firstDay && (g.profile.playMs || 0) < 600000 && g.scene === 'world');
{ const base = gevHud; gevHud = (game, now, ...a) => (eveBare(game) ? undefined : base(game, now, ...a)); }
{ const base = drawItemBelt; drawItemBelt = (game, now, ...a) => (eveBare(game) ? undefined : base(game, now, ...a)); }

// ---- the evening's clock, once a second in the world
function eveTick(g) {
  const pr = g.profile, w = g.world; if (!w || !w.player || stayGuest(g)) return; eveRetryTick(g); if (w.overworld && w.reviveT > 0 && !g.eveDown) { g.eveDown = true; eveFall(g); } else if (!(w.reviveT > 0)) g.eveDown = false;
  if (!eveCalm(g) || w.event || w.actors.some(a => a.eve && !a.dead)) return; const J = jrnRec(pr), fresh = stayNew(pr), ready = !pr.firstDay || pr.firstDay.step === 'done', ms = pr.playMs || 0; if (!ready) return;
  if (EVE.quiet > performance.now()) return; const did = () => { EVE.quiet = performance.now() + 60000; g.save(); };
  if (fresh && ms > 240000 && !pr.firstDay.boss) { if (eveBoss(g, false)) { pr.firstDay.boss = 1; did(); } return; }
  if (fresh && ms > 360000 && !pr.firstDay.cameo) { pr.firstDay.cameo = 1; const s = findOpen(w, w.player.x + 46, w.player.y - 26); g.eveCam = { w, t0: performance.now(), x0: s.x, y0: s.y }; did(); return; }
  if (fresh && ms > 480000 && !pr.pet && !pr.firstDay.dog && petsOf(pr).length < PET_MAX) { pr.firstDay.dog = 1; const F = farmer(pr); F.sk = F.sk || {}; F.sk.hound = Math.max(1, F.sk.hound || 0); adoptPet(g); did(); return; }
  if (J.ms > 720000 && !J.rain) { if (eveRain(g)) { J.rain = 1; did(); } return; } if (J.ms > 1200000 && !J.boss) { if (eveBoss(g, true)) { J.boss = 1; did(); } return; }
  if (pr.pet && (J.dig || 0) + 420000 < J.ms) { if (eveDig(g)) { J.dig = J.ms; did(); } return; } if (!J.short && J.ms > 120000) { J.short = 1; const Z = eveShort(pr); if (Z) g.toast(`${Z.miss.length === 1 ? 'One card' : 'Two cards'} short of the ${Z.B.name}: ${Z.miss.map(id => SPECIES[id].name).join(', ')}`, '#9fd8ff'); }
}
setInterval(() => { try { const g = window.GAME; if (g && g.profile && g.scene === 'world') eveTick(g); } catch (e) { if (!eveTick.warned) { eveTick.warned = true; console.warn('evening', e); } } }, 1000);
