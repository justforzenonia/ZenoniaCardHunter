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
