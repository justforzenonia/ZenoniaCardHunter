'use strict';
// THE THREE SPARK LEVEL CARDS, ROUND TWO (2026-12-30, the user: "lets work on the 3 new level card and tere passie and effects", BUILD IT, all).
// Measured before: key 4 added nothing in a steady fight, all three showed the same blue flames, and Layer or Ki took 25 Ki for nothing.
// What each card always does is in goldcards.js skMods; here are its small passives, key 4 (the fight side and the picture) and its Layer and Ki twists.
//   gcuts THE THOUSAND CUTS   always: every nth hit lands a free cut. Key 4: a second cut follows every hit; when it ends the marks burst open
//   gecho THE GOLDEN ECHO     always: with no other foe about the echo comes back to the same one. Key 4: a bell's ring moves with you, its waves strike
//                             what is inside, and a small Z hangs over every foe it links (a spark on one is a spark on all: goldcards.js skSpark)
//   gendz THE ENDLESS Z       always: the next Zs fill twice as fast; all three full strike at once and it starts again. Key 4: three Zs over you light up as you hit, then drop on the foe one by one
// Second cuts, bursts and drops go through zsHurt (zspark.js): no new hit, no critical, no spark of their own, so nothing feeds itself.
// The fight side runs where the world runs and leaves a small plain picture on the hero, a.gv (net.js NET_ME), as Z SPARK does with a.zv.
const GKC = {
  cuts: { k: 0.4, kLayer: 0.6, wait: 90, burst: 0.5, burstKi: 1.2 },   // (the second cut's share of the hit; the burst's share of all of them on that foe)
  echo: { every: 1500, k: 3, hit: 180, wide: 1.3, heal: 0.03 },   // (a wave this often, for so many times your attack, less on each the more there are; Layer: a wider ring, twice as hard; Ki: each wave that hits heals)
  endz: { zs: 3, zsKi: 4, need: 5, k: 4, kLast: 5, layer: 1.5, boss: 0.03, gap: 260, fly: 240 },   // (hits to light a Z; a drop in average hits; never more than this share of a boss)
  hero: 0.5,   // (all of it on another hero: half)
  keep: 420,
};
// ---- THE SMALL PASSIVES. They join the table after the lists of ids for gear and random cards are made, so only these cards carry them
Object.assign(PASSIVES, {
  sprun:  { name: 'Chain Fury',   base: 8,   cap: 120, fmt: v => `+${v.toFixed(0)}% damage while your spark chain runs` },
  speye:  { name: 'Chain Eye',    base: 5,   cap: 60,  fmt: v => `+${v.toFixed(0)}% critical chance in a spark chain` },
  sphand: { name: 'Chain Hands',  base: 5,   cap: 60,  fmt: v => `+${v.toFixed(0)}% attack speed in a spark chain` },
  spz:    { name: 'Spark Power',  base: 6,   cap: 100, fmt: v => `+${v.toFixed(0)}% Z DAMAGE` },
  splong: { name: 'Long Chain',   base: 6,   cap: 60,  fmt: v => `your spark chain lasts ${v.toFixed(0)}% longer` },
  spwall: { name: 'Full Z Guard', base: 2,   cap: 25,  fmt: v => `a ${v.toFixed(0)}% HP shield when your Z fills` },
  spheal: { name: 'Full Z Rest',  base: 1,   cap: 12,  fmt: v => `heals ${v.toFixed(0)}% HP when your Z fills` },
});
const GKP = {
  gcuts: [['sprun', 'Sharp Edge'], ['speye', 'Fine Point'], ['sphand', 'Quick Hands'], ['spz', 'Heavy Hand']],
  gecho: [['spz', 'Ripple'], ['sprun', 'Ring Out'], ['splong', 'Low Hum'], ['spwall', 'Still Water']],
  gendz: [['sprun', 'No Last Page'], ['splong', 'Margin'], ['spheal', 'Next Line'], ['speye', 'Bold Stroke']],
};
const gkP = (h, id) => (h && h.passives && h.passives[id]) || 0, gkChain = h => !!(h && h.zs && h.zs.c);
{ const base = skMods; skMods = (world, h) => { const S = base(world, h); S.dmg *= 1 + gkP(h, 'spz') / 100; S.end = Math.round(S.end * (1 + gkP(h, 'splong') / 100)); S.crit += gkP(h, 'speye'); S.shield += gkP(h, 'spwall') / 100; return S; }; }
{ const base = skFull; skFull = (world, h, C, S) => { base(world, h, C, S); const v = gkP(h, 'spheal'); if (v && !h.dead) heal(world, h, h.maxHp * v / 100); }; }
{ const base = animSpeed; animSpeed = a => { const v = gkP(a, 'sphand'); return v && gkChain(a) ? base(a) * (1 + v / 100) : base(a); }; }
dmgBonusAdd('mastery', (world, att, def, opts) => { const v = gkP(att, 'sprun'); return v && opts && gkChain(att) ? { ...opts, base: opts.base * (1 + v / 100) } : opts; });

// ---- THE FIGHT SIDE. What runs is kept per hero, yours apart from the hero object (goldcards.js gdKey)
function gkR(world, h) {
  const K = gdKey(h); let R = K.gkr; if (!R || R.w !== world) R = K.gkr = { w: world, h, mine: K === GDK, t: 0, seq: 0, ev: [], q: [], n: 0, G: null };
  R.h = h; (world.gkrs = world.gkrs || new Set()).add(R); return R;
}
const gkEv = (R, kind, o) => { R.ev.push([++R.seq, kind, netIdOf(o), Math.round(o.x), Math.round(o.y - (o.z || 0)), R.t]); if (R.ev.length > 24) R.ev.shift(); };
function gkHurt(world, h, o, d) {   // (straight to its health, without the long white flash of a finisher)
  if (!zsLive(o) || o.invuln > 0 || !world.actors.includes(o)) return 0;
  const f = o.flashT || 0, was = o.hp; zsHurt(world, h, o, Math.max(1, Math.round(d * (o.kind === 'player' ? GKC.hero : 1))), true); o.flashT = f; return was - o.hp;
}
const gkRing = h => { const G = gdKey(h).goldK; return GOLDC.ring * (G && G.mode === 'layer' ? GKC.echo.wide : 1); };
const gkIn = (world, h) => { const r = gkRing(h); return enemiesOf(world, h).filter(o => zsLive(o) && !o.animalBody && !o.ward && !o.devGod && Math.hypot(o.x - h.x, (o.y - h.y) / 0.62) <= r); };
function gkCast(world, a, th, E) {   // key 4 (goldcards.js castSpell)
  const R = gkR(world, a), G = { th, E, w: world, mine: R.mine, t: 0, dur: GOLDC[th].ms(E), mode: '', marks: new Map(), sum: 0, hits: 0, last: null, wave: 0, lit: 0, part: 0, zs: GKC.endz.zs, drops: null, over: false };
  R.G = G; gdKey(a).goldK = G; if (th === 'gecho') G.need = 0; fightSfx(world, a, 'zcut', 1); return G;
}
// one of the hero's own blows has landed
function gkHit(world, h, o, dmg, cut) {
  const S = skOf(h), G = gdKey(h).goldK, on = G && G.w === world && G.t < G.dur && !G.over;
  if (S.nth) { const K = gdKey(h); K.gkN = (K.gkN || 0) + cut; if (K.gkN >= S.nth) { K.gkN -= S.nth; const R = gkR(world, h); R.q.push({ at: R.t + 60, o, d: dmg * S.nthK, kind: 1 }); } }
  if (!on) return; const R = gkR(world, h); G.sum += dmg; G.hits += cut; G.last = o;
  if (G.th === 'gcuts') R.q.push({ at: R.t + GKC.cuts.wait, o, d: dmg * (G.mode === 'layer' ? GKC.cuts.kLayer : GKC.cuts.k), kind: 0, G });
  else if (G.th === 'gendz' && G.lit < G.zs) { G.part += cut; while (G.part >= GKC.endz.need - 0.001 && G.lit < G.zs) { G.part -= GKC.endz.need; G.lit++; fightSfx(world, h, 'zcut', 0); } if (G.lit >= G.zs) G.part = 0; }
}
{ const base = zsHit; zsHit = (world, att, def, dmg, cx, cut = 1) => { base(world, att, def, dmg, cx, cut); if (att && att.zs && att.kind === 'player' && dmg > 0 && def.team !== att.team && !def.animalBody && critHero(att) === att) gkHit(world, att, def, dmg, cut); }; }
function gkEnd(world, h, R, G) {   // its time is up
  G.over = true; G.endT = R.t;
  if (G.th === 'gcuts') {
    let any = false; for (const [o, m] of G.marks) if (zsLive(o)) { gkHurt(world, h, o, m.sum * (G.mode === 'ki' ? GKC.cuts.burstKi : GKC.cuts.burst)); gkEv(R, 2, o); any = true; }
    G.marks.clear(); if (any) fightSfx(world, h, 'zcut', 1);
  } else if (G.th === 'gendz') { G.drops = []; for (let i = 0; i < G.lit; i++) G.drops.push({ i, at: R.t + 120 + i * GKC.endz.gap, o: null, done: false }); }
}
function gkTick(world, R, dt) {   // true: nothing left to do
  const h = R.mine ? world.player : R.h; if (!h || R.w !== world || !world.actors.includes(h)) return true; R.h = h; R.t += dt;
  const G = R.G; if (h.dead) { R.q.length = 0; if (G) { G.over = true; G.t = G.dur; R.G = null; } }
  if (R.q.length) R.q = R.q.filter(q => {
    if (q.at > R.t) return true; if (!zsLive(q.o)) return false; const d = gkHurt(world, h, q.o, q.d); if (d > 0) { gkEv(R, q.kind, q.o); if (q.G && !q.G.over) { const m = q.G.marks.get(q.o) || { n: 0, sum: 0 }; m.n++; m.sum += q.d; q.G.marks.set(q.o, m); } if (!(R.t < R.snd)) { R.snd = R.t + 95; fightSfx(world, h, 'zcut', 0); } }
    return false;
  });
  if (R.G && !G.over) {
    G.t += dt;
    if (G.th === 'gecho') {
      if (G.t >= G.wave * GKC.echo.every && G.wave * GKC.echo.every < G.dur - 200) { G.wave++; G.strike = R.t + GKC.echo.hit; if (typeof SFX !== 'undefined' && R.mine && typeof cueNote === 'function' && !(typeof SET !== 'undefined' && SET.chimes === false) && SFX.audio) { const A = SFX.audio(); if (A) cueNote(A, 1047, A.ac.currentTime + 0.01, 0.035); } }
      if (G.strike && R.t >= G.strike) {
        G.strike = 0; const L = gkIn(world, h).slice(0, 12), keep = [world.hitStop, world.slowmo, world.shake];
        for (const o of L) dealDamage(world, h, o, { base: h.atk * GKC.echo.k / Math.max(1, L.length) ** 0.8 * (G.mode === 'layer' ? 2 : 1), pop: 0, push: 0, plain: true, cut: o.kind === 'player' ? 0.5 : 1 });
        [world.hitStop, world.slowmo, world.shake] = keep; if (L.length && G.mode === 'ki') heal(world, h, h.maxHp * GKC.echo.heal);
      }
      G.link = gkIn(world, h).slice(0, 8);
    }
    if (G.t >= G.dur && !R.q.some(q => q.G === G)) gkEnd(world, h, R, G);
  }
  if (G && G.drops) for (const D of G.drops) if (!D.done) {
    if (!D.o && R.t >= D.at) { const o = zsLive(G.last) && world.actors.includes(G.last) ? G.last : zsNear(world, h, h.x, h.y, ZSP.reach, new Set()); if (!o) { D.done = true; continue; } D.o = o; }
    if (D.o && R.t >= D.at + GKC.endz.fly) {
      D.done = true; let d = G.sum / Math.max(1, G.hits) * (G.E >= 10 ? GKC.endz.kLast : GKC.endz.k) * (G.mode === 'layer' ? GKC.endz.layer : 1); if (D.o.boss || D.o.miniBoss || D.o.heavy) d = Math.min(d, (D.o.maxHp || 1) * GKC.endz.boss);
      if (gkHurt(world, h, D.o, d) > 0) { gkEv(R, 3, D.o); fightSfx(world, h, 'zcut', 1); } else if (!zsLive(D.o)) G.last = null;
    }
  }
  while (R.ev.length && R.t - R.ev[0][5] > GKC.keep) R.ev.shift();
  if (R.G && G.over && R.t - G.endT > GKC.keep && !(G.drops || []).some(D => !D.done || R.t - D.at < 800)) R.G = null;
  const g = R.G;
  h.gv = !g && !R.ev.length ? null : { s: R.id = R.id || netIdOf(h) + 'k', e: R.ev.map(e => e.slice(0, 5)), g: !g ? 0 : [g.th, g.mode, Math.round(g.t / 20) * 20, g.dur, g.over ? 1 : 0, g.wave,
    g.th === 'gcuts' ? [...g.marks].filter(([o]) => zsLive(o)).slice(0, 8).map(([o, m]) => [netIdOf(o), Math.min(6, m.n)]) : g.th === 'gecho' ? (g.over ? [] : (g.link || []).filter(zsLive).map(o => netIdOf(o))) : [g.lit, Math.round(g.part / GKC.endz.need * 10) / 10, g.zs, (g.drops || []).filter(D => D.o || D.done).map(D => [D.i, D.o ? netIdOf(D.o) : 0, D.done ? 1 : 0])]] };
  return !R.G && !R.ev.length && !R.q.length;
}
{ const base = updateEntities; updateEntities = (world, dt) => { if (world.gkrs && world.gkrs.size) for (const R of world.gkrs) if (gkTick(world, R, dt)) { world.gkrs.delete(R); if (R.h && R.h.gv) R.h.gv = null; } return base(world, dt); }; }
NET_ME.push('gv');
// THE GOLDEN ECHO with nobody else about: the echo comes back to those who took it. A boss's limit covers both together
{
  const base = zsFin;
  zsFin = (world, h, F, dt) => {
    const was = F.done, n0 = ((h.zs && h.zs.add) || []).length, r = base(world, h, F, dt); if (was || !F.done || !F.echo || !h.zs) return r;
    if ((h.zs.add || []).length > n0) return r;   // (it found others)
    const L = []; for (const T of F.foes) { const a = T.a; if (!zsLive(a)) continue; let all = T.all * F.echo.k; if (a.kind === 'monster' && (a.boss || a.miniBoss || a.heavy)) all = Math.min(all, (a.maxHp || 1) * ZSP.boss[F.k] * skOf(h).cap - T.all); if (all >= 1) L.push({ a, all: Math.round(all), sum: 0, owed: 0 }); }
    if (!L.length) return r; F.end = F.t + 520;   // (its number steps aside for the echo's)
    (h.zs.add = h.zs.add || []).push({ id: ++h.zs.id, k: F.k, full: true, t: -540, n: 0, lump: 0, done: false, wait: 0, ki: F.ki, N: Math.max(20, Math.round((F.N || ZSP.cuts[F.k]) * F.echo.k)), burn: F.burn, foes: L });
    return r;
  };
}
// ---- WITH A LAYER (RESONANCE) AND IN KI FORM (SOUL BURST, 25 Ki): levelcast.js had none for them, but took the Ki
//   Cuts    Layer: the second cuts are half as strong again, in your Layer's colours, 2 s longer      Ki: the burst at the end is more than twice as strong
//   Echo    Layer: a wider ring whose waves hit twice as hard                                         Ki: every wave that hits heals you
//   Endless Layer: the first Z is lit at once, and they hit half as hard again                        Ki: a fourth Z
{
  const base = lcCombo;
  lcCombo = (world, a, sp, mode) => {
    const th = GOLDC.order.find(t => GOLDC[t].sp === sp.sx); if (!th) return base(world, a, sp, mode);
    const G = gdKey(a).goldK; if (!G || G.w !== world || G.over) return;
    if (mode === 'ki') { const cost = LCOMBO.ki[th]; if ((a.chi || 0) < cost) { floatText(world, a.x, a.y - 58, `Soul Burst needs ${cost} Ki`, '#ffe9a8', 8); return; } a.chi -= cost; }
    G.mode = mode === 'layer' ? 'layer' : 'ki'; floatText(world, a.x, a.y - 58, mode === 'layer' ? 'RESONANCE' : 'SOUL BURST', mode === 'layer' ? GOLDC[th].col : '#ffe9a8', 10);
    if (th === 'gcuts' && mode === 'layer') G.dur += 2000; else if (th === 'gendz') { if (mode === 'layer') G.lit = 1; else G.zs = GKC.endz.zsKi; }
  };
}

// ---- THE PICTURES: Z SPARK's own letter and cuts (zspark.js), in each card's colours; in your Layer's while it resonates
const GKM = {
  gcuts: { top: '#fff2b8', mid: '#ffc23a', face: '#f58a12', edge: '#a84a00', line: '#3a1400', d: ['#1c0a02', '#3f1a06', '#8a4414'], cut: '#ff8a1a' },
  gecho: { top: '#ffffff', mid: '#ffe25a', face: '#f7ac10', edge: '#3a86d8', line: '#0a1c44', d: ['#0a1020', '#16284a', '#3a5c94'], cut: '#ffc81e' },
  gendz: { top: '#fff4c0', mid: '#dcaaff', face: '#a866f0', edge: '#6a2eb8', line: '#1e0a3c', d: ['#0e0618', '#26123e', '#5a3488'], cut: '#a866f0' },
};
const GKA = {};
function gkArt(th, L) {
  if (L) return zsArt(2, L); if (GKA[th]) return GKA[th]; const M = GKM[th], A = GKA[th] = { M: { ...M, num: { bands: [M.top, M.top, M.mid, M.mid, M.face, M.face], edge: M.line } }, cuts: new Map(), nums: new Map(), stack: [], bits: [], ...zsLetter(M) };
  return A;
}
// the small Z over a linked foe (art pixels: # face, o edge)
const GK_MINI = ['#######', '######o', '....##o', '...##o.', '..##o..', '.##o...', '######o', '#oooooo'];
function gkMini(A) {
  if (A.mini) return A.mini; const c = zsCan(11, 12), g = c.getContext('2d'), at = (x, y) => (GK_MINI[y] || '')[x] || '.';
  for (let y = -2; y < 10; y++) for (let x = -2; x < 9; x++) { const q = at(x, y); let col = null; if (q === '#') col = y < 2 ? A.M.top : A.M.mid; else if (q === 'o') col = A.M.edge; else { let n = false; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (at(x + i, y + j) !== '.') n = true; if (n) col = A.M.line; } if (col) { g.fillStyle = col; g.fillRect(x + 2, y + 2, 1, 1); } }
  return (A.mini = c);
}
// a slit a second cut leaves: a short tapered stroke, dark at its edge (half art pixels)
const GK_AT = [[-4, -3], [5, 1], [0, 6], [-7, 4], [3, -7], [8, -4]];
function gkMark(A, i) {
  const L = A.marks || (A.marks = []); if (L[i]) return L[i]; const c = zsCan(24), g = c.getContext('2d'), a = [0.75, 2.45, 0.5, 2.7, 0.95, 2.2][i], ca = Math.cos(a), sa = Math.sin(a), R = i % 2 ? 8 : 10;
  for (let p = 0; p < 3; p++) { g.fillStyle = [A.M.line, A.M.cut, A.M.top][p]; for (let k = -R * 2; k <= R * 2; k++) { const q = k / (R * 2), w = (1 - q * q) * 2.1 + [1.1, 0.3, -1][p]; if (w <= 0.3) continue; const s = Math.max(1, Math.round(w)); g.fillRect(Math.round(12 + ca * k / 2 - s / 2), Math.round(12 + sa * k / 2 - s / 2), s, s); } }
  return (L[i] = c);
}
// a ring on the ground, in art pixels: kind 0 the calm rim, 1 to GK_WAVE a wave on its way out
const GK_WAVE = 9, GK_RINGS = new Map();
function gkRingPic(A, th, r, f) {
  const key = th + A.M.mid + r + '_' + f; let c = GK_RINGS.get(key); if (c) return c; if (GK_RINGS.size > 44) GK_RINGS.clear();
  const R = Math.round(r), H = Math.round(r * 0.62); c = zsCan(R * 2 + 9, H * 2 + 9); const g = c.getContext('2d'), cx = R + 4, cy = H + 4, q = f / GK_WAVE, rr = f ? 14 + (r - 14) * (1 - (1 - q) * (1 - q)) : r, w = f ? 13 * (1 - q * 0.4) : 5, B = [A.M.edge, A.M.top, A.M.mid, A.M.mid, A.M.cut, A.M.edge];
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    const d = Math.hypot(x - cx, (y - cy) / 0.62) - rr; if (d > 1 || d < -w) continue; const k = (1 - d) / (w + 1), dot = BY4[y & 3][x & 3] / 16;
    if (f ? dot > 1.45 - k * 1.2 - q * 0.25 : k > 0.55 && dot > 1.05 - k * 0.85) continue;
    g.fillStyle = B[Math.min(5, Math.floor(k * 6))]; g.fillRect(x, y, 1, 1);
  }
  GK_RINGS.set(key, c); return c;
}
const GKV = new WeakMap();
const gkSee = (a, now) => { let V = GKV.get(a); if (!V) GKV.set(a, V = { seq: 0, cuts: [], last: [], wave: 0, waveAt: -1e9, drop: {}, th: null, at: 0, h: [0, 0, 0, 0] }); const v = a.gv, g = v && v.g; if (g && (V.th !== g[0] || g[2] < V.gt - 400)) Object.assign(V, { th: g[0], at: now, wave: 0, drop: {}, full: {}, h: [0, 0, 0, 0], open: true }); if (g) V.gt = g[2]; return V; };
const gkColour = (a, g) => gkArt(g ? g[0] : 'gcuts', g && g[1] === 'layer' ? heroLayer(a) || LAYER_ELS.holy : null);
// under everyone: the bell's rim and waves, and for the other two a small ring at the feet that runs out with their time
function gkGround(world, now) {
  for (const a of world.actors) {
    const v = a.gv, g = v && v.g; if (!g || a.dead) continue; const V = gkSee(a, now), A = gkColour(a, g), [th, mode, t, dur, over, wave] = g; if (over) continue;
    ctx.save(); ctx.imageSmoothingEnabled = false; const X = Math.round(a.x), Y = Math.round(a.y + 1), al = Math.min(1, t / 200, Math.max(0, dur - t) / 250);
    if (th === 'gecho') {
      const r = Math.round(GOLDC.ring * (mode === 'layer' ? GKC.echo.wide : 1)), put = (c, k) => { ctx.globalAlpha = k; ctx.drawImage(c, X - (c.width - 1) / 2, Y - (c.height - 1) / 2); };
      put(gkRingPic(A, th, r, 0), al * 0.9); if (wave !== V.wave) { V.wave = wave; V.waveAt = now; }
      if (!zsStill()) for (let i = 0; i < 2; i++) { const e = now - V.waveAt - i * 130; if (e >= 0 && e < 520) put(gkRingPic(A, th, r, 1 + Math.floor(e / 520 * GK_WAVE)), (i ? 0.45 : 0.9) * Math.min(1, (520 - e) / 160)); }
    } else {
      const left = 1 - t / dur, N = 40; ctx.globalAlpha = al; for (let i = 0; i < N; i++) { const q = i / N, an = q * Math.PI * 2 - Math.PI / 2, on = q <= left; if (!on && i % 3) continue; ctx.fillStyle = on ? (i % 4 ? A.M.mid : A.M.top) : A.M.edge; ctx.fillRect(X + Math.round(Math.cos(an) * 19), Y + Math.round(Math.sin(an) * 9), 1, 1); }
    }
    ctx.restore();
  }
}
{ const base = drawDust; drawDust = (world, now, ...r) => { base(world, now, ...r); try { gkGround(world, now); } catch (e) { if (!GKC.bad) { GKC.bad = String(e); console.warn('gold cast', e); } } }; }
// over everyone: the cuts, the marks, the small Zs, and the Zs that wait and drop
function gkDraw(world, now) {
  let any = false; for (const a of world.actors) if (a.gv || GKV.has(a)) { any = true; break; } if (!any) return;
  const t = ctx.getTransform(), n = Math.max(1, Math.round(t.a)), hs = Math.max(1, Math.round(n / 2)), still = zsStill(), sx = x => Math.round(t.a * x + t.e), sy = y => Math.round(t.d * y + t.f);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
  try {
    for (const a of world.actors) {
      const v = a.gv; if (!v && !GKV.has(a)) continue; const V = gkSee(a, now), g = v && v.g, A = g ? gkColour(a, g) : V.A || gkArt('gcuts'); if (g) V.A = A;
      if (v) for (const [q, kind, id, x, y] of v.e) if (q > V.seq || q < V.seq - 40) { V.seq = q; const o = { t: now, id, x, y, A }; if (kind < 2) V.cuts.push({ ...o, w: Math.floor(rand(0, ZS_WAYS)), dx: rand(-9, 9), dy: rand(-8, 8), big: kind === 1 }); else V.last.push(o); }
      if (V.cuts.length > 30) V.cuts.splice(0, V.cuts.length - 30);
      const at = o => { const m = o.id ? zsFind(world, o.id) : null; if (m) { o.x = m.x; o.y = m.y - (m.z || 0); } return o; };
      // THE THOUSAND CUTS opens with a crossing of cuts round the hero
      if (V.open && g) { V.open = false; if (g[0] === 'gcuts' && !still) for (let i = 0; i < 10; i++) V.cuts.push({ t: now + i * 32, id: netIdOf(a), x: a.x, y: a.y, A, w: i * 5 % ZS_WAYS, dx: Math.cos(i * 2.4) * 17, dy: Math.sin(i * 2.4) * 10, big: true }); }
      // (the marks a foe carries: small slits, one more for each blow, to 6)
      if (g && g[0] === 'gcuts' && !g[4]) for (const [id, m] of g[6]) { const o = zsFind(world, id); if (!o) continue; for (let i = 0; i < m; i++) { const c = gkMark(A, i), q = GK_AT[i]; ctx.drawImage(c, sx(o.x + q[0]) - 12 * hs, sy(o.y - (o.z || 0) - 13 + q[1]) - 12 * hs, 24 * hs, 24 * hs); } ctx.globalAlpha = 1; }
      V.cuts = V.cuts.filter(c => now - c.t < ZSP.cut[c.big ? 1 : 0] * 1.35);
      for (const c of V.cuts) { if (now < c.t) continue; at(c); const P = zsCut(c.A, 1, c.w, Math.min(ZS_RUN - 1, Math.floor((now - c.t) / (ZSP.cut[c.big ? 1 : 0] * 1.35) * ZS_RUN)), c.big); ctx.drawImage(P.c, sx(c.x + c.dx) + P.x * hs, sy(c.y - 14 + c.dy) + P.y * hs, P.c.width * hs, P.c.height * hs); }
      // (the burst, and a Z that lands: the last three strokes of a finisher, in the card's colours)
      V.last = V.last.filter(l => now - l.t < 330);
      for (const l of V.last) { at(l); const q = now - l.t, P = zsLast(l.A), X = sx(l.x) - 88 * hs, Y = sy(l.y) - 84 * hs; ctx.globalAlpha = q > 200 ? 1 - (q - 200) / 130 : 1; P.forEach((c, i) => { const f = still ? 1 : clamp((q - i * 35) / 35, 0, 1); if (!f) return; const w = Math.round(176 * f), x0 = i === 1 ? 176 - w : 0; ctx.drawImage(c, x0, 0, w, 112, X + x0 * hs, Y, w * hs, 112 * hs); }); ctx.globalAlpha = 1; }
      if (g && g[0] === 'gecho') { const c = gkMini(A), main = ZSV.c && !ZSV.out ? ZSV.id : 0; for (const id of g[6]) { if (id === main) continue; const o = zsFind(world, id); if (!o) continue; const s = zsSpot(o, now), y = s.y - 21 - (still ? 0 : Math.round(Math.sin(now / 300 + s.x) * 1)); if (zsTaken(s.x, y, 12, 12)) continue; ctx.drawImage(c, sx(s.x) - Math.round(5.5 * n), sy(y) - 6 * n, 11 * n, 12 * n); } }
      if (g && g[0] === 'gendz') gkZs(world, a, V, g, A, t, n, now, still);
      if (!v && !V.cuts.length && !V.last.length) GKV.delete(a);
    }
  } catch (e) { if (!GKC.bad) { GKC.bad = String(e); console.warn('gold cast', e); } } finally { ctx.restore(); }
}
// a smaller letter for the Zs that wait: 14 art pixels tall, Z SPARK's own shape and shading (full, empty and white)
const GK_Z = 14, GK_ZW = GK_Z + 4;
function gkLetter(A) {
  if (A.small) return A.small; const k = ZS_S / GK_Z, M = A.M, inn = (x, y) => zsIn(Math.floor((x + 0.5) * k), Math.floor((y + 0.5) * k)), [full, empty, white] = [0, 0, 0].map(() => zsCan(GK_ZW)), [a, b, c] = [full, empty, white].map(q => q.getContext('2d'));
  const px = (g, x, y, col) => { g.fillStyle = col; g.fillRect(x + 2, y + 2, 1, 1); };
  for (let y = -2; y < GK_Z + 2; y++) for (let x = -2; x < GK_Z + 2; x++) {
    if (inn(x, y)) { const e = !inn(x + 1, y) || !inn(x, y + 1), t = !inn(x - 1, y) || !inn(x, y - 1); px(a, x, y, e ? M.edge : t ? M.top : y < 4 ? M.mid : M.face); px(b, x, y, e ? M.d[0] : t ? M.d[2] : M.d[1]); px(c, x, y, '#ffffff'); }
    else { let n = 0; for (let q = -2; q < 3; q++) for (let p = -2; p < 3; p++) if (inn(x + p, y + q)) n = Math.max(n, 3 - Math.max(Math.abs(p), Math.abs(q))); if (n) for (const g of [a, b]) px(g, x, y, n === 2 ? M.line : '#000000'); }
  }
  return (A.small = { full, empty, white });
}
const GK_FAN = [[-17, -6], [-25, -23], [-17, -40], [-39, -36]];   // (where they stand: behind the hero's back, one over the other)
function gkZs(world, a, V, g, A, t, n, now, still) {   // THE ENDLESS Z: they wait behind the hero, fill with the blows, then drop on the foe one by one
  const [lit, part, zs, drops] = g[6], over = g[4], gone = new Map(drops.map(d => [d[0], d])), L = gkLetter(A), W = GK_ZW * n, up = Math.min(1, g[2] / 260), ease = 1 - (1 - up) * (1 - up);
  const s = a.dir === 1 ? 1 : a.dir === 3 ? -1 : V.to || 1; V.to = s; V.side = V.side === undefined ? s : V.side + (s - V.side) * 0.2; const F = V.full || (V.full = {});
  const put = (im, x, y, al, k = 1) => { const X = Math.round(t.a * x + t.e - W / 2), Y = Math.round(t.d * y + t.f - W / 2); ctx.globalAlpha = al; if (k >= 1) { ctx.drawImage(im, X, Y, W, W); return; } const top = 2 + Math.round((1 - k) * GK_Z); if (top < GK_ZW) ctx.drawImage(im, 0, top, GK_ZW, GK_ZW - top, X, Y + top * n, W, (GK_ZW - top) * n); };
  for (let i = zs - 1; i >= 0; i--) {
    const D = gone.get(i), k = i < lit ? 1 : i === lit && !over ? part : 0; V.h[i] += (k - V.h[i]) * 0.3; if (Math.abs(V.h[i] - k) < 0.04) V.h[i] = k; if (k === 1 && !F[i]) F[i] = now; else if (k < 1) F[i] = 0;
    const x = a.x + GK_FAN[i][0] * V.side * ease, y = a.y - (a.z || 0) - 4 + GK_FAN[i][1] * ease + (still ? 0 : Math.round(Math.sin(now / 420 + i * 1.3)));
    if (D) {
      if (D[2]) continue; const o = zsFind(world, D[1]); if (!o) continue; const S = V.drop[i] || (V.drop[i] = { t: now, x, y }), q = Math.min(1, (now - S.t) / GKC.endz.fly), tx = o.x, ty = o.y - (o.z || 0) - 16, at = u => { const e = u * u; return [S.x + (tx - S.x) * e, S.y + (ty - S.y) * e - Math.sin(u * Math.PI) * 30]; };
      if (!still) for (const [b, al] of [[0.24, 0.2], [0.12, 0.4]]) if (q > b) put(L.full, ...at(q - b), al); put(q > 0.85 && !still ? L.white : L.full, ...at(q), 1); continue;
    }
    if (over && i >= lit) continue; const e = now - (F[i] || -1e9);
    put(L.empty, x, y, ease); if (V.h[i] > 0) put(L.full, x, y, ease, V.h[i]); if (e < 80 && !still) put(L.white, x, y, ease);
  }
  ctx.globalAlpha = 1;
}
{ const base = zsDraw; zsDraw = (world, now) => { base(world, now); gkDraw(world, now); }; }
