'use strict';
(window.ZCH_BRUN = window.ZCH_BRUN || {})['js/bundle/zch_48.js'] = 1;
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
  m.label = `Golden ${(SPECIES[m.sp] || {}).name || 'monster'}`; SFX.golden(); if (window.GAME) GAME.toast(`A ${m.label} steps in!`, '#ffd23f');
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
//   TWO DOORS  after a floor two gates of light open: each tells what is behind it, and you walk into the one you want (AUTO chooses by itself)
//   BLESSINGS  about one floor in four has the goddess statue once it is cleared: one blessing of two, for ten floors, three at once at most
//   MERCHANTS  after every 50th floor, a floor with no fights: the goddess sells the gold level cards, the goldsmith the Goldspark set, for Jewels
//   A CLEAN FLOOR (never hit) pays half as many shards again
// Several Wardens and Wardens with cards: towermix.js towerPlan and tower.js towerSpawn. The run's state is in w.rift, which a friend's game gets
// as it is (net.js), so the doors, the statue and the merchants are drawn from it on every screen.
const AB = {
  every: 50, jewel: 2500, sh: { foe: 1, elite: 5, gold: 25, boss: 90 }, first: 100, clean: 0.5, col: '#b98cff', shrine: 0.25, most: 3, floors: 10,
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
  if (Rf.pt) { Rf.doors = [{ x: AP.W * T / 2, y: 236, to: f % AB.every === 0 ? 'merch' : 'floor' }]; SFX.open && SFX.open(); return; }   // (the choice is on the way up now, abysspath.js: one gate at the top)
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
  Object.assign(Rf, { ph: 'merch', pt: null, sa: null, other: null, m: 1, phT: 0, sh: 0, arm: false, gap: 0, left: 0, waveLeft: 0, doors: [{ x: 130, to: 'home' }, ...(!visit || towerTop(game.profile) >= f ? [{ x: 414, to: 'floor' }] : [])] });   // (a visit in a new season is no way past the floors)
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
  ctx.fillStyle = 'rgba(10,6,20,0.72)'; ctx.fillRect(0, 0, VW, VH); goldTitle('A BLESSING FOR THE CLIMB', VW / 2, 92, 14, now); text(`Choose one. It stays for ${AB.floors} floors`, VW / 2, 110, '#e8e0f8', 8);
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
MAIN_MENU_DRAW.abshop = (game, m, now) => {
  const pr = game.profile, A = abOf(pr), rows = abRows(pr, m.who), r = rows[m.cur], N = AB.npc[m.who], W = gsWorn(pr);
  const info = m.who === 'smith' ? `Best gear of ${rsName(rsNow())} · ${W.n} of 6 worn · two: 10% more cuts · four: a golden burn · six: 4 more foes, bosses hit a third harder` : r ? (HS_POWER_SETS[r.th] || []).filter(q => q[0] === 1 && !/^Golden edge$/.test(q[1])).map(q => q[2])[0] : '';
  panelMenu(m, { title: N.name.toUpperCase(), rows, empty: '', info, keys: '↑↓ choose · Enter buy · Esc close' }, now);
  // the purse, top right: jewels, and the shards on their way to the next
  const s = `${A.jw}`, x = PM.x + PM.w - 18; iconCentered('items', goldIcon('jewel'), x - textW(s, 9) - 9, PM.y + 15, 13); text(s, x, PM.y + 15.5, '#f0e4ff', 9, 'right'); const q = `${fmtN(A.sh)} / ${fmtN(AB.jewel)}`; iconCentered('items', goldIcon('shard'), PM.x + 22, PM.y + 15, 12); text(q, PM.x + 31, PM.y + 15.5, '#e0d0ff', 7.5, 'left');
  const y0 = PM.y + 34, top = m.scroll || 0; for (let k = 0; k < PM.rows; k++) { const R = rows[top + k]; if (R && !R.own) iconCentered('items', goldIcon('jewel'), PM.x + PM.w - 36, y0 + k * PM.rowH + (PM.rowH - 3) / 2, 11); }
};

// ---- WHAT STANDS IN THE HALL, drawn from the run's state on every screen
GODDESS_HUE.abyss = 0.755;
function abDoorTag(d) {
  if (d.to === 'home') return [['GO HOME', '#ffe9c0', 8], ['your best stays', '#e0d8c8', 7]];
  if (d.to === 'merch') return [['MERCHANT FLOOR', '#ffd23f', 8.5], ['rest and shop', '#ffe9c0', 7]];
  const L = d.bs ? [[`WARDEN${d.bs.length > 1 ? 'S × ' + d.bs.length : ''}`, '#ff9a8a', 8.5], [(SPECIES[d.bs[0]] || {}).name || '', '#ffd8d0', 7]] : d.k ? [[TOWER_KINDS[d.k].name, '#ffffff', 8.5], [AB_KIND[d.k], '#e0d0ff', 7]] : [['CLIMB ON', '#ffffff', 8.5], [`floor ${GAME.world.rift.floor + 1}${towerBoss(GAME.world.rift.floor + 1) ? ': a Warden' : ''}`, '#e0d0ff', 7]];
  if (d.shr) L.push(['a blessing after it', '#ffd23f', 7]); return L;
}
function abItems(w, now, items) {
  const Rf = w.rift, p = w.player, touch = typeof TOUCH !== 'undefined' && TOUCH.on, say = (k, s) => (abNearBy(w) === k ? [[`${touch ? 'TALK' : 'Enter'}: ${s}`, '#ffffff', 7.5]] : []);
  if (Rf.doors) for (const d of Rf.doors) { const open = Math.min(1, (Rf.phT || 1e4) / 600); const dy = d.y || AB.doorY; items.push({ y: dy - 2, draw: () => { rgPool(d.x, dy + 6, 30, 8, 9); rgDrawDoor(d.x, dy, open, 1, 1, now); worldTagLate(w, abDoorTag(d), d.x, dy + 17); } }); }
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
// a floor cleared: the season's best, and it goes up by itself once you have shared in this season
function abSeasonUp(game, f) { const pr = game.profile, T2 = towerOf(pr); if (f <= abSeasonBest(pr)) return; T2.sb = f; if ((T2.sh || {})[T2.sn]) AB.shareAt = performance.now() + 4000; }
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
  AB.sharing = true; if (m) m.msg = 'Sharing…'; const look = Object.assign({}, pr.look || {}); delete look.name; delete look.title;
  rankCall('rank/score', { rid: rankRid(), board: 'ab' + n, name: rkName(pr), cls: rkCls(pr), lv: pr.lv || 1, n: f, playMs: Math.round(pr.playMs || 0), rg: rkRg(pr), look, cards: rkCardsNow(pr) }).then(r => {
    if (r.err) { if (m) m.msg = r.err === 'bad board' ? 'The season board opens with the next server update' : r.err; return; } (T2.sh = T2.sh || {})[n] = f; T2.place = r.place || 0; game.save(); if (m) { m.msg = r.place ? `Shared: ${rankOrd(r.place)} place` : 'Shared'; m.B = {}; }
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
  if (AB.shareAt && performance.now() > AB.shareAt) { AB.shareAt = 0; abShare(g); } if ((T2.due || []).length) abPrizes(g);
} catch (e) {} }, 2000);

// ---- THE SEASON BOARD: the first one's statue on the left, the list on the right; ←→ another season
function abBoardMenu() { return { type: 'abboard', n: rsNow(), scroll: 0, B: {}, msg: '', back: window.GAME && GAME.menu }; }
const ABB = { x: 26, y: 18, w: VW - 52, h: VH - 36, lx: 206, ly: 78, row: 20, rows: 9 };
const abbBtn = k => ({ share: { x: ABB.x + ABB.w - 118, y: ABB.y + ABB.h - 31, w: 104, h: 20 }, prev: { x: ABB.lx, y: ABB.y + 34, w: 24, h: 17 }, next: { x: ABB.lx + 190, y: ABB.y + 34, w: 24, h: 17 }, x: { x: ABB.x + ABB.w - 30, y: ABB.y + 7, w: 22, h: 20 } })[k];
function abBoardGet(m) {
  const n = m.n; if (m.B[n]) return m.B[n]; const B = m.B[n] = { state: 'load', top: [] };
  rankCall(`rank/score?board=ab${n}&rid=${encodeURIComponent(rankRid())}`).then(r => { if (r.err) Object.assign(B, { state: 'err', msg: r.err === 'bad board' ? 'The season board opens with the next server update' : r.err }); else { Object.assign(B, { state: 'ok', top: r.top || [], n: r.n || 0, place: r.place || 0, ch: abChampOk((r.top || [])[0]) }); } }).catch(() => Object.assign(B, { state: 'err', msg: 'The game server can’t be reached' })); return B;
}
MAIN_MENU_UPDATE.abboard = (game, m) => {
  const k = navInput(), B = abBoardGet(m), on = q => { const b = abbBtn(q); return clicked(b.x, b.y, b.w, b.h); };
  if (k.back || on('x')) { mouse.click = false; if (m.back && m.back.type === 'tower') game.openMenu(towerMenu()); else game.menu = null; return; }
  const go = d => { const n = clamp(m.n + d, 0, rsNow()); if (n !== m.n) { m.n = n; m.scroll = 0; m.msg = ''; } mouse.click = false; }; if (k.l || on('prev')) go(-1); if (k.r || on('next')) go(1);
  const most = Math.max(0, B.top.length - ABB.rows); if (k.u) m.scroll--; if (k.d) m.scroll++; if (typeof mouse.wheel === 'number' && mouse.wheel) m.scroll += Math.sign(mouse.wheel);
  if (mouse.click && clicked(ABB.lx, ABB.ly, ABB.x + ABB.w - ABB.lx - 14, ABB.row * ABB.rows)) { m.scroll += mouse.y > ABB.ly + ABB.row * ABB.rows / 2 ? 3 : -3; mouse.click = false; } m.scroll = clamp(m.scroll, 0, most);
  if (m.n === rsNow() && (k.ok || on('share'))) { mouse.click = false; abShare(game, m); }
};
MAIN_MENU_DRAW.abboard = (game, m, now) => {
  const pr = game.profile, T2 = towerOf(pr), cur = rsNow(), B = abBoardGet(m), touch = typeof TOUCH !== 'undefined' && TOUCH.on, { x, y, w, h, lx, ly, row } = ABB, btn = (q, s, a = 1) => { const b = abbBtn(q); ctx.save(); ctx.globalAlpha = a; rgPlate(b.x, b.y, b.w, b.h, '#ffd27a', '#3a3258', '#1a1530'); text(s, b.x + b.w / 2, b.y + b.h / 2 + 0.5, '#ffe8a0', 8); ctx.restore(); };
  ctx.fillStyle = 'rgba(4,3,10,0.82)'; ctx.fillRect(0, 0, VW, VH); rgPlate(x, y, w, h, '#ffd27a', '#2e2648', '#120f22'); text('SEASONS OF THE ABYSS', x + 16, y + 17, '#ffd27a', 12, 'left'); btn('x', '✕');
  text(m.n === cur ? (cur ? `${rsDays(cur + 1)} ${rsDays(cur + 1) === 1 ? 'day' : 'days'} left` : `Season 1 begins ${rsIn(1)}`) : rsShut(m.n) ? 'over' : 'over · sharing closed, prizes soon', x + 176, y + 17.5, '#f0ecff', 8, 'left');
  // the first
  rgPlate(x + 12, y + 32, 154, h - 44, hexA('#ffd27a', 0.6), '#2a2244', '#15112a'); const c = B.ch, mid = x + 89;
  if (c) { const cv = abStatuePic(c); if (cv) { ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(cv, mid - 63, y + 50, 127, 136); ctx.restore(); } text(c.name, mid, y + 202, '#ffd23f', fitSize(c.name, 140, 11, 7.5)); text(`${CLASSES[c.cls].name} · Floor ${c.n}`, mid, y + 217, '#ffffff', 8); }
  else text('No one yet', mid, y + 120, '#e8e4f8', 9);
  text(m.n === cur ? 'FIRST SO FAR' : 'SOVEREIGN OF THE ABYSS', mid, y + 44, '#ffe8a0', 8);
  ['1st: golden statue, their hero', 'guards floor 100, gold title', '2nd to 10th: title, 2 Jewels', '11th to 100th: 1 Jewel'].forEach((s, i) => text(s, mid, y + 242 + i * 11.5, i === 0 || i === 1 ? '#ffe9a8' : '#e0dcf4', 7.2));
  // the seasons and the list
  btn('prev', '◀', m.n > 0 ? 1 : 0.35); btn('next', '▶', m.n < cur ? 1 : 0.35); text(rsName(m.n) + (m.n ? ` · ${rsMonth(m.n)}` : ''), lx + 107, y + 42.8, '#ffffff', 9);
  const rw = x + w - 14 - lx; if (B.state !== 'ok') text(B.state === 'load' ? 'Loading…' : B.msg, lx + rw / 2, ly + 70, '#e8e4f8', 9); else if (!B.top.length) text(m.n === cur ? 'No one has shared yet: be the first' : 'No one shared in this season', lx + rw / 2, ly + 70, '#e8e4f8', 9);
  B.top.slice(m.scroll, m.scroll + ABB.rows).forEach((e, i) => {
    const k = m.scroll + i, ry = ly + i * row, me = B.place === k + 1, md = RG.med[k]; ctx.fillStyle = me ? 'rgba(120,90,30,0.55)' : i % 2 ? 'rgba(255,255,255,0.035)' : 'rgba(255,255,255,0.075)'; rrect(ctx, lx, ry, rw, row - 2, 4); ctx.fill();
    text(`${k + 1}`, lx + 14, ry + 9.4, md ? md[2] : '#d8d0f0', md ? 10 : 8.5); rkNameDraw(e, me, lx + 30, ry + 9.4, 150, 9); text(`${e.cls || ''} · Lv ${e.lv}`, lx + 192, ry + 9.4, '#cfc8ea', 7.5, 'left'); text(`Floor ${e.n}`, lx + rw - 8, ry + 9.4, md ? md[2] : '#ffffff', 9, 'right');
  });
  if (B.top.length > ABB.rows) text(`${m.scroll + 1}–${Math.min(B.top.length, m.scroll + ABB.rows)} of ${B.n || B.top.length} · ${touch ? 'tap the list to scroll' : '↑↓ scroll'}`, lx + rw, y + 51, '#cfc8ea', 7.2, 'right');
  // yours
  const best = m.n === T2.sn ? abSeasonBest(pr) : ((T2.past || []).find(q => q.n === m.n) || {}).b || 0, badges = (T2.past || []).filter(q => q.b >= AB.every).map(q => (q.n ? 'S' + q.n : 'PRE')); const by = y + h - 24;
  text(best ? `You: Floor ${best}${B.place ? ` · ${rankOrd(B.place)} place` : m.n === cur ? ' · not shared' : ''}` : 'You have not climbed in this season', lx, by, '#ffffff', 9, 'left'); text(m.msg || (badges.length ? `Badges: ${badges.slice(-8).map(b => '◆' + b).join(' ')}` : `Pass floor ${AB.every} in a season for its badge`), lx, by + 12, m.msg ? '#ffe9a8' : '#cfc8ea', 7.5, 'left');
  if (m.n === cur) btn('share', (T2.sh || {})[cur] ? 'SHARE AGAIN' : touch ? 'SHARE' : 'SHARE (Enter)', best ? 1 : 0.5);
};

;
// ==== js/abysspath.js ====
'use strict';
// THE WALK UP THE ABYSS (2026-12-28, the user: "make tthe abyss maps like a story each level is a mini zone you walk or take the wrong direction you
// face a monster with x3 your stats … simple, path that branch out you have 2 path sometimes three but each one either has a buff, a strong enemie").
//   A FLOOR    start at the foot, choose a path, choose again, then the hall with the floor's guards, and the gate up. A Warden's floor has one fork.
//   A PATH     says what waits on it (AP_KIND). The moment you step in, iron bars shut the others; a fight's way out opens when it is won.
//   WRONG WAYS from floor 3, at the second fork of about half the floors: a path that looks kind and holds THE OTHER YOU, three times as strong.
//              The lamp beside it is out up to floor 20; and Odo's note (AP_MARKS) always tells the truth about it.
//   THE STORY  is Odo the lamplighter's: a note on every floor (AP_STORY), kept to read again in the tower's menu.
// Rf.pt = { row: [[{ k, as }…]…] foot first, pick: [], at: the fork you are at, fight: 'room'|'hall'|null, n: the floor's foes } goes to friends with the
// run (net.js); the map is built from w.netRecipe.abP on every screen alike, the hall's own picture at its top.
const AP = { ox: 3, hall: { x0: 6, x1: 33, y0: 8, y1: 22 }, W: 40, top: 29, low: 56, rh: 10, cols: { 2: { w: 14, x: [4, 22] }, 3: { w: 10, x: [3, 15, 27] } }, land: { x0: 3, x1: 36 },
  three: 0.4, wrong: 0.5, wrongFrom: 3, lampTill: 20, other: 3, room: 0.4, hallShare: 0.6, elites: 4, cache: 10, spring: 0.12, odds: { foes: 3, elite: 3, gold: 1, bless: 2, spring: 2, cache: 2 }, goldFrom: 10,
  hue: [null, '#2c8a78', '#a04a30', '#3a6cb8', '#a04488'], cv: null, key: '', maps: {} };
AB.sh.other = 100;
const AP_KIND = {
  foes:   ['FOES', 'a pack in the way', '#ffffff'],
  elite:  ['STRONG FOES', 'fewer, worth more shards', '#ffb08a'],
  gold:   ['A GOLDEN ENEMY', 'ten times as strong', '#ffd23f'],
  bless:  ['A BLESSING', 'choose one of two', '#ffe08a'],
  spring: ['HEALING SPRING', 'rest a while', '#8fffc0'],
  cache:  ['SHARDS', 'a chest, no guards', '#d8b8ff'],
};

// ---- ODO'S NOTES. A floor without one of its own shows none (every second floor past 50)
const AP_STORY = {
  1: 'My name is Odo. I light lamps. The tower wanted one man for one night. Two silver, bring your own ladder.',
  2: 'There are more floors than they said. I have asked for three silver.',
  3: 'If you are reading this, one rule. I light a lamp by every good way. If a lamp is out, I left it out.',
  4: 'The ladder does not fit on the stairs. I left it on floor 2. If you saw it, it is mine.',
  5: 'Something large lives on this floor. I lit its lamp very quickly.',
  6: 'I ate my bread on the step. It was still warm. It was warm yesterday too.',
  7: 'My wife packed two apples. I have eaten three.',
  8: 'Somebody has been up here before me. The lamps were already lit. Good work, too. Neat wicks.',
  9: 'I called up the stairs to thank him. He only said thank you back.',
  10: 'A big one again. Every fifth floor. You could set a clock by it, if you had a clock and no sense.',
  11: 'I found a ladder today. It has my name on it, and the rung I broke in March.',
  12: 'He draws on the wall beside my notes. It is all arrows. He holds the chalk like a spoon.',
  13: 'I followed the arrows a little. Every one of them points where I would not go.',
  14: 'I took a wrong turn here. Only the once, and only a few steps. I came straight back.',
  15: 'The big one let me pass. It looked at me like a man who has already paid.',
  16: 'I am fairly sure I came straight back.',
  17: 'There is a man on the stairs below me. He stops when I stop.',
  18: 'I went down to shake his hand. He has my coat on. It fits him better.',
  19: 'He is three times as strong as I am. I know because he carried the ladder up.',
  20: 'So that is what a wrong way does. It lets you go, and it keeps a copy.',
  21: 'He has started lighting lamps. All of them, good way or bad. So forget the lamps. Read what I write.',
  22: 'He still can’t write. If it is in words, it is from me.',
  23: 'We met at the spring. I asked what he wants. He held out his hand for my apple.',
  24: 'I gave it to him. He did not know what it was for. I had to show him.',
  25: 'The big one took one look at the two of us and sat down again. It will get up for you.',
  26: 'He follows me at ten steps. I said five is friendlier. He counted it out.',
  27: 'My wife would like him. He does not talk and he carries things.',
  28: 'There are others up here. A baker, two soldiers, a girl with a kite. Everyone who ever turned wrong.',
  29: 'The baker is kneading. There is no dough. I said it smelled good.',
  30: 'The big ones keep them in. I had thought they were keeping us out.',
  31: 'I have been up here one night. My beard disagrees.',
  32: 'I did the sum on the wall and got eleven years. I did it again and got twelve, so I stopped.',
  33: 'Two silver.',
  34: 'I would like to go down now. He is standing on the stairs. He shakes his head, very politely.',
  35: 'I told the big one I was expected at home. It looked at him, and he looked at the floor.',
  36: 'He took me to a window. You can see my street from it. Somebody lights the lamps there every evening.',
  37: 'He does it well. Neat wicks.',
  38: 'A man comes out of my door at six and goes back in at seven. My wife waves to him.',
  39: 'I asked the other one how long he has been behind me. He pointed at the wall, at my first note, and then above it.',
  40: 'I looked at my hands for a while on this floor. Then I lit the lamp.',
  41: 'If I came straight back, then who is that at my door?',
  42: 'The other one gave me half an apple. He had been saving it.',
  43: 'A goddess lives above floor 50. He drew her for me. He has been practising.',
  44: 'I have one question for her. I keep making it shorter.',
  45: 'The big one here looks tired. I know the look. It is the nights.',
  46: 'It was: which one of us is Odo? Now it is only: which?',
  47: 'Nine of them walk with us now. The baker brought a basket. We all thanked him for what was in it.',
  48: 'I wrote my wife a letter. Then I thought about who would be reading it to her.',
  49: 'If you meet the man who lights my street, tell him the wick on the corner lamp is short.',
  50: 'One more big one, then a bench, I am told. I would climb fifty floors for a bench. I have.',
  51: 'I asked her which. She said, you are the one who lights the lamps. I said that is no answer. She gave me a cushion.',
  53: 'She sells things for jewels. She let me look at a wick. It was a very good wick.',
  55: 'She says the tower only keeps people who stop at a fork and wonder about the other way.',
  57: 'I did wonder. It was a nice looking way. It smelled of bread.',
  59: 'The girl with the kite is called Pim. She turned wrong because her brother told her not to.',
  61: 'Pim asked if the girl at home still has a kite. I said I had seen it from the window. I had not.',
  63: 'The lamps are further apart up here. I have started carrying two.',
  65: 'The big one used to be his dog, the baker says. He threw it nothing. It brought it back.',
  67: 'The other one said his first word. It was lamp. I had to go and stand somewhere else for a bit.',
  69: 'His second word was left. It was left, too.',
  71: 'I have stopped writing the other one. He is Odo. I have been called worse.',
  73: 'That leaves me without a name. It is like the ladder. You notice how light you are on the stairs.',
  75: 'The big one asked who goes there. We all looked at each other.',
  77: 'Some of them went back down. They got as far as the window and stayed.',
  79: 'The soldiers play cards. They have no cards. One of them cheats.',
  81: 'Odo does the lamps on the left and I do the right. We are done by noon. There is no noon.',
  83: 'Pim asked what is at the top. A lamp, I said, probably. She asked who lights it.',
  85: 'The big one let her pat it.',
  87: 'Somebody new came up today. Good boots. They fight like they are late for something.',
  89: 'I would have said hello. I am told we are a lot to meet on a staircase.',
  91: 'You are quick, whoever you are. We can hear you two floors down. Mind the third step.',
  93: 'If you turned wrong on the way here, one of yours is with us now. It is doing fine. It has your walk.',
  95: 'I told the big one what you look like, so it would not be rude.',
  97: 'We can see the top from here. The lamp is out.',
  99: 'I am not sure it should be me who lights it. I have written that down, and I have the match in my hand.',
  100: 'It is lit. Go home by the good way. If my wife waves, wave.',
};
// (what he writes at the second fork: where the wrong way is, always true, or that there is none)
const AP_MARKS = {
  bad: ['Not the {d} one. I went and looked so you don’t have to.', 'The {d} way smells of fresh bread. Nobody bakes on that side.', 'Somebody who isn’t me has swept the {d} path. Leave it.', 'I count my steps. On the {d} way I counted somebody else’s.',
    'The {d} one looks the nicest. That is how it got me.', 'He came out of the {d} way this morning, whistling. I don’t whistle.', 'My chalk won’t write on the {d} wall. I would listen to the chalk.', 'I waved down the {d} way. I waved back.'],
  ok: { 2: ['Both ways are fine here. I checked.', 'Nothing wrong with either of these. I did look.', 'Left or right, please yourself. They are both good.'], 3: ['All three are fine. I checked twice.', 'Nothing wrong on this floor. Take the one you like.', 'Three good ways. I had to sit down.'] },
};
const apWhere = (i, n) => (i === 0 ? 'left' : i === n - 1 ? 'right' : 'middle');
function apNote(Rf) {
  const pt = Rf.pt; if (!pt || pt.fight || Rf.ph) return ''; const r = pt.at, L = pt.row[r];
  if (r === 0) return AP_STORY[Rf.floor] || ''; if (!L || pt.pick[r] != null) return '';
  const bad = L.findIndex(o => o.k === 'wrong'), S = bad >= 0 ? AP_MARKS.bad : AP_MARKS.ok[L.length]; return S[pt.s % S.length].replace('{d}', apWhere(bad, L.length));
}

// ---- THE PLAN OF A FLOOR
function apFork(f, n, wrong) {
  const has = { ...AP.odds }; if (f < AP.goldFrom) delete has.gold; const out = [];
  while (out.length < n) { let r = Math.random() * Object.values(has).reduce((a, b) => a + b, 0), k = null; for (const q in has) { k = q; if ((r -= has[q]) < 0) break; } delete has[k]; out.push({ k }); }
  if (!out.some(o => ['foes', 'elite', 'gold'].includes(o.k))) out[randi(0, n - 1)] = { k: Math.random() < 0.5 ? 'foes' : 'elite' };   // (never a fork with no fight at all)
  if (wrong) { const left = ['bless', 'spring', 'cache'].filter(k => !out.some(o => o.k === k)); out[randi(0, n - 1)] = { k: 'wrong', as: pick(left) }; }
  return out;
}
function apPlan(f) {
  const n = () => (Math.random() < AP.three ? 3 : 2), boss = towerBoss(f), row = [apFork(f, n(), false)];
  if (!boss) row.push(apFork(f, f < AP.wrongFrom ? 2 : n(), f === AP.wrongFrom || (f > AP.wrongFrom && Math.random() < AP.wrong)));
  return { row, pick: [], at: 0, fight: null, n: null, s: randi(0, 997) };
}

// ---- THE MAP: rooms in tiles, foot of the floor at the bottom
const apRow = (cnt, r) => { const top = r === cnt.length - 1, C = AP.cols[cnt[r]], y0 = top ? AP.top : AP.low; return { L: { x0: AP.land.x0, x1: AP.land.x1, y0: y0 + 16, y1: y0 + 20 + (r === 0 ? 1 : 0) }, rooms: C.x.map(x => ({ x0: x, x1: x + C.w - 1, y0, y1: y0 + AP.rh - 1, c: x + C.w / 2 })) }; };
const apCnt = pt => pt.row.map(q => q.length);
const apRows = pt => { const cnt = apCnt(pt); return cnt.map((n, r) => apRow(cnt, r)); };
function apMap(cnt) {
  const key = cnt.join(); if (AP.maps[key]) return AP.maps[key]; const W = AP.W, R = cnt.map((n, r) => apRow(cnt, r)), h = R[0].L.y1 + 11,   // (room below, so you start in the middle of the screen, clear of the note and the skill bar)
     solid = new Uint8Array(W * h).fill(1), cut = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) solid[y * W + x] = 0; };
  const H = AP.hall; cut(H.x0, H.y0, H.x1, H.y1);
  R.forEach((Q, r) => { cut(Q.L.x0, Q.L.y0, Q.L.x1, Q.L.y1); for (const q of Q.rooms) { cut(q.x0, q.y0, q.x1, q.y1); const up = r === R.length - 1 ? H.y1 : R[r + 1].L.y1; cut(q.c - 2, up + 1, q.c + 1, q.y0 - 1); cut(q.c - 2, q.y1 + 1, q.c + 1, Q.L.y0 - 1); } });
  const M0 = evilCourtMap(); return (AP.maps[key] = Object.assign({}, M0, { w: W, h, solid, reach: solid.map(v => (v ? 0 : 1)), ground: new Uint8Array(W * h), overlay: null, objB: [], objA: [] }));
}
// the picture: the hall as it is, and below it rooms laid out of the hall's own stones (floor, wall pieces, edges, carpet), in its chapter's colour
function apPic(src, cnt, P) {
  const key = [P.i, P.hue, P.s, cnt].join('|'); if (AP.key === key) return AP.cv;
  const M = apMap(cnt), S = T, c = document.createElement('canvas'); c.width = M.w * S; c.height = M.h * S; const g = c.getContext('2d'), R = cnt.map((n, r) => apRow(cnt, r)); let sd = P.s * 7919 + 13; const rnd = n => { sd = (sd * 1103515245 + 12345) & 0x7fffffff; return (sd >> 8) % n; };
  g.imageSmoothingEnabled = false; g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, AP.ox * S, 0);
  const cp = (sx, sy, w, h, x, y) => g.drawImage(src, sx, sy, w, h, x, y, w, h);
  const floor = (x, y, w, h) => { for (let yy = 0; yy < h; yy += 48) for (let xx = 0; xx < w; xx += 32) { const ww = Math.min(32, w - xx), hh = Math.min(48, h - yy); cp(112 + 32 * rnd(10), 192, ww, hh, x + xx, y + yy); } };
  // pieces of the back wall, 72 px tall: pillar, window, banners
  const PC = { P: [[112, 16], [160, 16], [224, 16], [304, 16], [368, 16], [416, 16]], W: [[128, 32], [384, 32]], B: [[48, 64], [432, 64]], b: [[176, 48], [320, 48]] };
  const RUN = { 48: 'WP', '48r': 'PW', 80: 'BP', '80r': 'PB', 96: 'PBP', 128: 'PbbP', 224: 'PBPWPBP' };
  const wall = (x, y, w, right) => { let at = x; for (const k of RUN[(right && RUN[w + 'r']) ? w + 'r' : w] || '') { const q = PC[k][rnd(PC[k].length)]; cp(q[0], 64, q[1], 72, at, y - 72); at += q[1]; } };
  const area = (q, ways, downs) => {
    const x = q.x0 * S, y = q.y0 * S, w = (q.x1 - q.x0 + 1) * S, h = (q.y1 - q.y0 + 1) * S; floor(x, y, w, h);
    let at = x; for (const W2 of [...ways.map(v => (v - 2) * S), x + w]) { if (W2 > at) wall(at, y, W2 - at, at !== x && W2 === x + w); at = W2 + 64; }
    for (let yy = -64; yy < h; yy += 32) { const hh = Math.min(32, h - yy), sy = 176 + 32 * rnd(4); cp(40, sy, 8, hh, x - 8, y + yy); cp(496, sy, 8, hh, x + w, y + yy); }
    for (let xx = -8; xx < w + 8; xx += 32) cp(80 + 32 * rnd(8), 368, Math.min(32, w + 8 - xx), 10, x + xx, y + h);
    if (P.carpet !== 0 && h > 100) cp(176 + 16 * rnd(4), 240 + 16 * rnd(2), 96, 64, x + w / 2 - 48, y + h / 2 - 32);
    for (const v of downs) void v;
  };
  const way = (cx, yTop, yBot) => { const x = (cx - 2) * S; floor(x, yTop, 64, yBot - yTop); for (let yy = yTop + 10; yy < yBot - 72; yy += 16) { cp(40, 192, 8, Math.min(16, yBot - 72 - yy), x - 8, yy); cp(496, 192, 8, Math.min(16, yBot - 72 - yy), x + 64, yy); } g.fillStyle = 'rgba(8,4,18,0.28)'; g.fillRect(x, yBot - 72, 64, 72); };
  R.forEach((Q, r) => { area(Q.L, Q.rooms.map(q => q.c), []); for (const q of Q.rooms) area(q, [q.c], [q.c]); });
  R.forEach((Q, r) => { for (const q of Q.rooms) { way(q.c, (q.y1 + 1) * S, Q.L.y0 * S); way(q.c, ((r === R.length - 1 ? AP.hall.y1 : R[r + 1].L.y1) + 1) * S, q.y0 * S); } });
  if (AP.hue[P.hue]) { g.globalCompositeOperation = 'color'; g.globalAlpha = 0.3; g.fillStyle = AP.hue[P.hue]; g.fillRect(0, 0, c.width, c.height); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  AP.key = key; AP.cv = c; return c;
}
const apSrc = i => { const im = img(AB_HALL.src(i)); return im && im.complete && im.naturalWidth ? im : null; };
function apDress(w, i, P) {
  const M = apMap(P.cnt), R0 = apRow(P.cnt, 0); w.map = M; w.bounds = { x0: 0, y0: 0, x1: M.w * T, y1: M.h * T }; w.objects = []; w._grid = null; w.abLook = 'p'; w.apKey = [i, P.hue, P.s].join(); const key = w.apKey, wall = blockedFn(w);
  w.blocked = (x, y, a) => wall(x, y, a) || apBarred(w, x, y); w.tileSolid = (x, y) => mapSolidAt(M, x, y); w.apStart = { x: AP.W * T / 2, y: R0.L.y1 * T - 4 };
  const src = apSrc(i); if (src) { w.bg = apPic(src, P.cnt, P); return; }
  const c = document.createElement('canvas'); c.width = M.w * T; c.height = M.h * T; const g = c.getContext('2d'); g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#343044'; for (let k = 0; k < M.solid.length; k++) if (!M.solid[k]) g.fillRect((k % M.w) * T, Math.floor(k / M.w) * T, T, T); w.bg = c;
  img(AB_HALL.src(i)).addEventListener('load', () => { const s = apSrc(i); if (s && w.apKey === key && w.abLook === 'p') w.bg = apPic(s, P.cnt, P); }, { once: true });
}
{ const base = abDress; abDress = (w, i) => { w.apStart = null; w.apKey = ''; const r = base(w, i); w.bounds = { x0: 0, y0: 0, x1: w.map.w * T, y1: w.map.h * T }; return r; }; }
{ const base = netGuestWorld; netGuestWorld = (game, T2) => { const w = base(game, T2); if (w && T2 && T2.r && T2.r.abP) apDress(w, T2.r.abHall, T2.r.abP); return w; }; }
{ const base = towerFloor; towerFloor = (game, w) => {
  const Rf = w.rift, i = abLook(Rf.floor), pt = Rf.pt = apPlan(Rf.floor), P = { cnt: apCnt(pt), i, hue: Math.floor((Rf.floor - 1) / 10) % AP.hue.length, s: pt.s }; Rf.sh = 0; Rf.sa = null; Rf.other = null; Rf.offer = null;
  apDress(w, i, P); w.netRecipe = Object.assign({}, w.netRecipe, { abHall: i, abP: P }); if (game.net) game.net.wObj = null; abPlace(game, w);
  const A = abOf(game.profile); A.nt = Math.max(A.nt || 0, Rf.floor); return base(game, w);
}; }

// ---- BARS. Below a room they fall once a path of its fork is taken; above it they lift only for the path you took, when it is done
const apLoShut = (pt, r) => pt.pick[r] != null, apHiShut = (pt, r, i) => !(pt.pick[r] === i && pt.at > r) || (r === pt.row.length - 1 && pt.fight === 'hall');
function apBarred(w, x, y) {
  const pt = w.rift && w.rift.pt; if (!pt || w.abLook !== 'p') return false; const ty = Math.floor(y / T), tx = x / T;
  return apRows(pt).some((Q, r) => (ty === Q.rooms[0].y1 + 2 && apLoShut(pt, r) && Q.rooms.some(q => tx > q.c - 2.6 && tx < q.c + 2.6)) || (ty === Q.rooms[0].y0 - 1 && Q.rooms.some((q, i) => tx > q.c - 2.6 && tx < q.c + 2.6 && apHiShut(pt, r, i))));
}
const apPx = q => ({ x0: q.x0 * T, y0: q.y0 * T, x1: (q.x1 + 1) * T, y1: (q.y1 + 1) * T });
// where this fight is: the room you chose, or the hall
function apArea(w) { const pt = w.rift && w.rift.pt; if (!pt || !pt.fight) return null; if (pt.fight === 'hall') return apPx(AP.hall); const r = pt.at; return apPx(apRows(pt)[r].rooms[pt.pick[r]]); }
const apInRoom = w => { const pt = w && w.rift && w.rift.pt; return !!pt && pt.fight === 'room'; };
const apKindNow = (w, K) => { const pt = w && w.rift && w.rift.pt; return pt && pt.fight === 'room' && pt.do === 'elite' ? Object.assign({}, TOWER_KINDS.horde, { elite: 1, waves: 1 }) : pt && pt.fight === 'room' ? Object.assign({}, K, { waves: 1 }) : K; };
// a spot for the next foe: in this room, not on top of you
function apSpot(w, k) { const A = apArea(w); if (!A) return null; const p = w.player; for (let j = 0; j < 12; j++) { const x = rand(A.x0 + 14, A.x1 - 14), y = rand(A.y0 + 22, A.y1 - 8); if (k > 25 || Math.hypot(x - p.x, y - p.y) > 58) return { x, y }; } return { x: (A.x0 + A.x1) / 2, y: A.y0 + 26 }; }

// ---- WALKING
const apHeroes = w => w.actors.filter(a => a.kind === 'player' && a.team === w.player.team && !a.dead);
function apPull(game, w, hero, A) {   // (friends, dogs and summons come in with whoever steps in first, before the bars fall)
  for (const a of w.actors) if (a !== hero && !a.dead && a.team === w.player.team && !(a.x > A.x0 && a.x < A.x1 && a.y > A.y0 && a.y < A.y1)) {
    a.x = clamp(hero.x + rand(-20, 20), A.x0 + 10, A.x1 - 10); a.y = clamp(hero.y + rand(0, 8), A.y0 + 10, A.y1 - 4); a.vx = a.vy = 0; if (a.netGid && game.net) { const G = game.net.guests && game.net.guests[a.netGid]; if (G) { G.prj = (G.prj || 0) + 1; G.pAt = 0; } } }
}
function apFight(w, where, n, what) { const Rf = w.rift, pt = Rf.pt; pt.fight = where; pt.do = what || ''; Rf.left = Math.max(0, Math.round(n)); Rf.total = null; Rf.wave = 0; Rf.waveLeft = 0; Rf.spawnT = 350; }
function apTake(game, w, r, i, hero) {
  const Rf = w.rift, pt = Rf.pt, q = apRows(pt)[r].rooms[i], A = apPx(q), o = pt.row[r][i], cx = (A.x0 + A.x1) / 2, cy = (A.y0 + A.y1) / 2, more = 1 + 0.5 * netDunHere(game).length; pt.pick[r] = i; apPull(game, w, hero, A); try { SFX.open && SFX.open(); } catch (e) {}
  if (o.k === 'foes') apFight(w, 'room', Math.max(4, pt.n * AP.room), 'foes');
  else if (o.k === 'elite') apFight(w, 'room', AP.elites * more, 'elite');
  else if (o.k === 'gold') { apFight(w, 'room', 3 * more, 'foes'); const m = makeMonster(pick(w.tplan.cast), towerRank(Rf.floor), cx, cy - 20), k = 1 + Rf.floor * TOWER.hpStep; m.maxHp = m.hp = Math.round(m.maxHp * k); m.atk *= 1 + Rf.floor * TOWER.atkStep; towerGild(w, m); m.home = { x: cx, y: cy - 20 }; m.aggro = true; w.actors.push(m); }
  else if (o.k === 'wrong') { apFight(w, 'room', 0, 'wrong'); apOther(game, w, cx, cy - 26); }
  else { if (o.k === 'bless') { Rf.sh = 1; Rf.sa = { x: cx, y: cy }; Rf.offer = null; } pt.at = r + 1; apRowDone(w); }
}
const apRowDone = w => { const pt = w.rift.pt; pt.fight = null; pt.do = ''; w.rift.left = 0; w.rift.waveLeft = 0; };
// THE OTHER YOU: your hero in shadow, with three times your health, attack and defence (never less health than a Warden of this floor) and your cards
function apOther(game, w, x, y) {
  const p = w.player, pr = game.profile, Rf = w.rift, f = Rf.floor, sp = pick(w.tplan.cast), m = makeMonster(sp, towerRank(f), x, y), warden = Math.max(...w.tplan.cast.map(id => SPECIES[id].hp)) * (1 + f * TOWER.hpStep) * TOWER.bossHp;
  const name = `The Other ${(typeof rkName === 'function' && rkName(pr)) || 'You'}`; m.elite = null; m.eliteRoll = true; m.foeRole = null; m.passives = {};
  m.maxHp = m.hp = Math.round(Math.max(p.maxHp * AP.other, warden)); m.atk = p.atk * AP.other; m.def = (p.def || 0) * AP.other; Object.assign(m, { boss: true, other: true, heavy: true, shiny: false, scale: TOWER.bossScale, label: name, h: 30, home: { x, y }, dir: 2, aggro: true });
  let L = []; try { L = rkCardsNow(pr).flatMap(q => (Array.isArray(q.f) ? q.f : [q])).filter(q => q && SPECIES[q.s] && SPECIES[q.s].spell).slice(0, 2).map(q => ({ sp: q.s, tier: clamp(q.t | 0, 0, 9) })); } catch (e) {} abBossCards(m, L); m.label = name; if (m.ai) m.ai.cast = rand(3000, 4500);
  const look = Object.assign({}, pr.look || {}); delete look.name; delete look.title; Rf.other = { name, cls: pr.cls, look }; w.actors.push(m); w.rings.push({ x, y, r: 34, t: 0, col: '#8a6ad8' }); game.toast('The wrong way. It looks like you, and it is three times as strong', '#c8a0ff');
}
{ const base = drawActor; drawActor = (a, now, ...r) => {
  const H = a && a.kind === 'monster' && window.GAME && GAME.world && GAME.world.rift && GAME.world.rift.other; if (!H || a.label !== H.name) return base(a, now, ...r);
  const k = a.dead ? Math.max(0, 1 - (a.t || 0) / 700) : a.alpha == null ? 1 : a.alpha, an = a.dead ? 'idle' : ({ move: 'walk', run: 'walk' })[a.anim] || a.anim || 'idle';
  swShade(a.x, a.y, 15, 5.5, 0.34 * k); ctx.save(); ctx.globalAlpha *= k; ctx.filter = a.flash > 0 || a.hurtT > 0 ? 'brightness(1.5)' : 'saturate(0.35) brightness(0.5) hue-rotate(-10deg) drop-shadow(0 0 2px #a07af0)'; drawPlayerPreview(H.cls, H.look, null, an, a.dir || 0, a.x, a.y - (a.z || 0), 1.45, now); ctx.restore();
}; }
// one tick of the walk; false: a fight is on, and tower.js runs it
function apStep(game, w, dt) {
  const Rf = w.rift, pt = Rf.pt; if (!pt) return false; if (pt.n == null) { pt.n = Rf.left; Rf.left = 0; } Rf.t = (Rf.t || 0) + dt; apRooms(game, w, dt); if (pt.fight || Rf.gap > 0) return false; if (pt.over) return true;
  const R = apRows(pt), H = apHeroes(w);
  if (pt.at >= R.length) { const h = H.find(a => a.y < AP.hall.y1 * T); if (h) { const A = apPx(AP.hall), B = towerBoss(Rf.floor); apPull(game, w, h, A); apFight(w, 'hall', B ? pt.n : Math.max(4, pt.n * AP.hallShare), 'hall'); try { SFX.open && SFX.open(); } catch (e) {} } return true; }
  if (pt.pick[pt.at] == null) for (const h of H) { const i = R[pt.at].rooms.findIndex(q => h.x > q.x0 * T && h.x < (q.x1 + 1) * T && h.y > q.y0 * T && h.y < q.y1 * T); if (i >= 0) { apTake(game, w, pt.at, i, h); break; } }
  return true;
}
// a fight is won: a room opens its way out, the hall ends the floor (true: it was a room)
function apWon(game, w) { const pt = w.rift.pt; if (!pt || pt.fight !== 'room') { if (pt) { pt.fight = null; pt.over = true; } return false; } pt.at++; apRowDone(w); try { SFX.open && SFX.open(); } catch (e) {} game.save(); return true; }
// what the kind rooms do while you stand in them
function apRooms(game, w, dt) {
  const Rf = w.rift, pt = Rf.pt, R = apRows(pt);
  pt.row.forEach((L, r) => { const i = pt.pick[r]; if (i == null) return; const o = L[i], q = R[r].rooms[i], cx = q.c * T, cy = (q.y0 + q.y1 + 1) / 2 * T;
    if (o.k === 'spring' && !o.done) for (const h of apHeroes(w)) if (Math.hypot(h.x - cx, (h.y - cy) * 1.6) < 62) { h.hp = Math.min(h.maxHp, h.hp + h.maxHp * AP.spring * dt / 1000); if (h.maxMp) h.mp = Math.min(h.maxMp, h.mp + h.maxMp * AP.spring * dt / 1000); }
    if (o.k === 'cache' && !o.done && apHeroes(w).some(h => Math.hypot(h.x - cx, h.y - cy) < 34)) { o.done = 1; const n = AP.cache * abMul(Rf.floor) * (abHas(w, 'twin') ? 2 : 1); abGain(game, n); Rf.shF = (Rf.shF || 0) + n; Rf.shAll = (Rf.shAll || 0) + n; for (const G of netDunHere(game)) G.rw.push({ n: ++G.rwSeq, k: 'dungeon', v: { kind: 'absh', n } }); abFly(w, { x: cx, y: cy }, 7); floatText(w, cx, cy - 34, `+${n} SHARDS`, '#e0c8ff', 9); abChime(); }
  });
  if (Rf.sh && Rf.sa) for (const p of apHeroes(w)) { const dx = p.x - Rf.sa.x, dy = (p.y - Rf.sa.y + 3) * 1.7, d = Math.hypot(dx, dy); if (d < 20) { const k = 20 / (d || 1); p.x = Rf.sa.x + (d ? dx : 0) * k; p.y = Rf.sa.y - 3 + (d ? dy : 1) * k / 1.7; } }
  if (Rf.sh === 1 && Rf.sa && typeof AUTO === 'object' && AUTO.on && !game.menu && Math.hypot(w.player.x - Rf.sa.x, w.player.y - Rf.sa.y) < AB.reach) abBless(game, w, pick(Rf.offer || abOffer(w)));
}
// ---- AUTO walks it too: a blessing, shards or a spring when there is one, else a fight; it reads Odo's note four times in five
function apAutoPick(w, r) {
  const pt = w.rift.pt, L = pt.row[r]; pt.au = pt.au || []; if (pt.au[r] != null) return pt.au[r]; const hurt = w.player.hp < w.player.maxHp * 0.6, wise = Math.random() < 0.8;
  const v = o => { const k = o.k === 'wrong' ? (wise ? 'no' : o.as) : o.k; return ({ no: -9, spring: hurt ? 9 : 1, bless: 5, cache: 4, elite: hurt ? 0 : 3, foes: 2, gold: hurt ? -1 : 2.5 })[k] + Math.random() * 2; };
  return (pt.au[r] = L.map((o, i) => [v(o), i]).sort((a, b) => b[0] - a[0])[0][1]);
}
{ const base = autoRoam; autoRoam = (w, p, dt) => {
  const Rf = w.rift, pt = Rf && Rf.pt; if (!pt || Rf.ph || pt.fight || pt.over || w.abLook !== 'p') return base(w, p, dt); const R = apRows(pt), r = pt.at; let G;
  if (r > 0) { const o = pt.row[r - 1][pt.pick[r - 1]], q = R[r - 1].rooms[pt.pick[r - 1]], c = { x: q.c * T, y: (q.y0 + q.y1 + 1) / 2 * T }; if ((o.k === 'cache' && !o.done) || (o.k === 'bless' && Rf.sh === 1)) G = { x: c.x, y: c.y + 26 }; else if (o.k === 'spring' && p.hp < p.maxHp * 0.95) { if (Math.hypot(p.x - c.x, p.y - c.y) < 40) return null; G = c; } }
  if (!G) { const q = r < R.length ? R[r].rooms[apAutoPick(w, r)] : null; G = q ? { x: q.c * T, y: (q.y1 - 2) * T } : { x: AP.W * T / 2, y: (AP.hall.y1 - 3) * T }; }
  return invPathDir(w, p, G, AUTO.R.D);
}; }

// ---- WHAT YOU SEE: the bars, a lamp by each way, what stands in the rooms, and each path's sign
function apLamp(x, y, lit, now) {
  const r = objRec('020', lit ? Math.floor(now / 160) % 3 : 0) || objRec('020', 0); if (!r) return; swShade(x, y - 1, 8, 3);
  const cut = lit ? 0 : Math.round(r[3] * 0.52); ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(img(D.objects.img), r[0], r[1] + cut, r[2], r[3] - cut, Math.round(x - r[2] / 2), Math.round(y - r[3] + cut), r[2], r[3] - cut); ctx.restore();
}
function apBars(cx, y) {   // (iron bars across a way, in whole pixels, in the hall's dark stone colours)
  const x0 = cx * T - 32, h = 34; for (let i = 0; i < 8; i++) { const x = x0 + 3 + i * 8; ctx.fillStyle = '#0c0a14'; ctx.fillRect(x - 1, y - h - 1, 5, h + 1); ctx.fillStyle = '#4a4660'; ctx.fillRect(x, y - h, 3, h); ctx.fillStyle = '#8e88ac'; ctx.fillRect(x, y - h, 1, h - 1); ctx.fillStyle = '#0c0a14'; ctx.fillRect(x, y - h - 3, 3, 3); ctx.fillStyle = '#8e88ac'; ctx.fillRect(x + 1, y - h - 2, 1, 2); }
  for (const yy of [y - h + 6, y - 9]) { ctx.fillStyle = '#0c0a14'; ctx.fillRect(x0, yy - 1, 64, 5); ctx.fillStyle = '#5a5674'; ctx.fillRect(x0, yy, 64, 3); ctx.fillStyle = '#9a94b8'; ctx.fillRect(x0, yy, 64, 1); }
}
function apItems(w, now, items) {
  const Rf = w.rift, pt = Rf.pt; if (!pt || w.abLook !== 'p') return; const R = apRows(pt), p = w.player;
  R.forEach((Q, r) => Q.rooms.forEach((q, i) => {
    const o = pt.row[r][i], took = pt.pick[r] === i, look = o.k === 'wrong' ? (pt.pick[r] === i ? '' : o.as) : o.k, cx = q.c * T, cy = (q.y0 + q.y1 + 1) / 2 * T, yL = (q.y1 + 3) * T - 2, yH = q.y0 * T - 1, lit = !(o.k === 'wrong' && Rf.floor <= AP.lampTill), ly = Q.L.y0 * T + 12;
    if (Math.abs(cy - p.y) > 420) return;
    if (apLoShut(pt, r)) items.push({ y: yL, draw: () => apBars(q.c, yL) }); if (apHiShut(pt, r, i)) items.push({ y: yH, draw: () => apBars(q.c, yH) });
    items.push({ y: ly, draw: () => apLamp(cx + 42, ly, lit, now) }); if (lit) swGlow(w, cx + 42, ly - 20, 46, '#ffb860', 0.16);
    if (look === 'bless' && !(took && Rf.sh)) items.push({ y: cy, draw: () => { swShade(cx, cy - 2, 17, 6); swObj('039', 0, cx, cy, 0.62, 1); } });
    if (look === 'spring') items.push({ y: cy - 40, draw: () => drawSpringPond({ x: cx, y: cy, t: 1e6, dur: 1e9 }, now) });
    if (look === 'cache') items.push({ y: cy, draw: () => { swShade(cx, cy - 1, 11, 4); swObj('003', o.done ? 1 : 0, cx, cy, 1.4, 1); } });
    if (r === pt.at && pt.pick[r] == null && !pt.fight) { const K = AP_KIND[o.k === 'wrong' ? o.as : o.k]; items.push({ y: Q.L.y0 * T, draw: () => worldTagLate(w, [[K[0], K[2], 8.5], [K[1], '#e8e0f8', 7]], cx, Q.L.y0 * T - 22) }); }
  }));
}
{ const base = drawSideShrines; drawSideShrines = (w, now, items) => { const r = base(w, now, items); if (abIn(w)) try { apItems(w, now, items); } catch (e) { if (!AP.warned) { AP.warned = true; AB.err = String(e && e.stack || e); console.warn('abyss path', e); } } return r; }; }
// Odo's note, a dark slip low on the screen while you walk (under the hero, clear of the paths' signs)
{ const base = abOverlay; abOverlay = (w, now) => {
  base(w, now); const Rf = w.rift, s = Rf && w.abLook === 'p' && !w.player.dead ? apNote(Rf) : ''; const N = AP.note || (AP.note = {}); if (N.s !== s) { N.s = s; N.at = performance.now(); N.L = s ? wrap(s, 268, 8.5) : []; } if (!s) return;
  const a = Math.min(1, (performance.now() - N.at) / 500), h = 15 + N.L.length * 11, y = 277 - h, W = Math.max(90, ...N.L.map(q => textW(q, 8.5))) + 22; ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(20,14,30,0.9)'; rrect(ctx, VW / 2 - W / 2, y, W, h, 4); ctx.fill(); ctx.strokeStyle = 'rgba(255,208,120,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, VW / 2 - W / 2 + 0.4, y + 0.4, W - 0.8, h - 0.8, 4); ctx.stroke();
  text('Odo’s note', VW / 2, y + 7, '#ffcf80', 7); N.L.forEach((q, i) => text(q, VW / 2, y + 18 + i * 11, '#fff6e4', 8.5)); ctx.restore();
}; }

// ---- ODO'S NOTES, to read again (the tower's menu)
const apNotes = pr => { const top = Math.max(abOf(pr).nt || 0, towerOf(pr).best || 0); return Object.keys(AP_STORY).map(Number).filter(f => f <= top); };
MAIN_MENU_UPDATE.abnotes = (game, m) => { const L = apNotes(game.profile), nav = panelNav(m, L.length, 0); if (nav.back) game.openMenu(towerMenu()); };
MAIN_MENU_DRAW.abnotes = (game, m, now) => { const L = apNotes(game.profile), f = L[m.cur]; panelMenu(m, { title: 'ODO’S NOTES', rows: L.map(n => ({ icon: ITEM2_BASE + 1026, name: `Floor ${n}`, sub: AP_STORY[n].length > 74 ? AP_STORY[n].slice(0, 71).replace(/\s\S*$/, '') + '…' : AP_STORY[n], right: '', col: '#ffe0a8' })), empty: 'You have found none yet', info: f ? AP_STORY[f] : '', keys: '↑↓ read · Esc back' }, now); };

;
//# sourceMappingURL=zch_48.js.map
