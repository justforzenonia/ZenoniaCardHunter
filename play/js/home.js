'use strict';
// Home life in Hearthvale: your own house (choose its layout and colours), a farm beside it, a kitchen, hunger,
// a storage chest that catches spare loot, and relic pedestals that grant permanent buffs.
//
//   ITEMS     crops, seeds, food and meals (pr.items), shown in the bag beside the Zenonia 2 goods
//   HUNGER    drains while you hunt (not in town); hungry heroes hit softer; starving ones lose HP and strength
//             (worse the longer it lasts) and stop regaining MP
//   FARM      a 7 × 3 field (21 plots) right beside your home, and My Chest (the pantry) by the Farm Board: till the ground, plant seeds, water them from the lake, harvest; farming
//             earns Farm XP, and every Farm Level a point to spend on farming stats at the Farm Board
//   KITCHEN   turn crops and meat into meals: filling, worth more than their crops, and each gives its own buff
//             for several minutes (MEAL_FX)
//   STORAGE   duplicate cards and every piece of gear you are not wearing goes here; sell one or SELL ALL
//   RELICS    bosses drop relics; set them on the six pedestals in your home for permanent stat bonuses

// ---------------------------------------------------------------- icons (assets/home_icons.png, 32x32 each)
const HOME_BASE = 200000;   // icon ids at or above this come from the home sheet (see iconCentered)
D.icons.home = { img: 'assets/home_icons.png', frames: Array.from({ length: 67 }, (_, i) => [i * 32, 0, 32, 32]) };
const homeIcon = i => HOME_BASE + i;

// ---------------------------------------------------------------- items
const ITEMS = {
  wheat:   { name: 'Wheat',        icon: 0,  kind: 'crop', hunger: 6,  sell: 6,  desc: 'Golden grain. Bake it into bread, a tart or a burger bun.' },
  carrot:  { name: 'Carrot',       icon: 1,  kind: 'crop', hunger: 12, sell: 10, desc: 'Crunchy and sweet. For stew and salad.' },
  tomato:  { name: 'Tomato',       icon: 2,  kind: 'crop', hunger: 12, sell: 13, desc: 'Ripe and juicy. For stew, salad and burgers.' },
  pumpkin: { name: 'Pumpkin',      icon: 3,  kind: 'crop', hunger: 22, sell: 32, desc: 'A big one, and it sells well. Pie, anyone?' },
  berry:   { name: 'Strawberry',   icon: 4,  kind: 'crop', hunger: 10, sell: 12, desc: 'Sweet berries. For tarts, salad and pie.' },
  // newer crops, drawn with the game's own Zenonia 2 produce art (icon2)
  lettuce:   { name: 'Lettuce',      icon: 1,  icon2: 1028, kind: 'crop', hunger: 8,  sell: 9,  desc: 'Crisp and fresh, and quick to grow. A light snack that slowly heals.' },
  nectarine: { name: 'Nectarine',    icon: 4,  icon2: 1072, kind: 'crop', hunger: 14, sell: 24, desc: 'Sweet and sunny. A bite puts a spring in your step.' },
  moonflower: { name: 'Moonflower',   icon: 28, kind: 'rare', hunger: 0, sell: 800,  desc: 'Takes 3 days to bloom. Too rare to eat raw: cook it.' },
  dragonfruit: { name: 'Dragonfruit', icon: 29, kind: 'rare', hunger: 0, sell: 4000, desc: 'Takes a week to ripen. Too rare to eat raw: cook it.' },
  rope: { name: 'Rope', icon: 46, kind: 'rare', tool: true, use: 'use it at a well (Enter)', hunger: 0, price: 2500, sell: 500, desc: 'Long enough to reach the bottom of a well. Used up when it pulls something out.' },
  egg:  { name: 'Egg',  icon: 47, kind: 'crop', hunger: 10, sell: 25, desc: 'Laid this morning.' },
  milk: { name: 'Milk', icon: 48, kind: 'crop', hunger: 14, sell: 45, desc: 'Fresh from the cow.' },
  wool: { name: 'Wool', icon: 49, kind: 'rare', use: 'spin it into thread at the Workshop (Z), or sell it', hunger: 0, sell: 90, desc: 'Soft sheep\'s wool. Spin it into thread at the Workshop.' },
  truffle: { name: 'Truffle', icon: 50, kind: 'rare', use: 'use it at the Workshop (Z), or sell it', hunger: 0, sell: 220, desc: 'Your pig dug it up. Makes rare seeds and spices at the Workshop.' },
  // (2026-12-20, farm ideas 30 and 35) the Water Mill's flour, and the two Workshop pieces for the field (they work from your bag)
  flour: { name: 'Flour', icon: 0, kind: 'rare', use: 'bake it into bread at a kitchen', hunger: 0, sell: 25, desc: 'Ground by your Water Mill from three wheat. A kitchen bakes it into two loaves.' },
  scarecrow: { name: 'Scarecrow', icon: 0, icon2: 241, kind: 'rare', tool: true, use: 'it stands in Hearthvale\'s field while you own one', hunger: 0, sell: 200, desc: 'Keeps the birds off: every crop grows 10% faster.' },
  beebox: { name: 'Bee Box', icon: 0, icon2: 1032, kind: 'rare', tool: true, use: 'it stands by Hearthvale\'s field while you own one', hunger: 0, sell: 300, desc: 'Bees for the flowers: strawberries, nectarines and pumpkins may give one more, and a jar of honey each morning.' },
  feed: { name: 'Animal Feed', icon: 0, kind: 'rare', use: 'feed it to a farm animal (Enter)', hunger: 0, sell: 30, desc: 'A rich mix. An animal fed on it gives one extra.' },
  cheese: { name: 'Farmhouse Cheese', icon: 48, kind: 'food', hunger: 24, sell: 150, desc: 'Aged and sharp.' },
  // fish (icon2: the game's own Salmon and Smoked Salmon art from the second sheet)
  fish:        { name: 'Fresh Fish',   icon: 14, icon2: 1029, kind: 'crop', hunger: 8, sell: 40, desc: 'Caught this morning. Better cooked.' },
  prizefish:   { name: 'Prize Fish',   icon: 14, icon2: 1029, kind: 'rare', use: 'cook it at a campfire, or sell it', hunger: 0, sell: 300, desc: 'A rare catch. Too good to eat raw.' },
  grilledfish: { name: 'Grilled Fish', icon: 14, icon2: 921, kind: 'food', hunger: 28, sell: 70, desc: 'Crisp skin, a little salt.' },
  fishskewer:  { name: 'Fish Skewer',  icon: 11, icon2: 921, kind: 'food', hunger: 34, sell: 90, desc: 'Fish and tomato on a stick.' },
  smokedfish:  { name: 'Smoked Fish',  icon: 14, icon2: 921, kind: 'food', hunger: 40, sell: 160, desc: 'A day over the coals, and it keeps for a week.' },
  fishstew:    { name: 'Fish Stew',    icon: 14, icon2: 924, kind: 'food', hunger: 46, sell: 140, desc: 'Milky, peppery, and better the second day.' },
  fishpie:     { name: 'Fish Pie',     icon: 14, icon2: 924, kind: 'food', hunger: 50, sell: 170, desc: 'A proper crust on it, too.' },
  prizefillet: { name: 'Prize Fillet', icon: 14, icon2: 921, kind: 'food', hunger: 52, sell: 420, desc: 'Simple, because it does not need help.' },
  seafeast:    { name: 'Feast of the Deep', icon: 14, icon2: 924, kind: 'food', hunger: 70, sell: 560, desc: 'The kind of meal people row out for.' },
  skewer:     { name: 'Meat Skewer',          icon: 11, kind: 'food', hunger: 34, sell: 34, desc: 'Meat and tomato, turned over the coals.' },
  smokedmeat: { name: 'Smoked Meat',          icon: 14, kind: 'food', hunger: 38, sell: 40, desc: 'Slow and smoky.' },
  friedegg:   { name: 'Pan-Fried Eggs',       icon: 47, kind: 'food', hunger: 28, sell: 60, desc: 'Crisp at the edges.' },
  eggtoast:   { name: 'Egg on Toast',         icon: 10, kind: 'food', hunger: 34, sell: 55, desc: 'Simple and good.' },
  warmmilk:   { name: 'Warm Milk',            icon: 48, kind: 'food', hunger: 20, sell: 55, desc: 'Steaming in the cup.' },
  cheesetoast: { name: 'Melted Cheese Toast', icon: 25, kind: 'food', hunger: 42, sell: 190, desc: 'It stretches.' },
  trailstew:  { name: 'Trail Stew',           icon: 12, kind: 'food', hunger: 46, sell: 45, desc: 'One pot, whatever you had.' },
  pumpsoup:   { name: 'Pumpkin Soup',         icon: 39, kind: 'food', hunger: 44, sell: 95, desc: 'Sweet and thick.' },
  compote:    { name: 'Berry Compote',        icon: 36, kind: 'food', hunger: 30, sell: 70, desc: 'Stewed down in milk.' },
  truffletoast: { name: 'Truffle Toast',      icon: 50, kind: 'food', hunger: 32, sell: 260, desc: 'It smells like money.' },
  carrotcake: { name: 'Ash-Baked Carrot Cake', icon: 13, kind: 'food', hunger: 40, sell: 85, desc: 'Baked in the embers.' },
  moontea:    { name: 'Moonflower Tea',       icon: 32, kind: 'food', hunger: 16, sell: 900, desc: 'Pale and faintly glowing.' },
  grillnect:  { name: 'Grilled Nectarine',    icon: 4,  icon2: 1072, kind: 'food', hunger: 26, sell: 60, desc: 'Warm, soft and sticky-sweet.' },
  lettucewrap: { name: 'Lettuce Wrap',        icon: 11, icon2: 917,  kind: 'food', hunger: 32, sell: 40, desc: 'Grilled meat tucked in crisp leaves.' },
  firecarrot: { name: 'Fire-Roasted Carrots', icon: 1,  kind: 'food', hunger: 30, sell: 24, desc: 'Charred sweet over the campfire.' },
  chartomato: { name: 'Charred Tomatoes',     icon: 2,  kind: 'food', hunger: 28, sell: 30, desc: 'Blistered and smoky.' },
  toastberry: { name: 'Toasted Berries',      icon: 4,  kind: 'food', hunger: 26, sell: 28, desc: 'Warm, sticky and sweet.' },
  emberpump:  { name: 'Ember Pumpkin',        icon: 3,  kind: 'food', hunger: 40, sell: 45, desc: 'Baked whole in the coals.' },
  flatbread:  { name: 'Campfire Flatbread',   icon: 10, kind: 'food', hunger: 30, sell: 14, desc: 'Quick bread off a hot stone.' },
  seed_wheat:   { name: 'Wheat Seeds',   icon: 5, kind: 'seed', crop: 'wheat',   price: 10,  sell: 2, desc: 'Ripe in 5 min of wet soil · 3–5 wheat.' },
  seed_carrot:  { name: 'Carrot Seeds',  icon: 6, kind: 'seed', crop: 'carrot',  price: 14, sell: 3, desc: 'Ripe in 8 min of wet soil · 3–4 carrots.' },
  seed_tomato:  { name: 'Tomato Seeds',  icon: 7, kind: 'seed', crop: 'tomato',  price: 18, sell: 4, desc: 'Ripe in 12 min of wet soil · 3–4 tomatoes.' },
  seed_pumpkin: { name: 'Pumpkin Seeds', icon: 8, kind: 'seed', crop: 'pumpkin', price: 30, sell: 8, desc: 'Ripe in 20 min of wet soil · 2–3 pumpkins.' },
  seed_berry:   { name: 'Berry Seeds',   icon: 9, kind: 'seed', crop: 'berry',   price: 18, sell: 3, desc: 'Ripe in 10 min of wet soil · 3–5 strawberries.' },
  seed_lettuce:   { name: 'Lettuce Seeds',   icon: 6, kind: 'seed', crop: 'lettuce',   price: 14, sell: 2, desc: 'Ripe in 4 min of wet soil · 3–5 lettuces.' },
  seed_nectarine: { name: 'Nectarine Pits',  icon: 9, kind: 'seed', crop: 'nectarine', price: 24, sell: 6, desc: 'Ripe in 15 min of wet soil · 2–3 nectarines.' },
  seed_moonflower:  { name: 'Moonflower Seeds',  icon: 30, kind: 'seed', crop: 'moonflower',  price: 1500, sell: 300,  desc: '3 real days · water once a day · 2–3 moonflowers.' },
  seed_dragonfruit: { name: 'Dragonfruit Seeds', icon: 31, kind: 'seed', crop: 'dragonfruit', price: 5000, sell: 1000, desc: '7 real days · water once a day · 1–2 dragonfruit.' },
  bread:   { name: 'Bread',          icon: 10, kind: 'food', hunger: 35, price: 24, sell: 12, desc: 'Fresh from the oven.' },
  meat:    { name: 'Raw Meat',       icon: 14, kind: 'food', hunger: 8,  sell: 6,  desc: 'From the Wilds. Better cooked.' },
  roast:   { name: 'Roast Meat',     icon: 11, kind: 'meal', hunger: 45, sell: 30,  desc: 'Hearty.' },
  stew:    { name: 'Garden Stew',    icon: 12, kind: 'meal', hunger: 65, sell: 55,  desc: 'Warming.' },
  salad:   { name: 'Garden Salad',   icon: 24, kind: 'meal', hunger: 40, sell: 50,  desc: 'Light and fresh.' },
  tart:    { name: 'Berry Tart',     icon: 25, kind: 'meal', hunger: 40, sell: 60,  desc: 'Sweet!' },
  burger:  { name: "Hunter's Burger", icon: 26, kind: 'meal', hunger: 70, sell: 70, desc: 'Stacked high.' },
  pie:     { name: 'Pumpkin Pie',    icon: 13, kind: 'meal', hunger: 90, sell: 110, desc: 'A feast.' },
  leafsalad:   { name: 'Crisp Leaf Salad',   icon: 24, icon2: 920, kind: 'meal', hunger: 40, sell: 55, desc: 'Lettuce and tomato, nothing more.' },
  orchardbowl: { name: 'Orchard Fruit Bowl', icon: 25, icon2: 912, kind: 'meal', hunger: 45, sell: 80, desc: 'Nectarines and strawberries.' },
  moonbroth: { name: 'Moonlight Broth', icon: 32, kind: 'meal', hunger: 70, sell: 1800, desc: 'It glows faintly in the bowl.' },
  dragonfeast: { name: 'Dragon Feast', icon: 33, kind: 'meal', hunger: 100, sell: 8000, desc: 'Worth the week.' },
};
const itemIcon = id => ITEMS[id].icon2 != null ? ITEM2_BASE + ITEMS[id].icon2 : homeIcon(ITEMS[id].icon);
// Food buffs, for adventuring: everything you eat gives one, for `dur` ms of play. Two slots that stack: a cooked
// MEAL (pr.meal) and a SNACK (pr.snack: raw crops, meat, bread); eating replaces what is in that slot. Kept on the
// profile, so they last through town trips, map changes and saving.
//   atk / hp / mp: +% attack, max HP, max MP · armor: +DEF · crit: +crit % · speed ×move speed · spell ×spell damage
//   guard ×damage taken · regen HP %/s · mpr ×MP regen · exp ×EXP · slow ×hunger drain
const MEAL_FX = {
  // snacks: a few minutes, one good stat each
  wheat:   { slot: 'snack', name: 'Grain Snack',    dur: 240000, hp: 0.08 },
  carrot:  { slot: 'snack', name: 'Sharp Eyes',     dur: 240000, crit: 6 },
  tomato:  { slot: 'snack', name: 'Ripe Strength',  dur: 240000, atk: 0.1 },
  berry:   { slot: 'snack', name: 'Berry Pep',      dur: 240000, speed: 1.1, mpr: 1.3 },
  pumpkin: { slot: 'snack', name: 'Pumpkin Hide',   dur: 240000, hp: 0.12, armor: 3 },
  lettuce: { slot: 'snack', name: 'Garden Fresh',   dur: 240000, regen: 0.004 },
  nectarine: { slot: 'snack', name: 'Sunny Step',   dur: 240000, speed: 1.12 },
  meat:    { slot: 'snack', name: 'Raw Grit',       dur: 180000, atk: 0.08 },
  egg:     { slot: 'snack', name: 'Fresh Start',    dur: 300000, atk: 0.1, hp: 0.06 },
  cheese:  { slot: 'snack', name: 'Aged Strength',  dur: 480000, atk: 0.14, hp: 0.14 },
  milk:    { slot: 'snack', name: 'Strong Bones',   dur: 300000, hp: 0.1, armor: 4 },
  bread:   { slot: 'snack', name: 'Full Belly',     dur: 360000, hp: 0.1, slow: 0.6 },
  // campfire snacks: a little longer and a little stronger than the raw crops
  firecarrot: { slot: 'snack', name: 'Keen Eye',    dur: 420000, crit: 10 },
  grillnect:  { slot: 'snack', name: 'Sun-Warmed',  dur: 420000, speed: 1.18 },
  lettucewrap: { slot: 'snack', name: 'Light Hunter', dur: 420000, atk: 0.08, regen: 0.003 },
  chartomato: { slot: 'snack', name: 'Smoked Fury', dur: 420000, atk: 0.16 },
  toastberry: { slot: 'snack', name: 'Sugar Spark', dur: 420000, speed: 1.15, mpr: 1.6 },
  emberpump:  { slot: 'snack', name: 'Ember Hide',  dur: 480000, hp: 0.18, armor: 5 },
  flatbread:  { slot: 'snack', name: 'Trail Bread', dur: 480000, hp: 0.12, slow: 0.55 },
  fish:        { slot: 'snack', name: 'Raw Catch',    dur: 180000, mpr: 1.2 },
  grilledfish: { slot: 'snack', name: 'Light Step',   dur: 420000, speed: 1.12, crit: 3 },
  fishskewer:  { slot: 'snack', name: 'Hook and Line', dur: 420000, atk: 0.12, mpr: 1.4 },
  smokedfish:  { slot: 'snack', name: 'Long Smoke',   dur: 600000, atk: 0.15, mp: 0.15 },
  fishstew:    { slot: 'snack', name: 'Harbour Warmth', dur: 540000, hp: 0.16, regen: 0.005 },
  fishpie:     { slot: 'snack', name: 'Fisher\'s Luck', dur: 540000, crit: 8, exp: 1.1 },
  prizefillet: { slot: 'snack', name: 'Prize Catch',  dur: 600000, atk: 0.2, crit: 8 },
  seafeast:    { slot: 'snack', name: 'Fed by the Deep', dur: 720000, hp: 0.2, spell: 1.25 },
  skewer:     { slot: 'snack', name: 'Fired Up',     dur: 420000, atk: 0.14, crit: 5 },
  smokedmeat: { slot: 'snack', name: 'Smoked Grit',  dur: 600000, atk: 0.2 },
  friedegg:   { slot: 'snack', name: 'Good Morning', dur: 480000, atk: 0.12, hp: 0.1 },
  eggtoast:   { slot: 'snack', name: 'Steady Start', dur: 480000, hp: 0.14, slow: 0.7 },
  warmmilk:   { slot: 'snack', name: 'Calm Mind',    dur: 480000, mp: 0.2, mpr: 1.6 },
  cheesetoast: { slot: 'snack', name: 'Rich Reserve', dur: 540000, atk: 0.16, hp: 0.16, armor: 3 },
  trailstew:  { slot: 'snack', name: 'Road Mender',  dur: 480000, hp: 0.1, regen: 0.006 },
  pumpsoup:   { slot: 'snack', name: 'Warm Belly',   dur: 540000, hp: 0.2, armor: 4, slow: 0.7 },
  compote:    { slot: 'snack', name: 'Fruit Rush',   dur: 480000, speed: 1.2, mpr: 1.4 },
  truffletoast: { slot: 'snack', name: 'Lucky Nose', dur: 480000, crit: 12, exp: 1.15 },
  carrotcake: { slot: 'snack', name: 'Sweet Focus',  dur: 480000, crit: 8, spell: 1.15 },
  moontea:    { slot: 'snack', name: 'Moon Calm',    dur: 600000, spell: 1.3, mp: 0.25, mpr: 2 },
  // meals: long and strong
  roast:   { slot: 'meal', name: 'Hearty',          dur: 600000, atk: 0.3, hp: 0.15, regen: 0.005 },
  stew:    { slot: 'meal', name: 'Warm & Sturdy',   dur: 720000, hp: 0.4, armor: 8, guard: 0.8, regen: 0.01 },
  salad:   { slot: 'meal', name: 'Light & Quick',   dur: 720000, speed: 1.25, crit: 10, mpr: 2, slow: 0.75 },
  tart:    { slot: 'meal', name: 'Sugar Rush',      dur: 720000, spell: 1.4, mp: 0.3, mpr: 2.5 },
  burger:  { slot: 'meal', name: "Hunter's Feast",  dur: 720000, atk: 0.4, crit: 10, exp: 1.25 },
  pie:     { slot: 'meal', name: 'Grand Feast',     dur: 900000, atk: 0.3, hp: 0.3, armor: 6, crit: 10, exp: 1.4, regen: 0.0075, slow: 0.5 },
  leafsalad:   { slot: 'meal', name: 'Green Shield', dur: 720000, hp: 0.15, regen: 0.006, guard: 0.9 },
  orchardbowl: { slot: 'meal', name: 'Sunny Days',   dur: 720000, speed: 1.2, exp: 1.15, mpr: 1.5 },
  // the rare meals (Auto Feast leaves these for you to choose)
  moonbroth: { slot: 'meal', name: 'Moonlit',       dur: 1800000, rare: true, spell: 1.7, mp: 0.5, mpr: 3, regen: 0.01 },
  dragonfeast: { slot: 'meal', name: "Dragon's Might", dur: 1800000, rare: true, atk: 0.6, hp: 0.6, armor: 10, crit: 15, exp: 1.6, regen: 0.01, slow: 0.5 },
};
function mealText(F) {
  const pct = v => `+${Math.round(v * 100)}%`, mul = m => `${m >= 1 ? '+' : '−'}${Math.round(Math.abs(m - 1) * 100)}%`, out = [];
  if (F.atk) out.push(`${pct(F.atk)} ATK`);
  if (F.hp) out.push(`${pct(F.hp)} max HP`);
  if (F.mp) out.push(`${pct(F.mp)} max MP`);
  if (F.armor) out.push(`+${F.armor} DEF`);
  if (F.crit) out.push(`+${F.crit}% crit`);
  if (F.spell) out.push(`${mul(F.spell)} spell damage`);
  if (F.guard) out.push(`${mul(F.guard)} damage taken`);
  if (F.speed) out.push(`${mul(F.speed)} speed`);
  if (F.regen) out.push(`heal ${(F.regen * 100).toFixed(1).replace('.0', '')}% HP/s`);
  if (F.mpr) out.push(`×${F.mpr} MP regen`);
  if (F.exp) out.push(`${mul(F.exp)} EXP`);
  if (F.slow) out.push(`hunger drains ${F.slow === 0.5 ? 'half as fast' : `${Math.round((1 - F.slow) * 100)}% slower`}`);
  return out.join(' · ');
}
for (const id in MEAL_FX) { const I = ITEMS[id], F = MEAL_FX[id]; I.desc = `${I.desc} ${F.slot === 'meal' ? 'MEAL' : 'SNACK'} · ${F.name} for ${Math.round(F.dur / 60000)} min: ${mealText(F)}.`; }
// both slots merged into one effect (multipliers multiply, bonuses add); null when nothing is active
const FX_MUL = ['speed', 'spell', 'guard', 'mpr', 'exp', 'slow'];
function foodFx(pr) {
  const on = [pr.meal, pr.snack].filter(B => B && MEAL_FX[B.id] && B.ms > 0); if (!on.length) return null;
  const out = {};
  for (const B of on) for (const [k, v] of Object.entries(MEAL_FX[B.id])) {
    if (typeof v !== 'number' || k === 'dur') continue;
    out[k] = FX_MUL.includes(k) ? (out[k] || 1) * v : (out[k] || 0) + v;
  }
  return out;
}
// the stat part (ATK, HP, MP, DEF, crit) goes into profileStats, like relics
function mealStats(pr, st) {
  const F = foodFx(pr); if (!F) return;
  if (F.atk) st.atk = Math.round(st.atk * (1 + F.atk) * 10) / 10;
  if (F.hp) st.hp = Math.round(st.hp * (1 + F.hp));
  if (F.mp) st.mp = Math.round(st.mp * (1 + F.mp));
  if (F.armor) st.def = (st.def || 0) + F.armor;
  if (F.crit) st.crit = (st.crit || 0) + F.crit;
}
// the hero's active food buffs, refreshed every frame from the profile; when one runs out the stats are rebuilt
function mealTick(game, w, dt) {
  const pr = game.profile, p = w.player;
  for (const k of ['meal', 'snack']) {
    const B = pr[k]; if (!B) continue;
    if (!p.dead) B.ms -= dt;
    if (B.ms <= 0) { pr[k] = null; game.toast(`${MEAL_FX[B.id] ? MEAL_FX[B.id].name : 'Food buff'} wore off${k === 'meal' ? ' — cook another meal at home' : ''}`, '#c9c1a8'); game.refreshPlayer(); return; }
  }
  p.meal = foodFx(pr);
  p.mealMs = pr.meal ? pr.meal.ms : 0; p.snackMs = pr.snack ? pr.snack.ms : 0;
}
const addItem = (pr, id, n = 1) => { pr.items = pr.items || {}; pr.items[id] = (pr.items[id] || 0) + n; if (pr.items[id] <= 0) delete pr.items[id]; };
const itemCount = (pr, id) => (pr.items && pr.items[id]) || 0;
// the bag lists these with the goods: entries look like goods entries with it.home set
function homeGoodsEntries(pr) {
  return Object.keys(pr.items || {}).filter(id => ITEMS[id] && pr.items[id] > 0).map(id => ({ idx: 'h:' + id, n: pr.items[id], it: { name: ITEMS[id].name, tier: 0, sub: -1, cat: 9, lv: 0, home: id } }));
}
function useHomeItem(game, id) {
  const I = ITEMS[id], pr = game.profile, w = game.world, p = w && w.player;
  if (I.kind === 'seed') { game.toast(`${I.name}: plant them on a farm plot beside your home`, '#c8e8a0'); return false; }
  if (I.use) { game.toast(`${I.name}: ${I.use}`, '#c8e8a0'); return false; }
  if (I.kind === 'rare') { game.toast(`${I.name}: cook it in your kitchen, or sell it`, '#c8e8a0'); return false; }
  if (I.kind === 'crop' || I.kind === 'food' || I.kind === 'meal') {
    if ((pr.hunger ?? 80) >= 100 && !MEAL_FX[id]) { game.toast('You are full', '#c9c1a8'); return false; }   // anything with a buff can still be eaten
    pr.hunger = Math.min(100, (pr.hunger ?? 80) + I.hunger);
    const F = MEAL_FX[id];
    if (F) { pr[F.slot] = { id, ms: F.dur * heartyMul(pr) }; game.refreshPlayer(); }   // the new stats (max HP, ATK…) apply at once
    const pp = w && w.player;
    const frac = F && F.slot === 'meal' ? 0.3 : 0.1;
    if (pp && w) { const p = pp; heal(w, p, p.maxHp * frac); w.rings.push({ x: p.x, y: p.y, r: 22, t: 0, col: '#ffd27a' }); if (F) w.rings.push({ x: p.x, y: p.y, r: 34, t: -120, col: '#fff3b0' }); }
    // whatever you eat heals your hound by the same share of its HP (you share the snack)
    const dog = w && w.actors.find(a => a.pet && !a.heroPartner && !a.netOf && !a.dead), dogHurt = dog && dog.hp < dog.maxHp;
    if (dogHurt) { heal(w, dog, dog.maxHp * frac, true); floatText(w, dog.x, dog.y - 30, `+${Math.round(dog.maxHp * frac)} ♥`, '#ff9ab8', 7); w.rings.push({ x: dog.x, y: dog.y, r: 16, t: 0, col: '#ff9ab8' }); }
    game.toast((F ? `Ate ${I.name} — ${F.name} for ${Math.round(F.dur * heartyMul(pr) / 60000)} min: ${mealText(F)}` : `Ate ${I.name} — hunger ${Math.round(pr.hunger)}/100`) + (dogHurt ? ' · your hound feels better too' : ''), '#ffd27a');
    addItem(pr, id, -1); game.save();
    return true;
  }
  return false;
}

// ---------------------------------------------------------------- hunger
// Drains one point every 10 s while you are out in the Wilds (black holes and rifts too) — a third as fast while you
// stand idle. Above 80 you are full
// (+5% damage); below 30 hungry (−15% damage); at 0 starving — no MP regeneration, and it gets worse the longer it
// lasts (STARVE): out of town you lose 10 HP every 3 s, and you deal 25% less damage; every 15 s more of starving
// adds 5 HP to each loss (up to 40) and 5% to the damage cut (up to 75%). Town is safe from the HP loss (the clock
// pauses there too), and starving wears you down until it kills you. Eating anything ends it.
// GENTLE HUNGER (2026-11-27, the user chose "slow and gentle"): full to empty in about 30 minutes of hunting (it took about 4),
// and starving only takes 10% off your damage: no HP loss, no getting worse (it cost 10-40 HP every 3 s and up to 75% damage)
const HUNGER = { drainMs: 18000, full: 80, hungry: 30, idleAfter: 3000, idleRate: 1 / 3, newLv: 6, newRate: 0.5 };   // idle: a third of the pace; a hero below Lv 6 (still learning the ropes) at half
const STARVE = { tickMs: 3000, hp: 0, hpUp: 0, hpMax: 0, cut: 0.1, cutUp: 0, cutMax: 0.1, stepMs: 15000 };
function hungerState(h) { return h <= 0 ? 'starving' : h < HUNGER.hungry ? 'hungry' : h >= HUNGER.full ? 'full' : 'ok'; }
const HUNGER_MUL = { hungry: 0.85, ok: 1, full: 1.05 };
const starveStage = pr => Math.floor((pr.starveMs || 0) / STARVE.stepMs);
const starveCut = pr => Math.min(STARVE.cutMax, STARVE.cut + STARVE.cutUp * starveStage(pr));   // share of damage lost
const starveHp = pr => Math.min(STARVE.hpMax, STARVE.hp + STARVE.hpUp * starveStage(pr));      // HP lost per tick
// Anything that restores health eases hunger too: potions, healing goods, the bed, the healer and inn. It fills
// HEAL_FEED points for a full heal (so a 30% potion gives +12). Returns the points gained, for the message.
const HEAL_FEED = 40;
function healFeeds(game, frac) {
  const pr = game.profile; if (!pr || !(frac > 0)) return 0;
  const before = pr.hunger ?? 80; pr.hunger = Math.min(100, before + Math.round(Math.min(1, frac) * HEAL_FEED));
  return Math.round(pr.hunger - before);
}
const fedNote = n => n > 0 ? ` · +${n} hunger` : '';
function hungerTick(game, w, dt) {
  const pr = game.profile, p = w.player; if (!pr || !p) return;
  if (pr.hunger == null) pr.hunger = 80;
  mealTick(game, w, dt);
  // (2026-12-19, tester) X or a tap beside a growing crop: dig it up
  digTick(game);
  ripeTick(game, dt);
  const out = w.cave || w.rift || (w.overworld && !inTown(p.x));
  // idle (not moving or fighting for 3 s): hunger drains at a third of the pace
  const moved = Math.abs(p.x - (p.hungerX ?? p.x)) + Math.abs(p.y - (p.hungerY ?? p.y)) > 0.3 || p.state !== 'free';
  p.hungerX = p.x; p.hungerY = p.y; p.idleT = moved ? 0 : (p.idleT || 0) + dt;
  const idle = p.idleT > HUNGER.idleAfter;
  if (out && !p.dead) {
    pr.hungerAcc = (pr.hungerAcc || 0) + dt * (idle ? HUNGER.idleRate : 1) * ((p.meal && p.meal.slow) || 1) * ((pr.lv || 1) < HUNGER.newLv ? HUNGER.newRate : 1);
    while (pr.hungerAcc >= HUNGER.drainMs) {
      pr.hungerAcc -= HUNGER.drainMs; pr.hunger = Math.max(0, pr.hunger - 1);
      if (pr.hunger === HUNGER.hungry - 1) game.toast('Your stomach growls… eat something (press B for MEAL TIME)', '#ffb07a');
      if (pr.hunger === 0) game.toast('Starving: your blows are a little weaker until you eat', '#ffb07a');
    }
  }
  const st = hungerState(pr.hunger);
  p.starving = st === 'starving';
  if (!p.starving) { pr.starveMs = 0; pr.starveAcc = 0; pr.starveWarned = false; p.hungerMul = HUNGER_MUL[st]; return; }
  p.hungerMul = 1 - starveCut(pr);
  if (!out || p.dead) return;
  const before = starveStage(pr);
  pr.starveMs = (pr.starveMs || 0) + dt; pr.starveAcc = (pr.starveAcc || 0) + dt;
  if (starveHp(pr) > 0 && starveStage(pr) > before) game.toast(`Starving worse — ${Math.round(starveCut(pr) * 100)}% weaker, −${starveHp(pr)} HP every 3 s`, '#ff6a5a');
  while (starveHp(pr) > 0 && pr.starveAcc >= STARVE.tickMs && !p.dead) {
    pr.starveAcc -= STARVE.tickMs;
    const n = starveHp(pr);
    p.hp = Math.max(0, p.hp - n);
    floatText(w, p.x, p.y - 40, '-' + n, '#ff6a5a', 9);
    w.rings.push({ x: p.x, y: p.y, r: 14, t: 0, col: '#ff5a3a' });
    if (p.hp <= p.maxHp * 0.2 && !pr.starveWarned) { pr.starveWarned = true; game.toast('Starving to death — eat something now!', '#ff6a5a'); }
  }
}

// ---------------------------------------------------------------- farm (six plots beside the home, in the village)
// A planted seed only grows while its soil is wet. Watering (Enter on a dry plot) uses one fill of your watering can
// and keeps the soil wet for a while; refill the can at the lake shore south of the farm. `grow` is how long a crop must spend
// growing, not wall-clock time: a plot left dry grows at a quarter of the pace. One watering lasts 12 minutes (more with
// Deep Soak), so you can water, go hunting, and come back to ripe crops. A plot is rough ground (null) until you till it
// ({ tilled: true }), then holds a crop: { tilled, crop, grown (ms), t (last tally), wet (until) }; a harvest leaves it
// rough again. The soil is the Cute Fantasy farmland autotile (assets/farm_tiles.png, tools/build_farm_tiles.py).
// RARE CROPS (`long`) take real days on the clock, so Green Thumb and a full field don't hurry them. One watering lasts
// a whole day (LONG_WET): skip a day and that day counts for a quarter, so it comes up late but never dies.
D.farmTiles = 'assets/farm_tiles.png';   // three 3x3 autotiles side by side: tilled, wet, rough
const CROPS = {
  wheat: { grow: 300000, yield: [3, 5], col: '#f2c84a' }, carrot: { grow: 480000, yield: [3, 4], col: '#f07a1a' },
  tomato: { grow: 720000, yield: [3, 4], col: '#e0281e' }, berry: { grow: 600000, yield: [3, 5], col: '#ff4a5a' },
  pumpkin: { grow: 1200000, yield: [2, 3], col: '#f08a20' },
  lettuce: { grow: 240000, yield: [3, 5], col: '#e8ffa8' }, nectarine: { grow: 900000, yield: [2, 3], col: '#ffa47a' },
  moonflower: { grow: 3 * 864e5, yield: [2, 3], col: '#bfe0ff', long: true, xp: 150 }, dragonfruit: { grow: 7 * 864e5, yield: [1, 2], col: '#ff3a8a', long: true, xp: 400 },
};
// (2026-12-20, farm idea 24) GOLDEN CROPS are kept: each crop has a Golden one (the crop's own picture), worth three times the
// price at the store, or a big meal (twice the hunger)
for (const k of Object.keys(CROPS)) if (!CROPS[k].long && ITEMS[k]) { const I = ITEMS[k];
  ITEMS['gold_' + k] = { name: 'Golden ' + I.name, icon: I.icon, icon2: I.icon2, kind: 'food', hunger: I.hunger * 2, sell: I.sell * 3, desc: 'A gold-star crop. Three times the price at the store, or a big meal.' }; }
// Farming stats: one point per Farm Level, spent at the Farm Board. Farm XP comes from planting, watering and harvests.
// (2026-12-09, the user: "farm skills repeat and need better ones add auto seed etc"): the old list had three watering skills, two growth
// skills and two yield rolls. Now eight farming skills that each do something different, then the two HOME ones. The ids
// thumb / can / soak / harvest are kept (other files read sk.soak through wetMs, pet.js reads sk.autoEat); spout and saver
// were folded into can and harvest. cost(l) = Farm Points for the next level (default 1). Saves from before are refunded
// once (farmer(), FARM_SK_V).
const FARM_SKILLS = {
  thumb:   { name: 'Green Thumb',   icon: 43, max: 10, desc: l => `Crops grow ${l * 10}% faster` },
  can:     { name: 'Watering Can',  icon: 23, max: 9,  desc: l => `Holds ${4 + l} waterings · each waters ${1 + 2 * canReach(l)} plot${canReach(l) ? 's in a row' : ''}` },
  soak:    { name: 'Rain Charm',    icon: 35, max: 5,  desc: l => `Soil stays wet ${Math.round(wetMs(l) / 60000)} min${l >= 5 ? ' · a daily rain waters every plot' : ''}` },
  harvest: { name: 'Rich Harvest',  icon: 0,  max: 10, desc: l => `+1 crop ${l * 10}% · +2 crops ${l * 4}% · seeds back ${25 + l * 7}%` },
  seed:    { name: 'Auto Seed',     icon: 5,  max: 2,  cost: l => 2 + l, desc: l => !l ? 'Off' : l === 1 ? 'Replants a plot from your bag as you harvest it' : 'Replants plots you or Auto Harvest pick' },
  sprink:  { name: 'Auto Water',    icon: 36, max: 5,  cost: () => 2, desc: l => !l ? 'Off' : `Sprinklers every ${sprinkMin(l)} min water ${l >= 5 ? 'every dry plot' : `${sprinkPlots(l)} dry plots`}` },
  reap:    { name: 'Auto Harvest',  icon: 27, max: 3,  cost: l => 2 + l, desc: l => ['Off', 'Picks crops as you walk past · the sky farm from anywhere', 'Picks the whole field near it or home · sky farm anywhere', 'Also every ripe crop each morning · sky farm anywhere'][l] },
  gold:    { name: 'Golden Crops',  icon: 21, max: 5,  cost: () => 2, desc: l => !l ? 'Off' : `${l * 3}% a harvest has a Golden crop: 3x the price, or a big meal` },
  hound:   { name: 'Loyal Hound',   npc: '100', home: true, max: 1, desc: l => l ? 'Your dog fights at your side (N)' : 'Grandpa brings your dog back: it fights, casts a card' },
  autoEat: { name: 'Auto Feast',    icon: 11, home: true, max: 5, desc: l => !l ? 'Off' : `Eats below ${autoEatAt(l)} hunger${l >= 5 ? ', keeps SNACK + MEAL up' : l >= 3 ? ', keeps SNACK up' : ''}` },
  // (2026-12-24, the user: "for 20 level farm points a skill for a demensional Farm") its own card beside Hearthvale's field: js/dimfarm.js
  dim:     { name: 'Dimensional Farm', icon: 40, home: true, max: 1, cost: () => 20, desc: l => l ? 'A card by your field leads to a farm in the sky: 154 plots' : 'Not learned yet' },
};
// (2026-12-25, the user: "add the skill to farm Godly fisher auto fish for you but cost 100 of combined fish in inventory to unlock gain 5 to 10
// every 8min") GODLY FISHER: unlocked with fish and not Farm Points, any mix of FISHER.kinds (Prize Fish go last); then FISHER.n Fresh Fish
// into your bag every FISHER.every while you play, wherever you are
const FISHER = { cost: 100, every: 8 * 60000, n: [5, 10], kinds: ['fish', 'prizefish'] };
FARM_SKILLS.fisher = { name: 'Godly Fisher', item: 'fish', home: true, max: 1, fish: FISHER.cost, cost: () => 0, desc: l => l ? `${FISHER.n[0]} to ${FISHER.n[1]} Fresh Fish into your bag every ${FISHER.every / 60000} min` : 'Not unlocked yet' };
// (the same day, the user: "add more farm skills so we can use excess farm exp points") THE SECOND PAGE, `more`: what they do is in
// farmskills.js. Together 140 points, and Earth's Gift has no top level.
const FSK = { sprout: 0.08, giant: 0.02, giantX: 5, rare: 0.1, dream: 5, dreamGap: 3600000, herd: 0.12, forager: 0.15, market: 0.1, orders: 0.15, cook: 0.08, hearty: 0.1, power: 0.02, powerMs: 300000, gift: 0.005 };
{ const q = v => `${Math.round(v * 1000) / 10}%`, more = (name, item, cost, desc, x) => Object.assign({ name, item, more: true, max: 5, cost: () => cost, desc: l => l ? desc(l) : 'Not learned yet' }, x);
  Object.assign(FARM_SKILLS, {
    sprout:  more('Second Sprout', 'lettuce', 3, l => `${q(l * FSK.sprout)} of picked plants grow back without a seed`),
    giant:   more('Giant Crops', 'pumpkin', 3, l => `${q(l * FSK.giant)} of harvests are giant: ${FSK.giantX} times as many`),
    rare:    more('Rare Thumb', 'moonflower', 3, l => `Moonflower and Dragonfruit grow ${q(l * FSK.rare)} faster`),
    dream:   more('Sweet Dreams', 'warmmilk', 2, l => `Sleeping moves crops ${l * FSK.dream} min ahead (once an hour)`),
    herd:    more('Happy Herd', 'egg', 2, l => `${q(l * FSK.herd)} chance an animal gives one more`),
    forager: more('Forager', 'berry', 2, l => `${q(l * FSK.forager)} chance to find more at herbs and ore`),
    market:  more('Market Friend', 'gold_wheat', 2, l => `The Grocer pays ${q(l * FSK.market)} more for crops, eggs, milk, fish`),
    orders:  more('Trusted Farmer', 'wheat', 2, l => `Farm orders pay ${q(l * FSK.orders)} more gold and XP${l >= 5 ? ', +1 coin' : ''}`),
    cook:    more('Home Cook', 'skewer', 3, l => `${q(l * FSK.cook)} chance to cook a second dish for free`),
    hearty:  more('Hearty Meals', 'carrotcake', 3, l => `SNACK and MEAL buffs last ${q(l * FSK.hearty)} longer`),
    power:   more('Harvest Power', 'carrot', 3, l => `Harvesting gives +${q(l * FSK.power)} attack for ${FSK.powerMs / 60000} minutes`),
    gift:    more("Earth's Gift", 'dragonfruit', 5, l => `+${q(l * FSK.gift)} attack and health, for good`, { max: Infinity }),
  });
}
const heartyMul = pr => 1 + ((pr.farmer && pr.farmer.sk && pr.farmer.sk.hearty) || 0) * FSK.hearty;
function secondDish(game, R) {   // HOME COOK, at the stove and over the fire
  const pr = game.profile; if (Math.random() >= farmer(pr).sk.cook * FSK.cook) return;
  addItem(pr, R.out, R.n); game.toast(`Home Cook: a second ${ITEMS[R.out].name} for free!`, '#ffe9a8');
}
const fishHave = pr => FISHER.kinds.reduce((s, k) => s + itemCount(pr, k), 0);
function fishPay(pr) { let left = FISHER.cost; for (const k of FISHER.kinds) { const n = Math.min(left, itemCount(pr, k)); if (n) addItem(pr, k, -n); left -= n; } }
const farmSkCost = (k, l) => (FARM_SKILLS[k].cost ? FARM_SKILLS[k].cost(l) : 1);
// Watering Can: every third level the fill reaches one more plot each side (lv 3, 6, 9: 3, 5, 7 plots)
const canReach = l => Math.min(3, Math.floor((l || 0) / 3));
// Auto Water: minutes between sprinkles, and how many dry plots each one waters (level 5: all of them)
const sprinkMin = l => [0, 5, 4, 3, 3, 2][l] || 2;
const sprinkPlots = l => [0, 3, 5, 8, 12, 999][l] || 0;
const FARM_SK_V = 2;
const autoEatAt = l => 10 + l * 10;
// AUTO FEAST (Farm Board skill): once a second, out in the world, eat something when hunger runs low — the plain food
// that fills you best without going far past full (meals are saved for their buffs) — and from level 3 keep the SNACK
// buff running, from level 5 the MEAL buff too, with the best one you carry.
function autoEatTick(game, w, dt) {
  game.autoEatT = (game.autoEatT || 0) + dt; if (game.autoEatT < 1000) return; game.autoEatT = 0;
  const pr = game.profile, L = (pr.farmer && pr.farmer.sk && pr.farmer.sk.autoEat) || 0, p = w.player;
  if (!L || !p || p.dead || game.menu) return;
  const have = Object.keys(pr.items || {}).filter(id => pr.items[id] > 0 && ITEMS[id] && ['crop', 'food', 'meal'].includes(ITEMS[id].kind) && !(MEAL_FX[id] && MEAL_FX[id].rare));
  const eat = id => { if (useHomeItem(game, id)) game.toast(`Auto Feast: ate ${ITEMS[id].name}`, '#b8ff8a'); };
  const hu = pr.hunger ?? 80;
  if (hu < autoEatAt(L)) {
    const plain = have.filter(id => !MEAL_FX[id] || MEAL_FX[id].slot === 'snack');
    const pickBest = plain.sort((a, b) => Math.abs(100 - hu - ITEMS[a].hunger) - Math.abs(100 - hu - ITEMS[b].hunger))[0];
    if (pickBest) { eat(pickBest); return; }
  }
  for (const [slot, need] of [['snack', 3], ['meal', 5]]) {
    if (L < need || (pr[slot] && pr[slot].ms > 0)) continue;
    const best = have.filter(id => MEAL_FX[id] && MEAL_FX[id].slot === slot).sort((a, b) => MEAL_FX[b].dur - MEAL_FX[a].dur || ITEMS[b].sell - ITEMS[a].sell)[0];
    if (best) { eat(best); return; }
  }
}
const wetMs = l => 720000 + (l || 0) * 120000, DRY_GROW = 0.25, LONG_WET = 864e5;
const farmXpNeed = lv => 20 + lv * 15;
function farmer(pr) {
  const F = pr.farmer = pr.farmer || { lv: 1, xp: 0, pts: 0, sk: {}, water: 4, skv: FARM_SK_V };
  F.sk = F.sk || {};
  if (!F.rowSeedV) { F.rowSeedV = 1; delete F.rowSeed; }   // (2026-12-30: rows' own seeds set by the old S key, mostly by accident, are cleared once: updatePlant)
  // (2026-12-09, the user: "farm skills repeat and need better ones add auto seed etc"): a save from before the new skill list gets every
  // point it spent on farming skills back (Loyal Hound and Auto Feast are unchanged and stay), and one message says so
  // (farmSkillTick). Growth so far is tallied at the old Green Thumb speed first.
  if (F.skv !== FARM_SK_V) {
    F.skv = FARM_SK_V;
    for (const P of pr.farm || []) if (P && P.crop && CROPS[P.crop] && P.t != null) settlePlot(P, pr);
    let back = 0;
    for (const k of ['thumb', 'soak', 'can', 'spout', 'harvest', 'saver']) { back += F.sk[k] || 0; F.sk[k] = 0; }
    delete F.sk.spout; delete F.sk.saver;
    if (back) { F.pts = (F.pts || 0) + back; F.renewed = 1; }
    F.water = Math.min(F.water ?? 4, 4);
  }
  for (const k in FARM_SKILLS) F.sk[k] = F.sk[k] || 0;
  return F;
}
const canCap = pr => 4 + farmer(pr).sk.can;
// a full field grows 30% faster on top of Green Thumb. (2026-12-21, outpost farms) each field counts on its own: 15 of
// Hearthvale's 21 plots growing, or 8 of an outpost's 10. The Scarecrow stands in Hearthvale's field, so only it gets the 10%.
const fullNeed = town => town == null ? 15 : town === DIM ? DIMF.full : 8;
// (2026-12-24: counted once per field every quarter second, not once per plot: the Dimensional Farm alone has 154 plots)
const FULL_MEMO = new WeakMap();
const fullField = (pr, town = null) => {
  const farm = pr.farm; if (!farm) return false;
  let M = FULL_MEMO.get(farm); const t = performance.now(); if (!M) FULL_MEMO.set(farm, M = {});
  const e = M[town]; if (e && t - e.t < 250) return e.v;
  const v = plotsOf(town).filter(i => farm[i] && farm[i].crop).length >= fullNeed(town); M[town] = { t, v }; return v;
};
const growMul = (pr, town = null) => (1 + farmer(pr).sk.thumb * 0.1) * (fullField(pr, town) ? 1.3 : 1) * ((town == null || town === DIM) && itemCount(pr, 'scarecrow') ? 1.1 : 1);   // (a Scarecrow: farm idea 35)
// (which plot a crop stands in, remembered and checked: looking through the whole farm for each plot was slow with the Dimensional Farm)
const PLOT_IX = new WeakMap();
const plotIndex = (pr, P) => { const farm = pr.farm || []; let i = PLOT_IX.get(P); if (i === undefined || farm[i] !== P) { i = farm.indexOf(P); if (P && typeof P === 'object') PLOT_IX.set(P, i); } return i; };
const plotTown = (pr, P) => { const c = farmPlots()[plotIndex(pr, P)]; return c ? c.town : null; };
// Reasons to farm, besides food and gold:
//  · FARMER'S BLESSING — every Farm Level past the first: +1% max HP and +0.5% ATK, for good
//  · GOLDEN HARVEST — about 1 harvest in 16 also turns up a monster card (rank grows with Farm Level)
//  · FARM ORDERS — the Farm Board always has an order up (deliver N of a crop) paying gold, coins and Farm XP
function farmStats(pr, st) {
  const lv = (pr.farmer && pr.farmer.lv || 1) - 1; if (lv <= 0) return;
  st.hp = Math.round(st.hp * (1 + lv * 0.01)); st.atk = Math.round(st.atk * (1 + lv * 0.005) * 10) / 10;
}
// (2026-12-20, farm idea 1, the user's pick "rich soil upgrade": Hearthvale has no free ground for a 4th row) RICH SOIL: at Farm
// Levels 15, 25 and 35 one more row of Hearthvale's field turns rich (top row first); every harvest there gives one more crop
const RICH = { at: [15, 25, 35], row: 7 };
const richRows = pr => RICH.at.filter(l => ((pr.farmer && pr.farmer.lv) || 1) >= l).length;
// (2026-12-21) an outpost's rows are bought at its board instead (farmyard.js RICHT)
const richPlot = (pr, i) => { const c = farmPlots()[i]; if (!c) return false; if (c.town == null) return i < RICH.row * richRows(pr); if (c.town === DIM) return c.row < richRows(pr); return plotsOf(c.town).indexOf(i) < RICHT.row * richTown(pr, c.town); };
const blessingText = lv => `Farmer's Blessing: +${lv - 1}% max HP, +${((lv - 1) * 0.5).toFixed(1).replace('.0', '')}% ATK`;
// (2026-12-20, farm idea 15) THREE ORDERS to choose from (F.orders; ←→ at the board picks one, F.oi), each a different crop.
// F.order is always the chosen one (other files read it). Three delivered on the same day: a bonus (ORDER3).
const ORDER3 = { coins: 3, gold: 300 };
function farmOrder(pr) {
  const F = farmer(pr);
  if (!F.orders) F.orders = F.order ? [F.order] : [];
  while (F.orders.length < 3) {
    const pool = Object.keys(CROPS).filter(k => !CROPS[k].long && !F.orders.some(o => o.crop === k));
    const crop = pick(pool), n = 4 + Math.min(10, Math.floor(F.lv / 2)) + randi(0, 2), I = ITEMS[crop];
    F.orders.push({ crop, n, gold: Math.round(n * I.sell * 2.5), coins: 1 + Math.floor(F.lv / 4), xp: 10 + n * 2 });
  }
  F.oi = Math.max(0, Math.min(F.orders.length - 1, F.oi || 0));
  return (F.order = F.orders[F.oi]);
}
const ordersToday = F => F.ordDay === dayNo() ? F.ordN || 0 : 0;
function deliverOrder(game) {
  const pr = game.profile, F = farmer(pr), O = farmOrder(pr), have = (pr.items || {})[O.crop] || 0;
  if (have < O.n) { game.toast(`Order: ${O.n} × ${ITEMS[O.crop].name} — you have ${have}`, '#ff8a8a'); return; }
  addItem(pr, O.crop, -O.n); seasonGain(game, SEASON.pts.order); pr.gold = (pr.gold || 0) + O.gold; pr.coins = (pr.coins || 0) + O.coins;
  F.orders.splice(F.orders.indexOf(O), 1); F.order = null;
  game.toast(`Order delivered! +${O.gold} G · +${O.coins} coin${O.coins > 1 ? 's' : ''} · +${O.xp} Farm XP`, '#ffd23f');
  if (F.ordDay !== dayNo()) { F.ordDay = dayNo(); F.ordN = 0; }
  if (++F.ordN === 3) { pr.gold += ORDER3.gold; pr.coins += ORDER3.coins; game.toast(`Three orders today! Bonus +${ORDER3.gold} G · +${ORDER3.coins} coins`, '#ffd23f'); }
  farmOrder(pr);
  farmXp(game, O.xp); game.save();
}
function farmXp(game, n) {
  const F = farmer(game.profile); F.xp += n;
  // (2026-12-20, farm idea 12) a small "+N Farm XP" floats up over you, like the damage numbers; one a moment, summed
  { const w = game.world; if (w && ((w.overworld && !w.interior && !w.home) || w.dimFarm) && w.player && typeof floatText === 'function') {
    game.fxpPop = (game.fxpPop || 0) + n;
    if (!game.fxpPopT) game.fxpPopT = setTimeout(() => { const v = game.fxpPop; game.fxpPop = 0; game.fxpPopT = 0; if (v > 0 && game.world === w) floatText(w, w.player.x, w.player.y - 50, `+${v} Farm XP`, '#b8ff8a', 7); }, 120);
  } }
  let up = false;
  while (F.xp >= farmXpNeed(F.lv)) {
    F.xp -= farmXpNeed(F.lv); F.lv++; F.pts++; up = true;
    game.toast(`Farm Level ${F.lv}! +1 farming point · ${blessingText(F.lv)}`, '#b8ff8a');
    // (2026-12-20, farm idea 13) every 10th Farm Level the Blessing brings a gift too: gold, summon coins and fertilizer (the
    // farm titles at 20, 30 and 40 come from titles.js)
    if (RICH.at.includes(F.lv)) game.toast(`Rich soil! Row ${RICH.at.indexOf(F.lv) + 1} of Hearthvale's field gives one more crop every harvest`, '#d8a070');
    if (F.lv % 10 === 0) { const pr = game.profile, gg = F.lv * 100, cc = F.lv / 10 * 2; pr.gold = (pr.gold || 0) + gg; pr.coins = (pr.coins || 0) + cc;
      if (typeof MAT !== 'undefined' && typeof matGive === 'function') matGive(pr, MAT.fert, 5);
      game.toast(`Farmer's Blessing gift for Farm Level ${F.lv}: +${gg} G · +${cc} coins${typeof matGive === 'function' ? ' · +5 fertilizer' : ''}`, '#ffd23f'); }
  }
  if (up) game.refreshPlayer();   // the blessing's HP and ATK apply at once
  if (up && !F.sk.hound && typeof tipEvent === 'function') tipEvent(game, 'dog');   // how to get the dog
}
// every farm plot in the world: Hearthvale's first (saves keep their plot numbers), then each outpost town's
let FARM_PLOTS = null;
const farmPlots = () => FARM_PLOTS || (FARM_PLOTS = [
  ...VILLAGE.plots.map(([px, py]) => ({ x: TOWN_OX + (px + 1) * T, y: TOWN_OY + (py + 1) * T, town: null })),
  ...OUTPOSTS.flatMap(O => O.plots.map(c => ({ x: c.x, y: c.y, town: O.i }))),
  ...dimPlots()]);   // (the Dimensional Farm's come last, so saves keep their plot numbers; x and y are in its own land)
// THE DIMENSIONAL FARM (js/dimfarm.js) is a land of its own (w.dimFarm). Its plots carry town 'dim', and a plot is only ever near you, or
// drawn, in the land it lies in (the two lands' coordinates overlap)
const DIM = 'dim';
const DIMF = { ox: 9, oy: 7, land: 50, w: 68, h: 68, full: 60, colsA: 2, colsB: 28, per: 7, rows: [8, 11, 14, 17, 20, 23, 31, 34, 37, 40, 43] };
const dimPlots = () => DIMF.rows.flatMap((ry, row) => [DIMF.colsA, DIMF.colsB].flatMap(x0 => Array.from({ length: DIMF.per }, (_, k) => ({ x: (DIMF.ox + x0 + k * 3 + 1) * T, y: (DIMF.oy + ry + 1) * T, town: DIM, row }))));
const plotLand = w => !!w && (!!w.dimFarm || (!!w.overworld && !w.interior));
const plotHere = (w, c) => w.dimFarm ? c.town === DIM : !!w.overworld && !w.interior && c.town !== DIM;
const plotCentre = i => farmPlots()[i];
const plotLocked = (pr, i) => { const t = farmPlots()[i].town; return t === DIM ? !farmer(pr).sk.dim : t != null && !ownsTownHome(pr, t); };
// the wells of the outpost farms (Hearthvale's is VILLAGE.well)
const nearTownWell = w => w.overworld && !w.interior && OUTPOSTS.some(O => Math.hypot(w.player.x - O.well.x, w.player.y - O.well.y) < 26);
const spotAt = ([bx, by]) => ({ x: TOWN_OX + bx * T + 8, y: TOWN_OY + by * T + 12 });
function farmOf(pr) {
  pr.farm = pr.farm || farmPlots().map(() => null);
  while (pr.farm.length < farmPlots().length) pr.farm.push(null);   // the farm grew (more plots, the outpost farms): older saves get them
  pr.farm.forEach((P, i) => { if (P && P.t0 != null) pr.farm[i] = { tilled: true, crop: P.crop, grown: Math.min(CROPS[P.crop].grow, Date.now() - P.t0), t: Date.now(), wet: 0 }; });   // older saves
  return pr.farm;
}
// growth so far, counting only the time the soil has been wet since the last tally
const plotMul = (P, pr) => (CROPS[P.crop].long ? 1 + farmer(pr).sk.rare * FSK.rare : growMul(pr, plotTown(pr, P))) * (P.fert ? CRAFT.fertGrow : 1) * (typeof fpGrow === 'function' ? fpGrow(pr, P) : 1);   // (fertilized soil grows faster: craft.js)
function plotGrown(P, pr, now = Date.now()) {
  const wet = Math.max(0, Math.min(now, P.wet) - P.t), dry = Math.max(0, now - Math.max(P.t, P.wet));
  return P.grown + (wet + dry * DRY_GROW) * plotMul(P, pr);
}
function settlePlot(P, pr) { const now = Date.now(); P.grown = plotGrown(P, pr, now); P.t = now; }
function plotProgress(P, pr) { return P ? Math.min(1, plotGrown(P, pr) / CROPS[P.crop].grow) : 0; }
const plotWet = P => Date.now() < P.wet;
const mmss = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const timeLeft = ms => ms >= 864e5 ? `${Math.floor(ms / 864e5)}d ${Math.floor(ms % 864e5 / 36e5)}h` : ms >= 36e5 ? `${Math.floor(ms / 36e5)}h ${Math.floor(ms % 36e5 / 6e4)}m` : mmss(ms);
function nearPlot(w) {
  if (!w.overworld && !w.dimFarm) return -1;
  const p = w.player; let best = -1, bd = 26;
  farmPlots().forEach((c, i) => { if (Math.abs(c.x - p.x) > 40 || (c.town === DIM) !== !!w.dimFarm) return; const d = Math.hypot(p.x - c.x, p.y - c.y - 4); if (d < bd) { bd = d; best = i; } });
  return best;
}
const nearSpot = (w, spot) => { if (!w.overworld) return false; const c = spotAt(spot); return Math.hypot(w.player.x - c.x, w.player.y - c.y) < 26; };
function plotInteract(game, i) {
  const pr = game.profile, farm = farmOf(pr), P = farm[i], F = farmer(pr), c = plotCentre(i), w = game.world;
  if (plotLocked(pr, i) && c.town === DIM) { game.toast('Learn Dimensional Farm at the Farm Board first', '#ffd27a'); return; }
  if (plotLocked(pr, i)) { const O = OUTPOSTS[c.town]; game.toast(`This field belongs to the house for sale in ${O.name} (${fmtG(O.price)}) — buy it to farm here`, '#ffd27a'); return; }
  if (!plotOpen(pr, i)) { game.toast('This plot is locked. Unlock it at the Farm Board', '#ffd27a'); return; }
  if (!P) {   // till the rough ground: this plot and the rough plots next to it in the same row of the same field (one press per row)
    const row = [i];
    for (const dir of [-1, 1]) for (let j = i + dir; ; j += dir) { const cj = farmPlots()[j]; if (!cj || cj.town !== c.town || Math.abs(cj.y - c.y) > 2 || farm[j] || plotLocked(pr, j) || !plotOpen(pr, j)) break; row.push(j); }
    for (const j of row) { farm[j] = { tilled: true }; const cj = farmPlots()[j]; for (let k = 0; k < 4; k++) w.rings.push({ x: cj.x + (k % 2 ? 9 : -9), y: cj.y + (k < 2 ? -6 : 8), r: 9, t: -k * 60, col: '#c88a5a' }); }
    farmXp(game, row.length); game.save();
    game.toast(row.length > 1 ? `Tilled ${row.length} plots — now plant some seeds (Enter, or R in the seed list for the whole row)` : 'Tilled the soil — now plant some seeds (Enter)', '#d8a070');
    return;
  }
  if (!P.crop) { game.openMenu(plantMenu(i)); return; }
  const k = plotProgress(P, pr), grow = CROPS[P.crop].grow;
  if (k >= 1) { harvestPlot(game, i); return; }
  const left = (grow - plotGrown(P, pr)) / plotMul(P, pr);
  if (plotWet(P)) { game.toast(`${ITEMS[P.crop].name} — ${timeLeft(left)} of growing left · soil wet for ${timeLeft(P.wet - Date.now())}`, '#c8e8a0'); return; }
  if (F.water <= 0) { game.toast('Your watering can is empty — refill it at the well by the Farm Board' + (c.town === DIM ? ', or the fountain' : ', or the lake shore'), '#9fd8ff'); return; }
  settlePlot(P, pr); P.wet = Date.now() + (CROPS[P.crop].long ? LONG_WET : wetMs(F.sk.soak)); F.water--;
  // WATERING CAN (Farm Board skill): the same fill also waters up to canReach dry, growing plots on each side, in the same row
  // of the same field, stopping at a gap (rough ground, an empty, wet, ripe or locked plot)
  let more = 0;
  for (const dir of [-1, 1]) for (let s = 1; s <= canReach(F.sk.can); s++) {
    const j = i + dir * s, Q = farm[j], cj = farmPlots()[j];
    if (!Q || !Q.crop || !cj || cj.town !== c.town || Math.abs(cj.y - c.y) > 2 || plotLocked(pr, j) || !plotOpen(pr, j) || plotWet(Q) || plotProgress(Q, pr) >= 1) break;
    settlePlot(Q, pr); Q.wet = Date.now() + (CROPS[Q.crop].long ? LONG_WET : wetMs(F.sk.soak)); more++;
    w.rings.push({ x: cj.x, y: cj.y, r: 14, t: -60 * s, col: '#7ac8ff' });
  }
  farmXp(game, 1 + more); game.save();
  game.toast(`Watered the ${ITEMS[P.crop].name.toLowerCase()}${more ? ` and ${more} more` : ''} · can ${F.water}/${canCap(pr)}`, '#9fd8ff');
  w.rings.push({ x: c.x, y: c.y, r: 18, t: 0, col: '#7ac8ff' }, { x: c.x, y: c.y, r: 10, t: -100, col: '#ffffff' });
}
// HARVEST ONE PLOT (Enter on a ripe plot, the row harvest in farmrow.js, a friend's help in netfarm.js, and Auto Harvest with
// auto = true: no per-plot message or save, the caller sums them up). Returns how many crops went into the bag.
// (2026-12-09, the user: "farm skills repeat and need better ones add auto seed etc"): Rich Harvest (extra crops and seeds back in
// one track), Golden Crops and Auto Seed are rolled here. The harvest message keeps its exact wording: farmrow.js reads it.
function harvestPlot(game, i, auto = false) {
  const pr = game.profile, farm = farmOf(pr), P = farm[i], F = farmer(pr), c = plotCentre(i), w = game.world, crop = P.crop, grow = CROPS[crop].grow;
  const onMap = plotLand(w) && plotHere(w, c) && !(auto && w.rings.length > 40), note = farmNote(game);
  const [a, b] = CROPS[crop].yield, sk = F.sk, r = Math.random();
  let n = a + Math.floor(Math.random() * (b - a + 1));
  const rich = r < sk.harvest * 0.04 ? 2 : r < sk.harvest * 0.14 ? 1 : 0; n += rich;
  // (2026-12-20, farm idea 20) Rich Harvest's bonus pops up over the plot ("+2!"), only when you pick it yourself
  if (rich && !auto && onMap && typeof floatText === 'function') floatText(w, c.x, c.y - 26, `+${rich}!`, '#8fffb0', 8);
  n += builtLv(pr, 'silo', c.town);
  if (P.fert) n++;
  if (richPlot(pr, i)) n++;
  // (2026-12-20, farm idea 32) the truck's bed carries a little more: with the pickup in your garage, 1 in 5 harvests you pick yourself +1
  if (!auto && pr.garage && pr.garage.owned && Object.values(pr.garage.owned).some(Boolean) && Math.random() < 0.2) n++;
  // (2026-12-20, farm idea 35) a Bee Box: the flowering crops may give one more
  if (['berry', 'nectarine', 'pumpkin'].includes(crop) && itemCount(pr, 'beebox') && Math.random() < 0.3) n++;
  // (2026-12-20, farm idea 10) a Moonflower picked at night, while it blooms, gives one more
  if (crop === 'moonflower' && typeof isNight === 'function' && isNight(pr)) n++;
  // a better hoe from the Workshop turns up more
  if (Math.random() < hoeBonus(pr)) n++;
  // the soil stays tilled: plant again straight away
  addItem(pr, crop, n); seasonHarvest(game, crop); farm[i] = { tilled: true };
  let extra = '';
  if (!CROPS[crop].long && Math.random() < 0.25 + sk.harvest * 0.07) { const sid = 'seed_' + crop, m = 1 + (Math.random() < 0.3); addItem(pr, sid, m); extra = ` + ${m} ${ITEMS[sid].name}`; }
  // GOLDEN CROPS: a gold-star crop, bought on the spot for three times its price (paid in gold, so no new item kind)
  const straw = built(pr, 'straw', c.town);   // (the Straw Guardian: farmplus.js)
  if ((sk.gold || straw) && Math.random() < sk.gold * 0.03 + (straw ? FPLUS.gold : 0) && ITEMS['gold_' + crop]) {
    addItem(pr, 'gold_' + crop, 1); note.goldN++; (note.goldK = note.goldK || {})[crop] = (note.goldK[crop] || 0) + 1;
    if (onMap) for (let k = 0; k < 2; k++) w.rings.push({ x: c.x, y: c.y, r: 12 + k * 8, t: -k * 80, col: '#ffd23f' });
  }
  // AUTO SEED: the same crop goes straight back in from a matching seed in your bag
  { const put = sk.seed >= (auto ? 2 : 1) && autoReplant(game, i, crop); if (put) note.seed[put] = (note.seed[put] || 0) + 1; }   // (the crop it put in: a row may have its own Auto Seed seed)
  if (!auto) {
    // (today's market crop sells for double: farmrow.js)
    const hot = typeof marketCrop === 'function' && marketCrop() === crop;
    game.toast(`Harvested ${n} × ${ITEMS[crop].name}${extra}! (${hot ? `worth ${n * ITEMS[crop].sell * MARKET.mul} G at the store today: in demand!` : `worth ${n * ITEMS[crop].sell} G, or cook it`})`, '#8fffb0');
  }
  // GOLDEN HARVEST: a monster card turns up in the soil
  if (Math.random() < 0.06 + sk.harvest * 0.005 + (straw ? FPLUS.cardSoil : 0)) {
    const zi = Math.min(ZONES.length - 1, Math.floor(F.lv / 5)), pool = ZONES[zi].mobs.filter(id => D.monsters[id]);
    // (2026-12-24, the user: "everytime I get back on im rewarded with 3 random cards": Auto Harvest gathers while you are away, and each
    // card it dug up flipped open on your screen. Its cards now wait quietly in the harvest basket by the Farm Board, BASKET_CARDS at most)
    const found = rwCard(pool, Math.min(9, 1 + Math.floor(F.lv / 3)));
    if (auto) { const Q = pr.basketCards = pr.basketCards || []; if (Q.length < BASKET_CARDS) Q.push(found); }
    else game.pickup({ kind: 'card', item: found });
    // (2026-12-20, farm bug check) Auto Harvest's cards are counted and told once (farmNoteFlush), not one message a card
    if (auto) note.cards = (note.cards || 0) + 1; else game.toast('GOLDEN HARVEST! A card was buried in the soil', '#ffd23f');
    if (onMap) for (let k = 0; k < 3; k++) w.rings.push({ x: c.x, y: c.y, r: 16 + k * 10, t: -k * 90, col: '#ffd23f' });
    // (2026-12-20, farm idea 14) a little card back rises out of the soil and fades (drawFarm)
    if (onMap) (w.farmCards = w.farmCards || []).push({ x: c.x, y: c.y, t0: performance.now() });
  }
  farmXp(game, CROPS[crop].xp || 3 + Math.round(grow / 60000) * 2);
  if (!auto) game.save();
  if (onMap) w.rings.push({ x: c.x, y: c.y, r: 20, t: 0, col: '#8fffb0' });
  return n;
}
// AUTO SEED's planting: plantRow's own plot and fertilizer, from a seed_<crop> in the bag. With KEEP 1 on (the Farm Board
// toggle) the last seed of a kind is never used.
// (2026-12-20, farm idea 21) each row can have its own Auto Seed seed (S in the seed list): that seed refills the row instead of
// the crop just picked, while you have some (else the same crop, as before). F.rowSeed = { 'town|y': seed id }
const rowKey = i => { const c = farmPlots()[i]; return `${c.town}|${Math.round(c.y)}`; };
const rowSeedOf = (pr, i) => { const s = (farmer(pr).rowSeed || {})[rowKey(i)]; return s && ITEMS[s] ? s : null; };
function autoReplant(game, i, crop) {
  const pr = game.profile, F = farmer(pr), pickd = rowSeedOf(pr, i), sid = pickd && itemCount(pr, pickd) > (F.keepSeed ? 1 : 0) ? pickd : 'seed_' + crop;
  crop = ITEMS[sid] ? ITEMS[sid].crop : crop;
  // (2026-12-19, tester: "auto seed can't be turned off") the Farm Board's AUTO ON/OFF switch (farmboard.js): off plants nothing
  if (F.autoSeedOff) return false;
  if (!ITEMS[sid] || ITEMS[sid].crop !== crop || plotLocked(pr, i) || !plotOpen(pr, i)) return false;
  if (itemCount(pr, sid) <= (F.keepSeed ? 1 : 0)) return false;
  addItem(pr, sid, -1);
  const fresh = farmOf(pr)[i] = { tilled: true, crop, grown: 0, t: Date.now(), wet: 0 };
  fertilize(pr, fresh); farmXp(game, 2);
  return crop;
}
// DIG UP A GROWING CROP (2026-12-19, tester: stuck replanting Emberroot, and a planted plot could never be cleared). Beside a
// planted plot that is not ripe yet a small "X  Dig up" bubble shows over its prompt; X, or a click or tap on the bubble, asks
// once (confirmask.js zAsk: "Dig up the Emberroot? The seed is lost") and YES takes the crop out, leaving the soil tilled and
// empty for other seeds. X is the log's key in the world (main.js), so the log gives way only while such a plot is beside you
// (the log pill and the phone's LOG button still open it), and before the log unlocks (unlocks.js takes X out) X still digs.
// The ask rides on a 'plant' menu with dig set (updatePlant).
const DIG = { pend: null, btn: null, hooked: false, h: 13 };
// the farm furniture whose Enter comes before a plot's (drawFarm uses the same test for its prompt)
const atFarmFurniture = w => w.dimFarm ? dimGodNear(w) || dimNearBoard(w) || dimNearWell(w) || dimNearCard(w) : nearBasket(w) || nearSpot(w, VILLAGE.board) || nearCamp(w, 'chest') || nearCamp(w, 'fire') || nearSpot(w, VILLAGE.well) || nearTownWell(w) || nearTownBoard(w);
// the plot beside you that can be dug up, or -1 (never a friend's farm in online co-op: a guest sees the host's fields)
function digSpot(game) {
  const w = game && game.world, pr = game && game.profile;
  if (!w || !pr || !plotLand(w) || w.home || (game.net && game.net.role === 'guest') || atFarmFurniture(w)) return -1;
  const i = nearPlot(w), P = i >= 0 ? farmOf(pr)[i] : null;
  return P && P.crop && CROPS[P.crop] && !plotLocked(pr, i) && plotOpen(pr, i) && plotProgress(P, pr) < 1 ? i : -1;
}
const digMenu = i => ({ type: 'plant', plot: i, dig: true, asked: false, cur: 0, scroll: 0 });
function digPlot(game, i) {
  const pr = game.profile, farm = farmOf(pr), P = farm[i], w = game.world;
  if (!P || !P.crop || plotProgress(P, pr) >= 1) return;
  const name = ITEMS[P.crop].name, sid = digSeedBack(pr, P); farm[i] = { tilled: true };
  if (sid) addItem(pr, sid, 1);
  game.save();
  game.toast(sid ? `Dug up the ${name} sprout · its seed went back in your bag` : `Dug up the ${name} · the plot is tilled and empty: plant something new (Enter)`, '#d8a070');
  const c = plotCentre(i); if (w && w.rings) for (let k = 0; k < 3; k++) w.rings.push({ x: c.x + (k - 1) * 8, y: c.y + 2, r: 8, t: -k * 70, col: '#c88a5a' });
}
// the confirm, asked once the carrier menu is open (zAsk keeps the menu it was opened over)
// (2026-12-20, farm idea 5) a crop that has only just sprouted (the first third of its growing) gives its seed back when dug up
const DIG_BACK = 1 / 3;
const digSeedBack = (pr, P) => { const sid = P && P.crop && 'seed_' + P.crop; return sid && ITEMS[sid] && plotProgress(P, pr) < DIG_BACK ? sid : null; };
function digAsk(game, m) {
  const pr = game.profile, P = farmOf(pr)[m.plot];
  if (!P || !P.crop || typeof zAsk !== 'function') { game.closeMenu(); return; }
  const name = ITEMS[P.crop].name, close = () => { if (game.menu === m) game.closeMenu(); }, back = digSeedBack(pr, P);
  zAsk({ title: 'DIG UP THIS CROP?', name: back ? `Dig up the ${name}? It's only a sprout: you get the seed back.` : `Dig up the ${name}? The seed is lost.`, nameCol: '#ffe9a8', lines: ['The plot stays tilled and empty, ready for other seeds.'],
    yes: 'DIG UP', no: 'KEEP IT', col: '#d8a070', onYes: () => { close(); digPlot(game, m.plot); }, onNo: close });
}
// once a frame in the world (hungerTick): a click or tap on the bubble opens the ask. The first time, X is hooked in: the world
// update (main.js, loaded after this file) is wrapped once, outermost, so X beside a growing plot opens the ask before the
// unlock gate or the log read it (the way pats.js hooks Enter at a resting campfire)
function digTick(game) {
  if (!DIG.hooked && typeof updateWorldScene === 'function') {
    DIG.hooked = true; const base = updateWorldScene;
    updateWorldScene = dt => {
      const g = window.GAME, i = g && !g.menu && g.scene === 'world' && hit('KeyX') ? digSpot(g) : -1;
      if (i < 0) return base(dt);
      pressed.delete('KeyX'); g.openMenu(digMenu(i));
    };
  }
  const B = DIG.btn; if (!B || game.menu || performance.now() - B.at > 250 || !clicked(B.x, B.y, B.w, B.h)) return;
  if (digSpot(game) !== B.i) return;
  mouse.click = false; game.openMenu(digMenu(B.i));
}
// the bubble, drawn after the whole world (the drawWorld wrapper below) so people and trees never cover it: X on a keycap and
// "Dig up" on the prompts' own cocoa pill; on a touch screen "Tap: dig up". Its place on screen is kept for the click.
function drawDigBubble() {
  const Q = DIG.pend; DIG.pend = null; if (!Q) { DIG.btn = null; return; }
  const touch = typeof TOUCH !== 'undefined' && TOUCH.on, word = touch ? 'Tap: dig up' : 'Dig up', KS = 7, AS = 7, kw = touch ? 0 : textW('X', KS) + 7, H = DIG.h;
  const W = (kw ? kw + 4 : 0) + textW(word, AS) + 12, x0 = Math.round(Q.x - W / 2), y0 = Math.round(Q.y - H / 2);
  ctx.save(); ctx.setTransform(Q.T);
  ctx.fillStyle = 'rgba(46,28,18,0.78)'; rrect(ctx, x0, y0, W, H, 6.5); ctx.fill();
  ctx.strokeStyle = 'rgba(216,160,112,0.7)'; ctx.lineWidth = 0.6; rrect(ctx, x0 + 0.3, y0 + 0.3, W - 0.6, H - 0.6, 6.5); ctx.stroke();
  if (kw) {
    const kx = x0 + 4, ky = y0 + 1.5, gr = ctx.createLinearGradient(0, ky, 0, ky + 10); gr.addColorStop(0, 'rgba(110,74,46,0.98)'); gr.addColorStop(1, 'rgba(56,36,22,0.98)');
    ctx.fillStyle = gr; rrect(ctx, kx, ky, kw, 10, 2.5); ctx.fill(); ctx.strokeStyle = 'rgba(232,190,100,0.85)'; ctx.lineWidth = 0.6; rrect(ctx, kx + 0.3, ky + 0.3, kw - 0.6, 9.4, 2.5); ctx.stroke();
    text('X', kx + kw / 2, y0 + H / 2 + 0.3, '#ffe9a8', KS);
  }
  text(word, x0 + (kw ? kw + 8 : 6), y0 + H / 2 + 0.3, '#ffd8b0', AS, 'left');
  ctx.restore();
  const T = Q.T, k = ctx.canvas.width / VW || 1;
  DIG.btn = { i: Q.i, x: (T.a * x0 + T.e) / k, y: (T.d * y0 + T.f) / k, w: W * T.a / k, h: H * T.d / k, at: performance.now() };
}
{ const dw = drawWorld; drawWorld = (...a) => { DIG.pend = null; try { return dw(...a); } finally { try { drawDigBubble(); } catch (e) { DIG.pend = null; DIG.btn = null; } } }; }
// what Auto Seed and Golden Crops did since the last second, told once (a whole row harvest gives one message, not one a plot)
const farmNote = game => game.farmNote || (game.farmNote = { seed: {}, gold: 0, goldN: 0 });
function farmNoteFlush(game) {
  const N = game.farmNote; if (!N) return; game.farmNote = null;
  const sn = Object.values(N.seed).reduce((t, v) => t + v, 0);
  if (sn) game.toast(`Replanted ${sn}: ${Object.entries(N.seed).map(([k, v]) => `${v} × ${ITEMS[k].name}`).join(', ')}`, '#8fffb0');
  if (N.goldN) game.toast(`Golden Crops! ${Object.entries(N.goldK || {}).map(([k, v]) => `${v} × Golden ${ITEMS[k].name}`).join(', ')} into your bag`, '#ffd23f');
  if (N.cards) game.toast(`Golden Harvest: ${N.cards} card${N.cards > 1 ? 's wait' : ' waits'} in the basket by the Farm Board`, '#ffd23f');
}
// THE FARM SKILLS THAT WORK ON THEIR OWN, once a second wherever you are (from ripeTick):
//   RAIN CHARM at its top level: a light rain waters every growing plot once each game morning
//   AUTO WATER: every few minutes the sprinklers water the dry, growing plots
//   AUTO HARVEST: ripe crops go into your bag as you walk past (lv 1), from the whole field when you are at it or at home
//   (lv 2), and every ripe crop anywhere once each game morning (lv 3). The Dimensional Farm's are gathered from anywhere at every level,
//   once a minute, straight into your bag (2026-12-25, the user: "the auto picker is also connected to this world so no need to visit
//   everytime")
//   GODLY FISHER: a few fish every 8 minutes
// (2026-12-09, the user: "farm skills repeat and need better ones add auto seed etc")
function farmSkillTick(game) {
  const pr = game.profile, F = farmer(pr), sk = F.sk, w = game.world, now = Date.now(), day = pr.day || 0;
  if (F.renewed) { delete F.renewed; game.toast('Farm skills were renewed — your points are back', '#b8ff8a'); game.save(); }
  if (!pr.farm) { farmNoteFlush(game); return; }
  const open = i => !plotLocked(pr, i) && plotOpen(pr, i);
  const growing = (P, i) => P && P.crop && CROPS[P.crop] && open(i) && plotProgress(P, pr) < 1;
  const water = P => { settlePlot(P, pr); P.wet = Math.max(P.wet || 0, now + (CROPS[P.crop].long ? LONG_WET : wetMs(sk.soak))); };
  let saved = false;
  if (sk.soak >= FARM_SKILLS.soak.max && F.rainDay !== day && typeof dayPhase === 'function' && dayPhase(pr) < DAY.dusk) {
    F.rainDay = day; let n = 0;
    pr.farm.forEach((P, i) => { if (growing(P, i)) { water(P); n++; } });
    if (n) F.rainFx = Date.now();
    if (n) { game.toast(`Rain Charm: today's light rain watered ${n} plot${n > 1 ? 's' : ''}`, '#9fd8ff'); saved = true; }   // (2026-12-20: it falls the first time it can each day, not only in the morning)
  }
  if (sk.sprink) {
    if (!F.sprinkAt || F.sprinkAt > now + 6e5) F.sprinkAt = now + sprinkMin(sk.sprink) * 60000;
    if (now >= F.sprinkAt) {
      F.sprinkAt = now + sprinkMin(sk.sprink) * 60000; let n = 0; F.sprinkFx = now;
      pr.farm.forEach((P, i) => { if (n < sprinkPlots(sk.sprink) && growing(P, i) && !plotWet(P)) { water(P); n++; } });
      if (n) { game.toast(`The sprinklers watered ${n} dry plot${n > 1 ? 's' : ''}`, '#9fd8ff'); saved = true; }
    }
  }
  if (sk.reap) {
    const p = w && w.player, onMap = !!(plotLand(w) && p), home = !!(w && w.home), morning = sk.reap >= 3 && F.reapDay !== day;
    if (morning) F.reapDay = day;
    const pickIt = [];
    // (how far you are from a plot: another land's plots are out of reach, and in the Dimensional Farm the whole field is at hand from level 2)
    const far = c => !onMap || !plotHere(w, c) ? 1e9 : w.dimFarm && sk.reap >= 2 ? 0 : Math.hypot(p.x - c.x, p.y - c.y);
    const sky = now >= (game.skyReapAt || 0);
    pr.farm.forEach((P, i) => {
      if (!P || !P.crop || !CROPS[P.crop] || !open(i) || plotProgress(P, pr) < 1) return;
      const c = plotCentre(i), near = far(c) < (sk.reap >= 2 ? 260 : 40);
      if (near || morning || (sk.reap >= 2 && home) || (sky && c.town === DIM)) pickIt.push(i);
    });
    const inSky = i => plotCentre(i).town === DIM; if (pickIt.some(inSky)) game.skyReapAt = now + 60000;
    for (const [part, sky2] of [[pickIt.filter(i => !inSky(i)), false], [pickIt.filter(inSky), true]]) {
      if (!part.length) continue; const got = {};
      // (2026-12-20, farm idea 23) crops picked while you are away from that field (the morning gathering, or from home) go into
      // the basket by the Farm Board, not your bag: Enter at the basket takes them. Walking past still picks into the bag.
      // (2026-12-25, the user: "harvest basket is connected to all crops": the sky farm's too, while you are not in it)
      const away = sky2 ? !w || !w.dimFarm : !onMap || part.some(i => far(plotCentre(i)) > 260);
      for (const i of part) { const crop = pr.farm[i].crop, n = harvestPlot(game, i, true); got[crop] = (got[crop] || 0) + n; if (away) { addItem(pr, crop, -n); const B = pr.basket = pr.basket || {}; B[crop] = (B[crop] || 0) + n; } }
      game.toast(`Auto Harvest${sky2 && !w.dimFarm ? ' (sky farm)' : ''}: ${Object.entries(got).map(([k, v]) => `${v} × ${ITEMS[k].name}`).join(', ')} ${away ? 'into the basket by the Farm Board' : 'into your bag'}`, '#8fffb0');
      saved = true;
    }
  }
  // (2026-12-20, farm ideas 29, 30, 35) EACH GAME MORNING: the Silo fills the troughs (hungry farmyard animals are fed from Animal
  // Feed or wheat in your bag), the Water Mill grinds wheat into flour (3 wheat each, up to 3, from My Chest first), and a
  // Bee Box gives a jar of honey
  if (F.choreDay !== day) {
    F.choreDay = day; const Y = typeof yardOf === 'function' ? yardOf(pr) : null;
    if (Y && w && w.animals) { let fed = 0;
      for (const A of w.animals) { if (!A.farm || !A.yardKey || A.mini || !built(pr, 'silo', A.town) || yardState(pr, A) !== 'hungry') continue; const food = ['feed', 'wheat'].find(id => itemCount(pr, id) > 0); if (!food) break; addItem(pr, food, -1); Y.fed[A.yardKey] = wellClock(pr); fed++; }
      if (fed) { game.toast(`The Silo filled the troughs: ${fed} animal${fed > 1 ? 's' : ''} fed`, '#ffe9a8'); saved = true; } }
    if (Y && yardTowns().some(t => built(pr, 'mill', t))) { let made = 0; const P = pr.pantry = pr.pantry || {};
      while (made < 3) { const inChest = (P.wheat || 0) >= 3; if (!inChest && itemCount(pr, 'wheat') < 3) break; if (inChest) { P.wheat -= 3; if (!P.wheat) delete P.wheat; } else addItem(pr, 'wheat', -3); made++; }
      if (made) { addItem(pr, 'flour', made); game.toast(`The Water Mill ground ${made * 3} wheat into ${made} Flour`, '#ffe9a8'); saved = true; } }
    if (itemCount(pr, 'beebox') && typeof matGive === 'function') { matGive(pr, 1032, 1); game.toast('Your bees made a jar of Natural Honey', '#ffd27a'); saved = true; }
    if (typeof fpMorning === 'function' && fpMorning(game)) saved = true;
  }
  // (2026-12-20, farm idea 25) YOUR DOG at the farm: now and then it digs up a seed while you are by the field
  if (sk.hound && typeof canHudShown === 'function' && canHudShown(game) && now >= (F.dogAt || 0)) {
    if (F.dogAt) { const sid = pick(['seed_wheat', 'seed_carrot', 'seed_tomato', 'seed_berry', 'seed_lettuce'].filter(s => ITEMS[s])); if (sid) { addItem(pr, sid, 1); game.toast(`Your dog dug up a ${ITEMS[sid].name}!`, '#ffe9a8'); saved = true; } }
    F.dogAt = now + randi(240, 420) * 1000;
  }
  if (sk.fisher) {
    if (!F.fishAt || F.fishAt > now + FISHER.every) F.fishAt = now + FISHER.every;
    if (now >= F.fishAt) { F.fishAt = now + FISHER.every; const n = randi(FISHER.n[0], FISHER.n[1]); addItem(pr, 'fish', n); game.toast(`Godly Fisher caught ${n} Fresh Fish`, '#9fd8ff'); saved = true; }
  }
  farmNoteFlush(game);
  if (saved) game.save();
}
// When a planted crop ripens (checked once a second, wherever you are), say so — a message and the CROPS READY tip.
function ripeTick(game, dt) {
  game.ripeT = (game.ripeT || 0) + dt; if (game.ripeT < 1000) return; game.ripeT = 0;
  const pr = game.profile;
  // the self-working farm skills and the renewed-skills message (2026-12-09)
  farmSkillTick(game);
  if (!pr.farm) return;
  millTick(pr);
  const fresh = [];
  pr.farm.forEach((P, i) => { if (P && P.crop && !P.told && plotProgress(P, pr) >= 1) { P.told = true; if (plotCentre(i).town === DIM && farmer(pr).sk.reap && !(game.world && game.world.dimFarm)) return; fresh.push(i); } });
  if (fresh.length) { ripeRowFx(game, fresh); game.save(); }
  ripeNews(game, fresh);
}
// (2026-12-26, the user: "crop ready shows up way to mich", BUILD IT) every plot told of itself as it ripened, and the big tip came back
// each time. Now plots are gathered for RIPE_NEWS.wait and told in one line, at most once in RIPE_NEWS.every; nothing while you are at
// your field, nor when Auto Harvest gathers it all each morning (level 3); the tip shows once ever.
const RIPE_NEWS = { wait: 20000, every: 600000, near: 320 };
function ripeNews(game, fresh) {
  const pr = game.profile, now = performance.now(); let Q = game.ripeQ; if (!Q || Q.pr !== pr) Q = game.ripeQ = { pr, L: new Set(), t: 0, at: -1e9 };
  if (farmer(pr).sk.reap >= 3) { Q.L.clear(); return; }
  for (const i of fresh) { if (!Q.L.size) Q.t = now; Q.L.add(i); }
  if (!Q.L.size) return;
  const w = game.world, p = w && w.player;
  if (w && p && (w.home || w.dimFarm || (plotLand(w) && farmPlots().some((c, i) => pr.farm[i] && pr.farm[i].crop && plotHere(w, c) && Math.hypot(p.x - c.x, p.y - c.y) < RIPE_NEWS.near)))) { Q.L.clear(); return; }
  if (now - Q.t < RIPE_NEWS.wait || now - Q.at < RIPE_NEWS.every) return;
  const names = [...new Set([...Q.L].map(i => pr.farm[i]).filter(P => P && P.crop && plotProgress(P, pr) >= 1).map(P => ITEMS[P.crop].name.toLowerCase()))].join(', '); Q.L.clear(); if (!names) return;
  Q.at = now;
  game.toast(`Ripe at the farm: ${names} — harvest with Enter on a plot`, '#8fffb0');   // (no 'is / are' to get wrong: 'your wheat are ripe')
  tipEvent(game, 'ripe');
}
// (2026-12-20, farm idea 2) A WHOLE ROW RIPE: when the last growing plot of a row ripens (every open plot of that row of that
// field is planted and ripe, at least 3 of them), a soft music-box chime (sfx.js ripeRow) and a gentle gold sparkle along the row
function ripeRowFx(game, fresh) {
  const pr = game.profile, farm = pr.farm, L = farmPlots(), w = game.world, done = new Set();
  for (const i of fresh) {
    const c = L[i], key = `${c.town}|${c.y}`; if (done.has(key)) continue; done.add(key);
    const row = L.map((q, j) => j).filter(j => L[j].town === c.town && Math.abs(L[j].y - c.y) <= 2 && !plotLocked(pr, j) && plotOpen(pr, j));
    if (row.length < 3 || !row.every(j => farm[j] && farm[j].crop && plotProgress(farm[j], pr) >= 1)) continue;
    if (typeof SFX !== 'undefined' && SFX.ripeRow) SFX.ripeRow();
    if (plotLand(w) && plotHere(w, c) && w.rings) row.forEach((j, k) => w.rings.push({ x: L[j].x, y: L[j].y, r: 11, t: -k * 70, col: '#ffe9a8' }));
  }
}
// the lake along the town's south edge: anywhere on its shore row, Enter fills the watering can
// someone townInteract would talk to (the same 30 px reach): the lake shore's watering can gives way to them (not your
// own partner or pet, who follow you everywhere)
const nearTalker = w => w.actors.some(a => a.role && a.role !== 'partner' && !a.away && !a.pet && Math.hypot(a.x - w.player.x, a.y - w.player.y) < 30);
function nearLake(w) {
  if (!w.overworld || !inTown(w.player.x)) return false;
  return w.player.y >= TOWN_OY + VILLAGE.shoreY * T + 4;   // (the grass shore above the low cliff, or out on the pier)
}
function lakeInteract(game) {
  const pr = game.profile, F = farmer(pr), cap = canCap(pr), p = game.world.player;
  if (F.water >= cap) { game.toast(`Watering can already full (${cap}/${cap})`, '#9fd8ff'); return; }
  F.water = cap; game.save();
  game.toast(`Filled the watering can · ${cap}/${cap}`, '#9fd8ff');
  game.world.rings.push({ x: p.x, y: TOWN_OY + VILLAGE.lakeY * T + 6, r: 14, t: 0, col: '#7ac8ff' }, { x: p.x, y: TOWN_OY + VILLAGE.lakeY * T + 6, r: 8, t: -90, col: '#ffffff' });
}
// growing crops: four plants per plot — sprout, leafy, flowering, then the crop itself shows and sparkles when ripe.
// Wet soil uses the darker soil tile; a dry plot with something growing shows a bobbing water drop.
function drawFarm(w, now) {
  const pr = window.GAME && GAME.profile; if (!pr || (!w.overworld && !w.dimFarm)) return;
  // (Enter opens the board / chest first)
  const farm = farmOf(pr), atFurniture = atFarmFurniture(w), near = atFurniture ? -1 : nearPlot(w), F = farmer(pr);
  if (!w.dimFarm) { { const b = spotAt(VILLAGE.board); drawFarmBoard(F, b.x, b.y); } for (const O of OUTPOSTS) { const b = townBoard(O); if (Math.abs(b.x - w.player.x) < 460) drawFarmBoard(F, b.x, b.y); } for (const S of campSpots()) if (Math.abs(S.fire.x - w.player.x) < 460) { drawPantryChest(S.chest); drawCampfire(S.fire, performance.now()); } }
  if (w.dimFarm) dimSoilDraw(w);
  farmPlots().forEach((c, i) => {
    // (only the field you can see, in the land you are in; the camera stops at a small land's edge, so there it is judged by the screen)
    if ((c.town === DIM) !== !!w.dimFarm) return;
    if (w.dimFarm && w.cam ? c.x < w.cam.x - 24 || c.x > w.cam.x + WVW + 24 || c.y < w.cam.y - 24 || c.y > w.cam.y + WVH + 40 : Math.abs(c.x - w.player.x) > 460 || Math.abs(c.y - w.player.y) > 300) return;
    const P = farm[i];
    if (!plotOpen(pr, i)) ctx.globalAlpha = 0.38;
    if (w.dimFarm) { dimPlotArt(c, i, P, pr, now, near); } else drawSoil(c.x - T, c.y - T, !P ? 2 : P.crop && plotWet(P) ? 1 : 0); ctx.globalAlpha = 1;
    if (P && P.crop && !w.dimFarm) {
      const k = plotProgress(P, pr), stage = k >= 1 ? 3 : Math.floor(k * 3), col = CROPS[P.crop].col, wet = plotWet(P);
      for (let j = 0; j < 4; j++) {
        const x = c.x - 8 + (j % 2) * 16, y = c.y - 4 + Math.floor(j / 2) * 14, sway = Math.sin(now / 600 + j) * 0.8;
        ctx.fillStyle = '#2a7a1a'; ctx.fillRect(Math.round(x), y - 2 - stage * 2, 1, 3 + stage * 2);
        ctx.fillStyle = '#4ab83a';
        if (stage >= 0) { ctx.fillRect(Math.round(x - 2 + sway), y - 3 - stage * 2, 2, 1); ctx.fillRect(Math.round(x + 1 + sway), y - 4 - stage * 2, 2, 1); }
        if (stage >= 1) { ctx.fillStyle = '#5ad04a'; ctx.fillRect(Math.round(x - 3 + sway), y - 5 - stage, 3, 2); ctx.fillRect(Math.round(x + 1 + sway), y - 6 - stage, 3, 2); }
        if (stage === 2) { ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x - 1 + sway), y - 9 - stage, 3, 3); }
      }
      // (2026-12-20, farm bug check: every ripe crop was the same 3 px dot) a ripe plot shows the crop itself, the game's own
      // item picture (the one in the bag), sitting in its leaves
      if (k >= 1 && ITEMS[P.crop]) { ctx.save(); ctx.imageSmoothingEnabled = false; iconCentered('items', itemIcon(P.crop), c.x, c.y + 1, 15); ctx.restore(); }
      if (k >= 1) gleam(c.x + 10, c.y - 16 + Math.sin(now / 300 + i) * 2, 3, '#fff6c8', 0.9);
      else if (!wet) waterDrop(c.x, c.y - 20 + Math.sin(now / 280 + i) * 1.5);
      // (2026-12-20, farm idea 10) RARE CROPS: two soft twinkles in the crop's own colour over the plot, and the time left
      // written small above it (no need to walk up). A ripe Moonflower at night blooms: brighter twinkles (one more when picked)
      if (CROPS[P.crop].long) {
        const night = P.crop === 'moonflower' && k >= 1 && typeof isNight === 'function' && isNight(pr);
        for (let q = 0; q < (night ? 4 : 2); q++) { const ph = now / 900 + q * 2.1 + i; gleam(c.x - 10 + ((q * 13) % 22), c.y - 10 - (q % 2) * 8, 2 + (night ? 1 : 0), col, 0.35 + 0.45 * Math.max(0, Math.sin(ph))); }
        if (k < 1 && near !== i) text(timeLeft((CROPS[P.crop].grow - plotGrown(P, pr)) / plotMul(P, pr)), c.x, c.y - 22, col, 7);
        else if (night && near !== i) text('Blooming: +1 tonight', c.x, c.y - 26, col, 7);
      }
    }
    if (near === i) {
      const label = plotLocked(pr, i) ? c.town === DIM ? 'Learn Dimensional Farm first' : `For sale with the house · ${fmtG(OUTPOSTS[c.town].price)}` : !plotOpen(pr, i) ? 'Locked · unlock at the Farm Board' : !P ? 'Enter: till the soil' : !P.crop ? 'Enter: plant' : plotProgress(P, pr) >= 1 ? 'Enter: harvest' : !plotWet(P) ? `Enter: water  (can ${F.water}/${canCap(pr)})`
        : `${ITEMS[P.crop].name} · ${timeLeft((CROPS[P.crop].grow - plotGrown(P, pr)) / plotMul(P, pr))}`;
      const ly = farmPromptY(w, c.x, c.y - 30); text(label + (P && richPlot(pr, i) && plotOpen(pr, i) ? ' · rich soil' : ''), c.x, ly, '#ffffff', 7);   // (farm idea 1)
      // (2026-12-20, farm idea 18) watering with a Watering Can skill: small blue corner marks on every plot this fill will reach
      if (P && P.crop && !plotWet(P) && plotProgress(P, pr) < 1 && F.water > 0 && canReach(F.sk.can)) canReachMarks(pr, farm, i, now);
      // (2026-12-19, tester) a growing crop can be dug up: its "X  Dig up" bubble goes above the prompt, drawn after the world
      if (!GAME.menu && digSpot(GAME) === i) DIG.pend = { i, x: c.x, y: ly - 15, T: ctx.getTransform() };
    }
  });
  if (w.dimFarm) dimFieldArt(w, pr, F, now); else {
    sprinklers(w, F, now);
    fieldHelpers(w, pr, now);
    { const b = basketSpot(); if (Math.abs(b.x - w.player.x) < 460) drawBasket(b, pr, w); }
    marketSign(w, now);
  }
  charmRain(w, F, now);
  if (w.farmCards && w.farmCards.length) {
    const t = performance.now(); w.farmCards = w.farmCards.filter(f => t - f.t0 < 1400);
    for (const f of w.farmCards) { const e = (t - f.t0) / 1400, up = Math.min(1, e * 2.2), a = e < 0.7 ? 1 : 1 - (e - 0.7) / 0.3, sq = Math.abs(Math.cos(e * Math.PI * 2));
      ctx.save(); ctx.globalAlpha = a; drawCardBack(Math.round(f.x - 5 * sq), Math.round(f.y - 6 - up * 20), Math.max(1, Math.round(10 * sq)), 14, t, { glow: '#ffd23f', blur: 4 }); ctx.restore(); }
  }
  if (w.dimFarm) return;
  if (nearLake(w) && nearPlot(w) < 0 && !nearTalker(w)) text(`Enter: fill watering can  (${F.water}/${canCap(pr)})`, w.player.x, w.player.y - 38, '#9fe8ff', 7);
  { const c = nearCamp(w, 'fire'); if (c) text('Enter: Campfire (snacks & meals)', c.x, farmPromptY(w, c.x, c.y - 42), '#ffc890', 7); }
  if (nearSpot(w, VILLAGE.well)) { const c = spotAt(VILLAGE.well); text(`Enter: Well (fill the watering can ${F.water}/${canCap(pr)})`, c.x, farmPromptY(w, c.x, c.y - 40), '#9fd8ff', 7); }
  for (const O of OUTPOSTS) if (Math.hypot(w.player.x - O.well.x, w.player.y - O.well.y) < 26) text(`Enter: Well (fill the watering can ${F.water}/${canCap(pr)})`, O.well.x, farmPromptY(w, O.well.x, O.well.y - 40), '#9fd8ff', 7);
  { const c = nearCamp(w, 'chest'), n = pantryCount(pr); if (c) text(`Enter: My Chest${n ? `  (${n} stored)` : ''}`, c.x, farmPromptY(w, c.x, c.y - 30), '#ffe9a8', 7); }
  { const O = nearTownBoard(w), c = O ? townBoard(O) : nearSpot(w, VILLAGE.board) && !nearBasket(w) ? spotAt(VILLAGE.board) : null; if (c) text(`Enter: Farm Board${F.pts ? `  (${F.pts} point${F.pts > 1 ? 's' : ''} to spend!)` : ''}`, c.x, farmPromptY(w, c.x, c.y - 36), F.pts ? '#b8ff8a' : '#ffffff', 7); }
}
// (2026-12-20, farm idea 22) AUTO WATER'S SPRINKLERS stand in the gaps of Hearthvale's field, one more per level (up to 5), in the
// game's pixel style (a brass head on a little grey post); for 3 s after they run they spray (F.sprinkFx)
const SPRINKS = [[20, 27], [26, 27], [32, 27], [17, 30], [23, 30], [29, 30]];
function sprinklers(w, F, now, at = null) {   // (at: the Dimensional Farm's own spots, in its land)
  const n = F.sk.sprink || 0; if (!n || (w.interior && !at)) return;
  const spray = F.sprinkFx && Date.now() - F.sprinkFx < 3000;
  for (const [x, y] of (at || SPRINKS.map(([bx, by]) => [TOWN_OX + bx * T + 8, TOWN_OY + by * T + 10])).slice(0, at ? n * 6 : n)) {
    if (Math.abs(x - w.player.x) > 460) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 2, y + 1, 5, 1);
    ctx.fillStyle = '#6a6a7a'; ctx.fillRect(x, y - 6, 1, 7); ctx.fillStyle = '#9a9aaa'; ctx.fillRect(x - 1, y, 3, 1);
    ctx.fillStyle = '#c89a3a'; ctx.fillRect(x - 1, y - 8, 3, 2); ctx.fillStyle = '#f0d070'; ctx.fillRect(x - 1, y - 8, 1, 1);
    if (spray) for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 + now / 300, r = 4 + ((now / 40 + k * 3) % 12); ctx.fillStyle = k % 3 ? '#9fd8ff' : '#e8f6ff'; ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y - 8 + Math.sin(a) * r * 0.5 - (12 - r) * 0.3), 1, 1); }
  }
}
// (2026-12-20, farm idea 35) the Scarecrow and the Bee Box stand on the grass at the east end of Hearthvale's field while you own one
const HELPER_AT = { scarecrow: [35, 26], beebox: [35, 31] };
function fieldHelpers(w, pr, now) {
  if (w.interior) return;
  if (itemCount(pr, 'scarecrow')) { const x = TOWN_OX + HELPER_AT.scarecrow[0] * T + 8, y = TOWN_OY + HELPER_AT.scarecrow[1] * T + 12;
    if (Math.abs(x - w.player.x) < 460) { const sw = Math.round(Math.sin(now / 900)); ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 3, y + 1, 7, 1);
      ctx.fillStyle = '#7a5230'; ctx.fillRect(x, y - 18, 1, 19); ctx.fillRect(x - 7, y - 13, 15, 1);
      ctx.fillStyle = '#5a7ac8'; ctx.fillRect(x - 3, y - 14, 7, 7); ctx.fillStyle = '#c84a3a'; ctx.fillRect(x - 3, y - 11, 7, 1);
      ctx.fillStyle = '#e8c85a'; ctx.fillRect(x - 8 + sw, y - 13, 2, 2); ctx.fillRect(x + 7 + sw, y - 13, 2, 2); ctx.fillRect(x - 2, y - 7, 1, 2); ctx.fillRect(x + 2, y - 7, 1, 2);
      ctx.fillStyle = '#f0d8a8'; ctx.fillRect(x - 2, y - 19, 5, 4); ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x - 1, y - 18, 1, 1); ctx.fillRect(x + 1, y - 18, 1, 1);
      ctx.fillStyle = '#c89a3a'; ctx.fillRect(x - 4, y - 20, 9, 1); ctx.fillRect(x - 2, y - 22, 5, 2); } }
  if (itemCount(pr, 'beebox')) { const x = TOWN_OX + HELPER_AT.beebox[0] * T + 8, y = TOWN_OY + HELPER_AT.beebox[1] * T + 12;
    if (Math.abs(x - w.player.x) < 460) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 6, y + 1, 13, 1);
      ctx.fillStyle = '#8a5a30'; ctx.fillRect(x - 5, y - 1, 2, 2); ctx.fillRect(x + 4, y - 1, 2, 2);
      ctx.fillStyle = '#f0e6d2'; ctx.fillRect(x - 6, y - 9, 13, 8); ctx.fillStyle = '#c8b898'; ctx.fillRect(x - 6, y - 5, 13, 1); ctx.fillStyle = '#d8a040'; ctx.fillRect(x - 7, y - 11, 15, 2);
      ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x - 1, y - 3, 3, 1);
      for (let k = 0; k < 3; k++) { const a = now / (500 + k * 90) + k * 2; ctx.fillStyle = '#ffd23f'; ctx.fillRect(Math.round(x + Math.cos(a) * (7 + k * 2)), Math.round(y - 12 + Math.sin(a * 1.7) * 4), 1, 1); } } }
}
// (2026-12-20, farm idea 23) THE HARVEST BASKET beside Hearthvale's Farm Board: Auto Harvest's crops from while you were away
const BASKET_AT = [14, 27];   // (the end of the grass gap between the field's first two rows, beside the Farm Board)
const basketSpot = () => spotAt(BASKET_AT);
const nearBasket = w => { if (!w.overworld || w.interior) return false; const b = basketSpot(); return Math.hypot(w.player.x - b.x, w.player.y - b.y) < 16; };
const BASKET_CARDS = 30, basketC = pr => (pr.basketCards || []).length;
const basketN = pr => Object.values(pr.basket || {}).reduce((s, n) => s + n, 0);
// (2026-12-25, the user: "harvest basket is connected to all crops") Enter at the basket also gathers every ripe crop of every field you
// own: Hearthvale, the outposts and the Dimensional Farm. Looked at again once a second for its prompt.
const basketRipeAll = pr => { const L = farmPlots(), out = []; if (pr.farm) L.forEach((c, i) => { const P = pr.farm[i]; if (P && P.crop && CROPS[P.crop] && !plotLocked(pr, i) && plotOpen(pr, i) && plotProgress(P, pr) >= 1) out.push(i); }); return out; };
const BASKET_RIPE = { at: 0, n: 0, pr: null };
const basketRipeN = pr => { const B = BASKET_RIPE, now = performance.now(); if (B.pr !== pr || now - B.at > 1000) { B.at = now; B.pr = pr; B.n = basketRipeAll(pr).length; } return B.n; };
function drawBasket(b, pr, w) {
  const x = Math.round(b.x), y = Math.round(b.y), n = basketN(pr), nc = basketC(pr), inside = [n ? `${n} crops` : '', nc ? `${nc} card${nc > 1 ? 's' : ''}` : ''].filter(Boolean).join(', ');
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 7, y + 1, 14, 2);
  ctx.fillStyle = '#7a4a22'; ctx.fillRect(x - 7, y - 7, 14, 8); ctx.fillStyle = '#a8703a'; for (let r = 0; r < 4; r++) ctx.fillRect(x - 7 + (r % 2), y - 7 + r * 2, 13, 1);
  ctx.fillStyle = '#5a3418'; ctx.fillRect(x - 7, y - 8, 14, 1); ctx.fillRect(x - 5, y - 13, 1, 5); ctx.fillRect(x + 4, y - 13, 1, 5); ctx.fillRect(x - 4, y - 14, 8, 1);
  if (n) { const ks = Object.keys(pr.basket).filter(k => pr.basket[k] > 0).slice(0, 3); ctx.save(); ctx.imageSmoothingEnabled = false; ks.forEach((k, j) => iconCentered('items', itemIcon(k), x - 4 + j * 4, y - 9, 9)); ctx.restore(); }
  if (nearBasket(w)) { const r = basketRipeN(pr), s = [inside, r ? `${r} ripe plot${r > 1 ? 's' : ''}` : ''].filter(Boolean).join(' + '); const t = s ? `Enter: gather everything (${s})` : 'The harvest basket: nothing ripe in any field', ty = farmPromptY(w, x, y - 24); if (!s) { const wv = textW(t, 7) + 10; ctx.fillStyle = 'rgba(16,10,6,0.8)'; rrect(ctx, x - wv / 2, ty - 6, wv, 12, 4); ctx.fill(); } text(t, x, ty, '#ffe9a8', 7); }
}
function basketTake(game) {
  const pr = game.profile, ripe = basketRipeAll(pr), got = {};
  for (const i of ripe) { const crop = pr.farm[i].crop; got[crop] = (got[crop] || 0) + harvestPlot(game, i, true); }
  if (ripe.length) { BASKET_RIPE.at = 0; farmNoteFlush(game); game.toast(`Gathered ${ripe.length} plot${ripe.length > 1 ? 's' : ''} from all your fields: ${Object.entries(got).map(([k, v]) => `${v} × ${ITEMS[k].name}`).join(', ')}`, '#8fffb0'); game.save(); }
  const B = pr.basket || {}, n = basketN(pr), Q = pr.basketCards || []; if (!n && !Q.length) { if (!ripe.length) game.toast('Nothing in the basket, and nothing is ripe in any field yet', '#c9c1a8'); return; }
  for (const [k, v] of Object.entries(B)) if (v > 0 && ITEMS[k]) addItem(pr, k, v);
  if (Q.length) { pr.basketCards = []; for (const c of Q) { game.pickup({ kind: 'card', item: c }); } game.reveals.length = 0; game.toast(`Took ${Q.length} card${Q.length > 1 ? 's' : ''} from the basket: ${Q.slice(0, 3).map(cardName).join(', ')}${Q.length > 3 ? '…' : ''}`, '#ffd23f'); }
  if (n) game.toast(`Took the basket: ${Object.entries(B).filter(([, v]) => v > 0).map(([k, v]) => `${v} × ${ITEMS[k].name}`).join(', ')}`, '#8fffb0'); pr.basket = {}; game.save();
}
// (2026-12-20, farm idea 18) the plots one watering reaches (the same walk as plotInteract): small blue pixel corners
function canReachMarks(pr, farm, i, now) {
  const c = plotCentre(i), F = farmer(pr), L = [i];
  for (const dir of [-1, 1]) for (let s = 1; s <= canReach(F.sk.can); s++) {
    const j = i + dir * s, Q = farm[j], cj = farmPlots()[j];
    if (!Q || !Q.crop || !cj || cj.town !== c.town || Math.abs(cj.y - c.y) > 2 || plotLocked(pr, j) || !plotOpen(pr, j) || plotWet(Q) || plotProgress(Q, pr) >= 1) break;
    L.push(j);
  }
  if (L.length < 2) return;
  ctx.save(); ctx.globalAlpha = 0.65 + 0.3 * Math.sin(now / 260); ctx.fillStyle = '#9fe8ff';
  for (const j of L) { const q = plotCentre(j), x0 = Math.round(q.x - T), y0 = Math.round(q.y - T), s = 2 * T - 1;
    for (const [dx, dy, sx, sy] of [[0, 0, 1, 1], [s, 0, -1, 1], [0, s, 1, -1], [s, s, -1, -1]]) { ctx.fillRect(x0 + dx + (sx < 0 ? -3 : 0), y0 + dy, 4, 1); ctx.fillRect(x0 + dx, y0 + dy + (sy < 0 ? -3 : 0), 1, 4); } }
  ctx.restore();
}
// (2026-12-20, farm idea 19) RAIN CHARM'S RAIN: for 25 s after it waters the field, light pixel rain falls on Hearthvale's field
// (thin streaks and tiny splashes in the game's water blue; nothing over the rest of the screen)
function charmRain(w, F, now) {
  if (!F.rainFx || (w.interior && !w.dimFarm)) return; const age = Date.now() - F.rainFx; if (age > 25000) return;
  const top = farmPlots().filter(c => w.dimFarm ? c.town === DIM : c.town == null), drops = w.dimFarm ? 480 : 60, x0 = Math.min(...top.map(c => c.x)) - T, x1 = Math.max(...top.map(c => c.x)) + T, y0 = Math.min(...top.map(c => c.y)) - 2 * T, y1 = Math.max(...top.map(c => c.y)) + T;
  if (w.player.x < x0 - 460 || w.player.x > x1 + 460) return;
  const fade = Math.min(1, age / 2000, (25000 - age) / 3000);
  ctx.save(); ctx.globalAlpha = 0.8 * fade;
  for (let k = 0; k < drops; k++) {
    const sx = x0 + ((k * 97) % (x1 - x0)); if (drops > 60 && w.cam && (sx < w.cam.x || sx > w.cam.x + WVW)) continue;
    const sp = 0.12 + (k % 5) * 0.015, yy = y0 + ((now * sp + k * 53) % (y1 - y0));
    ctx.fillStyle = '#e8f6ff'; ctx.fillRect(Math.round(sx), Math.round(yy), 1, 4);
    if (yy > y1 - 8) { ctx.fillStyle = '#9fd8ff'; ctx.fillRect(Math.round(sx) - 1, Math.round(y1 - 2), 3, 1); }
  }
  ctx.restore();
}
// (2026-12-20, farm idea 16) MARKET DAY at the Grocer: today's double-price crop, its picture and "×2 today", on a small dark
// plate over the Grocer's head in Hearthvale
function marketSign(w, now) {
  if (typeof marketCrop !== 'function' || w.interior) return;
  const a = w.actors.find(q => q.role === 'shop_item' && typeof inTown === 'function' && inTown(q.x)); if (!a || Math.abs(a.x - w.player.x) > 460 || Math.abs(a.y - w.player.y) > 300) return;
  const id = marketCrop(); if (!ITEMS[id]) return;
  const s = '×2 today', tw = textW(s, 7) + 22, x = Math.round(a.x - tw / 2), y = Math.round(a.y - (a.h || 28) - 34);
  ctx.fillStyle = 'rgba(22,15,9,0.82)'; rrect(ctx, x, y, tw, 13, 3); ctx.fill(); ctx.strokeStyle = '#c89a4a'; ctx.lineWidth = 0.8; rrect(ctx, x + 0.4, y + 0.4, tw - 0.8, 12.2, 3); ctx.stroke();
  ctx.save(); ctx.imageSmoothingEnabled = false; iconCentered('items', itemIcon(id), x + 9, y + 6.5, 10); ctx.restore();
  text(s, x + 17, y + 6.8, '#ffd27a', 7, 'left');
}
// (2026-12-20, farm bug check: "Enter: till the soil" sat on the title badge over your head when you stood just below a plot)
// a farm prompt that would land on the hero's title (titles.js drawHeroTitle, drawn over everything) moves up above it
function farmPromptY(w, x, y) {
  const pr = window.GAME && GAME.profile, p = w.player;
  if (!pr || !pr.title || typeof TITLE_BY === 'undefined' || !TITLE_BY[pr.title] || !p || Math.abs(x - p.x) > 80) return y;
  const ty = p.y - (p.h || 28) * (p.scale || 1) - 24;
  return Math.abs(y - ty) < 12 ? ty - 12 : y;
}
// (2026-12-20, farm idea 3) the HUD's watering-can meter shows while you are out on the map within reach of one of your open plots
function canHudShown(game) {
  const w = game.world, pr = game.profile, p = w && w.player;
  if (game.scene !== 'world' || !p || !plotLand(w) || w.home || !pr.farm) return false;
  return farmPlots().some((c, i) => (c.town === DIM) === !!w.dimFarm && Math.abs(c.x - p.x) < 220 && Math.abs(c.y - p.y) < 160 && !plotLocked(pr, i) && plotOpen(pr, i));
}
// a 2x2-tile plot of soil: the four corner tiles of the chosen 3x3 farmland autotile
function drawSoil(x, y, v) {
  const im = img(D.farmTiles); if (!im || !im.complete || !im.naturalWidth) return;
  x = Math.round(x); y = Math.round(y);
  ctx.drawImage(soilArt(im, x, y, v), x, y);
}
// each plot is built once on its own canvas: the soil, then its edge bitten away for real, so the lawn around it shows
// through whatever colour it is (a painted fringe of grass never quite matched it and left a square outline)
const SOIL_ART = new Map();
function soilArt(im, x, y, v) {
  const key = `${x}|${y}|${v}`; let c = SOIL_ART.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  for (const [sx, sy, dx, dy] of [[0, 0, 0, 0], [32, 0, 16, 0], [0, 32, 0, 16], [32, 32, 16, 16]]) g.drawImage(im, v * 48 + sx, sy, 16, 16, dx, dy, 16, 16);
  g.translate(-x, -y); soilFringe(g, x, y, 32); SOIL_ART.set(key, c); return c;
}
// the grass eats into the soil's edge: ragged bites, rounded corners, a few blades poking over the rim and a damp band
// just inside, so a plot sits in the lawn instead of on top of it
const GRASS_DK = '#8fd860', SOIL_DAMP = 'rgba(150,80,40,0.35)';
function soilFringe(g, x, y, s) {
  const h = (a, b) => { let n = (a * 374761393 + b * 668265263) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) % 1000 / 1000; };
  g.fillStyle = SOIL_DAMP; g.fillRect(x + 2, y + 2, s - 4, 1); g.fillRect(x + 2, y + s - 3, s - 4, 1); g.fillRect(x + 2, y + 3, 1, s - 6); g.fillRect(x + s - 3, y + 3, 1, s - 6);
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
  for (let i = 0; i < s; i += 2) {   // ragged edges: 1–2 px bites along all four sides
    const a = 1 + Math.floor(h(x + i, y) * 2.2), b = 1 + Math.floor(h(x + i, y + s) * 2.2), c = 1 + Math.floor(h(x, y + i) * 2.2), d = 1 + Math.floor(h(x + s, y + i) * 2.2);
    g.fillRect(x + i, y, 2, a); g.fillRect(x + i, y + s - b, 2, b); g.fillRect(x, y + i, c, 2); g.fillRect(x + s - d, y + i, d, 2);
  }
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + s, y, -1, 1], [x, y + s, 1, -1], [x + s, y + s, -1, -1]]) {   // rounded corners
    g.fillRect(sx > 0 ? cx : cx - 4, sy > 0 ? cy : cy - 4, 4, 4);
    g.fillRect(sx > 0 ? cx + 4 : cx - 5, sy > 0 ? cy : cy - 2, 1, 2); g.fillRect(sx > 0 ? cx : cx - 2, sy > 0 ? cy + 4 : cy - 5, 2, 1);
  }
  g.globalCompositeOperation = 'source-over'; g.fillStyle = GRASS_DK;
  for (let i = 3; i < s - 3; i += 5) {   // blades of grass leaning over the rim
    if (h(x + i, y + 7) < 0.55) g.fillRect(x + i, y + 2, 1, 2);
    if (h(x + i, y + 9) < 0.55) g.fillRect(x + i, y + s - 4, 1, 2);
    if (h(x + 3, y + i) < 0.5) g.fillRect(x + 2, y + i, 2, 1);
    if (h(x + 5, y + i) < 0.5) g.fillRect(x + s - 4, y + i, 2, 1);
  }
}
function waterDrop(x, y) {
  x = Math.round(x); y = Math.round(y);
  ctx.fillStyle = '#2a1c12'; ctx.fillRect(x - 3, y - 1, 7, 6); ctx.fillRect(x - 2, y - 3, 5, 9); ctx.fillRect(x - 1, y - 5, 3, 2);
  ctx.fillStyle = '#3a8ae8'; ctx.fillRect(x - 2, y - 1, 5, 5); ctx.fillRect(x - 1, y - 3, 3, 8); ctx.fillRect(x, y - 4, 1, 1);
  ctx.fillStyle = '#9ad8ff'; ctx.fillRect(x - 1, y - 1, 1, 2);
}
// the Farm Board, built from the game's own wood: a panel cut from the plank fence (object 070) on two of its posts
// (286, one sprite: its two stakes are the legs), two notes pinned on, and a green leaf badge when there are points to spend
function drawFarmBoard(F, bx, by) {
  const X = Math.round(bx), Y = Math.round(by), im = img(D.objects.img);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(X, Y + 1, 12, 3, 0, 0, Math.PI * 2); ctx.fill();
  if (im && im.complete) {
    ctx.imageSmoothingEnabled = false;
    const post = objRec('286', 2); if (post) ctx.drawImage(im, post[0], post[1], post[2], post[3], X - Math.round(post[2] / 2), Y - post[3] + 2, post[2], post[3]);   // its two stakes are the legs
    const pl = objRec('070', 0); if (pl) { ctx.fillStyle = '#2a1408'; ctx.fillRect(X - 14, Y - 30, 28, 18); ctx.drawImage(im, pl[0] + 4, pl[1] + 3, 26, 16, X - 13, Y - 29, 26, 16); }
  }
  ctx.fillStyle = '#f4ecd8'; ctx.fillRect(X - 9, Y - 26, 7, 8); ctx.fillRect(X + 2, Y - 25, 7, 6);   // the notes
  ctx.fillStyle = '#7a7468'; for (let i = 0; i < 3; i++) { ctx.fillRect(X - 8, Y - 24 + i * 2, 5, 1); if (i < 2) ctx.fillRect(X + 3, Y - 23 + i * 2, 5, 1); }
  ctx.fillStyle = '#c83a3a'; ctx.fillRect(X - 6, Y - 27, 1, 1); ctx.fillRect(X + 5, Y - 26, 1, 1);   // pins
  if (F.pts) { ctx.fillStyle = '#2a1c12'; ctx.fillRect(X + 7, Y - 34, 7, 7); ctx.fillStyle = '#5ac84a'; ctx.fillRect(X + 8, Y - 28, 5, 5); ctx.fillStyle = '#c8f8a0'; ctx.fillRect(X + 9, Y - 27, 2, 2); }
}

// MY CHEST: the chest up and to the left of the Farm Board, where your food is stored
// (every town has one, and they all open the same chest; so has every town a campfire)
let CAMP_SPOTS = null;
const campSpots = () => CAMP_SPOTS || (CAMP_SPOTS = [{ chest: spotAt(VILLAGE.pantry), fire: spotAt(VILLAGE.campfire) }, ...OUTPOSTS.map(O => O.camp)]);
const nearCamp = (w, k) => { if (!w.overworld || w.interior) return null; const S = campSpots().find(q => Math.hypot(w.player.x - q[k].x, w.player.y - q[k].y) < 26); return S ? S[k] : null; };
function drawPantryChest({ x, y }) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x, y + 3, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.imageSmoothingEnabled = false; drawObjSprite(3, 0, x, y + 5);   // the game's own chest (object 003)
}

// ---------------------------------------------------------------- relics
const RELIC_TYPES = {
  atk:  { name: 'Ember Heart',   icon: 51, per: 0.55, fmt: v => `+${v} Attack` },
  def:  { name: 'Titan Shell',   icon: 52, per: 0.45, fmt: v => `+${v} Defence` },
  hp:   { name: 'Life Bloom',    icon: 53, per: 6,    fmt: v => `+${v} HP` },
  mp:   { name: 'Mana Prism',    icon: 54, per: 4,    fmt: v => `+${v} MP` },
  spd:  { name: 'Swift Feather', icon: 55, per: 0.45, fmt: v => `+${v} Speed` },
  crit: { name: "Hunter's Eye",  icon: 56, per: 0.3,  fmt: v => `+${v}% Crit` },
};
// (new pictures 2026-12-27, the user: "looks like it was made for a 1999 game"; tools/build_relic_icons.py; relics found before get them when the save opens)
function relicArt(pr) { for (const r of pr.relics || []) if (r && RELIC_TYPES[r.type]) r.icon = homeIcon(RELIC_TYPES[r.type].icon); }
const SIG_RELIC = { brutal: 'atk', last: 'atk', frenzy: 'atk', hide: 'def', thorns: 'def', barrier: 'def', unstop: 'def',
  regen: 'hp', vamp: 'hp', burst: 'hp', mana: 'mp', frost: 'mp', venom: 'crit', crit: 'crit', evade: 'spd', swift: 'spd' };
const RELIC_MINI_CHANCE = 0.12, PEDESTALS = 6;
function makeRelic(sp, tier, src) {
  const S = SPECIES[sp] || {}, type = SIG_RELIC[S.sig] || pick(Object.keys(RELIC_TYPES)), R = RELIC_TYPES[type];
  const mul = src === 'guardian' ? 2.2 : src === 'hole' ? 1.6 : 1;
  const val = Math.max(1, Math.round((tier + 1) * R.per * mul * 10) / 10);
  return { uid: uid(), type, tier, val, src, name: `${(S.name || 'Ancient').split(' ').pop()}'s ${R.name}`, icon: homeIcon(R.icon) };
}
// bonus from the relics standing on the pedestals (profileStats adds these)
function relicStats(pr) {
  const out = {};
  for (const id of pr.pedestals || []) { const r = id && (pr.relics || []).find(x => x.uid === id); if (r) out[r.type] = Math.round(((out[r.type] || 0) + r.val) * 10) / 10; }
  return out;
}
function relicLine(r) { return `${RELIC_TYPES[r.type].fmt(r.val)} · rank ${RANKS[r.tier]}`; }

// ---------------------------------------------------------------- storage
const sellCard = c => Math.round(6 * Math.pow(c.tier + 1, 2) * (c.fusion ? 2 : 1));
const sellGear = g => Math.round(8 * Math.pow(g.tier + 1, 2) + gearScore(g) * 0.5);

// ================================================================ the home (an interior you can restyle)
// The house is built here (not a decoded interior): a cosy room with plank walls and windows, a rug, bookshelves, a
// bed, a table and chairs, plants and shields on the wall; the storage chest, the hearth (kitchen) and the wardrobe;
// and an arched door at the back into the RELIC HALL, a stone hall of its own where the six pedestals stand in a
// ring around a rune circle. The wardrobe's "layout" picks one of the house styles below (floor, walls, rug).
const HOME_STYLES = [
  { name: 'Oak Cottage',  floor: 24, wall: 37, rug: 21 },
  { name: 'Straw Lodge',  floor: 44, wall: 36, rug: 12 },
  { name: 'Stone Manor',  floor: 33, wall: 18, rug: 21 },
  { name: 'Tatami House', floor: 57, wall: 38, rug: 2 },
];
function buildHomeMap(S) {
  const W = 20, H = 15, M = blankMap(W, H, 100, S.floor);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const wallTop = y === 0 || x === 0 || x === W - 1 || (y === H - 1 && !(x === 9 || x === 10));
    if (wallTop) setTile(M, x, y, 40, 1);
    else if (y <= 2) setTile(M, x, y, (y === 1 || y === 2) && (x === 4 || x === 15) ? 26 : S.wall, 1);   // the back wall, two windows
    else setTile(M, x, y, S.floor);
  }
  for (let y = 8; y <= 11; y++) for (let x = 7; x <= 12; x++) setTile(M, x, y, S.rug);   // the rug
  for (let y = 12; y <= 14; y++) for (const x of [9, 10]) setTile(M, x, y, S.rug);       // a runner to the door
  for (const x of [9, 10]) for (const y of [3, 4]) setSolid(M, x, y, 1);   // the stairwell down to the Relic Hall (drawn by homelife.js drawHallStairs)
  const put = (fi, tx, ty, w = 1, h = 1, dy = 0) => { placeObj(M, 100, fi, tx * WG_T + 8 * w, (ty + 1) * WG_T + dy); for (let y = ty - h + 1; y <= ty; y++) for (let x = tx; x < tx + w; x++) setSolid(M, x, y, 1); };
  put(46, 2, 3); put(48, 4, 3); put(47, 6, 3); put(49, 13, 3);   // bookshelves along the back wall
  put(51, 16, 4, 2, 2);                                         // the bed
  put(50, 18, 4);                                               // a little drawer by it
  put(53, 9, 9, 2, 1, -4);                                      // the table on the rug, chairs either side
  put(59, 7, 9); put(59, 12, 9);
  put(45, 1, 13); put(45, 18, 13); put(45, 1, 3);              // plants
  for (const [fi, tx] of [[8, 12], [9, 13], [0, 7]]) placeObj(M, 100, fi, tx * WG_T + 8, 2 * WG_T + 10);   // shields on the wall
  M.entry = [10 * WG_T, 13 * WG_T + 10];
  M.feats = [{ kind: 'chest', tx: 2, ty: 12 }, { kind: 'stove', tx: 3, ty: 7 }, { kind: 'wardrobe', tx: 16, ty: 9 }, { kind: 'hall', tx: 9, ty: 3, x2: true, flat: true }, { kind: 'bed', tx: 16.5, ty: 5, flat: true }, { kind: 'catalog', tx: 13, ty: 5 }, { kind: 'roomdoor', room: 'trophy', tx: 7.5, ty: 3, flat: true }, { kind: 'roomdoor', room: 'workshop', tx: 12, ty: 3, flat: true }, { kind: 'roomdoor', room: 'cellar', tx: 15, ty: 3, flat: true }];
  for (const f of M.feats) if (f.kind !== 'hall' && !f.flat) setSolid(M, f.tx, f.ty, 1);
  floodReach(M, 10, 12);
  return M;
}
function buildHallMap() {
  const W = 18, H = 14, M = blankMap(W, H, 100, 33);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (y === 0 || x === 0 || x === W - 1 || (y === H - 1 && !(x === 8 || x === 9))) setTile(M, x, y, 40, 1);
    else if (y <= 2) setTile(M, x, y, 18, 1);
    else setTile(M, x, y, x === 1 || x === W - 2 || y === 3 || y === H - 2 ? 34 : 32);   // pale paving, a darker edge along the walls
  }
  for (let y = 9; y <= 13; y++) for (const x of [8, 9]) setTile(M, x, y, 21);   // a red runner from the stairs to the circle
  M.entry = [9 * WG_T, 12 * WG_T + 10];
  // 2026-11-20: the hall is Gemini's painted room (assets/relic_hall_bg.jpg, 18 x 14 tiles, drawn flat under everything as 'hallbg').
  // Its walls, pillars and braziers are made solid where they are painted; the pedestals stand on its six round floor spots
  // and the ritual circle lies on its painted rune circle. (The tile floor below is never seen.)
  M.feats = [{ kind: 'hallbg', tx: -0.5, ty: -0.75, flat: true }, { kind: 'sigil', tx: 8.5, ty: 6.6, flat: true }];
  // over it, the game's own art (the user: the painted "fire is static" and the "flags looks fake same with pillars"; they were painted out
  // by tools/clean_relic_hall.py): waving banners (home art 038, 10 frames), stone pillars (034:1), urns with flickering fire, candle flames
  const at = (x, y) => ({ tx: (x - 8) / 16, ty: (y - 12) / 16 });
  for (const x of [51, 120, 168, 238]) M.feats.push({ kind: 'art', key: '038', seq: [5, 6, 7, 6], ms: 450, flat: true, ...at(x, 62) });   // a gentle sway (all 10 frames at 140 ms moved too much)
  for (const [x, y] of [[28.5, 97], [28.5, 175], [259.5, 97], [259.5, 175]]) M.feats.push({ kind: 'art', key: '034:1', ...at(x, y) });
  for (const x of [114.5, 173.8]) M.feats.push({ kind: 'hallfire', ...at(x, 187) });
  for (const x of [84.4, 203]) M.feats.push({ kind: 'hallcandle', flat: true, ...at(x, 45) });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (y <= 3 || x <= 1 || x >= W - 2 || (y >= H - 2 && !(x === 8 || x === 9))) setSolid(M, x, y, 1);
  for (const x of [2, 15]) for (const y of [4, 5, 6, 8, 9, 10, 11]) setSolid(M, x, y, 1);   // the four pillars
  for (const x of [7, 10]) setSolid(M, x, 11, 1); setSolid(M, 15, 7, 1);   // (a pocket the right-hand pedestal shuts off)                                             // the two braziers
  // the six floor spots (in game pixels), going round from the top right like before
  [[205, 86], [224, 120], [205, 154], [83, 154], [65, 120], [83, 86]].forEach(([x, y], i) => {
    M.feats.push({ kind: 'pedestal', i, tx: (x - 8) / 16, ty: (y + 4 - 12) / 16 }); setSolid(M, Math.floor(x / 16), Math.floor(y / 16), 1);
  });
  floodReach(M, 9, 11);
  return M;
}
HOME_STYLES.forEach((S, i) => { WG_MAPS['home_s' + i] = buildHomeMap(S); });
WG_MAPS.relic_hall = buildHallMap();
const HOME_LAYOUTS = HOME_STYLES.map((S, i) => 'home_s' + i);
const HOME_TINTS = [
  { name: 'Natural', col: null }, { name: 'Rose', col: '#ffb8c8' }, { name: 'Mint', col: '#b8ffd8' },
  { name: 'Sky', col: '#b8d8ff' }, { name: 'Lavender', col: '#d8c0ff' }, { name: 'Ember', col: '#ffc890' },
];
const homeOf = pr => { pr.home = pr.home || { layout: 0, tint: 0 }; return pr.home; };
function enterHome(game, door = null) {
  const pr = game.profile, H = homeOf(pr), outside = game.world, p = outside.player; if (H.layout >= HOME_LAYOUTS.length) H.layout = 0; const key = HOME_LAYOUTS[H.layout];
  const w = mapWorld(key), M = MAPS[key];
  w.interior = true; w.peaceful = true; w.home = true; w.name = `${(pr.look && pr.look.name) || 'Hero'}'s Home`;
  const tint = HOME_TINTS[H.tint || 0].col; if (tint) w.bg = tintCanvas(w.bg, tint);
  // move the hero (and familiars) in
  const party = outside.actors.filter(a => a === p || (a.ally && a.owner === p));
  outside.actors = outside.actors.filter(a => !party.includes(a));
  const [ex, ey] = M.entry;
  for (const a of party) { a.x = ex + (a === p ? 0 : rand(-14, 14)); a.y = ey - (a === p ? 2 : 10); a.vx = a.vy = 0; a.dir = 0; a.state = 'free'; setAnim(a, 'idle', true); w.actors.push(a); }
  w.player = p; w.entry = { x: ex, y: ey };
  w.door = door && door.town != null ? { x: door.x, y: door.y, place: door.place } : { x: HOME_DOOR.x + TOWN_OX, y: HOME_DOOR.y + TOWN_OY, place: 'Hearthvale' };
  placeHomeFeatures(w, M); placeDecor(w); homeCompany(game, w, party);   // (homelife.js)
  game.outside = outside; game.world = w;
  game.toast('Home: the book by the wall sells furniture and rooms, and the bed is yours to sleep in', '#ffe9a8');
  // (2026-11-29: today's attendance board, still to come outside, gets its labels ready in idle time: daily.js loginWarmSoon)
  if (typeof loginWarmSoon === 'function') loginWarmSoon(game);
}
// The Relic Hall: its own room, through the arched door at the back of the house (and back down its stairs)
function enterHall(game) {
  const home = game.world, p = home.player, M = MAPS.relic_hall, w = mapWorld('relic_hall');
  w.interior = true; w.peaceful = true; w.home = true; w.hall = true; w.name = 'Relic Hall';
  const party = home.actors.filter(a => a === p || (a.ally && a.owner === p));
  home.actors = home.actors.filter(a => !party.includes(a));
  const [ex, ey] = M.entry;
  for (const a of party) { a.x = ex + (a === p ? 0 : rand(-14, 14)); a.y = ey - (a === p ? 2 : 10); a.vx = a.vy = 0; a.dir = 0; a.state = 'free'; setAnim(a, 'idle', true); w.actors.push(a); }
  w.player = p; w.entry = { x: ex, y: ey };
  placeHomeFeatures(w, M);
  game.hallFrom = home; game.world = w;
  game.toast('Relic Hall — set a relic on each pedestal for its permanent bonus', '#ffe9a8');
}
function leaveHall(game) {
  const w = game.world, home = game.hallFrom, p = w.player; if (!home) return;
  const door = (home.homeFeats || []).find(f => w.doorRoom ? f.kind === 'roomdoor' && f.room === w.doorRoom : f.kind === 'hall');
  const party = w.actors.filter(a => a === p || (a.ally && a.owner === p));
  for (const a of party) { a.x = (door ? door.x : home.entry.x) + (a === p ? 0 : rand(-14, 14)); a.y = (door ? door.y + (door.kind === 'hall' ? 32 : 20) : home.entry.y - 20) + (a === p ? 0 : 8); a.dir = 2; a.vx = a.vy = 0; a.state = 'free'; setAnim(a, 'idle', true); home.actors.push(a); }
  home.player = p; game.world = home; game.hallFrom = null;
}
// Lay the home's own furniture onto open floor: the storage chest, the stove, the wardrobe (restyle the house) and
// a row of six relic pedestals. Each is a solid little object you walk up to and press Enter.
function placeHomeFeatures(w, M) {
  if (M.feats) {
    w.homeFeats = M.feats.filter(f => homeFeatShown(GAME.profile, f)).map(f => {
      const o = { ...f, x: f.tx * T + (f.x2 ? 16 : 8), y: f.ty * T + 12, draw: drawHomeFeature };
      o.bottom = o.y; o.ground = !!f.flat; o.box = null;   // the sigil lies flat under everyone   // the tiles under them are solid already; the sigil lies flat
      w.objects.push(o);
      return o;
    });
    return;
  }
  const open = (tx, ty) => tx >= 0 && ty >= 0 && tx < M.w && ty < M.h && M.reach[ty * M.w + tx];
  const roomy = (tx, ty) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!open(tx + dx, ty + dy)) return false; return true; };
  const [ex, ey] = M.entry, etx = Math.floor(ex / T), ety = Math.floor(ey / T);
  const taken = [];
  const free = (tx, ty, gap = 2) => roomy(tx, ty) && Math.hypot(tx - etx, ty - ety) > 4 && taken.every(([a, b]) => Math.abs(a - tx) >= gap || Math.abs(b - ty) >= gap);
  // pedestal row: the open row with the longest run of roomy tiles, upper half first
  let best = null;
  for (let ty = 2; ty < M.h - 2; ty++) {
    let run = [];
    for (let tx = 1; tx < M.w - 1; tx++) {
      if (free(tx, ty, 1)) { run.push(tx); if (run.length >= 11 && (!best || ty < best.ty || run.length > best.run.length + 4)) best = { ty, run: run.slice() }; }
      else run = [];
    }
    if (best && best.run.length >= 11) break;
  }
  const feats = [];
  if (best) { const s = best.run[0] + Math.floor((best.run.length - 11) / 2); for (let i = 0; i < PEDESTALS; i++) { const tx = s + i * 2; feats.push({ kind: 'pedestal', i, tx, ty: best.ty }); taken.push([tx, best.ty]); } }
  const spot = () => { for (let ty = 2; ty < M.h - 2; ty++) for (let tx = 1; tx < M.w - 1; tx++) if (free(tx, ty)) { taken.push([tx, ty]); return [tx, ty]; } return null; };
  for (const kind of ['chest', 'stove', 'wardrobe']) { const s = spot(); if (s) feats.push({ kind, tx: s[0], ty: s[1] }); }
  if (!best) for (let i = 0; i < PEDESTALS; i++) { const s = spot(); if (s) feats.push({ kind: 'pedestal', i, tx: s[0], ty: s[1] }); }
  w.homeFeats = feats.map(f => {
    const o = { ...f, x: f.tx * T + 8, y: f.ty * T + 12, draw: drawHomeFeature };
    o.bottom = o.y; o.box = { x: o.x - 6, y: o.y - 5, w: 12, h: 6 };
    w.objects.push(o);
    return o;
  });
}
const FEAT_LABEL = { chest: 'Storage', stove: 'Kitchen', wardrobe: 'Wardrobe · restyle', pedestal: 'Relic Pedestal', hall: 'Relic Hall' };
// one interior object's sprite, bottom-centre at (x, y)
function drawObjSprite(bank, fi, x, y) { const r = objRec(pad3(bank), fi); if (!r) return; const im = img(D.objects.img); ctx.drawImage(im, r[0], r[1], r[2], r[3], Math.round(x - r[2] / 2), Math.round(y - r[3]), r[2], r[3]); }
// The game's own loose fire (object bank 216, frames 15-18), flickering, bottom-centre at (x, y) at scale k, with a soft warm glow
function hallFlame(x, y, k, now, seed = 0) {
  const r = objRec('216', 15 + Math.floor((now + seed * 137) / 95) % 4), im = img(D.objects.img); if (!r || !im || !im.complete) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const f = 0.8 + 0.2 * Math.sin(now / 130 + seed), g = ctx.createRadialGradient(x, y - 5 * k, 0, x, y - 5 * k, 16 * k + 6); g.addColorStop(0, `rgba(255,160,60,${0.32 * f})`); g.addColorStop(1, 'rgba(255,120,30,0)');
  ctx.fillStyle = g; ctx.fillRect(x - 16 * k - 6, y - 21 * k - 6, 32 * k + 12, 32 * k + 12); ctx.restore();
  ctx.imageSmoothingEnabled = false; ctx.drawImage(im, r[0], r[1], r[2], r[3], Math.round(x - r[2] * k / 2), Math.round(y - r[3] * k), r[2] * k, r[3] * k);
}
function drawHomeFeature(o, now) {
  const pr = window.GAME && GAME.profile; if (!pr) return;
  if (drawHomeRoomFeat(o, pr, now)) return;   // (homelife.js)
  if (o.kind === 'hallcandle') { hallFlame(o.x, o.y, 0.6, now, o.tx); return; }   // a candle flame in a wall alcove of the Relic Hall
  if (o.kind === 'hallbg') { const im = img('assets/relic_hall_bg.jpg'); if (im && im.complete && im.naturalWidth) { ctx.imageSmoothingEnabled = true; ctx.drawImage(im, 0, 0, 288, 225); ctx.imageSmoothingEnabled = false; } return; }   // the Relic Hall's painted room
  const x = o.x, y = o.y, im = img(D.icons.home.img);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x, y, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
  if (o.kind === 'sigil') {   // the rune circle in the middle of the Relic Hall, brighter for every relic set
    const n = (pr.pedestals || []).filter(Boolean).length, k = 0.35 + n / PEDESTALS * 0.65, reso = drawResoLines(o, pr, now), glow = cssRgba(reso || '#ffd678').slice(0, 3).join(',');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.scale(1, 0.62);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 62); g.addColorStop(0, `rgba(${glow},${0.35 * k})`); g.addColorStop(1, `rgba(${glow},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(${glow},${0.7 * k})`; ctx.lineWidth = 1.2;
    for (const r of [44, 36]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.rotate(now / 6000); ctx.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI * 2; i ? ctx.lineTo(Math.cos(a) * 36, Math.sin(a) * 36) : ctx.moveTo(36, 0); } ctx.stroke();
    ctx.rotate(-now / 3000); ctx.beginPath(); for (let i = 0; i <= 3; i++) { const a = i / 3 * Math.PI * 2; i ? ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 30) : ctx.moveTo(30, 0); } ctx.stroke();
    ctx.restore(); { const P = GAME.world && GAME.world.player; if (P && nearRite(GAME.world, P)) text('Enter: The Ritual', x, y + 40, '#ffe9a8', 7); } return;
  }
  if (o.kind === 'hallfire') {   // the game's dark stone urn (home art 020:0) with the game's own flickering fire in it
    drawHomeArt('020:0', x, y + 4); hallFlame(x, y - 9, 1.5, now, o.tx); return;
  }
  if (o.kind === 'hall') {   // an arched doorway in the back wall, lit from within
    ctx.fillStyle = '#1a1018'; ctx.beginPath(); ctx.moveTo(x - 11, y + 2); ctx.lineTo(x - 11, y - 18); ctx.arc(x, y - 18, 11, Math.PI, 0); ctx.lineTo(x + 11, y + 2); ctx.closePath(); ctx.fill();
    const g = ctx.createLinearGradient(0, y - 28, 0, y); g.addColorStop(0, 'rgba(255,200,110,0.55)'); g.addColorStop(1, 'rgba(255,200,110,0.05)');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = '#d8a850'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 12, y + 2); ctx.lineTo(x - 12, y - 18); ctx.arc(x, y - 18, 12, Math.PI, 0); ctx.lineTo(x + 12, y + 2); ctx.stroke();
    ctx.fillStyle = '#ffd25a'; ctx.beginPath(); ctx.arc(x, y - 31, 2.2, 0, Math.PI * 2); ctx.fill();
  } else if (o.kind === 'pedestal') {   // the game's carved stone orb pedestal (home art 114:3). Empty, its orb sleeps grey; with a relic set
    // the orb lights up and the relic floats above it in a soft glow
    const r = (pr.pedestals || [])[o.i] && (pr.relics || []).find(z => z.uid === pr.pedestals[o.i]);
    ctx.save(); ctx.beginPath(); ctx.rect(x - 10, y - 40, 19, 46); ctx.clip(); if (!r) ctx.filter = 'saturate(0.4) brightness(0.85)'; drawHomeArt('114:3', x, y + 4); ctx.restore();   // (clipped: the art's hard black drop shadow is left off)
    if (r) {
      const bob = Math.sin(now / 500 + o.i) * 1.5, oy = y - 22;
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(x, oy, 1, x, oy, 16); g.addColorStop(0, `rgba(170,220,255,${0.35 + 0.1 * Math.sin(now / 700 + o.i)})`); g.addColorStop(1, 'rgba(120,180,255,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 16, oy - 16, 32, 32); ctx.restore();
      iconCentered('items', r.icon, x, y - 44 + bob, 13);
      text(RELIC_TYPES[r.type].fmt(r.val), x, y - 58 + bob, '#ffe9a8', 7);
    }
  } else {
    const ic = { chest: 27, stove: 12, wardrobe: 16 }[o.kind];   // chest: the big wooden chest
    if (o.kind === 'stove') {   // the hearth: the stone oven, a fire flickering inside
      drawObjSprite(100, 56, x, y + 2);
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; const f = 0.6 + 0.4 * Math.sin(now / 90) * Math.sin(now / 37);
      const g = ctx.createRadialGradient(x, y - 8, 0, x, y - 8, 12); g.addColorStop(0, `rgba(255,150,50,${0.55 * f})`); g.addColorStop(1, 'rgba(255,100,20,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 8, 12, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    } else if (o.kind === 'wardrobe') drawObjSprite(100, 52, x, y + 2);
    else if (im && im.complete) { ctx.imageSmoothingEnabled = false; { const z = o.kind === 'chest' ? 24 : 18; ctx.drawImage(im, ic * 32, 0, 32, 32, x - z / 2, y - (o.kind === 'stove' ? 22 : z - 2), z, z); } }
  }
  const p = GAME.world && GAME.world.player;
  if (p && Math.hypot(p.x - x, p.y - (o.kind === 'hall' ? y + 12 : y)) < 24 && FEAT_LABEL[o.kind]) text(`Enter: ${FEAT_LABEL[o.kind]}${o.kind === 'pedestal' ? ' ' + (o.i + 1) : ''}`, x, y - (o.kind === 'pedestal' ? 70 : 32), '#ffffff', 7);
}
// Enter in the village or at home
function homeInteract(game, w) {
  if (w.home) {
    const p = w.player; let f = null, bd = 24;
    for (const o of w.homeFeats || []) { if (o.kind === 'sigil') continue; const d = Math.hypot(p.x - o.x, p.y - (o.kind === 'hall' || o.kind === 'roomdoor' ? o.y + 12 : o.y)); if (d < bd && o.kind !== 'art') { bd = d; f = o; } }
    if (!f) { if (w.hall && nearRite(w, p)) { game.openMenu(riteMenu()); return true; } return false; }
    if (f.kind === 'hall') enterHall(game);
    else if (f.kind === 'chest') game.openMenu(storageMenu());
    else if (f.kind === 'stove') game.openMenu(kitchenMenu());
    else if (f.kind === 'wardrobe') game.openMenu(wardrobeMenu());
    else if (homeFeatAct(game, f)) return true;
    else game.openMenu(pedestalMenu(f.i));
    return true;
  }
  if (typeof nearWaystone === 'function' && nearWaystone(w)) { game.openMenu(travelMenu()); return true; }   // TRAVEL to a safe point
  if (nearBasket(w)) { basketTake(game); return true; }   // (2026-12-20, farm idea 23)
  if (nearSpot(w, VILLAGE.board)) { game.openMenu(farmMenu(null)); return true; }
  if (nearTownBoard(w)) { game.openMenu(farmMenu(nearTownBoard(w).i)); return true; }
  if (nearCamp(w, 'chest')) { game.openMenu(pantryMenu()); return true; }
  if (nearCamp(w, 'fire')) { game.openMenu(campfireMenu()); return true; }
  if (nearSpot(w, VILLAGE.well) || nearTownWell(w)) {   // a well fills the watering can, like the lake shore
    const F = farmer(game.profile); F.water = canCap(game.profile); game.save();
    game.toast(`Filled the watering can at the well · ${F.water}/${F.water}`, '#9fd8ff'); return true;
  }
  // a butcher's door (any town's): led animals are traded in at once; with none, the butcher's counter opens (butcher.js)
  if (nearButcher(w)) { if (animalLeads(w).length || typeof butcherMenu !== 'function') butcherUse(game, w); else game.openMenu(butcherMenu(w.butcher.town)); return true; }
  if (barnKeep(game, w) || yardTend(game, w)) return true;
  const i = nearPlot(w);
  if (i >= 0) { plotInteract(game, i); return true; }
  if (nearLake(w) && !nearTalker(w)) { lakeInteract(game); return true; }   // (someone to talk to right here, like the Lake Angler, comes first: townInteract)
  return false;
}
// teleport home (inventory button): straight back to the village and in through your front door
function teleportHome(game) {
  if (!game.profile || leadingBlocks(game)) return;
  game.closeMenu(); game.goTown('home', { keep: true }); enterHome(game, typeof homePointDoor === 'function' ? homePointDoor(game.profile) : null);   // (the home point: towns.js)
  const p = game.world.player; game.world.rings.push({ x: p.x, y: p.y, r: 30, t: 0, col: '#9fe8ff' }, { x: p.x, y: p.y, r: 18, t: -120, col: '#ffffff' });
  game.toast('Teleported home', '#9fe8ff');
}

// ================================================================ menus (one shared panel look)
// rows: { icon (item icon id) | card | gear, name, sub, right, col, dim }
// THE OPEN LOOK (2026-12-31, the user: "i want the menu more modern please to look at and not a jumble mess", "frame and all", then "build c" of
// _mockups/modern_menus/modern_menus.png). Every list menu: no frame, the game goes dark behind it (ui.js zOpen); a big title at the left, ONE line a row
// (picture, name, price), and the picked row large at the right with all of its words and one gold button that does what Enter does.
//   A row: { icon | card | gear | draw, name, sub or more: its words (only at the right), right: its price or state, coin, col, dim }.
//   spec.act: the gold button's word ('' for none); left out, it is taken from the key line ("Enter buy" gives BUY). Other buttons stand at PM.bx, PM.by.
// PMB: the smaller window the chest, the Soul Altar and the heart card's page are still laid out in.
const PM = { x: 28, y: 16, w: 572, h: 322, rowH: 30, rows: 7, lw: 344, top: 50, tabTop: 68, purse: 534, lx: 40, bx: 40, by: 320, sx: 402, sw: 190, tabs: [], act: '', of: null }, PMB = { x: 110, y: 40, w: 420, h: 290 };
const pmClose = { x: 572, y: 24, w: 20, h: 20 }, pmActB = { x: 410, y: 308, w: 174, h: 22 };
const pmRowY = (k, tabs) => PM.y + (tabs ? PM.tabTop : PM.top) + k * PM.rowH, pmRight = () => PM.lx + PM.lw - 10;   // (a row's top; where a row's right-hand word ends)
// row art for a panel that has no item icon: a building from the map art, or a character's own sprite, fitted to the row
const objRow = (bank, fi) => (x, y) => { const r = objRec(bank, fi), im = img(D.objects.img); if (!r || !im) return; const s = Math.min(1, 20 / r[2], 20 / r[3]); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, r[0], r[1], r[2], r[3], x - r[2] * s / 2, y - r[3] * s / 2, r[2] * s, r[3] * s); };
const npcRow = id => (x, y) => { const B = D.npcs[id], e = B && B.anims.idle[2][0], r = e && B.frames[e[0]], im = B && img(B.imgs[0]); if (!r || !im) return; const s = Math.min(1, 20 / r[3]); ctx.imageSmoothingEnabled = false; ctx.drawImage(im, r[0], r[1], r[2], r[3], x - r[2] * s / 2, y - r[3] * s / 2, r[2] * s, r[3] * s); };
const HOUSE_ROW = objRow('013', 12);
function pmCut(s, w, size) { if (textW(s, size) <= w) return s; let t = String(s); while (t.length > 4 && textW(t + '…', size) > w) t = t.slice(0, -1); return t.replace(/[\s·,]+$/, '') + '…'; }
function pmArt(r, x, y, k, now) {   // (a row's picture, k times as large)
  if (r.card) { const q = 18 * k; monsterPreview(r.card.sp, x - q / 2, y - q / 2, q, q, r.card.tier, now, 'idle', 1.5 * k); return true; }
  if (r.draw) { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); r.draw(0, 0); ctx.restore(); return true; }
  if (r.icon != null) { iconCentered('items', r.icon, x, y, 17 * k); return true; }
  return false;
}
// what the gold button says: spec.act, or the key line's word for Enter
const PM_ACT = { select: 'CHOOSE', confirm: 'CHOOSE', 'go or set': 'GO', 'enter the raid': 'ENTER', 'cook / make': 'MAKE' };
function pmActOf(spec) {
  if (spec.act != null) return spec.act; const q = /Enter:? ([a-z][a-z /]*)/.exec(spec.keys == null ? 'Enter select' : spec.keys), s = q ? q[1].trim() : '';
  return !s || /^(or|close|done|back|read)\b/.test(s) ? '' : PM_ACT[s] || (s.length > 14 ? s.split(' ')[0] : s).toUpperCase();
}
function pmGold(b, dim) {   // the one gold button
  const on = !dim && hovered(b.x, b.y, b.w, b.h), g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h); g.addColorStop(0, dim ? '#5a4a34' : on ? '#ffeaa0' : '#ffd97a'); g.addColorStop(1, dim ? '#43352a' : '#cf8f2e');
  ctx.fillStyle = dim ? '#2a2018' : '#5a3510'; rrect(ctx, b.x, b.y + 2, b.w, b.h, 4); ctx.fill(); ctx.fillStyle = g; rrect(ctx, b.x, b.y, b.w, b.h, 4); ctx.fill();
}
function pmBtn(b) {   // every other button: a thin line around its words
  ctx.fillStyle = hovered(b.x, b.y, b.w, b.h) ? 'rgba(255,214,120,0.16)' : 'rgba(255,230,170,0.06)'; rrect(ctx, b.x, b.y, b.w, b.h, 4); ctx.fill(); ctx.strokeStyle = 'rgba(217,178,90,0.6)'; ctx.lineWidth = 0.8; rrect(ctx, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 4); ctx.stroke();
  textIn(b.w - 10, b.label, b.x + b.w / 2, b.y + b.h / 2 + 0.4, b.col || '#ffe9a8', 8.5);
}
// the picked row, large: its picture, its whole name, everything it says, and the button (or what it costs or counts)
function pmSide(r, act, now, at) {
  const c = PM.sx + PM.sw / 2, w = PM.sw - 8, B = pmActB; if (at) text(at, c, B.y + B.h + 11, '#b8a888', 7.5); if (!r) return;
  const pic = r.card || r.draw || r.icon != null, right = r.right ? String(r.right) : ''; let y = 60;
  ctx.save(); if (r.dim) ctx.globalAlpha = 0.8;
  if (pic) { const cy = y + 46, g = ctx.createRadialGradient(c, cy, 4, c, cy, 74); g.addColorStop(0, 'rgba(255,214,120,0.17)'); g.addColorStop(1, 'rgba(255,214,120,0)'); ctx.fillStyle = g; ctx.fillRect(c - 76, cy - 76, 152, 152);
    ctx.save(); ctx.beginPath(); ctx.rect(PM.sx, y - 6, PM.sw, 104); ctx.clip(); pmArt(r, c, cy, 4.2, now); ctx.restore(); y += 108; } else y += 26;
  wrap(r.name || '', w, 13).slice(0, 3).forEach(l => { text(l, c, y, r.col || '#fff0c0', fitSize(l, w, 13, 8)); y += 16 + bigG() * 2; }); y += 5;
  if (act && /^(OPEN|ENTER|GO|CLAIM|SET|FIGHT|READ|COOK|START)$/.test(right)) act = right;   // (the row's own word)
  const word = String(r.more || r.sub || '').trim(), same = act && right.toUpperCase() === act, inB = act && /^(BUY|SELL|REPAIR)/.test(act) && right, tag = right && !same && !inB && !(act && r.dim), foot = B.y - (tag ? 24 : 6), room = foot - y;
  let sz = 9, L = [], lh = 12;
  if (word) for (; ; sz -= 0.5) { L = []; word.split(' · ').forEach(q => { if (q.trim()) L.push(...wrap(q.trim(), w, sz)); }); lh = sz + 3.4 + bigG() * 2; if (L.length * lh > room && sz <= 7.5) L = wrap(word, w, sz); if (L.length * lh <= room || sz <= 7) break; }
  if (L.length * lh > room) { L = L.slice(0, Math.max(1, Math.floor(room / lh))); L[L.length - 1] = pmCut(L[L.length - 1] + ' …', w, sz); }
  L.forEach(l => { text(l, c, y + 2, '#e8dcc0', sz); y += lh; });
  const coin = (x, cy, f) => { if (r.coin != null) iconCentered('items', r.coin, x - textW(right, f) - 9, cy, 14); };
  if (tag) { const f = fitSize(right, w - 20, 11, 7), ic = r.coin != null ? 9 : 0, ty = act ? B.y - 12 : B.y + 10; text(right, c + ic, ty, r.rightCol || '#ffd86a', f); if (ic) coin(c + ic + textW(right, f) / 2, ty, f); }
  ctx.restore();
  if (act) { pmGold(B, r.dim); const cy = B.y + B.h / 2 + 0.5;
    if (r.dim) textIn(B.w - 14, inB && /\d/.test(right) ? `${act}   ${right}` : /^[A-Za-z]/.test(right) && !/\d/.test(right) ? right : act, c, cy, '#d8ccb4', 10);
    else if (inB) { const f = 10.5, wa = textW(act, f), wr = textW(right, f), ic = r.coin != null ? 16 : 0, all = wa + 12 + ic + wr, x = c - all / 2; text(act, x, cy, '#fff8e0', f, 'left'); text(right, x + all, cy, '#fff8e0', f, 'right'); if (ic) coin(x + all, cy, f); }
    else textIn(B.w - 14, act, c, cy, '#fff8e0', 11); }
}
function panelMenu(m, spec, now) {
  const LX = PM.lx, rows = spec.rows, n = rows.length, act = pmActOf(spec), B = (spec.buttons || []).filter(b => b.x > -900), line = (spec.frame && spec.frame.top) || '#c9a85a';
  zOpen(); PM.of = m; PM.act = n ? act : '';
  const T = String(spec.title), gs = spec.gold != null ? `${fmtN(spec.gold)} G` : '', ts = fitSize(T, 400 - (gs ? 0 : 0), 19, 10); goldTitle(T, LX + 4 + textW(T, ts) / 2, PM.y + 18, ts, now);
  ctx.fillStyle = line; ctx.globalAlpha *= 0.8; ctx.fillRect(LX, PM.y + 34, PM.lw, 1); ctx.globalAlpha /= 0.8;
  text('✕', pmClose.x + 10, pmClose.y + 10.5, hovered(pmClose.x, pmClose.y, pmClose.w, pmClose.h) ? '#ffffff' : '#ffe9a8', 12);
  if (gs) { text(gs, PM.x + PM.purse, PM.y + 18, '#ffd86a', 10, 'right'); iconCentered('items', homeIcon(21), PM.x + PM.purse - 10 - textW(gs, 10), PM.y + 18, 14); }
  PM.tabs = [];
  if (spec.tabs) { let f = 10, gap = 22; const all = () => spec.tabs.reduce((s, t) => s + textW(t, f), 0) + gap * (spec.tabs.length - 1); while (all() > PM.lw - 8 && (f > 7.5 || gap > 9)) { if (gap > 9) gap -= 2; else f -= 0.5; }
    let x = LX + 4; const y = PM.y + 50; spec.tabs.forEach((t, i) => { const w = textW(t, f), on = i === m.tab, R = { x: x - gap / 2, y: y - 10, w: w + gap, h: 21 }; PM.tabs.push(R); text(t, x, y, on ? '#ffd86a' : hovered(R.x, R.y, R.w, R.h) ? '#ffffff' : '#c8b898', f, 'left'); if (on) { ctx.fillStyle = '#ffd86a'; ctx.fillRect(x, y + 8, w, 1.6); } x += w + gap; }); }
  const y0 = pmRowY(0, spec.tabs), top = clamp(m.scroll || 0, 0, Math.max(0, n - 1)), listH = PM.rows * PM.rowH;
  if (!n) { const L = wrap(spec.empty || 'Nothing here.', PM.lw - 30, 11); L.forEach((l, i) => text(l, LX + 12, y0 + 22 + i * 17, '#e0d4bc', 11, 'left')); }
  const TH = typeof TOUCH !== 'undefined' ? TOUCH : {}; TH.plain = true;   // (a row's words name no keys: 'A gift: …' got a key's outline on a phone, touch.js)
  try { for (let k = 0; k < PM.rows; k++) {
    const i = top + k, r = rows[i]; if (!r) break; const y = y0 + k * PM.rowH, sel = i === m.cur, h = PM.rowH - 3, iy = y + h / 2;
    if (sel) { const g = ctx.createLinearGradient(LX, 0, LX + PM.lw, 0); g.addColorStop(0, 'rgba(255,206,100,0.36)'); g.addColorStop(1, 'rgba(255,206,100,0.05)'); ctx.fillStyle = g; ctx.fillRect(LX, y, PM.lw, h); ctx.fillStyle = '#ffd86a'; ctx.fillRect(LX, y, 3, h); }
    else if (hovered(LX, y, PM.lw, h)) { ctx.fillStyle = 'rgba(255,214,120,0.08)'; ctx.fillRect(LX, y, PM.lw, h); }
    ctx.save(); if (r.dim) ctx.globalAlpha = 0.62;
    const art = pmArt(r, LX + 22, iy, 1.35, now), tx = LX + (art ? 42 : 13), rw = r.right ? Math.min(130, textW(r.right, 10)) + (r.coin != null ? 16 : 0) + 16 : 10, rm = PM.lw - (tx - LX) - rw, f = fitSize(r.name, rm, 10.5, 8.5);
    text(pmCut(r.name, rm, f), tx, iy + 0.5, r.col || (sel ? '#ffffff' : '#f4e8cc'), f, 'left');
    if (r.right) textIn(130, r.right, pmRight(), iy + 0.5, r.rightCol || '#ffd86a', 10, 'right'); if (r.right && r.coin != null) iconCentered('items', r.coin, pmRight() - 10 - Math.min(130, textW(r.right, 10)), iy, 13);   // (coin: what it is paid in)
    ctx.restore();
  }
  if (n) {
    if (n > PM.rows) { const sx = LX + PM.lw + 4, h = Math.max(14, listH * PM.rows / n), y = y0 + (listH - h) * Math.min(1, top / Math.max(1, n - PM.rows)); ctx.fillStyle = 'rgba(255,230,170,0.12)'; ctx.fillRect(sx, y0, 2, listH); ctx.fillStyle = '#d9b25a'; ctx.fillRect(sx, y, 2, h); }
    pmSide(rows[m.cur], act, now, n > PM.rows ? `${(m.cur || 0) + 1} of ${n}` : '');
  } } finally { TH.plain = false; }
  B.forEach(pmBtn);
  // what else there is to say: under the list, at the left
  if (spec.info) {
    const ya = y0 + Math.min(PM.rows, Math.max(n, 3)) * PM.rowH + 7, yb = B.length ? Math.min(...B.map(b => b.y)) - 3 : PM.y + PM.h + 2; let sz = 9, L, lh;
    for (; ; sz -= 0.5) { L = wrap(spec.info, PM.lw - 12, sz); lh = sz + 3.2 + bigG() * 2; if (L.length * lh <= yb - ya || sz <= 7) break; }
    L.slice(0, Math.max(1, Math.floor((yb - ya) / lh))).forEach((l, i) => text(l, LX + 6, ya + lh / 2 + i * lh, '#cfc0a0', sz, 'left'));
  }
  const keys = spec.keys == null ? '↑↓ choose · Enter select · Esc close' : spec.keys; if (!(TH.on && keys.includes(': '))) text(keys, VW / 2, PM.y + PM.h + 14, '#cfc0a0', 7.5);   // (a phone lifts such a line, touch.js: the ✕, a tap and its round buttons do the same)
}
// common list navigation (keys + mouse wheel-free scrolling + clicks). Returns { ok, clickedRow }
function panelNav(m, n, tabs) {
  const k = navInput();
  if (tabs) { if (k.l || hit('KeyQ')) { m.tab = (m.tab + tabs - 1) % tabs; m.cur = 0; m.scroll = 0; m.confirm = null; } if (k.r || hit('KeyE')) { m.tab = (m.tab + 1) % tabs; m.cur = 0; m.scroll = 0; m.confirm = null; }
    for (let i = 0; i < tabs; i++) if (PM.of === m && PM.tabs[i] && btnHit(PM.tabs[i])) { m.tab = i; m.cur = 0; m.scroll = 0; m.confirm = null; } }
  if (k.u) { m.cur = Math.max(0, m.cur - 1); m.confirm = null; }
  if (k.d) { m.cur = Math.min(Math.max(0, n - 1), m.cur + 1); m.confirm = null; }
  m.cur = clamp(m.cur, 0, Math.max(0, n - 1));
  m.scroll = clamp(m.scroll || 0, Math.max(0, m.cur - PM.rows + 1), m.cur);
  const y0 = pmRowY(0, tabs);
  let row = -1;
  for (let k2 = 0; k2 < PM.rows; k2++) if (clicked(PM.lx, y0 + k2 * PM.rowH, PM.lw, PM.rowH - 3)) row = m.scroll + k2;
  let ok = k.ok;
  if (row >= 0 && row < n) { if (row === m.cur) ok = true; m.cur = row; }
  if (PM.of === m && PM.act && n && btnHit(pmActB)) { mouse.click = false; ok = true; }   // (the gold button is Enter)
  const shut = clicked(pmClose.x, pmClose.y, pmClose.w, pmClose.h); if (shut) mouse.click = false;
  return { ok: ok && !shut, back: k.back || shut };
}
const btnHit = b => clicked(b.x, b.y, b.w, b.h);

// ---------------------------------------------------------------- storage chest
function storageMenu() { return { type: 'storage', tab: 0, cur: 0, scroll: 0, confirm: null }; }
const STORE_TABS = ['CARDS', 'GEAR'];
// J5: q filters by name (cardsearch.js findMatch: any part of the name, any case)
function storageRows(pr, tab, q) {
  const S = pr.storage || { cards: [], gear: [] };
  if (q && typeof findMatch === 'function') return storageRows(pr, tab).filter(r => findMatch(r.name, q));
  if (tab === 0) return S.cards.slice().sort((a, b) => b.tier - a.tier).map(c => ({ ref: c, card: c, name: `${cardName(c)}`, sub: `${rankLabel(c)} card${c.fusion ? ' · fusion' : ''}`, right: `${sellCard(c)} G`, col: rankColor(c.tier) }));
  return S.gear.slice().sort((a, b) => b.tier - a.tier || gearScore(b) - gearScore(a)).map(g => ({ ref: g, icon: g.icon, name: g.name, sub: `${SLOT_LABEL[g.slot]} · ${gearLines(g).slice(0, 2).join(' · ')}${isUpgrade(pr, g) ? ' · ▲ upgrade' : ''}`, right: `${sellGear(g)} G`, col: rankColor(g.tier) }));
}
const SB = { take: { x: -999, y: 0, w: 0, h: 0 }, sell: { x: PM.bx, y: PM.by, w: 90, h: 18, label: 'SELL (X)' }, all: { x: PM.bx + 98, y: PM.by, w: 130, h: 18, label: 'SELL ALL', col: '#ff9a7a' } };
function updateStorage(game, m) {
  const pr = game.profile; pr.storage = pr.storage || { cards: [], gear: [] };
  // J5: the FIND bar (cardsearch.js): a click or / starts it; while typing, the letters go to it, not to the keys below
  if (typeof findTyping === 'function') {
    if (findBarClick(m, m.findRect)) return;
    if (!m.findOn && (hit('Slash', 'NumpadDivide') || typed.includes('/'))) { findStart(m); return; }
    if (!m.findOn && m.findQ && hit('Escape')) { findClear(m); pressed.clear(); return; }
    findTyping(m);
  }
  // (2026-11-30: Storage holds 3,000 cards now) Page Up / Page Down move a whole page, Home / End to the first and last row
  { const n0 = storageRows(pr, m.tab, m.findQ).length;
    if (hit('PageDown')) m.cur = Math.min(Math.max(0, n0 - 1), (m.cur || 0) + PM.rows); if (hit('PageUp')) m.cur = Math.max(0, (m.cur || 0) - PM.rows);
    if (hit('Home')) m.cur = 0; if (hit('End')) m.cur = Math.max(0, n0 - 1); }
  const rows = storageRows(pr, m.tab, m.findQ), nav = panelNav(m, rows.length, 2), r = rows[m.cur];
  if (nav.back) { game.closeMenu(); return; }
  const list = m.tab === 0 ? pr.storage.cards : pr.storage.gear;
  const remove = it => { const i = list.indexOf(it); if (i >= 0) list.splice(i, 1); };
  if ((nav.ok || btnHit(SB.take)) && r) {
    if (m.tab === 0) {
      if (pr.deck.length >= deckMax(pr)) { game.toast(`Deck is full (${deckMax(pr)}) — free a slot first`, '#ff8a8a'); return; }
      remove(r.ref); pr.cards.push(r.ref); pr.deck.push(r.ref.uid); game.toast(`${cardName(r.ref)} added to your deck`, '#8fffd0');
    } else {
      const g = r.ref;
      if (g.slot === 'weapon' && g.cls !== pr.cls) { game.toast('That weapon is for another class', '#ff8a8a'); return; }
      remove(g); pr.gear.push(g); pr.eq[g.slot] = g.uid; game.toast(`Equipped ${g.name}`, '#8fffd0');
    }
    game.save(); game.refreshPlayer();
  }
  const locked = it => ((m.tab === 0 ? pr.deckLock : pr.gearLock) || []).includes(it.uid);   // (locks: invextras.js; locked items are never sold)
  if ((hit('KeyX', 'Delete') || btnHit(SB.sell)) && r && locked(r.ref)) { game.toast(`${r.name} is locked: take it out and press L in your inventory to unlock it`, '#ffd27a'); return; }
  if ((hit('KeyX', 'Delete') || btnHit(SB.sell)) && r) {
    const v = m.tab === 0 ? sellCard(r.ref) : sellGear(r.ref);
    const sell = () => { if (!list.includes(r.ref)) return; remove(r.ref); pr.gold = (pr.gold || 0) + v; game.toast(`Sold ${r.name} for ${v} G`, '#ffd23f'); game.save(); };
    // J3: a stored card of rank A and up asks once, in a clear panel (confirmask.js); everything else sells at once, as before
    if (m.tab === 0 && typeof zAskRare === 'function' && zAskRare(r.ref)) zAsk({ title: 'SELL THIS CARD?', name: `${r.name} (rank ${RANKS[r.ref.tier]})`, lines: [`It is sold for ${v} G and leaves your Storage.`, 'This cannot be undone.'], yes: 'SELL', no: 'KEEP', onYes: sell });
    else sell();
  }
  if (btnHit(SB.all)) {
    if (!rows.length) return;
    const sold = rows.filter(x => !locked(x.ref)), v = sold.reduce((s, x) => s + (m.tab === 0 ? sellCard(x.ref) : sellGear(x.ref)), 0);
    // (J5: with a search on, SELL ALL sells only the rows shown, so exactly those leave)
    const go = () => {
      const out = new Set(sold.map(x => x.ref));
      if (m.tab === 0) pr.storage.cards = pr.storage.cards.filter(c => !out.has(c)); else pr.storage.gear = pr.storage.gear.filter(g => !out.has(g));
      pr.gold = (pr.gold || 0) + v; m.confirm = null; m.cur = 0;
      game.toast(`Sold ${sold.length} ${STORE_TABS[m.tab].toLowerCase()} for ${v} G${sold.length < rows.length ? ` (${rows.length - sold.length} locked kept)` : ''}`, '#ffd23f'); game.save();
    };
    // J3: when cards of rank A and up are among them, one clear panel names them (confirmask.js) instead of the second click
    const rare = m.tab === 0 && typeof zAskRare === 'function' ? sold.filter(x => zAskRare(x.ref)) : [];
    if (rare.length) {
      const names = rare.slice(0, 2).map(x => `${x.name} (${RANKS[x.ref.tier]})`).join(', ') + (rare.length > 2 ? ` and ${rare.length - 2} more` : '');
      m.confirm = null; zAsk({ title: 'SELL ALL OF THESE?', name: `${sold.length} card${sold.length > 1 ? 's' : ''} for ${v} G`, lines: [`Rank A and up among them: ${names}.`, 'This cannot be undone.'], yes: 'SELL ALL', no: 'KEEP', onYes: go });
      return;
    }
    if (m.confirm !== 'all') { m.confirm = 'all'; return; }
    go();
  }
}
function drawStorage(game, m, now) {
  const pr = game.profile, rows = storageRows(pr, m.tab, m.findQ), lk = (m.tab === 0 ? pr.deckLock : pr.gearLock) || [], total = rows.filter(x => !lk.includes(x.ref.uid)).reduce((s, x) => s + (m.tab === 0 ? sellCard(x.ref) : sellGear(x.ref)), 0);
  const all = { ...SB.all, label: m.confirm === 'all' ? `CLICK AGAIN: +${total} G` : 'SELL ALL' };
  panelMenu(m, { title: 'STORAGE', gold: pr.gold || 0, tabs: STORE_TABS.map((t, i) => `${t} (${(i ? (pr.storage || {}).gear : (pr.storage || {}).cards || []).length || 0})`), rows,
    empty: m.findQ ? `No names here have "${m.findQ}" in them.` : m.tab === 0 ? `Cards past your bag's ${CARD_BAG_MAX} wait here (up to ${HOME_STORE_CAP}).` : 'Nothing stored here.',
    act: m.tab === 0 ? 'ADD TO DECK' : 'EQUIP', buttons: rows.length ? [SB.sell, all] : [],
    keys: m.findOn ? 'Type a name · Backspace: undo a letter · Enter: done · Esc: clear' : '←→ tab · ↑↓ choose · PgUp/PgDn page · Enter take · X sell one · / find · P auto-sell · Esc close' }, now);
  // J5: the FIND chip, right of the tabs (a bar once a search is on)
  if (typeof findBar === 'function') m.findRect = findBar(m, PM.lx + 196, PM.y + 41, PM.lw - 196, 16, now, { count: m.findQ || m.findOn ? rows.length : null, chipW: 34 });
}

// ---------------------------------------------------------------- relic pedestals
function pedestalMenu(i) { return { type: 'pedestal', ped: i, cur: 0, scroll: 0 }; }
function pedestalRows(pr, m) {
  const placed = new Set((pr.pedestals || []).filter(Boolean)), cur = (pr.pedestals || [])[m.ped];
  const rows = [];
  if (cur) rows.push({ remove: true, icon: homeIcon(22), name: 'Take the relic down', sub: 'it goes back to your collection', col: '#ff9a7a' });
  for (const r of (pr.relics || []).slice().sort((a, b) => b.val * (b.tier + 1) - a.val * (a.tier + 1)))
    rows.push({ ref: r, icon: r.icon, name: r.name, sub: relicLine(r) + (placed.has(r.uid) ? (r.uid === cur ? ' · on this pedestal' : ' · on another pedestal') : ''), col: rankColor(r.tier), dim: placed.has(r.uid) && r.uid !== cur });
  return rows;
}
function updatePedestal(game, m) {
  const pr = game.profile; pr.pedestals = pr.pedestals || Array(PEDESTALS).fill(null);
  const rows = pedestalRows(pr, m), nav = panelNav(m, rows.length, 0), r = rows[m.cur];
  if (hit('ArrowLeft', 'KeyA')) m.ped = (m.ped + PEDESTALS - 1) % PEDESTALS;
  if (hit('ArrowRight', 'KeyD')) m.ped = (m.ped + 1) % PEDESTALS;
  if (nav.back) { game.closeMenu(); return; }
  if (!nav.ok || !r) return;
  if (r.remove) pr.pedestals[m.ped] = null;
  else { const j = pr.pedestals.indexOf(r.ref.uid); if (j >= 0) pr.pedestals[j] = null; pr.pedestals[m.ped] = r.ref.uid; game.toast(`${r.ref.name} set — ${RELIC_TYPES[r.ref.type].fmt(r.ref.val)} permanently`, '#ffd23f'); }
  game.save(); game.refreshPlayer();
}
function drawPedestal(game, m, now) {
  const pr = game.profile, bonus = relicStats(pr);
  const sum = Object.keys(bonus).map(k => RELIC_TYPES[k].fmt(bonus[k])).join(' · ') || 'no relics placed yet';
  panelMenu(m, { title: `RELIC PEDESTAL ${m.ped + 1} / ${PEDESTALS}`, rows: pedestalRows(pr, m), empty: 'No relics yet — every boss drops one (Guardians and black-hole bosses always).',
    info: `Permanent bonus: ${sum}`, keys: '←→ pedestal · ↑↓ choose · Enter place · Esc close' }, now);
}

// ---------------------------------------------------------------- kitchen
const RECIPES = [
  { out: 'bread', n: 1, need: { wheat: 3 } },
  { out: 'bread', n: 2, need: { flour: 1 } },   // (2026-12-20, farm idea 30: the Water Mill's flour)
  { out: 'roast', n: 1, need: { meat: 2 } },
  { out: 'stew', n: 1, need: { carrot: 1, tomato: 1, meat: 1 } },
  { out: 'salad', n: 1, need: { carrot: 1, tomato: 1, berry: 1 } },
  { out: 'tart', n: 1, need: { berry: 3, wheat: 1 } },
  { out: 'burger', n: 1, need: { meat: 1, wheat: 2, tomato: 1 } },
  { out: 'pie', n: 1, need: { pumpkin: 1, wheat: 2, berry: 1 } },
  { out: 'leafsalad', n: 1, need: { lettuce: 2, tomato: 1 } },
  { out: 'orchardbowl', n: 1, need: { nectarine: 2, berry: 2 } },
  { out: 'moonbroth', n: 1, need: { moonflower: 1, berry: 2, wheat: 1 } },
  { out: 'dragonfeast', n: 1, need: { dragonfruit: 1, pumpkin: 2, meat: 2 } },
];
function kitchenMenu() { return { type: 'kitchen', cur: 0, scroll: 0 }; }
// ---------------------------------------------------------------- the campfire by the farm
// Put farm food in, get campfire food out: each dish roasts crops into a snack with a stronger, longer buff.
const CAMPFIRE_RECIPES = [
  { out: 'firecarrot', n: 1, need: { carrot: 3 } },
  { out: 'chartomato', n: 1, need: { tomato: 2 } },
  { out: 'toastberry', n: 1, need: { berry: 3 } },
  { out: 'emberpump', n: 1, need: { pumpkin: 1 } },
  { out: 'flatbread', n: 1, need: { wheat: 2 } },
  { out: 'skewer', n: 1, need: { meat: 1, tomato: 1 } },
  { out: 'smokedmeat', n: 1, need: { meat: 3 } },
  { out: 'friedegg', n: 1, need: { egg: 2 } },
  { out: 'eggtoast', n: 1, need: { egg: 1, wheat: 1 } },
  { out: 'warmmilk', n: 1, need: { milk: 1 } },
  { out: 'cheesetoast', n: 1, need: { cheese: 1, wheat: 2 } },
  { out: 'trailstew', n: 1, need: { meat: 1, carrot: 1 } },
  { out: 'pumpsoup', n: 1, need: { pumpkin: 1, milk: 1 } },
  { out: 'compote', n: 1, need: { berry: 2, milk: 1 } },
  { out: 'grillnect', n: 1, need: { nectarine: 2 } },
  { out: 'lettucewrap', n: 1, need: { lettuce: 2, meat: 1 } },
  { out: 'truffletoast', n: 1, need: { truffle: 1, wheat: 1 } },
  { out: 'carrotcake', n: 1, need: { carrot: 2, egg: 1, wheat: 1 } },
  { out: 'moontea', n: 1, need: { moonflower: 1, milk: 1 } },
  { out: 'grilledfish', n: 1, need: { fish: 1 } },
  { out: 'fishskewer', n: 1, need: { fish: 1, tomato: 1 } },
  { out: 'smokedfish', n: 1, need: { fish: 3 } },
  { out: 'fishstew', n: 1, need: { fish: 2, milk: 1 } },
  { out: 'fishpie', n: 1, need: { fish: 1, wheat: 2, egg: 1 } },
  { out: 'prizefillet', n: 1, need: { prizefish: 1 } },
  { out: 'seafeast', n: 1, need: { prizefish: 1, pumpkin: 1, milk: 1 } },
];
// (2026-12-19, tester: "cooking outdoors") the campfire has two tabs: SNACKS (its own roasts, below) and MEALS (the kitchen's
// RECIPES, cooked with the kitchen's own step, cookMeal: the same ingredients, dish and chef's stars as the stove indoors).
// Q / E, ← / →, or a click or tap on a tab switches.
const CAMP_TABS = ['SNACKS', 'MEALS'];
function campfireMenu() { return { type: 'campfire', tab: 0, cur: 0, scroll: 0 }; }
const campList = m => m.tab ? RECIPES : CAMPFIRE_RECIPES;
// sparks fly up from the fire you are cooking at
function campSparks(game) {
  const w = game.world, c = (w && nearCamp(w, 'fire')) || spotAt(VILLAGE.campfire); if (w) for (let k = 0; k < 8; k++) w.particles.push({ x: c.x + rand(-4, 4), y: c.y - 6, vx: rand(-20, 20), vy: rand(-60, -30), t: 0, life: rand(400, 700), col: k % 2 ? '#ffd27a' : '#ff7a2a' });
}
function updateCampfire(game, m) {
  m.tab = m.tab || 0;
  const pr = game.profile, nav = panelNav(m, campList(m).length, CAMP_TABS.length), R = campList(m)[m.cur];
  if (nav.back) { game.closeMenu(); return; }
  if (!nav.ok || !R) return;
  if (m.tab) { if (cookMeal(game, R, ' over the campfire')) campSparks(game); return; }
  if (!canCook(pr, R)) { game.toast('Not enough food for that', '#ff8a8a'); return; }
  for (const [id, n] of Object.entries(R.need)) addItem(pr, id, -n);
  addItem(pr, R.out, R.n); secondDish(game, R); game.save();
  game.toast(`Roasted ${ITEMS[R.out].name} over the fire!`, '#ffb060');
  campSparks(game);
}
function drawCampfireMenu(game, m, now) {
  const pr = game.profile, meals = !!m.tab;
  const rows = meals ? kitchenRows(pr) : CAMPFIRE_RECIPES.map(R => { const F = MEAL_FX[R.out], ok = canCook(pr, R);
    return { icon: itemIcon(R.out), name: `${ITEMS[R.out].name}  (have ${itemCount(pr, R.out)})${newDish(pr, R)}`, sub: Object.entries(R.need).map(([id, n]) => `${ITEMS[id].name} ${itemCount(pr, id)}/${n}`).join(' · ') + (F ? `  →  ${mealText(F)}` : ''),
      right: ok ? 'ROAST' : '—', rightCol: ok ? '#ffb060' : '#9a917c', dim: !ok }; });
  const R = campList(m)[m.cur], F = R && MEAL_FX[R.out];
  const info = meals ? kitchenInfo(R) : R ? `+${ITEMS[R.out].hunger} hunger · SNACK${F ? ` · ${F.name} for ${Math.round(F.dur / 60000)} min` : ''}` : '';
  panelMenu(m, { title: 'CAMPFIRE', tabs: CAMP_TABS, rows, info, keys: `Q/E or ←→ ${meals ? 'SNACKS' : 'MEALS'} · ↑↓ choose · Enter ${meals ? 'cook' : 'roast'} · Esc close` }, now);
}
// the campfire itself, built from the game's own pieces so it matches the world: two bound logs (object 012) crossed, the game's
// little flame (object 020 frames 15-18) flickering on them, sparks and smoke rising, a warm glow.
// (Object 020's frames 0-14 are a skull brazier, not a campfire; the hand-painted assets/campfire.png didn't match the game's
// style either. The user called out both, 2026-11-06.)
const CAMPFIRE_ART = { log: '012', logScale: 0.7, logTilt: 0.42, flameBank: '020', flames: [15, 16, 17, 18], flameScale: 1.5, ms: 120 };
function drawCampfire({ x, y }, now) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const gl = ctx.createRadialGradient(x, y - 4, 2, x, y - 4, 34); gl.addColorStop(0, `rgba(255,170,70,${0.45 + 0.1 * Math.sin(now / 90)})`); gl.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y - 4, 34, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(Math.round(x), Math.round(y) + 3, 10, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  // crossed logs, then the flame on top
  const A = CAMPFIRE_ART, Fr = D.objects.frames, im = img(D.objects.img), L = Fr[D.objects.banks[A.log].f[0]];
  const R = Fr[D.objects.banks[A.flameBank].f[A.flames[Math.floor(now / A.ms) % A.flames.length]]];
  ctx.imageSmoothingEnabled = false;
  if (L && R && im && im.complete && im.naturalWidth) {
    const s = A.logScale;
    for (const a of [A.logTilt, -A.logTilt]) { ctx.save(); ctx.translate(Math.round(x), Math.round(y) - 1); ctx.rotate(a); ctx.drawImage(im, L[0], L[1], L[2], L[3], -L[2] * s / 2, -L[3] * s / 2, L[2] * s, L[3] * s); ctx.restore(); }
    const fs = A.flameScale; ctx.drawImage(im, R[0], R[1], R[2], R[3], Math.round(x - R[2] * fs / 2), Math.round(y - 2 - R[3] * fs), R[2] * fs, R[3] * fs);
  }
  for (let i = 0; i < 6; i++) { const k = (now / 900 + i / 6) % 1; ctx.globalAlpha = 1 - k;   // sparks rising
    ctx.fillStyle = i % 2 ? '#ffd27a' : '#ff8a3a'; ctx.fillRect(Math.round(x + Math.sin(now / 300 + i * 2) * 4 * (1 + k)), Math.round(y - 18 - k * 18), 1, 1); }
  for (let i = 0; i < 3; i++) { const k = (now / 2400 + i / 3) % 1; ctx.globalAlpha = 0.25 * (1 - k);   // a thin smoke
    ctx.fillStyle = '#c8c0b8'; const sz = Math.round(2 + k * 4); ctx.fillRect(Math.round(x + Math.sin(now / 800 + i) * 3 + k * 5), Math.round(y - 22 - k * 22), sz, sz); }
  ctx.globalAlpha = 1;
}
const canCook = (pr, R) => Object.entries(R.need).every(([id, n]) => itemCount(pr, id) >= n);
// (2026-12-19, tester: "cooking outdoors") ONE COOKING STEP for the kitchen stove and the campfire's MEALS tab (above): the same
// ingredients in, the same dish out, the same chef's stars, wherever it is cooked. where: '' at the stove, ' over the campfire'.
function cookMeal(game, R, where = '') {
  const pr = game.profile; if (!R) return false;
  if (!canCook(pr, R)) { game.toast('Missing ingredients', '#ff8a8a'); return false; }
  for (const [id, n] of Object.entries(R.need)) addItem(pr, id, -n);
  addItem(pr, R.out, R.n); secondDish(game, R); const first = !(pr.cooked = pr.cooked || {})[R.out]; pr.cooked[R.out] = 1; game.save();
  if (first) game.toast(`New in your cookbook: ${ITEMS[R.out].name} (${cookedN(pr)}/${cookAll()} found)`, '#ffe9a8');
  game.toast(`Cooked ${ITEMS[R.out].name}${where}!${CLASSES[pr.cls].chef ? ' ★★★★★' : ''}`, '#ffd27a');
  return true;
}
// the meal list and its info line, shared by the kitchen and the campfire's MEALS tab
// (2026-12-20, farm idea 34) THE COOKBOOK: a dish you have never cooked shows "✦ new" in the lists; the info line counts how many you have found
const cookAll = () => new Set([...RECIPES, ...CAMPFIRE_RECIPES].map(R => R.out)).size;
const cookedN = pr => Object.keys(pr.cooked || {}).filter(k => [...RECIPES, ...CAMPFIRE_RECIPES].some(R => R.out === k)).length;
const newDish = (pr, R) => !(pr.cooked || {})[R.out] ? '  ✦ new' : '';
const kitchenRows = pr => RECIPES.map(R => ({ icon: itemIcon(R.out), name: `${ITEMS[R.out].name}  (have ${itemCount(pr, R.out)})${newDish(pr, R)}`, sub: Object.entries(R.need).map(([id, n]) => `${ITEMS[id].name} ${itemCount(pr, id)}/${n}`).join(' · '), right: canCook(pr, R) ? 'COOK' : '—', rightCol: canCook(pr, R) ? '#8fffb0' : '#7a7468', dim: !canCook(pr, R) }));
const kitchenInfo = R => R ? `+${ITEMS[R.out].hunger} hunger · ${ITEMS[R.out].desc}${window.GAME && GAME.profile ? ` · Cookbook ${cookedN(GAME.profile)}/${cookAll()}` : ''}` : '';
function updateKitchen(game, m) {
  const nav = panelNav(m, RECIPES.length, 0);
  if (nav.back) { game.closeMenu(); return; }
  if (nav.ok) cookMeal(game, RECIPES[m.cur]);
}
function drawKitchen(game, m, now) {
  panelMenu(m, { title: 'KITCHEN', rows: kitchenRows(game.profile), info: kitchenInfo(RECIPES[m.cur]), keys: '↑↓ choose · Enter cook · Esc close' }, now);
}

// ---------------------------------------------------------------- MY CHEST (the food store by the farm)
// Your bag on the left, My Chest on the right: ←/→ picks a side, ↑/↓ an item, Enter (or a click on the chosen row)
// moves one to the other side, X the whole stack. STORE ALL / TAKE ALL move every bit of food across. Seeds stay in
// the bag. The chest is pr.pantry.
// (2026-12-19, tester: "My Chest only shows the first rows, the cursor goes past them"): each side scrolls on its own (m.scr):
// it follows the cursor, the mouse wheel (or a finger dragged on a phone) scrolls the side under the pointer, PgUp / PgDn move a
// page, and when a side holds more than CH.rows kinds its foot shows "x–y of N" between ▲ / ▼ arrows (a click or tap turns a
// page). Under the lists the chosen item shows its icon, NAME and counts above its description.
function pantryMenu() { return { type: 'pantry', tab: 0, cur: 0, scroll: 0, scr: [0, 0] }; }
const isFood = id => ITEMS[id] && ITEMS[id].kind !== 'seed';
const pantryCount = pr => Object.values(pr.pantry || {}).reduce((s, n) => s + n, 0);
const bagFoodCount = pr => Object.keys(pr.items || {}).filter(isFood).reduce((s, id) => s + pr.items[id], 0);
function pantryRows(pr, side) {
  const src = side === 0 ? pr.items || {} : pr.pantry || {};
  return Object.keys(ITEMS).filter(id => isFood(id) && src[id] > 0).map(id => ({ id, n: src[id] }));
}
const CH = { x: PMB.x + 12, y: PMB.y + 34, colW: 192, gap: 12, rowH: 19, rows: 8, foot: 14 };
const chCol = side => CH.x + side * (CH.colW + CH.gap);
// a side's whole box (header, rows, foot), its ▲ / ▼ page arrows, and the info strip under both
const chBox = side => ({ x: chCol(side), y: CH.y - 2, w: CH.colW, h: 16 + CH.rows * CH.rowH + CH.foot });
const chArrow = (side, dn) => ({ x: chCol(side) + (dn ? CH.colW - 26 : 6), y: CH.y + 15 + CH.rows * CH.rowH, w: 20, h: 11 });
const CH_INFO = { x: PMB.x + 12, y: CH.y + 18 + CH.rows * CH.rowH + CH.foot, w: PMB.w - 24, h: 38 };
const PB = { one: { x: PMB.x + 12, y: PMB.y + PMB.h - 30, w: 92, h: 18, label: 'MOVE 1 (Enter)' }, stack: { x: PMB.x + 110, y: PMB.y + PMB.h - 30, w: 92, h: 18, label: 'MOVE STACK (X)' },
  all: { x: PMB.x + 216, y: PMB.y + PMB.h - 30, w: 92, h: 18, label: 'STORE ALL ⇢', col: '#8fffb0' }, take: { x: PMB.x + 314, y: PMB.y + PMB.h - 30, w: 94, h: 18, label: '⇠ TAKE ALL', col: '#9fd8ff' } };
function pantryMove(pr, id, n, toChest) {
  pr.pantry = pr.pantry || {};
  const from = toChest ? pr.items : pr.pantry, k = Math.min(n, from[id] || 0); if (!k) return 0;
  if (toChest) { addItem(pr, id, -k); pr.pantry[id] = (pr.pantry[id] || 0) + k; }
  else { pr.pantry[id] -= k; if (pr.pantry[id] <= 0) delete pr.pantry[id]; addItem(pr, id, k); }
  return k;
}
// a side's scroll set to `to` (kept in range); on the chosen side the cursor is pulled into what shows
function pantryScroll(m, side, n, to) {
  m.scr[side] = clamp(to, 0, Math.max(0, n - CH.rows));
  if (side === m.tab && n) m.cur = clamp(m.cur, m.scr[side], Math.min(n - 1, m.scr[side] + CH.rows - 1));
}
function updatePantry(game, m) {
  const pr = game.profile, k = navInput();
  m.scr = m.scr || [0, 0];
  // (wheel turns from before the chest opened don't count)
  if (!m.wheelOn) { m.wheelOn = true; mouse.wheel = 0; }
  if (k.back) { game.closeMenu(); return; }
  const len = side => pantryRows(pr, side).length;
  // ←/→ picks a side; the cursor lands on a row that shows there
  if (k.l || k.r) { m.tab = k.l ? 0 : 1; const n = len(m.tab); m.cur = n ? clamp(m.cur, m.scr[m.tab], Math.min(n - 1, m.scr[m.tab] + CH.rows - 1)) : 0; }
  let clickMove = false;
  for (const side of [0, 1]) {
    const n = len(side);
    for (let i = 0; i < CH.rows; i++) {
      const at = m.scr[side] + i;
      if (at < n && clicked(chCol(side), CH.y + 14 + i * CH.rowH, CH.colW, CH.rowH - 2)) { clickMove = m.tab === side && m.cur === at; m.tab = side; m.cur = at; }
    }
    if (n > CH.rows) for (const dn of [0, 1]) { const A = chArrow(side, dn); if (clicked(A.x, A.y, A.w, A.h)) pantryScroll(m, side, n, m.scr[side] + (dn ? CH.rows : -CH.rows)); }
  }
  // the wheel (and a finger dragged on a phone: touch.js) scrolls the side under the pointer, else the chosen side
  if (mouse.wheel) {
    let side = m.tab; for (const s of [0, 1]) { const B = chBox(s); if (mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h) side = s; }
    pantryScroll(m, side, len(side), m.scr[side] + Math.sign(mouse.wheel)); mouse.wheel = 0;
  }
  let rows = pantryRows(pr, m.tab);
  if (k.u) m.cur = Math.max(0, m.cur - 1); if (k.d) m.cur = Math.min(Math.max(0, rows.length - 1), m.cur + 1);
  if (hit('PageDown')) m.cur = Math.min(Math.max(0, rows.length - 1), m.cur + CH.rows); if (hit('PageUp')) m.cur = Math.max(0, m.cur - CH.rows);
  if (hit('Home')) m.cur = 0; if (hit('End')) m.cur = Math.max(0, rows.length - 1);
  m.cur = clamp(m.cur, 0, Math.max(0, rows.length - 1));
  // the chosen side follows its cursor
  m.scr[m.tab] = clamp(m.scr[m.tab], Math.max(0, m.cur - CH.rows + 1), m.cur);
  const r = rows[m.cur], toChest = m.tab === 0, stack = hit('KeyX') || btnHit(PB.stack);
  if (r && (k.ok || clickMove || btnHit(PB.one) || stack)) {
    const n = pantryMove(pr, r.id, stack ? Infinity : 1, toChest);
    game.toast(`${n} × ${ITEMS[r.id].name} → ${toChest ? 'My Chest' : 'your bag'}`, '#ffe9a8'); game.save();
    m.cur = Math.min(m.cur, Math.max(0, pantryRows(pr, m.tab).length - 1));
  }
  // (2026-12-20, farm idea 33) C: store only the raw crops (cooked meals and snacks stay in your bag to eat)
  if (hit('KeyC')) { let n = 0; for (const id of Object.keys(pr.items || {}).filter(id => ITEMS[id] && ITEMS[id].kind === 'crop')) n += pantryMove(pr, id, Infinity, true);
    game.toast(n ? `Stored ${n} crops in My Chest · your meals stay in the bag` : 'No crops in your bag', '#ffe9a8'); if (n) game.save(); }
  for (const [B, intoChest] of [[PB.all, true], [PB.take, false]]) if (btnHit(B)) {
    const src = intoChest ? pr.items || {} : pr.pantry || {}; let n = 0;
    for (const id of Object.keys(src).filter(isFood)) n += pantryMove(pr, id, Infinity, intoChest);
    game.toast(n ? `Moved ${n} food ${intoChest ? 'into My Chest' : 'into your bag'}` : intoChest ? 'No food in your bag' : 'My Chest is empty', '#ffe9a8'); if (n) game.save();
  }
  // (a list that shrank keeps its scroll in range)
  for (const side of [0, 1]) m.scr[side] = clamp(m.scr[side], 0, Math.max(0, len(side) - CH.rows));
}
function drawPantry(game, m, now) {
  const pr = game.profile, scr = m.scr || [0, 0];
  ctx.fillStyle = 'rgba(6,4,14,0.72)'; ctx.fillRect(0, 0, VW, VH);
  zWindow(PMB.x, PMB.y, PMB.w, PMB.h);
  goldText('MY CHEST', VW / 2, PMB.y + 16, 14, { spacing: 2, glow: 'rgba(255,200,80,0.5)' });
  for (const side of [0, 1]) {
    const x = chCol(side), rows = pantryRows(pr, side), on = m.tab === side, Bx = chBox(side), top = Math.min(scr[side] || 0, Math.max(0, rows.length - CH.rows));
    ctx.fillStyle = on ? 'rgba(255,215,120,0.12)' : 'rgba(0,0,0,0.25)'; rrect(ctx, Bx.x, Bx.y, Bx.w, Bx.h, 5); ctx.fill();
    ctx.strokeStyle = on ? '#ffd23f' : 'rgba(201,168,90,0.5)'; ctx.lineWidth = on ? 1 : 0.8; rrect(ctx, Bx.x + 0.5, Bx.y + 0.5, Bx.w - 1, Bx.h - 1, 5); ctx.stroke();
    text(side ? `MY CHEST  (${pantryCount(pr)})` : `BAG  (${bagFoodCount(pr)})`, x + CH.colW / 2, CH.y + 6, on ? '#ffe9a8' : '#c9c1a8', 7.5);
    if (!rows.length) text(side ? 'Empty — store food here' : 'No food in your bag', x + CH.colW / 2, CH.y + 60, '#b8ae96', 7);
    rows.slice(top, top + CH.rows).forEach((r, k) => {
      const i = top + k, y = CH.y + 14 + k * CH.rowH, sel = on && i === m.cur;
      ctx.fillStyle = sel ? 'rgba(255,215,120,0.22)' : k % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(0,0,0,0.22)'; rrect(ctx, x + 3, y, CH.colW - 6, CH.rowH - 2, 4); ctx.fill();
      if (sel) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 0.9; rrect(ctx, x + 3.5, y + 0.5, CH.colW - 7, CH.rowH - 3, 4); ctx.stroke(); }
      iconCentered('items', itemIcon(r.id), x + 14, y + CH.rowH / 2 - 1, 14);
      text(ITEMS[r.id].name, x + 25, y + CH.rowH / 2 - 0.5, '#f4ecd8', 7, 'left');
      text(`×${r.n}`, x + CH.colW - 10, y + CH.rowH / 2 - 0.5, '#ffd23f', 7, 'right');
      if (sel) text(side ? '⇠' : '⇢', side ? x - 6 : x + CH.colW + 6, y + CH.rowH / 2 - 0.5, `rgba(255,233,168,${0.6 + 0.4 * Math.sin(now / 200)})`, 9);
    });
    // the foot: "x–y of N" between the page arrows, when there is more than one page
    if (rows.length > CH.rows) {
      const fy = CH.y + 14 + CH.rows * CH.rowH + 6.5;
      text(`${top + 1}–${Math.min(rows.length, top + CH.rows)} of ${rows.length}`, x + CH.colW / 2, fy, '#e0d6bc', 7);
      for (const dn of [0, 1]) {
        const A = chArrow(side, dn), can = dn ? top + CH.rows < rows.length : top > 0, hov = mouse.x >= A.x && mouse.x < A.x + A.w && mouse.y >= A.y && mouse.y < A.y + A.h;
        ctx.fillStyle = can ? (hov ? 'rgba(90,50,20,0.95)' : 'rgba(40,24,12,0.9)') : 'rgba(0,0,0,0.3)'; rrect(ctx, A.x, A.y, A.w, A.h, 3); ctx.fill();
        ctx.strokeStyle = can ? '#c89a4a' : 'rgba(201,168,90,0.3)'; ctx.lineWidth = 0.7; rrect(ctx, A.x + 0.4, A.y + 0.4, A.w - 0.8, A.h - 0.8, 3); ctx.stroke();
        text(dn ? '▼' : '▲', A.x + A.w / 2, A.y + A.h / 2 + 0.3, can ? '#ffe9a8' : '#7a7060', 7);
      }
    }
  }
  // what the chosen item is: its icon, NAME and counts, then its description
  const r = pantryRows(pr, m.tab)[m.cur], I = CH_INFO;
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; rrect(ctx, I.x, I.y, I.w, I.h, 5); ctx.fill();
  if (r) {
    const it = ITEMS[r.id], bag = itemCount(pr, r.id), chest = (pr.pantry || {})[r.id] || 0;
    iconCentered('items', itemIcon(r.id), I.x + 16, I.y + I.h / 2, 20);
    text(it.name.toUpperCase(), I.x + 32, I.y + 8, '#ffe9a8', 8.5, 'left');
    text(`Bag ×${bag} · My Chest ×${chest}${it.hunger ? ` · +${it.hunger} hunger` : ''}`, I.x + I.w - 8, I.y + 8 - bigG() * 1.4, '#ffd23f', 7, 'right');
    wrap(it.desc || '', I.w - 44, 7).slice(0, 2).forEach((ln, i) => text(ln, I.x + 32, I.y + 19 - bigG() + i * (10 + bigG() * 1.4), '#e0dae8', 7, 'left'));
  } else text(m.tab ? 'My Chest is empty' : 'No food in your bag', VW / 2, I.y + I.h / 2, '#b8ae96', 7);
  for (const B of [PB.one, PB.stack, PB.all, PB.take]) {
    const hov = mouse.x >= B.x && mouse.x < B.x + B.w && mouse.y >= B.y && mouse.y < B.y + B.h;
    ctx.fillStyle = hov ? 'rgba(90,50,20,0.95)' : 'rgba(40,24,12,0.9)'; rrect(ctx, B.x, B.y, B.w, B.h, 5); ctx.fill();
    ctx.strokeStyle = '#c89a4a'; ctx.lineWidth = 0.8; rrect(ctx, B.x + 0.4, B.y + 0.4, B.w - 0.8, B.h - 0.8, 5); ctx.stroke();
    text(B.label, B.x + B.w / 2, B.y + B.h / 2 + 0.5, B.col || '#f4ecd8', 7);
  }
  text('←→ bag / chest · ↑↓ choose · Enter move one · X the stack · C store crops only · Esc close', VW / 2, PMB.y + PMB.h + 10, '#9a917c', 7);
}

// ---------------------------------------------------------------- planting
function plantMenu(i) { return { type: 'plant', plot: i, cur: 0, scroll: 0 }; }
const seedIds = pr => Object.keys(ITEMS).filter(id => ITEMS[id].kind === 'seed' && itemCount(pr, id) > 0);
const ROWSEED_B = { x: PM.bx, y: PM.by, w: PM.lw, h: 18 };   // (the seed list's line for the row's own Auto Seed seed)
function updatePlant(game, m) {
  // (2026-12-19, tester) DIG UP: this menu only carries the YES / NO ask (confirmask.js); when it is answered the menu closes
  if (m.dig) {
    if (!m.asked) { m.asked = true; digAsk(game, m); return; }
    if (!(typeof zAskUpdate === 'function' && zAskUpdate(game)) && game.menu === m) game.closeMenu();
    return;
  }
  const pr = game.profile, list = seedIds(pr), nav = panelNav(m, list.length, 0);
  if (nav.back) { game.closeMenu(); return; }
  if (hit('KeyR') && list[m.cur]) { plantRow(game, m.plot, list[m.cur]); return; }   // R: the whole row
  // (2026-12-30, a player: the whole row turned into the last seed. This was on S, which also moves DOWN the list, so walking the list with
  // W and S set the row's seed unseen. Now T, or a tap on its own line)
  if (list[m.cur] && farmer(pr).sk.seed && (hit('KeyT') || clicked(ROWSEED_B.x, ROWSEED_B.y, ROWSEED_B.w, ROWSEED_B.h))) { const Fm = farmer(pr), RS = Fm.rowSeed = Fm.rowSeed || {}, key = rowKey(m.plot), id = list[m.cur];
    if (RS[key] === id) { delete RS[key]; game.toast('Auto Seed for this row: the same crop goes back in', '#b8ff8a'); } else { RS[key] = id; game.toast(`Auto Seed for this row: ${ITEMS[id].name}`, '#b8ff8a'); }
    game.save(); return; }
  // (2026-12-20, farm bug check: fertilizer went into every planting with no say) G, or a tap on the line under the list, turns it
  // on or off; off keeps it in the bag (craft.js fertilize). Shown only while you have some, or while it is off.
  { const Fm = farmer(pr); if (fertShown(pr) && (hit('KeyG') || clicked(PM.lx, 156, PM.lw, PM.by - 160) && mouse.y > pmRowY(Math.min(PM.rows, Math.max(3, seedIds(pr).length))))) { Fm.fertOff = !Fm.fertOff; game.save(); game.toast(Fm.fertOff ? 'Fertilizer OFF: it stays in your bag' : 'Fertilizer ON: each planting uses one', '#b8ff8a'); return; } }
  if (!nav.ok || !list[m.cur]) return;
  const id = list[m.cur]; addItem(pr, id, -1);
  const fresh = farmOf(pr)[m.plot] = { tilled: true, crop: ITEMS[id].crop, grown: 0, t: Date.now(), wet: 0 }; game.closeMenu();
  if (fertilize(pr, fresh)) game.toast('Fertilizer worked into the soil: faster, and one more crop', '#b8ff8a');
  farmXp(game, 2); game.save();
  game.toast(`Planted ${ITEMS[ITEMS[id].crop].name} — now water it (Enter)`, '#8fffb0');
}
// PLANT THE ROW (R in the seed list): the chosen seed goes into this plot and every empty, tilled plot next to it in the same
// row of the same field, outwards both ways until a planted or rough plot, the row's end, or the seeds run out
function plantRow(game, i, id) {
  const pr = game.profile, farm = farmOf(pr), c = farmPlots()[i], plots = [i];
  for (const dir of [-1, 1]) for (let j = i + dir; ; j += dir) {
    const Q = farm[j], cj = farmPlots()[j];
    if (!cj || cj.town !== c.town || Math.abs(cj.y - c.y) > 2 || !Q || !Q.tilled || Q.crop || plotLocked(pr, j) || !plotOpen(pr, j)) break;
    plots.push(j);
  }
  let n = 0, fert = 0;
  for (const j of plots) {
    if (itemCount(pr, id) <= 0) break;
    addItem(pr, id, -1); const fresh = farm[j] = { tilled: true, crop: ITEMS[id].crop, grown: 0, t: Date.now(), wet: 0 }; n++;
    if (fertilize(pr, fresh)) fert++;
    const cj = farmPlots()[j]; game.world.rings.push({ x: cj.x, y: cj.y, r: 12, t: -40 * n, col: '#8fffb0' });
  }
  if (game.menu && game.menu.type === 'plant') game.closeMenu();   // (only the seed list: a friend's planting must not shut the host's own menu)
  farmXp(game, 2 * n); game.save();
  game.toast(`Planted ${n} × ${ITEMS[ITEMS[id].crop].name}${fert ? ` (${fert} fertilized)` : ''} — now water ${n > 1 ? 'them' : 'it'} (Enter)`, '#8fffb0');
}
function drawPlant(game, m, now) {
  // (the dig-up ask draws itself over the world: confirmask.js)
  if (m.dig) return;
  const pr = game.profile;
  const fs = fertShown(pr), off = farmer(pr).fertOff, fn = typeof matHave === 'function' ? matHave(pr, MAT.fert) : 0;
  const rs = farmer(pr).sk.seed ? rowSeedOf(pr, m.plot) : null, at = seedIds(pr)[m.cur], nm = id => ITEMS[ITEMS[id].crop].name;
  const line = at && farmer(pr).sk.seed ? `Auto Seed for this row: ${rs ? nm(rs) : 'same crop again'} · T or tap: ${rs === at ? 'same crop again' : `always ${nm(at)}`}` : '';
  panelMenu(m, { title: `FARM PLOT ${m.plot + 1}${rs ? ` · AUTO SEED: ${ITEMS[ITEMS[rs].crop].name.toUpperCase()}` : ''}`, rows: seedIds(pr).map(id => ({ icon: itemIcon(id), name: ITEMS[id].name, sub: ITEMS[id].desc, right: `×${itemCount(pr, id)}` })),
    buttons: line ? [{ ...ROWSEED_B, label: line, col: rs ? '#b8ff8a' : '#ffe9a8' }] : [],
    info: fs ? `Fertilizer ${off ? 'OFF: it stays in your bag' : `ON: each planting uses one (${fn} left)`} · G or tap here to switch` : undefined,
    empty: 'No seeds — the Grocer in the village sells them.', keys: `↑↓ choose · Enter plant · R plant the row${farmer(pr).sk.seed ? ' · T row Auto Seed' : ''}${fs ? ' · G fertilizer' : ''} · Esc close` }, now);
}
const fertShown = pr => !!(farmer(pr).fertOff || (typeof matHave === 'function' && typeof MAT !== 'undefined' && matHave(pr, MAT.fert) > 0));

// ---------------------------------------------------------------- wardrobe: restyle the house
function wardrobeMenu() { return { type: 'wardrobe', cur: 0, scroll: 0 }; }
function wardrobeRows(pr) {
  const H = homeOf(pr);
  return [
    { k: 'layout', draw: HOUSE_ROW, name: `Style: ${(HOME_STYLES[H.layout] || HOME_STYLES[0]).name} (${(H.layout % HOME_LAYOUTS.length) + 1} of ${HOME_LAYOUTS.length})`, sub: '← → change the floor, walls and rug' },
    { k: 'tint', icon: ITEM2_BASE + 979, name: `Colours: ${HOME_TINTS[H.tint || 0].name}`, sub: '← → change the floor and wall colours' },
    { k: 'rest', icon: ITEM2_BASE + 1071, name: 'Rest in bed', sub: 'restore HP and MP and save the game' },
  ];
}
function updateWardrobe(game, m) {
  const pr = game.profile, H = homeOf(pr), rows = wardrobeRows(pr);
  const lr = hit('ArrowLeft', 'KeyA') ? -1 : hit('ArrowRight', 'KeyD') ? 1 : 0;
  const nav = panelNav(m, rows.length, 0), r = rows[m.cur];
  if (nav.back) { game.closeMenu(); return; }
  const restyle = () => { game.save(); const w = game.world; if (w && w.home) { const out = game.outside; game.world = out; game.outside = null; out.player = w.player; out.actors.push(...w.actors.filter(a => a === w.player || (a.ally && a.owner === w.player))); enterHome(game); game.menu = m; } };
  if (r.k === 'layout' && (lr || nav.ok)) { H.layout = (H.layout + (lr || 1) + HOME_LAYOUTS.length) % HOME_LAYOUTS.length; restyle(); }
  if (r.k === 'tint' && (lr || nav.ok)) { H.tint = ((H.tint || 0) + (lr || 1) + HOME_TINTS.length) % HOME_TINTS.length; restyle(); }
  if (r.k === 'rest' && nav.ok) { const p = game.world.player; p.hp = p.maxHp; p.mp = p.maxMp; p.status = {}; const fed = healFeeds(game, 1); game.save(); game.toast(`Rested — HP and MP restored${fedNote(fed)}, game saved`, '#ffe9a8'); }
}
function drawWardrobe(game, m, now) { panelMenu(m, { title: 'WARDROBE', rows: wardrobeRows(game.profile), keys: '↑↓ choose · ←→ change · Enter select · Esc close' }, now); }

// ---------------------------------------------------------------- the Farm Board (farming stats)
// (the screen itself: farmboard.js)
