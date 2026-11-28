'use strict';
// GEAR DURABILITY: every piece of gear wears down in fights. The weapon loses a little with every blow you land, and a random
// piece you wear loses a little with every blow you take (more for a heavy one). At 0 it is BROKEN: it stays on you but gives
// only half its stats (and none of its bonus passives) until it is mended. Any Smith in town mends it for gold (the REPAIR tab),
// more for higher ranks. LIST2 decision 6 (gentle, 2026-11-28): wear in fights is a third of what it was (hit 0.35, hurt 0.6,
// heavy 0.12 before), and broken gear keeps half its stats (it used to give nothing: defs.js profileStats skips it; wrapped below).
// A fall out in the Wilds wears the gear you are wearing down (gearLossOnDeath, below); nothing is destroyed.
// g.dur = what is left (missing on older gear = full); its most is gearDurMax(g).
const DUR = { base: 120, perTier: 30, hit: 0.35 / 3, hurt: 0.6 / 3, heavy: 0.12 / 3, warn: 0.2, cost: 1.4, brokenKeep: 0.5 };
const gearDurMax = g => DUR.base + (g.tier || 0) * DUR.perTier;
const gearDur = g => (g.dur == null ? gearDurMax(g) : g.dur);
const gearBroken = g => g.dur != null && g.dur <= 0;
function gearWearOne(game, g, n) {
  if (!g || gearBroken(g)) return; const was = gearDur(g), max = gearDurMax(g);
  g.dur = Math.max(0, was - n);
  if (g.dur <= 0) { game.toast(`${g.name} is broken: it gives half its stats until a Smith in town mends it`, '#ffb07a'); game.refreshPlayer(); }
  else if (was > max * DUR.warn && g.dur <= max * DUR.warn) game.toast(`${g.name} is badly worn (${Math.ceil(g.dur)}/${max})`, '#ffb07a');
}
// LIST2 decision 6: broken gear keeps half its stats. defs.js profileStats skips a piece at dur 0, so for that one call each broken
// piece the hero wears stands in as unbroken with its stats halved and no bonus passives, then is put back exactly as it was
// (try/finally; nothing saves in between).
{
  const base = profileStats;
  profileStats = (pr, ...rest) => {
    const swap = [];
    if (pr && pr.eq && Array.isArray(pr.gear)) {
      for (const s of GEAR_SLOTS) {
        const g = pr.gear.find(q => q.uid === pr.eq[s]);
        if (!g || !gearBroken(g) || !g.stats) continue;
        const half = {};
        for (const k in g.stats) { const v = g.stats[k]; half[k] = typeof v !== 'number' ? v : Number.isInteger(v) ? Math.round(v * DUR.brokenKeep) : Math.round(v * DUR.brokenKeep * 10) / 10; }
        swap.push({ g, stats: g.stats, dur: g.dur, bonus: g.bonus, hadBonus: Object.prototype.hasOwnProperty.call(g, 'bonus') });
        g.stats = half; g.dur = 1; g.bonus = [];
      }
    }
    try { return base(pr, ...rest); }
    finally { for (const S of swap) { S.g.stats = S.stats; S.g.dur = S.dur; if (S.hadBonus) S.g.bonus = S.bonus; else delete S.g.bonus; } }
  };
}
// LIST2 decision 6: the item line says what a broken piece still does (defs.js gearLines wrote "BROKEN — mend it at a Smith")
{ const base = gearLines; gearLines = (...a) => base(...a).map(t => (t === 'BROKEN — mend it at a Smith' ? 'BROKEN: half stats until a Smith mends it' : t)); }
// a blow landed or taken by the hero (dealDamage, after the damage is known)
function gearWear(world, att, def, dmg) {
  const game = window.GAME; if (!game || !game.profile || !game.world || !world.overworld && !world.cave && !world.rift) return;
  const pr = game.profile, worn = s => pr.gear.find(g => g.uid === pr.eq[s]);
  if (att && att.kind === 'player' && att === world.player) gearWearOne(game, worn('weapon'), DUR.hit);
  if (def && def.kind === 'player' && def === world.player && dmg > 0) {
    const slots = GEAR_SLOTS.filter(s => s !== 'weapon' && worn(s)); if (!slots.length) return;
    gearWearOne(game, worn(pick(slots)), DUR.hurt + DUR.heavy * Math.min(10, dmg / Math.max(1, def.maxHp) * 100));
  }
}
// the repair bill for one piece: what is missing, times its rank
const repairCost = g => Math.ceil((gearDurMax(g) - gearDur(g)) * DUR.cost * ((g.tier || 0) + 1));
function repairRows(game) {
  const pr = game.profile, worn = new Set(Object.values(pr.eq || {})), list = pr.gear.filter(g => gearDur(g) < gearDurMax(g)).sort((a, b) => gearDur(a) / gearDurMax(a) - gearDur(b) / gearDurMax(b));
  const all = list.reduce((s, g) => s + repairCost(g), 0), rows = [];
  if (list.length > 1) rows.push({ all: true, icon: null, name: `Mend everything (${list.length} pieces)`, sub: 'Every worn or broken piece back to full', right: `${all} G`, price: all });
  for (const g of list) rows.push({ mend: g, icon: g.icon, name: `${g.name}${gearBroken(g) ? '  · BROKEN' : ''}`, sub: `${SLOT_LABEL[g.slot]}${worn.has(g.uid) ? ' · worn' : ' · in your bag'} · ${Math.ceil(gearDur(g))}/${gearDurMax(g)}`, right: `${repairCost(g)} G`, price: repairCost(g), col: gearBroken(g) ? '#ff8a7a' : rankColor(g.tier) });
  for (const r of rows) r.rightCol = (pr.gold || 0) >= r.price ? '#ffd23f' : '#8a6a4a';
  return rows;
}
function repairPick(game, r) {
  const pr = game.profile; if ((pr.gold || 0) < r.price) { game.toast(`Not enough gold (${r.price} G)`, '#ff8a8a'); return; }
  pr.gold -= r.price; const list = r.all ? pr.gear.filter(g => gearDur(g) < gearDurMax(g)) : [r.mend];
  for (const g of list) g.dur = gearDurMax(g);
  game.toast(r.all ? `Everything mended for ${r.price} G` : `${r.mend.name} mended for ${r.price} G`, '#8fffd0'); game.refreshPlayer(); game.save();
}
// fallen in the Wilds: all you wear and carry breaks and is gone. A NEW HERO'S GRACE (as for their partner, heropartner.js):
// below Lv 10 a fall only wears each piece down by a quarter of its durability, so learning to fight can't strip you bare.
const DEATH_GRACE = { lv: 10, wear: 0.25 };
// A GENTLE FALL (2026-11-27, the user chose "durability only"): at every level a fall now only wears the gear you are wearing
// down by DEATH_WEAR of its durability (it can reach 0, BROKEN, and a Smith mends it); nothing is destroyed, and the bag is
// untouched. (It used to shatter everything worn and the whole bag from Lv 10.)
const DEATH_WEAR = 0.35;
function gearLossOnDeath(game) {
  const pr = game.profile; if (!pr || !pr.gear.length) return;
  const worn = new Set(Object.values(pr.eq || {}));
  let broke = 0;
  for (const g of pr.gear) { if (!worn.has(g.uid)) continue; g.dur = Math.max(0, Math.round(gearDur(g) - gearDurMax(g) * DEATH_WEAR)); if (g.dur <= 0) broke++; }
  game.toast(broke ? `Your gear is worn from the fall: ${broke} piece${broke === 1 ? '' : 's'} broke. A Smith can mend them.` : 'Your gear is a little worn from the fall. A Smith can mend it.', '#ffd0a0');
  game.refreshPlayer(); game.save();
}
