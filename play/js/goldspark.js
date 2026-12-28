'use strict';
// THE GOLDSPARK SET (2026-12-28, the user: "exclusive spark weapons that enhance the spark slashes damage or effects, make it a full set, we are
// going to need to do some redesign on some already existing gears and just make them all gold"; ABYSS_PLAN.md G1). Six gold pieces sold only on
// the Abyss Tower's merchant floors, for Abyssal Jewels. Their looks are the game's own best pieces in gold (tools/make_abyss_icons.py ->
// assets/icons_gold.png); the weapon is one of your class. A piece is Rank SSS+ and Masterwork (g.gs = 1, g.set = 'gold'), comes locked, and is
// never traded, broken, combined or dyed. What it does for the sparks is read in goldcards.js skMods. The set is kept out of the list of sets
// (not enumerable), so no drop, forge, attune, dye or rival can roll it.
const GOLD_BASE = 30000, GOLD_CELL = { head: 0, body: 1, boots: 2, accessory: 3, trinket: 4, weapon0: 5, weapon1: 6, weapon2: 7, weapon3: 8, shard: 9, jewel: 10 };
const goldIcon = k => GOLD_BASE + GOLD_CELL[k];
D.icons.gold = { img: 'assets/icons_gold.png', frames: Object.values(GOLD_CELL).map(i => [i * 18, 0, 18, 18]) };
{ const base = iconCentered; iconCentered = (kind, idx, ...r) => (kind === 'items' && idx >= GOLD_BASE && idx < GOLD_BASE + 100 ? base('gold', idx - GOLD_BASE, ...r) : base(kind, idx, ...r)); }
{ const base = icon; icon = (kind, idx, x, y, s = 1) => (kind === 'items' && idx >= GOLD_BASE && idx < GOLD_BASE + 100 ? base('gold', idx - GOLD_BASE, x, y, s * 16 / 18) : base(kind, idx, x, y, s)); }
const GSP = {
  col: '#ffd23f', order: ['weapon', 'head', 'body', 'boots', 'accessory', 'trinket'],
  name: { head: 'Goldspark Crown', body: 'Goldspark Plate', boots: 'Goldspark Boots', accessory: 'Goldspark Ring', trinket: 'Goldspark Amulet' },
  fx: {
    weapon: 'Z DAMAGE is 25% stronger',
    head: 'Your spark chain lasts half a second longer',
    body: 'A full Z gives you a shield worth 8% of your HP',
    boots: 'Each spark makes you a little faster, up to 15%',
    accessory: '+12 critical chance while a spark chain is running',
    trinket: 'Your Z is full at 9 sparks, not 10',
  },
  set: ['10% more cuts', 'the cuts leave a golden burn', 'the finisher reaches 4 more foes and hits bosses a third harder'],
};
Object.defineProperty(GEAR_SETS, 'gold', { enumerable: false, value: { name: 'Goldspark', col: GSP.col, steps: [] } });
// (its steps are for the sparks, not passives)
setPassives = pr => {
  const out = [], W = wornSets(pr);
  for (const id in W) GEAR_SET.at.forEach((need, i) => { const p = GEAR_SETS[id] && GEAR_SETS[id].steps[i]; if (p && W[id].n >= need) out.push({ id: p, tier: Math.max(1, W[id].low - 1), mul: 1 }); });
  return out;
};
{ const base = setLine; setLine = (pr, id) => { if (id !== 'gold') return base(pr, id); const n = (wornSets(pr).gold || { n: 0 }).n; return `Goldspark ${n}/6: ${GSP.set.map((s, i) => `${GEAR_SET.at[i]} ${s}${n >= GEAR_SET.at[i] ? ' ✔' : ''}`).join(' · ')}`; }; }
{ const base = gearLines; gearLines = g => (g && g.gs ? [GSP.fx[g.slot], ...base(g)] : base(g)); }
// what a hero wears of it: { weapon: true, …, n } (a broken piece gives nothing till a Smith mends it)
function gsWorn(pr) {
  const out = { n: 0 }; if (!pr || !pr.eq) return out;
  for (const s of GEAR_SLOTS) { const g = (pr.gear || []).find(x => x.uid === pr.eq[s]); if (g && g.gs && !(typeof gearBroken === 'function' && gearBroken(g))) { out[s] = true; out.n++; } }
  return out;
}
const gsHas = (pr, slot) => [...(pr.gear || []), ...((pr.storage || {}).gear || [])].find(g => g && g.gs && g.slot === slot && (slot !== 'weapon' || g.cls === pr.cls));
const gsIcon = (slot, cls) => goldIcon(slot === 'weapon' ? 'weapon' + (Z2_WEAPON_LINE[cls] || 0) : slot);
const gsName = (slot, cls) => GSP.name[slot] || `Goldspark ${CLASSES[cls].weapon}`;
// (2026-12-28, the user: "make those gears the highest you can obtain for that part of the set"): no rolls. A piece carries all six stats, each above
// the best any other piece of its slot can ever reach (measured over 20,000 top rolls, Masterwork, honed, and the special weapons' extra on top:
// a perfect Legend's or Foundry weapon), and four fixed passives at full rank, where others hold three or four at a lower one. Honed
// already, and reforged to +5 with five perfect strikes (townlife.js FORGE), so the Smith can't lift another piece past it.
const GSP_BEST = {
  weapon: { atk: 130, hp: 180, def: 16, crit: 14, mp: 80, spd: 18 }, head: { hp: 235, def: 24, atk: 34, crit: 14, mp: 80, spd: 18 }, body: { hp: 415, def: 34, atk: 34, crit: 14, mp: 80, spd: 18 },
  boots: { spd: 37, def: 16, hp: 180, atk: 34, crit: 14, mp: 80 }, accessory: { crit: 45, mp: 130, hp: 180, atk: 34, def: 16, spd: 18 }, trinket: { atk: 48, mp: 105, hp: 180, crit: 14, def: 16, spd: 18 } };
const GSP_PASS = { weapon: ['brutal', 'frenzy', 'crit', 'vamp'], head: ['hide', 'barrier', 'crit', 'unstop'], body: ['hide', 'barrier', 'thorns', 'vamp'], boots: ['swift', 'evade', 'frenzy', 'unstop'], accessory: ['crit', 'brutal', 'frenzy', 'last'], trinket: ['brutal', 'burst', 'vamp', 'crit'] };
function makeGoldspark(slot, cls) {
  const F = typeof FORGE === 'object' ? FORGE : { max: 5, boost: 0.08 }, sn = typeof rsNow === 'function' ? rsNow() : 0, k = Math.pow(1 + F.boost * 2, F.max) * 1.02 * (1 + sn * AB.renew), st = {}; for (const a in GSP_BEST[slot]) st[a] = Math.ceil(GSP_BEST[slot][a] * k);
  const g = { uid: uid(), slot, tier: 9, stats: st, plus: F.max, q: 3, honed: true, set: 'gold', gs: 1, sn, bonus: GSP_PASS[slot].map(id => ({ id, tier: 9, mul: 1 })), icon: gsIcon(slot, cls), name: gsName(slot, cls) };
  if (slot === 'weapon') { g.look = 9; g.cls = cls; } return g;
}
// (2026-12-28, the user: "the gear is best for the season"): g.sn is the season a piece was made in. A new season's are a step stronger (AB.renew), and
// the Goldsmith lifts an old piece to them: its stats only, so it stays worn, locked and in its place
function gsRenew(game, g) { const N = makeGoldspark(g.slot, g.cls == null ? game.profile.cls : g.cls); Object.assign(g, { stats: N.stats, bonus: N.bonus, sn: N.sn, q: 3, plus: N.plus }); if (game.refreshPlayer) game.refreshPlayer(); return g; }
function gsGive(game, slot) {
  const pr = game.profile, g = makeGoldspark(slot, pr.cls); pr.gear.push(g); pr.gearLock = pr.gearLock || []; pr.gearLock.push(g.uid); return g;
}
// the weapon shines gold in the hand
{ const base = makePlayerActor; makePlayerActor = (profile, ...r) => {
  const a = base(profile, ...r); Object.defineProperty(a, 'skp', { value: profile, writable: true, enumerable: false, configurable: true });
  try { if (a.banks && a.banks.weapon && !a.banks.glow && gsWorn(profile).weapon) a.banks = Object.assign({}, a.banks, { glow: 'sepia(1) saturate(3.2) hue-rotate(-6deg) brightness(1.15) drop-shadow(0 0 1.5px #ffd23f)' }); } catch (e) {}
  return a;
}; }
