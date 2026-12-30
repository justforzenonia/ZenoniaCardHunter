// Z SPARK, Z DAMAGE and LAYER SPARK (2026-12-28, "BUILD IT"; the approved mock-up: _mockups/z_spark/z_simple.html).
//   3 hits on one foe within ZSP.gap ms are a SPARK, yours and your helpers' together (a burst is one spark, however many hits or foes).
//   Its best hit gives the colour: 0 silver, 1 gold (a critical), 2 LAYER SPARK (an x4 critical, in the hero's own Layer's colours).
//   The three counts rise in one Z over the foe, bottom to top; the first to reach ZSP.full decides the finisher: 50, 100 or 150 cuts.
//   ZSP.end ms after the hero's own last hit the chain ends and every foe it sparked takes the cuts and then Z DAMAGE; you may walk away.
//   (2026-12-28, the user: "layer spark ... can only happen when layer is active", "slashes need to be faster", "just the slashing sound"):
//   an x4 critical counts as LAYER SPARK only while the hero's Layer is up, else as gold; if the Layer ends before the cuts begin, those sparks
//   turn gold too. While LAYER SPARKs are being made the x4 chance climbs (ZSP.x4), back to the usual when the chain or the Layer ends.
//   Only the swing sounds are heard in a finisher (SFX.zcut), never a blow's, which carry a voice.
//   IN KI FORM (kispark.js): KI SPARK in place of LAYER SPARK, and air punches in place of the cuts.
//   LAYER SPARK: three layers stand behind the full Z and one shatters every 50 cuts. Not full: a small Z DAMAGE, no cuts.
// The fight side (zsHit, zsTick) runs where the world runs (solo, or the host for each friend) and leaves a small plain picture of itself on
// the hero, a.zv, which goes to a friend with their own numbers (net.js NET_ME). The drawing side reads only that picture.
const ZSP = {
  need: 3, gap: 200, full: 10, end: 2000,
  cuts: [50, 100, 150], ms: [700, 1000, 1300], pre: [150, 150, 200], stay: 2300, cut: [90, 120], snd: 95,   // (how long the cuts take; from the last cut to Z DAMAGE; how long that stays; how long one cut is seen, a big one; a swing is heard this often)
  hits: [4, 8, 12], boss: [0.05, 0.1, 0.15],   // (Z DAMAGE in average hits of the chain; never more than this share of a boss's health)
  share: 0.6, lump: 70,   // (this much of it comes with the cuts, a little every lump ms, and they leave 1 HP: the last hit finishes)
  x4: { from: 30, step: 5, max: 60 },   // (LAYER SPARK: the x4 chance in %, at its first spark, more each second, at most)
  foes: 8, reach: 200, jump: 150, wait: 5000,   // (a full Z with nobody left waits this long for a foe within reach)
};
// WHAT A HERO'S SPARKS CAN DO BEYOND THE PLAIN RULES (2026-12-28, the Abyss overhaul): the gold level cards, the Goldspark gear, the dog's
// new trees and the tower's blessings fill this in (goldcards.js skMods, kept on the hero as h.skm). All ones and noughts: the plain rules.
//   full, end: ZSP.full and ZSP.end; dmg: Z DAMAGE times this; cuts: more cuts; foes: how many share it; cap: the boss limit times this
//   extra, most: cuts added by each spark after the Z is full, up to this many times the cuts; zs, more, refill: Zs in all, how much stronger each
//   makes the finisher, health for each; echo, echoK, echoR: foes it jumps to, how strong, how far; burn: the golden burn; shield: health share, on a
//   full Z; crit: while the chain runs; run: speed for each spark; mark: Z DAMAGE on foes the dog bit; bite: the dog's bite counts as a spark
const SK0 = { full: ZSP.full, end: ZSP.end, dmg: 1, cuts: 1, foes: ZSP.foes, cap: 1, extra: 0, most: 1, zs: 1, more: 0.5, refill: 0, echo: 0, echoK: 0, echoR: 160, burn: 0, shield: 0, crit: 0, run: 0, mark: 0, bite: 0 };
const skOf = h => (h && h.skm) || SK0;
const zsHead = a => a.y - (a.z || 0) - (a.h || 26) * (a.scale || 1) - (a.boss ? 10 : 0);
const zsLive = a => !!a && !a.dead && !a.dying && !a.remove && a.hp > 0.5;

// ---- the fight side
function zsHit(world, att, def, dmg, cx, cut = 1) {   // (combat.js dealDamage, for every blow that lands)
  const h = critHero(att); if (!h || h === def || !(dmg > 0) || (def.team === h.team && !def.duelLive) || def.animalBody) return;
  if (h.zs && h.zs.w !== world) { ZS_OPEN.delete(h.zs); zsLeave(h); }
  const own = att === h, k = cx > 2 && (h.transcend > 0 || h.chiT > 0) ? 2 : cx > 1 ? 1 : 0; if (!own && !(h.zs && h.zs.c)) return;   // (only the hero's own blow starts a chain and keeps it going)
  const Z = h.zs || (h.zs = { w: world, t: 0, id: 0, c: null, fin: [] });
  const C = Z.c || (Z.c = { id: ++Z.id, n: [0, 0, 0], win: -1, at: -1e9, last: 0, left: 0, held: 0, sum: 0, hits: 0, foes: new Map(), main: null, extra: 0, over: 0, zs: 1 });
  if (typeof skMods === 'function' && (!h.skm || Z.t - (Z.skAt ?? -1e9) > 500)) { Z.skAt = Z.t; h.skm = skMods(world, h); } const S = skOf(h);
  if (own) { C.left = S.end; C.held = 0; }
  C.sum += dmg; C.hits += cut;
  let F = C.foes.get(def); if (!F) C.foes.set(def, F = { q: [], sum: 0, hits: 0, sp: false, at: 0 });
  F.sum += dmg; F.hits += cut; F.at = Z.t; F.q = F.q.filter(q => Z.t - q[0] < ZSP.gap); F.q.push([Z.t, k]); if (typeof gdOn === 'function' && gdOn(h, 'gcuts')) F.q.push([Z.t, k]);
  if (att.pet) { F.dog = true; if (S.bite && Math.random() < S.bite) F.q.push([Z.t, k], [Z.t, k]); }
  const burst = F.q.length >= ZSP.need; if (burst) F.sp = true;
  if (Z.t - C.at < ZSP.gap) {   // still the same burst: a better hit changes its colour
    if (k > C.last && C.win < 0) { C.n[C.last]--; C.n[k]++; C.last = k; if (C.n[k] >= S.full) zsFull(world, h, C, k); }
    return;
  }
  if (!burst) return;
  const best = Math.max(...F.q.map(q => q[1])); F.q.length = 0; C.at = Z.t; C.last = best; C.n[best]++; if (C.win >= 0) zsMore(world, h, C, S); else if (C.n[best] >= S.full) zsFull(world, h, C, best);
  if (typeof skSpark === 'function') skSpark(world, h, C, def, S);
  const M = C.main; if (!zsLive(M) || Z.t - C.foes.get(M).at > 1200) C.main = def;   // (the Z stays over one foe while you keep hitting it)
}
// the Z is full (once a chain); and every spark after that: more cuts (The Thousand Cuts), the next Z behind it (The Endless Z)
function zsFull(world, h, C, k) { C.win = k; if (typeof skFull === 'function') skFull(world, h, C, skOf(h)); }
function zsMore(world, h, C, S) {
  if (S.extra) C.extra = Math.min(Math.round(ZSP.cuts[C.win] * S.cuts * (S.most - 1)), C.extra + S.extra);
  if (C.zs < S.zs && ++C.over >= S.full) { C.zs++; C.over = 0; if (S.refill) heal(world, h, h.maxHp * S.refill); }
}
const zsCuts = (C, S, k) => Math.round(ZSP.cuts[k] * S.cuts) + (C.extra || 0);
// how much one foe takes, all in all: so many average hits it took in this chain
function zsWorth(C, a, k, part, S = SK0) {
  const F = C.foes.get(a), avg = F && F.hits ? F.sum / Math.max(1, F.hits) : C.sum / Math.max(1, C.hits); const more = S.dmg * (part < 1 ? 1 : zsCuts(C, S, k) / ZSP.cuts[k] * (1 + S.more * (C.zs - 1))) * (F && F.dog ? 1 + S.mark : 1); let d = avg * ZSP.hits[k] * part * more;
  if (a.kind === 'monster' && (a.boss || a.miniBoss || a.heavy)) d = Math.min(d, (a.maxHp || 1) * ZSP.boss[k] * part * S.cap * Math.min(a.oraidBoss || a.raidBoss ? 1.2 : 1.6, 1 + Math.max(0, more - 1) * 0.5));   // (a stronger finisher lifts a boss's limit too, half as fast)
  return Math.max(1, Math.round(d));
}
function zsNear(world, h, x, y, r, not) {
  let b = null, bd = r; for (const o of enemiesOf(world, h)) { if (!zsLive(o) || o.animalBody || o.ward || o.devGod || not.has(o)) continue; const d = Math.hypot(o.x - x, (o.y - y) * 1.3); if (d < bd) { bd = d; b = o; } }
  return b;
}
function zsEnd(world, h, Z, C) {   // the chain is over: who takes it
  const S = skOf(h);
  const all = C.n[0] + C.n[1] + C.n[2], full = C.win >= 0, k = full ? C.win : C.n[2] ? 2 : C.n[1] ? 1 : 0; if (!all) return true;
  const L = [...C.foes].filter(([a, F]) => F.sp && zsLive(a) && world.actors.includes(a)).map(([a]) => a).sort((a, b) => (b === C.main) - (a === C.main) || Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y)).slice(0, S.foes);
  if (!L.length) { const o = zsNear(world, h, h.x, h.y, ZSP.reach, new Set()); if (!o) return !full; L.push(o); }   // (nobody left: a full Z waits for the next foe)
  Z.fin.push({ id: ++Z.id, k, full, t: 0, n: 0, lump: 0, done: false, wait: 0, ki: zsKi(h), N: zsCuts(C, S, k), echo: full && S.echo ? { n: S.echo, k: S.echoK, r: S.echoR } : null, burn: full ? S.burn : 0,
    foes: L.map(a => ({ a, all: zsWorth(C, a, k, full ? 1 : Math.min(1, all / S.full), S), sum: 0, owed: 0 })) });
  return true;
}
function zsHurt(world, h, a, d, last) {
  if (!zsLive(a) || a.ward || a.devGod || a.driving || !(d > 0)) return;
  if (a.chance || a.sup) d = oneSoft(a, d);
  let left = d;
  if (a.iceShield > 0) { const s = Math.min(a.iceShield, left); a.iceShield -= s; left -= s; }
  if (a.shield > 0) { const s = Math.min(a.shield, left); a.shield -= s; left -= s; }
  if (a.gc && last) left = gcLast(world, a, left);
  const was = a.hp, low = !last || a.dojoGuard || a.duelLive ? 1 : 0; a.hp = Math.max(Math.min(low, was), was - left); if (last) a.flashT = 90;
  if (a.dummy) dummyHit(world, a, d);
  if (a.oraidBoss && world.oraid) { const id = h === world.player ? 'h' : h.netGid; if (id) world.oraid.dmg[id] = (world.oraid.dmg[id] || 0) + was - a.hp; }
  if (!(h.tallyT > 0)) { h.tally = 0; h.tallyN = 0; h.tallyDummy = false; } if (a.dummy) h.tallyDummy = true;
  h.tally += d; h.tallyN = Math.max(2, h.tallyN); h.tallyT = DMGF.tally;
  if (last && a.duelLive && a.hp <= 1 && typeof netDuelDown === 'function') netDuelDown(a);
}
function zsFin(world, h, F, dt) {   // one finisher; true: over
  F.t += dt; if (F.t < 0) return false;
  if (F.done) return F.t > F.end;
  const N = F.N || ZSP.cuts[F.k], ms = F.full ? ZSP.ms[F.k] * Math.min(1.4, Math.sqrt(N / ZSP.cuts[F.k])) : 0, taken = new Set(F.foes.map(T => T.a));
  for (const T of F.foes) if (!zsLive(T.a) || !world.actors.includes(T.a)) { const o = zsNear(world, h, T.a.x, T.a.y, ZSP.jump, taken); if (o) { T.a = o; taken.add(o); } else T.gone = true; }   // (it fell to something else: on to the nearest)
  F.foes = F.foes.filter(T => !T.gone); if (!F.foes.length) return true;
  if (F.full && F.n < N) {
    F.n = Math.min(N, F.t >= ms ? N : Math.floor(Math.pow(F.t / ms, 1 / 0.72) * (N - 1)) + 1);
    if (F.t - F.lump >= ZSP.lump || F.n === N) {
      F.lump = F.t; F.beat = (F.beat || 0) + 1;
      for (const T of F.foes) { const d = Math.round(T.all * ZSP.share * F.n / N) - T.sum; if (d > 0 && !(T.a.invuln > 0)) { zsHurt(world, h, T.a, d, false); T.sum += d; if (F.beat % 3 === 1) T.a.flashT = 50; } }
    }
    if (F.t >= (F.snd || 0) || F.n === N) { F.snd = F.t + ZSP.snd; fightSfx(world, h, F.ki ? 'zpunch' : 'zcut', 0); }
  }
  if (F.t < ms + (F.full ? ZSP.pre[F.k] : 60)) return false;
  if (F.foes.some(T => T.a.invuln > 0) && (F.wait += dt) < 700) return false;   // (a foe that can't be hurt just now: a moment's patience)
  for (const T of F.foes) if (!(T.a.invuln > 0)) { zsHurt(world, h, T.a, T.all - T.sum, true); T.sum = T.all; if (F.burn && zsLive(T.a)) applyStatus(T.a, 'fire', T.all * F.burn / 0.36, h); }   // (the golden burn: that share of it again, over 3 s)
  if (F.echo) {   // THE GOLDEN ECHO: on to the nearest foes that did not take it
    const L = [], a0 = F.foes[0]; for (const T of F.foes) taken.add(T.a);
    for (let i = 0; i < F.echo.n; i++) { const o = zsNear(world, h, a0.a.x, a0.a.y, F.echo.r, taken); if (!o) break; taken.add(o); L.push(o); }
    if (L.length) (h.zs.add = h.zs.add || []).push({ id: ++h.zs.id, k: F.k, full: true, t: -120, n: 0, lump: 0, done: false, wait: 0, ki: F.ki, N: Math.max(20, Math.round(N * F.echo.k)), burn: F.burn,
      foes: L.map(a => ({ a, all: Math.max(1, Math.round(Math.min(a0.all * F.echo.k, a.boss || a.miniBoss || a.heavy ? (a.maxHp || 1) * ZSP.boss[F.k] : Infinity))), sum: 0, owed: 0 })) });
  }
  F.done = true; F.end = F.t + ZSP.stay; fightSfx(world, h, F.ki ? 'zpunch' : 'zcut', 1);
  return false;
}
function zsLeave(h) {   // through a door or off by teleport: what is left lands at once, in the world it belongs to
  const Z = h.zs; h.zs = null; h.zv = null; h.x4up = 0; if (!Z) return;
  if (Z.c && Z.c.win >= 0) { Z.c.wait = 0; zsEnd(Z.w, h, Z, Z.c); }
  for (const F of Z.fin) if (!F.done) for (const T of F.foes) zsHurt(Z.w, h, T.a, T.all - T.sum, true);
}
// (a new place comes with a newly made hero, so the old one's turn never comes again: whoever left something behind is remembered here)
const ZS_OPEN = new Map();
{ const base = stepWorld; stepWorld = (w, ...r) => { if (ZS_OPEN.size && window.GAME && w === GAME.world) for (const [Z, h] of ZS_OPEN) if (Z.w !== w) { ZS_OPEN.delete(Z); h.zs = Z; zsLeave(h); } return base(w, ...r); }; }
// the Layer is over: its sparks count as gold from here on
function zsGold(C, full = ZSP.full) {
  if (!C.n[2] && C.last !== 2) return;
  C.n[1] += C.n[2]; C.n[2] = 0; C.lt = 0; if (C.last === 2) C.last = 1; if (C.win === 2 || (C.win < 0 && C.n[1] >= full)) C.win = 1;
  for (const F of C.foes.values()) for (const q of F.q) if (q[1] === 2) q[1] = 1;
}
function zsTick(world, h, dt) {   // (combat.js updateActor, beside the TOTAL DAMAGE clock)
  const Z = h.zs; if (Z.w !== world) { ZS_OPEN.delete(Z); zsLeave(h); return; }
  Z.t += dt; const C = Z.c;
  if (C && !(h.transcend > 0 || h.chiT > 0)) zsGold(C, skOf(h).full);
  h.skCrit = C ? skOf(h).crit : 0; if (h.skRunT > 0 && (h.skRunT -= dt) <= 0) h.skRun = 0;
  if (C) {
    if (C.main) { if (zsLive(C.main)) { C.x = C.main.x; C.y = zsHead(C.main); } else { const o = [...C.foes].find(([a, F]) => F.sp && zsLive(a)); if (o) C.main = o[0]; } }
    C.left = Math.max(0, C.left - dt); if (typeof gdOn === 'function' && gdOn(h, 'gendz')) C.left = Math.max(C.left, 1000);
    if (h.dead) Z.c = null;
    else if (C.left <= 0) { if (zsEnd(world, h, Z, C)) Z.c = null; else if ((C.held += dt) > ZSP.wait) Z.c = null; }
  }
  // the climb: only while LAYER SPARKs are being made (combat.js critMul reads it)
  if (Z.c && Z.c.n[2] > 0 && Z.c.left > 0) { h.x4up = Math.min(ZSP.x4.max, ZSP.x4.from + ZSP.x4.step * (Z.c.lt || 0) / 1000); Z.c.lt = (Z.c.lt || 0) + dt; } else h.x4up = 0;
  Z.fin = Z.fin.filter(F => !zsFin(world, h, F, dt)); if (Z.add) { Z.fin.push(...Z.add); Z.add = null; }
  if (Z.c || Z.fin.length) ZS_OPEN.set(Z, h); else { ZS_OPEN.delete(Z); h.zv = null; h.skCrit = 0; return; }
  const c = Z.c && Z.c.main ? Z.c : null;
  h.zv = { l: Z.c ? Math.ceil(Z.c.left / skOf(h).end * ZSP.end / 50) * 50 : -1,
    c: c ? [c.id, c.n[0], c.n[1], c.n[2], c.win, zsLive(c.main) ? netIdOf(c.main) : 0, Math.round(c.x), Math.round(c.y), c.last, Math.floor((h.x4up || 0) / 5) * 5, skOf(h).full, c.zs, c.win >= 0 && c.zs < skOf(h).zs ? Math.round(c.over / skOf(h).full * 10) / 10 : 0, c.extra, zsKi(h)] : 0,
    f: Z.fin.map(F => [F.id, F.k, F.full ? 1 : 0, F.done ? 1 : 0, F.n, F.foes.map(T => [netIdOf(T.a), T.sum]), F.N, F.ki || 0]) };
}
NET_ME.push('zv');

// ---- the pictures. Everything is art pixels, put on whole screen pixels
Object.assign(DMG_THIN, { '+': '......|......|..##..|..##..|######|######|..##..|..##..|......', U: '##..##|##..##|##..##|##..##|##..##|##..##|##..##|######|.####.', Y: '##..##|##..##|##..##|######|.####.|..##..|..##..|..##..|..##..', N: '##..##|###.##|###.##|######|######|##.###|##.###|##..##|##..##',
  W: '##...##|##...##|##...##|##.#.##|##.#.##|#######|#######|###.###|##...##', S: '.#####|######|##....|#####.|.#####|....##|....##|######|#####.',
  P: '#####.|######|##..##|##..##|######|#####.|##....|##....|##....', R: '#####.|######|##..##|##..##|#####.|####..|##.##.|##..##|##..##',
  K: '##..##|##..##|##.##.|####..|###...|####..|##.##.|##..##|##..##', C: '.####.|######|##..##|##....|##....|##....|##..##|######|.####.',
  I: '##|##|##|##|##|##|##|##|##', Z: '######|######|....##|...##.|..##..|.##...|##....|######|######',
  '%': '##...##|##..##.|....##.|...##..|...##..|..##...|.##....|.##..##|##...##',
  x: '......|......|##..##|######|.####.|..##..|.####.|######|##..##' });
// (the digits of Z DAMAGE: four rows taller than the plain ones)
const ZS_BIG={};for(const[k,src]of Object.entries(DMG_GLYPH)){const w={0:[3,4,5,6],3:[5,6,2,3],4:[2,3,7,8],6:[5,6,2,2],8:[2,3,5,6],9:[2,3,6,6],'!':[1,2,3,3],',':[0,0,1,1],1:[3,4,5,6],7:[3,4,7,8],2:[4,5,6,2],5:[2,3,5,6]}[k];ZS_BIG[k]=src.split('|').flatMap((r,y)=>[r,...w.filter(q=>q===y).map(()=>r)]).join('|')}
// (21 art pixels tall; 30 at first, 2026-12-28, the user: "make the z smaller incluing the total z damage")
const ZS_S = 21, ZS_POLY = [[0, 0], [21, 0], [21, 5], [9, 16], [21, 16], [21, 21], [0, 21], [0, 16], [12, 5], [0, 5]], ZS_PAD = 3, ZS_W = ZS_S + ZS_PAD * 2;
const zsIn = (() => { const m = []; for (let y = -6; y < 36; y++) for (let x = -6; x < 36; x++) { const X = x + 0.5, Y = y + 0.5; let c = false; for (let i = 0, j = 9; i < 10; j = i++) { const [a, b] = ZS_POLY[i], [u, v] = ZS_POLY[j]; if ((b > Y) !== (v > Y) && X < (u - a) * (Y - b) / (v - b) + a) c = !c; } m.push(c); } return (x, y) => x > -7 && y > -7 && x < 36 && y < 36 && m[(y + 6) * 42 + x + 6]; })();
const zsCan = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const zsMix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const zsRnd = q => { const v = Math.sin(q * 127.1) * 43758.5453; return v - Math.floor(v); };
const ZS_METAL = [
  { top: '#ffffff', mid: '#e6ebf5', face: '#a9b4ca', edge: '#6b7892', line: '#1c2334', d: ['#12161f', '#2b3243', '#5b667d'], cut: '#6b7892', num: { bands: ['#ffffff', '#ffffff', '#f0f3fa', '#d9e0ee', '#b4bfd4', '#8794b0'], edge: '#1c2334' } },
  { top: '#fff6b0', mid: '#ffd21e', face: '#f7a600', edge: '#b86800', line: '#3a2000', d: ['#1c1204', '#3d2a0a', '#80601f'], cut: '#ffb400', num: { bands: ['#ffffff', '#fff2a0', '#ffe040', '#ffc81a', '#f7a600', '#d88400'], edge: '#3a2000' } }];
// the pictures of one colour, made when first needed and kept: silver, gold, and the Layer in use
const ZS_ART = {};
function zsArt(k, L) {
  const key = k < 2 ? k : L.halo + L.body, had = ZS_ART[key]; if (had) return had;
  if (k > 1) { const had2 = Object.keys(ZS_ART).filter(o => o.length > 1); if (had2.length > 1) delete ZS_ART[had2[0]]; }   // (two Layers' at a time: yours and a rival's or friend's)
  const M = k < 2 ? ZS_METAL[k] : { top: '#ffffff', mid: L.inner, face: L.bloom, edge: L.body, line: L.halo, d: [zsMix(L.halo, '#000000', 0.55), zsMix(L.halo, '#000000', 0.15), zsMix(L.halo, L.body, 0.55)], cut: L.body, num: { bands: ['#ffffff', L.inner, L.inner, L.bloom, L.bloom, L.body], edge: L.halo } };
  const A = ZS_ART[key] = { M, cuts: new Map(), nums: new Map(), stack: [], bits: [], ...zsLetter(M) };
  if (k > 1) for (const [c, d] of [[L.bloom, 0.1], [L.body, 0.12], [L.body, 0.45]]) { const f = zsMix(c, L.halo, d); A.stack.push(zsLetter({ top: zsMix(f, '#ffffff', 0.25), mid: f, face: zsMix(f, L.halo, 0.2), edge: zsMix(f, L.halo, 0.45), line: L.halo, d: M.d }).full); }
  return A;
}
function zsLetter(M) {   // the letter full, empty and all white
  const full = zsCan(ZS_W), empty = zsCan(ZS_W), white = zsCan(ZS_W), a = full.getContext('2d'), b = empty.getContext('2d'), c = white.getContext('2d'), px = (g, x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  for (let y = -ZS_PAD; y < ZS_S + ZS_PAD; y++) for (let x = -ZS_PAD; x < ZS_S + ZS_PAD; x++) {
    const X = x + ZS_PAD, Y = y + ZS_PAD;
    if (zsIn(x, y)) {
      const e = !zsIn(x + 1, y) || !zsIn(x, y + 1), q = !zsIn(x + 1, y + 2) || !zsIn(x + 2, y + 1), t = !zsIn(x - 1, y) || !zsIn(x, y - 1);
      px(a, X, Y, e ? M.edge : q ? M.face : y < 7 ? M.top : M.mid); px(b, X, Y, e ? M.d[0] : t ? M.d[2] : M.d[1]); px(c, X, Y, '#ffffff');
    } else { let n = 0; for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) if (zsIn(x + i, y + j)) n = Math.max(n, 3 - Math.max(Math.abs(i), Math.abs(j))); if (n) for (const g of [a, b]) px(g, X, Y, n === 2 ? M.line : '#000000'); }
  }
  return { full, empty, white };
}
// a layer of the Z in eleven pieces
function zsBits(A, i) {
  if (A.bits[i]) return A.bits[i]; const src = A.stack[i - 1], N = 11, at = []; for (let k = 0; k < N; k++) at.push([3 + zsRnd(k * 3.1 + i) * 21, 3 + zsRnd(k * 5.7 + i + 9) * 21]);
  const out = at.map(q => { const c = zsCan(ZS_W); return { c, g: c.getContext('2d'), dx: (q[0] - 13) / 9 + zsRnd(q[0]) - 0.2, dy: (q[1] - 13) / 11 - 0.9 }; });
  for (let y = 0; y < ZS_W; y++) for (let x = 0; x < ZS_W; x++) { let b = 0, m = 1e9; for (let k = 0; k < N; k++) { const d = (x - at[k][0]) ** 2 + (y - at[k][1]) ** 2; if (d < m) { m = d; b = k; } } out[b].g.drawImage(src, x, y, 1, 1, x, y, 1, 1); }
  return (A.bits[i] = out);
}
// a quick cut at one moment of its run, in half art pixels: the point runs ahead, the tail follows. way: one of ZS_WAYS directions
const ZS_WAYS = 12, ZS_RUN = 7;
function zsCut(A, k, way, f, big) {
  const key = way * 100 + f * 2 + (big ? 1 : 0), had = A.cuts.get(key); if (had) return had;
  const M = A.M, L = big ? 46 : 30 + k * 3, th = big ? 2.9 : 1.9, a = (way + 0.35) / ZS_WAYS * Math.PI * 2, q0 = (f + 0.5) / ZS_RUN, h = 1 - Math.pow(1 - Math.min(1, q0 * 1.7), 3), t = Math.pow(Math.max(0, (q0 - 0.3) / 0.7), 1.6), ca = Math.cos(a), sa = Math.sin(a) * 0.86, n = Math.ceil(L * 4);
  const R = [[], [], []]; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let pass = 0; pass < 3; pass++) for (let i = Math.floor(t * n); i <= h * n; i++) {
    const q = clamp((i / n - t) / Math.max(0.02, h - t), 0, 1), w = th * Math.pow(q, 0.7) * Math.min(1, (1 - q) * 5), z = w + [0.6, 0.35, -0.05][pass]; if (pass === 0 ? w < th * 0.45 : z <= 0.2) continue;
    const d = (i / n - 0.5) * 2 * L, s = Math.max(1, Math.round(z * 2)), X = Math.round(ca * d * 2) - (s >> 1), Y = Math.round(sa * d * 2) - (s >> 1); R[pass].push(X, Y, s); x0 = Math.min(x0, X); y0 = Math.min(y0, Y); x1 = Math.max(x1, X + s); y1 = Math.max(y1, Y + s);
  }
  const c = zsCan(Math.max(1, x1 - x0), Math.max(1, y1 - y0)), g = c.getContext('2d'); R.forEach((r, p) => { g.fillStyle = [M.line, M.cut, '#ffffff'][p]; for (let i = 0; i < r.length; i += 3) g.fillRect(r[i] - x0, r[i + 1] - y0, r[i + 2], r[i + 2]); });
  const out = { c, x: x0, y: y0 }; A.cuts.set(key, out); return out;
}
// the three strokes of the last cut, a Z across the foe (half art pixels, 176 x 112, the foe's feet at 88, 84)
function zsLast(A) {
  if (A.last) return A.last; const M = A.M;
  return (A.last = [[-38, -34, 40, -34, 2.6], [42, -40, -42, 10, 3.1], [-40, 4, 38, 4, 2.6]].map(([ax, ay, bx, by, th]) => {
    const c = zsCan(176, 112), g = c.getContext('2d'), n = Math.ceil(Math.hypot(bx - ax, by - ay) * 2);
    for (let p = 0; p < 3; p++) { g.fillStyle = [M.line, M.cut, '#ffffff'][p]; for (let i = 0; i <= n; i++) { const q = i / n, w = Math.pow(Math.sin(q * Math.PI), 1.5) * th + [0.9, 0.45, -0.3][p]; if (w <= 0.2) continue; const s = Math.max(1, Math.round(w * 2)); g.fillRect(Math.round((ax + (bx - ax) * q) * 2) + 88 - (s >> 1), Math.round((ay + (by - ay) * q) * 2) + 84 - (s >> 1), s, s); } }
    return c;
  }));
}
function zsNum(A, s, big) {   // (a running number is made again in the same few canvases)
  const key = (big ? 'b' : 't') + s, had = A.nums.get(key); if (had) return had; let c = null;
  if (A.nums.size >= 40) { const k = A.nums.keys().next().value; c = A.nums.get(k); A.nums.delete(k); }
  c = dmgMake(c || zsCan(1), s, A.M.num, !big, big && ZS_BIG); A.nums.set(key, c); return c;
}

// ---- the drawing side: what it saw last, and since when
const ZSV = { c: 0, n: [0, 0, 0], h: [0, 0, 0], at: [0, 0, 0], pop: -1e9, win: -1, lock: 0, x: 0, y: 0, up: 0, id: 0, out: 0, last: 0, fin: new Map(), cover: [], prev: 0, warm: 0 };
const zsWords = ['Z SPARK!', 'CRITICAL Z SPARK!', 'LAYER SPARK!', 'KI SPARK!'];
const zsStill = () => typeof SET !== 'undefined' && !!SET.motion, zsNums = () => typeof SET === 'undefined' || SET.nums;
const zsCovers = f => ZSV.cover.some(a => Math.abs(f.x0 - a.x) < 14 && f.y0 < a.y && a.y - f.y0 < 150);   // (dmgDraw: plain numbers wait while a foe wears its Z DAMAGE)
// 2026-12-28, the user: "to many number overlap the z": what the Z, its word and Z DAMAGE stand on (world px, made anew every frame, before
// the plain numbers). A plain number that would touch one is not drawn; the Z's own foe shows its newest hit alone, without the drop.
const zsOnZ = f => ZSV.c && !ZSV.out && Math.abs(f.x0 - ZSV.x) < 22 && Math.abs(f.y0 - ZSV.y) < 45;
const zsHit2 = (b, x0, y0, x1, y1) => x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1];
const zsTaken = (x, y, w, h) => (ZSV.boxes || []).some(b => zsHit2(b, x - w / 2 + 1, y - h / 2 + 1, x + w / 2 - 1, y + h / 2 - 1));
// 2026-12-28, the user: "the layer spark bounce way to much make it still": the Z and its numbers stand on a calm spot over the foe. The spot
// stays put while the foe is knocked about (up to 12 px, and in the air), and glides after it when it really walks off; room for its name and
// one number is kept from the start, so nothing hops when those come and go.
function zsSpot(a, now) {
  const V = ZSV; if (!V.spots) V.spots = new Map(); let s = V.spots.get(a); const x = a.x, y = a.y - (a.h || 26) * (a.scale || 1) - (a.boss ? 10 : 0);
  if (!s || now - s.t > 700) { if (V.spots.size > 24) V.spots.clear(); V.spots.set(a, s = { x, y, t: now, go: false, nm: false }); }
  const d = Math.hypot(x - s.x, y - s.y); if (d > 12) s.go = true; if (d < 1) s.go = false;
  if (s.go && now > s.t) { const f = 1 - Math.exp(-(now - s.t) / 200); s.x += (x - s.x) * f; s.y += (y - s.y) * f; } s.t = now;
  if (a.plateName && a.plateA > 0) s.nm = true; return s;
}
const zsRows = f => (ZSV.c && Math.abs(f.x0 - ZSV.x) < 22 ? 1 : DMGF.rows);   // (fewer numbers under the Z)
function zsLetterPut(t, A, x, y, n, k, al, now, o = {}) {
  const X = Math.round(t.a * x + t.e - ZS_W * n / 2), Y = Math.round(t.d * y + t.f - ZS_W * n / 2), W = ZS_W * n; ctx.globalAlpha = al; ctx.drawImage(A.empty, X, Y, W, W);
  for (const [B, h] of [[A, k], ...(o.low || [])]) if (h > 0) {
    const top = h >= 1 ? 0 : ZS_PAD + Math.round((1 - h) * ZS_S); ctx.drawImage(B.full, 0, top, ZS_W, ZS_W - top, X, Y + top * n, W, (ZS_W - top) * n);
    if (h < 1) { ctx.fillStyle = '#ffffff'; for (let i = 0; i < ZS_S; i++) if (zsIn(i, top - ZS_PAD)) ctx.fillRect(X + (i + ZS_PAD) * n, Y + top * n, n, n); }
  }
  const e = now - (o.gleam || -1e9); if (e >= 0 && e < 220) { const c0 = e / 220 * ZS_S * 2.4; ctx.fillStyle = '#ffffff'; for (let j = 0; j < ZS_S; j++) for (let w = 0; w < 5; w++) { const i = Math.round(c0 - j) + w - 4; if (zsIn(i, j)) ctx.fillRect(X + (i + ZS_PAD) * n, Y + (j + ZS_PAD) * n, n, n); } }
  if (o.hot) ctx.drawImage(A.white, X, Y, W, W); ctx.globalAlpha = 1;
}
function zsStackPut(t, A, x, y, n, count, out) { const X = Math.round(t.a * x + t.e - ZS_W * n / 2), Y = Math.round(t.d * y + t.f - ZS_W * n / 2); for (let i = count; i > 0; i--) { const o = Math.round(2 * i * out) * n; ctx.drawImage(A.stack[i - 1], X + o, Y - o, ZS_W * n, ZS_W * n); } }
// (net: a friend's foes are told by their ids)
function zsFind(world, id) { const N = window.GAME && GAME.net; if (N && N.role === 'guest') return N.acts[id] || null; for (const a of world.actors) if (a.netId === id) return a; return null; }
function zsDraw(world, now) {
  const V = ZSV, p = world.player, v = p && p.zv, dt = Math.min(60, now - V.prev); V.prev = now; V.boxes = [];
  if (!v && !V.c) { if (V.cover.length) V.cover = []; if (V.fin.size) V.fin.clear(); return; }
  const t = ctx.getTransform(), n = Math.max(1, Math.round(t.a)), L = heroLayer(p), roof = (62 * ctx.canvas.height / VH - t.f) / t.d, still = zsStill();
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
  try { zsDrawFin(world, v ? v.f : [], t, n, L, roof, still, now); zsDrawGauge(world, v ? v.c : 0, t, n, L, roof, still, now, dt); }
  catch (e) { if (!V.warned) { V.warned = true; V.err = String(e); console.warn('z spark', e); } } finally { ctx.restore(); }
}
function zsDrawGauge(world, c, t, n, L, roof, still, now, dt) {
  const V = ZSV, a = c && c[5] ? zsFind(world, c[5]) : null; if (!zsNums()) { V.c = 0; return; }
  if (!c) { if (!V.c) return; V.out += dt; if (V.out > 160) { V.c = 0; return; } }   // (the chain is over: it is gone in a blink)
  else {
    V.out = 0; if (c[0] !== V.c) Object.assign(V, { c: c[0], n: [0, 0, 0], h: [0, 0, 0], at: [0, 0, 0], win: -1, up: 0, x: c[6], y: c[7], hz: 0 }); V.full = c[10]; V.zs = c[11] || 1; V.over = c[12] || 0; V.extra = c[13] || 0; V.ki = c[14] || 0;
    for (let i = 0; i < 3; i++) if (c[i + 1] !== V.n[i]) { if (c[i + 1] > V.n[i]) { V.at[i] = now; V.pop = now; } V.n[i] = c[i + 1]; }
    if (c[4] !== V.win) { V.win = c[4]; V.lock = now; } V.last = c[8];
    const sp = a && zsSpot(a, now), x = a ? sp.x : c[6], y = a ? sp.y : c[7]; const f = c[5] === V.id ? 1 : Math.min(1, dt / 90); V.id = f === 1 || Math.abs(x - V.x) < 3 ? c[5] : V.id; V.x += (x - V.x) * f; V.y += (y - V.y) * f;
  }
  if (!(V.n[0] + V.n[1] + V.n[2])) return; L = zsPal(world.player, V.ki);
  const won = V.win >= 0, ez = Math.min(1, dt / 90), H = V.h; for (let i = 0; i < 3; i++) { const to = Math.min(1, V.n[i] / (V.full || ZSP.full)); H[i] += (to - H[i]) * ez; if (Math.abs(to - H[i]) < 0.01) H[i] = to; }
  // over the numbers that stand on this foe, never above the clock
  let y = V.y - 65, x = V.x; const over = roof + 13 - y; if (over > 0) { y += over; const at = (t.a * x + t.e) / ctx.canvas.width, h = world.player; if (!V.side) V.side = at > 0.6 ? -1 : at < 0.4 ? 1 : x < h.x ? -1 : 1; x += V.side * Math.min(50, over * 2.4); } else V.side = 0;
  const rk = [0, 1, 2].filter(i => H[i] > 0).sort((a, b) => (Math.abs(H[a] - H[b]) < 0.05 ? V.at[b] - V.at[a] : H[b] - H[a])), hi = won ? V.win : rk[0] || 0, low = [], A = zsArt(hi, L); let h = H[hi];
  if (!won) for (const i of rk.slice(1)) { h = Math.min(H[i], h - 0.07); if (h > 0) low.push([zsArt(i, L), h]); }
  const kw = won ? V.win : V.last, word = won && V.extra ? `+${V.extra} ${V.ki ? 'PUNCHES' : 'CUTS'}` : zsWords[kw === 1 && over > 0 ? 0 : kw === 2 && V.ki ? 3 : kw], wp = zsNum(zsArt(kw, L), word), ww = wp.width * n / t.a / 2;
  const back = won ? V.zs - 1 + (V.over > 0 ? 1 : 0) : 0, zx = back ? back * 7 + 2 : 0;   // (THE ENDLESS Z: the next ones stand behind the first, up and to the right)
  if (zsTaken(x, y, 24, 24) || zsTaken(x, y + 17, ww * 2, 11)) return;   // (the last chain's Z DAMAGE still stands here: the new Z waits, its counts show at the side)
  V.boxes.push([x - 13, y - 13, x + 13 + (won && hi === 2 ? 5 : 0) + zx, y + 13], [x - ww, y + 11, x + ww, y + 23]);
  const e = now - V.pop, q = won ? now - V.lock : 0, al = V.out ? Math.max(0, 1 - V.out / 160) : 1;
  if (back) { V.hz += (V.over - V.hz) * ez; if (V.over < V.hz - 0.5) V.hz = V.over; for (let i = back; i > 0; i--) { const o = 7 * i + (hi === 2 ? 5 : 0); zsLetterPut(t, A, x + o, y - o * 0.8, n, i < V.zs ? 1 : V.hz, al, now); } }
  if (won && hi === 2) { ctx.globalAlpha = al; const z = Math.max(0, 1 - q / 220); zsStackPut(t, A, x, y, n, 3, still ? 1 : 1 - z * z); }
  zsLetterPut(t, A, x, y, n, won ? 1 : H[hi], al, now, { low, gleam: won ? V.lock : 0, hot: !still && (e < 60 || (won && q < 90)) });
  if (V.out) return;
  const k = won ? V.win : V.last;
  dmgPut(t, wp, x, y + 17, n);   // (beside the numbers there is only room for the short word)
  // the cuts' pictures are made a few at a time while the Z fills, so the first cuts don't stutter
  if (V.ki) { if (V.n[k] >= 4 && V.warmKi !== A && kisWarm(A, hi, V.ki)) { V.warmKi = A; if (hi === 2) zsBits(A, 1), zsBits(A, 2), zsBits(A, 3); } }
  else if (V.n[k] >= 4 && V.warm !== A) { let made = 0; for (let w = 0; w < ZS_WAYS && made < 2; w++) for (let f = 0; f < ZS_RUN && made < 2; f++) if (!A.cuts.has(w * 100 + f * 2)) { zsCut(A, hi, w, f, false); made++; } if (!made) { zsLast(A); if (hi === 2) zsBits(A, 1), zsBits(A, 2), zsBits(A, 3); V.warm = A; } }
}
function zsDrawFin(world, list, t, n, L, roof, still, now) {
  const V = ZSV, cover = [], hs = Math.max(1, Math.round(n / 2)), sx = x => Math.round(t.a * x + t.e), sy = y => Math.round(t.d * y + t.f);
  for (const id of V.fin.keys()) if (!list.some(f => f[0] === id)) V.fin.delete(id);
  for (const [id, k, full, done, cuts, foes, N0, ki] of list) {
    const NC = N0 || ZSP.cuts[k], per = NC / 3;
    let S = V.fin.get(id); if (!S) V.fin.set(id, S = { t0: now, n: 0, cuts: [], br: [], nAt: 0, z: 0 });
    const A = zsArt(k, zsPal(world.player, ki)), M = foes.map(([i, sum]) => ({ a: zsFind(world, i), sum })).filter(m => m.a); if (!M.length) continue; cover.push(...M.map(m => m.a));
    if (cuts > S.n) {   // new cuts: one on every foe for each (a crowd shares them out; at most 44 on the screen)
      for (let i = Math.max(S.n, cuts - 6); i < cuts; i++) { const big = i % 10 === 9; M.forEach((m, j) => { if (still ? i % 4 : ki ? (i + j) % (M.length > 4 ? 6 : 3) : M.length > 4 && !big && (i + j) % 2) return; S.cuts.push({ t: now, a: m.a, x: rand(-14, 14), y: rand(-11, 11), w: Math.floor(rand(0, ZS_WAYS)), big: ki ? false : big, star: ki && !((i + j) % 6) }); }); }
      if (S.cuts.length > 44) S.cuts.splice(0, S.cuts.length - 44);
      if (k === 2) for (let b = Math.floor(S.n / per + 0.001) + 1; b <= Math.min(3, Math.floor(cuts / per + 0.001)); b++) S.br.push({ t: now, i: 4 - b });
      if (cuts >= NC) S.nAt = now; S.n = cuts;
    }
    if (done && !S.z) S.z = now;
    if (ki) kisDraw(S, A, M, world.player, full, now, hs, sx, sy, k, ki, t, n, still);
    else { S.cuts = S.cuts.filter(c => now - c.t < ZSP.cut[c.big ? 1 : 0]);
    for (const c of S.cuts) { const T = ZSP.cut[c.big ? 1 : 0], P = zsCut(A, k, c.w, Math.min(ZS_RUN - 1, Math.floor((now - c.t) / T * ZS_RUN)), c.big); ctx.drawImage(P.c, sx(c.a.x + c.x) + P.x * hs, sy(c.a.y - 14 - (c.a.z || 0) + c.y) + P.y * hs, P.c.width * hs, P.c.height * hs); } }
    // the last three cuts draw a Z on each foe
    if (full && !ki && S.nAt && !(S.z && now - S.z > 150)) {
      const q = now - S.nAt, P = zsLast(A); ctx.globalAlpha = S.z ? 1 - (now - S.z) / 150 : 1;
      for (const m of M) { const X = sx(m.a.x) - 88 * hs, Y = sy(m.a.y - (m.a.z || 0)) - 84 * hs; P.forEach((c, i) => { const f = clamp((q - i * 45) / 45, 0, 1); if (!f) return; const w = Math.round(176 * f), x0 = i === 1 ? 176 - w : 0; ctx.drawImage(c, x0, 0, w, 112, X + x0 * hs, Y, w * hs, 112 * hs); }); } ctx.globalAlpha = 1;
    }
    if (!zsNums()) continue;
    M.forEach((m, j) => {
      const main = !j, sp = zsSpot(m.a, now), head = sp.y, mx = sp.x, up = main ? n : Math.max(1, Math.round(n * 0.75)); let y = head - (main ? 45 : (S.nm = S.nm || {})[m.a.netId] || (S.nm[m.a.netId] = sp.nm ? 42 : 34)); const need = S.z || (main && k === 2 && full) ? 32 : 9; if (y - need < roof) y = roof + need;   // (y: the middle of its number)
      // (the others' numbers make room for the first foe's: without their small Z and words where it is tight, or not at all)
      const pw = zsNum(A, String(m.sum), true).width * up / t.a; let small = false; if (!full && !S.z || !m.sum) return;
      if (main) V.boxes.push([mx - Math.max(pw / 2, S.z ? 28 : 13), y - need, mx + Math.max(pw / 2, S.z ? 28 : 13), y + 18]);
      else { if (zsTaken(mx, y - (S.z ? 5 : -4), Math.max(pw, S.z ? 42 : 18), S.z ? 44 : 26)) { small = true; if (zsTaken(mx, y, pw, 14)) return; } V.boxes.push(small ? [mx - pw / 2, y - 7, mx + pw / 2, y + 7] : [mx - Math.max(pw / 2, S.z ? 21 : 9), y - (S.z ? 27 : 9), mx + Math.max(pw / 2, S.z ? 21 : 9), y + 17]); }
      if (!S.z) {
        if (small) { dmgPut(t, zsNum(A, String(m.sum), true), mx, y, up); return; }
        if (main && k === 2) {
          const b = S.br[S.br.length - 1], since = b ? now - b.t : 1e9, zy = y - 20; zsStackPut(t, A, mx, zy, n, 3 - S.br.length, 1); zsLetterPut(t, A, mx, zy, n, 1, 1, now, { hot: since < 60 && !still });
          zsBitsPut(t, A, S, mx, zy, n, now);
        }
        dmgPut(t, zsNum(A, String(m.sum), true), mx, y, main ? n : up); dmgPut(t, zsNum(A, 'x' + S.n), mx, y + 12, up); return;
      }
      const e = now - S.z, al = clamp((ZSP.stay - 100 - e) / 200, 0, 1); if (!al) return; if (small) { ctx.globalAlpha = al; dmgPut(t, zsNum(A, String(m.sum), true), mx, y, up); ctx.globalAlpha = 1; return; } const big = main && full, zn = main ? n : up, nn = zn;
      const zy = y - (main ? 20 : 18); if (big && k === 2) zsBitsPut(t, A, S, mx, y - 20, n, now);
      zsLetterPut(t, A, mx, zy, zn, 1, al, now, { gleam: S.z + 420, hot: e < 70 && !still }); ctx.globalAlpha = al; let pic = zsNum(A, String(m.sum), true), nw = nn; while (nw > 1 && pic.width * nw > 120 * t.a) nw--;
      dmgPut(t, pic, mx, y, nw); if (e > 150 || still) dmgPut(t, zsNum(A, 'Z DAMAGE'), mx, y + 12, up); ctx.globalAlpha = 1;
    });
    if (ki && full) kisShout(S, A, M, world.player, now, t, n, still);
  }
  V.cover = cover;
}
function zsBitsPut(t, A, S, x, y, n, now) {
  const X = Math.round(t.a * x + t.e - ZS_W * n / 2), Y = Math.round(t.d * y + t.f - ZS_W * n / 2), W = ZS_W * n; if (zsStill()) return;
  for (const b of S.br) { const a = now - b.t; if (a > 520) continue; const o = 2 * b.i * n, d = a / 16; ctx.globalAlpha = a < 280 ? 1 : 1 - (a - 280) / 240; for (const h of zsBits(A, b.i)) ctx.drawImage(h.c, X + o + Math.round(h.dx * d * 1.5 + 1.4 * a / 60) * n, Y - o + Math.round(h.dy * d + 0.0154 * d * d - a / 70) * n, W, W); } ctx.globalAlpha = 1;
}
// under TOTAL DAMAGE (dmgfont.js): how many of each, and how much of the 2 s is left (null: no chain, its own clock counts)
const zsLeft = a => (a.zv && a.zv.l >= 0 ? a.zv.l / ZSP.end : null);
function zsSide(a, t, x, y, n, now) {
  const c = a.zv && a.zv.c; DMG_SIDE.rows = 0; if (!c) return 0; const L = zsPal(a, c[14]); let w = 0;
  const lead = c[4] >= 0 ? c[4] : [0, 1, 2].reduce((a, b) => (c[b + 1] > c[a + 1] ? b : a)), one = typeof TOUCH !== 'undefined' && TOUCH.on;   // (a phone: only the leading colour, the TALK button stands right under it)
  for (let i = 0; i < 3; i++) if (c[i + 1] > 0 && (!one || i === lead)) { const P = zsNum(zsArt(i, L), (i > 1 ? (c[14] ? 'KI SPARK x' : 'LAYER SPARK x') : 'Z SPARK x') + c[i + 1]), e = performance.now() - ZSV.at[i]; dmgPut(t, P, x - P.width * n / t.a / 2 + 1, y, n); w = Math.max(w, P.width * n / t.a);
    if (i > 1 && c[9] > 0) { const Q = zsNum(zsArt(2, L), `x4 ${c[9]}%`), pw = P.width * n / t.a, qw = Q.width * n / t.a; dmgPut(t, Q, x - pw - 5 - qw / 2, y, n); w = Math.max(w, pw + 5 + qw); }   // (the climbing x4 chance, left of its count)
    y += 12; DMG_SIDE.rows++; }
  return w;
}
