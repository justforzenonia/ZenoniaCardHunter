'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_48.js'] = 1;
// ==== js/kispark.js ====
'use strict';
// KI SPARK (2026-12-29, the user: "i want ki spark to be alot of pnches instead of slashes when using ki"). Z SPARK (zspark.js) while a hero is in
// Ki form: an x4 critical makes a KI SPARK, the Ki twin of LAYER SPARK, in the Ki flame's orange, or its blue after a Ki Surge; and every finisher
// that begins in Ki form, silver and gold too, is a flurry of punches from the hero's side in place of the cuts, one big one landing the last blow.
// They are air punches, never a drawn fist (the user, the same day: "make it just air punches with out the ist").
// Counts, times, damage and the boss limits are Z SPARK's own. If Ki form ends before the finisher begins, it is cuts again and the KI SPARKs
// turn gold, as with a Layer. No pause, flash or shake. Pictures are kept in half art pixels, like the cuts.
const KIS = {
  pal: [null,
    { halo: '#4a1400', body: '#ff7a10', bloom: '#ff9a2e', inner: '#ffcf6e' },
    { halo: '#08245c', body: '#2f86f0', bloom: '#6accff', inner: '#dcf8ff' }],
  tone: [['#46536e', '#7d8cab', '#b4c0d6', '#e2e8f4', '#ffffff'], ['#8a5a00', '#e0980c', '#ffcc22', '#fff08a', '#fffef0'], ['#a02c06', '#ee6a0c', '#ffab2c', '#ffe48c', '#fffcf0'], ['#0a4a9a', '#42b6ff', '#7bcfff', '#b8e8ff', '#ffffff']],   // (silver, gold, Ki, Ki Surge: the deep edge to the white tip)
  ways: 16, run: 5, ms: 135, far: [40, 23, 8, 0, 0], size: [6, 9, 11, 12, 0], trail: [12, 26, 34, 0, 0],   // (a blast: directions, pictures, how long it is seen; picture by picture how far from the foe it still is, how wide its front, how long its wake)
  rings: [[], [], [[-21, 7]], [[-10, 13], [-26, 8]], [[-6, 16]]],   // (the pressure rings behind the front: where, how wide)
  shout: 90, word: 300, last: [110, 330],   // (a new ORA this often, how long one is read; the last fist lands, and is gone)
};
const zsKi = h => (h && h.chiT > 0 ? (kiIsBlue(h) ? 2 : 1) : 0);
const zsPal = (h, ki) => KIS.pal[ki] || heroLayer(h);
const KIS_RGB = new Map(), kisRgb = c => { let v = KIS_RGB.get(c); if (v === undefined) { const n = parseInt(c.slice(1), 16); KIS_RGB.set(c, v = (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0); } return v; };
// draws into one big scratch square, then keeps only the part that was used (a phone pays for every empty pixel too)
let KIS_PAD = null;
function kisPic(w, put) {
  if (!KIS_PAD || KIS_PAD.length < w * w) KIS_PAD = new Uint32Array(w * w); const d = KIS_PAD; let x0 = w, y0 = w, x1 = -1, y1 = -1;
  put((x, y, c) => { if (x < 0 || y < 0 || x >= w || y >= w) return; d[y * w + x] = kisRgb(c); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; });
  const W = Math.max(1, x1 - x0 + 1), H = Math.max(1, y1 - y0 + 1), c = zsCan(W, H), g = c.getContext('2d'), I = g.createImageData(W, H), o = new Uint32Array(I.data.buffer);
  for (let y = 0; y < H && x1 >= 0; y++) { const a = (y + y0) * w + x0; o.set(d.subarray(a, a + W), y * W); d.fill(0, a, a + W); }
  g.putImageData(I, 0, 0); return { c, x: x0, y: y0 };
}
// THE RUSH (2026-12-30, the user: "lets do itthe way, jojo adventure he says ororororororororo", then, in place of the fists, "use air canons
// pnches"): a rush of air cannon blasts from the hero's side, many at once, the shout piling up behind the hero, and one huge blast for the last blow. A
// blast is a curved front of pressed air with rings behind it, that burst open where it lands. The stars are the original game's hit stars
// (assets/ki_hooks.png, tools/build_ki_hooks.py). All in the five tones of the original skill effects.
function kisPx(name, w, h) {
  const K = KIS.px = KIS.px || {}; if (K[name]) return K[name]; const im = img('assets/' + name + '.png'); if (!im || !im.complete || !im.naturalWidth) return null;
  const c = zsCan(w, h), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return K[name] = g.getImageData(0, 0, w, h).data;
}
function kisStar(A, tone, i) {   // (3 the big star, 4 its rays alone, 5 a small one)
  const key = 'h' + i, had = A.cuts.get(key); if (had) return had; const D = kisPx('ki_hooks', 720, 120); if (!D) return null;
  const P = kisPic(120, px => { for (let y = 0; y < 120; y++) for (let x = 0; x < 120; x++) { const n = (y * 720 + i * 120 + x) * 4; if (D[n + 3]) px(x, y, tone[Math.min(4, Math.round(D[n] / 60))]); } });
  const out = { c: P.c, x: P.x - 60, y: P.y - 60 }; A.cuts.set(key, out); return out;
}
function kisAir(A, tone, way, f) {   // (its middle: the tip of the front)
  const key = 'a' + way + '_' + f, had = A.cuts.get(key); if (had) return had;
  const an = way * Math.PI / 8, ca = Math.cos(an), sa = Math.sin(an), R = 52, r = KIS.size[f], len = KIS.trail[f], thin = [2, 2, 2.2, 2.2, 1.6][f];
  const P = kisPic(R * 2, px => { for (let y = 0; y < R * 2; y++) for (let x = 0; x < R * 2; x++) {
    const u = (x - R) * ca + (y - R) * sa, v = (y - R) * ca - (x - R) * sa; let t = -1;
    // the wake: one streak, thinning
    const q = len ? (-u - r * 0.7) / len : 2; if (q >= 0 && q < 1 && Math.abs(v) < 2.6 * (1 - q)) t = q < 0.3 ? 3 : q < 0.65 ? 2 : 1;
    // the rings: seen from the side, the near half light and the far half deep; the last ones break up
    for (const [c, b] of KIS.rings[f]) { const a = b * 0.4, du = u - c, e = Math.hypot(du / a, v / b), g = Math.hypot(du / a / a, v / b / b) || 1, d = Math.abs(e * (e - 1) / g); if (d < thin && !(f === KIS.run - 1 && Math.sin(Math.atan2(v / b, du / a) * 5 + c) > 0.55)) t = d < thin * 0.5 ? (du > -a * 0.2 ? 4 : 2) : (du > -a * 0.2 ? 2 : 1); }
    // the front: a crescent, white along its nose
    if (r) { const o = r - Math.hypot(u + r, v), i = Math.hypot(u + r * 1.72, v) - r * 1.02; if (o > 0 && i > 0) t = o < 0.9 ? 1 : i < 0.9 ? 1 : o < 2.6 ? 4 : o < 4.2 ? 3 : 2; }
    if (t >= 0) px(x, y, tone[Math.max(0, t - (f ? 0 : 1))]);
  } });
  const out = { c: P.c, x: P.x - R, y: P.y - R }; A.cuts.set(key, out); return out;
}
const kisMid = a => a.y - (a.z || 0) - clamp((a.h || 26) * (a.scale || 1) * 0.42, 11, 34);
const kisWay = (h, a, off) => ((Math.round(Math.atan2((a.y - h.y) || 0, (a.x - h.x) || 0.01) / Math.PI * 8 + off) % 16) + 16) % 16;
function kisDraw(S, A, M, h, full, now, hs, sx, sy, k, ki, t, n, still) {
  const tone = KIS.tone[k < 2 ? k : ki + 1], put = (P, x, y, z) => { if (P) ctx.drawImage(P.c, x + P.x * hs * z, y + P.y * hs * z, P.c.width * hs * z, P.c.height * hs * z); };
  S.cuts = S.cuts.filter(c => now - c.t < KIS.ms);
  for (let i = S.cuts.length - 1; i >= 0; i--) { const c = S.cuts[i];   // (the newest first: the far ones lie under those that land)
    if (c.way === undefined) { c.way = kisWay(h, c.a, rand(-0.8, 0.8)); const an = c.way * Math.PI / 8, o = rand(-17, 17), d = rand(-5, 4); c.dx = -Math.sin(an) * o + Math.cos(an) * d; c.dy = Math.cos(an) * o * 0.85 + Math.sin(an) * d; }
    const f = Math.min(KIS.run - 1, Math.floor((now - c.t) / KIS.ms * KIS.run)), an = c.way * Math.PI / 8, x = sx(c.a.x + c.dx), y = sy(kisMid(c.a) + c.dy), far = KIS.far[f] * hs;
    if (f === 3 && c.star) put(kisStar(A, tone, 5), x + Math.round(Math.cos(an) * 7) * hs, y + Math.round(Math.sin(an) * 7) * hs, 1);
    put(kisAir(A, tone, c.way, f), x - Math.round(Math.cos(an) * far), y - Math.round(Math.sin(an) * far), 1);
  }
  // the last blow: a huge blast and the big star behind it (in a crowd the others get a plain one)
  const q = S.nAt ? now - S.nAt : 0;
  if (full && S.nAt && q < KIS.last[1]) for (const m of M) {
    const z = m === M[0] ? Math.max(1, Math.round(hs * 1.6)) / hs : 1;
    const w = kisWay(h, m.a, 0), an = w * Math.PI / 8, x = sx(m.a.x), y = sy(kisMid(m.a)), f = q < 40 ? 0 : q < 75 ? 1 : q < KIS.last[0] ? 2 : q < 250 ? 3 : 4, far = KIS.far[f] * hs * z;
    if (f > 2) put(kisStar(A, tone, m !== M[0] ? 5 : q < 220 ? 3 : 4), x + Math.round(Math.cos(an) * 10) * hs, y + Math.round(Math.sin(an) * 10) * hs, 1);
    put(kisAir(A, tone, w, f), x - Math.round(Math.cos(an) * far), y - Math.round(Math.sin(an) * far), z);
  }
}
// the shout, behind the hero: three words at most, the newest lowest, and a longer one with the last blow; only where no number stands
function kisShout(S, A, M, h, now, t, n, still) {
  const W = S.ora = S.ora || { L: [], at: 0, n: 0 }, side = M[0].a.x < h.x ? 1 : -1;
  if (!S.nAt && now - W.at >= (still ? 400 : KIS.shout * 1.4)) { W.at = now; W.L.push({ t: now, i: W.n++ }); }
  if (S.nAt && !W.end) { W.end = now; W.L = []; }
  W.L = W.L.filter(o => now - o.t < KIS.word).slice(-3);
  const say = (word, dx, y) => { const P = zsNum(A, word), w = P.width * n / t.a; for (const d of [side, -side]) if (!zsTaken(h.x + d * dx, y, w, 12)) { dmgPut(t, P, h.x + d * dx, y, n); return; } };
  if (W.end) { if (now - W.end < 520) say('ORAAA!', 24, h.y - 32); return; }
  for (const o of W.L) say('ORA!', [20, 32, 24][o.i % 3], h.y - 12 - (o.i % 3) * 12 - (still ? 0 : Math.round((now - o.t) / 100)));
}
// made ready while the Z fills, a few at a time, so the first punches don't stutter
function kisWarm(A, k, ki) {
  const tone = KIS.tone[k < 2 ? k : ki + 1]; let n = 0; for (let i = 3; i < 6; i++) if (!A.cuts.has('h' + i) && !kisStar(A, tone, i)) return false;
  for (let w = 0; w < 16; w++) for (let f = 0; f < KIS.run; f++) if (!A.cuts.has('a' + w + '_' + f)) { if (!kisAir(A, tone, w, f) || ++n >= 3) return false; } return true;
}

;
// ==== js/goldcast.js ====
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

;
// ==== js/layerslash.js ====
'use strict';
// THE CARD x4 LAYER (2026-12-28, the user: "change the x4 layer to a bunch of slashes same spark but it depends on the cards rarity sssplus 30
// hit go from that idea"; it replaces the card stack, kept in _scrapped/2026-12-28_layer_slashes): Z SPARK's own cuts in the Layer's colours,
// ending in the same Z across the foe. How many: each card gives 3 for every rank step (F 3, E 6 ... SSS 27, SSS+ 30), and the cards layered
// share: their average. The damage is the same whatever the number: the light cuts share LSL.share of it, the last one lands the rest.
// Each cut is a real hit with its own number and its own chance of a critical, and they make sparks. What a hit sets off besides damage (Ki, MP,
// gear wear, guard drain, a boss's combo break, Z DAMAGE's average hit) counts by its weight, opts.cut (combat.js): the light ones together weigh
// as much as the three light cards did. A hero (a rival, an invader) takes them as four blows, as before, so a guard that counts hits is fair.
// No pause, no flash, no camera. The fight side leaves a small picture of it on the hero, a.zl, for the drawing and for a friend's own screen.
const LSL = { per: 3, share: 0.5, gap: [35, 110], span: 700, r: 34, last: 64, foes: 8, jump: 150, snd: 95, wait: 700, stay: 420, hero: 0.1 };
const lslHits = cards => { const L = cards.filter(Boolean); return Math.max(LSL.per, Math.round(LSL.per * (1 + L.reduce((s, c) => s + clamp(c.tier || 0, 0, 9), 0) / Math.max(1, L.length)))); };
function layerSlash(world, a, picks, target, tp, total, C) {
  const P = LAYER_ELS[a.layerEl || 'holy'] || LAYER_ELS.holy, N = lslHits(picks.map(p => (p.fusion ? a.fusion : p.sp))), gap = clamp(LSL.span / N, LSL.gap[0], LSL.gap[1]);
  (world.lslash = world.lslash || []).push({ id: a.lslId = (a.lslId || 0) + 1, a, t: 0, N, n: 0, t0: C - (N - 1) * gap, gap, foe: target || null, x: tp.x, y: tp.y, total, el: P.dmg, cards: picks.length, owe: new Map(), snd: 0, wait: 0, end: 0 });
}
const lslNear = (world, a, x, y, r) => enemiesOf(world, a).filter(o => zsLive(o) && !o.animalBody && Math.hypot(o.x - x, (o.y - y) * 1.3) < r + 6).sort((m, n) => Math.hypot(m.x - x, m.y - y) - Math.hypot(n.x - x, n.y - y)).slice(0, LSL.foes);
function lslHit(world, B, o, last) {
  const a = B.a, hero = o.kind === 'player', K = B.total * (hero ? LSL.hero : LSL.share / (B.N - 1));
  if (hero && !last && Math.floor(B.n * 4 / B.N) === Math.floor((B.n - 1) * 4 / B.N)) return;
  const base = (last ? B.total * (hero ? 1 - LSL.hero * 3 : 1 - LSL.share) : K) + (hero ? 0 : B.owe.get(o) || 0), was = o.juggled;
  const hit = dealDamage(world, a, o, last ? { base, el: B.el, status: true, stBase: B.total * 0.7, spell: true, launch: 300, pop: 260 } : { base, el: B.el, spell: true, plain: true, reacted: true, push: 6, cut: hero ? 1 : 3 / (B.N - 1) });
  // (a foe on the ground or just out of a dash can't be hit: what it missed waits for the next cut; and light cuts don't use up a juggle)
  if (!last && hit && B.n % 6 === 1) o.flashT = 50;
  if (!hero) B.owe.set(o, hit === false ? base : 0); if (!last && was !== undefined && o.state === 'air' && o.hp > 0) o.juggled = was;
}
function lslTick(world, B, dt) {   // true: over
  const a = B.a; B.t += dt; if (B.end) { if (B.t > B.end) { if (a.zl && a.zl[0] === B.id) a.zl = null; return true; } return false; }
  if (a.dead || a.dying || !world.actors.includes(a)) { a.zl = null; return true; }
  // on the foe while it lives, then on to the nearest one
  if (B.foe && (!zsLive(B.foe) || !world.actors.includes(B.foe))) B.foe = zsNear(world, a, B.x, B.y, LSL.jump, new Set());
  if (B.foe) { B.x = B.foe.x; B.y = B.foe.y; }
  if (B.t < B.t0) return false;
  let to = Math.min(B.N, Math.floor((B.t - B.t0) / B.gap) + 1), L = lslNear(world, a, B.x, B.y, LSL.r);
  if (to === B.N && B.foe && (B.foe.invuln > 0 || B.foe.state === 'down') && (B.wait += dt) < LSL.wait) to = B.N - 1;   // (it can't be hurt just now: a moment's patience for the last one)
  const keep = [world.hitStop, world.slowmo, world.shake];
  while (B.n < to && B.n < B.N - 1) { B.n++; for (const o of L) if (zsLive(o)) lslHit(world, B, o, false); }
  [world.hitStop, world.slowmo, world.shake] = keep;
  if (B.n < to) {
    B.n = B.N; B.end = B.t + LSL.stay; L = lslNear(world, a, B.x, B.y, LSL.last);
    for (const o of L) lslHit(world, B, o, true); [world.hitStop, world.slowmo] = keep;
    if (world.objects && typeof hitProps === 'function') hitProps(world, { x: B.x - LSL.last, y: B.y - LSL.last * 0.75, w: LSL.last * 2, h: LSL.last * 1.5 }, a);
    world.rings.push({ x: B.x, y: B.y, r: 46, t: 0, col: layerPal(a).bloom }); fightSfx(world, a, 'zcut', 1);
    // (its name, small and at the foe's feet, clear of the numbers and the Z)
    if (a.kind === 'player') floatText(world, B.x, B.y + 22, `CARD ×${B.cards} LAYER · ${B.N} HITS`, '#ffd23f', 10);
  } else if (B.n && B.t >= B.snd) { B.snd = B.t + LSL.snd; fightSfx(world, a, 'zcut', 0); }
  a.zl = [B.id, B.n, B.N, (L.length ? L : [B]).map(o => [o === B ? 0 : netIdOf(o), Math.round(o.x), Math.round(o.y - (o.z || 0))])];
  return false;
}
{ const base = updateEntities; updateEntities = (world, dt) => { if (world.lslash && world.lslash.length) world.lslash = world.lslash.filter(B => !lslTick(world, B, dt)); return base(world, dt); }; }
NET_ME.push('zl');

// ---- the picture (world.js calls it for a hero with a.zl), in Z SPARK's own cuts and last strokes
const LSLV = new WeakMap();
function drawLayerSlash(world, a) {
  const v = a.zl; if (!v) { LSLV.delete(a); return; } const now = performance.now(), [id, cuts, N, foes] = v, still = zsStill();
  let S = LSLV.get(a); if (!S || S.id !== id) LSLV.set(a, S = { id, n: 0, cuts: [], at: 0 });
  const A = zsArt(2, heroLayer(a) || LAYER_ELS.holy), M = foes.map(([i, x, y]) => ({ o: i ? zsFind(world, i) : null, x, y }));
  if (cuts > S.n) {
    const most = typeof QL !== 'undefined' && QL.lv >= 3 ? 20 : 44;
    for (let i = Math.max(S.n, cuts - 6); i < cuts; i++) { const big = i % 10 === 9; M.forEach((m, j) => { if (still ? i % 4 : M.length > 4 && !big && (i + j) % 2) return; S.cuts.push({ t: now, m, x: rand(-14, 14), y: rand(-11, 11), w: Math.floor(rand(0, ZS_WAYS)), big }); }); }
    if (S.cuts.length > most) S.cuts.splice(0, S.cuts.length - most); if (cuts >= N) { S.at = now; S.end = M; } S.n = cuts;
  }
  const t = ctx.getTransform(), n = Math.max(1, Math.round(t.a)), hs = Math.max(1, Math.round(n / 2)), at = m => (m.o && !m.o.remove ? [m.o.x, m.o.y - (m.o.z || 0)] : [m.x, m.y]), sx = x => Math.round(t.a * x + t.e), sy = y => Math.round(t.d * y + t.f);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1;
  S.cuts = S.cuts.filter(c => now - c.t < ZSP.cut[c.big ? 1 : 0]);
  for (const c of S.cuts) { const T = ZSP.cut[c.big ? 1 : 0], P = zsCut(A, 2, c.w, Math.min(ZS_RUN - 1, Math.floor((now - c.t) / T * ZS_RUN)), c.big), [x, y] = at(c.m); ctx.drawImage(P.c, sx(x + c.x) + P.x * hs, sy(y - 14 + c.y) + P.y * hs, P.c.width * hs, P.c.height * hs); }
  const q = now - S.at; if (S.at && q < 400) {
    const P = zsLast(A); ctx.globalAlpha = q > 250 ? 1 - (q - 250) / 150 : 1;
    for (const m of S.end) { const p = at(m), X = sx(p[0]) - 88 * hs, Y = sy(p[1]) - 84 * hs; P.forEach((c, i) => { const f = clamp((q - i * 45) / 45, 0, 1); if (!f) return; const w = Math.round(176 * f), x0 = i === 1 ? 176 - w : 0; ctx.drawImage(c, x0, 0, w, 112, X + x0 * hs, Y, w * hs, 112 * hs); }); }
  }
  ctx.restore();
}

;
// ==== js/omegachain.js ====
'use strict';
// OMEGAKINGX'S LEVEL CARD AND HIS SPEED (2026-12-28, the user: "omegaking x has the level card chain equiped and attack speed will always
// be x2 then the player it invaes stats").
//   CHAIN   The Unbroken Chain is in his level slot: two ground blows, the launcher, air blows, the slam (invcards.js). The card's level
//           follows the hunter's (1 at level 1, 5 from level 60), as his skill does (omegabrain.js). He doesn't finish every string.
//   SPEED   he lands two swings in the time the hunter he came for needs for one, whatever their class, gear, buffs or Ascension give
//           them at that moment (their Frenzy counts, so his is always twice it). A hunter who is frozen doesn't slow him; being frozen himself does.
// Both in his invasions and in ranked. A friend's screen is told his speed (net.js am, from a.animMul).
const OMC = { x: 2, full: [0.4, 0.9], open: 0.75, reach: 60 };   // (full: how often a string goes all the way to the slam, at skill 0 and 1; open: how often he goes for the launcher)
const omcHost = () => !(window.GAME && GAME.net && GAME.net.role === 'guest');
const omcState = a => { const G = window.GAME; if (!G || !a || !a.omg) return null; if (G.omg && G.omg.id === a.omg) return G.omg; const O = typeof omrOf === 'function' && G.arena ? omrOf(G) : null; return O && O.id === a.omg ? O : null; };
// the hunter whose numbers he has
function omcHunter(a) { const G = window.GAME, O = omcState(a); if (!O) return null; return O === G.omg ? omgActor(G, O.world || G.world, O.who) : G.world && G.world.player; }
const omcCard = a => { const O = omcState(a); return O ? Math.round(1 + 4 * omkSkill(O.lv)) : 0; };
{
  const lv = ivChainLv, tick = ivChainTick;
  ivChainLv = a => (a && a.omg ? (omcHost() && omcCard(a) ? lvEff(omcCard(a)) : 0) : lv(a));
  ivChainTick = (w, dt) => { tick(w, dt); if (!omcHost()) return; for (const a of w.actors) if (a.omg && omcState(a)) tick({ player: a, particles: w.particles }, dt); };
}
// how fast his swing `name` runs: its own pictures fitted to half the hunter's time
function omcSpeed(a, name) {
  const p = omcHunter(a); if (!p) return 0; const now = performance.now(), M = a.omcM || (a.omcM = {}), c = M[name]; if (c && now - c.at < 120 && now >= c.at) return c.v;
  const me = Object.assign(Object.create(p), { state: 'attack', running: false, status: {} }), len = seqDur(animSeq(me, name), animSpeed(me)), own = seqDur(animSeq(a, name), 1);
  const v = len > 0 && own > 0 ? OMC.x * own / len : 0; M[name] = { at: now, v }; return v;
}
{
  const base = animSpeed;
  animSpeed = a => {
    if (!a.omg || a.state !== 'attack' && omcHost()) return base(a);
    if (!omcHost()) return a.animMul > 1 && /^atk/.test(a.anim) ? CLASSES[a.cls].anim * a.animMul : base(a);
    const v = /^atk/.test(a.anim) ? omcSpeed(a, a.anim) : 0; if (!v) return base(a);
    a.animMul = v / CLASSES[a.cls].anim; return v * (a.status.freeze ? 0.6 : 1);
  };
  const step = stepWorld;
  stepWorld = (w, ...r) => { const q = step(w, ...r); if (omcHost()) for (const a of w.actors) if (a.omg && a.state !== 'attack' && a.animMul !== 1) a.animMul = 1; return q; };
}
// his brain in the middle of the string (omegabrain.js, part 5): how many air blows this time, judged once as he leaps
function omcPress(a, B, dm) {
  if (!a.ivUp) { B.airTo = null; return null; }
  if (B.airTo == null) { const H = IVCH.air(ivChainLv(a)); B.airTo = Math.random() < omkMix(OMC.full, B.s) ? H + 1 : Math.floor(rand(1, H)); }
  return a.ivN - 3 < B.airTo && dm < OMC.reach;
}

;
// ==== js/towermix.js ====
'use strict';
// WHO STANDS IN THE ABYSS TOWER (2026-12-28, the user: "abyssal tower spawn the same enemies spice it up please, add random golden enemies
// that have x10 stats"). tower.js built every floor from its land's first list only: 29 of the 52 monsters, the same 6 from floor 33 on, and
// one and the same Warden. Now each floor is planned when it opens (towerPlan):
//   THE LADDER   all 52, weakest first: floor 1 draws from the 15 weakest, and the window climbs with the floors (three floors up, two steps on,
//                the weakest dropping out). Measured against the old lists: as strong, floor for floor, as each land's own monsters were.
//   THE THEME    one element, one land, two elements side by side, a captain with its pack, or a mix; never the last floor's theme, and
//                the last floor's monsters are taken only when there are no others. At most TMIX.cast kinds a floor.
//   THE WARDEN   from the strong half of the ladder, not one of your last four (kept in pr.tower.wd), with guards of its own element.
//                P.bosses' k lifts a slighter one to the strength of the land's strongest, so a Warden is as hard as before.
//   THE GROUND   is one stone hall since the overhaul (abyss.js); the land still changes every 8 floors for the cards a floor pays.
// How many monsters stand there at once is as before (tower.js TOWER.alive). The host plans; friends see only Rf.th, the theme's name.
const TMIX = { share: { 1: [1, 1], 2: [0.6, 0.8], 3: [0.45, 0.65] },   // (one, two or three Wardens at once: each one's share of a lone one's health and attack)
  two: [20, 0.3], three: [60, 0.2], cards: [[40, 2], [15, 1]], card: 0.6,   // (from which floor, how often; cards: from floor 15 one, from 40 up to two)
  from: 15, up: 1.5, low: 1.2, late: [[40, 8], [32, 14]], cast: 6, wardens: 4,
  el: { fire: 'FIRE', ice: 'ICE', earth: 'EARTH', wind: 'WIND', lightning: 'LIGHTNING', poison: 'POISON', dark: 'DARK', holy: 'HOLY' },
  ranged: new Set(['bolt', 'beam', 'rain', 'pillar']),
  odds: [['el', 3], ['land', 2], ['two', 2], ['pack', 2], ['mix', 1]] };
const tmixEl = id => ((SPECIES[id] || {}).spell || {}).el || '';
const tmixLand = z => [...ZONES[z].mobs, ...(ZONES[z].mobs2 || [])];
const tmixLadder = (() => { let L = null; return () => L || (L = [...new Set(ZONES.flatMap((Z, z) => tmixLand(z)))].filter(id => D.monsters[id] && SPECIES[id]).sort((a, b) => SPECIES[a].hp * SPECIES[a].dmg - SPECIES[b].hp * SPECIES[b].dmg)); })();
const tmixWindow = f => { const L = tmixLadder(); const late = TMIX.late.find(q => f > q[0]); return L.slice(late ? late[1] : Math.min(30, Math.floor((f - 1) * TMIX.low)), TMIX.from + Math.floor((f - 1) * TMIX.up)); };
const tmixShuffle = L => { const a = L.slice(); for (let i = a.length - 1; i > 0; i--) { const j = randi(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// n of a list, the ones of the last floor only when nothing else is left
const tmixTake = (L, n, last) => tmixShuffle(L).sort((a, b) => last.includes(a) - last.includes(b)).slice(0, n);
// who the Wardens of floor f could be: two sets, one for each gate (abyss.js abOpen); each one, two or three kinds, from the strong half of the ladder
function abWardens(game, w, f) {
  const T2 = towerOf(game.profile), wd = Array.isArray(T2.wd) ? T2.wd : [], win = tmixWindow(f), tough = win.slice().sort((a, b) => SPECIES[b].hp - SPECIES[a].hp).slice(0, Math.ceil(win.length / 2)), all = [...tmixShuffle(tough.filter(id => !wd.includes(id))), ...tmixShuffle(tough.filter(id => wd.includes(id)))];
  const n = () => (f >= TMIX.three[0] && Math.random() < TMIX.three[1] ? 3 : f >= TMIX.two[0] && Math.random() < TMIX.two[1] ? 2 : 1); let at = 0; return [n(), n()].map(k => Array.from({ length: k }, () => all[at++ % all.length]));
}
// A WARDEN'S CARDS: from floor 15 it may hold a card or two of any kind, and casts them in turn (they are never dropped: the Abyss gives shards only)
function abDealCards(f) {
  const Q = TMIX.cards.find(q => f >= q[0]); if (!Q || Math.random() >= TMIX.card) return [];
  const n = randi(1, Q[1]), pool = SPECIES_IDS.filter(id => { const s = SPECIES[id]; return s && s.spell && !s.raid && s.spell.a !== 'buff' && !s.spell.sup; }), out = [];
  for (let i = 0; i < n && pool.length; i++) out.push({ sp: pick(pool), tier: Math.min(9, towerRank(f) + 1) }); return out;
}
function abBossCards(m, cards) {
  const L = (cards || []).map(c => { const s = cardSpell(makeCard(c.sp, c.tier)); return s && !s.sup ? [c, s] : null; }).filter(Boolean); if (!L.length) return;
  m.abCards = L.map(q => q[0]); m.spells = [m.spell, ...L.map(q => q[1])].filter(Boolean); m.spell = L[0][1]; if (m.ai) m.ai.cast = rand(2500, 4000);
}
function towerPlan(game, w) {
  const Rf = w.rift, f = Rf.floor, old = w.tplan || {}, last = old.cast || [], win = tmixWindow(f), T2 = towerOf(game.profile);
  let P;
  if (towerBoss(f)) {
    const L = Rf.bsPick || (Rf.bsPick = abWardens(game, w, f)[0]), boss = L[0], own = win.filter(id => !L.includes(id) && tmixEl(id) === tmixEl(boss));
    T2.wd = [...(Array.isArray(T2.wd) ? T2.wd : []), ...L].slice(-TMIX.wardens);
    const top = ZONES[Rf.zone].mobs.filter(id => D.monsters[id]).map(id => SPECIES[id]).sort((a, b) => b.hp - a.hp)[0], S = TMIX.share[L.length];
    P = { key: 'boss', name: '', boss, bosses: L.map(sp => ({ sp, k: [Math.max(1, top.hp / SPECIES[sp].hp), Math.max(1, top.dmg / SPECIES[sp].dmg)], hp: S[0], atk: S[1], cards: abDealCards(f) })), cast: own.length > 1 ? tmixTake(own, 3, last) : [...own, ...tmixTake(win.filter(id => !L.includes(id) && !own.includes(id)), 3 - own.length, last)] };
  } else {
    const K = towerKind(f), far = K.casters ? win.filter(id => TMIX.ranged.has(SPECIES[id].spell && SPECIES[id].spell.a)) : win, L = far.length >= 4 ? far : win, by = {};
    for (const id of L) { const e = tmixEl(id); if (TMIX.el[e]) (by[e] = by[e] || []).push(id); }
    const ok = [], add = (kind, key, name, make) => { if (key !== old.key) ok.push({ kind, key, name, make }); };
    for (const e in by) if (by[e].length >= 3) add('el', e, TMIX.el[e], () => ({ cast: tmixTake(by[e], TMIX.cast, last) }));
    ZONES.forEach((Z, z) => { const M = L.filter(id => tmixLand(z).includes(id)); if (M.length >= 4) add('land', 'z' + z, Z.name.split(' ')[0].toUpperCase(), () => ({ cast: tmixTake(M, TMIX.cast, last) })); });
    const two = tmixShuffle(Object.keys(by).filter(e => by[e].length >= 2)).slice(0, 2);
    if (two.length > 1) add('two', two.slice().sort().join(), two.map(e => TMIX.el[e]).join(' & '), () => ({ cast: two.flatMap(e => tmixTake(by[e], 2, last)) }));
    add('pack', 'pack', 'PACK', () => { const lead = pick(win.slice(-Math.ceil(win.length / 3))), kin = L.filter(id => id !== lead && ZONES.some((Z, z) => tmixLand(z).includes(id) && tmixLand(z).includes(lead))); return { lead, cast: tmixTake(kin.length > 2 ? kin : L, 3, last) }; });
    add('mix', 'mix', 'MIXED', () => ({ cast: tmixTake(L, TMIX.cast, last) }));
    const odds = TMIX.odds.filter(([k]) => ok.some(o => o.kind === k)); let r = Math.random() * odds.reduce((s, o) => s + o[1], 0), kind = odds[0][0];
    for (const [k, n] of odds) { kind = k; if ((r -= n) < 0) break; }
    const o = pick(ok.filter(q => q.kind === kind)); P = Object.assign({ key: o.key, name: o.name }, o.make());
  }
  Rf.th = P.name; w.tplan = P;
  for (const id of [...P.cast, P.lead, ...(P.bosses || []).map(b => b.sp)]) if (id) { const B = D.monsters[id], t = towerRank(f); img(B.imgs[Math.min(B.imgs.length - 1, t >= 8 ? 3 : t >= 6 ? 2 : t >= 4 ? 1 : 0)]); }   // (their pictures are fetched before they step in; which one: combat.js makeMonster)
  return P;
}
const towerTitle = Rf => (Rf.th === 'PACK' ? towerKind(Rf.floor).name + ' · CAPTAIN' : `${Rf.th ? Rf.th + ' ' : ''}${towerKind(Rf.floor).name}`);
{ const base = enterTower; enterTower = (game, f, ...a) => { const w0 = game.world, r = base(game, f, ...a), w = game.world; if (w !== w0 && w.rift && w.rift.tower) w.tstart = f; return r; }; }

// ---- GOLDEN ENEMIES (the user picked ten times everything): about one tower monster in 40, never two at once, none before floor 5. Ten times
// the health, attack and defence, ten times the EXP, and 25 Abyssal Shards. In shining gold, with its bar and gold name always up.
const TGOLD = { from: 5, chance: 1 / 40, mul: 10, scale: 1.25, card: 2, least: 4, filter: 'sepia(1) saturate(4.3) hue-rotate(-7deg) brightness(1.18) drop-shadow(0 0 3px #ffd23f)' };
const goldie = a => !!a && (!!a.golden || (a.kind === 'monster' && typeof a.label === 'string' && a.label.startsWith('Golden ')));   // (a friend's game only has the label)
const towerGolden = w => w.rift.floor >= TGOLD.from && Math.random() < TGOLD.chance * (abHas(w, 'gold') ? 3 : 1) && !w.actors.some(a => a.golden && !a.dead);
function towerGild(w, m) {
  m.golden = true; m.elite = null; m.eliteRoll = true; m.foeRole = null;   // (no elite and no Warleader on top: they would take its golden name; foeelite.js, foeroles.js)
  m.maxHp = m.hp = Math.round(m.maxHp * TGOLD.mul); m.atk *= TGOLD.mul; m.def *= TGOLD.mul; m.scale = (m.scale || 1) * TGOLD.scale;
  m.label = `Golden ${typeof apSwarm === 'function' && apSwarm(w) ? 'Zombie' : (SPECIES[m.sp] || {}).name || 'monster'}`; SFX.golden(); if (window.GAME) GAME.toast(`A ${m.label} steps in!`, '#ffd23f');
}
{ const base = onMonsterKill; onMonsterKill = (game, w, m, ...a) => {
  const r = base(game, w, m, ...a); if (!m || !m.golden) return r;
  game.gainExp(killExp(m.tier) * (TGOLD.mul - 1));   // (no gold and no card since 2026-12-28: 25 Abyssal Shards instead, abyss.js)
  return r;
}; }
// (a friend's share of the EXP; the gold is shared by gainGold and the card lies on the ground for whoever takes it)
{ const base = netKillHooks; netKillHooks = (game, w, K, ...a) => { const r = base(game, w, K, ...a); if (K && K.gd && game.profile) netGainExp(game, killExp(K.tier || 0) * (TGOLD.mul - 1)); return r; }; }
// a few golden sparks on it, still and small
{ const base = drawActor; drawActor = (a, now, ...r) => {
  const out = base(a, now, ...r); if (!a.golden && !goldie(a) || a.dead) return out;
  const h = (a.h || 26) * (a.scale || 1); ctx.fillStyle = '#fff6b0';
  for (let i = 0; i < 3; i++) { const q = now / 900 + i / 3, n = Math.floor(q), f = q - n; if (f > 0.55) continue; const x = Math.round(a.x + (Math.abs(Math.sin(n * 7.3 + i * 2.1)) - 0.5) * h * 0.8), y = Math.round(a.y - (a.z || 0) - h * (0.2 + 0.7 * Math.abs(Math.sin(n * 3.7 + i)))); ctx.fillRect(x, y, 1, 1); if (f > 0.15 && f < 0.4) { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); } }
  return out;
}; }

;
// ==== js/abyss.js ====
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

;
// ==== js/abyssseason.js ====
'use strict';
// THE ABYSS'S SEASONS (2026-12-28, the user: "abyss will now have seasons give me some ideas for the person get get number 1 spot"; ABYSS_PLAN.md
// S1 S2 S3; "the gear is best for the season"). The months of the ranked seasons (rankseason.js rsNow): everybody starts at floor 1 again; the best
// of all time, shards, Jewels, cards and gear stay.
//   pr.tower = { best, sn: the season sb belongs to, sb: its best floor, sh: { n: floor shared }, past: [{ n, b }], due: [seasons whose prizes are still to come] }
//   THE BOARD    'ab0' (before Season 1), 'ab1' … on the score server (tools/serve.py). Sharing is your choice; after the first time in a season
//                a new best goes up by itself. The first one's look and cards are kept with their row.
//   NUMBER ONE   their hero is the Warden of floor 100 for everybody next season (AB_CH), their golden statue stands on every merchant floor, and
//                they are Sovereign of the Abyss. The first ten: a silver title and 2 Jewels; the first hundred: 1 Jewel (three days after the end).
//   GOLDSPARK    a piece bought this season is the strongest there is; each season's are AB.renew stronger, and the Goldsmith renews an old one.
AB.renew = 0.05; AB.pay = { ten: 2, hundred: 1 }; AB.hero = 100;
const abSeasonName = () => rsName(rsNow());
function abSeasonBest(pr) {
  const T2 = towerOf(pr), cur = rsNow();
  if (T2.sn == null) { T2.sn = 0; T2.sb = T2.best || 0; }   // (what was climbed before the seasons belongs to the pre-season)
  if (T2.sn === cur || (typeof window !== 'undefined' && window.GAME && GAME.profile === pr && abIn(GAME.world))) return T2.sb || 0;   // (a climb is finished in the season it began in)
  T2.past = (T2.past || []).filter(q => q.n !== T2.sn);
  if (T2.sn > cur) { const q = T2.past.find(o => o.n === cur); T2.sn = cur; T2.sb = q ? q.b : 0; return T2.sb; }   // (the device's clock was ahead)
  if (T2.sb > 0) { T2.past.push({ n: T2.sn, b: T2.sb }); if ((T2.sh || {})[T2.sn]) T2.due = [...(T2.due || []), T2.sn]; }
  T2.past = T2.past.slice(-60); T2.roll = T2.sn; T2.sn = cur; T2.sb = 0; return 0;
}
// a floor cleared: the season's best, and it goes up by itself for a hero on the rankings (rankjoin.js)
function abSeasonUp(game, f) { const pr = game.profile, T2 = towerOf(pr); if (f <= abSeasonBest(pr)) return; T2.sb = f; if (rankOn(pr)) AB.shareAt = performance.now() + 4000; }
function abSeasonLook() { abChampLoad(rsNow() - 1); }

// ---- THE FIRST OF A SEASON: { name, cls, look, cards, n }, kept on the device so an offline climb meets them too
const AB_CH = { q: {} };
function abChampOf(n) {
  if (n < 0) return null; const Q = AB_CH.q[n]; if (Q) return Q.c || null;
  let c = null; try { c = JSON.parse(localStorage.getItem('zch_abch') || '{}')[n] || null; } catch (e) {} AB_CH.q[n] = { c: abChampOk(c), at: 0 }; return AB_CH.q[n].c;
}
function abChampOk(e) {
  if (!e || typeof e.name !== 'string' || !(e.n > 0)) return null; const cls = typeof e.cls === 'number' ? e.cls : CLASSES.findIndex(C => C && C.name === e.cls); if (!CLASSES[cls]) return null;
  return { name: e.name.slice(0, 20), cls, n: e.n, look: e.k && typeof e.k === 'object' ? e.k : {}, k: e.k, cards: Array.isArray(e.cards) ? e.cards : [] };
}
function abChampLoad(n) {
  if (n < 0) return; abChampOf(n); const Q = AB_CH.q[n], now = performance.now(); if (Q.busy || (Q.at && now - Q.at < 600000)) return; Q.busy = true; Q.at = now;
  rankCall(`rank/score?board=ab${n}`).then(r => { const c = abChampOk(r && r.top && r.top[0]); if (!c) return; Q.c = c; try { const S = JSON.parse(localStorage.getItem('zch_abch') || '{}'); S[n] = c; for (const k of Object.keys(S)) if (+k < n - 2) delete S[k]; localStorage.setItem('zch_abch', JSON.stringify(S)); } catch (e) {} }).catch(() => {}).finally(() => { Q.busy = false; });
}
// (the season before this one that had somebody)
const abLastChamp = () => { const n = rsNow() - 1; return n >= 0 ? abChampOf(n) : null; };

// THE WARDEN OF FLOOR 100 is last season's first: their hero, their cards
{ const base = abWardens; abWardens = (game, w, f) => { const L = base(game, w, f); return f === AB.hero && abLastChamp() ? L.map(q => [q[0]]) : L; }; }
{ const base = towerFloor; towerFloor = (game, w) => { abChampLoad(rsNow() - 1); const c = w.rift.floor === AB.hero && abLastChamp(); w.rift.hero = c ? { name: c.name, cls: c.cls, look: c.look } : null; const r = base(game, w); if (c && w.tplan && w.tplan.bosses) { const L = c.cards.flatMap(q => (Array.isArray(q.f) ? q.f : [q])).filter(q => q && Object.prototype.hasOwnProperty.call(SPECIES, q.s) && SPECIES[q.s].spell).slice(0, 3); if (L.length) w.tplan.bosses[0].cards = L.map(q => ({ sp: q.s, tier: clamp(q.t | 0, 0, 9) })); game.toast(`${c.name}, first of the last season, waits for you`, '#ffd23f'); } return r; }; }
{ const base = abBossCards; abBossCards = (m, cards) => { base(m, cards); const H = window.GAME && GAME.world && GAME.world.rift && GAME.world.rift.hero; if (H) { m.label = H.name; m.h = 30; } }; }
{ const base = drawActor; drawActor = (a, now, ...r) => {
  const H = a && a.kind === 'monster' && window.GAME && GAME.world && GAME.world.rift && GAME.world.rift.hero; if (!H || a.label !== H.name || (!a.boss && !(a.scale > 1.5))) return base(a, now, ...r);
  const k = a.dead ? Math.max(0, 1 - (a.t || 0) / 700) : a.alpha == null ? 1 : a.alpha, an = a.dead ? 'idle' : ({ move: 'walk', run: 'walk' })[a.anim] || a.anim || 'idle';
  swShade(a.x, a.y, 15, 5.5, 0.28 * k); ctx.save(); ctx.globalAlpha *= k; if (a.flash > 0 || a.hurtT > 0) ctx.filter = 'brightness(1.7)'; drawPlayerPreview(H.cls, H.look, null, an, a.dir || 0, a.x, a.y - (a.z || 0), 1.45, now); ctx.restore();
}; }

// ---- THE GOLDEN STATUE: last season's first on the goddess statue's own pedestal
let AB_STAT = null;
function abStatuePic(c) {
  const key = c.name + c.cls + JSON.stringify(c.look), im = img(D.objects.img), r = objRec('039', 0); if (AB_STAT && AB_STAT.key === key) return AB_STAT.cv; if (!im || !im.naturalWidth || !r) return null;
  const S = 3, W = 98, H = 105, cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S; const own = ctx, t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height;
  try { ctx = t.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.scale(S, S); drawPlayerPreview(c.cls, c.look, null, 'idle', 2, W / 2, 80, 1.7, 0, true); } catch (e) { return null; } finally { ctx = own; }
  // the hero as cast gold: their light and dark, mapped onto the statue's own gold ramp
  const g2 = t.getContext('2d'), id = g2.getImageData(0, 0, t.width, t.height), d = id.data, R = [[58, 36, 28], [128, 84, 52], [196, 144, 80], [240, 200, 120], [255, 240, 176]]; let any = 0;
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 100) { d[i + 3] = 0; continue; } any++; d[i + 3] = 255; const q = Math.min(3.999, Math.pow((d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255, 0.75) * 4.2), a = R[q | 0], b = R[(q | 0) + 1], u = Math.round((q % 1) * 3) / 3; for (let k = 0; k < 3; k++) d[i + k] = a[k] + (b[k] - a[k]) * u; }
  if (any < 200) return null; g2.putImageData(id, 0, 0);
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(im, r[0] + 22, r[1] + 74, 54, 31, 22 * S, 74 * S, 54 * S, 31 * S); g.drawImage(t, 0, 0); AB_STAT = { key, cv }; return cv;
}
function abStatue(w, Q, now, say) {
  const c = abLastChamp(), cv = c && abStatuePic(c); if (!cv) return false;
  swShade(Q.x, Q.y - 3, 24, 8); ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(cv, Q.x - 49 * 0.85, Q.y - 100 * 0.85, 98 * 0.85, 105 * 0.85); ctx.restore();
  worldTagLate(w, [[c.name, '#ffd23f', 9], [`Sovereign of the Abyss · Floor ${c.n}`, '#ffe9c0', 7], ...say], Q.x, Q.y - 84); return true;
}

// ---- THE TITLES
for (const [id, name, tier, how, prog, pas] of [
  ['absov', 'Sovereign of the Abyss', 4, 'End a season of the Abyss Tower in first place', pr => [(abOf(pr).first || []).length, 1], ['brutal', 'crit', 'vamp', 'hide', 'frenzy']],
  ['abten', 'Knight of the Abyss', 2, 'End a season of the Abyss Tower among the first ten', pr => [(abOf(pr).ten || []).length, 1], ['brutal', 'hide', 'crit']],
]) { const t = { id, name, tier, how, prog }; TITLE_LIST.push(t); TITLE_BY[id] = t; TITLE_PASSIVES[id] = pas; }
{ const base = titlePassiveList; if (typeof base !== 'function') console.warn('abyss titles'); }

// ---- SHARING, the roll of the season, and its prizes
function abShare(game, m) {
  const pr = game.profile, T2 = towerOf(pr), n = T2.sn, f = abSeasonBest(pr); if (AB.sharing) return; if (!(f > 0)) { if (m) m.msg = 'Clear a floor this season to join'; return; }
  if (!rankOn(pr)) return; AB.sharing = true; AB.upAt = performance.now() + 600000; const look = Object.assign({}, pr.look || {}); delete look.name; delete look.title;
  rankCall('rank/score', { rid: rankRid(), board: 'ab' + n, name: rkName(pr), cls: rkCls(pr), lv: pr.lv || 1, n: f, playMs: Math.round(pr.playMs || 0), rg: rkRg(pr), look, cards: rkCardsNow(pr) }).then(r => {
    if (!rankOn(pr)) return rankLate(pr); if (r.err) { if (m) m.msg = r.err === 'bad board' ? 'The season board opens with the next server update' : r.err; return; } (T2.sh = T2.sh || {})[n] = f; T2.place = r.place || 0; game.save(); if (m) m.B = {};
  }).catch(() => { if (m) m.msg = 'Could not reach the game server'; }).finally(() => { AB.sharing = false; });
}
function abPrizes(game) {
  const pr = game.profile, T2 = towerOf(pr), n = (T2.due || []).find(q => rsShut(q)); if (n == null || AB.paying || performance.now() < (AB.payAt || 0)) return; AB.paying = true; AB.payAt = performance.now() + 120000;
  rankCall(`rank/score?board=ab${n}&rid=${encodeURIComponent(rankRid())}`).then(r => {
    if (!r || r.err || game.profile !== pr || !(T2.due || []).includes(n)) return; T2.due = T2.due.filter(q => q !== n); const p = r.place || 0, A = abOf(pr), jw = p > 0 && p <= 10 ? AB.pay.ten : p > 0 && p <= 100 ? AB.pay.hundred : 0;
    if (p === 1) A.first = [...(A.first || []), n]; if (p > 0 && p <= 10) A.ten = [...(A.ten || []), n]; A.jw += jw;
    if (jw) sendMail(game, { key: 'ab-' + n, title: `The Abyss: ${rankOrd(p)} place`, from: AB.npc.goddess.name, text: `${rsName(n)} of the Abyss Tower is over, and you ended it in ${rankOrd(p)} place. ${jw} Abyssal Jewel${jw > 1 ? 's are' : ' is'} in your purse already.${p === 1 ? ' You are Sovereign of the Abyss: your golden statue stands on every merchant floor, and your hero guards floor 100 for the whole of the next season.' : p <= 10 ? ' The title Knight of the Abyss is yours.' : ''}` });
    game.save();
  }).catch(() => {}).finally(() => { AB.paying = false; });
}
setInterval(() => { try {
  const g = window.GAME, pr = g && g.profile; if (!pr || g.scene !== 'world') return; abSeasonBest(pr); const T2 = towerOf(pr);
  if (T2.roll != null) { const was = T2.roll, q = (T2.past || []).find(o => o.n === was); delete T2.roll; if (q) { sendMail(g, { key: 'abs-' + T2.sn, title: `The Abyss: ${rsName(T2.sn)}`, from: AB.npc.goddess.name, text: `${rsName(T2.sn)} of the Abyss Tower has begun, and everyone climbs from floor 1 again. You reached floor ${q.b} last time${q.b >= AB.every ? ', and its badge is yours' : ''}. Your shards, Jewels, cards and gear are all still with you, and the Goldsmith can make old Goldspark pieces this season's best.` }); } g.save(); }
  if (AB.shareAt && performance.now() > AB.shareAt) { AB.shareAt = 0; abShare(g); } else if (rankOn(pr) && !AB.shareAt && T2.sb > 0 && (T2.sh || {})[T2.sn] !== T2.sb && !netShared(g) && performance.now() > (AB.upAt || 0)) abShare(g, g.menu && g.menu.type === 'abboard' ? g.menu : null); if ((T2.due || []).length) abPrizes(g);
} catch (e) {} }, 2000);

// ---- THE SEASON BOARD: the first one's statue on the left, the list on the right; ←→ another season
// (2026-12-30: in the tower page's brown and gold look, towermenu.js, and at its very place on the screen: its window, tmuBox, tmuKeys)
function abBoardMenu() { return { type: 'abboard', n: rsNow(), scroll: 0, B: {}, msg: '', back: window.GAME && GAME.menu }; }
const ABB = { x: 28, y: 16, w: 572, h: 322, lx: 206, ly: 78, rw: 382, row: 21, rows: 9, first: { x: 42, y: 54, w: 154, h: 268 } };
const abbBtn = k => ({ share: { x: 474, y: 292, w: 114, h: 28 }, prev: { x: 206, y: 53, w: 28, h: 20 }, next: { x: 392, y: 53, w: 28, h: 20 }, x: { x: 572, y: 27, w: 20, h: 18 } })[k];
function abBoardGet(m) {
  const n = m.n; if (m.B[n]) return m.B[n]; const B = m.B[n] = { state: 'load', top: [] };
  rankCall(`rank/score?board=ab${n}&rid=${encodeURIComponent(rankRid())}`).then(r => { if (r.err) Object.assign(B, { state: 'err', msg: r.err === 'bad board' ? 'The season board opens with the next server update' : r.err }); else { Object.assign(B, { state: 'ok', top: r.top || [], n: r.n || 0, place: r.place || 0, ch: abChampOk((r.top || [])[0]) }); } }).catch(() => Object.assign(B, { state: 'err', msg: 'The game server can’t be reached' })); return B;
}
MAIN_MENU_UPDATE.abboard = (game, m) => {
  const k = navInput(), B = abBoardGet(m), on = q => { const b = abbBtn(q); return clicked(b.x, b.y, b.w, b.h); };
  if (k.back || on('x')) { mouse.click = false; if (m.back && m.back.type === 'tower') game.openMenu(towerMenu()); else game.menu = null; return; }
  const go = d => { const n = clamp(m.n + d, 0, rsNow()); if (n !== m.n) { m.n = n; m.scroll = 0; m.msg = ''; } mouse.click = false; }; if (k.l || on('prev')) go(-1); if (k.r || on('next')) go(1);
  const most = Math.max(0, B.top.length - ABB.rows); if (k.u) m.scroll--; if (k.d) m.scroll++; if (typeof mouse.wheel === 'number' && mouse.wheel) m.scroll += Math.sign(mouse.wheel);
  if (mouse.click && clicked(ABB.lx, ABB.ly, ABB.rw, ABB.row * ABB.rows)) { m.scroll += mouse.y > ABB.ly + ABB.row * ABB.rows / 2 ? 3 : -3; mouse.click = false; } m.scroll = clamp(m.scroll, 0, most);
  if (m.n === rsNow() && (k.ok || on('share'))) { mouse.click = false; const was = rankOn(game.profile); m.msg = rankSwitch(game, m); if (rankOn(game.profile) !== was) m.B = {}; }
};
MAIN_MENU_DRAW.abboard = (game, m, now) => {
  const pr = game.profile, T2 = towerOf(pr), cur = rsNow(), B = abBoardGet(m), touch = tmuPhone(), { x, y, w, h, lx, ly, rw, row, first: P } = ABB, cream = '#e8dcc0', soft = '#e0d4bc', rx = lx + rw;
  const btn = (q, s, a = 1, size = 9) => { const b = abbBtn(q); ctx.save(); ctx.globalAlpha *= a; tmuBox(b, false, true); text(s, b.x + b.w / 2, b.y + b.h / 2 + 0.5, '#ffe9a8', size); ctx.restore(); };
  ctx.save(); zOpen(); goldTitle('SEASONS OF THE ABYSS', 46 + textW('SEASONS OF THE ABYSS', 18) / 2, 34, 18, now); btn('x', '✕');
  // the first
  tmuBox(P); const c = B.ch, mid = P.x + P.w / 2; text(m.n === cur ? 'First so far' : 'Sovereign of the Abyss', mid, P.y + 14, '#ffe9a8', 9);
  if (c) { const cv = abStatuePic(c); if (cv) { ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(cv, mid - 63, P.y + 20, 127, 136); ctx.restore(); } text(c.name, mid, P.y + 170, '#ffd23f', fitSize(c.name, P.w - 14, 11, 7.5)); { const s = `${CLASSES[c.cls].name} · Floor ${fmtN(c.n)}`; text(s, mid, P.y + 185, '#f4ecd8', fitSize(s, P.w - 14, 8.5, 7)); } }
  else text('No one yet', mid, P.y + 92, cream, 9);
  ctx.fillStyle = 'rgba(201,168,90,0.4)'; ctx.fillRect(P.x + 14, P.y + 199, P.w - 28, 1);
  [['1st: golden statue, their hero', 1], ['guards floor 100, gold title', 1], ['2nd to 10th: title, 2 Jewels'], ['11th to 100th: 1 Jewel']].forEach(([s, g], i) => text(s, mid, P.y + 213 + i * 13, g ? '#ffe9a8' : soft, fitSize(s, P.w - 10, 8, 7)));
  // the seasons and the list
  btn('prev', '◀', m.n > 0 ? 1 : 0.35); btn('next', '▶', m.n < cur ? 1 : 0.35); { const s = rsName(m.n) + (m.n ? ` · ${rsMonth(m.n)}` : ''); text(s, 313, 63.5, '#ffe9a8', fitSize(s, 150, 10, 7.5)); }
  { const d = rsDays(cur + 1), s = m.n === cur ? (cur ? `${d} ${d === 1 ? 'day' : 'days'} left` : `Season 1 begins ${rsIn(1)}`) : rsShut(m.n) ? 'Over' : 'Over · prizes soon'; text(s, rx, 63.5, cream, fitSize(s, 160, 8.5, 7), 'right'); }
  if (B.state !== 'ok') text(B.state === 'load' ? 'Loading…' : B.msg, lx + rw / 2, ly + 80, cream, 9); else if (!B.top.length) text(m.n === cur ? 'No one is here yet: be the first' : 'No one was here in this season', lx + rw / 2, ly + 80, cream, 9);
  B.top.slice(m.scroll, m.scroll + ABB.rows).forEach((e, i) => {
    const k = m.scroll + i, ry = ly + i * row, me = B.place === k + 1, md = RG.med[k], cy = ry + 10; tmuBox({ x: lx, y: ry, w: rw, h: row - 2 }, me);
    text(`${k + 1}`, lx + 16, cy, md ? md[2] : soft, md ? 10 : 8.5); rkNameDraw(e, me, lx + 34, cy, 150, 9); text(`${e.cls || ''} · Lv ${e.lv}`, lx + 196, cy, soft, 8, 'left'); text(`Floor ${fmtN(e.n)}`, rx - 8, cy, md ? md[2] : '#f4ecd8', 9, 'right');
  });
  if (B.top.length > ABB.rows) text(`${m.scroll + 1}–${Math.min(B.top.length, m.scroll + ABB.rows)} of ${fmtN(B.n || B.top.length)}${touch ? ' · tap the list to scroll' : ''}`, rx, 276, soft, 7.5, 'right');
  // yours
  const best = m.n === T2.sn ? abSeasonBest(pr) : ((T2.past || []).find(q => q.n === m.n) || {}).b || 0, badges = (T2.past || []).filter(q => q.b >= AB.every).map(q => (q.n ? 'S' + q.n : 'PRE')), lw = m.n === cur ? 260 : rw;
  { const s = best ? `You: Floor ${fmtN(best)}${B.place ? ` · ${rankOrd(B.place)} place` : m.n === cur ? (rankOn(pr) ? ' · goes up by itself soon' : ' · not on the rankings') : ''}` : 'You have not climbed in this season'; text(s, lx + 2, 299, '#f4ecd8', fitSize(s, lw, 10, 7.5), 'left'); }
  { const s = m.msg || (badges.length ? `Badges: ${badges.slice(-8).map(b => '◆' + b).join(' ')}` : `Pass floor ${AB.every} in a season for its badge`); text(s, lx + 2, 313, m.msg ? '#ffe9a8' : soft, fitSize(s, lw, 8, 7), 'left'); }
  if (m.n === cur) btn('share', pr.rankOn == null ? 'Join rankings' : `On rankings: ${rankOn(pr) ? 'yes' : 'no'}`, 1, 9.5);
  tmuKeys(`← → season${B.top.length > ABB.rows ? ' · ↑↓ scroll' : ''}${m.n === cur ? ' · Enter on / off' : ''} · Esc back`); ctx.restore();
};

;
// ==== js/abysstrail.js ====
'use strict';
// THE HUNTER'S TRAIL (2026-12-28, the user: "i wanted a mini advemture and then we can just repeate it not walking ledt and right", "i wanted
// no limit to the climb", BUILD IT). The Abyss Tower's floors are no longer stone rooms with doors side by side: five floors are one walk up a
// night forest, from Odo's camp to the Warden's ground, and past the Warden the walk begins again, harder, for ever. The map is always the same,
// so you learn it; what waits on it changes (abysspath.js).
//   LEG 1 the camp, a fork, the first glade     LEG 2 the broken bridge: its planks lie in one of three nooks     LEG 3 a fork of three ways
//   LEG 4 a fork that can hold the wrong way, the ruins and a hidden chest     LEG 5 the Warden's ground and the gate
// Everything here is in tiles, y down, the camp at the bottom. Each walk is in another LAND (the user: "make sure thwre is differnt versions example:
// peacful like beginer area ice, lava, etc beach etc"): TRAIL_LANDS, in turn, the peaceful meadow first; once all six are walked they come round again
// with the map the other way about (trailUse). Ground, trees, cliffs and things are the game's own for that land; the road's ragged edge is map 088's.
const TRAIL = { W: 56, H: 172, seed: 88, cv: {}, side: 0, maps: [], pine: {}, sets: {},
  // the walk: [x, y] corners of each stretch
  camp: { x: 36, y: 131, rx: 7, ry: 4.6 },
  roads: [[[36, 131], [34, 124]], [[34, 124], [25, 122], [15, 120], [10, 112]], [[10, 112], [12, 104.5], [18, 101], [22, 100]], [[34, 124], [41, 121], [46, 116], [44, 109]], [[44, 109], [38, 104], [30, 101], [22, 100]],
    [[21, 99], [21, 91], [26, 89], [34, 86]], [[34, 86], [37, 82], [38, 75]], [[34, 86], [24, 87], [17, 85.5]], [[34, 86], [42, 88.5], [48, 88]], [[34, 86], [37, 91], [41, 94]],
    [[38, 75], [36, 70.5]], [[36, 70.5], [26, 70], [15, 69], [9, 63]], [[9, 63], [11, 57], [18, 54], [24, 53]], [[36, 70.5], [31, 66], [27, 61], [24, 53]], [[36, 70.5], [43, 69.5], [49, 64], [47, 57.5]], [[47, 57.5], [40, 53.5], [32, 52], [24, 53]],
    [[23, 52], [23, 45]], [[23, 45], [15, 44], [9, 40], [9, 35]], [[9, 35], [11, 30], [17, 27], [30, 26]], [[23, 45], [31, 45], [42, 43], [47, 36]], [[47, 36], [46, 29], [38, 27], [30, 26]],
    [[30, 26], [33, 21], [32, 12]]],
  width: 2.5, sand: 1.15, noSand: new Set([7, 8, 9]),   // (the nooks off the bridge glade have no road to them)
  // the glades where a leg's guards wait, the Warden's last
  glades: [{ x: 21, y: 99.5, rx: 9.5, ry: 5 }, { x: 34, y: 86, rx: 9, ry: 4.4 }, { x: 23, y: 52.5, rx: 9.5, ry: 4.8 }, { x: 29, y: 26.5, rx: 10.5, ry: 5 }, { x: 31, y: 11, rx: 12.5, ry: 7 }],
  // the stops on each leg's fork, left to right: lo, hi the column and row where the way in and the way out can be shut
  forks: [
    [{ x: 10, y: 112, rx: 6, ry: 4, lo: [13, 117], hi: [12, 105] }, { x: 46, y: 113.5, rx: 6, ry: 3.8, lo: [43, 119], hi: [41, 106] }], null,
    [{ x: 9.5, y: 62, rx: 5.5, ry: 3.2, lo: [12, 66], hi: [11, 57.8] }, { x: 28, y: 61.8, rx: 4.6, ry: 3, lo: [31, 66], hi: [26, 57.8] }, { x: 48.5, y: 62.6, rx: 5, ry: 3, lo: [47, 66], hi: [47, 58] }],
    [{ x: 9.5, y: 36.7, rx: 5.5, ry: 3.6, lo: [11, 40.8], hi: [10, 32] }, { x: 47, y: 36, rx: 5.5, ry: 3.8, lo: [43, 41], hi: [46, 30] }], null],
  steps: [[21, 92], null, [23, 46], [33, 19]],   // the terrace and its stairs at the end of a leg: [middle, row]
  bridge: { x: 37, w: 2, y: 76, h: 5 }, planks: [[17, 85.5], [48, 88], [41, 94]], nook: { rx: 3.4, ry: 2.6 },
  // the graveyard: far below the camp with deep wood between, reached only through its gate (abysspath.js 'zomb'); from row yardY on everything is in its own dusk
  yard: { x: 28, y: 158, rx: 13.5, ry: 7.4 }, yardY: 144, yardHue: '#9a94c4',
  chests: [[41, 23.5], [16, 24], [12, 51.6]],   // a hidden chest is in one of these
  begin: [[36, 132], [21, 90.5], [38, 74], [23, 44.6], [33, 17.6]],   // where a leg starts
  gate: { x: 31, y: 6 } };
// (2026-12-28, the user: "the path tile set doesnt blend well": the roads were square paving blocks; now each is worn ground, its land's own grain in a darker colour)
// ROOM (2026-12-28, the user: "the path needs to be a bit longer and wider so people have room to so whats going on"): the walk above is drawn small and
// made bigger here. far: how much longer every way is; stop, glade, nook: how much rounder the places you fight in; width, sand: half the open ground and
// half the worn road, in tiles; stairs: half a stair; bridge: all of it. The graveyard keeps its size and only moves down. tools/test/trail_map.js checks the result
// (2026-12-31, the user: "make the path longer": far 1.3 → 1.75. The places you fight in keep their size, so it is the roads between them that grew; packs wait along them now: towerroad.js)
const TRAIL_BIG = { far: 1.75, stop: 1.45, glade: 1.35, nook: 1.4, width: 3.8, sand: 1.9, stairs: 2, bridge: 4 }, TRAIL_PAD = { x: Math.round(28 * (TRAIL_BIG.far - 1)), y: Math.round(144 * (TRAIL_BIG.far - 1)) };
const trBig = (x, y) => (y < 144 ? [x * TRAIL_BIG.far, y * TRAIL_BIG.far] : [x + TRAIL_PAD.x, y + TRAIL_PAD.y]);   // (a spot of the small drawing on the big map)
{ const Q = TRAIL, G = TRAIL_BIG, r = Math.round, at = p => trBig(p[0], p[1]), row = p => at(p).map(r), spot = (o, k) => { const [x, y] = trBig(o.x, o.y); return Object.assign(o, { x, y }, o.rx ? { rx: o.rx * k, ry: o.ry * k } : {}); };
  Q.W = r(Q.W * G.far); Q.H += TRAIL_PAD.y; Q.yardY += TRAIL_PAD.y; Q.width = G.width; Q.sand = G.sand; Q.roads = Q.roads.map(P => P.map(at)); Q.chests = Q.chests.map((p, i) => { const g = Q.glades[i < 2 ? 3 : 2], [x, y] = trBig(g.x, g.y); return [x + (p[0] - g.x) * 1.34, y + (p[1] - g.y) * 1.34]; }); for (const k of ['planks', 'begin']) Q[k] = Q[k].map(at);   // (a hidden chest stays at its glade's edge)
  spot(Q.camp, G.glade); spot(Q.yard, 1); spot(Q.gate); Q.glades.forEach(o => spot(o, G.glade)); Q.nook = { rx: Q.nook.rx * G.nook, ry: Q.nook.ry * G.nook };
  Q.forks.forEach(F => F && F.forEach(o => { spot(o, G.stop); o.lo = row(o.lo); o.hi = row(o.hi); })); Q.steps = Q.steps.map(s => s && row(s)); { const B = Q.bridge, [x, y] = row([B.x + B.w / 2, B.y]); B.w = G.bridge; B.x = x - B.w / 2; B.y = y; } }
// THE LANDS. ground, road, water: [tileset, tile…]; cliff: whose terraces (0: map 088's); wood: [bank, frame, share] of its trees; sea: beyond the trees lies
// water (or lava) and not more wood; hue: one colour laid over all of it; swap: this land's own thing for one of the walk's set pieces; bits: small things
const TRAIL_LANDS = [
  { name: 'THE QUIET MEADOW', ground: [7, 104, 105], road: [7, 102, 103], water: [7, 113], cliff: 0, wood: [['001', 2, 1]], green: true, bits: [['066', 0], ['066', 1], ['043', 0], ['202', 1]], swap: {} },
  { name: 'DRIFTWOOD ISLE', ground: [1, 7], road: [3, 11], roadHue: '#e8bf86', water: [1, 120], cliff: 3, wood: [['028', 1, 0.7], ['028', 2, 1]], sea: true, thin: 0.75, bits: [['040', 3], ['247', 3], ['014', 0]], swap: { '002:0': ['286', 6], '055:11': ['286', 5], '068:0': ['033', 3], '068:1': ['255', 0] } },
  { name: 'THE DARK WOOD', ground: [7, 104, 105], road: [7, 102, 103], water: [7, 113], cliff: 0, wood: [['001', 2, 1]], green: true, hue: '#aeaaec', night: true, bits: [['066', 0], ['066', 1], ['043', 0], ['202', 1]], swap: {} },
  { name: 'THE BURIED ROAD', ground: [3, 11], road: [3, 11], roadHue: '#dcae76', water: [1, 120], cliff: 3, wood: [['028', 1, 0.62], ['245', 1, 0.86], ['028', 0, 1]], bits: [['029', 0], ['247', 3], ['029', 1]], swap: { '002:0': ['245', 1], '055:11': ['028', 0], '068:0': ['255', 0], '068:1': ['255', 2] } },
  { name: 'THE FROZEN CLIMB', ground: [6, 11], road: [6, 11], roadHue: '#a9c6de', water: [7, 113], cliff: 6, wood: [['040', 1, 1]], bits: [['040', 2], ['040', 3], ['045', 1]], swap: { '002:0': ['050', 5], '055:11': ['050', 6], '068:0': ['264', 0], '068:1': ['264', 1], '005:0': ['041', 0], '202:7': ['050', 0] } },
  { name: 'THE EMBER PATH', ground: [8, 104], road: [3, 11], roadHue: '#84685e', water: [8, 101], lava: true, cliff: 3, cliffHue: '#6e5c66', wood: [['248', 0, 0.6], ['245', 1, 0.85], ['242', 1, 1]], sea: true, thin: 0.82, bits: [['286', 2], ['242', 0]], swap: { '002:0': ['293', 0], '055:11': ['248', 0], '068:0': ['245', 3], '068:1': ['245', 2] } },
];
const trLand = a => TRAIL_LANDS[a % TRAIL_LANDS.length];
// the walk as it is, or the other way about (side 1); its map is worked out once for each
const TRAIL_WAYS = ['camp', 'roads', 'glades', 'forks', 'steps', 'bridge', 'planks', 'chests', 'begin', 'gate', 'yard'].reduce((o, k) => (o[k] = TRAIL[k], o), {});
function trailUse(side) {
  if (TRAIL.side === side) return; TRAIL.side = side; const W = TRAIL.W, f = o => (o == null ? o : Array.isArray(o) ? (typeof o[0] === 'number' ? [W - o[0], ...o.slice(1)] : o.map(f)) : Object.assign({}, o, { x: W - o.x - (o.w || 0) }, o.lo ? { lo: f(o.lo), hi: f(o.hi) } : {}));
  for (const k in TRAIL_WAYS) TRAIL[k] = side ? f(TRAIL_WAYS[k]) : TRAIL_WAYS[k]; if (side) TRAIL.forks = TRAIL.forks.map(q => (q ? q.slice().reverse() : q));
}
const trNoise = (x, y) => { const h = (a, b) => { let v = (a * 374761393 + b * 668265263 + TRAIL.seed * 9176) >>> 0; v = ((v ^ (v >>> 13)) * 1274126177) >>> 0; return ((v ^ (v >>> 16)) >>> 0) / 4294967296; }, X = Math.floor(x), Y = Math.floor(y), e = t => t * t * (3 - 2 * t), fx = e(x - X), fy = e(y - Y), m = (a, b, k) => a + (b - a) * k; return m(m(h(X, Y), h(X + 1, Y), fx), m(h(X, Y + 1), h(X + 1, Y + 1), fx), fy); };
// a road's corners rounded off (each corner cut twice)
const trCurve = P => { for (let k = 0; k < 2; k++) { const Q = [P[0]]; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]]; if (i) Q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]); if (i + 2 < P.length) Q.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } Q.push(P[P.length - 1]); P = Q; } return P; };
const trDist = (P, x, y) => { let d = 1e9; for (let i = 0; i + 1 < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[i + 1], dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); d = Math.min(d, Math.hypot(x - ax - dx * t, y - ay - dy * t)); } return d; };
const trStair = (s, x) => x >= s[0] - TRAIL_BIG.stairs && x < s[0] + TRAIL_BIG.stairs;
// ---- THE MAP. kind: 0 forest, 1 grass, 2 road, 3 water, 4 cliff, 5 stairs, 6 bridge (solid until it is mended: abysspath.js)
function trailMap() {
  const Q = TRAIL; if (Q.maps[Q.side]) return Q.maps[Q.side]; const mx = x => (Q.side ? Q.W - x : x), W = Q.W, H = Q.H, n = W * H, kind = new Uint8Array(n), I = (x, y) => y * W + x, R = Q.roads.map(trCurve), el = (o, x, y, g = 0) => ((x - o.x) / (o.rx + g)) ** 2 + ((y - o.y) / (o.ry + g)) ** 2;
  const E = [Q.camp, Q.yard, ...Q.glades, ...Q.forks.flatMap(f => f || []), ...Q.planks.map(p => ({ x: p[0], y: p[1], ...Q.nook })), ...Q.chests.map(p => ({ x: p[0], y: p[1], rx: 2.6, ry: 2 }))];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x + 0.5, Y = y + 0.5, wob = trNoise(mx(X) / 3.2, Y / 3.2) - 0.5; let open = E.some(o => el(o, X, Y) < 1 + wob * 0.42);
    if (!open) open = R.some(P => trDist(P, X, Y) < Q.width + wob * 1.5); if (x < 2 || y < 3 || x >= W - 2 || y >= H - 5) open = false; if (open) kind[I(x, y)] = 1;
  }
  // no one-tile gaps or spurs along the wood
  for (let k = 0; k < 3; k++) { const old = kind.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const c = old[I(x - 1, y)] + old[I(x + 1, y)] + old[I(x, y - 1)] + old[I(x, y + 1)]; if (!old[I(x, y)] && c >= 3) kind[I(x, y)] = 1; if (old[I(x, y)] && c <= 1) kind[I(x, y)] = 0; } }
  R.forEach((P, i) => { if (Q.noSand.has(i)) return; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (kind[I(x, y)] === 1 && trDist(P, x + 0.5, y + 0.5) < Q.sand) kind[I(x, y)] = 2; });
  // the river, wandering a little, from edge to edge
  const B = Q.bridge; for (let x = 0; x < W; x++) { const near = Math.abs(x + 0.5 - B.x - B.w / 2) < 6, d = near ? 0 : Math.round((trNoise(mx(x) / 6 + 40, 3) - 0.5) * 3); for (let y = B.y + d; y < B.y + d + B.h; y++) kind[I(x, y)] = 3; }
  for (let y = B.y; y < B.y + B.h; y++) for (let x = B.x; x < B.x + B.w; x++) kind[I(x, y)] = 6;
  // the terraces: a cliff across the open ground, and into the wood on both sides, with stairs in the road
  for (const s of Q.steps) if (s) { let a = s[0], b = s[0]; while (kind[I(a - 1, s[1])] || kind[I(a - 1, s[1] + 1)]) a--; while (kind[I(b + 1, s[1])] || kind[I(b + 1, s[1] + 1)]) b++; for (let x = a - 2; x <= b + 2; x++) for (let j = 0; j < 2; j++) kind[I(x, s[1] + j)] = trStair(s, x) ? 5 : 4; }
  const solid = new Uint8Array(n); for (let i = 0; i < n; i++) solid[i] = [1, 0, 0, 1, 1, 0, 0][kind[i]];
  // the trees: a pine on every second cell of the wood, rows staggered; a few in the glades' corners
  // (the third: one you can walk behind, drawn in turn with the hero)
  const trees = [], behind = (x, y) => { for (let j = -4; j <= 0; j++) for (let i = -2; i <= 2; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < W && Y < H && kind[I(X, Y)]) return true; } return false; };
  for (let y = 1; y < H + 3; y++) for (let x = (y % 2); x < W + 1; x += 2) { const inn = x < W && y < H; if (inn && kind[I(x, y)]) continue; const wet = (X, Y) => X >= 0 && X < W && Y >= 0 && Y < H && [3, 4, 5, 6].includes(kind[I(X, Y)]); if (wet(x, y) || wet(x, y + 1) || wet(x + 1, y) || wet(x - 1, y)) continue; const t = [x * 16 + 8, y * 16 + 14, behind(x, y)]; trees.push(t); }
  // (nothing stands where a stop's statue, spring or chest, a hidden chest or the planks do)
  const keep = [...Q.chests, ...Q.planks, ...Q.forks.flatMap((F, l) => (F ? F.map((q, i) => { const t = apThing(l, i); return [t.x / T, t.y / T]; }) : []))];
  // set pieces: [bank, frame, x, y (tiles, its foot), solid half-width]
  const props = [['005', 0, 31.4, 131, 2], ['020', 1, 39.4, 132, 0.6, 'fire'], ['202', 7, 38.6, 127.6, 0.6], ['068', 0, 23.4, 24.6, 0.8], ['068', 1, 37, 24.4, 0.8], ['075', 0, 27, 23.6, 2.2], ['075', 1, 34.6, 30.4, 1.8], ['075', 3, 27, 29.6, 0], ['075', 4, 24.2, 27.8, 0], ['075', 6, 38, 28, 0.6],
    ['002', 0, 14.6, 98.6, 0.8], ['002', 0, 28.2, 96.8, 0.8], ['002', 0, 28.6, 90, 0.8], ['002', 0, 50, 112, 0.8], ['002', 0, 29.6, 49.8, 0.8], ['002', 0, 6.6, 36.8, 0.8], ['068', 0, 22, 9.4, 0.8], ['068', 1, 40, 9.4, 0.8], ['068', 1, 24.6, 14.2, 0.8], ['068', 0, 37.6, 14.4, 0.8], ['055', 11, 39.4, 87.4, 1], ['055', 11, 17.4, 54, 1], ['055', 11, 7.6, 114, 1],
    ...[20, 24.6, 31.4, 36].map(x => ['207', 0, x, 152.6, 1.9]), ['285', 0, 22.3, 152.8, 0.4], ['285', 0, 33.7, 152.8, 0.4], ['248', 0, 17, 157, 0.6], ['248', 0, 39.6, 156.4, 0.6], ['248', 0, 20.4, 163, 0.6], ['301', 1, 37, 162.4, 0.4], ['285', 0, 17.6, 161, 0.4]].filter(p => objRec(p[0], p[1])).map(p => { const [x, y] = trBig(p[2], p[3]); return [p[0], p[1], mx(x), y, ...p.slice(4)]; }).filter(p => !keep.some(q => Math.abs(q[0] - p[2]) < p[4] + 1.6 && Math.abs(q[1] - p[3]) < 2.6));
  for (const p of props) if (p[4]) for (let x = Math.floor(p[2] - p[4]); x < p[2] + p[4]; x++) for (const y of p[4] > 1.5 ? [Math.floor(p[3]) - 1, Math.floor(p[3])] : [Math.floor(p[3])]) if (kind[I(x, y)] === 1) solid[I(x, y)] = 1;
  const M0 = MAPS.arena2; return (Q.maps[Q.side] = Object.assign({}, M0, { w: W, h: H, kind, solid, reach: Array.from(solid, v => (v ? 0 : 1)), ground: new Uint8Array(n), overlay: null, objA: [], objB: [], trees, props, tileset: 1, sandShapes: null, waterShapes: null }));
}
// the cells that shut a way: the open cells of row y next to column x (a barricade stands on them)
function trShut(x, y) { const M = trailMap(), k = X => M.kind[y * M.w + X]; let a = Math.floor(x), b = a; if (!k(a)) { for (let d = 1; d < 6; d++) { if (k(a + d)) { a = b = a + d; break; } if (k(a - d)) { a = b = a - d; break; } } } while (k(a - 1)) a--; while (k(b + 1)) b++; return { x0: a, x1: b, y }; }
// ---- THE PICTURE: ground, road, cliffs, water and the deep wood in one canvas; the trees near the way are drawn in turn with whoever walks there
function trTint(g, col, w, h) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = 1; const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); q.drawImage(g.canvas, 0, 0); q.globalCompositeOperation = 'multiply'; q.fillStyle = col; q.fillRect(0, 0, w, h); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-over'; c.width = c.height = 0; }
function trObj(bank, f, col) {   // one object's own picture in the night's colour
  const k = bank + ':' + f + col; if (TRAIL.pine[k]) return TRAIL.pine[k]; const r = objRec(bank, f), im = img(D.objects.img); if (!r || !im || !im.complete || !im.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = r[2]; c.height = r[3]; const g = c.getContext('2d'); g.drawImage(im, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]); if (col) trTint(g, col, r[2], r[3]); return (TRAIL.pine[k] = { c, ox: r[4], oy: r[5], w: r[2], h: r[3] });
}
// one land's trees on this map: [x, y, front, bank, frame, cut]; cut: the painted trees that stand before a front one, taken out of its picture so that it never covers them
function trTrees(a) {
  const L = trLand(a), M = trailMap(), key = (a % TRAIL_LANDS.length) + '|' + TRAIL.side; if (TRAIL.sets[key]) return TRAIL.sets[key]; const at = new Map(), out = [];
  for (const [x, y, front] of M.trees) { const X = (x - 8) / 16, Y = (y - 14) / 16; if (L.sea && !trLandNear(M, X, Y, 1)) continue; if (L.thin && trNoise(X * 5 + 0.5, Y * 7 + 0.5) > L.thin) continue; const h = trNoise(X * 9 + 2, Y * 3 + 5), w = L.wood.find(q => h <= q[2]) || L.wood[0], t = [x, y, front || !!L.sea, w[0], w[1], '']; out.push(t); at.set(X + ',' + Y, t); }
  for (const t of out) if (t[2]) { const x = (t[0] - 8) / 16, y = (t[1] - 14) / 16, C = []; for (let j = 1; j <= 4; j++) for (let i = -3; i <= 3; i++) { const o = at.get((x + i) + ',' + (y + j)); if (o && !o[2]) C.push([i, j, o[3], o[4]].join('.')); } t[5] = C.join(' '); }
  return (TRAIL.sets[key] = out);
}
function trLandNear(M, x, y, r) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < M.w && Y < M.h && M.kind[Y * M.w + X] && M.kind[Y * M.w + X] !== 3) return true; } return false; }
// the road's edges for this land: map 088's own edge tiles, their sand made this road and their grass this ground, the darker line between kept
function trEdge(L, t, x, y) {
  const k = ['e', L.name, t, x % 2, y % 2].join('|'); if (TRAIL.pine[k]) return TRAIL.pine[k]; const c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d', { willReadFrequently: true }), get = (ts, n) => { g.clearRect(0, 0, T, T); g.drawImage(tilesetImg(ts), (n % 16) * T, Math.floor(n / 16) * T, T, T, 0, 0, T, T); return g.getImageData(0, 0, T, T); };
  const e = get(7, t), G = get(L.ground[0], L.ground[1]), R = get(L.road[0], L.road[1]), rh = L.roadHue ? [1, 3, 5].map(i => parseInt(L.roadHue.slice(i, i + 2), 16) / 255) : [1, 1, 1], sand = [], o = g.createImageData(T, T);
  for (let i = 0; i < 256; i++) sand[i] = e.data[i * 4] > e.data[i * 4 + 1] - 4; const s = (X, Y) => sand[clamp(Y, 0, 15) * 16 + clamp(X, 0, 15)];
  for (let Y = 0; Y < 16; Y++) for (let X = 0; X < 16; X++) { const i = (Y * 16 + X) * 4, me = s(X, Y), rim = !me && (s(X - 1, Y) || s(X + 1, Y) || s(X, Y - 1) || s(X, Y + 1)), q = me ? R : G, m = rim ? 0.72 : 1; for (let j = 0; j < 3; j++) o.data[i + j] = q.data[i + j] * m * (me ? rh[j] : 1); o.data[i + 3] = 255; }
  g.putImageData(o, 0, 0); return (TRAIL.pine[k] = c);
}
// the shores: sea, river and lava, the squares' edge smoothed into a ragged natural line pixel by pixel, with the shore's own bands along it (SHORE_BANDS,
// and on grass their lighter rim). A road, a cliff or a stair keeps its ground
const TR_COAST = { sea: ['#084594', '#084594', '#0051ad', '#5af3ff'], lava: ['#1c0f12', '#1c0f12', '#1c0f12', '#7a2410', '#ffd070'], bank: ['#52c394', '#52c394', '#c6fba5', '#c6fba5', '#ade363', '#ade363'] };
// one tile's own pixels, kept (read before a land is painted: a read in the middle of it waits for the graphics chip to finish everything so far)
function trTile(Q) { const k = 'px' + Q[0] + ':' + Q[1]; if (TRAIL.pine[k]) return TRAIL.pine[k]; const c = document.createElement('canvas'); c.width = c.height = T; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(tilesetImg(Q[0]), (Q[1] % 16) * T, Math.floor(Q[1] / 16) * T, T, T, 0, 0, T, T); return (TRAIL.pine[k] = q.getImageData(0, 0, T, T).data); }
function trCoast(g, L, M, wet) {
  const W = M.w, H = M.h, PW = W * T, at = (x, y) => wet[(y < 0 ? 0 : y >= H ? H - 1 : y) * W + (x < 0 ? 0 : x >= W ? W - 1 : x)], mix = [];
  const G = trTile(L.ground), R = trTile(L.water), rgb = Q => Q.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), B = rgb(L.lava ? TR_COAST.lava : TR_COAST.sea), K = L.green ? rgb(TR_COAST.bank) : [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) n += at(x + i, y + j); if (n > 0 && n < 9) mix.push([x, y]); }
  // (only the rows with a shore in them, and one more on each side: most lands have just the river, and this is the slow part of a new land)
  if (!mix.length) return; const Y0 = Math.max(0, mix[0][1] - 1), Y1 = Math.min(H, mix[mix.length - 1][1] + 2), PH = (Y1 - Y0) * T, wa = new Uint8Array(PW * PH), band = new Int8Array(PW * PH).fill(-1);
  for (let y = Y0; y < Y1; y++) for (let x = 0; x < W; x++) { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) n += at(x + i, y + j); if (n === 9) for (let j = 0; j < T; j++) wa.fill(1, ((y - Y0) * T + j) * PW + x * T, ((y - Y0) * T + j) * PW + x * T + T); }
  for (const [x, y] of mix) { if (!at(x, y) && M.kind[y * W + x] > 1) continue; const N = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) N.push((trNoise(x * 4 + i, y * 4 + j) - 0.5) * 0.2);
    for (let v = 0; v < 2; v++) for (let h = 0; h < 2; h++) { const a = at(x + h - 1, y + v - 1), b = at(x + h, y + v - 1), c = at(x + h - 1, y + v), e = at(x + h, y + v), one = a + b + c + e;   // (a quarter of the square at a time)
      for (let j = v * 8; j < v * 8 + 8; j++) for (let i = h * 8; i < h * 8 + 8; i++) { if (!one) continue; const u = (i + 0.5) / T + (h ? -0.5 : 0.5), w = (j + 0.5) / T + (v ? -0.5 : 0.5); if (one === 4 || (a * (1 - u) + b * u) * (1 - w) + (c * (1 - u) + e * u) * w + N[(j >> 2) * 4 + (i >> 2)] > 0.5) wa[((y - Y0) * T + j) * PW + x * T + i] = 1; } } }
  // how far each pixel near the line is from it, a step at a time
  let edge = []; const step = [1, -1, PW, -PW];
  for (const [x, y] of mix) for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const X = x * T + i, Y = (y - Y0) * T + j, o = Y * PW + X, me = wa[o]; if ((X && wa[o - 1] !== me) || (X < PW - 1 && wa[o + 1] !== me) || (Y && wa[o - PW] !== me) || (Y < PH - 1 && wa[o + PW] !== me)) { if (me || K.length) band[o] = 0; edge.push(o); } }
  for (let r = 1; r < Math.max(B.length, K.length); r++) { const next = []; for (const o of edge) { if (band[o] !== r - 1) continue; for (const q of step) { const p = o + q; if (p >= 0 && p < band.length && band[p] < 0 && wa[p] === wa[o] && r < (wa[o] ? B : K).length) { band[p] = r; next.push(p); } } } edge = next; }
  const over = document.createElement('canvas'); over.width = PW; over.height = PH; const og = over.getContext('2d', { willReadFrequently: true }), I = og.createImageData(PW, PH), d = I.data;   // (laid over the picture: reading the picture back is slow)
  for (const [x, y] of mix) { const was = at(x, y), firm = !was && M.kind[y * W + x] > 1; for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const p = ((y - Y0) * T + j) * PW + x * T + i, k = (j * T + i) * 4, o = p * 4, w = wa[p], e = band[p]; let c = null;
    if (w) c = e >= 0 ? B[e] : was ? null : [R[k], R[k + 1], R[k + 2]]; else if (firm) c = null; else c = e >= 0 ? K[e] : was ? [G[k], G[k + 1], G[k + 2]] : null;
    if (c) { d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; } } }
  og.putImageData(I, 0, 0); g.drawImage(over, 0, Y0 * T); over.width = over.height = 0;
}
function trailPic(a) {
  const ck = (a % TRAIL_LANDS.length) + '|' + TRAIL.side; if (TRAIL.cv.key === ck) return TRAIL.cv.c; const L = trLand(a), need = new Set([7, L.ground[0], L.road[0], L.water[0], L.cliff || 7]); for (const t of need) if (!tilesetImg(t) || !TILESET_FIX[t]) return null;
  const A = h088Art(); if (!A || !trObj('001', 2, '')) return null; if (need.has(3) && typeof desertPiece === 'function' && tilesetImg(3).height < 208) return null;
  trTile(L.ground); trTile(L.water); const M = trailMap(), W = M.w, H = M.h, c = document.createElement('canvas'); c.width = W * T; c.height = H * T; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const k = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : M.kind[y * W + x]), put = (ts, t, x, y) => g.drawImage(tilesetImg(ts), (t % 16) * T, Math.floor(t / 16) * T, T, T, x * T, y * T, T, T), any = (Q, x, y) => put(Q[0], Q[1 + (Q.length > 2 && h088Hash(x, y) < 0.5 ? 1 : 0)], x, y);
  // (a square of ground with road on three sides is worn away too: its edge would be a flat notch)
  const paved = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) if (M.kind[i] === 2 || M.kind[i] === 5 || M.kind[i] === 6) paved[i] = 1;
  const road = (x, y) => x >= 0 && y >= 0 && x < W && y < H && paved[y * W + x] === 1; for (let r = 0; r < 2; r++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (k(x, y) === 1 && !road(x, y) && road(x - 1, y) + road(x + 1, y) + road(x, y - 1) + road(x, y + 1) > 2) paved[y * W + x] = 1;
  const wet = new Uint8Array(W * H), tone = (x, y, h) => { if (!h) return; g.globalCompositeOperation = 'multiply'; g.fillStyle = h; g.fillRect(x * T, y * T, T, T); g.globalCompositeOperation = 'source-over'; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = k(x, y); if (v === 3 || v === 6 || (L.sea && !v && !trLandNear(M, x, y, trNoise(x / 3 + 9, y / 3) > 0.45 ? 2 : 1))) wet[y * W + x] = 1; }
  if (L.sea) for (let r = 0; r < 4; r++) { const o = wet.slice(), q = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 1 : o[y * W + x]); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!k(x, y)) { const n = q(x - 1, y) + q(x + 1, y) + q(x, y - 1) + q(x, y + 1); if (o[y * W + x] ? n <= 1 : n >= 3) wet[y * W + x] = o[y * W + x] ? 0 : 1; } }   // (no single cells of land or water)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = k(x, y); if (wet[y * W + x]) { any(L.water, x, y); continue; }
    any(L.ground, x, y); if (v === 4) continue; if (road(x, y)) { any(L.road, x, y); tone(x, y, L.roadHue); continue; }
    const n = road(x, y - 1), s = road(x, y + 1), w = road(x - 1, y), e = road(x + 1, y); let t = null;
    if (s && e) t = 95; else if (s && w) t = 92; else if (n && (e || w)) { any(L.road, x, y); tone(x, y, L.roadHue); const f = e ? 95 : 92; g.save(); g.translate(x * T, (y + 1) * T); g.scale(1, -1); if (L.cliff === 0) g.drawImage(tilesetImg(7), (f % 16) * T, Math.floor(f / 16) * T, T, T, 0, 0, T, T); else g.drawImage(trEdge(L, f, x, y), 0, 0); g.restore(); continue; }   /* (the lower side of a bend: the upper side's own tile, turned over) */ else if (s) t = x % 2 ? 93 : 94; else if (n) t = x % 2 ? 83 : 84; else if (e) t = y % 2 ? 89 : 99; else if (w) t = y % 2 ? 88 : 98;
    else if (road(x + 1, y + 1)) t = 86; else if (road(x - 1, y + 1)) t = 87; else if (road(x + 1, y - 1)) t = 96; else if (road(x - 1, y - 1)) t = 97; if (t != null) { if (L.cliff === 0) put(7, t, x, y); else g.drawImage(trEdge(L, t, x, y), x * T, y * T); }
  }
  // the terraces: the land's own cliff and stairs
  const S = L.cliff ? PLAT_SETS[L.cliff] : null; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = k(x, y); if (v !== 4 && v !== 5) continue; const low = k(x, y - 1) === v ? 1 : 0;
    if (v === 4 && !S) put(7, H088.terrace[low][x % 2], x, y);
    if (v === 4 && S) { const F = S.face[low ? S.face.length - 1 : 0].m, q = F[x % F.length]; if (q.g != null) put(L.cliff, q.g, x, y); if (q.o != null) put(L.cliff, q.o, x, y); tone(x, y, L.cliffHue); }
    if (v === 5) { const right = k(x - 1, y) === 5 ? 1 : 0; if (!S) { any(L.road, x, y); g.drawImage(A.cutOf((low ? 66 : 56) + right), x * T, y * T); } else { const q = S.stairs[low][right]; put(L.cliff, q.g, x, y); if (q.o != null) put(L.cliff, q.o, x, y); tone(x, y, L.cliffHue); } }
  }
  // the river, the sea and the lava (a green land's river a little darker)
  if (L.green) { g.fillStyle = 'rgba(40,56,96,0.18)'; for (let i = 0; i < wet.length; i++) if (wet[i]) g.fillRect((i % W) * T, Math.floor(i / W) * T, T, T); }
  trCoast(g, L, M, wet);
  // small things on the ground, few
  for (let y = 2; y < H; y++) for (let x = 0; x < W; x++) if (k(x, y) === 1 && !M.solid[y * W + x] && trNoise(x * 7 + 3, y * 5 + 1) < (L.green ? 0.09 : 0.045)) { const o = L.bits[Math.floor(trNoise(x * 3 + 9, y * 11 + 4) * L.bits.length)], P = trObj(o[0], o[1], ''); if (P) g.drawImage(P.c, x * T + 8 + P.ox, y * T + 12 + P.oy); }
  for (const [x, y, front, b, f] of trTrees(a)) if (!front) { const P = trObj(b, f, ''); if (P) g.drawImage(P.c, x + P.ox, y + P.oy); }
  const yY = TRAIL.yardY * T; if (L.hue) trTint(g, L.hue, c.width, yY); g.globalCompositeOperation = 'multiply'; g.fillStyle = TRAIL.yardHue; g.fillRect(0, yY, c.width, c.height - yY); g.globalCompositeOperation = 'source-over'; const old = TRAIL.cv.c; TRAIL.cv = { key: ck, c }; if (old && !(window.GAME && GAME.world && GAME.world.bg === old)) old.width = old.height = 0; return c;
}
// a front tree with the painted trees before it cut out of its picture
function trTree(b, f, col, cut) {
  const k = ['t', b, f, col, cut].join('|'), P = TRAIL.pine[k]; if (P) return P; const a = trObj(b, f, col); if (!a || !cut) return a; const c = document.createElement('canvas'); c.width = a.w; c.height = a.h; const g = c.getContext('2d');
  g.drawImage(a.c, 0, 0); g.globalCompositeOperation = 'destination-out'; for (const q of cut.split(' ')) { const [i, j, b2, f2] = q.split('.'), m = trObj(b2, +f2, ''); if (m) g.drawImage(m.c, i * T + m.ox - a.ox, j * T + m.oy - a.oy); } return (TRAIL.pine[k] = { c, ox: a.ox, oy: a.oy, w: a.w, h: a.h });
}
const trSwap = (a, p) => (p[3] < TRAIL.yardY && trLand(a).swap[p[0] + ':' + p[1]]) || p;   // (a set piece as this land has it)
// everything that stands up on the walk: [bank, frame, x, y (its foot), cut]
const trStands = a => [...trTrees(a).filter(t => t[2]).map(t => [t[3], t[4], t[0], t[1], t[5]]), ...trailMap().props.filter(p => p[5] !== 'fire').map(p => { const q = trSwap(a, p); return [q[0], q[1], p[2] * T, p[3] * T, '']; })];
// the whole of it in one picture, for looking at (guide, mock-ups)
function trailShow(a) {
  const b = trailPic(a), col = trLand(a).hue || ''; if (!b) return null; const c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const g = c.getContext('2d'); g.drawImage(b, 0, 0);
  for (const [bk, f, x, y, cut] of trStands(a).sort((p, q) => p[3] - q[3])) { const P = trTree(bk, f, y > TRAIL.yardY * T ? TRAIL.yardHue : col, cut); if (P) g.drawImage(P.c, Math.round(x + P.ox), Math.round(y + P.oy)); } return c;
}

;
//# sourceMappingURL=zch_48.js.map
