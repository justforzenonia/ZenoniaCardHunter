'use strict';
// THE ROAD UP THE TOWER (2026-12-31, the user: "make the path longer with enemies spawing along the path not in 1 spawn pool, add randomness in tower
// sometimes a boss might have the silence wave debuff"; BUILD IT, both lists). The walk itself is longer in abysstrail.js (TRAIL_BIG.far).
//   PACKS    three or four foes stand along the road, one pack about every RD.every tiles of it, on every way of a fork. They wait where they are until
//            you come near, and are only made then. The glade at the end holds that many fewer (abysspath.js apStep, pt.met).
//   WARDENS  from floor 10 about one in three has a surprise, from floor 20 one in four the silence wave; one each, never two:
//            hush    at half health it draws breath and a wave runs out: hit, you can't use cards or the Layer for 6 s. A dash or a parry gets
//                    you through (orscream.js, the raid boss's own wave), a Quiet Bell from the merchant takes it for you (towermarket.js)
//            call    at 60% three helpers come     ward  at half a stone shield of 15% of its health     toxic  below 70% it leaves poison on the ground
// The host's game decides all of it; friends see the foes, the wave and the pools as they see any other.
const RD = { every: 17, most: 3, near: 340, clear: 9, n: [3, 4], share: 0.7,
  warden: { from: 10, odds: 0.35, hushFrom: 20, hush: 0.25, ms: 6000, warn: 1500, reach: 270, call: 3, ward: 0.15, pool: 6000 } };
// a pack foe that has not noticed anyone (it doesn't count for a fight: tower.js)
const rdWait = a => !!a.rd && a.rdUp !== 1;
// the way from one spot to another over open ground, as cells of the map; what is shut now stays shut
function rdRoute(w, fx, fy, tx, ty) {
  const M = w.map, W = M.w, H = M.h, S = Math.floor(fy) * W + Math.floor(fx), G = Math.floor(ty) * W + Math.floor(tx), from = new Int32Array(W * H).fill(-1), q = new Int32Array(W * H); let h = 0, t = 0; from[S] = S; q[t++] = S;
  const shut = apShuts(w), no = new Set(); for (const b of shut) for (let x = b.x0; x <= b.x1; x++) no.add(b.y * W + x);
  while (h < t && from[G] < 0) { const c = q[h++]; for (const d of [1, -1, W, -W]) { const n = c + d; if (n < 0 || n >= W * H || from[n] >= 0 || M.solid[n] || !M.kind[n] || no.has(n)) continue; from[n] = c; q[t++] = n; } }
  if (from[G] < 0) return []; const out = []; for (let c = G; c !== S; c = from[c]) out.push(c); return out.reverse();
}
// AUTO's walk along it: a point a few steps ahead on the whole route, worked out again now and then (invPathDir alone looks only 24 tiles past the
// straight line, and the longer road bends further than that)
function rdWalk(w, p, G, R) {
  const now = performance.now(), W = w.map.w, gx = Math.floor(G.x / T), gy = Math.floor(G.y / T); let Q = R.road;
  if (!Q || Q.w !== w || Q.gx !== gx || Q.gy !== gy || now - Q.at > 1500) Q = R.road = { w, gx, gy, at: now, L: rdRoute(w, p.x / T, p.y / T, G.x / T, G.y / T) };
  let k = -1, bd = 1e9; Q.L.forEach((c, i) => { const d = Math.hypot(c % W + 0.5 - p.x / T, Math.floor(c / W) + 0.5 - p.y / T); if (d <= bd) { bd = d; k = i; } });
  const i = k + 5; if (k < 0 || i >= Q.L.length) return invPathDir(w, p, G, R.D); const c = Q.L[i]; return invPathDir(w, p, { x: (c % W + 0.5) * T, y: (Math.floor(c / W) + 0.5) * T }, R.D);
}
// where packs stand on a way: on the worn road, clear of you, of the stops and of the glades
function rdPlace(w, path, way, had) {
  const M = w.map, W = M.w, p = w.player, pt = w.rift.pt, A = [...TRAIL.glades, ...(TRAIL.forks[pt.leg] || [])], out = [];
  const ok = path.map(c => [c % W, Math.floor(c / W)]).filter(([x, y]) => Math.hypot(x - p.x / T, y - p.y / T) > RD.clear && !A.some(o => ((x - o.x) / (o.rx + 1)) ** 2 + ((y - o.y) / (o.ry + 2)) ** 2 < 1) && ![5, 6].includes(M.kind[y * W + x]));
  if (ok.length < 3) return out; const n = clamp(Math.round(ok.length / RD.every), 1, RD.most);
  for (let i = 0; i < n; i++) {
    let [x, y] = ok[Math.floor((i + 0.5) / n * ok.length)], best = 1e9, at = [x, y];
    for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { if (M.kind[(y + b) * W + x + a] !== 2) continue; const side = [1, -1, W, -W].filter(d => M.kind[(y + b) * W + x + a + d] === 2).length, s = Math.hypot(a, b) + (4 - side) * 2; if (s < best) { best = s; at = [x + a, y + b]; } }
    if (![...had, ...out].some(q => Math.hypot(q.x - at[0], q.y - at[1]) < 11)) out.push({ x: at[0] + 0.5, y: at[1] + 0.5, way });
  }
  return out;
}
// one tower foe of this floor, in no fight's plan
function rdFoe(w, x, y) {
  const Rf = w.rift, f = Rf.floor, P = w.tplan || towerPlan(GAME, w), m = makeMonster(pick(P.cast), towerRank(f), x, y); m.maxHp = m.hp = Math.round(m.maxHp * (1 + f * TOWER.hpStep)); m.atk *= 1 + f * TOWER.atkStep; m.home = { x, y }; m.dir = randi(0, 3);
  const lure = typeof tmLure === 'function' && tmLure(w); if (lure || towerGolden(w)) towerGild(w, m); w.actors.push(m); return m;
}
function rdPack(w, q) {
  const n = Math.round(randi(...RD.n) * (1 + 0.5 * netDunHere(GAME).length)), pt = w.rift.pt; let made = 0;
  for (let i = 0; i < n; i++) for (let k = 0; k < 12; k++) { const a = i / n * 6.283 + Math.random(), d = 12 + Math.random() * (16 + k * 2), x = q.x * T + Math.cos(a) * d, y = q.y * T + Math.sin(a) * d * 0.8; if (w.blocked(x, y) || !mapReach(w.map, x, y)) continue; const m = rdFoe(w, x, y); m.rd = 1; m.rdWay = q.way; m.rdUp = 0; made++; break; }
  pt.met = (pt.met || 0) + made;
}
const rdGone = (w, why) => { w.actors = w.actors.filter(a => !(a.rd && !a.dead && why(a))); };
function rdTick(game, w) {
  const Rf = w.rift, pt = Rf && Rf.pt, tr = Rf && Rf.tr; if (!pt || !tr || pt.n == null || w.abLook !== 'p') return; const p = w.player, H = apHeroes(w), G = TRAIL.glades[pt.leg], L = pt.row[0], at = [p.x / T, p.y / T];
  if (w.rdPt !== pt) { w.rdPt = pt; w.rdL = []; w.rdA = w.rdB = false; w.rdPick = null; rdGone(w, a => rdWait(a)); }
  if (!w.rdA && !pt.over && !pt.fight && (pt.leg !== 2 || tr.mended)) {   // (past the bridge, once it stands)
    w.rdA = true; if (L && pt.at === 0) L.forEach((o, i) => { const q = apStop(pt.leg, i); w.rdL.push(...rdPlace(w, rdRoute(w, ...at, q.x, q.y), i, w.rdL)); }); else if (!L) w.rdL.push(...rdPlace(w, rdRoute(w, ...at, G.x, G.y), -1, w.rdL));
  }
  if (L && !w.rdB && pt.at > 0 && !pt.fight && !pt.over) { w.rdB = true; w.rdL = rdPlace(w, rdRoute(w, ...at, G.x, G.y), -1, []); }
  // the way is chosen: nobody waits on the others, and who followed you from there gives up
  if (L && pt.pick[0] != null && w.rdPick !== pt.pick[0]) { w.rdPick = pt.pick[0]; w.rdL = w.rdL.filter(q => q.way < 0); rdGone(w, a => a.rdWay !== w.rdPick || Math.hypot(a.x - p.x, a.y - p.y) > 220); } if (pt.pick[0] == null) w.rdPick = null;
  if (w.rdL.length) w.rdL = w.rdL.filter(q => { if (!H.some(h => Math.hypot(h.x - q.x * T, h.y - q.y * T) < RD.near)) return true; rdPack(w, q); return false; });
  if (pt.fight === 'hall' && !w.rdHall) { w.rdHall = true; w.rdL = []; rdGone(w, a => rdWait(a) || !H.some(h => Math.hypot(a.x - h.x, a.y - h.y) < 260)); } if (!pt.fight) w.rdHall = false;
  if (pt.fight === 'yard') rdGone(w, a => !H.some(h => Math.hypot(a.x - h.x, a.y - h.y) < 420));
  for (const a of w.actors) if (a.rd && !a.dead) a.rdUp = (a.chasing || a.hp < a.maxHp) && H.some(h => Math.hypot(h.x - a.x, h.y - a.y) < 420) ? 1 : 0;
}

// ---- THE WARDENS' SURPRISES
const RD_SAY = { hush: ['It can silence you: dash through its scream', '#5ae8d8'], call: ['It has friends nearby', '#ffb08a'], ward: ['Its skin is turning to stone', '#b8c8ff'], toxic: ['Mind the ground: it drips poison', '#9ae04a'] };
function rdWarden(f) { const W = RD.warden; if (f >= W.hushFrom && Math.random() < W.hush) return 'hush'; return f >= W.from && Math.random() < W.odds ? pick(['call', 'ward', 'toxic']) : ''; }
{ const base = towerSpawn; towerSpawn = w => {
  const n = w.actors.length, r = base(w), m = r && w.actors[n]; if (!m || !m.boss || m.other || !w.rift) return r; if (w.rift.wtF === w.rift.floor) return r; w.rift.wtF = w.rift.floor; m.wt = w.wtNext || rdWarden(w.rift.floor); w.wtNext = null;
  if (m.wt) w.timers.push({ t: 1500, fn: () => { if (!m.dead) GAME.toast(`${m.label}: ${RD_SAY[m.wt][0].toLowerCase()}`, RD_SAY[m.wt][1]); } }); return r;
}; }
function rdScream(w, b) {
  const W = RD.warden, R = W.reach, S = { orscream: true, tw: 1, id: Math.round(performance.now()), x: Math.round(b.x), y: Math.round(b.y), t: 0, warn: W.warn, dur: W.warn + R / ORSC.speed * 1000 + 100, f: { x0: b.x - R, x1: b.x + R, y0: b.y - R, y1: b.y + R } };
  w.fx.push(S); b.scream = { S, t: 0, base: b.scale, done: new Set() }; b.vx = b.vy = 0; floatText(w, b.x, b.y - (b.h || 26) * (b.scale || 1) - 8, 'SCREAM!', ORSC.col, 12); GAME.toast('The Warden draws breath · dash through its scream', ORSC.col);
}
function rdScreamTick(game, w, b, dt) {
  const X = b.scream, S = X.S; S.t = X.t += dt; if (S.t < S.warn) { b.scale = X.base * (1 + ORSC.rear * Math.sin(Math.min(1, S.t / S.warn * 1.25) * Math.PI / 2)); return; }
  if (!X.out) { X.out = true; b.scale = X.base; w.shake = Math.max(w.shake || 0, 2); } const r = (S.t - S.warn) / 1000 * ORSC.speed;
  for (const h of apHeroes(w)) { const G = h.netGid && game.net && game.net.guests && game.net.guests[h.netGid]; if (!X.done.has(h) && orscDist(S, h.x, h.y) <= r - (G && typeof nfBack === 'function' ? nfBack(G) / 1000 * ORSC.speed : 0)) { X.done.add(h); orscHit(w, h, RD.warden.ms); } }
  if (S.t >= S.dur) b.scream = null;
}
function rdWardens(game, w, dt) {
  for (const b of w.actors) {
    if (!b.wt || b.dead || b.dying) continue; const W = RD.warden, k = b.hp / Math.max(1, b.maxHp); if (b.scream) { rdScreamTick(game, w, b, dt); continue; }
    if (b.wt === 'hush' && !b.wtDone && k < 0.5 && b.state === 'free' && !b.windup && !b.dash) { b.wtDone = true; rdScream(w, b); }
    if (b.wt === 'call' && !b.wtDone && k < 0.6) { b.wtDone = true; floatText(w, b.x, b.y - (b.h || 26) * (b.scale || 1) - 8, 'TO ME!', '#ffb08a', 11); for (let i = 0; i < W.call; i++) { const q = findOpen(w, b.x + (i - 1) * 34, b.y + 26), m = rdFoe(w, q.x, q.y); m.aggro = true; w.rings.push({ x: q.x, y: q.y, r: 16, t: 0, col: '#ffb08a' }); } }
    if (b.wt === 'ward' && !b.wtDone && k < 0.5) { b.wtDone = true; b.shield = Math.max(b.shield || 0, Math.round(b.maxHp * W.ward)); floatText(w, b.x, b.y - (b.h || 26) * (b.scale || 1) - 8, 'STONE SKIN', '#b8c8ff', 11); w.rings.push({ x: b.x, y: b.y, r: 34, t: 0, col: '#b8c8ff' }); }
    if (b.wt === 'toxic' && k < 0.7 && (b.wtT = (b.wtT || 0) - dt) <= 0 && b.hazards) { b.wtT = W.pool; const p = w.player; for (const [x, y] of [[p.x, p.y], [b.x, b.y]]) hazard(b, { type: 'pool', x, y, r: 22, warn: 700, life: 6500, k: 0.1, poison: true, pal: ['#e8ffa0', '#8ad83a', 'rgba(30,70,10,0.6)'], col: '#9ae04a' }); }
  }
}
{ const base = updateTower; updateTower = (game, w, dt) => { if (w.rift && !w.rift.failed && !w.rift.ph) try { rdTick(game, w); rdWardens(game, w, dt); } catch (e) { if (!RD.warned) { RD.warned = true; RD.err = String(e && e.stack || e); console.warn('tower road', e); } } return base(game, w, dt); }; }
