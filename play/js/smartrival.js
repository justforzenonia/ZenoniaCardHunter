'use strict';
// SMART RIVALS (2026-12-27, the user: "after D rank Npc have smart card picker they chose card at ranom they belive will win them the game,
// the npc in rank progressivly become higher in stats and smartness"). Ranked Arena only, from C rank (league 3, 300 RP) up; F, E and D
// rivals stay as rankladder.js makes them. Invasions, the Shadow Self and training use the old arena thinking.
//   PICKER    a rival owns a pile of cards of its rank (SR.pool). It lays out many sets (3 spells, 5 for their passives, 2 fused), works out how
//             a fight with YOUR hero would go with each (srScore: how fast it falls, how fast you do) and takes one at random from its best few.
//             More sets tried and fewer left to choose from as the rank rises.
//   UNDERDOG  (the user: "if npc knows it will lose do to player having high stats it will equip card accordingly") when even its best set would
//             lose to your numbers (score under SR.under), it adds survival cards to the pile, tries three times as many sets and takes the best:
//             shields, healing, dodging, thorns and slows count by percent, so they answer high stats (srPick, sr.dog).
//   CASTING   it casts what is ready, paid for, in reach and useful now (srUse), not a random key; a low rank still slips (err).
//   ROUNDS    from A rank, after a lost round, it looks at what hurt it and lays out a new set from the same pile (srRound).
//   STATS     health and attack grow with the rank (more: +4% at C to +30% at SSS+, half of it for attack; the POWER on the VS screen counts it);
//             gear quality rises every rank, a set of 2 / 4 / 6 pieces from B / S / SSS, chosen by the same score.
//   CHAIN     (the user: "all npc after C has the chain level card") The Unbroken Chain is in its level slot, its level rising with the rank (chain):
//             two blows, a launcher, blows in the air, the slam (invcards.js; there the combo now works on a hero in ranked, for you as well).
//             As for you, mages and archers have no blows to chain. Its key 4 spell rests in the arena for both.
//   FAIR      it sees what you do late (react, in ms: never under 200) and never reads your keys. NO WALLS: ranked blows land for 5% but a
//             shield or a heal counts in full, so a rival has no Barrier (as OmegaKingX, omegaranked.js) and SR.heals heals or shields a round, one more as an underdog.
const SR = {
  from: 3, swap: 5, heals: 2,
  react: [420, 370, 330, 290, 260, 230, 200], err: [0.35, 0.25, 0.17, 0.11, 0.06, 0.03, 0], think: [420, 360, 300, 250, 210, 180, 150],
  tries: [8, 14, 24, 40, 70, 120, 200], best: [4, 4, 3, 3, 3, 2, 2], pool: [16, 17, 18, 20, 22, 24, 26], up: [0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0],
  more: [0.04, 0.08, 0.12, 0.16, 0.2, 0.25, 0.3], q: [[0, 1], [1, 1], [1, 2], [2, 2], [2, 3], [3, 3], [3, 3]], set: [0, 2, 2, 4, 4, 6, 6],
  land: { bolt: 0.6, nova: 0.7, pillar: 0.55, summon: 0.5, rain: 0.45, dash: 0.6, beam: 0.5, quake: 0.5 },
  chain: [1, 1, 2, 2, 3, 4, 5], link: [0, 0, 4, 5, 6, 7, 8], chainHit: [0.12, 0.16, 0.22, 0.3, 0.4, 0.55, 0.75], hit: [0.12, 0.14, 0.17, 0.2, 0.25, 0.3, 0.38], tempo: 1.25,
  under: -0.15, dogSup: [['shield', 5], ['guard', 5], ['dodge', 5], ['heal', 3]], dogSig: ['hide', 'evade', 'thorns', 'vamp', 'barrier', 'frost', 'last'],
  sup: ['shield', 'guard', 'power', 'fury', 'crit', 'dodge', 'heal', 'speed'],
};
const srI = L => clamp(L - SR.from, 0, 6), srOf = game => { const R = game && game.arena && game.arena.ranked; return R && R.sr ? R.sr : null; };
const srSup = c => (!c.fusion && SPECIES[c.sp].spell && SPECIES[c.sp].spell.sup) || null;
// ---------- the pile of cards it owns
function srPool(L, cls, X) {   // (X: a season's own rival, rankseason.js: its style's cards come first)
  const i = srI(L), up = () => clamp(L + (Math.random() < SR.up[i] ? 1 : 0), 0, 9), ids = SPECIES_IDS.filter(id => !SPECIES[id].own), out = [];   // (own: a hero's own card, no one else's)
  if (CLASSES[cls].chef) for (const sp of CHEF_CARDS) out.push(makeCard(sp, up()));
  if (X) for (const id of rsMix(rsIds(X), Math.random).slice(0, 8)) { const k = ids.indexOf(id); if (k >= 0) { ids.splice(k, 1); out.push(makeCard(id, up())); } }
  while (out.length < SR.pool[i] && ids.length) out.push(makeCard(ids.splice(randi(0, ids.length - 1), 1)[0], up()));
  const kinds = SR.sup.slice(); for (let n = 0; n < 5; n++) { const own = X && X.style.sup ? kinds.findIndex(q => X.style.sup.includes(q)) : -1, k = kinds.splice(own >= 0 ? own : randi(0, kinds.length - 1), 1)[0]; out.push(makeCard(`sup_${k}${k === 'heal' ? randi(0, 3) : randi(Math.min(2, i), Math.min(8, 2 + i))}`, up())); }
  return out;
}
// ---------- how a fight would go. A: a fighter's worked-out numbers; ranked blows land for 5%, cooldowns run three times as long
const srMit = (S, P) => 100 / (100 + (S.def || 0) * 4) * (1 - Math.min(70, P.hide || 0) / 100) * (1 - Math.min(45, P.evade || 0) / 100);
function srSide(S, P, spells, rival) {
  const q = { ...P }; let spell = 0, heal = 0, crack = 0, more = 0; if (rival) { q.barrier = 0; S = { ...S, hp: S.hp * rival, atk: S.atk * (1 + rival) / 2 }; }
  const amp = (1 + S.atk / 40) * (1 + (S.spellAmp || 0) / 100);
  for (const s of spells) {
    if (!s) continue; const secs = s.cd / 1000 / RANKED_RULES.cdRate;
    if (s.sup) { const v = supportAt(s.sup, s.tier).v; if (s.sup.k) q[s.sup.k] = (q[s.sup.k] || 0) + v * Math.min(1, s.sup.secs / secs); else if (s.sup.now === 'hp' || s.sup.now === 'shield') { if (rival) more += v / 100 * SR.heals * 0.8; else heal += v / 100 * S.hp / Math.max(secs, 25) * 0.8; } continue; }
    const n = s.arch === 'rain' ? s.count : s.arch === 'bolt' ? Math.sqrt(s.count || 1) : 1; spell += s.power * n * amp * (SR.land[s.arch] || 0.5) / secs; if (s.el === 'earth' && s.status) crack = 1;
  }
  const mul = (1 + (q.brutal || 0) / 100 + (q.last || 0) / 400) * (1 + Math.min(75, (S.crit || 0) + (q.crit || 0)) / 100), melee = S.atk * 0.8 * (1 + (q.frenzy || 0) / 100);
  return { melee: melee * mul, spell: spell * mul, dot: melee * (q.venom || 0) / 100, crack, heal: heal + ((q.regen || 0) / 100 + (q.barrier || 0) / 100 / 8 * 0.6) * S.hp, vamp: (q.vamp || 0) / 100, thorns: (q.thorns || 0) / 100, mit: srMit(S, q), hp: S.hp * (1 + Math.min(1, more)) };
}
// (what Thorns can take from a hero in a second: combat.js THORN)
const srThorn = (v, S) => Math.min(v, S.hp * THORN.sec);
// seen: what really hurt it in the round before (melee and spells as shares), used in place of the guess
function srScore(A, B, seen) {
  const d = RANKED_RULES.dmg, bAll = B.melee + B.spell, bm = seen ? bAll * seen.melee : B.melee;
  const out = ((A.melee + A.spell) * (A.crack ? 1.12 : 1) * B.mit + A.dot * Math.sqrt(B.mit)) * d + srThorn(bm * A.thorns * 0.6 * d, B), inn = ((bAll) * A.mit + B.dot) * d + srThorn(A.melee * B.thorns * 0.6 * d, A);
  const kill = B.hp / Math.max(out * 0.2, out - B.heal - inn * B.vamp), fall = A.hp / Math.max(inn * 0.2, inn - A.heal - out * A.vamp);
  SR.last = Math.log(fall / kill); return SR.last - (SR.tempo - 1) * Math.log(Math.max(1, kill / 40));   // (tempo: a set that takes for ever to win is worth less; last: without it, for the underdog's sum)
}
const srStats = (pr, rival) => { const S = profileStats(pr); return srSide(S, S.passives || {}, S.spells || [], rival); };
// one card that heals or shields in a set, no more
const srOne = L => { let had = false; return L.filter(c => { if (!srSup(c).now) return true; if (had) return false; had = true; return true; }); };
// ---------- the picker. sr: { L, pool, base }; not: a set it must not take again
function srPick(sr, p2, foe, seen, not) {
  const i = srI(sr.L), keep = { deck: p2.deck, spells: p2.spells, fusion: p2.fusion }; p2.deck = []; p2.spells = [null, null, null]; p2.fusion = null;
  const S = profileStats(p2); Object.assign(p2, keep);
  const sets = [];
  const lay = (atk, sup, tries) => { for (let n = 0; n < tries; n++) {
    const L1 = atk.slice().sort(() => Math.random() - 0.5), k = Math.random(), s = k < 0.4 ? 0 : k < 0.85 ? 1 : 2, H = srOne(sup.slice().sort(() => Math.random() - 0.5)), keys = H.slice(0, s).concat(L1.splice(0, 3 - s));
    if (not && keys.every(c => not.includes(c.uid))) continue;
    const rest = L1.slice(0, 5), two = L1.slice(5, 7), P = sumPassives([...keys, ...rest, ...two].flatMap(cardPassives)); for (const id in S.passives) P[id] = Math.min(PASSIVES[id].cap, (P[id] || 0) + S.passives[id]);
    sets.push({ keys, rest, two, v: srScore(srSide(S, P, keys.map(cardSpell), 1 + SR.more[i]), foe, seen) + (sr.cast ? rsLean(sr.cast, keys) : 0), raw: SR.last });
  } sets.sort((a, b) => b.v - a.v); };
  lay(sr.pool.filter(c => !srSup(c)), sr.pool.filter(srSup), SR.tries[i]); sr.dog = !!sets.length && Math.max(...sets.map(s => s.raw)) < SR.under;
  if (sr.dog) {   // it can see it would lose: the survival cards come out
    if (!sr.dogPool) {
      const has = new Set(sr.pool.map(c => c.sp)), ids = SPECIES_IDS.filter(id => !SPECIES[id].own && !has.has(id) && SR.dogSig.includes(SPECIES[id].sig)).sort(() => Math.random() - 0.5).slice(0, 4 + i);
      sr.dogPool = [...SR.dogSup.map(([k, n]) => makeCard(`sup_${k}${n}`, sr.L)), ...ids.map(id => makeCard(id, sr.L))];
    }
    const all = [...sr.pool, ...sr.dogPool]; lay(all.filter(c => !srSup(c)), all.filter(srSup), SR.tries[i] * 3); return sets[0];
  }
  const T = sets.slice(0, SR.best[i]); return T[randi(0, T.length - 1)] || null;
}
// (own: Regret and the like are handed their own E card on key 1 whenever their stats are worked out without it, which pushed out a picked card; so it is among the cards, of the rank, and the picks stay)
function srTake(p2, X) {
  const mine = Object.keys(SPECIES).find(id => SPECIES[id].own && SPECIES[id].own === CLASSES[p2.cls].name), own = mine && (p2.srOwn || (p2.srOwn = makeCard(mine, clamp(p2.srL || SR.from, 0, 9))));
  const fz = fuseCards(X.two), lv = p2.cards.find(c => c.hl); p2.cards = [...X.keys, ...X.rest, ...X.two, fz]; if (lv) p2.cards.push(lv); if (own) p2.cards.push(own); p2.deck = [...X.keys, ...X.rest, ...X.two].map(c => c.uid); p2.spells = X.keys.map(c => c.uid); p2.fusion = fz.uid;
}
// ---------- its gear: better made every rank, and from B rank pieces of one set
// (and "and gears": an underdog, sr.dog, wears pieces one quality better and two more of its set; the set is chosen again with every new set of cards)
function srGear(p2, sr, foe, seen) {
  const i = srI(sr.L), dog = sr.dog ? 1 : 0, need = Math.min(6, SR.set[i] + dog * 2), worn = GEAR_SLOTS.map(s => p2.gear.find(g => g.uid === p2.eq[s])).filter(Boolean), was = sr.gset;
  if (sr.q == null || dog > sr.q) {
    for (const g of worn) { const q = Math.min(3, Math.max(g.q || 0, randi(SR.q[i][0], SR.q[i][1]) + dog)), k = GEAR_QUALITY[q].mul / GEAR_QUALITY[g.q || 0].mul; g.q = q; if (k > 1) for (const s in g.stats) g.stats[s] = Math.ceil(g.stats[s] * k); delete g.set; }
    sr.q = dog;
  }
  if (!need) return false; let best = null;
  for (const id in GEAR_SETS) { worn.forEach((g, n) => { if (n < need) g.set = id; else delete g.set; }); const v = srScore(srStats(p2, 1 + SR.more[i]), foe, seen) + Math.random() * 0.1; if (!best || v > best.v) best = { id, v }; }
  worn.forEach((g, n) => { if (n < need) g.set = best.id; }); sr.gset = best.id; return !!was && was !== best.id;
}
// ---------- The Unbroken Chain in its level slot
function srChain(p2, sr) {
  const c = makeHollowCard('chain'); c.hl.lv = SR.chain[srI(sr.L)]; c.tier = hsoulTier(c.hl.lv); p2.cards.push(c); p2.lvSlot = c.uid; p2.srWall = true; sr.chain = c.hl.lv;
}
{
  const lv = ivChainLv, tick = ivChainTick;
  ivChainLv = a => { const w = window.GAME && GAME.world, sr = w && a && a === w.p2 ? srOf(GAME) : null; return sr ? (sr.chain ? lvEff(sr.chain) : 0) : lv(a); };
  ivChainTick = (w, dt) => { tick(w, dt); if (w.p2 && srOf(window.GAME) && GAME.world === w) tick({ player: w.p2, particles: w.particles }, dt); };
}
{
  const mr = makeRival;
  makeRival = pr => {
    const R = mr(pr), L = R.league; if (L < SR.from) return R;
    try {
      const foe = srStats(pr), sr = R.sr = { L, pool: srPool(L, R.p2.cls, R.cast), cast: R.cast, won: 0, hurt: { melee: 0, spell: 0 } }; R.p2.srL = L; srChain(R.p2, sr); srGear(R.p2, sr, foe);
      const X = srPick(sr, R.p2, foe); if (X) { srTake(R.p2, X); sr.keys = X.keys.map(c => c.uid); srGear(R.p2, sr, foe); } R.power = Math.round(powerOf(R.p2) * (1 + SR.more[srI(L)] * 0.75));
    } catch (e) { console.warn('smart rival', e); delete R.sr; }
    return R;
  };
}
// ---------- between rounds (A rank up): it lost, so it answers what beat it
function srRound(game) {
  const A = game.arena, R = A && A.ranked, sr = srOf(game); if (!sr) return; A.srNote = null;
  const lost = A.wins[0] > sr.won; sr.won = A.wins[0]; const H = sr.hurt, all = H.melee + H.spell; sr.hurt = { melee: 0, spell: 0 };
  if (!lost || sr.L < SR.swap || A.round < 2) return;
  const old = sr.keys || [], foe = srStats(game.profile), seen = all > 0 ? { melee: H.melee / all } : null, X = srPick(sr, R.p2, foe, seen, old); if (!X) return;
  srTake(R.p2, X); sr.keys = X.keys.map(c => c.uid); const gear = srGear(R.p2, sr, foe, seen), fresh = X.keys.filter(c => !old.includes(c.uid));
  if (fresh.length) A.srNote = `${R.p2.look.name} changed cards${gear ? ' and gear' : ''}: ${fresh.map(cardName).join(', ')}`;
}
{ const ma = makeArena; makeArena = (game, a, b, cpu) => { if (game.arena && game.arena.ranked) srRound(game); const w = ma(game, a, b, cpu);
  if (b && b.srWall) { const p = w.p2, k = 1 + SR.more[srI(leagueOf(pvpOf(game.profile).rp))]; p.passives.barrier = 0; p.maxHp = p.hp = Math.round(p.maxHp * k); p.atk = Math.round(p.atk * (1 + k) / 2 * 10) / 10; } return w; }; }
{
  const dd = dealDamage;
  dealDamage = function (world, att, def, opts) {
    const sr = def && world.p2 === def && world.arena ? srOf(window.GAME) : null, h = sr ? def.hp : 0, r = dd(world, att, def, opts);
    if (sr && att === world.player && def.hp < h) sr.hurt[opts.spell ? 'spell' : 'melee'] += h - def.hp; return r;
  };
}
// ---------- its thinking in the fight
// is this spell worth casting now? 0: no. d: how far you are, ax / side: along and across the way it would face
function srUse(me, foe, sp, d, dx, dy, st, dog) {
  const hp = me.hp / me.maxHp, on = k => (me.sup || []).some(b => b.k === k && b.t > 1500);
  if (sp.sup) {
    const S = sp.sup, left = (me.srHeals || 0) < SR.heals + (dog ? 1 : 0); if (S.now === 'hp') return hp < 0.55 && left ? 3 - hp : 0;
    if (S.now === 'shield') return left && hp < 0.85 && !(me.shield > me.maxHp * 0.08) && d < 130 ? 1.6 : 0; if (S.now) return 0;
    if (on(S.k)) return 0; if (S.k === 'swift') return d > 90 ? 0.8 : 0; if (S.k === 'hide' || S.k === 'evade') return d < 90 ? 1.2 : 0; return d < 100 ? 1.4 : 0;
  }
  const along = Math.max(Math.abs(dx), Math.abs(dy)), side = Math.min(Math.abs(dx), Math.abs(dy)), open = st === 'attack' || st === 'cast' || st === 'hurt', late = open ? 1.5 : 1, p = sp.power / (me.srTop || sp.power);
  switch (sp.arch) {
    case 'nova': return d < (sp.radius || 40) + 6 ? (1 + p) * late : 0;
    case 'dash': return along < 95 && side < 16 ? (0.9 + p) * late : 0;
    case 'beam': return along < 160 && side < 17 ? (0.8 + p) * late : 0;
    case 'quake': return along < 108 && side < 17 ? (0.8 + p) * late : 0;
    case 'bolt': return d < 150 ? (0.6 + p) * late : 0;
    default: return d < 160 ? (0.5 + p) * (open ? 1.8 : 0.9) : 0;   // (pillar, summon, rain: they land a moment later, so best while you are busy)
  }
}
{
  const ci = cpuInput;
  cpuInput = (w, me, foe, dt) => {
    const sr = w && me === w.p2 ? srOf(window.GAME) : null; if (!sr || !foe) return ci(w, me, foe, dt);
    // what it sees: you, as you were a moment ago
    const i = srI(sr.L), B = me.sr || (me.sr = { t: 0, seen: [], next: 0, hold: 0 }), H = B.seen; B.t += dt;
    if (B.foe !== foe) { B.foe = foe; H.length = 0; } if (!H.length || H[H.length - 1].s !== foe.state) H.push({ t: B.t, s: foe.state });
    while (H.length > 1 && H[1].t <= B.t - SR.react[i]) H.shift();
    const st = H[0].t <= B.t - SR.react[i] ? H[0].s : 'free', eye = Object.create(foe, { state: { value: st } }), inp = ci(w, me, eye, dt), up = me.transcend > 0;
    inp.spell = [false, false, false]; if (up) return inp;
    const ready = [0, 1, 2].filter(k => me.spells[k] && !(me.cds[k] > 0) && me.mp >= me.spells[k].mp); if (inp.layer && i >= 2 && !ready.length) inp.layer = false;
    if (me.srTop == null) me.srTop = Math.max(1, ...me.spells.map(s => (s && !s.sup ? s.power : 0)));
    const dx = foe.x - me.x, dy = foe.y - me.y, d = Math.hypot(dx, dy);
    // mid-string: keep the blows coming to the slam, no spell in between
    // (a spell thrown out of a long combo lands up to three times as hard, so from A rank a string of SR.link blows ends in one when it can)
    const combo = me.state === 'attack' && me.hitLanded, long = combo && i >= 2 && (me.combo || 0) >= SR.link[i];
    if (me.ivUp && !(long && ready.some(k => !me.spells[k].sup))) { inp.dash = inp.block = inp.layer = false; inp.atk = d < 46 && Math.random() < SR.chainHit[i]; return inp; }
    if (me.state !== 'free' && !combo) return inp;
    if (d < 36 && st !== 'down' && !inp.block && !inp.dash && Math.random() < SR.hit[i]) inp.atk = true;   // it presses its attack, harder every rank
    if ((B.t < B.next && !long) || !ready.length || foe.dead) return inp; if (combo && i >= 2 && !long && !ready.some(k => me.spells[k].sup)) return inp; B.next = B.t + SR.think[i] * rand(0.8, 1.2); let pickK = -1;
    if (Math.random() < SR.err[i]) { if (d < 170 && Math.random() < 0.3) pickK = ready[randi(0, ready.length - 1)]; }   // a slip: any key, whether it helps or not, or a chance let go
    else {
      if (foe.invuln > 0 || st === 'dashing' || st === 'down') { if (!ready.some(k => me.spells[k].sup)) return inp; }
      let top = 0; for (const k of ready) {
        const sp = me.spells[k]; let v = srUse(me, foe, sp, d, dx, dy, st, sr.dog); if (!sp.sup && (foe.invuln > 0 || st === 'dashing' || st === 'down')) v = 0; if (v && !sp.sup && combo) v *= 2;
        // from A rank it keeps its strongest spell for an opening, though never for long
        if (v && i >= 2 && !sp.sup && sp.power >= me.srTop && !combo && st !== 'attack' && st !== 'cast' && st !== 'hurt') { if (!B.hold) B.hold = B.t; if (B.t - B.hold < 2000) v = 0; }
        if (v > top) { top = v; pickK = k; }
      }
    }
    if (pickK < 0) return inp;
    const sp = me.spells[pickK]; inp.spell[pickK] = true; inp.block = inp.dash = inp.atk = false; if (sp.power >= me.srTop) B.hold = 0; if (sp.sup && sp.sup.now) me.srHeals = (me.srHeals || 0) + 1;
    if (Math.abs(dx) >= Math.abs(dy)) { inp.mx = Math.sign(dx) || 1; inp.my = 0; } else { inp.mx = 0; inp.my = Math.sign(dy); }
    return inp;
  };
}
// ---------- the VS screen shows the three spells the rival chose
const SRV = { w: 40, h: 56, gap: 6, y: 60 };
{
  const dv = drawVs;
  drawVs = (game, m, now) => {
    dv(game, m, now); const R = m.rival, k = clamp((m.t - 800) / 300, 0, 1); if (!R || k <= 0) return;
    const L = [...R.p2.spells, R.p2.lvSlot].map(id => id && R.p2.cards.find(c => c.uid === id)).filter(Boolean), W = L.length * SRV.w + (L.length - 1) * SRV.gap, x0 = VW - 160 - W / 2;
    ctx.save(); ctx.globalAlpha = k; text(!R.sr ? 'THEIR CARDS' : R.sr.dog ? 'CARDS PICKED TO SURVIVE YOU' : 'CARDS PICKED TO BEAT YOU', x0 + W / 2, SRV.y - 8, '#e8f0ff', 7);
    L.forEach((c, i) => drawCardFront(c, x0 + i * (SRV.w + SRV.gap), SRV.y + (1 - k) * 8, SRV.w, SRV.h, now)); ctx.restore();
  };
}
