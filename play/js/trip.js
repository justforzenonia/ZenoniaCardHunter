'use strict';
// THE TRIP (2026-12-26, the 30 minute list, "build all"): why the next ten minutes out in the Wilds are worth it. After js/stay.js.
//   R31 POWERS    every TRIP.every kills out there you get 1 of these powers at random. They last until you go home, so every trip is another one
//   R26, R32      a hunting streak: +1% EXP and gold for every 5 kills of the trip, 20% at most; it ends at home, never by standing still
//   R22 GOALS     pick 1 of 3 small goals (fight, explore, cozy); finish it, get paid, pick again. Asked for with a tap, never pushed
//   R28           every 10 minutes of play without a better piece of gear, the next kill drops one for your weakest slot
//   R30           minutes 25 to 30 of Tonight's Journey are golden: +50% EXP and gold
//   R14, R20      quicker early levels (defs.js expNeed), and the next thing that opens is always named
// A trip lives on the game, not the save: closing the page ends it. In a friend's game none of this runs for the guest.
// (more: other files' lines under the goal: g => null or { s, col, tap, p }: the highest p comes first, a phone has room for two or three)
const TRIP = { more: [], taps: [], every: 25, max: 6, streak: 5, cap: 20, col: '#c8a8ff', guard: 500 };
// (2026-12-26, the user: "for gift dont make it damage buff make it gold, exp, seed drop etc": the fighting powers are gone, these bring things
// home instead. gold and exp: tripMul; the others: tripLoot, a chance per kill)
const TRIP_POWERS = [
  { id: 'gold', name: 'Golden Touch', d: '+30% gold from monsters', gold: 0.3 }, { id: 'mind', name: 'Old Wisdom', d: '+20% EXP from monsters', exp: 0.2 },
  { id: 'seed', name: 'Green Thumb', d: 'Monsters drop seeds far more often', seed: 0.15 }, { id: 'food', name: 'Full Basket', d: 'Monsters drop food more often', food: 0.12 },
  { id: 'coin', name: 'Lucky Coin', d: 'Twice the chance of a summon coin', coin: COIN_DROP }, { id: 'soul', name: 'Soul Lantern', d: '+2 Souls from every monster', soul: 2 },
  { id: 'card', name: 'Card Finder', d: 'Monsters drop their card a third more often', card: 0.35 }, { id: 'wind', name: 'Wind Walker', d: '+15% move speed', p: { swift: 15 } }];
const TRIP_FOOD = ['meat', 'bread', 'berry', 'carrot'];
const tripLeft = R => TRIP_POWERS.filter(q => !R.L.some(z => z.id === q.id));
function tripLoot(g, w, m) {
  const pr = g.profile, S = {}; for (const P of tripOf(g).L) for (const k of ['seed', 'food', 'coin', 'soul', 'card']) if (P[k]) S[k] = P[k];
  const at = () => ({ x: m.x + rand(-10, 10), y: m.y + rand(-5, 5) }), item = id => w.drops.push({ kind: 'item', item: { id, tier: 0, icon: itemIcon(id) }, ...at() });
  if (S.seed && Math.random() < S.seed) item(dropSeed(m.tier)); if (S.food && Math.random() < S.food) item(pick(TRIP_FOOD));
  if (S.coin && Math.random() < S.coin) w.drops.push({ kind: 'coin', item: { tier: 9 }, ...at() }); if (S.soul) pr.souls = (pr.souls || 0) + S.soul;
  if (S.card && !m.mimic && Math.random() < CARD_DROP(m.tier || 0) * (isBossKill(m) ? 1 : DROP_MUL) * S.card) w.drops.push({ kind: 'card', item: makeCard(m.sp, dropRank(m.tier || 0)), ...at() });
}
const tripOn = g => !!(g && g.profile && g.scene === 'world' && g.world && g.world.player && !stayGuest(g) && !(g.profile.firstDay && g.profile.firstDay.step === 'shore'));
const tripOut = g => { const w = g.world; return tripOn(g) && !w.home && !w.arena && !(w.overworld && !w.interior && inTown(w.player.x)) && !(w.interior && !w.rockCave && !w.cave); };
function tripOf(g) { if (!g.trip || g.trip.pr !== g.profile) g.trip = { pr: g.profile, kills: 0, picks: 0, L: [], due: 0 }; return g.trip; }
const tripStreak = R => Math.min(TRIP.cap, Math.floor(R.kills / TRIP.streak));
const tripGolden = pr => { const J = pr.tonight; return !!(J && J.day === jrnDay() && J.ms >= 1500000 && J.ms < 1800000); };
function tripMul(g, what) { const R = tripOf(g); return 1 + tripStreak(R) / 100 + R.L.reduce((s, P) => s + (P[what] || 0), 0) + (tripGolden(g.profile) ? 0.5 : 0); }
// the powers sit on the hero's own passives; a hero rebuilt by a level or new gear (a new passives object) gets them again
function tripWear(p, R) {
  if (!p.passives || (p.passives === R.obj && R.worn === R.L.length)) return;
  const from = p.passives === R.obj ? R.worn : 0; for (const P of R.L.slice(from)) for (const k in P.p || {}) p.passives[k] = Math.min(Math.max(PASSIVES[k].cap, p.passives[k] || 0), (p.passives[k] || 0) + P.p[k]);
  R.obj = p.passives; R.worn = R.L.length;
}
function tripEnd(g) {
  const R = tripOf(g), p = g.world.player; if (R.kills >= 10) g.toast(`Back home · ${R.kills} kills on this trip${R.L.length ? ` · ${R.L.length} bonus${R.L.length > 1 ? 'es' : ''} used` : ''}`, '#ffe9a8');
  g.trip = null; if (R.L.length && g.refreshPlayer) g.refreshPlayer();
}
function tripKill(g, m) {
  if (!tripOut(g) || !m || m.ally || m.pet || m.dummy) return; const R = tripOf(g); R.kills++; tripLoot(g, g.world, m);
  if (R.picks < TRIP.max && R.kills >= (R.picks + R.due + 1) * TRIP.every) R.due++;
  const pr = g.profile, G3 = pr.goal3; if (G3 && G3.id === 'fight') goal3Add(g, 1);
  // R28: a sure upgrade
  const S = pr.sureUp = pr.sureUp || { ms: 0 };
  if (S.ms >= 600000 && !m.boss) { const q = tripBetter(pr, m); S.ms = 0; if (q) { g.world.drops.push({ kind: 'gear', item: q, x: m.x, y: m.y, keep: true }); g.toast('Something good fell to the ground', '#ffe08a'); } }
}
// a piece for the weakest slot that beats what is worn, no higher than two ranks over this monster's own drops
function tripBetter(pr, m) {
  const worn = GEAR_SLOTS.map(s => ({ s, v: gearScore((pr.gear || []).find(x => x.uid === pr.eq[s])) || 0 })).sort((a, b) => a.v - b.v)[0], top = Math.min(9, (m.tier || 0) + 2);
  for (let t = Math.min(m.tier || 0, top); t <= top; t++) for (let k = 0; k < 6; k++) { const q = makeGear(worn.s, t, pr.cls); if (isUpgrade(pr, q)) return q; }
  return null;
}
{ const base = onMonsterKill; onMonsterKill = function (game, w, m, ...r) {
  const on = tripOut(game) && m && !m.ally, g0 = on ? game.profile.gold || 0 : 0; if (on) game.tripExp = tripMul(game, 'exp'); let out;
  try { out = base.call(this, game, w, m, ...r); } finally { game.tripExp = 0; }
  try { if (on) { const n = Math.round(Math.max(0, (game.profile.gold || 0) - g0) * (tripMul(game, 'gold') - 1)); if (n > 0) game.profile.gold += n; tripKill(game, m); } } catch (e) { console.warn('trip', e); }
  return out;
}; }
{ const base = GAME.gainExp; GAME.gainExp = function (n, ...a) { return base.call(this, this.tripExp > 1 ? Math.round(n * this.tripExp) : n, ...a); }; }
// new gear or not: ten minutes of play since the last better piece was worn or picked up
{ const base = GAME.pickup; GAME.pickup = function (d, ...r) { let up = false; try { up = d && d.kind === 'gear' && d.item && isUpgrade(this.profile, d.item); } catch (e) {} const out = base.call(this, d, ...r); if (up && this.profile.sureUp) this.profile.sureUp.ms = 0; return out; }; }

// ---- R22: PICK 1 OF 3 GOALS. pr.goal3 = { id, have, need } while one runs; pr.goals3 counts the finished ones
const GOAL3 = [
  { id: 'fight', name: 'FIGHT', t: 'Defeat 20 monsters', need: 20, col: '#ff9a7a', pay: '3 summon coins' },
  { id: 'explore', name: 'EXPLORE', t: 'Walk through 3 new areas', need: 3, col: '#9fd8ff', pay: 'a treasure card' },
  { id: 'cozy', name: 'COZY', t: 'Farm, fish or gather 5 times', need: 5, col: '#a8f0b0', pay: '400 G and 2 coins' }];
const goal3Of = id => GOAL3.find(q => q.id === id);
function goal3Add(g, n) {
  const pr = g.profile, S = pr.goal3, Q = S && goal3Of(S.id); if (!Q) return; S.have = Math.min(Q.need, S.have + n); if (S.have < Q.need) return;
  pr.goal3 = null; pr.goals3 = (pr.goals3 || 0) + 1; let got = Q.pay;
  if (S.id === 'fight') pr.coins = (pr.coins || 0) + 3; else if (S.id === 'cozy') { pr.gold = (pr.gold || 0) + 400; pr.coins = (pr.coins || 0) + 2; }
  else { const c = gachaRoll(); c.tier = Math.max(c.tier, 3); g.pickup({ kind: 'card', item: c, force: true }); got = `${cardName(c)}, rank ${RANKS[c.tier]}`; }
  try { fgoalChime(JRN.notes); } catch (e) {} g.toast(`✔ ${Q.t} · ${got} · tap GOAL for the next one`, Q.col); g.save();
}
const farmMark = pr => { const F = pr.farmer || {}; return (F.lv || 1) * 1e6 + (F.xp || 0); };
function goal3Tick(g) {
  const pr = g.profile, S = pr.goal3, w = g.world; if (!S) return;
  if (S.id === 'explore' && w.overworld && !w.interior && w.region != null && !inTown(w.player.x)) { S.seen = S.seen || []; if (!S.seen.length && S.at == null) { S.at = w.region; S.seen.push(w.region); } else if (!S.seen.includes(w.region)) { S.seen.push(w.region); goal3Add(g, 1); } }
  if (S.id === 'cozy') { const k = farmMark(pr); if (S.f == null) S.f = k; if (k > S.f) { S.f = k; goal3Add(g, 1); } }
}
// ---- the two choosing screens: three plates, one tap
const pick3 = i => ({ x: VW / 2 - 246 + i * 168, y: 108, w: 156, h: 128 });
const pick3Menu = (kind, L) => ({ type: 'pick3', kind, L, cur: 0, t: 0 });
MAIN_MENU_UPDATE.pick3 = (g, m, dt) => {
  m.t += dt; const k = navInput(); if (m.t < TRIP.guard) return; const go = i => {
    mouse.click = false; const Q = m.L[i]; g.closeMenu();
    if (m.kind === 'tint') { tintSet(g, Q); return; }   // (cozy.js)
    if (m.kind === 'loan') { jrnRec(g.profile).loan = { sp: Q.sp, ms: LOAN.ms }; g.toast(`${Q.name} is yours for ten minutes, on Q`, LOAN.col); g.save(); return; }   // (hunt.js)
    if (m.kind === 'goal') { g.profile.goal3 = { id: Q.id, have: 0, need: Q.need }; g.toast(`GOAL: ${Q.t}`, Q.col); g.save(); }
  };
  if (k.back) { g.closeMenu(); return; }
  if (k.l) m.cur = (m.cur + 2) % 3; if (k.r) m.cur = (m.cur + 1) % 3;
  for (let i = 0; i < 3; i++) { const B = pick3(i); if (clicked(B.x, B.y, B.w, B.h)) return go(i); } if (k.ok) go(m.cur);
};
MAIN_MENU_DRAW.pick3 = (g, m, now) => {
  const goal = m.kind === 'goal'; ctx.fillStyle = 'rgba(6,4,14,0.66)'; ctx.fillRect(0, 0, VW, VH); goldTitle(goal ? 'PICK A GOAL' : m.kind === 'loan' ? 'BORROW ONE CARD' : m.kind === 'tint' ? 'COLOUR YOUR HOME' : '', VW / 2, 66, 15, now);
  text(goal ? 'Any one you like. When it is done, pick again.' : m.kind === 'tint' ? 'Your first night here. Which one feels like you?' : m.kind === 'loan' ? 'A goddess lends it to you, once a day. It takes the place of your Q card.' : '', VW / 2, 86, '#ffffff', 8.5);
  m.L.forEach((Q, i) => { const B = pick3(i), on = i === m.cur, col = Q.col || TRIP.col, cx = B.x + B.w / 2; rgPlate(B.x, B.y, B.w, B.h, on ? '#ffd23f' : 'rgba(170,150,255,0.7)', on ? '#4a3a78' : '#2e2648', '#15112a');
    text(Q.name, cx, B.y + 24, col, fitSize(Q.name, B.w - 16, 12, 9)); ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(B.x + 18, B.y + 38, B.w - 36, 1);
    const pic = m.kind === 'loan'; wrap(Q.t || Q.d, B.w - 20, pic ? 8 : 9).slice(0, pic ? 2 : 3).forEach((s, j) => text(s, cx, B.y + (pic ? 88 : 56) + j * (pic ? 10 : 13), '#ffffff', pic ? 8 : 9)); if (pic) monsterPreview(Q.sp, cx - 30, B.y + 41, 60, 40, 9, now, 'idle', 1.5); if (Q.pay) text(Q.pay, cx, B.y + B.h - 16, '#ffe08a', 8); });
  const s = TOUCH.on ? 'Tap one' : '←→ choose · Enter: take it · Esc: none'; rgBacking(VW / 2, 252, textW(s, 8) + 20); text(s, VW / 2, 260, '#ffffff', 8);
};
const shuffled3 = L => { const A = L.slice(), out = []; while (out.length < 3 && A.length) out.push(A.splice(Math.floor(Math.random() * A.length), 1)[0]); return out; };
// (2026-12-27, the user: "I want Gift Pick to not show up, it just gives the buff": one bonus at random, one small line, no screen)
function tripGive(g, free) {
  const R = tripOf(g), Q = pick(tripLeft(R)), p = g.world.player; if (!Q) return; R.L.push(Q); if (!free) { R.picks++; R.due = Math.max(0, R.due - 1); }
  tripWear(p, R); g.world.rings.push({ x: p.x, y: p.y, r: 26, t: 0, col: TRIP.col }); g.toast(`${Q.name}: ${Q.d}, until you go home`, TRIP.col); try { fgoalChime([659, 880]); } catch (e) {}
}
// ---- once a frame in the world
function tripTick(g, dt) {
  if (!tripOn(g)) return; const w = g.world, p = w.player, out = tripOut(g), R = g.trip;
  if (g.trip && !out && !p.dead && (w.home || (w.overworld && !w.interior))) tripEnd(g);
  if (out && R) { tripWear(p, R);
    // (a pick waits for a calm moment: nobody near, no other screen, not in a duel)
    if (R.due > 0 && !g.menu && !p.dead && !p.driving && !p.duelLive && !g.levelFx && !g.goalCard && !w.rift && !(p.transcend > 0) && !w.actors.some(a => a.kind === 'monster' && !a.ally && !a.dead && (a.chasing || Math.hypot(a.x - p.x, a.y - p.y) < 90))) { const L = tripLeft(R); if (!L.length) R.due = 0; else tripGive(g); } }
  goal3Tick(g); if (performance.now() - STAY.at < STAY.idle && out) { const S = g.profile.sureUp = g.profile.sureUp || { ms: 0 }; S.ms += dt; }
  const gold = tripGolden(g.profile); if (gold && !g.goldSaid) { g.goldSaid = true; g.toast('✦ The golden five minutes: +50% EXP and gold!', '#ffd23f'); } if (!gold) g.goldSaid = false;
}
// ---- the lines on screen: the goal pill, and the trip's own small line under it
const nextOpen = pr => { if ((pr.lv || 1) >= 15) return null; const L = UNLOCKS.filter(u => isFinite(u.lv) && u.lv > (pr.lv || 1) && !unlocked(pr, u.id)).sort((a, b) => a.lv - b.lv)[0]; return L ? `Next: ${L.name} at Lv ${L.lv}` : null; };
function tripDraw(g, now) {
  if (g.world && g.world.rift && g.world.rift.tower) { TRIP.rect = null; return; }   // (in the Abyss Tower the paths' signs stand there: abysspath.js)
  const pr = g.profile, S = pr.goal3, Q = S && goal3Of(S.id), R = g.trip, x1 = VW - 6; let y = stayTop(g) + 5;
  const pill = (s, col) => { if (y > (TOUCH.on ? 150 : 190)) return null; const w = Math.ceil(textW(s, 7.5)) + 16, P = { x: x1 - w, y, w, h: 15 }; ctx.fillStyle = 'rgba(20,14,30,0.82)'; rrect(ctx, P.x, P.y, w, 15, 5); ctx.fill(); ctx.strokeStyle = hexA(col, 0.7); ctx.lineWidth = 0.8; rrect(ctx, P.x + 0.5, P.y + 0.5, w - 1, 14, 5); ctx.stroke(); text(s, P.x + w / 2, P.y + 8, '#ffffff', 7.5); y += 18; return P; };
  TRIP.rect = pill(Q ? `${Q.t} ${S.have}/${S.need}` : '＋ GOAL: pick one', Q ? Q.col : '#ffe08a'); TRIP.at = now;
  TRIP.taps = []; for (const M of TRIP.more.map(f => f(g)).filter(Boolean).sort((a, b) => (b.p || 0) - (a.p || 0))) { const P = pill(M.s, M.col); if (P && M.tap) TRIP.taps.push({ P, tap: M.tap }); }
  { const H = huntPill(g); TRIP.loan = H ? pill(H[0], H[1]) : null; }   // (hunt.js)
  const nx = nextOpen(pr); if (nx) pill(nx, '#8fd0ff');
  { const C = pr.tonight && pr.tonight.day === jrnDay() && pr.tonight.chest; if (C && C.n > 0 && C.got < EVE.chestMax) pill(`Hunt chest ${C.n}/${EVE.chest}`, EVE.col); }   // (evening.js)
  if (R && R.kills >= TRIP.streak && tripOut(g)) pill(`Streak ${R.kills} · +${Math.round((tripMul(g, 'exp') - 1) * 100)}% EXP${R.L.length ? ` · ${R.L.length} bonus${R.L.length > 1 ? 'es' : ''}` : ''}`, TRIP.col);
}
const tripShown = g => !!(g && tripOn(g) && !tallyUp(g) && !g.menu && !netShared(g) && jrnReady(g.profile) && !(g.profile.firstDay && g.profile.firstDay.step !== 'done') && !g.world.arena && !(typeof tfoldOn === 'function' && tfoldOn()) && !orIn(g));
{ const base = drawQuestTracker; drawQuestTracker = (game, now) => { const r = base(game, now); try { if (tripShown(game)) tripDraw(game, performance.now()); else TRIP.rect = null; } catch (e) { TRIP.rect = null; if (!tripDraw.warned) { tripDraw.warned = true; console.warn('trip lines', e); } } return r; }; }
{ const uw = updateWorldScene; updateWorldScene = dt => {
  const g = window.GAME;
  try { if (g && g.profile && g.scene === 'world') { const R = TRIP.rect; if (R && !g.menu && performance.now() - TRIP.at < 250) for (const { P, tap } of TRIP.taps) if (clicked(P.x, P.y, P.w, P.h)) { mouse.click = false; tap(); break; }
    if (R && !g.menu && performance.now() - TRIP.at < 250 && clicked(R.x, R.y, R.w, R.h)) { mouse.click = false; if (!g.profile.goal3) g.openMenu(pick3Menu('goal', GOAL3)); } if (!stayGuest(g)) tripTick(g, dt); } } catch (e) { if (!tripTick.warned) { tripTick.warned = true; console.warn('trip tick', e); } }
  return uw(dt);
}; }
