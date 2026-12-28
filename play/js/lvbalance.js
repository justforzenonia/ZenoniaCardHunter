'use strict';
// LEVEL CARD BALANCE (2026-12-03, the user: "the level cards abilites dont seem good remember these cards are hard to obtain",
// then BUILD IT on the plan). Measured before: a new Fallen Goddess did about 2 damage a second against an ordinary SSS card's 22,
// stayed below it until level 10 (~3,500 kills), and the free Thank You card beat every hard one. Now, for every level card but
// the Goddess's Heart (never cast):
//   1. TOP RANK FROM LEVEL 1, AND A REAL ULTIMATE. A card's whole cast is set from a damage-per-second goal (LVB.dps, in ordinary
//      SSS cards' worth: an SSS spell's power over its cooldown, measured at load), times the cast's cycle (its cooldown; the
//      Armoury's open time too). Rare cards: about two SSS spells' worth at level 1, +9% a level to level 10 (1.8x), then +5% of
//      the start every level for ever. Thank You: the same since 2026-12-24. The steps a card wakes
//      share that damage out (LVB_S: what a cast's shares add up to), so a new step adds variety, not a sudden jump.
//   2. EVERY STEP BY LEVEL 5. The old wake levels 1/3/5/7/8/10 become 1/2/3/4/5/5 (lvEff gives a card's casts the old level they
//      used to need: 1, 3, 5, 7, then level + 5), and the lists on the cards say so.
//   3. AN ALWAYS-ON BONUS while the card sits in the level slot (LVB.bonus; the first line of the card's list).
// Loaded last (boot.js), after every level-card file.
const LVB = {
  dps: { dark: 2.05, holy: 1.85, twilight: 2.3, star: 2.0, moon: 2.0, portrait: 2.0, armoury: 2.0, chain: 2.0, thanks: 2.0 },   // (thanks: 0.68 until 2026-12-24, the user: "garbage stats its a level card"; as strong as the others now, on a full letter)
  grow: L => (L <= 10 ? 1 + 0.09 * (L - 1) : 1.81 + 0.05 * (L - 10)),
  bonus: {
    dark: ['Life drink', 'always on: 4% of the damage you deal heals you'],
    holy: ['Grace', 'always on: you heal 1% of your HP every 2 s'],
    twilight: ['Dusk toll', 'always on: +1 Soul for every foe you defeat'],
    star: ['Starlight aim', 'always on: +8 critical chance'],
    moon: ['Moon shield', 'always on: you take 10% less damage'],
    portrait: ['Collector', 'always on: +10% card drops'],
    armoury: ['Royal arms', 'always on: +10% attack'],
    thanks: ['Warm fuzzies', 'always on: +5% attack, +5% health and +5 critical chance'],
  },
  // (what a card's own bonus adds on top of the goal: the Star's 1% a point of Ascension, to +50%. This file sets the power afresh, so
  // starmoon.js's own line was lost, 2026-12-27)
  extra: { star: () => 1 + Math.min(50, (window.GAME && GAME.profile && GAME.profile.asc && GAME.profile.asc.lv) || 0) / 100 },
  ref: 0,
};
// the old wake level a step at real level L reaches: 1 -> 1, 2 -> 3, 3 -> 5, 4 -> 7, then L + 5 (5 -> 10: the tendrils and the finales)
const lvEff = L => (L <= 1 ? 1 : L === 2 ? 3 : L === 3 ? 5 : L === 4 ? 7 : L + 5);
const lvNewLv = old => (old <= 1 ? 1 : old <= 3 ? 2 : old <= 5 ? 3 : old <= 7 ? 4 : 5);
const lvbTheme = pr => { const c = typeof lvCard === 'function' ? lvCard(pr) : null; return c ? hsTheme(c) : null; };
// an ordinary SSS spell's power per second (the Puddle Slime's card at the top rank), measured once the cards are known
function lvbRef() {
  if (LVB.ref) return LVB.ref;
  try { const s = cardSpell({ uid: 'lvb', sp: '006', tier: 9 }); if (s && s.power && s.cd) LVB.ref = s.power / (s.cd / 1000); } catch (e) {}
  return LVB.ref || 21.8;
}
// ---- 1. what each card's cast adds up to, from its own list (kept before the lists are moved to the new levels)
const LVB_SETS = {};
for (const th of Object.keys(HS_NAMES)) if (th !== 'heart') LVB_SETS[th] = (HS_POWER_SETS[th] || HS_POWERS).map(r => r.slice());
function LVB_S(th, E) {
  if (th === 'armoury') return 1;   // (the Armoury shares a cast out over its weapons itself: invcards.js ivGatesCast)
  if (th === 'chain') return (0.35 + 0.9 * (E >= 10 ? 1 + E * 0.08 : 1)) / 0.6;   // (its finisher: 60% of the goal; the combo is the rest)
  const set = LVB_SETS[th === 'twilight' ? 'dark' : th] || LVB_SETS.dark;
  let t = 0;
  for (const [lv, , , sh, hits] of set) { if (E < lv) continue; const v = typeof sh === 'function' ? sh(E) : sh; if (v) t += v * (lv === 8 && (th === 'dark' || th === 'holy' || th === 'twilight') ? 1 : hits); }
  return Math.max(0.3, th === 'twilight' ? t * 1.4 : t);
}
{
  const base = cardSpell;
  cardSpell = c => {
    if (!c || !c.hl || hsTheme(c) === 'heart') return base(c);
    const th = hsTheme(c), L = c.hl.lv || 1, E = lvEff(L), s = base(Object.assign({}, c, { tier: 9 }));
    if (!s) return s;
    s.hlvShown = L; s.hlv = E;
    const cycle = s.cd + (th === 'armoury' && typeof IVG === 'object' ? IVG.openMs(L) : 0);
    s.power = Math.max(1, Math.round(lvbRef() * (LVB.dps[th] || 2) * LVB.grow(L) * (LVB.extra[th] ? LVB.extra[th]() : 1) * cycle / 1000 / LVB_S(th, E)));
    return s;
  };
}
// the cast's banner and cut-in name the card's own level, not the step level its casts use
{
  const base = castSpell;
  castSpell = (world, a, sp, ...rest) => {
    const r = base(world, a, sp, ...rest);
    if (sp && sp.hlvShown && sp.hlvShown !== sp.hlv) {
      const N = world.spellName; if (N && typeof N.str === 'string') N.str = N.str.replace(`LV ${sp.hlv}`, `LV ${sp.hlvShown}`);
      if (typeof LCAST === 'object' && LCAST.cut0 && LCAST.cut0.L === sp.hlv) LCAST.cut0.L = sp.hlvShown;
    }
    return r;
  };
}
// ---- 2. the lists on the cards: the new levels (and shares worked out at the step level), the always-on bonus first
for (const th of Object.keys(LVB_SETS)) {
  const rows = LVB_SETS[th].map(([lv, name, what, sh, hits]) => [lvNewLv(lv), name, what, typeof sh === 'function' ? (L => sh(lvEff(L))) : sh, hits]);
  const B = LVB.bonus[th]; if (B) rows.unshift([1, B[0], B[1], null, 0]);
  if (th === 'holy') {
    // (the Holy Goddess's list reads the shared Hollow Eclipse list, renamed step by step: her names line up after the bonus)
    HS_POWER_SETS.holy = rows.map((r, i) => (B && i === 0 ? r : [r[0], HS_POWERS_HOLY[i - (B ? 1 : 0)] ? HS_POWERS_HOLY[i - (B ? 1 : 0)][0] : r[1], HS_POWERS_HOLY[i - (B ? 1 : 0)] && HS_POWERS_HOLY[i - (B ? 1 : 0)][1] || r[2], r[3], r[4]]));
  } else HS_POWER_SETS[th] = rows;
}
HS_LADDER.forEach(r => { r[0] = lvNewLv(r[0]); });
for (const th in HS_LADDERS) if (th !== 'heart') HS_LADDERS[th].forEach(r => { r[0] = lvNewLv(r[0]); });
// (hollowsoul.js reads HS_POWERS_HOLY by step index for the holy card; its list above already carries her names)
{ const base = drawHollowBack; drawHollowBack = (c, ...r) => { if (c && c.hl && c.hl.theme === 'holy') { const keep = HS_POWERS_HOLY.splice(0); try { return base(c, ...r); } finally { HS_POWERS_HOLY.push(...keep); } } return base(c, ...r); }; }
// ---- 3. the always-on bonuses (only the hero this screen plays, only while the card is in the level slot)
const lvbMe = a => !!(a && window.GAME && GAME.world && a === GAME.world.player);
{
  const base = dealDamage;
  dealDamage = (world, att, def, opts) => {
    const th = window.GAME ? lvbTheme(GAME.profile) : null;
    if (th !== 'dark' && th !== 'moon') return base(world, att, def, opts);
    const h0 = def ? def.hp : 0, r = base(world, att, def, opts), lost = def ? h0 - Math.max(0, def.hp) : 0;
    if (lost > 0 && th === 'dark' && lvbMe(att) && !att.dead) att.hp = Math.min(att.maxHp, att.hp + lost * 0.04);
    if (lost > 0 && th === 'moon' && lvbMe(def) && def.hp > 0) def.hp = Math.min(def.maxHp, def.hp + lost * 0.1);
    return r;
  };
}
{
  const base = stepWorld;
  stepWorld = (w, dt, inputFor) => {
    const r = base(w, dt, inputFor), G = window.GAME, p = w.player;
    if (G && w === G.world && p && !p.dead && p.hp < p.maxHp && lvbTheme(G.profile) === 'holy' && (LVB.regT = (LVB.regT || 0) - dt) <= 0) { LVB.regT = 2000; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.01); }
    return r;
  };
}
{
  const base = onMonsterKill;
  onMonsterKill = (game, w, m, ...a) => {
    const r = base(game, w, m, ...a), pr = game.profile, th = lvbTheme(pr);
    if (m && !m.ally && th === 'twilight') pr.souls = (pr.souls || 0) + 1;
    if (m && !m.ally && !m.mimic && th === 'portrait' && Math.random() < CARD_DROP(m.tier || 0) * 0.1) w.drops.push({ kind: 'card', item: makeCard(m.sp, dropRank(m.tier || 0)), x: m.x + rand(-6, 6), y: m.y + rand(-4, 4) });
    return r;
  };
}
{
  const base = profileStats;
  profileStats = pr => {
    const st = base(pr), th = lvbTheme(pr);
    if (th === 'star') st.crit = (st.crit || 0) + 8;
    if (th === 'armoury') st.atk = Math.round(st.atk * 1.1);
    if (th === 'thanks') { st.atk = Math.round(st.atk * 1.05); st.hp = Math.round(st.hp * 1.05); st.crit = (st.crit || 0) + 5; }
    return st;
  };
}
