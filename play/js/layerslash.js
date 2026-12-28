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
