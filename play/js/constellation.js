'use strict';
// THE GREAT CONSTELLATION (2026-12-25, the user: "add a path of exile skill tree to the list", "try doing the same skills tree and
// method as guardian tales", then BUILD IT: D). A star tree for the end game, one for each hero (pr.gc), opened from the bag's STARS tab.
//   19 circles of six small stars round one big middle star, in a snowflake, and six far stars past its corners: 139 stars.
//   A small star: +1% attack (red), guard (blue) or life (green). A middle star opens when its six are lit: a power of its own.
//   Tap any star, near or far: the whole road to it is chosen and lit together. AUTO LIGHT picks what the hero can pay for.
//   Paid with shards (red: caves and rifts, blue: raids and the Abyss Tower, green: farm and fishing), Dream stars (OmegaKingX,
//   the weekly raid challenge, the Raid Arena, the tower's high boss floors) and gold. Take back returns all but the gold.
//   It opens in three steps: level 101; level 101 again after Regression; Ascension 50.
// The look and the layout: _mockups/constellation/mock2.js (look D). Loaded last (boot.js).
const GC = { col: '#ffd860', D: 53, RR: 14.5, pct: 1, asc: 50,
  star: [5, 10, 20, 30], gold: [2000, 3000, 5000, 8000], mid: [1, 2, 4, 6], midGold: [10000, 20000, 40000, 60000], zmin: 1, tip: 8, tipGold: 100000,
  gift: { a: 30, s: 1 }, harvDay: 60, omgDay: 2, towerFrom: 20 };
const GC_TY = {
  a: { n: 'attack', N: 'Attack', sh: 'Red shards', c: '#ff5a4e', hi: '#ffb0a0', lo: '#7a1a1a', from: 'Caves, black holes and rifts' },
  g: { n: 'guard', N: 'Guard', sh: 'Blue shards', c: '#4a9aff', hi: '#b8dcff', lo: '#163a7a', from: 'Raids and the Abyss Tower' },
  l: { n: 'life', N: 'Life', sh: 'Green shards', c: '#5ad86a', hi: '#c4ffc0', lo: '#17582a', from: 'Harvests and fishing' },
  s: { n: 'dream', N: 'Dream', sh: 'Dream stars', c: '#ffc83c', hi: '#fff4b8', lo: '#7a4a10', from: 'OmegaKingX, the weekly raid, the Raid Arena, high tower bosses' } };
const GC_GL = { a: ['.....#.', '....##.', '...##..', '#.##...', '.##....', '#.#....', '.......'], g: ['.......', '.#####.', '.#####.', '.#####.', '..###..', '...#...', '.......'], l: ['.......', '.##.##.', '.#####.', '.#####.', '..###..', '...#...', '.......'] };
// ---- the circles: hex place, ring, kind, the middle star's power (id, name, icon, words)
const GC_C = [
  [0, 0, 0, 'a', 'finish', 'Crimson Finish', 5, 'The last blow of a combo hits 30% harder.'],
  [1, -1, 1, 'a', 'heavy', 'Heavy Hand', 13, 'Foes above 80% health take 20% more damage from you.'],
  [1, 0, 1, 'g', 'stone', 'Stone Skin', 18, 'You take 8% less damage.'],
  [0, 1, 1, 'l', 'wind2', 'Second Wind', 4, 'Falling under 30% health heals 25% of it, once a minute.'],
  [-1, 1, 1, 'a', 'burn', 'Burning Edge', 34, 'Fire cards also burn the ground for 3 seconds.'],
  [-1, 0, 1, 'g', 'bright', 'Bright Shield', 23, 'Every 15 seconds you gain a shield worth 10% of your health.'],
  [0, -1, 1, 'l', 'breath', 'Deep Breath', 6, '1% of your mana comes back every second.'],
  [2, -2, 2, 'l', 'road', 'Long Road', 30, 'You walk 8% faster.'],
  [2, -1, 2, 'a', 'sun', 'Sunfire', 25, 'Burning foes take 15% more damage from you.'],
  [2, 0, 2, 'g', 'wall', 'Living Wall', 28, 'Stand still for a second: you take 20% less damage until you move.'],
  [1, 1, 2, 'l', 'forest', 'Old Forest', 32, 'After 5 seconds without a hit you heal 2% a second.'],
  [0, 2, 2, 'a', 'cry', 'War Cry', 10, 'Every kill: 3% more damage for 8 seconds, up to 15%.'],
  [-1, 2, 2, 'g', 'oath', 'Oath', 14, 'A perfect parry gives you a shield worth 12% of your health.'],
  [-2, 2, 2, 'l', 'meal', 'Warm Meal', 17, 'All healing on you is 20% stronger.'],
  [-2, 1, 2, 'a', 'red', 'Red Edge', 7, 'Under 40% health you deal 20% more damage.'],
  [-2, 0, 2, 'g', 'will', 'Iron Will', 27, 'A blow that would end you leaves 1 health, once every 3 minutes.'],
  [-1, -1, 2, 'l', 'reader', 'Star Reader', 0, 'Your cards are ready 8% sooner.'],
  [0, -2, 2, 'a', 'dragon', 'Dragon Step', 8, 'For 2 seconds after a dash you deal 20% more damage.'],
  [1, -2, 2, 'g', 'sharp', 'Sharp Wind', 1, 'For 2 seconds after a dash you take 25% less damage.'],
].map(([q, r, ring, ty, id, name, ic, d]) => ({ q, r, ring, ty, id, name, ic, d, x: (q + r / 2) * GC.D, y: r * GC.D * 0.866 }));
// THE NEW SKY (2026-12-27, the user: "expand constilation max level 250 so constilation should macth that"): a fourth ring of eighteen circles,
// six of them (42 stars) for each time the goddess raises the level limit: 150, 200, 250 (up: 1, 2, 3). They come after the old ones, so
// every saved star keeps its place. The six corner circles stand a little further out, past the far stars, and hang on their own ring.
[
  ['a', 'first', 'First Light', 3, 'Your first blow on each foe hits 50% harder.'], ['g', 'ward', 'Night Ward', 22, 'Above 80% health you take 12% less damage.'], ['l', 'dew', 'Morning Dew', 32, 'Every kill heals 3% of your health.'],
  ['a', 'keen', 'Keen Star', 9, '8% more critical hits.'], ['g', 'shell', 'Star Shell', 26, 'A blow worth over 20% of your health is cut by a quarter.'], ['l', 'fount', 'Star Fountain', 15, 'Every kill gives back 5% of your mana.'],
  ['a', 'giant', 'Giant\'s Bane', 20, 'Bosses take 15% more damage from you.'], ['g', 'hold', 'Stand Fast', 19, 'Bosses deal 15% less damage to you.'], ['l', 'oak', 'Old Oak', 16, 'Under 50% health you heal 1% a second.'],
  ['a', 'comet', 'Comet Cards', 29, 'Your cards hit 12% harder.'], ['g', 'quiet', 'Quiet Sky', 31, 'After 5 seconds without a hit, the next blow on you does half.'], ['l', 'swift', 'Swift Stars', 33, 'Your cards are ready 6% sooner.'],
  ['a', 'redc', 'Red Crown', 7, '10% more attack.'], ['g', 'bluec', 'Blue Crown', 28, '15% more guard.'], ['l', 'greenc', 'Green Crown', 11, '10% more life.'],
  ['a', 'twin', 'Twin Star', 2, 'Every 10th blow of yours lands twice.'], ['g', 'dawn', 'Dawn Shield', 18, 'Falling under 30% health gives a shield worth 30% of it, once a minute.'], ['l', 'wise', 'Wise Star', 0, '15% more EXP.'],
].forEach(([ty, id, name, ic, d], k) => {
  // (round the ring from the top left corner, three to a side: corner, then two between)
  const S = [[0, -3], [3, -3], [3, 0], [0, 3], [-3, 3], [-3, 0]], W = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]], s = Math.floor(k / 3), j = k % 3, q = S[s][0] + W[s][0] * j, r = S[s][1] + W[s][1] * j;
  let x = (q + r / 2) * GC.D, y = r * GC.D * 0.866; if (!j) { const n = Math.hypot(x, y); x *= 1 + 14 / n; y *= 1 + 14 / n; }
  GC_C.push({ q, r, ring: 3, ty, id, name, ic, d, x, y, up: Math.floor(k / 6) + 1, corner: !j });
});
const GC_DIR = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];   // (ring star i of a circle points way i)
const gcAt = (q, r) => GC_C.findIndex(c => c.q === q && c.r === r);
const gcPos = (c, i) => [GC_C[c].x + Math.cos(i * Math.PI / 3) * GC.RR, GC_C[c].y + Math.sin(i * Math.PI / 3) * GC.RR];
const GC_E = [];
GC_C.forEach((c, i) => GC_DIR.forEach(([a, b], d) => { const j = gcAt(c.q + a, c.r + b); if (j > i && (GC_C[j].ring !== c.ring ? !GC_C[j].corner : c.ring === 3 && (c.corner || GC_C[j].corner))) GC_E.push([i, d, j, (d + 3) % 6]); }));
const GC_TIP = [
  [2, 0, 0, 'fall', 'Falling Star', 35, 'Every 8th blow of yours calls down a star that strikes again.'],
  [0, 2, 1, 'echo', 'Golden Echo', 12, 'Your cards have a 15% chance to be cast twice.'],
  [-2, 2, 2, 'sky', 'Whole Sky', 21, 'Attack, guard and life: 8% more of each.'],
  [-2, 0, 3, 'veil', 'Moon Veil', 11, 'No single blow takes more than 35% of your health.'],
  [0, -2, 4, 'luck', 'Traveller\'s Luck', 2, '15% more EXP, and 25% more shards.'],
  [2, -2, 5, 'clear', 'Clear Sky', 33, 'Above 90% health you deal 15% more damage.'],
].map(([q, r, d, id, name, ic, w]) => { const c = gcAt(q, r), a = d * Math.PI / 3; return { c, i: d, id, name, ic, d: w, x: GC_C[c].x + Math.cos(a) * 36, y: GC_C[c].y + Math.sin(a) * 36 }; });
const GC_N = GC_C.length * 7 + GC_TIP.length;
// nodes: a small star c * 7 + i, a middle c * 7 + 6, a far star GC_C.length * 7 + t
const GC_T0 = GC_C.length * 7, GC_ADJ = Array.from({ length: GC_N }, () => []);
{
  const link = (a, b) => { GC_ADJ[a].push(b); GC_ADJ[b].push(a); };
  GC_C.forEach((c, k) => { for (let i = 0; i < 6; i++) link(k * 7 + i, k * 7 + (i + 1) % 6); });
  GC_E.forEach(([a, i, b, j]) => link(a * 7 + i, b * 7 + j));
  GC_TIP.forEach((T, t) => link(T.c * 7 + T.i, GC_T0 + t));
}
// ---------------------------------------------------------------- the hero's own tree
function gcOf(pr) {
  const g = pr.gc = pr.gc || {}; if (!Array.isArray(g.c)) g.c = []; while (g.c.length < GC_C.length) g.c.push(0);
  g.t = g.t || 0; g.sh = Object.assign({ a: 0, g: 0, l: 0, s: 0 }, g.sh); return g;
}
const gcLit = (g, n) => !!g && (n >= GC_T0 ? (g.t >> (n - GC_T0)) & 1 : (g.c[Math.floor(n / 7)] >> (n % 7)) & 1) === 1;
function gcSet(g, n) { if (n >= GC_T0) g.t |= 1 << (n - GC_T0); else g.c[Math.floor(n / 7)] |= 1 << (n % 7); }
function gcCount(g) { let n = 0; if (g && g.c) for (let i = 0; i < GC_N; i++) if (gcLit(g, i)) n++; return n; }
// the three steps: 1 = the inner circles, 2 = the outer ring, 3 = the far stars
function gcStage(pr) {
  if (!pr || lvPeak(pr) < MAX_LV) return 0;
  const R = pr.regress; if (!(R && R.n && (R.king || (pr.lv || 1) >= MAX_LV)) && lvCapN(pr) < 1) return 1;
  return ((pr.asc && pr.asc.lv) || 0) >= GC.asc ? 3 : 2;
}
const gcNeedStage = n => { if (n >= GC_T0) return 3; const C = GC_C[Math.floor(n / 7)]; return C.up ? 3 + C.up : C.ring < 2 ? 1 : 2; };
const GC_WHEN = ['', `Level ${MAX_LV}`, `${MAX_LV} again or 150`, `Ascension ${GC.asc}`, 'Limit 150', 'Limit 200', 'Limit 250'];
// the parts of the sky open to this hero: 1 to 3 the steps above, 4 to 6 the new ring's thirds
const gcOpen = pr => { const s = gcStage(pr), S = new Set(); for (let i = 1; i <= s; i++) S.add(i); if (s) for (let i = 1; i <= lvCapN(pr); i++) S.add(3 + i); return S; };
const gcSeen = (pr, c) => !GC_C[c].up || GC_C[c].up <= lvCapN(pr);   // (a part not given yet isn't shown)
const gcTotal = pr => GC_N - 42 * (3 - lvCapN(pr));
function gcCost(n, into = { a: 0, g: 0, l: 0, s: 0, gold: 0 }) {
  if (n >= GC_T0) { into.s += GC.tip; into.gold += GC.tipGold; return into; }
  const c = GC_C[Math.floor(n / 7)];
  if (n % 7 === 6) { into.s += GC.mid[c.ring]; into.gold += GC.midGold[c.ring]; } else { into[c.ty] += GC.star[c.ring]; into.gold += GC.gold[c.ring]; }
  return into;
}
const gcCostAll = L => { const K = { a: 0, g: 0, l: 0, s: 0, gold: 0 }; L.forEach(n => gcCost(n, K)); return K; };
const gcPays = (W, K) => W.a >= K.a && W.g >= K.g && W.l >= K.l && W.s >= K.s && W.gold >= K.gold;
const gcPurse = pr => Object.assign({}, gcOf(pr).sh, { gold: pr.gold || 0 });
// the shortest road from the lit stars to one of `goals`, unlit stars only (nothing lit yet: it starts in the centre circle)
function gcRoad(g, stage, goals) {
  const want = new Set(goals), from = new Map(), q = []; let any = false;
  for (let n = 0; n < GC_N; n++) if (n % 7 !== 6 && n < GC_T0 && gcLit(g, n)) { any = true; from.set(n, -1); q.push(n); }
  if (!any) for (let i = 0; i < 6; i++) { from.set(i, -1); q.push(i); }
  for (let h = 0; h < q.length; h++) {
    const n = q[h];
    if (want.has(n)) { const out = []; for (let k = n; k !== -1; k = from.get(k)) if (!gcLit(g, k)) out.unshift(k); return out; }
    if (n < GC_T0) for (const k of GC_ADJ[n]) if (!from.has(k) && stage.has(gcNeedStage(k))) { from.set(k, n); q.push(k); }
  }
  return null;
}
// what a choice would light, in order. S: { c } a circle, { c, i } a small star, { t } a far star, { auto: true }
function gcPlan(pr, S) {
  const g = gcOf(pr), stage = gcOpen(pr); if (!S) return [];
  if (S.auto) return gcAuto(pr);
  const top = S.t != null ? GC_T0 + S.t : S.c * 7 + (S.i != null ? S.i : 6); if (!stage.has(gcNeedStage(top)) || gcLit(g, top)) return [];
  if (S.t != null || S.i != null) return gcRoad(g, stage, [top]) || [];
  const h = { c: g.c.slice(), t: g.t }, out = [], take = L => L.forEach(n => { gcSet(h, n); out.push(n); });
  const mine = [0, 1, 2, 3, 4, 5].map(i => S.c * 7 + i), left = () => mine.filter(n => !gcLit(h, n));
  if (left().length === 6) { const L = gcRoad(h, stage, mine); if (!L) return []; take(L); }
  while (left().length) { const L = gcRoad(h, stage, left()); if (!L || !L.length) return out; take(L); }
  out.push(top); return out;
}
// AUTO LIGHT: middles that are ready, then the circle nearest to done, the inner rings first, while the purse holds
function gcAuto(pr) {
  const g = gcOf(pr), stage = gcOpen(pr), h = { c: g.c.slice(), t: g.t }, W = gcPurse(pr), out = []; if (!stage.size) return out;
  for (;;) {
    let best = -1, bs = -1, none = !h.c.some(v => v & 63);
    for (let n = 0; n < GC_N; n++) {
      if (gcLit(h, n) || !stage.has(gcNeedStage(n))) continue;
      const c = Math.floor(n / 7), mid = n < GC_T0 && n % 7 === 6;
      if (mid ? (h.c[c] & 63) !== 63 : none ? n > 5 : !GC_ADJ[n].some(k => k < GC_T0 && gcLit(h, k))) continue;
      if (!gcPays(W, gcCost(n))) continue;
      const v = n >= GC_T0 ? 50 : mid ? 100 - GC_C[c].ring : [0, 1, 2, 3, 4, 5].filter(i => (h.c[c] >> i) & 1).length + (3 - GC_C[c].ring) * 8;
      if (v > bs) { bs = v; best = n; }
    }
    if (best < 0) return out;
    const K = gcCost(best); for (const k in K) W[k] -= K[k]; gcSet(h, best); out.push(best);
  }
}
// the first stars of a plan the hero can pay for
function gcAfford(pr, L) { const W = gcPurse(pr), out = []; for (const n of L) { const K = gcCost(n); if (!gcPays(W, K)) break; for (const k in K) W[k] -= K[k]; out.push(n); } return out; }
// ---------------------------------------------------------------- what the lit stars do
// { a, g, l: percent, on: { power: true } } of a tree; null when nothing is lit
function gcSum(pr) {
  const g = pr && pr.gc; if (!g || !Array.isArray(g.c)) return null;
  const S = { a: 0, g: 0, l: 0, on: {} }; let any = false;
  g.c.forEach((v, k) => { const C = GC_C[k]; if (!v || !C) return; any = true; for (let i = 0; i < 6; i++) if ((v >> i) & 1) S[C.ty] += GC.pct; if ((v >> 6) & 1) S.on[C.id] = true; });
  GC_TIP.forEach((T, t) => { if (((g.t || 0) >> t) & 1) { S.on[T.id] = true; any = true; } });
  if (S.on.sky) { S.a += 8; S.g += 8; S.l += 8; }
  if (S.on.redc) S.a += 10; if (S.on.bluec) S.g += 15; if (S.on.greenc) S.l += 10;
  return any ? S : null;
}
{
  const base = profileStats;
  profileStats = (pr, ...rest) => {
    const st = base(pr, ...rest), S = gcSum(pr); if (!S) return st;
    st.atk = Math.round(st.atk * (1 + S.a / 100)); st.hp = Math.round(st.hp * (1 + S.l / 100)); st.def = Math.round(st.def * (1 + S.g / 100) * 10) / 10;
    if (S.on.road) st.spd = Math.round(st.spd * 1.08 * 10) / 10;
    if (S.on.reader) st.cdr = (st.cdr || 0) + 8;
    if (S.on.swift) st.cdr = (st.cdr || 0) + 6;
    if (S.on.keen) st.crit = Math.round(((st.crit || 0) + 8) * 10) / 10;
    return st;
  };
}
// the powers ride on the hero's body (a.gc), so a friend's hero has them in the host's world too. OmegaKingX has no tree of his own
{
  const base = makePlayerActor;
  makePlayerActor = (pr, ...rest) => { const a = base(pr, ...rest), S = gcSum(pr); if (a && S && Object.keys(S.on).length) a.gc = S.on; return a; };
  const kf = keepFightState;
  keepFightState = (old, fresh) => { const r = kf(old, fresh); if (old.gcs) fresh.gcs = old.gcs; return r; };
}
const gcs = a => a.gcs || (a.gcs = { still: 0, calm: 0, dash: 0, wind: 0, will: 0, bright: 4000, cry: 0, cryT: 0, hits: 0 });
const gcSay = (w, a, s, col) => { floatText(w, a.x, a.y - 52, s, col, 9); w.rings.push({ x: a.x, y: a.y, r: 20, t: 0, col }); };
function gcShield(w, a, part) { const v = Math.round(a.maxHp * part); if ((a.shield || 0) < v) { a.shield = v; w.rings.push({ x: a.x, y: a.y, r: 18, t: 0, col: '#b8dcff' }); return true; } return false; }
{
  const base = dealDamage;
  dealDamage = (w, att, def, opts) => {
    const A = att && att.gc, B = def && def.gc; if ((!A && !B) || att === def) return base(w, att, def, opts);
    let m = 1; const live = !def.dead && !def.dying && def.hp > 0;
    if (A && !opts.echo && !opts.reflected) {
      const S = gcs(att), full = def.hp / Math.max(1, def.maxHp), me = att.hp / Math.max(1, att.maxHp);
      if (A.finish && opts.launch && !opts.spell) m *= 1.3;   // (the mage's burst and the archer's volley too: they are no melee)
      if (A.heavy && full > 0.8) m *= 1.2;
      if (A.sun && def.status && def.status.burn) m *= 1.15;
      if (A.cry && S.cryT > 0) m *= 1 + 0.03 * S.cry;
      if (A.red && me < 0.4) m *= 1.2;
      if (A.clear && me > 0.9) m *= 1.15;
      if (A.dragon && S.dash > 0) m *= 1.2;
      if (A.first && live && !(def.gcFirst && def.gcFirst.has(att.id))) { (def.gcFirst = def.gcFirst || new Set()).add(att.id); m *= 1.5; }
      if (A.giant && def.boss) m *= 1.15;
      if (A.comet && opts.spell) m *= 1.12;
    }
    if (B) {
      const S = gcs(def);
      if (B.stone) m *= 0.92;
      if (B.wall && S.still >= 1000) m *= 0.8;
      if (B.sharp && S.dash > 0) m *= 0.75;
      if (B.ward && def.hp > def.maxHp * 0.8) m *= 0.88;
      if (B.hold && att && att.boss) m *= 0.85;
      if (B.quiet && S.calm >= 5000) m *= 0.5;
    }
    if (A && A.oath && opts.reflected && gcShield(w, att, 0.12)) floatText(w, att.x, att.y - 58, 'OATH', '#b8dcff', 8);
    const h0 = def.hp, r = base(w, att, def, m === 1 ? opts : Object.assign({}, opts, { base: opts.base * m }));
    if (B && def.hp < h0) gcs(def).calm = 0;
    if (A && live && r) {
      const S = gcs(att);
      if (A.cry && def.kind === 'monster' && def.hp <= 0) { S.cry = Math.min(5, S.cryT > 0 ? S.cry + 1 : 1); S.cryT = 8000; }
      if (def.kind === 'monster' && def.hp <= 0 && !att.dead) { if (A.dew) heal(w, att, att.maxHp * 0.03); if (A.fount && att.maxMp) att.mp = Math.min(att.maxMp, att.mp + att.maxMp * 0.05); }
      if (A.twin && !opts.echo && !opts.reflected && def.hp < h0 && (S.twin = (S.twin || 0) + 1) >= 10) { S.twin = 0; w.timers.push({ t: 140, fn: () => { if (!def.dead && !def.dying && !def.remove && !att.dead) dealDamage(w, att, def, Object.assign({}, opts, { echo: true, launch: 0 })); } }); }
      if (A.fall && !opts.echo && !opts.reflected && def.hp < h0 && ++S.hits >= 8) { S.hits = 0; gcFall(w, att, def, opts); }
    }
    return r;
  };
}
// the blow about to be taken, asked right before the health goes (combat.js): Moon Veil, then Iron Will
function gcLast(w, a, dmg) {
  if (!a.gc) return dmg;
  if (a.gc.shell && dmg > a.maxHp * 0.2) dmg = Math.max(1, Math.round(dmg * 0.75));
  if (a.gc.veil) dmg = Math.min(dmg, Math.max(1, Math.round(a.maxHp * 0.35)));
  if (a.gc.will && dmg >= a.hp && a.hp > 0 && !(gcs(a).will > 0) && !a.duelLive) { gcs(a).will = 180000; a.invuln = Math.max(a.invuln || 0, 1500); gcSay(w, a, 'IRON WILL', '#ffe08a'); return Math.max(0, a.hp - 1); }
  return dmg;
}
// FALLING STAR: a small golden star drops on the foe and strikes for part of the same blow
function gcFall(w, att, def, opts) {
  w.fx.push(fxAt(FX.HOLY, def.x, def.y, 0.7));
  w.timers.push({ t: 220, fn: () => { if (!def.dead && !def.dying && !def.remove && !att.dead) dealDamage(w, att, def, { base: opts.base * 0.8, el: 'holy', spell: true, echo: true, launch: 0, pop: 120 }); } });
}
// BURNING EDGE: a patch of fire under the foe a fire card was thrown at: whoever stands in it keeps burning (quiet ticks, no stagger)
function gcGround(w, a, sp, link, boost) {
  const T = nearestEnemy(w, a, 170), x = T ? T.x : a.x + DV[a.dir][0] * 50, y = T ? T.y : a.y + DV[a.dir][1] * 50, base = sp.power * spellMult(a, sp, link, boost), B = ctrapBank('flame'), seq = B && (B.anims.idle[2] || B.anims.idle[0]); let left = 6;
  // (the caves' own ground fire: four small flames)
  const spots = [[-17, -3], [15, -5], [-4, 7], [6, -12]].map(([u, v]) => [x + u + rand(-3, 3), y + v + rand(-2, 2)]);
  const tick = () => {
    if (left-- <= 0 || a.dead || a.remove) return;
    for (const o of enemiesOf(w, a)) if (!o.dying && Math.hypot(o.x - x, (o.y - y) * 1.5) < 34 && !(o.invuln > 0)) { const b = o.status.burn; if (b && b.dps > base * 0.13) b.t = Math.max(b.t, 1500); else applyStatus(o, 'fire', base * 1.5, a); }
    if (seq) spots.forEach(([u, v], i) => w.fx.push({ bank: B, seq, x: u, y: v, t: -i * 40, scale: left ? 0.8 : 0.55, dur: 520 }));
    w.timers.push({ t: 500, fn: tick });
  };
  w.timers.push({ t: 350, fn: tick });
}
{
  const base = castSpell;
  castSpell = (w, a, sp, link, boost = 1, ...rest) => {
    const r = base(w, a, sp, link, boost, ...rest), P = a && a.gc; if (!P || !sp || a.gcEcho) return r;
    if (P.burn && sp.el === 'fire') gcGround(w, a, sp, link || 0, boost);
    // GOLDEN ECHO: the plain cards only (a card with its own signature runs its own course)
    if (P.echo && !sp.sx && !sp.chance && Math.random() < 0.15) w.timers.push({ t: 420, fn: () => {
      if (a.dead || a.dying || a.remove || a.hp <= 0 || !['free', 'cast', 'attack'].includes(a.state)) return;
      a.gcEcho = true; try { floatText(w, a.x, a.y - 56, 'ECHO', '#ffe08a', 9); base(w, a, sp, 0, 0.7); } finally { a.gcEcho = false; }
    } });
    return r;
  };
  const hl = heal;
  heal = (w, a, amt, ...rest) => hl(w, a, a && a.gc && a.gc.meal ? amt * 1.2 : amt, ...rest);
  const up = updateActor;
  updateActor = (w, a, dt, input) => {
    const P = a.gc; if (!P || a.dead || a.dying) return up(w, a, dt, input);
    const S = gcs(a), x0 = a.x, y0 = a.y, r = up(w, a, dt, input), sec = dt / 1000;
    S.still = Math.hypot(a.x - x0, a.y - y0) > 0.05 || a.state === 'dashing' ? 0 : S.still + dt; S.calm += dt;
    S.dash = a.state === 'dashing' ? 2000 : Math.max(0, S.dash - dt);
    for (const k of ['wind', 'will', 'cryT', 'dawn']) if (S[k] > 0) S[k] -= dt;
    if (a.dead || a.dying || a.hp <= 0) return r;
    if (P.breath && a.maxMp) a.mp = Math.min(a.maxMp, a.mp + a.maxMp * 0.01 * sec);
    if (P.forest && S.calm > 5000) a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.02 * sec * (P.meal ? 1.2 : 1));
    if (P.oak && a.hp < a.maxHp * 0.5) a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.01 * sec * (P.meal ? 1.2 : 1));
    if (P.dawn && a.hp < a.maxHp * 0.3 && !(S.dawn > 0)) { S.dawn = 60000; gcShield(w, a, 0.3); gcSay(w, a, 'DAWN SHIELD', '#b8dcff'); }
    if (P.wind2 && a.hp < a.maxHp * 0.3 && !(S.wind > 0)) { S.wind = 60000; heal(w, a, a.maxHp * 0.25); gcSay(w, a, 'SECOND WIND', '#8df09a'); }
    if (P.bright && (S.bright -= dt) <= 0) { S.bright = 15000; gcShield(w, a, 0.1); }
    return r;
  };
}
setTimeout(function wait() {   // TRAVELLER'S LUCK: more EXP
  const g = window.GAME; if (!g || !g.gainExp) return void setTimeout(wait, 200);
  const ge = g.gainExp.bind(g); g.gainExp = (n, ...a) => { const S = g.profile && gcSum(g.profile); return ge(S && (S.on.luck || S.on.wise) ? Math.round(n * (1 + (S.on.luck ? 0.15 : 0) + (S.on.wise ? 0.15 : 0))) : n, ...a); };
}, 0);
// ---------------------------------------------------------------- the shards
// give: { a, g, l, s }; nothing until the tree has opened. why: a word for the message; quiet: no message
function gcGive(game, give, quiet) {
  const pr = game && game.profile; if (!pr || !gcStage(pr)) return false;
  gcHello(game);
  const g = gcOf(pr), S = gcSum(pr), out = [];
  for (const k of ['a', 'g', 'l', 's']) { let n = give[k] || 0; if (!n) continue; if (k !== 's' && S && S.on.luck) n = Math.floor(n * 1.25 + Math.random()); g.sh[k] += n; out.push(`+${n} ${n === 1 ? GC_TY[k].sh.slice(0, -1) : GC_TY[k].sh}`); }
  if (!quiet && out.length) game.toast(out.join('  ·  '), give.s ? GC_TY.s.c : GC_TY[Object.keys(give).find(k => give[k])].hi);
  if (game.net) game.net.profDirty = true; return true;
}
// the first time: a word that it is there, and enough to light the centre circle
function gcHello(game) {
  const pr = game.profile; if (!pr || !gcStage(pr)) return; const g = gcOf(pr); if (g.hi) return;
  g.hi = 1; for (const k in GC.gift) g.sh[k] += GC.gift[k];
  game.toast('THE GREAT CONSTELLATION is open: find it in your bag, on the STARS tab', GC.col); if (typeof SFX !== 'undefined') SFX.unlock(); game.save();
}
function gcDay(pr) { const g = gcOf(pr), d = dayNo(); if (!g.day || g.day.d !== d) g.day = { d }; return g.day; }
{
  const mk = onMonsterKill; onMonsterKill = (game, ...a) => { const r = mk(game, ...a); if (game.profile && !(game.profile.gc && game.profile.gc.hi)) gcHello(game); return r; };
  // red: a cave's chest, a vault, a black hole's boss, a rift survived
  const oc = openChest;
  openChest = (w, o) => { const was = o.opened, r = oc(w, o); if (!was && o.opened && window.GAME) { if (o.rcVault) gcGive(GAME, { a: 10 }); else if (o.rcChest) gcGive(GAME, { a: o.rcRich ? randi(6, 9) : randi(8, 12) }); } return r; };
  // (a garden cave's chest, nearly every cave's, opens on its own way: rockcaves.js rcFoodOpen; its mimic pays when beaten)
  const ro = rcFoodOpen; rcFoodOpen = (w, o) => { const r = ro(w, o); if (o.opened && window.GAME) gcGive(GAME, { a: randi(4, 6) }); return r; };
  const rl = rcFoodLoot; rcFoodLoot = (game, ...a) => { const r = rl(game, ...a); gcGive(game, { a: randi(6, 9) }); return r; };
  const bs = bumpStat; bumpStat = (k, ...a) => { const r = bs(k, ...a); if (k === 'holeBosses' && window.GAME) gcGive(GAME, { a: randi(8, 12) }); return r; };
  const qe = questEvent; questEvent = (game, k, ...a) => { const r = qe(game, k, ...a); if (k === 'rift') gcGive(game, { a: randi(8, 12) }); return r; };
  // blue: raids (the day's first of each pays most), tower floors
  const blue = (game, id) => { const D = gcDay(game.profile), K = D.raid = D.raid || {}, first = !K[id]; K[id] = 1; return first ? randi(24, 30) : randi(8, 11); };
  const rr = raidReward;
  raidReward = (game, w, R) => {
    const wk = w.rift && w.rift.weekly, S = wk && typeof wrState === 'function' ? wrState(game.profile) : null, c0 = S ? S.cleared || 0 : 0, r = rr(game, w, R);
    if (!(w.rift && w.rift.echo) && gcStage(game.profile)) { const s = S && !c0 && (S.cleared || 0) > 0 ? 3 : 0; gcGive(game, { g: blue(game, R.id), s }); game.save(); } return r;
  };
  const nd = netDungeonPaid;
  netDungeonPaid = (game, v) => { const r = nd(game, v); if (gcStage(game.profile)) { if (v.kind === 'raid') gcGive(game, { g: blue(game, v.id) }); else if (v.kind === 'tower') tower(game, v.floor); } return r; };
  // (a floor pays once a day; a boss floor from GC.towerFrom up also gives a Dream star, once a week)
  const tower = (game, f) => {
    const pr = game.profile; if (!gcStage(pr)) return; const D = gcDay(pr), F = D.fl = D.fl || {}; if (F[f]) return; F[f] = 1;
    const g = gcOf(pr), wk = weekNo(), boss = towerBoss(f); if (!g.tw || g.tw.wk !== wk) g.tw = { wk, f: {} };
    const s = boss && f >= GC.towerFrom && !g.tw.f[f] ? 1 : 0; if (s) g.tw.f[f] = 1; gcGive(game, { g: boss ? 6 : 2, s }, !boss); game.save();
  };
  const tc = towerCleared; towerCleared = (game, w) => { const r = tc(game, w); if (w.rift) tower(game, w.rift.floor); return r; };
  // green: harvests (a few a hundred, up to GC.harvDay a day; the farm's own hands count too), a catch
  const hp = harvestPlot;
  harvestPlot = (game, i, auto = false) => {
    const r = hp(game, i, auto), pr = game.profile;
    if (gcStage(pr) && Math.random() < (auto ? 0.05 : 0.2)) { const D = gcDay(pr); if ((D.h || 0) < GC.harvDay) { D.h = (D.h || 0) + 1; gcGive(game, { l: 1 }, true); GC.note = (GC.note || 0) + 1; GC.noteAt = performance.now(); } }
    return r;
  };
  const cf = catchFish; catchFish = (game, m) => { const f = m && m.fish, r = cf(game, m); if (f) { gcGive(game, { l: 1 + (f.rar || 0) }); game.save(); } return r; };
  const rt = ripeTick; ripeTick = (game, ...a) => {
    const F = game.profile && game.profile.farmer, at = F && F.fishAt, r = rt(game, ...a);
    if (F && at && F.fishAt > at && F.sk && F.sk.fisher && itemCount(game.profile, 'fish')) gcGive(game, { l: 2 });
    // (harvested shards are told together, not one by one)
    if (GC.note && performance.now() - GC.noteAt > 1500) { game.toast(`+${GC.note} ${GC.note === 1 ? 'Green shard' : 'Green shards'}`, GC_TY.l.hi); GC.note = 0; }
    return r;
  };
  // Dream stars: OmegaKingX (the first GC.omgDay wins of a day), the Raid Arena (the first clear of a day)
  const op = omgPaid; omgPaid = (game, ...a) => { const got = op(game, ...a), pr = game.profile; if (gcStage(pr)) { const D = gcDay(pr); if ((D.omg || 0) < GC.omgDay) { D.omg = (D.omg || 0) + 1; gcGive(game, { s: 2 }); if (Array.isArray(got)) got.push('+2 Dream stars'); game.save(); } } return got; };
  const pd = orPaid; orPaid = (game, v, ...a) => { const r = pd(game, v, ...a), pr = game.profile; if (gcStage(pr)) { const D = gcDay(pr), first = !D.or; D.or = 1; gcGive(game, { g: first ? 30 : 10, s: first ? 1 : 0 }); if (game.net && game.net.role === 'guest') saveGame(netMine(game)); else game.save(); } return r; };
  // the wallet shows them
  const zw = zwRows;
  zwRows = pr => {
    const rows = zw(pr); if (!pr || !gcStage(pr)) return rows; const g = gcOf(pr), at = rows.findIndex(r => r.name === 'Raid Marks') + 1;
    rows.splice(at, 0, ...['a', 'g', 'l', 's'].map(k => ({ name: GC_TY[k].sh, amt: g.sh[k].toLocaleString(), col: GC_TY[k].hi, icon: (x, y) => gcGem(ctx, k, x - 5, y - 5, 1.25), sub: GC_TY[k].from, where: 'Spent in the Great Constellation (the bag, STARS)' })));
    return rows;
  };
}
// ---------------------------------------------------------------- lighting and taking back
function gcLight(game, m) {
  const pr = game.profile, g = gcOf(pr), L = gcAfford(pr, m.plan || []); if (!L.length) return false;
  const K = gcCostAll(L); for (const k of ['a', 'g', 'l', 's']) g.sh[k] -= K[k]; pr.gold = (pr.gold || 0) - K.gold;
  const now = performance.now(); L.forEach((n, i) => { gcSet(g, n); m.fx.push({ n, at: now + Math.min(i * 70, 900) }); });
  const big = L.filter(n => n >= GC_T0 || n % 7 === 6);
  if (typeof SFX !== 'undefined') big.length ? SFX.unlock() : SFX.notice();
  for (const n of big) { const P = n >= GC_T0 ? GC_TIP[n - GC_T0] : GC_C[Math.floor(n / 7)]; game.toast(`${P.name}: ${P.d}`, GC.col); }
  game.save(); if (game.net) game.net.profDirty = true; gcLook(game, m, m.sel && m.sel.auto ? null : m.sel); return true;
}
function gcTakeBack(game, m) {
  const pr = game.profile, g = gcOf(pr), L = []; for (let n = 0; n < GC_N; n++) if (gcLit(g, n)) L.push(n); if (!L.length) { game.toast('No star is lit yet', '#c9c1a8'); return; }
  const K = gcCostAll(L);
  zAsk({ title: 'TAKE BACK ALL STARS?', name: `${L.length} stars go dark`, lines: ['Every shard and Dream star comes back.', `The ${K.gold.toLocaleString('en-US')} gold does not.`], yes: 'TAKE BACK', no: 'KEEP', col: GC.col,
    onYes: () => { for (const k of ['a', 'g', 'l', 's']) g.sh[k] += K[k]; g.c = g.c.map(() => 0); g.t = 0; game.save(); if (game.net) game.net.profDirty = true; gcLook(game, m, m.sel && m.sel.auto ? null : m.sel); } });
}
// ---------------------------------------------------------------- the screen
const GC_V = { x0: 158, x1: 476, y0: 27, y1: 337, zs: [1, 1.5, 2.2, 2.75], big: 2.1 };
function gcMenu() { const pr = window.GAME && GAME.profile; GC.zmin = pr && lvCapN(pr) ? 0.83 : 1; GC_V.zs[0] = GC.zmin; return { type: 'gc', z: GC.zmin, cx: 318, cy: 184, sel: null, plan: [], fx: [], t0: performance.now() }; }
// choose something: the plan, its cost and what the hero's numbers would be are worked out once
function gcLook(game, m, S) {
  const pr = game.profile, g = gcOf(pr); m.sel = S; m.plan = gcPlan(pr, S); m.can = gcAfford(pr, m.plan); m.cost = gcCostAll(m.plan);
  const L = m.can.length ? m.can : m.plan, h = { c: g.c.slice(), t: g.t }; L.forEach(n => gcSet(h, n));
  const st = p => { const s = profileStats(p); return [s.atk, s.def, s.hp]; };
  m.s0 = st(Object.assign({}, pr)); m.s1 = L.length ? st(Object.assign({}, pr, { gc: Object.assign({}, g, h) })) : m.s0; m.lit = gcCount(g); m.dirty = true;
}
function gcClamp(m) { const k = m.z, w = (GC.zmin < 1 ? 180 : 130) * k, h = (GC.zmin < 1 ? 165 : 135) * k; m.cx = clamp(m.cx, 318 - w, 318 + w); m.cy = clamp(m.cy, 184 - h, 184 + h); m.dirty = true; }
function gcZoom(m, z, x = 318, y = 184) { z = clamp(z, GC.zmin, 2.75); if (z === m.z) return; m.cx = x + (m.cx - x) * z / m.z; m.cy = y + (m.cy - y) * z / m.z; m.z = z; if (z <= GC.zmin + 0.02) { m.cx = 318; m.cy = 184; } gcClamp(m); }
function gcStep(m, d) {   // (− and +: round the chosen star when there is one)
  const Z = GC_V.zs, i = Z.findIndex(v => v >= m.z - 0.01), z = Z[clamp((i < 0 ? Z.length - 1 : i) + d, 0, Z.length - 1)], P = gcSelXY(m.sel);
  if (P && d > 0) { const px = m.cx + P[0] * m.z, py = m.cy + P[1] * m.z; m.cx += 318 - px; m.cy += 178 - py; gcZoom(m, z, 318, 178); } else gcZoom(m, z);
}
const gcSelXY = S => (!S || S.auto ? null : S.t != null ? [GC_TIP[S.t].x, GC_TIP[S.t].y] : S.i != null ? gcPos(S.c, S.i) : [GC_C[S.c].x, GC_C[S.c].y]);
// what lies under a tap: seen from far away a whole circle, close by the star itself
function gcPick(m, x, y) {
  const wx = (x - m.cx) / m.z, wy = (y - m.cy) / m.z; let best = null, bd = 1e9;
  GC_TIP.forEach((T, t) => { const d = Math.hypot(T.x - wx, T.y - wy); if (d < 13 && d < bd) { bd = d; best = { t }; } });
  GC_C.forEach((C, c) => {
    if (!gcSeen(GAME.profile, c)) return;
    const d = Math.hypot(C.x - wx, C.y - wy); if (d > 24) return;
    let i = -1, e = 1e9; for (let k = 0; k < 6; k++) { const P = gcPos(c, k), q = Math.hypot(P[0] - wx, P[1] - wy); if (q < e) { e = q; i = k; } }
    const near = TOUCH.on ? (m.z < 1.4 ? 0 : 7) : m.z < 1.4 ? 4 : 6.5, star = e < near && e < d;
    if ((star ? e : d) < bd) { bd = star ? e : d; best = star ? { c, i } : { c }; }
  });
  return best;
}
const GC_B = { x: [612, 4, 22, 17], auto: [8, 341, 76, 16], back: [88, 341, 62, 16], how: [154, 341, 92, 16], minus: [580, 341, 25, 16], plus: [608, 341, 25, 16], go: [493, 216, 126, 20] };
const gcHit = k => clicked(...GC_B[k]);
function updateGC(game, m) {
  GC_B.x = TOUCH.on ? [604, 1, 35, 23] : [612, 4, 22, 17];
  if (!m.s0) { gcHello(game); gcLook(game, m, { c: 0 }); }
  if (m.how) { updateGCHow(game, m); return; }
  const k = navInput(), act = v => { if (v && gcLook) gcLook(game, m, v); };
  if (k.back || gcHit('x')) { m.press = null; gcClose(game, m); return; }
  if (m.bag && hit('Tab', 'BracketRight', 'PageDown')) { gcClose(game, m, 1); return; }
  if (m.bag && hit('BracketLeft', 'PageUp')) { gcClose(game, m, -1); return; }
  if (gcHit('how') || hit('KeyH')) { m.press = null; m.how = gcShort(game, m) || 'a'; return; }
  { const t = ['a', 'g', 'l', 's'].find((t, i) => clicked(480, 259 + i * 16.5, 152, 16.5)); if (t) { m.press = null; m.how = t; return; } }
  if (gcHit('go') || k.ok) { if (m.plan.length && !m.can.length && gcShort(game, m)) { m.how = gcShort(game, m); return; } if (m.plan.length) { if (!gcLight(game, m)) game.toast('Not enough yet: the right side shows what is missing', '#ffb88a'); } return; }
  if (gcHit('auto') || hit('KeyQ')) { act({ auto: true }); if (!m.plan.length) { game.toast(gcStage(game.profile) ? 'Nothing you can pay for yet' : `Opens at level ${MAX_LV}`, '#c9c1a8'); act({ c: 0 }); } return; }
  if (gcHit('back') || hit('KeyT')) { gcTakeBack(game, m); return; }
  if (gcHit('minus') || hit('Minus', 'NumpadSubtract')) { gcStep(m, -1); return; }
  if (gcHit('plus') || hit('Equal', 'NumpadAdd')) { gcStep(m, 1); return; }
  const V = GC_V, inside = mouse.x > V.x0 && mouse.x < V.x1 && mouse.y > V.y0 && mouse.y < V.y1;
  // two fingers (the listeners below): zoom round the point between them
  if (GC.pinch) { const P = GC.pinch; m.press = null; if (P.d0 > 0 && P.d > 0) { gcZoom(m, m.z * P.d / P.d0, P.x, P.y); P.d0 = P.d; } m.held = true; mouse.wheel = 0; return; }
  if (mouse.wheel) { if (!m.press && inside && !mouse.down) gcZoom(m, m.z * (mouse.wheel > 0 ? 0.87 : 1.15), mouse.x, mouse.y); mouse.wheel = 0; }
  // a drag moves the sky, a tap chooses (when the finger or button lifts, so a drag never chooses)
  if (mouse.down) {
    if (!m.held && inside) m.press = { x: mouse.x, y: mouse.y, lx: mouse.x, ly: mouse.y, go: false };
    m.held = true; const P = m.press;
    if (P) { if (!P.go && Math.hypot(mouse.x - P.x, mouse.y - P.y) > 5) P.go = true; if (P.go) { m.cx += mouse.x - P.lx; m.cy += mouse.y - P.ly; gcClamp(m); } P.lx = mouse.x; P.ly = mouse.y; }
  } else {
    const P = m.press; m.press = null;
    if (P ? !P.go : mouse.click && inside && !m.held) { const S = gcPick(m, P ? P.x : mouse.x, P ? P.y : mouse.y); if (S) act(S); }
    m.held = false;
  }
  // the arrows walk from circle to circle
  const dx = (k.r ? 1 : 0) - (k.l ? 1 : 0), dy = (k.d ? 1 : 0) - (k.u ? 1 : 0);
  if (dx || dy) {
    const A = gcSelXY(m.sel && m.sel.i != null ? { c: m.sel.c } : m.sel) || [0, 0]; let best = null, bd = 1e9;
    const at = (S, x, y) => { const u = (x - A[0]) * dx + (y - A[1]) * dy, v = Math.abs((x - A[0]) * dy) + Math.abs((y - A[1]) * dx); if (u > 4 && v < u * 1.9) { const d = u + v * 1.2; if (d < bd) { bd = d; best = S; } } };
    GC_C.forEach((C, c) => { if (gcSeen(game.profile, c)) at({ c }, C.x, C.y); }); GC_TIP.forEach((T, t) => at({ t }, T.x, T.y));
    if (best) { act(best); const P = gcSelXY(best), x = m.cx + P[0] * m.z, y = m.cy + P[1] * m.z; if (x < 200 || x > 436 || y < 66 || y > 300) { m.cx += 318 - x; m.cy += 184 - y; gcClamp(m); } }
  }
}
// ---- HOW TO GET SHARDS (2026-12-25, the user: "player can click how to obtain and it explains"): a window over the page, one tab for each
// kind, every way with what it pays and how far you are today. Opened by its button, a line of the purse, H, or the button of a
// star you can't pay for yet (at the kind that is missing).
const gcShort = (game, m) => { const g = gcOf(game.profile); return ['s', 'a', 'g', 'l'].find(k => (m.cost[k] || 0) > g.sh[k]) || null; };
const GC_HOW = { x: 104, y: 34, w: 432, h: 292, tab: i => [116 + i * 103, 60, 99, 18], close: [270, 302, 100, 17] };
function gcWays(pr, k) {
  const D = gcDay(pr), g = gcOf(pr), n = o => Object.keys(o || {}).length, any = ['No limit', '#8ad8ff'], prog = (a, b, w) => [`${a} of ${b} ${w}`, a >= b ? '#8df09a' : '#ffe08a'], once = (done, w) => done ? [`Done ${w}`, '#8df09a'] : [`Not yet ${w}`, '#ffe08a'];
  if (k === 'a') return [
    ['Black hole bosses', 'In the Wilds. Holes open twice as often at night', '8–12', any],
    ['Rifts', '1 in 5 treasure chests in the Wilds. Survive 30 seconds', '8–12', any],
    ['Cave chests', 'Caves hide in the cliffs: walk along the foot of them', '4–6', ['Daily, each cave', '#ffe08a']],
    ['Cave mimics and monster caves', 'Beat the mimic, or open the chest at the end', '6–12', ['Daily, each cave', '#ffe08a']],
    ['Secret vaults', 'Hidden rooms deep in some monster caves', '10', ['Daily, each vault', '#ffe08a']]];
  const R = RAIDS.filter(q => !q.secret);   // (the secret ones pay too, but aren't given away here)
  if (k === 'g') return [
    ['Raids', 'At the Raid Herald. The same raid again that day: 8–11', '24–30', prog(R.filter(q => (D.raid || {})[q.id]).length, R.length, 'today')],
    ['Online Raid Arena', 'The first win of the day pays most, then 10 each', '30', once(D.or, 'today')],
    ['Abyss Tower', 'Each floor pays once a day. A boss floor pays 6', '2', [`${n(D.fl)} ${n(D.fl) === 1 ? 'floor' : 'floors'} today`, '#ffe08a']]];
  if (k === 'l') return [
    ['Fishing', 'Every fish you catch. Rarer fish give more', '1 or more', any],
    ['Harvesting', 'By hand 1 crop in 5, by your farm skills 1 in 20', '1', prog(D.h || 0, GC.harvDay, 'today')],
    ['Godly Fisher', 'Farm skill: every time it fishes for you', '2', any]];
  const W = typeof wrState === 'function' ? wrState(pr) : null, tw = g.tw && g.tw.wk === weekNo() ? n(g.tw.f) : 0;
  return [
    ['OmegaKingX', 'He comes for you once a day, and in ranked fights', '2', prog(Math.min(D.omg || 0, GC.omgDay), GC.omgDay, 'today')],
    ['Weekly raid challenge', 'At the Raid Herald. The first win of the week', '3', once(W && (W.cleared || 0) > 0, 'this week')],
    ['Tower boss floors', `From floor ${GC.towerFrom} up, each once a week`, '1', [`${tw} this week`, '#ffe08a']],
    ['Online Raid Arena', 'The first win of the day', '1', once(D.or, 'today')]];
}
function updateGCHow(game, m) {
  const k = navInput(), T = ['a', 'g', 'l', 's'], i = T.indexOf(m.how), H = GC_HOW; mouse.wheel = 0; m.press = null; m.held = !!mouse.down;
  const out = mouse.click && !(mouse.x > H.x && mouse.x < H.x + H.w && mouse.y > H.y && mouse.y < H.y + H.h);
  if (k.back || k.ok || out || hit('KeyH') || clicked(...H.close)) { m.how = null; mouse.click = false; return; }
  T.forEach((t, j) => { if (clicked(...H.tab(j))) m.how = t; });
  if (k.r || hit('Tab')) m.how = T[(i + 1) % 4]; else if (k.l) m.how = T[(i + 3) % 4];
}
function drawGCHow(game, m) {
  const H = GC_HOW, pr = game.profile, T = GC_TY[m.how], g = gcOf(pr), L = gcWays(pr, m.how), S = gcSum(pr), rh = Math.min(48, Math.floor(190 / L.length)), bh = rh - 3, y0 = Math.floor(bh / 2) - 6;
  ctx.fillStyle = 'rgba(4,4,16,0.72)'; ctx.fillRect(0, 26, 640, 311); zWindow(H.x, H.y, H.w, H.h, { fill: '#12143a' }); ctx.imageSmoothingEnabled = false;
  goldText('HOW TO GET SHARDS', 320, H.y + 14, 11, { spacing: 1 });
  ['a', 'g', 'l', 's'].forEach((t, i) => { const [x, y, w, h] = H.tab(i), on = t === m.how, Q = GC_TY[t]; ctx.fillStyle = on ? gcMix(Q.lo, Q.c, 0.25) : hovered(x, y, w, h) ? '#2a2c5c' : '#1a1c44'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = on ? Q.hi : '#5c68a8'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); gcGem(ctx, t, x + 6, y + 5, 1); gcFit(Q.sh, x + 18 + (w - 22) / 2, y + h / 2 + 0.5, w - 24, on ? '#ffffff' : '#d8dcf8', 8, 'center'); });
  L.forEach(([name, how, pay, st], i) => {
    const x = H.x + 12, y = 84 + i * rh, w = H.w - 24; ctx.fillStyle = 'rgba(6,7,30,0.75)'; ctx.fillRect(x, y, w, bh); ctx.fillStyle = T.c; ctx.fillRect(x, y, 2, bh);
    gcFit(name, x + 10, y + y0, 250, '#ffffff', 9); gcFit(how, x + 10, y + y0 + 13, 296, '#f4e6c8', 8);
    const pw = Math.min(60, textW(pay, 10)); gcFit(pay, x + w - 8, y + y0, 60, T.hi, 10, 'right'); gcGem(ctx, m.how, Math.round(x + w - 21 - pw), y + y0 - 4, 1); gcFit(st[0], x + w - 8, y + y0 + 13, 94, st[1], 8, 'right');
  });
  const y = 84 + L.length * rh + 9; if (y < 296) gcFit(S && S.on.luck && m.how !== 's' ? `You have ${g.sh[m.how].toLocaleString('en-US')} · Traveller's Luck adds 25% more` : `You have ${g.sh[m.how].toLocaleString('en-US')}`, 320, y, 380, '#ffe08a', 8, 'center');
  gcBtn(H.close, 'CLOSE', true);
}
// two fingers on the picture
{
  const F = new Map(), on = () => !!(window.GAME && GAME.menu && GAME.menu.type === 'gc'), upd = () => {
    if (F.size < 2 || !on()) { if (GC.pinch) GC.pinch = null; return; } const [a, b] = [...F.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
    if (!GC.pinch) GC.pinch = { d0: d, d }; Object.assign(GC.pinch, { d, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  };
  cv.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { if (!on()) F.clear(); F.set(e.pointerId, tGameXY(e)); upd(); } }, true);
  cv.addEventListener('pointermove', e => { if (F.has(e.pointerId)) { F.set(e.pointerId, tGameXY(e)); upd(); } }, true);
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (F.delete(e.pointerId)) upd(); }, true);
}
// (a phone's own buttons lie over the picture: this page has its own, so they step aside while it is up)
{
  const css = document.createElement('style'); css.textContent = '#tc.gc > * { display: none !important; }'; document.head.appendChild(css);
  const ef = endFrameInput; endFrameInput = (...a) => { const t = document.getElementById('tc'), on = !!(window.GAME && GAME.menu && GAME.menu.type === 'gc'); if (t && t.classList.contains('gc') !== on) t.classList.toggle('gc', on); return ef(...a); };
}
// ---- pixels
const GC_SK = 'assets/icons_SkillIcon.png', GC_BASE = '#0d1030', GC_INK = '#ffe9a8', GC_FR = '#c9a85a';
const gcHex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const gcMix = (a, b, t) => { const A = gcHex(a), B = gcHex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
function gcDisc(g, x, y, r, col) { g.fillStyle = col; const R = r + 0.35; for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(Math.max(0, R * R - j * j))); g.fillRect(x - w, y + j, w * 2 + 1, 1); } }
function gcDia(g, x, y, r, col) { g.fillStyle = col; for (let j = -r; j <= r; j++) { const w = r - Math.abs(j); g.fillRect(x - w, y + j, w * 2 + 1, 1); } }
function gcIcon(g, i, x, y, k, dark) { const s = Math.round(12 * k); x = Math.round(x - s / 2); y = Math.round(y - s / 2); g.drawImage(img(GC_SK), i * 13, 0, 12, 12, x, y, s, s); if (dark) { g.fillStyle = dark; g.fillRect(x, y, s, s); } }
function gcLine(g, x0, y0, x1, y1, col, w) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); g.fillStyle = col; const n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0)), o = Math.floor(w / 2);
  if (Math.max(x0, x1) < -4 || Math.min(x0, x1) > 644 || Math.max(y0, y1) < -4 || Math.min(y0, y1) > 364) return;
  for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n) - o, Math.round(y0 + (y1 - y0) * i / n) - o, w, w);
}
function gcGem(g, t, x, y, k) { const T = GC_TY[t], M = { o: '#0a0614', h: T.hi, c: T.c, L: T.lo }; ['...oo...', '..ohco..', '.ohhcco.', 'ohhcccLo', 'ohcccLLo', '.occcLo.', '..ocLo..', '...oo...'].forEach((row, j) => [...row].forEach((ch, i) => { if (M[ch]) { g.fillStyle = M[ch]; g.fillRect(x + i * k, y + j * k, k, k); } })); }
function gcLock(g, x, y, k) { ['.ooo.', 'o...o', 'ooooo', 'ohhho', 'ohhho', 'ooooo'].forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') { g.fillStyle = ch === 'o' ? '#1a1206' : '#ffd860'; g.fillRect(x + i * k, y + j * k, k, k); } })); g.fillStyle = '#d8c8a0'; g.fillRect(x + k, y, 3 * k, k); g.fillRect(x, y + k, k, k); g.fillRect(x + 4 * k, y + k, k, k); }
// small pictures made once: key -> canvas (its middle is the star's middle)
const GC_SP = new Map();
function gcSprite(key, R, make) { let c = GC_SP.get(key); if (!c) { c = document.createElement('canvas'); c.width = c.height = R * 2 + 1; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; make(g, R); GC_SP.set(key, c); } return c; }
const gcPut = (g, c, x, y) => { const R = (c.width - 1) / 2; x = Math.round(x); y = Math.round(y); if (x > -R && x < 640 + R && y > -R && y < 360 + R) g.drawImage(c, x - R, y - R); };
const gcGlow = (g, x, y, r, col) => { for (const [q, a] of [[1, 0.1], [0.8, 0.13], [0.6, 0.2]]) gcDisc(g, x, y, Math.round(r * q), hexA(col, a)); };
// the small stars are gold-rimmed medals (2026-12-25, the user picked look 3 of _mockups/constellation/stars_options.jpg, with a plain
// shield): coloured glass and the sign of what it gives; dimmed while not lit, blue steel while its circle isn't open yet
const GC_SIGN = {
  a: ['.......##', '......###', '.....###.', '#...###..', '##.###...', '.####....', '..##.....', '.#.##....', '#...#....'],
  g: ['.........', '#########', '#########', '#########', '#########', '#########', '.#######.', '..#####..', '....#....'],
  l: ['.##...##.', '####.####', '#########', '#########', '#########', '.#######.', '..#####..', '...###...', '....#....'] };
function gcStarPic(ty, on, open, big, road) {
  return gcSprite(`s${ty}${+on}${+open}${+big}${+road}`, big ? 24 : 10, (g, c) => {
    const T = GC_TY[ty], r = big ? 10 : 4, q = v => gcMix(v, '#080a20', on ? 0 : open ? 0.4 : 0.64), G = on ? ['#fff6c8', '#ffc83c', '#8a5414'] : open ? ['#d8c088', '#94743a', '#4a3618'] : ['#7480bc', '#48528c', '#262c58'];
    if (on) gcGlow(g, c, c, big ? 21 : 8, T.c); if (road) gcDisc(g, c, c, r + (big ? 4 : 2), '#ffffff');
    gcDisc(g, c, c, r + 1, '#05061a'); gcDisc(g, c, c, r, G[2]); g.save(); g.beginPath(); g.rect(0, 0, c * 2 + 1, c + (big ? 2 : 1)); g.clip(); gcDisc(g, c, c, r, G[0]); g.restore();
    if (big) gcDisc(g, c, c, r - 1, G[1]); gcDisc(g, c, c, r - (big ? 2 : 1), q(T.lo));
    const sign = (dy, col) => GC_SIGN[ty].forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') { g.fillStyle = col(j); g.fillRect(c - 4 + i, c - 4 + j + dy, 1, 1); } }));
    if (big) { gcDisc(g, c, c - 1, r - 4, q(gcMix(T.lo, T.c, 0.55))); sign(1, () => q('#05061a')); sign(0, j => q(j < 4 ? '#ffffff' : T.hi)); }
    else { g.fillStyle = q(T.c); g.fillRect(c - 1, c, 3, 1); g.fillRect(c, c - 1, 1, 3); g.fillStyle = on ? '#ffffff' : q(T.hi); g.fillRect(c, c, 1, 1); }
  });
}
function gcMidPic(C, on, open, ready, big, road) {
  return gcSprite(`m${C.id}${+on}${+open}${+ready}${+big}${+road}`, big ? 42 : 18, (g, c) => {
    const r = big ? 20 : 8; if (on) gcGlow(g, c, c, big ? 40 : 17, '#ffc83c'); if (road) gcDisc(g, c, c, r + (big ? 3 : 2), '#ffffff');
    gcDisc(g, c, c, r + 1, '#05061a'); gcDisc(g, c, c, r, on ? GC_INK : ready ? '#ffffff' : open ? '#c9a85a' : '#5c68a8'); gcDisc(g, c, c, r - (big ? 2 : 1), on ? '#8a4a10' : '#0a0c28');
    gcIcon(g, C.ic, c + (big ? 0 : 0.5), c + (big ? 0 : 0.5), big ? 2 : 1, on ? null : hexA(GC_BASE, open ? 0.35 : 0.62)); if (!open) gcLock(g, c + (big ? 11 : 3), c + (big ? 9 : 2), big ? 2 : 1);
  });
}
function gcTipPic(T, on, open, big, road) {
  return gcSprite(`t${T.id}${+on}${+open}${+big}${+road}`, big ? 42 : 20, (g, c) => {
    const r = big ? 24 : 11; if (on) gcGlow(g, c, c, big ? 40 : 18, '#ffc83c'); if (road) gcDia(g, c, c, r + 3, '#ffffff');
    gcDia(g, c, c, r + 1, '#05061a'); gcDia(g, c, c, r, on ? GC_INK : open ? '#c9a85a' : '#6a76b8'); gcDia(g, c, c, r - (big ? 2 : 1), on ? '#8a4a10' : '#0a0c28');
    gcIcon(g, T.ic, c, c, big ? 1.5 : 0.75, on ? null : hexA(GC_BASE, open ? 0.2 : 0.45));
  });
}
// the night sky, painted once a little bigger than the screen; it slides slowly behind the stars
function gcSky() {
  return gcSprite('sky', 0, () => {}) && (GC.sky || (GC.sky = (() => {
    const W = 760, H = 460, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), id = g.createImageData(W, H), d = id.data, rnd = seededRng(77), t = Array.from({ length: 4096 }, () => rnd());
    const v = (x, y) => t[((y & 63) << 6) | (x & 63)], s = q => q * q * (3 - 2 * q), N = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), fx = s(x - X), fy = s(y - Y); return (v(X, Y) * (1 - fx) + v(X + 1, Y) * fx) * (1 - fy) + (v(X, Y + 1) * (1 - fx) + v(X + 1, Y + 1) * fx) * fy; };
    const pal = ['#080a22', '#0d1030', '#151640', '#231c56', '#38246c', '#4e2e7c'].map(gcHex), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const e = Math.pow(N(x / 60 + 9, y / 40 + 9) * 0.6 + N(x / 24 + 30, y / 18 + 5) * 0.28 + N(x / 9, y / 9) * 0.12, 1.5) * 1.5 - 0.05, q = Math.max(0, Math.min(pal.length - 1.001, e * (pal.length - 1))), i = Math.floor(q), p = pal[q - i > (B[(y & 3) * 4 + (x & 3)] + 0.5) / 16 ? i + 1 : i], o = (y * W + x) * 4;
      d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = 255;
    }
    g.putImageData(id, 0, 0); const r = seededRng(5);
    for (let i = 0; i < 620; i++) { const x = Math.floor(r() * W), y = Math.floor(r() * H), b = r(); g.fillStyle = b < 0.6 ? '#4c58a0' : b < 0.92 ? '#96a4e0' : '#ffffff'; g.fillRect(x, y, 1, 1); if (b > 0.985) { g.fillStyle = '#8a98e0'; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); g.fillStyle = '#ffffff'; g.fillRect(x, y, 1, 1); } }
    return c;
  })()));
}
// the sky and the stars on a 640 x 360 picture, painted again only when something changed
function gcPaint(game, m) {
  const im = img(GC_SK), ok = im && (im.complete !== false) && (im.naturalWidth || im.width); if (!ok) { GC_SP.clear(); }
  if (!GC.low) { GC.low = document.createElement('canvas'); GC.low.width = 640; GC.low.height = 360; }
  if (!m.dirty && m.inked) return GC.low; m.dirty = false; m.inked = !!ok;
  const g = GC.low.getContext('2d'), pr = game.profile, T = gcOf(pr), st = gcOpen(pr), seen = c => gcSeen(pr, c), z = m.z, big = z >= GC_V.big, X = v => m.cx + v * z, Y = v => m.cy + v * z, W = z >= 1.9 ? 3 : 1, plan = new Set(m.plan), sky = gcSky();
  g.imageSmoothingEnabled = false; g.drawImage(sky, Math.round(clamp(-60 + (m.cx - 318) * 0.12, -120, 0)), Math.round(clamp(-50 + (m.cy - 184) * 0.12, -100, 0)));
  const lit = n => gcLit(T, n), open = n => st.has(gcNeedStage(n)), ln = (a, b, p, q) => {
    const on = lit(a) && lit(b), way = !on && (plan.has(a) || plan.has(b)) && (plan.has(a) || lit(a)) && (plan.has(b) || lit(b)), A = [X(p[0]), Y(p[1]), X(q[0]), Y(q[1])];
    if (way) { gcLine(g, ...A, '#ffffff', W + 1); return; } if (on) gcLine(g, ...A, '#c07a20', W + 2); gcLine(g, ...A, on ? GC_INK : open(a) && open(b) ? '#8a96dc' : '#46508e', W);
  };
  GC_TIP.forEach((P, t) => ln(P.c * 7 + P.i, GC_T0 + t, gcPos(P.c, P.i), [P.x, P.y]));
  GC_E.forEach(([a, i, b, j]) => seen(a) && seen(b) && ln(a * 7 + i, b * 7 + j, gcPos(a, i), gcPos(b, j)));
  GC_C.forEach((C, c) => { if (seen(c)) for (let i = 0; i < 6; i++) ln(c * 7 + i, c * 7 + (i + 1) % 6, gcPos(c, i), gcPos(c, (i + 1) % 6)); });
  GC_TIP.forEach((P, t) => { const n = GC_T0 + t; gcPut(g, gcTipPic(P, lit(n), open(n), big, plan.has(n)), X(P.x), Y(P.y)); });
  GC_C.forEach((C, c) => {
    if (!seen(c)) return;
    const n = c * 7 + 6, op = open(n); gcPut(g, gcMidPic(C, lit(n), op, op && !lit(n) && (T.c[c] & 63) === 63, big, plan.has(n)), X(C.x), Y(C.y));
    for (let i = 0; i < 6; i++) { const p = gcPos(c, i); gcPut(g, gcStarPic(C.ty, lit(c * 7 + i), op, big, plan.has(c * 7 + i)), X(p[0]), Y(p[1])); }
  });
  const S = gcSelXY(m.sel);
  if (S) { const x = Math.round(X(S[0])), y = Math.round(Y(S[1])), q = m.sel.i != null ? (big ? 17 : 8) : m.sel.t != null ? (big ? 30 : 15) : Math.round(GC.RR * z + (big ? 18 : 9)), l = big ? 9 : 5, w = big ? 2 : 1; g.fillStyle = '#ffffff'; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const px = x + a * q, py = y + b * q; g.fillRect(a < 0 ? px : px - l + w, py, l, w); g.fillRect(px, b < 0 ? py : py - l + w, w, l); } }
  return GC.low;
}
function gcBtn(B, label, main, off) {
  const [x, y, w, h] = B, hov = !off && hovered(x, y, w, h); ctx.fillStyle = off ? '#241a18' : main ? (hov ? '#8a5418' : '#6e4212') : hov ? '#4a3420' : '#2a1c14'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = off ? '#5a4c40' : hov ? '#fff0b0' : main ? '#ffd860' : GC_FR; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  let s = main && h > 17 ? 9 : 8; while (s > 7 && textW(label, s) > w - 6) s -= 0.5; text(label, x + w / 2, y + h / 2 + 0.3, off ? '#a89880' : main ? '#fff3b0' : '#f4e6c8', s);
}
const gcN = v => (Math.abs(v) < 100 && v % 1 ? (Math.round(v * 10) / 10).toString() : Math.round(v).toLocaleString('en-US'));
// a line of words that always fits: smaller first, never under 7
const gcFit = (s, x, y, w, col, size, al = 'left') => { while (size > 7 && textW(s, size) > w) size -= 0.5; text(s, x, y, col, size, al); };
function drawGC(game, m, now) {
  if (!m.s0) return;
  const pr = game.profile, g = gcOf(pr), st = gcStage(pr);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(gcPaint(game, m), 0, 0);
  // a star just lit: a soft bloom that fades
  if (m.fx.length) {
    m.fx = m.fx.filter(F => now - F.at < 700);
    for (const F of m.fx) { const k = (now - F.at) / 700; if (k < 0) continue; const n = F.n, C = GC_C[Math.floor(n / 7)], P = n >= GC_T0 ? [GC_TIP[n - GC_T0].x, GC_TIP[n - GC_T0].y] : n % 7 === 6 ? [C.x, C.y] : gcPos(Math.floor(n / 7), n % 7), big = n >= GC_T0 || n % 7 === 6, r = Math.round((big ? 14 : 6) * Math.min(1.8, m.z) * (0.6 + k * 0.7)); ctx.globalAlpha = (1 - k) * 0.55; gcDisc(ctx, Math.round(m.cx + P[0] * m.z), Math.round(m.cy + P[1] * m.z), r, '#fff6d0'); }
    ctx.globalAlpha = 1;
  }
  const bar = (y, h) => { ctx.fillStyle = 'rgba(16,9,7,0.94)'; ctx.fillRect(0, y, 640, h); ctx.fillStyle = GC_FR; ctx.fillRect(0, y ? y - 1 : h, 640, 1); }, box = (x, y, w, h) => { ctx.fillStyle = 'rgba(16,10,22,0.94)'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = GC_FR; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); };
  bar(0, 25); bar(338, 22);
  goldText('THE GREAT CONSTELLATION', 320, 13, 13, { spacing: 1 }); text(`${m.lit} of ${gcTotal(pr)} stars`, GC_B.x[0] - 8, 13, '#f4e6c8', 8, 'right'); gcBtn(GC_B.x, '✕');
  // the hero, and what the chosen stars would change
  box(8, 34, 146, 104); const face = game.world && game.world.player && typeof oneFace === 'function' ? oneFace(game.world.player) : null; ctx.fillStyle = '#4a2030'; ctx.fillRect(14, 40, 38, 36); ctx.imageSmoothingEnabled = false; if (face) ctx.drawImage(face, 15, 41, 36, 34); ctx.strokeStyle = GC_INK; ctx.strokeRect(14.5, 40.5, 37, 35);
  gcFit((pr.look && pr.look.name) || CLASSES[pr.cls].name, 58, 47, 92, '#ffffff', 9); text(`Lv ${pr.lv || 1}`, 58, 59, '#ffe08a', 8, 'left'); for (let i = 0; i < 4; i++) text('✦', 62 + i * 11, 70.5, i <= st && st ? '#8ad8ff' : '#5a5474', 9);
  ['a', 'g', 'l'].forEach((t, i) => {
    const y = 87 + i * 15, T = GC_TY[t], a = gcN(m.s0[i]), b = gcN(m.s1[i]), up = m.s1[i] > m.s0[i]; ctx.fillStyle = hexA(T.c, 0.28); ctx.fillRect(12, y, 138, 13); ctx.fillStyle = T.hi; GC_GL[t].forEach((row, j) => [...row].forEach((ch, q) => { if (ch === '#') ctx.fillRect(16 + q, y + 3 + j, 1, 1); }));
    text(T.N, 27, y + 7, '#ffffff', 8, 'left'); if (!up) { text(a, 146, y + 7, '#f4e6c8', 8, 'right'); return; } const w = textW(b, 8); text(b, 146, y + 7, '#8df09a', 8, 'right'); text('›', 142 - w, y + 6.6, '#ffffff', 8, 'right'); text(a, 135 - w, y + 7, '#f4e6c8', 8, 'right');
  });
  // the steps in which it opens
  { const O = gcOpen(pr), nm = ['', 'Inner sky', 'Outer ring', 'Far stars', 'New stars 1', 'New stars 2', 'New stars 3']; box(8, 200, 146, 129); [1, 2, 3, 4, 5, 6].forEach(s => { const y = 210 + (s - 1) * 18, on = O.has(s), c = on ? '#8ad8ff' : '#d8c8a8'; gcFit(nm[s], 14, y, 100, c, 8); gcFit(on ? 'open' : GC_WHEN[s], 148, y, 80, c, 8, 'right'); }); gcFit(O.size < 6 ? 'More open as you grow' : 'The whole sky is open', 81, 321, 138, '#ffe08a', 8, 'center'); }
  gcPanel(game, m, gcOpen(pr), g);
  // the purse
  box(480, 255, 152, 74); ['a', 'g', 'l', 's'].forEach((t, i) => { const y = 261 + i * 16.5; gcGem(ctx, t, 487, y, 1.4); text(GC_TY[t].sh, 504, y + 6, '#f4e6c8', 8, 'left'); text(g.sh[t].toLocaleString('en-US'), 626, y + 6, '#ffffff', 8.5, 'right'); });
  gcBtn(GC_B.auto, 'AUTO LIGHT', true); gcBtn(GC_B.back, 'Take back'); gcBtn(GC_B.how, 'How to get shards'); gcBtn(GC_B.minus, '−'); gcBtn(GC_B.plus, '+');
  gcFit(TOUCH.on ? 'Tap any star · drag to move · pinch to zoom' : 'Click any star, near or far · drag to move · wheel to zoom', 413, 349.5, 318, '#f4e6c8', 8, 'center');
  if (m.how) drawGCHow(game, m);
  ctx.restore();
}
// the right side: the chosen circle, star or road
function gcPanel(game, m, st, g) {
  const X = 480, Y = 34, W = 152, S = m.sel || { c: 0 }, L = m.plan, P = S.auto ? null : S.t != null ? GC_TIP[S.t] : GC_C[S.c], ty = S.t != null || S.auto ? 's' : P.ty, T = GC_TY[ty], top = S.t != null ? GC_T0 + S.t : S.auto ? -1 : S.c * 7 + (S.i != null ? S.i : 6), shut = !S.auto && !st.has(gcNeedStage(top)), lit = !S.auto && gcLit(g, top);
  zWindow(X, Y, W, 214, { fill: '#12143a' }); ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#05061a'; ctx.fillRect(X + 12, Y + 13, 26, 26); if (S.auto || S.i != null) gcGem(ctx, ty, X + 17, Y + 18, 2); else gcIcon(ctx, P.ic, X + 25, Y + 26, 2);
  const head = S.auto ? ['AUTO LIGHT', `${L.length} stars`] : S.i != null ? [L.length > 1 ? 'THE ROAD' : 'STAR', L.length > 1 ? `${L.length} stars` : `+1% ${T.n}`] : [S.t != null ? 'FAR STAR' : 'CIRCLE', P.name];
  text(head[0], X + 44, Y + 19, T.hi, 8, 'left'); gcFit(head[1], X + 44, Y + 32, 96, '#ffffff', 10);
  let y = Y + 51; const para = (s, col, gap = 3) => { for (const q of wrap(s, W - 26, 8)) { text(q, X + 13, y, col, 8, 'left'); y += 10.5; } y += gap; };
  const n3 = { a: 0, g: 0, l: 0 }; L.forEach(n => { if (n < GC_T0 && n % 7 !== 6) n3[GC_C[Math.floor(n / 7)].ty]++; }); const sum = ['a', 'g', 'l'].filter(k => n3[k]).map(k => `+${n3[k]}% ${GC_TY[k].n}`).join(', ');
  if (S.auto) { para('The best stars you can pay for now, the inner circles first.', '#f4e6c8'); if (sum) para(sum, '#8df09a'); }
  else if (S.i != null) { if (L.length > 1) para('Every star on the way is lit with it.', '#f4e6c8'); if (sum) para(sum, '#8df09a'); para(`Its circle's middle star: ${P.name}`, '#ffe08a'); }
  else { if (S.c != null) { para(`Each star: +1% ${T.n}`, T.hi); para(lit ? 'The middle star is lit:' : 'The middle, when all six are lit:', '#f4e6c8', 1); } para(P.d, '#ffe08a'); }
  const B = GC_B.go, cy = Y + 128;
  if (shut) { ctx.fillStyle = hexA(GC_FR, 0.5); ctx.fillRect(X + 12, cy - 6, W - 24, 1); y = cy + 6; para(`Opens at: ${GC_WHEN[gcNeedStage(top)]}`, '#8ad8ff'); gcBtn(B, 'NOT OPEN YET', true, true); return; }
  if (lit) { gcBtn(B, '✦ LIT ✦', true, true); return; }
  ctx.fillStyle = hexA(GC_FR, 0.5); ctx.fillRect(X + 12, cy - 6, W - 24, 1);
  const rows = ['a', 'g', 'l', 's'].filter(k => m.cost[k]), rh = rows.length > 3 ? 11 : 13; let ry = cy;
  const have = (v, need, yy) => text(`${gcN(v)} / ${gcN(need)}`, X + W - 13, yy, v >= need ? '#8df09a' : '#ff9a8a', 8, 'right');
  for (const k of rows) { gcGem(ctx, k, X + 13, ry, 1.1); text(GC_TY[k].sh.replace(' shards', ''), X + 26, ry + 4.6, '#f4e6c8', 8, 'left'); have(g.sh[k], m.cost[k], ry + 4.6); ry += rh; }
  { const gold = game.profile.gold || 0; text('Gold', X + 13, ry + 4.6, '#ffe08a', 8, 'left'); text(m.cost.gold.toLocaleString('en-US'), X + W - 13, ry + 4.6, gold >= m.cost.gold ? '#8df09a' : '#ff9a8a', 8, 'right'); }
  const c = m.can.length, all = c === L.length; if (!c && gcShort(game, m)) { gcBtn(B, 'HOW TO GET MORE', true); return; } gcBtn(B, !c ? 'NOT ENOUGH YET' : all ? (c === 1 ? 'LIGHT IT' : `LIGHT ${c} STARS`) : `LIGHT ${c} OF ${L.length}`, true, !c);
}
MAIN_MENU_UPDATE.gc = (g, m, d) => updateGC(g, m, d);
MAIN_MENU_DRAW.gc = (g, m, t) => drawGC(g, m, t);
// ---- where it is: the bag's STARS tab, in the place of TITLES, which is a row of the pause menu now, under JOURNAL (2026-12-25, the user:
// "Add titles from the bag to the setting tabs and place constellation there"). It waits for level 101 like ASCENSION, and stays
// after a Regression. Closing it goes back to the bag; Tab and [ ] turn to the bag's next or last tab.
{
  INV_TABS.splice(INV_TABS.findIndex(t => t.id === 'titles'), 1, { id: 'gc', label: '✦ STARS', col: GC.col }); INV_TABS.forEach((t, i) => { t.x = INV_TAB.x0 + i * (INV_TAB.w + INV_TAB.gap); });
  INV_TAB_LOCK.gc = 'ascension';
  // (endgaterows.js keeps the whole list and trims it)
  const L = ROW_FULL.pause; L.splice(L.findIndex(o => o.id === 'journal') + 1 || L.length - 1, 0, { id: 'titles', title: 'TITLES', sub: 'Every title you can earn. Wear one for its passives', col: '#e8be64' }); ROW_GATE.pause.titles = 'log';
  const up = updatePause;
  updatePause = (game, m, dt) => {
    if (!m.view) { const i = pauseRowIdx('titles'); if (i >= 0) { const B = PAUSE_BTN(i), k = navInput(); if ((m.cur === i && k.ok) || clicked(B.x, B.y, B.w, B.h)) { game.closeMenu(); game.openMenu(titlesMenu()); return; } } }
    return up(game, m, dt);
  };
}
function gcFromBag(game, bag, tab0) { bag.tab = tab0 === 'gc' ? 'deck' : tab0; const m = gcMenu(); m.bag = bag; mouse.click = false; game.closeMenu(); game.openMenu(m); }
// d: 0 back to the tab you came from, 1 / -1 the bag's tab after or before STARS
function gcClose(game, m, d = 0) {
  const b = m.bag; game.closeMenu(); if (!b) return;
  if (d) { const T = INV_TABS.filter(t => invTabOpen(game.profile, t.id)).map(t => t.id); Object.assign(b, { tab: T[(T.indexOf('gc') + d + T.length) % T.length], cur: 0, scroll: 0 }); }
  mouse.click = false; game.openMenu(b);
}
